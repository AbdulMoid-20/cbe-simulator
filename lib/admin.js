// Mirrors the API's workflow rules so only valid buttons are shown.
export const FLOW = { draft: ['in_review'], in_review: ['approved', 'rejected', 'draft'], approved: ['published', 'in_review'], published: ['in_review'], rejected: ['draft'] };
export const ACTION = { in_review: 'Send for review', approved: 'Approve', rejected: 'Reject', draft: 'Return to draft', published: 'Publish' };
export const STATUS_STYLE = { draft: 'bg-slate-100 text-slate-700', in_review: 'bg-amber-100 text-amber-800', approved: 'bg-brand-100 text-brand', published: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800' };
export const label = s => s.replace('_', ' ').replace(/^./, c => c.toUpperCase());
export function toPreview(q) { // shape a bank question like an exam item for QuestionView
  const k = q.answerKey || {};
  return { ...q, position: 0, options: q.options || [], journalLines: k.lines?.length, unit: k.unit, decimals: k.decimals,
    left: k.pairs && Object.keys(k.pairs), right: k.pairs && Object.values(k.pairs) };
}
