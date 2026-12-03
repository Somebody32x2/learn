import { Node } from './node.js';
import { BinaryTree } from './tree.js';

/**
 * Traversals and their applications, for general trees (nodes with a `children` list) and
 * binary trees (nodes with `left` and `right`), plus the frame builders the lessons step through.
 * No DOM here: every figure and quiz answer about traversals comes from these functions.
 */

/** Children of a node, in order, for either kind of tree. */
export const kidsOf = (n) => n.children ?? [n.left, n.right].filter(Boolean);
const keys = (nodes) => nodes.map((n) => n.key);
const list = (nodes) => keys(nodes).join(', ');

/**
 * Build a binary tree by shape, not by key order: a spec is a key (a leaf) or
 * [key, left, right] with null for a missing child.
 */
export function binaryTree(spec) {
  const t = new BinaryTree();
  const build = (s) => {
    if (s == null) return null;
    const [key, l, r] = Array.isArray(s) ? s : [s, null, null];
    const n = new Node(key);
    t.link(n, 'left', build(l));
    t.link(n, 'right', build(r));
    t.updateHeight(n);
    return n;
  };
  t.root = build(spec);
  return t;
}

// ---- the traversals ---------------------------------------------------

/** Visit a node, then traverse each child's subtree in order. */
export function preorder(n, out = []) {
  if (n) {
    out.push(n);
    for (const c of kidsOf(n)) preorder(c, out);
  }
  return out;
}

/** Traverse each child's subtree in order, then visit the node. */
export function postorder(n, out = []) {
  if (n) {
    for (const c of kidsOf(n)) postorder(c, out);
    out.push(n);
  }
  return out;
}

/** Binary trees only: left subtree, the node, right subtree. */
export function inorder(n, out = []) {
  if (n) {
    inorder(n.left, out);
    out.push(n);
    inorder(n.right, out);
  }
  return out;
}

/**
 * Level by level with a FIFO queue. Returns the visit order and, for each visit, the node
 * dequeued, the children it enqueued and the queue afterwards.
 */
export function breadthFirst(root) {
  const order = [];
  const steps = [];
  const queue = root ? [root] : [];
  while (queue.length) {
    const n = queue.shift();
    order.push(n);
    const kids = kidsOf(n);
    queue.push(...kids);
    steps.push({ node: n, enqueued: kids, queue: [...queue] });
  }
  return { order, steps };
}

/**
 * Euler tour: walk around the tree, meeting each node on its left ('pre'), from below between
 * its two subtrees ('in', binary trees only) and on its right ('post').
 */
export function eulerTour(n, out = []) {
  if (!n) return out;
  out.push({ node: n, when: 'pre' });
  if (n.children) {
    for (const c of n.children) eulerTour(c, out);
  } else {
    eulerTour(n.left, out);
    out.push({ node: n, when: 'in' });
    eulerTour(n.right, out);
  }
  out.push({ node: n, when: 'post' });
  return out;
}

export const ORDERS = { preorder, postorder, inorder, 'breadth-first': (root) => breadthFirst(root).order };

// ---- representations --------------------------------------------------

/** Level numbering: f(root) = 0; the left child of p is 2f(p) + 1, the right child 2f(p) + 2. */
export const levelChild = (f, side) => 2 * f + (side === 'left' ? 1 : 2);
export const levelParent = (f) => Math.floor((f - 1) / 2);

/** The level number of every node of a binary tree. */
export function levelNumbers(root) {
  const f = new Map();
  const walk = (n, i) => {
    if (!n) return;
    f.set(n, i);
    walk(n.left, levelChild(i, 'left'));
    walk(n.right, levelChild(i, 'right'));
  };
  walk(root, 0);
  return f;
}

/** The array a level-numbered tree is stored in: A[f(p)] = p, null where no node has that number. */
export function levelArray(root) {
  const f = levelNumbers(root);
  const A = new Array(f.size ? Math.max(...f.values()) + 1 : 0).fill(null);
  for (const [n, i] of f) A[i] = n;
  return A;
}

// ---- applications -----------------------------------------------------

/**
 * Preorder with the path of child numbers passed down: an indented, numbered outline.
 * The root is unnumbered; its children are 1, 2, ...; their children 1.1, 1.2, ...
 */
