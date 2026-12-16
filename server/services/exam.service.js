const crypto = require('crypto');
const mongoose = require('mongoose');
const ExamAttempt = require('../models/ExamAttempt');
const Question = require('../models/Question');
const ExamBlueprint = require('../models/ExamBlueprint');
const { Subject, Chapter } = require('../models/syllabus');
const { Result, TopicPerformance, Notebook, Bookmark } = require('../models/progress');
const { markItem } = require('./marking');
const AppError = require('../utils/AppError');
const GRACE_MS = 60e3;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ids = a => (a || []).map(x => new mongoose.Types.ObjectId(x));

async function sample(filter, n, exclude) {
  if (n <= 0) return [];
  return Question.aggregate([{ $match: { ...filter, _id: { $nin: exclude } } }, { $sample: { size: n } }, { $project: { _id: 1 } }]);
}

async function pickFullMock(subject, bp) {
  const chapters = await Chapter.find({ subjectId: subject._id }).lean();
  const byPart = p => chapters.filter(c => c.part === p).map(c => c._id);
  const base = { subjectId: subject._id, status: 'published' }; const picked = [];
  for (const sec of bp.sections) {
    const parts = Object.entries(bp.partWeights || {});
    let got = [];
    if (sec.section === 'MCQ' && parts.length) for (const [p, w] of parts) // MCQs follow the official part weights
      got.push(...await sample({ ...base, section: 'MCQ', chapterId: { $in: byPart(p) } }, Math.round(sec.count * w / 100), [...picked, ...got].map(x => x._id)));
    got.push(...await sample({ ...base, section: sec.section }, sec.count - got.length, [...picked, ...got].map(x => x._id)));
    if (got.length < sec.count) throw new AppError(409, `Not enough published ${sec.section} questions for a full mock (need ${sec.count}, have ${got.length}).`);
    picked.push(...got.map(g => ({ ...g, marks: sec.marksEach })));
  }
  return picked;
}

async function pickPractice(userId, subject, c) {
  const f = { subjectId: subject._id, status: { $in: ['approved', 'published'] } };
  if (c.chapterIds?.length) f.chapterId = { $in: ids(c.chapterIds) };
  if (c.topicIds?.length) f.topicId = { $in: ids(c.topicIds) };
  if (c.difficulty) f.difficulty = c.difficulty;
  if (c.sections?.length) f.section = { $in: c.sections };
  if (c.source === 'incorrect') f._id = { $in: (await Notebook.find({ userId, subjectId: subject._id, status: { $ne: 'resolved' } }).select('questionId')).map(n => n.questionId) };
  if (c.source === 'bookmarked') f._id = { $in: (await Bookmark.find({ userId, subjectId: subject._id }).select('questionId')).map(b => b.questionId) };
  const got = await sample(f, c.count, f._id ? [] : []);
  if (!got.length) throw new AppError(409, 'No questions match these settings yet.');
  return got;
}

