/** Narration for "Running time" (trees/src/lessons/running-time.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'Every tree operation in this course walks along one path',
          say: `Every tree operation in this course walks along one path between the root and a leaf. It does a constant amount of work at each node. So its cost is big-Oh of h, where h is the height. <short pause> That is the whole point of an AVL tree: keep h small.`,
        },
        {
          at: 'one root-to-leaf path, at most h nodes',
          say: `This table compares a plain BST with an AVL tree, worst case. Updating one height, a single rotation, and restructure of x are all big-Oh of one. Search, insertion and deletion are big-Oh of n in a plain BST, but big-Oh of log n in an AVL tree. Building from n keys costs big-Oh of n squared in a plain BST, and n log n in an AVL tree.`,
        },
        {
          at: 'a deletion may do one per level',
          say: `Here is the short version. A rotation and restructure of x are big-Oh of one. Search, insertion and deletion are big-Oh of log n. An insertion does at most one restructure. A deletion may do one per level, so log n of them. That is STILL big-Oh of log n time.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A plain BST can be as tall as n',
          say: `Height decides everything. A plain BST can be as tall as n: insert keys in sorted order and you get a chain. An AVL tree is always shorter than two log base two of n, plus two. The exact worst case, from N of h equals one, plus N of h minus one, plus N of h minus two, is about 1.44 times log base two of n.`,
        },
        {
          at: 'Shortest possible tree',
          say: `The table puts these side by side. With 10 keys, the shortest tree has height 4, the tallest AVL tree 4, and a plain BST up to 10. With a thousand keys: 10, 14, and a thousand. With a billion keys, the shortest tree is 30, the tallest AVL tree only 42, and a plain BST could reach a billion.`,
        },
        {
          figure: 'Keys 1 to 7, inserted in sorted order',
          say: `Here are keys 1 to 7, inserted in sorted order. In the plain BST, each new key is the largest so far, so it goes right every time. Height 7, equal to n, and finding 7 visits every node. Now switch to the AVL tree: the same seven inserts, with restructures along the way, give height 3.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A rotation looks like it moves a lot of tree',
          say: `A rotation looks like it moves a lot of tree, but it only touches two nodes. For a right rotation at b, with left child a: b's parent now points to a, a's right link points to b, and b's left link points to T2. Then recompute b's height, then a's, since b is now below a. Three links and two heights, no matter how big the tree is.`,
        },
        {
          at: 'is at most two rotations',
          say: `restructure of x is at most two rotations: a single one for left-left and right-right, a double one for left-right and right-left. Done as one trinode step, it puts b in z's spot, a and c under b, and T1 to T4 under a and c. That's seven links, then the heights of a, c and b. Either way, big-Oh of one.`,
        },
        {
          at: 'The constant bound assumes each node stores its height',
          say: `A warning: this constant bound assumes each node STORES its height. A height is recomputed as one plus the larger of the two children's stored heights. If you instead computed height by recursing through the subtree, that costs the size of the subtree, big-Oh of n at the root. Every rotation and every update would become big-Oh of n.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'from the root to the empty spot where the key belongs',
          say: `Insertion has four steps. Walk down from the root to the empty spot: big-Oh of h, which is log n. Attach the new leaf: constant. Walk back up, updating each height and checking each balance factor: constant per node, log n in all. Then at most one restructure, constant time. After it, b's subtree is as tall as z's was before the insert, so the walk can stop there.`,
        },
        {
          at: 'O(log n) + O(1) + O(log n) + O(1)',
          say: `Add them up: log n, plus one, plus log n, plus one. The total is big-Oh of log n.`,
        },
        {
          at: 'keep going to the inorder predecessor',
          say: `Deletion. Walk down to the key, big-Oh of log n. If its node has two children, keep going to the inorder predecessor, the rightmost node of the left subtree. That's still one downward path. Unlink the node, which has at most one child: constant. Walk up to the root, updating heights and checking balance: log n. Each restructure is constant, at most one per node on the path.`,
        },
        {
          at: 'Several restructures make a deletion slower by a constant factor',
          say: `So deletion is big-Oh of log n in total. Several restructures make it slower by a constant factor, not by an extra log.`,
        },
        {
          at: 'Two different questions get asked',
          say: `Watch out for two different exam questions. How MANY restructures? Insertion: at most one. Deletion: big-Oh of log n. How much time? Both are big-Oh of log n. The restructures in a deletion all sit on the path the walk already visits, so they never cost more than the walk itself.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'each with a key, two child links, a parent link',
          say: `Finally, space. An AVL tree stores n nodes, each with a key, two child links, a parent link and a height: big-Oh of n space. Insertion and deletion need only constant extra space when they walk up using parent links. A recursive version uses big-Oh of log n stack, one frame per level.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, the restructure drills give you practice on the trinode step.`,
        },
      ],
    },
  ],
};
