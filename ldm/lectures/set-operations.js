/**
 * Lecture 16 · Set operations (ldm/PLAN.md). CSE 2400 schedule: Sep 22.
 *
 * Beat design:
 *   intersection          A ∩ B on a Venn diagram of a repository's users (starred / forked); "and"; disjoint sets
 *   union                 A ∪ B, inclusive "or", no double counting (|A| + |B| ≠ |A ∪ B|), Python's | and &
 *   infinite-ops          multiples of 4 ∩ multiples of 6 = multiples of 12 on number lines; evens ∪ odds = ℕ
 *   try-union-inter       which set holds the ports open on at least one of two servers
 *   difference            A − B and B − A differ; removing an absent element changes nothing
 *   symmetric-difference  A ⊕ B = (A − B) ∪ (B − A) = (A ∪ B) − (A ∩ B); it is symmetric
 *   complement            Ā = U − A; the same A has different complements in ℕ and in ℤ
 *   blanks-ops            A − B, B − A, A ⊕ B, Ā (chips) and |A ∪ B| (typed) for digit sets
 *   three-sets            (A ∪ B) − C on a three-set Venn, one shading per operation, inside out
 *   parentheses           the trap: A ∪ B ∩ C is ambiguous; the two groupings differ on A − C
 *   wo-expression         evaluate a three-set expression in roster notation (generate)
 *   indexed               ⋃ and ⋂ of a sequence of sliding windows, column by column
 *   try-indexed           |⋃ B_i| for bit strings of length i
 *   explain-ops           difference vs symmetric difference, and why a complement needs a universe
 *   recap                 the operations as connectives on membership, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { set, has, equal, union, inter, minus, sym, comp, range, product, texSet, X, evalSet, texX, regionX, rows, diffRows, atomCode } from './_sets-lib.js';

// ---------------------------------------------------------------- data (pure)

const relEq = (P, Q) => (equal(P, Q) ? '=' : '\\neq');
/** The Venn atom an element lives in: 'A&!B', 'A&B&!C', … */
const regionOf = (x, env, names) => names.map((n) => (has(env[n], x) ? n : `!${n}`)).join('&');

// the repository: A = users who starred it, B = users who forked it
const USERS = set(['Ana', 'Ben', 'Kai', 'Dev', 'Eli', 'Gus']);
const STAR = set(['Ana', 'Ben', 'Kai', 'Dev']);
const FORK = set(['Kai', 'Dev', 'Eli']);
const AB = ['A', 'B'];
const ENV = { A: STAR, B: FORK };
const CAP = inter(STAR, FORK);
const CUP = union(STAR, FORK);
const A_B = minus(STAR, FORK);
const B_A = minus(FORK, STAR);
const SYM = sym(STAR, FORK);
const NOT_A = comp(STAR, USERS);
const ABSENT = minus(USERS, STAR).find((u) => !has(FORK, u)); // in neither set
const LONE_A = [A_B[0]];
const LONE_B = [B_A[0]];

// infinite-ops: multiples on a window of ℕ
const MAXN = 36;
const M = (k) => range(0, MAXN).filter((n) => n % k === 0);
const M4 = M(4);
const M6 = M(6);
const M46 = inter(M4, M6);
const LCM = M46.find((n) => n > 0);
const ODDS = range(0, MAXN).filter((n) => n % 2 === 1);
const FILLS_N = equal(union(M(2), ODDS), range(0, MAXN));

// try-union-inter: open ports on two servers
const SRV1 = set([22, 80, 443, 3306]);
const SRV2 = set([22, 443, 8080]);
const PORT_OPS = [
  { id: 'a', op: 'inter', val: inter(SRV1, SRV2) },
  { id: 'b', op: 'union', val: union(SRV1, SRV2) },
  { id: 'c', op: 'minus', val: minus(SRV1, SRV2) },
  { id: 'd', op: 'sym', val: sym(SRV1, SRV2) },
];
const PORT_ANSWER = PORT_OPS.find((c) => c.op === 'union').id;

// complement: A = {n : n ≥ 10} inside ℕ and inside ℤ (a finite window is enough to read off the shape)
const atLeast10 = (n) => n >= 10;
const COMP_N = range(0, 40).filter((n) => !atLeast10(n));
const COMP_Z = range(-40, 40).filter((n) => !atLeast10(n));
const texUpTo = (xs) => `\\{${xs.slice(0, 3).join(', ')}, \\dots, ${xs.at(-1)}\\}`;
const texDownTo = (xs) => `\\{\\dots, -2, -1, 0, 1, \\dots, ${xs.at(-1)}\\}`;

