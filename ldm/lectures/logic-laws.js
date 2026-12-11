/**
 * Lecture 4 · Laws of propositional logic (ldm/PLAN.md). CSE 2400 schedule: Aug 27.
 *
 * Beat design:
 * - why-laws                (scene)    tables double with every variable; algebra uses rules, logic has laws too
 * - laws-and-or             (scene)    idempotent, commutative, associative, distributive (both forms each)
 * - laws-constants          (scene)    identity, domination, complement, double negation; T and F as always-on/off flags
 * - try-name-law            (try)      which single law justifies a factoring step
 * - laws-negation           (scene)    De Morgan and absorption ("logged in, or logged in and admin"); duality
 * - conditional-identities  (scene)    p → q ≡ ¬p ∨ q checked by table and read as a deploy promise; p ↔ q as two conditionals
 * - substitution            (scene)    a law is a template: compound pieces plugged in; replacing a part keeps the whole
 * - blanks-substitute       (blanks)   apply laws to compound pieces; name the law
 * - proof-format            (scene)    ¬(p → q) ≡ p ∧ ¬q as a chain, one named law per line
 * - simplify                (scene)    an access rule (admin ∨ owner) ∧ ¬(admin ∧ ¬owner) simplifies to owner
 * - law-traps               (scene)    the trap: an invented law refuted by one row; two laws in one line hide an unflipped ∨
 * - wo-prove                (workout)  prove an equivalence law by law (generate: pool of verified chains × renaming)
 * - cp-laws                 (explain)  why a chain of named laws proves equivalence
 * - recap                   (scene)    four lines and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { evaluate, tex, tv, assignments, column, equivalent, differ, envTex, envKey, assertChain, recapItem, substitute } from './_logic-lib.js';

// ---------------------------------------------------------------- data (every equivalence checked here)

const must = (ok, msg) => {
  if (!ok) throw new Error(`logic-laws: ${msg}`);
};
const PQ = ['p', 'q'];

/** The laws, as [left, right] pairs in the formula syntax of _logic-lib.js; each one is checked below. */
const LAWS = {
  idempotent: { name: 'Idempotent laws', forms: [['p | p', 'p'], ['p & p', 'p']] },
  commutative: { name: 'Commutative laws', forms: [['p | q', 'q | p'], ['p & q', 'q & p']] },
  associative: { name: 'Associative laws', forms: [['(p | q) | r', 'p | (q | r)'], ['(p & q) & r', 'p & (q & r)']] },
  distributive: { name: 'Distributive laws', forms: [['p | (q & r)', '(p | q) & (p | r)'], ['p & (q | r)', '(p & q) | (p & r)']] },
  identity: { name: 'Identity laws', forms: [['p | F', 'p'], ['p & T', 'p']] },
  domination: { name: 'Domination laws', forms: [['p & F', 'F'], ['p | T', 'T']] },
  complement: { name: 'Complement laws', forms: [['p | ~p', 'T'], ['p & ~p', 'F'], ['~T', 'F'], ['~F', 'T']] },
  doubleNeg: { name: 'Double negation law', forms: [['~~p', 'p']] },
  deMorgan: { name: 'De Morgan’s laws', forms: [['~(p | q)', '~p & ~q'], ['~(p & q)', '~p | ~q']] },
  absorption: { name: 'Absorption laws', forms: [['p | (p & q)', 'p'], ['p & (p | q)', 'p']] },
  conditional: { name: 'Conditional identities', forms: [['p -> q', '~p | q'], ['p <-> q', '(p -> q) & (q -> p)']] },
};
for (const [key, law] of Object.entries(LAWS)) law.forms.forEach(([l, r]) => must(equivalent(l, r), `${key}: ${l} ≢ ${r}`));

const lawTex = ([l, r]) => `${tex(l)} \\equiv ${tex(r)}`;

// why-laws
const GROWTH = [2, 3, 6, 10].map((n) => ({ n, rows: 2 ** n }));
must(GROWTH[0].rows === 4 && GROWTH[1].rows === 8 && GROWTH.at(-1).rows === 1024, 'narrated row counts');

// conditional-identities
const CI_FALSE = assignments(PQ).findIndex((env) => !evaluate('p -> q', env));
must(column('p -> q', PQ).filter((b) => !b).length === 1 && envKey(assignments(PQ)[CI_FALSE], PQ) === 'TF', 'p → q is false only at TF');
const CI_MATCH = assignments(PQ).map((env) => evaluate('p -> q', env) === evaluate('~p | q', env));

// try-name-law
const NAME_STEP = ['(r & s) | (r & ~t)', 'r & (s | ~t)'];
must(equivalent(...NAME_STEP), 'try-name-law step');

// substitution
const SUB_INST = ['~((r & s) | ~t)', '~(r & s) & ~~t'];
const SUB_PART = ['(r | u) & (s -> t)', '(r | u) & (~s | t)'];
must(equivalent(...SUB_INST) && equivalent(...SUB_PART), 'substitution examples');

