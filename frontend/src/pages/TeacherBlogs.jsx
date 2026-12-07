import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Plus, Search, Trash2, Edit, Loader2, Eye, FileText, ChevronLeft, ChevronRight
} from 'lucide-react';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05 }
  })
};

export default function TeacherBlogs() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleting, setDeleting] = useState(null);

  const fetchBlogs = async (searchVal = '', pageVal = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/teacher/blogs', {
        params: { search: searchVal, page: pageVal }
      });
      if (res.data.success) {
        setBlogs(res.data.data);
        setTotalPages(res.data.totalPages);
        setPage(pageVal);
      }
    } catch (err) {
      dispatch(addToast({ message: 'Failed to load blogs', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBlogs(search, page);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchBlogs(search, 1);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this blog? This action cannot be undone.')) return;
    setDeleting(id);
    try {
      const res = await api.delete(`/teacher/blogs/${id}`);
      if (res.data.success) {
        dispatch(addToast({ message: 'Blog deleted', type: 'success' }));
        fetchBlogs(search, page);
      }
    } catch (err) {
      dispatch(addToast({ message: 'Failed to delete blog', type: 'error' }));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      {/* Header */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">My Blogs</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create and manage your blog articles</p>
          </div>
          <Link to="/teacher/blogs/create">
            <GradientButton>
              <Plus className="h-4 w-4" /> New Blog
            </GradientButton>
          </Link>
        </div>
      </motion.div>

      {/* Search */}
      <motion.form onSubmit={handleSearch} initial="hidden" animate="show" variants={fadeUp} className="mb-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search blogs..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] py-2.5 pl-9 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-500 outline-none focus:border-neon-blue/60 focus:ring-2 focus:ring-neon-blue/15"
          />
        </div>
      </motion.form>

      {/* Blogs Table/List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-10 w-10 animate-spin text-neon-cyan" />
        </div>
      ) : blogs.length === 0 ? (
        <GlassCard className="!p-12 text-center" hover={false}>
          <FileText className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No blogs yet. Create your first article to get started!</p>
          <Link to="/teacher/blogs/create">
            <GradientButton className="mt-6">Create Blog</GradientButton>
          </Link>
        </GlassCard>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 lg:block">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 bg-white/[0.03]">
                  <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Views</th>
                  <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-bold uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {blogs.map((blog, i) => (
                  <motion.tr
                    key={blog._id}
                    custom={i}
                    variants={fadeUp}
                    initial="hidden"
                    animate="show"
                    className="border-b border-slate-100 dark:border-white/5 hover:bg-white/[0.02]"
                  >
                    <td className="px-6 py-4">
                      <p className="max-w-xs font-semibold text-slate-900 dark:text-white">{blog.title}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block rounded-full bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 capitalize">
                        {blog.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] ${
                          blog.status === 'published'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-orange-500/20 text-orange-300'
                        }`}
                      >
                        {blog.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">{blog.views || 0}</td>
                    <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">
                      {new Date(blog.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Link
                          to={`/teacher/blogs/${blog._id}/edit`}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.03] p-2 text-slate-600 dark:text-slate-300 hover:bg-white/[0.06]"
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(blog._id)}
                          disabled={deleting === blog._id}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.03] p-2 text-slate-600 dark:text-slate-300 hover:bg-rose-500/10 disabled:opacity-50"
                          title="Delete"
                        >
                          {deleting === blog._id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="grid gap-4 lg:hidden">
            {blogs.map((blog, i) => (
              <motion.div key={blog._id} custom={i} variants={fadeUp} initial="hidden" animate="show">
                <GlassCard className="!p-4" hover={false}>
                  <div className="mb-3 flex items-start justify-between">
                    <h3 className="line-clamp-2 max-w-xs font-display font-bold text-slate-900 dark:text-white">{blog.title}</h3>
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-1 text-xs font-bold uppercase tracking-[0.1em] ${
                        blog.status === 'published'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-orange-500/20 text-orange-300'
                      }`}
                    >
                      {blog.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {blog.category} • {blog.views || 0} views • {new Date(blog.createdAt).toLocaleDateString('en-IN')}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <Link
                      to={`/teacher/blogs/${blog._id}/edit`}
                      className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.03] py-2 text-center text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/[0.06]"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={() => handleDelete(blog._id)}
                      disabled={deleting === blog._id}
                      className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-2 text-slate-600 dark:text-slate-300 hover:bg-rose-500/10 disabled:opacity-50"
                    >
                      {deleting === blog._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                onClick={() => fetchBlogs(search, Math.max(1, page - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>
              <span className="rounded-full bg-white/[0.05] px-4 py-1.5 text-xs font-bold text-slate-900 dark:text-white">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => fetchBlogs(search, Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="flex items-center gap-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40"
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
