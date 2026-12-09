/**
 * Lecture · Trees (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   what-is-tree     folders on a disk form a tree: connected and acyclic; one extra edge closes a cycle, one cut
 *                    edge disconnects it
 *   rooted           a sprawling free tree; choose a root and hang the tree from it; levels and height
 *   family           parent, child, siblings, ancestors and descendants, leaves and internal vertices, subtrees
 *   try-tree         select every reason a drawing is not a tree (a cycle, two pieces; the crossing is a decoy)
 *   paths-leaves     exactly one path between two vertices (two paths close a cycle); a longest path ends in two
 *                    leaves, so every tree on ≥ 2 vertices has ≥ 2 leaves
 *   edge-count       P_n and S_k; a tree on n vertices has n − 1 edges (induction: remove a leaf); a forest with
 *                    c trees has n − c edges; the trap: n − 1 edges alone is not enough
 *   game-tree        a take-1-or-2 token game from 3 tokens: positions, alternating levels, leaves as finished
 *                    games; winners worked upward, the second player wins
 *   blanks-count     edges of trees and forests, leaves of stars and paths, what n − 1 edges does and doesn't force
 *   prefix-codes     a binary code tree (left 0, right 1, characters at leaves); prefix property; decoding in one pass
 *   traversals       pre-order and post-order: pseudocode, the visiting order on one tree
 *   inorder          an expression tree; in-order gives infix (needs parentheses), pre/post give prefix/postfix;
 *                    evaluating bottom-up is a post-order pass
 *   wo-traversal     list the vertices of a drawn rooted tree in post-order (generate)
 *   explain-trees    why n − 1 edges, and when to choose pre-order or post-order
 *   recap            the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- trees (pure)

const must = (cond, msg) => {
  if (!cond) throw new Error(`trees: ${msg}`);
  return true;
};
/** A rooted tree is { root, kids: { v: [children, left to right] } }. */
const kidsOf = (T, v) => T.kids[v] ?? [];
const preorder = (T, v = T.root) => [v, ...kidsOf(T, v).flatMap((w) => preorder(T, w))];
const postorder = (T, v = T.root) => [...kidsOf(T, v).flatMap((w) => postorder(T, w)), v];
/** In-order for a binary tree: kids[v] = [left, right] (a missing child is null). */
const inorder = (T, v = T.root) => {
  if (v === null || v === undefined) return [];
  const [l = null, r = null] = kidsOf(T, v);
  return [...inorder(T, l), v, ...inorder(T, r)];
};
const treeEdges = (T) => preorder(T).flatMap((v) => kidsOf(T, v).map((w) => [v, w]));
const parentOf = (T) => Object.fromEntries(treeEdges(T).map(([p, c]) => [c, p]));
const levelsOf = (T) => {
  const L = { [T.root]: 0 };
  for (const v of preorder(T)) for (const w of kidsOf(T, v)) L[w] = L[v] + 1;
  return L;
};
const heightOf = (T) => Math.max(...Object.values(levelsOf(T)));
const leavesOf = (T) => preorder(T).filter((v) => !kidsOf(T, v).length);
const ancestorsOf = (T, v) => {
  const P = parentOf(T);
  const out = [];
  for (let u = P[v]; u !== undefined; u = P[u]) out.push(u);
  return out;
};
const descendantsOf = (T, v) => preorder(T, v).slice(1);
/** The path from u to v in a rooted tree (through their lowest common ancestor). */
const treePath = (T, u, v) => {
  const up = [u, ...ancestorsOf(T, u)];
  const vp = [v, ...ancestorsOf(T, v)];
  const lca = up.find((x) => vp.includes(x));
  return [...up.slice(0, up.indexOf(lca) + 1), ...vp.slice(0, vp.indexOf(lca)).reverse()];
};
const pathEdges = (p) => p.slice(1).map((v, i) => [p[i], v]);
/** Layered drawing: leaves get equal slots left to right, a parent sits over the middle of its children. */
function layout(T, dx, dy) {
  const L = levelsOf(T);
  const pos = {};
  let slot = 0;
  const place = (v) => {
    const ks = kidsOf(T, v).filter((w) => w !== null);
    if (!ks.length) pos[v] = [slot++ * dx, L[v] * dy];
    else {
      ks.forEach(place);
      pos[v] = [(pos[ks[0]][0] + pos[ks.at(-1)][0]) / 2, L[v] * dy];
    }
  };
  place(T.root);
  const xs = Object.values(pos).map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (heightOf(T) * dy) / 2;
  return Object.fromEntries(Object.entries(pos).map(([v, [x, y]]) => [v, [x - cx, y - cy]]));
}
/** Where a note sits: away from the edge up to the parent. */
const sideDir = (T, P) => {
  const par = parentOf(T);
  return (v) => (par[v] === undefined ? [1, -1] : P[v][0] < P[par[v]][0] ? [-1, -0.6] : [1, -0.6]);
};

// ---------------------------------------------------------------- free graphs (pure)

/** Number of connected components and whether there is a cycle (union–find). */
function shape(V, E) {
  const up = Object.fromEntries(V.map((v) => [v, v]));
  const find = (v) => (up[v] === v ? v : (up[v] = find(up[v])));
  let cyclic = false;
  let comps = V.length;
  for (const [a, b] of E) {
    const [ra, rb] = [find(a), find(b)];
    if (ra === rb) cyclic = true;
    else {
      up[ra] = rb;
      comps--;
    }
  }
  return { comps, cyclic };
}
const isTree = (V, E) => {
  const { comps, cyclic } = shape(V, E);
  return comps === 1 && !cyclic;
};
const nbrsOf = (E, v) => E.flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : []));
const degOf = (E, v) => nbrsOf(E, v).length;
/** Breadth-first search from s: the farthest vertex and the path to it. */
function farthest(V, E, s) {
  const prev = { [s]: null };
  const order = [s];
  for (let i = 0; i < order.length; i++) for (const w of nbrsOf(E, order[i])) if (!(w in prev)) (prev[w] = order[i]), order.push(w);
  const t = order.at(-1);
  const path = [];
  for (let v = t; v !== null; v = prev[v]) path.unshift(v);
  return path;
}
/** A longest path in a tree: farthest from anything, then farthest from that. */
const longestPath = (V, E) => farthest(V, E, farthest(V, E, V[0]).at(-1));
/** Where segments p1p2 and p3p4 cross (null if they don't). */
function crossing([x1, y1], [x2, y2], [x3, y3], [x4, y4]) {
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (!d) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1 ? [x1 + t * (x2 - x1), y1 + t * (y2 - y1)] : null;
}
const blank = (ids) => Object.fromEntries(ids.map((v) => [v, '']));
const list = (xs) => xs.join(', ');
const spoken = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

// ---------------------------------------------------------------- data

