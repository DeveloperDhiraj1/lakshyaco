import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, ArrowRight, Eye, Clock, Tag, Loader2, BookOpen, ChevronLeft, ChevronRight,
  LayoutDashboard
} from 'lucide-react';
import { fetchBlogs, fetchCategories } from '../store/slices/blogSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import LanguageSelector from '../components/ui/LanguageSelector';
import { useLanguagePreference } from '../hooks/useLanguagePreference';
import logo from '../assets/logo.png';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }
  })
};

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80';

const formatDate = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  } catch {
    return '';
  }
};

export default function Blogs() {
  const dispatch = useDispatch();
  const { list, loading, page, totalPages, categories } = useSelector((s) => s.blogs);
  const { token } = useSelector((s) => s.auth);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [language, setLanguage] = useLanguagePreference('en');

  const currentCategory = searchParams.get('category') || '';
  const currentSearch = searchParams.get('search') || '';
  const currentPage = parseInt(searchParams.get('page') || '1', 10);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    dispatch(fetchBlogs({
      page: currentPage,
      search: currentSearch,
      category: currentCategory
    }));
  }, [dispatch, currentCategory, currentSearch, currentPage]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  };

  const featured = list[0];
  const rest = list.slice(1);

  const labels = {
    en: {
      title: 'LakshyaCo Blogs',
      subtitle: 'Curated articles on exam strategy, topic deep-dives, and product updates from the LakshyaCo team.',
      search: 'Search blogs...',
      all: 'All',
      featured: 'Featured',
      readMore: 'Read full article',
      dashboard: 'Dashboard',
      login: 'Login',
      start: 'Get Started',
    },
    hi: {
      title: 'LakshyaCo ब्लॉग',
      subtitle: 'परीक्षा रणनीति, विषयों की गहराई, और LakshyaCo टीम के अपडेट पर चुने हुए लेख।',
      search: 'ब्लॉग खोजें...',
      all: 'सभी',
      featured: 'मुख्य लेख',
      readMore: 'पूरा लेख पढ़ें',
      dashboard: 'डैशबोर्ड',
      login: 'लॉगिन',
      start: 'शुरू करें',
    }
  }[language];

  return (
    <div className="relative min-h-screen">
      <Seo
        title={currentCategory ? `${currentCategory} — Exam prep blogs` : 'Study notes & exam prep blogs'}
        description="Strategy, topic deep-dives and exam tips for placements, PSU and GATE aspirants. Updated weekly by the LakshyaCo team and top mentors."
      />

      <div className="relative z-10">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-border bg-card/70 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
            <Link to="/" className="flex items-center gap-2">
              <img src={logo} alt="LakshyaCo" className="h-8 w-8 rounded-full" />
              <span className="font-display text-sm font-bold">LakshyaCo</span>
            </Link>
            <nav className="flex flex-wrap items-center gap-3 text-sm">
              <LanguageSelector value={language} onChange={setLanguage} />
              <Link to="/blogs" className="font-medium text-foreground">Blogs</Link>
              {token ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-primary px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-sm"
                >
                  <LayoutDashboard className="h-3 w-3" /> {labels.dashboard}
                </Link>
              ) : (
                <>
                  <Link to="/login" className="text-muted-foreground hover:text-foreground">{labels.login}</Link>
                  <Link
                    to="/register"
                    className="rounded-full bg-gradient-primary px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-sm"
                  >
                    {labels.start}
                  </Link>
                </>
              )}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-10 md:px-8">
          {/* Hero */}
          <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card dark:bg-white/[0.04] px-3 py-1 backdrop-blur-md">
              <BookOpen className="h-3 w-3 text-orange-600" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-foreground">
                {language === 'en' ? 'Insights · Strategy · Stories' : 'जानकारी · रणनीति · कहानियाँ'}
              </span>
            </div>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">
              <span className="text-orange-600 dark:text-orange-400">LakshyaCo</span> {labels.title.replace('LakshyaCo ', '')}
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
              {labels.subtitle}
            </p>
          </motion.div>

          {/* Search + Filters */}
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <form onSubmit={handleSearchSubmit} className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={labels.search}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white"
              />
            </form>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => updateParam('category', '')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  !currentCategory
                    ? 'bg-gradient-primary text-slate-950 shadow-sm'
                    : 'border border-border bg-card dark:bg-white/[0.04] text-muted-foreground hover:bg-muted'
                }`}
              >
                {labels.all}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => updateParam('category', cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    currentCategory === cat
                      ? 'bg-gradient-primary text-slate-950 shadow-sm'
                      : 'border border-border bg-card dark:bg-white/[0.04] text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
            </div>
          ) : list.length === 0 ? (
            <GlassCard className="!p-12 text-center" hover={false}>
              <BookOpen className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-4 text-sm text-muted-foreground">No blogs found. Try a different category or search.</p>
            </GlassCard>
          ) : (
            <>
              {/* Featured */}
              {featured && currentPage === 1 && !currentSearch && !currentCategory && (
                <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-10">
                  <Link to={`/blogs/${featured.slug}`}>
                    <GlassCard className="!p-0 overflow-hidden">
                      <div className="grid gap-0 md:grid-cols-2">
                        <div className="relative aspect-video md:aspect-auto md:min-h-[280px]">
                          <img
                            src={featured.thumbnail || DEFAULT_THUMB}
                            onError={(e) => { e.target.src = DEFAULT_THUMB; }}
                            alt={featured.title}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div className="absolute left-3 top-3 rounded-full bg-gradient-blue-purple px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white shadow-neon-blue">
                            {labels.featured}
                          </div>
                        </div>
                        <div className="flex flex-col justify-center p-6 md:p-8">
                          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-700 dark:text-orange-400">
                            {featured.category}
                          </span>
                          <h2 className="mt-2 font-display text-2xl font-bold leading-tight text-foreground md:text-3xl">
                            {featured.title}
                          </h2>
                          {featured.excerpt && (
                            <p className="mt-3 text-sm text-muted-foreground line-clamp-3">
                              {featured.excerpt}
                            </p>
                          )}
                          <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDate(featured.publishedAt || featured.createdAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {featured.views} views
                            </span>
                            <span>By {featured.authorName}</span>
                          </div>
                          <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-orange-700 dark:text-orange-400">
                            {labels.readMore} <ArrowRight className="h-4 w-4" />
                          </span>
                        </div>
                      </div>
                    </GlassCard>
                  </Link>
                </motion.div>
              )}

              {/* Grid */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {(featured && currentPage === 1 && !currentSearch && !currentCategory ? rest : list).map((b, i) => (
                  <motion.div key={b._id} initial="hidden" animate="show" custom={i} variants={fadeUp}>
                    <Link to={`/blogs/${b.slug}`}>
                      <GlassCard className="!p-0 overflow-hidden h-full">
                        <div className="relative aspect-video overflow-hidden">
                          <img
                            src={b.thumbnail || DEFAULT_THUMB}
                            onError={(e) => { e.target.src = DEFAULT_THUMB; }}
                            alt={b.title}
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                          <span className="absolute left-3 top-3 rounded-full bg-card/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-neon-cyan backdrop-blur-md">
                            {b.category}
                          </span>
                        </div>
                        <div className="p-5">
                          <h3 className="font-display text-base font-bold leading-snug text-foreground line-clamp-2">
                            {b.title}
                          </h3>
                          {b.excerpt && (
                            <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{b.excerpt}</p>
                          )}
                          <div className="mt-4 flex items-center justify-between text-[10px] text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDate(b.publishedAt || b.createdAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {b.views}
                            </span>
                          </div>
                        </div>
                      </GlassCard>
                    </Link>
                  </motion.div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    onClick={() => updateParam('page', String(Math.max(1, page - 1)))}
                    disabled={page <= 1}
                    className="flex items-center gap-1 rounded-full border border-border bg-card dark:bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3 w-3" /> Prev
                  </button>
                  <span className="rounded-full bg-muted px-4 py-1.5 text-xs font-bold text-foreground">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => updateParam('page', String(Math.min(totalPages, page + 1)))}
                    disabled={page >= totalPages}
                    className="flex items-center gap-1 rounded-full border border-border bg-card dark:bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
              )}
            </>
          )}
        </main>
        <LakshyaCoFooter />
      </div>
    </div>
  );
}
