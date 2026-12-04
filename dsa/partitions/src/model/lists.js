/**
 * Sequence-based partition: model and frame builders (no DOM). Every figure and quiz answer in the
 * "Clusters as sequences" chapter comes from here.
 *
 * Elements are 0..n-1. Each cluster is a list of positions; its first position is the cluster's leader, and
 * every position keeps a reference to its list, so find(x) is one lookup. union(a, b) moves every position
 * of the smaller list to the end of the larger one and points each moved position at its new list. On a
 * tie, a's list moves into b's, the same choice the tree-based union makes (a's root goes under b's), so
 * both implementations end with the same leaders.
 *
 *   LOPS                          the lesson's operation sequence
 *   runLists(n, ops)              { lists, leader, moves, steps }   one step per event, with snapshots
 *   listFrame(state, opts)        one frame: one row per list, the leader array above
 *   listFrames(n, ops, opts)      one frame per step of runLists(n, ops)
 *
 * ops: ['union', a, b] or ['find', x]. State: lists (arrays of elements, leader first, ordered by leader),
 * leader[x] (what x's list reference leads to), moves[x] (how often x has moved).
 * Steps: init | find { x, found } | union { a, b, la, lb, same } | move { from, into, moved, sizes }.
 * Every step also has lists, leader, moves (copies) and op (its index).
 * Item ids: element `c<x>`, row size label `s<leader>`, leader-array cell `l<x>`, its index label `i<x>`,
 * row caption `lhead`. Link ids: `n<x>-<y>` (x's successor y in its list).
 */

/** The lesson's sequence on 8 elements: ties, smaller into larger, a find, a union inside one cluster. */
export const LOPS = [
  ['union', 1, 0],
  ['union', 2, 3],
  ['union', 3, 0],
  ['union', 5, 4],
  ['union', 6, 4],
  ['union', 7, 6],
  ['find', 7],
  ['union', 2, 5],
  ['union', 1, 3],
];

export function runLists(n, ops) {
  const byLeader = new Map(Array.from({ length: n }, (_, x) => [x, [x]]));
  const leader = Array.from({ length: n }, (_, x) => x);
  const moves = Array(n).fill(0);
  const steps = [];
  let op = -1;
  const lists = () => [...byLeader.entries()].sort((p, q) => p[0] - q[0]).map(([, l]) => [...l]);
  const snap = (s) => steps.push({ ...s, op, lists: lists(), leader: [...leader], moves: [...moves] });

  snap({ kind: 'init' });
  for (const [kind, a, b] of ops) {
    op++;
    if (kind === 'find') {
      snap({ kind: 'find', x: a, found: leader[a] });
      continue;
    }
    const la = leader[a];
    const lb = leader[b];
    snap({ kind: 'union', a, b, la, lb, same: la === lb });
    if (la === lb) continue;
    let from = la;
    let into = lb;
    if (byLeader.get(la).length > byLeader.get(lb).length) [from, into] = [lb, la];
    const moved = byLeader.get(from);
    const sizes = [moved.length, byLeader.get(into).length];
    byLeader.get(into).push(...moved);
    byLeader.delete(from);
    for (const x of moved) {
      leader[x] = into;
      moves[x]++;
    }
    snap({ kind: 'move', a, b, from, into, moved: [...moved], sizes });
  }
  return { lists: lists(), leader, moves, steps };
}

/* ---------- frames ---------- */

const CELL = 60; // between neighboring positions in a list (room for the next arrow)
const ROW = 46; // between lists
const SLOT = 46; // leader-array pitch
const ARRAY_GAP = 84; // from the leader array down to the first list

/**
 * One frame. state: { lists, leader }. The leader array sits above the lists at a fixed height, so it never
 * moves while lists merge below it. opts: array (default true), roles / tags keyed by id, caption, badge.
 */
