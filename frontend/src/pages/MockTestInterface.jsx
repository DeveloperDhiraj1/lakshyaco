import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import api, { API_BASE_URL } from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  startTestAttempt, submitTestAttempt, saveAnswer, selectQuestion, clearActiveTest
} from '../store/slices/testSlice';
import { addToast } from '../store/slices/uiSlice';
import { createSocket } from '../services/socket';
import Seo from '../components/Seo';
import {
  Loader2, AlertOctagon, HelpCircle, Check, ArrowRight, ArrowLeft,
  Bookmark, Clock, X, Maximize2
} from 'lucide-react';
import logo from '../assets/logo.png';

const UI_TEXT = {
  en: {
    submit: 'Submit',
    qOf: 'of',
    clear: 'Clear',
    review: 'Review',
    saveNext: 'Save & Next',
    palette: 'Question Palette',
    done: 'Done',
    marked: 'Review',
    unseen: 'Unseen',
    continueExam: 'Continue exam',
    submitNow: 'Submit now',
    submitTitle: 'Submit your exam?',
    submitBody: (answered, total) => `You've answered ${answered} of ${total}. Once submitted, you cannot change your answers.`,
    violation: (count) => `Proctor violation detected · ${count} / 3 focus changes · auto-submit at 3`,
    timerExpired: 'Time expired! Submitting answers...',
    autoSubmitted: 'Exam auto-submitted due to proctor violations.',
    submitSuccess: 'Exam submitted successfully.',
    pleaseFullscreen: 'Please allow fullscreen mode to attempt this exam.',
  },
  hi: {
    submit: 'जमा करें',
    qOf: 'में से',
    clear: 'हटाएँ',
    review: 'समीक्षा',
    saveNext: 'सहेजें और अगला',
    palette: 'प्रश्न सूची',
    done: 'पूर्ण',
    marked: 'समीक्षा',
    unseen: 'अनदेखे',
    continueExam: 'परीक्षा जारी रखें',
    submitNow: 'अभी जमा करें',
    submitTitle: 'क्या आप परीक्षा जमा करना चाहते हैं?',
    submitBody: (answered, total) => `आपने ${answered} में से ${total} प्रश्नों के उत्तर दिए हैं। जमा करने के बाद उत्तर बदले नहीं जा सकते।`,
    violation: (count) => `निगरानी उल्लंघन पाया गया · ${count} / 3 फोकस परिवर्तन · 3 पर स्वचालित जमा`,
    timerExpired: 'समय समाप्त! उत्तर जमा किए जा रहे हैं...',
    autoSubmitted: 'निगरानी उल्लंघनों के कारण परीक्षा स्वचालित रूप से जमा हो गई।',
    submitSuccess: 'परीक्षा सफलतापूर्वक जमा हो गई।',
    pleaseFullscreen: 'कृपया परीक्षा देने के लिए fullscreen की अनुमति दें।',
  }
};

