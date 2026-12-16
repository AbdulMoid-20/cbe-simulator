// Monday-to-Sunday week containing `now`, with results grouped by local calendar day.
export function weekDays(results, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const key = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const byDay = {};
  for (const r of results) (byDay[key(new Date(r.submittedAt))] ||= []).push(r);
  return Array.from({ length: 7 }, (_, i) => { const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return { date, today: key(date) === key(now), results: (byDay[key(date)] || []).sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt)) }; });
}
export const greeting = (now = new Date()) => { const h = now.getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
