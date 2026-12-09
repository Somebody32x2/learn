/**
 * Lecture 31 · Permutations and combinations (ldm/PLAN.md). CSE 2400 schedule: Nov 3–5.
 *
 * Beat design:
 *   r-perm           a leaderboard shows the top 3 of 8 players: 8 · 7 · 6; r-permutations and P(n, r) = n!/(n−r)!
 *   full-perm        a choice tree for the orders of {a, b, c}: 3! leaves; n! grows fast, 0! = 1
 *   glue             five containers start in a row, db and cache back to back: glue them, 2 · 4! = 48
 *   try-perm         three ranked ad slots from nine ads: P(9, 3), not 9³ or C(9, 3)
 *   subsets          sequences versus sets; one on-call team appears as 3! sequences: 6-to-1 gives C(6, 3) = 20
 *   all-subsets      all twenty 3-subsets of {1, …, 6} listed; computing C(10, 3) by cancelling; C(n, 0) = C(n, n) = 1
 *   bit-strings      8-bit strings with exactly three 1s ↔ 3-subsets of positions: C(8, 3) = 56
 *   try-model        identical licence tokens on ten machines: a subset, C(10, 4)
 *   grid-paths       a robot moving right or up on a 5 × 3 grid: paths ↔ strings of 5 R and 3 U, C(8, 3) = 56
 *   committees       a team of 3 backend and 2 frontend developers: product of two choose's; "at least 4" by cases; the overcount trap
 *   which-model      order matters? repetition allowed? nʳ, P(n, r), C(n, r) as a 2 × 2 table, with a sample outcome test
 *   blanks-count     six quick counts with P, C and factorials (typed)
 *   wo-team          a team with at least m members from one group, by disjoint cases (generate)
 *   explain-order    how to choose between P(n, k) and C(n, k), and why C(n, k) = P(n, k)/k!
 *   recap            the formulas and the deciding question, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`permutations-subsets data check failed: ${msg}`);
}
const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
/** All r-sequences of distinct entries of xs, in lexicographic order. */
const perms = (xs, r) => (r === 0 ? [[]] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)], r - 1).map((t) => [x, ...t])));
/** All r-subsets of xs, in lexicographic order. */
const combos = (xs, r) => (r === 0 ? [[]] : xs.length < r ? [] : [...combos(xs.slice(1), r - 1).map((t) => [xs[0], ...t]), ...combos(xs.slice(1), r)]);
const product = (...lists) => lists.reduce((acc, L) => acc.flatMap((t) => L.map((x) => [...t, x])), [[]]);
const strings = (alpha, n) => product(...Array.from({ length: n }, () => alpha)).map((t) => t.join(''));
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const P = (n, r) => fact(n) / fact(n - r);
const choose = (n, r) => (r < 0 || r > n ? 0 : P(n, r) / fact(r));
const count = (xs, ch) => [...xs].filter((c) => c === ch).length;
const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}');

// r-perm: top 3 of 8 players
const PLAYERS = 'ABCDEFGH'.split('');
const BOARDS = perms(PLAYERS, 3);
const BOARD_PICK = ['F', 'B', 'H'];
expect(BOARDS.length === 336 && P(8, 3) === 336 && fact(8) / fact(5) === 336, 'P(8,3) = 336');

// full-perm: orders of {a, b, c}
const ABC = ['a', 'b', 'c'];
const ORDERS = perms(ABC, 3).map((t) => t.join(''));
expect(ORDERS.length === 6 && fact(3) === 6, '3! = 6');
expect(perms(range(1, 5), 5).length === fact(5) && fact(4) === 24 && fact(5) === 120 && fact(10) === 3628800, 'factorials');

// glue: 5 containers, db and cache adjacent
const CONT = ['db', 'cache', 'api', 'web', 'auth'];
const STARTS = perms(CONT, 5);
const ADJ = STARTS.filter((t) => Math.abs(t.indexOf('db') - t.indexOf('cache')) === 1);
expect(STARTS.length === 120 && ADJ.length === 48 && ADJ.length === 2 * fact(4), 'glue 2 · 4! = 48');

// try-perm: 3 ranked ad slots from 9 ads
const ADS_N = 9;
const ADS_R = 3;
const ADS_COUNT = perms(range(1, ADS_N), ADS_R).length;
const ADS_CHOICES = [
  { id: 'a', label: '$9^3 = 729$', v: ADS_N ** ADS_R },
  { id: 'b', label: '$P(9, 3) = 504$', v: P(ADS_N, ADS_R) },
  { id: 'c', label: '$\\binom{9}{3} = 84$', v: choose(ADS_N, ADS_R) },
  { id: 'd', label: '$3! = 6$', v: fact(ADS_R) },
];
const ADS_ANSWER = ADS_CHOICES.find((c) => c.v === ADS_COUNT).id;
expect(ADS_COUNT === 504, 'P(9,3)');

// subsets: on-call team of 3 from 6
const ENG = ['a', 'b', 'c', 'd', 'e', 'f'];
const SEQ3 = perms(ENG, 3);
const TEAMS3 = combos(ENG, 3);
const TEAM_EX = ['b', 'd', 'f'];
const TEAM_EX_ORDERS = perms(TEAM_EX, 3);
const setKey = (t) => [...t].sort().join('');
expect(SEQ3.length === 120 && TEAMS3.length === 20 && TEAMS3.every((t) => SEQ3.filter((q) => setKey(q) === setKey(t)).length === 6), '120 / 6 = 20');

