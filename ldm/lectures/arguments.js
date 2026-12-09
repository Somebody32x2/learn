/**
 * Lecture 8 · Arguments and rules of inference (ldm/PLAN.md). CSE 2400 schedule: Sep 3.
 *
 * Beat design:
 * - what-argument      hypotheses above the line, conclusion below with ∴; a deploy argument and its symbolic form
 * - valid-vs-true      validity = true hypotheses force a true conclusion; a valid form with a false hypothesis
 * - truth-table-test   p → q, q → r ∴ p → r: fill the table, mark the critical rows, check the conclusion in each
 * - invalid            p → q, q ∨ r ∴ p ∨ r: one critical row with a false conclusion is a counterexample
 * - wo-counter         (workout, generate) find the assignment that shows an argument is invalid
 * - translate          an English pull-request argument turned into letters and connectives
 * - rules              the eight rules of inference, each a small valid argument
 * - blanks-rules       (blanks) name the rule used in four small arguments
 * - proof-steps        a numbered proof of the pull-request argument: hypotheses, rules, laws, line references
 * - wo-proof           (workout, proof) a numbered proof using modus tollens, disjunctive syllogism, conjunction
 * - fallacies          affirming the consequent and denying the antecedent, each broken by one row
 * - try-fallacy        (try) classify an English argument
 * - cp-valid           (explain) what validity means and how to show invalidity
 * - recap              four lines
 */
import { C } from '../../lectern/src/core/stage.js';
import { tv, atom, neg, and, or, imp, argument, assignMd, assignTex, recapLine } from './_predicate-lib.js';

// ---------------------------------------------------------------- pure helpers

function expect(cond, msg) {
  if (!cond) throw new Error(`arguments: ${msg}`);
}
/** Parenthesize a compound formula (prints "(t ∧ r) → m" instead of relying on precedence). */
const par = (f) => ({ ...f, tex: `(${f.tex})`, prec: 9 });
const argTex = (hyps, c) => `${hyps.map((h) => h.tex).join(',\\ \\ ')}\\ \\ \\therefore\\ ${c.tex}`;
const letterOf = (b) => (b ? 'T' : 'F');
const rowLetters = (vars, v) => vars.map((x) => letterOf(v[x])).join('');

/**
 * Checks a numbered proof: each line is { f, why, uses: [line numbers] }; a hypothesis line has `hyp: true`.
 * Every other line must follow from the lines it cites (truth table over `vars`). Returns the lines.
 */
function checkedProof(vars, lines, hyps, concl) {
  lines.forEach((ln, i) => {
    if (ln.hyp) expect(hyps.some((h) => h.tex === ln.f.tex), `line ${i + 1} is not a hypothesis`);
    else expect(argument(vars, ln.uses.map((k) => lines[k - 1].f), ln.f).valid, `line ${i + 1} does not follow from lines ${ln.uses}`);
  });
  expect(lines.at(-1).f.tex === concl.tex, 'the proof must end with the conclusion');
  return lines;
}

const p = atom('p');
const q = atom('q');
const r = atom('r');
const V3 = ['p', 'q', 'r'];

// ---------------------------------------------------------------- the tables

const TT_ARG = argument(V3, [imp(p, q), imp(q, r)], imp(p, r));
expect(TT_ARG.valid, 'the truth-table example is valid');

const INV_ARG = argument(V3, [imp(p, q), or(q, r)], or(p, r));
expect(!INV_ARG.valid && INV_ARG.bad.length === 1, 'the invalid example has exactly one bad row');
const INV_ROW = INV_ARG.rows[INV_ARG.bad[0]];
expect(rowLetters(V3, INV_ROW.v) === 'FTF', 'the narration names p false, q true, r false');

// ---------------------------------------------------------------- wo-counter: find the counterexample

const LET = { p, q, r };
const SHAPES = [
  { n: 2, f: (x, y) => imp(x, y) },
  { n: 2, f: (x, y) => or(x, y) },
  { n: 2, f: (x, y) => or(neg(x), y) },
  { n: 2, f: (x, y) => imp(neg(x), y) },
  { n: 2, f: (x, y) => and(x, y) },
  { n: 1, f: (x) => neg(x) },
];
const CONCL_SHAPES = SHAPES.filter((sh) => sh.n === 2);

