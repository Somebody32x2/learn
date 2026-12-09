/**
 * Lecture · Discrete probability (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   sample-space       a random 4-bit string: experiment, outcome, the 16-string sample space, an event as a subset
 *   distribution       a load balancer with probabilities 1/2, 1/4, 1/8, 1/8: a distribution, p(E) as a sum;
 *                      the uniform distribution p(E) = |E|/|S|
 *   counting-prob      count the event, count the sample space: three 1s in a byte (7/32), a random test sample of
 *                      3 servers out of 10 with 4 faulty (1/6 all fine, 1/2 exactly one faulty)
 *   try-uniform        a random 4-digit PIN has distinct digits with probability 63/125
 *   unions             mutually exclusive events add; random IDs 1–30, even or a multiple of 3: inclusion–exclusion
 *                      on a Venn diagram, 2/3; three or more events
 *   complement         p(Ē) = 1 − p(E); a byte with at least one 1; 4 keys in 10 buckets collide with probability 62/125
 *   conditional        back to the bit grid: given the first bit is 1, exactly three 1s goes from 1/4 to 3/8;
 *                      p(E|F) = p(E∩F)/p(F); p(Ē|F) = 1 − p(E|F)
 *   blanks-cond        a job on one of 12 threads: p(E), p(F), the union, a complement, p(E|F), independent? (typed + chips)
 *   independence       exactly two 1s is independent of the first bit: p(T|F) = p(T), the product rule;
 *                      mutual independence; three replicas
 *   try-independent    the trap: disjoint events with positive probability are never independent
 *   bayes              a spam filter: 100 emails as a tree of counts, p(W) by total probability, p(S|W) = 5/7;
 *                      Bayes' theorem
 *   wo-bayes           an intrusion alarm: probability of an attack given an alarm (generate)
 *   explain-prob       mutually exclusive vs independent, and why the base rate matters in Bayes
 *   recap              the five ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const must = (cond, msg) => {
  if (!cond) throw new Error(`probability: ${msg}`);
};
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A reduced fraction [n, d] with d > 0. */
const fr = (n, d = 1) => {
  const g = gcd(n, d) || 1;
  const sg = d < 0 ? -1 : 1;
  return [(sg * n) / g, (sg * d) / g];
};
const fadd = ([a, b], [c, d]) => fr(a * d + c * b, b * d);
const fsub = ([a, b], [c, d]) => fr(a * d - c * b, b * d);
const fmul = ([a, b], [c, d]) => fr(a * c, b * d);
const fdiv = ([a, b], [c, d]) => fr(a * d, b * c);
const ONE = [1, 1];
const fstr = ([n, d]) => (d === 1 ? String(n) : `${n}/${d}`);
const ftex = ([n, d]) => (d === 1 ? String(n) : `\\frac{${n}}{${d}}`);
const tft = ([n, d]) => (d === 1 ? String(n) : `\\frac{${n}}{${d}}`);
const is = (f, str) => fstr(f) === str;
const binom = (n, k) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};
const falling = (n, k) => Array.from({ length: k }, (_, i) => n - i).reduce((a, b) => a * b, 1);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// the bit grid: every 4-bit string; row = first two bits, column = last two bits
const BITS = Array.from({ length: 16 }, (_, k) => k.toString(2).padStart(4, '0'));
const ones = (w) => [...w].filter((c) => c === '1').length;
const GX0 = 92;
const GDX = 96;
const GY0 = 150;
const GDY = 72;
const cellXY = (k) => [GX0 + GDX * (k % 4), GY0 + GDY * Math.floor(k / 4)];
const EX_OUT = '1011';
const TWO = BITS.filter((w) => ones(w) === 2);
const P_TWO = fr(TWO.length, BITS.length);
must(TWO.length === 6 && is(P_TWO, '3/8'), 'six strings with two 1s');

// distribution: a load balancer
const LB = [['A', [1, 2]], ['B', [1, 4]], ['C', [1, 8]], ['D', [1, 8]]];
must(is(LB.reduce((t, [, p]) => fadd(t, p), [0, 1]), '1'), 'load balancer sums to 1');
const LB_EVENT = ['A', 'C'];
const LB_P = LB.filter(([s]) => LB_EVENT.includes(s)).reduce((t, [, p]) => fadd(t, p), [0, 1]);
must(is(LB_P, '5/8'), 'A or C');

// counting-prob
const BYTE_K = 3;
const BYTE_EV = binom(8, BYTE_K);
const BYTE_P = fr(BYTE_EV, 2 ** 8);
must(BYTE_EV === 56 && is(BYTE_P, '7/32'), 'three 1s in a byte');
const SRV_N = 10;
const SRV_BAD = 4;
const SRV_K = 3;
const SRV_ALL = binom(SRV_N, SRV_K);
const SRV_GOOD = binom(SRV_N - SRV_BAD, SRV_K);
const SRV_P_GOOD = fr(SRV_GOOD, SRV_ALL);
const SRV_ONE = binom(SRV_BAD, 1) * binom(SRV_N - SRV_BAD, SRV_K - 1);
const SRV_P_ONE = fr(SRV_ONE, SRV_ALL);
must(SRV_ALL === 120 && SRV_GOOD === 20 && is(SRV_P_GOOD, '1/6') && SRV_ONE === 60 && is(SRV_P_ONE, '1/2'), 'server sample');

// try-uniform: a random 4-digit PIN with distinct digits
const PIN_DISTINCT = falling(10, 4);
const PIN_P = fr(PIN_DISTINCT, 10 ** 4);
must(PIN_DISTINCT === 5040 && is(PIN_P, '63/125'), 'PIN');
const PIN_SETS = fr(binom(10, 4), 10 ** 4);
const PIN_ADJ = fr(10 * 9 ** 3, 10 ** 4);
must(is(PIN_SETS, '21/1000') && is(PIN_ADJ, '729/1000'), 'PIN distractors');

