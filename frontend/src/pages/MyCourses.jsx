import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Play, BookOpen, Loader2, GraduationCap, Sparkles, Clock, ArrowRight
} from 'lucide-react';
import { fetchMyCourses } from '../store/slices/courseSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { resolveImageUrl, fallbackImage } from '../utils/imageUrl';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }
  })
};

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80';

export default function MyCourses() {
  const dispatch = useDispatch();
  const { myCourses, myCoursesLoading } = useSelector((s) => s.courses);

  useEffect(() => {
    dispatch(fetchMyCourses());
  }, [dispatch]);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10">
        <div className="absolute inset-0 bg-orange-50 dark:bg-orange-400/10" />
        <div className="relative flex flex-col gap-6 p-6 md:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.05] px-3 py-1">
              <GraduationCap className="h-3 w-3 text-orange-600" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-700 dark:text-slate-200">My Learning</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-slate-900 dark:text-white md:text-4xl">
              Continue where you <span className="text-orange-600 dark:text-orange-400">left off</span>
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">All your enrolled courses, with progress tracking baked in.</p>
          </div>
          <Link to="/courses">
            <GradientButton variant="ghost">
              <Sparkles className="h-4 w-4" /> Browse more
            </GradientButton>
          </Link>
        </div>
      </div>

      {myCoursesLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => <div key={n} className="skeleton-shimmer h-72 rounded-2xl border border-slate-100 dark:border-white/5" />)}
        </div>
      ) : myCourses.length === 0 ? (
        <GlassCard className="!p-12 text-center" hover={false}>
          <BookOpen className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">You haven't enrolled in any course yet.</p>
          <Link to="/courses" className="mt-4 inline-block">
            <GradientButton>
              Discover courses <ArrowRight className="h-4 w-4" />
            </GradientButton>
          </Link>
        </GlassCard>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {myCourses.map((entry, i) => {
            const c = entry.course;
            const pct = entry.progress?.percentage || 0;
            return (
              <motion.div key={entry.purchaseId} initial="hidden" animate="show" custom={i} variants={fadeUp}>
                <Link to={`/learn/${c.slug}`}>
                  <GlassCard className="!p-0 overflow-hidden h-full">
                    <div className="relative aspect-video overflow-hidden">
                      <img
                        src={resolveImageUrl(c.thumbnail || c.thumbnailUrl, DEFAULT_THUMB)}
                        onError={(e) => fallbackImage(e, DEFAULT_THUMB)}
                        alt={c.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-900/95 to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-primary transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-600 dark:text-slate-300">
                          {pct}% complete
                        </p>
                      </div>
                    </div>
                    <div className="p-5">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white line-clamp-2">{c.title}</h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">by {c.instructor}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-3">
                        <span className="flex items-center gap-1 text-[10px] text-slate-500">
                          <Clock className="h-3 w-3" /> Enrolled {new Date(entry.purchasedAt).toLocaleDateString()}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 dark:text-orange-400">
                          <Play className="h-3 w-3" /> Continue
                        </span>
                      </div>
                    </div>
                  </GlassCard>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
