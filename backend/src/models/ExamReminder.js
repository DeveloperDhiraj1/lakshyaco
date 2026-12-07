const mongoose = require('mongoose');

const ExamReminderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  examNotification: { type: mongoose.Schema.Types.ObjectId, ref: 'ExamNotification', required: true, index: true },
  remindAt: { type: Date, required: true, index: true },
  notifiedAt: { type: Date, default: null, index: true }
}, { timestamps: true });

ExamReminderSchema.index({ user: 1, examNotification: 1 }, { unique: true });
module.exports = mongoose.model('ExamReminder', ExamReminderSchema);
