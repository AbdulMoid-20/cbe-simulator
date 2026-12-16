'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useExam, isAnswered } from '@/lib/examStore';
import QuestionView from '@/components/exam/QuestionView';

const fmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [s / 3600, (s % 3600) / 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':'); };
const navState = r => r?.flagged ? (isAnswered(r.value) ? 'answered+flag' : 'flag') : isAnswered(r?.value) ? 'answered' : r?.visited ? 'visited' : 'new';
const NAV = { new: 'bg-white border-line', visited: 'bg-red-50 border-bad text-bad', answered: 'bg-ok text-white border-ok',
  flag: 'bg-accent-50 border-accent text-amber-800', 'answered+flag': 'bg-ok text-white border-accent ring-2 ring-accent' };

export default function ExamPage() {
  const { id } = useParams(), router = useRouter();
  const { exam, pos, responses, offset, load, go, answer, flag, takeDirty, restoreDirty } = useExam();
  const [started, setStarted] = useState(false), [now, setNow] = useState(Date.now()), [saveState, setSaveState] = useState('Saved');
  const [warn, setWarn] = useState(''), [confirm, setConfirm] = useState(false), [fatal, setFatal] = useState(''), [busy, setBusy] = useState(false);
  const seq = useRef(0), session = useRef(null), submitted = useRef(false), warned = useRef({});

  useEffect(() => { (async () => {
    try {
      const e = await api(`/attempts/${id}`);
      if (e.status !== 'in_progress') return router.replace(`/results/${id}`);
      session.current = sessionStorage.getItem(`cbe-session-${id}`);
      if (!session.current) { session.current = (await api(`/attempts/${id}/claim`, { method: 'POST' })).sessionId; sessionStorage.setItem(`cbe-session-${id}`, session.current); }
      seq.current = Number(sessionStorage.getItem(`cbe-seq-${id}`) || 0);
      load(e); setStarted(Object.keys(e.responses).length > 0); // resumed exams skip the instructions
    } catch (x) { setFatal(x.message); }
  })(); }, [id]);

  const save = useCallback(async ({ keepalive } = {}) => {
    const s = useExam.getState(); const dirty = s.takeDirty(); if (!s.exam) return;
    seq.current += 1; sessionStorage.setItem(`cbe-seq-${id}`, seq.current);
    setSaveState('Saving…');
    try {
      await api(`/attempts/${id}/responses`, { method: 'PATCH', keepalive, body: { sessionId: session.current, saveSeq: seq.current, currentPosition: s.pos,
        responses: dirty.map(p => ({ position: p, value: s.responses[p]?.value ?? null, flagged: !!s.responses[p]?.flagged })) } });
      setSaveState('Saved');
    } catch (x) {
      restoreDirty(dirty);
      if (x.status === 409) setFatal(x.message); else setSaveState('Offline – answers kept, retrying');
    }
  }, [id]);

  const submit = useCallback(async () => {
    if (submitted.current) return; submitted.current = true; setBusy(true);
    try { await save(); } catch {}
    try { await api(`/attempts/${id}/submit`, { method: 'POST' }); router.replace(`/results/${id}`); }
    catch (x) { submitted.current = false; setBusy(false); setFatal(x.message); }
  }, [id, save]);

  useEffect(() => { // clock, warnings, auto-submit
    if (!exam) return; const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t);
  }, [exam]);
  const left = exam ? new Date(exam.deadlineAt).getTime() - (now + offset) : 0;
  const span = exam ? new Date(exam.deadlineAt) - new Date(exam.startedAt) : 0; // warnings only make sense when the exam is longer than the threshold
  useEffect(() => {
    if (!exam || !started) return;
    for (const m of [15, 5]) if (m * 60e3 < span && left <= m * 60e3 && left > 0 && !warned.current[m]) { warned.current[m] = 1; setWarn(`${m} minutes remaining.`); }
    if (left <= 0) submit();
  }, [left, started]);

  useEffect(() => { // autosave: 1.5s after a change, every 30s, and when the tab is hidden
    const d = setTimeout(() => useExam.getState().dirty.size && save(), 1500);
    return () => clearTimeout(d);
  }, [responses]);
  useEffect(() => {
    const i = setInterval(() => useExam.getState().dirty.size && save(), 30e3);
    const v = () => document.visibilityState === 'hidden' && useExam.getState().dirty.size && save({ keepalive: true });
    document.addEventListener('visibilitychange', v); window.addEventListener('online', () => save());
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', v); };
  }, [save]);

  if (fatal) return <main className="mx-auto mt-24 max-w-md px-4"><p role="alert" className="font-semibold text-bad">{fatal}</p>
    <div className="mt-4 flex gap-3">{fatal.includes('another device') && <button className="btn-primary" onClick={async () => {
      const r = await api(`/attempts/${id}/claim`, { method: 'POST' }); sessionStorage.setItem(`cbe-session-${id}`, r.sessionId); location.reload(); }}>Continue on this device</button>}
      <button className="btn-ghost" onClick={() => router.push('/dashboard')}>Back to dashboard</button></div></main>;
  if (!exam) return <p className="mt-24 text-center text-slate-600">Loading examination…</p>;

  const total = exam.items.reduce((s, q) => s + q.marks, 0);
  if (!started) return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-2xl font-bold">{exam.title}</h1>
      <dl className="mt-6 grid grid-cols-3 gap-4 rounded-lg border border-line bg-white p-4 text-center">
        <div><dt className="text-sm text-slate-600">Time left</dt><dd className="tnum text-xl font-bold">{fmt(left)}</dd></div>
        <div><dt className="text-sm text-slate-600">Questions</dt><dd className="text-xl font-bold">{exam.items.length}</dd></div>
        <div><dt className="text-sm text-slate-600">Marks</dt><dd className="text-xl font-bold">{total}</dd></div></dl>
      <ul className="mt-6 list-disc space-y-2 pl-5 text-sm leading-relaxed">
        <li>The timer started when this exam was created and keeps running if you close the page.</li>
        <li>Answers save automatically. You can refresh or reconnect without losing them.</li>
        <li>Use the question panel to move between questions and mark any for review.</li>
        <li>The exam submits itself when time runs out. Descriptive answers are marked after submission against a rubric.</li>
        <li>These are simulator practice questions, not ICMA past-paper questions.</li></ul>
      <button className="btn-primary mt-8" onClick={() => setStarted(true)}>I’m ready – start exam</button>
    </main>);

  const q = exam.items[pos], r = responses[pos];
  const counts = exam.items.reduce((c, it) => { const s = navState(responses[it.position]); c.answered += s.startsWith('answered'); c.flagged += s.includes('flag'); return c; }, { answered: 0, flagged: 0 });
  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between gap-4 bg-navy px-4 py-2 text-white">
        <div><p className="font-bold">ICMA CBE Simulator</p><p className="text-xs text-slate-300">{exam.title}</p></div>
        <p className="text-xs text-slate-300" aria-live="polite">{saveState}</p>
        <p className={`tnum rounded px-3 py-1 text-xl font-bold ${5 * 60e3 < span && left < 5 * 60e3 ? 'bg-bad' : 15 * 60e3 < span && left < 15 * 60e3 ? 'bg-warn text-navy' : 'bg-white/10'}`} aria-label="Time remaining">{fmt(left)}</p>
      </header>
      {warn && <div role="alert" className="flex justify-between bg-amber-100 px-4 py-2 text-sm font-semibold">{warn}<button onClick={() => setWarn('')}>Dismiss</button></div>}
      <div className="flex min-h-0 flex-1">
        <nav aria-label="Questions" className="w-56 shrink-0 overflow-y-auto border-r border-line bg-white p-3">
          <div className="grid grid-cols-5 gap-1.5">{exam.items.map(it => <button key={it.position} onClick={() => go(it.position)}
            aria-current={it.position === pos} className={`tnum h-9 rounded border text-sm font-semibold ${NAV[navState(responses[it.position])]} ${it.position === pos ? 'outline outline-2 outline-offset-1 outline-brand' : ''}`}>{it.position + 1}</button>)}</div>
          <ul className="mt-4 space-y-1 text-xs text-slate-600">{[['new', 'Not visited'], ['visited', 'Not answered'], ['answered', 'Answered'], ['flag', 'Marked for review'], ['answered+flag', 'Answered and marked']].map(([k, l]) =>
            <li key={k} className="flex items-center gap-2"><span className={`inline-block h-3 w-3 rounded-sm border ${NAV[k]}`} />{l}</li>)}</ul>
        </nav>
        <main className="flex-1 overflow-y-auto p-6 md:p-10">
          <p className="text-sm text-slate-600">Question {pos + 1} of {exam.items.length} · {q.section} · {q.marks} marks</p>
          <div className="mt-3 max-w-3xl"><QuestionView key={pos} q={q} value={r?.value} onChange={v => answer(pos, v)} /></div>
        </main>
      </div>
      <footer className="flex flex-wrap items-center gap-2 border-t border-line bg-white px-4 py-3">
        <button className="btn-ghost" disabled={pos === 0} onClick={() => go(pos - 1)}>Previous</button>
        <button className="btn-ghost" onClick={() => flag(pos)}>{r?.flagged ? 'Unmark review' : 'Mark for review'}</button>
        <button className="btn-ghost" onClick={() => answer(pos, null)}>Clear response</button>
        <button className="btn-primary" disabled={pos === exam.items.length - 1} onClick={() => go(pos + 1)}>Next</button>
        <button className="btn ml-auto bg-navy text-white" onClick={() => setConfirm(true)}>Submit exam</button>
      </footer>
      {confirm && <div role="dialog" aria-modal="true" className="fixed inset-0 flex items-center justify-center bg-navy/60 p-4">
        <div className="w-full max-w-sm rounded-lg bg-white p-6">
          <h2 className="text-lg font-bold">Submit your exam?</h2>
          <dl className="tnum mt-4 space-y-1 text-sm">{[['Total questions', exam.items.length], ['Answered', counts.answered],
            ['Unanswered', exam.items.length - counts.answered], ['Marked for review', counts.flagged], ['Time remaining', fmt(left)]].map(([k, v]) =>
            <div key={k} className="flex justify-between"><dt>{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          <p className="mt-4 text-sm text-slate-600">You can’t change answers after submitting.</p>
          <div className="mt-6 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setConfirm(false)}>Keep working</button>
            <button className="btn-primary" disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit exam'}</button></div>
        </div></div>}
    </div>);
}
