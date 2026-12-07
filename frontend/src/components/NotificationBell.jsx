import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Loader2, Megaphone, CalendarDays, X } from 'lucide-react';
import api from '../services/api';

const iconFor = (type) => type === 'exam_reminder' ? CalendarDays : Megaphone;
const relativeTime = (value) => {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/notifications?limit=20');
      if (res.data.success) { setItems(res.data.data || []); setUnreadCount(res.data.unreadCount || 0); }
    } catch (_) {} finally { if (!silent) setLoading(false); }
  }, []);

  useEffect(() => { load(true); const timer = window.setInterval(() => load(true), 60000); return () => window.clearInterval(timer); }, [load]);
  const openInbox = () => { setOpen((value) => !value); if (!open) load(); };
  const markAllRead = async () => { try { await api.patch('/notifications/read-all'); setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() }))); setUnreadCount(0); } catch (_) {} };
  const visit = async (item) => {
    if (!item.readAt) { try { await api.patch(`/notifications/${item._id}/read`); } catch (_) {} setItems((current) => current.map((entry) => entry._id === item._id ? { ...entry, readAt: new Date().toISOString() } : entry)); setUnreadCount((count) => Math.max(0, count - 1)); }
    setOpen(false); if (item.link) navigate(item.link);
  };

  return <div className="relative"><button onClick={openInbox} className="relative rounded-xl border border-border bg-muted/50 p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} aria-expanded={open}><Bell className="h-4 w-4" />{unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-card">{unreadCount > 9 ? '9+' : unreadCount}</span>}</button>
    {open && <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><div><h4 className="text-sm font-bold text-slate-900">Notifications</h4><p className="text-[11px] text-slate-500">Updates, announcements and reminders</p></div><div className="flex items-center gap-1"><button onClick={markAllRead} disabled={!unreadCount} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40" title="Mark all as read"><CheckCheck className="h-4 w-4" /></button><button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800" aria-label="Close notifications"><X className="h-4 w-4" /></button></div></div><div className="max-h-[min(28rem,calc(100dvh-8rem))] overflow-y-auto">{loading ? <div className="flex justify-center p-8"><Loader2 className="h-5 w-5 animate-spin text-orange-500" /></div> : items.length === 0 ? <div className="p-8 text-center"><Bell className="mx-auto h-7 w-7 text-slate-300" /><p className="mt-3 text-sm font-semibold text-slate-700">You are all caught up</p><p className="mt-1 text-xs leading-5 text-slate-500">New announcements and exam reminders will appear here.</p></div> : items.map((item) => { const Icon = iconFor(item.type); return <button key={item._id} onClick={() => visit(item)} className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-orange-50/50 ${item.readAt ? 'bg-white' : 'bg-orange-50/70'}`}><span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.type === 'exam_reminder' ? 'bg-indigo-100 text-indigo-700' : 'bg-orange-100 text-orange-700'}`}><Icon className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-2"><span className="line-clamp-1 text-sm font-semibold text-slate-900">{item.title}</span>{!item.readAt && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />}</span><span className="mt-1 block line-clamp-2 text-xs leading-5 text-slate-600">{item.message}</span><span className="mt-1.5 block text-[11px] text-slate-400">{relativeTime(item.createdAt)}</span></span></button>; })}</div></div>}
  </div>;
}
