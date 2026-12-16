const router = require('express').Router();
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const s = require('../validators/exam.schemas');
const exam = require('../services/exam.service');
const ExamAttempt = require('../models/ExamAttempt');
const { Result } = require('../models/progress');
const AppError = require('../utils/AppError');
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
router.use(requireAuth);
router.post('/', validate(s.create), wrap(async (req, res) => res.status(201).json(await exam.createAttempt(req.user.id, req.body))));
router.get('/active', wrap(async (req, res) => res.json(await ExamAttempt.find({ userId: req.user.id, status: 'in_progress' }).select('title mode deadlineAt subjectId').lean())));
router.get('/:id', wrap(async (req, res) => res.json(await exam.getAttempt(req.user.id, req.params.id))));
router.post('/:id/claim', wrap(async (req, res) => res.json(await exam.claimSession(req.user.id, req.params.id))));
router.patch('/:id/responses', validate(s.save), wrap(async (req, res) => res.json(await exam.saveResponses(req.user.id, req.params.id, req.body))));
router.post('/:id/submit', wrap(async (req, res) => {
  const a = require('mongoose').isValidObjectId(req.params.id) && await ExamAttempt.exists({ _id: req.params.id, userId: req.user.id });
  if (!a) throw new AppError(404, 'Attempt not found');
  res.json(await exam.submit(req.user.id, req.params.id, false));
}));
router.get('/:id/result', wrap(async (req, res) => {
  const r = await Result.findOne({ attemptId: req.params.id, userId: req.user.id }).lean();
  if (!r) throw new AppError(404, 'Result not available'); res.json(r);
}));
router.get('/:id/review', wrap(async (req, res) => res.json(await exam.review(req.user.id, req.params.id))));
router.post('/:id/self-assess', validate(s.selfAssess), wrap(async (req, res) =>
  res.json(await exam.selfAssess(req.user.id, req.params.id, req.body.position, req.body.points))));
module.exports = router;
