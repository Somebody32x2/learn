/**
 * Lecture 19 · Functions, floor and ceiling (ldm/PLAN.md). CSE 2400 schedule: Oct 1.
 *
 * Beat design:
 *   assignment          a scheduler puts each process on one CPU core: arrow diagram, f: P → C, f(p₂) = c₃
 *   vocabulary          domain, codomain (target) and range f(P) on the same diagram; an idle core: range ⊆ codomain
 *   pairs               the same function as a roster of ordered pairs, a dot grid on P × C with one dot per row
 *   try-range           the range of "length of a string" on five strings (not ℕ, not the domain)
 *   well-defined        a lookup table with a missing key and one with a duplicated key: not well-defined
 *   formula-traps       x/2 on ℤ, 1/x on ℝ, ±√x: each fails, each is repaired by changing the sets
 *   try-well-defined    select every well-defined rule (a hidden tie in "nearest integer")
 *   equality            x² mod 4 and x mod 2 agree on every input: equal; a different codomain makes a different function
 *   floor-ceiling       floor slides left, ceiling slides right on a number line, negatives included
 *   blanks-floor        evaluate floors and ceilings, nested ones too (typed)
 *   identities          ⌊x⌋ ≤ x < ⌊x⌋ + 1, ⌊x + n⌋ = ⌊x⌋ + n, ⌈x⌉ = −⌊−x⌋, ⌈x⌉ − ⌊x⌋ ∈ {0, 1}
 *   floor-trap          the trap: floor does not split over sums, doubling or negation (computed counterexamples)
 *   applications        packets as a ceiling, full packets as a floor, Python's // is a floor
 *   wo-packets          how many chunks an upload needs (generate)
 *   explain-range       codomain versus range, and reading well-definedness off an arrow diagram
 *   recap               the five ideas, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

/** Distinct values in first-seen order. */
const uniq = (xs) => [...new Set(xs)];
const sortNum = (xs) => [...xs].sort((a, b) => a - b);
/** Arrows per domain element of a finite rule given as [i, j] pairs. */
const outCount = (n, arrows) => Array.from({ length: n }, (_, i) => arrows.filter(([a]) => a === i).length);
/** Codomain indices hit by some arrow (sorted). */
const hitIdx = (arrows) => sortNum(uniq(arrows.map(([, j]) => j)));
const texList = (xs) => `\\{${xs.join(', ')}\\}`;

// assignment, vocabulary, pairs: processes → cores
const PROCS = ['p_1', 'p_2', 'p_3', 'p_4'];
const CORES = ['c_0', 'c_1', 'c_2', 'c_3'];
const SCHED = [1, 3, 1, 0]; // core index of each process
const F_ARROWS = SCHED.map((j, i) => [i, j]);
const F_RANGE = hitIdx(F_ARROWS);
const IDLE = CORES.map((_, j) => j).filter((j) => !F_RANGE.includes(j));
const SHARED = CORES.map((_, j) => j).filter((j) => SCHED.filter((k) => k === j).length > 1);
const PAIRS_TEX = `f = \\{${SCHED.map((j, i) => `(${PROCS[i]}, ${CORES[j]})`).join(', ')}\\}`;
const PRODUCT_SIZE = PROCS.length * CORES.length;
const EXAMPLE_IN = 1; // f(p_2)

// try-range: string lengths
const WORDS = ['a', 'ab', 'ba', 'abb', 'b'];
const LENGTHS = sortNum(uniq(WORDS.map((w) => w.length)));
const ttStr = (w) => `\\mathtt{${w}}`;
const sameSet = (A, B) => A.length === B.length && A.every((x) => B.includes(x));
const RANGE_CHOICES = [
  { id: 'a', label: '$\\mathbb{N}$', set: null },
  { id: 'b', label: `$${texList(sortNum(uniq([0, ...LENGTHS])))}$`, set: sortNum(uniq([0, ...LENGTHS])) },
  { id: 'c', label: `$${texList(LENGTHS)}$`, set: LENGTHS },
  { id: 'd', label: `$${texList(WORDS.map(ttStr))}$`, set: WORDS },
];
const RANGE_ANSWER = RANGE_CHOICES.find((c) => c.set && sameSet(c.set, LENGTHS)).id;

// well-defined: lookup tables
const KEYS = ['k_1', 'k_2', 'k_3'];
const VALS = ['v_1', 'v_2', 'v_3'];
const TABLE_MISSING = [[0, 1], [2, 0]];
const TABLE_DOUBLE = [[0, 2], [1, 0], [2, 0], [2, 1]];
const MISSING_KEY = outCount(KEYS.length, TABLE_MISSING).findIndex((d) => d === 0);
const DOUBLE_KEY = outCount(KEYS.length, TABLE_DOUBLE).findIndex((d) => d > 1);
const DOUBLE_SINGLES = TABLE_DOUBLE.filter(([i]) => i !== DOUBLE_KEY);
const DOUBLE_EXTRA = TABLE_DOUBLE.filter(([i]) => i === DOUBLE_KEY);

// formula-traps: witnesses
const HALF_WITNESS = [2, 3, 4, 5, 6, 7].find((x) => x % 2 !== 0);
const ROOT_OF = 4;
const ROOT = Math.sqrt(ROOT_OF);