// what-is-tree: folders on a disk
const FS = { root: 'top', kids: { top: ['doc', 'src', 'web'], src: ['lib', 'app'], app: ['ui', 'db'] } };
const FS_V = preorder(FS);
const FS_E = treeEdges(FS);
const FS_LABELS = Object.fromEntries(FS_V.map((v) => [v, v === 'top' ? '\\text{/}' : `\\text{${v}}`]));
const FS_POS = layout(FS, 100, 115);
const FS_X = 280;
const FS_Y = 305;
const FS_EXTRA = ['web', 'app'];
const FS_CYCLE = pathEdges(treePath(FS, ...FS_EXTRA));
const FS_CUT = ['top', 'src'];
const FS_PIECE = preorder(FS, FS_CUT[1]);
const FS_REST = FS_V.filter((v) => !FS_PIECE.includes(v));
const FS_CUT_E = FS_E.filter(([a, b]) => !(a === FS_CUT[0] && b === FS_CUT[1]));
must(isTree(FS_V, FS_E), 'the folders form a tree');
must(shape(FS_V, [...FS_E, FS_EXTRA]).cyclic, 'the extra link closes a cycle');
must(shape(FS_V, FS_CUT_E).comps === 2, 'cutting one edge leaves two pieces');

// rooted, family: one tree, first free and then hung from c
const RT = { root: 'c', kids: { c: ['a', 'e', 'h'], a: ['b', 'd'], e: ['f'], f: ['g', 'i'] } };
const RT_V = preorder(RT);
const RT_E = treeEdges(RT);
const RT_POS = layout(RT, 100, 105);
const RT_X = 300;
const RT_Y = 300;
const RT_FREE = { c: [200, -40], a: [60, 80], b: [-120, 170], d: [110, 220], e: [340, 60], f: [480, -60], g: [570, 110], i: [420, -200], h: [60, -170] };
const RT_LEVEL = levelsOf(RT);
const RT_H = heightOf(RT);
const RT_DEEP = RT_V.filter((v) => RT_LEVEL[v] === RT_H);
const RT_DIR = sideDir(RT, RT_POS);
const RT_PAR = parentOf(RT);
const FAM_CHILD = 'f';
const FAM_PARENT = RT_PAR[FAM_CHILD];
const FAM_SIBS = kidsOf(RT, FAM_CHILD);
const FAM_DEEP = 'g';
const FAM_ANC = ancestorsOf(RT, FAM_DEEP);
const RT_LEAVES = leavesOf(RT);
const RT_INTERNAL = RT_V.filter((v) => !RT_LEAVES.includes(v));
const SUB_ROOT = 'a';
const SUB_V = preorder(RT, SUB_ROOT);
const SUB_E = treeEdges({ root: SUB_ROOT, kids: RT.kids });
must(RT_H === 3 && RT_DEEP.join('') === 'gi', 'the rooted tree has height 3, reached at g and i');
must(FAM_PARENT === 'e' && FAM_SIBS.join('') === 'gi' && FAM_ANC.join('') === 'fec', 'family facts');
must(RT_LEAVES.join('') === 'bdgih' && SUB_V.join('') === 'abd', 'leaves and the subtree at a');
must(RT_E.every(([u, v]) => !RT_E.some(([x, y]) => ![u, v].some((w) => [x, y].includes(w)) && crossing(RT_FREE[u], RT_FREE[v], RT_FREE[x], RT_FREE[y]))), 'the free drawing has no crossings');

// try-tree
const TT_POS = { p: [-300, -130], q: [-120, -170], r: [-200, 60], s: [40, 120], t: [260, -60], u: [100, -170], w: [220, 160] };
const TT_V = Object.keys(TT_POS);
const TT_E = [['p', 'q'], ['q', 'r'], ['r', 'p'], ['r', 's'], ['s', 't'], ['u', 'w']];
const TT = shape(TT_V, TT_E);
const TT_CROSS = crossing(TT_POS.s, TT_POS.t, TT_POS.u, TT_POS.w);
must(TT.cyclic && TT.comps === 2 && TT_CROSS, 'the try graph has a cycle, two pieces and a crossing');
must(TT_E.length === TT_V.length - 1, 'the try graph has n - 1 edges');

// paths-leaves: two routes from u to v close a cycle
const UP_POS = { u: [-300, 0], x: [-170, 0], a: [-60, -85], b: [60, -85], y: [170, 0], d: [0, 85], v: [300, 0] };
const UP_P = ['u', 'x', 'a', 'b', 'y', 'v'];
const UP_Q = ['u', 'x', 'd', 'y', 'v'];
const UP_E = [...pathEdges(UP_P), ...pathEdges(UP_Q).filter(([a, b]) => !UP_P.some((w, i) => i && UP_P[i - 1] === a && w === b))];
const UP_SPLIT = 'x';
const UP_MEET = 'y';
const between = (p) => p.slice(p.indexOf(UP_SPLIT), p.indexOf(UP_MEET) + 1);
const UP_CYCLE = [...pathEdges(between(UP_P)), ...pathEdges(between(UP_Q))];
must(UP_P.findIndex((w, i) => w !== UP_Q[i]) - 1 === UP_P.indexOf(UP_SPLIT), 'the paths split at x');
must(shape(between(UP_P).concat(between(UP_Q)).filter((v, i, a) => a.indexOf(v) === i), UP_CYCLE).cyclic, 'the two pieces form a cycle');
const LT_POS = { m1: [-280, 40], m2: [-140, -40], m3: [0, 40], m4: [140, -40], m5: [280, 40], k1: [0, -110], k2: [-140, 120] };
const LT_V = Object.keys(LT_POS);
const LT_E = [['m1', 'm2'], ['m2', 'm3'], ['m3', 'm4'], ['m4', 'm5'], ['m3', 'k1'], ['m2', 'k2']];
const LT_LONG = longestPath(LT_V, LT_E);
const LT_LEAVES = LT_V.filter((v) => degOf(LT_E, v) === 1);
must(isTree(LT_V, LT_E), 'the leaf example is a tree');
must([LT_LONG[0], LT_LONG.at(-1)].every((v) => LT_LEAVES.includes(v)), 'a longest path ends in leaves');

