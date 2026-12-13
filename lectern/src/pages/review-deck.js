/**
 * The final review's questions as a deck (pages/review.js shows it): pure, no DOM, so the tests can use it.
 *
 *   reviewTitle(course) → 'Final review' unless the course names it (`review.title`)
 *   loadReview(course) → Promise<[{ id, title, summary, guide, items: [card] }]>   every section, modules loaded
 *       card = { section, sectionTitle, beat, key, id, source }; key `review/<section>/<item>` (the interludes'
 *       store keys q: / wo: / cp: get it), id `review.<section>.<item>` (progress), source the module's path
 *   reviewDeck(sections, { section, seed }) → [card]
 *       section null (the default, "everything"): every item of every section in a random order, each item's
 *       choices shuffled too (seeded: the same seed gives the same deck, so a reload keeps the order).
 *       section '<id>': that section's items in authored order, choices as authored.
 *   shuffleChoices(beat, rand) → beat   a copy with its choices in another order (ids, answer and `why` unchanged:
 *       answers are stored by choice id, the letters A, B, … follow the order shown)
 *   cardStatus(store, card) → 'new' | 'started' | 'ok' | 'wrong' | 'shown'
 *       ok: right (a quick question answered right, a written problem solved, an explain-back passed); wrong: a quick
 *       question tried and not yet right; shown: the solution revealed; started: an answer or explanation begun
 *
 * A course declares its review in course.js (CONTRACT.md): `review: { title?, note?, sections: [{ id, title,
 * summary?, load: () => import('./review/<id>.js') }] }`; a section module's default export is `{ id, title, guide?,
 * items: [interlude beats] }` (try, blanks, workout, explain; no `say`: nothing is narrated on the review page).
 */
import { rng } from '../core/hash.js';

export const reviewTitle = (course) => course.review?.title ?? 'Final review';

export const reviewKey = (section, item) => `review/${section}/${item}`;

export async function loadReview(course) {
  const entries = course.review?.sections ?? [];
  const mods = await Promise.all(entries.map((s) => s.load().then((m) => m.default ?? m)));
  return entries.map((entry, i) => {
    const mod = mods[i];
    const source = `${course.slug}/review/${entry.id}.js`;
    return {
      id: entry.id,
      title: entry.title ?? mod.title,
      summary: entry.summary ?? '',
      guide: mod.guide ?? null,
      items: (mod.items ?? []).map((beat) => ({
        section: entry.id,
        sectionTitle: entry.title ?? mod.title,
        beat,
        key: reviewKey(entry.id, beat.id),
        id: `review.${entry.id}.${beat.id}`,
        source,
      })),
    };
  });
}

export function shuffleChoices(beat, rand) {
  if (!Array.isArray(beat.choices) || beat.choices.length < 2) return beat;
  return { ...beat, choices: rand.shuffle(beat.choices) };
}

export function reviewDeck(sections, { section = null, seed = 1 } = {}) {
  if (section) return (sections.find((s) => s.id === section)?.items ?? []).slice();
  const all = sections.flatMap((s) => s.items);
  return rng(`review|${seed}`)
    .shuffle(all)
    .map((card) => ({ ...card, beat: shuffleChoices(card.beat, rng(`review|${seed}|${card.key}`)) }));
}

export function cardStatus(store, card) {
  const kind = card.beat.kind;
  if (kind === 'workout') {
    const w = store.get(`wo:${card.key}`);
    if (!w) return 'new';
    if (w.status === 'solved' || w.everSolved) return 'ok';
    if (w.status === 'revealed') return 'shown';
    return w.answer || w.work || w.tries ? 'started' : 'new';
  }
  if (kind === 'explain') {
    const c = store.get(`cp:${card.key}`);
    if (!c) return 'new';
    if (c.status === 'passed') return 'ok';
    return c.text || c.status === 'talking' ? 'started' : 'new';
  }
  const q = store.get(`q:${card.key}`);
  if (!q) return 'new';
  if (q.ok) return 'ok';
  if (q.revealed) return 'shown';
  return q.tries || q.ok === false ? 'wrong' : 'new';
}
