import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowRight, Brain, Sparkles, BookOpenCheck, Video, GraduationCap, Search, Check,
  LineChart, Bot, ShieldCheck, Star, Clock, Users, BookOpen, Radio,
  Calendar, Eye, TrendingUp, Map, Building2, Landmark, Train, Stethoscope,
  Briefcase, Scale, Cpu, Target, BellRing, ChevronLeft, ChevronRight, Pause, Play, BadgeCheck,
  Linkedin, ArrowUpRight
} from 'lucide-react';
import { EXAM_CATEGORIES } from '../constants/categories';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import TestimonialSection from '../components/reviews/TestimonialSection';
import AnimatedCounter from '../components/ui/AnimatedCounter';
import { Accordion } from '../components/ui/accordion';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { SectionHeader } from '../components/ui/section-header';
import { cn } from '../lib/utils';
import { fetchLatestCourses, fetchCourseStats } from '../store/slices/courseSlice';
import { fetchUpcomingLiveClasses } from '../store/slices/liveClassSlice';
import { fetchBlogs } from '../store/slices/blogSlice';
import { fetchPublicSiteContent } from '../store/slices/siteSlice';
import api from '../services/api';
import MomentsGallerySection from '../components/gallery/MomentsGallerySection';
import IndiaLocationSection from '../components/home/IndiaLocationSection';

const HOME_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'LakshyaCo',
  description: 'Placement, PSU recruitment, and GATE exam preparation with focused mock tests, courses, live classes, and study resources.',
  url: typeof window !== 'undefined' ? window.location.origin : 'https://lakshyaco.in',
  sameAs: []
};
const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.6, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }
  })
};

function useNearViewport(rootMargin = '500px') {
  const ref = useRef(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (isNear || !element) return undefined;
    if (!('IntersectionObserver' in window)) {
      setIsNear(true);
      return undefined;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsNear(true);
        observer.disconnect();
      }
    }, { rootMargin });

    observer.observe(element);
    return () => observer.disconnect();
  }, [isNear, rootMargin]);

  return [ref, isNear];
}

const DEFAULT_COURSE_THUMB = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80';
const COURSE_LAUNCH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_LIVE_THUMB = 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=800&q=80';
const resolveLiveThumbnail = (value) => {
  const source = String(value || '').trim();
  if (!source) return DEFAULT_LIVE_THUMB;
  const driveId = source.match(/drive\.google\.com\/file\/d\/([^/]+)/i)?.[1]
    || source.match(/[?&]id=([^&]+)/i)?.[1];
  return driveId ? `https://drive.google.com/thumbnail?id=${driveId}&sz=w1200` : source;
};
const DEFAULT_BLOG_THUMB = 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80';

const CATEGORY_ICONS = {
  'government-engineering': Building2,
  'government-medical': Stethoscope,
  'government-recruitment': Landmark,
  defence: ShieldCheck,
  'banking-finance': Landmark,
  railway: Train,
  'state-government': Building2,
  board: BookOpen,
  'college-entrance': GraduationCap,
  'placement-prep': Briefcase,
  'gate-prep': Cpu,
  'skill-development': Target,
  'computer-it': Cpu,
  management: Briefcase,
  law: Scale,
  'other-competitive': BookOpenCheck,
};

const HOME_CATEGORY_PRIORITY = [
  'placement-prep',
  'gate-prep',
  'government-engineering',
  'government-recruitment',
  'state-government',
  'government-medical',
  'defence',
  'railway',
  'banking-finance',
];
const HOME_CATEGORIES = [
  ...HOME_CATEGORY_PRIORITY.map((slug) => EXAM_CATEGORIES.find((category) => category.slug === slug)).filter(Boolean),
  ...EXAM_CATEGORIES.filter((category) => !HOME_CATEGORY_PRIORITY.includes(category.slug)),
];
const HOME_CATEGORY_LABELS = {
  'government-engineering': 'Government & PSU Engineering',
};
const getHomeCategoryLabel = (category) => (category ? HOME_CATEGORY_LABELS[category.slug] || category.label : '');

const features = [
  { icon: Brain, title: 'Mock Tests', desc: 'Adaptive question sets that match your weak topics in real-time.' },
  { icon: BookOpenCheck, title: 'AI Notes Generator', desc: 'Topic summaries, flashcards, and revision notes generated on demand.' },
  { icon: Video, title: 'Live Classes', desc: 'Focused sessions for placement, PSU, and GATE exam aspirants.' },
  { icon: GraduationCap, title: 'Video Tutorials', desc: 'Curated micro-lessons under 10 minutes, organized topic-by-topic.' },
  { icon: LineChart, title: 'Performance Analytics', desc: 'Accuracy trends, time-per-question, percentile, and weak-topic heatmaps.' },
  { icon: Bot, title: 'AI Tutor Assistant', desc: 'Ask anything, get instant doubt-clearing with worked solutions.' },
];

const learningSteps = [
  { icon: Search, title: 'Choose your exam', description: 'Select the exam stream you are preparing for and find relevant practice.' },
  { icon: Brain, title: 'Attempt a mock test', description: 'Build confidence with focused questions and exam-style practice.' },
  { icon: LineChart, title: 'Learn from your progress', description: 'Review your performance and decide what to strengthen next.' },
];

const roadmaps = [
  {
    title: 'Government & PSU Engineering',
    desc: 'Structured syllabus coverage from fundamentals to full-length mocks.',
    to: '/courses',
    duration: '12 weeks',
  },
  {
    title: 'Placement Aptitude Track',
    desc: 'Build aptitude and reasoning skills with focused practice.',
    to: '/mock-tests',
    duration: '10 weeks',
  },
  {
    title: 'GATE & Competitive Exam Preparation',
    desc: 'Prepare with structured courses, mock tests, and study resources.',
    to: '/mock-tests?category=government-recruitment',
    duration: '8 weeks',
  },
];

