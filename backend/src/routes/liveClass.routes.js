const express = require('express');
const {
  listLiveClasses,
  getUpcomingLiveClasses,
  getLiveClass,
  joinLiveClass,
  adminListLiveClasses,
  createLiveClass,
  updateLiveClass,
  deleteLiveClass
} = require('../controllers/liveClass.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { optionalAuth } = require('../middlewares/purchase.middleware');

const router = express.Router();

router.get('/', listLiveClasses);
router.get('/upcoming', getUpcomingLiveClasses);

router.get('/admin/list', protect, authorize('admin'), adminListLiveClasses);
router.post('/', protect, authorize('admin'), createLiveClass);
router.put('/:id', protect, authorize('admin'), updateLiveClass);
router.delete('/:id', protect, authorize('admin'), deleteLiveClass);

router.post('/:id/join', protect, joinLiveClass);
router.get('/:id', optionalAuth, getLiveClass);

module.exports = router;
