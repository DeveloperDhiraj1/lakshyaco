import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Search, BookOpen, Download, Lock, Crown, Loader2, ChevronLeft, ChevronRight,
  FileText, Filter, Sparkles, Eye, TrendingUp, X
} from 'lucide-react';
import {
  fetchLibrary, fetchCategoryCounts, LIBRARY_CATEGORIES
} from '../store/slices/librarySlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import LanguageSelector from '../components/ui/LanguageSelector';
import { useLanguagePreference } from '../hooks/useLanguagePreference';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const CATEGORY_LABEL = LIBRARY_CATEGORIES.reduce((acc, c) => { acc[c.id] = c.label; return acc; }, {});

const formatBytes = (b) => {
  if (!b) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

export default function Library() {
  const dispatch = useDispatch();
  const { list, loading, page, totalPages, total, categoryCounts } = useSelector((s) => s.library);
  const [searchParams, setSearchParams] = useSearchParams();
  const urlType = searchParams.get('type') || '';
  const validInitial = LIBRARY_CATEGORIES.find((c) => c.id === urlType) ? urlType : '';
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(validInitial);
  const [premium, setPremium] = useState('');
  const [sort, setSort] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [language, setLanguage] = useLanguagePreference('en');

  useEffect(() => {
    dispatch(fetchCategoryCounts());
  }, [dispatch]);

  useEffect(() => {
    const t = setTimeout(() => {
      dispatch(fetchLibrary({ page: 1, search, category, premium, sort }));
    }, 250);
    return () => clearTimeout(t);
  }, [dispatch, search, category, premium, sort]);

  useEffect(() => {
    const current = searchParams.get('type') || '';
    if (current !== category) {
      const next = new URLSearchParams(searchParams);
      if (category) next.set('type', category);
      else next.delete('type');
      setSearchParams(next, { replace: true });
    }
  }, [category]);

  const onPage = (p) => dispatch(fetchLibrary({ page: p, search, category, premium, sort }));

  return (
    <div className="relative min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-white">
      <Seo
        title={category ? `${CATEGORY_LABEL[category] || 'Library'} — Free study material` : 'Library — Free PDFs, notes & previous papers'}
        description="Download previous year papers, topic notes, syllabus PDFs and study material for placements, PSU recruitment, GATE and competitive exams. Free and premium resources."
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
        {/* Hero */}
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center">
            <LanguageSelector value={language} onChange={setLanguage} />
          </div>
          <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-orange-700 dark:border-orange-400/20 dark:bg-orange-400/10 dark:text-orange-300">
            <Sparkles className="h-3.5 w-3.5" /> LakshyaCo Library
          </p>
          <h1 className="mt-4 font-display text-3xl font-extrabold sm:text-4xl md:text-5xl">
            {language === 'hi' ? 'हर परीक्षा के लिए मुफ्त ' : 'Free '}<span className="text-orange-600 dark:text-orange-400">{language === 'hi' ? 'अध्ययन सामग्री' : 'study material'}</span>{language === 'hi' ? '' : ' for every exam'}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground md:text-base">
            {language === 'hi'
              ? 'नोट्स, ई-बुक्स, पिछले साल के पेपर, फॉर्मूला शीट और भी बहुत कुछ — शीर्ष शिक्षकों और एडमिन द्वारा चुना हुआ।'
              : 'Notes, e-books, previous year papers, formula sheets and more — curated by top teachers and admins.'}
          </p>
        </div>

        {/* Search bar */}
        <GlassCard className="!p-4 sm:!p-5" hover={false}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={language === 'hi' ? 'नोट्स, पेपर, किताबें, फॉर्मूला खोजें…' : 'Search notes, papers, books, formulas…'}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-900 placeholder:text-slate-500 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <button
              onClick={() => setFiltersOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-muted lg:hidden"
            >
              <Filter className="h-4 w-4" /> {language === 'hi' ? 'फिल्टर' : 'Filters'}
            </button>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 focus:border-orange-400 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="" className="bg-card">{language === 'hi' ? 'सबसे नया' : 'Newest first'}</option>
              <option value="downloads" className="bg-card">{language === 'hi' ? 'सबसे अधिक डाउनलोड' : 'Most downloaded'}</option>
              <option value="views" className="bg-card">{language === 'hi' ? 'सबसे अधिक देखे गए' : 'Most viewed'}</option>
            </select>
          </div>

          <div className={`mt-4 grid gap-2 sm:grid-cols-3 lg:flex lg:flex-wrap ${filtersOpen ? '' : 'hidden lg:flex'}`}>
            <CategoryChip active={category === ''} onClick={() => setCategory('')} label={language === 'hi' ? 'सभी' : 'All'} count={total} />
            {LIBRARY_CATEGORIES.map((c) => (
              <CategoryChip
                key={c.id}
                active={category === c.id}
                onClick={() => setCategory(c.id)}
                label={c.label}
                count={categoryCounts[c.id] || 0}
              />
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Type:</span>
            {[
              { id: '', label: 'All' },
              { id: 'false', label: 'Free' },
              { id: 'true', label: 'Premium', icon: Crown }
            ].map((opt) => (
              <button
                key={opt.id || 'all'}
                onClick={() => setPremium(opt.id)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  premium === opt.id
                    ? 'bg-gradient-primary text-slate-950 shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06]'
                }`}
              >
                {opt.icon && <opt.icon className="h-3 w-3" />}
                {opt.label}
              </button>
            ))}
          </div>
        </GlassCard>

        {/* Results grid */}
        <div className="mt-6">
          {loading ? (
            <div className="py-20 text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-orange-500" />
            </div>
          ) : list.length === 0 ? (
            <GlassCard className="!p-12 text-center" hover={false}>
              <BookOpen className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-display text-lg text-foreground">{language === 'hi' ? 'कोई संसाधन नहीं मिला' : 'No resources found'}</p>
              <p className="mt-1 text-sm text-muted-foreground">{language === 'hi' ? 'अपनी खोज या श्रेणी फिल्टर बदलकर देखें।' : 'Try adjusting your search or category filters.'}</p>
            </GlassCard>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {list.map((r) => <ResourceCard key={r._id} resource={r} />)}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                onClick={() => onPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <span className="rounded-full bg-muted px-4 py-2 text-xs font-bold text-foreground">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => onPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="flex items-center gap-1 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
        <LakshyaCoFooter />
      </div>
    </div>
  );
}

function CategoryChip({ active, onClick, label, count }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        active
          ? 'bg-gradient-primary text-slate-950 shadow-sm'
          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06]'
      }`}
    >
      <span>{label}</span>
      <span className={`rounded-full px-1.5 text-[10px] ${active ? 'bg-white/20' : 'bg-muted text-muted-foreground'}`}>
        {count}
      </span>
    </button>
  );
}

function ResourceCard({ resource }) {
  const r = resource;
  return (
    <Link to={`/library/${r.slug}`} className="group block">
      <motion.div
        whileHover={{ y: -4 }}
          className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-orange-300 dark:border-white/10 dark:bg-slate-900 dark:hover:border-orange-400/30"
      >
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-neon-blue/15 to-neon-purple/15">
          {r.thumbnail ? (
            <img src={r.thumbnail} alt={r.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <FileText className="h-16 w-16 text-foreground/30" />
            </div>
          )}
          {r.isPremium && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-400 to-orange-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-ink-900">
              <Crown className="h-3 w-3" /> Premium
            </span>
          )}
          {r.locked && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 backdrop-blur-[1px]">
              <Lock className="h-7 w-7 text-orange-300" />
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-200">Premium</p>
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-700 dark:text-orange-400">
            {CATEGORY_LABEL[r.category] || r.category}
          </p>
          <h3 className="mt-1 line-clamp-2 font-display text-sm font-bold text-slate-900 group-hover:text-orange-700 dark:text-white dark:group-hover:text-orange-400">
            {r.title}
          </h3>
          {r.subject && <p className="mt-1 text-[10px] text-muted-foreground">{r.subject}</p>}
          <div className="mt-auto flex items-center justify-between pt-3 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1"><Download className="h-3 w-3" /> {r.downloads}</span>
            <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {r.views}</span>
            <span className="inline-flex items-center gap-1"><TrendingUp className="h-3 w-3" /> {formatBytes(r.fileSize)}</span>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
