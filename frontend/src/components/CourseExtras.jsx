import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  FileText, MessageCircle, LifeBuoy, Upload, Trash2, Loader2, Send,
  Heart, CornerDownRight, Paperclip, X, Tag, Clock, Download, ShieldCheck
} from 'lucide-react';
import GlassCard from './ui/GlassCard';
import {
  fetchNotes, uploadNote, deleteNote
} from '../store/slices/noteSlice';
import {
  fetchComments, postComment, removeComment, likeComment
} from '../store/slices/commentSlice';
import {
  fetchTickets, createTicket, replyToTicket, removeTicket
} from '../store/slices/supportSlice';
import { addToast } from '../store/slices/uiSlice';

const TABS = [
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'comments', label: 'Comments', icon: MessageCircle },
  { id: 'support', label: 'Support', icon: LifeBuoy }
];

const formatBytes = (b) => {
  if (!b) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

// For Cloudinary URLs, inject `fl_attachment` so the browser downloads the
// file instead of opening it inline. Falls back to the raw URL otherwise.
const forceDownloadUrl = (url) => {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('res.cloudinary.com')) return url;
  if (url.includes('/fl_attachment')) return url;
  return url.replace(/\/upload\//, '/upload/fl_attachment/');
};

const timeAgo = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
};

export default function CourseExtras({ courseId, lessonId }) {
  const [tab, setTab] = useState('notes');
  if (!courseId) return null;

  return (
    <GlassCard className="!p-0 overflow-hidden" hover={false}>
      <div className="flex border-b border-slate-100 dark:border-white/5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-2 px-3 py-3 text-xs font-bold uppercase tracking-[0.15em] transition sm:text-sm ${
                active
                  ? 'border-b-2 border-neon-cyan text-slate-900 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>
      <div className="p-4 sm:p-6">
        {tab === 'notes' && <NotesPanel courseId={courseId} lessonId={lessonId} />}
        {tab === 'comments' && <CommentsPanel courseId={courseId} lessonId={lessonId} />}
        {tab === 'support' && <SupportPanel courseId={courseId} lessonId={lessonId} />}
      </div>
    </GlassCard>
  );
}