export function outline(root) {
  const lines = [];
  const walk = (n, path) => {
    lines.push({ node: n, depth: path.length, label: path.join('.') });
    kidsOf(n).forEach((c, i) => walk(c, [...path, i + 1]));
  };
  if (root) walk(root, []);
  return lines;
}

export const outlineText = (root) =>
  outline(root)
    .map((l) => `${'  '.repeat(l.depth)}${l.label ? `${l.label} ` : ''}${l.node.key}`)
    .join('\n');

/** Parenthetic representation: the key, then the children's representations in parentheses. */
export function parenthetic(n) {
  const kids = kidsOf(n);
  return kids.length ? `${n.key} (${kids.map(parenthetic).join(', ')})` : String(n.key);
}

/** Postorder accumulation: each node's own amount plus its children's totals. */
export function subtreeTotals(root, own) {
  const total = new Map();
  for (const n of postorder(root)) total.set(n, own(n) + kidsOf(n).reduce((s, c) => s + total.get(c), 0));
  return total;
}

/** Subtree sizes from one Euler tour: count nodes at each pre visit; size = count at post − count at pre + 1. */
export function subtreeSizes(root) {
  const size = new Map();
  const atPre = new Map();
  let count = 0;
  for (const { node, when } of eulerTour(root)) {
    if (when === 'pre') atPre.set(node, ++count);
    if (when === 'post') size.set(node, count - atPre.get(node) + 1);
  }
  return size;
}

export const OPS = {
  '+': (a, b) => a + b,
  '\u2212': (a, b) => a - b,
  '\u00d7': (a, b) => a * b,
  '/': (a, b) => a / b,
};

/** Value of every node of an arithmetic expression tree, computed in postorder. */
export function evaluate(root) {
  const val = new Map();
  for (const n of postorder(root)) val.set(n, n.left ? OPS[n.key](val.get(n.left), val.get(n.right)) : Number(n.key));
  return val;
}

/** What an Euler tour prints for an expression tree: "(" on the left, the key from below, ")" on the right. */
export function eulerPrint({ node, when }) {
  const leaf = !node.left && !node.right;
  if (when === 'in') return String(node.key);
  if (leaf) return '';
  return when === 'pre' ? '(' : ')';
}

/** The fully parenthesized expression, from one Euler tour. */
export const parenthesize = (root) => eulerTour(root).map(eulerPrint).join('');

// ---- frames -----------------------------------------------------------

const frame = (tree, caption, extra = {}) => ({ tree: tree.snapshot(), caption, ...extra });

/** Visit numbers as pills, and the visited nodes shaded, for the first k visits of `order`. */
function progressOf(order, k) {
  const roles = {};
  const tags = {};
  order.slice(0, k).forEach((n, i) => {
    roles[n.id] = 'path';
    tags[n.id] = [String(i + 1)];
  });
  return { roles, tags };
}

function whyPre(n) {
  const p = n.parent;
  if (!p) return 'Preorder starts at the root and visits it before anything below it.';
  const sibs = kidsOf(p);
  const i = sibs.indexOf(n);
  return i === 0
    ? `${p.key} was visited, and its first child comes next: a node always comes before its subtree.`
    : `The subtree of ${sibs[i - 1].key} is finished, so the call moves on to the next child of ${p.key}.`;
}

function whyPost(n) {
  const kids = kidsOf(n);
  if (!kids.length) return `${n.key} is a leaf: nothing below it to wait for.`;
  return `${kids.length === 1 ? `Its child ${kids[0].key} is` : `All its children (${list(kids)}) are`} finished, so ${n.key} goes now. A node always comes after its subtree.`;
}

function whyIn(n) {
  if (!n.left && !n.right) return `${n.key} is a leaf: no left subtree to wait for, no right subtree after it.`;
  const l = n.left ? `Its left subtree (rooted at ${n.left.key}) is finished` : 'It has no left child';
  const r = n.right ? `its right subtree, rooted at ${n.right.key}, comes next` : 'it has no right child';
  return `${l}, so ${n.key} goes now; ${r}.`;
}

