const Blog = require('../models/Blog');

const canManageBlog = (user, blog) => {
  if (!user || !blog) return false;
  if (user.role === 'admin') return true;
  return user.role === 'teacher' && String(blog.author) === String(user._id || user.id);
};

const slugify = (text) => {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

const ensureUniqueSlug = async (base, ignoreId = null) => {
  let slug = base;
  let counter = 1;
  while (true) {
    const filter = { slug };
    if (ignoreId) filter._id = { $ne: ignoreId };
    const existing = await Blog.findOne(filter);
    if (!existing) return slug;
    counter += 1;
    slug = `${base}-${counter}`;
  }
};

// Public — list published blogs with pagination, search, category filter
exports.listBlogs = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 9, 50);
    const skip = (page - 1) * limit;

    const filter = { isPublished: true };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: new RegExp(escaped, 'i') },
        { tags: new RegExp(escaped, 'i') }
      ];
    }

    const [blogs, total] = await Promise.all([
      Blog.find(filter)
        .select('-content')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Blog.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: blogs,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) {
    next(error);
  }
};

// Public — single blog by slug, increments view counter
exports.getBlogBySlug = async (req, res, next) => {
  try {
    const blog = await Blog.findOneAndUpdate(
      { slug: req.params.slug, isPublished: true },
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }

    const related = await Blog.find({
      _id: { $ne: blog._id },
      isPublished: true,
      category: blog.category
    })
      .select('-content')
      .sort({ publishedAt: -1 })
      .limit(3);

    res.status(200).json({ success: true, data: blog, related });
  } catch (error) {
    next(error);
  }
};

// Public — list all distinct categories
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Blog.distinct('category', { isPublished: true });
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
};

// Admin — paginated list of ALL blogs (published + drafts)
exports.adminListBlogs = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.user?.role === 'teacher') filter.author = req.user._id || req.user.id;
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = new RegExp(escaped, 'i');
    }
    if (req.query.status === 'published') filter.isPublished = true;
    if (req.query.status === 'draft') filter.isPublished = false;

    const [blogs, total] = await Promise.all([
      Blog.find(filter)
        .select('-content')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Blog.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: blogs,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) {
    next(error);
  }
};

// Admin — single blog by id (for edit form)
exports.adminGetBlog = async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    if (!canManageBlog(req.user, blog)) {
      return res.status(403).json({ success: false, message: 'Not allowed to access this blog' });
    }
    res.status(200).json({ success: true, data: blog });
  } catch (error) {
    next(error);
  }
};

// Admin — create
exports.createBlog = async (req, res, next) => {
  try {
    const {
      title, content, excerpt, category, thumbnail,
      tags, metaTitle, metaDescription, isPublished
    } = req.body;

    if (!title || !content || !category) {
      return res.status(400).json({
        success: false,
        message: 'title, content and category are required'
      });
    }

    const baseSlug = req.body.slug ? slugify(req.body.slug) : slugify(title);
    if (!baseSlug) {
      return res.status(400).json({ success: false, message: 'Could not derive a valid slug' });
    }
    const slug = await ensureUniqueSlug(baseSlug);

    const blog = await Blog.create({
      title: title.trim(),
      slug,
      content,
      excerpt: excerpt?.trim(),
      category: category.trim(),
      thumbnail: thumbnail?.trim() || undefined,
      author: req.user.id,
      authorName: req.user.name,
      tags: Array.isArray(tags) ? tags : (tags ? String(tags).split(',').map((t) => t.trim()).filter(Boolean) : []),
      metaTitle: metaTitle?.trim(),
      metaDescription: metaDescription?.trim(),
      isPublished: Boolean(isPublished),
      publishedAt: isPublished ? new Date() : undefined
    });

    res.status(201).json({ success: true, data: blog });
  } catch (error) {
    next(error);
  }
};

// Admin — update
exports.updateBlog = async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    if (!canManageBlog(req.user, blog)) {
      return res.status(403).json({ success: false, message: 'Not allowed to update this blog' });
    }

    const updatable = ['title', 'content', 'excerpt', 'category', 'thumbnail',
      'metaTitle', 'metaDescription'];
    for (const key of updatable) {
      if (req.body[key] !== undefined) blog[key] = req.body[key];
    }

    if (req.body.tags !== undefined) {
      blog.tags = Array.isArray(req.body.tags)
        ? req.body.tags
        : String(req.body.tags).split(',').map((t) => t.trim()).filter(Boolean);
    }

    if (req.body.slug !== undefined) {
      const baseSlug = slugify(req.body.slug);
      if (!baseSlug) {
        return res.status(400).json({ success: false, message: 'Invalid slug' });
      }
      blog.slug = await ensureUniqueSlug(baseSlug, blog._id);
    }

    if (req.body.isPublished !== undefined) {
      const nowPublishing = Boolean(req.body.isPublished);
      if (nowPublishing && !blog.isPublished) blog.publishedAt = new Date();
      blog.isPublished = nowPublishing;
    }

    await blog.save();
    res.status(200).json({ success: true, data: blog });
  } catch (error) {
    next(error);
  }
};

// Admin — toggle publish status
exports.togglePublish = async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    if (!canManageBlog(req.user, blog)) {
      return res.status(403).json({ success: false, message: 'Not allowed to update this blog' });
    }
    blog.isPublished = !blog.isPublished;
    if (blog.isPublished && !blog.publishedAt) blog.publishedAt = new Date();
    await blog.save();
    res.status(200).json({ success: true, data: blog });
  } catch (error) {
    next(error);
  }
};

// Admin — delete
exports.deleteBlog = async (req, res, next) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ success: false, message: 'Blog not found' });
    }
    if (!canManageBlog(req.user, blog)) {
      return res.status(403).json({ success: false, message: 'Not allowed to delete this blog' });
    }
    await Blog.deleteOne({ _id: blog._id });
    res.status(200).json({ success: true, message: 'Blog deleted' });
  } catch (error) {
    next(error);
  }
};
