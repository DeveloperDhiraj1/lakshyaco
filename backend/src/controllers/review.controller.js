const Review = require('../models/review.model');


// @desc    Create a new review
// @route   POST /api/reviews
// @access  Public
exports.createReview = async (req, res, next) => {
  try {
    const { rating, title, message, course, occupation, college } = req.body;
    if (!req.user) return res.status(401).json({ success: false, message: 'Please login to submit a review' });

    const review = await Review.create({
      name: req.user.name,
      email: req.user.email,
      photo: req.user.profileImage || '',
      rating,
      title,
      message,
      course,
      occupation,
      college,
      status: 'Approved'
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your review. It is now visible on LakshyaCo.',
      data: review
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all approved reviews for public website
// @route   GET /api/reviews
// @access  Public
exports.getPublicReviews = async (req, res, next) => {
  try {
    // Can add pagination if needed
    const reviews = await Review.find({ status: { $ne: 'Rejected' } })
      .sort('-createdAt')
      .limit(50); // Hard limit for safety

    res.status(200).json({
      success: true,
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all reviews for admin panel
// @route   GET /api/admin/reviews
// @access  Private/Admin
exports.getAdminReviews = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    
    let query = {};
    
    if (status && status !== 'All') {
      query.status = status;
    }
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }

    const reviews = await Review.find(query).sort('-createdAt');

    res.status(200).json({
      success: true,
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update review status (Approve/Reject)
// @route   PATCH /api/admin/reviews/:id/status
// @access  Private/Admin
exports.updateReviewStatus = async (req, res, next) => {
  try {
    const { status } = req.body; // 'Approved' or 'Rejected'
    
    if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    review.status = status;
    if (status === 'Approved') {
      review.approvedBy = req.user._id;
      review.approvedAt = Date.now();
    }

    await review.save();

    res.status(200).json({
      success: true,
      message: `Review ${status.toLowerCase()} successfully`,
      data: review
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a review
// @route   DELETE /api/admin/reviews/:id
// @access  Private/Admin
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    await review.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
