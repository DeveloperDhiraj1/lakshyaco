import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Plus, Edit3, Trash2, Eye, EyeOff, Search, Loader2,
  X, Save, Image as ImageIcon, ChevronLeft, ChevronRight, BookOpen, ListChecks
} from 'lucide-react';
import { EXAM_CATEGORIES } from '../constants/categories';
import {
  adminFetchCourses,
  adminFetchCourse,
  createCourse,
  updateCourse,
  toggleCourseStatus,
  deleteCourse,
  clearAdminCurrentCourse
} from '../store/slices/courseSlice';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { resolveImageUrl, fallbackImage } from '../utils/imageUrl';
import CourseDescriptionEditor, {
  containsCourseHtml,
  courseHtmlToPlainText,
  sanitizeCourseHtml
} from '../components/CourseDescriptionEditor';

const emptyForm = {
  title: '',
  slug: '',
  description: '',
  shortDescription: '',
  thumbnail: '',
  instructor: '',
  instructorBio: '',
  instructorAvatar: '',
  price: 0,
  mrp: 0,
  category: '',
  examCategory: 'other-competitive',
  level: 'beginner',
  duration: 0,
  language: 'English',
  tags: '',
  whatYouLearn: '',
  requirements: '',
  isFeatured: false,
  status: 'draft'
};

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white';

