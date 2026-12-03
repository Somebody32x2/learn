/**
 * The priority queue ADT on two list implementations (no DOM).
 *
 *   runPQ(kind, ops)        run ops on an empty PQ stored as an 'unsorted' or 'sorted' list; one record per op:
 *                           { op, args, ret, list (entries after the op), looked (ids whose keys were compared),
 *                             hit (id inserted or returned), cmp (key comparisons) }
 *   workload(keys)          comparisons for inserting keys in that order, then calling removeMin until empty:
 *                           { unsorted: { insert, remove }, sorted: { insert, remove } }
 *   compareFrames(ops)      frames: the same ops on both lists, one row each, with running comparison counts
 *   fmtEntry(e) / fmtCall(op)  '(8,A)' / 'insert(8,A)'
 *
 * An op is ['insert', k, v], ['min'], ['removeMin'], ['size'] or ['isEmpty']. Entries are { id, key, value };
 * ids are p0, p1, ... in insertion order, so the same entry has the same id in both lists.
 * The unsorted list adds at the end and scans every entry for the minimum (ties: the earliest wins).
 * The sorted list keeps nondecreasing keys: insert walks from the back past every larger key (an equal key
 * stays in front of the new entry), min and removeMin take the first entry.
 */

export const fmtEntry = (e) => (e ? `(${e.key},${e.value})` : 'null');
export const fmtCall = ([op, k, v]) => (op === 'insert' ? `insert(${k},${v})` : `${op}()`);

export function runPQ(kind, ops) {
  const list = [];
  let next = 0;
  return ops.map(([op, key, value]) => {
    const rec = { op, args: op === 'insert' ? [key, value] : [], ret: null, looked: [], hit: null, cmp: 0 };
    if (op === 'insert') {
      const e = { id: `p${next++}`, key, value };
      let at = list.length;
      if (kind === 'sorted') {
        while (at > 0) {
          rec.cmp++;
          rec.looked.push(list[at - 1].id);
          if (list[at - 1].key <= key) break;
          at--;
        }
      }
      list.splice(at, 0, e);
      rec.hit = e.id;
      rec.ret = e;
    } else if (op === 'min' || op === 'removeMin') {
      if (list.length) {
        let m = 0;
        if (kind === 'unsorted') {
          rec.looked.push(list[0].id);
          for (let i = 1; i < list.length; i++) {
            rec.cmp++;
            rec.looked.push(list[i].id);
            if (list[i].key < list[m].key) m = i;
          }
        }
        rec.ret = list[m];
        rec.hit = list[m].id;
        if (op === 'removeMin') list.splice(m, 1);
      }
    } else if (op === 'size') rec.ret = list.length;
    else if (op === 'isEmpty') rec.ret = list.length === 0;
    else throw new Error(`unknown op ${op}`);
    rec.list = list.slice();
    return rec;
  });
}

export function workload(keys) {
  const ops = [...keys.map((k, i) => ['insert', k, i]), ...keys.map(() => ['removeMin'])];
  const sum = (kind) => {
    const recs = runPQ(kind, ops);
    const part = (op) => recs.filter((r) => r.op === op).reduce((s, r) => s + r.cmp, 0);
    return { insert: part('insert'), remove: part('removeMin') };
  };
  return { unsorted: sum('unsorted'), sorted: sum('sorted') };
}

/* ---------- frames ---------- */

const PITCH = 60;
const ROW = 132;
const TITLE = 60; // row title above the boxes, clear of the tag pills
const KINDS = ['unsorted', 'sorted'];

const retText = (r) => (typeof r.ret === 'object' ? fmtEntry(r.ret) : String(r.ret));

function work(kind, r) {
  const n = r.list.length + (r.op === 'removeMin' && r.ret ? 1 : 0) - (r.op === 'insert' ? 1 : 0);
  if (r.op === 'insert') {
    if (kind === 'unsorted') return 'add at the end, no comparisons';
    if (n === 0) return 'the list was empty, no comparisons';
    const front = r.list[0].id === r.hit;
    const prev = r.list[r.list.findIndex((e) => e.id === r.hit) - 1];
    return `${r.cmp} comparison${r.cmp === 1 ? '' : 's'} walking from the back, ${front ? 'all the way to the front' : `stopping at ${prev.key} \u2264 ${r.args[0]}`}`;
  }
  if (r.op === 'min' || r.op === 'removeMin') {
    if (!r.ret) return 'empty, returns null';
    if (kind === 'sorted') return 'take the first entry, no comparisons';
    return `scan all ${n} entr${n === 1 ? 'y' : 'ies'}: ${r.cmp} comparison${r.cmp === 1 ? '' : 's'}`;
  }
  return 'stored count, no comparisons';
}

