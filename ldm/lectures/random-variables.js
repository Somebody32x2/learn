/**
 * Lecture · Random variables and expectation (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   random-variable    a buggy sort shuffles records A, B, C: six outcomes, X(s) = records in their own slot;
 *                      a random variable is a function S → ℝ; its range {0, 1, 3} (2 is impossible)
 *   distribution       group the outcomes by value: the events X = r, the distribution 1/3, 1/2, 1/6, sums to 1
 *   expectation        E[X] as a weighted sum over outcomes or over the range: the shuffle gives 1;
 *                      a cache access costs 109/10 cycles on average, a value it never takes
 *   blanks-idle        2 requests to 3 servers, M = idle servers: range, distribution, E[M] = 4/3 (typed + chips)
 *   linearity          E[X + Y] = E[X] + E[Y], E[cX] = c E[X]; the one-line proof; latency = network + server
 *   indicators         the shuffle as a sum of indicators: E[X_A] = 1/3, E[X] = 1, and 1 for every n
 *   try-idle           the trap: 3 jobs on 3 machines, expected idle machines 8/9; linearity needs no independence
 *   bernoulli          success p, failure q = 1 − p, independent repeats; a flaky test: p(PPFP) = p³q = 8/81
 *   binomial           C(4,3) orders, p(X = 3) = 32/81; b(k; n, p) = C(n,k) pᵏ qⁿ⁻ᵏ; the full table for n = 4
 *   binomial-mean      X as a sum of n indicators: E[X] = np; 8/3 passes, checked against the table; failures at scale
 *   wo-binomial        a lossy sensor link: probability that exactly k of n readings arrive (generate)
 *   explain-rv         why a shuffle puts one record in place on average, what linearity needs, and E = np
 *   recap              the five ideas
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const must = (cond, msg) => {
  if (!cond) throw new Error(`random-variables: ${msg}`);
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
const ONE = [1, 1];
const ZERO = [0, 1];
const fstr = ([n, d]) => (d === 1 ? String(n) : `${n}/${d}`);
const ftex = ([n, d]) => (d === 1 ? String(n) : `\\frac{${n}}{${d}}`);
const tft = ([n, d]) => (d === 1 ? String(n) : `\\tfrac{${n}}{${d}}`);
const is = (f, str) => fstr(f) === str;
const fsum = (fs) => fs.reduce(fadd, ZERO);
const fpow = (f, n) => Array.from({ length: n }, () => f).reduce(fmul, ONE);
const binom = (n, k) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};
const perms = (xs) => (xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
/** Expectation of a distribution given as [[value, fraction], ...]. */
const expect = (dist) => fsum(dist.map(([r, p]) => fmul(fr(r), p)));
/** The distribution of f over equally likely outcomes, sorted by value. */
const distOf = (outs, f) => {
  const vals = [...new Set(outs.map(f))].sort((a, b) => a - b);
  return vals.map((r) => [r, fr(outs.filter((o) => f(o) === r).length, outs.length)]);
};

// the shuffle: records A, B, C belong in slots 1, 2, 3
const RECS = ['A', 'B', 'C'];
const ORDERS = perms(RECS).map((p) => p.join(''));
const inPlace = (w) => [...w].filter((c, i) => c === RECS[i]).length;
must(ORDERS.join(',') === 'ABC,ACB,BAC,BCA,CAB,CBA', 'six orders');
const SH_DIST = distOf(ORDERS, inPlace);
must(SH_DIST.map(([r]) => r).join(',') === '0,1,3', 'range {0, 1, 3}');
must(SH_DIST.map(([, p]) => fstr(p)).join(',') === '1/3,1/2,1/6', 'distribution 1/3, 1/2, 1/6');
must(is(fsum(SH_DIST.map(([, p]) => p)), '1'), 'distribution sums to 1');
const SH_E = expect(SH_DIST);
must(is(SH_E, '1'), 'E[X] = 1');
const GROUP_COL = { 0: C.orange, 1: C.blue, 3: C.green };
const GROUP_NAME = { 0: 'orange', 1: 'blue', 3: 'green' };
const SH_X0 = 250;
const SH_DX = 110;
const P_A = fr(ORDERS.filter((w) => w[0] === 'A').length, ORDERS.length);
must(is(P_A, '1/3') && is(fmul(fr(3), P_A), fstr(SH_E)), 'indicators give 1');
must([2, 3, 4, 5].every((n) => is(expect(distOf(perms(Array.from({ length: n }, (_, i) => i)).map((p) => p), (p) => p.filter((v, i) => v === i).length)), '1')), 'E = 1 for every n');

