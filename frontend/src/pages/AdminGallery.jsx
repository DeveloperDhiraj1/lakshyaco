import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Edit3, ImagePlus,
  Images, LoaderCircle, Plus, Search, Star, Trash2, Upload, X
} from 'lucide-react';
import { useDispatch } from 'react-redux';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import GalleryImage from '../components/gallery/GalleryImage';

const EMPTY_FORM = {
  title: '', slug: '', eventDate: '', shortDescription: '', description: '', category: '', isFeatured: false, isPublished: true
};
const inputClass = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100';
const textAreaClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100';

const makeSlug = (value) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 180);
const validImage = (file) => {
  const supported = ['image/jpeg', 'image/png', 'image/webp'];
  const allowedExtension = /\.(jpe?g|png|webp)$/i.test(file.name);
  return (supported.includes(file.type) || (!file.type && allowedExtension)) && file.size <= 5 * 1024 * 1024;
};
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date not set';

function useFilePreviews(files) {
  const [previews, setPreviews] = useState([]);
  useEffect(() => {
    const next = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPreviews(next);
    return () => next.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [files]);
  return previews;
}

const StatCard = ({ label, value, icon: Icon, tone }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-2 font-heading text-2xl font-bold text-slate-950">{value}</p></div>
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
    </div>
  </div>
);

export default function AdminGallery() {
  const dispatch = useDispatch();
  const [stats, setStats] = useState({ totalEvents: 0, totalImages: 0, publishedEvents: 0, draftEvents: 0 });
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [slugEdited, setSlugEdited] = useState(false);
  const [coverFile, setCoverFile] = useState(null);
  const [photoFiles, setPhotoFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [removingImage, setRemovingImage] = useState('');
  const coverFiles = useMemo(() => coverFile ? [coverFile] : [], [coverFile]);
  const coverPreview = useFilePreviews(coverFiles);
  const photoPreviews = useFilePreviews(photoFiles);

  const notify = useCallback((message, type = 'success') => dispatch(addToast({ message, type })), [dispatch]);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get('/events/admin/stats');
      setStats(data.data || {});
    } catch (error) {
      notify(error.response?.data?.message || 'Could not load gallery statistics.', 'error');
    }
  }, [notify]);

  const loadEvents = useCallback(async (signal) => {
    setLoading(true);
    try {
      const { data } = await api.get('/events/admin', {
        params: { page, limit: 10, status: status === 'all' ? undefined : status, sort, search: search || undefined },
        signal
      });
      const resultPages = Math.max(1, data.data?.pages || 1);
      setPages(resultPages);
      if (page > resultPages) {
        setPage(resultPages);
        return;
      }
      setEvents(data.data?.events || []);
    } catch (error) {
      if (error.name !== 'CanceledError' && error.code !== 'ERR_CANCELED') notify(error.response?.data?.message || 'Could not load events.', 'error');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, status, sort, search, notify]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => {
    const controller = new AbortController();
    loadEvents(controller.signal);
    return () => controller.abort();
  }, [loadEvents]);

  const resetEditor = () => {
    setEditorOpen(false);
    setEditingEvent(null);
    setForm(EMPTY_FORM);
    setSlugEdited(false);
    setCoverFile(null);
    setPhotoFiles([]);
    setUploadProgress(0);
  };

  const startCreate = () => {
    setEditingEvent(null);
    setForm(EMPTY_FORM);
    setSlugEdited(false);
    setCoverFile(null);
    setPhotoFiles([]);
    setEditorOpen(true);
  };

  const startEdit = async (summary) => {
    try {
      const { data } = await api.get(`/events/admin/${summary._id}`);
      const event = data.data;
      setEditingEvent(event);
      setForm({
        title: event.title || '', slug: event.slug || '',
        eventDate: event.eventDate ? new Date(event.eventDate).toISOString().slice(0, 10) : '',
        shortDescription: event.shortDescription || '', description: event.description || '', category: event.category || '',
        isFeatured: Boolean(event.isFeatured), isPublished: Boolean(event.isPublished)
      });
      setSlugEdited(true);
      setCoverFile(null);
      setPhotoFiles([]);
      setEditorOpen(true);
    } catch (error) {
      notify(error.response?.data?.message || 'Could not open this event.', 'error');
    }
  };

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const handleTitleChange = (value) => {
    setForm((current) => ({ ...current, title: value, ...(!slugEdited ? { slug: makeSlug(value) } : {}) }));
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const saveEvent = async (event) => {
    event.preventDefault();
    if (!editingEvent && !coverFile) {
      notify('Choose a cover image before creating the event.', 'error');
      return;
    }
    if (photoFiles.length > 12) {
      notify('Select at most 12 event photos in one upload.', 'error');
      return;
    }

    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, typeof value === 'boolean' ? String(value) : value));
    if (coverFile) body.append('cover', coverFile);
    photoFiles.forEach((file) => body.append('images', file));
    setSaving(true);
    setUploadProgress(0);
    try {
      const url = editingEvent ? `/events/${editingEvent._id}` : '/events';
      const response = editingEvent
        ? await api.put(url, body, { onUploadProgress: (event) => setUploadProgress(event.total ? Math.round(event.loaded / event.total * 100) : 0) })
        : await api.post(url, body, { onUploadProgress: (event) => setUploadProgress(event.total ? Math.round(event.loaded / event.total * 100) : 0) });
      const duplicateMessage = response.data.duplicatesSkipped
        ? ` ${response.data.duplicatesSkipped} duplicate ${response.data.duplicatesSkipped === 1 ? 'photo was' : 'photos were'} skipped.`
        : '';
      const publishMessage = form.isPublished
        ? ' It is published and will appear on the homepage and gallery.'
        : ' It is a draft; click Publish in the event list to show it on the website.';
      notify(`${editingEvent ? 'Event updated.' : 'Event created.'}${publishMessage}${duplicateMessage}`);
      resetEditor();
      await Promise.all([loadStats(), loadEvents()]);
      return response.data;
    } catch (error) {
      const message = error.response?.data?.message
        || (error.response ? `Upload failed with HTTP ${error.response.status}.` : `Upload could not reach the server: ${error.message}`);
      notify(message, 'error');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (event) => {
    try {
      await api.patch(`/events/${event._id}/publish`, { isPublished: !event.isPublished });
      notify(event.isPublished ? 'Event moved to drafts.' : 'Event published.');
      await Promise.all([loadStats(), loadEvents()]);
    } catch (error) {
      notify(error.response?.data?.message || 'Could not update publish status.', 'error');
    }
  };

  const toggleFeatured = async (event) => {
    try {
      await api.patch(`/events/${event._id}/featured`, { isFeatured: !event.isFeatured });
      notify(event.isFeatured ? 'Featured status removed.' : 'Event marked as featured.');
      await loadEvents();
    } catch (error) {
      notify(error.response?.data?.message || 'Could not update featured status.', 'error');
    }
  };

  const deleteEvent = async (event) => {
    if (!window.confirm(`Delete “${event.title}” and its uploaded photos? This cannot be undone.`)) return;
    try {
      await api.delete(`/events/${event._id}`);
      notify('Event and its photos deleted.');
      await Promise.all([loadStats(), loadEvents()]);
    } catch (error) {
      notify(error.response?.data?.message || 'Could not delete this event.', 'error');
    }
  };

  const removePhoto = async (photo) => {
    if (!window.confirm('Remove this photo from the event gallery?')) return;
    setRemovingImage(photo._id);
    try {
      const { data } = await api.delete(`/events/${editingEvent._id}/images/${photo._id}`);
      setEditingEvent(data.data);
      notify('Photo removed.');
      await loadStats();
    } catch (error) {
      notify(error.response?.data?.message || 'Could not remove this photo.', 'error');
    } finally {
      setRemovingImage('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7 pb-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700"><Images className="h-4 w-4" /> LakshyaCo media</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight text-slate-950">Gallery Management</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Create event albums, manage photographs and publish community moments to the website.</p>
        </div>
        <button onClick={startCreate} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900"><Plus className="h-4 w-4" /> Create event</button>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-950">
        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
        <p><strong>Homepage visibility:</strong> only published events appear on Home and the public gallery. New events are set to publish by default; uncheck “Publish now” if you want to save a draft.</p>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Gallery statistics">
        <StatCard label="Total events" value={stats.totalEvents || 0} icon={CalendarDays} tone="bg-emerald-50 text-emerald-800" />
        <StatCard label="Uploaded images" value={stats.totalImages || 0} icon={Images} tone="bg-sky-50 text-sky-800" />
        <StatCard label="Published" value={stats.publishedEvents || 0} icon={Check} tone="bg-teal-50 text-teal-800" />
        <StatCard label="Drafts" value={stats.draftEvents || 0} icon={Clock3} tone="bg-orange-50 text-orange-800" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
          <form onSubmit={submitSearch} className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search event title" aria-label="Search event title" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-20 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100" />
            <button className="absolute right-1 top-1 h-8 rounded-lg bg-slate-100 px-3 text-xs font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900">Search</button>
          </form>
          <div className="flex flex-wrap gap-2">
            <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter by status" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500"><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option></select>
            <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} aria-label="Sort events" className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-emerald-500"><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">{Array.from({ length: 4 }, (_, index) => <div key={index} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}</div>
        ) : events.length === 0 ? (
          <div className="px-5 py-16 text-center"><Images className="mx-auto h-10 w-10 text-emerald-700" /><h2 className="mt-4 font-heading text-lg font-bold text-slate-900">No events yet</h2><p className="mt-2 text-sm text-slate-500">Create your first event album to start building the LakshyaCo moments gallery.</p><button onClick={startCreate} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Create an event</button></div>
        ) : (
          <div className="divide-y divide-slate-100">
            {events.map((event) => (
              <article key={event._id} className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/60 sm:flex-row sm:items-center sm:p-5">
                <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl bg-emerald-50 sm:w-36"><GalleryImage image={event.coverImage} alt={event.title} width={400} className="h-full w-full object-cover" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-heading text-base font-bold text-slate-900">{event.title}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${event.isPublished ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{event.isPublished ? 'Published' : 'Draft'}</span>
                    {event.isFeatured && <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-bold text-orange-800"><Star className="h-3 w-3 fill-current" /> Featured</span>}
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-slate-500">{event.shortDescription || 'No short description added.'}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500"><span>{event.category}</span><span>{formatDate(event.eventDate)}</span><span>{event.imageCount || 1} photos</span><span className="text-slate-400">/{event.slug}</span></div>
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  <button onClick={() => startEdit(event)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"><Edit3 className="h-3.5 w-3.5" /> Edit</button>
                  <button onClick={() => toggleFeatured(event)} title={event.isFeatured ? 'Remove featured status' : 'Mark featured'} aria-label={event.isFeatured ? 'Remove featured status' : 'Mark featured'} className={`flex h-9 w-9 items-center justify-center rounded-lg border ${event.isFeatured ? 'border-orange-200 bg-orange-50 text-orange-800' : 'border-slate-200 bg-white text-slate-500 hover:border-orange-200 hover:text-orange-700'}`}><Star className={`h-4 w-4 ${event.isFeatured ? 'fill-current' : ''}`} /></button>
                  <button onClick={() => togglePublished(event)} className={`h-9 rounded-lg px-3 text-xs font-bold ${event.isPublished ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100' : 'bg-emerald-800 text-white hover:bg-emerald-900'}`}>{event.isPublished ? 'Unpublish' : 'Publish'}</button>
                  <button onClick={() => deleteEvent(event)} title="Delete event" aria-label={`Delete ${event.title}`} className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-100 bg-white text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && events.length > 0 && <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 sm:px-5"><p className="text-xs text-slate-500">Page {page} of {pages}</p><div className="flex gap-2"><button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1} aria-label="Previous page" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button><button onClick={() => setPage((value) => Math.min(pages, value + 1))} disabled={page >= pages} aria-label="Next page" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button></div></div>}
      </section>

      {editorOpen && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) resetEditor(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="gallery-editor-title" className="flex max-h-[96vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
              <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Gallery workspace</p><h2 id="gallery-editor-title" className="mt-1 font-heading text-xl font-bold text-slate-950">{editingEvent ? 'Edit event' : 'Create an event'}</h2></div>
              <button onClick={resetEditor} disabled={saving} aria-label="Close editor" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50"><X className="h-4 w-4" /></button>
            </div>

            <form onSubmit={saveEvent} className="min-h-0 flex-1 overflow-y-auto">
              <div className="space-y-6 p-5 sm:p-7">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Event information</h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Event title *<input required maxLength={140} value={form.title} onChange={(event) => handleTitleChange(event.target.value)} className={inputClass} placeholder="Annual student meet, science fair…" /></label>
                    <label className="text-xs font-semibold text-slate-600">Event slug *<input required maxLength={180} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => { setSlugEdited(true); setField('slug', makeSlug(event.target.value)); }} className={inputClass} placeholder="annual-student-meet" /><span className="mt-1 block font-normal text-slate-400">Public link: /gallery/{form.slug || 'event-slug'}</span></label>
                    <label className="text-xs font-semibold text-slate-600">Category *<input required maxLength={80} value={form.category} onChange={(event) => setField('category', event.target.value)} className={inputClass} placeholder="Workshop, achievement, campus…" /></label>
                    <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Event date *<input required type="date" value={form.eventDate} onChange={(event) => setField('eventDate', event.target.value)} className={inputClass} /></label>
                    <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Short description<textarea maxLength={320} rows={2} value={form.shortDescription} onChange={(event) => setField('shortDescription', event.target.value)} className={textAreaClass} placeholder="A concise introduction shown on event cards." /><span className="mt-1 block text-right font-normal text-slate-400">{form.shortDescription.length}/320</span></label>
                    <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Detailed description<textarea maxLength={10000} rows={5} value={form.description} onChange={(event) => setField('description', event.target.value)} className={textAreaClass} placeholder="Share what happened, what students learned and the highlights from this event." /><span className="mt-1 block text-right font-normal text-slate-400">{form.description.length}/10,000</span></label>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-5">
                  <h3 className="text-sm font-bold text-slate-900">Event photographs</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">JPG, PNG or WEBP, up to 5 MB per image. Cloudinary optimizes images for delivery.</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Cover image {editingEvent ? '(optional replacement)' : '*'}</label>
                      <label className="mt-1.5 flex min-h-32 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/50 transition hover:border-emerald-400">
                        {coverPreview[0]?.url || (!coverFile && editingEvent?.coverImage?.url) ? <GalleryImage image={coverPreview[0]?.url || editingEvent.coverImage} alt="Selected cover image preview" width={600} className="h-40 w-full object-cover" /> : <span className="flex flex-col items-center gap-2 px-4 py-6 text-center text-xs font-semibold text-emerald-800"><ImagePlus className="h-6 w-6" />Choose cover photo</span>}
                        <input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file && !validImage(file)) notify('Choose a JPG, PNG or WEBP image up to 5 MB.', 'error'); else setCoverFile(file || null); event.target.value = ''; }} />
                      </label>
                      {coverFile && <button type="button" onClick={() => setCoverFile(null)} className="mt-2 text-xs font-semibold text-rose-600">Remove selected cover</button>}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600">Add event photos (up to 12 per upload)</label>
                      <label className="mt-1.5 flex min-h-32 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 transition hover:border-emerald-400 hover:bg-emerald-50/60">
                        <span className="flex flex-col items-center gap-2 px-4 py-6 text-center text-xs font-semibold text-slate-600"><Upload className="h-6 w-6 text-emerald-800" />Select multiple photos</span>
                        <input type="file" multiple accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" className="sr-only" onChange={(event) => { const selected = Array.from(event.target.files || []); if (selected.some((file) => !validImage(file))) notify('Every photo must be JPG, PNG or WEBP and no larger than 5 MB.', 'error'); else if (photoFiles.length + selected.length > 12) notify('Select at most 12 photos in one event upload.', 'error'); else setPhotoFiles((current) => [...current, ...selected]); event.target.value = ''; }} />
                      </label>
                    </div>
                  </div>

                  {editingEvent?.images?.length > 0 && <div className="mt-5"><p className="mb-2 text-xs font-semibold text-slate-600">Uploaded photos ({editingEvent.images.length})</p><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{editingEvent.images.map((photo) => <div key={photo._id} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100"><GalleryImage image={photo} alt={photo.alt || 'Event photo'} width={300} className="h-full w-full object-cover" /><button type="button" onClick={() => removePhoto(photo)} disabled={removingImage === photo._id} aria-label="Remove photo" className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white opacity-100 transition hover:bg-rose-600 sm:opacity-0 sm:group-hover:opacity-100">{removingImage === photo._id ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}</button></div>)}</div></div>}

                  {photoPreviews.length > 0 && <div className="mt-5"><div className="mb-2 flex items-center justify-between"><p className="text-xs font-semibold text-slate-600">Selected photos ({photoPreviews.length})</p><button type="button" onClick={() => setPhotoFiles([])} className="text-xs font-semibold text-rose-600">Clear all</button></div><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{photoPreviews.map(({ file, url }, index) => <div key={`${file.name}-${file.lastModified}-${index}`} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100"><img src={url} alt={`Selected photo ${index + 1}`} className="h-full w-full object-cover" /><button type="button" onClick={() => setPhotoFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove ${file.name}`} className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-rose-600"><X className="h-3.5 w-3.5" /></button></div>)}</div></div>}
                </div>

                <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.isFeatured} onChange={(event) => setField('isFeatured', event.target.checked)} className="h-4 w-4 accent-emerald-800" /><Star className="h-4 w-4 text-orange-600" /> Featured event</label>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.isPublished} onChange={(event) => setField('isPublished', event.target.checked)} className="h-4 w-4 accent-emerald-800" /> Publish now</label>
                  </div>
                  {saving && <span className="text-xs font-semibold text-emerald-800">Uploading {uploadProgress}%</span>}
                </div>
                {saving && <div className="h-2 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-emerald-700 transition-all" style={{ width: `${uploadProgress}%` }} /></div>}
              </div>

              <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
                <button type="button" onClick={resetEditor} disabled={saving} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-800 px-5 text-sm font-bold text-white transition hover:bg-emerald-900 disabled:opacity-60">{saving ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Saving…</> : <><Check className="h-4 w-4" /> {editingEvent ? 'Save changes' : 'Create event'}</>}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
