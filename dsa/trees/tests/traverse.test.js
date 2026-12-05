import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GeneralTree } from '../src/core/general.js';
import { BinaryTree } from '../src/core/tree.js';
import { layout } from '../src/core/layout.js';
import * as T from '../src/core/traverse.js';

const SAMPLE = ['A', ['B', ['E'], ['F', ['J']]], ['C'], ['D', ['G'], ['H'], ['I']]];
const keys = (nodes) => nodes.map((n) => n.key).join('');

function rng(seed) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
}

/** A random general tree: each new node hangs under a random earlier node. */
function randomGeneral(rand, n) {
  const spec = [0];
  const all = [spec];
  for (let i = 1; i < n; i++) {
    const s = [i];
    all[Math.floor(rand() * all.length)].push(s);
    all.push(s);
  }
  return GeneralTree.parse(spec);
}

function randomBinary(rand, n) {
  const t = new BinaryTree();
  const seen = new Set();
  while (seen.size < n) {
    const k = Math.floor(rand() * 1000);
    if (!seen.has(k)) t.insert(k);
    seen.add(k);
  }
  return t;
}

test('the sample general tree: depth, height and the four orders', () => {
  const g = GeneralTree.parse(SAMPLE);
  assert.equal(g.size, 10);
  assert.equal(g.height(), 3);
  assert.equal(g.depth(g.find('J')), 3);
  assert.equal(g.height(g.find('D')), 1);
  assert.equal(keys(T.preorder(g.root)), 'ABEFJCDGHI');
  assert.equal(keys(T.postorder(g.root)), 'EJFBCGHIDA');
  assert.equal(keys(T.breadthFirst(g.root).order), 'ABCDEFGHIJ');
  assert.equal(T.parenthetic(g.root), 'A (B (E, F (J)), C, D (G, H, I))');
  assert.deepEqual(
    T.outline(g.root).map((l) => `${l.label}${l.node.key}`),
    ['A', '1B', '1.1E', '1.2F', '1.2.1J', '2C', '3D', '3.1G', '3.2H', '3.3I'],
  );
});

test('random general trees: every order lists each node once, in the order its rule demands', () => {
  const rand = rng(11);
  for (let r = 0; r < 60; r++) {
    const g = randomGeneral(rand, 1 + Math.floor(rand() * 30));
    const all = g.nodes();
    const pre = T.preorder(g.root);
    const post = T.postorder(g.root);
    const bfs = T.breadthFirst(g.root).order;
    for (const order of [pre, post, bfs]) assert.deepEqual(new Set(order), new Set(all));
    for (const n of all) {
      if (!n.parent) continue;
      assert.ok(pre.indexOf(n.parent) < pre.indexOf(n), 'preorder: parent before child');
      assert.ok(post.indexOf(n.parent) > post.indexOf(n), 'postorder: child before parent');
    }
    const depths = bfs.map((n) => g.depth(n));
    depths.slice(1).forEach((d, i) => assert.ok(d >= depths[i], 'breadth-first: depth never decreases'));
    assert.equal(g.height(), Math.max(...all.map((n) => g.depth(n))), 'height = deepest depth');
    const sizes = T.subtreeSizes(g.root);
    for (const n of all) assert.equal(sizes.get(n), T.preorder(n).length, 'Euler-tour subtree size');
    const totals = T.subtreeTotals(g.root, (n) => n.key);
    for (const n of all) assert.equal(totals.get(n), T.preorder(n).reduce((s, m) => s + m.key, 0));
  }
});

test('Euler tour: its pre, in and post visits are preorder, inorder and postorder', () => {
  const rand = rng(5);
  for (let r = 0; r < 40; r++) {
    const t = randomBinary(rand, 1 + Math.floor(rand() * 25));
    const tour = T.eulerTour(t.root);
    const pick = (w) => tour.filter((e) => e.when === w).map((e) => e.node);
    assert.deepEqual(pick('pre'), T.preorder(t.root));
    assert.deepEqual(pick('in'), T.inorder(t.root));
    assert.deepEqual(pick('post'), T.postorder(t.root));
    assert.deepEqual(keys(T.inorder(t.root)), keys(t.inorder()), 'inorder matches the tree class');
  }
  const g = GeneralTree.parse(SAMPLE);
  assert.ok(!T.eulerTour(g.root).some((e) => e.when === 'in'), 'general trees have no in visit');
});

