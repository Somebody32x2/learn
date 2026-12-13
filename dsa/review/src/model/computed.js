/**
 * Review questions whose answers are computed (no DOM): every answer and every distractor comes from DSA's models
 * (heaps, trees, maps, graphs, dijkstra, partitions, huffman, master) or from review's own sorts.js, run on the
 * inputs given here. Nothing is typed in by hand but the inputs. tests/review.test.js checks each answer against an
 * independent computation and checks that no distractor is also right.
 *
 * cumulative(): the computed part of the 100 cumulative questions; sinceExam2(): of the 40 post-Exam-2 questions.
 * masterQ, dijkstraDist, mstWeight, graphFigure, graphPrompt are also used by generators.js on random inputs.
 */
import { mcq, options, list, order } from './make.js';
import { bubblePasses, selectionPasses, insertionPasses, radixPass, probes, runLinear } from './sorts.js';
import * as H from '../../../heaps/src/model/heap.js';
import { heapify, insertAll } from '../../../heaps/src/model/bottomup.js';
import { AVLTree } from '../../../trees/src/trees/avl.js';
import { BinaryTree } from '../../../trees/src/core/tree.js';
import { preorder, postorder, inorder, breadthFirst } from '../../../trees/src/core/traverse.js';
import * as M from '../../../master/src/model/master.js';
import * as T from '../../../maps/src/model/hashtable.js';
import { polyHash, sumHash, mod, collisions, nextPrime } from '../../../maps/src/model/hashing.js';
import * as G from '../../../graphs/src/model/graph.js';
import * as D from '../../../dijkstra/src/model/dijkstra.js';
import { run as ufRun, rootOf, maxHeight } from '../../../partitions/src/model/union-find.js';
import { huffman, frequencies, fixedBits } from '../../../huffman/src/model/huffman.js';

const keysOf = (nodes) => nodes.map((n) => n.key);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const code = (lines) => `<pre class="code">${lines.join('\n')}</pre>`;

/* ---------- graphs used here (positions are layout only) ---------- */

/** Undirected, eight edges: BFS and DFS from A visit it in different orders, neither alphabetical. */
export const G1 = {
  directed: false,
  vertices: [
    { id: 'A', x: 0, y: 90 },
    { id: 'D', x: 140, y: 0 },
    { id: 'F', x: 140, y: 180 },
    { id: 'B', x: 280, y: 90 },
    { id: 'C', x: 420, y: 180 },
    { id: 'E', x: 420, y: 0 },
    { id: 'G', x: 560, y: 90 },
  ],
  edges: [
    ['A', 'D'],
    ['A', 'F'],
    ['B', 'D'],
    ['B', 'F'],
    ['C', 'F'],
    ['B', 'E'],
    ['C', 'G'],
    ['E', 'G'],
  ],
};

/** Directed, nonnegative weights: three labels improve after they are first set. */
export const G2 = {
  directed: true,
  vertices: [
    { id: 'A', x: 0, y: 110 },
    { id: 'B', x: 170, y: 0 },
    { id: 'C', x: 170, y: 220 },
    { id: 'D', x: 340, y: 0 },
    { id: 'E', x: 340, y: 220 },
    { id: 'F', x: 510, y: 110 },
  ],
  edges: [
    ['A', 'B', 7],
    ['A', 'C', 3],
    ['C', 'B', 2],
    ['B', 'D', 1],
    ['C', 'E', 9],
    ['B', 'E', 6],
    ['D', 'E', 2],
    ['D', 'F', 8],
    ['E', 'F', 1],
  ],
};

/** Undirected, distinct weights, a few cycles for Kruskal to reject. */
export const G3 = {
  directed: false,
  vertices: [
    { id: 'A', x: 0, y: 90 },
    { id: 'B', x: 160, y: 0 },
    { id: 'C', x: 160, y: 180 },
    { id: 'D', x: 320, y: 90 },
    { id: 'E', x: 480, y: 180 },
    { id: 'F', x: 480, y: 0 },
  ],
  edges: [
    ['A', 'B', 4],
    ['A', 'C', 2],
    ['B', 'C', 5],
    ['B', 'D', 10],
    ['C', 'D', 3],
    ['C', 'E', 8],
    ['D', 'E', 7],
    ['D', 'F', 6],
    ['E', 'F', 1],
    ['B', 'F', 9],
  ],
};

/** A directed graph with one cycle among its tasks. */
export const CYCLIC = {
  directed: true,
  vertices: [
    { id: 'A', x: 0, y: 0 },
    { id: 'B', x: 0, y: 150 },
    { id: 'C', x: 170, y: 75 },
    { id: 'D', x: 340, y: 0 },
    { id: 'E', x: 340, y: 150 },
    { id: 'F', x: 510, y: 75 },
  ],
  edges: [
    ['A', 'C'],
    ['B', 'C'],
    ['C', 'D'],
    ['D', 'E'],
    ['E', 'C'],
    ['E', 'F'],
  ],
};

const edgeText = (g, [a, c, w]) => `${a}${g.directed ? '\u2192' : '\u2013'}${c}${w != null ? ` (${w})` : ''}`;
const edgeList = (g) => g.edges.map((e) => edgeText(g, e)).join(', ');

/** A static figure of a graph (frame from the graphs model) with its edge list in the prompt for reading. */
export const graphFigure = (g, height = 240) => ({ height, frame: () => G.graphFrame(g) });
export const graphPrompt = (g, text) => `${text}<div class="rv-edges">Edges: ${edgeList(g)}</div>`;

/* ---------- LG 1 ---------- */

function stackQueue() {
  const ops = [['push', 4], ['push', 7], ['pop'], ['push', 1], ['push', 9], ['pop'], ['push', 3], ['pop'], ['pop']];
  const s = runLinear('stack', ops);
  const qr = runLinear('queue', ops);
  const ans = s.removed.at(-1);
  const callText = ops.map(([op, x]) => (op === 'push' ? `s.push(${x});` : 's.pop();')).join(' ');
  const pops = s.removed.slice(0, -1);
  return mcq('c.lg1.stack', 'lg1', `A stack runs <code>${callText}</code> What does the <b>last</b> <code>pop()</code> return?`, options(
    [String(ans), `LIFO: the pops return ${order(s.removed)} in turn. Before the last pop the stack holds ${list([...s.left, ans])} (bottom to top), so it returns ${ans}.`, ans],
    [
      [String(qr.removed.at(-1)), `That is what a <b>queue</b> (FIFO) would return for the same calls: its removals are ${order(qr.removed)}.`, qr.removed.at(-1)],
      [String(s.left[0]), `${s.left[0]} is at the bottom of the stack and is still there afterwards: it was pushed first, so it comes out last.`, s.left[0]],
      ...pops.map((x) => [String(x), `${x} was already returned by an earlier pop (the pops return ${order(s.removed)}).`, x]),
    ],
  ), { value: ans });
}

/* ---------- LG 3 ---------- */

function binarySearchProbes() {
  const n = 5000;
  const a = Array.from({ length: n }, (_, i) => 2 * i);
  let worst = 0;
  for (let t = -1; t <= 2 * n; t++) worst = Math.max(worst, probes(a, t));
  const lg = Math.floor(Math.log2(n));
  return mcq('c.lg3.binsearch', 'lg3', `Binary search looks for a key in a sorted array of <b>${n}</b> distinct keys. At most how many array elements does it inspect (one per iteration), whether or not the key is there?`, options(
    [String(worst), `Each probe halves the range, and a range of n keys needs \u230alog\u2082 n\u230b + 1 probes to shrink to nothing: \u230alog\u2082 ${n}\u230b + 1 = ${lg} + 1 = ${worst}.`, worst],
    [
      [String(lg), `\u230alog\u2082 ${n}\u230b = ${lg} counts the halvings, but the last range of one key still needs its own probe: ${worst}.`, lg],
      [String(n / 2), `n/2 is linear search's average for a key that is present, not binary search.`, n / 2],
      [String(n), `n is linear search's worst case. Binary search discards half the range per probe.`, n],
    ],
  ), { value: worst });
}

