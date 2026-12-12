import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUMULATIVE, SINCE_EXAM2, shuffled, score } from '../src/model/bank.js';
import { MIXED, SECTIONS, EXAM_SIZE, ITEMS, section, pool, runIds } from '../src/model/sections.js';
import { UNITS, SINCE_EXAM2 as SINCE_UNITS } from '../src/model/units.js';
import { G1, G2, G3, CYCLIC, prefixClash } from '../src/model/computed.js';
import { PROBLEMS, COURSES, courseGraph, kahn, kahnPartial, topK, treeRows, dijkstraTable } from '../src/model/problems.js';
import * as G from '../../graphs/src/model/graph.js';
import * as D from '../../dijkstra/src/model/dijkstra.js';
import * as M from '../../master/src/model/master.js';
import { huffman, frequencies, twoQueueCost } from '../../huffman/src/model/huffman.js';

const ALL = [...CUMULATIVE, ...SINCE_EXAM2];
const byId = new Map(ALL.map((q) => [q.id, q]));
const q = (id) => {
  assert.ok(byId.has(id), `question ${id} exists`);
  return byId.get(id);
};
/** The text of the correct choice, and a check that no other choice has the same value. */
const answer = (id) => {
  const x = q(id);
  return x.choices[x.answer].html;
};
const num = (id) => Number(answer(id));
const seq = (id) => answer(id).replace(/^\[|\]$/g, '').split(', ');
const nums = (id) => seq(id).map(Number);

/* ---------- the sets ---------- */

test('100 cumulative questions over every unit, 40 on the units since Exam 2 only', () => {
  assert.equal(CUMULATIVE.length, 100);
  assert.equal(SINCE_EXAM2.length, 40);
  for (const u of UNITS.filter((u) => u.id !== 'st')) assert.ok(CUMULATIVE.filter((x) => x.unit === u.id).length >= 6, `${u.id} has at least 6 cumulative questions`);
  assert.ok(SINCE_EXAM2.every((x) => SINCE_UNITS.includes(x.unit)));
  for (const u of ['lg7', 'lg8-1', 'lg8-2', 'lg8-3']) assert.ok(SINCE_EXAM2.filter((x) => x.unit === u).length >= 7, u);
  assert.equal(new Set(ALL.map((x) => x.id)).size, ALL.length, 'ids are unique');
  assert.ok(CUMULATIVE.every((x) => x.id.startsWith('c.')) && SINCE_EXAM2.every((x) => x.id.startsWith('s.')));
});

test('every question: one correct choice, distinct choices, an explanation for every option', () => {
  for (const x of ALL) {
    assert.ok(UNITS.some((u) => u.id === x.unit), `${x.id}: known unit`);
    assert.ok(x.prompt.length > 20, `${x.id}: prompt`);
    assert.ok(x.choices.length >= 3 && x.choices.length <= 5, `${x.id}: ${x.choices.length} choices`);
    assert.ok(Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.choices.length, `${x.id}: answer index`);
    assert.equal(new Set(x.choices.map((c) => c.html)).size, x.choices.length, `${x.id}: distinct choices`);
    for (const c of x.choices) assert.ok(typeof c.why === 'string' && c.why.length > 15, `${x.id}: explanation for "${c.html}"`);
    // computed questions: no distractor carries the model's answer
    if (x.value !== undefined) {
      const right = JSON.stringify(x.choices[x.answer].value);
      assert.equal(right, JSON.stringify(x.value), `${x.id}: the correct choice is the model's answer`);
      x.choices.forEach((c, k) => k !== x.answer && assert.notEqual(JSON.stringify(c.value), right, `${x.id}: distractor "${c.html}" equals the answer`));
    }
  }
});

test('correct answers are spread over the positions', () => {
  const at = [0, 0, 0, 0, 0];
  for (const x of ALL) at[x.answer]++;
  for (let k = 0; k < 4; k++) assert.ok(at[k] >= 20, `position ${k}: ${at[k]}`);
});

