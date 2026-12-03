import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { LARGEST, runLargest, largestOps, largestFrames, LOOPS } from '../model/ops.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

const INPUTS = [
  { value: 'mixed', label: '[5, 9, 2, 12]', A: [5, 9, 2, 12] },
  { value: 'best', label: 'Largest first', A: [12, 5, 9, 2] },
  { value: 'worst', label: 'Increasing', A: [2, 5, 9, 12] },
];

function largestFigure() {
  let cur = 'mixed';
  let player;
  const host = h('div');
  const frames = () => largestFrames(INPUTS.find((i) => i.value === cur).A);
  const fig = figure(
    {
      title: 'largest(A, n), one primitive operation at a time',
      wide: true,
      note: 'Green: the current best. Outlined: A[i], being compared. The highlighted code line just ran; the right column is runs \u00d7 cost for each line.',
      tools: [segmented(INPUTS.map(({ value, label }) => ({ value, label })), cur, (v) => ((cur = v), player.load(frames())), { label: 'Input' })],
    },
    host,
  );
  player = new Player(host, { frames: frames(), view: { height: 330 } });
  return fig;
}

function costTable() {
  const rows = LARGEST.slice(1).map((l, k) => `<tr><td class="mono">${l.text.trim()}</td><td class="mono">${l.cost}</td><td>${l.what}</td><td class="mono">${['1', '1', 'n', 'n \u2212 1', '0 to n \u2212 1', 'n \u2212 1', '1'][k]}</td></tr>`);
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Line</th><th>Cost</th><th>Operations</th><th>Runs</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

const NS = [8, 16, 64];
function loopTable() {
  const rows = LOOPS.map((L) => `<tr><td>${L.title}<div class="mono" style="font-size:.8em;white-space:pre">${L.code.join('\n')}</div></td>${NS.map((n) => `<td class="mono">${L.run(n)}</td>`).join('')}<td class="mono">${L.formulaHtml}</td><td class="mono">${L.big}</td></tr>`);
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Loop</th>${NS.map((n) => `<th>n = ${n}</th>`).join('')}<th>Count</th><th>Big-Oh</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

/* ---------- checkpoint ---------- */

const qA = [3, 1, 7, 4, 9, 8];
const qRun = runLargest(qA);
const by = (id) => LOOPS.find((L) => L.id === id);
const qTri = by('triangle');
const qDbl = by('doubling');

const quiz = [
  {
    type: 'input',
    id: 'loops.largest',
    prompt: `Using the costs in the table, how many primitive operations does largest run on A = [${qA.join(', ')}]?`,
    answers: [String(qRun.ops)],
    placeholder: 'operations',
    explain: `best changes ${qRun.updates} times (at ${qA.filter((v, k) => k > 0 && v > Math.max(...qA.slice(0, k))).join(' and ')}), so the total is 5n + 2\u00b7updates = 5\u00b7${qA.length} + 2\u00b7${qRun.updates} = <b>${largestOps(qA.length, qRun.updates)}</b>.`,
  },
  {
    type: 'mcq',
    id: 'loops.worst',
    prompt: 'Which input makes largest do the most operations?',
    choices: ['Increasing order', 'Decreasing order', 'All entries equal', 'Largest entry first'],
    answer: 0,
    explain: 'In increasing order every comparison finds a new best, so best \u2190 A[i] runs n \u2212 1 times: 7n \u2212 2 operations. In the other three it never runs: 5n.',
  },
  {
    type: 'input',
    id: 'loops.triangle',
    prompt: `How many times does <b>work</b> run in this loop for n = 10?<div class="mono" style="white-space:pre">${qTri.code.join('\n')}</div>`,
    answers: [String(qTri.run(10))],
    placeholder: 'count',
    explain: `For i = 0 the inner loop runs 9 times, then 8, ..., then 0: 9 + 8 + ... + 0 = 10\u00b79/2 = <b>${qTri.run(10)}</b>. That is n(n \u2212 1)/2, still O(n\u00b2).`,
  },
  {
    type: 'input',
    id: 'loops.doubling',
    prompt: `How many times does <b>work</b> run for n = 100?<div class="mono" style="white-space:pre">${qDbl.code.join('\n')}</div>`,
    answers: [String(qDbl.run(100))],
    placeholder: 'count',
    explain: `i takes the values 1, 2, 4, 8, 16, 32, 64; then 128 is not &lt; 100. That is <b>${qDbl.run(100)}</b> = \u2308log<sub>2</sub> 100\u2309 rounds.`,
  },
];

export default {
  id: 'loops',
  title: 'Counting operations',
  group: 'Asymptotic analysis',
  blurb: 'Count primitive operations line by line, find the best and worst cases, and read the big-Oh of common loop shapes.',
  quiz,
  render(root) {
    root.append(
      p('Timing a program measures the program, the machine and the input all at once. To analyze the <b>algorithm</b>, count instead the <b>primitive operations</b> it performs: small steps that take constant time on any reasonable machine. Here each of these counts as one: assigning a value, one arithmetic operation, comparing two numbers, reaching into an array by index, and returning.'),
      p('The count is a function of the input size n. Its exact value does not matter much, since every operation really costs a slightly different amount; what matters is that it is proportional to the true running time, so its big-Oh class is the running time\u2019s.'),
    );
    root.append(section('Line by line'));
    root.append(
      p('Take finding the largest of n numbers. Charge each line its cost, then multiply by how often it runs:'),
      costTable(),
      p('The loop test runs n times, not n \u2212 1: the last test, the one that fails, still counts. Adding up, the total is <b>5n + 2u</b>, where u is how many times best is updated. Step through and watch the tally.'),
      largestFigure(),
      callout('key', 'Best case, worst case', 'u depends on the order of the input: 0 when the largest is first (5n), n \u2212 1 when the input increases (7n \u2212 2). Both are \u0398(n). Analyses usually report the <b>worst case</b>: it is a guarantee, and it is easier to pin down than an average, which needs a model of typical inputs.'),
    );
    root.append(section('Loop shapes'));
    root.append(
      p('Most algorithms are loops around constant work, and the count of the innermost work decides the big-Oh. Loops in sequence add; nested loops multiply; a counter that doubles runs only logarithmically many times. The counts below come from running each loop.'),
      loopTable(),
    );
    root.append(checkpoint(quiz));
  },
};
