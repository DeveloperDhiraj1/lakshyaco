import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { X, Star, Loader2, Sparkles, UserRound } from 'lucide-react';
import { Button } from '../ui/button';
import api from '../../services/api';
import { addToast } from '../../store/slices/uiSlice';
import { getAvatarSrc, handleAvatarError } from '../../lib/avatar';

export default function WriteReviewModal({ isOpen, onClose }) {
  const { register, handleSubmit, watch, setValue, formState: { errors }, reset } = useForm();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const message = watch('message', '');

  const handleAiHelp = async () => {
    if (rating === 0) return dispatch(addToast({ message: 'Please select a rating first.', type: 'error' }));
    if (message.trim().length < 10) return dispatch(addToast({ message: 'Please write a short experience of at least 10 characters.', type: 'error' }));
    setAiLoading(true);
    try {
      const res = await api.post('/ai/generate-review', { reviewText: message, rating });
      if (res.data.success) {
        setValue('title', res.data.data.title, { shouldDirty: true });
        setValue('message', res.data.data.message, { shouldDirty: true, shouldValidate: true });
        dispatch(addToast({ message: 'AI improved your review. You can edit it before submitting.', type: 'success' }));
      }
    } catch (error) { dispatch(addToast({ message: error.response?.data?.message || 'AI assistance is temporarily unavailable.', type: 'error' })); }
    finally { setAiLoading(false); }
  };

  const onSubmit = async (data) => {
    if (rating === 0) return dispatch(addToast({ message: 'Please select a rating', type: 'error' }));
    setLoading(true);
    try {
      const res = await api.post('/reviews', { ...data, rating });
      if (res.data.success) {
        dispatch(addToast({ message: res.data.message, type: 'success' }));
        reset(); setRating(0); onClose();
      }
    } catch (error) { dispatch(addToast({ message: error.response?.data?.message || 'Failed to submit review', type: 'error' })); }
    finally { setLoading(false); }
  };

  if (!isOpen) return null;
  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] bg-slate-950/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative flex min-h-screen items-center justify-center p-4 sm:p-6">
          <motion.div initial={{ opacity: 0, scale: 0.96, y: 18 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 18 }} className="relative z-[61] max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
            <div className="border-b border-slate-100 bg-gradient-to-br from-indigo-50 via-white to-orange-50 px-6 pb-5 pt-6 sm:px-8">
              <button onClick={onClose} className="absolute right-4 top-4 rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-slate-800" aria-label="Close review form"><X className="h-5 w-5" /></button>
              <div className="flex items-center gap-3 pr-8"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200"><Sparkles className="h-5 w-5" /></div><div><h3 className="text-xl font-bold tracking-tight text-slate-900">Share your experience</h3><p className="mt-0.5 text-sm text-slate-500">Your feedback helps other learners.</p></div></div>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 px-6 py-6 sm:px-8">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3"><div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-indigo-600">{user?.profileImage ? <img src={getAvatarSrc(user.profileImage)} alt="" onError={handleAvatarError} className="h-full w-full object-cover" /> : <UserRound className="h-5 w-5" />}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{user?.name || 'Registered learner'}</p><p className="truncate text-xs text-slate-500">{user?.email}</p></div><span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Verified account</span></div>
              <div><label className="mb-2 block text-sm font-semibold text-slate-800">How would you rate LakshyaCo?</label><div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>{[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" onMouseEnter={() => setHoverRating(star)} onClick={() => setRating(star)} className="rounded-lg p-1 transition hover:scale-110" aria-label={`${star} star rating`}><Star className={`h-7 w-7 ${star <= (hoverRating || rating) ? 'fill-orange-400 text-orange-400' : 'text-slate-300'}`} /></button>)}<span className="ml-2 text-sm text-slate-500">{rating ? `${rating}/5` : 'Select rating'}</span></div></div>
              <div><label className="mb-2 block text-sm font-semibold text-slate-800">Review title <span className="font-normal text-slate-400">(optional)</span></label><input {...register('title')} maxLength={120} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="e.g. Great practice experience" /></div>
              <div><div className="mb-2 flex items-center justify-between"><label className="text-sm font-semibold text-slate-800">Your review</label><span className="text-xs text-slate-400">{message.length}/1200</span></div><textarea {...register('message', { required: 'Review message is required', minLength: { value: 10, message: 'Please write at least 10 characters' }, maxLength: { value: 1200, message: 'Review is too long' } })} maxLength={1200} rows={5} className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="What did you find helpful about our mock tests, courses, or live classes?" />{errors.message && <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>}</div>
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5"><div className="flex items-start gap-3"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-indigo-900">AI Review Assistant</p><p className="mt-0.5 text-xs leading-5 text-indigo-700">Write your thoughts naturally and let AI improve the title and wording.</p><button type="button" onClick={handleAiHelp} disabled={aiLoading || loading} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}{aiLoading ? 'Improving...' : 'Help me write it'}</button></div></div></div>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5"><Button type="button" variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button><Button type="submit" disabled={loading || aiLoading} className="min-w-32">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit review'}</Button></div>
            </form>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  );
}
