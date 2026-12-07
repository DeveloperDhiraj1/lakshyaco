const fs = require('fs');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Event = require('../models/Event');
const logger = require('../utils/logger');
const { uploadImageAsset, deleteImageAsset } = require('../services/upload.service');

const IMAGE_LIMIT_PER_REQUEST = 12;
const IMAGE_LIMIT_PER_EVENT = 50;

const cleanText = (value) => typeof value === 'string'
  ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
  : '';

const slugify = (value) => cleanText(value)
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 180);

const getFiles = (req, field) => req.files?.[field] || [];
const removeTempFiles = async (req) => {
  const files = Object.values(req.files || {}).flat();
  await Promise.all(files.map((file) => fs.promises.unlink(file.path).catch(() => {})));
};

const validImageSignature = (file) => {
  const buffer = Buffer.alloc(12);
  let fd;
  try {
    fd = fs.openSync(file.path, 'r');
    const bytes = fs.readSync(fd, buffer, 0, buffer.length, 0);
    if (bytes < 12) return false;
    const png = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const webp = buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    return png || jpeg || webp;
  } catch {
    return false;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
};

const imageChecksum = (file) => crypto.createHash('sha256').update(fs.readFileSync(file.path)).digest('hex');

const uploadOne = async (file, req, alt) => {
  if (!validImageSignature(file)) {
    const error = new Error('Unsupported or invalid image. Use a genuine JPG, PNG, or WEBP file.');
    error.status = 400;
    throw error;
  }
  const checksum = imageChecksum(file);
  const asset = await uploadImageAsset(file, req);
  return { ...asset, checksum, alt: cleanText(alt).slice(0, 180), uploadedAt: new Date() };
};

const uploadMany = async (files, req, title, knownChecksums = new Set()) => {
  const uploaded = [];
  let duplicateCount = 0;
  try {
    for (let index = 0; index < files.length; index += 1) {
      const checksum = imageChecksum(files[index]);
      if (knownChecksums.has(checksum)) {
        duplicateCount += 1;
        continue;
      }
      const image = await uploadOne(files[index], req, `${title} — event photo ${index + 1}`);
      uploaded.push(image);
      knownChecksums.add(checksum);
    }
  } catch (error) {
    await cleanupAssets(uploaded);
    throw error;
  }
  return { images: uploaded, duplicateCount };
};

const cleanupAssets = async (assets = []) => {
  const unique = new Map();
  assets.filter(Boolean).forEach((asset) => unique.set(asset.publicId || asset.url, asset));
  const results = await Promise.allSettled([...unique.values()].map(deleteImageAsset));
  results.forEach((result) => {
    if (result.status === 'rejected' || result.value === false) {
      logger.warn('Event image cleanup failed: %s', result.status === 'rejected' ? result.reason?.message || 'unknown error' : 'asset was not removed');
    }
  });
};

const toPublicEvent = (event) => ({
  _id: event._id,
  title: event.title,
  slug: event.slug,
  shortDescription: event.shortDescription,
  description: event.description,
  category: event.category,
  eventDate: event.eventDate,
  coverImage: event.coverImage ? { url: event.coverImage.url, alt: event.coverImage.alt || '' } : null,
  images: (event.images || []).map((image) => ({
    _id: image._id,
    url: image.url,
    alt: image.alt || '',
    uploadedAt: image.uploadedAt || image.createdAt
  })),
  imageCount: event.imageCount ?? ((event.images?.length || 0) + (event.coverImage?.url ? 1 : 0)),
  isFeatured: event.isFeatured,
  publishedAt: event.publishedAt,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt
});

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(24, Math.max(1, Number.parseInt(query.limit, 10) || 12));
  return { page, limit, skip: (page - 1) * limit };
};

