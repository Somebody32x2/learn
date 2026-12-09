/**
 * Lecture 33 · Complements and inclusion–exclusion (ldm/PLAN.md). CSE 2400 schedule: Nov 10.
 *
 * Beat design:
 *   at-least-one        4-digit PINs that repeat a digit: four messy cases, or 10⁴ minus the 10·9·8·7 with no repeat
 *   complement-rule     |P| = |U| − |P̄|; "at least one" ↔ "none", "not all the same" ↔ "all the same"; a string example
 *   committee           a team of 4 with at least one frontend dev: C(12,4) − C(7,4); the trap 5·C(11,3) counts teams twice
 *   try-complement      5-letter strings with at least one vowel (the complement is "no vowel", not "all vowels")
 *   two-sets            two mailing lists: tallies 1, 2, 1 in the Venn regions, subtract the overlap once
 *   disjoint            pairwise disjoint sets add (strings by length); empty triple overlap is not pairwise disjoint
 *   neither             a 1–60 grid: multiples of 4 or 6 (overlap = multiples of 12), and "neither" as a complement
 *   blanks-two          multiples of 6 or 9 up to 300: each size, the overlap, the union, neither (typed)
 *   three-sets          tallies in the seven regions: add singles, subtract pairs (centre drops to 0), add the triple
 *   three-example       8-bit strings: starts 11, ends 00, palindrome; the region counts from brute force
 *   none-of-three       1 to 600 divisible by none of 4, 6, 10: least common multiples, then the complement
 *   wo-three            divisible by at least one / none of three numbers (generate)
 *   explain-ie          why the triple is added back, and when the complement is the better route
 *   recap               the rules, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
const choose = (n, k) => (k < 0 || k > n ? 0 : range(1, k).reduce((acc, i) => (acc * (n - k + i)) / i, 1));
const perm = (n, k) => range(0, k - 1).reduce((acc, i) => acc * (n - i), 1);
/** All k-element index subsets of {0, …, n−1}. */
function* subsets(n, k, start = 0, acc = []) {
  if (acc.length === k) {
    yield acc;
    return;
  }
  for (let i = start; i < n; i++) yield* subsets(n, k, i + 1, [...acc, i]);
}
/** Every string of length n over the alphabet. */
const strings = (alpha, n) => (n === 0 ? [''] : strings(alpha, n - 1).flatMap((w) => alpha.map((c) => w + c)));
/** Thousands separators for TeX. */
const fmt = (n) => (Math.abs(n) >= 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}') : String(n));
const check = (ok, what) => {
  if (!ok) throw new Error(`complement-ie: ${what}`);
};
const count = (xs, p) => xs.filter(p).length;

// at-least-one: 4-digit PINs, sorted by the pattern of repeated digits
const PINS = range(0, 9999).map((n) => String(n).padStart(4, '0'));
const pattern = (w) => Object.values([...w].reduce((m, c) => ({ ...m, [c]: (m[c] ?? 0) + 1 }), {})).sort((a, b) => b - a).join('');
const PIN_PAT = PINS.reduce((m, w) => ({ ...m, [pattern(w)]: (m[pattern(w)] ?? 0) + 1 }), {});
const PIN_TOTAL = PINS.length;
const PIN_NOREP = PIN_PAT['1111'];
const PIN_REP = count(PINS, (w) => new Set(w).size < 4);
check(PIN_NOREP === perm(10, 4) && PIN_REP === PIN_TOTAL - PIN_NOREP, 'PIN counts');
const PIN_CASES = [
  ['one pair', PIN_PAT['211']],
  ['two pairs', PIN_PAT['22']],
  ['three alike', PIN_PAT['31']],
  ['four alike', PIN_PAT['4']],
];
check(PIN_CASES.reduce((a, [, n]) => a + n, 0) === PIN_REP, 'PIN cases');

// complement-rule: length-6 strings over {a, b, c}, not all the same letter
const ABC_STR = strings(['a', 'b', 'c'], 6);
const ABC_NOTSAME = count(ABC_STR, (w) => new Set(w).size > 1);
check(ABC_NOTSAME === 3 ** 6 - 3, 'abc strings');

// committee: 7 backend (0..6), 5 frontend (7..11); teams of 4
const NB = 7;
const NF = 5;
const TEAM = 4;
const TEAMS = [...subsets(NB + NF, TEAM)];
const isF = (i) => i >= NB;
const T_ALL = TEAMS.length;
const T_NOF = count(TEAMS, (t) => !t.some(isF));
const T_SOME = count(TEAMS, (t) => t.some(isF));
const T_WRONG = NF * choose(NB + NF - 1, TEAM - 1);
const T_WEIGHTED = TEAMS.reduce((a, t) => a + t.filter(isF).length, 0); // each team counted once per frontend dev in it
check(T_ALL === choose(12, 4) && T_NOF === choose(7, 4) && T_SOME === T_ALL - T_NOF && T_WEIGHTED === T_WRONG, 'committee');
const T_TWICE = [NB, NB + 1, 0, 1]; // a team with two frontend devs: counted twice by the wrong method

// try-complement: 5-letter lowercase strings with at least one vowel
const V_LEN = 5;
const V_ALL = 26 ** V_LEN;
const V_NONE = 21 ** V_LEN;
const V_CHOICES = [
  { id: 'a', label: `$5 \\cdot 5 \\cdot 26^4 = ${fmt(25 * 26 ** 4)}$`, value: 25 * 26 ** 4 },
  { id: 'b', label: `$26^5 - 21^5 = ${fmt(V_ALL - V_NONE)}$`, value: V_ALL - V_NONE },
  { id: 'c', label: `$21^5 = ${fmt(V_NONE)}$`, value: V_NONE },
  { id: 'd', label: `$26^5 - 5^5 = ${fmt(V_ALL - 5 ** 5)}$`, value: V_ALL - 5 ** 5 },
];
// brute force on the same question with 3 letters: the complement formula must agree
const LOWER = [...'abcdefghijklmnopqrstuvwxyz'];
check(count(strings(LOWER, 3), (w) => /[aeiou]/.test(w)) === 26 ** 3 - 21 ** 3, 'vowel strings');
const V_ANSWER = V_CHOICES.find((c) => c.value === V_ALL - V_NONE).id;

