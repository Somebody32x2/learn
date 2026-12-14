/**
 * Practice banks: the questions behind the practice view (practice/view.js). Pure (no DOM), so tests and other sites
 * use it: DSA (public repo) and the Systems site (private) import it from `<root>/lectern/src/practice/bank.js`.
 * The format is documented in CONTRACT.md ("Practice banks").
 *
 *   makeBank(def) → bank                  normalizes and indexes a bank definition (throws on a malformed one)
 *   validateItem(item, bank?) → [problem] what is wrong with one item (empty when it is fine); tests and generators
 *   resolve(bank, ref) → item | null      an item by id, or a generated one by its ref `~<type>/<seed>` (regenerated)
 *   generateItem(bank, type, seed) → item a generator's item for one seed (the same seed gives the same item)
 *   pool(bank, topics, { kinds }) → [item] the fixed items of the chosen topics (null: all), in authored order
 *   deckOf(bank, items, { order, seed }) → [ref]   'shuffle' (seeded) or 'authored'
 *   examDeck(bank, items, seed) → [ref]   bank.exam.size choice items drawn by the seed, in random order (or the
 *                                         bank's own exam.deck(rand, items), e.g. generated items by a fixed plan)
 *   drillDeck(bank, items, recordOf, { seed, size }) → [ref]   weighted by error rate (stats.js errorWeight)
 *   presented(item, seed) → item          its choices in a seeded order (ids, answer and `why` unchanged)
 *   gradeChoice(item, value) → { ok }     value: a choice id, or ids for a select-all item
 *   gradeAnswer(item, text) → { ok, why? } through the item's own check
 *   gradePart(part, value) → { ok, why? } a written item's checkable part (kind 'choice' / 'answer', the fields a
 *                                         standalone item of that kind has): value a choice id (ids) or the text
 *   likeThis(bank, item, deck, at, n, seed) → [ref]   'more like this': n new items of the item's type when it has a
 *                                         generator, else up to n of its topic's fixed items not yet answered here
 */
import { rng } from '../core/hash.js';
import { errorWeight } from './stats.js';

export const KINDS = ['choice', 'answer', 'written'];
const GEN = /^~([^/]+)\/(\d+)$/;

const nonEmpty = (x) => typeof x === 'string' && x.trim().length > 0;
const texts = (x) => [x].flat().filter((t) => t !== undefined && t !== null && t !== '');

/** A choice item's (or part's) choices as { id, label, why } and its `answer` as an id or ids. */
function normalizeChoices(x, raw) {
  x.choices = (raw.choices ?? []).map((c, i) => {
    const ch = typeof c === 'string' ? { label: c } : { ...c };
    return { ...ch, id: ch.id === undefined ? String(i) : String(ch.id) };
  });
  const asId = (a) => (typeof a === 'number' ? x.choices[a]?.id : String(a));
  x.answer = Array.isArray(raw.answer) ? raw.answer.map(asId) : asId(raw.answer);
  x.multi = Array.isArray(x.answer);
}

/** One item in its normal form: choices as { id, label, why }, `answer` as an id or ids (choice), arrays for texts. */
export function normalizeItem(raw) {
  const item = { ...raw };
  if (item.kind === 'choice') normalizeChoices(item, raw);
  if (item.kind === 'written') {
    item.hints = texts(raw.hints);
    item.rubric = texts(raw.rubric);
    item.pitfalls = texts(raw.pitfalls);
    item.parts = (raw.parts ?? []).map((p) => {
      const part = { ...p };
      if (part.kind === 'choice') normalizeChoices(part, p);
      return part;
    });
  }
  item.solution = texts(raw.solution);
  return item;
}

export function validateItem(item, bank = null) {
  const out = [];
  const where = item?.id ?? '(no id)';
  const bad = (msg) => out.push(`${where}: ${msg}`);
  if (!item || typeof item !== 'object') return ['not an object'];
  if (!nonEmpty(item.id)) bad('id missing');
  if (!KINDS.includes(item.kind)) bad(`kind must be one of ${KINDS.join(', ')}`);
  if (!nonEmpty(item.prompt)) bad('prompt missing');
  if (bank && !bank.topicById.has(item.topic)) bad(`unknown topic ${item.topic}`);
  if (item.figure !== undefined && typeof item.figure !== 'function') bad('figure must be a function (host) → { destroy }?');
  if (item.kind === 'choice' || item.kind === 'answer') checkForm(item, bad);
  if (item.kind === 'written' && !item.beat) {
    if (!item.solution.length && !item.parts.some((p) => nonEmpty(p.solution) || p.kind)) bad('a written item needs a solution (or parts with solutions or answers)');
    item.parts.forEach((p, i) => {
      if (!nonEmpty(p.prompt)) bad(`part ${i + 1}: prompt missing`);
      if (p.kind === undefined) return;
      if (p.kind !== 'choice' && p.kind !== 'answer') bad(`part ${i + 1}: kind must be choice or answer (or left out: written on paper)`);
      else checkForm(p, (msg) => bad(`part ${i + 1}: ${msg}`));
    });
  }
  return out;
}

