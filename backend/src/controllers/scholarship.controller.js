const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const Razorpay = require('razorpay');
const Scholarship = require('../models/Scholarship');
const ScholarshipRegistration = require('../models/ScholarshipRegistration');
const ScholarshipPayment = require('../models/ScholarshipPayment');
const Question = require('../models/Question');
const User = require('../models/User');
const { uploadToCloudinary, deleteStoredFile } = require('../services/upload.service');
const { sendEmail, getScholarshipRegistrationTemplate, getScholarshipPaymentTemplate, getScholarshipReminderTemplate } = require('../services/email.service');
const logger = require('../utils/logger');

const razorpayEnabled = process.env.USE_RAZORPAY_MOCK === 'true' ||
  !process.env.RAZORPAY_KEY_ID ||
  !process.env.RAZORPAY_KEY_SECRET ||
  process.env.RAZORPAY_KEY_ID.includes('mock');

let razorpayInstance;
if (!razorpayEnabled) {
  try {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
  } catch (error) {
    logger.error('Failed to initialize scholarship Razorpay client: %O', error);
  }
}

const createMockOrder = (amountInPaise, currency, receipt) => ({
  id: `sch_mock_${crypto.randomBytes(8).toString('hex')}`,
  entity: 'order',
  amount: amountInPaise,
  currency,
  receipt,
  status: 'created'
});

const validateExamQuestions = async (body) => {
  if (!body.examEnabled && !body.examQuestions) return;
  const ids = Array.isArray(body.examQuestions) ? body.examQuestions.map(String) : [];
  if (new Set(ids).size !== ids.length) {
    const error = new Error('Exam questions must not contain duplicates');
    error.statusCode = 400;
    throw error;
  }
  if (ids.some((id) => !/^[a-f\d]{24}$/i.test(id))) {
    const error = new Error('One or more exam question IDs are invalid');
    error.statusCode = 400;
    throw error;
  }
  const count = await Question.countDocuments({ _id: { $in: ids } });
  if (count !== ids.length) {
    const error = new Error('One or more exam questions do not exist');
    error.statusCode = 400;
    throw error;
  }
  const totalQuestions = Number(body.examSettings?.totalQuestions || 0);
  if (totalQuestions > ids.length) {
    const error = new Error('Total questions cannot exceed assigned questions');
    error.statusCode = 400;
    throw error;
  }
};

const createOrder = async (options) => {
  if (razorpayEnabled) {
    return createMockOrder(options.amount, options.currency, options.receipt);
  }

  if (!razorpayInstance) {
    throw new Error('Razorpay client is not initialized. Check gateway configuration.');
  }

  return razorpayInstance.orders.create(options);
};

const signMatches = ({ orderId, paymentId, signature }) => {
  if (razorpayEnabled) return true;
  if (!process.env.RAZORPAY_KEY_SECRET) return false;
  const shasum = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
  shasum.update(`${orderId}|${paymentId}`);
  return shasum.digest('hex') === signature;
};

const formatScholarshipId = (sequence) => `SNS2026${String(sequence).padStart(5, '0')}`;
const removeUploadedRequestFile = (file) => {
  if (file?.path && require('fs').existsSync(file.path)) {
    require('fs').unlinkSync(file.path);
  }
};

const escapeXml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const isScholarshipRegistrationOpen = (scholarship, now = new Date()) => {
  if (!scholarship) return false;
  if (scholarship.isActive === false) return false;
  if (scholarship.deleted === true) return false;

  const endTime = scholarship.registrationEndsAt ? new Date(scholarship.registrationEndsAt).getTime() : null;
  if (endTime && Number.isFinite(endTime) && now.getTime() > endTime) return false;
  return true;
};

const serializeScholarship = (scholarship) => {
  if (!scholarship) return null;
  const isRegistrationOpen = isScholarshipRegistrationOpen(scholarship);
  const data = {
    ...(scholarship.toObject ? scholarship.toObject() : scholarship),
    fee: Number(scholarship.fee ),
    isRegistrationOpen,
    registrationClosed: !isRegistrationOpen
  };
  const maximumParticipants = Number(scholarship.maximumParticipants || 0);
  const paidParticipants = Number(scholarship.paidParticipants || 0);
  data.seatsFilled = paidParticipants;
  data.seatsRemaining = maximumParticipants ? Math.max(0, maximumParticipants - paidParticipants) : null;
  if (maximumParticipants && paidParticipants >= maximumParticipants) {
    data.isRegistrationOpen = false;
    data.registrationClosed = true;
  }
  return data;
};