// two-sets: subscriber ids on two mailing lists
const LIST_J = range(1, 40);
const LIST_E = range(29, 60);
const J_N = LIST_J.length;
const E_N = LIST_E.length;
const JE_N = count(LIST_J, (x) => LIST_E.includes(x));
const JUE_N = new Set([...LIST_J, ...LIST_E]).size;
check(JUE_N === J_N + E_N - JE_N, 'two lists');
const J_ONLY = J_N - JE_N;
const E_ONLY = E_N - JE_N;
const ATOMS2 = [
  { code: 'J&!E', in: [1, 0] },
  { code: 'J&E', in: [1, 1] },
  { code: 'E&!J', in: [0, 1] },
];

// disjoint: bit strings by length
const LENS = [1, 2, 3, 4];
const BY_LEN = LENS.map((n) => strings(['0', '1'], n).length);
const LEN_ALL = new Set(LENS.flatMap((n) => strings(['0', '1'], n))).size;
check(LEN_ALL === BY_LEN.reduce((a, b) => a + b, 0), 'strings by length');
const PD = { A: [1, 2], B: [2, 3], C: [1, 3] };
const PD_TRIPLE = count(PD.A, (x) => PD.B.includes(x) && PD.C.includes(x));
const PD_SUM = PD.A.length + PD.B.length + PD.C.length;
const PD_UNION = new Set([...PD.A, ...PD.B, ...PD.C]).size;

// neither: 1..60, multiples of 4 and of 6
const G_N = 60;
const G_A = 4;
const G_B = 6;
const G_L = lcm(G_A, G_B);
const GRID = range(1, G_N);
const G_INA = count(GRID, (n) => n % G_A === 0);
const G_INB = count(GRID, (n) => n % G_B === 0);
const G_BOTH = count(GRID, (n) => n % G_A === 0 && n % G_B === 0);
const G_UNION = count(GRID, (n) => n % G_A === 0 || n % G_B === 0);
const G_NEITHER = G_N - G_UNION;
check(G_BOTH === Math.floor(G_N / G_L) && G_UNION === G_INA + G_INB - G_BOTH, 'grid');

// blanks-two: 1..300, multiples of 6 or 9
const B2 = { N: 300, a: 6, b: 9 };
const B2_L = lcm(B2.a, B2.b);
const B2_NUMS = range(1, B2.N);
const B2_A = count(B2_NUMS, (n) => n % B2.a === 0);
const B2_B = count(B2_NUMS, (n) => n % B2.b === 0);
const B2_AB = count(B2_NUMS, (n) => n % B2.a === 0 && n % B2.b === 0);
const B2_U = count(B2_NUMS, (n) => n % B2.a === 0 || n % B2.b === 0);
check(B2_U === B2_A + B2_B - B2_AB, 'blanks-two');

// three-sets: the seven regions and how often each is counted after each stage
const ATOMS3 = [
  { code: 'A&!B&!C', m: 1 },
  { code: 'B&!A&!C', m: 1 },
  { code: 'C&!A&!B', m: 1 },
  { code: 'A&B&!C', m: 2 },
  { code: 'A&C&!B', m: 2 },
  { code: 'B&C&!A', m: 2 },
  { code: 'A&B&C', m: 3 },
];
const tallyAfter = (m, stage) => [choose(m, 1), choose(m, 1) - choose(m, 2), choose(m, 1) - choose(m, 2) + choose(m, 3)][stage];
check(ATOMS3.every((a) => tallyAfter(a.m, 2) === 1), 'tallies');

// three-example: 8-bit strings
const BITS8 = strings(['0', '1'], 8);
const isPal = (w) => w === [...w].reverse().join('');
const X3 = { A: (w) => w.startsWith('11'), B: (w) => w.endsWith('00'), C: isPal };
const X3_N = Object.fromEntries(Object.entries(X3).map(([k, f]) => [k, count(BITS8, f)]));
const both = (p, q) => count(BITS8, (w) => X3[p](w) && X3[q](w));
const X3_AB = both('A', 'B');
const X3_AC = both('A', 'C');
const X3_BC = both('B', 'C');
const X3_ABC = count(BITS8, (w) => X3.A(w) && X3.B(w) && X3.C(w));
const X3_U = count(BITS8, (w) => X3.A(w) || X3.B(w) || X3.C(w));
const X3_SINGLES = X3_N.A + X3_N.B + X3_N.C;
const X3_PAIRS = X3_AB + X3_AC + X3_BC;
check(X3_U === X3_SINGLES - X3_PAIRS + X3_ABC, 'bit strings');
const X3_REGIONS = ATOMS3.map((a) => {
  const want = Object.fromEntries(['A', 'B', 'C'].map((k) => [k, new RegExp(`(^|&)${k}`).test(a.code)]));
  return { code: a.code, n: count(BITS8, (w) => ['A', 'B', 'C'].every((k) => X3[k](w) === want[k])) };
});
check(X3_REGIONS.reduce((s, r) => s + r.n, 0) === X3_U, 'bit-string regions');

// none-of-three: 1..600, divisors 4, 6, 10 (shared with the workout)
function divData({ N, ds }) {
  const [a, b, c] = ds;
  const nums = range(1, N);
  const singles = ds.map((d) => ({ d, n: Math.floor(N / d) }));
  const pairs = [[a, b], [a, c], [b, c]].map(([x, y]) => ({ x, y, l: lcm(x, y), n: Math.floor(N / lcm(x, y)) }));
  const tl = lcm(lcm(a, b), c);
  const triple = { l: tl, n: Math.floor(N / tl) };
  const S1 = singles.reduce((s, t) => s + t.n, 0);
  const S2 = pairs.reduce((s, t) => s + t.n, 0);
  const union = count(nums, (n) => ds.some((d) => n % d === 0));
  check(union === S1 - S2 + triple.n, `divisors ${ds} up to ${N}`);
  return { N, ds, singles, pairs, triple, S1, S2, union, none: N - union };
}
const N3 = divData({ N: 600, ds: [4, 6, 10] });

