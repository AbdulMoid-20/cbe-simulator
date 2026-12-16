// Idempotent: safe to re-run; updates titles/order without duplicating records.
const mongoose = require('mongoose');
const connectDb = require('../server/config/db');
const { Subject, Chapter, Topic, LearningOutcome } = require('../server/models/syllabus');
const ExamBlueprint = require('../server/models/ExamBlueprint');
const data = require('../server/seed/o1.syllabus');
const up = (M, filter, doc) => M.findOneAndUpdate(filter, { $set: doc }, { upsert: true, returnDocument: 'after' });

(async () => {
  await connectDb();
  const { code, studyScheme } = data.subject;
  const subject = await up(Subject, { code, studyScheme }, data.subject);
  const chapterIds = {};
  for (const [i, [part, title, topics]] of data.chapters.entries()) {
    const ch = await up(Chapter, { subjectId: subject._id, number: i + 1 }, { part, title, order: i + 1 });
    chapterIds[i + 1] = ch._id;
    for (const [j, t] of topics.entries())
      await up(Topic, { chapterId: ch._id, title: t }, { subjectId: subject._id, order: j + 1 });
  }
  for (const [i, [text, chs]] of data.outcomes.entries())
    await up(LearningOutcome, { subjectId: subject._id, order: i + 1 }, { text, chapterIds: chs.map(n => chapterIds[n]) });
  await up(ExamBlueprint, { subjectId: subject._id, mode: data.blueprint.mode }, data.blueprint);
  console.log(`Seeded ${code}: ${data.chapters.length} chapters, ${await Topic.countDocuments({ subjectId: subject._id })} topics, ${data.outcomes.length} outcomes, blueprint.`);
  await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });
