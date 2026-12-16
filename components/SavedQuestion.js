'use client';
import { useState } from 'react';
import QuestionView from '@/components/exam/QuestionView';
// Expandable card for a question snapshot (notebook) with answer and model answer.
export default function SavedQuestion({ snap, yourAnswer, meta, actions }) {
  const [open, setOpen] = useState(false);
  const k = snap.answerKey || {};
  const correct = k.correct ? [].concat(k.correct).map(c => snap.options?.find(o => o.key === c)?.text || c).join(', ')
    : k.value !== undefined ? k.value.toLocaleString() : k.lines ? k.lines.map(l => `${l.side} ${l.account} ${l.amount.toLocaleString()}`).join(' / ') : null;
  const q = { ...snap, position: 0, options: snap.options || [], journalLines: k.lines?.length, unit: k.unit, decimals: k.decimals,
    left: k.pairs && Object.keys(k.pairs), right: k.pairs && Object.values(k.pairs) };
  return <li className="rounded-lg border border-line bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><p className="max-w-2xl">{snap.stem}</p><div className="flex gap-2">{actions}</div></div>
    <p className="mt-2 text-xs text-slate-600">{meta}</p>
    <button className="mt-3 text-sm font-semibold text-brand" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide answer' : 'Show answer and model answer'}</button>
    {open && <div className="mt-4 border-t border-line pt-4 text-sm">
      {yourAnswer !== undefined && <div className="mb-4 opacity-80"><QuestionView q={q} value={yourAnswer} readOnly /></div>}
      {correct && <p><b>Correct answer:</b> {correct}</p>}
      {snap.workingSteps?.length > 0 && <ol className="mt-2 list-decimal space-y-1 pl-5">{snap.workingSteps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
      <p className="mt-2"><b>Model answer:</b> {snap.modelAnswer}</p><p className="mt-2 text-slate-700"><b>Explanation:</b> {snap.explanation}</p></div>}
  </li>;
}