/** Step through one traversal of `tree`: kind is 'preorder', 'postorder', 'inorder' or 'breadth-first'. */
export function orderFrames(tree, kind) {
  const view = { showInorder: false };
  const intro = {
    preorder: 'Preorder: <code>preorder(v): visit v; for each child c of v, in order: preorder(c)</code>.',
    postorder: 'Postorder: <code>postorder(v): for each child c of v, in order: postorder(c); visit v</code>.',
    inorder: 'Inorder (binary trees only): <code>inorder(v): inorder(v.left); visit v; inorder(v.right)</code>.',
    'breadth-first': 'Breadth-first: put the root in a queue; then repeatedly dequeue a node, visit it, and enqueue its children.',
  }[kind];
  const frames = [frame(tree, `${intro} The number on a node is when it was visited.`, { view })];
  if (kind === 'breadth-first') {
    const { order, steps } = breadthFirst(tree.root);
    steps.forEach(({ node, enqueued, queue }, i) => {
      const { roles, tags } = progressOf(order, i + 1);
      roles[node.id] = 'visit';
      for (const c of enqueued) roles[c.id] = 'pred';
      frames.push(
        frame(
          tree,
          `Dequeue and visit <b>${node.key}</b>. ${enqueued.length ? `Enqueue its children ${list(enqueued)}.` : 'No children to enqueue.'} Queue now: <code>${queue.length ? list(queue) : 'empty'}</code>.`,
          { roles, tags, view },
        ),
      );
    });
    frames.push(doneFrame(tree, order, 'Every depth is finished before the next one starts, because the queue hands out nodes in the order they were found.', view));
    return frames;
  }
  const order = ORDERS[kind](tree.root);
  const why = { preorder: whyPre, postorder: whyPost, inorder: whyIn }[kind];
  order.forEach((n, i) => {
    const { roles, tags } = progressOf(order, i + 1);
    roles[n.id] = 'visit';
    frames.push(frame(tree, `Visit <b>${n.key}</b>. ${why(n)}`, { roles, tags, view }));
  });
  const end = {
    preorder: 'Each node comes before all of its descendants, and the root is first.',
    postorder: 'Each node comes after all of its descendants, and the root is last.',
    inorder: 'Everything left of a node comes before it, everything right of it after: the left-to-right order of the drawing.',
  }[kind];
  frames.push(doneFrame(tree, order, end, view));
  return frames;
}

function doneFrame(tree, order, why, view) {
  const { roles, tags } = progressOf(order, order.length);
  return frame(tree, `Done: <b>${list(order)}</b>. ${why}`, { roles, tags, view });
}

/** Number a binary tree level by level, showing f(p) as a pill on each node. */
export function levelFrames(tree) {
  const f = levelNumbers(tree.root);
  const { order } = breadthFirst(tree.root);
  const tags = {};
  const frames = [frame(tree, 'Number the positions of a binary tree level by level. The root gets f = 0.')];
  order.forEach((n) => {
    tags[n.id] = [String(f.get(n))];
    const p = n.parent;
    const side = p && (p.left === n ? 'left' : 'right');
    const caption = p
      ? `<b>${n.key}</b> is the ${side} child of ${p.key}, so f(${n.key}) = 2\u00b7f(${p.key}) + ${side === 'left' ? 1 : 2} = 2\u00b7${f.get(p)} + ${side === 'left' ? 1 : 2} = <b>${f.get(n)}</b>.`
      : `<b>${n.key}</b> is the root: f(${n.key}) = <b>0</b>.`;
    frames.push(frame(tree, caption, { tags: { ...tags }, roles: { [n.id]: 'visit', ...(p ? { [p.id]: 'path' } : {}) } }));
  });
  const A = levelArray(tree.root);
  const gaps = A.map((n, i) => (n ? null : i)).filter((i) => i != null);
  frames.push(
    frame(
      tree,
      `Done. ${tree.root ? `The array needs ${A.length} cells for ${order.length} nodes` : ''}${gaps.length ? `: ${gaps.join(', ')} stay empty, because those positions have no node` : ''}. The numbers depend on where a position is, not on which positions are filled.`,
      { tags: { ...tags } },
    ),
  );
  return frames;
}