// blanks-substitute: the one equivalent chip is the answer
function onlyEquivalent(target, options) {
  const ok = options.filter((f) => equivalent(f, target));
  must(ok.length === 1, `exactly one option equivalent to ${target}`);
  return tex(ok[0]);
}
const BL1 = { target: '(r & s) -> ~t', options: ['~(r & s) | ~t', '(r & s) | ~t', '~(r & s) & ~t', '~(r & s) | t'] };
const BL2 = { target: '~((p -> q) | r)', options: ['~(p -> q) & ~r', '(~p -> ~q) & ~r', '~(p -> q) | ~r', '(p -> q) & ~r'] };
BL1.answer = onlyEquivalent(BL1.target, BL1.options);
BL2.answer = onlyEquivalent(BL2.target, BL2.options);
const BL3 = 'p | (p & (q -> r))';
must(equivalent(BL3, 'p'), 'absorption blank');

/** A law-by-law chain: [[formula, law], …], first law null. Checked pairwise. */
const chain = (rows) => {
  assertChain(
    rows.map(([f]) => f),
    undefined,
  );
  return rows;
};

// proof-format
const NEG_IMP = chain([
  ['~(p -> q)', null],
  ['~(~p | q)', 'Conditional identity'],
  ['~~p & ~q', 'De Morgan’s law'],
  ['p & ~q', 'Double negation law'],
]);
/** The law form each line of NEG_IMP applies (shown as a reminder under the line). */
const NEG_IMP_FORMS = [null, LAWS.conditional.forms[0], LAWS.deMorgan.forms[0], LAWS.doubleNeg.forms[0]];

// simplify: p = admin, q = owner
const ACCESS = chain([
  ['(p | q) & ~(p & ~q)', null],
  ['(p | q) & (~p | ~~q)', 'De Morgan’s law'],
  ['(p | q) & (~p | q)', 'Double negation law'],
  ['(q | p) & (q | ~p)', 'Commutative law'],
  ['q | (p & ~p)', 'Distributive law'],
  ['q | F', 'Complement law'],
  ['q', 'Identity law'],
]);

// law-traps
const FAKE = ['~(p -> q)', '~p -> ~q'];
const FAKE_ROW = differ(...FAKE, PQ)[0];
must(envKey(FAKE_ROW, PQ) === 'TT', 'narrated fake-law row');
/**
 * One side of the fake law evaluated at FAKE_ROW the way it is written by hand: substitute, then evaluate every
 * operator whose operands are already values, all at once, until one value is left.
 */
function evalLines(f, env) {
  const ready = (n) => n.t !== 'const' && n.t !== 'var' && n.a.t === 'const' && (!n.b || n.b.t === 'const');
  const step = (n) => (n.t === 'const' || n.t === 'var' ? n : ready(n) ? { t: 'const', v: evaluate(n, {}) } : { ...n, a: step(n.a), ...(n.b ? { b: step(n.b) } : {}) });
  let cur = substitute(f, env);
  const out = [tex(cur)];
  while (cur.t !== 'const') {
    cur = step(cur);
    out.push(tex(cur));
  }
  must(cur.v === evaluate(f, env), `evalLines ${f}`);
  return out;
}
must(!evaluate(FAKE[0], FAKE_ROW) && evaluate(FAKE[1], FAKE_ROW), 'narrated: left false, right true');
const FAKE_EVAL_TEX = `\\begin{aligned} ${FAKE.map((f) => `${tex(f)} &= ${evalLines(f, FAKE_ROW).join(' = ')}`).join(' \\\\ ')} \\end{aligned}`;
const SQUEEZE = ['~(p | ~q)', '~p | q'];
const SQUEEZE_ROW = differ(...SQUEEZE, PQ)[0];
const SQUEEZE_VALS = SQUEEZE.map((f) => tv(evaluate(f, SQUEEZE_ROW)));
const SQUEEZE_FIX = chain([
  ['~(p | ~q)', null],
  ['~p & ~~q', 'De Morgan’s law'],
  ['~p & q', 'Double negation law'],
]);

// ---------------------------------------------------------------- workout: prove law by law

