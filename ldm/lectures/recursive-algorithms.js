/**
 * Supplementary · beyond the CSE 2400 schedule. Unit 11 · Recursive algorithms (ldm/PLAN.md).
 *
 * Beat design:
 *   digit-sum        digitSum(4072): the calls go down to one digit, the values come back up (13)
 *   design           base case, smaller call, combine: times(a, b) with only +, count(c, w) on strings, numSubsets(A)
 *   try-trace        f(n) = f(n // 2) + n % 2 on 45 (wrong readings: number of calls, decimal digit sum, base value)
 *   prove-times      times(a, b) = a·b by induction on b, the hypothesis being "the recursive call is correct" (s.proof)
 *   trap             half(n) in steps of 2 with base case 0: odd inputs never stop, and induction only covers evens
 *   divide-conquer   largest of eight numbers by halves: split down, combine up, C(n) = 2C(n/2) + 1 comparisons
 *   wo-design        design a recursive algorithm (power, sum of squares, palindrome, set size, D&C count) (generate)
 *   queues-merge     queue operations, then merging two sorted queues one move at a time (n moves)
 *   mergesort        the pseudocode, the split tree and the merge tree on eight numbers, M(n) = 2M(n/2) + n
 *   blanks-merge     queue operations, a merge sort call, M(16), the merge sort recurrence (typed + chips)
 *   binary-search    recursive binary search for 46 in eleven items: ranges, subrange sizes, T(m) = T(⌈m/2⌉) + d
 *   wo-binsearch     count the calls binary search makes on a sorted list (generate)
 *   explain-recursion induction for recursive algorithms, shrinking calls, the two recurrences
 *   recap            recursion, correctness, divide and conquer, binary search
 */
import { C } from '../../lectern/src/core/stage.js';
import { expect, range, recapItem } from './_sequences-lib.js';

// ---------------------------------------------------------------- data (pure)

// digit-sum
const digitSum = (n) => (n < 10 ? n : digitSum(Math.floor(n / 10)) + (n % 10));
range(0, 500).forEach((n) => expect(digitSum(n) === [...String(n)].reduce((a, d) => a + Number(d), 0), `digitSum(${n})`));
const DS_N = 4072;
const DS_CALLS = [];
for (let n = DS_N; ; n = Math.floor(n / 10)) {
  DS_CALLS.push(n);
  if (n < 10) break;
}
const DS_VALS = DS_CALLS.map(digitSum);
expect(DS_CALLS.join() === '4072,407,40,4' && DS_VALS.join() === '13,11,4,4', 'digitSum(4072) calls');

// design: times with only +, count a character, number of subsets
const times = (a, b) => (b === 0 ? 0 : times(a, b - 1) + a);
range(-5, 5).forEach((a) => range(0, 8).forEach((b) => expect(times(a, b) === a * b, `times(${a}, ${b})`)));
const T_A = 6;
const T_B = 3;
expect(times(T_A, T_B) === 18, 'times(6, 3)');
const count = (c, w) => (w === '' ? 0 : count(c, w.slice(1)) + (w[0] === c ? 1 : 0));
const CNT_C = '.';
const CNT_W = 'www.fit.edu';
const CNT_V = count(CNT_C, CNT_W);
expect(CNT_V === 2, 'count dots');
const numSubsets = (A) => (A.length === 0 ? 1 : 2 * numSubsets(A.slice(1)));
const NS_A = ['a', 'b', 'c'];
const NS_V = numSubsets(NS_A);
expect(NS_V === 8, 'numSubsets');

// try-trace: f(n) = f(n // 2) + n % 2 (the number of 1 bits)
const f = (n) => (n < 2 ? n : f(Math.floor(n / 2)) + (n % 2));
const F_N = 45;
const F_CALLS = [];
for (let n = F_N; ; n = Math.floor(n / 2)) {
  F_CALLS.push(n);
  if (n < 2) break;
}
const F_VAL = f(F_N);
expect(F_VAL === F_N.toString(2).split('').filter((b) => b === '1').length && F_VAL === 4, 'f(45)');
const F_OPTS = [
  { v: F_VAL, why: `Right: the calls are on ${F_CALLS.join(', ')}. On the way back each adds its own $n \\% 2$: $1 + ${F_CALLS.slice(0, -1).reverse().map((n) => n % 2).join(' + ')} = ${F_VAL}$. It counts the 1 bits of $45 = 101101_2$.` },
  { v: F_CALLS.length, why: 'That is the number of calls (and of binary digits). Each call adds $n \\% 2$, which is $0$ when $n$ is even.' },
  { v: digitSum(F_N), why: 'That is the decimal digit sum $4 + 5$. This algorithm divides by $2$, not by $10$.' },
  { v: f(1), why: 'That is only the value of the base case. Each call adds its own $n \\% 2$ on the way back up.' },
];
expect(new Set(F_OPTS.map((o) => o.v)).size === 4, 'try-trace choices distinct');
const F_CHOICES = [...F_OPTS].sort((x, y) => x.v - y.v).map((o, i) => ({ id: `f${i}`, label: `$${o.v}$`, v: o.v, why: o.why }));
const F_ANSWER = F_CHOICES.find((c) => c.v === F_VAL).id;

// trap: half(n) by steps of 2
const halfChain = (n, steps) => {
  const out = [n];
  while (out.length < steps && out.at(-1) !== 0) out.push(out.at(-1) - 2);
  return out;
};
const HALF_EVEN = halfChain(6, 10);
const HALF_ODD = halfChain(5, 5);
expect(HALF_EVEN.join() === '6,4,2,0' && HALF_ODD.join() === '5,3,1,-1,-3', 'half chains');
const halfFixed = (n) => (n < 2 ? 0 : halfFixed(n - 2) + 1);
range(0, 40).forEach((n) => expect(halfFixed(n) === Math.floor(n / 2), `half(${n})`));

// divide-conquer and merge sort trees
const halves = (xs) => {
  const h = Math.ceil(xs.length / 2);
  return [xs.slice(0, h), xs.slice(h)];
};
const splitLevels = (xs, depth) => {
  const out = [[xs]];
  for (let k = 1; k <= depth; k++) out.push(out[k - 1].flatMap(halves));
  return out;
};
const nodeX = (k, j) => 480 + (j + 0.5 - 2 ** k / 2) * (896 / 2 ** k);
const listTex = (xs) => `(${xs.join(', ')})`;