/* ---------- computed answers, checked independently ---------- */

test('LG 1 and LG 3 traces', () => {
  const st = [];
  const pops = [];
  for (const [op, x] of [['push', 4], ['push', 7], ['pop'], ['push', 1], ['push', 9], ['pop'], ['push', 3], ['pop'], ['pop']]) op === 'push' ? st.push(x) : pops.push(st.pop());
  assert.equal(num('c.lg1.stack'), pops.at(-1));
  assert.equal(num('c.lg3.binsearch'), Math.floor(Math.log2(5000)) + 1);

  const asc = (a) => [...a].sort((x, y) => x - y);
  const b = nums('c.lg3.bubble');
  assert.deepEqual(asc(b), asc([6, 2, 9, 4, 1, 7]));
  assert.deepEqual(b.slice(-2), [7, 9], 'two passes put the two largest last');
  assert.deepEqual(b.slice(0, 4), [2, 4, 1, 6]);
  const s = nums('c.lg3.selection');
  assert.deepEqual(s.slice(0, 2), [5, 10], 'two passes put the two smallest first');
  assert.deepEqual(asc(s), asc([29, 10, 14, 37, 13, 5]));
  const r = nums('c.lg3.radix');
  const input = [170, 45, 75, 90, 802, 24, 2, 66];
  assert.deepEqual(r, [...input].sort((x, y) => (x % 10) - (y % 10) || input.indexOf(x) - input.indexOf(y)), 'stable by the ones digit');
});

test('master theorem answers agree with the exact recurrence', () => {
  for (const id of ['c.lg4.m1', 'c.lg4.m2', 'c.lg4.m3', 'c.lg4.m4']) {
    const x = q(id);
    const res = M.analyze(x.pr);
    assert.equal(x.value, res.answer.key);
    // T(b^d) / answer(b^d) stays within a constant band as d grows
    const ratios = [10, 14, 18].map((d) => M.solveExact(x.pr, d) / M.answerAt(res, x.pr.b ** d));
    assert.ok(Math.max(...ratios) / Math.min(...ratios) < 1.6, `${id}: ratios ${ratios}`);
  }
  assert.equal(answer('c.lg4.level'), '(9/4)n');
});

/** A plain BST with insert, remove (inorder predecessor) and the traversals, independent of trees/. */
function bst(keys) {
  let root = null;
  const ins = (t, k) => (t ? (k < t.k ? { ...t, l: ins(t.l, k) } : { ...t, r: ins(t.r, k) }) : { k, l: null, r: null });
  for (const k of keys) root = ins(root, k);
  return root;
}
const post = (t) => (t ? [...post(t.l), ...post(t.r), t.k] : []);
const pre = (t) => (t ? [t.k, ...pre(t.l), ...pre(t.r)] : []);
const ino = (t) => (t ? [...ino(t.l), t.k, ...ino(t.r)] : []);

test('trees: AVL and BST answers', () => {
  const avl = nums('c.lg5.avl-preorder');
  // rebuild from preorder (a BST) and check sorted keys and the AVL balance everywhere
  const t = bst(avl);
  assert.deepEqual(ino(t), [10, 20, 25, 30, 40, 50]);
  const height = (n) => (n ? 1 + Math.max(height(n.l), height(n.r)) : 0);
  const balanced = (n) => !n || (Math.abs(height(n.l) - height(n.r)) <= 1 && balanced(n.l) && balanced(n.r));
  assert.ok(balanced(t));
  assert.notDeepEqual(avl, pre(bst([10, 20, 30, 40, 50, 25])), 'not the unbalanced BST');
  assert.equal(num('c.lg5.avl-root'), 4);
  assert.deepEqual(nums('c.lg5.bst-post').map(String), post(bst([50, 30, 70, 20, 40, 60, 80, 35])).map(String));
  const left = ino(bst([50, 30, 70, 20, 40, 60, 80, 35, 45])).filter((k) => k < 50);
  assert.equal(num('c.lg5.bst-remove'), Math.max(...left));
  const r = q('c.lg5.restructure');
  assert.equal(r.value, 62);
});

