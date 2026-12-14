/**
 * Practice history, pure (no DOM): per-question records, how each question stands, and what the practice view's
 * performance panel shows.
 *
 * A record is kept per fixed item (`pr:<item id>`) and per generator type (`pr:~<type>`: every generated item of the
 * type shares one), in the store's synced attempts area (lectern Store; merged per key by newest `at` across devices):
 *   { n, right, ms, hist: [[at, 0 | 1], …], seen, skip, shown, first, last, st, ls, parts?, at }
 *     n, right    answers and right ones (a written problem: one per visit, right when every part was right)
 *     ms          time spent on the answers; hist: the newest HIST results
 *     seen        times shown; skip: times left without an answer; shown: times its answer was revealed (Show answer,
 *                 a part's answer, the model solution left ungraded)
 *     first       the result of its first answer ever (0 | 1 | null: unknown); last: of its newest one
 *     st          how it stands, from its newest visit: STATUS
 *     ls          when it was last shown (ms)
 *     parts       a written problem's checkable parts by index (null: a part on paper):
 *                 { n: tries, right: right at the first try, shown, st: 'right' | 'wrong' | 'revealed' | 'skipped' }
 *     sheet       visits on which the bank's reference sheets (crib sheets) were looked at; sheets: { page id: times
 *                 that page was opened large }
 * Records written before this history (only n, right, ms, hist; or the course's store.correct) read through
 * upgrade(), so nothing already practised is lost; they are rewritten in the new form the next time they change.
 *
 *   recordKey(item) → 'pr:…'
 *   upgrade(rec, legacy?) → rec | null         a stored record in the current form (legacy: store.correct(id))
 *   addResult(rec, ok, { ms, at, revealed })   one more answer (ms: time spent on it, capped at MAX_MS)
 *   seenItem(rec, at) / skipItem(rec, at) / revealItem(rec) / addParts(rec, entryParts, partDefs)
 *   sheetItem(rec, { visit, page })            the sheets looked at: once per visit (`visit`), a page opened large
 *   sheetUse(bank, recordOf) → { questions, opens, pages: { page id: n }, rows: [{ title, topic, n, pages }] }
 *   statusOf(rec) → STATUS                      inQuick(kind, rec): QUICK deck membership
 *   historyNote(rec) → string                   'Last answer wrong · seen 3 times' (empty for a new question)
 *   errorWeight(topicTotals, rec) → number      the drill's weight: smoothed error rate of the topic × of the item
 *   summarize(bank, recordOf, { now }) → { topics: [row], weakest: [row], total, streak, today }
 *     row = { id, title, group, items, seen, n, right, acc (0..1 | null), trend: [0 | 1] (newest last), ms,
 *             marks: { right, wrong, skipped, seen, new } (questions by status; wrong includes revealed) }
 *     weakest: tried topics, lowest smoothed accuracy first, then the untried ones
 *     total = { n, right, acc, ms, seen, items, marks }; streak: right answers in a row, newest back; today: { n, right }
 */
export const HIST = 12;
export const TREND = 10;
export const MAX_MS = 10 * 60 * 1000;

/** How a question stands: never shown, shown but not left yet, left without an answer, answered wrong, answer
 *  revealed after missing it, answered right. */
export const STATUS = ['new', 'seen', 'skipped', 'wrong', 'revealed', 'right'];

/** The quick decks: what got wrong (newest answer wrong, revealed included), what was skipped, what was never shown. */
export const QUICK = ['wrong', 'skipped', 'new'];

export const recordKey = (item) => (item.generated ? `pr:~${item.type}` : `pr:${item.id}`);

const BLANK = Object.freeze({ n: 0, right: 0, ms: 0, hist: [], seen: 0, skip: 0, shown: 0, first: null, last: null, st: 'new', ls: 0, sheet: 0, sheets: null });
/** A cleared record (Clear practice history): every field reset, so the store's shallow merge keeps none. */
export const cleared = () => ({ ...BLANK, parts: null });

