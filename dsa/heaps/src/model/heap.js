/**
 * Heap model and frame builders (no DOM). Every figure and quiz answer in the Heaps compartment
 * comes from here (and from the models built on it: lists.js, bottomup.js, sorting.js, adaptable.js).
 *
 * A heap is an array of elements { id, key, value? }; it stores entry p at its level number f(p):
 * f(root) = 0, a left child of q at 2f(q) + 1, a right child at 2f(q) + 2. From index j:
 * left(j) = 2j + 1, right(j) = 2j + 2, parent(j) = floor((j - 1) / 2). The last position is index n - 1.
 * An element keeps its id while it moves, so its circle (tree) and box (array) glide between slots.
 *
 *   fromKeys(keys, values?)              heap with those keys (and values) in that array order (not reordered)
 *   isHeap(heap, { max, size })          heap-order property holds at every node of heap[0 .. size - 1]
 *   height(n)                            height of a complete binary tree with n nodes: floor(log2 n)
 *   upheap(heap, j, ctx)                 up-heap bubbling from index j, in place; returns the keys that moved down
 *   downheap(heap, j, ctx)               down-heap bubbling from index j, in place; returns the keys that moved up
 *   insert(heap, key, opts)              { heap, frames, swaps, moved, entry }   add at index n, then upheap(n)
 *   removeMin(heap, opts)                { heap, frames, min, swaps, moved }      last entry to the root, then downheap(0)
 *   heapFrame(heap, opts)                one frame: tree on top, array below, index under every slot
 *   heroFrames()                         looping home figure (insert, then removeMin)
 *
 * ctx: { frames, F, max, n, stats }: frames to push to (omit for no frames), F(heap, o) the frame builder,
 *      max: true for a max-heap, n: the heap is heap[0 .. n - 1] (default: all of it),
 *      stats: an object whose `cmp` field counts key comparisons (sorting.js compares sorts with it).
 * Location-aware elements carry an `index`; every move updates it (see adaptable.js).
 * opts: { slots } fixes the layout to that many array slots (keeps the camera still across operations),
 *       { array: false } draws only the tree (pick quizzes), { size } draws only heap[0 .. size - 1] as a
 *       tree (the rest of the array is not part of the heap), { entries: true } shows key,value in the array.
 * Item ids: tree node `t<id>`, array box `a<id>`, slot anchor `s<i>` (tree edges hang on fixed slot
 * anchors, so edges never move when keys swap), tree index label `n<i>`, array index label `i<i>`,
 * edge `e<i>` (from parent(i) to i).
 */

export const parent = (j) => Math.floor((j - 1) / 2);
export const left = (j) => 2 * j + 1;
export const right = (j) => 2 * j + 2;
export const height = (n) => (n <= 1 ? 0 : Math.floor(Math.log2(n)));

/** The running example: 13 distinct keys, already a heap; its largest key (25) is not at the last position. */
export const EXAMPLE = [3, 7, 5, 12, 9, 8, 25, 17, 14, 18, 11, 10, 21];

export function fromKeys(keys, values) {
  return keys.map((key, i) => (values ? { id: `e${i}`, key, value: values[i] } : { id: `e${i}`, key }));
}

/** Comparison words for a min-heap or a max-heap: `first(a, b)` is true when a belongs above b. */
export const order = (max = false) =>
  max
    ? { max, first: (a, b) => a > b, lt: '&gt;', ge: '\u2264', better: 'larger', top: 'maximum' }
    : { max, first: (a, b) => a < b, lt: '&lt;', ge: '\u2265', better: 'smaller', top: 'minimum' };

export function isHeap(heap, { max = false, size = heap.length } = {}) {
  const O = order(max);
  for (let j = 1; j < size; j++) if (O.first(heap[j].key, heap[parent(j)].key)) return false;
  return true;
}

export const freshId = (heap) => `e${heap.reduce((m, e) => Math.max(m, Number(e.id.slice(1)) + 1), 0)}`;
export const keysOf = (heap) => heap.map((e) => e.key);

/* ---------- layout ---------- */

const PITCH = 48; // array box pitch
const BOX = 42;
const LEVEL = 74; // tree level spacing

function layout(slots) {
  const levels = height(slots) + 1;
  const width = Math.max(slots * PITCH, 2 ** (levels - 1) * 50);
  const node = (i) => {
    const d = height(i + 1);
    const p = i - (2 ** d - 1);
    return { x: ((p + 0.5) * width) / 2 ** d, y: d * LEVEL };
  };
  const arrayY = (levels - 1) * LEVEL + 92;
  const cell = (i) => ({ x: (width - slots * PITCH) / 2 + PITCH / 2 + i * PITCH, y: arrayY });
  return { node, cell, width };
}

/** Where array slot i sits in a heapFrame with that many slots (for extra items under the array). */
export const cellAt = (slots, i) => layout(Math.max(slots, 1)).cell(i);

