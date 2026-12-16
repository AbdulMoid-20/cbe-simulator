const router = require('express').Router();
const mongoose = require('mongoose');
const { requireAuth } = require('../middleware/auth');
const { Result, TopicPerformance, Notebook, Bookmark } = require('../models/progress');
const { Topic, Chapter, Subject } = require('../models/syllabus');
const Question = require('../models/Question');
const AppError = require('../utils/AppError');
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const MIN_SAMPLE = 8; // configurable: below this a topic shows "Not enough data"
const classify = p => p >= 85 ? 'Excellent' : p >= 70 ? 'Good' : p >= 50 ? 'Needs Improvement' : 'Weak';
router.use(requireAuth);
const uid = req => new mongoose.Types.ObjectId(req.user.id);

router.get('/dashboard', wrap(async (req, res) => {
  const [agg] = await Result.aggregate([{ $match: { userId: uid(req) } }, { $group: { _id: null, exams: { $sum: 1 },
    avg: { $avg: '$percent' }, best: { $max: '$percent' }, correct: { $sum: '$correct' }, incorrect: { $sum: '$incorrect' },
    unanswered: { $sum: '$unanswered' }, time: { $sum: '$timeTakenSeconds' } } }]);
  const recent = await Result.find({ userId: req.user.id }).sort('-submittedAt').limit(5).select('-perItem').lean();
  const q = agg ? agg.correct + agg.incorrect + agg.unanswered : 0;
  res.json({ subjects: await Subject.countDocuments({ isActive: true, level: 'OL-1' }), examsAttempted: agg?.exams || 0,
    questionsAttempted: q, averagePercent: agg ? +agg.avg.toFixed(1) : null, highestPercent: agg?.best ?? null,
    accuracy: agg && agg.correct + agg.incorrect ? +(100 * agg.correct / (agg.correct + agg.incorrect)).toFixed(1) : null,
    studySeconds: agg?.time || 0, recent });
}));

router.get('/history', wrap(async (req, res) => {
  const f = { userId: req.user.id }; if (req.query.mode) f.mode = req.query.mode;
  if (req.query.subjectId) f.subjectId = req.query.subjectId; if (req.query.q) f.title = { $regex: req.query.q.replace(/[.*+?^${}()|[\]\\]/g, ''), $options: 'i' };
  res.json(await Result.find(f).sort('-submittedAt').select('-perItem').limit(200).lean());
}));

router.get('/performance', wrap(async (req, res) => { // topic/chapter accuracy + score progression
  const f = { userId: req.user.id }; if (req.query.subjectId) f.subjectId = req.query.subjectId;
  const rf = { ...f }; if (req.query.mode) rf.mode = req.query.mode;
  if (req.query.from || req.query.to) rf.submittedAt = { ...(req.query.from && { $gte: new Date(req.query.from) }), ...(req.query.to && { $lte: new Date(req.query.to) }) };
  const [tp, results] = await Promise.all([TopicPerformance.find(f).lean(), Result.find(rf).sort('submittedAt').select('title mode percent submittedAt timeTakenSeconds correct incorrect').lean()]);
  const topics = await Topic.find({ _id: { $in: tp.map(t => t.topicId) } }).select('title chapterId').lean();
  const chapters = await Chapter.find({ _id: { $in: tp.map(t => t.chapterId) } }).select('title number').lean();
  const tName = new Map(topics.map(t => [String(t._id), t.title])), cName = new Map(chapters.map(c => [String(c._id), c]));
  const rows = tp.map(t => { const pct = t.marksAvailable ? 100 * t.marksObtained / t.marksAvailable : 0;
    return { topicId: t.topicId, topic: tName.get(String(t.topicId)), chapterId: t.chapterId, chapter: cName.get(String(t.chapterId))?.title,
      attempted: t.attempted, correct: t.correct, accuracy: +pct.toFixed(1), status: t.attempted >= MIN_SAMPLE ? classify(pct) : 'Not enough data' }; });
  const byCh = {}; for (const r of tp) { const c = (byCh[r.chapterId] ||= { chapterId: r.chapterId, chapter: cName.get(String(r.chapterId))?.title, avail: 0, got: 0, attempted: 0 }); c.avail += r.marksAvailable; c.got += r.marksObtained; c.attempted += r.attempted; }
  res.json({ minSample: MIN_SAMPLE, topics: rows, chapters: Object.values(byCh).map(c => ({ ...c, accuracy: c.avail ? +(100 * c.got / c.avail).toFixed(1) : 0 })), progression: results });
}));

