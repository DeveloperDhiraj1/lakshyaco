const Lesson = require('../models/Lesson');
const Course = require('../models/Course');
const Purchase = require('../models/Purchase');
const { canManageCourse } = require('../utils/courseAccess');

// Public/Auth — list lessons for a course. Hides videoUrl for non-preview
// lessons unless the user has purchased the course.
exports.listLessons = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId).select('price status');
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    const lessons = await Lesson.find({ course: courseId }).sort({ order: 1 });

    let hasPurchased = false;
    if (req.user) {
      if (req.user.role === 'admin') hasPurchased = true;
      else if (course.price === 0) hasPurchased = true;
      else {
        const purchase = await Purchase.findOne({
          user: req.user._id, course: courseId, status: 'active'
        });
        hasPurchased = Boolean(purchase);
      }
    }

    const safe = lessons.map((l) => {
      const obj = l.toObject();
      if (!hasPurchased && !obj.isPreview) {
        obj.videoUrl = null;
        obj.locked = true;
      } else {
        obj.locked = false;
      }
      return obj;
    });

    res.status(200).json({ success: true, data: safe, hasPurchased });
  } catch (error) { next(error); }
};

// Auth + purchase verification — full lesson detail including videoUrl
exports.getLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    // Preview lessons are always accessible to any auth user
    if (lesson.isPreview) {
      return res.status(200).json({ success: true, data: lesson });
    }

    if (req.user.role !== 'admin') {
      const course = await Course.findById(lesson.course).select('price');
      if (course && course.price > 0) {
        const purchase = await Purchase.findOne({
          user: req.user._id, course: lesson.course, status: 'active'
        });
        if (!purchase) {
          return res.status(403).json({
            success: false,
            message: 'Purchase required',
            code: 'PURCHASE_REQUIRED'
          });
        }
      }
    }

    res.status(200).json({ success: true, data: lesson });
  } catch (error) { next(error); }
};

// Auth + purchase — mark lesson as completed for current user
exports.markLessonComplete = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const purchase = await Purchase.findOne({
      user: req.user._id, course: lesson.course, status: 'active'
    });
    if (!purchase && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Purchase required' });
    }
    if (!purchase) {
      return res.status(200).json({ success: true, message: 'Admin tracked' });
    }

    if (!purchase.progress.completedLessons.includes(lesson._id)) {
      purchase.progress.completedLessons.push(lesson._id);
    }
    purchase.progress.lastWatchedLesson = lesson._id;

    const total = await Lesson.countDocuments({ course: lesson.course });
    purchase.progress.percentage = total > 0
      ? Math.round((purchase.progress.completedLessons.length / total) * 100)
      : 0;
    await purchase.save();

    res.status(200).json({ success: true, data: purchase.progress });
  } catch (error) { next(error); }
};

// Admin/Teacher — create lesson and bump course.totalLessons
exports.createLesson = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to add lessons to this course' });
    }

    const { title, videoUrl, order } = req.body;
    if (!title || !videoUrl) {
      return res.status(400).json({ success: false, message: 'title and videoUrl are required' });
    }

    const finalOrder = order !== undefined
      ? Number(order)
      : await Lesson.countDocuments({ course: courseId });

    const lesson = await Lesson.create({
      ...req.body,
      course: courseId,
      order: finalOrder
    });

    course.totalLessons = await Lesson.countDocuments({ course: courseId });
    await course.save();

    res.status(201).json({ success: true, data: lesson });
  } catch (error) { next(error); }
};

// Admin/Teacher — update
exports.updateLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const course = await Course.findById(lesson.course);
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to edit this lesson' });
    }

    const updatable = [
      'title', 'description', 'videoUrl', 'thumbnail', 'duration',
      'order', 'section', 'isPreview', 'resources'
    ];
    for (const key of updatable) {
      if (req.body[key] !== undefined) lesson[key] = req.body[key];
    }
    await lesson.save();
    res.status(200).json({ success: true, data: lesson });
  } catch (error) { next(error); }
};

// Admin/Teacher — delete and adjust course.totalLessons
exports.deleteLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findById(req.params.lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found' });

    const course = await Course.findById(lesson.course);
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to delete this lesson' });
    }

    await Lesson.deleteOne({ _id: lesson._id });
    if (course) {
      course.totalLessons = await Lesson.countDocuments({ course: course._id });
      await course.save();
    }

    res.status(200).json({ success: true, message: 'Lesson deleted' });
  } catch (error) { next(error); }
};

// Admin/Teacher — bulk reorder lessons. Body: { order: [{ id, order }, ...] }
exports.reorderLessons = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ success: false, message: 'Not allowed to reorder lessons on this course' });
    }

    const { order } = req.body;
    if (!Array.isArray(order)) {
      return res.status(400).json({ success: false, message: 'order must be an array' });
    }
    // Restrict updates to lessons that actually belong to this course
    const ids = order.map(({ id }) => id);
    const lessons = await Lesson.find({ _id: { $in: ids }, course: courseId }).select('_id');
    const allowedIds = new Set(lessons.map((l) => String(l._id)));
    await Promise.all(order
      .filter(({ id }) => allowedIds.has(String(id)))
      .map(({ id, order: idx }) => Lesson.findByIdAndUpdate(id, { order: idx })));
    res.status(200).json({ success: true, message: 'Reordered' });
  } catch (error) { next(error); }
};
