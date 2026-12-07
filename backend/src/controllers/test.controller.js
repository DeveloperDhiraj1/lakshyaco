const Test = require('../models/Test');
const Question = require('../models/Question');
const Result = require('../models/Result');
const TestRegistration = require('../models/TestRegistration');
const User = require('../models/User');
const { getQueue } = require('../jobs/queue');
const { translateQuestion } = require('../services/gemini.service');
const { getResultTemplate } = require('../services/email.service');
const logger = require('../utils/logger');
const { EXAM_CATEGORY_SLUGS } = require('../constants/categories');

// Create Test Template
exports.createTest = async (req, res, next) => {
  try {
    const { title, duration, negativeMarking, examCategory, questions, totalMarks } = req.body;
    
    const test = await Test.create({
      title,
      duration,
      negativeMarking,
      examCategory,
      questions,
      totalMarks,
      createdBy: req.user._id || req.user.id
    });

    res.status(201).json({ success: true, data: test });
  } catch (error) {
    next(error);
  }
};

// Get All Tests
exports.getTests = async (req, res, next) => {
  try {
    const { category, search } = req.query;
    // Admins can see all tests, students see only active ones
    const isAdmin = req.user?.role === 'admin';
    const filter = isAdmin ? {} : { isActive: true };
    if (category && EXAM_CATEGORY_SLUGS.includes(category)) {
      filter.examCategory = category;
    }
    const normalizedSearch = String(search || '').trim().slice(0, 80);
    if (normalizedSearch) {
      const escapedSearch = normalizedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = new RegExp(escapedSearch, 'i');
    }

    // Student lists only need test metadata, never full question documents.
    // Paginate student requests while retaining the admin list's existing all-tests behavior.
    const shouldPaginate = !isAdmin || req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const testsPipeline = [
      { $match: filter },
      {
        $project: {
          title: 1,
          duration: 1,
          negativeMarking: 1,
          totalMarks: 1,
          examCategory: 1,
          isActive: 1,
          createdAt: 1,
          questionCount: { $size: { $ifNull: ['$questions', []] } }
        }
      },
      { $sort: { createdAt: -1 } }
    ];

    if (shouldPaginate) {
      testsPipeline.push({ $skip: (page - 1) * limit }, { $limit: limit });
    }

    const [data, total] = await Promise.all([
      Test.aggregate(testsPipeline),
      shouldPaginate ? Test.countDocuments(filter) : Promise.resolve(null)
    ]);

    res.status(200).json({
      success: true,
      count: total ?? data.length,
      page: shouldPaginate ? page : 1,
      limit: shouldPaginate ? limit : data.length,
      totalPages: shouldPaginate ? Math.ceil(total / limit) : 1,
      data
    });
  } catch (error) {
    next(error);
  }
};

// Fetch single test WITH questions stripped (for student active exam session)
exports.getTestForAttempt = async (req, res, next) => {
  try {
    const test = await Test.findOne({ _id: req.params.id, isActive: true })
      .select('title duration examCategory questions createdBy')
      .populate({ path: 'questions', select: 'question options subject topic' })
      .lean();

    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found or deactivated' });
    }
    if (!test.questions?.length) {
      return res.status(400).json({ success: false, message: 'This mock test does not have any questions yet.' });
    }

    // A student becomes a registered participant when they start the teacher's
    // test. The unique (test, user) index makes repeat starts update one record.
    if (test.createdBy) {
      const registrationFilter = { test: test._id, user: req.user._id || req.user.id };
      const registrationUpdate = {
        $set: { status: 'in_progress', startedAt: new Date() },
        $setOnInsert: { registeredAt: new Date(), attemptCount: 0 }
      };
      try {
        await TestRegistration.findOneAndUpdate(registrationFilter, registrationUpdate, {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true
        });
      } catch (registrationError) {
        if (registrationError.code !== 11000) throw registrationError;
        await TestRegistration.findOneAndUpdate(registrationFilter, { $set: { status: 'in_progress', startedAt: new Date() } });
      }
    }

    res.status(200).json({
      success: true,
      data: {
        _id: test._id,
        title: test.title,
        duration: test.duration,
        examCategory: test.examCategory,
        questions: test.questions
      }
    });
  } catch (error) {
    next(error);
  }
};

// Admin retrieve test with full questions (including answers)
exports.getTestFull = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id).populate('questions');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }
    res.status(200).json({ success: true, data: test });
  } catch (error) {
    next(error);
  }
};

