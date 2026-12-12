/** Narration for "AVL deletion" (trees/src/lessons/avl-delete.js). Format: tts/README.md. */
const WALK = 'Deletion walkthroughs';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'What changes is how you pick x, y and z',
          say: `Deletion uses the same restructure operation as insertion. What changes is how you pick x, y and z, and when you stop. There are two twists. First, y is on the other side. Second, the fix can cascade up the tree.`,
        },
        {
          at: 'the key as in a plain BST',
          say: `Step one: remove the key as in a plain BST. If its node has two children, copy in its inorder predecessor, and remove the predecessor's node instead. Step two: walk up from the parent of the node that was physically removed, and update heights as you go.`,
        },
        {
          at: 'if they tie, take the child on the same side as y',
          say: `The first node you meet with balance plus or minus two is z. y is z's TALLER child, which is on the side away from the deletion. x is y's taller child. If y's children tie, take the one on the same side as y. <short pause> Then call restructure on x, and keep walking up from b. More restructures may be needed.`,
        },
      ],
    },
    {
      blocks: [
        { figure: WALK, step: 0, say: `Let's watch a deletion. Here is an AVL tree with its balances shown. We will remove 23.` },
        { figure: WALK, step: 1, say: `First we search, as in any BST. 23 is less than the root, 36, so we go left.` },
        { figure: WALK, step: 2, say: `Next we compare with 11. 23 is bigger, so we go right.` },
        { figure: WALK, step: 3, say: `We found 23. It is a leaf, so it is simply removed. No predecessor is needed here.` },
        { figure: WALK, step: 4, say: `23's node is gone. Now we walk up toward the root and check each balance along the way.` },
        { figure: WALK, step: 5, say: `First stop is 11, the parent of the removed node. Its balance is zero, so it is still balanced. Keep going.` },
        {
          figure: WALK,
          step: 6,
          say: `36 has balance minus two, so it is unbalanced. It is z, the first unbalanced node on the way up. y is 58, z's taller child, on the side away from the deletion. y's children tie, so x is 70, the child on the same side as y. Both are right children: the right-right case.`,
        },
        {
          figure: WALK,
          step: 7,
          say: `Name the three nodes in inorder: a is 36, b is 58, c is 70. The four subtrees below them, left to right, are T one, holding 11, T two, holding 45, T three, which is empty, and T four, holding 84. Dashed boxes are empty subtrees.`,
        },
        {
          figure: WALK,
          step: 8,
          say: `x, y and z lie in a straight line, so b, which is y, is already in the middle. A single left rotation at z lifts 58 to the top. T two, the subtree with 45, switches from y over to z.`,
        },
        {
          figure: WALK,
          step: 9,
          say: `We reached the root, and every node is balanced after one restructure. Try the other two presets as well: one needs a double rotation, and one needs two restructures.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'can never tie. After a deletion they can',
          say: `Now the tie rule. After an insertion, y's children can never tie. After a deletion they can. In the first preset, 58's children, 45 and 70, both have height 2. Picking 70, on the same side as y, gives a straight line and a single rotation, which is always balanced.`,
        },
        {
          at: 'Choosing 45 would give a zig-zag',
          say: `Picking 45 would give a zig-zag. Here its double rotation happens to work out. But in general, it hands c a subtree from x that can be two levels shorter than c's other subtree. So the rule always takes the straight line.`,
        },
        {
          at: 'Why deletions can cascade',
          say: `Why can deletions cascade? An insertion's restructure restores the old height of the subtree. A deletion's restructure may leave a subtree one level SHORTER than before the deletion, and that can unbalance a node further up. That's why deletion keeps walking after a restructure, and can do up to big-Oh of log n of them.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Your turn', 'Remove keys from this tree'],
          say: `Your turn. Remove keys from this tree. Good ones to try: 70, which needs two restructures. Then 15, a right-right case. Then 35, which needs no restructure, and 20, right-right again. The history list shows each restructure.`,
        },
        {
          figure: 'AVL deletion lab',
          say: `Here is the lab. Start by removing 70, and before you press play, predict which node will be z. Then watch for the second restructure further up the tree. You can view each fix as rotations, or as one restructure.`,
        },
        { sel: '.quiz', say: `Then take the checkpoint. Next, we'll look at the running time of AVL operations.` },
      ],
    },
  ],
};
