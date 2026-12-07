import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Loader2, CreditCard, Sparkles, CheckCircle2,
  ArrowLeft, BookOpen, GraduationCap, Award
} from 'lucide-react';
import {
  fetchCourseBySlug,
  clearCurrentCourse,
  setHasPurchased
} from '../store/slices/courseSlice';
import {
  createCourseOrder,
  verifyCoursePayment
} from '../store/slices/purchaseSlice';
import { addToast } from '../store/slices/uiSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { resolveImageUrl, fallbackImage } from '../utils/imageUrl';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=80';
const formatPrice = (price) => price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`;

export default function CoursePurchase() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: course, hasPurchased, detailLoading } = useSelector((s) => s.courses);
  const { user } = useSelector((s) => s.auth);
  const [processing, setProcessing] = useState(false);
  const [simModal, setSimModal] = useState(null);

  useEffect(() => {
    dispatch(fetchCourseBySlug(slug));
    return () => dispatch(clearCurrentCourse());
  }, [dispatch, slug]);

  useEffect(() => {
    if (hasPurchased) {
      // Already purchased; bounce into the player
      navigate(`/learn/${slug}`, { replace: true });
    }
  }, [hasPurchased, navigate, slug]);

  const loadRazorpayScript = () => new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => reject(new Error('Razorpay script failed to load'));
    document.body.appendChild(s);
  });

  const handlePurchase = async () => {
    if (!course) return;
    setProcessing(true);
    try {
      const orderRes = await dispatch(createCourseOrder(course._id));
      if (orderRes.type.endsWith('/rejected')) {
        dispatch(addToast({ message: orderRes.payload || 'Checkout failed', type: 'error' }));
        return;
      }
      const orderData = orderRes.payload;

      // Free course — instant unlock
      if (orderData.free) {
        dispatch(addToast({ message: 'Enrolled successfully!', type: 'success' }));
        dispatch(setHasPurchased(true));
        navigate(`/learn/${slug}`);
        return;
      }

      // Sandbox/mock checkout — show local confirm modal
      if (orderData.orderId.includes('mock') || orderData.keyId?.includes('mock')) {
        setSimModal(orderData);
        return;
      }

      await loadRazorpayScript();
      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'LakshyaCo',
        description: course.title,
        order_id: orderData.orderId,
        image: course.thumbnail || undefined,
        handler: async (response) => {
          const verifyRes = await dispatch(verifyCoursePayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            courseId: course._id
          }));
          if (verifyRes.type.endsWith('/fulfilled')) {
            dispatch(addToast({ message: 'Payment successful · Course unlocked!', type: 'success' }));
            dispatch(setHasPurchased(true));
            navigate(`/courses/${slug}/success`);
          } else {
            dispatch(addToast({ message: verifyRes.payload || 'Verification failed', type: 'error' }));
            navigate(`/courses/${slug}/failure`);
          }
        },
        prefill: { name: user?.name, email: user?.email },
        theme: { color: '#8b5cf6' },
        modal: {
          ondismiss: () => dispatch(addToast({ message: 'Payment cancelled', type: 'info' }))
        }
      };
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      dispatch(addToast({ message: err.message || 'Something went wrong', type: 'error' }));
    } finally {
      setProcessing(false);
    }
  };

  const handleSimComplete = async () => {
    if (!simModal || !course) return;
    setSimModal(null);
    setProcessing(true);
    const verifyRes = await dispatch(verifyCoursePayment({
      razorpay_order_id: simModal.orderId,
      razorpay_payment_id: 'pay_sim_' + Date.now(),
      razorpay_signature: 'sig_sim',
      courseId: course._id
    }));
    setProcessing(false);
    if (verifyRes.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Sandbox payment verified · Course unlocked', type: 'success' }));
      dispatch(setHasPurchased(true));
      navigate(`/courses/${slug}/success`);
    } else {
      dispatch(addToast({ message: verifyRes.payload || 'Sandbox verification failed', type: 'error' }));
      navigate(`/courses/${slug}/failure`);
    }
  };

  if (detailLoading || !course) {
    return (
      <div className="relative min-h-screen">
        <div className="relative z-10 flex h-screen items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
        </div>
      </div>
    );
  }

  const benefits = [
    { icon: BookOpen, text: `${course.totalLessons} structured lessons` },
    { icon: GraduationCap, text: 'Expert mentor guidance' },
    { icon: Award, text: 'Verifiable certificate' },
    { icon: ShieldCheck, text: 'Lifetime access · 7-day refund' }
  ];

  return (
    <div className="relative min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-white">
      <Seo title={course?.title ? `Buy — ${course.title}` : 'Buy course'} noindex />
      <div className="relative z-10 mx-auto max-w-5xl px-3 py-6 sm:px-4 md:px-8 md:py-10">
        <Link to={`/courses/${slug}`} className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to course
        </Link>

        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <GlassCard className="!p-0 overflow-hidden" hover={false}>
            <div className="relative aspect-video overflow-hidden">
              <img
                        src={resolveImageUrl(course.thumbnail || course.thumbnailUrl, DEFAULT_THUMB)}
                        onError={(e) => fallbackImage(e, DEFAULT_THUMB)}
                alt={course.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-transparent to-transparent" />
            </div>
            <div className="p-6">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-700 dark:text-orange-400">
                {course.category}
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold leading-tight text-slate-900 dark:text-white">
                {course.title}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">by {course.instructor}</p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                {benefits.map((b) => (
                  <li key={b.text} className="flex items-center gap-2">
                    <b.icon className="h-4 w-4 text-orange-600" /> {b.text}
                  </li>
                ))}
              </ul>
            </div>
          </GlassCard>

          <div className="relative">
            <GlassCard className="relative !p-7 border-orange-200 shadow-xl shadow-orange-900/5 dark:border-orange-400/20" hover={false}>
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-1">
                <Sparkles className="h-3 w-3 text-orange-600" />
                <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-orange-700 dark:text-orange-400">Secure Checkout</span>
              </div>
              <h2 className="mt-3 font-display text-xl font-bold">Order Summary</h2>

              <div className="mt-5 space-y-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] p-4 text-sm">
                <Row label="Course" value={course.title} />
                <Row label="Level" value={course.level} />
                <Row label="Total lessons" value={course.totalLessons} />
                <Row label="Duration" value={`${course.duration}h`} />
                {course.mrp > course.price && (
                  <Row label="List price" value={`₹${course.mrp.toLocaleString('en-IN')}`} strike />
                )}
                <div className="my-3 h-px bg-white/10" />
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold">Amount Payable</span>
                  <span className="font-display text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {formatPrice(course.price)}
                  </span>
                </div>
              </div>

              <GradientButton
                onClick={handlePurchase}
                disabled={processing}
                className="!mt-6 !w-full"
              >
                {processing
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <><CreditCard className="h-4 w-4" /> Pay {formatPrice(course.price)}</>}
              </GradientButton>

              <p className="mt-4 flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
                <ShieldCheck className="h-3 w-3" /> 256-bit secure payment · powered by Razorpay
              </p>
            </GlassCard>
          </div>
        </div>
      </div>

      {/* Sandbox modal */}
      {simModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-ink-900/95 p-6 shadow-2xl backdrop-blur-xl md:p-8"
          >
            <div className="mb-5 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">Sandbox payment</h3>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Razorpay live keys not configured — simulating success.</p>
            </div>
            <div className="mb-6 space-y-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] p-4 font-mono text-xs text-slate-600 dark:text-slate-300">
              <div><span className="text-slate-500">Order:</span> {simModal.orderId}</div>
              <div><span className="text-slate-500">Course:</span> {course.title}</div>
              <div><span className="text-slate-500">Amount:</span> INR {course.price.toFixed(2)}</div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setSimModal(null); dispatch(addToast({ message: 'Cancelled', type: 'info' })); }}
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.04] py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/[0.08]"
              >
                Decline
              </button>
              <GradientButton onClick={handleSimComplete} className="!flex-1">
                <CheckCircle2 className="h-4 w-4" /> Complete
              </GradientButton>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, strike = false }) {
  return (
    <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
      <span className="text-xs text-slate-500">{label}</span>
      <span className={`text-sm ${strike ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}>{value}</span>
    </div>
  );
}
