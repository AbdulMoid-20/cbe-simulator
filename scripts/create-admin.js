// Usage: node scripts/create-admin.js admin@example.com 'StrongPass#1' [admin|reviewer]
const bcrypt = require('bcryptjs'); const mongoose = require('mongoose');
const connectDb = require('../server/config/db'); const User = require('../server/models/User');
(async () => {
  const [email, password, role = 'admin'] = process.argv.slice(2);
  if (!email || !password) throw new Error('email and password required');
  await connectDb();
  await User.findOneAndUpdate({ email: email.toLowerCase() },
    { $set: { role, status: 'active', passwordHash: await bcrypt.hash(password, 12) } }, { upsert: true });
  console.log(`${role} ready: ${email}`); await mongoose.disconnect();
})().catch(e => { console.error(e.message); process.exit(1); });
