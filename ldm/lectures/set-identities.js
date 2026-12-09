/**
 * Lecture 17 · Set identities (ldm/PLAN.md). CSE 2400 schedule: Sep 29.
 *
 * Beat design:
 *   dictionary          scene    one element x in a Venn diagram: ∩ is “and”, ∪ is “or”, complement is “not”, U/∅ are T/F
 *   what-identity       scene    an identity holds for every choice of sets; A ∪ B = A works for one choice of user groups, fails for another
 *   laws                scene    the table of set laws on two pages (paired by duality), then the difference law A − B = A ∩ B̄
 *   try-law             try      name the law behind one rewriting step (distributive, read right to left)
 *   law-proof           scene    a firewall rule A ∪ (Ā ∩ B) simplified to A ∪ B by a chain of named laws; the usual route
 *   wo-laws             workout  prove an identity by laws, one law per step (generate: four chains, renamed sets, every link checked)
 *   element-chain       scene    element argument as a chain of ⟺: files untouched by two commits, A − (B ∪ C) = (A − B) ∩ (A − C)
 *   two-inclusions      scene    when a step only runs one way: absorption A ∩ (A ∪ B) = A by ⊆ and ⊇
 *   fill-element        blanks   complete the ⟺ chain for A ∩ (B − C) = (A ∩ B) − C
 *   membership-table    scene    a 1/0 membership table proves (A ∪ B) − C = (A − C) ∪ (B − C): eight rows agree
 *   counterexample      scene    the trap: A ∪ (B − C) vs (A ∪ B) − C; two rows disagree, one row becomes concrete sets
 *   try-counter         try      which sets disprove (A − B) ∪ B = A
 *   wo-disprove         workout  disprove a non-identity with concrete sets (generate: six equations, the element varies)
 *   explain-identities  explain  three ways to prove, one way to disprove
 *   recap               scene    summary
 *
 * Every set, membership column, disagreeing row and counterexample comes from `_sets-lib.js` (member, diffRows,
 * evalSet); every law and every step of every chain is checked to be an identity when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { X, member, rows, diffRows, texX, evalSet, texSet, rowSets, union, equal } from './_sets-lib.js';

// ---------------------------------------------------------------- data (computed, no DOM)

const { cup, cap, bar, minus } = X;
const SA = X.v('A');
const SB = X.v('B');
const SC = X.v('C');
const AB = ['A', 'B'];
const ABC = ['A', 'B', 'C'];

function assert(ok, msg) {
  if (!ok) throw new Error(`set-identities: ${msg}`);
}
/** Names of the sets an expression mentions. */
function namesOf(e, out = new Set()) {
  if (e.op === 'v') out.add(e.n);
  if (e.a) namesOf(e.a, out);
  if (e.b) namesOf(e.b, out);
  return out;
}
const isIdentity = (e1, e2) => {
  const names = [...new Set([...namesOf(e1), ...namesOf(e2)])].sort();
  return diffRows(e1, e2, names.length ? names : ['A']).length === 0;
};
const eqTex = (e1, e2) => `${texX(e1)} = ${texX(e2)}`;

// beat `what-identity`: user groups
const WI_A = [3, 5, 8];
const WI_B1 = [5];
const WI_B2 = [9];
const WI_L1 = union(WI_A, WI_B1);
const WI_L2 = union(WI_A, WI_B2);
assert(equal(WI_L1, WI_A) && !equal(WI_L2, WI_A), 'what-identity: the first choice must work, the second fail');
assert(isIdentity(cup(SA, SB), cup(SB, SA)) && !isIdentity(cup(SA, SB), SA), 'what-identity equations');

// beat `laws`: every pair is checked; associative laws keep their parentheses explicitly
const pair = (e1, e2, tex) => {
  assert(isIdentity(e1, e2), `law ${tex ?? eqTex(e1, e2)} is not an identity`);
  return tex ?? eqTex(e1, e2);
};
const line = (...pieces) => pieces.join(',\\quad ');
const LAWS1 = [
  { key: 'commutative', name: 'commutative', lines: [line(pair(cup(SA, SB), cup(SB, SA)), pair(cap(SA, SB), cap(SB, SA)))] },
  {
    key: 'associative',
    name: 'associative',
    lines: [
      pair(cup(cup(SA, SB), SC), cup(SA, cup(SB, SC)), '(A \\cup B) \\cup C = A \\cup (B \\cup C)'),
      pair(cap(cap(SA, SB), SC), cap(SA, cap(SB, SC)), '(A \\cap B) \\cap C = A \\cap (B \\cap C)'),
    ],
  },
  {
    key: 'distributive',
    name: 'distributive',
    lines: [pair(cup(SA, cap(SB, SC)), cap(cup(SA, SB), cup(SA, SC))), pair(cap(SA, cup(SB, SC)), cup(cap(SA, SB), cap(SA, SC)))],
  },
  { key: 'idempotent', name: 'idempotent', lines: [line(pair(cup(SA, SA), SA), pair(cap(SA, SA), SA))] },
  { key: 'absorption', name: 'absorption', lines: [line(pair(cup(SA, cap(SA, SB)), SA), pair(cap(SA, cup(SA, SB)), SA))] },
];
const LAWS2 = [
  { key: 'identity', name: 'identity', lines: [line(pair(cup(SA, X.O), SA), pair(cap(SA, X.U), SA))] },
  { key: 'domination', name: 'domination', lines: [line(pair(cup(SA, X.U), X.U), pair(cap(SA, X.O), X.O))] },
  {
    key: 'complement',
    name: 'complement',
    lines: [line(pair(cup(SA, bar(SA)), X.U), pair(cap(SA, bar(SA)), X.O)), line(pair(bar(X.U), X.O), pair(bar(X.O), X.U))],
  },
  { key: 'double', name: 'double complement', lines: [pair(bar(bar(SA)), SA)] },
  { key: 'demorgan', name: 'De Morgan', lines: [pair(bar(cup(SA, SB)), cap(bar(SA), bar(SB))), pair(bar(cap(SA, SB)), cup(bar(SA), bar(SB)))] },
  { key: 'difference', name: 'difference', lines: [pair(minus(SA, SB), cap(SA, bar(SB)))] },
];

