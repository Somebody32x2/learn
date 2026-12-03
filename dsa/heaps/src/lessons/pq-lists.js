import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { runPQ, workload, compareFrames, fmtEntry, fmtCall } from '../model/lists.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/* ---------- figure: the same calls on both lists ---------- */

const OPS = [
  ['insert', 8, 'A'], ['insert', 3, 'B'], ['insert', 10, 'C'], ['insert', 5, 'D'], ['min'], ['removeMin'],
  ['insert', 1, 'E'], ['insert', 12, 'F'], ['removeMin'], ['size'], ['removeMin'], ['isEmpty'],
];

function compareFigure() {
  const host = h('div');
  const fig = figure(
    {
      title: 'One sequence of calls, two lists',
      wide: true,
      note: 'Each box is an entry key,value, linked to its neighbors. Outlined: entries whose keys this call compared. Green: the entry just inserted, or the one min() returns. Red: the entry removeMin() takes out.',
    },
    host,
  );
  new Player(host, { frames: compareFrames(OPS), view: { height: 300 } });
  return fig;
}

/* ---------- the workload table ---------- */

const N = 100;
function shuffled(n, seed) {
  let s = seed;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const LOADS = [
  ['random order', shuffled(N, 7)],
  ['increasing keys', Array.from({ length: N }, (_, i) => i + 1)],
  ['decreasing keys', Array.from({ length: N }, (_, i) => N - i)],
];

function workloadTable() {
  const rows = LOADS.map(([label, keys]) => {
    const w = workload(keys);
    const cell = (x) => `<td class="mono">${x.insert} + ${x.remove} = <b>${x.insert + x.remove}</b></td>`;
    return `<tr><td>${label}</td>${cell(w.unsorted)}${cell(w.sorted)}</tr>`;
  });
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Keys arrive in</th><th>Unsorted list</th><th>Sorted list</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

/* ---------- checkpoint ---------- */

const Q_OPS = [['insert', 6, 'R'], ['insert', 2, 'L'], ['insert', 9, 'D'], ['removeMin'], ['insert', 4, 'N'], ['min']];
const qRun = runPQ('unsorted', Q_OPS);
const qAns = qRun.at(-1).ret;
const qRemoved = qRun[3].ret;
const qEntries = qRun.filter((r) => r.op === 'insert').map((r) => r.ret);
const qChoices = [qRemoved, qEntries[0], qAns, qEntries.find((e) => e.key === 9)];

const Q2_OPS = [...Q_OPS, ['removeMin'], ['insert', 7, 'T'], ['removeMin'], ['size']];
const q2Run = runPQ('sorted', Q2_OPS);

const Q_SORTED = [2, 5, 7, 11, 14, 20];
const Q_NEW = 6;
const qSorted = runPQ('sorted', [...Q_SORTED.map((k, i) => ['insert', k, String.fromCharCode(65 + i)]), ['insert', Q_NEW, 'X']]).at(-1);
const passed = Q_SORTED.filter((k) => k > Q_NEW);

const calls = (ops) => ops.map((o) => `<span class="mono">${fmtCall(o)}</span>`).join(', ');

const quiz = [
  {
    type: 'mcq',
    id: 'pq-lists.trace',
    prompt: `Starting from an empty priority queue: ${calls(Q_OPS)}. What does the last call return?`,
    choices: qChoices.map((e) => `<span class="mono">${fmtEntry(e)}</span>`),
    answer: 2,
    explain: `removeMin() took out ${fmtEntry(qRemoved)}, the smallest key at the time, so it is gone. That leaves keys ${qRun[4].list.map((e) => e.key).join(', ')} after the next insert, and min() returns the smallest, <b>${fmtEntry(qAns)}</b>, without removing it. Insertion order plays no part: ${fmtEntry(qEntries[0])} came first, but a priority queue is not first-in, first-out.`,
  },
  {
    type: 'input',
    id: 'pq-lists.size',
    prompt: `Same start, then three more calls: ${calls(Q2_OPS)}. What does size() return?`,
    answers: [String(q2Run.at(-1).ret)],
    placeholder: 'size',
    explain: `${Q2_OPS.filter((o) => o[0] === 'insert').length} inserts and ${Q2_OPS.filter((o) => o[0] === 'removeMin').length} removeMins leave <b>${q2Run.at(-1).ret}</b> entr${q2Run.at(-1).ret === 1 ? 'y' : 'ies'}: ${q2Run.at(-1).list.map(fmtEntry).join(', ')}. min() and size() never change the contents; only insert and removeMin do.`,
  },
  {
    type: 'input',
    id: 'pq-lists.walk',
    prompt: `A sorted-list priority queue holds keys ${Q_SORTED.join(', ')}. insert(${Q_NEW}, X) walks from the back of the list. How many key comparisons does it make?`,
    answers: [String(qSorted.cmp)],
    placeholder: 'comparisons',
    explain: `It compares ${Q_NEW} with ${passed.slice().reverse().join(', ')}: all larger, so it keeps walking (${passed.length} comparisons). The next key, ${Q_SORTED[Q_SORTED.length - passed.length - 1]}, is not larger, so ${Q_NEW} goes right after it: one more comparison, <b>${qSorted.cmp}</b> in all. ${passed.length} would forget the comparison that stops the walk; ${Q_SORTED.length} would be walking the whole list.`,
  },
  {
    type: 'mcq',
    id: 'pq-lists.choose',
    prompt: 'A logger records about a million events per hour as (severity, message) entries, and once an hour someone asks for the single most urgent one. Which list makes the total work smaller?',
    choices: ['The unsorted list', 'The sorted list', 'They do the same total work', 'Neither can answer min()'],
    answer: 0,
    explain: 'With an unsorted list each of the million inserts is O(1), and the one hourly min() scans everything once: about 2n steps an hour. A sorted list makes min() O(1), but each insert may walk the list, up to O(n) each and O(n\u00b2) for the hour. Pick the list that makes the <em>frequent</em> operation cheap.',
  },
  {
    type: 'mcq',
    id: 'pq-lists.total',
    prompt: 'n inserts into an empty priority queue, then n removeMins. In the worst case, what is the total running time with an unsorted list, and with a sorted list?',
    choices: ['O(n) and O(n)', 'O(n\u00b2) and O(n)', 'O(n\u00b2) and O(n\u00b2)', 'O(n log n) and O(n log n)'],
    answer: 2,
    explain: `Each list moves the cost, it does not remove it. Unsorted: the removeMins scan n, n \u2212 1, ..., 1 entries, about n\u00b2/2 in all. Sorted: the inserts can walk 0, 1, ..., n \u2212 1 entries (decreasing keys do), again about n\u00b2/2. The table above shows both with n = ${N}: ${N * (N - 1) / 2} comparisons on the expensive side. O(n log n) needs a structure that is only partly sorted: the heap.`,
  },
];

export default {
  id: 'pq-lists',
  title: 'Priority queues and lists',
  group: 'Priority queues',
  blurb: 'The priority queue ADT (insert, min, removeMin, size, isEmpty) and its two list implementations: an unsorted list makes insert O(1), a sorted list makes removeMin O(1).',
  quiz,
  render(root) {
    root.append(
      p('A queue serves whoever arrived first. Many real waiting lines do not work that way: an emergency room treats the most urgent patient, an operating system runs the most important ready process, a to-do list starts with the nearest deadline. A <b>priority queue</b> serves the most urgent item first, whenever it arrived.'),
      p('Each item is stored as an <b>entry</b> (k, v): a <b>key</b> k that sets its priority and a <b>value</b> v, the data itself. The entry with the <b>minimal key</b> has first priority. Keys can be numbers, strings, dates or anything else, as long as any two can be compared, and the comparisons never contradict each other (if a \u2264 b and b \u2264 c, then a \u2264 c). Then a smallest key always exists.'),
    );
    root.append(section('The priority queue ADT'));
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>What it does</th></tr></thead><tbody>
        <tr><td class="mono">insert(k, v)</td><td>adds an entry with key k and value v</td></tr>
        <tr><td class="mono">min()</td><td>returns an entry with a minimal key, <em>without</em> removing it (null if empty)</td></tr>
        <tr><td class="mono">removeMin()</td><td>removes an entry with a minimal key and returns it (null if empty)</td></tr>
        <tr><td class="mono">size()</td><td>the number of entries</td></tr>
        <tr><td class="mono">isEmpty()</td><td>whether size() is 0</td></tr>
      </tbody>` })),
      p('Several entries may share a key; then min() and removeMin() may return any one of them. A key does not change while its entry is in the queue (the last chapter lifts that rule). Nothing here says how the entries are stored: that is the job of an implementation, and the rest of this topic compares implementations by the running time of these five methods.'),
    );
    root.append(section('Two list implementations'));
    root.append(
      p('Store the entries in a doubly linked list, so that adding or unlinking a known node is O(1). There are two natural choices:'),
      h('ol', { class: 'steps reveal', html: `
        <li><b>Unsorted list</b>: insert adds the entry at the end, O(1). The minimum could be anywhere, so min and removeMin scan all n entries: O(n).</li>
        <li><b>Sorted list</b>, keys nondecreasing from front to back: the minimum is the first entry, so min and removeMin are O(1). insert must find the new entry\u2019s place: walk from the back past every larger key, O(n) in the worst case.</li>` }),
    );
    root.append(compareFigure());
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>Unsorted list</th><th>Sorted list</th></tr></thead><tbody>
        <tr><td><b>size()</b>, <b>isEmpty()</b></td><td class="mono">O(1)</td><td class="mono">O(1)</td></tr>
        <tr><td><b>insert(k, v)</b></td><td class="mono">O(1)</td><td class="mono">O(n)</td></tr>
        <tr><td><b>min()</b></td><td class="mono">O(n)</td><td class="mono">O(1)</td></tr>
        <tr><td><b>removeMin()</b></td><td class="mono">O(n)</td><td class="mono">O(1)</td></tr>
      </tbody>` })),
      p(`Both use O(n) space. Neither is better overall: each makes one side cheap by making the other side pay. The table below runs both lists on ${N} inserts followed by ${N} removeMins and counts key comparisons, written as insert comparisons + removeMin comparisons.`),
    );
    root.append(workloadTable());
    root.append(
      callout('key', 'The cost moves, it does not shrink', `The unsorted list pays at removeMin: the scans add up to n(n \u2212 1)/2 = ${N * (N - 1) / 2} comparisons, whatever the order. The sorted list pays at insert, and how much depends on the order: increasing keys stop at once, decreasing keys walk the whole list every time. A heap, next chapter, keeps the keys only <em>partly</em> sorted, so both insert and removeMin cost O(log n).`),
    );
    root.append(checkpoint(quiz));
  },
};
