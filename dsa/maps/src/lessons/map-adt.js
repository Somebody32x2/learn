import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { tableFromPairs, tget, tput, tremove } from '../model/maps.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/** Stock on a market stall: fruit -> crates left. */
const STOCK = tableFromPairs([['fig', 4], ['kiwi', 2], ['lime', 7], ['pear', 1]]);

/* ---------- figure: the four operations on an unsorted list ---------- */

const OPS = {
  get: () => tget(STOCK, 'lime').frames,
  miss: () => tget(STOCK, 'plum').frames,
  replace: () => tput(STOCK, 'kiwi', 9).frames,
  add: () => tput(STOCK, 'plum', 3).frames,
  remove: () => tremove(STOCK, 'kiwi').frames,
};

function listFigure() {
  let op = 'get';
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'A map as an unsorted list of entries',
      wide: true,
      tools: [segmented([
        { value: 'get', label: 'get(lime)' },
        { value: 'miss', label: 'get(plum)' },
        { value: 'replace', label: 'put(kiwi, 9)' },
        { value: 'add', label: 'put(plum, 3)' },
        { value: 'remove', label: 'remove(kiwi)' },
      ], op, (v) => ((op = v), player.load(OPS[op]())), { label: 'Operation' })],
      note: 'Each box is one entry, key: value. Every operation starts with the same scan from index 0, because nothing about a key says where its entry is.',
    },
    host,
  );
  player = new Player(host, { frames: OPS[op](), view: { height: 170 } });
  return fig;
}

/* ---------- checkpoint ---------- */

// A trace on an empty map; every answer is computed by running it.
const TRACE = [['put', 'ant', 3], ['put', 'bee', 5], ['put', 'ant', 8], ['get', 'cat'], ['remove', 'bee'], ['put', 'cat', 1]];
const traced = (() => {
  let list = [];
  const out = [];
  for (const [op, k, v] of TRACE) {
    if (op === 'put') {
      const r = tput(list, k, v);
      list = r.list;
      out.push(r.old);
    } else if (op === 'get') out.push(tget(list, k).value);
    else {
      const r = tremove(list, k);
      list = r.list;
      out.push(r.old);
    }
  }
  return { out, size: list.length, list };
})();
const traceText = TRACE.map(([op, k, v]) => `${op}(${k}${v === undefined ? '' : `, ${v}`})`).join(', ');
const show = (x) => (x === null ? 'null' : String(x));
const thirdPut = show(traced.out[2]);

const quiz = [
  {
    type: 'mcq',
    id: 'map-adt.put-return',
    prompt: `Starting from an empty map: ${traceText}. What does the third call, put(ant, 8), return?`,
    choices: ['null', '3', '8', 'true'],
    answer: ['null', '3', '8', 'true'].indexOf(thirdPut),
    explain: `ant is already a key (put(ant, 3) added it), so put <b>replaces</b> its value and returns the <b>old</b> one, ${thirdPut}. A put returns null only when the key is new. The map still has one entry for ant: keys are unique.`,
  },
  {
    type: 'input',
    id: 'map-adt.size',
    prompt: `Same trace: ${traceText}. What is size() at the end?`,
    answers: [String(traced.size)],
    placeholder: 'size',
    explain: `The keys at the end are ${traced.list.map((e) => e.key).join(' and ')}: put(ant, 8) replaced a value instead of adding an entry, get(cat) changes nothing, remove(bee) took one away and put(cat, 1) added one. size() = <b>${traced.size}</b>.`,
  },
  {
    type: 'mcq',
    id: 'map-adt.null',
    prompt: 'A map allows null values. get(k) returns null. What do you know?',
    choices: ['k is not a key', 'k is a key whose value is null', 'Either one: get alone cannot tell them apart', 'The map is empty'],
    answer: 2,
    explain: 'get returns null both for a missing key and for a key stored with the value null. A map that allows null values needs a separate test, such as <b>containsKey(k)</b>, to tell the two cases apart.',
  },
  {
    type: 'mcq',
    id: 'map-adt.remove-last',
    prompt: 'Removing from the unsorted list moves the <b>last</b> entry into the hole. Why is that allowed?',
    choices: [
      'Because the map ADT promises no order among entries, so any arrangement is a valid list',
      'Because the last entry is always the most recently used',
      'Because it keeps the keys sorted',
      'It is not allowed: the entries after the hole must shift left',
    ],
    answer: 0,
    explain: 'An unsorted list keeps no order, so moving one entry costs O(1) and loses nothing. The scan to find the key is still O(n). A <b>sorted</b> list could not do this: there every entry after the hole has to shift.',
  },
];