function bubbleQ() {
  const a = [6, 2, 9, 4, 1, 7];
  const two = bubblePasses(a, 2);
  const one = bubblePasses(a, 1);
  const sel = selectionPasses(a, 2);
  const sorted = [...a].sort((x, y) => x - y);
  return mcq('c.lg3.bubble', 'lg3', `Bubble sort (each pass swaps adjacent out-of-order pairs from left to right) runs on ${list(a)}. What is the array after <b>two</b> passes?`, options(
    [list(two), `Pass 1 carries 9 to the end; pass 2 carries the next largest, 7, to the second-last slot. The front is only partly sorted.`, two],
    [
      [list(one), 'That is the array after one pass: only 9 has reached its final place.', one],
      [list(sel), 'That is selection sort after two passes: it moves the two smallest keys to the front instead.', sel],
      [list(sorted), 'Two passes only guarantee the two largest keys are in place; the rest is not sorted yet.', sorted],
    ],
  ), { value: two });
}

function selectionQ() {
  const a = [29, 10, 14, 37, 13, 5];
  const two = selectionPasses(a, 2);
  const bub = bubblePasses(a, 2);
  const ins = insertionPasses(a, 2);
  const shifted = [5, 10, ...a.filter((x) => x !== 5 && x !== 10)];
  return mcq('c.lg3.selection', 'lg3', `Selection sort (pass i swaps the smallest key of a[i..n\u22121] into index i) runs on ${list(a)}. What is the array after <b>two</b> passes?`, options(
    [list(two), 'Pass 1 swaps the minimum 5 into index 0, sending 29 to index 5; pass 2 finds the next smallest, 10, already at index 1.', two],
    [
      [list(shifted), 'Selection sort swaps, it does not shift: 29 jumps to where 5 was instead of everything sliding right.', shifted],
      [list(bub), 'That is bubble sort after two passes: the largest keys move to the back instead.', bub],
      [list(ins), 'That is insertion sort after two passes: it sorts the first three keys among themselves and leaves the rest untouched.', ins],
    ],
  ), { value: two });
}

function radixQ() {
  const a = [170, 45, 75, 90, 802, 24, 2, 66];
  const ones = radixPass(a, 0);
  const tens = radixPass(a, 1);
  const unstable = [...ones].sort((x, y) => (x % 10) - (y % 10) || y - x);
  const sorted = [...a].sort((x, y) => x - y);
  return mcq('c.lg3.radix', 'lg3', `LSD radix sort (stable bucket passes, ones digit first) runs on ${list(a)}. What is the array after the <b>first</b> pass?`, options(
    [list(ones), 'Bucket by the ones digit, keeping the input order inside each bucket: 0s (170, 90), then 2s (802, 2), then 4, 5s (45, 75), 6.', ones],
    [
      [list(tens), 'That buckets by the tens digit first. LSD radix sort starts with the least significant digit.', tens],
      [list(unstable), 'The buckets are right but the order inside them is not the input order: radix sort is correct only because every pass is stable.', unstable],
      [list(sorted), 'One pass orders the keys by their last digit only; it takes one pass per digit (three here) to sort.', sorted],
    ],
  ), { value: ones });
}

/* ---------- LG 4 ---------- */

/** T(n) = aT(n/b) + f(n), the correct Theta from master.analyze and its mistakes, each explained. */
export function masterQ(id, a, b, f) {
  const pr = { form: 'divide', a, b, f };
  const res = M.analyze(pr);
  const e = M.logInfo(a, b);
  const W = res.watershed;
  const fh = M.fCoreHtml(f);
  const rec = M.recurrenceHtml(pr);
  const cmpText = res.cmp < 0 ? `smaller than ${W} by a polynomial factor` : res.cmp > 0 ? `larger than ${W} by a polynomial factor` : f.k === 0 ? `of the same order as ${W}` : `${W} times log${f.k > 1 ? `<sup>${f.k}</sup>` : ''} n`;
  const right = {
    1: `Case 1: n<sup>log<sub>b</sub> a</sup> = ${W}, and f(n) = ${fh} is ${cmpText}, so the leaves dominate: \u0398(${W}).`,
    2: `Case 2: n<sup>log<sub>b</sub> a</sup> = ${W}, and f(n) = ${fh} is ${f.k === 0 ? `\u0398(${W})` : `\u0398(${W} log${f.k > 1 ? `<sup>${f.k}</sup>` : ''} n) (k = ${f.k})`}, so every level costs about the same and there are log n levels: one more log factor.`,
    3: `Case 3: n<sup>log<sub>b</sub> a</sup> = ${W}, and f(n) = ${fh} is ${cmpText}; regularity holds (a f(n/b) = ${a}/${b}<sup>${M.qstr(f.p)}</sup> \u00b7 f(n) with ${a}/${b ** M.qval(f.p)} &lt; 1), so the root dominates: \u0398(${fh}).`,
  }[res.case];
  const wrongs = [];
  const add = (ans, why) => ans.key !== res.answer.key && wrongs.push([ans.html, why, ans.key]);
  add(M.answerOf({ p: e, k: 0 }), `\u0398(${W}) is the case 1 answer; case 1 needs f(n) polynomially smaller than ${W}, but f(n) = ${fh} is ${cmpText}.`);
  add(M.answerOf({ p: e, k: 1 }), `\u0398(${W} log n) is case 2 with k = 0; it needs f(n) = \u0398(${W}) exactly, but f(n) = ${fh} is ${cmpText}.`);
  add(M.answerOf({ p: f.p, k: f.k }), `\u0398(f(n)) = \u0398(${fh}) is the case 3 answer; it needs f(n) polynomially larger than ${W}, but f(n) is ${cmpText}.`);
  if (f.k > 0) add(M.answerOf({ p: e, k: f.k }), `Case 2 adds one log factor: \u0398(${W} log<sup>${f.k + 1}</sup> n), not log<sup>${f.k}</sup> n.`);
  add(M.answerOf({ p: f.p, k: f.k + 1 }), `\u0398(f(n) log n) adds a log to f(n); that is only right in case 2, where f(n) itself is \u0398(${W} log<sup>k</sup> n).`);
  if (a > 1) add(M.answerOf({ p: M.logInfo(b, a), k: 0 }), `This uses log<sub>a</sub> b instead of log<sub>b</sub> a: the watershed is n<sup>log<sub>${b}</sub> ${a}</sup> = ${W}.`);
  wrongs.push([M.NONE.html, `It applies: a = ${a} ≥ 1, b = ${b} > 1, and f(n) = ${fh} falls in case ${res.case}${f.k > 0 ? ' (case 2 allows any log<sup>k</sup> n factor with k ≥ 0)' : ''}.`, M.NONE.key]);
  return mcq(id, 'lg4', `Solve with the master theorem: <b>${rec}</b>`, options([res.answer.html, right, res.answer.key], wrongs), { value: res.answer.key, pr });
}

function levelQ() {
  // T(n) = 3T(n/2) + n: depth i has 3^i nodes of size n/2^i, so it costs (3/2)^i n.
  const a = 3;
  const b = 2;
  const depth = 2;
  const nodes = a ** depth;
  const size = b ** depth;
  const q = M.Q(nodes, size);
  const per = M.Q(1, size);
  const prev = M.Q(a, b);
  const nn = (x) => (x.n === 1 && x.d === 1 ? 'n' : x.d === 1 ? `${x.n}n` : `(${M.qstr(x)})n`);
  return mcq('c.lg4.level', 'lg4', `In the recursion tree of <b>T(n) = ${a}T(n/${b}) + n</b> (the root is depth 0 and costs n), what is the total non-recursive work at <b>depth ${depth}</b>?`, options(
    [nn(q), `Depth ${depth} has ${a}<sup>${depth}</sup> = ${nodes} nodes, each on a problem of size n/${size} costing n/${size}: ${nodes} \u00b7 n/${size} = ${nn(q)}.`, M.qstr(q)],
    [
      [nn(per), `n/${size} is the cost of <b>one</b> node at depth ${depth}; there are ${nodes} of them.`, M.qstr(per)],
      [nn(prev), `${nn(prev)} is depth 1 (${a} nodes of size n/${b}).`, M.qstr(prev)],
      [`${nodes}n`, `Each of the ${nodes} nodes works on n/${size}, not on n.`, String(nodes)],
    ],
  ), { value: M.qstr(q) });
}

