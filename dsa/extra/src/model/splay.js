/**
 * Splay trees: model and frame builders (no DOM). Every figure and quiz answer in the splay chapter comes
 * from here.
 *
 * A tree is its root node or null; a node is { key, left, right } (plain data, never mutated: every
 * operation works on a copy). Keys are distinct numbers. The case figures also use stand-in nodes
 * { tri: 'T1' } for whole subtrees and { key, label: 'x' } for named nodes.
 *
 *   bst(keys)                   a plain binary search tree from inserting keys in order, no splaying
 *   keysOf(tree), size(tree), height(tree), depthOf(tree, key)
 *   potential(tree)             sum over all nodes v of log2 size(v), the potential of the analysis
 *   search(tree, key)           { tree, frames, steps, found, splayed, depth, rotations }
 *   insert(tree, key)           { tree, frames, steps, splayed, depth, rotations }
 *   remove(tree, key)           { tree, frames, steps, found, removed, splayed, depth, rotations }
 *   splayFrame(tree, opts)      one frame: the tree
 *   caseFrames(kind)            one splay step on the textbook picture (x, y, z and subtrees T1..T4),
 *                               shown as its rotations; kind 'zigzig' | 'zigzag' | 'zig'
 *   heroFrames()                looping home figure
 *   itemId(node)                the item id a node is drawn with
 *   OPERATIONS                  { search, insert, remove }, by name
 *   opFrames(preset)            run one of OPS on its starting tree: the operation's result
 *   CASE_TREES, BASE_KEYS, OPS  the lesson's examples (OPS: { label, keys, op, key }; keys build a plain BST)
 *
 * Follows Goodrich & Tamassia. splay(x) repeats, until x is the root: zig-zig when x and its parent y are
 * both left children or both right children (y rotates over z, then x over y: x takes z's place, y becomes a
 * child of x and z a child of y); zig-zag when one is a left child and the other a right child (x takes z's
 * place with y and z as its children); zig when y is the root (one rotation). Which node is splayed: search
 * splays the node with the key, or, if the key is missing, the last node the search reached; insert splays
 * the new node; remove splays the parent of the node that was taken out (a node with two children is
 * replaced by its inorder successor, as in the Trees compartment, so then the successor's node is taken
 * out). steps: one entry per splay step { kind, x, y, z }.
 *
 * Item ids: node `k<key>`, subtree stand-in `t<name>` (tT1 to tT4), empty-tree label `empty`.
 * Link ids: `l<parentItemId>-<childItemId>`.
 */

/* ---------- plain trees ---------- */

export function keysOf(t, out = []) {
  if (t) {
    keysOf(t.left, out);
    if (t.tri == null) out.push(t.key);
    keysOf(t.right, out);
  }
  return out;
}

export const size = (t) => (t ? (t.tri == null ? 1 : 0) + size(t.left) + size(t.right) : 0);
export const height = (t) => (t ? 1 + Math.max(height(t.left), height(t.right)) : 0);

/** Edges from the root to the node with key (-1 if absent). */
export function depthOf(t, key) {
  for (let d = 0; t; d++) {
    if (t.key === key) return d;
    t = key < t.key ? t.left : t.right;
  }
  return -1;
}

/** Sum of log2 of every subtree's size. */
export function potential(t) {
  if (!t) return 0;
  return Math.log2(size(t)) + potential(t.left) + potential(t.right);
}

/** Plain BST insertion, no splaying: starting trees for the examples. */
export function bst(keys) {
  const ins = (t, k) => (!t ? { key: k, left: null, right: null } : k === t.key ? t : k < t.key ? { ...t, left: ins(t.left, k) } : { ...t, right: ins(t.right, k) });
  return keys.reduce(ins, null);
}

/* ---------- working trees (parent pointers) ---------- */

function thaw(t, parent = null) {
  if (!t) return null;
  const n = { ...t, parent, left: null, right: null };
  n.left = thaw(t.left, n);
  n.right = thaw(t.right, n);
  return n;
}

function freeze(n) {
  if (!n) return null;
  const { parent, ...rest } = n;
  return { ...rest, left: freeze(n.left), right: freeze(n.right) };
}

/** Rotate x above its parent. */
function rotate(T, x) {
  const y = x.parent;
  const g = y.parent;
  if (y.left === x) {
    y.left = x.right;
    if (x.right) x.right.parent = y;
    x.right = y;
  } else {
    y.right = x.left;
    if (x.left) x.left.parent = y;
    x.left = y;
  }
  y.parent = x;
  x.parent = g;
  if (!g) T.root = x;
  else if (g.left === y) g.left = x;
  else g.right = x;
}