// edge-count
const P_N = 5;
const P_V = Array.from({ length: P_N }, (_, i) => `p${i}`);
const P_E = pathEdges(P_V);
const P_POS = Object.fromEntries(P_V.map((v, i) => [v, [(i - (P_N - 1) / 2) * 90, 0]]));
const S_K = 4;
const S_LEAVES = Array.from({ length: S_K }, (_, i) => `s${i}`);
const S_V = ['hub', ...S_LEAVES];
const S_E = S_LEAVES.map((v) => ['hub', v]);
const S_POS = { hub: [0, 0], s0: [-110, -80], s1: [110, -80], s2: [-110, 80], s3: [110, 80] };
must(P_E.length === P_N - 1 && S_E.length === S_K && isTree(P_V, P_E) && isTree(S_V, S_E), 'path and star counts');
const IT = { root: 'r', kids: { r: ['s1', 's2'], s1: ['t1', 't2'], s2: ['t3'] } };
const IT_V = preorder(IT);
const IT_E = treeEdges(IT);
const IT_POS = layout(IT, 110, 100);
const IT_LEAF = leavesOf(IT).at(-1);
const IT_LEAF_PARENT = parentOf(IT)[IT_LEAF];
must(IT_E.length === IT_V.length - 1, 'the induction tree has n - 1 edges');
const FO_POS = {
  a1: [-300, -100], a2: [-380, 20], a3: [-220, 20], a4: [-380, 140],
  b1: [0, -100], b2: [0, 20], b3: [0, 140],
  c1: [300, -100], c2: [220, 40], c3: [380, 40],
};
const FO_V = Object.keys(FO_POS);
const FO_E = [['a1', 'a2'], ['a1', 'a3'], ['a2', 'a4'], ['b1', 'b2'], ['b2', 'b3'], ['c1', 'c2'], ['c1', 'c3']];
const FO = shape(FO_V, FO_E);
must(!FO.cyclic && FO_E.length === FO_V.length - FO.comps, 'forest: n - c edges');
const TR_POS = { t1: [-120, -60], t2: [80, -60], t3: [-20, 100], t4: [170, 120] };
const TR_V = Object.keys(TR_POS);
const TR_E = [['t1', 't2'], ['t2', 't3'], ['t3', 't1']];
const TR = shape(TR_V, TR_E);
must(TR_E.length === TR_V.length - 1 && TR.cyclic && TR.comps === 2, 'n - 1 edges, yet not a tree');

// game-tree: take 1 or 2 tokens, whoever takes the last token wins
const GAME_N = 3;
const TAKE = [1, 2];
function gameTree(n) {
  let k = 0;
  const kids = {};
  const tokens = {};
  const grow = (left) => {
    const id = `g${k++}`;
    tokens[id] = left;
    kids[id] = TAKE.filter((t) => t <= left).map((t) => grow(left - t));
    return id;
  };
  return { root: grow(n), kids, tokens };
}
const GT = gameTree(GAME_N);
const GT_V = preorder(GT);
const GT_E = treeEdges(GT);
const GT_POS = layout(GT, 130, 110);
const GT_X = 300;
const GT_Y = 310;
const GT_LEVEL = levelsOf(GT);
const GT_LEAVES = leavesOf(GT);
const GT_DIR = sideDir(GT, GT_POS);
const mover = (v) => (GT_LEVEL[v] % 2 === 0 ? 'A' : 'B');
const other = (p) => (p === 'A' ? 'B' : 'A');
/** Who wins from each position with best play (worked out children first: a post-order pass). */
const GT_WIN = {};
for (const v of postorder(GT)) {
  const ks = kidsOf(GT, v);
  GT_WIN[v] = !ks.length ? other(mover(v)) : ks.some((w) => GT_WIN[w] === mover(v)) ? mover(v) : other(mover(v));
}
const GT_TURN_LEVELS = [...new Set(GT_V.filter((v) => kidsOf(GT, v).length).map((v) => GT_LEVEL[v]))].sort();
const WIN_COLOR = { A: 'blue', B: 'red' };
must(GT_V.length === 7 && GT_LEAVES.length === 3 && GT_WIN[GT.root] === 'B', 'from 3 tokens the second player wins');

// blanks-count
const BC = { treeV: 12, treeE: 30, forestV: 20, forestC: 4, star: 6, path: 6, n: 9 };

// prefix-codes
const PC = { root: 'r', kids: { r: ['e', 'n1'], n1: ['t', 'n2'], n2: ['a', 's'] } };
const PC_V = preorder(PC);
const PC_LEAVES = leavesOf(PC);
const PC_E = treeEdges(PC).map(([p, c]) => [p, c, String(kidsOf(PC, p).indexOf(c))]);
const PC_LABELS = Object.fromEntries(PC_V.map((v) => [v, PC_LEAVES.includes(v) ? v : '']));
const PC_POS = layout(PC, 110, 100);
const PC_CODE = Object.fromEntries(PC_LEAVES.map((ch) => [ch, treePath(PC, PC.root, ch).slice(1).map((v, i, p) => String(kidsOf(PC, i ? p[i - 1] : PC.root).indexOf(v))).join('')]));
const encode = (word) => [...word].map((ch) => PC_CODE[ch]).join('');
function decode(bits) {
  const out = [];
  let v = PC.root;
  for (const b of bits) {
    v = kidsOf(PC, v)[Number(b)];
    if (!kidsOf(PC, v).length) (out.push(v), (v = PC.root));
  }
  return out.join('');
}
const PC_WORD = 'sea';
const PC_BITS = encode(PC_WORD);
const PC_TABLE = `\\begin{array}{c|c} \\text{char} & \\text{code} \\\\ \\hline ${PC_LEAVES.map((ch) => `${ch} & ${PC_CODE[ch]}`).join(' \\\\ ')} \\end{array}`;
const prefixFree = (codes) => codes.every((c, i) => codes.every((d, j) => i === j || !d.startsWith(c)));
must(prefixFree(Object.values(PC_CODE)), 'the code tree gives a prefix code');
must(PC_BITS === '1110110' && decode(PC_BITS) === PC_WORD, 'sea encodes to 1110110 and decodes back');
must(!prefixFree(['0', '01', '1']), 'the bad code is not prefix-free');

// traversals
const TV = { root: 'a', kids: { a: ['b', 'c', 'd'], b: ['e', 'f'], d: ['g', 'h'] } };
const TV_POS = layout(TV, 90, 110);
const TV_PRE = preorder(TV);
const TV_POST = postorder(TV);
const PRE_SRC = 'preorder(v):\n  visit(v)\n  for each child w:\n    preorder(w)';
const POST_SRC = 'postorder(v):\n  for each child w:\n    postorder(w)\n  visit(v)';
const IN_SRC = 'inorder(v):\n  inorder(left(v))\n  visit(v)\n  inorder(right(v))';
must(TV_PRE.join('') === 'abefcdgh' && TV_POST.join('') === 'efbcghda', 'traversal orders');

// inorder: (x + 3) × (y − 1)
const EX = { root: 'm', kids: { m: ['p', 'n'], p: ['x', 'k3'], n: ['y', 'k1'] } };
const EX_TOK = { m: '\\times', p: '+', n: '-', x: 'x', k3: '3', y: 'y', k1: '1' };
const EX_POS = layout(EX, 110, 110);
const EX_DIR = sideDir(EX, EX_POS);
const EX_ENV = { x: 2, y: 5 };
const OPS = { m: (a, b) => a * b, p: (a, b) => a + b, n: (a, b) => a - b };
const EX_VAL = {};
for (const v of postorder(EX)) {
  const ks = kidsOf(EX, v);
  EX_VAL[v] = ks.length ? OPS[v](EX_VAL[ks[0]], EX_VAL[ks[1]]) : v in EX_ENV ? EX_ENV[v] : Number(EX_TOK[v]);
}
const toks = (order) => order.map((v) => EX_TOK[v]);
const EX_IN = toks(inorder(EX));
const EX_PRE = toks(preorder(EX));
const EX_POST = toks(postorder(EX));
const flatVal = 2 + 3 * 5 - 1;
must(EX_VAL.m === (EX_ENV.x + 3) * (EX_ENV.y - 1) && EX_VAL.m === 20, 'the expression tree evaluates to 20');
must(EX_IN.join(' ') === 'x + 3 \\times y - 1' && flatVal !== EX_VAL.m, 'in-order loses the grouping');

