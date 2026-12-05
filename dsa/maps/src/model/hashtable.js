import { mod, nextPrime, isPrime } from './hashing.js';

/**
 * Hash tables with integer keys (no DOM): separate chaining and open addressing with linear probing,
 * quadratic probing or double hashing; deletion with a defunct marker; load factor and rehashing.
 * Every operation returns a NEW table (its input is untouched) plus the frames that show it.
 *
 * Table: { scheme, N, q, maxLoad, n, seq, slots | buckets }
 *   scheme   'chain' | 'linear' | 'quadratic' | 'double'
 *   N        capacity (number of buckets); n the number of entries; seq the next entry id number
 *   q        double hashing's prime q < N: the step is h'(k) = q - (k mod q), never 0
 *   maxLoad  rehash when an insertion makes n / N exceed it (default 0.9 chaining, 0.5 open addressing)
 *   slots    open addressing: null (never used) | entry { id, key, value } | { id, defunct: true }
 *   buckets  chaining: one array of entries per bucket, in list order
 * The primary hash is h(k) = k mod N (the key is its own hash code, compressed by division).
 *
 *   createTable(opts)              empty table; opts { scheme, N, q, maxLoad }
 *   fromKeys(opts, keys, values?)  table after putting those keys in order (no rehash unless opts.maxLoad)
 *   h(t, k), h2(t, k)              home bucket, double hashing step
 *   probe(t, k, i)                 index of probe i (i = 0, 1, 2, ...) for key k
 *   probeSequence(t, k, count)     the first `count` probe indices
 *   search(t, k)                   { index, avail, probes: [{ i, j, state }] } state: empty | defunct | other | match | full
 *   get(t, k)                      { found, value, entry, probes, frames }
 *   put(t, k, v?, opts)            { table, frames, probes, replaced, full, rehashed, entry, index }
 *   remove(t, k)                   { table, frames, probes, removed }
 *   rehash(t, N2?)                 { table, frames } reinsert every entry into a new array (default N2 = nextPrime(2N))
 *   loadFactor(t), entries(t), check(t)
 *   tableFrame(t, opts)            one frame (see the function); twoTables for rehashing
 *
 * Item ids: cell `c<i>`, index label `i<i>`, entry `k<entry id>` (it keeps its id while it floats above
 * the table, drops into a slot, turns into a defunct marker or moves to a new table on rehash).
 * With a prefix (the old table during rehashing) cells and labels are `<prefix>c<i>`, `<prefix>i<i>`.
 */

export const OPEN = ['linear', 'quadratic', 'double'];
export const isOpen = (t) => t.scheme !== 'chain';
export const NAMES = { chain: 'separate chaining', linear: 'linear probing', quadratic: 'quadratic probing', double: 'double hashing' };

/** Largest prime below N (double hashing's q). */
export function primeBelow(N) {
  for (let p = N - 1; p >= 2; p--) if (isPrime(p)) return p;
  return 1;
}

export function createTable({ scheme = 'linear', N = 11, q, maxLoad } = {}) {
  const t = { scheme, N, q: q ?? primeBelow(N), maxLoad: maxLoad ?? (scheme === 'chain' ? 0.9 : 0.5), n: 0, seq: 0 };
  if (scheme === 'chain') t.buckets = Array.from({ length: N }, () => []);
  else t.slots = Array(N).fill(null);
  return t;
}

function clone(t) {
  const c = { ...t };
  if (t.buckets) c.buckets = t.buckets.map((b) => b.slice());
  else c.slots = t.slots.slice();
  return c;
}

export const h = (t, k) => mod(k, t.N);
export const h2 = (t, k) => t.q - mod(k, t.q);

export function probe(t, k, i) {
  const j = h(t, k);
  if (t.scheme === 'linear') return mod(j + i, t.N);
  if (t.scheme === 'quadratic') return mod(j + i * i, t.N);
  if (t.scheme === 'double') return mod(j + i * h2(t, k), t.N);
  return j;
}

export const probeSequence = (t, k, count = t.N) => Array.from({ length: count }, (_, i) => probe(t, k, i));

export const loadFactor = (t) => t.n / t.N;

export function entries(t) {
  return isOpen(t) ? t.slots.filter((s) => s && !s.defunct) : t.buckets.flat();
}

