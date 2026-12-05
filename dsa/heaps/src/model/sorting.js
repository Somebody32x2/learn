/**
 * Sorting with a priority queue (no DOM), built on lists.js and heap.js.
 *
 *   pqSort(kind, keys)        the pqSort scheme on a priority queue P stored as an 'unsorted' list (selection-sort) or a
 *                             'sorted' list (insertion-sort). Phase 1 inserts the keys of S one by one, front first;
 *                             phase 2 calls removeMin n times and appends each key to S.
 *                             { input (entries of S), sorted, steps, cmp: { phase1, phase2 } }; each step is
 *                             { phase, op, key, S, P, cmp, looked, hit } with S and P the entries after the step.
 *   pqSortFrames(kind, keys)  frames: S on top, P below; every key keeps its id, so it glides from S to P and back
 *   inversions(keys)          the number of pairs i < j with keys[i] > keys[j]
 *   heapSort(keys, { frames }) in-place heap-sort with a max-heap in the front of the array:
 *                             { sorted, after1 (the array after phase 1), rounds (the array after each phase-2 round),
 *                               frames1, frames2 (phase 1 / phase 2 frames, if frames !== false), cmp, swaps }
 *   sortCounts(keys)          key comparisons of all three: { selection, insertion, heap }
 *
 * Entries keep the ids of lists.js (p0, p1, ... in the order of S) and heap.js (e0, e1, ...).
 */
import { runPQ } from './lists.js';
import { fromKeys, heapFrame, upheap, downheap, cellAt, keysOf } from './heap.js';

