/**
 * Lecture 32 · Binomial coefficients and identities (ldm/PLAN.md). CSE 2400 schedule: Nov 5.
 *
 * Beat design:
 *   symmetry            choosing 2 of 6 servers to take offline = choosing the 4 that stay online: C(n, k) = C(n, n − k)
 *   comb-proof          what a combinatorial proof is; subsets of {a, b, c, d} counted by size and by in/out: Σ C(n, k) = 2ⁿ
 *   expand              (x + y)³ multiplied out as 8 words, one letter per factor; grouping by the number of y's gives 1 3 3 1
 *   try-coefficient     the coefficient of x²y⁵ in (x + y)⁷
 *   theorem             the binomial theorem; (x + y)⁴; the coefficient of a²b³ in (2a − b)⁵, signs and powers included
 *   theorem-identities  x = y = 1 gives 2ⁿ; x = 1, y = −1 gives an alternating sum 0: as many even as odd subsets
 *   wo-coefficient      the coefficient of x^{n−k} y^k in (px + qy)ⁿ (generate)
 *   pascal-triangle     rows 0–6 built from the ones on the edges and sums of two neighbours; entries are C(n, k)
 *   pascal-identity     a two-column combinatorial proof: teams with or without one particular person
 *   try-pascal          C(10, 4) from C(9, 3) and C(9, 4)
 *   lead-identity       k·C(n, k) = n·C(n − 1, k − 1): pick the team, then its lead, or the lead first
 *   blanks-binomial     symmetry, coefficients, row sums and Pascal's identity (typed)
 *   explain-proof       a combinatorial proof of Pascal's identity in your own words
 *   recap               the identities and the two ways to prove them, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`binomial-identities data check failed: ${msg}`);
}
const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
const combos = (xs, r) => (r === 0 ? [[]] : xs.length < r ? [] : [...combos(xs.slice(1), r - 1).map((t) => [xs[0], ...t]), ...combos(xs.slice(1), r)]);
const subsets = (xs) => range(0, xs.length).flatMap((r) => combos(xs, r));
const product = (...lists) => lists.reduce((acc, L) => acc.flatMap((t) => L.map((x) => [...t, x])), [[]]);
const strings = (alpha, n) => product(...Array.from({ length: n }, () => alpha)).map((t) => t.join(''));
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const choose = (n, k) => (k < 0 || k > n ? 0 : fact(n) / (fact(k) * fact(n - k)));
const count = (xs, ch) => [...xs].filter((c) => c === ch).length;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
/** Coefficients of (p·X + q·Y)ⁿ by repeated multiplication: c[k] multiplies X^{n−k} Y^k. */
function polyPow(p, q, n) {
  let c = [1];
  for (let i = 0; i < n; i++) c = range(0, c.length).map((k) => (c[k] ?? 0) * p + (c[k - 1] ?? 0) * q);
  return c;
}
/** Pascal's triangle rows 0..N built only by the additive rule. */
function pascalRows(N) {
  const rows = [[1]];
  for (let n = 1; n <= N; n++) rows.push(range(0, n).map((k) => (rows[n - 1][k - 1] ?? 0) + (rows[n - 1][k] ?? 0)));
  return rows;
}

// symmetry: 2 offline among 6 servers
const SERV = range(1, 6);
const OFF = [2, 5];
const ON = SERV.filter((v) => !OFF.includes(v));
const SUB2 = combos(SERV, 2);
const SUB4 = combos(SERV, 4);
const complement = (t) => SERV.filter((v) => !t.includes(v));
expect(SUB2.length === 15 && SUB4.length === 15 && new Set(SUB2.map((t) => complement(t).join())).size === 15, 'C(6,2) = C(6,4) = 15 by complement');

// comb-proof: subsets of {a, b, c, d} by size
const ABCD = ['a', 'b', 'c', 'd'];
const BY_SIZE = range(0, 4).map((r) => combos(ABCD, r));
expect(BY_SIZE.map((g) => g.length).join() === '1,4,6,4,1' && sum(BY_SIZE.map((g) => g.length)) === 16 && subsets(ABCD).length === 2 ** 4, 'row 4 sums to 16');

// expand: (x + y)³ as words
const WORDS = strings(['x', 'y'], 3);
const WORD_GROUPS = range(0, 3).map((k) => WORDS.filter((w) => count(w, 'y') === k));
expect(WORD_GROUPS.map((g) => g.length).join() === polyPow(1, 1, 3).join() && polyPow(1, 1, 3).join() === '1,3,3,1', 'coefficients 1 3 3 1');
const FACTOR_COLORS = ['blue', 'red', 'teal'];
const colorWord = (w) => [...w].map((ch, i) => `\\col{${FACTOR_COLORS[i]}}{${ch}}`).join('');
const mono = (n, k, c = choose(n, k)) => {
  const xp = n - k === 0 ? '' : n - k === 1 ? 'x' : `x^{${n - k}}`;
  const yp = k === 0 ? '' : k === 1 ? 'y' : `y^{${k}}`;
  return `${c === 1 ? '' : c}${xp}${yp}`;
};
const expansion = (n) => range(0, n).map((k) => mono(n, k)).join(' + ');

