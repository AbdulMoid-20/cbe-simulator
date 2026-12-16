const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const { Subject, Chapter, Topic, LearningOutcome } = require('../models/syllabus');
const ExamBlueprint = require('../models/ExamBlueprint');
const AppError = require('../utils/AppError');
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
router.use(requireAuth);
router.get('/subjects', wrap(async (_req, res) =>
  res.json(await Subject.find({ isActive: true, level: 'OL-1' }).sort('order').lean())));
router.get('/subjects/:code', wrap(async (req, res) => {
  const subject = await Subject.findOne({ code: req.params.code.toUpperCase(), isActive: true }).sort('-createdAt').lean();
  if (!subject) throw new AppError(404, 'Subject not found');
  const [chapters, topics, outcomes, blueprint] = await Promise.all([
    Chapter.find({ subjectId: subject._id }).sort('order').lean(),
    Topic.find({ subjectId: subject._id }).sort('order').lean(),
    LearningOutcome.find({ subjectId: subject._id }).sort('order').lean(),
    ExamBlueprint.findOne({ subjectId: subject._id, mode: 'full_mock' }).lean()]);
  const byCh = topics.reduce((m, t) => ((m[t.chapterId] ||= []).push(t), m), {});
  res.json({ subject, blueprint, outcomes, chapters: chapters.map(c => ({ ...c, topics: byCh[c._id] || [] })) });
}));
module.exports = router;
