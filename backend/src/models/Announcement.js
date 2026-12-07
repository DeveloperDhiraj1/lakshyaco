const mongoose = require('mongoose');

const AnnouncementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true, maxlength: 10000 },
  audience: { type: String, enum: ['all', 'course', 'custom'], required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', default: null },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipientCount: { type: Number, default: 0 },
  queuedCount: { type: Number, default: 0 },
  customRecipientCount: { type: Number, default: 0 },
  status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued' },
  sentAt: Date
}, { timestamps: true });

AnnouncementSchema.index({ sender: 1, createdAt: -1 });
module.exports = mongoose.model('Announcement', AnnouncementSchema);