const DC = [31, 8, 47, 15, 22, 50, 6, 19];
const DC_LV = splitLevels(DC, 3);
const DC_MAX = DC_LV.map((lv) => lv.map((xs) => Math.max(...xs)));
expect(DC_MAX[0][0] === 50 && DC_MAX[1].join() === '47,50' && DC_MAX[2].join() === '31,47,50,19', 'D&C max');
const dcComps = (n) => (n === 1 ? 0 : 2 * dcComps(n / 2) + 1);
expect(dcComps(8) === 7, 'C(8) = 7');

/** Merge two sorted lists the queue way: the output and, for each move, which queue it came from. */
function merge(A, B) {
  const a = [...A];
  const b = [...B];
  const out = [];
  const from = [];
  while (a.length && b.length) {
    const fromA = a[0] <= b[0];
    out.push(fromA ? a.shift() : b.shift());
    from.push(fromA ? 'A' : 'B');
  }
  while (a.length) out.push(a.shift()), from.push('A');
  while (b.length) out.push(b.shift()), from.push('B');
  return { out, from };
}
let MOVES = 0;
const mergeSort = (L) => {
  if (L.length === 1) return L;
  const [A, B] = halves(L);
  const r = merge(mergeSort(A), mergeSort(B)).out;
  MOVES += r.length;
  return r;
};
const M = (n) => (n === 1 ? 0 : 2 * M(n / 2) + n);

// queues-merge
const Q0 = [5, 2, 8];
const Q_DEQ = Q0[0];
const Q_ENQ = 1;
const Q1 = [...Q0.slice(1), Q_ENQ];
expect(Q1.join() === '2,8,1', 'queue demo');
const MA = [4, 9, 15];
const MB = [6, 7, 20];
const MG = merge(MA, MB);
expect(MG.out.join() === '4,6,7,9,15,20' && MG.from.join('') === 'ABBAAB', 'merge demo');

// mergesort
const MS = [38, 12, 27, 5, 44, 19, 3, 30];
const MS_LV = splitLevels(MS, 3);
const MS_UP = [0, 1, 2].map((k) => MS_LV[k].map((xs) => [...xs].sort((a, b) => a - b)));
MOVES = 0;
const MS_OUT = mergeSort(MS);
expect(MS_OUT.join() === [...MS].sort((a, b) => a - b).join() && MOVES === 24 && M(8) === 24 && M(8) === 8 * Math.log2(8), 'merge sort moves');
range(1, 6).forEach((k) => {
  const n = 2 ** k;
  MOVES = 0;
  mergeSort(range(1, n).reverse());
  expect(MOVES === M(n) && M(n) === n * k, `M(${n})`);
});

// blanks-merge
const BQ = [7, 2, 9];
const BQ_ENQ = 4;
const bq = [...BQ, BQ_ENQ];
bq.shift();
const BQ_DEQ2 = bq.shift();
expect(BQ_DEQ2 === 2 && bq[0] === 9 && bq.length === 2, 'blanks queue');
const BM = [21, 4, 16, 9, 30, 2];
const BM_FIRST = mergeSort(halves(BM)[0]);
expect(BM_FIRST.join() === '4,16,21', 'blanks merge sort first call');
const BM_N = 16;
const BM_M = M(BM_N);
expect(BM_M === 64, 'M(16)');
const listAccept = (xs) => [xs.join(', '), xs.join(','), xs.join(' '), `(${xs.join(', ')})`, `(${xs.join(',')})`];

// binary search (locations 1..n)
function bsearch(a, x) {
  const calls = [];
  const go = (low, high) => {
    if (low === high) {
      calls.push({ low, high });
      return a[low - 1] === x ? low : -1;
    }
    const mid = Math.floor((low + high) / 2);
    const left = x <= a[mid - 1];
    calls.push({ low, high, mid, am: a[mid - 1], left });
    return left ? go(low, mid) : go(mid + 1, high);
  };
  const result = go(1, a.length);
  return { calls, result };
}
range(1, 16).forEach((n) => {
  const a = range(1, n).map((i) => 2 * i);
  range(0, 2 * n + 1).forEach((x) => expect(bsearch(a, x).result === (a.includes(x) ? a.indexOf(x) + 1 : -1), `bsearch n=${n} x=${x}`));
});
const BS = [3, 8, 14, 21, 27, 33, 40, 46, 52, 61, 70];
const BS_X = 46;
const BS_RUN = bsearch(BS, BS_X);
const BS_SIZES = BS_RUN.calls.map((c) => c.high - c.low + 1);
expect(BS_RUN.result === 8 && BS_RUN.calls.map((c) => `${c.low}-${c.high}`).join() === '1-11,7-11,7-9,7-8,8-8', 'binary search run');
expect(BS_SIZES.join() === '11,5,3,2,1', 'subrange sizes');
expect(BS_RUN.calls.slice(0, 4).map((c) => c.am).join() === '33,52,46,40', 'binary search middles');

const BS_CODE = 'search(x, a, low, high):\n    if low = high:\n        return low if a[low] = x else -1\n    mid := (low + high) // 2\n    if x <= a[mid]:\n        return search(x, a, low, mid)\n    return search(x, a, mid + 1, high)';

function binItem({ a, x }) {
  const { calls, result } = bsearch(a, x);
  const n = a.length;
  const step = (c, i) =>
    c.mid === undefined
      ? `- Call ${i + 1}: low $=$ high $= ${c.low}$, a base case. $a_{${c.low}} = ${a[c.low - 1]}$, which ${a[c.low - 1] === x ? 'is' : 'is not'} $${x}$, so it returns $${result}$.`
      : `- Call ${i + 1}: low $= ${c.low}$, high $= ${c.high}$, mid $= ${c.mid}$, $a_{${c.mid}} = ${c.am}$. ${c.left ? `$${x} \\le ${c.am}$, so keep $${c.low}$ to $${c.mid}$.` : `$${x} > ${c.am}$, so keep $${c.mid + 1}$ to $${c.high}$.`}`;
  const sizes = calls.map((c) => c.high - c.low + 1);
  return {
    prompt: `The sorted list $a = ${listTex(a)}$ has locations $1$ to $${n}$. Run the recursive binary search below with target $x = ${x}$, starting from $\\text{search}(x, a, 1, ${n})$. How many calls to search are made in total, counting the first one?\n\n\`\`\`\n${BS_CODE}\n\`\`\``,
    answer: { type: 'number', value: calls.length },
    hints: [
      `The first call has low $= 1$, high $= ${n}$, so mid $= ${calls[0].mid}$ and $a_{${calls[0].mid}} = ${calls[0].am}$.`,
      `The second call works on locations $${calls[1].low}$ to $${calls[1].high}$. Keep going until low $=$ high.`,
    ],
    solution: [
      calls.map(step).join('\n'),
      `So there are $${calls.length}$ calls, and the search returns $${result}$.`,
      `The range sizes were $${sizes.join(', ')}$: each call keeps $\\lceil m/2 \\rceil$ or $\\lfloor m/2 \\rfloor$ of the $m$ locations, so the count stays close to $\\log_2 ${n} + 1 \\approx ${(Math.log2(n) + 1).toFixed(1)}$.`,
    ],
  };
}
const BIN_FIXED = { a: [2, 5, 9, 13, 18, 24, 31, 37, 42, 50, 58, 63, 71], x: 13 };
expect(bsearch(BIN_FIXED.a, BIN_FIXED.x).calls.length === 5, 'fixed binary search workout');