router.get('/weak-areas', wrap(async (req, res) => {
  const tp = await TopicPerformance.find({ userId: req.user.id, attempted: { $gte: MIN_SAMPLE } }).lean();
  const ranked = tp.map(t => ({ ...t, accuracy: t.marksAvailable ? 100 * t.marksObtained / t.marksAvailable : 0 }))
    .filter(t => t.accuracy < 70).sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);
  const topics = await Topic.find({ _id: { $in: ranked.map(r => r.topicId) } }).lean();
  const open = await Notebook.aggregate([{ $match: { userId: uid(req), status: 'open', topicId: { $in: ranked.map(r => r.topicId) } } }, { $group: { _id: '$topicId', n: { $sum: 1 }, repeated: { $sum: { $cond: [{ $gt: ['$wrongCount', 1] }, 1, 0] } } } }]);
  const om = new Map(open.map(o => [String(o._id), o]));
  res.json({ minSample: MIN_SAMPLE, weak: ranked.map(r => { const o = om.get(String(r.topicId));
    return { topicId: r.topicId, chapterId: r.chapterId, subjectId: r.subjectId, topic: topics.find(t => String(t._id) === String(r.topicId))?.title,
      accuracy: +r.accuracy.toFixed(1), status: classify(r.accuracy), attempted: r.attempted, openMistakes: o?.n || 0, repeatedMistakes: o?.repeated || 0,
      recommendations: [o?.n && `Retry your ${o.n} open incorrect question(s) in this topic`, 'Review the model answers for this topic',
        'Take a topic-wise test once revised'].filter(Boolean) }; }) });
}));

router.get('/notebook', wrap(async (req, res) => {
  const f = { userId: req.user.id }; for (const k of ['subjectId', 'chapterId', 'topicId', 'status']) if (req.query[k]) f[k] = req.query[k];
  if (req.query.repeated) f.wrongCount = { $gt: 1 };
  if (req.query.q) f['snapshot.stem'] = { $regex: req.query.q.replace(/[.*+?^${}()|[\]\\]/g, ''), $options: 'i' };
  res.json(await Notebook.find(f).sort('-updatedAt').limit(200).lean());
}));
router.patch('/notebook/:id', wrap(async (req, res) => {
  if (!['open', 'understood'].includes(req.body.status)) throw new AppError(400, 'Status must be open or understood');
  const n = await Notebook.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, { status: req.body.status }, { returnDocument: 'after' });
  if (!n) throw new AppError(404, 'Not found'); res.json({ _id: n._id, status: n.status });
}));

router.get('/bookmarks', wrap(async (req, res) => {
  const f = { userId: req.user.id }; for (const k of ['subjectId', 'chapterId']) if (req.query[k]) f[k] = req.query[k];
  const bm = await Bookmark.find(f).sort('-createdAt').lean();
  const qs = await Question.find({ _id: { $in: bm.map(b => b.questionId) } }).select('stem type section difficulty').lean();
  const qm = new Map(qs.map(q => [String(q._id), q])); res.json(bm.map(b => ({ ...b, question: qm.get(String(b.questionId)) || null })));
}));
router.post('/bookmarks', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.body.questionId)) throw new AppError(400, 'Invalid question');
  const q = await Question.findById(req.body.questionId).select('subjectId chapterId topicId');
  if (!q) throw new AppError(404, 'Question not found');
  await Bookmark.updateOne({ userId: req.user.id, questionId: q._id }, { $setOnInsert: { subjectId: q.subjectId, chapterId: q.chapterId, topicId: q.topicId }, $set: { note: req.body.note } }, { upsert: true });
  res.status(201).json({ ok: true });
}));
router.delete('/bookmarks/:questionId', wrap(async (req, res) => {
  await Bookmark.deleteOne({ userId: req.user.id, questionId: req.params.questionId }); res.json({ ok: true });
}));
module.exports = router;
