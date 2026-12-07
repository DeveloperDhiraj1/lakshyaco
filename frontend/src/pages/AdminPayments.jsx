import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Loader2, ChevronLeft, ChevronRight, Receipt, TrendingUp } from 'lucide-react';
import { adminFetchPayments } from '../store/slices/purchaseSlice';
import GlassCard from '../components/ui/GlassCard';

export default function AdminPayments() {
  const dispatch = useDispatch();
  const { admin } = useSelector((s) => s.purchases);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    dispatch(adminFetchPayments({ page, status: statusFilter }));
  }, [dispatch, page, statusFilter]);

  const totalRevenue = (admin.paymentsSummary || [])
    .filter((s) => s._id === 'captured')
    .reduce((acc, s) => acc + s.revenue, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">
          <span className="text-orange-600 dark:text-orange-400">Course payments</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">All Razorpay transactions for course purchases.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="!p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Captured revenue</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">₹{totalRevenue.toLocaleString('en-IN')}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600">
              <TrendingUp className="h-5 w-5 text-slate-900 dark:text-white" />
            </div>
          </div>
        </GlassCard>
        {(admin.paymentsSummary || []).slice(0, 2).map((s) => (
          <GlassCard key={s._id} className="!p-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">{s._id}</p>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">{s.count}</p>
            <p className="text-xs text-slate-500">₹{s.revenue.toLocaleString('en-IN')}</p>
          </GlassCard>
        ))}
      </div>

      <GlassCard className="!p-4" hover={false}>
        <div className="flex flex-wrap gap-2">
          {['', 'captured', 'created', 'failed', 'refunded'].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === s
                  ? 'bg-gradient-primary text-slate-950 shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06]'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        {admin.paymentsLoading ? (
          <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" /></div>
        ) : admin.payments.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <Receipt className="mx-auto mb-3 h-8 w-8 text-slate-400" />
            No payments yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10px] uppercase tracking-[0.2em] text-slate-500 dark:border-white/5 dark:bg-white/[0.02]">
                <tr>
                  <th className="px-6 py-3 text-left">User</th>
                  <th className="px-6 py-3 text-left">Course</th>
                  <th className="px-6 py-3 text-left">Order ID</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3 text-left">Status</th>
                  <th className="px-6 py-3 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {admin.payments.map((p) => (
                  <tr key={p._id} className="text-slate-600 transition hover:bg-orange-50/50 dark:text-slate-300 dark:hover:bg-white/[0.03]">
                    <td className="px-6 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{p.user?.name || '—'}</p>
                      <p className="text-xs text-slate-500">{p.user?.email}</p>
                    </td>
                    <td className="px-6 py-3 text-xs">{p.course?.title || '—'}</td>
                    <td className="px-6 py-3 font-mono text-[10px] text-slate-500 dark:text-slate-400">{p.orderId}</td>
                    <td className="px-6 py-3 text-right font-bold text-slate-900 dark:text-white">₹{p.amount.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] ${
                        p.status === 'captured' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : p.status === 'failed' ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        : p.status === 'refunded' ? 'bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300'
                      }`}>{p.status}</span>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-500 dark:text-slate-400">{new Date(p.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {admin.paymentsTotalPages > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-slate-100 dark:border-white/5 py-3">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 disabled:opacity-40">
              <ChevronLeft className="h-3 w-3" /> Prev
            </button>
            <span className="rounded-full bg-orange-100 px-4 py-1.5 text-xs font-bold text-orange-800 dark:bg-orange-400/15 dark:text-orange-200">{admin.paymentsPage} / {admin.paymentsTotalPages}</span>
            <button onClick={() => setPage((p) => Math.min(admin.paymentsTotalPages, p + 1))} disabled={page >= admin.paymentsTotalPages}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 disabled:opacity-40">
              Next <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