/** What is wrong with a choice or answer item's (or part's) own fields. */
function checkForm(x, bad) {
  if (x.kind === 'choice') {
    const ids = x.choices.map((c) => c.id);
    if (x.choices.length < 2) bad('a choice item needs at least two choices');
    if (new Set(ids).size !== ids.length) bad('choice ids repeat');
    const labels = x.choices.map((c) => String(c.label ?? ''));
    if (labels.some((l) => !l.trim())) bad('a choice has no label');
    if (new Set(labels).size !== labels.length) bad('two choices read the same');
    const want = [x.answer].flat();
    if (!want.length || want.some((a) => !ids.includes(a))) bad(`answer ${JSON.stringify(x.answer)} is not a choice id`);
    if (x.multi && new Set(want).size !== want.length) bad('answer repeats a choice');
  }
  if (x.kind === 'answer') {
    if (typeof x.check !== 'function') bad('an answer item needs check(text)');
    if (!nonEmpty(String(x.key ?? ''))) bad('an answer item needs key (the expected answer, as shown)');
    if (x.accept !== undefined && typeof x.check === 'function' && !gradeAnswer(x, x.accept).ok) bad(`check rejects its own answer ${JSON.stringify(x.accept)}`);
  }
}

/**
 * A bank definition (CONTRACT.md):
 *   { id, title, courseTitle?, source? (the bank's module, for the tutor), format?: 'md' | 'html', groups?: [{ id, title, guide? }], topics: [{ id, title, group?, blurb? }],
 *     items: [item], generators?: [{ type, topic, title, generate(rand) → item fields }], exam?: { size, pass?,
 *     minutes?, title?, note?, kinds?, deck?(rand, items) → [ref] }, guide?, note?, paperKey?(item), revisitLabel?,
 *     prepare?(item) → item, sheets?: { title, note?, sets: [{ id, title, pages: [{ id, label, src, width, height }] }] } }
 *   sheets: reference sheets the learner may look at (crib sheets); the view's Sheets panel, which records on which
 *   questions they were looked at (stats.js sheetItem)
 */
function sheetsOf(def) {
  const s = def.sheets;
  if (!s) return null;
  const sets = (s.sets ?? []).filter((set) => set.pages?.length);
  const ids = sets.flatMap((set) => set.pages.map((p) => p.id));
  if (!sets.length) throw new Error(`practice bank ${def.id}: sheets without pages`);
  if (new Set(ids).size !== ids.length) throw new Error(`practice bank ${def.id}: sheet page ids repeat`);
  for (const p of sets.flatMap((set) => set.pages)) if (!nonEmpty(p.src) || !(p.width > 0) || !(p.height > 0)) throw new Error(`practice bank ${def.id}: sheet page ${p.id} needs src, width and height`);
  return { title: s.title ?? 'Sheets', note: s.note ?? '', sets };
}

export function makeBank(def) {
  if (!def || !nonEmpty(def.id)) throw new Error('practice bank: id missing');
  const groups = (def.groups ?? []).map((g) => ({ ...g, guide: g.guide ?? null }));
  const groupById = new Map(groups.map((g) => [g.id, g]));
  const topics = (def.topics ?? []).map((t) => ({ ...t, group: t.group ?? null }));
  if (!topics.length) throw new Error(`practice bank ${def.id}: no topics`);
  const topicById = new Map(topics.map((t) => [t.id, t]));
  if (topicById.size !== topics.length) throw new Error(`practice bank ${def.id}: topic ids repeat`);
  for (const t of topics) if (t.group && !groupById.has(t.group)) throw new Error(`practice bank ${def.id}: topic ${t.id} names unknown group ${t.group}`);
  const generators = (def.generators ?? []).map((g) => ({ ...g }));
  const genByType = new Map(generators.map((g) => [g.type, g]));
  if (genByType.size !== generators.length) throw new Error(`practice bank ${def.id}: generator types repeat`);
  const bank = {
    id: def.id,
    title: def.title ?? 'Final review',
    subtitle: def.subtitle ?? '',
    courseTitle: def.courseTitle ?? def.title ?? '',
    source: def.source ?? '',
    note: def.note ?? '',
    format: def.format === 'html' ? 'html' : 'md',
    guide: def.guide ?? null,
    groups,
    groupById,
    topics,
    topicById,
    generators,
    genByType,
    exam: def.exam ? { title: 'Exam', pass: null, minutes: null, note: '', kinds: ['choice'], ...def.exam } : null,
    paperKey: def.paperKey ?? ((item) => `${def.id}:wo:practice/${item.id}`),
    prepare: def.prepare ?? ((item) => item),
    revisitLabel: def.revisitLabel ?? 'Revisit',
    sheets: sheetsOf(def),
    items: [],
    byId: new Map(),
    cache: new Map(),
  };
  for (const g of generators) {
    if (!nonEmpty(g.type) || /[/~]/.test(g.type)) throw new Error(`practice bank ${def.id}: bad generator type ${g.type}`);
    if (!topicById.has(g.topic)) throw new Error(`practice bank ${def.id}: generator ${g.type} names unknown topic ${g.topic}`);
    if (typeof g.generate !== 'function') throw new Error(`practice bank ${def.id}: generator ${g.type} has no generate()`);
  }
  for (const raw of def.items ?? []) {
    const item = bank.prepare(normalizeItem(raw));
    if (bank.byId.has(item.id)) throw new Error(`practice bank ${def.id}: item id ${item.id} repeats`);
    if (!topicById.has(item.topic)) throw new Error(`practice bank ${def.id}: item ${item.id} names unknown topic ${item.topic}`);
    bank.items.push(item);
    bank.byId.set(item.id, item);
  }
  return bank;
}

