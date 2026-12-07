import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, Images } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import GalleryImage from './GalleryImage';

const formatDate = (value) => value
  ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  : '';

export default function MomentsGallerySection() {
  const sectionRef = useRef(null);
  const [nearViewport, setNearViewport] = useState(false);
  const [moments, setMoments] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element || nearViewport) return undefined;
    if (!('IntersectionObserver' in window)) {
      setNearViewport(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearViewport(true);
        observer.disconnect();
      }
    }, { rootMargin: '420px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [nearViewport]);

  useEffect(() => {
    if (!nearViewport) return undefined;
    let controller;
    const refreshMoments = () => {
      controller?.abort();
      const requestController = new AbortController();
      controller = requestController;
      api.get('/events/homepage', { signal: requestController.signal })
        .then(({ data }) => setMoments(Array.isArray(data.data) ? data.data.slice(0, 6) : []))
        .catch((error) => {
          if (!requestController.signal.aborted && error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') setMoments([]);
        })
        .finally(() => {
          if (!requestController.signal.aborted) setLoaded(true);
        });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshMoments();
    };
    refreshMoments();
    window.addEventListener('focus', refreshMoments);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      controller?.abort();
      window.removeEventListener('focus', refreshMoments);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [nearViewport]);

  if (loaded && moments.length === 0) return null;

  const featuredIndex = Math.max(0, moments.findIndex((moment) => moment.isFeatured));
  const featured = moments[featuredIndex];
  const supporting = moments.filter((_, index) => index !== featuredIndex).slice(0, 5);

  return (
    <section ref={sectionRef} className={loaded && moments.length > 0 ? 'mb-20' : 'min-h-px'} aria-labelledby="study-nexus-moments-title">
      {loaded && moments.length > 0 && <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
            <Images className="h-4 w-4" /> Moments from our community
          </p>
          <h2 id="study-nexus-moments-title" className="font-heading text-3xl font-bold text-slate-900 md:text-4xl">
            LakshyaCo Moments
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            Celebrating learning, achievements and unforgettable moments.
          </p>
        </div>
        <Link to="/gallery" className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50">
          Explore all moments <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Link to={`/gallery/${featured.eventSlug}`} className="group relative min-h-[320px] overflow-hidden rounded-[1.75rem] bg-slate-100 shadow-[0_20px_55px_-32px_rgba(15,23,42,0.5)] sm:min-h-[420px]">
          <GalleryImage image={featured} alt={featured.alt || featured.eventTitle} width={1400} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.025]" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
            <span className="inline-flex rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur-sm">{featured.category}</span>
            <h3 className="mt-3 max-w-xl font-heading text-2xl font-bold leading-tight sm:text-3xl">{featured.eventTitle}</h3>
            <p className="mt-2 flex items-center gap-2 text-sm text-white/85"><CalendarDays className="h-4 w-4" />{formatDate(featured.eventDate)}</p>
          </div>
        </Link>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {supporting.map((moment) => (
            <Link key={moment._id} to={`/gallery/${moment.eventSlug}`} className="group relative min-h-36 overflow-hidden rounded-2xl bg-slate-100 shadow-sm sm:min-h-48">
              <GalleryImage image={moment} alt={moment.alt || moment.eventTitle} width={700} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                <p className="line-clamp-2 text-sm font-semibold leading-5 text-white">{moment.eventTitle}</p>
                <p className="mt-1 text-[11px] text-white/80">{formatDate(moment.eventDate)}</p>
              </div>
            </Link>
          ))}
          {supporting.length === 0 && (
            <div className="col-span-2 flex min-h-40 items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/60 text-sm text-emerald-800">
              More community moments will appear here.
            </div>
          )}
        </div>
      </div>
      </>}
    </section>
  );
}
