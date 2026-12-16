'use client';
import { useContext, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useSubject } from '@/lib/subject';
import { FLOW, ACTION, STATUS_STYLE, label, toPreview } from '@/lib/admin';
import QuestionView from '@/components/exam/QuestionView';
import { Role } from '@/lib/role';

const KEY_TEMPLATES = {
  mcq_single: { correct: 'A' }, true_false: { correct: 'T' }, mcq_multi: { correct: ['A', 'C'], scoring: 'all_or_nothing' },
  numerical: { value: 0, tolerance: 0, tolType: 'abs', decimals: 0, unit: 'Rs.' }, matching: { pairs: { 'Item 1': 'Match 1' } },
  journal_entry: { lines: [{ account: 'Account A', side: 'Dr', amount: 1000 }, { account: 'Account B', side: 'Cr', amount: 1000 }], marksPerLine: 5 },
  descriptive: { rubric: [{ point: 'Key point', marks: 5 }] } };
const SECTION_FOR = { descriptive: 'DQ', journal_entry: 'NAQ' };
const blank = { section: 'MCQ', type: 'mcq_single', difficulty: 'medium', marks: 2, stem: '', chapterId: '', topicId: '', origin: 'admin_authored',
  options: [{ key: 'A', text: '' }, { key: 'B', text: '' }, { key: 'C', text: '' }, { key: 'D', text: '' }], answerKey: KEY_TEMPLATES.mcq_single,
  explanation: '', modelAnswer: '', workingSteps: [] };

