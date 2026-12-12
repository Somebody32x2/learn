/** Narration for "The recursion tree" (master/src/lessons/recursion-tree.js). Format: tts/README.md. */
const TREE = 'Unrolling T(n) = aT(n/b) + f(n)';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Run a divide-and-conquer algorithm on an input of size n',
          say: `Run a divide-and-conquer algorithm on an input of size n, and record every call. The first call, the root, makes a calls on inputs of size n over b. Each of those makes a calls on inputs of size n over b squared, and so on, until the inputs have size one. That picture is the recursion tree. T of n is the total work of all its nodes, where each node does f of its own size.`,
        },
        {
          at: 'Step through it. Each step adds one level',
          say: `Let's step through it. Each step adds one level, and writes down what that whole level costs.`,
        },
        {
          figure: TREE,
          step: 0,
          say: `Level zero. The root is one call on the whole input, size n. Outside its recursive calls, it does f of n work, which here is just n. The figure uses n equals 8, that's two cubed. The bar on the right shows each level's total for that n.`,
        },
        {
          figure: TREE,
          step: 1,
          say: `Level one. There are two calls, each on size n over two, and each doing f of n over two work. Together, two times n over two is n. For n equals 8, that's 8 again.`,
        },
        {
          figure: TREE,
          step: 2,
          say: `Level two. Now four calls, each on size n over four. Together, four times n over four: n once more, so 8 for our example.`,
        },
        {
          figure: TREE,
          step: 3,
          say: `The leaves. After log base two of n levels, that's 3 levels here, the subproblems have size one. There are a to the log base b of n of them, which equals n to the log base b of a. Here that's just n: 8 leaves, each costing T of one.`,
        },
        {
          figure: TREE,
          step: 4,
          say: `Every level costs the same, and there are about log n levels. From one level to the next, the cost is multiplied by a over b to the p, which is two over two, so one. That's case two: T of n is Theta of n log n. <short pause> Now switch the recurrence to four T of n over two, plus n, and watch the bars grow toward the leaves.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Counting level by level',
          say: `Now let's count the tree in general, level by level.`,
        },
        {
          at: 'is the root: one call of size n',
          say: `Level zero is the root: one call of size n, costing f of n. Level i has a to the i nodes, because every node has a children. Each node has size n over b to the i, because every step divides the size by b. So level i costs a to the i, times f of n over b to the i.`,
        },
        {
          at: 'reaches 1 when i',
          say: `The depth: the size, n over b to the i, reaches one when i equals log base b of n. So the levels run from zero up to log base b of n. The leaves are the calls on that last level, a to the log base b of n of them. Each costs T of one, a constant.`,
        },
        {
          at: 'is an awkward expression, with n in the exponent',
          say: `But a to the log base b of n is an awkward expression, with n in the exponent. We can rewrite it with n in the base, which is much easier to compare with f of n. The chain on the page ends at n to the log base b of a.`,
        },
        {
          at: 'Write a as a power of b',
          say: `It takes three moves. First, write a as b to the log base b of a; that's exactly what log base b of a means. Second, a power of a power multiplies the exponents, and multiplication doesn't care about order, so swap the two logs. Third, group the other way: b to the log base b of n is just n. What's left is n to the log base b of a.`,
        },
        {
          at: 'For example, 8T(n/2)',
          say: `For example, take eight T of n over two, plus something, with n equals 16. The tree has log base two of 16, that's 4 levels of splitting, so 8 to the 4th, or 4096 leaves. And indeed, n to the log base two of 8 is 16 cubed, also 4096.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'n^(log_b a) is the number of leaves',
          say: `This is the key fact. The number of leaves in the recursion tree is n to the log base b of a. It's the quantity every case of the master theorem compares f of n against: f of n is the work at the root, and n to the log base b of a is the work at the leaves.`,
        },
        {
          at: 'Adding up all the levels gives T(n) exactly',
          say: `Adding up all the levels gives T of n exactly, as a sum. It's the sum, for i from zero up to log base b of n, minus one, of a to the i times f of n over b to the i. <short pause> Plus Theta of n to the log base b of a, for the leaves.`,
        },
        {
          at: 'The first part is the work of the internal levels',
          say: `The first part is the work of the internal levels, and the second part is the leaves. The master theorem is a shortcut for this sum: it tells you which of its terms dominate.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The four algorithms as trees',
          say: `Finally, the four algorithms from the previous chapter, seen as trees.`,
        },
        {
          at: 'The same counting for the algorithms from the previous chapter',
          say: `We apply the same counting. All four have b equals two, so all four trees have depth log base two of n. What differs is how fast they branch.`,
        },
        {
          at: 'Karatsuba',
          say: `Binary search makes one call per level, so its tree has just one leaf. Merge sort makes two to the i calls on level i, and has n leaves. Karatsuba branches three ways, giving n to the log base two of 3 leaves, about n to the 1.585. And Strassen branches seven ways: n to the log base two of 7, about n to the 2.807.`,
        },
        {
          at: 'The tree does not have n leaves',
          say: `A common mistake: the tree does NOT have n leaves. It has n to the log base b of a, which equals n only when a equals b, as in merge sort. Binary search's tree is a single path with one leaf. Strassen's has about n to the 2.807 leaves, far more than n.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. Next, in "Root, levels, or leaves", we'll see which part of the tree dominates.`,
        },
      ],
    },
  ],
};
