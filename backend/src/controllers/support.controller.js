const Support = require('../models/Support');
const Course = require('../models/Course');
const Purchase = require('../models/Purchase');

const userHasCourseAccess = async (user, courseId) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const course = await Course.findById(courseId).select('price');
  if (!course) return false;
  if (course.price === 0) return true;
  const purchase = await Purchase.findOne({
    user: user._id, course: courseId, status: 'active'
  });
  return Boolean(purchase);
};

// User — list their own tickets for a course
exports.listMyTickets = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const access = await userHasCourseAccess(req.user, courseId);
    if (!access) {
      return res.status(403).json({ success: false, message: 'Purchase required' });
    }
    const filter = { course: courseId };
    if (req.user.role !== 'admin') filter.user = req.user._id;

    const tickets = await Support.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: tickets });
  } catch (error) { next(error); }
};

// User — raise a new ticket
exports.createTicket = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const access = await userHasCourseAccess(req.user, courseId);
    if (!access) {
      return res.status(403).json({ success: false, message: 'Purchase required' });
    }
    const { subject, message, lessonId, priority } = req.body;
    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'subject and message are required' });
    }
    const ticket = await Support.create({
      course: courseId,
      lesson: lessonId || null,
      user: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      subject: String(subject).trim(),
      message: String(message).trim(),
      priority: ['low', 'normal', 'high'].includes(priority) ? priority : 'normal'
    });
    res.status(201).json({ success: true, data: ticket });
  } catch (error) { next(error); }
};

// Owner or admin — add a reply
exports.addReply = async (req, res, next) => {
  try {
    const ticket = await Support.findById(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
    const isOwner = String(ticket.user) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'message is required' });
    }
    ticket.replies.push({
      user: req.user._id,
      userName: req.user.name,
      userRole: req.user.role === 'admin' ? 'admin' : 'user',
      message: String(message).trim()
    });
    // Auto-promote to in_progress when admin first replies
    if (req.user.role === 'admin' && ticket.status === 'open') {
      ticket.status = 'in_progress';
    }
    await ticket.save();
    res.status(200).json({ success: true, data: ticket });
  } catch (error) { next(error); }
};

// Admin — update status / priority
exports.updateTicket = async (req, res, next) => {
  try {
    const ticket = await Support.findById(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
    if (req.body.status && ['open', 'in_progress', 'resolved', 'closed'].includes(req.body.status)) {
      ticket.status = req.body.status;
    }
    if (req.body.priority && ['low', 'normal', 'high'].includes(req.body.priority)) {
      ticket.priority = req.body.priority;
    }
    await ticket.save();
    res.status(200).json({ success: true, data: ticket });
  } catch (error) { next(error); }
};

// Owner or admin — delete
exports.deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Support.findById(req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }
    const isOwner = String(ticket.user) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await ticket.deleteOne();
    res.status(200).json({ success: true, message: 'Ticket deleted' });
  } catch (error) { next(error); }
};

// Admin — list all support tickets across courses
exports.adminListAll = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [tickets, total] = await Promise.all([
      Support.find(filter)
        .populate('course', 'title slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Support.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: tickets,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) { next(error); }
};
