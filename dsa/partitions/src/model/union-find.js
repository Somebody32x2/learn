/**
 * Union-find (disjoint sets): model and frame builders (no DOM). Every figure and quiz answer in the
 * tree chapters of partitions/ comes from here, and graphs/ runs Kruskal's clusters on it.
 *
 * Elements are 0..n-1. The structure is a forest stored in one array: parent[x] is x's parent, and a root
 * points to itself (parent[r] = r); the root names the set. size[r] is the number of elements in r's tree
 * (kept for every variant, but only union by size reads it).
 *
 *   OPS / BUILD16 / FINDS16       the lesson's operation sequences
 *   run(n, ops, { bySize, compress, from })   { parent, size, steps }   one step per event, with snapshots;
 *                                 from: a { parent, size } to start from instead of n singletons
 *   components(n, ops)            reference: brute-force component labels (relabel a whole set on union)
 *   rootOf(parent, x)             the root reached by following parent pointers (no changes)
 *   depth(parent, x)              pointer hops from x to its root
 *   heights(parent)               { root: height of its tree }
 *   logStar(n)                    how many times log2 must be applied to n to reach 1 or less
 *   subtreeSizes(parent)          how many elements each node's subtree holds now
 *   staleSizes({ parent, size })  non-roots whose stored size no longer matches their subtree (compression)
 *   forestFrame(state, opts)      one frame: the forest (child -> parent arrows), the parent array below
 *   runFrames(n, ops, opts)       one frame per step of run(n, ops, opts)
 *   heroFrames()                  a short looping showcase (union by size with path compression)
 *
 * ops: ['union', a, b] or ['find', x]. Follows the tree-based partition
 * union(a, b) first finds both roots; union by SIZE makes the root of the
 * smaller tree a child of the root of the larger one (ties: a's root goes under b's root, as with the naive
 * union, which always puts a's root under b's root). find with path compression points every node on the
 * path straight at the root. With both, m operations on n elements take O(m log* n) time, even
 * O(m alpha(n)) (Tarjan).
 *
 * Steps: init | find { x, path, root } | compress { moved, root } | roots { a, b, pa, pb, same } |
 *        link { a, b, child, top, sizes }. Every step also has parent, size (copies) and op (its index).
 * Item ids: element node `v<x>`, parent-array cell `p<x>`, index label under it `i<x>`, row caption `phead`.
 * Link ids: `e<x>-<p>` (x's pointer to its parent p; a rewired pointer is a new link, so it flashes).
 */

/** Figure 1: the same unions, naive (height 5) or by size (height 2), then one find. */
export const OPS = [
  ['union', 0, 1],
  ['union', 1, 2],
  ['union', 2, 3],
  ['union', 4, 5],
  ['union', 3, 5],
  ['union', 6, 7],
  ['union', 5, 7],
  ['find', 0],
];

/** Figure 2: sixteen elements joined in equal pairs by size (the worst case: height log2 16 = 4) ... */
export const BUILD16 = [
  ...Array.from({ length: 8 }, (_, k) => ['union', 2 * k, 2 * k + 1]),
  ...Array.from({ length: 4 }, (_, k) => ['union', 4 * k + 1, 4 * k + 3]),
  ['union', 3, 7],
  ['union', 11, 15],
  ['union', 7, 15],
];
/** ... then finds with path compression. */
export const FINDS16 = [
  ['find', 0],
  ['find', 2],
  ['find', 8],
];

export function rootOf(parent, x) {
  while (parent[x] !== x) x = parent[x];
  return x;
}

export function depth(parent, x) {
  let d = 0;
  while (parent[x] !== x) {
    x = parent[x];
    d++;
  }
  return d;
}

export function heights(parent) {
  const out = {};
  parent.forEach((_, x) => {
    const r = rootOf(parent, x);
    out[r] = Math.max(out[r] ?? 0, depth(parent, x));
  });
  return out;
}

export const maxHeight = (parent) => Math.max(0, ...Object.values(heights(parent)));

export function logStar(n) {
  let k = 0;
  while (n > 1) {
    n = Math.log2(n);
    k++;
  }
  return k;
}

export function subtreeSizes(parent) {
  const count = Array(parent.length).fill(0);
  parent.forEach((_, x) => {
    for (let v = x; ; v = parent[v]) {
      count[v]++;
      if (parent[v] === v) break;
    }
  });
  return count;
}

export function staleSizes({ parent, size }) {
  const now = subtreeSizes(parent);
  return parent.map((_, x) => x).filter((x) => parent[x] !== x && size[x] !== now[x]);
}