// try-well-defined: each rule is tested on a sample of its domain; a witness means it fails
const nearest = (t) => {
  // t in tenths; the integers at the smallest distance
  const lo = Math.floor(t / 10);
  const dl = t - 10 * lo;
  const dh = 10 * (lo + 1) - t;
  return dl < dh ? [lo] : dl > dh ? [lo + 1] : [lo, lo + 1];
};
const SAMPLE_Z = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
const BITSTRINGS = ['', '0', '1', '00', '01', '10', '11', '101', '0110'];
const WD_RULES = [
  { id: 'a', label: '$f: \\mathbb{Z} \\to \\mathbb{Z}$, $f(n) = n^2 - 1$', fails: () => SAMPLE_Z.find((n) => !Number.isInteger(n * n - 1)) },
  { id: 'b', label: '$g: \\mathbb{Z} \\to \\mathbb{N}$, $g(n) = n - 1$', fails: () => SAMPLE_Z.find((n) => n - 1 < 0) },
  { id: 'c', label: '$c: B \\to \\mathbb{N}$, $c(s)$ = the number of 1s in the bit string $s$ ($B$: all bit strings)', fails: () => BITSTRINGS.find((w) => !(w.split('1').length - 1 >= 0)) },
  { id: 'd', label: '$r: \\mathbb{R} \\to \\mathbb{Z}$, $r(x)$ = the integer nearest to $x$', fails: () => Array.from({ length: 31 }, (_, k) => k).find((t) => nearest(t).length > 1) },
].map((r) => ({ ...r, witness: r.fails() }));
const WD_ANSWER = WD_RULES.filter((r) => r.witness === undefined).map((r) => r.id);
const G_WIT = WD_RULES[1].witness;
const R_WIT = WD_RULES[3].witness; // tenths
const R_TIE = R_WIT === undefined ? [] : nearest(R_WIT);

// equality: x² mod 4 versus x mod 2 on {0, …, 7}
const EQ_X = Array.from({ length: 8 }, (_, i) => i);
const EQ_F = EQ_X.map((x) => (x * x) % 4);
const EQ_G = EQ_X.map((x) => x % 2);
const EQ_ALL = EQ_X.every((_, i) => EQ_F[i] === EQ_G[i]);

// floor and ceiling, in tenths so no float ever decides a value
const floorT = (t) => Math.floor(t / 10);
const ceilT = (t) => -Math.floor(-t / 10);
const floorDiv = (a, b) => Math.floor(a / b);
const ceilDiv = (a, b) => -Math.floor(-a / b);
const fmtT = (t) => (t % 10 === 0 ? String(t / 10) : `${t < 0 ? '-' : ''}${Math.floor(Math.abs(t) / 10)}.${Math.abs(t) % 10}`);

// floor-ceiling
const FC_POS = 27;
const FC_NEG = -14;
const FC_INT = 10;

// blanks-floor
const FLOOR_ITEMS = [
  { id: 'f1', tex: '\\lfloor 3.8 \\rfloor', v: floorT(38), how: 'round down' },
  { id: 'f2', tex: '\\lceil -7.2 \\rceil', v: ceilT(-72), how: 'up means toward zero for a negative number' },
  { id: 'f3', tex: '\\lfloor -0.5 \\rfloor', v: floorT(-5), how: 'down means left, past zero' },
  { id: 'f4', tex: '\\lceil 5 \\rceil', v: ceilT(50), how: 'an integer stays put' },
  { id: 'f5', tex: '\\left\\lceil \\lfloor 4.6 \\rfloor / 3 \\right\\rceil', v: ceilDiv(floorT(46), 3), inner: `\\lceil ${floorT(46)}/3 \\rceil`, how: 'inside first' },
  { id: 'f6', tex: '\\left\\lfloor \\lceil -2.3 \\rceil / 4 \\right\\rfloor', v: floorDiv(ceilT(-23), 4), inner: `\\lfloor ${ceilT(-23)}/4 \\rfloor`, how: 'inside first' },
];

// identities
const ID_X = 17;
const ID_N = 3;
const ID_INT = 40;

// floor-trap: x = 0.6, y = 0.7 (tenths)
const TX = 6;
const TY = 7;
const rel = (a, b) => (a === b ? '=' : '\\neq');
const TRAPS = [
  {
    left: `\\lfloor ${fmtT(TX)} + ${fmtT(TY)} \\rfloor = \\lfloor ${fmtT(TX + TY)} \\rfloor = ${floorT(TX + TY)}`,
    right: `\\lfloor ${fmtT(TX)} \\rfloor + \\lfloor ${fmtT(TY)} \\rfloor = ${floorT(TX)} + ${floorT(TY)} = ${floorT(TX) + floorT(TY)}`,
    a: floorT(TX + TY),
    b: floorT(TX) + floorT(TY),
  },
  {
    left: `\\lfloor 2 \\cdot ${fmtT(TX)} \\rfloor = \\lfloor ${fmtT(2 * TX)} \\rfloor = ${floorT(2 * TX)}`,
    right: `2 \\lfloor ${fmtT(TX)} \\rfloor = 2 \\cdot ${floorT(TX)} = ${2 * floorT(TX)}`,
    a: floorT(2 * TX),
    b: 2 * floorT(TX),
  },
  {
    left: `\\lfloor ${fmtT(-TX)} \\rfloor = ${floorT(-TX)}`,
    right: `-\\lfloor ${fmtT(TX)} \\rfloor = ${-floorT(TX) || 0}`,
    a: floorT(-TX),
    b: -floorT(TX) || 0,
  },
].map((t) => ({ ...t, rel: rel(t.a, t.b) }));

// applications
const MSG = 2600;
const MSS = 1000;
const PACKETS = ceilDiv(MSG, MSS);
const FULL = floorDiv(MSG, MSS);
const LAST = MSG - FULL * MSS;
const PY = [
  [17, 5],
  [-7, 2],
];
const PY_OUT = PY.map(([a, b]) => floorDiv(a, b));
const C_TRUNC = Math.trunc(PY[1][0] / PY[1][1]);

