/**
 * Lecture 28 · Loop invariants (ldm/PLAN.md). CSE 2400 schedule: Oct 22.
 *
 * Beat design:
 *   pre-post          sort two values: precondition, postcondition, a run on 9, 4; correct = pre before ⇒ ends with post
 *   segments          sort three with three compare-swaps: the assertion after each segment is the next one's precondition
 *   while-trace       division by repeated subtraction (23 by 5): how a while loop runs, traced check by check
 *   try-post          the right postcondition for "find a maximum" (candidates tested against right and wrong outputs)
 *   invariant         5q + r = 23 at every check: the definition of a loop invariant, and what it gives at exit
 *   four-steps        initialization, maintenance, termination, correctness at exit; the first two are induction
 *   prove-init-maint  the division loop: initialization and maintenance written out (s.proof)
 *   blanks-maint      a summing loop: the values after one iteration, the algebra of maintenance, the exit (typed + chips)
 *   prove-term-exit   the division loop: termination (r drops by b, never below 0) and the postcondition at exit
 *   find-invariant    generalize the postcondition: s = n(n+1)/2 becomes s = k(k+1)/2; a weak and a false candidate
 *   try-invariant     a countdown loop: which assertion is an invariant strong enough (checked on every small state)
 *   wo-invariant      find the invariant s = f(i) of a loop that adds A·i + B (generate)
 *   explain-invariant why the four steps prove a loop correct, and what "strong enough" means
 *   recap             contracts, the four steps, how to find an invariant
 */
import { C } from '../../lectern/src/core/stage.js';
import { expect, range, sigma, recapItem, traceTable } from './_sequences-lib.js';

// ---------------------------------------------------------------- data (pure)

const tri = (n) => (n * (n + 1)) / 2;
const sort2 = ([x, y]) => (x > y ? [y, x] : [x, y]);

// pre-post: sort two values
const PP_IN = [9, 4];
const PP_OUT = sort2(PP_IN);
expect(PP_OUT[0] === 4 && PP_OUT[1] === 9, 'sort two');

// segments: sort three with compare-swaps; the assertion after each segment
function segTrace([a0, b0, c0]) {
  let [a, b, c] = [a0, b0, c0];
  const out = [[a, b, c]];
  [a, b] = sort2([a, b]);
  out.push([a, b, c]);
  [b, c] = sort2([b, c]);
  out.push([a, b, c]);
  [a, b] = sort2([a, b]);
  out.push([a, b, c]);
  return out;
}
const ASSERTS = [([a, b]) => a <= b, ([a, b, c]) => a <= c && b <= c, ([a, b, c]) => a <= b && b <= c];
for (const a of range(0, 3)) for (const b of range(0, 3)) for (const c of range(0, 3)) {
  const tr = segTrace([a, b, c]);
  ASSERTS.forEach((ok, k) => expect(ok(tr[k + 1]), `segment ${k + 1} assertion on ${a},${b},${c}`));
}
const SEG_IN = [7, 5, 2];
const SEG = segTrace(SEG_IN);
expect(SEG.at(-1).join() === '2,5,7', 'sort three run');

// while-trace / invariant / proofs: division by repeated subtraction
function divTrace(a, b) {
  const rows = [];
  let q = 0;
  let r = a;
  for (;;) {
    const test = r >= b;
    rows.push({ q, r, test });
    if (!test) break;
    r -= b;
    q += 1;
  }
  return rows;
}
const DA = 23;
const DB = 5;
const DIV = divTrace(DA, DB);
const DQ = DIV.at(-1).q;
const DR = DIV.at(-1).r;
expect(DIV.every((w) => DB * w.q + w.r === DA && w.r >= 0), 'invariant on the trace');
expect(DQ === Math.floor(DA / DB) && DR === DA % DB && DQ === 4 && DR === 3, 'division result');
for (const a of range(0, 30)) for (const b of range(1, 7)) {
  const t = divTrace(a, b).at(-1);
  expect(t.q * b + t.r === a && t.r >= 0 && t.r < b, `division ${a} by ${b}`);
}
const TF = (v) => (v ? '\\col{green}{T}' : '\\col{red}{F}');
const DIV_ROWS = DIV.map((w, i) => [String(i), String(w.q), String(w.r), TF(w.test)]);
const INV_ROWS = DIV.map((w) => [String(w.q), String(w.r), `${DB} \\cdot ${w.q} + ${w.r} = ${DB * w.q + w.r}`]);

