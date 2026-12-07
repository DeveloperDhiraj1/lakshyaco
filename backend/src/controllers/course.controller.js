const Course = require('../models/Course');
const Lesson = require('../models/Lesson');
const Purchase = require('../models/Purchase');
const { EXAM_CATEGORY_SLUGS } = require('../constants/categories');
const { canManageCourse } = require('../utils/courseAccess');

const slugify = (text) => String(text)
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9\s-]/g, '')
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '');

const ensureUniqueSlug = async (base, ignoreId = null) => {
  let slug = base;
  let counter = 1;
  while (true) {
    const filter = { slug };
    if (ignoreId) filter._id = { $ne: ignoreId };
    const existing = await Course.findOne(filter);
    if (!existing) return slug;
    counter += 1;
    slug = `${base}-${counter}`;
  }
};

// Public — paginated course list with filters & search
exports.listCourses = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 9, 50);
    const skip = (page - 1) * limit;

    const filter = { status: 'published' };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.examCategory && EXAM_CATEGORY_SLUGS.includes(req.query.examCategory)) {
      filter.examCategory = req.query.examCategory;
    }
    if (req.query.level) filter.level = req.query.level;
    if (req.query.featured === 'true') filter.isFeatured = true;
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: new RegExp(escaped, 'i') },
        { tags: new RegExp(escaped, 'i') },
        { instructor: new RegExp(escaped, 'i') }
      ];
    }

    let sort = { publishedAt: -1, createdAt: -1 };
    if (req.query.sort === 'popular') sort = { enrolledCount: -1 };
    if (req.query.sort === 'rating') sort = { rating: -1 };
    if (req.query.sort === 'price-asc') sort = { price: 1 };
    if (req.query.sort === 'price-desc') sort = { price: -1 };

    const [courses, total] = await Promise.all([
      Course.find(filter).sort(sort).skip(skip).limit(limit),
      Course.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: courses,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) { next(error); }
};

// Public — distinct categories from published courses
exports.getCategories = async (_req, res, next) => {
  try {
    const categories = await Course.distinct('category', { status: 'published' });
    res.status(200).json({ success: true, data: categories });
  } catch (error) { next(error); }
};

// Public — single course by slug. If user is authenticated, attaches purchase info.
exports.getCourseBySlug = async (req, res, next) => {
  try {
    const course = await Course.findOne({ slug: req.params.slug, status: 'published' });
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    // Pull lessons but hide videoUrl for non-preview lessons when guest/unpurchased
    const lessons = await Lesson.find({ course: course._id }).sort({ order: 1 });

    let hasPurchased = false;
    if (req.user) {
      if (req.user.role === 'admin') {
        hasPurchased = true;
      } else {
        const purchase = await Purchase.findOne({
          user: req.user._id,
          course: course._id,
          status: 'active'
        });
        hasPurchased = Boolean(purchase);
      }
    }

    // Free courses are accessible to any logged-in user
    if (course.price === 0 && req.user) hasPurchased = true;

    const safeLessons = lessons.map((l) => {
      const obj = l.toObject();
      if (!hasPurchased && !obj.isPreview) {
        obj.videoUrl = null;
        obj.locked = true;
      } else {
        obj.locked = false;
      }
      return obj;
    });

    res.status(200).json({
      success: true,
      data: course,
      lessons: safeLessons,
      hasPurchased
    });
  } catch (error) { next(error); }
};

// Public — featured courses for homepage
exports.getFeaturedCourses = async (_req, res, next) => {
  try {
    const courses = await Course.find({ status: 'published', isFeatured: true })
      .sort({ enrolledCount: -1 })
      .limit(6);
    res.status(200).json({ success: true, data: courses });
  } catch (error) { next(error); }
};

// Public — aggregate course statistics for homepage
exports.getCourseStats = async (_req, res, next) => {
  try {
    const [totalCourses, totalEnrollments, totalInstructorsAgg] = await Promise.all([
      Course.countDocuments({ status: 'published' }),
      Course.aggregate([
        { $match: { status: 'published' } },
        { $group: { _id: null, total: { $sum: '$enrolledCount' } } }
      ]),
      Course.distinct('instructor', { status: 'published' })
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalCourses,
        totalEnrollments: totalEnrollments[0]?.total || 0,
        totalInstructors: totalInstructorsAgg.length,
        totalLessons: await Lesson.countDocuments()
      }
    });
  } catch (error) { next(error); }
};