/**
 * One frame. roles / tags are keyed by ELEMENT id; they apply to the element's tree node and array box
 * (tags only on the tree node). Extra raw roles (e.g. edges `e<i>`) go in `rawRoles`.
 */
export function heapFrame(heap, { slots = heap.length, size = heap.length, array = true, entries = false, roles = {}, tags = {}, rawRoles = {}, caption, badge } = {}) {
  const L = layout(Math.max(slots, heap.length, 1));
  const items = [];
  const links = [];
  const R = { ...rawRoles };
  const T = {};
  heap.forEach((e, i) => {
    if (i < size) {
      const { x, y } = L.node(i);
      items.push({ id: `s${i}`, x, y, shape: 'label', text: '', pick: false });
      // Index left of the node: edges leave downward and arrive from above, so the side stays clear.
      items.push({ id: `n${i}`, x: x - 30, y, shape: 'label', text: String(i), cls: 'index', pick: false });
      items.push({ id: `t${e.id}`, x, y, text: String(e.key), enterFrom: array ? `a${e.id}` : undefined });
      if (i > 0) links.push({ from: `s${parent(i)}`, to: `s${i}`, id: `e${i}` });
      if (roles[e.id]) R[`t${e.id}`] = roles[e.id];
      if (tags[e.id]) T[`t${e.id}`] = tags[e.id];
    }
    if (array) {
      const c = L.cell(i);
      items.push({ id: `a${e.id}`, ...c, shape: 'rect', w: BOX, h: 36, text: entries && e.value != null ? `${e.key},${e.value}` : String(e.key) });
      if (roles[e.id]) R[`a${e.id}`] = roles[e.id];
    }
  });
  if (array) {
    for (let i = 0; i < Math.max(slots, heap.length); i++) {
      const c = L.cell(i);
      items.push({ id: `i${i}`, x: c.x, y: c.y + 32, shape: 'label', text: String(i), cls: 'index', pick: false });
    }
  }
  return { items, links, roles: R, tags: T, caption, badge };
}

/* ---------- up-heap and down-heap bubbling ---------- */

const b = (k) => `<b>${k}</b>`;
const swapsText = (s) => `${s} swap${s === 1 ? '' : 's'}`;

/** Put element e at index j, updating its index field if it is location-aware. */
function place(heap, j, e) {
  heap[j] = e;
  if ('index' in e) e.index = j;
}

/**
 * Up-heap bubbling: while heap[j] belongs above its parent, swap them. Mutates heap; pushes one frame per
 * comparison and per swap to ctx.frames (if given). Returns the keys that moved down, in order.
 */
export function upheap(heap, j, { frames, F = heapFrame, max = false, n = heap.length, stats } = {}) {
  const O = order(max);
  const el = heap[j];
  const key = el.key;
  const push = (o) => frames && frames.push(F(heap, o));
  const moved = [];
  while (j > 0) {
    const p = parent(j);
    const P = heap[p];
    if (stats) stats.cmp++;
    if (!O.first(key, P.key)) {
      push({
        roles: { [el.id]: 'found', [P.id]: 'path' },
        caption: `Compare ${b(key)} with its parent ${b(P.key)} (index ${p}): ${key} ${O.ge} ${P.key}, so the heap-order property holds. <b>Stop.</b> ${swapsText(moved.length)}.`,
      });
      return moved;
    }
    push({
      roles: { [el.id]: 'visit', [P.id]: 'path' },
      caption: `Compare ${b(key)} (index ${j}) with its parent ${b(P.key)} (index ${p}): ${key} ${O.lt} ${P.key}, so heap order is broken here. <b>Swap them.</b>`,
    });
    place(heap, p, el);
    place(heap, j, P);
    moved.push(P.key);
    push({
      roles: { [el.id]: 'visit' },
      caption: `${b(key)} moves up to index ${p}, ${b(P.key)} moves down to index ${j}. ${left(j) < n ? `${P.key} is fine there: every key below index ${j} was already below ${P.key}, so it is ${O.ge} ${P.key}.` : `Index ${j} has no children, so ${P.key} has nothing below it to check.`}`,
    });
    j = p;
  }
  if (moved.length) {
    push({
      roles: { [el.id]: 'found' },
      caption: `${b(key)} reached the root: it is the new ${O.top}. <b>Stop.</b> ${swapsText(moved.length)}, one per level it climbed.`,
    });
  }
  return moved;
}

/**
 * Down-heap bubbling: while heap[j] has a child that belongs above it, swap it with that child (the smaller
 * one in a min-heap). Mutates heap; pushes frames like upheap. Returns the keys that moved up, in order.
 */
