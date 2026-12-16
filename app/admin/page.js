'use client';
import { useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Users, UserCheck, FileCheck2, Gauge, Percent, ClipboardCheck, ChevronRight, AlertTriangle, Trophy, Flame } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { api } from '@/lib/api';
import { Role } from '@/lib/role';
import { actionLabel, ago } from '@/lib/audit';

const Card = ({ className = '', children }) => <section className={`rounded-2xl border border-line bg-white p-6 shadow-card ${className}`}>{children}</section>;
const Title = ({ children, aside }) => <div className="flex items-center justify-between"><h2 className="font-display text-lg font-bold">{children}</h2>{aside}</div>;
const Empty = ({ children }) => <p className="mt-4 rounded-lg bg-ivory/50 p-4 text-sm text-slate-500">{children}</p>;

function People({ title, icon: Icon, rows, empty, extra }) {
  return <Card><Title aside={<Icon className="h-5 w-5 text-accent-600" aria-hidden="true" />}>{title}</Title>
    {rows.length ? <ul className="mt-3 divide-y divide-line text-sm">{rows.map(r => <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
      <Link href={`/admin/students/${r.id}`} className="truncate font-medium text-brand hover:underline">{r.name}</Link><span className="tnum shrink-0 text-slate-500">{extra(r)}</span></li>)}</ul> : <Empty>{empty}</Empty>}</Card>;
}

