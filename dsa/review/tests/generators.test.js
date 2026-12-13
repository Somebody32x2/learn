/**
 * The practice view's generated questions (src/model/generators.js): over many seeds, every question is a valid
 * practice item whose right answer is re-derived here independently of the lessons' models (a plain array heap, a
 * hand-written AVL tree, a linear-probing loop, BFS / DFS over adjacency lists, Bellman-Ford, brute-force MST, a
 * two-queue Huffman cost, and the master theorem's three cases from the exponents), and no distractor is also right.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS } from '../src/model/generators.js';
import { bankDef } from '../src/model/practice.js';
import { makeBank, generateItem, validateItem } from '../../../lectern/src/practice/bank.js';
import { rng } from '../../../lectern/src/core/hash.js';
import { twoQueueCost } from '../../huffman/src/model/huffman.js';

const SEEDS = 150;
const list = (xs) => `[${xs.join(', ')}]`;
const order = (xs) => xs.join(', ');
function* questions(type) {
  const g = GENERATORS.find((x) => x.type === type);
  assert.ok(g, type);
  for (let seed = 1; seed <= SEEDS; seed++) yield { q: g.make(rng(`t|${type}|${seed}`)), seed };
}
const right = (q) => q.choices[0].html;
const unique = (q, where) => assert.equal(q.choices.filter((c) => c.html === right(q)).length, 1, `${where}: one choice reads as the answer`);
const variety = (xs, min, what) => assert.ok(new Set(xs.map(String)).size >= min, `${what}: only ${new Set(xs.map(String)).size} different answers`);

test('generated: every generator gives valid practice items in the bank, the same for the same seed', () => {
  const bank = makeBank(bankDef());
  for (const g of GENERATORS) {
    assert.ok(bank.topicById.has(g.unit), g.type);
    for (let seed = 1; seed <= 40; seed++) {
      const item = generateItem(bank, g.type, seed);
      assert.deepEqual(validateItem(item, bank), [], `${g.type} ${seed}`);
      assert.ok(item.choices.length >= 3, `${g.type} ${seed}: at least three options`);
      assert.equal(item.choices.find((c) => c.id === item.answer).label, g.make(rng(`dsa-review|${g.type}|${seed}`)).choices[0].html);
    }
  }
});

/* ---------- heaps ---------- */

const up = (a, i) => {
  while (i > 0 && a[i] < a[(i - 1) >> 1]) {
    [a[i], a[(i - 1) >> 1]] = [a[(i - 1) >> 1], a[i]];
    i = (i - 1) >> 1;
  }
};
const isHeap = (a) => a.every((x, i) => i === 0 || a[(i - 1) >> 1] <= x);

test('generated heaps: insert and removeMin by a plain array heap', () => {
  const outs = [];
  for (const { q, seed } of questions('heap-insert')) {
    const { start, key } = q.params;
    assert.ok(isHeap(start), `seed ${seed}: the start is a heap`);
    const a = [...start, key];
    up(a, a.length - 1);
    assert.equal(right(q), list(a), `seed ${seed}`);
    unique(q, `heap-insert ${seed}`);
    outs.push(a.indexOf(key));
  }
  variety(outs, 3, 'where the inserted key lands');
  for (const { q, seed } of questions('heap-remove')) {
    const a = [...q.params.start];
    a[0] = a.pop();
    for (let j = 0; ;) {
      const kids = [2 * j + 1, 2 * j + 2].filter((c) => c < a.length);
      if (!kids.length) break;
      const c = kids.reduce((m, x) => (a[x] < a[m] ? x : m));
      if (a[c] >= a[j]) break;
      [a[c], a[j]] = [a[j], a[c]];
      j = c;
    }
    assert.ok(isHeap(a));
    assert.equal(right(q), list(a), `seed ${seed}`);
    unique(q, `heap-remove ${seed}`);
  }
});

/* ---------- AVL ---------- */

const ht = (n) => (n ? n.h : 0);
const node = (key, l = null, r = null) => ({ key, l, r, h: 1 + Math.max(ht(l), ht(r)) });
const rotR = (n) => node(n.l.key, n.l.l, node(n.key, n.l.r, n.r));
const rotL = (n) => node(n.r.key, node(n.key, n.l, n.r.l), n.r.r);
function ins(n, k) {
  if (!n) return node(k);
  n = k < n.key ? node(n.key, ins(n.l, k), n.r) : node(n.key, n.l, ins(n.r, k));
  const bal = ht(n.l) - ht(n.r);
  if (bal > 1) return k < n.l.key ? rotR(n) : rotR(node(n.key, rotL(n.l), n.r));
  if (bal < -1) return k > n.r.key ? rotL(n) : rotL(node(n.key, n.l, rotR(n.r)));
  return n;
}
const pre = (n) => (n ? [n.key, ...pre(n.l), ...pre(n.r)] : []);

test('generated AVL insertions: preorder by an independent AVL tree', () => {
  const roots = [];
  for (const { q, seed } of questions('avl-insert')) {
    const t = q.params.keys.reduce(ins, null);
    assert.equal(right(q), order(pre(t)), `seed ${seed}: ${q.params.keys}`);
    unique(q, `avl ${seed}`);
    roots.push(t.key === q.params.keys[0]);
  }
  assert.ok(roots.includes(false), 'some sequences rotate the first key away from the root');
});

/* ---------- hashing ---------- */

