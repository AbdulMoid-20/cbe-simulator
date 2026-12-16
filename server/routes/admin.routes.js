const router = require('express').Router();
const mongoose = require('mongoose');
const { z } = require('zod');
const { requireAuth, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { RefreshToken } = require('../models/tokens');
const { Result, TopicPerformance } = require('../models/progress');
const Question = require('../models/Question');
const { Subject, Topic, Chapter } = require('../models/syllabus');
const ExamBlueprint = require('../models/ExamBlueprint');
const AuditLog = require('../models/AuditLog');
const AppError = require('../utils/AppError');
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
router.use(requireAuth, requireRole('admin'));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '');

async function studentRows({ q, page = 1, limit = 50 }) {
  const match = { role: 'student' };
  if (q) { const ids = (await StudentProfile.find({ fullName: { $regex: esc(q), $options: 'i' } }).select('userId')).map(p => p.userId);
    match.$or = [{ email: { $regex: esc(q), $options: 'i' } }, { _id: { $in: ids } }]; }
  const [users, total] = await Promise.all([User.find(match).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(), User.countDocuments(match)]);
  const uids = users.map(u => u._id);
  const [profiles, stats] = await Promise.all([StudentProfile.find({ userId: { $in: uids } }).lean(),
    Result.aggregate([{ $match: { userId: { $in: uids } } }, { $group: { _id: '$userId', exams: { $sum: 1 }, avg: { $avg: '$percent' }, last: { $max: '$submittedAt' } } }])]);
  const pm = new Map(profiles.map(p => [String(p.userId), p])), sm = new Map(stats.map(s => [String(s._id), s]));
  // Only safe fields leave the server: never password hashes or tokens.
  return { total, pages: Math.ceil(total / limit), items: users.map(u => { const p = pm.get(String(u._id)), s = sm.get(String(u._id));
    return { _id: u._id, email: u.email, status: u.status, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt, fullName: p?.fullName, icmaRegNo: p?.icmaRegNo,
      exams: s?.exams || 0, averagePercent: s ? +s.avg.toFixed(1) : null, lastExamAt: s?.last || null }; }) };
}
router.get('/students', wrap(async (req, res) => res.json(await studentRows({ q: req.query.q, page: Math.max(1, +req.query.page || 1) }))));
router.get('/students.csv', wrap(async (req, res) => {
  const { items } = await studentRows({ q: req.query.q, limit: 10000 });
  const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Name', 'Email', 'ICMA reg no', 'Status', 'Registered', 'Exams', 'Average %', 'Last exam'],
    ...items.map(s => [s.fullName, s.email, s.icmaRegNo, s.status, s.createdAt?.toISOString().slice(0, 10), s.exams, s.averagePercent, s.lastExamAt?.toISOString().slice(0, 10)])];
  await AuditLog.create({ actorId: req.user.id, action: 'export:students', entity: 'User' });
  res.type('text/csv').attachment('icma-cbe-students.csv').send(rows.map(r => r.map(cell).join(',')).join('\n'));
}));
router.get('/students/:id', wrap(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError(404, 'Student not found');
  const u = await User.findOne({ _id: req.params.id, role: 'student' }).lean(); if (!u) throw new AppError(404, 'Student not found');
  const [profile, results] = await Promise.all([StudentProfile.findOne({ userId: u._id }).lean(), Result.find({ userId: u._id }).sort('-submittedAt').select('-perItem').lean()]);
  res.json({ user: { _id: u._id, email: u.email, status: u.status, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt }, profile, results });
}));
router.patch('/students/:id/status', validate(z.object({ status: z.enum(['active', 'suspended']) })), wrap(async (req, res) => {
  const u = await User.findOneAndUpdate({ _id: req.params.id, role: 'student' }, { status: req.body.status });
  if (!u) throw new AppError(404, 'Student not found');
  if (req.body.status === 'suspended') await RefreshToken.updateMany({ userId: u._id, revokedAt: null }, { revokedAt: new Date() });
  await AuditLog.create({ actorId: req.user.id, action: `status:${u.status}->${req.body.status}`, entity: 'User', entityId: u._id });
  res.json({ ok: true, status: req.body.status });
}));

