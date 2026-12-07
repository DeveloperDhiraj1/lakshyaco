const mongoose = require('mongoose');

const ReplySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: { type: String, trim: true, default: '' },
  userRole: { type: String, enum: ['admin', 'user'], default: 'user' },
  message: { type: String, required: true, trim: true, maxlength: 2000 }
}, { timestamps: true });

const SupportSchema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true
  },
  lesson: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    default: null
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  userName: { type: String, trim: true, default: '' },
  userEmail: { type: String, trim: true, default: '' },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 4000
  },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'resolved', 'closed'],
    default: 'open',
    index: true
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high'],
    default: 'normal'
  },
  replies: { type: [ReplySchema], default: [] }
}, { timestamps: true });

SupportSchema.index({ course: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Support', SupportSchema);
