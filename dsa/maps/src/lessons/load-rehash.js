import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { fromKeys, get, put, remove, rehash, tableFrame, loadFactor, fmt, NAMES } from '../model/hashtable.js';
import { nextPrime } from '../model/hashing.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/* ---------- figure: an insertion that triggers a rehash ---------- */

const KEYS = { linear: [7, 12, 18], chain: [7, 12, 18, 3, 20, 9, 14, 1] };
const NEXT = { linear: 23, chain: 22 };

function rehashFigure() {
  let scheme = 'linear';
  let player;
  const host = h('div');
  const frames = () => {
    const t = fromKeys({ scheme, N: 7 }, KEYS[scheme]);
    t.maxLoad = scheme === 'chain' ? 1.2 : 0.5;
    return put(t, NEXT[scheme]).frames;
  };
  const fig = figure(
    {
      title: 'Growing the table',
      wide: true,
      tools: [segmented([{ value: 'linear', label: 'Linear probing, \u03bb \u2264 0.5' }, { value: 'chain', label: 'Chaining, \u03bb \u2264 1.2' }], scheme, (v) => ((scheme = v), player.load(frames())), { label: 'Scheme' })],
      note: 'N = 7 grows to the next prime above 14, which is 17. Watch the keys change places: the index is recomputed mod the new N.',
    },
    host,
  );
  player = new Player(host, { frames: frames(), view: { height: 440 } });
  return fig;
}

/* ---------- sandbox ---------- */

const START = [3, 14, 27, 16];

function sandbox() {
  let scheme = 'linear';
  let t;
  const host = h('div');
  const msg = h('div', { class: 'lab-msg', 'aria-live': 'polite' });
  const input = h('input', {
    class: 'key-input',
    type: 'text',
    inputmode: 'numeric',
    placeholder: 'key, e.g. 25',
    'aria-label': 'Key',
    onkeydown: (e) => e.key === 'Enter' && run('put'),
  });
  const player = new Player(host, { frames: [{ items: [], links: [] }], view: { height: 300 } });
  const status = () => `${NAMES[scheme]}, N = ${t.N}, n = ${t.n}, \u03bb = ${fmt(loadFactor(t))}; rehash when \u03bb > ${t.maxLoad}.`;

  function reset(keys) {
    t = fromKeys({ scheme, N: 11 }, keys);
    t.maxLoad = scheme === 'chain' ? 0.9 : 0.5;
    msg.textContent = '';
    player.load([tableFrame(t, { caption: `${status()} Put, get or remove keys; each one plays step by step.` })]);
  }
  function run(op) {
    const key = Number(input.value.trim());
    msg.textContent = '';
    if (input.value.trim() === '' || !Number.isInteger(key) || key < 0 || key > 999) return void (msg.textContent = 'Type a whole number from 0 to 999.');
    if (op === 'put' && t.n >= 30) return void (msg.textContent = 'This demo holds 30 keys. Remove some first.');
    let frames;
    if (op === 'get') frames = get(t, key).frames;
    else {
      const r = op === 'put' ? put(t, key) : remove(t, key);
      t = r.table;
      frames = r.frames;
      if (r.full) msg.textContent = 'No free slot on this key\u2019s probe sequence: the insertion failed.';
    }
    frames.push(tableFrame(t, { caption: status() }));
    player.load(frames);
  }
  function doRehash() {
    msg.textContent = '';
    const r = rehash(t);
    t = r.table;
    player.load(r.frames);
  }
  reset(START);

  return figure(
    {
      title: 'Try it',
      wide: true,
      tools: [segmented([
        { value: 'chain', label: 'Chaining' },
        { value: 'linear', label: 'Linear' },
        { value: 'quadratic', label: 'Quadratic' },
        { value: 'double', label: 'Double' },
      ], scheme, (v) => ((scheme = v), reset(START)), { label: 'Scheme' })],
      note: 'Predict each probe sequence before you press play. Try keys that share a home (3, 14, 25, 36), remove one in the middle of the run, then search for the last.',
    },
    h('div', { class: 'lab-form' },
      input,
      h('button', { class: 'btn small', text: 'put', onclick: () => run('put') }),
      h('button', { class: 'btn small ghost', text: 'get', onclick: () => run('get') }),
      h('button', { class: 'btn small ghost', text: 'remove', onclick: () => run('remove') }),
      h('button', { class: 'btn small ghost', text: 'Rehash', title: 'Rebuild into a bigger array now', onclick: doRehash }),
      h('button', { class: 'btn small ghost', text: 'Reset', onclick: () => reset(START) }),
      h('button', { class: 'btn small ghost', text: 'Clear', onclick: () => reset([]) }),
    ),
    msg,
    host,
  );
}

/* ---------- checkpoint ---------- */

const QN = 13;
const Q_GROW = nextPrime(2 * QN);
const Q_MAX = 0.5;
const firstOver = Math.floor(Q_MAX * QN) + 1;
const QR = fromKeys({ scheme: 'linear', N: 7 }, [10, 3, 17]);
const QR2 = rehash(QR).table;