// wo-three
const divItem = ({ N, ds, mode }) => {
  const d = divData({ N, ds });
  const [a, b, c] = ds;
  const ans = mode === 'none' ? d.none : d.union;
  const A = (k) => `A_{${k}}`;
  return {
    prompt: `How many integers from $1$ to $${N}$ are divisible by ${mode === 'none' ? '**none** of' : '**at least one** of'} $${a}$, $${b}$ and $${c}$?`,
    answer: { type: 'number', value: String(ans) },
    hints: [
      `Let $${A('d')}$ be the multiples of $d$ in $\\{1, \\dots, ${N}\\}$, so $|${A('d')}| = \\lfloor ${N}/d \\rfloor$. You want ${mode === 'none' ? `the complement of $${A(a)} \\cup ${A(b)} \\cup ${A(c)}$` : `$|${A(a)} \\cup ${A(b)} \\cup ${A(c)}|$`}.`,
      `A number divisible by both $x$ and $y$ is a multiple of their least common multiple: ${d.pairs.map((p) => `$\\operatorname{lcm}(${p.x}, ${p.y}) = ${p.l}$`).join(', ')}.`,
    ],
    solution: [
      `Singles: ${d.singles.map((t) => `$\\lfloor ${N}/${t.d} \\rfloor = ${t.n}$`).join(', ')}; sum $${d.S1}$.`,
      `Pairs, using least common multiples: ${d.pairs.map((p) => `$|${A(p.x)} \\cap ${A(p.y)}| = \\lfloor ${N}/${p.l} \\rfloor = ${p.n}$`).join(', ')}; sum $${d.S2}$.`,
      `Triple: $\\operatorname{lcm}(${a}, ${b}, ${c}) = ${d.triple.l}$, so $|${A(a)} \\cap ${A(b)} \\cap ${A(c)}| = \\lfloor ${N}/${d.triple.l} \\rfloor = ${d.triple.n}$.`,
      `Inclusion–exclusion: $|${A(a)} \\cup ${A(b)} \\cup ${A(c)}| = ${d.S1} - ${d.S2} + ${d.triple.n} = ${d.union}$.` +
        (mode === 'none' ? ` By complement, $${N} - ${d.union} = ${d.none}$ are divisible by none of them.` : ''),
    ],
  };
};
const WO_FIXED = { N: 800, ds: [4, 6, 9], mode: 'none' };
const WO_POOL = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15];

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** Replace the tally labels of a Venn (positions fixed in scene) with new values. */
async function setTallies(s, o, atoms, vals, colorOf) {
  const old = o.tallies ?? [];
  o.tallies = atoms.map((a, i) => o.v.count(a.code, String(vals[i]), { at: o.at[i], color: colorOf(vals[i], i), size: 36 }));
  await s.all(...old.map((p) => p.fadeOut()), ...o.tallies);
}
const tallyColor = (v) => (v === 1 ? 'green' : v === 0 ? 'yellow' : 'red');

const THREE_VENN = { x: 235, y: 310, sets: ['A', 'B', 'C'], r: 95 };
/** A row of the none-of-three table, left to right: cell, +, cell, +, cell, = sum. */
const rowSeq = (r) => [...r.cells.flatMap((c, i) => [c, r.plus[i]]).filter(Boolean), r.sum];

// ---------------------------------------------------------------- lecture

