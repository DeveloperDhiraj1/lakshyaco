import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Play, Pause, Lock, CheckCircle2, Loader2, ArrowLeft, BookOpen,
  ChevronDown, Volume2, VolumeX, Maximize, SkipBack, SkipForward, Sparkles,
  Menu, X
} from 'lucide-react';
import {
  fetchCourseBySlug,
  clearCurrentCourse
} from '../store/slices/courseSlice';
import { markLessonComplete } from '../store/slices/lessonSlice';
import { addToast } from '../store/slices/uiSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import CourseExtras from '../components/CourseExtras';
import { parseVideoSource } from '../utils/videoEmbed';

const formatDuration = (sec) => {
  if (!sec || isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

export default function CoursePlayer() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const playerWrapRef = useRef(null);

  const { current: course, currentLessons: lessons, hasPurchased, detailLoading } = useSelector((s) => s.courses);
  const { user } = useSelector((s) => s.auth);

  const [activeLessonId, setActiveLessonId] = useState(null);
  const [completed, setCompleted] = useState([]);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoError, setVideoError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 1024;
  });

  useEffect(() => {
    dispatch(fetchCourseBySlug(slug));
    return () => dispatch(clearCurrentCourse());
  }, [dispatch, slug]);

  useEffect(() => {
    if (!lessons || lessons.length === 0) return;
    if (!activeLessonId) {
      // pick first accessible lesson
      const first = lessons.find((l) => !l.locked) || lessons[0];
      if (first) setActiveLessonId(first._id);
    }
  }, [lessons, activeLessonId]);

  // Block guests / non-purchased users (admins implicitly have hasPurchased=true)
  useEffect(() => {
    if (detailLoading || !course) return;
    if (!hasPurchased && course.price > 0) {
      dispatch(addToast({ message: 'Purchase required to access this course', type: 'info' }));
      navigate(`/courses/${slug}`, { replace: true });
    }
  }, [hasPurchased, course, detailLoading, dispatch, navigate, slug]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l._id === activeLessonId) || null,
    [lessons, activeLessonId]
  );

  const videoSource = useMemo(
    () => parseVideoSource(activeLesson?.videoUrl),
    [activeLesson]
  );

  const grouped = useMemo(() => {
    return lessons.reduce((acc, l) => {
      const key = l.section || 'Lessons';
      (acc[key] ||= []).push(l);
      return acc;
    }, {});
  }, [lessons]);

  const handleSelect = (lesson) => {
    if (lesson.locked) {
      dispatch(addToast({ message: 'This lesson is locked. Complete your purchase to unlock.', type: 'info' }));
      return;
    }
    setActiveLessonId(lesson._id);
    setProgress(0);
    setPlaying(false);
    setVideoError(null);
  };

  const handleVideoError = () => {
    setPlaying(false);
    setVideoError({
      message: 'Video could not be loaded',
      hint: 'The file may be private, expired or in an unsupported format. If this is a Google Drive link, make sure sharing is set to "Anyone with the link can view". If it is an mp4 URL, confirm it is publicly accessible.'
    });
  };

  const handleTogglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setPlaying(true);
    } else {
      videoRef.current.pause();
      setPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setProgress(videoRef.current.currentTime);
    setDuration(videoRef.current.duration || 0);
  };

  const handleSeek = (e) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    videoRef.current.currentTime = pct * (videoRef.current.duration || 0);
  };

  const handleSkip = (delta) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(
      (videoRef.current.duration || 0),
      videoRef.current.currentTime + delta
    ));
  };

  const handleFullscreen = () => {
    const el = playerWrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };

  const handleEnded = async () => {
    setPlaying(false);
    if (!activeLesson || completed.includes(activeLesson._id)) return;
    const action = await dispatch(markLessonComplete(activeLesson._id));
    if (action.type.endsWith('/fulfilled')) {
      setCompleted((prev) => [...prev, activeLesson._id]);
      dispatch(addToast({ message: 'Lesson marked complete', type: 'success' }));
      // Auto-advance
      const idx = lessons.findIndex((l) => l._id === activeLesson._id);
      const next = lessons.slice(idx + 1).find((l) => !l.locked);
      if (next) setActiveLessonId(next._id);
    }
  };

  const handleManualComplete = async () => {
    if (!activeLesson) return;
    const action = await dispatch(markLessonComplete(activeLesson._id));
    if (action.type.endsWith('/fulfilled')) {
      setCompleted((prev) => prev.includes(activeLesson._id) ? prev : [...prev, activeLesson._id]);
      dispatch(addToast({ message: 'Marked complete', type: 'success' }));
    }
  };

  if (detailLoading || !course) {
    return (
      <div className="relative min-h-screen">
        <div className="relative z-10 flex h-screen items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
        </div>
      </div>
    );
  }

  const totalLessons = lessons.length;
  const completedCount = completed.length;
  const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
      <Seo title={course?.title ? `${course.title} — Player` : 'Course player'} noindex />
      <div className="relative z-10 flex min-h-screen">
        {/* DESKTOP SIDEBAR */}
        <aside className={`${sidebarOpen ? 'w-80' : 'w-0'} hidden shrink-0 border-r border-slate-100 dark:border-white/5 bg-white/80 dark:bg-ink-900/80 backdrop-blur-xl transition-all duration-300 lg:flex lg:flex-col`}>
          {sidebarOpen && (
            <>
              <div className="border-b border-slate-100 dark:border-white/5 p-4">
                <Link to={`/courses/${slug}`} className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
                  <ArrowLeft className="h-3 w-3" /> Back to course
                </Link>
                <h2 className="mt-2 font-display text-base font-bold leading-snug text-slate-900 dark:text-white line-clamp-2">{course.title}</h2>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-primary transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                  {completedCount}/{totalLessons} lessons · {pct}%
                </p>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {Object.entries(grouped).map(([section, items]) => (
                  <SidebarSection
                    key={section}
                    section={section}
                    lessons={items}
                    activeId={activeLessonId}
                    completed={completed}
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            </>
          )}
        </aside>

        {/* MOBILE DRAWER */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col border-r border-slate-200 dark:border-white/10 bg-white/95 dark:bg-ink-900/95 backdrop-blur-xl"
            >
              <div className="border-b border-slate-100 dark:border-white/5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Link to={`/courses/${slug}`} className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
                    <ArrowLeft className="h-3 w-3" /> Back to course
                  </Link>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-white/10 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <h2 className="mt-2 font-display text-base font-bold leading-snug text-slate-900 dark:text-white line-clamp-2">{course.title}</h2>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-primary transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                  {completedCount}/{totalLessons} lessons · {pct}%
                </p>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {Object.entries(grouped).map(([section, items]) => (
                  <SidebarSection
                    key={section}
                    section={section}
                    lessons={items}
                    activeId={activeLessonId}
                    completed={completed}
                    onSelect={(l) => { handleSelect(l); setSidebarOpen(false); }}
                  />
                ))}
              </div>
            </motion.aside>
          </div>
        )}

        {/* MAIN */}
        <main className="min-w-0 flex-1">
          {/* Topbar */}
          <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-slate-200 bg-white/95 px-3 py-3 backdrop-blur-xl sm:gap-3 md:px-6 dark:border-white/5 dark:bg-slate-950/95">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-orange-300 hover:bg-orange-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
              title="Toggle lessons"
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <Link to={`/courses/${slug}`} className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] p-2 text-slate-600 dark:text-slate-300 hover:bg-white/[0.08] lg:hidden" title="Back">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] text-slate-500 sm:text-xs">{course.title}</p>
              <h1 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {activeLesson?.title || 'Select a lesson'}
              </h1>
            </div>
            <Link to="/my-courses" className="hidden rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/[0.08] sm:inline-flex">
              My courses
            </Link>
          </header>

          <div className="p-3 sm:p-4 md:p-6 lg:p-8">
            {/* Video player */}
            <div ref={playerWrapRef} className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-black">
              {activeLesson && activeLesson.videoUrl && videoSource.type === 'iframe' ? (
                // YouTube / Google Drive / Vimeo / Loom — uses their native controls
                <iframe
                  key={videoSource.src}
                  src={videoSource.src}
                  title={activeLesson.title}
                  className="h-full w-full"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : activeLesson && activeLesson.videoUrl && videoSource.type === 'video' ? (
                <>
                  {videoError ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                      <Lock className="h-10 w-10 text-rose-400" />
                      <p className="font-display text-base font-bold text-slate-900 dark:text-white">{videoError.message}</p>
                      <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">{videoError.hint}</p>
                      <a
                        href={activeLesson.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/[0.08]"
                      >
                        Open URL in new tab
                      </a>
                    </div>
                  ) : (
                    <video
                      ref={videoRef}
                      src={videoSource.src}
                      poster={activeLesson.thumbnail || course.thumbnail}
                      className="h-full w-full object-contain"
                      muted={muted}
                      playsInline
                      onTimeUpdate={handleTimeUpdate}
                      onLoadedMetadata={handleTimeUpdate}
                      onEnded={handleEnded}
                      onClick={handleTogglePlay}
                      onError={handleVideoError}
                    />
                  )}
                  {/* Custom controls (native video only) */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <div
                      onClick={handleSeek}
                      className="pointer-events-auto h-1.5 w-full cursor-pointer overflow-hidden rounded-full bg-white/15"
                    >
                      <div
                        className="h-full rounded-full bg-gradient-blue-purple shadow-neon-blue"
                        style={{ width: duration > 0 ? `${(progress / duration) * 100}%` : '0%' }}
                      />
                    </div>
                    <div className="pointer-events-auto mt-3 flex items-center gap-3 text-slate-900 dark:text-white">
                      <button onClick={() => handleSkip(-10)} title="Back 10s" className="rounded-lg p-1.5 hover:bg-white/10">
                        <SkipBack className="h-4 w-4" />
                      </button>
                      <button onClick={handleTogglePlay} className="rounded-full bg-gradient-blue-purple p-2 shadow-neon-blue">
                        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button onClick={() => handleSkip(10)} title="Forward 10s" className="rounded-lg p-1.5 hover:bg-white/10">
                        <SkipForward className="h-4 w-4" />
                      </button>
                      <button onClick={() => setMuted((m) => !m)} className="rounded-lg p-1.5 hover:bg-white/10">
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                      </button>
                      <span className="ml-2 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {formatDuration(progress)} / {formatDuration(duration)}
                      </span>
                      <button onClick={handleFullscreen} className="ml-auto rounded-lg p-1.5 hover:bg-white/10">
                        <Maximize className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              ) : activeLesson?.locked ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <Lock className="h-10 w-10 text-slate-500" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">This lesson is locked</p>
                  <Link to={`/courses/${slug}/purchase`} className="rounded-full bg-gradient-blue-purple px-5 py-2 text-xs font-bold text-slate-900 dark:text-white shadow-neon-blue">
                    Unlock course
                  </Link>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <BookOpen className="h-10 w-10 text-slate-500" />
                  <p className="text-sm text-slate-600 dark:text-slate-300">Select a lesson from the sidebar to start learning</p>
                </div>
              )}
            </div>

            {/* Lesson body */}
            {activeLesson && (
              <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 lg:grid-cols-[1.4fr_1fr]">
                <GlassCard className="!p-6" hover={false}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neon-cyan">{activeLesson.section}</p>
                      <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">{activeLesson.title}</h2>
                    </div>
                    <button
                      onClick={handleManualComplete}
                      disabled={completed.includes(activeLesson._id)}
                      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                        completed.includes(activeLesson._id)
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'border border-slate-200 dark:border-white/10 bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-white/[0.08]'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {completed.includes(activeLesson._id) ? 'Completed' : 'Mark complete'}
                    </button>
                  </div>
                  {activeLesson.description && (
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600 dark:text-slate-300">{activeLesson.description}</p>
                  )}
                </GlassCard>

                <GlassCard className="!p-6" hover={false}>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                    <Sparkles className="h-3.5 w-3.5 text-neon-purple" /> Resources
                  </div>
                  {activeLesson.resources?.length > 0 ? (
                    <ul className="mt-3 space-y-2 text-sm">
                      {activeLesson.resources.map((r) => (
                        <li key={r.url}>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-white/[0.06]"
                          >
                            <span>{r.label || r.url}</span>
                            <span className="text-xs text-neon-cyan">Open</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">No downloadable resources for this lesson.</p>
                  )}
                </GlassCard>
              </div>
            )}

            {/* Notes / Comments / Support */}
            {activeLesson && (
              <div className="mt-4 sm:mt-6">
                <CourseExtras courseId={course._id} lessonId={activeLesson._id} />
              </div>
            )}

            {/* Mobile lesson list */}
            <div className="mt-6 lg:hidden">
              <GlassCard className="!p-0 overflow-hidden" hover={false}>
                <div className="border-b border-slate-100 dark:border-white/5 p-4">
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white">Lessons</p>
                  <p className="text-[10px] uppercase tracking-[0.15em] text-slate-500">{completedCount}/{totalLessons} · {pct}% complete</p>
                </div>
                <div className="divide-y divide-white/5">
                  {lessons.map((l) => {
                    const isActive = activeLessonId === l._id;
                    const isComplete = completed.includes(l._id);
                    return (
                      <button
                        key={l._id}
                        onClick={() => handleSelect(l)}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition ${
                          isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          isComplete ? 'bg-emerald-500/15 text-emerald-400'
                          : l.locked ? 'bg-white/[0.04] text-slate-500'
                          : 'bg-neon-blue/15 text-neon-cyan'
                        }`}>
                          {isComplete ? <CheckCircle2 className="h-3.5 w-3.5" />
                          : l.locked ? <Lock className="h-3.5 w-3.5" />
                          : <Play className="h-3.5 w-3.5" />}
                        </div>
                        <span className={`min-w-0 flex-1 truncate ${isActive ? 'text-slate-900 dark:text-white font-semibold' : 'text-slate-600 dark:text-slate-300'}`}>
                          {l.title}
                        </span>
                        <span className="text-[10px] text-slate-500">{formatDuration(l.duration)}</span>
                      </button>
                    );
                  })}
                </div>
              </GlassCard>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

function SidebarSection({ section, lessons, activeId, completed, onSelect }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-100 dark:border-white/5 bg-white/[0.02]">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-bold uppercase tracking-[0.15em] text-slate-600 dark:text-slate-300 hover:bg-white/[0.04]"
      >
        <span>{section}</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="space-y-0.5 p-1">
          {lessons.map((l) => {
            const isActive = activeId === l._id;
            const isComplete = completed.includes(l._id);
            return (
              <button
                key={l._id}
                onClick={() => onSelect(l)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs transition ${
                  isActive
                    ? 'bg-white/[0.08] text-slate-900 dark:text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                  isComplete ? 'bg-emerald-500/15 text-emerald-400'
                  : l.locked ? 'bg-white/[0.04] text-slate-500'
                  : 'bg-neon-blue/15 text-neon-cyan'
                }`}>
                  {isComplete ? <CheckCircle2 className="h-3 w-3" />
                  : l.locked ? <Lock className="h-3 w-3" />
                  : <Play className="h-3 w-3" />}
                </div>
                <span className="min-w-0 flex-1 truncate">{l.title}</span>
                <span className="text-[9px] text-slate-500">{formatDuration(l.duration)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