/** Independent min-heap operations on plain arrays (0-based). */
function siftUp(a, i) {
  while (i > 0 && a[i] < a[(i - 1) >> 1]) {
    [a[i], a[(i - 1) >> 1]] = [a[(i - 1) >> 1], a[i]];
    i = (i - 1) >> 1;
  }
}
function siftDown(a, i, n = a.length) {
  for (;;) {
    const l = 2 * i + 1;
    if (l >= n) return;
    const c = l + 1 < n && a[l + 1] < a[l] ? l + 1 : l;
    if (a[c] >= a[i]) return;
    [a[c], a[i]] = [a[i], a[c]];
    i = c;
  }
}

test('heaps: insert, removeMin, bottom-up, index arithmetic, height', () => {
  const a = [2, 5, 4, 9, 7, 8, 6, 3];
  siftUp(a, a.length - 1);
  assert.deepEqual(nums('c.lg6.insert'), a);
  const b = [4, 9, 6, 15, 11, 8, 20, 17];
  b[0] = b.pop();
  siftDown(b, 0);
  assert.deepEqual(nums('c.lg6.remove'), b);
  const c = [8, 5, 3, 9, 6, 2, 7, 1];
  for (let i = (c.length >> 1) - 1; i >= 0; i--) siftDown(c, i);
  assert.deepEqual(nums('c.lg6.heapify'), c);
  assert.deepEqual(q('c.lg6.index').value, [2, 13, 14]);
  assert.equal(num('c.lg6.height'), 6);
});

/** Independent open addressing: insert keys, return the slot of `k`. */
function openSlot(keys, N, step, k) {
  const slots = Array(N).fill(null);
  for (const key of keys) {
    for (let i = 0; i < N; i++) {
      const j = (((key % N) + step(key, i)) % N + N) % N;
      if (slots[j] == null) {
        slots[j] = key;
        break;
      }
    }
  }
  return slots.indexOf(k);
}

test('hashing: probes, chains, hash codes, removal, rehashing', () => {
  assert.equal(num('c.lg7.linear'), openSlot([14, 25, 3, 36, 47, 8], 11, (_, i) => i, 47));
  assert.equal(num('s.lg7.quadratic'), openSlot([22, 33, 44, 55], 11, (_, i) => i * i, 55));
  assert.equal(num('s.lg7.double'), openSlot([18, 41, 22, 44, 59, 32, 31, 73], 13, (k, i) => i * (7 - (k % 7)), 31));
  const keys = [12, 44, 13, 88, 23, 94, 11, 39, 20, 16, 5];
  const chains = Array(11).fill(0);
  for (const k of keys) chains[k % 11]++;
  assert.equal(num('c.lg7.chain'), Math.max(...chains));
  // Horner in 32-bit arithmetic, then mod 13
  let h = 0;
  for (const ch of 'cab') h = (Math.imul(h, 33) + ch.charCodeAt(0)) | 0;
  assert.equal(num('c.lg7.poly'), ((h % 13) + 13) % 13);
  assert.equal(num('c.lg7.prime'), new Set(Array.from({ length: 12 }, (_, i) => (4 * (i + 3)) % 16)).size);
  // 13, 24, 35 fill 2, 3, 4; 24 removed (defunct): get(35) inspects 2, 3, 4
  assert.equal(num('s.lg7.defunct'), 3);
  // 4/7 > 1/2 rehashes into 17; reinsert by old index: 37, 3, 10, 20
  assert.equal(num('s.lg7.rehash'), openSlot([37, 3, 10, 20], 17, (_, i) => i, 20));
});

