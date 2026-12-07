import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUp, CalendarDays, ExternalLink, FileText, LoaderCircle, Send } from 'lucide-react';
import api from '../services/api';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const formatDate = (value) => {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? ''
    : parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const decodeHtml = (value = '') => {
  if (typeof document === 'undefined') return String(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const node = document.createElement('div');
  node.innerHTML = value;
  return (node.textContent || '').replace(/\s+/g, ' ').trim();
};

const safeExternalUrl = (value) => {
  try {
    const url = new URL(String(value || '').trim());
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
};

function Section({ id, title, children }) {
  if (!children) return null;
  return (
    <section id={id} className="scroll-mt-24 border-t border-slate-200 py-8">
      <h2 className="font-display text-2xl font-bold text-slate-900">{title}</h2>
      <div className="mt-5 text-[15px] leading-7 text-slate-600">{children}</div>
    </section>
  );
}

function DetailTable({ rows }) {
  if (!rows.length) return null;
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <div className="divide-y divide-slate-200">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-2 px-4 py-3 text-sm sm:grid-cols-[42%_58%]">
            <b className="text-slate-500">{label}</b>
            <span className="whitespace-pre-line font-medium text-slate-800">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DateCard({ label, value }) {
  return (
    <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-3">
      <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
        <CalendarDays className="h-3.5 w-3.5" /> {label}
      </span>
      <b className="mt-1 block text-sm text-emerald-950">{formatDate(value)}</b>
    </div>
  );
}

function FeeTable({ details, legacyFee }) {
  const rows = details?.length
    ? details.filter((row) => row.category || row.amount || row.note)
    : (legacyFee ? [{ category: 'Application fee', amount: legacyFee, note: '' }] : []);
  if (!rows.length) return null;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr><th className="px-4 py-3">Category</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Note</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {rows.map((row, index) => (
            <tr key={`${row.category}-${index}`}>
              <td className="px-4 py-3 font-semibold text-slate-800">{row.category || 'Not specified'}</td>
              <td className="px-4 py-3 font-medium text-slate-800">{row.amount || 'Not specified'}</td>
              <td className="px-4 py-3 text-slate-500">{row.note || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ExamNotificationDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setItem(null);

    api.get(`/exam-notifications/${id}`)
      .then((response) => {
        if (active && response.data?.data) setItem(response.data.data);
        else if (active) setNotFound(true);
      })
      .catch(() => { if (active) setNotFound(true); })
      .finally(() => { if (active) setLoading(false); });

    const onScroll = () => setShowTop(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      active = false;
      window.removeEventListener('scroll', onScroll);
    };
  }, [id]);

  const title = decodeHtml(item?.title || 'Exam notification');
  const summary = String(item?.description || '').trim();
  const article = String(item?.articleContent || '').trim();
  const isRichArticle = /<\/?[a-z][\s\S]*>/i.test(article);
  const feeDetails = item?.feeDetails || item?.feeBreakdown || [];
  const dates = [
    ['Application opens', item?.applicationStart],
    ['Last date to apply', item?.applicationEnd],
    ['Exam date', item?.examDate],
  ].filter(([, value]) => formatDate(value));
  const steps = String(item?.howToApply || '').split(/\r?\n/).map((step) => step.trim()).filter(Boolean);
  const overviewRows = [
    ['Organization', item?.organization],
    ['Category', item?.category],
    ['Total vacancies', item?.vacancies],
    ['Age limit', item?.ageLimit],
    ['Eligibility', item?.eligibility],
  ].filter(([, value]) => String(value || '').trim());
  const links = [
    { label: 'Apply online', url: item?.officialUrl || item?.applyUrl || item?.applyLink, icon: ExternalLink },
    { label: 'Official notification', url: item?.notificationUrl, icon: FileText },
    { label: 'Source / reference', url: item?.sourceUrl, icon: ExternalLink },
  ].map((link) => ({ ...link, url: safeExternalUrl(link.url) })).filter((link) => link.url);

  const seoDescription = useMemo(() => {
    const usefulText = summary || decodeHtml(article);
    return usefulText.slice(0, 155) || `${title} official notification and application details.`;
  }, [summary, article, title]);

  const jsonLd = useMemo(() => item ? ({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description: seoDescription,
    author: { '@type': 'Organization', name: 'LakshyaCo' },
    ...(item.publishedAt && { datePublished: item.publishedAt }),
    ...((item.sourceVerifiedAt || item.updatedAt) && { dateModified: item.sourceVerifiedAt || item.updatedAt }),
    mainEntityOfPage: typeof window !== 'undefined' ? window.location.href : undefined,
  }) : undefined, [item, title, seoDescription]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <SiteHeader />
        <main className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-4 pt-24" aria-live="polite">
          <LoaderCircle className="h-8 w-8 animate-spin text-orange-600" aria-label="Loading notification" />
        </main>
        <LakshyaCoFooter />
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Seo title="Notification unavailable" noindex />
        <SiteHeader />
        <main className="mx-auto max-w-3xl px-4 py-32 text-center">
          <h1 className="font-display text-3xl font-bold">Notification unavailable</h1>
          <p className="mt-3 text-slate-600">This notice may have been removed or is no longer published.</p>
          <Link to="/exam-notifications" className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">Browse current notifications</Link>
        </main>
        <LakshyaCoFooter />
      </div>
    );
  }

  const verifiedDate = formatDate(item.sourceVerifiedAt);
  const publishedDate = formatDate(item.publishedAt || item.createdAt);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Seo title={title} description={seoDescription} type="article" jsonLd={jsonLd} />
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-24 sm:px-6 lg:px-8">
        <nav className="mb-6 flex flex-wrap gap-2 text-xs text-slate-500" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">›</span>
          <Link to="/exam-notifications">Exam notifications</Link><span aria-hidden="true">›</span>
          <span aria-current="page">{title}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,850px)_300px]">
          <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-8">
            <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800">{item.category || 'Government recruitment'}</span>
            <h1 className="mt-4 font-display text-3xl font-bold leading-tight md:text-4xl">{title}</h1>
            {item.organization && <p className="mt-2 text-sm font-semibold text-slate-600">{item.organization}</p>}
            {(publishedDate || verifiedDate) && (
              <p className="mt-3 text-xs text-slate-500">
                {publishedDate && <>Published {publishedDate}</>}
                {publishedDate && verifiedDate && <span> · </span>}
                {verifiedDate && <>Source last verified {verifiedDate}</>}
              </p>
            )}

            {summary && <p className="mt-6 border-l-4 border-orange-400 pl-4 text-base leading-7 text-slate-700">{summary}</p>}

            {dates.length > 0 && (
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {dates.map(([label, value]) => <DateCard key={label} label={label} value={value} />)}
              </div>
            )}

            {links.length > 0 && (
              <section className="mt-7 rounded-2xl border border-orange-200 bg-orange-50/70 p-5" aria-labelledby="official-links-title">
                <h2 id="official-links-title" className="font-display text-xl font-bold text-slate-900">Official links and references</h2>
                <div className="mt-4 flex flex-wrap gap-3">
                  {links.map(({ label, url, icon: Icon }) => (
                    <a key={`${label}-${url}`} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:border-orange-400">
                      <Icon className="h-4 w-4" /> {label}
                    </a>
                  ))}
                </div>
              </section>
            )}

            {article && (
              <section className="mt-8" aria-labelledby="article-content-title">
                <h2 id="article-content-title" className="font-display text-2xl font-bold">About this recruitment</h2>
                {isRichArticle
                  ? <div className="article-content mt-4" dangerouslySetInnerHTML={{ __html: article }} />
                  : <div className="mt-4 whitespace-pre-line text-[15px] leading-8 text-slate-700">{article}</div>}
              </section>
            )}

            {overviewRows.length > 0 && <Section id="overview" title="Eligibility and vacancy details"><DetailTable rows={overviewRows} /></Section>}

            {feeDetails.length > 0 || item.fee || item.applicationFee ? (
              <Section id="fee" title="Application fee">
                <FeeTable details={feeDetails} legacyFee={item.fee || item.applicationFee} />
              </Section>
            ) : null}

            {item.selectionProcess && (
              <Section id="selection-process" title="Selection process">
                <p className="whitespace-pre-line">{item.selectionProcess}</p>
              </Section>
            )}

            {item.syllabus && (
              <Section id="syllabus" title="Syllabus and exam pattern">
                <p className="whitespace-pre-line">{item.syllabus}</p>
              </Section>
            )}

            {steps.length > 0 && (
              <Section id="how-to-apply" title="How to apply">
                <ol className="list-decimal space-y-2 pl-5">
                  {steps.map((step, index) => <li key={`${index}-${step}`}>{step.replace(/^\d+[.)]\s*/, '')}</li>)}
                </ol>
              </Section>
            )}

            {verifiedDate && <p className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">Details last checked against the listed source on {verifiedDate}. Always confirm deadlines and eligibility in the official notification.</p>}
          </article>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
            <div className="rounded-2xl border border-slate-200 p-5">
              <h2 className="font-bold">Explore LakshyaCo</h2>
              <Link to="/exam-notifications" className="mt-3 block py-2 text-sm text-orange-700">All exam notifications</Link>
              <Link to="/exam-calendar" className="block py-2 text-sm text-orange-700">Exam calendar</Link>
              <Link to="/mock-tests" className="block py-2 text-sm text-orange-700">Practice mock tests</Link>
            </div>
            <div className="rounded-2xl bg-sky-50 p-5">
              <Send className="h-6 w-6 text-sky-600" />
              <h2 className="mt-3 font-bold text-sky-950">Get notification updates</h2>
              <p className="mt-2 text-sm leading-6 text-sky-900/75">Follow the LakshyaCo Telegram channel for new exam notices and deadline reminders.</p>
              <a href="https://t.me/lakshyaco" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex rounded-lg bg-sky-600 px-4 py-2 text-sm font-bold text-white">Join Telegram</a>
            </div>
          </aside>
        </div>
      </main>

      <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className={`fixed bottom-5 right-5 rounded-full bg-slate-900 p-3 text-white shadow-lg transition-opacity ${showTop ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-label="Back to top">
        <ArrowUp className="h-4 w-4" />
      </button>
      <LakshyaCoFooter />
    </div>
  );
}
