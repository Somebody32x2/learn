/**
 * B-trees: model and frame builders (no DOM). Every figure and quiz answer in the B-trees chapter comes
 * from here.
 *
 * Convention (Goodrich & Tamassia): a B-tree of order d is an (a, b) tree with a = ceil(d/2) and b = d.
 * Every node other than the root has between ceil(d/2) and d children, so between ceil(d/2) - 1 and d - 1
 * keys; the root has between 1 and d - 1 keys (2 to d children) unless the tree is empty; all leaves sit at
 * the same depth. A (2,4) tree is the B-tree of order 4. The book's external nodes (null children below the
 * leaves) are not drawn: a "leaf" here is a node whose children are all external.
 *
 *   createTree(d)              an empty B-tree of order d (d >= 3)
 *   minKeys(d), maxKeys(d)     ceil(d/2) - 1 and d - 1: the key bounds for a non-root node
 *   build(d, keys)             the tree after inserting keys one by one (no steps)
 *   insert(tree, key)          { tree, steps }   search to a leaf, add the key, split while a node overflows
 *   remove(tree, key)          { tree, steps }   swap with the predecessor if internal, then fix underflow
 *                                                by transfer (left sibling tried first) or fusion
 *   search(tree, key)          { found, steps }  one step per node read (one disk transfer each)
 *   keysOf(tree)               the keys in order (inorder walk)
 *   levels(tree)               nodes on a root-to-leaf path (0 for an empty tree): the I/Os of a search
 *   check(tree)                list of broken invariants ([] when the tree is a valid B-tree)
 *   minLevels(n, d), maxLevels(n, d)   fewest and most levels any order-d B-tree with n keys can have
 *   treeFrame(tree, opts)      one frame: nodes as rows of key cells, children hanging from the gaps
 *   insertFrames(d, keys)      frames for inserting keys into an empty tree, one or more per key
 *   removeFrames(tree, keys)   frames for deleting keys one after another
 *   searchFrames(tree, key)    frames for one search
 *   heroFrames()               looping showcase: a (2,4) tree grows by splits
 *   show(keys), why(keys, k, i)   keys joined by middle dots (captions); why key k takes child i of a node
 *
 * Splits follow G&T: an overflowing node holds d keys k1..kd; the key k_m with m = ceil((d + 1)/2) moves up
 * into the parent (a new root if there is none), k1..k_{m-1} stay in the node, k_{m+1}..kd go to a new
 * right sibling. The left part keeps the node's id, the right part gets a fresh one.
 *
 * A tree is { d, root, next } and a node { id, keys: [], children: [] } (children empty for a leaf). Every
 * step carries a snapshot of the tree, so frames can be built for any step.
 *
 * Item ids: key cell `k<key>` (keys are distinct, so a key keeps its cell wherever it moves and glides),
 * empty node `z<nodeId>` (an underflowing node with no keys left), the key being looked for `probe`,
 * invisible link anchors: gap i at the bottom of a node `g<nodeId>.<i>`, top of a node `t<nodeId>`.
 * Link ids: `e<childId>` (from the parent's gap to the child).
 */

export const minKeys = (d) => Math.ceil(d / 2) - 1;
export const maxKeys = (d) => d - 1;

export function createTree(d) {
  if (!(d >= 3)) throw new Error('B-tree order must be at least 3');
  return { d, root: { id: 0, keys: [], children: [] }, next: 1 };
}

const cloneNode = (n) => ({ id: n.id, keys: [...n.keys], children: n.children.map(cloneNode) });
const clone = (t) => ({ d: t.d, root: cloneNode(t.root), next: t.next });
const isLeaf = (n) => n.children.length === 0;
/** Index of the child to follow for key k: the number of keys smaller than k. */
const slot = (n, k) => {
  let i = 0;
  while (i < n.keys.length && n.keys[i] < k) i++;
  return i;
};

