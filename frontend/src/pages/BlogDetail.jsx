import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Clock, Eye, Tag, Loader2, ArrowRight, User as UserIcon, LayoutDashboard
} from 'lucide-react';
import { fetchBlogBySlug, clearCurrentBlog } from '../store/slices/blogSlice';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import LanguageSelector from '../components/ui/LanguageSelector';
import { useLanguagePreference } from '../hooks/useLanguagePreference';
import logo from '../assets/logo.png';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const DEFAULT_THUMB = 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=1200&q=80';

const formatDate = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
  } catch {
    return '';
  }
};

export default function BlogDetail() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const { current, related, detailLoading, error } = useSelector((s) => s.blogs);
  const { token } = useSelector((s) => s.auth);
  const [language, setLanguage] = useLanguagePreference('en');

  const labels = {
    en: {
      allBlogs: 'All Blogs',
      dashboard: 'Dashboard',
      related: 'Related',
      articles: 'Articles',
      back: 'Back to Blogs',
      tags: 'Tags:',
      read: 'Read',
    },
    hi: {
      allBlogs: 'सभी ब्लॉग',
      dashboard: 'डैशबोर्ड',
      related: 'संबंधित',
      articles: 'लेख',
      back: 'ब्लॉग पर वापस जाएँ',
      tags: 'टैग:',
      read: 'पढ़ें',
    }
  }[language];

  useEffect(() => {
    dispatch(fetchBlogBySlug(slug));
    return () => { dispatch(clearCurrentBlog()); };
  }, [dispatch, slug]);

  const blogJsonLd = current ? {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: current.metaTitle || current.title,
    description: current.metaDescription || current.excerpt || current.title,
    ...(current.thumbnail && { image: current.thumbnail }),
    ...(current.author?.name && {
      author: { '@type': 'Person', name: current.author.name }
    }),
    publisher: {
      '@type': 'Organization',
      name: 'LakshyaCo',
      logo: { '@type': 'ImageObject', url: '/og-image.png' }
    },
    ...(current.publishedAt && { datePublished: current.publishedAt }),
    ...(current.updatedAt && { dateModified: current.updatedAt }),
    ...(current.category && { articleSection: current.category }),
    ...(Array.isArray(current.tags) && current.tags.length > 0 && { keywords: current.tags.join(', ') })
  } : null;

  if (detailLoading) {
    return (
      <div className="relative min-h-screen">
        <div className="relative z-10 flex min-h-screen items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
        </div>
        <LakshyaCoFooter />
      </div>
    );
  }

  if (error || !current) {
    return (
      <div className="relative min-h-screen">
        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-32 text-center">
          <h2 className="font-display text-2xl font-bold">Blog not found</h2>
          <p className="mt-2 text-sm text-muted-foreground">{error || 'The article you were looking for is unavailable.'}</p>
          <Link
            to="/blogs"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-primary px-5 py-2 text-sm font-semibold text-slate-950 shadow-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Blogs
          </Link>
        </div>
        <LakshyaCoFooter />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen">
      <Seo
        title={current.metaTitle || current.title}
        description={current.metaDescription || current.excerpt || current.title}
        image={current.thumbnail}
        type="article"
        jsonLd={blogJsonLd}
      />

      <div className="relative z-10">
        <header className="sticky top-0 z-30 border-b border-border bg-card/70 backdrop-blur-xl">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
            <Link to="/" className="flex items-center gap-2">
              <img src={logo} alt="LakshyaCo" className="h-8 w-8 rounded-full" />
              <span className="font-display text-sm font-bold">LakshyaCo</span>
            </Link>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <LanguageSelector value={language} onChange={setLanguage} />
              <Link to="/blogs" className="flex items-center gap-1 font-semibold text-muted-foreground hover:text-foreground">
                <ArrowLeft className="h-3 w-3" /> {labels.allBlogs}
              </Link>
              {token && (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-primary px-3 py-1.5 font-semibold text-slate-950 shadow-sm"
                >
                  <LayoutDashboard className="h-3 w-3" /> {labels.dashboard}
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_180px]">
          <motion.article
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link
              to={`/blogs?category=${encodeURIComponent(current.category)}`}
              className="inline-block rounded-full bg-orange-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-orange-700 ring-1 ring-orange-200 dark:bg-orange-400/10 dark:text-orange-300 dark:ring-orange-400/20"
            >
              {current.category}
            </Link>

            <h1 className="mt-4 font-display text-3xl font-bold leading-tight md:text-4xl">
              {current.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <UserIcon className="h-3.5 w-3.5" />
                {current.authorName}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {formatDate(current.publishedAt || current.createdAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                {current.views} views
              </span>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-border">
              <img
                src={current.thumbnail || DEFAULT_THUMB}
                onError={(e) => { e.target.src = DEFAULT_THUMB; }}
                alt={current.title}
                className="aspect-video w-full object-cover"
              />
            </div>

            {current.excerpt && (
              <p className="mt-6 text-base italic leading-relaxed text-muted-foreground">
                {current.excerpt}
              </p>
            )}

            <div
              className="blog-content mt-8 text-base leading-7 text-muted-foreground
                [&_h1]:font-display [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-foreground [&_h1]:mt-8 [&_h1]:mb-3
                [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:mt-7 [&_h2]:mb-3
                [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-foreground [&_h3]:mt-6 [&_h3]:mb-2
                [&_p]:mb-4
                [&_strong]:text-foreground [&_strong]:font-semibold
                [&_a]:text-neon-cyan [&_a]:underline [&_a:hover]:text-neon-blue
                [&_code]:rounded [&_code]:bg-muted/30 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-neon-cyan
                [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-border [&_pre]:bg-card [&_pre]:p-4 [&_pre]:my-4 [&_pre]:overflow-x-auto
                [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-1
                [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_ol]:space-y-1
                [&_li]:marker:text-neon-cyan
                [&_blockquote]:border-l-2 [&_blockquote]:border-neon-purple [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground [&_blockquote]:my-4
                [&_img]:rounded-xl [&_img]:border [&_img]:border-border [&_img]:my-4"
              dangerouslySetInnerHTML={{ __html: renderContent(current.content) }}
            />

            {current.tags?.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-border pt-6">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{labels.tags}</span>
                {current.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-card dark:bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-muted-foreground"
                  >
                    <Tag className="h-2.5 w-2.5" /> {tag}
                  </span>
                ))}
              </div>
            )}
          </motion.article>

          <div className="flex justify-center lg:justify-start">
          </div>

          {related?.length > 0 && (
            <section className="mt-8 lg:col-span-2">
              <h3 className="mb-5 font-display text-xl font-bold">
                <span className="text-gradient">{labels.related}</span> {labels.articles}
              </h3>
              <div className="grid gap-5 md:grid-cols-3">
                {related.map((r) => (
                  <Link key={r._id} to={`/blogs/${r.slug}`}>
                    <GlassCard className="!p-0 overflow-hidden h-full">
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={r.thumbnail || DEFAULT_THUMB}
                          onError={(e) => { e.target.src = DEFAULT_THUMB; }}
                          alt={r.title}
                          className="h-full w-full object-cover transition duration-500 hover:scale-105"
                        />
                      </div>
                      <div className="p-4">
                        <h4 className="font-display text-sm font-bold leading-snug text-foreground line-clamp-2">
                          {r.title}
                        </h4>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-orange-700 dark:text-orange-400">
                          {labels.read} <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </GlassCard>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
      <LakshyaCoFooter />
    </div>
  );
}

// Minimal markdown-ish renderer: supports headings, paragraphs, **bold**,
// inline code, and preserves raw HTML if admin already wrote HTML.
function renderContent(raw) {
  if (!raw) return '';
  // If content already looks like HTML, trust it (admin wrote markup directly).
  if (/<\/?(p|h1|h2|h3|ul|ol|li|strong|em|a|img|blockquote|code|pre)\b/i.test(raw)) {
    return raw;
  }
  const escape = (s) => s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return raw.split(/\n{2,}/).map((para) => {
    const trimmed = para.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('### ')) return `<h3>${escape(trimmed.slice(4))}</h3>`;
    if (trimmed.startsWith('## ')) return `<h2>${escape(trimmed.slice(3))}</h2>`;
    if (trimmed.startsWith('# ')) return `<h1>${escape(trimmed.slice(2))}</h1>`;
    const lines = trimmed.split('\n');
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
      return `<ul>${lines.map((l) => `<li>${escape(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`;
    }
    let html = escape(trimmed);
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\n/g, '<br/>');
    return `<p>${html}</p>`;
  }).join('\n');
}
