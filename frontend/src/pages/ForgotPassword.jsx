import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { useDispatch } from 'react-redux';
import Seo from '../components/Seo';
import AnimatedBackground from '../components/ui/AnimatedBackground';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleRequestCode = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await api.post('/auth/forgot-password', { email: email.trim() });
      if (response.data.success) {
        setEmail(email.trim().toLowerCase());
        setCodeSent(true);
        dispatch(addToast({ message: response.data.message, type: 'success' }));
      }
    } catch (error) {
      dispatch(addToast({
        message: error.response?.data?.message || 'Could not request a reset code. Please try again.',
        type: 'error'
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      dispatch(addToast({ message: 'Passwords do not match.', type: 'error' }));
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/reset-password', { email, otp, newPassword });
      if (response.data.success) {
        dispatch(addToast({ message: response.data.message, type: 'success' }));
        navigate('/login', { replace: true });
      }
    } catch (error) {
      dispatch(addToast({
        message: error.response?.data?.message || 'Could not reset your password. Please try again.',
        type: 'error'
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <Seo title="Reset password" description="Reset your LakshyaCo account password." noindex />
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
            className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to login
          </Link>

          <GlassCard className="!overflow-hidden !p-0 shadow-xl shadow-slate-950/10 dark:shadow-black/30" hover={false}>
            <div className="h-1 bg-gradient-to-r from-secondary via-primary to-secondary" />
            <div className="p-6 sm:p-8">
              <div className="mb-8 text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                  {codeSent ? <KeyRound className="h-8 w-8" /> : <ShieldCheck className="h-8 w-8" />}
                </div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  Account security
                </p>
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
                  {codeSent ? 'Create a new password' : 'Forgot your password?'}
                </h1>
                <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
                  {codeSent
                    ? 'Enter the 6-digit code sent to your email and choose a new password.'
                    : 'Enter your email address and we will send you a password reset code.'}
                </p>
              </div>

              {!codeSent ? (
                <form onSubmit={handleRequestCode} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="reset-email" className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Email address
                    </label>
                    <div className="group relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                      <input
                        id="reset-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        required
                        className="w-full rounded-xl border border-input bg-muted/40 py-3.5 pl-11 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
                      />
                    </div>
                  </div>
                  <GradientButton type="submit" disabled={loading} className="!w-full">
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Send reset code <Mail className="h-4 w-4" /></>}
                  </GradientButton>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="reset-otp" className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      6-digit reset code
                    </label>
                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      required
                      minLength={6}
                      maxLength={6}
                      className="w-full rounded-xl border border-input bg-muted/40 px-4 py-3.5 text-center text-lg tracking-[0.4em] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="new-password" className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      New password
                    </label>
                    <input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      required
                      minLength={8}
                      className="w-full rounded-xl border border-input bg-muted/40 px-4 py-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
                    />
                    <p className="text-xs text-muted-foreground">
                      Use at least 8 characters with uppercase, lowercase, a number, and a special character.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="confirm-password" className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                      Confirm new password
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                      minLength={8}
                      className="w-full rounded-xl border border-input bg-muted/40 px-4 py-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
                    />
                  </div>
                  <GradientButton type="submit" disabled={loading} className="!w-full">
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Reset password <KeyRound className="h-4 w-4" /></>}
                  </GradientButton>
                  <button
                    type="button"
                    onClick={() => setCodeSent(false)}
                    className="w-full text-center text-sm font-semibold text-muted-foreground transition hover:text-foreground"
                  >
                    Change email or request a new code
                  </button>
                </form>
              )}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