const founder = {
  name: 'LakshyaCo Team',
  designation: 'Founder',
  image: '/images/founder.jpg',
  intro: 'Conceptualized and independently developed LakshyaCo from scratch, leading technology, product, strategy, and long-term organizational growth.',
  linkedin: 'https://www.linkedin.com/in/lakshyaco/',
  github: 'https://github.com/lakshyaco'
};


const faqs = [
  {
    question: 'Is LakshyaCo free to start?',
    answer: 'Yes. You can create a free account and access mock tests, browse courses, and explore the library. Premium features and full course access are available through subscription or enrollment.',
  },
  {
    question: 'Which exams does LakshyaCo cover?',
    answer: 'LakshyaCo focuses on placement preparation, PSU recruitment, and GATE exams. Explore the available course and mock-test categories to find preparation for your target.',
  },
  {
    question: 'How does the AI tutor work?',
    answer: 'After each mock test or while studying notes, you can ask the AI tutor for step-by-step explanations, concept clarifications, and revision suggestions tailored to your performance data.',
  },
  {
    question: 'Can I attend live classes on mobile?',
    answer: 'Yes. Live classes are fully responsive and accessible from any device. Upcoming sessions are listed on the Live Classes page with schedule and instructor details.',
  },
  {
    question: 'How do I track my progress?',
    answer: 'Your dashboard shows accuracy trends, weak-topic heatmaps, recent attempts, and weekly progress — all powered by your mock test and course activity.',
  },
];

const formatPrice = (p) => p === 0 ? 'Free' : `₹${p.toLocaleString('en-IN')}`;
const formatDate = (iso) => {
  if (!iso) return '';
  try { return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return ''; }
};

const isExternalLink = (value) => /^(https?:\/\/|mailto:|tel:)/i.test(String(value || '').trim());

