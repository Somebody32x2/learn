/**
 * Red-black trees: model and frame builders (no DOM). Every figure and quiz answer in the red-black chapter
 * comes from here.
 *
 * A tree is its root node or null; a node is { key, red, left, right } (plain data, never mutated: every
 * operation works on a copy). Keys are distinct numbers. null children are the external nodes ("null
 * leaves"), black by definition.
 *
 *   fromKeys(keys)              the tree built by inserting keys in that order
 *   keysOf(tree)                keys in inorder
 *   size(tree), height(tree)    internal nodes; internal nodes on the longest root-to-leaf path
 *   check(tree)                 null if tree is a valid red-black tree, else 'order' | 'root' | 'red' | 'depth'
 *   isRedBlack(tree)            check(tree) === null
 *   blackHeight(tree)           black internal nodes on every root-to-null path (-1 if they differ)
 *   minKeys(d), maxKeys(d)      fewest / most keys a red-black tree of black height d can hold
 *   flip(tree, key)             a copy with that node's color flipped
 *   fixes(tree)                 keys whose color flip turns tree into a valid red-black tree
 *   fromSpec(spec)              tree from [key, 'r' | 'b', left, right] (quiz trees)
 *   insert(tree, key, opts)     { tree, frames, steps, restructures, recolorings }
 *   remove(tree, key, opts)     { tree, frames, steps, restructures, adjustments, recolorings }
 *   rbFrame(tree, opts)         one frame: the tree, nodes colored, optional null leaves
 *   buildFrames(keys, opts)     the insert frames of keys one after the other (badge: the key)
 *   twoFourFrames(tree)         the tree, its (2,4) groups circled, then drawn as the (2,4) tree
 *   heroFrames()                looping home figure
 *   BUILD_KEYS, INSERT_CASES, REMOVE_KEYS, REMOVE_CASES   the lesson's examples ({ label, keys, key })
 *
 * Insertion: the new node x is red; a double red at x with parent y and
 * grandparent z is fixed by looking at y's sibling u. Case 1, u black (a null leaf counts): restructure(x),
 * the middle key b of x, y, z becomes black and the other two red; done. Case 2, u red: recolor, y and u
 * black and z red (unless z is the root); the double red may move up to z. Deletion: a node with two
 * children is replaced by its inorder successor (as in the Trees compartment), so the node v actually removed
 * has a null child w; v's other child r takes its place. If v or r is red, r ends black; otherwise r is
 * double black, with sibling y and parent z: Case 1, y black with a red child x: restructure(x), b gets z's
 * old color, a and c black, done. Case 2, y black with black children: recolor (y red, z black if it was red,
 * else z becomes double black). Case 3, y red: adjustment (restructure with x the child of y on y's own side),
 * y black, z red, then Case 1 or 2. In Case 1, if both children of y are red, x is the one on y's own side.
 *
 * Item ids: node `k<key>`; null leaf `n<parentKey>L` / `n<parentKey>R`; (2,4) group box `g<blackKey>`;
 * empty-tree label `empty`. Link ids: `l<parentKey>-<childKey>`, to a null leaf `l<parentKey>L` / `R`,
 * between (2,4) nodes `G<parentGroup>-<childGroup>`. Ids are keyed by keys, so a node glides when it moves.
 */

/* ---------- plain trees ---------- */

const node = (key, red, left = null, right = null) => ({ key, red, left, right });

export function keysOf(t, out = []) {
  if (t) {
    keysOf(t.left, out);
    out.push(t.key);
    keysOf(t.right, out);
  }
  return out;
}

export const size = (t) => (t ? 1 + size(t.left) + size(t.right) : 0);
export const height = (t) => (t ? 1 + Math.max(height(t.left), height(t.right)) : 0);

/** Black internal nodes on every root-to-null path, or -1 if two paths differ. */
export function blackHeight(t) {
  if (!t) return 0;
  const l = blackHeight(t.left);
  const r = blackHeight(t.right);
  if (l < 0 || l !== r) return -1;
  return l + (t.red ? 0 : 1);
}

function noDoubleRed(t) {
  if (!t) return true;
  if (t.red && ((t.left && t.left.red) || (t.right && t.right.red))) return false;
  return noDoubleRed(t.left) && noDoubleRed(t.right);
}

