'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { startExam } from '@/lib/start';
export default function WeakAreas() {
  const router = useRouter(); const [d, setD] = useState(null), [err, setErr] = useState('');
  useEffect(() => { api('/me/weak-areas').then(setD).catch(e => setErr(e.message)); }, []);
  async function go(body) { setErr(''); try { await startExam(router, body); } catch (e) { setErr(e.message); } }
  if (!d) return <p className="mt-24 text-center text-slate-600">{err || 'Loading…'}</p>;
  return (
    <main className="mx-auto max-w-4xl px-4 py-8"><h1 className="text-2xl font-bold">My weak areas</h1>
      <p className="mt-1 text-sm text-slate-600">Topics below 70% accuracy, weakest first. A topic is only judged after you’ve answered at least {d.minSample} questions in it.</p>
      {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}
      {!d.weak.length ? <p className="mt-8">No weak topics yet — either you’re scoring 70%+ everywhere, or you haven’t answered {d.minSample}+ questions in a topic. <Link className="text-brand" href="/performance">See all topics</Link>.</p> :
        <ol className="mt-6 space-y-4">{d.weak.map((w, i) => <li key={w.topicId} className={`rounded-lg border-l-4 bg-white p-5 shadow-sm ${w.status === 'Weak' ? 'border-bad' : 'border-warn'}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-bold">{i + 1}. {w.topic}</h2>
            <p className="tnum text-sm"><b className="text-lg">{w.accuracy}%</b> · {w.status} · {w.attempted} answered</p></div>
          <p className="mt-1 text-sm text-slate-600">{w.openMistakes} open mistake(s){w.repeatedMistakes ? `, ${w.repeatedMistakes} got wrong more than once` : ''}.</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{w.recommendations.map(r => <li key={r}>{r}</li>)}</ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-primary" onClick={() => go({ mode: 'topic', topicIds: [w.topicId], count: 10, durationMinutes: 15 })}>Take topic test</button>
            {w.openMistakes > 0 && <button className="btn-ghost" onClick={() => go({ mode: 'revision', source: 'incorrect', topicIds: [w.topicId], count: 10, durationMinutes: 15 })}>Retry incorrect questions</button>}
            <Link className="btn-ghost" href={`/notebook?topicId=${w.topicId}`}>Review model answers</Link></div></li>)}</ol>}
    </main>);
}