// Authenticated — list of courses the current user has purchased
exports.getMyCourses = async (req, res, next) => {
  try {
    const purchases = await Purchase.find({ user: req.user._id, status: 'active' })
      .populate({
        path: 'course',
        select: 'title slug thumbnail instructor category level duration totalLessons rating price'
      })
      .sort({ createdAt: -1 });

    const data = purchases
      .filter((p) => p.course)
      .map((p) => ({
        purchaseId: p._id,
        course: p.course,
        progress: p.progress,
        amountPaid: p.amountPaid,
        purchasedAt: p.createdAt,
        expiresAt: p.expiresAt
      }));

    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

// Admin — paginated full list
exports.adminListCourses = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.user.role === 'teacher') filter.teacher = req.user._id;
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = new RegExp(escaped, 'i');
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.examCategory && EXAM_CATEGORY_SLUGS.includes(req.query.examCategory)) {
      filter.examCategory = req.query.examCategory;
    }

    const [courses, total] = await Promise.all([
      Course.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Course.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: courses,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) { next(error); }
};

// Admin — fetch by id (for editor)
exports.adminGetCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to access this course' });
    }
    res.status(200).json({ success: true, data: course });
  } catch (error) { next(error); }
};

// Admin — create
exports.createCourse = async (req, res, next) => {
  try {
    const { title, description, category, instructor, price = 0 } = req.body;
    if (!title || !description || !category || !instructor) {
      return res.status(400).json({
        success: false,
        message: 'title, description, category and instructor are required'
      });
    }

    const baseSlug = req.body.slug ? slugify(req.body.slug) : slugify(title);
    if (!baseSlug) {
      return res.status(400).json({ success: false, message: 'Could not derive a valid slug' });
    }
    const slug = await ensureUniqueSlug(baseSlug);

    const payload = { ...req.body };
    payload.thumbnail = String(payload.thumbnail || payload.thumbnailUrl || '').trim() || undefined;
    const course = await Course.create({
      ...payload,
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      instructor: instructor.trim(),
      slug,
      price: Number(price) || 0,
      teacher: req.user.role === 'teacher' ? req.user._id : (req.body.teacher || null),
      publishedAt: req.body.status === 'published' ? new Date() : undefined
    });

    res.status(201).json({ success: true, data: course });
  } catch (error) { next(error); }
};

// Admin — update
exports.updateCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to update this course' });
    }

    const updatable = [
      'title', 'description', 'shortDescription', 'thumbnail', 'instructor',
      'instructorBio', 'instructorAvatar', 'price', 'mrp', 'category', 'examCategory', 'level',
      'duration', 'totalLessons', 'language', 'tags', 'whatYouLearn',
      'requirements', 'rating', 'isFeatured'
    ];
    for (const key of updatable) {
      if (req.body[key] !== undefined) course[key] = req.body[key];
    }
    if (req.body.thumbnail === undefined && req.body.thumbnailUrl !== undefined) course.thumbnail = String(req.body.thumbnailUrl || '').trim();

    if (req.body.slug !== undefined) {
      const baseSlug = slugify(req.body.slug);
      if (!baseSlug) return res.status(400).json({ success: false, message: 'Invalid slug' });
      course.slug = await ensureUniqueSlug(baseSlug, course._id);
    }

    if (req.body.status !== undefined) {
      const wasPublished = course.status === 'published';
      course.status = req.body.status;
      if (course.status === 'published' && !wasPublished) course.publishedAt = new Date();
    }

    await course.save();
    res.status(200).json({ success: true, data: course });
  } catch (error) { next(error); }
};

// Admin — delete (also clears lessons)
exports.deleteCourse = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to delete this course' });
    }
    await Course.deleteOne({ _id: course._id });
    await Lesson.deleteMany({ course: course._id });
    res.status(200).json({ success: true, message: 'Course deleted' });
  } catch (error) { next(error); }
};

// Admin — toggle published status
exports.toggleCourseStatus = async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to update this course' });
    }

    course.status = course.status === 'published' ? 'draft' : 'published';
    if (course.status === 'published' && !course.publishedAt) course.publishedAt = new Date();
    await course.save();
    res.status(200).json({ success: true, data: course });
  } catch (error) { next(error); }
};