export function check(t) {
  const keys = keysOf(t);
  if (keys.some((k, i) => i > 0 && keys[i - 1] >= k)) return 'order';
  if (t && t.red) return 'root';
  if (!noDoubleRed(t)) return 'red';
  if (blackHeight(t) < 0) return 'depth';
  return null;
}

export const isRedBlack = (t) => check(t) === null;

/** A (2,4) tree of height d: all 2-nodes is the fewest keys, all 4-nodes the most. */
export const minKeys = (d) => 2 ** d - 1;
export const maxKeys = (d) => 4 ** d - 1;

export function flip(t, key) {
  if (!t) return t;
  if (t.key === key) return { ...t, red: !t.red };
  return key < t.key ? { ...t, left: flip(t.left, key) } : { ...t, right: flip(t.right, key) };
}

export const fixes = (t) => keysOf(t).filter((k) => isRedBlack(flip(t, k)));

/** Tree from a nested description: [key, 'r' | 'b', left, right] (null for a leaf). For quiz trees. */
export function fromSpec(s) {
  return s ? node(s[0], s[1] === 'r', fromSpec(s[2] ?? null), fromSpec(s[3] ?? null)) : null;
}

/* ---------- working trees (parent pointers) ---------- */

function thaw(t, parent = null) {
  if (!t) return null;
  const n = { key: t.key, red: t.red, parent, left: null, right: null };
  n.left = thaw(t.left, n);
  n.right = thaw(t.right, n);
  return n;
}

function freeze(n) {
  return n ? node(n.key, n.red, freeze(n.left), freeze(n.right)) : null;
}

function replaceChild(T, parent, old, nu) {
  if (!parent) T.root = nu;
  else if (parent.left === old) parent.left = nu;
  else parent.right = nu;
  if (nu) nu.parent = parent;
}

/** Trinode restructure at x (child y, grandparent z). Returns { a, b, c } in inorder; b takes z's place. */
function restructure(T, x) {
  const y = x.parent;
  const z = y.parent;
  let a, b, c, t1, t2, t3, t4;
  if (y === z.left && x === y.left) [a, b, c, t1, t2, t3, t4] = [x, y, z, x.left, x.right, y.right, z.right];
  else if (y === z.left) [a, b, c, t1, t2, t3, t4] = [y, x, z, y.left, x.left, x.right, z.right];
  else if (x === y.right) [a, b, c, t1, t2, t3, t4] = [z, y, x, z.left, y.left, x.left, x.right];
  else [a, b, c, t1, t2, t3, t4] = [z, x, y, z.left, x.left, x.right, y.right];
  replaceChild(T, z.parent, z, b);
  const hang = (p, l, r) => {
    p.left = l;
    p.right = r;
    if (l) l.parent = p;
    if (r) r.parent = p;
  };
  hang(a, t1, t2);
  hang(c, t3, t4);
  hang(b, a, c);
  return { a, b, c };
}

/* ---------- frames ---------- */

const HALF = 27; // between neighboring inorder slots (null leaves take every other slot)
const LEVEL = 64;
const NIL_DROP = 42;
export const kid = (k) => `k${k}`;
const nilId = (p, side) => `n${p}${side}`;

/**
 * One frame. tags / roles keyed by item or link id (node colors are roles already; roles here win, so use
 * them for links). nil: draw the null leaves. depth: write the black depth under every null leaf.
 */
export function rbFrame(tree, { nil = false, depth = false, tags = {}, roles = {}, caption, badge } = {}) {
  const items = [];
  const links = [];
  const R = {};
  const n = size(tree);
  let slot = 0;
  const x = () => (slot++ - n) * HALF;
  const place = (t, d, parent, side, blacks) => {
    if (!t) {
      const s = x();
      if (nil && parent) {
        const id = nilId(parent.key, side);
        items.push({ id, x: s, y: (d - 1) * LEVEL + NIL_DROP, shape: 'rect', w: 15, h: 15, text: '', sub: depth ? String(blacks) : undefined, pick: false });
        links.push({ id: `l${parent.key}${side}`, from: kid(parent.key), to: id });
        R[id] = 'rb-black';
      }
      return;
    }
    const b = blacks + (t.red ? 0 : 1);
    place(t.left, d + 1, t, 'L', b);
    items.push({ id: kid(t.key), x: x(), y: d * LEVEL, text: String(t.key) });
    R[kid(t.key)] = t.red ? 'rb-red' : 'rb-black';
    if (parent) links.push({ id: `l${parent.key}-${t.key}`, from: kid(parent.key), to: kid(t.key) });
    place(t.right, d + 1, t, 'R', b);
  };
  place(tree, 0, null, null, 0);
  if (!tree) items.push({ id: 'empty', x: 0, y: 0, shape: 'label', text: 'empty tree', cls: 'index', pick: false });
  return { items, links, roles: { ...R, ...roles }, tags, caption, badge };
}

