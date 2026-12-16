const { Schema, model } = require('mongoose');
// Refresh tokens are stored hashed; a family is revoked if a used token is replayed.
const RefreshToken = model('RefreshToken', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  familyId: { type: String, required: true, index: true },
  remember: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: Date,
}));
const PasswordReset = model('PasswordReset', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  usedAt: Date,
}));
module.exports = { RefreshToken, PasswordReset };
