import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Plus, Edit3, Trash2, Save, X, Loader2, ArrowLeft, Video, GripVertical, Lock, Eye
} from 'lucide-react';
import api from '../services/api';
import {
  adminCreateLesson,
  adminUpdateLesson,
  adminDeleteLesson
} from '../store/slices/lessonSlice';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white';

const emptyForm = {
  title: '',
  description: '',
  videoUrl: '',
  thumbnail: '',
  duration: 0,
  section: 'Introduction',
  order: 0,
  isPreview: false
};

export default function AdminLessons() {
  const { courseId } = useParams();
  const dispatch = useDispatch();
  const location = useLocation();
  const backTo = location.pathname.startsWith('/teacher') ? '/teacher/courses' : '/admin/courses';
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadCourse = async () => {
    try {
      const res = await api.get(`/courses/admin/${courseId}`);
      if (res.data.success) setCourse(res.data.data);
    } catch { dispatch(addToast({ message: 'Failed to load course', type: 'error' })); }
  };

  const loadLessons = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/lessons/course/${courseId}`);
      if (res.data.success) setLessons(res.data.data);
    } catch { dispatch(addToast({ message: 'Failed to load lessons', type: 'error' })); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    loadCourse();
    loadLessons();
  }, [courseId]);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, order: lessons.length });
    setEditorOpen(true);
  };

  const openEdit = (lesson) => {
    setEditingId(lesson._id);
    setForm({
      title: lesson.title || '',
      description: lesson.description || '',
      videoUrl: lesson.videoUrl || '',
      thumbnail: lesson.thumbnail || '',
      duration: lesson.duration || 0,
      section: lesson.section || 'Introduction',
      order: lesson.order ?? 0,
      isPreview: !!lesson.isPreview
    });
    setEditorOpen(true);
  };

  const closeEditor = () => { setEditorOpen(false); setEditingId(null); setForm(emptyForm); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.videoUrl.trim()) {
      dispatch(addToast({ message: 'Title and video URL are required', type: 'error' }));
      return;
    }
    const payload = { ...form, duration: Number(form.duration) || 0, order: Number(form.order) || 0 };
    const action = editingId
      ? await dispatch(adminUpdateLesson({ id: editingId, payload }))
      : await dispatch(adminCreateLesson({ courseId, payload }));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: editingId ? 'Lesson updated' : 'Lesson added', type: 'success' }));
      closeEditor();
      loadLessons();
    } else {
      dispatch(addToast({ message: action.payload || 'Save failed', type: 'error' }));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this lesson?')) return;
    const action = await dispatch(adminDeleteLesson(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Lesson deleted', type: 'success' }));
      loadLessons();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={backTo} className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3 w-3" /> Back to courses
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold">
            <span className="text-orange-600 dark:text-orange-400">Lesson</span> management
          </h1>
          {course && (
            <p className="mt-1 text-sm text-muted-foreground">{course.title} · {course.totalLessons} lessons</p>
          )}
        </div>
        <GradientButton onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add lesson
        </GradientButton>
      </div>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        {loading ? (
          <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" /></div>
        ) : lessons.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No lessons yet. Add the first one.</div>
        ) : (
          <div className="divide-y divide-border">
            {lessons.map((l, idx) => (
              <div key={l._id} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-muted">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card dark:bg-white/[0.04] text-muted-foreground">
                  <GripVertical className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs text-muted-foreground">{String(idx + 1).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">{l.title}</p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {l.section} · {l.duration ? `${Math.round(l.duration / 60)}m` : '—'}
                  </p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] ${
                  l.isPreview ? 'bg-orange-50 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300' : 'bg-card dark:bg-white/[0.04] text-muted-foreground'
                }`}>
                  {l.isPreview ? <><Eye className="mr-1 inline h-3 w-3" />Preview</> : <><Lock className="mr-1 inline h-3 w-3" />Premium</>}
                </span>
                <button onClick={() => openEdit(l)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <Edit3 className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(l._id)} className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/10">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="my-8 w-full max-w-2xl px-4">
            <GlassCard className="!p-6" hover={false}>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold flex items-center gap-2">
                  <Video className="h-5 w-5 text-orange-600" />
                  {editingId ? 'Edit lesson' : 'Add lesson'}
                </h2>
                <button onClick={closeEditor} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <Field label="Title">
                  <input value={form.title} onChange={(e) => setField('title', e.target.value)} required className={inputCls} />
                </Field>
                <Field label="Video URL">
                  <input value={form.videoUrl} onChange={(e) => setField('videoUrl', e.target.value)} required placeholder="YouTube, Google Drive, Vimeo, Loom, or direct .mp4 URL" className={inputCls} />
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Supported: <span className="text-orange-700 dark:text-orange-400">YouTube</span> (watch / youtu.be / shorts),{' '}
                    <span className="text-orange-700 dark:text-orange-400">Google Drive</span> (share link),{' '}
                    <span className="text-orange-700 dark:text-orange-400">Vimeo</span>, <span className="text-orange-700 dark:text-orange-400">Loom</span>,
                    or direct <code className="rounded bg-white/10 px-1">.mp4</code> / <code className="rounded bg-white/10 px-1">.webm</code> files.
                    For Drive: file must be set to "Anyone with the link can view".
                  </p>
                </Field>
                <Field label="Description">
                  <textarea value={form.description} onChange={(e) => setField('description', e.target.value)} rows={3} className={inputCls} />
                </Field>
                <Field label="Thumbnail URL (optional)">
                  <input value={form.thumbnail} onChange={(e) => setField('thumbnail', e.target.value)} className={inputCls} />
                </Field>
                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="Section">
                    <input value={form.section} onChange={(e) => setField('section', e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Duration (seconds)">
                    <input type="number" value={form.duration} onChange={(e) => setField('duration', e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Order">
                    <input type="number" value={form.order} onChange={(e) => setField('order', e.target.value)} className={inputCls} />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={form.isPreview}
                    onChange={(e) => setField('isPreview', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 dark:border-white/20 bg-white/10 text-neon-blue"
                  />
                  Allow as free preview (visible without purchase)
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={closeEditor} className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted">
                    Cancel
                  </button>
                  <GradientButton type="submit">
                    <Save className="h-4 w-4" />
                    {editingId ? 'Save changes' : 'Add lesson'}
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
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