// all-subsets: 3-subsets of {1..6}
const SIX = range(1, 6);
const SUB3 = combos(SIX, 3);
expect(SUB3.length === choose(6, 3) && choose(10, 3) === 120 && combos(range(1, 10), 3).length === 120, 'C(6,3), C(10,3)');

// bit-strings: 8 bits, exactly three 1s
const BITS8 = strings(['0', '1'], 8);
const THREE_ONES = BITS8.filter((w) => count(w, '1') === 3);
const BIT_EX = '01011000';
const BIT_POS = [...BIT_EX].map((c, i) => (c === '1' ? i + 1 : 0)).filter(Boolean);
expect(THREE_ONES.length === 56 && choose(8, 3) === 56 && BIT_POS.join() === '2,4,5', 'C(8,3) = 56');

// try-model: 4 identical tokens on 10 machines
const TOK_N = 10;
const TOK_K = 4;
const TOK_COUNT = combos(range(1, TOK_N), TOK_K).length;
const TOK_CHOICES = [
  { id: 'a', label: '$P(10, 4) = 5040$', v: P(TOK_N, TOK_K) },
  { id: 'b', label: '$\\binom{10}{4} = 210$', v: choose(TOK_N, TOK_K) },
  { id: 'c', label: '$10^4 = 10000$', v: TOK_N ** TOK_K },
  { id: 'd', label: '$4^{10} = 1048576$', v: TOK_K ** TOK_N },
];
const TOK_ANSWER = TOK_CHOICES.find((c) => c.v === TOK_COUNT).id;

// grid-paths: 5 right, 3 up
const GR = 5;
const GU = 3;
const PATHS = strings(['R', 'U'], GR + GU).filter((w) => count(w, 'U') === GU);
const PATH_EX = 'RRURRUUR';
const pathDP = (r, u) => (r === 0 || u === 0 ? 1 : pathDP(r - 1, u) + pathDP(r, u - 1));
expect(PATHS.length === 56 && pathDP(GR, GU) === 56 && PATHS.includes(PATH_EX), 'paths 56');

// committees: 7 backend, 5 frontend, teams of 5
const BACK = range(1, 7).map((i) => `b${i}`);
const FRONT = range(1, 5).map((i) => `f${i}`);
const TEAMS5 = combos([...BACK, ...FRONT], 5);
const nBack = (t) => t.filter((p) => p[0] === 'b').length;
const EXACT32 = TEAMS5.filter((t) => nBack(t) === 3).length;
const AT_LEAST4 = TEAMS5.filter((t) => nBack(t) >= 4).length;
const CASE4 = TEAMS5.filter((t) => nBack(t) === 4).length;
const CASE5 = TEAMS5.filter((t) => nBack(t) === 5).length;
const OVERCOUNT = choose(7, 4) * choose(8, 1);
expect(EXACT32 === 350 && EXACT32 === choose(7, 3) * choose(5, 2), 'exactly 3 backend: 350');
expect(CASE4 === 175 && CASE5 === 21 && AT_LEAST4 === 196 && OVERCOUNT === 280, 'at least 4: 175 + 21 = 196, trap 280');
const BACK_PICK = [1, 3, 6];
const FRONT_PICK = [0, 4];

// which-model: classify three problems
const MODEL_EX = [
  { q: '4-digit PIN', tex: `10^4 = ${fmt(10 ** 4)}`, cell: 'nr', check: strings(range(0, 9).map(String), 4).length },
  { q: 'gold, silver, bronze among 8', tex: `P(8, 3) = ${P(8, 3)}`, cell: 'P', check: perms(range(1, 8), 3).length },
  { q: 'a 3-person panel from 8', tex: `\\binom{8}{3} = ${choose(8, 3)}`, cell: 'C', check: combos(range(1, 8), 3).length },
];
expect(MODEL_EX[0].check === 10000 && MODEL_EX[1].check === 336 && MODEL_EX[2].check === 56, 'model examples');

// blanks-count
const BLANKS = [
  { id: 'p72', tex: 'P(7, 2) = ', v: perms(range(1, 7), 2).length, why: '$7 \\cdot 6$: two ordered picks without repetition.' },
  { id: 'c92', tex: '\\binom{9}{2} = ', v: combos(range(1, 9), 2).length, why: '$\\frac{9 \\cdot 8}{2!}$: each pair was counted in both orders.' },
  { id: 'f6', tex: '6! = ', v: perms(range(1, 6), 6).length, why: '$6 \\cdot 5 \\cdot 4 \\cdot 3 \\cdot 2 \\cdot 1$.' },
  { id: 'bits', tex: '\\text{7-bit strings with exactly two 1s}: \\ ', v: strings(['0', '1'], 7).filter((w) => count(w, '1') === 2).length, why: 'Choose the two positions of the $1$s: $\\binom{7}{2}$.' },
  { id: 'paths', tex: '\\text{right/up paths, 4 right and 3 up}: \\ ', v: strings(['R', 'U'], 7).filter((w) => count(w, 'U') === 3).length, why: 'Choose which $3$ of the $7$ moves go up: $\\binom{7}{3}$.' },
  { id: 'seats', tex: '\\text{4 of 6 guests in a row of 4 chairs}: \\ ', v: perms(range(1, 6), 4).length, why: 'Who sits in which chair matters: $P(6, 4) = 6 \\cdot 5 \\cdot 4 \\cdot 3$.' },
];
expect(BLANKS.map((b) => b.v).join() === '42,36,720,21,35,360', 'blanks values');

