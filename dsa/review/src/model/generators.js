/**
 * New review questions on random inputs (no DOM), for the practice view's 'More like this' and 'New questions':
 * every answer and every distractor comes from DSA's models (heaps, trees, maps, graphs, dijkstra, huffman, master),
 * like computed.js, only on inputs drawn from `rand` (lectern core/hash.js rng: int, pick, shuffle). Questions are
 * mcq() objects (make.js: the correct choice first, distractors deduplicated by options()); practice.js turns them
 * into practice items. tests/generators.test.js re-derives every answer independently over many seeds.
 *
 *   GENERATORS: [{ type, unit, title, make(rand) → question }]   question.params: the inputs, for the tests
 */
import { mcq, options, list, order } from './make.js';
import { masterQ, dijkstraDist, mstWeight, graphFigure, graphPrompt } from './computed.js';
import * as H from '../../../heaps/src/model/heap.js';
import { insertAll } from '../../../heaps/src/model/bottomup.js';
import { AVLTree } from '../../../trees/src/trees/avl.js';
import { BinaryTree } from '../../../trees/src/core/tree.js';
import { preorder, postorder, inorder } from '../../../trees/src/core/traverse.js';
import * as M from '../../../master/src/model/master.js';
import * as T from '../../../maps/src/model/hashtable.js';
import * as G from '../../../graphs/src/model/graph.js';
import { huffman, fixedBits } from '../../../huffman/src/model/huffman.js';

const keysOf = (nodes) => nodes.map((n) => n.key);
const distinct = (r, n, lo, hi) => {
  const out = new Set();
  while (out.size < n) out.add(r.int(lo, hi));
  return [...out];
};
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- random graphs (vertices on a circle, so the figure reads) ---------- */

const NAMES = 'ABCDEFGH';
function layout(n) {
  return Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n - Math.PI / 2;
    return { id: NAMES[i], x: Math.round(260 + 230 * Math.cos(t)), y: Math.round(120 + 110 * Math.sin(t)) };
  });
}

/** Connected undirected graph: a random spanning tree plus extra edges; weights distinct when `weighted`. */
export function randomGraph(r, { n = r.int(5, 7), extra = r.int(2, 4), weighted = false, directed = false } = {}) {
  const vertices = layout(n);
  const ids = vertices.map((v) => v.id);
  const order_ = r.shuffle(ids.slice(1));
  const seen = ['A'];
  const pairs = [];
  for (const v of order_) {
    pairs.push([r.pick(seen), v]);
    seen.push(v);
  }
  const has = (a, b) => pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  for (let tries = 0; tries < 40 && pairs.length < n - 1 + extra; tries++) {
    const [a, b] = r.shuffle(ids).slice(0, 2);
    if (!has(a, b)) pairs.push([a, b]);
  }
  const weights = weighted ? r.shuffle(Array.from({ length: pairs.length }, (_, i) => i + 1)).map((w) => w + r.int(0, 2) * pairs.length) : null;
  // directed: tree edges point away from A (every vertex reachable from A); extra edges any way
  const edges = pairs.map(([a, b], i) => {
    const [x, y] = directed && i >= n - 1 && r() < 0.5 ? [b, a] : [a, b];
    return weighted ? [x, y, weights[i]] : [x, y];
  });
  return { directed, vertices, edges };
}

/* ---------- LG 6: heaps ---------- */

function heapInsertQ(r) {
  const start = H.keysOf(insertAll(distinct(r, r.int(6, 9), 1, 40)).heap);
  // usually smaller than the parent of the new slot, so it bubbles up
  const above = start[H.parent(start.length)];
  let k;
  do k = r() < 0.85 ? r.int(1, Math.max(1, above - 1)) : r.int(1, 40);
  while (start.includes(k));
  const res = H.insert(H.fromKeys(start), k);
  const ans = H.keysOf(res.heap);
  const appended = [...start, k];
  const one = [...appended];
  const i = appended.length - 1;
  if (one[i] < one[H.parent(i)]) [one[i], one[H.parent(i)]] = [one[H.parent(i)], one[i]];
  const sorted = [...appended].sort((x, y) => x - y);
  return mcq('~', 'lg6', `The array ${list(start)} is a min-heap (root at index 0). After <b>insert(${k})</b>, what is the array?`, options(
    [list(ans), `${k} goes to index ${i} (the new last position), then up-heap swaps it with its parent while it is smaller: ${plural(res.swaps, 'swap')}.`, ans],
    [
      [list(appended), `That only appends ${k}; up-heap bubbling must restore heap order${res.swaps ? ` (${k} is smaller than its parent ${start[H.parent(i)]})` : ''}.`, appended],
      [list(one), 'Up-heap does not stop after one swap: it continues while the key is smaller than its new parent.', one],
      [list(sorted), 'A sorted array is a valid heap, but insert does not sort; it moves only the new key, along one path.', sorted],
      [list([k, ...start]), 'Inserting at the front shifts every entry (O(n)) and breaks the parent-child pairs; a heap inserts at the new last position.', [k, ...start]],
    ],
  ), { value: ans, params: { start, key: k } });
}