export default function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token } = useSelector((s) => s.auth);
  const { latest, stats } = useSelector((s) => s.courses);
  const { upcoming } = useSelector((s) => s.liveClasses);
  const { list: blogList } = useSelector((s) => s.blogs);
  const { public: siteContent } = useSelector((s) => s.site);

  const promoPosters = siteContent?.promoPosters || [];
  const [activeScholarship, setActiveScholarship] = useState(null);
  const [scholarships, setScholarships] = useState([]);
  const [examNotifications, setExamNotifications] = useState([]);
  const [teacherPaused, setTeacherPaused] = useState(false);
  const [teacherDirection, setTeacherDirection] = useState('normal');
  const [activePromoIndex, setActivePromoIndex] = useState(0);
  const [promoPaused, setPromoPaused] = useState(false);
  const [examSearch, setExamSearch] = useState('');
  const [selectedExamCategory, setSelectedExamCategory] = useState('');
  const [heroClock, setHeroClock] = useState(() => Date.now());
  const [notificationsTriggerRef, loadExamNotifications] = useNearViewport('600px');
  const [upcomingClassesTriggerRef, loadUpcomingClasses] = useNearViewport();
  const [blogsTriggerRef, loadLatestBlogs] = useNearViewport();
  const launchCourse = useMemo(() => latest
    .map((course) => ({
      course,
      publishedAt: new Date(course.publishedAt || course.createdAt).getTime()
    }))
    .filter(({ course, publishedAt }) => (
      Boolean(course.thumbnail)
      && Number.isFinite(publishedAt)
      && publishedAt <= heroClock
      && heroClock - publishedAt < COURSE_LAUNCH_WINDOW_MS
    ))
    .sort((a, b) => b.publishedAt - a.publishedAt)[0]?.course || null, [heroClock, latest]);
  const promoSlides = useMemo(() => [
    ...[...scholarships]
      .filter((item) => item.bannerImage || item.seoImage)
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .map((item) => ({
      _id: item._id,
      imageUrl: item.bannerImage || item.seoImage,
      title: item.title,
      link: '/scholarship'
      })),
    ...promoPosters
  ], [promoPosters, scholarships]);

  useEffect(() => {
    if (activePromoIndex >= promoSlides.length) setActivePromoIndex(0);
  }, [activePromoIndex, promoSlides.length]);

  useEffect(() => {
    if (scholarships.length > 0) setActivePromoIndex(0);
  }, [scholarships]);

  useEffect(() => {
    if (promoSlides.length < 2 || promoPaused) return undefined;
    const timer = window.setInterval(() => {
      setActivePromoIndex((current) => (current + 1) % promoSlides.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [promoPaused, promoSlides.length]);

  const scholarshipJsonLd = useMemo(() => {
    if (!activeScholarship) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'EducationalEvent',
      name: activeScholarship.title,
      startDate: activeScholarship.examDate,
      endDate: activeScholarship.registrationEndsAt,
      eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
      url: typeof window !== 'undefined' ? `${window.location.origin}/scholarship` : '/scholarship'
    };
  }, [activeScholarship]);

  const displayStudents = siteContent?.studentGallery || [];

  const examChoices = useMemo(() => {
    const query = examSearch.trim().toLowerCase();
    const matches = HOME_CATEGORIES.filter((category) => (
      category.label.toLowerCase().includes(query)
      || getHomeCategoryLabel(category).toLowerCase().includes(query)
    ));
    return query ? matches : matches.slice(0, 6);
  }, [examSearch]);

  const teacherJsonLd = useMemo(() => {
    const teachers = siteContent?.teacherGallery || [];
    if (!teachers.length) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'LakshyaCo Expert Teachers',
      itemListElement: teachers.map((teacher, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Person',
          name: teacher.name || 'LakshyaCo Instructor',
          jobTitle: [teacher.role, teacher.subject].filter(Boolean).join(' · ') || 'Expert Instructor',
          image: teacher.imageUrl,
          url: teacher.profileUrl || undefined
        }
      }))
    };
  }, [siteContent?.teacherGallery]);

  useEffect(() => {
    dispatch(fetchCourseStats());
    dispatch(fetchPublicSiteContent());
    dispatch(fetchLatestCourses()).unwrap().catch((error) => {
      console.error('Failed to load latest courses for the homepage', error);
    });
    api.get('/scholarships/active-list')
      .then((res) => {
        const list = res.data.success ? (res.data.data || []) : [];
        setScholarships(list);
        setActivePromoIndex(0);
        setActiveScholarship(list[0] || null);
      })
      .catch((error) => {
        console.error('Failed to load scholarships for landing page', error);
        setScholarships([]);
        setActiveScholarship(null);
      });
  }, [dispatch]);

  useEffect(() => {
    if (!launchCourse) return undefined;
    const publishedAt = new Date(launchCourse.publishedAt || launchCourse.createdAt).getTime();
    const timeUntilExpiry = publishedAt + COURSE_LAUNCH_WINDOW_MS - Date.now();
    if (timeUntilExpiry <= 0) {
      setHeroClock(Date.now());
      return undefined;
    }

    const timer = window.setTimeout(() => setHeroClock(Date.now()), timeUntilExpiry + 1);
    return () => window.clearTimeout(timer);
  }, [launchCourse]);

  useEffect(() => {
    if (loadUpcomingClasses) dispatch(fetchUpcomingLiveClasses());
  }, [dispatch, loadUpcomingClasses]);

  useEffect(() => {
    if (loadLatestBlogs) dispatch(fetchBlogs({ page: 1 }));
  }, [dispatch, loadLatestBlogs]);

  useEffect(() => {
    if (!loadExamNotifications) return undefined;
    const controller = new AbortController();
    api.get('/exam-notifications?limit=4', { signal: controller.signal })
      .then((res) => setExamNotifications(res.data.data || []))
      .catch(() => {});
    return () => controller.abort();
  }, [loadExamNotifications]);

  const platformStats = [
    { icon: GraduationCap, label: 'Live courses', value: stats.totalCourses },
    { icon: Users, label: 'Total enrollments', value: stats.totalEnrollments },
    { icon: Video, label: 'Recorded lessons', value: stats.totalLessons },
    { icon: TrendingUp, label: 'Expert instructors', value: stats.totalInstructors },
  ].filter((item) => Number(item.value) > 0);

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Seo
        title="Placement, PSU & GATE Preparation"
        description="Placements, PSU recruitment aur GATE ke liye courses, focused mock tests aur study resources—apni taiyari ek jagah shuru karein."
        jsonLd={[HOME_JSONLD, scholarshipJsonLd, teacherJsonLd].filter(Boolean)}
      />

      <SiteHeader enableScrollHide={false} variant="landing" />

      {promoSlides.length > 0 && (
        <section
          className="relative z-10 w-full pt-4 sm:pt-5"
          onMouseEnter={() => setPromoPaused(true)}
          onMouseLeave={() => setPromoPaused(false)}
          aria-label="Promotions"
        >
          <div className="relative w-full overflow-hidden bg-white">
            {promoSlides.map((poster, index) => {
              const isActive = index === activePromoIndex;
              const link = String(poster.link || '').trim();
              const image = (
                <div className="aspect-[2880/540] w-full bg-white">
                  <img
                    src={poster.imageUrl}
                    alt={poster.title || 'Promotion'}
                    className="h-full w-full object-contain"
                    loading={index === 0 ? 'eager' : 'lazy'}
                  />
                </div>
              );
              const content = link
                ? (isExternalLink(link)
                  ? <a href={link} target="_blank" rel="noreferrer">{image}</a>
                  : <Link to={link}>{image}</Link>)
                : image;

              return (
                <div
                  key={poster._id || `${poster.imageUrl}-${index}`}
                  className={cn(
                    'relative transition-opacity duration-500',
                    index === 0 ? '' : 'absolute inset-0',
                    isActive ? 'opacity-100' : 'pointer-events-none opacity-0'
                  )}
                  aria-hidden={!isActive}
                >
                  {content}
                </div>
              );
            })}

            {promoSlides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous promotion"
                  onClick={() => setActivePromoIndex((activePromoIndex - 1 + promoSlides.length) % promoSlides.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-white/90 p-2 text-slate-700 shadow-md backdrop-blur-sm transition hover:bg-white sm:left-5"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next promotion"
                  onClick={() => setActivePromoIndex((activePromoIndex + 1) % promoSlides.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-white/90 p-2 text-slate-700 shadow-md backdrop-blur-sm transition hover:bg-white sm:right-5"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-white/90 px-2 py-1 shadow-sm backdrop-blur-sm sm:bottom-3">
                  {promoSlides.map((poster, index) => (
                    <button
                      key={poster._id || `promo-dot-${index}`}
                      type="button"
                      aria-label={`Show promotion ${index + 1}`}
                      aria-current={index === activePromoIndex}
                      onClick={() => setActivePromoIndex(index)}
                      className={cn(
                        'h-2 rounded-full transition-all',
                        index === activePromoIndex ? 'w-6 bg-white' : 'w-2 bg-white/60'
                      )}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="relative isolate grid items-center gap-10 pb-20 pt-14 md:pb-24 md:pt-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
          <div className="pointer-events-none absolute -left-24 top-8 -z-10 h-72 w-72 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute right-0 top-12 -z-10 h-80 w-80 rounded-full bg-secondary/5 blur-3xl" aria-hidden="true" />
          <div className="relative z-10 space-y-7">
            <motion.div initial="hidden" animate="show" variants={fadeUp}>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-accent px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-secondary dark:border-primary/20 dark:bg-primary/10 dark:text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" /> PLACEMENT · PSU · GATE
              </span>
            </motion.div>
            <motion.h1
              initial="hidden" animate="show" custom={1} variants={fadeUp}
              className="max-w-2xl font-heading text-[2.65rem] font-bold leading-[1.04] tracking-tight text-slate-950 sm:text-5xl lg:text-[4.5rem] dark:text-white"
            >
              Career ka goal?{' '}
              <span className="text-gradient">Taiyari LakshyaCo se.</span>
            </motion.h1>

            <motion.p
              initial="hidden" animate="show" custom={2} variants={fadeUp}
              className="max-w-xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300"
            >
              Placements, PSU recruitment aur GATE ke liye courses, focused mock tests aur study resources—apni taiyari ek jagah shuru karein.
            </motion.p>

            <motion.div
              initial="hidden" animate="show" custom={2.5} variants={fadeUp}
              className="flex flex-wrap gap-2.5"
            >
              {[
                ['Placement-ready skills', Briefcase],
                ['PSU & GATE practice', Target],
                ['AI-powered revision', Brain],
              ].map(([label, Icon]) => (
                <span key={label} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200">
                  <Icon className="h-3.5 w-3.5 text-primary dark:text-primary" /> {label}
                </span>
              ))}
            </motion.div>

            <motion.div
              initial="hidden" animate="show" custom={3} variants={fadeUp}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Button asChild size="lg">
                <Link to="/register">
                  Start Free Mock Test <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/courses">Browse courses</Link>
              </Button>
            </motion.div>

            <motion.div
              initial="hidden" animate="show" custom={4} variants={fadeUp}
              className="flex flex-wrap items-center gap-5 border-t border-slate-200/80 pt-5 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-success" />
                No credit card required
              </span>
              <span className="hidden h-4 w-px bg-border sm:block" />
              <span className="flex items-center gap-2">
                <BookOpenCheck className="h-4 w-4 text-primary dark:text-primary" />
                Exam-focused mock practice
              </span>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-xl lg:translate-y-3"
          >
            {launchCourse ? (
              <div className="relative rounded-[2.25rem] border border-primary/20 bg-white/90 p-3 shadow-[0_34px_90px_-35px_rgba(15,23,42,0.34)] backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/80">
                <div className="absolute inset-x-10 -top-1 h-1.5 rounded-full bg-gradient-primary shadow-sm" />
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] bg-slate-900">
                  <img
                    src={launchCourse.thumbnail}
                    alt={launchCourse.title}
                    className="h-full w-full scale-[1.02] object-cover object-[center_30%] transition duration-700 hover:scale-105"
                    fetchpriority="high"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/10" />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] backdrop-blur-md">
                      <Sparkles className="h-3.5 w-3.5 text-primary" /> New course · Just launched
                    </span>
                    <p className="mt-4 max-w-md font-heading text-2xl font-bold leading-tight sm:text-3xl">
                      {launchCourse.title}
                    </p>
                    <p className="mt-2 text-sm text-white/80">Explore the latest course from LakshyaCo.</p>
                    <Link
                      to={launchCourse.slug ? `/courses/${launchCourse.slug}` : '/courses'}
                      className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-white transition-colors hover:text-primary"
                    >
                      Explore course <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-[26rem]">
                <div className="rounded-full border border-primary/20 bg-white/90 p-3 shadow-[0_34px_90px_-35px_rgba(15,23,42,0.34)] dark:border-white/10 dark:bg-slate-900/80">
                  <img
                    src={founder.image}
                    alt={founder.name}
                    className="aspect-square w-full rounded-full object-cover object-[center_30%]"
                    fetchpriority="high"
                  />
                </div>
                <div className="mt-5 text-center">
                  <p className="font-heading text-xl font-bold text-slate-950 dark:text-white">{founder.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{founder.designation} · LakshyaCo</p>
                  <Link to="/about" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-secondary transition-colors hover:text-primary dark:text-primary dark:hover:text-amber-300">
                    Meet our founder <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </section>

        {/* Exam-first onboarding */}
        <section className="mb-20 scroll-mt-24" aria-labelledby="exam-picker-title">
          <div className="overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-amber-50 via-white to-slate-50 p-5 shadow-[0_24px_70px_-45px_rgba(22,39,68,0.3)] sm:p-8 lg:p-10 dark:border-primary/15 dark:from-primary/[0.08] dark:via-slate-950 dark:to-primary/[0.04]">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-secondary dark:border-primary/20 dark:bg-white/[0.04] dark:text-primary">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">1</span>
                  Your prep starts here
                </span>
                <h2 id="exam-picker-title" className="mt-4 max-w-md font-heading text-2xl font-bold leading-tight text-slate-950 sm:text-3xl dark:text-white">
                  What are you preparing for?
                </h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Choose your exam stream to find focused mock tests and build a more relevant study routine.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Free to get started · switch streams anytime
                </div>
              </div>

              <div>
                <label htmlFor="exam-stream-search" className="sr-only">Search exam streams</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="exam-stream-search"
                    type="search"
                    value={examSearch}
                    onChange={(event) => {
                      const value = event.target.value;
                      setExamSearch(value);
                      const selectedCategory = EXAM_CATEGORIES.find((item) => item.slug === selectedExamCategory);
                      const selectedLabel = selectedCategory ? getHomeCategoryLabel(selectedCategory) : '';
                      if (!selectedLabel.toLowerCase().includes(value.trim().toLowerCase())) setSelectedExamCategory('');
                    }}
                    placeholder="Search exam streams…"
                    className="h-12 w-full rounded-2xl border border-slate-200 bg-white/90 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-400/15 dark:border-white/10 dark:bg-slate-900/70 dark:text-white"
                  />
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {examChoices.map((category) => {
                    const Icon = CATEGORY_ICONS[category.slug] || BookOpenCheck;
                    const active = selectedExamCategory === category.slug;
                    return (
                      <button
                        key={category.slug}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedExamCategory(category.slug)}
                        className={`group flex min-h-[68px] items-center gap-3 rounded-2xl border p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                          active
                            ? 'border-orange-400 bg-orange-100/80 shadow-sm ring-2 ring-orange-300/40 dark:border-orange-400/70 dark:bg-orange-400/10 dark:ring-orange-400/20'
                            : 'border-slate-200/80 bg-white/75 hover:border-orange-300 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-orange-400/30'
                        }`}
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-orange-400 text-slate-950' : 'bg-slate-100 text-slate-600 group-hover:bg-orange-100 group-hover:text-orange-800 dark:bg-white/[0.06] dark:text-slate-300 dark:group-hover:bg-orange-400/15 dark:group-hover:text-orange-200'}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1 text-xs font-semibold leading-5 text-slate-800 dark:text-slate-100">{getHomeCategoryLabel(category)}</span>
                        {active && <Check className="h-4 w-4 shrink-0 text-orange-700 dark:text-orange-300" />}
                      </button>
                    );
                  })}
                </div>

                {examChoices.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 dark:border-white/15 dark:text-slate-400">
                    No exam stream matches that search. Try another keyword.
                  </p>
                )}

                {!examSearch && (
                  <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
                    Showing popular streams · search to browse all {EXAM_CATEGORIES.length}
                  </p>
                )}

                <div className="mt-5 flex flex-col gap-3 border-t border-orange-200/70 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedExamCategory
                      ? `Selected: ${getHomeCategoryLabel(EXAM_CATEGORIES.find((item) => item.slug === selectedExamCategory))}`
                      : 'Select a stream to see matching mock tests.'}
                  </p>
                  <Button
                    type="button"
                    disabled={!selectedExamCategory}
                    onClick={() => {
                      const destination = {
                        pathname: '/mock-tests',
                        search: `?category=${encodeURIComponent(selectedExamCategory)}`
                      };
                      navigate(token ? destination : '/register', token ? undefined : { state: { from: destination } });
                    }}
                    className="min-h-11 w-full gap-2 sm:w-auto"
                  >
                    {token ? 'View matching mock tests' : 'Continue with this exam'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Exam categories */}
        <section className="mb-20">
          <SectionHeader
            eyebrow="Find your mock test"
            title={<>Start with your <span className="text-gradient">exam stream</span></>}
            description="Choose a category to see focused mock tests and practice for your target exam."
            align="center"
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {HOME_CATEGORIES.slice(0, 8).map((cat, i) => {
              const Icon = CATEGORY_ICONS[cat.slug] || BookOpenCheck;
              return (
                <motion.div
                  key={cat.slug}
                  initial="hidden" whileInView="show" viewport={{ once: true, margin: '-30px' }}
                  custom={i} variants={fadeUp}
                >
                  <Link to={`/mock-tests?category=${cat.slug}`}>
                    <Card className="card-lift group h-full transition hover:border-primary/30">
                      <CardContent className="flex items-start gap-4 p-5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-slate-900 dark:hover:text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <h3 className="font-heading text-sm font-semibold leading-snug">{getHomeCategoryLabel(cat)}</h3>
                          <p className="mt-1 text-xs text-muted-foreground">Mock tests & practice</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              );
            })}
          </div>
          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link to="/mock-tests">View all categories <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </section>

        {platformStats.length > 0 && (
          <motion.section
            initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }}
            className="mb-20"
            aria-label="LakshyaCo platform statistics"
          >
            <Card className="overflow-hidden border-orange-200/70 bg-gradient-to-br from-orange-50 via-white to-orange-50 shadow-[0_20px_60px_-40px_rgba(180,83,9,0.45)] dark:border-orange-400/15 dark:from-slate-900 dark:via-slate-900 dark:to-orange-950/20">
              <CardContent className="grid grid-cols-2 divide-x divide-y divide-orange-200/70 gap-0 p-0 md:grid-cols-4 md:divide-y-0 dark:divide-white/10">
                {platformStats.map((item, index) => (
                  <motion.div key={item.label} variants={fadeUp} custom={index} className="px-3 py-6 text-center sm:px-4 md:px-6 md:py-8">
                    <StatTile icon={item.icon} label={item.label} value={item.value} />
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </motion.section>
        )}

        <MomentsGallerySection />

        {/* Popular Courses */}
        {latest && latest.length > 0 && (
          <section className="mb-20">
            <SectionHeader
              eyebrow="Latest courses"
              title={<>Recently added for <span className="text-gradient">your preparation</span></>}
              action={
                <Button asChild variant="ghost" className="gap-1 text-primary">
                  <Link to="/courses">View all <ArrowRight className="h-4 w-4" /></Link>
                </Button>
              }
            />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {latest.slice(0, 3).map((c, i) => (
                <motion.div
                  key={c._id}
                  initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }}
                  custom={i} variants={fadeUp}
                >
                  <Link to={`/courses/${c.slug}`} className="group block h-full">
                    <Card className="card-lift h-full overflow-hidden rounded-3xl border-orange-100/80 bg-white p-0 shadow-md shadow-orange-950/5 transition duration-300 hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-900/10 dark:border-orange-400/20 dark:bg-slate-900">
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <img
                          src={c.thumbnail || DEFAULT_COURSE_THUMB}
                          onError={(e) => { e.target.src = DEFAULT_COURSE_THUMB; }}
                          alt={c.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent" aria-hidden="true" />
                        <Badge className="absolute left-4 top-4 border border-white/80 bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-900 shadow-sm backdrop-blur-sm" variant="secondary">
                          {c.category}
                        </Badge>
                      </div>
                      <CardContent className="flex min-h-[250px] flex-col p-5 sm:p-6">
                        <h3 className="font-heading text-lg font-bold leading-snug text-slate-900 line-clamp-2 dark:text-white">{c.title}</h3>
                        <div className="mt-3 flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300">
                            <GraduationCap className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Instructor</p>
                            <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{c.instructor}</p>
                          </div>
                        </div>
                        {(c.shortDescription || c.description?.split(/\r?\n/).find((line) => line.trim())) && (
                          <p className="mt-3 text-sm leading-6 text-slate-600 line-clamp-2 dark:text-slate-400">
                            {c.shortDescription || c.description?.split(/\r?\n/).find((line) => line.trim())}
                          </p>
                        )}
                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                          {Number(c.duration) > 0 && <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-orange-600" /> {c.duration}h</span>}
                          {Number(c.totalLessons) > 0 && <span className="flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-orange-600" /> {c.totalLessons} lessons</span>}
                          {Number(c.rating) > 0 && <span className="flex items-center gap-1.5 text-orange-600"><Star className="h-3.5 w-3.5 fill-orange-400" /> {c.rating}</span>}
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-3 border-t border-orange-100 pt-4 dark:border-white/10">
                          <span className="font-heading text-xl font-extrabold text-slate-900 dark:text-white">{formatPrice(c.price)}</span>
                          <span className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-orange-400 to-orange-500 px-4 text-xs font-bold text-slate-950 shadow-sm transition group-hover:from-orange-500 group-hover:to-orange-600">
                            View course <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        <LeadershipSection />

        <section className="mb-20" aria-labelledby="how-it-works-title">
          <SectionHeader
            eyebrow="A simple study flow"
            title={<>From your first mock to <span className="text-gradient">steady progress</span></>}
            description="Keep your preparation focused with a simple repeatable routine."
            align="center"
          />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {learningSteps.map((step, index) => (
              <Card key={step.title} className="card-lift h-full">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                      <step.icon className="h-6 w-6" />
                    </span>
                    <span className="font-heading text-3xl font-bold text-orange-200 dark:text-orange-400/30">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 font-heading text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <TestimonialSection />

        {/* Learning Roadmaps */}
        <section className="mb-20">
          <SectionHeader
            eyebrow="Learning Roadmaps"
            title="Structured paths to your target exam"
            description="Follow curated study sequences designed by mentors — no guesswork on what to study next."
            align="center"
          />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {roadmaps.map((rm, i) => (
              <motion.div
                key={rm.title}
                initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }}
                custom={i} variants={fadeUp}
              >
                <Card className="card-lift h-full">
                  <CardContent className="flex h-full flex-col p-6">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                      <Map className="h-6 w-6" />
                    </div>
                    <h3 className="font-heading text-lg font-semibold">{rm.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">{rm.desc}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <Badge variant="muted">{rm.duration}</Badge>
                      <Button asChild variant="ghost" size="sm" className="gap-1 text-primary">
                        <Link to={rm.to}>Start <ArrowRight className="h-3.5 w-3.5" /></Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* AI Features */}
        <section className="mb-20">
          <SectionHeader
            eyebrow="AI Features"
            title={<>An <span className="text-gradient">AI-native</span> learning platform</>}
            description="Six powerful tools that work together to turn every minute of your prep into measurable progress."
            align="center"
          />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }}
                custom={i} variants={fadeUp}
              >
                <Card className="card-lift group h-full">
                  <CardContent className="p-6">
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                      <f.icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-heading text-lg font-semibold">{f.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{f.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Upcoming Live Classes */}
        <section ref={notificationsTriggerRef} className="mb-20">
            <SectionHeader eyebrow="Government exam alerts" title={<>Never miss an <span className="text-gradient">important deadline</span></>} description="Latest forms, official links and application dates in one place." action={<Button asChild variant="ghost" className="gap-1 text-primary"><Link to="/exam-notifications">View all <ArrowRight className="h-4 w-4" /></Link></Button>} />
            {examNotifications.length > 0 ? <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {examNotifications.map((item) => (
                <Card key={item._id} className="card-lift h-full"><CardContent className="flex h-full flex-col p-5"><div className="flex items-center justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"><BellRing className="h-5 w-5" /></div><Badge variant="outline">{item.category}</Badge></div><h3 className="mt-4 line-clamp-2 font-heading text-sm font-semibold">{item.title}</h3><p className="mt-1 text-xs font-medium text-orange-700">{item.organization}</p><p className="mt-3 flex-1 text-xs text-muted-foreground">Last date: {item.applicationEnd ? new Date(item.applicationEnd).toLocaleDateString('en-IN') : 'See official notice'}</p><a href={item.officialUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">Apply online <ArrowRight className="h-3 w-3" /></a></CardContent></Card>
              ))}
            </div> : <Card className="mt-10 border-dashed"><CardContent className="flex flex-col items-center justify-center p-10 text-center"><BellRing className="h-9 w-9 text-orange-500" /><h3 className="mt-4 font-heading text-lg font-semibold">Notifications coming soon</h3><p className="mt-2 max-w-md text-sm text-muted-foreground">Government exam forms, application deadlines and official updates will appear here as soon as they are published.</p><Button asChild variant="outline" className="mt-5 gap-2"><Link to="/exam-notifications">Open notifications <ArrowRight className="h-4 w-4" /></Link></Button></CardContent></Card>}
          </section>

        {/* Upcoming Live Classes */}
        <div ref={upcomingClassesTriggerRef} className="h-px" aria-hidden="true" />
        {upcoming && upcoming.length > 0 && (
          <section className="mb-20">
            <SectionHeader
              eyebrow={
                <span className="inline-flex items-center gap-1.5">
                  <Radio className="h-3 w-3" /> Upcoming Live Classes
                </span>
              }
              title={<>Join sessions <span className="text-gradient">live with mentors</span></>}
              action={
                <Button asChild variant="ghost" className="gap-1 text-primary">
                  <Link to="/live-classes">View all <ArrowRight className="h-4 w-4" /></Link>
                </Button>
              }
            />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.slice(0, 3).map((cls, i) => (
                <motion.div
                  key={cls._id}
                  initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }}
                  custom={i} variants={fadeUp}
                >
                  <Card className="card-lift h-full overflow-hidden">
                    <div className="relative aspect-video overflow-hidden">
                      <img
                        src={resolveLiveThumbnail(cls.thumbnail || cls.thumbnailUrl)}
                        onError={(e) => { if (e.currentTarget.src !== DEFAULT_LIVE_THUMB) e.currentTarget.src = DEFAULT_LIVE_THUMB; }}
                        alt={cls.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                      <Badge className="absolute left-3 top-3" variant="destructive">Upcoming</Badge>
                    </div>
                    <CardContent className="p-5">
                      <Badge variant="outline" className="mb-2">{cls.category}</Badge>
                      <h3 className="font-heading text-base font-semibold line-clamp-2">{cls.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">with {cls.instructor}</p>
                      <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(cls.startTime).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(cls.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <Button asChild variant="ghost" size="sm" className="mt-4 gap-1 px-0 text-primary">
                        <Link to="/live-classes">See details <ArrowRight className="h-3 w-3" /></Link>
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Latest Blogs */}
        <div ref={blogsTriggerRef} className="h-px" aria-hidden="true" />
        {blogList && blogList.length > 0 && (
          <section className="mb-20">
            <SectionHeader
              eyebrow="From the blog"
              title={<>Strategy and <span className="text-gradient">deep-dives</span></>}
              action={
                <Button asChild variant="ghost" className="gap-1 text-primary">
                  <Link to="/blogs">Read all <ArrowRight className="h-4 w-4" /></Link>
                </Button>
              }
            />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {blogList.slice(0, 3).map((b, i) => (
                <motion.div
                  key={b._id}
                  initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }}
                  custom={i} variants={fadeUp}
                >
                  <Link to={`/blogs/${b.slug}`} className="group block h-full">
                    <Card className="card-lift h-full overflow-hidden">
                      <div className="relative aspect-video overflow-hidden">
                        <img
                          src={b.thumbnail || DEFAULT_BLOG_THUMB}
                          onError={(e) => { e.target.src = DEFAULT_BLOG_THUMB; }}
                          alt={b.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          loading="lazy"
                          decoding="async"
                        />
                        <Badge className="absolute left-3 top-3" variant="secondary">{b.category}</Badge>
                      </div>
                      <CardContent className="p-5">
                        <h3 className="font-heading text-base font-semibold leading-snug line-clamp-2">{b.title}</h3>
                        {b.excerpt && (
                          <p className="mt-2 text-xs leading-5 text-muted-foreground line-clamp-2">{b.excerpt}</p>
                        )}
                        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatDate(b.publishedAt || b.createdAt)}</span>
                          <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{b.views}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {displayStudents.length > 0 && (
          <section className="mb-20">
            <SectionHeader
              eyebrow="Our student community"
              title="Aspirants preparing with LakshyaCo"
              description="Placements, PSU recruitment aur GATE ke liye courses, focused mock tests aur study resources—apni taiyari ek jagah shuru karein."
              align="center"
            />
            <div className="mt-10 overflow-hidden rounded-[2rem] border border-border bg-card/60 py-5 shadow-soft">
              <div className="marquee-track gap-5 px-5">
              {displayStudents.map((s) => (
                <Card key={s._id || s.id} className="marquee-item card-lift overflow-hidden text-center">
                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={s.imageUrl}
                      alt={s.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(s.name || 'Student')}&background=7C3AED&color=fff&size=256`;
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/20 to-transparent p-3 pt-8">
                      <p className="truncate text-sm font-semibold text-white">{s.name}</p>
                    </div>
                  </div>
                  <CardContent className="p-3">
                    <p className="text-xs leading-5 text-muted-foreground">{s.role}</p>
                  </CardContent>
                </Card>
              ))}
              <div aria-hidden="true" className="marquee-clone flex gap-5">
                {displayStudents.map((s, index) => (
                  <Card key={`${s._id || s.id}-clone-${index}`} className="marquee-item card-lift overflow-hidden text-center">
                    <div className="relative aspect-square overflow-hidden">
                      <img
                        src={s.imageUrl}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                        onError={(e) => {
                          e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(s.name || 'Student')}&background=7C3AED&color=fff&size=256`;
                        }}
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/20 to-transparent p-3 pt-8">
                        <p className="truncate text-sm font-semibold text-white">{s.name}</p>
                      </div>
                    </div>
                    <CardContent className="p-3">
                      <p className="text-xs leading-5 text-muted-foreground">{s.role}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
            </div>
          </section>
        )}

        {/* Teacher showcase from admin (optional) */}
        {siteContent?.teacherGallery?.length > 0 && (
          <section className="mb-20" aria-roledescription="carousel" aria-label="LakshyaCo expert teachers">
            <SectionHeader
              eyebrow="Our mentors"
              title="Learn from expert teachers"
              description="Meet experienced educators guiding you through every stage of your preparation."
              align="center"
            />
            <div className="mt-6 flex items-center justify-center gap-2">
              <button type="button" onClick={() => { setTeacherDirection('reverse'); setTeacherPaused(false); }} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-orange-300 hover:text-orange-700" aria-label="Move teacher carousel backward"><ChevronLeft className="h-4 w-4" /></button>
              <button type="button" onClick={() => setTeacherPaused((value) => !value)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-orange-300 hover:text-orange-700" aria-pressed={teacherPaused}>{teacherPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}{teacherPaused ? 'Play' : 'Pause'}</button>
              <button type="button" onClick={() => { setTeacherDirection('normal'); setTeacherPaused(false); }} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:border-orange-300 hover:text-orange-700" aria-label="Move teacher carousel forward"><ChevronRight className="h-4 w-4" /></button>
            </div>
            <div className="mt-5 overflow-hidden rounded-[2rem] border border-border bg-card/60 py-5 shadow-soft">
              <div className="marquee-track gap-5 px-5" style={{ animationPlayState: teacherPaused ? 'paused' : 'running', animationDirection: teacherDirection }}>
                {siteContent.teacherGallery.map((t) => (
                  <TeacherCard key={t._id} teacher={t} />
                ))}
                <div aria-hidden="true" className="marquee-clone flex gap-5">
                  {siteContent.teacherGallery.map((t, index) => (
                    <TeacherCard key={`${t._id}-clone-${index}`} teacher={t} clone />
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section className="mb-20" id="faq">
          <SectionHeader
            eyebrow="FAQ"
            title="Questions? We've got answers."
            description="Everything you need to know about getting started with LakshyaCo."
            align="center"
          />
          <div className="mx-auto mt-10 max-w-3xl">
            <Accordion items={faqs} />
          </div>
        </section>

        <IndiaLocationSection />

      </main>

      <LakshyaCoFooter />
    </div>
  );
}

function StatTile({ icon: Icon, label, value }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
        <Icon className="h-5 w-5" />
      </div>
      <p className="font-heading text-3xl font-bold text-foreground md:text-4xl">
        <AnimatedCounter to={value} />
      </p>
      <p className="mt-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}

function LeadershipSection() {
  return (
    <motion.section
      initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }}
      variants={fadeUp}
      className="mb-20"
      aria-labelledby="leadership-title"
    >
      <div className="rounded-[2rem] border border-primary/20 bg-gradient-to-br from-slate-50 via-white to-amber-50/80 p-5 shadow-[0_24px_70px_-45px_rgba(22,39,68,0.3)] dark:border-primary/15 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 sm:p-8 lg:p-10">
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-secondary dark:text-primary">Meet the founder</span>
          <h2 id="leadership-title" className="mt-3 font-heading text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            A more focused path to your goals.
          </h2>
        </div>
        <article className="mx-auto grid max-w-5xl overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-[0_30px_75px_-45px_rgba(15,23,42,0.4)] dark:border-white/10 dark:bg-slate-900 md:grid-cols-[0.9fr_1.1fr]">
          <div className="flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-7 sm:p-10">
            <img
              src={founder.image}
              alt={founder.name}
              className="aspect-square w-full max-w-[18rem] rounded-full border-4 border-white/15 object-cover object-[center_30%] shadow-2xl"
              loading="lazy"
            />
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-secondary dark:text-primary">Founder · LakshyaCo</span>
            <p className="mt-2 font-heading text-xl font-bold text-slate-950 dark:text-white">{founder.name}</p>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-secondary dark:text-primary">The story behind LakshyaCo</span>
            <h3 className="mt-3 font-heading text-2xl font-bold leading-tight text-slate-950 sm:text-3xl dark:text-white">
              Built with one goal: make preparation feel more focused.
            </h3>
            <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
              {founder.intro}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              {founder.linkedin && (
                <a href={founder.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-secondary transition-colors hover:text-primary dark:text-primary dark:hover:text-amber-300" aria-label={`${founder.name} LinkedIn`}>
                  <Linkedin className="h-4 w-4" /> LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {founder.github && (
                <a href={founder.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-secondary transition-colors hover:text-primary dark:text-primary dark:hover:text-amber-300" aria-label={`${founder.name} GitHub`}>
                  GitHub <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <Link to="/about" className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 transition-colors hover:text-secondary dark:text-slate-200 dark:hover:text-primary">
                Our story <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </article>
      </div>
    </motion.section>
  );
}

function TeacherCard({ teacher, clone = false }) {
  const profileUrl = String(teacher.profileUrl || '').trim();
  return (
    <Card className="marquee-item card-lift overflow-hidden border-slate-200/80 bg-white text-center shadow-sm">
      <div className="relative aspect-square overflow-hidden bg-orange-50">
        <img
          src={teacher.imageUrl}
          alt={clone ? '' : (teacher.name || 'LakshyaCo teacher')}
          className="h-full w-full object-cover transition duration-500 hover:scale-105"
          loading="lazy"
          decoding="async"
          onError={(event) => {
            event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(teacher.name || 'Teacher')}&background=F59E0B&color=fff&size=256`;
          }}
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent px-3 pb-3 pt-12">
          <p className="truncate text-sm font-bold text-white">{teacher.name || 'LakshyaCo Mentor'}</p>
          <p className="truncate text-[11px] text-white/80">{teacher.role || 'Expert Instructor'}</p>
        </div>
      </div>
      <CardContent className="space-y-2.5 p-3.5">
        <div className="flex min-h-5 items-center justify-center gap-1.5 text-xs font-medium text-slate-600">
          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span className="truncate">{teacher.subject || 'Competitive Exam Preparation'}</span>
        </div>
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <span>{teacher.experience || 'Experienced educator'}</span>
          <span className="h-1 w-1 rounded-full bg-orange-400" />
          <span>Verified mentor</span>
        </div>
        {profileUrl && !clone && (
          <a href={profileUrl} target={profileUrl.startsWith('http') ? '_blank' : undefined} rel={profileUrl.startsWith('http') ? 'noreferrer' : undefined} className="inline-flex w-full items-center justify-center rounded-lg border border-orange-200 bg-orange-50 px-2 py-2 text-xs font-bold text-orange-800 transition hover:bg-orange-100">
            View profile
          </a>
        )}
      </CardContent>
    </Card>
  );
}

function ScholarshipStat({ label, value, icon: Icon, darkMode }) {
  return (
    <div className={cn(
      'rounded-2xl border p-5 shadow-sm',
      darkMode ? 'border-slate-200 dark:border-white/10 bg-white/[0.04]' : 'border-orange-100 bg-white'
    )}>
      <div className="flex items-center gap-2 text-orange-600">
        <Icon className="h-4 w-4" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</p>
      </div>
      <p className={cn('mt-2 font-heading text-xl font-bold', darkMode ? 'text-slate-900 dark:text-white' : 'text-slate-900')}>{value}</p>
    </div>
  );
}
