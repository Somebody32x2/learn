/**
 * Segment trees and Fenwick (binary indexed) trees: model and frame builders (no DOM). Every figure and
 * quiz answer in the range-trees chapter comes from here.
 *
 * The problem: an array A[1..n] (1-based throughout; a JS array `a` holds A[i] at a[i - 1]) with
 * point updates add(i, delta) (A[i] += delta) and range sums sum(l, r) = A[l] + ... + A[r].
 * Goodrich & Tamassia do not cover these structures; the conventions are the usual ones:
 *
 * Segment tree: node k covers [lo, hi]; the root is k = 1 and covers [1, n]; node k with lo < hi has
 * children 2k over [lo, mid] and 2k + 1 over [mid + 1, hi], mid = floor((lo + hi) / 2). Each node stores
 * the sum of its interval. A query recurses from the root: a node inside [l, r] is used whole (covered),
 * a node outside it is skipped (disjoint), anything else asks both children (partial).
 * Fenwick tree: T[i] = A[i - lowbit(i) + 1] + ... + A[i], lowbit(i) = i & -i (the lowest set bit).
 * prefix(i) adds T[i] and moves to i - lowbit(i) until i = 0; add(i, delta) adds delta to T[i] and
 * moves to i + lowbit(i) while i <= n; sum(l, r) = prefix(r) - prefix(l - 1).
 *
 *   A                                   the lesson's array (n = 8)
 *   lowbit(i), bin(i, bits), prefixSums(a)
 *   segBuild(a)                         { n, nodes }   nodes[k] = { k, lo, hi, sum, depth } (sparse array)
 *   segQuery(tree, l, r)                { sum, steps: [{ k, kind: partial|cover|disjoint, total }], cover }
 *   segAdd(tree, i, delta)              { tree, path }   a new tree; path: root-to-leaf node numbers
 *   segFrame(tree, opts)                one frame: the tree, every node's sum, its interval under it
 *   segQueryFrames(a, l, r), segAddFrames(a, i, delta)
 *   fenBuild(a)                         T (length n + 1, T[0] unused)
 *   fenPrefix(T, i)                     { sum, path }   path: the cells read, in order
 *   fenAdd(T, i, delta)                 { T, path }     a new array; path: the cells changed
 *   fenFrame(a, T, opts)                one frame: T[i] as a bar over the cells it covers, A below, i in binary
 *   fenPrefixFrames(a, i), fenRangeFrames(a, l, r), fenAddFrames(a, i, delta)
 *   heroFrames()                        a short looping showcase (a segment-tree query)
 *
 * Segment-tree item ids: node `s<k>`, query bar under the leaves `qbar`. Link ids: `se<k>` (parent to k).
 * Fenwick item ids: bar `t<i>`, array cell `a<i>`, index label `x<i>`, binary label `b<i>`, row captions
 * `thead`, `ahead`. No links.
 */

/** The lesson's array A[1..8]. */
export const A = [5, 2, 7, 3, 6, 1, 8, 4];

export const lowbit = (i) => i & -i;
export const bin = (i, bits) => i.toString(2).padStart(bits, '0');
export const bitsFor = (n) => Math.max(1, Math.ceil(Math.log2(n + 1)));

/** P[0..n]: P[i] = A[1] + ... + A[i]. */
export function prefixSums(a) {
  const P = [0];
  for (const v of a) P.push(P.at(-1) + v);
  return P;
}

/* ---------- segment tree ---------- */

export function segBuild(a) {
  const n = a.length;
  const nodes = [];
  const build = (k, lo, hi, depth) => {
    if (lo === hi) nodes[k] = { k, lo, hi, depth, sum: a[lo - 1] };
    else {
      const mid = Math.floor((lo + hi) / 2);
      const s = build(2 * k, lo, mid, depth + 1) + build(2 * k + 1, mid + 1, hi, depth + 1);
      nodes[k] = { k, lo, hi, depth, sum: s };
    }
    return nodes[k].sum;
  };
  if (n) build(1, 1, n, 0);
  return { n, nodes };
}

export const segHeight = (n) => (n <= 1 ? 0 : Math.ceil(Math.log2(n)));

