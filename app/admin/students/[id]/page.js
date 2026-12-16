'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
export default function Student() {
  const { id } = useParams(); const [d, setD] = useState(null), [msg, setMsg] = useState(''), [confirm, setConfirm] = useState(false);
  const load = () => api(`/admin/students/${id}`).then(setD).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, [id]);
  async function setStatus(status) { setConfirm(false); try { await api(`/admin/students/${id}/status`, { method: 'PATCH', body: { status } }); setMsg(status === 'suspended' ? 'Account suspended and signed out.' : 'Account reactivated.'); load(); } catch (e) { setMsg(e.message); } }
  if (!d) return <p className="mt-16 text-center text-slate-600">{msg || 'Loading…'}</p>;
  const r = d.results, avg = r.length ? (r.reduce((a, x) => a + x.percent, 0) / r.length).toFixed(1) : null;
  return <main className="mx-auto max-w-5xl px-6 py-8"><Link className="text-sm text-brand" href="/admin/students">Back to students</Link>
    <div className="mt-3 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold">{d.profile?.fullName}</h1>
      <p className="text-sm text-slate-600">{d.user.email}{d.profile?.icmaRegNo ? ` · Reg. ${d.profile.icmaRegNo}` : ''} · joined {new Date(d.user.createdAt).toLocaleDateString('en-PK')}
        {d.user.lastLoginAt ? ` · last login ${new Date(d.user.lastLoginAt).toLocaleString('en-PK')}` : ''}</p></div>
      {d.user.status === 'active' ? (confirm ? <div className="flex gap-2"><button className="btn bg-bad text-white" onClick={() => setStatus('suspended')}>Confirm suspend</button><button className="btn-ghost" onClick={() => setConfirm(false)}>Cancel</button></div>
        : <button className="btn-ghost" onClick={() => setConfirm(true)}>Suspend account</button>) : <button className="btn-primary" onClick={() => setStatus('active')}>Reactivate account</button>}</div>
    {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
    <p className="tnum mt-6">{r.length} exams{avg ? `, average ${avg}%, best ${Math.max(...r.map(x => x.percent))}%` : ''}.</p>
    {r.length > 0 && <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-white"><table className="tnum min-w-full text-sm"><thead className="bg-slate-50 text-left text-slate-600">
      <tr><th className="p-3">Exam</th><th className="p-3">Date</th><th className="p-3 text-right">Marks</th><th className="p-3 text-right">%</th><th className="p-3 text-right">Correct / incorrect / blank</th><th className="p-3">Status</th></tr></thead>
      <tbody className="divide-y divide-line">{r.map(x => <tr key={x._id}><td className="p-3">{x.title}</td><td className="p-3">{new Date(x.submittedAt).toLocaleDateString('en-PK')}</td>
        <td className="p-3 text-right">{x.obtained}/{x.totalMarks}</td><td className="p-3 text-right font-semibold">{x.percent}</td>
        <td className="p-3 text-right">{x.correct} / {x.incorrect} / {x.unanswered}</td><td className="p-3">{x.passStatus}</td></tr>)}</tbody></table></div>}
  </main>;
}
