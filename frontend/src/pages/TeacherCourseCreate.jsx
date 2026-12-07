import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ChevronLeft, Save, Loader2, Upload, X, Play, BookOpen, Clock, Users, DollarSign
} from 'lucide-react';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import CourseDescriptionEditor, {
  containsCourseHtml,
  courseHtmlToPlainText,
  sanitizeCourseHtml
} from '../components/CourseDescriptionEditor';
import { EXAM_CATEGORIES } from '../constants/categories';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05 }
  })
};

const inputCls = 'w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white';

export default function TeacherCourseCreate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [descriptionMode, setDescriptionMode] = useState('plain');
  const [form, setForm] = useState({
    title: '',
    shortDescription: '',
    description: '',
    instructorBio: '',
    category: 'technology',
    examCategory: 'other-competitive',
    level: 'beginner',
    price: 0,
    mrp: 0,
    language: 'English',
    thumbnail: '',
    whatYouLearn: [],
    requirements: [],
    status: 'draft'
  });
  const [objectiveInput, setObjectiveInput] = useState('');
  const [requirementInput, setRequirementInput] = useState('');

  useEffect(() => {
    if (id) {
      const fetchCourse = async () => {
        try {
          const res = await api.get(`/courses/admin/${id}`);
          if (res.data.success) {
            const c = res.data.data;
            setDescriptionMode(containsCourseHtml(c.description) ? 'rich' : 'plain');
            setForm({
              title: c.title || '',
              shortDescription: c.shortDescription || '',
              description: c.description || '',
              instructorBio: c.instructorBio || '',
              category: c.category || 'technology',
              examCategory: c.examCategory || 'other-competitive',
              level: c.level || 'beginner',
              price: c.price || 0,
              mrp: c.mrp || 0,
              language: c.language || 'English',
              thumbnail: c.thumbnail || '',
              whatYouLearn: c.whatYouLearn || [],
              requirements: c.requirements || [],
              status: c.status || 'draft'
            });
          }
        } catch (err) {
          dispatch(addToast({ message: 'Failed to load course', type: 'error' }));
          navigate('/teacher/courses');
        } finally {
          setLoading(false);
        }
      };
      fetchCourse();
    }
  }, [id]);

  const setField = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const handleAddObjective = () => {
    if (objectiveInput.trim()) {
      setForm((p) => ({
        ...p,
        whatYouLearn: [...p.whatYouLearn, objectiveInput.trim()]
      }));
      setObjectiveInput('');
    }
  };

  const handleRemoveObjective = (i) => {
    setForm((p) => ({
      ...p,
      whatYouLearn: p.whatYouLearn.filter((_, idx) => idx !== i)
    }));
  };

  const handleAddRequirement = () => {
    if (requirementInput.trim()) {
      setForm((p) => ({
        ...p,
        requirements: [...p.requirements, requirementInput.trim()]
      }));
      setRequirementInput('');
    }
  };

  const handleRemoveRequirement = (i) => {
    setForm((p) => ({
      ...p,
      requirements: p.requirements.filter((_, idx) => idx !== i)
    }));
  };

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setForm((p) => ({ ...p, thumbnail: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      dispatch(addToast({ message: 'Course title is required', type: 'error' }));
      return;
    }

    const description = descriptionMode === 'plain'
      ? form.description.trim()
      : sanitizeCourseHtml(form.description);
    const descriptionText = descriptionMode === 'plain'
      ? description
      : courseHtmlToPlainText(description);
    if (!descriptionText.trim()) {
      dispatch(addToast({ message: 'Course description is required', type: 'error' }));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        description,
        instructor: form.instructor?.trim() || user?.name || 'Instructor'
      };
      const endpoint = id ? `/courses/${id}` : '/courses';
      const method = id ? 'put' : 'post';
      const res = await api[method](endpoint, payload);

      if (res.data.success) {
        dispatch(addToast({
          message: id ? 'Course updated' : 'Course created — now add your lessons',
          type: 'success'
        }));
        // After creating a fresh course, drop the teacher straight into the
        // lesson editor so they can add content right away.
        const newId = id || res.data.data?._id;
        if (!id && newId) {
          navigate(`/teacher/courses/${newId}/lessons`);
        } else {
          navigate('/teacher/courses');
        }
      }
    } catch (err) {
      dispatch(addToast({ message: 'Failed to save course', type: 'error' }));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* Header */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-8">
        <Link
          to="/teacher/courses"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:border-orange-300 hover:bg-orange-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="mt-4 font-display text-3xl font-bold text-slate-900 dark:text-white">
          {id ? 'Edit Course' : 'Create New Course'}
        </h1>
      </motion.div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <motion.div variants={fadeUp} initial="hidden" animate="show">
          <GlassCard className="!p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-slate-900 dark:text-white">Basic Information</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Course Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="Enter course title"
                  className={inputCls}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900 dark:text-white">Short course summary</label>
                <textarea
                  value={form.shortDescription}
                  onChange={(e) => setField('shortDescription', e.target.value.slice(0, 300))}
                  placeholder="A clear 1–2 line summary shown on course cards and at the top of the course page"
                  rows={2}
                  maxLength={300}
                  className={`${inputCls} resize-y`}
                />
                <p className="mt-1 text-right text-[11px] text-slate-500">{form.shortDescription.length}/300</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Course description *</label>
                <CourseDescriptionEditor
                  value={form.description}
                  onChange={(value) => setField('description', value)}
                  mode={descriptionMode}
                  onModeChange={setDescriptionMode}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-900 dark:text-white">Instructor introduction</label>
                <textarea
                  value={form.instructorBio}
                  onChange={(e) => setField('instructorBio', e.target.value)}
                  placeholder="Add a short introduction, expertise or teaching experience"
                  rows={3}
                  className={`${inputCls} resize-y`}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Topic category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setField('category', e.target.value)}
                    className={inputCls}
                  >
                    <option value="technology">Technology</option>
                    <option value="business">Business</option>
                    <option value="design">Design</option>
                    <option value="health">Health</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Level</label>
                  <select
                    value={form.level}
                    onChange={(e) => setField('level', e.target.value)}
                    className={inputCls}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Exam category</label>
                <select
                  value={form.examCategory}
                  onChange={(e) => setField('examCategory', e.target.value)}
                  className={inputCls}
                >
                  {EXAM_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setField('price', parseFloat(e.target.value) || 0)}
                  placeholder="0 for free"
                  className={inputCls}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-900 dark:text-white">Original price / MRP (₹)</label>
                  <input type="number" min="0" value={form.mrp} onChange={(e) => setField('mrp', parseFloat(e.target.value) || 0)} placeholder="Optional" className={inputCls} />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-900 dark:text-white">Course language</label>
                  <input type="text" value={form.language} onChange={(e) => setField('language', e.target.value)} placeholder="English / Hindi" className={inputCls} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">Course Thumbnail</label>
                {form.thumbnail && (
                  <div className="mb-2 flex gap-3">
                    <img src={form.thumbnail} alt="Preview" className="h-24 w-32 rounded-lg border border-slate-200 dark:border-white/10 object-cover" />
                    <button
                      type="button"
                      onClick={() => setField('thumbnail', '')}
                      className="text-sm font-semibold text-rose-400 hover:text-rose-300"
                    >
                      Change
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailUpload}
                  className="block w-full text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:rounded-lg file:border file:border-slate-200 dark:border-white/10 file:bg-white/[0.03] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-600 dark:text-slate-300 hover:file:bg-white/[0.06]"
                />
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Objectives */}
        <motion.div variants={fadeUp} initial="hidden" animate="show" custom={1}>
          <GlassCard className="!p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-slate-900 dark:text-white">Learning Objectives</h2>

            <div className="mb-4 flex gap-2">
              <input
                type="text"
                value={objectiveInput}
                onChange={(e) => setObjectiveInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddObjective())}
                placeholder="Add an objective..."
                className={inputCls}
              />
              <button
                type="button"
                onClick={handleAddObjective}
                className="rounded-xl bg-gradient-primary px-4 py-2.5 font-semibold text-slate-950 shadow-sm"
              >
                Add
              </button>
            </div>

            <div className="space-y-2">
              {form.whatYouLearn.map((obj, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-4 py-2">
                  <p className="text-sm text-slate-900 dark:text-white">{obj}</p>
                  <button
                    type="button"
                    onClick={() => handleRemoveObjective(i)}
                    className="text-slate-500 dark:text-slate-400 hover:text-rose-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Requirements */}
        <motion.div variants={fadeUp} initial="hidden" animate="show" custom={2}>
          <GlassCard className="!p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-slate-900 dark:text-white">Requirements</h2>

            <div className="mb-4 flex gap-2">
              <input
                type="text"
                value={requirementInput}
                onChange={(e) => setRequirementInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddRequirement())}
                placeholder="Add a requirement..."
                className={inputCls}
              />
              <button
                type="button"
                onClick={handleAddRequirement}
                className="rounded-xl bg-gradient-primary px-4 py-2.5 font-semibold text-slate-950 shadow-sm"
              >
                Add
              </button>
            </div>

            <div className="space-y-2">
              {form.requirements.map((req, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-4 py-2">
                  <p className="text-sm text-slate-900 dark:text-white">{req}</p>
                  <button
                    type="button"
                    onClick={() => handleRemoveRequirement(i)}
                    className="text-slate-500 dark:text-slate-400 hover:text-rose-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Status */}
        <motion.div variants={fadeUp} initial="hidden" animate="show" custom={3}>
          <GlassCard className="!p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-slate-900 dark:text-white">Status</h2>

            <div className="flex gap-4">
              {['draft', 'published'].map((status) => (
                <label key={status} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="status"
                    value={status}
                    checked={form.status === status}
                    onChange={(e) => setField('status', e.target.value)}
                    className="h-4 w-4 cursor-pointer accent-neon-cyan"
                  />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white capitalize">{status}</span>
                </label>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Buttons */}
        <motion.div variants={fadeUp} initial="hidden" animate="show" custom={4} className="flex gap-3">
          <Link to="/teacher/courses" className="flex-1">
            <button
              type="button"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] px-6 py-3 font-semibold text-slate-900 dark:text-white hover:bg-white/[0.06]"
            >
              Cancel
            </button>
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-blue-purple px-6 py-3 font-semibold text-slate-900 dark:text-white shadow-neon-blue disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> {id ? 'Update' : 'Create'} Course
              </>
            )}
          </button>
        </motion.div>
      </form>
    </div>
  );
}
