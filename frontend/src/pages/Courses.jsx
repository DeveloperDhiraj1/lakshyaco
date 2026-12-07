import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, Loader2, GraduationCap, Clock, Users, BookOpen,
  ChevronLeft, ChevronRight, ArrowRight, Filter
} from 'lucide-react';
import { fetchCourses, fetchCourseCategories } from '../store/slices/courseSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import LanguageSelector from '../components/ui/LanguageSelector';
import { useLanguagePreference } from '../hooks/useLanguagePreference';
import SiteHeader from '../components/SiteHeader';
import { Button } from '../components/ui/button';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import { useThemePage } from '../hooks/useThemePage.jsx';
import { resolveImageUrl, fallbackImage } from '../utils/imageUrl';
import { examCategoryLabel } from '../constants/categories';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }
  })
};

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80';

const formatPrice = (price) => price === 0 ? 'Free' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

export default function Courses() {
  const dispatch = useDispatch();
  const { list, loading, page, totalPages, categories } = useSelector((s) => s.courses);
  const { token } = useSelector((s) => s.auth);
  useThemePage();
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [language, setLanguage] = useLanguagePreference('en');

  const currentCategory = params.get('category') || '';
  const currentLevel = params.get('level') || '';
  const currentSort = params.get('sort') || '';
  const currentSearch = params.get('search') || '';
  const currentPage = parseInt(params.get('page') || '1', 10);

  useEffect(() => {
    dispatch(fetchCourseCategories());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchCourses({
      page: currentPage,
      search: currentSearch,
      category: currentCategory,
      level: currentLevel,
      sort: currentSort
    }));
  }, [dispatch, currentPage, currentSearch, currentCategory, currentLevel, currentSort]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-white">
      <Seo
        title={currentCategory ? `${currentCategory} courses` : 'Online courses for competitive exams'}
        description="Premium recorded courses by top mentors for placements, PSU recruitment, GATE and competitive exams. Learn at your pace with lifetime access and AI-assisted revision."
      />
      <div className="relative z-10">
        <SiteHeader
          rightSlot={
            <div className="hidden sm:block">
              <LanguageSelector value={language} onChange={setLanguage} />
            </div>
          }
        />

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
          <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1">
              <GraduationCap className="h-3 w-3 text-orange-600" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-700 dark:text-slate-200">
                {language === 'hi' ? 'प्रीमियम कोर्स · अपनी गति से सीखें' : 'Premium courses · Self-paced'}
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
              {language === 'hi' ? 'अपने परीक्षा की तैयारी करें' : 'Master your exam with'} <span className="text-gradient">{language === 'hi' ? 'विशेषज्ञ कोर्स' : 'expert courses'}</span>
            </h1>
            <p className="mx-auto mt-3 max-w-2xl px-2 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:leading-7">
              {language === 'hi'
                ? 'पाठ्यक्रम-आधारित वीडियो, लाइव मेंटरशिप और AI-ग्रेडेड मॉक, सब एक ही सीखने के ट्रैक में।'
                : 'Curriculum-aligned video lessons, live mentorship and AI-graded mocks, all bundled into a single learning track.'}
            </p>
          </motion.div>

          <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <form
              onSubmit={(e) => { e.preventDefault(); updateParam('search', searchInput.trim()); }}
              className="relative max-w-md flex-1"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={language === 'hi' ? 'कोर्स, शिक्षक खोजें...' : 'Search courses, instructors...'}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white dark:focus:ring-orange-900/30"
              />
            </form>

            <div className="flex flex-wrap items-center gap-2">
                <span className="hidden items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500 md:flex">
                <Filter className="h-3 w-3" /> {language === 'hi' ? 'स्तर:' : 'Level:'}
              </span>
              {['', 'beginner', 'intermediate', 'advanced'].map((lvl) => (
                <Button
                  key={lvl || 'all-lvl'}
                  onClick={() => updateParam('level', lvl)}
                  size="sm"
                  variant={currentLevel === lvl ? 'default' : 'secondary'}
                  className="rounded-full capitalize"
                >
                  {lvl || (language === 'hi' ? 'सभी' : 'All')}
                </Button>
              ))}
              <select
                value={currentSort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-300"
              >
                <option value="" className="bg-white dark:bg-ink-900">{language === 'hi' ? 'नवीनतम' : 'Newest'}</option>
                <option value="popular" className="bg-white dark:bg-ink-900">{language === 'hi' ? 'लोकप्रिय' : 'Popular'}</option>
                <option value="rating" className="bg-white dark:bg-ink-900">{language === 'hi' ? 'उच्च रेटिंग' : 'Top Rated'}</option>
                <option value="price-asc" className="bg-white dark:bg-ink-900">{language === 'hi' ? 'कीमत: कम से अधिक' : 'Price: Low → High'}</option>
                <option value="price-desc" className="bg-white dark:bg-ink-900">{language === 'hi' ? 'कीमत: अधिक से कम' : 'Price: High → Low'}</option>
              </select>
            </div>
          </div>

          <div className="mb-8 flex flex-wrap gap-2">
            <Button
              onClick={() => updateParam('category', '')}
              size="sm"
              variant={!currentCategory ? 'default' : 'secondary'}
              className="rounded-full"
            >
              {language === 'hi' ? 'सभी श्रेणियाँ' : 'All categories'}
            </Button>
            {categories.map((cat) => (
              <Button
                key={cat}
                onClick={() => updateParam('category', cat)}
                size="sm"
                variant={currentCategory === cat ? 'default' : 'secondary'}
                className="rounded-full"
              >
                {cat}
              </Button>
            ))}
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
            </div>
          ) : list.length === 0 ? (
            <GlassCard className="!p-12 text-center" hover={false}>
              <BookOpen className="mx-auto h-10 w-10 text-slate-600" />
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No courses found. Try different filters.</p>
            </GlassCard>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {list.map((c, i) => (
                <motion.div key={c._id} initial="hidden" animate="show" custom={i} variants={fadeUp}>
                  <Link to={`/courses/${c.slug}`} className="group block h-full">
                    <GlassCard className="!p-0 h-full overflow-hidden rounded-3xl border-orange-100/80 bg-white shadow-md shadow-orange-950/5 transition duration-300 hover:-translate-y-1 hover:border-orange-300 hover:shadow-xl hover:shadow-orange-900/10 dark:border-orange-400/20 dark:bg-slate-900">
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <img
                          src={resolveImageUrl(c.thumbnail || c.thumbnailUrl, DEFAULT_THUMB)}
                          onError={(e) => fallbackImage(e, DEFAULT_THUMB)}
                          alt={c.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          loading={i === 0 ? 'eager' : 'lazy'}
                          decoding="async"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/20 via-transparent to-transparent" aria-hidden="true" />
                        <span className="absolute left-4 top-4 max-w-[75%] truncate rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-orange-900 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-slate-950/90 dark:text-orange-200">
                          {c.examCategory ? examCategoryLabel(c.examCategory) : c.category}
                        </span>
                        {c.isFeatured && (
                          <span className="absolute right-4 top-4 rounded-full bg-gradient-to-r from-orange-400 to-orange-500 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-950 shadow-md">
                            Featured
                          </span>
                        )}
                      </div>
                      <div className="flex h-full flex-col p-5 sm:p-6">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-orange-800 dark:bg-orange-400/10 dark:text-orange-300">{c.level || 'All levels'}</span>
                          {c.language && <span className="truncate text-[10px] font-semibold text-slate-500 dark:text-slate-400">{c.language}</span>}
                        </div>
                        <h3 className="font-display text-lg font-bold leading-snug text-slate-950 transition-colors group-hover:text-orange-800 dark:text-white dark:group-hover:text-orange-300 line-clamp-2">
                          {c.title}
                        </h3>
                        <p className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">with {c.instructor}</p>
                        {(c.shortDescription || c.description?.split(/\r?\n/).find((line) => line.trim())) && (
                          <p className="mt-3 min-h-10 text-sm leading-5 text-slate-600 dark:text-slate-300 line-clamp-2">{c.shortDescription || c.description?.split(/\r?\n/).find((line) => line.trim())}</p>
                        )}
                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {Number(c.duration) > 0 && <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-orange-600" /> {Number(c.duration)}h</span>}
                          <span className="flex items-center gap-1.5">
                            <BookOpen className="h-3.5 w-3.5 text-orange-600" /> {c.totalLessons || 0} lessons
                          </span>
                          {c.enrolledCount > 0 && <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-orange-600" /> {c.enrolledCount.toLocaleString('en-IN')} learners</span>}
                          {c.whatYouLearn?.length > 0 && <span className="flex items-center gap-1.5"><GraduationCap className="h-3.5 w-3.5 text-orange-600" /> {c.whatYouLearn.length} outcomes</span>}
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-3 border-t border-orange-100 pt-4 dark:border-white/10">
                          <div className="flex items-baseline gap-2">
                            <span className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                              {formatPrice(c.price)}
                            </span>
                            {c.mrp > 0 && c.mrp > c.price && (
                              <span className="text-xs text-slate-500 line-through">
                                {formatPrice(c.mrp)}
                              </span>
                            )}
                          </div>
                          <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-400 to-orange-500 px-3.5 text-xs font-bold text-slate-950 shadow-sm transition group-hover:from-orange-500 group-hover:to-orange-600">
                            {language === 'hi' ? 'देखें' : 'View'} <ArrowRight className="h-3 w-3" />
                          </span>
                        </div>
                      </div>
                    </GlassCard>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                onClick={() => updateParam('page', String(Math.max(1, page - 1)))}
                disabled={page <= 1}
                className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <ChevronLeft className="h-3 w-3" /> Prev
              </button>
              <span className="rounded-full bg-orange-50 px-4 py-1.5 text-xs font-bold text-orange-800 dark:bg-orange-400/10 dark:text-orange-300">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => updateParam('page', String(Math.min(totalPages, page + 1)))}
                disabled={page >= totalPages}
                className="flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                Next <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </main>
        <LakshyaCoFooter />
      </div>
    </div>
  );
}