const b = (k) => `<b>${k}</b>`;
const plural = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`;
const tuple = (keys) => `(${keys.join(', ')})`;

export function inversions(keys) {
  let c = 0;
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) if (keys[i] > keys[j]) c++;
  return c;
}

/* ---------- selection-sort and insertion-sort ---------- */

export function pqSort(kind, keys) {
  const n = keys.length;
  const ops = [...keys.map((k, i) => ['insert', k, i]), ...keys.map(() => ['removeMin'])];
  const recs = runPQ(kind, ops);
  const all = recs.slice(0, n).map((r) => r.ret);
  const out = [];
  const steps = recs.map((r, t) => {
    const phase = t < n ? 1 : 2;
    if (phase === 2) out.push(r.ret);
    return {
      phase,
      op: r.op,
      key: r.ret.key,
      S: phase === 1 ? all.slice(t + 1) : out.slice(),
      P: r.list,
      cmp: r.cmp,
      looked: r.looked,
      hit: r.hit,
    };
  });
  const sum = (ph) => steps.filter((s) => s.phase === ph).reduce((a, s) => a + s.cmp, 0);
  return { input: all, sorted: out.map((e) => e.key), steps, cmp: { phase1: sum(1), phase2: sum(2) } };
}

const PITCH = 54;
const ROW = 120;
const TITLE = 50;
const NAME = { unsorted: 'selection-sort', sorted: 'insertion-sort' };

export function pqSortFrames(kind, keys) {
  const n = keys.length;
  const { input, steps, cmp } = pqSort(kind, keys);
  const width = Math.max(n, 1) * PITCH;
  let total = 0;
  const frame = ({ S, P, roles = {}, tags = {}, sDone = false, caption, badge }) => {
    const items = [
      { id: 'S-title', x: width / 2 - PITCH / 2, y: -TITLE, shape: 'label', text: 'sequence S', pick: false },
      { id: 'P-title', x: width / 2 - PITCH / 2, y: ROW - TITLE, shape: 'label', text: `priority queue P, ${kind} list \u00b7 ${plural(total, 'comparison')} so far`, pick: false },
    ];
    const links = [];
    if (!S.length) items.push({ id: 'S-empty', x: width / 2 - PITCH / 2, y: 0, shape: 'label', text: '( )', cls: 'index', pick: false });
    if (!P.length) items.push({ id: 'P-empty', x: width / 2 - PITCH / 2, y: ROW, shape: 'label', text: '( )', cls: 'index', pick: false });
    const R = {};
    S.forEach((e, i) => {
      items.push({ id: `x${e.id}`, x: i * PITCH, y: 0, shape: 'rect', w: 44, h: 36, text: String(e.key) });
      if (sDone) R[`x${e.id}`] = 'found';
    });
    P.forEach((e, i) => {
      items.push({ id: `x${e.id}`, x: i * PITCH, y: ROW, shape: 'rect', w: 44, h: 36, text: String(e.key) });
      if (i > 0) links.push({ from: `x${P[i - 1].id}`, to: `x${e.id}`, id: `l${P[i - 1].id}-${e.id}`, quiet: true });
    });
    for (const [id, r] of Object.entries(roles)) R[`x${id}`] = r;
    const T = Object.fromEntries(Object.entries(tags).map(([id, t]) => [`x${id}`, t]));
    return { items, links, roles: R, tags: T, caption, badge };
  };

  const frames = [frame({
    S: input,
    P: [],
    caption: `S = ${tuple(keys)}, P empty. <b>Phase 1</b> moves every key from the front of S into P with insert; <b>phase 2</b> moves them back to the end of S with removeMin, smallest first. With P ${kind === 'sorted' ? 'a' : 'an'} ${kind} list, this is <b>${NAME[kind]}</b>.`,
  })];

  steps.forEach((s, t) => {
    if (s.phase === 1) {
      total += s.cmp;
      const prev = s.P[s.P.findIndex((e) => e.id === s.hit) - 1];
      const how = kind === 'unsorted'
        ? 'at the end of P: <b>no comparisons</b>.'
        : s.P.length === 1
          ? 'into the empty P: no comparisons.'
          : `into P, walking from the back past every larger key: ${plural(s.cmp, 'comparison')}, ${prev ? `stopping at ${prev.key} \u2264 ${s.key}` : 'all the way to the front'}.`;
      const roles = { [s.hit]: 'new' };
      if (kind === 'sorted') for (const id of s.looked) if (id !== s.hit) roles[id] = 'path';
      frames.push(frame({
        S: s.S,
        P: s.P,
        roles,
        caption: `Phase 1: take ${b(s.key)} from the front of S and insert it ${how}`,
        badge: `phase 1 \u00b7 insert(${s.key})`,
      }));
      if (t === n - 1) {
        frames.push(frame({
          S: s.S,
          P: s.P,
          caption: `Phase 1 done with ${plural(cmp.phase1, 'comparison')}: every key is in P${kind === 'sorted' ? ', already in order' : ', in the order they arrived'}. Phase 2 calls removeMin n = ${n} times.`,
          badge: 'phase 1 done',
        }));
      }
      return;
    }
    const before = steps[t - 1];
    const m = before.P.length;
    const roles = { [s.hit]: 'remove' };
    if (kind === 'unsorted') for (const id of s.looked) if (id !== s.hit) roles[id] = 'path';
    total += s.cmp;
    frames.push(frame({
      S: before.S,
      P: before.P,
      sDone: true,
      roles,
      tags: { [s.hit]: ['min'] },
      caption: kind === 'unsorted'
        ? `Phase 2: removeMin() must <b>select</b> the minimum: it scans all ${plural(m, 'key')} of P (${plural(s.cmp, 'comparison')}) and finds ${b(s.key)}.`
        : `Phase 2: removeMin() takes the first entry of P, ${b(s.key)}: <b>no comparisons</b>, P is already in order.`,
      badge: `phase 2 \u00b7 removeMin()`,
    }));
    frames.push(frame({
      S: s.S,
      P: s.P,
      sDone: true,
      roles: { [s.hit]: 'found' },
      caption: s.P.length
        ? `${b(s.key)} goes to the end of S. S now holds the ${plural(s.S.length, 'smallest key')}, in order.`
        : `${b(s.key)} goes to the end of S, and P is empty: S = ${tuple(s.S.map((e) => e.key))} is sorted. Comparisons: ${cmp.phase1} in phase 1 + ${cmp.phase2} in phase 2 = <b>${cmp.phase1 + cmp.phase2}</b>.`,
      badge: `phase 2 \u00b7 removeMin()`,
    }));
  });
  return frames;
}

/* ---------- in-place heap-sort ---------- */

const REGION_Y = 58; // region labels sit under the array's index labels

/**
 * One frame of in-place heap-sort: the tree draws only the heap part A[0 .. size - 1]. Phase 1: the keys after
 * the heap still wait (faded); phase 2: they are sorted and final (green).
 */
function sortFrame(A, size, phase, o = {}) {
  const n = A.length;
  const bg = {};
  for (let i = size; i < n; i++) bg[A[i].id] = phase === 1 ? 'dim' : 'found';
  const f = heapFrame(A, { size, ...o, roles: { ...bg, ...o.roles } });
  const region = (id, from, to, text) => {
    if (from > to) return;
    const a = cellAt(n, from);
    const z = cellAt(n, to);
    f.items.push({ id, x: (a.x + z.x) / 2, y: a.y + REGION_Y, shape: 'label', text, cls: 'index', pick: false });
  };
  region('rg-heap', 0, size - 1, size === 1 ? 'heap' : `max-heap, A[0..${size - 1}]`);
  region('rg-rest', size, n - 1, phase === 1 ? (n - size === 1 ? 'waiting' : 'still to add') : n - size === 1 ? 'sorted' : `sorted, A[${size}..${n - 1}]`);
  return f;
}

export function heapSort(keys, { frames: want = true } = {}) {
  const A = fromKeys(keys);
  const n = A.length;
  const stats = { cmp: 0 };
  let swaps = 0;
  const frames1 = want ? [] : undefined;
  const frames2 = want ? [] : undefined;
  const F = (size, phase, badge) => (h, o) => sortFrame(h, size, phase, { badge, ...o });
  const push = (list, f) => list && list.push(f);

  // Phase 1: grow the max-heap A[0..i] one key at a time, left to right.
  if (n) {
    push(frames1, sortFrame(A, 1, 1, {
      roles: { [A[0].id]: 'new' },
      caption: `A = ${tuple(keys)}. <b>Phase 1</b> turns the front of the array into a <b>max-heap</b>, one key at a time. A[0] = ${b(A[0].key)} alone is already a heap of one key; the faded keys wait their turn.`,
      badge: 'phase 1',
    }));
  }
  for (let i = 1; i < n; i++) {
    const e = A[i];
    const G = F(i + 1, 1, `phase 1 \u00b7 add A[${i}]`);
    push(frames1, G(A, {
      roles: { [e.id]: 'new' },
      tags: { [e.id]: ['new'] },
      caption: `Add A[${i}] = ${b(e.key)} to the heap by moving the boundary one slot right. It is already at index ${i}, the heap\u2019s new last position: <b>nothing is copied</b>. Now up-heap bubbling, with the <b>larger</b> key on top.`,
    }));
    swaps += upheap(A, i, { frames: frames1, F: G, max: true, n: i + 1, stats }).length;
  }
  const after1 = keysOf(A);
  if (n > 1) {
    push(frames1, sortFrame(A, n, 1, {
      caption: `Phase 1 done: A = ${tuple(after1)} is a max-heap of all ${n} keys, so the <b>largest</b>, ${b(after1[0])}, is at index 0. ${plural(swaps, 'swap')} and ${plural(stats.cmp, 'comparison')} so far.`,
      badge: 'phase 1 done',
    }));
  }

  // Phase 2: move the maximum to the end of the heap part, shrink the heap, restore it with down-heap bubbling.
  const rounds = [];
  if (n > 1) {
    push(frames2, sortFrame(A, n, 2, {
      caption: `<b>Phase 2</b> starts from the max-heap A = ${tuple(after1)}. Each round takes the largest key in the heap and puts it at the <b>end</b> of the heap part, where it belongs, and the sorted part grows from the right.`,
      badge: 'phase 2',
    }));
  }
  for (let i = n - 1; i >= 1; i--) {
    const top = A[0];
    const last = A[i];
    push(frames2, sortFrame(A, i + 1, 2, {
      roles: { [top.id]: 'remove', [last.id]: 'visit' },
      tags: { [top.id]: ['max'] },
      caption: `The heap is A[0..${i}]. Its maximum, ${b(top.key)} at the root, belongs at index ${i}, the last slot of the heap part. <b>Swap</b> it with A[${i}] = ${b(last.key)}.`,
      badge: `phase 2 \u00b7 round ${n - i}`,
    }));
    A[0] = last;
    A[i] = top;
    swaps++;
    if (i === 1) {
      push(frames2, sortFrame(A, 0, 2, {
        caption: `${b(top.key)} is in place and the heap part is down to one key, ${b(last.key)}: the smallest key, already at index 0. <b>Sorted:</b> A = ${tuple(keysOf(A))}, with ${plural(swaps, 'swap')} and ${plural(stats.cmp, 'comparison')} in all, and no array besides A.`,
        badge: 'sorted',
      }));
    } else {
      const G = F(i, 2, `phase 2 \u00b7 round ${n - i}`);
      push(frames2, G(A, {
        roles: { [last.id]: 'visit' },
        caption: `${b(top.key)} is final. The heap shrinks to A[0..${i - 1}], and ${b(last.key)} at the root is probably too small for it: <b>down-heap bubbling</b>, swapping with the <b>larger</b> child.`,
      }));
      swaps += downheap(A, 0, { frames: frames2, F: G, max: true, n: i, stats }).length;
    }
    rounds.push(keysOf(A));
  }
  return { sorted: keysOf(A), after1, rounds, frames1, frames2, cmp: stats.cmp, swaps };
}

export function sortCounts(keys) {
  const total = (kind) => {
    const { cmp } = pqSort(kind, keys);
    return cmp.phase1 + cmp.phase2;
  };
  return { selection: total('unsorted'), insertion: total('sorted'), heap: heapSort(keys, { frames: false }).cmp };
}
