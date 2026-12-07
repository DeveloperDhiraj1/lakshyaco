const Scholarship = require('../models/Scholarship');
const ScholarshipRegistration = require('../models/ScholarshipRegistration');
const ScholarshipExamSession = require('../models/ScholarshipExamSession');
const Question = require('../models/Question');
const { getOrCreateCertificate } = require('./scholarshipCertificate.controller');

const getExamStart = (scholarship) => {
  const base = new Date(scholarship.examDate);
  const time = scholarship.examSettings?.startTime;
  if (!time || Number.isNaN(base.getTime())) return base;
  const date = base.toISOString().slice(0, 10);
  const match = String(time).match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return base;
  return new Date(`${date}T${String(match[1]).padStart(2, '0')}:${match[2]}:00+05:30`);
};

const findEligibleRegistration = async (scholarshipId, userId) => {
  return ScholarshipRegistration.findOne({
    scholarship: scholarshipId,
    user: userId,
    paymentStatus: 'paid',
    status: 'registered',
    examEligible: true
  });
};

const publicQuestion = (question) => ({
  id: question._id,
  question: question.question,
  options: question.options,
  section: question.subject || question.topic || 'General',
  marks: 1
});

const sessionPayload = (session) => ({
  sessionId: session._id,
  status: session.status,
  startedAt: session.startedAt,
  expiresAt: session.expiresAt,
  submittedAt: session.submittedAt,
  questions: session.questions.map((item) => ({
    id: item.question._id || item.question,
    options: item.options,
    selectedAnswer: item.selectedAnswer,
    markedForReview: item.markedForReview
  }))
});

exports.getExamInfo = async (req, res, next) => {
  try {
    const scholarship = await Scholarship.findById(req.params.scholarshipId).select('-examQuestions');
    if (!scholarship || !scholarship.examEnabled) {
      return res.status(404).json({ success: false, message: 'Exam not found' });
    }
    const registration = await findEligibleRegistration(scholarship._id, req.user._id);
    const session = registration ? await ScholarshipExamSession.findOne({ registration: registration._id }) : null;
    const start = getExamStart(scholarship);
    const duration = Number(scholarship.examSettings?.duration || 90);
    res.json({
      success: true,
      data: {
        title: scholarship.title,
        scholarshipId: scholarship._id,
        examDate: scholarship.examDate,
        startTime: start,
        duration,
        instructions: scholarship.examSettings?.instructions || '',
        eligible: Boolean(registration),
        participantId: registration?.scholarshipId || null,
        sessionStatus: session?.status || 'NOT_STARTED'
      }
    });
  } catch (error) { next(error); }
};

exports.startExam = async (req, res, next) => {
  try {
    const scholarship = await Scholarship.findById(req.params.scholarshipId).populate('examQuestions');
    if (!scholarship || !scholarship.examEnabled) return res.status(404).json({ success: false, message: 'Exam not found' });
    const registration = await findEligibleRegistration(scholarship._id, req.user._id);
    if (!registration) return res.status(403).json({ success: false, message: 'You are not eligible for this exam' });
    const startAt = getExamStart(scholarship);
    if (new Date() < startAt) {
      return res.status(403).json({ success: false, message: `Exam starts at ${startAt.toISOString()}` });
    }

    const existing = await ScholarshipExamSession.findOne({ registration: registration._id }).populate('questions.question');
    if (existing) {
      if (existing.status === 'IN_PROGRESS' && new Date() >= existing.expiresAt) {
        existing.status = 'EXPIRED';
        await existing.save();
      }
      if (existing.status !== 'IN_PROGRESS') return res.status(409).json({ success: false, message: 'This exam attempt is no longer available', data: sessionPayload(existing) });
      return res.json({ success: true, data: sessionPayload(existing) });
    }

    const questions = (scholarship.examQuestions || []).filter(Boolean);
    const configuredTotal = Number(scholarship.examSettings?.totalQuestions || 0);
    const selected = questions.sort(() => Math.random() - 0.5).slice(0, configuredTotal || questions.length);
    if (!selected.length) return res.status(409).json({ success: false, message: 'Exam questions are not configured yet' });

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + Number(scholarship.examSettings?.duration || 90) * 60000);
    const session = await ScholarshipExamSession.create({
      user: req.user._id,
      scholarship: scholarship._id,
      registration: registration._id,
      startedAt,
      expiresAt,
      questions: selected.map((question) => ({
        question: question._id,
        options: question.options
      }))
    });
    await session.populate('questions.question');
    res.status(201).json({ success: true, data: sessionPayload(session) });
  } catch (error) { next(error); }
};

