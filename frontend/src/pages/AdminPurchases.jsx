import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Loader2, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';
import { adminFetchPurchases, adminUpdatePurchase } from '../store/slices/purchaseSlice';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';

const STATUS_OPTS = ['pending', 'active', 'expired', 'refunded', 'failed'];

export default function AdminPurchases() {
  const dispatch = useDispatch();
  const { admin } = useSelector((s) => s.purchases);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    dispatch(adminFetchPurchases({ page, status: statusFilter }));
  }, [dispatch, page, statusFilter]);

  const handleStatus = async (id, status) => {
    const action = await dispatch(adminUpdatePurchase({ id, status }));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Purchase status updated', type: 'success' }));
    } else {
      dispatch(addToast({ message: action.payload || 'Update failed', type: 'error' }));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">
          <span className="text-orange-600 dark:text-orange-400">Course purchases</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Every enrollment record — grant, refund or expire access.</p>
      </div>

      <GlassCard className="!p-4" hover={false}>
        <div className="flex flex-wrap gap-2">
          {['', ...STATUS_OPTS].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === s
                  ? 'bg-gradient-primary text-slate-950 shadow-sm'
                  : 'border border-slate-200 dark:border-white/10 bg-white/[0.03] text-slate-600 dark:text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        {admin.purchasesLoading ? (
          <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" /></div>
        ) : admin.purchases.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <GraduationCap className="mx-auto mb-3 h-8 w-8 text-slate-600" />
            No purchases yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-slate-100 dark:border-white/5 bg-white/[0.02] text-[10px] uppercase tracking-[0.2em] text-slate-500">
                <tr>
                  <th className="px-6 py-3 text-left">User</th>
                  <th className="px-6 py-3 text-left">Course</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3 text-left">Progress</th>
                  <th className="px-6 py-3 text-left">Status</th>
                  <th className="px-6 py-3 text-left">Purchased</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {admin.purchases.map((p) => (
                  <tr key={p._id} className="text-slate-600 dark:text-slate-300 transition hover:bg-white/[0.03]">
                    <td className="px-6 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{p.user?.name || '—'}</p>
                      <p className="text-xs text-slate-500">{p.user?.email}</p>
                    </td>
                    <td className="px-6 py-3 text-xs">{p.course?.title || '—'}</td>
                    <td className="px-6 py-3 text-right font-bold text-slate-900 dark:text-white">
                      {p.amountPaid === 0 ? 'Free' : `₹${p.amountPaid.toLocaleString('en-IN')}`}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{p.progress?.percentage || 0}%</span>
                        <span className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                          <span className="block h-full rounded-full bg-gradient-primary" style={{ width: `${p.progress?.percentage || 0}%` }} />
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <select
                        value={p.status}
                        onChange={(e) => handleStatus(p._id, e.target.value)}
                        className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-900 dark:text-white outline-none"
                      >
                        {STATUS_OPTS.map((s) => (
                          <option key={s} value={s} className="bg-white dark:bg-ink-900">{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-500 dark:text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {admin.purchasesTotalPages > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-slate-100 dark:border-white/5 py-3">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="flex items-center gap-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40">
              <ChevronLeft className="h-3 w-3" /> Prev
            </button>
            <span className="rounded-full bg-white/[0.05] px-4 py-1.5 text-xs font-bold text-slate-900 dark:text-white">{admin.purchasesPage} / {admin.purchasesTotalPages}</span>
            <button onClick={() => setPage((p) => Math.min(admin.purchasesTotalPages, p + 1))} disabled={page >= admin.purchasesTotalPages}
              className="flex items-center gap-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40">
              Next <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
