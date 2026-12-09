/**
 * Lecture 50 · Repetition, multisets and balls in bins (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   scramble        rearrangements of ERROR: tag the R's, 5! tagged strings collapse in groups of 3!, 120 / 6 = 20
 *   positions       strings with three A's, two C's, two G's, one T: choose positions letter by letter; n!/(n₁!⋯n_k!)
 *   groups          ten distinct jobs to servers A, B, C (4, 3, 3): the server string is an arrangement; 10!/(4!3!3!)
 *   try-scramble    arrangements of SUCCESS (repeat factors multiply; forgetting one; adding them)
 *   multisets       sets ignore repeats, multisets keep them and ignore order; an order of five VMs from three sizes
 *   stars-bars      the code word of an order: stars per machine, bars between sizes; C(7, 2); C(n + k − 1, k − 1)
 *   equations       a + b + c = 9 as memory splits: C(11, 2); lower bounds a ≥ 3, b ≥ 1 handed out first: C(7, 2)
 *   blanks-stars    decode a code word, count solutions with and without lower bounds, how many bars
 *   bins            n balls in m numbered bins: identical vs distinct (the trap), the six-cell table
 *   wo-bins         a balls-in-bins scenario: name the ball type and the limit, then count (generate)
 *   upper-bounds    capacities via complement, De Morgan and inclusion–exclusion, each bad case a lower bound
 *   wo-bounded      identical jobs on runners with one or two capacities (generate)
 *   explain-counting  why the repetition formula and stars and bars work, and how to pick a bins formula
 *   recap           the counts, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- counting (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`more-counting data check failed: ${msg}`);
}
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
/** C(n, k), 0 outside 0 ≤ k ≤ n. */
function choose(n, k) {
  if (k < 0 || n < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
const perm = (m, n) => fact(m) / fact(m - n);
const multinomial = (counts) => fact(counts.reduce((a, b) => a + b, 0)) / counts.reduce((p, c) => p * fact(c), 1);
/** Counts of each symbol in a word, in order of first appearance. */
function letterCounts(word) {
  const m = new Map();
  for (const ch of word) m.set(ch, (m.get(ch) ?? 0) + 1);
  return m;
}
/** Brute force: the number of distinct strings that rearrange word (backtracking over remaining counts). */
function distinctArrangements(word) {
  const counts = [...letterCounts(word).values()];
  const go = (left) => {
    if (left === 0) return 1;
    let total = 0;
    for (let i = 0; i < counts.length; i++) {
      if (!counts[i]) continue;
      counts[i]--;
      total += go(left - 1);
      counts[i]++;
    }
    return total;
  };
  return go(word.length);
}
/** Brute force: tuples (x_1..x_k) of nonnegative integers with sum n, lo[i] ≤ x_i ≤ hi[i]. */
function countSolutions(n, k, { lo = [], hi = [] } = {}) {
  const go = (i, left) => {
    if (i === k - 1) return left >= (lo[i] ?? 0) && left <= (hi[i] ?? Infinity) ? 1 : 0;
    let total = 0;
    for (let x = lo[i] ?? 0; x <= Math.min(left, hi[i] ?? Infinity); x++) total += go(i + 1, left - x);
    return total;
  };
  return go(0, n);
}
const multisets = (n, k) => choose(n + k - 1, k - 1);
/** Brute force over all m^n maps from n balls to m bins; identical balls count only the occupancy vector. */
function bruteBins(n, m, identical, limit) {
  const seen = new Set();
  let count = 0;
  for (let code = 0; code < m ** n; code++) {
    const bins = Array.from({ length: n }, (_, i) => Math.floor(code / m ** i) % m);
    const occ = Array.from({ length: m }, (_, b) => bins.filter((x) => x === b).length);
    if (limit === 'one' && occ.some((c) => c > 1)) continue;
    if (limit === 'equal' && occ.some((c) => c !== n / m)) continue;
    if (identical) seen.add(occ.join(','));
    else count++;
  }
  return identical ? seen.size : count;
}

// scramble: ERROR
const ERR = 'ERROR';
const ERR_R = [...ERR].filter((c) => c === 'R').length;
const ERR_COUNT = distinctArrangements(ERR);
expect(fact(ERR.length) / fact(ERR_R) === ERR_COUNT && ERR_COUNT === 20, 'ERROR has 20 arrangements');
const PERMS3 = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
expect(PERMS3.length === fact(ERR_R), 'six tag orders');
/** ERROR with its R's tagged in the order p. */
const tagged = (p) => {
  let r = 0;
  return [...ERR].map((c) => (c === 'R' ? `\\mathrm{R}_{${p[r++]}}` : `\\mathrm{${c}}`)).join('\\,');
};

// positions: three A's, two C's, two G's, one T
const DNA = 'ACGATCAG';
const DNA_COUNTS = [...letterCounts('AAACCGGT').values()];
expect(DNA_COUNTS.join() === '3,2,2,1', 'DNA counts');
expect([...letterCounts(DNA)].every(([ch, c]) => c === DNA_COUNTS['ACGT'.indexOf(ch)]), 'example read has the counts');
const DNA_STEPS = [choose(8, 3), choose(5, 2), choose(3, 2), choose(1, 1)];
const DNA_COUNT = DNA_STEPS.reduce((a, b) => a * b, 1);
expect(DNA_COUNT === multinomial(DNA_COUNTS) && DNA_COUNT === distinctArrangements('AAACCGGT') && DNA_COUNT === 1680, 'DNA count');
const DNA_COLOR = { A: 'blue', C: 'green', G: 'purple', T: 'orange' };
const DNA_BINOMS = '\\binom{8}{3}\\binom{5}{2}\\binom{3}{2}\\binom{1}{1}';
const DNA_FAC =
  '= \\frac{8!}{3!\\,\\col{red}{5!}} \\cdot \\frac{\\col{red}{5!}}{2!\\,\\col{orange}{3!}} \\cdot \\frac{\\col{orange}{3!}}{2!\\,\\col{purple}{1!}} \\cdot \\frac{\\col{purple}{1!}}{1!\\,0!} = \\frac{8!}{3!\\,2!\\,2!\\,1!}';

// groups: ten jobs, servers A (4), B (3), C (3)
const JOB_SERVER = 'ABACBACBCA';
const JOB_SIZES = [4, 3, 3];
expect(['A', 'B', 'C'].every((x, i) => [...JOB_SERVER].filter((c) => c === x).length === JOB_SIZES[i]), 'job string sizes');
const JOB_COUNT = multinomial(JOB_SIZES);
const JOB_ALT = [choose(10, 4), choose(6, 3), choose(3, 3)];
expect(JOB_COUNT === JOB_ALT.reduce((a, b) => a * b, 1) && JOB_COUNT === 4200, 'job count');
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (n) => [...String(n)].map((d) => SUB[d]).join('');
const SRV_COLOR = { A: 'blue', B: 'green', C: 'orange' };

// try-scramble: SUCCESS
const SUCC = 'SUCCESS';
const SUCC_COUNT = distinctArrangements(SUCC);
expect(SUCC_COUNT === fact(7) / (fact(3) * fact(2)) && SUCC_COUNT === 420, 'SUCCESS count');
const SUCC_CHOICES = [
  { id: 'a', n: fact(7), why: 'That is $7!$, which treats all seven letters as different. Swapping two S\'s or the two C\'s gives the same string, so $7!$ counts each string several times.' },
  { id: 'b', n: fact(7) / fact(3), why: 'Dividing by $3!$ handles the three S\'s, but the two C\'s repeat too: divide by $2!$ as well.' },
  { id: 'c', n: SUCC_COUNT, why: 'Right: $\\frac{7!}{3!\\,2!} = \\frac{5040}{12} = 420$.' },
  { id: 'd', n: fact(7) / (fact(3) + fact(2)), why: 'The repeat factors multiply, they do not add: the S\'s and the C\'s can be reordered independently, giving $3! \\cdot 2! = 12$ tagged copies of each string.' },
];
expect(new Set(SUCC_CHOICES.map((c) => c.n)).size === 4 && SUCC_CHOICES.every((c) => Number.isInteger(c.n)), 'distinct choices');

// stars-bars: five VMs from three sizes
const code = (xs) => xs.flatMap((x, i) => [...(i ? ['|'] : []), ...Array(x).fill('★')]);
const VM1 = [2, 0, 3];
const VM2 = [1, 3, 1];
const VM_N = 5;
const VM_COUNT = multisets(VM_N, 3);
expect(VM_COUNT === countSolutions(VM_N, 3) && VM_COUNT === choose(7, 2) && VM_COUNT === 21, 'VM count');
const barsAt = (xs) => code(xs).flatMap((c, i) => (c === '|' ? [i] : []));

// equations: a + b + c = 9; then a ≥ 3, b ≥ 1
const MEM = 9;
const MEM_ALL = multisets(MEM, 3);
expect(MEM_ALL === countSolutions(MEM, 3) && MEM_ALL === 55, 'memory splits');
const MEM_LO = [3, 1, 0];
const MEM_REST = MEM - MEM_LO.reduce((a, b) => a + b, 0);
const MEM_BOUND = multisets(MEM_REST, 3);
expect(MEM_BOUND === countSolutions(MEM, 3, { lo: MEM_LO }) && MEM_BOUND === 21, 'memory splits with lower bounds');

// blanks-stars
const BL_CODE = [1, 3, 0, 2];
const BL_N = 6;
const BL_ALL = multisets(BL_N, 4);
const BL_POS = multisets(BL_N - 4, 4);
expect(BL_ALL === countSolutions(BL_N, 4) && BL_POS === countSolutions(BL_N, 4, { lo: [1, 1, 1, 1] }), 'blanks counts');
expect(BL_CODE.reduce((a, b) => a + b, 0) === BL_N, 'blanks code word uses n stars');
const codeTex = (xs) => code(xs).map((c) => (c === '|' ? '\\mid' : '\\star')).join('\\,');

// bins: the small example and the table
const BIN_ID = bruteBins(3, 2, true, 'none');
const BIN_DI = bruteBins(3, 2, false, 'none');
expect(BIN_ID === 4 && BIN_DI === 8, 'three requests, two servers');
const BIN_FORMULA = {
  'id-none': (n, m) => choose(n + m - 1, m - 1),
  'id-one': (n, m) => choose(m, n),
  'id-equal': () => 1,
  'di-none': (n, m) => m ** n,
  'di-one': (n, m) => perm(m, n),
  'di-equal': (n, m) => fact(n) / fact(n / m) ** m,
};
for (let n = 1; n <= 5; n++) {
  for (let m = 1; m <= 4; m++) {
    for (const [key, f] of Object.entries(BIN_FORMULA)) {
      const [ball, limit] = key.split('-');
      if (limit === 'one' && m < n) continue;
      if (limit === 'equal' && n % m) continue;
      expect(f(n, m) === bruteBins(n, m, ball === 'id', limit), `bins ${key} n=${n} m=${m}`);
    }
  }
}
const COL_X = [340, 575, 800];
const ROW_Y = { head: 250, id: 345, di: 460 };
const TABLE = {
  id: ['\\binom{n + m - 1}{m - 1}', '\\binom{m}{n}', '1'],
  di: ['m^n', 'P(m, n)', '\\dfrac{n!}{\\left((n/m)!\\right)^m}'],
};

// wo-bins: scenarios
const BIN_CASES = {
  spread: {
    key: 'id-none',
    prompt: ({ n, m }) => `${n} identical read requests are spread over ${m} replica servers, and only the number each server receives matters. How many ways can the requests be spread?`,
    balls: 'requests',
    bins: 'servers',
    kind: 'identical',
    limit: 'there is no limit per server',
    tex: ({ n, m }) => `\\binom{${n} + ${m} - 1}{${m} - 1} = \\binom{${n + m - 1}}{${m - 1}}`,
    why: 'Only the counts matter, so this is stars and bars.',
  },
  store: {
    key: 'di-none',
    prompt: ({ n, m }) => `${n} different files are each saved on one of ${m} disks, with no limit on how many files a disk holds. How many ways can the files be placed?`,
    balls: 'files',
    bins: 'disks',
    kind: 'distinct',
    limit: 'there is no limit per disk',
    tex: ({ n, m }) => `${m}^{${n}}`,
    why: 'Each file independently picks one of the disks, so the product rule applies once per file.',
  },
  cores: {
    key: 'di-one',
    prompt: ({ n, m }) => `${n} different processes each get a core of their own on a machine with ${m} cores; no two processes share a core. How many ways can the processes be placed?`,
    balls: 'processes',
    bins: 'cores',
    kind: 'distinct',
    limit: 'each core holds at most one',
    tex: ({ n, m }) => `P(${m}, ${n}) = \\frac{${m}!}{${m - n}!}`,
    why: 'The first process has every core to choose from, the next one fewer, and so on: a one-to-one assignment.',
  },
  keys: {
    key: 'id-one',
    prompt: ({ n, m }) => `${n} identical license keys are handed to ${m} lab computers, at most one key per computer. How many ways can the keys be handed out?`,
    balls: 'keys',
    bins: 'computers',
    kind: 'identical',
    limit: 'each computer gets at most one',
    tex: ({ n, m }) => `\\binom{${m}}{${n}}`,
    why: 'An outcome is just the set of computers that get a key.',
  },
  testers: {
    key: 'di-equal',
    prompt: ({ n, m }) => `${n} different test cases are split evenly among ${m} named testers. How many ways can the test cases be split?`,
    balls: 'test cases',
    bins: 'testers',
    kind: 'distinct',
    limit: 'every tester gets the same number',
    tex: ({ n, m }) => `\\frac{${n}!}{(${n / m}!)^{${m}}}`,
    why: 'Write each test case\'s tester under it: the result is a string with equal numbers of each tester\'s name.',
  },
};

function binsItem({ kind, n, m }) {
  const c = BIN_CASES[kind];
  const value = BIN_FORMULA[c.key](n, m);
  expect(Number.isInteger(value) && value > 0, `bins item ${kind}`);
  if (m ** n <= 20000) expect(value === bruteBins(n, m, c.kind === 'identical', c.key.split('-')[1]), `bins item ${kind} brute`);
  return {
    prompt: c.prompt({ n, m }),
    answer: { type: 'number', value },
    hints: [
      `Name the balls and the bins: the balls are the ${c.balls} and the bins are the ${c.bins}. Can the balls be told apart, and how many can a bin hold?`,
      `The balls are ${c.kind} and ${c.limit}. ${c.why}`,
    ],
    solution: [
      `Balls: the ${n} ${c.balls}, ${c.kind}. Bins: the ${m} ${c.bins}, and ${c.limit}.`,
      `${c.why} The count is $${c.tex({ n, m })} = ${value}$.`,
    ],
  };
}
const BINS_FIXED = { kind: 'testers', n: 6, m: 3 };

// upper-bounds: 10 identical requests, 4 servers, A ≤ 2, B ≤ 3
const UB = { n: 10, k: 4, u1: 2, u2: 3 };
/** Inclusion–exclusion for at most u1 in bin 1 and (optionally) at most u2 in bin 2. */
function bounded({ n, k, u1, u2 }) {
  const total = multisets(n, k);
  const b1 = n - (u1 + 1) >= 0 ? multisets(n - (u1 + 1), k) : 0;
  const b2 = u2 == null ? 0 : n - (u2 + 1) >= 0 ? multisets(n - (u2 + 1), k) : 0;
  const both = u2 == null ? 0 : n - (u1 + 1) - (u2 + 1) >= 0 ? multisets(n - (u1 + 1) - (u2 + 1), k) : 0;
  const answer = total - (b1 + b2 - both);
  expect(answer === countSolutions(n, k, { hi: [u1, u2 ?? Infinity] }), `bounded ${n} ${k} ${u1} ${u2}`);
  return { total, b1, b2, both, answer };
}
const UB_R = bounded(UB);
expect(UB_R.total === 286 && UB_R.b1 === 120 && UB_R.b2 === 84 && UB_R.both === 20 && UB_R.answer === 102, 'upper-bounds numbers');

function boundedItem({ n, k, u1, u2 }) {
  const r = bounded({ n, k, u1, u2 });
  const two = u2 != null;
  const bt = (rest) => `\\binom{${rest + k - 1}}{${k - 1}}`;
  const r1 = n - (u1 + 1);
  const r2 = two ? n - (u2 + 1) : null;
  const r12 = two ? n - (u1 + 1) - (u2 + 1) : null;
  const caseLine = (who, need, rest, val) =>
    rest >= 0
      ? `${who} gets at least $${need}$: hand those out first and spread the other $${rest}$: $${bt(rest)} = ${val}$.`
      : `${who} cannot get $${need}$ or more, since there are only $${n}$ jobs: $0$ ways.`;
  return {
    prompt: `A build farm runs ${n} identical nightly jobs on ${k} runners, numbered 1 to ${k}. Runner 1 can take at most ${u1} jobs${two ? ` and runner 2 at most ${u2}` : ''}; the other runners have no limit. How many ways can the jobs be distributed?`,
    answer: { type: 'number', value: r.answer },
    hints: [
      `Count every distribution with stars and bars, then subtract the ones that break ${two ? 'a limit' : 'the limit'}.`,
      `Breaking runner 1's limit means it gets at least $${u1 + 1}$ jobs: hand those out first.${two ? ' Both limits can break at once, so use inclusion–exclusion.' : ''}`,
    ],
    solution: [
      `With no limits: $${bt(n)} = ${r.total}$ distributions.`,
      caseLine('Runner 1', u1 + 1, r1, r.b1),
      ...(two
        ? [
            caseLine('Runner 2', u2 + 1, r2, r.b2),
            r12 >= 0
              ? `Both at once: hand out $${u1 + 1} + ${u2 + 1}$ first and spread the other $${r12}$: $${bt(r12)} = ${r.both}$.`
              : `Both at once would need $${u1 + 1 + u2 + 1}$ jobs, more than $${n}$: $0$ ways.`,
            `By inclusion–exclusion: $${r.total} - (${r.b1} + ${r.b2} - ${r.both}) = ${r.answer}$.`,
          ]
        : [`So $${r.total} - ${r.b1} = ${r.answer}$ distributions respect the limit.`]),
    ],
  };
}
const BOUNDED_FIXED = { n: 8, k: 3, u1: 2, u2: 4 };
expect(bounded(BOUNDED_FIXED).answer === 15, 'bounded fixed');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const label = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [1, 0.5], visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const fadeAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeIn({ shift: [0, 0] })));