export function run(n, ops, { bySize = true, compress = false, from } = {}) {
  const parent = from ? [...from.parent] : Array.from({ length: n }, (_, x) => x);
  const size = from ? [...from.size] : Array(n).fill(1);
  const steps = [];
  let op = -1;
  const snap = (s) => steps.push({ ...s, op, parent: [...parent], size: [...size] });
  const climb = (x) => {
    const path = [x];
    while (parent[path.at(-1)] !== path.at(-1)) path.push(parent[path.at(-1)]);
    return path;
  };
  /** Point every node of the path at its last node, the root. Returns the nodes whose pointer changed. */
  const squash = (path) => {
    const root = path.at(-1);
    const moved = path.filter((v) => parent[v] !== root && v !== root);
    for (const v of moved) parent[v] = root;
    return moved;
  };

  snap({ kind: 'init' });
  for (const [kind, a, b] of ops) {
    op++;
    if (kind === 'find') {
      const path = climb(a);
      const root = path.at(-1);
      snap({ kind: 'find', x: a, path, root });
      if (compress) {
        const moved = squash(path);
        if (moved.length) snap({ kind: 'compress', moved, root, paths: [path] });
      }
      continue;
    }
    const pa = climb(a);
    const pb = climb(b);
    const ra = pa.at(-1);
    const rb = pb.at(-1);
    snap({ kind: 'roots', a, b, pa, pb, same: ra === rb });
    if (compress) {
      const moved = [...squash(pa), ...squash(pb)];
      if (moved.length) snap({ kind: 'compress', moved, root: null, paths: [pa, pb] });
    }
    if (ra === rb) continue;
    let child = ra;
    let top = rb;
    if (bySize && size[ra] > size[rb]) [child, top] = [rb, ra];
    const sizes = [size[child], size[top]];
    parent[child] = top;
    size[top] += size[child];
    snap({ kind: 'link', a, b, child, top, sizes });
  }
  return { parent, size, steps };
}

/** Reference: every element carries a set label; union relabels all of b's set. O(n) per union. */
export function components(n, ops) {
  const label = Array.from({ length: n }, (_, x) => x);
  const after = [];
  for (const [kind, a, b] of ops) {
    if (kind === 'union' && label[a] !== label[b]) {
      const old = label[b];
      for (let x = 0; x < n; x++) if (label[x] === old) label[x] = label[a];
    }
    after.push([...label]);
  }
  return after;
}

/* ---------- frames ---------- */

const PITCH = 50; // between neighboring leaves
const GAP = 18; // extra room between trees
const LEVEL = 66;
const CELL = 46; // parent-array pitch
const ARRAY_GAP = 84; // from the deepest level to the array row

/**
 * One frame. state: { parent, size }. opts:
 *   sizes: true draws each root's tree size as a pill above it, 'all' every node's stored size;
 *   array: draw the parent array (default true);
 *   arrayY: fixes the array row (runFrames sets it so the row never moves); roles / tags keyed by id.
 */