/* ---------- LG 5 ---------- */

function avlPreorder() {
  const keys = [10, 20, 30, 40, 50, 25];
  const avl = AVLTree.from(keys);
  const bst = BinaryTree.from(keys);
  const pre = keysOf(preorder(avl.root));
  return mcq('c.lg5.avl-preorder', 'lg5', `Insert ${order(keys)} in that order into an empty <b>AVL tree</b>. What is the <b>preorder</b> traversal of the result?`, options(
    [order(pre), `Inserting 30 rotates at 10 (root 20); 50 rotates at 30; 25 unbalances the root 20 (right-left case), so a double rotation makes 30 the root. Preorder lists each node before its subtrees.`, pre],
    [
      [order(keysOf(preorder(bst.root))), 'That is the plain BST without any rebalancing: sorted inserts make it a right-leaning chain.', keysOf(preorder(bst.root))],
      [order(keysOf(inorder(avl.root))), 'That is the inorder traversal: any BST lists its keys sorted in inorder.', keysOf(inorder(avl.root))],
      [order(keysOf(postorder(avl.root))), 'That is the postorder traversal of the right tree (children before the node).', keysOf(postorder(avl.root))],
    ],
  ), { value: pre });
}

function avlRoot() {
  const keys = [1, 2, 3, 4, 5, 6, 7];
  const avl = AVLTree.from(keys);
  const root = avl.root.key;
  const three = AVLTree.from(keys.slice(0, 3)).root.key;
  return mcq('c.lg5.avl-root', 'lg5', `Insert ${order(keys)} in that order into an empty AVL tree. Which key is at the root at the end?`, options(
    [String(root), `Every rotation keeps the tree within one level of perfectly balanced; seven sorted keys end as the perfect tree of height 3 with the median, ${root}, on top.`, root],
    [
      ['1', '1 is the root of a plain BST built from sorted keys (a chain). The AVL tree rotates the first time a node becomes unbalanced (at the third insert).', 1],
      [String(three), `${three} is the root after the first rotation (after inserting 3), but inserting 5 rotates the right subtree and inserting 6 rotates at the root.`, three],
      ['7', 'The last key inserted does not end at the root; AVL insertion is BST insertion plus rotations near the new leaf.', 7],
    ],
  ), { value: root });
}

function bstPostorder() {
  const keys = [50, 30, 70, 20, 40, 60, 80, 35];
  const t = BinaryTree.from(keys);
  const post = keysOf(postorder(t.root));
  const pre = keysOf(preorder(t.root));
  const lvl = keysOf(breadthFirst(t.root).order);
  const rev = [...pre].reverse();
  return mcq('c.lg5.bst-post', 'lg5', `Insert ${order(keys)} in that order into an empty (unbalanced) binary search tree. What is its <b>postorder</b> traversal?`, options(
    [order(post), 'Postorder visits the left subtree, then the right, then the node, so the root 50 comes last and 35 (the leftmost leaf of 40) early.', post],
    [
      [order(pre), 'That is preorder: each node before its subtrees (the root first).', pre],
      [order(lvl), 'That is level order (breadth-first): one depth at a time.', lvl],
      [order(rev), 'Postorder is not preorder reversed: reversed preorder visits the right subtree before the left.', rev],
    ],
  ), { value: post });
}

function bstRemove() {
  const keys = [50, 30, 70, 20, 40, 60, 80, 35, 45];
  const t = BinaryTree.from(keys);
  t.remove(50);
  const root = t.root.key;
  return mcq('c.lg5.bst-remove', 'lg5', `A BST is built by inserting ${order(keys)}. Then 50 (the root, two children) is removed the textbook's way: it is replaced by its <b>inorder predecessor</b>. Which key is the new root?`, options(
    [String(root), `The predecessor is the largest key in the left subtree: go left to 30, then right as far as possible: 40, then 45. 45 has no right child, so it moves up to the root.`, root],
    [
      ['60', '60 is the inorder <b>successor</b> (smallest key in the right subtree). That also keeps BST order, but the rule here is the predecessor.', 60],
      ['30', '30 is the left child, not the predecessor; promoting it would need its right subtree (35, 40, 45) moved, which is not what removal does.', 30],
      ['40', '40 is not the largest key on the left: its right child 45 is larger. Keep going right until there is no right child.', 40],
    ],
  ), { value: root });
}

function avlRestructure() {
  const keys = [44, 17, 78, 32, 50, 88, 48, 62];
  const t = AVLTree.from(keys);
  t.insert(54);
  const [r] = t.restructures;
  return mcq('c.lg5.restructure', 'lg5', `An AVL tree is built by inserting ${order(keys)}. Then <b>54</b> is inserted. In the restructure that follows (z = first unbalanced node, y its taller child, x y's taller child), which key ends up as <b>b</b>, the new root of the restructured subtree?`, options(
    [String(r.b), `Walking up from 54, ${r.z} is the first unbalanced node (z); y = ${r.y}, x = ${r.x}: the ${r.kase} case, a double rotation. Sorting x, y, z gives a, b, c, and b = ${r.b} (the middle key) goes on top.`, r.b],
    [
      [String(r.y), `${r.y} is y. Only a single rotation puts y on top; here y and x bend in different directions (${r.kase}), so x moves up twice.`, r.y],
      [String(r.z), `${r.z} is z, the unbalanced node; a restructure always moves z down.`, r.z],
      ['54', 'The new key 54 stays a leaf; the restructure happens above it, at z, y and x.', 54],
    ],
  ), { value: r.b, z: r.z });
}

/* ---------- LG 6 ---------- */

function heapInsert() {
  const start = [2, 5, 4, 9, 7, 8, 6];
  const k = 3;
  const r = H.insert(H.fromKeys(start), k);
  const ans = H.keysOf(r.heap);
  const appended = [...start, k];
  const one = [...appended];
  const i = appended.length - 1;
  [one[i], one[H.parent(i)]] = [one[H.parent(i)], one[i]];
  const sorted = [...appended].sort((x, y) => x - y);
  return mcq('c.lg6.insert', 'lg6', `The array ${list(start)} is a min-heap (root at index 0). After <b>insert(${k})</b>, what is the array?`, options(
    [list(ans), `${k} goes to index ${i} (the new last position), then up-heap: it swaps with its parent 9 (index 3), then with 5 (index 1), and stops below 2. ${plural(r.swaps, 'swap')}.`, ans],
    [
      [list(appended), 'That only appends 3; up-heap bubbling must restore heap order (3 is smaller than its parent 9).', appended],
      [list(one), 'Up-heap does not stop after one swap: 3 is still smaller than its new parent 5.', one],
      [list(sorted), 'A sorted array is a valid heap, but insert does not sort; it moves only the new key, along one path.', sorted],
    ],
  ), { value: ans, start, key: k });
}

