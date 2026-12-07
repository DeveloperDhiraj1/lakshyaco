const mongoose = require('mongoose');
const { EXAM_CATEGORY_SLUGS } = require('../constants/categories');

const CourseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Course title is required'],
    trim: true,
    maxlength: 200
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    index: true,
    lowercase: true,
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  shortDescription: {
    type: String,
    trim: true,
    maxlength: 300
  },
  thumbnail: {
    type: String,
    default: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80'
  },
  instructor: {
    type: String,
    required: [true, 'Instructor name is required'],
    trim: true
  },
  instructorBio: {
    type: String,
    trim: true,
    default: ''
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
  price: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },
  mrp: {
    type: Number,
    min: 0,
    default: 0
  },
  category: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  examCategory: {
    type: String,
    enum: EXAM_CATEGORY_SLUGS,
    default: 'other-competitive',
    index: true
  },
  level: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner',
    index: true
  },
  duration: {
    // total hours of content
    type: Number,
    default: 0,
    min: 0
  },
  totalLessons: {
    type: Number,
    default: 0,
    min: 0
  },
  language: {
    type: String,
    default: 'English'
  },
  tags: {
    type: [String],
    default: []
  },
  whatYouLearn: {
    type: [String],
    default: []
  },
  requirements: {
    type: [String],
    default: []
  },
  rating: {
    type: Number,
    default: 4.7,
    min: 0,
    max: 5
  },
  enrolledCount: {
    type: Number,
    default: 0,
    min: 0
  },
  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
    index: true
  },
  publishedAt: {
    type: Date
  }
}, {
  timestamps: true
});

CourseSchema.index({ title: 'text', description: 'text', tags: 'text', instructor: 'text' });

module.exports = mongoose.model('Course', CourseSchema);