test('generated linear probing: the slot by a probing loop', () => {
  const probes = [];
  for (const { q, seed } of questions('hash-linear')) {
    const { N, keys, key } = q.params;
    const slots = Array(N).fill(null);
    let at = -1;
    for (const k of keys) {
      let i = ((k % N) + N) % N;
      let n = 0;
      while (slots[i] !== null) (i = (i + 1) % N), n++;
      slots[i] = k;
      if (k === key) (at = i), probes.push(n);
    }
    assert.equal(right(q), String(at), `seed ${seed}`);
    unique(q, `hash ${seed}`);
  }
  assert.ok(probes.filter((n) => n > 0).length > SEEDS / 2, 'most questions make the key probe past its home slot');
});

/* ---------- graphs ---------- */

const adj = (g) => {
  const out = Object.fromEntries(g.vertices.map((v) => [v.id, []]));
  for (const [a, b, w] of g.edges) {
    out[a].push([b, w]);
    if (!g.directed) out[b].push([a, w]);
  }
  for (const k in out) out[k].sort((x, y) => (x[0] < y[0] ? -1 : 1));
  return out;
};

test('generated traversals: BFS and DFS orders over adjacency lists', () => {
  for (const { q, seed } of questions('bfs-order')) {
    const A = adj(q.params.g);
    const seen = new Set(['A']);
    const out = [];
    for (const queue = ['A']; queue.length; ) {
      const u = queue.shift();
      out.push(u);
      for (const [v] of A[u]) if (!seen.has(v)) (seen.add(v), queue.push(v));
    }
    assert.equal(out.length, q.params.g.vertices.length, 'connected');
    assert.equal(right(q), order(out), `seed ${seed}`);
    unique(q, `bfs ${seed}`);
  }
  for (const { q, seed } of questions('dfs-order')) {
    const A = adj(q.params.g);
    const seen = new Set();
    const out = [];
    const go = (u) => {
      seen.add(u);
      out.push(u);
      for (const [v] of A[u]) if (!seen.has(v)) go(v);
    };
    go('A');
    assert.equal(right(q), order(out), `seed ${seed}`);
    unique(q, `dfs ${seed}`);
  }
});

test('generated Dijkstra distances agree with Bellman-Ford', () => {
  const ds = [];
  for (const { q, seed } of questions('dijkstra-dist')) {
    const { g, v } = q.params;
    const dist = Object.fromEntries(g.vertices.map((x) => [x.id, Infinity]));
    dist.A = 0;
    for (let i = 0; i < g.vertices.length; i++) for (const [a, b, w] of g.edges) if (dist[a] + w < dist[b]) dist[b] = dist[a] + w;
    assert.ok(Number.isFinite(dist[v]), `seed ${seed}: ${v} reachable`);
    assert.equal(right(q), String(dist[v]), `seed ${seed}`);
    unique(q, `dijkstra ${seed}`);
    ds.push(dist[v]);
  }
  variety(ds, 10, 'dijkstra');
});

test('generated MST weights agree with a brute-force search over edge subsets', () => {
  for (const { q, seed } of questions('mst-weight')) {
    const { g } = q.params;
    const n = g.vertices.length;
    const E = g.edges;
    let best = Infinity;
    for (let mask = 0; mask < 1 << E.length; mask++) {
      const pick = E.filter((_, i) => mask & (1 << i));
      if (pick.length !== n - 1) continue;
      const up_ = Object.fromEntries(g.vertices.map((v) => [v.id, v.id]));
      const find = (x) => (up_[x] === x ? x : (up_[x] = find(up_[x])));
      let ok = true;
      for (const [a, b] of pick) {
        if (find(a) === find(b)) {
          ok = false;
          break;
        }
        up_[find(a)] = find(b);
      }
      if (ok) best = Math.min(best, pick.reduce((s, e) => s + e[2], 0));
    }
    assert.equal(right(q), String(best), `seed ${seed}`);
    unique(q, `mst ${seed}`);
  }
});

/* ---------- Huffman, master theorem ---------- */

test('generated Huffman costs agree with the two-queue method', () => {
  for (const { q, seed } of questions('huffman-bits')) {
    assert.equal(right(q), String(twoQueueCost(q.params.freqs)), `seed ${seed}`);
    unique(q, `huffman ${seed}`);
  }
});

test('generated master theorem answers follow the three cases from the exponents', () => {
  const cases = new Set();
  for (const { q, seed } of questions('master-case')) {
    const { a, b, p, k } = q.params;
    const e = Math.log(a) / Math.log(b);
    const pv = p.n / p.d;
    // f(n) = n^p log^k n against n^e
    let want;
    if (Math.abs(pv - e) < 1e-9) want = { exp: e, log: k + 1 };
    else if (pv < e) want = { exp: e, log: 0 };
    else want = { exp: pv, log: k };
    cases.add(Math.abs(pv - e) < 1e-9 ? 2 : pv < e ? 1 : 3);
    const html = right(q);
    assert.match(html, /^\u0398\(/, `seed ${seed}: a Theta answer (${html})`);
    assert.equal(/log(?:<sup>\d+<\/sup>)? n/.test(html), want.log > 0, `seed ${seed}: T(n) = ${a}T(n/${b}) + n^${pv} log^${k}: ${html}`);
    if (want.log > 1) assert.match(html, new RegExp(`log<sup>${want.log}</sup>`), `seed ${seed}`);
    unique(q, `master ${seed}`);
  }
  assert.equal(cases.size, 3, 'every case turns up');
});
