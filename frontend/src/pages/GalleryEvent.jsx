import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import PublicPageShell from '../components/PublicPageShell';
import Seo from '../components/Seo';
import GalleryImage from '../components/gallery/GalleryImage';
import api from '../services/api';

const dateLabel = (value) => value
  ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  : 'Date to be announced';

export default function GalleryEvent() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState(-1);

  useEffect(() => {
    const controller = new AbortController();
    setActiveImage(-1);
    setLoading(true);
    setError('');
    api.get(`/events/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(({ data }) => setEvent(data.data))
      .catch((requestError) => {
        if (requestError.name === 'CanceledError' || requestError.code === 'ERR_CANCELED') return;
        setError(requestError.response?.status === 404 ? 'This event is not available.' : 'We could not load this event. Please try again.');
        setEvent(null);
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [slug]);

  const photos = useMemo(() => event ? [
    ...(event.coverImage?.url ? [{ ...event.coverImage, _id: 'cover', alt: event.coverImage.alt || `${event.title} cover photo` }] : []),
    ...(event.images || [])
  ] : [], [event]);

  useEffect(() => {
    if (activeImage < 0) return undefined;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (keyboardEvent) => {
      if (keyboardEvent.key === 'Escape') setActiveImage(-1);
      if (keyboardEvent.key === 'ArrowRight') setActiveImage((index) => (index + 1) % photos.length);
      if (keyboardEvent.key === 'ArrowLeft') setActiveImage((index) => (index - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeImage, photos.length]);

  return (
    <PublicPageShell contentClassName="pt-20 sm:pt-24">
      {event && <Seo title={`${event.title} | LakshyaCo Moments`} description={event.shortDescription || `Photos and moments from ${event.title} at LakshyaCo.`} image={event.coverImage?.url} canonical={`https://lakshyaco.me/gallery/${event.slug}`} type="article" jsonLd={{ '@context': 'https://schema.org', '@type': 'Event', name: event.title, description: event.shortDescription || event.description, startDate: event.eventDate, image: photos.map((photo) => photo.url), eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', organizer: { '@type': 'Organization', name: 'LakshyaCo', url: 'https://lakshyaco.me' } }} />}
      {!event && <Seo title="LakshyaCo Event Gallery" description="Explore moments from LakshyaCo learning events and community activities." noindex />}

      <main className="mx-auto min-h-[70vh] max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <Link to="/gallery" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-800"><ArrowLeft className="h-4 w-4" /> All moments</Link>

        {loading ? (
          <div className="mt-7 grid animate-pulse gap-6 lg:grid-cols-[1.1fr_0.9fr]"><div className="aspect-[4/3] rounded-3xl bg-slate-100" /><div className="space-y-4 py-8"><div className="h-5 w-28 rounded bg-slate-100" /><div className="h-10 w-3/4 rounded bg-slate-100" /><div className="h-20 rounded bg-slate-100" /></div></div>
        ) : error ? (
          <div className="mx-auto mt-16 max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"><Images className="mx-auto h-10 w-10 text-emerald-700" /><h1 className="mt-4 font-heading text-2xl font-bold text-slate-900">Event not found</h1><p className="mt-2 text-sm text-slate-600">{error}</p><Link to="/gallery" className="mt-5 inline-flex rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white">Back to gallery</Link></div>
        ) : event && (
          <>
            <section className="mt-7 grid overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[0_18px_54px_-36px_rgba(15,23,42,0.45)] lg:grid-cols-[1.05fr_0.95fr]">
              <button type="button" onClick={() => setActiveImage(0)} className="group relative min-h-64 overflow-hidden bg-emerald-50 text-left sm:min-h-96" aria-label="Open cover image in viewer">
                <GalleryImage image={event.coverImage} alt={event.coverImage?.alt || `${event.title} cover`} width={1400} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.025]" />
                <span className="absolute bottom-4 right-4 rounded-full bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">View cover photo</span>
              </button>
              <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-11">
                <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.15em] text-emerald-800">{event.category}</span>
                <h1 className="mt-4 font-heading text-3xl font-bold leading-tight text-slate-950 sm:text-4xl">{event.title}</h1>
                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-500"><CalendarDays className="h-4 w-4 text-emerald-700" />{dateLabel(event.eventDate)}</p>
                {event.shortDescription && <p className="mt-5 text-base leading-7 text-slate-700">{event.shortDescription}</p>}
                {event.description && <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">{event.description}</p>}
                <div className="mt-7 inline-flex w-fit items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3 text-sm font-semibold text-emerald-900"><Images className="h-4 w-4" />{photos.length} {photos.length === 1 ? 'photo' : 'photos'} in this event</div>
              </div>
            </section>

            <section className="mt-12" aria-labelledby="event-photo-gallery-title">
              <div className="mb-6 flex items-end justify-between gap-4">
                <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">The photo album</p><h2 id="event-photo-gallery-title" className="mt-2 font-heading text-2xl font-bold text-slate-950 sm:text-3xl">Event gallery</h2></div>
                <span className="text-sm text-slate-500">{photos.length} photos</span>
              </div>
              {photos.length > 0 ? (
                <div className="grid auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[190px] sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                  {photos.map((photo, index) => (
                    <button type="button" key={photo._id || `${photo.url}-${index}`} onClick={() => setActiveImage(index)} className={`group relative overflow-hidden rounded-2xl bg-emerald-50 text-left shadow-sm focus:outline-none focus:ring-4 focus:ring-emerald-200 ${index === 0 ? 'row-span-2' : ''} ${index === 3 ? 'sm:col-span-2' : ''}`} aria-label={`View photo ${index + 1} of ${photos.length}`}>
                      <GalleryImage image={photo} alt={photo.alt || `${event.title} photo ${index + 1}`} width={900} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      <span className="absolute inset-0 bg-slate-950/0 transition group-hover:bg-slate-950/10" />
                    </button>
                  ))}
                </div>
              ) : <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Photos for this event are being prepared.</div>}
            </section>
          </>
        )}
      </main>

      {activeImage >= 0 && photos[activeImage] && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/95 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setActiveImage(-1)}>
          <button type="button" onClick={() => setActiveImage(-1)} className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:right-7 sm:top-7" aria-label="Close photo viewer"><X className="h-5 w-5" /></button>
          {photos.length > 1 && <button type="button" onClick={(clickEvent) => { clickEvent.stopPropagation(); setActiveImage((activeImage - 1 + photos.length) % photos.length); }} className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6 sm:h-12 sm:w-12" aria-label="Previous photo"><ChevronLeft className="h-6 w-6" /></button>}
          <figure className="flex h-full w-full max-w-6xl flex-col items-center justify-center" onClick={(clickEvent) => clickEvent.stopPropagation()}>
            <div className="relative flex min-h-0 flex-1 items-center justify-center">
              <GalleryImage image={photos[activeImage]} alt={photos[activeImage].alt || event?.title} width={2000} className="max-h-[calc(100vh-110px)] max-w-full rounded-lg object-contain" loading="eager" />
            </div>
            <figcaption className="mt-4 flex items-center gap-3 text-center text-sm text-white/85"><span>{photos[activeImage].alt || event?.title}</span><span className="text-white/55">{activeImage + 1} / {photos.length}</span></figcaption>
          </figure>
          {photos.length > 1 && <button type="button" onClick={(clickEvent) => { clickEvent.stopPropagation(); setActiveImage((activeImage + 1) % photos.length); }} className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6 sm:h-12 sm:w-12" aria-label="Next photo"><ChevronRight className="h-6 w-6" /></button>}
          <span className="sr-only">Use left and right arrow keys to change photos. Press Escape to close.</span>
        </div>
      )}
    </PublicPageShell>
  );
}
