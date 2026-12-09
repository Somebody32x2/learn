import { test } from 'node:test';
import assert from 'node:assert/strict';
import { machine, accepts, isDFA, strings, sameLanguage, acceptingPath } from '../model/automata.js';
import { parse, matches } from '../model/regex.js';
import {
  subsetConstruction, trellis, paths, nthFromEnd, nthPred, lastBitsSubset, separate, shortestOnes,
  E01, N2, CONTAINS, ENDS, WORDS, WORD_SET,
} from '../model/subset.js';

const B = ['0', '1'];
const SUBS = [[], ['a'], ['b'], ['c'], ['a', 'b'], ['a', 'c'], ['b', 'c'], ['a', 'b', 'c']];

/** A deterministic pseudo-random stream of NFAs over {0, 1} with states a, b, c. */
function* randomNFAs(count, seed = 7) {
  let x = seed;
  const next = () => ((x = (x * 1103515245 + 12345) % 2147483648), x);
  for (let k = 0; k < count; k++) {
    const delta = {};
    for (const s of ['a', 'b', 'c']) delta[s] = { 0: SUBS[next() % 8], 1: SUBS[next() % 8] };
    const finals = SUBS[1 + (next() % 7)];
    yield machine({ states: ['a', 'b', 'c'], alphabet: B, start: 'a', finals, delta });
  }
}

test('the lecture machines match regular expressions on every string up to length 8', () => {
  const cases = [
    [E01, '(0|1)*01'],
    [N2, '(0∪1)*10(0∪1)*'],
    [CONTAINS, '(0∪1)*110(0∪1)*'],
    [ENDS, '(0|1)*110'],
  ];
  for (const [M, re] of cases) {
    const ast = parse(re);
    for (const x of strings(B, 8)) assert.equal(accepts(M, x), matches(ast, x), `${re} on ${x}`);
  }
  for (const x of strings(WORDS.alphabet, 4)) assert.equal(accepts(WORDS, x), WORD_SET.includes(x), x);
});

test('the subset construction gives a DFA with the same language, for random NFAs', () => {
  for (const M of randomNFAs(200)) {
    const { D, sets, T } = subsetConstruction(M);
    assert.ok(isDFA(D));
    assert.equal(sameLanguage(M, D, 8), null);
    assert.deepEqual(sets.t0, [M.start]);
    for (const t of T) assert.equal(D.finals.includes(t), sets[t].some((s) => M.finals.includes(s)));
    const full = subsetConstruction(M, { reachableOnly: false });
    assert.equal(full.T.length, 8);
    assert.equal(sameLanguage(M, full.D, 7), null);
    assert.ok(T.length <= 8);
  }
});

test('reachableOnly keeps exactly the subsets some string leads to', () => {
  for (const M of randomNFAs(60, 99)) {
    const { sets, T } = subsetConstruction(M);
    const seen = new Set(strings(B, 8).map((x) => trellis(M, x).cols.at(-1).join()));
    assert.deepEqual(new Set(T.map((t) => sets[t].join())), seen);
  }
});

test('acceptance by some path agrees with the reachable sets, and dead paths are reported', () => {
  for (const M of randomNFAs(40, 3)) {
    for (const x of strings(B, 6)) {
      const ps = paths(M, x);
      const some = ps.some((p) => !p.dead && M.finals.includes(p.states.at(-1)));
      assert.equal(some, accepts(M, x));
      for (const p of ps) assert.equal(p.dead, p.states.length < x.length + 1);
      const path = acceptingPath(M, x);
      if (path) for (let i = 0; i < x.length; i++) assert.ok(trellis(M, x).moves.some(([j, s, t]) => j === i && s === path[i] && t === path[i + 1]));
    }
  }
});

test('n-th from the end: n + 1 NFA states, 2^n reachable subsets, one per tail', () => {
  for (let n = 1; n <= 7; n++) {
    const N = nthFromEnd(n);
    assert.equal(N.states.length, n + 1);
    for (const x of strings(B, n + 4)) assert.equal(accepts(N, x), nthPred(n)(x), x);
    const { D, sets, T } = subsetConstruction(N);
    assert.equal(T.length, 2 ** n);
    for (const w of strings(B, n).filter((w) => w.length === n)) {
      let t = 't0';
      for (const c of w) t = D.delta[t][c][0];
      assert.deepEqual(sets[t], lastBitsSubset(n, w));
    }
  }
});

test('any two distinct n-bit strings are separated by 1^(n−i), and by no shorter run of 1s', () => {
  for (let n = 1; n <= 6; n++) {
    const words = strings(B, n).filter((w) => w.length === n);
    const p = nthPred(n);
    for (const x of words) for (const y of words) {
      if (x === y) continue;
      const r = separate(n, x, y);
      assert.notEqual(r.inX, r.inY);
      assert.equal(r.inX, p(x + r.z));
      assert.equal(r.z, '1'.repeat(n - r.i));
      assert.equal(shortestOnes(n, x, y), r.k);
    }
  }
});

test('so no DFA with fewer than 2^n states works: the minimal DFA has exactly 2^n states (n ≤ 5)', () => {
  // Moore refinement on the subset DFA: count the classes of states with equal futures.
  for (let n = 1; n <= 5; n++) {
    const { D } = subsetConstruction(nthFromEnd(n));
    let cls = Object.fromEntries(D.states.map((t) => [t, D.finals.includes(t) ? 1 : 0]));
    for (;;) {
      const sig = Object.fromEntries(D.states.map((t) => [t, [cls[t], ...D.alphabet.map((a) => cls[D.delta[t][a][0]])].join()]));
      const ids = [...new Set(Object.values(sig))];
      const next = Object.fromEntries(D.states.map((t) => [t, ids.indexOf(sig[t])]));
      const same = new Set(Object.values(next)).size === new Set(Object.values(cls)).size;
      cls = next;
      if (same) break;
    }
    assert.equal(new Set(Object.values(cls)).size, 2 ** n);
  }
});
