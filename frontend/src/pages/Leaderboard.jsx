import React, { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { createSocket } from '../services/socket';
import api from '../services/api';
import { Medal, Star, Loader2, Crown } from 'lucide-react';
import GlassCard from '../components/ui/GlassCard';
import { EXAM_CATEGORIES } from '../constants/categories';

export default function Leaderboard() {
  const { user } = useSelector((s) => s.auth);
  const currentUserId = user?._id || user?.id;

  const [examCategory, setExamCategory] = useState('other-competitive');
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setRankings([]);

    api.get('/tests/leaderboard', { params: { category: examCategory } })
      .then((res) => {
        if (cancelled) return;
        setRankings(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.message || 'Failed to load leaderboard');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    socketRef.current = createSocket();
    socketRef.current.emit('join_leaderboard', { examCategory });
    socketRef.current.on('leaderboard_update', ({ examCategory: updatedCategory }) => {
      if (cancelled || updatedCategory !== examCategory) return;
      api.get('/tests/leaderboard', { params: { category: examCategory } })
        .then((res) => {
          if (cancelled) return;
          setRankings(Array.isArray(res.data?.data) ? res.data.data : []);
        })
        .catch(() => {});
    });

    return () => {
      cancelled = true;
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [examCategory]);

  const top3 = rankings.slice(0, 3);
  const rest = rankings.slice(3);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">
          <span className="text-orange-600 dark:text-orange-400">Topper</span> rankings
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Real-time leaderboard across active students.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {EXAM_CATEGORIES.map((cat) => (
          <button
            key={cat.slug}
            onClick={() => setExamCategory(cat.slug)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              examCategory === cat.slug
                ? 'bg-gradient-primary text-slate-950 shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {top3.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          {top3.map((u, i) => {
            const styles = [
              { gradient: 'from-orange-400 to-orange-500', icon: Crown, label: '1st' },
              { gradient: 'from-slate-300 to-slate-500', icon: Medal, label: '2nd' },
              { gradient: 'from-orange-600 to-orange-800', icon: Medal, label: '3rd' }
            ][i];
            const Icon = styles.icon;
            const isYou = currentUserId && u.userId === currentUserId;
            return (
              <motion.div
                key={u.userId || i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <GlassCard className={`!p-5 ${i === 0 ? 'sm:-translate-y-2' : ''}`}>
                  <div className="flex items-center justify-between">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${styles.gradient} shadow-sm`}>
                      <Icon className="h-6 w-6 text-slate-900 dark:text-white" />
                    </div>
                    <span className="font-display text-xl font-bold text-slate-900 dark:text-white">{u.score.toFixed(2)}</span>
                  </div>
                  <p className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                    {u.name}{isYou ? ' (You)' : ''}
                  </p>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500">{styles.label} place</p>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      )}

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        <div className="grid grid-cols-12 border-b border-slate-100 dark:border-white/5 bg-white/[0.02] px-6 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
          <div className="col-span-2">Rank</div>
          <div className="col-span-7">Candidate</div>
          <div className="col-span-3 text-right">Score</div>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" />
          </div>
        ) : error ? (
          <div className="py-12 text-center text-sm text-rose-400">{error}</div>
        ) : rankings.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No attempts in this category yet. Be the first to top the chart!
          </div>
        ) : rest.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">No more rankings yet.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {rest.map((u, i) => {
              const isYou = currentUserId && u.userId === currentUserId;
              return (
                <motion.div
                  key={u.userId || i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`grid grid-cols-12 items-center px-6 py-3 text-sm transition ${
                    isYou ? 'bg-orange-50 dark:bg-orange-400/10' : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="col-span-2 font-mono text-base font-bold text-slate-500 dark:text-slate-400">#{u.rank}</div>
                  <div className="col-span-7">
                    <span className={`font-semibold ${isYou ? 'text-orange-700 dark:text-orange-400' : 'text-slate-900 dark:text-white'}`}>
                      {u.name}{isYou ? ' (You)' : ''}
                    </span>
                  </div>
                  <div className="col-span-3 text-right font-mono font-bold text-slate-900 dark:text-white">{u.score.toFixed(2)}</div>
                </motion.div>
              );
            })}
          </div>
        )}
      </GlassCard>

      <GlassCard className="!p-5">
        <div className="flex items-start gap-3">
          <Star className="h-5 w-5 shrink-0 text-orange-400" />
          <div>
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">Rank calculation</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sorted by highest score. On ties, faster attempt time wins.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