export function keysOf(tree) {
  const out = [];
  const walk = (n) => {
    n.keys.forEach((k, i) => {
      if (!isLeaf(n)) walk(n.children[i]);
      out.push(k);
    });
    if (!isLeaf(n)) walk(n.children[n.keys.length]);
  };
  walk(tree.root);
  return out;
}

export function levels(tree) {
  if (!tree.root.keys.length && isLeaf(tree.root)) return 0;
  let l = 1;
  for (let n = tree.root; !isLeaf(n); n = n.children[0]) l++;
  return l;
}

export function check(tree) {
  const { d } = tree;
  const bad = [];
  const leafDepths = new Set();
  const walk = (n, depth, lo, hi) => {
    const root = n === tree.root;
    if (!root && (n.keys.length < minKeys(d) || n.keys.length > maxKeys(d))) bad.push(`node ${n.id}: ${n.keys.length} keys`);
    if (root && n.keys.length > maxKeys(d)) bad.push(`root: ${n.keys.length} keys`);
    if (root && !isLeaf(n) && n.keys.length === 0) bad.push('root: internal with no keys');
    for (let i = 1; i < n.keys.length; i++) if (!(n.keys[i - 1] < n.keys[i])) bad.push(`node ${n.id}: keys not sorted`);
    for (const k of n.keys) if (!(k > lo && k < hi)) bad.push(`node ${n.id}: key ${k} outside (${lo}, ${hi})`);
    if (isLeaf(n)) leafDepths.add(depth);
    else {
      if (n.children.length !== n.keys.length + 1) bad.push(`node ${n.id}: ${n.children.length} children for ${n.keys.length} keys`);
      n.children.forEach((c, i) => walk(c, depth + 1, i === 0 ? lo : n.keys[i - 1], i === n.keys.length ? hi : n.keys[i]));
    }
  };
  walk(tree.root, 0, -Infinity, Infinity);
  if (leafDepths.size > 1) bad.push(`leaves at depths ${[...leafDepths].join(', ')}`);
  return bad;
}

/**
 * Most levels: the root has 1 key, every other node a = ceil(d/2) children, so L levels hold at least
 * 2a^(L-1) - 1 keys. Fewest: every node full, L levels hold at most d^L - 1 keys.
 */
export function maxLevels(n, d) {
  if (n === 0) return 0;
  const a = Math.ceil(d / 2);
  let L = 1;
  while (2 * a ** L - 1 <= n) L++;
  return L;
}
export function minLevels(n, d) {
  let L = 0;
  while (d ** L - 1 < n) L++;
  return L;
}

/* ---------- search ---------- */

export function search(tree, key) {
  const steps = [];
  let n = tree.root;
  if (!n.keys.length) return { found: false, steps: [{ kind: 'empty', tree, key }] };
  const path = [];
  for (;;) {
    path.push(n.id);
    const i = slot(n, key);
    if (n.keys[i] === key) {
      steps.push({ kind: 'found', tree, key, node: n.id, keys: [...n.keys], i, path: [...path] });
      return { found: true, steps };
    }
    if (isLeaf(n)) {
      steps.push({ kind: 'miss', tree, key, node: n.id, keys: [...n.keys], i, path: [...path] });
      return { found: false, steps };
    }
    steps.push({ kind: 'down', tree, key, node: n.id, keys: [...n.keys], i, path: [...path] });
    n = n.children[i];
  }
}

/* ---------- insertion ---------- */

/** Where key k goes at each node from the root down: [{ id, keys, i }]. */
function route(root, k) {
  const out = [];
  for (let n = root; ; n = n.children[slot(n, k)]) {
    out.push({ id: n.id, keys: [...n.keys], i: slot(n, k) });
    if (isLeaf(n)) return out;
  }
}

/** Find node `id` and its parent chain. */
function locate(root, id) {
  const chain = [];
  const go = (n) => {
    chain.push(n);
    if (n.id === id) return true;
    for (const c of n.children) if (go(c)) return true;
    chain.pop();
    return false;
  };
  go(root);
  return chain;
}

