const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { RefreshToken } = require('../models/tokens');
const { reset } = require('../validators/auth.schemas');
const AppError = require('../utils/AppError');
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
router.use(requireAuth);
router.patch('/', validate(z.object({ fullName: z.string().trim().min(2).max(100), icmaRegNo: z.string().trim().max(30).optional().or(z.literal('')) })),
  wrap(async (req, res) => res.json(await StudentProfile.findOneAndUpdate({ userId: req.user.id }, { $set: req.body }, { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }))));
const pw = reset.innerType().shape.password; // same strength rules as registration
router.post('/password', validate(z.object({ currentPassword: z.string().min(1), newPassword: pw })), wrap(async (req, res) => {
  const u = await User.findById(req.user.id).select('+passwordHash');
  if (!u || !(await bcrypt.compare(req.body.currentPassword, u.passwordHash))) throw new AppError(400, 'Current password is incorrect');
  u.passwordHash = await bcrypt.hash(req.body.newPassword, 12); await u.save();
  await RefreshToken.updateMany({ userId: u._id, revokedAt: null, }, { revokedAt: new Date() }); // sign out other devices
  res.json({ message: 'Password changed. Other devices have been signed out.' });
}));
module.exports = router;
