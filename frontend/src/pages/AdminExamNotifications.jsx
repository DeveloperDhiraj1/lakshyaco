import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Eye, Loader2, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import api from '../services/api';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { useDispatch } from 'react-redux';
import { addToast } from '../store/slices/uiSlice';

const newFeeRow = () => ({ category: '', amount: '', note: '' });
const blank = {
  title: '', organization: '', category: 'Government', description: '', articleContent: '',
  vacancies: '', ageLimit: '', selectionProcess: '', syllabus: '', howToApply: '',
  applicationStart: '', applicationEnd: '', examDate: '', officialUrl: '', notificationUrl: '',
  sourceUrl: '', sourceVerifiedAt: '', fee: '', feeDetails: [newFeeRow()], eligibility: '',
  editorialReviewed: false, status: 'draft',
};
const categories = ['Government', 'Central Government', 'Bihar Government', 'SSC', 'Railway', 'Banking', 'Police', 'Teaching', 'Defence'];
const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white';

const plainText = (value = '') => {
  if (typeof document === 'undefined') return String(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const node = document.createElement('div');
  node.innerHTML = value;
  return (node.textContent || '').replace(/\s+/g, ' ').trim();
};

const examFactCount = (form) => {
  const hasFee = form.feeDetails?.some((value) => value.category || value.amount || value.note);
  return [
    form.vacancies, form.ageLimit, form.eligibility, form.selectionProcess, form.syllabus,
    form.howToApply, form.applicationStart, form.applicationEnd, form.examDate, hasFee,
  ].filter((value) => String(value || '').trim()).length;
};

const getPublishIssues = (form) => {
  const issues = [];
  if ((form.description || '').trim().length < 60) issues.push('Add an original summary with at least 60 characters.');
  if (plainText(form.articleContent).length < 300) issues.push('Write at least 300 characters of exam-specific article content.');
  if (!(form.sourceUrl || form.officialUrl || form.notificationUrl)) issues.push('Add an official source/reference link.');
  if (!form.sourceVerifiedAt) issues.push('Record when the official information was last verified.');
  if (examFactCount(form) < 2) issues.push('Add at least two verified exam-specific facts.');
  if (!form.editorialReviewed) issues.push('Confirm that you verified the facts and added original reader-focused guidance.');
  return issues;
};

export default function AdminExamNotifications() {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ ...blank });
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(false);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const setFee = (index, key, value) => set('feeDetails', form.feeDetails.map((fee, i) => i === index ? { ...fee, [key]: value } : fee));

  const load = async () => {
    setLoading(true);
    try {
      const response = await api.get('/exam-notifications/admin/list');
      setItems(response.data.data || []);
    } catch {
      dispatch(addToast({ message: 'Failed to load exam notifications', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const reset = () => {
    setForm({ ...blank, feeDetails: [newFeeRow()] });
    setPreview(false);
  };

  const edit = (item) => {
    const feeDetails = item.feeDetails?.length ? item.feeDetails : (item.feeBreakdown || []);
    setForm({
      ...blank,
      ...item,
      _initialStatus: item.status,
      description: item.description || '',
      articleContent: item.articleContent ?? item.content ?? item.article ?? '',
      vacancies: item.vacancies || '',
      ageLimit: item.ageLimit || '',
      selectionProcess: item.selectionProcess || '',
      syllabus: item.syllabus || '',
      howToApply: item.howToApply || '',
      sourceUrl: item.sourceUrl || '',
      sourceVerifiedAt: item.sourceVerifiedAt?.slice(0, 10) || '',
      fee: item.fee ?? item.applicationFee ?? '',
      feeDetails: feeDetails.length
        ? feeDetails.map((value) => ({ category: value.category || '', amount: value.amount || '', note: value.note || '' }))
        : [{ category: '', amount: item.fee || item.applicationFee || '', note: '' }],
      applicationStart: item.applicationStart?.slice(0, 10) || '',
      applicationEnd: item.applicationEnd?.slice(0, 10) || '',
      examDate: item.examDate?.slice(0, 10) || '',
      editorialReviewed: Boolean(item.editorialReviewed),
    });
    setPreview(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async (event) => {
    event.preventDefault();
    const needsEditorialReview = form.status === 'published' && (!form._id || form._initialStatus !== 'published');
    if (needsEditorialReview) {
      const issues = getPublishIssues(form);
      if (issues.length) {
        dispatch(addToast({ message: `Before publishing: ${issues.join(' ')}`, type: 'error' }));
        return;
      }
    }

    setSaving(true);
    try {
      const { _initialStatus, ...payload } = form;
      payload.feeDetails = form.feeDetails.filter((value) => value.category || value.amount || value.note);
      const response = form._id
        ? await api.put(`/exam-notifications/admin/${form._id}`, payload)
        : await api.post('/exam-notifications/admin', payload);
      if (response.data.success) {
        dispatch(addToast({ message: 'Exam article saved', type: 'success' }));
        reset();
        load();
      }
    } catch (error) {
      const issues = error.response?.data?.issues;
      dispatch(addToast({
        message: issues?.length
          ? `${error.response.data.message} ${issues.join(' ')}`
          : (error.response?.data?.message || 'Save failed'),
        type: 'error',
      }));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this notification?')) return;
    try {
      await api.delete(`/exam-notifications/admin/${id}`);
      dispatch(addToast({ message: 'Notification deleted', type: 'success' }));
      load();
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Delete failed', type: 'error' }));
    }
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const response = await api.post('/exam-notifications/admin/sync');
      dispatch(addToast({ message: `${response.data.imported} feed items imported as drafts for review`, type: 'success' }));
      load();
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Feed sync failed', type: 'error' }));
    } finally {
      setSyncing(false);
    }
  };

  const visible = useMemo(() => items.filter((item) => (
    (status === 'all' || item.status === status)
    && `${item.title} ${item.organization}`.toLowerCase().includes(query.toLowerCase())
  )), [items, query, status]);
  const publishIssues = getPublishIssues(form);
  const needsEditorialReview = form.status === 'published' && (!form._id || form._initialStatus !== 'published');

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-600">Editorial workspace</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">Exam notification CMS</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Verify each notice, add exam-specific guidance, then publish a useful article—not just a feed entry.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={sync} disabled={syncing} className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-800 disabled:opacity-60">
            {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Sync feeds
          </button>
          <button onClick={reset} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white">
            <Plus className="h-4 w-4" /> New article
          </button>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <GlassCard className="!p-0 overflow-hidden" hover={false}>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="font-display text-lg font-bold">{form._id ? 'Edit exam article' : 'Create exam article'}</h2>
              <p className="text-xs text-slate-500">Feed imports remain drafts until an editor verifies and enriches them.</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold">
                <Eye className="h-3.5 w-3.5" /> {preview ? 'Edit' : 'Preview'}
              </button>
              {form._id && <button type="button" onClick={reset} className="rounded-lg p-2 text-slate-500" aria-label="Close editor"><X className="h-4 w-4" /></button>}
            </div>
          </div>

          {preview ? <Preview form={form} /> : (
            <form onSubmit={save} className="space-y-5 p-4 sm:p-6">
              <Block title="Basic information">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field title="Exam / recruitment title"><input className={`${input} sm:col-span-2`} placeholder="Bihar Librarian LET Notification 2026" value={form.title} onChange={(event) => set('title', event.target.value)} required /></Field>
                  <Field title="Recruiting organization"><input className={input} placeholder="placements, PSU and GATE" value={form.organization} onChange={(event) => set('organization', event.target.value)} required /></Field>
                  <Field title="Category"><select className={input} value={form.category} onChange={(event) => set('category', event.target.value)}>{categories.map((value) => <option key={value}>{value}</option>)}</select></Field>
                  <Field title="Original summary (shown on cards and search)" className="sm:col-span-2">
                    <textarea className={`${input} min-h-24`} placeholder="Summarize what changed, who should care, and the most important action/date. Avoid copying the feed headline." value={form.description} onChange={(event) => set('description', event.target.value)} />
                  </Field>
                </div>
              </Block>

              <Block title="Verified dates">
                <div className="grid gap-4 sm:grid-cols-3">
                  <DateField title="Application opens" value={form.applicationStart} onChange={(value) => set('applicationStart', value)} />
                  <DateField title="Last date to apply" value={form.applicationEnd} onChange={(value) => set('applicationEnd', value)} />
                  <DateField title="Exam date" value={form.examDate} onChange={(value) => set('examDate', value)} />
                </div>
              </Block>

              <Block title="Category-wise application fee">
                <p className="mb-4 text-xs leading-5 text-slate-500">Add only the categories and amounts stated in the official notice. Leave unknown amounts blank instead of guessing.</p>
                <div className="space-y-3">
                  {form.feeDetails.map((value, index) => (
                    <div key={index} className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[1.2fr_0.8fr_1fr_auto]">
                      <input aria-label={`Fee category ${index + 1}`} className={input} placeholder="Category: General / OBC / EWS" value={value.category} onChange={(event) => setFee(index, 'category', event.target.value)} />
                      <input aria-label={`Fee amount ${index + 1}`} className={input} placeholder="Amount: ₹960" value={value.amount} onChange={(event) => setFee(index, 'amount', event.target.value)} />
                      <input aria-label={`Fee note ${index + 1}`} className={input} placeholder="Note: Female exempted" value={value.note} onChange={(event) => setFee(index, 'note', event.target.value)} />
                      <button type="button" onClick={() => set('feeDetails', form.feeDetails.filter((_, i) => i !== index))} disabled={form.feeDetails.length === 1} className="rounded-lg p-2 text-rose-600 disabled:opacity-30" title="Remove row"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => set('feeDetails', [...form.feeDetails, newFeeRow()])} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-800"><Plus className="h-3.5 w-3.5" /> Add fee category</button>
              </Block>

              <Block title="Exam-specific facts and guidance">
                <p className="mb-4 text-xs leading-5 text-slate-500">Only enter verified facts. These fields replace generic filler on the public article page.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field title="Eligibility / qualification"><textarea className={`${input} min-h-20`} placeholder="Required degree, subject, experience, or other criteria" value={form.eligibility} onChange={(event) => set('eligibility', event.target.value)} /></Field>
                  <Field title="Total vacancies / posts"><textarea className={`${input} min-h-20`} placeholder="Total posts and category distribution, if published" value={form.vacancies} onChange={(event) => set('vacancies', event.target.value)} /></Field>
                  <Field title="Age limit and relaxations"><textarea className={`${input} min-h-20`} placeholder="Minimum / maximum age and applicable relaxations" value={form.ageLimit} onChange={(event) => set('ageLimit', event.target.value)} /></Field>
                  <Field title="Selection process"><textarea className={`${input} min-h-20`} placeholder="Written exam, skill test, interview, document verification…" value={form.selectionProcess} onChange={(event) => set('selectionProcess', event.target.value)} /></Field>
                  <Field title="Syllabus / exam pattern"><textarea className={`${input} min-h-24`} placeholder="Subjects, stages, marks, duration, negative marking…" value={form.syllabus} onChange={(event) => set('syllabus', event.target.value)} /></Field>
                  <Field title="How to apply (one step per line)"><textarea className={`${input} min-h-24`} placeholder={'Visit the official application portal\nComplete registration\nSubmit the form and save the confirmation'} value={form.howToApply} onChange={(event) => set('howToApply', event.target.value)} /></Field>
                </div>
              </Block>

              <Block title="Official sources and verification">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field title="Apply URL"><input type="url" className={input} placeholder="https://official-site.gov.in/apply" value={form.officialUrl || ''} onChange={(event) => set('officialUrl', event.target.value)} /></Field>
                  <Field title="Official notification PDF"><input type="url" className={input} placeholder="Public official PDF URL" value={form.notificationUrl || ''} onChange={(event) => set('notificationUrl', event.target.value)} /></Field>
                  <Field title="Source / reference URL"><input type="url" className={input} placeholder="Official recruitment page or notice source" value={form.sourceUrl || ''} onChange={(event) => set('sourceUrl', event.target.value)} /></Field>
                  <DateField title="Official details last verified" value={form.sourceVerifiedAt} onChange={(value) => set('sourceVerifiedAt', value)} />
                </div>
              </Block>

              <Block title="Original article">
                <p className="mb-3 text-xs leading-5 text-slate-500">Explain what the notice means for applicants. Add useful context, not only copied text: key changes, who is eligible, important deadlines, steps, and source-based clarifications. Plain text and safe article HTML are supported.</p>
                <textarea className={`${input} min-h-72 resize-y`} placeholder={'Write a useful, original article for this specific recruitment.\n\nWhat was announced and who should apply?\nEligibility and important dates\nFee / selection / exam details\nHow to apply and what to verify\nOfficial source and update notes'} value={form.articleContent} onChange={(event) => set('articleContent', event.target.value)} />
                <p className="mt-2 text-xs text-slate-400">Imported feed text is a starting reference, not a finished article. Verify it and add your own helpful explanation before publishing.</p>
              </Block>

              <Block title="Editorial publication check">
                <ul className="space-y-2 text-xs">
                  <ChecklistItem ready={(form.description || '').trim().length >= 60} text="Original summary is at least 60 characters" />
                  <ChecklistItem ready={plainText(form.articleContent).length >= 300} text={`Exam-specific article has 300+ characters (${plainText(form.articleContent).length} now)`} />
                  <ChecklistItem ready={Boolean(form.sourceUrl || form.officialUrl || form.notificationUrl)} text="Official source or reference link is attached" />
                  <ChecklistItem ready={Boolean(form.sourceVerifiedAt)} text="Source verification date is recorded" />
                  <ChecklistItem ready={examFactCount(form) >= 2} text="At least two exam-specific facts are filled in" />
                </ul>
                <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700">
                  <input type="checkbox" className="mt-0.5 accent-orange-600" checked={Boolean(form.editorialReviewed)} onChange={(event) => set('editorialReviewed', event.target.checked)} />
                  <span>I checked the facts against the official source and added original guidance that helps applicants. A copied feed alone is not enough.</span>
                </label>
              </Block>

              {needsEditorialReview && publishIssues.length > 0 && (
                <p className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs leading-5 text-orange-900">
                  Complete the editorial checklist before publishing. You can still save this article as a draft.
                </p>
              )}

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-end">
                <Field title="Publication status">
                  <select className={input} value={form.status} onChange={(event) => set('status', event.target.value)}>
                    <option value="draft">Draft</option><option value="published">Published</option><option value="closed">Closed</option>
                  </select>
                </Field>
                <GradientButton type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {form._id ? 'Save article' : 'Save article'}
                </GradientButton>
              </div>
            </form>
          )}
        </GlassCard>

        <GlassCard className="!p-0 overflow-hidden" hover={false}>
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-display text-lg font-bold">Published and drafts</h2>
            <div className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input className={`${input} pl-9`} placeholder="Search title or organization" value={query} onChange={(event) => setQuery(event.target.value)} />
              </div>
              <select aria-label="Filter by status" className="rounded-xl border border-slate-200 bg-white px-2 text-xs" value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">All</option><option value="published">Published</option><option value="draft">Drafts</option><option value="closed">Closed</option>
              </select>
            </div>
          </div>
          {loading ? <div className="p-12 text-center"><Loader2 className="mx-auto animate-spin text-orange-500" /></div>
            : visible.length === 0 ? <div className="p-12 text-center text-sm text-slate-500">No matching articles.</div>
              : <div className="divide-y divide-slate-100">{visible.map((item) => {
                const articleReady = getPublishIssues({ ...blank, ...item, feeDetails: item.feeDetails || [] }).length === 0;
                return (
                  <div key={item._id} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><h3 className="truncate font-semibold text-slate-900">{item.title}</h3><p className="mt-1 text-xs text-slate-500">{item.organization} · {item.category}</p></div>
                      <span className="shrink-0 rounded-full bg-orange-50 px-2 py-1 text-[10px] font-bold uppercase text-orange-700">{item.status}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold">
                      {articleReady ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Circle className="h-3.5 w-3.5 text-orange-600" />}
                      <span className={articleReady ? 'text-emerald-700' : 'text-orange-700'}>{articleReady ? 'Editorial checklist complete' : 'Needs content review'}</span>
                      <span className="ml-auto uppercase tracking-wider text-slate-400">{item.sourceType || 'manual'}</span>
                    </div>
                    <div className="mt-4 flex justify-end gap-2">
                      <button onClick={() => edit(item)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold"><Pencil className="h-3 w-3" /> Edit</button>
                      <button onClick={() => remove(item._id)} className="rounded-lg p-1.5 text-rose-600" aria-label={`Delete ${item.title}`}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                );
              })}</div>}
        </GlassCard>
      </div>
    </div>
  );
}

function Field({ title, children, className = '' }) {
  return <label className={`block space-y-1.5 ${className}`}><span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">{title}</span>{children}</label>;
}

function DateField({ title, value, onChange }) {
  return <Field title={title}><input type="date" className={input} value={value || ''} onChange={(event) => onChange(event.target.value)} /></Field>;
}

function Block({ title, children }) {
  return <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"><h3 className="font-display font-bold text-slate-900">{title}</h3><div className="mt-4">{children}</div></section>;
}

function ChecklistItem({ ready, text }) {
  const Icon = ready ? CheckCircle2 : Circle;
  return <li className={`flex items-center gap-2 ${ready ? 'text-emerald-700' : 'text-slate-500'}`}><Icon className="h-3.5 w-3.5 shrink-0" />{text}</li>;
}

function Preview({ form }) {
  const article = plainText(form.articleContent);
  const fees = form.feeDetails.filter((value) => value.category || value.amount || value.note);
  const facts = [
    ['Organization', form.organization], ['Eligibility', form.eligibility], ['Vacancies', form.vacancies],
    ['Age limit', form.ageLimit], ['Selection process', form.selectionProcess], ['Syllabus', form.syllabus],
  ].filter(([, value]) => String(value || '').trim());
  return (
    <div className="p-4 sm:p-6">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-800">{form.category || 'Government'}</span>
        <h1 className="mt-4 font-display text-3xl font-bold">{form.title || 'Untitled article'}</h1>
        {form.description && <p className="mt-4 border-l-4 border-orange-400 pl-4 leading-7 text-slate-700">{form.description}</p>}
        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">{article || 'Add the original article content to preview it.'}</p>
        {facts.length > 0 && <><h2 className="mt-7 font-display text-xl font-bold">Exam-specific details</h2><dl className="mt-3 space-y-2">{facts.map(([label, value]) => <div key={label} className="grid gap-1 border-b border-slate-100 py-2 sm:grid-cols-[35%_65%]"><dt className="text-sm font-semibold text-slate-500">{label}</dt><dd className="whitespace-pre-line text-sm text-slate-800">{value}</dd></div>)}</dl></>}
        {fees.length > 0 && <><h2 className="mt-7 font-display text-xl font-bold">Application fee</h2><div className="mt-3 space-y-2">{fees.map((fee, index) => <p key={index} className="text-sm text-slate-700"><b>{fee.category}</b>: {fee.amount} {fee.note}</p>)}</div></>}
      </article>
    </div>
  );
}
