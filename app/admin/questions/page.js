'use client';
import { useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useSubject } from '@/lib/subject';
import { FLOW, ACTION, STATUS_STYLE, label } from '@/lib/admin';
import { Role } from '@/lib/role';
const STATUSES = ['draft', 'in_review', 'approved', 'published', 'rejected'];
export default function QuestionBank() {
  const role = useContext(Role), subj = useSubject();
  const [f, setF] = useState({ status: 'in_review', section: '', chapterId: '', page: 1 });
  const [data, setData] = useState(null), [sel, setSel] = useState([]), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const load = () => { if (!subj?.subject) return; const p = new URLSearchParams(Object.entries({ ...f, subjectId: subj.subject._id }).filter(([, v]) => v));
    api(`/admin/questions?${p}`).then(d => { setData(d); setSel([]); }).catch(e => setMsg(e.message)); };
  useEffect(load, [f, subj]);
  const chName = id => subj?.chapters.find(c => c._id === id);
  const bulkTargets = f.status ? FLOW[f.status].filter(t => t !== 'published' || role === 'admin') : [];
  async function bulk(to) {
    setBusy(true); setMsg(''); let ok = 0, fail = [];
    for (const id of sel) { try { await api(`/admin/questions/${id}/transition`, { method: 'POST', body: { to } }); ok++; } catch (e) { fail.push(e.message); } }
    setMsg(`${ACTION[to]}: ${ok} done${fail.length ? `, ${fail.length} failed (${fail[0]})` : ''}.`); setBusy(false); load();
  }
  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">O1 question bank</h1>
        <Link className="btn-primary" href="/admin/questions/new">Add question</Link></div>
      <div role="tablist" className="mt-6 flex flex-wrap gap-2">{['', ...STATUSES].map(s =>
        <button key={s} role="tab" aria-selected={f.status === s} onClick={() => setF({ ...f, status: s, page: 1 })}
          className={`rounded-full border px-3 py-1 text-sm ${f.status === s ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`}>{s ? label(s) : 'All'}</button>)}</div>
      <div className="mt-4 flex flex-wrap gap-3">
        <select className="field w-auto" value={f.section} onChange={e => setF({ ...f, section: e.target.value, page: 1 })}>
          <option value="">All sections</option><option value="MCQ">MCQ</option><option value="DQ">Descriptive</option><option value="NAQ">Numerical (NAQ)</option></select>
        <select className="field w-auto" value={f.chapterId} onChange={e => setF({ ...f, chapterId: e.target.value, page: 1 })}>
          <option value="">All chapters</option>{subj?.chapters.map(c => <option key={c._id} value={c._id}>{c.number}. {c.title}</option>)}</select>
      </div>
      {sel.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md bg-brand-50 p-3 text-sm"><b>{sel.length} selected</b>
        {bulkTargets.map(t => <button key={t} className={t === 'rejected' ? 'btn-ghost' : 'btn-primary'} disabled={busy} onClick={() => bulk(t)}>{ACTION[t]}</button>)}
        {!f.status && <span className="text-slate-600">Pick a status tab to act on several questions at once.</span>}</div>}
      {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
      {!data ? <p className="mt-8 text-slate-600">Loading…</p> : !data.items.length ? <p className="mt-8 text-slate-600">No questions here. Try another status or add one.</p> :
        <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-white"><table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600"><tr><th className="p-3"><input type="checkbox" aria-label="Select all"
            checked={sel.length === data.items.length} onChange={e => setSel(e.target.checked ? data.items.map(q => q._id) : [])} /></th>
            <th className="p-3">Question</th><th className="p-3">Chapter</th><th className="p-3">Type</th><th className="p-3">Level</th><th className="p-3">Status</th></tr></thead>
          <tbody className="divide-y divide-line">{data.items.map(q => <tr key={q._id} className="align-top">
            <td className="p-3"><input type="checkbox" aria-label="Select" checked={sel.includes(q._id)} onChange={() => setSel(sel.includes(q._id) ? sel.filter(x => x !== q._id) : [...sel, q._id])} /></td>
            <td className="max-w-md p-3"><Link className="text-brand hover:underline" href={`/admin/questions/${q._id}`}>{q.stem.slice(0, 110)}{q.stem.length > 110 ? '…' : ''}</Link>
              {q.origin === 'ai_draft' && <span className="ml-2 text-xs text-slate-500">AI draft</span>}</td>
            <td className="p-3">{chName(q.chapterId)?.number}. {chName(q.chapterId)?.title}</td>
            <td className="p-3">{q.section} · {q.type.replace('_', ' ')}</td><td className="p-3">{q.difficulty}</td>
            <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[q.status]}`}>{label(q.status)}</span></td></tr>)}</tbody></table></div>}
      {data?.pages > 1 && <div className="mt-4 flex gap-2"><button className="btn-ghost" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous page</button>
        <span className="self-center text-sm">Page {data.page} of {data.pages} ({data.total} questions)</span>
        <button className="btn-ghost" disabled={f.page >= data.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next page</button></div>}
    </main>);
}