// try-post: which postcondition pins down "a maximum"
const LISTS = [[4, 9, 2], [7, 7, 1], [3], [5, 1, 8, 8, 2], [-2, -6]];
const POSTS = [
  {
    id: 'both',
    label: '$m = a_j$ for some $j$, and $m \\ge a_i$ for every $i$',
    ok: (xs, m) => xs.includes(m) && xs.every((x) => m >= x),
    why: 'Right: $m$ must be one of the numbers, and no number may beat it. Together these say exactly "a maximum".',
  },
  {
    id: 'bound',
    label: '$m \\ge a_i$ for every $i$',
    ok: (xs, m) => xs.every((x) => m >= x),
    why: 'Too weak: an output like $m = 10^6$ is at least every number in the list, but it is not in the list.',
  },
  {
    id: 'member',
    label: '$m = a_j$ for some $j$',
    ok: (xs, m) => xs.includes(m),
    why: 'Too weak: any number from the list satisfies this, so a program that always returns $a_1$ would pass.',
  },
  {
    id: 'strict',
    label: '$m = a_j$ for some $j$, and $m > a_i$ for every $i$',
    ok: (xs, m) => xs.includes(m) && xs.every((x) => m > x),
    why: 'Impossible: $m = a_j$ and $m > a_j$ cannot both hold, so no output, not even the right one, would satisfy it.',
  },
];
const WRONG_OUT = (xs) => [...new Set([...xs, 1e6, Math.min(...xs) - 1])].filter((m) => m !== Math.max(...xs));
const POST_ANSWER = POSTS.filter((p) => LISTS.every((xs) => p.ok(xs, Math.max(...xs)) && WRONG_OUT(xs).every((m) => !p.ok(xs, m)))).map((p) => p.id);
expect(POST_ANSWER.join() === 'both', 'try-post answer');

// blanks-maint: s := 0; k := 0; while (k < n) { k := k + 1; s := s + k }
function sumLoop(n) {
  let s = 0;
  let k = 0;
  let iters = 0;
  const checks = [[k, s]];
  while (k < n) {
    k += 1;
    s += k;
    iters += 1;
    checks.push([k, s]);
  }
  return { s, k, iters, checks };
}
const BM_N = 6;
const BM = sumLoop(BM_N);
expect(BM.iters === 6 && BM.s === 21 && BM.checks.every(([k, s]) => s === tri(k)), 'summing loop');

// find-invariant: the same loop traced for n = 4
const FI_N = 4;
const FI = sumLoop(FI_N);
const FI_ROWS = FI.checks.map(([k, s]) => [String(k), String(s), `${k} \\cdot ${k + 1} / 2 = ${tri(k)}`]);
expect(FI.checks.every(([k, s]) => s === tri(k)) && FI.s === tri(FI_N), 'find-invariant trace');

// try-invariant: s := 0; i := n; while (i > 0) { s := s + i; i := i - 1 }; post s = n(n+1)/2
const CAND = [
  {
    id: 'rest',
    label: '$s + \\frac{i(i+1)}{2} = \\frac{n(n+1)}{2}$ and $i \\ge 0$',
    I: (s, i, n) => 2 * s + i * (i + 1) === n * (n + 1) && i >= 0,
    why: 'Yes. At the start $s = 0$, $i = n$. An iteration adds $i$ to $s$ and removes exactly $i$ from $\\frac{i(i+1)}{2}$. At exit $i = 0$, so $s = \\frac{n(n+1)}{2}$.',
  },
  {
    id: 'mirror',
    label: '$s = \\frac{i(i+1)}{2}$',
    I: (s, i) => 2 * s === i * (i + 1),
    why: 'False before the loop: there $s = 0$ but $i = n$, and $\\frac{n(n+1)}{2} \\ne 0$ once $n \\ge 1$.',
  },
  {
    id: 'weak',
    label: '$s \\ge 0$ and $i \\ge 0$',
    I: (s, i) => s >= 0 && i >= 0,
    why: 'True at every check, but too weak: at exit it says nothing about the value of $s$, so it cannot give the postcondition.',
  },
  {
    id: 'front',
    label: '$s = \\frac{(n-i)(n-i+1)}{2}$',
    I: (s, i, n) => 2 * s === (n - i) * (n - i + 1),
    why: 'True before the loop, but not maintained: the loop adds the big numbers $n, n - 1, \\ldots$ first, not $1, 2, \\ldots$. For $n = 3$, after one iteration $s = 3$ but the formula gives $1$.',
  },
];
function invariantWorks(I) {
  for (const n of range(0, 8)) {
    if (!I(0, n, n)) return false; // initialization
    for (const s of range(0, 40)) for (const i of range(0, 9)) {
      if (I(s, i, n) && i > 0 && !I(s + i, i - 1, n)) return false; // maintenance
      if (I(s, i, n) && !(i > 0) && s !== tri(n)) return false; // exit
    }
  }
  return true;
}
const CAND_ANSWER = CAND.filter((c) => invariantWorks(c.I)).map((c) => c.id);
expect(CAND_ANSWER.join() === 'rest', 'try-invariant answer');
expect(CAND.find((c) => c.id === 'front').I(0, 3, 3) && !CAND.find((c) => c.id === 'front').I(3, 2, 3), 'front counterexample');