// Submit Test & Calculate Score with AI Analysis
exports.submitTest = async (req, res, next) => {
  try {
    const { testId, answers, timeSpent } = req.body; // answers: [{ questionId, selectedOption, timeSpent }]
    const userId = req.user.id;
    if (!testId || !Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: 'testId and an answers array are required.' });
    }

    // Load full test template
    const test = await Test.findById(testId).populate('questions');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;
    const gradedAnswers = [];
    const weakTopicsSet = new Set();

    // Grade each question
    const questionsMap = new Map(test.questions.map(q => [q._id.toString(), q]));
    const marksPerQuestion = test.totalMarks / (test.questions.length || 1);

    for (const ans of answers) {
      const dbQ = questionsMap.get(ans.questionId.toString());
      if (!dbQ) continue;

      const isSkipped = ans.selectedOption === null || ans.selectedOption === undefined || ans.selectedOption === -1;
      
      let isCorrect = false;
      if (!isSkipped) {
        isCorrect = parseInt(ans.selectedOption) === dbQ.correctAnswer;
        if (isCorrect) {
          correctCount++;
        } else {
          incorrectCount++;
          weakTopicsSet.add(dbQ.topic);
        }
      } else {
        skippedCount++;
      }

      gradedAnswers.push({
        questionId: dbQ._id,
        selectedOption: isSkipped ? null : ans.selectedOption,
        isCorrect,
        timeSpent: ans.timeSpent || 0
      });
    }

    // Score: (correct * weight) - (incorrect * negativeMarking * weight)
    const grossScore = correctCount * marksPerQuestion;
    const penalty = incorrectCount * (test.negativeMarking || 0) * marksPerQuestion;
    const finalScore = Math.max(0, parseFloat((grossScore - penalty).toFixed(2)));
    
    // Accuracy
    const attemptedCount = correctCount + incorrectCount;
    const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    const weakTopics = Array.from(weakTopicsSet);

    // Save the scorecard before any slow external service is called. AI analysis
    // is deliberately processed by a background worker so exam submission is
    // not blocked by Gemini/OpenAI latency.
    const resultDoc = await Result.create({
      user: userId,
      test: testId,
      score: finalScore,
      accuracy,
      timeSpent,
      answers: gradedAnswers,
      weakTopics,
      AIAnalysis: {}
    });

    if (test.createdBy) {
      const registrationFilter = { test: test._id, user: userId };
      try {
        await TestRegistration.findOneAndUpdate(registrationFilter, {
          $set: { status: 'completed', latestResult: resultDoc._id, completedAt: new Date() },
          $setOnInsert: { registeredAt: new Date(), startedAt: new Date() },
          $inc: { attemptCount: 1 }
        }, { upsert: true, new: true, setDefaultsOnInsert: true });
      } catch (registrationError) {
        // Result submission must not be lost if ancillary progress tracking has
        // a transient failure; the saved Result remains the source of truth.
        logger.error('Mock-test participant progress update failed: %O', registrationError);
      }
    }

    // Update User Record via background analytics queue (or fallback directly)
    await User.findByIdAndUpdate(userId, {
      $inc: { testsAttempted: 1 },
      $push: {
        scores: {
          testId: test._id,
          score: finalScore,
          maxScore: test.totalMarks,
          accuracy
        }
      }
    });

    // These jobs are non-critical to the submit response. Enqueue them without
    // making the student wait for Redis/email network latency.
    const analyticsQueue = getQueue('result-analytics-queue');
    if (analyticsQueue) {
      analyticsQueue.add('recalculateStats', {
        userId,
        score: finalScore,
        accuracy,
        weakTopics
      }).catch((queueErr) => logger.error('Result analytics queue failed: %O', queueErr));
    }

    const aiQueue = getQueue('result-ai-queue');
    if (aiQueue) {
      aiQueue.add('analyzeResult', {
        resultId: resultDoc._id.toString(),
        score: finalScore,
        accuracy,
        timeSpent,
        weakTopics,
        gradedAnswers
      }).catch((queueErr) => logger.error('Result AI queue failed: %O', queueErr));
    }

    // Add job to email report
    const emailQueue = getQueue('email-queue');
    const emailBody = getResultTemplate(req.user.name, test.title, finalScore, test.totalMarks, accuracy);
    if (emailQueue) {
      emailQueue.add('sendResultSummary', {
        to: req.user.email,
        subject: `Exam Report: ${test.title}`,
        html: emailBody
      }).catch((queueErr) => logger.error('Result email queue failed: %O', queueErr));
    }

    res.status(201).json({
      success: true,
      message: 'Test submitted and graded successfully',
      data: resultDoc
    });
  } catch (error) {
    next(error);
  }
};

// Get all results for logged-in student
exports.getMyResults = async (req, res, next) => {
  try {
    const results = await Result.find({ user: req.user.id })
      .populate('test', 'title examCategory totalMarks duration')
      .sort({ createdAt: -1 })
      .select('-answers -AIAnalysis');
    res.status(200).json({ success: true, data: results });
  } catch (error) {
    next(error);
  }
};

