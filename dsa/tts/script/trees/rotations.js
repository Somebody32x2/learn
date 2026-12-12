/** Narration for "Rotations" (trees/src/lessons/rotations.js). Format: tts/README.md. */
const ROT = 'A single rotation';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'takes a node and its child and swaps who is on top',
          say: `Every balanced tree is built from one small move: the rotation. A rotation takes a node and its child, and swaps who is on top. The child moves up one level, and the parent moves down one level. Exactly one subtree changes hands along the way, so that the binary search tree order still holds.`,
        },
        {
          at: 'ride along untouched',
          say: `In the next figure, a and b are single nodes, and a is less than b. T one, T two and T three are whole subtrees, drawn as triangles. They ride along untouched, and each one keeps its color, so you can follow where it goes.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: ROT,
          step: 0,
          say: `Here is the tree before the move. We will do a right rotation at b. That means b's left child, a, comes up, and b goes down to the right.`,
        },
        {
          figure: ROT,
          step: 1,
          say: `And after. Now a is on top. T two sits between a and b in inorder, so it is the one subtree that changes parent, from a to b. The flashing links are the only pointers that changed: just three of them. The inorder strip did not change at all. Switch the figure to left rotation and watch the mirror image.`,
        },
        {
          at: 'simply moves to the one place that keeps it between them',
          say: `Why is this safe? In inorder, everything reads T one, a, T two, b, T three, both before and after. T one is still left of a, and T three is still right of b. T two holds the keys between a and b, and it simply moves to the one place that keeps it between them. <short pause> Order preserved means the tree is still a valid BST.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Books name rotations two ways',
          say: `One warning about names. Books describe rotations in two ways: by the node that goes DOWN and the direction it goes, or by the node that comes up. Both names describe the same operation.`,
        },
        {
          at: 'b goes down-right',
          say: `The table lines them up. When b's left child a comes up, that's a right rotation at b, since b goes down and to the right. The other naming calls it rotate a, or rotate a over b. In the mirror case, a's right child b comes up: that's a left rotation at a, or rotate b over a.`,
        },
        {
          at: 'In the restructure chapter',
          say: `Keep this in mind for the restructure chapter. There, a right rotation at z and rotate y will mean the same thing, whenever y is z's left child.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: 'Rotation sandbox',
          say: `Now try it on real keys. This tree has 50 at the root, with 30 and 70 below it. Click any node except the root, and it rotates above its parent. First, try to make 35 the root. Then make the tree as tall as you can, and as short as you can. You can turn on heights to check. Notice that the inorder strip never changes.`,
        },
        {
          sel: '.quiz',
          say: `When you're ready, take the checkpoint. Next up, the trinode restructure, built from these rotations.`,
        },
      ],
    },
  ],
};
