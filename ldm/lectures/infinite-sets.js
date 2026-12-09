/**
 * Lecture 23 · Countable and uncountable sets (ldm/PLAN.md). CSE 2400 schedule: Oct 13.
 *
 * Beat design:
 *   finite-count        counting four servers is a bijection onto {1, 2, 3, 4}; finite sets and |A| = n defined by bijections
 *   same-size           |A| = |B| means a bijection exists; n ↦ 2n pairs ℕ with the even naturals, a proper subset of the same size
 *   integers-countable  listing 0, 1, 2, … never reaches −1; the zigzag 0, 1, −1, 2, −2, … is a bijection ℕ → ℤ; countable, uncountable
 *   try-bijection       which of four maps ℕ → ℤ is a bijection (computed witnesses for the others)
 *   rationals           a grid of p/q walked diagonal by diagonal, duplicates skipped: ℚ⁺ is listed, then 0 and the negatives interleaved
 *   strings             binary strings in shortlex order with their positions; position = 2^ℓ − 1 + value; the dictionary-order trap; programs are countable
 *   wo-position         the position of a binary string in the shortlex list (generate)
 *   decimals            digits of 3/7, reading off d₃ and d₂₀; 0.4999… = 0.5 has two names, so the construction uses only 5s and 6s
 *   diagonal            Cantor: any list f(1), f(2), … of reals in (0, 1) misses the diagonal number; (0, 1) and ℝ are uncountable
 *   try-diagonal        build the first four digits of the diagonal number for a given list and rule
 *   bit-sequences       decision problems are infinite bit sequences; flipping the diagonal of a program list gives a problem no program solves
 *   subset-rule         subsets of countable sets are countable, supersets of uncountable sets uncountable; primes, ℝ ⊇ (0, 1), the ℤ ⊆ ℝ trap
 *   try-countable       select every countable set among six
 *   explain-diagonal    why the diagonal number is missing from every list, and why the argument proves nothing about ℚ
 *   recap               the five ideas, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`infinite-sets data check failed: ${msg}`);
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
/** Digits d₁ … d_m of p/q (0 < p/q < 1), exact. */
const digitsOf = (p, q, m) => range(1, m).map((i) => Number(((BigInt(p) * 10n ** BigInt(i)) / BigInt(q)) % 10n));
const negTex = (v) => (v < 0 ? `-${-v}` : String(v));

// finite-count
const SERVERS = ['\\text{dns}', '\\text{web}', '\\text{db}', '\\text{mail}'];
const COUNT_ARROWS = SERVERS.map((_, i) => [i, i]);

// same-size: n ↦ 2n
const SS_N = range(0, 6);
const SS_E = SS_N.map((n) => 2 * n);

// integers-countable: the zigzag f: ℕ → ℤ
const zig = (n) => (n % 2 === 1 ? (n + 1) / 2 : -n / 2);
const ZN = range(0, 7);
const ZZ = ZN.map(zig);
expect(new Set(range(0, 400).map(zig)).size === 401 && range(-100, 100).every((z) => range(0, 400).some((n) => zig(n) === z)), 'zigzag bijection');

// try-bijection: test each candidate on a window (one-to-one on 0..400, onto −100..100)
const BIJ = [
  { id: 'a', label: '$f(n) = n - 5$', f: (n) => n - 5 },
  { id: 'b', label: '$g(n) = (-1)^n \\, n$', f: (n) => (n % 2 ? -n : n) },
  { id: 'c', label: '$h(n) = (-1)^n \\lceil n/2 \\rceil$', f: (n) => (n % 2 ? -1 : 1) * Math.ceil(n / 2) },
  { id: 'd', label: '$k(n) = \\lceil n/2 \\rceil$', f: (n) => Math.ceil(n / 2) },
].map((c) => {
  const outs = range(0, 400).map(c.f);
  const missed = range(0, 200).map(zig).find((z) => !outs.includes(z)); // smallest |z| first
  const dupAt = outs.findIndex((v, i) => outs.indexOf(v) !== i);
  return { ...c, missed, dup: dupAt < 0 ? undefined : [outs.indexOf(outs[dupAt]), dupAt] };
});
const BIJ_ANSWER = BIJ.filter((c) => c.missed === undefined && c.dup === undefined).map((c) => c.id);
expect(BIJ_ANSWER.length === 1, 'one bijection');
const BIJ_C = BIJ.find((c) => c.id === BIJ_ANSWER[0]);
const BIJ_A_MISS = BIJ[0].missed;
const BIJ_B_MISS = BIJ[1].missed;
const BIJ_D = BIJ[3];

// rationals: zigzag over the p/q grid, diagonals p + q = 2 … 6, alternate directions
const RQ = 5;
const RQ_PATH = range(2, RQ + 1).flatMap((sum) => {
  const ps = range(1, sum - 1);
  return (sum % 2 ? ps : ps.reverse()).map((p) => ({ p, q: sum - p, dup: gcd(p, sum - p) > 1 }));
});
const RQ_LIST = RQ_PATH.filter((c) => !c.dup);
const fracTex = ({ p, q }) => (q === 1 ? String(p) : `\\tfrac{${p}}{${q}}`);
const Q_ALL = ['0', ...RQ_LIST.slice(0, 3).flatMap((c) => [fracTex(c), `-${fracTex(c)}`])];