exports.createEvent = async (req, res, next) => {
  const uploadedAssets = [];
  try {
    const title = cleanText(req.body.title).slice(0, 140);
    const category = cleanText(req.body.category).slice(0, 80);
    const slug = slugify(req.body.slug || title);
    const date = new Date(req.body.eventDate);
    const coverFile = getFiles(req, 'cover')[0];
    const photos = getFiles(req, 'images');

    if (!title || !category || !slug || !req.body.eventDate || Number.isNaN(date.getTime())) {
      return res.status(400).json({ success: false, message: 'Title, slug, category, and a valid event date are required.' });
    }
    if (!coverFile) return res.status(400).json({ success: false, message: 'Please select a cover image.' });
    if (photos.length > IMAGE_LIMIT_PER_REQUEST) {
      return res.status(400).json({ success: false, message: `Upload up to ${IMAGE_LIMIT_PER_REQUEST} event photos at a time.` });
    }

    const shortDescription = cleanText(req.body.shortDescription);
    const description = cleanText(req.body.description);
    if (shortDescription.length > 320 || description.length > 10000) {
      return res.status(400).json({ success: false, message: 'Descriptions exceed the allowed length.' });
    }
    if (await Event.exists({ slug })) {
      return res.status(409).json({ success: false, message: 'This event slug is already in use. Choose another one.' });
    }

    const coverImage = await uploadOne(coverFile, req, `${title} — event cover`);
    uploadedAssets.push(coverImage);
    const knownChecksums = new Set([coverImage.checksum]);
    const photoUpload = await uploadMany(photos, req, title, knownChecksums);
    const images = photoUpload.images;
    uploadedAssets.push(...images);

    const isPublished = req.body.isPublished === 'true';
    const event = await Event.create({
      title,
      slug,
      shortDescription,
      description,
      category,
      eventDate: date,
      coverImage,
      images,
      isFeatured: req.body.isFeatured === 'true',
      isPublished,
      publishedAt: isPublished ? new Date() : null
    });
    return res.status(201).json({ success: true, data: toPublicEvent(event), duplicatesSkipped: photoUpload.duplicateCount });
  } catch (error) {
    await cleanupAssets(uploadedAssets);
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'This event slug is already in use.' });
    return next(error);
  } finally {
    await removeTempFiles(req);
  }
};

exports.adminListEvents = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};
    if (['published', 'draft'].includes(req.query.status)) filter.isPublished = req.query.status === 'published';
    if (req.query.search) {
      const search = cleanText(String(req.query.search)).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (search) filter.title = { $regex: search, $options: 'i' };
    }
    const sort = req.query.sort === 'oldest' ? { eventDate: 1, createdAt: 1 } : { eventDate: -1, createdAt: -1 };
    const [result] = await Event.aggregate([
      { $match: filter },
      { $sort: sort },
      { $facet: {
        events: [
          { $skip: skip }, { $limit: limit },
          { $project: {
            title: 1, slug: 1, shortDescription: 1, category: 1, eventDate: 1,
            coverImage: 1, isFeatured: 1, isPublished: 1, publishedAt: 1, createdAt: 1,
            imageCount: { $add: [{ $size: { $ifNull: ['$images', []] } }, 1] }
          } }
        ],
        total: [{ $count: 'value' }]
      } }
    ]);
    const events = result?.events || [];
    const total = result?.total?.[0]?.value || 0;
    return res.json({ success: true, data: { events: events.map(toPublicEvent), total, page, pages: Math.ceil(total / limit) } });
  } catch (error) {
    return next(error);
  }
};

exports.adminEventStats = async (req, res, next) => {
  try {
    const [summary] = await Event.aggregate([
      { $group: {
        _id: null,
        totalEvents: { $sum: 1 },
        publishedEvents: { $sum: { $cond: ['$isPublished', 1, 0] } },
        draftEvents: { $sum: { $cond: ['$isPublished', 0, 1] } },
        totalImages: { $sum: { $add: [{ $size: { $ifNull: ['$images', []] } }, { $cond: [{ $ifNull: ['$coverImage.url', false] }, 1, 0] }] } }
      } }
    ]);
    return res.json({ success: true, data: summary || { totalEvents: 0, totalImages: 0, publishedEvents: 0, draftEvents: 0 } });
  } catch (error) {
    return next(error);
  }
};

exports.adminGetEvent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found.' });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    return res.json({ success: true, data: toPublicEvent(event) });
  } catch (error) {
    return next(error);
  }
};

