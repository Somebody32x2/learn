/** Narration for "The three cases" (master/src/lessons/three-cases.js). Format: tts/README.md. */
const EX = 'One worked example per case';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'The recursion tree showed three outcomes',
          say: `The recursion tree showed three possible outcomes. The leaves do most of the work, every level does the same work, or the root does most of the work. The master theorem turns that picture into a test you can run on f of n alone. Here is the standard statement, exactly as you should be able to write it on the exam.`,
        },
        {
          at: ['Proposition 13.1.22 (the master', 'aT(n/b) + f(n), constants a'],
          say: `This is Proposition thirteen point one point twenty-two, the master theorem. It covers recurrences of the form T of n equals a T of n over b, plus f of n. Here a is a constant at least one, and b is a constant greater than one. Then come three cases.`,
        },
        {
          at: 'if f(n) is O(n',
          say: `Case one. If f of n is big-Oh of n to the power, log base b of a, minus epsilon, for some constant epsilon greater than zero, then T of n is Theta of n to the log base b of a.`,
        },
        {
          at: 'for a fixed nonnegative integer k',
          say: `Case two. If f of n is Theta of n to the log base b of a, times log to the k of n, for a fixed nonnegative integer k, then T of n is Theta of n to the log base b of a, times log to the k plus one of n.`,
        },
        {
          at: 'c is a constant below 1',
          say: `Case three. If f of n is Big-Omega of n to the power, log base b of a, plus epsilon, for some constant epsilon greater than zero, and if a times f of n over b is at most c times f of n, then T of n is Theta of f of n. Here c is a constant below one, and that inequality only has to hold for large n.`,
        },
        {
          at: 'In all three cases you compare the same two functions',
          say: `In all three cases you compare the same two functions. f of n is the work at the root. n to the log base b of a is the number of leaves: a children per node, log base b of n levels, and a to the log base b of n equals n to the log base b of a. Call that the WATERSHED. The cases differ only in how f of n compares with it.`,
        },
        {
          at: 'a tie: every level costs about the same',
          say: `The table sums it up. In case one, f of n is polynomially smaller than the watershed, so the leaves win, and T of n is Theta of the watershed. In case two, they are the same up to a log to the k factor: a tie, every level costs about the same, and you get one extra log. In case three, f of n is polynomially larger and regular, so the root wins, and T of n is Theta of f of n.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'says f(n) is smaller than the watershed by a factor of',
          say: `Case one first. The condition says f of n is smaller than the watershed by a factor of n to the epsilon, for some fixed epsilon greater than zero. Epsilon can be tiny, 0.01 is fine, but it has to be a power of n. That's what polynomially smaller means. A log factor is not enough: n over log n is smaller than n, but log n grows slower than every n to the epsilon. That recurrence falls between the cases, as the next chapter shows.`,
        },
        {
          at: 'With a polynomial gap, the level costs grow geometrically',
          say: `With a polynomial gap, the level costs grow geometrically from the root down to the leaves. So the bottom level, the leaves, decides the total: T of n is Theta of n to the log base b of a. For example, T of n equals 8 T of n over 2, plus n squared. The watershed is n cubed, and n squared is n cubed divided by n to the first power, so epsilon is one.`,
        },
        {
          at: 'has the same polynomial part as the watershed',
          say: `Case two. Here f of n has the same polynomial part as the watershed, possibly with some extra logs: the watershed times log to the k of n. Then every level of the tree costs about the same, about f of n, and there are about log base b of n levels. Multiplying by the number of levels adds one log. <short pause> Log to the k in, log to the k plus one out.`,
        },
        {
          at: 'is the plain tie, the one you see most',
          say: `k equals zero is the plain tie, the one you'll see most. If f of n is Theta of the watershed, T of n is the watershed times log n. Merge sort, 2 T of n over 2, plus n, is this case: Theta of n log n. With k equals one, 2 T of n over 2, plus n log n, gives Theta of n log squared n. And k must be a nonnegative integer: dividing by logs is not covered.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'is the mirror of case 1',
          say: `Case three is the mirror of case one. f of n is polynomially larger than the watershed, by at least a factor of n to the epsilon. But case three asks for one more thing: the regularity condition. a times f of n over b must be at most c times f of n, for some constant c less than one, and all large n.`,
        },
        {
          at: 'Read it level by level',
          say: `Read it level by level. f of n is the work at the root, and a times f of n over b is the total work of the level below: a children, each doing f of n over b. So the level below costs at most a constant fraction c of this level. The level costs shrink geometrically: f of n, c f of n, c squared f of n, and so on. Their sum is at most f of n over one minus c. The root wins.`,
        },
        {
          at: 'One comparison decides everything',
          say: `So one comparison decides everything. Compare f of n with n to the log base b of a. Smaller by n to the epsilon: the leaves win, and T of n is Theta of the watershed. Equal up to log to the k: add one log. Larger by n to the epsilon, and regular: the root wins, and T of n is Theta of f of n.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Each example below goes through the same steps',
          say: `Each worked example follows the same steps. Read off a, b and f of n. Compute log base b of a. Compare, pick the case, check regularity if it's case three, and conclude. Switch between the cases and watch where the level costs pile up.`,
        },
        {
          figure: EX,
          step: 0,
          say: `We start with case one: T of n equals 8 T of n over 2, plus n squared, with n equal to 16. Each bar is the total work of one level. Level zero, the root, costs n squared, which is 256.`,
        },
        { figure: EX, step: 1, say: `Level one has 8 subproblems of size n over 2. Together they cost 2 n squared: 512.` },
        { figure: EX, step: 2, say: `Level two has 64 subproblems of size n over 4. That's 4 n squared, or 1024.` },
        { figure: EX, step: 3, say: `Level three has 512 subproblems of size n over 8. That's 8 n squared, or 2048.` },
        { figure: EX, step: 4, say: `And the leaves: n cubed of them, which is 4096 for n equal to 16.` },
        {
          figure: EX,
          step: 5,
          say: `The bars grow toward the leaves, so the n cubed leaves outweigh everything above them. From one level to the next, the cost is multiplied by a over b to the p, 8 over 4, which is 2. Case one: T of n is Theta of n cubed. Now switch to Case 2 and Case 3, and see where the cost piles up there. The steps under the figure are the same ones the walkthrough drill asks for.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Classic mistakes',
          say: `Watch for three classic mistakes. One: comparing f of n with n to the log base a of b, the log upside down. Two: calling 2 T of n over 2, plus n log n, case three because n log n is bigger than n. It's bigger only by a log, so it's case two with k equals one. Three: in case two, forgetting the extra log in the answer.`,
        },
        {
          figure: 'Lab: the case 2 log rule',
          say: `In this lab, the recurrence solver reads a, b and f of n, and names the case. Left: the cost of each level. Right: T of n divided by the answer, which levels off when the Theta is right. Step through the examples, then your turn: keep a at 8 and b at 2, and change f of n so T of n becomes Theta of n cubed log squared n. Hint: which k gives log squared?`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. Next up, the fine print: what to do when a recurrence falls between the cases.`,
        },
      ],
    },
  ],
};
