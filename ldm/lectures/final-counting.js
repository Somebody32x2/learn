/**
 * Final review 1 · Recursion and counting (exam guide: sections 5.8–5.9, 6.1, 6.3–6.8, 7.2–7.3; assignments 9–10).
 * Every key comes from ldm/model/final-review.js (RC), which computes it by the route the solution takes; the tests
 * (ldm/tests/final-review.test.js) count the same things by enumeration.
 *
 * Beat design:
 *   scope            what the guide lists for chapters 5–7, and how written answers are graded
 *   q-levels … q-pascal   fifteen quick questions: recursive sets, structural induction, every counting rule,
 *                    binomial theorem, pigeonhole, combinatorial proof (every option explained)
 *   toolkit          the structural induction template and the four questions to ask of a counting problem
 *   wo-pairs         a recursive set of pairs: list the levels, prove 5 | a + b, show the converse fails
 *   wo-trees         full binary trees: n(T) = 2 l(T) − 1 by structural induction
 *   wo-team          a five-part counting problem (complement, product, inclusion–exclusion, ordered selections)
 *   wo-identity      a combinatorial proof and two binomial-theorem sums
 *   wo-pigeonhole    seven integers: a sum or difference divisible by 10, and six are not enough
 *   explain-count    how to pick the counting tool
 *   recap            before the exam
 */
import { C } from '../../lectern/src/core/stage.js';
import { RC } from '../model/final-review.js';
import { choose, perm } from '../model/discrete.js';
import { big, texSet, line, scope, template, fadeRow } from './_final-lib.js';

const { S_LEVELS, S_IN2, S_NOT2, S_CANDS, S_NEVER, S_ALL, P_LEVELS, P_NOT, T_COUNT2, C: K, TEAM, HOLES, SIX } = RC;

const newAt = (lv, j) => lv[j].filter((x) => !lv[j - 1].some((y) => JSON.stringify(y) === JSON.stringify(x)));
const pairT = ([a, b]) => `(${a}, ${b})`;
const binom = (n, k) => `\\tbinom{${n}}{${k}}`;
/** Choices from computed values: the first is right; ids a–d in a fixed shuffled order. */
function numChoices(rows, order = [2, 0, 3, 1]) {
  const ids = ['a', 'b', 'c', 'd'];
  const placed = order.map((i) => rows[i]);
  const vals = rows.map((r) => r.value);
  if (new Set(vals).size !== vals.length) throw new Error(`final-counting: duplicate choice values ${vals}`);
  return {
    answer: { type: 'choice', value: ids[order.indexOf(0)] },
    choices: placed.map((r, i) => ({ id: ids[i], label: `$${big(r.value)}$`, why: r.why })),
  };
}

// q-atleast3
const AL = K.atLeast3;
const AL_EXACT = choose(10, 3);
const AL_FORGOT = 2 ** 10 - 1 - 10;
// q-chair
const CH = K.chair;
// q-ie
const IE = K.ie;
const IE_S = IE.singles.reduce((a, b) => a + b);
const IE_P = IE.pairs.reduce((a, b) => a + b);
// q-coef
const CO = K.coef;
const CO_SWAP = choose(8, 3) * 2 ** 3 * (-3) ** 5;
// q-vowel, q-pass, q-contains12
const VO = K.vowel;
const PA = K.pass;
const C12 = K.contains12;
const C12_ONE = 2 * choose(8, 3);
const C12_BOTH = choose(8, 2);

// wo-pairs: the levels as sets of pairs
const P1 = newAt(P_LEVELS, 1);
const P2 = newAt(P_LEVELS, 2);

// wo-team
const T = TEAM;

