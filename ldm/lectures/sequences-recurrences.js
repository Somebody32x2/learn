/**
 * Lecture 24 · Sequences and recurrence relations (ldm/PLAN.md). CSE 2400 schedule: Oct 15.
 *
 * Beat design:
 *   terms-indices       a sequence is a function on consecutive integers: aₙ = 2ⁿ − 1 (largest n-bit number) as bars;
 *                       index versus term, a₄ = 15, the whole sequence {aₙ}
 *   finite-infinite     an array slice c₃ … c₉: initial and final index, n − m + 1 terms (fencepost); infinite sequences
 *   monotone            four bar charts: increasing, nondecreasing, decreasing, nonincreasing; (−1)ⁿ is none of them
 *   try-monotone        select every word that fits ⌈10/n⌉ (a tie rules out "decreasing")
 *   arithmetic          array addresses 4000, 4008, …: aₙ = a + dn, jump straight to a₂₅
 *   geometric           doubling capacity (×2) and binary search (×½): gₙ = a rⁿ
 *   blanks-terms        compute terms of arithmetic and geometric sequences, one starting at index 1, one ratio
 *   recurrence          initial value + recurrence relation; Tower of Hanoi hₙ = 2hₙ₋₁ + 1 traced, equals 2ⁿ − 1
 *   initial-values      bit strings without 11: sₙ = sₙ₋₁ + sₙ₋₂ needs two starting values; Fibonacci from 1, 1
 *   try-initial         how many initial values eₙ = eₙ₋₁ + 2eₙ₋₃ needs
 *   modelling           a worm on a network: name the quantity, initial value, mₙ = 3mₙ₋₁ − 5, check, trace
 *   wo-model            model a spreading worm and compute a term (generate)
 *   explain-recurrence  explicit formula versus recurrence, and how many initial values
 *   recap               the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { expect, range, explicitTerms, recTerms, monotone, monoWord, texTerms, bars, traceTable, recapItem } from './_sequences-lib.js';

// ---------------------------------------------------------------- data (pure)

// terms-indices: largest n-bit unsigned number
const BIT_N = range(1, 6);
const BITS = BIT_N.map((n) => 2 ** n - 1);
const PICK = 4;
expect(BITS[PICK - 1] === 15, 'a_4 = 15');

// finite-infinite: an array slice
const ARR = [12, 15, 11, 18, 20, 17, 22, 25, 19, 23, 30, 28];
const SL = [3, 9];
const SL_COUNT = SL[1] - SL[0] + 1;
expect(SL_COUNT === 7, 'slice has 7 terms');

// monotone panels
const PANELS = [
  { vals: explicitTerms((n) => n * n + 1, 1, 5), word: 'increasing', rel: 'a_n < a_{n+1}', color: 'blue' },
  { vals: explicitTerms((n) => Math.ceil(n / 2), 1, 5), word: 'nondecreasing', rel: 'a_n \\le a_{n+1}', color: 'teal' },
  { vals: explicitTerms((n) => Math.floor(48 / 2 ** n), 0, 5), word: 'decreasing', rel: 'a_n > a_{n+1}', color: 'red' },
  { vals: explicitTerms((n) => 6 - Math.floor(n / 2), 0, 5), word: 'nonincreasing', rel: 'a_n \\ge a_{n+1}', color: 'orange' },
];
PANELS.forEach((p) => expect(monoWord(p.vals) === p.word, `panel ${p.word}`));

// try-monotone: d_n = ⌈10/n⌉
const MONO_WORDS = ['increasing', 'nondecreasing', 'decreasing', 'nonincreasing'];
const D_TERMS = explicitTerms((n) => Math.ceil(10 / n), 1, 40);
const D_MONO = monotone(D_TERMS);
const D_ANSWER = MONO_WORDS.filter((w) => D_MONO[w]);
const D_TIE = D_TERMS.findIndex((v, i) => v === D_TERMS[i + 1]) + 1; // first n with d_n = d_{n+1}
const D_RISE = D_TERMS.findIndex((v, i) => i + 1 < D_TERMS.length && v < D_TERMS[i + 1]);
expect(D_ANSWER.length === 1 && D_ANSWER[0] === 'nonincreasing' && D_RISE === -1, 'ceil(10/n) is nonincreasing only');

// arithmetic: array addresses
const ADDR0 = 4000;
const STEP = 8;
const addr = (n) => ADDR0 + STEP * n;
const ADDR = explicitTerms(addr, 0, 5);
const ADDR_K = 25;
expect(addr(ADDR_K) === 4200, 'a_25 = 4200');

// geometric: capacity doubling, binary search halving
const CAP = explicitTerms((n) => 4 * 2 ** n, 0, 5);
const SEARCH = explicitTerms((n) => 1024 / 2 ** n, 0, 5);
const CAP_K = 10;
const CAP_AT = 4 * 2 ** CAP_K;
expect(CAP_AT === 4096, 'c_10 = 4096');

// blanks-terms
const arithAt = (a, d, n0, n) => a + d * (n - n0);
const geoAt = (a, r, n) => a * r ** n;
const ratioOf = (g0, gk, k) => range(-10, 10).find((r) => r !== 0 && g0 * r ** k === gk);
const BT = [
  { id: 't1', tex: '\\text{arithmetic, } a_0 = -7,\\ d = 5: \\quad a_{12} = ', v: arithAt(-7, 5, 0, 12), how: 'a_{12} = -7 + 12 \\cdot 5' },
  { id: 't2', tex: '\\text{geometric, } g_0 = 3,\\ r = -2: \\quad g_{5} = ', v: geoAt(3, -2, 5), how: 'g_5 = 3 \\cdot (-2)^5' },
  { id: 't3', tex: '\\text{arithmetic, } a_1 = 11,\\ d = -4: \\quad a_{10} = ', v: arithAt(11, -4, 1, 10), how: 'a_{10} = 11 + 9 \\cdot (-4)' },
  { id: 't4', tex: '\\text{geometric, } g_0 = 5,\\ g_3 = 40: \\quad r = ', v: ratioOf(5, 40, 3), how: '5r^3 = 40,\\ r^3 = 8' },
];

// recurrence: Tower of Hanoi
const HAN = recTerms([1], (p, n) => 2 * p(n - 1) + 1, 6, 1);
expect(HAN.every((v, i) => v === BITS[i]), 'Hanoi = 2^n - 1');
const HAN_ROWS = HAN.map((v, i) => (i === 0 ? ['1', '\\text{given}', String(v)] : [String(i + 1), `2 \\cdot ${HAN[i - 1]} + 1`, String(v)]));

// initial-values: bit strings with no two consecutive 1s
const no11 = (n) => range(0, 2 ** n - 1).filter((x) => !x.toString(2).padStart(n, '0').includes('11')).length;
const NO11 = recTerms([2, 3], (p, n) => p(n - 1) + p(n - 2), 7, 1);
expect(NO11.every((v, i) => v === no11(i + 1)), 'no-11 counts');
const FIB = recTerms([1, 1], (p, n) => p(n - 1) + p(n - 2), 7, 1);

// try-initial: e_n = e_{n-1} + 2 e_{n-3}
const LAGS = [1, 3];
const NEED = Math.max(...LAGS);
const NEED_CHOICES = [1, 2, 3, 4].map((k) => ({ id: `k${k}`, k, label: `$${k}$` }));
const NEED_ANSWER = NEED_CHOICES.find((c) => c.k === NEED).id;

// modelling: a worm
const WORM0 = 4;
const WORM_NEW = 2;
const WORM_CLEAN = 5;
const WORM = recTerms([WORM0], (p, n) => (1 + WORM_NEW) * p(n - 1) - WORM_CLEAN, 5, 0);
expect(WORM.join() === '4,7,16,43,124', 'worm terms');
const WORM_ROWS = WORM.map((v, i) => (i === 0 ? ['0', '\\text{given}', String(v)] : [String(i), `3 \\cdot ${WORM[i - 1]} - 5`, String(v)]));

// wo-model
function wormItem({ m0, k, c, N }) {
  const w = recTerms([m0], (p, n) => (k + 1) * p(n - 1) - c, N + 1, 0);
  return {
    prompt: `A worm is found on $${m0}$ machines. Every hour, each infected machine infects $${k}$ new machine${k > 1 ? 's' : ''}, and then the admins clean $${c}$ infected machines. Let $w_n$ be the number of infected machines after $n$ hours. Write an initial value and a recurrence relation for $w_n$, then compute $w_{${N}}$.`,
    answer: { type: 'number', value: String(w[N]) },
    hints: [
      `The $w_{n-1}$ infected machines stay infected and each adds $${k}$ more, so before cleaning there are $${k + 1}\\,w_{n-1}$. Then subtract the cleaned ones.`,
      `$w_0 = ${m0}$ and $w_n = ${k + 1}w_{n-1} - ${c}$ for $n \\ge 1$. Compute one hour at a time.`,
    ],
    solution: [
      `Initial value $w_0 = ${m0}$. Each hour: $w_{n-1}$ stay, $${k}w_{n-1}$ are new, $${c}$ are cleaned, so $w_n = w_{n-1} + ${k}w_{n-1} - ${c} = ${k + 1}w_{n-1} - ${c}$ for $n \\ge 1$.`,
      w.slice(1).map((v, i) => `- $w_{${i + 1}} = ${k + 1} \\cdot ${w[i]} - ${c} = ${v}$`).join('\n'),
      `So $w_{${N}} = ${w[N]}$ machines are infected after ${N} hours.`,
    ],
  };
}
const WORM_FIXED = { m0: 5, k: 1, c: 3, N: 5 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));

// ---------------------------------------------------------------- lecture

export default {
  id: 'sequences-recurrences',
  title: 'Sequences and recurrence relations',
  goals: [
    'Read a sequence as a function on consecutive integers: indices, terms, finite and infinite sequences',
    'Decide whether a sequence is increasing, nondecreasing, decreasing or nonincreasing',
    'Compute terms of arithmetic and geometric sequences from their explicit formulas',
    'Compute terms from a recurrence relation, and say how many initial values it needs',
    'Model a process that changes step by step with an initial value and a recurrence',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'terms-indices',
      title: 'A sequence is a list with positions',
      scene(s) {
        const hero = tc(s, 'a_n = 2^n - 1', 480, 70, { size: 44 });
        const cap = s.text('the largest number $n$ bits can hold', { x: 480, y: 128, size: 30, color: C.muted, visible: false });
        const b = bars(s, BITS, { x: 480, y: 410, w: 60, gap: 30, maxH: 210, labels: (i) => String(BIT_N[i]), size: 32 });
        const idxNote = note(s, 'index $n$', 70, 436);
        const pick = tl(s, `a_${PICK} = ${BITS[PICK - 1]}`, 70, 515, { size: 38, color: C.yellow });
        const whole = tl(s, `\\{a_n\\}_{n \\ge 1} = ${texTerms(BITS.slice(0, 5))}`, 400, 515, { size: 36 });
        return { hero, cap, b, idxNote, pick, whole };
      },
      steps: [
        {
          say: 'A sequence is a function whose inputs are consecutive integers. Here the input $n${n} is a number of bits, and the output is the largest unsigned number that $n${n} bits can hold.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.cap.fadeIn());
            await o.b.growAll();
          },
        },
        {
          say: 'Each input is called an index, and each output a term. At index four the term is fifteen, written $a_4 = 15${a four equals fifteen}.',
          do: async (s, o) => {
            const i = PICK - 1;
            await s.all(o.idxNote.fadeIn(), o.b.rects[i].recolor(C.yellow), o.b.vals[i].recolor(C.yellow), o.b.idx[i].recolor(C.yellow));
            await o.pick.write();
          },
        },
        {
          say: 'Braces name the whole sequence, $\\{a_n\\}${the sequence a n}, while a bare $a_n${a n} is one term. The subscript under the braces says where the indices start.',
          do: (s, o) => o.whole.write({ duration: 1200 }),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'finite-infinite',
      title: 'Where a sequence starts and stops',
      scene(s) {
        const x0 = 96;
        const w = 64;
        const cells = ARR.map((v, i) => s.rect(x0 + w * i, 230, w, 64, { color: C.muted, width: 2, visible: false }));
        const vals = ARR.map((v, i) => tc(s, String(v), x0 + w * i + w / 2, 262, { size: 32 }));
        const idx = ARR.map((_, i) => tc(s, String(i), x0 + w * i + w / 2, 200, { size: 30, color: C.muted }));
        const slice = s.rect(x0 + w * SL[0] - 4, 226, w * SL_COUNT + 8, 72, { color: C.yellow, width: 4, radius: 8, visible: false });
        const first = tc(s, `c_${SL[0]}`, x0 + w * SL[0] + w / 2, 330, { size: 32, color: C.blue });
        const last = tc(s, `c_${SL[1]}`, x0 + w * SL[1] + w / 2, 330, { size: 32, color: C.blue });
        const ends = tl(s, `m = ${SL[0]} \\ (\\text{initial index}), \\quad n = ${SL[1]} \\ (\\text{final index})`, x0, 400, { size: 34 });
        const count = tl(s, `n - m + 1 = ${SL[1]} - ${SL[0]} + 1 = ${SL_COUNT} \\text{ terms}`, x0, 460, { size: 36, color: C.green });
        const inf = tl(s, `\\text{infinite: } \\{a_n\\}_{n \\ge 1} = ${texTerms(BITS.slice(0, 4))} \\ (\\text{no final index})`, x0, 525, { size: 32 });
        return { cells, vals, idx, slice, first, last, ends, count, inf };
      },
      steps: [
        {
          say: 'A finite sequence stops. Take the slice of an array from index three to index nine: its initial term is $c_3${c three} and its final term is $c_9${c nine}.',
          do: async (s, o) => {
            await showAll(s, [...o.cells, ...o.vals, ...o.idx]);
            await s.all(o.slice.fadeIn({ shift: [0, 0] }), o.first.fadeIn(), o.last.fadeIn());
            await o.ends.write();
          },
        },
        {
          say: 'How many terms is that? Not nine minus three. Count the fence posts: $n - m + 1${n minus m plus one}, which is seven.',
          do: async (s, o) => {
            await s.stagger(range(SL[0], SL[1]).map((i) => () => o.vals[i].flash({ color: C.green })), 150);
            await o.count.write();
          },
        },
        {
          say: 'An infinite sequence has an initial index but no final one, like the bit sequence from before. The start can be any integer; in code, zero is the usual choice.',
          do: (s, o) => o.inf.write({ duration: 1200 }),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'monotone',
      title: 'Going up, going down',
      scene(s) {
        const pos = [[250, 215], [710, 215], [250, 440], [710, 440]];
        const panels = PANELS.map((p, k) => {
          const [x, y] = pos[k];
          return {
            b: bars(s, p.vals, { x, y, w: 40, gap: 16, maxH: 110, color: p.color, size: 30 }),
            label: s.text(`${p.word}: $${p.rel}$`, { x, y: y + 40, size: 30, color: C[p.color], visible: false }),
          };
        });
        const foot = tc(s, '\\text{increasing} \\Rightarrow \\text{nondecreasing}, \\quad (-1)^n: \\text{ none of the four}', 480, 535, { size: 30 });
        return { panels, foot };
      },
      steps: [
        {
          say: 'A sequence is increasing when every term is strictly bigger than the one before: $a_n < a_{n+1}${a n is less than a n plus one}.',
          do: async (s, o) => {
            await o.panels[0].b.growAll();
            await o.panels[0].label.fadeIn();
          },
        },
        {
          say: 'Allow ties and it is nondecreasing: each term is at least the one before. Timestamps in a log behave like this; two events can share a second, but time never runs back.',
          do: async (s, o) => {
            await o.panels[1].b.growAll();
            await o.panels[1].label.fadeIn();
          },
        },
        {
          say: 'Flip the inequalities for the other two. Strictly smaller each time is decreasing; smaller or equal is nonincreasing.',
          do: async (s, o) => {
            await s.all(o.panels[2].b.growAll(), o.panels[3].b.growAll());
            await s.all(o.panels[2].label.fadeIn(), o.panels[3].label.fadeIn());
          },
        },
        {
          say: 'An increasing sequence is automatically nondecreasing, and likewise for the decreasing pair. A sequence that goes up and down, like $(-1)^n${minus one to the n}, is none of the four.',
          do: (s, o) => o.foot.write({ duration: 1200 }),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-monotone',
      kind: 'try',
      title: 'Which words fit?',
      say: 'Your turn. Watch for ties: one tie is enough to rule out a strict word.',
      prompt: `Let $d_n = \\left\\lceil \\tfrac{10}{n} \\right\\rceil$ for $n \\ge 1$, so the sequence begins $${texTerms(D_TERMS.slice(0, 8))}$. Select **every** word that describes $\\{d_n\\}$.`,
      answer: { type: 'multi', value: D_ANSWER },
      choices: MONO_WORDS.map((w) => ({
        id: w,
        label: w,
        why: {
          increasing: 'The terms never go up: $\\tfrac{10}{n}$ shrinks as $n$ grows, and so does its ceiling.',
          nondecreasing: `That would need $d_n \\le d_{n+1}$ everywhere, but already $d_1 = ${D_TERMS[0]} > d_2 = ${D_TERMS[1]}$.`,
          decreasing: `Not strictly: $d_{${D_TIE}} = d_{${D_TIE + 1}} = ${D_TERMS[D_TIE - 1]}$. A single tie breaks "decreasing".`,
          nonincreasing: 'Yes: $\\tfrac{10}{n} \\ge \\tfrac{10}{n+1}$, and rounding both up keeps the order, so $d_n \\ge d_{n+1}$ for every $n$.',
        }[w],
      })),
      hint: 'Compare each term with the next one. Is it ever bigger? Ever equal?',
      solution: [
        `The terms are $${texTerms(D_TERMS.slice(0, 8))}$: each is at least the next, because $\\tfrac{10}{n} \\ge \\tfrac{10}{n+1}$ and the ceiling preserves $\\ge$.`,
        `So $\\{d_n\\}$ is **nonincreasing**. It is not decreasing, since $d_{${D_TIE}} = d_{${D_TIE + 1}}$, and it is neither increasing nor nondecreasing, since it starts by falling.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'arithmetic',
      title: 'Arithmetic sequences: add the same amount',
      scene(s) {
        const top = s.text(`address of element $n$: ${STEP}-byte values from ${ADDR0}`, { x: 480, y: 65, size: 30, color: C.muted, visible: false });
        const xs = ADDR.map((_, i) => 160 + 150 * i);
        const terms = ADDR.map((v, i) => tc(s, String(v), xs[i], 175, { color: C.blue }));
        const names = ADDR.map((_, i) => tc(s, `a_${i}`, xs[i], 225, { size: 30, color: C.muted }));
        const dots = tc(s, '\\ldots', 870, 175);
        const diffs = ADDR.slice(1).map((_, i) => tc(s, `+${STEP}`, xs[i] + 75, 122, { size: 30, color: C.orange }));
        const card = s.defCard({
          y: 378,
          width: 860,
          body: 'An **arithmetic sequence** has the form $a_n = a + dn$ for $n \\ge 0$: it starts at the **initial term** $a$ and adds the **common difference** $d$ at every step.',
          visible: false,
        });
        const ex = tc(s, `a_{${ADDR_K}} = ${ADDR0} + ${STEP} \\cdot ${ADDR_K} = ${addr(ADDR_K)}`, 480, 535, { size: 40, color: C.green });
        return { top, terms, names, dots, diffs, card, ex };
      },
      steps: [
        {
          say: 'An array of eight-byte numbers starts at address four thousand. Element zero sits at four thousand, element one at four thousand and eight, and so on.',
          do: async (s, o) => {
            await o.top.fadeIn();
            await s.stagger(o.terms.map((t, i) => () => s.all(t.fadeIn({ shift: [0, 8] }), o.names[i].fadeIn())), 250);
            await o.dots.fadeIn();
          },
        },
        {
          say: 'Each term is the one before plus a fixed amount, here eight. That makes it an arithmetic sequence, with common difference eight.',
          do: async (s, o) => {
            await s.stagger(o.diffs.map((d) => () => d.fadeIn({ shift: [0, 6] })), 200);
            await o.card.reveal();
          },
        },
        {
          say: 'The formula jumps straight to any term. Element twenty-five lives at four thousand plus eight times twenty-five, which is forty-two hundred.',
          do: (s, o) => o.ex.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'geometric',
      title: 'Geometric sequences: multiply by the same amount',
      scene(s) {
        const xs = CAP.map((_, i) => 330 + 125 * i);
        const capL = note(s, 'array capacity', 60, 155, { color: C.ink });
        const caps = CAP.map((v, i) => tc(s, String(v), xs[i], 155, { color: C.blue }));
        const capR = CAP.slice(1).map((_, i) => tc(s, '\\times 2', xs[i] + 62, 105, { size: 30, color: C.orange }));
        const seaL = note(s, 'search range', 60, 300, { color: C.ink });
        const seas = SEARCH.map((v, i) => tc(s, String(v), xs[i], 300, { color: C.red }));
        const seaR = SEARCH.slice(1).map((_, i) => tc(s, '\\times 0.5', xs[i] + 62, 250, { size: 30, color: C.orange }));
        const card = s.defCard({
          y: 300,
          width: 860,
          body: 'A **geometric sequence** has the form $g_n = a\\,r^n$ for $n \\ge 0$: it starts at the **initial term** $a$ and multiplies by the **common ratio** $r$ at every step.',
          visible: false,
        });
        const ex = tc(s, `c_{${CAP_K}} = 4 \\cdot 2^{${CAP_K}} = ${CAP_AT}`, 480, 480, { size: 38, color: C.green });
        return { capL, caps, capR, seaL, seas, seaR, card, ex };
      },
      steps: [
        {
          say: 'A growable array doubles its capacity whenever it fills up: four, eight, sixteen, thirty-two. Each term is the one before times two.',
          do: async (s, o) => {
            await o.capL.fadeIn();
            await s.stagger(o.caps.map((t) => () => t.fadeIn({ shift: [0, 8] })), 220);
            await s.stagger(o.capR.map((t) => () => t.fadeIn({ shift: [0, 6] })), 150);
          },
        },
        {
          say: 'Binary search does the opposite: every comparison halves the range still to be searched. The ratio is one half, so the sequence decreases.',
          do: async (s, o) => {
            await o.seaL.fadeIn();
            await s.stagger(o.seas.map((t) => () => t.fadeIn({ shift: [0, 8] })), 220);
            await s.stagger(o.seaR.map((t) => () => t.fadeIn({ shift: [0, 6] })), 150);
          },
        },
        {
          say: 'Both are geometric sequences, $g_n = a r^n${g n equals a times r to the n}. After ten doublings the capacity is four times two to the ten, which is four thousand and ninety-six.',
          do: async (s, o) => {
            await s.all(...[o.capL, ...o.caps, ...o.capR, o.seaL, ...o.seas, ...o.seaR].map((m) => m.fadeOut()));
            await o.card.reveal();
            await o.ex.write();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-terms',
      kind: 'blanks',
      title: 'Compute the terms',
      say: 'Use the formulas. Watch the third one: its first index is one, not zero.',
      prompt: 'Type each value. For an arithmetic sequence, count how many steps of $d$ separate the term you want from the one you know.',
      lines: BT.map((it) => [it.tex, { id: it.id, answer: { type: 'number', value: String(it.v) }, hint: `$${it.how}$` }]),
      solution: BT.map((it) => `$${it.how}$, so the answer is $${it.v}$.`),
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'recurrence',
      title: 'Recurrence relations',
      scene(s) {
        const r1 = tc(s, `\\part{i}{a_0 = ${ADDR0}}, \\qquad \\part{r}{a_n = a_{n-1} + ${STEP}} \\ \\ (n \\ge 1)`, 480, 140, { size: 38 });
        const r2 = tc(s, `\\part{i}{c_0 = ${CAP[0]}}, \\qquad \\part{r}{c_n = 2\\,c_{n-1}} \\ \\ (n \\ge 1)`, 480, 225, { size: 38 });
        const labI = s.text('initial value', { x: 300, y: 310, size: 32, color: C.blue, visible: false });
        const labR = s.text('recurrence relation', { x: 620, y: 310, size: 32, color: C.teal, visible: false });
        const h1 = tl(s, `h_1 = ${HAN[0]}`, 60, 130, { size: 36, color: C.blue });
        const hn = tl(s, 'h_n = 2h_{n-1} + 1 \\ \\ (n \\ge 2)', 60, 195, { size: 36, color: C.teal });
        const why = note(s, 'move $n - 1$ disks aside, move the largest, move the $n - 1$ back on top', 60, 300, { width: 390 });
        const t = traceTable(s, { x: 490, y: 110, cols: ['n', '2h_{n-1} + 1', 'h_n'], colW: [80, 220, 110], rowH: 52, rows: HAN_ROWS });
        const expl = tl(s, 'h_n = 2^n - 1', 60, 390, { size: 40, color: C.green });
        const cmp = note(s, 'explicit: jump straight to $h_{20}$. Recurrence: walk through every term before it.', 60, 480, { width: 400 });
        return { r1, r2, labI, labR, h1, hn, why, t, expl, cmp };
      },
      steps: [
        {
          say: 'The same sequences can be built step by step. Give the first term, the initial value, and a rule that makes each term from earlier ones: a recurrence relation.',
          do: async (s, o) => {
            await s.all(o.r1.write(), o.r2.write());
            await s.all(o.r1.color('i', C.blue), o.r2.color('i', C.blue), o.labI.fadeIn());
            await s.all(o.r1.color('r', C.teal), o.r2.color('r', C.teal), o.labR.fadeIn());
          },
        },
        {
          say: 'Some sequences come naturally as recurrences. To move a tower of $n${n} disks, move the top $n - 1${n minus one} aside, move the largest, and move the rest back: $h_n = 2h_{n-1} + 1${h n equals two h n minus one, plus one}.',
          do: async (s, o) => {
            await s.all(o.r1.fadeOut(), o.r2.fadeOut(), o.labI.fadeOut(), o.labR.fadeOut());
            await s.all(o.h1.write(), o.hn.write());
            await o.why.fadeIn();
          },
        },
        {
          say: 'Run it like a loop. Start from one disk, one move, and each new row doubles the last answer and adds one.',
          do: async (s, o) => {
            await o.t.showHeader();
            await s.stagger(HAN_ROWS.map((_, i) => () => o.t.showRow(i)), 450);
          },
        },
        {
          say: 'These are the numbers from the start of the lecture, $2^n - 1${two to the n, minus one}. An explicit formula jumps straight to any term; a recurrence has to walk through every term before it.',
          do: async (s, o) => {
            await o.expl.write();
            await o.cmp.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'initial-values',
      title: 'How many starting values?',
      scene(s) {
        const rule = tc(s, 's_n = s_{n-1} + s_{n-2}', 480, 70, { size: 42 });
        const c0 = s.text('ends in 0: a good string of length $n - 1$, then 0', { x: 480, y: 135, size: 30, color: C.muted, visible: false });
        const c1 = s.text('ends in 1: a good string of length $n - 2$, then 01', { x: 480, y: 180, size: 30, color: C.muted, visible: false });
        const stuck = tc(s, `s_3 = s_2 + s_1 = \\col{yellow}{?} + ${NO11[0]}`, 480, 255, { size: 38 });
        const init = tc(s, `s_1 = ${NO11[0]}, \\qquad s_2 = ${NO11[1]}`, 480, 255, { size: 38, color: C.blue });
        const b = bars(s, NO11, { x: 480, y: 480, w: 50, gap: 24, maxH: 150, labels: (i) => String(i + 1), size: 30 });
        const fib = tc(s, `\\text{start } ${FIB[0]}, ${FIB[1]}: \\quad ${texTerms(FIB)}`, 480, 135, { size: 34, color: C.teal });
        const law = s.text('looks back $k$ steps: needs $k$ initial values', { x: 480, y: 190, size: 32, color: C.green, visible: false });
        return { rule, c0, c1, stuck, init, b, fib, law };
      },
      steps: [
        {
          say: 'Count the bit strings of length $n${n} with no two ones in a row. A good string ends in zero after any good string one shorter, or in zero one after any good string two shorter.',
          do: async (s, o) => {
            await s.all(o.c0.fadeIn(), o.c1.fadeIn());
            await o.rule.write();
          },
        },
        {
          say: 'This rule looks back two steps. Knowing only $s_1 = 2${s one equals two} is not enough: the very first use, $s_3${s three}, already needs $s_2${s two}.',
          do: async (s, o) => {
            await o.stuck.write();
            await o.stuck.indicate();
          },
        },
        {
          say: 'So give two initial values: two strings of length one, and three of length two. Now every later term follows: five, eight, thirteen, and on.',
          do: async (s, o) => {
            await s.all(o.stuck.fadeOut(), o.init.fadeIn({ shift: [0, 0] }));
            await o.b.growAll(220);
          },
        },
        {
          say: 'The same rule from one and one gives a different sequence, the Fibonacci numbers. In general, a recurrence that looks back $k${k} steps needs $k${k} initial values.',
          do: async (s, o) => {
            await s.all(o.c0.fadeOut(), o.c1.fadeOut());
            await o.fib.write();
            await o.law.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'try-initial',
      kind: 'try',
      title: 'Count the starting values',
      say: 'Find the furthest step back the rule reaches.',
      prompt: 'A sequence satisfies $e_n = e_{n-1} + 2e_{n-3}$ for every $n \\ge 3$. How many initial values must be given before every term is determined?',
      answer: { type: 'choice', value: NEED_ANSWER },
      choices: NEED_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          1: 'One value, $e_0$, is not enough: computing $e_3$ needs $e_2$ and $e_0$, and nothing gives $e_1$ or $e_2$.',
          2: 'The rule skips $e_{n-2}$, but it still reaches three steps back. With only $e_0$ and $e_1$, the first use, $e_3$, needs $e_2$ as well.',
          3: `Yes: the rule reaches back ${NEED} steps, to $e_{n-3}$, so $e_0, e_1, e_2$ must be given. From then on $e_3, e_4, \\ldots$ follow.`,
          4: `Three are enough: once $e_0, e_1, e_2$ are known, the rule produces $e_3$, and each later term uses only terms already computed.`,
        }[c.k],
      })),
      hint: 'The number of initial values is the largest gap between $n$ and an index on the right side.',
      solution: [
        `The right side uses $e_{n-1}$ and $e_{n-3}$; the furthest reach is ${NEED} steps back.`,
        `So the first ${NEED} terms $e_0, e_1, e_2$ must be given. The first computed term is $e_3 = e_2 + 2e_0$, and every later one uses only earlier terms.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'modelling',
      title: 'Modelling with a recurrence',
      scene(s) {
        const def = note(s, '$m_n$: infected machines after $n$ hours', 60, 100, { color: C.ink, size: 32, width: 440 });
        const init = tl(s, `m_0 = ${WORM0}`, 60, 175, { size: 38, color: C.blue });
        const rec = tl(s, `m_n = m_{n-1} + ${WORM_NEW}m_{n-1} - ${WORM_CLEAN}`, 60, 250, { size: 36, color: C.teal });
        const legend = note(s, 'stay infected, plus new infections, minus cleaned', 60, 315, { width: 420 });
        const check = tl(s, `m_1 = ${WORM0} + ${WORM_NEW} \\cdot ${WORM0} - ${WORM_CLEAN} = ${WORM[1]} \\ \\checkmark`, 60, 410, { size: 34, color: C.green });
        const one = note(s, 'one step back: one initial value', 60, 485, { width: 420 });
        const t = traceTable(s, { x: 540, y: 110, cols: ['n', `3m_{n-1} - ${WORM_CLEAN}`, 'm_n'], colW: [70, 200, 100], rowH: 56, rows: WORM_ROWS });
        return { def, init, rec, legend, check, one, t };
      },
      steps: [
        {
          say: 'Model a worm spreading on a network. First name the quantity and its index: $m_n${m n} is the number of infected machines after $n${n} hours. Four are infected at the start.',
          do: async (s, o) => {
            await o.def.fadeIn();
            await o.init.write();
          },
        },
        {
          say: 'Now build hour $n${n} from hour $n - 1${n minus one}. Every infected machine stays infected and infects two more, then the admins clean five, so $m_n = 3m_{n-1} - 5${m n equals three m n minus one, minus five}.',
          do: async (s, o) => {
            await o.rec.write();
            await o.legend.fadeIn();
            await o.rec.swap(`m_n = 3m_{n-1} - ${WORM_CLEAN} \\ \\ (n \\ge 1)`);
          },
        },
        {
          say: 'Check the model by hand on the first hour: four stay, eight are new, five are cleaned, which leaves seven.',
          do: (s, o) => o.check.write(),
        },
        {
          say: 'The rule looks back one step, so one initial value is enough. Run it: seven, sixteen, forty-three, then a hundred and twenty-four after four hours.',
          do: async (s, o) => {
            await o.one.fadeIn();
            await o.t.showHeader();
            await s.stagger(WORM_ROWS.map((_, i) => () => o.t.showRow(i)), 450);
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-model',
      kind: 'workout',
      title: 'Model the spread',
      say: 'Grab paper. Write the initial value and the recurrence before you compute anything.',
      ...wormItem(WORM_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const d = { m0: rand.int(3, 9), k: rand.int(1, 3), c: rand.int(2, 9), N: rand.pick([4, 5]) };
          const w = recTerms([d.m0], (p, n) => (d.k + 1) * p(n - 1) - d.c, d.N + 1, 0);
          if (monotone(w).increasing && w[d.N] <= 3000) return wormItem(d);
        }
        return wormItem(WORM_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-recurrence',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the two ways of describing a sequence into your own words.',
      prompt: 'Compare an explicit formula with a recurrence relation for the same sequence, using $h_n = 2^n - 1$ and $h_1 = 1$, $h_n = 2h_{n-1} + 1$ as the example. Then explain how you decide how many initial values a recurrence needs, and why it needs them.',
      points: [
        'An explicit formula gives $h_n$ directly from $n$, so any term can be computed at once.',
        'A recurrence gives each term from earlier terms; computing $h_n$ means computing every term before it.',
        'A recurrence alone does not pin down the sequence: the same rule with different initial values gives different sequences.',
        'If the rule reaches back $k$ steps (to $a_{n-k}$), the first $k$ terms must be given, because the first use of the rule needs all of them.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A sequence maps consecutive indices to terms; a slice from $m$ to $n$ has $n - m + 1$ terms.', 95),
          recapItem(s, '• Increasing: $a_n < a_{n+1}$. Nondecreasing allows ties; likewise for decreasing.', 185),
          recapItem(s, '• Arithmetic: $a_n = a + dn$. Geometric: $g_n = a r^n$.', 275),
          recapItem(s, '• A recurrence builds terms from earlier ones and needs one initial value per step back.', 365),
          recapItem(s, 'Next: adding up the terms of a sequence with sigma notation.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A sequence is a function on consecutive integers, and a finite one from index $m${m} to index $n${n} has $n - m + 1${n minus m plus one} terms.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Increasing means strictly up at every step; nondecreasing allows ties. Decreasing and nonincreasing are the same idea downward.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Arithmetic sequences add a common difference; geometric sequences multiply by a common ratio.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A recurrence builds each term from earlier ones, and it needs as many initial values as the steps it looks back.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: adding up the terms of a sequence, with sigma notation and a few closed forms.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
