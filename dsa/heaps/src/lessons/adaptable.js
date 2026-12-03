import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { EXAMPLE, heapFrame } from '../model/heap.js';
import { fromPairs, apq, apqFrame, isValid, fmt } from '../model/adaptable.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/** The running example heap, with a process name as each entry's value. */
const NAMES = 'KDRAMTPBWSHNC'.split('');
const fresh = () => fromPairs(EXAMPLE.map((k, i) => [k, NAMES[i]]));
const at = (heap, key) => heap.find((e) => e.key === key);

/* ---------- figure: one token through four operations ---------- */

const DEMOS = [
  { value: 'min', label: 'removeMin()', run: (hp) => apq(hp, ['removeMin'], { token: at(hp, 10) }) },
  { value: 'up', label: 'replaceKey(t, 4)', run: (hp) => apq(hp, ['replaceKey', at(hp, 14), 4]) },
  { value: 'down', label: 'replaceKey(t, 20)', run: (hp) => apq(hp, ['replaceKey', at(hp, 5), 20]) },
  { value: 'remove', label: 'remove(t)', run: (hp) => apq(hp, ['remove', at(hp, 7)]) },
];

/** The removeMin demo, run once for the callout's numbers. */
const MIN_DEMO = (() => {
  const hp = fresh();
  const token = at(hp, 10);
  const from = token.index;
  apq(hp, ['removeMin'], { token });
  return { token, from };
})();

function demoFigure() {
  let which = DEMOS[0];
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'A token follows its entry',
      wide: true,
      tools: [segmented(DEMOS.map(({ value, label }) => ({ value, label })), which.value, (v) => ((which = DEMOS.find((d) => d.value === v)), player.load(which.run(fresh()).frames)), { label: 'Operation' })],
      note: 'Each box is an entry key,value; the arrow is the caller\u2019s token, labeled with the index field stored in the entry. Dark: the entry that is moving; outlined: the one it is compared with; red: the entry being removed; green: done.',
    },
    host,
  );
  player = new Player(host, { frames: which.run(fresh()).frames, view: { height: 440 } });
  return fig;
}

/* ---------- sandbox ---------- */

const CAP = 15;

function sandbox() {
  let heap = fresh();
  let token = at(heap, 12);
  const host = h('div');
  const msg = h('div', { class: 'lab-msg', 'aria-live': 'polite' });
  const keyIn = h('input', { class: 'key-input', type: 'text', inputmode: 'numeric', placeholder: 'key', 'aria-label': 'Key', style: 'width: 70px' });
  const valIn = h('input', { class: 'key-input', type: 'text', placeholder: 'value', 'aria-label': 'Value', style: 'width: 70px', maxlength: '2' });
  const still = (caption) => player.load([apqFrame(heap, { slots: CAP, token, caption })]);
  const pick = (id) => {
    const e = heap.find((x) => `t${x.id}` === id || `a${x.id}` === id);
    if (!e) return;
    token = e;
    msg.textContent = '';
    still(`The token now points at ${fmt(e)}: its index field says ${e.index}.`);
  };
  const player = new Player(host, { frames: [apqFrame(heap, { slots: CAP, token, caption: 'Click any entry to hold a token to it, then call an operation. insert hands you a token to the new entry.' })], view: { height: 460, onPick: pick } });

  const readKey = () => {
    const k = Number(keyIn.value.trim());
    if (keyIn.value.trim() === '' || !Number.isInteger(k) || Math.abs(k) > 99) throw new Error('Type a whole number key between \u221299 and 99.');
    return k;
  };
  const readValue = () => {
    const v = valIn.value.trim();
    if (!/^[A-Za-z0-9]{1,2}$/.test(v)) throw new Error('Type a value of one or two letters or digits.');
    return v;
  };
  const run = (build) => () => {
    msg.textContent = '';
    try {
      const op = build();
      if (op[0] === 'insert' && heap.length >= CAP) throw new Error(`This demo holds ${CAP} entries. Remove one first.`);
      if (['remove', 'replaceKey', 'replaceValue'].includes(op[0]) && !isValid(heap, token)) throw new Error('Error: the token\u2019s entry was removed, so the token is invalid. Click an entry to hold a new token.');
      if (op[0] === 'removeMin' && !heap.length) throw new Error('The priority queue is empty.');
      const res = apq(heap, op, { slots: CAP, token: op[0] === 'insert' ? undefined : token });
      if (op[0] === 'insert') token = res.ret;
      player.load(res.frames);
    } catch (err) {
      msg.textContent = err.message;
    }
  };
  const btn = (text, fn, ghost = true) => h('button', { class: `btn small${ghost ? ' ghost' : ''}`, text, onclick: fn });

  return figure(
    { title: 'Try it: hold a token', wide: true, note: 'Remove the entry your token points at, then try to use the token again. Or hold a token to a leaf and call removeMin a few times: the entry moves, the token keeps up.' },
    h('div', { class: 'lab-form' },
      keyIn,
      valIn,
      btn('insert(k, v)', run(() => ['insert', readKey(), readValue()]), false),
      btn('replaceKey(t, k)', run(() => ['replaceKey', token, readKey()])),
      btn('replaceValue(t, v)', run(() => ['replaceValue', token, readValue()])),
      btn('remove(t)', run(() => ['remove', token])),
      btn('removeMin()', run(() => ['removeMin'])),
      btn('Reset', () => {
        heap = fresh();
        token = at(heap, 12);
        msg.textContent = '';
        still('Back to the 13-entry heap.');
      }),
    ),
    msg,
    host,
  );
}

