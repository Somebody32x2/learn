/**
 * Lecture 30 · Sum, product and bijection rules (ldm/PLAN.md). CSE 2400 schedule: Nov 3.
 *
 * Beat design:
 *   product          a CI build matrix: OS × Python version as a grid of pairs, then a build mode; the product rule
 *   strings          alphabets Σ and Σⁿ, bytes as 8 slots of 2 choices, bytes starting 11, |Σⁿ| = |Σ|ⁿ
 *   sum              variable names of one letter or a letter and a digit: disjoint sets add; the overlap trap
 *   try-hex          CSS colour codes of 3 or 6 hex digits: sum of two products
 *   bijection        subsets of the permission set {r, w, x} ↔ 3-bit strings; |P(S)| = 2ⁿ
 *   k-to-1           five servers wired pairwise: count cable ends, divide by 2; the k-to-1 rule
 *   gen-product      three jobs on six machines, one each: 6 · 5 · 4; the generalized product rule
 *   try-parity       7-bit strings with an even number of 1s, by a bijection that drops the last bit
 *   pin-order        4-digit codes, no repeats, last digit even: left to right fails, constrained slot first works
 *   ordered-trap     pairs of developers: 12 ordered pairs, each team twice, 2-to-1 gives 6 teams
 *   blanks-rules     six quick counts with the rules (typed)
 *   wo-roles         captain (senior), tester (not senior), reviewer (anyone else): constrained roles first (generate)
 *   explain-rules    add versus multiply, why disjointness matters, how k-to-1 repairs an overcount
 *   recap            the rules in one screen, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`counting-rules data check failed: ${msg}`);
}
const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
/** All sequences with one entry from each list (the Cartesian product, in lexicographic order). */
const product = (...lists) => lists.reduce((acc, L) => acc.flatMap((t) => L.map((x) => [...t, x])), [[]]);
/** All strings of length n over the alphabet (array of symbols). */
const strings = (alpha, n) => product(...Array.from({ length: n }, () => alpha)).map((t) => t.join(''));
/** All r-sequences of distinct entries of xs. */
const perms = (xs, r) => (r === 0 ? [[]] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)], r - 1).map((t) => [x, ...t])));
/** All subsets of xs, by size, then in list order. */
const subsetsBySize = (xs) => {
  const all = range(0, 2 ** xs.length - 1).map((m) => xs.filter((_, i) => (m >> (xs.length - 1 - i)) & 1));
  return all.sort((a, b) => a.length - b.length || xs.indexOf(a[0]) - xs.indexOf(b[0]) || xs.indexOf(a[1]) - xs.indexOf(b[1]));
};
const ones = (w) => [...w].filter((c) => c === '1').length;
/** 11881376 → 11{,}881{,}376 */
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}');

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const DIGITS = '0123456789'.split('');
const BITS = ['0', '1'];

// product: a CI build matrix
const OS = ['linux', 'macOS', 'Windows'];
const PYV = ['3.12', '3.13'];
const MODES = ['debug', 'release'];
const JOBS2 = product(OS, PYV);
const JOBS3 = product(OS, PYV, MODES);
expect(JOBS2.length === 6 && JOBS3.length === 12, 'build matrix 6 / 12');

// strings: bytes
const BYTES = strings(BITS, 8);
const BYTES_11 = BYTES.filter((w) => w.startsWith('11'));
const LOWER5 = LETTERS.length ** 5;
expect(BYTES.length === 256 && BYTES_11.length === 64, 'bytes 256 / 64');
expect(strings(['a', 'b', 'c'], 4).length === 3 ** 4, 'string rule on a small case');
expect(LOWER5 === 11881376, 'five lowercase letters');

// sum: identifiers
const NAMES1 = LETTERS;
const NAMES2 = product(LETTERS, DIGITS).map((t) => t.join(''));
const NAMES = new Set([...NAMES1, ...NAMES2]);
const TRAP_X = NAMES2.filter((w) => w[0] === 'x');
const TRAP_7 = NAMES2.filter((w) => w[1] === '7');
const TRAP_BOTH = NAMES2.filter((w) => w[0] === 'x' || w[1] === '7');
expect(NAMES1.length === 26 && NAMES2.length === 260 && NAMES.size === 286, 'names 26 + 260 = 286');
expect(TRAP_X.length === 10 && TRAP_7.length === 26 && TRAP_BOTH.length === 35, 'overlap trap 10, 26, 35');

// try-hex: '#' then 3 or 6 hex digits (16^6 is too many to list: the rule is checked on a small alphabet)
const HEX = 16;
const HEX_COUNT = HEX ** 3 + HEX ** 6;
expect(new Set([...strings(['a', 'b'], 3), ...strings(['a', 'b'], 6)]).size === 2 ** 3 + 2 ** 6, 'sum of string counts');
const HEX_CHOICES = [
  { id: 'a', label: '$16^3 + 16^6$', v: 16 ** 3 + 16 ** 6 },
  { id: 'b', label: '$16^3 \\cdot 16^6$', v: 16 ** 3 * 16 ** 6 },
  { id: 'c', label: '$3^{16} + 6^{16}$', v: 3 ** 16 + 6 ** 16 },
  { id: 'd', label: '$16^6$', v: 16 ** 6 },
];
const HEX_ANSWER = HEX_CHOICES.find((c) => c.v === HEX_COUNT).id;

