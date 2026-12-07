const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const {
  getExamInfo, startExam, getSession, saveAnswer, submitExam, getMyResult,
  adminListResults, adminPublishResults
} = require('../controllers/scholarshipExam.controller');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();
router.use(protect);
router.get('/:scholarshipId/info', getExamInfo);
router.post('/:scholarshipId/start', startExam);
router.get('/session/:sessionId', getSession);
router.post('/session/:sessionId/answer', saveAnswer);
router.post('/session/:sessionId/submit', submitExam);
router.get('/:scholarshipId/result', getMyResult);
router.get('/:scholarshipId/admin/results', authorize('admin'), adminListResults);
router.post('/:scholarshipId/admin/publish-results', authorize('admin'), adminPublishResults);

module.exports = router;