exports.getSession = async (req, res, next) => {
  try {
    const session = await ScholarshipExamSession.findOne({ _id: req.params.sessionId, user: req.user._id }).populate('questions.question');
    if (!session) return res.status(404).json({ success: false, message: 'Exam session not found' });
    if (session.status === 'IN_PROGRESS' && new Date() >= session.expiresAt) {
      await exports.submitSession(session, true);
    }
    res.json({ success: true, data: sessionPayload(session) });
  } catch (error) { next(error); }
};

exports.saveAnswer = async (req, res, next) => {
  try {
    const session = await ScholarshipExamSession.findOne({ _id: req.params.sessionId, user: req.user._id });
    if (!session) return res.status(404).json({ success: false, message: 'Exam session not found' });
    if (session.status !== 'IN_PROGRESS' || new Date() >= session.expiresAt) return res.status(409).json({ success: false, message: 'Exam session has expired' });
    const item = session.questions.find((candidate) => String(candidate.question) === String(req.body.questionId));
    if (!item) return res.status(400).json({ success: false, message: 'Question is not in this session' });
    const selectedAnswer = req.body.selectedAnswer === null ? null : Number(req.body.selectedAnswer);
    if (selectedAnswer !== null && (!Number.isInteger(selectedAnswer) || selectedAnswer < 0 || selectedAnswer >= item.options.length)) {
      return res.status(400).json({ success: false, message: 'Invalid answer' });
    }
    item.selectedAnswer = selectedAnswer;
    item.markedForReview = Boolean(req.body.markedForReview);
    await session.save();
    res.json({ success: true, data: { questionId: item.question, selectedAnswer: item.selectedAnswer, markedForReview: item.markedForReview } });
  } catch (error) { next(error); }
};

exports.submitSession = async (sessionOrReq, forced = false) => {
  const session = sessionOrReq._id ? sessionOrReq : await ScholarshipExamSession.findOne({ _id: sessionOrReq.params.sessionId, user: sessionOrReq.user._id });
  if (!session) return null;
  if (session.status === 'SUBMITTED' || session.status === 'EXPIRED') return session;
  const questionIds = session.questions.map((item) => item.question);
  const questions = await Question.find({ _id: { $in: questionIds } }).select('correctAnswer');
  const correct = new Map(questions.map((question) => [String(question._id), question.correctAnswer]));
  let correctAnswers = 0;
  let wrongAnswers = 0;
  let unattempted = 0;
  for (const item of session.questions) {
    if (item.selectedAnswer === null || item.selectedAnswer === undefined) unattempted += 1;
    else if (item.selectedAnswer === correct.get(String(item.question))) correctAnswers += 1;
    else wrongAnswers += 1;
  }
  const scholarship = await Scholarship.findById(session.scholarship).select('examSettings');
  const negative = Number(scholarship?.examSettings?.negativeMarking || 0);
  session.correctAnswers = correctAnswers;
  session.wrongAnswers = wrongAnswers;
  session.unattempted = unattempted;
  session.score = correctAnswers - (wrongAnswers * negative);
  session.timeTaken = Math.max(0, Math.round((Date.now() - session.startedAt.getTime()) / 1000));
  session.submittedAt = new Date();
  session.status = forced ? 'EXPIRED' : 'SUBMITTED';
  await session.save();
  return session;
};

