const Comment = require('../models/Comment');
const Course = require('../models/Course');
const Purchase = require('../models/Purchase');

const userHasCourseAccess = async (user, courseId) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const course = await Course.findById(courseId).select('price');
  if (!course) return false;
  if (course.price === 0) return true;
  const purchase = await Purchase.findOne({
    user: user._id, course: courseId, status: 'active'
  });
  return Boolean(purchase);
};

// List top-level comments + replies for a course (optionally filtered by lesson)
exports.listComments = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const access = await userHasCourseAccess(req.user, courseId);
    if (!access) {
      return res.status(403).json({ success: false, message: 'Purchase required' });
    }

    const filter = { course: courseId };
    if (req.query.lessonId) filter.lesson = req.query.lessonId;

    const all = await Comment.find(filter).sort({ createdAt: -1 });
    const parents = all.filter((c) => !c.parent);
    const repliesByParent = all.reduce((acc, c) => {
      if (c.parent) {
        const key = String(c.parent);
        (acc[key] ||= []).push(c);
      }
      return acc;
    }, {});

    const data = parents.map((p) => ({
      ...p.toObject(),
      replies: (repliesByParent[String(p._id)] || []).sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      )
    }));

    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
};

exports.createComment = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const access = await userHasCourseAccess(req.user, courseId);
    if (!access) {
      return res.status(403).json({ success: false, message: 'Purchase required' });
    }

    const { text, lessonId, parentId } = req.body;
    if (!text || !String(text).trim()) {
      return res.status(400).json({ success: false, message: 'text is required' });
    }

    const comment = await Comment.create({
      course: courseId,
      lesson: lessonId || null,
      user: req.user._id,
      userName: req.user.name,
      userAvatar: req.user.profileImage || '',
      userRole: req.user.role === 'admin' ? 'admin' : 'user',
      text: String(text).trim(),
      parent: parentId || null
    });

    res.status(201).json({ success: true, data: comment });
  } catch (error) { next(error); }
};

exports.deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }
    const isOwner = String(comment.user) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    // Cascade delete replies for top-level comments
    if (!comment.parent) {
      await Comment.deleteMany({ parent: comment._id });
    }
    await comment.deleteOne();
    res.status(200).json({ success: true, message: 'Comment deleted' });
  } catch (error) { next(error); }
};

exports.toggleLike = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }
    const idx = comment.likes.findIndex((u) => String(u) === String(req.user._id));
    if (idx >= 0) comment.likes.splice(idx, 1);
    else comment.likes.push(req.user._id);
    await comment.save();
    res.status(200).json({ success: true, data: { likes: comment.likes.length, liked: idx < 0 } });
  } catch (error) { next(error); }
};
