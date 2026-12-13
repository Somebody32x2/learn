/**
 * The final review's deck (src/pages/review-deck.js): the default mixed order holds every item once, is the same for
 * the same seed, and shuffles each item's options without changing what is right; a section keeps its authored order
 * and options; cardStatus reads the interludes' store entries.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadReview, reviewDeck, cardStatus, reviewKey } from '../src/pages/review-deck.js';

const choices = (n) => Array.from({ length: n }, (_, i) => ({ id: String.fromCharCode(97 + i), label: `option ${i}`, why: `why ${i}` }));
const tryBeat = (id, n = 4) => ({ id, kind: 'try', title: id, prompt: id, answer: { type: 'choice', value: 'c' }, choices: choices(n), solution: ['s'] });
const course = {
  slug: 'demo',
  review: {
    sections: [
      { id: 'one', title: 'One', load: async () => ({ default: { id: 'one', title: 'One', guide: ['g'], items: Array.from({ length: 12 }, (_, i) => tryBeat(`q${i}`)) } }) },
      { id: 'two', title: 'Two', load: async () => ({ default: { id: 'two', title: 'Two', items: [...Array.from({ length: 10 }, (_, i) => tryBeat(`q${i}`, 5)), { id: 'wo', kind: 'workout', title: 'w', prompt: 'p', answer: { type: 'proof' }, solution: ['s'], rubric: ['r'] }] } }) },
    ],
  },
};

test('review: a section is its items in authored order, options as authored', async () => {
  const sections = await loadReview(course);
  const deck = reviewDeck(sections, { section: 'two', seed: 7 });
  assert.deepEqual(deck.map((c) => c.beat.id), [...Array.from({ length: 10 }, (_, i) => `q${i}`), 'wo']);
  for (const c of deck) if (c.beat.choices) assert.deepEqual(c.beat.choices.map((x) => x.id), ['a', 'b', 'c', 'd', 'e']);
  assert.equal(deck[0].key, reviewKey('two', 'q0'));
  assert.equal(deck[0].source, 'demo/review/two.js');
});

test('review: the mixed deck holds every item of every section once, in a seeded random order', async () => {
  const sections = await loadReview(course);
  const keys = sections.flatMap((s) => s.items.map((c) => c.key));
  const a = reviewDeck(sections, { seed: 1 });
  assert.deepEqual(a.map((c) => c.key).sort(), [...keys].sort());
  assert.deepEqual(reviewDeck(sections, { seed: 1 }).map((c) => c.key), a.map((c) => c.key), 'same seed, same order');
  assert.notDeepEqual(a.map((c) => c.key), keys, 'not the authored order');
  assert.notDeepEqual(reviewDeck(sections, { seed: 2 }).map((c) => c.key), a.map((c) => c.key), 'another seed, another order');
  // items from both sections are interleaved, not one block after the other
  const firstHalf = new Set(a.slice(0, a.length / 2).map((c) => c.section));
  assert.equal(firstHalf.size, 2);
});

test('review: shuffled options keep every choice, its why and the right answer; the authored beat is untouched', async () => {
  const sections = await loadReview(course);
  const deck = reviewDeck(sections, { seed: 3 });
  let moved = 0;
  for (const c of deck.filter((x) => x.beat.choices)) {
    const authored = sections.find((s) => s.id === c.section).items.find((x) => x.key === c.key).beat;
    assert.notEqual(c.beat, authored);
    assert.deepEqual(c.beat.choices.map((x) => x.id).sort(), authored.choices.map((x) => x.id));
    for (const ch of c.beat.choices) assert.equal(ch, authored.choices.find((x) => x.id === ch.id), 'choice objects (label, why) unchanged');
    assert.equal(c.beat.answer, authored.answer);
    assert.ok(c.beat.choices.some((x) => x.id === c.beat.answer.value));
    assert.deepEqual(authored.choices.map((x) => x.id), authored.choices.length === 4 ? ['a', 'b', 'c', 'd'] : ['a', 'b', 'c', 'd', 'e']);
    if (c.beat.choices.map((x) => x.id).join() !== authored.choices.map((x) => x.id).join()) moved++;
  }
  assert.ok(moved >= 15, `options were shuffled on most items (${moved} of 22)`);
});

test('review: cardStatus reads q:, wo: and cp: entries', () => {
  const data = new Map();
  const store = { get: (k) => data.get(k) ?? null };
  const card = (kind) => ({ key: 'review/one/x', beat: { kind } });
  assert.equal(cardStatus(store, card('try')), 'new');
  data.set('q:review/one/x', { value: 'a', ok: false, tries: 1 });
  assert.equal(cardStatus(store, card('try')), 'wrong');
  data.set('q:review/one/x', { value: 'a', ok: false, tries: 2, revealed: true });
  assert.equal(cardStatus(store, card('try')), 'shown');
  data.set('q:review/one/x', { value: 'c', ok: true, tries: 2 });
  assert.equal(cardStatus(store, card('try')), 'ok');
  assert.equal(cardStatus(store, card('workout')), 'new');
  data.set('wo:review/one/x', { status: 'open', answer: 'draft' });
  assert.equal(cardStatus(store, card('workout')), 'started');
  data.set('wo:review/one/x', { status: 'revealed' });
  assert.equal(cardStatus(store, card('workout')), 'shown');
  data.set('wo:review/one/x', { status: 'open', everSolved: true });
  assert.equal(cardStatus(store, card('workout')), 'ok');
  data.set('cp:review/one/x', { status: 'open', text: 'so far' });
  assert.equal(cardStatus(store, card('explain')), 'started');
  data.set('cp:review/one/x', { status: 'passed' });
  assert.equal(cardStatus(store, card('explain')), 'ok');
});
