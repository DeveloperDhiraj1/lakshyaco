const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const controller = require('../controllers/event.controller');

const uploadDirectory = path.join(__dirname, '../../uploads/events-tmp');
fs.mkdirSync(uploadDirectory, { recursive: true });

const eventUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 13, fields: 20, fieldSize: 16 * 1024 },
  fileFilter: (_req, file, callback) => {
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (allowed.has(file.mimetype)) return callback(null, true);
    return callback(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only JPG, PNG, and WEBP images are accepted.'));
  }
});

const imageFields = eventUpload.fields([
  { name: 'cover', maxCount: 1 },
  { name: 'images', maxCount: 12 }
]);

const parseImages = (req, res, next) => imageFields(req, res, (error) => {
  if (!error) return next();
  const message = error.code === 'LIMIT_FILE_SIZE'
    ? 'Each image must be 5 MB or smaller.'
    : error.code === 'LIMIT_FILE_COUNT'
      ? 'Upload up to 12 photos at a time, plus one cover image.'
      : error.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Use the cover and images fields with JPG, PNG, or WEBP files.'
        : 'Unable to process the uploaded images.';
  return res.status(400).json({ success: false, message });
});

const router = express.Router();

router.get('/homepage', controller.listHomepageMoments);
router.get('/featured', controller.listFeaturedEvents);
router.get('/admin', protect, authorize('admin'), controller.adminListEvents);
router.get('/admin/stats', protect, authorize('admin'), controller.adminEventStats);
router.get('/admin/:id', protect, authorize('admin'), controller.adminGetEvent);
router.get('/', controller.listPublicEvents);
router.get('/:slug', controller.getPublicEventBySlug);
router.post('/', protect, authorize('admin'), parseImages, controller.createEvent);
router.put('/:id', protect, authorize('admin'), parseImages, controller.updateEvent);
router.post('/:id/images', protect, authorize('admin'), parseImages, controller.addEventImages);
router.delete('/:id/images/:imageId', protect, authorize('admin'), controller.removeEventImage);
router.patch('/:id/publish', protect, authorize('admin'), controller.setEventPublished);
router.patch('/:id/featured', protect, authorize('admin'), controller.setEventFeatured);
router.delete('/:id', protect, authorize('admin'), controller.deleteEvent);

module.exports = router;