function heapRemove() {
  const start = [4, 9, 6, 15, 11, 8, 20, 17];
  const r = H.removeMin(H.fromKeys(start));
  const ans = H.keysOf(r.heap);
  const shifted = start.slice(1);
  const noDown = [start.at(-1), ...start.slice(1, -1)];
  // down-heap swapping with the LARGER child: the classic slip
  const wrong = [...noDown];
  for (let j = 0; ;) {
    const kids = [H.left(j), H.right(j)].filter((c) => c < wrong.length);
    if (!kids.length) break;
    const c = kids.reduce((m, x) => (wrong[x] > wrong[m] ? x : m));
    if (wrong[c] < wrong[j]) {
      [wrong[c], wrong[j]] = [wrong[j], wrong[c]];
      j = c;
    } else break;
  }
  return mcq('c.lg6.remove', 'lg6', `The array ${list(start)} is a min-heap. After one <b>removeMin()</b>, what is the array?`, options(
    [list(ans), `removeMin returns 4, moves the last entry 17 to the root, then down-heap: 17 swaps with its smaller child 6, then with 8. ${plural(r.swaps, 'swap')}.`, ans],
    [
      [list(shifted), 'Shifting everything left by one breaks the tree shape (every parent-child pair changes) and costs O(n). removeMin moves the last entry to the root.', shifted],
      [list(noDown), '17 at the root is larger than its children: down-heap bubbling must push it down.', noDown],
      [list(wrong), 'Down-heap swaps with the <b>smaller</b> child; swapping with the larger one leaves a parent larger than its other child.', wrong],
    ],
  ), { value: ans, start });
}

function heapBuild() {
  const keys = [8, 5, 3, 9, 6, 2, 7, 1];
  const r = heapify(keys);
  const ans = H.keysOf(r.heap);
  const ins = H.keysOf(insertAll(keys).heap);
  const sorted = [...keys].sort((x, y) => x - y);
  const rootOnly = H.fromKeys(keys);
  H.downheap(rootOnly, 0);
  const r0 = H.keysOf(rootOnly);
  return mcq('c.lg6.heapify', 'lg6', `Bottom-up heap construction (down-heap at every internal index, from the last one back to 0) runs on ${list(keys)}. What array results?`, options(
    [list(ans), `The internal indices are 3, 2, 1, 0 (n = ${keys.length}). Down-heap at 3 swaps 9 and 1, at 2 swaps 3 and 2, at 1 moves 5 below 1, at 0 sinks 8 to the bottom. ${plural(r.swaps, 'swap')} in all.`, ans],
    [
      [list(ins), 'That is inserting the keys one at a time with up-heap (O(n log n)). Both are heaps, but bottom-up construction makes a different one.', ins],
      [list(r0), 'Down-heap at the root alone assumes both subtrees are heaps already; here they are not, so the result is not a heap.', r0],
      [list(sorted), 'Sorted order is a heap, but bottom-up construction never sorts: it does O(n) work in all.', sorted],
    ],
  ), { value: ans, keys });
}

function heapHeight() {
  const n = 100;
  const h = H.height(n);
  return mcq('c.lg6.height', 'lg6', `A heap holds <b>${n}</b> entries. What is its height (edges on the longest root-to-leaf path)?`, options(
    [String(h), `A complete binary tree of height h has between 2<sup>h</sup> and 2<sup>h+1</sup> \u2212 1 nodes; 2<sup>${h}</sup> = ${2 ** h} \u2264 ${n} &lt; ${2 ** (h + 1)}, so h = \u230alog\u2082 ${n}\u230b = ${h}.`, h],
    [
      [String(h + 1), `${h + 1} = \u2308log\u2082 ${n}\u2309 would need more than ${2 ** (h + 1) - 1} nodes. (It is the number of levels, ${h + 1}, which counts nodes rather than edges.)`, h + 1],
      [String(Math.round(n / 2)), `${Math.round(n / 2)} is about how many leaves there are; height counts levels.`, Math.round(n / 2)],
      [String(Math.floor(Math.sqrt(n))), 'Heights of complete trees grow like log n, not \u221an.', Math.floor(Math.sqrt(n))],
    ],
  ), { value: h });
}

function heapIndex() {
  const i = 6;
  const p = H.parent(i);
  const [l, r] = [H.left(i), H.right(i)];
  return mcq('c.lg6.index', 'lg6', `A heap of 20 keys is stored in an array with the root at index <b>0</b>. Which indices hold the parent and the two children of the entry at index ${i}?`, options(
    [`parent ${p}, children ${l} and ${r}`, `0-based: parent \u230a(i \u2212 1)/2\u230b = ${p}, children 2i + 1 = ${l} and 2i + 2 = ${r}.`, [p, l, r]],
    [
      [`parent ${Math.floor(i / 2)}, children ${2 * i} and ${2 * i + 1}`, 'Those are the 1-based formulas (root at index 1): parent \u230ai/2\u230b, children 2i and 2i + 1.', [Math.floor(i / 2), 2 * i, 2 * i + 1]],
      [`parent ${p}, children ${2 * i} and ${2 * i + 1}`, 'The parent is right, but the children use the 1-based formulas; with the root at 0 they are 2i + 1 and 2i + 2.', [p, 2 * i, 2 * i + 1]],
      [`parent ${Math.floor(i / 2)}, children ${l} and ${r}`, 'The children are right, but \u230ai/2\u230b is the 1-based parent; at 0-based index 6 the parent is \u230a(6 \u2212 1)/2\u230b = 2.', [Math.floor(i / 2), l, r]],
    ],
  ), { value: [p, l, r] });
}

/* ---------- LG 7 ---------- */

const slotOf = (t, k) => t.slots.findIndex((e) => e && !e.defunct && e.key === k);

function linearProbe() {
  const keys = [14, 25, 3, 36, 47, 8];
  const opts = { scheme: 'linear', N: 11 };
  const t = T.fromKeys(opts, keys);
  const k = 47;
  const at = slotOf(t, k);
  const qt = T.fromKeys({ ...opts, scheme: 'quadratic' }, keys);
  const quad = slotOf(qt, k);
  const qseq = T.probeSequence(qt, k).slice(0, T.probeSequence(qt, k).indexOf(quad) + 1);
  return mcq('c.lg7.linear', 'lg7', `A hash table with N = 11 slots uses h(k) = k mod 11 and <b>linear probing</b>. Insert ${order(keys)} in that order (no rehashing). At which index does <b>${k}</b> end up?`, options(
    [String(at), `${keys.slice(0, 5).join(', ')} all hash to 3. Each takes the next free slot after 3, so 47 probes 3, 4, 5, 6 and lands at ${at}.`, at],
    [
      [String(T.h(t, k)), `3 is 47's home slot h(47) = 47 mod 11 = 3, but 14 already sits there.`, 3],
      [String(quad), `${quad} is where quadratic probing would put it (probes ${qseq.join(', ')}: offsets 0, 1, 4, 9, 16 from 3).`, quad],
      ['4', 'Linear probing keeps going until it finds an empty slot; 4 is taken by 25.', 4],
    ],
  ), { value: at });
}

function chainLongest() {
  const keys = [12, 44, 13, 88, 23, 94, 11, 39, 20, 16, 5];
  const N = 11;
  const t = T.fromKeys({ scheme: 'chain', N }, keys);
  const lens = t.buckets.map((b) => b.length);
  const max = Math.max(...lens);
  const at = lens.indexOf(max);
  const inBucket = t.buckets[at].map((e) => e.key);
  const lambda = keys.length / N;
  return mcq('c.lg7.chain', 'lg7', `Separate chaining, N = ${N} buckets, h(k) = k mod ${N}. Insert ${order(keys)}. How long is the <b>longest</b> chain?`, options(
    [String(max), `Bucket ${at} gets ${order(inBucket)} (all \u2261 ${at} mod ${N}). The load factor is n/N = ${keys.length}/${N} = ${lambda}, but chains are uneven.`, max],
    [
      [String(Math.round(lambda)), `${Math.round(lambda)} is the load factor n/N: the <b>average</b> chain length, not the longest.`, Math.round(lambda)],
      [String(max - 1), `Recount bucket ${at}: ${order(inBucket)} all hash there.`, max - 1],
      [String(keys.length), 'All the keys would share one chain only if they all had the same remainder mod 11.', keys.length],
    ],
  ), { value: max });
}

