import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  holds, relFrom, relProps, classes, covers, minimal, maximal, least, greatest, incomparable, countRelations,
  degreeSequence, adjMatrix, adjList, fromMatrix, components, connected, vertexConnectivity, edgeConnectivity, eulerWalk, hamilton,
  isomorphism, havelHakimi, triangles, kSubsets, fact, perm, choose, binomTerm, words, levels, tmRun, tmStep, BLANK, ACC, REJ,
} from '../model/discrete.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** All permutations of xs. */
function* perms(xs) {
  if (xs.length <= 1) return yield xs.slice();
  for (let i = 0; i < xs.length; i++) for (const p of perms([...xs.slice(0, i), ...xs.slice(i + 1)])) yield [xs[i], ...p];
}
/** A deterministic stream of pseudo-random numbers in [0, 1). */
function lcg(seed) {
  let x = seed;
  return () => ((x = (x * 1103515245 + 12345) % 2147483648), x / 2147483648);
}
const randomGraph = (n, p, rnd) => {
  const V = range(1, n).map(String);
  return { V, E: V.flatMap((u, i) => V.slice(i + 1).filter(() => rnd() < p).map((v) => [u, v])) };
};
const hasEdge = (E, a, b) => E.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

test('relProps agrees with the definitions on every relation on a 3-element set, and its witnesses are real', () => {
  const A = [0, 1, 2];
  const cells = A.flatMap((x) => A.map((y) => [x, y]));
  for (let m = 0; m < 512; m++) {
    const R = cells.filter((_, i) => (m >> i) & 1);
    const r = (x, y) => holds(R, x, y);
    const p = relProps(A, R);
    assert.equal(p.refl, A.every((x) => r(x, x)));
    assert.equal(p.irr, A.every((x) => !r(x, x)));
    assert.equal(p.sym, A.every((x) => A.every((y) => !r(x, y) || r(y, x))));
    assert.equal(p.anti, A.every((x) => A.every((y) => !(r(x, y) && r(y, x)) || x === y)));
    assert.equal(p.trans, A.every((x) => A.every((y) => A.every((z) => !(r(x, y) && r(y, z)) || r(x, z)))));
    if (!p.refl) assert.ok(!r(p.noLoop, p.noLoop));
    if (!p.sym) assert.ok(r(...p.oneWay) && !r(p.oneWay[1], p.oneWay[0]));
    if (!p.anti) assert.ok(p.twoWay[0] !== p.twoWay[1] && r(...p.twoWay) && r(p.twoWay[1], p.twoWay[0]));
    if (!p.trans) assert.ok(r(p.broken[0], p.broken[1]) && r(p.broken[1], p.broken[2]) && !r(p.broken[0], p.broken[2]));
  }
});

test('countRelations: 2^(n²) relations, 2^(n² − n) reflexive, 2^(n(n+1)/2) symmetric', () => {
  for (const n of [1, 2, 3]) {
    assert.equal(countRelations(n, () => true), 2 ** (n * n));
    assert.equal(countRelations(n, (A, R) => relProps(A, R).refl), 2 ** (n * n - n));
    assert.equal(countRelations(n, (A, R) => relProps(A, R).sym), 2 ** ((n * (n + 1)) / 2));
  }
});

test('classes partition the domain; mod 4 on 0…11 gives four classes of three', () => {
  const A = range(0, 11);
  const cl = classes(A, relFrom(A, (x, y) => (x - y) % 4 === 0));
  assert.deepEqual(cl.map((c) => c.length), [3, 3, 3, 3]);
  assert.deepEqual(cl.flat().sort((a, b) => a - b), A);
  assert.throws(() => classes(A, relFrom(A, (x, y) => x <= y)));
});

test('Hasse covers, extremal elements and incomparable pairs of divisibility on 1…12', () => {
  const A = range(1, 12);
  const R = relFrom(A, (x, y) => y % x === 0);
  const cov = covers(A, R);
  for (const [x, y] of cov) assert.ok(y % x === 0 && [2, 3, 5, 7, 11].includes(y / x), `${x} ≺ ${y} is a prime step`);
  assert.equal(cov.length, A.flatMap((x) => A.filter((y) => y % x === 0 && [2, 3, 5, 7, 11].includes(y / x))).length);
  assert.deepEqual(minimal(A, R), [1]);
  assert.deepEqual(maximal(A, R), [7, 8, 9, 10, 11, 12]);
  assert.equal(least(A, R), 1);
  assert.equal(greatest(A, R), undefined);
  for (const [x, y] of incomparable(A, R)) assert.ok(y % x !== 0 && x % y !== 0);
});

