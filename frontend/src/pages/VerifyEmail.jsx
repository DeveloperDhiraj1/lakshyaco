import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { setVerificationEmail } from '../store/slices/authSlice';
import Seo from '../components/Seo';
import AnimatedBackground from '../components/ui/AnimatedBackground';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import { Loader2, Mail, ShieldCheck, ArrowLeft } from 'lucide-react';

export default function VerifyEmail() {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const inputsRef = useRef([]);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { verificationEmail, token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      if (user?.role === 'admin') navigate('/admin');
      else if (user?.role === 'teacher') navigate('/teacher');
      else navigate('/dashboard');
    }
  }, [token, user, navigate]);
  useEffect(() => { if (verificationEmail) setEmail(verificationEmail); }, [verificationEmail]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const otp = digits.join('');

  const handleChange = (idx, value) => {
    const v = value.replace(/\D/g, '').slice(0, 1);
    const next = [...digits];
    next[idx] = v;
    setDigits(next);
    if (v && idx < 5) inputsRef.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (!text) return;
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < text.length; i++) next[i] = text[i];
    setDigits(next);
    inputsRef.current[Math.min(text.length, 5)]?.focus();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) {
      dispatch(addToast({ message: 'Please enter the 6-digit code', type: 'error' }));
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-email', { email, otp });
      if (res.data.success) {
        dispatch(addToast({ message: 'Email verified! You can now log in.', type: 'success' }));
        dispatch(setVerificationEmail(null));
        navigate('/login', { state: location.state });
      }
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Verification failed', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      dispatch(addToast({ message: 'Please provide email address first', type: 'error' }));
      return;
    }
    setResending(true);
    try {
      const res = await api.post('/auth/resend-otp', { email });
      if (res.data.success) {
        dispatch(addToast({ message: 'A new code has been sent to your email.', type: 'success' }));
        setCooldown(60);
      }
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Failed to resend code', type: 'error' }));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <Seo title="Verify email" description="Verify your LakshyaCo email to activate your account." noindex />
      <AnimatedBackground />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          <Link
            to="/login"
            state={location.state}
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to login
          </Link>

          <GlassCard className="!overflow-hidden !p-0 shadow-xl shadow-slate-950/10 dark:shadow-black/30" hover={false}>
            <div className="h-1 bg-gradient-to-r from-secondary via-primary to-secondary" />
            <div className="p-6 sm:p-8">
              <div className="mb-8 text-center">
                <motion.div
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 220, damping: 18 }}
                  className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20"
                >
                  <ShieldCheck className="h-8 w-8" />
                </motion.div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  Account security
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-foreground">
                  Verify your <span className="text-primary">email</span>
                </h2>
                <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
                  Enter the 6-digit code from your inbox to activate your LakshyaCo account.
                </p>
              </div>

              <form onSubmit={handleVerify} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Email address
                  </label>
                  <div className="group relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="w-full rounded-xl border border-input bg-muted/40 py-3.5 pl-11 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Verification code
                    </label>
                    <span className="rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
                      6 digits
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-2 sm:gap-3" onPaste={handlePaste}>
                    {digits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (inputsRef.current[idx] = el)}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        aria-label={`Verification digit ${idx + 1}`}
                        onChange={(e) => handleChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        className="h-12 min-w-0 rounded-xl border border-input bg-muted/40 text-center font-display text-xl font-bold text-foreground outline-none transition hover:border-primary/50 focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/15 sm:h-14 sm:text-2xl"
                      />
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    You can paste the complete code into any box.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <GradientButton type="submit" disabled={loading || otp.length !== 6} className="!h-12 !w-full !rounded-xl">
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Verify email'}
                  </GradientButton>

                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resending || cooldown > 0}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resending
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : cooldown > 0
                        ? `Resend in ${cooldown}s`
                        : 'Resend code'}
                  </button>
                </div>
              </form>

              <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-accent/60 px-4 py-3 text-xs leading-5 text-accent-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p>Your verification code is private. LakshyaCo will never ask you to share it.</p>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
      <LakshyaCoFooter />
    </div>
  );
}