function heapRemoveQ(r) {
  const start = H.keysOf(insertAll(distinct(r, r.int(7, 10), 1, 40)).heap);
  const res = H.removeMin(H.fromKeys(start));
  const ans = H.keysOf(res.heap);
  const shifted = start.slice(1);
  const noDown = [start.at(-1), ...start.slice(1, -1)];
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
  return mcq('~', 'lg6', `The array ${list(start)} is a min-heap. After one <b>removeMin()</b>, what is the array?`, options(
    [list(ans), `removeMin returns ${start[0]}, moves the last entry ${start.at(-1)} to the root, then down-heap swaps it with its smaller child while it is larger: ${plural(res.swaps, 'swap')}.`, ans],
    [
      [list(shifted), 'Shifting everything left by one breaks the tree shape and costs O(n). removeMin moves the last entry to the root.', shifted],
      [list(noDown), `${start.at(-1)} at the root is larger than a child: down-heap bubbling must push it down.`, noDown],
      [list(wrong), 'Down-heap swaps with the <b>smaller</b> child; swapping with the larger one leaves a parent larger than its other child.', wrong],
    ],
  ), { value: ans, params: { start } });
}

/* ---------- LG 5: AVL trees ---------- */

function avlQ(r) {
  const keys = distinct(r, r.int(6, 8), 1, 60);
  const avl = AVLTree.from(keys);
  const bst = BinaryTree.from(keys);
  const pre = keysOf(preorder(avl.root));
  return mcq('~', 'lg5', `Insert ${order(keys)} in that order into an empty <b>AVL tree</b>. What is the <b>preorder</b> traversal of the result?`, options(
    [order(pre), `After each insertion the first unbalanced node on the way up is restructured (single or double rotation). The final tree has root ${avl.root.key}; preorder lists each node before its subtrees.`, pre],
    [
      [order(keysOf(preorder(bst.root))), 'That is the plain BST without any rebalancing.', keysOf(preorder(bst.root))],
      [order(keysOf(inorder(avl.root))), 'That is the inorder traversal: any BST lists its keys sorted in inorder.', keysOf(inorder(avl.root))],
      [order(keysOf(postorder(avl.root))), 'That is the postorder traversal of the right tree (children before the node).', keysOf(postorder(avl.root))],
    ],
  ), { value: pre, params: { keys } });
}

/* ---------- LG 7: hashing ---------- */

const slotOf = (t, k) => t.slots.findIndex((e) => e && !e.defunct && e.key === k);

function linearQ(r) {
  const N = r.pick([7, 11, 13]);
  const home = r.int(0, N - 1);
  // several keys share a home slot (the first of them takes it or probes past it), so the last one always probes
  const keys = [home + N * r.int(1, 4)];
  const n = r.int(5, 6);
  while (keys.length < n - 1) {
    const k = r() < 0.5 ? home + N * r.int(1, 8) : r.int(1, 99);
    if (!keys.includes(k)) keys.push(k);
  }
  for (let k = home + N * r.int(5, 9); ; k += N) {
    if (!keys.includes(k)) {
      keys.push(k);
      break;
    }
  }
  const k = keys.at(-1);
  const t = T.fromKeys({ scheme: 'linear', N }, keys);
  const at = slotOf(t, k);
  const quad = slotOf(T.fromKeys({ scheme: 'quadratic', N }, keys), k);
  const hk = T.h(t, k);
  return mcq('~', 'lg7', `A hash table with N = ${N} slots uses h(k) = k mod ${N} and <b>linear probing</b>. Insert ${order(keys)} in that order (no rehashing). At which index does <b>${k}</b> end up?`, options(
    [String(at), `h(${k}) = ${k} mod ${N} = ${hk}; linear probing tries ${hk}, ${(hk + 1) % N}, … and takes the first free slot: index ${at}.`, at],
    [
      [String(hk), `${hk} is ${k}'s home slot h(${k}) = ${k} mod ${N}${at === hk ? '' : ', but it is already taken'}.`, hk],
      [String(quad), `${quad} is where quadratic probing would put it (offsets 0, 1, 4, 9, … from ${hk}).`, quad],
      [String((hk + 1) % N), `Linear probing keeps going until it finds an empty slot; ${(hk + 1) % N} is only the first probe after the home slot.`, (hk + 1) % N],
      [String((at + 1) % N), `${(at + 1) % N} is one past the first free slot: probing stops at the first empty one.`, (at + 1) % N],
    ],
  ), { value: at, params: { N, keys, key: k } });
}

