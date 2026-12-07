const mongoose = require('mongoose');
const { LIBRARY_TYPE_SLUGS } = require('../constants/categories');

const LIBRARY_CATEGORIES = LIBRARY_TYPE_SLUGS;

const LibraryResourceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: 200,
    index: 'text'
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
    trim: true,
    default: ''
  },
  category: {
    type: String,
    required: true,
    enum: LIBRARY_CATEGORIES,
    index: true
  },
  subject: {
    type: String,
    trim: true,
    default: '',
    index: true
  },
  tags: {
    type: [String],
    default: [],
    index: true
  },
  fileUrl: {
    type: String,
    required: [true, 'File URL is required'],
    trim: true
  },
  fileName: {
    type: String,
    trim: true,
    default: ''
  },
  fileSize: {
    type: Number,
    default: 0
  },
  fileType: {
    type: String,
    trim: true,
    default: 'application/pdf'
  },
  pageCount: {
    type: Number,
    default: 0
  },
  thumbnail: {
    type: String,
    default: ''
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  uploaderName: {
    type: String,
    trim: true,
    default: ''
  },
  uploaderRole: {
    type: String,
    enum: ['teacher', 'admin'],
    required: true
  },
  isPremium: {
    type: Boolean,
    default: false,
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    index: true
  },
  rejectionReason: {
    type: String,
    default: ''
  },
  downloads: {
    type: Number,
    default: 0,
    index: true
  },
  views: {
    type: Number,
    default: 0
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  publishedAt: {
    type: Date
  }
}, { timestamps: true });

LibraryResourceSchema.index({ title: 'text', description: 'text', tags: 'text', subject: 'text' });
LibraryResourceSchema.index({ status: 1, createdAt: -1 });
LibraryResourceSchema.index({ category: 1, status: 1 });

LibraryResourceSchema.statics.CATEGORIES = LIBRARY_CATEGORIES;

module.exports = mongoose.model('LibraryResource', LibraryResourceSchema);
module.exports.CATEGORIES = LIBRARY_CATEGORIES;
