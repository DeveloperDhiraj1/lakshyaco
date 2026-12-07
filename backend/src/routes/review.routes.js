const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { createReview, getPublicReviews } = require('../controllers/review.controller');
const { protect } = require('../middlewares/auth.middleware');

// Limit review submissions to 1 per 15 minutes per IP to prevent spam
const reviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1,
  message: { success: false, message: 'You can only submit one review every 15 minutes. Please try again later.' }
});

router.route('/')
  .post(protect, reviewLimiter, createReview)
  .get(getPublicReviews);

module.exports = router;
