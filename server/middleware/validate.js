const AppError = require('../utils/AppError');
module.exports = schema => (req, _res, next) => {
  const r = schema.safeParse(req.body);
  if (!r.success) return next(new AppError(400, 'Validation failed', r.error.flatten().fieldErrors));
  req.body = r.data; next();
};