// unions: a random ID from 1 to 30
const IDS = range(1, 30);
const U_E = IDS.filter((n) => n % 2 === 0);
const U_F = IDS.filter((n) => n % 3 === 0);
const U_EF = U_E.filter((n) => U_F.includes(n));
const U_EorF = IDS.filter((n) => U_E.includes(n) || U_F.includes(n));
const U_P = fr(U_EorF.length, IDS.length);
must(U_E.length === 15 && U_F.length === 10 && U_EF.length === 5 && is(U_P, '2/3'), 'inclusion-exclusion');
must(U_E.length + U_F.length - U_EF.length === U_EorF.length, 'inclusion-exclusion count');
const U_ONLY_E = U_E.length - U_EF.length;
const U_ONLY_F = U_F.length - U_EF.length;
const U_NONE = IDS.length - U_EorF.length;

// complement
const BYTE_NONE = fr(1, 2 ** 8);
const BYTE_SOME = fsub(ONE, BYTE_NONE);
must(is(BYTE_SOME, '255/256'), 'at least one 1');
const HASH_K = 4;
const HASH_M = 10;
const HASH_NOCOL = fr(falling(HASH_M, HASH_K), HASH_M ** HASH_K);
const HASH_COL = fsub(ONE, HASH_NOCOL);
must(is(HASH_NOCOL, '63/125') && is(HASH_COL, '62/125'), 'hash collision');

// conditional: exactly three 1s, given the first bit is 1
const F_SET = BITS.filter((w) => w[0] === '1');
const THREE = BITS.filter((w) => ones(w) === 3);
const THREE_F = THREE.filter((w) => F_SET.includes(w));
const P_THREE = fr(THREE.length, 16);
const P_THREE_F = fr(THREE_F.length, F_SET.length);
const P_NOT_THREE_F = fsub(ONE, P_THREE_F);
must(is(P_THREE, '1/4') && THREE_F.length === 3 && is(P_THREE_F, '3/8') && is(P_NOT_THREE_F, '5/8'), 'conditional');
must(is(fdiv(fr(THREE_F.length, 16), fr(F_SET.length, 16)), fstr(P_THREE_F)), 'definition matches');
const F_RECT = [GX0 - GDX / 2, GY0 + 2 * GDY - 34, 4 * GDX, 2 * GDY - 4];

// independence: exactly two 1s and the first bit
const TWO_F = TWO.filter((w) => F_SET.includes(w));
const P_F = fr(F_SET.length, 16);
const P_TWO_F = fr(TWO_F.length, F_SET.length);
const P_TWO_AND_F = fr(TWO_F.length, 16);
must(is(P_TWO_F, fstr(P_TWO)) && is(P_TWO_AND_F, fstr(fmul(P_TWO, P_F))), 'two 1s is independent of the first bit');
const REP_UP = [9, 10];
const REP_N = 3;
const fpow = (f, n) => Array.from({ length: n }, () => f).reduce(fmul, ONE);
const REP_ALL = fpow(REP_UP, REP_N);
const REP_ONE = fsub(ONE, fpow(fsub(ONE, REP_UP), REP_N));
must(is(REP_ALL, '729/1000') && is(REP_ONE, '999/1000'), 'replicas');

// try-independent: disjoint events E = starts with 0, F = starts with 11
const TI_E = BITS.filter((w) => w[0] === '0');
const TI_F = BITS.filter((w) => w.startsWith('11'));
const TI_PE = fr(TI_E.length, 16);
const TI_PF = fr(TI_F.length, 16);
const TI_PROD = fmul(TI_PE, TI_PF);
must(TI_E.every((w) => !TI_F.includes(w)) && is(TI_PROD, '1/8'), 'disjoint, product 1/8');

// blanks-cond: a job lands on one of 12 threads
const TH = range(1, 12);
const BE = TH.filter((n) => n % 2 === 0);
const BF = TH.filter((n) => n <= 5);
const BEF = BE.filter((n) => BF.includes(n));
const B_PE = fr(BE.length, 12);
const B_PF = fr(BF.length, 12);
const B_UNION = fr(BE.length + BF.length - BEF.length, 12);
const B_NOTF = fsub(ONE, B_PF);
const B_COND = fr(BEF.length, BF.length);
const B_INDEP = is(fr(BEF.length, 12), fstr(fmul(B_PE, B_PF)));
must(is(B_UNION, '3/4') && is(B_COND, '2/5') && !B_INDEP, 'blanks');

// bayes: a spam filter, W = the message contains the word "free"
const BY_S = [1, 5];
const BY_WS = [1, 2];
const BY_WN = [1, 20];
const BY_N = 100;
const BY_SPAM = (BY_N * BY_S[0]) / BY_S[1];
const BY_HAM = BY_N - BY_SPAM;
const BY_SPAM_W = (BY_SPAM * BY_WS[0]) / BY_WS[1];
const BY_HAM_W = (BY_HAM * BY_WN[0]) / BY_WN[1];
const BY_PW = fadd(fmul(BY_WS, BY_S), fmul(BY_WN, fsub(ONE, BY_S)));
const BY_POST = fdiv(fmul(BY_WS, BY_S), BY_PW);
must(BY_SPAM === 20 && BY_SPAM_W === 10 && BY_HAM_W === 4 && is(BY_PW, '7/50') && is(BY_POST, '5/7'), 'spam filter');
must(is(fr(BY_SPAM_W, BY_SPAM_W + BY_HAM_W), fstr(BY_POST)), 'counts agree with Bayes');