function polyIndex() {
  const s = 'cab';
  const a = 33;
  const N = 13;
  const hc = polyHash(s, a);
  const idx = mod(hc, N);
  const sum = sumHash(s);
  const rev = polyHash([...s].reverse().join(''), a);
  const codes = [...s].map((c) => c.charCodeAt(0));
  return mcq('c.lg7.poly', 'lg7', `The polynomial hash code with a = ${a} (Horner's rule: h = h\u00b7${a} + next code) is compressed by division into N = ${N} buckets. The codes are c = 99, a = 97, b = 98. Which bucket does <b>"${s}"</b> go to?`, options(
    [String(idx), `h = ((99)\u00b7${a} + 97)\u00b7${a} + 98 = ${hc}; ${hc} mod ${N} = ${idx}.`, idx],
    [
      [String(mod(sum, N)), `That is the sum of the codes (${codes.join(' + ')} = ${sum}) mod ${N}: the summing hash code, under which every anagram of "cab" collides.`, mod(sum, N)],
      [String(mod(rev, N)), `That hashes the characters in reverse order ("bac" = ${rev}); Horner's rule starts with the first character, which gets the highest power of a.`, mod(rev, N)],
      [String(mod(hc, N + 1)), `That compresses with mod ${N + 1}; the table has N = ${N} buckets.`, mod(hc, N + 1)],
    ],
  ), { value: idx });
}

function bucketsUsed() {
  const N = 16;
  const keys = Array.from({ length: 12 }, (_, i) => 4 * (i + 3));
  const used = collisions(keys, (k) => mod(k, N)).buckets.size;
  const p = nextPrime(N);
  const usedP = collisions(keys, (k) => mod(k, p)).buckets.size;
  return mcq('c.lg7.prime', 'lg7', `The keys ${order(keys)} (all multiples of 4) go into N = ${N} buckets with h(k) = k mod ${N}. How many different buckets do they use?`, options(
    [String(used), `k mod 16 of a multiple of 4 is always 0, 4, 8 or 12: the common factor 4 of the keys and N leaves only ${N}/4 = ${used} buckets. With a prime N such as ${p}, the same keys use ${usedP} buckets.`, used],
    [
      [String(usedP), `${usedP} is what a prime capacity N = ${p} gives; 16 shares the factor 4 with every key.`, usedP],
      [String(keys.length), 'Distinct keys can still share a bucket; here they share a lot, because N is not prime.', keys.length],
      [String(N), 'The keys reach a bucket only through k mod 16, and multiples of 4 leave only 4 remainders.', N],
      [String(N / 2), `${N / 2} = 16/2 would be right for multiples of 2; multiples of 4 hit every 4th bucket only.`, N / 2],
    ],
  ), { value: used });
}

function quadProbe() {
  const keys = [22, 33, 44, 55];
  const N = 11;
  const t = T.fromKeys({ scheme: 'quadratic', N }, keys);
  const k = 55;
  const at = slotOf(t, k);
  const lin = slotOf(T.fromKeys({ scheme: 'linear', N }, keys), k);
  const seq = T.probeSequence(t, k, 4);
  return mcq('s.lg7.quadratic', 'lg7', `N = ${N}, h(k) = k mod ${N}, <b>quadratic probing</b> (probe i looks at (h(k) + i\u00b2) mod ${N}). Insert ${order(keys)} into an empty table. Where does ${k} land?`, options(
    [String(at), `All four keys hash to 0. 55 probes ${seq.join(', ')}: 0 (22), 1 (33), 4 (44), and ${at} is free.`, at],
    [
      [String(lin), `${lin} is linear probing's answer (0, 1, 2, 3).`, lin],
      ['6', '6 would be the fourth probe if the offsets grew by 2 each time (0, 2, 4, 6); quadratic offsets are 0, 1, 4, 9.', 6],
      ['4', '4 = 0 + 2\u00b2 is the third probe, but 44 took it; the next probe is 0 + 3\u00b2 = 9.', 4],
    ],
  ), { value: at });
}

function doubleHash() {
  const N = 13;
  const keys = [18, 41, 22, 44, 59, 32, 31, 73];
  const t = T.fromKeys({ scheme: 'double', N, q: 7 }, keys);
  const k = 31;
  const at = slotOf(t, k);
  const step = T.h2(t, k);
  const seq = [];
  for (let i = 0; seq.at(-1) !== at && i < N; i++) seq.push(T.probe(t, k, i));
  const lin = slotOf(T.fromKeys({ scheme: 'linear', N }, keys), k);
  const wrongStep = mod(T.h(t, k) + (k % 7), N);
  return mcq('s.lg7.double', 'lg7', `Double hashing: N = ${N}, h(k) = k mod ${N}, step h\u2032(k) = 7 \u2212 (k mod 7), probe i at (h(k) + i\u00b7h\u2032(k)) mod ${N}. Insert ${order(keys)} (the textbook's example). Where does <b>${k}</b> land?`, options(
    [String(at), `h(31) = ${T.h(t, k)}, h\u2032(31) = 7 \u2212 3 = ${step}. Probes: ${seq.join(', ')}; the first free one is ${at}.`, at],
    [
      [String(T.h(t, k)), `${T.h(t, k)} is the home slot, already taken by 44.`, T.h(t, k)],
      [String(lin), `${lin} is where linear probing would put 31 with the same keys.`, lin],
      [String(wrongStep), `That uses k mod 7 = 3 as the step; the step is 7 \u2212 (k mod 7) = ${step} (never 0).`, wrongStep],
    ],
  ), { value: at });
}

function defunctSearch() {
  const N = 11;
  const keys = [13, 24, 35, 2];
  let t = T.fromKeys({ scheme: 'linear', N }, keys);
  t = T.remove(t, 24).table;
  const g = T.get(t, 35);
  const n = g.probes.length;
  return mcq('s.lg7.defunct', 'lg7', `Linear probing, N = ${N}, h(k) = k mod ${N}. Insert ${order(keys)}, then <b>remove(24)</b> (it leaves a defunct marker). How many slots does <b>get(35)</b> inspect?`, options(
    [String(n), `13, 24, 35 hash to 2 and fill 2, 3, 4; 2 goes to 5. After the removal slot 3 is defunct. get(35) inspects 2 (13), 3 (defunct: keep going), 4 (found): ${n}.`, n],
    [
      ['2', 'A defunct slot is not empty: the search must not stop there, or it would miss 35. It does still count as a slot inspected.', 2],
      ['1', '35 is not in its home slot 2; that slot holds 13.', 1],
      ['4', 'The search stops at 4 where it finds 35; slot 5 (key 2) is never reached.', 4],
    ],
  ), { value: n, found: g.found });
}

function rehashSpot() {
  const keys = [3, 10, 20, 37];
  const N = 7;
  const t = T.fromKeys({ scheme: 'linear', N, maxLoad: 0.5 }, keys);
  const N2 = t.N;
  const k = 20;
  const at = slotOf(t, k);
  const old = slotOf(T.fromKeys({ scheme: 'linear', N }, keys), k);
  const byInsertion = slotOf(T.fromKeys({ scheme: 'linear', N: N2 }, keys), k);
  return mcq('s.lg7.rehash', 'lg7', `Linear probing, h(k) = k mod N, starting with N = ${N}. When an insertion makes n/N exceed 0.5, the table rehashes into N = the next prime \u2265 2N, reinserting the entries by walking the old array from index 0 up. Insert ${order(keys)}. Where is <b>${k}</b> after the last insertion?`, options(
    [String(at), `The 4th insertion makes n/N = 4/7 > 0.5, so the table rehashes to N = ${N2}. Walking the old array: 37 (index 2) goes to 37 mod ${N2} = 3, 3 (index 3) to 3 and then 4, 10 (index 4) to 10, and 20 (index 6) probes 3, 4 and lands at ${at}.`, at],
    [
      [String(old), `${old} is 20's slot in the old table; every key's home is recomputed mod the new N = ${N2}.`, old],
      [String(k % N2), `${k % N2} is 20's new home slot, 20 mod ${N2}, but 37 was reinserted there first.`, k % N2],
      [String(byInsertion), `${byInsertion} is where 20 lands if the keys are reinserted in their original insertion order; the rehash walks the old array by index, so 37 (index 2) comes before 3, 10 and 20.`, byInsertion],
    ],
  ), { value: at, N2 });
}

