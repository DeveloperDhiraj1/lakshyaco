const express = require('express');
const {
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAllSubscriptions,
  updateSubscriptionStatus,
  getAdminStats,
  getAdminAnalytics,
  getAllResults,
  getTests
} = require('../controllers/admin.controller');
const { getAISettings, updateAISettings } = require('../controllers/appSettings.controller');
const {
  adminListPayouts,
  createTeacherPayout
} = require('../controllers/payout.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

const router = express.Router();

// All admin routes are protected and require admin role
router.use(protect, authorize('admin'));

router.get('/users', getAllUsers);
router.put('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

router.get('/subscriptions', getAllSubscriptions);
router.put('/subscriptions/:id', updateSubscriptionStatus);

router.get('/stats', getAdminStats);
router.get('/analytics', getAdminAnalytics);
router.get('/results', getAllResults);
router.get('/tests', getTests);

router.get('/ai-settings', getAISettings);
router.put('/ai-settings', updateAISettings);

router.get('/teacher-payouts', adminListPayouts);
router.post('/teacher-payouts/:teacherId', createTeacherPayout);

const {
  getAdminSiteContent,
  updateSiteContent,
  uploadHomeBannerPoster,
  deleteHomeBannerPoster,
  uploadPromoPoster,
  uploadTeacherImage,
  uploadStudentImage,
  deleteGalleryItem,
  toggleGalleryItem,
  updateGalleryItem,
  replaceGalleryImage,
  seedDefaultStudents
} = require('../controllers/siteContent.controller');
const { upload } = require('../services/upload.service');

router.get('/site', getAdminSiteContent);
router.put('/site', updateSiteContent);
router.post('/site/banner', upload.single('file'), uploadHomeBannerPoster);
router.delete('/site/banner', deleteHomeBannerPoster);
router.post('/site/posters', upload.single('file'), uploadPromoPoster);
router.post('/site/teachers', upload.single('file'), uploadTeacherImage);
router.post('/site/students', upload.single('file'), uploadStudentImage);
router.post('/site/students/seed-defaults', seedDefaultStudents);
router.patch('/site/:type/:id', updateGalleryItem);
router.post('/site/:type/:id/replace-image', upload.single('file'), replaceGalleryImage);
router.delete('/site/:type/:id', deleteGalleryItem);
router.patch('/site/:type/:id/toggle', toggleGalleryItem);

module.exports = router;