// blanks-ops: digits
const DU = range(0, 9);
const DA = set([1, 2, 3, 5, 8]);
const DB = set([2, 4, 6, 8]);
// each operation with the slips students make as the other chips
const D_OPS = [
  { id: 'amb', lhs: 'A - B', val: minus(DA, DB), wrong: [minus(DB, DA), inter(DA, DB), sym(DA, DB)], hint: 'Start from $A$ and cross out everything that is also in $B$.' },
  { id: 'bma', lhs: 'B - A', val: minus(DB, DA), wrong: [minus(DA, DB), inter(DA, DB), comp(DA, DU)], hint: 'This time start from $B$.' },
  { id: 'sym', lhs: 'A \\oplus B', val: sym(DA, DB), wrong: [union(DA, DB), inter(DA, DB), minus(DA, DB)], hint: 'In exactly one of the two: $(A - B) \\cup (B - A)$.' },
  { id: 'bar', lhs: '\\overline{A}', val: comp(DA, DU), wrong: [minus(comp(DA, DU), [0]), comp(DB, DU), minus(DB, DA)], hint: 'Everything in $U$ that is not in $A$; remember $0 \\in U$.' },
].map((d, i) => {
  const answer = texSet(d.val);
  const others = d.wrong.map(texSet).filter((t, j, all) => t !== answer && all.indexOf(t) === j);
  const at = i % (others.length + 1);
  return { ...d, answer, chips: [...others.slice(0, at), answer, ...others.slice(at)] };
});
const D_CUP = union(DA, DB);

// three-sets: (A ∪ B) − C, every Venn atom holding one number
const ABC = ['A', 'B', 'C'];
const vA = X.v('A');
const vB = X.v('B');
const vC = X.v('C');
const T_ENV = { A: set([1, 2, 3, 4]), B: set([3, 4, 5, 6]), C: set([2, 4, 6, 7]) };
const T_U = range(1, 8);
const T_INNER = X.cup(vA, vB);
const T_EXPR = X.minus(T_INNER, vC);
const T_IN = evalSet(T_INNER, T_ENV, T_U);
const T_CUT = inter(T_IN, T_ENV.C);
const T_OUT = evalSet(T_EXPR, T_ENV, T_U);

// parentheses: (A ∪ B) ∩ C versus A ∪ (B ∩ C)
const P_LEFT = X.cap(X.cup(vA, vB), vC);
const P_RIGHT = X.cup(vA, X.cap(vB, vC));
const P_ROWS = rows(ABC);
const P_DIFF = diffRows(P_LEFT, P_RIGHT, ABC).map((i) => atomCode(P_ROWS[i], ABC));

// wo-expression
const W_U = range(1, 8);
const W_EXPRS = [
  X.cap(X.sym(vA, vB), vC),
  X.cap(vA, X.cup(vB, vC)),
  X.minus(vA, X.cap(vB, vC)),
  X.cup(X.bar(vA), X.cap(vB, vC)),
  X.cap(X.bar(X.cup(vA, vB)), vC),
  X.sym(X.cap(vA, vB), vC),
];
const W_FIXED = { U: W_U, env: { A: set([1, 2, 5, 6]), B: set([2, 3, 6, 7]), C: set([4, 5, 6, 7]) }, e: W_EXPRS[0] };

/** Every compound subexpression with its value, innermost first. */
function subSteps(e, env, U, out = []) {
  if (!e.a) return out;
  subSteps(e.a, env, U, out);
  if (e.b) subSteps(e.b, env, U, out);
  out.push({ tex: texX(e), val: evalSet(e, env, U) });
  return out;
}

function exprItem({ U, env, e }) {
  const val = evalSet(e, env, U);
  const st = subSteps(e, env, U);
  return {
    prompt: `Let $U = ${texSet(U)}$, $A = ${texSet(env.A)}$, $B = ${texSet(env.B)}$ and $C = ${texSet(env.C)}$. Write $${texX(e)}$ in roster notation, for example \`{1, 4}\`.`,
    answer: { type: 'set', value: val.map(String) },
    hints: ['Work from the inside out, one operation at a time, exactly as the parentheses say.', `Start with $${st[0].tex} = ${texSet(st[0].val)}$.`],
    solution: [
      'Inside out, one operation at a time:',
      st.map((x) => `- $${x.tex} = ${texSet(x.val)}$`).join('\n'),
      `So $${texX(e)} = ${texSet(val)}$.`,
    ],
  };
}

// indexed: sliding windows A_i = {i, …, i + 3}
const WIN = 4;
const NWIN = 4;
const WINS = range(1, NWIN).map((i) => range(i, i + WIN - 1));
const W_CUP = union(...WINS);
const W_CAP = inter(...WINS);
const COLS = range(W_CUP[0], W_CUP.at(-1));
const colX = (k) => 260 + 85 * (k - COLS[0]);
const rowY = (i) => 135 + 58 * (i - 1);
const CUP_Y = 395;
const CAP_Y = 460;

