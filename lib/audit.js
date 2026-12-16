// Turns raw audit actions into plain English.
export function actionLabel(a) {
  const x = a.action, e = a.entity;
  if (x.startsWith('transition:')) return `Question ${x.slice(11).replace('->', ' → ').replace(/_/g, ' ')}`;
  if (x.startsWith('status:')) return `Student account ${x.slice(7).replace('->', ' → ')}`;
  if (x === 'auth:login') return 'Signed in';
  if (x === 'export:students') return 'Exported student list';
  const verb = { create: 'Created', update: 'Updated', delete: 'Deleted' }[x] || x;
  return `${verb} ${{ Question: 'question', ExamBlueprint: 'exam settings', User: 'user' }[e] || e}`;
}
export const ago = d => { const m = Math.round((Date.now() - new Date(d)) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
