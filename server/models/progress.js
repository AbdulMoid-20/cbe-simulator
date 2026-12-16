const { Schema, model } = require('mongoose');
const Id = Schema.Types.ObjectId;
const Result = model('Result', new Schema({
  attemptId: { type: Id, ref: 'ExamAttempt', required: true, unique: true }, userId: { type: Id, required: true, index: true },
  subjectId: Id, mode: String, title: String, submittedAt: Date, timeTakenSeconds: Number,
  totalMarks: Number, obtained: Number, percent: Number, correct: Number, incorrect: Number, unanswered: Number,
  pendingMarks: Number, passPercent: Number, passStatus: { type: String, enum: ['pass', 'fail', 'pending'] },
  sections: Schema.Types.Mixed,
  perItem: [{ position: Number, awarded: Number, outcome: String, _id: false }], // outcome: correct|partial|incorrect|unanswered|pending
}, { timestamps: true }));
const TopicPerformance = model('TopicPerformance', new Schema({
  userId: { type: Id, required: true }, subjectId: Id, chapterId: Id, topicId: { type: Id, required: true },
  attempted: { type: Number, default: 0 }, correct: { type: Number, default: 0 },
  marksAvailable: { type: Number, default: 0 }, marksObtained: { type: Number, default: 0 },
  attemptIds: [Id], lastAttemptAt: Date,
}).index({ userId: 1, topicId: 1 }, { unique: true }));
const Notebook = model('IncorrectNotebook', new Schema({
  userId: { type: Id, required: true }, questionId: { type: Id, required: true }, subjectId: Id, chapterId: Id, topicId: Id,
  snapshot: Schema.Types.Mixed, wrongCount: { type: Number, default: 0 },
  status: { type: String, enum: ['open', 'understood', 'resolved'], default: 'open' },
  history: [{ attemptId: Id, response: Schema.Types.Mixed, outcome: String, at: Date, _id: false }],
}, { timestamps: true }).index({ userId: 1, questionId: 1 }, { unique: true }));
const Bookmark = model('Bookmark', new Schema({
  userId: { type: Id, required: true }, questionId: { type: Id, required: true }, subjectId: Id, chapterId: Id, topicId: Id, note: String,
}, { timestamps: true }).index({ userId: 1, questionId: 1 }, { unique: true }));
module.exports = { Result, TopicPerformance, Notebook, Bookmark };