test('graph representations round-trip, and degrees add up to twice the edges', () => {
  const rnd = lcg(3);
  for (let k = 0; k < 40; k++) {
    const G = randomGraph(6, 0.5, rnd);
    const M = adjMatrix(G.V, G.E);
    assert.equal(fromMatrix(G.V, M).length, G.E.length);
    assert.equal(degreeSequence(G.V, G.E).reduce((a, b) => a + b, 0), 2 * G.E.length);
    for (const v of G.V) assert.equal(adjList(G.V, G.E)[v].length, M[G.V.indexOf(v)].reduce((a, b) => a + b));
  }
});

test('connectivity by brute force matches the definitions on small graphs', () => {
  const rnd = lcg(11);
  for (let k = 0; k < 40; k++) {
    const G = randomGraph(5, 0.6, rnd);
    if (!connected(G.V, G.E)) {
      assert.equal(vertexConnectivity(G.V, G.E).k, 0);
      assert.equal(edgeConnectivity(G.V, G.E).k, 0);
      continue;
    }
    const kv = vertexConnectivity(G.V, G.E);
    // no smaller vertex set disconnects (unless only one vertex would be left)
    for (let s = 0; s < kv.k; s++) for (const cut of kSubsets(G.V, s)) {
      const W = G.V.filter((v) => !cut.includes(v));
      assert.ok(connected(W, G.E.filter(([a, b]) => W.includes(a) && W.includes(b))));
    }
    const ke = edgeConnectivity(G.V, G.E);
    assert.ok(ke.k <= Math.min(...degreeSequence(G.V, G.E)));
    assert.ok(kv.k <= ke.k, 'κ ≤ λ');
    assert.ok(!connected(G.V, G.E.filter((e) => !ke.cut.includes(e))));
  }
  const K4 = { V: ['a', 'b', 'c', 'd'], E: kSubsets(['a', 'b', 'c', 'd'], 2) };
  assert.equal(vertexConnectivity(K4.V, K4.E).k, 3);
  assert.equal(edgeConnectivity(K4.V, K4.E).k, 3);
});

test('eulerWalk returns a walk using every edge once exactly when the parity theorem says so', () => {
  const rnd = lcg(5);
  for (let k = 0; k < 80; k++) {
    const G = randomGraph(6, 0.55, rnd);
    const odd = G.V.filter((v) => G.E.filter((e) => e.includes(v)).length % 2 === 1).length;
    const used = G.V.filter((v) => G.E.some((e) => e.includes(v)));
    const r = eulerWalk(G.V, G.E);
    const expected = !connected(used, G.E) || (odd !== 0 && odd !== 2) ? null : odd === 0 ? 'circuit' : 'trail';
    assert.equal(r.kind, expected);
    if (!r.kind) continue;
    assert.equal(r.walk.length, G.E.length + 1);
    const left = G.E.map((e) => [...e]);
    for (let i = 1; i < r.walk.length; i++) {
      const j = left.findIndex((e) => hasEdge([e], r.walk[i - 1], r.walk[i]));
      assert.ok(j >= 0, 'each step uses an unused edge');
      left.splice(j, 1);
    }
    assert.equal(r.walk[0] === r.walk.at(-1), r.kind === 'circuit');
  }
});

test('hamilton agrees with trying every vertex order', () => {
  const rnd = lcg(9);
  for (let k = 0; k < 40; k++) {
    const G = randomGraph(6, 0.45, rnd);
    const orders = [...perms(G.V)];
    const isPath = (o) => o.every((v, i) => i === 0 || hasEdge(G.E, o[i - 1], v));
    const path = hamilton(G.V, G.E);
    const cycle = hamilton(G.V, G.E, { cycle: true });
    assert.equal(path !== null, orders.some(isPath));
    assert.equal(cycle !== null, orders.some((o) => isPath(o) && hasEdge(G.E, o.at(-1), o[0])));
    if (path) assert.ok(isPath(path) && new Set(path).size === G.V.length);
    if (cycle) assert.ok(isPath(cycle) && cycle[0] === cycle.at(-1) && new Set(cycle).size === G.V.length);
  }
});

