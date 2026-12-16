const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { clientOrigin } = require('./config/env');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1)); // Vercel puts one proxy in front of the function
app.use(helmet());
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.get('/api/v1/health', (_req, res) => res.json({ ok: true, serverNow: new Date().toISOString() }));
// Called by Vercel Cron (daily on the free plan) or any external scheduler: submits exams whose time has run out.
app.get('/api/v1/cron/sweep', async (req, res, next) => {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Unauthorized' });
    await require('./services/exam.service').sweepExpired(); res.json({ ok: true });
  } catch (e) { next(e); }
});
app.use('/api/v1/auth', require('./routes/auth.routes'));
app.use('/api/v1', require('./routes/syllabus.routes'));
app.use('/api/v1/attempts', require('./routes/attempts.routes'));
app.use('/api/v1/me/profile', require('./routes/profile.routes'));
app.use('/api/v1/me', require('./routes/me.routes'));
app.use('/api/v1/admin/questions', require('./routes/admin.questions.routes'));
app.use('/api/v1/admin', require('./routes/admin.routes'));
app.use(notFound);
app.use(errorHandler);
module.exports = app;
