import { create } from 'zustand';
// Local exam state; `dirty` holds positions waiting to be autosaved.
export const useExam = create((set, get) => ({
  exam: null, pos: 0, responses: {}, dirty: new Set(), offset: 0,
  load: exam => set({ exam, pos: exam.currentPosition || 0, responses: exam.responses || {}, dirty: new Set(),
    offset: new Date(exam.serverNow).getTime() - Date.now() }),
  go: p => { const r = get().responses[p]; set({ pos: p, responses: { ...get().responses, [p]: { ...r, visited: true } } }); },
  answer: (p, value) => set(s => ({ responses: { ...s.responses, [p]: { ...s.responses[p], value, visited: true } }, dirty: new Set(s.dirty).add(p) })),
  flag: p => set(s => ({ responses: { ...s.responses, [p]: { ...s.responses[p], flagged: !s.responses[p]?.flagged, visited: true } }, dirty: new Set(s.dirty).add(p) })),
  takeDirty: () => { const d = [...get().dirty]; set({ dirty: new Set() }); return d; },
  restoreDirty: d => set(s => ({ dirty: new Set([...s.dirty, ...d]) })),
}));
export const isAnswered = v => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && (!v.length || v.every(l => !l?.account)));
