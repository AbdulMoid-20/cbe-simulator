const { Schema, model } = require('mongoose');
module.exports = model('StudentProfile', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  fullName: { type: String, required: true, trim: true },
  icmaRegNo: { type: String, trim: true },
  level: { type: String, enum: ['OL-1'], default: 'OL-1' },
  totalStudySeconds: { type: Number, default: 0 },
}, { timestamps: true }));
