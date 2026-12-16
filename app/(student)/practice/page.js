'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { startExam } from '@/lib/start';
const MODES = [['chapter', 'Chapter-wise', 'Questions from the chapters you pick.'], ['topic', 'Topic-wise', 'One topic, for focused drilling.'],
  ['custom', 'Mixed / custom', 'Any mix of chapters, sections and difficulty.'], ['revision', 'Revision', 'Questions you got wrong or bookmarked.']];
function Practice() {
  const router = useRouter(), qs = useSearchParams();
  const [subj, setSubj] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ mode: qs.get('mode') || 'chapter', chapterIds: qs.get('chapterId') ? [qs.get('chapterId')] : [], topicId: qs.get('topicId') || '', difficulty: '', sections: [], source: 'incorrect', count: 10, durationMinutes: 15 });
  useEffect(() => { api('/subjects/O1').then(setSubj).catch(e => setErr(e.message)); }, []);
  const toggle = (k, v) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v] });
  async function go(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const body = { mode: f.mode, count: +f.count, durationMinutes: +f.durationMinutes, ...(f.difficulty && { difficulty: f.difficulty }), ...(f.sections.length && { sections: f.sections }) };
    if (['chapter', 'custom'].includes(f.mode) && f.chapterIds.length) body.chapterIds = f.chapterIds;
    if (f.mode === 'topic') body.topicIds = [f.topicId];
    if (f.mode === 'revision') body.source = f.source;
    try { await startExam(router, body); } catch (x) { setErr(x.details ? Object.values(x.details)[0][0] : x.message); setBusy(false); }
  }
  if (!subj) return <p className="mt-24 text-center text-slate-600">{err || 'Loading…'}</p>;
  return (
    <main className="mx-auto max-w-3xl px-4 py-8"><h1 className="text-2xl font-bold">Build a practice test</h1>
      <form onSubmit={go} className="mt-6 space-y-6">
        <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 font-semibold">Type of test</legend>
          {MODES.map(([k, t, d]) => <label key={k} className={`cursor-pointer rounded-md border p-3 ${f.mode === k ? 'border-brand bg-brand-50' : 'border-line bg-white'}`}>
            <input type="radio" className="sr-only" checked={f.mode === k} onChange={() => setF({ ...f, mode: k })} /><b>{t}</b><span className="block text-sm text-slate-600">{d}</span></label>)}</fieldset>
        {['chapter', 'custom'].includes(f.mode) && <fieldset><legend className="font-semibold">Chapters {f.mode === 'custom' && <span className="font-normal text-slate-600">(leave empty for all)</span>}</legend>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">{subj.chapters.map(c => <label key={c._id} className="flex gap-2 text-sm">
            <input type="checkbox" checked={f.chapterIds.includes(c._id)} onChange={() => toggle('chapterIds', c._id)} />{c.number}. {c.title}</label>)}</div></fieldset>}
        {f.mode === 'topic' && <label className="block font-semibold">Topic<select className="field mt-1" required value={f.topicId} onChange={e => setF({ ...f, topicId: e.target.value })}>
          <option value="">Select a topic…</option>{subj.chapters.map(c => <optgroup key={c._id} label={`${c.number}. ${c.title}`}>
            {c.topics.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}</optgroup>)}</select></label>}
        {f.mode === 'revision' && <fieldset className="flex gap-4"><legend className="mb-1 font-semibold">Questions from</legend>
          {[['incorrect', 'My incorrect answers'], ['bookmarked', 'My bookmarks']].map(([k, l]) => <label key={k} className="flex gap-2 text-sm">
            <input type="radio" checked={f.source === k} onChange={() => setF({ ...f, source: k })} />{l}</label>)}</fieldset>}
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-semibold">Difficulty<select className="field mt-1" value={f.difficulty} onChange={e => setF({ ...f, difficulty: e.target.value })}>
            <option value="">Any</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="difficult">Difficult</option><option value="exam">Exam standard</option></select></label>
          <label className="text-sm font-semibold">Questions<input className="field mt-1" type="number" min="1" max="60" value={f.count} onChange={e => setF({ ...f, count: e.target.value })} /></label>
          <label className="text-sm font-semibold">Minutes<input className="field mt-1" type="number" min="1" max="180" value={f.durationMinutes} onChange={e => setF({ ...f, durationMinutes: e.target.value })} /></label></div>
        <fieldset className="flex flex-wrap gap-4"><legend className="mb-1 text-sm font-semibold">Question formats (leave empty for all)</legend>
          {[['MCQ', 'Multiple choice'], ['NAQ', 'Numerical'], ['DQ', 'Descriptive']].map(([k, l]) => <label key={k} className="flex gap-2 text-sm">
            <input type="checkbox" checked={f.sections.includes(k)} onChange={() => toggle('sections', k)} />{l}</label>)}</fieldset>
        {err && <p role="alert" className="text-sm text-bad">{err}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Preparing…' : 'Start test'}</button>
      </form></main>);
}
export default function Page() { return <Suspense><Practice /></Suspense>; }