test('level numbering: children at 2f + 1 and 2f + 2, the array holds each node at its number', () => {
  const t = BinaryTree.from([50, 30, 70, 20, 40, 80, 35]);
  assert.deepEqual(T.levelArray(t.root).map((n) => n?.key ?? null), [50, 30, 70, 20, 40, null, 80, null, null, 35]);
  const rand = rng(3);
  for (let r = 0; r < 40; r++) {
    const b = randomBinary(rand, 1 + Math.floor(rand() * 20));
    const f = T.levelNumbers(b.root);
    for (const [n, i] of f) {
      if (n.left) assert.equal(f.get(n.left), 2 * i + 1);
      if (n.right) assert.equal(f.get(n.right), 2 * i + 2);
      if (n.parent) assert.equal(f.get(n.parent), Math.floor((i - 1) / 2));
    }
    const A = T.levelArray(b.root);
    assert.equal(A.filter(Boolean).length, f.size);
  }
});

test('a chain of n right children needs an array of 2^n - 1 cells', () => {
  for (let n = 1; n <= 8; n++) {
    const t = BinaryTree.from(Array.from({ length: n }, (_, i) => i));
    assert.equal(T.levelArray(t.root).length, 2 ** n - 1);
  }
});

test('expression tree: postorder evaluates it, the Euler tour parenthesizes it', () => {
  const e = T.binaryTree(['\u00d7', ['+', '3', '1'], ['\u2212', '9', ['/', '8', '4']]]);
  assert.equal(T.evaluate(e.root).get(e.root), 28);
  assert.equal(T.parenthesize(e.root), '((3+1)\u00d7(9\u2212(8/4)))');
  assert.equal(keys(T.postorder(e.root)), '31+984/\u2212\u00d7');
});

test('frames keep node ids stable and end with the full order', () => {
  const g = GeneralTree.parse(SAMPLE);
  const b = BinaryTree.from([50, 30, 70, 20, 40, 80, 35]);
  const e = T.binaryTree(['\u00d7', ['+', '3', '1'], ['\u2212', '9', ['/', '8', '4']]]);
  const idsOf = (snap, out = []) => {
    if (!snap) return out;
    out.push(snap.id);
    (snap.children ?? [snap.left, snap.right]).forEach((c) => idsOf(c, out));
    return out;
  };
  const sets = [
    ...['preorder', 'postorder', 'breadth-first'].map((k) => T.orderFrames(g, k)),
    T.orderFrames(b, 'inorder'),
    T.levelFrames(b),
    T.totalFrames(g, () => 1),
    T.evalFrames(e),
    T.eulerFrames(e),
  ];
  for (const frames of sets) {
    const first = idsOf(frames[0].tree).join();
    for (const f of frames) assert.equal(idsOf(f.tree).join(), first);
  }
  const last = T.orderFrames(g, 'postorder').at(-1);
  const byVisit = Object.entries(last.tags).sort((a, b) => a[1][0] - b[1][0]).map(([id]) => g.nodes().find((n) => n.id === id).key);
  assert.equal(byVisit.join(''), 'EJFBCGHIDA');
  assert.match(T.eulerFrames(e).at(-1).caption, /\(\(3\+1\)\u00d7\(9\u2212\(8\/4\)\)\)/);
});

test('general-tree layout: leaves get their own columns, a parent sits over its children', () => {
  const g = GeneralTree.parse(SAMPLE);
  const L = layout(g.snapshot());
  const at = (k) => L.items.get(g.find(k).id);
  const leaves = g.nodes().filter((n) => g.isLeaf(n)).map((n) => at(n.key).x);
  assert.equal(new Set(leaves).size, leaves.length);
  assert.equal(at('D').x, (at('G').x + at('I').x) / 2);
  assert.equal(at('F').x, at('J').x);
  assert.equal(at('A').h, 3);
  assert.equal(L.edges.length, g.size - 1);
});
