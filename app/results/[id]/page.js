'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import QuestionView from '@/components/exam/QuestionView';
const TONE = { correct: 'border-ok', partial: 'border-warn', incorrect: 'border-bad', unanswered: 'border-bad', pending: 'border-brand' };
const LABEL = { correct: 'Correct', partial: 'Partly correct', incorrect: 'Incorrect', unanswered: 'Not answered', pending: 'Mark against the rubric' };
function correctText(it) {
  const k = it.correctAnswer;
  if (k.correct) return [].concat(k.correct).map(c => it.options.find(o => o.key === c)?.text || c).join(', ');
  if (k.value !== undefined) return `${k.unit ? k.unit + ' ' : ''}${k.value.toLocaleString()}`;
  if (k.lines) return k.lines.map(l => `${l.side} ${l.account} ${l.amount.toLocaleString()}`).join(' / ');
  if (k.pairs) return Object.entries(k.pairs).map(([a, b]) => `${a} → ${b}`).join('; ');
  return null;
}
export default function Results() {
  const { id } = useParams(); const [d, setD] = useState(null), [err, setErr] = useState('');
  const load = () => api(`/attempts/${id}/review`).then(setD).catch(e => setErr(e.message));
  useEffect(() => { load(); }, [id]);
  if (err) return <p role="alert" className="mt-24 text-center text-bad">{err}</p>;
  if (!d) return <p className="mt-24 text-center text-slate-600">Loading results…</p>;
  const r = d.result;
  async function assess(position, points) { await api(`/attempts/${id}/self-assess`, { method: 'POST', body: { position, points } }); load(); }
  async function bookmark(it) { await api(it.bookmarked ? `/me/bookmarks/${it.questionId}` : '/me/bookmarks', it.bookmarked ? { method: 'DELETE' } : { method: 'POST', body: { questionId: it.questionId } }); load(); }
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/history" className="text-sm text-brand">Back to history</Link>
      <h1 className="mt-2 text-2xl font-bold">{r.title}</h1>
      <div className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-2">
        <p className="tnum text-5xl font-bold">{r.percent}%</p>
        <p className="tnum">{r.obtained} / {r.totalMarks} marks</p>
        <p className={`font-semibold ${r.passStatus === 'pass' ? 'text-ok' : r.passStatus === 'fail' ? 'text-bad' : 'text-brand'}`}>
          {r.passStatus === 'pending' ? `${r.pendingMarks} descriptive marks still to assess` : r.passStatus === 'pass' ? 'Pass' : 'Below pass mark'}</p>
      </div>
      <p className="tnum mt-2 text-sm text-slate-600">{r.correct} correct, {r.incorrect} incorrect, {r.unanswered} unanswered. Time taken {Math.round(r.timeTakenSeconds / 60)} min. Pass mark {r.passPercent}% is a simulator setting, not a confirmed ICMA rule.</p>
      <ol className="mt-10 space-y-8">{d.items.map(it => <li key={it.position} className={`rounded-lg border-l-4 bg-white p-5 shadow-sm ${TONE[it.outcome]}`}>
        <div className="flex justify-between gap-4 text-sm"><span className="font-semibold">Q{it.position + 1} · {LABEL[it.outcome]} · {it.awarded ?? '–'} / {it.marks}</span>
          <button className="text-brand" onClick={() => bookmark(it)}>{it.bookmarked ? 'Remove bookmark' : 'Bookmark'}</button></div>
        <div className="mt-3"><QuestionView q={it} value={it.yourAnswer} readOnly /></div>
        {correctText(it) && it.outcome !== 'correct' && <p className="mt-4 text-sm"><b>Correct answer:</b> {correctText(it)}</p>}
        {it.outcome === 'incorrect' && typeof it.yourAnswer === 'string' && it.whyWrong?.[it.yourAnswer] && <p className="mt-2 text-sm"><b>Why your answer was incorrect:</b> {it.whyWrong[it.yourAnswer]}</p>}
        {it.outcome === 'pending' && <Rubric rubric={it.correctAnswer.rubric} onSave={p => assess(it.position, p)} />}
        {it.workingSteps?.length > 0 && <div className="mt-4 text-sm"><b>Step-by-step solution</b><ol className="mt-1 list-decimal space-y-1 pl-5">{it.workingSteps.map((s, i) => <li key={i}>{s}</li>)}</ol></div>}
        <p className="mt-4 text-sm"><b>Model answer:</b> {it.modelAnswer}</p>
        <p className="mt-2 text-sm text-slate-700"><b>Explanation:</b> {it.explanation}</p>
        {it.label && <p className="mt-3 text-xs text-slate-500">{it.label}</p>}
      </li>)}</ol>
    </main>);
}
function Rubric({ rubric, onSave }) {
  const [on, setOn] = useState([]);
  return <div className="mt-4 rounded-md bg-brand-50 p-4 text-sm"><p className="font-semibold">Tick each point your answer covers:</p>
    {rubric.map((p, i) => <label key={i} className="mt-2 flex gap-2"><input type="checkbox" checked={on.includes(i)} onChange={() => setOn(on.includes(i) ? on.filter(x => x !== i) : [...on, i])} />{p.point} ({p.marks})</label>)}
    <button className="btn-primary mt-3" onClick={() => onSave(on)}>Save my marks</button></div>;
}
