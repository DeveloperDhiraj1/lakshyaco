import { useEffect } from 'react';

const SITE_NAME = 'LakshyaCo';
const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://lakshyaco.in').replace(/\/$/, '');
const DEFAULT_DESCRIPTION = 'LakshyaCo helps students prepare for placements, PSU recruitment, GATE and competitive exams with mock tests, courses, live classes and study material.';
const DEFAULT_OG_IMAGE = `${SITE_URL}/logo.png`;

const upsertMeta = (selector, attrs) => {
  let el = document.head.querySelector(selector);
  if (!el) { el = document.createElement('meta'); document.head.appendChild(el); }
  Object.entries(attrs).forEach(([key, value]) => { if (value !== undefined && value !== null) el.setAttribute(key, value); });
};
const upsertLink = (rel, href) => {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) { el = document.createElement('link'); el.setAttribute('rel', rel); document.head.appendChild(el); }
  el.setAttribute('href', href);
};
const upsertJsonLd = (id, data) => {
  let el = document.getElementById(id);
  if (!el) { el = document.createElement('script'); el.id = id; el.type = 'application/ld+json'; document.head.appendChild(el); }
  el.textContent = JSON.stringify(data);
};

export default function Seo({ title, description, canonical, image, type = 'website', jsonLd, noindex = false, keywords }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Placement, PSU & GATE preparation`;
    const pageDescription = description || DEFAULT_DESCRIPTION;
    const pageUrl = canonical ? new URL(canonical, SITE_URL).href : `${SITE_URL}${window.location.pathname}`;
    const pageImage = image ? new URL(image, SITE_URL).href : DEFAULT_OG_IMAGE;
    document.title = fullTitle;
    upsertMeta('meta[name="description"]', { name: 'description', content: pageDescription });
    upsertMeta('meta[name="keywords"]', { name: 'keywords', content: keywords || 'placement preparation, PSU preparation, GATE preparation, aptitude, mock tests, online coaching' });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large,max-snippet:-1' });
    upsertLink('canonical', pageUrl);
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: type });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: pageDescription });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: pageUrl });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: pageImage });
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: 'en_IN' });
    upsertMeta('meta[property="og:locale:alternate"]', { property: 'og:locale:alternate', content: 'hi_IN' });
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: pageDescription });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: pageImage });
    if (jsonLd) upsertJsonLd('seo-jsonld', jsonLd); else document.getElementById('seo-jsonld')?.remove();
  }, [title, description, canonical, image, type, jsonLd, noindex, keywords]);
  return null;
}