exports.updateEvent = async (req, res, next) => {
  let newCover;
  let newImages = [];
  let uploadedAssets = [];
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found.' });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    const oldCover = event.coverImage?.toObject ? event.coverImage.toObject() : { ...event.coverImage };
    const photos = getFiles(req, 'images');
    if (event.images.length + photos.length > IMAGE_LIMIT_PER_EVENT) {
      return res.status(400).json({ success: false, message: `An event can contain up to ${IMAGE_LIMIT_PER_EVENT} photos.` });
    }

    const updates = {};
    if (req.body.title !== undefined) updates.title = cleanText(req.body.title).slice(0, 140);
    if (req.body.slug !== undefined) updates.slug = slugify(req.body.slug);
    if (req.body.category !== undefined) updates.category = cleanText(req.body.category).slice(0, 80);
    if (req.body.shortDescription !== undefined) updates.shortDescription = cleanText(req.body.shortDescription);
    if (req.body.description !== undefined) updates.description = cleanText(req.body.description);
    if (req.body.isFeatured !== undefined) {
      if (!['true', 'false'].includes(String(req.body.isFeatured))) return res.status(400).json({ success: false, message: 'Featured status must be true or false.' });
      updates.isFeatured = String(req.body.isFeatured) === 'true';
    }
    if (req.body.isPublished !== undefined) {
      if (!['true', 'false'].includes(String(req.body.isPublished))) return res.status(400).json({ success: false, message: 'Publish status must be true or false.' });
      updates.isPublished = String(req.body.isPublished) === 'true';
    }
    if (req.body.eventDate !== undefined) {
      const date = new Date(req.body.eventDate);
      if (!req.body.eventDate || Number.isNaN(date.getTime())) return res.status(400).json({ success: false, message: 'Enter a valid event date.' });
      updates.eventDate = date;
    }
    if (!updates.title && req.body.title !== undefined) return res.status(400).json({ success: false, message: 'Event title is required.' });
    if (!updates.slug && req.body.slug !== undefined) return res.status(400).json({ success: false, message: 'Enter a valid event slug.' });
    if (!updates.category && req.body.category !== undefined) return res.status(400).json({ success: false, message: 'Event category is required.' });
    if ((updates.shortDescription || '').length > 320 || (updates.description || '').length > 10000) {
      return res.status(400).json({ success: false, message: 'Descriptions exceed the allowed length.' });
    }

    const coverFile = getFiles(req, 'cover')[0];
    if (coverFile) {
      const oldChecksums = new Set([event.coverImage?.checksum, ...event.images.map((image) => image.checksum)].filter(Boolean));
      if (oldChecksums.has(imageChecksum(coverFile))) return res.status(400).json({ success: false, message: 'This cover photo is already in the event album.' });
      newCover = await uploadOne(coverFile, req, `${updates.title || event.title} — event cover`);
      uploadedAssets.push(newCover);
      updates.coverImage = newCover;
    }
    let duplicateCount = 0;
    if (photos.length) {
      const knownChecksums = new Set([event.coverImage?.checksum, ...event.images.map((image) => image.checksum)].filter(Boolean));
      if (newCover?.checksum) knownChecksums.add(newCover.checksum);
      const photoUpload = await uploadMany(photos, req, updates.title || event.title, knownChecksums);
      newImages = photoUpload.images;
      duplicateCount = photoUpload.duplicateCount;
      uploadedAssets.push(...newImages);
      event.images.push(...newImages);
    }
    Object.assign(event, updates);
    if (updates.isPublished === true) event.publishedAt = event.publishedAt || new Date();
    if (updates.isPublished === false) event.publishedAt = null;
    await event.save();
    if (newCover) await cleanupAssets([oldCover]);
    uploadedAssets = [];
    return res.json({ success: true, data: toPublicEvent(event), duplicatesSkipped: duplicateCount });
  } catch (error) {
    await cleanupAssets(uploadedAssets);
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'This event slug is already in use.' });
    return next(error);
  } finally {
    await removeTempFiles(req);
  }
};

exports.addEventImages = async (req, res, next) => {
  let uploaded = [];
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found.' });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    const files = getFiles(req, 'images');
    if (!files.length) return res.status(400).json({ success: false, message: 'Select at least one event photo.' });
    if (event.images.length + files.length > IMAGE_LIMIT_PER_EVENT) {
      return res.status(400).json({ success: false, message: `An event can contain up to ${IMAGE_LIMIT_PER_EVENT} photos.` });
    }
    const knownChecksums = new Set([event.coverImage?.checksum, ...event.images.map((image) => image.checksum)].filter(Boolean));
    const photoUpload = await uploadMany(files, req, event.title, knownChecksums);
    uploaded = photoUpload.images;
    event.images.push(...uploaded);
    await event.save();
    return res.status(201).json({ success: true, data: toPublicEvent(event), duplicatesSkipped: photoUpload.duplicateCount });
  } catch (error) {
    await cleanupAssets(uploaded);
    if (error.status) return res.status(error.status).json({ success: false, message: error.message });
    return next(error);
  } finally {
    await removeTempFiles(req);
  }
};

exports.removeEventImage = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found.' });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    const image = event.images.id(req.params.imageId);
    if (!image) return res.status(404).json({ success: false, message: 'Event photo not found.' });
    const removed = { publicId: image.publicId, url: image.url };
    image.deleteOne();
    await event.save();
    await cleanupAssets([removed]);
    return res.json({ success: true, data: toPublicEvent(event) });
  } catch (error) {
    return next(error);
  }
};

exports.deleteEvent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found.' });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    const assets = [event.coverImage, ...event.images].map((image) => ({ publicId: image?.publicId, url: image?.url }));
    await event.deleteOne();
    await cleanupAssets(assets);
    return res.json({ success: true, message: 'Event deleted.' });
  } catch (error) {
    return next(error);
  }
};

exports.setEventPublished = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (!['true', 'false'].includes(String(req.body.isPublished))) return res.status(400).json({ success: false, message: 'isPublished must be true or false.' });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    event.isPublished = req.body.isPublished === 'true';
    event.publishedAt = event.isPublished ? (event.publishedAt || new Date()) : null;
    await event.save();
    return res.json({ success: true, data: toPublicEvent(event) });
  } catch (error) {
    return next(error);
  }
};

