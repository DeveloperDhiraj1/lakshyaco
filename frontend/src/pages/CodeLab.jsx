import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award, ArrowRight, Braces, Check, CheckCircle2, ChevronRight, Code2, Flame,
  Gamepad2, Heart, Lightbulb, LockKeyhole, Play, RotateCcw, Sparkles, Terminal,
  Trophy, XCircle
} from 'lucide-react';
import Seo from '../components/Seo';
import api from '../services/api';

const MISSIONS = [
  {
    id: 'html-profile-card', track: 'HTML', level: 'Starter', duration: '8 min', xp: 40,
    title: 'Build a profile card',
    description: 'Give a study buddy a name, a short introduction and a useful link.',
    objective: 'Add a heading, a paragraph and a link inside the profile card.',
    hints: ['Use an <h1> for the name and a <p> for the short introduction.', 'The link needs an href attribute, for example href="https://example.com".'],
    starter: {
      html: '<main class="profile-card">\n  <!-- Add a heading, a short bio, and a link -->\n</main>',
      css: '.profile-card {\n  max-width: 360px;\n  margin: 48px auto;\n  font-family: system-ui, sans-serif;\n  color: #172033;\n}\n'
    },
    previewHtml: '<div class="profile-card">\n  <!-- Your profile card will appear here -->\n</div>',
    checks: [
      { target: 'html', label: 'Add a profile heading', pattern: /<h1\b/i },
      { target: 'html', label: 'Write a short introduction', pattern: /<p\b/i },
      { target: 'html', label: 'Add a link with an href', pattern: /<a\b[^>]*\bhref\s*=/i }
    ]
  },
  {
    id: 'html-page-skeleton', track: 'HTML', level: 'Starter', duration: '10 min', xp: 50,
    title: 'Lay out a study page',
    description: 'Create a page structure that is easier to read and navigate.',
    objective: 'Build a header, a main area with a heading, and a footer.',
    hints: ['Use one <header>, one <main> and one <footer> element.', 'Put the page title in an <h1> inside the main content.'],
    starter: {
      html: '<!-- Build the page structure here -->\n',
      css: 'body {\n  margin: 0;\n  font-family: system-ui, sans-serif;\n  color: #172033;\n}\n'
    },
    previewHtml: '<div class="page-preview">\n  <!-- Your page layout will appear here -->\n</div>',
    checks: [
      { target: 'html', label: 'Create a header', pattern: /<header\b/i },
      { target: 'html', label: 'Create the main content area', pattern: /<main\b/i },
      { target: 'html', label: 'Create a footer', pattern: /<footer\b/i },
      { target: 'html', label: 'Add a page title', pattern: /<h1\b/i }
    ]
  },
  {
    id: 'css-profile-polish', track: 'CSS', level: 'Starter', duration: '8 min', xp: 40,
    title: 'Polish the profile card',
    description: 'Turn a plain card into a friendly, readable component.',
    objective: 'Add spacing, rounded corners and a soft shadow to the card.',
    hints: ['Try padding: 24px; so the content has room to breathe.', 'Use border-radius and box-shadow on .profile-card.'],
    starter: {
      html: '<article class="profile-card">\n  <span class="eyebrow">STUDY BUDDY</span>\n  <h1>Aarav Kumar</h1>\n  <p>Learning one concept at a time.</p>\n  <a href="#start">See my learning path</a>\n</article>',
      css: '.profile-card {\n  max-width: 360px;\n  margin: 48px auto;\n  font-family: system-ui, sans-serif;\n  color: #172033;\n  background: #ffffff;\n}\n\n.eyebrow {\n  color: #a16207;\n  font-size: 12px;\n  font-weight: 700;\n}\n'
    },
    previewHtml: '<article class="profile-card">\n  <span class="eyebrow">STUDY BUDDY</span>\n  <h1>Aarav Kumar</h1>\n  <p>Learning one concept at a time.</p>\n  <a href="#start">See my learning path</a>\n</article>',
    checks: [
      { target: 'css', label: 'Add comfortable inner spacing', pattern: /padding\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Round the card corners', pattern: /border-radius\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Add a soft shadow', pattern: /box-shadow\s*:\s*[^;]+;/i }
    ]
  },
  {
    id: 'css-action-button', track: 'CSS', level: 'Starter', duration: '9 min', xp: 45,
    title: 'Design a mission button',
    description: 'Make the main action feel clear, clickable and satisfying.',
    objective: 'Style the button and add a hover state with a small lift.',
    hints: ['Target .mission-btn for the base style.', 'Use .mission-btn:hover and transform: translateY(-2px) for the hover state.'],
    starter: {
      html: '<button class="mission-btn">Start mission</button>',
      css: 'body {\n  min-height: 220px;\n  display: grid;\n  place-items: center;\n  font-family: system-ui, sans-serif;\n}\n\n.mission-btn {\n  /* Style the button */\n}\n'
    },
    previewHtml: '<button class="mission-btn">Start mission</button>',
    checks: [
      { target: 'css', label: 'Give the button a background color', pattern: /background(?:-color)?\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Round the button corners', pattern: /border-radius\s*:\s*[^;]+;/i },
      { target: 'css', label: 'Add a hover state', pattern: /\.mission-btn\s*:\s*hover\s*\{/i },
      { target: 'css', label: 'Lift it on hover', pattern: /transform\s*:\s*translateY\s*\(/i }
    ]
  },
  {
    id: 'js-greeting', track: 'JavaScript', level: 'Starter', duration: '10 min', xp: 55,
    title: 'Write a friendly greeting',
    description: 'Create a reusable function and make every test pass.',
    objective: 'Write greetStudent(name) so it returns “Hello, [name]!”',
    hints: ['The function should accept one parameter named name.', 'Return a string such as "Hello, " + name + "!".'],
    starter: {
      js: 'function greetStudent(name) {\n  // Return: Hello, [name]!\n}\n'
    },
    entryPoint: 'greetStudent',
    tests: [
      { label: 'Greets Asha', input: ['Asha'], expected: 'Hello, Asha!' },
      { label: 'Works with another name', input: ['Ravi'], expected: 'Hello, Ravi!' }
    ]
  },
  {
    id: 'js-progress-calculator', track: 'JavaScript', level: 'Starter', duration: '12 min', xp: 65,
    title: 'Calculate learning progress',
    description: 'Use a function to convert completed lessons into a percentage.',
    objective: 'Write calculateProgress(done, total). Return a whole-number percentage; if total is 0, return 0.',
    hints: ['Guard against total being zero before dividing.', 'Use Math.round((done / total) * 100) for a whole-number result.'],
    starter: {
      js: 'function calculateProgress(done, total) {\n  // Return a percentage from 0 to 100\n}\n'
    },
    entryPoint: 'calculateProgress',
    tests: [
      { label: 'Three out of four lessons', input: [3, 4], expected: 75 },
      { label: 'No lessons completed', input: [0, 5], expected: 0 },
      { label: 'No lessons in the track', input: [0, 0], expected: 0 },
      { label: 'All lessons completed', input: [5, 5], expected: 100 }
    ]
  }
];

const TRACKS = [
  { name: 'All missions', value: 'All', description: 'Pick up where curiosity takes you.', icon: Sparkles, accent: 'bg-slate-900 text-white' },
  { name: 'HTML', value: 'HTML', description: 'Build the structure of the web.', icon: Code2, accent: 'bg-orange-100 text-orange-800' },
  { name: 'CSS', value: 'CSS', description: 'Make every page feel polished.', icon: Terminal, accent: 'bg-violet-100 text-violet-800' },
  { name: 'JavaScript', value: 'JavaScript', description: 'Add logic and interactivity.', icon: Braces, accent: 'bg-orange-100 text-orange-800' }
];

const EMPTY_PROGRESS = { completedIds: [], xp: 0 };

const buildPreviewDocument = (html, css) => {
  const safeCss = String(css || '').replace(/<\/style/gi, '<\\/style');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'none'; connect-src 'none'; font-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'"><style>body{margin:0;padding:24px;background:#f8fafc;color:#172033;font:15px/1.6 system-ui,sans-serif}a{color:#a16207}button{font:inherit;cursor:pointer}${safeCss}</style></head><body>${html}</body></html>`;
};

const runFunctionTests = (source, entryPoint, tests) => new Promise((resolve) => {
  let worker;
  let workerUrl;
  let timeout;
  const finish = (result) => {
    window.clearTimeout(timeout);
    if (worker) worker.terminate();
    if (workerUrl) URL.revokeObjectURL(workerUrl);
    resolve(result);
  };

  try {
    const workerSource = `
      const blockedApis = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'Worker', 'SharedWorker', 'BroadcastChannel', 'WebTransport', 'caches', 'indexedDB'];
      blockedApis.forEach((key) => { try { Object.defineProperty(self, key, { value: undefined, writable: false, configurable: false }); } catch (_) {} });
      self.onmessage = function (event) {
        const data = event.data;
        const safeConsole = { log: function () {} };
        try {
          const validName = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(data.entryPoint);
          if (!validName) throw new Error('Invalid challenge function name.');
          const factory = new Function('console', '"use strict";\\n' + data.source + '\\n; return typeof ' + data.entryPoint + ' === "function" ? ' + data.entryPoint + ' : null;');
          const candidate = factory(safeConsole);
          if (typeof candidate !== 'function') throw new Error('Create the required function before running the tests.');
          const results = data.tests.map(function (test) {
            try {
              const actual = candidate.apply(undefined, test.input);
              return { label: test.label, pass: Object.is(actual, test.expected), actual: actual === undefined ? 'undefined' : String(actual), expected: String(test.expected) };
            } catch (error) {
              return { label: test.label, pass: false, actual: error && error.message ? error.message : 'Runtime error', expected: String(test.expected) };
            }
          });
          self.postMessage({ type: 'complete', results: results });
        } catch (error) {
          self.postMessage({ type: 'error', message: error && error.message ? error.message : 'Could not run this code.' });
        }
      };
    `;
    workerUrl = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
    worker = new Worker(workerUrl);
    timeout = window.setTimeout(() => finish({ error: 'This code ran for too long and was stopped. Check for an infinite loop.' }), 1200);
    worker.onmessage = (event) => finish(event.data);
    worker.onerror = () => finish({ error: 'The code runner could not start. Check the code and try again.' });
    worker.postMessage({ source, entryPoint, tests });
  } catch {
    finish({ error: 'Your browser blocked the local code runner. Try refreshing the page or using a modern browser.' });
  }
});

export default function CodeLab() {
  const [selectedTrack, setSelectedTrack] = useState('All');
  const [activeMissionId, setActiveMissionId] = useState(MISSIONS[0].id);
  const [progress, setProgress] = useState(EMPTY_PROGRESS);
  const [availableMissionIds, setAvailableMissionIds] = useState(MISSIONS.map((mission) => mission.id));
  const [backendLoading, setBackendLoading] = useState(true);
  const [backendReady, setBackendReady] = useState(false);
  const [backendError, setBackendError] = useState('');
  const [syncAttempt, setSyncAttempt] = useState(0);
  const [arcadeChallenges, setArcadeChallenges] = useState({});
  const [activeMode, setActiveMode] = useState('arcade');
  const [activeCode, setActiveCode] = useState(MISSIONS[0].starter);
  const [hintCount, setHintCount] = useState(0);
  const [previewDocument, setPreviewDocument] = useState(() => buildPreviewDocument(MISSIONS[0].previewHtml, MISSIONS[0].starter.css));
  const [testResults, setTestResults] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const previewRef = useRef(null);

  const activeMission = MISSIONS.find((mission) => mission.id === activeMissionId) || MISSIONS[0];
  const activeArcade = arcadeChallenges[activeMission.id]?.arcade;
  const visibleMissions = useMemo(() => MISSIONS.filter((mission) => (
    availableMissionIds.includes(mission.id) && (selectedTrack === 'All' || mission.track === selectedTrack)
  )), [availableMissionIds, selectedTrack]);
  const completedCount = progress.completedIds.length;
  const totalXp = MISSIONS.reduce((total, mission) => total + mission.xp, 0);
  const progressPercent = Math.round((completedCount / MISSIONS.length) * 100);

  useEffect(() => {
    let active = true;
    const loadCodeLab = async () => {
      setBackendLoading(true);
      setBackendError('');
      try {
        const [challengeResponse, progressResponse] = await Promise.all([
          api.get('/code-lab/challenges'),
          api.get('/code-lab/progress')
        ]);
        if (!active) return;
        const serverIds = (challengeResponse.data?.data || [])
          .map((challenge) => challenge.id)
          .filter((id) => MISSIONS.some((mission) => mission.id === id));
        if (!serverIds.length) throw new Error('No CodeLab missions are currently available.');
        const arcadeMap = Object.fromEntries((challengeResponse.data?.data || [])
          .filter((challenge) => serverIds.includes(challenge.id) && challenge.arcade?.rounds?.length)
          .map((challenge) => [challenge.id, challenge]));
        setArcadeChallenges(arcadeMap);
        setAvailableMissionIds(serverIds);
        setActiveMissionId((current) => serverIds.includes(current) ? current : serverIds[0]);
        const saved = progressResponse.data?.data || {};
        const completedIds = Array.isArray(saved.completedIds)
          ? saved.completedIds.filter((id) => serverIds.includes(id))
          : (saved.completedChallenges || []).map((item) => item.challengeId).filter((id) => serverIds.includes(id));
        setProgress({
          completedIds: [...new Set(completedIds)],
          xp: Number(saved.totalXp) || 0
        });
        setBackendReady(true);
      } catch (error) {
        if (!active) return;
        setBackendReady(false);
        setBackendError(error.response?.data?.message || error.message || 'Could not connect to CodeLab progress.');
      } finally {
        if (active) setBackendLoading(false);
      }
    };
    loadCodeLab();
    return () => { active = false; };
  }, [syncAttempt]);

  useEffect(() => {
    setActiveCode(activeMission.starter);
    setHintCount(0);
    setTestResults([]);
    setFeedback('');
    if (activeMission.track !== 'JavaScript') {
      setPreviewDocument(buildPreviewDocument(activeMission.previewHtml, activeMission.starter.css));
    }
  }, [activeMission]);

  useEffect(() => {
    if (previewRef.current && activeMission.track !== 'JavaScript') {
      previewRef.current.srcDoc = previewDocument;
    }
  }, [previewDocument, activeMission.track]);

  const markCompleted = async (completionData = activeCode) => {
    if (progress.completedIds.includes(activeMission.id)) {
      setFeedback('Mission complete — try another one to earn more XP.');
      return;
    }
    if (!backendReady) {
      setFeedback('Progress service is unavailable. Your code is safe; reconnect and try saving again.');
      return;
    }
    setSavingCompletion(true);
    setFeedback('Saving your mission progress…');
    try {
      const response = await api.post(`/code-lab/challenges/${activeMission.id}/complete`, completionData);
      const saved = response.data?.data || {};
      const completedIds = Array.isArray(saved.completedIds)
        ? saved.completedIds
        : (saved.completedChallenges || []).map((item) => item.challengeId);
      setProgress({ completedIds, xp: Number(saved.totalXp) || 0 });
      setFeedback(response.data?.message || 'Mission progress saved.');
      setBackendError('');
      return true;
    } catch (error) {
      const checks = error.response?.data?.data?.checks;
      if (Array.isArray(checks)) setTestResults(checks.map((check) => ({ label: check.label, pass: Boolean(check.passed) })));
      setFeedback(error.response?.data?.message || 'Could not save progress. Please try again.');
      if (!error.response) setBackendError('The progress service could not be reached. Your current code is still in the editor.');
      return false;
    } finally {
      setSavingCompletion(false);
    }
  };

  const selectMission = (mission) => {
    setActiveMissionId(mission.id);
    setSelectedTrack(mission.track);
  };

  const selectTrack = (track) => {
    setSelectedTrack(track);
    if (track !== 'All') {
      const firstMission = MISSIONS.find((mission) => mission.track === track);
      if (firstMission) setActiveMissionId(firstMission.id);
    }
  };

  const runPreview = () => {
    const html = activeCode.html || activeMission.previewHtml || '';
    const documentHtml = buildPreviewDocument(html, activeCode.css || '');
    setPreviewDocument(documentHtml);
    if (previewRef.current) previewRef.current.srcDoc = documentHtml;
    setFeedback('Preview updated. Keep experimenting with your code.');
  };

  const checkWebMission = () => {
    const results = activeMission.checks.map((check) => ({
      label: check.label,
      pass: check.pattern.test(activeCode[check.target] || '')
    }));
    setTestResults(results);
    if (results.every((result) => result.pass)) markCompleted();
    else setFeedback('A few checks are still incomplete. Use the hints and try again.');
  };

  const runJavaScriptMission = async () => {
    setIsRunning(true);
    setFeedback('Running your code in a temporary browser worker…');
    setTestResults([]);
    const result = await runFunctionTests(activeCode.js || '', activeMission.entryPoint, activeMission.tests);
    setIsRunning(false);
    if (result.error) {
      setTestResults([{ label: result.error, pass: false }]);
      setFeedback('The tests could not finish. Read the message below and adjust your code.');
      return;
    }
    setTestResults(result.results || []);
    if ((result.results || []).length && result.results.every((test) => test.pass)) markCompleted();
    else setFeedback('Some tests did not pass yet. Check the expected output and try again.');
  };

  const resetMission = () => {
    setActiveCode(activeMission.starter);
    setTestResults([]);
    setFeedback('Starter code restored. Your earned progress is unchanged.');
    if (activeMission.track !== 'JavaScript') {
      const documentHtml = buildPreviewDocument(activeMission.previewHtml, activeMission.starter.css);
      setPreviewDocument(documentHtml);
      if (previewRef.current) previewRef.current.srcDoc = documentHtml;
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
      <Seo title="CodeLab — Learn coding by building" description="Practice HTML, CSS and JavaScript through short interactive coding missions." noindex />

      <section className="relative isolate overflow-hidden rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-orange-50 p-5 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 -z-10 h-56 w-56 rounded-full bg-orange-200/50 blur-3xl" />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/80 px-3 py-1 text-xs font-semibold text-orange-900">
              <Sparkles className="h-3.5 w-3.5" /> LAKSHYACO CODELAB
            </span>
            <span className={`ml-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${backendLoading ? 'bg-white text-slate-500 ring-1 ring-slate-200' : backendReady ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${backendLoading ? 'animate-pulse bg-orange-500' : backendReady ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              {backendLoading ? 'Syncing progress' : backendReady ? 'Progress synced' : 'Sync unavailable'}
            </span>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Code Quest: play, learn, level up.</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
              Play short coding quests, repair the web one challenge at a time, and earn XP as you learn. Open Code Studio whenever you want to write code yourself.
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:max-w-sm">
            <StatCard icon={Trophy} label="XP earned" value={progress.xp} tone="amber" />
            <StatCard icon={CheckCircle2} label="Missions cleared" value={`${completedCount}/${MISSIONS.length}`} tone="emerald" />
          </div>
        </div>
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Your starter journey</span><span>{progressPercent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-orange-100" role="progressbar" aria-label="CodeLab progress" aria-valuenow={progressPercent} aria-valuemin="0" aria-valuemax="100">
            <div className="h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-500 transition-all" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </section>

      {backendError && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <p className="text-sm leading-5 text-rose-800">{backendError} Missions can still be explored, but completions will not be saved until the connection returns.</p>
          <button onClick={() => setSyncAttempt((attempt) => attempt + 1)} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-bold text-rose-800 transition hover:bg-rose-100"><RotateCcw className="h-3.5 w-3.5" /> Retry sync</button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TRACKS.map((track) => {
          const trackMissions = MISSIONS.filter((mission) => availableMissionIds.includes(mission.id) && (track.value === 'All' || mission.track === track.value));
          const count = trackMissions.length;
          const done = trackMissions.filter((mission) => progress.completedIds.includes(mission.id)).length;
          const selected = selectedTrack === track.value;
          const TrackIcon = track.icon;
          return (
            <button key={track.value} aria-pressed={selected} onClick={() => selectTrack(track.value)} className={`group rounded-2xl border p-4 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${selected ? 'border-orange-300 bg-white shadow-[0_12px_32px_-20px_rgba(217,119,6,0.55)] ring-1 ring-orange-100' : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md'}`}>
              <div className="flex items-center justify-between gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${track.accent}`}><TrackIcon className="h-4 w-4" /></span>
                <span className="text-right"><span className="block font-display text-lg font-bold text-slate-900">{done}<span className="text-sm font-semibold text-slate-400">/{count}</span></span><span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">cleared</span></span>
              </div>
              <p className="mt-3 text-sm font-bold text-slate-900">{track.name}</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">{track.description}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-all ${track.value === 'CSS' ? 'bg-violet-500' : 'bg-orange-500'}`} style={{ width: `${count ? (done / count) * 100 : 0}%` }} /></div>
            </button>
          );
        })}
      </div>

      <section className="grid min-w-0 gap-5 xl:grid-cols-[310px_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-orange-800">Mission map</p>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-900">Choose a level</h2>
            </div>
            <Code2 className="h-5 w-5 text-orange-700" />
          </div>
          <div className="space-y-2">
            {visibleMissions.map((mission) => {
              const complete = progress.completedIds.includes(mission.id);
              const active = activeMission.id === mission.id;
              return (
                <button key={mission.id} onClick={() => selectMission(mission)} className={`w-full rounded-xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${active ? 'border-orange-300 bg-orange-50' : 'border-slate-100 bg-slate-50/70 hover:border-orange-200 hover:bg-white'}`}>
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${complete ? 'bg-emerald-100 text-emerald-700' : active ? 'bg-orange-500 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200'}`}>
                      {complete ? <Check className="h-4 w-4" /> : String(MISSIONS.findIndex((item) => item.id === mission.id) + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{mission.title}</span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span>{mission.track}</span><span aria-hidden="true">·</span><span>{mission.duration}</span><span aria-hidden="true">·</span><span>+{mission.xp} XP</span>
                      </span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-slate-800"><LockKeyhole className="h-4 w-4 text-slate-500" /><p className="text-sm font-semibold">DSA Arcade</p></div>
            <p className="mt-1.5 text-xs leading-5 text-slate-500">Sorting races, array quests and more are planned for the next learning path.</p>
            <span className="mt-3 inline-flex rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-500 ring-1 ring-slate-200">Coming next</span>
          </div>
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-orange-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-orange-900">{activeMission.track}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">{activeMission.level}</span>
                  {progress.completedIds.includes(activeMission.id) && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700"><Check className="h-3 w-3" /> Complete</span>}
                </div>
                <h2 className="mt-3 font-display text-xl font-bold text-slate-950 sm:text-2xl">{activeMission.title}</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600">{activeMission.description}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-orange-100 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-900"><Award className="h-4 w-4" /> {activeMission.xp} XP</span>
            </div>

            <div className="mt-5 rounded-xl border border-orange-100 bg-orange-50/70 p-4">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-orange-900"><Sparkles className="h-3.5 w-3.5" /> Your mission</p>
              <p className="mt-1.5 text-sm leading-6 text-slate-700">{activeMission.objective}</p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5" role="tablist" aria-label="Choose how to learn">
              <button role="tab" aria-selected={activeMode === 'arcade'} onClick={() => setActiveMode('arcade')} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition ${activeMode === 'arcade' ? 'bg-slate-950 text-white shadow-sm' : 'text-slate-600 hover:bg-white'}`}><Gamepad2 className="h-4 w-4" /> Play Arcade</button>
              <button role="tab" aria-selected={activeMode === 'studio'} onClick={() => setActiveMode('studio')} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition ${activeMode === 'studio' ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-600 hover:bg-white'}`}><Code2 className="h-4 w-4" /> Code Studio</button>
            </div>

            {activeMode === 'studio' && <div className="mt-4 flex flex-wrap items-center gap-2">
              <button onClick={() => setHintCount((count) => Math.min(count + 1, activeMission.hints.length))} disabled={hintCount >= activeMission.hints.length} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-orange-300 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"><Lightbulb className="h-4 w-4 text-orange-600" /> Hint {hintCount >= activeMission.hints.length ? 'shown' : ''}</button>
              <button onClick={resetMission} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><RotateCcw className="h-3.5 w-3.5" /> Reset code</button>
            </div>}
            {activeMode === 'studio' && hintCount > 0 && <div className="mt-3 space-y-2">{activeMission.hints.slice(0, hintCount).map((hint, index) => <p key={hint} className="rounded-lg border border-orange-100 bg-white px-3 py-2 text-xs leading-5 text-slate-600"><strong className="mr-1 text-orange-800">Hint {index + 1}:</strong>{hint}</p>)}</div>}
          </div>

          {activeMode === 'arcade' ? (
            <ArcadeGame
              key={activeMission.id}
              mission={activeMission}
              game={activeArcade}
              completed={progress.completedIds.includes(activeMission.id)}
              canSave={backendReady}
              saving={savingCompletion}
              onComplete={(answers) => markCompleted({ mode: 'arcade', answers })}
            />
          ) : <div className="space-y-4"><div className="grid min-w-0 gap-4 2xl:grid-cols-2">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-100"><Terminal className="h-4 w-4 text-orange-400" /> Code editor</div>
                <span className="rounded-md bg-white/10 px-2 py-1 text-[10px] font-semibold text-slate-300">{activeMission.track === 'JavaScript' ? 'JavaScript' : 'HTML + CSS'}</span>
              </div>
              {activeMission.track === 'JavaScript' ? (
                <CodeEditor label="JavaScript editor" value={activeCode.js || ''} onChange={(js) => setActiveCode((current) => ({ ...current, js }))} />
              ) : (
                <div className="divide-y divide-white/10">
                  <CodeEditor label="HTML editor" language="html" value={activeCode.html || ''} onChange={(html) => setActiveCode((current) => ({ ...current, html }))} />
                  <CodeEditor label="CSS editor" language="css" value={activeCode.css || ''} onChange={(css) => setActiveCode((current) => ({ ...current, css }))} />
                </div>
              )}
              <div className="flex flex-col gap-2 border-t border-white/10 p-3 sm:flex-row">
                {activeMission.track === 'JavaScript' ? (
                  <button onClick={runJavaScriptMission} disabled={isRunning || savingCompletion || backendLoading} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-orange-300 disabled:cursor-wait disabled:opacity-60"><Play className="h-4 w-4" />{isRunning ? 'Running tests…' : savingCompletion ? 'Saving progress…' : 'Run tests & check'}</button>
                ) : (
                  <>
                    <button onClick={runPreview} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"><Play className="h-4 w-4" /> Run preview</button>
                    <button onClick={checkWebMission} disabled={savingCompletion || backendLoading} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-orange-300 disabled:cursor-wait disabled:opacity-60"><CheckCircle2 className="h-4 w-4" />{savingCompletion ? 'Saving progress…' : 'Check mission'}</button>
                  </>
                )}
              </div>
            </div>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Play className="h-4 w-4 text-orange-700" />{activeMission.track === 'JavaScript' ? 'Test results' : 'Live preview'}</div>
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Practice mode</span>
              </div>
              {activeMission.track === 'JavaScript' ? (
                <div className="min-h-[300px] p-4 sm:p-5">
                  {testResults.length ? (
                    <div className="space-y-2" aria-live="polite">
                      {testResults.map((result, index) => (
                        <div key={`${result.label}-${index}`} className={`rounded-xl border p-3 ${result.pass ? 'border-emerald-100 bg-emerald-50' : 'border-rose-100 bg-rose-50'}`}>
                          <p className={`flex items-center gap-2 text-sm font-semibold ${result.pass ? 'text-emerald-800' : 'text-rose-800'}`}>{result.pass ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{result.label}</p>
                          {result.expected !== undefined && <p className="mt-1 break-words font-mono text-xs text-slate-600">Expected: {result.expected}{result.actual !== undefined ? ` · Received: ${result.actual}` : ''}</p>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-700"><Terminal className="h-5 w-5" /></div>
                      <p className="mt-3 text-sm font-semibold text-slate-800">Your tests will show up here</p>
                      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Write the function, then run the checks to see which cases pass.</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 sm:p-4">
                  <iframe ref={previewRef} title={`${activeMission.title} preview`} srcDoc={previewDocument} sandbox="" className="h-[300px] w-full rounded-xl border border-slate-200 bg-slate-50" />
                </div>
              )}
            </div>
          </div>

          {testResults.length > 0 && activeMission.track !== 'JavaScript' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-live="polite">
              <h3 className="text-sm font-bold text-slate-900">Mission checklist</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {testResults.map((result) => <div key={result.label} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${result.pass ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-600'}`}>{result.pass ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <span className="h-4 w-4 shrink-0 rounded-full border border-slate-300" />}{result.label}</div>)}
              </div>
            </div>
          )}
          </div>}

          {feedback && <div className={`rounded-xl border px-4 py-3 text-sm ${feedback.includes('complete') ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-600'}`} role="status">{feedback}</div>}

          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-700"><Flame className="h-4 w-4" /></div><div><p className="text-sm font-semibold text-slate-900">Keep your streak going</p><p className="mt-1 text-xs leading-5 text-slate-500">Your earned XP and completed missions sync to your LakshyaCo account.</p></div></div>
            <p className="shrink-0 text-xs font-semibold text-slate-500">{progress.xp} / {totalXp} XP</p>
          </div>
        </div>
      </section>

      <p className="flex items-start gap-2 px-1 text-[11px] leading-5 text-slate-500"><LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />Arcade answers are checked by the server before XP is saved. Code Studio submissions are checked for mission requirements; submitted code is not stored.</p>
    </div>
  );
}

function ArcadeGame({ mission, game, completed, canSave, saving, onComplete, loading }) {
  const [roundIndex, setRoundIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [serverExplanation, setServerExplanation] = useState('');
  const [mistakes, setMistakes] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [claimError, setClaimError] = useState('');

  const rounds = game?.rounds || [];
  const round = rounds[roundIndex];

  const restart = () => {
    setRoundIndex(0);
    setAnswers([]);
    setSelectedIndex(null);
    setIsChecking(false);
    setIsCorrect(false);
    setServerExplanation('');
    setMistakes(0);
    setGameOver(false);
    setWon(false);
    setClaimError('');
  };

  const chooseOption = async (index) => {
    if (selectedIndex !== null || isChecking || gameOver || won) return;
    setSelectedIndex(index);
    setIsChecking(true);
    setIsCorrect(false);
    setClaimError('');
    try {
      const response = await api.post(`/code-lab/challenges/${mission.id}/round`, {
        roundIndex,
        optionIndex: index
      });
      const result = response.data?.data || {};
      if (result.correct) {
        setIsCorrect(true);
        setServerExplanation(result.explanation || round.explanation || 'Correct code choice.');
        setAnswers((current) => {
          const updated = [...current];
          updated[roundIndex] = index;
          return updated;
        });
      } else {
        setIsCorrect(false);
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        if (nextMistakes >= 3) setGameOver(true);
      }
    } catch (error) {
      setSelectedIndex(null);
      setClaimError(error.response?.data?.message || 'Could not check that move. Check your connection and try again.');
    } finally {
      setIsChecking(false);
    }
  };

  const continueLevel = async () => {
    if (!isCorrect || saving) return;
    setClaimError('');
    if (roundIndex < rounds.length - 1) {
      setRoundIndex((current) => current + 1);
      setSelectedIndex(null);
      setIsCorrect(false);
      setServerExplanation('');
      return;
    }
    if (!canSave) {
      setClaimError('Reconnect to save this level and claim XP.');
      return;
    }
    const saved = await onComplete(answers);
    if (saved !== false) setWon(true);
    else setClaimError('Could not save your reward. Your answers are still here—try claiming again.');
  };

  if (!game || !rounds.length) {
    return (
      <section className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-6 text-white shadow-xl sm:p-8" aria-live="polite">
        <div className="mx-auto flex min-h-64 max-w-lg flex-col items-center justify-center text-center">
          <Gamepad2 className="h-10 w-10 text-orange-300" />
          <h3 className="mt-4 text-xl font-bold">{loading ? 'Loading your level…' : 'Arcade level unavailable'}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">{loading ? 'Getting the game board ready.' : 'Try syncing again, or switch to Code Studio for now.'}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="relative isolate overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 text-white shadow-xl" aria-label={`${game.world} coding game`}>
      <div className="pointer-events-none absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 -z-10 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-7">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-300 text-slate-950"><Gamepad2 className="h-5 w-5" /></span>
          <div><p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">Coding arcade · {mission.track}</p><h3 className="mt-1 text-base font-bold sm:text-lg">{game.world}</h3></div>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-2" aria-label={`${3 - mistakes} lives remaining`}>
          {[0, 1, 2].map((life) => <Heart key={life} className={`h-4 w-4 ${life < 3 - mistakes ? 'fill-rose-400 text-rose-400' : 'text-slate-600'}`} />)}
          <span className="ml-1 text-[11px] font-semibold text-slate-300">{3 - mistakes} lives</span>
        </div>
      </div>

      {won ? (
        <div className="flex min-h-[410px] flex-col items-center justify-center px-5 py-12 text-center sm:px-8">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-orange-300 text-slate-950 shadow-lg shadow-orange-300/20"><Trophy className="h-9 w-9" /></div>
          <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs font-bold text-emerald-300"><CheckCircle2 className="h-4 w-4" /> Level cleared</span>
          <h3 className="mt-3 text-2xl font-black sm:text-3xl">Nice work, coder!</h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-300">You used coding concepts to complete the quest. {completed ? 'Replay it to practise again.' : `Your ${mission.xp} XP reward is saved to your account.`}</p>
          <button onClick={restart} className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 text-sm font-bold text-white transition hover:bg-white/15"><RotateCcw className="h-4 w-4" /> Play again</button>
        </div>
      ) : gameOver ? (
        <div className="flex min-h-[410px] flex-col items-center justify-center px-5 py-12 text-center sm:px-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-400/10 text-rose-300"><Heart className="h-8 w-8" /></div>
          <h3 className="mt-5 text-2xl font-black">Out of lives—but not out of ideas.</h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-300">Take another run at the level. Each round teaches one small coding idea.</p>
          <button onClick={restart} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-300 px-5 text-sm font-bold text-slate-950 transition hover:bg-orange-200"><RotateCcw className="h-4 w-4" /> Retry level</button>
        </div>
      ) : (
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[0.8fr_1.2fr] lg:items-stretch">
          <div className="flex min-h-64 flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/20 via-slate-900 to-slate-900 p-5 sm:p-6">
            <div>
              <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-200">Round {roundIndex + 1} of {rounds.length}</span><span className="text-xs font-semibold text-slate-400">+{mission.xp} XP</span></div>
              <div className="mt-7 flex h-32 items-center justify-center rounded-2xl border border-dashed border-indigo-300/20 bg-indigo-300/5 text-6xl" aria-hidden="true">{mission.track === 'HTML' ? '🧩' : mission.track === 'CSS' ? '🎨' : '🤖'}</div>
              <h4 className="mt-5 text-lg font-bold">{game.world}</h4>
              <p className="mt-1 text-sm leading-6 text-slate-300">Pick the right code block to help your character finish the mission.</p>
            </div>
            <div className="mt-6 flex gap-1.5" aria-label={`Round ${roundIndex + 1} of ${rounds.length}`}>
              {rounds.map((item, index) => <div key={item.prompt} className={`h-1.5 flex-1 rounded-full transition ${index < roundIndex ? 'bg-emerald-400' : index === roundIndex ? 'bg-orange-300' : 'bg-white/10'}`} />)}
            </div>
          </div>

          <div className="flex flex-col justify-center py-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">Choose your code block</p>
            <h4 className="mt-2 text-lg font-bold leading-7 sm:text-xl">{round.prompt}</h4>
            <div className="mt-5 grid gap-3" role="group" aria-label="Answer choices">
              {round.options.map((option, index) => {
                const chosen = selectedIndex === index;
                const good = chosen && isCorrect;
                const bad = chosen && !isCorrect && !isChecking;
                return (
                  <button key={option} type="button" onClick={() => chooseOption(index)} disabled={selectedIndex !== null || isChecking} aria-pressed={chosen} className={`min-h-14 rounded-xl border px-4 py-3 text-left font-mono text-xs leading-5 transition sm:text-sm ${good ? 'border-emerald-400 bg-emerald-400/10 text-emerald-200' : bad ? 'border-rose-400 bg-rose-400/10 text-rose-200' : selectedIndex !== null ? 'border-white/5 bg-white/[0.03] text-slate-500' : 'border-white/10 bg-white/[0.04] text-slate-100 hover:-translate-y-0.5 hover:border-orange-300/60 hover:bg-orange-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300'}`}>
                    <span className="flex items-center gap-3"><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-sans text-xs font-bold ${good ? 'bg-emerald-300 text-slate-950' : bad ? 'bg-rose-300 text-slate-950' : 'bg-white/10 text-slate-300'}`}>{good ? <Check className="h-4 w-4" /> : bad ? <XCircle className="h-4 w-4" /> : String.fromCharCode(65 + index)}</span><code className="break-all">{option}</code></span>
                  </button>
                );
              })}
            </div>

            {isChecking && <p className="mt-4 rounded-xl bg-white/5 px-3 py-3 text-sm text-slate-300" role="status">Checking your move…</p>}
            {selectedIndex !== null && !isChecking && <div className={`mt-4 rounded-xl border p-3 text-sm leading-6 ${isCorrect ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-100' : 'border-rose-400/20 bg-rose-400/10 text-rose-100'}`} aria-live="polite">
              <p className="flex items-center gap-2 font-bold">{isCorrect ? <><CheckCircle2 className="h-4 w-4" /> Correct! Here’s the coding idea:</> : <><XCircle className="h-4 w-4" /> Not quite. {gameOver ? 'The level reset is ready.' : `${3 - mistakes} ${3 - mistakes === 1 ? 'life' : 'lives'} left—try another block.`}</>}</p>
              {isCorrect && <p className="mt-1 text-emerald-100/80">{serverExplanation}</p>}
            </div>}

            {claimError && <p className="mt-3 rounded-xl bg-rose-400/10 px-3 py-2 text-xs leading-5 text-rose-200" role="alert">{claimError}</p>}
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              {selectedIndex !== null && !isCorrect && !isChecking && !gameOver && <button type="button" onClick={() => setSelectedIndex(null)} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-bold text-white transition hover:bg-white/10">Try another block</button>}
              {isCorrect && <button type="button" onClick={continueLevel} disabled={saving || !canSave} className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-300 px-4 text-sm font-extrabold text-slate-950 transition hover:bg-orange-200 disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Saving reward…' : roundIndex === rounds.length - 1 ? `Complete level · ${mission.xp} XP` : 'Continue quest'}<ArrowRight className="h-4 w-4" /></button>}
            </div>
            {!canSave && <p className="mt-3 text-xs text-slate-400">{loading ? 'Connecting to save your progress…' : 'Reconnect to your account to save this level and claim XP.'}</p>}
          </div>
        </div>
      )}
    </section>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  const toneClass = tone === 'emerald' ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-100 text-orange-800';
  return <div className="rounded-2xl border border-white/80 bg-white/85 p-3 shadow-sm sm:p-4"><div className="flex items-center gap-2"><span className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneClass}`}><Icon className="h-4 w-4" /></span><span className="text-[11px] font-semibold text-slate-500">{label}</span></div><p className="mt-2 font-display text-xl font-bold text-slate-950">{value}</p></div>;
}

function CodeEditor({ label, language, value, onChange }) {
  return (
    <label className="block min-w-0">
      <span className="flex items-center justify-between px-4 pt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400"><span>{language || 'javascript'}</span><span className="normal-case tracking-normal">{label}</span></span>
      <textarea
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck="false"
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        maxLength={20000}
        className="block min-h-[180px] w-full resize-y overflow-x-auto bg-slate-950 px-4 py-3 font-mono text-[12px] leading-6 text-slate-100 outline-none placeholder:text-slate-600 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-400 sm:text-[13px]"
      />
    </label>
  );
}