/* ---------- LG 8.1: traversals ---------- */

/** BFS or DFS discovery order taking neighbors in reverse alphabetical order (a classic slip), from G.adjacency. */
function reversedOrder(g, kind) {
  const out = G.adjacency(g);
  const nbrs = (u) => [...out.get(u)].map((e) => e.to).reverse();
  const seen = new Set(['A']);
  const visit = ['A'];
  if (kind === 'bfs') {
    for (const queue = ['A']; queue.length; ) for (const v of nbrs(queue.shift())) if (!seen.has(v)) (seen.add(v), visit.push(v), queue.push(v));
  } else {
    const go = (u) => {
      for (const v of nbrs(u)) if (!seen.has(v)) (seen.add(v), visit.push(v), go(v));
    };
    go('A');
  }
  return visit;
}

function traversalQ(r, kind) {
  const g = randomGraph(r);
  const b = G.bfs(g, 'A');
  const d = G.dfs(g, 'A');
  const alpha = g.vertices.map((v) => v.id).sort();
  const want = kind === 'bfs' ? b.order : d.order;
  const other = kind === 'bfs' ? d.order : b.order;
  const prompt = kind === 'bfs'
    ? 'BFS from <b>A</b> on this undirected graph, taking neighbors in alphabetical order. In what order are the vertices visited (discovered)?'
    : 'Recursive DFS from <b>A</b> on this undirected graph, neighbors in alphabetical order. In what order are the vertices <b>discovered</b>?';
  return mcq('~', 'lg8-1', graphPrompt(g, prompt), options(
    [order(want), kind === 'bfs'
      ? `Level by level: ${G.levels(b).map((L, i) => `L${i} = {${L.join(', ')}}`).join(', ')}.`
      : 'Always go deeper: from each vertex, its first unvisited neighbor (alphabetically) before trying the next one.', want],
    [
      [order(other), kind === 'bfs' ? 'That is the DFS order: it goes deep before visiting all of A\u2019s neighbors.' : 'That is the BFS order (all of A\u2019s neighbors first).', other],
      kind === 'dfs' && [order(d.finish), 'That is the order in which vertices <b>finish</b> (their recursive call returns).', d.finish],
      [order(alpha), 'Alphabetical order ignores the edges.', alpha],
      [order(reversedOrder(g, kind)), 'That takes the neighbors in reverse alphabetical order; the question asks for alphabetical.', null],
      [order([...want.slice(0, 2), ...want.slice(2).reverse()]), 'The start is right, but the later vertices come in the order they are discovered, not reversed.', null],
    ],
  ), { value: want, figure: graphFigure(g), params: { g } });
}

/* ---------- LG 8.2, 8.3: Dijkstra, MST ---------- */

function dijkstraQ(r) {
  const g = randomGraph(r, { weighted: true, directed: true, extra: r.int(3, 5) });
  const v = r.pick(g.vertices.slice(1)).id;
  return { ...dijkstraDist('~', g, v), params: { g, v } };
}

function mstQ(r) {
  const g = randomGraph(r, { weighted: true, extra: r.int(3, 5) });
  return { ...mstWeight('~', g), params: { g } };
}

/* ---------- special topic: Huffman ---------- */

