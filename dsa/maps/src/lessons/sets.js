import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { msFrom, msAdd, msRemove, msCount, msSize, mmFrom, mmPut, mmGet, mmRemove, mmRemoveAll, mmSize, mmEntries, multimapFrame, setUnion, setIntersection, setDifference } from '../model/maps.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/* ---------- figure: a multimap built from (course, student) pairs ---------- */

const PAIRS = [['CS', 'ana'], ['MA', 'ben'], ['CS', 'cy'], ['PH', 'ana'], ['MA', 'dee'], ['CS', 'eli']];

function multimapFigure() {
  let op = 'build';
  let player;
  const host = h('div');
  const MM = mmFrom(PAIRS);
  const vids = (mm, k) => mmGet(mm, k).map((_, d) => `v${k}-${d}`);
  const OPS = {
    build: () => {
      let mm = new Map();
      return PAIRS.map(([k, v]) => {
        mm = mmPut(mm, k, v);
        return multimapFrame(mm, { roles: { [`m${k}`]: 'visit', [`v${k}-${mm.get(k).length - 1}`]: 'new' }, caption: `put(${k}, ${v}): ${mm.get(k).length > 1 ? `${k} is already a key, so ${v} joins its collection` : `${k} is a new key with a one-value collection`}. size = ${mmSize(mm)}.` });
      });
    },
    get: () => [multimapFrame(MM, { roles: { mCS: 'found', ...Object.fromEntries(vids(MM, 'CS').map((id) => [id, 'found'])) }, caption: `get(CS) returns every value for CS: ${mmGet(MM, 'CS').join(', ')}. One map lookup, then the whole collection.` })],
    remove: () => {
      const after = mmRemove(MM, 'MA', 'ben');
      return [
        multimapFrame(MM, { roles: { mMA: 'visit', 'vMA-0': 'remove' }, caption: 'remove(MA, ben) removes one (key, value) pair.' }),
        multimapFrame(after, { roles: { mMA: 'path' }, caption: `MA keeps ${mmGet(after, 'MA').join(', ')}. size = ${mmSize(after)}.` }),
      ];
    },
    removeAll: () => {
      const after = mmRemoveAll(MM, 'CS');
      return [
        multimapFrame(MM, { roles: { mCS: 'remove', ...Object.fromEntries(vids(MM, 'CS').map((id) => [id, 'remove'])) }, caption: 'removeAll(CS) drops the key with its whole collection.' }),
        multimapFrame(after, { caption: `A key whose collection becomes empty disappears too. size = ${mmSize(after)}.` }),
      ];
    },
  };
  const fig = figure(
    {
      title: 'A multimap: course \u2192 students',
      wide: true,
      tools: [segmented([
        { value: 'build', label: 'Build' },
        { value: 'get', label: 'get(CS)' },
        { value: 'remove', label: 'remove(MA, ben)' },
        { value: 'removeAll', label: 'removeAll(CS)' },
      ], op, (v) => ((op = v), player.load(OPS[op]())), { label: 'Operation' })],
      note: 'Built on an ordinary map from each key to a list of its values. ana appears under two keys: values may repeat freely.',
    },
    host,
  );
  player = new Player(host, { frames: OPS[op](), view: { height: 260 } });
  return fig;
}

/* ---------- figure: set operations on sorted lists ---------- */

const SA = [2, 5, 8, 11, 14];
const SB = [3, 5, 9, 11, 17];

function mergeFigure() {
  const out = h('div', { class: 'table-wrap' });
  out.innerHTML = `<table><thead><tr><th>Operation</th><th>Result</th></tr></thead><tbody>
    <tr><td>A \u222a B (union)</td><td class="mono">${setUnion(SA, SB).join(', ')}</td></tr>
    <tr><td>A \u2229 B (intersection)</td><td class="mono">${setIntersection(SA, SB).join(', ')}</td></tr>
    <tr><td>A \u2212 B (difference)</td><td class="mono">${setDifference(SA, SB).join(', ')}</td></tr>
  </tbody></table>`;
  return figure({ title: `A = {${SA.join(', ')}}, B = {${SB.join(', ')}}`, wide: true, note: 'One merge pass over both sorted lists, O(n + m): advance past the smaller front element; equal fronts are a common element.' }, out);
}

/* ---------- checkpoint ---------- */

const BAG = ['red', 'blue', 'red', 'green', 'red', 'blue'];
let MS = msFrom(BAG);
MS = msRemove(msAdd(MS, 'green'), 'red');
const QA = [1, 4, 6, 9, 12];
const QB = [2, 4, 9, 10];
const QMM = mmFrom([['x', 1], ['y', 2], ['x', 3], ['x', 1]]);

