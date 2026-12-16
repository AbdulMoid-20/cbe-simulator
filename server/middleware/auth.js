const jwt = require('jsonwebtoken');
const { accessSecret } = require('../config/env');
const AppError = require('../utils/AppError');
exports.requireAuth = (req, _res, next) => {
  const token = req.cookies?.access_token;
  if (!token) return next(new AppError(401, 'Not authenticated'));
  try {
    const p = jwt.verify(token, accessSecret);
    req.user = { id: p.sub, role: p.role }; next();
  } catch { next(new AppError(401, 'Session expired')); }
};
exports.requireRole = (...roles) => (req, _res, next) =>
  roles.includes(req.user?.role) ? next() : next(new AppError(403, 'Forbidden'));
