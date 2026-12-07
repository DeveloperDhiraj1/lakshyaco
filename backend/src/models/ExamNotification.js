const mongoose = require('mongoose');

const ExamNotificationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 220 },
  organization: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, default: 'Government', trim: true },
  description: { type: String, trim: true, maxlength: 1000 },
  articleContent: { type: String, trim: true, maxlength: 100000 },
  vacancies: { type: String, trim: true, maxlength: 5000 },
  ageLimit: { type: String, trim: true, maxlength: 5000 },
  selectionProcess: { type: String, trim: true, maxlength: 10000 },
  syllabus: { type: String, trim: true, maxlength: 20000 },
  howToApply: { type: String, trim: true, maxlength: 10000 },
  applicationStart: Date,
  applicationEnd: Date,
  examDate: Date,
  officialUrl: { type: String, trim: true },
  applyUrl: { type: String, trim: true },
  notificationUrl: { type: String, trim: true },
  fee: { type: String, trim: true },
  feeDetails: [{ category: { type: String, trim: true }, amount: { type: String, trim: true }, note: { type: String, trim: true } }],
  eligibility: { type: String, trim: true },
  sourceVerifiedAt: Date,
  editorialReviewed: { type: Boolean, default: false },
  status: { type: String, enum: ['draft', 'published', 'closed'], default: 'draft', index: true },
  sourceType: { type: String, enum: ['manual', 'automatic'], default: 'manual', index: true },
  sourceUrl: String,
  externalId: { type: String, sparse: true, unique: true },
  publishedAt: Date,
  lastSyncedAt: Date
}, { timestamps: true });

ExamNotificationSchema.index({ status: 1, applicationEnd: 1, createdAt: -1 });
module.exports = mongoose.model('ExamNotification', ExamNotificationSchema);