export default {
  id: 'map-adt',
  title: 'The map ADT',
  group: 'Maps',
  blurb: 'Key-value entries with unique keys: get, put and remove, what each returns, and why a plain list makes them all O(n).',
  quiz,
  render(root) {
    root.append(
      p('A <b>map</b> stores <b>entries</b> (k, v): a <b>key</b> k and a <b>value</b> v. Keys are unique: a map holds at most one entry per key, and you find a value by giving its key. Many keys may share a value. The other names for the same idea are <em>associative array</em> and <em>dictionary</em>.'),
      p('Maps are everywhere: a phone\u2019s contacts (name \u2192 number), a compiler\u2019s symbol table (identifier \u2192 type and address), a cache (URL \u2192 page), a gradebook (student ID \u2192 record). The key is what you already know; the value is what you want.'),
      p('The methods of a map M:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>Does</th><th>Returns</th></tr></thead><tbody>
        <tr><td class="mono">get(k)</td><td>look up k</td><td>its value, or <b>null</b> if k is not a key</td></tr>
        <tr><td class="mono">put(k, v)</td><td>if k is a key, replace its value with v; else add (k, v)</td><td>the <b>old</b> value, or null if k was new</td></tr>
        <tr><td class="mono">remove(k)</td><td>delete k\u2019s entry</td><td>its value, or null if k was not a key</td></tr>
        <tr><td class="mono">size()</td><td></td><td>the number of entries n</td></tr>
        <tr><td class="mono">isEmpty()</td><td></td><td>whether n = 0</td></tr>
        <tr><td class="mono">keySet()</td><td></td><td>an iterable of the keys</td></tr>
        <tr><td class="mono">values()</td><td></td><td>an iterable of the values (with repeats, one per entry)</td></tr>
        <tr><td class="mono">entrySet()</td><td></td><td>an iterable of the (k, v) entries</td></tr>
      </tbody>` })),
      callout('warn', 'null means two things', 'If a map lets null be a value, get(k) returning null could mean "k is missing" or "k maps to null". Java\u2019s Map adds <span class="mono">containsKey(k)</span> to settle it. The figures here never store null values.'),
    );

    root.append(section('The simplest map: an unsorted list'));
    root.append(
      p('Keep the entries in an array list, in no particular order. Every method has to find the key first, and nothing tells you where it is, so it scans from the front:'),
      h('ol', { class: 'steps reveal', html: `
        <li><b>get(k)</b>: scan until an entry has key k; return its value. Reaching the end means k is missing.</li>
        <li><b>put(k, v)</b>: scan; if k is found, overwrite the value. Otherwise append (k, v) at the end. You cannot skip the scan: appending without it could create a second entry for k.</li>
        <li><b>remove(k)</b>: scan; if found, move the <b>last</b> entry into its slot and shrink the list by one. Order does not matter, so nothing needs to shift.</li>` }),
    );
    root.append(listFigure());
    root.append(
      p('Each operation costs one comparison per entry passed, so get, put and remove are all <b>O(n)</b> in the worst case (and for any key that is missing, always n comparisons). The list is fine for a handful of entries and hopeless for a million.'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Structure</th><th>get</th><th>put</th><th>remove</th><th>Chapter</th></tr></thead><tbody>
        <tr><td>unsorted list</td><td class="mono">O(n)</td><td class="mono">O(n)</td><td class="mono">O(n)</td><td>this one</td></tr>
        <tr><td>hash table</td><td class="mono">O(1) expected</td><td class="mono">O(1) expected</td><td class="mono">O(1) expected</td><td>Hash codes to Load factor</td></tr>
        <tr><td>sorted array</td><td class="mono">O(log n)</td><td class="mono">O(n)</td><td class="mono">O(n)</td><td>Sorted maps</td></tr>
        <tr><td>balanced search tree</td><td class="mono">O(log n)</td><td class="mono">O(log n)</td><td class="mono">O(log n)</td><td>the Trees topic</td></tr>
      </tbody>` })),
      callout('key', 'The idea of hashing', 'The scan is slow because a key carries no address. A <b>hash table</b> computes one: a function turns the key into an array index, so get jumps straight to the right slot. The next chapters build that function and deal with what happens when two keys get the same index.'),
    );

    root.append(checkpoint(quiz));
  },
};
