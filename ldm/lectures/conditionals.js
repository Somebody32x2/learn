/**
 * Lecture 2 · Conditionals and biconditionals (ldm/PLAN.md). CSE 2400 schedule: Aug 25.
 *
 * Beat design:
 *   promise           "if you push to main, then the tests run": four situations stamped kept / broken
 *   cond-table        the same four rows become the p → q column; hypothesis, conclusion, the one F row, vacuous truth
 *   phrasings         eight English phrasings of p → q in a grid; "only if", sufficient and necessary ringed
 *   try-only-if       (try) "you can merge only if the checks pass" in symbols
 *   unless            "the job retries unless it is cancelled" = ¬c → r; its column matches r ∨ c
 *   converse-inverse-contrapositive  the symbols of p → q move and gain ¬ to build the three relatives, with English
 *   converse-trap     the trap: all four in one table; statement ≡ contrapositive, converse ≡ inverse ≢ statement
 *   blanks-relatives  (blanks) converse / inverse / contrapositive of a login rule, and which one is equivalent
 *   biconditional     p ↔ q as both directions at once; same truth value; ¬(p ⊕ q); English phrasings
 *   compound-eval     the full precedence ladder; ¬p → q ∧ r reduced one operator at a time
 *   workout-eval      (workout, generate) three compound propositions with → and ↔ at one assignment
 *   partial           three propositions with only some values known: settled T, unknown, settled F
 *   workout-partial   (workout, generate) T, F or cannot be determined from a partial assignment
 *   explain-only-if   (explain) why "p only if q" is p → q, and why a false hypothesis gives T
 *   recap             four lines and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { TT, FF, tv, letter, evaluate, assignments, rowsWhere, differ, equivalent, tex, reduceSteps, ttCol, tableTex, envTex, keyForms, partialValue, completions, substitute, varsOf, recapItem } from './_logic-lib.js';

// ---------------------------------------------------------------- data (pure, computed)

const PQ = ['p', 'q'];
const PQR = ['p', 'q', 'r'];
const IMP = 'p -> q';

// promise / cond-table
const PROMISE = assignments(PQ).map((env) => ({ env, kept: evaluate(IMP, env) }));
const IMP_FALSE = rowsWhere((e) => !evaluate(IMP, e), PQ);
const VACUOUS = rowsWhere((e) => !e.p, PQ);
if (IMP_FALSE.join() !== '1' || !VACUOUS.every((i) => PROMISE[i].kept)) throw new Error('conditionals: conditional table changed');

// try-only-if: "You can merge the pull request only if the checks pass."  m: you merge, c: the checks pass
// (the converse and inverse are named only in beat 6, so these `why`s describe them without the names)
const ONLY_IF_KEY = 'm -> c';
const ONLY_IF_CHOICES = [
  { id: 'a', f: 'm -> c', why: '“Only if” introduces the conclusion. The sentence rules out exactly one thing: merging while the checks fail.' },
  { id: 'b', f: 'c -> m', why: 'That turns the arrow around. Passing checks are required for a merge; they do not force one.' },
  { id: 'c', f: 'm <-> c', why: '“Only if” is one direction. Nothing says that passing checks lead to a merge.' },
  { id: 'd', f: '~m -> ~c', why: 'That says: if you did not merge, the checks failed. It is false when the checks pass and nobody merges, which the rule allows.' },
];
const ONLY_IF_ANSWER = ONLY_IF_CHOICES.filter((c) => equivalent(c.f, ONLY_IF_KEY, ['m', 'c']));
if (ONLY_IF_ANSWER.length !== 1) throw new Error('conditionals: try-only-if needs exactly one right choice');
const ONLY_IF_TABLE = tableTex(['m', 'c'], [[tex(ONLY_IF_KEY), ONLY_IF_KEY]], { mark: (e) => (evaluate(ONLY_IF_KEY, e) ? null : 'red') });

// unless: "The job retries unless it is cancelled."  r: the job retries, c: the job is cancelled
const RC = ['r', 'c'];
const UNLESS = '~c -> r';
const UNLESS_OR = 'r | c';
const CANCELLED = rowsWhere((e) => e.c, RC);
if (!equivalent(UNLESS, UNLESS_OR, RC) || !CANCELLED.every((i) => evaluate(UNLESS, assignments(RC)[i]))) throw new Error('conditionals: unless table changed');

// converse / inverse / contrapositive
const REL = { orig: 'p -> q', conv: 'q -> p', inv: '~p -> ~q', contra: '~q -> ~p' };
const REL_NAMES = { conv: 'converse', inv: 'inverse', contra: 'contrapositive' };
const EQUIV_REL = Object.keys(REL_NAMES).filter((k) => equivalent(REL[k], REL.orig, PQ));
const CONV_DIFF = rowsWhere((e) => evaluate(REL.orig, e) !== evaluate(REL.conv, e), PQ);
if (EQUIV_REL.join() !== 'contra' || !equivalent(REL.conv, REL.inv, PQ) || CONV_DIFF.length !== 2) throw new Error('conditionals: relatives changed');
// the one row where each of the four is false (blanks-relatives solution)
const FALSE_AT = Object.fromEntries(
  Object.entries(REL).map(([k, f]) => {
    const rows = assignments(PQ).filter((e) => !evaluate(f, e));
    if (rows.length !== 1) throw new Error('conditionals: each relative is false in one row');
    return [k, envTex(rows[0], PQ)];
  }),
);

// symbol pieces for the converse-inverse-contrapositive beat (p blue, q red); `from` = where p, →, q land
const P_ = '\\col{blue}{p}';
const Q_ = '\\col{red}{q}';
const ARR = '\\;\\to\\;';
const NEG = '\\col{yellow}{\\neg}';
const SRC_PIECES = [P_, ARR, Q_];
const DERIVED = [
  { key: 'conv', pieces: [Q_, ARR, P_], from: [2, 1, 0] },
  { key: 'inv', pieces: [NEG, P_, ARR, NEG, Q_], from: [1, 2, 4] },
  { key: 'contra', pieces: [NEG, Q_, ARR, NEG, P_], from: [4, 2, 1] },
];
const REL_Y = [95, 215, 335, 455];
const SYM_X = 380;

// biconditional
const IFF = 'p <-> q';
const IFF_TRUE = rowsWhere((e) => evaluate(IFF, e), PQ);
const IFF_BOTH = '(p -> q) & (q -> p)';
const IFF_XOR = '~(p ^ q)';
if (!equivalent(IFF, IFF_BOTH, PQ) || !equivalent(IFF, IFF_XOR, PQ)) throw new Error('conditionals: biconditional identities');

// compound-eval: ¬p → q ∧ r at p = F, q = T, r = F
const CE_F = '~p -> q & r';
const CE_ENV = { p: false, q: true, r: false };
const CE_STEPS = reduceSteps(CE_F, CE_ENV);
if (CE_STEPS.length !== 4 || CE_STEPS.at(-1).value !== false) throw new Error('conditionals: compound-eval steps changed');

const chain = (f, env) =>
  reduceSteps(f, env)
    .map((st) => st.plain)
    .join(' = ');

// workout-eval: three propositions at one assignment
const EVAL_POOL = ['p -> q & r', '(p -> q) & r', '~q -> ~p', 'p <-> ~r', '(p | q) -> ~r', 'q -> (r <-> p)', '~(p -> r) | q', '(q <-> r) -> p', 'p & ~q <-> r', '~p | q -> r'];
function evalItem(env, fs) {
  const key = fs.map((f) => letter(evaluate(f, env))).join('');
  const list = fs.map((f, k) => `(${k + 1}) $${tex(f)}$`).join(', \u2003');
  return {
    prompt: `Let $${envTex(env, PQR)}$. Find the truth value of each proposition: ${list}. Enter the three values in order, as three letters T or F.`,
    answer: { type: 'text', accept: keyForms(key) },
    hints: [
      'Substitute first. Then evaluate $\\neg$, then $\\land$, then $\\lor$, then $\\to$ and $\\leftrightarrow$; parentheses come before all of them.',
      'A conditional is false only as $\\mathrm{T} \\to \\mathrm{F}$. A biconditional is true when both sides have the same value.',
    ],
    solution: [
      `Substitute $${envTex(env, PQR)}$, then evaluate one operator at a time: parentheses first, then $\\neg$, $\\land$, $\\lor$, and last $\\to$ and $\\leftrightarrow$.`,
      ...fs.map((f, k) => `(${k + 1}) $${tex(f)}$: $\\quad ${chain(f, env)}$`),
      `So the answer is **${key}**.`,
    ],
  };
}
const EVAL_BASE = { env: { p: true, q: false, r: true }, fs: ['p -> q & r', '~q -> ~p', '(q <-> r) -> p'] };

// partial: three propositions with one known value each; `work` = the formula once the known part is settled
const PARTIAL_EX = [
  { f: '(p & q) -> r', env: { p: false }, work: 'F -> r' },
  { f: 'p -> q', env: { p: true }, work: null },
  { f: '(p | q) & ~r', env: { r: true }, work: '(p | q) & F' },
].map((x) => ({ ...x, value: partialValue(x.f, x.env), sub: tex(substitute(x.f, x.env)), comps: completions(x.f, x.env) }));
if (PARTIAL_EX.map((x) => x.value).join() !== 'true,,false') throw new Error('conditionals: partial examples changed');
for (const x of PARTIAL_EX.filter((x) => x.work)) {
  if (x.comps.some((c) => evaluate(x.work, c.rest) !== c.value) || partialValue(x.work, {}) !== x.value) throw new Error('conditionals: partial work line');
}
const PARTIAL_Y = [112, 250, 410]; // row 1 is taller: its two completion lines sit under it

// workout-partial: T, F, or cannot be determined
const PARTIAL_POOL = ['p -> q', '(p & q) -> r', 'p | (q -> r)', '(p -> q) & r', 'p <-> q', '~p -> (q & r)', '(p | q) -> r', 'p & (q <-> r)', '(p | q) & ~r', 'q -> (p | r)'];
const verdictId = (v) => (v === true ? 'T' : v === false ? 'F' : 'U');
function partialItem(f, env) {
  const known = Object.keys(env).sort();
  const free = varsOf(f)
    .filter((v) => !(v in env))
    .sort();
  const value = partialValue(f, env);
  const comps = assignments(free).map((rest) => ({ rest, value: evaluate(f, { ...env, ...rest }) }));
  const unknown = free.length > 1 ? `the truth values of ${free.map((v) => `$${v}$`).join(' and ')} are unknown` : `the truth value of $${free[0]}$ is unknown`;
  const verdict =
    value === null
      ? 'Different ways of filling in the unknowns give different values, so the truth value **cannot be determined**.'
      : `Every way of filling in the unknowns gives $${tv(value)}$, so the truth value is known: **$${tv(value)}$**.`;
  return {
    prompt: `Suppose $${envTex(env, known)}$, and ${unknown}. What is the truth value of $${tex(f)}$?`,
    answer: { type: 'choice', value: verdictId(value) },
    solution: [
      `Substitute what is known: $${tex(substitute(f, env))}$.`,
      'Try every way of filling in the rest, and evaluate each one:',
      comps.map((c) => `- $${envTex(c.rest, free)}$: $\\; ${chain(f, { ...env, ...c.rest })}$`).join('\n'),
      verdict,
    ],
  };
}
const PARTIAL_BASE = { f: 'q -> (p | r)', env: { r: true } };

// explain-only-if: a row where p → q and its converse disagree with p false
const EX_ROW = differ(REL.orig, REL.conv, PQ).find((e) => !e.p);

// ---------------------------------------------------------------- scene helpers

const left = (s, str, x, y, opts = {}) => s.text(str, { x, y, size: 30, anchor: [0, 0.5], align: 'left', visible: false, ...opts });
const yesNo = (b) => (b ? 'yes' : 'no');

/** Union of stage boxes. */
function unionBox(boxes) {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.x + b.w));
  const bt = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: r - x, h: bt - y };
}