// strings: shortlex order
const shortlex = (L) => range(0, L).flatMap((l) => range(0, 2 ** l - 1).map((v) => (l ? v.toString(2).padStart(l, '0') : '')));
const posOf = (w) => 2 ** w.length - 1 + (w ? parseInt(w, 2) : 0);
const STR_LEN = 3;
const STR_LIST = shortlex(STR_LEN);
expect(STR_LIST.every((w, i) => posOf(w) === i), 'shortlex positions');
const STR_EX = '101';
const STR_EX_POS = posOf(STR_EX);
const strTex = (w) => (w ? `\\mathtt{${w}}` : '\\varepsilon');

// wo-position
function positionItem(w) {
  const L = w.length;
  const val = parseInt(w, 2);
  const pos = 2 ** L - 1 + val;
  expect(shortlex(L).indexOf(w) === pos, `position of ${w}`);
  return {
    prompt: `List every binary string in **shortlex** order: by length first, and in increasing binary value within one length, so the list starts $\\varepsilon, \\mathtt{0}, \\mathtt{1}, \\mathtt{00}, \\mathtt{01}, \\dots$ with the empty string $\\varepsilon$ at position $0$. At which position is $\\mathtt{${w}}$?`,
    answer: { type: 'number', value: String(pos) },
    hints: [
      `First count the strings shorter than $${L}$: there are $2^0 + 2^1 + \\dots + 2^{${L - 1}}$ of them.`,
      `Within length $${L}$, the strings come in the order of their binary values, starting at $${'0'.repeat(L)}_2 = 0$.`,
    ],
    solution: [
      `Shorter strings: $2^0 + 2^1 + \\dots + 2^{${L - 1}} = 2^{${L}} - 1 = ${2 ** L - 1}$. They take positions $0$ to $${2 ** L - 2}$.`,
      `$\\mathtt{${w}}$ read in binary is $${val}$, so it is the string with offset $${val}$ among those of length $${L}$.`,
      `Position $= ${2 ** L - 1} + ${val} = ${pos}$.`,
    ],
  };
}
const POS_FIXED = '0110';

// decimals: 3/7
const DEC = { p: 3, q: 7 };
const DEC_DIG = digitsOf(DEC.p, DEC.q, 24);
const DEC_SHOW = 12;
const DEC_I = 3;
const DEC_J = 20;
const DEC_PERIOD = 6;
expect(DEC_DIG[DEC_J - 1] === DEC_DIG[((DEC_J - 1) % DEC_PERIOD)], 'period');
const DEC_J_RED = ((DEC_J - 1) % DEC_PERIOD) + 1;
const DEC_HERO = `\\tfrac{${DEC.p}}{${DEC.q}} = 0.${DEC_DIG.slice(0, DEC_SHOW).map((d, i) => `\\part{d${i + 1}}{${d}}`).join('')}\\ldots`;

// diagonal: a list of five fractions
const DG_FRACS = [[2, 7], [5, 11], [1, 3], [7, 13], [9, 17]];
const DG_M = 6;
const DG_ROWS = DG_FRACS.map(([p, q]) => digitsOf(p, q, DG_M));
const cantor = (d) => (d === 5 ? 6 : 5);
const DG_DIAG = DG_ROWS.map((r, k) => r[k]);
const DG_NEW = DG_DIAG.map(cantor);
expect(DG_DIAG.includes(5) && DG_NEW.every((d, k) => d !== DG_ROWS[k][k]), 'diagonal');

// try-diagonal
const TD_ROWS = [[3, 1, 4, 1], [2, 7, 1, 8], [1, 4, 1, 4], [5, 7, 7, 2]];
const TD_RULE = (d) => (d === 1 ? 2 : 1);
const tdStr = (ds) => `0.${ds.join('')}\\ldots`;
const TD_OK = TD_ROWS.map((r, k) => TD_RULE(r[k]));
const TD_PLAIN = TD_ROWS.map((r, k) => r[k]);
const TD_ROW1 = TD_ROWS[0].map(TD_RULE);
const TD_ANTI = TD_ROWS.map((r, k) => TD_RULE(r[r.length - 1 - k]));
const TD_CHOICES = [
  { id: 'a', ds: TD_PLAIN },
  { id: 'b', ds: TD_OK },
  { id: 'c', ds: TD_ROW1 },
  { id: 'd', ds: TD_ANTI },
];
expect(new Set(TD_CHOICES.map((c) => c.ds.join(''))).size === 4, 'distinct diagonal choices');
expect(TD_OK.every((d, k) => d !== TD_ROWS[k][k]), 'differs on diagonal');

// bit-sequences: program k's answers on inputs 1 … 6
const BS_K = 5;
const BS_M = 6;
const BS_ROWS = range(1, BS_K).map((k) => range(1, BS_M).map((j) => ((3 * k + 5 * j + k * j) % 7 < 3 ? 1 : 0)));
const BS_NEW = BS_ROWS.map((r, k) => 1 - r[k]);

