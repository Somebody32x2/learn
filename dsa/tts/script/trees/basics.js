/** Narration for "Binary trees" (trees/src/lessons/basics.js). Format: tts/README.md. */
const ANATOMY = 'Anatomy of a binary tree';
const INORDER = 'Inorder, step by step';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'when the children of each node come in a fixed order',
          say: `This chapter is about vocabulary. A tree is ordered when each node's children come in a fixed order: first, second, and so on. A binary tree is an ordered tree where each node has at most two children, a left child and a right child, with left before right. Every node except the root has exactly one parent. Trees with any number of children come in the next chapter.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: ANATOMY,
          step: 0,
          say: `Let's name the parts of this tree. The root, 50, is the one node with no parent. Every other node hangs below exactly one parent.`,
        },
        {
          figure: ANATOMY,
          step: 1,
          say: `30 is the parent of 20 and 40. They are its left child and its right child, and they are siblings of each other. No node ever has more than two children.`,
        },
        {
          figure: ANATOMY,
          step: 2,
          say: `A leaf is a node with no children. Here the leaves are 20, 35, 60 and 80. Every other node, the ones that do have children, is called an internal node.`,
        },
        {
          figure: ANATOMY,
          step: 3,
          say: `Every node is the root of its own subtree: the node itself plus all of its descendants. Highlighted is the subtree rooted at 30. <short pause> The ancestors of 35 are 35 itself, 40, 30 and 50. Leave out 35, and you get its proper ancestors.`,
        },
        {
          figure: ANATOMY,
          step: 4,
          say: `The depth of a node counts the edges from the root down to it. The root, 50, has depth zero. 30 has depth 1, and 35, three edges down, has depth 3.`,
        },
        {
          figure: ANATOMY,
          step: 5,
          say: `Height goes the other way. A node's height is the number of edges on the longest path from it down to a leaf, so a leaf has height zero. The tree's height is the root's height: 3, along 50, 30, 40, 35. That's also the largest depth in the tree.`,
        },
        {
          figure: ANATOMY,
          step: 6,
          say: `Search trees draw every missing child as an empty spot, called an external node, shown dashed. Now all 8 keys are internal, and the 9 empty spots are the leaves, with height zero. A key with nothing below it gets height 1, and the tree's height becomes 4. That's the h you'll see in every search-tree figure from now on. Differences of heights, which is all balance cares about, come out the same.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'when every node has either zero or two children',
          say: `A binary tree is proper, some books say full, when every node has either zero or two children, never exactly one. Expression trees are proper, because every operator takes two operands. And hanging an empty spot under every missing child, like the last step of the figure, turns any binary tree into a proper one.`,
        },
        {
          at: 'because each level at most doubles the one above it',
          say: `A few counting facts. Depth d holds at most 2 to the d nodes, since each level at most doubles the one above. So a tree of height h has at least h plus one nodes, and at most two raised to the quantity h plus one, minus one. Its height is at least log base two of the quantity n plus one, minus one, and at most n minus one. <short pause> In a nonempty proper binary tree, leaves outnumber internal nodes by exactly one: n keys with their empty spots give n internal nodes and n plus one leaves.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'There are several ways to visit every node',
          say: `There are several ways to visit every node of a tree. The one that matters for search trees is inorder: everything in the left subtree first, then the node itself, then everything in the right subtree.`,
        },
        {
          figure: INORDER,
          step: 0,
          say: `Here is inorder as a recursive rule. To do inorder of v: do inorder of v's left subtree, then visit v, then do inorder of v's right subtree. Left, node, right.`,
        },
        {
          figure: INORDER,
          step: 1,
          say: `From the root, 50, we keep going left: to 30, then to 20. 20 has no left subtree, so it is visited first. So far, just 20.`,
        },
        {
          figure: INORDER,
          step: 2,
          say: `20 has no right subtree either, so the left side of 30 is finished. Now visit 30 itself. So far: 20, 30.`,
        },
        {
          figure: INORDER,
          step: 3,
          say: `Next comes 30's right subtree, rooted at 40. Its left subtree goes first, and that's just 35. Visit 35. So far: 20, 30, 35.`,
        },
        {
          figure: INORDER,
          step: 4,
          say: `With 35 done, visit 40, the root of that subtree. 40 has no right child, so we're finished there. So far: 20, 30, 35, 40.`,
        },
        {
          figure: INORDER,
          step: 5,
          say: `That completes the entire left subtree of the root. Now, and only now, visit the root, 50. So far: 20, 30, 35, 40, 50.`,
        },
        {
          figure: INORDER,
          step: 6,
          say: `On to the root's right subtree, rooted at 70. Left first, as always: visit 60. So far: 20, 30, 35, 40, 50, 60.`,
        },
        {
          figure: INORDER,
          step: 7,
          say: `60 has no children, so we come back up and visit 70 itself. So far: 20, 30, 35, 40, 50, 60, 70.`,
        },
        {
          figure: INORDER,
          step: 8,
          say: `Last comes 70's right child, 80. Visit 80. That makes all eight keys: 20, 30, 35, 40, 50, 60, 70, 80.`,
        },
        {
          figure: INORDER,
          step: 9,
          say: `Done. Now look at the strip at the bottom of the figure. It's the same list, in the same order, because every node is drawn in its own column, in inorder.`,
        },
        {
          at: 'Every diagram on this site puts each node in its own column',
          say: `That's a habit worth keeping. Every diagram on this site puts each node in its own column, left to right in inorder. So reading a tree left to right IS the inorder traversal. When we reach rotations, watch the columns: nodes move up and down, never sideways. That's the whole reason rotations are safe.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next up: general trees, with any number of children, and more ways to traverse them.`,
        },
      ],
    },
  ],
};
