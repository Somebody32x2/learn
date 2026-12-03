import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { trace, TRACES, traceFrames, power, search, binarySum, fib, arrangements, sumFirst, fibCalls, SORTED, NUMS } from '../model/recursion.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const code = (lines) => h('pre', { class: 'code reveal', text: lines.join('\n') });

function traceFigure(title, ids, note) {
  let cur = ids[0];
  let player;
  const host = h('div');
  const frames = () => {
    const t = TRACES[cur];
    return traceFrames(trace(t.run), { stack: t.stack });
  };
  const tools = ids.length > 1 ? [segmented(ids.map((id) => ({ value: id, label: TRACES[id].label })), cur, (v) => ((cur = v), player.load(frames())), { label: 'Which run' })] : [];
  const fig = figure({ title, wide: true, tools, note }, host);
  player = new Player(host, { frames: frames(), view: { height: 380 } });
  return fig;
}

const NOTE = 'Dark: the call running now. Outlined: calls waiting for an answer (on the stack). Green: a call that just returned; its value is written on the arrow to its caller.';

/* ---------- checkpoint ---------- */

const qPow = trace((T) => power(T, 3, 10));
const qSearch = trace((T) => search(T, SORTED, 11, 0, SORTED.length - 1));
const qMiss = trace((T) => search(T, SORTED, 20, 0, SORTED.length - 1));
const qBsum = trace((T) => binarySum(T, NUMS, 0, NUMS.length));
const qFib = trace((T) => fib(T, 6));
const qPerm = trace((T) => arrangements(T, '', 'abcd'));
const qSum = trace((T) => sumFirst(T, NUMS, 6));

const quiz = [
  {
    type: 'input',
    id: 'recursion.power',
    prompt: 'How many calls in all does pow(3, 10) make, counting the first one?',
    answers: [String(qPow.calls)],
    placeholder: 'calls',
    explain: `The exponent goes ${qPow.nodes.map((n) => n.label.match(/, (\d+)\)/)[1]).join(' \u2192 ')}: <b>${qPow.calls}</b> calls. Halving the exponent each time gives about log<sub>2</sub> n + 2 calls, not n + 1.`,
  },
  {
    type: 'input',
    id: 'recursion.search',
    prompt: `Binary search for 20 in [${SORTED.join(', ')}]. How many calls happen before it reports \u22121?`,
    answers: [String(qMiss.calls)],
    placeholder: 'calls',
    explain: `The calls are ${qMiss.nodes.map((n) => n.label).join(', ')}. The last one has lo &gt; hi, an empty range: <b>${qMiss.calls}</b> calls. (Finding 11 takes ${qSearch.calls}.)`,
  },
  {
    type: 'mcq',
    id: 'recursion.kind',
    prompt: 'Binary search can make a recursive call in two places in its code. What kind of recursion is it?',
    choices: ['Linear: each call starts at most one other', 'Binary: each call starts two others', 'Multiple: one call per remaining item', 'Not recursion at all'],
    answer: 0,
    explain: 'The kind is set by how many calls one activation <em>actually makes</em>, not by how many call sites the code has. Binary search takes one branch or the other, so the trace is a single chain: linear recursion.',
  },
  {
    type: 'input',
    id: 'recursion.bsum',
    prompt: `Binary sum of ${NUMS.length} entries splits each range in half until it holds one entry. How many calls in all?`,
    answers: [String(qBsum.calls)],
    placeholder: 'calls',
    explain: `${NUMS.length} leaves (one per entry) and ${NUMS.length - 1} internal calls that each add two halves: 2n \u2212 1 = <b>${qBsum.calls}</b>. The depth is only ${qBsum.depth}, about log<sub>2</sub> n, so the stack stays short.`,
  },
  {
    type: 'input',
    id: 'recursion.fib',
    prompt: 'How many calls does the two-call fib(6) make, counting the first?',
    answers: [String(qFib.calls)],
    placeholder: 'calls',
    explain: `fib(6) = ${qFib.value}, but it costs <b>${qFib.calls}</b> = 2\u00b7F(7) \u2212 1 calls (${fibCalls(6)}): fib(4) alone is computed ${qFib.nodes.filter((n) => n.label === 'fib(4)').length} times. The call count grows exponentially.`,
  },
  {
    type: 'input',
    id: 'recursion.perms',
    prompt: 'The arrangements procedure, started on the letters abcd, makes one call per unused letter. How many complete arrangements does it print?',
    answers: [String(qPerm.value)],
    placeholder: 'arrangements',
    explain: `4 choices for the first letter, 3 for the second, 2, then 1: 4! = <b>${qPerm.value}</b>, using ${qPerm.calls} calls in all.`,
  },
  {
    type: 'input',
    id: 'recursion.sum',
    prompt: `With A = [${NUMS.join(', ')}], what does sum(6), the sum of the first 6 entries, return?`,
    answers: [String(qSum.value)],
    placeholder: 'sum',
    explain: `sum(6) = sum(5) + A[5] = \u2026 down to sum(0) = 0, then the additions happen on the way back: ${NUMS.slice(0, 6).join(' + ')} = <b>${qSum.value}</b>.`,
  },
];