/* ---------- LG 8.1 ---------- */

function bfsOrder() {
  const b = G.bfs(G1, 'A');
  const d = G.dfs(G1, 'A');
  const alpha = G1.vertices.map((v) => v.id).sort();
  const lv = G.levels(b);
  return mcq('c.lg81.bfs', 'lg8-1', graphPrompt(G1, 'BFS from <b>A</b> on this undirected graph, taking neighbors in alphabetical order. In what order are the vertices visited (discovered)?'), options(
    [order(b.order), `Level by level: ${lv.map((L, i) => `L${i} = {${L.join(', ')}}`).join(', ')}. Inside a level, a vertex comes in the order its discoverer was dequeued, then alphabetically.`, b.order],
    [
      [order(d.order), 'That is the DFS order: it follows D to B before visiting F, A\u2019s other neighbor.', d.order],
      [order(alpha), 'Alphabetical order ignores the edges; BFS visits by distance from A.', alpha],
      [order([...b.order.slice(0, 3), ...[...b.order.slice(3)].reverse()]), 'Levels 0 and 1 are right, but later vertices come in the order they are discovered, not reversed.', null],
    ],
  ), { value: b.order, figure: graphFigure(G1) });
}

function dfsOrder() {
  const d = G.dfs(G1, 'A');
  const b = G.bfs(G1, 'A');
  const alpha = G1.vertices.map((v) => v.id).sort();
  const fin = d.finish;
  return mcq('s.lg81.dfs', 'lg8-1', graphPrompt(G1, 'Recursive DFS from <b>A</b> on this undirected graph, neighbors in alphabetical order. In what order are the vertices <b>discovered</b>?'), options(
    [order(d.order), 'A, then its first neighbor D, then D\u2019s first unvisited neighbor B, then E, G, C, F: always go deeper before trying the next neighbor.', d.order],
    [
      [order(b.order), 'That is the BFS order (all of A\u2019s neighbors first).', b.order],
      [order(fin), 'That is the order in which vertices <b>finish</b> (their recursive call returns).', fin],
      [order(alpha), 'Alphabetical order ignores the edges.', alpha],
    ],
  ), { value: d.order, figure: graphFigure(G1) });
}

function edgeType() {
  const g = G.ONEWAY;
  const r = G.dfs(g, 'A');
  const link = G.linkId('F', 'C');
  const type = r.types[link];
  const all = ['tree', 'back', 'forward', 'cross'];
  const why = {
    tree: 'A tree edge discovers a new vertex',
    back: 'A back edge leads to an ancestor still on the recursion stack (it closes a cycle)',
    forward: 'A forward edge leads to a descendant that was already discovered by another path',
    cross: 'A cross edge leads to a vertex that is already finished and is neither an ancestor nor a descendant',
  };
  return mcq('c.lg81.edgetype', 'lg8-1', graphPrompt(g, 'DFS from <b>A</b> on this directed graph (out-neighbors alphabetical). What kind of edge is <b>F\u2192C</b>?'), options(
    [`${type} edge`, `DFS goes A, B, C, D and finishes them, then E, F. When F looks at C, C is already finished and is not F's ancestor or descendant. ${why[type]}.`, type],
    all.filter((x) => x !== type).map((x) => [`${x} edge`, `${why[x]}. Here C was finished before F was even discovered.`, x]),
  ), { value: type, figure: graphFigure(g) });
}

function bfsLevel() {
  const g = G.GRID;
  const r = G.bfs(g, 'A');
  const v = 'H';
  const lv = r.level[v];
  const d = G.dfs(g, 'A');
  const dDepth = G.pathTo(d, 'A', v).length - 1;
  return mcq('s.lg81.level', 'lg8-1', graphPrompt(g, `BFS from <b>A</b>. In which level (L0 = {A}) is <b>${v}</b> discovered, that is, how many edges are on the fewest-edge path from A to ${v}?`), options(
    [String(lv), `BFS levels are hop distances: L1 = neighbors of A, and so on. ${v} first appears in L${lv}.`, lv],
    [
      [String(dDepth), `${dDepth} is ${v}'s depth in the DFS tree; DFS paths are not shortest.`, dDepth],
      [String(lv - 1), `${lv - 1} counts the vertices strictly between A and ${v}, not the edges.`, lv - 1],
      [String(g.vertices.length - 1), `n \u2212 1 is the most edges a simple path can have; BFS finds the fewest.`, g.vertices.length - 1],
    ],
  ), { value: lv, figure: graphFigure(g, 220) });
}

/** Orders that put some edge backward, each with the edge it breaks. */
function badOrders(g, good) {
  const out = [];
  const add = (o, why) => {
    if (G.isTopological(g, o)) return;
    const pos = Object.fromEntries(o.map((v, i) => [v, i]));
    const e = g.edges.find(([a, c]) => pos[a] > pos[c]);
    out.push([order(o), `${why} Edge ${e[0]}\u2192${e[1]} goes backward: ${e[1]} comes before ${e[0]}.`, o]);
  };
  const r = G.dfs(g, [...g.vertices].map((v) => v.id).sort()[0], { all: true });
  add(r.finish, 'That is DFS finishing order <b>not reversed</b>.');
  for (let i = 0; i + 1 < good.length && out.length < 4; i++) {
    const o = [...good];
    [o[i], o[i + 1]] = [o[i + 1], o[i]];
    add(o, `Swapping ${o[i + 1]} and ${o[i]} breaks an edge.`);
  }
  return out;
}

function topoValid(id, g, unit) {
  const r = G.topoSort(g);
  return mcq(id, unit, graphPrompt(g, 'Which of these is a valid <b>topological order</b> of this DAG?'), options(
    [order(r.order), 'Every edge goes from earlier to later in this order (check each edge), so it is valid. It is what the in-count algorithm outputs.', r.order],
    badOrders(g, r.order),
  ), { value: r.order, figure: graphFigure(g, 220) });
}

function cycleQ() {
  const g = CYCLIC;
  const cyc = G.findCycle(g);
  const r = G.topoSort(g);
  const rest = g.vertices.map((v) => v.id).filter((v) => !r.order.includes(v));
  return mcq('s.lg81.cycle', 'lg8-1', graphPrompt(g, 'The in-count topological sort (output a vertex with no remaining in-edges, then lower its out-neighbors\u2019 counts) runs on this directed graph. What happens?'), options(
    [`It outputs ${order(r.order)} and stops with ${order(rest)} left: there is a cycle`, `After ${order(r.order)} no remaining vertex has in-count 0, because ${cyc.join('\u2192')}\u2192${cyc[0]} is a cycle. Fewer than n outputs is how the algorithm reports it.`, r.order],
    [
      [`It outputs all six vertices: ${order(['A', 'B', 'C', 'D', 'E', 'F'])}`, `No order works: C\u2192D\u2192E\u2192C would need C before E and E before C.`, null],
      ['It loops forever', 'Each step outputs a vertex or stops when none has in-count 0; it always ends after at most n steps.', null],
      [`It outputs ${order(r.order)} and then F, skipping the cycle`, 'F depends on E, which is on the cycle; F never reaches in-count 0 either.', null],
    ],
  ), { value: r.order, figure: graphFigure(g, 220) });
}

/* ---------- LG 8.2 ---------- */

/** Weight of a fewest-edge path from s to v (BFS tree), a common wrong answer for weighted shortest paths. */
function hopWeight(g, s, v) {
  const b = G.bfs(g, s);
  let w = 0;
  for (let x = v; x !== s; x = b.parent[x]) w += g.edges.find(([a, c]) => a === b.parent[x] && c === x)[2];
  return w;
}