/** Independent BFS and recursive DFS (neighbors alphabetical). */
function nbrs(g, v) {
  return g.edges.flatMap(([a, c]) => (a === v ? [c] : !g.directed && c === v ? [a] : [])).sort();
}
function bfs(g, s) {
  const seen = [s];
  for (let i = 0; i < seen.length; i++) for (const w of nbrs(g, seen[i])) if (!seen.includes(w)) seen.push(w);
  return seen;
}
function dfs(g, s, seen = []) {
  seen.push(s);
  for (const w of nbrs(g, s)) if (!seen.includes(w)) dfs(g, w, seen);
  return seen;
}

test('graphs: traversal orders, edge types, levels, topological orders, cycles', () => {
  assert.deepEqual(seq('c.lg81.bfs'), bfs(G1, 'A'));
  assert.deepEqual(seq('s.lg81.dfs'), dfs(G1, 'A'));
  assert.equal(answer('c.lg81.edgetype'), 'cross edge');
  // level of H: grow BFS levels
  let level = 0;
  for (let frontier = ['A'], seen = new Set(['A']); !seen.has('H') || !frontier.length; level++) {
    if (frontier.includes('H')) break;
    frontier = [...new Set(frontier.flatMap((v) => nbrs(G.GRID, v)))].filter((v) => !seen.has(v));
    frontier.forEach((v) => seen.add(v));
  }
  assert.equal(num('s.lg81.level'), level);
  const topo = q('c.lg81.topo');
  topo.choices.forEach((c, k) => assert.equal(G.isTopological(G.TASKS, c.html.split(', ')), k === topo.answer, `topo choice ${c.html}`));
  assert.ok(G.findCycle(CYCLIC));
  // the vertices output before the in-counts get stuck, in any order
  const partial = kahnPartial(6, CYCLIC.edges.map(([a, c]) => [a.charCodeAt(0) - 65, c.charCodeAt(0) - 65])).map((i) => String.fromCharCode(65 + i));
  assert.deepEqual([...q('s.lg81.cycle').value].sort(), partial.sort());
});

test('Dijkstra answers agree with Bellman-Ford', () => {
  assert.equal(num('c.lg82.dist'), D.bellmanFord(D.GRAPH, 'A').dist.F);
  assert.equal(num('s.lg82.dist'), D.bellmanFord(G2, 'A').dist.F);
  for (const [id, g] of [['c.lg82.order', D.GRAPH], ['s.lg82.order', G2]]) {
    const bf = D.bellmanFord(g, 'A').dist;
    const order = seq(id);
    assert.equal(order.length, g.vertices.length);
    for (let i = 1; i < order.length; i++) assert.ok(bf[order[i - 1]] <= bf[order[i]], `${id}: removed by distance`);
  }
  assert.equal(num('s.lg82.improve'), 3);
});

test('MST answers agree with brute force and an independent union-find', () => {
  assert.equal(num('c.lg83.weight'), G.bruteMST(G.WEIGHTED));
  assert.equal(num('s.lg83.weight'), G.bruteMST(G3));
  for (const [id, g] of [['c.lg83.reject', G.WEIGHTED], ['s.lg83.reject', G3]]) {
    const parent = Object.fromEntries(g.vertices.map((v) => [v.id, v.id]));
    const find = (x) => (parent[x] === x ? x : find(parent[x]));
    let first = null;
    for (const [a, c, w] of [...g.edges].sort((x, y) => x[2] - y[2])) {
      if (find(a) === find(c)) {
        first = `${a}\u2013${c} (${w})`;
        break;
      }
      parent[find(a)] = find(c);
    }
    assert.equal(answer(id), first);
  }
  // Prim from D: every vertex joins by the lightest edge leaving the tree so far
  const order = seq('s.lg83.prim');
  for (let i = 1; i < order.length; i++) {
    const tree = order.slice(0, i);
    const cross = G.WEIGHTED.edges.filter(([a, c]) => tree.includes(a) !== tree.includes(c));
    const best = Math.min(...cross.map((e) => e[2]));
    assert.ok(cross.some(([a, c, w]) => w === best && [a, c].includes(order[i])), `Prim step ${i}`);
  }
  // union by size, ties: first root under the second
  const parent = [...Array(8).keys()];
  const size = Array(8).fill(1);
  const find = (x) => (parent[x] === x ? x : find(parent[x]));
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [3, 6]]) {
    let [ra, rb] = [find(a), find(b)];
    if (size[ra] > size[rb]) [ra, rb] = [rb, ra];
    parent[ra] = rb;
    size[rb] += size[ra];
  }
  const depth = (x) => (parent[x] === x ? 0 : 1 + depth(parent[x]));
  assert.equal(num('s.lg83.unionfind'), Math.max(...parent.map((_, x) => depth(x))));
});