exports.createAttempt = async (userId, c) => {
  const subject = await Subject.findOne({ code: c.subjectCode, isActive: true }).sort('-createdAt');
  if (!subject) throw new AppError(404, 'Subject not found');
  const existing = await ExamAttempt.findOne({ userId, subjectId: subject._id, status: 'in_progress' }).select('_id');
  if (existing) return { attemptId: existing._id, resumed: true };
  let picked, bp, minutes, title;
  if (c.mode === 'full_mock') {
    bp = await ExamBlueprint.findOne({ subjectId: subject._id, mode: 'full_mock' }).lean();
    if (!bp) throw new AppError(409, 'No blueprint configured');
    picked = await pickFullMock(subject, bp); minutes = bp.durationMinutes; title = `${subject.code} Full-length CBE Mock`;
  } else {
    picked = await pickPractice(userId, subject, c); minutes = c.durationMinutes;
    title = `${subject.code} ${{ chapter: 'Chapter-wise', topic: 'Topic-wise', custom: 'Custom', revision: 'Revision' }[c.mode]} Test`;
  }
  const qs = await Question.find({ _id: { $in: picked.map(p => p._id) } }).select('+answerKey').lean();
  const qMap = new Map(qs.map(q => [String(q._id), q]));
  const items = shuffle(picked).map((p, i) => {
    const q = qMap.get(String(p._id)); const marks = p.marks ?? q.marks;
    const snap = { ...q, marks, version: q.version }; delete snap.createdBy;
    const keys = (q.options || []).map(o => o.key);
    return { position: i, questionId: q._id, snapshot: snap, optionOrder: q.lockOptionOrder || q.type === 'true_false' ? keys : shuffle(keys) };
  });
  const sessionId = crypto.randomUUID(), startedAt = new Date();
  try {
    const att = await ExamAttempt.create({ userId, subjectId: subject._id, mode: c.mode, title, config: c, items, sessionId,
      blueprintSnapshot: bp ? { passPercent: bp.passPercent, negativeMarking: bp.negativeMarking, sections: bp.sections } : { passPercent: 50, negativeMarking: { enabled: false } },
      startedAt, deadlineAt: new Date(startedAt.getTime() + minutes * 6e4) });
    return { attemptId: att._id, sessionId, resumed: false };
  } catch (e) { // double-click race: the unique index allows only one live attempt per subject
    if (e.code === 11000) return { attemptId: (await ExamAttempt.findOne({ userId, subjectId: subject._id, status: 'in_progress' }))._id, resumed: true };
    throw e;
  }
};

// Student view: no answer keys, explanations or model answers.
function publicItem(it) {
  const s = it.snapshot, byKey = Object.fromEntries((s.options || []).map(o => [o.key, o]));
  return { position: it.position, section: s.section, type: s.type, stem: s.stem, tables: s.tables, marks: s.marks,
    options: it.optionOrder.map(k => byKey[k]).filter(Boolean),
    ...(s.type === 'journal_entry' ? { journalLines: s.answerKey.lines.length } : {}),
    ...(s.type === 'numerical' ? { unit: s.answerKey.unit, decimals: s.answerKey.decimals } : {}),
    ...(s.type === 'matching' ? { left: Object.keys(s.answerKey.pairs), right: shuffleStable(Object.values(s.answerKey.pairs), it.position) } : {}) };
}
function shuffleStable(arr, seed) { return [...arr].sort((a, b) => (hash(a + seed) - hash(b + seed))); }
function hash(s) { return crypto.createHash('md5').update(String(s)).digest().readUInt32BE(0); }

async function own(userId, id, sel) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Attempt not found');
  const a = await ExamAttempt.findOne({ _id: id, userId }).select(sel || '');
  if (!a) throw new AppError(404, 'Attempt not found');
  return a;
}

exports.getAttempt = async (userId, id) => {
  let fresh = await own(userId, id);
  if (fresh.status === 'in_progress' && Date.now() > fresh.deadlineAt.getTime() + GRACE_MS) {
    await exports.submit(userId, id, true); fresh = await own(userId, id); // reload so the caller sees the submitted state
  }
  return { _id: fresh._id, title: fresh.title, mode: fresh.mode, status: fresh.status, startedAt: fresh.startedAt,
    deadlineAt: fresh.deadlineAt, serverNow: new Date(), currentPosition: fresh.currentPosition,
    items: fresh.items.map(publicItem), responses: Object.fromEntries(fresh.responses) };
};

exports.claimSession = async (userId, id) => { // continue on this device; the other device's saves will be rejected
  const sessionId = crypto.randomUUID();
  const r = await ExamAttempt.updateOne({ _id: id, userId, status: 'in_progress' }, { sessionId, lastSaveSeq: 0 });
  if (!r.matchedCount) throw new AppError(409, 'This examination is no longer active');
  return { sessionId };
};

