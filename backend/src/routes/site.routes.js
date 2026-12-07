const express = require('express');
const {
  getPublicSiteContent
} = require('../controllers/siteContent.controller');

const router = express.Router();

router.get('/content', getPublicSiteContent);

module.exports = router;