/** Link roles along the search path for key (the edges walked from the root). */
function pathRoles(tree, key) {
  const roles = {};
  for (let t = tree; t && t.key !== key; ) {
    const next = key < t.key ? t.left : t.right;
    roles[next ? `l${t.key}-${next.key}` : `l${t.key}${key < t.key ? 'L' : 'R'}`] = 'path';
    t = next;
  }
  return roles;
}

const b = (s) => `<b>${s}</b>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const color = (n) => (n.red ? 'red' : 'black');
const leafOr = (n) => (n ? b(n.key) : 'a null leaf');

/* ---------- insertion ---------- */

export function insert(tree, key, { nil = false, badge = `insert ${key}` } = {}) {
  const T = { root: thaw(tree) };
  const frames = [];
  const steps = [];
  let restructures = 0;
  let recolorings = 0;
  const F = (o) => frames.push(rbFrame(freeze(T.root), { nil, badge, ...o }));
  const done = () => ({ tree: freeze(T.root), frames, steps, restructures, recolorings });

  F({ roles: pathRoles(tree, key), caption: `Insert ${b(key)}. First search for it as in any binary search tree: the highlighted edges are the path down to the null leaf where it belongs.` });

  let p = null;
  for (let t = T.root; t; t = key < t.key ? t.left : t.right) {
    if (t.key === key) {
      steps.push({ kind: 'exists', key });
      frames[0].caption = `${b(key)} is already in the tree, so there is nothing to insert.`;
      frames[0].tags = { [kid(key)]: ['found'] };
      return done();
    }
    p = t;
  }
  const x0 = { key, red: true, parent: p, left: null, right: null };
  if (!p) {
    x0.red = false;
    T.root = x0;
    steps.push({ kind: 'root', key });
    F({ caption: `The tree was empty: ${b(key)} becomes the root. A new node is red, but the root must be black, so color it ${b('black')}. Done.` });
    return done();
  }
  if (key < p.key) p.left = x0;
  else p.right = x0;
  const placed = `Put ${b(key)} where the search ended, as a ${b('red')} node with two null leaves. Red keeps every path\u2019s count of black nodes unchanged, so the depth property still holds.`;
  steps.push({ kind: 'place', key, parent: p.key });
  if (!p.red) {
    steps.push({ kind: 'ok', x: key, y: p.key });
    F({ tags: { [kid(key)]: ['x'] }, roles: pathRoles(tree, key), caption: `${placed} Its parent ${b(p.key)} is black, so no red node has a red child. ${b('Done')}, no repair needed.` });
    return done();
  }
  F({ tags: { [kid(key)]: ['x'], [kid(p.key)]: ['y'] }, roles: pathRoles(tree, key), caption: `${placed} But its parent ${b(p.key)} is red too: a ${b('double red')}. The red property is broken between x and its parent y.` });

  let x = x0;
  for (;;) {
    const y = x.parent;
    if (!y.red) {
      steps.push({ kind: 'ok', x: x.key, y: y.key });
      F({ tags: { [kid(x.key)]: ['x'] }, caption: `${b(x.key)} is red now, but its parent ${b(y.key)} is black: no double red is left. ${b('Done')}.` });
      break;
    }
    const z = y.parent; // y is red, so it is not the root
    const u = z.left === y ? z.right : z.left;
    const tags = { [kid(x.key)]: ['x'], [kid(y.key)]: ['y'], [kid(z.key)]: ['z'] };
    if (u) tags[kid(u.key)] = ['u'];
    else if (nil) tags[nilId(z.key, z.left === y ? 'R' : 'L')] = ['u'];
    const who = `x = ${b(x.key)}, its parent y = ${b(y.key)}, and the grandparent z = ${b(z.key)} (black: the tree was valid before, and y is red).`;
    if (!u || !u.red) {
      steps.push({ kind: 'double', x: x.key, y: y.key, z: z.key, u: u ? u.key : null, uncle: 'black' });
      F({ tags, caption: `Double red: ${who} y\u2019s sibling u is ${u ? b(u.key) : 'a null leaf'}, which is ${b('black')}. ${b('Case 1')}: a trinode restructure fixes it.` });
      const { a, b: mid, c } = restructure(T, x);
      mid.red = false;
      a.red = true;
      c.red = true;
      restructures++;
      steps.push({ kind: 'restructure', x: x.key, y: y.key, z: z.key, a: a.key, b: mid.key, c: c.key });
      F({ tags, caption: `restructure(x): of ${x.key}, ${y.key}, ${z.key}, the middle key in order is b = ${b(mid.key)}. It takes z\u2019s place with a = ${b(a.key)} and c = ${b(c.key)} as its children. Color b ${b('black')} and a, c ${b('red')}. Every path still passes the same number of black nodes, and no red node has a red child. ${b('Done')}: one restructure always ends the insertion.` });
      break;
    }
    steps.push({ kind: 'double', x: x.key, y: y.key, z: z.key, u: u.key, uncle: 'red' });
    F({ tags, caption: `Double red: ${who} y\u2019s sibling u = ${b(u.key)} is ${b('red')}. ${b('Case 2')}: recolor.` });
    y.red = false;
    u.red = false;
    const top = z === T.root;
    if (!top) z.red = true;
    recolorings++;
    steps.push({ kind: 'recolor', x: x.key, y: y.key, z: z.key, u: u.key, root: top });
    if (top) {
      F({ tags, caption: `Recolor: y = ${b(y.key)} and u = ${b(u.key)} become ${b('black')}. z = ${b(z.key)} would turn red, but it is the root, so it stays black: every root-to-leaf path gained one black node, all equally. ${b('Done')}.` });
      break;
    }
    F({ tags, caption: `Recolor: y = ${b(y.key)} and u = ${b(u.key)} become ${b('black')}, z = ${b(z.key)} becomes ${b('red')}. Every path through z still passes the same number of black nodes. But z is red now, so the double red may have moved up two levels: check z against its parent.` });
    x = z;
  }
  return done();
}

/* ---------- deletion ---------- */

export function remove(tree, key, { nil = true, badge = `remove ${key}` } = {}) {
  const T = { root: thaw(tree) };
  const frames = [];
  const steps = [];
  let restructures = 0;
  let adjustments = 0;
  let recolorings = 0;
  const F = (o) => frames.push(rbFrame(freeze(T.root), { nil, badge, ...o }));
  const done = () => ({ tree: freeze(T.root), frames, steps, restructures, adjustments, recolorings });

  let w = T.root;
  while (w && w.key !== key) w = key < w.key ? w.left : w.right;
  F({ roles: pathRoles(tree, key), tags: w ? { [kid(key)]: ['del'] } : {}, caption: w ? `Remove ${b(key)}. Search for it as in any binary search tree.` : `Remove ${b(key)}: the search ends at a null leaf, so ${key} is not in the tree. Nothing to do.` });
  if (!w) {
    steps.push({ kind: 'missing', key });
    return done();
  }
  let v = w;
  if (w.left && w.right) {
    v = w.right;
    while (v.left) v = v.left;
    steps.push({ kind: 'successor', key, s: v.key });
    F({ tags: { [kid(key)]: ['del'], [kid(v.key)]: ['s'] }, caption: `${b(key)} has two children. Its inorder successor ${b(v.key)}, the smallest key in its right subtree, has no left child. Move ${v.key} up into ${key}\u2019s node and remove the successor\u2019s node instead.` });
  }
  // v has at most one internal child; r takes v's place.
  const r = v.left ?? v.right;
  const z0 = v.parent;
  const side = z0 ? (z0.left === v ? 'L' : 'R') : null;
  const vTags = { [kid(v.key)]: ['v'] };
  if (r) vTags[kid(r.key)] = ['r'];
  else if (nil) vTags[nilId(v.key, 'L')] = ['r'];
  steps.push({ kind: 'remove', v: v.key, r: r ? r.key : null, vRed: v.red, rRed: Boolean(r && r.red) });
  F({
    tags: { ...vTags, ...(w !== v ? { [kid(key)]: ['del'] } : {}) },
    caption: `The node to remove is v = ${b(v.key)}, which has ${r ? `one child r = ${b(r.key)}` : 'no children, only null leaves'}. Remove v and let ${r ? 'r' : 'a null leaf r'} take its place.${w !== v ? ` (${v.key} itself survives, in ${key}\u2019s node.)` : ''}`,
  });
  if (w !== v) w.key = v.key;
  replaceChild(T, z0, v, r);
  const rTag = (rr, zz, sd) => (rr ? { [kid(rr.key)]: ['r'] } : nil && zz ? { [nilId(zz.key, sd)]: ['r'] } : {});
  if (v.red) {
    steps.push({ kind: 'easy', why: 'v red' });
    F({ tags: rTag(r, z0, side), caption: `v was ${b('red')}: removing it takes no black node off any path. Every property still holds. ${b('Done')}.` });
    return done();
  }
  if (r && r.red) {
    r.red = false;
    recolorings++;
    steps.push({ kind: 'easy', why: 'r red' });
    F({ tags: rTag(r, z0, side), caption: `v was black, so the paths through it lost a black node. But r = ${b(r.key)} is red: color it ${b('black')} and the count is restored. ${b('Done')}.` });
    return done();
  }
  steps.push({ kind: 'double-black', r: r ? r.key : null });
  F({ tags: rTag(r, z0, side), caption: `v was black and r is ${r ? 'black' : 'a null leaf (black)'}: every path through r now has one black node too few. Count r as ${b('double black')}, one extra black to place, and repair from there.` });

  let rr = r;
  let z = z0;
  let sd = side;
  for (;;) {
    if (!z) {
      steps.push({ kind: 'root' });
      F({ tags: rTag(rr, null, null), caption: `The double black reached the root. Drop the extra black: every path loses one black node, all equally. ${b('Done')}.` });
      break;
    }
    const y = sd === 'L' ? z.right : z.left; // internal: its side has at least one black node more than r's
    const base = { ...rTag(rr, z, sd), [kid(y.key)]: ['y'], [kid(z.key)]: ['z'] };
    if (y.red) {
      const x = sd === 'L' ? y.right : y.left;
      steps.push({ kind: 'adjust', r: rr ? rr.key : null, y: y.key, z: z.key, x: x.key });
      F({ tags: { ...base, [kid(x.key)]: ['x'] }, caption: `r\u2019s sibling y = ${b(y.key)} is ${b('red')}. ${b('Case 3')}: an adjustment. Take x = ${b(x.key)}, the child of y on the same side as y, and restructure(x): y rises above z.` });
      restructure(T, x);
      y.red = false;
      z.red = true;
      adjustments++;
      F({ tags: base, caption: `After the adjustment y = ${b(y.key)} is ${b('black')} and z = ${b(z.key)} is ${b('red')}; no path changed its black count. r is still double black, but its new sibling ${b((sd === 'L' ? z.right : z.left).key)} is black, so Case 1 or Case 2 finishes the job.` });
      continue;
    }
    const outer = sd === 'L' ? y.right : y.left;
    const inner = sd === 'L' ? y.left : y.right;
    const x = outer && outer.red ? outer : inner && inner.red ? inner : null;
    if (x) {
      const zRed = z.red;
      steps.push({ kind: 'case1', r: rr ? rr.key : null, y: y.key, z: z.key, x: x.key });
      F({ tags: { ...base, [kid(x.key)]: ['x'] }, caption: `r\u2019s sibling y = ${b(y.key)} is black and has a red child x = ${b(x.key)}. ${b('Case 1')}: restructure(x).` });
      const { a, b: mid, c } = restructure(T, x);
      mid.red = zRed;
      a.red = false;
      c.red = false;
      restructures++;
      F({ tags: { ...base, [kid(x.key)]: ['x'] }, caption: `restructure(x): the middle key b = ${b(mid.key)} takes z\u2019s place and z\u2019s old color (${zRed ? 'red' : 'black'}); a = ${b(a.key)} and c = ${b(c.key)} are black. The red node became a black one on r\u2019s side: r gets back its missing black and is plain black again. ${b('Done')}.` });
      break;
    }
    y.red = true;
    recolorings++;
    if (z.red) {
      z.red = false;
      steps.push({ kind: 'case2', r: rr ? rr.key : null, y: y.key, z: z.key, stop: true });
      F({ tags: base, caption: `r\u2019s sibling y = ${b(y.key)} is black with two black children. ${b('Case 2')}: recolor. y becomes ${b('red')} (y\u2019s side loses a black too) and z = ${b(z.key)}, which was red, becomes ${b('black')} (both sides gain one back). ${b('Done')}.` });
      break;
    }
    steps.push({ kind: 'case2', r: rr ? rr.key : null, y: y.key, z: z.key, stop: false });
    F({ tags: base, caption: `r\u2019s sibling y = ${b(y.key)} is black with two black children. ${b('Case 2')}: recolor. y becomes ${b('red')}, so both sides of z are one black short. z = ${b(z.key)} is already black, so it becomes the new ${b('double black')}: the problem moves up one level.` });
    rr = z;
    z = z.parent;
    sd = z ? (z.left === rr ? 'L' : 'R') : null;
    if (z) F({ tags: { ...rTag(rr, z, sd) }, caption: `Repeat with r = ${b(rr.key)}.` });
  }
  return done();
}

/* ---------- sequences ---------- */

export function fromKeys(keys) {
  let t = null;
  for (const k of keys) t = insert(t, k).tree;
  return t;
}

/** The insert frames of keys in order, starting from tree (default empty). */
export function buildFrames(keys, { tree = null, nil = false } = {}) {
  const frames = [];
  let t = tree;
  keys.forEach((k, i) => {
    const res = insert(t, k, { nil, badge: `insert ${k} (${i + 1} of ${keys.length})` });
    frames.push(...(i === 0 ? res.frames : res.frames.slice(1)));
    t = res.tree;
  });
  if (frames.length) frames.push(rbFrame(t, { nil, badge: 'done', caption: `All ${keys.length} keys are in. ${plural(size(t), 'node')}, height ${height(t)} (at most 2 log\u2082(n + 1) = ${(2 * Math.log2(size(t) + 1)).toFixed(1)}), black height ${blackHeight(t)}.` }));
  return { tree: t, frames };
}

/** The lesson's main insertion sequence: its last key recolors, then restructures. */
export const BUILD_KEYS = [50, 95, 75, 25, 60, 35, 15, 80, 85, 40];

/** Insert one key into a tree built from `keys`: one example per repair. */
export const INSERT_CASES = {
  line: { label: 'Uncle black', keys: [20, 10, 30, 5], key: 2 },
  bent: { label: 'Uncle black, bent', keys: [20, 10, 30, 5], key: 7 },
  recolor: { label: 'Uncle red', keys: [20, 10, 30, 5, 15, 25, 40], key: 2 },
  cascade: { label: 'Recolor, then restructure', keys: BUILD_KEYS.slice(0, -1), key: BUILD_KEYS.at(-1) },
};

/** The tree most removal examples start from (built by inserting these keys). */
export const REMOVE_KEYS = [75, 90, 15, 20, 55, 45, 35, 60, 50, 70];

/** Remove one key from a tree built from `keys`: one example per remedy. */
export const REMOVE_CASES = {
  easy: { label: 'r red', keys: REMOVE_KEYS, key: 60 },
  case1: { label: 'Case 1', keys: REMOVE_KEYS, key: 50 },
  case2: { label: 'Case 2', keys: [85, 35, 10, 55, 75, 95, 80, 90], key: 10 },
  up: { label: 'Case 2, moving up', keys: REMOVE_KEYS, key: 15 },
  case3: { label: 'Case 3', keys: REMOVE_KEYS, key: 90 },
  two: { label: 'Two children', keys: REMOVE_KEYS, key: 45 },
};

/* ---------- (2,4) view ---------- */

const KEY_W = 40;
const GROUP_GAP = 26;
const G_LEVEL = 96;

/**
 * Three frames: the tree with null leaves and black depths; every black node with its red children circled
 * (a (2,4) node); the red children raised into their black parent, so the groups form the (2,4) tree.
 */
export function twoFourFrames(tree) {
  const T = thaw(tree);
  const blacks = [];
  const walk = (n) => {
    if (!n) return;
    if (!n.red) blacks.push(n);
    walk(n.left);
    walk(n.right);
  };
  walk(T);
  const members = (g) => [g.left?.red && g.left, g, g.right?.red && g.right].filter(Boolean);
  const children = (g) => members(g).flatMap((m) => (m === g ? [g.left, g.right] : [m.left, m.right]).filter((c) => c && !c.red));

  const rb = rbFrame(tree, { nil: true, depth: true });
  const pos = new Map(rb.items.map((it) => [it.id, it]));
  // Group boxes come first so they are drawn under the keys. Zero size: invisible in the first frame.
  const boxes = (size) => blacks.map((g) => ({ id: `g${g.key}`, shape: 'rect', text: '', pick: false, ...size(g) }));
  const flat = boxes((g) => ({ x: pos.get(kid(g.key)).x, y: pos.get(kid(g.key)).y, w: 0, h: 0 }));
  const circled = boxes((g) => {
    const ms = members(g).map((m) => pos.get(kid(m.key)));
    const x0 = Math.min(...ms.map((m) => m.x));
    const x1 = Math.max(...ms.map((m) => m.x));
    const y1 = Math.max(...ms.map((m) => m.y));
    const top = pos.get(kid(g.key)).y;
    return { x: (x0 + x1) / 2, y: (top + y1) / 2, w: x1 - x0 + 50, h: y1 - top + 50 };
  });
  const bh = blackHeight(tree);
  const f1 = { ...rb, items: [...flat, ...rb.items], caption: `A red-black tree with its null leaves drawn as small black squares. The number under each null leaf is its ${b('black depth')}: black nodes on the path from the root down to it. All are ${b(bh)}.` };
  const bare = rbFrame(tree);
  const f2 = { ...bare, items: [...circled, ...bare.items], caption: `Circle every black node together with its red children (at most two, and a red node never has a red child, so the groups never overlap). Each group holds 1, 2 or 3 keys.` };

  // (2,4) layout: leaves of the group tree left to right, parents centered over their children.
  const items = [];
  const links = [];
  let cursor = 0;
  const place = (g, d) => {
    const ms = members(g);
    const w = ms.length * KEY_W;
    const cs = children(g);
    let cx;
    if (cs.length) {
      const xs = cs.map((c) => place(c, d + 1));
      cx = (xs[0] + xs.at(-1)) / 2;
      for (const c of cs) links.push({ id: `G${g.key}-${c.key}`, from: `g${g.key}`, to: `g${c.key}` });
    } else {
      cx = cursor + w / 2;
      cursor += w + GROUP_GAP;
    }
    items.push({ id: `g${g.key}`, x: cx, y: d * G_LEVEL, shape: 'rect', w: w + 10, h: 48, text: '', pick: false });
    ms.forEach((m, i) => items.push({ id: kid(m.key), x: cx - w / 2 + KEY_W / 2 + i * KEY_W, y: d * G_LEVEL, text: String(m.key) }));
    return cx;
  };
  if (T) place(T, 0);
  const shift = rb.items.length ? (Math.min(...rb.items.map((i) => i.x)) + Math.max(...rb.items.map((i) => i.x))) / 2 - (cursor - GROUP_GAP) / 2 : 0;
  for (const it of items) it.x += shift;
  items.sort((p, q) => (p.id[0] === 'g' ? 0 : 1) - (q.id[0] === 'g' ? 0 : 1));
  const R = {};
  for (const n of keysOf(tree)) R[kid(n)] = rb.roles[kid(n)];
  const f3 = { items, links, roles: R, tags: {}, caption: `Pull each group\u2019s red keys up into one node: the result is a ${b('(2,4) tree')}. A node with k keys has k + 1 children (null leaves below the bottom row), and every path from the root to a null leaf crosses the same number of nodes, ${b(bh)}: the black depth, because each (2,4) node holds exactly one black key.` };
  return [f1, f2, f3];
}

/* ---------- hero ---------- */

/** The first seven keys: 75 restructures, 25 recolors at the root, 35 recolors again. */
export function heroFrames() {
  return buildFrames(BUILD_KEYS.slice(0, 7)).frames;
}