function counterItem(hyps, concl) {
  const arg = argument(V3, hyps, concl);
  const row = arg.rows[arg.bad[0]];
  const L = rowLetters(V3, row.v);
  const crit = arg.critical.map((i) => rowLetters(V3, arg.rows[i].v));
  return {
    prompt:
      `Show that this argument is invalid:\n\n$$${argTex(hyps, concl)}$$\n\n` +
      'Type the truth values of $p$, $q$, $r$, in that order, of an assignment that makes every hypothesis true and the conclusion false (for example `TTF`).',
    answer: { type: 'text', accept: [L, L.split('').join(' '), L.split('').join(','), L.split('').join(', '), V3.map((x, i) => `${x}=${L[i]}`).join(', '), V3.map((x, i) => `${x} = ${L[i]}`).join(', ')] },
    solution: [
      'A counterexample is a critical row (every hypothesis true) where the conclusion is false.',
      `Take ${assignMd(V3, row.v)}. Then ${hyps.map((h) => `$${h.tex} = ${tv(h.ev(row.v))}$`).join(' and ')}, but $${concl.tex} = ${tv(concl.ev(row.v))}$.`,
      `The critical rows are ${crit.map((c) => `\`${c}\``).join(', ')}; this is the only one with a false conclusion, and one is enough: the argument is invalid. Answer: \`${L}\`.`,
    ],
  };
}
const counterOk = (hyps, concl) => {
  const arg = argument(V3, hyps, concl);
  const dependsOn = (f, x) => arg.rows.some(({ v }) => f.ev(v) !== f.ev({ ...v, [x]: !v[x] }));
  const used = V3.filter((x) => [...hyps, concl].some((f) => dependsOn(f, x)));
  return !arg.valid && arg.bad.length === 1 && arg.critical.length >= 2 && used.length === 3 && !hyps.some((h) => h.tex === concl.tex);
};
const COUNTER_BASE = { hyps: [or(p, q), imp(q, r)], concl: imp(p, r) };
expect(counterOk(COUNTER_BASE.hyps, COUNTER_BASE.concl), 'the base counterexample problem is well posed');

function drawFormula(rand, shapes) {
  const sh = rand.pick(shapes);
  const [x, y] = rand.shuffle(V3);
  return sh.n === 2 ? sh.f(LET[x], LET[y]) : sh.f(LET[x]);
}

// ---------------------------------------------------------------- translate + proof

const t = atom('t');
const rv = atom('r');
const m = atom('m');
const V_PR = ['t', 'r', 'm'];
const PR_HYPS = [imp(par(and(t, rv)), m), neg(m), t];
const PR_CONCL = neg(rv);
expect(argument(V_PR, PR_HYPS, PR_CONCL).valid, 'the pull-request argument is valid');
const PR_PROOF = checkedProof(
  V_PR,
  [
    { f: PR_HYPS[0], hyp: true, why: 'Hypothesis' },
    { f: PR_HYPS[1], hyp: true, why: 'Hypothesis' },
    { f: neg(and(t, rv)), uses: [1, 2], why: 'Modus tollens, 1, 2' },
    { f: or(neg(t), neg(rv)), uses: [3], why: 'De Morgan’s law, 3' },
    { f: t, hyp: true, why: 'Hypothesis' },
    { f: neg(neg(t)), uses: [5], why: 'Double negation, 5' },
    { f: neg(rv), uses: [4, 6], why: 'Disjunctive syllogism, 4, 6' },
  ],
  PR_HYPS,
  PR_CONCL,
);

// wo-proof: p ∨ q, q → r, ¬r ∴ p ∧ ¬r
const WP_HYPS = [or(p, q), imp(q, r), neg(r)];
const WP_CONCL = and(p, neg(r));
const WP_PROOF = checkedProof(
  V3,
  [
    { f: WP_HYPS[1], hyp: true, why: 'Hypothesis' },
    { f: WP_HYPS[2], hyp: true, why: 'Hypothesis' },
    { f: neg(q), uses: [1, 2], why: 'Modus tollens, 1, 2' },
    { f: WP_HYPS[0], hyp: true, why: 'Hypothesis' },
    { f: or(q, p), uses: [4], why: 'Commutative law, 4' },
    { f: p, uses: [5, 3], why: 'Disjunctive syllogism, 5, 3' },
    { f: WP_CONCL, uses: [6, 2], why: 'Conjunction, 6, 2' },
  ],
  WP_HYPS,
  WP_CONCL,
);
const proofMd = (lines) => lines.map((ln, i) => `${i + 1}. $${ln.f.tex}$ (${ln.why})`).join('\n');

// ---------------------------------------------------------------- rules of inference