// the cache
const HIT = [9, 10];
const HIT_COST = 1;
const MISS_COST = 100;
const CACHE_E = expect([[HIT_COST, HIT], [MISS_COST, fsub(ONE, HIT)]]);
must(is(CACHE_E, '109/10'), 'cache cost 109/10');

// blanks-idle: 2 requests to 3 servers, M = number of idle servers
const SERVERS = [1, 2, 3];
const REQS = SERVERS.flatMap((a) => SERVERS.map((b) => [a, b]));
const idle = ([a, b]) => SERVERS.filter((v) => v !== a && v !== b).length;
const M_DIST = distOf(REQS, idle);
const M_P1 = M_DIST.find(([r]) => r === 1)[1];
const M_P2 = M_DIST.find(([r]) => r === 2)[1];
const M_E = expect(M_DIST);
must(M_DIST.length === 2 && is(M_P1, '2/3') && is(M_P2, '1/3') && is(M_E, '4/3'), 'idle servers');

// linearity: latency T = N + V
const LAT_N = [[10, [1, 2]], [30, [1, 2]]];
const LAT_V = [[5, [3, 4]], [45, [1, 4]]];
const E_N = expect(LAT_N);
const E_V = expect(LAT_V);
const E_T = fadd(E_N, E_V);
must(is(E_N, '20') && is(E_V, '15') && is(E_T, '35'), 'latency');
const BILL = 2;
const E_BILL = fmul(fr(BILL), E_T);
// the sum rule holds for every joint distribution: check one where N and V are dependent
const LAT_JOINT = [[10, 5, [1, 2]], [30, 5, [1, 4]], [30, 45, [1, 4]]];
must(is(expect(LAT_JOINT.map(([n, v, p]) => [n + v, p])), fstr(E_T)), 'linearity without independence');

// try-idle: 3 jobs to 3 machines, expected number of idle machines
const JOBS = SERVERS.flatMap((a) => SERVERS.flatMap((b) => SERVERS.map((c) => [a, b, c])));
const idle3 = (js) => SERVERS.filter((v) => !js.includes(v)).length;
const I_DIST = distOf(JOBS, idle3);
const I_E = expect(I_DIST);
const I_ONE = fpow([2, 3], 3);
must(is(I_E, '8/9') && is(I_ONE, '8/27') && is(fmul(fr(3), I_ONE), '8/9'), 'idle machines 8/9');
must(I_DIST.map(([r, p]) => `${r}:${fstr(p)}`).join(',') === '0:2/9,1:2/3,2:1/9', 'idle distribution');

// bernoulli: a flaky test, p = 2/3, 4 runs
const BP = [2, 3];
const BQ = fsub(ONE, BP);
const BN = 4;
const SEQ = 'PPFP';
const P_SEQ = [...SEQ].map((c) => (c === 'P' ? BP : BQ)).reduce(fmul, ONE);
must(is(P_SEQ, '8/81'), 'p(PPFP) = 8/81');
const bprob = (n, k, p) => fmul(fr(binom(n, k)), fmul(fpow(p, k), fpow(fsub(ONE, p), n - k)));
const B_TABLE = Array.from({ length: BN + 1 }, (_, k) => bprob(BN, k, BP));
must(B_TABLE.map(fstr).join(',') === '1/81,8/81,8/27,32/81,16/81', 'binomial table');
must(is(fsum(B_TABLE), '1'), 'binomial sums to 1');
const THREE_ORDERS = ['FPPP', 'PFPP', 'PPFP', 'PPPF'];
must(THREE_ORDERS.length === binom(BN, 3), 'C(4,3) orders');
const B_MEAN = fmul(fr(BN), BP);
must(is(B_MEAN, '8/3') && is(expect(B_TABLE.map((p, k) => [k, p])), '8/3'), 'mean 8/3');
const B81 = B_TABLE.map(([n, d]) => (n * 81) / d);
must(B81.join(',') === '1,8,24,32,16', 'table over 81');
const SCALE_N = 10000;
const SCALE_P = [1, 500];
must(is(fmul(fr(SCALE_N), SCALE_P), '20'), '20 failures');