// wo-design: families, each with a model algorithm run on the test input
const fence = (code) => `\`\`\`\n${code}\n\`\`\``;
const power = (x, n) => (n === 0 ? 1 : x * power(x, n - 1));
const sumSquares = (n) => (n === 0 ? 0 : sumSquares(n - 1) + n * n);
const isPal = (w) => (w.length <= 1 ? true : w[0] !== w.at(-1) ? false : isPal(w.slice(1, -1)));
const sizeOf = (A) => (A.length === 0 ? 0 : 1 + sizeOf(A.slice(1)));
const negatives = (L) => (L.length === 1 ? (L[0] < 0 ? 1 : 0) : halves(L).reduce((acc, h) => acc + negatives(h), 0));
const palChain = (w) => {
  const out = [w];
  while (out.at(-1).length > 1 && out.at(-1)[0] === out.at(-1).at(-1)) out.push(out.at(-1).slice(1, -1));
  return out;
};
const tw = (w) => (w === '' ? '\\varepsilon' : `\\texttt{${w}}`);
const PAL_WORDS = ['level', 'rotor', 'kayak', 'stats', 'refer', 'redder', 'noon', 'binary', 'radix', 'reader', 'rotator', 'boolean'];

const DESIGNS = {
  power: ({ x, n }) => {
    const v = power(x, n);
    expect(v === x ** n, 'power');
    return {
      task: `computes $x^n$ for a number $x$ and an integer $n \\ge 0$, using multiplication but no powers`,
      test: `\\text{power}(${x}, ${n})`,
      code: 'power(x, n):\n    if n = 0: return 1\n    return x * power(x, n - 1)',
      hint: 'Write $x^n$ using $x^{n-1}$. What is $x^0$?',
      idea: 'Each call lowers $n$ by one, and $n \\ge 0$, so the calls reach the base case $n = 0$. By induction on $n$: $x^0 = 1$, and if the call returns $x^{n-1}$ then $x \\cdot x^{n-1} = x^n$.',
      run: `${Array(n).fill(x).join(' \\cdot ')} \\cdot 1 = ${v}`,
    };
  },
  squares: ({ n }) => {
    const v = sumSquares(n);
    expect(v === (n * (n + 1) * (2 * n + 1)) / 6, 'sum of squares');
    return {
      task: `computes $1^2 + 2^2 + \\cdots + n^2$ for an integer $n \\ge 0$ by adding and multiplying (no closed formula)`,
      test: `\\text{sumSquares}(${n})`,
      code: 'sumSquares(n):\n    if n = 0: return 0\n    return sumSquares(n - 1) + n * n',
      hint: 'The sum up to $n$ is the sum up to $n - 1$, plus one more term.',
      idea: 'The empty sum, for $n = 0$, is $0$. Each call lowers $n$ by one, so the calls reach $0$, and adding $n^2$ to the sum up to $n - 1$ gives the sum up to $n$.',
      run: `${range(1, n).map((k) => k * k).join(' + ')} = ${v}`,
    };
  },
  palindrome: ({ w }) => {
    const v = isPal(w);
    expect(v === ([...w].reverse().join('') === w), 'palindrome');
    const ch = palChain(w);
    return {
      task: 'decides whether a string reads the same forwards and backwards (a palindrome), returning true or false',
      test: `\\text{isPal}(${tw(w)})`,
      code: 'isPal(w):\n    if length(w) <= 1: return true\n    if first(w) != last(w): return false\n    return isPal(w without its first and last characters)',
      hint: 'Compare the two outer characters. What is left to check after that?',
      idea: 'Each call removes two characters, so the length drops until it is $0$ or $1$; both must be base cases, or odd lengths would skip past the base case. A string is a palindrome exactly when its outer characters match and its middle is a palindrome.',
      run: `${ch.map(tw).join(' \\to ')}: \\ \\text{${v ? 'true' : 'false'}}`,
    };
  },
  size: ({ A }) => {
    const v = sizeOf(A);
    expect(v === A.length, 'size');
    return {
      task: 'computes the number of elements $|A|$ of a finite set $A$, using only the steps "test whether $A = \\emptyset$", "pick an element of $A$" and "remove an element from $A$"',
      test: `\\text{size}(\\{${A.join(', ')}\\})`,
      code: 'size(A):\n    if A = ∅: return 0\n    pick any x in A\n    return 1 + size(A - {x})',
      hint: 'Removing one element makes the set smaller by exactly one.',
      idea: 'The empty set has $0$ elements. Removing $x$ leaves a set with one element fewer, so the calls reach $\\emptyset$, and $|A| = 1 + |A - \\{x\\}|$.',
      run: `${Array(A.length).fill(1).join(' + ')} + 0 = ${v}`,
    };
  },
  negatives: ({ L }) => {
    const v = negatives(L);
    expect(v === L.filter((y) => y < 0).length, 'negatives');
    const [A, B] = halves(L);
    return {
      task: 'counts the negative numbers in a nonempty list by divide and conquer, splitting the list into halves as merge sort does',
      test: `\\text{negatives}${listTex(L)}`,
      code: 'negatives(L):    // L is nonempty\n    if size(L) = 1: return 1 if L[1] < 0 else 0\n    split L into halves A and B\n    return negatives(A) + negatives(B)',
      hint: 'How do the counts for the two halves give the count for the whole list? What is the count for a single item?',
      idea: 'A list of one item is the base case. A list of two or more items splits into two strictly shorter nonempty halves, so the calls reach single items, and the count for the whole list is the sum of the counts for its halves.',
      run: `\\text{negatives}${listTex(A)} + \\text{negatives}${listTex(B)} = ${negatives(A)} + ${negatives(B)} = ${v}`,
    };
  },
};
const DESIGN_RUBRIC = [
  'The base case answers the smallest inputs directly, with the right value.',
  'Every recursive call is on a strictly smaller input that still meets the input conditions, so the calls always reach a base case.',
  'The answer is built from what the recursive calls return, using only the allowed operations.',
  'Running the algorithm on the test input gives the right value.',
];