/** The first finite label dist[v] gets during the run (before any improvement). */
function firstLabel(run, v) {
  return run.steps.find((s) => s.kind === 'relax' && s.z === v && s.better)?.cand;
}

export function dijkstraDist(id, g, v, unit = 'lg8-2') {
  const run = D.dijkstra(g, 'A');
  const d = run.dist[v];
  const path = [];
  for (let x = v; x; x = run.parent[x]) path.unshift(x);
  const first = firstLabel(run, v);
  const hop = hopWeight(g, 'A', v);
  return mcq(id, unit, graphPrompt(g, `Dijkstra's algorithm from <b>A</b>. What is the final <b>dist[${v}]</b>?`), options(
    [String(d), `The shortest path is ${path.join('\u2192')}, weight ${d}. Dijkstra finds it because every vertex is final when removed, nearest first.`, d],
    [
      [String(first), `${first} is the first label ${v} gets; a later relaxation lowers it (labels only go down until the vertex is removed).`, first],
      [String(hop), `${hop} is the weight of the path with the fewest edges; shortest means least total weight.`, hop],
      [String(run.dist[run.parent[v]]), `${run.dist[run.parent[v]]} is dist[${run.parent[v]}], the label of ${v}'s predecessor on the shortest path; add the last edge ${run.parent[v]}\u2192${v}.`, run.dist[run.parent[v]]],
    ],
  ), { value: d, figure: graphFigure(g, 260) });
}

function dijkstraOrder(id, g) {
  const run = D.dijkstra(g, 'A');
  const b = G.bfs(g, 'A').order;
  const dfs = G.dfs(g, 'A').order;
  const prim = G.prim({ ...g, directed: false }, 'A').order;
  const byFirst = [...run.order].sort((x, y) => (firstLabel(run, x) ?? 0) - (firstLabel(run, y) ?? 0) || (x < y ? -1 : 1));
  return mcq(id, 'lg8-2', graphPrompt(g, 'Dijkstra\u2019s algorithm from <b>A</b> (ties go to the earlier name). In what order are the vertices <b>removed</b> from the priority queue?'), options(
    [order(run.order), `By final distance: ${run.order.map((x) => `${x} (${run.dist[x]})`).join(', ')}. removeMin always takes the smallest label left.`, run.order],
    [
      [order(b), 'That is the BFS order: by number of edges from A, not by distance.', b],
      [order(prim), 'That is Prim-Jarn\u00edk\u2019s order (ignoring edge directions): it keys a vertex by its cheapest single edge to the tree, not by its distance from A.', prim],
      [order(byFirst), 'That sorts by the first label each vertex gets; labels improve before their vertex is removed.', byFirst],
      [order(dfs), 'That is the DFS order: it follows one path as deep as possible, ignoring weights.', dfs],
    ],
  ), { value: run.order, figure: graphFigure(g, 260) });
}

function dijkstraImproves() {
  const g = G2;
  const run = D.dijkstra(g, 'A');
  const v = 'E';
  const labels = run.steps.filter((s) => s.kind === 'relax' && s.z === v && s.better).map((s) => s.cand);
  const n = labels.length;
  return mcq('s.lg82.improve', 'lg8-2', graphPrompt(g, `Dijkstra's algorithm from <b>A</b>. How many times is <b>dist[${v}]</b> set to a new, smaller value (counting the first change from \u221e)?`), options(
    [String(n), `dist[${v}] goes \u221e \u2192 ${labels.join(' \u2192 ')}: each in-edge relaxed from a vertex removed earlier can lower it.`, n],
    [
      [String(n - 1), `${n - 1} misses one: the relaxations from ${run.order.filter((u) => g.edges.some(([a, c]) => a === u && c === v)).join(', ')} each lower it, in that order.`, n - 1],
      ['1', 'The first label is not final: a vertex removed later may offer a shorter route before E itself is removed.', 1],
      [String(n + 1), `${v} has only ${g.edges.filter((e) => e[1] === v).length} in-edges, and each is relaxed at most once (when its tail is removed), so the label changes at most that many times.`, n + 1],
    ],
  ), { value: n });
}

/* ---------- LG 8.3 ---------- */

export function mstWeight(id, g) {
  const k = G.kruskal(g);
  const sp = D.dijkstra({ ...g, directed: false }, 'A');
  const spw = g.vertices.filter((v) => v.id !== 'A').reduce((s, v) => {
    const p = sp.parent[v.id];
    return s + g.edges.find(([a, c]) => (a === p && c === v.id) || (c === p && a === v.id))[2];
  }, 0);
  const light = [...g.edges].map((e) => e[2]).sort((x, y) => x - y).slice(0, g.vertices.length - 1).reduce((s, w) => s + w, 0);
  const total = g.edges.reduce((s, e) => s + e[2], 0);
  return mcq(id, 'lg8-3', graphPrompt(g, 'What is the total weight of a <b>minimum spanning tree</b> of this graph?'), options(
    [String(k.weight), `Kruskal keeps ${k.tree.map((e) => `${e[0]}${e[1]} (${e[2]})`).join(', ')}: ${k.tree.length} edges for ${g.vertices.length} vertices, total ${k.weight}.`, k.weight],
    [
      [String(light), `${light} adds the ${g.vertices.length - 1} lightest edges, but they contain a cycle (Kruskal rejects ${k.rejected.map((e) => `${e[0]}${e[1]}`).join(', ')}), so they do not span the graph.`, light],
      [String(spw), `${spw} is the weight of Dijkstra's shortest-path tree from A. Shortest paths from one vertex do not minimize the total weight.`, spw],
      [String(total), 'That is every edge; a spanning tree has exactly n \u2212 1 edges.', total],
    ],
  ), { value: k.weight, figure: graphFigure(g, 240) });
}

function kruskalReject(id, g) {
  const k = G.kruskal(g);
  const rej = k.rejected[0];
  const name = (e) => `${e[0]}\u2013${e[1]} (${e[2]})`;
  const step = k.steps.find((s) => s.kind === 'reject' && s.edge === rej);
  const before = step.tree.filter((e) => step.leader[e[0]] === step.leader[rej[0]]);
  return mcq(id, 'lg8-3', graphPrompt(g, 'Kruskal\u2019s algorithm runs on this graph. Which edge is the <b>first one it rejects</b>?'), options(
    [name(rej), `When ${name(rej)} comes up, ${rej[0]} and ${rej[1]} are already in one cluster (joined by ${before.map(name).join(', ')}), so it would close a cycle.`, rej],
    k.tree.filter((e) => e !== k.tree[0]).slice(0, 4).map((e) => [name(e), `${name(e)} is accepted: when it comes up, ${e[0]} and ${e[1]} are in different clusters.`, e]),
  ), { value: rej, figure: graphFigure(g, 240) });
}

function primOrder() {
  const g = G.WEIGHTED;
  const p = G.prim(g, 'D');
  const k = G.kruskal(g);
  const kOrder = [];
  for (const [a, c] of k.tree) for (const v of [a, c]) if (!kOrder.includes(v)) kOrder.push(v);
  const dj = D.dijkstra({ ...g, directed: false }, 'D').order;
  const alpha = g.vertices.map((v) => v.id).sort();
  return mcq('s.lg83.prim', 'lg8-3', graphPrompt(g, 'Prim-Jarn\u00edk from <b>D</b>. In what order do the vertices join the tree?'), options(
    [order(p.order), `Each step adds the vertex with the cheapest edge to the tree so far: ${p.order.slice(1).map((v) => `${v} via ${p.parent[v]} (${p.key[v]})`).join(', ')}.`, p.order],
    [
      [order(dj), 'That is Dijkstra\u2019s order from D: by total distance from D, not by the cheapest single edge into the tree.', dj],
      [order(kOrder), 'That is the order vertices first appear in Kruskal\u2019s accepted edges; Kruskal grows a forest, not one tree from D.', kOrder],
      [order(alpha), 'Alphabetical order ignores the weights.', alpha],
    ],
  ), { value: p.order, figure: graphFigure(g, 240) });
}

