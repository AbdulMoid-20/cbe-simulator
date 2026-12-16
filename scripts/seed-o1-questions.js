const mongoose = require('mongoose'); const connectDb = require('../server/config/db');
const { Subject, Chapter, Topic } = require('../server/models/syllabus'); const Question = require('../server/models/Question');
const { create } = require('../server/validators/question.schemas'); const data = [...require('../server/seed/o1.questions'), ...require('../server/seed/o1.questions.batch2')];
(async () => {
  await connectDb();
  const subject = await Subject.findOne({ code: 'O1', studyScheme: 'SS-2025' }); if (!subject) throw new Error('Run seed:o1 first');
  let n = 0;
  for (const d of data) {
    const ch = await Chapter.findOne({ subjectId: subject._id, number: d.ch });
    const tp = await Topic.findOne({ chapterId: ch._id }).sort('order').skip(d.topic);
    if (!tp) throw new Error(`No topic ${d.topic} in chapter ${d.ch}`);
    const doc = { subjectId: String(subject._id), chapterId: String(ch._id), topicId: String(tp._id), section: d.section, type: d.type,
      stem: d.stem, options: d.options?.map(([key, text]) => ({ key, text })), answerKey: d.answerKey, marks: d.marks, difficulty: d.difficulty,
      explanation: d.explanation, modelAnswer: d.modelAnswer, workingSteps: d.workingSteps, whyWrong: d.whyWrong,
      origin: 'ai_draft', sourceNote: 'Simulator practice question – not an ICMA past-paper question' };
    const v = create.safeParse(doc); if (!v.success) throw new Error(`Invalid seed question: ${d.stem.slice(0, 40)} ${JSON.stringify(v.error.flatten().fieldErrors)}`);
    const r = await Question.updateOne({ stem: d.stem }, { $setOnInsert: { ...v.data, status: 'in_review' } }, { upsert: true });
    n += r.upsertedCount;
  }
  console.log(`Inserted ${n} new demo questions (status in_review — approve them in the admin panel).`); await mongoose.disconnect();
})().catch(e => { console.error(e.message); process.exit(1); });
