const express = require('express');
const {
  listCourses,
  getCategories,
  getCourseBySlug,
  getFeaturedCourses,
  getCourseStats,
  getMyCourses,
  adminListCourses,
  adminGetCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  toggleCourseStatus
} = require('../controllers/course.controller');
const {
  createCourseOrder,
  verifyCoursePayment,
  adminListPayments,
  adminListPurchases,
  adminGrantPurchase,
  adminUpdatePurchaseStatus
} = require('../controllers/coursePayment.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { optionalAuth } = require('../middlewares/purchase.middleware');

const router = express.Router();

// Public
router.get('/', listCourses);
router.get('/categories', getCategories);
router.get('/featured', getFeaturedCourses);
router.get('/stats', getCourseStats);

// Authenticated student
router.get('/my-courses', protect, getMyCourses);

// Admin-only management endpoints (kept BEFORE the public /:slug catch-all)
router.get('/admin/list', protect, authorize('admin', 'teacher'), adminListCourses);
router.get('/admin/payments', protect, authorize('admin'), adminListPayments);
router.get('/admin/purchases', protect, authorize('admin'), adminListPurchases);
router.post('/admin/grant', protect, authorize('admin'), adminGrantPurchase);
router.put('/admin/purchases/:id', protect, authorize('admin'), adminUpdatePurchaseStatus);
router.get('/admin/:id', protect, authorize('admin', 'teacher'), adminGetCourse);

router.post('/', protect, authorize('admin', 'teacher'), createCourse);
router.put('/:id', protect, authorize('admin', 'teacher'), updateCourse);
router.delete('/:id', protect, authorize('admin', 'teacher'), deleteCourse);
router.patch('/:id/toggle', protect, authorize('admin', 'teacher'), toggleCourseStatus);

// Razorpay checkout for a course
router.post('/:courseId/checkout', protect, createCourseOrder);
router.post('/payment/verify', protect, verifyCoursePayment);

// Public — single course by slug (LAST, after admin routes to avoid shadowing)
router.get('/:slug', optionalAuth, getCourseBySlug);

module.exports = router;
