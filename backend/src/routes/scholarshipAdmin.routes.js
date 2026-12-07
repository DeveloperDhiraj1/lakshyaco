const express = require('express');
const {
  adminListScholarships,
  adminCreateScholarship,
  adminUpdateScholarship,
  adminDeleteScholarship,
  adminListRegistrations,
  adminExportRegistrations,
  adminSendReminder
} = require('../controllers/scholarship.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');
const { upload } = require('../services/upload.service');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/scholarships', adminListScholarships);
router.post('/scholarships', upload.single('bannerImage'), adminCreateScholarship);
router.put('/scholarships/:id', upload.single('bannerImage'), adminUpdateScholarship);
router.delete('/scholarships/:id', adminDeleteScholarship);

router.get('/registrations', adminListRegistrations);
router.get('/registrations/export', adminExportRegistrations);
router.post('/registrations/:id/reminder', adminSendReminder);

module.exports = router;