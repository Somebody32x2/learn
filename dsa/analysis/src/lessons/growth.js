import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { SEVEN, byId, tableRows, fmt, largestN, overtakes, growthFrames, value } from '../model/growth.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

function plotFigure() {
  const host = h('div');
  const fig = figure(
    { title: 'The seven functions, joining one at a time', wide: true, note: 'Dark: the function just added. Each curve stops where it leaves the top of the window (y = 64).' },
    host,
  );
  new Player(host, { frames: growthFrames(), view: { height: 380 } });
  return fig;
}

const NS = [2, 8, 16, 64, 256];

function valueTable() {
  const head = `<tr><th>n</th>${SEVEN.map((s) => `<th>${s.html}</th>`).join('')}</tr>`;
  const rows = tableRows(NS).map((r) => `<tr><td class="mono"><b>${r.n}</b></td>${SEVEN.map((s) => `<td class="mono">${fmt(r.values[s.id])}</td>`).join('')}</tr>`);
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead>${head}</thead><tbody>${rows.join('')}</tbody>` }));
}

const BUDGET = 1e6;
function budgetTable() {
  const rows = SEVEN.filter((s) => s.id !== 'const').map((s) => `<tr><td>${s.html}</td><td class="mono">${fmt(largestN(s.id, BUDGET))}</td></tr>`);
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Steps f(n)</th><th>Largest n with f(n) \u2264 one million</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

/* ---------- checkpoint ---------- */

const qOrder = ['quad', 'log', 'exp', 'nlog'];
const qSorted = qOrder.slice().sort((a, b) => SEVEN.findIndex((s) => s.id === a) - SEVEN.findIndex((s) => s.id === b));
const names = (ids) => ids.map((id) => byId(id).html).join(' &lt; ');
const qCross = overtakes('quad', 'nlog', 10);
const qLog = value('log', 4096);

const quiz = [
  {
    type: 'mcq',
    id: 'growth.order',
    prompt: `Order from slowest to fastest growing: ${qOrder.map((id) => byId(id).html).join(', ')}.`,
    choices: [names(qSorted), names(['log', 'quad', 'nlog', 'exp']), names(['nlog', 'log', 'quad', 'exp']), names(['log', 'nlog', 'exp', 'quad'])],
    answer: 0,
    explain: `Logarithm, then n log n (just above linear), then the polynomial n<sup>2</sup>, then the exponential: <b>${names(qSorted)}</b>.`,
  },
  {
    type: 'input',
    id: 'growth.log',
    prompt: 'What is log<sub>2</sub> 4096?',
    answers: [String(qLog)],
    placeholder: 'log',
    explain: `4096 = 2<sup>${qLog}</sup>, so log<sub>2</sub> 4096 = <b>${qLog}</b>: the number of times you can halve 4096 before reaching 1.`,
  },
  {
    type: 'mcq',
    id: 'growth.double',
    prompt: 'An algorithm runs in n<sup>3</sup> steps. The input doubles. What happens to the step count?',
    choices: ['It doubles', 'It grows by 3', 'It grows 8 times', 'It grows 9 times'],
    answer: 2,
    explain: '(2n)<sup>3</sup> = 8n<sup>3</sup>: the work is multiplied by 2<sup>3</sup> = <b>8</b>. Doubling n multiplies n<sup>d</sup> by 2<sup>d</sup>.',
  },
  {
    type: 'input',
    id: 'growth.cross',
    prompt: 'From which n on is n<sup>2</sup> larger than 10\u00b7n log<sub>2</sub> n for good? (Try values; the answer is an integer.)',
    answers: [String(qCross)],
    placeholder: 'n',
    explain: `At n = ${qCross - 1}, n<sup>2</sup> = ${(qCross - 1) ** 2} and 10\u00b7n log n \u2248 ${Math.round(10 * value('nlog', qCross - 1))}; at n = <b>${qCross}</b>, ${qCross ** 2} beats ${Math.round(10 * value('nlog', qCross))}, and the gap only widens. A big constant factor delays the crossing but never prevents it.`,
  },
];

export default {
  id: 'growth',
  title: 'The seven functions',
  group: 'Foundations',
  blurb: 'Constant, logarithm, linear, n log n, quadratic, cubic, exponential: plotted, tabulated, and raced against a budget.',
  quiz,
  render(root) {
    root.append(
      p('Counting steps exactly is tedious and depends on the machine. What matters far more is the <b>shape</b> of the count: how it grows as the input size n grows. Almost every running time in this course is built from seven functions.'),
    );
    root.append(section('Seven shapes'));
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Name</th><th>f(n)</th><th>Where it shows up</th></tr></thead><tbody>
        <tr><td>constant</td><td>1 (any fixed c)</td><td>one array access, one assignment</td></tr>
        <tr><td>logarithm</td><td>log n</td><td>halving the problem each step</td></tr>
        <tr><td>linear</td><td>n</td><td>one pass over the input</td></tr>
        <tr><td>n-log-n</td><td>n log n</td><td>good sorting</td></tr>
        <tr><td>quadratic</td><td>n<sup>2</sup></td><td>a loop nested in a loop</td></tr>
        <tr><td>cubic</td><td>n<sup>3</sup></td><td>three nested loops</td></tr>
        <tr><td>exponential</td><td>2<sup>n</sup></td><td>trying every subset</td></tr>
      </tbody>` })),
      p('In computer science, log n means log<sub>2</sub> n unless a base is given: the number of times n can be halved before it reaches 1. Rounding up, \u2308log n\u2309 is the number of bits needed to count to n.'),
      plotFigure(),
    );
    root.append(section('Numbers, not pictures'));
    root.append(
      p('A plot this small hides how far apart the shapes drift. The table puts numbers on it.'),
      valueTable(),
      p('Turn it around: if a computer can afford one million steps, how big an input can each algorithm handle?'),
      budgetTable(),
      callout('key', 'Shape beats speed', `A machine a thousand times faster lets a linear algorithm take inputs a thousand times larger, but a 2<sup>n</sup> algorithm only gains about ${Math.round(Math.log2(1000))} more items. Choosing a slower-growing function wins more than buying hardware.`),
    );
    root.append(checkpoint(quiz));
  },
};
