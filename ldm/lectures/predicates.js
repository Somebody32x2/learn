/**
 * Lecture 5 · Predicates and quantifiers (ldm/PLAN.md). CSE 2400 schedule: Sep 1.
 *
 * Running example: the five accounts on a small server (A = admin, S = two-step login on, D = can delete the
 * database), shown as a predicate table that fills column by column; every truth value, witness and
 * counterexample comes from the formulas in `_predicate-lib.js`.
 *
 * Beats:
 *   open-sentence        "x is a power of 2" has a hole; plugging values gives T / F; the definition; two variables
 *   domains              the domain, a predicate over a finite domain is a column of T / F; reading one cell
 *   forall               ∀x S(x) = an "and" down the column; Ben is a counterexample
 *   exists               ∃x A(x) = an "or" down the column; Ava is a witness
 *   try-proposition      (try) which of four sentences is a proposition
 *   examples             ∀n (2^n > n^2) dies at n = 2; ∃n (n^2 = n + 12) lives at n = 4
 *   arbitrary-element    ∀ true / ∃ false need an argument about every element; the 2 × 2 "what it takes" table
 *   blanks-witness       (blanks) decide four statements over the positive integers, give witness / counterexample
 *   compound-quantified  ∃x (A ∧ ¬S) and ∀x (A → S) evaluated with a body column
 *   translate-patterns   the traps ∀(A ∧ S) and ∃(A → ¬S) on the same table; every ↔ →, some ↔ ∧
 *   none-only            "only" puts its condition after the arrow; "no" as ∀(… → ¬…) or ¬∃(… ∧ …)
 *   try-translate        (try) "only reviewed pull requests were merged"
 *   scope                ∀x P(x) ∧ Q(x) vs ∀x (P(x) ∧ Q(x)); a bound variable is a placeholder
 *   wo-table             (workout, generated) which quantified statements hold for a predicate table
 *   cp-quantifiers       (explain) why → under ∀ and ∧ under ∃; what it takes to show each kind false / true
 *   recap                recap
 */
import { C } from '../../lectern/src/core/stage.js';
import { TT, FF, tv, atom, neg, and, imp, or, forall, exists, named, envAt, witnesses, counterexamples, tableTex, pickK, differOver, grid, recapLine } from './_predicate-lib.js';

// ---------------------------------------------------------------- data (pure)

const expect = (ok, what) => {
  if (!ok) throw new Error(`predicates.js: data no longer matches the narration (${what})`);
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const bits = (str) => [...str].map((c) => c === '1');

// open-sentence
const isPow2 = (n) => n > 0 && (n & (n - 1)) === 0;
const sqLess = (x, y) => x * x < y;
expect(isPow2(8) && !isPow2(12), 'P(8) true, P(12) false');
expect(sqLess(3, 10) && !sqLess(4, 10), 'C(3, 10) true, C(4, 10) false');
const LOG8 = Math.log2(8);
const LO12 = Math.floor(Math.log2(12));
expect(2 ** LOG8 === 8 && 2 ** LO12 < 12 && 12 < 2 ** (LO12 + 1), '8 = 2^3; 2^3 < 12 < 2^4');

// the running table: five accounts
const USERS = ['Ava', 'Ben', 'Cole', 'Dana', 'Eli'];
const ACC = named(USERS, { A: bits('10010'), S: bits('10111'), D: bits('10000') });
const A = atom('A(x)', 'A');
const S = atom('S(x)', 'S');
const D = atom('D(x)', 'D');
const BEN = USERS.indexOf('Ben');
const DANA = USERS.indexOf('Dana');
const AVA = USERS.indexOf('Ava');

const ALL_S = forall('x', S);
const SOME_A = exists('x', A);
expect(!ALL_S.ev(ACC) && counterexamples(S, ACC).join() === String(BEN), '∀x S(x) fails only at Ben');
expect(!ACC.val.A[BEN], 'A(Ben) is false');
expect(SOME_A.ev(ACC) && witnesses(A, ACC).join() === [AVA, DANA].join(), '∃x A(x): witnesses Ava and Dana');

const ADMIN_OFF = and(A, neg(S));
const ADMIN_ON = imp(A, S);
expect(!exists('x', ADMIN_OFF).ev(ACC) && forall('x', ADMIN_ON).ev(ACC), '∃x (A ∧ ¬S) false, ∀x (A → S) true');
const WRONG_ALL = and(A, S);
const WRONG_SOME = imp(A, neg(S));
expect(!forall('x', WRONG_ALL).ev(ACC) && counterexamples(WRONG_ALL, ACC)[0] === BEN, '∀x (A ∧ S) fails first at Ben');
expect(exists('x', WRONG_SOME).ev(ACC), '∃x (A → ¬S) is true');
const NON_ADMINS = USERS.map((_, e) => e).filter((e) => !ACC.val.A[e]);
expect(witnesses(WRONG_SOME, ACC).join() === NON_ADMINS.join(), '∃x (A → ¬S): exactly the non-admins are witnesses');

const ONLY = forall('x', imp(D, A));
const ONLY_REV = forall('x', imp(A, D));
expect(ONLY.ev(ACC) && !ONLY_REV.ev(ACC) && counterexamples(imp(A, D), ACC).join() === String(DANA), 'only: ∀(D → A) true, ∀(A → D) fails at Dana');
const NO_1 = forall('x', imp(neg(S), neg(A)));
const NO_2 = neg(exists('x', and(neg(S), A)));
expect(differOver(NO_1, NO_2, ['S', 'A']) === null && NO_1.ev(ACC), 'the two forms of "no" agree');

// examples
const TILES = range(1, 6).map((n) => ({ n, a: 2 ** n, b: n * n, ok: 2 ** n > n * n }));
const FIRST_BAD = range(1, 100).find((n) => !(2 ** n > n * n));
expect(FIRST_BAD === 2 && TILES.slice(4).every((t) => t.ok), '2^n > n^2 first fails at 2 and holds from 5 on');
const WIT12 = range(1, 100).filter((n) => n * n === n + 12);
expect(WIT12.join() === '4', 'n^2 = n + 12 has the witness 4');
expect(range(1, 1000).every((n) => n * n >= n) && !range(1, 1000).some((n) => n * n < n), 'n^2 ≥ n on a range');

// blanks-witness
const isPrime = (n) => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d !== 0);
const EULER = range(1, 100).find((n) => !isPrime(n * n + n + 41));
const EULER_VAL = EULER * EULER + EULER + 41;
const EULER_F = range(2, EULER_VAL).find((d) => EULER_VAL % d === 0);
const WIT14 = range(1, 1000).filter((n) => n * n === 5 * n + 14);
expect(WIT14.length === 1, 'n^2 = 5n + 14 has one positive solution');
const ROOT14 = 5 - WIT14[0]; // the other root of n^2 - 5n - 14 (roots add to 5)
expect(WIT14[0] * ROOT14 === -14 && ROOT14 < 1, 'n^2 - 5n - 14 = (n - 7)(n + 2)');
const EULER_SMALL = [1, 2, 3].map((n) => n * n + n + 41);
expect(EULER_SMALL.every(isPrime) && range(1, EULER - 1).every((n) => isPrime(n * n + n + 41)), 'n^2 + n + 41 prime below the counterexample');
const ALL_2N = range(1, 1000).every((n) => n * n >= 2 * n - 1);
const SOME_3 = range(1, 1000).some((n) => (n * n + 1) % 3 === 0);
expect(ALL_2N && !SOME_3, 'n^2 ≥ 2n − 1 holds; 3 never divides n^2 + 1');
expect([0, 1, 2].map((r) => (r * r + 1) % 3).join() === '1,2,2', 'n^2 + 1 leaves 1, 2, 2 for n = 3k, 3k + 1, 3k + 2');

