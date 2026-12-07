import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { BellRing, CheckCircle2, Loader2, Mail, Send, Users } from 'lucide-react';
import api from '../services/api';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { addToast } from '../store/slices/uiSlice';

const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100';
const freshForm = (role) => ({ title: '', message: '', audience: role === 'teacher' ? 'course' : 'all', course: '', recipientEmails: '' });
const parseEmails = (value) => [...new Set(String(value || '').split(/[\s,;]+/).map((email) => email.trim().toLowerCase()).filter(Boolean))];

export default function AnnouncementCenter({ role = 'admin' }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState(() => freshForm(role));
  const [courses, setCourses] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const recipientCount = useMemo(() => parseEmails(form.recipientEmails).length, [form.recipientEmails]);
  const set = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const load = async () => {
    setLoading(true);
    try {
      const [historyResponse, coursesResponse] = await Promise.all([api.get('/announcements'), api.get('/announcements/courses')]);
      setHistory(historyResponse.data.data || []);
      setCourses(coursesResponse.data.data || []);
    } catch {
      dispatch(addToast({ message: 'Could not load announcements', type: 'error' }));
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const send = async (event) => {
    event.preventDefault();
    if (role === 'teacher' && !form.course) return dispatch(addToast({ message: 'Select a course first', type: 'error' }));
    if (form.audience === 'custom' && recipientCount === 0) return dispatch(addToast({ message: 'Add at least one email address', type: 'error' }));
    if (form.audience === 'custom' && recipientCount > 50) return dispatch(addToast({ message: 'You can add up to 50 email addresses per announcement', type: 'error' }));
    setSending(true);
    try {
      const payload = { ...form, ...(form.audience === 'custom' ? { recipientEmails: parseEmails(form.recipientEmails) } : {}) };
      const result = await api.post('/announcements', payload);
      dispatch(addToast({ message: result.data.message || 'Announcement sent', type: 'success' }));
      setForm(freshForm(role));
      await load();
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Announcement failed', type: 'error' }));
    } finally { setSending(false); }
  };

  const audienceLabel = (item) => {
    if (item.audience === 'all') return 'All registered users';
    if (item.audience === 'custom') return `Specific email addresses (${item.customRecipientCount || item.recipientCount || 0})`;
    return item.course?.title || 'Course learners';
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">Communication center</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">{role === 'teacher' ? 'Course announcements' : 'User announcements'}</h1>
        <p className="mt-1 text-sm text-slate-500">Send professional email updates to registered learners or selected email addresses.</p>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <GlassCard className="!overflow-hidden !p-0" hover={false}>
          <div className="border-b border-slate-100 p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-orange-100 p-2.5 text-orange-700"><BellRing className="h-5 w-5" /></div>
              <div><h2 className="font-display text-lg font-bold">Compose announcement</h2><p className="text-xs text-slate-500">Each recipient gets an individual email, queued in the background.</p></div>
            </div>
          </div>

          <form onSubmit={send} className="space-y-5 p-5">
            <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Subject</span><input required maxLength={180} className={input} value={form.title} onChange={(event) => set('title', event.target.value)} placeholder="New class, course update or important notice" /></label>

            {role === 'admin' && <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Audience</span><select className={input} value={form.audience} onChange={(event) => set('audience', event.target.value)}><option value="all">All registered users</option><option value="course">Students enrolled in a course</option><option value="custom">Specific email addresses</option></select></label>}

            {form.audience === 'course' && <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Course</span><select required className={input} value={form.course} onChange={(event) => set('course', event.target.value)}><option value="">Select course</option>{courses.map((course) => <option key={course._id} value={course._id}>{course.title} ({course.enrolledCount || 0} enrolled)</option>)}</select></label>}

            {form.audience === 'custom' && role === 'admin' && <div className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4"><label className="block"><span className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-800"><Mail className="h-3.5 w-3.5" />Recipient email addresses</span><textarea required rows={4} maxLength={4000} className={`${input} resize-y`} value={form.recipientEmails} onChange={(event) => set('recipientEmails', event.target.value)} placeholder="person@example.com, another@example.com" /><span className="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-slate-500"><span>Separate with commas, spaces, or new lines. Registration is not required.</span><span className={`shrink-0 font-semibold ${recipientCount > 50 ? 'text-rose-600' : ''}`}>{recipientCount}/50</span></span></label><p className="mt-2 flex items-center gap-1.5 text-[11px] text-orange-800"><Users className="h-3.5 w-3.5" />Registered recipients also get an in-app notification.</p></div>}

            <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Message</span><textarea required maxLength={10000} rows={9} className={`${input} resize-y`} value={form.message} onChange={(event) => set('message', event.target.value)} placeholder="Write a clear and helpful announcement..." /><span className="mt-1 block text-right text-xs text-slate-400">{form.message.length}/10000</span></label>

            <GradientButton type="submit" disabled={sending}>{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {sending ? 'Queueing emails...' : 'Send announcement'}</GradientButton>
          </form>
        </GlassCard>

        <GlassCard className="!overflow-hidden !p-0" hover={false}>
          <div className="border-b border-slate-100 p-5"><h2 className="font-display text-lg font-bold">Sent history</h2><p className="mt-1 text-xs text-slate-500">Track audience and queued recipient count.</p></div>
          {loading ? <div className="p-10 text-center"><Loader2 className="mx-auto animate-spin text-orange-500" /></div> : history.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">No announcements sent yet.</div> : <div className="divide-y divide-slate-100">{history.map((item) => <div key={item._id} className="p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-semibold text-slate-900">{item.title}</h3><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase text-emerald-700"><CheckCircle2 className="h-3 w-3" />{item.status}</span></div><p className="mt-2 line-clamp-2 whitespace-pre-line text-sm text-slate-500">{item.message}</p><p className="mt-3 text-xs text-slate-400">{audienceLabel(item)} · {item.queuedCount} queued · {new Date(item.createdAt).toLocaleString('en-IN')}</p></div>)}</div>}
        </GlassCard>
      </div>
    </div>
  );
}
