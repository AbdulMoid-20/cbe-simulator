exports.notFound = (_req, res) => res.status(404).json({ error: 'Not found' });
exports.errorHandler = (err, _req, res, _next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'Already exists' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Server error' : err.message, details: err.details });
};