// wo-traversal
const LETTERS = 'abcdefghij';
/** Relabel a tree a, b, c, … in level order, left to right. */
function relabel(T) {
  const name = {};
  const queue = [T.root];
  for (let i = 0; i < queue.length; i++) {
    name[queue[i]] = LETTERS[i];
    queue.push(...kidsOf(T, queue[i]));
  }
  const kids = {};
  for (const v of queue) if (kidsOf(T, v).length) kids[name[v]] = kidsOf(T, v).map((w) => name[w]);
  return { root: name[T.root], kids };
}
const seqAccept = (xs) => [', ', ',', ' ', ''].map((sep) => xs.join(sep));
function travItem(T) {
  const post = postorder(T);
  const pre = preorder(T);
  const root = T.root;
  const rootKids = kidsOf(T, root);
  const pos = layout(T, 150, 130);
  return {
    prompt: 'The figure shows a rooted tree with root $a$; the children of each vertex are ordered left to right as drawn.\n\nList the vertices in the order a **post-order** traversal visits them, separated by commas.',
    answer: { type: 'text', accept: seqAccept(post) },
    hints: [
      'Post-order visits a vertex only after it has visited every vertex below it, so the root comes last.',
      `Handle the subtrees of $${root}$ one at a time, left to right: first everything in the subtree of $${rootKids[0]}$, ending with $${rootKids[0]}$ itself.`,
    ],
    solution: [
      `The subtrees of the root, in order: ${rootKids.map((w) => `$${w}$ gives $${list(postorder(T, w))}$`).join('; ')}. The root $${root}$ comes last.`,
      `Post-order: $${list(post)}$.`,
      `For comparison, pre-order visits each vertex before its subtree: $${list(pre)}$.`,
    ],
    figure(s) {
      s.graph({ x: 480, y: 300, nodes: pos, edges: treeEdges(T), nodeR: 46, size: 54 });
    },
  };
}
const TRAV_FIXED = { root: 'a', kids: { a: ['b', 'c'], b: ['d', 'e', 'f'], c: ['g'], g: ['h'] } };
function randomTree(rand) {
  for (let tries = 0; tries < 200; tries++) {
    const n = rand.int(7, 8);
    const kids = { 0: [] };
    const depth = { 0: 0 };
    for (let k = 1; k < n; k++) {
      const open = Object.keys(kids).filter((v) => kids[v].length < 3 && depth[v] < 3);
      const p = rand.pick(open);
      kids[p].push(String(k));
      kids[k] = [];
      depth[k] = depth[p] + 1;
    }
    const T = relabel({ root: '0', kids });
    const h = heightOf(T);
    const nl = leavesOf(T).length;
    if (h >= 2 && h <= 3 && nl >= 3 && nl <= 5 && kidsOf(T, T.root).length >= 2) return T;
  }
  return TRAV_FIXED;
}
must(postorder(TRAV_FIXED).join('') === 'defbhgca', 'the fixed post-order');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.ink, anchor: [0, 0.5], align: 'left', width: 340, visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const hide = (...ms) => Promise.all(ms.map((m) => m.fadeOut()));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const codeAt = (s, src, x, y) => s.code(src, { lang: 'plain', x, y, size: 30, visible: false });
const rtGraph = (s, visible = true) => s.graph({ x: RT_X, y: RT_Y, nodes: RT_POS, edges: RT_E, visible });

// ---------------------------------------------------------------- lecture

