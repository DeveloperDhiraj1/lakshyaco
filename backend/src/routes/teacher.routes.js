const express = require('express');
const { getDashboardStats } = require('../controllers/teacher.controller');
const { getTeacherPayoutSummary } = require('../controllers/payout.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

router.get('/dashboard-stats', protect, authorize('teacher', 'admin'), getDashboardStats);
router.get('/payouts', protect, authorize('teacher', 'admin'), getTeacherPayoutSummary);

module.exports = router;
