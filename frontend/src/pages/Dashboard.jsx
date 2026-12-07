import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  BookOpen, Trophy, Compass, Sparkles, AlertTriangle, ArrowRight,
  TrendingUp, Target, CalendarDays, CheckCircle2, GraduationCap, Code2
} from 'lucide-react';
import GlassCard from '../components/ui/GlassCard';
import AnimatedCounter from '../components/ui/AnimatedCounter';
import WeeklyProgressCard from '../components/dashboard/WeeklyProgressCard';

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }
  })
};

const accuracyTone = (accuracy) => {
  if (accuracy >= 75) return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  if (accuracy >= 50) return 'border-orange-200 bg-orange-50 text-orange-700';
  return 'border-rose-200 bg-rose-50 text-rose-700';
};

const formatDate = (value) => {
  if (!value) return 'Recent';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Recent'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading your dashboard" className="mx-auto w-full max-w-7xl space-y-6 rounded-3xl bg-slate-50 p-2 pb-8 sm:p-3">
      <span className="sr-only">Loading your dashboard…</span>
      <div className="skeleton-shimmer h-48 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => <div key={item} className="skeleton-shimmer h-28 rounded-2xl" />)}
      </div>
      <div className="skeleton-shimmer h-40 rounded-2xl" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="skeleton-shimmer h-80 rounded-2xl" />
        <div className="skeleton-shimmer h-80 rounded-2xl" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [profile, setProfile] = useState(null);
  const [rankInfo, setRankInfo] = useState(null);
  const [scholarshipRegistration, setScholarshipRegistration] = useState(null);
  const [scholarshipResult, setScholarshipResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [profileRes, rankRes, scholarshipRes] = await Promise.all([
          api.get('/auth/me'),
          api.get('/tests/my-rank').catch(() => ({ data: { data: null } })),
          api.get('/scholarships/me').catch(() => ({ data: { data: null } }))
        ]);
        if (!active) return;
        if (profileRes.data.success) setProfile(profileRes.data.data);
        setRankInfo(rankRes.data?.data || null);
        const registration = scholarshipRes.data?.data || null;
        setScholarshipRegistration(registration);
        if (registration?.scholarship?.examEnabled) {
          const resultRes = await api.get('/scholarship-exams/' + registration.scholarship._id + '/result')
            .catch(() => ({ data: { data: null } }));
          if (active) setScholarshipResult(resultRes.data?.data || null);
        }
      } catch (err) {
        if (active) dispatch(addToast({ message: 'Failed to sync dashboard profile', type: 'error' }));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [dispatch]);

  if (loading) return <DashboardLoading />;

  const accuracyData = profile?.scores?.map((item, idx) => {
    const date = item.date ? new Date(item.date) : null;
    return {
      name: date && !Number.isNaN(date.getTime())
        ? date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        : 'Test ' + (idx + 1),
      accuracy: Number(item.accuracy) || 0,
      score: item.score || 0
    };
  }) || [];
  const weakTopics = profile?.weakTopics?.slice(0, 5) || [];
  const recentScores = profile?.scores?.slice(-4).reverse() || [];
  const firstName = profile?.name?.trim().split(/\s+/)[0] || 'there';
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const stats = [
    {
      label: 'Mock tests',
      value: profile?.testsAttempted || 0,
      sublabel: 'Total completed',
      icon: BookOpen,
      iconStyle: 'bg-orange-100 text-orange-800'
    },
    {
      label: 'Average accuracy',
      value: profile?.accuracy || 0,
      suffix: '%',
      sublabel: 'Across your attempts',
      icon: Target,
      iconStyle: 'bg-emerald-100 text-emerald-800'
    },
    {
      label: 'Best leaderboard rank',
      value: rankInfo?.best ? '#' + rankInfo.best.rank : '—',
      sublabel: rankInfo?.best
        ? rankInfo.best.category + ' · of ' + rankInfo.best.totalCandidates
        : 'Take a mock to get ranked',
      icon: Trophy,
      iconStyle: 'bg-orange-100 text-orange-800',
      isText: true
    },
    {
      label: 'Current plan',
      value: profile?.subscriptionPlan?.planType === 'premium' ? 'Pro' : 'Free',
      sublabel: 'Membership',
      icon: Compass,
      iconStyle: 'bg-slate-100 text-slate-700',
      isText: true
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 rounded-3xl bg-slate-50 p-2 pb-8 sm:space-y-8 sm:p-3">
      <motion.section
        initial="hidden"
        animate="show"
        variants={fadeUp}
        className="relative isolate overflow-hidden rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-orange-50 p-5 shadow-sm sm:p-8"
      >
        <div className="pointer-events-none absolute -right-12 -top-16 -z-10 h-52 w-52 rounded-full bg-orange-200/50 blur-3xl" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-3 py-1 text-xs font-semibold text-orange-800">
              <Sparkles className="h-3.5 w-3.5" /> Your learning hub
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl lg:text-4xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              You have completed <strong className="font-semibold text-slate-900">{profile?.testsAttempted || 0} mock tests</strong>. Review your progress and choose what to work on next.
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-500">
              <CalendarDays className="h-4 w-4 text-orange-700" /> {today}
            </p>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
            <Link to="/mock-tests" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">
              Start a mock <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/my-courses" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white/80 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">
              <GraduationCap className="h-4 w-4" /> My courses
            </Link>
            <Link to="/code-lab" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-5 py-2.5 text-sm font-semibold text-orange-900 transition hover:border-orange-300 hover:bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">
              <Code2 className="h-4 w-4" /> Try CodeLab
            </Link>
          </div>
        </div>
      </motion.section>

      {scholarshipRegistration?.scholarship?.examEnabled && (
        <GlassCard className="!p-5 sm:!p-6" hover={false}>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-orange-800">
                <GraduationCap className="h-4 w-4" /> Scholarship exam
              </p>
              <h2 className="mt-2 font-display text-xl font-bold text-slate-900">{scholarshipRegistration.scholarshipTitle}</h2>
              <p className="mt-1 text-sm text-slate-600">
                Registration confirmed · Payment paid · Participant ID: {scholarshipRegistration.scholarshipId || 'Pending'}
              </p>
            </div>
            <Link to={'/scholarship/exam/' + scholarshipRegistration.scholarship?._id} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-orange-600">
              View exam <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {scholarshipResult && (
            <div className="mt-4 grid gap-3 rounded-xl border border-orange-100 bg-orange-50/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
              <ResultMetric label="Rank" value={'#' + scholarshipResult.rank} />
              <ResultMetric label="Score" value={scholarshipResult.score} />
              <ResultMetric label="Participants" value={scholarshipResult.totalParticipants} />
              <ResultMetric label="Certificate" value={scholarshipResult.certificate?.certificateId || 'Not issued'} />
            </div>
          )}
        </GlassCard>
      )}

      <section aria-label="Your study summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <motion.div key={stat.label} initial="hidden" animate="show" custom={index} variants={fadeUp}>
            <div className="h-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                  <p className="mt-2 truncate font-display text-2xl font-bold text-slate-950 sm:text-3xl">
                    {stat.isText ? stat.value : <AnimatedCounter to={stat.value} suffix={stat.suffix || ''} />}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500">{stat.sublabel}</p>
                </div>
                <div className={'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ' + stat.iconStyle}>
                  <stat.icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </section>

      <WeeklyProgressCard scores={profile?.scores || []} studentName={profile?.name || ''} />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_0.9fr]">
        <motion.div initial="hidden" animate="show" custom={1} variants={fadeUp}>
          <GlassCard className="h-full !p-5 sm:!p-6" hover={false}>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-800"><TrendingUp className="h-4 w-4" /></div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">Accuracy over time</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Track how your mock-test performance changes</p>
                </div>
              </div>
              <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 ring-1 ring-orange-200">
                {accuracyData.length} {accuracyData.length === 1 ? 'test' : 'tests'}
              </span>
            </div>
            {accuracyData.length > 0 ? (
              <div className="h-60 min-w-0 sm:h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={accuracyData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                    <defs>
                      <linearGradient id="accuracyFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} minTickGap={16} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} domain={[0, 100]} width={34} />
                    <Tooltip
                      cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }}
                      contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', color: '#0f172a', boxShadow: '0 8px 24px rgba(15,23,42,.08)' }}
                    />
                    <Area type="monotone" dataKey="accuracy" name="Accuracy" unit="%" stroke="#d97706" strokeWidth={3} activeDot={{ r: 5, fill: '#d97706', stroke: '#fff', strokeWidth: 2 }} fill="url(#accuracyFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState text="Your accuracy trend will appear after your first mock test." />
            )}
          </GlassCard>
        </motion.div>

        <motion.div initial="hidden" animate="show" custom={2} variants={fadeUp}>
          <GlassCard className="h-full !p-5 sm:!p-6" hover={false}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800"><Target className="h-5 w-5" /></div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">Your next best step</h2>
                <p className="mt-0.5 text-xs text-slate-500">A simple way to keep moving forward</p>
              </div>
            </div>
            {weakTopics[0] ? (
              <div className="mt-6 rounded-2xl border border-rose-100 bg-rose-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Focus topic</p>
                <p className="mt-1.5 text-lg font-bold text-slate-900">{weakTopics[0].topic}</p>
                <p className="mt-1 text-sm leading-5 text-slate-600">
                  {weakTopics[0].errorCount} recent errors. Review the concept, then try another mock.
                </p>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Build your baseline</p>
                <p className="mt-1.5 text-sm leading-6 text-slate-700">Take a mock test to discover your strengths and topics to focus on next.</p>
              </div>
            )}
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Link to={weakTopics[0] ? '/notes' : '/mock-tests'} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-orange-600">
                {weakTopics[0] ? 'Review notes' : 'Start a mock'} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/mock-tests" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50">
                Browse tests
              </Link>
            </div>
          </GlassCard>
        </motion.div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_0.9fr]">
        <motion.div initial="hidden" animate="show" custom={3} variants={fadeUp}>
          <GlassCard className="h-full !p-5 sm:!p-6" hover={false}>
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">Recent attempts</h2>
                <p className="mt-0.5 text-xs text-slate-500">A quick look at your latest mock tests</p>
              </div>
              <Link to="/profile" className="shrink-0 text-xs font-semibold text-orange-800 hover:text-orange-900">
                View history <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </Link>
            </div>
            {recentScores.length > 0 ? (
              <div className="space-y-2.5">
                {recentScores.map((score, index) => (
                  <div key={score._id || score.date || index} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-orange-200 hover:bg-orange-50/40 sm:p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-bold ' + accuracyTone(Number(score.accuracy) || 0)}>
                        {Number(score.accuracy) || 0}%
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">Mock test #{recentScores.length - index}</p>
                        <p className="text-xs text-slate-500">{formatDate(score.date)}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-slate-900">{score.score} <span className="text-xs font-medium text-slate-500">/ {score.maxScore}</span></p>
                      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Score</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState text="Your completed tests will show up here." />
            )}
          </GlassCard>
        </motion.div>

        <motion.div initial="hidden" animate="show" custom={4} variants={fadeUp}>
          <GlassCard className="h-full !p-5 sm:!p-6" hover={false}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-800"><CheckCircle2 className="h-5 w-5" /></div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">A simple study plan</h2>
                <p className="mt-0.5 text-xs text-slate-500">Small, consistent steps work best</p>
              </div>
            </div>
            <div className="space-y-3">
              <StudyStep number="1" title="Practice a mock test" description="Build speed and get familiar with the exam pattern." tone="amber" />
              <StudyStep number="2" title="Review your mistakes" description="Revisit weak topics before your next attempt." tone="emerald" />
              <Link to="/notes" className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-900 transition hover:bg-orange-100">
                Open revision notes <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            </div>
          </GlassCard>
        </motion.div>
      </div>

      {weakTopics.length > 0 && (
        <motion.section initial="hidden" animate="show" custom={5} variants={fadeUp}>
          <GlassCard className="!p-5 sm:!p-6" hover={false}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700"><AlertTriangle className="h-4 w-4" /></div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">Topics to strengthen</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Prioritize these in your next revision session</p>
                </div>
              </div>
              <Link to="/notes" className="shrink-0 text-xs font-semibold text-orange-800 hover:text-orange-900">
                Open notes <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {weakTopics.map((topic) => (
                <div key={topic.topic} className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-rose-200 hover:bg-rose-50/70">
                  <p className="truncate text-sm font-semibold text-slate-900" title={topic.topic}>{topic.topic}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-rose-700">
                      {topic.errorCount} {topic.errorCount === 1 ? 'error' : 'errors'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-rose-600" />
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.section>
      )}
    </div>
  );
}

function ResultMetric({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 break-words text-lg font-bold text-slate-900">{value}</p>
    </div>
  );
}

function StudyStep({ number, title, description, tone }) {
  const toneStyle = tone === 'amber'
    ? 'bg-orange-100 text-orange-800'
    : 'bg-emerald-100 text-emerald-800';
  return (
    <div className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
      <span className={'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ' + toneStyle}>{number}</span>
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-2xl bg-slate-50 px-5 py-8 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-orange-800">
        <Sparkles className="h-5 w-5" />
      </div>
      <p className="max-w-xs text-sm leading-6 text-slate-600">{text}</p>
      <Link to="/mock-tests" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-orange-800 transition hover:bg-orange-100">
        Take your first mock <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
