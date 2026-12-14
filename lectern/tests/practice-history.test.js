/**
 * The practice view's per-question history (src/practice/stats.js) and its deck in progress (src/practice/session.js):
 * statuses move as questions are shown, skipped, missed, revealed and answered; older records read without losing
 * anything; the quick decks pick what they should; a saved deck comes back as it was left (answers, position,
 * drafts, the exam's timer), survives questions leaving the bank, and merges with a newer copy from another device.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBank, pool } from '../src/practice/bank.js';
import { addResult, seenItem, skipItem, revealItem, addParts, sheetItem, sheetUse, upgrade, statusOf, inQuick, historyNote, summarize, recordKey, cleared } from '../src/practice/stats.js';
import { newSession, restoreSession, hasProgress, mergeSession, deckState, setDraft } from '../src/practice/session.js';

const mcq = (id, topic) => ({ id, topic, kind: 'choice', prompt: `${id}?`, choices: ['a', 'b', 'c'], answer: 1 });
const def = () => ({
  id: 'hist',
  topics: [{ id: 't1', title: 'One' }, { id: 't2', title: 'Two' }],
  items: [
    ...['a', 'b', 'c', 'd'].map((x) => mcq(x, 't1')),
    ...['e', 'f'].map((x) => mcq(x, 't2')),
    { id: 'w', topic: 't2', kind: 'written', prompt: 'Do it.', solution: 'Done.', parts: [
      { label: '(a)', prompt: 'Pick.', kind: 'choice', choices: ['x', 'y'], answer: 0 },
      { label: '(b)', prompt: 'On paper.', solution: 'S.' },
      { label: '(c)', prompt: 'Type.', kind: 'answer', check: (t) => t === '3', key: '3', accept: '3' },
    ] },
  ],
  generators: [{ type: 'g', topic: 't1', title: 'New', generate: (r) => ({ kind: 'choice', prompt: `${r.int(1, 9)}?`, choices: ['p', 'q'], answer: 0 }) }],
  exam: { size: 4, pass: 3, minutes: 20 },
});

test('history: a question moves from new to seen, skipped, wrong, revealed and right', () => {
  assert.equal(statusOf(null), 'new');
  let r = seenItem(null, 100);
  assert.equal(r.st, 'seen');
  assert.equal(r.seen, 1);
  assert.equal(r.ls, 100);
  r = skipItem(r, 200);
  assert.equal(r.st, 'skipped');
  assert.equal(r.skip, 1);
  r = seenItem(r, 300);
  assert.equal(r.st, 'skipped', 'shown again: keeps its status until it is left');
  r = addResult(r, false, { at: 400, ms: 5000 });
  assert.deepEqual([r.st, r.n, r.right, r.first, r.last, r.seen], ['wrong', 1, 0, 0, 0, 2]);
  r = revealItem(r);
  assert.deepEqual([r.st, r.shown], ['revealed', 1]);
  r = addResult(seenItem(r, 500), true, { at: 600 });
  assert.deepEqual([r.st, r.n, r.right, r.first, r.last], ['right', 2, 1, 0, 1], 'the first try stays what it was');
  assert.equal(revealItem(r).st, 'right', 'revealing after a right answer keeps it right');
  const missed = addResult(null, false, { revealed: true });
  assert.deepEqual([missed.st, missed.shown, missed.seen], ['revealed', 1, 1]);
});

test('history: older records and course results read in the current form; a cleared record stays cleared', () => {
  const old = { n: 3, right: 2, ms: 900, hist: [[10, 1], [20, 0], [30, 1]], at: 31 };
  const r = upgrade(old);
  assert.deepEqual([r.st, r.first, r.last, r.seen, r.skip, r.shown, r.ls, r.ms], ['right', 1, 1, 3, 0, 0, 30, 900]);
  assert.equal(upgrade({ n: 4, right: 1, hist: [[1, 1], [2, 0]] }).first, null, 'a capped history does not know the first try');
  assert.equal(upgrade({ n: 2, right: 0, hist: [] }).st, 'wrong');
  assert.equal(upgrade({ n: 0, right: 0, hist: [] }), null, 'an old cleared record reads as none');
  assert.equal(upgrade(null, true).st, 'right', 'a course result counts as a first answer');
  assert.equal(upgrade({ n: 0, right: 0, hist: [] }, false).st, 'wrong');
  assert.equal(upgrade(cleared(), true).st, 'new', 'cleared in this form: the course result does not come back');
  const next = addResult(old, false, { at: 40 });
  assert.deepEqual([next.n, next.right, next.first, next.st, next.hist.length], [4, 2, 1, 'wrong', 4], 'answering again keeps the old history');
});

test('history: written parts, quick decks, notes and the summary by status', () => {
  const bank = makeBank(def());
  const w = bank.byId.get('w');
  const entryParts = [
    { v: '0', ok: true, first: true, tried: true, shown: false },
    { v: null, ok: null, first: null, tried: false, shown: false },
    { v: '4', ok: false, first: false, tried: true, shown: true },
  ];
  let rw = addParts(addResult(null, false, { revealed: true }), entryParts, w.parts);
  assert.deepEqual(rw.parts, [{ n: 1, right: 1, shown: 0, st: 'right' }, null, { n: 1, right: 0, shown: 1, st: 'revealed' }]);
  rw = addParts(rw, [{ tried: true, first: false }, {}, { tried: false, shown: false }], w.parts);
  assert.deepEqual(rw.parts.map((p) => p?.st ?? null), ['wrong', null, 'skipped']);
  assert.deepEqual(rw.parts[0], { n: 2, right: 1, shown: 0, st: 'wrong' });
  assert.match(historyNote(rw), /0 of 2 parts right/);

  const recs = new Map([
    ['pr:a', addResult(null, true)],
    ['pr:b', addResult(null, false)],
    ['pr:c', skipItem(addResult(null, false))],
    ['pr:d', seenItem(null)],
    ['pr:e', skipItem(null)],
  ]);
  const recordOf = (x) => recs.get(recordKey(x)) ?? null;
  const ids = (k, topics = null) => pool(bank, topics).filter((x) => inQuick(k, recordOf(x))).map((x) => x.id);
  assert.deepEqual(ids('wrong'), ['b', 'c'], 'wrong: the newest answer was wrong, even if skipped since');
  assert.deepEqual(ids('skipped'), ['c', 'e']);
  assert.deepEqual(ids('new'), ['f', 'w']);
  assert.deepEqual(ids('skipped', ['t1']), ['c'], 'respects the chosen topics');
  assert.equal(historyNote(null), '');
  assert.equal(historyNote(recs.get('pr:c')), 'Skipped last time · Last answer wrong · seen once');
  assert.equal(historyNote(recs.get('pr:a')), 'Last answer right · seen once');

  const s = summarize(bank, recordOf);
  const t1 = s.topics.find((t) => t.id === 't1');
  assert.deepEqual(t1.marks, { right: 1, wrong: 1, skipped: 1, seen: 1, new: 0 });
  assert.equal(t1.seen, 4);
  assert.deepEqual(s.total.marks, { right: 1, wrong: 1, skipped: 2, seen: 1, new: 2 });
  assert.equal(s.total.seen, 5);
});

test('sheets: looked up once per visit, pages counted, listed most needed first; a bad sheet set is refused', () => {
  const page = (id) => ({ id, label: id, src: `${id}.webp`, width: 10, height: 13 });
  const bank = makeBank({ ...def(), sheets: { title: 'Crib sheets', sets: [{ id: 's1', title: 'Sheet 1', pages: [page('front'), page('back')] }] } });
  assert.equal(bank.sheets.title, 'Crib sheets');
  const store = new Map();
  const recordOf = (item) => store.get(recordKey(item)) ?? null;
  const put = (item, fn) => store.set(recordKey(item), fn(recordOf(item)));
  const [a, b] = bank.items;
  put(a, (r) => addResult(r, false));
  put(a, (r) => sheetItem(r, { visit: true }));
  put(a, (r) => sheetItem(r, { page: 'back' }));
  put(a, (r) => sheetItem(r, { visit: true, page: 'back' }));
  put(b, (r) => sheetItem(r, { visit: true, page: 'front' }));
  put({ generated: true, type: 'g' }, (r) => sheetItem(r, { visit: true }));
  const ra = recordOf(a);
  assert.equal(ra.sheet, 2);
  assert.deepEqual(ra.sheets, { back: 2 });
  assert.equal(ra.n, 1, 'the answer stays counted');
  assert.match(historyNote(ra), /sheets looked at twice/);
  const use = sheetUse(bank, recordOf);
  assert.equal(use.questions, 3);
  assert.equal(use.opens, 4);
  assert.deepEqual(use.pages, { back: 2, front: 1 });
  assert.equal(use.rows[0].title, a.title ?? a.id);
  assert.equal(use.rows.find((r) => r.title === 'New')?.n, 1, 'a generator type counts as one question');
  assert.deepEqual(cleared().sheets, null, 'Clear practice history clears it too');
  assert.equal(cleared().sheet, 0);
  assert.throws(() => makeBank({ ...def(), sheets: { sets: [{ id: 's', title: 'S', pages: [page('x'), page('x')] }] } }), /repeat/);
  assert.throws(() => makeBank({ ...def(), sheets: { sets: [{ id: 's', title: 'S', pages: [{ id: 'y', label: 'y', src: 'y.webp' }] }] } }), /width and height/);
  assert.equal(makeBank(def()).sheets, null);
});

test('session: a saved deck comes back as it was left, older sessions included', () => {
  const bank = makeBank(def());
  const s = newSession(bank, { topics: ['t1'], seed: 7 });
  assert.equal(s.deck.length, 4);
  assert.equal(hasProgress(s), false);
  const [r0, r1, r2] = s.deck;
  s.answers[r0] = { v: '1', ok: true, rec: true, pending: false };
  s.skips[r1] = 1;
  setDraft(s, r2, 0, 'half typed');
  s.i = 2;
  s.counted = `2:${r2}`;
  const back = restoreSession(bank, JSON.parse(JSON.stringify(s))); // a reload, or the copy another device reads
  assert.deepEqual(back, s);
  assert.equal(hasProgress(back), true);
  assert.deepEqual([deckState(back, r0), deckState(back, r1), deckState(back, r2)], ['ok', 'skipped', 'new']);
  setDraft(back, r2, 0, '');
  assert.deepEqual(back.drafts, {}, 'an emptied draft is dropped');

  // a session saved before this history had no skips, drafts, quick or counted
  const { skips, drafts, quick, counted, ...older } = s;
  const migrated = restoreSession(bank, JSON.parse(JSON.stringify(older)));
  assert.deepEqual([migrated.skips, migrated.drafts, migrated.quick, migrated.counted], [{}, {}, null, null]);
  assert.deepEqual(migrated.answers, s.answers);
  assert.equal(migrated.i, 2);

  assert.equal(restoreSession(bank, null), null);
  assert.equal(restoreSession(bank, { ...s, v: 2 }), null);
  assert.equal(restoreSession(bank, { ...s, deck: ['gone'] }), null, 'nothing left: no session');
});

test('session: questions gone from the bank are dropped, the position stays on the same question', () => {
  const bank = makeBank(def());
  const s = newSession(bank, { order: 'authored', seed: 3 });
  s.deck = ['a', 'gone', 'b', '~g/12', 'c'];
  s.i = 2;
  s.answers = { gone: { v: '1', ok: true }, a: { v: '0', ok: false } };
  const back = restoreSession(bank, s);
  assert.deepEqual(back.deck, ['a', 'b', '~g/12', 'c'], 'generated refs come back from their seed');
  assert.equal(back.deck[back.i], 'b');
  assert.deepEqual(Object.keys(back.answers), ['a']);
  assert.equal(restoreSession(bank, { ...s, i: 1 }).deck[restoreSession(bank, { ...s, i: 1 }).i], 'b', 'on a dropped one: the next one left');
});

test('session: an exam keeps its deck, answers and timer; quick decks take the items given', () => {
  const bank = makeBank(def());
  const exam = newSession(bank, { mode: 'exam', seed: 9, now: 1000 });
  assert.equal(exam.deck.length, 4);
  assert.deepEqual(exam.exam, { started: 1000, ends: 1000 + 20 * 60000, done: false });
  exam.answers[exam.deck[0]] = { v: '1', ok: true };
  const back = restoreSession(bank, JSON.parse(JSON.stringify(exam)));
  assert.equal(back.exam.ends, exam.exam.ends);
  assert.equal(deckState(back, exam.deck[0]), 'answered', 'not marked before the end');
  assert.equal(restoreSession(makeBank({ ...def(), exam: undefined }), exam), null, 'no exam in the bank any more');
  const quick = newSession(bank, { items: [bank.byId.get('c'), bank.byId.get('a')], order: 'authored', quick: 'wrong' });
  assert.deepEqual([quick.deck, quick.quick, quick.mode], [['c', 'a'], 'wrong', 'practice']);
});

test('session: a newer copy from another device is merged without losing what only this one has', () => {
  const bank = makeBank(def());
  const local = newSession(bank, { order: 'authored', seed: 5 });
  const remote = JSON.parse(JSON.stringify(local));
  local.answers.a = { v: '1', ok: true, rec: true };
  setDraft(local, 'c', 0, 'mine');
  local.deck = [...local.deck, '~g/77'];
  local.answers['~g/77'] = { v: '0', ok: true, rec: true };
  remote.answers.b = { v: '0', ok: false, rec: true };
  remote.skips.a = 1;
  remote.i = 3;
  const m = mergeSession(local, remote);
  assert.equal(m.i, 3, 'the newer position');
  assert.deepEqual(Object.keys(m.answers).sort(), ['a', 'b', '~g/77'].sort());
  assert.deepEqual(m.skips, {}, 'answered here: not skipped');
  assert.deepEqual(m.drafts, { c: { 0: 'mine' } });
  assert.ok(m.deck.includes('~g/77'), 'a question answered only here stays in the deck');
  const other = newSession(bank, { seed: 6 });
  assert.equal(mergeSession(local, other), other, 'another deck: taken as it is');
});