// bijection: subsets of {r, w, x} ↔ 3-bit strings
const PERM = ['r', 'w', 'x'];
const SUBS = subsetsBySize(PERM);
const toBits = (sub) => PERM.map((p) => (sub.includes(p) ? '1' : '0')).join('');
const fromBits = (w) => PERM.filter((_, i) => w[i] === '1');
const STRS3 = strings(BITS, 3);
const BIJ_ARROWS = SUBS.map((sub, i) => [i, STRS3.indexOf(toBits(sub))]);
const texSub = (sub) => (sub.length ? `\\{${sub.join(', ')}\\}` : '\\emptyset');
const lblSub = (sub) => (sub.length ? `{${sub.join(', ')}}` : '\\emptyset');
expect(new Set(BIJ_ARROWS.map(([, j]) => j)).size === 8 && STRS3.every((w) => toBits(fromBits(w)) === w), 'f is a bijection');
const BIJ_EX = SUBS.findIndex((s) => s.join('') === 'rx');
const INV_EX = '011';

// k-to-1: K5 cables
const SERVERS = ['s1', 's2', 's3', 's4', 's5'];
const CABLES = perms(SERVERS, 2).filter(([a, b]) => a < b);
const ENDS = CABLES.flatMap(([a, b]) => [[a, [a, b]], [b, [a, b]]]);
expect(ENDS.length === 20 && CABLES.length === 10 && SERVERS.every((v) => ENDS.filter(([w]) => w === v).length === 4), 'K5: 20 ends, 10 cables');

// gen-product: 3 jobs on 6 machines
const MACH = range(1, 6);
const JOBS = ['build', 'test', 'deploy'];
const ASSIGN = perms(MACH, 3);
const PICKS = [4, 1, 6];
expect(ASSIGN.length === 120, 'P(6,3) = 120');

// try-parity: 7-bit strings with an even number of 1s
const PAR_N = 7;
const EVEN7 = strings(BITS, PAR_N).filter((w) => ones(w) % 2 === 0);
const DROP_LAST = new Set(EVEN7.map((w) => w.slice(0, -1)));
expect(EVEN7.length === 64 && DROP_LAST.size === 64, 'parity bijection');
const PAR_CHOICES = [
  { id: 'a', label: '$2^7 = 128$', v: 128 },
  { id: 'b', label: '$2^6 = 64$', v: 64 },
  { id: 'c', label: '$7 \\cdot 2^6 = 448$', v: 448 },
  { id: 'd', label: '$2^5 = 32$', v: 32 },
];
const PAR_ANSWER = PAR_CHOICES.find((c) => c.v === EVEN7.length).id;

// pin-order: 4 digits, no repeats, last digit even
const EVEN = DIGITS.filter((d) => Number(d) % 2 === 0);
const PINS = perms(DIGITS, 4).filter((t) => EVEN.includes(t[3]));
const evensLeft = (used) => EVEN.filter((d) => !used.includes(d)).length;
const CASE_ODD = ['1', '3', '5'];
const CASE_EVEN = ['2', '4', '6'];
expect(PINS.length === 2520 && PINS.length === EVEN.length * 9 * 8 * 7, 'PINs 2520');
expect(evensLeft(CASE_ODD) === 5 && evensLeft(CASE_EVEN) === 2, 'evens left 5 / 2');

// ordered-trap: teams of 2 from 4 developers
const DEVS = ['A', 'B', 'C', 'D'];
const ORDERED = perms(DEVS, 2);
const TEAMS = ORDERED.filter(([a, b]) => a < b);
const teamOf = (p) => TEAMS.findIndex((t) => t.includes(p[0]) && t.includes(p[1]));
expect(ORDERED.length === 12 && TEAMS.length === 6 && TEAMS.every((_, k) => ORDERED.filter((p) => teamOf(p) === k).length === 2), 'teams 12 / 2 = 6');
const TEAM_COLORS = [C.blue, C.red, C.teal, C.orange, C.purple, C.green];

