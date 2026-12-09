import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strings } from '../model/automata.js';
import { pdaRun, pdaAccepts, ZERO_ONE, ZERO_TWO_ONES, inZeroOne, inZeroOneTwo, blockCounts, tmStep, BLANK } from '../model/pda.js';

test('the stack machine accepts exactly 0^n 1^n (every string over {0, 1} up to length 10)', () => {
  for (const w of strings(['0', '1'], 10)) assert.equal(pdaAccepts(ZERO_ONE, w), inZeroOne(w), w);
});

test('the second stack machine accepts exactly 0^n 1^(2n) (up to length 10)', () => {
  for (const w of strings(['0', '1'], 10)) {
    const c = blockCounts(w);
    assert.equal(pdaAccepts(ZERO_TWO_ONES, w), c !== null && c[1] === 2 * c[0], w);
  }
});

test('the run on 0011: push, push, pop, pop, back to the bottom marker', () => {
  const r = pdaRun(ZERO_ONE, '0011');
  assert.deepEqual(r.trace.map((c) => [c.state, c.stack.join('')]), [['p', 'Z'], ['p', '0Z'], ['p', '00Z'], ['q', '0Z'], ['q', 'Z']]);
  assert.equal(r.accepted, true);
  assert.equal(r.stuck, null);
});

test('rejections: too many zeros leave a 0 on the stack; a stray symbol has no move', () => {
  const extra = pdaRun(ZERO_ONE, '00011');
  assert.equal(extra.accepted, false);
  assert.equal(extra.stuck, null);
  assert.deepEqual(extra.trace.at(-1).stack, ['0', 'Z']);
  assert.equal(pdaRun(ZERO_ONE, '0111').stuck, 2);
  assert.equal(pdaRun(ZERO_ONE, '10').stuck, 0);
  assert.equal(pdaRun(ZERO_ONE, '0101').stuck, 2);
});

test('after 0^a 1^b with b ≤ a the stack holds a − b zeros above the bottom marker', () => {
  for (let a = 0; a <= 6; a++)
    for (let b = 0; b <= a; b++) {
      const r = pdaRun(ZERO_ONE, '0'.repeat(a) + '1'.repeat(b));
      assert.equal(r.stuck, null);
      assert.deepEqual(r.trace.at(-1).stack, [...'0'.repeat(a - b), 'Z']);
    }
});

test('language membership helpers', () => {
  assert.deepEqual(blockCounts('000111'), [3, 3]);
  assert.deepEqual(blockCounts(''), [0, 0]);
  assert.equal(blockCounts('010'), null);
  assert.ok(inZeroOne('') && inZeroOne('0011') && !inZeroOne('001') && !inZeroOne('1100'));
  assert.ok(inZeroOneTwo('') && inZeroOneTwo('012') && inZeroOneTwo('001122'));
  assert.ok(!inZeroOneTwo('0011') && !inZeroOneTwo('0121') && !inZeroOneTwo('00112'));
});

test('one Turing-machine step writes, changes state and moves; undefined means halt', () => {
  const f = { 's0,1': ['s1', '0', 'R'], 's1,0': ['s2', '1', 'L'] };
  assert.deepEqual(tmStep(f, { state: 's0', tape: ['B', '1', '1', '0', 'B'], head: 2 }), { state: 's1', tape: ['B', '1', '0', '0', 'B'], head: 3 });
  assert.deepEqual(tmStep(f, { state: 's1', tape: ['B', '1', '0', '1', 'B'], head: 2 }), { state: 's2', tape: ['B', '1', '1', '1', 'B'], head: 1 });
  assert.equal(tmStep(f, { state: 's2', tape: ['1'], head: 0 }), null);
  const input = ['B', '1', '1'];
  tmStep(f, { state: 's0', tape: input, head: 1 });
  assert.deepEqual(input, ['B', '1', '1'], 'the old tape is not changed');
});

test('stepping off either end of the stored tape adds a blank there', () => {
  const f = { 'a,1': ['a', '1', 'L'], 'b,1': ['b', '0', 'R'] };
  assert.deepEqual(tmStep(f, { state: 'a', tape: ['1'], head: 0 }), { state: 'a', tape: [BLANK, '1'], head: 0 });
  assert.deepEqual(tmStep(f, { state: 'b', tape: ['1'], head: 0 }), { state: 'b', tape: ['0', BLANK], head: 1 });
});
