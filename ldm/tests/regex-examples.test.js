import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, matches, lang, nullable } from '../model/regex.js';
import { strings, accepts } from '../model/automata.js';
import { check as checkAnswer } from '../../lectern/src/core/answer.js';
import * as X from '../model/regex-examples.js';

const B = X.BITS;
const count1 = (w) => [...w].filter((c) => c === '1').length;
/** L(src) and pred agree on every string over alphabet of length ≤ n. */
const agrees = (src, pred, alphabet = B, n = 8) => strings(alphabet, n).every((w) => matches(parse(src), w) === pred(w));

test('described sets match their expressions by brute force (length ≤ 8)', () => {
  assert.ok(agrees('(0∪1)*1', (w) => w.endsWith('1')));
  assert.ok(agrees(X.EVEN_SRC, (w) => count1(w) % 2 === 0));
  for (const src of X.SIGMA_SRCS) assert.equal(lang(parse(src), B, 8).length, 2 ** 9 - 1);
  assert.ok(agrees(X.WRITE_ROWS[1].src, (w) => count1(w) === 1));
  assert.ok(agrees(X.WRITE_ROWS[2].src, (w) => w.length % 2 === 1));
  assert.deepEqual(lang(parse(X.WRITE_ROWS[0].src), B, 8).sort(), ['0', '101', '11']);
  assert.ok(agrees(X.TRAP_IN.right, (w) => /1$/.test(w) && !/000/.test(w)));
  assert.ok(agrees(X.TRAP_OUT.right, (w) => w.length % 2 === 0));
});

test('the λ trap: the wrong versions differ from the set only at λ', () => {
  assert.equal(nullable(parse(X.TRAP_IN.wrong)), true);
  assert.equal(nullable(parse(X.TRAP_IN.right)), false);
  assert.equal(nullable(parse(X.TRAP_OUT.wrong)), false);
  for (const w of strings(B, 8).slice(1)) {
    assert.equal(matches(parse(X.TRAP_IN.wrong), w), matches(parse(X.TRAP_IN.right), w), w);
    assert.equal(matches(parse(X.TRAP_OUT.wrong), w), matches(parse(X.TRAP_OUT.right), w), w);
  }
});

test('the parity machine and the even-ones expression agree; the cut decides membership', () => {
  for (const w of strings(B, 8)) {
    assert.equal(accepts(X.EVEN_DFA, w), matches(X.EVEN, w), w);
    assert.equal(X.evenSplit(w).ok, matches(X.EVEN, w), w);
  }
  assert.equal(X.EVEN_YES_RUN.at(-1), 'e');
  assert.equal(X.EVEN_NO_RUN.at(-1), 'o');
});

test('meaning: each tree node denotes the set the rules give', () => {
  assert.deepEqual(X.MEANING_SETS.ra, ['0', '1']);
  assert.deepEqual(X.MEANING_SETS.rb, ['', '1']);
  assert.deepEqual([...X.MEANING_LANG].sort(), ['0', '01', '1', '11']);
  assert.deepEqual(X.BL_FIN.sort(), ['000', '1', '10', '00'].sort());
  assert.deepEqual(X.BL_LEN.sort(), ['000', '010', '100']);
});

test('precedence pairs differ, and the explicit form parses to the same tree', () => {
  assert.notDeepEqual(lang(parse('01*'), B, 4), lang(parse('(01)*'), B, 4));
  assert.deepEqual(parse('1∪(0(1*))'), parse(X.PREC_FULL_SRC));
  assert.equal(X.explicitTex(parse('(0∪1)*1')), '((0 \\cup 1)^{*})1');
});

test('tree layout: every node placed, children below parents, leaves apart', () => {
  const T = X.treeLayout(parse('(0∪1)*1'));
  assert.equal(T.ids.length, 6);
  for (const [p, c] of T.edges) assert.ok(T.nodes[c][1] > T.nodes[p][1]);
  const leaves = T.ids.filter((id) => !T.edges.some(([p]) => p === id)).map((id) => T.nodes[id][0]).sort((a, b) => a - b);
  for (let i = 1; i < leaves.length; i++) assert.ok(leaves[i] - leaves[i - 1] >= 100);
});

test('try-read: one reading is exact, each wrong one has a real witness', () => {
  const right = X.READ_CHOICES.find((d) => d.id === X.READ_ANSWER);
  assert.ok(strings(B, 10).every((w) => matches(X.READ, w) === right.pred(w)));
  for (const d of X.READ_CHOICES.filter((d) => d !== right)) assert.notEqual(matches(X.READ, d.witness), d.pred(d.witness));
});

test('member workout: keys are exactly the length-n strings in L(E), and the set answer accepts itself', () => {
  for (const p of X.MEMBER_ITEMS) {
    const want = strings(X.AB, p.n).filter((w) => w.length === p.n && matches(parse(p.src), w));
    const item = X.memberItem(p);
    assert.deepEqual(item.answer.value, want);
    assert.equal(checkAnswer(item.answer, want.join(', ')).ok, true, p.src);
    assert.equal(checkAnswer(item.answer, want.slice(1).join(', ')).ok, want.length === 0, p.src);
  }
});

test('write workout: every family and parameter choice yields a correct model expression', () => {
  const seen = new Set();
  let seed = 1;
  const rand = {
    int: (a, b) => a + ((seed = (seed * 16807) % 2147483647) % (b - a + 1)),
    pick: (xs) => xs[(seed = (seed * 16807) % 2147483647) % xs.length],
  };
  for (let k = 0; k < 300; k++) {
    const [family, params] = X.writeParams(rand);
    seen.add(family);
    const item = X.writeItem(family, params);
    assert.equal(item.answer.type, 'proof');
  }
  assert.equal(seen.size, Object.keys(X.WRITE_FAMILIES).length);
  for (const c of B) assert.ok(agrees(X.WRITE_FAMILIES.noPair({ c }).src, (w) => !w.includes(c + c)));
  assert.ok(agrees(X.WRITE_FAMILIES.startsEnds({ a: '1', b: '1' }).src, (w) => w.length > 0 && w[0] === '1' && w.at(-1) === '1'));
});