/* ---------- frames ---------- */

const PITCH = 50;
const LEVEL = 62;
export const itemId = (n) => (n.tri != null ? `t${n.tri}` : `k${n.key}`);
const name = (n) => (n.label ?? n.key);

/** One frame. roles / tags keyed by item or link id. */
export function splayFrame(tree, { roles = {}, tags = {}, caption, badge } = {}) {
  const items = [];
  const links = [];
  let slot = 0;
  const place = (t, d, parent) => {
    if (!t) return;
    place(t.left, d + 1, t);
    const x = slot++ * PITCH;
    if (t.tri != null) items.push({ id: itemId(t), x, y: d * LEVEL - 14, shape: 'tri', w: 46, h: 52, text: t.tri, pick: false });
    else items.push({ id: itemId(t), x, y: d * LEVEL, text: String(name(t)) });
    if (parent) links.push({ id: `l${itemId(parent)}-${itemId(t)}`, from: itemId(parent), to: itemId(t) });
    place(t.right, d + 1, t);
  };
  place(tree, 0, null);
  const shift = ((slot - 1) * PITCH) / 2;
  for (const it of items) it.x -= shift;
  if (!tree) items.push({ id: 'empty', x: 0, y: 0, shape: 'label', text: 'empty tree', cls: 'index', pick: false });
  return { items, links, roles, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Link roles along the path from the root to node n (a working node). */
function pathTo(n) {
  const roles = {};
  for (; n.parent; n = n.parent) roles[`l${itemId(n.parent)}-${itemId(n)}`] = 'path';
  return roles;
}

const depth = (n) => {
  let d = 0;
  for (; n.parent; n = n.parent) d++;
  return d;
};

/**
 * Splay working node x to the root, pushing frames. rotations: also show the tree between the two
 * rotations of a zig-zig or zig-zag. Returns { steps, rotations }.
 */
function splayNode(T, x, frames, { badge, rotations: showRotations = false, done = true } = {}) {
  const F = (o) => frames.push(splayFrame(freeze(T.root), { badge, ...o }));
  const steps = [];
  let rotations = 0;
  const d0 = depth(x);
  // Named stand-ins (case figures) read "x"; real nodes read "x = 42".
  const nm = (n, r) => (n.label != null ? b(r) : `${r} = ${b(n.key)}`);
  while (x.parent) {
    const y = x.parent;
    const z = y.parent;
    const tags = { [itemId(x)]: ['x'], [itemId(y)]: ['y'] };
    if (z) tags[itemId(z)] = ['z'];
    const roles = { [itemId(x)]: 'visit' };
    const side = (c, p) => (p.left === c ? 'left' : 'right');
    if (!z) {
      steps.push({ kind: 'zig', x: name(x), y: name(y) });
      F({ tags, roles, caption: `${b('Zig')}: ${nm(x, 'x')} is the ${side(x, y)} child of the root ${nm(y, 'y')}. One rotation makes x the root.` });
      rotate(T, x);
      rotations += 1;
      F({ tags, roles, caption: `Rotated: x is the root and y its ${side(y, x)} child. The subtree that was between them in order moved across to y.` });
    } else if (side(x, y) === side(y, z)) {
      steps.push({ kind: 'zigzig', x: name(x), y: name(y), z: name(z) });
      const s = side(x, y);
      F({ tags, roles, caption: `${b('Zig-zig')}: ${nm(x, 'x')} and its parent ${nm(y, 'y')} are both ${s} children (${nm(z, 'z')} above). Rotate y over z first, then x over y.` });
      rotate(T, y);
      if (showRotations) F({ tags, roles, caption: `First rotation: y goes above z. Note the order: the parent rotates first. Rotating x twice instead would be the plain move-to-root heuristic, which does not give the amortized bound.` });
      rotate(T, x);
      rotations += 2;
      F({ tags, roles, caption: `${showRotations ? 'Second rotation: x over y. ' : ''}x took z\u2019s place; y hangs below x and z below y, both on the ${s === 'left' ? 'right' : 'left'}. x moved up two levels${x.parent ? `, now at depth ${depth(x)}` : ' and is the root'}.` });
    } else {
      steps.push({ kind: 'zigzag', x: name(x), y: name(y), z: name(z) });
      F({ tags, roles, caption: `${b('Zig-zag')}: ${nm(x, 'x')} is a ${side(x, y)} child but its parent ${nm(y, 'y')} is a ${side(y, z)} child (${nm(z, 'z')} above). Rotate x over y, then x over z.` });
      rotate(T, x);
      if (showRotations) F({ tags, roles, caption: `First rotation: x over y. Now x and z are bent the other way round, and a second rotation lifts x again.` });
      rotate(T, x);
      rotations += 2;
      F({ tags, roles, caption: `${showRotations ? 'Second rotation: x over z. ' : ''}x took z\u2019s place with y and z as its two children, split around x in order. x moved up two levels${x.parent ? `, now at depth ${depth(x)}` : ' and is the root'}.` });
    }
  }
  if (done) {
    F({
      roles: { [itemId(x)]: 'found' },
      caption: d0 === 0
        ? `${b(name(x))} is already the root: nothing to splay.`
        : `${b(name(x))} is the root. It started at depth ${d0}: ${plural(steps.length, 'splay step')}, ${plural(rotations, 'rotation')}, one per level it climbed. Compare the shape with the first step: the nodes on its old path ended up roughly half as deep as they were.`,
    });
  }
  return { steps, rotations };
}

/* ---------- operations ---------- */

/** Walk down from the root toward key. Returns the node with key (or null) and the last node reached. */
function find(T, key) {
  let last = null;
  for (let n = T.root; n; n = key < n.key ? n.left : n.right) {
    last = n;
    if (n.key === key) return { hit: n, last };
  }
  return { hit: null, last };
}

export function search(tree, key, { badge = `search ${key}` } = {}) {
  const T = { root: thaw(tree) };
  const frames = [];
  const F = (o) => frames.push(splayFrame(freeze(T.root), { badge, ...o }));
  const { hit, last } = find(T, key);
  if (!last) {
    F({ caption: `The tree is empty: ${key} is not there, and there is nothing to splay.` });
    return { tree, frames, steps: [], found: false, splayed: null, depth: -1, rotations: 0 };
  }
  const x = hit ?? last;
  const d = depth(x);
  F({
    roles: { ...pathTo(x), [itemId(x)]: hit ? 'found' : 'warn' },
    caption: hit
      ? `Search for ${b(key)} as in any binary search tree: found at depth ${d}. Now ${b('splay')} it: move it to the root with zig-zig, zig-zag and zig steps.`
      : `Search for ${b(key)}: the search falls off the tree below ${b(last.key)}, the last node reached, so ${key} is not in the tree. Splay ${b(last.key)} anyway: it paid for the walk down, and its neighbors in order are now near the top.`,
  });
  const { steps, rotations } = splayNode(T, x, frames, { badge });
  return { tree: freeze(T.root), frames, steps, found: Boolean(hit), splayed: x.key, depth: d, rotations };
}

export function insert(tree, key, { badge = `insert ${key}` } = {}) {
  const T = { root: thaw(tree) };
  const frames = [];
  const F = (o) => frames.push(splayFrame(freeze(T.root), { badge, ...o }));
  const { hit, last } = find(T, key);
  if (hit) {
    F({ roles: { ...pathTo(hit), [itemId(hit)]: 'found' }, caption: `${b(key)} is already in the tree. Splay it, as a search would.` });
    const r = splayNode(T, hit, frames, { badge });
    return { tree: freeze(T.root), frames, steps: r.steps, splayed: key, depth: depth(hit), rotations: r.rotations };
  }
  const x = { key, left: null, right: null, parent: last };
  if (!last) T.root = x;
  else if (key < last.key) last.left = x;
  else last.right = x;
  const d = depth(x);
  F({
    roles: { ...pathTo(x), [itemId(x)]: 'new' },
    caption: last ? `Insert ${b(key)} as in any binary search tree: a new leaf below ${b(last.key)}, at depth ${d}. Then splay the new node to the root.` : `The tree was empty: ${b(key)} becomes the root.`,
  });
  const { steps, rotations } = splayNode(T, x, frames, { badge, done: Boolean(last) });
  return { tree: freeze(T.root), frames, steps, splayed: key, depth: d, rotations };
}

export function remove(tree, key, { badge = `remove ${key}` } = {}) {
  const T = { root: thaw(tree) };
  const frames = [];
  const F = (o) => frames.push(splayFrame(freeze(T.root), { badge, ...o }));
  const { hit, last } = find(T, key);
  const out = (o) => ({ tree: freeze(T.root), frames, ...o });
  if (!hit) {
    if (!last) {
      F({ caption: `The tree is empty: nothing to remove.` });
      return out({ steps: [], found: false, removed: null, splayed: null, depth: -1, rotations: 0 });
    }
    F({ roles: { ...pathTo(last), [itemId(last)]: 'warn' }, caption: `Remove ${b(key)}: the search ends below ${b(last.key)} without finding it. Nothing to remove, but splay the last node reached, ${b(last.key)}, as a search would.` });
    const r = splayNode(T, last, frames, { badge });
    return out({ steps: r.steps, found: false, removed: null, splayed: last.key, depth: depth(last), rotations: r.rotations });
  }
  let v = hit;
  F({ roles: { ...pathTo(hit), [itemId(hit)]: 'remove' }, caption: `Remove ${b(key)}: search for it as in any binary search tree.` });
  if (hit.left && hit.right) {
    v = hit.right;
    while (v.left) v = v.left;
    F({ roles: { ...pathTo(v), [itemId(hit)]: 'remove', [itemId(v)]: 'path' }, tags: { [itemId(v)]: ['s'] }, caption: `${b(key)} has two children. Its inorder successor ${b(v.key)} (the smallest key in its right subtree) has no left child: move ${v.key} into ${key}\u2019s place and take the successor\u2019s node out instead.` });
  }
  const p = v.parent === hit && v !== hit ? hit : v.parent;
  const child = v.left ?? v.right;
  if (!v.parent) T.root = child;
  else if (v.parent.left === v) v.parent.left = child;
  else v.parent.right = child;
  if (child) child.parent = v.parent;
  if (v !== hit) hit.key = v.key;
  if (!p) {
    F({ caption: `${b(key)} was the root with at most one child, which becomes the new root. There is no parent to splay.` });
    return out({ steps: [], found: true, removed: key, splayed: null, depth: -1, rotations: 0 });
  }
  const d = depth(p);
  F({
    roles: { [itemId(p)]: 'warn' },
    caption: `${v === hit ? `${b(key)} had at most one child, which takes its place.` : `${b(v.key)} now sits where ${key} was, and its old node is gone (its right child, if any, took its place).`} Now splay the ${b('parent')} of the node that was taken out: ${b(p.key)}, at depth ${d}.`,
  });
  const { steps, rotations } = splayNode(T, p, frames, { badge });
  return out({ steps, found: true, removed: key, splayed: p.key, depth: d, rotations });
}

/* ---------- the textbook pictures ---------- */

const tri = (n) => ({ tri: n, left: null, right: null });
const named = (label, key, left, right) => ({ key, label, left, right });

/** x, y, z with keys in their inorder positions and whole subtrees T1..T4 around them. */
export const CASE_TREES = {
  zigzig: named('z', 30, named('y', 20, named('x', 10, tri('T1'), tri('T2')), tri('T3')), tri('T4')),
  zigzag: named('z', 30, named('y', 10, tri('T1'), named('x', 20, tri('T2'), tri('T3'))), tri('T4')),
  zig: named('y', 20, named('x', 10, tri('T1'), tri('T2')), tri('T3')),
};

export function caseFrames(kind) {
  const T = { root: thaw(CASE_TREES[kind]) };
  const findX = (n) => (!n ? null : n.label === 'x' ? n : findX(n.left) ?? findX(n.right));
  const x = findX(T.root);
  const frames = [];
  splayNode(T, x, frames, { rotations: true, done: false });
  frames.push(splayFrame(freeze(T.root), {
    roles: { [itemId(x)]: 'visit' },
    caption: kind === 'zig'
      ? `After the zig: x is the root, T1 T2 T3 are still in order left to right. A zig happens at most once per splay, as the last step.`
      : `After the ${kind === 'zigzig' ? 'zig-zig' : 'zig-zag'}: the subtrees T1 to T4 still read left to right, so the tree is still a binary search tree, and x is two levels higher.`,
  }));
  return frames;
}

/* ---------- the lesson's examples ---------- */

export const BASE_KEYS = [60, 30, 80, 20, 45, 70, 90, 40, 50, 35, 42];
const PATH_KEYS = [9, 8, 7, 6, 5, 4, 3, 2, 1];

/** Preset operations: { label, keys (a plain BST built from them), op, key }. */
export const OPS = {
  path: { label: 'Search a long path', keys: PATH_KEYS, op: 'search', key: 1 },
  zigzag: { label: 'Search 42', keys: BASE_KEYS, op: 'search', key: 42 },
  miss: { label: 'Search a missing key', keys: BASE_KEYS, op: 'search', key: 48 },
  insert: { label: 'Insert', keys: BASE_KEYS, op: 'insert', key: 55 },
  remove: { label: 'Remove', keys: BASE_KEYS, op: 'remove', key: 30 },
};

export const OPERATIONS = { search, insert, remove };

export function opFrames(preset) {
  const o = OPS[preset];
  return OPERATIONS[o.op](bst(o.keys), o.key);
}

/** Search 1 in a path of 9 keys, then 2. */
export function heroFrames() {
  const a = search(bst(PATH_KEYS), 1);
  const c = search(a.tree, 3);
  return [...a.frames, ...c.frames.slice(1)];
}
