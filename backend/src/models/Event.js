const mongoose = require('mongoose');

const eventImageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, default: null },
  checksum: { type: String, default: null },
  alt: { type: String, trim: true, maxlength: 180, default: '' },
  uploadedAt: { type: Date, default: Date.now }
}, { timestamps: true });

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
  shortDescription: { type: String, trim: true, maxlength: 320, default: '' },
  description: { type: String, trim: true, maxlength: 10000, default: '' },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  eventDate: { type: Date, required: true, index: true },
  coverImage: {
    url: { type: String, required: true },
    publicId: { type: String, default: null },
    checksum: { type: String, default: null },
    alt: { type: String, trim: true, maxlength: 180, default: '' },
    uploadedAt: { type: Date, default: Date.now }
  },
  images: { type: [eventImageSchema], default: [] },
  isFeatured: { type: Boolean, default: false, index: true },
  isPublished: { type: Boolean, default: false, index: true },
  publishedAt: { type: Date, default: null }
}, { timestamps: true });

EventSchema.index({ isPublished: 1, eventDate: -1 });
EventSchema.index({ isPublished: 1, isFeatured: 1, eventDate: -1 });
EventSchema.index({ title: 'text', shortDescription: 'text', category: 'text' });

module.exports = mongoose.model('Event', EventSchema);
