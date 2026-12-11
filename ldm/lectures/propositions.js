/**
 * Lecture 1 · Propositions and truth tables (ldm/PLAN.md). CSE 2400 schedule: Aug 25.
 *
 * Beat design:
 *   which-sentences   six sentences stamped T / F / not a proposition / no value yet / unknown: what a proposition is
 *   not-and-or        p, q named after a build; ¬, ∧, ∨ columns fill in a truth table, with their code spellings
 *   exclusive-or      ∨ and ⊕ side by side, the one row where they differ ringed; ⊕ as "or, but not both"
 *   try-propositions  (try, multi) which sentences are propositions
 *   translate         four English sentences about a build and a review, key words ringed, symbols written below
 *   precedence        the ¬ / ∧ / ∨ ladder; p ∨ q ∧ r gets its invisible parentheses; one row where grouping matters
 *   negation-reach    the trap: ¬(p ∨ q) vs ¬p ∨ q, the reach of ¬ ringed, a table shows the rows where they differ
 *   try-translate     (try) "the disk is not full, but the write fails" in symbols
 *   evaluate          ¬p ∨ q ∧ ¬r at one assignment, reduced one operator at a time (yellow = next, green = result)
 *   blanks-evaluate   (blanks) four compound propositions at one assignment, precedence included
 *   helper-columns    an access rule (p ∨ ¬q) ∧ r: halving pattern for 8 rows, helper columns inside out, rows marked
 *   four-variables    16 rows drawn sideways (one line per variable), one row read down a column; 2^n rows
 *   workout-table     (workout, generate) final column of a three-variable truth table
 *   explain-precedence (explain) how to read ¬p ∨ q ∧ r and how to show two groupings differ
 *   recap             four lines and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { TT, FF, tv, letter, evaluate, column, countTrue, assignments, rowsWhere, differ, equivalent, tex, reduceSteps, subformulas, ttCol, tableTex, envTex, envKey, keyForms, recapItem } from './_logic-lib.js';

// ---------------------------------------------------------------- data (pure, computed)

const PQ = ['p', 'q'];
const PQR = ['p', 'q', 'r'];

// which-sentences: the two sentences with a truth value we can check
const TEN_BITS = 2 ** 10 === 1024;
const BITS_PER_BYTE = 8;
const BYTE_NINE = BITS_PER_BYTE === 9;

// not-and-or / exclusive-or
const AND_TRUE = rowsWhere((e) => evaluate('p & q', e), PQ);
const OR_FALSE = rowsWhere((e) => !evaluate('p | q', e), PQ);
const OR_XOR_DIFF = rowsWhere((e) => evaluate('p | q', e) !== evaluate('(p ^ q)', e), PQ);
const XOR_BUILT = '(p | q) & ~(p & q)';
if (!equivalent('(p ^ q)', XOR_BUILT, PQ)) throw new Error('propositions: xor rebuild');
if (AND_TRUE.join() !== '0' || OR_FALSE.join() !== '3' || OR_XOR_DIFF.join() !== '0') throw new Error('propositions: connective rows changed');

// precedence: the row where the two groupings of p ∨ q ∧ r disagree first (narrated: p, q true, r false)
const PREC_SRC = 'p | q & r';
const PREC_WRONG = '(p | q) & r';
const PREC_ROW = differ(PREC_SRC, PREC_WRONG, PQR)[0];
if (envKey(PREC_ROW, PQR) !== 'TTF') throw new Error('propositions: precedence row changed');
if (!evaluate(PREC_SRC, PREC_ROW) || evaluate(PREC_WRONG, PREC_ROW)) throw new Error('propositions: precedence values changed');
// each grouping worked out at that row: formula = substituted = … = value
const precLine = (f) => `${tex(f)} = ${reduceSteps(f, PREC_ROW).map((st) => st.plain).join(' = ')}`;

// negation-reach: ¬(p ∨ q) vs ¬p ∨ q
const NEG_A = '~(p | q)';
const NEG_B = '~p | q';
const NEG_DIFF = rowsWhere((e) => evaluate(NEG_A, e) !== evaluate(NEG_B, e), PQ);
if (NEG_DIFF.length !== 2) throw new Error('propositions: negation rows changed');
// narrated: ¬(p ∨ q) is true only in the bottom row, ¬p ∨ q is false only in the second row
if (rowsWhere((e) => evaluate(NEG_A, e), PQ).join() !== '3' || rowsWhere((e) => !evaluate(NEG_B, e), PQ).join() !== '1') throw new Error('propositions: negation narration rows changed');

// try-translate: "The disk is not full, but the write fails."  d: the disk is full, w: the write succeeds
const TR_KEY = '~d & ~w';
const TR_CHOICES = [
  { id: 'a', f: '~(d & w)', why: '“Not both” is weaker: it is also true when the disk is full and the write fails.' },
  { id: 'b', f: '~d & ~w', why: '“But” is “and”: the disk is not full ($\\neg d$), and the write fails, which is $\\neg w$.' },
  { id: 'c', f: '~d | ~w', why: '“But” joins two facts that both hold, so it is “and”, not “or”.' },
  { id: 'd', f: 'd & ~w', why: 'The sentence says the disk is *not* full, so $d$ needs a negation.' },
];
const TR_ANSWER = TR_CHOICES.filter((c) => equivalent(c.f, TR_KEY, ['d', 'w']));
if (TR_ANSWER.length !== 1) throw new Error('propositions: try-translate needs exactly one right choice');

// evaluate: ¬p ∨ q ∧ ¬r at p = T, q = T, r = F
const EV_F = '~p | q & ~r';
const EV_ENV = { p: true, q: true, r: false };
const EV_STEPS = reduceSteps(EV_F, EV_ENV);
if (EV_STEPS.length !== 5 || EV_STEPS.at(-1).value !== true) throw new Error('propositions: evaluate steps changed');

// blanks-evaluate: four propositions at p = T, q = F, r = F
const BL_ENV = { p: true, q: false, r: false };
const BL_FS = ['~p | q', 'p | q & r', '~(p & q) & ~r', '(p | r) & ~(q | ~r)'];
const BL_VAL = BL_FS.map((f) => evaluate(f, BL_ENV));
const chain = (f, env) =>
  reduceSteps(f, env)
    .map((st) => st.plain)
    .join(' = ');
const blankChain = (f, env) => `${tex(f)} = ${chain(f, env)}`;

// helper-columns: access = (admin ∨ ¬locked) ∧ code correct
const ACC = '(p | ~q) & r';
const ACC_SUBS = subformulas(ACC);
const ACC_TRUE = countTrue(ACC, PQR);
if (ACC_SUBS.length !== 3 || ACC_TRUE !== 3) throw new Error('propositions: access table changed');

// four-variables: 16 rows sideways; row 6 (index 5) is narrated as T F T F
const PQRS = ['p', 'q', 'r', 's'];
const ROWS4 = assignments(PQRS);
const ROW_PICK = 5;
if (envKey(ROWS4[ROW_PICK], PQRS) !== 'TFTF') throw new Error('propositions: picked row changed');

// workout-table: final column of a three-variable proposition
const TABLE_TEMPLATES = ['(X | Y) & ~Z', 'X & ~Y | Z', '~(X & Y) | Z', '(X | Z) & (Y | ~Z)', 'X | ~Y & Z', '~(X | Y) | Y & Z', '~X & (Y | Z)'];
function tableItem(f) {
  const subs = subformulas(f);
  const col = column(f, PQR);
  const key = col.map(letter).join('');
  const n = col.filter(Boolean).length;
  const list = subs.map((x) => `$${x.tex}$`).join(', then ');
  return {
    prompt: `Build the truth table of $${tex(f)}$ over $p, q, r$ in the standard order (first row $p = q = r = \\mathrm{T}$, last row all $\\mathrm{F}$), with a helper column for each piece. Enter the final column from top to bottom as eight letters T or F.`,
    answer: { type: 'text', accept: keyForms(key) },
    hints: ['Order of operations: $\\neg$ first, then $\\land$, then $\\lor$; parentheses come before all of them.', `Helper columns, from the inside out: ${list}.`],
    solution: [
      `Helper columns, from the inside out: ${list}.`,
      tableTex(PQR, subs.map((x) => [x.tex, x.node])),
      `Reading the last column from top to bottom: **${key}**. The proposition is true in ${n} of the $8$ rows.`,
    ],
  };
}
const TABLE_BASE = '(p | q) & ~(q & r)';
const fillTemplate = (tpl, [x, y, z]) => tpl.replace(/X/g, x).replace(/Y/g, y).replace(/Z/g, z);

// explain-precedence: a row where ¬p ∨ q ∧ r and (¬p ∨ q) ∧ r disagree
const EX_ROW = differ('~p | q & r', '(~p | q) & r', PQR)[0];

// ---------------------------------------------------------------- scene helpers

/** One box around two truth-table cells in the same row. */
function pairBox(t, i, a, b) {
  const l = t.cellBox(i, a);
  const r = t.cellBox(i, b);
  return { x: l.x, y: l.y, w: r.x + r.w - l.x, h: l.h };
}