/**
 * Open addressing search: probe until the key, an empty slot, or N probes. `avail` is the first slot a put
 * could use (the first defunct marker, else the empty slot that ended the search), or -1.
 */
export function search(t, k) {
  if (!isOpen(t)) {
    const j = h(t, k);
    const pos = t.buckets[j].findIndex((e) => e.key === k);
    return { index: pos >= 0 ? j : -1, pos, avail: j, probes: [{ i: 0, j, state: pos >= 0 ? 'match' : 'chain' }] };
  }
  const probes = [];
  let avail = -1;
  for (let i = 0; i < t.N; i++) {
    const j = probe(t, k, i);
    const s = t.slots[j];
    if (s === null) {
      probes.push({ i, j, state: 'empty' });
      return { index: -1, avail: avail >= 0 ? avail : j, probes };
    }
    if (s.defunct) {
      probes.push({ i, j, state: 'defunct' });
      if (avail < 0) avail = j;
    } else if (s.key === k) {
      probes.push({ i, j, state: 'match' });
      return { index: j, avail, probes };
    } else probes.push({ i, j, state: 'other' });
  }
  return { index: -1, avail, probes, exhausted: true };
}

/* ---------- layout and frames ---------- */

const PITCH = 52;
const CELL = 46;
const OPEN_ROW = 124; // row pitch when a large open table wraps
const CHAIN_STEP = 52; // chain node spacing
const FLOAT = 76; // how far above its slot a floating key hovers

const colsFor = (N) => (N <= 13 ? N : Math.ceil(N / Math.ceil(N / 12)));

function chainRowHeight(t, r, cols) {
  let m = 0;
  for (let i = r * cols; i < Math.min(t.N, (r + 1) * cols); i++) m = Math.max(m, t.buckets[i].length);
  return 110 + m * CHAIN_STEP;
}

/** Positions of the cells of t, top row at y0. */
function layoutOf(t, y0 = 0) {
  const cols = colsFor(t.N);
  const rows = Math.ceil(t.N / cols);
  const rowY = [y0];
  for (let r = 1; r < rows; r++) rowY.push(rowY[r - 1] + (isOpen(t) ? OPEN_ROW : chainRowHeight(t, r - 1, cols)));
  const pos = (i) => ({ x: (i % cols) * PITCH, y: rowY[Math.floor(i / cols)] });
  const last = rowY[rows - 1];
  const bottom = isOpen(t) ? last + 40 : last + chainRowHeight(t, rows - 1, cols) - 70;
  return { pos, cols, width: (cols - 1) * PITCH, bottom };
}

export const DEFUNCT_TEXT = 'DEF';

/** Items and links of one table. roles / tags are keyed by item id. */
function tableItems(t, { y0 = 0, prefix = '', omit } = {}) {
  const L = layoutOf(t, y0);
  const items = [];
  const links = [];
  for (let i = 0; i < t.N; i++) {
    const { x, y } = L.pos(i);
    if (isOpen(t)) {
      items.push({ id: `${prefix}c${i}`, x, y, shape: 'rect', w: CELL, h: 36, text: '', cls: 'slot', pick: !prefix });
      items.push({ id: `${prefix}i${i}`, x, y: y + 31, shape: 'label', text: String(i), cls: 'index', pick: false });
      const s = t.slots[i];
      if (s && !(omit && omit.has(s.id))) {
        items.push(s.defunct
          ? { id: `k${s.id}`, x, y, shape: 'rect', w: CELL, h: 36, text: DEFUNCT_TEXT, role: 'warn', cls: 'defunct' }
          : { id: `k${s.id}`, x, y, shape: 'rect', w: CELL, h: 36, text: String(s.key) });
      }
    } else {
      items.push({ id: `${prefix}c${i}`, x, y, shape: 'rect', w: CELL, h: 30, text: '', cls: 'slot', pick: !prefix });
      items.push({ id: `${prefix}i${i}`, x, y: y - 26, shape: 'label', text: String(i), cls: 'index', pick: false });
      let prev = `${prefix}c${i}`;
      t.buckets[i].forEach((e, d) => {
        if (omit && omit.has(e.id)) return;
        const id = `k${e.id}`;
        items.push({ id, x, y: y + (d + 1) * CHAIN_STEP + 6, r: 18, text: String(e.key) });
        links.push({ from: prev, to: id, id: `${prev}>${id}`, directed: true, quiet: true });
        prev = id;
      });
    }
  }
  return { items, links, L };
}

