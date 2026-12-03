import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { fromKeys, findIndex, ceilingEntry, floorEntry, higherEntry, lowerEntry, subMap, put, remove, rowFrame } from '../model/sorted.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/** Departure times (minutes past the hour) of a bus line. */
const KEYS = [4, 11, 19, 23, 30, 38, 45, 52, 57];
const A = fromKeys(KEYS);

const QUERIES = {
  find: () => findIndex(A, 38).frames,
  ceiling: () => ceilingEntry(A, 26).frames,
  floor: () => floorEntry(A, 26).frames,
  higher: () => higherEntry(A, 30).frames,
  lower: () => lowerEntry(A, 4).frames,
  sub: () => subMap(A, 15, 40).frames,
};

function queryFigure() {
  let q = 'ceiling';
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'One binary search answers every nearest-key query',
      wide: true,
      tools: [segmented([
        { value: 'find', label: 'get(38)' },
        { value: 'ceiling', label: 'ceiling(26)' },
        { value: 'floor', label: 'floor(26)' },
        { value: 'higher', label: 'higher(30)' },
        { value: 'lower', label: 'lower(4)' },
        { value: 'sub', label: 'subMap(15, 40)' },
      ], q, (v) => ((q = v), player.load(QUERIES[q]())), { label: 'Query' })],
      note: 'Keys are bus departure minutes. When the key is missing, the search ends with lo at the first larger key; every query is a step from there.',
    },
    host,
  );
  player = new Player(host, { frames: QUERIES[q](), view: { height: 170 } });
  return fig;
}

function updateFigure() {
  let op = 'put';
  let player;
  const host = h('div');
  const OPS = { put: () => put(A, 14).frames, remove: () => remove(A, 19).frames };
  const fig = figure(
    {
      title: 'Updates shift the array',
      wide: true,
      tools: [segmented([{ value: 'put', label: 'put(14)' }, { value: 'remove', label: 'remove(19)' }], op, (v) => ((op = v), player.load(OPS[op]())), { label: 'Operation' })],
      note: 'Finding the spot is O(log n); making room or closing the gap moves every later entry.',
    },
    host,
  );
  player = new Player(host, { frames: OPS[op](), view: { height: 230 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const QK = [6, 13, 21, 28, 34, 40, 47];
const QA = fromKeys(QK);
const key = (r) => (r.entry ? String(r.entry.key) : 'null');
const ids = (arr, keys) => keys.map((k) => `s${arr.find((e) => e.key === k).id}`);
const qFind = findIndex(QA, 30);
// The keys binary search compared with: the cells tagged mid, one per comparison frame.
const mids = qFind.frames.flatMap((f) => Object.entries(f.tags).filter(([, t]) => t.includes('mid')).map(([c]) => QA[Number(c.slice(1))].key));

const quiz = [
  {
    type: 'input',
    id: 'sorted-maps.floor',
    prompt: `Keys ${QK.join(', ')}. What does floorEntry(27) return? (Type the key, or null.)`,
    answers: [key(floorEntry(QA, 27))],
    placeholder: 'key',
    explain: `The greatest key \u2264 27 is <b>${key(floorEntry(QA, 27))}</b>. Binary search ends with lo at the first key larger than 27; floor is the entry just left of it.`,
  },
  {
    type: 'input',
    id: 'sorted-maps.higher',
    prompt: `Same keys. What does higherEntry(${QK.at(-1)}) return?`,
    answers: [key(higherEntry(QA, QK.at(-1)))],
    placeholder: 'key or null',
    explain: `${QK.at(-1)} is the largest key, and higher wants a key strictly greater: the answer is <b>${key(higherEntry(QA, QK.at(-1)))}</b>. ceilingEntry(${QK.at(-1)}) would return ${key(ceilingEntry(QA, QK.at(-1)))}.`,
  },
  {
    type: 'pick',
    id: 'sorted-maps.mids',
    prompt: 'findIndex(30) runs binary search on this array. Click the keys it compares with 30, in order.',
    ordered: true,
    build: () => ({ frame: rowFrame(QA, { end: true }), answer: ids(QA, mids), after: qFind.frames.at(-1) }),
    view: { height: 130 },
    explain: `mid = \u230a(lo + hi)/2\u230b each round: ${mids.join(', ')}. That is ${qFind.steps} comparisons, then lo = ${qFind.index} > hi, so 30 would go at index ${qFind.index}.`,
  },
  {
    type: 'mcq',
    id: 'sorted-maps.cost',
    prompt: 'A sorted array map holds n entries. What do get and put cost in the worst case?',
    choices: ['get O(log n), put O(log n)', 'get O(log n), put O(n)', 'get O(1), put O(n)', 'get O(n), put O(n)'],
    answer: 1,
    explain: 'get is a binary search, O(log n). put finds its spot in O(log n) too, but inserting at index j shifts the n \u2212 j entries after it: O(n). A balanced search tree gets both down to O(log n).',
  },
];

export default {
  id: 'sorted-maps',
  title: 'Sorted maps',
  group: 'Sorted maps & relatives',
  blurb: 'Keys kept in order answer what a hash table cannot: the nearest key above or below, the first and last, every key in a range.',
  quiz,
  render(root) {
    root.append(
      p('A hash table scatters keys on purpose, so it cannot answer questions about <b>order</b>: which train leaves next after 10:26, which price is the closest one under a budget, which events fall between two dates. A <b>sorted map</b> keeps the map ADT and adds:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>Returns the entry with</th></tr></thead><tbody>
        <tr><td class="mono">firstEntry(), lastEntry()</td><td>the smallest, the largest key</td></tr>
        <tr><td class="mono">ceilingEntry(k)</td><td>the least key \u2265 k</td></tr>
        <tr><td class="mono">floorEntry(k)</td><td>the greatest key \u2264 k</td></tr>
        <tr><td class="mono">higherEntry(k)</td><td>the least key &gt; k</td></tr>
        <tr><td class="mono">lowerEntry(k)</td><td>the greatest key &lt; k</td></tr>
        <tr><td class="mono">subMap(k1, k2)</td><td>every key with k1 \u2264 key &lt; k2, in order</td></tr>
      </tbody>` })),
      p('Each returns null when no such key exists. Iteration (keySet, entrySet) now goes in increasing key order.'),
    );

    root.append(section('A sorted array and binary search'));
    root.append(
      p('Store the entries in an array sorted by key. Binary search keeps a range [lo, hi] that must contain k if it is anywhere, compares k with the middle entry and throws half the range away. When k is missing the range empties with lo one past hi, and lo is exactly where k would be inserted: the index of the first larger key. From there, ceiling is index lo, floor is lo \u2212 1, and higher and lower differ only when k itself is present.'),
    );
    root.append(queryFigure());

    root.append(section('Costs'));
    root.append(updateFigure());
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>sorted array</th></tr></thead><tbody>
        <tr><td class="mono">get, ceiling, floor, higher, lower</td><td class="mono">O(log n)</td></tr>
        <tr><td class="mono">firstEntry, lastEntry, size</td><td class="mono">O(1)</td></tr>
        <tr><td class="mono">subMap with s results</td><td class="mono">O(log n + s)</td></tr>
        <tr><td class="mono">put, remove</td><td class="mono">O(n)</td></tr>
      </tbody>` })),
      callout('key', 'When to use which', 'A sorted array suits a map that is built once and queried often (a lookup table, a price list). If updates are frequent, a balanced search tree gives O(log n) for everything; if order is never needed, a hash table gives O(1) expected.'),
    );

    root.append(checkpoint(quiz));
  },
};