exports.saveResponses = async (userId, id, { sessionId, saveSeq, responses, currentPosition }) => {
  const $set = { lastSaveSeq: saveSeq, lastSavedAt: new Date() };
  if (Number.isInteger(currentPosition)) $set.currentPosition = currentPosition;
  for (const r of responses) $set[`responses.${r.position}`] = { value: r.value ?? null, flagged: !!r.flagged, visited: true };
  const res = await ExamAttempt.updateOne({ _id: id, userId, status: 'in_progress', sessionId,
    lastSaveSeq: { $lt: saveSeq }, deadlineAt: { $gt: new Date(Date.now() - GRACE_MS) } }, { $set });
  if (res.matchedCount) return { saved: true, savedAt: $set.lastSavedAt, serverNow: new Date() };
  const a = await own(userId, id, 'status sessionId lastSaveSeq deadlineAt');
  if (a.status !== 'in_progress') throw new AppError(409, 'Examination already submitted');
  if (a.sessionId !== sessionId) throw new AppError(409, 'This examination was continued on another device');
  if (Date.now() > a.deadlineAt.getTime() + GRACE_MS) throw new AppError(409, 'Time is over');
  return { saved: false, stale: true, serverNow: new Date() }; // older sequence ignored
};

exports.submit = async (userId, id, auto = false) => {
  const session = await mongoose.startSession(); let out;
  try {
    await session.withTransaction(async () => {
      const a = await ExamAttempt.findOneAndUpdate({ _id: id, userId, status: 'in_progress' },
        { status: auto ? 'auto_submitted' : 'submitted', submittedAt: new Date() }, { returnDocument: 'after', session });
      if (!a) { out = { alreadySubmitted: true }; return; } // idempotent: second submit is a no-op
      const bp = a.blueprintSnapshot || {}, perItem = [], tp = new Map(), nb = [];
      let total = 0, obtained = 0, pending = 0, correct = 0, incorrect = 0, unanswered = 0; const sections = {};
      for (const it of a.items) {
        const s = it.snapshot, value = a.responses.get(String(it.position))?.value;
        const m = markItem(s, value, bp.negativeMarking);
        perItem.push({ position: it.position, ...m });
        total += s.marks; const sec = (sections[s.section] ||= { total: 0, obtained: 0, pending: 0 }); sec.total += s.marks;
        if (m.outcome === 'pending') { pending += s.marks; sec.pending += s.marks; continue; }
        obtained += m.awarded; sec.obtained += m.awarded;
        if (m.outcome === 'correct') correct++; else if (m.outcome === 'unanswered') unanswered++; else incorrect++;
        if (s.type === 'descriptive') continue; // unanswered DQs don't feed topic accuracy
        const t = tp.get(String(s.topicId)) || { s, attempted: 0, correct: 0, avail: 0, got: 0 };
        t.attempted++; t.correct += m.outcome === 'correct' ? 1 : 0; t.avail += s.marks; t.got += Math.max(0, m.awarded);
        tp.set(String(s.topicId), t);
        if (m.outcome !== 'unanswered') nb.push({ s, it, value, outcome: m.outcome }); // notebook holds wrong answers, not blanks
      }
      const percent = total ? +(100 * obtained / total).toFixed(2) : 0, passPercent = bp.passPercent ?? 50;
      await Result.create([{ attemptId: a._id, userId, subjectId: a.subjectId, mode: a.mode, title: a.title, submittedAt: a.submittedAt,
        timeTakenSeconds: Math.max(0, Math.round((Math.min(a.submittedAt, a.deadlineAt) - a.startedAt) / 1000)),
        totalMarks: total, obtained: +obtained.toFixed(2), percent, correct, incorrect, unanswered, pendingMarks: pending, passPercent,
        passStatus: pending ? 'pending' : percent >= passPercent ? 'pass' : 'fail', sections, perItem }], { session });
      await TopicPerformance.bulkWrite([...tp.values()].map(t => ({ updateOne: {
        filter: { userId, topicId: t.s.topicId }, upsert: true,
        update: { $set: { subjectId: t.s.subjectId, chapterId: t.s.chapterId, lastAttemptAt: a.submittedAt },
          $inc: { attempted: t.attempted, correct: t.correct, marksAvailable: t.avail, marksObtained: t.got }, $push: { attemptIds: a._id } } } })), { session });
      const ops = [];
      for (const n of nb) {
        const h = { attemptId: a._id, response: n.value ?? null, outcome: n.outcome, at: a.submittedAt };
        if (n.outcome === 'correct') ops.push({ updateOne: { filter: { userId, questionId: n.it.questionId }, update: { $set: { status: 'resolved' }, $push: { history: h } } } });
        else ops.push({ updateOne: { filter: { userId, questionId: n.it.questionId }, upsert: true, update: {
          $set: { status: 'open', snapshot: n.s, subjectId: n.s.subjectId, chapterId: n.s.chapterId, topicId: n.s.topicId },
          $inc: { wrongCount: 1 }, $push: { history: h } } } });
      }
      if (ops.length) await Notebook.bulkWrite(ops, { session });
      out = { submitted: true, attemptId: a._id };
    });
  } finally { await session.endSession(); }
  return out;
};