const RULES = [
  { name: 'Modus ponens', hyps: [p, imp(p, q)], c: q },
  { name: 'Modus tollens', hyps: [neg(q), imp(p, q)], c: neg(p) },
  { name: 'Addition', hyps: [p], c: or(p, q) },
  { name: 'Simplification', hyps: [and(p, q)], c: p },
  { name: 'Conjunction', hyps: [p, q], c: and(p, q) },
  { name: 'Hypothetical syllogism', hyps: [imp(p, q), imp(q, r)], c: imp(p, r) },
  { name: 'Disjunctive syllogism', hyps: [or(p, q), neg(p)], c: q },
  { name: 'Resolution', hyps: [or(p, q), or(neg(p), r)], c: or(q, r) },
];
RULES.forEach((ru) => expect(argument(V3, ru.hyps, ru.c).valid, `${ru.name} must be valid`));

// blanks-rules: four arguments in new letters, each checked valid
const u = atom('u');
const w = atom('w');
const sv = atom('s');
const BL = [
  { hyps: [neg(w), imp(u, w)], c: neg(u), rule: 'modus tollens', chips: ['modus tollens', 'modus ponens', 'disjunctive syllogism'] },
  { hyps: [or(u, sv), neg(u)], c: sv, rule: 'disjunctive syllogism', chips: ['resolution', 'disjunctive syllogism', 'modus tollens'] },
  { hyps: [w], c: or(w, u), rule: 'addition', chips: ['simplification', 'conjunction', 'addition'] },
  { hyps: [imp(sv, u), imp(u, w)], c: imp(sv, w), rule: 'hypothetical syllogism', chips: ['hypothetical syllogism', 'modus ponens', 'resolution'] },
];
BL.forEach((b, i) => expect(argument(['u', 'w', 's'], b.hyps, b.c).valid, `blank ${i + 1} must be valid`));
const chipTex = (name) => `\\text{${name}}`;

// ---------------------------------------------------------------- fallacies

const FAL_AC = argument(['p', 'q'], [imp(p, q), q], p);
const FAL_DA = argument(['p', 'q'], [imp(p, q), neg(p)], neg(q));
expect(!FAL_AC.valid && !FAL_DA.valid, 'both fallacies are invalid');
expect(FAL_AC.bad.length === 1 && FAL_DA.bad.length === 1, 'each fallacy fails in exactly one row');
const AC_ROW = FAL_AC.rows[FAL_AC.bad[0]].v;
const DA_ROW = FAL_DA.rows[FAL_DA.bad[0]].v;
expect(rowLetters(['p', 'q'], AC_ROW) === 'FT' && rowLetters(['p', 'q'], DA_ROW) === 'FT', 'both fail at p false, q true');

// try-fallacy: out of memory → crashed; not out of memory ∴ not crashed
const om = atom('o');
const cr = atom('c');
const OOM = argument(['o', 'c'], [imp(om, cr), neg(om)], neg(cr));
expect(!OOM.valid && rowLetters(['o', 'c'], OOM.rows[OOM.bad[0]].v) === 'FT', 'the memory argument is invalid at o false, c true');

// ---------------------------------------------------------------- scene helpers

const ttTable = (s, arg, keys, x = 330) =>
  s.truthTable({
    x,
    y: 335,
    size: 30,
    vars: V3,
    cols: [
      { tex: arg.hyps[0].tex, key: keys[0], fn: (v) => arg.hyps[0].ev(v) },
      { tex: arg.hyps[1].tex, key: keys[1], fn: (v) => arg.hyps[1].ev(v) },
      { tex: arg.concl.tex, key: keys[2], fn: (v) => arg.concl.ev(v) },
    ],
    visible: false,
  });

// ---------------------------------------------------------------- lecture