// try-proposition
expect(!range(-50, 50).some((x) => x * x === 2) && 12 % 3 === 0 && 12 % 5 !== 0, 'try-proposition facts');

// try-translate: pull requests, M = merged, R = reviewed
const M = atom('M(x)', 'M');
const R = atom('R(x)', 'R');
const TR = { a: forall('x', imp(M, R)), b: forall('x', imp(R, M)), c: forall('x', and(M, R)), d: exists('x', and(M, R)) };
expect(['b', 'c', 'd'].every((k) => differOver(TR.a, TR[k], ['M', 'R']) !== null), 'translation distractors differ from the key');

// wo-table: services, P = passes its tests, R = reviewed
const SERVICES = ['auth', 'billing', 'search', 'cart', 'mail', 'gateway', 'logs', 'media'];
const Pt = atom('P(x)', 'P');
const Rv = atom('R(x)', 'R');
const WO_STATEMENTS = [
  forall('x', Pt),
  exists('x', neg(Rv)),
  forall('x', imp(Rv, Pt)),
  exists('x', and(Pt, neg(Rv))),
  forall('x', or(Pt, Rv)),
  exists('x', and(neg(Pt), Rv)),
  forall('x', imp(Pt, Rv)),
  exists('x', imp(Rv, neg(Pt))),
];
const IDS = ['a', 'b', 'c', 'd'];

function verdictMd(st, I, id) {
  const body = st.args[0];
  const at = (e) => `$\\text{${I.names[e]}}$ (there $P = ${tv(I.val.P[e])}$, $R = ${tv(I.val.R[e])}$, so the body is $${tv(body.ev(envAt(I, e)))}$)`;
  if (st.op === 'all') return st.ev(I) ? `**true**: column (${id}) is $\\mathrm{T}$ in every row.` : `**false**: counterexample ${at(counterexamples(body, I)[0])}.`;
  return st.ev(I) ? `**true**: witness ${at(witnesses(body, I)[0])}.` : `**false**: column (${id}) is $\\mathrm{F}$ in every row, so there is no witness.`;
}

function tableItem({ names, P, R: Rs, picks }) {
  const I = named(names, { P, R: Rs });
  const sts = picks.map((k) => WO_STATEMENTS[k]);
  const choices = sts.map((st, i) => ({ id: IDS[i], label: `$${st.tex}$` }));
  const value = IDS.filter((_, i) => sts[i].ev(I));
  return {
    prompt: `Domain: five services in a deploy. $P(x)$: $x$ passes its tests; $R(x)$: $x$ was code-reviewed.\n\n$$${tableTex(I, [{ tex: 'P(x)', key: 'P' }, { tex: 'R(x)', key: 'R' }])}$$\n\nSelect **every** statement that is true for this table.`,
    choices,
    answer: { type: 'multi', value },
    hints: [
      'For a $\\forall$ statement, hunt for one row where the part after the quantifier is $\\mathrm{F}$; for an $\\exists$ statement, hunt for one row where it is $\\mathrm{T}$.',
      'A conditional is automatically $\\mathrm{T}$ in a row where its hypothesis is $\\mathrm{F}$.',
    ],
    solution: [
      `Give the part after each quantifier (its body) its own column and evaluate it row by row: (${IDS.map((id, i) => `${id}) $${sts[i].args[0].tex}$`).join(', (')}.\n\n$$${tableTex(I, [{ tex: 'P(x)', key: 'P' }, { tex: 'R(x)', key: 'R' }, ...sts.map((st, i) => ({ tex: `(\\text{${IDS[i]}})`, f: st.args[0] }))])}$$`,
      'Then read each column: a $\\forall$ statement needs $\\mathrm{T}$ in every row, an $\\exists$ statement needs one $\\mathrm{T}$.',
      ...sts.map((st, i) => `(${IDS[i]}) $${st.tex}$ is ${verdictMd(st, I, IDS[i])}`),
      `So the true statements are ${value.map((id) => `(${id})`).join(', ')}.`,
    ],
  };
}

const countTrue = (I, picks) => picks.filter((k) => WO_STATEMENTS[k].ev(I)).length;
const WO_FIXED = { names: ['auth', 'billing', 'search', 'cart', 'mail'], P: bits('11010'), R: bits('10110'), picks: [0, 2, 3, 7] };
expect(countTrue(named(WO_FIXED.names, { P: WO_FIXED.P, R: WO_FIXED.R }), WO_FIXED.picks) === 2, 'fixed table: two true statements');
const WO = tableItem(WO_FIXED);

function woGenerate(rand) {
  for (let tries = 0; tries < 200; tries++) {
    const names = pickK(rand, SERVICES, 5);
    const P = names.map(() => rand.int(0, 1) === 1);
    const Rs = names.map(() => rand.int(0, 1) === 1);
    const picks = pickK(rand, range(0, WO_STATEMENTS.length - 1), 4).sort((x, y) => x - y);
    const n = countTrue(named(names, { P, R: Rs }), picks);
    if (n >= 1 && n <= 3) return tableItem({ names, P, R: Rs, picks });
  }
  return WO;
}

// ---------------------------------------------------------------- scene helpers

const ROWS = USERS.map((n) => `\\text{${n}}`);
const COLTEX = { A: 'A(x)', S: 'S(x)', D: 'D(x)' };
const colored = (b) => (b ? `\\col{green}{${TT}}` : `\\col{red}{${FF}}`);