export function insert(tree, key) {
  const t = clone(tree);
  const { d } = t;
  if (keysOf(t).includes(key)) return { tree: t, steps: [{ kind: 'duplicate', tree: clone(t), key }] };
  const way = route(t.root, key);
  const chain = way.map((w) => locate(t.root, w.id).at(-1));
  const leaf = chain.at(-1);
  leaf.keys.splice(slot(leaf, key), 0, key);
  const steps = [{ kind: 'insert', tree: clone(t), key, route: way, node: leaf.id, overflow: leaf.keys.length > maxKeys(d) }];
  // Split upward while the node overflows.
  for (let level = chain.length - 1; chain[level].keys.length > maxKeys(d); level--) {
    const v = chain[level];
    const m = Math.ceil((d + 1) / 2) - 1; // 0-based index of k_m
    const up = v.keys[m];
    const right = { id: t.next++, keys: v.keys.slice(m + 1), children: v.children.slice(m + 1) };
    v.keys = v.keys.slice(0, m);
    v.children = v.children.slice(0, m + 1);
    let parent = chain[level - 1];
    const newRoot = !parent;
    if (newRoot) {
      parent = { id: t.next++, keys: [], children: [v] };
      t.root = parent;
      chain.unshift(parent);
      level++;
    }
    const i = parent.children.indexOf(v);
    parent.keys.splice(i, 0, up);
    parent.children.splice(i + 1, 0, right);
    steps.push({ kind: 'split', tree: clone(t), key, node: v.id, right: right.id, up, parent: parent.id, newRoot, overflow: parent.keys.length > maxKeys(d), m: m + 1 });
  }
  return { tree: t, steps };
}

export function build(d, keys) {
  let t = createTree(d);
  for (const k of keys) t = insert(t, k).tree;
  return t;
}

/* ---------- deletion ---------- */

export function remove(tree, key) {
  const t = clone(tree);
  const { d } = t;
  const steps = [];
  const snap = (s) => steps.push({ ...s, tree: clone(t), key });
  // Find the node holding key.
  const chain = [];
  let n = t.root;
  for (;;) {
    chain.push(n);
    const i = slot(n, key);
    if (n.keys[i] === key) break;
    if (isLeaf(n)) {
      snap({ kind: 'absent', path: chain.map((c) => c.id) });
      return { tree: t, steps };
    }
    n = n.children[i];
  }
  const z = n;
  const zi = slot(z, key);
  let pred = null;
  if (!isLeaf(z)) {
    // The predecessor: the last key of the rightmost leaf in the subtree left of key.
    let w = z.children[zi];
    chain.push(w);
    while (!isLeaf(w)) {
      w = w.children.at(-1);
      chain.push(w);
    }
    pred = w.keys.at(-1);
  }
  snap({ kind: 'find', node: z.id, pred, path: chain.slice(0, chain.indexOf(z) + 1).map((c) => c.id), predNode: pred == null ? null : chain.at(-1).id });
  const leaf = chain.at(-1);
  if (pred != null) {
    z.keys[zi] = pred;
    leaf.keys[leaf.keys.length - 1] = key;
    snap({ kind: 'swap', node: z.id, leaf: leaf.id, pred });
  }
  leaf.keys.splice(leaf.keys.indexOf(key), 1);
  const under = (v) => v !== t.root && v.keys.length < minKeys(d);
  snap({ kind: 'remove', node: leaf.id, underflow: under(leaf), emptied: leaf === t.root && leaf.keys.length === 0 });

  for (let level = chain.length - 1; level > 0 && under(chain[level]); level--) {
    const v = chain[level];
    const p = chain[level - 1];
    const i = p.children.indexOf(v);
    const left = p.children[i - 1];
    const right = p.children[i + 1];
    const rich = (w) => w && w.keys.length > minKeys(d);
    if (rich(left) || rich(right)) {
      const w = rich(left) ? left : right;
      const fromLeft = w === left;
      const sep = fromLeft ? i - 1 : i;
      const down = p.keys[sep];
      const up = fromLeft ? w.keys.pop() : w.keys.shift();
      p.keys[sep] = up;
      if (fromLeft) {
        v.keys.unshift(down);
        if (!isLeaf(w)) v.children.unshift(w.children.pop());
      } else {
        v.keys.push(down);
        if (!isLeaf(w)) v.children.push(w.children.shift());
      }
      snap({ kind: 'transfer', node: v.id, sibling: w.id, side: fromLeft ? 'left' : 'right', down, up, parent: p.id });
      break;
    }
    // Fusion with the left sibling if there is one, else the right one: the left node of the pair keeps its id.
    const [a, b] = left ? [left, v] : [v, right];
    const sep = left ? i - 1 : i;
    const down = p.keys[sep];
    a.keys = [...a.keys, down, ...b.keys];
    a.children = [...a.children, ...b.children];
    p.keys.splice(sep, 1);
    p.children.splice(sep + 1, 1);
    snap({ kind: 'fusion', node: v.id, sibling: (left ?? right).id, siblings: (left ? 1 : 0) + (right ? 1 : 0), side: left ? 'left' : 'right', merged: a.id, gone: b.id, down, parent: p.id, underflow: under(p), rootEmpty: p === t.root && p.keys.length === 0 });
  }
  if (!isLeaf(t.root) && t.root.keys.length === 0) {
    const old = t.root.id;
    t.root = t.root.children[0];
    snap({ kind: 'shrink', old, node: t.root.id });
  }
  return { tree: t, steps };
}

