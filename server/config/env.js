const path = require('path');
// Local development reads .env.local / .env; on Vercel the values come from project settings.
require('dotenv').config({ path: ['.env.local', '.env'].map(f => path.resolve(process.cwd(), f)) });
if (process.env.NEXT_PHASE !== 'phase-production-build') {
  for (const k of ['MONGO_URI', 'JWT_ACCESS_SECRET']) {
    if (!process.env[k]) throw new Error(`Missing environment variable ${k}`);
  }
}
module.exports = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGO_URI,
  accessSecret: process.env.JWT_ACCESS_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000'),
  isProd: process.env.NODE_ENV === 'production',
  accessTtlSec: 15 * 60,
  refreshTtlDays: 7,
  refreshRememberDays: 30,
  resetTtlMin: 30,
};