test('Huffman answers', () => {
  const f = frequencies('BANANA BANDANA');
  assert.equal(num('s.st.bits'), twoQueueCost(f));
  const r = huffman(f);
  assert.equal(num('s.st.depth'), r.codes.B.length);
  assert.equal(prefixClash(r.codes), null);
  const pf = q('s.st.prefix');
  pf.choices.forEach((c, k) => {
    const codes = Object.fromEntries(c.html.split(', ').map((x) => x.split(' = ')));
    assert.equal(prefixClash(codes) === null, k === pf.answer, c.html);
  });
});

/* ---------- application problems ---------- */

test('application problems: complete, with rubrics', () => {
  assert.ok(PROBLEMS.length >= 4 && PROBLEMS.length <= 8);
  assert.equal(new Set(PROBLEMS.map((p) => p.id)).size, PROBLEMS.length);
  for (const p of PROBLEMS) {
    assert.ok(p.units.length && p.units.every((u) => UNITS.some((x) => x.id === u)), p.id);
    assert.ok(p.parts.length >= 2 && p.parts.every((x) => x.prompt && x.solution.length > 40), `${p.id}: parts with solutions`);
    assert.ok(p.rubric.length >= 3, `${p.id}: rubric`);
  }
  assert.ok(PROBLEMS.filter((p) => p.parts.some((x) => x.solution.includes('class="code"'))).length >= PROBLEMS.length - 1, 'all but the recursion-tree problem ask for Java');
  assert.ok(PROBLEMS.some((p) => p.units.some((u) => SINCE_UNITS.includes(u))));
});

test('application problems: traces and numbers', () => {
  const byP = Object.fromEntries(PROBLEMS.map((p) => [p.id, p]));
  // recursion tree: level i of 4T(n/2) + cn costs 2^i cn; the answer is n^2
  treeRows(4, 2, 2).forEach((r) => assert.equal(M.qval(r.total), 2 ** r.level));
  assert.equal(byP['p.recurrence'].check.answerKey, M.answerOf({ p: M.Q(2), k: 0 }).key);
  // course schedule: a valid order, and none with the extra pair
  const { order, cyclicPairs } = byP['p.courses'].check;
  assert.ok(G.isTopological(courseGraph(COURSES.pairs), order.map(String)));
  assert.deepEqual(kahn(COURSES.n, cyclicPairs), []);
  assert.ok(G.findCycle(courseGraph(cyclicPairs)));
  // network delay: the trace ends at Bellman-Ford's distances
  const { rows, delay } = byP['p.delay'].check;
  const bf = D.bellmanFord(G2, 'A').dist;
  assert.deepEqual(rows.at(-1).dist, bf);
  assert.equal(delay, Math.max(...Object.values(bf)));
  assert.equal(rows.length, G2.vertices.length);
  // cabling: the MST weight, and the shortest-path tree costs more
  assert.equal(byP['p.cable'].check.weight, G.bruteMST(G3));
  assert.ok(byP['p.cable'].check.spw > byP['p.cable'].check.weight);
  // top k: brute force over counts
  const { words, k, ans } = byP['p.topk'].check;
  const cnt = (w) => words.filter((x) => x === w).length;
  const brute = [...new Set(words)].sort((a, b) => cnt(b) - cnt(a) || a.localeCompare(b)).slice(0, k);
  assert.deepEqual(ans, brute);
  assert.deepEqual(topK(['b', 'a', 'b', 'a', 'c'], 2), ['a', 'b'], 'ties alphabetical');
  // the Dijkstra table helper on the lesson graph
  assert.deepEqual(dijkstraTable(D.GRAPH, 'A').rows.at(-1).dist, D.bellmanFord(D.GRAPH, 'A').dist);
});