export function downheap(heap, j, { frames, F = heapFrame, max = false, n = heap.length, stats } = {}) {
  const O = order(max);
  const el = heap[j];
  const key = el.key;
  const push = (o) => frames && frames.push(F(heap, o));
  const moved = [];
  for (;;) {
    const l = left(j);
    const r = right(j);
    if (l >= n) {
      push({
        roles: { [el.id]: 'found' },
        caption: `${b(key)} is at a leaf (index ${j}): nothing below it. <b>Stop.</b> ${swapsText(moved.length)}.`,
      });
      return moved;
    }
    const c = r < n && O.first(heap[r].key, heap[l].key) ? r : l;
    if (stats) stats.cmp += r < n ? 2 : 1;
    const C = heap[c];
    const other = c === l ? (r < n ? heap[r] : null) : heap[l];
    const kids = other ? `Its children are ${b(heap[l].key)} and ${b(heap[r].key)}; the ${O.better} is ${b(C.key)}.` : `Its only child is ${b(C.key)}.`;
    if (!O.first(C.key, key)) {
      push({
        roles: { [el.id]: 'found', [C.id]: 'path' },
        caption: `${kids} ${C.key} ${O.ge} ${key}, so the heap-order property holds. <b>Stop.</b> ${swapsText(moved.length)}.`,
      });
      return moved;
    }
    push({
      roles: { [el.id]: 'visit', [C.id]: 'path' },
      caption: `${kids} ${C.key} ${O.lt} ${key}: <b>swap with ${C.key}</b>.${other ? ` Always the ${O.better} child: it becomes the parent of ${other.key} too, so it must be ${O.max ? '\u2265' : '\u2264'} ${other.key}.` : ''}`,
    });
    place(heap, j, C);
    place(heap, c, el);
    moved.push(C.key);
    push({
      roles: { [el.id]: 'visit' },
      caption: `${b(C.key)} moves up to index ${j}, ${b(key)} moves down to index ${c}.`,
    });
    j = c;
  }
}

/* ---------- insert and removeMin ---------- */

/**
 * insert(k[, v]): add at index n (the new last position), then up-heap bubbling. Returns the new heap
 * (input untouched), frames, the swap count, the keys that moved down and the new entry.
 */
export function insert(heap0, key, { slots = heap0.length + 1, array = true, value } = {}) {
  const heap = heap0.slice();
  const entry = value === undefined ? { id: freshId(heap), key } : { id: freshId(heap), key, value };
  const F = (h, o) => heapFrame(h, { slots, array, ...o });
  const frames = [F(heap, { caption: `insert(${b(key)}) into a heap of ${heap.length} entr${heap.length === 1 ? 'y' : 'ies'}.` })];
  const i = heap.length;
  heap.push(entry);
  frames.push(F(heap, {
    roles: { [entry.id]: 'new' },
    tags: { [entry.id]: ['new'] },
    caption: i === 0
      ? `The heap was empty: ${b(key)} becomes the root at index 0. Done.`
      : `Put ${b(key)} at index ${i}, the new <b>last position</b>: the next free spot on the bottom level, left to right. It is the <b>only</b> place that keeps the tree complete. Heap order may now be broken between ${key} and its parent.`,
  }));
  const moved = i === 0 ? [] : upheap(heap, i, { frames, F });
  return { heap, frames, swaps: moved.length, moved, entry };
}

/** removeMin(): return the root, move the last entry to the root, then down-heap bubbling. */
export function removeMin(heap0, { slots = heap0.length, array = true } = {}) {
  if (heap0.length === 0) throw new Error('removeMin on an empty heap');
  const heap = heap0.slice();
  const F = (h, o) => heapFrame(h, { slots, array, ...o });
  const root = heap[0];
  const frames = [F(heap, {
    roles: { [root.id]: 'remove' },
    tags: { [root.id]: ['min'] },
    caption: `removeMin(): the smallest key is always at the root, so it returns ${b(root.key)}.`,
  })];
  const last = heap.pop();
  if (heap.length === 0) {
    frames.push(F(heap, { caption: `${b(root.key)} was the only entry; the heap is now empty.` }));
    return { heap, frames, min: root.key, swaps: 0, moved: [] };
  }
  place(heap, 0, last);
  frames.push(F(heap, {
    roles: { [last.id]: 'visit' },
    caption: `Move the entry at the <b>last position</b>, ${b(last.key)} (index ${heap.length}), to the root and delete that position. The tree stays complete, but ${last.key} is probably too big for the root.`,
  }));
  const moved = downheap(heap, 0, { frames, F });
  return { heap, frames, min: root.key, swaps: moved.length, moved };
}

/** Home figure: the example heap, insert 2 (all the way up), then removeMin (all the way down). */
export function heroFrames() {
  const h0 = fromKeys(EXAMPLE);
  const ins = insert(h0, 2, { slots: 14 });
  const rem = removeMin(ins.heap, { slots: 14 });
  return [...ins.frames, ...rem.frames];
}
