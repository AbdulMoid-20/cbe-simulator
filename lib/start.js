import { api } from '@/lib/api';
// Creates (or resumes) an attempt and opens the exam screen.
export async function startExam(router, body) {
  const r = await api('/attempts', { method: 'POST', body: { subjectCode: 'O1', ...body } });
  if (r.sessionId) sessionStorage.setItem(`cbe-session-${r.attemptId}`, r.sessionId);
  router.push(`/exam/${r.attemptId}`);
}
