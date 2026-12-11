/**
 * Lecture 3 · Logical equivalence (ldm/PLAN.md). CSE 2400 schedule: Aug 27.
 *
 * Beat design:
 * - always-never       (scene)    a guard that always passes and a loop that never runs: p ∨ ¬p and p ∧ ¬p, tautology / contradiction
 * - classify-table     (scene)    (p → q) ∨ (q → r) is a tautology: the eight-row table decides, then the reason in words
 * - one-row            (scene)    (p ∨ q) → p: one false row says "not a tautology", one true row "not a contradiction"
 * - try-classify       (try)      tautology, contradiction or neither for ¬(p → q) ∧ q
 * - refactor           (scene)    two versions of a sync guard; definition of A ≡ B; A ↔ B is a tautology
 * - table-check        (scene)    p ⊕ q ≡ (p ∧ ¬q) ∨ (¬p ∧ q) by comparing final columns row by row
 * - not-equivalent     (scene)    the trap: a precedence bug, (p ∨ q) ∧ r vs p ∨ (q ∧ r) (helper columns) agree in six rows, one row refutes
 * - wo-refute          (workout)  find an assignment that separates two look-alike formulas (generate: pool × renaming)
 * - de-morgan          (scene)    De Morgan's laws by moving symbols; the access-check guard written both ways
 * - blanks-de-morgan   (blanks)   apply De Morgan with negated letters; one row of both sides; pick the equivalent form
 * - de-morgan-english  (scene)    "not (up and warm)" → "down or cold"; "neither … nor" as De Morgan in reverse
 * - de-morgan-trap     (scene)    keeping the "and": one row (up, cold) kills ¬(p ∧ q) ≡ ¬p ∧ ¬q
 * - try-negate         (try)      negate an English "or" about a commit
 * - cp-equivalence     (explain)  every row to prove, one row to refute
 * - recap              (scene)    four lines and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { evaluate, tex, tv, TT, FF, assignments, column, countTrue, classify, differ, equivalent, varsOf, reduceSteps, envTex, envKey, keyForms, tableTex, recapItem } from './_logic-lib.js';

// ---------------------------------------------------------------- data (every truth value computed here)

const must = (ok, msg) => {
  if (!ok) throw new Error(`equivalence: ${msg}`);
};
const PQ = ['p', 'q'];
const PQR = ['p', 'q', 'r'];
const rowIndex = (vars, key) => assignments(vars).findIndex((env) => envKey(env, vars) === key);

// always-never
const TAUT = 'p | ~p';
const CONTRA = 'p & ~p';
must(classify(TAUT, ['p']) === 'tautology' && classify(CONTRA, ['p']) === 'contradiction', 'p ∨ ¬p / p ∧ ¬p');

// classify-table
const IMP1 = 'p -> q';
const IMP2 = 'q -> r';
const CHAIN = '(p -> q) | (q -> r)';
must(classify(CHAIN, PQR) === 'tautology', 'the chained conditionals are a tautology');
must(8 - countTrue(IMP1, PQR) === 2 && 8 - countTrue(IMP2, PQR) === 2, 'each conditional is false in two rows');

// one-row
const NEITHER = '(p | q) -> p';
const FALSE_ROW = assignments(PQ).find((env) => !evaluate(NEITHER, env));
const TRUE_ROW = assignments(PQ).find((env) => evaluate(NEITHER, env));
must(classify(NEITHER, PQ) === 'neither', '(p ∨ q) → p is neither');
must(envKey(FALSE_ROW, PQ) === 'FT' && envKey(TRUE_ROW, PQ) === 'TT', 'narrated witness rows');
const FALSE_STEPS = reduceSteps(NEITHER, FALSE_ROW);
const TRUE_STEPS = reduceSteps(NEITHER, TRUE_ROW);

// try-classify
const TRY_F = '~(p -> q) & q';
const CLASS_ID = { tautology: 'taut', contradiction: 'contra', neither: 'neither' };
const TRY_KIND = classify(TRY_F, PQ);
must(evaluate(TRY_F, { p: true, q: true }) === false, 'try-classify: TT row is false');

// refactor / table-check
const XOR = 'p ^ q';
const XOR_A = 'p & ~q';
const XOR_B = '~p & q';
const XOR_EXP = '(p & ~q) | (~p & q)';
must(equivalent(XOR, XOR_EXP, PQ), 'xor expansion');
must(countTrue(XOR_A, PQ) === 1 && countTrue(XOR_B, PQ) === 1, 'each xor piece is true in one row');
const XOR_MATCH = assignments(PQ).map((env) => evaluate(XOR, env) === evaluate(XOR_EXP, env));

// not-equivalent (precedence bug)
const MEANT = '(p | q) & r';
const CODED = 'p | (q & r)';
const PREC_DIFF = differ(MEANT, CODED, PQR);
const PREC_MATCH = assignments(PQR).map((env) => evaluate(MEANT, env) === evaluate(CODED, env));
must(PREC_MATCH.filter(Boolean).length === 6, 'the precedence pair agrees in six rows');
const PREC_W = PREC_DIFF[0];
must(envKey(PREC_W, PQR) === 'TTF', 'narrated precedence witness');
const PREC_WI = rowIndex(PQR, 'TTF');

// De Morgan
const DM = [
  ['~(p & q)', '~p | ~q'],
  ['~(p | q)', '~p & ~q'],
];
DM.forEach(([a, b]) => must(equivalent(a, b, PQ), `De Morgan ${a}`));

// de-morgan-trap
const WRONG = ['~(p & q)', '~p & ~q'];
const TRAP_ROW = differ(WRONG[0], WRONG[1], PQ)[0];
must(envKey(TRAP_ROW, PQ) === 'TF', 'narrated trap row');
/** A ∘ B as a two-line column header, (A) on top and ∘ (B) below, so wide formulas fit a truth table. */
const stacked = (a, b, op) => `\\begin{gathered}(${tex(a)})\\\\ {}${op} (${tex(b)})\\end{gathered}`;

