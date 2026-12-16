// Pure functions: easy to unit test, used only on the server.
function parseAmount(v) {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string' || !v.trim()) return null;
  let s = v.replace(/rs\.?|pkr|,|\s/gi, ''); let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (!/^-?\d*\.?\d+$/.test(s)) return null;
  return neg ? -Number(s) : Number(s);
}
const answered = v => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);

function markItem(snap, value, neg = { enabled: false, fraction: 0 }) {
  const { type, answerKey: k, marks } = snap;
  if (type === 'descriptive') return { awarded: null, outcome: answered(value) ? 'pending' : 'unanswered' };
  if (!answered(value)) return { awarded: 0, outcome: 'unanswered' };
  const penalty = neg.enabled ? -marks * neg.fraction : 0;
  const full = ok => ({ awarded: ok ? marks : penalty, outcome: ok ? 'correct' : 'incorrect' });
  switch (type) {
    case 'mcq_single': case 'true_false': return full(value === k.correct);
    case 'mcq_multi': {
      const sel = new Set(value), hit = k.correct.filter(c => sel.has(c)).length, miss = [...sel].filter(c => !k.correct.includes(c)).length;
      if (k.scoring === 'all_or_nothing') return full(hit === k.correct.length && !miss);
      const r = Math.max(0, (hit - miss) / k.correct.length);
      return { awarded: +(marks * r).toFixed(2), outcome: r === 1 ? 'correct' : r > 0 ? 'partial' : 'incorrect' };
    }
    case 'numerical': {
      const n = parseAmount(value); if (n === null) return full(false);
      const r = Number(n.toFixed(k.decimals ?? 0)), tol = k.tolType === 'pct' ? Math.abs(k.value) * k.tolerance / 100 : k.tolerance;
      return full(Math.abs(r - k.value) <= tol + 1e-9);
    }
    case 'matching': {
      const keys = Object.keys(k.pairs), ok = keys.filter(x => value[x] === k.pairs[x]).length;
      return { awarded: +(marks * ok / keys.length).toFixed(2), outcome: ok === keys.length ? 'correct' : ok ? 'partial' : 'incorrect' };
    }
    case 'journal_entry': {
      const pool = (value || []).map(l => ({ ...l, amt: parseAmount(l.amount) })); let ok = 0;
      for (const kl of k.lines) {
        const i = pool.findIndex(l => l.account === kl.account && l.side === kl.side && l.amt !== null && Math.abs(l.amt - kl.amount) < 0.5);
        if (i >= 0) { ok++; pool.splice(i, 1); }
      }
      const awarded = Math.min(marks, ok * k.marksPerLine);
      return { awarded, outcome: awarded === marks ? 'correct' : awarded ? 'partial' : 'incorrect' };
    }
    default: throw new Error(`Unknown type ${type}`);
  }
}
module.exports = { markItem, parseAmount };
