/**
 * The practice view's pure parts (src/practice/bank.js, stats.js, tutor.js tutorContext): banks are validated and
 * indexed; decks hold what they should in a seeded order; generated items come back from their refs; shuffled
 * options keep what is right; 'more like this' makes new instances or finds unanswered siblings; records and the
 * performance summary add up; the drill favors what is missed; the tutor's context carries the key.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBank, validateItem, resolve, generateItem, pool, deckOf, examDeck, drillDeck, presented, gradeChoice, gradeAnswer, gradePart, likeThis, genRef, normalizeItem } from '../src/practice/bank.js';
import { addResult, summarize, recordKey, HIST } from '../src/practice/stats.js';
import { tutorContext } from '../src/practice/tutor.js';

const mcq = (id, topic, n = 4, extra = {}) => ({ id, topic, kind: 'choice', prompt: `Question ${id}?`, choices: Array.from({ length: n }, (_, i) => ({ id: String.fromCharCode(97 + i), label: `option ${i}`, why: `why ${i}` })), answer: 'c', ...extra });
const def = () => ({
  id: 'demo',
  title: 'Final review',
  groups: [{ id: 'g1', title: 'One' }, { id: 'g2', title: 'Two' }],
  topics: [{ id: 't1', title: 'Topic 1', group: 'g1' }, { id: 't2', title: 'Topic 2', group: 'g1' }, { id: 't3', title: 'Topic 3', group: 'g2' }],
  items: [
    ...Array.from({ length: 10 }, (_, i) => mcq(`a${i}`, 't1', 4, i < 3 ? { type: 'sum' } : {})),
    ...Array.from({ length: 10 }, (_, i) => mcq(`b${i}`, 't2', 5)),
    { id: 'w1', topic: 't3', kind: 'written', prompt: 'Prove it.', solution: ['Because.'], rubric: ['States the claim', 'Proves it'] },
    { id: 'n1', topic: 't3', kind: 'answer', prompt: '2 + 2?', check: (t) => t.trim() === '4', key: '4', accept: '4' },
    { id: 'm1', topic: 't3', kind: 'choice', prompt: 'Pick the evens.', choices: ['1', '2', '3', '4'], answer: [1, 3] },
  ],
  generators: [{
    type: 'sum',
    topic: 't1',
    title: 'New sum',
    generate(r) {
      const a = r.int(1, 50);
      const b = r.int(1, 50);
      return { kind: 'answer', prompt: `${a} + ${b}?`, check: (t) => Number(t) === a + b, key: String(a + b), accept: String(a + b) };
    },
  }],
  exam: { size: 12, pass: 10, minutes: 30 },
});

test('practice bank: normalized and valid; malformed banks and items are refused', () => {
  const bank = makeBank(def());
  assert.equal(bank.items.length, 23);
  for (const item of bank.items) assert.deepEqual(validateItem(item, bank), [], item.id);
  const m1 = bank.byId.get('m1');
  assert.deepEqual(m1.choices.map((c) => c.id), ['0', '1', '2', '3'], 'string choices get index ids');
  assert.deepEqual(m1.answer, ['1', '3'], 'index answers become ids');
  assert.equal(m1.multi, true);
  assert.throws(() => makeBank({ ...def(), items: [mcq('x', 'nope')] }), /unknown topic/);
  assert.throws(() => makeBank({ ...def(), items: [mcq('x', 't1'), mcq('x', 't1')] }), /repeats/);
  assert.throws(() => makeBank({ ...def(), generators: [{ type: 'a/b', topic: 't1', generate() {} }] }), /bad generator type/);
  const bad = makeBank({ ...def(), items: [mcq('x', 't1', 4, { answer: 'z' })] }).byId.get('x');
  assert.match(validateItem(bad).join(), /not a choice id/);
  const noKey = makeBank({ ...def(), items: [{ id: 'k', topic: 't1', kind: 'answer', prompt: 'p', check: () => false, key: '1', accept: '1' }] }).byId.get('k');
  assert.match(validateItem(noKey).join(), /rejects its own answer/);
});

test('practice bank: decks hold the chosen topics once each, in a seeded order; authored order on request', () => {
  const bank = makeBank(def());
  const t1 = pool(bank, ['t1']);
  assert.equal(t1.length, 10);
  const a = deckOf(bank, pool(bank), { seed: 5 });
  assert.deepEqual([...a].sort(), bank.items.map((x) => x.id).sort());
  assert.deepEqual(deckOf(bank, pool(bank), { seed: 5 }), a, 'same seed, same order');
  assert.notDeepEqual(deckOf(bank, pool(bank), { seed: 6 }), a);
  assert.deepEqual(deckOf(bank, t1, { order: 'authored' }), t1.map((x) => x.id));
  const exam = examDeck(bank, pool(bank), 3);
  assert.equal(exam.length, 12);
  assert.equal(new Set(exam).size, 12);
  assert.ok(exam.every((id) => bank.byId.get(id).kind === 'choice'), 'the exam draws its kinds only');
});

test('practice bank: generated items come back from their refs, the same for the same seed', () => {
  const bank = makeBank(def());
  const ref = genRef('sum', 42);
  const item = resolve(bank, ref);
  assert.equal(item.id, ref);
  assert.equal(item.topic, 't1');
  assert.equal(item.generated, true);
  assert.equal(item.type, 'sum');
  assert.deepEqual(validateItem(item, bank), []);
  assert.equal(generateItem(bank, 'sum', 42).prompt, item.prompt);
  bank.cache.clear();
  assert.equal(resolve(bank, ref).prompt, item.prompt, 'regenerated after a reload');
  assert.equal(resolve(bank, '~nope/1'), null);
  assert.equal(resolve(bank, 'missing'), null);
  const prompts = new Set(Array.from({ length: 40 }, (_, s) => generateItem(bank, 'sum', s + 1).prompt));
  assert.ok(prompts.size > 30, 'seeds give different questions');
});

test('practice bank: shown options are shuffled per seed and keep every id, why and the right answer', () => {
  const bank = makeBank(def());
  const item = bank.byId.get('b3');
  let moved = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const shown = presented(item, seed);
    assert.deepEqual(shown.choices.map((c) => c.id).sort(), item.choices.map((c) => c.id));
    for (const c of shown.choices) assert.equal(c, item.choices.find((x) => x.id === c.id));
    assert.equal(shown.answer, item.answer);
    if (shown.choices.map((c) => c.id).join() !== 'a,b,c,d,e') moved++;
  }
  assert.ok(moved > 20);
  assert.equal(presented({ ...item, keepOrder: true }, 3).choices, item.choices);
});

test('practice bank: grading choices (one or all that apply) and typed answers', () => {
  const bank = makeBank(def());
  assert.equal(gradeChoice(bank.byId.get('a0'), 'c').ok, true);
  assert.equal(gradeChoice(bank.byId.get('a0'), 'b').ok, false);
  const m1 = bank.byId.get('m1');
  assert.equal(gradeChoice(m1, ['3', '1']).ok, true);
  assert.equal(gradeChoice(m1, ['1']).ok, false);
  assert.equal(gradeChoice(m1, ['1', '3', '0']).ok, false);
  assert.equal(gradeAnswer(bank.byId.get('n1'), ' 4 ').ok, true);
  assert.equal(gradeAnswer(bank.byId.get('n1'), '5').ok, false);
  assert.equal(gradeAnswer({ check: () => { throw new Error('x'); } }, '1').ok, false, 'a throwing check counts as wrong');
  assert.deepEqual(gradeAnswer({ check: () => ({ ok: false, why: 'sign' }) }, '1'), { ok: false, why: 'sign' });
});

test('practice bank: more like this makes new instances of a generated type, else unanswered siblings of the topic', () => {
  const bank = makeBank(def());
  const deck = deckOf(bank, pool(bank), { seed: 1 });
  const fixed = bank.byId.get('a0'); // type 'sum': a generator exists
  const more = likeThis(bank, fixed, deck, 0, 5, 9);
  assert.equal(more.length, 5);
  assert.equal(new Set(more).size, 5);
  assert.ok(more.every((ref) => resolve(bank, ref)?.type === 'sum' && !deck.includes(ref)));
  const b = bank.byId.get('b0'); // no type: siblings from t2 not yet passed in the deck
  const at = deck.indexOf('b0');
  const sib = likeThis(bank, b, deck, at, 3, 1);
  assert.ok(sib.length > 0 && sib.length <= 3);
  for (const id of sib) {
    assert.equal(bank.byId.get(id).topic, 't2');
    assert.ok(deck.indexOf(id) > at, `${id} is not one already done`);
  }
});

test('practice stats: records add up, history is capped, and the summary orders the weakest topics first', () => {
  let rec = null;
  for (let i = 0; i < 20; i++) rec = addResult(rec, i % 4 !== 0, { ms: 1000, at: 1000 + i });
  assert.equal(rec.n, 20);
  assert.equal(rec.right, 15);
  assert.equal(rec.ms, 20000);
  assert.equal(rec.hist.length, HIST);
  assert.equal(addResult(null, true, { ms: 1e9 }).ms, 10 * 60 * 1000, 'time on one item is capped');
  const bank = makeBank(def());
  const data = new Map();
  const put = (item, oks, from = Date.now() - 1000) => data.set(recordKey(item), oks.reduce((r, ok, i) => addResult(r, ok, { at: from + i }), null));
  for (const id of ['a0', 'a1']) put(bank.byId.get(id), [true, true, true]);
  for (const id of ['b0', 'b1']) put(bank.byId.get(id), [false, true, false]);
  put({ generated: true, type: 'sum' }, [true, true], Date.now() - 100); // the newest two
  const s = summarize(bank, (item) => data.get(recordKey(item)) ?? null);
  const row = (id) => s.topics.find((t) => t.id === id);
  assert.equal(row('t1').n, 8, 'fixed items and the type\u2019s generated ones');
  assert.equal(row('t1').right, 8);
  assert.equal(row('t1').seen, 2);
  assert.equal(row('t2').acc, 2 / 6);
  assert.deepEqual(s.weakest.map((t) => t.id), ['t2', 't1', 't3']);
  assert.equal(s.total.n, 14);
  assert.equal(s.today.n, 14);
  assert.equal(s.streak, 2, 'the newest answers were right');
  assert.equal(row('t1').trend.length, 8);
});

test('practice drill: picks weigh the topics and items missed most', () => {
  const bank = makeBank(def());
  const recs = new Map();
  for (const x of bank.items) if (x.topic === 't1') recs.set(x.id, { n: 5, right: 5 });
  for (const x of bank.items) if (x.topic === 't2') recs.set(x.id, { n: 5, right: 0 });
  let fromT2 = 0;
  let total = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const deck = drillDeck(bank, pool(bank, ['t1', 't2']), (x) => recs.get(x.id), { seed, size: 8 });
    assert.equal(new Set(deck).size, 8);
    fromT2 += deck.filter((id) => bank.byId.get(id).topic === 't2').length;
    total += deck.length;
  }
  assert.ok(fromT2 / total > 0.8, `missed topic dominates (${fromT2}/${total})`);
});

test('practice tutor: the context names the question, the options as shown, the answer and the key', () => {
  const bank = makeBank({ ...def(), courseTitle: 'Demo course', source: 'demo/bank.js' });
  const item = presented(bank.byId.get('a0'), 4);
  const ctx = tutorContext({ item, bank, shownChoices: item.choices, answer: { answered: true, right: false, text: 'B. option 1' } });
  assert.equal(ctx.course.title, 'Demo course');
  assert.equal(ctx.form, 'multiple-choice question');
  assert.equal(ctx.topic, 'Topic 1');
  assert.deepEqual(ctx.choices.map((c) => c.letter), ['A', 'B', 'C', 'D']);
  assert.deepEqual(ctx.choices.map((c) => c.label), item.choices.map((c) => c.label), 'options in the order shown');
  assert.equal(ctx.choices.filter((c) => c.correct).length, 1);
  assert.equal(ctx.choices.find((c) => c.correct).label, 'option 2');
  assert.ok(ctx.choices.every((c) => c.why.startsWith('why')));
  assert.equal(ctx.answered, true);
  assert.equal(ctx.right, false);
  assert.equal(ctx.source, 'demo/bank.js');
  const w = tutorContext({ item: bank.byId.get('w1'), bank });
  assert.deepEqual(w.reference.rubric, ['States the claim', 'Proves it']);
  assert.deepEqual(w.reference.solution, ['Because.']);
  const html = makeBank({ ...def(), format: 'html', items: [{ id: 'h', topic: 't1', kind: 'answer', prompt: '<p>Run <code>a &lt; b</code></p><pre class="code">x\ny</pre>', check: () => true, key: '<b>3</b>' }] });
  const h = tutorContext({ item: html.byId.get('h'), bank: html });
  assert.match(h.prompt, /Run a < b/);
  assert.match(h.prompt, /x\ny/);
  assert.equal(h.reference.answer, '3');
});

test('practice bank: a written problem\u2019s parts may be small questions of their own, validated and graded like items', () => {
  const raw = {
    id: 'cache', topic: 't3', kind: 'written', prompt: 'A cache.', solution: ['See the parts.'], rubric: [],
    parts: [
      { label: '(a)', prompt: 'Number of sets:', kind: 'answer', key: '16', accept: '16', check: (t) => t.trim() === '16', solution: '1024 / 64.' },
      { label: '(b)', prompt: 'Associativity?', kind: 'choice', choices: ['direct-mapped', '2-way', '4-way'], answer: 1 },
      { label: '(c)', prompt: 'Explain why.', solution: 'Because.' },
    ],
  };
  const item = normalizeItem(raw);
  assert.deepEqual(validateItem(item), []);
  assert.equal(item.parts[1].answer, '1', 'a choice part\u2019s answer becomes its choice id');
  assert.deepEqual(item.parts[1].choices.map((c) => c.id), ['0', '1', '2']);
  assert.equal(gradePart(item.parts[0], ' 16 ').ok, true);
  assert.equal(gradePart(item.parts[0], '8').ok, false);
  assert.equal(gradePart(item.parts[1], '1').ok, true);
  assert.equal(gradePart(item.parts[1], '2').ok, false);
  assert.equal(gradePart(item.parts[2], 'anything').ok, false, 'a part on paper is never auto-graded');
  // a checkable part is held to its kind's rules
  const broken = normalizeItem({ ...raw, parts: [{ prompt: 'x', kind: 'answer', key: '1', accept: '2', check: (t) => t === '1' }, { prompt: 'y', kind: 'choice', choices: ['only one'], answer: 0 }, { prompt: 'z', kind: 'essay' }] });
  const problems = validateItem(broken).join('\n');
  assert.match(problems, /part 1: check rejects its own answer/);
  assert.match(problems, /part 2: a choice item needs at least two choices/);
  assert.match(problems, /part 3: kind must be choice or answer/);
});

test('practice tutor: a written problem\u2019s context carries what was entered in each part', () => {
  const bank = makeBank(def());
  const item = normalizeItem({ id: 'w2', topic: 't3', kind: 'written', prompt: 'A cache.', solution: ['S.'], parts: [{ label: '(a)', prompt: 'Sets:', kind: 'answer', key: '16', check: (t) => t === '16' }] });
  const ctx = tutorContext({ item, bank, answer: { answered: true, right: false, text: '(a) 8 (not right)' } });
  assert.equal(ctx.answer, '(a) 8 (not right)');
  assert.match(ctx.prompt, /Sets:/);
});
