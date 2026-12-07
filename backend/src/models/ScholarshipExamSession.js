const mongoose = require('mongoose');

const ScholarshipExamSessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  scholarship: { type: mongoose.Schema.Types.ObjectId, ref: 'Scholarship', required: true, index: true },
  registration: { type: mongoose.Schema.Types.ObjectId, ref: 'ScholarshipRegistration', required: true },
  questions: [{
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    options: { type: [String], required: true },
    selectedAnswer: { type: Number, default: null },
    markedForReview: { type: Boolean, default: false }
  }],
  startedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  submittedAt: { type: Date, default: null },
  status: {
    type: String,
    enum: ['NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'EXPIRED'],
    default: 'IN_PROGRESS',
    index: true
  },
  correctAnswers: { type: Number, default: 0 },
  wrongAnswers: { type: Number, default: 0 },
  unattempted: { type: Number, default: 0 },
  score: { type: Number, default: 0 },
  timeTaken: { type: Number, default: 0 }
}, { timestamps: true });

ScholarshipExamSessionSchema.index({ registration: 1 }, { unique: true });

module.exports = mongoose.model('ScholarshipExamSession', ScholarshipExamSessionSchema);