export default {
  id: 'complement-ie',
  title: 'Complements and inclusion–exclusion',
  goals: [
    'Count a set by counting its complement: $|P| = |U| - |\\overline{P}|$',
    'Use inclusion–exclusion for the union of two sets and of three sets',
    'Recognize pairwise disjoint sets, whose sizes simply add',
    'Count the elements in none of the sets as a complement of a union',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'at-least-one',
      title: 'Count what you don’t want',
      scene(s) {
        const v = s.venn({ x: 200, y: 330, sets: ['P'], r: 95, visible: false });
        const q = s.text('How many 4-digit PINs repeat some digit?', { x: 480, y: 75, size: 34, visible: false });
        const all = tl(s, `|U| = 10^4 = ${PIN_TOTAL}`, 390, 160);
        const pDef = note(s, '$P$: PINs with a repeated digit', 390, 215, { color: C.blue });
        const cases = PIN_CASES.map(([name, n], i) => note(s, `${name}: ${n}`, 390, 275 + 45 * i, { color: C.ink }));
        const messy = s.stamp('4 cases', { x: 760, y: 340, color: 'yellow', size: 32 });
        const comp = tl(s, `|\\overline{P}| = 10 \\cdot 9 \\cdot 8 \\cdot 7 = ${PIN_NOREP}`, 390, 280, { color: C.red });
        const compNote = note(s, 'no digit repeats', 390, 330);
        const res = tl(s, `|P| = ${PIN_TOTAL} - ${PIN_NOREP} = ${PIN_REP}`, 390, 405, { size: 36, color: C.green });
        const chk = note(s, `cases: $${PIN_CASES.map(([, n]) => n).join(' + ')} = ${PIN_REP}$`, 390, 470);
        return { v, q, all, pDef, cases, messy, comp, compNote, res, chk };
      },
      steps: [
        {
          say: 'A PIN is four digits, so there are $10^4${ten to the fourth}, ten thousand, of them. How many repeat at least one digit?',
          do: async (s, o) => {
            await s.all(o.q.fadeIn(), o.v.fadeIn({ shift: [0, 0] }));
            await o.all.write();
            await o.pDef.fadeIn();
          },
        },
        {
          say: 'Counted directly, that splits into cases: one pair, two pairs, three alike, four alike. Each case is its own little problem.',
          do: async (s, o) => {
            await o.v.shade('P', { color: 'blue' });
            await s.stagger(o.cases.map((m) => () => m.fadeIn({ shift: [-12, 0] })), 300);
            await o.messy.slam();
          },
        },
        {
          say: 'Flip the question. A PIN with no repeat picks four different digits in order: ten, nine, eight, then seven choices, which is five thousand and forty.',
          do: async (s, o) => {
            await s.all(...o.cases.map((m) => m.fadeOut()), o.messy.fadeOut());
            await s.all(o.v.shade('!P', { color: 'red' }), o.comp.write(), o.compNote.fadeIn());
            await o.v.count('!P', String(PIN_NOREP), { color: 'red' });
          },
        },
        {
          say: 'Every other PIN repeats a digit: ten thousand minus five thousand and forty is four thousand nine hundred and sixty. The four cases add up to the same.',
          do: async (s, o) => {
            await s.all(o.res.write(), o.v.count('P', String(PIN_REP), { color: 'green' }));
            await o.chk.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'complement-rule',
      title: 'The complement rule',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Counting by complement',
          y: 125,
          width: 860,
          body: 'For a set $P$ inside a universe $U$: $\\;|P| = |U| - |\\overline{P}|$. Count what you don’t want, then subtract.',
          visible: false,
        });
        const hL = s.text('you want', { x: 260, y: 250, size: 30, color: C.muted, visible: false });
        const hR = s.text('count instead', { x: 700, y: 250, size: 30, color: C.muted, visible: false });
        const pairs = [
          ['at least one 0', 'no 0 at all'],
          ['not all the same', 'all the same'],
          ['some digit repeats', 'all digits different'],
        ].map(([a, b], i) => {
          const y = 300 + 55 * i;
          return {
            l: s.text(a, { x: 260, y, size: 32, color: C.blue, visible: false }),
            arr: s.arrow(430, y, 530, y, { color: C.muted, width: 3, visible: false }),
            r: s.text(b, { x: 700, y, size: 32, color: C.red, visible: false }),
          };
        });
        const ex = tc(s, `3^6 - 3 = ${ABC_NOTSAME}`, 480, 480, { size: 38, color: C.green });
        const exNote = s.text('strings of 6 letters from $\\{a, b, c\\}$ that are not all the same letter', { x: 480, y: 538, size: 30, color: C.muted, visible: false });
        return { card, hL, hR, pairs, ex, exNote };
      },
      steps: [
        {
          say: 'The rule: to count the elements with a property, count everything, then subtract the ones without it. In symbols, $|P| = |U| - |\\overline{P}|${the size of P is the size of U minus the size of P bar}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'It pays off when the complement is one simple case. "At least one zero" has many cases; its complement, "no zero at all", has one.',
          do: async (s, o) => {
            await s.all(o.hL.fadeIn(), o.hR.fadeIn());
            const p = o.pairs[0];
            await p.l.fadeIn();
            await p.arr.draw({ duration: 400 });
            await p.r.fadeIn();
          },
        },
        {
          say: 'Listen for the same signal in other words: "not all the same" flips to "all the same", and "some digit repeats" flips to "all digits different".',
          do: (s, o) => s.stagger(o.pairs.slice(1).map((p) => () => s.all(p.l.fadeIn(), p.arr.draw({ duration: 400 }), p.r.fadeIn())), 700),
        },
        {
          say: 'For example, six-letter strings from $a${a}, $b${b} and $c${c} that are not all one letter: $3^6${three to the sixth} strings, minus the three constant ones, leaves seven hundred and twenty six.',
          do: async (s, o) => {
            await o.exNote.fadeIn();
            await o.ex.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'committee',
      title: 'At least one, by complement',
      scene(s) {
        const dotX = (k) => 250 + 60 * k;
        const lb = note(s, 'backend', 60, 85, { color: C.blue });
        const lf = note(s, 'frontend', 60, 145, { color: C.red });
        const people = range(0, NB + NF - 1).map((i) => (isF(i) ? s.dot(dotX(i - NB), 145, { r: 14, color: C.red, visible: false }) : s.dot(dotX(i), 85, { r: 14, color: C.blue, visible: false })));
        const task = note(s, 'teams of 4 with at least one frontend developer', 680, 115, { width: 230, color: C.ink });
        const all = tl(s, `\\text{all teams: } \\binom{${NB + NF}}{${TEAM}} = ${T_ALL}`, 80, 235, { size: 32 });
        const none = tl(s, `\\text{no frontend: } \\binom{${NB}}{${TEAM}} = ${T_NOF}`, 80, 332, { size: 32, color: C.red });
        const res = tl(s, `\\text{at least one: } ${T_ALL} - ${T_NOF} = ${T_SOME}`, 80, 420, { size: 32, color: C.green });
        const wrong = tl(s, `${NF} \\cdot \\binom{${NB + NF - 1}}{${TEAM - 1}} = ${T_WRONG} \\neq ${T_SOME}`, 80, 515, { size: 32, color: C.red });
        const stamp = s.stamp('overcounts', { x: 720, y: 515, color: 'yellow', size: 32 });
        const why = note(s, 'counted twice: once for each frontend developer picked “first”', 600, 330, { width: 310, color: C.ink });
        return { lb, lf, people, task, all, none, res, wrong, stamp, why };
      },
      steps: [
        {
          say: 'A team of four is picked from seven backend and five frontend developers, and it needs at least one frontend developer. With no rule at all there are $\\binom{12}{4}${twelve choose four} teams.',
          do: async (s, o) => {
            await s.all(o.lb.fadeIn(), o.lf.fadeIn(), o.task.fadeIn());
            await s.stagger(o.people.map((d) => () => d.draw()), 60);
            await o.all.write();
          },
        },
        {
          say: 'The bad teams have no frontend developer: all four from the seven backend people, $\\binom{7}{4}${seven choose four}, thirty five. Subtract, and four hundred and sixty teams remain.',
          do: async (s, o) => {
            await s.all(o.none.write(), ...o.people.filter((_, i) => !isF(i)).map((d) => d.flash({ color: C.red })));
            await o.res.write();
          },
        },
        {
          say: 'Here’s the trap. "Pick one frontend developer first, then any three of the other eleven" gives eight hundred and twenty five, far too many.',
          do: async (s, o) => {
            await o.wrong.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'A team with two frontend developers, like this one, is built twice: once with each of them as the one picked first. The complement never has this problem.',
          do: async (s, o) => {
            await s.stagger(T_TWICE.map((i) => () => s.ring(o.people[i], { color: 'yellow', pad: 8 })), 200);
            await o.why.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-complement',
      kind: 'try',
      title: 'At least one vowel',
      say: 'Your turn. Decide what the complement of "at least one vowel" really is.',
      prompt: 'How many strings of $5$ lowercase letters ($26$ letters, of which $5$ are vowels) contain **at least one** vowel?',
      answer: { type: 'choice', value: V_ANSWER },
      choices: V_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: `That is more than the $26^5 = ${fmt(V_ALL)}$ strings that exist. "Pick a vowel position and a vowel, fill the rest" counts a string with two vowels more than once.`,
          b: 'Yes: all strings, minus the ones with no vowel at all (each letter one of the $21$ consonants).',
          c: 'That counts the complement: strings with **no** vowel. Subtract it from the total.',
          d: 'The complement of "at least one vowel" is "no vowel", not "all vowels". This subtracts the wrong set.',
        }[c.id],
      })),
      hint: 'Which strings fail? Count those: every letter must be a consonant.',
      solution: [
        `There are $26^5 = ${fmt(V_ALL)}$ strings in all.`,
        `A string with no vowel uses a consonant in each of the $5$ positions: $21^5 = ${fmt(V_NONE)}$.`,
        `By complement, $26^5 - 21^5 = ${fmt(V_ALL - V_NONE)}$ strings contain at least one vowel.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'two-sets',
      title: 'Inclusion–exclusion for two sets',
      scene(s) {
        const v = s.venn({ x: 280, y: 285, sets: ['J', 'E'], r: 110, visible: false });
        const at = ATOMS2.map((a) => v.regionCenter(a.code).local);
        const lJ = note(s, '$J$: on the jobs list', 560, 130, { color: C.blue });
        const lE = note(s, '$E$: on the events list', 560, 175, { color: C.red });
        const nJ = tl(s, `|J| = ${J_N}`, 560, 245, { size: 32 });
        const nE = tl(s, `|E| = ${E_N}`, 560, 295, { size: 32 });
        const nJE = tl(s, `|J \\cap E| = ${JE_N}`, 560, 345, { size: 32 });
        const regions = tl(s, `${J_ONLY} + ${JE_N} + ${E_ONLY} = ${JUE_N}`, 560, 410, { size: 32, color: C.green });
        const law = tc(s, '|J \\cup E| = |J| + |E| - |J \\cap E|', 480, 490, { size: 36 });
        const num = tc(s, `= ${J_N} + ${E_N} - ${JE_N} = ${JUE_N}`, 480, 545, { size: 34, color: C.green });
        return { v, at, lJ, lE, nJ, nE, nJE, regions, law, num };
      },
      steps: [
        {
          say: 'Forty people get a jobs newsletter, thirty two get an events newsletter, and twelve get both. How many get at least one?',
          do: async (s, o) => {
            await s.all(o.v.fadeIn({ shift: [0, 0] }), o.lJ.fadeIn(), o.lE.fadeIn());
            await s.stagger([o.nJ, o.nE, o.nJE].map((m) => () => m.write()), 250);
          },
        },
        {
          say: 'Adding the two sizes counts everyone in $J${J} once and everyone in $E${E} once. So a person on both lists is counted twice.',
          do: async (s, o) => {
            await s.all(o.v.outline('J', 'blue'), o.v.outline('E', 'red'));
            await setTallies(s, o, ATOMS2, ATOMS2.map((a) => a.in[0] + a.in[1]), tallyColor);
          },
        },
        {
          say: 'So subtract the overlap once. Now every region is counted exactly once: forty plus thirty two minus twelve is sixty people.',
          do: async (s, o) => {
            await setTallies(s, o, ATOMS2, [1, 1, 1], tallyColor);
            await o.law.write();
            await o.num.write();
          },
        },
        {
          say: 'In actual people, the regions hold twenty eight, twelve and twenty, which also add to sixty. Know any three of the four numbers in the formula, and it gives you the fourth.',
          do: async (s, o) => {
            await setTallies(s, o, ATOMS2, [J_ONLY, JE_N, E_ONLY], () => 'ink');
            await o.regions.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'disjoint',
      title: 'Disjoint sets just add',
      scene(s) {
        const card = s.defCard({
          y: 150,
          width: 860,
          body: 'Sets $A_1, \\dots, A_n$ are **pairwise disjoint** (mutually disjoint) when $A_i \\cap A_j = \\emptyset$ for all $i \\neq j$. Then $|A_1 \\cup \\cdots \\cup A_n| = |A_1| + \\cdots + |A_n|$.',
          visible: false,
        });
        const boxes = LENS.map((n, i) => {
          const x = 150 + 220 * i;
          return {
            r: s.rect(x - 85, 290, 170, 100, { radius: 10, color: C.blue, width: 3, fill: FILL.blue, visible: false }),
            l: s.text(`length ${n}`, { x, y: 315, size: 30, color: C.muted, visible: false }),
            n: tc(s, `2^${n} = ${BY_LEN[i]}`, x, 362, { size: 32 }),
          };
        });
        const sum = tc(s, `|L_1 \\cup L_2 \\cup L_3 \\cup L_4| = ${BY_LEN.join(' + ')} = ${LEN_ALL}`, 480, 445, { color: C.green });
        const ie = tc(s, '|A \\cup B| = |A| + |B| - 0 \\quad \\text{when } A \\cap B = \\emptyset', 480, 515, { size: 32 });
        const trapSets = tc(s, `A = \\{${PD.A.join(', ')}\\},\\ B = \\{${PD.B.join(', ')}\\},\\ C = \\{${PD.C.join(', ')}\\}`, 480, 310, { size: 34 });
        const trapTriple = tc(s, `A \\cap B \\cap C = \\emptyset`, 480, 370, { size: 34 });
        const trapSum = tc(s, `|A| + |B| + |C| = ${PD_SUM} \\neq ${PD_UNION} = |A \\cup B \\cup C|`, 480, 435, { size: 34, color: C.red });
        const trapNote = s.text('No element is in all three, but every two of them share one: not pairwise disjoint.', { x: 480, y: 510, size: 30, width: 820, color: C.yellow, visible: false });
        return { card, boxes, sum, ie, trapSets, trapTriple, trapSum, trapNote };
      },
      steps: [
        {
          say: 'When no two of the sets share an element, nothing is counted twice, and the sizes just add. Such sets are called pairwise disjoint, or mutually disjoint.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Bit strings of length one to four: a string has exactly one length, so the four sets are pairwise disjoint. Two plus four plus eight plus sixteen is thirty.',
          do: async (s, o) => {
            await s.stagger(o.boxes.map((b) => () => s.all(b.r.fadeIn({ shift: [0, 0] }), b.l.fadeIn({ shift: [0, 0] }), b.n.fadeIn({ shift: [0, 0] }))), 300);
            await o.sum.write();
          },
        },
        {
          say: 'This is the sum rule, and it is inclusion–exclusion with nothing to subtract: the overlap is empty.',
          do: (s, o) => o.ie.write(),
        },
        {
          say: 'Here’s the trap. Pairwise means every two sets. These three have no element in common to all of them, yet each pair overlaps, so adding gives six, not three.',
          do: async (s, o) => {
            await s.all(...o.boxes.flatMap((b) => [b.r.fadeOut(), b.l.fadeOut(), b.n.fadeOut()]), o.sum.fadeOut(), o.ie.fadeOut());
            await s.all(o.trapSets.write(), o.trapTriple.fadeIn());
            await o.trapSum.write();
            await o.trapNote.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'neither',
      title: 'In neither set',
      scene(s) {
        const cx = (n) => 130 + 74 * ((n - 1) % 10);
        const cy = (n) => 85 + 44 * Math.floor((n - 1) / 10);
        const kind = (n) => (n % G_A === 0 && n % G_B === 0 ? 'both' : n % G_A === 0 ? 'a' : n % G_B === 0 ? 'b' : 'none');
        const cells = GRID.map((n) => ({
          n,
          kind: kind(n),
          t: tc(s, String(n), cx(n), cy(n), { size: 30 }),
          bg: s.rect(cx(n) - 32, cy(n) - 21, 64, 42, { radius: 8, color: C.blue, width: 2, fill: FILL.blue, visible: false }),
          bgB: s.rect(cx(n) - 32, cy(n) - 21, 64, 42, { radius: 8, color: C.red, width: 2, fill: FILL.red, visible: false }),
          bgY: s.rect(cx(n) - 32, cy(n) - 21, 64, 42, { radius: 8, color: C.yellow, width: 3, fill: FILL.yellow, visible: false }),
        }));
        const fa = tl(s, `|A_{${G_A}}| = \\lfloor ${G_N}/${G_A} \\rfloor = ${G_INA}`, 80, 375, { size: 32, color: C.blue });
        const fb = tl(s, `|A_{${G_B}}| = \\lfloor ${G_N}/${G_B} \\rfloor = ${G_INB}`, 500, 375, { size: 32, color: C.red });
        const fab = tl(s, `|A_{${G_A}} \\cap A_{${G_B}}| = \\lfloor ${G_N}/${G_L} \\rfloor = ${G_BOTH}`, 80, 430, { size: 32, color: C.yellow });
        const fabNote = note(s, `multiples of ${G_L}, not of ${G_A * G_B}`, 500, 430, { color: C.ink });
        const fu = tl(s, `|A_{${G_A}} \\cup A_{${G_B}}| = ${G_INA} + ${G_INB} - ${G_BOTH} = ${G_UNION}`, 80, 485, { size: 32, color: C.green });
        const fn = tl(s, `\\text{neither: } ${G_N} - ${G_UNION} = ${G_NEITHER}`, 80, 540, { size: 32, color: C.green });
        return { cells, fa, fb, fab, fabNote, fu, fn };
      },
      steps: [
        {
          say: 'Take the numbers one to sixty, and let $A_4${A four} be the multiples of four. Every fourth number is one: the floor of sixty over four, fifteen.',
          do: async (s, o) => {
            await showAll(s, o.cells.map((c) => c.t));
            await s.all(...o.cells.filter((c) => c.kind === 'a' || c.kind === 'both').map((c) => c.bg.fadeIn({ shift: [0, 0] })));
            await o.fa.write();
          },
        },
        {
          say: 'The multiples of six, $A_6${A six}, are every sixth number: ten of them.',
          do: async (s, o) => {
            await s.all(...o.cells.filter((c) => c.kind === 'b' || c.kind === 'both').map((c) => c.bgB.fadeIn({ shift: [0, 0] })));
            await o.fb.write();
          },
        },
        {
          say: 'The numbers in both are the multiples of twelve, the least common multiple of four and six. Not twenty four: twelve itself is in both. So the overlap has five.',
          do: async (s, o) => {
            await s.all(...o.cells.filter((c) => c.kind === 'both').map((c) => c.bgY.fadeIn({ shift: [0, 0] })));
            await s.all(o.fab.write(), o.fabNote.fadeIn());
          },
        },
        {
          say: 'Inclusion–exclusion gives twenty numbers divisible by four or six. The numbers in neither set are the complement: sixty minus twenty, forty.',
          do: async (s, o) => {
            await s.all(o.fu.write(), o.fn.write());
            await s.all(...o.cells.filter((c) => c.kind === 'none').map((c) => c.t.recolor(C.green)));
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-two',
      kind: 'blanks',
      title: 'Multiples of 6 or 9',
      say: 'Your turn. Find each piece of the formula, then use the complement for the last one.',
      prompt: `Among the integers $1, 2, \\dots, ${B2.N}$, let $A_{${B2.a}}$ be the multiples of $${B2.a}$ and $A_{${B2.b}}$ the multiples of $${B2.b}$. Type each count.`,
      lines: [
        [`|A_{${B2.a}}| = `, { id: 'a', answer: { type: 'number', value: String(B2_A) }, hint: `$\\lfloor ${B2.N}/${B2.a} \\rfloor$` }],
        [`|A_{${B2.b}}| = `, { id: 'b', answer: { type: 'number', value: String(B2_B) }, hint: `$\\lfloor ${B2.N}/${B2.b} \\rfloor$` }],
        [`|A_{${B2.a}} \\cap A_{${B2.b}}| = `, { id: 'ab', answer: { type: 'number', value: String(B2_AB) }, hint: `Divisible by both means divisible by their least common multiple, $${B2_L}$.` }],
        [`|A_{${B2.a}} \\cup A_{${B2.b}}| = `, { id: 'u', answer: { type: 'number', value: String(B2_U) }, hint: 'Add the two sizes, subtract the overlap once.' }],
        ['\\text{divisible by neither: }', { id: 'n', answer: { type: 'number', value: String(B2.N - B2_U) }, hint: 'Subtract the union from the total.' }],
      ],
      solution: [
        `$|A_{${B2.a}}| = \\lfloor ${B2.N}/${B2.a} \\rfloor = ${B2_A}$ and $|A_{${B2.b}}| = \\lfloor ${B2.N}/${B2.b} \\rfloor = ${B2_B}$.`,
        `A number divisible by both $${B2.a}$ and $${B2.b}$ is a multiple of $${B2_L}$ (not of $${B2.a * B2.b}$: $${B2_L}$ itself is in both), so $|A_{${B2.a}} \\cap A_{${B2.b}}| = \\lfloor ${B2.N}/${B2_L} \\rfloor = ${B2_AB}$.`,
        `$|A_{${B2.a}} \\cup A_{${B2.b}}| = ${B2_A} + ${B2_B} - ${B2_AB} = ${B2_U}$, and by complement $${B2.N} - ${B2_U} = ${B2.N - B2_U}$ are divisible by neither.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'three-sets',
      title: 'Inclusion–exclusion for three sets',
      scene(s) {
        const v = s.venn({ ...THREE_VENN, visible: false });
        const at = ATOMS3.map((a) => v.regionCenter(a.code).local);
        const lines = [
          tl(s, '|A \\cup B \\cup C| =', 470, 120, { size: 32 }),
          tl(s, '\\phantom{-}\\,|A| + |B| + |C|', 470, 175, { size: 32, color: C.blue }),
          tl(s, '-\\,|A \\cap B| - |A \\cap C|', 470, 230, { size: 32, color: C.red }),
          tl(s, '-\\,|B \\cap C|', 470, 285, { size: 32, color: C.red }),
          tl(s, '+\\,|A \\cap B \\cap C|', 470, 340, { size: 32, color: C.green }),
        ];
        const rule = note(s, 'add the singles, subtract the pairs, add the triple', 470, 425, { width: 420, color: C.ink });
        const once = note(s, 'every region counted exactly once', 470, 505, { width: 420, color: C.green });
        return { v, at, lines, rule, once };
      },
      steps: [
        {
          say: 'Now three sets. Adding the three sizes counts a region inside one circle once, inside two circles twice, and the centre three times.',
          do: async (s, o) => {
            await o.v.fadeIn({ shift: [0, 0] });
            await s.all(o.v.outline('A', 'blue'), o.v.outline('B', 'red'), o.v.outline('C', 'teal'), o.lines[0].write(), o.lines[1].write());
            await setTallies(s, o, ATOMS3, ATOMS3.map((a) => tallyAfter(a.m, 0)), tallyColor);
          },
        },
        {
          say: 'Subtract the three pairwise overlaps. The two-circle regions drop to one, but the centre lies in all three overlaps, so it drops all the way to zero.',
          do: async (s, o) => {
            await s.all(o.lines[2].write(), o.lines[3].write());
            await setTallies(s, o, ATOMS3, ATOMS3.map((a) => tallyAfter(a.m, 1)), tallyColor);
          },
        },
        {
          say: 'So add the triple intersection back once. Now every region is counted exactly once.',
          do: async (s, o) => {
            await o.lines[4].write();
            await setTallies(s, o, ATOMS3, ATOMS3.map((a) => tallyAfter(a.m, 2)), tallyColor);
            await o.once.fadeIn();
          },
        },
        {
          say: 'That is inclusion–exclusion for three sets: add the singles, subtract the pairs, add back the triple.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await s.all(...o.lines.map((l) => l.indicate({ scale: 1.04 })));
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'three-example',
      title: 'Three conditions on bit strings',
      scene(s) {
        const v = s.venn({ ...THREE_VENN, visible: false });
        const defs = [
          note(s, '$A$: starts with $11$', 455, 105, { color: C.blue }),
          note(s, '$B$: ends with $00$', 455, 145, { color: C.red }),
          note(s, '$C$: a palindrome', 455, 185, { color: C.teal }),
        ];
        const singles = tl(s, `|A| = ${X3_N.A},\\ |B| = ${X3_N.B},\\ |C| = ${X3_N.C}`, 455, 245, { size: 30 });
        const pairs = [
          tl(s, `|A \\cap B| = ${X3_AB}`, 455, 300, { size: 30 }),
          tl(s, X3_AC === X3_BC ? `|A \\cap C| = |B \\cap C| = ${X3_AC}` : `|A \\cap C| = ${X3_AC},\\ |B \\cap C| = ${X3_BC}`, 455, 350, { size: 30 }),
        ];
        const triple = tl(s, `|A \\cap B \\cap C| = ${X3_ABC}`, 455, 410, { size: 30 });
        const res = tl(s, `|A \\cup B \\cup C| = ${X3_SINGLES} - ${X3_PAIRS} + ${X3_ABC}`, 455, 480, { size: 32, color: C.green });
        const res2 = tl(s, `= ${X3_U}`, 590, 535, { size: 32, color: C.green });
        return { v, defs, singles, pairs, triple, res, res2 };
      },
      steps: [
        {
          say: 'How many 8-bit strings start with one one, end with zero zero, or read the same backwards? Fixing two bits leaves six free, so $A${A} and $B${B} each have sixty four. A palindrome is fixed by its first four bits: sixteen.',
          do: async (s, o) => {
            await s.all(o.v.fadeIn({ shift: [0, 0] }), s.stagger(o.defs.map((m) => () => m.fadeIn()), 250));
            await o.singles.write();
          },
        },
        {
          say: 'Starting with one one and ending with zero zero fixes four bits: sixteen. A palindrome that starts with one one must also end with one one, leaving four; the same goes for $B${B} and $C${C}.',
          do: (s, o) => s.stagger(o.pairs.map((m) => () => m.write()), 400),
        },
        {
          say: 'All three at once is impossible: a palindrome ending in zero zero starts with zero zero, not one one. The triple is empty.',
          do: async (s, o) => {
            await o.triple.write();
            await o.v.count('A&B&C', String(X3_ABC), { color: 'yellow' });
          },
        },
        {
          say: 'So the union has one hundred and forty four, minus twenty four, plus zero: one hundred and twenty. The region counts, found by listing all two hundred and fifty six strings, add up to the same.',
          do: async (s, o) => {
            await o.res.write();
            await o.res2.write();
            await s.stagger(X3_REGIONS.filter((r) => r.code !== 'A&B&C').map((r) => () => o.v.count(r.code, String(r.n))), 150);
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'none-of-three',
      title: 'Divisible by none of them',
      scene(s) {
        const { N, ds, singles, pairs, triple, S1, S2, union, none } = N3;
        const q = s.text(`Integers from 1 to ${N} divisible by none of ${ds.join(', ')}`, { x: 480, y: 60, size: 32, color: C.ink, visible: false });
        const CX = [175, 425, 675];
        const row = (label, cells, sum, y, color) => ({
          label: note(s, label, 50, y - 48, { color }),
          cells: cells.map((c, i) => tc(s, c, CX[i], y, { size: 30, color })),
          plus: cells.slice(1).map((_, i) => tc(s, '+', (CX[i] + CX[i + 1]) / 2, y, { size: 30, color: C.muted })),
          sum: cells.length > 1 ? tl(s, `= ${sum}`, 805, y, { size: 30, color }) : null,
        });
        const r1 = row('singles', singles.map((t) => `\\lfloor ${N}/${t.d} \\rfloor = ${t.n}`), S1, 160, C.blue);
        const r2 = row('pairs', pairs.map((p) => `\\lfloor ${N}/${p.l} \\rfloor = ${p.n}`), S2, 262, C.red);
        const lcms = pairs.map((p, i) => s.text(`lcm(${p.x}, ${p.y}) = ${p.l}`, { x: CX[i], y: 308, size: 30, color: C.yellow, visible: false }));
        const r3 = row('triple', [`\\lfloor ${N}/${triple.l} \\rfloor = ${triple.n}`], triple.n, 405, C.teal);
        const lcm3 = s.text(`lcm(${ds.join(', ')}) = ${triple.l}`, { x: CX[1], y: 405, size: 30, color: C.yellow, visible: false });
        const r4 = tl(s, `\\text{union: } ${S1} - ${S2} + ${triple.n} = ${union}`, 50, 470, { size: 32 });
        const r5 = tl(s, `\\text{none: } ${N} - ${union} = ${none}`, 50, 532, { size: 34, color: C.green });
        return { q, r1, r2, lcms, r3, lcm3, r4, r5 };
      },
      steps: [
        {
          say: 'Now combine both tools. How many numbers from one to six hundred are divisible by none of four, six and ten? First the singles: three hundred and ten.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await o.r1.label.fadeIn();
            await s.stagger(rowSeq(o.r1).map((m) => () => m.write({ duration: 500 })), 150);
          },
        },
        {
          say: 'For the pairs, divisible by four and six means divisible by twelve, their least common multiple, not twenty four. Multiplying the divisors would undercount the overlaps.',
          do: async (s, o) => {
            await o.r2.label.fadeIn();
            await s.stagger(o.lcms.map((m) => () => m.fadeIn()), 250);
            await s.stagger(rowSeq(o.r2).map((m) => () => m.write({ duration: 500 })), 150);
          },
        },
        {
          say: 'All three share the least common multiple sixty, so the triple holds ten. The union is three hundred and ten, minus one hundred, plus ten: two hundred and twenty.',
          do: async (s, o) => {
            await s.all(o.r3.label.fadeIn(), o.lcm3.fadeIn(), o.r3.cells[0].write());
            await o.r4.write();
          },
        },
        {
          say: 'And the numbers in none of the sets are the complement of that union: six hundred minus two hundred and twenty, three hundred and eighty.',
          do: (s, o) => o.r5.write(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-three',
      kind: 'workout',
      title: 'Three divisors',
      say: 'Grab paper. Use least common multiples for the overlaps, and watch whether the question wants the union or its complement.',
      ...divItem(WO_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 300; tries++) {
          const ds = rand.shuffle(WO_POOL).slice(0, 3).sort((a, b) => a - b);
          const [a, b, c] = ds;
          if (b % a === 0 || c % a === 0 || c % b === 0) continue;
          const N = 10 * rand.int(15, 100);
          const shared = [[a, b], [a, c], [b, c]].some(([x, y]) => lcm(x, y) < x * y);
          if (!shared || lcm(lcm(a, b), c) > N / 2) continue;
          return divItem({ N, ds, mode: rand.pick(['none', 'some']) });
        }
        return divItem(WO_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-ie',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the two tools in your own words.',
      prompt: 'Explain why the three-set inclusion–exclusion formula adds $|A \\cap B \\cap C|$ back at the end, by following how often an element in exactly one, exactly two, or all three sets is counted. Then say when counting by complement is the better route.',
      points: [
        'An element in exactly one set is counted once by the singles and never subtracted.',
        'An element in exactly two sets is counted twice by the singles and subtracted once by the pairs: once in total.',
        'An element in all three is added three times, subtracted three times (it is in every pair), so it must be added back once.',
        'Counting by complement, $|P| = |U| - |\\overline{P}|$, helps when the complement is one simple case, as with "at least one", which flips to "none".',
        'The elements in none of the sets are $|U| - |A \\cup B \\cup C|$: inclusion–exclusion, then the complement.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Complement: $|P| = |U| - |\\overline{P}|$. "At least one" flips to "none".', 95),
          recapItem(s, '• Two sets: $|A \\cup B| = |A| + |B| - |A \\cap B|$.', 180),
          recapItem(s, '• Pairwise disjoint sets just add: nothing is counted twice.', 265),
          recapItem(s, '• Three sets: add the singles, subtract the pairs, add the triple.', 350),
          recapItem(s, 'Next: the pigeonhole principle, where counting proves that something must exist.', 460, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'When the complement is simpler, count it and subtract from the total. "At least one" flips to "none".',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For two sets, add the sizes and subtract the overlap once, because it was counted twice.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Sets that are pairwise disjoint just add.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For three sets, add the singles, subtract the pairs, and add back the triple.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: the pigeonhole principle, where a count proves that something must exist.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
