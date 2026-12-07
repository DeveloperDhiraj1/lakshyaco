const Purchase = require('../models/Purchase');
const Course = require('../models/Course');

// Optional auth — sets req.user when a valid Bearer token is sent,
// otherwise continues silently. Used on routes that have both guest
// and logged-in behaviour (course details, lesson preview).
const optionalAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) return next();
    const token = header.split(' ')[1];
    if (!token) return next();

    const jwt = require('jsonwebtoken');
    const User = require('../models/User');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
  } catch {
    // Treat as guest on any failure — don't surface auth errors here.
  }
  return next();
};

// Verify the logged-in user owns an active Purchase for `req.params.courseId`
// (or `req.body.courseId`). Admins bypass automatically.
// Use AFTER `protect` so req.user is populated.
const verifyPurchase = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    if (req.user.role === 'admin') return next();

    const courseId = req.params.courseId || req.body.courseId || req.query.courseId;
    if (!courseId) {
      return res.status(400).json({ success: false, message: 'courseId is required' });
    }

    const course = await Course.findById(courseId).select('price status');
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    // Free courses (price = 0) auto-grant access without a Purchase row.
    if (course.price === 0) {
      req.course = course;
      return next();
    }

    const purchase = await Purchase.findOne({
      user: req.user._id,
      course: courseId,
      status: 'active'
    });

    if (!purchase) {
      return res.status(403).json({
        success: false,
        message: 'Purchase required to access this resource',
        code: 'PURCHASE_REQUIRED'
      });
    }

    // Expired check (for time-limited courses)
    if (purchase.expiresAt && purchase.expiresAt < new Date()) {
      purchase.status = 'expired';
      await purchase.save();
      return res.status(403).json({
        success: false,
        message: 'Course access has expired',
        code: 'PURCHASE_EXPIRED'
      });
    }

    req.purchase = purchase;
    req.course = course;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = { verifyPurchase, optionalAuth };