const PROVE_POOL = [
  {
    goal: ['(p -> q) & (p -> r)', 'p -> (q & r)'],
    steps: [
      ['(~p | q) & (p -> r)', 'conditional identity'],
      ['(~p | q) & (~p | r)', 'conditional identity'],
      ['~p | (q & r)', 'distributive law'],
      ['p -> (q & r)', 'conditional identity'],
    ],
  },
  {
    goal: ['(p & q) -> p', 'T'],
    steps: [
      ['~(p & q) | p', 'conditional identity'],
      ['(~p | ~q) | p', 'De Morgan’s law'],
      ['(~q | ~p) | p', 'commutative law'],
      ['~q | (~p | p)', 'associative law'],
      ['~q | (p | ~p)', 'commutative law'],
      ['~q | T', 'complement law'],
      ['T', 'domination law'],
    ],
  },
  {
    goal: ['(p & q) | (p & ~q)', 'p'],
    steps: [
      ['p & (q | ~q)', 'distributive law'],
      ['p & T', 'complement law'],
      ['p', 'identity law'],
    ],
  },
  {
    goal: ['p -> q', '~q -> ~p'],
    steps: [
      ['~p | q', 'conditional identity'],
      ['q | ~p', 'commutative law'],
      ['~~q | ~p', 'double negation law'],
      ['~q -> ~p', 'conditional identity'],
    ],
  },
  {
    goal: ['~(p | (~p & q))', '~p & ~q'],
    steps: [
      ['~p & ~(~p & q)', 'De Morgan’s law'],
      ['~p & (~~p | ~q)', 'De Morgan’s law'],
      ['~p & (p | ~q)', 'double negation law'],
      ['(~p & p) | (~p & ~q)', 'distributive law'],
      ['(p & ~p) | (~p & ~q)', 'commutative law'],
      ['F | (~p & ~q)', 'complement law'],
      ['(~p & ~q) | F', 'commutative law'],
      ['~p & ~q', 'identity law'],
    ],
  },
];
for (const pr of PROVE_POOL) {
  assertChain([pr.goal[0], ...pr.steps.map(([f]) => f)]);
  must(tex(pr.steps.at(-1)[0]) === tex(pr.goal[1]), `chain for ${pr.goal[0]} ends at its goal`);
}

const rename = (src, map) => src.replace(/[pqr]/g, (c) => map[c]);

/** The LAWS entry behind each law name the workout chains use (for the solution's "laws used" reminder). */
const LAW_BY_NAME = {
  'conditional identity': LAWS.conditional,
  'De Morgan’s law': LAWS.deMorgan,
  'distributive law': LAWS.distributive,
  'commutative law': LAWS.commutative,
  'associative law': LAWS.associative,
  'complement law': LAWS.complement,
  'domination law': LAWS.domination,
  'identity law': LAWS.identity,
  'double negation law': LAWS.doubleNeg,
};
for (const pr of PROVE_POOL) for (const [, law] of pr.steps) must(LAW_BY_NAME[law], `law name ${law} has a form`);

function lawsUsed(steps) {
  const names = [...new Set(steps.map(([, law]) => law))];
  return ['**Laws used** (their letters stand for any propositions):', ...names.map((n) => `- ${n}: ${LAW_BY_NAME[n].forms.map((f) => `$${lawTex(f)}$`).join(', ')}`)].join('\n');
}

function proveItem(pr, map = { p: 'p', q: 'q', r: 'r' }) {
  const lhs = rename(pr.goal[0], map);
  const rhs = rename(pr.goal[1], map);
  const steps = pr.steps.map(([f, law]) => [rename(f, map), law]);
  const goalTex = `${tex(lhs)} \\equiv ${tex(rhs)}`;
  const taut = rhs === 'T';
  return {
    prompt: taut
      ? `Using the laws of propositional logic, show that $${tex(lhs)}$ is a tautology by proving $$${goalTex}.$$ Start from the left side and name exactly one law on every line.`
      : `Using the laws of propositional logic, prove $$${goalTex}.$$ Start from the left side and name exactly one law on every line.`,
    answer: { type: 'proof' },
    hints: [`Start from $${tex(lhs)}$. The first move here is the ${steps[0][1]}.`, `A model proof takes ${steps.length} lines after the first; its last step uses the ${steps.at(-1)[1]}.`],
    solution: ['**Proof.**', `$${tex(lhs)}$`, ...steps.map(([f, law]) => `$\\equiv ${tex(f)}$ (${law})`), `Every line is equivalent to the one before it, so $${goalTex}$. ∎`, lawsUsed(steps)],
  };
}
const PROVE_FIXED = proveItem(PROVE_POOL[0]);

// ---------------------------------------------------------------- scene helpers

/** A law's name (purple) and its forms below it, each form a \part{f<k>}; `split` puts each form on its own line. */
function lawBlock(s, law, y, { split = false } = {}) {
  const name = s.text(law.name, { x: 60, y, size: 30, anchor: [0, 0.5], color: C.purple, weight: 600, visible: false });
  const parts = law.forms.map((f, k) => `\\part{f${k}}{${lawTex(f)}}`);
  const lines = split ? parts : [parts.join(parts.length > 3 ? '\\quad ' : '\\qquad ')];
  const forms = lines.map((t, k) => s.tex(t, { x: 90, y: y + 42 + 45 * k, size: 32, anchor: [0, 0.5], visible: false }));
  return { name, forms };
}

async function showLaw(s, b) {
  await b.name.fadeIn({ shift: [-10, 0] });
  for (const f of b.forms) await f.write({ duration: 900 });
}