// wo-binomial
const pw = (f, e) => (e === 1 ? tft(f) : `\\left(${tft(f)}\\right)^{${e}}`);
function binomItem({ n, p, k }) {
  const q = fsub(ONE, p);
  const each = fmul(fpow(p, k), fpow(q, n - k));
  const val = bprob(n, k, p);
  return {
    prompt:
      `A sensor sends $${n}$ readings over a lossy radio link. Each reading arrives with probability $${ftex(p)}$, independently of the others.\n\n` +
      `What is the probability that exactly $${k}$ of the $${n}$ readings arrive? Give an exact fraction.`,
    answer: { type: 'number', value: fstr(val) },
    hints: [
      `Each reading is a Bernoulli trial: success (it arrives) with $p = ${tft(p)}$, failure with $q = ${tft(q)}$.`,
      `Choose which $${k}$ readings arrive, $\\binom{${n}}{${k}}$ ways, then multiply by $p^{${k}} q^{${n - k}}$ for each such pattern.`,
    ],
    solution: [
      `There are $\\binom{${n}}{${k}} = ${binom(n, k)}$ ways to pick which $${k}$ readings arrive.`,
      `Each such pattern has probability $${pw(p, k)} \\cdot ${pw(q, n - k)} = ${tft(each)}$, by independence.`,
      `So $b(${k}; ${n}, ${tft(p)}) = ${binom(n, k)} \\cdot ${tft(each)} = ${ftex(val)}$.`,
      `For comparison, the expected number of readings that arrive is $np = ${tft(fmul(fr(n), p))}$.`,
    ],
  };
}
const WO_FIXED = { n: 5, p: [3, 4], k: 4 };
must(binomItem(WO_FIXED).answer.value === '405/1024', 'workout fixed answer');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** The six orders and their X values: [{ w, x, out, val }]. */
const shuffleGrid = (s, yOut, yVal, visible = false) =>
  ORDERS.map((w, k) => {
    const x = SH_X0 + SH_DX * k;
    return {
      w,
      x: inPlace(w),
      out: s.tex(`\\mathtt{${w}}`, { x, y: yOut, size: 34, visible }),
      val: s.tex(String(inPlace(w)), { x, y: yVal, size: 34, visible }),
    };
  });

// ---------------------------------------------------------------- lecture