// blanks-rules
const BLANKS = [
  { id: 'dna', tex: '|\\{A, C, G, T\\}^5| = ', v: strings(['A', 'C', 'G', 'T'], 5).length, why: 'Product rule: four symbols in each of five positions, $4^5$.' },
  { id: 'b10', tex: '\\text{8-bit strings starting with } \\mathtt{10}: \\ ', v: BYTES.filter((w) => w.startsWith('10')).length, why: 'Two positions are fixed, six are free: $2^6$.' },
  { id: 'pow', tex: '|P(\\{1, 2, \\dots, 7\\})| = ', v: 2 ** 7, why: 'Bijection with 7-bit strings: $2^7$.' },
  { id: 'jobs', tex: '\\text{3 jobs on 7 machines, one each}: \\ ', v: perms(range(1, 7), 3).length, why: 'Generalized product rule: $7 \\cdot 6 \\cdot 5$.' },
  { id: 'names', tex: '\\text{names of 1 or 2 lowercase letters}: \\ ', v: strings(LETTERS, 1).length + strings(LETTERS, 2).length, why: 'Sum rule over the two lengths: $26 + 26^2$.' },
  { id: 'shake', tex: '\\text{handshakes among 8 people}: \\ ', v: perms(range(1, 8), 2).length / 2, why: '$8 \\cdot 7 = 56$ ordered pairs, and each handshake is counted twice: $56 / 2$.' },
];
expect(BLANKS.map((b) => b.v).join() === '1024,64,128,210,702,28', 'blanks values');

// wo-roles
function roleItem({ n, m }) {
  const count = perms(range(0, n - 1), 3).filter(([cap, test]) => cap < m && test >= m).length;
  const v = m * (n - m) * (n - 2);
  expect(count === v, `roles n=${n} m=${m}`);
  return {
    prompt: `A team of $${n}$ engineers includes $${m}$ seniors. A release needs a **captain**, who must be a senior, a **tester**, who must not be a senior, and a **reviewer**, who can be anyone else. Nobody takes two roles. In how many ways can the three roles be filled?`,
    answer: { type: 'number', value: String(v) },
    hints: [
      'Fill the roles with restrictions first; then the number of choices left never depends on who was picked.',
      `Captain: $${m}$ seniors. Tester: the $${n - m}$ non-seniors (the captain is not one of them). Reviewer: everyone except those two.`,
    ],
    solution: [
      `Choose in the order captain, tester, reviewer. The captain is one of the $${m}$ seniors. The tester is one of the $${n - m}$ non-seniors, and none of them was used up by the captain.`,
      `The reviewer is any of the $${n} - 2 = ${n - 2}$ remaining people. Each stage always has the same number of choices, so the generalized product rule gives $${m} \\cdot ${n - m} \\cdot ${n - 2} = ${v}$.`,
      'Choosing the reviewer first would go wrong: how many seniors are left for the captain would depend on whether the reviewer was a senior.',
    ],
  };
}
const ROLES_FIXED = { n: 9, m: 4 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const txt = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const hideAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeOut()));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const box = (s, cx, cy, w, h, o = {}) => s.rect(cx - w / 2, cy - h / 2, w, h, { radius: 10, color: C.blue, width: 3, visible: false, ...o });

/** Centers of n equal slots in a row. */
const slotXs = (n, cx, step) => range(0, n - 1).map((i) => cx + (i - (n - 1) / 2) * step);

// ---------------------------------------------------------------- lecture

