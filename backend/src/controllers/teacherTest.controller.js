const Test = require('../models/Test');
const Question = require('../models/Question');
const Result = require('../models/Result');
const TestRegistration = require('../models/TestRegistration');
const { EXAM_CATEGORY_SLUGS } = require('../constants/categories');

const getOwnerId = (req) => req.user._id || req.user.id;

const canManageMockTests = (user) => user?.role === 'admin'
  || (user?.role === 'teacher' && user?.teacherApplication?.status === 'approved');

const denyUnapprovedTeacher = (req, res) => {
  if (canManageMockTests(req.user)) return false;
  res.status(403).json({
    success: false,
    message: 'Only admin or an approved teacher can manage mock tests.'
  });
  return true;
};

const ownedTest = (req) => Test.findOne({ _id: req.params.id, createdBy: getOwnerId(req) });

exports.listMine = async (req, res, next) => {
  try {
    if (denyUnapprovedTeacher(req, res)) return;
    const tests = await Test.find({ createdBy: getOwnerId(req) })
      .select('title duration negativeMarking totalMarks examCategory isActive questions createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();

    if (!tests.length) return res.json({ success: true, data: [] });
    const counts = await TestRegistration.aggregate([
      { $match: { test: { $in: tests.map((test) => test._id) } } },
      {
        $group: {
          _id: '$test',
          registeredCount: { $sum: 1 },
          completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }
        }
      }
    ]);
    const countByTest = new Map(counts.map((item) => [item._id.toString(), item]));

    res.json({
      success: true,
      data: tests.map((test) => ({
        ...test,
        questionCount: test.questions?.length || 0,
        registeredCount: countByTest.get(test._id.toString())?.registeredCount || 0,
        completedCount: countByTest.get(test._id.toString())?.completedCount || 0,
        questions: undefined
      }))
    });
  } catch (error) { next(error); }
};

exports.createMine = async (req, res, next) => {
  try {
    if (denyUnapprovedTeacher(req, res)) return;
    const title = String(req.body.title || '').trim();
    const duration = Number(req.body.duration);
    const totalMarks = Number(req.body.totalMarks);
    const negativeMarking = Number(req.body.negativeMarking ?? 0.25);
    const examCategory = String(req.body.examCategory || 'other-competitive');

    if (!title || title.length > 160) {
      return res.status(400).json({ success: false, message: 'Add a test title (maximum 160 characters).' });
    }
    if (!Number.isInteger(duration) || duration < 1 || duration > 480) {
      return res.status(400).json({ success: false, message: 'Duration must be between 1 and 480 minutes.' });
    }
    if (!Number.isFinite(totalMarks) || totalMarks <= 0 || totalMarks > 10000) {
      return res.status(400).json({ success: false, message: 'Total marks must be greater than zero.' });
    }
    if (!Number.isFinite(negativeMarking) || negativeMarking < 0 || negativeMarking > 10) {
      return res.status(400).json({ success: false, message: 'Negative marking must be between 0 and 10.' });
    }
    if (!EXAM_CATEGORY_SLUGS.includes(examCategory)) {
      return res.status(400).json({ success: false, message: 'Choose a valid exam category.' });
    }

    const test = await Test.create({
      title,
      duration,
      totalMarks,
      negativeMarking,
      examCategory,
      createdBy: getOwnerId(req),
      isActive: false,
      questions: []
    });
    res.status(201).json({ success: true, data: { ...test.toObject(), questionCount: 0, registeredCount: 0, completedCount: 0 } });
  } catch (error) { next(error); }
};

