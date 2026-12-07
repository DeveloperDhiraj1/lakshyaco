const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['announcement', 'exam_reminder', 'system'], default: 'system', index: true },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  message: { type: String, required: true, trim: true, maxlength: 1200 },
  link: { type: String, trim: true, maxlength: 500, default: '' },
  readAt: { type: Date, default: null, index: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

NotificationSchema.index({ recipient: 1, createdAt: -1 });
module.exports = mongoose.model('Notification', NotificationSchema);