export function segQuery(tree, l, r) {
  const steps = [];
  const cover = [];
  let total = 0;
  const visit = (k) => {
    const { lo, hi, sum } = tree.nodes[k];
    if (hi < l || r < lo) return steps.push({ k, kind: 'disjoint', total });
    if (l <= lo && hi <= r) {
      total += sum;
      cover.push(k);
      return steps.push({ k, kind: 'cover', total });
    }
    steps.push({ k, kind: 'partial', total });
    visit(2 * k);
    visit(2 * k + 1);
  };
  visit(1);
  return { sum: total, steps, cover };
}

export function segAdd(tree, i, delta) {
  const nodes = tree.nodes.map((nd) => nd && { ...nd });
  const path = [];
  let k = 1;
  for (;;) {
    nodes[k].sum += delta;
    path.push(k);
    const { lo, hi } = nodes[k];
    if (lo === hi) break;
    k = i <= Math.floor((lo + hi) / 2) ? 2 * k : 2 * k + 1;
  }
  return { tree: { n: tree.n, nodes }, path };
}

const SEG_PITCH = 76; // between neighboring leaves
const SEG_LEVEL = 74;
const iv = ({ lo, hi }) => (lo === hi ? `[${lo}]` : `[${lo}, ${hi}]`);
const ivc = ({ lo, hi }) => (lo === hi ? `[${lo}]` : `[${lo},${hi}]`);

/**
 * One frame. roles keyed by item/link id. bar: { lo, hi, text } draws a box under those leaves (the query
 * range or the updated index). leafY: fixes the leaf row's depth (defaults to the tree height).
 */
