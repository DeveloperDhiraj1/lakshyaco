import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Download, Mail, PencilLine, Trash2, Search, Plus, Users2, BadgeIndianRupee, ShieldCheck, CheckCircle2, Eye } from 'lucide-react';
import api from '../services/api';
import Seo from '../components/Seo';
import AnimatedBackground from '../components/ui/AnimatedBackground';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import { useDispatch } from 'react-redux';
import { addToast } from '../store/slices/uiSlice';

const getDefaultScholarship = () => {
  return {
  title: '',
  slug: '',
  subtitle: '',
  description: '',
  fee: '',
  examDate: '',
  registrationEndsAt: '',
  highlights: '',
  benefits: '',
  eligibility: '',
  importantDates: '[]',
  faqs: '[]',
  maximumParticipants: '',
  examEnabled: false,
  certificateEnabled: false,
  prizeStructure: '[]',
  examStartTime: '',
  examDuration: '',
  totalQuestions: '',
  examNegativeMarking: '',
  examInstructions: '',
  examSections: '[]',
  isActive: true,
  seoTitle: '',
  seoDescription: '',
  bannerImage: ''
};
};

const blankScholarship = getDefaultScholarship();
const scholarshipTextFields = [
  ['title', 'Scholarship title'],
  ['slug', 'URL slug'],
  ['subtitle', 'Short subtitle'],
  ['description', 'Description'],
  ['fee', 'Registration fee'],
  ['highlights', 'Highlights (comma separated)'],
  ['benefits', 'Benefits (comma separated)'],
  ['eligibility', 'Eligibility (comma separated)'],
  ['importantDates', 'Important dates JSON'],
  ['faqs', 'FAQs JSON']
];