// Get Single Result Details
exports.getResultDetails = async (req, res, next) => {
  try {
    const result = await Result.findById(req.params.id)
      .populate('test')
      .populate({
        path: 'answers.questionId',
        model: 'Question'
      });
      
    if (!result) {
      return res.status(404).json({ success: false, message: 'Scorecard not found' });
    }
    
    // Safety check: ensure student only views their own results
    if (req.user.role !== 'admin' && result.user.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied to this scorecard' });
    }

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// Current user's best rank across exam categories they've attempted
exports.getMyRank = async (req, res, next) => {
  try {
    const mongoose = require('mongoose');
    const userId = new mongoose.Types.ObjectId(req.user.id);

    // Best score per (user, category)
    const bestByUserCategory = await Result.aggregate([
      {
        $lookup: {
          from: 'tests',
          localField: 'test',
          foreignField: '_id',
          as: 'test'
        }
      },
      { $unwind: '$test' },
      {
        $group: {
          _id: { user: '$user', category: '$test.examCategory' },
          bestScore: { $max: '$score' },
          bestTime: { $min: '$timeSpent' }
        }
      }
    ]);

    // Compute rank per category for this user
    const ranksByCategory = {};
    for (const row of bestByUserCategory) {
      const cat = row._id.category;
      if (!ranksByCategory[cat]) ranksByCategory[cat] = [];
      ranksByCategory[cat].push({
        userId: row._id.user.toString(),
        score: row.bestScore,
        time: row.bestTime
      });
    }

    const perCategory = [];
    for (const [category, list] of Object.entries(ranksByCategory)) {
      list.sort((a, b) => b.score - a.score || a.time - b.time);
      const idx = list.findIndex((r) => r.userId === userId.toString());
      if (idx >= 0) {
        perCategory.push({
          category,
          rank: idx + 1,
          totalCandidates: list.length,
          score: list[idx].score
        });
      }
    }

    // Best rank (lowest number) overall
    perCategory.sort((a, b) => a.rank - b.rank);
    const best = perCategory[0] || null;

    res.status(200).json({
      success: true,
      data: { best, perCategory }
    });
  } catch (error) {
    next(error);
  }
};

// Public leaderboard for a given exam category — top N students by best score
exports.getLeaderboard = async (req, res, next) => {
  try {
    const { category } = req.query;
    if (!category) {
      return res.status(400).json({ success: false, message: 'examCategory is required' });
    }
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);

    const rankings = await Result.aggregate([
      {
        $lookup: {
          from: 'tests',
          localField: 'test',
          foreignField: '_id',
          as: 'test'
        }
      },
      { $unwind: '$test' },
      { $match: { 'test.examCategory': category } },
      { $sort: { score: -1, timeSpent: 1 } },
      {
        $group: {
          _id: '$user',
          score: { $first: '$score' },
          timeSpent: { $first: '$timeSpent' }
        }
      },
      { $sort: { score: -1, timeSpent: 1 } },
      { $limit: limit },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          name: '$user.name',
          profileImage: '$user.profileImage',
          score: 1,
          timeSpent: 1
        }
      }
    ]);

    const data = rankings.map((row, idx) => ({ ...row, rank: idx + 1 }));
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// Get Admin Platform Stats (Admin Only)
exports.getAdminStats = async (req, res, next) => {
  try {
    const userCount = await User.countDocuments();
    const questionCount = await Question.countDocuments();
    const testCount = await Test.countDocuments();

    res.status(200).json({
      success: true,
      data: {
        students: userCount,
        questions: questionCount,
        tests: testCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// Toggle Test Status (Active / Inactive) - Admin Only
exports.toggleTestStatus = async (req, res, next) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test template not found' });
    }

    test.isActive = !test.isActive;
    await test.save();

    res.status(200).json({
      success: true,
      message: `Test status successfully toggled to ${test.isActive ? 'Active' : 'Inactive'}`,
      data: test
    });
  } catch (error) {
    next(error);
  }
};

// Update Test Template (Admin Only)
exports.updateTest = async (req, res, next) => {
  try {
    const test = await Test.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test template not found' });
    }
    res.status(200).json({ success: true, message: 'Test updated successfully', data: test });
  } catch (error) {
    next(error);
  }
};

// Delete Test Template (Admin Only)
exports.deleteTest = async (req, res, next) => {
  try {
    const test = await Test.findByIdAndDelete(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test template not found' });
    }
    res.status(200).json({ success: true, message: 'Test template deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Assign Questions to a Test (Admin Only)
exports.assignQuestions = async (req, res, next) => {
  try {
    const { questionIds } = req.body;
    if (!Array.isArray(questionIds)) {
      return res.status(400).json({ success: false, message: 'questionIds must be an array' });
    }
    const test = await Test.findByIdAndUpdate(
      req.params.id,
      { questions: questionIds },
      { new: true, runValidators: true }
    ).populate('questions');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }
    res.status(200).json({
      success: true,
      message: 'Questions assigned to test successfully',
      data: test
    });
  } catch (error) {
    next(error);
  }
};

// Get All Results (Admin Only) — paginated, filterable
exports.getAllResults = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, testId, userId } = req.query;
    const filter = {};
    if (testId) filter.test = testId;
    if (userId) filter.user = userId;

    const skipIndex = (page - 1) * limit;
    const total = await Result.countDocuments(filter);
    const results = await Result.find(filter)
      .populate('user', 'name email role profileImage')
      .populate('test', 'title examCategory totalMarks duration')
      .sort({ createdAt: -1 })
      .skip(skipIndex)
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      count: results.length,
      total,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
      data: results
    });
  } catch (error) {
    next(error);
  }
};