// try `try-law`: (P ∪ Q) ∩ (P ∪ R) = P ∪ (Q ∩ R)
const TL_P = X.v('P');
const TL_Q = X.v('Q');
const TL_R = X.v('R');
const TL_L = cap(cup(TL_P, TL_Q), cup(TL_P, TL_R));
const TL_RHS = cup(TL_P, cap(TL_Q, TL_R));
assert(isIdentity(TL_L, TL_RHS), 'try-law');

/** A chain of rewrites: [{ e, law }], the first law is the starting point. Every link is checked. */
function chain(steps, what) {
  for (let i = 1; i < steps.length; i++) assert(isIdentity(steps[i - 1].e, steps[i].e), `${what}: step ${i} (${steps[i].law}) is not valid`);
  return steps;
}
const st = (e, law) => ({ e, law });

// beat `law-proof`: firewall rule
const LP = chain(
  [
    st(cup(SA, cap(bar(SA), SB)), 'left side'),
    st(cap(cup(SA, bar(SA)), cup(SA, SB)), 'distributive'),
    st(cap(X.U, cup(SA, SB)), 'complement'),
    st(cap(cup(SA, SB), X.U), 'commutative'),
    st(cup(SA, SB), 'identity'),
  ],
  'law-proof',
);

// workout `wo-laws`: four chains in two set names
const LAW_CHAINS = {
  rejoin: (a, b) => [
    st(cup(minus(a, b), cap(a, b)), 'start'),
    st(cup(cap(a, bar(b)), cap(a, b)), 'difference'),
    st(cap(a, cup(bar(b), b)), 'distributive'),
    st(cap(a, cup(b, bar(b))), 'commutative'),
    st(cap(a, X.U), 'complement'),
    st(a, 'identity'),
  ],
  split: (a, b) => [st(cup(cap(a, b), cap(a, bar(b))), 'start'), st(cap(a, cup(b, bar(b))), 'distributive'), st(cap(a, X.U), 'complement'), st(a, 'identity')],
  cancel: (a, b) => [
    st(cap(a, cup(bar(a), b)), 'start'),
    st(cup(cap(a, bar(a)), cap(a, b)), 'distributive'),
    st(cup(X.O, cap(a, b)), 'complement'),
    st(cup(cap(a, b), X.O), 'commutative'),
    st(cap(a, b), 'identity'),
  ],
  morgan: (a, b) => [
    st(cup(bar(cup(bar(a), b)), b), 'start'),
    st(cup(cap(bar(bar(a)), bar(b)), b), 'De Morgan'),
    st(cup(cap(a, bar(b)), b), 'double complement'),
    st(cup(b, cap(a, bar(b))), 'commutative'),
    st(cap(cup(b, a), cup(b, bar(b))), 'distributive'),
    st(cap(cup(b, a), X.U), 'complement'),
    st(cup(b, a), 'identity'),
    st(cup(a, b), 'commutative'),
  ],
};
const LETTERS = [
  ['A', 'B'],
  ['P', 'Q'],
  ['S', 'T'],
  ['X', 'Y'],
];
for (const [k, f] of Object.entries(LAW_CHAINS)) for (const [p, q] of LETTERS) chain(f(X.v(p), X.v(q)), `wo-laws ${k} ${p}${q}`);

const LAW_HINT = {
  rejoin: 'Turn the minus into an intersection first (difference law); then both pieces start with the same set, so factor it out.',
  split: 'Both pieces intersect the same set: factor it out with the distributive law, read right to left.',
  cancel: 'Distribute the intersection over the union, then look for a set intersected with its own complement.',
  morgan: 'Push the outer complement inside with De Morgan, cancel the double complement, then distribute the union.',
};

function lawItem(kind, [p, q]) {
  const steps = chain(LAW_CHAINS[kind](X.v(p), X.v(q)), `wo-laws ${kind}`);
  const L = texX(steps[0].e);
  const R = texX(steps.at(-1).e);
  const laws = steps.slice(1).map((s) => s.law);
  return {
    prompt: `Prove the identity $${L} = ${R}$ using the set laws (and the difference law $${p} - ${q} = ${p} \\cap \\overline{${q}}$ if you need it). Name the law at every step.`,
    answer: { type: 'proof' },
    hints: [LAW_HINT[kind], `One route uses, in order: ${laws.join(', ')}.`],
    solution: [
      '**Proof.** Start from the left side and rewrite one law at a time.',
      `$${L}$`,
      ...steps.slice(1).map((s) => `$= ${texX(s.e)}$ (${s.law})`),
      `The chain ends at the right side, so $${L} = ${R}$. ∎`,
    ],
  };
}
const WO_LAWS = lawItem('rejoin', ['A', 'B']);

// beat `element-chain`: files untouched by two commits
assert(isIdentity(minus(SA, cup(SB, SC)), cap(minus(SA, SB), minus(SA, SC))), 'element-chain');
// beat `two-inclusions`: absorption
assert(isIdentity(cap(SA, cup(SA, SB)), SA), 'two-inclusions');
// blanks `fill-element`: the identity holds and the wrong chips really are different sets
const FE_L = cap(SA, minus(SB, SC));
const FE_R = minus(cap(SA, SB), SC);
assert(isIdentity(FE_L, FE_R), 'fill-element');
for (const wrong of [cup(cap(SA, SB), SC), cap(minus(SA, SB), SC)]) assert(!isIdentity(FE_R, wrong), 'fill-element distractor equals the answer');