/* ---------- sections and runs ---------- */

test('sections: the cumulative set, since Exam 2, the problems, and the cumulative set unit by unit', () => {
  assert.equal(new Set(SECTIONS.map((x) => x.id)).size, SECTIONS.length, 'section ids are unique');
  assert.ok(!section(MIXED), 'mixed is not a section');
  assert.deepEqual(section('cumulative').items, CUMULATIVE);
  assert.deepEqual(section('since-exam2').items, SINCE_EXAM2);
  assert.deepEqual(section('application').items, PROBLEMS);
  const units = SECTIONS.filter((x) => x.group === 'Cumulative, by unit');
  assert.deepEqual(units.flatMap((x) => x.items), CUMULATIVE, 'the unit sections split the cumulative set in its order');
  for (const x of units) assert.ok(x.items.length > 0 && x.items.every((q) => q.unit === x.id), x.id);
  assert.equal(ITEMS.size, CUMULATIVE.length + SINCE_EXAM2.length + PROBLEMS.length, 'question and problem ids do not collide');
});

test('runs: mixed is everything shuffled by seed; a section keeps its written order; exam mode, only missed', () => {
  const everything = [...ALL, ...PROBLEMS].map((x) => x.id);
  const a = runIds(MIXED, { seed: 7 });
  assert.deepEqual([...a].sort(), [...everything].sort(), 'mixed: every question and problem, once');
  assert.deepEqual(a, runIds(MIXED, { seed: 7 }), 'the same seed, the same order');
  assert.notDeepEqual(a, runIds(MIXED, { seed: 8 }));
  assert.notDeepEqual(a, everything, 'shuffled');
  for (const s of SECTIONS) assert.deepEqual(runIds(s.id, { seed: 7 }), s.items.map((x) => x.id), `${s.id}: written order`);

  const exam = runIds(MIXED, { mode: 'exam', seed: 3 });
  assert.equal(exam.length, EXAM_SIZE);
  assert.ok(exam.every((id) => byId.has(id)), 'exam mode: multiple choice only');
  assert.equal(new Set(exam).size, EXAM_SIZE);
  const since = runIds('since-exam2', { mode: 'exam', seed: 3 });
  const order = SINCE_EXAM2.map((x) => x.id);
  assert.equal(since.length, EXAM_SIZE, '30 of the 40');
  assert.deepEqual(since, order.filter((id) => since.includes(id)), 'a section exam keeps the written order');
  assert.deepEqual(runIds('lg7', { mode: 'exam', seed: 3 }), section('lg7').items.map((x) => x.id), 'a small section: all of it');
  assert.deepEqual(pool('application', 'exam'), [], 'no problems in exam mode');

  const lg7 = section('lg7').items.map((x) => x.id);
  const progress = Object.fromEntries([...lg7.slice(0, 3), PROBLEMS[0].id].map((id) => [id, true]));
  assert.deepEqual(runIds('lg7', { missed: true, progress }), lg7.slice(3));
  assert.equal(runIds(MIXED, { missed: true, progress, seed: 1 }).length, everything.length - 4);

  for (const x of ALL.slice(0, 20)) {
    const s = shuffled(x, 12345);
    assert.equal(s.choices[s.answer].html, x.choices[x.answer].html);
  }
  const ids = CUMULATIVE.slice(0, 4).map((x) => x.id);
  const answers = { [ids[0]]: answer(ids[0]), [ids[1]]: 'nope' };
  const sc = score(CUMULATIVE, ids, answers);
  assert.deepEqual([sc.total, sc.answered, sc.correct], [4, 2, 1]);
});