function designItem(family, params) {
  const d = DESIGNS[family](params);
  return {
    prompt: `Design a recursive algorithm that ${d.task}. Write it in pseudocode, explain why the recursive calls always reach a base case, and run it on $${d.test}$.`,
    answer: { type: 'proof', noun: 'algorithm' },
    hints: ['Start with the smallest input: what is the answer there, without any recursion?', d.hint],
    solution: [`A model algorithm:\n\n${fence(d.code)}`, d.idea, `On the test input: $${d.test}$ gives $${d.run}$.`],
    rubric: DESIGN_RUBRIC,
  };
}
const DESIGN_FIXED = ['power', { x: 2, n: 10 }];

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 32, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const codeAt = (s, src, x, y, o = {}) => s.code(src, { lang: 'plain', x, y, size: 30, anchor: [0, 0.5], visible: false, ...o });
const proofBox = (s, y) => s.proof({ y, width: 900, height: 565 - y, size: 30 });
const fadeAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeIn({ shift: [0, 0] })));
const fadeOutAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeOut()));

/** Tree rows: one TeX per node of each level, at rows ys[k]. */
const treeRows = (s, levels, ys, color = C.ink) => levels.map((lv, k) => lv.map((xs, j) => tc(s, listTex(xs), nodeX(k, j), ys[k], { size: 30, color })));
/** Lines from each node at level k to its two children at level k + 1 (rows at ys). */
const treeLines = (s, depth, ys, { down = true, color = C.muted } = {}) =>
  range(0, depth - 1).map((k) =>
    range(0, 2 ** k - 1).flatMap((j) =>
      [2 * j, 2 * j + 1].map((c) =>
        down
          ? s.line(nodeX(k, j), ys[k] + 20, nodeX(k + 1, c), ys[k + 1] - 20, { color, width: 2, visible: false })
          : s.line(nodeX(k + 1, c), ys[k + 1] + 20, nodeX(k, j), ys[k] - 20, { color, width: 2, visible: false }),
      ),
    ),
  );

// ---------------------------------------------------------------- lecture