export default function ScholarshipAdmin() {
  const dispatch = useDispatch();
  const [scholarships, setScholarships] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState(blankScholarship);
  const [saving, setSaving] = useState(false);
  const [bannerImageFile, setBannerImageFile] = useState(null);
  const [questionPool, setQuestionPool] = useState([]);
  const [questionSearch, setQuestionSearch] = useState('');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState([]);
  const [questionLoading, setQuestionLoading] = useState(false);
  const [resultScholarship, setResultScholarship] = useState(null);
  const [resultData, setResultData] = useState(null);
  const [resultsLoading, setResultsLoading] = useState(false);

  const loadData = async () => {
    const [schRes, regRes] = await Promise.all([
      api.get('/admin/scholarships/scholarships'),
      api.get('/admin/scholarships/registrations', { params: { page, query, paymentStatus, status } })
    ]);
    if (schRes.data.success) setScholarships(schRes.data.data || []);
    if (regRes.data.success) setRegistrations(regRes.data.data || []);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await loadData();
      } catch (err) {
        dispatch(addToast({ message: err.response?.data?.message || 'Failed to load scholarship data', type: 'error' }));
      } finally {
        setLoading(false);
      }
    })();
  }, [dispatch, page, query, paymentStatus, status]);

  const loadQuestionPool = async () => {
    setQuestionLoading(true);
    try {
      const res = await api.get('/questions?limit=200');
      if (res.data.success) setQuestionPool(res.data.data || []);
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Failed to load questions', type: 'error' }));
    } finally {
      setQuestionLoading(false);
    }
  };

  const loadExamResults = async (scholarship) => {
    setResultScholarship(scholarship);
    setResultsLoading(true);
    try {
      const res = await api.get(`/scholarship-exams/${scholarship._id}/admin/results`);
      if (res.data.success) setResultData(res.data.data);
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Failed to load results', type: 'error' }));
    } finally {
      setResultsLoading(false);
    }
  };

  const publishResults = async (published) => {
    if (!resultScholarship) return;
    try {
      await api.post(`/scholarship-exams/${resultScholarship._id}/admin/publish-results`, { published });
      dispatch(addToast({ message: published ? 'Results published' : 'Results hidden', type: 'success' }));
      await loadExamResults(resultScholarship);
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Failed to update result visibility', type: 'error' }));
    }
  };

  const saveScholarship = async (e) => {
    e.preventDefault();
    if (!editor.title.trim() || !editor.slug.trim() || !editor.examDate || !editor.registrationEndsAt) {
      dispatch(addToast({ message: 'Title, slug, exam date and registration closing date are required', type: 'error' }));
      return;
    }
    if (new Date(editor.registrationEndsAt) >= new Date(editor.examDate)) {
      dispatch(addToast({ message: 'Registration closing date must be before the exam date', type: 'error' }));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...editor,
        highlights: splitList(editor.highlights),
        benefits: splitList(editor.benefits),
        eligibility: splitList(editor.eligibility),
        importantDates: safeJson(editor.importantDates),
        faqs: safeJson(editor.faqs)
      };
      payload.maximumParticipants = editor.maximumParticipants ? Number(editor.maximumParticipants) : null;
      payload.examEnabled = Boolean(editor.examEnabled);
      payload.certificateEnabled = Boolean(editor.certificateEnabled);
      if (payload.examEnabled && Number(editor.totalQuestions || 0) > selectedQuestionIds.length) {
        dispatch(addToast({ message: 'Assign at least as many questions as the configured total', type: 'error' }));
        setSaving(false);
        return;
      }
      payload.prizeStructure = safeJson(editor.prizeStructure);
      payload.examQuestions = selectedQuestionIds;
      payload.examSettings = {
        timezone: 'Asia/Kolkata',
        startTime: editor.examStartTime || '',
        duration: Number(editor.examDuration) || 90,
        totalQuestions: Number(editor.totalQuestions) || 0,
        negativeMarking: Number(editor.examNegativeMarking) || 0,
        instructions: editor.examInstructions || '',
        sections: safeJson(editor.examSections)
      };
      delete payload.examStartTime;
      delete payload.examDuration;
      delete payload.totalQuestions;
      delete payload.examNegativeMarking;
      delete payload.examInstructions;
      delete payload.examSections;
      const formData = new FormData();
      formData.append('data', JSON.stringify(payload));
      if (bannerImageFile) formData.append('bannerImage', bannerImageFile);
      const res = editor._id
        ? await api.put(`/admin/scholarships/scholarships/${editor._id}`, formData)
        : await api.post('/admin/scholarships/scholarships', formData);
      if (res.data.success) {
        dispatch(addToast({ message: 'Scholarship saved', type: 'success' }));
        setEditor(getDefaultScholarship());
        setBannerImageFile(null);
        setSelectedQuestionIds([]);
        setQuestionSearch('');
        await loadData();
      }
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Save failed', type: 'error' }));
    } finally {
      setSaving(false);
    }
  };

  const exportFile = async (format) => {
    try {
      const res = await api.get('/admin/scholarships/registrations/export', { params: { format }, responseType: 'blob' });
      const blob = new Blob([res.data], { type: format === 'excel' ? 'application/vnd.ms-excel' : 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `scholarship-registrations.${format === 'excel' ? 'xls' : 'csv'}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Export failed', type: 'error' }));
    }
  };

  const sendReminder = async (id) => {
    try {
      const res = await api.post(`/admin/scholarships/registrations/${id}/reminder`);
      if (res.data.success) dispatch(addToast({ message: 'Reminder sent', type: 'success' }));
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Reminder failed', type: 'error' }));
    }
  };

  const deleteScholarship = async (id) => {
    if (!window.confirm('Delete this scholarship?')) return;
    try {
      await api.delete(`/admin/scholarships/scholarships/${id}`);
      dispatch(addToast({ message: 'Scholarship deleted', type: 'success' }));
      await loadData();
    } catch (err) {
      dispatch(addToast({ message: err.response?.data?.message || 'Delete failed', type: 'error' }));
    }
  };

  return (
    <div className="space-y-6">
      <Seo title="Scholarship Management" noindex />
      <AnimatedBackground />

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card/80 p-6">
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-neon-blue/20 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1">
              <ShieldCheck className="h-3 w-3 text-neon-cyan" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Scholarship Admin</span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold text-foreground">Scholarship Management</h1>
            <p className="mt-1 text-sm text-muted-foreground">Manage registrations, payments, exports, and reminder emails.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <GradientButton as={Link} to="/scholarship">Public page</GradientButton>
            <button onClick={() => exportFile('csv')} className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-4 py-3 text-sm font-semibold text-foreground hover:bg-muted"><Download className="h-4 w-4" /> Export CSV</button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassCard className="!p-5" hover={false}><Stat label="Scholarships" value={scholarships.length} icon={Plus} /></GlassCard>
        <GlassCard className="!p-5" hover={false}><Stat label="Registrations" value={registrations.length} icon={Users2} /></GlassCard>
        <GlassCard className="!p-5" hover={false}><Stat label="Fee" value="₹11" icon={BadgeIndianRupee} /></GlassCard>
      </div>

      <GlassCard className="!p-4" hover={false}>
        <div className="grid gap-3 md:grid-cols-4">
          <SearchBox value={query} onChange={setQuery} placeholder="Search students" />
          <SelectBox value={paymentStatus} onChange={setPaymentStatus} options={['', 'pending', 'created', 'paid', 'failed']} />
          <SelectBox value={status} onChange={setStatus} options={['', 'draft', 'pending_payment', 'registered', 'cancelled', 'failed']} />
          <GradientButton onClick={() => exportFile('excel')}><Download className="h-4 w-4" /> Export Excel</GradientButton>
        </div>
      </GlassCard>

      <GlassCard className="!p-0 overflow-hidden" hover={false}>
        {loading ? (
          <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-neon-cyan" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-border bg-muted/30 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                <tr>
                  <th className="px-6 py-3 text-left">Student</th>
                  <th className="px-6 py-3 text-left">Scholarship ID</th>
                  <th className="px-6 py-3 text-left">Payment</th>
                  <th className="px-6 py-3 text-left">Exam</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {registrations.map((row) => (
                  <tr key={row._id} className="text-muted-foreground hover:bg-muted/30">
                    <td className="px-6 py-3">
                      <p className="font-semibold text-foreground">{row.fullName}</p>
                      <p className="text-xs text-muted-foreground">{row.email}</p>
                    </td>
                    <td className="px-6 py-3 font-mono text-xs text-neon-cyan">{row.scholarshipId || 'Pending'}</td>
                    <td className="px-6 py-3"><span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.15em] text-foreground">{row.paymentStatus}</span></td>
                    <td className="px-6 py-3 text-xs text-muted-foreground">{row.examDate ? new Date(row.examDate).toLocaleDateString() : '8 July 2026'}</td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button onClick={() => sendReminder(row._id)} className="rounded-lg bg-muted px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted/70"><Mail className="inline h-3.5 w-3.5" /> Reminder</button>
                        <button onClick={() => deleteScholarship(row._id)} className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500 dark:text-rose-300 hover:bg-rose-500/20"><Trash2 className="inline h-3.5 w-3.5" /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <GlassCard className="!p-6" hover={false}>
          <h2 className="font-display text-xl font-bold text-foreground">Create / Edit Scholarship</h2>
          <form onSubmit={saveScholarship} className="mt-4 space-y-3">
            {scholarshipTextFields.map(([key, placeholder]) => (
              <input
                key={key}
                value={editor[key] || ''}
                onChange={(e) => setEditor((p) => ({ ...p, [key]: e.target.value }))}
                placeholder={placeholder}
                type={key === 'fee' ? 'number' : 'text'}
                className="th-input"
              />
            ))}
            <label className="block space-y-1.5">
              <span className="th-label">Banner image</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setBannerImageFile(e.target.files?.[0] || null)}
                className="th-input file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2"
              />
              {editor.bannerImage && !bannerImageFile && (
                <img src={editor.bannerImage} alt="Current scholarship banner" className="mt-2 max-h-32 rounded-lg object-cover" />
              )}
            </label>
            <Field
             label="Exam date"
             type="datetime-local"
             value={toDateTimeLocal(editor.examDate)}
             onChange={(v) => setEditor((p) => ({ ...p, examDate: fromDateTimeLocal(v) }))}
            />
            <Field
             label="Registration closes"
             type="datetime-local"
             value={toDateTimeLocal(editor.registrationEndsAt)}
             onChange={(v) => setEditor((p) => ({ ...p, registrationEndsAt: fromDateTimeLocal(v) }))}
            />
            <Field label="Maximum participants (optional)" value={editor.maximumParticipants} onChange={(v) => setEditor((p) => ({ ...p, maximumParticipants: v }))} />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={editor.examEnabled} onChange={(e) => setEditor((p) => ({ ...p, examEnabled: e.target.checked }))} /> Enable online exam
            </label>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={editor.certificateEnabled} onChange={(e) => setEditor((p) => ({ ...p, certificateEnabled: e.target.checked }))} /> Enable certificate
            </label>
            {editor.examEnabled && (
              <div className="space-y-3 rounded-xl border border-border p-3">
                <p className="text-sm font-semibold text-foreground">Exam settings (Asia/Kolkata)</p>
                <Field label="Start time (HH:mm)" value={editor.examStartTime} onChange={(v) => setEditor((p) => ({ ...p, examStartTime: v }))} />
                <Field label="Duration (minutes)" type="number" value={editor.examDuration} onChange={(v) => setEditor((p) => ({ ...p, examDuration: v }))} />
                <Field label="Total questions" type="number" value={editor.totalQuestions} onChange={(v) => setEditor((p) => ({ ...p, totalQuestions: v }))} />
                <Field label="Negative marking" type="number" value={editor.examNegativeMarking} onChange={(v) => setEditor((p) => ({ ...p, examNegativeMarking: v }))} />
                <Field label="Prize structure JSON" value={editor.prizeStructure} onChange={(v) => setEditor((p) => ({ ...p, prizeStructure: v }))} />
                <Field label="Sections JSON" value={editor.examSections} onChange={(v) => setEditor((p) => ({ ...p, examSections: v }))} />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p className="th-label">Exam questions ({selectedQuestionIds.length} selected)</p>
                    <button type="button" onClick={loadQuestionPool} className="text-xs font-semibold text-orange-600 hover:underline">
                      {questionLoading ? 'Loading...' : 'Refresh question bank'}
                    </button>
                  </div>
                  <input value={questionSearch} onChange={(e) => setQuestionSearch(e.target.value)} placeholder="Search question, subject or topic" className="th-input" />
                  <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-border p-2">
                    {questionPool
                      .filter((question) => {
                        const text = `${question.question} ${question.subject} ${question.topic}`.toLowerCase();
                        return !questionSearch || text.includes(questionSearch.toLowerCase());
                      })
                      .map((question) => {
                        const checked = selectedQuestionIds.includes(question._id);
                        return (
                          <label key={question._id} className="flex cursor-pointer items-start gap-2 rounded-lg p-2 text-xs hover:bg-muted">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => setSelectedQuestionIds((current) => checked
                                ? current.filter((id) => id !== question._id)
                                : [...current, question._id])}
                              className="mt-0.5"
                            />
                            <span>
                              <span className="font-semibold text-foreground">{question.subject} · {question.topic}</span>
                              <span className="mt-0.5 block text-muted-foreground">{question.question}</span>
                            </span>
                          </label>
                        );
                      })}
                    {!questionLoading && questionPool.length === 0 && <p className="p-3 text-xs text-muted-foreground">Refresh to load the question bank.</p>}
                  </div>
                  <p className="text-xs text-muted-foreground">Correct answers stay in the database and are never sent to students.</p>
                </div>
                <textarea value={editor.examInstructions} onChange={(e) => setEditor((p) => ({ ...p, examInstructions: e.target.value }))} placeholder="Exam instructions" className="th-input min-h-24" />
              </div>
            )}
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={editor.isActive} onChange={(e) => setEditor((p) => ({ ...p, isActive: e.target.checked }))} /> Active
            </label>
            <GradientButton type="submit" disabled={saving} className="!w-full">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Scholarship'}</GradientButton>
          </form>
        </GlassCard>

        <GlassCard className="!p-0 overflow-hidden" hover={false}>
          <div className="border-b border-border p-4"><h2 className="font-display text-xl font-bold text-foreground">Existing Scholarships</h2></div>
          <div className="divide-y divide-border">
            {scholarships.map((item) => (
              <div key={item._id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.slug}</p>
                  <p className={`mt-1 text-xs font-semibold ${item.isActive && !item.registrationClosed ? 'text-emerald-600' : 'text-rose-500'}`}>
                    {item.isActive ? (item.registrationClosed ? 'Active but registration closed' : 'Active and open') : 'Inactive'}
                    {item.registrationEndsAt ? ` · closes ${new Date(item.registrationEndsAt).toLocaleDateString()}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => {
                    setEditor({
                    ...item,
                    highlights: (item.highlights || []).join(','),
                    benefits: (item.benefits || []).join(','),
                    eligibility: (item.eligibility || []).join(','),
                    importantDates: JSON.stringify(item.importantDates || []),
                    faqs: JSON.stringify(item.faqs || []),
                    maximumParticipants: item.maximumParticipants || '',
                    prizeStructure: JSON.stringify(item.prizeStructure || []),
                    examStartTime: item.examSettings?.startTime || '',
                    examDuration: item.examSettings?.duration || 90,
                    totalQuestions: item.examSettings?.totalQuestions || 0,
                    examNegativeMarking: item.examSettings?.negativeMarking ?? 0.25,
                    examInstructions: item.examSettings?.instructions || '',
                    examSections: JSON.stringify(item.examSettings?.sections || [])
                  });
                    setSelectedQuestionIds((item.examQuestions || []).map((question) => question._id || question));
                    setQuestionSearch('');
                    if (item.examEnabled && questionPool.length === 0) loadQuestionPool();
                  }} className="rounded-lg bg-muted px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted/70"><PencilLine className="inline h-3.5 w-3.5" /> Edit</button>
                  {item.examEnabled && <button onClick={() => loadExamResults(item)} className="rounded-lg bg-orange-500/10 px-3 py-1.5 text-xs font-bold text-orange-700 hover:bg-orange-500/20 dark:text-orange-300"><Eye className="inline h-3.5 w-3.5" /> Results</button>}
                  <button onClick={() => deleteScholarship(item._id)} className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500 dark:text-rose-300 hover:bg-rose-500/20">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {resultScholarship && (
        <GlassCard className="!p-0 overflow-hidden" hover={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5">
            <div>
              <p className="th-label">Exam results</p>
              <h2 className="mt-1 font-display text-xl font-bold text-foreground">{resultScholarship.title}</h2>
            </div>
            <div className="flex gap-2">
              <button onClick={() => publishResults(!resultData?.published)} disabled={resultsLoading} className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">
                {resultData?.published ? 'Hide results' : 'Publish results'}
              </button>
              <button onClick={() => { setResultScholarship(null); setResultData(null); }} className="rounded-lg bg-muted px-3 py-2 text-xs font-bold text-foreground">Close</button>
            </div>
          </div>
          {resultsLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="h-7 w-7 animate-spin text-orange-500" /></div>
          ) : resultData ? (
            <>
              <div className="grid gap-3 p-5 sm:grid-cols-4">
                <Stat label="Seats" value={resultData.stats.totalSeats || 'Unlimited'} icon={Users2} />
                <Stat label="Paid" value={resultData.stats.paid} icon={BadgeIndianRupee} />
                <Stat label="Started" value={resultData.stats.started} icon={CheckCircle2} />
                <Stat label="Submitted" value={resultData.stats.submitted} icon={CheckCircle2} />
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-y border-border bg-muted/30 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3 text-left">Rank</th>
                      <th className="px-5 py-3 text-left">Student</th>
                      <th className="px-5 py-3 text-left">Score</th>
                      <th className="px-5 py-3 text-left">Correct</th>
                      <th className="px-5 py-3 text-left">Wrong</th>
                      <th className="px-5 py-3 text-left">Unattempted</th>
                      <th className="px-5 py-3 text-left">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {resultData.results.map(({ rank, session }) => (
                      <tr key={session._id} className="text-muted-foreground">
                        <td className="px-5 py-3 font-bold text-foreground">#{rank}</td>
                        <td className="px-5 py-3">{session.user?.name || 'Student'}<span className="block text-xs">{session.user?.email || ''}</span></td>
                        <td className="px-5 py-3 font-bold text-foreground">{session.score}</td>
                        <td className="px-5 py-3">{session.correctAnswers}</td>
                        <td className="px-5 py-3">{session.wrongAnswers}</td>
                        <td className="px-5 py-3">{session.unattempted}</td>
                        <td className="px-5 py-3">{Math.floor((session.timeTaken || 0) / 60)}m {(session.timeTaken || 0) % 60}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {resultData.results.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No submitted attempts yet.</p>}
              </div>
            </>
          ) : null}
        </GlassCard>
      )}
      <LakshyaCoFooter />
    </div>
  );
}

function Stat({ label, value, icon: Icon }) {
  return (<div className="flex items-center justify-between"><div><p className="th-label">{label}</p><p className="mt-2 font-display text-2xl font-bold text-foreground">{value}</p></div><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-neon-blue to-neon-purple text-white"><Icon className="h-5 w-5" /></div></div>);
}

function SearchBox({ value, onChange, placeholder }) {
  return (<div className="relative md:col-span-2"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="th-input pl-10" /></div>);
}

function SelectBox({ value, onChange, options }) {
  return (<select value={value} onChange={(e) => onChange(e.target.value)} className="th-input">{options.map((o) => <option key={o || 'all'} value={o} className="bg-card">{o || 'All'}</option>)}</select>);
}

function Field({ label, type = 'text', value, onChange }) {
  return (
    <label className="block space-y-1.5">
      <span className="th-label">{label}</span>
      <input type={type} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className="th-input" />
    </label>
  );
}

function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function fromDateTimeLocal(value) {
  return value ? new Date(value).toISOString() : '';
}

function splitList(value) {
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function safeJson(value) {
  try {
    return JSON.parse(value || '[]');
  } catch {
    return [];
  }
}