// wo-packets
function chunkItem({ B, K }) {
  const n = ceilDiv(B, K);
  const full = floorDiv(B, K);
  const rest = B - full * K;
  return {
    prompt: `A server uploads a file of $${B}$ bytes in chunks of at most $${K}$ bytes each. How many chunks does it send? Write the count with a floor or a ceiling first, then evaluate it.`,
    answer: { type: 'number', value: String(n) },
    hints: [
      'Every byte has to travel in some chunk, and a partly filled chunk still counts. Round the quotient **up**.',
      `$\\tfrac{${B}}{${K}} = ${full} + \\tfrac{${rest}}{${K}}$: that many full chunks, plus a little left over.`,
    ],
    solution: [
      `The count is $\\left\\lceil \\tfrac{${B}}{${K}} \\right\\rceil$, because the last chunk may be partly empty but must still be sent.`,
      `$\\tfrac{${B}}{${K}} = ${full} + \\tfrac{${rest}}{${K}}$, so $\\left\\lceil \\tfrac{${B}}{${K}} \\right\\rceil = ${n}$ chunks.`,
      rest
        ? `Check with the floor: $\\left\\lfloor \\tfrac{${B}}{${K}} \\right\\rfloor = ${full}$ chunks are full, and one more carries the remaining $${B} - ${full} \\cdot ${K} = ${rest}$ bytes.`
        : `The quotient is an integer, so floor and ceiling agree: every chunk is full.`,
    ],
  };
}
const CHUNK_FIXED = { B: 4500, K: 1460 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** The process → core diagram of the first three beats. */
const schedDiagram = (s, arrows, visible) =>
  s.mapDiagram({ x: 270, y: 320, domain: PROCS, codomain: CORES, arrows, labels: ['P', 'C'], name: 'f', gap: 280, visible });

/** Stage x of value v on a number line. */
const nx = (nl, v) => nl.x + nl.toX(v);

// ---------------------------------------------------------------- lecture

export default {
  id: 'functions',
  title: 'Functions, floor and ceiling',
  goals: [
    'Read a function $f: X \\to Y$ from an arrow diagram, a list of pairs or a formula',
    'Name the domain, codomain (target) and range, and compute the range',
    'Decide whether a rule is a well-defined function, and when two functions are equal',
    'Evaluate floors and ceilings, nested ones included, and use their identities and applications',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'assignment',
      title: 'One output for every input',
      scene(s) {
        const d = schedDiagram(s, [], false);
        const sig = tl(s, 'f: P \\to C', 560, 140, { size: 40 });
        const sets = note(s, '$P$: processes, $C$: CPU cores', 560, 225, { width: 360 });
        const val = tl(s, `f(${PROCS[EXAMPLE_IN]}) = ${CORES[SCHED[EXAMPLE_IN]]}`, 560, 310, { size: 38, color: C.blue });
        const rule = note(s, 'every input: exactly one arrow out', 560, 400, { width: 360, color: C.green });
        const ok = note(s, 'shared cores and idle cores are fine', 560, 475, { width: 360 });
        return { d, sig, sets, val, rule, ok };
      },
      steps: [
        {
          say: 'A scheduler places each running process on one of the CPU cores. Draw the processes on the left and the cores on the right.',
          do: (s, o) => o.d.fadeIn({ shift: [0, 0] }),
        },
        {
          say: 'An arrow says where a process runs. Process one goes to core one, process two to core three, and so on.',
          do: (s, o) => s.stagger(F_ARROWS.map(([i, j]) => () => o.d.addArrow(i, j)), 350),
        },
        {
          say: 'This is a function from $P${P} to $C${C}, written $f: P \\to C${f from P to C}. The arrow out of $p_2${p two} ends at $c_3${c three}, so $f(p_2) = c_3${f of p two equals c three}.',
          do: async (s, o) => {
            await s.all(o.sig.write(), o.sets.fadeIn());
            await s.all(o.d.highlightElement('dom', EXAMPLE_IN, 'blue'), o.d.highlightElement('cod', SCHED[EXAMPLE_IN], 'blue'), o.val.write());
          },
        },
        {
          say: 'The one rule: every process gets exactly one arrow out. Two processes may share a core, and a core may sit idle.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await s.all(...SHARED.map((j) => o.d.highlightElement('cod', j, 'yellow')), ...IDLE.map((j) => o.d.highlightElement('cod', j, 'muted')), o.ok.fadeIn());
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'vocabulary',
      title: 'Domain, codomain and range',
      scene(s) {
        const d = schedDiagram(s, F_ARROWS, true);
        const domL = note(s, 'domain', 560, 110, { color: C.blue });
        const domT = tl(s, `P = ${texList(PROCS)}`, 560, 158, { size: 32 });
        const codL = note(s, 'codomain, or target', 560, 235, { color: C.teal });
        const codT = tl(s, `C = ${texList(CORES)}`, 560, 283, { size: 32 });
        const ranL = note(s, 'range: $\\{f(x) : x \\in P\\}$', 560, 360, { color: C.green });
        const ranT = tl(s, `f(P) = ${texList(F_RANGE.map((j) => CORES[j]))}`, 560, 408, { size: 32, color: C.green });
        const sub = tl(s, '\\text{range} \\subseteq \\text{codomain}', 560, 500, { size: 34 });
        return { d, domL, domT, codL, codT, ranL, ranT, sub };
      },
      steps: [
        {
          say: 'The set of inputs is the domain: here, all four processes.',
          do: async (s, o) => {
            await s.all(...PROCS.map((_, i) => o.d.highlightElement('dom', i, 'blue')), o.domL.fadeIn());
            await o.domT.write();
          },
        },
        {
          say: 'The set the outputs are allowed to come from is the codomain, also called the target: all four cores.',
          do: async (s, o) => {
            await s.all(...CORES.map((_, j) => o.d.highlightElement('cod', j, 'teal')), o.codL.fadeIn());
            await o.codT.write();
          },
        },
        {
          say: 'The outputs that actually occur form the range, $f(P)${f of P}: every $f(x)${f of x} for $x${x} in $P${P}. Those are the cores with an arrow coming in.',
          do: async (s, o) => {
            await s.all(...F_RANGE.map((j) => o.d.highlightElement('cod', j, 'green')), o.ranL.fadeIn());
            await o.ranT.write();
          },
        },
        {
          say: 'The range always sits inside the codomain, but it can be smaller. Core two is idle, so here the range is not the whole codomain.',
          do: async (s, o) => {
            await o.d.showMissed();
            await o.sub.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'pairs',
      title: 'A function is a set of pairs',
      scene(s) {
        const pairs = s.tex(PAIRS_TEX, { x: 480, y: 80, size: 36, visible: false });
        const colX = (j) => 205 + 72 * j;
        const rowY = (i) => 235 + 66 * i;
        const colL = CORES.map((c, j) => tc(s, c, colX(j), 170, { size: 32, color: C.teal }));
        const rowL = PROCS.map((p, i) => tc(s, p, 120, rowY(i), { size: 32, color: C.blue }));
        const empty = PROCS.flatMap((_, i) => CORES.map((_, j) => s.circle(colX(j), rowY(i), 12, { color: C.muted, width: 2, visible: false })));
        const dots = SCHED.map((j, i) => s.dot(colX(j), rowY(i), { r: 14, color: C.blue, visible: false }));
        const rows = PROCS.map((_, i) => ({ x: 82, y: rowY(i) - 28, w: 368, h: 56 }));
        const cap = note(s, `$P \\times C$: ${PRODUCT_SIZE} pairs, $f$ uses ${PROCS.length}`, 90, 510);
        const card = s.defCard({
          x: 700,
          y: 330,
          width: 400,
          body: 'A **function** $f: X \\to Y$ is a subset of $X \\times Y$ in which every $x \\in X$ is the first entry of **exactly one** pair. We write $f(x) = y$ when $(x, y) \\in f$.',
          visible: false,
        });
        return { pairs, colL, rowL, empty, dots, rows, cap, card };
      },
      steps: [
        {
          say: 'Each arrow is an ordered pair: an input, then its output. Listing the four pairs describes the same function in roster notation.',
          do: (s, o) => o.pairs.write({ duration: 1400 }),
        },
        {
          say: 'Every pair lives in the product $P \\times C${P cross C}, which has sixteen pairs. Draw them as a grid, one row per process, and fill in the pairs of $f${f}.',
          do: async (s, o) => {
            await showAll(s, [...o.colL, ...o.rowL, ...o.empty, o.cap]);
            await s.stagger(o.dots.map((d) => () => d.draw()), 250);
          },
        },
        {
          say: 'Each row holds exactly one filled dot. A column may hold two dots, or none: that is a shared core, or an idle one.',
          do: (s, o) => s.stagger(o.rows.map((b) => () => s.ring(b, { shape: 'box', color: 'green' })), 250),
        },
        {
          say: 'That is the definition: a function is a set of pairs in which every input is the first entry of exactly one pair.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-range',
      kind: 'try',
      title: 'Find the range',
      say: 'Your turn. The codomain is given; the range is what actually comes out.',
      prompt: `Let $S = ${texList(WORDS.map(ttStr))}$ and let $L: S \\to \\mathbb{N}$ send each string to its length, so $L(${ttStr(WORDS[1])}) = ${WORDS[1].length}$. What is the range of $L$?`,
      answer: { type: 'choice', value: RANGE_ANSWER },
      choices: RANGE_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: '$\\mathbb{N}$ is the codomain: the outputs allowed. The range holds only the outputs that occur, and no string here has length $10$.',
          b: 'Length $0$ belongs to the empty string, which is not in $S$. Only lengths of strings in $S$ count.',
          c: `Yes: the lengths that occur are ${LENGTHS.map((n) => `$${n}$`).join(', ')}. Repeated lengths are listed once.`,
          d: 'That is the domain $S$ itself. The range is a set of outputs, here numbers.',
        }[c.id],
      })),
      hint: 'Compute $L$ of each string and collect the distinct results.',
      solution: [
        `The lengths are ${WORDS.map((w) => `$L(${ttStr(w)}) = ${w.length}$`).join(', ')}.`,
        `Collected without repeats: $L(S) = ${texList(LENGTHS)}$. That is the range; the codomain $\\mathbb{N}$ is bigger.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'well-defined',
      title: 'When a rule is not a function',
      scene(s) {
        const opts = { y: 215, domain: KEYS, codomain: VALS, labels: ['K', 'V'], gap: 200, spacing: 64, visible: false };
        const left = s.mapDiagram({ ...opts, x: 245, arrows: TABLE_MISSING, name: 'g' });
        const right = s.mapDiagram({ ...opts, x: 715, arrows: DOUBLE_SINGLES, name: 'h' });
        const stL = s.stamp(`no value for $${KEYS[MISSING_KEY]}$`, { x: 245, y: 395, color: 'red', size: 30 });
        const stR = s.stamp(`two values for $${KEYS[DOUBLE_KEY]}$`, { x: 715, y: 395, color: 'red', size: 30 });
        const card = s.defCard({
          y: 505,
          width: 860,
          title: false,
          body: 'A rule is a **well-defined** function $f: X \\to Y$ when every $x \\in X$ gets **exactly one** output, and that output lies in $Y$.',
          visible: false,
        });
        return { left, right, stL, stR, card };
      },
      steps: [
        {
          say: 'A lookup table from keys to values is a function only if every key finds exactly one value. On the left, key two has no entry at all.',
          do: async (s, o) => {
            await o.left.fadeIn({ shift: [0, 0] });
            await o.left.highlightElement('dom', MISSING_KEY, 'red');
            await o.stL.slam();
          },
        },
        {
          say: 'On the right, key three has two entries. Asking for its value has no single answer, so this is not a function either.',
          do: async (s, o) => {
            await o.right.fadeIn({ shift: [0, 0] });
            await s.all(...DOUBLE_EXTRA.map(([i, j]) => o.right.addArrow(i, j, { color: 'red' })), o.right.highlightElement('dom', DOUBLE_KEY, 'red'));
            await o.stR.slam();
          },
        },
        {
          say: 'A rule that fails in either way is not well-defined. A well-defined function gives every input exactly one output, and that output must lie in the codomain.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'formula-traps',
      title: 'Formulas can fail too',
      scene(s) {
        const rows = [
          { f: 'f: \\mathbb{Z} \\to \\mathbb{Z},\\ \\ f(x) = \\tfrac{x}{2}', bad: `f(${HALF_WITNESS}) = \\tfrac{${HALF_WITNESS}}{2} \\notin \\mathbb{Z}`, fix: 'f: \\mathbb{Z} \\to \\mathbb{Q}' },
          { f: 'g: \\mathbb{R} \\to \\mathbb{R},\\ \\ g(x) = \\tfrac{1}{x}', bad: 'g(0) \\text{ is undefined}', fix: 'g: \\mathbb{R} - \\{0\\} \\to \\mathbb{R}' },
          { f: 'h: \\mathbb{R} \\to \\mathbb{R},\\ \\ h(x) = \\pm\\sqrt{x}', bad: `h(${ROOT_OF}) = ${ROOT} \\text{ or } {-${ROOT}}`, fix: 'h(x) = \\sqrt{x},\\ \\ h: [0, \\infty) \\to \\mathbb{R}' },
        ].map((r, i) => {
          const y = 110 + 140 * i;
          return {
            f: tl(s, r.f, 60, y, { size: 36 }),
            bad: tl(s, r.bad.replace('\\tfrac', '\\frac'), 560, y, { size: 32, color: C.red }),
            fix: tl(s, `\\text{fix: } ${r.fix}`, 100, y + 52, { size: 30, color: C.green }),
          };
        });
        return { rows };
      },
      steps: [
        {
          say: 'A formula can hide the same failures. Halving is not a function from integers to integers: $f(3)${f of three} is three halves, which is not an integer.',
          do: async (s, o) => {
            await o.rows[0].f.write();
            await o.rows[0].bad.fadeIn();
          },
        },
        {
          say: 'One over $x${x} gives no output at all for zero, so it is not a function on all of $\\mathbb{R}${the reals}.',
          do: async (s, o) => {
            await o.rows[1].f.write();
            await o.rows[1].bad.fadeIn();
          },
        },
        {
          say: 'And plus or minus the square root gives two outputs for four, and none at all for a negative number.',
          do: async (s, o) => {
            await o.rows[2].f.write();
            await o.rows[2].bad.fadeIn();
          },
        },
        {
          say: 'Each one is repaired by changing the sets: allow fractions as outputs, remove zero from the domain, or keep only the nonnegative root on nonnegative inputs.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => r.fix.fadeIn({ shift: [-12, 0] })), 500),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'try-well-defined',
      kind: 'try',
      title: 'Which rules are functions?',
      say: 'Check every input, including the awkward ones, and check that each output lands in the codomain.',
      prompt: 'Select every rule that is a well-defined function.',
      answer: { type: 'multi', value: WD_ANSWER },
      choices: WD_RULES.map((r) => ({
        id: r.id,
        label: r.label,
        why: {
          a: 'Well-defined: for every integer $n$, $n^2 - 1$ is one integer.',
          b: `Not well-defined: $g(${G_WIT}) = ${G_WIT - 1}$, which is not in the codomain $\\mathbb{N}$.`,
          c: 'Well-defined: every bit string has one number of 1s, at least $0$ (the empty string gives $0$).',
          d: `Not well-defined: $${fmtT(R_WIT ?? 0)}$ is equally close to $${R_TIE[0]}$ and $${R_TIE[1]}$, so "the nearest integer" names two outputs.`,
        }[r.id],
      })),
      hint: 'For each rule, hunt for one input that gets no output, two outputs, or an output outside the codomain.',
      solution: [
        `$f$ and $c$ are well-defined: each input produces exactly one output in the codomain.`,
        `$g$ fails at $n = ${G_WIT}$: the output $${G_WIT - 1}$ is not a natural number. The formula is fine; the codomain is too small.`,
        `$r$ fails at $x = ${fmtT(R_WIT ?? 0)}$, which has two nearest integers. Programs fix this with a tie-breaking rule, which makes a different, well-defined function.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'equality',
      title: 'When are two functions equal?',
      scene(s) {
        const head1 = s.tex('f, g: \\{0, 1, \\dots, 7\\} \\to \\{0, 1, 2, 3\\}', { x: 480, y: 70, size: 34, visible: false });
        const head2 = s.tex('f(x) = x^2 \\bmod 4, \\qquad g(x) = x \\bmod 2', { x: 480, y: 122, size: 34, visible: false });
        const cx = (i) => 270 + 80 * i;
        const rowY = [180, 235, 290];
        const labels = ['x', 'f(x)', 'g(x)'].map((t, r) => tc(s, t, 150, rowY[r], { size: 34, color: [C.ink, C.blue, C.red][r] }));
        const xs = EQ_X.map((x, i) => tc(s, String(x), cx(i), rowY[0], { size: 34 }));
        const fs = EQ_F.map((v, i) => tc(s, String(v), cx(i), rowY[1], { size: 34, color: C.blue }));
        const gs = EQ_G.map((v, i) => tc(s, String(v), cx(i), rowY[2], { size: 34, color: C.red }));
        const rule = s.line(90, 207, 870, 207, { color: C.muted, width: 2, visible: false });
        const card = s.defCard({
          y: 405,
          width: 860,
          title: false,
          body: 'Functions $f$ and $g$ are **equal** when they have the same domain, the same codomain, and $f(x) = g(x)$ for **every** $x$ in the domain.',
          visible: false,
        });
        const other = tl(s, 'k: \\{0, \\dots, 7\\} \\to \\{0, 1\\},\\ \\ k(x) = x \\bmod 2', 70, 535, { size: 32 });
        const otherNote = note(s, '$k \\neq g$', 760, 535, { color: C.red, size: 32 });
        return { head1, head2, labels, xs, fs, gs, rule, card, other, otherNote };
      },
      steps: [
        {
          say: 'Here are two rules on the numbers zero to seven. $f${f} squares and keeps the remainder mod four, and $g${g} just keeps the remainder mod two, like the percent operator in code.',
          do: async (s, o) => {
            await s.all(o.head1.write(), o.head2.write());
            await showAll(s, [o.labels[0], o.labels[1], o.rule, ...o.xs]);
            await s.stagger(o.fs.map((m) => () => m.fadeIn({ shift: [0, -10] })), 120);
          },
        },
        {
          say: 'Fill in $g${g} underneath. Every column matches: the two rules give the same output for every input.',
          do: async (s, o) => {
            await o.labels[2].fadeIn();
            await s.stagger(o.gs.map((m) => () => m.fadeIn({ shift: [0, -10] })), 120);
            if (EQ_ALL) await s.all(...o.fs.map((m) => m.recolor(C.green)), ...o.gs.map((m) => m.recolor(C.green)));
          },
        },
        {
          say: 'Different formulas, same function. Two functions are equal when they share the domain and the codomain, and agree on every input.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'The codomain counts too. The same rule with codomain zero and one is a different function from $g${g}, even though every value agrees.',
          do: async (s, o) => {
            await o.other.write();
            await o.otherNote.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'floor-ceiling',
      title: 'Floor and ceiling',
      scene(s) {
        const nl = s.numberLine({ x: 480, y: 330, width: 720, range: [-3, 3], ticks: 1, size: 34, visible: false });
        const res = [
          tc(s, `\\lfloor ${fmtT(FC_POS)} \\rfloor = ${floorT(FC_POS)}`, 260, 95, { color: C.blue }),
          tc(s, `\\lceil ${fmtT(FC_POS)} \\rceil = ${ceilT(FC_POS)}`, 260, 160, { color: C.orange }),
          tc(s, `\\lfloor ${fmtT(FC_NEG)} \\rfloor = ${floorT(FC_NEG)}`, 700, 95, { color: C.blue }),
          tc(s, `\\lceil ${fmtT(FC_NEG)} \\rceil = ${ceilT(FC_NEG)}`, 700, 160, { color: C.orange }),
        ];
        const card = s.defCard({
          y: 490,
          width: 860,
          title: false,
          body: '$\\lfloor x \\rfloor$, the **floor**: the largest integer $\\le x$. $\\lceil x \\rceil$, the **ceiling**: the smallest integer $\\ge x$.',
          visible: false,
        });
        return { nl, res, card };
      },
      steps: [
        {
          say: 'Floor rounds down. Start at two point seven and slide left to the first integer you meet: $\\lfloor 2.7 \\rfloor = 2${the floor of two point seven is two}.',
          do: async (s, o) => {
            await o.nl.fadeIn({ shift: [0, 0] });
            o.mk = o.nl.marker(FC_POS / 10, { label: (v) => fmtT(Math.round(v * 10)) });
            o.lo = o.nl.point(FC_POS / 10, { color: 'blue' });
            await s.all(o.mk, o.lo);
            await s.all(o.lo.moveTo(floorT(FC_POS), { duration: 900 }), o.res[0].write());
          },
        },
        {
          say: 'Ceiling rounds up: slide right instead, and $\\lceil 2.7 \\rceil = 3${the ceiling of two point seven is three}.',
          do: async (s, o) => {
            o.hi = o.nl.point(FC_POS / 10, { color: 'orange' });
            await o.hi;
            await s.all(o.hi.moveTo(ceilT(FC_POS), { duration: 900 }), o.res[1].write());
          },
        },
        {
          say: 'For negative numbers, down still means left. The floor of minus one point four is minus two, not minus one, and its ceiling is minus one.',
          do: async (s, o) => {
            await s.all(o.lo.fadeOut(), o.hi.fadeOut());
            await o.mk.moveTo(FC_NEG / 10, { duration: 900 });
            o.lo = o.nl.point(FC_NEG / 10, { color: 'blue' });
            o.hi = o.nl.point(FC_NEG / 10, { color: 'orange' });
            await s.all(o.lo, o.hi);
            await s.all(o.lo.moveTo(floorT(FC_NEG), { duration: 900 }), o.hi.moveTo(ceilT(FC_NEG), { duration: 900 }), o.res[2].write(), o.res[3].write());
          },
        },
        {
          say: 'An integer stays put under both. In words: the floor of $x${x} is the largest integer at most $x${x}, and the ceiling is the smallest integer at least $x${x}.',
          do: async (s, o) => {
            await s.all(o.lo.fadeOut(), o.hi.fadeOut());
            await o.mk.moveTo(FC_INT / 10, { duration: 700 });
            await o.nl.point(floorT(FC_INT), { color: 'green' });
            await o.card.reveal();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-floor',
      kind: 'blanks',
      title: 'Round down, round up',
      say: 'Evaluate each one. For the nested ones, work from the inside out.',
      prompt: 'Type the integer value of each expression.',
      lines: FLOOR_ITEMS.map((it) => [`${it.tex} = `, { id: it.id, answer: { type: 'number', value: String(it.v) }, hint: it.how }]),
      solution: FLOOR_ITEMS.map((it) => (it.inner ? `$${it.tex} = ${it.inner} = ${it.v}$ (${it.how}).` : `$${it.tex} = ${it.v}$: ${it.how}.`)),
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'identities',
      title: 'Facts about floor and ceiling',
      scene(s) {
        const nl = s.numberLine({ x: 480, y: 410, width: 800, range: [-3, 5], ticks: 1, size: 34 });
        const hero = tc(s, '\\lfloor x \\rfloor \\le x < \\lfloor x \\rfloor + 1', 480, 115, { size: 42 });
        const check = tc(s, `\\lfloor ${fmtT(ID_X)} \\rfloor = ${floorT(ID_X)} \\le ${fmtT(ID_X)} < ${floorT(ID_X) + 1}`, 480, 185, { size: 34, color: C.muted });
        return { nl, hero, check };
      },
      steps: [
        {
          say: 'Every real number sits in a slot one unit wide: $\\lfloor x \\rfloor \\le x < \\lfloor x \\rfloor + 1${the floor of x is at most x, which is less than the floor of x plus one}. One point seven lives in the slot from one up to, but not including, two.',
          do: async (s, o) => {
            await o.hero.write();
            o.mk = o.nl.marker(ID_X / 10, { label: (v) => fmtT(Math.round(v * 10)) });
            await o.mk;
            o.slot = o.nl.interval(floorT(ID_X), floorT(ID_X) + 1, { openB: true, color: 'blue' });
            await s.all(o.slot, o.check.fadeIn());
          },
        },
        {
          say: 'Adding an integer slides the number and its slot together, so the floor moves by the same amount: $\\lfloor x + n \\rfloor = \\lfloor x \\rfloor + n${the floor of x plus n is the floor of x, plus n}, for every integer $n${n}.',
          do: async (s, o) => {
            await s.all(o.hero.swap('\\lfloor x + n \\rfloor = \\lfloor x \\rfloor + n \\quad (n \\in \\mathbb{Z})'), o.check.fadeOut(), o.slot.fadeOut());
            await o.mk.moveTo((ID_X + 10 * ID_N) / 10, { duration: 1000 });
            o.slot = o.nl.interval(floorT(ID_X) + ID_N, floorT(ID_X) + ID_N + 1, { openB: true, color: 'blue' });
            await s.all(o.slot, o.check.swap(`\\lfloor ${fmtT(ID_X)} + ${ID_N} \\rfloor = \\lfloor ${fmtT(ID_X + 10 * ID_N)} \\rfloor = ${floorT(ID_X + 10 * ID_N)} = ${floorT(ID_X)} + ${ID_N}`), o.check.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'Flipping the sign swaps floor and ceiling: $\\lceil x \\rceil = -\\lfloor -x \\rfloor${the ceiling of x is minus the floor of minus x}. Mirror one point seven to minus one point seven, floor it to minus two, and flip back to two.',
          do: async (s, o) => {
            await s.all(o.hero.swap('\\lceil x \\rceil = -\\lfloor -x \\rfloor'), o.check.fadeOut(), o.slot.fadeOut());
            await o.mk.moveTo(-ID_X / 10, { duration: 1000 });
            o.pt = o.nl.point(-ID_X / 10, { color: 'blue' });
            await o.pt;
            await s.all(o.pt.moveTo(floorT(-ID_X), { duration: 800 }), o.check.swap(`\\lceil ${fmtT(ID_X)} \\rceil = -\\lfloor ${fmtT(-ID_X)} \\rfloor = -(${floorT(-ID_X)}) = ${-floorT(-ID_X)}`), o.check.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: 'And the ceiling is exactly one more than the floor, except at integers, where the two are equal.',
          do: async (s, o) => {
            await s.all(o.hero.swap('\\lceil x \\rceil - \\lfloor x \\rfloor = \\begin{cases} 0 & x \\in \\mathbb{Z} \\\\ 1 & \\text{otherwise} \\end{cases}', { duration: 600 }), o.check.fadeOut(), o.pt.fadeOut(), o.mk.fadeOut());
            await s.all(o.check.swap(`\\lceil ${fmtT(ID_X)} \\rceil - \\lfloor ${fmtT(ID_X)} \\rfloor = ${ceilT(ID_X) - floorT(ID_X)}, \\quad \\lceil ${fmtT(ID_INT)} \\rceil - \\lfloor ${fmtT(ID_INT)} \\rfloor = ${ceilT(ID_INT) - floorT(ID_INT)}`), o.check.animate({ y: 230 }, { duration: 300 }));
            await o.check.fadeIn({ shift: [0, 0] });
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'floor-trap',
      title: 'The trap: floor does not split',
      scene(s) {
        const rows = TRAPS.map((t, i) => {
          const y = 110 + 100 * i;
          return {
            left: s.tex(t.left, { x: 420, y, size: 32, anchor: [1, 0.5], visible: false }),
            rel: tc(s, t.rel, 455, y, { size: 38, color: t.a === t.b ? C.green : C.red }),
            right: tl(s, t.right, 490, y, { size: 32 }),
          };
        });
        const safe = tc(s, '\\lfloor x + n \\rfloor = \\lfloor x \\rfloor + n \\ \\text{ only when } n \\in \\mathbb{Z}', 480, 445, { size: 36, color: C.green });
        const tip = s.text('Before you trust a rewrite, test it on one number.', { x: 480, y: 515, size: 30, color: C.muted, visible: false });
        return { rows, safe, tip };
      },
      steps: [
        {
          say: 'Here is the trap. It is tempting to split a floor across a sum, but the floor of zero point six plus zero point seven is one, while the separate floors add up to zero.',
          do: async (s, o) => {
            await s.all(o.rows[0].left.write(), o.rows[0].right.write());
            await o.rows[0].rel.fadeIn({ shift: [0, 0] });
            await s.ring(o.rows[0].rel, { color: 'yellow' });
          },
        },
        {
          say: 'A factor does not come out either: doubling first and then rounding down is not the same as rounding down and then doubling.',
          do: async (s, o) => {
            await s.all(o.rows[1].left.write(), o.rows[1].right.write());
            await o.rows[1].rel.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'Nor does a minus sign: the floor of minus zero point six is minus one, but minus the floor of zero point six is zero.',
          do: async (s, o) => {
            await s.all(o.rows[2].left.write(), o.rows[2].right.write());
            await o.rows[2].rel.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'The safe move is adding an integer. Anything else, check with one number before you rewrite.',
          do: async (s, o) => {
            await o.safe.write();
            await o.tip.fadeIn();
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'applications',
      title: 'Rounding in programs',
      scene(s) {
        const x0 = 150;
        const scale = 0.25; // px per byte
        const blocks = Array.from({ length: PACKETS }, (_, k) => {
          const bytes = k < FULL ? MSS : LAST;
          const x = x0 + k * MSS * scale;
          return {
            box: s.rect(x + 3, 95, bytes * scale - 6, 60, { radius: 8, color: C.blue, width: 3, fill: FILL.blue, visible: false }),
            spare: bytes < MSS ? s.rect(x + bytes * scale, 95, (MSS - bytes) * scale - 3, 60, { radius: 8, color: C.muted, width: 2, dash: true, visible: false }) : null,
            label: tc(s, String(bytes), x + (bytes * scale) / 2, 125, { size: 30 }),
          };
        });
        const total = note(s, `a ${MSG}-byte message, packets of at most ${MSS} bytes`, x0, 195, { color: C.ink });
        const ceilT2 = tl(s, `\\left\\lceil ${MSG}/${MSS} \\right\\rceil = ${PACKETS} \\text{ packets}`, x0, 260, { color: C.orange });
        const floorT2 = tl(s, `\\left\\lfloor ${MSG}/${MSS} \\right\\rfloor = ${FULL} \\text{ full packets}`, x0, 320, { color: C.blue });
        const code = s.code(PY.map(([a, b], i) => `${a} // ${b}    # ${PY_OUT[i]}`).join('\n'), { lang: 'plain', x: x0, y: 440, size: 30, anchor: [0, 0.5], visible: false });
        const pyNote = note(s, `Python's // is a floor: $\\lfloor ${PY[1][0]}/${PY[1][1]} \\rfloor = ${PY_OUT[1]}$. C's / drops the fraction and gives $${C_TRUNC}$.`, 480, 440, { width: 420, color: C.ink });
        return { blocks, total, ceilT2, floorT2, code, pyNote };
      },
      steps: [
        {
          say: 'A message of twenty six hundred bytes goes out in packets of at most a thousand. Two packets fill up, and a third carries the rest, so the count is a ceiling.',
          do: async (s, o) => {
            await o.total.fadeIn();
            await s.stagger(o.blocks.map((b) => () => s.all(b.box.fadeIn({ shift: [0, 0] }), b.label.fadeIn({ shift: [0, 0] }), b.spare?.fadeIn({ shift: [0, 0] }))), 300);
            await o.ceilT2.write();
          },
        },
        {
          say: 'The floor counts only the full ones. Ceiling counts containers; floor counts complete groups.',
          do: async (s, o) => {
            await o.floorT2.write();
            await s.all(...o.blocks.slice(0, FULL).map((b) => b.box.flash({ color: C.blue })));
          },
        },
        {
          say: 'Integer division in Python, `//`{double slash}, is exactly a floor, even for negative numbers. C rounds toward zero instead, a classic source of bugs.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 0] });
            await o.pyNote.fadeIn();
          },
        },
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-packets',
      kind: 'workout',
      title: 'How many chunks?',
      say: 'Grab paper. Decide whether this is a floor or a ceiling before you divide.',
      ...chunkItem(CHUNK_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 100; tries++) {
          const K = rand.pick([512, 1000, 1024, 1460, 1500, 4096]);
          const B = rand.int(2, 9) * K + rand.int(1, K - 1);
          if (B % K >= 10) return chunkItem({ B, K });
        }
        return chunkItem(CHUNK_FIXED);
      },
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-range',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the vocabulary into your own words.',
      prompt: 'For a function $f: X \\to Y$, explain the difference between the codomain and the range. Then describe how you can tell from an arrow diagram whether a rule is a well-defined function, and how to read off its range.',
      points: [
        'The codomain $Y$ is part of the function\'s description: the set outputs are allowed to come from.',
        'The range $f(X) = \\{f(x) : x \\in X\\}$ is the set of outputs that actually occur; it is a subset of the codomain and may be smaller.',
        'Well-defined: every element on the left has exactly one arrow leaving it, and every arrow ends inside $Y$.',
        'The range is the set of elements on the right with at least one arrow coming in; several arrows may share one target.',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $f: X \\to Y$ gives every $x$ in the domain $X$ exactly one output $f(x)$ in the codomain $Y$.', 95),
          recapItem(s, '• The range $f(X)$ is the set of outputs that occur; it sits inside the codomain.', 185),
          recapItem(s, '• Not well-defined: an input with no output, two outputs, or an output outside $Y$.', 275),
          recapItem(s, '• $\\lfloor x \\rfloor$ rounds down, $\\lceil x \\rceil$ rounds up; only integer shifts pass through.', 365),
          recapItem(s, 'Next: one-to-one and onto functions, and how to prove each.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A function from $X${X} to $Y${Y} gives every element of the domain exactly one output in the codomain.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The range is the set of outputs that actually occur, and it always sits inside the codomain.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A rule fails to be well-defined when some input has no output, two outputs, or an output outside the codomain.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Floor rounds down and ceiling rounds up, and only adding an integer passes straight through them.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: functions that never collide and functions that miss nothing, one-to-one and onto.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