function huffmanQ(r) {
  const syms = r.shuffle(['A', 'B', 'C', 'D', 'E', 'F', 'G']).slice(0, r.int(4, 6)).sort();
  const freqs = syms.map((sym) => ({ sym, f: r.int(1, 12) }));
  const res = huffman(freqs);
  const n = freqs.reduce((s, x) => s + x.f, 0);
  const fixed = n * fixedBits(freqs.length);
  return mcq('~', 'st', `A text of ${n} characters has these frequencies: ${freqs.map((x) => `${x.sym} ${x.f}`).join(', ')}. How many bits does its <b>Huffman</b> encoding take?`, options(
    [String(res.cost), `The cost is \u03a3 f(c)\u00b7depth(c), which equals the sum of all merged weights: ${res.cost} bits (codes: ${Object.entries(res.codes).map(([s, c]) => `${s} ${c}`).join(', ')}).`, res.cost],
    [
      [String(fixed), `${fixed} = ${n} \u00b7 \u2308log\u2082 ${freqs.length}\u2309 is a fixed-length code with ${fixedBits(freqs.length)} bits per character.`, fixed],
      [String(8 * n), `${8 * n} = ${n} \u00b7 8 is plain 8-bit ASCII.`, 8 * n],
      [String(res.cost + Math.min(...freqs.map((x) => x.f))), 'Recount with the code lengths: each character costs its frequency times its code length.', null],
    ],
  ), { value: res.cost, params: { freqs } });
}

/* ---------- LG 4: master theorem ---------- */

function masterGen(r) {
  const a = r.int(1, 9);
  const b = r.pick([2, 3, 4]);
  const p = r.pick([M.Q(0), M.Q(1, 2), M.Q(1), M.Q(3, 2), M.Q(2), M.Q(3)]);
  const k = r() < 0.25 ? 1 : 0;
  return { ...masterQ('~', a, b, { c: 1, p, k }), params: { a, b, p, k } };
}

/** A question with at least three distinct options: draws again (from the same stream) while distractors collide. */
const enough = (make) => (r) => {
  for (let i = 0; i < 40; i++) {
    const q = make(r);
    if (q.choices.length >= 3) return q;
  }
  throw new Error('generators: no question with three distinct options in 40 draws');
};

export const GENERATORS = [
  { type: 'heap-insert', unit: 'lg6', title: 'New heap to insert into', make: enough(heapInsertQ) },
  { type: 'heap-remove', unit: 'lg6', title: 'New heap: removeMin', make: enough(heapRemoveQ) },
  { type: 'avl-insert', unit: 'lg5', title: 'New AVL insertions', make: enough(avlQ) },
  { type: 'hash-linear', unit: 'lg7', title: 'New linear probing table', make: enough(linearQ) },
  { type: 'bfs-order', unit: 'lg8-1', title: 'New graph: BFS order', make: enough((r) => traversalQ(r, 'bfs')) },
  { type: 'dfs-order', unit: 'lg8-1', title: 'New graph: DFS order', make: enough((r) => traversalQ(r, 'dfs')) },
  { type: 'dijkstra-dist', unit: 'lg8-2', title: 'New graph: Dijkstra distance', make: enough(dijkstraQ) },
  { type: 'mst-weight', unit: 'lg8-3', title: 'New graph: MST weight', make: enough(mstQ) },
  { type: 'huffman-bits', unit: 'st', title: 'New Huffman code', make: enough(huffmanQ) },
  { type: 'master-case', unit: 'lg4', title: 'New recurrence for the master theorem', make: enough(masterGen) },
];

/** The fixed questions each generator stands beside ('More like this' on them makes new ones). */
export const TYPE_OF = {
  'c.lg6.insert': 'heap-insert',
  'c.lg6.remove': 'heap-remove',
  'c.lg5.avl-preorder': 'avl-insert',
  'c.lg7.linear': 'hash-linear',
  'c.lg81.bfs': 'bfs-order',
  's.lg81.dfs': 'dfs-order',
  'c.lg82.dist': 'dijkstra-dist',
  's.lg82.dist': 'dijkstra-dist',
  'c.lg83.weight': 'mst-weight',
  's.lg83.weight': 'mst-weight',
  's.st.bits': 'huffman-bits',
  'c.lg4.m1': 'master-case',
  'c.lg4.m2': 'master-case',
  'c.lg4.m3': 'master-case',
  'c.lg4.m4': 'master-case',
};