export default {
  id: 'arguments',
  title: 'Arguments and rules of inference',
  goals: [
    'Identify the hypotheses and the conclusion of an argument',
    'Decide validity with a truth table and its critical rows',
    'Show an argument is invalid with one truth assignment',
    'Translate English arguments into symbols',
    'Write numbered proofs with the rules of inference and the laws of logic, and recognize the common fallacies',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'what-argument',
      title: 'What is an argument?',
      scene(s) {
        const L = (str, y, color) => s.text(str, { x: 70, y, size: 30, anchor: [0, 0.5], color, visible: false });
        const R = (tex, y, color) => s.tex(tex, { x: 820, y, size: 36, color, visible: false });
        return {
          h1: L('If the build passes, the app is deployed.', 110, C.blue),
          h2: L('The build passed.', 175, C.blue),
          bar: s.line(70, 220, 690, 220, { color: C.ink, width: 2.5, visible: false }),
          c: L('$\\therefore$ The app is deployed.', 265, C.green),
          s1: R('b \\to d', 110, C.blue),
          s2: R('b', 175, C.blue),
          sbar: s.line(745, 220, 895, 220, { color: C.ink, width: 2.5, visible: false }),
          s3: R('\\therefore\\ d', 265, C.green),
          card: s.defCard({
            y: 440,
            width: 840,
            body: 'An **argument** is a list of propositions, the **hypotheses** $h_1, \\ldots, h_n$, followed by one more proposition, the **conclusion** $c$. We write $h_1, \\ldots, h_n \\therefore c$.',
            visible: false,
          }),
        };
      },
      steps: [
        {
          say: 'An argument starts from statements we accept, the hypotheses. If the build passes, the app is deployed. The build passed.',
          do: async (s, o) => {
            await o.h1.fadeIn({ shift: [-12, 0] });
            await o.h2.fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'Below the line comes the conclusion, marked by the three dots that read “therefore”: the app is deployed.',
          do: async (s, o) => {
            await o.bar.draw({ duration: 500 });
            await o.c.fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'Give the pieces letters, $b${b} for “the build passes” and $d${d} for “the app is deployed”. The argument becomes $b \\to d${b implies d}, $b${b}, therefore $d${d}.',
          do: async (s, o) => {
            await o.s1.write();
            await o.s2.write();
            await o.sbar.draw({ duration: 400 });
            await o.s3.write();
          },
        },
        {
          say: 'In general there are hypotheses $h_1${h one} through $h_n${h n}, and a conclusion $c${c}. The question is always the same: do the hypotheses force the conclusion?',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'valid-vs-true',
      title: 'Valid is not the same as true',
      scene(s) {
        const L = (str, y, color) => s.text(str, { x: 70, y, size: 30, anchor: [0, 0.5], color, visible: false });
        return {
          card: s.defCard({
            y: 116,
            width: 860,
            title: 'Valid',
            body: 'An argument is **valid** if every truth assignment that makes all the hypotheses true also makes the conclusion true.',
            visible: false,
          }),
          h1: L('If a password has 8 characters, it is secure.', 232),
          h2: L('The string “password” has 8 characters.', 287),
          c: L('$\\therefore$ “password” is secure.', 357),
          bar: s.line(70, 322, 600, 322, { color: C.ink, width: 2.5, visible: false }),
          form: s.tex('p \\to q,\\ \\ p\\ \\ \\therefore\\ q', { x: 790, y: 365, size: 36, visible: false }),
          st: s.stamp('valid', { x: 790, y: 428, color: 'green', size: 32, rotate: -4 }),
          f1: s.text('false', { x: 800, y: 232, size: 30, color: C.red, weight: 600, anchor: [0, 0.5], visible: false }),
          f2: s.text('false', { x: 520, y: 357, size: 30, color: C.red, weight: 600, anchor: [0, 0.5], visible: false }),
          moral: s.text('Valid: true hypotheses guarantee a true conclusion. With a false hypothesis, no promise.', { x: 480, y: 515, size: 30, width: 820, color: C.blue, visible: false }),
        };
      },
      steps: [
        {
          say: 'An argument is valid when the conclusion is true in every situation where all the hypotheses are true. Validity is about the form, not the facts.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Here is one. If a password has eight characters, it is secure. The string “password” has eight characters. So “password” is secure.',
          do: async (s, o) => {
            await o.h1.fadeIn({ shift: [-12, 0] });
            await o.h2.fadeIn({ shift: [-12, 0] });
            await o.bar.draw({ duration: 400 });
            await o.c.fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'Its form is $p \\to q${p implies q}, $p${p}, therefore $q${q}. Whenever both hypotheses are true the conclusion is too, so the argument is valid.',
          do: async (s, o) => {
            await o.form.write();
            await o.st.slam();
          },
        },
        {
          say: 'Yet the conclusion is false, because the first hypothesis is false: length alone does not make a password secure. A valid argument only promises a true conclusion from true hypotheses.',
          do: async (s, o) => {
            const b1 = o.h1.box();
            const b2 = o.c.box();
            o.f1.set({ x: b1.x + b1.w + 26 });
            o.f2.set({ x: b2.x + b2.w + 26 });
            await s.all(s.ring(o.h1, { color: 'red', shape: 'box' }), o.f1.fadeIn({ shift: [0, 0] }));
            await o.f2.fadeIn({ shift: [0, 0] });
            await o.moral.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'truth-table-test',
      title: 'The truth-table test',
      scene(s) {
        const arg = s.tex(argTex(TT_ARG.hyps, TT_ARG.concl), { x: 345, y: 58, size: 34, visible: false });
        const tt = ttTable(s, TT_ARG, ['h1', 'h2', 'c'], 345);
        const note = s.text('critical row: every hypothesis true', { x: 682, y: 230, size: 30, width: 235, align: 'left', anchor: [0, 0.5], color: C.blue, visible: false });
        const st = s.stamp('valid', { x: 770, y: 420, color: 'green', size: 36, rotate: -4 });
        return { arg, tt, note, st };
      },
      steps: [
        {
          say: 'To test validity, list every truth assignment. The argument $p \\to q${p implies q}, $q \\to r${q implies r}, therefore $p \\to r${p implies r} has three variables, so eight rows.',
          do: async (s, o) => {
            await o.arg.write();
            await o.tt.fadeIn();
          },
        },
        {
          say: 'Fill in the two hypotheses, then the conclusion.',
          do: async (s, o) => {
            await o.tt.fillColumn('h1', { gap: 140 });
            await o.tt.fillColumn('h2', { gap: 140 });
            await o.tt.fillColumn('c', { gap: 140 });
          },
        },
        {
          say: 'Now keep only the rows where every hypothesis is true: the critical rows. Rows with a false hypothesis can never break the argument.',
          do: async (s, o) => {
            await o.tt.highlightRows(TT_ARG.critical, 'blue');
            await o.note.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'In every critical row the conclusion is true as well, so the argument is valid.',
          do: async (s, o) => {
            for (const i of TT_ARG.critical) await s.all(o.tt.markRow(i, '✓'), o.tt.highlightCell(i, 'c', 'green'));
            await o.st.slam();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'invalid',
      title: 'One row makes it invalid',
      scene(s) {
        const arg = s.tex(argTex(INV_ARG.hyps, INV_ARG.concl), { x: 300, y: 58, size: 34, visible: false });
        const tt = ttTable(s, INV_ARG, ['h1', 'h2', 'c']);
        const v = INV_ROW.v;
        const asg = s.tex(assignTex(V3, v), { x: 755, y: 58, size: 30, color: C.red, visible: false });
        const checks = [...INV_ARG.hyps, INV_ARG.concl].map((f, i) =>
          s.tex(`${f.tex} = ${tv(f.ev(v))}`, { x: 770, y: 255 + 50 * i, size: 32, color: i < 2 ? C.blue : C.red, visible: false }),
        );
        const st = s.stamp('invalid', { x: 770, y: 450, color: 'red', size: 36, rotate: -4 });
        return { arg, tt, asg, checks, st };
      },
      steps: [
        {
          say: 'An argument is invalid if some assignment makes every hypothesis true and the conclusion false. Try $p \\to q${p implies q}, $q \\lor r${q or r}, therefore $p \\lor r${p or r}.',
          do: async (s, o) => {
            await o.arg.write();
            await o.tt.fadeIn();
            await o.tt.fillColumn('h1', { gap: 120 });
            await o.tt.fillColumn('h2', { gap: 120 });
          },
        },
        {
          say: 'Fill in the conclusion and mark the critical rows.',
          do: async (s, o) => {
            await o.tt.fillColumn('c', { gap: 120 });
            await o.tt.highlightRows(INV_ARG.critical, 'blue');
          },
        },
        {
          say: 'One critical row has a false conclusion: $p${p} false, $q${q} true, $r${r} false. That single row is a counterexample, and it makes the whole argument invalid.',
          do: async (s, o) => {
            const i = INV_ARG.bad[0];
            await s.all(o.tt.highlightRows([i], 'red'), o.tt.markRow(i, '✗'));
            await o.asg.fadeIn();
            await o.st.slam();
          },
        },
        {
          say: 'To prove invalidity you never need the whole table. Give the assignment and check it: both hypotheses come out true and the conclusion false.',
          do: (s, o) => s.stagger(o.checks.map((c) => () => c.fadeIn({ shift: [-10, 0] })), 500),
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-counter',
      kind: 'workout',
      title: 'Find the counterexample',
      say: 'Your turn. This argument is invalid; find the one assignment that proves it.',
      ...counterItem(COUNTER_BASE.hyps, COUNTER_BASE.concl),
      hints: ['Start from the conclusion: which values make it false?', 'Among those, choose the remaining values so that every hypothesis is true.'],
      generate(rand) {
        for (let k = 0; k < 500; k++) {
          const hyps = [drawFormula(rand, SHAPES), drawFormula(rand, SHAPES)];
          const concl = drawFormula(rand, CONCL_SHAPES);
          if (counterOk(hyps, concl)) return counterItem(hyps, concl);
        }
        return counterItem(COUNTER_BASE.hyps, COUNTER_BASE.concl);
      },
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'translate',
      title: 'From English to symbols',
      scene(s) {
        const L = (str, y, color) => s.text(str, { x: 70, y, size: 30, anchor: [0, 0.5], color, visible: false });
        return {
          h: [
            s.text('If the tests pass and the review is approved, the pull request is merged.', { x: 70, y: 82, size: 30, width: 840, align: 'left', anchor: [0, 0.5], color: C.blue, visible: false }),
            L('The pull request was not merged.', 152, C.blue),
            L('The tests passed.', 197, C.blue),
          ],
          bar: s.line(70, 230, 900, 230, { color: C.ink, width: 2.5, visible: false }),
          c: L('$\\therefore$ The review was not approved.', 264, C.green),
          dict: [
            L('$t$: the tests pass', 335),
            L('$r$: the review is approved', 378),
            L('$m$: the pull request is merged', 421),
          ],
          sym: s.tex(argTex(PR_HYPS, PR_CONCL), { x: 480, y: 512, size: 40, visible: false }),
        };
      },
      steps: [
        {
          say: 'Real arguments come in English. If the tests pass and the review is approved, the pull request is merged. It was not merged. The tests passed.',
          do: (s, o) => s.stagger(o.h.map((l) => () => l.fadeIn({ shift: [-12, 0] })), 700),
        },
        {
          say: 'The claim drawn from them: the review was not approved.',
          do: async (s, o) => {
            await o.bar.draw({ duration: 500 });
            await o.c.fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'Give each basic statement a letter, stated positively: $t${t} for the tests pass, $r${r} for the review is approved, $m${m} for the pull request is merged.',
          do: (s, o) => s.stagger(o.dict.map((l) => () => l.fadeIn({ shift: [-12, 0] })), 500),
        },
        {
          say: 'The argument becomes $(t \\land r) \\to m${t and r, implies m}, $\\neg m${not m}, $t${t}, therefore $\\neg r${not r}. The negations live in the formulas, not in the letters.',
          do: (s, o) => o.sym.write({ duration: 1300 }),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'rules',
      title: 'Rules of inference',
      scene(s) {
        const cells = RULES.map((ru, i) => {
          const x = i < 4 ? 250 : 710;
          const y = 75 + (i % 4) * 125;
          return {
            name: s.text(ru.name, { x, y, size: 30, color: C.purple, weight: 600, visible: false }),
            form: s.tex(argTex(ru.hyps, ru.c), { x, y: y + 48, size: 32, visible: false }),
          };
        });
        return { cells };
      },
      steps: [
        {
          say: 'Truth tables grow fast; ten variables already means over a thousand rows. Instead we chain small arguments known to be valid, the rules of inference. Modus ponens and modus tollens come first.',
          do: (s, o) => s.stagger([0, 1].map((i) => () => s.all(o.cells[i].name.fadeIn(), o.cells[i].form.write())), 900),
        },
        {
          say: 'Addition weakens a statement to an “or”. Simplification keeps one side of an “and”. Conjunction joins two lines into an “and”.',
          do: (s, o) => s.stagger([2, 3, 4].map((i) => () => s.all(o.cells[i].name.fadeIn(), o.cells[i].form.write())), 900),
        },
        {
          say: 'Hypothetical syllogism chains two implications. Disjunctive syllogism rules out one side of an “or”.',
          do: (s, o) => s.stagger([5, 6].map((i) => () => s.all(o.cells[i].name.fadeIn(), o.cells[i].form.write())), 900),
        },
        {
          say: 'Resolution cancels a letter against its negation, the step behind automated provers and satisfiability solvers. Each rule was checked once by truth table, so it can be used without one.',
          do: (s, o) => s.all(o.cells[7].name.fadeIn(), o.cells[7].form.write()),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-rules',
      kind: 'blanks',
      title: 'Name the rule',
      say: 'Match each small argument to its rule. The letters are new, so look at the shapes.',
      prompt: 'Each argument below is one rule of inference. Which one?',
      lines: BL.map((b, i) => [
        `${argTex(b.hyps, b.c)}\\qquad`,
        { id: `r${i + 1}`, chips: b.chips.map(chipTex), answer: chipTex(b.rule) },
      ]),
      solution: BL.map((b) => `$${argTex(b.hyps, b.c)}$ is **${b.rule}**.`),
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'proof-steps',
      title: 'A numbered proof',
      scene(s) {
        const strip = s.tex(argTex(PR_HYPS, PR_CONCL), { x: 480, y: 48, size: 32, color: C.muted, visible: false });
        const pr = s.proof({ x: 480, y: 88, width: 900, size: 30, visible: false });
        return { strip, pr };
      },
      steps: [
        {
          say: 'A proof of validity is a numbered list. Each line is a hypothesis, or follows from earlier lines by one rule or law, and its reason names the lines it uses.',
          do: async (s, o) => {
            await o.strip.fadeIn();
            o.pr.show();
            await o.pr.add(PR_PROOF[0].f.tex, { tex: true, why: PR_PROOF[0].why, kind: 'assume' });
            await o.pr.add(PR_PROOF[1].f.tex, { tex: true, why: PR_PROOF[1].why, kind: 'assume' });
          },
        },
        {
          say: 'Lines one and two fit modus tollens: an implication, and the negation of its conclusion. So its hypothesis is false: not, t and r.',
          do: async (s, o) => {
            o.l3 = o.pr.add(PR_PROOF[2].f.tex, { tex: true, why: PR_PROOF[2].why });
            await o.l3;
            await o.pr.highlight(o.l3, 'yellow');
          },
        },
        {
          say: 'Laws of logic are allowed too, because an equivalent statement can always replace the original. De Morgan turns line three into not t or not r.',
          do: async (s, o) => {
            await o.pr.unhighlight(o.l3);
            await o.pr.add(PR_PROOF[3].f.tex, { tex: true, why: PR_PROOF[3].why });
          },
        },
        {
          say: 'Bring in the third hypothesis, $t${t}, and rewrite it as $\\neg\\neg t${not not t}, so that it is literally the negation of the first part of line four.',
          do: async (s, o) => {
            await o.pr.add(PR_PROOF[4].f.tex, { tex: true, why: PR_PROOF[4].why, kind: 'assume' });
            await o.pr.add(PR_PROOF[5].f.tex, { tex: true, why: PR_PROOF[5].why });
          },
        },
        {
          say: 'Disjunctive syllogism on lines four and six leaves $\\neg r${not r}. The last line is the conclusion, so the argument is valid.',
          do: async (s, o) => {
            await o.pr.add(PR_PROOF[6].f.tex, { tex: true, why: PR_PROOF[6].why, kind: 'conclude' });
            await o.pr.qed();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-proof',
      kind: 'workout',
      title: 'Write the proof',
      say: 'Grab paper and write a numbered proof, with a reason and line numbers on every line.',
      prompt:
        'A request was served from the cache ($p$) or from the database ($q$). If it came from the database, it was logged ($r$). It was not logged. So it was served from the cache and not logged.\n\n' +
        `$$${argTex(WP_HYPS, WP_CONCL)}$$\n\nGive a numbered proof that the argument is valid, using the rules of inference and the laws of logic.`,
      answer: { type: 'proof' },
      hints: ['Lines $q \\to r$ and $\\neg r$ fit one rule exactly. What do they give?', 'With $\\neg q$ in hand, which rule removes $q$ from $p \\lor q$? (You may need the commutative law first.)'],
      solution: ['**Proof.**', proofMd(WP_PROOF), 'The last line is the conclusion, so the argument is valid. ∎'],
      rubric: [
        'Every line is a hypothesis or follows from earlier lines by one named rule or law, with the line numbers it uses.',
        'Uses modus tollens on $q \\to r$ and $\\neg r$ to get $\\neg q$.',
        'Uses disjunctive syllogism (after commuting if needed) to get $p$, then conjunction with $\\neg r$.',
        'The last line is exactly the conclusion $p \\land \\neg r$.',
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'fallacies',
      title: 'Two classic fallacies',
      scene(s) {
        const panel = (x, title, form, english, row) => ({
          title: s.text(title, { x, y: 75, size: 30, weight: 600, color: C.red, visible: false }),
          form: s.tex(form, { x, y: 135, size: 34, visible: false }),
          eng: s.text(english, { x, y: 245, size: 30, width: 380, visible: false }),
          row: s.tex(assignTex(['p', 'q'], row), { x, y: 375, size: 32, color: C.red, visible: false }),
          st: s.stamp('invalid', { x, y: 445, color: 'red', size: 32, rotate: -4 }),
        });
        return {
          left: panel(250, 'Affirming the consequent', argTex(FAL_AC.hyps, FAL_AC.concl), 'If the file is cached, the page loads fast. The page loaded fast. So the file was cached.', AC_ROW),
          right: panel(710, 'Denying the antecedent', argTex(FAL_DA.hyps, FAL_DA.concl), 'If the file is cached, the page loads fast. The file was not cached. So the page did not load fast.', DA_ROW),
          div: s.line(480, 60, 480, 480, { color: C.line, width: 2, visible: false }),
          bottom: s.tex('p \\to q \\;\\not\\equiv\\; q \\to p \\qquad p \\to q \\;\\not\\equiv\\; \\neg p \\to \\neg q', { x: 480, y: 535, size: 34, color: C.blue, visible: false }),
        };
      },
      steps: [
        {
          say: 'Two invalid forms come up again and again, because they look like modus ponens and modus tollens. The first runs the implication backwards.',
          do: async (s, o) => {
            await o.left.title.fadeIn();
            await o.left.form.write();
            await o.left.eng.fadeIn();
          },
        },
        {
          say: 'A page can load fast for other reasons; maybe it is tiny. With $p${p} false and $q${q} true, both hypotheses hold and the conclusion fails.',
          do: async (s, o) => {
            await o.left.row.fadeIn();
            await o.left.st.slam();
          },
        },
        {
          say: 'The second denies the hypothesis part and expects the conclusion to fall with it. The same row breaks it: an uncached page can still load fast.',
          do: async (s, o) => {
            await o.div.draw({ duration: 400 });
            await o.right.title.fadeIn();
            await o.right.form.write();
            await o.right.eng.fadeIn();
            await o.right.row.fadeIn();
            await o.right.st.slam();
          },
        },
        {
          say: 'Both confuse an implication with its converse or its inverse. Neither is equivalent to the original.',
          do: (s, o) => o.bottom.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'try-fallacy',
      kind: 'try',
      title: 'Valid or fallacy?',
      say: 'Translate first, then compare with the forms you know.',
      prompt: '“If the job ran out of memory, it crashed. The job did not run out of memory. Therefore, the job did not crash.” Which is right?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Valid, by modus tollens', why: 'Modus tollens denies the *conclusion* of the implication (“it did not crash”) and concludes the hypothesis is false. Here the hypothesis is denied instead.' },
        { id: 'b', label: 'Valid, by modus ponens', why: 'Modus ponens needs “the job ran out of memory” as a hypothesis; here it is denied.' },
        { id: 'c', label: 'Invalid: denying the antecedent', why: 'With $o$: ran out of memory and $c$: crashed, the form is $o \\to c,\\ \\neg o \\therefore \\neg c$. At $o = \\mathrm{F}$, $c = \\mathrm{T}$ both hypotheses are true and the conclusion is false.' },
        { id: 'd', label: 'Invalid: affirming the consequent', why: 'That fallacy would be “it crashed, so it ran out of memory”.' },
      ],
      hint: 'Let $o$ be “ran out of memory” and $c$ be “crashed”. Write the form, then look for a row with true hypotheses and a false conclusion.',
      solution: [
        `The form is $${argTex(OOM.hyps, OOM.concl)}$.`,
        `Take ${assignMd(['o', 'c'], OOM.rows[OOM.bad[0]].v)}: the job crashed for some other reason. Both hypotheses are true and the conclusion is false, so the argument is invalid. This is denying the antecedent.`,
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'cp-valid',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain validity back to me in your own words.',
      prompt:
        'A classmate says: “My conclusion is true, so my argument is valid.” Explain what validity actually means, how a truth table tests it, and how you would show that an argument is invalid.',
      points: [
        'Valid means: every truth assignment that makes all the hypotheses true also makes the conclusion true. It is about the form, not the facts.',
        'A true conclusion does not make an argument valid, and a valid argument can have a false conclusion when a hypothesis is false.',
        'The truth-table test looks only at the critical rows (all hypotheses true) and checks the conclusion in each.',
        'To show invalidity, give one assignment with every hypothesis true and the conclusion false.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        return {
          items: [
            recapLine(s, '• An argument: hypotheses, then a conclusion. Valid = true hypotheses force a true conclusion.', 110),
            recapLine(s, '• Truth-table test: check the conclusion in every critical row. One bad row = invalid.', 215),
            recapLine(s, '• Proofs: numbered lines, each a hypothesis or one rule or law applied to earlier lines.', 320),
            recapLine(s, '• Beware $q,\\ p \\to q \\therefore p$ and $\\neg p,\\ p \\to q \\therefore \\neg q$: both invalid.', 425),
          ],
        };
      },
      steps: [
        {
          say: 'An argument is a list of hypotheses and a conclusion, and it is valid when true hypotheses force a true conclusion.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The truth-table test checks the conclusion in every critical row, and a single bad row makes the argument invalid.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A proof is a numbered list where every line is a hypothesis, or one rule or law applied to earlier lines.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And watch out for affirming the consequent and denying the antecedent. Next time, the same rules with quantifiers.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