export default {
  id: 'recursion',
  title: 'Recursion',
  group: 'Recursion',
  blurb: 'Calls that call themselves: traced call by call, sorted into linear, binary and multiple recursion, with a recipe for writing your own.',
  quiz,
  render(root) {
    root.append(
      p('A method is <b>recursive</b> when it calls itself on a smaller version of its own problem. Each call is a separate <b>activation</b> with its own parameters and local variables. The caller stops and waits; when the inner call returns, the caller picks up exactly where it left off. The waiting activations form a <b>call stack</b>.'),
      p('Every recursion needs a <b>base case</b>, an input small enough to answer directly, and every other call must move toward it. Factorial is the smallest example: 0! = 1, and n! = n \u00b7 (n \u2212 1)! for n \u2265 1.'),
      code(['Algorithm fact(n):', '  if n = 0 then return 1', '  return n \u00b7 fact(n \u2212 1)']),
      traceFigure('Tracing a recursion', ['fact', 'sum'], NOTE),
    );
    root.append(section('Linear recursion'));
    root.append(
      p('When each activation makes <b>at most one</b> recursive call, the trace is a single chain, and the recursion is <b>linear</b>. Summing the first n entries of an array is linear: sum(n) = sum(n \u2212 1) + A[n \u2212 1], with sum(0) = 0. It makes n + 1 calls and uses O(n) time and O(n) stack.'),
      p('Linear does not have to mean n calls. Computing x<sup>n</sup> by first computing x<sup>\u230an/2\u230b</sup> <em>once</em>, squaring it, and multiplying by one more x when n is odd, halves the exponent every call: O(log n) calls. Binary search is linear recursion too: compare with the middle entry, then search only the half that can hold the target.'),
      code(['Algorithm find(A, t, lo, hi):', '  if lo > hi then return \u22121', '  mid \u2190 \u230a(lo + hi)/2\u230b', '  if A[mid] = t then return mid', '  if A[mid] < t then return find(A, t, mid + 1, hi)', '  return find(A, t, lo, mid \u2212 1)']),
      traceFigure('Linear recursion: one chain of calls', ['power', 'search'], NOTE),
    );
    root.append(section('Binary and multiple recursion'));
    root.append(
      p('When an activation can make <b>two</b> recursive calls, the trace becomes a tree and the recursion is <b>binary</b>. Summing an array by adding the sums of its two halves makes 2n \u2212 1 calls, but its depth is only about log n.'),
      p('Binary recursion can be wasteful. Computing a Fibonacci number from the two before it, with two calls, recomputes the same values again and again: the number of calls grows exponentially. A linear version that returns the pair of consecutive values fixes it.'),
      p('With <b>multiple</b> recursion an activation may make many calls, often one per choice. Listing every arrangement of some letters fixes each unused letter in turn as the next one, and recurses on the rest.'),
      traceFigure('Calls that branch', ['bsum', 'fib', 'perms'], 'Dark: the running call. Outlined: calls waiting on the stack. Green: just returned, with its value on the arrow.'),
      callout('warn', 'Count the calls, not the lines', 'How many recursive calls appear in the code does not decide the kind of recursion; how many one activation actually makes does. And the number of calls, times the work per call, is the running time.'),
    );
    root.append(section('Designing a recursive algorithm'));
    root.append(
      h('ol', { class: 'steps reveal', html: `
        <li><b>Find the base cases.</b> Which inputs are so small the answer is immediate? Every chain of calls must end in one.</li>
        <li><b>Shrink the problem.</b> Express the answer through the same problem on a smaller input: one item shorter, half as big, or one choice made.</li>
        <li><b>Trust the smaller call.</b> Assume it returns the right answer (that is induction), and combine its result into yours.</li>
        <li><b>Add parameters if needed.</b> A clean public signature, find(A, t), often wraps a helper with extra ones, find(A, t, lo, hi), that say which part to work on.</li>` }),
      p('Recursion that halves its input and does extra work at each level leads to recurrences like T(n) = 2T(n/2) + n. <a href="../master/">The master theorem</a> solves many of them at a glance.'),
    );
    root.append(checkpoint(quiz));
  },
};