// try-indexed: B_i = bit strings of length i
const bitStrings = (i) => product(...Array.from({ length: i }, () => ['0', '1'])).map((t) => t.tuple.join(''));
const BS = range(1, 3).map(bitStrings);
const BS_CUP = union(...BS).length;
const BS_CAP = inter(...BS).length;
const BS_CHOICES = [
  { id: 'a', value: BS[2].length, why: `That is $|B_3|$ alone. The union also holds the shorter strings.` },
  { id: 'b', value: BS_CUP, why: `Right. Strings of different lengths are different, so the $B_i$ share nothing and the sizes add: $${BS.map((b) => b.length).join(' + ')} = ${BS_CUP}$.` },
  { id: 'c', value: BS_CAP, why: 'That is the size of the intersection: no string has two different lengths.' },
  { id: 'd', value: BS.length * 2, why: '$B_i$ has $2^i$ strings, not $2i$.' },
];
const BS_ANSWER = BS_CHOICES.find((c) => c.value === BS_CUP).id;

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 32, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 30, anchor: [0, 0.5], visible: false, ...o });
const RX = 715; // right column center
const card = (s, body) => s.defCard({ x: RX, y: 150, width: 370, title: false, body, visible: false });

/** The repository Venn diagram (A starred, B forked), with its captions; users placed unless `shown` is false. */
function repoVenn(s, { shown = true } = {}) {
  const v = s.venn({ x: 275, y: 330, sets: AB, r: 110, visible: shown });
  const capA = s.text('$A$: starred the repo', { x: 275, y: 88, size: 30, color: C.blue, visible: shown });
  const capB = s.text('$B$: forked the repo', { x: 275, y: 132, size: 30, color: C.red, visible: shown });
  const els = {};
  if (shown) for (const u of USERS) els[u] = v.element(regionOf(u, ENV, AB), u);
  return { v, capA, capB, els };
}