// beat `membership-table`
const MT_L = minus(cup(SA, SB), SC);
const MT_R = cup(minus(SA, SC), minus(SB, SC));
assert(isIdentity(MT_L, MT_R), 'membership-table');

// beat `counterexample`
const CE_L = cup(SA, minus(SB, SC));
const CE_R = minus(cup(SA, SB), SC);
const CE_DIFF = diffRows(CE_L, CE_R, ABC);
const ROWS3 = rows(ABC);
const trues = (row) => Object.values(row).filter(Boolean).length;
/** The disagreeing row with the fewest sets in it (the smallest counterexample). */
const smallestRow = (diff, names) => {
  const all = rows(names);
  return [...diff].sort((i, j) => trues(all[i]) - trues(all[j]) || i - j)[0];
};
const CE_ROW = ROWS3[smallestRow(CE_DIFF, ABC)];
const CE_SETS = rowSets(CE_ROW, ABC);
const CE_U = [1];
const CE_LV = evalSet(CE_L, CE_SETS, CE_U);
const CE_RV = evalSet(CE_R, CE_SETS, CE_U);
assert(CE_DIFF.length === 2 && CE_DIFF.every((i) => ROWS3[i].A && ROWS3[i].C), 'counterexample: narration says two rows, both with A and C');
assert(CE_ROW.A && !CE_ROW.B && CE_ROW.C, 'counterexample: narration uses the row 1, 0, 1');
assert(!equal(CE_LV, CE_RV), 'counterexample sets');
const CE_SETS_TEX = ABC.map((n) => `${n} = ${texSet(CE_SETS[n])}`).join(',\\;\\; ');

// try `try-counter`: (A − B) ∪ B = A
const TC_L = cup(minus(SA, SB), SB);
const TC_CHOICES = [
  { id: 'a', A: [1, 2], B: [2] },
  { id: 'b', A: [1, 2], B: [3] },
  { id: 'c', A: [4], B: [4] },
  { id: 'd', A: [1, 2, 3], B: [] },
].map((c) => {
  const env = { A: c.A, B: c.B };
  const U = union(c.A, c.B);
  const left = evalSet(TC_L, env, U);
  return { ...c, left, holds: equal(left, c.A) };
});
const TC_ANSWER = TC_CHOICES.filter((c) => !c.holds).map((c) => c.id);
assert(TC_ANSWER.length === 1, 'try-counter needs exactly one counterexample');
const tcLabel = (c) => `$A = ${texSet(c.A)}$, $B = ${texSet(c.B)}$`;

// workout `wo-disprove`: equations that are not identities
const NON_IDS = [
  { l: minus(SA, cap(SB, SC)), r: cap(minus(SA, SB), minus(SA, SC)), names: ABC, hint: 'Compare with De Morgan: removing $B \\cap C$ removes less than removing $B$ and removing $C$.' },
  { l: cap(cup(SA, SB), SC), r: cup(SA, cap(SB, SC)), names: ABC, hint: 'Think about an element that is in $A$ but not in $C$.' },
  { l: bar(cap(SA, SB)), r: cap(bar(SA), bar(SB)), names: AB, hint: 'This is a misremembered De Morgan law. Try an element in exactly one of the two sets.' },
  { l: cup(minus(SA, SB), minus(SB, SA)), r: cup(SA, SB), names: AB, hint: 'Which elements of $A \\cup B$ are in neither difference?' },
  { l: cup(SA, minus(SB, SA)), r: SB, names: AB, hint: 'The left side contains all of $A$. Does the right side?' },
  { l: minus(SA, SB), r: minus(SB, SA), names: AB, hint: 'Difference is not commutative: put one element in $A$ only.' },
];
for (const q of NON_IDS) assert(diffRows(q.l, q.r, q.names).length > 0, `wo-disprove: ${eqTex(q.l, q.r)} is an identity`);

function disproveItem(k, el) {
  const q = NON_IDS[k];
  const diff = diffRows(q.l, q.r, q.names);
  const row = rows(q.names)[smallestRow(diff, q.names)];
  const env = rowSets(row, q.names, el);
  const U = [el];
  const lv = evalSet(q.l, env, U);
  const rv = evalSet(q.r, env, U);
  assert(!equal(lv, rv), 'wo-disprove: the counterexample does not separate the sides');
  const L = texX(q.l);
  const R = texX(q.r);
  const bits = q.names.map((n) => (row[n] ? 1 : 0)).join(', ');
  const setsTex = q.names.map((n) => `${n} = ${texSet(env[n])}`).join(',\\ ');
  return {
    prompt: `Show that $${L} = ${R}$ is **not** a set identity: give concrete sets (and the universe $U$, if a complement appears) and compute both sides.`,
    answer: { type: 'proof', noun: 'counterexample' },
    hints: [q.hint, `In a membership table, the row $(${q.names.join(', ')}) = (${bits})$ disagrees. Turn that row into sets with one element.`],
    solution: [
      `In the membership table, the row where ${q.names.map((n) => `$${n}$`).join(', ')} are $${bits}$ gives different values for the two sides, so one element with that membership pattern is enough.`,
      `Take $U = ${texSet(U)}$ and $${setsTex}$.`,
      `Then $${L} = ${texSet(lv)}$ but $${R} = ${texSet(rv)}$.`,
      `The two sides are different sets, so the equation fails for these sets and is not an identity. ∎`,
    ],
  };
}
const WO_DIS = disproveItem(0, 1);