export default function AdminCourses() {
  const dispatch = useDispatch();
  const { admin } = useSelector((s) => s.courses);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [descriptionMode, setDescriptionMode] = useState('plain');
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    dispatch(adminFetchCourses({ page, search, status: statusFilter }));
  }, [dispatch, page, search, statusFilter]);

  useEffect(() => {
    if (editingId && admin.current && admin.current._id === editingId) {
      setDescriptionMode(containsCourseHtml(admin.current.description) ? 'rich' : 'plain');
      setForm({
        title: admin.current.title || '',
        slug: admin.current.slug || '',
        description: admin.current.description || '',
        shortDescription: admin.current.shortDescription || '',
        thumbnail: admin.current.thumbnail || '',
        instructor: admin.current.instructor || '',
        instructorBio: admin.current.instructorBio || '',
        instructorAvatar: admin.current.instructorAvatar || '',
        price: admin.current.price ?? 0,
        mrp: admin.current.mrp ?? 0,
        category: admin.current.category || '',
        examCategory: admin.current.examCategory || 'other-competitive',
        level: admin.current.level || 'beginner',
        duration: admin.current.duration ?? 0,
        language: admin.current.language || 'English',
        tags: (admin.current.tags || []).join(', '),
        whatYouLearn: (admin.current.whatYouLearn || []).join('\n'),
        requirements: (admin.current.requirements || []).join('\n'),
        isFeatured: !!admin.current.isFeatured,
        status: admin.current.status || 'draft'
      });
    }
  }, [editingId, admin.current]);

  const openCreate = () => { setEditingId(null); setDescriptionMode('plain'); setForm(emptyForm); setEditorOpen(true); };
  const openEdit = (id) => { setEditingId(id); setDescriptionMode('plain'); setForm(emptyForm); dispatch(adminFetchCourse(id)); setEditorOpen(true); };
  const closeEditor = () => {
    setEditorOpen(false); setEditingId(null); setDescriptionMode('plain'); setForm(emptyForm);
    dispatch(clearAdminCurrentCourse());
  };

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const description = descriptionMode === 'plain'
      ? form.description.trim()
      : sanitizeCourseHtml(form.description);
    const descriptionText = descriptionMode === 'plain'
      ? description
      : courseHtmlToPlainText(description);
    if (!form.title.trim() || !descriptionText.trim() || !form.category.trim() || !form.instructor.trim()) {
      dispatch(addToast({ message: 'Title, description, category and instructor are required', type: 'error' }));
      return;
    }
    const payload = {
      ...form,
      description,
      price: Number(form.price) || 0,
      mrp: Number(form.mrp) || 0,
      duration: Number(form.duration) || 0,
      tags: form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      whatYouLearn: form.whatYouLearn ? form.whatYouLearn.split('\n').map((t) => t.trim()).filter(Boolean) : [],
      requirements: form.requirements ? form.requirements.split('\n').map((t) => t.trim()).filter(Boolean) : []
    };
    const action = editingId
      ? await dispatch(updateCourse({ id: editingId, payload }))
      : await dispatch(createCourse(payload));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: editingId ? 'Course updated' : 'Course created', type: 'success' }));
      closeEditor();
      dispatch(adminFetchCourses({ page, search, status: statusFilter }));
    } else {
      dispatch(addToast({ message: action.payload || 'Save failed', type: 'error' }));
    }
  };

  const handleToggle = async (id) => {
    const action = await dispatch(toggleCourseStatus(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Status updated', type: 'success' }));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course and all its lessons?')) return;
    const action = await dispatch(deleteCourse(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Course deleted', type: 'success' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            <span className="text-orange-600 dark:text-orange-400">Course</span> management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Build, edit and publish video courses.</p>
        </div>
        <GradientButton onClick={openCreate}>
          <Plus className="h-4 w-4" /> New course
        </GradientButton>
      </div>

      <GlassCard className="!p-4" hover={false}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search course titles..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            {['', 'published', 'draft', 'archived'].map((s) => (
              <button
                key={s || 'all'}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  statusFilter === s
                    ? 'bg-gradient-primary text-slate-950 shadow-sm'
                    : 'border border-border bg-card text-muted-foreground hover:bg-muted'
                }`}
              >
                {s || 'All'}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        <div className="hidden grid-cols-12 border-b border-border bg-muted/30 px-6 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground md:grid">
          <div className="col-span-5">Course</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-1 text-right">Price</div>
          <div className="col-span-1 text-right">Enrolled</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {admin.loading ? (
          <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" /></div>
        ) : admin.list.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No courses yet. Create the first one.</div>
        ) : (
          <div className="divide-y divide-border">
            {admin.list.map((c) => (
              <div key={c._id} className="flex flex-col gap-3 px-4 py-3 text-sm transition hover:bg-muted md:grid md:grid-cols-12 md:items-center md:gap-2 md:px-6">
                <div className="flex items-center gap-3 md:col-span-5">
                  <img
                    src={resolveImageUrl(c.thumbnail || c.thumbnailUrl, 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=200&q=80')}
                    onError={(e) => fallbackImage(e, 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=200&q=80')}
                    className="h-10 w-16 shrink-0 rounded-lg object-cover ring-1 ring-border"
                    alt=""
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{c.title}</p>
                    <p className="truncate text-[10px] text-muted-foreground">/{c.slug} · {c.instructor}</p>
                  </div>
                </div>

                {/* Mobile chips row */}
                <div className="flex flex-wrap items-center gap-2 text-[10px] md:hidden">
                  <span className="rounded-full bg-card dark:bg-white/[0.04] px-2 py-0.5 text-muted-foreground">{c.category}</span>
                  <span className="rounded-full bg-card dark:bg-white/[0.04] px-2 py-0.5 font-mono text-foreground">
                    {c.price === 0 ? 'Free' : `₹${c.price}`}
                  </span>
                  <span className="rounded-full bg-card dark:bg-white/[0.04] px-2 py-0.5 font-mono text-muted-foreground">
                    {c.enrolledCount} enrolled
                  </span>
                  <span className={`rounded-full px-2 py-0.5 font-bold uppercase tracking-[0.15em] ${
                    c.status === 'published' ? 'bg-emerald-500/10 text-emerald-400'
                    : c.status === 'draft' ? 'bg-orange-500/10 text-orange-400'
                    : 'bg-muted text-muted-foreground'
                  }`}>{c.status}</span>
                </div>

                {/* Desktop cells */}
                <div className="hidden text-xs text-muted-foreground md:col-span-2 md:block">{c.category}</div>
                <div className="hidden text-right font-mono text-xs text-foreground md:col-span-1 md:block">
                  {c.price === 0 ? 'Free' : `₹${c.price}`}
                </div>
                <div className="hidden text-right font-mono text-xs text-muted-foreground md:col-span-1 md:block">{c.enrolledCount}</div>
                <div className="hidden md:col-span-1 md:block">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] ${
                    c.status === 'published' ? 'bg-emerald-500/10 text-emerald-400'
                    : c.status === 'draft' ? 'bg-orange-500/10 text-orange-400'
                    : 'bg-white/[0.06] text-slate-500 dark:text-slate-400'
                  }`}>{c.status}</span>
                </div>

                <div className="flex justify-end gap-1 md:col-span-2">
                  <Link
                    to={`/admin/courses/${c._id}/lessons`}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    title="Manage lessons"
                  >
                    <ListChecks className="h-4 w-4" />
                  </Link>
                  <button
                    onClick={() => handleToggle(c._id)}
                    className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white"
                    title={c.status === 'published' ? 'Unpublish' : 'Publish'}
                  >
                    {c.status === 'published' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button onClick={() => openEdit(c._id)} className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white" title="Edit">
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button onClick={() => handleDelete(c._id)} className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/10" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {admin.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-border py-3">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground disabled:opacity-40">
              <ChevronLeft className="h-3 w-3" /> Prev
            </button>
            <span className="rounded-full bg-muted px-4 py-1.5 text-xs font-bold text-foreground">{admin.page} / {admin.totalPages}</span>
            <button onClick={() => setPage((p) => Math.min(admin.totalPages, p + 1))} disabled={page >= admin.totalPages}
              className="flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground disabled:opacity-40">
              Next <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </GlassCard>

      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="my-8 w-full max-w-3xl px-4">
            <GlassCard className="!p-6" hover={false}>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">
                  {editingId ? 'Edit course' : 'Create course'}
                </h2>
                <button onClick={closeEditor} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <Field label="Title">
                  <input value={form.title} onChange={(e) => setField('title', e.target.value)} required className={inputCls} />
                </Field>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Slug (optional)">
                    <input value={form.slug} onChange={(e) => setField('slug', e.target.value)} placeholder="auto from title" className={inputCls} />
                  </Field>
                  <Field label="Topic / Subject category">
                    <input value={form.category} onChange={(e) => setField('category', e.target.value)} required placeholder="Maths, Reasoning..." className={inputCls} />
                  </Field>
                </div>

                <Field label="Exam category">
                  <select
                    value={form.examCategory}
                    onChange={(e) => setField('examCategory', e.target.value)}
                    className={inputCls}
                  >
                    {EXAM_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug} className="bg-card">{c.label}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Short description (shown in card)">
                  <textarea value={form.shortDescription} onChange={(e) => setField('shortDescription', e.target.value)} rows={2} className={inputCls} />
                </Field>

                <div>
                  <p className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Full description *</p>
                  <CourseDescriptionEditor
                    value={form.description}
                    onChange={(value) => setField('description', value)}
                    mode={descriptionMode}
                    onModeChange={setDescriptionMode}
                  />
                </div>

                <Field label="Thumbnail URL">
                  <div className="relative">
                    <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input value={form.thumbnail} onChange={(e) => setField('thumbnail', e.target.value)} placeholder="https://..." className={`${inputCls} pl-9`} />
                  </div>
                  {form.thumbnail && <img src={resolveImageUrl(form.thumbnail)} onError={(e) => { e.currentTarget.style.display = 'none'; }} alt="Thumbnail preview" className="mt-2 h-24 w-40 rounded-xl border border-border object-cover" />}
                </Field>

                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="Instructor">
                    <input value={form.instructor} onChange={(e) => setField('instructor', e.target.value)} required className={inputCls} />
                  </Field>
                  <Field label="Instructor avatar">
                    <input value={form.instructorAvatar} onChange={(e) => setField('instructorAvatar', e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Language">
                    <input value={form.language} onChange={(e) => setField('language', e.target.value)} className={inputCls} />
                  </Field>
                </div>
                <Field label="Instructor bio">
                  <textarea value={form.instructorBio} onChange={(e) => setField('instructorBio', e.target.value)} rows={2} className={inputCls} />
                </Field>

                <div className="grid gap-4 md:grid-cols-4">
                  <Field label="Price (₹)">
                    <input type="number" value={form.price} onChange={(e) => setField('price', e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="MRP (₹)">
                    <input type="number" value={form.mrp} onChange={(e) => setField('mrp', e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Duration (hours)">
                    <input type="number" value={form.duration} onChange={(e) => setField('duration', e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="Level">
                    <select value={form.level} onChange={(e) => setField('level', e.target.value)} className={inputCls}>
                      <option value="beginner" className="bg-card">Beginner</option>
                      <option value="intermediate" className="bg-card">Intermediate</option>
                      <option value="advanced" className="bg-card">Advanced</option>
                    </select>
                  </Field>
                </div>

                <Field label="Tags (comma-separated)">
                  <input value={form.tags} onChange={(e) => setField('tags', e.target.value)} placeholder="ssc, 2026, civil" className={inputCls} />
                </Field>

                <Field label="What you'll learn (one bullet per line)">
                  <textarea value={form.whatYouLearn} onChange={(e) => setField('whatYouLearn', e.target.value)} rows={4} className={`${inputCls} font-mono text-xs`} />
                </Field>

                <Field label="Requirements (one per line)">
                  <textarea value={form.requirements} onChange={(e) => setField('requirements', e.target.value)} rows={3} className={`${inputCls} font-mono text-xs`} />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Status">
                    <select value={form.status} onChange={(e) => setField('status', e.target.value)} className={inputCls}>
                      <option value="draft" className="bg-card">Draft</option>
                      <option value="published" className="bg-card">Published</option>
                      <option value="archived" className="bg-card">Archived</option>
                    </select>
                  </Field>
                  <label className="mt-6 flex items-center gap-2 text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setField('isFeatured', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 dark:border-white/20 bg-white/10 text-neon-blue focus:ring-neon-blue/30"
                    />
                    Feature this course on homepage
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={closeEditor} className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted">
                    Cancel
                  </button>
                  <GradientButton type="submit" disabled={admin.saving}>
                    {admin.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {editingId ? 'Save changes' : 'Create course'}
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