const getActiveScholarshipDoc = async (slug) => {
  if (slug) {
    const scholarshipBySlug = await Scholarship.findOne({ slug });
    return scholarshipBySlug || null;
  }

  // Treat missing isActive on older documents as enabled; only an explicit
  // false value should hide an admin-created scholarship from the public page.
  const activeScholarship = await Scholarship.findOne({
    isActive: { $ne: false },
    deleted: { $ne: true }
  }).sort({ createdAt: -1, _id: -1 });
  return activeScholarship || null;
};

const hasAvailableSeat = (scholarship) => {
  const maximum = Number(scholarship?.maximumParticipants || 0);
  return !maximum || Number(scholarship.paidParticipants || 0) < maximum;
};

const buildReceiptPayload = (registration, payment) => ({
  receiptNumber: registration.receiptNumber,
  scholarshipId: registration.scholarshipId,
  scholarshipTitle: registration.scholarshipTitle,
  candidate: registration.fullName,
  email: registration.email,
  amount: payment.amount,
  paymentId: payment.paymentId,
  orderId: payment.orderId,
  paidAt: payment.paidAt
});

const sendScholarshipEmails = async ({ registration, payment }) => {
  const receipt = buildReceiptPayload(registration, payment);

  try {
    await sendEmail(
      registration.email,
      'Scholarship Registration Successful',
      getScholarshipRegistrationTemplate(registration, receipt),
      `Your scholarship registration for ${registration.scholarshipTitle} is successful.`
    );
  } catch (error) {
    logger.warn('Scholarship registration email failed: %O', error);
  }

  try {
    await sendEmail(
      registration.email,
      'Scholarship Payment Successful',
      getScholarshipPaymentTemplate(registration, receipt),
      `Payment received for ${registration.scholarshipTitle}. Scholarship ID: ${registration.scholarshipId}`
    );
  } catch (error) {
    logger.warn('Scholarship payment email failed: %O', error);
  }
};

exports.getActiveScholarship = async (req, res, next) => {
  try {
    const scholarship = await getActiveScholarshipDoc(req.params.slug || req.query.slug);
    if (!scholarship) {
      return res.status(404).json({ success: false, message: 'Scholarship not found' });
    }

    res.status(200).json({ success: true, data: serializeScholarship(scholarship) });
  } catch (error) {
    next(error);
  }
};

exports.getActiveScholarships = async (req, res, next) => {
  try {
    const scholarships = await Scholarship.find({})
      .sort({ createdAt: -1, _id: -1 });
    res.status(200).json({ success: true, data: scholarships.map(serializeScholarship) });
  } catch (error) {
    next(error);
  }
};

exports.getMyScholarshipRegistration = async (req, res, next) => {
  try {
    const email = req.user?.email;
    const userId = req.user?.id;
    if (!email && !userId) {
      return res.status(400).json({ success: false, message: 'Unable to determine user identity' });
    }

    const registration = await ScholarshipRegistration.findOne({
      $or: [{ user: userId }, { email }]
    })
      .populate('scholarship')
      .sort({ createdAt: -1 });

    if (!registration) {
      return res.status(200).json({ success: true, data: null });
    }

    res.status(200).json({ success: true, data: registration });
  } catch (error) {
    next(error);
  }
};

