'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
const VERIFY = [['duration', 'Duration'], ['sections', 'Question distribution'], ['partWeights', 'Part weights'], ['passPercent', 'Pass percentage'], ['negativeMarking', 'Negative marking']];
export default function Settings() {
  const [b, setB] = useState(null), [msg, setMsg] = useState(''), [errs, setErrs] = useState({});
  useEffect(() => { api('/admin/blueprints/O1').then(setB).catch(e => setMsg(e.message)); }, []);
  if (!b) return <p className="mt-16 text-center text-slate-600">{msg || 'Loading…'}</p>;
  const total = b.sections.reduce((a, s) => a + s.count * s.marksEach, 0), weights = Object.values(b.partWeights).reduce((a, x) => a + Number(x), 0);
  const setSec = (i, k, v) => setB({ ...b, sections: b.sections.map((s, j) => j === i ? { ...s, [k]: Number(v) } : s) });
  async function save(e) { e.preventDefault(); setMsg(''); setErrs({});
    const body = { durationMinutes: Number(b.durationMinutes), sections: b.sections, passPercent: Number(b.passPercent),
      partWeights: Object.fromEntries(Object.entries(b.partWeights).map(([k, v]) => [k, Number(v)])),
      negativeMarking: { enabled: b.negativeMarking.enabled, fraction: Number(b.negativeMarking.fraction) }, verified: b.verified };
    try { setB(await api('/admin/blueprints/O1', { method: 'PUT', body })); setMsg('Saved. New exams use these settings; exams in progress keep theirs.'); }
    catch (x) { setErrs(x.details || {}); setMsg(x.message); } }
  return <main className="mx-auto max-w-3xl px-6 py-8"><h1 className="text-2xl font-bold">O1 full-mock settings</h1>
    <p className="mt-1 text-sm text-slate-600">Source: {b.source} · version {b.version}. Untick “confirmed” for anything not taken from an official ICMA document.</p>
    <form onSubmit={save} className="mt-6 space-y-6">
      <label className="block max-w-xs text-sm font-semibold">Duration (minutes)<input className="field mt-1" type="number" value={b.durationMinutes} onChange={e => setB({ ...b, durationMinutes: e.target.value })} /></label>
      <fieldset><legend className="text-sm font-semibold">Question distribution · total {total} marks</legend>
        <table className="tnum mt-2 text-sm"><thead className="text-left text-slate-600"><tr><th className="pr-4">Section</th><th className="pr-4">Questions</th><th>Marks each</th></tr></thead>
          <tbody>{b.sections.map((s, i) => <tr key={s.section}><td className="pr-4 font-semibold">{s.section}</td>
            <td className="pr-4 py-1"><input className="field w-24" type="number" min="0" value={s.count} onChange={e => setSec(i, 'count', e.target.value)} /></td>
            <td><input className="field w-24" type="number" min="1" value={s.marksEach} onChange={e => setSec(i, 'marksEach', e.target.value)} /></td></tr>)}</tbody></table></fieldset>
      <fieldset><legend className="text-sm font-semibold">MCQ part weights (%) · total {weights}{weights !== 100 && <span className="text-bad"> — must be 100</span>}</legend>
        <div className="mt-2 flex gap-3">{Object.entries(b.partWeights).map(([k, v]) => <label key={k} className="text-sm">Part {k}<input className="field mt-1 w-24" type="number" value={v} onChange={e => setB({ ...b, partWeights: { ...b.partWeights, [k]: e.target.value } })} /></label>)}</div>
        {errs.partWeights && <p className="mt-1 text-xs text-bad">{errs.partWeights[0]}</p>}</fieldset>
      <div className="flex flex-wrap gap-6">
        <label className="text-sm font-semibold">Pass percentage<input className="field mt-1 w-28" type="number" value={b.passPercent} onChange={e => setB({ ...b, passPercent: e.target.value })} /></label>
        <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" checked={b.negativeMarking.enabled} onChange={e => setB({ ...b, negativeMarking: { ...b.negativeMarking, enabled: e.target.checked } })} />Negative marking</label>
        {b.negativeMarking.enabled && <label className="text-sm font-semibold">Deduct (fraction of marks)<input className="field mt-1 w-28" type="number" step="0.05" min="0" max="1" value={b.negativeMarking.fraction} onChange={e => setB({ ...b, negativeMarking: { ...b.negativeMarking, fraction: e.target.value } })} /></label>}</div>
      <fieldset><legend className="text-sm font-semibold">Confirmed from an official ICMA source</legend>
        <div className="mt-2 grid gap-1 sm:grid-cols-2">{VERIFY.map(([k, l]) => <label key={k} className="flex gap-2 text-sm"><input type="checkbox" checked={!!b.verified?.[k]} onChange={e => setB({ ...b, verified: { ...b.verified, [k]: e.target.checked } })} />{l}</label>)}</div></fieldset>
      {msg && <p role="status" className="text-sm">{msg}</p>}<button className="btn-primary" disabled={weights !== 100}>Save settings</button>
    </form></main>;
}