const bpSchema = z.object({ durationMinutes: z.number().int().min(10).max(300),
  sections: z.array(z.object({ section: z.enum(['MCQ', 'DQ', 'NAQ']), count: z.number().int().min(0).max(100), marksEach: z.number().positive() })).min(1),
  partWeights: z.record(z.number().min(0).max(100)), passPercent: z.number().min(0).max(100),
  negativeMarking: z.object({ enabled: z.boolean(), fraction: z.number().min(0).max(1) }), verified: z.record(z.boolean()) })
  .refine(b => Object.values(b.partWeights).reduce((a, x) => a + x, 0) === 100, { path: ['partWeights'], message: 'Part weights must add up to 100' });
async function subjectFor(code) { const s = await Subject.findOne({ code: code.toUpperCase(), isActive: true }).sort('-createdAt'); if (!s) throw new AppError(404, 'Subject not found'); return s; }
router.get('/blueprints/:code', wrap(async (req, res) => res.json(await ExamBlueprint.findOne({ subjectId: (await subjectFor(req.params.code))._id, mode: 'full_mock' }).lean())));
router.put('/blueprints/:code', validate(bpSchema), wrap(async (req, res) => {
  const s = await subjectFor(req.params.code);
  const before = await ExamBlueprint.findOne({ subjectId: s._id, mode: 'full_mock' }).lean();
  const totalMarks = req.body.sections.reduce((a, x) => a + x.count * x.marksEach, 0);
  const after = await ExamBlueprint.findOneAndUpdate({ subjectId: s._id, mode: 'full_mock' },
    { $set: { ...req.body, totalMarks }, $inc: { version: 1 } }, { returnDocument: 'after', upsert: true }).lean();
  await AuditLog.create({ actorId: req.user.id, action: 'update', entity: 'ExamBlueprint', entityId: after._id, before, after });
  res.json(after); // only new attempts use it; attempts in progress keep their snapshot
}));
router.get('/audit-logs', wrap(async (req, res) => {
  const { entity, action, actorId, from, to } = req.query, page = Math.max(1, +req.query.page || 1), limit = 25, f = {};
  if (entity) f.entity = entity;
  if (action) f.action = { $regex: esc(action), $options: 'i' };
  if (actorId && mongoose.isValidObjectId(actorId)) f.actorId = actorId;
  if (from || to) f.createdAt = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(new Date(to).getTime() + 864e5) }) };
  const [items, total, entities] = await Promise.all([AuditLog.find(f).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('actorId', 'email role').lean(),
    AuditLog.countDocuments(f), AuditLog.distinct('entity')]);
  res.json({ items, total, pages: Math.ceil(total / limit), entities });
}));

