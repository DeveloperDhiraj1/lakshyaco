const express = require('express');
const {
  listLessons,
  getLesson,
  markLessonComplete,
  createLesson,
  updateLesson,
  deleteLesson,
  reorderLessons
} = require('../controllers/lesson.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { optionalAuth } = require('../middlewares/purchase.middleware');

const router = express.Router();

// Public listing (with optional auth so we can detect purchased users)
router.get('/course/:courseId', optionalAuth, listLessons);

// Authenticated lesson access (handles preview + purchase logic internally)
router.get('/:lessonId', protect, getLesson);
router.post('/:lessonId/complete', protect, markLessonComplete);

// Admin CRUD
router.post('/course/:courseId', protect, authorize('admin', 'teacher'), createLesson);
router.put('/:lessonId', protect, authorize('admin', 'teacher'), updateLesson);
router.delete('/:lessonId', protect, authorize('admin', 'teacher'), deleteLesson);
router.post('/course/:courseId/reorder', protect, authorize('admin', 'teacher'), reorderLessons);

module.exports = router;
