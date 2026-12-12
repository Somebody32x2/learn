/**
 * Final review 2 · Relations (exam guide: sections 8.1–8.3, 8.7, 8.9; assignment 11).
 * Every key comes from ldm/model/final-review.js (REL); tests in ldm/tests/final-review.test.js.
 *
 * Beat design:
 *   scope            what the guide lists for chapter 8
 *   q-pairs … q-both ten quick questions: properties from a digraph, a matrix and rules; counting relations; maximal
 *                    elements, comparability, Hasse edges; equivalence classes (every option explained)
 *   toolkit          prove a property for arbitrary elements, refute it with one counterexample; drawing a Hasse diagram
 *   wo-equivalence   5 | 2x + 3y is an equivalence relation on ℤ; its classes
 *   wo-meet          A ∩ B ≠ ∅ on P({1, 2, 3}): decide and justify all five properties
 *   wo-poset         divisibility on eight numbers: partial order, Hasse diagram, extremal and incomparable elements
 *   explain-props    how to read the properties off a digraph
 *   recap            before the exam
 */
import { C } from '../../lectern/src/core/stage.js';
import { REL } from '../model/final-review.js';
import { texSet, strSet, pairsTex, line, scope, template, fadeRow, listAnd } from './_final-lib.js';

const {
  A4, R1, R1P, R2, R2P, R2_CLASSES, RULE_PROPS, RULE_EQUIV, COUNTS, POSET, POSET_INFO, MAXQ, MAXQ_MAX, D36, D36_COVERS,
  PSET_PAIRS, PSET_INC, SAME1, SAME1_X, SAME1_CLASS, FIVE_CLASSES, MEET_P,
} = REL;

const PROPS = [
  { id: 'refl', label: 'reflexive' },
  { id: 'irr', label: 'anti-reflexive' },
  { id: 'sym', label: 'symmetric' },
  { id: 'anti', label: 'anti-symmetric' },
  { id: 'trans', label: 'transitive' },
];
const R = (x, y, holds = true) => `${x} ${holds ? '\\mathrel{R}' : '\\not\\mathrel{R}'} ${y}`;
/** Why each property holds or fails, from relProps' witnesses (f writes an element as TeX). */
function reasons(p, f = (v) => v) {
  return {
    refl: p.refl ? 'Reflexive: every element is related to itself.' : `Not reflexive: $${R(f(p.noLoop), f(p.noLoop), false)}$.`,
    irr: p.irr ? 'Anti-reflexive: no element is related to itself.' : `Not anti-reflexive: $${R(f(p.loop), f(p.loop))}$.`,
    sym: p.sym ? 'Symmetric: every pair comes with its reverse.' : `Not symmetric: $${R(f(p.oneWay[0]), f(p.oneWay[1]))}$ but $${R(f(p.oneWay[1]), f(p.oneWay[0]), false)}$.`,
    anti: p.anti ? 'Anti-symmetric: no two different elements are related both ways.' : `Not anti-symmetric: $${R(f(p.twoWay[0]), f(p.twoWay[1]))}$ and $${R(f(p.twoWay[1]), f(p.twoWay[0]))}$ with $${f(p.twoWay[0])} \\ne ${f(p.twoWay[1])}$.`,
    trans: p.trans ? 'Transitive: every two-step route has its shortcut.' : `Not transitive: $${R(f(p.broken[0]), f(p.broken[1]))}$ and $${R(f(p.broken[1]), f(p.broken[2]))}$ but $${R(f(p.broken[0]), f(p.broken[2]), false)}$.`,
  };
}
const holdIds = (p) => PROPS.map((q) => q.id).filter((k) => p[k]);
function propChoices(p, f) {
  const why = reasons(p, f);
  return PROPS.map((q) => ({ id: q.id, label: q.label, why: why[q.id] }));
}