/* -------------------- NOTES -------------------- */
function NotesPanel({ courseId, lessonId }) {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const bucket = useSelector((s) => s.notes.byCourse[courseId]) || { list: [], loading: false };
  const uploading = useSelector((s) => s.notes.uploading);

  const isAdmin = user?.role === 'admin';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [scope, setScope] = useState('lesson');
  const fileRef = useRef(null);

  useEffect(() => {
    dispatch(fetchNotes({ courseId }));
  }, [dispatch, courseId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      dispatch(addToast({ message: 'Title is required', type: 'error' }));
      return;
    }
    if (!file) {
      dispatch(addToast({ message: 'Please select a file (PDF / image)', type: 'error' }));
      return;
    }
    const fd = new FormData();
    fd.append('title', title.trim());
    if (description.trim()) fd.append('description', description.trim());
    if (scope === 'lesson' && lessonId) fd.append('lessonId', lessonId);
    fd.append('file', file);
    const action = await dispatch(uploadNote({ courseId, formData: fd }));
    if (action.type.endsWith('/fulfilled')) {
      setTitle('');
      setDescription('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      dispatch(addToast({ message: 'Note uploaded', type: 'success' }));
    } else {
      dispatch(addToast({ message: action.payload || 'Upload failed', type: 'error' }));
    }
  };

  const handleDelete = async (noteId) => {
    if (!window.confirm('Delete this note for everyone?')) return;
    const action = await dispatch(deleteNote({ courseId, noteId }));
    if (action.type.endsWith('/fulfilled')) {
      dispatch(addToast({ message: 'Note deleted', type: 'success' }));
    }
  };

  const visible = bucket.list.filter((n) => {
    if (!lessonId) return true;
    return !n.lesson || String(n.lesson) === String(lessonId);
  });

  return (
    <div className="space-y-5">
      {isAdmin ? (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-neon-purple/30 bg-neon-purple/[0.04] p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-neon-purple">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin upload
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title (e.g. Chapter 1 summary)"
            className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:border-neon-cyan focus:outline-none"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description (optional)"
            rows={2}
            className="w-full resize-none rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:border-neon-cyan focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-white/[0.08] cursor-pointer">
              <Paperclip className="h-3.5 w-3.5" />
              <span>{file ? file.name : 'Choose file (PDF / image, ≤5MB)'}</span>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            {lessonId && (
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-2 py-2 text-xs text-slate-700 dark:text-slate-200 focus:border-neon-cyan focus:outline-none"
              >
                <option value="lesson">This lesson</option>
                <option value="course">Whole course</option>
              </select>
            )}
            <button
              type="submit"
              disabled={uploading}
              className="ml-auto inline-flex items-center gap-2 rounded-full bg-gradient-blue-purple px-4 py-2 text-xs font-bold text-slate-900 dark:text-white shadow-neon-blue disabled:opacity-50"
            >
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              Upload
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.02] p-3 text-xs text-slate-500 dark:text-slate-400">
          Notes shared by your instructor. Tap a file to view or download.
        </div>
      )}

      {bucket.loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-neon-cyan" />
        </div>
      ) : visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          {isAdmin ? 'No notes yet — upload the first one.' : 'No notes available yet.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((n) => (
            <li
              key={n._id}
              className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] p-3"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neon-blue/15 text-neon-cyan">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <a
                  href={n.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-sm font-semibold text-slate-900 dark:text-white hover:text-neon-cyan"
                >
                  {n.title}
                </a>
                {n.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{n.description}</p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                  <span>{n.uploaderName || 'Instructor'}</span>
                  <span className="rounded-full bg-neon-purple/15 px-2 py-0.5 text-neon-purple">Admin</span>
                  <span>·</span>
                  <span>{timeAgo(n.createdAt)}</span>
                  {n.fileSize > 0 && (<><span>·</span><span>{formatBytes(n.fileSize)}</span></>)}
                </div>
              </div>
              <a
                href={forceDownloadUrl(n.fileUrl)}
                target="_blank"
                rel="noreferrer"
                download={n.fileName || n.title}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/[0.08]"
                title="Download"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </a>
              {isAdmin && (
                <button
                  onClick={() => handleDelete(n._id)}
                  className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* -------------------- COMMENTS -------------------- */
function CommentsPanel({ courseId, lessonId }) {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const bucket = useSelector((s) => s.comments.byCourse[courseId]) || { list: [], loading: false };
  const posting = useSelector((s) => s.comments.posting);

  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    dispatch(fetchComments({ courseId }));
  }, [dispatch, courseId]);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const action = await dispatch(postComment({ courseId, text: text.trim(), lessonId }));
    if (action.type.endsWith('/fulfilled')) {
      setText('');
    }
  };

  const handleReply = async (parentId) => {
    if (!replyText.trim()) return;
    const action = await dispatch(postComment({ courseId, text: replyText.trim(), parentId, lessonId }));
    if (action.type.endsWith('/fulfilled')) {
      setReplyText('');
      setReplyTo(null);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handlePost} className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.02] p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-neon-cyan">
          <MessageCircle className="h-3.5 w-3.5" /> Add a comment
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Share a question or insight…"
          rows={3}
          className="w-full resize-none rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:border-neon-cyan focus:outline-none"
        />
        <div className="mt-2 flex justify-end">
          <button
            type="submit"
            disabled={posting || !text.trim()}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-blue-purple px-4 py-2 text-xs font-bold text-slate-900 dark:text-white shadow-neon-blue disabled:opacity-50"
          >
            {posting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Post
          </button>
        </div>
      </form>

      {bucket.loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-neon-cyan" />
        </div>
      ) : bucket.list.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No comments yet — start the discussion.
        </p>
      ) : (
        <ul className="space-y-3">
          {bucket.list.map((c) => (
            <CommentItem
              key={c._id}
              comment={c}
              currentUser={user}
              onDelete={(id) => dispatch(removeComment({ courseId, commentId: id }))}
              onLike={(id) => dispatch(likeComment({ courseId, commentId: id }))}
              onReplyToggle={() => setReplyTo(replyTo === c._id ? null : c._id)}
              replyOpen={replyTo === c._id}
              replyText={replyText}
              setReplyText={setReplyText}
              onReplySubmit={() => handleReply(c._id)}
              posting={posting}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function CommentItem({
  comment, currentUser, onDelete, onLike, onReplyToggle,
  replyOpen, replyText, setReplyText, onReplySubmit, posting
}) {
  const canDelete = currentUser && (
    currentUser.role === 'admin' || String(comment.user) === String(currentUser.id)
  );
  return (
    <li className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] p-3">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-blue-purple text-xs font-bold text-slate-900 dark:text-white">
          {(comment.userName || '?').slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-900 dark:text-white">{comment.userName || 'User'}</span>
            {comment.userRole === 'admin' && (
              <span className="rounded-full bg-neon-purple/15 px-2 py-0.5 text-[10px] text-neon-purple">Admin</span>
            )}
            <span className="text-slate-500">{timeAgo(comment.createdAt)}</span>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{comment.text}</p>
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <button
              onClick={() => onLike(comment._id)}
              className="inline-flex items-center gap-1 hover:text-rose-400"
            >
              <Heart className="h-3.5 w-3.5" />
              {comment.likesCount ?? (comment.likes?.length || 0)}
            </button>
            <button
              onClick={onReplyToggle}
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
            >
              <CornerDownRight className="h-3.5 w-3.5" /> Reply
            </button>
            {canDelete && (
              <button
                onClick={() => onDelete(comment._id)}
                className="ml-auto inline-flex items-center gap-1 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {replyOpen && (
        <div className="mt-3 pl-12">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply…"
            rows={2}
            className="w-full resize-none rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:border-neon-cyan focus:outline-none"
          />
          <div className="mt-2 flex justify-end">
            <button
              onClick={onReplySubmit}
              disabled={posting || !replyText.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white hover:bg-white/[0.14] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> Reply
            </button>
          </div>
        </div>
      )}

      {(comment.replies?.length || 0) > 0 && (
        <ul className="mt-3 space-y-2 border-l border-slate-100 dark:border-white/5 pl-3">
          {comment.replies.map((r) => {
            const canDelR = currentUser && (
              currentUser.role === 'admin' || String(r.user) === String(currentUser.id)
            );
            return (
              <li key={r._id} className="rounded-lg bg-white/[0.02] p-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-white">{r.userName || 'User'}</span>
                  {r.userRole === 'admin' && (
                    <span className="rounded-full bg-neon-purple/15 px-2 py-0.5 text-[10px] text-neon-purple">Admin</span>
                  )}
                  <span className="text-slate-500">{timeAgo(r.createdAt)}</span>
                  {canDelR && (
                    <button
                      onClick={() => onDelete(r._id)}
                      className="ml-auto text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300">{r.text}</p>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

/* -------------------- SUPPORT -------------------- */
const STATUS_STYLES = {
  open: 'bg-orange-500/15 text-orange-300',
  in_progress: 'bg-neon-blue/15 text-neon-cyan',
  resolved: 'bg-emerald-500/15 text-emerald-300',
  closed: 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
};

function SupportPanel({ courseId, lessonId }) {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const bucket = useSelector((s) => s.support.byCourse[courseId]) || { list: [], loading: false };
  const saving = useSelector((s) => s.support.saving);

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState('normal');
  const [showForm, setShowForm] = useState(false);
  const [openTicketId, setOpenTicketId] = useState(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    dispatch(fetchTickets({ courseId }));
  }, [dispatch, courseId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      dispatch(addToast({ message: 'Subject and message are required', type: 'error' }));
      return;
    }
    const action = await dispatch(createTicket({
      courseId, subject: subject.trim(), message: message.trim(),
      lessonId, priority
    }));
    if (action.type.endsWith('/fulfilled')) {
      setSubject(''); setMessage(''); setPriority('normal'); setShowForm(false);
      dispatch(addToast({ message: 'Ticket raised — our team will get back soon', type: 'success' }));
    }
  };

  const handleReply = async (ticketId) => {
    if (!replyText.trim()) return;
    const action = await dispatch(replyToTicket({ courseId, ticketId, message: replyText.trim() }));
    if (action.type.endsWith('/fulfilled')) {
      setReplyText('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-neon-cyan">Help & Support</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Raise a ticket and our team will respond.</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-blue-purple px-4 py-2 text-xs font-bold text-slate-900 dark:text-white shadow-neon-blue"
        >
          {showForm ? <X className="h-3.5 w-3.5" /> : <LifeBuoy className="h-3.5 w-3.5" />}
          {showForm ? 'Cancel' : 'New ticket'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.02] p-4">
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:border-neon-cyan focus:outline-none"
          />
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your issue in detail…"
            rows={4}
            className="w-full resize-none rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:border-neon-cyan focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-2 py-2 text-xs text-slate-700 dark:text-slate-200 focus:border-neon-cyan focus:outline-none"
            >
              <option value="low">Low priority</option>
              <option value="normal">Normal priority</option>
              <option value="high">High priority</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="ml-auto inline-flex items-center gap-2 rounded-full bg-gradient-blue-purple px-4 py-2 text-xs font-bold text-slate-900 dark:text-white shadow-neon-blue disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Submit
            </button>
          </div>
        </form>
      )}

      {bucket.loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-neon-cyan" />
        </div>
      ) : bucket.list.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No tickets yet. Click "New ticket" to raise one.
        </p>
      ) : (
        <ul className="space-y-2">
          {bucket.list.map((t) => {
            const open = openTicketId === t._id;
            const canDelete = user && (user.role === 'admin' || String(t.user) === String(user.id));
            return (
              <li key={t._id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03]">
                <button
                  onClick={() => setOpenTicketId(open ? null : t._id)}
                  className="flex w-full items-start gap-3 p-3 text-left hover:bg-white/[0.04]"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-300">
                    <LifeBuoy className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{t.subject}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                      <span className={`rounded-full px-2 py-0.5 ${STATUS_STYLES[t.status]}`}>
                        {t.status.replace('_', ' ')}
                      </span>
                      <span className="inline-flex items-center gap-1"><Tag className="h-3 w-3" /> {t.priority}</span>
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {timeAgo(t.createdAt)}</span>
                      <span>· {t.replies?.length || 0} replies</span>
                    </div>
                  </div>
                </button>
                {open && (
                  <div className="border-t border-slate-100 dark:border-white/5 p-3">
                    <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">{t.message}</p>

                    {t.replies?.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {t.replies.map((r) => (
                          <li key={r._id} className="rounded-lg bg-white/[0.04] p-2">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-semibold text-slate-900 dark:text-white">{r.userName || 'User'}</span>
                              {r.userRole === 'admin' && (
                                <span className="rounded-full bg-neon-purple/15 px-2 py-0.5 text-[10px] text-neon-purple">Admin</span>
                              )}
                              <span className="text-slate-500">{timeAgo(r.createdAt)}</span>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-300">{r.message}</p>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-3 flex items-end gap-2">
                      <textarea
                        value={openTicketId === t._id ? replyText : ''}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={user?.role === 'admin' ? 'Reply as admin…' : 'Add a follow-up…'}
                        rows={2}
                        className="flex-1 resize-none rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-500 focus:border-neon-cyan focus:outline-none"
                      />
                      <button
                        onClick={() => handleReply(t._id)}
                        disabled={!replyText.trim()}
                        className="inline-flex items-center gap-1 rounded-full bg-gradient-blue-purple px-3 py-2 text-xs font-bold text-slate-900 dark:text-white shadow-neon-blue disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => dispatch(removeTicket({ courseId, ticketId: t._id }))}
                          className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
