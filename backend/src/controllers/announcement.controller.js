const Announcement = require('../models/Announcement');
const User = require('../models/User');
const Course = require('../models/Course');
const Purchase = require('../models/Purchase');
const Notification = require('../models/Notification');
const { getQueue } = require('../jobs/queue');
const { getAnnouncementTemplate } = require('../services/email.service');
const { isValidEmail } = require('../utils/otpGenerator');

exports.list = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { sender: req.user._id };
    const data = await Announcement.find(filter).populate('course', 'title').sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

exports.courses = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? { status: { $ne: 'archived' } } : { teacher: req.user._id, status: { $ne: 'archived' } };
    const data = await Course.find(filter).select('_id title enrolledCount').sort({ createdAt: -1 }).lean();
    res.json({ success: true, data });
  } catch (error) { next(error); }
};

exports.create = async (req, res, next) => {
  try {
    const { title, message, audience = 'all', course: courseId } = req.body;
    if (!title?.trim() || !message?.trim()) return res.status(400).json({ success: false, message: 'Title and message are required' });
    if (req.user.role === 'teacher' && audience !== 'course') return res.status(403).json({ success: false, message: 'Teachers can announce only to course learners' });
    if (!['all', 'course', 'custom'].includes(audience)) return res.status(400).json({ success: false, message: 'Invalid announcement audience' });
    if (audience === 'custom' && req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Only admins can email custom recipients' });

    let course = null;
    if (audience === 'course') {
      course = await Course.findById(courseId).select('_id title slug teacher');
      if (!course) return res.status(404).json({ success: false, message: 'Course not found' });
      if (req.user.role !== 'admin' && String(course.teacher) !== String(req.user._id)) return res.status(403).json({ success: false, message: 'You can announce only for your own course' });
    }
    let recipients = [];
    if (audience === 'custom') {
      const submittedEmails = Array.isArray(req.body.recipientEmails)
        ? req.body.recipientEmails
        : String(req.body.recipientEmails || '').split(/[\s,;]+/);
      const recipientEmails = [...new Set(submittedEmails.map((email) => String(email).trim().toLowerCase()).filter(Boolean))];
      if (!recipientEmails.length) return res.status(400).json({ success: false, message: 'Add at least one email address' });
      if (recipientEmails.length > 50) return res.status(400).json({ success: false, message: 'You can add up to 50 email addresses per announcement' });
      const invalidEmails = recipientEmails.filter((email) => !isValidEmail(email));
      if (invalidEmails.length) return res.status(400).json({ success: false, message: `Invalid email address: ${invalidEmails[0]}` });

      const registeredUsers = await User.find({ email: { $in: recipientEmails } }).select('_id email name').lean();
      const registeredByEmail = new Map(registeredUsers.map((user) => [user.email.toLowerCase(), user]));
      recipients = recipientEmails.map((email) => ({ email, name: registeredByEmail.get(email)?.name || '', userId: registeredByEmail.get(email)?._id || null }));
    } else {
      const users = audience === 'course'
        ? await Purchase.find({ course: course._id, status: 'active' }).distinct('user')
        : await User.find({ email: { $exists: true, $ne: '' } }).distinct('_id');
      const registeredUsers = await User.find({ _id: { $in: users }, email: { $exists: true, $ne: '' } }).select('email name').lean();
      recipients = registeredUsers.map((user) => ({ email: user.email, name: user.name, userId: user._id }));
    }

    const queue = getQueue('email-queue');
    if (!queue) return res.status(503).json({ success: false, message: 'Email queue is unavailable' });
    const announcement = await Announcement.create({ title: title.trim(), message: message.trim(), audience, course: course?._id || null, sender: req.user._id, recipientCount: recipients.length, queuedCount: recipients.length, customRecipientCount: audience === 'custom' ? recipients.length : 0, status: 'queued' });
    const registeredRecipients = recipients.filter((recipient) => recipient.userId);
    // Custom addresses that belong to existing accounts also receive an inbox
    // notification. Unregistered addresses are email-only recipients.
    if (registeredRecipients.length) {
      await Notification.insertMany(registeredRecipients.map((recipient) => ({
        recipient: recipient.userId,
        type: 'announcement',
        title: title.trim(),
        message: message.trim(),
        link: course?.slug ? `/courses/${course.slug}` : '/dashboard',
        metadata: { announcementId: announcement._id, course: course?._id || null }
      })), { ordered: false });
    }
    const subject = `${title.trim()} | LakshyaCo`;
    const html = getAnnouncementTemplate({ title: title.trim(), message: message.trim(), recipientName: '', courseTitle: course?.title });
    await Promise.all(recipients.map(recipient => queue.add(
      'announcementEmail',
      { to: recipient.email, subject, html, announcementId: announcement._id.toString() },
      { attempts: 5, backoff: { type: 'exponential', delay: 1500 }, removeOnComplete: true }
    )));
    announcement.status = 'sent'; announcement.sentAt = new Date(); await announcement.save();
    const recipientLabel = audience === 'custom' ? 'email addresses' : 'users';
    res.status(201).json({ success: true, data: announcement, message: `Announcement queued for ${recipients.length} ${recipientLabel}` });
  } catch (error) { next(error); }
};