// subset-rule: naturals 0..14 and the primes among them
const isPrime = (n) => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d !== 0);
const SR_N = range(0, 14);
const SR_P = SR_N.filter(isPrime);

// try-countable
const TC = [
  { id: 'a', label: 'the even integers', countable: true, why: 'Countable: $n \\mapsto 2n$ is a bijection from $\\mathbb{Z}$, which is countable.' },
  { id: 'b', label: '$\\mathbb{Q} \\cap [0, 1]$, the rationals from $0$ to $1$', countable: true, why: 'Countable: a subset of the countable set $\\mathbb{Q}$.' },
  { id: 'c', label: 'all Python programs', countable: true, why: 'Countable: every program is a finite string over a finite alphabet, and shortlex order lists them.' },
  { id: 'd', label: 'the real numbers between $0$ and $0.001$', countable: false, why: 'Uncountable: $x \\mapsto x / 1000$ is a bijection from $(0, 1)$ onto it, and $(0, 1)$ is uncountable.' },
  { id: 'e', label: 'all infinite bit sequences', countable: false, why: 'Uncountable: flipping the diagonal of any list builds a sequence the list misses.' },
  { id: 'f', label: '$\\mathbb{Z} \\times \\mathbb{Z}$, the integer grid points', countable: true, why: 'Countable: walk the grid diagonal by diagonal (or in a spiral), exactly as for the fractions $p/q$.' },
];
const TC_ANSWER = TC.filter((c) => c.countable).map((c) => c.id);

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** Two rows of values joined by vertical arrows (a bijection drawn as a pairing). */
function pairRows(s, { top, bottom, y1, y2, x0, dx, labels, colors = [C.blue, C.green] }) {
  const lab = labels.map((t, r) => tc(s, t, 75, r ? y2 : y1, { size: 36, color: C.muted }));
  const a = top.map((v, k) => tc(s, String(v), x0 + dx * k, y1, { size: 34, color: colors[0] }));
  const b = bottom.map((v, k) => tc(s, v, x0 + dx * k, y2, { size: 34, color: colors[1] }));
  const dotsA = tc(s, '\\cdots', x0 + dx * top.length, y1, { size: 34, color: C.muted });
  const dotsB = tc(s, '\\cdots', x0 + dx * top.length, y2, { size: 34, color: C.muted });
  const arrows = top.map((_, k) => s.arrow(x0 + dx * k, y1 + 26, x0 + dx * k, y2 - 26, { color: C.muted, width: 3, visible: false }));
  return { lab, a, b, dotsA, dotsB, arrows };
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'infinite-sets',
  title: 'Countable and uncountable sets',
  goals: [
    'Define the cardinality of a finite set, and equal cardinality, with bijections',
    'Show that a set is countably infinite by listing it: $\\mathbb{Z}$, $\\mathbb{Q}$ and the set of strings',
    'Prove a set uncountable with Cantor\'s diagonal argument, using decimal digits or bits',
    'Decide countability with the subset rule, and see why some problems have no program',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'finite-count',
      title: 'Counting is a bijection',
      scene(s) {
        const d = s.mapDiagram({ x: 260, y: 320, domain: SERVERS, codomain: ['1', '2', '3', '4'], arrows: [], labels: ['S', '{1, 2, 3, 4}'], name: 'f', gap: 280, visible: false });
        const size = tl(s, '|S| = 4', 560, 64, { size: 44, color: C.green });
        const how = note(s, 'one-to-one: nothing counted twice; onto: no number skipped', 560, 156, { width: 350, color: C.ink });
        const card = s.defCard({
          x: 695,
          y: 395,
          width: 440,
          body: 'A set $A$ is **finite** if it is empty or there is a bijection $f: A \\to \\{1, 2, \\dots, n\\}$ for some positive integer $n$; then $|A| = n$. A set that is not finite is **infinite**.',
          visible: false,
        });
        return { d, size, how, card };
      },
      steps: [
        {
          say: 'How do you count the servers in a rack? Point at each one and say the next number: one, two, three, four.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await s.stagger(COUNT_ARROWS.map(([i, j]) => () => o.d.addArrow(i, j)), 450);
          },
        },
        {
          say: 'That pointing is a bijection. No server gets two numbers, and no number is skipped, so the set has four elements.',
          do: async (s, o) => {
            await o.size.write();
            await o.how.fadeIn();
          },
        },
        {
          say: 'So the size of a finite set is defined by a bijection onto the numbers one to $n${n}. This definition needs no counting words at all, which is what lets it reach infinite sets.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'same-size',
      title: 'Same size means a bijection',
      scene(s) {
        const card = s.defCard({
          y: 125,
          width: 860,
          body: 'Sets $A$ and $B$ have the **same cardinality**, written $|A| = |B|$, if there is a bijection $f: A \\to B$.',
          visible: false,
        });
        const r = pairRows(s, { top: SS_N, bottom: SS_E.map(String), y1: 265, y2: 380, x0: 170, dx: 95, labels: ['\\mathbb{N}', 'E'] });
        const f = tc(s, 'f(n) = 2n, \\qquad f^{-1}(m) = \\tfrac{m}{2}', 480, 465, { size: 36, color: C.blue });
        const wow = tc(s, 'E \\subsetneq \\mathbb{N}, \\quad \\text{yet} \\quad |E| = |\\mathbb{N}|', 480, 535, { size: 36 });
        return { card, ...r, f, wow };
      },
      steps: [
        {
          say: 'Two sets have the same size exactly when their elements pair off perfectly: a bijection from one to the other.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Take the natural numbers and $E${E}, the even natural numbers.',
          do: (s, o) => showAll(s, [...o.lab, ...o.a, ...o.b, o.dotsA, o.dotsB]),
        },
        {
          say: 'Send each $n${n} to $2n${two n}. Every even number is hit exactly once, because halving undoes doubling, so this is a bijection.',
          do: async (s, o) => {
            await s.stagger(o.arrows.map((a) => () => a.draw()), 200);
            await o.f.write();
          },
        },
        {
          say: 'Here is the surprise: the evens are a proper subset of the naturals, yet the two sets have the same cardinality. For infinite sets, a part can be as big as the whole.',
          do: async (s, o) => {
            await o.wow.write();
            await s.ring(o.wow, { color: 'yellow', shape: 'box' });
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'integers-countable',
      title: 'Listing the integers',
      scene(s) {
        const r = pairRows(s, { top: ZN, bottom: ZZ.map(negTex), y1: 90, y2: 195, x0: 170, dx: 85, labels: ['\\mathbb{N}', '\\mathbb{Z}'] });
        const wrong = tl(s, '0,\\ 1,\\ 2,\\ 3,\\ 4,\\ 5,\\ \\dots', 150, 195, { size: 34, color: C.red });
        const wrongN = note(s, '$-1$ never gets a turn', 520, 195, { color: C.red });
        const f = tc(s, 'f(n) = \\begin{cases} \\tfrac{n+1}{2} & n \\text{ odd} \\\\[2pt] -\\tfrac{n}{2} & n \\text{ even} \\end{cases}', 480, 290, { size: 34, color: C.blue });
        const card = s.defCard({
          y: 466,
          width: 860,
          title: false,
          body: '**Countably infinite**: the same cardinality as $\\mathbb{N}$, so the set can be listed $a_0, a_1, a_2, \\dots$ with every element exactly once. **Countable**: finite or countably infinite. **Uncountable**: not countable.',
          visible: false,
        });
        return { ...r, wrong, wrongN, f, card };
      },
      steps: [
        {
          say: 'Can the integers be listed like the naturals? Listing zero, one, two, three and onwards never comes back for minus one.',
          do: async (s, o) => {
            await showAll(s, [o.lab[0], ...o.a, o.dotsA]);
            await o.wrong.write();
            await o.wrongN.fadeIn();
          },
        },
        {
          say: 'Zigzag instead: zero, then one, minus one, two, minus two, and so on. Every integer shows up at some finite position, exactly once.',
          do: async (s, o) => {
            await s.all(o.wrong.fadeOut(), o.wrongN.fadeOut());
            await showAll(s, [o.lab[1], o.dotsB]);
            await s.stagger(o.arrows.map((a, k) => () => s.all(a.draw(), o.b[k].fadeIn({ shift: [0, -10] }))), 300);
          },
        },
        {
          say: 'As a formula: an odd $n${n} goes to $n + 1${n plus one} over two, and an even $n${n} goes to minus $n${n} over two. That is a bijection from $\\mathbb{N}${the naturals} to $\\mathbb{Z}${the integers}.',
          do: (s, o) => o.f.write(),
        },
        {
          say: 'A set you can list like this is countably infinite. Countable means finite or countably infinite, and a set that is not countable is uncountable.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-bijection',
      kind: 'try',
      title: 'Which one lists every integer?',
      say: 'Try a few small inputs for each map, and look for an integer it misses or hits twice.',
      prompt: 'Which function from $\\mathbb{N}$ to $\\mathbb{Z}$ is a bijection? (Here $\\mathbb{N}$ starts at $0$.)',
      answer: { type: 'choice', value: BIJ_ANSWER[0] },
      choices: BIJ.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: `Not onto: the outputs start at $${negTex(BIJ[0].f(0))}$, so $${negTex(BIJ_A_MISS)}$ would need $n = ${negTex(BIJ_A_MISS + 5)}$, which is not in $\\mathbb{N}$.`,
          b: `Not onto: an odd $n$ gives a negative odd number and an even $n$ a nonnegative even one, so $${negTex(BIJ_B_MISS)}$ is never hit.`,
          c: `Yes: $h$ lists $${range(0, 6).map((n) => negTex(BIJ_C.f(n))).join(', ')}, \\dots$ Each nonzero integer appears once, from its odd or its even input.`,
          d: `Not one-to-one: $k(${BIJ_D.dup[0]}) = k(${BIJ_D.dup[1]}) = ${BIJ_D.f(BIJ_D.dup[0])}$. It also never outputs a negative number.`,
        }[c.id],
      })),
      hint: 'Write out the first seven outputs of each map.',
      solution: [
        `$h$ gives $${range(0, 8).map((n) => negTex(BIJ_C.f(n))).join(', ')}, \\dots$: a zigzag like the one in the lecture, starting on the negative side.`,
        `Every positive $m$ comes from $n = 2m$ and every negative $-m$ from $n = 2m - 1$, so $h$ is onto; no two inputs share an output, so it is one-to-one.`,
        `The others fail: $f$ misses $${negTex(BIJ_A_MISS)}$, $g$ misses $${negTex(BIJ_B_MISS)}$, and $k$ sends both $${BIJ_D.dup[0]}$ and $${BIJ_D.dup[1]}$ to $${BIJ_D.f(BIJ_D.dup[0])}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'rationals',
      title: 'Listing the rationals',
      scene(s) {
        const cx = (q) => 100 + 95 * (q - 1);
        const cy = (p) => 125 + 80 * (p - 1);
        const cells = {};
        for (const p of range(1, RQ)) for (const q of range(1, RQ)) cells[`${p}/${q}`] = tc(s, `${p}/${q}`, cx(q), cy(p), { size: 32 });
        const grid = Object.values(cells);
        const arrows = RQ_PATH.slice(1).map((c, i) => {
          const a = RQ_PATH[i];
          const [x1, y1, x2, y2] = [cx(a.q), cy(a.p), cx(c.q), cy(c.p)];
          const L = Math.hypot(x2 - x1, y2 - y1);
          const [ux, uy] = [(x2 - x1) / L, (y2 - y1) / L];
          return s.arrow(x1 + ux * 30, y1 + uy * 24, x2 - ux * 30, y2 - uy * 24, { color: C.orange, width: 3, visible: false });
        });
        const gridN = note(s, 'row $p$, column $q$: the fraction $p/q$', 60, 520, { width: 440 });
        const listH = note(s, 'the list of $\\mathbb{Q}^+$', 560, 75);
        const list = RQ_LIST.map((c, k) => tc(s, fracTex(c), 580 + 115 * (k % 3), 135 + 62 * Math.floor(k / 3), { size: 34, color: C.green }));
        const all = [
          tl(s, `\\mathbb{Q}: \\ ${Q_ALL.slice(0, 3).join(',\\ ')},`, 560, 371, { size: 32, color: C.blue }),
          tl(s, `${Q_ALL.slice(3).map((t) => t.replaceAll('\\tfrac', '\\dfrac')).join(',\\ ')},\\ \\dots`, 600, 436, { size: 32, color: C.blue }),
        ];
        const fin = note(s, '$p/q$ lies on diagonal $p + q$: a finite position', 560, 524, { width: 360, color: C.ink });
        return { cells, grid, arrows, gridN, listH, list, all, fin };
      },
      steps: [
        {
          say: 'Every positive rational is a fraction $p/q${p over q}, so it sits somewhere in this grid. Row $p${p}, column $q${q}.',
          do: (s, o) => showAll(s, [...o.grid, o.gridN]),
        },
        {
          say: 'Walk the grid one short diagonal at a time, back and forth. Write each new fraction into the list, and skip the ones you have already seen, like two over two.',
          do: async (s, o) => {
            await o.listH.fadeIn();
            let k = 0;
            const first = o.cells[`${RQ_PATH[0].p}/${RQ_PATH[0].q}`];
            await s.all(first.recolor(C.green), o.list[k++].fadeIn({ shift: [0, 0] }));
            for (let i = 1; i < RQ_PATH.length; i++) {
              const c = RQ_PATH[i];
              await o.arrows[i - 1].draw({ duration: 220 });
              const cell = o.cells[`${c.p}/${c.q}`];
              if (c.dup) await cell.recolor(C.muted, { duration: 150 });
              else await s.all(cell.recolor(C.green, { duration: 150 }), o.list[k++].fadeIn({ shift: [0, 0], duration: 200 }));
            }
          },
        },
        {
          say: 'For all of $\\mathbb{Q}${the rationals}, start with zero, then follow each positive fraction with its negative.',
          do: (s, o) => s.all(...o.all.map((m) => m.write())),
        },
        {
          say: 'Each fraction sits on a diagonal of finite length, so the walk reaches it after finitely many steps. The rationals are countably infinite.',
          do: (s, o) => o.fin.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'strings',
      title: 'Listing all strings',
      scene(s) {
        const rowY = (l) => 80 + 96 * l;
        const items = STR_LIST.map((w, i) => {
          const l = w.length;
          const k = i - (2 ** l - 1);
          const x = 220 + 88 * k;
          return {
            w: tc(s, strTex(w), x, rowY(l), { size: 34 }),
            n: tc(s, String(i), x, rowY(l) + 48, { size: 30, color: C.orange }),
          };
        });
        const rowL = range(0, STR_LEN).map((l) => note(s, `length ${l}`, 50, rowY(l)));
        const exI = STR_LIST.indexOf(STR_EX);
        const pos = tl(s, '\\text{position}(w) = (2^{\\ell} - 1) + (w \\text{ read in binary})', 60, 466, { size: 32, color: C.blue });
        const ex = tl(s, `\\text{position}(\\mathtt{${STR_EX}}) = (2^{${STR_EX.length}} - 1) + ${parseInt(STR_EX, 2)} = ${STR_EX_POS}`, 60, 530, { size: 32, color: C.green });
        const trap = tl(s, '\\mathtt{0},\\ \\mathtt{00},\\ \\mathtt{000},\\ \\mathtt{0000},\\ \\dots', 60, 462, { size: 32, color: C.red });
        const trapN = note(s, 'dictionary order never reaches $\\mathtt{1}$', 465, 462, { color: C.red, width: 455 });
        const prog = note(s, 'Any finite alphabet works: the set of all programs is countable.', 60, 530, { width: 840, color: C.ink });
        return { items, rowL, exI, pos, ex, trap, trapN, prog };
      },
      steps: [
        {
          say: 'Now list every binary string. Sort them by length first: the empty string, then the two strings of length one, the four of length two, the eight of length three.',
          do: async (s, o) => {
            await showAll(s, o.rowL);
            await s.stagger(o.items.map((it) => () => it.w.fadeIn({ shift: [0, 8] })), 160);
          },
        },
        {
          say: 'Within one length, put them in order as binary numbers. Then number the whole list: every string, of any length, gets a finite position.',
          do: (s, o) => s.stagger(o.items.map((it) => () => it.n.fadeIn({ shift: [0, 0] })), 120),
        },
        {
          say: 'You can even compute the position. The shorter strings fill the first $2^{\\ell} - 1${two to the l, minus one} slots, and the string itself, read in binary, says how far along its row it is.',
          do: async (s, o) => {
            await o.pos.write();
            await s.ring(o.items[o.exI].w, { color: 'yellow' });
            await o.ex.write();
          },
        },
        {
          say: 'Here is the trap: dictionary order, $\\mathtt{0}${zero}, $\\mathtt{00}${zero zero}, $\\mathtt{000}${zero zero zero}, never finishes the zeros, so it never reaches the string one. Length first is what makes the list work, and since every program is a finite string, there are only countably many programs.',
          do: async (s, o) => {
            await s.all(o.pos.fadeOut(), o.ex.fadeOut());
            await s.all(o.trap.write(), o.trapN.fadeIn());
            await o.prog.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-position',
      kind: 'workout',
      title: 'Where is this string?',
      say: 'Grab paper. Count the shorter strings first, then the offset within the length.',
      ...positionItem(POS_FIXED),
      generate(rand) {
        const L = rand.int(3, 6);
        const w = Array.from({ length: L }, () => rand.pick(['0', '1'])).join('');
        return positionItem(w);
      },
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'decimals',
      title: 'Reals as digit sequences',
      scene(s) {
        const gen = tc(s, 'x = 0.d_1 d_2 d_3 \\ldots, \\qquad d_i \\in \\{0, 1, \\dots, 9\\}', 480, 90, { size: 36 });
        const hero = tc(s, DEC_HERO, 480, 180, { size: 46, color: C.blue });
        const read = tc(s, `d_${DEC_I} = ${DEC_DIG[DEC_I - 1]}, \\qquad d_{${DEC_J}} = d_{${DEC_J_RED}} = ${DEC_DIG[DEC_J - 1]}`, 480, 265, { size: 36, color: C.green });
        const two = tc(s, '0.4999\\ldots = 0.5000\\ldots', 480, 360, { size: 42 });
        const twoN = s.text('two decimal names for one number', { x: 480, y: 420, size: 30, color: C.muted, visible: false });
        const fix = s.text('Build new numbers from the digits 5 and 6 only: they have exactly one name.', { x: 480, y: 505, size: 30, width: 820, color: C.ink, visible: false });
        return { gen, hero, read, two, twoN, fix };
      },
      steps: [
        {
          say: 'Every real number between zero and one has a decimal expansion: zero point, then an endless sequence of digits $d_1${d one}, $d_2${d two}, $d_3${d three}, and so on.',
          do: (s, o) => o.gen.write(),
        },
        {
          say: 'Three sevenths is zero point four two eight five seven one, repeating forever.',
          do: (s, o) => o.hero.write({ duration: 1400 }),
        },
        {
          say: 'Its third digit is eight. The block repeats every six digits, so the twentieth digit equals the second, which is two.',
          do: async (s, o) => {
            await s.ring([o.hero, `d${DEC_I}`], { color: 'yellow' });
            await s.ring([o.hero, `d${DEC_J_RED}`], { color: 'green' });
            await o.read.write();
          },
        },
        {
          say: 'One wrinkle: zero point four nine nine nine, forever, equals zero point five. A few numbers have two names, one ending in nines and one in zeros. Building numbers only from fives and sixes avoids that.',
          do: async (s, o) => {
            await o.two.write();
            await o.twoN.fadeIn();
            await o.fix.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'diagonal',
      title: 'Cantor\'s diagonal argument',
      scene(s) {
        const g = s.digitGrid({ x: 290, y: 290, rows: DG_ROWS, size: 36, visible: false });
        const sup = note(s, 'Suppose $f: \\mathbb{Z}^+ \\to (0, 1)$ is onto: row $k$ is $f(k)$.', 560, 110, { width: 360, color: C.ink });
        const rule = note(s, 'digit $k$ of $x$: 5, or 6 if digit $k$ of $f(k)$ is 5', 560, 240, { width: 360, color: C.red });
        const miss = tl(s, 'x \\neq f(k) \\text{ for every } k', 560, 360, { size: 34, color: C.red });
        const st = s.stamp('$(0, 1)$ is uncountable', { x: 720, y: 460, color: 'green', size: 32 });
        const real = note(s, 'and so is $\\mathbb{R}$', 600, 535, { color: C.ink });
        return { g, sup, rule, miss, st, real };
      },
      steps: [
        {
          say: 'Suppose someone hands you a list $f(1)${f of one}, $f(2)${f of two}, and so on, and claims it contains every real number between zero and one.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await o.sup.fadeIn();
          },
        },
        {
          say: 'Look down the diagonal: the first digit of the first number, the second digit of the second, and so on.',
          do: (s, o) => o.g.highlightDiagonal(),
        },
        {
          say: 'Build a new number $x${x}: its $k${k}th digit is five, unless the diagonal digit is five, in which case it is six. So $x${x} differs from the $k${k}th number in the $k${k}th digit.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await o.g.buildDiagonal({ change: (d) => cantor(Number(d)) });
          },
        },
        {
          say: 'So $x${x} is not on the list anywhere, yet it is a real number between zero and one. Every list misses something: the interval is uncountable, and so is the whole real line.',
          do: async (s, o) => {
            await o.miss.write();
            await o.st.slam();
            await o.real.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'try-diagonal',
      kind: 'try',
      title: 'Build the diagonal number',
      say: 'Read the diagonal first, then apply the rule digit by digit.',
      prompt: `A list starts $f(1) = ${tdStr(TD_ROWS[0])}$, $f(2) = ${tdStr(TD_ROWS[1])}$, $f(3) = ${tdStr(TD_ROWS[2])}$, $f(4) = ${tdStr(TD_ROWS[3])}$. Build $x$ with this rule: digit $k$ of $x$ is $2$ if digit $k$ of $f(k)$ is $1$, and $1$ otherwise. What are the first four digits of $x$?`,
      answer: { type: 'choice', value: 'b' },
      choices: TD_CHOICES.map((c) => ({
        id: c.id,
        label: `$${tdStr(c.ds)}$`,
        why: {
          a: 'That is the diagonal itself, unchanged. It might be on the list; the point is to change every diagonal digit.',
          b: `Yes: the diagonal digits are $${TD_PLAIN.join(', ')}$, and the rule turns them into $${TD_OK.join(', ')}$. Now $x$ differs from $f(k)$ in digit $k$.`,
          c: 'That applies the rule to the digits of $f(1)$ only. Digit $k$ must come from row $k$.',
          d: 'That reads the other diagonal, from top right to bottom left. Use digit $k$ of row $k$.',
        }[c.id],
      })),
      hint: 'The diagonal digits are the first digit of $f(1)$, the second of $f(2)$, the third of $f(3)$ and the fourth of $f(4)$.',
      solution: [
        `The diagonal digits are $${TD_PLAIN.join(', ')}$.`,
        `The rule replaces a $1$ by $2$ and anything else by $1$: $${TD_OK.join(', ')}$. So $x = ${tdStr(TD_OK)}$.`,
        'By construction $x$ differs from $f(1)$ in the first digit, from $f(2)$ in the second, and so on, so it is none of them.',
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'bit-sequences',
      title: 'More problems than programs',
      scene(s) {
        const g = s.digitGrid({ x: 270, y: 290, rows: BS_ROWS, rowLabels: range(1, BS_K).map((k) => `P_${k}`), prefix: '', label: 'D', size: 36, visible: false });
        const what = note(s, 'row $k$: what program $P_k$ answers on inputs 1, 2, 3, … (1 = yes)', 540, 120, { width: 380, color: C.ink });
        const flip = note(s, 'flip the diagonal: $D$ answers the opposite of $P_k$ on input $k$', 540, 250, { width: 380, color: C.red });
        const none = note(s, 'No program in the list decides $D$.', 540, 360, { width: 380, color: C.red });
        const big = note(s, 'Bit sequences, and the subsets of $\\mathbb{N}$, are uncountable; programs are countable.', 540, 485, { width: 380, color: C.green });
        return { g, what, flip, none, big };
      },
      steps: [
        {
          say: 'A decision problem answers yes or no for every input one, two, three, and so on: an infinite sequence of bits. Programs are finite strings, so they can be listed $P_1${P one}, $P_2${P two}, and onwards.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await o.what.fadeIn();
          },
        },
        {
          say: 'Run the diagonal argument with bits. Define a problem $D${D} that answers the opposite of program $k${k} on input $k${k}.',
          do: async (s, o) => {
            await o.g.highlightDiagonal();
            await o.flip.fadeIn();
            await o.g.buildDiagonal({ change: (d) => 1 - Number(d) });
          },
        },
        {
          say: 'Every program disagrees with $D${D} on at least one input, its own number. So no program solves $D${D}.',
          do: (s, o) => o.none.fadeIn(),
        },
        {
          say: 'So infinite bit sequences, which are the same as subsets of the naturals, are uncountable, while programs are countable. Some problems have no program at all, and later in the course you will meet a famous one.',
          do: (s, o) => o.big.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'subset-rule',
      title: 'Countability and subsets',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Subsets',
          y: 146,
          width: 860,
          body: 'If $A \\subseteq B$ and $B$ is countable, then $A$ is countable. Equivalently: if $A$ is uncountable, then so is every set containing it.',
          visible: false,
        });
        const nums = SR_N.map((n, i) => tc(s, String(n), 80 + 52 * i, 290, { size: 34 }));
        const dots = tc(s, '\\cdots', 80 + 52 * SR_N.length, 290, { size: 34, color: C.muted });
        const primes = tl(s, `\\text{primes: } ${SR_P.join(',\\ ')},\\ \\dots \\text{ still a list}`, 70, 360, { size: 34, color: C.green });
        const reals = tl(s, '(0, 1) \\subseteq \\mathbb{R} \\text{ and } (0, 1) \\text{ uncountable} \\implies \\mathbb{R} \\text{ uncountable}', 50, 425, { size: 30, color: C.blue });
        const trap = tl(s, '\\mathbb{Z} \\subseteq \\mathbb{R}, \\text{ but } \\mathbb{Z} \\text{ is countable}', 70, 487, { size: 34, color: C.red });
        const trapN = note(s, 'no rule for subsets of an uncountable set', 70, 540, { color: C.red, width: 700 });
        return { card, nums, dots, primes, reals, trap, trapN };
      },
      steps: [
        {
          say: 'One theorem saves a lot of work. A subset of a countable set is countable, and turned around, a set containing an uncountable set is uncountable.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Why? Take the list of the bigger set and cross out everything not in the subset. What is left is still a list. The primes, crossed out of the natural numbers, are countable.',
          do: async (s, o) => {
            await showAll(s, [...o.nums, o.dots]);
            await s.all(...SR_N.map((n, i) => o.nums[i].recolor(SR_P.includes(n) ? C.green : C.muted)));
            await o.primes.write();
          },
        },
        {
          say: 'The other direction: the interval from zero to one sits inside $\\mathbb{R}${the reals} and is uncountable, so $\\mathbb{R}${the reals} is uncountable too.',
          do: (s, o) => o.reals.write(),
        },
        {
          say: 'The trap: a subset of an uncountable set can go either way. The integers sit inside the reals, and they are countable.',
          do: async (s, o) => {
            await o.trap.write();
            await o.trapN.fadeIn();
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'try-countable',
      kind: 'try',
      title: 'Countable or not?',
      say: 'For each set, look for a listing, a subset relation, or a diagonal argument.',
      prompt: 'Select every **countable** set.',
      answer: { type: 'multi', value: TC_ANSWER },
      choices: TC.map((c) => ({ id: c.id, label: c.label, why: c.why })),
      hint: 'A finite string, a pair of integers or a fraction can be listed; a real number or an infinite sequence of choices cannot.',
      solution: [
        `Countable: ${TC.filter((c) => c.countable).map((c) => c.label).join('; ')}. Each is listed directly or is a subset of a listed set.`,
        `Uncountable: ${TC.filter((c) => !c.countable).map((c) => c.label).join('; ')}. A diagonal argument (or a bijection with $(0, 1)$) shows that every list misses something.`,
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-diagonal',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the diagonal argument in your own words.',
      prompt: 'Explain why the number built by the diagonal argument cannot appear anywhere in a list $f(1), f(2), f(3), \\dots$ of reals in $(0, 1)$, and what that proves. Then explain why the same construction applied to a list of all rationals in $(0, 1)$ gives no contradiction.',
      points: [
        'The new number $x$ is built so that its $k$th digit differs from the $k$th digit of $f(k)$, for every $k$.',
        'So $x \\neq f(k)$ for every $k$ (using only digits 5 and 6 avoids the two-names problem), yet $x$ is in $(0, 1)$: no list is onto, so $(0, 1)$ is uncountable.',
        'For a list of all rationals the same $x$ is built, but nothing says $x$ is rational: its digits need not repeat.',
        'So $x$ being missing from the list is no contradiction; the rationals really are countable.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $|A| = |B|$ means a bijection $A \\to B$ exists; for infinite sets a part can be as big as the whole.', 90),
          recapItem(s, '• Countably infinite = listable $a_0, a_1, \\dots$: $\\mathbb{Z}$ by zigzag, $\\mathbb{Q}$ by diagonals, strings by length.', 180),
          recapItem(s, '• Cantor\'s diagonal: a number that differs from row $k$ in digit $k$ is on no list, so $\\mathbb{R}$ is uncountable.', 270),
          recapItem(s, '• Subsets of countable sets are countable; programs are countable, problems are not.', 360),
          recapItem(s, 'Next: sequences, sums and induction.', 465, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Two sets have the same size when a bijection pairs them up, and for infinite sets a part can be as large as the whole.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A set is countably infinite when it can be listed: the integers by zigzag, the rationals by diagonals, strings by length.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The diagonal argument builds a number that no list contains, so the real numbers are uncountable.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Subsets of countable sets stay countable, and since programs are countable but problems are not, some problems have no program.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: sequences, sums, and proof by induction.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
