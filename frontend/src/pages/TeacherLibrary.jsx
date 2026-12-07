import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Upload, Paperclip, Loader2, Trash2, Crown, Plus, FileText,
  CheckCircle2, Clock, XCircle, Download, Eye, X
} from 'lucide-react';
import {
  fetchMyResources, uploadResource, deleteResource, LIBRARY_CATEGORIES
} from '../store/slices/librarySlice';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

const CATEGORY_LABEL = LIBRARY_CATEGORIES.reduce((acc, c) => { acc[c.id] = c.label; return acc; }, {});

const STATUS_STYLES = {
  pending: { cls: 'bg-orange-500/15 text-orange-300', icon: Clock },
  approved: { cls: 'bg-emerald-500/15 text-emerald-300', icon: CheckCircle2 },
  rejected: { cls: 'bg-rose-500/15 text-rose-300', icon: XCircle }
};

const inputCls = 'w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 outline-none focus:border-neon-blue/60 focus:ring-2 focus:ring-neon-blue/15';

const emptyForm = {
  title: '',
  description: '',
  category: 'notes',
  subject: '',
  tags: '',
  thumbnail: '',
  isPremium: false
};

export default function TeacherLibrary() {
  const dispatch = useDispatch();
  const { mine, mineLoading, uploading } = useSelector((s) => s.library);
  const { user } = useSelector((s) => s.auth);
  const isAdmin = user?.role === 'admin';
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    dispatch(fetchMyResources());
  }, [dispatch]);

  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const close = () => {
    setOpen(false); setForm(emptyForm); setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      dispatch(addToast({ message: 'Title is required', type: 'error' }));
      return;
    }
    if (!file) {
      dispatch(addToast({ message: 'Please attach a PDF file', type: 'error' }));
      return;
    }
    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('category', form.category);
    if (form.description.trim()) fd.append('description', form.description.trim());
    if (form.subject.trim()) fd.append('subject', form.subject.trim());
    if (form.tags.trim()) fd.append('tags', form.tags.trim());
    if (form.thumbnail.trim()) fd.append('thumbnail', form.thumbnail.trim());
    if (isAdmin && form.isPremium) fd.append('isPremium', 'true');
    fd.append('file', file);

    const action = await dispatch(uploadResource(fd));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({
        message: isAdmin ? 'Resource published' : 'Submitted for review',
        type: 'success'
      }));
      close();
    } else {
      dispatch(addToast({ message: action.payload || 'Upload failed', type: 'error' }));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resource?')) return;
    const action = await dispatch(deleteResource(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Deleted', type: 'success' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            <span className="text-gradient">My Library</span> uploads
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isAdmin
              ? 'Publish resources instantly — they go live as soon as you submit.'
              : 'Submit PDFs to share with students. An admin will review before publishing.'}
          </p>
        </div>
        <GradientButton onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Upload resource
        </GradientButton>
      </div>

      {mineLoading ? (
        <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-neon-cyan" /></div>
      ) : mine.length === 0 ? (
        <GlassCard className="!p-12 text-center" hover={false}>
          <FileText className="mx-auto h-10 w-10 text-slate-500" />
          <p className="mt-3 font-display text-lg text-slate-900 dark:text-white">No uploads yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Click "Upload resource" to share your first PDF.</p>
        </GlassCard>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {mine.map((r) => {
            const cfg = STATUS_STYLES[r.status] || STATUS_STYLES.pending;
            const StatusIcon = cfg.icon;
            return (
              <GlassCard key={r._id} className="!p-4" hover={false}>
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neon-blue/15 text-neon-cyan">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <a
                      href={`/library/${r.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate font-semibold text-slate-900 dark:text-white hover:text-neon-cyan"
                    >
                      {r.title}
                    </a>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.15em] text-slate-500">
                      {CATEGORY_LABEL[r.category] || r.category}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(r._id)}
                    className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px]">
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 uppercase tracking-[0.15em] ${cfg.cls}`}>
                    <StatusIcon className="h-3 w-3" /> {r.status}
                  </span>
                  {r.isPremium && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-400 to-orange-400 px-2 py-0.5 font-bold text-ink-900">
                      <Crown className="h-3 w-3" /> Premium
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Download className="h-3 w-3" /> {r.downloads}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Eye className="h-3 w-3" /> {r.views}
                  </span>
                </div>

                {r.status === 'rejected' && r.rejectionReason && (
                  <p className="mt-3 rounded-lg bg-rose-500/5 px-3 py-2 text-[11px] text-rose-300">
                    Admin note: {r.rejectionReason}
                  </p>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="my-8 w-full max-w-2xl px-4">
            <GlassCard className="!p-6" hover={false}>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Upload to Library</h2>
                <button onClick={close} className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-white/10 hover:text-slate-900 dark:hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <Field label="Title">
                  <input value={form.title} onChange={(e) => setField('title', e.target.value)} required className={inputCls} />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Category">
                    <select value={form.category} onChange={(e) => setField('category', e.target.value)} className={inputCls}>
                      {LIBRARY_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id} className="bg-white dark:bg-ink-900">{c.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Subject (optional)">
                    <input value={form.subject} onChange={(e) => setField('subject', e.target.value)} placeholder="Mathematics, History…" className={inputCls} />
                  </Field>
                </div>

                <Field label="Description">
                  <textarea value={form.description} onChange={(e) => setField('description', e.target.value)} rows={3} className={inputCls} />
                </Field>

                <Field label="Tags (comma-separated)">
                  <input value={form.tags} onChange={(e) => setField('tags', e.target.value)} placeholder="ssc, 2026, chapter1" className={inputCls} />
                </Field>

                <Field label="Thumbnail URL (optional)">
                  <input value={form.thumbnail} onChange={(e) => setField('thumbnail', e.target.value)} placeholder="https://…" className={inputCls} />
                </Field>

                <Field label="PDF file (≤5MB)">
                  <label className="flex items-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3 py-3 text-xs text-slate-700 dark:text-slate-200 hover:bg-white/[0.05] cursor-pointer">
                    <Paperclip className="h-4 w-4 text-neon-cyan" />
                    <span>{file ? file.name : 'Choose PDF…'}</span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </Field>

                {isAdmin && (
                  <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={form.isPremium}
                      onChange={(e) => setField('isPremium', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 dark:border-white/20 bg-white/10 text-neon-blue focus:ring-neon-blue/30"
                    />
                    <Crown className="h-3.5 w-3.5 text-orange-300" />
                    Mark as premium (only premium subscribers can download)
                  </label>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={close} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/[0.06]">
                    Cancel
                  </button>
                  <GradientButton type="submit" disabled={uploading}>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {isAdmin ? 'Publish' : 'Submit for review'}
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