// try-coefficient: x²y⁵ in (x + y)⁷
const TC_N = 7;
const TC_K = 5;
const TC_V = polyPow(1, 1, TC_N)[TC_K];
const TC_CHOICES = [
  { id: 'a', label: `$${TC_V}$`, v: TC_V },
  { id: 'b', label: `$${TC_N}$`, v: TC_N },
  { id: 'c', label: `$${2 * TC_K}$`, v: 2 * TC_K },
  { id: 'd', label: `$${2 ** TC_N}$`, v: 2 ** TC_N },
];
const TC_ANSWER = TC_CHOICES.find((c) => c.v === choose(TC_N, TC_K)).id;
expect(TC_V === 21, 'C(7,5) = 21');

// theorem: (x + y)⁴ and (2a − b)⁵
const T4 = polyPow(1, 1, 4);
const T_P = 2;
const T_Q = -1;
const T_N = 5;
const T_K = 3;
const T_COEF = polyPow(T_P, T_Q, T_N)[T_K];
expect(T4.join() === '1,4,6,4,1' && T_COEF === choose(T_N, T_K) * T_P ** (T_N - T_K) * T_Q ** T_K && T_COEF === -40, '(2a − b)^5: −40');

// theorem-identities: n = 5
const ID_N = 5;
const ROW5 = polyPow(1, 1, ID_N);
const ALT5 = polyPow(1, -1, ID_N);
const SUBS5 = subsets(range(1, ID_N));
const EVEN5 = SUBS5.filter((t) => t.length % 2 === 0).length;
const ODD5 = SUBS5.length - EVEN5;
expect(sum(ROW5) === 32 && sum(ALT5) === 0 && EVEN5 === 16 && ODD5 === 16, 'n = 5 identities');
const altTex = ROW5.map((v, k) => `${k === 0 ? '' : k % 2 ? ' - ' : ' + '}${v}`).join('');

// wo-coefficient
const linTex = (p, v) => (p === 1 ? v : p === -1 ? `-${v}` : `${p}${v}`);
const termTex = (p, q) => `${linTex(p, 'x')} ${q < 0 ? '-' : '+'} ${linTex(Math.abs(q), 'y')}`;
const par = (v) => (v < 0 ? `(${v})` : String(v));
function coefItem({ p, q, n, k }) {
  const v = choose(n, k) * p ** (n - k) * q ** k;
  expect(polyPow(p, q, n)[k] === v, `coefficient p=${p} q=${q} n=${n} k=${k}`);
  const target = mono(n, k, 1);
  return {
    prompt: `Find the coefficient of $${target}$ in $(${termTex(p, q)})^{${n}}$.`,
    answer: { type: 'number', value: String(v) },
    hints: [
      `Write the binomial as $(X + Y)^{${n}}$ with $X = ${linTex(p, 'x')}$ and $Y = ${q < 0 ? `-${linTex(-q, 'y')}` : linTex(q, 'y')}$. The term you need has $Y$ to the power $${k}$.`,
      `That term is $\\binom{${n}}{${k}} X^{${n - k}} Y^{${k}}$. Raise the constants too, sign included.`,
    ],
    solution: [
      `By the binomial theorem the term with $y^{${k}}$ is $\\binom{${n}}{${k}} (${linTex(p, 'x')})^{${n - k}} (${q < 0 ? `-${linTex(-q, 'y')}` : linTex(q, 'y')})^{${k}}$.`,
      `Its coefficient is $\\binom{${n}}{${k}} \\cdot ${par(p)}^{${n - k}} \\cdot ${par(q)}^{${k}} = ${choose(n, k)} \\cdot ${p ** (n - k)} \\cdot ${par(q ** k)} = ${v}$.`,
    ],
  };
}
const COEF_FIXED = { p: 3, q: -2, n: 4, k: 3 };

// pascal-triangle
const ROWS = pascalRows(6);
expect(ROWS.every((row, n) => row.every((v, k) => v === choose(n, k))), 'Pascal rows equal C(n, k)');
const PT_EX = { n: 5, k: 2 }; // 10 = 4 + 6
const PT_READ = { n: 6, k: 2 }; // 15

// pascal-identity: n = 6, k = 3, special person 1
const PI_N = 6;
const PI_K = 3;
const PI_TEAMS = combos(range(1, PI_N), PI_K);
const PI_WITH = PI_TEAMS.filter((t) => t.includes(1)).length;
const PI_WITHOUT = PI_TEAMS.length - PI_WITH;
expect(PI_TEAMS.length === 20 && PI_WITH === choose(5, 2) && PI_WITHOUT === choose(5, 3) && PI_WITH === 10 && PI_WITHOUT === 10, '20 = 10 + 10');

