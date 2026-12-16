'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { startExam } from '@/lib/start';
export default function Bookmarks() {
  const router = useRouter(); const [items, setItems] = useState(null), [chapterId, setCh] = useState(''), [subj, setSubj] = useState(null), [err, setErr] = useState('');
  const load = () => api(`/me/bookmarks${chapterId ? `?chapterId=${chapterId}` : ''}`).then(setItems);
  useEffect(() => { load(); }, [chapterId]);
  useEffect(() => { api('/subjects/O1').then(setSubj); }, []);
  async function remove(id) { await api(`/me/bookmarks/${id}`, { method: 'DELETE' }); load(); }
  async function practise() { setErr(''); try { await startExam(router, { mode: 'revision', source: 'bookmarked', count: 20, durationMinutes: 30, ...(chapterId && { chapterIds: [chapterId] }) }); } catch (e) { setErr(e.message); } }
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Bookmarked questions</h1>
        {items?.length > 0 && <button className="btn-primary" onClick={practise}>Practise bookmarks</button>}</div>
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
      <select className="field mt-4 w-auto text-sm" value={chapterId} onChange={e => setCh(e.target.value)}><option value="">All chapters</option>
        {subj?.chapters.map(c => <option key={c._id} value={c._id}>{c.number}. {c.title}</option>)}</select>
      {!items ? <p className="mt-8 text-slate-600">Loading…</p> : !items.length ? <p className="mt-8 text-slate-600">No bookmarks yet. Use “Bookmark” on any question when reviewing results.</p> :
        <ul className="mt-6 space-y-3">{items.map(b => <li key={b._id} className="flex items-start justify-between gap-4 rounded-lg border border-line bg-white p-4">
          <div><p>{b.question?.stem || 'This question has been removed from the bank.'}</p>
            <p className="mt-1 text-xs text-slate-600">{subj?.chapters.find(c => c._id === b.chapterId)?.title} · {b.question?.section} · {b.question?.difficulty}</p></div>
          <button className="btn-ghost shrink-0" onClick={() => remove(b.questionId)}>Remove</button></li>)}</ul>}
    </main>);
}
