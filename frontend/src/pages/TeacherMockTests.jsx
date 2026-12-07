import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  BarChart3, CheckCircle2, Clock3, Download, Eye, EyeOff, FileSpreadsheet,
  Loader2, Plus, RefreshCw, Save, Trash2, UploadCloud, Users
} from 'lucide-react';
import api from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import { EXAM_CATEGORIES, examCategoryLabel } from '../constants/categories';

const inputClass = 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white';
const blankTest = { title: '', duration: 60, totalMarks: 100, negativeMarking: 0.25, examCategory: 'other-competitive' };
const csvTemplate = [
  'subject,topic,question,option1,option2,option3,option4,correctAnswer,explanation,difficulty,examType',
  'General Science,Physics,What is the SI unit of force?,Joule,Newton,Watt,Pascal,B,The SI unit of force is the newton.,easy,other-competitive'
].join('\n');

export default function TeacherMockTests() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [tests, setTests] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [testForm, setTestForm] = useState(blankTest);
  const [createForm, setCreateForm] = useState(blankTest);
  const [showCreate, setShowCreate] = useState(false);
  const [createCsvFile, setCreateCsvFile] = useState(null);
  const [createQuestionsPerTest, setCreateQuestionsPerTest] = useState(25);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [questionsPerTest, setQuestionsPerTest] = useState(25);
  const [uploading, setUploading] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [participantPage, setParticipantPage] = useState(1);
  const [participantPages, setParticipantPages] = useState(1);
  const [participantTotal, setParticipantTotal] = useState(0);
  const [participantsLoading, setParticipantsLoading] = useState(false);

  const isApprovedTeacher = user?.role !== 'teacher' || user?.teacherApplication?.status === 'approved';
  const selectedTest = useMemo(() => tests.find((test) => test._id === selectedId) || null, [tests, selectedId]);

  const fetchTests = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/tests/teacher/mine');
      const nextTests = response.data.data || [];
      setTests(nextTests);
      setSelectedId((current) => nextTests.some((test) => test._id === current) ? current : (nextTests[0]?._id || ''));
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Could not load your mock tests.', type: 'error' }));
    } finally {
      setLoading(false);
    }
  }, [dispatch]);

  useEffect(() => {
    if (isApprovedTeacher) fetchTests();
  }, [fetchTests, isApprovedTeacher]);

  useEffect(() => {
    if (!selectedTest) return;
    setTestForm({
      title: selectedTest.title,
      duration: selectedTest.duration,
      totalMarks: selectedTest.totalMarks,
      negativeMarking: selectedTest.negativeMarking,
      examCategory: selectedTest.examCategory
    });
  }, [selectedId, selectedTest]);

  const fetchParticipants = useCallback(async () => {
    if (!selectedId) {
      setParticipants([]);
      return;
    }
    setParticipantsLoading(true);
    try {
      const response = await api.get(`/tests/teacher/${selectedId}/participants`, {
        params: { page: participantPage, limit: 20 }
      });
      setParticipants(response.data.data || []);
      setParticipantPages(response.data.totalPages || 1);
      setParticipantTotal(response.data.total || 0);
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Could not load student progress.', type: 'error' }));
    } finally {
      setParticipantsLoading(false);
    }
  }, [dispatch, selectedId, participantPage]);

  useEffect(() => { fetchParticipants(); }, [fetchParticipants]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreating(true);
    const csvToUpload = createCsvFile;
    try {
      const response = await api.post('/tests/teacher', {
        ...createForm,
        duration: Number(createForm.duration),
        totalMarks: Number(createForm.totalMarks),
        negativeMarking: Number(createForm.negativeMarking)
      });
      const created = response.data.data;
      dispatch(addToast({ message: csvToUpload ? 'Test created. Uploading its questions now…' : 'Mock test created as a draft. You can upload questions from its selected-test panel.', type: 'success' }));
      setCreateForm(blankTest);
      setCreateCsvFile(null);
      setShowCreate(false);
      await fetchTests();
      setSelectedId(created._id);

      if (csvToUpload) {
        const formData = new FormData();
        formData.append('file', csvToUpload);
        formData.append('questionsPerTest', String(createQuestionsPerTest));
        setUploading(true);
        try {
          const uploadResponse = await api.post(`/questions/teacher-tests/${created._id}/upload-csv`, formData);
          dispatch(addToast({ message: uploadResponse.data.message || 'Questions uploaded to the new mock test.', type: 'success' }));
          await fetchTests();
          setSelectedId(created._id);
        } catch (uploadError) {
          dispatch(addToast({ message: `Test created, but question upload failed: ${uploadError.response?.data?.message || 'Please select the new draft and retry from its Upload question CSV panel.'}`, type: 'error' }));
        } finally {
          setUploading(false);
        }
      }
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Could not create mock test.', type: 'error' }));
    } finally {
      setCreating(false);
    }
  };

  const handleSaveTest = async (event) => {
    event.preventDefault();
    if (!selectedTest) return;
    setSaving(true);
    try {
      await api.put(`/tests/teacher/${selectedTest._id}`, {
        ...testForm,
        duration: Number(testForm.duration),
        totalMarks: Number(testForm.totalMarks),
        negativeMarking: Number(testForm.negativeMarking)
      });
      dispatch(addToast({ message: 'Mock test settings saved.', type: 'success' }));
      await fetchTests();
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Could not save mock test.', type: 'error' }));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedTest) return;
    try {
      await api.put(`/tests/teacher/${selectedTest._id}/publish`, { isActive: !selectedTest.isActive });
      dispatch(addToast({ message: selectedTest.isActive ? 'Mock test unpublished.' : 'Mock test published for students.', type: 'success' }));
      await fetchTests();
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Could not update publish status.', type: 'error' }));
    }
  };

  const handleDelete = async () => {
    if (!selectedTest || !window.confirm(`Delete “${selectedTest.title}”?`)) return;
    try {
      await api.delete(`/tests/teacher/${selectedTest._id}`);
      dispatch(addToast({ message: 'Mock test deleted.', type: 'success' }));
      setSelectedId('');
      await fetchTests();
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Could not delete this mock test.', type: 'error' }));
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    const uploadForm = event.currentTarget;
    if (!selectedTest || !csvFile) {
      dispatch(addToast({ message: 'Select an empty mock test and a CSV file first.', type: 'error' }));
      return;
    }
    const formData = new FormData();
    formData.append('file', csvFile);
    formData.append('questionsPerTest', String(questionsPerTest));
    setUploading(true);
    try {
      const response = await api.post(`/questions/teacher-tests/${selectedTest._id}/upload-csv`, formData);
      dispatch(addToast({ message: response.data.message || 'Questions imported.', type: 'success' }));
      setCsvFile(null);
      uploadForm.reset();
      setParticipantPage(1);
      await fetchTests();
    } catch (error) {
      dispatch(addToast({ message: error.response?.data?.message || 'Question upload failed.', type: 'error' }));
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([csvTemplate], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'lakshyaco-mock-test-questions-template.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (!isApprovedTeacher) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <GlassCard className="!p-8 text-center" hover={false}>
          <Clock3 className="mx-auto h-10 w-10 text-orange-500" />
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">Teacher approval required</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Your account can create mock tests once an admin approves your teacher profile.</p>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-700 dark:text-orange-400">Teacher workspace</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-slate-950 dark:text-white">My mock tests</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Create separate papers, upload question sets and follow student progress.</p>
        </div>
        <GradientButton onClick={() => setShowCreate((open) => !open)}>
          <Plus className="h-4 w-4" /> Create mock test
        </GradientButton>
      </div>

      {showCreate && (
        <GlassCard className="!p-5 sm:!p-6" hover={false}>
          <form onSubmit={handleCreate} className="space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">New test setup</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="sm:col-span-2 lg:col-span-3"><FieldLabel>Test title</FieldLabel><input required maxLength={160} value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} placeholder="e.g. GATE Practice Set 1" className={inputClass} /></label>
              <label><FieldLabel>Exam category</FieldLabel><CategorySelect value={createForm.examCategory} onChange={(value) => setCreateForm({ ...createForm, examCategory: value })} /></label>
              <label><FieldLabel>Duration (minutes)</FieldLabel><input required type="number" min="1" max="480" value={createForm.duration} onChange={(e) => setCreateForm({ ...createForm, duration: e.target.value })} className={inputClass} /></label>
              <label><FieldLabel>Total marks</FieldLabel><input required type="number" min="1" value={createForm.totalMarks} onChange={(e) => setCreateForm({ ...createForm, totalMarks: e.target.value })} className={inputClass} /></label>
              <label><FieldLabel>Negative marks per wrong answer</FieldLabel><input type="number" min="0" max="10" step="0.01" value={createForm.negativeMarking} onChange={(e) => setCreateForm({ ...createForm, negativeMarking: e.target.value })} className={inputClass} /></label>
            </div>
            <div className="rounded-2xl border border-dashed border-orange-300 bg-orange-50/70 p-4 dark:border-orange-400/20 dark:bg-orange-400/[0.06]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="text-sm font-bold text-slate-900 dark:text-white">Upload questions now <span className="font-medium text-slate-500">(optional)</span></h3><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">Choose a CSV here, or create the test first and upload questions afterward.</p></div>
                <button type="button" onClick={downloadTemplate} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"><Download className="h-4 w-4" /> CSV template</button>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block"><FieldLabel>Question CSV file</FieldLabel><input type="file" accept=".csv,text/csv" onChange={(e) => setCreateCsvFile(e.target.files?.[0] || null)} className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-orange-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-orange-900 dark:text-slate-300 dark:file:bg-orange-400/15 dark:file:text-orange-200" /></label>
                <label className="block"><FieldLabel>Questions per paper</FieldLabel><input type="number" min="1" max="200" value={createQuestionsPerTest} onChange={(e) => setCreateQuestionsPerTest(Math.min(200, Math.max(1, Number(e.target.value) || 1)))} className={inputClass} /><span className="mt-1 block text-[11px] text-slate-500">Bigger CSV files are divided into separate Part 1, Part 2… drafts.</span></label>
              </div>
              <p className="mt-3 text-[11px] leading-5 text-slate-500">CSV columns: subject, topic, question, option1–option4, correctAnswer (A/B/C/D), explanation, difficulty, examType.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300">Cancel</button>
              <button type="submit" disabled={creating} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : createCsvFile ? <UploadCloud className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {createCsvFile ? 'Create test & upload questions' : 'Create draft'}
              </button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard icon={FileSpreadsheet} label="Your papers" value={tests.length} />
        <SummaryCard icon={Users} label="Registered students" value={tests.reduce((sum, test) => sum + (test.registeredCount || 0), 0)} />
        <SummaryCard icon={CheckCircle2} label="Completed attempts" value={tests.reduce((sum, test) => sum + (test.completedCount || 0), 0)} />
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-orange-500" /></div>
      ) : tests.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {tests.map((test) => (
            <button key={test._id} type="button" onClick={() => setSelectedId(test._id)}
              className={`rounded-2xl border p-4 text-left transition ${selectedId === test._id ? 'border-orange-400 bg-orange-50 shadow-md shadow-orange-900/5 dark:bg-orange-400/10' : 'border-slate-200 bg-white hover:border-orange-200 dark:border-white/10 dark:bg-slate-900'}`}>
              <div className="flex items-start justify-between gap-3">
                <h2 className="line-clamp-2 font-display font-bold text-slate-900 dark:text-white">{test.title}</h2>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${test.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-white/5 dark:text-slate-400'}`}>{test.isActive ? 'Published' : 'Draft'}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{examCategoryLabel(test.examCategory)}</p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1"><FileSpreadsheet className="h-3.5 w-3.5" />{test.questionCount} questions</span>
                <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />{test.duration} min</span>
                <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" />{test.registeredCount || 0} students</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <GlassCard className="!p-8 text-center" hover={false}>
          <FileSpreadsheet className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-white">Your first paper starts here</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Create a test, upload a CSV and publish it for your students.</p>
        </GlassCard>
      )}

      {selectedTest && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 dark:border-white/10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-700 dark:text-orange-400">Selected paper</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{selectedTest.title}</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handlePublish} disabled={!selectedTest.questionCount}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${selectedTest.isActive ? 'border border-orange-200 text-orange-800 dark:border-orange-400/20 dark:text-orange-200' : 'bg-emerald-600 text-white'}`}>
                {selectedTest.isActive ? <><EyeOff className="h-4 w-4" /> Unpublish</> : <><Eye className="h-4 w-4" /> Publish</>}
              </button>
              <button type="button" onClick={handleDelete} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-400/20 dark:text-rose-300 dark:hover:bg-rose-400/10">
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <GlassCard className="!p-5" hover={false}>
              <form onSubmit={handleSaveTest} className="space-y-4">
                <div><h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Test settings</h3><p className="mt-1 text-xs text-slate-500">You can unpublish a paper at any time.</p></div>
                <label><FieldLabel>Title</FieldLabel><input required maxLength={160} value={testForm.title} onChange={(e) => setTestForm({ ...testForm, title: e.target.value })} className={inputClass} /></label>
                <label><FieldLabel>Exam category</FieldLabel><CategorySelect value={testForm.examCategory} onChange={(value) => setTestForm({ ...testForm, examCategory: value })} /></label>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label><FieldLabel>Minutes</FieldLabel><input type="number" min="1" max="480" value={testForm.duration} onChange={(e) => setTestForm({ ...testForm, duration: e.target.value })} className={inputClass} /></label>
                  <label><FieldLabel>Total marks</FieldLabel><input type="number" min="1" value={testForm.totalMarks} onChange={(e) => setTestForm({ ...testForm, totalMarks: e.target.value })} className={inputClass} /></label>
                  <label><FieldLabel>Negative marking</FieldLabel><input type="number" min="0" max="10" step="0.01" value={testForm.negativeMarking} onChange={(e) => setTestForm({ ...testForm, negativeMarking: e.target.value })} className={inputClass} /></label>
                </div>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 dark:bg-white dark:text-slate-900">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
                </button>
              </form>
            </GlassCard>

            <GlassCard className="!p-5" hover={false}>
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Upload question CSV</h3><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">This file is attached only to the selected paper. Large files split into separate, unpublished papers.</p></div>
                <FileSpreadsheet className="h-5 w-5 shrink-0 text-orange-500" />
              </div>
              {selectedTest.questionCount > 0 ? (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
                  This paper already has {selectedTest.questionCount} questions. To keep papers separate, create a new mock test for another CSV upload.
                </div>
              ) : (
                <form onSubmit={handleUpload} className="mt-4 space-y-4">
                  <label className="block"><FieldLabel>CSV question file</FieldLabel><input type="file" accept=".csv,text/csv" required onChange={(e) => setCsvFile(e.target.files?.[0] || null)} className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-orange-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-orange-900 dark:text-slate-300 dark:file:bg-orange-400/15 dark:file:text-orange-200" /></label>
                  <label className="block max-w-xs"><FieldLabel>Questions in each paper</FieldLabel><input type="number" min="1" max="200" value={questionsPerTest} onChange={(e) => setQuestionsPerTest(Math.min(200, Math.max(1, Number(e.target.value) || 1)))} className={inputClass} /><span className="mt-1 block text-[11px] text-slate-500">If the CSV has more questions, it will create separate Part 1, Part 2… tests.</span></label>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={downloadTemplate} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300"><Download className="h-4 w-4" /> Download CSV template</button>
                    <button type="submit" disabled={uploading || !csvFile} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />} Upload questions
                    </button>
                  </div>
                  <p className="text-[11px] leading-5 text-slate-500">CSV needs subject, topic, question, option1–option4, correctAnswer (A/B/C/D), explanation, difficulty and examType.</p>
                </form>
              )}
            </GlassCard>
          </div>

          <GlassCard className="!p-0 overflow-hidden" hover={false}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-5 dark:border-white/10">
              <div><h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white"><BarChart3 className="h-5 w-5 text-orange-500" /> Student registrations & progress</h3><p className="mt-1 text-xs text-slate-500">Students appear here after they start your published test.</p></div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-300">{participantTotal} students</span>
                <button type="button" onClick={() => { fetchTests(); fetchParticipants(); }} title="Refresh student list" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"><RefreshCw className="h-4 w-4" /></button>
              </div>
            </div>
            {participantsLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="h-7 w-7 animate-spin text-orange-500" /></div>
            ) : participants.length ? (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-[760px] w-full text-left text-sm">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 dark:bg-white/[0.03]"><tr><th className="px-5 py-3">Student</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Latest progress</th><th className="px-5 py-3">Latest score</th><th className="px-5 py-3">Attempts</th><th className="px-5 py-3">Registered</th></tr></thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {participants.map((record) => (
                        <tr key={record._id}>
                          <td className="px-5 py-4"><p className="font-semibold text-slate-900 dark:text-white">{record.student?.name || 'Student'}</p><p className="mt-0.5 text-xs text-slate-500">{record.student?.email}</p></td>
                          <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${record.status === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300' : 'bg-orange-100 text-orange-800 dark:bg-orange-400/10 dark:text-orange-200'}`}>{record.status === 'completed' ? 'Completed' : 'In progress'}</span></td>
                          <td className="px-5 py-4"><div className="flex items-center gap-2"><div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><span className="block h-full rounded-full bg-orange-500" style={{ width: `${record.progress?.percent || 0}%` }} /></div><span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{record.progress?.answeredCount || 0}/{record.progress?.totalQuestions || 0}</span></div></td>
                          <td className="px-5 py-4 text-xs font-semibold text-slate-700 dark:text-slate-200">{record.progress?.latestScore == null ? '—' : `${record.progress.latestScore}/${record.progress.totalMarks} · ${record.progress.accuracy}%`}</td>
                          <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">{record.attemptCount || 0}</td>
                          <td className="px-5 py-4 text-xs text-slate-500">{record.registeredAt ? new Date(record.registeredAt).toLocaleDateString('en-IN') : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {participantPages > 1 && <div className="flex items-center justify-center gap-3 border-t border-slate-100 p-3 dark:border-white/10"><button type="button" disabled={participantPage <= 1} onClick={() => setParticipantPage((page) => page - 1)} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40 dark:text-slate-300">Previous</button><span className="text-xs text-slate-500">{participantPage} / {participantPages}</span><button type="button" disabled={participantPage >= participantPages} onClick={() => setParticipantPage((page) => page + 1)} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-40 dark:text-slate-300">Next</button></div>}
              </>
            ) : (
              <div className="py-12 text-center"><Users className="mx-auto h-8 w-8 text-slate-400" /><p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">No students yet</p><p className="mt-1 text-xs text-slate-500">Publish this test so students can register and attempt it.</p></div>
            )}
          </GlassCard>
        </>
      )}
    </div>
  );
}

function FieldLabel({ children }) {
  return <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{children}</span>;
}

function CategorySelect({ value, onChange }) {
  return <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}>
    {EXAM_CATEGORIES.map((category) => <option key={category.slug} value={category.slug}>{category.label}</option>)}
  </select>;
}

function SummaryCard({ icon: Icon, label, value }) {
  return <GlassCard className="!p-4" hover={false}><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">{value}</p></div><span className="rounded-xl bg-orange-50 p-3 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300"><Icon className="h-5 w-5" /></span></div></GlassCard>;
}
