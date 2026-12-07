import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import Seo from '../components/Seo';
import GradientButton from '../components/ui/GradientButton';

export default function ScholarshipExam() {
  const { scholarshipId } = useParams();
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [session, setSession] = useState(null);
  const [current, setCurrent] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState(0);

  const question = session?.questions?.[current];
  const answered = useMemo(() => session?.questions?.filter((item) => item.selectedAnswer !== null).length || 0, [session]);

  useEffect(() => {
    (async () => {
      try {
        const response = await api.get(`/scholarship-exams/${scholarshipId}/info`);
        setInfo(response.data.data);
        if (response.data.data.sessionStatus === 'IN_PROGRESS') {
          const start = await api.post(`/scholarship-exams/${scholarshipId}/start`);
          setSession(start.data.data);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load exam');
      } finally {
        setLoading(false);
      }
    })();
  }, [scholarshipId]);

  useEffect(() => {
    if (!session?.expiresAt) return undefined;
    const update = () => setRemaining(Math.max(0, new Date(session.expiresAt).getTime() - Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [session?.expiresAt]);

  const start = async () => {
    setSaving(true);
    try {
      const response = await api.post(`/scholarship-exams/${scholarshipId}/start`);
      setSession(response.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start exam');
    } finally {
      setSaving(false);
    }
  };

  const save = async (nextAnswer = answer) => {
    if (!session || !question) return;
    setSaving(true);
    try {
      await api.post(`/scholarship-exams/session/${session.sessionId}/answer`, {
        questionId: question.id,
        selectedAnswer: nextAnswer
      });
      setSession((previous) => ({
        ...previous,
        questions: previous.questions.map((item, index) => index === current ? { ...item, selectedAnswer: nextAnswer } : item)
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save answer');
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    if (!session || !window.confirm(`Submit exam? ${answered} of ${session.questions.length} answered.`)) return;
    try {
      await api.post(`/scholarship-exams/session/${session.sessionId}/submit`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit exam');
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (error) return <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-4 text-center"><h1 className="text-2xl font-bold">Exam unavailable</h1><p className="mt-3 text-muted-foreground">{error}</p></div>;
  if (!session) return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 text-center">
      <Seo title={`${info?.title || 'Scholarship Exam'} - Exam`} noindex />
      <h1 className="text-3xl font-bold">{info?.title}</h1>
      <p className="mt-3 text-muted-foreground">{info?.instructions || 'Your verified scholarship registration allows one exam attempt.'}</p>
      <GradientButton onClick={start} disabled={saving} className="mt-6">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Start Test'}</GradientButton>
    </main>
  );

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
      <Seo title={`${info?.title || 'Scholarship Exam'} - Exam`} noindex />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">{info?.title}</h1><p className="text-sm text-muted-foreground">Question {current + 1} of {session.questions.length}</p></div>
        <div className="rounded-xl border border-border px-4 py-2 font-mono font-bold">{minutes}:{String(seconds).padStart(2, '0')}</div>
      </div>
      <div className="rounded-2xl border border-border bg-card p-6">
        <p className="text-lg font-semibold">Question {current + 1}</p>
        <div className="mt-6 grid gap-3">
          {question.options.map((option, index) => (
            <button key={option} onClick={() => { setAnswer(index); save(index); }} className={`rounded-xl border p-4 text-left transition ${question.selectedAnswer === index ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted'}`}>
              {String.fromCharCode(65 + index)}. {option} {question.selectedAnswer === index && <CheckCircle2 className="float-right h-5 w-5" />}
            </button>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-between gap-3">
          <GradientButton variant="ghost" onClick={() => setCurrent((value) => Math.max(0, value - 1))} disabled={current === 0}>Previous</GradientButton>
          {current < session.questions.length - 1 ? <GradientButton onClick={() => setCurrent((value) => value + 1)}>Next</GradientButton> : <GradientButton onClick={submit}>Submit Test</GradientButton>}
        </div>
      </div>
    </main>
  );
}
