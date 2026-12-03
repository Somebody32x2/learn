/**
 * Adaptable priority queue: a heap of location-aware entries (no DOM), built on heap.js.
 *
 * An entry is { id, key, value, index }, where index is the entry's slot in the heap array; heap.js updates it on
 * every move. The entry object itself is the user's token, or locator: insert returns it, and remove, replaceKey
 * and replaceValue take it back and reach its slot through entry.index in O(1), with no search.
 *
 *   fromPairs(pairs)            fresh entries for [[key, value], ...] in that array order (the caller makes it a heap)
 *   isValid(heap, e)            e is still in this heap: heap[e.index] === e
 *   apq(heap, op, opts)         one operation, IN PLACE on heap and its entries (tokens stay the same objects):
 *                               { frames, ret, dir: 'up' | 'down' | null, moved (keys that swapped with the moving entry) }
 *       op: ['insert', k, v] | ['min'] | ['removeMin'] | ['remove', e] | ['replaceKey', e, k] | ['replaceValue', e, v]
 *       opts: { slots, token } token: the entry the figure points at (default: the op's entry)
 *       An invalid e (already removed, or from another heap) throws, like the ADT says.
 *   apqFrame(heap, opts)        heapFrame with key,value boxes, plus a `token` label under the token's array box,
 *                               with an arrow to it, that shows the index field (ids `tok`, `tok-link`)
 *   fmt(e)                      '(14,W)'
 */
import { heapFrame, upheap, downheap, parent, cellAt, freshId } from './heap.js';

export const fmt = (e) => `(${e.key},${e.value})`;
const b = (x) => `<b>${x}</b>`;

export function fromPairs(pairs) {
  return pairs.map(([key, value], i) => ({ id: `e${i}`, key, value, index: i }));
}

export const isValid = (heap, e) => e != null && Number.isInteger(e.index) && heap[e.index] === e;

export function apqFrame(heap, { slots = heap.length, token, roles = {}, tags = {}, ...o } = {}) {
  const live = token && isValid(heap, token);
  const f = heapFrame(heap, { slots, entries: true, roles, tags: live ? { ...tags, [token.id]: [...(tags[token.id] ?? []), 'token'] } : tags, ...o });
  if (token) {
    const at = cellAt(Math.max(slots, heap.length, 1), live ? token.index : Math.min(token.last ?? 0, Math.max(slots, heap.length, 1) - 1));
    f.items.push({ id: 'tok', x: at.x + 22, y: at.y + 70, shape: 'label', text: live ? `token \u2192 ${token.key},${token.value} \u00b7 index ${token.index}` : 'token: removed, now invalid', pick: false });
    if (live) f.links.push({ from: 'tok', to: `a${token.id}`, id: 'tok-link', directed: true });
  }
  return f;
}

/** Restore heap order around index j after its key changed or a new entry arrived there. */
function bubble(heap, j, ctx) {
  if (j > 0 && heap[j].key < heap[parent(j)].key) return { dir: 'up', moved: upheap(heap, j, ctx) };
  return { dir: 'down', moved: downheap(heap, j, ctx) };
}