router.get('/overview', wrap(async (req, res) => {
  const now = Date.now(), d7 = new Date(now - 7 * 864e5), d14 = new Date(now - 14 * 864e5), d30 = new Date(now - 30 * 864e5);
  const cnt = (c, v = 1) => ({ $sum: { $cond: [c, v, 0] } });
  const sub = await Subject.findOne({ code: 'O1', isActive: true }).sort('-createdAt');
  const [[st], [rs], perDay, dist, qAgg, weakRaw, perStudent, recentRaw, recentAudit, bp] = await Promise.all([
    User.aggregate([{ $match: { role: 'student' } }, { $group: { _id: null, total: { $sum: 1 }, active: cnt({ $eq: ['$status', 'active'] }), suspended: cnt({ $eq: ['$status', 'suspended'] }),
      new7: cnt({ $gte: ['$createdAt', d7] }), active7: cnt({ $gte: ['$lastLoginAt', d7] }) } }]),
    Result.aggregate([{ $group: { _id: null, total: { $sum: 1 }, avg: { $avg: '$percent' }, pass: cnt({ $eq: ['$passStatus', 'pass'] }),
      decided: cnt({ $in: ['$passStatus', ['pass', 'fail']] }), pending: cnt({ $eq: ['$passStatus', 'pending'] }) } }]),
    Result.aggregate([{ $match: { submittedAt: { $gte: d30 } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } }, n: { $sum: 1 }, avg: { $avg: '$percent' } } }]),
    Result.aggregate([{ $bucket: { groupBy: '$percent', boundaries: [0, 20, 40, 50, 60, 70, 80, 101], default: 'other', output: { n: { $sum: 1 } } } }]),
    Question.aggregate([{ $group: { _id: { status: '$status', section: '$section' }, n: { $sum: 1 } } }]),
    TopicPerformance.aggregate([{ $group: { _id: '$topicId', avail: { $sum: '$marksAvailable' }, got: { $sum: '$marksObtained' }, attempted: { $sum: '$attempted' }, students: { $addToSet: '$userId' } } },
      { $match: { attempted: { $gte: 5 } } }, { $addFields: { accuracy: { $multiply: [100, { $divide: ['$got', { $max: ['$avail', 1] }] }] } } }, { $sort: { accuracy: 1 } }, { $limit: 6 }]),
    Result.aggregate([{ $group: { _id: '$userId', exams: { $sum: 1 }, avg: { $avg: '$percent' }, last: { $max: '$submittedAt' } } }]),
    Result.find().sort('-submittedAt').limit(6).select('userId title percent passStatus submittedAt').lean(),
    AuditLog.find().sort('-createdAt').limit(6).populate('actorId', 'email').lean(),
    sub && ExamBlueprint.findOne({ subjectId: sub._id, mode: 'full_mock' }).lean()]);

  const dayMap = new Map(perDay.map(d => [d._id, d])), days = [];
  for (let i = 29; i >= 0; i--) { const k = new Date(now - i * 864e5).toISOString().slice(0, 10); days.push({ date: k, exams: dayMap.get(k)?.n || 0, avg: dayMap.get(k) ? +dayMap.get(k).avg.toFixed(1) : null }); }
  const labels = { 0: '0–19', 20: '20–39', 40: '40–49', 50: '50–59', 60: '60–69', 70: '70–79', 80: '80–100' }, dm = new Map(dist.map(d => [d._id, d.n]));
  const distribution = Object.entries(labels).map(([k, label]) => ({ label, students: dm.get(+k) || 0 }));
  const by = {}; for (const q of qAgg) { (by[q._id.status] ||= { total: 0 }); by[q._id.status].total += q.n; by[q._id.status][q._id.section] = q.n; }
  const published = by.published || {};
  const readiness = (bp?.sections || []).map(x => ({ section: x.section, need: x.count, have: published[x.section] || 0 }));
  const [topics, chapters] = await Promise.all([Topic.find({ _id: { $in: weakRaw.map(w => w._id) } }).lean(), Chapter.find().select('title number').lean()]);
  const cm = new Map(chapters.map(c => [String(c._id), c]));
  const weakTopics = weakRaw.map(w => { const t = topics.find(x => String(x._id) === String(w._id)); const c = cm.get(String(t?.chapterId));
    return { topic: t?.title, chapter: c && `${c.number}. ${c.title}`, accuracy: +w.accuracy.toFixed(1), attempted: w.attempted, students: w.students.length }; });
  const ids = [...new Set([...perStudent.map(p => p._id), ...recentRaw.map(r => r.userId)].map(String))];
  const names = new Map((await StudentProfile.find({ userId: { $in: ids } }).select('userId fullName').lean()).map(p => [String(p.userId), p.fullName]));
  const row = p => ({ id: p._id, name: names.get(String(p._id)) || 'Student', exams: p.exams, avg: +p.avg.toFixed(1), last: p.last });
  const topPerformers = perStudent.filter(p => p.exams >= 2).sort((a, b) => b.avg - a.avg).slice(0, 5).map(row);
  const mostActive = [...perStudent].sort((a, b) => b.exams - a.exams).slice(0, 5).map(row);
  const attention = perStudent.filter(p => (p.exams >= 2 && p.avg < 50) || p.last < d14).sort((a, b) => a.avg - b.avg).slice(0, 6)
    .map(p => ({ ...row(p), reason: p.exams >= 2 && p.avg < 50 ? 'Average below 50%' : 'No exam in 14 days' }));
  res.json({ students: st || { total: 0, active: 0, suspended: 0, new7: 0, active7: 0 },
    exams: { total: rs?.total || 0, avg: rs ? +rs.avg.toFixed(1) : null, passRate: rs?.decided ? +(100 * rs.pass / rs.decided).toFixed(1) : null, pending: rs?.pending || 0 },
    perDay: days, distribution, questions: { byStatus: by, readiness, pendingReview: by.in_review?.total || 0 }, weakTopics, topPerformers, mostActive, needsAttention: attention,
    recent: recentRaw.map(r => ({ ...r, name: names.get(String(r.userId)) || 'Student' })), recentAudit });
}));
module.exports = router;