/* ---------- checkpoint ---------- */

const Q_PAIRS = [[2, 'A'], [6, 'B'], [4, 'C'], [9, 'D'], [7, 'E'], [5, 'F'], [8, 'G'], [15, 'H'], [11, 'I'], [13, 'J']];
const Q_TOKEN = 1;
const Q_KEY = 14;
const qKey = (() => {
  const hp = fromPairs(Q_PAIRS);
  const t = hp[Q_TOKEN];
  const res = apq(hp, ['replaceKey', t, Q_KEY]);
  return { t, res };
})();

const R_PAIRS = [[2, 'A'], [10, 'B'], [4, 'C'], [12, 'D'], [11, 'E'], [5, 'F'], [8, 'G'], [14, 'H'], [13, 'I'], [15, 'J'], [16, 'K'], [6, 'L']];
const R_AT = 3;
const qRem = (() => {
  const hp = fromPairs(R_PAIRS);
  const before = hp.map((e) => ({ id: e.id, key: e.key, index: e.index, e }));
  const t = hp[R_AT];
  const res = apq(hp, ['remove', t]);
  const changed = before.filter((x) => x.e !== t && x.e.index !== x.index);
  return { t, res, changed, start: fromPairs(R_PAIRS), after: hp };
})();

const quiz = [
  {
    type: 'mcq',
    id: 'adaptable.why',
    prompt: 'Why does each entry of an adaptable heap store its own array index?',
    choices: [
      'So that min() can run in O(1)',
      'So that the heap can grow by doubling without copying entries',
      'So remove(e) and replaceKey(e, k) can reach e\u2019s slot in O(1); heap order gives no way to search for an entry faster than O(n)',
      'So that equal keys come out in insertion order',
    ],
    answer: 2,
    explain: 'Heap order only says that keys grow downward; it says nothing about where a given entry is, so finding e would mean scanning up to n slots. With the index stored in the entry, the token leads straight to A[e.index], and only the O(log n) bubbling is left. min() is O(1) in any heap: the minimum is at index 0.',
  },
  {
    type: 'input',
    id: 'adaptable.index',
    prompt: () => `An adaptable heap holds ${Q_PAIRS.map(([k, v], i) => `(${k},${v},${i})`).join(' ')}, each written (key, value, index). The token t points at (${Q_PAIRS[Q_TOKEN][0]},${Q_PAIRS[Q_TOKEN][1]},${Q_TOKEN}). After replaceKey(t, ${Q_KEY}), what is t\u2019s index field?`,
    accept: (s) => s.trim() === String(qKey.t.index),
    placeholder: 'index',
    explain: () => `${Q_KEY} is larger than ${Q_PAIRS[Q_TOKEN][0]}, so only the part below can break: down-heap bubbling swaps the entry with its smaller child, ${qKey.res.moved.join(', then ')}, and each swap rewrites both index fields. It stops at index <b>${qKey.t.index}</b>, so t now reads ${fmt(qKey.t).slice(0, -1)},${qKey.t.index}). The token is the same object; only its key and index changed.`,
  },
  {
    type: 'pick',
    id: 'adaptable.remove',
    prompt: `The token t points at the entry with key <b>${R_PAIRS[R_AT][0]}</b>. Call remove(t). Click every <b>other</b> entry whose index field changes.`,
    build: () => ({
      frame: heapFrame(qRem.start, { array: false, tags: { [qRem.start[R_AT].id]: ['token'] } }),
      answer: qRem.changed.map((x) => `t${x.id}`),
      after: heapFrame(qRem.after, { array: false }),
    }),
    view: { height: 300 },
    explain: () => {
      const last = R_PAIRS.at(-1)[0];
      return `The last entry, ${last}, fills the hole at index ${R_AT}. Its new parent is ${R_PAIRS[1][0]}, and ${last} &lt; ${R_PAIRS[1][0]}: this time the hole needs <b>up</b>-heap bubbling, which swaps ${last} with ${qRem.res.moved.join(', ')}. The entries that moved, and so had their index rewritten: <b>${qRem.changed.map((x) => x.key).join(' and ')}</b>. Unlike removeMin, the entry that fills the hole can go up or down.`;
    },
  },
  {
    type: 'mcq',
    id: 'adaptable.direction',
    prompt: 'replaceKey(e, k) gives e a <b>larger</b> key. How is heap order restored?',
    choices: [
      'Up-heap bubbling from e\u2019s slot',
      'Down-heap bubbling from e\u2019s slot: only the keys below it can now be smaller than it',
      'Up-heap first, then down-heap, always both',
      'Rebuild the whole heap bottom-up, O(n)',
    ],
    answer: 1,
    explain: 'Its parent was \u2264 the old key, so it is \u2264 the larger new key too: nothing above can break. Only its children can now be smaller than it, so down-heap bubbling fixes it in O(log n). A smaller key is the mirror case: only the parent can break, so up-heap bubbling. One check of the parent decides which one to run.',
  },
  {
    type: 'mcq',
    id: 'adaptable.time',
    prompt: 'On a heap of location-aware entries, which method runs in O(1) time?',
    choices: ['replaceKey(e, k)', 'remove(e)', 'insert(k, v)', 'replaceValue(e, v)'],
    answer: 3,
    explain: 'The value plays no part in heap order, so replaceValue changes one field at A[e.index] and nothing moves: O(1). replaceKey and remove reach e in O(1) too, but may bubble over up to log n levels; insert bubbles up the same way.',
  },
];

