'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { startExam } from '@/lib/start';
import SavedQuestion from '@/components/SavedQuestion';
const STATUS = { open: 'Still to revise', understood: 'Understood', resolved: 'Answered correctly since' };
function Notebook() {
  const router = useRouter(), qs = useSearchParams();
  const [items, setItems] = useState(null), [subj, setSubj] = useState(null), [err, setErr] = useState('');
  const [f, setF] = useState({ status: 'open', chapterId: '', topicId: qs.get('topicId') || '', q: '', repeated: '' });
  const load = () => api(`/me/notebook?${new URLSearchParams(Object.entries(f).filter(([, v]) => v))}`).then(setItems);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [f]);
  useEffect(() => { api('/subjects/O1').then(setSubj); }, []);
  async function mark(id, status) { await api(`/me/notebook/${id}`, { method: 'PATCH', body: { status } }); load(); }
  async function retry() { setErr(''); try { await startExam(router, { mode: 'revision', source: 'incorrect', count: 20, durationMinutes: 30, ...(f.topicId && { topicIds: [f.topicId] }), ...(f.chapterId && { chapterIds: [f.chapterId] }) }); } catch (e) { setErr(e.message); } }
  const chName = id => subj?.chapters.find(c => c._id === id)?.title;
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Mistakes notebook</h1>
        <button className="btn-primary" onClick={retry}>Retry incorrect questions</button></div>
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <input className="field max-w-xs" placeholder="Search questions" value={f.q} onChange={e => setF({ ...f, q: e.target.value })} />
        <select className="field w-auto" value={f.status} onChange={e => setF({ ...f, status: e.target.value })}><option value="">All</option>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select className="field w-auto" value={f.chapterId} onChange={e => setF({ ...f, chapterId: e.target.value, topicId: '' })}><option value="">All chapters</option>
          {subj?.chapters.map(c => <option key={c._id} value={c._id}>{c.number}. {c.title}</option>)}</select>
        <label className="flex items-center gap-2"><input type="checkbox" checked={!!f.repeated} onChange={e => setF({ ...f, repeated: e.target.checked ? '1' : '' })} />Wrong more than once</label>
        {f.topicId && <button className="text-brand" onClick={() => setF({ ...f, topicId: '' })}>Clear topic filter</button>}</div>
      {!items ? <p className="mt-8 text-slate-600">Loading…</p> : !items.length ? <p className="mt-8 text-slate-600">Nothing here. Questions you answer incorrectly are added automatically after each exam.</p> :
        <ul className="mt-6 space-y-4">{items.map(n => <SavedQuestion key={n._id} snap={n.snapshot} yourAnswer={n.history.at(-1)?.response}
          meta={`${chName(n.chapterId) || ''} · wrong ${n.wrongCount} time(s) · last attempt ${new Date(n.history.at(-1).at).toLocaleDateString('en-PK')} · ${STATUS[n.status]}`}
          actions={n.status === 'open' ? <button className="btn-ghost" onClick={() => mark(n._id, 'understood')}>Mark understood</button>
            : n.status === 'understood' ? <button className="btn-ghost" onClick={() => mark(n._id, 'open')}>Revise again</button> : null} />)}</ul>}
    </main>);
}
export default function Page() { return <Suspense><Notebook /></Suspense>; }