// try-pascal
const TP = { a: choose(9, 3), b: choose(9, 4), v: choose(10, 4) };
const TP_CHOICES = [
  { id: 'a', label: `$${TP.a + TP.b}$`, v: TP.a + TP.b },
  { id: 'b', label: `$${2 * TP.b}$`, v: 2 * TP.b },
  { id: 'c', label: `$${TP.a * TP.b}$`, v: TP.a * TP.b },
  { id: 'd', label: `$${TP.b}$`, v: TP.b },
];
const TP_ANSWER = TP_CHOICES.find((c) => c.v === TP.v).id;
expect(TP.a === 84 && TP.b === 126 && TP.v === 210, 'C(10,4) = 210');

// lead-identity: n = 5, k = 3
const LI_N = 5;
const LI_K = 3;
const LI_PAIRS = combos(range(1, LI_N), LI_K).flatMap((t) => t.map((lead) => [t, lead]));
const LI_TEAM = [1, 3, 4];
const LI_LEAD = 3;
expect(LI_PAIRS.length === LI_K * choose(LI_N, LI_K) && LI_PAIRS.length === LI_N * choose(LI_N - 1, LI_K - 1) && LI_PAIRS.length === 30, '3 · 10 = 5 · 6 = 30');

// blanks-binomial
const BLANKS = [
  { id: 'sym', tex: '\\binom{8}{5} = \\binom{8}{3} = ', v: choose(8, 5), why: 'Symmetry: choosing the $5$ to take is choosing the $3$ to leave. $\\binom{8}{3} = \\frac{8 \\cdot 7 \\cdot 6}{3!}$.' },
  { id: 'c1', tex: '\\text{coefficient of } x^3y \\text{ in } (x + y)^4: \\ ', v: polyPow(1, 1, 4)[1], why: '$\\binom{4}{1}$: choose which one factor gives the $y$.' },
  { id: 'c2', tex: '\\text{coefficient of } x^2y^2 \\text{ in } (x + 2y)^4: \\ ', v: polyPow(1, 2, 4)[2], why: '$\\binom{4}{2} \\cdot 2^2 = 6 \\cdot 4$: the $2$ is squared along with $y$.' },
  { id: 'rs', tex: '\\sum_{k=0}^{6} \\binom{6}{k} = ', v: sum(polyPow(1, 1, 6)), why: 'All subsets of a 6-element set: $2^6$.' },
  { id: 'alt', tex: '\\sum_{k=0}^{6} (-1)^k \\binom{6}{k} = ', v: sum(polyPow(1, -1, 6)), why: 'Set $x = 1$, $y = -1$ in the binomial theorem: $(1 - 1)^6$.' },
  { id: 'pas', tex: '\\binom{7}{3} = \\binom{6}{2} + \\binom{6}{3} = ', v: choose(6, 2) + choose(6, 3), why: `Pascal's identity: $${choose(6, 2)} + ${choose(6, 3)}$.` },
];
expect(BLANKS.map((b) => b.v).join() === '56,4,24,64,0,35' && choose(7, 3) === 35, 'blanks values');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const txt = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const hideAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeOut()));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const slotXs = (n, cx, step) => range(0, n - 1).map((i) => cx + (i - (n - 1) / 2) * step);
const texSet = (t) => (t.length ? `\\{${t.join(', ')}\\}` : '\\emptyset');
/** Numbered people as circles with labels. */
const people = (s, n, cx, y, step) =>
  slotXs(n, cx, step).map((x, i) => ({ c: s.circle(x, y, 30, { color: C.muted, width: 3, visible: false }), t: tc(s, String(i + 1), x, y, { size: 30 }) }));

// ---------------------------------------------------------------- lecture

