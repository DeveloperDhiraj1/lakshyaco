const mongoose = require('mongoose');

const ScholarshipSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    index: true,
    trim: true,
    lowercase: true
  },
  subtitle: {
    type: String,
    default: ''
  },
  description: {
    type: String,
    default: ''
  },
  bannerImage: {
    type: String,
    default: ''
  },
  fee: {
    type: Number,
    default: 11,
    min: 0
  },
  maximumParticipants: {
    type: Number,
    default: null,
    min: 1
  },
  paidParticipants: {
    type: Number,
    default: 0,
    min: 0
  },
  examEnabled: {
    type: Boolean,
    default: false
  },
  certificateEnabled: {
    type: Boolean,
    default: false
  },
  prizeStructure: {
    type: [{
      rank: { type: Number, min: 1 },
      label: { type: String, trim: true },
      amount: { type: Number, min: 0 }
    }],
    default: []
  },
  examSettings: {
    timezone: { type: String, default: 'Asia/Kolkata' },
    startTime: { type: String, default: '' },
    duration: { type: Number, min: 1, default: 90 },
    totalQuestions: { type: Number, min: 1, default: 0 },
    negativeMarking: { type: Number, min: 0, default: 0.25 },
    instructions: { type: String, default: '' },
    sections: {
      type: [{
        name: { type: String, trim: true },
        questionCount: { type: Number, min: 0 }
      }],
      default: []
    }
  },
  examQuestions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  }],
  resultsPublished: {
    type: Boolean,
    default: false
  },
  examDate: {
    type: Date,
    required: true
  },
  registrationEndsAt: {
    type: Date,
    required: true
  },
  highlights: {
    type: [String],
    default: []
  },
  benefits: {
    type: [String],
    default: []
  },
  eligibility: {
    type: [String],
    default: []
  },
  importantDates: {
    type: [
      {
        label: String,
        date: String,
        description: String
      }
    ],
    default: []
  },
  faqs: {
    type: [
      {
        question: String,
        answer: String
      }
    ],
    default: []
  },
  isActive: {
    type: Boolean,
    default: true
  },
  seoTitle: {
    type: String,
    default: ''
  },
  seoDescription: {
    type: String,
    default: ''
  },
  seoImage: {
    type: String,
    default: ''
  }
}, { timestamps: true });

module.exports = mongoose.model('Scholarship', ScholarshipSchema);