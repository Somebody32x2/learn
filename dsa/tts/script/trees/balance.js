/** Narration for "Height and balance" (trees/src/lessons/balance.js). Format: tts/README.md. */
const BREAK = 'Inserting 49 into an AVL tree';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'is a binary search tree with one extra rule',
          say: `An AVL tree is a binary search tree with one extra rule, called the height-balance property. For EVERY node, the heights of its two children differ by at most one. That single rule is all an AVL tree keeps, and this chapter shows what it buys us and how an insertion can break it.`,
        },
        {
          at: 'It helps to put a number on each node',
          say: `It helps to put a number on each node, its balance factor. That's the height of its left child minus the height of its right child. An AVL tree is a BST in which every balance factor is minus one, zero, or plus one. A positive balance means the node is left-heavy. A negative balance means it is right-heavy.`,
        },
        {
          figure: 'An AVL tree with heights and balance factors',
          say: `Here is an AVL tree with both numbers shown. The upper right of each node is its balance factor, and the lower right is its height. Check a few by hand. 70 has a left child of height 2 and a right child of height 1, so its balance is plus one. The root, 36, has height 4 and balance minus one. Try switching the toggles off and working them out yourself.`,
        },
        {
          at: 'Why this rule keeps trees short',
          say: `Why does this rule keep trees short? Let N of h be the fewest nodes an AVL tree of height h can have. Its root has one subtree of height h minus one and, at worst, one of height h minus two. So N of h equals one, plus N of h minus one, plus N of h minus two. <short pause> That grows like the Fibonacci numbers, at least doubling every two levels.`,
        },
        {
          at: 'That grows like the Fibonacci numbers',
          say: `From that doubling, N of h is greater than two raised to the power of h over two minus one, where the minus one is part of the exponent. Turn it around, and the height h is less than two log base two of n, plus two. So the height is big-Oh of log n, and searching an AVL tree is big-Oh of log n too.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Insert a key the ordinary BST way',
          say: `So how does an insertion break the rule? Insert a key the ordinary BST way, and some heights grow by one. If a node was already leaning one way, with balance plus one or minus one, and the new node lands on its heavy side, its balance becomes plus two or minus two.`,
        },
        {
          figure: BREAK,
          step: 0,
          say: `Here is an AVL tree with its balance factors showing. Every one of them is minus one, zero, or plus one, so the rule holds everywhere. Now let's insert 49 and watch what happens.`,
        },
        {
          figure: BREAK,
          step: 1,
          say: `The insertion starts at the root, 36, exactly like an ordinary BST insertion. 49 is larger than 36, so the search goes right.`,
        },
        {
          figure: BREAK,
          step: 2,
          say: `Next we compare 49 with 70. This time 49 is smaller than 70, so the search continues down to the left.`,
        },
        {
          figure: BREAK,
          step: 3,
          say: `Now compare 49 with 45. 49 is larger, so we go right again, heading deeper into the tree.`,
        },
        {
          figure: BREAK,
          step: 4,
          say: `Compare 49 with 58. 49 is smaller than 58, so the search goes left one more time.`,
        },
        {
          figure: BREAK,
          step: 5,
          say: `The left spot under 58 is empty, so 49 goes there as a new leaf. The tree is still a valid binary search tree. Now we check the balance on the way back up.`,
        },
        {
          figure: BREAK,
          step: 6,
          say: `Walking up toward the root, the first node is 58. It now has balance plus one, leaning left toward 49, but that is still allowed.`,
        },
        {
          figure: BREAK,
          step: 7,
          say: `Next up is 45. Its balance is minus one, so it leans right, but it is still within the rule. Still balanced.`,
        },
        {
          figure: BREAK,
          step: 8,
          say: `But 70 now has balance plus two: its left side is two levels taller than its right. The tree is no longer an AVL tree. <short pause> Notice where the damage is. Only nodes on the path from 49 back up to the root changed height, so only they can become unbalanced. The first such node on the way up is called z.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Balance only breaks along the path from the changed spot',
          say: `Here is what to remember. Balance only breaks along the path from the changed spot to the root, and it breaks by exactly two. The next two chapters are about the local surgery that fixes a node with balance plus or minus two: rotations, packaged as restructure of x.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. After that, the next chapter introduces rotations.`,
        },
      ],
    },
  ],
};
