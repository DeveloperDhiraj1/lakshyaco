const express = require('express');
const { upload } = require('../services/upload.service');
const {
  getActiveScholarship,
  getActiveScholarships,
  getMyScholarshipRegistration,
  createScholarshipRegistration,
  verifyScholarshipPayment,
  getScholarshipReceipt
} = require('../controllers/scholarship.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/active', getActiveScholarship);
router.get('/active-list', getActiveScholarships);
router.get('/me', protect, getMyScholarshipRegistration);
router.post('/register', upload.single('photo'), createScholarshipRegistration);
router.post('/verify', verifyScholarshipPayment);
router.get('/receipt/:id', getScholarshipReceipt);
router.get('/:slug', getActiveScholarship);

module.exports = router;