export default {
  id: 'random-variables',
  title: 'Random variables and expectation',
  goals: [
    'Find the value and the range of a random variable, and its probability distribution',
    'Compute an expected value from the definition, and interpret it as an average',
    'Use linearity of expectation, with indicator variables, to avoid listing outcomes',
    'Work with Bernoulli trials: the binomial distribution $b(k; n, p)$ and the mean $np$',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'random-variable',
      title: 'A number for every outcome',
      scene(s) {
        const intro = s.text('A bug shuffles records A, B, C into slots 1, 2, 3.', { x: 480, y: 70, size: 32, visible: false });
        const sL = tc(s, 's', 110, 160);
        const xL = tc(s, 'X(s)', 110, 230, { color: C.blue });
        const grid = shuffleGrid(s, 160, 230);
        const card = s.defCard({
          y: 360,
          width: 860,
          title: false,
          body: 'A **random variable** $X$ is a function from the sample space $S$ to the real numbers. Its **range** $X(S)$ is the set of values it takes.',
          visible: false,
        });
        const rng = tc(s, 'X(S) = \\{0, 1, 3\\} \\qquad 2 \\notin X(S)', 480, 505, { size: 36, color: C.green });
        return { intro, sL, xL, grid, card, rng };
      },
      steps: [
        {
          say: 'This supplementary lecture goes beyond the 2400 schedule. A buggy sort shuffles three records $\\mathtt{A}${A}, $\\mathtt{B}${B} and $\\mathtt{C}${C} into slots one to three, every order equally likely, so there are six outcomes.',
          do: async (s, o) => {
            await show(o.intro);
            await show(o.sL);
            await s.stagger(o.grid.map((g) => () => show(g.out)), 80);
          },
        },
        {
          say: 'For each outcome, count the records that landed in their own slot. The sorted order scores three, and the two rotations score zero.',
          do: async (s, o) => {
            await show(o.xL);
            await s.stagger(o.grid.map((g) => () => show(g.val)), 80);
            await s.all(o.grid[0].val.indicate(), o.grid[3].val.indicate(), o.grid[4].val.indicate());
          },
        },
        {
          say: 'A rule that attaches a number to every outcome is a random variable. It is really a function; only its input is random.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Its range is the set of values it actually takes: zero, one and three. Two is impossible, because once two records are in place, so is the third.',
          do: (s, o) => o.rng.write(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'distribution',
      title: 'The distribution of a random variable',
      scene(s) {
        const sL = tc(s, 's', 110, 90, { visible: true });
        const xL = tc(s, 'X(s)', 110, 155, { color: C.blue, visible: true });
        const grid = shuffleGrid(s, 90, 155, true);
        const card = s.defCard({
          y: 280,
          width: 860,
          title: false,
          body: '$X = r$ is the event $\\{s \\in S : X(s) = r\\}$. The **distribution** of $X$ lists $p(X = r)$ for every $r$ in the range.',
          visible: false,
        });
        const cols = SH_DIST.map(([r]) => `\\col{${GROUP_NAME[r]}}{${r}}`).join(' & ');
        const probs = SH_DIST.map(([, p]) => tft(p)).join(' & ');
        const table = tc(s, `\\begin{array}{c|ccc} r & ${cols} \\\\ \\hline p(X = r) & ${probs} \\end{array}`, 300, 455, { size: 36 });
        const sum = tc(s, `${SH_DIST.map(([, p]) => tft(p)).join(' + ')} = 1`, 720, 455, { size: 36, color: C.green });
        return { sL, xL, grid, card, table, sum };
      },
      steps: [
        {
          say: 'Group the six orders by the value of $X${X}. It is zero for two orders, one for three orders, and three for just one.',
          do: (s, o) => s.all(...o.grid.flatMap((g) => [g.out.recolor(GROUP_COL[g.x]), g.val.recolor(GROUP_COL[g.x])])),
        },
        {
          say: 'Each group is an event, written $X = r${X equals r}, so it has a probability. The list of those probabilities is the distribution of $X${X}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'With six equally likely orders, the probabilities are one third, one half and one sixth.',
          do: (s, o) => o.table.write({ duration: 1400 }),
        },
        {
          say: 'Every outcome falls in exactly one group, so the probabilities add up to one.',
          do: (s, o) => o.sum.write(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'expectation',
      title: 'Expected value',
      scene(s) {
        const card = s.defCard({
          y: 110,
          width: 860,
          title: false,
          body: 'The **expected value** of $X$ is $E[X] = \\sum_{s \\in S} X(s)\\,p(s) = \\sum_{r \\in X(S)} r \\cdot p(X = r)$.',
          visible: false,
        });
        const sh = tc(s, `E[X] = ${SH_DIST.map(([r, p]) => `${r} \\cdot ${tft(p)}`).join(' + ')} = ${tft(SH_E)}`, 480, 245, { size: 36 });
        const shN = tc(s, '\\text{on average, one record lands in place}', 480, 305, { size: 30, color: C.muted });
        const cache = note(s, `A cache hit (${HIT[0]} times in ${HIT[1]}) costs $${HIT_COST}$ cycle; a miss costs $${MISS_COST}$.`, 60, 390, { width: 840, color: C.ink });
        const ce = tc(s, `E[C] = ${HIT_COST} \\cdot ${tft(HIT)} + ${MISS_COST} \\cdot ${tft(fsub(ONE, HIT))} = ${tft(CACHE_E)}`, 480, 460, { size: 36, color: C.blue });
        const warn = tc(s, '10.9 \\text{ cycles: a value } C \\text{ never takes}', 480, 530, { size: 30, color: C.red });
        return { card, sh, shN, cache, ce, warn };
      },
      steps: [
        {
          say: 'The expected value weights each value of $X${X} by its probability and adds. Sum over the outcomes, or group equal values and sum over the range; the answer is the same.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'For the shuffle: zero times a third, plus one times a half, plus three times a sixth, which is exactly one. On average, one record ends up in place.',
          do: async (s, o) => {
            await o.sh.write({ duration: 1400 });
            await show(o.shN);
          },
        },
        {
          say: 'A memory access hits the cache nine times in ten and costs one cycle, or misses and costs a hundred. The expected cost is one hundred nine tenths of a cycle.',
          do: async (s, o) => {
            await show(o.cache);
            await o.ce.write({ duration: 1400 });
          },
        },
        {
          say: 'That is ten point nine cycles, which no single access ever takes. An expected value is a long-run average, not the most likely outcome.',
          do: (s, o) => o.warn.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-idle',
      kind: 'blanks',
      title: 'Idle servers',
      say: 'Your turn. List the nine outcomes first, then group them by the value of the random variable.',
      prompt: 'A load test sends $2$ requests, and each one goes to one of $3$ servers uniformly at random, independently. Let $M$ be the number of servers that receive no request. Type exact fractions.',
      lines: [
        ['M(S) = ', { id: 'range', chips: ['\\{0, 1, 2\\}', '\\{1, 2\\}', '\\{0, 1, 2, 3\\}'], answer: '\\{1, 2\\}' }],
        ['p(M = 1) = ', { id: 'p1', answer: { type: 'number', value: fstr(M_P1) } }, '\\qquad p(M = 2) = ', { id: 'p2', answer: { type: 'number', value: fstr(M_P2) } }],
        ['E[M] = ', { id: 'em', answer: { type: 'number', value: fstr(M_E) } }],
        ['E[M] \\text{ is }', { id: 'val', chips: ['\\text{a value } M \\text{ can take}', '\\text{not a value } M \\text{ can take}'], answer: '\\text{not a value } M \\text{ can take}' }],
      ],
      solution: [
        'An outcome is a pair (server of request 1, server of request 2), so there are $9$ equally likely outcomes. Two requests can never leave all $3$ servers idle or keep all of them busy, so $M(S) = \\{1, 2\\}$.',
        `Both requests hit the same server in $3$ outcomes, leaving $2$ idle: $p(M = 2) = \\frac{3}{9} = ${ftex(M_P2)}$. The other $6$ outcomes use two servers: $p(M = 1) = ${ftex(M_P1)}$.`,
        `$E[M] = 1 \\cdot ${tft(M_P1)} + 2 \\cdot ${tft(M_P2)} = ${ftex(M_E)}$, which lies between the two possible values and is neither of them.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'linearity',
      title: 'Linearity of expectation',
      scene(s) {
        const card = s.defCard({
          y: 125,
          width: 860,
          kind: 'theorem',
          title: 'Linearity of expectation',
          body: 'For $X$ and $Y$ on the same sample space and a real number $c$: $E[X + Y] = E[X] + E[Y]$ and $E[cX] = c\\,E[X]$.',
          visible: false,
        });
        const d1 = tc(s, 'E[X + Y] = \\sum_{s} \\big(X(s) + Y(s)\\big)\\,p(s)', 480, 285, { size: 34 });
        const d2 = tc(s, '= \\sum_{s} X(s)\\,p(s) + \\sum_{s} Y(s)\\,p(s) = E[X] + E[Y]', 480, 390, { size: 34 });
        const lat = note(s, 'A request’s latency is $T = N + V$: network time $N$ plus server time $V$, in ms.', 60, 265, { width: 840, color: C.ink });
        const en = tc(s, `E[N] = ${LAT_N.map(([v, p]) => `${v} \\cdot ${tft(p)}`).join(' + ')} = ${tft(E_N)}`, 480, 335, { size: 36 });
        const ev = tc(s, `E[V] = ${LAT_V.map(([v, p]) => `${v} \\cdot ${tft(p)}`).join(' + ')} = ${tft(E_V)}`, 480, 400, { size: 36 });
        const et = tc(s, `E[T] = E[N] + E[V] = ${tft(E_N)} + ${tft(E_V)} = ${tft(E_T)}`, 480, 468, { size: 36, color: C.green });
        const eb = tc(s, `E[${BILL}T] = ${BILL}\\,E[T] = ${tft(E_BILL)} \\text{ cents}`, 480, 535, { size: 36, color: C.blue });
        return { card, d1, d2, lat, en, ev, et, eb };
      },
      steps: [
        {
          say: 'Expectation has one property that makes it easy to work with: the expectation of a sum is the sum of the expectations, and constant factors come out.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'The proof is one line: expand the definition and split the sum in two. Notice that nothing about how $X${X} and $Y${Y} depend on each other is used.',
          do: async (s, o) => {
            await o.d1.write();
            await o.d2.write();
          },
        },
        {
          say: 'A request’s latency is network time plus server time. Network time averages twenty milliseconds and server time fifteen, so latency averages thirty-five, without ever looking at how the two interact.',
          do: async (s, o) => {
            await s.all(o.d1.fadeOut(), o.d2.fadeOut());
            await show(o.lat);
            await s.all(o.en.write(), o.ev.write());
            await o.et.write();
          },
        },
        {
          say: 'Billed at two cents per millisecond, the charge is $2T${two T}, and its expected value is two times thirty-five, seventy cents.',
          do: (s, o) => o.eb.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'indicators',
      title: 'Indicator variables',
      scene(s) {
        const sum = tc(s, 'X = X_{\\mathtt{A}} + X_{\\mathtt{B}} + X_{\\mathtt{C}}', 480, 80, { size: 40 });
        const def = note(s, '$X_{\\mathtt{A}}$ is $1$ when $\\mathtt{A}$ lands in slot 1, and $0$ otherwise: an **indicator**.', 60, 160, { width: 840, color: C.ink });
        const ea = tc(s, `E[X_{\\mathtt{A}}] = 1 \\cdot p(X_{\\mathtt{A}} = 1) = \\tfrac{2}{6} = ${tft(P_A)}`, 480, 245, { size: 36, color: C.blue });
        const ex = tc(s, `E[X] = ${tft(P_A)} + ${tft(P_A)} + ${tft(P_A)} = ${tft(SH_E)}`, 480, 325, { size: 36, color: C.green });
        const same = tc(s, '\\text{the same answer, without the distribution}', 480, 390, { size: 30, color: C.muted });
        const gen = tc(s, 'n \\text{ records: } \\ E[X] = n \\cdot \\tfrac{1}{n} = 1', 480, 490, { size: 40, color: C.purple });
        return { sum, def, ea, ex, same, gen };
      },
      steps: [
        {
          say: 'Back to the shuffle. Let $X_{\\mathtt{A}}${X sub A} be one if record $\\mathtt{A}${A} lands in slot one, and zero otherwise. A zero-one variable like that is an indicator, and $X${X} is the sum of three of them.',
          do: async (s, o) => {
            await o.sum.write();
            await show(o.def);
          },
        },
        {
          say: 'The expectation of an indicator is just a probability. Record $\\mathtt{A}${A} is in slot one in two of the six orders, so $E[X_{\\mathtt{A}}] = \\frac{1}{3}${E of X sub A is one third}.',
          do: (s, o) => o.ea.write(),
        },
        {
          say: 'By linearity, $E[X]${E of X} is three thirds, which is one: the same answer as before, without building the distribution.',
          do: async (s, o) => {
            await o.ex.write();
            await show(o.same);
          },
        },
        {
          say: 'With $n${n} records, each one lands in place with probability one over $n${n}, so the expected count is still one, whether there are ten records or a million.',
          do: (s, o) => o.gen.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'try-idle',
      kind: 'try',
      title: 'Idle machines',
      say: 'Pause and try this. Write the count as a sum of indicators.',
      prompt: 'A scheduler sends $3$ jobs to $3$ machines; each job picks a machine uniformly at random, independently of the others. What is the expected number of machines left idle?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: `$${ftex(I_E)}$`, why: `Right: each machine is idle with probability $\\left(\\tfrac{2}{3}\\right)^3 = ${tft(I_ONE)}$, and linearity adds three of those: $${ftex(I_E)}$.` },
        { id: 'b', label: `$${ftex(I_ONE)}$`, why: 'That is the expectation of one machine’s indicator. The count of idle machines is the sum of three indicators, one per machine.' },
        { id: 'c', label: 'Linearity does not apply: the idle machines are dependent', why: 'Linearity needs no independence. These indicators are dependent (all three machines can never be idle at once), and the sum rule still holds.' },
        { id: 'd', label: '$1$', why: `Idle machines are not guaranteed: all three are busy with probability $${tft(I_DIST[0][1])}$. The average is $${tft(I_E)}$, a little below one.` },
      ],
      hint: 'Let $I_j$ be $1$ when machine $j$ gets no job. What is $p(I_j = 1)$?',
      solution: [
        'Let $I_j = 1$ when machine $j$ gets no job, so the number of idle machines is $I_1 + I_2 + I_3$.',
        `Machine $j$ is idle when all three jobs pick one of the other two machines: $p(I_j = 1) = \\left(\\tfrac{2}{3}\\right)^3 = ${tft(I_ONE)}$.`,
        `By linearity, the expected number of idle machines is $3 \\cdot ${tft(I_ONE)} = ${ftex(I_E)}$, even though the indicators are dependent.`,
        `Check against the distribution: $0$ idle with probability $${tft(I_DIST[0][1])}$, $1$ with $${tft(I_DIST[1][1])}$, $2$ with $${tft(I_DIST[2][1])}$, giving $${tft(I_DIST[1][1])} + 2 \\cdot ${tft(I_DIST[2][1])} = ${tft(I_E)}$.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'bernoulli',
      title: 'Bernoulli trials',
      scene(s) {
        const card = s.defCard({
          y: 110,
          width: 860,
          title: false,
          body: 'A **Bernoulli trial** has two outcomes: **success** with probability $p$ and **failure** with probability $q = 1 - p$. Repeated trials are independent, with the same $p$.',
          visible: false,
        });
        const flaky = note(s, `A flaky test passes each run with probability $p = ${BP[0]}/${BP[1]}$, independently. Run it $${BN}$ times.`, 60, 255, { width: 840, color: C.ink });
        const boxes = [...SEQ].map((c, k) => {
          const x = 330 + 100 * k;
          const col = c === 'P' ? C.green : C.red;
          return {
            box: s.rect(x - 35, 345 - 35, 70, 70, { color: col, radius: 10, visible: false }),
            tex: s.tex(`\\mathtt{${c}}`, { x, y: 345, size: 36, color: col, visible: false }),
          };
        });
        const prod = tc(s, `p(\\mathtt{${SEQ}}) = ${[...SEQ].map((c) => tft(c === 'P' ? BP : BQ)).join(' \\cdot ')} = p^3 q = ${tft(P_SEQ)}`, 480, 445, { size: 34 });
        const any = tc(s, '\\text{every order with 3 passes: } p^3 q', 480, 525, { size: 32, color: C.blue });
        return { card, flaky, boxes, prod, any };
      },
      steps: [
        {
          say: 'A Bernoulli trial is an experiment with two outcomes, success and failure. Success has probability $p${p}, failure has probability $q${q}, which is one minus $p${p}, and repeated trials are independent.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'A flaky test passes each run with probability two thirds, independently of earlier runs. Run it four times and record the sequence, say pass, pass, fail, pass.',
          do: async (s, o) => {
            await show(o.flaky);
            await s.stagger(o.boxes.map((b) => () => s.all(show(b.box), show(b.tex))), 150);
          },
        },
        {
          say: 'Independence means you multiply: two thirds three times and one third once, eight eighty-firsts.',
          do: (s, o) => o.prod.write({ duration: 1400 }),
        },
        {
          say: 'Any other sequence with three passes and one fail has the same probability, $p^3 q${p cubed q}. The probability depends on how many successes there are, not on their order.',
          do: (s, o) => o.any.write(),
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'binomial',
      title: 'The binomial distribution',
      scene(s) {
        const orders = tc(s, `${THREE_ORDERS.map((w) => `\\mathtt{${w}}`).join(',\\ ')} \\qquad ${THREE_ORDERS.length} \\text{ orders}`, 480, 62, { size: 34 });
        const p3 = tc(s, `p(X = 3) = \\binom{${BN}}{3} p^3 q = ${binom(BN, 3)} \\cdot ${tft(P_SEQ)} = ${tft(B_TABLE[3])}`, 480, 150, { size: 36, color: C.blue });
        const card = s.defCard({
          y: 305,
          size: 34,
          width: 860,
          kind: 'theorem',
          title: 'Binomial distribution',
          body: 'For the number $X$ of successes in $n$ independent trials, $b(k; n, p) = p(X = k) = \\binom{n}{k} p^k q^{n-k}$.',
          visible: false,
        });
        const table = tc(
          s,
          `\\begin{array}{c|ccccc} k & ${B_TABLE.map((_, k) => k).join(' & ')} \\\\ \\hline p(X = k) & ${B81.map((n) => `\\tfrac{${n}}{81}`).join(' & ')} \\end{array}`,
          480,
          492,
          { size: 36 },
        );
        return { orders, p3, card, table };
      },
      steps: [
        {
          say: 'Now count passes instead of recording sequences. Let $X${X} be the number of passes. Exactly three passes can happen in four orders, one for each run that could be the fail.',
          do: (s, o) => o.orders.write({ duration: 1400 }),
        },
        {
          say: 'Each of those orders has probability $p^3 q${p cubed q}, so exactly three passes has probability four times eight eighty-firsts, thirty-two eighty-firsts.',
          do: (s, o) => o.p3.write({ duration: 1400 }),
        },
        {
          say: 'In general, for $k${k} successes in $n${n} trials, choose which $k${k} trials succeed, then multiply. This is the binomial distribution, written $b(k; n, p)${b of k, n, p}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'For the flaky test, the five probabilities are one, eight, twenty-four, thirty-two and sixteen eighty-firsts. They add up to one, as a distribution must.',
          do: (s, o) => o.table.write({ duration: 1600 }),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'binomial-mean',
      title: 'Expected number of successes',
      scene(s) {
        const sum = tc(s, 'X = I_1 + I_2 + \\dots + I_n', 480, 75, { size: 38 });
        const ind = note(s, '$I_j = 1$ when trial $j$ succeeds, so $E[I_j] = p$.', 60, 150, { width: 840, color: C.ink });
        const np = tc(s, 'E[X] = np', 480, 240, { size: 48, color: C.green });
        const flaky = tc(s, `E[X] = ${BN} \\cdot ${tft(BP)} = ${tft(B_MEAN)}`, 480, 335, { size: 36, color: C.blue });
        const check = tc(
          s,
          `\\frac{${B81.map((n, k) => `${k} \\cdot ${n}`).join(' + ')}}{81} = ${ftex(B_MEAN)}`,
          480,
          420,
          { size: 32, color: C.muted },
        );
        const scale = note(s, `$${SCALE_N.toLocaleString('en-US').replace(',', '{,}')}$ requests, each failing with probability $${SCALE_P[0]}$ in $${SCALE_P[1]}$: expect $${tft(fmul(fr(SCALE_N), SCALE_P))}$ failures.`, 60, 520, { width: 840, color: C.ink });
        return { sum, ind, np, flaky, check, scale };
      },
      steps: [
        {
          say: 'How many successes should you expect? Write $X${X} as a sum of indicators, one per trial. Each indicator is one with probability $p${p}, so its expectation is $p${p}.',
          do: async (s, o) => {
            await o.sum.write();
            await show(o.ind);
          },
        },
        {
          say: 'By linearity, the expected number of successes in $n${n} trials is $np${n times p}.',
          do: (s, o) => o.np.write(),
        },
        {
          say: 'Four runs at two thirds give eight thirds expected passes. Weighting the whole table by its probabilities gives the same answer, the long way.',
          do: async (s, o) => {
            await o.flaky.write();
            await o.check.write({ duration: 1400 });
          },
        },
        {
          say: 'At scale this is how you size things: ten thousand requests that each fail with probability one in five hundred mean twenty failures to expect.',
          do: (s, o) => show(o.scale),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-binomial',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab paper. Count the patterns first, then the probability of one pattern.',
      ...binomItem(WO_FIXED),
      generate(rand) {
        const n = rand.int(4, 6);
        return binomItem({ n, k: rand.int(1, n - 1), p: rand.pick([[1, 2], [2, 3], [3, 4], [1, 3], [4, 5]]) });
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-rv',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain why a random shuffle of $n$ records leaves, on average, exactly one record in its own slot, whatever $n$ is. Say what linearity of expectation needs and what it does not need. Then explain why $n$ Bernoulli trials have $np$ expected successes.',
      points: [
        'The number of records in place is a sum of $n$ indicators, one per record.',
        'Each record lands in its own slot with probability $\\frac{1}{n}$, so each indicator has expectation $\\frac{1}{n}$, and linearity gives $n \\cdot \\frac{1}{n} = 1$.',
        'Linearity only needs the variables to live on the same sample space; they do not have to be independent, and these indicators are not.',
        'The number of successes in $n$ trials is a sum of $n$ indicators, each with expectation $p$, so its expectation is $np$.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A random variable is a function from outcomes to numbers; its distribution lists $p(X = r)$ over its range.', 85),
          recapItem(s, '• $E[X] = \\sum_{r} r \\cdot p(X = r)$: a weighted average, not always a possible value.', 185),
          recapItem(s, '• $E[X + Y] = E[X] + E[Y]$ and $E[cX] = c\\,E[X]$, with or without independence.', 285),
          recapItem(s, '• Indicators turn counting questions into sums of probabilities.', 385),
          recapItem(s, '• $n$ Bernoulli trials: the count $X$ of successes is binomial, $b(k; n, p)$, and $E[X] = np$.', 485, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A random variable attaches a number to every outcome, and its distribution gives the probability of each value in its range.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The expected value weights each value by its probability. It is an average and need not be a value the variable can take.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Expectation is linear, whether or not the variables are independent.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'So to find an expected count, split it into indicators and add their probabilities.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For independent trials, $k${k} successes out of $n${n} follow the binomial distribution, and the expected number of successes is $np${n times p}.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