exports.setEventFeatured = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: 'Event not found.' });
    if (!['true', 'false'].includes(String(req.body.isFeatured))) return res.status(400).json({ success: false, message: 'isFeatured must be true or false.' });
    const event = await Event.findByIdAndUpdate(req.params.id, { isFeatured: req.body.isFeatured === 'true' }, { new: true, runValidators: true });
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    return res.json({ success: true, data: toPublicEvent(event) });
  } catch (error) {
    return next(error);
  }
};

exports.listPublicEvents = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { isPublished: true };
    if (req.query.category) filter.category = cleanText(String(req.query.category)).slice(0, 80);
    if (req.query.search) {
      const search = cleanText(String(req.query.search)).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (search) filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { shortDescription: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } }
      ];
    }
    const sort = req.query.sort === 'oldest' ? { eventDate: 1, _id: 1 } : { eventDate: -1, _id: -1 };
    const [result, categories] = await Promise.all([
      Event.aggregate([
        { $match: filter }, { $sort: sort },
        { $facet: {
          events: [
            { $skip: skip }, { $limit: limit },
            { $project: {
              title: 1, slug: 1, shortDescription: 1, category: 1, eventDate: 1,
              coverImage: 1, isFeatured: 1, publishedAt: 1, createdAt: 1, updatedAt: 1,
              imageCount: { $add: [{ $size: { $ifNull: ['$images', []] } }, 1] }
            } }
          ],
          total: [{ $count: 'value' }]
        } }
      ]),
      Event.distinct('category', { isPublished: true })
    ]);
    const events = result?.[0]?.events || [];
    const total = result?.[0]?.total?.[0]?.value || 0;
    return res.json({ success: true, data: { events: events.map(toPublicEvent), total, page, pages: Math.ceil(total / limit), categories: categories.sort((a, b) => a.localeCompare(b)) } });
  } catch (error) {
    return next(error);
  }
};

exports.listFeaturedEvents = async (req, res, next) => {
  try {
    const limit = Math.min(6, Math.max(1, Number.parseInt(req.query.limit, 10) || 3));
    const events = await Event.aggregate([
      { $match: { isPublished: true, isFeatured: true } },
      { $sort: { eventDate: -1, publishedAt: -1 } },
      { $limit: limit },
      { $project: {
        title: 1, slug: 1, shortDescription: 1, category: 1, eventDate: 1,
        coverImage: 1, isFeatured: 1, publishedAt: 1, createdAt: 1, updatedAt: 1,
        imageCount: { $add: [{ $size: { $ifNull: ['$images', []] } }, 1] }
      } }
    ]);
    return res.json({ success: true, data: events.map(toPublicEvent) });
  } catch (error) {
    return next(error);
  }
};

exports.listHomepageMoments = async (req, res, next) => {
  try {
    const [covers, uploadedPhotos] = await Promise.all([
      Event.find({ isPublished: true, 'coverImage.url': { $exists: true, $ne: '' } })
        .sort({ 'coverImage.uploadedAt': -1, updatedAt: -1 }).limit(6)
        .select('title slug category eventDate coverImage isFeatured updatedAt').lean(),
      Event.aggregate([
        { $match: { isPublished: true } },
        { $unwind: '$images' },
        { $sort: { 'images.uploadedAt': -1, 'images.createdAt': -1 } },
        { $limit: 6 },
        { $project: {
          _id: '$images._id', url: '$images.url', alt: '$images.alt',
          uploadedAt: { $ifNull: ['$images.uploadedAt', '$images.createdAt'] },
          eventTitle: '$title', eventSlug: '$slug', category: '$category', eventDate: '$eventDate', isFeatured: '$isFeatured'
        } }
      ])
    ]);
    const moments = [
      ...covers.map((event) => ({
        _id: `${event._id}-cover`, url: event.coverImage.url, alt: event.coverImage.alt || '',
        eventTitle: event.title, eventSlug: event.slug, category: event.category,
        eventDate: event.eventDate, isFeatured: event.isFeatured,
        uploadedAt: event.coverImage.uploadedAt || event.updatedAt
      })),
      ...uploadedPhotos
    ].sort((a, b) => new Date(b.uploadedAt || b.eventDate) - new Date(a.uploadedAt || a.eventDate)).slice(0, 6);
    return res.json({ success: true, data: moments });
  } catch (error) {
    return next(error);
  }
};

exports.getPublicEventBySlug = async (req, res, next) => {
  try {
    const event = await Event.findOne({ slug: req.params.slug, isPublished: true }).lean();
    if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
    return res.json({ success: true, data: toPublicEvent(event) });
  } catch (error) {
    return next(error);
  }
};
