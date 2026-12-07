import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Wallet } from 'lucide-react';
import api from '../services/api';
import { useDispatch } from 'react-redux';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';

const money = (value = 0) => `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function AdminTeacherPayouts() {
  const dispatch = useDispatch();
  const [data, setData] = useState({ payouts: [], teachers: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [forms, setForms] = useState({});

  const load = async () => {
    try {
      const res = await api.get('/admin/teacher-payouts');
      if (res.data.success) setData(res.data.data);
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Failed to load payouts', type: 'error' }));
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const updateForm = (teacherId, key, value) => {
    setForms((prev) => ({ ...prev, [teacherId]: { ...(prev[teacherId] || {}), [key]: value } }));
  };

  const markPaid = async (teacher) => {
    const form = forms[teacher.teacher._id] || {};
    const amount = Number(form.amount);
    if (!amount || amount <= 0 || amount > teacher.ledger.availableAmount) {
      dispatch(addToast({ message: 'Enter a valid amount within the available balance', type: 'error' }));
      return;
    }
    setSaving(teacher.teacher._id);
    try {
      await api.post(`/admin/teacher-payouts/${teacher.teacher._id}`, {
        amount,
        paymentMethod: form.paymentMethod || 'bank_transfer',
        reference: form.reference || '',
        note: form.note || ''
      });
      dispatch(addToast({ message: `Payout recorded for ${teacher.teacher.name}`, type: 'success' }));
      setForms((prev) => ({ ...prev, [teacher.teacher._id]: {} }));
      await load();
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Payout failed', type: 'error' }));
    } finally { setSaving(''); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold"><span className="text-orange-600 dark:text-orange-400">Teacher payouts</span></h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Record manual teacher payments and keep a complete audit trail.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {loading ? <GlassCard className="!p-8"><Loader2 className="mx-auto h-7 w-7 animate-spin text-orange-500" /></GlassCard> : null}
        {!loading && data.teachers.length === 0 ? <GlassCard className="!p-8 text-sm text-slate-500">No approved teachers found.</GlassCard> : null}
        {!loading && data.teachers.map((item) => {
          const id = item.teacher._id;
          const form = forms[id] || {};
          return (
            <GlassCard key={id} className="!p-5" hover={false}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{item.teacher.name}</h2>
                  <p className="text-xs text-slate-500">{item.teacher.email}</p>
                </div>
                <Wallet className="h-5 w-5 text-orange-400" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Metric label="Gross" value={money(item.ledger.grossAmount)} />
                <Metric label={`Commission (${item.ledger.commissionPercent}%)`} value={money(item.ledger.commissionAmount)} />
                <Metric label="Paid" value={money(item.ledger.paidAmount)} />
                <Metric label="Available" value={money(item.ledger.availableAmount)} accent />
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <input type="number" min="0.01" max={item.ledger.availableAmount} step="0.01" value={form.amount || ''} onChange={(e) => updateForm(id, 'amount', e.target.value)} placeholder="Amount" className="rounded-lg border border-slate-200 bg-background px-3 py-2 text-sm dark:border-white/10" />
                <select value={form.paymentMethod || 'bank_transfer'} onChange={(e) => updateForm(id, 'paymentMethod', e.target.value)} className="rounded-lg border border-slate-200 bg-background px-3 py-2 text-sm dark:border-white/10">
                  <option value="bank_transfer">Bank transfer</option><option value="upi">UPI</option><option value="cash">Cash</option><option value="other">Other</option>
                </select>
                <input value={form.reference || ''} onChange={(e) => updateForm(id, 'reference', e.target.value)} placeholder="Transaction/reference ID" className="rounded-lg border border-slate-200 bg-background px-3 py-2 text-sm dark:border-white/10 sm:col-span-2" />
                <input value={form.note || ''} onChange={(e) => updateForm(id, 'note', e.target.value)} placeholder="Note (optional)" className="rounded-lg border border-slate-200 bg-background px-3 py-2 text-sm dark:border-white/10 sm:col-span-2" />
              </div>
              <button onClick={() => markPaid(item)} disabled={saving === id || item.ledger.availableAmount <= 0} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-primary px-4 py-2 text-sm font-bold text-slate-950 disabled:opacity-50">
                {saving === id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Mark as paid
              </button>
            </GlassCard>
          );
        })}
      </div>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        <div className="border-b border-slate-100 p-5 dark:border-white/5"><h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Payout history</h2></div>
        {data.payouts.length === 0 ? <p className="p-6 text-sm text-slate-500">No payouts recorded yet.</p> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="text-left text-[10px] uppercase tracking-[0.15em] text-slate-500"><tr><th className="px-5 py-3">Teacher</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Reference</th><th className="px-5 py-3">Date</th></tr></thead><tbody className="divide-y divide-white/5">{data.payouts.map((p) => <tr key={p._id}><td className="px-5 py-3 font-semibold text-slate-900 dark:text-white">{p.teacher?.name || '—'}</td><td className="px-5 py-3 font-bold text-emerald-400">{money(p.amount)}</td><td className="px-5 py-3 capitalize">{p.paymentMethod.replace('_', ' ')}</td><td className="px-5 py-3 text-xs text-slate-500">{p.reference || '—'}</td><td className="px-5 py-3 text-xs text-slate-500">{new Date(p.paidAt || p.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>}
      </GlassCard>
    </div>
  );
}

function Metric({ label, value, accent = false }) {
  return <div className="rounded-lg border border-slate-200 p-2 dark:border-white/10"><p className="truncate text-[9px] uppercase tracking-wide text-slate-500">{label}</p><p className={`mt-1 font-bold ${accent ? 'text-emerald-400' : 'text-slate-900 dark:text-white'}`}>{value}</p></div>;
}
