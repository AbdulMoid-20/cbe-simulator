const { Schema, model } = require('mongoose');
const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'reviewer', 'admin'], default: 'student', index: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  lastLoginAt: Date,
}, { timestamps: true });
userSchema.set('toJSON', { transform: (_d, r) => { delete r.passwordHash; delete r.__v; return r; } });
module.exports = model('User', userSchema);
