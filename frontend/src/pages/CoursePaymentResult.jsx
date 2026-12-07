import React, { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, ArrowRight, Sparkles } from 'lucide-react';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

export default function CoursePaymentResult({ status = 'success' }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const isSuccess = status === 'success';

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <Seo title={isSuccess ? 'Payment successful' : 'Payment failed'} noindex />
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-lg"
        >
          <GlassCard className="!p-8 text-center md:!p-10" hover={false}>
            {isSuccess ? (
              <>
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-500/30">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400" />
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-1">
                  <Sparkles className="h-3 w-3 text-orange-600" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-700 dark:text-slate-200">Payment received</span>
                </div>
                <h1 className="mt-4 font-display text-3xl font-bold leading-tight">
                  Your course is <span className="text-orange-600 dark:text-orange-400">unlocked</span>
                </h1>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                  Thanks for joining LakshyaCo. You can start learning right away — every lesson, project and certificate is yours forever.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <GradientButton onClick={() => navigate(`/learn/${slug}`)}>
                    Start learning <ArrowRight className="h-4 w-4" />
                  </GradientButton>
                  <Link
                    to="/my-courses"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
                  >
                    My courses
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-rose-500/15 ring-1 ring-rose-500/30">
                  <XCircle className="h-10 w-10 text-rose-400" />
                </div>
                <h1 className="mt-4 font-display text-3xl font-bold leading-tight">
                  Payment <span className="text-rose-600 dark:text-rose-400">failed</span>
                </h1>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                  We couldn't confirm your payment. If the amount was deducted, it'll be auto-reversed in 5-7 working days.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <GradientButton onClick={() => navigate(`/courses/${slug}/purchase`)}>
                    Try again
                  </GradientButton>
                  <Link
                    to="/courses"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Browse courses
                  </Link>
                </div>
              </>
            )}
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
