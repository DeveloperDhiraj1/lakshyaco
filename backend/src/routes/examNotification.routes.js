const express = require('express');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const controller = require('../controllers/examNotification.controller');
const router = express.Router();

router.get('/', controller.listPublic);
router.get('/reminders/mine', protect, controller.myReminders);
router.post('/:id/reminder', protect, controller.toggleReminder);
router.get('/admin/list', protect, authorize('admin'), controller.adminList);
router.post('/admin', protect, authorize('admin'), controller.create);
router.put('/admin/:id', protect, authorize('admin'), controller.update);
router.delete('/admin/:id', protect, authorize('admin'), controller.remove);
router.post('/admin/sync', protect, authorize('admin'), controller.syncFeeds);
router.get('/:id', controller.getPublicById);
module.exports = router;