export function forestFrame({ parent, size }, { sizes = false, array = true, arrayY, roles = {}, tags = {}, caption, badge } = {}) {
  const n = parent.length;
  const kids = Array.from({ length: n }, () => []);
  const roots = [];
  parent.forEach((p, x) => (p === x ? roots.push(x) : kids[p].push(x)));
  // Order subtrees by their smallest element, so a tree keeps its place while it grows.
  const least = [];
  const low = (x) => (least[x] ??= Math.min(x, ...kids[x].map(low)));
  const order = (xs) => xs.sort((a, b) => low(a) - low(b));
  order(roots);

  const items = [];
  const links = [];
  const leafCount = (x) => (kids[x].length ? kids[x].reduce((s, c) => s + leafCount(c), 0) : 1);
  const total = roots.reduce((s, r) => s + leafCount(r), 0);
  let cursor = -((total - 1) * PITCH + (roots.length - 1) * GAP) / 2;
  let deepest = 0;
  const place = (x, d) => {
    deepest = Math.max(deepest, d);
    let nx;
    if (!kids[x].length) {
      nx = cursor;
      cursor += PITCH;
    } else {
      const xs = order(kids[x]).map((c) => place(c, d + 1));
      nx = (xs[0] + xs.at(-1)) / 2;
    }
    items.push({ id: `v${x}`, x: nx, y: d * LEVEL, text: String(x) });
    if (parent[x] !== x) links.push({ id: `e${x}-${parent[x]}`, from: `v${x}`, to: `v${parent[x]}`, directed: true });
    return nx;
  };
  for (const r of roots) {
    place(r, 0);
    cursor += GAP;
  }

  const T = { ...tags };
  if (sizes) for (let x = 0; x < n; x++) if (sizes === 'all' || parent[x] === x) T[`v${x}`] = [...(T[`v${x}`] ?? []), String(size[x])];

  if (array) {
    const y = arrayY ?? deepest * LEVEL + ARRAY_GAP;
    const x0 = -((n - 1) * CELL) / 2;
    items.push({ id: 'phead', x: x0 - 56, y, shape: 'label', text: 'parent', cls: 'index', pick: false });
    for (let x = 0; x < n; x++) {
      items.push({ id: `p${x}`, x: x0 + x * CELL, y, shape: 'rect', w: 40, h: 32, text: String(parent[x]), pick: false });
      items.push({ id: `i${x}`, x: x0 + x * CELL, y: y + 29, shape: 'label', text: String(x), cls: 'index', pick: false });
    }
  }
  return { items, links, roles, tags: T, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const plural = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
const arrows = (path) => path.join(' \u2192 ');
const hops = (path) => plural(path.length - 1, 'hop');

function climbText(x, path) {
  return path.length === 1 ? `${x} is a root` : `${arrows(path)} (${hops(path)})`;
}

function caption(s, { bySize, compress }, n) {
  switch (s.kind) {
    case 'init':
      return `makeCluster(x) for x = 0 to ${n - 1}: ${n} one-element clusters. Each element is the root of its own tree, its cluster\u2019s leader: ${b('parent[x] = x')}.`;
    case 'find':
      return `find(${s.x}): follow parent pointers up, ${climbText(s.x, s.path)}. The root ${b(s.root)} is the leader.${!compress ? '' : s.path.length <= 2 ? ' Every node on the path already points at the root: nothing to compress.' : ''}`;
    case 'compress':
      return `${b('Path compression')}: ${s.moved.map((v) => `parent[${v}]`).join(', ')} ${s.moved.length === 1 ? 'is' : 'are'} set to the root${s.root == null ? '' : ` ${s.root}`}. Every node the find passed now points ${b('straight at the root')}, so the next find from any of them takes one hop.`;
    case 'roots': {
      const head = `union(${s.a}, ${s.b}): find both roots. find(${s.a}): ${climbText(s.a, s.pa)}. find(${s.b}): ${climbText(s.b, s.pb)}.`;
      return s.same ? `${head} Same root ${b(s.pa.at(-1))}: ${s.a} and ${s.b} are ${b('already in one cluster')}, so union does nothing.` : `${head} Two different roots, ${b(s.pa.at(-1))} and ${b(s.pb.at(-1))}: two clusters to merge.`;
    }
    case 'link': {
      const why = !bySize
        ? `Naive union: the root of ${s.a}\u2019s tree always goes under the root of ${s.b}\u2019s.`
        : s.sizes[0] === s.sizes[1]
          ? `Union by size: both trees have ${plural(s.sizes[0], 'element')}, a tie, so ${s.a}\u2019s root goes under ${s.b}\u2019s.`
          : `Union by size: ${s.child}\u2019s tree has ${plural(s.sizes[0], 'element')}, ${s.top}\u2019s has ${s.sizes[1]}: the ${b('smaller')} tree goes under the larger.`;
      return `${why} Link ${b(`parent[${s.child}] = ${s.top}`)}${bySize ? `; the size of ${s.top}\u2019s tree becomes ${s.sizes[1]} + ${s.sizes[0]} = ${b(s.sizes[0] + s.sizes[1])}` : ''}. One pointer changes: O(1) once the roots are known.`;
    }
  }
}

const pathRoles = (roles, path, start) => {
  path.forEach((v, k) => {
    roles[`v${v}`] = k === path.length - 1 ? 'found' : v === start ? 'visit' : 'path';
    if (k) roles[`e${path[k - 1]}-${v}`] = 'path';
  });
};

/**
 * One frame per step. opts: { bySize, compress } as for run; start: index of the first op that gets
 * frames (the first frame then shows the forest before it, with `intro` as its caption); array.
 */
export function runFrames(n, ops, { bySize = true, compress = false, start = 0, intro, array = true } = {}) {
  const r = run(n, ops, { bySize, compress });
  const first = r.steps.findIndex((s) => s.op >= start);
  const steps = r.steps.slice(Math.max(0, first - 1));
  // The array row sits below the deepest level any frame reaches, so it never moves.
  const arrayY = Math.max(...steps.map((s) => maxHeight(s.parent))) * LEVEL + ARRAY_GAP;
  return steps.map((s, k) => {
    const roles = {};
    if (s.kind === 'find') pathRoles(roles, s.path, s.x);
    if (s.kind === 'roots') {
      pathRoles(roles, s.pa, s.a);
      pathRoles(roles, s.pb, s.b);
    }
    if (s.kind === 'compress') {
      for (const path of s.paths) {
        roles[`v${path.at(-1)}`] = 'found';
        for (const v of path.slice(0, -1)) roles[`v${v}`] = 'path';
      }
      for (const v of s.moved) {
        roles[`v${v}`] = 'new';
        roles[`e${v}-${s.parent[v]}`] = 'found';
        if (array) roles[`p${v}`] = 'new';
      }
    }
    if (s.kind === 'link') {
      roles[`v${s.child}`] = 'new';
      roles[`v${s.top}`] = 'found';
      roles[`e${s.child}-${s.top}`] = 'found';
      if (array) roles[`p${s.child}`] = 'new';
    }
    if (k === 0 && start > 0) return forestFrame(s, { sizes: bySize, array, arrayY, caption: intro, badge: `height ${maxHeight(s.parent)}` });
    return forestFrame(s, { sizes: bySize, array, arrayY, roles, caption: caption(s, { bySize, compress }, n), badge: `height ${maxHeight(s.parent)}` });
  });
}

export function heroFrames() {
  return runFrames(8, OPS, { bySize: true, compress: true, array: false });
}
