'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
const MODE = { full_mock: 'Full mock', chapter: 'Chapter-wise', topic: 'Topic-wise', custom: 'Custom', revision: 'Revision' };
export default function History() {
  const [rows, setRows] = useState(null), [mode, setMode] = useState(''), [q, setQ] = useState(''), [cmp, setCmp] = useState([]);
  useEffect(() => { const t = setTimeout(() => api(`/me/history?${new URLSearchParams(Object.entries({ mode, q }).filter(([, v]) => v))}`).then(setRows), 250); return () => clearTimeout(t); }, [mode, q]);
  const pick = rows?.filter(r => cmp.includes(r._id)).sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));
  return (
    <main className="mx-auto max-w-6xl px-4 py-8"><h1 className="text-2xl font-bold">Exam history</h1>
      <div className="mt-4 flex flex-wrap gap-3"><input className="field max-w-xs" placeholder="Search by exam name" value={q} onChange={e => setQ(e.target.value)} />
        <select className="field w-auto" value={mode} onChange={e => setMode(e.target.value)}><option value="">All types</option>{Object.entries(MODE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      {pick?.length === 2 && <p className="mt-4 rounded-md bg-brand-50 p-3 text-sm">From {pick[0].title} to {pick[1].title}: score changed by <b className="tnum">{(pick[1].percent - pick[0].percent).toFixed(1)} points</b>
        ({pick[0].percent}% → {pick[1].percent}%).</p>}
      {!rows ? <p className="mt-8 text-slate-600">Loading…</p> : !rows.length ? <p className="mt-8 text-slate-600">No exams match. <Link className="text-brand" href="/practice">Start a practice test</Link>.</p> :
        <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-white"><table className="tnum min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600"><tr><th className="p-3">Compare</th><th className="p-3">Exam</th><th className="p-3">Type</th><th className="p-3">Date</th>
            <th className="p-3 text-right">Marks</th><th className="p-3 text-right">%</th><th className="p-3 text-right">Correct</th><th className="p-3 text-right">Incorrect</th><th className="p-3 text-right">Time</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-line">{rows.map(r => <tr key={r._id}>
            <td className="p-3"><input type="checkbox" aria-label="Compare" checked={cmp.includes(r._id)} onChange={() => setCmp(cmp.includes(r._id) ? cmp.filter(x => x !== r._id) : [...cmp.slice(-1), r._id])} /></td>
            <td className="p-3"><Link className="text-brand" href={`/results/${r.attemptId}`}>{r.title}</Link></td><td className="p-3">{MODE[r.mode]}</td>
            <td className="p-3">{new Date(r.submittedAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
            <td className="p-3 text-right">{r.obtained}/{r.totalMarks}</td><td className="p-3 text-right font-semibold">{r.percent}</td>
            <td className="p-3 text-right">{r.correct}</td><td className="p-3 text-right">{r.incorrect}</td><td className="p-3 text-right">{Math.round(r.timeTakenSeconds / 60)}m</td>
            <td className="p-3">{r.passStatus === 'pending' ? 'Marking pending' : r.passStatus === 'pass' ? 'Pass' : 'Below pass mark'}</td></tr>)}</tbody></table></div>}
      <p className="mt-2 text-xs text-slate-600">Tick two exams to compare them.</p>
    </main>);
}
