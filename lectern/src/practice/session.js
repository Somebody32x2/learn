/**
 * The practice view's deck in progress, pure (no DOM): made, restored after a reload or on another device, merged
 * with a newer copy another device saved, and its per-question state in the deck. The view (practice/view.js) keeps
 * it in the store's synced attempts area (`pv:session`; the deck it replaced in `pv:prev`, so starting a new deck never
 * loses one: Topics → Back to the previous deck).
 *
 * A session: { v: 1, mode: 'practice' | 'exam', topics: [id] | null, order: 'shuffle' | 'authored', seed, deck: [ref],
 *   i, answers: { ref: entry }, exam: { started, ends, done, finished?, timeUp? } | null, drill, quick, skips, drafts,
 *   counted }
 *     i            the question shown (deck.length: the results)
 *     answers      each answered question's entry as its card reported it (cards.js: { v, ok, shown?, parts?, … },
 *                  plus rec: counted in the records, pending: a written problem partly answered)
 *     drill        a drill deck; quick: 'wrong' | 'skipped' | 'new' (stats.js QUICK) for a quick deck, else null
 *     skips        { ref: 1 }: questions left without an answer in this deck
 *     drafts       { ref: { k: text } }: what is typed in a card's k-th answer input, not checked yet
 *     counted      `${i}:${ref}`: the showing last counted as seen (a reload shows it again without counting it)
 *
 *   newSession(bank, opts, recordOf) → session   opts: { mode, topics, order, deck?, items?, drill, quick, seed, now }
 *                                                 (deck: these refs as they are; items: these items in the order)
 *   restoreSession(bank, raw) → session | null   a stored session made usable: older ones get the new fields,
 *                                                 questions no longer in the bank are dropped (position kept on the
 *                                                 same question); null when nothing usable is left
 *   hasProgress(s) → boolean                     anything answered, or moved past the first question
 *   mergeSession(local, remote) → session        remote is newer: its deck and position, with the answers, skips and
 *                                                 drafts only local has kept (a different deck: remote as it is)
 *   deckState(s, ref) → 'new' | 'answered' | 'ok' | 'bad' | 'skipped'   a question's mark in the deck strip
 *   setDraft(s, ref, k, text)                     keeps (or, empty, drops) a typed draft
 */
import { resolve, pool, deckOf, examDeck, drillDeck } from './bank.js';

export const SESSION = 'pv:session';
export const PREV = 'pv:prev';
export const DRILL_SIZE = 20;

const newSeed = () => 1 + Math.floor(Math.random() * 2 ** 31);

export function newSession(bank, { mode = 'practice', topics = null, order = 'shuffle', deck = null, items = null, drill = false, quick = null, seed = newSeed(), now = Date.now() } = {}, recordOf = () => null) {
  const exam = mode === 'exam' && bank.exam;
  const fromPool = items ?? pool(bank, topics);
  return {
    v: 1,
    mode: exam ? 'exam' : 'practice',
    topics,
    order,
    seed,
    drill,
    quick,
    deck: deck ?? (exam ? examDeck(bank, fromPool, seed) : drill ? drillDeck(bank, fromPool, recordOf, { seed, size: DRILL_SIZE }) : deckOf(bank, fromPool, { order, seed })),
    i: 0,
    answers: {},
    skips: {},
    drafts: {},
    counted: null,
    exam: exam ? { started: now, ends: bank.exam.minutes ? now + bank.exam.minutes * 60000 : null, done: false } : null,
  };
}

const isObj = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);

export function restoreSession(bank, raw) {
  if (!isObj(raw) || raw.v !== 1 || !Array.isArray(raw.deck) || !isObj(raw.answers)) return null;
  if (raw.mode === 'exam' && (!bank.exam || !isObj(raw.exam))) return null;
  const deck = raw.deck.filter((ref) => {
    try {
      return Boolean(resolve(bank, ref));
    } catch {
      return false;
    }
  });
  if (!deck.length) return null;
  const at = Math.max(0, Math.min(raw.deck.length, raw.i | 0));
  let i = at;
  if (deck.length !== raw.deck.length) {
    const k = deck.indexOf(raw.deck[at]);
    i = k >= 0 ? k : raw.deck.slice(0, at).filter((ref) => deck.includes(ref)).length;
  }
  const keep = new Set(deck);
  const only = (o) => (isObj(o) ? Object.fromEntries(Object.entries(o).filter(([ref]) => keep.has(ref))) : {});
  const topics = Array.isArray(raw.topics) ? raw.topics.filter((t) => bank.topicById.has(t)) : null;
  return {
    v: 1,
    mode: raw.mode === 'exam' ? 'exam' : 'practice',
    topics: topics?.length ? topics : null,
    order: raw.order === 'authored' ? 'authored' : 'shuffle',
    seed: raw.seed ?? 1,
    drill: Boolean(raw.drill),
    quick: raw.quick ?? null,
    deck,
    i: Math.min(i, deck.length),
    answers: only(raw.answers),
    skips: only(raw.skips),
    drafts: only(raw.drafts),
    counted: raw.counted ?? null,
    exam: raw.mode === 'exam' ? { ...raw.exam } : null,
  };
}

export const hasProgress = (s) => Boolean(s) && (Object.keys(s.answers ?? {}).length > 0 || s.i > 0);

export function mergeSession(local, remote) {
  if (!remote) return local;
  if (!local || remote.seed !== local.seed || remote.mode !== local.mode) return remote;
  const answers = { ...local.answers, ...remote.answers };
  const deck = [...remote.deck, ...local.deck.filter((ref) => !remote.deck.includes(ref) && local.answers[ref])];
  const skips = { ...local.skips, ...remote.skips };
  for (const ref of Object.keys(answers)) delete skips[ref];
  const drafts = { ...local.drafts };
  for (const [ref, d] of Object.entries(remote.drafts ?? {})) drafts[ref] = { ...drafts[ref], ...d };
  const exam = remote.exam && local.exam?.done && !remote.exam.done ? { ...local.exam } : remote.exam;
  return { ...remote, deck, answers, skips, drafts, exam, i: Math.min(remote.i, deck.length) };
}

export function deckState(s, ref) {
  const e = s.answers[ref];
  if (!e) return s.skips?.[ref] ? 'skipped' : 'new';
  if (s.mode === 'exam' && !s.exam?.done) return 'answered';
  if (e.pending) return 'answered';
  return e.ok ? 'ok' : 'bad';
}

export function setDraft(s, ref, k, text) {
  const d = { ...(s.drafts[ref] ?? {}) };
  if (text) d[k] = text;
  else delete d[k];
  if (Object.keys(d).length) s.drafts[ref] = d;
  else delete s.drafts[ref];
}
