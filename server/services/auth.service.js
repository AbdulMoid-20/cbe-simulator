const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { RefreshToken, PasswordReset } = require('../models/tokens');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { sendMail } = require('../utils/mailer');

const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5x9vB8kQ0Y7e7yQ8m0r8bqzv5yQwJ5a';

async function issueTokens(user, { remember = false, familyId = crypto.randomUUID() } = {}) {
  const access = jwt.sign({ sub: String(user._id), role: user.role }, env.accessSecret, { expiresIn: env.accessTtlSec });
  const refresh = crypto.randomBytes(48).toString('hex');
  const days = remember ? env.refreshRememberDays : env.refreshTtlDays;
  const expiresAt = new Date(Date.now() + days * 864e5);
  await RefreshToken.create({ userId: user._id, tokenHash: sha(refresh), familyId, remember, expiresAt });
  return { access, refresh, refreshExpires: expiresAt, remember };
}

exports.register = async ({ fullName, email, password, icmaRegNo }) => {
  if (await User.exists({ email })) throw new AppError(409, 'An account with this email already exists');
  const user = await User.create({ email, passwordHash: await bcrypt.hash(password, 12) });
  try { await StudentProfile.create({ userId: user._id, fullName, icmaRegNo: icmaRegNo || undefined }); }
  catch (e) { await User.deleteOne({ _id: user._id }); throw e; }
  return user;
};

exports.login = async ({ email, password, rememberMe }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH); // constant-time path
  if (!user || !ok) throw new AppError(401, 'Incorrect email or password');
  if (user.status !== 'active') throw new AppError(403, 'Account suspended');
  user.lastLoginAt = new Date(); await user.save();
  return { user, tokens: await issueTokens(user, { remember: !!rememberMe }) };
};

exports.refresh = async raw => {
  if (!raw) throw new AppError(401, 'Not authenticated');
  const doc = await RefreshToken.findOne({ tokenHash: sha(raw) });
  if (!doc || doc.expiresAt < new Date()) throw new AppError(401, 'Session expired');
  if (doc.revokedAt) { // replayed token: revoke the whole family
    await RefreshToken.updateMany({ familyId: doc.familyId }, { revokedAt: new Date() });
    throw new AppError(401, 'Session revoked');
  }
  const user = await User.findById(doc.userId);
  if (!user || user.status !== 'active') throw new AppError(401, 'Not authenticated');
  doc.revokedAt = new Date(); await doc.save();
  return issueTokens(user, { remember: doc.remember, familyId: doc.familyId });
};

exports.logout = async raw => {
  if (!raw) return;
  const doc = await RefreshToken.findOne({ tokenHash: sha(raw) });
  if (doc) await RefreshToken.updateMany({ familyId: doc.familyId }, { revokedAt: new Date() });
};

exports.forgotPassword = async email => {
  const user = await User.findOne({ email });
  if (!user) return; // same response either way: no account enumeration
  const token = crypto.randomBytes(32).toString('hex');
  await PasswordReset.create({ userId: user._id, tokenHash: sha(token), expiresAt: new Date(Date.now() + env.resetTtlMin * 6e4) });
  await sendMail({ to: email, subject: 'Reset your ICMA CBE Simulator password',
    text: `Reset link (valid ${env.resetTtlMin} min): ${env.clientOrigin}/reset-password?token=${token}` });
};

exports.resetPassword = async ({ token, password }) => {
  const doc = await PasswordReset.findOneAndUpdate(
    { tokenHash: sha(token), usedAt: null, expiresAt: { $gt: new Date() } }, { usedAt: new Date() });
  if (!doc) throw new AppError(400, 'Reset link is invalid or has expired');
  await User.updateOne({ _id: doc.userId }, { passwordHash: await bcrypt.hash(password, 12) });
  await RefreshToken.updateMany({ userId: doc.userId, revokedAt: null }, { revokedAt: new Date() });
};

exports.me = async userId => {
  const [user, profile] = await Promise.all([User.findById(userId), StudentProfile.findOne({ userId })]);
  if (!user) throw new AppError(401, 'Not authenticated');
  return { user, profile };
};