/** One frame with both lists; `stage` is 'before' (removeMin: entry still there) or 'after'. */
function frame(recs, k, totals, stage, slots) {
  const items = [];
  const links = [];
  const roles = {};
  const tags = {};
  const width = slots * PITCH;
  KINDS.forEach((kind, row) => {
    const r = recs[kind][k];
    const y = row * ROW;
    const pre = kind[0];
    // Before a removeMin the removed entry is still in place: that is the previous record's list.
    const shown = stage === 'before' ? recs[kind][k - 1]?.list ?? [] : r.list;
    const quiet = r.op === 'removeMin' && stage === 'after';
    items.push({ id: `${pre}-title`, x: width / 2 - PITCH / 2, y: y - TITLE, shape: 'label', text: `${kind} list \u00b7 ${totals[kind]} comparison${totals[kind] === 1 ? '' : 's'} so far`, pick: false });
    if (shown.length === 0) items.push({ id: `${pre}-empty`, x: width / 2 - PITCH / 2, y, shape: 'label', text: '(empty)', cls: 'index', pick: false });
    shown.forEach((e, i) => {
      items.push({ id: `${pre}${e.id}`, x: i * PITCH, y, shape: 'rect', w: 50, h: 34, text: `${e.key},${e.value}` });
      if (i > 0) links.push({ from: `${pre}${shown[i - 1].id}`, to: `${pre}${e.id}`, id: `${pre}${shown[i - 1].id}-${e.id}`, quiet: true });
    });
    if (!quiet) for (const id of r.looked) roles[`${pre}${id}`] = 'path';
    if (r.hit) {
      const id = `${pre}${r.hit}`;
      if (r.op === 'insert') {
        roles[id] = 'new';
        tags[id] = ['new'];
      } else if (r.op === 'min') {
        roles[id] = 'found';
        tags[id] = ['min'];
      } else if (stage === 'before') {
        roles[id] = 'remove';
        tags[id] = ['min'];
      }
    }
  });
  const r = recs.unsorted[k];
  const call = fmtCall([r.op, ...r.args]);
  const caption = stage === 'before'
    ? `<b>${call}</b> returns <b>${retText(r)}</b>. Unsorted: ${work('unsorted', r)}. Sorted: ${work('sorted', recs.sorted[k])}.`
    : r.op === 'removeMin'
      ? `${call}: ${retText(r)} is unlinked from both lists. Removing a known node of a linked list is O(1); the work was in <em>finding</em> it.`
      : `<b>${call}</b>${r.op === 'insert' ? '' : ` returns <b>${retText(r)}</b>`}. Unsorted: ${work('unsorted', r)}. Sorted: ${work('sorted', recs.sorted[k])}.`;
  return { items, links, roles, tags, caption, badge: call };
}

export function compareFrames(ops) {
  const recs = { unsorted: runPQ('unsorted', ops), sorted: runPQ('sorted', ops) };
  const slots = Math.max(1, ...recs.unsorted.map((r) => r.list.length));
  const totals = { unsorted: 0, sorted: 0 };
  const frames = [];
  const start = { items: [], links: [], roles: {}, tags: {}, caption: 'An empty priority queue, stored two ways. Step through the calls: the entries and return values are the same, the work is not.' };
  KINDS.forEach((kind, row) => {
    start.items.push({ id: `${kind[0]}-title`, x: (slots * PITCH) / 2 - PITCH / 2, y: row * ROW - TITLE, shape: 'label', text: `${kind} list \u00b7 0 comparisons so far`, pick: false });
    start.items.push({ id: `${kind[0]}-empty`, x: (slots * PITCH) / 2 - PITCH / 2, y: row * ROW, shape: 'label', text: '(empty)', cls: 'index', pick: false });
  });
  frames.push(start);
  ops.forEach((_, k) => {
    for (const kind of KINDS) totals[kind] += recs[kind][k].cmp;
    if (recs.unsorted[k].op === 'removeMin' && recs.unsorted[k].ret) frames.push(frame(recs, k, totals, 'before', slots));
    frames.push(frame(recs, k, totals, 'after', slots));
  });
  return frames;
}
