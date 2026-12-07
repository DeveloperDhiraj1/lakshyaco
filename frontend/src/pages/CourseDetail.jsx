import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Clock, Users, BookOpen, Lock, Play, CheckCircle2,
  GraduationCap, Loader2, ChevronDown, Video,
  LayoutDashboard, ArrowRight, ListChecks, Sparkles
} from 'lucide-react';
import {
  fetchCourseBySlug,
  clearCurrentCourse
} from '../store/slices/courseSlice';
import { addToast } from '../store/slices/uiSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import LanguageSelector from '../components/ui/LanguageSelector';
import { useLanguagePreference } from '../hooks/useLanguagePreference';
import { parseVideoSource } from '../utils/videoEmbed';
import logo from '../assets/logo.png';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import { resolveImageUrl, fallbackImage } from '../utils/imageUrl';
import { examCategoryLabel } from '../constants/categories';
import { CourseDescriptionContent } from '../components/CourseDescriptionEditor';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=80';

const formatPrice = (price) => price === 0 ? 'Free' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);
const formatDuration = (sec) => {
  if (!sec) return '—';
  const m = Math.round(sec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
};

export default function CourseDetail() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: course, currentLessons: lessons, hasPurchased, detailLoading } = useSelector((s) => s.courses);
  const { token } = useSelector((s) => s.auth);
  const [language, setLanguage] = useLanguagePreference('en');

  const [previewLesson, setPreviewLesson] = useState(null);

  useEffect(() => {
    dispatch(fetchCourseBySlug(slug));
    return () => dispatch(clearCurrentCourse());
  }, [dispatch, slug]);

  const courseJsonLd = course ? {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.description || course.shortDescription || `${course.title} — online course on LakshyaCo`,
    provider: {
      '@type': 'EducationalOrganization',
      name: 'LakshyaCo',
      sameAs: typeof window !== 'undefined' ? window.location.origin : 'https://lakshyaco.app'
    },
    inLanguage: course.language || 'en',
    ...(course.instructor && { instructor: { '@type': 'Person', name: course.instructor } }),
    ...(course.thumbnail && { image: course.thumbnail }),
    ...(typeof course.rating === 'number' && course.totalRatings > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: course.rating,
        ratingCount: course.totalRatings
      }
    }),
    ...(typeof course.price === 'number' && {
      offers: {
        '@type': 'Offer',
        price: course.price,
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock'
      }
    })
  } : null;

  const handleBuy = () => {
    if (!token) {
      dispatch(addToast({ message: 'Please log in to purchase this course', type: 'info' }));
      navigate('/login', { state: { from: `/courses/${slug}/purchase` } });
      return;
    }
    navigate(`/courses/${slug}/purchase`);
  };

  const handleStart = () => navigate(`/learn/${slug}`);

  // Group lessons by section
  const grouped = lessons.reduce((acc, l) => {
    const key = l.section || 'Lessons';
    if (!acc[key]) acc[key] = [];
    acc[key].push(l);
    return acc;
  }, {});
  const courseDurationSeconds = Number(course?.duration) > 0
    ? Number(course.duration) * 3600
    : lessons.reduce((total, lesson) => total + (Number(lesson.duration) || 0), 0);
  const courseDurationLabel = courseDurationSeconds > 0 ? formatDuration(courseDurationSeconds) : null;

  if (detailLoading) {
    return (
      <div className="relative min-h-screen">
        <div className="relative z-10 flex h-screen items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
        </div>
        <LakshyaCoFooter />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="relative min-h-screen">
        <div className="relative z-10 flex h-screen flex-col items-center justify-center gap-4">
          <p className="text-slate-500 dark:text-slate-400">Course not found.</p>
          <Link to="/courses" className="text-neon-cyan">Browse all courses →</Link>
        </div>
        <LakshyaCoFooter />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-white">
      <Seo
        title={course.title}
        description={course.shortDescription || course.description?.slice(0, 160) || `${course.title} — by ${course.instructor || 'LakshyaCo'}. Premium online course for competitive exam prep.`}
        image={course.thumbnail}
        type="article"
        jsonLd={courseJsonLd}
      />
      <div className="relative z-10">
        <header className="sticky top-0 z-30 border-b border-slate-100 dark:border-white/5 bg-white/70 dark:bg-ink-900/70 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-3 md:px-8">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <img src={logo} alt="LakshyaCo" className="h-8 w-8 rounded-full" />
              <span className="hidden font-display text-sm font-bold sm:inline">LakshyaCo</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-sm">
              <LanguageSelector value={language} onChange={setLanguage} />
              <Link to="/courses" className="text-slate-600 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-400">Courses</Link>
              <Link to="/live-classes" className="hidden text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white sm:inline">Live</Link>
              {token ? (
                <Link to="/dashboard" className="inline-flex items-center gap-1 rounded-full bg-gradient-blue-purple px-3 py-1.5 text-[11px] font-semibold text-slate-900 dark:text-white shadow-neon-blue sm:px-4 sm:text-xs">
                  <LayoutDashboard className="h-3 w-3" />
                  <span className="hidden sm:inline">{language === 'hi' ? 'डैशबोर्ड' : 'Dashboard'}</span>
                </Link>
              ) : (
                <Link to="/login" className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white">{language === 'hi' ? 'लॉगिन' : 'Login'}</Link>
              )}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:pb-16 md:px-8 md:pt-9">
          <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Link to="/courses" className="transition hover:text-orange-700 dark:hover:text-orange-400">Courses</Link>
            <span aria-hidden="true">/</span>
            <span className="max-w-[65vw] truncate text-slate-800 dark:text-slate-200">{course.title}</span>
          </nav>
          {/* HERO */}
          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)] lg:gap-10">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-1">
                <GraduationCap className="h-3 w-3 text-orange-600" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-700 dark:text-slate-200">
                  {course.category} · {course.level}
                </span>
              </div>
              <h1 className="mt-5 max-w-4xl font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-950 dark:text-white sm:text-4xl md:text-5xl">
                {course.title}
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300 sm:text-lg sm:leading-8">
                {course.shortDescription || course.description?.split(/\r?\n/).find((line) => line.trim()) || 'A focused learning path designed to help you prepare with confidence.'}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs sm:gap-5 sm:text-sm">
                {course.enrolledCount > 0 && <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400"><Users className="h-4 w-4 text-orange-600" /> {course.enrolledCount.toLocaleString('en-IN')} learners</span>}
                {courseDurationLabel && <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400"><Clock className="h-4 w-4" /> {courseDurationLabel} of learning</span>}
                <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <BookOpen className="h-4 w-4" /> {lessons.length || course.totalLessons || 0} lessons
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {course.examCategory && <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-[11px] font-semibold text-orange-900 dark:border-orange-400/20 dark:bg-orange-400/10 dark:text-orange-200">{examCategoryLabel(course.examCategory)}</span>}
                {course.tags?.slice(0, 3).map((tag) => <span key={tag} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">{tag}</span>)}
              </div>

              <div className="mt-7 flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <img
                  src={course.instructorAvatar}
                  alt={course.instructor}
                  className="h-14 w-14 shrink-0 rounded-2xl bg-orange-50 object-cover ring-1 ring-slate-200 dark:ring-white/10"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">{language === 'hi' ? 'शिक्षक' : 'Instructor'}</p>
                  <p className="mt-1 font-display text-base font-bold text-slate-950 dark:text-white">{course.instructor || 'LakshyaCo educator'}</p>
                  {course.instructorBio && (
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">{course.instructorBio}</p>
                  )}
                </div>
              </div>
              <div className="mt-7 hidden gap-2 sm:flex">
                <a href="#curriculum" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"><BookOpen className="h-4 w-4" /> Explore curriculum</a>
                <a href="#course-overview" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-orange-800 transition hover:bg-orange-50 dark:text-orange-300 dark:hover:bg-orange-400/10"><ArrowRight className="h-4 w-4" /> Course overview</a>
              </div>
            </div>

            {/* Pricing card (sticky on desktop, full-width above fold on mobile) */}
            <div className="lg:sticky lg:top-20 lg:self-start">
              <div className="relative">
                <GlassCard className="relative !p-0 overflow-hidden border-orange-200 shadow-xl shadow-orange-900/5 dark:border-orange-400/20" hover={false}>
                  <div className="relative aspect-video overflow-hidden">
                    <img
                      src={resolveImageUrl(course.thumbnail || course.thumbnailUrl, DEFAULT_THUMB)}
                      onError={(e) => fallbackImage(e, DEFAULT_THUMB)}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                  </div>
                  <div className="p-6">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-4xl font-bold text-orange-600 dark:text-orange-400">
                        {formatPrice(course.price)}
                      </span>
                      {course.mrp > 0 && course.mrp > course.price && (
                        <>
                          <span className="text-sm text-slate-500 line-through">{formatPrice(course.mrp)}</span>
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-300">
                            {Math.round(((course.mrp - course.price) / course.mrp) * 100)}% off
                          </span>
                        </>
                      )}
                    </div>

                    {hasPurchased ? (
                      <GradientButton onClick={handleStart} className="!mt-5 !w-full">
                        <Play className="h-4 w-4" /> {language === 'hi' ? 'सीखना जारी रखें' : 'Continue learning'}
                      </GradientButton>
                    ) : (
                      <GradientButton onClick={handleBuy} className="!mt-5 !w-full">
                        {course.price === 0 ? <>{language === 'hi' ? 'मुफ्त नामांकन' : 'Enroll free'} <ArrowRight className="h-4 w-4" /></> : <>{language === 'hi' ? 'यह कोर्स खरीदें' : 'Buy this course'} <ArrowRight className="h-4 w-4" /></>}
                      </GradientButton>
                    )}

                    <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/5">
                      <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Course includes</p>
                      <ul className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                        <li className="flex items-center gap-2"><Video className="h-4 w-4 text-orange-600" />{courseDurationLabel || 'Self-paced course'}</li>
                        <li className="flex items-center gap-2"><ListChecks className="h-4 w-4 text-orange-600" />{lessons.length || course.totalLessons || 0} structured lessons</li>
                        {course.language && <li className="flex items-center gap-2"><GraduationCap className="h-4 w-4 text-orange-600" />Taught in {course.language}</li>}
                        {course.enrolledCount > 0 && <li className="flex items-center gap-2"><Users className="h-4 w-4 text-orange-600" />Join {course.enrolledCount.toLocaleString('en-IN')} learners</li>}
                      </ul>
                    </div>
                  </div>
                </GlassCard>
              </div>
            </div>
          </div>

          {/* WHAT YOU'LL LEARN */}
          {course.whatYouLearn?.length > 0 && (
            <section id="what-you-learn" className="mt-14 scroll-mt-24">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-800 dark:text-orange-300">Learning outcomes</p>
              <h2 className="font-display text-2xl font-bold">{language === 'hi' ? 'आप क्या सीखेंगे' : "What you'll learn"}</h2>
              <GlassCard className="mt-4 !p-5 sm:!p-7" hover={false}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {course.whatYouLearn.map((p, index) => (
                    <li key={`${p}-${index}`} className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:bg-white/[0.03] dark:text-slate-200">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </section>
          )}

          {/* CURRICULUM */}
          <section id="curriculum" className="mt-14 scroll-mt-24">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-800 dark:text-orange-300">Inside the course</p>
            <div className="flex items-end justify-between">
              <h2 className="font-display text-2xl font-bold">{language === 'hi' ? 'पाठ्यक्रम' : 'Curriculum'}</h2>
              <p className="text-xs text-slate-500">{lessons.length} {language === 'hi' ? 'पाठ' : 'lessons'}</p>
            </div>
            <div className="mt-4 space-y-3">
              {Object.entries(grouped).map(([section, items]) => (
                <CurriculumSection
                  key={section}
                  section={section}
                  lessons={items}
                  hasPurchased={hasPurchased}
                  onPreview={setPreviewLesson}
                />
              ))}
              {lessons.length === 0 && (
                <GlassCard className="!p-8 text-center text-sm text-slate-500 dark:text-slate-400" hover={false}>
                  {language === 'hi' ? 'पाठ्यक्रम तैयार किया जा रहा है। जल्द वापस देखें।' : 'Curriculum is being prepared. Check back soon.'}
                </GlassCard>
              )}
            </div>
          </section>

          {/* REQUIREMENTS */}
          {course.requirements?.length > 0 && (
            <section className="mt-14">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-800 dark:text-orange-300">Before you begin</p>
              <h2 className="font-display text-2xl font-bold">{language === 'hi' ? 'आवश्यकताएँ' : 'Requirements'}</h2>
              <GlassCard className="mt-4 !p-6" hover={false}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {course.requirements.map((r, index) => (
                    <li key={`${r}-${index}`} className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 text-sm leading-6 text-slate-600 dark:border-white/5 dark:text-slate-300">
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-orange-500" />
                      {r}
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </section>
          )}

          {/* DESCRIPTION */}
          <section id="course-overview" className="mt-14 mb-16 scroll-mt-24">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-800 dark:text-orange-300">Course details</p>
            <h2 className="font-display text-2xl font-bold">{language === 'hi' ? 'इस कोर्स के बारे में' : 'About this course'}</h2>
            <GlassCard className="mt-4 !p-5 sm:!p-8" hover={false}>
              <CourseDescriptionContent value={course.description} />
            </GlassCard>
          </section>
        </main>

        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-24px_rgba(15,23,42,0.4)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/95 sm:hidden">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold text-slate-500">{hasPurchased ? 'Your course' : 'One-time course access'}</p>
              <p className="truncate font-display text-lg font-extrabold text-slate-950 dark:text-white">{hasPurchased ? 'Ready to learn' : formatPrice(course.price)}</p>
            </div>
            <GradientButton onClick={hasPurchased ? handleStart : handleBuy} className="!mt-0 !min-h-11 !shrink-0 !px-5">
              {hasPurchased ? <><Play className="h-4 w-4" /> Continue</> : course.price === 0 ? 'Enroll free' : 'Get this course'}
              {!hasPurchased && <ArrowRight className="h-4 w-4" />}
            </GradientButton>
          </div>
        </div>

        {/* Preview lesson modal */}
        {previewLesson && (
          <div
            onClick={() => setPreviewLesson(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  <Sparkles className="mr-2 inline-block h-4 w-4 text-orange-500" />
                  Preview · {previewLesson.title}
                </h3>
                <button
                  onClick={() => setPreviewLesson(null)}
                  className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-white/[0.08]"
                >
                  Close
                </button>
              </div>
              <div className="aspect-video overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-black">
                {(() => {
                  if (!previewLesson.videoUrl) {
                    return (
                      <div className="flex h-full items-center justify-center text-sm text-slate-500">
                        Preview unavailable
                      </div>
                    );
                  }
                  const src = parseVideoSource(previewLesson.videoUrl);
                  if (src.type === 'iframe') {
                    return (
                      <iframe
                        src={src.src}
                        title={previewLesson.title}
                        className="h-full w-full"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    );
                  }
                  return <video src={src.src} controls autoPlay className="h-full w-full" />;
                })()}
              </div>
            </motion.div>
          </div>
        )}
      </div>
      <LakshyaCoFooter />
    </div>
  );
}

function CurriculumSection({ section, lessons, hasPurchased, onPreview }) {
  const [open, setOpen] = useState(true);
  return (
    <GlassCard className="!p-0 overflow-hidden" hover={false}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-left transition hover:bg-white/[0.03]"
      >
        <div>
          <p className="font-display text-base font-bold text-slate-900 dark:text-white">{section}</p>
          <p className="text-xs text-slate-500">{lessons.length} lessons</p>
        </div>
        <ChevronDown className={`h-4 w-4 text-slate-500 dark:text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="divide-y divide-white/5 border-t border-slate-100 dark:border-white/5">
          {lessons.map((l) => {
            const accessible = hasPurchased || l.isPreview;
            return (
              <div key={l._id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  accessible ? 'bg-emerald-500/15 text-emerald-400' : 'bg-white/[0.04] text-slate-500'
                }`}>
                  {accessible ? <Play className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-slate-900 dark:text-white">{l.title}</p>
                  <p className="text-[10px] text-slate-500">{formatDuration(l.duration)}</p>
                </div>
                {l.isPreview && (
                  <button
                    onClick={() => onPreview(l)}
                    className="rounded-full border border-neon-cyan/40 bg-neon-cyan/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-neon-cyan hover:bg-neon-cyan/15"
                  >
                    Preview
                  </button>
                )}
                {!l.isPreview && !hasPurchased && (
                  <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">
                    Locked
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
