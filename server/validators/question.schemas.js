const { z } = require('zod');
const oid = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const option = z.object({ key: z.string().min(1).max(3), text: z.string().min(1) });
const keys = {
  mcq_single: z.object({ correct: z.string() }),
  mcq_multi: z.object({ correct: z.array(z.string()).min(2), scoring: z.enum(['all_or_nothing', 'proportional']) }),
  true_false: z.object({ correct: z.enum(['T', 'F']) }),
  numerical: z.object({ value: z.number(), tolerance: z.number().min(0).default(0), tolType: z.enum(['abs', 'pct']).default('abs'), decimals: z.number().int().min(0).max(4).default(0), unit: z.string().optional() }),
  matching: z.object({ pairs: z.record(z.string()) }),
  journal_entry: z.object({ lines: z.array(z.object({ account: z.string(), side: z.enum(['Dr', 'Cr']), amount: z.number().positive() })).min(2), marksPerLine: z.number().positive() }),
  descriptive: z.object({ rubric: z.array(z.object({ point: z.string(), marks: z.number().positive() })).min(1) }),
};
const base = z.object({
  subjectId: oid, chapterId: oid, topicId: oid, learningOutcomeId: oid.optional(),
  section: z.enum(['MCQ', 'DQ', 'NAQ']), type: z.enum(Object.keys(keys)),
  stem: z.string().min(10), tables: z.array(z.any()).optional(), options: z.array(option).optional(),
  lockOptionOrder: z.boolean().optional(), answerKey: z.any(), marks: z.number().positive(),
  difficulty: z.enum(['easy', 'medium', 'difficult', 'exam']), explanation: z.string().min(10),
  modelAnswer: z.string().min(10), workingSteps: z.array(z.string()).optional(),
  whyWrong: z.record(z.string()).optional(), origin: z.enum(['ai_draft', 'admin_authored', 'licensed']), sourceNote: z.string().optional(),
});
function check(d, ctx) {
  const k = keys[d.type].safeParse(d.answerKey);
  if (!k.success) return ctx.addIssue({ code: 'custom', path: ['answerKey'], message: k.error.issues[0].message });
  d.answerKey = k.data;
  if (['mcq_single', 'mcq_multi'].includes(d.type)) {
    const ok = d.options?.map(o => o.key) || [];
    if (ok.length < 2) ctx.addIssue({ code: 'custom', path: ['options'], message: 'At least 2 options' });
    [].concat(k.data.correct).forEach(c => ok.includes(c) || ctx.addIssue({ code: 'custom', path: ['answerKey'], message: `Correct key ${c} not in options` }));
  }
  if (d.type === 'journal_entry') {
    const sum = s => k.data.lines.filter(l => l.side === s).reduce((a, l) => a + l.amount, 0);
    if (Math.abs(sum('Dr') - sum('Cr')) > 0.005) ctx.addIssue({ code: 'custom', path: ['answerKey'], message: 'Debits must equal credits' });
  }
  if (d.type === 'descriptive') {
    const t = k.data.rubric.reduce((a, r) => a + r.marks, 0);
    if (t !== d.marks) ctx.addIssue({ code: 'custom', path: ['answerKey'], message: `Rubric marks (${t}) must equal question marks (${d.marks})` });
  }
}
exports.create = base.superRefine(check);
exports.update = base.superRefine(check); // full replacement keeps the answer key validated with its type
exports.transition = z.object({ to: z.enum(['in_review', 'approved', 'published', 'rejected', 'draft']), note: z.string().max(500).optional() });