exports.updateMine = async (req, res, next) => {
  try {
    if (denyUnapprovedTeacher(req, res)) return;
    const test = await ownedTest(req);
    if (!test) return res.status(404).json({ success: false, message: 'Mock test not found.' });

    const { title, duration, totalMarks, negativeMarking, examCategory } = req.body;
    if (title !== undefined) {
      const cleanTitle = String(title).trim();
      if (!cleanTitle || cleanTitle.length > 160) return res.status(400).json({ success: false, message: 'Title is required and must be at most 160 characters.' });
      test.title = cleanTitle;
    }
    if (duration !== undefined) {
      const value = Number(duration);
      if (!Number.isInteger(value) || value < 1 || value > 480) return res.status(400).json({ success: false, message: 'Duration must be between 1 and 480 minutes.' });
      test.duration = value;
    }
    if (totalMarks !== undefined) {
      const value = Number(totalMarks);
      if (!Number.isFinite(value) || value <= 0 || value > 10000) return res.status(400).json({ success: false, message: 'Total marks must be greater than zero.' });
      test.totalMarks = value;
    }
    if (negativeMarking !== undefined) {
      const value = Number(negativeMarking);
      if (!Number.isFinite(value) || value < 0 || value > 10) return res.status(400).json({ success: false, message: 'Negative marking must be between 0 and 10.' });
      test.negativeMarking = value;
    }
    if (examCategory !== undefined) {
      if (!EXAM_CATEGORY_SLUGS.includes(examCategory)) return res.status(400).json({ success: false, message: 'Choose a valid exam category.' });
      test.examCategory = examCategory;
    }

    await test.save();
    res.json({ success: true, data: test });
  } catch (error) { next(error); }
};

exports.setPublished = async (req, res, next) => {
  try {
    if (denyUnapprovedTeacher(req, res)) return;
    const test = await ownedTest(req);
    if (!test) return res.status(404).json({ success: false, message: 'Mock test not found.' });
    const isActive = req.body.isActive === true;
    if (isActive && (!test.questions || test.questions.length === 0)) {
      return res.status(400).json({ success: false, message: 'Upload at least one valid question before publishing this test.' });
    }
    test.isActive = isActive;
    await test.save();
    res.json({ success: true, data: { _id: test._id, isActive: test.isActive } });
  } catch (error) { next(error); }
};

exports.deleteMine = async (req, res, next) => {
  try {
    if (denyUnapprovedTeacher(req, res)) return;
    const test = await ownedTest(req);
    if (!test) return res.status(404).json({ success: false, message: 'Mock test not found.' });
    const [registrations, results] = await Promise.all([
      TestRegistration.countDocuments({ test: test._id }),
      Result.countDocuments({ test: test._id })
    ]);
    if (registrations || results) {
      return res.status(409).json({ success: false, message: 'Students have already started this test. Unpublish it instead of deleting it so their progress remains available.' });
    }
    await Promise.all([
      Question.deleteMany({ _id: { $in: test.questions }, createdBy: getOwnerId(req) }),
      Test.deleteOne({ _id: test._id, createdBy: getOwnerId(req) })
    ]);
    res.json({ success: true, message: 'Mock test deleted.' });
  } catch (error) { next(error); }
};

exports.getParticipants = async (req, res, next) => {
  try {
    if (denyUnapprovedTeacher(req, res)) return;
    const test = await ownedTest(req).select('_id questions totalMarks');
    if (!test) return res.status(404).json({ success: false, message: 'Mock test not found.' });

    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 25));
    const [registrations, total] = await Promise.all([
      TestRegistration.find({ test: test._id })
        .populate('user', 'name email profileImage')
        .populate('latestResult', 'score accuracy timeSpent answers createdAt')
        .sort({ registeredAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      TestRegistration.countDocuments({ test: test._id })
    ]);
    const questionCount = test.questions?.length || 0;
    const data = registrations.filter((registration) => registration.user).map((registration) => {
      const result = registration.latestResult;
      const answeredCount = result?.answers?.filter((answer) => answer.selectedOption !== null && answer.selectedOption !== undefined && answer.selectedOption !== -1).length || 0;
      return {
        _id: registration._id,
        status: registration.status,
        attemptCount: registration.attemptCount,
        registeredAt: registration.registeredAt,
        student: registration.user,
        progress: {
          answeredCount,
          totalQuestions: questionCount,
          percent: questionCount ? Math.round((answeredCount / questionCount) * 100) : 0,
          latestScore: result?.score ?? null,
          totalMarks: test.totalMarks,
          accuracy: result?.accuracy ?? null,
          timeSpent: result?.timeSpent ?? null,
          lastSubmittedAt: result?.createdAt ?? null
        }
      };
    });

    res.json({ success: true, data, page, limit, total, totalPages: Math.ceil(total / limit) || 1 });
  } catch (error) { next(error); }
};
