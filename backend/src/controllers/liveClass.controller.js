const LiveClass = require('../models/LiveClass');
const Course = require('../models/Course');
const Purchase = require('../models/Purchase');
const { EXAM_CATEGORY_SLUGS } = require('../constants/categories');

// Public — list live classes (upcoming, live, completed)
exports.listLiveClasses = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = { status: { $ne: 'cancelled' } };
    const now = new Date();

    if (req.query.filter === 'upcoming') filter.startTime = { $gt: now };
    else if (req.query.filter === 'live') {
      filter.startTime = { $lte: now };
      filter.endTime = { $gte: now };
    } else if (req.query.filter === 'past') filter.endTime = { $lt: now };

    if (req.query.courseId) filter.course = req.query.courseId;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.examCategory && EXAM_CATEGORY_SLUGS.includes(req.query.examCategory)) {
      filter.examCategory = req.query.examCategory;
    }

    const [classes, total] = await Promise.all([
      LiveClass.find(filter)
        .populate('course', 'title slug thumbnail price')
        .sort({ startTime: 1 })
        .skip(skip)
        .limit(limit),
      LiveClass.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: classes,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) { next(error); }
};

// Public — upcoming N classes for homepage
exports.getUpcomingLiveClasses = async (_req, res, next) => {
  try {
    const classes = await LiveClass.find({
      status: 'scheduled',
      startTime: { $gt: new Date() }
    })
      .populate('course', 'title slug')
      .sort({ startTime: 1 })
      .limit(6);
    res.status(200).json({ success: true, data: classes });
  } catch (error) { next(error); }
};

// Auth — get a single class. If the class is paid (linked to a course),
// the meetingLink is hidden unless the user has purchased the parent course.
exports.getLiveClass = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id)
      .populate('course', 'title slug price');
    if (!liveClass) return res.status(404).json({ success: false, message: 'Live class not found' });

    let canJoin = liveClass.isFree;
    if (req.user) {
      if (req.user.role === 'admin') canJoin = true;
      else if (liveClass.isFree) canJoin = true;
      else if (liveClass.course) {
        if (liveClass.course.price === 0) canJoin = true;
        else {
          const purchase = await Purchase.findOne({
            user: req.user._id, course: liveClass.course._id, status: 'active'
          });
          canJoin = Boolean(purchase);
        }
      } else {
        // Stand-alone live class (no course linkage) — treat as free for any logged-in user
        canJoin = true;
      }
    }

    const obj = liveClass.toObject();
    if (!canJoin) {
      obj.meetingLink = null;
      obj.meetingPassword = null;
    }
    obj.canJoin = canJoin;

    res.status(200).json({ success: true, data: obj });
  } catch (error) { next(error); }
};

// Auth + access check — returns the join link if user is authorized
exports.joinLiveClass = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id).populate('course', 'price');
    if (!liveClass) return res.status(404).json({ success: false, message: 'Live class not found' });

    if (liveClass.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'This class has been cancelled' });
    }

    const now = new Date();
    if (now < new Date(liveClass.startTime).getTime() - 15 * 60 * 1000) {
      return res.status(400).json({
        success: false,
        message: 'Class has not started yet. You can join 15 minutes before start time.'
      });
    }
    if (now > liveClass.endTime) {
      return res.status(400).json({ success: false, message: 'Class has ended' });
    }

    // Permission check
    if (req.user.role !== 'admin' && !liveClass.isFree && liveClass.course) {
      if (liveClass.course.price > 0) {
        const purchase = await Purchase.findOne({
          user: req.user._id, course: liveClass.course._id, status: 'active'
        });
        if (!purchase) {
          return res.status(403).json({
            success: false,
            message: 'Purchase the linked course to join this class',
            code: 'PURCHASE_REQUIRED'
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      data: {
        meetingLink: liveClass.meetingLink,
        meetingPassword: liveClass.meetingPassword
      }
    });
  } catch (error) { next(error); }
};

// Admin — paginated list (all statuses)
exports.adminListLiveClasses = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.search) {
      const escaped = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = new RegExp(escaped, 'i');
    }
    if (req.query.status) filter.status = req.query.status;

    const [classes, total] = await Promise.all([
      LiveClass.find(filter)
        .populate('course', 'title slug')
        .sort({ startTime: -1 })
        .skip(skip)
        .limit(limit),
      LiveClass.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: classes,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) { next(error); }
};

// Admin — create
exports.createLiveClass = async (req, res, next) => {
  try {
    const { title, instructor, startTime, endTime, meetingLink } = req.body;
    if (!title || !instructor || !startTime || !endTime || !meetingLink) {
      return res.status(400).json({
        success: false,
        message: 'title, instructor, startTime, endTime and meetingLink are required'
      });
    }
    if (new Date(endTime) <= new Date(startTime)) {
      return res.status(400).json({ success: false, message: 'endTime must be after startTime' });
    }

    // Validate course if linked
    if (req.body.course) {
      const course = await Course.findById(req.body.course);
      if (!course) return res.status(404).json({ success: false, message: 'Linked course not found' });
    }

    const payload = { ...req.body };
    payload.thumbnail = String(payload.thumbnail || payload.thumbnailUrl || '').trim() || undefined;
    const liveClass = await LiveClass.create(payload);
    res.status(201).json({ success: true, data: liveClass });
  } catch (error) { next(error); }
};

// Admin — update
exports.updateLiveClass = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findById(req.params.id);
    if (!liveClass) return res.status(404).json({ success: false, message: 'Live class not found' });

    const body = { ...req.body };
    if (body.thumbnail === undefined && body.thumbnailUrl !== undefined) body.thumbnail = body.thumbnailUrl;
    if (body.thumbnail !== undefined) body.thumbnail = String(body.thumbnail || '').trim();
    const updatable = [
      'title', 'description', 'instructor', 'instructorAvatar', 'course',
      'thumbnail', 'startTime', 'endTime', 'meetingLink', 'meetingPassword',
      'category', 'examCategory', 'isFree', 'status', 'recordingUrl'
    ];
    for (const key of updatable) {
      if (body[key] !== undefined) liveClass[key] = body[key];
    }

    if (new Date(liveClass.endTime) <= new Date(liveClass.startTime)) {
      return res.status(400).json({ success: false, message: 'endTime must be after startTime' });
    }

    await liveClass.save();
    res.status(200).json({ success: true, data: liveClass });
  } catch (error) { next(error); }
};

// Admin — delete
exports.deleteLiveClass = async (req, res, next) => {
  try {
    const liveClass = await LiveClass.findByIdAndDelete(req.params.id);
    if (!liveClass) return res.status(404).json({ success: false, message: 'Live class not found' });
    res.status(200).json({ success: true, message: 'Live class deleted' });
  } catch (error) { next(error); }
};
