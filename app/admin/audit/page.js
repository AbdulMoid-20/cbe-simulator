'use client';
import { Fragment, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Role } from '@/lib/role';
import { actionLabel } from '@/lib/audit';
const cut = o => { const t = JSON.stringify(o, null, 2) || ''; return t.length > 1800 ? t.slice(0, 1800) + '\n… (shortened)' : t; };
export default function Audit() {
  const role = useContext(Role), router = useRouter();
  const [f, setF] = useState({ entity: '', action: '', from: '', to: '', page: 1 }), [d, setD] = useState(null), [open, setOpen] = useState(null), [err, setErr] = useState('');
  useEffect(() => { if (role === 'reviewer') router.replace('/admin/questions'); }, [role]);
  useEffect(() => { if (role !== 'admin') return; const t = setTimeout(() => api(`/admin/audit-logs?${new URLSearchParams(Object.entries(f).filter(([, v]) => v))}`).then(setD).catch(e => setErr(e.message)), 250); return () => clearTimeout(t); }, [f, role]);
  const set = (k, v) => setF({ ...f, [k]: v, page: 1 });
  return <main className="page"><h1 className="page-title">Audit log</h1>
    <p className="mt-1 text-sm text-slate-500">Every admin change and sign-in, newest first. Entries can’t be edited or deleted from the app.</p>
    <div className="mt-6 flex flex-wrap items-end gap-3 text-sm">
      <label className="font-medium">Area<select className="field mt-1 w-auto" value={f.entity} onChange={e => set('entity', e.target.value)}><option value="">All</option>{d?.entities.map(x => <option key={x}>{x}</option>)}</select></label>
      <label className="font-medium">Action contains<input className="field mt-1" placeholder="e.g. published, suspended" value={f.action} onChange={e => set('action', e.target.value)} /></label>
      <label className="font-medium">From<input type="date" className="field mt-1" value={f.from} onChange={e => set('from', e.target.value)} /></label>
      <label className="font-medium">To<input type="date" className="field mt-1" value={f.to} onChange={e => set('to', e.target.value)} /></label></div>
    {err && <p role="alert" className="mt-3 text-bad">{err}</p>}
    {!d ? <p className="mt-8 text-slate-500">Loading…</p> : !d.items.length ? <p className="mt-8 text-slate-500">No entries match these filters.</p> :
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white shadow-card"><table className="min-w-full text-sm"><thead className="bg-ivory/50 text-left"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">What</th><th className="p-3">Area</th><th className="p-3" /></tr></thead>
        <tbody className="divide-y divide-line">{d.items.map(a => <Fragment key={a._id}><tr>
          <td className="tnum whitespace-nowrap p-3">{new Date(a.createdAt).toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
          <td className="p-3">{a.actorId?.email || 'Unknown'} <span className="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand">{a.actorId?.role}</span></td><td className="p-3 font-semibold">{actionLabel(a)}</td><td className="p-3">{a.entity}</td>
          <td className="p-3 text-right">{(a.before || a.after) && <button className="font-medium text-brand" aria-expanded={open === a._id} onClick={() => setOpen(open === a._id ? null : a._id)}>{open === a._id ? 'Hide' : 'Details'}</button>}</td></tr>
          {open === a._id && <tr><td colSpan="5" className="bg-ivory/40 p-4"><div className="grid gap-3 md:grid-cols-2">
            <div><p className="text-xs font-semibold text-slate-500">Before</p><pre className="mt-1 max-h-56 overflow-auto rounded-lg bg-navy p-3 text-xs text-ivory">{cut(a.before) || '—'}</pre></div>
            <div><p className="text-xs font-semibold text-slate-500">After</p><pre className="mt-1 max-h-56 overflow-auto rounded-lg bg-navy p-3 text-xs text-ivory">{cut(a.after) || '—'}</pre></div></div></td></tr>}</Fragment>)}</tbody></table></div>}
    {d?.pages > 1 && <div className="mt-4 flex items-center gap-3"><button className="btn-ghost" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</button>
      <span className="text-sm text-slate-500">Page {f.page} of {d.pages} · {d.total} entries</span><button className="btn-ghost" disabled={f.page >= d.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button></div>}</main>;
}
