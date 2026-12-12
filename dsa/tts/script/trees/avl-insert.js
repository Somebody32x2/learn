/** Narration for "AVL insertion" (trees/src/lessons/avl-insert.js). Format: tts/README.md. */
const WALK = 'Insertion walkthroughs';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'is a BST insertion followed by a repair walk',
          say: `Inserting into an AVL tree comes in two parts. First, an ordinary BST insertion. Then a repair walk back up the tree, to fix any balance the new key broke.`,
        },
        {
          at: 'exactly as in a plain BST',
          say: `Here are the steps. Insert the key as a new leaf, exactly as in a plain BST. Then walk up from the new node's parent toward the root, updating heights. Stop at the first node whose balance is plus or minus two. That node is z. <short pause> Its taller child is y, and y's taller child is x. They are simply the next two nodes on the path down to the new node. Call restructure of x, and you are done. One restructure fixes the whole tree.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: WALK,
          step: 0,
          say: `Let's watch this on real keys, starting with the left-left case. 30 and 20 are already in the tree. Now we insert 10.`,
        },
        { figure: WALK, step: 1, say: `First, the BST search. Compare 10 with the root, 30. It's smaller, so go left.` },
        { figure: WALK, step: 2, say: `Next, compare 10 with 20. Smaller again, so go left.` },
        { figure: WALK, step: 3, say: `The left spot under 20 is empty, so 10 goes there as a new leaf. The BST part is finished.` },
        {
          figure: WALK,
          step: 4,
          say: `Now the repair walk. Start at the new node's parent, 20. Its balance is plus one, so it is still balanced. Keep going up.`,
        },
        {
          figure: WALK,
          step: 5,
          say: `30 has balance plus two. It's unbalanced, and it is the first unbalanced node on the way up, so it is z. Its taller child, 20, is y. And y's taller child, 10, is x. Both lie on the path down to the new node. y is a left child and x is a left child, so this is the left-left case.`,
        },
        {
          figure: WALK,
          step: 6,
          say: `Now rename x, y, and z by their inorder order. a is 10, b is 20, and c is 30. The four subtrees hanging below them, left to right, are T one through T four. Here all four are empty, and the dashed boxes show them.`,
        },
        {
          figure: WALK,
          step: 7,
          say: `x, y, and z lie in a straight line, so b, which is y, is already in the middle. A single right rotation at z lifts y to the top. T three switches from y over to z.`,
        },
        {
          figure: WALK,
          step: 8,
          say: `Done. One restructure always fixes an insertion. b's subtree is exactly as tall as z's subtree was before the insert, so no ancestor's height changes. <short pause> Now pick the other examples above the figure: right-right, left-right, and right-left. Each three-key example is the smallest tree for its case. Then try the sample tree with 49.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Why one restructure is enough',
          say: `Why is one restructure enough? Before the insertion, z's subtree had height h plus two. The insertion pushed it to h plus three, and that is what made z unbalanced. After restructure of x, b's subtree has height h plus two AGAIN. To everything above it, it's as if nothing happened, so no ancestor can be unbalanced.`,
        },
        {
          at: 'Your turn',
          say: `Your turn. This is the tree from the start of the chapter, and now you drive.`,
        },
        {
          at: 'Insert keys and step through what happens',
          say: `Insert keys and step through what happens. Use a fresh tree for each one, and press Reset in between. Good keys to try are 49, which is left-right, 27, which is right-right, and 15, which is right-left. Then insert 38, followed by 39. The history list names the case each time.`,
        },
        {
          figure: 'AVL insertion lab',
          say: `Here is the lab. Type a key and press Insert, or remove one. You can view the fix as rotations or as one restructure. Start with 49. Before you step, find z, y, and x yourself.`,
        },
        {
          sel: '.quiz',
          say: `Then take the checkpoint. Next up is AVL deletion, where one restructure is not always enough.`,
        },
      ],
    },
  ],
};