exports.createScholarshipRegistration = async (req, res, next) => {
  try {
    const scholarship = await getActiveScholarshipDoc(req.body.scholarshipSlug);
    if (!scholarship) {
      removeUploadedRequestFile(req.file);
      return res.status(404).json({ success: false, message: 'Scholarship is not available right now' });
    }
    if (!isScholarshipRegistrationOpen(scholarship)) {
      removeUploadedRequestFile(req.file);
      return res.status(403).json({ success: false, message: 'Registration Closed' });
    }
    if (!hasAvailableSeat(scholarship)) {
      removeUploadedRequestFile(req.file);
      return res.status(409).json({ success: false, message: 'Registration Closed — all seats are filled' });
    }

    const {
      fullName,
      email,
      phone,
      gender,
      dob,
      college,
      university,
      course,
      branch,
      semester,
      state,
      city,
      pincode,
      referralCode = '',
      password = '',
      acceptedTerms
    } = req.body;

    const requiredFields = { fullName, email, phone, gender, dob, college, university, course, branch, semester, state, city, pincode };
    const missingField = Object.entries(requiredFields).find(([, value]) => !String(value || '').trim());
    if (missingField) {
      removeUploadedRequestFile(req.file);
      return res.status(400).json({ success: false, message: `${missingField[0]} is required` });
    }

    if (acceptedTerms !== 'true' && acceptedTerms !== true) {
      removeUploadedRequestFile(req.file);
      return res.status(400).json({ success: false, message: 'Please accept the terms and conditions' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Photo upload is required' });
    }

    const photoUrl = await uploadToCloudinary(req.file, req);
    const passwordHash = password ? await bcrypt.hash(String(password), 10) : '';
    const amount = Number(scholarship.fee || 11);
    const amountInPaise = amount * 100;
    const receipt = `receipt_sch_${Date.now().toString().slice(-8)}`;
    const order = await createOrder({
      amount: amountInPaise,
      currency: 'INR',
      receipt
    });

    const existingPending = await ScholarshipRegistration.findOne({
      scholarship: scholarship._id,
      email: String(email).toLowerCase(),
      paymentStatus: { $in: ['pending', 'created'] }
    });

    const linkedUser = await User.findOne({ email: String(email).toLowerCase() }).select('_id');
    const registrationData = {
      scholarship: scholarship._id,
      user: linkedUser?._id || null,
      scholarshipTitle: scholarship.title,
      scholarshipSlug: scholarship.slug,
      fullName,
      email: String(email).toLowerCase(),
      phone,
      gender,
      dob,
      college,
      university,
      course,
      branch,
      semester,
      state,
      city,
      pincode,
      photoUrl,
      referralCode,
      passwordHash,
      acceptedTerms: true,
      examEligible: false,
      amount,
      orderId: order.id,
      paymentStatus: 'created',
      status: 'pending_payment',
      examDate: scholarship.examDate,
      message: 'Exam will be available on 8 July 2026.'
    };

    const registration = existingPending
      ? await ScholarshipRegistration.findByIdAndUpdate(existingPending._id, registrationData, { new: true })
      : await ScholarshipRegistration.create(registrationData);

    await ScholarshipPayment.findOneAndUpdate(
      { orderId: order.id },
      {
        scholarship: scholarship._id,
        registration: registration._id,
        orderId: order.id,
        amount,
        currency: 'INR',
        status: 'created'
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    try {
      await sendEmail(
        registration.email,
        'Scholarship Registration Received',
        getScholarshipRegistrationTemplate(registration, {
          receiptNumber: receipt,
          scholarshipId: registration.scholarshipId || 'Pending',
          scholarshipTitle: registration.scholarshipTitle,
          candidate: registration.fullName,
          email: registration.email,
          amount,
          paymentId: '',
          orderId: order.id,
          paidAt: null
        }),
        `Registration received for ${registration.scholarshipTitle}. Complete payment to confirm your seat.`
      );
    } catch (error) {
      logger.warn('Scholarship draft email failed: %O', error);
    }

    res.status(200).json({
      success: true,
      message: 'Registration draft created. Complete payment to confirm your scholarship slot.',
      data: {
        registrationId: registration._id,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: razorpayEnabled ? 'rzp_test_mock_id' : process.env.RAZORPAY_KEY_ID,
        scholarship: serializeScholarship(scholarship),
        registration
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyScholarshipPayment = async (req, res, next) => {
  try {
    const { registrationId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ success: false, message: 'Missing payment signature details' });
    }

    const registration = registrationId
      ? await ScholarshipRegistration.findById(registrationId).populate('scholarship')
      : await ScholarshipRegistration.findOne({ orderId: razorpay_order_id }).populate('scholarship');

    if (!registration) {
      return res.status(404).json({ success: false, message: 'Scholarship registration not found' });
    }

    if (registration.paymentStatus === 'paid') {
      return res.status(200).json({
        success: true,
        message: 'Scholarship payment already verified',
        data: {
          registration,
          payment: await ScholarshipPayment.findOne({ orderId: registration.orderId })
        }
      });
    }

    if (registration.status !== 'pending_payment' || registration.paymentStatus !== 'created') {
      return res.status(409).json({ success: false, message: 'Registration is not awaiting payment' });
    }

    if (!signMatches({ orderId: razorpay_order_id, paymentId: razorpay_payment_id, signature: razorpay_signature })) {
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }

    const scholarship = registration.scholarship || await getActiveScholarshipDoc(registration.scholarshipSlug);
    if (!scholarship) {
      return res.status(404).json({ success: false, message: 'Scholarship is not available right now' });
    }
    if (!registration.paymentStatus || registration.paymentStatus !== 'paid' && !isScholarshipRegistrationOpen(scholarship)) {
      return res.status(403).json({ success: false, message: 'Registration Closed' });
    }
    let seatReserved = false;
    let reservedScholarship = null;
    if (!registration.scholarshipId) {
      const seatFilter = { _id: scholarship._id, isActive: true };
      if (scholarship.maximumParticipants) {
        seatFilter.$expr = { $lt: ['$paidParticipants', '$maximumParticipants'] };
      }
      const reserved = await Scholarship.findOneAndUpdate(
        seatFilter,
        { $inc: { paidParticipants: 1 } },
        { new: true }
      );
      if (!reserved) {
        return res.status(409).json({ success: false, message: 'Registration Closed — all seats are filled' });
      }
      seatReserved = true;
      reservedScholarship = reserved;
    }
    const paidCount = reservedScholarship?.paidParticipants || scholarship.paidParticipants || await ScholarshipRegistration.countDocuments({
      scholarship: scholarship._id,
      paymentStatus: 'paid'
    });
    const scholarshipId = registration.scholarshipId || formatScholarshipId(paidCount);
    const receiptNumber = `RCP-${scholarshipId}`;
    const paidAt = new Date();

    registration.paymentStatus = 'paid';
    registration.status = 'registered';
    registration.examEligible = Boolean(scholarship.examEnabled);
    registration.paymentId = razorpay_payment_id;
    registration.receiptNumber = receiptNumber;
    registration.receiptUrl = `/api/scholarships/receipt/${registration._id}`;
    registration.scholarshipId = scholarshipId;
    registration.paidAt = paidAt;
    try {
      await registration.save();
    } catch (error) {
      if (seatReserved) await Scholarship.updateOne({ _id: scholarship._id, paidParticipants: { $gt: 0 } }, { $inc: { paidParticipants: -1 } });
      throw error;
    }

    const payment = await ScholarshipPayment.findOneAndUpdate(
      { orderId: razorpay_order_id },
      {
        scholarship: scholarship._id,
        registration: registration._id,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature || '',
        amount: registration.amount,
        currency: 'INR',
        status: 'paid',
        receiptNumber,
        receiptUrl: registration.receiptUrl,
        paidAt
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const user = await User.findOne({ email: registration.email });
    if (user) {
      registration.user = user._id;
      await registration.save();
    }

    await sendScholarshipEmails({ registration, payment });

    res.status(200).json({
      success: true,
      message: 'Scholarship payment verified and registration confirmed',
      data: {
        scholarshipId,
        receiptNumber,
        registration,
        payment,
        receipt: buildReceiptPayload(registration, payment)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getScholarshipReceipt = async (req, res, next) => {
  try {
    const registration = await ScholarshipRegistration.findById(req.params.id).populate('scholarship');
    if (!registration) {
      return res.status(404).json({ success: false, message: 'Receipt not found' });
    }

    const payment = await ScholarshipPayment.findOne({ registration: registration._id });
    res.status(200).json({
      success: true,
      data: buildReceiptPayload(registration, payment || { amount: registration.amount, paymentId: registration.paymentId, orderId: registration.orderId, paidAt: registration.paidAt })
    });
  } catch (error) {
    next(error);
  }
};

exports.adminListScholarships = async (req, res, next) => {
  try {
    const scholarships = await Scholarship.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: scholarships.map(serializeScholarship) });
  } catch (error) {
    next(error);
  }
};

exports.adminCreateScholarship = async (req, res, next) => {
  try {
    const payload = req.body.data ? JSON.parse(req.body.data) : req.body;
    try {
      await validateExamQuestions(payload);
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
    if (req.file) payload.bannerImage = await uploadToCloudinary(req.file, req);
    const scholarship = await Scholarship.create(payload);
    res.status(201).json({ success: true, data: scholarship });
  } catch (error) {
    next(error);
  }
};

exports.adminUpdateScholarship = async (req, res, next) => {
  try {
    const payload = req.body.data ? JSON.parse(req.body.data) : req.body;
    try {
      await validateExamQuestions(payload);
    } catch (error) {
      return res.status(error.statusCode || 400).json({ success: false, message: error.message });
    }
    if (req.file) payload.bannerImage = await uploadToCloudinary(req.file, req);
    const scholarship = await Scholarship.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!scholarship) {
      return res.status(404).json({ success: false, message: 'Scholarship not found' });
    }
    res.status(200).json({ success: true, data: scholarship });
  } catch (error) {
    next(error);
  }
};

exports.adminDeleteScholarship = async (req, res, next) => {
  try {
    const scholarship = await Scholarship.findById(req.params.id);
    if (!scholarship) {
      return res.status(404).json({ success: false, message: 'Scholarship not found' });
    }
    await Promise.all([
      ScholarshipRegistration.deleteMany({ scholarship: scholarship._id }),
      ScholarshipPayment.deleteMany({ scholarship: scholarship._id }),
      deleteStoredFile(scholarship.bannerImage, req)
    ]);
    await Scholarship.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Scholarship deleted' });
  } catch (error) {
    next(error);
  }
};

exports.adminListRegistrations = async (req, res, next) => {
  try {
    const { page = 1, limit = 25, query = '', paymentStatus = '', status = '' } = req.query;
    const filter = {};

    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (status) filter.status = status;
    if (query) {
      const rx = new RegExp(query, 'i');
      filter.$or = [
        { fullName: rx },
        { email: rx },
        { phone: rx },
        { scholarshipId: rx },
        { scholarshipTitle: rx }
      ];
    }

    const skip = (page - 1) * limit;
    const total = await ScholarshipRegistration.countDocuments(filter);
    const data = await ScholarshipRegistration.find(filter)
      .populate('scholarship', 'title slug fee examDate registrationEndsAt')
      .populate('user', 'name email profileImage role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit, 10));

    const summary = await ScholarshipRegistration.aggregate([
      { $group: { _id: '$paymentStatus', count: { $sum: 1 }, revenue: { $sum: '$amount' } } }
    ]);

    res.status(200).json({
      success: true,
      data,
      total,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / limit),
      summary
    });
  } catch (error) {
    next(error);
  }
};

exports.adminExportRegistrations = async (req, res, next) => {
  try {
    const format = String(req.query.format || 'csv').toLowerCase();
    const registrations = await ScholarshipRegistration.find()
      .populate('scholarship', 'title slug')
      .sort({ createdAt: -1 });

    const rows = registrations.map((entry) => ({
      scholarshipId: entry.scholarshipId,
      fullName: entry.fullName,
      email: entry.email,
      phone: entry.phone,
      college: entry.college,
      course: entry.course,
      branch: entry.branch,
      semester: entry.semester,
      city: entry.city,
      state: entry.state,
      paymentStatus: entry.paymentStatus,
      status: entry.status,
      orderId: entry.orderId,
      paymentId: entry.paymentId,
      createdAt: entry.createdAt.toISOString()
    }));

    if (format === 'excel') {
      const headers = Object.keys(rows[0] || { scholarshipId: '', fullName: '', email: '', phone: '', college: '', course: '', branch: '', semester: '', city: '', state: '', paymentStatus: '', status: '', orderId: '', paymentId: '', createdAt: '' });
      const xmlRows = rows.map((row) => `<Row>${headers.map((key) => `<Cell><Data ss:Type="String">${escapeXml(row[key] ?? '')}</Data></Cell>`).join('')}</Row>`).join('');
      const xml = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Scholarship Registrations">
    <Table>
      <Row>${headers.map((key) => `<Cell><Data ss:Type="String">${escapeXml(key)}</Data></Cell>`).join('')}</Row>
      ${xmlRows}
    </Table>
  </Worksheet>
</Workbook>`;

      res.setHeader('Content-Type', 'application/vnd.ms-excel');
      res.setHeader('Content-Disposition', 'attachment; filename="scholarship-registrations.xls"');
      return res.send(xml);
    }

    const headers = Object.keys(rows[0] || {
      scholarshipId: '', fullName: '', email: '', phone: '', college: '', course: '', branch: '', semester: '', city: '', state: '', paymentStatus: '', status: '', orderId: '', paymentId: '', createdAt: ''
    });
    const csv = [headers.join(','), ...rows.map((row) => headers.map((key) => `"${String(row[key] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="scholarship-registrations.csv"');
    return res.send(csv);
  } catch (error) {
    next(error);
  }
};

exports.adminSendReminder = async (req, res, next) => {
  try {
    const registration = await ScholarshipRegistration.findById(req.params.id).populate('scholarship');
    if (!registration) {
      return res.status(404).json({ success: false, message: 'Registration not found' });
    }

    const reminderTemplate = getScholarshipReminderTemplate(registration);
    await sendEmail(
      registration.email,
      'Scholarship Registration Reminder',
      reminderTemplate,
      `Reminder for ${registration.scholarshipTitle}. Exam date: ${registration.examDate ? new Date(registration.examDate).toDateString() : '8 July 2026'}`
    );

    res.status(200).json({ success: true, message: 'Reminder email sent' });
  } catch (error) {
    next(error);
  }
};