// wo-team: a team of k from groups A (a people) and B (b people), at least m from A
function teamItem({ a, b, k, m, A, B }) {
  const people = [...range(1, a).map((i) => `A${i}`), ...range(1, b).map((i) => `B${i}`)];
  const fromA = (t) => t.filter((p) => p[0] === 'A').length;
  const teams = combos(people, k).filter((t) => fromA(t) >= m);
  const cases = range(m, Math.min(k, a)).filter((j) => k - j <= b).map((j) => ({ j, v: choose(a, j) * choose(b, k - j) }));
  const total = cases.reduce((acc, c) => acc + c.v, 0);
  expect(total === teams.length, `team a=${a} b=${b} k=${k} m=${m}`);
  const caseTex = cases.map((c) => `\\binom{${a}}{${c.j}}\\binom{${b}}{${k - c.j}}`).join(' + ');
  const caseVals = cases.map((c) => c.v).join(' + ');
  return {
    prompt: `A project has $${a}$ ${A} and $${b}$ ${B}. In how many ways can a team of $${k}$ be chosen that includes **at least ${m}** ${A}? (Team members have no roles.)`,
    answer: { type: 'number', value: String(total) },
    hints: [
      `Split by the exact number of ${A} on the team: ${cases.map((c) => `$${c.j}$`).join(', ')}. These cases are disjoint, so their counts add.`,
      `With exactly $j$ ${A}, choose them, then choose the other $${k} - j$ members from the ${B}: $\\binom{${a}}{j}\\binom{${b}}{${k} - j}$.`,
    ],
    solution: [
      `A team is a set, so each part is a $\\binom{n}{r}$. Split by how many ${A} it has (${cases.map((c) => `$${c.j}$`).join(' or ')}); the cases are disjoint.`,
      `$${caseTex} = ${caseVals} = ${total}$.`,
      `Picking ${m} ${A} first and then "anyone" for the rest would count some teams more than once: a team with more than ${m} ${A} can be split into "first ${m}" and "the rest" in several ways.`,
    ],
  };
}
const GROUPS = [
  { A: 'designers', B: 'engineers' },
  { A: 'seniors', B: 'juniors' },
  { A: 'mathematicians', B: 'programmers' },
];
const TEAM_FIXED = { a: 6, b: 5, k: 4, m: 3, ...GROUPS[0] };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const txt = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const hideAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeOut()));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const box = (s, cx, cy, w, h, o = {}) => s.rect(cx - w / 2, cy - h / 2, w, h, { radius: 10, color: C.blue, width: 3, visible: false, ...o });
const slotXs = (n, cx, step) => range(0, n - 1).map((i) => cx + (i - (n - 1) / 2) * step);
/** A labelled tile (rect + text) as a group that moves as one. */
const tile = (s, label, cx, cy, { w = 70, h = 70, color = 'blue', size = 32, tex = false } = {}) =>
  s.group(box(s, cx, cy, w, h, { color: C[color], fill: FILL[color] }), tex ? tc(s, label, cx, cy, { size }) : txt(s, label, cx, cy, { size }));

// ---------------------------------------------------------------- lecture

