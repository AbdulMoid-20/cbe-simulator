const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const s = require('../validators/auth.schemas');
const auth = require('../services/auth.service');
const env = require('../config/env');
const AuditLog = require('../models/AuditLog');

const limiter = rateLimit({ windowMs: 15 * 6e4, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' } });
const base = { httpOnly: true, secure: env.isProd, sameSite: 'lax' };
const REFRESH_PATH = '/api/v1/auth';
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

function setCookies(res, t) {
  res.cookie('access_token', t.access, { ...base, path: '/', maxAge: env.accessTtlSec * 1000 });
  res.cookie('refresh_token', t.refresh, { ...base, path: REFRESH_PATH,
    ...(t.remember ? { expires: t.refreshExpires } : {}) }); // session cookie unless "Remember me"
}
function clearCookies(res) {
  res.clearCookie('access_token', { ...base, path: '/' });
  res.clearCookie('refresh_token', { ...base, path: REFRESH_PATH });
}

router.post('/register', limiter, validate(s.register), wrap(async (req, res) => {
  await auth.register(req.body);
  res.status(201).json({ message: 'Account created. Please log in.' });
}));
router.post('/login', limiter, validate(s.login), wrap(async (req, res) => {
  const { user, tokens } = await auth.login(req.body);
  if (user.role !== 'student') AuditLog.create({ actorId: user._id, action: 'auth:login', entity: 'User', entityId: user._id }).catch(() => {});
  setCookies(res, tokens); res.json({ user });
}));
router.post('/refresh', wrap(async (req, res) => {
  try { setCookies(res, await auth.refresh(req.cookies.refresh_token)); res.json({ ok: true }); }
  catch (e) { clearCookies(res); throw e; }
}));
router.post('/logout', wrap(async (req, res) => {
  await auth.logout(req.cookies.refresh_token); clearCookies(res); res.json({ ok: true });
}));
router.post('/forgot-password', limiter, validate(s.forgot), wrap(async (req, res) => {
  await auth.forgotPassword(req.body.email);
  res.json({ message: 'If that email is registered, a reset link has been sent.' });
}));
router.post('/reset-password', limiter, validate(s.reset), wrap(async (req, res) => {
  await auth.resetPassword(req.body); clearCookies(res);
  res.json({ message: 'Password updated. Please log in.' });
}));
router.get('/me', requireAuth, wrap(async (req, res) => res.json(await auth.me(req.user.id))));

module.exports = router;
