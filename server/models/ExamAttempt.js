const { Schema, model } = require('mongoose');
const Id = Schema.Types.ObjectId;
const a = new Schema({
  userId: { type: Id, ref: 'User', required: true }, subjectId: { type: Id, ref: 'Subject', required: true },
  mode: { type: String, enum: ['full_mock', 'chapter', 'topic', 'custom', 'revision'], required: true },
  title: String, config: Schema.Types.Mixed, blueprintSnapshot: Schema.Types.Mixed,
  status: { type: String, enum: ['in_progress', 'submitted', 'auto_submitted'], default: 'in_progress' },
  startedAt: { type: Date, default: Date.now }, deadlineAt: { type: Date, required: true }, submittedAt: Date,
  sessionId: String, lastSaveSeq: { type: Number, default: 0 }, lastSavedAt: Date, currentPosition: { type: Number, default: 0 },
  // Frozen copies: later edits to the bank never change this attempt.
  items: [{ position: Number, questionId: Id, snapshot: Schema.Types.Mixed, optionOrder: [String], _id: false }],
  responses: { type: Map, of: Schema.Types.Mixed, default: {} }, // position -> {value, flagged, visited}
}, { timestamps: true });
a.index({ userId: 1, status: 1 });
a.index({ userId: 1, subjectId: 1 }, { unique: true, partialFilterExpression: { status: 'in_progress' } });
a.index({ status: 1, deadlineAt: 1 });
module.exports = model('ExamAttempt', a);
