const { z } = require('zod');
const oid = z.string().regex(/^[a-f\d]{24}$/i);
exports.create = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('full_mock'), subjectCode: z.string().toUpperCase() }),
  ...['chapter', 'topic', 'custom', 'revision'].map(m => z.object({ mode: z.literal(m), subjectCode: z.string().toUpperCase(),
    chapterIds: z.array(oid).max(30).optional(), topicIds: z.array(oid).max(100).optional(),
    difficulty: z.enum(['easy', 'medium', 'difficult', 'exam']).optional(), sections: z.array(z.enum(['MCQ', 'DQ', 'NAQ'])).optional(),
    source: z.enum(['incorrect', 'bookmarked']).optional(),
    count: z.number().int().min(1).max(60).default(10), durationMinutes: z.number().int().min(1).max(180).default(15) })),
]).superRefine((d, ctx) => {
  if (d.mode === 'chapter' && !d.chapterIds?.length) ctx.addIssue({ code: 'custom', path: ['chapterIds'], message: 'Select a chapter' });
  if (d.mode === 'topic' && d.topicIds?.length !== 1) ctx.addIssue({ code: 'custom', path: ['topicIds'], message: 'Select one topic' });
  if (d.mode === 'revision' && !d.source) ctx.addIssue({ code: 'custom', path: ['source'], message: 'Choose incorrect or bookmarked' });
});
exports.save = z.object({ sessionId: z.string().uuid(), saveSeq: z.number().int().positive(), currentPosition: z.number().int().min(0).optional(),
  responses: z.array(z.object({ position: z.number().int().min(0), value: z.any(), flagged: z.boolean().optional() })).max(60) });
exports.selfAssess = z.object({ position: z.number().int().min(0), points: z.array(z.number().int().min(0)).max(20) });
