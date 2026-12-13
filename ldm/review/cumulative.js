/**
 * Final review, section `cumulative` · The first two exams in brief: logic, quantifiers, arguments, proofs, sets, functions, induction
 * (chapters 1–5; assignments 1–8). Keys come from ldm/model/final-review.js (CUM): equivalences and arguments by truth
 * table (the unit 1 library), the quantifier negation over every interpretation on a small domain, set identities on
 * every triple of subsets of {1, 2, 3}, functions on a window of integers; tests in ldm/tests/final-review.test.js.
 *
 * Items, in the order of section mode (the review page scrambles them with the other sections by default):
 *   q-equivalent … q-uncountable   nine quick questions, every option explained
 *   wo-induction    Σ i·2^i = (n − 1)2^(n+1) + 2
 *   wo-strong       every n ≥ 12 is 4a + 5b (strong induction, four base cases)
 *   wo-proofs       contrapositive, contradiction, cases
 *   wo-bijection    f(x) = (2x + 3)/(x − 1): a bijection from ℝ − {1} to ℝ − {2}, and its inverse
 *   explain-methods choosing a proof method
 */
import { CUM } from '../model/final-review.js';
import { tex, tableTex, envTex, parse, countTrue } from '../lectures/_logic-lib.js';
import { texSet, intAnswer } from './_lib.js';

const { EQ_TARGET, EQ_CANDS, EQ_VARS, EQ_ANSWER, EQ_ROW, ARGS, ARG_ROW, ARG_VALID, NEG_ANSWER, SET_ROW, SET_TRUE, PP, FUN_KIND, FUN_BIJ, POST_BASE } = CUM;

const NEG_TEX = {
  a: '\\exists x\\, \\forall y\\, (P(x, y) \\land \\neg Q(y))',
  b: '\\exists x\\, \\forall y\\, (\\neg P(x, y) \\lor \\neg Q(y))',
  c: '\\forall x\\, \\exists y\\, (P(x, y) \\land \\neg Q(y))',
  d: '\\exists x\\, \\exists y\\, (P(x, y) \\land \\neg Q(y))',
};
const NEG_WHY = {
  a: 'Right: $\\neg\\forall x \\equiv \\exists x\\,\\neg$, $\\neg\\exists y \\equiv \\forall y\\,\\neg$, and $\\neg(p \\to q) \\equiv p \\land \\neg q$.',
  b: '$\\neg(p \\to q)$ is $p \\land \\neg q$, not $\\neg p \\lor \\neg q$ (that negates $p \\land q$).',
  c: 'Both quantifiers must flip; this keeps $\\forall x\\, \\exists y$.',
  d: 'The inner $\\exists y$ must become $\\forall y$: one bad $y$ is not enough to make "some $y$ works" false.',
};
const argTex = ({ premises, conclusion }) => `${premises.map((f) => tex(f)).join(',\\ ')}\\ \\therefore\\ ${tex(conclusion)}`;
const ARG_NAME = { a: 'valid: modus tollens twice (or resolution)', b: 'affirming the conclusion', c: 'an "or" is inclusive: both may be true', d: 'denying the hypothesis' };
const SET_TEX = {
  a: 'A - (B \\cup C) = (A - B) \\cap (A - C)',
  b: 'A - (B \\cup C) = (A - B) \\cup (A - C)',
  c: 'A - (B \\cap C) = (A - B) \\cap (A - C)',
  d: 'A \\cup (B \\cap C) = (A \\cup B) \\cap C',
};
const setsTex = (row) => `A = ${texSet(row.A)},\\ B = ${texSet(row.B)},\\ C = ${texSet(row.C)}`;
const FUN_TEX = { a: 'f(x) = 2x + 1', b: 'f(x) = x^2', c: 'f(x) = 4 - x', d: 'f(x) = \\lfloor x/2 \\rfloor' };
const FUN_WHY = {
  a: 'One-to-one, but not onto: $2x + 1$ is always odd, so $0$ is never hit.',
  b: 'Neither: $f(-1) = f(1)$, and $-1$ is never hit.',
  c: 'Right: $f(f(y)) = 4 - (4 - y) = y$, so $f$ is its own inverse; it is one-to-one and onto.',
  d: 'Onto ($f(2y) = y$), but not one-to-one: $f(0) = f(1) = 0$.',
};
const kind = (k) => `${FUN_KIND[k].inj ? 'one-to-one' : 'not one-to-one'}, ${FUN_KIND[k].surj ? 'onto' : 'not onto'}`;

