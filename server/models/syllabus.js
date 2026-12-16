const { Schema, model } = require('mongoose');
const Id = Schema.Types.ObjectId;
const Subject = model('Subject', new Schema({
  code: { type: String, required: true }, title: { type: String, required: true },
  level: { type: String, default: 'OL-1' }, studyScheme: { type: String, required: true },
  parts: [{ code: String, title: String, weightPercent: Number, weightVerified: Boolean }],
  order: Number, isActive: { type: Boolean, default: true }, source: String,
}, { timestamps: true }).index({ code: 1, studyScheme: 1 }, { unique: true }));
const Chapter = model('Chapter', new Schema({
  subjectId: { type: Id, ref: 'Subject', required: true, index: true },
  part: String, number: Number, title: String, order: Number,
}, { timestamps: true }).index({ subjectId: 1, number: 1 }, { unique: true }));
const Topic = model('Topic', new Schema({
  subjectId: { type: Id, ref: 'Subject', required: true, index: true },
  chapterId: { type: Id, ref: 'Chapter', required: true, index: true },
  parentTopicId: { type: Id, ref: 'Topic' }, title: String, order: Number,
}, { timestamps: true }).index({ chapterId: 1, title: 1 }, { unique: true }));
const LearningOutcome = model('LearningOutcome', new Schema({
  subjectId: { type: Id, ref: 'Subject', required: true, index: true },
  text: String, order: Number, chapterIds: [{ type: Id, ref: 'Chapter' }],
}, { timestamps: true }).index({ subjectId: 1, order: 1 }, { unique: true }));
module.exports = { Subject, Chapter, Topic, LearningOutcome };
