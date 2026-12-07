import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Loader2, CheckCircle2, XCircle, Trash2, Search, ExternalLink,
  ChevronLeft, ChevronRight, Crown, ShieldCheck, Sparkles, TrendingUp,
  Download, BookOpen, Clock, Plus, Upload, Paperclip, X
} from 'lucide-react';
import {
  adminFetchLibrary, adminFetchStats, moderateResource, deleteResource,
  uploadResource, LIBRARY_CATEGORIES
} from '../store/slices/librarySlice';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

const CATEGORY_LABEL = LIBRARY_CATEGORIES.reduce((acc, c) => { acc[c.id] = c.label; return acc; }, {});

const STATUS_STYLES = {
  pending: 'bg-orange-500/15 text-orange-300',
  approved: 'bg-emerald-500/15 text-emerald-300',
  rejected: 'bg-rose-500/15 text-rose-300'
};

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white';

const emptyForm = {
  title: '',
  description: '',
  category: 'notes',
  subject: '',
  tags: '',
  thumbnail: '',
  isPremium: false
};

export default function AdminLibrary() {
  const dispatch = useDispatch();
  const { admin, moderating, uploading } = useSelector((s) => s.library);
  const [status, setStatus] = useState('pending');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rejectFor, setRejectFor] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    dispatch(adminFetchStats());
  }, [dispatch]);

  useEffect(() => {
    dispatch(adminFetchLibrary({ page, status, category, search }));
  }, [dispatch, page, status, category, search]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const closeUpload = () => {
    setUploadOpen(false);
    setForm(emptyForm);
    setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      dispatch(addToast({ message: 'Title is required', type: 'error' }));
      return;
    }
    if (!file) {
      dispatch(addToast({ message: 'Please attach a file', type: 'error' }));
      return;
    }

    const fd = new FormData();
    fd.append('title', form.title.trim());
    fd.append('category', form.category);
    if (form.description.trim()) fd.append('description', form.description.trim());
    if (form.subject.trim()) fd.append('subject', form.subject.trim());
    if (form.tags.trim()) fd.append('tags', form.tags.trim());
    if (form.thumbnail.trim()) fd.append('thumbnail', form.thumbnail.trim());
    if (form.isPremium) fd.append('isPremium', 'true');
    fd.append('file', file);

    const action = await dispatch(uploadResource(fd));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Resource published to library', type: 'success' }));
      closeUpload();
      setStatus('approved');
      setPage(1);
      dispatch(adminFetchLibrary({ page: 1, status: 'approved', category, search }));
      dispatch(adminFetchStats());
    } else {
      dispatch(addToast({ message: action.payload || 'Upload failed', type: 'error' }));
    }
  };

  const handleApprove = async (id) => {
    const action = await dispatch(moderateResource({ id, action: 'approve' }));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Resource approved', type: 'success' }));
      dispatch(adminFetchStats());
    }
  };

  const handleReject = async () => {
    if (!rejectFor) return;
    const action = await dispatch(moderateResource({
      id: rejectFor, action: 'reject', reason: rejectReason.trim()
    }));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Resource rejected', type: 'success' }));
      setRejectFor(null);
      setRejectReason('');
      dispatch(adminFetchStats());
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resource permanently?')) return;
    const action = await dispatch(deleteResource(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Resource deleted', type: 'success' }));
      dispatch(adminFetchLibrary({ page, status, category, search }));
    }
  };

  const stats = admin.stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            <span className="text-orange-600 dark:text-orange-400">Library</span> moderation
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add resources, approve teacher uploads, manage premium content and track downloads.
          </p>
        </div>
        <GradientButton onClick={() => setUploadOpen(true)}>
          <Plus className="h-4 w-4" /> Add resource
        </GradientButton>
      </div>

      {/* Stat cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Clock}
          label="Pending review"
          value={stats?.statusCounts?.pending ?? '—'}
          accent="text-orange-300"
        />
        <StatCard
          icon={CheckCircle2}
          label="Approved"
          value={stats?.statusCounts?.approved ?? '—'}
          accent="text-emerald-300"
        />
        <StatCard
          icon={Download}
          label="Total downloads"
          value={stats?.totalDownloads ?? '—'}
          accent="text-orange-600 dark:text-orange-400"
        />
        <StatCard
          icon={TrendingUp}
          label="Last 7 days"
          value={stats?.recentDownloads ?? '—'}
          accent="text-slate-700 dark:text-slate-200"
        />
      </div>

      {/* Filters */}
      <GlassCard className="!p-4" hover={false}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search resource titles…"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-orange-400 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="" className="bg-white dark:bg-ink-900">All categories</option>
            {LIBRARY_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id} className="bg-white dark:bg-ink-900">{c.label}</option>
            ))}
          </select>
          <div className="flex gap-2">
            {['pending', 'approved', 'rejected', ''].map((s) => (
              <button
                key={s || 'all'}
                onClick={() => { setStatus(s); setPage(1); }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  status === s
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
        {admin.loading ? (
          <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" /></div>
        ) : admin.list.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">No resources match these filters.</div>
        ) : (
          <ul className="divide-y divide-white/5">
            {admin.list.map((r) => (
              <li key={r._id} className="grid gap-3 px-4 py-3 md:grid-cols-12 md:items-center md:gap-2 md:px-6">
                <div className="flex items-center gap-3 md:col-span-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <a
                      href={r.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate font-semibold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-300 inline-flex items-center gap-1"
                    >
                      {r.title}
                      <ExternalLink className="h-3 w-3 text-slate-500" />
                    </a>
                    <p className="truncate text-[10px] text-slate-500">/{r.slug}</p>
                  </div>
                </div>

                <div className="text-xs md:col-span-2">
                  <span className="rounded-full bg-white/[0.04] px-2 py-0.5 text-slate-600 dark:text-slate-300">
                    {CATEGORY_LABEL[r.category] || r.category}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10px] md:col-span-2">
                  <span className={`rounded-full px-2 py-0.5 uppercase tracking-[0.15em] ${STATUS_STYLES[r.status]}`}>
                    {r.status}
                  </span>
                  {r.isPremium && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-400 to-orange-400 px-2 py-0.5 font-bold text-ink-900">
                      <Crown className="h-3 w-3" /> Premium
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2 py-0.5 text-slate-600 dark:text-slate-300">
                    {r.uploaderRole === 'admin'
                      ? <><ShieldCheck className="h-3 w-3" /> Admin</>
                      : <><Sparkles className="h-3 w-3 text-orange-600" /> Teacher</>}
                  </span>
                </div>

                <div className="text-right font-mono text-xs text-slate-500 dark:text-slate-400 md:col-span-1">
                  <Download className="mr-1 inline h-3 w-3" /> {r.downloads}
                </div>

                <div className="flex flex-wrap justify-end gap-1 md:col-span-2">
                  {r.status !== 'approved' && (
                    <button
                      onClick={() => handleApprove(r._id)}
                      disabled={moderating}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button
                      onClick={() => { setRejectFor(r._id); setRejectReason(''); }}
                      disabled={moderating}
                      className="inline-flex items-center gap-1 rounded-lg bg-orange-500/15 px-2 py-1.5 text-[11px] font-semibold text-orange-300 hover:bg-orange-500/25"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(r._id)}
                    className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/15"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {r.status === 'rejected' && r.rejectionReason && (
                  <div className="rounded-lg bg-rose-500/5 p-2 text-[11px] text-rose-300 md:col-span-12">
                    Rejection reason: {r.rejectionReason}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {admin.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-slate-100 dark:border-white/5 py-3">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 disabled:opacity-40">
              <ChevronLeft className="h-3 w-3" /> Prev
            </button>
            <span className="rounded-full bg-white/[0.05] px-4 py-1.5 text-xs font-bold text-slate-900 dark:text-white">
              {admin.page} / {admin.totalPages}
            </span>
            <button onClick={() => setPage((p) => Math.min(admin.totalPages, p + 1))} disabled={page >= admin.totalPages}
              className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 disabled:opacity-40">
              Next <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </GlassCard>

      {/* Reject modal */}
      {rejectFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md px-4"
          >
            <GlassCard className="!p-6" hover={false}>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Reject resource</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Reason will be visible to the teacher so they can correct and resubmit.
              </p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={3}
                placeholder="Optional reason…"
                className="mt-3 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-500 focus:border-orange-400 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-white"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={() => setRejectFor(null)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={moderating}
                  className="rounded-xl bg-rose-500/20 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/30 disabled:opacity-50"
                >
                  Confirm reject
                </button>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      )}

      {/* Admin upload modal */}
      {uploadOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="my-8 w-full max-w-2xl px-4"
          >
            <GlassCard className="!p-6" hover={false}>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">Add library resource</h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Admin uploads publish instantly.</p>
                </div>
                <button
                  onClick={closeUpload}
                  className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleUpload} className="space-y-4 text-sm">
                <Field label="Title">
                  <input
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                    required
                    className={inputCls}
                  />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Category">
                    <select
                      value={form.category}
                      onChange={(e) => setField('category', e.target.value)}
                      className={inputCls}
                    >
                      {LIBRARY_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id} className="bg-white dark:bg-ink-900">{c.label}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Subject">
                    <input
                      value={form.subject}
                      onChange={(e) => setField('subject', e.target.value)}
                      placeholder="Mathematics, History..."
                      className={inputCls}
                    />
                  </Field>
                </div>

                <Field label="Description">
                  <textarea
                    value={form.description}
                    onChange={(e) => setField('description', e.target.value)}
                    rows={3}
                    className={inputCls}
                  />
                </Field>

                <Field label="Tags">
                  <input
                    value={form.tags}
                    onChange={(e) => setField('tags', e.target.value)}
                    placeholder="ssc, 2026, chapter1"
                    className={inputCls}
                  />
                </Field>

                <Field label="Thumbnail URL">
                  <input
                    value={form.thumbnail}
                    onChange={(e) => setField('thumbnail', e.target.value)}
                    placeholder="https://..."
                    className={inputCls}
                  />
                </Field>

                <Field label="File">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3 py-3 text-xs text-slate-700 dark:text-slate-200 hover:bg-white/[0.05]">
                    <Paperclip className="h-4 w-4 text-orange-600" />
                    <span className="truncate">{file ? file.name : 'Choose PDF, image, CSV or spreadsheet...'}</span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.csv,.xlsx"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </Field>

                <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={form.isPremium}
                    onChange={(e) => setField('isPremium', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 dark:border-white/20 bg-white text-orange-500 focus:ring-orange-200"
                  />
                  <Crown className="h-3.5 w-3.5 text-orange-300" />
                  Mark as premium
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeUpload}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                  >
                    Cancel
                  </button>
                  <GradientButton type="submit" disabled={uploading}>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    Publish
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

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <GlassCard className="!p-4" hover={false}>
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{label}</p>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 dark:text-white">{value}</p>
    </GlassCard>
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