exports.selfAssess = async (userId, id, position, pointIdx) => { // DQ marking against the rubric
  const a = await own(userId, id); const it = a.items.find(i => i.position === position);
  if (!it || it.snapshot.type !== 'descriptive') throw new AppError(400, 'Not a descriptive question');
  const r = await Result.findOne({ attemptId: a._id, userId });
  const pi = r?.perItem.find(p => p.position === position);
  if (!pi || pi.outcome !== 'pending') throw new AppError(409, 'Already assessed or unanswered');
  const rubric = it.snapshot.answerKey.rubric;
  const awarded = [...new Set(pointIdx)].filter(i => rubric[i]).reduce((s, i) => s + rubric[i].marks, 0);
  pi.awarded = awarded; pi.outcome = awarded === it.snapshot.marks ? 'correct' : awarded ? 'partial' : 'incorrect';
  r.obtained += awarded; r.pendingMarks -= it.snapshot.marks; r.sections[it.snapshot.section].obtained += awarded;
  r.sections[it.snapshot.section].pending -= it.snapshot.marks; r.markModified('sections');
  r.percent = +(100 * r.obtained / r.totalMarks).toFixed(2);
  if (pi.outcome === 'correct') r.correct++; else r.incorrect++;
  if (!r.pendingMarks) r.passStatus = r.percent >= r.passPercent ? 'pass' : 'fail';
  await r.save(); return { awarded, selfAssessed: true, result: r };
};

exports.review = async (userId, id) => {
  const a = await own(userId, id);
  if (a.status === 'in_progress') throw new AppError(403, 'Answers are available after submission');
  const r = await Result.findOne({ attemptId: a._id }).lean();
  const marks = new Map(r.perItem.map(p => [p.position, p]));
  const bm = new Set((await Bookmark.find({ userId, questionId: { $in: a.items.map(i => i.questionId) } })).map(b => String(b.questionId)));
  return { result: r, items: a.items.map(it => ({ ...publicItem(it), questionId: it.questionId, bookmarked: bm.has(String(it.questionId)),
    yourAnswer: a.responses.get(String(it.position))?.value ?? null, ...marks.get(it.position),
    correctAnswer: it.snapshot.answerKey, explanation: it.snapshot.explanation, modelAnswer: it.snapshot.modelAnswer,
    workingSteps: it.snapshot.workingSteps, whyWrong: it.snapshot.whyWrong, chapterId: it.snapshot.chapterId, topicId: it.snapshot.topicId,
    label: it.snapshot.origin === 'licensed' ? null : 'Simulator practice question – not an ICMA past-paper question' })) };
};

exports.sweepExpired = async () => { // closed browsers: submit once the deadline + grace passes
  const due = await ExamAttempt.find({ status: 'in_progress', deadlineAt: { $lt: new Date(Date.now() - GRACE_MS) } }).select('userId').limit(100);
  for (const a of due) await exports.submit(a.userId, a._id, true).catch(e => console.error('auto-submit', a._id, e.message));
};