/** Union of stage boxes. */
function unionBox(boxes) {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.x + b.w));
  const bt = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: r - x, h: bt - y };
}

const left = (s, str, x, y, opts = {}) => s.text(str, { x, y, size: 30, anchor: [0, 0.5], align: 'left', visible: false, ...opts });

// four-variables layout: column i of the sideways table
const STRIP_X = (i) => 260 + i * 36 + Math.floor(i / 4) * 20;
const STRIP_Y = [180, 250, 320, 390];

// ---------------------------------------------------------------- lecture

export default {
  id: 'propositions',
  title: 'Propositions and truth tables',
  goals: [
    'Decide whether a sentence is a proposition',
    'Use $\\neg$, $\\land$, $\\lor$ and $\\oplus$, and build truth tables for two, three or four variables with helper columns',
    'Evaluate compound propositions using the order of operations',
    'Translate English sentences into logic and back',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'which-sentences',
      title: 'Which sentences are propositions?',
      scene(s) {
        const def = s.defCard({ y: 80, width: 860, title: false, body: 'A **proposition** is a statement that is either true or false.', visible: false });
        const rows = [
          left(s, '$2^{10} = 1024$', 70, 200, { size: 32 }),
          left(s, 'Every byte has $9$ bits.', 70, 264, { size: 32 }),
          left(s, 'Is the server up?', 70, 328, { size: 32 }),
          left(s, 'Restart the server.', 70, 392, { size: 32 }),
          left(s, '$n > 0$', 70, 456, { size: 32 }),
          left(s, 'It will rain in Chicago tomorrow.', 70, 520, { size: 32 }),
        ];
        const st = (str, y, color) => s.stamp(str, { x: 760, y, color, size: 30, rotate: 0 });
        const stamps = [
          st(letter(TEN_BITS), 200, TEN_BITS ? 'green' : 'red'),
          st(letter(BYTE_NINE), 264, BYTE_NINE ? 'green' : 'red'),
          st('not a proposition', 328, 'muted'),
          st('not a proposition', 392, 'muted'),
          st('no value yet', 456, 'orange'),
          st('T or F: unknown', 520, 'teal'),
        ];
        return { def, rows, stamps };
      },
      steps: [
        {
          say: 'Logic starts from sentences that are definitely true or definitely false. A proposition is a statement with exactly one truth value.',
          do: (s, o) => o.def.reveal(),
          hold: 2500,
        },
        {
          say: '$2^{10} = 1024${two to the ten equals ten twenty-four} is a proposition, and a true one. “Every byte has nine bits” is a proposition too: a false one.',
          do: async (s, o) => {
            await o.rows[0].fadeIn();
            await o.stamps[0].slam();
            await o.rows[1].fadeIn();
            await o.stamps[1].slam();
          },
        },
        {
          say: 'A question has no truth value, and neither does a command. “Is the server up?” and “restart the server” are not propositions.',
          do: async (s, o) => {
            await o.rows[2].fadeIn();
            await o.stamps[2].slam();
            await o.rows[3].fadeIn();
            await o.stamps[3].slam();
          },
        },
        {
          say: '$n > 0${n is greater than zero} is not one yet: its truth depends on $n${n}, which has no value. But “it will rain in Chicago tomorrow” is a proposition, even though nobody knows its truth value today.',
          do: async (s, o) => {
            await o.rows[4].fadeIn();
            await o.stamps[4].slam();
            await o.rows[5].fadeIn();
            await o.stamps[5].slam();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'not-and-or',
      title: 'Not, and, or',
      scene(s) {
        const legend = s.text('$p$: the build passes $\\qquad q$: the tests pass', { y: 62, size: 30, visible: false });
        const t = s.truthTable({ x: 335, y: 320, size: 34, vars: PQ, cols: [ttCol('not', '~p'), ttCol('and', 'p & q'), ttCol('or', 'p | q')], visible: false });
        const notes = [
          [left(s, '$\\neg p$ $\\;$ `!p`', 635, 205, { size: 34 }), left(s, 'flips the value', 635, 247, { color: C.muted })],
          [left(s, '$p \\land q$ $\\;$ `p && q`', 635, 315, { size: 34 }), left(s, 'both are true', 635, 357, { color: C.muted })],
          [left(s, '$p \\lor q$ $\\;$ `p || q`', 635, 425, { size: 34 }), left(s, 'at least one is true', 635, 467, { color: C.muted })],
        ];
        return { legend, t, notes };
      },
      steps: [
        {
          say: 'Give propositions short names. Let $p${p} be “the build passes” and $q${q} be “the tests pass”. Two propositions can be true or false in four ways: the four rows of a truth table.',
          do: async (s, o) => {
            await o.legend.fadeIn();
            await o.t.fadeIn();
          },
        },
        {
          say: 'Negation, $\\neg p${not p}, flips the value: true becomes false, and false becomes true. In code, that is the exclamation mark.',
          do: async (s, o) => {
            await o.t.fillColumn('not');
            await s.all(...o.notes[0].map((m) => m.fadeIn({ shift: [-12, 0] })));
          },
        },
        {
          say: 'Conjunction, $p \\land q${p and q}, is true only when both parts are true, which happens in the top row only.',
          do: async (s, o) => {
            await o.t.fillColumn('and');
            await s.all(...AND_TRUE.map((i) => o.t.highlightCell(i, 'and', 'green')), ...o.notes[1].map((m) => m.fadeIn({ shift: [-12, 0] })));
          },
        },
        {
          say: 'Disjunction, $p \\lor q${p or q}, is true when at least one part is true. It is false only in the bottom row, where both parts are false.',
          do: async (s, o) => {
            await o.t.fillColumn('or');
            await s.all(...OR_FALSE.map((i) => o.t.highlightCell(i, 'or', 'red')), ...o.notes[2].map((m) => m.fadeIn({ shift: [-12, 0] })));
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'exclusive-or',
      title: 'Exclusive or',
      scene(s) {
        const t = s.truthTable({ x: 290, y: 250, size: 36, vars: PQ, cols: [ttCol('or', 'p | q'), ttCol('xor', '(p ^ q)', 'p \\oplus q')], visible: false });
        const notes = [left(s, '$p \\oplus q$: exactly one', 575, 170, { size: 34 }), left(s, `on bits: \`1 ^ 1\` is \`${1 ^ 1}\``, 575, 240, { size: 34 })];
        const built = s.tex(`p \\oplus q \\;\\text{ means }\\; ${tex(XOR_BUILT)}`, { y: 455, size: 40, visible: false });
        const rule = s.text('A plain “or” always means inclusive or.', { y: 530, size: 30, color: C.blue, visible: false });
        return { t, notes, built, rule };
      },
      steps: [
        {
          say: 'English “or” is sometimes exclusive: “the job runs on the laptop or on the cluster” suggests exactly one. Logic has its own connective for that, exclusive or, written $p \\oplus q${p x-or q}.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('or', { gap: 160 });
            await o.t.fillColumn('xor');
          },
        },
        {
          say: 'Compare the two columns. They differ only in the top row: when both parts are true, or is true, but exclusive or is false.',
          do: async (s, o) => {
            await s.all(...OR_XOR_DIFF.map((i) => s.ring(pairBox(o.t, i, 'or', 'xor'), { color: 'yellow', shape: 'box' })));
          },
        },
        {
          say: 'So exclusive or means exactly one is true. Programmers meet it on bits, as the caret operator: one x-or one is zero.',
          do: async (s, o) => {
            await o.notes[0].fadeIn({ shift: [-12, 0] });
            await o.notes[1].fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'In words, it is “or, but not both”. A plain “or” in this course always means inclusive or; write $\\oplus${x-or} only when you mean exactly one.',
          do: async (s, o) => {
            await o.built.write({ duration: 1200 });
            await o.rule.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-propositions',
      kind: 'try',
      title: 'Proposition or not?',
      say: 'Your turn. Decide which of these sentences are propositions.',
      prompt: 'Which of these sentences are propositions? Select all that apply.',
      answer: { type: 'multi', value: ['a', 'd'] },
      choices: [
        { id: 'a', label: 'The file notes.txt is larger than one megabyte.', why: 'A proposition: it is either true or false, and checking the file tells you which.' },
        { id: 'b', label: 'Delete the temporary files.', why: 'A command can be obeyed or ignored, but it is neither true nor false.' },
        { id: 'c', label: 'Did the nightly backup finish?', why: 'A question has no truth value. Its answer (“the backup finished”) would be a proposition.' },
        { id: 'd', label: 'Tabs are better than spaces.', why: 'A proposition: a declarative statement that is true or false. That people disagree about which does not change that.' },
      ],
      hint: 'Ask of each sentence: could it be true or false? Questions and commands can’t.',
      solution: [
        '“The file is larger than one megabyte” and “tabs are better than spaces” are declarative statements, each true or false, so both are propositions. A proposition may be a matter of opinion, or its truth value may be unknown to us.',
        '“Delete the temporary files” is a command and “Did the nightly backup finish?” is a question: neither has a truth value.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'translate',
      title: 'From English to symbols',
      scene(s) {
        const legend = s.text('$b$: the build passes $\\qquad r$: the code is reviewed', { y: 55, size: 30, visible: false });
        const sentence = (latex, y) => s.tex(latex, { x: 60, y, size: 26, anchor: [0, 0.5], visible: false });
        const sym = (f, y) => s.tex(tex(f), { x: 110, y, size: 36, anchor: [0, 0.5], color: C.blue, visible: false });
        const rows = [
          [sentence('\\text{The build passes}\\;\\;\\part{k}{\\text{and}}\\;\\;\\text{the code is reviewed.}', 120), sym('b & r', 166)],
          [sentence('\\text{The build passes,}\\;\\;\\part{k}{\\text{but}}\\;\\;\\text{the code is not reviewed.}', 232), sym('b & ~r', 278)],
          [sentence('\\part{k}{\\text{Neither}}\\;\\;\\text{does the build pass,}\\;\\;\\part{k2}{\\text{nor}}\\;\\;\\text{is the code reviewed.}', 344), sym('~b & ~r', 390)],
          [sentence('\\text{The build passes or the code is reviewed,}\\;\\;\\part{k2}{\\text{but not both}}\\,\\text{.}', 456), sym('b ^ r', 502)],
        ];
        return { legend, rows };
      },
      steps: [
        {
          say: 'To translate English, name the simple propositions first: $b${b} is “the build passes”, and $r${r} is “the code is reviewed”. Then look for the connective words: here “and” gives $b \\land r${b and r}.',
          do: async (s, o) => {
            await o.legend.fadeIn();
            await o.rows[0][0].fadeIn();
            await s.ring([o.rows[0][0], 'k'], { color: 'yellow', shape: 'box', pad: 4 });
            await o.rows[0][1].write();
          },
        },
        {
          say: '“But” is also “and” in logic. It adds a note of contrast, not a new meaning, so this sentence is $b \\land \\neg r${b and not r}.',
          do: async (s, o) => {
            await o.rows[1][0].fadeIn();
            await s.ring([o.rows[1][0], 'k'], { color: 'yellow', shape: 'box', pad: 4 });
            await o.rows[1][1].write();
          },
        },
        {
          say: '“Neither, nor” says that both parts are false: $\\neg b \\land \\neg r${not b and not r}.',
          do: async (s, o) => {
            await o.rows[2][0].fadeIn();
            await s.all(s.ring([o.rows[2][0], 'k'], { color: 'yellow', shape: 'box', pad: 4 }), s.ring([o.rows[2][0], 'k2'], { color: 'yellow', shape: 'box', pad: 4 }));
            await o.rows[2][1].write();
          },
        },
        {
          say: '“Or, but not both” is exclusive or, $b \\oplus r${b x-or r}. Without “but not both”, it would be the inclusive $b \\lor r${b or r}.',
          do: async (s, o) => {
            await o.rows[3][0].fadeIn();
            await s.ring([o.rows[3][0], 'k2'], { color: 'yellow', shape: 'box', pad: 4 });
            await o.rows[3][1].write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'precedence',
      title: 'Order of operations',
      scene(s) {
        const head = left(s, 'applied first', 80, 150, { color: C.muted });
        const ladder = [left(s, '1. $\\;\\neg\\;$ not', 80, 220, { size: 36 }), left(s, '2. $\\;\\land\\;$ and', 80, 290, { size: 36 }), left(s, '3. $\\;\\lor\\;$ or', 80, 360, { size: 36 })];
        const f = s.tex(tex(PREC_SRC), { x: 640, y: 160, size: 46, visible: false });
        const at = s.text(`at $${envTex(PREC_ROW, PQR)}$:`, { x: 640, y: 355, size: 30, visible: false });
        const good = s.tex(precLine('p | (q & r)'), { y: 410, size: 34, color: C.green, visible: false });
        const bad = s.tex(precLine(PREC_WRONG), { y: 465, size: 34, color: C.red, visible: false });
        const neg = s.tex(`${tex('~p | q')} \\;\\text{ means }\\; ${tex('(~p) | q')}`, { y: 535, size: 38, visible: false });
        return { head, ladder, f, at, good, bad, neg };
      },
      steps: [
        {
          say: 'Without parentheses, which connective goes first? The rule is: negation first, then and, then or.',
          do: async (s, o) => {
            await o.head.fadeIn();
            await s.stagger(
              o.ladder.map((m) => () => m.fadeIn({ shift: [-12, 0] })),
              450,
            );
          },
        },
        {
          say: 'So $p \\lor q \\land r${p or q and r} groups the and first: it means $p${p}, or else $q \\land r${q and r}, as if those parentheses were written.',
          do: async (s, o) => {
            await o.f.write();
            await o.f.swap(tex('p | (q & r)', { color: (n) => (n.t === 'and' ? 'yellow' : null) }));
          },
        },
        {
          say: 'The grouping matters. Take $p${p} and $q${q} true and $r${r} false. Read the right way, $q \\land r${q and r} is false, so the whole thing is T or F, which is true.',
          do: async (s, o) => {
            await o.at.fadeIn();
            await o.good.write({ duration: 1400 });
          },
          hold: 2500,
        },
        {
          say: 'Group the or first instead: $p \\lor q${p or q} is true, but true and $r${r} is false. One row, two different answers.',
          do: (s, o) => o.bad.write({ duration: 1400 }),
          hold: 2500,
        },
        {
          say: 'Negation grabs only what comes right after it, so $\\neg p \\lor q${not p or q} negates $p${p} alone. When in doubt, write the parentheses.',
          do: (s, o) => o.neg.write({ duration: 1200 }),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'negation-reach',
      title: 'The trap: how far does “not” reach?',
      scene(s) {
        const a = s.tex(`\\part{r}{${tex(NEG_A)}}`, { x: 250, y: 85, size: 42, visible: false });
        const b = s.tex(`\\part{r}{${tex('~p')}}\\;\\lor q`, { x: 710, y: 85, size: 42, visible: false });
        const ga = s.text('not ($p$ or $q$): neither one', { x: 250, y: 150, size: 30, color: C.muted, visible: false });
        const gb = s.text('(not $p$) or $q$', { x: 710, y: 150, size: 30, color: C.muted, visible: false });
        const t = s.truthTable({ x: 480, y: 345, size: 30, vars: PQ, cols: [ttCol('np', '~p'), ttCol('or', 'p | q'), ttCol('A', NEG_A), ttCol('B', NEG_B)], visible: false });
        const legend = s.text('$p$: the cache is stale $\\qquad q$: the server is down', { y: 530, size: 30, visible: false });
        return { a, b, ga, gb, t, legend };
      },
      steps: [
        {
          say: 'Here is the trap. These two look almost alike, but the negation reaches different distances: on the left it covers the whole or, on the right only $p${p}.',
          do: async (s, o) => {
            await s.all(o.a.write(), o.b.write());
            await s.all(s.ring([o.a, 'r'], { color: 'yellow', shape: 'box', pad: 5 }), s.ring([o.b, 'r'], { color: 'yellow', shape: 'box', pad: 5 }));
            await s.all(o.ga.fadeIn(), o.gb.fadeIn());
          },
        },
        {
          say: 'Build both from the same helper columns: $\\neg p${not p}, and $p \\lor q${p or q}.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('np', { gap: 160 });
            await o.t.fillColumn('or', { gap: 160 });
          },
        },
        {
          say: 'The left one flips the $p \\lor q${p or q} column: it is true only in the bottom row.',
          do: async (s, o) => {
            await o.t.highlightCol('or', 'blue');
            await o.t.fillColumn('A', { gap: 160 });
            await o.t.clear();
          },
        },
        {
          say: 'The right one joins the $\\neg p${not p} column and $q${q} with or. It is false only where both are false: the second row.',
          do: async (s, o) => {
            await s.all(o.t.highlightCol('np', 'blue'), o.t.highlightCol('q', 'blue'));
            await o.t.fillColumn('B', { gap: 160 });
            await o.t.clear();
          },
        },
        {
          say: 'The finished columns disagree in two of the four rows. So the two propositions say different things.',
          do: (s, o) => o.t.highlightRows(NEG_DIFF, 'yellow'),
          hold: 2500,
        },
        {
          say: 'In English, “it is not the case that the cache is stale or the server is down” puts the not outside, around everything. “The cache is not stale, or the server is down” negates only the first part.',
          do: (s, o) => o.legend.fadeIn(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-translate',
      kind: 'try',
      title: 'Translate it',
      say: 'Translate this sentence. Watch the word “but”, and the word “fails”.',
      prompt: 'Let $d$ be “the disk is full” and $w$ be “the write succeeds”. Which proposition says: “The disk is not full, but the write fails.”',
      answer: { type: 'choice', value: TR_ANSWER[0].id },
      choices: TR_CHOICES.map((c) => ({ id: c.id, label: `$${tex(c.f)}$`, why: c.why })),
      hint: '“Fails” is the negation of “succeeds”, and “but” joins two facts that are both true.',
      solution: [
        '“The disk is not full” is $\\neg d$. “The write fails” means the write does not succeed: $\\neg w$.',
        `“But” joins the two parts like “and”, so the sentence is $${tex(TR_KEY)}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'evaluate',
      title: 'Evaluating step by step',
      scene(s) {
        const f = s.tex(tex(EV_F), { y: 75, size: 44, visible: false });
        const env = s.text(`$${envTex(EV_ENV, PQR)}$`, { y: 140, size: 32, color: C.blue, visible: false });
        const lines = EV_STEPS.map((st, k) => s.tex(st.tex, { y: 215 + 65 * k, size: 40, visible: false }));
        const stamp = s.stamp(letter(EV_STEPS.at(-1).value), { x: 760, y: 475, color: EV_STEPS.at(-1).value ? 'green' : 'red', size: 40 });
        return { f, env, lines, stamp };
      },
      steps: [
        {
          say: 'Evaluate $\\neg p \\lor q \\land \\neg r${not p, or q and not r} when $p${p} and $q${q} are true and $r${r} is false. The plan: negations first, then and, then or.',
          do: async (s, o) => {
            await o.f.write();
            await o.env.fadeIn();
          },
        },
        {
          say: 'Substitute the values. The first negation goes first: not T is F.',
          do: async (s, o) => {
            await o.lines[0].write();
            await o.lines[1].fadeIn({ shift: [0, -10] });
          },
        },
        {
          say: 'Then not F is T. Now the and: T and T is T.',
          do: async (s, o) => {
            await o.lines[2].fadeIn({ shift: [0, -10] });
            await o.lines[3].fadeIn({ shift: [0, -10] });
          },
        },
        {
          say: 'Last comes the or: F or T is T. The whole proposition is true.',
          do: async (s, o) => {
            await o.lines[4].fadeIn({ shift: [0, -10] });
            await o.stamp.slam();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-evaluate',
      kind: 'blanks',
      title: 'Evaluate these',
      say: 'Your turn. Evaluate each proposition for these values, and mind the order of operations.',
      prompt: `Let $${envTex(BL_ENV, PQR)}$. Give the truth value of each proposition.`,
      lines: BL_FS.map((f, k) => [
        `${tex(f)} \\;=\\; {}`,
        { id: `v${k}`, chips: [TT, FF], answer: tv(BL_VAL[k]), ...(k === 1 ? { hint: '$\\land$ goes before $\\lor$: work out $q \\land r$ first.' } : {}) },
      ]),
      solution: BL_FS.map((f) => `$${blankChain(f, BL_ENV)}$`),
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'helper-columns',
      title: 'Three variables, helper columns',
      scene(s) {
        const t = s.truthTable({
          x: 390,
          y: 322,
          size: 30,
          show: 'headers',
          vars: PQR,
          cols: ACC_SUBS.map((x, k) => ttCol(k === ACC_SUBS.length - 1 ? 'main' : `h${k}`, x.node, x.tex)),
          visible: false,
        });
        const legend = s.text('$p$: admin $\\qquad q$: account locked $\\qquad r$: code correct', { y: 52, size: 30, visible: false });
        const rows = left(s, '$2^3 = 8$ rows', 745, 200, { color: C.muted });
        const count = left(s, `${ACC_TRUE} of $8$ rows`, 745, 440, { color: C.green });
        return { t, legend, rows, count };
      },
      steps: [
        {
          say: 'An access rule: let a user in if they are an admin or their account is not locked, and their login code is correct. Three variables give $2^3 = 8${two cubed, eight} rows.',
          do: async (s, o) => {
            await o.legend.fadeIn();
            await s.all(o.t.fadeIn(), o.rows.fadeIn({ shift: [-12, 0] }));
          },
        },
        {
          say: 'List the rows by halving: $p${p} gets four T then four F, $q${q} switches every two rows, and $r${r} every row.',
          do: async (s, o) => {
            await o.t.fillColumn('p', { gap: 90 });
            await o.t.fillColumn('q', { gap: 90 });
            await o.t.fillColumn('r', { gap: 90 });
          },
        },
        {
          say: 'Now work from the inside out with helper columns: first $\\neg q${not q}, then $p \\lor \\neg q${p or not q}.',
          do: async (s, o) => {
            await o.t.highlightCol('q', 'blue');
            await o.t.fillColumn('h0', { gap: 110 });
            await o.t.clear();
            await s.all(o.t.highlightCol('p', 'blue'), o.t.highlightCol('h0', 'blue'));
            await o.t.fillColumn('h1', { gap: 110 });
            await o.t.clear();
          },
        },
        {
          say: 'Finally, combine that helper column with $r${r} using and. Access is granted in three of the eight rows.',
          do: async (s, o) => {
            await s.all(o.t.highlightCol('h1', 'blue'), o.t.highlightCol('r', 'blue'));
            await o.t.fillColumn('main', { gap: 110 });
            await s.all(...assignments(PQR).map((e, i) => o.t.markRow(i, evaluate(ACC, e) ? '✓' : '✗')));
            await o.count.fadeIn();
          },
          hold: 3000,
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'four-variables',
      title: 'Four variables, sixteen rows',
      scene(s) {
        const labels = PQRS.map((v, k) => s.tex(v, { x: 205, y: STRIP_Y[k], size: 36, color: C.blue, visible: false }));
        const strips = PQRS.map((v, k) =>
          ROWS4.map((env, i) => s.tex(env[v] ? `\\col{green}{${TT}}` : `\\col{red}{${FF}}`, { x: STRIP_X(i), y: STRIP_Y[k], size: 32, visible: false })),
        );
        const rowNo = s.text(`row ${ROW_PICK + 1}`, { x: STRIP_X(ROW_PICK), y: 455, size: 30, color: C.yellow, visible: false });
        const law = s.tex('n \\text{ variables} \\;\\to\\; 2^n \\text{ rows}: \\quad 2,\\ 4,\\ 8,\\ 16,\\ \\dots', { y: 530, size: 38, visible: false });
        return { labels, strips, rowNo, law };
      },
      steps: [
        {
          say: 'A fourth variable doubles the rows again: $2^4 = 16${two to the fourth, sixteen}. That is too tall to draw, so here the table lies on its side: each line is one variable’s column.',
          do: async (s, o) => {
            await s.all(...o.labels.map((m) => m.fadeIn({ shift: [-10, 0] })));
            await s.all(...o.strips[0].map((m, i) => m.fadeIn({ delay: i * 45, shift: [0, 8] })));
          },
        },
        {
          say: 'Then $q${q} switches every four, $r${r} every two, and $s${s} every single row. Each variable halves the blocks of the one before it.',
          do: async (s, o) => {
            for (const strip of o.strips.slice(1)) await s.all(...strip.map((m, i) => m.fadeIn({ delay: i * 35, shift: [0, 8] })));
          },
          hold: 2500,
        },
        {
          say: 'Read straight down to get one row. The sixth row is $p${p} true, $q${q} false, $r${r} true, $s${s} false.',
          do: async (s, o) => {
            const box = unionBox(o.strips.map((strip) => strip[ROW_PICK].box()));
            await s.ring(box, { color: 'yellow', shape: 'box', pad: 5 });
            await o.rowNo.fadeIn();
          },
        },
        {
          say: 'In general, $n${n} variables give $2^n${two to the n} rows, and this halving pattern lists each of them exactly once.',
          do: (s, o) => o.law.write({ duration: 1200 }),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'workout-table',
      kind: 'workout',
      title: 'Build a truth table',
      say: 'Grab paper and build this truth table, one helper column at a time.',
      ...tableItem(TABLE_BASE),
      generate(rand) {
        for (;;) {
          const f = fillTemplate(rand.pick(TABLE_TEMPLATES), rand.shuffle(PQR));
          const col = column(f, PQR);
          if (col.every(Boolean) || col.every((b) => !b) || subformulas(f).length > 5) continue;
          return tableItem(f);
        }
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-precedence',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the order of operations in your own words.',
      prompt: 'A program’s comment says the condition is $\\neg p \\lor q \\land r$, with no parentheses. Explain how to read it, and how you would convince someone that a different grouping really means something different.',
      points: [
        '$\\neg$ is applied first, and only to what comes right after it: a single letter, or a whole parenthesized group.',
        '$\\land$ comes before $\\lor$, so the condition means $(\\neg p) \\lor (q \\land r)$.',
        'Two groupings mean different things exactly when some row of the truth table gives them different values; one such row is enough to show it.',
        `For example, at $${envTex(EX_ROW, PQR)}$ the condition is $${tv(evaluate('~p | q & r', EX_ROW))}$, but $(\\neg p \\lor q) \\land r$ is $${tv(evaluate('(~p | q) & r', EX_ROW))}$.`,
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A proposition is a statement with exactly one truth value, T or F.', 110),
          recapItem(s, '• $\\neg$, $\\land$, $\\lor$, $\\oplus$: not, and, inclusive or, exclusive or.', 190),
          recapItem(s, '• Order: $\\neg$, then $\\land$, then $\\lor$; parentheses come first.', 270),
          recapItem(s, '• $n$ variables give $2^n$ rows; fill helper columns from the inside out.', 350),
          recapItem(s, 'Next: “if … then” and “if and only if”.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A proposition is a statement with exactly one truth value. Not, and, or, and exclusive or build bigger propositions from smaller ones.',
          do: async (s, o) => {
            await o.items[0].fadeIn({ shift: [-16, 0] });
            await o.items[1].fadeIn({ shift: [-16, 0] });
          },
        },
        {
          say: 'Without parentheses, negation goes first, then and, then or.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A truth table has two to the n rows, listed by halving, and you fill it from the inside out with helper columns.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: the connectives behind every rule and every theorem, “if, then” and “if and only if”.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