/* ---------- frames ---------- */

const KW = 34; // key cell width
const KH = 30;
const LEVEL = 84;
const GAP = 20; // between neighboring subtrees
const PROBE = 50; // the probe floats this far above a node

/** Lay out a tree: { id: { x (center), y, w, left, keys, children } } */
function layout(root) {
  const width = (n) => Math.max(1, n.keys.length) * KW;
  const span = new Map();
  const measure = (n) => {
    const kids = n.children.reduce((s, c) => s + measure(c), 0) + GAP * Math.max(0, n.children.length - 1);
    const s = Math.max(width(n), kids);
    span.set(n, s);
    return s;
  };
  measure(root);
  const pos = {};
  const place = (n, left, depth) => {
    const s = span.get(n);
    const w = width(n);
    pos[n.id] = { x: left + s / 2, y: depth * LEVEL, w, left: left + s / 2 - w / 2, node: n };
    const kids = n.children.reduce((sum, c) => sum + span.get(c), 0) + GAP * Math.max(0, n.children.length - 1);
    let x = left + (s - kids) / 2;
    for (const c of n.children) {
      place(c, x, depth + 1);
      x += span.get(c) + GAP;
    }
  };
  place(root, -span.get(root) / 2, 0);
  return pos;
}

/**
 * One frame of a tree. roles / tags keyed by item id (`k<key>`, `z<nodeId>`); nodeRoles: { nodeId: role }
 * colors every cell of a node (key roles win). probe: { key, node, i } draws the key looked for above
 * gap i of that node.
 */
