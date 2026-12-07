const Course = require('../models/Course');
const Blog = require('../models/Blog');
const { getTeacherLedger } = require('./payout.controller');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;

    const [activeCourses, allCourses, publishedBlogs, recentCourses] = await Promise.all([
      Course.countDocuments({ teacher: userId, status: 'published' }),
      Course.find({ teacher: userId }).select('_id enrolledCount'),
      Blog.countDocuments({ author: userId, isPublished: true }),
      Course.find({ teacher: userId })
        .select('_id title thumbnail enrolledCount status')
        .sort({ createdAt: -1 })
        .limit(3)
    ]);

    const totalStudents = allCourses.reduce((sum, c) => sum + (c.enrolledCount || 0), 0);

    const ledger = await getTeacherLedger(userId);

    res.status(200).json({
      success: true,
      data: {
        activeCourses,
        totalStudents,
        publishedBlogs,
        totalRevenue: ledger.grossAmount,
        payoutSummary: {
          grossAmount: ledger.grossAmount,
          commissionAmount: ledger.commissionAmount,
          teacherEarnings: ledger.teacherEarnings,
          paidAmount: ledger.paidAmount,
          requestedAmount: ledger.requestedAmount,
          availableAmount: ledger.availableAmount,
          commissionPercent: ledger.commissionPercent
        },
        recentCourses
      }
    });
  } catch (error) {
    next(error);
  }
};
