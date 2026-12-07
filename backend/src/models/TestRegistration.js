const mongoose = require('mongoose');

const TestRegistrationSchema = new mongoose.Schema({
  test: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: true,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed'],
    default: 'in_progress',
    index: true
  },
  attemptCount: {
    type: Number,
    default: 0,
    min: 0
  },
  latestResult: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Result',
    default: null
  },
  registeredAt: {
    type: Date,
    default: Date.now
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date,
    default: null
  }
}, { timestamps: true });

TestRegistrationSchema.index({ test: 1, user: 1 }, { unique: true });
TestRegistrationSchema.index({ test: 1, registeredAt: -1 });

module.exports = mongoose.model('TestRegistration', TestRegistrationSchema);
