const Course = require('../models/Course');
const Purchase = require('../models/Purchase');
const TeacherPayout = require('../models/TeacherPayout');
const User = require('../models/User');

const commissionPercent = () => {
  const value = Number(process.env.TEACHER_COMMISSION_PERCENT ?? 20);
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 100) : 20;
};

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const getTeacherLedger = async (teacherId) => {
  const courses = await Course.find({ teacher: teacherId }).select('_id title price').lean();
  const courseIds = courses.map((course) => course._id);
  const percent = commissionPercent();

  const [sales, payouts] = await Promise.all([
    courseIds.length
      ? Purchase.aggregate([
          { $match: { course: { $in: courseIds }, status: 'active' } },
          { $group: { _id: '$course', grossAmount: { $sum: '$amountPaid' }, students: { $sum: 1 } } }
        ])
      : [],
    TeacherPayout.find({ teacher: teacherId, status: { $in: ['requested', 'paid'] } })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email')
      .lean()
  ]);

  const salesByCourse = new Map(sales.map((sale) => [String(sale._id), sale]));
  const courseBreakdown = courses.map((course) => {
    const sale = salesByCourse.get(String(course._id));
    const grossAmount = roundMoney(sale?.grossAmount || 0);
    return {
      course: course._id,
      title: course.title,
      grossAmount,
      students: sale?.students || 0,
      commissionAmount: roundMoney(grossAmount * percent / 100),
      teacherAmount: roundMoney(grossAmount * (100 - percent) / 100)
    };
  });

  const grossAmount = roundMoney(courseBreakdown.reduce((sum, item) => sum + item.grossAmount, 0));
  const commissionAmount = roundMoney(grossAmount * percent / 100);
  const teacherEarnings = roundMoney(grossAmount - commissionAmount);
  const paidAmount = roundMoney(payouts.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0));
  const requestedAmount = roundMoney(payouts.filter((p) => p.status === 'requested').reduce((sum, p) => sum + p.amount, 0));

  return {
    commissionPercent: percent,
    grossAmount,
    commissionAmount,
    teacherEarnings,
    paidAmount,
    requestedAmount,
    availableAmount: roundMoney(Math.max(0, teacherEarnings - paidAmount - requestedAmount)),
    courseBreakdown,
    payouts
  };
};

exports.getTeacherPayoutSummary = async (req, res, next) => {
  try {
    const teacherId = req.user._id || req.user.id;
    res.json({ success: true, data: await getTeacherLedger(teacherId) });
  } catch (error) { next(error); }
};

exports.adminListPayouts = async (req, res, next) => {
  try {
    const status = req.query.status;
    const filter = status ? { status } : {};
    const payouts = await TeacherPayout.find(filter)
      .populate('teacher', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    const teachers = await User.find({ role: 'teacher' }).select('_id name email').sort({ name: 1 }).lean();
    const ledgers = await Promise.all(teachers.map(async (teacher) => ({
      teacher,
      ledger: await getTeacherLedger(teacher._id)
    })));
    res.json({ success: true, data: { payouts, teachers: ledgers } });
  } catch (error) { next(error); }
};

exports.createTeacherPayout = async (req, res, next) => {
  try {
    const { teacherId } = req.params;
    const amount = roundMoney(req.body.amount);
    const { paymentMethod = 'bank_transfer', reference = '', note = '' } = req.body;
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ success: false, message: 'A valid payout amount is required' });
    }
    if (!['bank_transfer', 'upi', 'cash', 'other'].includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: 'Invalid payment method' });
    }
    const teacher = await User.findOne({ _id: teacherId, role: 'teacher' }).select('_id name email');
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found' });

    const ledger = await getTeacherLedger(teacherId);
    if (ledger.teacherEarnings <= 0) {
      return res.status(400).json({ success: false, message: 'Teacher has no payable earnings yet' });
    }
    if (amount > ledger.availableAmount) {
      return res.status(400).json({
        success: false,
        message: `Payout exceeds available balance of ₹${ledger.availableAmount.toFixed(2)}`
      });
    }

    const teacherShare = ledger.teacherEarnings > 0 ? amount / ledger.teacherEarnings : 0;
    const courseBreakdown = ledger.courseBreakdown
      .filter((course) => course.teacherAmount > 0)
      .map((course) => ({
        course: course.course,
        grossAmount: roundMoney(course.grossAmount * teacherShare),
        teacherAmount: roundMoney(course.teacherAmount * teacherShare)
      }));

    const payablePercent = Math.max(100 - ledger.commissionPercent, 1);
    const payout = await TeacherPayout.create({
      teacher: teacherId,
      amount,
      grossAmount: roundMoney(amount * 100 / payablePercent),
      commissionAmount: roundMoney(amount * ledger.commissionPercent / payablePercent),
      commissionPercent: ledger.commissionPercent,
      status: 'paid',
      paymentMethod,
      reference: String(reference).trim(),
      note: String(note).trim(),
      courseBreakdown,
      createdBy: req.user._id,
      paidAt: new Date()
    });
    res.status(201).json({ success: true, data: payout });
  } catch (error) { next(error); }
};

module.exports = {
  getTeacherLedger,
  getTeacherPayoutSummary: exports.getTeacherPayoutSummary,
  adminListPayouts: exports.adminListPayouts,
  createTeacherPayout: exports.createTeacherPayout
};
