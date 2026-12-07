import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Video, Loader2, Calendar, Clock, Users, Lock, ArrowRight, Sparkles,
  LayoutDashboard, Play, Radio, ChevronLeft, ChevronRight, BookOpen
} from 'lucide-react';
import { fetchLiveClasses, joinLiveClass } from '../store/slices/liveClassSlice';
import { addToast } from '../store/slices/uiSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import logo from '../assets/logo.png';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }
  })
};

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=800&q=80';
const resolveThumbnail = (value) => {
  const source = String(value || '').trim();
  if (!source) return DEFAULT_THUMB;
  const driveId = source.match(/drive\.google\.com\/file\/d\/([^/]+)/i)?.[1]
    || source.match(/[?&]id=([^&]+)/i)?.[1];
  return driveId ? `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200` : source;
};

function useCountdown(targetDate) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, new Date(targetDate).getTime() - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    diff
  };
}

const isLiveNow = (cls) => {
  const now = Date.now();
  return new Date(cls.startTime).getTime() <= now && now <= new Date(cls.endTime).getTime();
};

export default function LiveClasses() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { list, loading, page, totalPages } = useSelector((s) => s.liveClasses);
  const { token } = useSelector((s) => s.auth);
  const [params, setParams] = useSearchParams();

  const currentFilter = params.get('filter') || 'upcoming';
  const currentPage = parseInt(params.get('page') || '1', 10);

  useEffect(() => {
    dispatch(fetchLiveClasses({ filter: currentFilter, page: currentPage }));
  }, [dispatch, currentFilter, currentPage]);


  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const handleJoin = async (cls) => {
    if (!token) {
      dispatch(addToast({ message: 'Please log in to join live classes', type: 'info' }));
      navigate('/login');
      return;
    }
    const action = await dispatch(joinLiveClass(cls._id));
    if (action.type.endsWith('/fulfilled')) {
      const link = action.payload.meetingLink;
      if (link) {
        window.open(link, '_blank', 'noopener,noreferrer');
        dispatch(addToast({ message: 'Opening meeting room...', type: 'success' }));
      }
    } else {
      const msg = action.payload || 'Cannot join class';
      dispatch(addToast({ message: msg, type: 'error' }));
      if (msg.toLowerCase().includes('purchase') && cls.course?.slug) {
        navigate(`/courses/${cls.course.slug}`);
      }
    }
  };

  return (
    <div className="relative min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-white">
      <Seo
        title="Live classes — daily sessions with top mentors"
        description="Join live online classes for placements, PSU recruitment and GATE. Attend doubt-clearing sessions with mentors, plus replays and topic notes."
      />
      <div className="relative z-10">
        <header className="sticky top-0 z-30 border-b border-slate-100 dark:border-white/5 bg-white/70 dark:bg-ink-900/70 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 md:px-8">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <img src={logo} alt="LakshyaCo" className="h-8 w-8 rounded-full" />
              <span className="hidden font-display text-sm font-bold sm:inline">LakshyaCo</span>
            </Link>
            <nav className="flex items-center gap-2 text-xs sm:gap-3 sm:text-sm">
              <Link to="/courses" className="text-slate-600 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-400">Courses</Link>
              <Link to="/live-classes" className="font-medium text-orange-700 dark:text-orange-400">Live</Link>
              <Link to="/blogs" className="hidden text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white sm:inline">Blogs</Link>
              {token ? (
              <Link to="/dashboard" className="inline-flex items-center gap-1 rounded-full bg-gradient-primary px-3 py-1.5 text-[11px] font-semibold text-slate-950 shadow-sm sm:px-4 sm:text-xs">
                  <LayoutDashboard className="h-3 w-3" />
                  <span className="hidden sm:inline">Dashboard</span>
                </Link>
              ) : (
                <Link to="/login" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">Login</Link>
              )}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-3 py-6 sm:px-4 md:px-8 md:py-10">
          <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-1 backdrop-blur-md">
              <Radio className="h-3 w-3 text-rose-400" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-700 dark:text-slate-200">Live mentorship · Daily</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
              Learn live with <span className="text-orange-600 dark:text-orange-400">top mentors</span>
            </h1>
            <p className="mx-auto mt-3 max-w-2xl px-2 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:leading-7">
              Interactive sessions, Q&A, doubt-clearing — straight from instructors who've cracked the exam.
            </p>
          </motion.div>

          <div className="mb-8 flex flex-wrap justify-center gap-2">
            {[
              { val: 'upcoming', label: 'Upcoming' },
              { val: 'live', label: 'Live now' },
              { val: 'past', label: 'Past' }
            ].map((f) => (
              <button
                key={f.val}
                onClick={() => updateParam('filter', f.val)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  currentFilter === f.val
                    ? 'bg-gradient-primary text-slate-950 shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
            </div>
          ) : list.length === 0 ? (
            <GlassCard className="!p-12 text-center" hover={false}>
              <Video className="mx-auto h-10 w-10 text-slate-600" />
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No {currentFilter} classes right now. Check back soon.</p>
            </GlassCard>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {list.map((cls, i) => (
                <motion.div key={cls._id} initial="hidden" animate="show" custom={i} variants={fadeUp}>
                  <LiveClassCard cls={cls} onJoin={() => handleJoin(cls)} />
                </motion.div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                onClick={() => updateParam('page', String(Math.max(1, page - 1)))}
                disabled={page <= 1}
                className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>
              <span className="rounded-full bg-orange-50 px-4 py-1.5 text-xs font-bold text-orange-800 dark:bg-orange-400/10 dark:text-orange-300">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => updateParam('page', String(Math.min(totalPages, page + 1)))}
                disabled={page >= totalPages}
                className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40"
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </main>
        <LakshyaCoFooter />
      </div>
    </div>
  );
}

function LiveClassCard({ cls, onJoin }) {
  const live = isLiveNow(cls);
  const isPast = new Date(cls.endTime).getTime() < Date.now();
  const cd = useCountdown(cls.startTime);

  const isFreeOrUnlocked = cls.isFree || !cls.course || (cls.course && cls.course.price === 0);

  return (
    <GlassCard className="!p-0 overflow-hidden h-full" hover>
      <div className="relative aspect-video overflow-hidden">
        <img
          src={resolveThumbnail(cls.thumbnail || cls.thumbnailUrl)}
          onError={(e) => { if (e.currentTarget.src !== DEFAULT_THUMB) e.currentTarget.src = DEFAULT_THUMB; }}
          alt={cls.title}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/15 via-transparent to-transparent" />
        {live && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-900 dark:text-white shadow-lg">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            Live Now
          </span>
        )}
        {!live && !isPast && (
          <span className="absolute left-3 top-3 rounded-full bg-white/80 dark:bg-ink-900/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-neon-cyan backdrop-blur-md">
            Upcoming
          </span>
        )}
        {isPast && (
          <span className="absolute left-3 top-3 rounded-full bg-white/[0.08] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-600 dark:text-slate-300 backdrop-blur-md">
            Completed
          </span>
        )}
        {!isFreeOrUnlocked && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-orange-300 backdrop-blur-md">
            <Lock className="h-3 w-3" /> Paid
          </span>
        )}
      </div>
      <div className="p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-700 dark:text-orange-400">{cls.category}</p>
        <h3 className="mt-1 font-display text-base font-bold leading-snug text-slate-900 dark:text-white line-clamp-2">{cls.title}</h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">with {cls.instructor}</p>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 dark:border-white/5 bg-white/[0.02] p-3 text-center text-[10px]">
          <div>
            <Calendar className="mx-auto h-3.5 w-3.5 text-slate-500" />
            <p className="mt-1 text-slate-500">Date</p>
            <p className="font-bold text-slate-900 dark:text-white">{new Date(cls.startTime).toLocaleDateString()}</p>
          </div>
          <div>
            <Clock className="mx-auto h-3.5 w-3.5 text-slate-500" />
            <p className="mt-1 text-slate-500">Time</p>
            <p className="font-bold text-slate-900 dark:text-white">{new Date(cls.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          </div>
        </div>

        {!live && !isPast && cd.diff > 0 && (
          <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
            <CountdownChip n={cd.days} label="d" />
            <CountdownChip n={cd.hours} label="h" />
            <CountdownChip n={cd.minutes} label="m" />
            <CountdownChip n={cd.seconds} label="s" />
          </div>
        )}

        <div className="mt-5">
          {isPast ? (
            cls.recordingUrl ? (
              <a href={cls.recordingUrl} target="_blank" rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/10">
                <Play className="h-3.5 w-3.5" /> Watch recording
              </a>
            ) : (
              <button disabled className="flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-500">
                Class ended
              </button>
            )
          ) : isFreeOrUnlocked ? (
            <GradientButton onClick={onJoin} className="!w-full">
              {live ? <><Radio className="h-3.5 w-3.5" /> Join now</> : <>Join class <ArrowRight className="h-3.5 w-3.5" /></>}
            </GradientButton>
          ) : cls.course?.slug ? (
            <Link to={`/courses/${cls.course.slug}`} className="block">
              <GradientButton variant="ghost" className="!w-full">
                <BookOpen className="h-3.5 w-3.5" /> Buy course to join
              </GradientButton>
            </Link>
          ) : (
            <button onClick={onJoin} className="flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/[0.08]">
              Try join
            </button>
          )}
        </div>
      </div>
    </GlassCard>
  );
}

function CountdownChip({ n, label }) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.03] py-1">
      <p className="font-display text-base font-bold text-slate-900 dark:text-white">{String(n).padStart(2, '0')}</p>
      <p className="text-[9px] uppercase tracking-[0.15em] text-slate-500">{label}</p>
    </div>
  );
}
