const LibraryResource = require('../models/LibraryResource');
const LibraryDownload = require('../models/LibraryDownload');
const { CATEGORIES } = require('../models/LibraryResource');
const { uploadToCloudinary } = require('../services/upload.service');

const slugify = (text) => String(text)
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9\s-]/g, '')
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '');

const ensureUniqueSlug = async (base, ignoreId = null) => {
  let slug = base || 'resource';
  let n = 1;
  while (true) {
    const q = { slug };
    if (ignoreId) q._id = { $ne: ignoreId };
    const existing = await LibraryResource.findOne(q);
    if (!existing) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
};

const isPremiumUser = (user) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return user.subscriptionPlan?.planType === 'premium' &&
         user.subscriptionPlan?.status === 'active';
};

// Strip the file URL so non-entitled users can't snoop the source link.
const sanitizeForGuest = (doc, user) => {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  if (obj.isPremium && !isPremiumUser(user)) {
    obj.fileUrl = null;
    obj.locked = true;
  } else {
    obj.locked = false;
  }
  return obj;
};

// Public — paginated, searchable, filtered list of approved resources only
exports.listResources = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 12, 50);
    const skip = (page - 1) * limit;

    const filter = { status: 'approved' };
    if (req.query.category && CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.premium === 'true') filter.isPremium = true;
    if (req.query.premium === 'false') filter.isPremium = false;

    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      filter.$or = [{ title: rx }, { description: rx }, { tags: rx }, { subject: rx }];
    }

    let sort = { publishedAt: -1, createdAt: -1 };
    if (req.query.sort === 'downloads') sort = { downloads: -1 };
    if (req.query.sort === 'views') sort = { views: -1 };

    const [resources, total] = await Promise.all([
      LibraryResource.find(filter).sort(sort).skip(skip).limit(limit),
      LibraryResource.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: resources.map((r) => sanitizeForGuest(r, req.user)),
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total,
      categories: CATEGORIES
    });
  } catch (error) { next(error); }
};

// Public — list distinct categories with counts
exports.getCategoryStats = async (req, res, next) => {
  try {
    const agg = await LibraryResource.aggregate([
      { $match: { status: 'approved' } },
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const counts = {};
    for (const c of CATEGORIES) counts[c] = 0;
    for (const row of agg) counts[row._id] = row.count;
    res.status(200).json({ success: true, data: { categories: CATEGORIES, counts } });
  } catch (error) { next(error); }
};

// Public — single resource detail; increments view counter for approved items.
exports.getResource = async (req, res, next) => {
  try {
    const resource = await LibraryResource.findOne({ slug: req.params.slug });
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }
    if (resource.status !== 'approved' &&
        (!req.user || (req.user.role !== 'admin' &&
         String(resource.uploadedBy) !== String(req.user._id)))) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    if (resource.status === 'approved') {
      resource.views = (resource.views || 0) + 1;
      await resource.save();
    }

    res.status(200).json({ success: true, data: sanitizeForGuest(resource, req.user) });
  } catch (error) { next(error); }
};

// Auth — record a download event and bump counter. Premium-gated.
exports.recordDownload = async (req, res, next) => {
  try {
    const resource = await LibraryResource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }
    if (resource.status !== 'approved') {
      return res.status(403).json({ success: false, message: 'Resource not available' });
    }
    if (resource.isPremium && !isPremiumUser(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Premium subscription required',
        code: 'PREMIUM_REQUIRED'
      });
    }

    resource.downloads = (resource.downloads || 0) + 1;
    await resource.save();

    await LibraryDownload.create({
      resource: resource._id,
      user: req.user?._id || null,
      ip: req.ip || req.headers['x-forwarded-for'] || '',
      userAgent: req.headers['user-agent'] || ''
    });

    res.status(200).json({
      success: true,
      data: { fileUrl: resource.fileUrl, downloads: resource.downloads }
    });
  } catch (error) { next(error); }
};

