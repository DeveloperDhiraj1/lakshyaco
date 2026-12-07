const mongoose = require('mongoose');

const ScholarshipPaymentSchema = new mongoose.Schema({
  scholarship: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Scholarship',
    required: true,
    index: true
  },
  registration: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ScholarshipRegistration',
    required: true,
    index: true
  },
  orderId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  paymentId: {
    type: String,
    default: ''
  },
  signature: {
    type: String,
    default: ''
  },
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'INR'
  },
  status: {
    type: String,
    enum: ['created', 'paid', 'failed'],
    default: 'created'
  },
  receiptNumber: {
    type: String,
    default: ''
  },
  receiptUrl: {
    type: String,
    default: ''
  },
  paidAt: {
    type: Date,
    default: null
  },
  gateway: {
    type: String,
    default: 'razorpay'
  }
}, { timestamps: true });

module.exports = mongoose.model('ScholarshipPayment', ScholarshipPaymentSchema);