/**
 * One frame of table t.
 *   roles, tags     keyed by item id (use cellId / slotId / entryId)
 *   float           { entry, at, role, tags } an entry hovering above slot `at` (before it is placed)
 *   y0, prefix      where the table sits and the prefix of its cell ids
 */
export function tableFrame(t, { roles = {}, tags = {}, float = null, caption, badge, y0 = 0, prefix = '', extra = null } = {}) {
  const { items, links, L } = tableItems(t, { y0, prefix, omit: float ? new Set([float.entry.id]) : null });
  if (float) {
    const { x, y } = L.pos(float.at);
    const top = isOpen(t) ? y - FLOAT : y - FLOAT - 12;
    items.push(isOpen(t)
      ? { id: `k${float.entry.id}`, x, y: top, shape: 'rect', w: CELL, h: 36, text: String(float.entry.key) }
      : { id: `k${float.entry.id}`, x, y: top, r: 18, text: String(float.entry.key) });
    if (float.role) roles = { ...roles, [`k${float.entry.id}`]: float.role };
  }
  if (extra) {
    items.push(...extra.items);
    links.push(...extra.links);
  }
  return { items, links, roles, tags, caption, badge };
}

export const cellId = (i, prefix = '') => `${prefix}c${i}`;
export const entryId = (e) => `k${e.id}`;
/** The item that shows slot i: its entry (or defunct marker) if any, else the empty cell. */
export function slotId(t, i, prefix = '') {
  const s = t.slots?.[i];
  return s ? `k${s.id}` : `${prefix}c${i}`;
}

/** The new table below the old one, with the entries listed in `moved` drawn in the new table only. */
function twoTables(oldT, newT, moved, o = {}) {
  const top = tableItems(oldT, { prefix: 'o', omit: moved });
  const y0 = top.L.bottom + (isOpen(newT) ? 120 : 130);
  const frame = tableFrame(newT, { ...o, y0 });
  frame.items.push(...top.items);
  frame.links.push(...top.links);
  frame.items.push(
    { id: 'lbl-old', x: top.L.width / 2, y: isOpen(oldT) ? -44 : -50, shape: 'label', text: `old array, N = ${oldT.N}`, pick: false },
    { id: 'lbl-new', x: layoutOf(newT).width / 2, y: y0 - (isOpen(newT) ? 44 : 50), shape: 'label', text: `new array, N = ${newT.N}`, pick: false },
  );
  return frame;
}

/* ---------- operations ---------- */