export function treeFrame(tree, { roles = {}, nodeRoles = {}, tags = {}, probe, caption, badge } = {}) {
  const items = [];
  const links = [];
  const R = {};
  const pos = layout(tree.root);
  for (const { node: n, left, y, x } of Object.values(pos)) {
    const role = nodeRoles[n.id];
    if (!n.keys.length && (n !== tree.root || n.children.length)) {
      items.push({ id: `z${n.id}`, x, y, shape: 'rect', w: KW, h: KH, text: '' });
      R[`z${n.id}`] = role ?? 'warn';
    }
    n.keys.forEach((k, i) => {
      items.push({ id: `k${k}`, x: left + KW / 2 + i * KW, y, shape: 'rect', w: KW, h: KH, text: String(k) });
      if (role) R[`k${k}`] = role;
    });
    items.push({ id: `t${n.id}`, x, y: y - KH / 2 + 10, shape: 'label', text: '', pick: false });
    n.children.forEach((c, i) => {
      const gx = n.keys.length ? left + i * KW : x;
      items.push({ id: `g${n.id}.${i}`, x: gx, y: y + KH / 2 - 10, shape: 'label', text: '', pick: false });
      links.push({ id: `e${c.id}`, from: `g${n.id}.${i}`, to: `t${c.id}` });
    });
  }
  if (probe) {
    const at = pos[probe.node];
    const gx = at.node.keys.length ? at.left + probe.i * KW : at.x;
    items.push({ id: 'probe', x: gx, y: at.y - PROBE, shape: 'rect', w: KW, h: KH - 4, text: String(probe.key), pick: false });
    R.probe = 'info';
  }
  Object.assign(R, roles);
  return { items, links, roles: R, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const ord = (i) => ORD[i] ?? `${i + 1}th`;
export const show = (keys) => (keys.length ? keys.join(' \u00b7 ') : 'empty');
const box = (keys) => `[${show(keys)}]`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Why key k goes to child i of a node with these keys. */
export function why(keys, k, i) {
  if (i === 0) return `${k} &lt; ${keys[0]}: ${ord(0)} child`;
  if (i === keys.length) return `${k} &gt; ${keys.at(-1)}: ${keys.length === 1 ? 'second' : 'last'} child`;
  return `${keys[i - 1]} &lt; ${k} &lt; ${keys[i]}: ${ord(i)} child`;
}

const findNode = (tree, id) => locate(tree.root, id).at(-1);

/** Frames for one insertion's steps (the tree before it is the previous frame). */
function insertStepFrames(steps, d) {
  return steps.map((s) => {
    if (s.kind === 'duplicate') return treeFrame(s.tree, { caption: `${b(s.key)} is already in the tree: a B-tree stores each key once.` });
    if (s.kind === 'insert') {
      const nodeRoles = {};
      for (const w of s.route.slice(0, -1)) nodeRoles[w.id] = 'path';
      const leaf = findNode(s.tree, s.node);
      const roles = { [`k${s.key}`]: 'new' };
      const tags = {};
      if (s.overflow) {
        nodeRoles[s.node] = 'warn';
        tags[`k${leaf.keys[Math.ceil((d + 1) / 2) - 1]}`] = ['up'];
      }
      const path = s.route.slice(0, -1).map((w) => why(w.keys, s.key, w.i));
      const where = s.route.length === 1
        ? s.route[0].keys.length
          ? `Insert ${b(s.key)}: the root is still a leaf, so ${s.key} goes straight into it, in sorted position.`
          : `Insert ${b(s.key)}: the tree is empty, so ${s.key} becomes the root, a leaf with one key.`
        : `Insert ${b(s.key)}: ${path.join('; ')}. It goes into the leaf ${box(s.route.at(-1).keys)}, in sorted position.`;
      const after = s.overflow
        ? ` Now the ${s.route.length === 1 ? 'root' : 'leaf'} holds ${b(leaf.keys.length)} keys, one more than the ${maxKeys(d)} allowed: an ${b('overflow')}.`
        : leaf.keys.length === 1 ? '' : ` It holds ${plural(leaf.keys.length, 'key')} now, within the limit of ${maxKeys(d)}: done.`;
      return treeFrame(s.tree, { roles, nodeRoles, tags, caption: `${where}${after}` });
    }
    // split
    const parent = findNode(s.tree, s.parent);
    const nodeRoles = { [s.node]: 'path', [s.right]: 'path' };
    const roles = { [`k${s.up}`]: 'info' };
    const tags = {};
    if (s.overflow) {
      nodeRoles[s.parent] = 'warn';
      tags[`k${parent.keys[Math.ceil((d + 1) / 2) - 1]}`] = ['up'];
    }
    const left = findNode(s.tree, s.node).keys;
    const right = findNode(s.tree, s.right).keys;
    const into = s.newRoot
      ? `There is no parent, so ${b(s.up)} becomes a ${b('new root')} and the tree grows one level taller. All leaves move down together, so they stay at one depth.`
      : s.overflow
        ? `The parent now holds ${b(parent.keys.length)} keys: it overflows too, so it splits next.`
        : `The parent ${box(parent.keys)} has room: done.`;
    return treeFrame(s.tree, {
      roles,
      nodeRoles,
      tags,
      caption: `${b('Split')}: the ${ord(s.m - 1)} of the ${d} keys, ${b(s.up)}, moves up${s.newRoot ? '' : ' into the parent'}; ${box(left)} stays and ${box(right)} becomes a new node to its right. Each half has at least ${minKeys(d)} key${minKeys(d) === 1 ? '' : 's'}. ${into}`,
    });
  });
}

export function insertFrames(d, keys) {
  let t = createTree(d);
  const frames = [treeFrame(t, { caption: `An empty B-tree of order ${b(d)}: every node holds at most ${b(maxKeys(d))} keys (${d} children), and every node but the root at least ${b(minKeys(d))}. Insert ${keys.join(', ')}.` })];
  for (const k of keys) {
    const r = insert(t, k);
    frames.push(...insertStepFrames(r.steps, d));
    t = r.tree;
  }
  const L = levels(t);
  frames.push(treeFrame(t, { caption: `Done: ${keys.length} keys in ${plural(L, 'level')}, every leaf at depth ${L - 1}. A search reads one node per level.` }));
  return frames;
}

/** Frames for deleting keys in turn from tree. */
export function removeFrames(tree, keys, { intro } = {}) {
  const d = tree.d;
  let t = tree;
  const frames = [treeFrame(t, { caption: intro ?? `A B-tree of order ${b(d)}: every node but the root keeps at least ${b(minKeys(d))} key${minKeys(d) === 1 ? '' : 's'}. Delete ${keys.join(', ')}.` })];
  for (const k of keys) {
    const r = remove(t, k);
    for (const s of r.steps) frames.push(removeStepFrame(s, d));
    t = r.tree;
  }
  return frames;
}

function removeStepFrame(s, d) {
  const k = s.key;
  switch (s.kind) {
    case 'absent':
      return treeFrame(s.tree, { nodeRoles: Object.fromEntries(s.path.map((id) => [id, 'path'])), caption: `${b(k)} is not in the tree: nothing to delete.` });
    case 'find': {
      const nodeRoles = Object.fromEntries(s.path.slice(0, -1).map((id) => [id, 'path']));
      const roles = { [`k${k}`]: 'remove' };
      if (s.pred != null) roles[`k${s.pred}`] = 'info';
      return treeFrame(s.tree, {
        nodeRoles,
        roles,
        caption: s.pred == null
          ? `Delete ${b(k)}: it sits in a leaf, so it can simply be taken out.`
          : `Delete ${b(k)}: it sits in an internal node, where removing it would leave a child with nothing between. Find its ${b('predecessor')}, the largest key below it on the left: go to the child left of ${k}, then always to the last child. That is ${b(s.pred)}, in a leaf.`,
      });
    }
    case 'swap':
      return treeFrame(s.tree, { roles: { [`k${k}`]: 'remove', [`k${s.pred}`]: 'info' }, caption: `Swap ${b(k)} with its predecessor ${b(s.pred)}. Keys stay in order: ${s.pred} is larger than everything left of it, smaller than everything right. Now ${k} is in a leaf.` });
    case 'remove': {
      const leaf = findNode(s.tree, s.node);
      if (s.emptied) return treeFrame(s.tree, { caption: `Remove ${b(k)}. It was the last key: the tree is empty.` });
      if (!s.underflow) return treeFrame(s.tree, { nodeRoles: { [s.node]: 'path' }, caption: `Remove ${b(k)}. The node keeps ${plural(leaf.keys.length, 'key')}${leaf === s.tree.root ? ' (the root may hold as few as one)' : `, at least the ${minKeys(d)} required`}: done.` });
      return treeFrame(s.tree, { nodeRoles: { [s.node]: 'warn' }, caption: `Remove ${b(k)}. The node is left with ${plural(leaf.keys.length, 'key')}, fewer than the ${minKeys(d)} required: an ${b('underflow')}. Look at its adjacent siblings.` });
    }
    case 'transfer':
      return treeFrame(s.tree, {
        nodeRoles: { [s.node]: 'path', [s.sibling]: 'path' },
        roles: { [`k${s.down}`]: 'new', [`k${s.up}`]: 'info' },
        caption: `${b('Transfer')}: the ${s.side} sibling has a key to spare. The separating key ${b(s.down)} moves down from the parent into the node, and the sibling\u2019s ${s.side === 'left' ? 'largest' : 'smallest'} key ${b(s.up)} moves up to replace it${findNode(s.tree, s.node).children.length ? ', taking the child next to it along' : ''}. Order is kept and no other node changes: done.`,
      });
    case 'fusion': {
      const merged = findNode(s.tree, s.merged);
      const nodeRoles = { [s.merged]: 'path' };
      const roles = { [`k${s.down}`]: 'new' };
      if (s.underflow) nodeRoles[s.parent] = 'warn';
      const then = s.rootEmpty
        ? `The parent was the root and is now empty, with a single child.`
        : s.underflow
          ? `The parent lost a key and now underflows itself: repeat one level up.`
          : `The parent still has enough keys: done.`;
      return treeFrame(s.tree, {
        nodeRoles,
        roles,
        caption: `${b('Fusion')}: ${s.siblings === 1 ? `the only adjacent sibling has just the minimum ${minKeys(d)} key${minKeys(d) === 1 ? '' : 's'}` : `neither adjacent sibling can spare a key (both have the minimum, ${minKeys(d)})`}. Merge the node with its ${s.side} sibling, pulling the separating key ${b(s.down)} down from the parent between them: ${box(merged.keys)}, at most ${maxKeys(d)} keys. ${then}`,
      });
    }
    case 'shrink':
      return treeFrame(s.tree, { caption: `Remove the empty root: its only child is the new root. The tree is one level shorter, and again every leaf moved up together, so all leaves stay at one depth.` });
  }
}

export function searchFrames(tree, key) {
  const { steps } = search(tree, key);
  const frames = [];
  let reads = 0;
  for (const s of steps) {
    if (s.kind === 'empty') return [treeFrame(tree, { caption: `The tree is empty: ${b(key)} is not there.` })];
    reads++;
    const nodeRoles = Object.fromEntries(s.path.slice(0, -1).map((id) => [id, 'path']));
    nodeRoles[s.node] = 'info';
    const io = `${b(reads)} node${reads === 1 ? '' : 's'} read so far.`;
    if (s.kind === 'found')
      frames.push(treeFrame(tree, { nodeRoles, roles: { [`k${key}`]: 'found' }, caption: `Read ${box(s.keys)}: ${b(key)} is here. Found. ${io}` }));
    else if (s.kind === 'miss')
      frames.push(treeFrame(tree, { nodeRoles, probe: { key, node: s.node, i: s.i }, caption: `Read the leaf ${box(s.keys)}: ${b(key)} is not here, and a leaf has no children to try. Not found. ${io}` }));
    else
      frames.push(treeFrame(tree, { nodeRoles, probe: { key, node: s.node, i: s.i }, caption: `Read ${box(s.keys)} (one disk block). ${b(key)} is not here; ${why(s.keys, key, s.i)}. ${io}` }));
  }
  return frames;
}

export function heroFrames() {
  return insertFrames(4, [4, 6, 12, 15, 3, 5, 10, 8]).slice(1);
}
