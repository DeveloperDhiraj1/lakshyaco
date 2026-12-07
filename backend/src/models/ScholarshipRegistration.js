const mongoose = require('mongoose');

const ScholarshipRegistrationSchema = new mongoose.Schema({
  scholarship: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Scholarship',
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  examEligible: {
    type: Boolean,
    default: false
  },
  scholarshipTitle: {
    type: String,
    required: true,
    trim: true
  },
  scholarshipSlug: {
    type: String,
    required: true,
    index: true
  },
  scholarshipId: {
    type: String,
    default: '',
    index: true
  },
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  gender: {
    type: String,
    required: true,
    enum: ['Male', 'Female', 'Other']
  },
  dob: {
    type: Date,
    required: true
  },
  college: {
    type: String,
    required: true,
    trim: true
  },
  university: {
    type: String,
    required: true,
    trim: true
  },
  course: {
    type: String,
    required: true,
    trim: true
  },
  branch: {
    type: String,
    required: true,
    trim: true
  },
  semester: {
    type: String,
    required: true,
    trim: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  pincode: {
    type: String,
    required: true,
    trim: true
  },
  photoUrl: {
    type: String,
    required: true
  },
  referralCode: {
    type: String,
    default: ''
  },
  passwordHash: {
    type: String,
    select: false,
    default: ''
  },
  acceptedTerms: {
    type: Boolean,
    default: false
  },
  amount: {
    type: Number,
    default: 11
  },
  orderId: {
    type: String,
    default: '',
    index: true
  },
  paymentId: {
    type: String,
    default: ''
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'created', 'paid', 'failed'],
    default: 'pending'
  },
  status: {
    type: String,
    enum: ['draft', 'pending_payment', 'registered', 'cancelled', 'failed'],
    default: 'draft'
  },
  receiptNumber: {
    type: String,
    default: '',
    index: true
  },
  receiptUrl: {
    type: String,
    default: ''
  },
  paidAt: {
    type: Date,
    default: null
  },
  examDate: {
    type: Date,
    default: null
  },
  message: {
    type: String,
    default: 'Exam will be available on 8 July 2026.'
  }
}, { timestamps: true });

module.exports = mongoose.model('ScholarshipRegistration', ScholarshipRegistrationSchema);