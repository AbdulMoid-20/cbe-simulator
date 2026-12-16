const { Schema, model } = require('mongoose');
const Id = Schema.Types.ObjectId;
const TYPES = ['mcq_single', 'mcq_multi', 'true_false', 'numerical', 'matching', 'journal_entry', 'descriptive'];
const STATUSES = ['draft', 'in_review', 'approved', 'published', 'rejected'];
const q = new Schema({
  subjectId: { type: Id, ref: 'Subject', required: true }, chapterId: { type: Id, ref: 'Chapter', required: true },
  topicId: { type: Id, ref: 'Topic', required: true }, learningOutcomeId: { type: Id, ref: 'LearningOutcome' },
  section: { type: String, enum: ['MCQ', 'DQ', 'NAQ'], required: true },
  type: { type: String, enum: TYPES, required: true },
  stem: { type: String, required: true }, tables: [Schema.Types.Mixed], scenarioId: { type: Id, ref: 'Scenario' },
  options: [{ key: String, text: String, _id: false }], lockOptionOrder: { type: Boolean, default: false },
  answerKey: { type: Schema.Types.Mixed, required: true, select: false }, // never sent to students pre-submission
  marks: { type: Number, required: true }, difficulty: { type: String, enum: ['easy', 'medium', 'difficult', 'exam'], required: true },
  explanation: String, modelAnswer: String, workingSteps: [String], whyWrong: { type: Map, of: String },
  origin: { type: String, enum: ['ai_draft', 'admin_authored', 'licensed'], required: true },
  sourceNote: String, status: { type: String, enum: STATUSES, default: 'draft' }, version: { type: Number, default: 1 },
  reviewedBy: { type: Id, ref: 'User' }, reviewedAt: Date, reviewNote: String, createdBy: { type: Id, ref: 'User' },
}, { timestamps: true });
q.index({ subjectId: 1, status: 1, section: 1, difficulty: 1 });
q.index({ topicId: 1, status: 1 });
module.exports = model('Question', q);
module.exports.TYPES = TYPES; module.exports.STATUSES = STATUSES;
