import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Bell, CalendarDays, ChevronLeft, ChevronRight, Clock3, ExternalLink, Loader2 } from 'lucide-react';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import api from '../services/api';

const dateKey = (value) => value ? new Date(value).toISOString().slice(0, 10) : '';
const dateLabel = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ExamCalendar() {
  const { token } = useSelector((state) => state.auth);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [items, setItems] = useState([]);
  const [reminders, setReminders] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const response = await api.get('/exam-notifications?limit=50');
      setItems(response.data.data || []);
      if (token) {
        const reminderResponse = await api.get('/exam-notifications/reminders/mine');
        setReminders(new Set((reminderResponse.data.data || []).map((reminder) => String(reminder.examNotification))));
      }
    } catch (_) { setItems([]); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [token]);

  const eventsByDate = useMemo(() => {
    const map = {};
    items.forEach((item) => {
      [['applicationStart', 'Applications open', 'emerald'], ['applicationEnd', 'Application deadline', 'rose'], ['examDate', 'Exam date', 'indigo']].forEach(([field, label, tone]) => {
        const key = dateKey(item[field]);
        if (key) (map[key] ||= []).push({ item, label, tone, date: item[field], field });
      });
    });
    return map;
  }, [items]);

  const days = useMemo(() => {
    const start = new Date(month.getFullYear(), month.getMonth(), 1);
    const firstDay = (start.getDay() + 6) % 7;
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: firstDay + count }, (_, index) => index < firstDay ? null : new Date(month.getFullYear(), month.getMonth(), index - firstDay + 1));
  }, [month]);

  const currentMonthEvents = Object.entries(eventsByDate).filter(([key]) => { const value = new Date(`${key}T00:00:00`); return value.getFullYear() === month.getFullYear() && value.getMonth() === month.getMonth(); }).flatMap(([, events]) => events).sort((a, b) => new Date(a.date) - new Date(b.date));
  const toggleReminder = async (event) => {
    if (!token || event.field !== 'applicationEnd') return;
    setSavingId(event.item._id);
    try {
      const response = await api.post(`/exam-notifications/${event.item._id}/reminder`);
      setReminders((current) => { const next = new Set(current); response.data.enabled ? next.add(String(event.item._id)) : next.delete(String(event.item._id)); return next; });
    } catch (_) {} finally { setSavingId(''); }
  };
  const previousMonth = () => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1));
  const nextMonth = () => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1));

  return <div className="min-h-screen bg-slate-50 text-slate-900"><Seo title="Government Exam Calendar" description="Track application dates, last dates and exam dates for the latest government recruitments in one calendar." /><SiteHeader />
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8"><section className="rounded-3xl border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-orange-50 p-6 sm:p-10"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><span className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-800"><CalendarDays className="h-3.5 w-3.5" />Plan your preparation</span><h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">Government Exam Calendar</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Track application opening dates, deadlines, and examination dates without missing an important update.</p></div><Link to="/exam-notifications" className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800">All notifications <ExternalLink className="h-4 w-4" /></Link></div></section>
      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"><section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6"><button onClick={previousMonth} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Previous month"><ChevronLeft className="h-5 w-5" /></button><h2 className="font-display text-lg font-bold">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h2><button onClick={nextMonth} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Next month"><ChevronRight className="h-5 w-5" /></button></div><div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 px-2 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <span key={day}>{day}</span>)}</div><div className="grid grid-cols-7 p-2 sm:p-3">{days.map((day, index) => { if (!day) return <div key={`blank-${index}`} className="min-h-20 border border-transparent sm:min-h-28" />; const key = dateKey(day); const events = eventsByDate[key] || []; const today = key === dateKey(new Date()); return <div key={key} className={`min-h-20 overflow-hidden border border-slate-100 p-1.5 sm:min-h-28 sm:p-2 ${today ? 'bg-orange-50/70' : ''}`}><span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${today ? 'bg-orange-500 text-white' : 'text-slate-600'}`}>{day.getDate()}</span><div className="mt-1 space-y-1">{events.slice(0, 2).map((event, eventIndex) => <Link key={`${event.item._id}-${event.field}-${eventIndex}`} to={`/exam-notifications/${event.item._id}`} title={`${event.label}: ${event.item.title}`} className={`block truncate rounded px-1 py-0.5 text-[9px] font-semibold sm:text-[10px] ${event.tone === 'rose' ? 'bg-rose-100 text-rose-700' : event.tone === 'indigo' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'}`}>{event.label}</Link>)}{events.length > 2 && <p className="px-1 text-[9px] text-slate-400">+{events.length - 2} more</p>}</div></div>; })}</div></section>
        <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><Clock3 className="h-5 w-5 text-orange-600" /><h2 className="font-display text-lg font-bold">This month</h2></div><p className="mt-1 text-xs leading-5 text-slate-500">Important dates from published notifications.</p>{loading ? <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div> : currentMonthEvents.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No scheduled dates this month.</p> : <div className="mt-5 space-y-3">{currentMonthEvents.map((event, index) => <div key={`${event.item._id}-${event.field}-${index}`} className="rounded-2xl border border-slate-100 p-3"><div className="flex items-start justify-between gap-3"><div><p className={`text-[11px] font-bold uppercase tracking-wide ${event.tone === 'rose' ? 'text-rose-600' : event.tone === 'indigo' ? 'text-indigo-600' : 'text-emerald-600'}`}>{event.label}</p><Link to={`/exam-notifications/${event.item._id}`} className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-slate-800 hover:text-orange-700">{event.item.title}</Link><p className="mt-1 text-xs text-slate-500">{dateLabel(event.date)}</p></div>{event.field === 'applicationEnd' && <button onClick={() => toggleReminder(event)} disabled={savingId === event.item._id || !token} title={token ? 'Toggle deadline reminder' : 'Login to set a reminder'} className={`shrink-0 rounded-xl p-2 transition ${reminders.has(String(event.item._id)) ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500 hover:bg-orange-50 hover:text-orange-700'} disabled:cursor-not-allowed disabled:opacity-60`}><Bell className="h-4 w-4" /></button>}</div></div>)}</div>}{!token && <Link to="/login" className="mt-5 block rounded-xl bg-orange-500 px-4 py-3 text-center text-sm font-bold text-slate-950">Login to set deadline reminders</Link>}</aside></div>
      <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-600"><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Applications open</span><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-rose-500" />Application deadline</span><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-indigo-500" />Exam date</span></div>
    </main><LakshyaCoFooter /></div>;
}