export default {
  id: 'counting-rules',
  title: 'Sum, product and bijection rules',
  goals: [
    'Count sequences and strings with the product rule, and disjoint alternatives with the sum rule',
    'Count strings over an alphabet, with and without fixed positions',
    'Count a set through a bijection or a $k$-to-1 correspondence with a set that is easier to count',
    'Apply the generalized product rule, making constrained choices first',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'product',
      title: 'One choice from each list: multiply',
      scene(s) {
        const head = [txt(s, 'OS', 110, 95, { color: C.muted }), txt(s, 'Python', 250, 95, { color: C.muted })];
        const modeHead = txt(s, 'mode', 385, 95, { color: C.muted });
        const os = OS.map((v, i) => txt(s, v, 110, 150 + 52 * i, { color: C.blue }));
        const py = PYV.map((v, i) => txt(s, v, 250, 150 + 52 * i, { color: C.red }));
        const modes = MODES.map((v, i) => txt(s, v, 385, 150 + 52 * i, { color: C.teal }));
        const gx = [580, 800];
        const gy = (i) => 150 + 56 * i;
        const cells = JOBS2.map(([o, p]) => {
          const i = OS.indexOf(o);
          const j = PYV.indexOf(p);
          return { box: box(s, gx[j], gy(i), 210, 48, { color: C.muted, width: 2, fill: FILL.blue }), t: txt(s, `${o}, ${p}`, gx[j], gy(i)) };
        });
        const f = tc(s, `${OS.length} \\cdot ${PYV.length} = ${JOBS2.length} \\text{ jobs}`, 690, 330, { size: 38 });
        const ex = tc(s, '(\\text{macOS},\\ 3.13,\\ \\text{release})', 690, 385, { size: 32, color: C.muted });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Product rule',
          y: 495,
          width: 860,
          tex: '|A_1 \\times A_2 \\times \\cdots \\times A_m| = |A_1| \\cdot |A_2| \\cdots |A_m|',
          visible: false,
        });
        return { head, modeHead, os, py, modes, cells, f, ex, card };
      },
      steps: [
        {
          say: 'A test server runs every job on one operating system and one Python version. There are three systems and two versions.',
          do: (s, o) => showAll(s, [...o.head, ...o.os, ...o.py]),
        },
        {
          say: 'A job is a pair: a system, then a version. Three rows of two make $3 \\cdot 2 = 6${three times two, six} jobs.',
          do: async (s, o) => {
            await s.stagger(o.cells.map((c) => () => s.all(c.box.fadeIn({ shift: [0, 0] }), c.t.fadeIn({ shift: [0, 0] }))), 220);
            await o.f.write();
          },
        },
        {
          say: 'Add a build mode, debug or release, and every pair splits in two: $3 \\cdot 2 \\cdot 2 = 12${three times two times two, twelve} jobs, each one a triple.',
          do: async (s, o) => {
            await showAll(s, [o.modeHead, ...o.modes]);
            await s.all(o.f.swap(`${OS.length} \\cdot ${PYV.length} \\cdot ${MODES.length} = ${JOBS3.length} \\text{ jobs}`), o.ex.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'That is the product rule. The number of sequences with one entry from each set is the product of the set sizes.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'strings',
      title: 'Counting strings',
      scene(s) {
        const d1 = note(s, 'An **alphabet** $\\Sigma$ is a finite set of symbols.', 60, 72, { color: C.ink });
        const d2 = note(s, '$\\Sigma^n$ is the set of strings of length $n$ over $\\Sigma$. For $\\Sigma = \\{0, 1\\}$: $\\ \\mathtt{0110} \\in \\Sigma^4$.', 60, 152, { color: C.ink, width: 840 });
        const cell = 64;
        const tape = s.tape({ x: 480, y: 265, cells: Array(8).fill(''), cell, ends: false, visible: false });
        const xs = slotXs(8, 480, cell);
        const twos = xs.map((x) => tc(s, '2', x, 330, { size: 32, color: C.blue }));
        const f = tc(s, `2 \\cdot 2 \\cdots 2 = 2^8 = ${BYTES.length} \\text{ bytes}`, 480, 405, { size: 38 });
        const gen = tc(s, `|\\Sigma^n| = |\\Sigma|^n, \\qquad |\\{a, \\dots, z\\}^5| = 26^5 = ${fmt(LOWER5)}`, 480, 495, { size: 34, color: C.green });
        return { d1, d2, tape, twos, f, gen };
      },
      steps: [
        {
          say: 'A string is a sequence of symbols from an alphabet, written $\\Sigma${sigma}. The set $\\Sigma^n${sigma to the n} holds every string of length $n${n}.',
          do: async (s, o) => {
            await o.d1.fadeIn();
            await o.d2.fadeIn();
          },
        },
        {
          say: 'A byte is a string of length eight over zero and one. Each position offers two symbols, so there are $2^8 = 256${two to the eighth, two hundred fifty six} bytes.',
          do: async (s, o) => {
            await o.tape.fadeIn({ shift: [0, 0] });
            await s.stagger(o.twos.map((t) => () => t.fadeIn({ shift: [0, 6] })), 120);
            await o.f.write();
          },
        },
        {
          say: 'Now count only the bytes that start with one, one. The first two positions have one choice each, which leaves $2^6 = 64${two to the sixth, sixty four}.',
          do: async (s, o) => {
            await s.all(o.tape.write(0, '1', { color: 'yellow' }), o.tape.write(1, '1', { color: 'yellow' }), o.twos[0].swap('1'), o.twos[1].swap('1'));
            await o.f.swap(`1 \\cdot 1 \\cdot 2^6 = ${BYTES_11.length} \\text{ bytes start with } \\mathtt{11}`);
          },
        },
        {
          say: 'In general, the number of strings of length $n${n} is the alphabet size to the $n${n}. Five lowercase letters already make almost twelve million strings.',
          do: (s, o) => o.gen.write(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'sum',
      title: 'One choice from one of the lists: add',
      scene(s) {
        const L = box(s, 250, 155, 360, 150, { color: C.blue });
        const R = box(s, 710, 155, 360, 150, { color: C.red });
        const lt = [txt(s, 'one letter', 250, 110, { color: C.muted }), tc(s, 'a, b, \\dots, z', 250, 155, { size: 32 }), tc(s, `${NAMES1.length}`, 250, 200, { size: 34, color: C.blue })];
        const rt = [txt(s, 'a letter, then a digit', 710, 110, { color: C.muted }), tc(s, 'a0, a1, \\dots, z9', 710, 155, { size: 32 }), tc(s, `26 \\cdot 10 = ${NAMES2.length}`, 710, 200, { size: 34, color: C.red })];
        const f = tc(s, `${NAMES1.length} + ${NAMES2.length} = ${NAMES.size} \\text{ names}`, 480, 285, { size: 40, color: C.green });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Sum rule',
          y: 430,
          width: 860,
          body: 'If $A_1, \\dots, A_m$ are **pairwise disjoint** finite sets, then $|A_1 \\cup \\cdots \\cup A_m| = |A_1| + \\cdots + |A_m|$.',
          visible: false,
        });
        const trapQ = note(s, 'Two-character names that start with $x$ or end with $7$:', 70, 110, { color: C.ink, width: 820 });
        const trapA = tc(s, `${TRAP_X.length} + ${TRAP_7.length} = ${TRAP_X.length + TRAP_7.length}?\\ \\ x7 \\text{ is counted twice: } ${TRAP_BOTH.length}`, 480, 190, { size: 36, color: C.yellow });
        return { L, R, lt, rt, f, card, trapQ, trapA };
      },
      steps: [
        {
          say: 'A variable name in a tiny language is either one letter, or a letter followed by a digit. Count each kind on its own.',
          do: async (s, o) => {
            await showAll(s, [o.L, ...o.lt]);
            await showAll(s, [o.R, ...o.rt]);
          },
        },
        {
          say: 'No name has both lengths, so the two sets don’t overlap, and the counts simply add: $26 + 260 = 286${twenty six plus two hundred sixty, two hundred eighty six}.',
          do: (s, o) => o.f.write(),
        },
        {
          say: 'That is the sum rule for pairwise disjoint sets. Product means one choice from each list; sum means one choice from one of the lists.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Here’s the trap. For names that start with x or end in seven, adding ten and twenty six counts x seven twice. The true count is thirty five.',
          do: async (s, o) => {
            await hideAll(s, [o.L, o.R, ...o.lt, ...o.rt, o.f]);
            await o.trapQ.fadeIn();
            await o.trapA.write();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-hex',
      kind: 'try',
      title: 'Colour codes',
      say: 'Your turn. Decide where the rule says add and where it says multiply.',
      prompt: 'A CSS colour code is `#` followed by either **3** or **6** hexadecimal digits ($16$ symbols: $0$–$9$ and $a$–$f$), like `#f0a` or `#1e90ff`. How many colour codes are there?',
      answer: { type: 'choice', value: HEX_ANSWER },
      choices: HEX_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'Yes: $16^3$ short codes and $16^6$ long ones (product rule), and no code is both lengths, so the sum rule adds them.',
          b: 'Multiplying counts pairs of a short code **and** a long code. A colour code is one **or** the other: add.',
          c: 'Base and exponent are swapped: each of the $3$ positions has $16$ choices, which is $16^3$, not $3^{16}$.',
          d: 'That counts only the 6-digit codes. The 3-digit codes are a separate, disjoint set that also counts.',
        }[c.id],
      })),
      hint: 'Split by length. Each length is a product; the two lengths are disjoint.',
      solution: [
        'A 3-digit code is a string in $\\Sigma^3$ with $|\\Sigma| = 16$: $16^3$ of them by the product rule. Likewise there are $16^6$ six-digit codes.',
        `A code cannot have both lengths, so the two sets are disjoint and the sum rule gives $16^3 + 16^6 = ${fmt(HEX_COUNT)}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'bijection',
      title: 'Count something else: the bijection rule',
      scene(s) {
        const d = s.mapDiagram({
          x: 300,
          y: 315,
          domain: SUBS.map(lblSub),
          codomain: STRS3,
          arrows: [],
          labels: ['P(S)', '\\{0, 1\\}^3'],
          gap: 270,
          spacing: 48,
          size: 30,
          visible: false,
        });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Bijection rule',
          x: 715,
          y: 150,
          width: 390,
          body: 'If there is a bijection $f: A \\to B$ between finite sets, then $|A| = |B|$.',
          visible: false,
        });
        const sDef = tl(s, 'S = \\{r, w, x\\}', 555, 290, { size: 34 });
        const ex = tl(s, `f(${texSub(SUBS[BIJ_EX])}) = \\mathtt{${toBits(SUBS[BIJ_EX])}}`, 555, 350, { size: 34, color: C.blue });
        const inv = tl(s, `f^{-1}(\\mathtt{${INV_EX}}) = ${texSub(fromBits(INV_EX))}`, 555, 410, { size: 34, color: C.teal });
        const res = tl(s, `|P(S)| = 2^3 = ${SUBS.length}`, 555, 490, { size: 38, color: C.green });
        return { d, card, sDef, ex, inv, res };
      },
      steps: [
        {
          say: 'Sometimes a set is easier to count through another set. If a bijection matches the two sets element for element, they have the same size.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Take the read, write and execute permissions. Send each subset of them to a three bit string: a one means the permission is in the subset.',
          do: async (s, o) => {
            await s.all(o.d.fadeIn({ shift: [0, 0] }), o.sDef.fadeIn());
            await s.stagger(BIJ_ARROWS.map(([i, j]) => () => o.d.addArrow(i, j)), 160);
          },
        },
        {
          say: 'So read and execute become one, zero, one. And going back, the string zero, one, one gives write and execute: every string comes from exactly one subset.',
          do: async (s, o) => {
            await s.all(o.d.highlightElement('dom', BIJ_EX, 'blue'), o.d.highlightElement('cod', BIJ_ARROWS[BIJ_EX][1], 'blue'), o.ex.write());
            const k = SUBS.findIndex((sub) => toBits(sub) === INV_EX);
            await s.all(o.d.highlightElement('cod', STRS3.indexOf(INV_EX), 'teal'), o.d.highlightElement('dom', k, 'teal'), o.inv.write());
          },
        },
        {
          say: 'The map has an inverse, so it is a bijection, and the power set has as many elements as there are three bit strings. A set with $n${n} elements has $2^n${two to the n} subsets.',
          do: (s, o) => o.res.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'k-to-1',
      title: 'Overcount on purpose: the k-to-1 rule',
      scene(s) {
        const R = 150;
        const nodes = Object.fromEntries(SERVERS.map((v, k) => [v, [Math.round(R * Math.cos(((-90 + 72 * k) * Math.PI) / 180)), Math.round(R * Math.sin(((-90 + 72 * k) * Math.PI) / 180))]]));
        const labels = Object.fromEntries(SERVERS.map((v) => [v, `s_${v[1]}`]));
        const g = s.graph({ x: 250, y: 330, nodes, labels, edges: CABLES, nodeR: 28, visible: false });
        const ends = tl(s, `\\text{cable ends: } ${SERVERS.length} \\cdot 4 = ${ENDS.length}`, 520, 120, { size: 34 });
        const per = tl(s, '\\text{each cable has } 2 \\text{ ends}', 520, 180, { size: 34, color: C.muted });
        const cables = tl(s, `\\text{cables: } ${ENDS.length} / 2 = ${CABLES.length}`, 520, 240, { size: 38, color: C.green });
        const card = s.defCard({
          kind: 'theorem',
          title: 'k-to-1 rule',
          x: 680,
          y: 420,
          width: 470,
          body: 'If $f: A \\to B$ maps exactly $k$ elements of $A$ to each element of $B$, then $|B| = |A| / k$.',
          visible: false,
        });
        return { g, nodes, ends, per, cables, card };
      },
      steps: [
        {
          say: 'Five servers are each wired directly to every other one. How many cables is that? Count something easier first: cable ends.',
          do: (s, o) => o.g.build({ gap: 80, edgeGap: 60 }),
        },
        {
          say: 'Every server has four cables plugged in, so there are $5 \\cdot 4 = 20${five times four, twenty} cable ends.',
          do: async (s, o) => {
            await s.all(...SERVERS.map((v) => o.g.note(v, '4', { color: 'blue', dir: o.nodes[v] })));
            await o.ends.write();
          },
        },
        {
          say: 'Send each end to the cable it belongs to. Every cable receives exactly two ends, so the map is two to one, and there are $20 / 2 = 10${twenty over two, ten} cables.',
          do: async (s, o) => {
            await s.all(o.g.highlightEdges([CABLES[0]], 'yellow'), o.g.highlightNodes(CABLES[0], 'yellow'), o.per.fadeIn());
            await o.cables.write();
          },
        },
        {
          say: 'That is the k to one rule. When every element of $B${B} is hit exactly $k${k} times, divide the count of $A${A} by $k${k}.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'gen-product',
      title: 'Choices that shrink: the generalized product rule',
      scene(s) {
        const px = slotXs(6, 480, 100);
        const pool = MACH.map((m, i) => ({ c: s.circle(px[i], 105, 30, { color: C.blue, width: 3, fill: FILL.blue, visible: false }), t: tc(s, `m_${m}`, px[i], 105, { size: 30 }) }));
        const sx = slotXs(3, 480, 180);
        const slots = sx.map((x) => box(s, x, 255, 150, 72));
        const names = JOBS.map((j, i) => txt(s, j, sx[i], 320, { color: C.muted }));
        const f = tc(s, '6', 480, 400, { size: 40 });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Generalized product rule',
          y: 120,
          width: 860,
          body: 'Build each object in $m$ stages. If stage $i$ always offers $n_i$ choices, whatever was chosen before, there are $n_1 \\cdot n_2 \\cdots n_m$ objects.',
          visible: false,
        });
        const tip = note(s, 'Which machines are left depends on the earlier picks; how many are left does not.', 70, 490, { color: C.ink, width: 820 });
        return { pool, px, sx, slots, names, f, card, tip };
      },
      steps: [
        {
          say: 'Three different jobs, build, test and deploy, each go to their own machine, and there are six machines. The build job can go to any of the six.',
          do: async (s, o) => {
            await showAll(s, o.pool.flatMap((p) => [p.c, p.t]));
            await showAll(s, [...o.slots, ...o.names]);
            const p = o.pool[PICKS[0] - 1];
            await s.all(p.c.shift(o.sx[0] - o.px[PICKS[0] - 1], 150), p.t.moveTo(o.sx[0], 255), o.f.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'The test job then has five machines left, and deploy has four. That makes $6 \\cdot 5 \\cdot 4 = 120${six times five times four, one hundred twenty} assignments.',
          do: async (s, o) => {
            const p1 = o.pool[PICKS[1] - 1];
            await s.all(p1.c.shift(o.sx[1] - o.px[PICKS[1] - 1], 150), p1.t.moveTo(o.sx[1], 255), o.f.swap('6 \\cdot 5'));
            const p2 = o.pool[PICKS[2] - 1];
            await s.all(p2.c.shift(o.sx[2] - o.px[PICKS[2] - 1], 150), p2.t.moveTo(o.sx[2], 255), o.f.swap(`6 \\cdot 5 \\cdot 4 = ${ASSIGN.length}`));
          },
        },
        {
          say: 'This is the generalized product rule. The stages can depend on each other, as long as the number of choices at each stage never changes.',
          do: async (s, o) => {
            const rest = o.pool.filter((_, i) => !PICKS.includes(i + 1));
            await hideAll(s, rest.flatMap((p) => [p.c, p.t]));
            await o.card.reveal();
          },
        },
        {
          say: 'Which machines are left for the test job depends on where the build went. How many are left does not: always five.',
          do: (s, o) => o.tip.fadeIn(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-parity',
      kind: 'try',
      title: 'Even parity',
      say: 'Look for a set that is easier to count, and a bijection to it.',
      prompt: `A **parity bit** makes the number of $1$s in a string even. How many bit strings of length $${PAR_N}$ have an even number of $1$s?`,
      answer: { type: 'choice', value: PAR_ANSWER },
      choices: PAR_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'That counts every 7-bit string. Half of them have an odd number of $1$s.',
          b: 'Yes: dropping the last bit is a bijection onto the 6-bit strings, because the last bit is forced by the first six.',
          c: 'There is no choice of position here. Once the first six bits are fixed, the seventh is determined.',
          d: 'Only one bit is determined by the others, not two: the first six bits are free.',
        }[c.id],
      })),
      hint: 'If you know the first six bits, how many choices are left for the seventh?',
      solution: [
        'Map each 7-bit string with an even number of $1$s to its first six bits. The inverse appends one more bit: $0$ if the six bits already hold an even number of $1$s, $1$ otherwise.',
        `So the map is a bijection onto $\\{0, 1\\}^6$, and the bijection rule gives $2^6 = ${EVEN7.length}$ strings.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'pin-order',
      title: 'Make the constrained choice first',
      scene(s) {
        const q = txt(s, 'A 4-digit code: no digit repeats, and the last digit is even.', 480, 85, { color: C.ink });
        const sx = slotXs(4, 480, 140);
        const slots = sx.map((x, i) => box(s, x, 210, 110, 90, { color: i === 3 ? C.yellow : C.blue }));
        const order = sx.map((x, i) => txt(s, ['2nd', '3rd', '4th', '1st'][i], x, 145, { color: C.muted }));
        const cnt = sx.map((x, i) => tc(s, ['10', '9', '8', '?'][i], x, 210, { size: 40, color: i === 3 ? C.yellow : C.ink }));
        const caseA = tc(s, `\\text{first three } ${CASE_ODD.join(', ')}: \\ ${evensLeft(CASE_ODD)} \\text{ even digits left}`, 480, 335, { size: 34 });
        const caseB = tc(s, `\\text{first three } ${CASE_EVEN.join(', ')}: \\ ${evensLeft(CASE_EVEN)} \\text{ even digits left}`, 480, 395, { size: 34, color: C.red });
        const f = tc(s, `${EVEN.length} \\cdot 9 \\cdot 8 \\cdot 7 = ${fmt(PINS.length)} \\text{ codes}`, 480, 340, { size: 40, color: C.green });
        const tip = note(s, 'Fill the restricted position first; then every stage has a fixed number of choices.', 70, 445, { color: C.ink, width: 820 });
        return { q, slots, order, cnt, caseA, caseB, f, tip };
      },
      steps: [
        {
          say: 'A four digit code has no repeated digit, and its last digit is even. Left to right: ten choices, then nine, then eight. And then?',
          do: async (s, o) => {
            await o.q.fadeIn();
            await showAll(s, o.slots);
            await s.stagger(o.cnt.map((c) => () => c.fadeIn({ shift: [0, 0] })), 400);
          },
        },
        {
          say: 'It depends. If the first three digits were one, three and five, five even digits remain. If they were two, four and six, only two remain. The rule does not apply.',
          do: async (s, o) => {
            await o.caseA.write();
            await o.caseB.write();
          },
        },
        {
          say: 'Change the order. Choose the last digit first, from five even digits. Then the others get nine, eight and seven, no matter what: $2520${two thousand five hundred twenty} codes.',
          do: async (s, o) => {
            await hideAll(s, [o.caseA, o.caseB]);
            await showAll(s, o.order);
            await s.all(o.cnt[3].swap(String(EVEN.length)), o.cnt[0].swap('9'), o.cnt[1].swap('8'), o.cnt[2].swap('7'));
            await o.f.write();
          },
        },
        {
          say: 'So whenever a position carries a restriction, fill it first.',
          do: (s, o) => o.tip.fadeIn(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'ordered-trap',
      title: 'The product rule counts orders',
      scene(s) {
        const gx = [110, 240, 370];
        const pairs = ORDERED.map((p, k) => {
          const r = DEVS.indexOf(p[0]);
          const c = k % 3;
          return { p, t: tc(s, `(${p[0]}, ${p[1]})`, gx[c], 120 + 68 * r, { size: 34 }) };
        });
        const tx = [650, 820];
        const teams = TEAMS.map((t, k) => tc(s, `\\{${t[0]}, ${t[1]}\\}`, tx[k % 2], 140 + 80 * Math.floor(k / 2), { size: 34, color: TEAM_COLORS[k] }));
        const f1 = tc(s, `4 \\cdot 3 = ${ORDERED.length} \\text{ ordered pairs}`, 240, 420, { size: 34 });
        const f2 = tc(s, `${ORDERED.length} / 2 = ${TEAMS.length} \\text{ teams}`, 735, 420, { size: 38, color: C.green });
        const tip = note(s, 'Order did not matter, so each team was counted twice. Next lecture: subsets.', 70, 505, { color: C.ink, width: 820 });
        return { pairs, teams, f1, f2, tip };
      },
      steps: [
        {
          say: 'Pick two of four developers, Ana, Ben, Cal and Dev, to pair up. The product rule says four choices, then three: twelve.',
          do: async (s, o) => {
            await s.stagger(o.pairs.map((p) => () => p.t.fadeIn({ shift: [0, 0] })), 90);
            await o.f1.write();
          },
        },
        {
          say: 'But Ana with Ben and Ben with Ana are the same team. The product rule counted ordered pairs.',
          do: async (s, o) => {
            const ab = o.pairs.filter((p) => teamOf(p.p) === 0);
            await s.all(...ab.map((p) => p.t.recolor(C.yellow)));
            await s.all(...ab.map((p) => s.ring(p.t, { color: 'yellow' })));
          },
        },
        {
          say: 'Send each ordered pair to its team. Every team is hit exactly twice, so the map is two to one, and there are $12 / 2 = 6${twelve over two, six} teams.',
          do: async (s, o) => {
            await s.all(...o.pairs.map((p) => p.t.recolor(TEAM_COLORS[teamOf(p.p)])));
            await s.stagger(o.teams.map((t) => () => t.fadeIn({ shift: [0, 0] })), 150);
            await o.f2.write();
          },
        },
        {
          say: 'Whenever order doesn’t matter, the product rule overcounts. Next time, that division becomes a formula of its own.',
          do: (s, o) => o.tip.fadeIn(),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-rules',
      kind: 'blanks',
      title: 'Quick counts',
      say: 'Six quick counts. Name the rule before you compute.',
      prompt: 'Type each count as a number.',
      lines: BLANKS.map((b) => [b.tex, { id: b.id, answer: { type: 'number', value: String(b.v) } }]),
      solution: BLANKS.map((b, i) => `**${i + 1}.** $${b.v}$. ${b.why}`),
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-roles',
      kind: 'workout',
      title: 'Three roles, two restrictions',
      say: 'Grab paper. Decide the order of your choices before you multiply.',
      ...roleItem(ROLES_FIXED),
      generate(rand) {
        const n = rand.int(7, 12);
        const m = rand.int(2, n - 3);
        return roleItem({ n, m });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-rules',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the rules into your own words.',
      prompt: 'Explain when a count calls for adding and when it calls for multiplying, why the sum rule needs the sets to be disjoint, and how the $k$-to-1 rule repairs a count that includes every object several times. Use an example of your own.',
      points: [
        'Multiply when each object is built from one choice **and** another (a sequence of stages); add when each object is one kind **or** another.',
        'Adding sizes counts an object in two of the sets twice, so the sum rule only holds for pairwise disjoint sets.',
        'The generalized product rule needs the **number** of choices at each stage to be fixed; making restricted choices first often achieves that.',
        'If every object you want is counted exactly $k$ times (a $k$-to-1 map), divide the overcount by $k$, as with ordered pairs and teams.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Product rule: one choice from each set multiplies; $|\\Sigma^n| = |\\Sigma|^n$.', 95),
          recapItem(s, '• Sum rule: disjoint alternatives add; overlaps would be counted twice.', 180),
          recapItem(s, '• Bijection rule: match a set with one that is easy to count; $|P(S)| = 2^n$.', 265),
          recapItem(s, '• $k$-to-1 rule: count each object $k$ times, then divide by $k$.', 350),
          recapItem(s, '• Generalized product rule: fixed numbers of choices per stage; restricted choices first.', 435),
          recapItem(s, 'Next: permutations and combinations.', 520, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'One choice from each list multiplies, and that includes strings: length $n${n} over an alphabet gives its size to the $n${n}.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'One choice from one of several disjoint lists adds.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A bijection lets you count an easier set instead, and a k to one map lets you overcount on purpose and divide.',
          do: (s, o) => s.all(o.items[2].fadeIn({ shift: [-16, 0] }), o.items[3].fadeIn({ shift: [-16, 0], delay: 300 })),
        },
        {
          say: 'Choices may shrink from stage to stage, as long as their number is fixed. Next time: ordered and unordered selections.',
          do: (s, o) => s.all(o.items[4].fadeIn({ shift: [-16, 0] }), o.items[5].fadeIn({ shift: [-16, 0], delay: 400 })),
        },
      ],
    },
  ],
};
