import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Plus, Edit3, Trash2, Save, X, Loader2, Video, ChevronLeft, ChevronRight, Search, Radio
} from 'lucide-react';
import api from '../services/api';
import { EXAM_CATEGORIES } from '../constants/categories';
import {
  adminFetchLiveClasses,
  createLiveClass,
  updateLiveClass,
  deleteLiveClass
} from '../store/slices/liveClassSlice';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { resolveImageUrl } from '../utils/imageUrl';

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white';

const emptyForm = {
  title: '',
  description: '',
  instructor: '',
  instructorAvatar: '',
  course: '',
  thumbnail: '',
  startTime: '',
  endTime: '',
  meetingLink: '',
  meetingPassword: '',
  category: 'General',
  examCategory: 'other-competitive',
  isFree: false,
  status: 'scheduled',
  recordingUrl: ''
};

const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function AdminLiveClasses() {
  const dispatch = useDispatch();
  const { admin } = useSelector((s) => s.liveClasses);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [courseOptions, setCourseOptions] = useState([]);

  useEffect(() => {
    dispatch(adminFetchLiveClasses({ page, search, status: statusFilter }));
  }, [dispatch, page, search, statusFilter]);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/courses/admin/list', { params: { limit: 100 } });
        if (res.data.success) setCourseOptions(res.data.data);
      } catch { /* silent — admin can still create classes without a course link */ }
    })();
  }, []);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setEditorOpen(true); };

  const openEdit = (cls) => {
    setEditingId(cls._id);
    setForm({
      title: cls.title || '',
      description: cls.description || '',
      instructor: cls.instructor || '',
      instructorAvatar: cls.instructorAvatar || '',
      course: cls.course?._id || cls.course || '',
      thumbnail: cls.thumbnail || cls.thumbnailUrl || '',
      startTime: toLocalInput(cls.startTime),
      endTime: toLocalInput(cls.endTime),
      meetingLink: cls.meetingLink || '',
      meetingPassword: cls.meetingPassword || '',
      category: cls.category || 'General',
      examCategory: cls.examCategory || 'other-competitive',
      isFree: !!cls.isFree,
      status: cls.status || 'scheduled',
      recordingUrl: cls.recordingUrl || ''
    });
    setEditorOpen(true);
  };

  const closeEditor = () => { setEditorOpen(false); setEditingId(null); setForm(emptyForm); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.instructor || !form.startTime || !form.endTime || !form.meetingLink) {
      dispatch(addToast({ message: 'Title, instructor, start/end time and meeting link required', type: 'error' }));
      return;
    }
    const payload = {
      ...form,
      course: form.course || null,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString()
    };
    const action = editingId
      ? await dispatch(updateLiveClass({ id: editingId, payload }))
      : await dispatch(createLiveClass(payload));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: editingId ? 'Live class updated' : 'Live class scheduled', type: 'success' }));
      closeEditor();
      dispatch(adminFetchLiveClasses({ page, search, status: statusFilter }));
    } else {
      dispatch(addToast({ message: action.payload || 'Save failed', type: 'error' }));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this live class?')) return;
    const action = await dispatch(deleteLiveClass(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Deleted', type: 'success' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            <span className="text-orange-600 dark:text-orange-400">Live class</span> scheduler
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Schedule mentor-led sessions linked to courses.</p>
        </div>
        <GradientButton onClick={openCreate}>
          <Plus className="h-4 w-4" /> Schedule class
        </GradientButton>
      </div>

      <GlassCard className="!p-4" hover={false}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search titles..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            {['', 'scheduled', 'live', 'completed', 'cancelled'].map((s) => (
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
        </div>
      </GlassCard>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        <div className="grid grid-cols-12 border-b border-slate-100 dark:border-white/5 bg-white/[0.02] px-6 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
          <div className="col-span-4">Class</div>
          <div className="col-span-2">Instructor</div>
          <div className="col-span-2">Course</div>
          <div className="col-span-2">Start</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-1 text-right">Actions</div>
        </div>

        {admin.loading ? (
          <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" /></div>
        ) : admin.list.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">No live classes yet.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {admin.list.map((c) => (
              <div key={c._id} className="grid grid-cols-12 items-center gap-2 px-6 py-3 text-sm transition hover:bg-orange-50/50 dark:hover:bg-white/[0.03]">
                <div className="col-span-4">
                  <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">{c.title}</p>
                  <p className="text-[10px] text-slate-500">{c.category} {c.isFree && '· Free'}</p>
                </div>
                <div className="col-span-2 text-xs text-slate-600 dark:text-slate-300">{c.instructor}</div>
                <div className="col-span-2 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{c.course?.title || '—'}</div>
                <div className="col-span-2 text-xs text-slate-600 dark:text-slate-300">{new Date(c.startTime).toLocaleString()}</div>
                <div className="col-span-1">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] ${
                    c.status === 'live' ? 'bg-rose-500/15 text-rose-300'
                    : c.status === 'completed' ? 'bg-white/[0.06] text-slate-500 dark:text-slate-400'
                    : c.status === 'cancelled' ? 'bg-rose-500/10 text-rose-300'
                    : 'bg-emerald-500/10 text-emerald-400'
                  }`}>{c.status}</span>
                </div>
                <div className="col-span-1 flex justify-end gap-1">
                  <button onClick={() => openEdit(c)} className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(c._id)} className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/10">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {admin.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-slate-100 dark:border-white/5 py-3">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 disabled:opacity-40">
              <ChevronLeft className="h-3 w-3" /> Prev
            </button>
            <span className="rounded-full bg-white/[0.05] px-4 py-1.5 text-xs font-bold text-slate-900 dark:text-white">{admin.page} / {admin.totalPages}</span>
            <button onClick={() => setPage((p) => Math.min(admin.totalPages, p + 1))} disabled={page >= admin.totalPages}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 disabled:opacity-40">
              Next <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </GlassCard>

      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="my-8 w-full max-w-2xl px-4">
            <GlassCard className="!p-6" hover={false}>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold flex items-center gap-2">
                  <Radio className="h-5 w-5 text-rose-400" />
                  {editingId ? 'Edit live class' : 'Schedule live class'}
                </h2>
                <button onClick={closeEditor} className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-white/10 hover:text-slate-900 dark:hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <Field label="Title">
                  <input value={form.title} onChange={(e) => setField('title', e.target.value)} required className={inputCls} />
                </Field>
                <Field label="Description">
                  <textarea value={form.description} onChange={(e) => setField('description', e.target.value)} rows={3} className={inputCls} />
                </Field>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Instructor">
                    <input value={form.instructor} onChange={(e) => setField('instructor', e.target.value)} required className={inputCls} />
                  </Field>
                  <Field label="Instructor avatar">
                    <input value={form.instructorAvatar} onChange={(e) => setField('instructorAvatar', e.target.value)} className={inputCls} />
                  </Field>
                </div>
                <Field label="Thumbnail URL">
                  <input value={form.thumbnail} onChange={(e) => setField('thumbnail', e.target.value)} className={inputCls} />
                  {form.thumbnail && <img src={resolveImageUrl(form.thumbnail)} onError={(e) => { e.currentTarget.style.display = 'none'; }} alt="Thumbnail preview" className="mt-2 h-24 w-40 rounded-xl border border-slate-200 object-cover" />}
                </Field>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Start time">
                    <input type="datetime-local" value={form.startTime} onChange={(e) => setField('startTime', e.target.value)} required className={inputCls} />
                  </Field>
                  <Field label="End time">
                    <input type="datetime-local" value={form.endTime} onChange={(e) => setField('endTime', e.target.value)} required className={inputCls} />
                  </Field>
                </div>
                <Field label="Meeting link (Zoom / Meet / Stream URL)">
                  <input value={form.meetingLink} onChange={(e) => setField('meetingLink', e.target.value)} required placeholder="https://meet.google.com/..." className={inputCls} />
                </Field>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Meeting password (optional)">
                    <input value={form.meetingPassword} onChange={(e) => setField('meetingPassword', e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Topic / Subject">
                    <input value={form.category} onChange={(e) => setField('category', e.target.value)} className={inputCls} />
                  </Field>
                </div>
                <Field label="Exam category">
                  <select
                    value={form.examCategory}
                    onChange={(e) => setField('examCategory', e.target.value)}
                    className={inputCls}
                  >
                    {EXAM_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug} className="bg-white dark:bg-ink-900">{c.label}</option>
                    ))}
                  </select>
                </Field>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Linked course (optional)">
                    <select value={form.course} onChange={(e) => setField('course', e.target.value)} className={inputCls}>
                      <option value="" className="bg-white dark:bg-ink-900">— Standalone class —</option>
                      {courseOptions.map((c) => (
                        <option key={c._id} value={c._id} className="bg-white dark:bg-ink-900">{c.title}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Status">
                    <select value={form.status} onChange={(e) => setField('status', e.target.value)} className={inputCls}>
                      <option value="scheduled" className="bg-white dark:bg-ink-900">Scheduled</option>
                      <option value="live" className="bg-white dark:bg-ink-900">Live</option>
                      <option value="completed" className="bg-white dark:bg-ink-900">Completed</option>
                      <option value="cancelled" className="bg-white dark:bg-ink-900">Cancelled</option>
                    </select>
                  </Field>
                </div>
                <Field label="Recording URL (after completion)">
                  <input value={form.recordingUrl} onChange={(e) => setField('recordingUrl', e.target.value)} className={inputCls} />
                </Field>
                <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={form.isFree}
                    onChange={(e) => setField('isFree', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 dark:border-white/20 bg-white text-orange-500" />
                  Free class (any logged-in user can join)
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={closeEditor} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06]">
                    Cancel
                  </button>
                  <GradientButton type="submit" disabled={admin.saving}>
                    {admin.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {editingId ? 'Save changes' : 'Schedule'}
                  </GradientButton>
                </div>
              </form>
            </GlassCard>
          </motion.div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{label}</span>
      {children}
    </label>
  );
}