// wo-invariant: s := C; i := 0; while (i < n) { i := i + 1; s := s + A*i + B }
const sgn = (v, x = '') => `${v < 0 ? '-' : '+'} ${Math.abs(v)}${x}`;
function invItem({ C0, A, B, n }) {
  const f = (i) => C0 + (A * i * (i + 1)) / 2 + B * i;
  let s = C0;
  let i = 0;
  const vals = [[0, s]];
  while (i < 10) {
    i += 1;
    s += A * i + B;
    vals.push([i, s]);
  }
  expect(vals.every(([k, v]) => v === f(k)), 'wo-invariant closed form');
  const code = ['s := ' + C0, 'i := 0', 'while (i < n)', '    i := i + 1', `    s := s + ${A}*i ${B < 0 ? '-' : '+'} ${Math.abs(B)}`].join('\n');
  const value = `${C0} + ${A}*i*(i+1)/2 ${B < 0 ? '-' : '+'} ${Math.abs(B)}*i`;
  const fTex = `${C0} + \\frac{${A}\\,i(i+1)}{2} ${sgn(B)}i`;
  return {
    prompt: `The loop below runs with a nonnegative integer $n$.\n\n\`\`\`\n${code}\n\`\`\`\n\nFind a loop invariant of the form $s = f(i)$ that holds at every check of the loop condition, and enter $f(i)$. (At exit $i = n$, so $f(n)$ is the value the loop returns.)`,
    answer: { type: 'expr', value, vars: ['i'] },
    hints: [
      `Trace it: at the checks, $(i, s)$ is ${vals.slice(0, 4).map(([k, v]) => `$(${k}, ${v})$`).join(', ')}. Iteration $i$ adds $${A}i ${sgn(B)}$.`,
      `So $s = ${C0} + \\sum_{j=1}^{i} (${A}j ${sgn(B)})$. Split the sum and use $\\sum_{j=1}^{i} j = \\frac{i(i+1)}{2}$.`,
    ],
    solution: [
      `After $i$ iterations the loop has added the terms for $j = 1, \\ldots, i$: $s = ${C0} + \\sum_{j=1}^{i} (${A}j ${sgn(B)}) = ${C0} + ${A} \\cdot \\frac{i(i+1)}{2} ${sgn(B)}i$.`,
      `**Initialization:** before the loop $i = 0$ and $s = ${C0} = f(0)$.`,
      `**Maintenance:** if $s = f(i)$ before an iteration, then $i' = i + 1$ and $s' = f(i) + ${A}(i + 1) ${sgn(B)} = ${C0} + \\frac{${A}\\,i(i+1)}{2} + ${A}(i+1) ${sgn(B)}i ${sgn(B)} = ${C0} + \\frac{${A}(i+1)(i+2)}{2} ${sgn(B)}(i+1) = f(i')$.`,
      `So the invariant is $s = ${fTex}$. The loop stops when $i = n$ (each iteration raises $i$ by one), and then $s = f(n)$; for example $f(${n}) = ${f(n)}$.`,
    ],
  };
}
const INV_FIXED = { C0: 4, A: 3, B: -2, n: 5 };
expect(invItem(INV_FIXED).answer.value === '4 + 3*i*(i+1)/2 - 2*i', 'wo-invariant fixed');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const codeAt = (s, src, x, y, o = {}) => s.code(src, { lang: 'plain', x, y, size: 30, anchor: [0, 0.5], visible: false, ...o });
const DIV_SRC = 'q := 0\nr := a\nwhile (r >= b)\n    r := r - b\n    q := q + 1';
const SUM_SRC = 's := 0\nk := 0\nwhile (k < n)\n    k := k + 1\n    s := s + k';
const proofBox = (s, y = 40) => s.proof({ y, width: 900, height: 560 - y, size: 30 });

