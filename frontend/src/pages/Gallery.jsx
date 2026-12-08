import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, Images, LoaderCircle, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicPageShell from '../components/PublicPageShell';
import Seo from '../components/Seo';
import GalleryImage from '../components/gallery/GalleryImage';
import api from '../services/api';

const dateLabel = (value) => value
  ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  : 'Date to be announced';

const EventCard = ({ event }) => (
  <Link to={`/gallery/${event.slug}`} className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_12px_34px_-28px_rgba(15,23,42,0.45)] transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-[0_24px_48px_-28px_rgba(5,150,105,0.32)]">
    <div className="relative aspect-[4/3] overflow-hidden bg-emerald-50">
      <GalleryImage image={event.coverImage} alt={event.coverImage?.alt || event.title} width={900} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
      <span className="absolute left-4 top-4 rounded-full border border-white/70 bg-white/90 px-3 py-1 text-[11px] font-semibold text-emerald-900 shadow-sm backdrop-blur">{event.category}</span>
    </div>
    <div className="p-5 sm:p-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><CalendarDays className="h-4 w-4 text-emerald-700" />{dateLabel(event.eventDate)}</div>
      <h2 className="mt-3 line-clamp-2 font-heading text-xl font-bold leading-snug text-slate-900 group-hover:text-emerald-800">{event.title}</h2>
      {event.shortDescription && <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{event.shortDescription}</p>}
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1.5"><Images className="h-4 w-4 text-emerald-700" />{event.imageCount || 1} {event.imageCount === 1 ? 'photo' : 'photos'}</span>
        <span className="inline-flex items-center gap-1 text-emerald-800">View moments <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
      </div>
    </div>
  </Link>
);

function EventSkeleton() {
  return <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white"><div className="aspect-[4/3] animate-pulse bg-slate-100" /><div className="space-y-3 p-6"><div className="h-3 w-28 animate-pulse rounded bg-slate-100" /><div className="h-6 w-4/5 animate-pulse rounded bg-slate-100" /><div className="h-4 w-full animate-pulse rounded bg-slate-100" /></div></div>;
}

export default function Gallery() {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    page === 1 ? setLoading(true) : setLoadingMore(true);
    api.get('/events', {
      params: { page, limit: 9, category: category || undefined, search: search || undefined, sort },
      signal: controller.signal
    }).then(({ data }) => {
      const payload = data.data || {};
      setEvents((current) => page === 1 ? payload.events || [] : [...current, ...(payload.events || [])]);
      setCategories(payload.categories || []);
      setPages(payload.pages || 1);
      setTotal(payload.total || 0);
    }).catch((requestError) => {
      if (requestError.name === 'CanceledError' || requestError.code === 'ERR_CANCELED') return;
      setError(requestError.response?.data?.message || 'We could not load the gallery. Please try again.');
      if (page === 1) setEvents([]);
    }).finally(() => {
      if (!controller.signal.aborted) {
        setLoading(false);
        setLoadingMore(false);
      }
    });
    return () => controller.abort();
  }, [page, category, search, sort]);

  const featured = !category && !search && sort === 'newest'
    ? events.find((event) => event.isFeatured)
    : null;
  const visibleEvents = featured ? events.filter((event) => event._id !== featured._id) : events;

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };
  const chooseCategory = (value) => {
    setPage(1);
    setCategory(value);
  };
  const changeSort = (value) => {
    setPage(1);
    setSort(value);
  };

  return (
    <PublicPageShell contentClassName="pt-20 sm:pt-24">
      <Seo title="Events & Moments Gallery | LakshyaCo" description="Explore LakshyaCo events, student achievements, learning activities and community moments." canonical="https://lakshyaco.in/gallery" />
      <main className="mx-auto min-h-[70vh] max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50 px-6 py-10 shadow-sm sm:px-10 sm:py-14">
          <div className="pointer-events-none absolute -right-14 -top-24 h-72 w-72 rounded-full bg-emerald-100/65 blur-3xl" />
          <div className="relative max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800"><Images className="h-4 w-4" /> Our community, in moments</span>
            <h1 className="mt-5 font-heading text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">Events &amp; Moments</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">A look back at the learning, milestones and shared experiences that bring the LakshyaCo community together.</p>
            <p className="mt-5 text-sm font-semibold text-emerald-800">{total} {total === 1 ? 'published event' : 'published events'}</p>
          </div>
        </section>

        <section className="mt-9" aria-label="Search and filter events">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <form onSubmit={submitSearch} className="relative w-full max-w-lg">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search events or categories" aria-label="Search events" className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-24 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100" />
              <button type="submit" className="absolute right-1.5 top-1.5 h-9 rounded-xl bg-emerald-800 px-4 text-xs font-bold text-white transition hover:bg-emerald-900">Search</button>
            </form>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
              Sort
              <select value={sort} onChange={(event) => changeSort(event.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-emerald-500">
                <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
              </select>
            </label>
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2" aria-label="Event categories">
            <button onClick={() => chooseCategory('')} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${!category ? 'bg-emerald-800 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800'}`}>All events</button>
            {categories.map((item) => <button key={item} onClick={() => chooseCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${category === item ? 'bg-emerald-800 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-800'}`}>{item}</button>)}
          </div>
        </section>

        {error && <div role="alert" className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">{error}</div>}

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <EventSkeleton key={index} />)}</div>
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-emerald-200 bg-white px-6 py-16 text-center">
            <Images className="mx-auto h-10 w-10 text-emerald-700" />
            <h2 className="mt-4 font-heading text-xl font-bold text-slate-900">No events found</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Try another search or category. New LakshyaCo moments will appear here when published.</p>
            {(search || category) && <button onClick={() => { setSearch(''); setSearchInput(''); setCategory(''); setPage(1); }} className="mt-5 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900">Clear filters</button>}
          </div>
        ) : (
          <>
            {featured && (
              <Link to={`/gallery/${featured.slug}`} className="group mt-7 grid overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white shadow-[0_18px_54px_-36px_rgba(15,23,42,0.5)] transition hover:border-emerald-200 md:grid-cols-[1.15fr_0.85fr]">
                <div className="relative min-h-64 overflow-hidden bg-emerald-50 md:min-h-[360px]">
                  <GalleryImage image={featured.coverImage} alt={featured.coverImage?.alt || featured.title} width={1400} className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]" />
                  <span className="absolute left-5 top-5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-900 shadow-sm">Featured event</span>
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-9">
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">{featured.category}</span>
                  <h2 className="mt-3 font-heading text-2xl font-bold leading-tight text-slate-950 sm:text-3xl">{featured.title}</h2>
                  {featured.shortDescription && <p className="mt-3 text-sm leading-6 text-slate-600">{featured.shortDescription}</p>}
                  <p className="mt-5 flex items-center gap-2 text-sm text-slate-500"><CalendarDays className="h-4 w-4 text-emerald-700" />{dateLabel(featured.eventDate)}</p>
                  <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-emerald-800">Explore this event <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                </div>
              </Link>
            )}

            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEvents.map((event) => <EventCard key={event._id} event={event} />)}
            </div>
            {page < pages && (
              <div className="mt-10 flex justify-center">
                <button onClick={() => setPage((value) => value + 1)} disabled={loadingMore} className="inline-flex min-w-44 items-center justify-center gap-2 rounded-full border border-emerald-200 bg-white px-6 py-3 text-sm font-bold text-emerald-900 shadow-sm transition hover:border-emerald-400 hover:bg-emerald-50 disabled:opacity-60">
                  {loadingMore ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Loading</> : 'Load more events'}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </PublicPageShell>
  );
}
