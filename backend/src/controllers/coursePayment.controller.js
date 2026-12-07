const Razorpay = require('razorpay');
const crypto = require('crypto');
const Course = require('../models/Course');
const Payment = require('../models/Payment');
const Purchase = require('../models/Purchase');
const logger = require('../utils/logger');

let razorpayInstance;
const useMock = process.env.USE_RAZORPAY_MOCK === 'true' ||
                !process.env.RAZORPAY_KEY_ID ||
                !process.env.RAZORPAY_KEY_SECRET ||
                process.env.RAZORPAY_KEY_ID.includes('mock');

if (!useMock) {
  try {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
  } catch (error) {
    logger.error('Failed to initialize Razorpay Client for course payments: %O', error);
  }
} else {
  logger.warn('Course payments running in Razorpay simulation mode');
}

const createMockOrder = (amountInPaise, currency, receipt) => ({
  id: `order_mock_${crypto.randomBytes(8).toString('hex')}`,
  entity: 'order',
  amount: amountInPaise,
  currency,
  receipt,
  status: 'created'
});

// POST /api/courses/:courseId/checkout
// Creates a Razorpay order tied to a course purchase.
exports.createCourseOrder = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const userId = req.user._id;

    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }

    if (course.status !== 'published') {
      return res.status(400).json({ success: false, message: 'Course is not available for purchase' });
    }

    if (course.price === 0) {
      // Auto-enroll into free courses without going through Razorpay.
      let purchase = await Purchase.findOne({ user: userId, course: courseId });
      if (!purchase) {
        purchase = await Purchase.create({
          user: userId, course: courseId, amountPaid: 0, status: 'active'
        });
        await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
      } else if (purchase.status !== 'active') {
        purchase.status = 'active';
        await purchase.save();
      }
      return res.status(200).json({
        success: true,
        data: { free: true, purchaseId: purchase._id, courseId }
      });
    }

    // Block duplicate active purchases
    const existing = await Purchase.findOne({ user: userId, course: courseId, status: 'active' });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You already own this course' });
    }

    const amountInPaise = Math.round(course.price * 100);
    const receipt = `rc_c_${courseId.toString().slice(-6)}_${Date.now().toString().slice(-6)}`;

    let order;
    if (useMock) {
      order = createMockOrder(amountInPaise, 'INR', receipt);
      logger.info(`[Razorpay Simulation] Course order created: ${order.id} (course=${courseId})`);
    } else {
      try {
        order = await razorpayInstance.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt,
          notes: { courseId: String(courseId), userId: String(userId) }
        });
      } catch (rzpErr) {
        logger.error('Razorpay course order creation failed: %O', rzpErr);
        const message = rzpErr.error?.description || 'Payment gateway unavailable. Please try again.';
        return res.status(502).json({ success: false, message });
      }
    }

    const payment = await Payment.create({
      user: userId,
      course: courseId,
      orderId: order.id,
      amount: course.price,
      currency: 'INR',
      status: 'created',
      receipt
    });

    res.status(200).json({
      success: true,
      data: {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: useMock ? 'rzp_test_mock_id' : process.env.RAZORPAY_KEY_ID,
        course: {
          _id: course._id,
          title: course.title,
          thumbnail: course.thumbnail,
          price: course.price
        },
        paymentId: payment._id
      }
    });
  } catch (error) { next(error); }
};

// POST /api/courses/payment/verify
// Verifies the Razorpay signature, activates the Purchase and bumps enrolledCount.
exports.verifyCoursePayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      courseId
    } = req.body;
    const userId = req.user._id;

    if (!razorpay_order_id || !razorpay_payment_id || !courseId) {
      return res.status(400).json({ success: false, message: 'Missing payment details' });
    }

    const payment = await Payment.findOne({ orderId: razorpay_order_id, user: userId });
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    let isValid = false;
    if (useMock) {
      isValid = true;
      logger.info(`[Razorpay Simulation] Auto-verifying signature for course order ${razorpay_order_id}`);
    } else {
      const shasum = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
      shasum.update(`${razorpay_order_id}|${razorpay_payment_id}`);
      isValid = shasum.digest('hex') === razorpay_signature;
    }

    if (!isValid) {
      payment.status = 'failed';
      payment.failureReason = 'Signature mismatch';
      await payment.save();
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }

    payment.status = 'captured';
    payment.paymentId = razorpay_payment_id;
    payment.signature = razorpay_signature || '';
    await payment.save();

    // Create / activate purchase
    let purchase = await Purchase.findOne({ user: userId, course: courseId });
    if (!purchase) {
      purchase = await Purchase.create({
        user: userId,
        course: courseId,
        payment: payment._id,
        amountPaid: payment.amount,
        status: 'active'
      });
      await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
    } else {
      purchase.status = 'active';
      purchase.payment = payment._id;
      purchase.amountPaid = payment.amount;
      await purchase.save();
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified and course unlocked',
      data: { purchaseId: purchase._id, courseId }
    });
  } catch (error) { next(error); }
};

// Admin — list all course payments
exports.adminListPayments = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 25, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [payments, total, summary] = await Promise.all([
      Payment.find(filter)
        .populate('user', 'name email profileImage')
        .populate('course', 'title slug thumbnail')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Payment.countDocuments(filter),
      Payment.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            revenue: { $sum: '$amount' }
          }
        }
      ])
    ]);

    res.status(200).json({
      success: true,
      data: payments,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total,
      summary
    });
  } catch (error) { next(error); }
};

// Admin — list all purchases
exports.adminListPurchases = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit, 10) || 25, 100);
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const [purchases, total] = await Promise.all([
      Purchase.find(filter)
        .populate('user', 'name email profileImage')
        .populate('course', 'title slug thumbnail price')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Purchase.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: purchases,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      total
    });
  } catch (error) { next(error); }
};

// Admin — manually grant a purchase (gift / refund-reverse / customer support)
exports.adminGrantPurchase = async (req, res, next) => {
  try {
    const { userId, courseId } = req.body;
    if (!userId || !courseId) {
      return res.status(400).json({ success: false, message: 'userId and courseId required' });
    }
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

    let purchase = await Purchase.findOne({ user: userId, course: courseId });
    if (purchase) {
      purchase.status = 'active';
      await purchase.save();
    } else {
      purchase = await Purchase.create({
        user: userId, course: courseId, amountPaid: 0, status: 'active'
      });
      await Course.findByIdAndUpdate(courseId, { $inc: { enrolledCount: 1 } });
    }
    res.status(200).json({ success: true, data: purchase });
  } catch (error) { next(error); }
};

// Admin — update purchase status (refund, expire, reactivate)
exports.adminUpdatePurchaseStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['pending', 'active', 'expired', 'refunded', 'failed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }
    const purchase = await Purchase.findById(req.params.id);
    if (!purchase) return res.status(404).json({ success: false, message: 'Purchase not found' });

    purchase.status = status;
    await purchase.save();
    res.status(200).json({ success: true, data: purchase });
  } catch (error) { next(error); }
};