const R1_POS = { 1: [-190, -90], 2: [190, -90], 3: [190, 120], 4: [-190, 120] };
const matTex = (A, Rel) => `\\begin{bmatrix} ${A.map((x) => A.map((y) => (Rel.some(([a, b]) => a === x && b === y) ? 1 : 0)).join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;

const RULE_TEXT = {
  near: '$x \\mathrel{R} y$ iff $|x - y| \\le 1$',
  mod3: '$x \\mathrel{R} y$ iff $3 \\mid x - y$',
  pos: '$x \\mathrel{R} y$ iff $xy > 0$',
  leq: '$x \\mathrel{R} y$ iff $x \\le y$',
};
function ruleWhy(k) {
  const p = RULE_PROPS[k];
  if (k === RULE_EQUIV) return 'Right: reflexive ($3 \\mid 0$), symmetric ($3 \\mid x - y \\Rightarrow 3 \\mid y - x$) and transitive ($x - z = (x - y) + (y - z)$).';
  const r = reasons(p);
  const fail = ['refl', 'sym', 'trans'].find((q) => !p[q]);
  return `Not an equivalence relation. ${r[fail]}`;
}

const D36_STRICT = D36.flatMap((x) => D36.filter((y) => x !== y && y % x === 0)).length;
const MAXQ_CHOICES = [8, 12, 18, 24, 9];
const multipleIn = (x) => MAXQ.find((y) => y !== x && y % x === 0);
const P_NAME = (x) => strSet(x);
const POSET_COVERS = POSET_INFO.covers;
const LEVELS = (() => {
  const lv = {};
  for (const x of POSET) lv[x] = 0;
  for (let changed = true; changed; ) {
    changed = false;
    for (const [a, b] of POSET_COVERS) if (lv[b] < lv[a] + 1) (lv[b] = lv[a] + 1), (changed = true);
  }
  return lv;
})();
const LEVEL_ROWS = [...new Set(Object.values(LEVELS))].sort().map((k) => POSET.filter((x) => LEVELS[x] === k));
const onlyIn = (x, y) => [...x].find((c) => !y.includes(c));
const P_SET = (x) => (x === '' ? '\\varnothing' : `\\{${[...x].join(', ')}\\}`);

export default {
  id: 'final-relations',
  title: 'Final review: relations',
  goals: [
    'Decide the five properties of a relation from its pairs, digraph, matrix or rule, and prove or refute each one',
    'Prove that a relation is an equivalence relation and find its classes',
    'Draw and read Hasse diagrams: comparable elements, maximal and minimal elements',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'scope',
      title: 'What the final asks: chapter 8',
      scene(s) {
        return scope(s, 'From the post-exam 2 guide: sections 8.1–8.3, 8.7, 8.9', [
          '• Draw the digraph of a relation from its pairs or from a description.',
          '• Decide reflexive, anti-reflexive, symmetric, anti-symmetric, transitive, from a picture or from pairs.',
          '• Prove those properties from a description, including that a relation is an equivalence relation.',
          '• Draw a Hasse diagram and read it: comparable pairs, maximal and minimal elements.',
          '• Partition a domain into the equivalence classes of a relation.',
        ]);
      },
      steps: [
        {
          say: 'Chapter eight is relations. You draw their digraphs, and you decide the five properties from a picture or a list of pairs.',
          do: async (s, o) => {
            await o.head.fadeIn();
            await s.all(fadeRow(o.rows[0]), fadeRow(o.rows[1], 500));
          },
        },
        {
          say: 'From a description, you prove each property or give a counterexample, including the three that make an equivalence relation.',
          do: (s, o) => fadeRow(o.rows[2]),
        },
        {
          say: 'And partial orders: draw the Hasse diagram, read it, and split a set into equivalence classes.',
          do: (s, o) => s.all(fadeRow(o.rows[3]), fadeRow(o.rows[4], 600)),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'q-pairs',
      kind: 'try',
      title: 'Quick: properties from a digraph',
      say: 'Check each property against the arrows. Select all that hold.',
      prompt: `The digraph shows a relation $R$ on $A = ${texSet(A4)}$: $R = ${pairsTex(R1)}$. Select **all** properties $R$ has.`,
      figure: (s) => s.graph({ x: 480, y: 320, nodes: R1_POS, edges: R1.map(([a, b]) => [String(a), String(b), '', a === b ? { loop: 'up' } : {}]), directed: true, nodeR: 44, size: 52 }),
      answer: { type: 'multi', value: holdIds(R1P) },
      choices: propChoices(R1P),
      hint: 'Loops decide reflexive and anti-reflexive; two-way arrows decide the symmetric pair; two-step routes decide transitive.',
      solution: [
        ...PROPS.map((q) => reasons(R1P)[q.id]),
        `Answer: ${listAnd(PROPS.filter((q) => R1P[q.id]).map((q) => q.label))}. Some loops but not all: neither reflexive nor anti-reflexive.`,
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'q-matrix',
      kind: 'try',
      title: 'Quick: properties from a matrix',
      say: 'The same five checks, read off a zero-one matrix.',
      prompt: `The matrix (rows and columns in the order $${A4.join(', ')}$) gives a relation $R$ on $${texSet(A4)}$:\n\n$$${matTex(A4, R2)}$$\n\nSelect **all** properties $R$ has.`,
      answer: { type: 'multi', value: holdIds(R2P) },
      choices: propChoices(R2P),
      hint: 'Reflexive: all 1s on the diagonal. Symmetric: the matrix equals its transpose. Then check two-step routes.',
      solution: [
        ...PROPS.map((q) => reasons(R2P)[q.id]),
        `So $R$ is an equivalence relation, with classes $${R2_CLASSES.map((c) => texSet(c)).join(',\\ ')}$.`,
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'q-rule',
      kind: 'try',
      title: 'Quick: which is an equivalence relation?',
      say: 'Reflexive, symmetric and transitive: which rule passes all three?',
      prompt: 'Which relation on $\\mathbb{Z}$ is an equivalence relation?',
      answer: { type: 'choice', value: RULE_EQUIV },
      choices: Object.keys(RULE_TEXT).map((k) => ({ id: k, label: RULE_TEXT[k], why: ruleWhy(k) })),
      hint: 'For each rule, look for one counterexample to reflexive, symmetric or transitive.',
      solution: [
        ...Object.keys(RULE_TEXT).filter((k) => k !== RULE_EQUIV).map((k) => `${RULE_TEXT[k]}: ${ruleWhy(k)}`),
        `${RULE_TEXT[RULE_EQUIV]} is reflexive, symmetric and transitive; its classes are $[0], [1], [2]$, the remainders mod $3$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'q-count-reflexive',
      kind: 'try',
      title: 'Quick: counting reflexive relations',
      say: 'A relation is a set of pairs. Which pairs are forced, and which are free?',
      prompt: 'How many relations on a set with $4$ elements are **reflexive**?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: `$${COUNTS.all4}$`, why: `$2^{16}$ counts every relation on a 4-element set; reflexive ones must contain the 4 diagonal pairs.` },
        { id: 'b', label: `$${COUNTS.refl4}$`, why: 'Right: the 4 pairs $(x, x)$ are forced in; each of the other $16 - 4 = 12$ pairs is in or out: $2^{12}$.' },
        { id: 'c', label: `$${COUNTS.sym4}$`, why: '$2^{10}$ counts the symmetric relations (4 diagonal pairs and 6 mirror pairs, each in or out).' },
        { id: 'd', label: '$16$', why: '$2^4$ would be choosing only the diagonal; it is the off-diagonal pairs that are free.' },
      ],
      hint: 'There are $4 \\times 4 = 16$ ordered pairs. Reflexive fixes some of them.',
      solution: ['A relation on $A$ is a subset of the $16$ pairs in $A \\times A$. Reflexive forces the $4$ pairs $(x, x)$ in; each of the remaining $12$ is free (product rule): $2^{12} = 4096$.'],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'q-sym-anti',
      kind: 'try',
      title: 'Quick: symmetric and anti-symmetric',
      say: 'Can a relation be both symmetric and anti-symmetric? Count them.',
      prompt: 'How many relations on $\\{a, b, c\\}$ are **both** symmetric and anti-symmetric?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: '$0$', why: 'They are not opposites: the empty relation (and equality) are both.' },
        { id: 'b', label: '$1$', why: 'Equality is one, but any set of loops works: $\\varnothing$, $\\{(a, a)\\}$, …' },
        { id: 'c', label: `$${COUNTS.symAnti3}$`, why: 'Right: no pair of different elements can appear (symmetric would add its reverse, anti-symmetric forbids that), so only loops: $2^3$.' },
        { id: 'd', label: '$64$', why: '$2^6$ counts the reflexive relations on 3 elements, a different question.' },
      ],
      hint: 'What happens if $(a, b)$ with $a \\ne b$ is in such a relation?',
      solution: [
        'If $(x, y) \\in R$ with $x \\ne y$, symmetry puts $(y, x)$ in too, and anti-symmetry forbids having both. So $R$ contains no pair of different elements.',
        'Loops are unrestricted: any subset of $\\{(a, a), (b, b), (c, c)\\}$ works, $2^3 = 8$ relations.',
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'q-maximal',
      kind: 'try',
      title: 'Quick: maximal elements',
      say: 'Maximal means nothing above it in the poset. Select all of them.',
      prompt: `$A = ${texSet(MAXQ)}$ is partially ordered by divisibility ($x \\preceq y$ iff $x \\mid y$). Select **all** maximal elements among the choices.`,
      answer: { type: 'multi', value: MAXQ_MAX.filter((x) => MAXQ_CHOICES.includes(x)).map(String) },
      choices: MAXQ_CHOICES.map((x) => ({
        id: String(x),
        label: `$${x}$`,
        why: MAXQ_MAX.includes(x) ? `Maximal: no other element of $A$ is a multiple of $${x}$.` : `Not maximal: $${x} \\mid ${multipleIn(x)}$ and $${multipleIn(x)} \\in A$.`,
      })),
      hint: 'For each choice, look for a different element of $A$ that it divides.',
      solution: [
        `An element is maximal when no other element is above it, here: no other element of $A$ is a multiple of it.`,
        `$${MAXQ_CHOICES.filter((x) => !MAXQ_MAX.includes(x)).map((x) => `${x} \\mid ${multipleIn(x)}`).join(',\\ ')}$, so those are not maximal. Nothing in $A$ is a multiple of $${MAXQ_MAX.join('$ or $')}$: the maximal elements are $${MAXQ_MAX.join(', ')}$. (Two maximal elements, so there is no greatest element.)`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'q-incomparable',
      kind: 'try',
      title: 'Quick: incomparable elements',
      say: 'Two elements are comparable when one is below the other. Find the pair that is not.',
      prompt: 'In the poset $(P(\\{a, b, c\\}), \\subseteq)$, which pair is **incomparable**?',
      answer: { type: 'choice', value: String(PSET_PAIRS.indexOf(PSET_INC)) },
      choices: PSET_PAIRS.map(([x, y], i) => {
        const inc = x === PSET_INC[0] && y === PSET_INC[1];
        return {
          id: String(i),
          label: `$${P_SET(x)}$ and $${P_SET(y)}$`,
          why: inc ? `Right: neither contains the other. $${onlyIn(x, y)} \\in ${P_SET(x)}$ but $${onlyIn(x, y)} \\notin ${P_SET(y)}$, and $${onlyIn(y, x)} \\in ${P_SET(y)}$ but $${onlyIn(y, x)} \\notin ${P_SET(x)}$.` : `Comparable: $${P_SET(x)} \\subseteq ${P_SET(y)}$.`,
        };
      }),
      hint: 'Comparable means one set is a subset of the other.',
      solution: [`$${P_SET(PSET_INC[0])} \\not\\subseteq ${P_SET(PSET_INC[1])}$ and $${P_SET(PSET_INC[1])} \\not\\subseteq ${P_SET(PSET_INC[0])}$. The other pairs are comparable (the empty set is below everything, and every set is below $\\{a, b, c\\}$).`],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'q-classes',
      kind: 'try',
      title: 'Quick: equivalence classes',
      say: 'Group the strings by the rule. How many groups, and how big is the one holding $\\mathtt{0110}${zero one one zero}?',
      prompt: `On the set of bit strings of length $4$, let $x \\mathrel{R} y$ iff $x$ and $y$ have the same number of 1s. How many equivalence classes are there, and how many elements does $[\\mathtt{${SAME1_X}}]$ have?`,
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: `$${SAME1.length}$ classes; $|[\\mathtt{${SAME1_X}}]| = ${SAME1_CLASS.length}$`, why: `Right: one class per number of 1s, $0$ to $4$; the strings with two 1s number $\\binom{4}{2} = ${SAME1_CLASS.length}$.` },
        { id: 'b', label: `$4$ classes; $|[\\mathtt{${SAME1_X}}]| = ${SAME1_CLASS.length}$`, why: 'The count of 1s runs from $0$ to $4$: five values, so five classes ($\\mathtt{0000}$ is alone in its class).' },
        { id: 'c', label: `$${SAME1.length}$ classes; $|[\\mathtt{${SAME1_X}}]| = 4$`, why: '$[\\mathtt{0110}]$ holds every string with two 1s: $\\binom{4}{2} = 6$ of them.' },
        { id: 'd', label: '$16$ classes; $|[\\mathtt{0110}]| = 1$', why: 'That would be equality. Here different strings with the same count are related.' },
      ],
      hint: 'A class is everything with one particular number of 1s.',
      solution: [
        `The classes are the strings with $k$ ones, for $k = 0, 1, 2, 3, 4$: sizes $${SAME1.map((c) => c.length).join(', ')}$ (adding to $16$).`,
        `$[\\mathtt{${SAME1_X}}]$ holds ${SAME1_CLASS.map((x) => `$\\mathtt{${x}}$`).join(', ')}.`,
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'q-hasse-edges',
      kind: 'try',
      title: 'Quick: edges of a Hasse diagram',
      say: 'A Hasse diagram keeps only the covering pairs. How many edges does this one have?',
      prompt: `How many edges does the Hasse diagram of the divisors of $36$, $${texSet(D36)}$, ordered by divisibility, have?`,
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: `$${D36_STRICT}$`, why: 'That counts every pair $x \\mid y$ with $x \\ne y$. A Hasse diagram leaves out the pairs implied by transitivity.' },
        { id: 'b', label: `$${D36_COVERS.length}$`, why: `Right: $x$ is joined to $y$ when $y = 2x$ or $y = 3x$ (nothing fits in between). The diagram is a $3 \\times 3$ grid: $${D36_COVERS.length}$ edges.` },
        { id: 'c', label: `$${D36.length}$`, why: 'That is the number of elements, not of edges.' },
        { id: 'd', label: `$${D36_STRICT + D36.length}$`, why: 'That counts the whole relation, loops included; a Hasse diagram drops loops and implied pairs.' },
      ],
      hint: 'Draw the divisors in a grid: powers of $2$ one way, powers of $3$ the other.',
      solution: [
        '$36 = 2^2 3^2$, so each divisor is $2^i 3^j$ with $0 \\le i, j \\le 2$.',
        `$x$ is covered by $y$ exactly when $y/x$ is a prime, $2$ or $3$: one step along a grid line. A $3 \\times 3$ grid has $2 \\cdot 3 + 2 \\cdot 3 = ${D36_COVERS.length}$ such steps.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'q-both',
      kind: 'try',
      title: 'Quick: an equivalence relation that is also a partial order',
      say: 'Symmetric and anti-symmetric at once. What is left?',
      prompt: 'How many relations on $\\{1, 2, 3\\}$ are **both** an equivalence relation and a partial order?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$0$', why: 'Equality, $\\{(1, 1), (2, 2), (3, 3)\\}$, is both.' },
        { id: 'b', label: `$${REL.BOTH.length}$`, why: 'Right: symmetric and anti-symmetric leave only loops, and reflexive forces all three: equality.' },
        { id: 'c', label: '$8$', why: 'Any set of loops is symmetric and anti-symmetric, but reflexive needs all three loops.' },
        { id: 'd', label: '$5$', why: 'There are 5 equivalence relations on a 3-element set (one per partition), but only one is anti-symmetric.' },
      ],
      hint: 'Equivalence: reflexive, symmetric, transitive. Partial order: reflexive, anti-symmetric, transitive.',
      solution: ['Symmetric and anti-symmetric together allow no pair of different elements; reflexive requires every loop. The only such relation is equality, which is also transitive. Exactly one.'],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'toolkit',
      title: 'Written problems: proving a property',
      scene(s) {
        const card = template(
          s,
          'Prove or refute',
          '**To prove** a property, start from **arbitrary** elements: "Let $x, y \\in A$ with $x \\mathrel{R} y$." Use the definition of $R$ and end with the property’s conclusion. **To refute** it, give **one** specific counterexample and check it.',
          { y: 40 },
        );
        const rows = [
          line(s, 'Reflexive: let $x \\in A$; show $x \\mathrel{R} x$.', 330),
          line(s, 'Symmetric: assume $x \\mathrel{R} y$; show $y \\mathrel{R} x$.', 378),
          line(s, 'Anti-symmetric: assume $x \\mathrel{R} y$ and $y \\mathrel{R} x$; show $x = y$.', 426),
          line(s, 'Transitive: assume $x \\mathrel{R} y$ and $y \\mathrel{R} z$; show $x \\mathrel{R} z$.', 474),
          line(s, 'Hasse: no loops, no implied arrows, bigger higher.', 535, C.blue),
        ];
        return { card, rows };
      },
      steps: [
        {
          say: 'Written relation problems are proofs. To prove a property, start from arbitrary elements and use the definition. To refute one, a single checked counterexample is enough.',
          do: (s, o) => o.card.reveal(),
          hold: 2500,
        },
        {
          say: 'Each property tells you what to assume and what to show. Reflexive and symmetric first.',
          do: (s, o) => s.all(fadeRow(o.rows[0]), fadeRow(o.rows[1], 500)),
        },
        {
          say: 'Anti-symmetric ends in $x = y${x equals y}, and transitive takes two steps and makes a shortcut.',
          do: (s, o) => s.all(fadeRow(o.rows[2]), fadeRow(o.rows[3], 600)),
        },
        {
          say: 'For a Hasse diagram, drop the loops and every arrow transitivity already implies, and draw bigger elements higher up.',
          do: (s, o) => fadeRow(o.rows[4]),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-equivalence',
      kind: 'workout',
      title: 'Written problem: an equivalence relation on the integers',
      say: 'An exam-style proof. Do all three properties, then find the classes.',
      prompt:
        'Define $R$ on $\\mathbb{Z}$ by $x \\mathrel{R} y$ iff $5 \\mid 2x + 3y$.\n\n' +
        '(a) Prove that $R$ is an equivalence relation.\n\n' +
        '(b) Describe the equivalence class $[0]$ and the class $[1]$. How many distinct classes are there?',
      answer: { type: 'proof' },
      hints: [
        'Reflexive: $2x + 3x = 5x$.',
        'Symmetric: $2y + 3x = 5(x + y) - (2x + 3y)$.',
        'Transitive: add $2x + 3y$ and $2y + 3z$.',
        'For (b): $2x + 3y \\equiv 2x - 2y \\pmod 5$. When is that $0$?',
      ],
      solution: [
        '**Reflexive.** Let $x \\in \\mathbb{Z}$. Then $2x + 3x = 5x$, so $5 \\mid 2x + 3x$ and $x \\mathrel{R} x$.',
        '**Symmetric.** Let $x \\mathrel{R} y$: $2x + 3y = 5k$ for some integer $k$. Then $2y + 3x = 5x + 5y - (2x + 3y) = 5(x + y - k)$, so $y \\mathrel{R} x$.',
        '**Transitive.** Let $x \\mathrel{R} y$ and $y \\mathrel{R} z$: $2x + 3y = 5k$ and $2y + 3z = 5m$. Adding, $2x + 5y + 3z = 5(k + m)$, so $2x + 3z = 5(k + m - y)$ and $x \\mathrel{R} z$.',
        '$R$ is reflexive, symmetric and transitive: an equivalence relation.',
        `**(b)** $2x + 3y = 2(x - y) + 5y$, so $5 \\mid 2x + 3y$ iff $5 \\mid 2(x - y)$ iff $5 \\mid x - y$ (as $\\gcd(2, 5) = 1$). So $x \\mathrel{R} y$ iff $x \\equiv y \\pmod 5$.`,
        `$[0] = \\{\\ldots, ${FIVE_CLASSES[0].join(', ')}, \\ldots\\} = \\{5k : k \\in \\mathbb{Z}\\}$ and $[1] = \\{\\ldots, ${FIVE_CLASSES[1].join(', ')}, \\ldots\\} = \\{5k + 1\\}$. There are exactly $${FIVE_CLASSES.length}$ classes, $[0], [1], [2], [3], [4]$, one per remainder mod $5$.`,
      ],
      rubric: [
        'Reflexive: arbitrary $x$, and $2x + 3x = 5x$ (2 points).',
        'Symmetric: from $2x + 3y = 5k$, writes $2y + 3x$ as a multiple of $5$ (2 points).',
        'Transitive: combines both hypotheses to show $5 \\mid 2x + 3z$ (3 points).',
        '(b) Classes identified as remainders mod $5$ with a reason; $[0]$, $[1]$ described; $5$ classes (3 points).',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-meet',
      kind: 'workout',
      title: 'Written problem: decide all five properties',
      say: 'Decide each property. Prove the ones that hold for arbitrary sets; refute the others with a specific counterexample.',
      prompt:
        'On the power set $P(\\{1, 2, 3\\})$, define $A \\mathrel{R} B$ iff $A \\cap B \\ne \\varnothing$.\n\n' +
        'For each property (reflexive, anti-reflexive, symmetric, anti-symmetric, transitive), prove that $R$ has it or give a counterexample.',
      answer: { type: 'proof' },
      hints: [
        'Is $\\varnothing \\mathrel{R} \\varnothing$? Is $\\{1\\} \\mathrel{R} \\{1\\}$?',
        'For transitive, find $A$ and $C$ that do not meet but both meet some $B$.',
      ],
      solution: [
        `**Reflexive: no.** $\\varnothing \\cap \\varnothing = \\varnothing$, so $${R('\\varnothing', '\\varnothing', false)}$.`,
        `**Anti-reflexive: no.** $${P_NAME(MEET_P.loop)} \\cap ${P_NAME(MEET_P.loop)} = ${P_NAME(MEET_P.loop)} \\ne \\varnothing$, so $${R(P_NAME(MEET_P.loop), P_NAME(MEET_P.loop))}$.`,
        '**Symmetric: yes.** Let $A \\mathrel{R} B$, so $A \\cap B \\ne \\varnothing$. Since $B \\cap A = A \\cap B$, also $B \\cap A \\ne \\varnothing$: $B \\mathrel{R} A$.',
        `**Anti-symmetric: no.** $${P_NAME(MEET_P.twoWay[0])} \\cap ${P_NAME(MEET_P.twoWay[1])} = ${P_NAME(MEET_P.twoWay[0])} \\ne \\varnothing$, so both $${R(P_NAME(MEET_P.twoWay[0]), P_NAME(MEET_P.twoWay[1]))}$ and $${R(P_NAME(MEET_P.twoWay[1]), P_NAME(MEET_P.twoWay[0]))}$, yet the sets differ.`,
        `**Transitive: no.** $${R(P_NAME(MEET_P.broken[0]), P_NAME(MEET_P.broken[1]))}$ (they share $1$) and $${R(P_NAME(MEET_P.broken[1]), P_NAME(MEET_P.broken[2]))}$ (they share $2$), but $${P_NAME(MEET_P.broken[0])} \\cap ${P_NAME(MEET_P.broken[2])} = \\varnothing$, so $${R(P_NAME(MEET_P.broken[0]), P_NAME(MEET_P.broken[2]), false)}$.`,
      ],
      rubric: [
        'Reflexive refuted with $\\varnothing$ (the only set not related to itself) (2 points).',
        'Anti-reflexive refuted with any nonempty set (1 point).',
        'Symmetric proved for arbitrary $A$, $B$, not by an example (2 points).',
        'Anti-symmetric refuted with two different sets related both ways (2 points).',
        'Transitive refuted with a specific $A$, $B$, $C$, each relation checked (3 points).',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-poset',
      kind: 'workout',
      title: 'Written problem: a Hasse diagram',
      say: 'Draw the Hasse diagram on paper, then answer from it.',
      prompt:
        `Let $A = ${texSet(POSET)}$ with $x \\preceq y$ iff $x \\mid y$.\n\n` +
        '(a) Prove that divisibility is a partial order on $A$ (in fact on $\\mathbb{Z}^+$).\n\n' +
        '(b) Draw the Hasse diagram.\n\n' +
        '(c) List the minimal and maximal elements. Is there a least element? A greatest element?\n\n' +
        '(d) Give two incomparable elements. Is $\\preceq$ a total order on $A$?',
      answer: { type: 'proof', noun: 'solution' },
      hints: [
        'Anti-symmetric on $\\mathbb{Z}^+$: $x \\mid y$ and $y \\mid x$ give $x \\le y \\le x$.',
        'Draw $2$ and $3$ at the bottom; join $x$ to $y$ only if $x \\mid y$ and nothing in $A$ lies strictly between.',
      ],
      solution: [
        '**(a)** Reflexive: $x = 1 \\cdot x$. Anti-symmetric: if $x \\mid y$ and $y \\mid x$ for positive integers, then $x \\le y$ and $y \\le x$, so $x = y$. Transitive: $y = ax$ and $z = by$ give $z = (ab)x$, so $x \\mid z$.',
        `**(b)** Levels from the bottom: ${LEVEL_ROWS.map((r, i) => `level ${i}: $${r.join(', ')}$`).join('; ')}. Edges (covering pairs): $${POSET_COVERS.map(([a, b]) => `${a} - ${b}`).join(',\\ ')}$. (For example $2 \\mid 8$ is not an edge: $4$ lies between.)`,
        `**(c)** Minimal: $${POSET_INFO.minimal.join(', ')}$ (nothing in $A$ divides them). Maximal: $${POSET_INFO.maximal.join(', ')}$ (no multiple of them in $A$). No least element (two minimal ones: nothing in $A$ divides both $2$ and $3$), and no greatest element (three maximal ones).`,
        `**(d)** For example $${POSET_INFO.incomparable[0].join('$ and $')}$: neither divides the other. So $\\preceq$ is not a total order (${POSET_INFO.incomparable.length} incomparable pairs in all).`,
      ],
      rubric: [
        '(a) All three properties proved for arbitrary positive integers (3 points).',
        `(b) All ${POSET_COVERS.length} covering edges, no implied edges, larger elements higher (3 points).`,
        `(c) Minimal $${POSET_INFO.minimal.join(', ')}$, maximal $${POSET_INFO.maximal.join(', ')}$, no least or greatest (2 points).`,
        '(d) An incomparable pair, and "not total" (2 points).',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-props',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Explain how you read the five properties off a digraph.',
      prompt: 'Explain how to read each of the five properties (reflexive, anti-reflexive, symmetric, anti-symmetric, transitive) off the digraph of a relation, and why a relation can be neither reflexive nor anti-reflexive, or both symmetric and anti-symmetric.',
      points: [
        'Reflexive: a loop at every vertex. Anti-reflexive: no loop anywhere. Some loops: neither.',
        'Symmetric: every arrow between two different vertices has its reverse. Anti-symmetric: no such pair of opposite arrows.',
        'A relation with only loops (or none) is both symmetric and anti-symmetric.',
        'Transitive: whenever $x \\to y \\to z$ there is an arrow $x \\to z$ (with a loop when $x = z$).',
      ],
    },

    // 17 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Before the exam',
      scene(s) {
        const items = [
          line(s, '• Prove a property for arbitrary elements; refute it with one checked counterexample.', 100),
          line(s, '• Equivalence relation: reflexive, symmetric, transitive. Its classes partition the domain.', 190),
          line(s, '• Partial order: reflexive, anti-symmetric, transitive. Hasse diagram: covers only, bigger above.', 280),
          line(s, '• Maximal is not greatest: several maximal elements mean no greatest one.', 370),
          line(s, 'Next review: graphs.', 480, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Prove a property for arbitrary elements, and refute it with one checked counterexample.',
          do: (s, o) => fadeRow(o.items[0]),
        },
        {
          say: 'An equivalence relation partitions its domain into classes. A partial order draws as a Hasse diagram, covers only, bigger elements above.',
          do: (s, o) => s.all(fadeRow(o.items[1]), fadeRow(o.items[2], 900)),
        },
        {
          say: 'And maximal is not the same as greatest. Next, graphs.',
          do: (s, o) => s.all(fadeRow(o.items[3]), fadeRow(o.items[4], 700)),
        },
      ],
    },
  ],
};
