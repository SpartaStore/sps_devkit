// SPS DEVKIT - fuzzy command search (pure, unit-tested). Used by the command palette.

/**
 * Score how well `query` matches `text` (0 = no match). Rewards prefix, word-start and
 * contiguous matches; every query character must appear in order.
 */
export function fuzzyScore(text, query) {
  const t = String(text || '').toLowerCase();
  const q = String(query || '').toLowerCase().trim();
  if (!q) return 1;
  if (t === q) return 1000;
  if (t.startsWith(q)) return 800 - t.length;
  const idx = t.indexOf(q);
  if (idx !== -1) return (/[\s\-_/(]/.test(t[idx - 1] || ' ') ? 600 : 400) - idx;
  let score = 0, ti = 0, streak = 0;
  for (const ch of q) {
    if (ch === ' ') continue;
    const found = t.indexOf(ch, ti);
    if (found === -1) return 0;
    streak = found === ti ? streak + 1 : 0;
    score += 10 + streak * 5 + (found === 0 || /[\s\-_/]/.test(t[found - 1]) ? 15 : 0);
    ti = found + 1;
  }
  return Math.max(1, score - t.length);
}

/**
 * Rank commands { id, title, keywords?, group? } for a query.
 * Returns at most `limit` commands, best first; ties keep the original order.
 */
export function searchCommands(commands, query, limit = 50) {
  const q = String(query || '').trim();
  if (!q) return commands.slice(0, limit);
  return commands
    .map((c, i) => ({ c, i, s: Math.max(fuzzyScore(c.title, q), fuzzyScore(c.keywords || '', q) * 0.8, fuzzyScore(c.group || '', q) * 0.3) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.c);
}

/** Keep results of the same group together (groups ordered by their best result). */
export function groupResults(list) {
  const order = [];
  const byGroup = new Map();
  for (const c of list) {
    if (!byGroup.has(c.group)) { byGroup.set(c.group, []); order.push(c.group); }
    byGroup.get(c.group).push(c);
  }
  return order.flatMap((g) => byGroup.get(g));
}

