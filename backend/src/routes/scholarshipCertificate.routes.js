const express = require('express');
const { verifyCertificate } = require('../controllers/scholarshipCertificate.controller');

const router = express.Router();
router.get('/verify/:certificateId', verifyCertificate);

module.exports = router;
