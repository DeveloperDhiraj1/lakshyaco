const mongoose = require('mongoose');

const CompletedChallengeSchema = new mongoose.Schema({
  challengeId: { type: String, required: true, trim: true, maxlength: 80 },
  xp: { type: Number, required: true, min: 0, max: 500 },
  completedAt: { type: Date, required: true, default: Date.now }
}, { _id: false });

const CodeLabProgressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  completedChallenges: { type: [CompletedChallengeSchema], default: [] },
  totalXp: { type: Number, min: 0, default: 0 },
  lastActivityAt: { type: Date, default: null }
}, { timestamps: true });

module.exports = mongoose.model('CodeLabProgress', CodeLabProgressSchema);
