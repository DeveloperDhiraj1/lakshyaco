const mongoose = require('mongoose');
const { EXAM_CATEGORY_SLUGS } = require('../constants/categories');

const LiveClassSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  instructor: {
    type: String,
    required: [true, 'Instructor name is required'],
    trim: true
  },
  instructorAvatar: {
    type: String,
    default: 'https://res.cloudinary.com/mock-cloud/image/upload/v1/default-avatar.png'
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
    index: true
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    default: null,
    index: true
  },
  thumbnail: {
    type: String,
    default: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=800&q=80'
  },
  startTime: {
    type: Date,
    required: [true, 'Start time is required'],
    index: true
  },
  endTime: {
    type: Date,
    required: [true, 'End time is required']
  },
  meetingLink: {
    type: String,
    required: [true, 'Meeting link is required'],
    trim: true
  },
  meetingPassword: {
    type: String,
    trim: true,
    default: ''
  },
  category: {
    type: String,
    trim: true,
    default: 'General',
    index: true
  },
  examCategory: {
    type: String,
    enum: EXAM_CATEGORY_SLUGS,
    default: 'other-competitive',
    index: true
  },
  isFree: {
    // If true, any logged-in user can join (bypasses course purchase check)
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['scheduled', 'live', 'completed', 'cancelled'],
    default: 'scheduled',
    index: true
  },
  recordingUrl: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

LiveClassSchema.virtual('isLiveNow').get(function () {
  const now = new Date();
  return this.startTime <= now && now <= this.endTime && this.status !== 'cancelled';
});

LiveClassSchema.set('toJSON', { virtuals: true });
LiveClassSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('LiveClass', LiveClassSchema);