export default {
  id: 'recursive-algorithms',
  title: 'Recursive algorithms',
  goals: [
    'Trace a recursive algorithm: the calls go down to a base case and the values come back up',
    'Design recursive algorithms for arithmetic, strings and sets, and prove them correct by induction',
    'Run divide-and-conquer algorithms, including merge sort with a queue-based merge, and write their recurrences',
    'Run recursive binary search, find the sizes of its subranges, and write a recurrence for its cost',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'digit-sum',
      title: 'An algorithm that calls itself',
      scene(s) {
        const code = codeAt(s, 'digitSum(n):\n    if n < 10: return n\n    return digitSum(n // 10) + n % 10', 60, 105);
        const ys = DS_CALLS.map((_, k) => 245 + 65 * k);
        const last = DS_CALLS.length - 1;
        const calls = DS_CALLS.map((n, k) =>
          tl(s, k === last ? `\\text{digitSum}(${n}) = ${n}` : `\\text{digitSum}(${n}) = \\text{digitSum}(${DS_CALLS[k + 1]}) + ${n % 10}`, 80, ys[k], { color: k === last ? C.blue : C.ink }),
        );
        const vals = DS_VALS.map((v, k) => tl(s, `= ${v}`, 760, ys[k], { color: C.green }));
        const down = s.arrow(52, ys[0] - 22, 52, ys[last] + 22, { color: C.muted, width: 3, visible: false });
        const up = s.arrow(870, ys[last], 870, ys[0], { color: C.green, width: 3, visible: false });
        const check = tc(s, `${[...String(DS_N)].join(' + ')} = ${DS_VALS[0]}`, 480, 530, { color: C.green });
        return { code, calls, vals, down, up, check };
      },
      steps: [
        {
          say: 'This lecture goes beyond the CSE twenty-four hundred schedule, into algorithms that call themselves. This one adds up the decimal digits of $n${n}: a single digit is its own sum, and otherwise it sums all but the last digit with a recursive call, then adds the last digit.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 0] });
            o.code.highlightLines([2]);
            await s.wait(900);
            o.code.highlightLines([3]);
          },
        },
        {
          say: 'Run it on four thousand seventy-two. Each call strips off the last digit and calls again: on four hundred seven, then forty, then four, a single digit.',
          do: async (s, o) => {
            o.code.clearHighlights();
            await o.down.draw();
            await s.stagger(o.calls.map((c) => () => c.write()), 500);
          },
        },
        {
          say: 'The base case answers directly, and the values come back up the chain: four, then four plus zero, then plus seven, then plus two.',
          do: async (s, o) => {
            await o.up.draw();
            await s.stagger([...o.vals].reverse().map((v) => () => v.fadeIn({ shift: [0, 8] })), 400);
          },
        },
        {
          say: 'The answer is thirteen, the sum of the digits. Every call works on a smaller number, so the chain always reaches the base case.',
          do: (s, o) => o.check.write(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'design',
      title: 'Designing a recursive algorithm',
      scene(s) {
        const recipe = [
          note(s, '1. Base case: answer the smallest inputs directly.', 60, 60, { color: C.blue }),
          note(s, '2. Call yourself on a smaller input.', 60, 105, { color: C.teal }),
          note(s, '3. Build the answer from what the call returns.', 60, 150, { color: C.green }),
        ];
        const timesCode = codeAt(s, 'times(a, b):    // b ≥ 0, uses only +\n    if b = 0: return 0\n    return times(a, b - 1) + a', 60, 290);
        const timesRun = tc(s, `\\text{times}(${T_A}, ${T_B}) = ((0 + ${T_A}) + ${T_A}) + ${T_A} = ${times(T_A, T_B)}`, 480, 440, { color: C.green });
        const countCode = codeAt(s, 'count(c, w):\n    if w = "": return 0\n    k := count(c, w[1:])\n    return k + 1 if w[0] = c else k', 60, 310);
        const countRun = tc(s, `\\text{count}(\\texttt{${CNT_C}}, \\texttt{${CNT_W}}) = ${CNT_V}`, 480, 470, { color: C.green });
        const subCode = codeAt(s, 'numSubsets(A):\n    if A = ∅: return 1\n    pick any x in A\n    return 2 * numSubsets(A - {x})', 60, 310);
        const subRun = tc(s, `\\text{numSubsets}(\\{${NS_A.join(', ')}\\}) = 2 \\cdot 2 \\cdot 2 \\cdot 1 = ${NS_V}`, 480, 470, { color: C.green });
        return { recipe, timesCode, timesRun, countCode, countRun, subCode, subRun };
      },
      steps: [
        {
          say: 'Designing a recursive algorithm takes three decisions: a base case answered directly, a recursive call on a smaller input, and a way to build the answer from what that call returns.',
          do: (s, o) => s.stagger(o.recipe.map((r) => () => r.fadeIn()), 600),
        },
        {
          say: 'Here is multiplication for a machine that can only add. Times zero gives zero, and $a \\cdot b${a times b} is $a \\cdot (b - 1)${a times b minus one} plus one more $a${a}. So six times three comes out as eighteen.',
          do: async (s, o) => {
            await o.timesCode.fadeIn({ shift: [0, 0] });
            await o.timesRun.write();
          },
        },
        {
          say: 'The same recipe works on strings. An empty string contains no copies of a character; otherwise count in the rest of the string, and add one if the first character matches. The web address has two dots.',
          do: async (s, o) => {
            await fadeOutAll(s, [o.timesCode, o.timesRun]);
            await o.countCode.fadeIn({ shift: [0, 0] });
            await o.countRun.write();
          },
        },
        {
          say: 'And on sets. The empty set has one subset, itself. Otherwise pick an element $x${x}: every subset either leaves $x${x} out or puts it in, so there are twice as many subsets as for the set without $x${x}.',
          do: async (s, o) => {
            await fadeOutAll(s, [o.countCode, o.countRun]);
            await o.subCode.fadeIn({ shift: [0, 0] });
            await o.subRun.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'try-trace',
      kind: 'try',
      title: 'What does it return?',
      say: 'Your turn. Write down each call on the way down, then add on the way back up.',
      prompt: `Here $n \\mathbin{//} 2$ is $n$ divided by $2$, rounded down, and $n \\% 2$ is the remainder. What does $f(${F_N})$ return?\n\n\`\`\`\nf(n):\n    if n < 2: return n\n    return f(n // 2) + n % 2\n\`\`\``,
      answer: { type: 'choice', value: F_ANSWER },
      choices: F_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: `The calls go ${F_CALLS.slice(0, 3).join(', ')}, and so on down to $1$.`,
      solution: [
        `The calls are on $${F_CALLS.join(', ')}$; the last is a base case and returns $1$.`,
        `On the way back each call adds its own remainder: $${F_CALLS.slice(0, -1).map((n) => `${n} \\% 2 = ${n % 2}`).join(', ')}$. The total is $${F_VAL}$.`,
        `In binary $${F_N} = ${F_N.toString(2)}_2$: the remainders are its bits, so $f$ counts the 1 bits.`,
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'prove-times',
      title: 'Proving a recursive algorithm correct',
      scene(s) {
        const code = codeAt(s, 'times(a, b):    // b ≥ 0\n    if b = 0: return 0\n    return times(a, b - 1) + a', 60, 105);
        return { code, p: proofBox(s, 190) };
      },
      steps: [
        {
          say: 'Is times right for every input? Each call is on a smaller $b${b}, so prove it by induction on $b${b}: the claim is that $\\text{times}(a, b)${times of a and b} returns $a \\cdot b${a times b}.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 0] });
            await o.p.add('Claim: for every integer $a$ and every integer $b \\ge 0$, $\\text{times}(a, b)$ returns $a \\cdot b$.', { why: 'induction on $b$' });
          },
        },
        {
          say: 'Base case: when $b = 0${b is zero}, the algorithm returns zero, and $a \\cdot 0 = 0${a times zero is zero}.',
          do: async (s, o) => {
            o.code.highlightLines([2]);
            await o.p.add('$b = 0$: it returns $0 = a \\cdot 0$.', { why: 'base case' });
          },
        },
        {
          say: 'Inductive step: assume the call on $k${k} is correct. That is the key move: assume the recursive call returns the right answer, then check what the algorithm does with it.',
          do: async (s, o) => {
            o.code.clearHighlights();
            await o.p.add('Assume $\\text{times}(a, k)$ returns $a k$, for some $k \\ge 0$.', { kind: 'assume', why: 'inductive hypothesis' });
          },
        },
        {
          say: 'Since $k + 1${k plus one} is not zero, the algorithm returns $\\text{times}(a, k) + a${times of a and k, plus a}, which is $a k + a${a k plus a}, or $a(k + 1)${a times k plus one}. By induction, times is correct for every $b${b}.',
          do: async (s, o) => {
            o.code.highlightLines([3]);
            await o.p.add('\\text{times}(a, k + 1) = \\text{times}(a, k) + a', { tex: true, why: 'line 3' });
            await o.p.add('= a k + a = a (k + 1)', { tex: true, why: 'hypothesis' });
            await o.p.add('So $\\text{times}(a, b) = a \\cdot b$ for every $b \\ge 0$.', { kind: 'conclude', why: 'induction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'trap',
      title: 'A recursion that never ends',
      scene(s) {
        const code = codeAt(s, 'half(n):    // meant to return ⌊n/2⌋\n    if n = 0: return 0\n    return half(n - 2) + 1', 60, 105);
        const even = tl(s, `n = ${HALF_EVEN[0]}: \\quad ${HALF_EVEN.join(' \\to ')} \\quad \\text{returns } ${HALF_EVEN.length - 1}`, 60, 235, { color: C.green });
        const odd = tl(s, `n = ${HALF_ODD[0]}: \\quad ${HALF_ODD.join(' \\to ')} \\to \\cdots`, 60, 300, { color: C.red });
        const why = note(s, 'Induction from the base case $0$ in steps of $2$ only reaches even $n$.', 60, 375, { color: C.ink, width: 840 });
        const fix = note(s, 'Fix: the base case becomes $n < 2$, returning $0$.', 60, 465, { color: C.blue, width: 840 });
        const ok = tl(s, `\\text{half}(5) = \\text{half}(3) + 1 = \\text{half}(1) + 2 = ${halfFixed(5)}`, 60, 530, { color: C.green });
        return { code, even, odd, why, fix, ok };
      },
      steps: [
        {
          say: 'This algorithm is meant to halve a number, rounded down, by subtracting two at a time. On six it works: six, four, two, zero, and the three calls add up to three.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 0] });
            await o.even.write();
          },
        },
        {
          say: 'On five it never stops. Five, three, one, minus one: the input jumps over zero, the base case never comes, and the program runs until the call stack overflows.',
          do: async (s, o) => {
            await o.odd.write({ duration: 1600 });
            await o.odd.indicate({ color: C.red });
          },
        },
        {
          say: 'An induction proof would expose this. From the base case zero, a step from $n - 2${n minus two} to $n${n} only ever reaches even numbers, so nothing is proved for odd inputs.',
          do: (s, o) => o.why.fadeIn(),
        },
        {
          say: 'The fix is a base case for both zero and one. Now every call shrinks the input and lands in a base case, and half of five comes out as two.',
          do: async (s, o) => {
            o.code.highlightLines([2]);
            await o.fix.fadeIn();
            await o.ok.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'divide-conquer',
      title: 'Divide and conquer',
      scene(s) {
        const ys = [75, 165, 255, 345];
        const rows = treeRows(s, DC_LV, ys);
        const maxes = DC_MAX.slice(0, 3).map((lv, k) => lv.map((v, j) => tc(s, `\\max = ${v}`, nodeX(k, j), ys[k] + 40, { size: 30, color: C.green })));
        const steps = s.text('**Divide** the list in half, **conquer** each half with a recursive call, **combine** the two answers.', { x: 480, y: 440, size: 30, width: 840, visible: false });
        const rec = tc(s, `C(1) = 0, \\quad C(n) = 2\\,C(n/2) + 1, \\quad C(${DC.length}) = ${dcComps(DC.length)}`, 480, 525, { size: 32, color: C.blue });
        return { rows, maxes, steps, rec };
      },
      steps: [
        {
          say: 'Some recursive algorithms split the input in half instead of shaving off one item. This is divide and conquer: divide the input, conquer each half with a recursive call, and combine the two answers.',
          do: async (s, o) => {
            await o.steps.fadeIn();
            await o.rows[0][0].write();
          },
        },
        {
          say: 'To find the largest item, split the eight numbers into halves, then quarters, until every list has one item. A single item is its own largest.',
          do: (s, o) => s.stagger(o.rows.slice(1).map((row) => () => fadeAll(s, row)), 600),
        },
        {
          say: 'Now combine on the way back up: each call compares the answers from its two halves and keeps the larger. The top call returns fifty.',
          do: (s, o) => s.stagger([...o.maxes].reverse().map((row) => () => fadeAll(s, row)), 700),
        },
        {
          say: 'How many comparisons? One per combine, plus two problems of half the size: $C(n) = 2C(n/2) + 1${C of n equals two C of n over two, plus one}. For eight items that makes seven, the same as a simple scan.',
          do: (s, o) => o.rec.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-design',
      kind: 'workout',
      title: 'Design a recursive algorithm',
      say: 'Now design one yourself. Decide the base case first, then make sure every call is on a smaller input.',
      ...designItem(...DESIGN_FIXED),
      generate(rand) {
        const family = rand.pick(Object.keys(DESIGNS));
        const letters = rand.shuffle(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']).slice(0, rand.int(3, 6));
        const L = Array.from({ length: rand.int(6, 8) }, () => rand.int(-9, 9));
        return designItem(family, { x: rand.int(2, 5), n: rand.int(3, 6), w: rand.pick(PAL_WORDS), A: letters, L });
      },
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'queues-merge',
      title: 'Merging with queues',
      scene(s) {
        const ops = codeAt(s, 'enqueue(Q, x)   add x at the back\ndequeue(Q)      remove and return the front\nfront(Q)        the front item, Q unchanged\nsize(Q)         the number of items', 60, 128);
        const q = s.tape({ x: 480, y: 320, cells: [...Q0, ''], cell: 64, size: 32, ends: false, visible: false });
        const qFront = note(s, 'front', 335, 320, { anchor: [1, 0.5], align: 'right' });
        const qBack = note(s, 'back', 625, 320);
        const deq = tc(s, `\\text{dequeue}(Q) \\text{ returns } ${Q_DEQ}`, 480, 410, { size: 32, color: C.red });
        const enq = tc(s, `\\text{enqueue}(Q, ${Q_ENQ}): \\quad Q = ${listTex(Q1)}`, 480, 470, { size: 32, color: C.green });
        const left = 480 - (MA.length + MB.length) * 32;
        const A = s.tape({ x: left + MA.length * 32, y: 150, cells: MA, cell: 64, size: 32, ends: false, visible: false });
        const B = s.tape({ x: left + MB.length * 32, y: 250, cells: MB, cell: 64, size: 32, ends: false, visible: false });
        const out = s.tape({ x: 480, y: 380, cells: MG.out.map(() => ''), cell: 64, size: 32, ends: false, visible: false });
        const labels = [['A', 150], ['B', 250], ['C', 380]].map(([n, y]) => tc(s, n, left - 40, y, { size: 32, color: C.muted }));
        const moves = note(s, `Each pass moves one item to $C$: ${MG.out.length} items, ${MG.out.length} moves.`, 60, 490, { color: C.ink, width: 840 });
        return { ops, q, qFront, qBack, deq, enq, A, B, out, labels, moves };
      },
      steps: [
        {
          say: 'Merge sort needs one more tool, a queue: items join at the back and leave from the front, like jobs waiting for a printer. Each of these operations takes constant time.',
          do: async (s, o) => {
            await o.ops.fadeIn({ shift: [0, 0] });
            await fadeAll(s, [o.q, o.qFront, o.qBack]);
          },
        },
        {
          say: 'Start with five, two, eight. Dequeue returns the front item, five, and enqueue puts one at the back, leaving two, eight, one.',
          do: async (s, o) => {
            await s.all(o.q.write(0, Q1[0]), o.q.write(1, Q1[1]), o.q.write(2, ''), o.deq.write());
            await s.all(o.q.write(2, Q_ENQ, { color: 'green' }), o.enq.write());
          },
        },
        {
          say: 'To merge two sorted queues, compare the two fronts, dequeue the smaller one, and enqueue it on the output. When one queue runs out, move the rest of the other across.',
          do: async (s, o) => {
            await fadeOutAll(s, [o.ops, o.q, o.qFront, o.qBack, o.deq, o.enq]);
            await fadeAll(s, [o.A, o.B, o.out, ...o.labels]);
            const next = { A: 0, B: 0 };
            for (let k = 0; k < MG.out.length; k++) {
              const src = MG.from[k];
              await s.all(o.A.clear(), o.B.clear());
              const fronts = [];
              if (next.A < MA.length) fronts.push(o.A.highlight(next.A, 'yellow'));
              if (next.B < MB.length) fronts.push(o.B.highlight(next.B, 'yellow'));
              await s.all(...fronts);
              await s.all(o[src].write(next[src], ''), o.out.write(k, MG.out[k], { color: 'green' }));
              next[src]++;
            }
            await s.all(o.A.clear(), o.B.clear());
          },
        },
        {
          say: 'Every pass of the loop moves exactly one item, so merging lists with $n${n} items in total takes $n${n} moves.',
          do: (s, o) => o.moves.fadeIn(),
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'mergesort',
      title: 'Merge sort',
      scene(s) {
        const ys = [60, 140, 220, 300];
        const upYs = [540, 460, 380, 300];
        const code = codeAt(s, 'mergeSort(L):\n    if size(L) = 1: return L\n    split L into halves A and B\n    return merge(mergeSort(A), mergeSort(B))', 60, 300);
        const down = treeRows(s, MS_LV, ys);
        const downLines = treeLines(s, 3, ys);
        const up = treeRows(s, MS_UP, upYs.slice(0, 3), C.green);
        const upLines = treeLines(s, 3, upYs, { down: false, color: C.green });
        const rec = [
          tc(s, 'M(1) = 0, \\qquad M(n) = 2\\,M(n/2) + n', 480, 150, { size: 38, color: C.blue }),
          tc(s, `M(2) = ${M(2)}, \\quad M(4) = ${M(4)}, \\quad M(8) = ${M(8)}`, 480, 250),
          tc(s, `\\log_2 8 = 3 \\text{ levels} \\times 8 \\text{ moves} = ${M(8)}`, 480, 340),
          tc(s, 'M(n) = n \\log_2 n \\quad (n \\text{ a power of } 2)', 480, 430, { color: C.green }),
        ];
        return { code, down, downLines, up, upLines, rec };
      },
      steps: [
        {
          say: 'Merge sort is divide and conquer for sorting. A list of one item is already sorted; otherwise split it into two halves, sort each half recursively, and merge the results.',
          do: async (s, o) => {
            await o.down[0][0].write();
            await o.code.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'On eight numbers, the calls split the list down to single items.',
          do: async (s, o) => {
            await o.code.fadeOut();
            await s.stagger(o.down.slice(1).map((row, k) => () => fadeAll(s, [...o.downLines[k], ...row])), 600);
          },
        },
        {
          say: 'Then the merges run on the way back: pairs first, then lists of four, then the whole sorted list.',
          do: (s, o) => s.stagger([2, 1, 0].map((k) => () => fadeAll(s, [...o.upLines[k], ...o.up[k]])), 800),
        },
        {
          say: 'Count the moves. Two calls on halves plus $n${n} moves to merge give $M(n) = 2M(n/2) + n${M of n equals two M of n over two, plus n}. For eight items that is three levels of eight moves, twenty-four, which is $n \\log_2 n${n log base two of n}.',
          do: async (s, o) => {
            await fadeOutAll(s, [...o.down.flat(), ...o.downLines.flat(), ...o.up.flat(), ...o.upLines.flat()]);
            await s.stagger(o.rec.map((r) => () => r.write()), 900);
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-merge',
      kind: 'blanks',
      title: 'Queues and merge sort',
      say: 'Your turn. Simulate the queue first, then the merge sort calls.',
      prompt: `A queue starts as $Q = ${listTex(BQ)}$, front first. Run $\\text{enqueue}(Q, ${BQ_ENQ})$, then $\\text{dequeue}(Q)$ twice. Then run merge sort, which splits a list into halves, on $${listTex(BM)}$. Type lists as numbers separated by commas.`,
      lines: [
        ['\\text{the second dequeue returns }', { id: 'deq', answer: { type: 'number', value: BQ_DEQ2 }, hint: 'The first dequeue removes the old front.' }],
        ['\\text{front}(Q) = ', { id: 'front', answer: { type: 'number', value: bq[0] } }, ',\\quad \\text{size}(Q) = ', { id: 'size', answer: { type: 'number', value: bq.length } }],
        [`\\text{the call on the first half returns }`, { id: 'half', answer: { type: 'text', accept: listAccept(BM_FIRST) }, hint: 'The first half is the first three numbers, sorted.' }],
        ['M(n) = ', { id: 'rec', chips: ['2M(n/2) + n', 'M(n/2) + n', '2M(n/2) + 1', 'M(n - 1) + n'], answer: '2M(n/2) + n' }],
        [`M(${BM_N}) = `, { id: 'm16', answer: { type: 'number', value: BM_M }, hint: 'Four levels of merges, each moving every item once.' }],
      ],
      solution: [
        `After $\\text{enqueue}(Q, ${BQ_ENQ})$ the queue is $${listTex([...BQ, BQ_ENQ])}$. The two dequeues return $${BQ[0]}$ and $${BQ_DEQ2}$, leaving $Q = ${listTex(bq)}$: front $${bq[0]}$, size $${bq.length}$.`,
        `Merge sort splits $${listTex(BM)}$ into $${listTex(halves(BM)[0])}$ and $${listTex(halves(BM)[1])}$, and the call on the first half returns it sorted: $${listTex(BM_FIRST)}$.`,
        `Two calls on halves, then a merge that moves all $n$ items: $M(n) = 2M(n/2) + n$. So $M(2) = ${M(2)}$, $M(4) = ${M(4)}$, $M(8) = ${M(8)}$, $M(16) = ${M(16)}$, which is $16 \\log_2 16$.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'binary-search',
      title: 'Binary search, recursively',
      scene(s) {
        const rules = [
          tl(s, '\\text{mid} = \\lfloor (\\text{low} + \\text{high}) / 2 \\rfloor', 60, 60),
          tl(s, 'x \\le a_{\\text{mid}}: \\text{ search } \\text{low} .. \\text{mid}, \\quad \\text{else } \\text{mid} + 1 .. \\text{high}', 60, 108),
          tl(s, '\\text{low} = \\text{high}: \\text{ return low if } a_{\\text{low}} = x, \\text{ else } -1', 60, 156),
        ];
        const cx = (i) => 480 + (i - (BS.length - 1) / 2) * 64;
        const idx = BS.map((_, i) => tc(s, String(i + 1), cx(i), 222, { size: 30, color: C.muted }));
        const t = s.tape({ x: 480, y: 280, cells: BS, cell: 64, size: 30, ends: false, visible: false });
        const target = tl(s, `x = ${BS_X}`, 60, 366, { color: C.yellow });
        const callX = (k) => 60 + 165 * k;
        const calls = BS_RUN.calls.map((c, k) => tl(s, `${k ? '\\to ' : ''}(${c.low}, ${c.high})`, callX(k), 428, { size: 30 }));
        const sizes = BS_SIZES.map((m, k) => tl(s, `m = ${m}`, callX(k) + (k ? 40 : 0), 478, { size: 30, color: C.blue }));
        const ret = tl(s, `\\text{returns } ${BS_RUN.result}`, 760, 366, { color: C.green });
        const rec = tc(s, 'T(1) = c, \\quad T(m) = T(\\lceil m/2 \\rceil) + d', 480, 535, { size: 32, color: C.blue });
        return { rules, idx, t, target, calls, sizes, ret, rec };
      },
      steps: [
        {
          say: 'Binary search finds a target in a sorted list and returns its location, or minus one if it is missing. The candidate locations run from low to high, and each call compares the target with the middle item and keeps one half.',
          do: async (s, o) => {
            await s.stagger(o.rules.map((r) => () => r.write()), 700);
            await fadeAll(s, [o.t, ...o.idx, o.target]);
            await o.t.highlight(range(0, BS.length - 1), 'blue');
            await o.calls[0].fadeIn();
          },
        },
        {
          say: 'Search for forty-six. The middle of one to eleven is location six, holding thirty-three, which is smaller, so keep seven to eleven. Next, location nine holds fifty-two, which is at least forty-six, so keep seven to nine.',
          do: async (s, o) => {
            for (const k of [0, 1]) {
              const c = BS_RUN.calls[k];
              await s.all(o.t.moveHead(c.mid - 1), o.t.setState('\\text{mid}'), o.t.highlight(c.mid - 1, 'yellow'));
              await s.wait(500);
              const n = BS_RUN.calls[k + 1];
              await o.t.clear();
              await s.all(o.t.highlight(range(n.low - 1, n.high - 1), 'blue'), o.calls[k + 1].fadeIn());
            }
          },
        },
        {
          say: 'Location eight holds forty-six, so keep seven to eight; location seven holds forty, which is smaller, so keep eight alone. One location is left, and it holds forty-six, so the search returns eight.',
          do: async (s, o) => {
            for (const k of [2, 3]) {
              const c = BS_RUN.calls[k];
              await s.all(o.t.moveHead(c.mid - 1), o.t.highlight(c.mid - 1, 'yellow'));
              await s.wait(500);
              const n = BS_RUN.calls[k + 1];
              await o.t.clear();
              await s.all(o.t.highlight(range(n.low - 1, n.high - 1), 'blue'), o.calls[k + 1].fadeIn());
            }
            await s.all(o.t.moveHead(BS_RUN.result - 1), o.t.highlight(BS_RUN.result - 1, 'green'));
            await o.ret.write();
          },
        },
        {
          say: 'The range sizes went eleven, five, three, two, one. A range of $m${m} splits into parts of size $\\lceil m/2 \\rceil${m over two, rounded up} and $\\lfloor m/2 \\rfloor${m over two, rounded down}, so the work satisfies $T(m) = T(\\lceil m/2 \\rceil) + d${T of m equals T of m over two rounded up, plus d}: about $\\log_2 n${log base two of n} calls.',
          do: async (s, o) => {
            await s.stagger(o.sizes.map((m) => () => m.fadeIn()), 300);
            await o.rec.write();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-binsearch',
      kind: 'workout',
      title: 'Count the calls',
      say: 'Grab paper. Write down low, high and mid for every call.',
      ...binItem(BIN_FIXED),
      generate(rand) {
        const n = rand.int(9, 15);
        const a = [rand.int(1, 9)];
        while (a.length < n) a.push(a.at(-1) + rand.int(2, 9));
        const x = rand.pick([true, false]) ? rand.pick(a) : rand.pick(a) + 1;
        return binItem({ a, x });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-recursion',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain how to prove a recursive algorithm correct by induction, what goes wrong when a recursive call does not shrink toward a base case, and why merge sort and binary search have the recurrences $M(n) = 2M(n/2) + n$ and $T(m) = T(\\lceil m/2 \\rceil) + d$.',
      points: [
        'Use induction on the size of the input: check the base case directly, then assume every recursive call (on a smaller input) returns the right answer, and show the algorithm builds the right answer from it.',
        'Every recursive call must be on a smaller input that still meets the precondition and eventually hits a base case; otherwise the recursion can run forever (half on odd inputs) and the induction does not cover those inputs.',
        'Merge sort makes two calls on halves, then merges, moving each of the $n$ items once: $M(n) = 2M(n/2) + n$, which is $n \\log_2 n$ when $n$ is a power of $2$.',
        'Binary search makes one call on $\\lceil m/2 \\rceil$ or $\\lfloor m/2 \\rfloor$ of the $m$ candidate locations, plus a constant amount of work: $T(m) = T(\\lceil m/2 \\rceil) + d$, so about $\\log_2 m$ calls.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Recursion: a base case, a smaller call, combine.', 80),
          recapItem(s, '• Prove it by induction on the input size.', 160),
          recapItem(s, '• Every call must shrink toward a base case.', 240),
          recapItem(s, '• Merge sort: $M(n) = 2M(n/2) + n$.', 320),
          recapItem(s, '• Binary search: $T(m) = T(\\lceil m/2 \\rceil) + d$.', 400),
          recapItem(s, 'Next: solving recurrences like these.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A recursive algorithm answers small inputs directly, calls itself on smaller inputs, and builds its answer from the results.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To prove it correct, use induction and assume the recursive calls are right. That only works when every call shrinks toward a base case.',
          do: (s, o) => s.stagger([() => o.items[1].fadeIn({ shift: [-16, 0] }), () => o.items[2].fadeIn({ shift: [-16, 0] })], 900),
        },
        {
          say: 'Divide and conquer splits the input in half: merge sort makes two calls and a linear merge, and binary search makes one call on half the range.',
          do: (s, o) => s.stagger([() => o.items[3].fadeIn({ shift: [-16, 0] }), () => o.items[4].fadeIn({ shift: [-16, 0] })], 900),
        },
        {
          say: 'Next time: how to solve recurrences like these.',
          do: (s, o) => o.items[5].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