function unionFindQ() {
  const n = 8;
  const ops = [['union', 0, 1], ['union', 1, 2], ['union', 2, 3], ['union', 4, 5], ['union', 5, 6], ['union', 3, 6]];
  const r = ufRun(n, ops, { bySize: true });
  const naive = ufRun(n, ops, { bySize: false });
  const root = rootOf(r.parent, 0);
  const h = maxHeight(r.parent);
  const hn = maxHeight(naive.parent);
  const text = ops.map(([, a, b]) => `union(${a}, ${b})`).join(', ');
  return mcq('s.lg83.unionfind', 'lg8-3', `Union-find on 0\u20137 as a forest of parent pointers, <b>union by size</b> (the smaller tree's root points at the larger's; on a tie the first argument's root goes under the second's), no path compression. After ${text}, what is the height of the tallest tree (edges on its longest root-to-leaf path)?`, options(
    [String(h), `0, 1, 2, 3 end in one tree with root ${root} and height 1 (2 and 3 are smaller, so they go under ${root}); 4, 5, 6 end under 5. The last union puts root 5 (size 3) under root ${root} (size 4), so 4 and 6 sit 2 edges below ${root}.`, h],
    [
      [String(hn), `${hn} is the height without union by size (the first root always under the second): every union stacks a chain one level higher.`, hn],
      [String(Math.log2(n)), `log\u2082 8 = 3 is the bound union by size guarantees, not the height reached here.`, Math.log2(n)],
      ['1', 'Height 1 needs every node pointing straight at its root; the last union hangs a whole tree of height 1 under another root.', 1],
    ],
  ), { value: h });
}

/* ---------- special topic: Huffman ---------- */

const HTEXT = 'BANANA BANDANA';

function huffmanBits() {
  const freqs = frequencies(HTEXT);
  const r = huffman(freqs);
  const n = HTEXT.length;
  const fixed = n * fixedBits(freqs.length);
  return mcq('s.st.bits', 'st', `Huffman coding of the ${n}-character text <b>${HTEXT.replace(' ', '\u2423')}</b> (\u2423 is the space). How many bits does the encoded text take?`, options(
    [String(r.cost), `Frequencies: ${freqs.map((x) => `${x.sym === ' ' ? '\u2423' : x.sym} ${x.f}`).join(', ')}. The cost is \u03a3 f(c)\u00b7depth(c), which equals the sum of all merged weights: ${r.cost} bits.`, r.cost],
    [
      [String(fixed), `${fixed} = ${n} \u00b7 \u2308log\u2082 ${freqs.length}\u2309 is a fixed-length code with ${fixedBits(freqs.length)} bits per character.`, fixed],
      [String(8 * n), `${8 * n} = ${n} \u00b7 8 is plain 8-bit ASCII, one byte per character.`, 8 * n],
      [String(r.cost - 2), `Recount with the code lengths: ${Object.entries(r.codes).map(([s, c]) => `${s === ' ' ? '\u2423' : s} ${c}`).join(', ')}.`, r.cost - 2],
    ],
  ), { value: r.cost });
}

function huffmanCode() {
  const freqs = frequencies(HTEXT);
  const r = huffman(freqs);
  const sym = 'B';
  const len = r.codes[sym].length;
  return mcq('s.st.depth', 'st', `In the Huffman tree for <b>${HTEXT.replace(' ', '\u2423')}</b>, how many bits is the code of <b>${sym}</b> (frequency ${freqs.find((x) => x.sym === sym).f})?`, options(
    [String(len), `Merges: \u2423+D (2), then B (2) with that (4), then N (4) with that (8), then A (6) with that (14). B sits ${len} levels below the root, code ${r.codes[sym]}.`, len],
    [
      [String(fixedBits(freqs.length)), `${fixedBits(freqs.length)} bits is the fixed-length code for ${freqs.length} characters.`, fixedBits(freqs.length)],
      [String(len - 1), `One level short: count the edges from the root to B's leaf.`, len - 1],
      ['1', 'Only the most frequent character, A (6 of 14), gets a 1-bit code: it is merged last, right under the root.', 1],
      [String(len + 1), 'B is merged in the second step, before N and A; only \u2423 and D sit below it.', len + 1],
    ],
  ), { value: len });
}

/** The codeword that is a prefix of another one in a code table, or null if it is prefix-free. */
export function prefixClash(codes) {
  const list = Object.entries(codes);
  for (const [a, x] of list) for (const [b, y] of list) if (a !== b && y.startsWith(x)) return [a, b];
  return null;
}

function prefixFreeQ() {
  const tables = [
    { A: '0', B: '10', C: '110', D: '111' },
    { A: '0', B: '01', C: '10', D: '11' },
    { A: '1', B: '01', C: '10', D: '00' },
    { A: '00', B: '01', C: '0', D: '11' },
  ];
  const text = (t) => Object.entries(t).map(([s, c]) => `${s} = ${c}`).join(', ');
  const [good, ...bad] = tables;
  return mcq('s.st.prefix', 'st', 'Which of these code tables is <b>prefix-free</b> (can be decoded bit by bit without separators, as every Huffman code can)?', options(
    [text(good), 'No codeword starts another: drawn as a binary tree, every character is a leaf. That is exactly the shape a Huffman tree gives.', null],
    bad.map((t) => {
      const [a, b] = prefixClash(t);
      return [text(t), `${a} = ${t[a]} is a prefix of ${b} = ${t[b]}: after reading ${t[a]} the decoder cannot tell whether ${a} has ended. In a tree, ${a} would sit on the path to ${b}, not at a leaf.`, null];
    }),
  ), { tables });
}

/* ---------- the sets ---------- */

const MASTER = [
  ['c.lg4.m1', 4, 2, { c: 1, p: M.Q(1), k: 0 }],
  ['c.lg4.m2', 2, 2, { c: 1, p: M.Q(1), k: 1 }],
  ['c.lg4.m3', 3, 4, { c: 1, p: M.Q(2), k: 0 }],
  ['c.lg4.m4', 2, 4, { c: 1, p: M.Q(1, 2), k: 0 }],
];

export const cumulative = () => [
  stackQueue(),
  binarySearchProbes(),
  bubbleQ(),
  selectionQ(),
  radixQ(),
  ...MASTER.map(([id, a, b, f]) => masterQ(id, a, b, f)),
  levelQ(),
  avlPreorder(),
  avlRoot(),
  avlRestructure(),
  bstPostorder(),
  bstRemove(),
  heapInsert(),
  heapRemove(),
  heapBuild(),
  heapIndex(),
  heapHeight(),
  linearProbe(),
  chainLongest(),
  polyIndex(),
  bucketsUsed(),
  bfsOrder(),
  edgeType(),
  topoValid('c.lg81.topo', G.TASKS, 'lg8-1'),
  dijkstraDist('c.lg82.dist', D.GRAPH, 'F'),
  dijkstraOrder('c.lg82.order', D.GRAPH),
  mstWeight('c.lg83.weight', G.WEIGHTED),
  kruskalReject('c.lg83.reject', G.WEIGHTED),
];

export const sinceExam2 = () => [
  quadProbe(),
  doubleHash(),
  defunctSearch(),
  rehashSpot(),
  dfsOrder(),
  bfsLevel(),
  cycleQ(),
  dijkstraDist('s.lg82.dist', G2, 'F'),
  dijkstraOrder('s.lg82.order', G2),
  dijkstraImproves(),
  mstWeight('s.lg83.weight', G3),
  kruskalReject('s.lg83.reject', G3),
  primOrder(),
  unionFindQ(),
  huffmanBits(),
  huffmanCode(),
  prefixFreeQ(),
];
