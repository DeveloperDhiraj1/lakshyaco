const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true
  },
  lesson: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lesson',
    default: null,
    index: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    trim: true,
    default: ''
  },
  userAvatar: {
    type: String,
    default: ''
  },
  userRole: {
    type: String,
    enum: ['admin', 'user'],
    default: 'user'
  },
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null,
    index: true
  },
  likes: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    default: []
  }
}, { timestamps: true });

CommentSchema.index({ course: 1, lesson: 1, createdAt: -1 });

module.exports = mongoose.model('Comment', CommentSchema);
