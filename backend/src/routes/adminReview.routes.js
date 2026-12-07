const express = require('express');
const router = express.Router();
const { getAdminReviews, updateReviewStatus, deleteReview } = require('../controllers/review.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/role.middleware');

// Apply protection and authorization to all admin routes
router.use(protect);
router.use(authorize('admin'));

router.route('/')
  .get(getAdminReviews);

router.route('/:id/status')
  .patch(updateReviewStatus);

router.route('/:id')
  .delete(deleteReview);

module.exports = router;
