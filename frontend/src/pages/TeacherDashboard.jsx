import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  BookOpen, Users, FileText, BarChart3, Clock, DollarSign,
  TrendingUp, ArrowRight, Settings, LogOut, Upload, ClipboardList
} from 'lucide-react';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05 }
  })
};

export default function TeacherDashboard() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [stats, setStats] = useState(null);
  const [payoutData, setPayoutData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [statsResult, payoutResult] = await Promise.allSettled([
          api.get('/teacher/dashboard-stats'),
          api.get('/teacher/payouts')
        ]);
        if (statsResult.status === 'fulfilled' && statsResult.value.data.success) {
          setStats(statsResult.value.data.data);
        }
        if (payoutResult.status === 'fulfilled' && payoutResult.value.data.success) {
          setPayoutData(payoutResult.value.data.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const isApproved = user?.role === 'teacher' && user?.teacherApplication?.status === 'approved';

  if (!isApproved) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <GlassCard className="!p-8 text-center" hover={false}>
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-orange-500/15">
            <Clock className="h-8 w-8 text-orange-400" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">Awaiting Admin Approval</h2>
          <p className="mt-2 text-slate-500 dark:text-slate-400">Your teacher application is under review. An admin will verify and approve your account shortly.</p>
          <Link
            to="/dashboard"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-primary px-5 py-2 text-sm font-semibold text-slate-950 shadow-sm"
          >
            Back to Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      {/* Header */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-4xl font-bold text-slate-900 dark:text-white">
              Welcome back, <span className="text-orange-600 dark:text-orange-400">{user?.name}</span>
            </h1>
            <p className="mt-2 text-slate-500 dark:text-slate-400">Manage your courses, content, and track student progress</p>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/[0.08]"
          >
            <Settings className="h-4 w-4" /> Settings
          </Link>
        </div>
      </motion.div>

      {/* Stats Grid */}
      {stats && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Active Courses', value: stats.activeCourses, icon: BookOpen, color: 'from-orange-400 to-orange-500' },
            { label: 'Total Students', value: stats.totalStudents, icon: Users, color: 'from-slate-700 to-slate-900' },
            { label: 'Published Blogs', value: stats.publishedBlogs, icon: FileText, color: 'from-emerald-400 to-emerald-600' },
            { label: 'Revenue', value: `₹${stats.totalRevenue}`, icon: DollarSign, color: 'from-orange-400 to-orange-400' }
          ].map((stat, i) => (
            <motion.div key={stat.label} custom={i} variants={fadeUp} initial="hidden" animate="show">
              <GlassCard className="!p-6" hover={false}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">{stat.label}</p>
                    <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                  </div>
                  <div className={`rounded-lg bg-gradient-to-br ${stat.color} p-3`}>
                    <stat.icon className="h-6 w-6 text-slate-900 dark:text-white" />
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}

      {payoutData && (
        <GlassCard className="!p-6" hover={false}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Payout overview</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Platform commission: {payoutData.commissionPercent}%</p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">Manual settlement</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <PayoutMetric label="Teacher earnings" value={payoutData.teacherEarnings} />
            <PayoutMetric label="Commission deducted" value={payoutData.commissionAmount} />
            <PayoutMetric label="Already paid" value={payoutData.paidAmount} />
            <PayoutMetric label="Available for payout" value={payoutData.availableAmount} accent />
          </div>
          {payoutData.payouts?.length > 0 && (
            <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
              <table className="min-w-full text-left text-xs">
                <thead className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-500 dark:border-white/5"><tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Method</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Status</th></tr></thead>
                <tbody className="divide-y divide-white/5">{payoutData.payouts.map((payout) => <tr key={payout._id}><td className="px-4 py-3 text-slate-500">{new Date(payout.paidAt || payout.createdAt).toLocaleDateString()}</td><td className="px-4 py-3 font-bold text-emerald-400">₹{Number(payout.amount).toLocaleString('en-IN')}</td><td className="px-4 py-3 capitalize">{payout.paymentMethod.replace('_', ' ')}</td><td className="px-4 py-3 text-slate-500">{payout.reference || '—'}</td><td className="px-4 py-3 font-semibold capitalize text-emerald-400">{payout.status}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </GlassCard>
      )}

      {/* Quick Actions */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-8">
        <h2 className="mb-4 font-display text-2xl font-bold text-slate-900 dark:text-white">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Add Course', icon: BookOpen, href: '/teacher/courses/create', iconClass: 'text-orange-600', bgClass: 'bg-orange-500/15' },
            { label: 'Create Mock Test', icon: ClipboardList, href: '/teacher/mock-tests', iconClass: 'text-violet-600 dark:text-violet-300', bgClass: 'bg-violet-500/15' },
            { label: 'Manage Blogs', icon: FileText, href: '/teacher/blogs', iconClass: 'text-slate-700 dark:text-slate-200', bgClass: 'bg-slate-500/10' },
            { label: 'Upload Resource', icon: Upload, href: '/teacher/library', iconClass: 'text-emerald-600', bgClass: 'bg-emerald-500/15' },
            { label: 'My Courses', icon: Users, href: '/teacher/courses', iconClass: 'text-orange-600', bgClass: 'bg-orange-500/15' }
          ].map((action, i) => {
            const Icon = action.icon;
            return (
              <Link key={action.label} to={action.href}>
                <GlassCard className="!p-6" hover>
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-3 ${action.bgClass}`}>
                      <Icon className={`h-5 w-5 ${action.iconClass}`} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{action.label}</p>
                      <ArrowRight className="mt-1 h-3 w-3 text-slate-500" />
                    </div>
                  </div>
                </GlassCard>
              </Link>
            );
          })}
        </div>
      </motion.div>

      {/* Recent Courses */}
      {stats?.recentCourses?.length > 0 && (
        <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Your Courses</h2>
            <Link to="/teacher/courses" className="text-xs font-semibold text-orange-700 hover:text-orange-600 dark:text-orange-400">
              View all →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.recentCourses.map((course) => (
              <Link key={course._id} to={`/teacher/courses/${course._id}/edit`}>
                <GlassCard className="!p-0 overflow-hidden" hover>
                  <div className="aspect-video w-full overflow-hidden bg-gradient-to-br from-neon-blue/15 to-neon-purple/15">
                    <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 font-display font-bold text-slate-900 dark:text-white">{course.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{course.enrolledCount} students</p>
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function PayoutMetric({ label, value, accent = false }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white/[0.03] p-4 dark:border-white/10">
      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">{label}</p>
      <p className={`mt-2 font-display text-xl font-bold ${accent ? 'text-emerald-400' : 'text-slate-900 dark:text-white'}`}>₹{Number(value || 0).toLocaleString('en-IN')}</p>
    </div>
  );
}
