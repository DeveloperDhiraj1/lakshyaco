const mongoose = require('mongoose');

const PurchaseSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true
  },
  payment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment',
    default: null
  },
  amountPaid: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'expired', 'refunded', 'failed'],
    default: 'pending',
    index: true
  },
  // null = lifetime access
  expiresAt: {
    type: Date,
    default: null
  },
  progress: {
    completedLessons: {
      type: [mongoose.Schema.Types.ObjectId],
      default: []
    },
    percentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    lastWatchedLesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson',
      default: null
    }
  }
}, {
  timestamps: true
});

// A user can buy a course only once (active purchase).
PurchaseSchema.index({ user: 1, course: 1 }, { unique: true });

module.exports = mongoose.model('Purchase', PurchaseSchema);