/** A recap line, hidden. */
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'set-operations',
  title: 'Set operations',
  goals: [
    'Compute unions, intersections, differences, complements and symmetric differences, for finite and infinite sets',
    'Shade the result of an operation, or of a combination of operations, on a Venn diagram',
    'Evaluate expressions in several sets from the inside out, with parentheses',
    'Read and compute unions and intersections of a sequence of sets',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'intersection',
      title: 'Intersection',
      scene(s) {
        const venn = repoVenn(s, { shown: false });
        const def = card(s, 'The **intersection** $A \\cap B$ is the set of elements in $A$ **and** in $B$.');
        const builder = tc(s, '\\{x : x \\in A \\text{ and } x \\in B\\}', RX, 270, { size: 30 });
        const rost = tc(s, `A \\cap B = ${texSet(CAP)}`, RX, 330, { color: C.blue });
        const disj = tc(s, `${texSet(LONE_A)} \\cap ${texSet(LONE_B)} ${relEq(inter(LONE_A, LONE_B), [])} \\emptyset`, RX, 425, { size: 30 });
        const disjNote = s.text('disjoint: nothing in common', { x: RX, y: 478, size: 30, color: C.muted, visible: false });
        return { ...venn, def, builder, rost, disj, disjNote };
      },
      steps: [
        {
          say: 'Two sets from a code repository: the users who starred it form $A${A}, and the users who forked it form $B${B}.',
          do: async (s, o) => {
            await s.all(o.v.fadeIn({ shift: [0, 0] }), o.capA.fadeIn(), o.capB.fadeIn());
            await s.stagger(USERS.map((u) => () => (o.els[u] = o.v.element(regionOf(u, ENV, AB), u))), 160);
          },
        },
        {
          say: 'Who did both? The users in the overlap. That region is the intersection, $A \\cap B${A intersect B}: the elements in $A${A} and in $B${B}.',
          do: async (s, o) => {
            await o.v.shade('A&B', { color: 'blue' });
            await o.def.reveal();
          },
        },
        {
          say: 'Here that is Dev and Kai. In set-builder form, the word “and” in the rule is exactly the intersection.',
          do: async (s, o) => {
            await o.builder.write();
            await o.rost.write();
          },
        },
        {
          say: 'Two sets with nothing in common, so an empty intersection, are called disjoint.',
          do: async (s, o) => {
            await o.disj.write();
            await o.disjNote.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'union',
      title: 'Union',
      scene(s) {
        const venn = repoVenn(s);
        const def = card(s, 'The **union** $A \\cup B$ is the set of elements in $A$ **or** in $B$, or in both.');
        const lhs = tc(s, 'A \\cup B =', RX, 265, { color: C.blue });
        const rost = tc(s, texSet(CUP), RX, 315, { size: 30, color: C.blue });
        const count = tc(s, `|A| + |B| = ${STAR.length + FORK.length}, \\quad |A \\cup B| = ${CUP.length}`, RX, 390, { size: 30 });
        const code = s.code('A | B   # union\nA & B   # intersect', { lang: 'plain', x: RX, y: 482, size: 30, visible: false });
        return { ...venn, def, lhs, rost, count, code };
      },
      steps: [
        {
          say: 'Now everyone who starred or forked: both circles, overlap included. That is the union, $A \\cup B${A union B}.',
          do: async (s, o) => {
            await o.v.shade('A|B', { color: 'blue' });
            await o.def.reveal();
          },
        },
        {
          say: 'The “or” is inclusive: Dev and Kai did both, and they are in. They are listed once, because a set has no repeats.',
          do: async (s, o) => {
            await s.all(o.lhs.write(), o.rost.write());
            await s.all(...CAP.map((u) => s.ring(o.els[u], { color: 'green' })));
          },
        },
        {
          say: 'So count with care. $|A| + |B|${The size of A plus the size of B} is seven, but the union has only five elements: the overlap was counted twice.',
          do: async (s, o) => {
            await o.count.write();
            await o.v.shade('A&B', { color: 'yellow' });
          },
        },
        {
          say: 'Python writes these operations with the bitwise symbols: a bar for union and an ampersand for intersection.',
          do: (s, o) => o.code.fadeIn(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'infinite-ops',
      title: 'Operations on infinite sets',
      scene(s) {
        const def = tc(s, 'M_k = \\{n \\in \\mathbb{N} : n \\text{ is a multiple of } k\\}', 480, 75, { size: 34 });
        const ys = [175, 280, 385];
        const lines = ys.map((y) => s.numberLine({ x: 565, y, width: 620, range: [0, MAXN], ticks: 2, labels: 6, size: 30, visible: false }));
        const labels = [
          tl(s, 'M_4', 50, ys[0], { size: 34, color: C.blue }),
          tl(s, 'M_6', 50, ys[1], { size: 34, color: C.red }),
          tl(s, 'M_4 \\cap M_6', 50, ys[2], { size: 32, color: C.green }),
        ];
        const result = tc(s, `M_4 \\cap M_6 ${relEq(M46, M(LCM))} M_{${LCM}}`, 480, 475, { size: 38, color: C.green });
        const all = tc(s, `M_2 \\cup \\{n \\in \\mathbb{N} : n \\text{ is odd}\\} ${FILLS_N ? '=' : '\\neq'} \\mathbb{N}`, 480, 535, { size: 32 });
        return { def, lines, labels, result, all };
      },
      steps: [
        {
          say: 'Operations work on infinite sets too. Let $M_k${M k} be the natural numbers that are multiples of $k${k}. Here are the multiples of four.',
          do: async (s, o) => {
            await o.def.write();
            await s.all(o.lines[0].fadeIn({ shift: [0, 0] }), o.labels[0].fadeIn());
            await s.stagger(M4.map((n) => () => o.lines[0].point(n, { color: 'blue' })), 90);
          },
        },
        {
          say: 'Below them, the multiples of six: zero, six, twelve, and on forever.',
          do: async (s, o) => {
            await s.all(o.lines[1].fadeIn({ shift: [0, 0] }), o.labels[1].fadeIn());
            await s.stagger(M6.map((n) => () => o.lines[1].point(n, { color: 'red' })), 110);
          },
        },
        {
          say: 'Their intersection keeps the numbers on both lines: zero, twelve, twenty-four, and so on. That is $M_{12}${M twelve}, the multiples of twelve.',
          do: async (s, o) => {
            await s.all(o.lines[2].fadeIn({ shift: [0, 0] }), o.labels[2].fadeIn());
            await s.stagger(M46.map((n) => () => o.lines[2].point(n, { color: 'green', r: 11 })), 250);
            await o.result.write();
          },
        },
        {
          say: 'Unions can fill everything: the even naturals together with the odd naturals make up all of $\\mathbb{N}${N}.',
          do: (s, o) => o.all.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-union-inter',
      kind: 'try',
      title: 'At least one server',
      say: 'Your turn. Translate the English into an operation first, then compute.',
      prompt: `Server 1 has the ports $S_1 = ${texSet(SRV1)}$ open, server 2 has $S_2 = ${texSet(SRV2)}$. Which set holds the ports open on **at least one** of the servers?`,
      answer: { type: 'choice', value: PORT_ANSWER },
      choices: PORT_OPS.map((c) => ({
        id: c.id,
        label: `$${texSet(c.val)}$`,
        why: {
          inter: 'That is $S_1 \\cap S_2$, the ports open on **both** servers. “At least one” allows either.',
          union: 'Right: “at least one” is the inclusive or, so this is $S_1 \\cup S_2$, every port open anywhere, each listed once.',
          minus: 'That is $S_1 - S_2$: open on server 1 but not on server 2. It misses the ports only server 2 opens.',
          sym: 'That is $S_1 \\oplus S_2$, open on exactly one server. Ports open on both also count as open on at least one.',
        }[c.op],
      })),
      hint: '“At least one” is “or”, and in mathematics “or” is inclusive.',
      solution: [
        '“Open on server 1 or on server 2 (or both)” is the union.',
        `$S_1 \\cup S_2 = ${texSet(union(SRV1, SRV2))}$: every port from either list, with $22$ and $443$ written once.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'difference',
      title: 'Set difference',
      scene(s) {
        const venn = repoVenn(s);
        const def = card(s, 'The **difference** $A - B$ is the set of elements in $A$ that are **not** in $B$.');
        const r1 = tc(s, `A - B = ${texSet(A_B)}`, RX, 270, { color: C.blue });
        const r2 = tc(s, `B - A = ${texSet(B_A)}`, RX, 330, { color: C.red });
        const r3 = tc(s, `A - B ${relEq(A_B, B_A)} B - A`, RX, 395, { color: C.yellow });
        const r4 = tc(s, `A - ${texSet([ABSENT])} ${relEq(minus(STAR, [ABSENT]), STAR)} A`, RX, 470, { size: 30 });
        return { ...venn, def, r1, r2, r3, r4 };
      },
      steps: [
        {
          say: 'The difference $A - B${A minus B} keeps what is in $A${A} but not in $B${B}: the users who starred the repo but never forked it.',
          do: async (s, o) => {
            await o.v.shade('A-B', { color: 'blue' });
            await o.def.reveal();
            await o.r1.write();
          },
        },
        {
          say: 'Order matters. $B - A${B minus A} is the users who forked without starring, a different set.',
          do: async (s, o) => {
            await o.v.clearShade();
            await o.v.shade('B-A', { color: 'red' });
            await o.r2.write();
            await o.r3.fadeIn();
          },
        },
        {
          say: 'Taking away something that was never there changes nothing. Gus is not in $A${A}, so removing him leaves $A${A} as it was.',
          do: async (s, o) => {
            await s.ring(o.els[ABSENT], { color: 'yellow' });
            await o.r4.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'symmetric-difference',
      title: 'Symmetric difference',
      scene(s) {
        const venn = repoVenn(s);
        const def = card(s, 'The **symmetric difference** $A \\oplus B$ is the set of elements in exactly one of $A$ and $B$.');
        const r1 = tc(s, `A \\oplus B = ${texSet(SYM)}`, RX, 292, { color: C.blue });
        const r2 = tc(s, `${relEq(SYM, union(A_B, B_A))} (A - B) \\cup (B - A)`, RX, 352);
        const r3 = tc(s, `${relEq(SYM, minus(CUP, CAP))} (A \\cup B) - (A \\cap B)`, RX, 412);
        const r4 = tc(s, `A \\oplus B ${relEq(SYM, sym(FORK, STAR))} B \\oplus A`, RX, 478, { size: 30, color: C.green });
        return { ...venn, def, r1, r2, r3, r4 };
      },
      steps: [
        {
          say: 'The symmetric difference $A \\oplus B${A symmetric difference B} holds the elements in exactly one of the two sets: starred or forked, but not both.',
          do: async (s, o) => {
            await o.v.shade('A^B', { color: 'blue' });
            await o.def.reveal();
            await o.r1.write();
          },
        },
        {
          say: 'It is the two differences glued together: $A - B${A minus B}, union $B - A${B minus A}.',
          do: async (s, o) => {
            await o.v.clearShade();
            await o.v.shade('A-B', { color: 'blue' });
            await o.v.shade('B-A', { color: 'blue' });
            await o.r2.write();
          },
        },
        {
          say: 'Or start from the union and cut out the overlap. The symbol is borrowed from exclusive or: an element is in the result when it is in one set or the other, but not both.',
          do: async (s, o) => {
            await o.v.shade('A|B', { color: 'blue' });
            await o.v.unshade('A&B');
            await o.r3.write();
          },
        },
        {
          say: 'Unlike plain difference, order does not matter here, so $A \\oplus B = B \\oplus A${A symmetric difference B equals B symmetric difference A}.',
          do: (s, o) => o.r4.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'complement',
      title: 'Complement and the universe',
      scene(s) {
        const venn = repoVenn(s);
        const def = card(s, 'The **complement** $\\overline{A}$ is the set of elements of $U$ that are **not** in $A$.');
        const r1 = tc(s, `\\overline{A} = ${texSet(NOT_A)}`, RX, 280, { color: C.blue });
        const r2 = tc(s, `\\overline{A} ${relEq(NOT_A, minus(USERS, STAR))} U - A`, RX, 345);
        const n1 = tc(s, 'A = \\{n : n \\ge 10\\}', 480, 120, { size: 40 });
        const n2 = tc(s, `U = \\mathbb{N}: \\quad \\overline{A} = ${texUpTo(COMP_N)}`, 480, 235, { size: 38, color: C.blue });
        const n3 = tc(s, `U = \\mathbb{Z}: \\quad \\overline{A} = ${texDownTo(COMP_Z)}`, 480, 335, { size: 38, color: C.red });
        const n4 = s.text('Fix the universe before you take a complement.', { x: 480, y: 450, size: 32, color: C.green, visible: false });
        return { ...venn, def, r1, r2, n1, n2, n3, n4 };
      },
      steps: [
        {
          say: 'The complement of $A${A}, written $\\overline{A}${A bar}, is everything in the universe that is not in $A${A}: here, the users who never starred the repo.',
          do: async (s, o) => {
            await o.v.shade('!A', { color: 'blue' });
            await o.def.reveal();
            await o.r1.write();
          },
        },
        {
          say: 'So the complement is the difference $U - A${U minus A}, and it only makes sense once $U${U} is fixed.',
          do: async (s, o) => {
            await o.r2.write();
            await o.v.outline('U', 'yellow');
          },
        },
        {
          say: 'Change the universe, and the complement changes. Let $A${A} be the numbers from ten up: inside $\\mathbb{N}${N}, its complement is zero through nine.',
          do: async (s, o) => {
            await s.all(...[o.v, o.capA, o.capB, o.def, o.r1, o.r2].map((m) => m.fadeOut()));
            await o.n1.write();
            await o.n2.write();
          },
        },
        {
          say: 'Inside $\\mathbb{Z}${Z}, the same $A${A} has a complement that also holds every negative number.',
          do: async (s, o) => {
            await o.n3.write();
            await o.n4.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-ops',
      kind: 'blanks',
      title: 'Compute the operations',
      say: 'Your turn. Use the definitions one at a time, and keep the universe in mind for the complement.',
      prompt: `Let $U = ${texSet(DU)}$, $A = ${texSet(DA)}$ and $B = ${texSet(DB)}$. Pick each set, then type the size of the union.`,
      lines: [
        ...D_OPS.map((d) => [`${d.lhs} = `, { id: d.id, chips: d.chips, answer: d.answer, hint: d.hint }]),
        ['|A \\cup B| = ', { id: 'cup', answer: { type: 'number', value: String(D_CUP.length) }, hint: 'List $A \\cup B$ first; elements in both count once.' }],
      ],
      solution: [
        ...D_OPS.map((d) => `$${d.lhs} = ${d.answer}$. ${d.hint}`),
        `$A \\cup B = ${texSet(D_CUP)}$, so $|A \\cup B| = ${D_CUP.length}$ (not $${DA.length} + ${DB.length}$: the shared elements count once).`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'three-sets',
      title: 'Combining operations',
      scene(s) {
        const v = s.venn({ x: 275, y: 320, sets: ABC, r: 105, visible: false });
        const expr = tc(s, texX(T_EXPR), RX, 100, { size: 40 });
        const defs = ABC.map((n, i) => tl(s, `${n} = ${texSet(T_ENV[n])}`, 520, 175 + 45 * i, { color: [C.blue, C.red, C.teal][i] }));
        const inner = tl(s, `${texX(T_INNER)} = ${texSet(T_IN)}`, 520, 345, { color: C.blue });
        const cut = tl(s, `${texX(X.cap(T_INNER, vC))} = ${texSet(T_CUT)}`, 520, 405, { color: C.yellow });
        const out = tl(s, `${texX(T_EXPR)} = ${texSet(T_OUT)}`, 520, 480, { size: 32, color: C.green });
        return { v, expr, defs, inner, cut, out };
      },
      steps: [
        {
          say: 'With three sets the Venn diagram has eight regions, and here each region holds one number. To find $(A \\cup B) - C${A union B, minus C}, work from the inside out.',
          do: async (s, o) => {
            await s.all(o.v.fadeIn({ shift: [0, 0] }), o.expr.write());
            await s.all(
              s.stagger(T_U.map((n) => () => o.v.element(regionOf(n, T_ENV, ABC), String(n))), 120),
              s.stagger(o.defs.map((m) => () => m.fadeIn()), 250),
            );
          },
        },
        {
          say: 'Parentheses first: $A \\cup B${A union B} is everything in the two top circles, one through six.',
          do: async (s, o) => {
            await o.v.shade(regionX(T_INNER), { color: 'blue' });
            await o.inner.write();
          },
        },
        {
          say: 'Now take away whatever is also in $C${C}: two, four and six sit in both, so they go.',
          do: async (s, o) => {
            await o.v.shade(`${regionX(T_INNER)}&C`, { color: 'yellow' });
            await o.cut.write();
          },
        },
        {
          say: 'What is left is one, three and five. Each operation in the expression became one shading step.',
          do: async (s, o) => {
            await o.v.unshade(`${regionX(T_INNER)}&C`);
            await o.v.shade(regionX(T_EXPR), { color: 'green' });
            await o.out.write();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'parentheses',
      title: 'The trap: parentheses matter',
      scene(s) {
        const bare = tc(s, 'A \\cup B \\cap C', 400, 75, { size: 44 });
        const stamp = s.stamp('ambiguous', { x: 640, y: 75, color: 'yellow', size: 32 });
        const vl = s.venn({ x: 250, y: 300, sets: ABC, r: 72, visible: false });
        const vr = s.venn({ x: 710, y: 300, sets: ABC, r: 72, visible: false });
        const capL = tc(s, texX(P_LEFT), 250, 500, { size: 34, color: C.blue });
        const capR = tc(s, texX(P_RIGHT), 710, 500, { size: 34, color: C.teal });
        const neq = tc(s, P_DIFF.length ? '\\neq' : '=', 480, 300, { size: 56, color: C.red });
        return { bare, stamp, vl, vr, capL, capR, neq };
      },
      steps: [
        {
          say: 'Here is the trap. Set operations have no agreed order of precedence, so $A \\cup B \\cap C${A union B intersect C}, with no parentheses, does not name one set.',
          do: async (s, o) => {
            await o.bare.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'Group it one way, $(A \\cup B) \\cap C${A union B, then intersect C}: only the part of the union that lies inside $C${C}.',
          do: async (s, o) => {
            await s.all(o.vl.fadeIn({ shift: [0, 0] }), o.capL.write());
            await o.vl.shade(regionX(P_LEFT), { color: 'blue' });
          },
        },
        {
          say: 'Group it the other way, $A \\cup (B \\cap C)${A, union B intersect C}: all of $A${A}, plus the part of $B${B} inside $C${C}.',
          do: async (s, o) => {
            await s.all(o.vr.fadeIn({ shift: [0, 0] }), o.capR.write());
            await o.vr.shade(regionX(P_RIGHT), { color: 'teal' });
          },
        },
        {
          say: 'They differ on anything in $A${A} but outside $C${C}: such an element is in the second set and not in the first. So always write the parentheses.',
          do: async (s, o) => {
            await s.all(o.vl.element(P_DIFF, 'x', { color: 'yellow' }), o.vr.element(P_DIFF, 'x', { color: 'yellow' }));
            await o.neq.fadeIn({ shift: [0, 0] });
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-expression',
      kind: 'workout',
      title: 'Evaluate an expression',
      say: 'Grab paper. Evaluate this from the inside out, one operation at a time.',
      ...exprItem(W_FIXED),
      generate(rand) {
        const pick = () => set(rand.shuffle(W_U).slice(0, rand.int(3, 5)));
        for (let tries = 0; tries < 300; tries++) {
          const env = { A: pick(), B: pick(), C: pick() };
          const e = rand.pick(W_EXPRS);
          const val = evalSet(e, env, W_U);
          const sets = Object.values(env);
          if (!val.length || val.length === W_U.length || sets.some((S) => equal(S, val))) continue;
          if (equal(env.A, env.B) || equal(env.A, env.C) || equal(env.B, env.C)) continue;
          return exprItem({ U: W_U, env, e });
        }
        return exprItem(W_FIXED);
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'indexed',
      title: 'Unions and intersections of many sets',
      scene(s) {
        const def = tc(s, `A_i = \\{i, i + 1, \\dots, i + ${WIN - 1}\\}`, 480, 68, { size: 34 });
        const cell = (k, y, color, fill) => ({
          box: s.rect(colX(k) - 30, y - 22, 60, 44, { radius: 8, color, width: 2.5, fill, visible: false }),
          num: tc(s, String(k), colX(k), y, { size: 30, color }),
        });
        const ghosts = (y) => COLS.map((k) => s.rect(colX(k) - 30, y - 22, 60, 44, { radius: 8, color: C.line, width: 1.5, visible: false }));
        const rowsW = WINS.map((W, idx) => ({
          label: tc(s, `A_${idx + 1}`, 140, rowY(idx + 1), { size: 34, color: C.blue }),
          ghosts: ghosts(rowY(idx + 1)),
          cells: W.map((k) => cell(k, rowY(idx + 1), C.blue, FILL.blue)),
        }));
        const rule = s.line(100, 352, 820, 352, { color: C.line, width: 2, visible: false });
        const cupRow = {
          label: tc(s, `\\textstyle\\bigcup_{i=1}^{${NWIN}} A_i`, 140, CUP_Y, { size: 32, color: C.green }),
          ghosts: ghosts(CUP_Y),
          cells: W_CUP.map((k) => cell(k, CUP_Y, C.green, FILL.green)),
        };
        const capRow = {
          label: tc(s, `\\textstyle\\bigcap_{i=1}^{${NWIN}} A_i`, 140, CAP_Y, { size: 32, color: C.orange }),
          ghosts: ghosts(CAP_Y),
          cells: W_CAP.map((k) => cell(k, CAP_Y, C.orange, FILL.orange)),
        };
        const result = tc(s, `\\textstyle\\bigcup_{i=1}^{${NWIN}} A_i = ${texSet(W_CUP)}, \\qquad \\bigcap_{i=1}^{${NWIN}} A_i = ${texSet(W_CAP)}`, 480, 535, { size: 32 });
        return { def, rowsW, rule, cupRow, capRow, result };
      },
      steps: [
        {
          say: 'Sometimes you combine a whole sequence of sets. Here $A_i${A i} is a window of four consecutive numbers starting at $i${i}, like a buffer sliding along a stream of packets.',
          do: async (s, o) => {
            await o.def.write();
            await s.stagger(
              o.rowsW.map((r) => () => s.all(r.label.fadeIn(), ...r.ghosts.map((g) => g.fadeIn({ shift: [0, 0] })), ...r.cells.flatMap((c) => [c.box.fadeIn({ shift: [0, 0] }), c.num.fadeIn({ shift: [0, 0] })]))),
              350,
            );
          },
        },
        {
          say: 'The big union, $\\bigcup_{i=1}^{4} A_i${the union of A i for i from one to four}, collects every number that appears in at least one window.',
          do: async (s, o) => {
            await s.all(o.rule.fadeIn(), o.cupRow.label.fadeIn(), ...o.cupRow.ghosts.map((g) => g.fadeIn({ shift: [0, 0] })));
            await s.stagger(o.cupRow.cells.map((c) => () => s.all(c.box.fadeIn({ shift: [0, -12] }), c.num.fadeIn({ shift: [0, -12] }))), 150);
          },
        },
        {
          say: 'The big intersection keeps only the numbers that appear in every window. Only one column is full: the number four.',
          do: async (s, o) => {
            await s.all(o.capRow.label.fadeIn(), ...o.capRow.ghosts.map((g) => g.fadeIn({ shift: [0, 0] })));
            await s.all(
              ...W_CAP.map((k) => s.ring({ x: colX(k) - 36, y: rowY(1) - 28, w: 72, h: rowY(NWIN) - rowY(1) + 56 }, { color: 'yellow', shape: 'box' })),
            );
            await s.all(...o.capRow.cells.map((c) => s.all(c.box.fadeIn({ shift: [0, -12] }), c.num.fadeIn({ shift: [0, -12] }))));
          },
        },
        {
          say: 'So the union is one through seven, and the intersection is just four. In general, $x${x} is in the big union when it is in some $A_i${A i}, and in the big intersection when it is in all of them.',
          do: (s, o) => o.result.write(),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'try-indexed',
      kind: 'try',
      title: 'A union of string sets',
      say: 'One more. Think about what the sets have in common before you add anything.',
      prompt: `For $i \\ge 1$, let $B_i$ be the set of bit strings of length exactly $i$, so $B_1 = \\{${BS[0].join(', ')}\\}$ and $B_2 = \\{${BS[1].join(', ')}\\}$. How many elements does $\\bigcup_{i=1}^{3} B_i$ have?`,
      answer: { type: 'choice', value: BS_ANSWER },
      choices: BS_CHOICES.map((c) => ({ id: c.id, label: `$${c.value}$`, why: c.why })),
      hint: 'Can one string belong to two different $B_i$? Then the union is just all of them put side by side.',
      solution: [
        `$|B_i| = 2^i$: $|B_1| = ${BS[0].length}$, $|B_2| = ${BS[1].length}$, $|B_3| = ${BS[2].length}$.`,
        `No string has two lengths, so the sets are disjoint and $\\left|\\bigcup_{i=1}^{3} B_i\\right| = ${BS.map((b) => b.length).join(' + ')} = ${BS_CUP}$.`,
        `For the same reason $\\bigcap_{i=1}^{3} B_i = \\emptyset$.`,
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-ops',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain two of these operations back in your own words.',
      prompt: 'How do $A - B$ and $A \\oplus B$ differ? And why does the complement $\\overline{A}$ need a universal set when union, intersection and difference do not?',
      points: [
        '$A - B$ keeps the elements of $A$ that are not in $B$; $B - A$ is usually a different set, so order matters.',
        '$A \\oplus B$ keeps the elements in exactly one of the two sets: $(A - B) \\cup (B - A)$, and $A \\oplus B = B \\oplus A$.',
        'Union, intersection and difference only look at elements of $A$ and $B$, so their results live inside $A \\cup B$.',
        '$\\overline{A} = U - A$ collects everything *not* in $A$, which only names a set once $U$ is fixed; a different $U$ gives a different complement.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $A \\cap B$: in both. $A \\cup B$: in at least one. $A - B$: in $A$ and not in $B$.', 100),
          recapItem(s, '• $A \\oplus B$: in exactly one. $\\overline{A} = U - A$ needs a fixed universe.', 195),
          recapItem(s, '• Evaluate inside out, one shading per operation, and always write the parentheses.', 290),
          recapItem(s, '• $\\bigcup_{i} A_i$: in at least one $A_i$. $\\bigcap_{i} A_i$: in every $A_i$.', 385),
          recapItem(s, 'Next: set identities, and how to prove them.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Intersection means in both, union means in at least one, and $A - B${A minus B} means in $A${A} but not in $B${B}.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The symmetric difference keeps what is in exactly one set, and a complement needs a fixed universe.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Combined expressions are evaluated from the inside out, and the parentheses are never optional.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A big union asks for at least one set of the sequence, and a big intersection asks for every one.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: set identities, and how to prove them.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