/** Postorder totals: each node shows its own amount (text) and, once visited, its subtree total (pill). */
export function totalFrames(tree, own) {
  const total = subtreeTotals(tree.root, own);
  const order = postorder(tree.root);
  const text = Object.fromEntries(order.map((n) => [n.id, String(own(n))]));
  const roles = {};
  const tags = {};
  const frames = [frame(tree, 'Each number is the space a node uses by itself. A total for a node needs its children\u2019s totals first: postorder.', { text })];
  for (const n of order) {
    const kids = kidsOf(n);
    roles[n.id] = 'path';
    tags[n.id] = [`\u03a3${total.get(n)}`];
    for (const c of kids) roles[c.id] = 'path';
    frames.push(
      frame(
        tree,
        kids.length
          ? `<b>${n.key}</b>: its own ${own(n)} plus its children\u2019s totals ${kids.map((c) => total.get(c)).join(' + ')} = <b>${total.get(n)}</b>.`
          : `<b>${n.key}</b> is a leaf: its total is just its own ${own(n)}.`,
        { text, roles: { ...roles, [n.id]: 'visit' }, tags: { ...tags } },
      ),
    );
  }
  frames.push(frame(tree, `The root\u2019s total, <b>${total.get(tree.root)}</b>, is the whole tree. Each node was visited once, with one addition per child: O(n).`, { text, roles, tags }));
  return frames;
}

/** Evaluate an expression tree in postorder: each operator gets its value once both operands have one. */
export function evalFrames(tree) {
  const val = evaluate(tree.root);
  const order = postorder(tree.root);
  const roles = {};
  const tags = {};
  const frames = [frame(tree, 'An expression tree: leaves are numbers, every other node is an operator applied to its left and right subtrees. An operator needs both operand values first, so evaluate in postorder.')];
  for (const n of order) {
    roles[n.id] = 'path';
    if (n.left) {
      tags[n.id] = [`=${val.get(n)}`];
      frames.push(
        frame(tree, `<b>${n.key}</b>: both operands are known, ${val.get(n.left)} ${n.key} ${val.get(n.right)} = <b>${val.get(n)}</b>.`, {
          roles: { ...roles, [n.id]: 'visit' },
          tags: { ...tags },
        }),
      );
    } else {
      frames.push(frame(tree, `<b>${n.key}</b> is a leaf: its value is ${n.key}.`, { roles: { ...roles, [n.id]: 'visit' }, tags: { ...tags } }));
    }
  }
  frames.push(frame(tree, `The root\u2019s value is the expression\u2019s value: <b>${val.get(tree.root)}</b>.`, { roles, tags }));
  return frames;
}

const SIDE = { pre: 'on its left (pre visit)', in: 'from below (in visit)', post: 'on its right (post visit)' };

/**
 * Euler tour of an expression tree, printing as it goes. A leaf's three visits happen back to back,
 * so they share one frame.
 */
export function eulerFrames(tree) {
  const events = eulerTour(tree.root);
  const frames = [
    frame(
      tree,
      'An Euler tour walks around the tree with the tree always on its left: start left of the root and trace every edge down and back up. Each node is met up to three times. Print <code>(</code> on the left of an operator, the key from below, and <code>)</code> on its right.',
    ),
  ];
  let out = '';
  const seen = {};
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    const leaf = !e.node.left && !e.node.right;
    if (leaf && e.when !== 'pre') continue;
    const printed = leaf ? String(e.node.key) : eulerPrint(e);
    out += printed;
    seen[e.node.id] = 'path';
    const tags = { [e.node.id]: [leaf ? 'leaf' : e.when] };
    const caption = leaf
      ? `Leaf <b>${e.node.key}</b>: its three visits come back to back, and only the one from below prints: <code>${printed}</code>.`
      : `Meet <b>${e.node.key}</b> ${SIDE[e.when]}: print <code>${printed}</code>.`;
    frames.push(frame(tree, `${caption} Output: <code>${out}</code>`, { roles: { ...seen, [e.node.id]: 'visit' }, tags }));
  }
  frames.push(frame(tree, `Done: <code>${out}</code>. Preorder is the pre visits alone, inorder the in visits, postorder the post visits: the Euler tour does all three in one walk.`, { roles: seen }));
  return frames;
}