export default {
  id: 'final-counting',
  title: 'Final review: recursion and counting',
  goals: [
    'List the levels of a recursively defined set and prove a property of every element by structural induction',
    'Choose between the sum, product, complement and inclusion–exclusion rules, and between permutations and combinations',
    'Use the binomial theorem, write a combinatorial proof, and pick pigeons and holes for the pigeonhole principle',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'scope',
      title: 'What the final asks: chapters 5 to 7',
      scene(s) {
        return scope(s, 'From the post-exam 2 guide: sections 5.8–5.9, 6.1, 6.3–6.8, 7.2–7.3', [
          '• Recursive sets: list what the first few applications generate; prove facts by structural induction.',
          '• Counting: sum, product, complement, inclusion–exclusion; $r$-permutations and $r$-combinations.',
          '• The binomial theorem, combinatorial proofs, and the pigeonhole principle.',
          '• Written answers are graded on the reasoning: say which rule gives each factor.',
          '• You need not simplify binomial coefficients or factorials unless asked.',
        ]);
      },
      steps: [
        {
          say: 'This review follows the exam guide. For chapters five to seven it asks for recursive definitions and structural induction, then counting.',
          do: async (s, o) => {
            await o.head.fadeIn();
            await s.all(fadeRow(o.rows[0]), fadeRow(o.rows[1], 500));
          },
        },
        {
          say: 'Add the binomial theorem, combinatorial proofs and the pigeonhole principle.',
          do: (s, o) => fadeRow(o.rows[2]),
        },
        {
          say: 'On written problems, every factor needs a reason: name the rule that produces it. An answer like $\\binom{12}{5}${twelve choose five} can stay as it is.',
          do: (s, o) => s.all(fadeRow(o.rows[3]), fadeRow(o.rows[4], 600)),
        },
        {
          say: 'First a set of quick questions. Answer each one fast, then read why every other option is wrong.',
          do: (s, o) => o.rows[0].indicate({ color: C.blue }),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'q-levels',
      kind: 'try',
      title: 'Quick: the first levels',
      say: 'Generate the set level by level.',
      prompt: `Let $S \\subseteq \\mathbb{Z}$ be defined by **basis** $1 \\in S$ and **recursive step**: if $x \\in S$ then $2x \\in S$ and $x + 3 \\in S$. Which number is **not** generated by at most two applications of the recursive step?`,
      answer: { type: 'choice', value: String(S_IN2.cands.indexOf(S_NOT2)) },
      choices: S_IN2.cands.map((x, i) => ({
        id: String(i),
        label: `$${x}$`,
        why:
          x === S_NOT2
            ? `Right: $${x} = 2 \\cdot 5$ and $5$ first appears at level 2, so $${x}$ needs a third application.`
            : `$${x}$ is in $S_2 = ${texSet(S_LEVELS[2])}$: ${x === 8 ? '$1 \\to 4$ by $+3$, then $4 \\to 8$ by doubling' : x === 5 ? '$1 \\to 2$ by doubling, then $2 \\to 5$ by $+3$' : '$1 \\to 4$ by $+3$, then $4 \\to 7$ by $+3$'}.`,
      })),
      hint: 'Write $S_0 = \\{1\\}$, then apply both rules to every element to get $S_1$, then again for $S_2$.',
      solution: [
        `$S_0 = ${texSet(S_LEVELS[0])}$. Applying both rules to $1$ gives $2$ and $4$: $S_1 = ${texSet(S_LEVELS[1])}$.`,
        `Applying both rules to $2$ and $4$ gives $4, 8$ and $5, 7$: $S_2 = ${texSet(S_LEVELS[2])}$.`,
        `$${S_NOT2}$ is not there; it appears one level later ($5 \\to ${S_NOT2}$ by doubling).`,
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'q-never',
      kind: 'try',
      title: 'Quick: never generated',
      say: 'Same set. Which number can never appear, no matter how many steps?',
      prompt: `Same $S$: basis $1 \\in S$; if $x \\in S$ then $2x \\in S$ and $x + 3 \\in S$. Which number is **never** in $S$?`,
      answer: { type: 'choice', value: String(S_CANDS.indexOf(S_NEVER)) },
      choices: S_CANDS.map((x, i) => ({
        id: String(i),
        label: `$${x}$`,
        why:
          x === S_NEVER
            ? `Right: no element of $S$ is a multiple of $3$. The basis $1$ is not, and if $3 \\nmid x$ then $3 \\nmid 2x$ and $3 \\nmid x + 3$: structural induction.`
            : `$${x}$ is in $S$: ${{ 10: '$1 \\to 2 \\to 5 \\to 10$', 11: '$1 \\to 2 \\to 4 \\to 8 \\to 11$', 13: '$1 \\to 4 \\to 7 \\to 10 \\to 13$' }[x]}.`,
      })),
      hint: 'Look at remainders mod $3$. What do the rules do to $x \\bmod 3$?',
      solution: [
        'Claim: for every $x \\in S$, $3 \\nmid x$. Proof by structural induction.',
        '**Basis:** $3 \\nmid 1$.',
        '**Recursive step:** suppose $3 \\nmid x$. If $3 \\mid 2x$ then, since $\\gcd(2, 3) = 1$, $3 \\mid x$, a contradiction; so $3 \\nmid 2x$. And $x + 3 \\equiv x \\pmod 3$, so $3 \\nmid x + 3$.',
        `So $${S_NEVER}$ is never generated, while ${S_CANDS.filter((x) => x !== S_NEVER).map((x) => `$${x}$`).join(', ')} are (the model finds ${S_ALL.length} elements up to $60$, none a multiple of $3$).`,
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'q-induction-step',
      kind: 'try',
      title: 'Quick: the shape of structural induction',
      say: 'What exactly does the inductive step have to show?',
      prompt: 'For the same $S$, you want to prove "every $x \\in S$ has property $Q$" by structural induction. After the basis, what must the **inductive step** show?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'If $Q(n)$ holds then $Q(n + 1)$ holds, for every integer $n \\ge 1$', why: 'That is ordinary induction over all integers $n \\ge 1$. $S$ is not all of them, and $Q$ may even fail outside $S$ (here: at $3$).' },
        { id: 'b', label: 'If $Q(x)$ holds then $Q(2x)$ and $Q(x + 3)$ hold', why: 'Right: one case per recursive rule. Assume $Q$ for the element(s) the rule starts from, prove it for what the rule builds.' },
        { id: 'c', label: '$Q(2)$ and $Q(4)$ hold', why: 'Checking the next elements is an example, not a proof: it says nothing about elements built later.' },
        { id: 'd', label: 'If $Q(2x)$ and $Q(x + 3)$ hold then $Q(x)$ holds', why: 'Backwards: the step goes from elements already built to the new ones.' },
      ],
      hint: 'Structural induction follows the definition: basis elements, then one case per recursive rule.',
      solution: [
        'Structural induction mirrors the recursive definition: prove $Q$ for every basis element, then for each recursive rule show that if $Q$ holds for its inputs it holds for its output.',
        'Here: $Q(1)$, and for any $x \\in S$ with $Q(x)$, both $Q(2x)$ and $Q(x + 3)$. Every element of $S$ is built from $1$ by finitely many rule applications, so every element has $Q$.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'q-trees',
      kind: 'try',
      title: 'Quick: full binary trees',
      say: 'Count the full binary trees the definition builds in two rounds.',
      prompt: '**Full binary trees.** Basis: a single vertex is a full binary tree. Recursive rule: if $T_1$ and $T_2$ are full binary trees, a new root with left subtree $T_1$ and right subtree $T_2$ is one. How many different full binary trees exist after **at most two** applications of the rule (counting the single vertex)?',
      ...(() => {
        const rows = [
          { value: T_COUNT2, why: `Right: the single vertex; one tree with 3 vertices (round 1); round 2 pairs the two trees so far in all $2 \\times 2 = 4$ ordered ways, one of which is the 3-vertex tree again: $1 + 1 + 3 = ${T_COUNT2}$.` },
          { value: T_COUNT2 + 1, why: 'The pair (single vertex, single vertex) in round 2 builds the 3-vertex tree you already have: count it once.' },
          { value: 3, why: 'Round 2 may use the 3-vertex tree on either side, or on both: there are more than one new trees.' },
          { value: 4, why: 'Left and right are different: a 3-vertex subtree on the left gives a different tree from one on the right.' },
        ];
        return numChoices(rows, [1, 2, 0, 3]);
      })(),
      hint: 'Round $k$ may combine any two trees already built (the same one twice is fine), in order.',
      solution: [
        'Level 0: the single vertex $\\bullet$. Level 1: $(\\bullet, \\bullet)$, a root with two leaves.',
        'Level 2: any ordered pair of trees from level 1: $(\\bullet, \\bullet)$ (old), $(\\bullet, T)$, $(T, \\bullet)$, $(T, T)$, where $T$ is the 3-vertex tree.',
        `Total distinct trees: $1 + 1 + 3 = ${T_COUNT2}$.`,
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'q-at-least',
      kind: 'try',
      title: 'Quick: at least three',
      say: '"At least" is a signal. Which rule does it call for?',
      prompt: `How many bit strings of length $${AL.n}$ contain **at least three** 1s?`,
      ...numChoices([
        { value: AL.value, why: `Right, by complement: $2^{10} - \\left[${binom(10, 0)} + ${binom(10, 1)} + ${binom(10, 2)}\\right] = 1024 - (1 + 10 + 45) = ${AL.value}$.` },
        { value: AL_EXACT, why: `$${binom(10, 3)} = ${AL_EXACT}$ counts **exactly** three 1s.` },
        { value: 2 ** 10 - AL_EXACT, why: 'This removes the strings with exactly three 1s, which you want to keep. Remove the strings with zero, one or two 1s.' },
        { value: AL_FORGOT, why: `This removes zero and one 1s but forgets the $${binom(10, 2)} = 45$ strings with two 1s.` },
      ]),
      hint: 'Count everything, then subtract the strings with 0, 1 or 2 ones.',
      solution: [
        `A string is fixed by where its 1s go: exactly $k$ ones in $${binom(10, 'k')}$ ways. All strings: $2^{10} = 1024$.`,
        `Complement of "at least three": zero, one or two 1s, $${binom(10, 0)} + ${binom(10, 1)} + ${binom(10, 2)} = 1 + 10 + 45 = 56$.`,
        `Answer: $1024 - 56 = ${AL.value}$ (equivalently $\\sum_{k=3}^{10} ${binom(10, 'k')}$).`,
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'q-chair',
      kind: 'try',
      title: 'Quick: a committee with a chair',
      say: 'Order matters for one seat only. How do you count that?',
      prompt: `From $${CH.n}$ people, choose a committee of $${CH.k}$ and name one of its members chair. How many outcomes?`,
      ...numChoices([
        { value: CH.value, why: `Right: chair first ($10$ ways), then the other three ($${binom(9, 3)} = 84$): $10 \\cdot 84 = ${CH.value}$. Or committee then chair: $${binom(10, 4)} \\cdot 4 = 210 \\cdot 4$.` },
        { value: choose(10, 4), why: 'This counts committees without naming a chair; each committee has 4 possible chairs.' },
        { value: perm(10, 4), why: `$P(10, 4)$ orders all four seats; only the chair is special, so this overcounts by $3! = 6$.` },
        { value: 4 * perm(10, 3), why: 'Ordering three of the members is wrong: after the chair, the rest form an unordered set.' },
      ]),
      hint: 'Pick the chair, then the rest as a set (or the set, then its chair).',
      solution: [
        `Generalized product rule: choose the chair ($10$ ways), then the other $3$ members from the remaining $9$ as a set ($${binom(9, 3)} = 84$ ways): $10 \\cdot 84 = ${CH.value}$.`,
        `Check by the other order: choose the committee ($${binom(10, 4)} = 210$), then its chair ($4$): $840$. Same count, which is exactly the identity $k${binom('n', 'k')} = n${binom('n-1', 'k-1')}$.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'q-ie',
      kind: 'try',
      title: 'Quick: inclusion–exclusion for three sets',
      say: 'Three overlapping conditions. Add, subtract, add.',
      prompt: 'How many integers in $\\{1, 2, \\ldots, 1000\\}$ are divisible by $3$, $5$ or $7$?',
      ...numChoices([
        { value: IE.value, why: `Right: $${IE.singles.join(' + ')} - (${IE.pairs.join(' + ')}) + ${IE.triple} = ${IE.value}$.` },
        { value: IE_S, why: 'This adds the three sets but counts multiples of $15$, $21$, $35$ twice (and of $105$ three times).' },
        { value: IE_S - IE_P, why: `You subtracted the pairs but forgot to add back the $${IE.triple}$ multiples of $105$, which were added three times and subtracted three times.` },
        { value: IE_S - IE_P - IE.triple, why: 'The triple intersection is **added** back in three-set inclusion–exclusion, not subtracted.' },
      ]),
      hint: '$|A_3 \\cup A_5 \\cup A_7| = \\sum |A_i| - \\sum |A_i \\cap A_j| + |A_3 \\cap A_5 \\cap A_7|$; $A_3 \\cap A_5$ is the multiples of $15$.',
      solution: [
        `$|A_d| = \\lfloor 1000/d \\rfloor$: $|A_3| = ${IE.singles[0]}$, $|A_5| = ${IE.singles[1]}$, $|A_7| = ${IE.singles[2]}$.`,
        `Pairs (multiples of $15, 21, 35$): $${IE.pairs.join(', ')}$. Triple (multiples of $105$): $${IE.triple}$.`,
        `$${IE_S} - ${IE_P} + ${IE.triple} = ${IE.value}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'q-coefficient',
      kind: 'try',
      title: 'Quick: a binomial coefficient',
      say: 'Use the binomial theorem, and keep track of the sign.',
      prompt: 'What is the coefficient of $x^5 y^3$ in $(2x - 3y)^8$?',
      ...numChoices([
        { value: CO.value, why: `Right: $${binom(8, 3)}(2)^5(-3)^3 = 56 \\cdot 32 \\cdot (-27) = ${big(CO.value)}$.` },
        { value: -CO.value, why: 'The $-3$ is raised to an odd power, so the coefficient is negative.' },
        { value: CO_SWAP, why: 'The exponents are swapped: $x^5$ takes $2^5$ and $y^3$ takes $(-3)^3$.' },
        { value: choose(8, 3), why: 'That is only $\\binom{8}{3}$; the constants $2$ and $-3$ are raised to powers too.' },
      ]),
      hint: 'The term is $\\binom{8}{j}(2x)^{8-j}(-3y)^{j}$ with $j = 3$.',
      solution: [
        'Binomial theorem: $(a + b)^n = \\sum_{j=0}^{n} \\binom{n}{j} a^{n-j} b^{j}$ with $a = 2x$, $b = -3y$, $n = 8$.',
        `$y^3$ means $j = 3$: $${binom(8, 3)}(2x)^5(-3y)^3 = 56 \\cdot 32 \\cdot (-27)\\,x^5y^3 = ${big(CO.value)}\\,x^5y^3$.`,
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'q-months',
      kind: 'try',
      title: 'Quick: the generalized pigeonhole principle',
      say: 'What is the smallest crowd that forces five people into one birth month?',
      prompt: 'What is the smallest number of people that guarantees that at least $5$ of them were born in the same month?',
      ...numChoices([
        { value: K.months.value, why: `Right: with $N$ people some month has at least $\\lceil N/12 \\rceil$; $\\lceil 49/12 \\rceil = 5$, while $48$ people can be spread $4$ per month.` },
        { value: K.months.value - 1, why: '$48$ people can be split exactly $4$ per month: no month has $5$.' },
        { value: 60, why: '$60$ guarantees $5$, but it is not the smallest: $49$ already does.' },
        { value: 61, why: '$61$ guarantees $6$ in a month (of course also $5$), but the question asks for the smallest crowd that forces $5$.' },
      ]),
      hint: 'Find the largest crowd with at most $4$ per month; add one.',
      solution: [
        'Holes: the $12$ months. Pigeons: the people.',
        '$48 = 12 \\cdot 4$ people can be arranged with exactly $4$ per month, so $48$ is not enough.',
        `With $49$ people, if every month had at most $4$ there would be at most $48$ people: a contradiction. So some month has at least $\\lceil 49/12\\rceil = 5$. Answer: $${K.months.value}$.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'q-vowel',
      kind: 'try',
      title: 'Quick: no repeated letters',
      say: 'Fill the positions left to right. What does the first letter use up?',
      prompt: 'How many $5$-letter strings over the $26$ lowercase letters have **no repeated letter** and **start with a vowel** (a, e, i, o, u)?',
      ...numChoices([
        { value: VO.value, why: `Right: $5$ vowels for the first position, then $P(25, 4) = 25 \\cdot 24 \\cdot 23 \\cdot 22$ for the rest: $${big(VO.value)}$.` },
        { value: 5 * 26 ** 4, why: '$26^4$ allows repeated letters in the last four positions.' },
        { value: perm(26, 5), why: '$P(26, 5)$ ignores the vowel condition on the first letter.' },
        { value: 5 * perm(26, 4), why: 'After the first letter only $25$ letters remain for the other positions: $P(25, 4)$, not $P(26, 4)$.' },
      ]),
      hint: 'First position: $5$ choices. The other four: an ordered selection without repetition from what is left.',
      solution: [
        'Generalized product rule, position by position: $5$ choices for the vowel, then $25, 24, 23, 22$ for the next four positions (no letter reused).',
        `$5 \\cdot P(25, 4) = 5 \\cdot 303{,}600 = ${big(VO.value)}$.`,
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'q-password',
      kind: 'try',
      title: 'Quick: at least one digit',
      say: 'At least one digit. Count directly, or count what you do not want?',
      prompt: 'A password is $6$ characters, each a lowercase letter or a digit ($36$ symbols). How many passwords contain **at least one digit**?',
      ...numChoices([
        { value: PA.value, why: `Right, by complement: all $36^6$ minus the $26^6$ with no digit: $${big(PA.value)}$.` },
        { value: 10 * 36 ** 5, why: '"Choose a position for the digit, then anything else" counts a password with two digits more than once.' },
        { value: 36 ** 6, why: 'This counts every password, including the $26^6$ with no digit at all.' },
        { value: 26 ** 6, why: 'This is the number of passwords with **no** digit: the part to subtract.' },
      ]),
      hint: 'The complement of "at least one digit" is "letters only".',
      solution: [`Product rule: $36^6$ passwords in all, $26^6$ of them letters only. At least one digit: $36^6 - 26^6 = ${big(PA.value)}$.`],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'q-contains',
      kind: 'try',
      title: 'Quick: contains 1 or 2',
      say: 'Two ways in: subtract the bad subsets, or split into cases. Make sure nothing is counted twice.',
      prompt: 'How many $4$-element subsets of $\\{1, 2, \\ldots, 10\\}$ contain $1$ or $2$ (or both)?',
      ...numChoices([
        { value: C12.value, why: `Right: $${binom(10, 4)} - ${binom(8, 4)} = 210 - 70 = ${C12.value}$ (or by cases: exactly one, $${C12_ONE}$, plus both, $${C12_BOTH}$).` },
        { value: 2 * choose(9, 3), why: `"Put in $1$, choose $3$ more; put in $2$, choose $3$ more" counts the $${C12_BOTH}$ subsets with both twice.` },
        { value: C12_ONE, why: 'This counts the subsets with exactly one of $1$, $2$ and leaves out those with both.' },
        { value: choose(10, 4), why: 'This is every $4$-subset, including the $\\binom{8}{4}$ that avoid both.' },
      ]),
      hint: 'The complement: subsets that avoid both $1$ and $2$, chosen from the other $8$ numbers.',
      solution: [
        `All $4$-subsets: $${binom(10, 4)} = 210$. Those avoiding $1$ and $2$ use only $\\{3, \\ldots, 10\\}$: $${binom(8, 4)} = 70$.`,
        `Answer: $210 - 70 = ${C12.value}$. Check by inclusion–exclusion: $|A_1| + |A_2| - |A_1 \\cap A_2| = ${choose(9, 3)} + ${choose(9, 3)} - ${C12_BOTH} = ${C12.value}$.`,
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'q-sum21',
      kind: 'try',
      title: 'Quick: forcing a sum',
      say: 'Choose the holes so that two pigeons in one hole give the sum you want.',
      prompt: 'How many numbers must you pick from $\\{1, 2, \\ldots, 20\\}$ to be **sure** that two of them add up to $21$?',
      ...numChoices([
        { value: K.sum21.value, why: 'Right: the holes are the $10$ pairs $\\{1, 20\\}, \\{2, 19\\}, \\ldots, \\{10, 11\\}$; $11$ picks put two in one pair, and those add to $21$.' },
        { value: 10, why: 'Ten picks can take one number from each pair, e.g. $1, \\ldots, 10$, with no two adding to $21$.' },
        { value: 20, why: 'Far more than needed: the pigeonhole principle forces it at $11$.' },
        { value: 12, why: '$11$ already forces two picks into one pair.' },
      ], [0, 3, 1, 2]),
      hint: 'Pair each number with its partner: $k$ and $21 - k$.',
      solution: [
        'Holes: the pairs $\\{k, 21 - k\\}$ for $k = 1, \\ldots, 10$: ten holes, every number in exactly one.',
        'Picking $1, 2, \\ldots, 10$ shows $10$ picks are not enough. With $11$ picks, two land in the same pair (pigeonhole), and the two numbers of a pair add to $21$.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'q-pascal',
      kind: 'try',
      title: 'Quick: which argument is combinatorial?',
      say: 'A combinatorial proof counts one set in two ways. Which argument does that?',
      prompt: 'Which argument is a **combinatorial proof** of Pascal’s identity $\\binom{n}{k} = \\binom{n-1}{k-1} + \\binom{n-1}{k}$?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Write both sides with factorials and simplify the right side to the left', why: 'That is a valid **algebraic** proof, not a combinatorial one: nothing is being counted.' },
        { id: 'b', label: 'Choosing $k$ elements to take is the same as choosing $n - k$ to leave', why: 'That argument proves the symmetry $\\binom{n}{k} = \\binom{n}{n-k}$, a different identity.' },
        { id: 'c', label: 'Split the $k$-subsets of $\\{1, \\ldots, n\\}$ by whether they contain $n$', why: 'Right: with $n$, choose $k-1$ more from $n-1$; without $n$, choose all $k$ from $n-1$. Both sides count the $k$-subsets.' },
        { id: 'd', label: 'Check it for $n = 1, 2, 3$ and use induction on $n$', why: 'Induction can prove it, but that is not a combinatorial proof (and checking cases alone proves nothing).' },
      ],
      hint: 'Both sides should count the same set; the right side splits it into two cases.',
      solution: [
        'Let $X$ be the set of $k$-element subsets of $\\{1, \\ldots, n\\}$; the left side counts $X$ directly.',
        'Split $X$ by whether $n$ is in the subset. Those containing $n$ are fixed by their other $k - 1$ elements from $\\{1, \\ldots, n-1\\}$: $\\binom{n-1}{k-1}$. Those without $n$ are $k$-subsets of $\\{1, \\ldots, n-1\\}$: $\\binom{n-1}{k}$.',
        'The cases are disjoint and cover $X$, so by the sum rule $|X| = \\binom{n-1}{k-1} + \\binom{n-1}{k}$.',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'q-binomial-sum',
      kind: 'try',
      title: 'Quick: a binomial sum',
      say: 'This sum is the binomial theorem in disguise. What are $x${x} and $y${y}?',
      prompt: 'Evaluate $\\displaystyle\\sum_{k=0}^{6} \\binom{6}{k} 2^k$.',
      ...numChoices([
        { value: K.sumBinom.value, why: 'Right: it is $(1 + 2)^6 = 3^6 = 729$, the binomial theorem with $x = 1$, $y = 2$.' },
        { value: 2 ** 6, why: '$2^6 = \\sum_k \\binom{6}{k}$: that sum has no factor $2^k$.' },
        { value: 2 ** 7 - 1, why: '$127 = \\sum_{k=0}^{6} 2^k$ drops the binomial coefficients.' },
        { value: 4 ** 6, why: '$(2 + 2)^6$ would put $2^{6-k}$ in each term as well; here the other factor is $1^{6-k}$.' },
      ], [3, 0, 2, 1]),
      hint: '$(x + y)^n = \\sum_k \\binom{n}{k} x^{n-k} y^k$. Match $x^{6-k} y^k$ with $2^k$.',
      solution: ['With $x = 1$ and $y = 2$: $\\sum_{k=0}^{6} \\binom{6}{k} 1^{6-k} 2^k = (1 + 2)^6 = 3^6 = 729$.'],
    },

    // 17 -----------------------------------------------------------------------------------------------
    {
      id: 'toolkit',
      title: 'Written problems: two templates',
      scene(s) {
        const si = template(
          s,
          'Structural induction',
          '**Claim:** every $x \\in S$ has property $Q$. **Basis:** check $Q$ on each basis element. **Recursive step:** one case per rule: assume $Q$ for the elements the rule uses, prove it for the element it builds. **Conclude:** $Q$ holds on all of $S$.',
          { y: 40 },
        );
        const qs = [
          line(s, 'Counting, before any formula:', 380, C.blue),
          line(s, '• Does order matter? Can things repeat?', 428),
          line(s, '• Stages in sequence (product) or cases (sum)?', 476),
          line(s, '• Easier complement? Overlapping cases (I–E)?', 524),
        ];
        return { si, qs };
      },
      steps: [
        {
          say: 'The written problems ask for proofs. Structural induction has a fixed shape: check the basis elements, then one case for each recursive rule.',
          do: (s, o) => o.si.reveal(),
          hold: 3000,
        },
        {
          say: 'In each case, assume the property for what the rule starts from, and prove it for what the rule builds. Then conclude for the whole set.',
          do: (s, o) => o.si.indicate({ color: C.blue }),
        },
        {
          say: 'For counting, ask four questions before writing any formula. Does order matter, and can things repeat?',
          do: (s, o) => s.all(fadeRow(o.qs[0]), fadeRow(o.qs[1], 400)),
        },
        {
          say: 'Is it one stage after another, or separate cases? And is the complement easier, or do the cases overlap, which calls for inclusion–exclusion?',
          do: (s, o) => s.all(fadeRow(o.qs[2]), fadeRow(o.qs[3], 700)),
        },
      ],
    },

    // 18 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-pairs',
      kind: 'workout',
      title: 'Written problem: a recursive set of pairs',
      say: 'An exam-style written problem. Work it on paper, then compare with the model solution and the rubric.',
      prompt:
        'Let $P \\subseteq \\mathbb{Z} \\times \\mathbb{Z}$ be defined recursively.\n\n**Basis:** $(0, 0) \\in P$. **Recursive step:** if $(a, b) \\in P$, then $(a + 2, b + 3) \\in P$ and $(a + 3, b + 2) \\in P$.\n\n' +
        '(a) List the elements added by the first and by the second application of the recursive step.\n\n' +
        '(b) Prove by structural induction that $5 \\mid a + b$ for every $(a, b) \\in P$.\n\n' +
        `(c) Show that the converse fails: give a pair $(a, b)$ with $a, b \\ge 0$ and $5 \\mid a + b$ that is not in $P$, and explain why.`,
      answer: { type: 'proof' },
      hints: [
        'For (a), apply both rules to $(0, 0)$, then to each new pair; drop repeats.',
        'For (b), the basis is one pair; the recursive step has two cases, one per rule. What happens to $a + b$?',
        'For (c), every element of $P$ is $(2i + 3j,\\ 3i + 2j)$ for some $i, j \\ge 0$ (how many times each rule was used).',
      ],
      solution: [
        `**(a)** First application, from $(0, 0)$: $${P1.map(pairT).join(',\\ ')}$. Second application, from those: $${P2.map(pairT).join(',\\ ')}$ (the pair $(5, 5)$ arises twice; list it once).`,
        '**(b)** Let $Q(a, b)$ be "$5 \\mid a + b$". **Basis:** $0 + 0 = 0 = 5 \\cdot 0$, so $Q(0, 0)$.',
        '**Recursive step.** Let $(a, b) \\in P$ with $Q(a, b)$: $a + b = 5m$ for some integer $m$ (inductive hypothesis). Rule 1 builds $(a + 2, b + 3)$, and $(a + 2) + (b + 3) = 5m + 5 = 5(m + 1)$. Rule 2 builds $(a + 3, b + 2)$, and $(a + 3) + (b + 2) = 5(m + 1)$ too. So $Q$ holds for both new elements.',
        'By structural induction, $5 \\mid a + b$ for every $(a, b) \\in P$.',
        `**(c)** Take $${pairT(P_NOT)}$: $5 \\mid 5 + 0$. But each rule adds at least $2$ to the second coordinate, so every pair other than $(0, 0)$ has $b \\ge 2$. The only element with $b = 0$ is $(0, 0)$, so $${pairT(P_NOT)} \\notin P$. (Also fine: $(1, 4)$, since every first coordinate is $0$ or at least $2$.)`,
      ],
      rubric: [
        `(a) Level 1 $= \\{${P1.map(pairT).join(', ')}\\}$ and level 2 $= \\{${P2.map(pairT).join(', ')}\\}$, no repeats (2 points).`,
        '(b) Basis checked for $(0, 0)$ (1 point).',
        '(b) Inductive hypothesis stated: $a + b = 5m$ for an element already in $P$ (1 point).',
        '(b) Both rules handled, each showing the new sum is a multiple of $5$ (3 points).',
        '(b) Conclusion that the property holds for every element of $P$ (1 point).',
        '(c) A correct pair with a reason it cannot be generated (2 points).',
      ],
    },

    // 19 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-trees',
      kind: 'workout',
      title: 'Written problem: vertices and leaves of a full binary tree',
      say: 'Structural induction on trees. Define the functions recursively first, then follow the definition.',
      prompt:
        '**Full binary trees.** Basis: a single vertex $r$ is a full binary tree. Recursive rule: if $T_1$, $T_2$ are full binary trees, then the tree $T$ made of a new root $r$ with an edge to the root of $T_1$ (left) and an edge to the root of $T_2$ (right) is a full binary tree.\n\n' +
        '(a) Give recursive definitions of $n(T)$, the number of vertices of $T$, and $l(T)$, the number of leaves of $T$.\n\n' +
        '(b) Prove by structural induction that $n(T) = 2\\,l(T) - 1$ for every full binary tree $T$.',
      answer: { type: 'proof' },
      hints: [
        'A single vertex is both the root and a leaf: $n = 1$, $l = 1$.',
        'In the recursive rule, the leaves of $T$ are exactly the leaves of $T_1$ together with those of $T_2$ (the new root has two children, so it is not a leaf).',
      ],
      solution: [
        '**(a)** Basis: if $T$ is a single vertex, $n(T) = 1$ and $l(T) = 1$. Recursive step: if $T$ is built from $T_1$ and $T_2$, then $n(T) = 1 + n(T_1) + n(T_2)$ (the new root plus both subtrees) and $l(T) = l(T_1) + l(T_2)$ (the root has two children, so it is not a leaf; every other vertex keeps its children).',
        '**(b)** **Basis:** for the single vertex, $n(T) = 1 = 2 \\cdot 1 - 1 = 2\\,l(T) - 1$.',
        '**Recursive step.** Let $T$ be built from $T_1$ and $T_2$, and assume $n(T_1) = 2\\,l(T_1) - 1$ and $n(T_2) = 2\\,l(T_2) - 1$ (inductive hypothesis). Then',
        '$$n(T) = 1 + n(T_1) + n(T_2) = 1 + (2\\,l(T_1) - 1) + (2\\,l(T_2) - 1) = 2\\big(l(T_1) + l(T_2)\\big) - 1 = 2\\,l(T) - 1.$$',
        'By structural induction, $n(T) = 2\\,l(T) - 1$ for every full binary tree $T$. (The model checks it on every tree built in three rounds.)',
      ],
      rubric: [
        '(a) Correct basis values $n = l = 1$ (1 point) and recursive formulas for $n(T)$ and $l(T)$ (2 points).',
        '(b) Basis verified for the single vertex (1 point).',
        '(b) Inductive hypothesis for **both** subtrees $T_1$ and $T_2$ (2 points).',
        '(b) The algebra uses the recursive definitions to reach $2\\,l(T) - 1$ (3 points).',
        '(b) Conclusion for all full binary trees (1 point).',
      ],
    },

    // 20 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-team',
      kind: 'workout',
      title: 'Written problem: choosing a team',
      say: 'A multi-part counting problem, like the exam. For each part, name the rule behind every factor.',
      prompt:
        `A class has $${T.cs}$ CS majors and $${T.math}$ math majors ($${T.n}$ students, all different). Justify each answer; you need not simplify.\n\n` +
        `(a) How many ways are there to choose a team of $${T.size}$?\n\n` +
        '(b) …a team of $5$ with at least one math major?\n\n' +
        '(c) …a team of $5$ with exactly $3$ CS majors and $2$ math majors?\n\n' +
        '(d) How many ways are there to line up $5$ of the students in a row for a photo, with a CS major at each end?\n\n' +
        '(e) Alice and Bob are two of the students. How many teams of $5$ include Alice or Bob (or both)?',
      answer: { type: 'proof', noun: 'solution' },
      hints: [
        'Teams are unordered: combinations. The photo is ordered: permutations.',
        '"At least one" in (b) and "or" in (e): count the complement.',
        'In (d), fill the two ends first, then the middle three from whoever is left.',
      ],
      solution: [
        `**(a)** A team is a $5$-subset of $${T.n}$ students: $${binom(T.n, 5)} = ${T.a}$.`,
        `**(b)** Complement: teams with no math major are $5$-subsets of the $${T.cs}$ CS majors, $${binom(T.cs, 5)} = ${choose(T.cs, 5)}$. Answer $${binom(T.n, 5)} - ${binom(T.cs, 5)} = ${T.a} - ${choose(T.cs, 5)} = ${T.b}$.`,
        `**(c)** Product rule: choose the CS majors, then the math majors: $${binom(T.cs, 3)}${binom(T.math, 2)} = ${choose(T.cs, 3)} \\cdot ${choose(T.math, 2)} = ${T.c}$.`,
        `**(d)** Left end: $${T.cs}$ CS majors; right end: $${T.cs - 1}$ remaining CS majors; the middle three positions are an ordered selection from the other $${T.n - 2}$ students: $P(${T.n - 2}, 3) = ${perm(T.n - 2, 3)}$. Total $${T.cs} \\cdot ${T.cs - 1} \\cdot ${perm(T.n - 2, 3)} = ${big(T.d)}$.`,
        `**(e)** Complement: teams with neither Alice nor Bob use the other $${T.n - 2}$ students: $${binom(T.n - 2, 5)} = ${choose(T.n - 2, 5)}$. Answer $${T.a} - ${choose(T.n - 2, 5)} = ${T.e}$. (Inclusion–exclusion agrees: $2${binom(T.n - 1, 4)} - ${binom(T.n - 2, 3)} = ${2 * choose(T.n - 1, 4)} - ${choose(T.n - 2, 3)} = ${T.e}$.)`,
      ],
      rubric: [
        `(a) $\\binom{${T.n}}{5}$, identified as an unordered selection (1 point).`,
        `(b) Complement with $\\binom{${T.cs}}{5}$ subtracted, not "pick one math major, then any four" (2 points).`,
        '(c) Product of two combinations (2 points).',
        '(d) Ends filled first and the middle counted as a permutation (3 points).',
        '(e) Complement or inclusion–exclusion, with the overlap handled (2 points).',
      ],
    },

    // 21 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-identity',
      kind: 'workout',
      title: 'Written problem: a combinatorial proof and the binomial theorem',
      say: 'Two kinds of identity proof. For the first, tell a counting story; for the second, choose $x${x} and $y${y} in the binomial theorem.',
      prompt:
        '(a) Give a combinatorial proof that $k\\binom{n}{k} = n\\binom{n-1}{k-1}$ for integers $1 \\le k \\le n$.\n\n' +
        '(b) Use the binomial theorem to prove that $\\displaystyle\\sum_{k=0}^{n} (-1)^k \\binom{n}{k} = 0$ for every integer $n \\ge 1$.\n\n' +
        '(c) Use the binomial theorem to evaluate $\\displaystyle\\sum_{k=0}^{n} \\binom{n}{k} 2^k$.',
      answer: { type: 'proof' },
      hints: [
        'For (a), count committees of $k$ people from $n$ with a chair, in two orders.',
        'For (b) and (c), $(x + y)^n = \\sum_{k=0}^{n} \\binom{n}{k} x^{n-k} y^k$. Which $x$, $y$ make each term match?',
      ],
      solution: [
        '**(a)** Count the ways to choose, from $n$ people, a committee of $k$ with one member as chair.',
        'Way 1: choose the committee ($\\binom{n}{k}$ ways), then its chair from its $k$ members ($k$ ways): $k\\binom{n}{k}$ by the product rule.',
        'Way 2: choose the chair from all $n$ people ($n$ ways), then the other $k - 1$ members from the remaining $n - 1$ ($\\binom{n-1}{k-1}$ ways): $n\\binom{n-1}{k-1}$.',
        'Both count the same set of outcomes, so $k\\binom{n}{k} = n\\binom{n-1}{k-1}$.',
        '**(b)** With $x = 1$, $y = -1$: $0 = 0^n = (1 + (-1))^n = \\sum_{k=0}^{n} \\binom{n}{k} 1^{n-k}(-1)^k = \\sum_{k=0}^{n} (-1)^k\\binom{n}{k}$. ($n \\ge 1$ matters: $0^0 = 1$.)',
        `**(c)** With $x = 1$, $y = 2$: $\\sum_{k=0}^{n} \\binom{n}{k} 2^k = (1 + 2)^n = 3^n$. (For $n = 6$: $${K.sumBinom.value}$.)`,
      ],
      rubric: [
        '(a) A single set described, counted two ways (1 point).',
        '(a) Each count justified with the product rule, matching each side of the identity (3 points).',
        '(a) Conclusion: equal because they count the same set (1 point).',
        '(b) $x = 1$, $y = -1$ substituted into the binomial theorem, with $n \\ge 1$ used for $0^n = 0$ (3 points).',
        '(c) $3^n$ from $x = 1$, $y = 2$ (2 points).',
      ],
    },

    // 22 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-pigeonhole',
      kind: 'workout',
      title: 'Written problem: a pigeonhole proof',
      say: 'A pigeonhole proof. The whole problem is choosing the holes.',
      prompt:
        '(a) Prove that among any $7$ distinct integers there are two whose **sum or difference** is divisible by $10$.\n\n' +
        '(b) Show that $6$ integers are not enough.',
      answer: { type: 'proof' },
      hints: [
        'Two integers with the same remainder mod $10$ have a difference divisible by $10$. Which remainders give a sum divisible by $10$?',
        `Group the remainders into holes: ${HOLES.map((h) => `$${texSet(h)}$`).join(', ')}.`,
      ],
      solution: [
        `**(a)** Sort the integers by their remainder mod $10$ into these ${HOLES.length} holes: ${HOLES.map((h) => `$${texSet(h)}$`).join(', ')}.`,
        `Seven integers, ${HOLES.length} holes: by the pigeonhole principle two of them, say $x \\ne y$, are in the same hole.`,
        '- If they have the **same** remainder $r$, then $x - y \\equiv r - r = 0 \\pmod{10}$, so $10 \\mid x - y$.',
        '- Otherwise their remainders are $r$ and $10 - r$ (the pairs $\\{1, 9\\}, \\ldots, \\{4, 6\\}$), so $x + y \\equiv r + (10 - r) = 10 \\equiv 0 \\pmod{10}$, so $10 \\mid x + y$.',
        `**(b)** Take $${SIX.join(', ')}$. Their differences are between $1$ and $5$ and their sums between $1$ and $9$; none is divisible by $10$. (One per hole: that is why it fails.)`,
      ],
      rubric: [
        'Holes chosen so that two integers in one hole have sum or difference divisible by $10$, and there are $6$ of them (3 points).',
        'Pigeonhole principle applied: $7 > 6$ (2 points).',
        'Both cases argued: same remainder (difference) and complementary remainders (sum) (3 points).',
        '(b) A set of $6$ with no such pair, checked (2 points).',
      ],
    },

    // 23 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-count',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Last check before the recap. Explain how you choose a counting tool.',
      prompt: 'You face a counting problem on the exam. Explain how you decide between the product rule, the sum rule, permutations, combinations, the complement and inclusion–exclusion, with a one-line example of each signal.',
      points: [
        'Stages one after another (each choice made after the previous one) multiply: product rule. Disjoint cases add: sum rule.',
        'Order matters and no repetition: $P(n, r)$; order does not matter: $\\binom{n}{r}$; a mix (a chair) can be done in stages.',
        '"At least one", "not all": the complement is usually one easy count to subtract.',
        'Overlapping cases ("divisible by 3 or 5", "contains Alice or Bob"): inclusion–exclusion, adding back the intersections counted twice.',
      ],
    },

    // 24 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Before the exam',
      scene(s) {
        const items = [
          line(s, '• A recursive set is the basis plus whatever the rules build; list it level by level.', 100),
          line(s, '• Structural induction: the basis, then one case per rule, with the hypothesis on the inputs.', 190),
          line(s, '• Count by the four questions: order, repetition, stages or cases, complement or overlap.', 280),
          line(s, '• Combinatorial proof: one set, two counts. Pigeonhole: choose the holes, then count.', 370),
          line(s, 'Next review: relations.', 480, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A recursive set is its basis plus whatever the rules build. List it level by level, and prove facts about it with one case per rule.',
          do: (s, o) => s.all(fadeRow(o.items[0]), fadeRow(o.items[1], 700)),
        },
        {
          say: 'Count by asking about order, repetition, stages, cases, the complement and overlaps.',
          do: (s, o) => fadeRow(o.items[2]),
        },
        {
          say: 'A combinatorial proof counts one set two ways, and a pigeonhole proof is mostly the choice of holes. Next, relations.',
          do: (s, o) => s.all(fadeRow(o.items[3]), fadeRow(o.items[4], 900)),
        },
      ],
    },
  ],
};
