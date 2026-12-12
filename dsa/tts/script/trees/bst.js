/** Narration for "Binary search trees" (trees/src/lessons/bst.js). Format: tts/README.md. */
const INS = 'Inserting 45';
const SORTED = 'Inserting keys in sorted order';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'stores keys so that for every node',
          say: `A binary search tree, or BST, keeps its keys in order. For every node v, all keys in its left subtree are smaller than v, and all keys in its right subtree are larger. To find a key, start at the root and go left or right at each node, depending on the comparison. <short pause> You only ever walk ONE path down the tree.`,
        },
        {
          at: 'Insertion is the same walk',
          say: `Insertion is the same walk. Search for the key as if it were already there. When you fall off the bottom of the tree, the empty spot you landed in is exactly where the new node belongs, as a leaf.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: INS,
          step: 0,
          say: `Here is a binary search tree with 50 at the root. We will insert 45. The strip at the bottom is the inorder listing, and in a BST it is always sorted.`,
        },
        {
          figure: INS,
          step: 1,
          say: `Start at the root. Compare 45 with 50. 45 is smaller, so everything that belongs with it lies to the left. Go left.`,
        },
        {
          figure: INS,
          step: 2,
          say: `Now compare 45 with 30. This time 45 is larger, so it belongs in the right subtree of 30. Go right.`,
        },
        {
          figure: INS,
          step: 3,
          say: `Next, compare 45 with 40. Larger again, so go right once more. We are getting close to the bottom of the tree.`,
        },
        {
          figure: INS,
          step: 4,
          say: `The right spot under 40 is empty. We fell off the tree, so 45 goes there as a new leaf. Check the strip at the bottom: 45 slots in between 40 and 50, and the inorder listing is still sorted.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Why we need balance', 'Every operation costs one walk from the root'],
          say: `So why do we need balance? Every operation costs one walk from the root, so its time is proportional to the height of the tree. With a bad insertion order, that height can grow all the way to n.`,
        },
        {
          figure: SORTED,
          step: 0,
          say: `Let's see the bad case. We insert keys in sorted order, starting with 10. It becomes the root of an empty tree.`,
        },
        {
          figure: SORTED,
          step: 1,
          say: `Insert 20. It is larger than everything so far, so the walk goes right from 10, and 20 becomes its right child.`,
        },
        {
          figure: SORTED,
          step: 2,
          say: `Insert 30. Again larger than every key already in the tree, so it goes right, and right again. The tree only grows on one side.`,
        },
        {
          figure: SORTED,
          step: 3,
          say: `Insert 40. Same story: it always goes right, and it hangs below 30. Notice there are no left children anywhere.`,
        },
        {
          figure: SORTED,
          step: 4,
          say: `Insert 50. It walks past every node to reach the bottom, and becomes the right child of 40.`,
        },
        {
          figure: SORTED,
          step: 5,
          say: `Five keys, height 5. This so-called tree is really a linked list: searching for 50 visits every node. In general, inserting n sorted keys gives height n, so search, insert and delete all become big-Oh of n.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'adds a rule that keeps the height',
          say: `The fix is a balanced search tree. It adds a rule that keeps the height big-Oh of log n, and repairs the tree after each insert or delete. AVL trees do the repair with rotations, which reshape the tree without breaking the BST order. Red-black trees use the same rotations with a different rule.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next chapter, we look closely at height and balance.`,
        },
      ],
    },
  ],
};