export function segFrame(tree, { roles = {}, tags = {}, bar, caption, badge } = {}) {
  const items = [];
  const links = [];
  const x = (lo, hi) => ((lo + hi) / 2 - (tree.n + 1) / 2) * SEG_PITCH;
  const h = segHeight(tree.n);
  for (const nd of tree.nodes) {
    if (!nd) continue;
    items.push({ id: `s${nd.k}`, x: x(nd.lo, nd.hi), y: nd.depth * SEG_LEVEL, text: String(nd.sum), sub: ivc(nd) });
    if (nd.k > 1) links.push({ id: `se${nd.k}`, from: `s${nd.k >> 1}`, to: `s${nd.k}` });
  }
  if (bar) {
    items.push({ id: 'qbar', x: x(bar.lo, bar.hi), y: h * SEG_LEVEL + 56, shape: 'rect', w: (bar.hi - bar.lo + 1) * SEG_PITCH - 10, h: 26, text: bar.text, cls: bar.cls, pick: false });
  }
  return { items, links, roles, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const plural = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
const sgn = (d) => (d < 0 ? `\u2212 ${-d}` : `+ ${d}`);

export function segQueryFrames(a, l, r) {
  const tree = segBuild(a);
  const q = segQuery(tree, l, r);
  const bar = { lo: l, hi: r, text: `sum(${l}, ${r})` };
  const roles = { qbar: 'warn' };
  const frames = [
    segFrame(tree, {
      roles: { ...roles },
      bar,
      badge: 'total 0',
      caption: `sum(${l}, ${r}): add A[${l}] through A[${r}]. Each node holds the sum of the interval under it. Start at the root, which covers [1, ${tree.n}], and split only where a node sticks out of [${l}, ${r}].`,
    }),
  ];
  for (const s of q.steps) {
    const nd = tree.nodes[s.k];
    const role = { partial: 'info', cover: 'found', disjoint: 'dim' }[s.kind];
    roles[`s${s.k}`] = role;
    if (s.k > 1) roles[`se${s.k}`] = s.kind === 'disjoint' ? 'dim' : 'path';
    const text = {
      partial: `${iv(nd)} overlaps [${l}, ${r}] only in part: its sum ${nd.sum} includes values outside the range, so ${b('ask both children')}.`,
      cover: `${iv(nd)} lies ${b('inside')} [${l}, ${r}]: take its sum ${b(nd.sum)} whole, without going further down. Total so far: ${b(s.total)}.`,
      disjoint: `${iv(nd)} ${b('misses')} [${l}, ${r}] completely: it adds 0. Stop here.`,
    }[s.kind];
    frames.push(segFrame(tree, { roles: { ...roles, [`s${s.k}`]: s.kind === 'partial' ? 'visit' : role }, bar, badge: `total ${s.total}`, caption: text }));
  }
  const used = q.cover.map((k) => tree.nodes[k]);
  frames.push(
    segFrame(tree, {
      roles: { ...roles },
      bar,
      badge: `total ${q.sum}`,
      caption: `Done: sum(${l}, ${r}) = ${used.map((nd) => nd.sum).join(' + ')} = ${b(q.sum)}, from ${plural(used.length, 'covering node')} (${used.map(iv).join(', ')}), ${plural(q.steps.length, 'node')} visited in all. The covering nodes split [${l}, ${r}] into pieces, at most 2 per level.`,
    }),
  );
  return frames;
}

export function segAddFrames(a, i, delta) {
  const tree = segBuild(a);
  const { tree: after, path } = segAdd(tree, i, delta);
  const bar = { lo: i, hi: i, text: `A[${i}] ${delta < 0 ? '\u2212' : '+'}${Math.abs(delta)}` };
  const roles = { qbar: 'warn' };
  const frames = [
    segFrame(tree, {
      roles: { ...roles, ...Object.fromEntries(path.map((k) => [`s${k}`, 'path'])), ...Object.fromEntries(path.slice(1).map((k) => [`se${k}`, 'path'])) },
      bar,
      caption: `add(${i}, ${delta}): A[${i}] goes from ${a[i - 1]} to ${a[i - 1] + delta}. Which sums change? Exactly the nodes whose interval contains ${i}: one per level, the ${b('path from the root to the leaf')} [${i}].`,
    }),
  ];
  const cur = { n: tree.n, nodes: tree.nodes.map((nd) => nd && { ...nd }) };
  path.forEach((k, step) => {
    cur.nodes[k] = { ...after.nodes[k] };
    for (const p of path.slice(0, step + 1)) roles[`s${p}`] = 'new';
    for (const p of path.slice(step + 1)) roles[`s${p}`] = 'path';
    for (const p of path.slice(1)) roles[`se${p}`] = 'path';
    const nd = after.nodes[k];
    const leaf = nd.lo === nd.hi;
    const mid = Math.floor((nd.lo + nd.hi) / 2);
    const next = leaf ? '' : i <= mid ? ` ${i} \u2264 ${mid}: go left, to ${iv({ lo: nd.lo, hi: mid })}.` : ` ${i} &gt; ${mid}: go right, to ${iv({ lo: mid + 1, hi: nd.hi })}.`;
    frames.push(
      segFrame(cur, {
        roles: { ...roles, [`s${k}`]: leaf ? 'found' : 'new' },
        bar,
        caption: leaf
          ? `The leaf [${i}]: ${tree.nodes[k].sum} ${sgn(delta)} = ${b(nd.sum)}. Done: ${plural(path.length, 'node')} changed, one per level, O(log n). Every other node\u2019s interval misses ${i}, so its sum is still right.`
          : `${iv(nd)} contains ${i}: its sum ${tree.nodes[k].sum} ${sgn(delta)} = ${b(nd.sum)}.${next}`,
      }),
    );
  });
  return frames;
}

/* ---------- Fenwick tree ---------- */

export function fenBuild(a) {
  const n = a.length;
  const T = Array(n + 1).fill(0);
  // Linear build: each cell passes its finished total to the next cell that covers it.
  for (let i = 1; i <= n; i++) {
    T[i] += a[i - 1];
    const j = i + lowbit(i);
    if (j <= n) T[j] += T[i];
  }
  return T;
}

export function fenPrefix(T, i) {
  const path = [];
  let sum = 0;
  for (; i > 0; i -= lowbit(i)) {
    sum += T[i];
    path.push(i);
  }
  return { sum, path };
}

export function fenAdd(T, i, delta) {
  const out = [...T];
  const path = [];
  for (; i < T.length; i += lowbit(i)) {
    out[i] += delta;
    path.push(i);
  }
  return { T: out, path };
}

export const fenRange = (T, l, r) => fenPrefix(T, r).sum - fenPrefix(T, l - 1).sum;

/** The interval [lo, hi] of A that T[i] covers. */
export const covers = (i) => [i - lowbit(i) + 1, i];

const F_PITCH = 70;
const F_ROW = 42;
const F_BAR_H = 30;

/**
 * One frame. a: the array (drawn in the bottom row), T: the Fenwick array. roles keyed by item id.
 * values: false draws bars labeled T[i] only (pick quizzes); pitch overrides the column width;
 * current: the index whose binary label is highlighted.
 */
export function fenFrame(a, T, { roles = {}, tags = {}, values = true, pitch = F_PITCH, current, caption, badge } = {}) {
  const n = a.length;
  const bits = bitsFor(n);
  const levels = Math.floor(Math.log2(n)) + 1;
  const x = (i) => (i - (n + 1) / 2) * pitch;
  const items = [];
  // Bars: one row per value of lowbit, shortest (lowbit 1) at the bottom.
  for (let i = 1; i <= n; i++) {
    const [lo, hi] = covers(i);
    const level = Math.log2(lowbit(i));
    items.push({
      id: `t${i}`,
      x: (x(lo) + x(hi)) / 2,
      y: -(level + 1) * F_ROW - 12,
      shape: 'rect',
      w: (hi - lo + 1) * pitch - 8,
      h: F_BAR_H,
      text: values ? `T[${i}] ${T[i]}` : `T[${i}]`,
    });
  }
  const left = x(1) - pitch / 2 - 22;
  items.push({ id: 'thead', x: left, y: -((levels + 1) / 2) * F_ROW - 12, shape: 'label', text: 'T', cls: 'index', pick: false });
  items.push({ id: 'ahead', x: left, y: 0, shape: 'label', text: 'A', cls: 'index', pick: false });
  for (let i = 1; i <= n; i++) {
    items.push({ id: `a${i}`, x: x(i), y: 0, shape: 'rect', w: Math.min(44, pitch - 8), h: 30, text: String(a[i - 1]), pick: false });
    items.push({ id: `x${i}`, x: x(i), y: 28, shape: 'label', text: String(i), cls: 'index', pick: false });
    items.push({ id: `b${i}`, x: x(i), y: 46, shape: 'label', text: bin(i, bits), cls: i === current ? 'pointer' : 'index', pick: false });
  }
  return { items, links: [], roles, tags, caption, badge };
}

const lowText = (i, bits) => `${i} = ${bin(i, bits)}, lowbit(${i}) = ${lowbit(i)}`;
const range = (i) => {
  const [lo, hi] = covers(i);
  return lo === hi ? `A[${lo}]` : `A[${lo}..${hi}]`;
};

/** Walk prefix(i). sign: 1 adds the cells (role found), -1 subtracts them (role remove). */
function prefixWalk(a, T, i, { roles, frames, sign = 1, label = `prefix(${i})`, done }) {
  const bits = bitsFor(a.length);
  const { path, sum } = fenPrefix(T, i);
  let acc = 0;
  const role = sign > 0 ? 'found' : 'remove';
  const start = i;
  for (const j of path) {
    acc += T[j];
    roles[`t${j}`] = role;
    const [lo, hi] = covers(j);
    for (let c = lo; c <= hi; c++) roles[`a${c}`] = role;
    const next = j - lowbit(j);
    frames.push(
      fenFrame(a, T, {
        roles: { ...roles, [`t${j}`]: 'visit' },
        current: j,
        badge: label,
        caption: `${lowText(j, bits)}. T[${j}] holds ${range(j)} = ${b(T[j])}; ${label} so far: ${b(acc)}. Clear the lowest 1 bit: i = ${j} \u2212 ${lowbit(j)} = ${next}${next ? ` = ${bin(next, bits)}` : ''}.`,
      }),
    );
  }
  if (!path.length) {
    frames.push(fenFrame(a, T, { roles: { ...roles }, badge: label, caption: `${label}: i = 0 already, an empty sum: ${b(0)}.` }));
  }
  frames.push(
    fenFrame(a, T, {
      roles: { ...roles },
      badge: label,
      caption: done ?? `i = 0: stop. ${label} = ${path.map((j) => T[j]).join(' + ') || '0'} = ${b(sum)}, from ${plural(path.length, 'cell')}: one per 1 bit of ${start} = ${bin(start, bits)}. The bars it read tile A[1..${start}] with no gaps and no overlaps.`,
    }),
  );
}

export function fenPrefixFrames(a, i) {
  const T = fenBuild(a);
  const bits = bitsFor(a.length);
  const frames = [fenFrame(a, T, { current: i, badge: `prefix(${i})`, caption: `prefix(${i}) = A[1] + \u2026 + A[${i}]. Start at i = ${i} = ${bin(i, bits)}: T[i] covers A[i \u2212 lowbit(i) + 1..i], the last lowbit(i) cells up to i.` })];
  prefixWalk(a, T, i, { roles: {}, frames });
  return frames;
}

export function fenRangeFrames(a, l, r) {
  const T = fenBuild(a);
  const bits = bitsFor(a.length);
  const frames = [fenFrame(a, T, { badge: `sum(${l}, ${r})`, caption: `sum(${l}, ${r}) = prefix(${r}) \u2212 prefix(${l - 1}): everything up to ${r}, minus everything before ${l}. A Fenwick tree only answers prefixes, and subtraction does the rest.` })];
  const roles = {};
  const right = fenPrefix(T, r).sum;
  const left = fenPrefix(T, l - 1).sum;
  prefixWalk(a, T, r, { roles, frames, done: `prefix(${r}) = ${b(right)}. Now subtract prefix(${l - 1}), starting at i = ${l - 1}${l > 1 ? ` = ${bin(l - 1, bits)}` : ''}.` });
  prefixWalk(a, T, l - 1, { roles, frames, sign: -1, label: `prefix(${l - 1})`, done: `prefix(${l - 1}) = ${b(left)}${l > 1 ? `, from the red ${fenPrefix(T, l - 1).path.length === 1 ? 'bar' : 'bars'}: they cover A[1..${l - 1}], everything before ${l}` : ''}.` });
  // The cells in [l, r] are added and never subtracted.
  const final = {};
  for (const [id, role] of Object.entries(roles)) if (id.startsWith('t')) final[id] = role;
  for (let c = 1; c <= a.length; c++) if (c >= l && c <= r) final[`a${c}`] = 'found';
  frames.push(fenFrame(a, T, { roles: final, badge: `sum(${l}, ${r})`, caption: `sum(${l}, ${r}) = ${right} \u2212 ${left} = ${b(right - left)}: A[1..${l - 1}] was added by the green bars and taken away again by the red ones, leaving A[${l}..${r}].` }));
  return frames;
}

export function fenAddFrames(a, i, delta) {
  const T = fenBuild(a);
  const n = a.length;
  const bits = bitsFor(n);
  const { T: after, path } = fenAdd(T, i, delta);
  const a2 = a.map((v, k) => (k === i - 1 ? v + delta : v));
  const roles = { [`a${i}`]: 'warn' };
  const frames = [
    fenFrame(a, T, {
      roles: { ...roles, ...Object.fromEntries(path.map((j) => [`t${j}`, 'path'])) },
      current: i,
      badge: `add(${i}, ${delta})`,
      caption: `add(${i}, ${delta}): A[${i}] goes from ${a[i - 1]} to ${a2[i - 1]}. Every cell whose bar lies over A[${i}] must change too: here ${path.map((j) => `T[${j}]`).join(', ')}. Start at i = ${i} = ${bin(i, bits)}.`,
    }),
  ];
  const cur = [...T];
  path.forEach((j) => {
    cur[j] = after[j];
    roles[`t${j}`] = 'new';
    const next = j + lowbit(j);
    frames.push(
      fenFrame(a2, cur, {
        roles: { ...roles, ...Object.fromEntries(path.filter((p) => cur[p] === T[p] && p !== j).map((p) => [`t${p}`, 'path'])), [`t${j}`]: 'visit' },
        current: j,
        badge: `add(${i}, ${delta})`,
        caption: `${lowText(j, bits)}. T[${j}] covers ${j === i && lowbit(j) === 1 ? `A[${i}] itself` : `${range(j)}, which includes A[${i}]`}: ${T[j]} ${sgn(delta)} = ${b(after[j])}. Add the lowest 1 bit: i = ${j} + ${lowbit(j)} = ${next}${next > n ? ` &gt; ${n}: stop` : ` = ${bin(next, bits)}`}.`,
      }),
    );
  });
  frames.push(
    fenFrame(a2, after, {
      roles: { ...roles },
      badge: `add(${i}, ${delta})`,
      caption: `Done: ${plural(path.length, 'cell')} changed. Adding lowbit climbs to the next, longer bar that still covers ${i}, so there are at most \u230alog<sub>2</sub> n\u230b + 1 of them.`,
    }),
  );
  return frames;
}

export function heroFrames() {
  return segQueryFrames(A, 2, 7);
}
