const request = require('supertest');
const jwt = require('jsonwebtoken');
const { app, server } = require('../server');
const User = require('../src/models/User');
const Event = require('../src/models/Event');
const { deleteImageAsset, uploadImageAsset } = require('../src/services/upload.service');

jest.mock('../src/models/User', () => ({
  findById: jest.fn()
}));

jest.mock('../src/models/Event', () => ({
  aggregate: jest.fn(),
  distinct: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  exists: jest.fn(),
  create: jest.fn()
}));

const users = {
  admin: { _id: 'admin', role: 'admin', name: 'Gallery Admin' },
  student: { _id: 'student', role: 'student', name: 'LakshyaCo Student' }
};

describe('LakshyaCo events and moments API', () => {
  beforeAll(() => {
    jest.spyOn(jwt, 'verify').mockImplementation((token) => ({ id: token }));
  });

  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockImplementation((id) => ({ select: jest.fn().mockResolvedValue(users[id]) }));
  });

  afterAll(async () => {
    if (server.listening) await new Promise((resolve) => server.close(resolve));
    jwt.verify.mockRestore();
  });

  it('returns only published event summaries from the public listing', async () => {
    Event.aggregate.mockResolvedValue([{
      events: [{
        _id: 'event-1', title: 'Student Workshop', slug: 'student-workshop', category: 'Workshop',
        eventDate: '2026-11-01T00:00:00.000Z', coverImage: { url: 'https://images.example/cover.webp', publicId: 'private-cloudinary-id' },
        imageCount: 4, isFeatured: true
      }],
      total: [{ value: 1 }]
    }]);
    Event.distinct.mockResolvedValue(['Workshop']);

    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.events).toHaveLength(1);
    expect(response.body.data.events[0].imageCount).toBe(4);
    expect(response.body.data.events[0].coverImage).toEqual({ url: 'https://images.example/cover.webp', alt: '' });
    expect(Event.aggregate.mock.calls[0][0][0].$match).toEqual({ isPublished: true });
  });

  it('does not resolve an unpublished event through the public slug endpoint', async () => {
    Event.findOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });

    const response = await request(app).get('/api/events/internal-draft');

    expect(response.status).toBe(404);
    expect(Event.findOne).toHaveBeenCalledWith({ slug: 'internal-draft', isPublished: true });
  });

  it('provides the latest published photos to the homepage gallery', async () => {
    const eventDate = '2026-11-01T00:00:00.000Z';
    const coverQuery = {
      sort: jest.fn(), limit: jest.fn(), select: jest.fn(),
      lean: jest.fn().mockResolvedValue([{
        _id: 'event-2', title: 'Published workshop', slug: 'published-workshop', category: 'Workshop',
        eventDate, isFeatured: true, updatedAt: '2026-11-02T00:00:00.000Z',
        coverImage: { url: 'https://images.example/cover.webp', publicId: 'private-cover-id', uploadedAt: '2026-11-01T00:00:00.000Z' }
      }])
    };
    coverQuery.sort.mockReturnValue(coverQuery);
    coverQuery.limit.mockReturnValue(coverQuery);
    coverQuery.select.mockReturnValue(coverQuery);
    Event.find.mockReturnValue(coverQuery);
    Event.aggregate.mockResolvedValue([{
      _id: 'photo-1', url: 'https://images.example/photo.webp', alt: 'Classroom',
      uploadedAt: '2026-11-03T00:00:00.000Z', eventTitle: 'Published workshop',
      eventSlug: 'published-workshop', category: 'Workshop', eventDate, isFeatured: true
    }]);

    const response = await request(app).get('/api/events/homepage');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].url).toBe('https://images.example/photo.webp');
    expect(response.body.data[1].eventSlug).toBe('published-workshop');
    expect(response.body.data[1].publicId).toBeUndefined();
    expect(Event.find).toHaveBeenCalledWith({ isPublished: true, 'coverImage.url': { $exists: true, $ne: '' } });
  });

  it('requires an authenticated administrator for gallery management', async () => {
    const anonymous = await request(app).get('/api/events/admin/stats');
    const student = await request(app).get('/api/events/admin/stats').set('Authorization', 'Bearer student');

    expect(anonymous.status).toBe(401);
    expect(student.status).toBe(403);
    expect(Event.aggregate).not.toHaveBeenCalled();
  });

  it('allows administrators to read the gallery statistics', async () => {
    Event.aggregate.mockResolvedValue([]);

    const response = await request(app).get('/api/events/admin/stats').set('Authorization', 'Bearer admin');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ totalEvents: 0, totalImages: 0, publishedEvents: 0, draftEvents: 0 });
  });

  it('creates an event with multiple photos and skips duplicate image content', async () => {
    const png = (tail) => Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, tail]);
    const cover = png(1);
    const photo = png(2);
    Event.exists.mockResolvedValue(null);
    Event.create.mockImplementation(async (value) => ({
      _id: 'created-event',
      ...value,
      createdAt: new Date('2026-12-03T00:00:00.000Z'),
      updatedAt: new Date('2026-12-03T00:00:00.000Z')
    }));

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin')
      .field('title', 'Student Workshop')
      .field('slug', 'student-workshop')
      .field('category', 'Workshop')
      .field('eventDate', '2026-11-01')
      .field('isPublished', 'false')
      .attach('cover', cover, { filename: 'cover.png', contentType: 'image/png' })
      .attach('images', photo, { filename: 'photo-one.png', contentType: 'image/png' })
      .attach('images', photo, { filename: 'photo-copy.png', contentType: 'image/png' });

    expect(response.status).toBe(201);
    expect(response.body.data.images).toHaveLength(1);
    expect(response.body.duplicatesSkipped).toBe(1);
    expect(Event.create).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Student Workshop',
      slug: 'student-workshop',
      isPublished: false,
      images: [expect.objectContaining({ url: expect.stringContaining('/uploads/events/') })]
    }));
    await Promise.all([
      deleteImageAsset({ url: response.body.data.coverImage.url }),
      ...response.body.data.images.map((image) => deleteImageAsset({ url: image.url }))
    ]);
  });

  it('fails closed on production gallery uploads when Cloudinary is in mock mode', async () => {
    const originalEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await expect(uploadImageAsset({}, null)).rejects.toThrow('Cloudinary is required for event gallery uploads in production');
    } finally {
      process.env.NODE_ENV = originalEnvironment;
    }
  });

  it('rejects a file whose content is not a supported image', async () => {
    Event.exists.mockResolvedValue(null);
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin')
      .field('title', 'Invalid image event')
      .field('slug', 'invalid-image-event')
      .field('category', 'Workshop')
      .field('eventDate', '2026-11-01')
      .attach('cover', Buffer.from('not an image'), { filename: 'fake.png', contentType: 'image/png' });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('genuine JPG');
    expect(Event.create).not.toHaveBeenCalled();
  });
});