const quiz = [
  {
    type: 'input',
    id: 'load-rehash.trigger',
    prompt: `Linear probing, N = ${QN}, rehash as soon as \u03bb = n/N exceeds ${Q_MAX}. Starting empty, which insertion (1st, 2nd, \u2026) triggers the rehash? Answer with the number n.`,
    answers: [String(firstOver)],
    placeholder: 'n',
    explain: `${firstOver - 1}/${QN} = ${fmt((firstOver - 1) / QN)} \u2264 ${Q_MAX}, but ${firstOver}/${QN} = ${fmt(firstOver / QN)} > ${Q_MAX}. So insertion <b>${firstOver}</b> rehashes, here into N = ${Q_GROW}.`,
  },
  {
    type: 'input',
    id: 'load-rehash.where',
    prompt: `Keys 10, 3, 17 sit in a linear-probing table with N = 7 (all hash to 3). After rehashing into N = ${QR2.N}, inserting in old index order, at which index is 17?`,
    answers: [String(QR2.slots.findIndex((s) => s?.key === 17))],
    placeholder: 'index',
    explain: `In the new table 17 mod ${QR2.N} = ${17 % QR2.N}${QR2.slots[17 % QR2.N]?.key === 17 ? ', and that slot is free' : ''}: index <b>${QR2.slots.findIndex((s) => s?.key === 17)}</b>. Rehashing recomputes every index, so a cluster in the old table can fall apart.`,
  },
  {
    type: 'mcq',
    id: 'load-rehash.amortized',
    prompt: 'A rehash costs O(n). Why is put still O(1) expected, amortized, if the table doubles each time?',
    choices: [
      'Because rehashing happens in the background',
      'Because after a rehash to about 2N, about N more insertions come before the next one, and they pay for it',
      'Because only the new key is moved',
      'It is not: put is O(n) amortized',
    ],
    answer: 1,
    explain: 'Right after a rehash \u03bb is about half the bound, so the next rehash waits for \u0398(n) cheap insertions. Charging each of them O(1) extra pays for moving all n entries, the same argument as for a growing array list.',
  },
  {
    type: 'mcq',
    id: 'load-rehash.compare',
    prompt: 'Which keeps working (slower and slower) with \u03bb above 1?',
    choices: ['Separate chaining', 'Linear probing', 'Double hashing', 'None of them'],
    answer: 0,
    explain: 'Open addressing has one entry per slot, so n \u2264 N and \u03bb \u2264 1; probe sequences get very long as \u03bb approaches 1. A chained table just has longer lists, expected length \u03bb.',
  },
];

export default {
  id: 'load-rehash',
  title: 'Load factor and rehashing',
  group: 'Hash tables',
  blurb: 'Keep \u03bb = n/N bounded by doubling to a fresh prime and reinserting everything. Expected O(1) operations, O(n) worst case.',
  quiz,
  render(root) {
    root.append(
      p('Every hash table result depends on the <b>load factor</b> \u03bb = n/N. Under the usual assumption that the hash function behaves like a random function, the expected cost of an operation is:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Scheme</th><th>expected probes per search, roughly</th><th>keep \u03bb</th></tr></thead><tbody>
        <tr><td>separate chaining</td><td class="mono">1 + \u03bb</td><td>below about 0.9</td></tr>
        <tr><td>open addressing (ideal random probing)</td><td class="mono">1 / (1 \u2212 \u03bb)</td><td>below 0.5</td></tr>
      </tbody>` })),
      p(`At \u03bb = 0.5 open addressing needs about 2 probes; at \u03bb = 0.9 it needs about 10, and linear probing does worse because of clustering. Both stay O(1) <em>as long as \u03bb is kept below a constant</em>.`),
    );

    root.append(section('Rehashing'));
    root.append(
      p(`When an insertion pushes \u03bb past the bound, the table <b>rehashes</b>: allocate a new array of about twice the size (a prime, so mod still spreads well), then put every entry into it again. Entries cannot be copied index for index, because each index was computed mod the old N. Defunct markers are dropped on the way.`),
    );
    root.append(rehashFigure());
    root.append(
      p('A rehash costs O(n), but it happens only after about n/2 insertions since the last one. Spread over those insertions, it adds O(1) each, so put stays <b>O(1) expected amortized</b>.'),
    );

    root.append(section('Running times'));
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>unsorted list</th><th>hash table, expected</th><th>hash table, worst case</th></tr></thead><tbody>
        <tr><td class="mono">get</td><td class="mono">O(n)</td><td class="mono">O(1)</td><td class="mono">O(n)</td></tr>
        <tr><td class="mono">put</td><td class="mono">O(n)</td><td class="mono">O(1)</td><td class="mono">O(n)</td></tr>
        <tr><td class="mono">remove</td><td class="mono">O(n)</td><td class="mono">O(1)</td><td class="mono">O(n)</td></tr>
        <tr><td class="mono">size, isEmpty</td><td class="mono">O(1)</td><td class="mono">O(1)</td><td class="mono">O(1)</td></tr>
        <tr><td class="mono">entrySet, keySet, values</td><td class="mono">O(n)</td><td class="mono">O(N)</td><td class="mono">O(N)</td></tr>
      </tbody>` })),
      callout('warn', 'Worst case is real', 'The O(n) worst case happens when many keys collide: a weak hash code, or keys picked by an attacker who knows the hash function. Randomized compression (MAD with random a, b) makes that much harder. Iteration visits all N buckets, so a mostly empty table iterates slowly.'),
    );
    root.append(sandbox());

    root.append(checkpoint(quiz));
  },
};