const b = (x) => `<b>${x}</b>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** How probe i's index is computed, for captions. */
export function probeFormula(t, k, i) {
  const j = h(t, k);
  const N = t.N;
  if (t.scheme === 'linear') return `(${j} + ${i}) mod ${N} = ${probe(t, k, i)}`;
  if (t.scheme === 'quadratic') return `(${j} + ${i}\u00b2) mod ${N} = ${probe(t, k, i)}`;
  if (t.scheme === 'double') return `(${j} + ${i}\u00b7${h2(t, k)}) mod ${N} = ${probe(t, k, i)}`;
  return `${k} mod ${N} = ${j}`;
}

function homeCaption(t, k, what) {
  const j = h(t, k);
  let s = `${what}: h(${k}) = ${k} mod ${t.N} = ${b(j)}.`;
  if (t.scheme === 'double') s += ` Its step is h\u2032(${k}) = ${t.q} \u2212 (${k} mod ${t.q}) = ${b(h2(t, k))}.`;
  return s;
}

/** Roles and probe tags for an open addressing probe walk: probes[0..upto] tagged i=0.., the last one current. */
function walkMarks(t, probes, upto, current = 'visit') {
  const roles = {};
  const tags = {};
  probes.slice(0, upto + 1).forEach((p, n) => {
    const id = slotId(t, p.j);
    roles[id] = n === upto ? current : 'path';
    (tags[cellId(p.j)] ??= []).push(`i=${p.i}`);
  });
  return { roles, tags };
}

function probeCaption(t, k, p, more) {
  const s = t.slots[p.j];
  const where = `Probe i = ${p.i}: ${probeFormula(t, k, p.i)}.`;
  if (p.state === 'empty') return `${where} A[${p.j}] is <b>empty</b>, so ${k} is not in the table: had it been inserted, it would have stopped here or earlier.`;
  if (p.state === 'defunct') return `${where} A[${p.j}] is a <b>defunct</b> marker: something was removed here. ${k} could still be further along, so keep probing.${more ?? ''}`;
  if (p.state === 'match') return `${where} A[${p.j}] holds ${b(k)}: <b>found</b>.`;
  return `${where} A[${p.j}] holds ${s.key} \u2260 ${k}: a <b>collision</b>. Try the next index in the probe sequence.`;
}

const valueText = (v) => (v === undefined || v === null ? '' : `, ${v}`);

/** get(k): the value for key k, or null. */
export function get(t, k) {
  const r = search(t, k);
  const frames = [];
  const entry = r.index >= 0 ? (isOpen(t) ? t.slots[r.index] : t.buckets[r.index][r.pos]) : null;
  if (!isOpen(t)) {
    const j = h(t, k);
    const chain = t.buckets[j];
    frames.push(tableFrame(t, { roles: { [cellId(j)]: 'visit' }, caption: `${homeCaption(t, k, `get(${k})`)} Only bucket ${j}\u2019s list can hold it: ${chain.length ? `walk its ${plural(chain.length, 'entry')}` : 'it is empty'}.` }));
    const stop = r.pos >= 0 ? r.pos : chain.length - 1;
    for (let d = 0; d <= stop; d++) {
      const roles = { [cellId(j)]: 'path' };
      for (let e = 0; e < d; e++) roles[entryId(chain[e])] = 'path';
      const hit = d === r.pos;
      roles[entryId(chain[d])] = hit ? 'found' : 'visit';
      frames.push(tableFrame(t, { roles, caption: hit ? `${chain[d].key} = ${k}: <b>found</b> after ${plural(d + 1, 'comparison')}.` : `${chain[d].key} \u2260 ${k}. ${d === chain.length - 1 ? `End of the list: ${k} is <b>not</b> in the map. get returns null.` : 'Next entry in the list.'}` }));
    }
    if (chain.length === 0) frames.push(tableFrame(t, { roles: { [cellId(j)]: 'path' }, caption: `Bucket ${j} is empty: ${k} is <b>not</b> in the map, with no key comparisons at all. get returns null.` }));
    return { found: !!entry, value: entry?.value ?? null, entry, probes: r.probes, frames };
  }
  frames.push(tableFrame(t, { caption: homeCaption(t, k, `get(${k})`) }));
  r.probes.forEach((p, n) => {
    const { roles, tags } = walkMarks(t, r.probes, n, p.state === 'match' ? 'found' : p.state === 'empty' ? 'path' : 'visit');
    frames.push(tableFrame(t, { roles, tags, caption: probeCaption(t, k, p) + (p.state === 'match' || p.state === 'empty' ? ` ${plural(n + 1, 'probe')}.` : '') }));
  });
  if (r.exhausted) frames.push(tableFrame(t, { ...walkMarks(t, r.probes, r.probes.length - 1, 'path'), caption: `${t.N} probes and no empty slot: ${k} is <b>not</b> in the table.` }));
  return { found: !!entry, value: entry?.value ?? null, entry, probes: r.probes, frames };
}

/**
 * put(k, v): replace k's value if k is present, else add an entry. Afterwards, if n / N > maxLoad, rehash
 * (unless opts.rehash is false). If no slot can be found (a full table, or a quadratic probe sequence
 * that never meets a free slot) the table is unchanged and `full` is true.
 */
export function put(t0, k, v, { rehash: allow = true } = {}) {
  const t = clone(t0);
  const frames = [];
  const r = search(t, k);
  const entry = { id: `e${t.seq}`, key: k, ...(v === undefined ? {} : { value: v }) };
  const what = `put(${k}${valueText(v)})`;
  const out = { table: t, frames, probes: r.probes, replaced: false, full: false, rehashed: false, entry: null, index: -1 };

  if (!isOpen(t)) {
    const j = h(t, k);
    const chain = t.buckets[j];
    frames.push(tableFrame(t, { float: { entry, at: j, role: 'visit' }, roles: { [cellId(j)]: 'visit' }, caption: `${homeCaption(t, k, what)} Bucket ${j}\u2019s list ${chain.length ? `has ${plural(chain.length, 'entry')}: check that ${k} is not already one of them` : 'is empty'}.` }));
    const stop = r.pos >= 0 ? r.pos : chain.length - 1;
    for (let d = 0; d <= stop; d++) {
      const roles = { [cellId(j)]: 'path' };
      for (let e = 0; e < d; e++) roles[entryId(chain[e])] = 'path';
      roles[entryId(chain[d])] = d === r.pos ? 'found' : 'visit';
      frames.push(tableFrame(t, { float: { entry, at: j, role: 'visit' }, roles, caption: d === r.pos ? `${k} is already here: replace its value${v === undefined ? '' : ` with ${v}`}. n stays ${t.n}.` : `${chain[d].key} \u2260 ${k}.${d === chain.length - 1 ? ` End of the list: ${k} is new.` : ''}` }));
    }
    if (r.pos >= 0) {
      const old = chain[r.pos];
      chain[r.pos] = { ...old, ...(v === undefined ? {} : { value: v }) };
      Object.assign(out, { replaced: true, entry: chain[r.pos], index: j, old: old.value });
      frames.push(tableFrame(t, { roles: { [entryId(old)]: 'found' }, caption: `${what} replaced the value of ${k}. ${plural(r.pos + 1, 'comparison')}.` }));
      return out;
    }
    chain.push(entry);
    t.n++;
    t.seq++;
    Object.assign(out, { entry, index: j });
    frames.push(tableFrame(t, { roles: { [entryId(entry)]: 'new' }, caption: `Add ${b(k)} to the end of bucket ${j}\u2019s list${chain.length > 1 ? ` (it now holds ${chain.length} keys that all hash to ${j})` : ''}. n = ${t.n}, load factor \u03bb = n/N = ${t.n}/${t.N} = ${fmt(loadFactor(t))}.` }));
    return maybeRehash(out, allow);
  }

  const startAt = r.probes[0].j;
  frames.push(tableFrame(t, { float: { entry, at: startAt, role: 'visit' }, caption: `${homeCaption(t, k, what)} Probe from there.` }));
  r.probes.forEach((p, n) => {
    const { roles, tags } = walkMarks(t, r.probes, n);
    if (p.state === 'match') roles[slotId(t, p.j)] = 'found';
    let cap = probeCaption(t, k, p, n === r.probes.findIndex((x) => x.state === 'defunct') ? ` Remember A[${p.j}]: it is the first slot ${k} could go in.` : '');
    if (p.state === 'empty') cap = `Probe i = ${p.i}: ${probeFormula(t, k, p.i)}. A[${p.j}] is <b>empty</b>: ${k} is not in the table, so it is a new key.`;
    frames.push(tableFrame(t, { float: { entry, at: p.j, role: 'visit' }, roles, tags, caption: cap }));
  });
  const marks = walkMarks(t, r.probes, r.probes.length - 1, 'path');
  if (r.index >= 0) {
    const old = t.slots[r.index];
    t.slots[r.index] = { ...old, ...(v === undefined ? {} : { value: v }) };
    Object.assign(out, { replaced: true, entry: t.slots[r.index], index: r.index, old: old.value });
    frames.push(tableFrame(t, { tags: marks.tags, roles: { ...marks.roles, [slotId(t, r.index)]: 'found' }, caption: `${k} is already in the map: replace its value${v === undefined ? '' : ` with ${v}`}. n stays ${t.n}. ${plural(r.probes.length, 'probe')}.` }));
    return out;
  }
  if (r.avail < 0) {
    out.full = true;
    out.table = t0;
    frames.push(tableFrame(t0, { ...marks, caption: t.scheme === 'quadratic' && t.slots.some((s) => s === null || s.defunct)
      ? `${t.N} probes and no free slot, although the table has free cells: the quadratic probe sequence of ${k} visits only ${new Set(probeSequence(t, k)).size} distinct indices (${[...new Set(probeSequence(t, k))].sort((x, y) => x - y).join(', ')}), all taken. <b>The insertion fails.</b>`
      : `${t.N} probes and no free slot: the table is full. <b>The insertion fails.</b>` }));
    return out;
  }
  const reuse = t.slots[r.avail]?.defunct;
  t.slots[r.avail] = entry;
  t.n++;
  t.seq++;
  Object.assign(out, { entry, index: r.avail });
  const roles = { ...marks.roles, [entryId(entry)]: 'new' };
  frames.push(tableFrame(t, { roles, tags: marks.tags, caption: `${reuse ? `Place ${b(k)} in A[${r.avail}], the first defunct slot the search passed: reusing it keeps probe sequences short.` : `Place ${b(k)} in A[${r.avail}].`} ${plural(r.probes.length, 'probe')}. n = ${t.n}, \u03bb = ${t.n}/${t.N} = ${fmt(loadFactor(t))}.` }));
  return maybeRehash(out, allow);
}

function maybeRehash(out, allow) {
  const t = out.table;
  if (!allow || loadFactor(t) <= t.maxLoad) return out;
  const rr = rehash(t);
  out.frames.push(...rr.frames);
  out.table = rr.table;
  out.rehashed = true;
  return out;
}

export const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0$/, ''));

/** remove(k): delete k's entry. Open addressing leaves a defunct marker in its slot. */
export function remove(t0, k) {
  const t = clone(t0);
  const frames = [];
  const r = search(t, k);
  const out = { table: t, frames, probes: r.probes, removed: null };
  if (!isOpen(t)) {
    const j = h(t, k);
    const chain = t.buckets[j];
    frames.push(tableFrame(t, { roles: { [cellId(j)]: 'visit' }, caption: homeCaption(t, k, `remove(${k})`) }));
    const stop = r.pos >= 0 ? r.pos : chain.length - 1;
    for (let d = 0; d <= stop; d++) {
      const roles = { [cellId(j)]: 'path' };
      for (let e = 0; e < d; e++) roles[entryId(chain[e])] = 'path';
      roles[entryId(chain[d])] = d === r.pos ? 'remove' : 'visit';
      frames.push(tableFrame(t, { roles, caption: d === r.pos ? `Found ${b(k)}.` : `${chain[d].key} \u2260 ${k}.${d === chain.length - 1 ? ` End of the list: ${k} is not in the map; remove returns null.` : ''}` }));
    }
    if (r.pos < 0) {
      if (!chain.length) frames.push(tableFrame(t, { roles: { [cellId(j)]: 'path' }, caption: `Bucket ${j} is empty: ${k} is not in the map; remove returns null.` }));
      out.table = t0;
      return out;
    }
    const [e] = chain.splice(r.pos, 1);
    t.n--;
    out.removed = e;
    frames.push(tableFrame(t, { roles: { [cellId(j)]: 'path' }, caption: `Unlink ${b(k)} from the list: the entries after it move up. Nothing else changes. n = ${t.n}.` }));
    return out;
  }
  frames.push(tableFrame(t, { caption: homeCaption(t, k, `remove(${k})`) }));
  r.probes.forEach((p, n) => {
    const { roles, tags } = walkMarks(t, r.probes, n, p.state === 'match' ? 'remove' : 'visit');
    frames.push(tableFrame(t, { roles, tags, caption: p.state === 'empty' ? `${probeCaption(t, k, p)} remove returns null.` : probeCaption(t, k, p) }));
  });
  const marks = walkMarks(t, r.probes, r.probes.length - 1, 'path');
  if (r.index < 0) {
    if (r.exhausted) frames.push(tableFrame(t, { ...marks, caption: `${t.N} probes and no empty slot: ${k} is not in the table; remove returns null.` }));
    out.table = t0;
    return out;
  }
  const e = t.slots[r.index];
  t.slots[r.index] = { id: e.id, defunct: true };
  t.n--;
  out.removed = e;
  frames.push(tableFrame(t, { tags: marks.tags, roles: marks.roles, caption: `Replace ${b(k)} with a <b>defunct</b> marker, not with an empty slot: a later search for a key whose probe sequence ran through A[${r.index}] must keep going past it. n = ${t.n}.` }));
  return out;
}

/** Reinsert every entry, in index order, into a fresh array of capacity N2. Defunct markers are dropped. */
export function rehash(t, N2 = nextPrime(2 * t.N)) {
  const fresh = createTable({ scheme: t.scheme, N: N2, maxLoad: t.maxLoad });
  let nt = { ...fresh, seq: t.seq };
  const all = entries(t);
  const moved = new Set();
  const frames = [];
  const defuncts = isOpen(t) ? t.slots.filter((s) => s?.defunct).length : 0;
  frames.push(tableFrame(t, { caption: `\u03bb = ${t.n}/${t.N} = ${fmt(loadFactor(t))} is above ${t.maxLoad}. <b>Rehash</b>: make a new array with N = ${N2}, a prime about twice ${t.N}.` }));
  frames.push(twoTables(t, nt, moved, { caption: `Every key keeps its hash code, but its bucket was computed mod ${t.N}: it must be recomputed mod ${N2}, so entries cannot be copied index for index. Reinsert them one at a time.${defuncts ? ` The ${plural(defuncts, 'defunct marker')} ${defuncts === 1 ? 'is' : 'are'} simply dropped.` : ''}` }));
  for (const e of all) {
    const r = put(nt, e.key, e.value, { rehash: false });
    // Keep the entry's own id so it glides from the old array to the new one.
    nt = relabel(r.table, r.entry.id, e.id);
    nt.seq = t.seq;
    moved.add(e.id);
    const at = r.index;
    const extraProbes = r.probes.length - 1;
    frames.push(twoTables(t, nt, moved, {
      roles: { [`k${e.id}`]: 'new' },
      caption: `${b(e.key)}: ${e.key} mod ${N2} = ${h(nt, e.key)}${extraProbes > 0 && isOpen(nt) ? `, taken; after ${plural(extraProbes, 'more probe')} it goes in A[${at}]` : isOpen(nt) ? '' : `, bucket ${at}`}.${frames.length === 2 && isOpen(t) ? ` (It was at index ${t.slots.findIndex((s) => s?.id === e.id)} before.)` : ''}`,
    }));
  }
  frames.push(tableFrame(nt, { caption: `Done: ${plural(all.length, 'entry')} in ${N2} buckets, \u03bb = ${all.length}/${N2} = ${fmt(all.length / N2)}. The old array is garbage. This took O(n) time, paid for by the n insertions since the last rehash.` }));
  return { table: nt, frames };
}

function relabel(t, from, to) {
  if (isOpen(t)) t.slots = t.slots.map((s) => (s && s.id === from ? { ...s, id: to } : s));
  else t.buckets = t.buckets.map((bk) => bk.map((e) => (e.id === from ? { ...e, id: to } : e)));
  return t;
}

/** Table after putting these keys in order (no frames kept, no rehashing unless opts.maxLoad is set). */
export function fromKeys(opts, keys, values) {
  let t = createTable({ maxLoad: Infinity, ...opts });
  keys.forEach((k, i) => {
    t = put(t, k, values?.[i], { rehash: true }).table;
  });
  return t;
}

/** Invariants: n counts the entries, keys are distinct, and get finds every key at its slot. */
export function check(t) {
  const all = entries(t);
  if (all.length !== t.n) return `n = ${t.n} but ${all.length} entries`;
  if (new Set(all.map((e) => e.key)).size !== all.length) return 'duplicate keys';
  for (const e of all) {
    const r = search(t, e.key);
    if (r.index < 0) return `key ${e.key} unreachable`;
    if (!isOpen(t) && r.index !== h(t, e.key)) return `key ${e.key} in the wrong bucket`;
  }
  return null;
}

/** Home figure: linear probing, N = 11. 25 collides through a run of three, 14 is removed, 25 is found past the marker. */
export const HERO_KEYS = [3, 14, 27, 16];
export function heroFrames() {
  const t0 = fromKeys({ scheme: 'linear', N: 11 }, HERO_KEYS);
  const a = put(t0, 25, undefined, { rehash: false });
  const b = remove(a.table, 14);
  const c = get(b.table, 25);
  return [...a.frames, ...b.frames, ...c.frames];
}