export default {
  id: 'trees',
  title: 'Trees',
  goals: [
    'Decide whether a graph is a tree (connected and acyclic), and tell free trees from rooted trees',
    'Use rooted-tree vocabulary: root, level, height, parent, child, sibling, ancestor, descendant, leaf, subtree',
    'Prove and apply the facts about trees: unique paths, at least two leaves, $n - 1$ edges, and $n - c$ edges in a forest',
    'Read game trees and prefix-code trees, and list the vertices of a tree in pre-order, post-order and in-order',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'what-is-tree',
      title: 'Folders form a tree',
      scene(s) {
        const g = s.graph({ x: FS_X, y: FS_Y, nodes: FS_POS, labels: FS_LABELS, edges: FS_E, nodeR: 34, visible: false });
        const card = s.defCard({ x: 735, y: 150, width: 360, body: 'A **tree** is a graph that is *connected* and *acyclic*: there is no cycle anywhere in it.', visible: false });
        const cyc = note(s, 'One extra edge closes a **cycle**: not a tree.', 565, 370, { width: 350 });
        const cut = note(s, 'Cut one edge and the graph splits in two: **not connected**, not a tree.', 565, 390, { width: 350 });
        return { g, card, cyc, cut };
      },
      steps: [
        {
          say: 'On a disk, every file and folder lives inside exactly one folder. Draw a vertex for each one, and an edge to the folder that holds it.',
          do: (s, o) => o.g.build({ gap: 90, edgeGap: 90 }),
        },
        {
          say: 'Every vertex can be reached from the top folder, so the graph is connected, and there is no way to go around in a loop. A connected graph with no cycles is a tree.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Add one more edge, say a link from the web folder to the app folder, and a cycle appears. The graph is no longer a tree.',
          do: async (s, o) => {
            await o.g.addEdge(...FS_EXTRA, { color: 'red' });
            await s.all(o.g.highlightEdges(FS_CYCLE, 'red'), show(o.cyc));
          },
        },
        {
          say: 'Take that link away, and cut the edge from the top folder down to the source folder instead. Now the graph falls into two pieces, so again it is not a tree.',
          do: async (s, o) => {
            await s.all(o.g.removeEdge(...FS_EXTRA), o.g.clear(), o.cyc.fadeOut());
            await o.g.removeEdge(...FS_CUT);
            await s.all(o.g.highlightNodes(FS_PIECE, 'orange'), o.g.highlightNodes(FS_REST, 'blue'), show(o.cut));
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'rooted',
      title: 'Free trees and rooted trees',
      scene(s) {
        const g = s.graph({ x: RT_X, y: RT_Y, nodes: RT_FREE, edges: RT_E, visible: false });
        const root = note(s, 'Choose a **root**, and hang the tree from it.', 595, 130, { width: 320 });
        const level = note(s, 'The **level** of $v$ is its distance from the root: the number of edges on the shortest path.', 595, 290, { width: 320 });
        const height = tl(s, `\\text{height} = ${RT_H}`, 595, 450, { color: C.orange });
        return { g, root, level, height };
      },
      steps: [
        {
          say: 'This is a free tree: no vertex is special, and the drawing can sprawl any way you like. Only the vertices and edges matter.',
          do: (s, o) => o.g.build({ gap: 80, edgeGap: 80 }),
        },
        {
          say: 'To make it a rooted tree, choose one vertex as the root, here $c${c}. Then redraw it hanging from the root: $c${c} on top, its neighbors one row down, their other neighbors below that.',
          do: async (s, o) => {
            await o.g.highlightNodes(RT.root, 'blue');
            await o.g.moveNodes(RT_POS, { duration: 1600 });
            await show(o.root);
          },
        },
        {
          say: 'The level of a vertex is its distance from the root, the number of edges on the shortest path to $c${c}. The root is the only vertex at level zero.',
          do: async (s, o) => {
            await show(o.level);
            await s.stagger(RT_V.map((v) => () => o.g.note(v, String(RT_LEVEL[v]), { color: 'orange', dir: RT_DIR(v) })), 150);
          },
        },
        {
          say: 'The height of a rooted tree is its largest level. Here $g${g} and $i${i} sit at level three, so the height is three.',
          do: async (s, o) => {
            await o.g.highlightNodes(RT_DEEP, 'orange');
            await o.height.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'family',
      title: 'Parents, children and leaves',
      scene(s) {
        const g = rtGraph(s);
        g.highlightNodes(RT.root, 'blue');
        const at = (str) => note(s, str, 595, 300, { width: 320 });
        const texts = [
          at(`$${FAM_PARENT}$ is the **parent** of $${FAM_CHILD}$, and $${FAM_CHILD}$ is a **child** of $${FAM_PARENT}$. $${FAM_SIBS.join('$ and $')}$ share a parent: they are **siblings**.`),
          at(`The **ancestors** of $${FAM_DEEP}$ are $${list(FAM_ANC)}$, the vertices on its path up to the root. $${FAM_DEEP}$ is a **descendant** of each of them.`),
          at(`**Leaves** have no children: $${list(RT_LEAVES)}$. The others, $${list(RT_INTERNAL)}$, are **internal**.`),
          at(`The **subtree** rooted at $${SUB_ROOT}$: $${SUB_ROOT}$, its descendants $${list(SUB_V.slice(1))}$, and the edges between them.`),
        ];
        return { g, texts };
      },
      steps: [
        {
          say: 'Walk up from $f${f} toward the root. The first vertex you reach, $e${e}, is the parent of $f${f}, and $f${f} is a child of $e${e}. Children of the same parent, like $g${g} and $i${i}, are siblings.',
          do: async (s, o) => {
            await s.all(o.g.highlightNodes(FAM_PARENT, 'teal'), o.g.highlightNodes(FAM_CHILD, 'orange'), o.g.highlightEdges([[FAM_PARENT, FAM_CHILD]], 'orange'), show(o.texts[0]));
            await o.g.highlightNodes(FAM_SIBS, 'yellow');
          },
        },
        {
          say: 'Every vertex on the way up from $g${g} to the root is an ancestor of $g${g}: that is $f${f}, $e${e} and $c${c}. Turned around, $g${g} is a descendant of each of them.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.texts[0].fadeOut());
            await s.all(o.g.highlightNodes(FAM_DEEP, 'orange'), o.g.highlightNodes(FAM_ANC, 'teal'), o.g.highlightEdges(pathEdges([FAM_DEEP, ...FAM_ANC]), 'teal'), show(o.texts[1]));
          },
        },
        {
          say: `A vertex with no children is a leaf: here ${spoken(RT_LEAVES)}. A vertex with at least one child is an internal vertex.`,
          do: async (s, o) => {
            await s.all(o.g.clear(), o.texts[1].fadeOut());
            await s.all(o.g.highlightNodes(RT_LEAVES, 'green'), o.g.highlightNodes(RT_INTERNAL, 'blue'), show(o.texts[2]));
          },
        },
        {
          say: 'The subtree rooted at $a${a} is $a${a} together with all of its descendants, and the edges among them. It is a rooted tree in its own right, with root $a${a}.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.texts[2].fadeOut());
            await s.all(o.g.highlightNodes(SUB_V, 'purple'), o.g.highlightEdges(SUB_E, 'purple'), show(o.texts[3]));
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-tree',
      kind: 'try',
      title: 'Is it a tree?',
      say: 'Your turn. Check both conditions, and do not trust the drawing.',
      prompt: 'Is the graph in the figure a tree? Select **every** statement that is true.',
      figure(s) {
        s.graph({ x: 480, y: 300, nodes: TT_POS, edges: TT_E, nodeR: 46, size: 54 });
      },
      answer: { type: 'multi', value: ['b', 'c'] },
      choices: [
        { id: 'a', label: 'It is a tree', why: 'A tree must be connected and have no cycle. Look for a closed loop, and for a vertex you cannot reach from $p$.' },
        { id: 'b', label: 'It contains a cycle', why: 'Yes: $p, q, r$ form a triangle, a cycle of length $3$.' },
        { id: 'c', label: 'It is not connected', why: 'Yes: no path joins $u$ or $w$ to $p$, so the graph is in two pieces.' },
        { id: 'd', label: 'Two of its edges cross, so it is not a tree', why: 'A crossing belongs to the drawing, not the graph: it is not a vertex, and redrawing could remove it.' },
      ],
      hint: 'A tree is connected and has no cycle. Test each condition separately.',
      solution: [
        'Not a tree, for two separate reasons. The edges $\\{p, q\\}$, $\\{q, r\\}$, $\\{r, p\\}$ form a cycle, and the vertices $u$ and $w$ are joined to each other but to nothing else, so the graph is not connected.',
        `The crossing of $\\{s, t\\}$ and $\\{u, w\\}$ is not a vertex and says nothing either way. Notice too that the graph has $${TT_V.length}$ vertices and $${TT_E.length}$ edges: having one edge fewer than vertices does not make a graph a tree.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'paths-leaves',
      title: 'One path, two leaves',
      scene(s) {
        const g = s.graph({ x: 480, y: 190, nodes: UP_POS, edges: UP_E, visible: false });
        const split = tc(s, `\\text{split at } ${UP_SPLIT}, \\ \\text{meet again at } ${UP_MEET}`, 480, 350, { size: 32 });
        const card = s.defCard({ kind: 'theorem', y: 475, width: 820, body: 'In a tree there is **exactly one** path between any two vertices.', visible: false });
        const stamp = s.stamp('cycle', { x: 480, y: 190, color: 'red', size: 30 });
        const lt = s.graph({ x: 480, y: 210, nodes: LT_POS, labels: blank(LT_V), edges: LT_E, visible: false });
        const leafDef = tc(s, '\\text{leaf of a free tree: a vertex of degree } 1', 480, 400, { size: 30, color: C.green });
        const card2 = s.defCard({ kind: 'theorem', y: 495, width: 820, body: 'Every tree with at least two vertices has **at least two leaves**.', visible: false });
        return { g, split, card, stamp, lt, leafDef, card2 };
      },
      steps: [
        {
          say: 'In a tree, any two vertices are joined by exactly one path. Connected gives at least one path; the work is to show there cannot be two.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Suppose two different paths run from $u${u} to $v${v}. Follow both from $u${u} until they first split, at $x${x}, and then until they first meet again, at $y${y}.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 70 });
            await s.all(o.g.highlightEdges(pathEdges(UP_P), 'blue'), o.g.highlightNodes(UP_P, 'blue'));
            await s.all(o.g.highlightEdges(pathEdges(between(UP_Q)), 'orange'), o.g.highlightNodes(UP_Q.filter((v) => !UP_P.includes(v)), 'orange'));
            await s.all(o.g.highlightNodes([UP_SPLIT, UP_MEET], 'yellow'), o.split.write());
          },
        },
        {
          say: 'Between $x${x} and $y${y} the two pieces share only their ends, so together they form a cycle. A tree has no cycle, so two different paths can never exist in a tree.',
          do: async (s, o) => {
            await o.g.highlightEdges(UP_CYCLE, 'red');
            await o.stamp.slam();
          },
        },
        {
          say: 'In a free tree, a leaf is a vertex of degree one. Take a longest path: each end is a leaf, because another neighbor would either stretch the path or close a cycle. So every tree with two or more vertices has at least two leaves.',
          do: async (s, o) => {
            await hide(o.g, o.split, o.card, o.stamp);
            await o.lt.build({ gap: 60, edgeGap: 60 });
            await s.all(o.lt.highlightEdges(pathEdges(LT_LONG), 'blue'), o.lt.highlightNodes(LT_LONG, 'blue'));
            await s.all(o.lt.highlightNodes([LT_LONG[0], LT_LONG.at(-1)], 'green'), o.leafDef.write());
            await o.card2.reveal();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'edge-count',
      title: 'Counting edges',
      scene(s) {
        const p = s.graph({ x: 250, y: 165, nodes: P_POS, labels: blank(P_V), edges: P_E, nodeR: 26, visible: false });
        const st = s.graph({ x: 720, y: 165, nodes: S_POS, labels: blank(S_V), edges: S_E, nodeR: 26, visible: false });
        const pName = tc(s, `P_${P_N}: \\ ${P_N} \\text{ vertices}, \\ ${P_E.length} \\text{ edges}`, 250, 310, { size: 32 });
        const sName = tc(s, `S_${S_K}: \\ ${S_V.length} \\text{ vertices}, \\ ${S_E.length} \\text{ edges}`, 720, 310, { size: 32 });
        const gen = tc(s, 'P_n: \\ n - 1 \\text{ edges} \\qquad S_k: \\ k + 1 \\text{ vertices}, \\ k \\text{ edges}', 480, 420, { size: 32, color: C.blue });
        const card = s.defCard({ kind: 'theorem', y: 95, width: 820, body: 'A tree with $n$ vertices has exactly $n - 1$ edges.', visible: false });
        const it = s.graph({ x: 280, y: 370, nodes: IT_POS, labels: blank(IT_V), edges: IT_E, visible: false });
        const tally = tl(s, `n = ${IT_V.length}, \\ \\ |E| = ${IT_E.length}`, 570, 290);
        const step = note(s, 'Remove a leaf and its one edge: what is left is still a tree.', 570, 400, { width: 350 });
        const fo = s.graph({ x: 480, y: 250, nodes: FO_POS, labels: blank(FO_V), edges: FO_E, nodeR: 26, visible: false });
        const foDef = note(s, 'A **forest** has no cycles but need not be connected: each piece is a tree.', 70, 455, { width: 820 });
        const foCount = tc(s, `|E| = n - c = ${FO_V.length} - ${FO.comps} = ${FO_E.length}`, 480, 530, { color: C.orange });
        const tr = s.graph({ x: 280, y: 300, nodes: TR_POS, labels: blank(TR_V), edges: TR_E, visible: false });
        const trCount = tl(s, `n = ${TR_V.length}, \\ \\ |E| = ${TR_E.length} = n - 1`, 530, 190, { size: 30 });
        const trNo = note(s, 'But a cycle and a lonely vertex: **not a tree**.', 530, 290, { width: 380, color: C.red });
        const trYes = note(s, 'Connected **and** $n - 1$ edges: always a tree.', 530, 410, { width: 380, color: C.green });
        return { p, st, pName, sName, gen, card, it, tally, step, fo, foDef, foCount, tr, trCount, trNo, trYes };
      },
      steps: [
        {
          say: 'The path $P_n${P n} has $n${n} vertices in a row and $n - 1${n minus one} edges. The star $S_k${S k} joins one center to $k${k} others, so it has $k + 1${k plus one} vertices and $k${k} edges: again one edge fewer than vertices.',
          do: async (s, o) => {
            await s.all(o.p.build({ gap: 60, edgeGap: 60 }), o.st.build({ gap: 60, edgeGap: 60 }));
            await s.all(o.pName.write(), o.sName.write());
            await o.gen.write();
          },
        },
        {
          say: 'Every tree works that way. By induction on $n${n}: remove a leaf and its one edge, and what remains is a tree on $n - 1${n minus one} vertices, with $n - 2${n minus two} edges by hypothesis. Put the leaf back for $n - 1${n minus one} edges.',
          do: async (s, o) => {
            await hide(o.p, o.st, o.pName, o.sName, o.gen);
            await o.card.reveal();
            await s.all(show(o.it), show(o.tally));
            await s.all(o.it.highlightNodes(IT_LEAF, 'red'), show(o.step));
            await s.all(o.it.removeNode(IT_LEAF), o.tally.swap(`n = ${IT_V.length - 1}, \\ \\ |E| = ${IT_E.length - 1}`));
            await s.wait(500);
            await o.it.addNode(IT_LEAF, IT_POS[IT_LEAF], { label: '', color: 'green' });
            await s.all(o.it.addEdge(IT_LEAF_PARENT, IT_LEAF, { color: 'green' }), o.tally.swap(`n = ${IT_V.length}, \\ \\ |E| = ${IT_E.length}`));
          },
        },
        {
          say: 'A forest is a graph with no cycles that need not be connected; each piece is a tree. With $n${n} vertices in $c${c} pieces, each piece has one edge fewer than vertices, so the forest has $n - c${n minus c} edges.',
          do: async (s, o) => {
            await hide(o.card, o.it, o.tally, o.step);
            await o.fo.build({ gap: 50, edgeGap: 60 });
            await show(o.foDef);
            await o.foCount.write();
          },
        },
        {
          say: 'The count alone does not make a tree. This graph has four vertices and three edges, but a triangle and a lonely vertex; a graph that is connected and has $n - 1${n minus one} edges, though, is always a tree.',
          do: async (s, o) => {
            await hide(o.fo, o.foDef, o.foCount);
            await s.all(o.tr.build({ gap: 50, edgeGap: 60 }), o.trCount.write());
            await s.all(o.tr.highlightEdges(TR_E, 'red'), show(o.trNo));
            await show(o.trYes);
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'game-tree',
      title: 'Game trees',
      scene(s) {
        const g = s.graph({ x: GT_X, y: GT_Y, nodes: GT_POS, labels: Object.fromEntries(GT_V.map((v) => [v, String(GT.tokens[v])])), edges: GT_E, visible: false });
        const ys = [...new Set(Object.values(GT_POS).map((p) => p[1]))].sort((a, b) => a - b);
        const turns = GT_TURN_LEVELS.map((L) => tc(s, `\\text{${L % 2 ? 'B' : 'A'}}`, 75, GT_Y + ys[L], { size: 32, color: L % 2 ? C.red : C.blue }));
        const rules = note(s, `A pile of ${GAME_N} tokens. Each turn takes 1 or 2; whoever takes the **last** token wins.`, 570, 120, { width: 350 });
        const mean = note(s, 'Vertex: a position. Children: one move away. Leaf: game over.', 570, 290, { width: 350 });
        const result = note(s, `From ${GAME_N} tokens, **${GT_WIN[GT.root]} wins** with best play.`, 570, 450, { width: 350, color: C.red });
        return { g, turns, rules, mean, result };
      },
      steps: [
        {
          say: 'Two programs play a tiny game. There is a pile of three tokens; each turn a player takes one or two, and whoever takes the last token wins.',
          do: async (s, o) => {
            await show(o.rules);
            await o.g.build({ gap: 120, edgeGap: 90 });
          },
        },
        {
          say: 'A game tree shows every way the game can go. Each vertex is a position, its children are the positions one move away, and the levels alternate between player A and player B; a leaf is a finished game.',
          do: async (s, o) => {
            await s.all(...o.turns.map(show), show(o.mean));
            await o.g.highlightNodes(GT_LEAVES, 'muted');
          },
        },
        {
          say: 'Mark each leaf with its winner, then work upward: the player to move picks a child that wins for them, if there is one. Whatever A takes first, B wins.',
          do: async (s, o) => {
            await o.g.clear();
            for (const v of postorder(GT)) {
              const dir = kidsOf(GT, v).length ? GT_DIR(v) : [0, 1];
              await s.all(o.g.note(v, `\\text{${GT_WIN[v]}}`, { color: WIN_COLOR[GT_WIN[v]], dir }), o.g.highlightNodes(v, WIN_COLOR[GT_WIN[v]]));
              await s.wait(200);
            }
            await show(o.result);
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-count',
      kind: 'blanks',
      title: 'Count with trees',
      say: 'Your turn. Every answer follows from the edge count of trees and forests.',
      prompt: 'Fill in each blank. For the last two, pick the right statement.',
      lines: [
        [`\\text{a tree with ${BC.treeV} vertices has }`, { id: 'tv', answer: { type: 'number', value: String(BC.treeV - 1) } }, '\\text{ edges}'],
        [`\\text{a tree with ${BC.treeE} edges has }`, { id: 'te', answer: { type: 'number', value: String(BC.treeE + 1) } }, '\\text{ vertices}'],
        [`\\text{a forest of ${BC.forestC} trees on ${BC.forestV} vertices: } |E| = `, { id: 'fe', answer: { type: 'number', value: String(BC.forestV - BC.forestC) } }],
        [`S_${BC.star} \\text{ has }`, { id: 'sl', answer: { type: 'number', value: String(BC.star) } }, `\\text{ leaves; } \\ P_${BC.path} \\text{ has }`, { id: 'pl', answer: { type: 'number', value: '2' } }, '\\text{ leaves}'],
        [`\\text{connected, ${BC.n} vertices, ${BC.n - 1} edges: }`, { id: 'ce', chips: ['\\text{always a tree}', '\\text{sometimes a tree}', '\\text{never a tree}'], answer: '\\text{always a tree}' }],
        [`\\text{${BC.n} vertices, ${BC.n - 1} edges, 2 pieces: }`, { id: 'cy', chips: ['\\text{has a cycle}', '\\text{has no cycle}'], answer: '\\text{has a cycle}' }],
      ],
      solution: [
        `A tree on $n$ vertices has $n - 1$ edges: $${BC.treeV} - 1 = ${BC.treeV - 1}$ edges, and $${BC.treeE}$ edges means $${BC.treeE + 1}$ vertices.`,
        `A forest with $c$ trees has $n - c$ edges: $${BC.forestV} - ${BC.forestC} = ${BC.forestV - BC.forestC}$.`,
        `$S_${BC.star}$ is a center joined to $${BC.star}$ others, all leaves; $P_${BC.path}$ has exactly two leaves, its ends.`,
        `A connected graph on $n$ vertices with $n - 1$ edges is always a tree. With $${BC.n - 1}$ edges but $2$ pieces, an acyclic graph would be a forest with only $${BC.n} - 2 = ${BC.n - 2}$ edges, so the extra edge must close a cycle.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'prefix-codes',
      title: 'Prefix codes',
      scene(s) {
        const g = s.graph({ x: 270, y: 300, nodes: PC_POS, labels: PC_LABELS, edges: PC_E, visible: false });
        const table = tc(s, PC_TABLE, 740, 170, { size: 34 });
        const pre = note(s, 'No code is the start of another: a **prefix code**.', 570, 340, { width: 350, color: C.green });
        const bad = note(s, 'Without that: if $a = 0$, $b = 01$, $c = 1$, then $01$ is $b$ or $ac$.', 570, 450, { width: 350, color: C.red });
        const bits = tc(s, `${PC_BITS}`, 740, 400, { size: 40 });
        return { g, table, pre, bad, bits };
      },
      steps: [
        {
          say: 'To store text in fewer bits, give common characters short codes. Put the characters at the leaves of a tree, label every left edge zero and every right edge one, and read a code off the path from the root.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 80 });
            await o.table.write();
          },
        },
        {
          say: 'Characters sit only at leaves, so no code is the start of another code: that is a prefix code. Without it decoding is ambiguous: with codes $0${zero}, $01${zero one} and $1${one}, the bits $01${zero one} could mean two different strings.',
          do: async (s, o) => {
            await show(o.pre);
            await show(o.bad);
          },
        },
        {
          say: 'To decode, follow the bits down from the root, and at a leaf write the character and jump back to the root. One pass turns $1110110${one one one zero one one zero} into sea.',
          do: async (s, o) => {
            await hide(o.pre, o.bad);
            await show(o.bits);
            let k = 0;
            const done = [];
            for (const ch of PC_WORD) {
              const code = PC_CODE[ch];
              const path = treePath(PC, PC.root, ch);
              await o.g.clear();
              await o.g.walk(path, { color: 'teal', gap: 120 });
              done.push(`\\col{teal}{${code}}`);
              k += code.length;
              await o.bits.swap(`${done.join('\\,')}${k < PC_BITS.length ? `\\,${PC_BITS.slice(k)}` : ''} \\to \\text{${PC_WORD.slice(0, done.length)}}`, { duration: 300 });
            }
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'traversals',
      title: 'Pre-order and post-order',
      scene(s) {
        const g = s.graph({ x: 250, y: 210, nodes: TV_POS, edges: treeEdges(TV), visible: false });
        const pre = codeAt(s, PRE_SRC, 700, 200);
        const post = codeAt(s, POST_SRC, 700, 200);
        const preOut = tl(s, '\\text{pre-order: }', 70, 440);
        const postOut = tl(s, '\\text{post-order: }', 70, 520);
        return { g, pre, post, preOut, postOut };
      },
      steps: [
        {
          say: 'A traversal visits every vertex of a rooted tree once, with the children of each vertex taken left to right. In a pre-order traversal, each vertex is visited before the subtrees of its children.',
          do: async (s, o) => {
            await o.g.build({ gap: 60, edgeGap: 60 });
            await show(o.pre);
          },
        },
        {
          say: 'Start at the root: visit $a${a}, then traverse the whole subtree of $b${b}, then $c${c}, then the subtree of $d${d}. Printing each vertex as it is visited gives an outline, like a table of contents.',
          do: async (s, o) => {
            await show(o.preOut);
            for (const [k, v] of TV_PRE.entries()) {
              await s.all(o.g.highlightNodes(v, 'yellow'), o.preOut.swap(`\\text{pre-order: } ${list(TV_PRE.slice(0, k + 1))}`, { duration: 250 }));
            }
          },
        },
        {
          say: 'Post-order moves one line: first traverse the subtree of every child, then visit the vertex itself. So every vertex comes after all of its descendants.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.pre.fadeOut());
            await show(o.post);
          },
        },
        {
          say: 'Here that is $e${e}, $f${f}, $b${b}, $c${c}, $g${g}, $h${h}, $d${d} and finally $a${a}. It suits jobs that need the children first, like adding up the sizes of everything inside a folder.',
          do: async (s, o) => {
            await show(o.postOut);
            for (const [k, v] of TV_POST.entries()) {
              await s.all(o.g.highlightNodes(v, 'orange'), o.postOut.swap(`\\text{post-order: } ${list(TV_POST.slice(0, k + 1))}`, { duration: 250 }));
            }
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'inorder',
      title: 'Expression trees and in-order',
      scene(s) {
        const g = s.graph({ x: 260, y: 205, nodes: EX_POS, labels: EX_TOK, edges: treeEdges(EX), visible: false });
        const expr = tc(s, '(x + 3) \\times (y - 1)', 700, 200, { size: 40 });
        const code = codeAt(s, IN_SRC, 700, 200);
        const inOut = tl(s, `\\text{in-order: } ${EX_IN.join(' ')}`, 70, 422);
        const paren = tl(s, '\\text{needs parentheses}', 600, 422, { size: 30, color: C.red });
        const preOut = tl(s, `\\text{pre-order: } ${EX_PRE.join('\\ ')}`, 70, 482);
        const postOut = tl(s, `\\text{post-order: } ${EX_POST.join('\\ ')}`, 70, 542);
        const vals = tl(s, `x = ${EX_ENV.x}, \\ y = ${EX_ENV.y}`, 600, 542, { size: 32, color: C.orange });
        return { g, expr, code, inOut, paren, preOut, postOut, vals };
      },
      steps: [
        {
          say: 'In a binary tree each vertex has at most a left child and a right child. An arithmetic expression is one: operators at the internal vertices, numbers and variables at the leaves.',
          do: async (s, o) => {
            await o.expr.write();
            await o.g.build({ gap: 70, edgeGap: 70 });
          },
        },
        {
          say: 'An in-order traversal visits the left subtree, then the vertex, then the right subtree. It reads off the usual infix form, but without parentheses that means a different expression, so each subtree must be wrapped in parentheses.',
          do: async (s, o) => {
            await o.expr.fadeOut();
            await show(o.code);
            const order = inorder(EX);
            for (const v of order) await o.g.highlightNodes(v, 'yellow');
            await o.inOut.write();
            await show(o.paren);
          },
        },
        {
          say: 'Pre-order puts each operator before its operands, and post-order puts it after them. The postfix form needs no parentheses at all, and a stack machine evaluates it directly.',
          do: async (s, o) => {
            await o.g.clear();
            await o.preOut.write();
            await o.postOut.write();
          },
        },
        {
          say: 'Evaluating is a post-order pass. With $x = 2${x equal to two} and $y = 5${y equal to five}, each operator waits for both operands: five times four is twenty.',
          do: async (s, o) => {
            await show(o.vals);
            for (const v of postorder(EX)) {
              const dir = kidsOf(EX, v).length ? EX_DIR(v) : [0, 1];
              await s.all(o.g.note(v, String(EX_VAL[v]), { color: 'orange', dir }), o.g.highlightNodes(v, 'orange'));
              await s.wait(150);
            }
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-traversal',
      kind: 'workout',
      title: 'Post-order by hand',
      say: 'Grab paper. Finish each subtree before you write down its root.',
      ...travItem(TRAV_FIXED),
      generate(rand) {
        return travItem(randomTree(rand));
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-trees',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain why every tree with $n$ vertices has exactly $n - 1$ edges. Then explain when you would use a pre-order traversal and when a post-order traversal.',
      points: [
        'Every tree with at least two vertices has a leaf (the end of a longest path), and a leaf has exactly one edge.',
        'Removing a leaf and its edge leaves a tree on $n - 1$ vertices, which by induction has $n - 2$ edges; adding the leaf back gives $n - 1$. The base case is one vertex and no edges.',
        'Pre-order handles a vertex before its descendants: printing an outline, or copying a tree top-down.',
        'Post-order handles a vertex after all its descendants: anything that needs the children first, like folder sizes, evaluating an expression, or working out the winner in a game tree.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A tree is connected and has no cycles: exactly one path joins any two vertices.', 85),
          recapItem(s, '• A rooted tree has levels and a height, parents and children, ancestors, descendants, leaves and subtrees.', 185),
          recapItem(s, '• $n$ vertices means $n - 1$ edges; a forest with $c$ trees has $n - c$; two or more vertices give at least two leaves.', 295),
          recapItem(s, '• Game trees and prefix codes; pre-order, post-order and in-order traversals.', 400),
          recapItem(s, 'Next: spanning trees inside larger graphs.', 495, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A tree is a connected graph with no cycles, so exactly one path joins any two of its vertices.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Choosing a root gives levels and a height, and the family words: parent, child, ancestor, descendant, leaf and subtree.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A tree on $n${n} vertices has $n - 1${n minus one} edges, a forest with $c${c} trees has $n - c${n minus c}, and every tree with two or more vertices has at least two leaves.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Trees lay out games and codes, and traversals visit their vertices in pre-order, post-order or in-order.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: finding a tree that reaches every vertex of a bigger graph, a spanning tree.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