export function apq(heap, [op, a, c], { slots = heap.length, token } = {}) {
  const frames = [];
  const tok = () => token ?? (a && typeof a === 'object' ? a : undefined);
  const F = (h, o) => apqFrame(h, { slots, token: tok(), ...o });
  const push = (o) => frames.push(F(heap, o));
  const call = (txt) => ({ badge: txt });
  const check = (e) => {
    if (!isValid(heap, e)) throw new Error(`invalid entry ${e ? fmt(e) : e}: it is not in this priority queue`);
  };

  if (op === 'insert') {
    const e = { id: freshId(heap), key: a, value: c, index: heap.length };
    if (!token) token = e;
    heap.push(e);
    push({
      ...call(`insert(${a},${c})`),
      roles: { [e.id]: 'new' },
      caption: `insert(${a}, ${c}) creates the entry ${b(fmt(e))} with index field ${e.index}, the last position, and <b>returns it</b>: that object is the token the caller keeps.`,
    });
    const { moved } = heap.length > 1 ? bubble(heap, e.index, { frames, F }) : { moved: [] };
    return { frames, ret: e, dir: moved.length ? 'up' : null, moved };
  }

  if (op === 'min') {
    const e = heap[0] ?? null;
    push({ ...call('min()'), roles: e ? { [e.id]: 'found' } : {}, caption: e ? `min() returns the root\u2019s entry ${b(fmt(e))}: nothing moves.` : 'min() on an empty queue returns null.' });
    return { frames, ret: e, dir: null, moved: [] };
  }

  if (op === 'replaceValue') {
    check(a);
    const old = a.value;
    a.value = c;
    push({
      ...call(`replaceValue(token, ${c})`),
      roles: { [a.id]: 'found' },
      caption: `replaceValue(token, ${c}): token.index = ${a.index} leads straight to the entry, and its value changes from ${old} to ${b(c)}. Values never affect heap order, so <b>nothing moves</b>: O(1).`,
    });
    return { frames, ret: a, dir: null, moved: [] };
  }

  if (op === 'replaceKey') {
    check(a);
    const old = a.key;
    const j = a.index;
    push({
      ...call(`replaceKey(token, ${c})`),
      roles: { [a.id]: 'visit' },
      caption: `replaceKey(token, ${c}): token.index = ${j}, so the entry is at A[${j}] without any search.`,
    });
    a.key = c;
    const up = j > 0 && c < heap[parent(j)].key;
    push({
      ...call(`replaceKey(token, ${c})`),
      roles: { [a.id]: 'visit' },
      caption: c === old
        ? `The key stays ${old}: heap order cannot break.`
        : `Its key changes from ${old} to ${b(c)}. ${c < old ? `A smaller key can only break heap order <b>above</b> it, ${up ? `and it does: ${c} &lt; its parent ${heap[parent(j)].key}. Up-heap bubbling.` : j === 0 ? 'but it is the root.' : `but ${c} \u2265 its parent ${heap[parent(j)].key}, so all is well.`}` : `A larger key can only break heap order <b>below</b> it: down-heap bubbling.`}`,
    });
    if (c === old || (c < old && !up)) return { frames, ret: a, dir: null, moved: [] };
    const { dir, moved } = bubble(heap, j, { frames, F });
    push({
      ...call(`replaceKey(token, ${c})`),
      roles: { [a.id]: 'found' },
      caption: `Done: ${moved.length} swap${moved.length === 1 ? '' : 's'}, and every swap rewrote the index field of both entries it moved. The token is the same object as before; its index field now says ${b(a.index)}.`,
    });
    return { frames, ret: a, dir: moved.length ? dir : null, moved };
  }

  if (op === 'remove' || op === 'removeMin') {
    if (op === 'removeMin' && !heap.length) {
      push({ ...call('removeMin()'), caption: 'removeMin() on an empty queue returns null.' });
      return { frames, ret: null, dir: null, moved: [] };
    }
    const e = op === 'removeMin' ? heap[0] : a;
    check(e);
    const label = op === 'removeMin' ? 'removeMin()' : 'remove(token)';
    const j = e.index;
    push({
      ...call(label),
      roles: { [e.id]: 'remove' },
      caption: op === 'removeMin'
        ? `removeMin(): the entry ${b(fmt(e))} at the root goes.`
        : `remove(token): token.index = ${j}, so the entry ${b(fmt(e))} is at A[${j}]. No scan of the heap is needed.`,
    });
    const last = heap.pop();
    e.last = j;
    e.index = -1; // no longer in the heap: any later use of this token is an error
    if (last === e) {
      push({ ...call(label), caption: `It was the last position, so it simply goes: the heap stays complete and in order. Nothing else moves.` });
      return { frames, ret: e, dir: null, moved: [] };
    }
    heap[j] = last;
    last.index = j;
    push({
      ...call(label),
      roles: { [last.id]: 'visit' },
      caption: `As in removeMin, the <b>last</b> entry ${b(fmt(last))} fills the hole: it moves to A[${j}], and its index field changes from ${heap.length} to ${j}. Its key may be too small for its new parent or too large for its new children.`,
    });
    const { dir, moved } = bubble(heap, j, { frames, F });
    push({
      ...call(label),
      roles: { [last.id]: 'found' },
      caption: `Done: ${b(fmt(e))} is gone, ${dir === 'up' ? 'up-heap' : 'down-heap'} bubbling made ${moved.length} swap${moved.length === 1 ? '' : 's'}, and every entry that moved knows its new index.`,
    });
    return { frames, ret: e, dir: moved.length ? dir : null, moved };
  }

  throw new Error(`unknown op ${op}`);
}
