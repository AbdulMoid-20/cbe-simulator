const { Schema, model } = require('mongoose');
module.exports = model('ExamBlueprint', new Schema({
  subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
  mode: { type: String, enum: ['full_mock'], required: true },
  durationMinutes: Number, totalMarks: Number,
  sections: [{ section: String, count: Number, marksEach: Number, _id: false }],
  partWeights: Schema.Types.Mixed,
  passPercent: Number, negativeMarking: { enabled: Boolean, fraction: Number },
  verified: Schema.Types.Mixed, source: String, version: { type: Number, default: 1 },
}, { timestamps: true }).index({ subjectId: 1, mode: 1 }, { unique: true }));