// ---------------------------------------------------------------- lecture

export default {
  id: 'more-counting',
  title: 'Repetition, multisets and balls in bins',
  goals: [
    'Count the arrangements of a string with repeated symbols, and split distinct objects into named groups of given sizes',
    'Tell a multiset from a set, and count multisets with stars and bars',
    'Count the whole-number solutions of $x_1 + \\dots + x_k = n$, with lower bounds',
    'Pick the right balls-in-bins count, and handle upper limits with the complement and inclusion–exclusion',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'scramble',
      title: 'Rearranging letters that repeat',
      scene(s) {
        const q = s.text('How many different strings use each letter of $\\mathrm{ERROR}$ once?', { x: 480, y: 60, size: 32, visible: false });
        const naive = tc(s, `${ERR.length}! = ${fact(ERR.length)} \\text{ orders, if all five letters were different}`, 480, 130, { size: 32, color: C.muted });
        const rows = PERMS3.map((p, i) => tc(s, tagged(p), 250, 205 + 52 * i, { size: 32 }));
        const arrow = s.arrow(400, 335, 540, 335, { color: C.muted, width: 3, visible: false });
        const plain = tc(s, '\\mathrm{ERROR}', 690, 335, { size: 44, color: C.green });
        const f = tc(s, `\\frac{${ERR.length}!}{${ERR_R}!} = \\frac{${fact(ERR.length)}}{${fact(ERR_R)}} = ${ERR_COUNT}`, 690, 470, { size: 40, color: C.green });
        return { q, naive, rows, arrow, plain, f };
      },
      steps: [
        {
          say: 'This lecture goes past the CSE 2400 schedule, into counting with repetition. How many different strings can you make from the letters of the word error? If all five letters were different, the answer would be $5! = 120${five factorial, one hundred twenty}.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await o.naive.write();
          },
        },
        {
          say: 'Tag the three R\'s so you can tell them apart. These six tagged strings are all different, yet erasing the tags turns every one of them into the same plain word.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r) => () => r.fadeIn({ shift: [0, 0] })), 200);
            await o.arrow.draw({ duration: 400 });
            await o.plain.write();
          },
        },
        {
          say: 'Every plain string comes from exactly $3! = 6${three factorial, six} tagged strings, one for each order of the R\'s. So the one hundred twenty tagged strings fall into groups of six, and there are $120 / 6 = 20${one hundred twenty over six, twenty} plain ones.',
          do: (s, o) => o.f.write(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'positions',
      title: 'Choose the positions, one letter at a time',
      scene(s) {
        const t = s.tape({ x: 480, y: 95, cells: Array(DNA.length).fill(''), cell: 64, size: 34, ends: false, visible: false });
        const prod = tc(s, '\\binom{8}{3}', 480, 205, { size: 38 });
        const fac = tc(s, DNA_FAC, 480, 305, { size: 32 });
        const card = s.defCard({
          y: 455,
          width: 860,
          kind: 'theorem',
          title: 'Arrangements with repetition',
          body: 'A string of length $n$ with $n_1, n_2, \\dots, n_k$ copies of its $k$ symbols has $n!/(n_1!\\,n_2!\\cdots n_k!)$ distinct arrangements.',
          visible: false,
        });
        return { t, prod, fac, card };
      },
      steps: [
        {
          say: 'A bigger case: strings of length eight with three A\'s, two C\'s, two G\'s and one T, like a short DNA read. Build one by placing letters, starting with the A\'s: choose their three positions in $\\binom{8}{3}${eight choose three} ways.',
          do: async (s, o) => {
            await o.t.fadeIn({ shift: [0, 0] });
            await s.all(...[...DNA].flatMap((ch, i) => (ch === 'A' ? [o.t.write(i, 'A', { color: DNA_COLOR.A })] : [])), o.prod.write());
          },
        },
        {
          say: 'Five positions remain. The C\'s take two of them, the G\'s take two of the last three, and the T takes the one left over.',
          do: async (s, o) => {
            for (const L of ['C', 'G', 'T']) {
              await s.all(...[...DNA].flatMap((ch, i) => (ch === L ? [o.t.write(i, L, { color: DNA_COLOR[L] })] : [])));
              await s.wait(250);
            }
            await o.prod.swap(DNA_BINOMS);
          },
        },
        {
          say: 'By the product rule that is $56 \\cdot 10 \\cdot 3 \\cdot 1 = 1680${fifty-six times ten times three times one, which is sixteen eighty}. With factorials, each leftover count cancels, leaving $\\frac{8!}{3!\\,2!\\,2!\\,1!}${eight factorial over three factorial, two factorial, two factorial and one factorial}.',
          do: async (s, o) => {
            await o.prod.swap(`${DNA_BINOMS} = ${DNA_STEPS.join(' \\cdot ')} = ${DNA_COUNT}`);
            await o.fac.write({ duration: 1600 });
          },
        },
        {
          say: 'The same steps work for any string: $n${n} symbols with $n_1${n one} copies of the first kind through $n_k${n k} copies of the last have $\\frac{n!}{n_1!\\,n_2! \\cdots n_k!}${n factorial over n one factorial, n two factorial, and so on through n k factorial} arrangements.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'groups',
      title: 'Distinct objects into named groups',
      scene(s) {
        const spec = tc(s, '\\text{server } A\\text{: 4 jobs}, \\quad B\\text{: 3}, \\quad C\\text{: 3}', 480, 60, { size: 34 });
        const jobs = s.tape({ x: 500, y: 160, cells: JOB_SERVER.split('').map((_, i) => `j${sub(i + 1)}`), cell: 62, size: 30, ends: false, visible: false });
        const srv = s.tape({ x: 500, y: 240, cells: Array(JOB_SERVER.length).fill(''), cell: 62, size: 30, ends: false, visible: false });
        const jl = label(s, 'job', 175, 160);
        const sl = label(s, 'server', 175, 240);
        const f = tc(s, `\\frac{10!}{4!\\,3!\\,3!} = ${JOB_COUNT}`, 480, 365, { size: 40, color: C.green });
        const alt = tc(s, `\\binom{10}{4}\\binom{6}{3}\\binom{3}{3} = ${JOB_ALT.join(' \\cdot ')} = ${JOB_COUNT}`, 480, 485, { size: 34 });
        return { spec, jobs, srv, jl, sl, f, alt };
      },
      steps: [
        {
          say: 'The same count splits distinct objects into named groups. Ten different jobs go to three servers: four to server A, three to B and three to C.',
          do: async (s, o) => {
            await o.spec.write();
            await fadeAll(s, [o.jobs, o.jl]);
          },
        },
        {
          say: 'Record an assignment by writing each job\'s server under it. That gives a string with four A\'s, three B\'s and three C\'s, and each such string is exactly one assignment.',
          do: async (s, o) => {
            await fadeAll(s, [o.srv, o.sl]);
            await s.stagger([...JOB_SERVER].map((c, i) => () => o.srv.write(i, c, { color: SRV_COLOR[c] })), 150);
          },
        },
        {
          say: 'So the assignments are the arrangements of that string: $\\frac{10!}{4!\\,3!\\,3!} = 4200${ten factorial over four factorial, three factorial and three factorial, which is forty-two hundred}.',
          do: (s, o) => o.f.write(),
        },
        {
          say: 'Or choose server A\'s four jobs, then B\'s three from the six left, and C takes the rest. The product gives the same forty-two hundred.',
          do: (s, o) => o.alt.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-scramble',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Count the copies of each letter before you divide.',
      prompt: 'A test generator lists every distinct arrangement of the letters of $\\mathrm{SUCCESS}$, each string once. How many strings does it list?',
      answer: { type: 'choice', value: 'c' },
      choices: SUCC_CHOICES.map((c) => ({ id: c.id, label: `$${c.n}$`, why: c.why })),
      hint: 'Seven letters in all. How many S\'s, and how many C\'s?',
      solution: [
        '$\\mathrm{SUCCESS}$ has seven letters: three S, two C, one U and one E.',
        `The repetition formula gives $\\frac{7!}{3!\\,2!\\,1!\\,1!} = \\frac{5040}{12} = ${SUCC_COUNT}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'multisets',
      title: 'When repeats count but order does not',
      scene(s) {
        const sets = tl(s, '\\text{as sets:} \\quad \\{2, 2, 3\\} = \\{2, 3\\}', 130, 60);
        const ms1 = tl(s, '\\text{as multisets:} \\quad \\{2, 2, 3\\} \\ne \\{2, 3\\}', 130, 125, { color: C.blue });
        const ms2 = tl(s, '\\phantom{\\text{as multisets:}} \\quad \\{2, 2, 3\\} = \\{3, 2, 2\\}', 130, 185, { color: C.blue });
        const card = s.defCard({
          y: 315,
          width: 860,
          body: 'A **multiset** is a collection in which an element may appear more than once. Order does not matter: two multisets are equal when each element appears the same number of times in both.',
          visible: false,
        });
        const ex = tc(s, '\\{\\mathrm{s}, \\mathrm{s}, \\mathrm{l}, \\mathrm{l}, \\mathrm{l}\\} \\;\\longleftrightarrow\\; (s, m, l) = (2, 0, 3)', 480, 455, { size: 34 });
        const eq = tc(s, 's + m + l = 5, \\quad s, m, l \\ge 0', 480, 530, { size: 34, color: C.green });
        return { sets, ms1, ms2, card, ex, eq };
      },
      steps: [
        {
          say: 'A set ignores repeats: writing $2${two} twice changes nothing, so as sets, $\\{2, 2, 3\\}${two, two, three} and $\\{2, 3\\}${two, three} are equal.',
          do: (s, o) => o.sets.write(),
        },
        {
          say: 'A multiset keeps the repeats but still ignores order. As multisets those two differ, while $\\{2, 2, 3\\}${two, two, three} and $\\{3, 2, 2\\}${three, two, two} are the same.',
          do: async (s, o) => {
            await o.ms1.write();
            await o.ms2.write();
            await o.card.reveal();
          },
        },
        {
          say: 'Multisets model choosing with repetition. Order five virtual machines from three sizes, small, medium and large: the order is a multiset, pinned down by how many of each size it holds.',
          do: (s, o) => o.ex.write(),
        },
        {
          say: 'So counting these orders means counting triples of whole numbers that add up to five. A trick with strings makes that easy.',
          do: (s, o) => o.eq.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'stars-bars',
      title: 'Stars and bars',
      scene(s) {
        const r1 = tl(s, `(${VM1.join(', ')})`, 70, 95, { size: 36 });
        const a1 = tc(s, '\\longleftrightarrow', 275, 95, { size: 36, color: C.muted });
        const t1 = s.tape({ x: 580, y: 95, cells: code(VM1), cell: 64, size: 36, ends: false, visible: false });
        const r2 = tl(s, `(${VM2.join(', ')})`, 70, 185, { size: 36 });
        const a2 = tc(s, '\\longleftrightarrow', 275, 185, { size: 36, color: C.muted });
        const t2 = s.tape({ x: 580, y: 185, cells: code(VM2), cell: 64, size: 36, ends: false, visible: false });
        const f = tc(s, `\\text{7 positions, 2 of them bars:} \\quad \\binom{7}{2} = ${VM_COUNT}`, 480, 290, { size: 36, color: C.green });
        const card = s.defCard({
          y: 460,
          width: 860,
          kind: 'theorem',
          title: 'Counting multisets',
          body: 'Multisets of size $n$ from $k$ kinds: $\\dbinom{n + k - 1}{k - 1}$, the code words with $n$ stars and $k - 1$ bars.',
          visible: false,
        });
        return { r1, a1, t1, r2, a2, t2, f, card };
      },
      steps: [
        {
          say: 'Write an order as a code word: one star per machine, small ones first, then medium, then large, with a bar between neighbouring sizes. Two small, no medium and three large becomes star, star, bar, bar, star, star, star.',
          do: async (s, o) => {
            await o.r1.write();
            await fadeAll(s, [o.a1, o.t1]);
          },
        },
        {
          say: 'Decode by counting the stars between the bars: star, bar, three stars, bar, star means one, three and one. Every string of five stars and two bars is exactly one order, and every order is exactly one string.',
          do: async (s, o) => {
            await o.t2.fadeIn({ shift: [0, 0] });
            await fadeAll(s, [o.a2]);
            await o.r2.write();
          },
        },
        {
          say: 'So count the strings instead. There are seven positions, and choosing which two hold the bars decides the rest: $\\binom{7}{2} = 21${seven choose two, twenty-one} orders.',
          do: async (s, o) => {
            await s.all(o.t1.highlight(barsAt(VM1), 'yellow'), o.t2.highlight(barsAt(VM2), 'yellow'));
            await o.f.write();
          },
        },
        {
          say: 'In general, a multiset of size $n${n} from $k${k} kinds is a code word with $n${n} stars and $k - 1${k minus one} bars, so there are $\\binom{n + k - 1}{k - 1}${n plus k minus one, choose k minus one} of them.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'equations',
      title: 'Integer equations and lower bounds',
      scene(s) {
        const eq = tc(s, `a + b + c = ${MEM}, \\quad a, b, c \\ge 0`, 480, 60, { size: 38 });
        const ex = tc(s, `(4, 2, 3) \\;\\longleftrightarrow\\; ${codeTex([4, 2, 3])}`, 480, 140, { size: 34, color: C.muted });
        const n1 = tc(s, `\\binom{${MEM} + 2}{2} = \\binom{${MEM + 2}}{2} = ${MEM_ALL}`, 480, 225, { size: 38, color: C.green });
        const lb = tc(s, `a \\ge ${MEM_LO[0]}, \\quad b \\ge ${MEM_LO[1]}`, 480, 325, { size: 36, color: C.orange });
        const subst = tc(s, `a = ${MEM_LO[0]} + a', \\ b = ${MEM_LO[1]} + b' \\quad \\Rightarrow \\quad a' + b' + c = ${MEM_REST}`, 480, 395, { size: 34 });
        const n2 = tc(s, `\\binom{${MEM_REST} + 2}{2} = \\binom{${MEM_REST + 2}}{2} = ${MEM_BOUND}`, 480, 490, { size: 38, color: C.green });
        return { eq, ex, n1, lb, subst, n2 };
      },
      steps: [
        {
          say: 'Give nine gigabytes of memory to three containers, in whole gigabytes. Each split is a solution of $a + b + c = 9${a plus b plus c equals nine} in nonnegative integers.',
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'Each gigabyte is a star and each container a kind, so a split is a multiset of size nine from three kinds. That gives $\\binom{11}{2} = 55${eleven choose two, fifty-five} solutions.',
          do: async (s, o) => {
            await o.ex.write();
            await o.n1.write();
          },
        },
        {
          say: 'Now container a needs at least three gigabytes and b at least one. Hand those out first: what remains is any split of the other five.',
          do: async (s, o) => {
            await o.lb.write();
            await o.subst.write({ duration: 1400 });
          },
        },
        {
          say: 'So there are $\\binom{7}{2} = 21${seven choose two, twenty-one} splits. A lower bound only shrinks the total before you count.',
          do: (s, o) => o.n2.write(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-stars',
      kind: 'blanks',
      title: 'Stars and bars, by hand',
      say: 'Your turn. Draw the stars and bars on paper if it helps.',
      prompt: 'Work with nonnegative integers $x_1, x_2, x_3, x_4$. Type the tuple as numbers separated by commas.',
      lines: [
        [`${codeTex(BL_CODE)} \\text{ encodes } (x_1, x_2, x_3, x_4) =`, { id: 'b1', answer: { type: 'text', accept: [`(${BL_CODE.join(',')})`, BL_CODE.join(','), `(${BL_CODE.join(', ')})`, BL_CODE.join(', ')] }, hint: 'Count the stars before the first bar, between the bars, and after the last bar.' }],
        [`\\text{solutions of } x_1 + x_2 + x_3 + x_4 = ${BL_N}\\text{:}`, { id: 'b2', answer: { type: 'number', value: BL_ALL }, hint: `${BL_N} stars and 3 bars.` }],
        [`\\text{the same, with every } x_i \\ge 1\\text{:}`, { id: 'b3', answer: { type: 'number', value: BL_POS }, hint: 'Hand one to each variable first.' }],
        ['\\text{a code word for these uses}', { id: 'b4', chips: ['3 \\text{ bars}', '4 \\text{ bars}', `${BL_N} \\text{ bars}`], answer: '3 \\text{ bars}' }],
      ],
      solution: [
        `Stars between bars give the values: $${codeTex(BL_CODE)}$ is $(${BL_CODE.join(', ')})$. The two bars side by side mean $x_3 = 0$.`,
        `Solutions of the equation are multisets of size $${BL_N}$ from $4$ kinds: $\\binom{${BL_N} + 3}{3} = \\binom{${BL_N + 3}}{3} = ${BL_ALL}$.`,
        `With every $x_i \\ge 1$, hand one to each variable first; $${BL_N - 4}$ are left: $\\binom{${BL_N - 4} + 3}{3} = \\binom{${BL_N - 1}}{3} = ${BL_POS}$.`,
        'Four kinds need three separators, so a code word has $3$ bars.',
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'bins',
      title: 'Balls in bins',
      scene(s) {
        const ex1 = tl(s, `\\text{identical: } (3, 0),\\ (2, 1),\\ (1, 2),\\ (0, 3) \\;\\Rightarrow\\; ${BIN_ID}`, 60, 65, { size: 32 });
        const ex2 = tl(s, `\\text{distinct } a, b, c\\text{: each picks a server} \\;\\Rightarrow\\; 2^3 = ${BIN_DI}`, 60, 135, { size: 32, color: C.orange });
        const heads = ['no limit', 'at most one', 'equal shares'].map((h, j) => s.text(h, { x: COL_X[j], y: ROW_Y.head, size: 30, color: C.muted, visible: false }));
        const hline = s.line(50, 290, 910, 290, { color: C.line, width: 2, visible: false });
        const vline = s.line(225, 220, 225, 520, { color: C.line, width: 2, visible: false });
        const rowL = (str, key, color) => s.text(str, { x: 65, y: ROW_Y[key], size: 30, color, anchor: [0, 0.5], visible: false });
        const idL = rowL('identical', 'id', C.blue);
        const diL = rowL('distinct', 'di', C.orange);
        const idC = TABLE.id.map((t, j) => tc(s, t, COL_X[j], ROW_Y.id, { size: 34, color: C.blue }));
        const diC = TABLE.di.map((t, j) => tc(s, t, COL_X[j], ROW_Y.di, { size: 34, color: C.orange }));
        return { ex1, ex2, heads, hline, vline, idL, diL, idC, diC };
      },
      steps: [
        {
          say: 'Many assignment problems share one shape: put $n${n} balls into $m${m} numbered bins. Three identical requests on two servers can only differ in how many land where, so there are four outcomes.',
          do: (s, o) => o.ex1.write(),
        },
        {
          say: 'Make the requests different, $a${a}, $b${b} and $c${c}, and each picks its server on its own: $2^3 = 8${two cubed, eight} outcomes. That is the trap: always ask first whether the balls can be told apart.',
          do: (s, o) => o.ex2.write(),
        },
        {
          say: 'With identical balls only the counts matter: stars and bars with no limit, $\\binom{m}{n}${m choose n} when each bin holds at most one, and a single way when every bin gets the same number.',
          do: async (s, o) => {
            await s.all(fadeAll(s, o.heads), o.hline.draw({ duration: 500 }), o.vline.draw({ duration: 500 }));
            await o.idL.fadeIn({ shift: [0, 0] });
            await s.stagger(o.idC.map((c) => () => c.write()), 500);
          },
        },
        {
          say: 'With distinct balls, each ball picks a bin, giving $m^n${m to the n}. At most one per bin is a one-to-one assignment, $P(m, n)${P of m and n}, and equal shares is the grouping count from earlier.',
          do: async (s, o) => {
            await o.diL.fadeIn({ shift: [0, 0] });
            await s.stagger(o.diC.map((c) => () => c.write()), 500);
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-bins',
      kind: 'workout',
      title: 'Which bins problem is it?',
      say: 'Grab paper. Name the balls and the bins, decide whether the balls can be told apart, then pick the count.',
      ...binsItem(BINS_FIXED),
      generate(rand) {
        const kind = rand.pick(Object.keys(BIN_CASES));
        if (kind === 'spread') return binsItem({ kind, n: rand.int(5, 10), m: rand.int(3, 4) });
        if (kind === 'store') return binsItem({ kind, n: rand.int(3, 5), m: rand.int(2, 4) });
        if (kind === 'cores') return binsItem({ kind, n: rand.int(2, 4), m: rand.int(5, 8) });
        if (kind === 'keys') return binsItem({ kind, n: rand.int(2, 4), m: rand.int(6, 10) });
        const m = rand.int(2, 3);
        return binsItem({ kind, n: m * rand.int(2, 3), m });
      },
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'upper-bounds',
      title: 'Upper limits: complement, then inclusion–exclusion',
      scene(s) {
        const q = tc(s, `\\text{${UB.n} identical requests, ${UB.k} servers:} \\quad A \\le ${UB.u1}, \\ B \\le ${UB.u2}`, 480, 55, { size: 34 });
        const tot = tc(s, `\\text{all splits: } \\binom{${UB.n + UB.k - 1}}{${UB.k - 1}} = ${UB_R.total}`, 480, 130, { size: 34 });
        const dm = tc(s, `\\neg(A \\le ${UB.u1} \\land B \\le ${UB.u2}) \\equiv A \\ge ${UB.u1 + 1} \\lor B \\ge ${UB.u2 + 1}`, 480, 205, { size: 34, color: C.red });
        const ie = tc(s, `|\\text{bad}| = |A \\ge ${UB.u1 + 1}| + |B \\ge ${UB.u2 + 1}| - |\\text{both}|`, 480, 280, { size: 34 });
        const vals = tc(
          s,
          `= \\binom{${UB.n - UB.u1 - 1 + UB.k - 1}}{${UB.k - 1}} + \\binom{${UB.n - UB.u2 - 1 + UB.k - 1}}{${UB.k - 1}} - \\binom{${UB.n - UB.u1 - UB.u2 - 2 + UB.k - 1}}{${UB.k - 1}} = ${UB_R.b1} + ${UB_R.b2} - ${UB_R.both} = ${UB_R.b1 + UB_R.b2 - UB_R.both}`,
          480,
          370,
          { size: 34 },
        );
        const ans = tc(s, `${UB_R.total} - ${UB_R.b1 + UB_R.b2 - UB_R.both} = ${UB_R.answer}`, 480, 470, { size: 42, color: C.green });
        return { q, tot, dm, ie, vals, ans };
      },
      steps: [
        {
          say: 'Ten identical requests go to four servers, but server A can take at most two and server B at most three. Lower bounds were easy; upper bounds need the complement, so start from all splits: two hundred eighty-six.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await o.tot.write();
          },
        },
        {
          say: 'A split is bad when it breaks a limit. By De Morgan\'s law that means A gets at least three or B gets at least four, and those can overlap, so count the bad splits by inclusion and exclusion.',
          do: async (s, o) => {
            await o.dm.write();
            await o.ie.write();
          },
        },
        {
          say: 'Each bad case is a lower bound. Giving A three first leaves seven, $\\binom{10}{3} = 120${ten choose three, one hundred twenty}; giving B four leaves six, $\\binom{9}{3} = 84${nine choose three, eighty-four}; both leaves three, $\\binom{6}{3} = 20${six choose three, twenty}.',
          do: (s, o) => o.vals.write({ duration: 2000 }),
        },
        {
          say: 'So $286 - 184 = 102${two hundred eighty-six minus one hundred eighty-four, one hundred two} splits respect both limits. The complement, De Morgan, inclusion and exclusion, and stars and bars all worked together in one count.',
          do: async (s, o) => {
            await o.ans.write();
            await s.ring(o.ans, { color: 'green', pad: 10 });
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-bounded',
      kind: 'workout',
      title: 'Capacities on the runners',
      say: 'Now one with limits. Count everything, then subtract what breaks a limit.',
      ...boundedItem(BOUNDED_FIXED),
      generate(rand) {
        const n = rand.int(7, 12);
        const k = rand.int(3, 4);
        const u1 = rand.int(1, 4);
        const u2 = rand.pick([null, rand.int(2, 5)]);
        return boundedItem({ n, k, u1, u2 });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-counting',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain why a string with repeated symbols has $\\frac{n!}{n_1!\\cdots n_k!}$ arrangements, why stars and bars count multisets, and how you decide which balls-in-bins count applies.',
      points: [
        'Tagging the copies makes all $n$ symbols different, giving $n!$ orders; erasing the tags merges $n_1!\\,n_2!\\cdots n_k!$ tagged strings into each plain one.',
        'A multiset of size $n$ from $k$ kinds matches exactly one code word of $n$ stars and $k - 1$ bars, so there are $\\binom{n + k - 1}{k - 1}$ of them.',
        'The same count gives the nonnegative solutions of $x_1 + \\cdots + x_k = n$; a lower bound is handled by handing out the minimum first.',
        'For balls in bins, first ask whether the balls can be told apart (identical: only the counts matter; distinct: each ball picks a bin), then which limit the bins have.',
        'Upper limits are handled by the complement: subtract the splits that break a limit, using inclusion–exclusion when two limits can break together.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Repeated symbols: $n!/(n_1!\\cdots n_k!)$ arrangements.', 85),
          recapItem(s, '• Multisets, by stars and bars: $C(n + k - 1,\\ k - 1)$.', 170),
          recapItem(s, '• The same count solves $x_1 + \\cdots + x_k = n$; lower bounds first.', 255),
          recapItem(s, '• Balls in bins: identical or distinct? Then which limit?', 335),
          recapItem(s, '• Upper limits: complement, then inclusion–exclusion.', 410),
          recapItem(s, 'Next: discrete probability, where these counts become chances.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A string with repeated symbols has $n!${n factorial} divided by one factorial per repeated kind arrangements, and the same count splits distinct objects into named groups.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Multisets keep repeats and ignore order, and stars and bars counts them.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The same count gives the whole-number solutions of a sum, and lower bounds are handed out first.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For balls in bins, ask whether the balls can be told apart, then which limit the bins have.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Upper limits are counted by the complement, with inclusion and exclusion when limits overlap.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: discrete probability, where these counts become chances.',
          do: (s, o) => o.items[5].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