/** A proof chain line: the first is the starting side, the last concludes. */
function chainLine(p, rows, k) {
  const [f, law] = rows[k];
  const last = k === rows.length - 1;
  if (k === 0) return p.add(tex(f), { tex: true, kind: 'assume', why: 'start' });
  return p.add(`\\equiv ${tex(f)}`, { tex: true, why: law, kind: last ? 'conclude' : 'step' });
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'logic-laws',
  title: 'Laws of propositional logic',
  goals: [
    'State the laws of propositional logic, including the conditional identities',
    'Apply a law with compound propositions in place of its letters',
    'Simplify a compound proposition one named law at a time',
    'Prove two propositions equivalent with a chain of laws, one law per line',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'why-laws',
      title: 'Beyond truth tables',
      scene(s) {
        const rows = GROWTH.map(({ n, rows: r }, k) => s.text(`${n} variables: ${r} rows`, { x: 60, y: 130 + 70 * k, size: 30, anchor: [0, 0.5], visible: false }));
        const alg = s.tex('x(y + z) = xy + xz', { x: 700, y: 160, size: 40, visible: false });
        const algNote = s.text('proved once, used forever', { x: 700, y: 222, size: 30, color: C.muted, visible: false });
        const law = s.tex(lawTex(LAWS.distributive.forms[1]), { y: 420, size: 40, color: C.purple, visible: false });
        const lawNote = s.text('a law of logic: checked once by a truth table', { y: 480, size: 30, color: C.muted, visible: false });
        const eqNote = s.text('$\\equiv$: logically equivalent, the same truth value in every row', { y: 535, size: 28, color: C.muted, visible: false });
        return { rows, alg, algNote, law, lawNote, eqNote };
      },
      steps: [
        {
          say: 'A truth table doubles with every new variable. Two variables need four rows, three need eight, and ten already need a thousand and twenty four.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => r.fadeIn({ shift: [-12, 0] })), 600),
        },
        {
          say: 'In algebra you never test $x(y + z) = xy + xz${x times y plus z equals x y plus x z} by plugging in every number. You apply a rule that was proved once.',
          do: async (s, o) => {
            await o.alg.write({ duration: 1000 });
            await o.algNote.fadeIn();
          },
        },
        {
          say: 'Logic has rules like that: the laws of propositional logic. Each is a small equivalence, checked once by a truth table, then reused with anything plugged in for its letters.',
          do: async (s, o) => {
            await o.law.write({ duration: 1200 });
            await o.lawNote.fadeIn();
            await o.eqNote.fadeIn();
          },
          hold: 2500,
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'laws-and-or',
      title: 'Rearranging ands and ors',
      scene(s) {
        const blocks = [
          lawBlock(s, LAWS.idempotent, 55),
          lawBlock(s, LAWS.commutative, 150),
          lawBlock(s, LAWS.associative, 245, { split: true }),
          lawBlock(s, LAWS.distributive, 385, { split: true }),
        ];
        const note = s.text('Each law comes in an $\\lor$ form and an $\\land$ form.', { y: 530, size: 30, color: C.muted, visible: false });
        return { blocks, note };
      },
      steps: [
        {
          say: 'Start with the laws of and and or by themselves. Idempotent: checking the same flag twice adds nothing, with or and with and.',
          do: async (s, o) => {
            await showLaw(s, o.blocks[0]);
            await o.note.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Commutative: the order of the two sides does not matter. Logic has no side effects, so swapping them never changes the value.',
          do: (s, o) => showLaw(s, o.blocks[1]),
          hold: 2500,
        },
        {
          say: 'Associative: in a chain of ors, or a chain of ands, the grouping does not matter, so we may drop those parentheses.',
          do: (s, o) => showLaw(s, o.blocks[2]),
          hold: 2500,
        },
        {
          say: 'Distributive: or distributes over and, and and distributes over or. Arithmetic only has the second kind: times over plus.',
          do: (s, o) => showLaw(s, o.blocks[3]),
          hold: 2500,
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'laws-constants',
      title: 'Laws with true, false and not',
      scene(s) {
        const blocks = [lawBlock(s, LAWS.identity, 60), lawBlock(s, LAWS.domination, 160), lawBlock(s, LAWS.complement, 260), lawBlock(s, LAWS.doubleNeg, 360)];
        const note = s.text('$\\mathrm{T}$ and $\\mathrm{F}$ behave like an always-on and an always-off flag.', { y: 500, size: 30, color: C.muted, visible: false });
        return { blocks, note };
      },
      steps: [
        {
          say: 'Now the constants. Identity: or with false, or and with true, leaves $p${p} unchanged, like adding zero.',
          do: async (s, o) => {
            await showLaw(s, o.blocks[0]);
            await o.note.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Domination: and with false is false, and or with true is true, whatever $p${p} is. That is why a leftover or true makes a guard pass every time.',
          do: (s, o) => showLaw(s, o.blocks[1]),
          hold: 2500,
        },
        {
          say: 'Complement: a proposition or its negation is true, and a proposition and its negation is false. Also, not true is false and not false is true.',
          do: (s, o) => showLaw(s, o.blocks[2]),
          hold: 3000,
        },
        {
          say: 'Double negation: two nots cancel. In code, `!!ok`{not not ok} has the same truth value as `ok`{ok}.',
          do: (s, o) => showLaw(s, o.blocks[3]),
          hold: 2500,
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-name-law',
      kind: 'try',
      title: 'Name the law',
      say: 'Which law is this step using? Look at the shape of each side.',
      prompt: `Which single law justifies this step? $$${tex(NAME_STEP[0])} \\equiv ${tex(NAME_STEP[1])}$$`,
      answer: { type: 'choice', value: 'dist' },
      choices: [
        {
          id: 'dist',
          label: 'Distributive law',
          why: 'Right. Read right to left, $p \\land (q \\lor r) \\equiv (p \\land q) \\lor (p \\land r)$ factors out the common $r$, with $s$ and $\\neg t$ in the roles of $q$ and $r$.',
        },
        { id: 'absorb', label: 'Absorption law', why: 'Absorption needs one part to contain the other whole, as in $r \\lor (r \\land s) \\equiv r$. Here a common factor is pulled out instead.' },
        { id: 'assoc', label: 'Associative law', why: 'Associativity only regroups a chain of one connective. This step mixes $\\land$ and $\\lor$ and changes how many times $r$ appears.' },
        { id: 'dem', label: 'De Morgan’s law', why: 'De Morgan needs a negation in front of parentheses. The only $\\neg$ here sits on $t$, and it does not move.' },
      ],
      hint: 'Both parts on the left share $r$. Which law lets you factor it out?',
      solution: [
        'The left side is an “or” of two “and”s that share $r$; the right side has $r$ once, “and” the rest.',
        'That is the distributive law $p \\land (q \\lor r) \\equiv (p \\land q) \\lor (p \\land r)$ used from right to left, with $r$, $s$ and $\\neg t$ plugged in for $p$, $q$ and $r$.',
        `Plugged in, the law reads $$${tex(NAME_STEP[1])} \\equiv ${tex(NAME_STEP[0])},$$ which is the step read from right to left.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'laws-negation',
      title: 'De Morgan, absorption and duality',
      scene(s) {
        const dm = lawBlock(s, LAWS.deMorgan, 60);
        const ab = lawBlock(s, LAWS.absorption, 170);
        const eng = s.text('“logged in, or (logged in and admin)” = “logged in”', { y: 300, size: 30, font: 'serif', italic: true, visible: false });
        const why = s.text('The admins are already inside the first group.', { y: 360, size: 30, color: C.muted, visible: false });
        const dual = s.text('Duality: swap $\\land$ with $\\lor$ and $\\mathrm{T}$ with $\\mathrm{F}$ in any law, and you get a law.', { y: 480, size: 30, width: 820, color: C.blue, visible: false });
        return { dm, ab, eng, why, dual };
      },
      steps: [
        {
          say: 'De Morgan’s laws, from last time: the negation moves inside and the connective flips.',
          do: (s, o) => showLaw(s, o.dm),
          hold: 2500,
        },
        {
          say: 'Absorption: $p \\lor (p \\land q)${p, or p and q} is just $p${p}, and $p \\land (p \\lor q)${p, and p or q} is $p${p} too.',
          do: (s, o) => showLaw(s, o.ab),
          hold: 2500,
        },
        {
          say: 'Think of a page shown to users who are logged in, or logged in and admins. The admins are already in the first group, so the rule is just: logged in.',
          do: async (s, o) => {
            await o.eng.fadeIn();
            await o.why.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Notice the pattern in every pair: each law has a dual, where and and or trade places, and so do true and false.',
          do: async (s, o) => {
            await o.dual.fadeIn({ shift: [0, 10] });
            await s.all(o.ab.forms[0].indicate({ duration: 900 }), o.dm.forms[0].indicate({ duration: 900 }));
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'conditional-identities',
      title: 'Conditional identities',
      scene(s) {
        const law = lawBlock(s, LAWS.conditional, 60);
        const t = s.truthTable({
          x: 312,
          y: 330,
          size: 30,
          vars: PQ,
          cols: [
            { tex: tex('p -> q'), key: 'imp', fn: (v) => evaluate('p -> q', v) },
            { tex: tex('~p'), key: 'np', fn: (v) => evaluate('~p', v) },
            { tex: tex('~p | q'), key: 'or', fn: (v) => evaluate('~p | q', v) },
          ],
          visible: false,
        });
        const right = (str, y, opts = {}) => s.text(str, { x: 602, y, size: 30, anchor: [0, 0.5], align: 'left', width: 310, visible: false, ...opts });
        const r1 = right('“If the build passes, we deploy.”', 215, { font: 'serif', italic: true });
        const r2 = right('≡ “The build fails, or we deploy.”', 318, { font: 'serif', italic: true, color: C.green });
        const r3 = right('Broken only if it passes and we don’t deploy.', 448, { color: C.red });
        const bic = s.text('$p \\leftrightarrow q$: one promise in each direction.', { y: 540, size: 30, color: C.blue, visible: false });
        return { law, t, r1, r2, r3, bic };
      },
      steps: [
        {
          say: 'The conditional has laws of its own. The first rewrites if p then q with only not and or.',
          do: (s, o) => showLaw(s, o.law),
          hold: 2500,
        },
        {
          say: 'Check it with a table. $p \\to q${p implies q} is false in one row only, where $p${p} is true and $q${q} is false.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('imp', { gap: 140 });
            await o.t.highlightCell(CI_FALSE, 'imp', 'red');
          },
        },
        {
          say: 'For the right side, first a helper column, $\\neg p${not p}, then or it with $q${q}. $\\neg p \\lor q${not p or q} is false in that same row only, so the two columns match.',
          do: async (s, o) => {
            await o.t.fillColumn('np', { gap: 140 });
            await o.t.fillColumn('or', { gap: 140 });
            await o.t.highlightRows(CI_FALSE, 'red');
            await s.all(...CI_MATCH.map((same, i) => o.t.markRow(i, same ? '✓' : '✗')));
          },
          hold: 3000,
        },
        {
          say: 'Read it as a promise: if the build passes, we deploy. The promise holds exactly when the build fails or we deploy.',
          do: async (s, o) => {
            await o.r1.fadeIn();
            await o.r2.fadeIn({ shift: [0, 10] });
            await o.r3.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'The second identity splits a biconditional into two conditionals, one in each direction.',
          do: async (s, o) => {
            await s.ring([o.law.forms[0], 'f1'], { color: 'blue', shape: 'box' });
            await o.bic.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'substitution',
      title: 'Plugging in whole propositions',
      scene(s) {
        const head = (str, y) => s.text(str, { x: 60, y, size: 30, anchor: [0, 0.5], color: C.muted, visible: false });
        const h1 = head('A law is a template:', 60);
        const tpl = s.tex('\\neg(\\col{blue}{p} \\lor \\col{red}{q}) \\equiv \\neg \\col{blue}{p} \\land \\neg \\col{red}{q}', { y: 115, size: 38, visible: false });
        const inst = s.tex('\\neg(\\col{blue}{(r \\land s)} \\lor \\col{red}{\\neg t}) \\equiv \\neg \\col{blue}{(r \\land s)} \\land \\neg \\col{red}{\\neg t}', { y: 180, size: 38, visible: false });
        const map = s.tex('\\text{with } \\col{blue}{p = r \\land s} \\text{ and } \\col{red}{q = \\neg t}', { y: 235, size: 30, color: C.muted, visible: false });
        const h2 = head('Swap a part for an equivalent part:', 295);
        const big1 = s.tex(`(r \\lor u) \\land \\col{yellow}{${tex('(s -> t)')}}`, { y: 350, size: 38, visible: false });
        const big2 = s.tex(`\\equiv (r \\lor u) \\land \\col{yellow}{${tex('(~s | t)')}}`, { y: 410, size: 38, visible: false });
        const why2 = s.text('by $p \\to q \\equiv \\neg p \\lor q$, with $s$ for $p$ and $t$ for $q$', { y: 465, size: 30, color: C.muted, visible: false });
        const note = s.text('Match the shape first; the letters can stand for anything.', { y: 530, size: 30, color: C.blue, visible: false });
        return { h1, tpl, inst, map, h2, big1, big2, why2, note };
      },
      steps: [
        {
          say: 'The letters in a law are placeholders. De Morgan says: not, blue or red, is not blue and not red, whatever blue and red are.',
          do: async (s, o) => {
            await o.h1.fadeIn();
            await o.tpl.write({ duration: 1000 });
          },
        },
        {
          say: 'So plug in $r \\land s${r and s} for blue and $\\neg t${not t} for red. The law still holds, because its truth table never cared what the pieces were.',
          do: async (s, o) => {
            await o.inst.write({ duration: 1300 });
            await o.map.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'The second principle: replace one part of a formula by an equivalent part, and the whole formula stays equivalent. Here only the conditional is rewritten.',
          do: async (s, o) => {
            await o.h2.fadeIn();
            await o.big1.write({ duration: 900 });
            await o.big2.write({ duration: 1000 });
            await o.why2.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'So the first job is always to match the shape. Once the shape fits, the letters can stand for anything.',
          do: (s, o) => o.note.fadeIn({ shift: [0, 10] }),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-substitute',
      kind: 'blanks',
      title: 'Laws on compound pieces',
      say: 'Apply each law to whole pieces. Match the shape first, then plug in.',
      prompt: 'Pick the form each law produces, then name the law used in the last line.',
      lines: [
        ['\\text{Conditional identity:}\\quad ' + tex(BL1.target) + ' \\equiv {}', { id: 'cond', chips: BL1.options.map((f) => tex(f)), answer: BL1.answer, hint: 'Here the “$p$” of $p \\to q$ is the whole $r \\land s$, and the “$q$” is $\\neg t$.' }],
        ['\\text{De Morgan:}\\quad ' + tex(BL2.target) + ' \\equiv {}', { id: 'dem', chips: BL2.options.map((f) => tex(f)), answer: BL2.answer, hint: 'Treat $p \\to q$ as one block: negate each part and flip the “or”.' }],
        [
          tex(BL3) + ' \\equiv p\\quad\\text{by the}',
          { id: 'law', chips: ['\\text{absorption law}', '\\text{distributive law}', '\\text{domination law}'], answer: '\\text{absorption law}', hint: 'One part contains the other whole, with $q \\to r$ as the second letter.' },
        ],
      ],
      solution: [
        `$p \\to q \\equiv \\neg p \\lor q$ with $p = r \\land s$ and $q = \\neg t$: $${tex(BL1.target)} \\equiv ${BL1.answer}$.`,
        `$\\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$, with the whole block $p \\to q$ in the role of $p$ and $r$ in the role of $q$: $${tex(BL2.target)} \\equiv ${BL2.answer}$.`,
        `$p \\lor (p \\land q) \\equiv p$ with $q \\to r$ in the role of $q$: the **absorption law**.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'proof-format',
      title: 'Writing an equivalence proof',
      scene(s) {
        const goal = s.tex(`\\text{Show: }\\ ${tex(NEG_IMP[0][0])} \\equiv ${tex(NEG_IMP.at(-1)[0])}`, { y: 55, size: 34, visible: false });
        const p = s.proof({ x: 480, y: 92, width: 820, height: 440, size: 30, numbered: false, whyWidth: 300, visible: false });
        const note = s.text('One law per line, named on the right.', { y: 552, size: 30, color: C.muted, visible: false });
        return { goal, p, note };
      },
      steps: [
        {
          say: 'When does the rule “if deployed, then tested” fail? Let’s prove $\\neg(p \\to q)${not, p implies q} is equivalent to $p \\land \\neg q${p and not q}, starting from the left side.',
          do: async (s, o) => {
            await o.goal.write({ duration: 1000 });
            o.p.show();
            await chainLine(o.p, NEG_IMP, 0);
          },
        },
        {
          say: 'Rewrite the conditional with the conditional identity, and write the law’s name on the right.',
          do: async (s, o) => {
            const l = await chainLine(o.p, NEG_IMP, 1);
            await o.p.note(l, `$${lawTex(NEG_IMP_FORMS[1])}$`, { color: 'muted' });
          },
        },
        {
          say: 'Now the negation sits on an or, so De Morgan’s law pushes it inside and flips the or.',
          do: async (s, o) => {
            const l = await chainLine(o.p, NEG_IMP, 2);
            await o.p.note(l, `$${lawTex(NEG_IMP_FORMS[2])}$`, { color: 'muted' });
          },
        },
        {
          say: 'Double negation cancels the two nots, and we have reached the right side: deployed and not tested.',
          do: async (s, o) => {
            const l = await chainLine(o.p, NEG_IMP, 3);
            await o.p.note(l, `$${lawTex(NEG_IMP_FORMS[3])}$`, { color: 'muted' });
            await o.p.qed();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'simplify',
      title: 'Simplifying an access rule',
      scene(s) {
        const code = s.code('ok = (admin || owner) && !(admin && !owner);', { lang: 'c', x: 480, y: 50, size: 30, visible: false });
        const legend = s.text('$p$: admin,   $q$: owner', { y: 97, size: 30, color: C.muted, visible: false });
        const p = s.proof({ x: 480, y: 122, width: 840, height: 443, size: 30, numbered: false, whyWidth: 280, visible: false });
        const done = s.code('ok = owner;', { lang: 'c', x: 480, y: 50, size: 30, visible: false });
        return { code, legend, p, done };
      },
      steps: [
        {
          say: 'Here is an access rule someone wrote. Is there a simpler rule with the same behaviour? Call admin $p${p} and owner $q${q}, and start from the rule itself.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 10] });
            await o.legend.fadeIn();
            o.p.show();
            await chainLine(o.p, ACCESS, 0);
          },
        },
        {
          say: 'The second part is a negated and, so De Morgan’s law turns it into an or.',
          do: (s, o) => chainLine(o.p, ACCESS, 1),
        },
        {
          say: 'Then the double negation law clears the two nots in front of $q${q}.',
          do: (s, o) => chainLine(o.p, ACCESS, 2),
        },
        {
          say: 'Both ors now contain $q${q}. The commutative law puts $q${q} first in each.',
          do: (s, o) => chainLine(o.p, ACCESS, 3),
        },
        {
          say: 'Now the distributive law, read right to left, factors out $q${q}: q, or, p and not p.',
          do: (s, o) => chainLine(o.p, ACCESS, 4),
        },
        {
          say: 'The complement law turns $p \\land \\neg p${p and not p} into false.',
          do: (s, o) => chainLine(o.p, ACCESS, 5),
        },
        {
          say: 'The identity law drops the or false. The whole rule only asks: is the user the owner?',
          do: async (s, o) => {
            await chainLine(o.p, ACCESS, 6);
            await o.p.qed();
            await o.code.fadeOut();
            await o.done.fadeIn({ shift: [0, 10] });
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'law-traps',
      title: 'The trap: laws that aren’t',
      scene(s) {
        const fake = s.tex(`${tex(FAKE[0])} \\part{eq}{\\equiv} ${tex(FAKE[1])}`, { y: 65, size: 40, visible: false });
        const row = s.tex(`${envTex(FAKE_ROW, PQ)}:\\quad ${FAKE_EVAL_TEX}`, { y: 157, size: 30, color: C.blue, visible: false });
        const stamp = s.stamp('not a law', { x: 815, y: 66, color: 'red', size: 30 });
        const divider = s.line(80, 216, 880, 216, { color: C.muted, width: 2, visible: false });
        const p = s.proof({ x: 480, y: 228, width: 860, height: 332, size: 30, numbered: false, whyWidth: 300, visible: false });
        return { fake, row, stamp, divider, p };
      },
      steps: [
        {
          say: 'Trap one: inventing a law. Negating a conditional does not mean negating both of its sides.',
          do: async (s, o) => {
            await o.fake.write({ duration: 1000 });
            await s.ring([o.fake, 'eq'], { color: 'red' });
          },
        },
        {
          say: 'One row exposes it: with both true, the left side is false and the right side is true.',
          do: async (s, o) => {
            await o.row.fadeIn({ shift: [0, 10] });
            await o.stamp.slam();
          },
          hold: 3000,
        },
        {
          say: 'Trap two: squeezing two laws into one line. Here De Morgan and double negation were done together, and the or was never flipped.',
          do: async (s, o) => {
            await o.divider.draw({ duration: 500 });
            o.p.show();
            await o.p.add(tex(SQUEEZE[0]), { tex: true, kind: 'assume', why: 'start' });
            o.bad = o.p.add(`\\equiv ${tex(SQUEEZE[1])}`, { tex: true, why: 'De Morgan + double negation' });
            await o.bad;
            await o.p.strike(o.bad);
            await o.p.note(o.bad, `at $${envTex(SQUEEZE_ROW, PQ)}$: the start is $${SQUEEZE_VALS[0]}$, this line is $${SQUEEZE_VALS[1]}$`, { color: 'red' });
          },
        },
        {
          say: 'Written one law per line, the mistake has nowhere to hide: De Morgan turns the or into an and, then double negation tidies up.',
          do: async (s, o) => {
            await o.p.add(`\\equiv ${tex(SQUEEZE_FIX[1][0])}`, { tex: true, why: SQUEEZE_FIX[1][1] });
            await o.p.add(`\\equiv ${tex(SQUEEZE_FIX[2][0])}`, { tex: true, why: SQUEEZE_FIX[2][1], kind: 'conclude' });
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-prove',
      kind: 'workout',
      title: 'Prove it law by law',
      say: 'Grab paper. Prove this equivalence one law at a time, naming the law on every line.',
      ...PROVE_FIXED,
      rubric: [
        'Starts from one side and ends exactly at the other (or at $\\mathrm{T}$ for a tautology).',
        'Every line follows from the line above by exactly one law, applied in a correct direction.',
        'Every line names its law (conditional identity, De Morgan, distributive, …).',
        'Laws are applied to whole sub-formulas: the shape of the law matches the part being rewritten.',
      ],
      generate(rand) {
        const pr = rand.pick(PROVE_POOL);
        const names = rand.shuffle(['p', 'q', 'r']);
        return proveItem(pr, { p: names[0], q: names[1], r: names[2] });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'cp-laws',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words why this method works.',
      prompt: 'A chain of lines, each joined to the next by $\\equiv$ and a named law, is accepted as a proof that the first and last lines are equivalent. Why does that work, and why should each line use only one law?',
      points: [
        'Each law is an equivalence checked once (by a truth table) for every value of its letters, so it still holds with any propositions plugged in.',
        'Replacing a part of a formula by an equivalent part keeps the whole formula equivalent.',
        'Equivalence chains: if each line is equivalent to the next, the first line is equivalent to the last.',
        'One named law per line makes every step checkable; merged steps hide mistakes such as an unflipped connective.',
        'A claimed law that fails in even one row is not a law.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Laws are equivalences, checked once, reused with anything plugged in.', 110),
          recapItem(s, '• They come in dual pairs: swap $\\land$/$\\lor$ and $\\mathrm{T}$/$\\mathrm{F}$.', 200),
          recapItem(s, '• Conditional identities: $p \\to q \\equiv \\neg p \\lor q$, and $\\leftrightarrow$ is two $\\to$’s.', 290),
          recapItem(s, '• Proofs: start at one side, one named law per line, end at the other.', 380),
          recapItem(s, 'Next: predicates and quantifiers.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'The laws of logic are equivalences, checked once and reused with anything plugged in for their letters.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'They come in dual pairs, and the conditional identities turn every arrow into nots and ors.',
          do: async (s, o) => {
            await o.items[1].fadeIn({ shift: [-16, 0] });
            await o.items[2].fadeIn({ shift: [-16, 0] });
          },
        },
        {
          say: 'An equivalence proof starts at one side and ends at the other, with one named law on every line.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time, propositions get variables: predicates and quantifiers.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