export const genRef = (type, seed) => `~${type}/${seed >>> 0}`;

export function generateItem(bank, type, seed) {
  const ref = genRef(type, seed);
  const hit = bank.cache.get(ref);
  if (hit) return hit;
  const gen = bank.genByType.get(type);
  if (!gen) return null;
  const raw = gen.generate(rng(`${bank.id}|${type}|${seed >>> 0}`));
  const item = bank.prepare(normalizeItem({ ...raw, id: ref, topic: gen.topic, type, generated: true, title: raw.title ?? gen.title }));
  bank.cache.set(ref, item);
  return item;
}

export function resolve(bank, ref) {
  if (typeof ref !== 'string') return null;
  const m = GEN.exec(ref);
  if (m) return generateItem(bank, m[1], Number(m[2]));
  return bank.byId.get(ref) ?? null;
}

export function pool(bank, topics = null, { kinds = null } = {}) {
  const on = topics ? new Set(topics) : null;
  return bank.items.filter((x) => (!on || on.has(x.topic)) && (!kinds || kinds.includes(x.kind)));
}

export function deckOf(bank, items, { order = 'shuffle', seed = 1 } = {}) {
  const ids = items.map((x) => x.id);
  return order === 'authored' ? ids : rng(`${bank.id}|deck|${seed}`).shuffle(ids);
}

export function examDeck(bank, items, seed) {
  if (bank.exam?.deck) return bank.exam.deck(rng(`${bank.id}|exam|${seed}`), items);
  const kinds = bank.exam?.kinds ?? ['choice'];
  const ids = items.filter((x) => kinds.includes(x.kind)).map((x) => x.id);
  return rng(`${bank.id}|exam|${seed}`).shuffle(ids).slice(0, bank.exam?.size ?? ids.length);
}

/** Weighted sampling without replacement (Efraimidis–Spirakis): heavier items come first more often. */
export function drillDeck(bank, items, recordOf, { seed = 1, size = 20 } = {}) {
  const r = rng(`${bank.id}|drill|${seed}`);
  const byTopic = new Map();
  for (const x of items) {
    const rec = recordOf(x);
    const t = byTopic.get(x.topic) ?? { n: 0, right: 0 };
    t.n += rec?.n ?? 0;
    t.right += rec?.right ?? 0;
    byTopic.set(x.topic, t);
  }
  return items
    .map((x) => ({ id: x.id, key: Math.log(r() || 1e-12) / errorWeight(byTopic.get(x.topic), recordOf(x)) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, size)
    .map((x) => x.id);
}

export function presented(item, seed) {
  if (item.kind !== 'choice' || item.keepOrder || item.choices.length < 2) return item;
  return { ...item, choices: rng(`choices|${seed}|${item.id}`).shuffle(item.choices) };
}

export function gradeChoice(item, value) {
  if (item.multi) {
    const want = new Set(item.answer);
    const got = new Set([value].flat().filter(Boolean));
    return { ok: got.size === want.size && [...got].every((id) => want.has(id)) };
  }
  return { ok: value === item.answer };
}

export function gradeAnswer(item, text) {
  let res;
  try {
    res = item.check(String(text ?? ''));
  } catch {
    res = false;
  }
  return typeof res === 'object' && res !== null ? { ok: Boolean(res.ok), why: res.why ?? null } : { ok: Boolean(res), why: null };
}

export function gradePart(part, value) {
  if (part.kind === 'choice') return gradeChoice(part, value);
  if (part.kind === 'answer') return gradeAnswer(part, value);
  return { ok: false, why: null };
}

export function likeThis(bank, item, deck, at, n = 1, seed = 1) {
  const type = item.type && bank.genByType.has(item.type) ? item.type : null;
  if (type) {
    const used = new Set(deck);
    const out = [];
    const r = rng(`${bank.id}|more|${seed}|${item.id}`);
    while (out.length < n) {
      const ref = genRef(type, Math.floor(r() * 2 ** 31));
      if (!used.has(ref)) {
        used.add(ref);
        out.push(ref);
      }
    }
    return out;
  }
  const done = new Set(deck.slice(0, at + 1));
  const sameType = (x) => (item.type ? x.type === item.type : true);
  const candidates = bank.items.filter((x) => x.topic === item.topic && x.id !== item.id && !done.has(x.id));
  return [...candidates.filter(sameType), ...candidates.filter((x) => !sameType(x))].slice(0, n).map((x) => x.id);
}

/** Generators of a set of topics (null: all), in bank order. */
export const generatorsOf = (bank, topics = null) => bank.generators.filter((g) => !topics || topics.includes(g.topic));
