const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const s = require('../validators/question.schemas');
const Question = require('../models/Question');
const { Topic, Chapter } = require('../models/syllabus');
const AuditLog = require('../models/AuditLog');
const AppError = require('../utils/AppError');
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const audit = (req, action, id, before, after) => AuditLog.create({ actorId: req.user.id, action, entity: 'Question', entityId: id, before, after });

// Allowed workflow moves; publishing is admin-only.
const FLOW = { draft: ['in_review'], in_review: ['approved', 'rejected', 'draft'], approved: ['published', 'in_review'],
  published: ['in_review'], rejected: ['draft'] };

router.use(requireAuth, requireRole('admin', 'reviewer'));

async function checkMapping(b) {
  const [ch, tp] = await Promise.all([Chapter.findById(b.chapterId), Topic.findById(b.topicId)]);
  if (!ch || String(ch.subjectId) !== b.subjectId) throw new AppError(400, 'Chapter does not belong to subject');
  if (!tp || String(tp.chapterId) !== b.chapterId) throw new AppError(400, 'Topic does not belong to chapter');
}

router.get('/', wrap(async (req, res) => {
  const { subjectId, chapterId, topicId, status, section, difficulty, page = 1 } = req.query;
  const f = Object.fromEntries(Object.entries({ subjectId, chapterId, topicId, status, section, difficulty }).filter(([, v]) => v));
  const limit = 50, skip = (Math.max(1, +page) - 1) * limit;
  const [items, total] = await Promise.all([Question.find(f).sort('-updatedAt').skip(skip).limit(limit).lean(), Question.countDocuments(f)]);
  res.json({ items, total, page: +page, pages: Math.ceil(total / limit) });
}));
router.get('/:id', wrap(async (req, res) => {
  const q = await Question.findById(req.params.id).select('+answerKey').lean();
  if (!q) throw new AppError(404, 'Question not found'); res.json(q);
}));
router.post('/', validate(s.create), wrap(async (req, res) => {
  await checkMapping(req.body);
  const q = await Question.create({ ...req.body, status: 'draft', createdBy: req.user.id });
  await audit(req, 'create', q._id, null, { status: 'draft' }); res.status(201).json({ _id: q._id });
}));
router.put('/:id', validate(s.update), wrap(async (req, res) => {
  await checkMapping(req.body);
  const q = await Question.findById(req.params.id).select('+answerKey');
  if (!q) throw new AppError(404, 'Question not found');
  const before = q.toObject();
  // Editing approved/published content sends it back for review; past attempts keep their own snapshots.
  const status = ['approved', 'published'].includes(q.status) ? 'in_review' : q.status;
  q.set({ ...req.body, status, version: q.version + 1, reviewedBy: undefined, reviewedAt: undefined });
  await q.save(); await audit(req, 'update', q._id, before, q.toObject());
  res.json({ _id: q._id, status: q.status, version: q.version });
}));
router.post('/:id/transition', validate(s.transition), wrap(async (req, res) => {
  const { to, note } = req.body;
  const q = await Question.findById(req.params.id);
  if (!q) throw new AppError(404, 'Question not found');
  if (!FLOW[q.status].includes(to)) throw new AppError(409, `Cannot move from ${q.status} to ${to}`);
  if (to === 'published' && req.user.role !== 'admin') throw new AppError(403, 'Only admins can publish');
  const from = q.status;
  q.status = to; q.reviewNote = note;
  if (to === 'approved') { q.reviewedBy = req.user.id; q.reviewedAt = new Date(); }
  await q.save(); await audit(req, `transition:${from}->${to}`, q._id, { status: from }, { status: to, note });
  res.json({ _id: q._id, status: q.status });
}));
router.delete('/:id', requireRole('admin'), wrap(async (req, res) => {
  const q = await Question.findById(req.params.id).select('+answerKey');
  if (!q) throw new AppError(404, 'Question not found');
  if (q.status === 'published') throw new AppError(409, 'Unpublish before deleting');
  await q.deleteOne(); await audit(req, 'delete', q._id, q.toObject(), null); res.json({ ok: true });
}));
module.exports = router;
