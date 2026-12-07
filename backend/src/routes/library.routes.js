const express = require('express');
const {
  listResources,
  getCategoryStats,
  getResource,
  recordDownload,
  uploadResource,
  listMine,
  adminList,
  adminStats,
  moderate,
  updateResource,
  deleteResource
} = require('../controllers/library.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { optionalAuth } = require('../middlewares/purchase.middleware');
const { upload } = require('../services/upload.service');

const router = express.Router();

// Public listings (optionalAuth so premium gating reflects the viewer)
router.get('/', optionalAuth, listResources);
router.get('/categories', getCategoryStats);

// Admin/teacher endpoints — must come before /:slug catch-all
router.get('/admin/list', protect, authorize('admin'), adminList);
router.get('/admin/stats', protect, authorize('admin'), adminStats);
router.patch('/:id/moderate', protect, authorize('admin'), moderate);

router.get('/mine/list', protect, authorize('teacher', 'admin'), listMine);
router.post('/', protect, authorize('teacher', 'admin'), upload.single('file'), uploadResource);
router.put('/:id', protect, updateResource);
router.delete('/:id', protect, deleteResource);

router.post('/:id/download', optionalAuth, recordDownload);

// Public slug detail — last so it doesn't shadow above
router.get('/:slug', optionalAuth, getResource);

module.exports = router;
