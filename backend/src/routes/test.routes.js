const express = require('express');
const {
  createTest,
  getTests,
  getTestForAttempt,
  getTestFull,
  submitTest,
  getResultDetails,
  getMyResults,
  getAdminStats,
  toggleTestStatus,
  updateTest,
  deleteTest,
  assignQuestions,
  getAllResults,
  getAdminAnalytics,
  getLeaderboard,
  getMyRank,
  translateTestQuestions
} = require('../controllers/test.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const teacherTestController = require('../controllers/teacherTest.controller');

const router = express.Router();

// Public-for-authed-users leaderboard for a given exam category
router.get('/leaderboard', protect, getLeaderboard);

// Current user's rank summary across categories
router.get('/my-rank', protect, getMyRank);

// General student/admin list
router.get('/', protect, getTests);

// Student Exam attempt route (strips answers for integrity)
router.get('/:id/attempt', protect, getTestForAttempt);

// Student Submit exam evaluation
router.post('/submit', protect, submitTest);

// Bulk-translate questions of a test into target language (cached on Question docs)
router.post('/translate-questions', protect, translateTestQuestions);

// Student retrieve own results history
router.get('/results', protect, getMyResults);

// Student retrieve results scorecard
router.get('/results/:id', protect, getResultDetails);

// Teacher-owned mock tests and their student progress (routes must precede /:id routes).
router.get('/teacher/mine', protect, authorize('teacher', 'admin'), teacherTestController.listMine);
router.post('/teacher', protect, authorize('teacher', 'admin'), teacherTestController.createMine);
router.put('/teacher/:id', protect, authorize('teacher', 'admin'), teacherTestController.updateMine);
router.put('/teacher/:id/publish', protect, authorize('teacher', 'admin'), teacherTestController.setPublished);
router.delete('/teacher/:id', protect, authorize('teacher', 'admin'), teacherTestController.deleteMine);
router.get('/teacher/:id/participants', protect, authorize('teacher', 'admin'), teacherTestController.getParticipants);

// Admin Test management
router.get('/admin/stats', protect, authorize('admin'), getAdminStats);
router.get('/admin/analytics', protect, authorize('admin'), getAdminAnalytics);
router.get('/admin/results', protect, authorize('admin'), getAllResults);
router.post('/', protect, authorize('admin'), createTest);
router.get('/:id/full', protect, authorize('admin'), getTestFull);
router.put('/:id', protect, authorize('admin'), updateTest);
router.delete('/:id', protect, authorize('admin'), deleteTest);
router.put('/:id/toggle', protect, authorize('admin'), toggleTestStatus);
router.put('/:id/assign-questions', protect, authorize('admin'), assignQuestions);

module.exports = router;