// wo-bayes
function bayesItem({ base, hit, fa }) {
  const num = fmul(hit, base);
  const rest = fmul(fa, fsub(ONE, base));
  const pAlarm = fadd(num, rest);
  const post = fdiv(num, pAlarm);
  return {
    prompt:
      `An intrusion detector watches network connections. A fraction $${ftex(base)}$ of all connections are attacks. ` +
      `It raises an alarm on an attack with probability $${ftex(hit)}$, and on a harmless connection with probability $${ftex(fa)}$.\n\n` +
      'A connection sets off the alarm. What is the probability that it is an attack? Give an exact fraction.',
    answer: { type: 'number', value: fstr(post) },
    hints: [
      `Let $A$ be "attack" and $R$ be "alarm". You know $p(A)$, $p(R \\mid A)$ and $p(R \\mid \\overline{A})$, and you want $p(A \\mid R)$.`,
      `First find $p(R) = p(R \\mid A)\\,p(A) + p(R \\mid \\overline{A})\\,p(\\overline{A})$, then divide the attack part by it.`,
    ],
    solution: [
      `$p(\\overline{A}) = 1 - ${tft(base)} = ${tft(fsub(ONE, base))}$.`,
      `$p(R) = ${tft(hit)} \\cdot ${tft(base)} + ${tft(fa)} \\cdot ${tft(fsub(ONE, base))} = ${tft(num)} + ${tft(rest)} = ${tft(pAlarm)}$.`,
      `By Bayes' theorem, $p(A \\mid R) = \\dfrac{${tft(num)}}{${tft(pAlarm)}} = ${ftex(post)}$.`,
      'Attacks are rare, so most alarms come from the many harmless connections even though each one rarely trips it.',
    ],
  };
}
const WO_FIXED = { base: [1, 50], hit: [9, 10], fa: [1, 10] };
must(bayesItem(WO_FIXED).answer.value === '9/58', 'workout fixed answer');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** The 16 four-bit strings in a 4 × 4 grid: [{ w, m }]. */
const bitGrid = (s, visible = false) =>
  BITS.map((w, k) => {
    const [x, y] = cellXY(k);
    return { w, m: s.tex(`\\mathtt{${w}}`, { x, y, size: 30, visible }) };
  });
