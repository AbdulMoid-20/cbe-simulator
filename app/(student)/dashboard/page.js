'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileCheck2, ListChecks, Crosshair, Clock, PlayCircle, PencilLine, RotateCcw, ChevronRight, Flame, Eye, Target } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from 'recharts';
import { api } from '@/lib/api';
import { startExam } from '@/lib/start';
import { weekDays, greeting } from '@/lib/week';
import { LogoMark } from '@/components/Logo';

const hm = s => (s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m` : `${Math.floor(s / 60)}m`);
const dur = s => (s < 60 ? 'under 1 min' : `${Math.round(s / 60)} min`);
const fmtDay = d => d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
const tone = p => p >= 70 ? 'bg-green-50 text-green-700' : p >= 50 ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-bad';
const band = (acc, n, min) => n === 0 ? ['bg-ivory text-slate-500', 'Not started'] : acc < 50 ? ['bg-red-100 text-red-800', 'Weak'] : acc < 70 ? ['bg-amber-100 text-amber-800', 'Needs work']
  : acc < 85 ? ['bg-brand-100 text-brand', 'Good'] : ['bg-accent text-navy', 'Excellent'];
const Card = ({ className = '', children, ...p }) => <section className={`rounded-2xl border border-line bg-white p-6 shadow-card ${className}`} {...p}>{children}</section>;

function Ring({ value }) { // readiness gauge
  const r = 52, c = 2 * Math.PI * r;
  return <svg viewBox="0 0 128 128" className="h-36 w-36" role="img" aria-label={value == null ? 'No readiness score yet' : `Readiness ${value}%`}>
    <circle cx="64" cy="64" r={r} fill="none" stroke="#EAE5DA" strokeWidth="12" />
    {value != null && <circle cx="64" cy="64" r={r} fill="none" stroke="#542A83" strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} transform="rotate(-90 64 64)" />}
    <text x="64" y="70" textAnchor="middle" className="fill-navy font-display text-[28px] font-bold">{value == null ? '–' : `${value}%`}</text></svg>;
}

export default function Dashboard() {
  const router = useRouter();
  const [d, setD] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState('');
  useEffect(() => { Promise.all([api('/auth/me'), api('/me/dashboard'), api('/attempts/active'), api('/subjects/O1'), api('/me/performance'), api('/me/history'), api('/me/weak-areas')])
    .then(([me, stats, active, subj, perf, history, weak]) => setD({ me, stats, active, subj, perf, history, weak })).catch(e => setErr(e.message)); }, []);
  async function start(key, body) { setErr(''); setBusy(key); try { await startExam(router, body); } catch (e) { setErr(e.message); setBusy(''); } }
  if (!d) return <div className="page"><div className="h-10 w-72 animate-pulse rounded-lg bg-ivory" /><div className="mt-8 h-56 animate-pulse rounded-2xl bg-ivory" />{err && <p role="alert" className="mt-6 text-bad">{err}</p>}</div>;

  const { me, stats: s, active, subj, perf, history, weak } = d;
  const first = (me.profile?.fullName || '').split(' ')[0], w = weak.weak[0], a0 = active[0];
  const prog = perf.progression, last3 = prog.slice(-3);
  const readiness = last3.length ? Math.round(last3.reduce((a, r) => a + r.percent, 0) / last3.length) : null;
  const passMark = 50;
  const days = new Set(history.map(r => new Date(r.submittedAt).toDateString()));
  let streak = 0; const cur = new Date(); if (!days.has(cur.toDateString())) cur.setDate(cur.getDate() - 1);
  while (days.has(cur.toDateString())) { streak++; cur.setDate(cur.getDate() - 1); }
  const week = weekDays(history), chap = new Map(perf.chapters.map(c => [String(c.chapterId), c]));
  const trend = prog.slice(-12).map(r => ({ name: r.title, percent: r.percent, date: fmtDay(new Date(r.submittedAt)) }));
  const practised = perf.chapters.length, total = subj.chapters.length;
  const TILES = [['full', PlayCircle, 'Full mock', { mode: 'full_mock' }], ['quick', PencilLine, 'Quick practice', { mode: 'custom', count: 10, durationMinutes: 15 }],
    ['retry', RotateCcw, 'Retry mistakes', { mode: 'revision', source: 'incorrect', count: 10, durationMinutes: 15 }]];
  const hero = a0 ? { h: 'Pick up where you left off', p: new Date(a0.deadlineAt) - Date.now() > 60000 ? `${a0.title} is still running, with about ${Math.round((new Date(a0.deadlineAt) - Date.now()) / 60000)} minutes left on your timer.` : `The timer on ${a0.title} has run out. Open it to submit and see your result.` }
    : w ? { h: `Strengthen ${w.topic}`, p: `You’re at ${w.accuracy}% across ${w.attempted} questions here. A focused 10-question test takes about 15 minutes.` }
    : s.examsAttempted ? { h: 'Ready for a full mock?', p: 'Sit all 35 questions under the 150-minute clock to see where you really stand.' }
    : { h: 'Take your first practice test', p: 'Ten questions, fifteen minutes. We’ll start tracking your strengths and gaps straight away.' };
  const primary = a0 ? <Link className="btn-primary" href={`/exam/${a0._id}`}><PlayCircle className="h-4 w-4" />Resume exam</Link>
    : w ? <button className="btn-primary" disabled={!!busy} onClick={() => start('weak', { mode: 'topic', topicIds: [w.topicId], count: 10, durationMinutes: 15 })}><Target className="h-4 w-4" />{busy === 'weak' ? 'Preparing…' : 'Take topic test'}</button>
    : s.examsAttempted ? <button className="btn-primary" disabled={!!busy} onClick={() => start('full', TILES[0][3])}><PlayCircle className="h-4 w-4" />{busy === 'full' ? 'Preparing…' : 'Start full mock'}</button>
    : <button className="btn-primary" disabled={!!busy} onClick={() => start('quick', TILES[1][3])}><PencilLine className="h-4 w-4" />{busy === 'quick' ? 'Preparing…' : 'Start practice test'}</button>;
  const hidden = a0 ? '' : w ? '' : s.examsAttempted ? 'full' : 'quick';
  const KPI = [[FileCheck2, 'Exams taken', s.examsAttempted, s.highestPercent != null ? `Best score ${s.highestPercent}%` : 'None yet'], [ListChecks, 'Questions answered', s.questionsAttempted, `${practised} of ${total} chapters practised`],
    [Crosshair, 'Accuracy', s.accuracy != null ? `${s.accuracy}%` : '–', s.averagePercent != null ? `Average score ${s.averagePercent}%` : 'Answer some questions first'], [Clock, 'Time in exams', hm(Math.max(0, s.studySeconds)), 'Across all attempts']];

  return (
    <div className="page space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="page-title">{greeting()}{first ? `, ${first}` : ''}</h1><p className="mt-1 text-lg text-slate-600">{subj.subject.code} · {subj.subject.title}</p></div>
        <p className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold shadow-card"><Flame className={`h-4 w-4 ${streak ? 'text-accent-600' : 'text-slate-400'}`} aria-hidden="true" />
          {streak ? `${streak}-day study streak` : 'Start a streak today'}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <section className="relative overflow-hidden rounded-2xl p-8 text-white shadow-lift" style={{ background: 'radial-gradient(48rem 20rem at 95% -20%, rgba(107,58,163,.85), transparent 65%), radial-gradient(30rem 14rem at 0% 120%, rgba(214,173,96,.18), transparent 70%), #100D1C' }}>
          <LogoMark className="pointer-events-none absolute -right-4 top-4 hidden h-44 w-44 opacity-90 md:block" />
          <div className="relative max-w-xl"><h2 className="font-display text-3xl font-bold leading-tight">{hero.h}</h2><p className="mt-2 text-slate-300">{hero.p}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">{primary}
              {TILES.filter(t => t[0] !== hidden).map(([k, Icon, label, body]) => <button key={k} disabled={!!busy} onClick={() => start(k, body)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"><Icon className="h-4 w-4" aria-hidden="true" />{busy === k ? 'Preparing…' : label}</button>)}</div>
            <Link href="/practice" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">Build a custom test<ChevronRight className="h-4 w-4" /></Link>
            {err && <p role="alert" className="mt-3 text-sm text-red-300">{err}</p>}</div>
        </section>
        <Card className="flex flex-col items-center text-center" aria-labelledby="ready-h"><h2 id="ready-h" className="self-start font-bold">Exam readiness</h2>
          <Ring value={readiness} />
          <p className="mt-1 text-sm text-slate-600">{readiness == null ? 'Take an exam to see your readiness.' : <>Average of your last {last3.length} {last3.length === 1 ? 'exam' : 'exams'}.<br />
            <b className={readiness >= passMark ? 'text-green-700' : 'text-bad'}>{Math.abs(readiness - passMark)} points {readiness >= passMark ? 'above' : 'below'}</b> the {passMark}% practice pass setting.</>}</p></Card>
      </div>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{KPI.map(([Icon, k, v, sub]) => <div key={k} className="rounded-2xl border border-line bg-white p-5 shadow-card">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand"><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <dd className="tnum mt-3 text-3xl font-bold">{v}</dd><dt className="text-sm font-medium">{k}</dt><p className="mt-0.5 text-xs text-slate-500">{sub}</p></div>)}</dl>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card aria-labelledby="trend-h"><h2 id="trend-h" className="font-bold">Score trend</h2><p className="text-sm text-slate-500">{trend.length ? `Your last ${trend.length} exam${trend.length > 1 ? 's' : ''}` : 'Performance over time'}</p>
          {trend.length < 2 ? <div className="mt-4 flex h-56 items-center justify-center rounded-xl bg-canvas text-center text-sm text-slate-600">Complete two exams to see your trend line.</div> :
            <div className="mt-3 h-60"><ResponsiveContainer><AreaChart data={trend} margin={{ left: -18, right: 8, top: 8 }}><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#542A83" stopOpacity=".28" /><stop offset="100%" stopColor="#542A83" stopOpacity="0" /></linearGradient></defs>
              <CartesianGrid stroke="#EAE5DA" vertical={false} /><XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} unit="%" fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip formatter={v => `${v}%`} labelFormatter={(_, p) => p?.[0]?.payload.name} /><ReferenceLine y={passMark} stroke="#D6AD60" strokeDasharray="5 4" strokeWidth={2} />
              <Area dataKey="percent" stroke="#542A83" strokeWidth={2.5} fill="url(#fill)" dot={{ r: 3, fill: '#542A83' }} /></AreaChart></ResponsiveContainer></div>}
          <p className="mt-2 text-xs text-slate-500">Gold dashed line: the {passMark}% practice pass setting (not a confirmed ICMA rule).</p></Card>
        <Card aria-labelledby="weak-h"><div className="flex items-center justify-between"><h2 id="weak-h" className="font-bold">Focus topics</h2><Link href="/weak-areas" className="text-sm font-semibold text-brand">See all</Link></div>
          {weak.weak.length ? <ul className="mt-4 space-y-5">{weak.weak.slice(0, 3).map(t => <li key={t.topicId}><div className="flex items-baseline justify-between gap-3"><p className="text-sm font-semibold leading-snug">{t.topic}</p><p className="tnum text-sm font-bold">{t.accuracy}%</p></div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ivory"><div className={`h-full rounded-full ${t.accuracy < 50 ? 'bg-bad' : 'bg-warn'}`} style={{ width: `${Math.max(4, t.accuracy)}%` }} /></div>
            <button disabled={!!busy} onClick={() => start(`t${t.topicId}`, { mode: 'topic', topicIds: [t.topicId], count: 10, durationMinutes: 15 })} className="mt-2 text-sm font-semibold text-brand hover:underline">{busy === `t${t.topicId}` ? 'Preparing…' : 'Practise this topic'}</button></li>)}</ul>
            : <p className="mt-4 rounded-xl bg-canvas p-5 text-sm text-slate-600">No weak topics yet. A topic appears here once you’ve answered {weak.minSample}+ questions in it and score under 70%.</p>}</Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card aria-labelledby="map-h"><h2 id="map-h" className="font-bold">Syllabus map</h2><p className="text-sm text-slate-500">{practised} of {total} chapters practised. Tap a chapter to practise it.</p>
          <div className="mt-5 space-y-5">{(subj.subject.parts || []).map(p => <div key={p.code}><p className="mb-2 text-sm font-semibold">Part {p.code} · {p.title} <span className="font-normal text-slate-500">({p.weightPercent}% of the paper)</span></p>
            <div className="flex flex-wrap gap-2">{subj.chapters.filter(c => c.part === p.code).map(c => { const st = chap.get(String(c._id)); const [cls0, label] = band(st?.accuracy ?? 0, st?.attempted ?? 0), early = st && st.attempted < perf.minSample;
              const OUT = { Weak: 'border-red-400', 'Needs work': 'border-amber-400', Good: 'border-brand/50', Excellent: 'border-accent' }, cls = early ? `border-2 border-dashed bg-white text-navy ${OUT[label]}` : cls0;
              return <Link key={c._id} href={`/practice?mode=chapter&chapterId=${c._id}`} title={`${c.number}. ${c.title} — ${st ? `${label}, ${st.accuracy}% over ${st.attempted} answered` : label}`}
                className={`tnum flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold transition hover:-translate-y-0.5 hover:shadow-lift ${cls}`}><span className="sr-only">{c.title}: {label}. </span>{c.number}</Link>; })}</div></div>)}</div>
          <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">{[['bg-ivory', 'Not started'], ['bg-red-100', 'Weak'], ['bg-amber-100', 'Needs work'], ['bg-brand-100', 'Good'], ['bg-accent', 'Excellent']].map(([c, l]) =>
            <li key={l} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded ${c}`} />{l}</li>)}<li>Dashed outline = fewer than {perf.minSample} questions answered, so only an early signal</li></ul></Card>
        <div className="space-y-6">
          <Card aria-labelledby="week-h"><h2 id="week-h" className="font-bold">This week</h2>
            <ol className="mt-4 grid grid-cols-7 gap-1.5 text-center">{week.map(({ date, today, results }) => <li key={+date} className={`rounded-xl py-2 ${today ? 'bg-navy text-white' : results.length ? 'bg-brand-50' : 'bg-canvas'}`}>
              <p className={`text-[11px] ${today ? 'text-slate-300' : 'text-slate-500'}`}>{date.toLocaleDateString('en-GB', { weekday: 'narrow' })}</p><p className="tnum text-sm font-bold">{date.getDate()}</p>
              <p className={`tnum mt-0.5 text-xs font-semibold ${results.length ? (today ? 'text-accent' : 'text-brand') : 'text-slate-400'}`} aria-label={`${results.length} exams`}>{results.length || '·'}</p></li>)}</ol>
            <p className="mt-3 text-xs text-slate-500">Exams completed each day. {streak ? `You’re on a ${streak}-day streak.` : 'Complete one today to start a streak.'}</p></Card>
          <Card aria-labelledby="recent-h"><h2 id="recent-h" className="font-bold">Recent results</h2>
            {s.recent.length ? <ul className="mt-3 space-y-1">{s.recent.map(r => <li key={r._id}><Link href={`/results/${r.attemptId}`} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-canvas">
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{r.title}</span><span className="text-xs text-slate-500">{fmtDay(new Date(r.submittedAt))} · {dur(r.timeTakenSeconds)}{r.passStatus === 'pending' ? ' · marking pending' : ''}</span></span>
              <span className={`tnum shrink-0 rounded-full px-2.5 py-1 text-sm font-bold ${tone(r.percent)}`}>{r.percent}%</span></Link></li>)}</ul>
              : <p className="mt-3 rounded-xl bg-canvas p-5 text-center text-sm text-slate-600">No exams yet. A quick practice takes about 15 minutes.</p>}
            {s.recent.length > 0 && <Link href="/history" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand"><Eye className="h-4 w-4" />All results</Link>}</Card></div>
      </div>
    </div>);
}
