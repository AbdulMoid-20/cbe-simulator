'use client';
// Renders each question type. `readOnly` is used on the review page.
export default function QuestionView({ q, value, onChange, readOnly }) {
  const set = v => !readOnly && onChange(v);
  return (
    <div>
      <p className="whitespace-pre-line text-lg leading-relaxed">{q.stem}</p>
      {q.tables?.map((t, i) => <div key={i} className="mt-4 overflow-x-auto"><table className="tnum min-w-full border border-line text-sm">
        <tbody>{t.rows?.map((r, j) => <tr key={j} className="border-b border-line">{r.map((c, k) =>
          <td key={k} className={`px-3 py-1.5 ${k ? 'text-right' : ''}`}>{c}</td>)}</tr>)}</tbody></table></div>)}
      <div className="mt-6">
        {(q.type === 'mcq_single' || q.type === 'true_false') && <fieldset className="space-y-2"><legend className="sr-only">Choose one answer</legend>
          {q.options.map((o, i) => <label key={o.key} className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 ${value === o.key ? 'border-brand bg-brand-50' : 'border-line bg-white'}`}>
            <input type="radio" name={`q${q.position}`} className="mt-1" checked={value === o.key} disabled={readOnly} onChange={() => set(o.key)} />
            <span><b className="mr-2">{String.fromCharCode(65 + i)}</b>{o.text}</span></label>)}</fieldset>}
        {q.type === 'mcq_multi' && <fieldset className="space-y-2"><legend className="mb-2 text-sm text-slate-600">Select all that apply.</legend>
          {q.options.map(o => { const on = (value || []).includes(o.key);
            return <label key={o.key} className={`flex items-start gap-3 rounded-md border p-3 ${on ? 'border-brand bg-brand-50' : 'border-line bg-white'}`}>
              <input type="checkbox" className="mt-1" checked={on} disabled={readOnly} onChange={() => set(on ? value.filter(k => k !== o.key) : [...(value || []), o.key])} />{o.text}</label>; })}</fieldset>}
        {q.type === 'numerical' && <label className="block max-w-xs text-sm font-semibold">Your answer{q.unit ? ` (${q.unit})` : ''}
          <input className="field tnum mt-1 text-lg" inputMode="decimal" value={value ?? ''} disabled={readOnly} onChange={e => set(e.target.value)} />
          <span className="mt-1 block text-xs font-normal text-slate-600">{q.decimals ? `Round to ${q.decimals} decimal places.` : 'Enter a whole number. Use a minus sign for negatives.'}</span></label>}
        {q.type === 'journal_entry' && <JournalInput q={q} value={value} set={set} readOnly={readOnly} />}
        {q.type === 'matching' && <div className="space-y-2">{q.left.map(l => <label key={l} className="flex items-center gap-3 text-sm">
          <span className="w-1/2">{l}</span><select className="field" value={value?.[l] || ''} disabled={readOnly} onChange={e => set({ ...value, [l]: e.target.value })}>
            <option value="">Select…</option>{q.right.map(r => <option key={r}>{r}</option>)}</select></label>)}</div>}
        {q.type === 'descriptive' && <textarea className="field min-h-[16rem] leading-relaxed" value={value ?? ''} disabled={readOnly}
          placeholder="Type your answer" onChange={e => set(e.target.value)} />}
      </div>
    </div>);
}
function JournalInput({ q, value, set, readOnly }) {
  const lines = value?.length ? value : Array.from({ length: q.journalLines }, () => ({ account: '', side: 'Dr', amount: '' }));
  const upd = (i, k, v) => set(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)));
  return (
    <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead><tr className="text-left text-slate-600">
      <th className="py-1 pr-2">Account</th><th className="pr-2">Dr / Cr</th><th>Amount (Rs.)</th></tr></thead>
      <tbody>{lines.map((l, i) => <tr key={i}>
        <td className="py-1 pr-2"><select className="field" value={l.account} disabled={readOnly} onChange={e => upd(i, 'account', e.target.value)}>
          <option value="">Select account…</option>{q.options.map(o => <option key={o.key} value={o.text}>{o.text}</option>)}</select></td>
        <td className="pr-2"><select className="field" value={l.side} disabled={readOnly} onChange={e => upd(i, 'side', e.target.value)}><option>Dr</option><option>Cr</option></select></td>
        <td><input className="field tnum text-right" inputMode="decimal" value={l.amount} disabled={readOnly} onChange={e => upd(i, 'amount', e.target.value)} /></td></tr>)}</tbody></table></div>);
}