const chainTex = (f, env) =>
  reduceSteps(f, env)
    .map((st) => st.plain)
    .join(' = ');

// blanks-de-morgan
const B1_OP = equivalent('~(r | ~s)', '~r & ~~s') ? '\\land' : '\\lor';
const B1_LAST = equivalent('~~s', 's') ? 's' : '\\neg s';
const B2_ROW = { p: true, q: false };
const B3_OPTIONS = ['p | ~q', '~p | q', 'p & ~q', '~p | ~q'];
const B3_KEYS = B3_OPTIONS.filter((f) => equivalent(f, '~(~p & q)', PQ));
must(B3_KEYS.length === 1, 'exactly one equivalent chip');

// try-negate: p = "the commit has a test", q = "the commit has a reviewer"
const NEG_CHOICES = [
  { id: 'a', f: '~p & ~q', label: 'The commit has no test and no reviewer.', why: 'De Morgan: $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$. To fail “at least one”, both must be missing.' },
  { id: 'b', f: '~p | ~q', label: 'The commit has no test or no reviewer.', why: 'That is $\\neg p \\lor \\neg q$: the negation moved inside but the “or” was not flipped. A commit with a test and no reviewer satisfies it, yet the original sentence is true there.' },
  { id: 'c', f: 'p & q', label: 'The commit has a test and a reviewer.', why: 'The connective flipped but the negation vanished. This is $p \\land q$, which even implies the original.' },
  { id: 'd', f: '~p | q', label: 'The commit has no test, or it has a reviewer.', why: 'Only the first part was negated. With a test and a reviewer this is true, and so is the original, so it cannot be its negation.' },
];
const NEG_ANSWER = NEG_CHOICES.filter((c) => equivalent(c.f, '~(p | q)', PQ));
must(NEG_ANSWER.length === 1, 'exactly one correct negation');

// ---------------------------------------------------------------- workout: find a separating row

const REFUTE_POOL = [
  ['(p -> r) & (q -> r)', '(p & q) -> r'],
  ['p -> (q -> r)', '(p -> q) -> r'],
  ['(p & q) | r', 'p & (q | r)'],
  ['~(p -> q)', '~p -> ~q'],
  ['(p | q) -> r', 'p | (q -> r)'],
  ['~(p & q) | r', '~p & (~q | r)'],
  ['p ^ (q | r)', '(p ^ q) | r'],
];
REFUTE_POOL.forEach(([a, b]) => must(!equivalent(a, b, PQR), `${a} vs ${b} must differ`));

const rename = (src, map) => src.replace(/[pqr]/g, (c) => map[c]);