const bit = (x) => (x === 1 || x === 0 ? x : null);

export function upgrade(rec, legacy) {
  if (rec && typeof rec === 'object' && rec.st) return rec;
  // an old record cleared to n 0 read as missing before too (the course's result showed instead)
  if (!rec || typeof rec !== 'object' || !rec.n) {
    if (legacy === undefined) return null;
    rec = { n: 1, right: legacy ? 1 : 0, ms: 0, hist: [] };
  }
  const n = rec.n;
  const right = rec.right ?? 0;
  const hist = Array.isArray(rec.hist) ? rec.hist : [];
  const last = hist.length ? bit(hist.at(-1)[1]) : right === n ? 1 : right === 0 ? 0 : null;
  const first = hist.length === n ? bit(hist[0][1]) : right === n ? 1 : right === 0 ? 0 : null;
  return {
    ...rec,
    n,
    right,
    ms: rec.ms ?? 0,
    hist,
    seen: Math.max(rec.seen ?? 0, n),
    skip: rec.skip ?? 0,
    shown: rec.shown ?? 0,
    first,
    last,
    st: last === 1 ? 'right' : 'wrong',
    ls: rec.ls ?? (hist.length ? hist.at(-1)[0] : 0),
  };
}

const base = (rec) => upgrade(rec) ?? { ...BLANK };

export function addResult(rec, ok, { ms = 0, at = Date.now(), revealed = false } = {}) {
  const prev = base(rec);
  const r = ok ? 1 : 0;
  return {
    ...prev,
    n: prev.n + 1,
    right: prev.right + r,
    ms: prev.ms + Math.max(0, Math.min(MAX_MS, Math.round(ms))),
    hist: [...prev.hist, [at, r]].slice(-HIST),
    seen: Math.max(prev.seen, 1),
    shown: prev.shown + (revealed ? 1 : 0),
    first: prev.n ? prev.first : r,
    last: r,
    st: ok ? 'right' : revealed ? 'revealed' : 'wrong',
    ls: Math.max(prev.ls, at),
  };
}

/** Shown once more; a question that stands somewhere keeps its status until it is left. */
export function seenItem(rec, at = Date.now()) {
  const prev = base(rec);
  return { ...prev, seen: prev.seen + 1, st: prev.st === 'new' ? 'seen' : prev.st, ls: at };
}

/** Left without an answer. */
export function skipItem(rec, at = Date.now()) {
  const prev = base(rec);
  return { ...prev, seen: Math.max(prev.seen, 1), skip: prev.skip + 1, st: 'skipped', ls: Math.max(prev.ls, at) };
}

/** Its answer revealed after it was answered (a short answer's Show answer after a wrong try). */
export function revealItem(rec) {
  const prev = base(rec);
  return { ...prev, shown: prev.shown + 1, st: prev.st === 'right' ? 'right' : 'revealed' };
}

/** The reference sheets looked at on this question: `visit` once per visit, `page` each page opened large. */
export function sheetItem(rec, { visit = false, page = null } = {}) {
  const prev = base(rec);
  const sheets = page ? { ...(prev.sheets ?? {}), [page]: (prev.sheets?.[page] ?? 0) + 1 } : prev.sheets ?? null;
  return { ...prev, sheet: (prev.sheet ?? 0) + (visit ? 1 : 0), sheets };
}

/** Where the sheets were needed: every question (a generator type counts as one) looked up, most often first. */
export function sheetUse(bank, recordOf) {
  const rows = [];
  const add = (title, topic, rec) => rec?.sheet > 0 && rows.push({ title, topic, n: rec.sheet, pages: rec.sheets ?? {} });
  for (const item of bank.items) add(item.title ?? item.id, item.topic, recordOf(item));
  for (const g of bank.generators) add(g.title, g.topic, recordOf({ generated: true, type: g.type, topic: g.topic }));
  rows.sort((a, b) => b.n - a.n);
  const pages = {};
  for (const r of rows) for (const [p, n] of Object.entries(r.pages)) pages[p] = (pages[p] ?? 0) + n;
  return { questions: rows.length, opens: rows.reduce((s, r) => s + r.n, 0), pages, rows };
}