export default {
  id: 'adaptable',
  title: 'Adaptable priority queues',
  group: 'Priority queues',
  blurb: 'Entries that know their own index: insert returns a token, and remove(e), replaceKey(e, k) and replaceValue(e, v) use it to reach the entry in O(1), then bubble in O(log n).',
  quiz,
  render(root) {
    root.append(
      p('So far an entry, once inserted, could only leave through removeMin, and its key never changed. Real queues are not that tidy. Picture an operating system that keeps ready processes in a priority queue keyed by priority: a user kills a process that is not at the front, an administrator raises a process\u2019s priority, and a process gets renamed. Each needs one more method, aimed at a <em>particular</em> entry:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>What it does</th></tr></thead><tbody>
        <tr><td class="mono">remove(e)</td><td>removes the entry e and returns it</td></tr>
        <tr><td class="mono">replaceKey(e, k)</td><td>gives e the key k</td></tr>
        <tr><td class="mono">replaceValue(e, v)</td><td>gives e the value v</td></tr>
      </tbody>` })),
      p('A priority queue with these three methods besides the usual five is an <b>adaptable priority queue</b>. Each one is an error if e is not in the queue, for example because it was removed earlier. Shortest-path algorithms rely on replaceKey: <a href="../dijkstra/">Dijkstra\u2019s algorithm</a> lowers a vertex\u2019s distance key every time it finds a shorter path to it.'),
    );

    root.append(section('Locators: entries that know where they are'));
    root.append(
      p('The hard part is <em>finding</em> e. A heap keeps keys in order along each path down, not across it, so the only way to look up an arbitrary entry is to scan the array: O(n), which would make all three methods O(n).'),
      p('The fix has two halves. First, insert(k, v) <b>returns the entry object</b> it created, and the caller keeps that reference as a <b>token</b> (also called a locator) to name the entry later. Second, every entry is <b>location-aware</b>: besides its key and value it stores a third field, its current index in the heap array. Whenever up-heap or down-heap bubbling swaps two entries, it rewrites both index fields. Then A[e.index] is e, always, and the token leads to the entry in O(1).'),
    );
    root.append(demoFigure());
    root.append(
      callout('key', 'Same object, new index', `The token is a reference to the entry object, so it never needs updating. The entry moves between slots, and its index field moves with it. In removeMin() above, the call never names the token\u2019s entry ${fmt(MIN_DEMO.token)}, yet down-heap bubbling lifts it and its index field follows it from ${MIN_DEMO.from} to ${MIN_DEMO.token.index}.`),
    );

    root.append(section('The three methods'));
    root.append(
      h('ol', { class: 'steps reveal', html: `
        <li><b>replaceValue(e, v)</b>: set the value of A[e.index]. Values never affect heap order, so nothing moves: O(1).</li>
        <li><b>replaceKey(e, k)</b>: set the key of A[e.index]. A smaller key can only break heap order with the parent, so <b>up-heap</b> bubble; a larger key only with the children, so <b>down-heap</b> bubble. One comparison with the parent picks the direction: O(log n).</li>
        <li><b>remove(e)</b>: like removeMin, but at index j = e.index instead of 0. Move the last entry into slot j (updating its index field), delete the last position, and bubble the moved entry <b>up or down</b>, whichever its new neighbors require. If e was the last entry, just delete it. O(log n).</li>` }),
    );
    root.append(
      callout('warn', 'remove(e) can go up', 'In removeMin, the entry that fills the hole sits at the root, so it can only sink. In remove(e) the hole can be anywhere, and the last entry comes from another branch of the tree: it may be smaller than its new parent and have to climb. Check the parent first, then the children.'),
      p('replaceKey could also be written as remove(e) followed by insert(k, v), with the same O(log n) bound. But that creates a new entry: the caller\u2019s token would point at the removed one, which is now invalid.'),
    );

    root.append(section('Running time'));
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>Time</th><th>Why</th></tr></thead><tbody>
        <tr><td><b>size()</b>, <b>isEmpty()</b>, <b>min()</b></td><td class="mono">O(1)</td><td>as in any heap</td></tr>
        <tr><td><b>insert(k, v)</b>, <b>removeMin()</b></td><td class="mono">O(log n)</td><td>bubbling, plus O(1) per swap to update two index fields</td></tr>
        <tr><td><b>replaceValue(e, v)</b></td><td class="mono">O(1)</td><td>reach A[e.index], change one field</td></tr>
        <tr><td><b>replaceKey(e, k)</b>, <b>remove(e)</b></td><td class="mono">O(log n)</td><td>reach A[e.index] in O(1), then one bubbling pass</td></tr>
      </tbody>` })),
      p('The extra index field costs O(1) space per entry, so the heap still uses O(n) space, and none of the old methods gets slower.'),
    );
    root.append(sandbox());
    root.append(checkpoint(quiz));
  },
};