export default function MockTestInterface() {
  const { testId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { activeTest, activeAttemptAnswers, currentQuestionIndex, submitting } = useSelector((s) => s.test);
  const { user } = useSelector((s) => s.auth);

  const [searchParams] = useSearchParams();
  const [remainingTime, setRemainingTime] = useState(0);
  const violationStorageKey = `lakshyaco-proctor-violations:${testId}`;
  const readViolationCount = () => {
    try { return Number(sessionStorage.getItem(violationStorageKey) || 0); } catch { return 0; }
  };
  const [violationCount, setViolationCount] = useState(readViolationCount);
  const [selectedOpt, setSelectedOpt] = useState(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Language is fixed for the duration of the exam — chosen on the start modal.
  const language = (() => {
    const fromUrl = searchParams.get('lang');
    if (fromUrl === 'hi' || fromUrl === 'en') return fromUrl;
    try {
      const stored = localStorage.getItem('lakshyaco-exam-language');
      if (stored === 'hi' || stored === 'en') return stored;
    } catch {}
    return 'en';
  })();
  const [translations, setTranslations] = useState({}); // { [questionId]: { question, options, explanation } }
  const [translationLoading, setTranslationLoading] = useState(false);

  const socketRef = useRef(null);
  const containerRef = useRef(null);
  const questionStartTimeRef = useRef(Date.now());
  const activeTestRef = useRef(null);
  const answersRef = useRef([]);
  const selectedOptRef = useRef(null);
  const remainingTimeRef = useRef(0);
  const currentQuestionIndexRef = useRef(0);
  const violationCountRef = useRef(readViolationCount());
  const submitStartedRef = useRef(false);
  const exitSubmitSentRef = useRef(false);

  // Socket callbacks can run later than the render that created them. Keep the
  // current exam state in refs so auto-submit never sends stale answers/time.
  useEffect(() => { activeTestRef.current = activeTest; }, [activeTest]);
  useEffect(() => { answersRef.current = activeAttemptAnswers; }, [activeAttemptAnswers]);
  useEffect(() => { remainingTimeRef.current = remainingTime; }, [remainingTime]);
  useEffect(() => { currentQuestionIndexRef.current = currentQuestionIndex; }, [currentQuestionIndex]);

  useEffect(() => {
    dispatch(startTestAttempt(testId));
    return () => {
      dispatch(clearActiveTest());
      if (socketRef.current) {
        socketRef.current.emit('leave_exam', { userId: user?.id, testId });
        socketRef.current.disconnect();
      }
    };
  }, [dispatch, testId, user?.id]);

  useEffect(() => {
    if (!activeTest) return;
    const enterFullscreen = async () => {
      try {
        if (containerRef.current?.requestFullscreen) await containerRef.current.requestFullscreen();
      } catch (err) {
        dispatch(addToast({ message: UI_TEXT[language].pleaseFullscreen, type: 'info' }));
      }
    };
    enterFullscreen();

    const preventCheatingKeys = (e) => e.preventDefault();
    const preventClipboardShortcuts = (e) => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', preventCheatingKeys);
    document.addEventListener('copy', preventCheatingKeys);
    document.addEventListener('cut', preventCheatingKeys);
    document.addEventListener('paste', preventCheatingKeys);
    document.addEventListener('keydown', preventClipboardShortcuts);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        const nextCount = violationCountRef.current + 1;
        violationCountRef.current = nextCount;
        setViolationCount(nextCount);
        try { sessionStorage.setItem(violationStorageKey, String(nextCount)); } catch {}
        if (socketRef.current) {
          socketRef.current.emit('proctor_violation', {
            userId: user?.id, testId, violationType: 'tab_switch', count: nextCount
          });
        }
        // Keep the server's 3-switch rule, but do not wait for the Socket.io
        // round-trip before starting the submit request on this same client.
        if (nextCount >= 3) triggerSubmit();
      }
    };

    // A refresh, browser close, or leaving the exam route must end the attempt.
    // keepalive lets the request continue while the document is unloading.
    const submitOnPageExit = () => {
      if (exitSubmitSentRef.current || submitStartedRef.current) return;
      const test = activeTestRef.current;
      if (!test) return;
      exitSubmitSentRef.current = true;
      const currentQuestion = test.questions[currentQuestionIndexRef.current];
      const elapsedOnCurrentQuestion = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
      const answers = answersRef.current.map((answer) => answer.questionId === currentQuestion?._id
        ? { ...answer, selectedOption: selectedOptRef.current, timeSpent: answer.timeSpent + elapsedOnCurrentQuestion }
        : answer);
      const token = localStorage.getItem('accessToken');
      fetch(`${API_BASE_URL}/tests/submit`, {
        method: 'POST',
        keepalive: true,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ testId: test._id, answers, timeSpent: Math.max(1, (test.duration * 60) - remainingTimeRef.current) })
      }).catch(() => {});
      try { sessionStorage.removeItem(violationStorageKey); } catch {}
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', submitOnPageExit);
    window.addEventListener('pagehide', submitOnPageExit);

    return () => {
      document.removeEventListener('contextmenu', preventCheatingKeys);
      document.removeEventListener('copy', preventCheatingKeys);
      document.removeEventListener('cut', preventCheatingKeys);
      document.removeEventListener('paste', preventCheatingKeys);
      document.removeEventListener('keydown', preventClipboardShortcuts);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', submitOnPageExit);
      window.removeEventListener('pagehide', submitOnPageExit);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [activeTest, testId, user?.id, dispatch]);

  useEffect(() => {
    if (!activeTest) return;
    setRemainingTime(activeTest.duration * 60);
    socketRef.current = createSocket();
    socketRef.current.emit('join_exam', { userId: user?.id, testId, duration: activeTest.duration });

    socketRef.current.on('timer_tick', ({ remaining }) => {
      remainingTimeRef.current = remaining;
      setRemainingTime(remaining);
    });
    socketRef.current.on('force_submit_exam', () => {
      dispatch(addToast({ message: UI_TEXT[language].autoSubmitted, type: 'error' }));
      triggerSubmit();
    });
    socketRef.current.on('timer_expired', () => {
      dispatch(addToast({ message: UI_TEXT[language].timerExpired, type: 'info' }));
      triggerSubmit();
    });
    socketRef.current.on('violation_alert', ({ message, count }) => {
      dispatch(addToast({ message, type: count >= 3 ? 'error' : 'info' }));
    });

    return () => { if (socketRef.current) socketRef.current.disconnect(); };
  }, [activeTest, testId, user?.id]);

  useEffect(() => {
    if (activeTest && activeAttemptAnswers.length > 0) {
      const q = activeTest.questions[currentQuestionIndex];
      const saved = activeAttemptAnswers.find((a) => a.questionId === q._id);
      const nextSelected = saved?.selectedOption !== null ? saved?.selectedOption : null;
      selectedOptRef.current = nextSelected;
      setSelectedOpt(nextSelected);
      questionStartTimeRef.current = Date.now();
    }
  }, [currentQuestionIndex, activeTest, activeAttemptAnswers]);

  // Fetch translations once activeTest is ready and a non-English language was chosen.
  useEffect(() => {
    if (!activeTest || language === 'en') return;
    let cancelled = false;
    setTranslationLoading(true);
    api.post('/tests/translate-questions', { testId: activeTest._id, lang: language })
      .then((res) => {
        if (cancelled) return;
        if (res.data?.success) setTranslations(res.data.data || {});
      })
      .catch(() => {
        if (!cancelled) {
          dispatch(addToast({ message: 'Translation unavailable — showing English.', type: 'info' }));
        }
      })
      .finally(() => { if (!cancelled) setTranslationLoading(false); });
    return () => { cancelled = true; };
  }, [activeTest, language, dispatch]);

  const handleOptionSelect = (idx) => {
    selectedOptRef.current = idx;
    setSelectedOpt(idx);
  };

  const handleSaveAndNext = () => {
    const q = activeTest.questions[currentQuestionIndex];
    const timeSpent = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
    dispatch(saveAnswer({ questionId: q._id, selectedOption: selectedOpt, timeSpent }));
    if (currentQuestionIndex < activeTest.questions.length - 1) {
      dispatch(selectQuestion(currentQuestionIndex + 1));
    }
  };

  const handleMarkForReview = () => {
    const q = activeTest.questions[currentQuestionIndex];
    const timeSpent = Math.round((Date.now() - questionStartTimeRef.current) / 1000);
    dispatch(saveAnswer({
      questionId: q._id,
      selectedOption: selectedOpt !== null ? selectedOpt : -1,
      timeSpent
    }));
    if (currentQuestionIndex < activeTest.questions.length - 1) {
      dispatch(selectQuestion(currentQuestionIndex + 1));
    }
  };

  const handleClearResponse = () => {
    setSelectedOpt(null);
    const q = activeTest.questions[currentQuestionIndex];
    dispatch(saveAnswer({ questionId: q._id, selectedOption: null, timeSpent: 0 }));
  };

  const triggerSubmit = async () => {
    if (submitStartedRef.current) return;
    const test = activeTestRef.current;
    if (!test) return;

    submitStartedRef.current = true;
    // Fullscreen exit is UI cleanup and must not delay the grading request.
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});

    const currentQuestion = test.questions[currentQuestionIndexRef.current];
    const elapsedOnCurrentQuestion = Math.round(
      (Date.now() - questionStartTimeRef.current) / 1000
    );
    const answersToSubmit = answersRef.current.map((answer) => (
      answer.questionId === currentQuestion?._id
        ? {
            ...answer,
            selectedOption: selectedOptRef.current,
            timeSpent: answer.timeSpent + elapsedOnCurrentQuestion
          }
        : answer
    ));
    const totalTimeSpent = (test.duration * 60) - remainingTimeRef.current;
    const action = await dispatch(submitTestAttempt({
      testId: test._id,
      answers: answersToSubmit,
      timeSpent: Math.max(1, totalTimeSpent)
    }));
    if (submitTestAttempt.fulfilled.match(action)) {
      dispatch(addToast({ message: UI_TEXT[language].submitSuccess, type: 'success' }));
      if (socketRef.current) {
        socketRef.current.emit('submit_score', {
          name: user?.name,
          score: action.payload.score,
          examCategory: test.examCategory
        });
      }
      navigate(`/results/${action.payload._id}`);
      try { sessionStorage.removeItem(violationStorageKey); } catch {}
    } else {
      // Let a student retry if a transient network/server error occurs.
      submitStartedRef.current = false;
    }
  };

  if (!activeTest) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
      </div>
    );
  }

  const currentQ = activeTest.questions[currentQuestionIndex];
  const tx = translations[currentQ?._id];
  const displayQuestion = (tx && tx.question) || currentQ.question;
  const displayOptions = (tx && Array.isArray(tx.options) && tx.options.length === 4)
    ? tx.options
    : currentQ.options;
  const answeredCount = activeAttemptAnswers.filter(
    (a) => a.selectedOption !== null && a.selectedOption !== -1
  ).length;
  const reviewCount = activeAttemptAnswers.filter((a) => a.selectedOption === -1).length;
  const progressPct = (answeredCount / activeTest.questions.length) * 100;

  const formatTimer = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={containerRef}
      className="exam-fullscreen flex min-h-screen select-none flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
    >
      <Seo title="Mock test in progress" noindex />
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/95">
        <div className="flex flex-col items-stretch gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img src={logo} alt="" className="h-8 w-8 rounded-full object-cover ring-1 ring-white/10" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.25em] text-slate-500">{activeTest.examCategory}</p>
              <h2 className="truncate font-display text-sm font-bold text-slate-900 dark:text-white md:text-base">
                {activeTest.title}
              </h2>
            </div>
          </div>

          {/* Timer */}
          <motion.div
            animate={remainingTime < 300 ? { scale: [1, 1.04, 1] } : {}}
            transition={{ duration: 1, repeat: Infinity }}
            className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2 backdrop-blur-md sm:mx-2 ${
              remainingTime < 300
                ? 'border-rose-500/30 bg-rose-500/10'
                : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
            }`}
          >
            <Clock className={`h-4 w-4 ${remainingTime < 300 ? 'text-rose-500' : 'text-orange-600'}`} />
            <span className={`font-mono text-sm font-bold ${remainingTime < 300 ? 'text-rose-500 dark:text-rose-300' : 'text-slate-900 dark:text-slate-100'}`}>
              {formatTimer(remainingTime)}
            </span>
          </motion.div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-600 dark:text-slate-300">
              {language === 'hi' ? 'हिन्दी' : 'English'}
            </span>
            <button
              onClick={() => setShowSubmitConfirm(true)}
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              <span className="hidden sm:inline">{UI_TEXT[language].submit}</span>
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 w-full bg-slate-200 dark:bg-white/5">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.4 }}
            className="h-full bg-gradient-primary"
          />
        </div>

        {/* Violation banner */}
        <AnimatePresence>
          {violationCount > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-rose-500/30 bg-rose-500/10"
            >
              <div className="flex items-center gap-3 px-6 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                <AlertOctagon className="h-4 w-4 shrink-0" />
                <span>
                  {UI_TEXT[language].violation(violationCount)}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Body */}
        <div className="flex flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 md:flex-row">
        {/* Question */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-slate-50 p-4 sm:p-6 md:p-10">
          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_12px_40px_-24px_rgba(15,23,42,0.35)] sm:p-7 md:p-9">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-white/5">
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 dark:border-orange-400/20 dark:bg-orange-400/10">
                <span className="font-mono text-xs font-bold text-orange-700 dark:text-orange-300">
                  Q {currentQuestionIndex + 1}
                </span>
                  <span className="text-xs text-slate-500">{UI_TEXT[language].qOf} {activeTest.questions.length}</span>
              </div>
              <span className="max-w-full truncate text-right text-xs text-slate-500">
                {currentQ.subject} · {currentQ.topic}
              </span>
            </div>

            <motion.div
              key={currentQuestionIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="flex-1 space-y-6"
            >
              <h3 className="font-display text-xl font-semibold leading-relaxed text-slate-900 dark:text-white md:text-2xl">
                {translationLoading && language !== 'en' && !tx ? (
                  <span className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" /> Translating to {language === 'hi' ? 'हिन्दी' : language}...
                  </span>
                ) : displayQuestion}
              </h3>

              <div className="space-y-3">
                {displayOptions.map((opt, idx) => {
                  const isSelected = selectedOpt === idx;
                  return (
                    <motion.button
                      key={idx}
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleOptionSelect(idx)}
                      className={`group flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-orange-400 bg-orange-50 shadow-sm dark:border-orange-400/60 dark:bg-orange-400/10'
                        : 'border-slate-200 bg-white hover:border-orange-300 hover:bg-orange-50/40 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-orange-400/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold transition ${
                          isSelected
                            ? 'bg-gradient-primary text-slate-950 shadow-sm'
                            : 'border border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 group-hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </div>
                      <span className={`text-sm ${isSelected ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200'}`}>
                        {opt}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>

            {/* Action row */}
            <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 dark:border-white/5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <button
                  disabled={currentQuestionIndex === 0}
                  onClick={() => dispatch(selectQuestion(currentQuestionIndex - 1))}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] p-2.5 text-slate-600 dark:text-slate-300 transition hover:bg-white/[0.08] disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={handleClearResponse}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 transition hover:bg-white/[0.08]"
                >
                  {UI_TEXT[language].clear}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <button
                  onClick={handleMarkForReview}
                  className="flex items-center justify-center gap-2 rounded-xl border border-orange-500/20 bg-orange-500/10 px-3 py-2 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/20 sm:px-4"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {UI_TEXT[language].review}
                </button>
                <button
                  onClick={handleSaveAndNext}
                  title="Save answer and go to next question"
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-primary px-3 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:-translate-y-0.5 sm:px-5"
                >
                  {UI_TEXT[language].saveNext}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Palette */}
        <aside className="w-full shrink-0 border-t border-slate-200 bg-white p-4 sm:p-6 md:w-80 md:border-l md:border-t-0">
          <div className="flex items-center justify-between gap-2 md:mb-5">
            <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-orange-600" />
              <h4 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-slate-900 dark:text-white">
              {UI_TEXT[language].palette}
            </h4>
            </div>
            <button type="button" onClick={() => setPaletteOpen(value => !value)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 md:hidden">
              {paletteOpen ? 'Hide' : 'Open'}
            </button>
          </div>

          <div className={paletteOpen ? 'mt-4' : 'hidden md:block'}>
          {/* Stat chips */}
          <div className="mb-6 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2 text-center">
              <p className="font-display text-lg font-bold text-emerald-400">{answeredCount}</p>
              <p className="text-[9px] uppercase tracking-[0.15em] text-emerald-400/70">{UI_TEXT[language].done}</p>
            </div>
            <div className="rounded-xl border border-orange-500/20 bg-orange-500/10 p-2 text-center">
              <p className="font-display text-lg font-bold text-orange-400">{reviewCount}</p>
              <p className="text-[9px] uppercase tracking-[0.15em] text-orange-400/70">{UI_TEXT[language].marked}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.03] p-2 text-center">
              <p className="font-display text-lg font-bold text-slate-600 dark:text-slate-300">
                {activeTest.questions.length - answeredCount - reviewCount}
              </p>
              <p className="text-[9px] uppercase tracking-[0.15em] text-slate-500 dark:text-slate-400">{UI_TEXT[language].unseen}</p>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {activeTest.questions.map((q, idx) => {
              const ans = activeAttemptAnswers.find((a) => a.questionId === q._id);
              const isSelected = currentQuestionIndex === idx;
              let bg = 'bg-white/[0.04] text-slate-500 border-slate-200 dark:border-white/10';
              if (ans?.selectedOption !== null && ans?.selectedOption !== undefined && ans?.selectedOption !== -1) {
                bg = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
              } else if (ans?.selectedOption === -1) {
                bg = 'bg-orange-500/15 text-orange-300 border-orange-500/30';
              }
              return (
                <motion.button
                  key={idx}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => dispatch(selectQuestion(idx))}
                  className={`relative h-9 w-9 rounded-lg border text-xs font-bold transition ${bg} ${
                    isSelected ? 'ring-2 ring-orange-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900' : ''
                  }`}
                >
                  {idx + 1}
                </motion.button>
              );
            })}
          </div>

          <div className="mt-6 space-y-2 border-t border-slate-100 dark:border-white/5 pt-4 text-xs text-slate-500 dark:text-slate-400">
            <Legend color="bg-emerald-500" label="Answered" />
            <Legend color="bg-orange-500" label="Marked for review" />
            <Legend color="bg-white/20" label="Unvisited" />
          </div>
          </div>
        </aside>
      </div>

      {/* Submit confirmation */}
      <AnimatePresence>
        {showSubmitConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setShowSubmitConfirm(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/95 sm:p-6"
            >
              <div className="mb-5 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl bg-rose-500/15">
                  <AlertOctagon className="h-7 w-7 text-rose-400" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">{UI_TEXT[language].submitTitle}</h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  {UI_TEXT[language].submitBody(answeredCount, activeTest.questions.length)}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowSubmitConfirm(false)}
                  className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white/[0.04] py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/[0.08]"
                >
                  {UI_TEXT[language].continueExam}
                </button>
                <button
                  onClick={() => { setShowSubmitConfirm(false); triggerSubmit(); }}
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 py-3 text-sm font-bold text-slate-900 dark:text-white shadow-lg shadow-rose-500/30 hover:-translate-y-0.5 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : UI_TEXT[language].submitNow}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <div className={`h-3 w-3 rounded ${color}`} />
      <span>{label}</span>
    </div>
  );
}