exports.submitExam = async (req, res, next) => {
  try {
    const session = await ScholarshipExamSession.findOne({ _id: req.params.sessionId, user: req.user._id });
    if (!session) return res.status(404).json({ success: false, message: 'Exam session not found' });
    const result = await exports.submitSession(session, new Date() >= session.expiresAt);
    res.json({ success: true, data: { status: result.status, score: result.score, correctAnswers: result.correctAnswers, wrongAnswers: result.wrongAnswers, unattempted: result.unattempted, submittedAt: result.submittedAt } });
  } catch (error) { next(error); }
};

const getRankedSessions = async (scholarshipId) => {
  const sessions = await ScholarshipExamSession.find({
    scholarship: scholarshipId,
    status: { $in: ['SUBMITTED', 'EXPIRED'] }
  }).populate('user', 'name email').sort({ score: -1, correctAnswers: -1, timeTaken: 1, submittedAt: 1 });
  return sessions.map((session, index) => ({ session, rank: index + 1 }));
};

exports.adminListResults = async (req, res, next) => {
  try {
    const scholarship = await Scholarship.findById(req.params.scholarshipId).select('title examEnabled resultsPublished maximumParticipants paidParticipants');
    if (!scholarship || !scholarship.examEnabled) return res.status(404).json({ success: false, message: 'Exam not found' });
    const ranked = await getRankedSessions(scholarship._id);
    res.json({
      success: true,
      data: {
        published: scholarship.resultsPublished,
        stats: {
          totalSeats: scholarship.maximumParticipants || null,
          paid: scholarship.paidParticipants || 0,
          started: await ScholarshipExamSession.countDocuments({ scholarship: scholarship._id }),
          submitted: ranked.length
        },
        results: ranked.map(({ session, rank }) => ({ rank, session }))
      }
    });
  } catch (error) { next(error); }
};

exports.adminPublishResults = async (req, res, next) => {
  try {
    const scholarship = await Scholarship.findByIdAndUpdate(
      req.params.scholarshipId,
      { resultsPublished: Boolean(req.body.published) },
      { new: true, runValidators: true }
    );
    if (!scholarship) return res.status(404).json({ success: false, message: 'Scholarship not found' });
    res.json({ success: true, published: scholarship.resultsPublished });
  } catch (error) { next(error); }
};

exports.getMyResult = async (req, res, next) => {
  try {
    const scholarship = await Scholarship.findById(req.params.scholarshipId).select('title examEnabled resultsPublished');
    if (!scholarship || !scholarship.examEnabled) return res.status(404).json({ success: false, message: 'Exam not found' });
    if (!scholarship.resultsPublished) return res.status(403).json({ success: false, message: 'Results are not published yet' });
    const registration = await findEligibleRegistration(scholarship._id, req.user._id);
    if (!registration) return res.status(403).json({ success: false, message: 'You are not eligible for this exam' });
    const ranked = await getRankedSessions(scholarship._id);
    const mine = ranked.find(({ session }) => String(session.user?._id || session.user) === String(req.user._id));
    if (!mine) return res.status(404).json({ success: false, message: 'Result not found' });
    const certificate = await getOrCreateCertificate(registration, scholarship);
    res.json({
      success: true,
      data: {
        title: scholarship.title,
        rank: mine.rank,
        totalParticipants: ranked.length,
        score: mine.session.score,
        correctAnswers: mine.session.correctAnswers,
        wrongAnswers: mine.session.wrongAnswers,
        unattempted: mine.session.unattempted,
        timeTaken: mine.session.timeTaken,
        submittedAt: mine.session.submittedAt,
        certificate: certificate ? {
          certificateId: certificate.certificateId,
          issuedAt: certificate.issuedAt
        } : null
      }
    });
  } catch (error) { next(error); }
};
