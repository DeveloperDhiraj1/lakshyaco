const mongoose = require('mongoose');

const LessonSchema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Lesson title is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  videoUrl: {
    type: String,
    required: [true, 'Video URL is required'],
    trim: true
  },
  thumbnail: {
    type: String,
    default: ''
  },
  duration: {
    // duration in seconds
    type: Number,
    default: 0,
    min: 0
  },
  order: {
    type: Number,
    required: true,
    default: 0,
    index: true
  },
  section: {
    type: String,
    trim: true,
    default: 'Introduction'
  },
  isPreview: {
    type: Boolean,
    default: false,
    index: true
  },
  resources: [
    {
      label: { type: String, trim: true },
      url: { type: String, trim: true }
    }
  ]
}, {
  timestamps: true
});

LessonSchema.index({ course: 1, order: 1 });

module.exports = mongoose.model('Lesson', LessonSchema);