// ---------------------------------------------------------------- lecture

export default {
  id: 'loop-invariants',
  title: 'Loop invariants',
  goals: [
    'State preconditions and postconditions for a piece of code',
    'Chain assertions through the segments of a program',
    'Trace a while loop and find an assertion that holds at every check of its condition',
    'Prove a while loop correct: initialization, maintenance, termination, and the postcondition at exit',
    'Find an invariant by generalizing the postcondition',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'pre-post',
      title: 'What "correct" means',
      scene(s) {
        const pre = note(s, 'precondition: $a$ and $b$ are integers', 60, 75, { color: C.blue });
        const code = codeAt(s, 'if (a > b)\n    t := a\n    a := b\n    b := t', 60, 235);
        const post = note(s, 'postcondition: $a \\le b$, and $a, b$ hold the same two values', 60, 400, { color: C.green, width: 460 });
        const before = tc(s, `a = ${PP_IN[0]}, \\ \\ b = ${PP_IN[1]}`, 730, 170, { color: C.blue });
        const after = tc(s, `a = ${PP_OUT[0]}, \\ \\ b = ${PP_OUT[1]}`, 730, 300, { color: C.green });
        const arrow = s.arrow(730, 200, 730, 265, { color: C.muted, width: 3, visible: false });
        const contract = s.text('correct: whenever the precondition holds before, the code finishes and the postcondition holds after', { x: 480, y: 515, size: 30, width: 820, visible: false });
        return { pre, code, post, before, after, arrow, contract };
      },
      steps: [
        {
          say: 'This snippet puts two values in order. Before you can call it correct, you have to say what it may assume and what it must deliver.',
          do: (s, o) => o.code.fadeIn({ shift: [0, 0] }),
        },
        {
          say: 'What it may assume is the precondition: here, $a${a} and $b${b} are integers. What it must deliver is the postcondition: $a \\le b${a is at most b}, with the same two values as before.',
          do: async (s, o) => {
            await o.pre.fadeIn();
            await o.post.fadeIn();
          },
        },
        {
          say: 'Run it on nine and four. The test is true, so the three assignments swap the values, and the postcondition holds: four, then nine.',
          do: async (s, o) => {
            await o.before.write();
            o.code.highlightLines([1]);
            await s.wait(500);
            o.code.highlightLines([2, 3, 4]);
            await o.arrow.draw();
            await o.after.write();
            o.code.clearHighlights();
          },
        },
        {
          say: 'That is the contract. A program is correct if, whenever the precondition holds before it runs, it finishes, and the postcondition holds afterwards.',
          do: (s, o) => o.contract.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'segments',
      title: 'Assertions between segments',
      scene(s) {
        const ys = [130, 250, 370];
        const lines = ['sort2(a, b)', 'sort2(b, c)', 'sort2(a, b)'].map((src, k) => codeAt(s, src, 60, ys[k]));
        const asserts = ['\\{\\, a \\le b \\,\\}', '\\{\\, a \\le c, \\ b \\le c \\,\\}', '\\{\\, a \\le b \\le c \\,\\}'].map((t, k) => tl(s, t, 90, ys[k] + 58, { size: 32, color: C.green }));
        const head = tc(s, 'a, \\ b, \\ c', 720, 58, { size: 32, color: C.muted });
        const vals = SEG.map((v, k) => tc(s, v.join(', \\ '), 720, k === 0 ? 108 : ys[k - 1] + 58, { size: 34, color: k === 0 ? C.blue : C.ink }));
        const chain = s.text("each segment's postcondition is the next segment's precondition", { x: 480, y: 515, size: 30, width: 820, color: C.purple, visible: false });
        return { lines, asserts, head, vals, chain };
      },
      steps: [
        {
          say: 'A longer program is checked one segment at a time. This one sorts three values with three calls that each put a pair in order.',
          do: async (s, o) => {
            await s.stagger(o.lines.map((l) => () => l.fadeIn({ shift: [0, 0] })), 250);
            await s.all(o.head.fadeIn(), o.vals[0].fadeIn());
          },
        },
        {
          say: 'After the first call, $a \\le b${a is at most b}. After the second, $c${c} is the largest, because it is at least $b${b}, which was already at least $a${a}.',
          do: async (s, o) => {
            await s.all(o.asserts[0].write(), o.vals[1].fadeIn());
            await s.all(o.asserts[1].write(), o.vals[2].fadeIn());
          },
        },
        {
          say: 'The last call orders the first two without touching $c${c}, so all three are in order. On seven, five, two, you get two, five, seven.',
          do: async (s, o) => {
            await s.all(o.asserts[2].write(), o.vals[3].fadeIn());
            await o.vals[3].recolor(C.green);
          },
        },
        {
          say: 'Each assertion does two jobs. It is the postcondition of the segment above it, and the precondition of the segment below.',
          do: async (s, o) => {
            await s.stagger(o.asserts.slice(0, 2).map((a) => () => a.indicate()), 300);
            await o.chain.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'while-trace',
      title: 'Tracing a while loop',
      scene(s) {
        const pre = note(s, 'pre: $a \\ge 0$, $b > 0$ integers', 60, 70, { color: C.blue });
        const code = codeAt(s, DIV_SRC, 60, 245);
        const t = traceTable(s, { x: 470, y: 80, cols: ['\\text{check}', 'q', 'r', `r \\ge ${DB}`], colW: [120, 80, 80, 130], rowH: 50, rows: DIV_ROWS, size: 32 });
        const inp = tl(s, `a = ${DA}, \\ \\ b = ${DB}`, 60, 420, { color: C.ink });
        const post = tc(s, `${DA} = ${DQ} \\cdot ${DB} + ${DR}, \\qquad 0 \\le ${DR} < ${DB}`, 480, 515, { size: 38, color: C.green });
        return { pre, code, t, inp, post };
      },
      steps: [
        {
          say: 'Here is division without a divide instruction: subtract $b${b} from $a${a} until what is left is smaller than $b${b}. The quotient $q${q} counts the subtractions; $r${r} is the remainder.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 0] });
            await o.pre.fadeIn();
          },
        },
        {
          say: 'A while loop checks its condition first. If the condition is true, the body runs and the loop checks again; when it is false, the loop ends.',
          do: async (s, o) => {
            o.code.highlightLines([3]);
            await s.wait(900);
            o.code.highlightLines([4, 5]);
            await s.wait(900);
            o.code.highlightLines([3]);
          },
        },
        {
          say: 'Trace it on twenty-three and five. At each check, write down $q${q} and $r${r}: twenty-three, eighteen, thirteen, eight, three.',
          do: async (s, o) => {
            await o.inp.fadeIn();
            await o.t.showHeader();
            await s.stagger(DIV_ROWS.map((_, i) => () => o.t.showRow(i)), 380);
          },
        },
        {
          say: 'At the fifth check, three is less than five, so the loop stops with $q = 4${q equals four} and $r = 3${r equals three}. And indeed, twenty-three is four fives plus three.',
          do: async (s, o) => {
            o.code.clearHighlights();
            await o.t.band(DIV_ROWS.length - 1);
            await o.post.write();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-post',
      kind: 'try',
      title: 'Pin down "a maximum"',
      say: 'A postcondition must accept every right answer and reject every wrong one.',
      prompt: 'A function gets a positive integer $n$ and a list of numbers $a_1, \\ldots, a_n$, and returns a number $m$: a maximum of the list. Which postcondition says exactly that?',
      answer: { type: 'choice', value: POST_ANSWER[0] },
      choices: POSTS.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Try each one against a wrong output: a huge number, or the first element of the list.',
      solution: [
        'The output must be **in** the list ($m = a_j$ for some $j$) and **no smaller than** anything in it ($m \\ge a_i$ for all $i$).',
        'Either half alone lets wrong outputs through: a huge number passes the bound, and any element passes membership. A strict $>$ rules out even the true maximum, since $m$ would have to beat itself.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'invariant',
      title: 'Something that never changes',
      scene(s) {
        const t = traceTable(s, { x: 210, y: 60, cols: ['q', 'r', `${DB}q + r`], colW: [90, 90, 360], rowH: 44, rows: INV_ROWS, size: 32 });
        const card = s.defCard({
          y: 405,
          width: 860,
          body: 'A **loop invariant** is an assertion about the loop variables that is true at every check of the loop condition.',
          visible: false,
        });
        const inv = tc(s, 'I: \\ \\ a = qb + r \\ \\text{ and } \\ r \\ge 0', 480, 530, { size: 36, color: C.purple });
        return { t, card, inv };
      },
      steps: [
        {
          say: 'Look at the trace again, and compute five $q${q} plus $r${r} at each check. Every row gives twenty-three.',
          do: async (s, o) => {
            await o.t.showHeader();
            await s.stagger(INV_ROWS.map((_, i) => () => o.t.showRow(i)), 380);
            await s.stagger(INV_ROWS.map((_, i) => () => o.t.colorCell(i, 2, C.green)), 150);
          },
        },
        {
          say: 'The variables change, but this relationship between them does not. An assertion that holds at every check of the condition is called a loop invariant.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'For this loop the invariant is $a = qb + r${a equals q b plus r}, with $r${r} never negative. Notice that it already looks like the postcondition, minus the part about $r < b${r less than b}.',
          do: (s, o) => o.inv.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'four-steps',
      title: 'Four steps to a correct loop',
      scene(s) {
        const items = [
          ['1. Initialization: pre ⇒ $I$ at the first check', C.blue],
          ['2. Maintenance: $I$ and condition before an iteration ⇒ $I$ after it', C.teal],
          ['3. Termination: the condition is eventually false', C.orange],
          ['4. Exit: $I$ and the negated condition ⇒ post', C.green],
        ].map(([str, color], k) => note(s, str, 60, 65 + 70 * k, { color, size: 30, width: 860 }));
        const d = s.dominoes({ x: 480, y: 420, n: 6, start: 0, label: (k) => `I_${k}`, gap: 70, size: 32, visible: false });
        return { items, d };
      },
      steps: [
        {
          say: 'Proving a loop correct takes four steps. First, initialization: the precondition and the code before the loop make the invariant true at the first check.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Second, maintenance: if the invariant and the loop condition both hold before an iteration, the invariant holds after it.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Those two are induction on the number of iterations. The first check is the base case, maintenance is the inductive step, and the invariant holds at every check.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await o.d.push(0);
            await o.d.topple(0);
          },
        },
        {
          say: 'Third, termination: the condition eventually becomes false. Fourth, at exit: the invariant together with the false condition gives the postcondition.',
          do: async (s, o) => {
            await o.items[2].fadeIn({ shift: [-16, 0] });
            await o.items[3].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'prove-init-maint',
      title: 'Proof: initialization and maintenance',
      scene(s) {
        return { p: proofBox(s) };
      },
      steps: [
        {
          say: 'Prove the division loop correct with $I${I}: $a = qb + r${a equals q b plus r} and $r \\ge 0${r at least zero}. Initialization: before the loop, $q${q} is zero and $r${r} is $a${a}, so $qb + r${q b plus r} is $a${a}, and $r${r} is not negative because $a${a} is not.',
          do: async (s, o) => {
            await o.p.add('Invariant $I$: $\\ a = qb + r$ and $r \\ge 0$.', { why: 'claim' });
            await o.p.add('Before the loop $q = 0$, $r = a$: $\\ qb + r = 0 + a = a$, and $r = a \\ge 0$.', { why: 'initialization; pre: $a \\ge 0$' });
          },
        },
        {
          say: "Maintenance: suppose the invariant and the condition hold before an iteration. Call the new values $q'${q prime} and $r'${r prime}.",
          do: async (s, o) => {
            await o.p.add('Suppose $a = qb + r$, $r \\ge 0$ and $r \\ge b$ before an iteration.', { kind: 'assume', why: '$I$ and the condition' });
            await o.p.add("The body sets $r' = r - b$ and $q' = q + 1$.", { why: 'the loop body' });
          },
        },
        {
          say: "Then $q'b + r'${q prime b plus r prime} is $(q + 1)b + r - b${q plus one, times b, plus r minus b}, which is $qb + r${q b plus r}, which is $a${a}. And $r'${r prime} is not negative, because $r${r} was at least $b${b}.",
          do: async (s, o) => {
            await o.p.add("q'b + r' = (q + 1)b + (r - b) = qb + r = a", { tex: true, why: 'algebra, then $I$' });
            await o.p.add("r' = r - b \\ge 0", { tex: true, why: 'condition $r \\ge b$' });
          },
        },
        {
          say: 'So the invariant holds after the iteration too. Notice that maintenance used the loop condition: without $r \\ge b${r at least b}, the remainder could go negative.',
          do: async (s, o) => {
            await o.p.add('So $I$ holds after the iteration.', { kind: 'conclude', why: 'maintenance' });
            await o.p.highlight(-2, 'yellow');
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-maint',
      kind: 'blanks',
      title: 'Maintain the sum',
      say: 'Track the new values carefully: this loop raises k before it adds it.',
      prompt: `The loop below has precondition $n \\ge 0$ and invariant $s = \\frac{k(k+1)}{2}$ and $k \\le n$.\n\n\`\`\`\n${SUM_SRC}\n\`\`\`\n\nWrite $k'$ and $s'$ for the values after one iteration. Fill in the maintenance step, then the result of a run.`,
      lines: [
        ["k' = k + 1, \\qquad s' = s + {}", { id: 'add', chips: ['(k + 1)', 'k', '(k + 2)'], answer: '(k + 1)', hint: "The body adds the **new** value $k'$, which is $k + 1$." }],
        [
          {
            tex: "s' = \\frac{k(k+1)}{2} + (k + 1) = \\frac{(k+1)(\\blank{f})}{2}",
            blanks: { f: { chips: ['k + 2', 'k', 'k + 1'], answer: 'k + 2', hint: 'Factor out $k + 1$: $\\frac{k(k+1) + 2(k+1)}{2}$.' } },
          },
        ],
        ['\\text{at exit: } k = {}', { id: 'exit', chips: ['n', 'n - 1', 'n + 1'], answer: 'n', hint: 'The condition $k < n$ is false and the invariant says $k \\le n$.' }],
        [`\\text{for } n = ${BM_N}: \\ \\text{iterations} = `, { id: 'iters', answer: { type: 'number', value: String(BM.iters) } }, ',\\ \\ s = ', { id: 'sval', answer: { type: 'number', value: String(BM.s) }, hint: `$s = \\frac{${BM_N} \\cdot ${BM_N + 1}}{2}$.` }],
      ],
      solution: [
        "The body first sets $k' = k + 1$, then adds that new value: $s' = s + (k + 1)$.",
        "With the invariant, $s' = \\frac{k(k+1)}{2} + (k+1) = \\frac{(k+1)(k+2)}{2} = \\frac{k'(k'+1)}{2}$, so the invariant holds again (and $k' \\le n$ because $k < n$ before the iteration).",
        `At exit $k < n$ is false and $k \\le n$, so $k = n$ and $s = \\frac{n(n+1)}{2}$. For $n = ${BM_N}$ the loop runs ${BM.iters} times and returns $${BM.s}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'prove-term-exit',
      title: 'Proof: termination and exit',
      scene(s) {
        const p = proofBox(s);
        return { p };
      },
      steps: [
        {
          say: 'Termination. Each iteration lowers $r${r} by $b${b}, which is at least one, and the invariant keeps $r${r} at zero or above.',
          do: (s, o) => o.p.add('Each iteration lowers $r$ by $b \\ge 1$, and $r \\ge 0$ at every check.', { why: 'pre: $b > 0$; $I$' }),
        },
        {
          say: 'A nonnegative integer cannot keep dropping forever, so the condition eventually fails. In fact, the loop runs at most $a${a} times.',
          do: (s, o) => o.p.add('A nonnegative integer cannot decrease forever, so $r \\ge b$ eventually fails.', { why: 'termination' }),
        },
        {
          say: 'Exit. When the loop stops, the condition is false, so $r < b${r is less than b}. Together with the invariant, that is exactly the postcondition.',
          do: async (s, o) => {
            await o.p.add('At exit $r \\ge b$ is false, so $r < b$.', { why: 'negated condition' });
            await o.p.add('With $I$: $\\ a = qb + r$ and $0 \\le r < b$.', { kind: 'conclude', why: 'postcondition' });
          },
        },
        {
          say: 'All four steps are done, so the loop is correct: it always stops, with the right quotient and remainder.',
          do: (s, o) => o.p.qed(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'find-invariant',
      title: 'Finding an invariant',
      scene(s) {
        const code = codeAt(s, SUM_SRC, 60, 170);
        const post = tl(s, '\\text{post: } s = \\frac{n(n+1)}{2}', 60, 355, { color: C.green });
        const inv = tl(s, 'I: \\ s = \\frac{k(k+1)}{2}, \\ \\ k \\le n', 60, 455, { color: C.purple });
        const t = traceTable(s, { x: 470, y: 70, cols: ['k', 's', 'k(k+1)/2'], colW: [70, 70, 230], rowH: 54, rows: FI_ROWS, size: 32 });
        const nlab = note(s, `$n = ${FI_N}$`, 470, 395);
        const weak = tl(s, 's \\ge 0: \\ \\text{true, too weak}', 520, 460, { size: 32, color: C.yellow });
        const fals = tl(s, 's = n(n+1)/2: \\ \\text{false at start}', 425, 528, { size: 30, color: C.yellow });
        return { code, post, inv, t, nlab, weak, fals };
      },
      steps: [
        {
          say: 'Where do invariants come from? Start from the postcondition. This loop should return $\\frac{n(n+1)}{2}${n times n plus one, over two}.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 0] });
            await o.post.write();
          },
        },
        {
          say: 'The loop builds that sum one step at a time, so after $k${k} iterations it should hold the same formula with $k${k} in place of $n${n}. Replace the constant by the loop variable.',
          do: async (s, o) => {
            await o.inv.write();
          },
        },
        {
          say: 'Test the guess on a trace with $n = 4${n equals four}. At every check, $s${s} matches the formula, and at exit $k${k} is $n${n}, which turns the invariant into the postcondition.',
          do: async (s, o) => {
            await o.nlab.fadeIn();
            await o.t.showHeader();
            await s.stagger(FI_ROWS.map((_, i) => () => o.t.showRow(i)), 350);
          },
        },
        {
          say: 'Two tempting candidates fail. $s \\ge 0${s at least zero} is true at every check but says nothing useful at exit, and the postcondition itself is false before the loop starts.',
          do: async (s, o) => {
            await o.weak.write();
            await o.fals.write();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-invariant',
      kind: 'try',
      title: 'Pick the invariant',
      say: 'Test each candidate three ways: at the start, across one iteration, and at exit.',
      prompt: 'This loop runs with a nonnegative integer $n$ and should end with $s = \\frac{n(n+1)}{2}$.\n\n```\ns := 0\ni := n\nwhile (i > 0)\n    s := s + i\n    i := i - 1\n```\n\nWhich assertion is a loop invariant strong enough to prove that postcondition?',
      answer: { type: 'choice', value: CAND_ANSWER[0] },
      choices: CAND.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'This loop adds $n$, then $n - 1$, and so on. After a few iterations, how much of the total is still missing?',
      solution: [
        'The loop adds the numbers from the top down. At any check it has added $n, n - 1, \\ldots, i + 1$, and what is still missing is $1 + 2 + \\cdots + i = \\frac{i(i+1)}{2}$. So $s + \\frac{i(i+1)}{2} = \\frac{n(n+1)}{2}$.',
        'Initialization: $s = 0$ and $i = n$. Maintenance: $s$ grows by $i$, while $\\frac{i(i+1)}{2}$ becomes $\\frac{(i-1)i}{2}$, which is $i$ less. Exit: $i > 0$ is false and $i \\ge 0$, so $i = 0$ and $s = \\frac{n(n+1)}{2}$.',
        'The other candidates fail at one of the three tests: false at the start, not maintained, or too weak at exit.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-invariant',
      kind: 'workout',
      title: 'Find the invariant',
      say: 'Grab paper. Trace a few iterations first, then look for the pattern.',
      ...invItem(INV_FIXED),
      generate(rand) {
        const d = { C0: rand.int(0, 9), A: rand.int(1, 5), B: rand.pick([-1, 1]) * rand.int(1, 6), n: rand.int(4, 8) };
        return invItem(d);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-invariant',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words why the four steps are enough.',
      prompt: 'Using the division loop ($q := 0$, $r := a$, while $r \\ge b$: $r := r - b$, $q := q + 1$) as the example, explain why initialization, maintenance, termination and the exit step together prove the loop correct. Also explain why $r \\ge 0$ on its own would not be a good enough invariant.',
      points: [
        'Initialization and maintenance are an induction on the number of iterations: the invariant holds at every check of the condition.',
        'Termination guarantees there is a last check, where the condition is false ($r < b$).',
        'At that check both the invariant and the negated condition hold, and together they give the postcondition $a = qb + r$, $0 \\le r < b$.',
        'An invariant must be strong enough: $r \\ge 0$ is true throughout but says nothing about $a = qb + r$, so the exit step could not reach the postcondition.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Correct: if the precondition holds before, the code finishes and the postcondition holds after.', 110),
          recapItem(s, '• A loop invariant is true at every check of the loop condition.', 215),
          recapItem(s, '• Prove: initialization, maintenance, termination, and invariant + negated condition ⇒ postcondition.', 320),
          recapItem(s, '• To find an invariant, put the loop variable in place of the constant in the postcondition.', 435),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A program is correct when the precondition before guarantees that it finishes with the postcondition after.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A loop invariant is an assertion that holds at every check of the loop condition.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The proof has four steps: initialization, maintenance, termination, and the exit step, where the invariant and the false condition give the postcondition.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And a good invariant usually comes from the postcondition, with the loop variable in place of the constant. Next time: definitions that refer to themselves.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