export default function QuestionDetail() {
  const { id } = useParams(), router = useRouter(), role = useContext(Role), subj = useSubject(), isNew = id === 'new';
  const [q, setQ] = useState(isNew ? null : undefined), [edit, setEdit] = useState(isNew), [note, setNote] = useState(''), [msg, setMsg] = useState('');
  const load = () => api(`/admin/questions/${id}`).then(setQ).catch(e => setMsg(e.message));
  useEffect(() => { if (!isNew) load(); }, [id]);
  async function move(to) {
    if (to === 'rejected' && !note.trim()) return setMsg('Add a note saying why it was rejected.');
    try { await api(`/admin/questions/${id}/transition`, { method: 'POST', body: { to, note: note || undefined } }); setNote(''); setMsg(`Status changed: ${label(to)}.`); load(); }
    catch (e) { setMsg(e.message); }
  }
  if (q === undefined) return <p className="mt-16 text-center text-slate-600">{msg || 'Loading…'}</p>;
  if (edit) return <Editor initial={q || blank} subj={subj} onCancel={() => isNew ? router.push('/admin/questions') : setEdit(false)}
    onSaved={nid => { if (isNew) router.replace(`/admin/questions/${nid}`); else { setEdit(false); load(); } }} isNew={isNew} id={id} />;
  const ch = subj?.chapters.find(c => c._id === q.chapterId), tp = ch?.topics.find(t => t._id === q.topicId);
  const targets = FLOW[q.status].filter(t => t !== 'published' || role === 'admin');
  return (
    <main className="mx-auto grid max-w-6xl gap-8 px-6 py-8 lg:grid-cols-[1fr_20rem]">
      <section>
        <Link href="/admin/questions" className="text-sm text-brand">Back to question bank</Link>
        <p className="mt-3 text-sm text-slate-600">{ch?.number}. {ch?.title} · {tp?.title} · {q.section} · {q.difficulty} · {q.marks} marks · version {q.version}</p>
        <div className="mt-4 rounded-lg border border-line bg-white p-6"><QuestionView q={toPreview(q)} value={null} readOnly /></div>
        <h2 className="mt-8 font-bold">Answer key</h2>
        <pre className="mt-2 overflow-x-auto rounded-md bg-slate-900 p-4 text-sm text-slate-100">{JSON.stringify(q.answerKey, null, 2)}</pre>
        {q.workingSteps?.length > 0 && <><h2 className="mt-6 font-bold">Working steps</h2><ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{q.workingSteps.map((s, i) => <li key={i}>{s}</li>)}</ol></>}
        <h2 className="mt-6 font-bold">Model answer</h2><p className="mt-1 text-sm leading-relaxed">{q.modelAnswer}</p>
        <h2 className="mt-6 font-bold">Explanation</h2><p className="mt-1 text-sm leading-relaxed">{q.explanation}</p>
        {q.whyWrong && Object.keys(q.whyWrong).length > 0 && <><h2 className="mt-6 font-bold">Why wrong options are wrong</h2>
          <ul className="mt-1 space-y-1 text-sm">{Object.entries(q.whyWrong).map(([k, v]) => <li key={k}><b>{k}:</b> {v}</li>)}</ul></>}
      </section>
      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-lg border border-line bg-white p-4">
          <p className="text-sm">Status <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[q.status]}`}>{label(q.status)}</span></p>
          <p className="mt-2 text-xs text-slate-600">Source: {q.origin === 'ai_draft' ? 'AI-generated draft — check every figure before approving' : q.origin.replace('_', ' ')}</p>
          {q.reviewNote && <p className="mt-2 text-xs"><b>Last note:</b> {q.reviewNote}</p>}
          <label className="mt-4 block text-sm font-semibold">Review note<textarea className="field mt-1 h-20" value={note} onChange={e => setNote(e.target.value)} placeholder="Required when rejecting" /></label>
          <div className="mt-3 flex flex-wrap gap-2">{targets.map(t => <button key={t} className={t === 'rejected' || t === 'draft' ? 'btn-ghost' : 'btn-primary'} onClick={() => move(t)}>{ACTION[t]}</button>)}</div>
          {q.status === 'approved' && role !== 'admin' && <p className="mt-2 text-xs text-slate-600">An admin will publish it.</p>}
          {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
        </div>
        <button className="btn-ghost w-full" onClick={() => setEdit(true)}>Edit question</button>
        {['approved', 'published'].includes(q.status) && <p className="text-xs text-slate-600">Saving changes sends it back to review. Past exam attempts keep the version students saw.</p>}
      </aside>
    </main>);
}

function Editor({ initial, subj, onCancel, onSaved, isNew, id }) {
  const [f, setF] = useState(() => ({ ...initial, workingSteps: (initial.workingSteps || []).join('\n'),
    answerKeyText: JSON.stringify(initial.answerKey, null, 2), whyWrongText: initial.whyWrong ? JSON.stringify(initial.whyWrong, null, 2) : '' }));
  const [errs, setErrs] = useState({}), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const ch = subj?.chapters.find(c => c._id === f.chapterId);
  const setType = type => setF({ ...f, type, section: SECTION_FOR[type] || (f.section === 'MCQ' || f.section === 'NAQ' ? f.section : 'MCQ'),
    answerKeyText: JSON.stringify(KEY_TEMPLATES[type], null, 2), options: type === 'true_false' ? [{ key: 'T', text: 'True' }, { key: 'F', text: 'False' }] : f.options });
  const needsOptions = ['mcq_single', 'mcq_multi', 'journal_entry'].includes(f.type);
  async function save(e) {
    e.preventDefault(); setErrs({}); setMsg('');
    let answerKey, whyWrong;
    try { answerKey = JSON.parse(f.answerKeyText); whyWrong = f.whyWrongText.trim() ? JSON.parse(f.whyWrongText) : undefined; }
    catch { return setErrs({ answerKey: ['Answer key or wrong-answer notes are not valid JSON.'] }); }
    const body = { subjectId: subj.subject._id, chapterId: f.chapterId, topicId: f.topicId, section: f.section, type: f.type, stem: f.stem,
      options: needsOptions || f.type === 'true_false' ? f.options.filter(o => o.text.trim()) : undefined, answerKey, whyWrong,
      marks: Number(f.marks), difficulty: f.difficulty, explanation: f.explanation, modelAnswer: f.modelAnswer, origin: f.origin,
      workingSteps: f.workingSteps.split('\n').map(s => s.trim()).filter(Boolean) };
    setBusy(true);
    try { const r = await api(isNew ? '/admin/questions' : `/admin/questions/${id}`, { method: isNew ? 'POST' : 'PUT', body }); onSaved(r._id); }
    catch (x) { setErrs(x.details || {}); setMsg(x.message); setBusy(false); }
  }
  const E = ({ k }) => errs[k] ? <span className="mt-1 block text-xs font-normal text-bad">{errs[k][0]}</span> : null;
  const L = 'block text-sm font-semibold';
  return (
    <main className="mx-auto max-w-3xl px-6 py-8"><h1 className="text-2xl font-bold">{isNew ? 'Add question' : 'Edit question'}</h1>
      <form onSubmit={save} className="mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={L}>Chapter<select className="field mt-1" required value={f.chapterId} onChange={e => setF({ ...f, chapterId: e.target.value, topicId: '' })}>
            <option value="">Select…</option>{subj?.chapters.map(c => <option key={c._id} value={c._id}>{c.number}. {c.title}</option>)}</select><E k="chapterId" /></label>
          <label className={L}>Topic<select className="field mt-1" required value={f.topicId} onChange={e => setF({ ...f, topicId: e.target.value })}>
            <option value="">Select…</option>{ch?.topics.map(t => <option key={t._id} value={t._id}>{t.title}</option>)}</select><E k="topicId" /></label>
          <label className={L}>Question type<select className="field mt-1" value={f.type} onChange={e => setType(e.target.value)}>
            {Object.keys(KEY_TEMPLATES).map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></label>
          <label className={L}>Paper section<select className="field mt-1" value={f.section} onChange={e => setF({ ...f, section: e.target.value })}>
            <option value="MCQ">MCQ</option><option value="DQ">Descriptive (DQ)</option><option value="NAQ">Numerical (NAQ)</option></select></label>
          <label className={L}>Difficulty<select className="field mt-1" value={f.difficulty} onChange={e => setF({ ...f, difficulty: e.target.value })}>
            {['easy', 'medium', 'difficult', 'exam'].map(d => <option key={d}>{d}</option>)}</select></label>
          <label className={L}>Marks<input className="field mt-1" type="number" min="1" value={f.marks} onChange={e => setF({ ...f, marks: e.target.value })} /><E k="marks" /></label>
        </div>
        <label className={L}>Question<textarea className="field mt-1 h-32" required value={f.stem} onChange={e => setF({ ...f, stem: e.target.value })} /><E k="stem" /></label>
        {needsOptions && <fieldset><legend className={L}>{f.type === 'journal_entry' ? 'Accounts in the drop-down (include distractors)' : 'Options'}</legend>
          {f.options.map((o, i) => <div key={i} className="mt-2 flex gap-2"><input className="field w-16" value={o.key} aria-label="Key" onChange={e => setF({ ...f, options: f.options.map((x, j) => j === i ? { ...x, key: e.target.value } : x) })} />
            <input className="field" value={o.text} aria-label="Option text" onChange={e => setF({ ...f, options: f.options.map((x, j) => j === i ? { ...x, text: e.target.value } : x) })} />
            <button type="button" className="btn-ghost" onClick={() => setF({ ...f, options: f.options.filter((_, j) => j !== i) })}>Remove</button></div>)}
          <button type="button" className="btn-ghost mt-2" onClick={() => setF({ ...f, options: [...f.options, { key: String.fromCharCode(65 + f.options.length), text: '' }] })}>Add option</button><E k="options" /></fieldset>}
        <label className={L}>Answer key (JSON)<textarea className="field mt-1 h-40 font-mono text-xs" value={f.answerKeyText} onChange={e => setF({ ...f, answerKeyText: e.target.value })} />
          <span className="mt-1 block text-xs font-normal text-slate-600">Prefilled with the format for this question type. Journal entries must balance; rubric marks must equal the question marks.</span><E k="answerKey" /></label>
        <label className={L}>Working steps (one per line)<textarea className="field mt-1 h-28" value={f.workingSteps} onChange={e => setF({ ...f, workingSteps: e.target.value })} /></label>
        <label className={L}>Model answer<textarea className="field mt-1 h-24" required value={f.modelAnswer} onChange={e => setF({ ...f, modelAnswer: e.target.value })} /><E k="modelAnswer" /></label>
        <label className={L}>Explanation<textarea className="field mt-1 h-24" required value={f.explanation} onChange={e => setF({ ...f, explanation: e.target.value })} /><E k="explanation" /></label>
        {needsOptions && f.type !== 'journal_entry' && <label className={L}>Why each wrong option is wrong (JSON, optional)<textarea className="field mt-1 h-24 font-mono text-xs" placeholder='{"A": "…"}' value={f.whyWrongText} onChange={e => setF({ ...f, whyWrongText: e.target.value })} /></label>}
        <label className={L}>Source<select className="field mt-1" value={f.origin} onChange={e => setF({ ...f, origin: e.target.value })}>
          <option value="admin_authored">Written by staff</option><option value="ai_draft">AI-generated draft</option><option value="licensed">Licensed material</option></select></label>
        {msg && <p role="alert" className="text-sm text-bad">{msg}</p>}
        <div className="flex gap-2"><button className="btn-primary" disabled={busy || !subj}>{busy ? 'Saving…' : isNew ? 'Save as draft' : 'Save changes'}</button>
          <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button></div>
      </form></main>);
}