// Auth (teacher/admin) — create a new resource (status starts as pending for
// teachers and approved for admins).
exports.uploadResource = async (req, res, next) => {
  try {
    if (!req.user || !['teacher', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Only teachers and admins can upload' });
    }

    const { title, description, category, subject, tags, thumbnail, isPremium, pageCount } = req.body;
    if (!title || !category) {
      return res.status(400).json({ success: false, message: 'title and category are required' });
    }
    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }

    let fileUrl = req.body.fileUrl;
    let fileName = req.body.fileName || '';
    let fileSize = 0;
    let fileType = req.body.fileType || 'application/pdf';

    if (req.file) {
      fileUrl = await uploadToCloudinary(req.file, req);
      fileName = req.file.originalname;
      fileSize = req.file.size;
      fileType = req.file.mimetype;
    }

    if (!fileUrl) {
      return res.status(400).json({ success: false, message: 'Provide a file or fileUrl' });
    }

    const baseSlug = slugify(req.body.slug || title);
    const slug = await ensureUniqueSlug(baseSlug);

    const isAdmin = req.user.role === 'admin';
    const status = isAdmin ? 'approved' : 'pending';

    const parsedTags = Array.isArray(tags)
      ? tags
      : (tags ? String(tags).split(',').map((t) => t.trim()).filter(Boolean) : []);

    const doc = await LibraryResource.create({
      title: String(title).trim(),
      slug,
      description: description ? String(description).trim() : '',
      category,
      subject: subject ? String(subject).trim() : '',
      tags: parsedTags,
      fileUrl,
      fileName,
      fileSize,
      fileType,
      pageCount: Number(pageCount) || 0,
      thumbnail: thumbnail ? String(thumbnail).trim() : '',
      uploadedBy: req.user._id,
      uploaderName: req.user.name,
      uploaderRole: isAdmin ? 'admin' : 'teacher',
      isPremium: isAdmin ? Boolean(isPremium) : false,
      status,
      publishedAt: status === 'approved' ? new Date() : undefined
    });

    res.status(201).json({ success: true, data: doc });
  } catch (error) { next(error); }
};

// Teacher — list own uploads (any status)
exports.listMine = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Auth required' });
    }
    const docs = await LibraryResource.find({ uploadedBy: req.user._id })
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: docs });
  } catch (error) { next(error); }
};

// Admin — list all with status filter + pagination
exports.adminList = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = new RegExp(escaped, 'i');
    }

    const [docs, total] = await Promise.all([
      LibraryResource.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      LibraryResource.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: docs,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) { next(error); }
};

// Admin — moderate (approve / reject)
exports.moderate = async (req, res, next) => {
  try {
    const { action, reason } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'action must be approve or reject' });
    }
    const doc = await LibraryResource.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }
    if (action === 'approve') {
      doc.status = 'approved';
      doc.rejectionReason = '';
      if (!doc.publishedAt) doc.publishedAt = new Date();
    } else {
      doc.status = 'rejected';
      doc.rejectionReason = reason ? String(reason).trim() : '';
    }
    await doc.save();
    res.status(200).json({ success: true, data: doc });
  } catch (error) { next(error); }
};

// Owner (teacher) or admin — update editable fields
exports.updateResource = async (req, res, next) => {
  try {
    const doc = await LibraryResource.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }
    const isOwner = String(doc.uploadedBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const updatable = ['title', 'description', 'category', 'subject', 'thumbnail', 'pageCount'];
    for (const k of updatable) {
      if (req.body[k] !== undefined) doc[k] = req.body[k];
    }
    if (req.body.tags !== undefined) {
      doc.tags = Array.isArray(req.body.tags)
        ? req.body.tags
        : String(req.body.tags).split(',').map((t) => t.trim()).filter(Boolean);
    }
    if (req.user.role === 'admin' && req.body.isPremium !== undefined) {
      doc.isPremium = Boolean(req.body.isPremium);
    }
    if (req.body.title) {
      const base = slugify(req.body.title);
      doc.slug = await ensureUniqueSlug(base, doc._id);
    }
    // Teacher edits revert to pending
    if (isOwner && req.user.role !== 'admin' && doc.status === 'approved') {
      doc.status = 'pending';
    }
    await doc.save();
    res.status(200).json({ success: true, data: doc });
  } catch (error) { next(error); }
};

// Owner (teacher) or admin — delete
exports.deleteResource = async (req, res, next) => {
  try {
    const doc = await LibraryResource.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }
    const isOwner = String(doc.uploadedBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await doc.deleteOne();
    res.status(200).json({ success: true, message: 'Resource deleted' });
  } catch (error) { next(error); }
};

// Admin — aggregate stats for dashboard
exports.adminStats = async (req, res, next) => {
  try {
    const [byStatus, totalDownloads, recentDownloads, topResources] = await Promise.all([
      LibraryResource.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      LibraryResource.aggregate([
        { $group: { _id: null, total: { $sum: '$downloads' } } }
      ]),
      LibraryDownload.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }),
      LibraryResource.find({ status: 'approved' })
        .sort({ downloads: -1 })
        .limit(5)
        .select('title slug downloads views category')
    ]);

    const statusCounts = { pending: 0, approved: 0, rejected: 0 };
    for (const row of byStatus) statusCounts[row._id] = row.count;

    res.status(200).json({
      success: true,
      data: {
        statusCounts,
        totalDownloads: totalDownloads[0]?.total || 0,
        recentDownloads,
        topResources
      }
    });
  } catch (error) { next(error); }
};
