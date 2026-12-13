/**
 * Practice performance, pure (no DOM): per-item records and what the practice view's performance panel shows.
 *
 * A record is kept per fixed item (`pr:<item id>`) and per generator type (`pr:~<type>`: every generated item of the
 * type shares one), in the store's synced attempts area (lectern Store; merged per key by newest `at` across devices):
 *   { n, right, ms, hist: [[at, 0 | 1], …] (the newest HIST results), at }
 *
 *   recordKey(item) → 'pr:…'
 *   addResult(rec, ok, { ms, at }) → rec       one more attempt (ms: time spent on it, capped at MAX_MS)
 *   errorWeight(topicTotals, rec) → number      the drill's weight: smoothed error rate of the topic × of the item
 *   summarize(bank, recordOf, { now }) → { topics: [row], weakest: [row], total, streak, today }
 *     row = { id, title, group, items, seen, n, right, acc (0..1 | null), trend: [0 | 1] (newest last), ms }
 *     weakest: tried topics, lowest smoothed accuracy first, then the untried ones
 *     total = { n, right, acc, ms, seen, items }; streak: right answers in a row, newest back; today: { n, right }
 */
export const HIST = 12;
export const TREND = 10;
export const MAX_MS = 10 * 60 * 1000;

export const recordKey = (item) => (item.generated ? `pr:~${item.type}` : `pr:${item.id}`);

export function addResult(rec, ok, { ms = 0, at = Date.now() } = {}) {
  const prev = rec ?? {};
  return {
    n: (prev.n ?? 0) + 1,
    right: (prev.right ?? 0) + (ok ? 1 : 0),
    ms: (prev.ms ?? 0) + Math.max(0, Math.min(MAX_MS, Math.round(ms))),
    hist: [...(prev.hist ?? []), [at, ok ? 1 : 0]].slice(-HIST),
  };
}

const smoothedErr = (t) => ((t?.n ?? 0) - (t?.right ?? 0) + 1) / ((t?.n ?? 0) + 2);

export function errorWeight(topic, rec) {
  return smoothedErr(topic) * smoothedErr(rec) + 1e-6;
}

export function summarize(bank, recordOf, { now = Date.now() } = {}) {
  const rows = new Map(bank.topics.map((t) => [t.id, { id: t.id, title: t.title, group: t.group, items: 0, seen: 0, n: 0, right: 0, ms: 0, hist: [] }]));
  const all = [];
  const add = (row, rec) => {
    if (!rec?.n) return;
    row.n += rec.n;
    row.right += rec.right ?? 0;
    row.ms += rec.ms ?? 0;
    for (const h of rec.hist ?? []) {
      row.hist.push(h);
      all.push(h);
    }
  };
  for (const item of bank.items) {
    const row = rows.get(item.topic);
    row.items++;
    const rec = recordOf(item);
    if (rec?.n) row.seen++;
    add(row, rec);
  }
  for (const g of bank.generators) add(rows.get(g.topic), recordOf({ generated: true, type: g.type, topic: g.topic }));
  const topics = [...rows.values()].map(({ hist, ...row }) => ({
    ...row,
    acc: row.n ? row.right / row.n : null,
    trend: hist.sort((a, b) => a[0] - b[0]).slice(-TREND).map((h) => h[1]),
  }));
  const smooth = (r) => (r.right + 1) / (r.n + 2);
  const weakest = [...topics.filter((r) => r.n).sort((a, b) => smooth(a) - smooth(b) || b.n - a.n), ...topics.filter((r) => !r.n)];
  all.sort((a, b) => a[0] - b[0]);
  let streak = 0;
  for (let i = all.length - 1; i >= 0 && all[i][1] === 1; i--) streak++;
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const todays = all.filter((h) => h[0] >= midnight.getTime());
  const total = topics.reduce((t, r) => ({ n: t.n + r.n, right: t.right + r.right, ms: t.ms + r.ms, seen: t.seen + r.seen, items: t.items + r.items }), { n: 0, right: 0, ms: 0, seen: 0, items: 0 });
  total.acc = total.n ? total.right / total.n : null;
  return { topics, weakest, total, streak, today: { n: todays.length, right: todays.filter((h) => h[1]).length } };
}