// ---------------------------------------------------------------- scene helpers

const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 80, y, size: 32, anchor: [0, 0.5], width: 820, align: 'left', color, visible: false });

/** One page of laws: name (right-aligned at x = 320) beside one or two lines of TeX. */
function lawPage(s, laws, y0) {
  let y = y0;
  return laws.map((law) => {
    const name = s.text(law.name, { x: 312, y, size: 30, anchor: [1, 0.5], color: C.purple, visible: false });
    const lines = law.lines.map((tex, k) => s.tex(tex, { x: 330, y: y + k * 54, size: 30, anchor: [0, 0.5], visible: false }));
    y += law.lines.length * 54 + 16;
    return { key: law.key, name, lines };
  });
}
const showLaw = (s, law, i) => s.all(law.name.fadeIn({ delay: i * 160, shift: [-10, 0] }), ...law.lines.map((l) => l.fadeIn({ delay: i * 160 + 60, shift: [-10, 0] })));
const hideLaw = (s, law, i) => s.all(law.name.fadeOut({ delay: i * 50, shift: [0, -16] }), ...law.lines.map((l) => l.fadeOut({ delay: i * 50, shift: [0, -16] })));

/** Membership table (1 = in the set) with two result columns L and R. */
const memberTable = (s, l, r, y) =>
  s.truthTable({
    x: 480,
    y,
    size: 30,
    T: '1',
    F: '0',
    vars: ABC,
    visible: false,
    cols: [
      { tex: texX(l), key: 'L', fn: (v) => member(l, v) },
      { tex: texX(r), key: 'R', fn: (v) => member(r, v) },
    ],
  });

// ---------------------------------------------------------------- lecture