export function listFrame({ lists, leader }, { array = true, roles = {}, tags = {}, caption, badge } = {}) {
  const n = leader.length;
  const items = [];
  const links = [];
  const x0 = -((n - 1) * SLOT) / 2;
  lists.forEach((list, r) => {
    const y = r * ROW;
    items.push({ id: `s${list[0]}`, x: x0 - 56, y, shape: 'label', text: `size ${list.length}`, cls: 'index', pick: false });
    list.forEach((x, k) => {
      items.push({ id: `c${x}`, x: x0 + k * CELL, y, shape: 'rect', w: 38, h: 32, text: String(x) });
      if (k) links.push({ id: `n${list[k - 1]}-${x}`, from: `c${list[k - 1]}`, to: `c${x}`, directed: true });
    });
  });
  if (array) {
    const y = -ARRAY_GAP;
    items.push({ id: 'lhead', x: x0 + (n - 1) * SLOT + 56, y, shape: 'label', text: 'leader', cls: 'index', pick: false });
    // Keep the badge (top left of the stage) clear of the array at any width: invisible headroom above it.
    items.push({ id: 'headroom', x: x0, y: y - 48, shape: 'label', text: '', pick: false });
    for (let x = 0; x < n; x++) {
      items.push({ id: `l${x}`, x: x0 + x * SLOT, y, shape: 'rect', w: 40, h: 32, text: String(leader[x]), pick: false });
      items.push({ id: `i${x}`, x: x0 + x * SLOT, y: y + 29, shape: 'label', text: String(x), cls: 'index', pick: false });
    }
  }
  return { items, links, roles, tags, caption, badge };
}

const b = (s) => `<b>${s}</b>`;
const plural = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
const listText = (l) => `[${l.join(', ')}]`;

function caption(s, n) {
  switch (s.kind) {
    case 'init':
      return `makeCluster(x) for x = 0 to ${n - 1}: ${n} lists of one position each. Every position is the ${b('leader')} of its own list, and the array on top holds each position\u2019s reference to its list, read as that list\u2019s leader.`;
    case 'find':
      return `find(${s.x}): follow ${s.x}\u2019s reference to its list and return the list\u2019s first position, the leader ${b(s.found)}. ${b('O(1)')}: nothing else is read, however long the list is.`;
    case 'union': {
      const list = (l) => s.lists.find((x) => x[0] === l);
      const head = `union(${s.a}, ${s.b}): find(${s.a}) = ${s.la} and find(${s.b}) = ${s.lb}`;
      if (s.same) return `${head}: the same leader, so ${s.a} and ${s.b} are ${b('already in one cluster')}. Nothing moves.`;
      return `${head}: two lists, ${listText(list(s.la))} with ${plural(list(s.la).length, 'position')} and ${listText(list(s.lb))} with ${plural(list(s.lb).length, 'position')}.`;
    }
    case 'move': {
      const why =
        s.sizes[0] === s.sizes[1]
          ? `Both lists have ${plural(s.sizes[0], 'position')}, a tie: ${s.a}\u2019s list moves into ${s.b}\u2019s.`
          : `The ${b('smaller')} list (${s.sizes[0]} vs ${s.sizes[1]}) moves into the larger.`;
      return `${why} ${s.moved.join(', ')} ${s.moved.length === 1 ? 'goes' : 'go'} to the end of ${s.into}\u2019s list and ${s.moved.length === 1 ? 'its reference is' : 'their references are'} set to ${s.into}: ${b(plural(s.moved.length, 'position'))} touched, O(min(n<sub>p</sub>, n<sub>q</sub>)). The leader stays ${s.into}.`;
    }
  }
}

/** One frame per step. opts: start (index of the first op that gets frames; the first frame shows the state before it, captioned `intro`), array. */
export function listFrames(n, ops, { start = 0, intro, array = true } = {}) {
  const r = runLists(n, ops);
  const first = r.steps.findIndex((s) => s.op >= start);
  const from = Math.max(0, first - 1);
  const steps = r.steps.slice(from);
  const total = (s) => s.moves.reduce((t, k) => t + k, 0);
  return steps.map((s, k) => {
    const roles = {};
    const badge = `${plural(total(s), 'move')} in all`;
    if (k === 0 && start > 0) return listFrame(s, { array, caption: intro, badge });
    if (s.kind === 'find') {
      roles[`c${s.x}`] = 'visit';
      roles[`c${s.found}`] = 'found';
      if (array) roles[`l${s.x}`] = 'path';
    }
    if (s.kind === 'union') {
      roles[`c${s.a}`] = 'visit';
      roles[`c${s.b}`] = 'visit';
      roles[`c${s.la}`] = 'found';
      roles[`c${s.lb}`] = 'found';
    }
    if (s.kind === 'move') {
      roles[`c${s.into}`] = 'found';
      for (const x of s.moved) {
        roles[`c${x}`] = 'new';
        if (array) roles[`l${x}`] = 'new';
      }
    }
    return listFrame(s, { array, roles, caption: caption(s, n), badge });
  });
}
