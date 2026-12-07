import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Loader2, ShieldCheck, UploadCloud, CreditCard, Sparkles, CheckCircle2, ArrowLeft, BadgeCheck } from 'lucide-react';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const initialForm = {
  fullName: '', email: '', phone: '', gender: 'Male', dob: '', college: '', university: '', course: '', branch: '', semester: '', state: '', city: '', pincode: '', referralCode: '', password: '', acceptedTerms: false
};

export default function ScholarshipRegister() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const [scholarship, setScholarship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [photo, setPhoto] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/scholarships/active');
        if (res.data.success && res.data.data) setScholarship(res.data.data);
        else setScholarship(null);
      } catch (err) {
        console.error('Failed to load active scholarship for registration', err);
        setScholarship(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({ ...prev, fullName: user.name || prev.fullName, email: user.email || prev.email }));
    }
  }, [user]);

  const countDown = useMemo(() => {
    if (!scholarship?.registrationEndsAt) return 0;
    const diff = Math.max(0, new Date(scholarship.registrationEndsAt).getTime() - now);
    return Math.ceil(diff / 86400000);
  }, [scholarship?.registrationEndsAt, now]);

  const registrationClosed = useMemo(() => {
    if (loading) return false;
    if (!scholarship || scholarship.enabled === false || scholarship.deleted === true || scholarship.isActive === false || scholarship.registrationClosed || scholarship.seatsRemaining === 0) {
      return true;
    }
    const deadline = scholarship.registrationEndsAt ? new Date(scholarship.registrationEndsAt).getTime() : null;
    if (!deadline || Number.isNaN(deadline)) return true;
    return now > deadline;
  }, [scholarship, now]);

  const canonical = typeof window !== 'undefined' ? `${window.location.origin}/scholarship/register` : '/scholarship/register';
  const registrationFee = Number(scholarship?.fee ?? 0);
  const formattedFee = `₹${registrationFee.toLocaleString('en-IN')}`;

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
      </div>
    );
  }

  if (!loading && !scholarship) {
    return (
      <div className="relative min-h-screen">
        <Seo title="Scholarship Registration" description="Scholarship registration is currently unavailable." canonical={canonical} noindex />
        <main className="relative z-10 flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
          <h1 className="font-display text-3xl font-bold text-foreground">Registration unavailable</h1>
          <p className="mt-3 max-w-md text-muted-foreground">
            There is no active scholarship available right now. Please check back after an administrator publishes one.
          </p>
          <Link to="/scholarship" className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted">
            <ArrowLeft className="h-4 w-4" /> Back to scholarship page
          </Link>
        </main>
        <LakshyaCoFooter />
      </div>
    );
  }

  const handleChange = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const loadRazorpay = () => new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error('Razorpay failed to load'));
    document.body.appendChild(script);
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (registrationClosed) {
      dispatch(addToast({ message: 'Registration Closed', type: 'error' }));
      return;
    }
    if (!photo) {
      dispatch(addToast({ message: 'Photo upload is required', type: 'error' }));
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries({ ...form, scholarshipSlug: scholarship.slug }).forEach(([key, value]) => {
        payload.append(key, key === 'acceptedTerms' ? (value ? 'true' : 'false') : value);
      });
      payload.append('photo', photo);

      const res = await api.post('/scholarships/register', payload);
      if (!res.data.success) throw new Error(res.data.message || 'Registration failed');

      setOrderData(res.data.data);
      if (!(res.data.data.orderId.includes('mock') || res.data.data.keyId?.includes('mock'))) {
        await loadRazorpay();
        const rzp = new window.Razorpay({
          key: res.data.data.keyId,
          amount: res.data.data.amount,
          currency: res.data.data.currency,
          name: scholarship.title,
          description: 'Scholarship registration fee',
          order_id: res.data.data.orderId,
          prefill: { name: form.fullName, email: form.email, contact: form.phone },
          theme: { color: '#3b82f6' },
          handler: async (response) => {
            setPaying(true);
            try {
              const verifyRes = await api.post('/scholarships/verify', {
                registrationId: res.data.data.registrationId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              });
              if (verifyRes.data.success) {
                dispatch(addToast({ message: 'Scholarship registration confirmed', type: 'success' }));
                navigate('/dashboard');
              }
            } catch (err) {
              dispatch(addToast({ message: err.response?.data?.message || 'Payment verification failed', type: 'error' }));
            } finally {
              setPaying(false);
            }
          }
        });
        rzp.open();
      } else {
        dispatch(addToast({ message: 'Sandbox payment created. Complete it below.', type: 'info' }));
      }
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || err.message || 'Registration failed', type: 'error' }));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSandboxComplete = async () => {
    if (!orderData) return;
    if (loading) return;
    if (registrationClosed) {
      dispatch(addToast({ message: 'Registration Closed', type: 'error' }));
      return;
    }
    setPaying(true);
    try {
      const verifyRes = await api.post('/scholarships/verify', {
        registrationId: orderData.registrationId,
        razorpay_order_id: orderData.orderId,
        razorpay_payment_id: `pay_${Date.now()}`,
        razorpay_signature: 'sig_mock'
      });
      if (verifyRes.data.success) {
        dispatch(addToast({ message: 'Scholarship registration confirmed', type: 'success' }));
        navigate('/dashboard');
      }
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Verification failed', type: 'error' }));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="relative min-h-screen">
      <Seo title={`Register · ${scholarship.title}`} description={`Complete your registration for ${scholarship.title}.`} canonical={canonical} noindex />

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <Link to="/scholarship" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to scholarship page
        </Link>

        <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <GlassCard className="!p-6 lg:sticky lg:top-8 lg:self-start" hover={false}>
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-700 dark:border-orange-400/20 dark:bg-orange-400/10 dark:text-orange-300">
              <Sparkles className="h-3 w-3" /> Registration Fee {formattedFee}
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-foreground">Register for the scholarship</h1>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">Your form is protected with JWT auth, validation, and payment verification.</p>

            <div className="mt-5 rounded-2xl border border-border bg-muted/40 p-4">
              <div className="flex items-center gap-2 text-orange-600">
                <BadgeCheck className="h-4 w-4" />
                <p className="th-label">Countdown</p>
              </div>
              <p className="mt-2 font-display text-4xl font-bold text-foreground">{loading ? '--' : countDown}</p>
              <p className="text-sm text-muted-foreground">
                {registrationClosed ? 'Registration Closed' : 'days left to complete registration'}
              </p>
            </div>

            <div className="mt-5 space-y-3 text-sm text-muted-foreground">
              {scholarship.maximumParticipants && (
                <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
                  <BadgeCheck className="h-4 w-4 text-orange-400" />
                  {scholarship.seatsFilled || 0} / {scholarship.maximumParticipants} seats filled
                </div>
              )}
              {scholarship.examEnabled && (
                <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3">
                  <BadgeCheck className="h-4 w-4 text-orange-400" />
                  Online exam enabled for this scholarship
                </div>
              )}
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Secure payment verification</div>
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3"><UploadCloud className="h-4 w-4 text-orange-600" /> Photo upload required</div>
              <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3"><CreditCard className="h-4 w-4 text-orange-400" /> {formattedFee} secure gateway checkout</div>
            </div>

            {orderData?.registration?.scholarshipId && (
              <div className="mt-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-200">
                Your Scholarship ID: <strong>{orderData.registration.scholarshipId}</strong>
              </div>
            )}
          </GlassCard>

          <GlassCard className="!p-6 sm:!p-8" hover={false}>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name" value={form.fullName} onChange={(v) => handleChange('fullName', v)} />
              <Field label="Email" type="email" value={form.email} onChange={(v) => handleChange('email', v)} />
              <Field label="Phone Number" value={form.phone} onChange={(v) => handleChange('phone', v)} />
              <Select label="Gender" value={form.gender} onChange={(v) => handleChange('gender', v)} options={['Male', 'Female', 'Other']} />
              <Field label="DOB" type="date" value={form.dob} onChange={(v) => handleChange('dob', v)} />
              <Field label="College" value={form.college} onChange={(v) => handleChange('college', v)} />
              <Field label="University" value={form.university} onChange={(v) => handleChange('university', v)} />
              <Field label="Course" value={form.course} onChange={(v) => handleChange('course', v)} />
              <Field label="Branch" value={form.branch} onChange={(v) => handleChange('branch', v)} />
              <Field label="Semester" value={form.semester} onChange={(v) => handleChange('semester', v)} />
              <Field label="State" value={form.state} onChange={(v) => handleChange('state', v)} />
              <Field label="City" value={form.city} onChange={(v) => handleChange('city', v)} />
              <Field label="PIN Code" value={form.pincode} onChange={(v) => handleChange('pincode', v)} />

              <div className="space-y-2 sm:col-span-2">
                <label className="th-label">Photo Upload</label>
                <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className="w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-muted-foreground" />
              </div>

              <label className="flex items-start gap-3 sm:col-span-2">
                <input type="checkbox" checked={form.acceptedTerms} onChange={(e) => handleChange('acceptedTerms', e.target.checked)} className="mt-1 h-4 w-4 rounded border-border bg-card" />
                <span className="text-sm text-muted-foreground">I accept the scholarship terms and understand that the fee is non-refundable after payment.</span>
              </label>

              <div className="sm:col-span-2">
                {registrationClosed && (
                  <div className="mb-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm font-semibold text-rose-700 dark:text-rose-200">
                    Registration Closed
                  </div>
                )}
                <GradientButton type="submit" disabled={submitting || paying || loading || registrationClosed} className="!w-full">
                  {submitting || paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <><CreditCard className="h-4 w-4" /> {registrationClosed ? 'Registration Closed' : `Pay ${formattedFee} & Register`}</>}
                </GradientButton>
              </div>
            </form>

            {orderData?.orderId?.includes('mock') && !registrationClosed && (
              <div className="mt-6 rounded-2xl border border-orange-500/20 bg-orange-500/10 p-4">
                <p className="text-sm text-orange-600 dark:text-orange-200">Sandbox payment is ready. Click complete to finalize the registration locally.</p>
                <button onClick={handleSandboxComplete} className="mt-4 inline-flex items-center gap-2 rounded-full bg-orange-400 px-4 py-2 text-sm font-semibold text-ink-900">
                  <CheckCircle2 className="h-4 w-4" /> Complete Sandbox Payment
                </button>
              </div>
            )}
          </GlassCard>
        </div>
      </main>
      <LakshyaCoFooter />
    </div>
  );
}

function Field({ label, type = 'text', value, onChange, required = true }) {
  return (
    <div className="space-y-2">
      <label className="th-label">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} className="th-input" />
    </div>
  );
}

function Select({ label, value, onChange, options }) {
  return (
    <div className="space-y-2">
      <label className="th-label">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="th-input">
        {options.map((item) => <option key={item} value={item} className="bg-card">{item}</option>)}
      </select>
    </div>
  );
}