// Get Admin Platform Analytics (Admin Only) — charts data
exports.getAdminAnalytics = async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Registrations over last 30 days
    const userTrend = await User.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Submissions over last 30 days
    const submissionsTrend = await Result.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          avgAccuracy: { $avg: '$accuracy' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Score buckets (0-25, 26-50, 51-75, 76-100)
    const scoreDistRaw = await Result.aggregate([
      {
        $bucket: {
          groupBy: '$accuracy',
          boundaries: [0, 26, 51, 76, 101],
          default: 'other',
          output: { count: { $sum: 1 } }
        }
      }
    ]);
    const bucketMap = { 0: '0-25%', 26: '26-50%', 51: '51-75%', 76: '76-100%' };
    const counts = { '0-25%': 0, '26-50%': 0, '51-75%': 0, '76-100%': 0 };
    for (const row of scoreDistRaw) {
      const label = bucketMap[row._id];
      if (label) counts[label] = row.count;
    }
    const scoreDistribution = Object.keys(counts).map(bucket => ({
      bucket,
      count: counts[bucket]
    }));

    // Exam Category breakdown
    const categoryBreakdown = await Test.aggregate([
      {
        $group: {
          _id: '$examCategory',
          tests: { $sum: 1 },
          active: { $sum: { $cond: ['$isActive', 1, 0] } }
        }
      }
    ]);

    // Top 10 performers (by average accuracy)
    const topPerformers = await User.find({ testsAttempted: { $gt: 0 } })
      .sort({ accuracy: -1, testsAttempted: -1 })
      .limit(10)
      .select('name email accuracy testsAttempted profileImage');

    // Revenue from active subscriptions
    const Subscription = require('../models/Subscription');
    const revenueAgg = await Subscription.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);
    const revenue = revenueAgg[0] || { total: 0, count: 0 };

    res.status(200).json({
      success: true,
      data: {
        userTrend,
        submissionsTrend,
        scoreDistribution,
        categoryBreakdown,
        topPerformers,
        revenue: { total: revenue.total, activeSubs: revenue.count }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Bulk-translate questions for an in-progress exam.
// Body: { testId, lang: 'hi' | 'en' }
// Returns a map keyed by questionId.
exports.translateTestQuestions = async (req, res, next) => {
  try {
    const { testId, lang } = req.body;
    if (!testId || !['hi', 'en'].includes(lang)) {
      return res.status(400).json({ success: false, message: 'testId and supported lang are required' });
    }
    if (lang === 'en') {
      return res.status(200).json({ success: true, data: {} });
    }

    const test = await Test.findById(testId).populate('questions');
    if (!test) {
      return res.status(404).json({ success: false, message: 'Test not found' });
    }

    const out = {};
    const toPersist = [];

    for (const q of test.questions) {
      const cached = q.translations?.get ? q.translations.get(lang) : q.translations?.[lang];
      if (cached && cached.question && Array.isArray(cached.options) && cached.options.length === 4) {
        out[q._id] = {
          question: cached.question,
          options: cached.options,
          explanation: cached.explanation || ''
        };
        continue;
      }

      const translated = await translateQuestion({
        question: q.question,
        options: q.options,
        explanation: q.explanation || '',
        targetLang: lang
      });

      out[q._id] = translated;

      // Only persist if Gemini actually returned different text (i.e. translation succeeded)
      if (translated.question !== q.question) {
        toPersist.push({ q, translated });
      }
    }

    // Save translations back so future attempts skip the API call
    await Promise.all(toPersist.map(({ q, translated }) => {
      if (!q.translations) q.translations = new Map();
      q.translations.set(lang, translated);
      return q.save();
    }));

    return res.status(200).json({ success: true, data: out });
  } catch (error) {
    next(error);
  }
};