/** The accounts table: predicate columns `keys`, then formula columns `extra` ({ f, w }), all formula columns hidden. */
function accGrid(s, { x, y = 380, keys = ['A', 'S'], extra = [], hideKeys = [], visible = 'all' }) {
  const k = keys.length;
  return grid(s, {
    x,
    y,
    rows: ROWS,
    cols: [...keys.map((key) => COLTEX[key]), ...extra.map((c) => c.f.tex)],
    cell: (i, j) => (j < k ? tv(ACC.val[keys[j]][i]) : colored(extra[j - k].f.ev(envAt(ACC, i)))),
    size: 32,
    colW: [...keys.map(() => 100), ...extra.map((c) => c.w)],
    headW: 120,
    rowH: 54,
    visible,
    later: [...hideKeys.map((key) => keys.indexOf(key)), ...extra.map((_, j) => k + j)],
  });
}

/** Soft highlights on several rows of one column. */
const hlRows = (g, rows, j, color) => Promise.all(rows.map((i) => g.hl(i, j, color)));

/** A legend line at the top of the table beats. */
const legend = (s, str, visible = true) => s.text(str, { x: 480, y: 50, size: 30, color: C.muted, visible });

// ---------------------------------------------------------------- lecture

export default {
  id: 'predicates',
  title: 'Predicates and quantifiers',
  goals: [
    'Tell a predicate from a proposition, and state the domain of its variables',
    'Find the truth value of $\\forall$ and $\\exists$ statements, including from a predicate table over a finite domain',
    'Use one example to prove an $\\exists$ statement and one counterexample to refute a $\\forall$ statement',
    'Translate English with “every”, “some”, “no” and “only” into quantified statements, and back',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'open-sentence',
      title: 'A sentence with a hole in it',
      scene(s) {
        const sentence = s.tex('\\part{x}{x} \\text{ is a power of } 2', { y: 75, size: 46, visible: false });
        const row = (n, y) => s.tex(`P(${n}):\\ ${n} \\text{ is a power of } 2`, { x: 300, y, size: 38, visible: false });
        const r8 = row(8, 150);
        const r12 = row(12, 228);
        const why8 = s.tex(`8 = 2^${LOG8}`, { x: 700, y: 150, size: 32, color: C.muted, visible: false });
        const why12 = s.tex(`2^${LO12} < 12 < 2^${LO12 + 1}`, { x: 700, y: 228, size: 32, color: C.muted, visible: false });
        const st8 = s.stamp(isPow2(8) ? 'T' : 'F', { x: 850, y: 150, color: isPow2(8) ? 'green' : 'red', size: 36 });
        const st12 = s.stamp(isPow2(12) ? 'T' : 'F', { x: 850, y: 228, color: isPow2(12) ? 'green' : 'red', size: 36 });
        const card = s.defCard({
          y: 390,
          width: 860,
          body: 'A **predicate** is a statement whose truth value depends on the values of its variables, like a function that returns true or false. Once every variable has a value, it is a proposition.',
          visible: false,
        });
        const cDef = s.tex('C(x, y):\\ x^2 < y', { x: 480, y: 320, size: 40, visible: false });
        const cRow = (x, y, yy) => s.tex(`C(${x}, ${y}):\\ ${x}^2 = ${x * x} ${sqLess(x, y) ? '<' : '\\not<'} ${y}`, { x: 400, y: yy, size: 36, visible: false });
        const c3 = cRow(3, 10, 400);
        const c4 = cRow(4, 10, 475);
        const st3 = s.stamp(sqLess(3, 10) ? 'T' : 'F', { x: 700, y: 400, color: sqLess(3, 10) ? 'green' : 'red', size: 36 });
        const st4 = s.stamp(sqLess(4, 10) ? 'T' : 'F', { x: 700, y: 475, color: sqLess(4, 10) ? 'green' : 'red', size: 36 });
        return { sentence, r8, r12, why8, why12, st8, st12, card, cDef, c3, c4, st3, st4 };
      },
      steps: [
        {
          say: 'Is the sentence “x is a power of two” true or false? You can’t say: it has a hole in it, the variable $x${x}.',
          do: async (s, o) => {
            await o.sentence.write({ duration: 1000 });
            o.ring = await s.ring([o.sentence, 'x'], { color: 'yellow' });
          },
        },
        {
          say: 'Call it $P(x)${P of x}. Fill the hole with eight and you get a proposition, and it is true. Fill it with twelve, and it is false.',
          do: async (s, o) => {
            await o.r8.write({ duration: 800 });
            await o.why8.fadeIn();
            await o.st8.slam();
            await o.r12.write({ duration: 800 });
            await o.why12.fadeIn();
            await o.st12.slam();
          },
        },
        {
          say: 'That is a predicate: a statement whose truth value depends on its variables. In code it is a function returning a `bool`{boolean}, and calling it on a value gives a proposition.',
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: 'A predicate can have several variables. With $C(x, y)${C of x, y} meaning x squared is less than y, $C(3, 10)${C of three, ten} is true and $C(4, 10)${C of four, ten} is false.',
          do: async (s, o) => {
            await s.all(...[o.sentence, o.ring, o.r8, o.r12, o.why8, o.why12, o.st8, o.st12].map((m) => m.fadeOut()));
            await o.card.shift(0, -235);
            await o.cDef.write({ duration: 800 });
            await o.c3.write({ duration: 800 });
            await o.st3.slam();
            await o.c4.write({ duration: 800 });
            await o.st4.slam();
          },
          hold: 2500,
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'domains',
      title: 'Domains and predicate tables',
      scene(s) {
        const dom = s.text('Domain: the five accounts on a small server', { x: 480, y: 60, size: 32, weight: 600, visible: false });
        const g = accGrid(s, { x: 240, y: 330, hideKeys: ['A', 'S'], visible: false });
        const def = (str, y) => s.text(str, { x: 450, y, size: 30, anchor: [0, 0.5], width: 440, align: 'left', visible: false });
        const defA = def('$A(x)$: $x$ is an admin', 190);
        const defS = def('$S(x)$: $x$ has two-step login on', 265);
        const cell = s.tex(`A(\\text{Ben}) = ${tv(ACC.val.A[BEN])}`, { x: 660, y: 390, size: 38, visible: false });
        return { dom, g, defA, defS, cell };
      },
      steps: [
        {
          say: 'Every predicate comes with a domain: the set of values its variable may take. Here the domain is the five accounts on a small server.',
          do: async (s, o) => {
            await o.dom.fadeIn();
            await o.g.fadeIn();
          },
        },
        {
          say: '$A(x)${A of x} says account x is an admin. Over a finite domain, a predicate is just a column of truth values, one per element.',
          do: async (s, o) => {
            await o.defA.fadeIn({ shift: [-12, 0] });
            await o.g.showCol(0);
            await o.g.fillCol(0);
          },
        },
        {
          say: '$S(x)${S of x} says account x has two-step login turned on.',
          do: async (s, o) => {
            await o.defS.fadeIn({ shift: [-12, 0] });
            await o.g.showCol(1);
            await o.g.fillCol(1);
          },
        },
        {
          say: 'Each cell is a proposition. Ben’s cell in the A column says $A(\\text{Ben})${A of Ben} is false: Ben is not an admin.',
          do: async (s, o) => {
            await o.g.hl(BEN, 0, 'yellow');
            await o.cell.write({ duration: 800 });
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'forall',
      title: 'For all: every row must say T',
      scene(s) {
        const g = accGrid(s, { x: 240, y: 330 });
        const f = s.tex(ALL_S.tex, { x: 660, y: 140, size: 46, visible: false });
        const eng = s.text('“every account has two-step login on”', { x: 660, y: 200, size: 30, color: C.muted, visible: false });
        const big = s.tex(`S(\\text{${USERS[0]}}) \\land S(\\text{${USERS[1]}}) \\land \\cdots \\land S(\\text{${USERS.at(-1)}})`, { x: 660, y: 270, size: 30, visible: false });
        const vals = s.tex(`= ${USERS.map((_, i) => colored(ACC.val.S[i])).join(' \\land ')} = ${tv(ALL_S.ev(ACC))}`, { x: 660, y: 322, size: 30, visible: false });
        const stamp = s.stamp('F', { x: 660, y: 395, color: 'red', size: 40 });
        const who = s.text('counterexample: Ben', { x: 660, y: 460, size: 30, color: C.red, weight: 600, visible: false });
        const used = s.text('no variable left open: a proposition', { x: 660, y: 520, size: 30, color: C.muted, visible: false });
        return { g, f, eng, big, vals, stamp, who, used };
      },
      steps: [
        {
          say: 'The universal quantifier, written $\\forall${for all}, says the predicate holds for every element of the domain. $\\forall x\\, S(x)${For all x, S of x}: every account has two-step login on.',
          do: async (s, o) => {
            await o.f.write({ duration: 900 });
            await o.eng.fadeIn();
          },
        },
        {
          say: 'On a finite domain it is one big “and”: S of Ava, and S of Ben, and so on, all the way down the column.',
          do: async (s, o) => {
            await o.g.hlCol(1, 'blue');
            await o.big.write({ duration: 1300 });
          },
        },
        {
          say: 'Ben’s row says false, so the whole statement is false. A single element where the predicate fails is a counterexample, and one is enough.',
          do: async (s, o) => {
            await o.g.hl(BEN, 1, 'red');
            await s.ring(o.g.cellBox(BEN, 1), { color: 'red' });
            await o.vals.write({ duration: 1000 });
            await o.stamp.slam();
            await o.who.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Notice that the quantifier uses up $x${x}: nothing is left without a value, so $\\forall x\\, S(x)${for all x, S of x} is a proposition, with a truth value of its own.',
          do: async (s, o) => {
            await o.f.indicate();
            await o.used.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'exists',
      title: 'There exists: one T is enough',
      scene(s) {
        const g = accGrid(s, { x: 240, y: 330 });
        const f = s.tex(SOME_A.tex, { x: 660, y: 140, size: 46, visible: false });
        const eng = s.text('“some account is an admin”', { x: 660, y: 200, size: 30, color: C.muted, visible: false });
        const big = s.tex(`A(\\text{${USERS[0]}}) \\lor A(\\text{${USERS[1]}}) \\lor \\cdots \\lor A(\\text{${USERS.at(-1)}})`, { x: 660, y: 270, size: 30, visible: false });
        const vals = s.tex(`= ${USERS.map((_, i) => colored(ACC.val.A[i])).join(' \\lor ')} = ${tv(SOME_A.ev(ACC))}`, { x: 660, y: 322, size: 30, visible: false });
        const stamp = s.stamp('T', { x: 660, y: 395, color: 'green', size: 40 });
        const who = s.text(`witness: ${USERS[AVA]} (${USERS[DANA]} works too)`, { x: 660, y: 460, size: 30, color: C.green, weight: 600, visible: false });
        const sum = s.tex('\\forall:\\ \\land \\text{ down the column} \\qquad \\exists:\\ \\lor', { x: 480, y: 535, size: 32, color: C.blue, visible: false });
        return { g, f, eng, big, vals, stamp, who, sum };
      },
      steps: [
        {
          say: 'The existential quantifier, written $\\exists${there exists}, says at least one element works. $\\exists x\\, A(x)${There exists x with A of x}: some account is an admin.',
          do: async (s, o) => {
            await o.f.write({ duration: 900 });
            await o.eng.fadeIn();
          },
        },
        {
          say: 'On a finite domain it is one big “or”, down the A column.',
          do: async (s, o) => {
            await o.g.hlCol(0, 'blue');
            await o.big.write({ duration: 1300 });
          },
        },
        {
          say: 'Ava’s row says true, so the statement is true. Ava is a witness, an example that makes it true; Dana would do just as well.',
          do: async (s, o) => {
            await o.g.hl(AVA, 0, 'green');
            await s.ring(o.g.cellBox(AVA, 0), { color: 'green' });
            await o.vals.write({ duration: 1000 });
            await o.stamp.slam();
            await o.who.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'So for all is an “and” down the column, and there exists is an “or”. One false row sinks a for-all; one true row proves a there-exists.',
          do: (s, o) => o.sum.write({ duration: 1200 }),
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'try-proposition',
      kind: 'try',
      title: 'Proposition or predicate?',
      say: 'Your turn. Look for a variable that is still waiting for a value.',
      prompt: 'The domain is all integers. Which one of these is a **proposition**?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$x + 1 > x$', why: 'It is true for every integer, but $x$ still has no value, so it is a predicate. Writing $\\forall x\\,(x + 1 > x)$ would make it a (true) proposition.' },
        { id: 'b', label: '$\\exists x\\,(x^2 = 2)$', why: 'Right: the quantifier uses up $x$, so the sentence has a truth value. It is false, because no integer squares to $2$, and a false proposition is still a proposition.' },
        { id: 'c', label: '$x$ divides $12$', why: 'Its truth value depends on $x$: true for $x = 3$, false for $x = 5$. That makes it a predicate.' },
        { id: 'd', label: '$P(y)$, where $P(x)$ means “$x$ is even”', why: 'Renaming the variable does not give it a value: $P(y)$ is still a predicate in $y$.' },
      ],
      hint: 'A sentence is a proposition only when every variable either has a value or is used up by a quantifier.',
      solution: [
        'Check each sentence for a variable with no value. In $x + 1 > x$, “$x$ divides $12$” and $P(y)$, a variable is left open, so each is a predicate, even the one that happens to be true for every integer.',
        'In $\\exists x\\,(x^2 = 2)$ the quantifier uses up $x$, so the sentence is a proposition. Its truth value is false: no integer squared equals $2$.',
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'examples',
      title: 'One example, one counterexample',
      scene(s) {
        const claim = s.tex('\\forall n\\,(2^n > n^2)', { x: 400, y: 75, size: 40, visible: false });
        const dom = s.text('domain: positive integers', { x: 400, y: 125, size: 30, color: C.muted, visible: false });
        const tiles = TILES.map((t, k) => {
          const x = 130 + k * 140;
          const head = s.tex(`n = ${t.n}`, { x, y: 180, size: 30, color: C.muted, visible: false });
          const cmp = s.tex(t.ok ? `\\col{green}{${t.a} > ${t.b}}` : `\\col{red}{${t.a} \\not> ${t.b}}`, { x, y: 225, size: 32, visible: false });
          return { head, cmp, box: () => s.group(head, cmp).box() };
        });
        const stF = s.stamp('F', { x: 800, y: 80, color: 'red', size: 40 });
        const claim2 = s.tex('\\exists n\\,(n^2 = n + 12)', { x: 400, y: 320, size: 40, visible: false });
        const w = WIT12[0];
        const wit = s.tex(`n = ${w}:\\quad ${w}^2 = ${w * w} = ${w} + 12`, { x: 400, y: 380, size: 34, color: C.green, visible: false });
        const stT = s.stamp('T', { x: 800, y: 320, color: 'green', size: 40 });
        const sum = s.text('One counterexample disproves $\\forall$. One example proves $\\exists$.', { x: 480, y: 490, size: 32, color: C.blue, visible: false });
        return { claim, dom, tiles, stF, claim2, wit, stT, sum };
      },
      steps: [
        {
          say: 'Domain: the positive integers. Claim: $\\forall n\\,(2^n > n^2)${for all n, two to the n is greater than n squared}. Test small values first.',
          do: async (s, o) => {
            await s.all(o.claim.write({ duration: 900 }), o.dom.fadeIn());
            await s.stagger(o.tiles.map((t) => () => s.all(t.head.fadeIn({ shift: [0, 8] }), t.cmp.fadeIn({ shift: [0, 8] }))), 300);
          },
          hold: 3000,
        },
        {
          say: 'At $n = 2${n equals two}, four is not greater than four. That one counterexample makes the claim false, even though it holds again from five on.',
          do: async (s, o) => {
            await s.ring(o.tiles[FIRST_BAD - 1].box(), { color: 'red', shape: 'box', pad: 10 });
            await o.stF.slam();
          },
        },
        {
          say: 'Now $\\exists n\\,(n^2 = n + 12)${there exists n with n squared equal to n plus twelve}. One witness settles it: $n = 4${n equals four}, since sixteen equals four plus twelve.',
          do: async (s, o) => {
            await o.claim2.write({ duration: 900 });
            await o.wit.fadeIn();
            await o.stT.slam();
          },
        },
        {
          say: 'So one counterexample disproves a for-all statement, and one example proves a there-exists statement.',
          do: (s, o) => o.sum.fadeIn(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'arbitrary-element',
      title: 'When one example is not enough',
      scene(s) {
        const claim = s.tex('\\forall n\\,(n^2 \\ge n)', { x: 480, y: 65, size: 42, visible: false });
        const ev = s.text('checked $n = 1, 2, \\dots, 1000$: all hold. Evidence, not proof.', { x: 480, y: 125, size: 30, color: C.muted, visible: false });
        const line = (t, y) => s.tex(t, { x: 140, y, size: 34, anchor: [0, 0.5], visible: false });
        const arg = [
          line('\\text{Let } n \\text{ be any positive integer.}', 185),
          line('n \\ge 1, \\text{ so } n \\cdot n \\ge 1 \\cdot n.', 240),
          line('\\text{So } n^2 \\ge n \\text{ for every } n. \\;\\col{green}{\\checkmark}', 295),
        ];
        const ex = s.tex('\\exists n\\,(n^2 < n):\\ n^2 \\ge n \\text{ for all } n', { x: 140, y: 355, size: 34, anchor: [0, 0.5], visible: false });
        const stF = s.stamp('F', { x: 760, y: 355, color: 'red', size: 34 });
        const g = grid(s, {
          x: 480,
          y: 482,
          rows: ['\\forall', '\\exists'],
          cols: ['\\text{to show true}', '\\text{to show false}'],
          cell: (i, j) => ['\\text{an argument for all}', '\\text{one counterexample}', '\\text{one example}', '\\text{every element fails}'][i * 2 + j],
          size: 30,
          colW: 340,
          headW: 90,
          rowH: 46,
        });
        return { claim, ev, arg, ex, stF, g };
      },
      steps: [
        {
          say: 'Showing $\\forall n\\,(n^2 \\ge n)${for all n, n squared is at least n} is true needs every positive integer at once. Checking a thousand of them is evidence, not proof.',
          do: async (s, o) => {
            await o.claim.write({ duration: 900 });
            await o.ev.fadeIn();
          },
        },
        {
          say: 'Instead, argue for an arbitrary element: take any positive integer n, assuming nothing else about it. Since n is at least one, multiplying by n gives $n^2 \\ge n${n squared at least n}.',
          do: (s, o) => s.stagger(o.arg.map((l) => () => l.write({ duration: 900 })), 1300),
          hold: 2500,
        },
        {
          say: 'The same argument shows $\\exists n\\,(n^2 < n)${there exists n with n squared less than n} is false: every n fails, so no witness exists.',
          do: async (s, o) => {
            await o.ex.write({ duration: 900 });
            await o.stF.slam();
          },
        },
        {
          say: 'Here is the whole picture. The green cells take one element; the yellow ones take an argument about every element.',
          do: async (s, o) => {
            await o.g.fadeIn();
            await o.g.revealAll(120);
            await s.all(o.g.hl(0, 1, 'green'), o.g.hl(1, 0, 'green'), o.g.hl(0, 0, 'yellow'), o.g.hl(1, 1, 'yellow'));
          },
          hold: 3000,
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-witness',
      kind: 'blanks',
      title: 'True or false? Prove it',
      say: 'Decide each statement, and back up your answer with a witness or a counterexample where one exists.',
      prompt: 'The domain is the positive integers. Decide each statement. For a false $\\forall$ statement give the **smallest** counterexample; for a true $\\exists$ statement give the witness.',
      lines: [
        ['\\forall n\\,(n^2 + n + 41 \\text{ is prime}) \\text{ is }', { id: 'v1', chips: [TT, FF], answer: tv(EULER === undefined), hint: `Try $n = ${EULER}$: can you factor the result?` }],
        ['\\text{smallest counterexample: } n =', { id: 'c1', answer: { type: 'number', value: EULER }, hint: `Below $${EULER}$ every value is prime; at $n = ${EULER}$ the value is $${EULER_VAL}$.` }],
        ['\\exists n\\,(n^2 = 5n + 14) \\text{ is }', { id: 'v2', chips: [TT, FF], answer: tv(WIT14.length > 0) }],
        ['\\text{witness: } n =', { id: 'w2', answer: { type: 'number', value: WIT14[0] }, hint: 'Rewrite as $n^2 - 5n - 14 = 0$ and factor.' }],
        ['\\forall n\\,(n^2 \\ge 2n - 1) \\text{ is }', { id: 'v3', chips: [TT, FF], answer: tv(ALL_2N), hint: 'Move everything to one side: $n^2 - 2n + 1 = (n - 1)^2$.' }],
        ['\\exists n\\,(n^2 + 1 \\text{ is a multiple of } 3) \\text{ is }', { id: 'v4', chips: [TT, FF], answer: tv(SOME_3), hint: 'Dividing $n$ by $3$ leaves remainder $0$, $1$ or $2$: try $n = 3k$, $3k + 1$, $3k + 2$.' }],
      ],
      solution: [
        `$\\forall n\\,(n^2 + n + 41 \\text{ is prime})$ is false. Small values all work: $n = 1, 2, 3$ give $${EULER_SMALL.join('$, $')}$, all prime, and so on up to $n = ${EULER - 1}$. At $n = ${EULER}$: $${EULER}^2 + ${EULER} + 41 = ${EULER * EULER} + ${EULER} + 41 = ${EULER_VAL} = ${EULER_F} \\cdot ${EULER_VAL / EULER_F}$, which is not prime. Many true cases never prove a $\\forall$ statement.`,
        `$\\exists n\\,(n^2 = 5n + 14)$ is true. To find the witness, move everything to one side: $n^2 - 5n - 14 = 0$, which factors as $(n - ${WIT14[0]})(n + ${-ROOT14}) = 0$, so $n = ${WIT14[0]}$ or $n = ${ROOT14}$. Only $${WIT14[0]}$ is a positive integer. Check: $${WIT14[0]}^2 = ${WIT14[0] ** 2}$ and $5 \\cdot ${WIT14[0]} + 14 = ${5 * WIT14[0]} + 14 = ${5 * WIT14[0] + 14}$.`,
        '$\\forall n\\,(n^2 \\ge 2n - 1)$ is true. Let $n$ be any positive integer. Then $n^2 - (2n - 1) = n^2 - 2n + 1 = (n - 1)^2 \\ge 0$, because a square is never negative. So $n^2 \\ge 2n - 1$ for every $n$.',
        [
          '$\\exists n\\,(n^2 + 1 \\text{ is a multiple of } 3)$ is false. Let $n$ be any positive integer. Dividing $n$ by $3$ leaves remainder $0$, $1$ or $2$, so $n = 3k$, $3k + 1$ or $3k + 2$ for some whole number $k$:',
          '- $n = 3k$: $n^2 + 1 = 9k^2 + 1 = 3(3k^2) + 1$, remainder $1$.',
          '- $n = 3k + 1$: $n^2 + 1 = 9k^2 + 6k + 2 = 3(3k^2 + 2k) + 2$, remainder $2$.',
          '- $n = 3k + 2$: $n^2 + 1 = 9k^2 + 12k + 5 = 3(3k^2 + 4k + 1) + 2$, remainder $2$.',
          '',
          'The remainder is never $0$, so no witness exists. That argument covers every element at once.',
        ].join('\n'),
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'compound-quantified',
      title: 'Quantifiers over compound conditions',
      scene(s) {
        const leg = legend(s, '$A(x)$: $x$ is an admin   ·   $S(x)$: $x$ has two-step login on');
        const g = accGrid(s, { x: 480, y: 385, extra: [{ f: ADMIN_OFF, w: 250 }, { f: ADMIN_ON, w: 230 }] });
        const f1 = s.tex(exists('x', ADMIN_OFF).tex, { x: 420, y: 112, size: 38, visible: false });
        const e1 = s.text('“some admin has two-step login off”', { x: 420, y: 165, size: 30, color: C.muted, visible: false });
        const st1 = s.stamp('F', { x: 820, y: 130, color: 'red', size: 36 });
        const f2 = s.tex(forall('x', ADMIN_ON).tex, { x: 420, y: 112, size: 38, visible: false });
        const e2 = s.text('“every admin has two-step login on”', { x: 420, y: 165, size: 30, color: C.muted, visible: false });
        const st2 = s.stamp('T', { x: 820, y: 130, color: 'green', size: 36 });
        const rem = s.text('$\\mathrm{F} \\to q$ is $\\mathrm{T}$', { x: 780, y: 200, size: 28, color: C.muted, visible: false });
        return { leg, g, f1, e1, st1, f2, e2, st2, rem };
      },
      steps: [
        {
          say: 'A quantifier can sit over a whole compound condition. $\\exists x\\,(A(x) \\land \\neg S(x))${There exists x with A of x and not S of x}: some admin has two-step login off.',
          do: async (s, o) => {
            await o.f1.write({ duration: 1100 });
            await o.e1.fadeIn();
          },
        },
        {
          say: 'Give the condition its own column and evaluate it row by row. No row says true, so there is no such admin, and the statement is false.',
          do: async (s, o) => {
            await o.g.showCol(2);
            await o.g.fillCol(2);
            await o.st1.slam();
          },
          hold: 2500,
        },
        {
          say: 'Now $\\forall x\\,(A(x) \\to S(x))${for all x, if A of x then S of x}: every admin has two-step login on.',
          do: async (s, o) => {
            await s.all(o.f1.fadeOut(), o.e1.fadeOut(), o.st1.fadeOut());
            await o.f2.write({ duration: 1000 });
            await o.e2.fadeIn();
          },
        },
        {
          say: 'Fill its column. The rows of non-admins are true automatically, because a conditional with a false hypothesis is true. Every row says true, so the statement is true.',
          do: async (s, o) => {
            await o.g.showCol(3);
            await o.g.fillCol(3);
            await s.all(hlRows(o.g, NON_ADMINS, 3, 'teal'), o.rem.fadeIn());
            await o.st2.slam();
          },
          hold: 3000,
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'translate-patterns',
      title: 'The two translation patterns',
      scene(s) {
        const leg = legend(s, '$A(x)$: $x$ is an admin   ·   $S(x)$: $x$ has two-step login on');
        const g = accGrid(s, { x: 480, y: 390, extra: [{ f: WRONG_ALL, w: 240 }, { f: WRONG_SOME, w: 260 }] });
        const eng1 = s.text('“Every admin has two-step login on.”', { x: 480, y: 108, size: 32, visible: false });
        const bad1 = s.tex(forall('x', WRONG_ALL).tex, { x: 260, y: 165, size: 34, visible: false });
        const good1 = s.tex(forall('x', ADMIN_ON).tex, { x: 700, y: 165, size: 34, color: C.green, visible: false });
        const eng2 = s.text('“Some admin has two-step login off.”', { x: 480, y: 108, size: 32, visible: false });
        const bad2 = s.tex(exists('x', WRONG_SOME).tex, { x: 260, y: 165, size: 34, visible: false });
        const good2 = s.tex(exists('x', ADMIN_OFF).tex, { x: 700, y: 165, size: 34, color: C.green, visible: false });
        const card = s.defCard({
          kind: 'note',
          title: 'Translation patterns',
          y: 330,
          width: 760,
          tex: '\\begin{aligned} &\\textbf{Every } K \\text{ is } Q: && \\forall x\\,(K(x) \\to Q(x)) \\\\ &\\textbf{Some } K \\text{ is } Q: && \\exists x\\,(K(x) \\land Q(x)) \\end{aligned}',
          visible: false,
        });
        return { leg, g, eng1, bad1, good1, eng2, bad2, good2, card };
      },
      steps: [
        {
          say: 'Here’s the trap. “Every admin has two-step login on” is tempting to write as $\\forall x\\,(A(x) \\land S(x))${for all x, A of x and S of x}. But that says every account is an admin, with two-step login.',
          do: async (s, o) => {
            await o.eng1.fadeIn();
            await o.bad1.write({ duration: 1000 });
          },
        },
        {
          say: 'Its column fails at Ben, who is not an admin at all. The English sentence is true for this server, so that translation is wrong; the arrow version is right.',
          do: async (s, o) => {
            await o.g.showCol(2);
            await o.g.fillCol(2);
            await o.g.hl(BEN, 2, 'red');
            await s.strike(o.bad1);
            await o.good1.write({ duration: 900 });
          },
        },
        {
          say: 'The mirror trap: “some admin has it off” as $\\exists x\\,(A(x) \\to \\neg S(x))${there exists x, if A of x then not S of x}. Every non-admin makes that conditional true, so it comes out true, though no admin has it off.',
          do: async (s, o) => {
            await s.all(o.eng1.fadeOut(), o.bad1.fadeOut(), o.good1.fadeOut(), o.g.clear());
            await o.eng2.fadeIn();
            await o.bad2.write({ duration: 1000 });
            await o.g.showCol(3);
            await o.g.fillCol(3);
            await hlRows(o.g, NON_ADMINS, 3, 'yellow');
          },
        },
        {
          say: 'So strike it, and use “and”: some account is an admin and has it off.',
          do: async (s, o) => {
            await s.strike(o.bad2);
            await o.good2.write({ duration: 900 });
          },
        },
        {
          say: 'The rule of thumb: for all pairs with an arrow, there exists pairs with “and”.',
          do: async (s, o) => {
            await s.all(o.g.fadeOutAll(), o.eng2.fadeOut(), o.bad2.fadeOut(), o.good2.fadeOut(), o.leg.fadeOut());
            await o.card.reveal();
          },
          hold: 3000,
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'none-only',
      title: '“Only” and “no”',
      scene(s) {
        const leg = legend(s, '$D(x)$: $x$ can delete the database', false);
        const g = accGrid(s, { x: 255, y: 380, keys: ['A', 'S', 'D'], hideKeys: ['D'] });
        const txt = (str, y, opts = {}) => s.text(str, { x: 690, y, size: 32, width: 420, visible: false, ...opts });
        const fml = (tex, y, color = C.ink) => s.tex(tex, { x: 690, y, size: 34, color, visible: false });
        const eng1 = txt('“Only admins can delete.”', 135);
        const if1 = txt('if $x$ can delete, $x$ is an admin', 190, { size: 30, color: C.muted });
        const only = fml(ONLY.tex, 260, C.green);
        const rev = fml(ONLY_REV.tex, 345, C.red);
        const revNote = txt('= every admin can delete: fails at Dana', 415, { size: 30, color: C.red });
        const eng2 = txt('“No account without two-step login is an admin.”', 140);
        const if2 = txt('if $x$ has it off, $x$ is not an admin', 225, { size: 28, width: 440, color: C.muted });
        const no1 = fml(NO_1.tex, 290, C.green);
        const orTxt = txt('or: no admin has it off', 362, { size: 30, color: C.muted });
        const no2 = fml(NO_2.tex, 425, C.green);
        return { leg, g, eng1, if1, only, rev, revNote, eng2, if2, no1, orTxt, no2 };
      },
      steps: [
        {
          say: 'One more predicate: $D(x)${D of x}, the account can delete the database. “Only admins can delete” means: if you can delete, you are an admin.',
          do: async (s, o) => {
            await o.leg.fadeIn();
            await o.g.showCol(2);
            await o.g.fillCol(2);
            await o.eng1.fadeIn();
            await o.if1.fadeIn({ shift: [-12, 0] });
            await o.only.write({ duration: 900 });
          },
        },
        {
          say: '“Only” puts its condition after the arrow. The reverse, $\\forall x\\,(A(x) \\to D(x))${for all x, if A of x then D of x}, says every admin can delete, and it fails at Dana.',
          do: async (s, o) => {
            await o.rev.write({ duration: 900 });
            await o.g.hlRow(DANA, 'yellow');
            await o.revNote.fadeIn();
          },
        },
        {
          say: '“No account without two-step login is an admin” means: if an account has two-step login off, it is not an admin. That is $\\forall x\\,(\\neg S(x) \\to \\neg A(x))${for all x, if not S of x then not A of x}.',
          do: async (s, o) => {
            await s.all(o.eng1.fadeOut(), o.if1.fadeOut(), o.only.fadeOut(), o.rev.fadeOut(), o.revNote.fadeOut(), o.g.clear());
            await o.eng2.fadeIn();
            await o.if2.fadeIn({ shift: [-12, 0] });
            await o.no1.write({ duration: 900 });
          },
        },
        {
          say: 'Or say there is no account that has it off and is an admin: $\\neg \\exists x\\,(\\neg S(x) \\land A(x))${not, there exists x with not S of x and A of x}. The next lecture shows why the two agree.',
          do: async (s, o) => {
            await o.orTxt.fadeIn();
            await o.no2.write({ duration: 900 });
          },
          hold: 2500,
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'try-translate',
      kind: 'try',
      title: 'Translate it',
      say: 'Translate this one. Watch the word “only”.',
      prompt: 'Domain: the pull requests in a repository. $M(x)$: $x$ was merged; $R(x)$: $x$ was reviewed. Which formula says **“Only reviewed pull requests were merged”**?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: `$${TR.a.tex}$`, why: 'Right: “only reviewed ones were merged” means anything merged must have been reviewed, so merged goes before the arrow.' },
        { id: 'b', label: `$${TR.b.tex}$`, why: 'That says every reviewed request was merged, the converse. “Only” puts its condition after the arrow.' },
        { id: 'c', label: `$${TR.c.tex}$`, why: '“And” under a for-all claims every pull request was merged and reviewed, far more than the sentence says.' },
        { id: 'd', label: `$${TR.d.tex}$`, why: 'That only says one reviewed request was merged; it allows unreviewed ones to be merged too.' },
      ],
      hint: 'Rephrase with “if”: if a pull request was merged, then …',
      solution: [
        '“Only reviewed pull requests were merged” means: if a pull request was merged, then it was reviewed. A universal statement about a kind of element uses an arrow.',
        'So the translation is $\\forall x\\,(M(x) \\to R(x))$. Its converse $\\forall x\\,(R(x) \\to M(x))$ would say every reviewed one got merged.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'scope',
      title: 'How far a quantifier reaches',
      scene(s) {
        const t1 = s.tex('\\part{scope}{\\forall x\\, P(x)} \\land Q(\\part{free}{x})', { x: 480, y: 105, size: 48, visible: false });
        const freeNote = s.text('outside the reach: no value, so not a proposition', { x: 480, y: 242, size: 30, color: C.yellow, weight: 600, visible: false });
        const t2 = s.tex('\\part{scope}{\\forall x\\,(P(x) \\land Q(x))}', { x: 480, y: 315, size: 48, visible: false });
        const t3 = s.tex('\\exists x\\, A(x) \\;\\equiv\\; \\exists u\\, A(u)', { x: 480, y: 465, size: 44, visible: false });
        const eqNote = s.text('$\\equiv$: logically equivalent, always the same truth value', { x: 480, y: 528, size: 28, color: C.muted, visible: false });
        return { t1, freeNote, t2, t3, eqNote };
      },
      steps: [
        {
          say: 'A quantifier binds tightly, like “not”: it reaches only the piece right after it. So $\\forall x\\, P(x) \\land Q(x)${for all x P of x, and Q of x} means: for all x, P of x; and then, separately, Q of x.',
          do: async (s, o) => {
            await o.t1.write({ duration: 1000 });
            const b = o.t1.partBox('scope');
            o.br1 = s.brace(b.x, b.y + b.h + 6, b.x + b.w, b.y + b.h + 6, { side: 'below', label: '\\text{scope}', size: 30, color: C.blue });
            await o.br1.draw();
          },
        },
        {
          say: 'That last x is outside the quantifier’s reach. It has no value, so the expression is still a predicate, not a proposition.',
          do: async (s, o) => {
            await s.ring([o.t1, 'free'], { color: 'yellow' });
            await o.freeNote.fadeIn();
          },
        },
        {
          say: 'Parentheses extend the reach: $\\forall x\\,(P(x) \\land Q(x))${for all x, open bracket, P of x and Q of x, close bracket} reaches both, and now it is a proposition.',
          do: async (s, o) => {
            await o.t2.write({ duration: 1000 });
            const b = o.t2.partBox('scope');
            o.br2 = s.brace(b.x, b.y + b.h + 6, b.x + b.w, b.y + b.h + 6, { side: 'below', label: '\\text{scope}', size: 30, color: C.green });
            await o.br2.draw();
          },
        },
        {
          say: 'And a variable the quantifier uses up is only a placeholder, like a loop counter: $\\exists x\\, A(x)${there exists x, A of x} and $\\exists u\\, A(u)${there exists u, A of u} say exactly the same thing.',
          do: async (s, o) => {
            await o.t3.write({ duration: 1100 });
            await o.eqNote.fadeIn();
          },
        },
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-table',
      kind: 'workout',
      title: 'Read the table',
      say: 'Now a full table. Evaluate each statement row by row, then decide.',
      prompt: WO.prompt,
      choices: WO.choices,
      answer: WO.answer,
      hints: WO.hints,
      solution: WO.solution,
      generate: woGenerate,
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'cp-quantifiers',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the two translation patterns in your own words.',
      prompt: 'Why is “every admin has two-step login on” written with $\\to$, but “some admin has two-step login off” written with $\\land$? And what does it take to show a $\\forall$ statement is false, or an $\\exists$ statement is true?',
      points: [
        '$\\forall x\\,(A(x) \\to S(x))$ only constrains admins: for a non-admin the conditional is true automatically. $\\forall x\\,(A(x) \\land S(x))$ would claim everyone is an admin.',
        '$\\exists x\\,(A(x) \\land \\neg S(x))$ needs one element that really is an admin with it off. With an arrow, any non-admin would make the statement true.',
        'A $\\forall$ statement is false as soon as there is one counterexample.',
        'An $\\exists$ statement is true as soon as there is one witness; the other two directions need an argument about every element (an arbitrary element).',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapLine(s, '• A predicate becomes a proposition when its variables get values or are used up by a quantifier.', 110),
          recapLine(s, '• $\\forall$ is an “and” over the domain: one counterexample makes it false. $\\exists$ is an “or”: one witness makes it true.', 215),
          recapLine(s, '• Every $K$ is $Q$: $\\forall x\\,(K(x) \\to Q(x))$. Some $K$ is $Q$: $\\exists x\\,(K(x) \\land Q(x))$. “Only” puts its condition after the arrow.', 330),
          recapLine(s, 'Next: negating quantified statements.', 450, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A predicate becomes a proposition once its variables get values, or are used up by a quantifier.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For all is an “and” over the domain, so one counterexample sinks it. There exists is an “or”, so one witness proves it.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Every K is Q uses an arrow; some K is Q uses “and”; and “only” puts its condition after the arrow.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: what happens when you negate a quantified statement.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
