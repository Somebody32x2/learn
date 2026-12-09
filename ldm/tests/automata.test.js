import { test } from 'node:test';
import assert from 'node:assert/strict';
import { machine, dfa, isDFA, step, reach, runDFA, accepts, acceptingPath, strings, language, sameLanguage, reachableStates, edges, lambda } from '../model/automata.js';

// even number of 1s
const EVEN1 = dfa(['e', 'o'], ['0', '1'], 'e', ['e'], { e: { 0: 'e', 1: 'o' }, o: { 0: 'o', 1: 'e' } });
// NFA: second symbol from the end is 1
const SECOND = machine({ states: ['a', 'b', 'c'], alphabet: ['0', '1'], start: 'a', finals: ['c'], delta: { a: { 0: 'a', 1: ['a', 'b'] }, b: { 0: 'c', 1: 'c' } } });

test('a DFA runs one state per symbol and accepts by its last state', () => {
  assert.ok(isDFA(EVEN1));
  assert.deepEqual(runDFA(EVEN1, '1011'), ['e', 'o', 'o', 'e', 'o']);
  assert.equal(accepts(EVEN1, '1011'), false);
  assert.equal(accepts(EVEN1, ''), true);
  for (const x of strings(['0', '1'], 7)) assert.equal(accepts(EVEN1, x), [...x].filter((c) => c === '1').length % 2 === 0, x);
});

test('dfa() refuses a partial table', () => {
  assert.throws(() => dfa(['p'], ['a', 'b'], 'p', [], { p: { a: 'p' } }));
});

test('an NFA tracks every reachable state; dead ends reject', () => {
  assert.equal(isDFA(SECOND), false);
  assert.deepEqual(reach(SECOND, '10'), [['a'], ['a', 'b'], ['a', 'c']]);
  for (const x of strings(['0', '1'], 7)) assert.equal(accepts(SECOND, x), x.length >= 2 && x.at(-2) === '1', x);
  assert.deepEqual(step(SECOND, ['c'], '0'), []);
});

test('acceptingPath is a legal accepting run, or null', () => {
  for (const x of strings(['0', '1'], 6)) {
    const p = acceptingPath(SECOND, x);
    if (!accepts(SECOND, x)) { assert.equal(p, null); continue; }
    assert.equal(p.length, x.length + 1);
    assert.equal(p[0], SECOND.start);
    assert.ok(SECOND.finals.includes(p.at(-1)));
    for (let i = 0; i < x.length; i++) assert.ok(SECOND.delta[p[i]][x[i]].includes(p[i + 1]));
  }
});

test('strings, language, sameLanguage, reachableStates, edges, lambda', () => {
  assert.deepEqual(strings(['a', 'b'], 2), ['', 'a', 'b', 'aa', 'ab', 'ba', 'bb']);
  assert.deepEqual(language(EVEN1, 2), ['', '0', '00', '11']);
  assert.equal(sameLanguage(EVEN1, EVEN1), null);
  assert.equal(sameLanguage(EVEN1, SECOND), '');
  const M = machine({ states: ['p', 'q', 'r'], alphabet: ['a'], start: 'p', finals: ['q'], delta: { p: { a: 'q' }, q: { a: 'q' } } });
  assert.deepEqual(reachableStates(M), ['p', 'q']);
  assert.deepEqual(edges(EVEN1), [['e', 'e', '0'], ['e', 'o', '1'], ['o', 'o', '0'], ['o', 'e', '1']]);
  assert.equal(lambda(''), 'λ');
});