export default {
  id: 'set-identities',
  title: 'Set identities',
  goals: [
    'Translate ∩, ∪ and complement into “and”, “or” and “not” on membership statements.',
    'Use the set laws to rewrite set expressions and to prove identities step by step, naming each law.',
    'Prove an identity by an element argument (a chain of “if and only if”, or two inclusions) or by a membership table.',
    'Disprove a set equation with a counterexample built from one disagreeing row.',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'dictionary',
      title: 'Sets speak logic',
      scene(s) {
        const venn = s.venn({ x: 240, y: 300, sets: AB, r: 90, visible: false });
        const rowsTex = [
          'x \\in A \\cap B \\iff x \\in A \\part{op}{\\land} x \\in B',
          'x \\in A \\cup B \\iff x \\in A \\part{op}{\\lor} x \\in B',
          'x \\in \\overline{A} \\iff \\part{op}{\\neg}(x \\in A)',
          'x \\in U \\iff \\part{op}{\\mathrm{T}}',
          'x \\in \\emptyset \\iff \\part{op}{\\mathrm{F}}',
        ].map((tex, i) => s.tex(tex, { x: 445, y: 140 + i * 80, size: 30, anchor: [0, 0.5], visible: false }));
        const foot = s.text('Every law of logic becomes a law about sets.', { x: 480, y: 545, size: 30, color: C.blue, visible: false });
        return { venn, rows: rowsTex, foot };
      },
      steps: [
        {
          say: 'Every set operation is really a question about one element. Put an element $x${x} in the picture and ask two yes-or-no questions: is it in $A${A}, and is it in $B${B}?',
          do: async (s, o) => {
            await o.venn.fadeIn({ shift: [0, 0] });
            await o.venn.element('A&B', 'x', { color: 'yellow' });
          },
        },
        {
          say: 'The element is in $A \\cap B${A intersect B} exactly when it is in $A${A} and in $B${B}. Intersection is the word “and”.',
          do: async (s, o) => {
            await s.all(o.venn.shade('A&B', { color: 'blue' }), o.rows[0].write());
            await o.rows[0].color('op', C.green);
          },
        },
        {
          say: 'Union is “or”: $x${x} is in $A \\cup B${A union B} when it is in at least one of the two.',
          do: async (s, o) => {
            await o.venn.clearShade();
            await s.all(o.venn.shade('A|B', { color: 'blue' }), o.rows[1].write());
            await o.rows[1].color('op', C.green);
          },
        },
        {
          say: 'Complement is “not”: $x${x} is in the complement of $A${A} when it is not in $A${A}. The universe $U${U} plays the part of true, and the empty set the part of false.',
          do: async (s, o) => {
            await o.venn.clearShade();
            await s.all(o.venn.shade('!A', { color: 'blue' }), o.rows[2].write());
            await o.rows[2].color('op', C.green);
            await s.all(o.rows[3].fadeIn({ shift: [-10, 0] }), o.rows[4].fadeIn({ shift: [-10, 0], delay: 200 }));
          },
        },
        {
          say: 'So every law of logic you already know turns into a law about sets, and it comes with the same proof.',
          do: async (s, o) => {
            await o.venn.clearShade();
            await o.foot.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'what-identity',
      title: 'What an identity is',
      scene(s) {
        const e1 = s.tex('A \\cup B = B \\cup A', { x: 300, y: 80, size: 38, visible: false });
        const tag1 = s.text('true for every $A$ and $B$', { x: 680, y: 80, size: 30, color: C.green, visible: false });
        const e2 = s.tex('A \\cup B = A', { x: 300, y: 180, size: 38, visible: false });
        const t1 = s.tex(`A = ${texSet(WI_A)},\\; B = ${texSet(WI_B1)}:\\quad A \\cup B = ${texSet(WI_L1)} = A \\;\\; \\col{green}{\\checkmark}`, { x: 480, y: 280, size: 32, visible: false });
        const t2 = s.tex(`A = ${texSet(WI_A)},\\; B = ${texSet(WI_B2)}:\\quad A \\cup B = ${texSet(WI_L2)} \\ne A \\;\\; \\col{red}{\\times}`, { x: 480, y: 360, size: 32, visible: false });
        const stamp = s.stamp('not an identity', { x: 680, y: 182, color: 'red', size: 30 });
        const prove = s.text('To prove one: laws, elements, or a membership table.', { x: 480, y: 470, size: 30, width: 860, color: C.blue, visible: false });
        const disprove = s.text('To disprove one: a single counterexample.', { x: 480, y: 530, size: 30, color: C.yellow, visible: false });
        return { e1, tag1, e2, t1, t2, stamp, prove, disprove };
      },
      steps: [
        {
          say: 'An identity is an equation between sets that holds no matter which sets you plug in. $A \\cup B = B \\cup A${A union B equals B union A} is one: the order of a union never matters.',
          do: async (s, o) => {
            await o.e1.write();
            await o.tag1.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Compare $A \\cup B = A${A union B equals A}. Take user groups: $A${A} holds the users with IDs three, five and eight, and $B${B} holds just user five. Both sides come out the same.',
          do: async (s, o) => {
            await o.e2.write();
            await o.t1.write();
          },
        },
        {
          say: 'Now let $B${B} hold user nine instead. The left side gains nine and the right side does not, so the equation fails.',
          do: async (s, o) => {
            await o.t2.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'One choice where it works proves nothing, and one choice where it fails disproves it. A proof needs an argument about arbitrary sets: by laws, by elements, or by a membership table.',
          do: async (s, o) => {
            await o.prove.fadeIn();
            await o.disprove.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'laws',
      title: 'The set laws',
      scene(s) {
        const page1 = lawPage(s, LAWS1, 80);
        const page2 = lawPage(s, LAWS2, 70);
        const absorb = page1.find((l) => l.key === 'absorption');
        const diff = page2.find((l) => l.key === 'difference');
        return { page1, page2, absorb, diff };
      },
      steps: [
        {
          say: 'Here are the laws for union and intersection. Each one is a law of logic run through the dictionary, and they come in pairs: swap union with intersection, and the empty set with $U${U}.',
          do: (s, o) => s.all(o.page1.map((law, i) => showLaw(s, law, i))),
        },
        {
          say: 'Absorption is the one people forget. $A${A} union, $A \\cap B${A intersect B}, is just $A${A}, because everything in $A \\cap B${A intersect B} was already in $A${A}.',
          do: async (s, o) => {
            o.ring = s.ring(o.absorb.lines[0], { color: 'yellow', shape: 'box' });
            await o.ring;
            await o.absorb.name.indicate();
          },
        },
        {
          say: 'The second page is about $U${U}, the empty set and complements: identity, domination, complement, double complement, and De Morgan.',
          do: async (s, o) => {
            await s.all(...o.page1.map((law, i) => hideLaw(s, law, i)), o.ring.fadeOut());
            await s.all(o.page2.map((law, i) => showLaw(s, law, i)));
          },
        },
        {
          say: 'One more, the difference law: $A - B${A minus B} is $A${A} intersect the complement of $B${B}. It turns every minus into an intersection, so all the other laws can act on it.',
          do: async (s, o) => {
            await o.diff.lines[0].indicate({ color: C.green, duration: 1000 });
            await s.ring(o.diff.lines[0], { color: 'green', shape: 'box' });
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-law',
      kind: 'try',
      title: 'Name the law',
      say: 'Which law makes this one step? Look at the shape before you look at the letters.',
      prompt: `Which single law justifies the step $$${texX(TL_L)} = ${texX(TL_RHS)}?$$`,
      answer: { type: 'choice', value: 'dist' },
      choices: [
        { id: 'dist', label: 'Distributive', why: 'Right: $P \\cup (Q \\cap R) = (P \\cup Q) \\cap (P \\cup R)$, read from right to left. Union distributes over intersection, and here the common $P$ is factored out.' },
        { id: 'assoc', label: 'Associative', why: 'Associativity regroups one operation used twice, like $(P \\cup Q) \\cup R$. This step mixes $\\cup$ and $\\cap$.' },
        { id: 'absorb', label: 'Absorption', why: 'Absorption deletes a part, as in $P \\cup (P \\cap Q) = P$. Here nothing disappears: $Q$ and $R$ are both still there.' },
        { id: 'dem', label: 'De Morgan', why: 'De Morgan moves a complement across $\\cup$ or $\\cap$. No complement appears in this step.' },
      ],
      hint: 'Both parts of the left side contain $P \\cup \\ldots$. Which law pulls out a common piece?',
      solution: [
        'The distributive law says $P \\cup (Q \\cap R) = (P \\cup Q) \\cap (P \\cup R)$.',
        'The step in the question is that law read from right to left: the common $P$ is pulled out of both factors.',
        'Laws work in both directions, just like the laws of logic.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'law-proof',
      title: 'A proof by laws',
      scene(s) {
        const legend = s.text('$A$: trusted hosts  ·  $B$: allowlisted hosts', { x: 480, y: 48, size: 30, color: C.muted, visible: false });
        const goal = s.tex(`${texX(LP[0].e)} = ${texX(LP.at(-1).e)}`, { x: 480, y: 100, size: 36, visible: false });
        const p = s.proof({ x: 480, y: 140, width: 880, height: 300, size: 32, numbered: false, visible: false });
        const route = s.text('Usual route: difference law → De Morgan → distribute → complement, identity, domination.', {
          x: 480,
          y: 500,
          size: 30,
          width: 860,
          color: C.blue,
          visible: false,
        });
        return { legend, goal, p, route };
      },
      steps: [
        {
          say: 'A firewall passes a request if its host is trusted, or if the host is untrusted but on the allowlist. In sets that is $A \\cup (\\overline{A} \\cap B)${A union, A complement intersect B}. Is there a simpler rule?',
          do: async (s, o) => {
            await o.legend.fadeIn();
            await o.goal.write();
          },
        },
        {
          say: 'Start from the left side. Union distributes over intersection, exactly the way “or” distributes over “and”.',
          do: async (s, o) => {
            o.p.show();
            await o.p.add(texX(LP[0].e), { tex: true, why: LP[0].law, kind: 'assume' });
            await o.p.add(`= ${texX(LP[1].e)}`, { tex: true, why: LP[1].law });
          },
        },
        {
          say: 'A set together with its own complement is everything, so the complement law turns that first factor into $U${U}.',
          do: async (s, o) => {
            o.l2 = o.p.add(`= ${texX(LP[2].e)}`, { tex: true, why: LP[2].law });
            await o.l2;
            await o.p.highlight(o.l2, 'yellow');
          },
        },
        {
          say: 'Swap the order, and intersecting with $U${U} changes nothing: that is the identity law. The rule is just “trusted or allowlisted”.',
          do: async (s, o) => {
            await o.p.unhighlight(o.l2);
            await o.p.add(`= ${texX(LP[3].e)}`, { tex: true, why: LP[3].law });
            await o.p.add(`= ${texX(LP[4].e)}`, { tex: true, why: LP[4].law, kind: 'conclude' });
            await o.p.qed();
            await o.goal.indicate({ color: C.green });
          },
        },
        {
          say: 'Most chains follow one route. Replace each minus with the difference law, push complements inward with De Morgan, distribute, and tidy up with the complement, identity and domination laws.',
          do: (s, o) => o.route.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-laws',
      kind: 'workout',
      title: 'Prove it with laws',
      say: 'Grab paper. Prove this identity one law at a time, and name the law at every step.',
      prompt: WO_LAWS.prompt,
      answer: WO_LAWS.answer,
      hints: WO_LAWS.hints,
      solution: WO_LAWS.solution,
      rubric: [
        'Starts from one side and ends exactly at the other side.',
        'Every step applies exactly one law (or the difference law), correctly and in a valid direction.',
        'Every step names its law.',
        'Uses the complement law only on a set and its own complement, and the identity or domination law with the right constant ($\\emptyset$ for $\\cup$, $U$ for $\\cap$ in the identity law).',
      ],
      generate(rand) {
        return lawItem(rand.pick(Object.keys(LAW_CHAINS)), rand.pick(LETTERS));
      },
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'element-chain',
      title: 'A proof by elements',
      scene(s) {
        const head = s.tex('A - (B \\cup C) = (A - B) \\cap (A - C)', { x: 480, y: 52, size: 34, visible: false });
        const legend = s.text('$A$: repo files  ·  $B$, $C$: files two commits changed', { x: 480, y: 100, size: 30, color: C.muted, visible: false });
        const p = s.proof({ x: 480, y: 135, width: 900, height: 430, size: 30, numbered: false, visible: false });
        return { head, legend, p };
      },
      steps: [
        {
          say: 'Now a proof by elements. $A${A} is the set of files in a repository, and $B${B} and $C${C} are the files changed by two commits. The files that neither commit touched form $A - (B \\cup C)${A minus, B union C}.',
          do: async (s, o) => {
            await o.head.write();
            await o.legend.fadeIn();
          },
        },
        {
          say: 'Take any element $x${x}, and translate membership into logic, one definition at a time.',
          do: async (s, o) => {
            o.p.show();
            await o.p.add('x \\in A - (B \\cup C)', { tex: true, why: 'any element $x$', kind: 'assume' });
            await o.p.add('\\iff x \\in A \\land \\neg(x \\in B \\cup C)', { tex: true, why: 'def. of $-$' });
            await o.p.add('\\iff x \\in A \\land \\neg(x \\in B \\lor x \\in C)', { tex: true, why: 'def. of $\\cup$' });
          },
        },
        {
          say: 'De Morgan for logic splits “not, in B or in C” into “not in B, and not in C”.',
          do: async (s, o) => {
            o.dm = o.p.add('\\iff x \\in A \\land x \\notin B \\land x \\notin C', { tex: true, why: 'De Morgan (logic)' });
            await o.dm;
            await o.p.highlight(o.dm, 'yellow');
          },
        },
        {
          say: 'Idempotence lets you use “x is in A” twice, once beside each condition. That regroups into two differences, and “and” becomes intersection.',
          do: async (s, o) => {
            await o.p.unhighlight(o.dm);
            await o.p.add('\\iff x \\in A - B \\land x \\in A - C', { tex: true, why: 'idempotent, def. of $-$' });
            await o.p.add('\\iff x \\in (A - B) \\cap (A - C)', { tex: true, why: 'def. of $\\cap$', kind: 'conclude' });
          },
        },
        {
          say: 'Every link is an “if and only if”, so the chain proves both inclusions at once, and the two sets are equal.',
          do: async (s, o) => {
            await o.p.note(-1, 'each step is ⟺, so ⊆ and ⊇ in one go', { color: 'green' });
            await o.p.qed();
            await o.head.indicate({ color: C.green });
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'two-inclusions',
      title: 'Two inclusions',
      scene(s) {
        const card = s.defCard({ y: 70, width: 760, title: false, kind: 'note', body: 'To prove $S = T$, prove $S \\subseteq T$ and $T \\subseteq S$.', visible: false });
        const goal = s.tex('A \\cap (A \\cup B) = A', { x: 480, y: 138, size: 36, visible: false });
        const p = s.proof({ x: 480, y: 100, width: 880, height: 465, size: 30, visible: false });
        return { card, goal, p };
      },
      steps: [
        {
          say: 'Some steps only run one way, and then a chain of “if and only if” breaks. Fall back on what equal sets means: each one is a subset of the other.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.goal.write();
          },
        },
        {
          say: 'Absorption, by two inclusions. An element of $A \\cap (A \\cup B)${A intersect, A union B} is in both parts, so in particular it is in $A${A}. That step throws information away, so it only runs forward.',
          do: async (s, o) => {
            await s.all(o.card.fadeOut(), o.goal.moveTo(480, 60));
            o.p.show();
            await o.p.add('**(⊆)** Let $x \\in A \\cap (A \\cup B)$.', { kind: 'assume', why: 'arbitrary element' });
            await o.p.add('Then $x \\in A$.', { why: 'def. of $\\cap$' });
            await o.p.add('So $A \\cap (A \\cup B) \\subseteq A$.', { why: '$x$ was arbitrary' });
          },
        },
        {
          say: 'For the other direction, start with $x${x} in $A${A}. A union contains everything in $A${A}, so $x${x} is in $A \\cup B${A union B}, and therefore in both parts of the intersection.',
          do: async (s, o) => {
            await o.p.add('**(⊇)** Let $x \\in A$.', { kind: 'assume', why: 'arbitrary element' });
            await o.p.add('Then $x \\in A \\cup B$.', { why: 'def. of $\\cup$' });
            await o.p.add('So $x \\in A \\cap (A \\cup B)$; hence $A \\subseteq A \\cap (A \\cup B)$.', { why: 'def. of $\\cap$' });
          },
        },
        {
          say: 'Both inclusions hold, so the sets are equal. Each half starts from an arbitrary element of one side and lands in the other side.',
          do: async (s, o) => {
            await o.p.add('Therefore $A \\cap (A \\cup B) = A$.', { kind: 'conclude', why: 'both inclusions' });
            await o.p.qed();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'fill-element',
      kind: 'blanks',
      title: 'Finish the element chain',
      say: 'Your turn: fill in the missing pieces of this element argument.',
      prompt: `Complete the element argument that $${eqTex(FE_L, FE_R)}$. Each line is equivalent to the one before it.`,
      lines: [
        [
          'x \\in A \\cap (B - C) \\iff x \\in A \\land (',
          {
            id: 'diff',
            chips: ['x \\in B \\land x \\notin C', 'x \\in B \\lor x \\notin C', 'x \\notin B \\land x \\in C'],
            answer: 'x \\in B \\land x \\notin C',
            hint: 'Unpack $x \\in B - C$ with the definition of difference.',
          },
          ')',
        ],
        [
          '\\iff (x \\in A \\land x \\in B) \\land x \\notin C \\quad \\text{by the law:}',
          { id: 'law', chips: ['\\text{associative}', '\\text{distributive}', '\\text{De Morgan}'], answer: '\\text{associative}', hint: 'Only the grouping of the three “and”s changed.' },
        ],
        ['\\iff x \\in ', { id: 'cap', chips: ['A \\cap B', 'A \\cup B', 'A - B'], answer: 'A \\cap B', hint: '$x \\in A$ and $x \\in B$ means membership in which set?' }, '{} \\land x \\notin C'],
        [
          '\\iff x \\in ',
          { id: 'goal', chips: [texX(FE_R), texX(cup(cap(SA, SB), SC)), texX(cap(minus(SA, SB), SC))], answer: texX(FE_R), hint: '“In this set and not in $C$” is a difference.' },
        ],
      ],
      solution: [
        '$x \\in A \\cap (B - C) \\iff x \\in A \\land (x \\in B \\land x \\notin C)$ (definitions of $\\cap$ and $-$)',
        '$\\iff (x \\in A \\land x \\in B) \\land x \\notin C$ (associative law of logic)',
        '$\\iff x \\in A \\cap B \\land x \\notin C$ (definition of $\\cap$)',
        `$\\iff x \\in ${texX(FE_R)}$ (definition of $-$). Every step is an “if and only if”, so the sets are equal.`,
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'membership-table',
      title: 'Membership tables',
      scene(s) {
        const head = s.tex(`${texX(MT_L)} = ${texX(MT_R)}`, { x: 480, y: 55, size: 34, visible: false });
        const t = memberTable(s, MT_L, MT_R, 330);
        return { head, t };
      },
      steps: [
        {
          say: 'A membership table works like a truth table. Each row is one kind of element: $1${one} means it is in that set, $0${zero} means it is not, and three sets give eight rows.',
          do: async (s, o) => {
            await o.head.write();
            await o.t.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'Fill in the left side, row by row: an element is in $(A \\cup B) - C${A union B, minus C} when it is in $A${A} or $B${B}, and not in $C${C}.',
          do: (s, o) => o.t.fillColumn('L', { gap: 220 }),
        },
        {
          say: 'Now the right side: in $A${A} but not $C${C}, or in $B${B} but not $C${C}.',
          do: (s, o) => o.t.fillColumn('R', { gap: 220 }),
        },
        {
          say: 'The two columns agree in all eight rows. Every kind of element behaves the same way on both sides, so the sets are equal for every choice of $A${A}, $B${B} and $C${C}.',
          do: async (s, o) => {
            await s.all(o.t.highlightCol('L', 'green'), o.t.highlightCol('R', 'green'));
            for (let i = 0; i < 8; i++) await o.t.markRow(i, '✓');
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'counterexample',
      title: 'The trap: moving parentheses',
      scene(s) {
        const head = s.tex(`${texX(CE_L)} \\overset{?}{=} ${texX(CE_R)}`, { x: 480, y: 55, size: 34, visible: false });
        const t = memberTable(s, CE_L, CE_R, 330);
        const sets = s.tex(CE_SETS_TEX, { x: 480, y: 160, size: 36, visible: false });
        const lv = s.tex(`${texX(CE_L)} = ${texSet(CE_LV)}`, { x: 480, y: 245, size: 36, visible: false });
        const rv = s.tex(`${texX(CE_R)} = ${texSet(CE_RV)}`, { x: 480, y: 320, size: 36, visible: false });
        const stamp = s.stamp('not an identity', { x: 480, y: 400, color: 'red', size: 32 });
        const cs = s.text('$A$: admins, $B$: staff, $C$: suspended accounts. The left rule still lets a suspended admin in.', {
          x: 480,
          y: 500,
          size: 30,
          width: 820,
          color: C.yellow,
          visible: false,
        });
        return { head, t, sets, lv, rv, stamp, cs };
      },
      steps: [
        {
          say: 'Here is the trap. $A \\cup (B - C)${A union, B minus C} and $(A \\cup B) - C${A union B, minus C} differ only in where the parentheses go. Fill in both columns.',
          do: async (s, o) => {
            await o.head.write();
            await o.t.fadeIn({ shift: [0, 0] });
            await o.t.fillColumn('L', { gap: 160 });
            await o.t.fillColumn('R', { gap: 160 });
          },
        },
        {
          say: 'Two rows disagree, the two where an element is in both $A${A} and $C${C}. The left side keeps such an element, and the right side throws it out.',
          do: async (s, o) => {
            await o.t.highlightRows(CE_DIFF, 'red');
            for (const i of CE_DIFF) await o.t.markRow(i, '✗');
          },
        },
        {
          say: 'One bad row is all it takes. Use row one, zero, one: let $A${A} and $C${C} each be the set containing one, and $B${B} empty. The left side is the set containing one, and the right side is empty.',
          do: async (s, o) => {
            await o.t.fadeOut({ shift: [0, 20] });
            await o.sets.write();
            await o.lv.write();
            await o.rv.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'In access-control terms, with admins, staff and suspended accounts, the left rule still lets a suspended admin in. Parentheses in set expressions are not decoration.',
          do: (s, o) => o.cs.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'try-counter',
      kind: 'try',
      title: 'Find the counterexample',
      say: 'Exactly one of these choices breaks the equation. Compute both sides for each.',
      prompt: 'Which choice of sets shows that $(A - B) \\cup B = A$ is **not** an identity?',
      answer: { type: 'choice', value: TC_ANSWER[0] },
      choices: TC_CHOICES.map((c) => ({
        id: c.id,
        label: tcLabel(c),
        why: c.holds
          ? `Here the left side is $${texSet(c.left)}$, which equals $A$, so this choice is consistent with the equation. An example where it holds proves nothing either way.`
          : `Right: the left side is $${texSet(c.left)}$ but $A = ${texSet(c.A)}$. Putting $B$ back in adds elements that were never in $A$.`,
      })),
      hint: 'Compute $A - B$, then add $B$ back in. When could that give more than $A$?',
      solution: [
        'Removing $B$ and then adding all of $B$ back gives $A \\cup B$, which equals $A$ only when $B \\subseteq A$.',
        `So a counterexample needs an element of $B$ outside $A$: with ${tcLabel(TC_CHOICES.find((c) => !c.holds))}, the left side is $${texSet(TC_CHOICES.find((c) => !c.holds).left)}$, which is not $A$.`,
        'The other three choices all have $B \\subseteq A$, so the equation happens to hold for them.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-disprove',
      kind: 'workout',
      title: 'Disprove it',
      say: 'This equation looks plausible, but it is not an identity. Find concrete sets that break it, and show both sides.',
      prompt: WO_DIS.prompt,
      answer: WO_DIS.answer,
      hints: WO_DIS.hints,
      solution: WO_DIS.solution,
      rubric: [
        'Gives specific, concrete sets (and $U$ when a complement appears).',
        'Computes both sides correctly for those sets.',
        'Shows that the two results are different sets.',
        'Concludes that the equation is not an identity (one counterexample is enough).',
      ],
      generate(rand) {
        return disproveItem(rand.int(0, NON_IDS.length - 1), rand.int(1, 9));
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-identities',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words how you would prove a set identity, and how you would show that an equation is not one.',
      prompt: 'Describe the ways to prove a set identity, and how to show that a set equation is **not** an identity. Why does one example settle the second question but not the first?',
      points: [
        'An identity must hold for every choice of sets, so one example where it holds proves nothing.',
        'By laws: rewrite one side into the other, naming one set law (or the difference law) per step.',
        'By elements: take an arbitrary $x$ and show $x$ is in the left side if and only if it is in the right side, or prove the two inclusions separately.',
        'By a membership table: one row per kind of element ($2^n$ rows for $n$ sets); the identity holds when the two columns agree in every row.',
        'To disprove: one concrete counterexample, for instance built from a row where the columns disagree.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $\\cap$, $\\cup$, complement are “and”, “or”, “not” on membership; $U$ and $\\emptyset$ are T and F.', 110),
          recapItem(s, '• Prove by laws (one named law per step), by elements (⟺ chain or two inclusions), or by a membership table.', 215),
          recapItem(s, '• Disprove with one counterexample: a disagreeing row turned into concrete sets.', 320),
          recapItem(s, 'Next: ordered pairs, Cartesian products, strings and partitions.', 460, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Intersection, union and complement are “and”, “or” and “not” applied to membership, so every law of logic becomes a set law.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To prove an identity, rewrite with named laws, chase an arbitrary element, or fill in a membership table.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To disprove one, a single counterexample is enough, and a disagreeing row of the table tells you how to build it.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: sets where order matters, with ordered pairs, Cartesian products, strings and partitions.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