// ---------------------------------------------------------------- generators: new formulas for 'More like this'
// The count comes from the truth-table model (countTrue); tests evaluate the formula again on their own.

const VARS3 = ['p', 'q', 'r'];
/** A formula in p, q, r: two or three binary connectives, some negations, every variable used. */
export function randomFormula(rand) {
  const ops = ['&', '|', '->', '<->'];
  const leaf = () => `${rand() < 0.3 ? '~' : ''}${rand.pick(VARS3)}`;
  const node = (d) => {
    if (d === 0) return leaf();
    const s = `(${node(rand() < 0.4 ? 0 : d - 1)} ${rand.pick(ops)} ${node(d - 1)})`;
    return rand() < 0.15 ? `~${s}` : s;
  };
  for (;;) {
    const src = node(2).replace(/^\((.*)\)$/, '$1');
    if (VARS3.every((v) => src.includes(v))) return src;
  }
}

const generators = [
  {
    type: 'truth-rows',
    topic: 'cu-logic',
    title: 'New truth table',
    generate(r) {
      const src = randomFormula(r);
      const f = parse(src);
      const n = countTrue(f, VARS3);
      return {
        ...intAnswer(n),
        prompt: `In how many of the $8$ rows of its truth table is $${tex(f)}$ true?`,
        params: { src },
        hints: ['Make the table: the 8 assignments of $p, q, r$, a helper column for each connective, then the whole formula.'],
        solution: [tableTex(VARS3, [[tex(f), f]]), `True in ${n} of the 8 rows${n === 8 ? ': a tautology' : n === 0 ? ': a contradiction' : ''}.`],
      };
    },
  },
];