export default {
  id: 'binomial-identities',
  title: 'Binomial coefficients and identities',
  goals: [
    'Expand $(x + y)^n$ with the binomial theorem and find any coefficient, constants and signs included',
    'Build Pascal’s triangle and read binomial coefficients from it',
    'Prove identities such as $\\binom{n}{k} = \\binom{n}{n-k}$ and Pascal’s identity by counting one set in two ways',
    'Derive identities like $\\sum_k \\binom{n}{k} = 2^n$ from the binomial theorem',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'symmetry',
      title: 'Choosing who is in is choosing who is out',
      scene(s) {
        const ppl = people(s, 6, 480, 120, 110);
        const lab = [txt(s, 'offline', 160, 200, { color: C.red }), txt(s, 'online', 800, 200, { color: C.green })];
        const map = tc(s, `${texSet(OFF)} \\ \\longleftrightarrow \\ ${texSet(ON)}`, 480, 235, { size: 38 });
        const f = tc(s, `\\binom{6}{2} = \\binom{6}{4} = ${SUB2.length}`, 480, 320, { size: 40, color: C.green });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Symmetry',
          y: 470,
          width: 700,
          tex: '\\dbinom{n}{k} = \\dbinom{n}{n-k} = \\dfrac{n!}{k!\\,(n-k)!}',
          visible: false,
        });
        return { ppl, lab, map, f, card };
      },
      steps: [
        {
          say: 'Six servers, and two of them must go offline for maintenance. Choose servers two and five.',
          do: async (s, o) => {
            await showAll(s, o.ppl.flatMap((p) => [p.c, p.t]));
            await s.all(...OFF.map((v) => o.ppl[v - 1].c.recolor(C.red)), o.lab[0].fadeIn());
          },
        },
        {
          say: 'That same choice decides which four stay online. Every set of two offline servers matches exactly one set of four online ones: its complement.',
          do: async (s, o) => {
            await s.all(...ON.map((v) => o.ppl[v - 1].c.recolor(C.green)), o.lab[1].fadeIn());
            await o.map.write();
          },
        },
        {
          say: 'Taking the complement is a bijection, so the two counts agree: $\\binom{6}{2} = \\binom{6}{4} = 15${six choose two equals six choose four, fifteen}.',
          do: (s, o) => o.f.write(),
        },
        {
          say: 'In general, $\\binom{n}{k} = \\binom{n}{n-k}${n choose k equals n choose n minus k}. The algebra agrees: both sides are $n!${n factorial} over $k!${k factorial} times $(n - k)!${n minus k, factorial}.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'comb-proof',
      title: 'Count one set in two ways',
      scene(s) {
        const card = s.defCard({
          title: 'Combinatorial proof',
          y: 230,
          width: 820,
          body: 'Count one set in two ways. One count gives the left side, the other gives the right side, so the two sides are equal.',
          visible: false,
        });
        const goal = tc(s, '\\sum_{k=0}^{n} \\binom{n}{k} = 2^n', 480, 420, { size: 44 });
        const cx = slotXs(5, 480, 175);
        const heads = cx.map((x, r) => txt(s, `size ${r}`, x, 182, { color: C.muted }));
        const cols = BY_SIZE.map((g, r) => g.map((t, i) => tc(s, texSet(t), cx[r], 227 + 43 * i, { size: 30, color: C.blue })));
        const cnts = BY_SIZE.map((g, r) => tc(s, String(g.length), cx[r], 488, { size: 36, color: C.blue }));
        const way1 = tc(s, `${BY_SIZE.map((g) => g.length).join(' + ')} = ${sum(BY_SIZE.map((g) => g.length))}`, 250, 540, { size: 36, color: C.blue });
        const way2 = tc(s, `2 \\cdot 2 \\cdot 2 \\cdot 2 = ${2 ** 4}`, 700, 540, { size: 36, color: C.teal });
        return { card, goal, heads, cols, cnts, way1, way2 };
      },
      steps: [
        {
          say: 'A combinatorial proof shows that two expressions are equal by counting one set in two different ways. Here is the first target: the binomial coefficients in a row add up to $2^n${two to the n}.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.goal.write();
          },
        },
        {
          say: 'The set to count: all subsets of $\\{a, b, c, d\\}${a, b, c, d}. Sort them by size. Size $k${k} contributes $\\binom{4}{k}${four choose k}, so the total is one plus four plus six plus four plus one.',
          do: async (s, o) => {
            await s.all(o.card.fadeOut(), o.goal.animate({ y: 98, scale: 0.85 }));
            await showAll(s, o.heads);
            await s.stagger(o.cols.map((col, r) => () => s.all(...col.map((t) => t.fadeIn({ shift: [0, 0] })), o.cnts[r].fadeIn({ shift: [0, 0] }))), 300);
            await o.way1.write();
          },
        },
        {
          say: 'Count the same subsets another way: each of the four elements is either in or out. That is $2^4 = 16${two to the fourth, sixteen}.',
          do: (s, o) => o.way2.write(),
        },
        {
          say: 'Both counts describe the same sixteen subsets, so they are equal. With $n${n} elements the same argument proves the identity for every $n${n}.',
          do: async (s, o) => {
            await s.all(o.way1.recolor(C.green), o.way2.recolor(C.green));
            await o.goal.recolor(C.green);
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'expand',
      title: 'Where binomial coefficients come from',
      scene(s) {
        const factors = tc(s, '(\\col{blue}{x + y})(\\col{red}{x + y})(\\col{teal}{x + y})', 480, 80, { size: 44 });
        const cx = slotXs(4, 480, 200);
        const cols = WORD_GROUPS.map((g, k) => g.map((w, i) => tc(s, colorWord(w), cx[k], 165 + 51 * i, { size: 36 })));
        const monos = WORD_GROUPS.map((g, k) => tc(s, mono(3, k), cx[k], 332, { size: 38, color: C.green }));
        const how = cx.map((x, k) => tc(s, `\\binom{3}{${k}}`, x, 414, { size: 32, color: C.muted }));
        const result = tc(s, `(x + y)^3 = ${expansion(3)}`, 480, 490, { size: 40 });
        return { factors, cols, monos, how, result };
      },
      steps: [
        {
          say: 'Multiply out $(x + y)^3${x plus y, cubed}. Every term of the product picks one letter from each of the three factors, so the terms are the eight words of length three in $x${x} and $y${y}.',
          do: async (s, o) => {
            await o.factors.write();
            await s.stagger(o.cols.flat().map((t) => () => t.fadeIn({ shift: [0, 0] })), 120);
          },
        },
        {
          say: 'Collect them by the number of y’s. A word with $k${k} y’s is one way to choose which $k${k} factors supply a $y${y}, so there are $\\binom{3}{k}${three choose k} of them.',
          do: async (s, o) => {
            await showAll(s, o.how);
            await s.stagger(o.monos.map((m) => () => m.fadeIn({ shift: [0, 0] })), 250);
          },
        },
        {
          say: 'So $(x + y)^3 = x^3 + 3x^2y + 3xy^2 + y^3${x plus y cubed is x cubed, plus three x squared y, plus three x y squared, plus y cubed}. The coefficients are binomial coefficients, which is where their name comes from.',
          do: (s, o) => o.result.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-coefficient',
      kind: 'try',
      title: 'One coefficient',
      say: 'Your turn. Count the ways to choose where the y’s come from.',
      prompt: `What is the coefficient of $x^2y^5$ in the expansion of $(x + y)^{${TC_N}}$?`,
      answer: { type: 'choice', value: TC_ANSWER },
      choices: TC_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: `Yes: a term $x^2y^5$ comes from choosing which $5$ of the $7$ factors give $y$, so $\\binom{7}{5} = \\binom{7}{2} = ${TC_V}$.`,
          b: 'That is $\\binom{7}{1}$, the coefficient of $x^6y$. Here five factors give a $y$.',
          c: 'Coefficients are not products of exponents. Count the choices of factors instead.',
          d: '$2^7$ is the total of all the coefficients, the sum of the whole row.',
        }[c.id],
      })),
      hint: 'Of the seven factors $(x + y)$, how many supply a $y$? In how many ways can you pick them?',
      solution: [
        'Each term of the product picks $x$ or $y$ from each of the seven factors. The term $x^2y^5$ appears once for each way to choose the five factors that supply $y$.',
        `So the coefficient is $\\binom{7}{5} = \\binom{7}{2} = \\frac{7 \\cdot 6}{2} = ${TC_V}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'theorem',
      title: 'The binomial theorem',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Binomial theorem',
          y: 120,
          width: 700,
          size: 40,
          tex: '(x + y)^n = \\sum_{k=0}^{n} \\binom{n}{k} x^{n-k} y^{k}',
          visible: false,
        });
        const ex4 = tc(s, `(x + y)^4 = ${expansion(4)}`, 480, 275, { size: 38 });
        const q = tl(s, `(2a - b)^5: \\ \\text{coefficient of } a^2b^3?`, 80, 345, { size: 34 });
        const work = tc(s, `\\binom{5}{3} (2a)^2 (-b)^3 = 10 \\cdot 4 \\cdot (-1)\\, a^2b^3 = ${T_COEF}a^2b^3`, 480, 422, { size: 36, color: C.green });
        const trap = note(s, `Trap: the answer is not $${choose(5, 3)}$. The $2$ and the minus sign are raised to powers too.`, 70, 520, { color: C.yellow, width: 840 });
        return { card, ex4, q, work, trap };
      },
      steps: [
        {
          say: 'The same counting works for any power. The binomial theorem says $(x + y)^n${x plus y to the n} is the sum over $k${k} of $\\binom{n}{k}${n choose k} times $x^{n-k} y^k${x to the n minus k, y to the k}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'For the fourth power the coefficients are one, four, six, four, one.',
          do: (s, o) => o.ex4.write(),
        },
        {
          say: 'With constants inside, substitute whole terms: $x${x} becomes $2a${two a} and $y${y} becomes $-b${minus b}. The term with $b^3${b cubed} is $\\binom{5}{3}${five choose three} times $(2a)^2${two a, squared} times $(-b)^3${minus b, cubed}: minus forty.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await o.work.write();
          },
        },
        {
          say: 'Here’s the trap: the coefficient is not ten. The two and the minus sign get raised to their powers along with the letters.',
          do: (s, o) => o.trap.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'theorem-identities',
      title: 'Identities by substitution',
      scene(s) {
        const a1 = tl(s, 'x = y = 1:', 70, 100, { size: 34, color: C.muted });
        const a2 = tc(s, '2^n = \\sum_{k=0}^{n} \\binom{n}{k}', 630, 100, { size: 38, color: C.blue });
        const b1 = tl(s, 'x = 1,\\ y = -1:', 70, 238, { size: 34, color: C.muted });
        const b2 = tc(s, '0 = \\sum_{k=0}^{n} (-1)^k \\binom{n}{k} \\quad (n \\ge 1)', 630, 238, { size: 38, color: C.red });
        const row = tc(s, `n = ${ID_N}: \\quad ${altTex} = ${sum(ALT5)}`, 480, 340, { size: 36 });
        const eo = tc(s, `${ROW5[0]} + ${ROW5[2]} + ${ROW5[4]} = ${ROW5[1]} + ${ROW5[3]} + ${ROW5[5]} = ${EVEN5}`, 480, 420, { size: 36, color: C.green });
        const eoN = note(s, 'A nonempty set has as many even-sized subsets as odd-sized ones: $2^{n-1}$ each.', 70, 500, { color: C.ink, width: 840 });
        return { a1, a2, b1, b2, row, eo, eoN };
      },
      steps: [
        {
          say: 'The theorem holds for every $x${x} and $y${y}, so plugging in numbers gives identities. With $x = y = 1${x and y both one}, the left side is $2^n${two to the n}: the row sum again.',
          do: async (s, o) => {
            await o.a1.fadeIn();
            await o.a2.write();
          },
        },
        {
          say: 'With $x = 1${x equal to one} and $y = -1${y equal to minus one}, the left side is zero to the $n${n}, which is zero. So the signed sum of each row vanishes.',
          do: async (s, o) => {
            await o.b1.fadeIn();
            await o.b2.write();
          },
        },
        {
          say: 'Check it for $n = 5${n equal to five}: one minus five plus ten minus ten plus five minus one is zero.',
          do: (s, o) => o.row.write(),
        },
        {
          say: 'Move the negative terms across: the even-sized subsets and the odd-sized subsets are equally many, sixteen each.',
          do: async (s, o) => {
            await o.eo.write();
            await o.eoN.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-coefficient',
      kind: 'workout',
      title: 'Coefficient hunt',
      say: 'Grab paper. Keep the constants and the signs inside the powers.',
      ...coefItem(COEF_FIXED),
      generate(rand) {
        const p = rand.pick([1, 2, 3]);
        const q = rand.pick([-3, -2, -1, 2, 3]);
        const n = rand.int(4, 7);
        const k = rand.int(1, n - 1);
        return coefItem({ p, q, n, k });
      },
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'pascal-triangle',
      title: 'Pascal’s triangle',
      scene(s) {
        const px = (n, k) => 500 + (k - n / 2) * 84;
        const py = (n) => 70 + 58 * n;
        const cells = ROWS.map((row, n) => row.map((v, k) => tc(s, String(v), px(n, k), py(n), { size: 32, color: k === 0 || k === n ? C.blue : C.ink })));
        const lbl = ROWS.map((_, n) => tc(s, `n = ${n}`, 90, py(n), { size: 30, color: C.muted }));
        const rule = tl(s, `${ROWS[PT_EX.n - 1][PT_EX.k - 1]} + ${ROWS[PT_EX.n - 1][PT_EX.k]} = ${ROWS[PT_EX.n][PT_EX.k]}`, 720, py(PT_EX.n - 1), { size: 34, color: C.yellow });
        const read = tc(s, `\\text{row } n,\\ \\text{entry } k\\ (\\text{from } 0) = \\binom{n}{k}, \\qquad \\binom{6}{2} = ${ROWS[PT_READ.n][PT_READ.k]}`, 480, 520, { size: 34, color: C.green });
        return { cells, lbl, rule, read };
      },
      steps: [
        {
          say: 'Pascal’s triangle starts with a single one. Every row begins and ends with one.',
          do: async (s, o) => {
            await showAll(s, o.lbl);
            await s.stagger(o.cells.map((row) => () => s.all(row[0].fadeIn({ shift: [0, 0] }), row.at(-1).fadeIn({ shift: [0, 0] }))), 150);
          },
        },
        {
          say: 'Every other entry is the sum of the two entries just above it. For example, four plus six gives ten.',
          do: async (s, o) => {
            await s.stagger(o.cells.map((row) => () => s.all(...row.slice(1, -1).map((c) => c.fadeIn({ shift: [0, 0] })))), 250);
            const { n, k } = PT_EX;
            await s.all(s.ring(o.cells[n - 1][k - 1], { color: 'yellow' }), s.ring(o.cells[n - 1][k], { color: 'yellow' }), o.rule.fadeIn({ shift: [0, 0] }));
            await s.ring(o.cells[n][k], { color: 'green' });
          },
        },
        {
          say: 'The rows are the binomial coefficients. Row $n${n} lists the coefficients of $(x + y)^n${x plus y to the n}, so entry two of row six is $\\binom{6}{2} = 15${six choose two, fifteen}.',
          do: async (s, o) => {
            await o.cells[PT_READ.n][PT_READ.k].recolor(C.green);
            await o.read.write();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'pascal-identity',
      title: 'Pascal’s identity, proved by counting',
      scene(s) {
        const stmt = tc(s, '\\binom{n}{k} = \\binom{n-1}{k-1} + \\binom{n-1}{k} \\qquad (1 \\le k \\le n - 1)', 480, 80, { size: 34 });
        const p = s.proof({ y: 130, width: 880, whyWidth: 250, height: 340 });
        const ex = tc(s, `n = ${PI_N},\\ k = ${PI_K}: \\quad ${PI_TEAMS.length} = ${PI_WITH} + ${PI_WITHOUT}`, 480, 520, { size: 36, color: C.muted });
        return { stmt, p, ex };
      },
      steps: [
        {
          say: 'Pascal’s identity says each entry is the sum of the two above it. To prove it by counting, take the set of all $k${k} person teams chosen from $n${n} people, one of whom is Zoe.',
          do: async (s, o) => {
            await o.stmt.write();
            await o.p.add('Let $S$ = the teams of $k$ people chosen from $n$ people, Zoe among them.', { kind: 'assume', why: '$|S| = \\dbinom{n}{k}$' });
          },
        },
        {
          say: 'Split the teams by whether Zoe is on them. If she is, choose the other $k - 1${k minus one} members from the remaining $n - 1${n minus one} people.',
          do: (s, o) => o.p.add('Teams with Zoe: pick the other $k - 1$ from the other $n - 1$.', { why: '$\\dbinom{n-1}{k-1}$' }),
        },
        {
          say: 'If she is not, all $k${k} members come from the other $n - 1${n minus one} people.',
          do: (s, o) => o.p.add('Teams without Zoe: pick all $k$ from the other $n - 1$.', { why: '$\\dbinom{n-1}{k}$' }),
        },
        {
          say: 'Every team lands in exactly one of the two groups, so the sum rule adds them, and the two counts of the same set are equal.',
          do: async (s, o) => {
            await o.p.add('Each team is in exactly one group, so $\\dbinom{n}{k} = \\dbinom{n-1}{k-1} + \\dbinom{n-1}{k}$.', { kind: 'conclude', why: 'sum rule' });
            await o.p.qed();
            await o.ex.fadeIn({ shift: [0, 0] });
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'try-pascal',
      kind: 'try',
      title: 'Next row down',
      say: 'Use the identity, not the formula.',
      prompt: `Given $\\binom{9}{3} = ${TP.a}$ and $\\binom{9}{4} = ${TP.b}$, what is $\\binom{10}{4}$?`,
      answer: { type: 'choice', value: TP_ANSWER },
      choices: TP_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: `Yes: Pascal's identity with $n = 10$, $k = 4$ gives $\\binom{10}{4} = \\binom{9}{3} + \\binom{9}{4} = ${TP.a} + ${TP.b}$.`,
          b: 'The two entries above $\\binom{10}{4}$ are $\\binom{9}{3}$ and $\\binom{9}{4}$, not $\\binom{9}{4}$ twice.',
          c: 'Pascal\'s identity adds the two counts: the teams with and without one person are disjoint groups.',
          d: 'That is the entry above, $\\binom{9}{4}$. Moving down a row adds its left neighbour.',
        }[c.id],
      })),
      hint: 'Which two entries of row 9 sit above $\\binom{10}{4}$?',
      solution: [
        'Pascal\'s identity: $\\binom{n}{k} = \\binom{n-1}{k-1} + \\binom{n-1}{k}$. With $n = 10$ and $k = 4$ the two terms are $\\binom{9}{3}$ and $\\binom{9}{4}$.',
        `So $\\binom{10}{4} = ${TP.a} + ${TP.b} = ${TP.v}$, which matches $\\frac{10 \\cdot 9 \\cdot 8 \\cdot 7}{4!} = ${TP.v}$.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'lead-identity',
      title: 'Another identity: a team with a lead',
      scene(s) {
        const stmt = tc(s, 'k \\binom{n}{k} = n \\binom{n-1}{k-1}', 480, 92, { size: 42 });
        const ppl = people(s, LI_N, 480, 185, 100);
        const leftH = txt(s, 'team first, then its lead', 250, 285, { color: C.teal });
        const rightH = txt(s, 'lead first, then the rest', 710, 285, { color: C.orange });
        const left = tc(s, `\\binom{${LI_N}}{${LI_K}} \\cdot ${LI_K} = ${choose(LI_N, LI_K)} \\cdot ${LI_K} = ${LI_PAIRS.length}`, 250, 365, { size: 36, color: C.teal });
        const right = tc(s, `${LI_N} \\cdot \\binom{${LI_N - 1}}{${LI_K - 1}} = ${LI_N} \\cdot ${choose(LI_N - 1, LI_K - 1)} = ${LI_PAIRS.length}`, 710, 365, { size: 36, color: C.orange });
        const concl = note(s, 'Both count the pairs (team, lead), so the two sides are equal for every $n$ and $k$.', 70, 480, { color: C.green, width: 840 });
        return { stmt, ppl, leftH, rightH, left, right, concl };
      },
      steps: [
        {
          say: 'One more identity: $k${k} times $\\binom{n}{k}${n choose k} equals $n${n} times $\\binom{n-1}{k-1}${n minus one choose k minus one}. The set to count: teams of $k${k} people with one member as the lead.',
          do: async (s, o) => {
            await o.stmt.write();
            await showAll(s, o.ppl.flatMap((p) => [p.c, p.t]));
            await s.all(...LI_TEAM.map((v) => o.ppl[v - 1].c.recolor(C.teal)));
            await s.ring(o.ppl[LI_LEAD - 1].c, { color: 'orange' });
          },
        },
        {
          say: 'First way: choose the team, then one of its $k${k} members as lead. With five people and teams of three, that is ten times three, thirty.',
          do: async (s, o) => {
            await o.leftH.fadeIn();
            await o.left.write();
          },
        },
        {
          say: 'Second way: choose the lead from all $n${n} people, then the other $k - 1${k minus one} members from the remaining $n - 1${n minus one}. Five times six, also thirty.',
          do: async (s, o) => {
            await o.rightH.fadeIn();
            await o.right.write();
          },
        },
        {
          say: 'Both count the same pairs of a team and its lead, so the identity holds for every $n${n} and $k${k}, with no algebra at all.',
          do: (s, o) => o.concl.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-binomial',
      kind: 'blanks',
      title: 'Identities at work',
      say: 'Six quick ones. Look for the identity that saves the arithmetic.',
      prompt: 'Type each value as a number.',
      lines: BLANKS.map((b) => [b.tex, { id: b.id, answer: { type: 'number', value: String(b.v) } }]),
      solution: BLANKS.map((b, i) => `**${i + 1}.** $${b.v}$. ${b.why}`),
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-proof',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain a combinatorial proof in your own words.',
      prompt: 'Give a combinatorial proof of Pascal\'s identity $\\binom{n}{k} = \\binom{n-1}{k-1} + \\binom{n-1}{k}$ in your own words. Say which set you count, how each side counts it, and why that proves the identity.',
      points: [
        'The set: all $k$-element subsets of an $n$-element set (teams of $k$ from $n$ people); it has $\\binom{n}{k}$ elements.',
        'Fix one particular element. The subsets that contain it are fixed by choosing the other $k - 1$ from the remaining $n - 1$: $\\binom{n-1}{k-1}$.',
        'The subsets that do not contain it choose all $k$ from the remaining $n - 1$: $\\binom{n-1}{k}$.',
        'Every subset is in exactly one of the two groups, so by the sum rule the right side counts the same set as the left side; two counts of one set are equal.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Binomial theorem: $(x + y)^n = \\sum_k \\dbinom{n}{k} x^{n-k} y^k$; raise constants and signs too.', 100),
          recapItem(s, '• Pascal’s triangle: ones on the edges, each entry the sum of the two above.', 215),
          recapItem(s, '• Combinatorial proof: count one set in two ways; both counts are equal.', 300),
          recapItem(s, '• $\\dbinom{n}{k} = \\dbinom{n}{n-k}$, $\\ \\dbinom{n}{k} = \\dbinom{n-1}{k-1} + \\dbinom{n-1}{k}$, $\\ \\sum_k \\dbinom{n}{k} = 2^n$.', 410),
          recapItem(s, 'Next: counting by complement, and inclusion–exclusion.', 515, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'The binomial theorem expands $(x + y)^n${x plus y to the n}, with $\\binom{n}{k}${n choose k} as the coefficients. Constants and signs are raised along with the letters.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Pascal’s triangle builds every coefficient by addition.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A combinatorial proof counts one set in two ways. That gave symmetry, Pascal’s identity and the row sums.',
          do: (s, o) => s.all(o.items[2].fadeIn({ shift: [-16, 0] }), o.items[3].fadeIn({ shift: [-16, 0], delay: 400 })),
        },
        {
          say: 'Next time: counting what you do not want, and inclusion and exclusion.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