export default {
  id: 'permutations-subsets',
  title: 'Permutations and combinations',
  goals: [
    'Count $r$-permutations with $P(n, r) = n!/(n-r)!$ and permutations of a set with $n!$',
    'Count $r$-subsets with $\\binom{n}{r} = \\frac{n!}{r!\\,(n-r)!}$, derived with the $k$-to-1 rule',
    'Recognise subsets in disguise: bit strings with a fixed number of 1s, grid paths, teams',
    'Decide whether a problem asks for a sequence or a set, and combine counts with the sum and product rules',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'r-perm',
      title: 'Ordered selections',
      scene(s) {
        const px = slotXs(8, 480, 95);
        const tiles = PLAYERS.map((p, i) => tile(s, p, px[i], 115, { tex: true, size: 34 }));
        const sx = slotXs(3, 480, 170);
        const slots = sx.map((x) => box(s, x, 300, 110, 90, { color: C.muted, width: 2 }));
        const place = sx.map((x, i) => txt(s, ['1st', '2nd', '3rd'][i], x, 370, { color: C.muted }));
        const f = tc(s, '8', 480, 438, { size: 40 });
        const fact85 = tc(s, `\\frac{8!}{5!} = \\frac{8 \\cdot 7 \\cdot 6 \\cdot \\cancel{5!}}{\\cancel{5!}}`, 480, 518, { size: 34, color: C.muted });
        const card = s.defCard({
          title: 'r-permutations',
          y: 145,
          width: 860,
          body: 'A sequence of $r$ **distinct** elements of an $n$-element set: $\\ P(n, r) = n(n-1)\\cdots(n-r+1) = \\dfrac{n!}{(n-r)!}$',
          visible: false,
        });
        return { px, sx, tiles, slots, place, f, fact85, card };
      },
      steps: [
        {
          say: 'A leaderboard shows the top three of eight players, in order. One possible board: F first, B second, H third.',
          do: async (s, o) => {
            await showAll(s, o.tiles);
            await showAll(s, [...o.slots, ...o.place]);
            await s.all(...BOARD_PICK.map((p, k) => o.tiles[PLAYERS.indexOf(p)].shift(o.sx[k] - o.px[PLAYERS.indexOf(p)], 185)));
          },
        },
        {
          say: 'First place has eight candidates, second place the seven others, third place six. So there are $8 \\cdot 7 \\cdot 6 = 336${eight times seven times six, three hundred thirty six} boards.',
          do: async (s, o) => {
            await o.f.fadeIn({ shift: [0, 0] });
            await o.f.swap('8 \\cdot 7');
            await o.f.swap(`8 \\cdot 7 \\cdot 6 = ${BOARDS.length}`);
          },
        },
        {
          say: 'A sequence of $r${r} distinct elements is an r permutation, and $P(n, r)${P of n, r} counts them: $n${n} factors, counting down, stopping after $r${r} of them. That is $n!${n factorial} over $(n - r)!${n minus r, factorial}.',
          do: async (s, o) => {
            await hideAll(s, o.tiles.filter((_, i) => !BOARD_PICK.includes(PLAYERS[i])));
            await o.card.reveal();
            await o.fact85.fadeIn({ shift: [0, 0] });
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'full-perm',
      title: 'All of them in order: n!',
      scene(s) {
        const lx = [-325, -195, -65, 65, 195, 325];
        const nodes = { r: [0, 0] };
        const labels = { r: '' };
        const edges = [];
        ABC.forEach((x, i) => {
          nodes[x] = [(lx[2 * i] + lx[2 * i + 1]) / 2, 100];
          labels[x] = x;
          edges.push(['r', x]);
          ABC.filter((y) => y !== x).forEach((y, j) => {
            const id2 = x + y;
            const id3 = id2 + ABC.find((z) => z !== x && z !== y);
            nodes[id2] = [lx[2 * i + j], 195];
            nodes[id3] = [lx[2 * i + j], 290];
            labels[id2] = y;
            labels[id3] = id3[2];
            edges.push([x, id2], [id2, id3]);
          });
        });
        const g = s.graph({ x: 500, y: 95, nodes, labels, edges, nodeR: 24, size: 30, visible: false });
        const lvl = ['3', '\\times 2', '\\times 1'].map((t, i) => tc(s, t, 85, 195 + 95 * i, { size: 32, color: C.muted }));
        const leaves = ORDERS.map((w, i) => tc(s, `\\mathtt{${w}}`, 500 + lx[i], 440, { size: 32, color: C.blue }));
        const f = tc(s, `3! = 3 \\cdot 2 \\cdot 1 = ${ORDERS.length}`, 480, 500, { size: 36, color: C.green });
        const grow = tc(s, `4! = ${fact(4)}, \\quad 5! = ${fact(5)}, \\quad 10! = ${fmt(fact(10))}, \\quad 0! = 1`, 480, 500, { size: 34 });
        return { g, lvl, leaves, f, grow };
      },
      steps: [
        {
          say: 'Taking all $n${n} elements gives a permutation of the set. For $\\{a, b, c\\}${a, b, c}: three choices for the first letter, two for the second, one for the last.',
          do: async (s, o) => {
            await o.g.build({ gap: 60, edgeGap: 40 });
            await showAll(s, o.lvl);
          },
        },
        {
          say: 'Each leaf of the tree is one order, so there are $3! = 6${three factorial, six} permutations.',
          do: async (s, o) => {
            await s.stagger(o.leaves.map((l) => () => l.fadeIn({ shift: [0, 0] })), 150);
            await o.f.write();
          },
        },
        {
          say: 'In general $P(n, n) = n!${P of n, n equals n factorial}, and it grows fast: ten items already have more than three and a half million orders. By convention, $0! = 1${zero factorial is one}.',
          do: async (s, o) => {
            await o.f.fadeOut();
            await o.grow.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'glue',
      title: 'Keeping two items together',
      scene(s) {
        const xs = slotXs(5, 480, 150);
        const tiles = CONT.map((c, i) => tile(s, c, xs[i], 150, { w: 120, h: 66, color: i < 2 ? 'orange' : 'blue' }));
        const q = txt(s, 'db and cache must start one right after the other', 480, 75, { color: C.ink });
        const gx = slotXs(4, 480, 170);
        const glueBox = s.rect(gx[0] - 135, 260 - 45, 270, 90, { radius: 14, color: C.orange, width: 3, dash: true, visible: false });
        const f1 = tc(s, `4! = ${fact(4)} \\text{ orders of 4 items}`, 480, 370, { size: 36 });
        const f2 = tc(s, `2 \\cdot 4! = ${ADJ.length}`, 480, 440, { size: 40, color: C.green });
        const chk = note(s, `Brute force over all $5! = ${STARTS.length}$ orders: ${ADJ.length} keep them together.`, 110, 510, { width: 760 });
        return { xs, gx, tiles, q, glueBox, f1, f2, chk };
      },
      steps: [
        {
          say: 'Five containers start one after another, and the database must start right next to its cache, in either order.',
          do: async (s, o) => {
            await o.q.fadeIn();
            await showAll(s, o.tiles);
          },
        },
        {
          say: 'Glue the two into one block. Now there are four items to order, the block and three others: $4! = 24${four factorial, twenty four} ways.',
          do: async (s, o) => {
            const to = [o.gx[0] - 63, o.gx[0] + 63, o.gx[1] + 40, o.gx[2] + 40, o.gx[3] + 40];
            await s.all(...o.tiles.map((t, i) => t.shift(to[i] - o.xs[i], 110)));
            await o.glueBox.fadeIn({ shift: [0, 0] });
            await o.f1.write();
          },
        },
        {
          say: 'Inside the block the two can stand in two orders, so the total is $2 \\cdot 4! = 48${two times four factorial, forty eight}. Checking all one hundred twenty orders by brute force agrees.',
          do: async (s, o) => {
            await s.all(o.tiles[0].shift(126, 0), o.tiles[1].shift(-126, 0));
            await o.f2.write();
            await o.chk.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-perm',
      kind: 'try',
      title: 'Ranked ad slots',
      say: 'Your turn. Ask whether order matters, and whether anything can repeat.',
      prompt: 'A search page shows three ads in ranked slots: top, middle and bottom. Nine advertisers compete, and no ad appears twice. How many different pages are possible?',
      answer: { type: 'choice', value: ADS_ANSWER },
      choices: ADS_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: '$9^3$ allows the same ad in two slots. Without repetition, each slot has one fewer candidate.',
          b: 'Yes: an outcome is a sequence of three distinct ads (top, middle, bottom), so $P(9, 3) = 9 \\cdot 8 \\cdot 7$.',
          c: '$\\binom{9}{3}$ counts which three ads appear, ignoring the ranking. Here top and bottom are different outcomes.',
          d: '$3!$ counts the ways to rank three ads already chosen; it leaves out the choice of which ads.',
        }[c.id],
      })),
      hint: 'Write down one outcome. Is it a list or a set?',
      solution: [
        'An outcome is a list (top, middle, bottom) of three different ads: a 3-permutation of the nine ads.',
        `$P(9, 3) = 9 \\cdot 8 \\cdot 7 = ${ADS_COUNT}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'subsets',
      title: 'When order does not matter',
      scene(s) {
        const seq = tc(s, '(b, d) \\neq (d, b)', 250, 90, { size: 36 });
        const set = tc(s, '\\{b, d\\} = \\{d, b\\}', 700, 90, { size: 36, color: C.teal });
        const ox = slotXs(3, 230, 130);
        const orders = TEAM_EX_ORDERS.map((t, i) => tc(s, `(${t.join(', ')})`, ox[i % 3], 200 + 70 * Math.floor(i / 3), { size: 32, color: C.blue }));
        const arrow = s.arrow(420, 235, 560, 235, { color: C.muted, width: 3, visible: false });
        const team = tc(s, `\\{${TEAM_EX.join(', ')}\\}`, 680, 235, { size: 38, color: C.teal });
        const k1 = tc(s, '6 \\text{ to } 1', 490, 205, { size: 30, color: C.muted });
        const f = tc(s, `\\binom{6}{3} = \\frac{P(6, 3)}{3!} = \\frac{${SEQ3.length}}{${fact(3)}} = ${TEAMS3.length}`, 480, 380, { size: 38, color: C.green });
        const card = s.defCard({
          y: 300,
          width: 860,
          title: 'r-subsets',
          body: 'An $r$-subset (an $r$-combination) is a set of $r$ elements. There are $\\dbinom{n}{r} = \\dfrac{P(n, r)}{r!} = \\dfrac{n!}{r!\\,(n-r)!}$ of them.',
          visible: false,
        });
        return { seq, set, orders, arrow, team, k1, f, card };
      },
      steps: [
        {
          say: 'A sequence cares about order; a set does not. The pair b then d differs from d then b, but the set of b and d is the same set either way.',
          do: async (s, o) => {
            await o.seq.write();
            await o.set.write();
          },
        },
        {
          say: 'Choose an on-call team of three from six engineers. As sequences, the team of b, d and f shows up six times, once for each order.',
          do: async (s, o) => {
            await s.stagger(o.orders.map((t) => () => t.fadeIn({ shift: [0, 0] })), 150);
            await s.all(o.arrow.draw(), o.k1.fadeIn({ shift: [0, 0] }));
            await o.team.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'Every team is hit exactly $3! = 6${three factorial, six} times, so the map from sequences to teams is six to one: $120 / 6 = 20${one hundred twenty over six, twenty} teams.',
          do: (s, o) => o.f.write(),
        },
        {
          say: 'In general, an r subset is counted by $\\binom{n}{r}${n choose r}: the r permutations divided by $r!${r factorial}.',
          do: async (s, o) => {
            await hideAll(s, [o.seq, o.set, ...o.orders, o.arrow, o.k1, o.team]);
            await o.f.animate({ y: 110 });
            await o.card.reveal();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'all-subsets',
      title: 'Computing n choose r',
      scene(s) {
        const cx = slotXs(5, 480, 172);
        const items = SUB3.map((t, i) => tc(s, `\\{${t.join(', ')}\\}`, cx[i % 5], 65 + 50 * Math.floor(i / 5), { size: 32 }));
        const tot = tc(s, `\\binom{6}{3} = ${SUB3.length} \\ \\checkmark`, 480, 300, { size: 36, color: C.green });
        const shortcut = tc(s, `\\binom{10}{3} = \\frac{10 \\cdot 9 \\cdot 8}{3 \\cdot 2 \\cdot 1} = ${choose(10, 3)}`, 480, 410, { size: 38 });
        const edge = tc(s, '\\binom{n}{0} = \\binom{n}{n} = 1', 480, 518, { size: 36, color: C.blue });
        return { items, tot, shortcut, edge };
      },
      steps: [
        {
          say: 'Here are all the 3-subsets of the numbers one to six, listed in order. There are exactly twenty, as the formula said.',
          do: async (s, o) => {
            await s.stagger(o.items.map((t) => () => t.fadeIn({ shift: [0, 0] })), 70);
            await o.tot.write();
          },
        },
        {
          say: 'For bigger numbers, never compute full factorials. Keep the top $r${r} factors of $n!${n factorial} and divide by $r!${r factorial}: $\\binom{10}{3} = 120${ten choose three is one hundred twenty}.',
          do: (s, o) => o.shortcut.write(),
        },
        {
          say: 'Two edge cases: there is exactly one way to choose nothing, and exactly one way to choose everything.',
          do: (s, o) => o.edge.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'bit-strings',
      title: 'Subsets in disguise: bit strings',
      scene(s) {
        const cell = 70;
        const tape = s.tape({ x: 480, y: 170, cells: [...BIT_EX], cell, ends: false, visible: false });
        const xs = slotXs(8, 480, cell);
        const pos = xs.map((x, i) => tc(s, String(i + 1), x, 105, { size: 30, color: C.muted }));
        const map = tc(s, `\\mathtt{${BIT_EX}} \\ \\longleftrightarrow \\ \\{${BIT_POS.join(', ')}\\}`, 480, 265, { size: 40 });
        const rule = note(s, 'a string with three 1s $\\leftrightarrow$ the set of positions of its 1s', 140, 325, { color: C.ink });
        const f = tc(s, `\\#\\{\\text{8-bit strings with three 1s}\\} = \\binom{8}{3} = ${THREE_ONES.length}`, 480, 430, { size: 36, color: C.green });
        const chk = note(s, `Checked against all $2^8 = ${BITS8.length}$ strings.`, 270, 528);
        return { tape, pos, map, rule, f, chk };
      },
      steps: [
        {
          say: 'How many bytes have exactly three ones? Number the positions one to eight. This byte has its ones in positions two, four and five.',
          do: async (s, o) => {
            await s.all(o.tape.fadeIn({ shift: [0, 0] }), ...o.pos.map((p) => p.fadeIn({ shift: [0, 0] })));
            await o.tape.highlight(BIT_POS.map((p) => p - 1), 'blue');
          },
        },
        {
          say: 'Send each string to the set of positions of its ones. A set of three positions gives back exactly one string, so this is a bijection.',
          do: async (s, o) => {
            await o.map.write();
            await o.rule.fadeIn();
          },
        },
        {
          say: 'So counting the strings means counting 3-subsets of eight positions: $\\binom{8}{3} = 56${eight choose three, fifty six}.',
          do: async (s, o) => {
            await o.f.write();
            await o.chk.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-model',
      kind: 'try',
      title: 'Identical tokens',
      say: 'Write down one outcome before you pick a formula.',
      prompt: 'A lab has ten machines and four identical licence tokens. Each machine gets at most one token. In how many ways can the tokens be handed out?',
      answer: { type: 'choice', value: TOK_ANSWER },
      choices: TOK_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: '$P(10, 4)$ would be right if the tokens were different (token 1 to this machine, token 2 to that one). Identical tokens only decide **which** machines get one.',
          b: 'Yes: an outcome is the set of four machines that receive a token, a 4-subset of the ten machines.',
          c: '$10^4$ lets two tokens land on the same machine and also cares about which token is which.',
          d: '$4^{10}$ gives each machine one of four options; that is a different problem entirely.',
        }[c.id],
      })),
      hint: 'If you swap two tokens between machines, is that a different outcome?',
      solution: [
        'Since the tokens are identical, an outcome is just the set of machines that get one: a 4-subset of a 10-element set.',
        `$\\binom{10}{4} = \\frac{10 \\cdot 9 \\cdot 8 \\cdot 7}{4!} = ${TOK_COUNT}$. With four **different** tokens it would be $P(10, 4) = ${P(TOK_N, TOK_K)}$, which is $4!$ times as many.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'grid-paths',
      title: 'Subsets in disguise: grid paths',
      scene(s) {
        const u = 72;
        const x0 = 90;
        const y0 = 420;
        const lines = [
          ...range(0, GR).map((i) => s.line(x0 + i * u, y0, x0 + i * u, y0 - GU * u, { color: C.muted, width: 2, visible: false })),
          ...range(0, GU).map((j) => s.line(x0, y0 - j * u, x0 + GR * u, y0 - j * u, { color: C.muted, width: 2, visible: false })),
        ];
        const pts = [[0, 0]];
        for (const m of PATH_EX) {
          const [a, b] = pts.at(-1);
          pts.push(m === 'R' ? [a + 1, b] : [a, b + 1]);
        }
        const P2 = pts.map(([a, b]) => [x0 + a * u, y0 - b * u]);
        const segs = P2.slice(1).map((p, i) => s.line(...P2[i], ...p, { color: C.blue, width: 7, visible: false }));
        const start = s.dot(x0, y0, { color: C.green, r: 10, visible: false });
        const end = s.dot(x0 + GR * u, y0 - GU * u, { color: C.red, r: 10, visible: false });
        const sLbl = txt(s, 'start', x0, y0 + 40, { color: C.green });
        const eLbl = txt(s, 'goal', x0 + GR * u, y0 - GU * u - 40, { color: C.red });
        const word = tl(s, `\\mathtt{${PATH_EX}}`, 530, 165, { size: 44, color: C.blue });
        const wNote = note(s, `${GR} R moves and ${GU} U moves, in some order`, 530, 250, { width: 380, color: C.ink });
        const f = tl(s, `\\binom{${GR + GU}}{${GU}} = ${PATHS.length} \\text{ paths}`, 530, 345, { size: 40, color: C.green });
        const same = note(s, 'the same count as bytes with three 1s', 530, 448, { width: 380 });
        return { lines, segs, start, end, sLbl, eLbl, word, wNote, f, same };
      },
      steps: [
        {
          say: 'A robot on a grid moves one block right or one block up at a time. It must get from the start to a goal five blocks right and three blocks up.',
          do: async (s, o) => {
            await showAll(s, [...o.lines, o.start, o.end, o.sLbl, o.eLbl]);
            await s.stagger(o.segs.map((l) => () => l.fadeIn({ shift: [0, 0] })), 150);
          },
        },
        {
          say: 'Record a path as its moves. Every path is a string of eight moves, five R and three U, and every such string is a path.',
          do: async (s, o) => {
            await o.word.write();
            await o.wNote.fadeIn();
          },
        },
        {
          say: 'A string is fixed once you choose which three of the eight moves go up. So there are $\\binom{8}{3} = 56${eight choose three, fifty six} paths, the same count as the bytes with three ones.',
          do: async (s, o) => {
            await o.f.write();
            await o.same.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'committees',
      title: 'Teams from two groups',
      scene(s) {
        const bx = slotXs(7, 270, 62);
        const fx = slotXs(5, 270, 62);
        const back = BACK.map((_, i) => s.circle(bx[i], 120, 22, { color: C.blue, width: 3, visible: false }));
        const front = FRONT.map((_, i) => s.circle(fx[i], 230, 22, { color: C.red, width: 3, visible: false }));
        const bl = txt(s, '7 backend', 270, 70, { color: C.blue });
        const fl = txt(s, '5 frontend', 270, 180, { color: C.red });
        const f1 = tl(s, `\\binom{7}{3} \\cdot \\binom{5}{2} = 35 \\cdot 10 = ${EXACT32}`, 440, 228, { size: 32, color: C.green });
        const q2 = note(s, 'at least 4 backend: split into cases', 60, 306, { color: C.ink });
        const f2 = tc(s, `\\binom{7}{4}\\binom{5}{1} + \\binom{7}{5}\\binom{5}{0} = ${CASE4} + ${CASE5} = ${AT_LEAST4}`, 480, 380, { size: 36, color: C.green });
        const trap = tc(s, `\\binom{7}{4} \\cdot \\binom{8}{1} = ${OVERCOUNT} \\ \\text{counts some teams twice}`, 480, 478, { size: 34, color: C.yellow });
        const trapN = note(s, 'A team with five backend developers gets built five ways.', 60, 548, { width: 840 });
        return { back, front, bl, fl, f1, q2, f2, trap, trapN };
      },
      steps: [
        {
          say: 'A team of five comes from seven backend and five frontend developers, with exactly three backend and two frontend. Choose the backend part and the frontend part separately.',
          do: async (s, o) => {
            await showAll(s, [o.bl, o.fl, ...o.back, ...o.front]);
            await s.all(...BACK_PICK.map((i) => o.back[i].animate({ scale: 1.15 })), ...BACK_PICK.map((i) => o.back[i].recolor(C.green)), ...FRONT_PICK.map((i) => o.front[i].recolor(C.green)));
          },
        },
        {
          say: 'The two choices are independent, so the product rule multiplies them: $35 \\cdot 10 = 350${thirty five times ten, three hundred fifty} teams.',
          do: (s, o) => o.f1.write(),
        },
        {
          say: 'With at least four backend developers, split into disjoint cases, exactly four or exactly five, and add: $175 + 21 = 196${one hundred seventy five plus twenty one, one hundred ninety six}.',
          do: async (s, o) => {
            await o.q2.fadeIn();
            await o.f2.write();
          },
        },
        {
          say: 'Here’s the trap: choosing four backend developers first and then anyone for the last seat gives two hundred eighty. A team with five backend developers gets built five different ways.',
          do: async (s, o) => {
            await o.trap.write();
            await o.trapN.fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'which-model',
      title: 'Which formula?',
      scene(s) {
        const colX = [470, 750];
        const rowY = [230, 370];
        const ch = [txt(s, 'order matters', colX[0], 130, { color: C.muted }), txt(s, 'order does not', colX[1], 130, { color: C.muted })];
        const rh = [txt(s, 'repeats allowed', 160, rowY[0], { color: C.muted }), txt(s, 'no repeats', 160, rowY[1], { color: C.muted })];
        const cells = {
          nr: { b: box(s, colX[0], rowY[0], 250, 110, { color: C.blue, fill: FILL.blue }), t: tc(s, 'n^r', colX[0], rowY[0], { size: 40 }) },
          P: { b: box(s, colX[0], rowY[1], 250, 110, { color: C.blue, fill: FILL.blue }), t: tc(s, 'P(n, r)', colX[0], rowY[1], { size: 40 }) },
          C: { b: box(s, colX[1], rowY[1], 250, 110, { color: C.teal, fill: FILL.teal }), t: tc(s, '\\binom{n}{r}', colX[1], rowY[1], { size: 40 }) },
          M: { b: box(s, colX[1], rowY[0], 250, 110, { color: C.muted, dash: true }), t: txt(s, 'multisets: later', colX[1], rowY[0], { color: C.muted }) },
        };
        const test = note(s, 'Test: write down one outcome. A list, or a set? Can an item appear twice?', 60, 75, { color: C.ink, width: 840 });
        const ex = MODEL_EX.map((m) => tl(s, `\\text{${m.q}}: \\ ${m.tex}`, 70, 470, { size: 32, color: C.green }));
        return { ch, rh, cells, test, ex };
      },
      steps: [
        {
          say: 'Two questions sort most selection problems. Does order matter, and may an item repeat?',
          do: async (s, o) => {
            await showAll(s, [...o.ch, ...o.rh]);
            await showAll(s, Object.values(o.cells).flatMap((c) => [c.b, c.t]));
          },
        },
        {
          say: 'To answer them, write down one sample outcome. If it is a list, order matters; if swapping two items gives the same outcome, it is a set.',
          do: (s, o) => o.test.fadeIn(),
        },
        {
          say: 'A PIN is a list with repeats: ten to the fourth. Gold, silver and bronze form a list without repeats. A panel of three is a set.',
          do: async (s, o) => {
            for (const [i, m] of MODEL_EX.entries()) {
              if (i) await o.ex[i - 1].fadeOut();
              await s.all(o.cells[m.cell].b.flash({ color: C.green }), o.ex[i].fadeIn({ shift: [0, 0] }));
              await s.wait(700);
            }
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-count',
      kind: 'blanks',
      title: 'Quick counts',
      say: 'Six quick ones. For each, decide list or set first.',
      prompt: 'Type each count as a number.',
      lines: BLANKS.map((b) => [b.tex, { id: b.id, answer: { type: 'number', value: String(b.v) } }]),
      solution: BLANKS.map((b, i) => `**${i + 1}.** $${b.v}$. ${b.why}`),
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-team',
      kind: 'workout',
      title: 'At least m from one group',
      say: 'Grab paper. Split the count into disjoint cases before you choose anyone.',
      ...teamItem(TEAM_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 50; tries++) {
          const a = rand.int(4, 7);
          const b = rand.int(3, 7);
          const k = rand.int(3, 5);
          const m = rand.int(2, Math.min(k, a) - 1);
          if (k - m <= b && a + b <= 13) return teamItem({ a, b, k, m, ...rand.pick(GROUPS) });
        }
        return teamItem(TEAM_FIXED);
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-order',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the difference in your own words.',
      prompt: 'Explain how you decide whether a counting problem asks for $P(n, k)$ or for $\\binom{n}{k}$, and why $\\binom{n}{k} = P(n, k) / k!$. Give one example of each kind.',
      points: [
        'Write down one sample outcome: if it is a list, where position or role matters, count with $P(n, k)$; if it is a set, use $\\binom{n}{k}$.',
        '$P(n, k) = n(n-1)\\cdots(n-k+1)$ comes from the generalized product rule: one fewer choice for each position.',
        'Each $k$-subset can be put in order in $k!$ ways, so the map from $k$-permutations to $k$-subsets is $k!$-to-1, which gives $\\binom{n}{k} = P(n, k)/k!$.',
        'Distinct prizes, ranked slots or named roles are permutations; identical tokens, teams without roles, positions of 1s in a string are subsets.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Ordered, no repeats: $P(n, r) = \\dfrac{n!}{(n-r)!}$; all of them in order: $n!$.', 102),
          recapItem(s, '• Unordered, no repeats: $\\dbinom{n}{r} = \\dfrac{n!}{r!\\,(n-r)!}$, because each set has $r!$ orders.', 230),
          recapItem(s, '• Subsets in disguise: positions of 1s in a string, the up moves of a grid path, a team.', 342),
          recapItem(s, '• Constraints: glue items together; split "at least" into disjoint cases.', 430),
          recapItem(s, 'Next: identities among the binomial coefficients, and Pascal’s triangle.', 515, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Ordered selections without repeats are r permutations, counted by $P(n, r)${P of n, r}; a whole set has $n!${n factorial} orders.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Unordered selections are subsets, counted by $\\binom{n}{r}${n choose r}, because every subset appears $r!${r factorial} times as a sequence.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Many problems are subsets in disguise, and constraints are handled by gluing items or splitting into cases.',
          do: (s, o) => s.all(o.items[2].fadeIn({ shift: [-16, 0] }), o.items[3].fadeIn({ shift: [-16, 0], delay: 400 })),
        },
        {
          say: 'Next time: the binomial coefficients themselves, their identities, and Pascal’s triangle.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