function refuteItem([a, b]) {
  const vars = varsOf(a, b).sort();
  const rows = differ(a, b, vars);
  const keys = rows.map((env) => envKey(env, vars));
  const w = rows[0];
  const valA = evaluate(a, w);
  const others = keys.slice(1);
  const has = (op) => a.includes(op) || b.includes(op);
  const reminder = has('^') ? '\n\n$\\oplus$ is exclusive or: true when exactly one side is true.' : '';
  return {
    prompt:
      `Show that these two formulas are **not** logically equivalent:\n\n$$${tex(a)} \\qquad\\text{and}\\qquad ${tex(b)}$$\n\n` +
      `Give one assignment of $(${vars.join(', ')})$ under which they have different truth values. Type the values in that order as letters, T or F (no spaces needed).` +
      reminder,
    answer: { type: 'text', accept: keys.flatMap(keyForms) },
    hints: [
      'Pick one side and ask which rows make it false. Then evaluate the other side in those rows.',
      `${rows.length} of the ${2 ** vars.length} rows work. ` +
        (has('->')
          ? 'A conditional is false only when its left side is true and its right side false: start there.'
          : 'An “and” is false as soon as one part is false, and an “or” is true as soon as one part is true: use that to make one side false.'),
    ],
    solution: [
      `Take $${envTex(w, vars)}$, substitute it into both sides and evaluate one connective at a time.`,
      `Left side: $${chainTex(a, w)}$.`,
      `Right side: $${chainTex(b, w)}$.`,
      `The left side is $${tv(valA)}$ and the right side is $${tv(!valA)}$, so the formulas are not equivalent. One row is all it takes.` +
        (others.length ? ` Other rows that also work: ${others.map((k) => `\`${k}\``).join(', ')}.` : ''),
    ],
  };
}
const REFUTE_FIXED = refuteItem(REFUTE_POOL[0]);

// ---------------------------------------------------------------- scene helpers

const DM_SIZE = 44;
/** Left edge of the text column beside the not-equivalent table. */
const NE_X = 672;

/** A De Morgan row: the kept original on the left, a moving copy on top of it, the hidden target layout on the right. */
function dmRow(s, left, right, y) {
  const row = (list, x) => s.symbols(list, { x, y, size: DM_SIZE, visible: false });
  return { src: row(left, 250), mover: row(left, 250), dst: row(right, 710), eq: s.tex('\\equiv', { x: 480, y, size: DM_SIZE, visible: false }) };
}

/** ¬ ( a ∘ b ) → ¬ a ∘' ¬ b: the ¬ and a twin travel onto the letters, the parentheses dissolve, the connective flips. */
async function pushNot(s, r, flipped) {
  await s.all(...r.src.map((m, i) => m.fadeIn({ delay: i * 60 })));
  await r.eq.fadeIn();
  r.mover.forEach((m) => m.show());
  const [neg, open, a, op, b, close] = r.mover;
  const twin = s.tex('\\neg', { x: neg.x, y: neg.y, size: DM_SIZE, anchor: [0, 0.5], color: C.yellow });
  await neg.recolor(C.yellow);
  const to = (m, k, duration = 850) => m.moveTo(r.dst[k].x, r.dst[k].y, { duration });
  await s.all(to(neg, 0), to(twin, 3, 1050), to(a, 1), to(op, 2), to(b, 4), open.fadeOut({ duration: 350 }), close.fadeOut({ duration: 350 }));
  await op.swap(flipped);
  await s.all(op.recolor(C.green), neg.recolor(C.ink), twin.recolor(C.ink));
}

/** A label centered under a truth-table column. */
function colLabel(s, t, key, str, color) {
  const b = t.colBox(key);
  return s.text(str, { x: b.cx, y: b.y + b.h + 34, size: 30, color, weight: 600, visible: false });
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'equivalence',
  title: 'Logical equivalence',
  goals: [
    'Recognize tautologies and contradictions, and refute either claim with one row',
    'Show two compound propositions are logically equivalent with a truth table',
    'Show two propositions are not equivalent with a single truth assignment',
    'Negate “and” and “or” with De Morgan’s laws, in symbols and in English',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'always-never',
      title: 'Always true, never true',
      scene(s) {
        const guard = s.code('if (n > 0 || n <= 0) send();', { lang: 'c', x: 480, y: 75, size: 30, visible: false });
        const loop = s.code('while (done && !done) retry();', { lang: 'c', x: 480, y: 145, size: 30, visible: false });
        const t = s.truthTable({
          x: 540,
          y: 337,
          size: 36,
          vars: ['p'],
          cols: [
            { tex: '\\neg p', key: 'not', fn: (v) => evaluate('~p', v) },
            { tex: tex(TAUT), key: 'taut', fn: (v) => evaluate(TAUT, v) },
            { tex: tex(CONTRA), key: 'contra', fn: (v) => evaluate(CONTRA, v) },
          ],
          visible: false,
        });
        const left = (str, y) => s.text(str, { x: 60, y, size: 30, anchor: [0, 0.5], color: C.muted, visible: false });
        const leg1 = left('$p$: $n > 0$', 297);
        const leg2 = left('$p$: done', 357);
        const note = s.text('Most propositions are neither.', { y: 535, size: 30, color: C.blue, visible: false });
        const ops = s.text('in code: || is $\\lor$, && is $\\land$, ! is $\\neg$', { y: 200, size: 28, color: C.muted, visible: false });
        return { guard, loop, t, leg1, leg2, note, ops };
      },
      steps: [
        {
          say: 'Here is a guard a linter would flag: $n > 0${n is greater than zero}, or $n \\le 0${n is at most zero}. Whatever the value of $n${n}, the test passes.',
          do: (s, o) => s.all(o.guard.fadeIn({ shift: [0, 12] }), o.ops.fadeIn({ delay: 400 })),
        },
        {
          say: 'Call $n > 0${n greater than zero} the proposition $p${p}. The guard is $p \\lor \\neg p${p or not p}, true in both rows of its table. A proposition that is true in every row is a tautology.',
          do: async (s, o) => {
            await s.all(o.leg1.fadeIn(), o.t.fadeIn());
            await o.t.fillColumn('not', { gap: 180 });
            await o.t.fillColumn('taut', { gap: 220 });
            await o.t.highlightCol('taut', 'green');
            o.tl = colLabel(s, o.t, 'taut', 'tautology', C.green);
            await o.tl.fadeIn({ shift: [0, -10] });
          },
          hold: 2500,
        },
        {
          say: 'The opposite kind never holds. A loop that runs while done and not done never runs at all: $p \\land \\neg p${p and not p} is false in every row, a contradiction.',
          do: async (s, o) => {
            await s.all(o.loop.fadeIn({ shift: [0, 12] }), o.leg2.fadeIn());
            await o.t.fillColumn('contra', { gap: 220 });
            await o.t.highlightCol('contra', 'red');
            o.cl = colLabel(s, o.t, 'contra', 'contradiction', C.red);
            await o.cl.fadeIn({ shift: [0, -10] });
          },
        },
        {
          say: 'Most propositions are neither: true in some rows and false in others. Those are the ones whose value really depends on the input.',
          do: (s, o) => o.note.fadeIn({ shift: [0, 12] }),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'classify-table',
      title: 'Let the table decide',
      scene(s) {
        const t = s.truthTable({
          x: 400,
          y: 310,
          size: 30,
          vars: PQR,
          cols: [
            { tex: tex(IMP1), key: 'imp1', fn: (v) => evaluate(IMP1, v) },
            { tex: tex(IMP2), key: 'imp2', fn: (v) => evaluate(IMP2, v) },
            { tex: stacked(IMP1, IMP2, '\\lor'), key: 'main', fn: (v) => evaluate(CHAIN, v) },
          ],
          visible: false,
        });
        const rows = s.text(`${2 ** PQR.length} rows`, { x: 778, y: 115, size: 30, anchor: [0, 0.5], color: C.muted, visible: false });
        const rule = s.text('$p \\to q$ is F only when $p$ is T and $q$ is F', { x: 840, y: 226, size: 28, width: 150, color: C.muted, visible: false });
        const stamp = s.text('tautology', { x: 840, y: 350, size: 32, color: C.green, weight: 700, visible: false });
        const qT = s.text('$q$ true', { x: 835, y: 420, size: 30, color: C.blue, weight: 600, visible: false });
        const qF = s.text('$q$ false', { x: 835, y: 480, size: 30, color: C.teal, weight: 600, visible: false });
        return { t, rows, rule, stamp, qT, qF };
      },
      steps: [
        {
          say: 'Is $(p \\to q) \\lor (q \\to r)${if p then q, or, if q then r} a tautology? It is hard to tell by staring, so build the table: three variables, eight rows.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.rows.fadeIn();
          },
        },
        {
          say: 'Fill the two conditionals first. Each is false in exactly two rows, where its left side is true and its right side is false.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await o.t.fillColumn('imp1', { gap: 110 });
            await o.t.fillColumn('imp2', { gap: 110 });
          },
          hold: 2500,
        },
        {
          say: 'Now the or. It would be false only where both conditionals are false, and that never happens in the same row. Every entry is true.',
          do: async (s, o) => {
            await o.t.fillColumn('main', { gap: 120 });
            await o.t.highlightCol('main', 'green');
            await s.all(...column(CHAIN, PQR).map((b, i) => o.t.markRow(i, b ? '✓' : '✗')));
            await o.stamp.fadeIn({ shift: [0, -10] });
            await o.stamp.indicate({ color: C.green });
          },
          hold: 2500,
        },
        {
          say: 'Here is the reason in words. If $q${q} is true, the first conditional holds; if $q${q} is false, the second one does.',
          do: async (s, o) => {
            await o.t.clear();
            const envs = assignments(PQR);
            await s.all(...envs.map((env, i) => o.t.highlightCell(i, env.q ? 'imp1' : 'imp2', env.q ? 'blue' : 'teal')));
            await o.qT.fadeIn();
            await o.qF.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'one-row',
      title: 'One row is enough to say no',
      scene(s) {
        const f = s.tex(tex(NEITHER), { y: 75, size: 44, visible: false });
        const divider = s.line(480, 135, 480, 470, { color: C.muted, width: 2, visible: false });
        const side = (x, env, steps, label, color) => ({
          head: s.tex(envTex(env, PQ), { x, y: 165, size: 32, color: C.blue, visible: false }),
          lines: steps.map((st, k) => s.tex(st.tex, { x, y: 232 + 62 * k, size: 34, visible: false })),
          stamp: s.stamp(label, { x, y: 440, color, size: 30 }),
        });
        const L = side(250, FALSE_ROW, FALSE_STEPS, 'not a tautology', 'red');
        const R = side(710, TRUE_ROW, TRUE_STEPS, 'not a contradiction', 'blue');
        const note = s.text('“Always” needs every row; “not always” needs one.', { y: 530, size: 30, visible: false });
        return { f, divider, L, R, note };
      },
      steps: [
        {
          say: 'Is $(p \\lor q) \\to p${p or q, implies p} a tautology? To say yes, you would check every row. To say no, one row is enough.',
          do: (s, o) => o.f.write({ duration: 1000 }),
        },
        {
          say: 'Try $p${p} false and $q${q} true. The or is true and the conclusion is false, so the whole conditional is false: not a tautology.',
          do: async (s, o) => {
            await s.all(o.divider.draw({ duration: 500 }), o.L.head.fadeIn());
            await s.stagger(o.L.lines.map((m) => () => m.fadeIn({ shift: [0, 10] })), 700);
            await o.L.stamp.slam();
          },
          hold: 2500,
        },
        {
          say: 'Is it a contradiction, then? Again one row settles it: with both true, it comes out true.',
          do: async (s, o) => {
            await o.R.head.fadeIn();
            await s.stagger(o.R.lines.map((m) => () => m.fadeIn({ shift: [0, 10] })), 700);
            await o.R.stamp.slam();
          },
          hold: 2500,
        },
        {
          say: 'So it is neither. Proving “always” takes every row, but refuting it takes a single row, a counterexample.',
          do: (s, o) => o.note.fadeIn({ shift: [0, 12] }),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-classify',
      kind: 'try',
      title: 'Tautology, contradiction, or neither?',
      say: 'Your turn. Decide whether this one is a tautology, a contradiction, or neither.',
      prompt: `Classify the proposition $$${tex(TRY_F)}$$`,
      answer: { type: 'choice', value: CLASS_ID[TRY_KIND] },
      choices: [
        { id: 'taut', label: 'A tautology', why: 'A tautology is true in every row, but with $p = q = \\mathrm{T}$ the conditional $p \\to q$ is true, so its negation is false and so is the whole “and”.' },
        { id: 'contra', label: 'A contradiction', why: '$\\neg(p \\to q)$ is true only when $p$ is true and $q$ is false, but the second part needs $q$ true. No row satisfies both, so it is false in every row.' },
        { id: 'neither', label: 'Neither', why: '“Neither” needs at least one true row. The only row where $\\neg(p \\to q)$ holds is $p = \\mathrm{T}, q = \\mathrm{F}$, and there $q$ is false, so the “and” fails.' },
      ],
      hint: 'When is $\\neg(p \\to q)$ true? Then look at what the second part needs.',
      solution: [
        'A conditional is false only when its left side is true and its right side false, so $\\neg(p \\to q)$ is true only in the row $p = \\mathrm{T}, q = \\mathrm{F}$.',
        tableTex(PQ, [
          ['p \\to q', 'p -> q'],
          ['\\neg(p \\to q)', '~(p -> q)'],
          [tex(TRY_F), TRY_F],
        ]),
        'The final column is false in every row, so the proposition is a **contradiction**.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'refactor',
      title: 'Same behaviour on every input',
      scene(s) {
        const c1 = s.code('if (a != b) sync();', { lang: 'c', x: 480, y: 75, size: 30, visible: false });
        const c2 = s.code('if ((a && !b) || (!a && b)) sync();', { lang: 'c', x: 480, y: 140, size: 30, visible: false });
        const q = s.text(`Safe to swap? Only if they agree on all ${assignments(PQ).length} inputs.`, { y: 210, size: 30, color: C.yellow, visible: false });
        const def = s.defCard({
          y: 360,
          width: 820,
          title: 'Logical equivalence',
          body: 'Propositions $A$ and $B$ are **logically equivalent**, written $A \\equiv B$, if they have the same truth value under every assignment of truth values to their variables.',
          visible: false,
        });
        const bic = s.text('$A \\equiv B$ exactly when $A \\leftrightarrow B$ is a tautology.', { y: 505, size: 30, color: C.blue, visible: false });
        const iff = s.text('$A \\leftrightarrow B$ is T exactly when $A$ and $B$ have the same truth value', { y: 550, size: 28, color: C.muted, visible: false });
        return { c1, c2, q, def, bic, iff };
      },
      steps: [
        {
          say: 'Two versions of the same guard. The first syncs when the flags differ; the second spells that out: a and not b, or not a and b.',
          do: async (s, o) => {
            await o.c1.fadeIn({ shift: [0, 10] });
            await o.c2.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Can a refactor swap one for the other? Only if they agree on every possible input, and with two booleans there are just four.',
          do: (s, o) => o.q.fadeIn(),
        },
        {
          say: 'That is logical equivalence: the same truth value under every assignment. We write $A \\equiv B${A is equivalent to B}.',
          do: (s, o) => o.def.reveal(),
          hold: 2500,
        },
        {
          say: 'The sign $\\equiv${equivalent} is not a connective inside a formula; it is a claim about two formulas. It holds exactly when $A \\leftrightarrow B${A if and only if B} is a tautology.',
          do: async (s, o) => {
            await o.bic.fadeIn({ shift: [0, 10] });
            await o.iff.fadeIn();
          },
          hold: 2500,
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'table-check',
      title: 'Checking an equivalence row by row',
      scene(s) {
        const t = s.truthTable({
          x: 480,
          y: 240,
          size: 30,
          vars: PQ,
          cols: [
            { tex: tex(XOR), key: 'L', fn: (v) => evaluate(XOR, v) },
            { tex: tex(XOR_A), key: 'a', fn: (v) => evaluate(XOR_A, v) },
            { tex: tex(XOR_B), key: 'b', fn: (v) => evaluate(XOR_B, v) },
            { tex: stacked(XOR_A, XOR_B, '\\lor'), key: 'R', fn: (v) => evaluate(XOR_EXP, v) },
          ],
          visible: false,
        });
        const eq = s.tex(`${tex(XOR)} \\equiv ${tex(XOR_EXP)}`, { y: 440, size: 40, color: C.green, visible: false });
        const safe = s.text('The refactor is safe.', { y: 515, size: 30, visible: false });
        const flags = s.text('$p$: a is true, $q$: b is true', { y: 450, size: 28, color: C.muted, visible: false });
        const xor = s.text('$\\oplus$: exclusive or, true when exactly one side is true', { y: 500, size: 28, color: C.muted, visible: false });
        return { t, eq, safe, flags, xor };
      },
      steps: [
        {
          say: 'Write the flags as $p${p} and $q${q}. The first guard is $p \\oplus q${p x-or q}: true when exactly one of them is true.',
          do: async (s, o) => {
            await s.all(o.t.fadeIn(), o.flags.fadeIn(), o.xor.fadeIn({ delay: 300 }));
            await o.t.fillColumn('L', { gap: 160 });
          },
        },
        {
          say: 'For the second, build the two pieces: $p \\land \\neg q${p and not q}, then $\\neg p \\land q${not p and q}. Each is true in just one row.',
          do: async (s, o) => {
            await o.t.fillColumn('a', { gap: 130 });
            await o.t.fillColumn('b', { gap: 130 });
          },
          hold: 2500,
        },
        {
          say: 'Their or is the second guard.',
          do: (s, o) => o.t.fillColumn('R', { gap: 160 }),
        },
        {
          say: 'Compare the final columns row by row. They match in all four rows, so the guards are equivalent and the refactor is safe.',
          do: async (s, o) => {
            await s.all(o.t.highlightCol('L', 'green'), o.t.highlightCol('R', 'green'), o.flags.fadeOut(), o.xor.fadeOut());
            for (let i = 0; i < XOR_MATCH.length; i++) await o.t.markRow(i, XOR_MATCH[i] ? '✓' : '✗');
            await o.eq.write({ duration: 1000 });
            await o.safe.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'not-equivalent',
      title: 'The trap: agreeing most of the time',
      scene(s) {
        const code = s.code('if (owner || editor && unlocked) save();', { lang: 'c', x: 480, y: 65, size: 30, visible: false });
        const t = s.truthTable({
          x: 346,
          y: 335,
          size: 30,
          vars: PQR,
          cols: [
            { tex: tex('p | q'), key: 'pq', fn: (v) => evaluate('p | q', v) },
            { tex: 'A', key: 'A', fn: (v) => evaluate(MEANT, v) },
            { tex: tex('q & r'), key: 'qr', fn: (v) => evaluate('q & r', v) },
            { tex: 'B', key: 'B', fn: (v) => evaluate(CODED, v) },
          ],
          visible: false,
        });
        const left = (str, y, opts = {}) => s.text(str, { x: NE_X, y, size: 30, anchor: [0, 0.5], align: 'left', visible: false, ...opts });
        const legA = left('meant:', 135);
        const fA = left(`$A = ${tex(MEANT)}$`, 175);
        const legB = left('code:', 230);
        const fB = left(`$B = ${tex(CODED)}$`, 270);
        const vars = left('$p$: owner, $q$: editor, $r$: unlocked', 340, { size: 28, color: C.muted, width: 920 - NE_X });
        const w = left('$p = q = \\mathrm{T},\\ r = \\mathrm{F}$', 420, { size: 28, color: C.blue });
        const wv = left(`$A = ${tv(evaluate(MEANT, PREC_W))},\\ B = ${tv(evaluate(CODED, PREC_W))}$`, 465);
        const stamp = s.stamp('not equivalent', { x: NE_X + 120, y: 530, color: 'red', size: 30 });
        return { code, t, legA, fA, legB, fB, vars, w, wv, stamp };
      },
      steps: [
        {
          say: 'A classic bug. The author meant: owner or editor, and in either case unlocked. But and binds tighter than or, so the code says: owner, or editor and unlocked.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 10] });
            await s.all(o.legA.fadeIn({ shift: [-10, 0] }), o.fA.fadeIn({ shift: [-10, 0] }));
            await s.all(o.legB.fadeIn({ shift: [-10, 0] }), o.fB.fadeIn({ shift: [-10, 0] }));
            await o.vars.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Are $A${A} and $B${B} equivalent? Build both columns, each after its helper: $p \\lor q${p or q} comes before $A${A}, and $q \\land r${q and r} before $B${B}.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('pq', { gap: 80 });
            await o.t.fillColumn('A', { gap: 80 });
            await o.t.fillColumn('qr', { gap: 80 });
            await o.t.fillColumn('B', { gap: 80 });
          },
          hold: 3000,
        },
        {
          say: 'They agree in six of the eight rows. That proves nothing: equivalence needs every row.',
          do: async (s, o) => {
            await s.all(...PREC_MATCH.map((same, i) => (same ? o.t.markRow(i, '✓') : o.t.highlightRows(i, 'red'))));
            await s.all(...PREC_MATCH.map((same, i) => (same ? null : o.t.markRow(i, '✗'))).filter(Boolean));
          },
        },
        {
          say: 'One disagreeing row settles it. Take $p${p} and $q${q} true and $r${r} false: an owner editing a locked file. $A${A} is false but $B${B} is true, so the code lets them save.',
          do: async (s, o) => {
            await o.t.highlightRows(PREC_WI, 'yellow');
            await o.w.fadeIn({ shift: [-10, 0] });
            await o.wv.fadeIn({ shift: [-10, 0] });
            await o.stamp.slam();
          },
          hold: 2500,
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-refute',
      kind: 'workout',
      title: 'Find the separating row',
      say: 'Your turn to break an equivalence. Find one assignment where the two sides disagree.',
      ...REFUTE_FIXED,
      generate(rand) {
        const pair = rand.pick(REFUTE_POOL);
        const names = rand.shuffle(PQR);
        const map = { p: names[0], q: names[1], r: names[2] };
        return refuteItem(pair.map((f) => rename(f, map)));
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'de-morgan',
      title: 'De Morgan’s laws',
      scene(s) {
        const r1 = dmRow(s, ['\\neg', '(', 'p', '\\;\\land\\;', 'q', ')'], ['\\neg', 'p', '\\;\\lor\\;', '\\neg', 'q'], 95);
        const r2 = dmRow(s, ['\\neg', '(', 'p', '\\;\\lor\\;', 'q', ')'], ['\\neg', 'p', '\\;\\land\\;', '\\neg', 'q'], 190);
        const c1 = s.code('if (!(admin || owner)) deny();', { lang: 'c', x: 480, y: 310, size: 30, visible: false });
        const c2 = s.code('if (!admin && !owner) deny();', { lang: 'c', x: 480, y: 375, size: 30, visible: false });
        const rule = s.text('Negation moves inside and flips $\\land$ with $\\lor$.', { y: 490, size: 32, color: C.blue, visible: false });
        const DM_COLS = ['p & q', DM[0][0], '~p', '~q', DM[0][1]];
        const t = s.truthTable({
          x: 480,
          y: 385,
          size: 30,
          vars: PQ,
          cols: DM_COLS.map((f, k) => ({ tex: tex(f), key: `c${k}`, fn: (v) => evaluate(f, v) })),
          visible: false,
        });
        const names = s.text('$p$: admin, $q$: owner', { y: 432, size: 28, color: C.muted, visible: false });
        return { r1, r2, c1, c2, rule, t, names };
      },
      steps: [
        {
          say: 'De Morgan’s laws say how to negate an and. The not moves onto each part and the and becomes an or: not both means at least one fails.',
          do: (s, o) => pushNot(s, o.r1, '\\;\\lor\\;'),
        },
        {
          say: 'Negating an or works the same way: not either one means both fail.',
          do: (s, o) => pushNot(s, o.r2, '\\;\\land\\;'),
        },
        {
          say: 'Why is the first law true? Check it with a table: build $\\neg(p \\land q)${not, p and q} and $\\neg p \\lor \\neg q${not p, or not q} column by column. The two final columns match in all four rows.',
          do: async (s, o) => {
            await o.t.fadeIn();
            for (let k = 0; k < 5; k++) await o.t.fillColumn(`c${k}`, { gap: 110 });
            await s.all(o.t.highlightCol('c1', 'green'), o.t.highlightCol('c4', 'green'));
            const same = assignments(PQ).map((env) => evaluate(DM[0][0], env) === evaluate(DM[0][1], env));
            await s.all(...same.map((b, i) => o.t.markRow(i, b ? '✓' : '✗')));
          },
          hold: 3000,
        },
        {
          say: 'In code, a guard that denies anyone who is neither an admin nor the owner can be written either way.',
          do: async (s, o) => {
            await o.t.fadeOut();
            await o.c1.fadeIn({ shift: [0, 10] });
            await o.c2.fadeIn({ shift: [0, 10] });
            await o.names.fadeIn();
          },
        },
        {
          say: 'The rule to remember: negation moves inside, and the two connectives trade places.',
          do: (s, o) => o.rule.fadeIn({ shift: [0, 10] }),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-de-morgan',
      kind: 'blanks',
      title: 'Push the negation in',
      say: 'Try De Morgan on formulas that already contain a negation. Move the not in, flip the connective, then tidy up.',
      prompt: 'Fill each blank. Use De Morgan’s laws, and remember that two negations cancel: $\\neg\\neg s \\equiv s$.',
      lines: [
        [
          '\\neg(r \\lor \\neg s) \\equiv \\neg r',
          { id: 'op', chips: ['\\land', '\\lor'], answer: B1_OP, hint: 'Negating an “or” turns it into an “and”.' },
          '\\neg\\neg s \\equiv \\neg r \\land {}',
          { id: 'last', chips: ['s', '\\neg s'], answer: B1_LAST, hint: 'Two negations cancel.' },
        ],
        [
          'p = \\mathrm{T},\\ q = \\mathrm{F}:\\quad \\neg(p \\land q) = ',
          { id: 'lhs', chips: [TT, FF], answer: tv(evaluate(DM[0][0], B2_ROW)), hint: '$p \\land q$ is false here, and the negation flips it.' },
          ',\\quad \\neg p \\lor \\neg q = ',
          { id: 'rhs', chips: [TT, FF], answer: tv(evaluate(DM[0][1], B2_ROW)), hint: '$\\neg q$ is true, which is enough for “or”.' },
        ],
        [
          '\\neg(\\neg p \\land q) \\equiv {}',
          { id: 'pick', chips: B3_OPTIONS.map((f) => tex(f)), answer: tex(B3_KEYS[0]), hint: 'Negate each part and flip the “and”; then the two negations on $p$ cancel.' },
        ],
      ],
      solution: [
        `$\\neg(r \\lor \\neg s) \\equiv \\neg r ${B1_OP} \\neg\\neg s \\equiv \\neg r \\land ${B1_LAST}$: De Morgan (the negation moves inside and the “or” becomes “and”), then the two negations on $s$ cancel.`,
        `At $p = \\mathrm{T}, q = \\mathrm{F}$: $${chainTex(DM[0][0], B2_ROW)}$ and $${chainTex(DM[0][1], B2_ROW)}$. They agree, as De Morgan promises.`,
        `$\\neg(\\neg p \\land q) \\equiv \\neg\\neg p \\lor \\neg q \\equiv ${tex(B3_KEYS[0])}$.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'de-morgan-english',
      title: 'De Morgan in English',
      scene(s) {
        const line = (str, y, color) => s.text(str, { y, size: 30, font: 'serif', italic: true, width: 860, color, visible: false });
        const e1 = line('“It is not true that the server is up and the cache is warm.”', 80);
        const f1 = s.tex(`${tex(DM[0][0])} \\equiv ${tex(DM[0][1])}`, { x: 410, y: 148, size: 38, visible: false });
        const n1 = s.text('$p$: server up\n$q$: cache warm', { x: 650, y: 148, size: 28, anchor: [0, 0.5], align: 'left', color: C.muted, visible: false });
        const e2 = line('“The server is down or the cache is cold.”', 213, C.green);
        const e3 = line('“The job neither timed out nor crashed.”', 310);
        const f2 = s.tex(`${tex(DM[1][1])} \\equiv ${tex(DM[1][0])}`, { x: 410, y: 375, size: 38, visible: false });
        const n2 = s.text('$p$: timed out\n$q$: crashed', { x: 650, y: 375, size: 28, anchor: [0, 0.5], align: 'left', color: C.muted, visible: false });
        const e4 = line('“It is not the case that the job timed out or crashed.”', 440, C.green);
        const note = s.text('Careful: “down” must mean exactly “not up”.', { y: 530, size: 30, color: C.yellow, visible: false });
        return { e1, f1, n1, e2, e3, f2, n2, e4, note };
      },
      steps: [
        {
          say: 'English hides De Morgan everywhere. It is not true that the server is up and the cache is warm. With $p${p} for the server being up and $q${q} for a warm cache, that is not, p and q.',
          do: async (s, o) => {
            await o.e1.fadeIn();
            await s.all(o.f1.write({ duration: 1000 }), o.n1.fadeIn({ delay: 300 }));
          },
        },
        {
          say: 'Push the not inside: the server is down, or the cache is cold. At least one of the two failed.',
          do: (s, o) => o.e2.fadeIn({ shift: [0, 10] }),
        },
        {
          say: '“Neither, nor” is De Morgan the other way round. The job neither timed out nor crashed is not p and not q, which is not, p or q.',
          do: async (s, o) => {
            await o.e3.fadeIn();
            await s.all(o.f2.write({ duration: 1000 }), o.n2.fadeIn({ delay: 300 }));
          },
        },
        {
          say: 'So: it is not the case that the job timed out or crashed. One caution: “down” is the negation of “up” only if a server has no third state.',
          do: async (s, o) => {
            await o.e4.fadeIn({ shift: [0, 10] });
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'de-morgan-trap',
      title: 'The trap: keeping the “and”',
      scene(s) {
        const wrong = s.tex(`${tex(WRONG[0])} \\equiv \\neg p \\part{op}{\\land} \\neg q`, { y: 85, size: 44, visible: false });
        const eng = s.text('“The server is not up and the cache is not warm.”', { y: 160, size: 30, font: 'serif', italic: true, visible: false });
        const row = s.tex(`${envTex(TRAP_ROW, PQ)}\\quad(\\text{up, cold})`, { y: 250, size: 32, color: C.blue, visible: false });
        const lhs = s.tex(chainTex(WRONG[0], TRAP_ROW), { y: 315, size: 34, visible: false });
        const rhs = s.tex(chainTex(WRONG[1], TRAP_ROW), { y: 375, size: 34, visible: false });
        const stamp = s.stamp('not equivalent', { x: 480, y: 455, color: 'red', size: 30 });
        const fix = s.tex(`${tex(DM[0][0])} \\equiv \\neg p \\part{op}{\\lor} \\neg q`, { y: 535, size: 36, color: C.green, visible: false });
        return { wrong, eng, row, lhs, rhs, stamp, fix };
      },
      steps: [
        {
          say: 'Here is the trap: keeping the and. It sounds natural, the server is not up and the cache is not warm, but it claims much more than the original.',
          do: async (s, o) => {
            await o.wrong.write({ duration: 1000 });
            await s.ring([o.wrong, 'op'], { color: 'red' });
            await o.eng.fadeIn();
          },
        },
        {
          say: 'One row refutes it. With the server up and the cache cold, the left side is true and the right side is false.',
          do: async (s, o) => {
            await o.row.fadeIn();
            await o.lhs.fadeIn({ shift: [0, 10] });
            await o.rhs.fadeIn({ shift: [0, 10] });
            await o.stamp.slam();
            await s.strike(o.wrong, { width: 5 });
          },
        },
        {
          say: 'The fix: flip the connective as the not moves in.',
          do: async (s, o) => {
            await o.fix.write({ duration: 900 });
            await o.fix.color('op', C.yellow);
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'try-negate',
      kind: 'try',
      title: 'Negate it in English',
      say: 'Now negate an English sentence. Watch the connective.',
      prompt: 'A merge rule says: “The commit has a test or the commit has a reviewer.” Which sentence is its negation?',
      answer: { type: 'choice', value: NEG_ANSWER[0].id },
      choices: NEG_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Let $p$ be “has a test” and $q$ be “has a reviewer”. The rule is $p \\lor q$; what is $\\neg(p \\lor q)$?',
      solution: [
        'With $p$ = “the commit has a test” and $q$ = “the commit has a reviewer”, the rule is $p \\lor q$.',
        'By De Morgan, $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$: **the commit has no test and no reviewer.** Equivalently, it has neither a test nor a reviewer.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'cp-equivalence',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain this in your own words.',
      prompt: 'How do you show that two propositions are logically equivalent, and how do you show they are **not**? Why does one job need every row of the truth table while the other needs only one?',
      points: [
        'Equivalent means the same truth value under every assignment, so every row must be checked (compare the two final columns).',
        'Not equivalent only needs one assignment where the two sides differ: a single counterexample row.',
        'The same asymmetry holds for tautologies: “always true” needs every row, “not a tautology” needs one false row.',
        '$A \\equiv B$ exactly when $A \\leftrightarrow B$ is a tautology.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Tautology: true in every row. Contradiction: false in every row.', 110),
          recapItem(s, '• $A \\equiv B$: the same truth value in every row.', 200),
          recapItem(s, '• To refute “always” or “equivalent”, one row is enough.', 290),
          recapItem(s, '• De Morgan: $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q$ and $\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$.', 380),
          recapItem(s, 'Next: the laws of logic, which prove equivalences without a table.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A tautology is true in every row, a contradiction is false in every row, and most propositions are neither.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Two propositions are equivalent when their final columns match in every row, and one disagreeing row is enough to refute it.',
          do: async (s, o) => {
            await o.items[1].fadeIn({ shift: [-16, 0] });
            await o.items[2].fadeIn({ shift: [-16, 0] });
          },
        },
        {
          say: 'De Morgan’s laws negate an and or an or: the not moves inside and the connective flips, in symbols and in English.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: the laws of logic, which let you prove an equivalence without drawing a table.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