/** A written problem's checkable parts, from its session entry's parts ({ v, ok, first, tried, shown }). */
export function addParts(rec, entryParts, partDefs) {
  if (!Array.isArray(entryParts) || !partDefs?.some((p) => p.kind)) return rec;
  const prev = base(rec);
  const old = Array.isArray(prev.parts) ? prev.parts : [];
  const parts = partDefs.map((def, i) => {
    if (!def.kind) return null;
    const x = entryParts[i] ?? {};
    const p = old[i] ?? { n: 0, right: 0, shown: 0 };
    return {
      n: p.n + (x.tried ? 1 : 0),
      right: p.right + (x.first === true ? 1 : 0),
      shown: p.shown + (x.shown ? 1 : 0),
      st: x.first === true ? 'right' : x.shown ? 'revealed' : x.tried ? 'wrong' : 'skipped',
    };
  });
  return { ...prev, parts };
}

export const statusOf = (rec) => upgrade(rec)?.st ?? 'new';

export function inQuick(kind, rec) {
  const r = upgrade(rec);
  if (kind === 'new') return !r || r.st === 'new';
  if (kind === 'skipped') return r?.st === 'skipped';
  if (kind === 'wrong') return r?.last === 0;
  return false;
}

const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

export function historyNote(rec) {
  const r = upgrade(rec);
  // shown once and never left (this very showing, after a reload): nothing to tell yet
  if (!r || r.st === 'new' || (r.st === 'seen' && r.last === null && r.seen <= 1)) return '';
  const out = [];
  if (r.st === 'skipped') out.push('Skipped last time');
  if (r.st === 'revealed') out.push('Answer revealed last time');
  else if (r.last !== null) out.push(`Last answer ${r.last ? 'right' : 'wrong'}`);
  if (r.st === 'seen' && r.last === null) out.push('Not answered yet');
  const parts = (r.parts ?? []).filter(Boolean);
  if (parts.length && parts.some((p) => p.st !== 'skipped')) out.push(`${parts.filter((p) => p.st === 'right').length} of ${parts.length} parts right`);
  if (r.seen) out.push(`seen ${times(r.seen)}`);
  if (r.sheet) out.push(`sheets looked at ${times(r.sheet)}`);
  return out.join(' · ');
}

const smoothedErr = (t) => ((t?.n ?? 0) - (t?.right ?? 0) + 1) / ((t?.n ?? 0) + 2);

export function errorWeight(topic, rec) {
  return smoothedErr(topic) * smoothedErr(rec) + 1e-6;
}

const noMarks = () => ({ right: 0, wrong: 0, skipped: 0, seen: 0, new: 0 });
const MARK = { new: 'new', seen: 'seen', skipped: 'skipped', wrong: 'wrong', revealed: 'wrong', right: 'right' };

export function summarize(bank, recordOf, { now = Date.now() } = {}) {
  const rows = new Map(bank.topics.map((t) => [t.id, { id: t.id, title: t.title, group: t.group, items: 0, seen: 0, n: 0, right: 0, ms: 0, hist: [], marks: noMarks() }]));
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
    const st = statusOf(rec);
    row.marks[MARK[st]]++;
    if (st !== 'new') row.seen++;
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
  const total = topics.reduce((t, r) => {
    for (const k of Object.keys(t.marks)) t.marks[k] += r.marks[k];
    return { ...t, n: t.n + r.n, right: t.right + r.right, ms: t.ms + r.ms, seen: t.seen + r.seen, items: t.items + r.items };
  }, { n: 0, right: 0, ms: 0, seen: 0, items: 0, marks: noMarks() });
  total.acc = total.n ? total.right / total.n : null;
  return { topics, weakest, total, streak, today: { n: todays.length, right: todays.filter((h) => h[1]).length } };
}
