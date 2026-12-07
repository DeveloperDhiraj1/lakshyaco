import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Download, Lock, Crown, Loader2, ArrowLeft, FileText, Eye, Calendar,
  Tag, User, ShieldCheck, BookOpen, Sparkles
} from 'lucide-react';
import {
  fetchResourceBySlug, clearCurrentResource, recordResourceDownload, LIBRARY_CATEGORIES
} from '../store/slices/librarySlice';
import { addToast } from '../store/slices/uiSlice';
import Seo from '../components/Seo';
import AnimatedBackground from '../components/ui/AnimatedBackground';
import GlassCard from '../components/ui/GlassCard';
import LanguageSelector from '../components/ui/LanguageSelector';
import { useLanguagePreference } from '../hooks/useLanguagePreference';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const CATEGORY_LABEL = LIBRARY_CATEGORIES.reduce((acc, c) => { acc[c.id] = c.label; return acc; }, {});

const formatBytes = (b) => {
  if (!b) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

// Use Google Docs viewer so PDFs render in any browser even if Cloudinary
// blocks inline disposition. Falls back to the raw URL when needed.
const buildPreviewUrl = (url) => {
  if (!url) return '';
  const encoded = encodeURIComponent(url);
  return `https://docs.google.com/viewer?url=${encoded}&embedded=true`;
};

export default function LibraryResource() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: resource, detailLoading } = useSelector((s) => s.library);
  const { user, token } = useSelector((s) => s.auth);
  const [downloading, setDownloading] = useState(false);
  const [language, setLanguage] = useLanguagePreference('en');

  const labels = {
    en: {
      back: 'Back to Library',
      preview: 'Preview',
      premium: 'Premium resource',
      subscribe: 'Subscribe to LakshyaCo Premium to preview and download this resource.',
      upgrade: 'Upgrade to Premium',
      sharedBy: 'Shared by',
      about: 'About this resource',
      tags: 'Tags',
      unlock: 'Unlock to download',
      download: 'Download PDF',
      login: 'Log in to download and track your progress.',
      admin: 'Admin',
      teacher: 'Teacher',
    },
    hi: {
      back: 'लाइब्रेरी पर वापस जाएँ',
      preview: 'पूर्वावलोकन',
      premium: 'प्रीमियम संसाधन',
      subscribe: 'इस संसाधन का पूर्वावलोकन और डाउनलोड करने के लिए LakshyaCo Premium लें।',
      upgrade: 'प्रीमियम में अपग्रेड करें',
      sharedBy: 'द्वारा साझा किया गया',
      about: 'इस संसाधन के बारे में',
      tags: 'टैग',
      unlock: 'डाउनलोड करने के लिए अनलॉक करें',
      download: 'PDF डाउनलोड करें',
      login: 'डाउनलोड और प्रगति ट्रैक करने के लिए लॉग इन करें।',
      admin: 'एडमिन',
      teacher: 'शिक्षक',
    }
  }[language];

  useEffect(() => {
    dispatch(fetchResourceBySlug(slug));
    return () => dispatch(clearCurrentResource());
  }, [dispatch, slug]);

  const resourceJsonLd = resource ? {
    '@context': 'https://schema.org',
    '@type': 'DigitalDocument',
    name: resource.title,
    description: resource.description || `${resource.title} — study material from the LakshyaCo library`,
    ...(resource.thumbnail && { thumbnailUrl: resource.thumbnail }),
    ...(resource.category && { about: CATEGORY_LABEL[resource.category] || resource.category }),
    ...(resource.uploadedBy?.name && {
      author: { '@type': 'Person', name: resource.uploadedBy.name }
    }),
    publisher: { '@type': 'Organization', name: 'LakshyaCo' },
    ...(resource.createdAt && { datePublished: resource.createdAt }),
    ...(Array.isArray(resource.tags) && resource.tags.length > 0 && { keywords: resource.tags.join(', ') })
  } : null;

  const handleDownload = async () => {
    if (!token) {
      dispatch(addToast({ message: 'Please log in to download', type: 'info' }));
      navigate('/login');
      return;
    }
    if (resource.locked) {
      dispatch(addToast({ message: 'Premium subscription required', type: 'info' }));
      navigate('/subscription');
      return;
    }
    setDownloading(true);
    const action = await dispatch(recordResourceDownload(resource._id));
    setDownloading(false);
    if (action.type.endsWith('/fulfilled')) {
      const url = action.payload?.fileUrl || resource.fileUrl;
      if (url) {
        const dlUrl = url.includes('res.cloudinary.com') && !url.includes('/fl_attachment')
          ? url.replace(/\/upload\//, '/upload/fl_attachment/')
          : url;
        window.open(dlUrl, '_blank', 'noopener,noreferrer');
      }
    } else {
      dispatch(addToast({ message: action.payload || 'Download failed', type: 'error' }));
    }
  };

  if (detailLoading || !resource) {
    return (
      <div className="relative min-h-screen">
        <AnimatedBackground />
        <div className="relative z-10 flex h-screen items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-neon-cyan" />
        </div>
        <LakshyaCoFooter />
      </div>
    );
  }

  const canPreview = !resource.locked && resource.fileUrl;

  return (
    <div className="relative min-h-screen">
      <Seo
        title={`${resource.title} — Library`}
        description={resource.description?.slice(0, 160) || `Download ${resource.title} — study material on LakshyaCo.`}
        image={resource.thumbnail}
        type="article"
        jsonLd={resourceJsonLd}
        noindex={resource.locked}
      />
      <AnimatedBackground />
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-10">
        <div className="mb-4 flex justify-end">
          <LanguageSelector value={language} onChange={setLanguage} />
        </div>
        <Link
          to="/library"
          className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {labels.back}
        </Link>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          {/* PDF Preview */}
          <GlassCard className="!p-0 overflow-hidden" hover={false}>
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-neon-cyan">
                <BookOpen className="h-3.5 w-3.5" /> {labels.preview}
              </div>
              {resource.isPremium && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-400 to-orange-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-ink-900">
                  <Crown className="h-3 w-3" /> {language === 'hi' ? 'प्रीमियम' : 'Premium'}
                </span>
              )}
            </div>
            {canPreview ? (
              <div className="relative aspect-[3/4] w-full bg-card">
                <iframe
                  src={buildPreviewUrl(resource.fileUrl)}
                  title={resource.title}
                  className="h-full w-full"
                  frameBorder="0"
                />
              </div>
            ) : (
              <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-neon-blue/10 to-neon-purple/10 p-8 text-center">
                <Lock className="h-12 w-12 text-orange-300" />
                <p className="font-display text-lg font-bold text-foreground">{labels.premium}</p>
                <p className="max-w-xs text-sm text-muted-foreground">
                  {labels.subscribe}
                </p>
                <Link
                  to="/subscription"
                  className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-400 to-orange-400 px-5 py-2 text-xs font-bold text-ink-900 shadow-sm"
                >
                  <Crown className="h-3.5 w-3.5" /> {labels.upgrade}
                </Link>
              </div>
            )}
          </GlassCard>

          {/* Meta + download */}
          <div className="space-y-4">
            <GlassCard className="!p-6" hover={false}>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-neon-cyan">
                {CATEGORY_LABEL[resource.category] || resource.category}
              </p>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-foreground">{resource.title}</h1>
              {resource.subject && (
                <p className="mt-1 text-sm text-muted-foreground">{resource.subject}</p>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
                <Stat icon={Download} label={language === 'hi' ? 'डाउनलोड' : 'Downloads'} value={resource.downloads || 0} />
                <Stat icon={Eye} label={language === 'hi' ? 'दृश्य' : 'Views'} value={resource.views || 0} />
                <Stat icon={FileText} label={language === 'hi' ? 'आकार' : 'Size'} value={formatBytes(resource.fileSize)} />
                <Stat icon={Calendar} label={language === 'hi' ? 'जोड़ा गया' : 'Added'} value={new Date(resource.createdAt).toLocaleDateString()} />
              </div>

              <button
                onClick={handleDownload}
                disabled={downloading}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-blue-purple px-5 py-3 text-sm font-bold text-white shadow-neon-blue transition disabled:opacity-50"
              >
                {downloading
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : resource.locked
                    ? <><Lock className="h-4 w-4" /> {labels.unlock}</>
                    : <><Download className="h-4 w-4" /> {labels.download}</>}
              </button>

              {!token && (
                <p className="mt-2 text-center text-[11px] text-muted-foreground">
                  {labels.login}
                </p>
              )}
            </GlassCard>

            <GlassCard className="!p-5" hover={false}>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{labels.sharedBy}</p>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-blue-purple text-xs font-bold text-white">
                  {(resource.uploaderName || '?').slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{resource.uploaderName || 'Anonymous'}</p>
                  <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                    {resource.uploaderRole === 'admin'
                      ? <><ShieldCheck className="h-3 w-3 text-neon-cyan" /> {labels.admin}</>
                      : <><Sparkles className="h-3 w-3 text-neon-purple" /> {labels.teacher}</>}
                  </p>
                </div>
              </div>
            </GlassCard>

            {resource.description && (
              <GlassCard className="!p-5" hover={false}>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{labels.about}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
                  {resource.description}
                </p>
              </GlassCard>
            )}

            {resource.tags?.length > 0 && (
              <GlassCard className="!p-5" hover={false}>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{labels.tags}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {resource.tags.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground">
                      <Tag className="h-3 w-3" /> {t}
                    </span>
                  ))}
                </div>
              </GlassCard>
            )}
          </div>
        </div>
      </div>
      <LakshyaCoFooter />
    </div>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </p>
      <p className="mt-1 font-mono text-sm font-bold text-foreground">{value}</p>
    </div>
  );
}
