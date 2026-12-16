'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Cell } from 'recharts';
import { api } from '@/lib/api';
const TONE = { Excellent: '#16A34A', Good: '#542A83', 'Needs Improvement': '#F59E0B', Weak: '#DC2626', 'Not enough data': '#94A3B8' };
export default function Performance() {
  const [p, setP] = useState(null), [f, setF] = useState({ mode: '', from: '', to: '' });
  useEffect(() => { api(`/me/performance?${new URLSearchParams(Object.entries(f).filter(([, v]) => v))}`).then(setP); }, [f]);
  if (!p) return <p className="mt-24 text-center text-slate-600">Loading…</p>;
  const prog = p.progression.map((r, i) => ({ n: i + 1, name: r.title, percent: r.percent, date: new Date(r.submittedAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' }) }));
  const totals = p.progression.reduce((a, r) => ({ c: a.c + r.correct, i: a.i + r.incorrect, t: a.t + r.timeTakenSeconds }), { c: 0, i: 0, t: 0 });
  const topics = [...p.topics].sort((a, b) => a.accuracy - b.accuracy);
  const change = prog.length > 1 ? (prog.at(-1).percent - prog[0].percent).toFixed(1) : null;
  return (
    <main className="mx-auto max-w-6xl px-4 py-8"><h1 className="text-2xl font-bold">My performance</h1>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <select className="field w-auto" value={f.mode} onChange={e => setF({ ...f, mode: e.target.value })}><option value="">All exam types</option>
          <option value="full_mock">Full mocks</option><option value="chapter">Chapter-wise</option><option value="topic">Topic-wise</option><option value="custom">Custom</option><option value="revision">Revision</option></select>
        <label className="flex items-center gap-2">From<input type="date" className="field w-auto" value={f.from} onChange={e => setF({ ...f, from: e.target.value })} /></label>
        <label className="flex items-center gap-2">To<input type="date" className="field w-auto" value={f.to} onChange={e => setF({ ...f, to: e.target.value })} /></label></div>
      {!prog.length ? <p className="mt-10 text-slate-600">No results in this range. <Link className="text-brand" href="/practice">Take a practice test</Link> to start tracking progress.</p> : <>
        <p className="tnum mt-6 text-sm">{prog.length} exams · {totals.c} correct, {totals.i} incorrect · average {Math.max(0, Math.round(totals.t / prog.length / 60))} min per exam
          {change !== null && <> · <b className={change >= 0 ? 'text-ok' : 'text-bad'}>{change >= 0 ? '+' : ''}{change} points</b> from first to latest</>}</p>
        <section className="mt-6 rounded-lg border border-line bg-white p-4"><h2 className="font-bold">Score over time</h2>
          <div className="mt-2 h-64"><ResponsiveContainer><LineChart data={prog}><CartesianGrid stroke="#E2E8F0" /><XAxis dataKey="date" fontSize={12} /><YAxis domain={[0, 100]} unit="%" fontSize={12} />
            <Tooltip formatter={v => `${v}%`} labelFormatter={(_, x) => x?.[0]?.payload.name} /><ReferenceLine y={50} stroke="#94A3B8" strokeDasharray="4 4" />
            <Line dataKey="percent" stroke="#542A83" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div>
          <p className="text-xs text-slate-600">Dashed line: the 50% simulator pass setting (not a confirmed ICMA rule).</p></section></>}
      {p.chapters.length > 0 && <section className="mt-6 rounded-lg border border-line bg-white p-4"><h2 className="font-bold">Accuracy by chapter</h2>
        <div className="mt-2" style={{ height: 40 + p.chapters.length * 32 }}><ResponsiveContainer><BarChart layout="vertical" data={[...p.chapters].sort((a, b) => b.accuracy - a.accuracy)} margin={{ left: 20 }}>
          <XAxis type="number" domain={[0, 100]} unit="%" fontSize={12} /><YAxis type="category" dataKey="chapter" width={220} fontSize={12} /><Tooltip formatter={v => `${v}%`} />
          <Bar dataKey="accuracy">{p.chapters.map(c => <Cell key={c.chapterId} fill={c.attempted >= p.minSample ? '#542A83' : '#CBD5E1'} />)}</Bar></BarChart></ResponsiveContainer></div>
        <p className="text-xs text-slate-600">Grey bars have fewer than {p.minSample} questions answered, so treat them as early signals.</p></section>}
      {topics.length > 0 && <section className="mt-6"><h2 className="font-bold">Accuracy by topic</h2>
        <div className="mt-2 overflow-x-auto rounded-lg border border-line bg-white"><table className="tnum min-w-full text-sm"><thead className="bg-slate-50 text-left text-slate-600">
          <tr><th className="p-3">Topic</th><th className="p-3">Chapter</th><th className="p-3 text-right">Answered</th><th className="p-3 text-right">Accuracy</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-line">{topics.map(t => <tr key={t.topicId}><td className="p-3">{t.topic}</td><td className="p-3">{t.chapter}</td>
            <td className="p-3 text-right">{t.attempted}</td><td className="p-3 text-right">{t.accuracy}%</td>
            <td className="p-3"><span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: TONE[t.status] }} />{t.status}</span></td></tr>)}</tbody></table></div>
        <p className="mt-2 text-xs text-slate-600">Excellent 85%+, Good 70–84%, Needs Improvement 50–69%, Weak below 50%. These are study bands, not ICMA grades.</p></section>}
    </main>);
}
