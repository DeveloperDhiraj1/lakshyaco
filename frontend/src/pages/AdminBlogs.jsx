import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Plus, Edit3, Trash2, Eye, EyeOff, Search, Loader2,
  X, Save, Image as ImageIcon, ChevronLeft, ChevronRight
} from 'lucide-react';
import {
  adminFetchBlogs,
  adminFetchBlog,
  createBlog,
  updateBlog,
  togglePublishBlog,
  deleteBlog,
  clearAdminCurrent
} from '../store/slices/blogSlice';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

const emptyForm = {
  title: '',
  slug: '',
  excerpt: '',
  category: '',
  thumbnail: '',
  tags: '',
  metaTitle: '',
  metaDescription: '',
  content: '',
  isPublished: false
};

export default function AdminBlogs() {
  const dispatch = useDispatch();
  const { admin } = useSelector((s) => s.blogs);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    dispatch(adminFetchBlogs({ page, search, status: statusFilter }));
  }, [dispatch, page, search, statusFilter]);

  useEffect(() => {
    if (editingId && admin.current && admin.current._id === editingId) {
      setForm({
        title: admin.current.title || '',
        slug: admin.current.slug || '',
        excerpt: admin.current.excerpt || '',
        category: admin.current.category || '',
        thumbnail: admin.current.thumbnail || '',
        tags: (admin.current.tags || []).join(', '),
        metaTitle: admin.current.metaTitle || '',
        metaDescription: admin.current.metaDescription || '',
        content: admin.current.content || '',
        isPublished: !!admin.current.isPublished
      });
    }
  }, [editingId, admin.current]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setEditorOpen(true);
  };

  const openEdit = (id) => {
    setEditingId(id);
    setForm(emptyForm);
    dispatch(adminFetchBlog(id));
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    dispatch(clearAdminCurrent());
  };

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim() || !form.category.trim()) {
      dispatch(addToast({ message: 'Title, content and category are required', type: 'error' }));
      return;
    }
    const payload = {
      ...form,
      tags: form.tags
    };
    const action = editingId
      ? await dispatch(updateBlog({ id: editingId, payload }))
      : await dispatch(createBlog(payload));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({
        message: editingId ? 'Blog updated' : 'Blog created',
        type: 'success'
      }));
      closeEditor();
      dispatch(adminFetchBlogs({ page, search, status: statusFilter }));
    } else {
      dispatch(addToast({ message: action.payload || 'Save failed', type: 'error' }));
    }
  };

  const handleToggle = async (id) => {
    const action = await dispatch(togglePublishBlog(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Status updated', type: 'success' }));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this blog permanently?')) return;
    const action = await dispatch(deleteBlog(id));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Blog deleted', type: 'success' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">
            <span className="text-gradient">Blog</span> management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">Create, edit and publish articles for the public blog.</p>
        </div>
        <GradientButton onClick={openCreate}>
          <Plus className="h-4 w-4" /> New Blog
        </GradientButton>
      </div>

      <GlassCard className="!p-4" hover={false}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search titles..."
              className="w-full rounded-xl border border-border bg-card py-2 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-neon-blue/60 focus:ring-2 focus:ring-neon-blue/15"
            />
          </div>
          <div className="flex gap-2">
            {['', 'published', 'draft'].map((s) => (
              <button
                key={s || 'all'}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === s
                    ? 'bg-gradient-blue-purple text-slate-900 dark:text-white shadow-neon-blue'
                    : 'border border-border bg-card text-muted-foreground hover:bg-muted'
                }`}
              >
                {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        <div className="grid grid-cols-12 border-b border-border bg-muted/30 px-6 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
          <div className="col-span-5">Title</div>
          <div className="col-span-2">Category</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1 text-right">Views</div>
          <div className="col-span-2 text-right">Actions</div>
        </div>

        {admin.loading ? (
          <div className="py-20 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-neon-cyan" />
          </div>
        ) : admin.list.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">No blogs yet. Create the first one.</div>
        ) : (
          <div className="divide-y divide-border">
            {admin.list.map((b) => (
              <div key={b._id} className="grid grid-cols-12 items-center gap-2 px-6 py-3 text-sm transition hover:bg-muted">
                <div className="col-span-5">
                  <p className="font-semibold text-foreground line-clamp-1">{b.title}</p>
                  <p className="text-[10px] text-muted-foreground">/{b.slug}</p>
                </div>
                <div className="col-span-2 text-xs text-muted-foreground">{b.category}</div>
                <div className="col-span-2">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] ${
                    b.isPublished
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-orange-500/10 text-orange-400'
                  }`}>
                    {b.isPublished ? 'Live' : 'Draft'}
                  </span>
                </div>
                <div className="col-span-1 text-right font-mono text-xs text-muted-foreground">{b.views}</div>
                <div className="col-span-2 flex justify-end gap-1">
                  <button
                    onClick={() => handleToggle(b._id)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    title={b.isPublished ? 'Unpublish' : 'Publish'}
                  >
                    {b.isPublished ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => openEdit(b._id)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    title="Edit"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(b._id)}
                    className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {admin.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 border-t border-border py-3">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground disabled:opacity-40"
            >
              <ChevronLeft className="h-3 w-3" /> Prev
            </button>
            <span className="rounded-full bg-muted px-4 py-1.5 text-xs font-bold text-foreground">
              {admin.page} / {admin.totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(admin.totalPages, p + 1))}
              disabled={page >= admin.totalPages}
              className="flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground disabled:opacity-40"
            >
              Next <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        )}
      </GlassCard>

      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="my-8 w-full max-w-3xl px-4"
          >
            <GlassCard className="!p-6" hover={false}>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">
                  {editingId ? 'Edit Blog' : 'Create Blog'}
                </h2>
                <button onClick={closeEditor} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 text-sm">
                <Field label="Title">
                  <input
                    value={form.title}
                    onChange={(e) => setField('title', e.target.value)}
                    required
                    className={inputCls}
                  />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Slug (optional — auto from title)">
                    <input
                      value={form.slug}
                      onChange={(e) => setField('slug', e.target.value)}
                      placeholder="how-to-crack-ssc-cgl"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Category">
                    <input
                      value={form.category}
                      onChange={(e) => setField('category', e.target.value)}
                      required
                      placeholder="SSC, Railway, Career Tips..."
                      className={inputCls}
                    />
                  </Field>
                </div>

                <Field label="Thumbnail URL">
                  <div className="relative">
                    <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      value={form.thumbnail}
                      onChange={(e) => setField('thumbnail', e.target.value)}
                      placeholder="https://..."
                      className={`${inputCls} pl-9`}
                    />
                  </div>
                </Field>

                <Field label="Excerpt (shown in listings)">
                  <textarea
                    value={form.excerpt}
                    onChange={(e) => setField('excerpt', e.target.value)}
                    rows={2}
                    className={inputCls}
                  />
                </Field>

                <Field label="Content (Markdown or HTML)">
                  <textarea
                    value={form.content}
                    onChange={(e) => setField('content', e.target.value)}
                    required
                    rows={10}
                    placeholder="## Heading\n\nParagraph with **bold** and `code`...\n\n- bullet\n- list"
                    className={`${inputCls} font-mono text-xs`}
                  />
                </Field>

                <Field label="Tags (comma-separated)">
                  <input
                    value={form.tags}
                    onChange={(e) => setField('tags', e.target.value)}
                    placeholder="ssc, strategy, 2026"
                    className={inputCls}
                  />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Meta Title (SEO)">
                    <input
                      value={form.metaTitle}
                      onChange={(e) => setField('metaTitle', e.target.value)}
                      maxLength={70}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Meta Description (SEO)">
                    <input
                      value={form.metaDescription}
                      onChange={(e) => setField('metaDescription', e.target.value)}
                      maxLength={160}
                      className={inputCls}
                    />
                  </Field>
                </div>

                <label className="flex items-center gap-2 text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setField('isPublished', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 dark:border-white/20 bg-white/10 text-neon-blue focus:ring-neon-blue/30"
                  />
                  Publish immediately
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeEditor}
                    className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <GradientButton type="submit" disabled={admin.saving}>
                    {admin.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {editingId ? 'Save changes' : 'Create blog'}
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

const inputCls = 'w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-neon-blue/60 focus:ring-2 focus:ring-neon-blue/15';

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
