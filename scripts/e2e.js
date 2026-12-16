// End-to-end API test. Needs the API running and a seeded DB (seed:o1, seed:o1-questions, an admin).
// Usage: BASE=http://localhost:4000 ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/e2e.js
const assert = require('assert');
const mongoose = require('mongoose');
require('dotenv').config({ path: ['.env.local', '.env'] });
const BASE = (process.env.BASE || 'http://localhost:3000') + '/api/v1';
let passed = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); passed++; console.log('  ✓', msg); };

function client() {
  const jar = {};
  return async (path, { method = 'GET', body } = {}) => {
    const res = await fetch(BASE + path, { method, headers: { ...(body && { 'Content-Type': 'application/json' }),
      Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') }, body: body && JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) { const [kv] = c.split(';'); const [k, v] = kv.split('='); if (v) jar[k] = v; else delete jar[k]; }
    const text = await res.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data };
  };
}
const stamp = Date.now();
(async () => {
  const admin = client(), s1 = client(), s2 = client();
  console.log('Auth');
  ok((await s1('/health')).status === 200, 'health check');
  ok((await s1('/auth/register', { method: 'POST', body: { fullName: 'Ayesha Khan', email: `a${stamp}@t.pk`, password: 'weak', confirmPassword: 'weak' } })).status === 400, 'weak password rejected');
  const reg = { fullName: 'Ayesha Khan', email: `a${stamp}@t.pk`, password: 'Strong#123', confirmPassword: 'Strong#123', icmaRegNo: 'OL1-001' };
  ok((await s1('/auth/register', { method: 'POST', body: reg })).status === 201, 'student registers');
  ok((await s1('/auth/register', { method: 'POST', body: reg })).status === 409, 'duplicate email blocked');
  ok((await s1('/auth/login', { method: 'POST', body: { email: reg.email, password: 'Wrong#123' } })).status === 401, 'wrong password rejected');
  ok((await s1('/auth/login', { method: 'POST', body: { email: reg.email, password: reg.password } })).status === 200, 'student logs in');
  ok((await s1('/auth/me')).data.profile.fullName === 'Ayesha Khan', 'profile loaded');
  ok((await s1('/admin/questions')).status === 403, 'student blocked from admin');
  ok((await s1('/auth/refresh', { method: 'POST' })).status === 200, 'refresh token rotates');

  console.log('Admin publishes questions');
  ok((await admin('/auth/login', { method: 'POST', body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } })).status === 200, 'admin logs in');
  const subj = (await admin('/subjects/O1')).data;
  ok(subj.chapters.length === 22 && subj.blueprint.durationMinutes === 150, 'O1 syllabus and blueprint served');
  const list = (await admin(`/admin/questions?subjectId=${subj.subject._id}`)).data;
  const keys = {};
  for (const q of list.items) {
    const full = (await admin(`/admin/questions/${q._id}`)).data; keys[full.stem] = full;
    for (const to of { in_review: ['approved', 'published'], approved: ['published'], published: [] }[q.status] || [])
      assert.equal((await admin(`/admin/questions/${q._id}/transition`, { method: 'POST', body: { to } })).status, 200);
  }
  ok((await admin(`/admin/questions?subjectId=${subj.subject._id}&status=published`)).data.total >= 35, 'all demo questions published');
  ok((await admin(`/admin/questions/${list.items[0]._id}/transition`, { method: 'POST', body: { to: 'draft' } })).status === 409, 'invalid workflow move blocked');

  console.log('Full mock');
  const start = (await s1('/attempts', { method: 'POST', body: { mode: 'full_mock', subjectCode: 'O1' } })).data;
  ok(start.attemptId && start.sessionId, 'full mock created');
  ok((await s1('/attempts', { method: 'POST', body: { mode: 'full_mock', subjectCode: 'O1' } })).data.resumed === true, 'second start resumes the same attempt');
  const exam = (await s1(`/attempts/${start.attemptId}`)).data;
  ok(exam.items.length === 35 && exam.items.reduce((a, i) => a + i.marks, 0) === 100, '35 questions, 100 marks');
  ok(!JSON.stringify(exam).includes('answerKey') && !JSON.stringify(exam).includes('modelAnswer'), 'no answers sent before submission');
  ok(new Date(exam.deadlineAt) - new Date(exam.startedAt) === 150 * 60e3, 'server deadline is 150 minutes');
  // Answer: 20 correct, 5 wrong, DQs written, rest blank
  const answerFor = (it, correct) => { const k = keys[it.stem].answerKey;
    if (it.type === 'numerical') return String(correct ? k.value : k.value + 1);
    if (it.type === 'journal_entry') return correct ? k.lines.map(l => ({ ...l, amount: String(l.amount) })) : [{ account: 'x', side: 'Dr', amount: '1' }];
    if (it.type === 'descriptive') return 'Going concern means the business will continue operating.';
    return correct ? k.correct : it.options.find(o => o.key !== k.correct).key; };
  const plan = exam.items.map((it, i) => it.type === 'descriptive' ? 'dq' : i < 22 ? 'right' : i < 28 ? 'wrong' : 'blank');
  const responses = exam.items.map((it, i) => plan[i] === 'blank' ? null : { position: it.position, value: answerFor(it, plan[i] !== 'wrong'), flagged: i === 3 }).filter(Boolean);
  ok((await s1(`/attempts/${start.attemptId}/responses`, { method: 'PATCH', body: { sessionId: start.sessionId, saveSeq: 2, responses, currentPosition: 5 } })).data.saved, 'autosave stores answers');
  ok((await s1(`/attempts/${start.attemptId}/responses`, { method: 'PATCH', body: { sessionId: start.sessionId, saveSeq: 1, responses: [{ position: 0, value: 'Z' }] } })).data.stale, 'out-of-order save ignored');
  const reload = (await s1(`/attempts/${start.attemptId}`)).data;
  ok(reload.currentPosition === 5 && Object.keys(reload.responses).length === responses.length && reload.responses[3].flagged, 'refresh restores answers, position and review flags');
  ok(reload.deadlineAt === exam.deadlineAt, 'timer not reset on refresh');
  const claim = (await s1(`/attempts/${start.attemptId}/claim`, { method: 'POST' })).data;
  ok((await s1(`/attempts/${start.attemptId}/responses`, { method: 'PATCH', body: { sessionId: start.sessionId, saveSeq: 9, responses: [] } })).status === 409, 'old device rejected after takeover');
  ok((await s1(`/attempts/${start.attemptId}/responses`, { method: 'PATCH', body: { sessionId: claim.sessionId, saveSeq: 1, responses: [] } })).data.saved, 'new device can save');
  ok((await s1(`/attempts/${start.attemptId}/review`)).status === 403, 'review locked until submission');

  console.log('Isolation');
  await s2('/auth/register', { method: 'POST', body: { ...reg, email: `b${stamp}@t.pk`, fullName: 'Bilal' } });
  await s2('/auth/login', { method: 'POST', body: { email: `b${stamp}@t.pk`, password: reg.password } });
  ok((await s2(`/attempts/${start.attemptId}`)).status === 404, "another student cannot open this attempt");
  ok((await s2(`/attempts/${start.attemptId}/submit`, { method: 'POST' })).status === 404 && (await s1(`/attempts/${start.attemptId}`)).data.status === 'in_progress', "another student cannot submit it");

  console.log('Submit and results');
  ok((await s1(`/attempts/${start.attemptId}/submit`, { method: 'POST' })).data.submitted, 'exam submitted');
  ok((await s1(`/attempts/${start.attemptId}/submit`, { method: 'POST' })).data.alreadySubmitted, 'double submission is a no-op');
  const res = (await s1(`/attempts/${start.attemptId}/result`)).data;
  const expected = exam.items.reduce((a, it, i) => a + (plan[i] === 'right' ? it.marks : 0), 0);
  ok(res.obtained === expected && res.pendingMarks === 10 && res.passStatus === 'pending', `server marked ${res.obtained}/100 as expected, 10 DQ marks pending`);
  ok(res.correct === plan.filter(p => p === 'right').length && res.incorrect === plan.filter(p => p === 'wrong').length, 'correct/incorrect counts match');
  const review = (await s1(`/attempts/${start.attemptId}/review`)).data;
  ok(review.items.every(i => i.modelAnswer && i.correctAnswer && i.label), 'review shows answers, model answers and practice label');
  for (const it of review.items.filter(i => i.type === 'descriptive'))
    assert.equal((await s1(`/attempts/${start.attemptId}/self-assess`, { method: 'POST', body: { position: it.position, points: [0] } })).status, 200);
  const after = (await s1(`/attempts/${start.attemptId}/result`)).data;
  ok(after.pendingMarks === 0 && after.obtained === expected + 4 && ['pass', 'fail'].includes(after.passStatus), 'rubric self-marking finalises the result');

  console.log('Progress');
  const nb = (await s1('/me/notebook?status=')).data;
  ok(nb.length === plan.filter(p => p === 'wrong').length, 'incorrect answers saved to notebook');
  const dash = (await s1('/me/dashboard')).data;
  ok(dash.examsAttempted === 1 && dash.recent.length === 1, 'dashboard uses real results');
  ok((await s1('/me/performance')).data.topics.length > 0, 'topic performance recorded');
  ok(Array.isArray((await s1('/me/weak-areas')).data.weak), 'weak areas computed');
  ok((await s1('/me/history')).data.length === 1, 'history lists the attempt');
  const qid = review.items[0].questionId;
  ok((await s1('/me/bookmarks', { method: 'POST', body: { questionId: qid } })).status === 201 && (await s1('/me/bookmarks')).data.length === 1, 'bookmark saved');
  ok((await s1(`/me/notebook/${nb[0]._id}`, { method: 'PATCH', body: { status: 'understood' } })).data.status === 'understood', 'notebook item marked understood');

  console.log('Practice modes');
  const chId = subj.chapters.find(c => c.number === 9)._id;
  const prac = (await s1('/attempts', { method: 'POST', body: { mode: 'chapter', subjectCode: 'O1', chapterIds: [chId], count: 5, durationMinutes: 10 } })).data;
  const pe = (await s1(`/attempts/${prac.attemptId}`)).data;
  ok(pe.items.length >= 1 && pe.items.every(i => keys[i.stem].chapterId === chId), 'chapter test uses only that chapter');
  // Simulate an abandoned exam: move its deadline into the past, then reopen it
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.db.collection('examattempts').updateOne({ _id: new mongoose.Types.ObjectId(prac.attemptId) }, { $set: { deadlineAt: new Date(Date.now() - 120e3) } });
  ok((await s1(`/attempts/${prac.attemptId}`)).data.status === 'auto_submitted', 'expired exam auto-submits');
  ok((await s1('/attempts', { method: 'POST', body: { mode: 'revision', source: 'incorrect', subjectCode: 'O1', count: 10, durationMinutes: 10 } })).status === 201, 'retry-incorrect test starts');

  console.log('Admin');
  const studs = (await admin(`/admin/students?q=${stamp}`)).data;
  ok(studs.total === 2 && !JSON.stringify(studs).includes('passwordHash'), 'student list without secrets');
  ok((await admin('/admin/students.csv')).data.startsWith('"Name"'), 'CSV export');
  const bp = (await admin('/admin/blueprints/O1')).data;
  ok((await admin('/admin/blueprints/O1', { method: 'PUT', body: { ...bp, partWeights: { A: 10, B: 50, C: 30 } } })).status === 400, 'blueprint weights must total 100');
  const s2id = studs.items.find(s => s.fullName === 'Bilal')._id;
  ok((await admin(`/admin/students/${s2id}/status`, { method: 'PATCH', body: { status: 'suspended' } })).data.status === 'suspended', 'admin suspends a student');
  ok((await s2('/auth/login', { method: 'POST', body: { email: `b${stamp}@t.pk`, password: reg.password } })).status === 403, 'suspended student cannot log in');
  const ov = (await admin('/admin/overview')).data;
  ok(ov.students.total >= 2 && ov.exams.total >= 1 && ov.perDay.length === 30 && ov.questions.readiness.length === 3, 'admin overview has real platform numbers');
  ok(ov.recent.some(r => r.name === 'Ayesha Khan'), 'overview shows recent student activity');
  ok((await admin('/admin/audit-logs?action=transition')).data.total > 0 && (await admin('/admin/audit-logs?action=status:active')).data.total > 0, 'audit log records question and student changes');
  ok((await admin('/admin/audit-logs?action=auth:login&entity=User')).data.items.length >= 1, 'audit log records admin sign-ins and filters work');
  ok((await s1('/admin/overview')).status === 403, 'overview is admin-only');
  ok((await s1('/auth/logout', { method: 'POST' })).status === 200 && (await s1('/auth/refresh', { method: 'POST' })).status === 401, 'logout ends the session');
  console.log(`\nAll ${passed} checks passed.`);
  await mongoose.disconnect();
})().catch(async e => { console.error('\n✗ FAILED:', e.message); await mongoose.disconnect(); process.exit(1); });