export default function Overview() {
  const role = useContext(Role), router = useRouter(), [d, setD] = useState(null), [err, setErr] = useState('');
  useEffect(() => { if (role === 'reviewer') return router.replace('/admin/questions'); api('/admin/overview').then(setD).catch(e => setErr(e.message)); }, [role]);
  if (!d) return <p className="mt-24 text-center text-slate-500">{err || 'Loading overview…'}</p>;
  const { students: s, exams: e, questions: q } = d;
  const STATS = [[Users, 'Students', s.total, `${s.new7} new this week`], [UserCheck, 'Active this week', s.active7, `${s.suspended} suspended`],
    [FileCheck2, 'Exams taken', e.total, `${e.pending} awaiting DQ marking`], [Gauge, 'Average score', e.avg != null ? `${e.avg}%` : '–', 'across all exams'],
    [Percent, 'Pass rate', e.passRate != null ? `${e.passRate}%` : '–', 'at the simulator pass mark'], [ClipboardCheck, 'Awaiting review', q.pendingReview, 'questions in review']];
  const ready = q.readiness.length > 0 && q.readiness.every(r => r.have >= r.need);
  return (
    <main className="page space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="page-title">Overview</h1><p className="mt-1 text-sm text-slate-500">Platform activity and student performance, from live records.</p></div>
        <div className="flex flex-wrap gap-2">{q.pendingReview > 0 && <Link href="/admin/questions" className="btn-primary">Review {q.pendingReview} question{q.pendingReview === 1 ? '' : 's'}</Link>}
          <Link href="/admin/students" className="btn-ghost">Students</Link></div></div>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">{STATS.map(([Icon, k, v, sub]) => <div key={k} className="rounded-2xl border border-line bg-white p-4 shadow-card">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand"><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <dd className="tnum mt-3 font-display text-3xl font-bold">{v}</dd><dt className="text-sm font-semibold">{k}</dt><p className="text-xs text-slate-500">{sub}</p></div>)}</dl>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2"><Title aside={<span className="text-xs text-slate-500">last 30 days</span>}>Exams per day</Title>
          <div className="mt-4 h-60"><ResponsiveContainer><BarChart data={d.perDay}><CartesianGrid stroke="#EAE5DA" vertical={false} /><XAxis dataKey="date" fontSize={11} tickFormatter={x => x.slice(5)} interval={4} />
            <YAxis allowDecimals={false} fontSize={12} width={28} /><Tooltip cursor={{ fill: '#F4EFFA' }} /><Bar dataKey="exams" name="Exams" fill="#542A83" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
        <Card><Title>Score distribution</Title>
          <div className="mt-4 h-60"><ResponsiveContainer><BarChart data={d.distribution}><CartesianGrid stroke="#EAE5DA" vertical={false} /><XAxis dataKey="label" fontSize={10} /><YAxis allowDecimals={false} fontSize={12} width={28} />
            <Tooltip cursor={{ fill: '#FAF4E6' }} /><Bar dataKey="students" name="Exams" fill="#D6AD60" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <People title="Top performers" icon={Trophy} rows={d.topPerformers} empty="Appears once students have 2 or more exams." extra={r => `${r.avg}% · ${r.exams} exams`} />
        <People title="Needs attention" icon={AlertTriangle} rows={d.needsAttention} empty="Nobody is flagged right now." extra={r => r.reason} />
        <People title="Most active" icon={Flame} rows={d.mostActive} empty="No exam activity yet." extra={r => `${r.exams} exams`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2"><Title>Weakest topics across all students</Title>
          {d.weakTopics.length ? <div className="mt-3 overflow-x-auto"><table className="tnum min-w-full text-sm"><thead className="text-left"><tr><th className="py-2 pr-3">Topic</th><th className="pr-3">Chapter</th><th className="pr-3 text-right">Accuracy</th><th className="text-right">Students</th></tr></thead>
            <tbody className="divide-y divide-line">{d.weakTopics.map(t => <tr key={t.topic}><td className="py-2.5 pr-3 font-medium">{t.topic}</td><td className="pr-3 text-slate-500">{t.chapter}</td>
              <td className="pr-3 text-right"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.accuracy < 50 ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{t.accuracy}%</span></td><td className="text-right">{t.students}</td></tr>)}</tbody></table></div>
            : <Empty>Shown once topics have 5 or more answered questions across students. Use it to decide where to add teaching material and questions.</Empty>}</Card>
        <Card><Title>Question bank health</Title>
          <p className={`mt-3 rounded-lg px-3 py-2 text-sm ${ready ? 'bg-green-50 text-green-700' : 'bg-accent-50 text-navy'}`}>{ready ? 'Enough published questions for a full mock.' : 'Not enough published questions for a full mock yet.'}</p>
          <ul className="mt-4 space-y-3 text-sm">{q.readiness.map(r => <li key={r.section}><div className="flex justify-between"><span>{r.section} published</span><span className="tnum text-slate-500">{r.have} of {r.need} needed</span></div>
            <div className="mt-1 h-2 rounded-full bg-ivory"><div className={`h-2 rounded-full ${r.have >= r.need ? 'bg-ok' : 'bg-accent'}`} style={{ width: `${Math.min(100, 100 * r.have / (r.need || 1))}%` }} /></div></li>)}</ul>
          <p className="tnum mt-4 text-xs text-slate-500">{['draft', 'in_review', 'approved', 'published', 'rejected'].map(k => `${k.replace('_', ' ')} ${q.byStatus[k]?.total || 0}`).join(' · ')}</p></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><Title>Recent exam activity</Title>{d.recent.length ? <ul className="mt-3 divide-y divide-line text-sm">{d.recent.map(r => <li key={r._id} className="flex justify-between gap-3 py-2.5">
          <span className="truncate"><b className="font-semibold">{r.name}</b> <span className="text-slate-500">· {r.title}</span></span><span className="tnum shrink-0 text-slate-500">{r.percent}% · {ago(r.submittedAt)}</span></li>)}</ul> : <Empty>No exams have been taken yet.</Empty>}</Card>
        <Card><Title aside={<Link href="/admin/audit" className="flex items-center text-sm font-medium text-brand">Audit log <ChevronRight className="h-4 w-4" aria-hidden="true" /></Link>}>Recent admin activity</Title>
          {d.recentAudit.length ? <ul className="mt-3 divide-y divide-line text-sm">{d.recentAudit.map(a => <li key={a._id} className="flex justify-between gap-3 py-2.5"><span className="truncate"><b className="font-semibold">{actionLabel(a)}</b> <span className="text-slate-500">· {a.actorId?.email}</span></span><span className="shrink-0 text-slate-500">{ago(a.createdAt)}</span></li>)}</ul> : <Empty>Nothing recorded yet.</Empty>}</Card>
      </div>
    </main>);
}
