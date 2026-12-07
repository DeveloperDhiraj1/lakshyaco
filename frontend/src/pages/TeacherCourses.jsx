import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Plus, Search, Trash2, Edit, Loader2, Eye, BookOpen, ChevronLeft, ChevronRight, Video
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

const formatPrice = (price) => price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`;

export default function TeacherCourses() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [deleting, setDeleting] = useState(null);

  const fetchCourses = async (searchVal = '', pageVal = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/courses/admin/list', {
        params: { search: searchVal, page: pageVal }
      });
      if (res.data.success) {
        setCourses(res.data.data);
        setTotalPages(res.data.totalPages);
        setPage(pageVal);
      }
    } catch (err) {
      dispatch(addToast({ message: 'Failed to load courses', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses(search, page);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCourses(search, 1);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course? Students may lose access.')) return;
    setDeleting(id);
    try {
      const res = await api.delete(`/courses/${id}`);
      if (res.data.success) {
        dispatch(addToast({ message: 'Course deleted', type: 'success' }));
        fetchCourses(search, page);
      }
    } catch (err) {
      dispatch(addToast({ message: 'Failed to delete course', type: 'error' }));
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
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">My Courses</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Create and manage your teaching content</p>
          </div>
          <Link to="/teacher/courses/create">
            <GradientButton>
              <Plus className="h-4 w-4" /> New Course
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
            placeholder="Search courses..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </motion.form>

      {/* Courses Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
        </div>
      ) : courses.length === 0 ? (
        <GlassCard className="!p-12 text-center" hover={false}>
          <BookOpen className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No courses yet. Create your first course to get started!</p>
          <Link to="/teacher/courses/create">
            <GradientButton className="mt-6">Create Course</GradientButton>
          </Link>
        </GlassCard>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course, i) => (
              <motion.div key={course._id} custom={i} variants={fadeUp} initial="hidden" animate="show">
                <GlassCard className="!p-0 overflow-hidden" hover={false}>
                  <div className="relative aspect-video w-full overflow-hidden bg-gradient-to-br from-neon-blue/15 to-neon-purple/15">
                    <img src={course.thumbnail} alt={course.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 flex items-end justify-end bg-gradient-to-t from-ink-900 via-transparent p-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.1em] ${
                        course.status === 'published'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : course.status === 'draft'
                            ? 'bg-orange-500/20 text-orange-300'
                            : 'bg-slate-500/20 text-slate-600 dark:text-slate-300'
                      }`}>
                        {course.status}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 font-display font-bold text-slate-900 dark:text-white">{course.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{course.enrolledCount} students</p>
                    <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Video className="h-3 w-3 text-orange-600" />
                        {course.totalLessons || 0} lessons
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 dark:border-white/5 pt-3">
                      <span className="font-display text-sm font-bold text-orange-600 dark:text-orange-400">{formatPrice(course.price)}</span>
                      <div className="flex gap-2">
                        <Link
                          to={`/teacher/courses/${course._id}/lessons`}
                          className="inline-flex items-center gap-1 rounded-lg border border-orange-300 bg-orange-50 px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100 dark:border-orange-400/30 dark:bg-orange-400/10 dark:text-orange-300"
                          title="Manage lessons"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Lessons
                        </Link>
                        <Link
                          to={`/teacher/courses/${course._id}/edit`}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.03] p-2 text-slate-600 dark:text-slate-300 hover:bg-white/[0.06]"
                          title="Edit details"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(course._id)}
                          disabled={deleting === course._id}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.03] p-2 text-slate-600 dark:text-slate-300 hover:bg-rose-500/10 disabled:opacity-50"
                          title="Delete"
                        >
                          {deleting === course._id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                onClick={() => fetchCourses(search, Math.max(1, page - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 disabled:opacity-40"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>
              <span className="rounded-full bg-white/[0.05] px-4 py-1.5 text-xs font-bold text-slate-900 dark:text-white">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => fetchCourses(search, Math.min(totalPages, page + 1))}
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
