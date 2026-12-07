const mongoose = require('mongoose');

const TeacherPayoutSchema = new mongoose.Schema({
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  grossAmount: {
    type: Number,
    required: true,
    min: 0
  },
  commissionAmount: {
    type: Number,
    required: true,
    min: 0
  },
  commissionPercent: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['requested', 'paid', 'rejected'],
    default: 'paid',
    index: true
  },
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'upi', 'cash', 'other'],
    default: 'bank_transfer'
  },
  reference: {
    type: String,
    trim: true,
    maxlength: 200,
    default: ''
  },
  note: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  },
  courseBreakdown: [{
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course' },
    grossAmount: { type: Number, min: 0 },
    teacherAmount: { type: Number, min: 0 }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  paidAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

TeacherPayoutSchema.index({ teacher: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('TeacherPayout', TeacherPayoutSchema);