export default {
  id: 'cumulative',
  title: 'Logic, proofs, sets and functions',
  guide: [
    '#### What the final asks\nChapters 1–5, assignments 1–8.\n- Logic: equivalences, negating quantified statements, valid arguments.\n- Proofs: direct, contrapositive, contradiction, cases; induction and strong induction.\n- Sets and functions: identities, power sets, one-to-one, onto, inverses, countability.\n- Every later proof (relations, graphs, structural induction) is written with these tools.',
    '#### Choosing the proof method\n- **Direct:** hypothesis, definitions, conclusion.\n- **Contrapositive:** when "not $q$" is easier to use.\n- **Contradiction:** "no such…", irrational, infinite.\n- **Cases:** even / odd, sign, remainder.\n- **Induction:** every $n \\ge n_0$; strong if needed.\n- **Bijection:** one-to-one and onto, or an inverse.\n\nAlways: name the method and what you assume.',
    '#### Before the exam\n1. Redo every problem waiting in your bank, on paper, without the hints.\n2. For every written problem: name the method, state the assumptions, finish the argument.\n3. Check answers on small cases: a short string, a tiny graph, $n = 1$.',
  ],
  items: [
    {
      id: 'q-equivalent',
      kind: 'try',
      type: 'truth-rows',
      title: 'Quick: an equivalent form',
      prompt: `Which proposition is logically equivalent to $${tex(EQ_TARGET)}$?`,
      answer: { type: 'choice', value: EQ_ANSWER },
      choices: Object.keys(EQ_CANDS).map((k) => ({
        id: k,
        label: `$${tex(EQ_CANDS[k])}$`,
        why: EQ_ROW[k] === null ? 'Right: both are false exactly when $p$ is true and $q$, $r$ are false.' : `They differ at $${envTex(EQ_ROW[k], EQ_VARS)}$.`,
      })),
      hint: 'Rewrite $a \\to b$ as $\\neg a \\lor b$ on both sides.',
      solution: [
        `$${tex(EQ_TARGET)} \\equiv \\neg p \\lor q \\lor r$, and $${tex(EQ_CANDS[EQ_ANSWER])} \\equiv \\neg(p \\land \\neg q) \\lor r \\equiv \\neg p \\lor q \\lor r$ (De Morgan).`,
        tableTex(EQ_VARS, [[tex(EQ_TARGET), EQ_TARGET], ...Object.keys(EQ_CANDS).map((k) => [`(${k})`, EQ_CANDS[k]])]),
      ],
    },

    {
      id: 'q-negation',
      kind: 'try',
      title: 'Quick: negate a nested statement',
      prompt: 'Which statement is equivalent to $\\neg\\,\\forall x\\, \\exists y\\, (P(x, y) \\to Q(y))$?',
      answer: { type: 'choice', value: NEG_ANSWER },
      choices: Object.keys(NEG_TEX).map((k) => ({ id: k, label: `$${NEG_TEX[k]}$`, why: NEG_WHY[k] })),
      hint: '$\\neg\\forall \\equiv \\exists\\neg$, $\\neg\\exists \\equiv \\forall\\neg$, $\\neg(p \\to q) \\equiv p \\land \\neg q$.',
      solution: [
        '$\\neg\\forall x\\, \\exists y\\, (P \\to Q) \\equiv \\exists x\\, \\neg\\exists y\\, (P \\to Q) \\equiv \\exists x\\, \\forall y\\, \\neg(P(x, y) \\to Q(y)) \\equiv \\exists x\\, \\forall y\\, (P(x, y) \\land \\neg Q(y))$.',
        'The model checked every option against the negation over every interpretation of $P$ and $Q$ on a two-element domain; only this one agrees in all of them.',
      ],
    },

    {
      id: 'q-argument',
      kind: 'try',
      title: 'Quick: which argument is valid?',
      prompt: 'Which argument form is **valid**?',
      answer: { type: 'choice', value: ARG_VALID },
      choices: Object.keys(ARGS).map((k) => ({
        id: k,
        label: `$${argTex(ARGS[k])}$`,
        why: ARG_ROW[k] === null ? `Right: ${ARG_NAME[k]}. From $\\neg r$ and $\\neg q \\lor r$, $\\neg q$; with $p \\to q$, $\\neg p$.` : `Invalid (${ARG_NAME[k]}): at $${envTex(ARG_ROW[k])}$ every premise is true and the conclusion false.`,
      })),
      hint: 'For each form, look for a row with every premise true and the conclusion false.',
      solution: [
        ...Object.keys(ARGS).filter((k) => k !== ARG_VALID).map((k) => `$${argTex(ARGS[k])}$: invalid, counterexample row $${envTex(ARG_ROW[k])}$.`),
        `$${argTex(ARGS[ARG_VALID])}$: disjunctive syllogism on $\\neg q \\lor r$ and $\\neg r$ gives $\\neg q$, then modus tollens with $p \\to q$ gives $\\neg p$. No counterexample row exists.`,
      ],
    },

    {
      id: 'q-contrapositive',
      kind: 'try',
      title: 'Quick: the contrapositive',
      prompt: 'What is the contrapositive of "if $n^2$ is odd, then $n$ is odd"?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: 'If $n$ is even, then $n^2$ is even', why: 'Right: $p \\to q$ becomes $\\neg q \\to \\neg p$, and it is equivalent to the original.' },
        { id: 'b', label: 'If $n$ is odd, then $n^2$ is odd', why: 'That is the converse $q \\to p$: swapped but not negated.' },
        { id: 'c', label: 'If $n^2$ is even, then $n$ is even', why: 'That is the inverse $\\neg p \\to \\neg q$: negated but not swapped.' },
        { id: 'd', label: '$n^2$ is odd and $n$ is even', why: 'That is the negation $p \\land \\neg q$, which is false whenever the original is true.' },
      ],
      hint: 'The contrapositive of $p \\to q$ is $\\neg q \\to \\neg p$.',
      solution: ['$p$: "$n^2$ is odd", $q$: "$n$ is odd". Contrapositive $\\neg q \\to \\neg p$: if $n$ is even, then $n^2$ is even. It is equivalent to the original, which is why proving it proves the original.'],
    },

    {
      id: 'q-sets',
      kind: 'try',
      title: 'Quick: a set identity',
      prompt: 'Which identity holds for **all** sets $A$, $B$, $C$?',
      answer: { type: 'choice', value: SET_TRUE },
      choices: Object.keys(SET_TEX).map((k) => ({
        id: k,
        label: `$${SET_TEX[k]}$`,
        why: SET_ROW[k] === null ? 'Right: $x \\in A - (B \\cup C)$ iff $x \\in A$, $x \\notin B$ and $x \\notin C$, iff $x$ is in both $A - B$ and $A - C$ (De Morgan).' : `Fails for $${setsTex(SET_ROW[k])}$.`,
      })),
      hint: 'Translate into membership: $x \\in A - B$ means $x \\in A \\land x \\notin B$.',
      solution: [
        `$${SET_TEX[SET_TRUE]}$: $x \\in A - (B \\cup C) \\iff x \\in A \\land \\neg(x \\in B \\lor x \\in C) \\iff (x \\in A \\land x \\notin B) \\land (x \\in A \\land x \\notin C)$.`,
        ...Object.keys(SET_TEX).filter((k) => k !== SET_TRUE).map((k) => `$${SET_TEX[k]}$ fails for $${setsTex(SET_ROW[k])}$.`),
      ],
    },

    {
      id: 'q-powerset',
      kind: 'try',
      title: 'Quick: a power set of a power set',
      prompt: 'What is $|P(P(\\{1, 2\\}))|$?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: '$4$', why: 'That is $|P(\\{1, 2\\})|$; take the power set once more.' },
        { id: 'b', label: '$8$', why: '$P(\\{1, 2\\})$ has $4$ elements, so its power set has $2^4$, not $2 \\cdot 4$.' },
        { id: 'c', label: `$${PP}$`, why: 'Right: $|P(\\{1, 2\\})| = 2^2 = 4$, so $|P(P(\\{1, 2\\}))| = 2^4 = 16$.' },
        { id: 'd', label: '$256$', why: 'That is $2^8$; the inner power set has $4$ elements, not $8$.' },
      ],
      hint: '$|P(A)| = 2^{|A|}$, applied twice.',
      solution: [`$|P(\\{1, 2\\})| = 2^2 = 4$ (namely $\\varnothing, \\{1\\}, \\{2\\}, \\{1, 2\\}$), and $|P(P(\\{1, 2\\}))| = 2^4 = ${PP}$.`],
    },

    {
      id: 'q-function',
      kind: 'try',
      title: 'Quick: a bijection on the integers',
      prompt: 'Which function $f: \\mathbb{Z} \\to \\mathbb{Z}$ is a **bijection**?',
      answer: { type: 'choice', value: FUN_BIJ },
      choices: Object.keys(FUN_TEX).map((k) => ({ id: k, label: `$${FUN_TEX[k]}$`, why: FUN_WHY[k] })),
      hint: 'For each, look for two inputs with the same output, or an integer that is never an output.',
      solution: Object.keys(FUN_TEX).map((k) => `$${FUN_TEX[k]}$: ${kind(k)}. ${FUN_WHY[k].replace(/^Right: /, '')}`),
    },

    {
      id: 'q-induction',
      kind: 'try',
      title: 'Quick: the inductive step',
      prompt: 'To prove $\\sum_{i=1}^{n} (2i - 1) = n^2$ for all $n \\ge 1$ by induction, what does the inductive step do?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Assume $\\sum_{i=1}^{n} (2i - 1) = n^2$ for all $n$, then simplify', why: 'Assuming the statement for all $n$ assumes what you want to prove.' },
        { id: 'b', label: 'Assume $\\sum_{i=1}^{k} (2i - 1) = k^2$ for some $k \\ge 1$; show $\\sum_{i=1}^{k+1} (2i - 1) = (k + 1)^2$', why: 'Right: $\\sum_{i=1}^{k+1} = k^2 + (2k + 1) = (k + 1)^2$.' },
        { id: 'c', label: 'Check $n = 1, 2, 3$', why: 'Checking cases is the base case (and a sanity check), not the inductive step.' },
        { id: 'd', label: 'Assume it for $k + 1$; show it for $k$', why: 'Backwards: the step goes from $k$ to $k + 1$.' },
      ],
      hint: 'Inductive step: $P(k) \\to P(k + 1)$ for an arbitrary $k \\ge 1$.',
      solution: ['Assume $P(k)$: $\\sum_{i=1}^{k} (2i - 1) = k^2$. Then $\\sum_{i=1}^{k+1} (2i - 1) = k^2 + (2(k + 1) - 1) = k^2 + 2k + 1 = (k + 1)^2$, which is $P(k + 1)$.'],
    },

    {
      id: 'q-uncountable',
      kind: 'try',
      title: 'Quick: which set is uncountable?',
      prompt: 'Which set is **uncountable**?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: '$\\mathbb{Z} \\times \\mathbb{Z}$', why: 'Countable: list the pairs by $|a| + |b|$, finitely many at each size.' },
        { id: 'b', label: '$\\mathbb{Q}$', why: 'Countable: each rational is $p/q$, a pair of integers; list the pairs.' },
        { id: 'c', label: '$P(\\mathbb{N})$', why: 'Right: by diagonalization, any list of subsets of $\\mathbb{N}$ misses $\\{n : n \\notin S_n\\}$.' },
        { id: 'd', label: 'The set of all finite bit strings', why: 'Countable: list by length, then in dictionary order ($2^n$ strings of each length).' },
      ],
      hint: 'Which one would need diagonalization?',
      solution: ['$\\mathbb{Z} \\times \\mathbb{Z}$, $\\mathbb{Q}$ and $\\{0, 1\\}^*$ can each be listed (by size, or by length). Given any list $S_0, S_1, \\ldots$ of subsets of $\\mathbb{N}$, the set $D = \\{n : n \\notin S_n\\}$ differs from every $S_n$ at $n$, so $P(\\mathbb{N})$ cannot be listed.'],
    },

    {
      id: 'wo-induction',
      kind: 'workout',
      title: 'Written problem: induction',
      prompt: 'Prove by induction that for every integer $n \\ge 1$, $$\\sum_{i=1}^{n} i\\,2^i = (n - 1)\\,2^{n+1} + 2.$$',
      answer: { type: 'proof' },
      hints: ['In the step, split off the last term: $\\sum_{i=1}^{k+1} i2^i = \\sum_{i=1}^{k} i2^i + (k + 1)2^{k+1}$.'],
      solution: [
        '**Base case** $n = 1$: left side $1 \\cdot 2^1 = 2$; right side $(1 - 1)2^2 + 2 = 2$. Equal.',
        '**Inductive hypothesis.** For some $k \\ge 1$, $\\sum_{i=1}^{k} i\\,2^i = (k - 1)2^{k+1} + 2$.',
        '**Inductive step.** $$\\sum_{i=1}^{k+1} i\\,2^i = (k - 1)2^{k+1} + 2 + (k + 1)2^{k+1} = 2k \\cdot 2^{k+1} + 2 = k\\,2^{k+2} + 2 = ((k + 1) - 1)2^{(k+1)+1} + 2.$$',
        '**Conclusion.** The formula holds for $n = 1$, and whenever it holds for $k$ it holds for $k + 1$, so it holds for every $n \\ge 1$. (The model checks it for $n \\le 40$.)',
      ],
      rubric: [
        'Base case $n = 1$ computed on both sides (2 points).',
        'Inductive hypothesis stated for an arbitrary $k \\ge 1$ (2 points).',
        'Last term split off and the hypothesis used (2 points).',
        'Algebra reaching $((k + 1) - 1)2^{k+2} + 2$ exactly (3 points).',
        'Conclusion (1 point).',
      ],
    },

    {
      id: 'wo-strong',
      kind: 'workout',
      title: 'Written problem: strong induction',
      prompt: 'Prove by strong induction that every integer $n \\ge 12$ can be written as $n = 4a + 5b$ with integers $a, b \\ge 0$.',
      answer: { type: 'proof' },
      hints: ['If $k - 3$ can be written that way, adding one more $4$ gives $k + 1$. Which base cases does that need?'],
      solution: [
        `**Base cases** $n = 12, 13, 14, 15$: ${POST_BASE.map((r) => `$${r.n} = 4 \\cdot ${r.a} + 5 \\cdot ${r.b}$`).join(', ')}.`,
        '**Inductive hypothesis.** Let $k \\ge 15$ and assume every $j$ with $12 \\le j \\le k$ can be written as $4a + 5b$, $a, b \\ge 0$.',
        '**Inductive step.** Since $k \\ge 15$, $12 \\le k - 3 \\le k$, so $k - 3 = 4a + 5b$ with $a, b \\ge 0$. Then $k + 1 = 4(a + 1) + 5b$, with $a + 1, b \\ge 0$.',
        '**Conclusion.** By strong induction, every $n \\ge 12$ is $4a + 5b$. (Twelve is the threshold: $11$ cannot be written that way.)',
      ],
      rubric: [
        'All four base cases $12$–$15$ shown (3 points).',
        'Strong inductive hypothesis for all $j$ from $12$ to $k$, with $k \\ge 15$ (2 points).',
        'Step uses $k - 3$ (checked to be in range) and adds a $4$ (3 points).',
        'Conclusion (2 points).',
      ],
    },

    {
      id: 'wo-proofs',
      kind: 'workout',
      title: 'Written problem: three proof methods',
      prompt:
        '(a) Prove by **contrapositive**: for every integer $n$, if $n^3 + 5$ is odd, then $n$ is even.\n\n' +
        '(b) Prove by **contradiction**: there are no integers $a$, $b$ with $4a + 6b = 1$.\n\n' +
        '(c) Prove by **cases**: for every integer $n$, $n^2 + n$ is even.',
      answer: { type: 'proof' },
      hints: [
        '(a) Contrapositive: if $n$ is odd, then $n^3 + 5$ is even. Write $n = 2k + 1$.',
        '(b) What can you factor out of $4a + 6b$?',
        '(c) $n$ even or $n$ odd.',
      ],
      solution: [
        '**(a)** We prove the contrapositive: if $n$ is odd, then $n^3 + 5$ is even. Let $n = 2k + 1$. Then $n^3 = 8k^3 + 12k^2 + 6k + 1$, so $n^3 + 5 = 8k^3 + 12k^2 + 6k + 6 = 2(4k^3 + 6k^2 + 3k + 3)$, which is even.',
        '**(b)** Suppose, for contradiction, that $4a + 6b = 1$ for some integers $a$, $b$. Then $1 = 2(2a + 3b)$, so $1$ is even, a contradiction. Hence no such integers exist.',
        '**(c)** Case 1: $n = 2k$. Then $n^2 + n = 4k^2 + 2k = 2(2k^2 + k)$, even. Case 2: $n = 2k + 1$. Then $n^2 + n = (2k + 1)(2k + 2) = 2(2k + 1)(k + 1)$, even. Every integer is even or odd, so $n^2 + n$ is always even.',
      ],
      rubric: [
        '(a) The contrapositive stated correctly, then proved with $n = 2k + 1$ (4 points).',
        '(b) Assumes the negation, reaches a contradiction, concludes (3 points).',
        '(c) Both cases, and a note that they cover every integer (3 points).',
      ],
    },

    {
      id: 'wo-bijection',
      kind: 'workout',
      title: 'Written problem: a bijection and its inverse',
      prompt: 'Let $f: \\mathbb{R} - \\{1\\} \\to \\mathbb{R} - \\{2\\}$, $f(x) = \\dfrac{2x + 3}{x - 1}$.\n\n(a) Show that $f$ is well defined: $f(x) \\ne 2$ for every $x \\ne 1$.\n\n(b) Prove that $f$ is one-to-one and onto.\n\n(c) Find $f^{-1}$.',
      answer: { type: 'proof' },
      hints: ['(a) Suppose $\\frac{2x + 3}{x - 1} = 2$ and solve.', '(b), (c) Solve $y = \\frac{2x + 3}{x - 1}$ for $x$.'],
      solution: [
        '**(a)** If $\\frac{2x + 3}{x - 1} = 2$, then $2x + 3 = 2x - 2$, so $3 = -2$: impossible. So $f(x) \\in \\mathbb{R} - \\{2\\}$.',
        '**One-to-one.** Suppose $f(a) = f(b)$ with $a, b \\ne 1$. Cross-multiplying, $(2a + 3)(b - 1) = (2b + 3)(a - 1)$, so $2ab - 2a + 3b - 3 = 2ab - 2b + 3a - 3$, i.e. $5b = 5a$, so $a = b$.',
        '**Onto.** Let $y \\ne 2$ and put $x = \\frac{y + 3}{y - 2}$ (defined since $y \\ne 2$). Then $x \\ne 1$ (else $y + 3 = y - 2$), and $f(x) = \\frac{2\\frac{y + 3}{y - 2} + 3}{\\frac{y + 3}{y - 2} - 1} = \\frac{2(y + 3) + 3(y - 2)}{(y + 3) - (y - 2)} = \\frac{5y}{5} = y$.',
        '**(c)** $f^{-1}(y) = \\dfrac{y + 3}{y - 2}$ for $y \\ne 2$ (the model checks $f^{-1}(f(x)) = x$ and $f(f^{-1}(y)) = y$ at sample points).',
      ],
      rubric: [
        '(a) $f(x) = 2$ shown impossible (2 points).',
        '(b) One-to-one from $f(a) = f(b)$ to $a = b$ (3 points).',
        '(b) Onto: a preimage for arbitrary $y \\ne 2$, in the domain, checked (3 points).',
        '(c) The inverse with its domain (2 points).',
      ],
    },

    {
      id: 'explain-methods',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'You are given a statement to prove on the exam. How do you choose between a direct proof, the contrapositive, contradiction, cases and induction?',
      points: [
        'Statements about every $n \\ge n_0$, especially sums, recurrences and divisibility: induction (strong if the step needs several earlier cases).',
        'An implication where the negated conclusion is easier to use (an even $n = 2k$, an equality): contrapositive.',
        'Non-existence, irrationality, "infinitely many": contradiction.',
        'A statement that splits into exhaustive cases (parity, sign, remainder): cases. Otherwise start direct from the definitions.',
      ],
    },
  ],
  topics: [
    { id: 'cu-logic', title: 'Logic and arguments', items: ['q-equivalent', 'q-negation', 'q-argument', 'q-contrapositive'] },
    { id: 'cu-sets', title: 'Sets and functions', items: ['q-sets', 'q-powerset', 'q-function', 'q-uncountable', 'wo-bijection'] },
    { id: 'cu-proofs', title: 'Proofs and induction', items: ['q-induction', 'wo-induction', 'wo-strong', 'wo-proofs', 'explain-methods'] },
  ],
  generators,
};
