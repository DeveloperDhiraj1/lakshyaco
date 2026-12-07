const mongoose = require('mongoose');
const { EXAM_CATEGORY_SLUGS } = require('../constants/categories');

const TestSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a test title'],
    trim: true
  },
  duration: {
    type: Number,
    required: [true, 'Please add duration in minutes'],
    min: [1, 'Duration must be at least 1 minute']
  },
  negativeMarking: {
    type: Number,
    default: 0.25 // marks deducted per incorrect answer
  },
  questions: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question'
    }
  ],
  totalMarks: {
    type: Number,
    required: true,
    default: 100
  },
  generatedByAI: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  examCategory: {
    type: String,
    required: [true, 'Please specify an exam category'],
    enum: EXAM_CATEGORY_SLUGS,
    default: 'other-competitive',
    index: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

TestSchema.index({ createdBy: 1, createdAt: -1 });

module.exports = mongoose.model('Test', TestSchema);