/** Builds relative k (converse, inverse, contrapositive) from a copy of the statement's symbols. */
async function derive(s, o, k) {
  const d = DERIVED[k];
  const copy = s.symbols(SRC_PIECES, { x: SYM_X, y: REL_Y[0], size: 40 });
  const to = s.symbols(d.pieces, { x: SYM_X, y: REL_Y[k + 1], size: 40, visible: false });
  await o.labels[k + 1].fadeIn({ shift: [-10, 0] });
  await s.all(...d.from.map((ti, i) => copy[i].moveTo(to[ti].x, to[ti].y, { duration: 900 })));
  const negs = to.filter((_, i) => !d.from.includes(i));
  if (negs.length) await s.all(...negs.map((m) => m.fadeIn({ shift: [0, -10] })));
  await o.english[k + 1].fadeIn({ shift: [-10, 0] });
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'conditionals',
  title: 'Conditionals and biconditionals',
  goals: [
    'Build and use the truth tables of $p \\to q$ and $p \\leftrightarrow q$',
    'Translate English conditionals, including “only if”, “sufficient”, “necessary” and “unless”',
    'Form the converse, inverse and contrapositive, and know which one is equivalent to the original',
    'Evaluate compound propositions with conditionals, even when only some truth values are known',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'promise',
      title: 'A promise with one way to break it',
      scene(s) {
        const promise = s.text('If you push to `main`, then the tests run.', { y: 70, size: 34, visible: false });
        const heads = [s.text('pushed?', { x: 230, y: 165, size: 30, color: C.muted, visible: false }), s.text('tests ran?', { x: 450, y: 165, size: 30, color: C.muted, visible: false }), s.text('promise', { x: 730, y: 165, size: 30, color: C.muted, visible: false })];
        const rows = PROMISE.map(({ env }, i) => [
          s.text(yesNo(env.p), { x: 230, y: 235 + 70 * i, size: 32, color: env.p ? C.green : C.red, visible: false }),
          s.text(yesNo(env.q), { x: 450, y: 235 + 70 * i, size: 32, color: env.q ? C.green : C.red, visible: false }),
        ]);
        const stamps = PROMISE.map(({ kept }, i) => s.stamp(kept ? 'kept' : 'broken', { x: 730, y: 235 + 70 * i, color: kept ? 'green' : 'red', size: 30, rotate: -3 }));
        const moral = s.text('Broken only when the “if” happens and the “then” doesn’t.', { y: 535, size: 30, color: C.yellow, visible: false });
        return { promise, heads, rows, stamps, moral };
      },
      steps: [
        {
          say: 'A build server makes a promise: if you push to `main`{main}, then the tests run. When has it broken that promise?',
          do: async (s, o) => {
            await o.promise.write();
            await s.all(...o.heads.map((m) => m.fadeIn()));
          },
        },
        {
          say: 'You push, and the tests run: promise kept. You push, and the tests never run: promise broken.',
          do: async (s, o) => {
            for (const i of [0, 1]) {
              await s.all(...o.rows[i].map((m) => m.fadeIn()));
              await o.stamps[i].slam();
            }
          },
        },
        {
          say: 'Now suppose you never pushed. Whether or not the tests run, say from a nightly job, the promise was only about pushes, so it has not been broken.',
          do: async (s, o) => {
            for (const i of [2, 3]) {
              await s.all(...o.rows[i].map((m) => m.fadeIn()));
              await o.stamps[i].slam();
            }
          },
        },
        {
          say: 'So an if-then statement is false in exactly one situation: the “if” part happens, and the “then” part does not.',
          do: async (s, o) => {
            const i = IMP_FALSE[0];
            await s.ring(unionBox([...o.rows[i].map((m) => m.box()), o.stamps[i].box()]), { color: 'yellow', shape: 'box', pad: 10 });
            await o.moral.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'cond-table',
      title: 'The conditional',
      scene(s) {
        const legend = s.text('$p$: you push to `main` $\\qquad q$: the tests run', { y: 60, size: 34, visible: false });
        const t = s.truthTable({ x: 300, y: 300, size: 38, vars: PQ, cols: [ttCol('imp', IMP)], visible: false });
        const notes = [
          left(s, '$p$: the hypothesis', 560, 190),
          left(s, '$q$: the conclusion', 560, 245),
          left(s, `F only at $${TT} \\to ${FF}$`, 560, 330, { color: C.red }),
          left(s, `hypothesis $${FF}$: always $${TT}$`, 560, 405, { color: C.green }),
          left(s, '(“vacuously true”)', 560, 455, { color: C.green }),
        ];
        return { legend, t, notes };
      },
      steps: [
        {
          say: 'Write the promise as $p \\to q${p implies q}, read “if p, then q”. $p${p} is the hypothesis and $q${q} is the conclusion.',
          do: async (s, o) => {
            await o.legend.fadeIn();
            await o.t.fadeIn();
            await o.notes[0].fadeIn({ shift: [-12, 0] });
            await o.notes[1].fadeIn({ shift: [-12, 0] });
          },
          hold: 2500,
        },
        {
          say: 'The column copies the promise: it is false only in the row where $p${p} is true and $q${q} is false.',
          do: async (s, o) => {
            await o.t.fillColumn('imp');
            await o.t.highlightRows(IMP_FALSE, 'red');
            await o.notes[2].fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'When the hypothesis is false, the conditional is true no matter what the conclusion is. We call that vacuously true.',
          do: async (s, o) => {
            await o.t.highlightRows(VACUOUS, 'green');
            await o.notes[3].fadeIn({ shift: [-12, 0] });
            await o.notes[4].fadeIn({ shift: [-12, 0] });
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'phrasings',
      title: 'Many ways to say “if, then”',
      scene(s) {
        const hero = s.tex(`${P_} \\to ${Q_}`, { y: 70, size: 48, visible: false });
        const ph = (latex, x, y) => s.tex(latex, { x, y, size: 30, visible: false });
        const phrases = [
          ph(`\\text{if } ${P_}\\text{, then } ${Q_}`, 250, 170),
          ph(`\\text{if } ${P_}\\text{, } ${Q_}`, 700, 170),
          ph(`${P_} \\text{ implies } ${Q_}`, 250, 245),
          ph(`${Q_}\\;\\;\\part{k}{\\text{if}}\\;\\;${P_}`, 700, 245),
          ph(`${Q_}\\;\\;\\part{k}{\\text{whenever}}\\;\\;${P_}`, 250, 320),
          ph(`${P_}\\;\\;\\part{k}{\\text{only if}}\\;\\;${Q_}`, 700, 320),
          ph(`${P_} \\text{ is sufficient for } ${Q_}`, 250, 395),
          ph(`${Q_} \\text{ is necessary for } ${P_}`, 700, 395),
        ];
        const onlyIf = s.text('“$p$ only if $q$”: no $p$ without $q$', { y: 480, size: 32, color: C.yellow, visible: false });
        const suff = s.text('sufficient: $p$ is enough $\\qquad$ necessary: $q$ is required', { y: 540, size: 30, color: C.muted, visible: false });
        return { hero, phrases, onlyIf, suff };
      },
      steps: [
        {
          say: 'The conditional hides behind many English phrases. The plainest ones: if p, then q; if p, q; and p implies q.',
          do: async (s, o) => {
            await o.hero.write();
            await s.stagger(
              [0, 1, 2].map((i) => () => o.phrases[i].fadeIn()),
              400,
            );
          },
        },
        {
          say: 'The word order can flip without changing the meaning. In “q if p” and “q whenever p”, $p${p} is still the hypothesis.',
          do: async (s, o) => {
            await s.all(o.phrases[3].fadeIn(), o.phrases[4].fadeIn());
            await s.all(s.ring([o.phrases[3], 'k'], { color: 'blue', shape: 'box', pad: 4 }), s.ring([o.phrases[4], 'k'], { color: 'blue', shape: 'box', pad: 4 }));
          },
        },
        {
          say: 'The tricky one is “p only if q”. It says $p${p} cannot happen without $q${q}, which rules out exactly $p${p} true and $q${q} false. So it is $p \\to q${p implies q}, not the other way round.',
          do: async (s, o) => {
            await o.phrases[5].fadeIn();
            await s.ring([o.phrases[5], 'k'], { color: 'yellow', shape: 'box', pad: 4 });
            await o.onlyIf.fadeIn();
          },
        },
        {
          say: '“p is sufficient for q” means $p${p} alone is enough to guarantee $q${q}. “q is necessary for p” means you cannot have $p${p} without $q${q}. Both are $p \\to q${p implies q}.',
          do: async (s, o) => {
            await s.all(o.phrases[6].fadeIn(), o.phrases[7].fadeIn());
            await o.suff.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-only-if',
      kind: 'try',
      title: '“Only if”',
      say: 'Your turn. Translate this rule, and be careful with “only if”.',
      prompt: 'Let $m$ be “you merge the pull request” and $c$ be “the checks pass”. Which proposition says: “You can merge the pull request only if the checks pass.”',
      answer: { type: 'choice', value: ONLY_IF_ANSWER[0].id },
      choices: ONLY_IF_CHOICES.map((c) => ({ id: c.id, label: `$${tex(c.f)}$`, why: c.why })),
      hint: 'Which situation does the rule forbid? A conditional is false in exactly that row.',
      solution: [
        'The rule forbids one situation: merging while the checks fail, that is $m$ true and $c$ false.',
        `A conditional is false only when its hypothesis is true and its conclusion is false, so the hypothesis is $m$ and the conclusion is $c$. Check the four rows of $${tex(ONLY_IF_KEY)}$:`,
        ONLY_IF_TABLE,
        `It is false exactly in the forbidden row. “$m$ only if $c$” always means $m \\to c$: passing checks are necessary for a merge.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'unless',
      title: '“Unless”',
      scene(s) {
        const sentence = s.tex('\\text{The job retries}\\;\\;\\part{k}{\\text{unless}}\\;\\;\\text{it is cancelled.}', { y: 70, size: 34, visible: false });
        const legend = s.text('$r$: the job retries $\\qquad c$: the job is cancelled', { y: 135, size: 30, visible: false });
        const formula = s.tex(tex(UNLESS), { y: 205, size: 44, color: C.blue, visible: false });
        const t = s.truthTable({ x: 330, y: 410, size: 30, vars: RC, cols: [ttCol('nc', '~c'), ttCol('un', UNLESS), ttCol('or', UNLESS_OR)], visible: false });
        const notes = [
          left(s, 'no promise if $c$', 610, 360, { color: C.green }),
          left(s, `$\\equiv ${tex(UNLESS_OR)}$`, 610, 440, { color: C.blue }),
          left(s, '$\\equiv$: same in every row', 610, 492, { size: 28, color: C.muted }),
        ];
        return { sentence, legend, formula, t, notes };
      },
      steps: [
        {
          say: '“Unless” means “if not”. “The job retries unless it is cancelled” says: if the job is not cancelled, then it retries.',
          do: async (s, o) => {
            await o.sentence.write();
            await s.ring([o.sentence, 'k'], { color: 'yellow', shape: 'box', pad: 4 });
            await o.legend.fadeIn();
            await o.formula.write();
          },
        },
        {
          say: 'Fill in its table. Every row where the job is cancelled comes out true: the sentence makes no promise about cancelled jobs.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('nc', { gap: 150 });
            await o.t.fillColumn('un', { gap: 150 });
            await s.all(...CANCELLED.map((i) => o.t.highlightCell(i, 'un', 'green')), o.notes[0].fadeIn({ shift: [-12, 0] }));
          },
          hold: 2500,
        },
        {
          say: 'Its column matches $r \\lor c${r or c}, so “p unless q” is the same as “p or q”. It does not claim that a cancelled job never retries.',
          do: async (s, o) => {
            await o.t.fillColumn('or', { gap: 150 });
            await s.all(o.t.highlightCol('un', 'blue'), o.t.highlightCol('or', 'blue'));
            await o.notes[1].fadeIn({ shift: [-12, 0] });
            await o.notes[2].fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'converse-inverse-contrapositive',
      title: 'Converse, inverse, contrapositive',
      scene(s) {
        const labels = ['statement', ...Object.values(REL_NAMES)].map((str, k) => left(s, str, 60, REL_Y[k], { color: k ? C.ink : C.muted }));
        const src = s.symbols(SRC_PIECES, { x: SYM_X, y: REL_Y[0], size: 40, visible: false });
        const english = [
          'If the file is cached, the read is fast.',
          'If the read is fast, the file is cached.',
          'If the file is not cached, the read is not fast.',
          'If the read is not fast, the file is not cached.',
        ].map((str, k) => s.text(str, { x: 505, y: REL_Y[k], size: 30, anchor: [0, 0.5], align: 'left', width: 415, visible: false }));
        return { labels, src, english };
      },
      steps: [
        {
          say: 'Start from a conditional about a cache: if the file is cached, then the read is fast. Three relatives of it have their own names.',
          do: async (s, o) => {
            await o.labels[0].fadeIn();
            await o.src.group.fadeIn();
            await o.english[0].fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Swap the two parts, and you get the converse: if the read is fast, then the file is cached.',
          do: (s, o) => derive(s, o, 0),
        },
        {
          say: 'Negate both parts and keep the order, and you get the inverse: if the file is not cached, then the read is not fast.',
          do: (s, o) => derive(s, o, 1),
        },
        {
          say: 'Swap and negate, and you get the contrapositive: if the read is not fast, then the file is not cached.',
          do: (s, o) => derive(s, o, 2),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'converse-trap',
      title: 'Which ones say the same thing?',
      scene(s) {
        const t = s.truthTable({
          x: 480,
          y: 225,
          size: 32,
          vars: PQ,
          cols: [ttCol('orig', REL.orig), ttCol('conv', REL.conv), ttCol('inv', REL.inv), ttCol('contra', REL.contra)],
          visible: false,
        });
        const same = s.tex(`${tex(REL.orig)} \\;\\equiv\\; ${tex(REL.contra)}`, { y: 410, size: 36, color: C.green, visible: false });
        const pair = s.tex(`${tex(REL.conv)} \\;\\equiv\\; ${tex(REL.inv)}`, { y: 470, size: 36, visible: false });
        const not = s.tex(`${tex(REL.orig)} \\;\\not\\equiv\\; ${tex(REL.conv)}`, { y: 530, size: 36, color: C.red, visible: false });
        const eqNote = left(s, '$\\equiv$: same value in every row', 60, 470, { size: 28, color: C.muted, width: 200 });
        return { t, same, pair, not, eqNote };
      },
      steps: [
        {
          say: 'Put all four in one table. The statement and its contrapositive have identical columns: they are equivalent.',
          do: async (s, o) => {
            await o.t.fadeIn();
            // the relatives' names above their columns (measured once the headers are on stage)
            o.names = Object.fromEntries(
              ['orig', 'conv', 'inv', 'contra'].map((k) => {
                const b = o.t.colBox(k, { visibleOnly: false });
                return [k, s.text(k === 'orig' ? 'statement' : REL_NAMES[k], { x: b.cx, y: b.y - 24, size: 28, color: C.muted, visible: false })];
              }),
            );
            await s.all(o.names.orig.fadeIn(), o.names.contra.fadeIn());
            await o.t.fillColumn('orig', { gap: 150 });
            await o.t.fillColumn('contra', { gap: 150 });
            await s.all(o.t.highlightCol('orig', 'green'), o.t.highlightCol('contra', 'green'));
            await s.all(o.same.write(), o.eqNote.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'The converse and the inverse match each other, but not the statement: they disagree in two rows.',
          do: async (s, o) => {
            await s.all(o.names.conv.fadeIn(), o.names.inv.fadeIn());
            await o.t.fillColumn('conv', { gap: 150 });
            await o.t.fillColumn('inv', { gap: 150 });
            await s.all(...CONV_DIFF.flatMap((i) => [o.t.highlightCell(i, 'conv', 'yellow'), o.t.highlightCell(i, 'inv', 'yellow')]));
            await o.pair.write();
          },
        },
        {
          say: 'Here is the trap: a true conditional does not make its converse true. A cached file reads fast, but a fast read might be a tiny file that was never cached.',
          do: async (s, o) => {
            await o.not.write();
            await s.ring(o.not, { color: 'red', shape: 'box', pad: 8 });
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-relatives',
      kind: 'blanks',
      title: 'Name the relatives',
      say: 'Your turn. Match each relative of this login rule to its symbols.',
      prompt: 'Let $p$ be “the password is correct” and $q$ be “the login succeeds”. The rule is $p \\to q$: if the password is correct, the login succeeds. Pick the symbols for each relative, then say which one is equivalent to the rule.',
      lines: [
        ...['conv', 'inv', 'contra'].map((k) => [
          `\\text{${REL_NAMES[k]}: }`,
          { id: k, chips: ['inv', 'conv', 'orig', 'contra'].map((j) => tex(REL[j])), answer: tex(REL[k]) },
        ]),
        [
          `${tex(REL.orig)} \\;\\equiv\\; \\text{its }`,
          { id: 'eq', chips: Object.values(REL_NAMES).map((n) => `\\text{${n}}`), answer: `\\text{${REL_NAMES[EQUIV_REL[0]]}}`, hint: 'Which relative is false in exactly the same row as $p \\to q$?' },
        ],
      ],
      solution: [
        `The rule $${tex(REL.orig)}$ is false in one row only: $${FALSE_AT.orig}$. Each relative is again a conditional, false only where its hypothesis is true and its conclusion false.`,
        `Converse (swap): $${tex(REL.conv)}$, “if the login succeeds, the password is correct”. False only at $${FALSE_AT.conv}$.`,
        `Inverse (negate both): $${tex(REL.inv)}$, “if the password is wrong, the login fails”. False only at $${FALSE_AT.inv}$.`,
        `Contrapositive (swap and negate): $${tex(REL.contra)}$, “if the login fails, the password is wrong”. False only at $${FALSE_AT.contra}$, the same row as the rule, so the two have the same value in every row: the contrapositive is the equivalent one.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'biconditional',
      title: 'If and only if',
      scene(s) {
        const legend = s.text('$p$: the account is active $\\qquad q$: the subscription is paid', { y: 55, size: 30, visible: false });
        const t = s.truthTable({ x: 320, y: 245, size: 30, vars: PQ, cols: [ttCol('imp', IMP), ttCol('conv', REL.conv), ttCol('iff', IFF)], visible: false });
        const notes = [
          s.tex(`\\equiv ${tex(IFF_BOTH)}`, { x: 615, y: 165, size: 30, anchor: [0, 0.5], visible: false }),
          left(s, '$\\mathrm{T}$: same value', 615, 222, { color: C.green }),
          left(s, `$\\equiv ${tex(IFF_XOR)}$`, 615, 282),
          left(s, '$\\oplus$: exclusive or', 615, 332, { size: 28, color: C.muted }),
          left(s, '$\\equiv$: same in every row', 615, 370, { size: 28, color: C.muted }),
        ];
        const ways = [
          s.text('$p$ if and only if $q$ $\\quad$ ($p$ iff $q$)', { y: 432, size: 30, visible: false }),
          s.text('$p$ is necessary and sufficient for $q$', { y: 480, size: 30, visible: false }),
          s.text('if $p$ then $q$, and conversely', { y: 528, size: 30, visible: false }),
        ];
        return { legend, t, notes, ways };
      },
      steps: [
        {
          say: '“The account is active if and only if the subscription is paid” makes two promises at once: if active, then paid; and if paid, then active.',
          do: async (s, o) => {
            await o.legend.fadeIn();
            await o.t.fadeIn();
            await o.t.fillColumn('imp', { gap: 150 });
            await o.t.fillColumn('conv', { gap: 150 });
          },
          hold: 2500,
        },
        {
          say: 'Both must hold, so the biconditional $p \\leftrightarrow q${p if and only if q} is true exactly when $p${p} and $q${q} have the same truth value.',
          do: async (s, o) => {
            await o.notes[0].fadeIn({ shift: [-12, 0] });
            await o.t.fillColumn('iff');
            await o.t.highlightRows(IFF_TRUE, 'green');
            await o.notes[1].fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'That makes it the opposite of exclusive or. In English you will also meet “iff”, “necessary and sufficient”, and “if p then q, and conversely”.',
          do: async (s, o) => {
            await o.notes[2].fadeIn({ shift: [-12, 0] });
            await s.all(o.notes[3].fadeIn(), o.notes[4].fadeIn());
            await s.stagger(
              o.ways.map((m) => () => m.fadeIn()),
              450,
            );
          },
          hold: 2500,
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'compound-eval',
      title: 'The full order of operations',
      scene(s) {
        const head = left(s, 'applied first', 70, 110, { color: C.muted });
        const ladder = ['1. $\\;\\neg$', '2. $\\;\\land$', '3. $\\;\\lor$', '4. $\\;\\to\\;$, $\\leftrightarrow$'].map((str, k) => left(s, str, 70, 175 + 65 * k, { size: 34 }));
        const f = s.tex(tex(CE_F), { x: 620, y: 110, size: 44, visible: false });
        const env = s.text(`$${envTex(CE_ENV, PQR)}$`, { x: 620, y: 175, size: 30, color: C.blue, visible: false });
        const lines = CE_STEPS.map((st, k) => s.tex(st.tex, { x: 620, y: 250 + 65 * k, size: 40, visible: false }));
        const final = CE_STEPS.at(-1).value;
        const stamp = s.stamp(letter(final), { x: 840, y: 250 + 65 * (CE_STEPS.length - 1), color: final ? 'green' : 'red', size: 40 });
        const means = s.tex(`${tex('p -> q & r')} \\;\\text{ means }\\; ${tex('p -> (q & r)')}`, { y: 535, size: 34, visible: false });
        return { head, ladder, f, env, lines, stamp, means };
      },
      steps: [
        {
          say: 'Conditionals join the order of operations at the bottom: negation, then and, then or, then if-then and if-and-only-if. So $p \\to q \\land r${p implies q and r} means p implies, q and r.',
          do: async (s, o) => {
            await o.head.fadeIn();
            await s.stagger(
              o.ladder.map((m) => () => m.fadeIn({ shift: [-12, 0] })),
              350,
            );
            await o.means.write();
          },
          hold: 2500,
        },
        {
          say: 'Evaluate $\\neg p \\to q \\land r${not p implies q and r} with $p${p} false, $q${q} true, and $r${r} false. Substitute, and start with the negation.',
          do: async (s, o) => {
            await o.f.write();
            await o.env.fadeIn();
            await o.lines[0].write();
          },
        },
        {
          say: 'Not F is T. Then the and: T and F is F.',
          do: async (s, o) => {
            await o.lines[1].fadeIn({ shift: [0, -10] });
            await o.lines[2].fadeIn({ shift: [0, -10] });
          },
        },
        {
          say: 'Last, the conditional: T implies F is false. So the whole proposition is false.',
          do: async (s, o) => {
            await o.lines[3].fadeIn({ shift: [0, -10] });
            await o.stamp.slam();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'workout-eval',
      kind: 'workout',
      title: 'Evaluate with conditionals',
      say: 'Grab paper. Evaluate all three, one operator at a time.',
      ...evalItem(EVAL_BASE.env, EVAL_BASE.fs),
      generate(rand) {
        for (;;) {
          const env = { p: rand.pick([true, false]), q: rand.pick([true, false]), r: rand.pick([true, false]) };
          const fs = rand.shuffle(EVAL_POOL).slice(0, 3);
          const vals = fs.map((f) => evaluate(f, env));
          if (vals.every((v) => v === vals[0])) continue;
          return evalItem(env, fs);
        }
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'partial',
      title: 'When some values are unknown',
      scene(s) {
        const rows = PARTIAL_EX.map((x, k) => {
          const y = PARTIAL_Y[k];
          const known = Object.keys(x.env);
          return {
            f: s.tex(tex(x.f), { x: 70, y, size: 40, anchor: [0, 0.5], visible: false }),
            known: left(s, `known: $${envTex(x.env, known)}$`, 70, y + 52, { color: C.muted }),
            sub: s.tex(x.sub, { x: 420, y, size: 40, anchor: [0, 0.5], visible: false }),
            work: x.work && s.tex(`= ${tex(x.work)} = ${tv(x.value)}`, { x: 420, y: y + 52, size: 32, anchor: [0, 0.5], visible: false }),
            stamp: s.stamp(x.value === null ? 'unknown' : letter(x.value), { x: 822, y, color: x.value === null ? 'orange' : x.value ? 'green' : 'red', size: 32, rotate: -3 }),
          };
        });
        const free = varsOf(PARTIAL_EX[1].f).filter((v) => !(v in PARTIAL_EX[1].env));
        const comps = PARTIAL_EX[1].comps.map((c, i) => left(s, `$${envTex(c.rest, free)}$: $${tex(substitute(PARTIAL_EX[1].f, { ...PARTIAL_EX[1].env, ...c.rest }))} = ${tv(c.value)}$`, 420, PARTIAL_Y[1] + 52 + 44 * i, { color: C.orange }));
        const rule = s.text('All completions agree → the value is known.', { y: 540, size: 30, color: C.blue, visible: false });
        return { rows, comps, rule };
      },
      steps: [
        {
          say: 'Take $(p \\land q) \\to r${p and q, implies r}, knowing only that $p${p} is false. Then $p \\land q${p and q} is false whatever $q${q} is, and a false hypothesis makes the conditional true.',
          do: async (s, o) => {
            const r = o.rows[0];
            await s.all(r.f.write(), r.known.fadeIn());
            await r.sub.fadeIn({ shift: [-12, 0] });
            await r.work.fadeIn({ shift: [-12, 0] });
            await r.stamp.slam();
          },
        },
        {
          say: 'Now $p \\to q${p implies q} with only $p${p} known to be true. If $q${q} is true, the conditional is true; if $q${q} is false, it is false. Its value cannot be determined.',
          do: async (s, o) => {
            const r = o.rows[1];
            await s.all(r.f.write(), r.known.fadeIn());
            await r.sub.fadeIn({ shift: [-12, 0] });
            await s.stagger(o.comps.map((m) => () => m.fadeIn({ shift: [-12, 0] })), 500);
            await r.stamp.slam();
          },
          hold: 2500,
        },
        {
          say: 'Last, $(p \\lor q) \\land \\neg r${p or q, and not r} with $r${r} true. Then $\\neg r${not r} is false, and anything and false is false.',
          do: async (s, o) => {
            const r = o.rows[2];
            await s.all(r.f.write(), r.known.fadeIn());
            await r.sub.fadeIn({ shift: [-12, 0] });
            await r.work.fadeIn({ shift: [-12, 0] });
            await r.stamp.slam();
          },
        },
        {
          say: 'The test is always the same: try every way of filling in the unknown values. If they all give the same answer, the truth value is known.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'workout-partial',
      kind: 'workout',
      title: 'Known or not?',
      say: 'Decide whether the truth value is known from what you are given.',
      ...partialItem(PARTIAL_BASE.f, PARTIAL_BASE.env),
      choices: [
        { id: 'T', label: 'True', why: 'True only if every way of filling in the unknown variables makes it true.' },
        { id: 'F', label: 'False', why: 'False only if every way of filling in the unknown variables makes it false.' },
        { id: 'U', label: 'It cannot be determined', why: 'Undetermined only if two ways of filling in the unknowns give different values.' },
      ],
      hints: [
        'Look at the main connective. A false hypothesis or a true conclusion settles $\\to$; one false side settles $\\land$; one true side settles $\\lor$.',
        'If nothing settles it, try each value of the unknown variables and compare.',
      ],
      generate(rand) {
        const target = rand.pick(['T', 'F', 'U']);
        let item = null;
        for (let tries = 0; tries < 400; tries++) {
          const f = rand.pick(PARTIAL_POOL);
          const vars = varsOf(f);
          const known = rand.shuffle(vars).slice(0, rand.int(1, vars.length - 1));
          const env = Object.fromEntries(known.map((v) => [v, rand.pick([true, false])]));
          item = partialItem(f, env);
          if (item.answer.value === target) break;
        }
        return item;
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-only-if',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain this mix-up in your own words.',
      prompt: 'A teammate reads “the deploy succeeds only if the tests pass” as “passing tests guarantee a successful deploy”. Explain what the sentence really says in symbols, what is wrong with the teammate’s reading, and why $p \\to q$ counts as true when $p$ is false.',
      points: [
        'With $p$: the deploy succeeds and $q$: the tests pass, the sentence is $p \\to q$: it rules out only a successful deploy with failing tests.',
        `The teammate’s reading is the converse $q \\to p$, which is not equivalent: they differ at $${envTex(EX_ROW, PQ)}$.`,
        'Passing tests are necessary for a successful deploy, not sufficient.',
        'When $p$ is false the statement makes no claim that could be broken, so $p \\to q$ is (vacuously) true.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $p \\to q$ is false only when $p$ is true and $q$ is false.', 100),
          recapItem(s, '• “$p$ only if $q$”, “$p$ is sufficient for $q$”, “$q$ is necessary for $p$”: all $p \\to q$. “$p$ unless $q$”: $\\neg q \\to p$.', 190),
          recapItem(s, '• The contrapositive $\\neg q \\to \\neg p$ is equivalent; the converse and inverse are not.', 290),
          recapItem(s, '• $p \\leftrightarrow q$: same truth value. Known values can settle a proposition early.', 380),
          recapItem(s, 'Next: when two propositions have the same value in every row, and the laws that show it.', 480, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A conditional is false in exactly one case: a true hypothesis with a false conclusion.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Only if, sufficient, and necessary all describe the same arrow, and “unless” means “if not”.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The contrapositive says the same as the statement; the converse and the inverse do not. The biconditional is true when both sides agree, and known values can settle a proposition before you know them all.',
          do: async (s, o) => {
            await o.items[2].fadeIn({ shift: [-16, 0] });
            await o.items[3].fadeIn({ shift: [-16, 0] });
          },
        },
        {
          say: 'Next time: when two propositions say the same thing, and the laws that let you prove it.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