const paint = (cells, set, color) => cells.filter((c) => set.includes(c.w)).map((c) => c.m.recolor(color));
const fRect = (s) => s.rect(...F_RECT, { color: C.orange, radius: 12, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'probability',
  title: 'Discrete probability',
  goals: [
    'Name the experiment, sample space and events of a random process, and find $p(E)$ from a distribution',
    'Use counting to find probabilities under the uniform distribution',
    'Combine events: mutually exclusive unions, inclusion–exclusion and complements',
    'Compute conditional probabilities, test independence, and invert a conditional with Bayes’ theorem',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'sample-space',
      title: 'Experiments, outcomes and events',
      scene(s) {
        const cells = bitGrid(s);
        const box = s.rect(GX0 - GDX / 2, GY0 - 36, 4 * GDX, 4 * GDY, { color: C.blue, radius: 12, visible: false });
        const exp = note(s, '**Experiment:** draw one random 4-bit string.', 460, 85, { width: 450, color: C.ink });
        const out = note(s, `**Outcome:** the string you get, like $\\mathtt{${EX_OUT}}$.`, 460, 175, { width: 450, color: C.ink });
        const S = note(s, `**Sample space** $S$: all $${BITS.length}$ outcomes.`, 460, 265, { width: 450, color: C.blue });
        const E = note(s, `**Event** $E$: exactly two 1s, a subset with $|E| = ${TWO.length}$.`, 460, 360, { width: 450, color: C.green });
        const card = s.defCard({
          y: 490,
          width: 860,
          title: false,
          body: 'An **event** is any subset of the sample space. It *happens* when the outcome lands inside it.',
          visible: false,
        });
        return { cells, box, exp, out, S, E, card };
      },
      steps: [
        {
          say: 'A program asks a random generator for a four-bit string. Running it once is an experiment, and the string that comes back is an outcome.',
          do: async (s, o) => {
            await show(o.exp);
            const ex = o.cells.find((c) => c.w === EX_OUT);
            await s.all(show(ex.m), show(o.out));
            await ex.m.indicate();
          },
        },
        {
          say: 'The set of all possible outcomes is the sample space $S${S}. Here it holds all sixteen strings.',
          do: async (s, o) => {
            await s.stagger(o.cells.filter((c) => c.w !== EX_OUT).map((c) => () => show(c.m)), 40);
            await s.all(show(o.box), show(o.S));
          },
        },
        {
          say: 'An event is a subset of the sample space, such as the strings with exactly two ones. There are six of them, and the event happens when the outcome is one of the six.',
          do: async (s, o) => {
            await s.all(...paint(o.cells, TWO, C.green), show(o.E));
            await o.card.reveal();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'distribution',
      title: 'Probability distributions',
      scene(s) {
        const table = tc(
          s,
          `\\begin{array}{c|cccc} s & ${LB.map(([n]) => `\\text{${n}}`).join(' & ')} \\\\ \\hline p(s) & ${LB.map(([, [n, d]]) => `\\dfrac{${n}}{${d}}`).join(' & ')} \\end{array}`,
          480,
          92,
          { size: 30 },
        );
        const card = s.defCard({
          y: 278,
          width: 860,
          body: 'A **probability distribution** gives every outcome $s$ a number $0 \\le p(s) \\le 1$, and these numbers add up to $1$. The probability of an event is $p(E) = \\sum_{s \\in E} p(s)$.',
          visible: false,
        });
        const ev = tc(s, `p(\\{\\text{A}, \\text{C}\\}) = ${tft(LB[0][1])} + ${tft(LB[2][1])} = ${tft(LB_P)}`, 480, 432, { size: 32, color: C.blue });
        const uni = tc(s, `\\text{uniform: } \\ p(s) = \\frac{1}{|S|}, \\quad p(E) = \\frac{|E|}{|S|} = \\frac{${TWO.length}}{${BITS.length}} = ${ftex(P_TWO)}`, 480, 524, { size: 32, color: C.green });
        return { table, card, ev, uni };
      },
      steps: [
        {
          say: 'A load balancer sends each request to one of four servers, but not equally often: half go to $\\text{A}${A}, a quarter to $\\text{B}${B}, and an eighth each to $\\text{C}${C} and $\\text{D}${D}.',
          do: (s, o) => o.table.write({ duration: 1400 }),
        },
        {
          say: 'That table is a probability distribution: each outcome gets a number between zero and one, and the numbers add up to one. The probability of an event is the sum over its outcomes.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'So the chance that a request lands on $\\text{A}${A} or $\\text{C}${C} is a half plus an eighth, five eighths.',
          do: (s, o) => o.ev.write(),
        },
        {
          say: 'When every outcome is equally likely the distribution is uniform, and $p(E)${p of E} is just the size of $E${E} over the size of $S${S}. For the bit strings, two ones has probability six sixteenths, three eighths.',
          do: (s, o) => o.uni.write({ duration: 1200 }),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'counting-prob',
      title: 'Probability by counting',
      scene(s) {
        const recipe = s.text('Uniform: count the event, count the sample space, divide.', { x: 480, y: 60, size: 32, color: C.blue, visible: false });
        const byteL = note(s, 'A random byte has exactly three 1s:', 60, 150);
        const byte = tl(s, `\\frac{\\binom{8}{${BYTE_K}}}{2^8} = \\frac{${BYTE_EV}}{${2 ** 8}} = ${ftex(BYTE_P)}`, 590, 150);
        const srv = note(s, `$${SRV_K}$ of $${SRV_N}$ servers, $${SRV_BAD}$ of them faulty, picked at random for testing.`, 60, 255, { width: 840, color: C.ink });
        const goodL = note(s, 'All three are fine:', 60, 355);
        const good = tl(s, `\\frac{\\binom{${SRV_N - SRV_BAD}}{${SRV_K}}}{\\binom{${SRV_N}}{${SRV_K}}} = \\frac{${SRV_GOOD}}{${SRV_ALL}} = ${ftex(SRV_P_GOOD)}`, 590, 355);
        const oneL = note(s, 'Exactly one is faulty:', 60, 488);
        const one = tl(s, `\\frac{\\binom{${SRV_BAD}}{1}\\binom{${SRV_N - SRV_BAD}}{${SRV_K - 1}}}{\\binom{${SRV_N}}{${SRV_K}}} = \\frac{${SRV_ONE}}{${SRV_ALL}} = ${ftex(SRV_P_ONE)}`, 520, 488);
        return { recipe, byteL, byte, srv, goodL, good, oneL, one };
      },
      steps: [
        {
          say: 'Under the uniform distribution, probability is counting: count the outcomes in the event, count the sample space, and divide.',
          do: (s, o) => show(o.recipe),
        },
        {
          say: 'A random byte has two to the eight equally likely values. Exactly three ones means choosing three of the eight positions, $\\binom{8}{3} = 56${eight choose three, fifty six} ways, so the probability is seven thirty-seconds.',
          do: async (s, o) => {
            await show(o.byteL);
            await o.byte.write();
          },
        },
        {
          say: 'Now ten servers, four of them faulty, and a tester picks three at random. All three are fine when all three come from the six good ones: twenty out of a hundred twenty, one sixth.',
          do: async (s, o) => {
            await show(o.srv);
            await show(o.goodL);
            await o.good.write();
          },
        },
        {
          say: 'For exactly one faulty server, pick the faulty one and then two good ones: four times fifteen, sixty out of a hundred twenty, one half.',
          do: async (s, o) => {
            await show(o.oneL);
            await o.one.write();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-uniform',
      kind: 'try',
      title: 'Distinct digits',
      say: 'Your turn. Count the event and the sample space separately.',
      prompt: 'A phone assigns a random 4-digit PIN, each of the $10^4$ PINs from $0000$ to $9999$ equally likely. What is the probability that its four digits are all different?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: `$${ftex(PIN_P)}$`, why: `Right: $10 \\cdot 9 \\cdot 8 \\cdot 7 = ${PIN_DISTINCT}$ PINs have distinct digits, out of $10^4$, and $\\frac{${PIN_DISTINCT}}{10000} = ${ftex(PIN_P)}$.` },
        { id: 'b', label: `$${ftex(PIN_SETS)}$`, why: `That counts sets of four digits, $\\binom{10}{4} = ${binom(10, 4)}$. A PIN is ordered: $1234$ and $4321$ are different outcomes.` },
        { id: 'c', label: `$\\frac{1}{${PIN_DISTINCT}}$`, why: 'That is the chance of one particular PIN among the distinct-digit ones. The event contains all of them.' },
        { id: 'd', label: `$${ftex(PIN_ADJ)}$`, why: `$10 \\cdot 9^3$ only stops each digit from repeating the one just before it, so $1213$ slips through. Each digit must avoid all earlier ones.` },
      ],
      hint: 'Use the product rule: how many choices for the first digit, then the second, and so on?',
      solution: [
        `The sample space has $10^4 = 10000$ equally likely PINs.`,
        `A PIN with distinct digits has $10$ choices for the first digit, $9$ for the second, $8$ for the third and $7$ for the last: $${PIN_DISTINCT}$ PINs.`,
        `So the probability is $\\frac{${PIN_DISTINCT}}{10000} = ${ftex(PIN_P)}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'unions',
      title: 'Unions of events',
      scene(s) {
        const v = s.venn({ sets: ['E', 'F'], x: 230, y: 330, r: 95, visible: false });
        const mx = note(s, '**Mutually exclusive:** $E \\cap F = \\emptyset$.', 460, 70, { width: 460, color: C.ink });
        const add = tl(s, 'p(E \\cup F) = p(E) + p(F)', 460, 135, { size: 32, color: C.blue });
        const ids = note(s, 'A random ID from $1$ to $30$. $E$: even, $F$: a multiple of $3$.', 460, 215, { width: 460, color: C.ink });
        const ie = tl(s, '\\begin{aligned} p(E \\cup F) &= p(E) + p(F) \\\\ &\\quad - p(E \\cap F) \\end{aligned}', 460, 325, { size: 30, color: C.orange });
        const num = tl(s, `= \\frac{${U_E.length}}{30} + \\frac{${U_F.length}}{30} - \\frac{${U_EF.length}}{30} = ${tft(U_P)}`, 460, 435, { size: 32 });
        const three = note(s, 'More events: add the singles, subtract the pairs, add back the triples, and so on.', 60, 525, { width: 840 });
        return { v, mx, add, ids, ie, num, three };
      },
      steps: [
        {
          say: 'Two events are mutually exclusive when they cannot happen together: their intersection is empty. Then the probability of one or the other is the sum of their probabilities.',
          do: async (s, o) => {
            await show(o.mx);
            await o.add.write();
          },
        },
        {
          say: 'Events usually overlap. Pick an ID from one to thirty at random, and let $E${E} be even and $F${F} be a multiple of three. Fifteen IDs are even, ten are multiples of three, and five are both.',
          do: async (s, o) => {
            await s.all(show(o.v), show(o.ids));
            await s.all(o.v.count('E-F', U_ONLY_E), o.v.count('E&F', U_EF.length), o.v.count('F-E', U_ONLY_F), o.v.count("(E|F)'", U_NONE, { color: C.muted }));
          },
        },
        {
          say: 'Adding fifteen and ten counts the five multiples of six twice, so subtract them once. That is inclusion–exclusion, and here it gives two thirds.',
          do: async (s, o) => {
            await o.v.shade('E&F', { color: 'orange' });
            await o.ie.write();
            await o.num.write();
          },
        },
        {
          say: 'With three or more events the pattern continues: add the single events, subtract the pairwise intersections, add back the triple ones. If the events are pairwise mutually exclusive, just add.',
          do: (s, o) => show(o.three),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'complement',
      title: 'The complement',
      scene(s) {
        const card = s.defCard({
          y: 120,
          width: 860,
          title: false,
          body: 'The **complement** $\\overline{E} = S - E$ happens exactly when $E$ does not, so $p(\\overline{E}) = 1 - p(E)$.',
          visible: false,
        });
        const byteL = note(s, 'A random byte has at least one 1:', 60, 210);
        const byte = tl(s, `1 - p(\\mathtt{00000000}) = 1 - \\frac{1}{256} = ${tft(BYTE_SOME)}`, 120, 268, { size: 32 });
        const hashL = note(s, `$${HASH_K}$ keys hashed into $${HASH_M}$ buckets, uniformly and independently.`, 60, 350, { width: 840, color: C.ink });
        const noneL = note(s, 'No collision:', 60, 430);
        const none = tl(s, `\\frac{${HASH_M} \\cdot ${HASH_M - 1} \\cdot ${HASH_M - 2} \\cdot ${HASH_M - 3}}{${HASH_M}^${HASH_K}} = ${ftex(HASH_NOCOL)}`, 400, 430);
        const colL = note(s, 'At least one collision:', 60, 528);
        const col = tl(s, `1 - ${ftex(HASH_NOCOL)} = ${ftex(HASH_COL)}`, 400, 528, { color: C.red });
        return { card, byteL, byte, hashL, noneL, none, colL, col };
      },
      steps: [
        {
          say: 'The complement of $E${E} is everything in the sample space outside $E${E}. Exactly one of the two happens, so their probabilities add to one.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: '"At least one" is the classic place to use it. A byte with at least one one is every byte except all zeros: one minus one over two fifty-six.',
          do: async (s, o) => {
            await show(o.byteL);
            await o.byte.write();
          },
        },
        {
          say: 'Hash four keys into a table of ten buckets. Counting collisions directly is messy, but no collision means four different buckets: ten times nine times eight times seven out of ten to the fourth.',
          do: async (s, o) => {
            await show(o.hashL);
            await show(o.noneL);
            await o.none.write();
          },
        },
        {
          say: 'So some collision happens with probability sixty-two over a hundred twenty-five, about one half, with only four keys in ten buckets.',
          do: async (s, o) => {
            await show(o.colL);
            await o.col.write();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'conditional',
      title: 'Conditional probability',
      scene(s) {
        const cells = bitGrid(s, true);
        const rect = fRect(s);
        const pe = tl(s, `p(E) = \\frac{${THREE.length}}{16} = ${tft(P_THREE)}`, 470, 110, { size: 32, color: C.green });
        const given = note(s, '$F$: the first bit is $1$.', 470, 190, { color: C.orange, width: 440 });
        const pef = tl(s, `p(E \\mid F) = \\frac{${THREE_F.length}}{${F_SET.length}}`, 470, 260, { size: 32, color: C.green });
        const def = tl(s, `p(E \\mid F) = \\frac{p(E \\cap F)}{p(F)} = \\frac{${THREE_F.length}/16}{${F_SET.length}/16}`, 445, 360, { size: 30 });
        const pos = note(s, 'defined when $p(F) > 0$', 470, 430);
        const comp = tl(s, `p(\\overline{E} \\mid F) = 1 - ${tft(P_THREE_F)} = ${tft(P_NOT_THREE_F)}`, 470, 515, { size: 32, color: C.purple });
        return { cells, rect, pe, given, pef, def, pos, comp };
      },
      steps: [
        {
          say: 'Back to the sixteen bit strings. Let $E${E} be exactly three ones: four strings, so $p(E) = \\frac{1}{4}${p of E is one quarter}.',
          do: async (s, o) => {
            await s.all(...paint(o.cells, THREE, C.green));
            await o.pe.write();
          },
        },
        {
          say: 'Now suppose you learn that the first bit is one. Only eight strings are still possible, and three of them have exactly three ones, so the probability of $E${E} given $F${F} is three eighths.',
          do: async (s, o) => {
            await s.all(show(o.rect), show(o.given), ...o.cells.filter((c) => !F_SET.includes(c.w)).map((c) => c.m.animate({ opacity: 0.25 })));
            await o.pef.write();
          },
        },
        {
          say: 'In general, $p(E \\mid F)${p of E given F} is $p(E \\cap F)${p of E and F} divided by $p(F)${p of F}: shrink the sample space to $F${F}, then rescale. It only makes sense when $F${F} can happen.',
          do: async (s, o) => {
            await o.def.write();
            await show(o.pos);
          },
        },
        {
          say: 'Once you are inside $F${F}, the complement rule still works: the chance of not getting exactly three ones, given $F${F}, is one minus three eighths, five eighths.',
          do: async (s, o) => {
            await s.all(...paint(o.cells.filter((c) => F_SET.includes(c.w)), F_SET.filter((w) => !THREE.includes(w)), C.purple));
            await o.comp.write();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-cond',
      kind: 'blanks',
      title: 'Threads and events',
      say: 'Your turn. List the outcomes in each event first, then count.',
      prompt: 'A scheduler assigns a job to one of $12$ worker threads, numbered $1$ to $12$, uniformly at random. Let $E$ be "the thread number is even" and $F$ be "the thread number is at most $5$". Type exact fractions.',
      lines: [
        ['p(E) = ', { id: 'pe', answer: { type: 'number', value: fstr(B_PE) } }, '\\qquad p(F) = ', { id: 'pf', answer: { type: 'number', value: fstr(B_PF) } }],
        ['p(E \\cup F) = ', { id: 'union', answer: { type: 'number', value: fstr(B_UNION) } }, '\\qquad p(\\overline{F}) = ', { id: 'notf', answer: { type: 'number', value: fstr(B_NOTF) } }],
        ['p(E \\mid F) = ', { id: 'cond', answer: { type: 'number', value: fstr(B_COND) } }],
        ['E \\text{ and } F \\text{ are }', { id: 'indep', chips: ['\\text{independent}', '\\text{not independent}'], answer: B_INDEP ? '\\text{independent}' : '\\text{not independent}' }],
      ],
      solution: [
        `$E = \\{${BE.join(', ')}\\}$ and $F = \\{${BF.join(', ')}\\}$, so $p(E) = \\frac{${BE.length}}{12} = ${ftex(B_PE)}$ and $p(F) = ${ftex(B_PF)}$.`,
        `$E \\cap F = \\{${BEF.join(', ')}\\}$, so $p(E \\cup F) = \\frac{${BE.length} + ${BF.length} - ${BEF.length}}{12} = ${ftex(B_UNION)}$, and $p(\\overline{F}) = 1 - ${ftex(B_PF)} = ${ftex(B_NOTF)}$.`,
        `$p(E \\mid F) = \\frac{|E \\cap F|}{|F|} = ${ftex(B_COND)}$.`,
        `$p(E \\cap F) = \\frac{${BEF.length}}{12} = ${ftex(fr(BEF.length, 12))}$ but $p(E)\\,p(F) = ${ftex(B_PE)} \\cdot ${ftex(B_PF)} = ${ftex(fmul(B_PE, B_PF))}$, so they are not independent. Equivalently, $p(E \\mid F) = ${ftex(B_COND)} \\ne ${ftex(B_PE)} = p(E)$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'independence',
      title: 'Independent events',
      scene(s) {
        const cells = bitGrid(s, true);
        const rect = fRect(s);
        const pt = tl(s, `p(T) = \\frac{${TWO.length}}{16} = ${tft(P_TWO)}`, 470, 110, { size: 32, color: C.blue });
        const ptf = tl(s, `p(T \\mid F) = \\frac{${TWO_F.length}}{${F_SET.length}} = ${tft(P_TWO_F)}`, 470, 190, { size: 32, color: C.blue });
        const prod = tl(s, 'p(T \\cap F) = p(T)\\,p(F)', 470, 290, { size: 32, color: C.green });
        const nums = tl(s, `${tft(P_TWO_AND_F)} = ${tft(P_TWO)} \\cdot ${tft(P_F)}`, 470, 365, { size: 32 });
        const ind = note(s, '$T$ and $F$ are **independent**.', 470, 440, { color: C.green, width: 440 });
        const card = s.defCard({
          y: 145,
          width: 860,
          body: '$E_1, \\dots, E_n$ are **mutually independent** when every subcollection multiplies: $p(E_{i_1} \\cap \\dots \\cap E_{i_k}) = p(E_{i_1}) \\cdots p(E_{i_k})$.',
          visible: false,
        });
        const rep = note(s, `$${REP_N}$ replicas, each up with probability $\\dfrac{${REP_UP[0]}}{${REP_UP[1]}}$, independently.`, 80, 285, { width: 800, color: C.ink });
        const all = tc(s, `p(\\text{all up}) = \\left(${tft(REP_UP)}\\right)^${REP_N} = ${tft(REP_ALL)}`, 480, 380, { size: 34 });
        const one = tc(s, `p(\\text{at least one up}) = 1 - \\left(${tft(fsub(ONE, REP_UP))}\\right)^${REP_N} = ${tft(REP_ONE)}`, 480, 500, { size: 34, color: C.green });
        return { cells, rect, pt, ptf, prod, nums, ind, card, rep, all, one };
      },
      steps: [
        {
          say: 'Now let $T${T} be exactly two ones: six strings, probability three eighths. Learn again that the first bit is one, and three of the eight remaining strings are in $T${T}: still three eighths.',
          do: async (s, o) => {
            await s.all(...paint(o.cells, TWO, C.blue));
            await o.pt.write();
            await s.all(show(o.rect), ...o.cells.filter((c) => !F_SET.includes(c.w)).map((c) => c.m.animate({ opacity: 0.25 })));
            await o.ptf.write();
          },
        },
        {
          say: 'Learning $F${F} did not change the chance of $T${T}, so the two events are independent. The usual test is the product rule: $p(T \\cap F) = p(T)\\,p(F)${p of T and F equals p of T times p of F}.',
          do: async (s, o) => {
            await o.prod.write();
            await o.nums.write();
            await show(o.ind);
          },
        },
        {
          say: 'For more than two events, mutual independence asks the product rule of every subcollection, not only of the pairs.',
          do: async (s, o) => {
            await s.all(...o.cells.map((c) => c.m.fadeOut()), o.rect.fadeOut(), o.pt.fadeOut(), o.ptf.fadeOut(), o.prod.fadeOut(), o.nums.fadeOut(), o.ind.fadeOut());
            await o.card.reveal();
          },
        },
        {
          say: 'Three replicas of a service fail independently, each up nine tenths of the time. All three are up with probability seven twenty-nine thousandths, and at least one is up with probability nine ninety-nine thousandths.',
          do: async (s, o) => {
            await show(o.rep);
            await o.all.write();
            await o.one.write();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'try-independent',
      kind: 'try',
      title: 'Disjoint or independent?',
      say: 'Your turn. Check the definition, not your intuition.',
      prompt: 'Draw a random 4-bit string. Let $E$ be "the string starts with $0$" and $F$ be "the string starts with $11$". Are $E$ and $F$ independent?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Yes: they cannot both happen, so they have nothing to do with each other.', why: 'Cannot both happen means mutually exclusive. That is a strong dependence: knowing $F$ happened tells you $E$ did not.' },
        { id: 'b', label: `No: $p(E \\cap F) = 0$, but $p(E)\\,p(F) = ${tft(TI_PROD)}$.`, why: `Right: $p(E) = ${tft(TI_PE)}$ and $p(F) = ${tft(TI_PF)}$, so the product is $${tft(TI_PROD)}$, not $0$. Disjoint events with positive probabilities are never independent.` },
        { id: 'c', label: 'Yes: they look at different bits.', why: 'Both look at the first bit. Events about separate bits of a uniform string are independent, but these overlap.' },
        { id: 'd', label: 'You cannot tell without running the experiment.', why: 'Independence is a fact about the distribution, and every probability here can be counted.' },
      ],
      hint: 'Compute $p(E \\cap F)$ and compare it with $p(E)\\,p(F)$.',
      solution: [
        `$E$ has $${TI_E.length}$ of the $16$ strings and $F$ has $${TI_F.length}$, so $p(E) = ${tft(TI_PE)}$ and $p(F) = ${tft(TI_PF)}$.`,
        `No string starts with both $0$ and $11$, so $p(E \\cap F) = 0 \\ne ${tft(TI_PROD)} = p(E)\\,p(F)$. They are not independent.`,
        'Mutually exclusive and independent are different ideas: if two events with positive probability exclude each other, learning one changes the other to probability $0$.',
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'bayes',
      title: 'Bayes’ theorem',
      scene(s) {
        const node = (tex, x, y, color = C.ink) => tc(s, tex, x, y, { size: 32, color });
        const root = node(String(BY_N), 80, 300);
        const spam = node(`${BY_SPAM} \\ \\text{spam}`, 250, 180, C.red);
        const ham = node(`${BY_HAM} \\ \\text{other}`, 250, 420, C.blue);
        const sw = node(`${BY_SPAM_W} \\ W`, 420, 110, C.orange);
        const sn = node(String(BY_SPAM - BY_SPAM_W), 420, 240, C.muted);
        const hw = node(`${BY_HAM_W} \\ W`, 420, 360, C.orange);
        const hn = node(String(BY_HAM - BY_HAM_W), 420, 480, C.muted);
        const ln = (x1, y1, x2, y2) => s.line(x1, y1, x2, y2, { color: C.muted, width: 3, visible: false });
        const lines1 = [ln(110, 285, 185, 195), ln(110, 315, 185, 405)];
        const lines2 = [ln(320, 165, 385, 120), ln(320, 195, 395, 230), ln(320, 405, 385, 370), ln(320, 435, 390, 470)];
        const givens = [
          tl(s, `p(S) = ${tft(BY_S)}`, 520, 80, { size: 32 }),
          tl(s, `p(W \\mid S) = ${tft(BY_WS)}`, 520, 155, { size: 32 }),
          tl(s, `p(W \\mid \\overline{S}) = ${tft(BY_WN)}`, 520, 230, { size: 32 }),
        ];
        const pw = tl(s, `p(W) = \\frac{${BY_SPAM_W} + ${BY_HAM_W}}{${BY_N}} = ${tft(BY_PW)}`, 520, 320, { size: 32, color: C.orange });
        const post = tl(s, `p(S \\mid W) = \\frac{${BY_SPAM_W}}{${BY_SPAM_W + BY_HAM_W}} = ${tft(BY_POST)}`, 520, 400, { size: 32, color: C.green });
        const warn = note(s, `Not $\\dfrac{${BY_WS[0]}}{${BY_WS[1]}}$: most mail is not spam.`, 520, 485, { width: 400 });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Bayes’ theorem',
          y: 220,
          width: 860,
          tex: 'p(F \\mid E) = \\frac{p(E \\mid F)\\,p(F)}{p(E \\mid F)\\,p(F) + p(E \\mid \\overline{F})\\,p(\\overline{F})}',
          size: 36,
          visible: false,
        });
        const plug = tc(
          s,
          `p(S \\mid W) = \\frac{${tft(BY_WS)} \\cdot ${tft(BY_S)}}{${tft(BY_WS)} \\cdot ${tft(BY_S)} + ${tft(BY_WN)} \\cdot ${tft(fsub(ONE, BY_S))}} = ${ftex(BY_POST)}`,
          480,
          450,
          { size: 34, color: C.green },
        );
        return { tree: [root, spam, ham, sw, sn, hw, hn], root, spam, ham, sw, sn, hw, hn, lines1, lines2, givens, pw, post, warn, card, plug };
      },
      steps: [
        {
          say: 'A spam filter knows that one email in five is spam. The word "free" appears in half of all spam, but in only one in twenty other emails. Given that an email contains "free", how likely is it to be spam?',
          do: (s, o) => s.stagger(o.givens.map((g) => () => g.write()), 300),
        },
        {
          say: 'Picture a hundred emails. Twenty are spam and eighty are not; ten of the spam contain the word, and four of the others do.',
          do: async (s, o) => {
            await show(o.root);
            await s.all(...o.lines1.map((l) => l.draw()), show(o.spam), show(o.ham));
            await s.all(...o.lines2.map((l) => l.draw()), show(o.sw), show(o.sn), show(o.hw), show(o.hn));
          },
        },
        {
          say: 'So fourteen emails contain "free", and ten of those are spam. The answer is ten fourteenths, five sevenths, not one half: most mail is not spam, so the four innocent ones matter.',
          do: async (s, o) => {
            await s.all(o.sw.indicate(), o.hw.indicate());
            await o.pw.write();
            await o.post.write();
            await show(o.warn);
          },
        },
        {
          say: 'Bayes’ theorem does that bookkeeping in one formula: it turns $p(E \\mid F)${p of E given F} into $p(F \\mid E)${p of F given E}, with the total probability of $E${E} in the denominator.',
          do: async (s, o) => {
            await s.all(...o.tree.map((m) => m.fadeOut()), ...o.lines1.map((l) => l.fadeOut()), ...o.lines2.map((l) => l.fadeOut()), ...o.givens.map((g) => g.fadeOut()), o.pw.fadeOut(), o.post.fadeOut(), o.warn.fadeOut());
            await o.card.reveal();
            await o.plug.write({ duration: 1400 });
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-bayes',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab paper. Find the total probability of an alarm first.',
      ...bayesItem(WO_FIXED),
      generate(rand) {
        return bayesItem({
          base: rand.pick([[1, 10], [1, 20], [1, 50], [1, 100]]),
          hit: rand.pick([[9, 10], [4, 5], [19, 20], [1, 1]]),
          fa: rand.pick([[1, 10], [1, 20], [1, 25], [1, 50]]),
        });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-prob',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the key distinctions into your own words.',
      prompt: 'Explain the difference between mutually exclusive events and independent events, with an example of each. Then explain why the spam filter’s answer was $\\frac{5}{7}$ and not $\\frac{1}{2}$.',
      points: [
        'Mutually exclusive means $E \\cap F = \\emptyset$: the events cannot happen together, and $p(E \\cup F) = p(E) + p(F)$.',
        'Independent means $p(E \\cap F) = p(E)\\,p(F)$, or equivalently that learning $F$ does not change $p(E)$, like separate bits of a random string.',
        'Disjoint events with positive probabilities are never independent: learning one makes the other impossible.',
        'Bayes’ theorem weighs $p(W \\mid S)$ by the base rate $p(S)$; most mail is not spam, so the rare false matches from the many other emails pull the answer away from $\\frac{1}{2}$.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• An event is a subset of the sample space; $p(E)$ adds up the probabilities of its outcomes.', 85),
          recapItem(s, '• Uniform distribution: $p(E) = |E| / |S|$, so probability becomes counting.', 185),
          recapItem(s, '• $p(E \\cup F) = p(E) + p(F) - p(E \\cap F)$, and $p(\\overline{E}) = 1 - p(E)$.', 285),
          recapItem(s, '• $p(E \\mid F) = p(E \\cap F) / p(F)$; independent means $p(E \\cap F) = p(E)\\,p(F)$; Bayes reverses a conditional.', 385),
          recapItem(s, 'Next: random variables, and the average value of a random outcome.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'An experiment has a sample space of outcomes, an event is a subset of it, and a distribution gives each outcome a probability.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'When every outcome is equally likely, probability is the size of the event over the size of the sample space.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For a union, subtract the overlap; for "at least one", use the complement.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Conditioning shrinks the sample space, independence means the condition changes nothing, and Bayes’ theorem turns one conditional around.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: random variables, and the expected value of a random quantity.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