test('isomorphism agrees with trying every bijection, and its map preserves edges', () => {
  const rnd = lcg(13);
  for (let k = 0; k < 40; k++) {
    const G = randomGraph(5, 0.5, rnd);
    const H = randomGraph(5, 0.5, rnd);
    const iso = (f) => G.E.length === H.E.length && G.E.every(([a, b]) => hasEdge(H.E, f[G.V.indexOf(a)], f[G.V.indexOf(b)]));
    const any = [...perms(H.V)].some(iso);
    const m = isomorphism(G, H);
    assert.equal(m !== null, any);
    if (m) assert.ok(G.E.every(([a, b]) => hasEdge(H.E, m[a], m[b])));
  }
});

test('Havel–Hakimi agrees with searching every graph on up to 5 vertices', () => {
  for (const n of [3, 4, 5]) {
    const V = range(1, n);
    const pairs = kSubsets(V, 2);
    const seen = new Set();
    for (let m = 0; m < 2 ** pairs.length; m++) seen.add(JSON.stringify(degreeSequence(V, pairs.filter((_, i) => (m >> i) & 1))));
    const seqs = (len, max) => (len === 0 ? [[]] : seqs(len - 1, max).flatMap((s) => range(0, s.length ? s.at(-1) : max).map((d) => [...s, d])));
    for (const s of seqs(n, n - 1)) assert.equal(havelHakimi(s), seen.has(JSON.stringify(s)), JSON.stringify(s));
  }
});

test('triangles, components', () => {
  const G = { V: ['a', 'b', 'c', 'd', 'e'], E: [['a', 'b'], ['b', 'c'], ['a', 'c'], ['d', 'e']] };
  assert.deepEqual(triangles(G.V, G.E), [['a', 'b', 'c']]);
  assert.deepEqual(components(G.V, G.E), [['a', 'b', 'c'], ['d', 'e']]);
});

test('counting helpers: Pascal, P(n, k), and binomial terms against expanding the product', () => {
  for (let n = 1; n <= 20; n++) for (let k = 1; k < n; k++) assert.equal(choose(n, k), choose(n - 1, k - 1) + choose(n - 1, k));
  assert.equal(perm(10, 3), 720);
  assert.equal(fact(6), 720);
  // (a x + b y)^n by repeated multiplication: coefficient list by power of y
  for (const [n, a, b] of [[5, 2, -3], [8, 2, -3], [6, 1, 2]]) {
    let poly = [1];
    for (let i = 0; i < n; i++) poly = [...poly.map((c) => c * a), 0].map((c, j) => c + (j > 0 ? poly[j - 1] * b : 0));
    poly.forEach((c, j) => assert.equal(binomTerm(n, a, b, j), c));
  }
  assert.equal(words(['0', '1'], 3).length, 8);
});

test('levels builds a recursive set one round at a time', () => {
  const lv = levels([0], [(x) => x + 2], 3);
  assert.deepEqual(lv, [[0], [0, 2], [0, 2, 4], [0, 2, 4, 6]]);
  const strs = levels([''], [(x) => `${x}a`, (x, y) => (x && y ? x + y : null)], 2);
  assert.deepEqual(strs[1], ['', 'a']);
});

test('Turing machine steps follow the course conventions', () => {
  const M = { states: ['q0'], start: 'q0', delta: { q0: { a: ['q0', 'b', 'L'], [BLANK]: [ACC, BLANK, 'R'] } } };
  const c1 = tmStep(M, { tape: ['a'], head: 0, state: 'q0' });
  assert.deepEqual(c1, { tape: ['b'], head: 0, state: 'q0' }, 'a move left on the leftmost cell stays put');
  const c2 = tmStep(M, c1);
  assert.equal(c2.state, REJ, 'a missing entry rejects');
  assert.equal(tmRun(M, '').result, 'accept');
  const loop = { states: ['q0'], start: 'q0', delta: { q0: { [BLANK]: ['q0', BLANK, 'R'] } } };
  assert.equal(tmRun(loop, '', 50).result, 'running');
});
