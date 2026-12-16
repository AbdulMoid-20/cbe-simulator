// The whole REST API (Express app in /server) runs behind this single route, so web and API deploy together.
import connectDb from '../../../server/config/db';
import app from '../../../server/app';

export const config = { api: { bodyParser: false, externalResolver: true } };

export default async function handler(req, res) {
  try { await connectDb(); }
  catch (e) { console.error('Database connection failed:', e.message); return res.status(503).json({ error: 'Service temporarily unavailable. Please try again.' }); }
  // Next fills req.query with its route params; let Express parse the real query string itself.
  try { Object.defineProperty(req, 'query', { value: undefined, writable: true, configurable: true }); } catch {}
  return new Promise(resolve => { res.on('close', resolve); app(req, res); });
}
