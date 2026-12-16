'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
const d = v => v ? new Date(v).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
export default function Students() {
  const [q, setQ] = useState(''), [page, setPage] = useState(1), [data, setData] = useState(null), [err, setErr] = useState('');
  useEffect(() => { const t = setTimeout(() => api(`/admin/students?${new URLSearchParams({ q, page })}`).then(setData).catch(e => setErr(e.message)), 250); return () => clearTimeout(t); }, [q, page]);
  return <main className="mx-auto max-w-6xl px-6 py-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">Students</h1>
      <a className="btn-ghost" href={`/api/v1/admin/students.csv?${new URLSearchParams({ q })}`}>Export CSV</a></div>
    <input className="field mt-4 max-w-sm" placeholder="Search name or email" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
    {err && <p role="alert" className="mt-3 text-bad">{err}</p>}
    {!data ? <p className="mt-8 text-slate-600">Loading…</p> : !data.items.length ? <p className="mt-8 text-slate-600">No students found.</p> :
      <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-white"><table className="tnum min-w-full text-sm"><thead className="bg-slate-50 text-left text-slate-600">
        <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Registered</th><th className="p-3 text-right">Exams</th><th className="p-3 text-right">Average</th><th className="p-3">Last exam</th><th className="p-3">Status</th></tr></thead>
        <tbody className="divide-y divide-line">{data.items.map(s => <tr key={s._id}><td className="p-3"><Link className="text-brand" href={`/admin/students/${s._id}`}>{s.fullName || '(no name)'}</Link></td>
          <td className="p-3">{s.email}</td><td className="p-3">{d(s.createdAt)}</td><td className="p-3 text-right">{s.exams}</td>
          <td className="p-3 text-right">{s.averagePercent != null ? `${s.averagePercent}%` : '–'}</td><td className="p-3">{d(s.lastExamAt)}</td>
          <td className="p-3">{s.status === 'active' ? 'Active' : <span className="font-semibold text-bad">Suspended</span>}</td></tr>)}</tbody></table></div>}
    {data?.pages > 1 && <div className="mt-4 flex items-center gap-2"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span className="text-sm">Page {page} of {data.pages} ({data.total} students)</span><button className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div>}
  </main>;
}