const quiz = [
  {
    type: 'input',
    id: 'sets.multiset',
    prompt: `A multiset starts as {${BAG.join(', ')}}. Then add(green), remove(red). What is count(red)?`,
    answers: [String(msCount(MS, 'red'))],
    placeholder: 'count',
    explain: `red started with count ${msCount(msFrom(BAG), 'red')}; remove(red) takes away <b>one</b> occurrence, leaving <b>${msCount(MS, 'red')}</b>. size() is now ${msSize(MS)}. Stored as a map element \u2192 count, each of these is one O(1) expected map operation.`,
  },
  {
    type: 'input',
    id: 'sets.difference',
    prompt: `A = {${QA.join(', ')}}, B = {${QB.join(', ')}}. List A \u2212 B, smallest first, separated by commas.`,
    accept: (t) => t.replace(/\s/g, '') === setDifference(QA, QB).join(','),
    placeholder: 'e.g. 1, 2',
    explain: `Keep the elements of A that are not in B: <b>${setDifference(QA, QB).join(', ')}</b>. For comparison, A \u2229 B = {${setIntersection(QA, QB).join(', ')}}.`,
  },
  {
    type: 'input',
    id: 'sets.multimap-size',
    prompt: 'A multimap receives put(x, 1), put(y, 2), put(x, 3), put(x, 1). What is size()?',
    answers: [String(mmSize(QMM))],
    placeholder: 'size',
    explain: `A multimap keeps every pair, even a repeated one: ${mmEntries(QMM).map(([k, v]) => `(${k}, ${v})`).join(', ')}. size() = <b>${mmSize(QMM)}</b>, the number of pairs, not the number of keys (${QMM.size}).`,
  },
  {
    type: 'mcq',
    id: 'sets.which',
    prompt: 'A spell checker needs to answer "is this word in the dictionary?" and nothing else. Which structure fits?',
    choices: ['A set', 'A multiset', 'A multimap', 'A sorted map with floorEntry'],
    answer: 0,
    explain: 'Only membership matters: no counts, no values, no order. A <b>set</b> backed by a hash table answers contains in O(1) expected time.',
  },
];

export default {
  id: 'sets',
  title: 'Sets, multisets and multimaps',
  group: 'Sorted maps & relatives',
  blurb: 'Relatives of the map: keys without values, keys with counts, and keys with many values, each built on a map.',
  quiz,
  render(root) {
    root.append(
      p('Three structures reuse everything about maps:'),
      h('ul', { class: 'reveal', html: `
        <li>A <b>set</b> is an unordered collection of distinct elements: add(e), remove(e), contains(e). It is a map with keys and no values.</li>
        <li>A <b>multiset</b> (or <em>bag</em>) allows repeats: count(e) says how many copies there are. It is a map from element to count.</li>
        <li>A <b>multimap</b> lets one key have many values: get(k) returns all of them. It is a map from key to a collection of values.</li>` }),
    );

    root.append(section('Sets'));
    root.append(
      p('With a hash table underneath, add, remove and contains are O(1) expected. With a sorted structure underneath, the set also iterates in order and supports the nearest-element queries of the last chapter.'),
      p('The classic set operations are union (A \u222a B), intersection (A \u2229 B) and difference (A \u2212 B). With hashing, each costs one contains test per element of one set. With both sets as sorted lists, a single <b>merge</b> pass does it in O(n + m):'),
    );
    root.append(mergeFigure());

    root.append(section('Multisets'));
    root.append(
      p('Store each distinct element once, with its count. add(e) increments the count (from 0 if e is new); remove(e) decrements it and drops e when it reaches 0. size() is the sum of the counts, which is easy to keep up to date. A word-frequency counter is a multiset.'),
    );

    root.append(section('Multimaps'));
    root.append(
      p('A multimap stores (k, v) pairs where a key may repeat: a course and its students, a word and the pages it appears on. Underneath is an ordinary map from k to a list (or set) of values. put(k, v) appends to k\u2019s list, creating it if needed; remove(k, v) removes one pair; removeAll(k) drops the key and its list; size() counts pairs.'),
    );
    root.append(multimapFigure());
    root.append(
      callout('info', 'Pick the smallest tool', 'Need only membership? A set. Need how many? A multiset. Need every value for a key? A multimap. Need the nearest key? A sorted map. Each is a thin layer over a map, so each inherits its running times.'),
    );

    root.append(checkpoint(quiz));
  },
};
