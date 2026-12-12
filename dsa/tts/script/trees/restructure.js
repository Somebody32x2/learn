/** Narration for "Trinode restructure" (trees/src/lessons/restructure.js). Format: tts/README.md. */
const CASE = 'restructure(x), one case at a time';
const REAL = 'On real keys: inserting 49';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'It works on three nodes and the four subtrees hanging off them',
          say: `Sometimes an update leaves a node with a balance of plus or minus two. An AVL tree repairs it with a single operation, restructure of x, also called a trinode restructuring. It works on three nodes and the four subtrees hanging off them. First you name the three nodes by their family relationship. Then you rename them by their key order.`,
        },
        {
          at: 'the first unbalanced node you meet walking up',
          say: `By family, the three nodes are z, y and x. z is the first unbalanced node you meet when you walk up from the change. y is z's child with the greater height. x is y's child with the greater height, so x is a grandchild of z.`,
        },
        {
          at: 'sorted by key: a is the smallest',
          say: `By inorder, the same three nodes get new names. Sort x, y and z by key: a is the smallest, b is the middle, and c is the largest. The four subtrees of x, y and z that are not rooted at one of those three nodes are called T one to T four, listed from left to right.`,
        },
        {
          at: 'Then the rule is always the same',
          say: `Then the rule is ALWAYS the same. b goes on top, with a as its left child and c as its right child. T one and T two hang under a, and T three and T four hang under c. It is the most balanced way to arrange three nodes and four subtrees while keeping their left-to-right order.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: CASE,
          step: 0,
          say: `Here is one case at a time, starting with left-right. z is unbalanced: its left side is two levels taller, so its balance is plus two. y is z's taller child, and x is y's taller child. y is a left child and x is a right child. That makes this the left-right case.`,
        },
        {
          figure: CASE,
          step: 1,
          say: `Now rename x, y and z by their inorder position. a is leftmost, b is in the middle, and c is rightmost. Here, b is x. The four subtrees from left to right are T one to T four. The strip at the bottom reads T one, a, T two, b, T three, c, T four. That order will never change.`,
        },
        {
          figure: CASE,
          step: 2,
          say: `This shape is a zig-zag, so b, which is x, sits at the bottom and must rise two levels. Rotation one is a left rotation at y. It lifts x above y, and T two moves from x over to y. Now z, x and y form a straight line: the left-left shape.`,
        },
        {
          figure: CASE,
          step: 3,
          say: `Rotation two is a right rotation at z. It lifts x above z, and T three moves from x over to z. So two single rotations make up one double rotation.`,
        },
        {
          figure: CASE,
          step: 4,
          say: `Balanced. b is on top, with a and c below it, and T one to T four hang in order. Every balance factor is zero or plus or minus one. The subtree's height is h plus two, the same as z's height before the insertion. <short pause> The triangles are whole subtrees, labeled with their heights. Try every case in both modes, and watch the inorder strip stay put.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'can be arranged in four ways, named by the path',
          say: `x, y and z can be arranged in four ways. Each one is named by the path from z down to x: left-left, left-right, right-right and right-left. They look different, but they all end in the same place.`,
        },
        {
          figure: 'Four shapes, one answer',
          say: `Here are all four shapes side by side. Left-left and right-right are single rotations, where b is y. Left-right and right-left are double rotations, where b is x. Press Restructure all four. Every case ends in the same tree: b on top, a and c as its children, and T one to T four in order. The only difference is which node gets to be b.`,
        },
        {
          at: 'the shape tells you how many',
          say: `If you do the restructure with rotations, the shape tells you how many you need. The goal is to get b to the top. In a straight line, b is y, which is already one level below z, so one rotation does it. In a zig-zag, b is x, two levels below z. That takes two rotations: first at y, which straightens the zig-zag, and then at z.`,
        },
        {
          at: 'single: right rotation at z',
          say: `The table sums it up. In left-left, the inorder is x, y, z, and the fix is one right rotation at z. Right-right is the mirror: z, y, x, with one left rotation at z. In left-right, the inorder is y, x, z, and the fix is a left rotation at y, then a right rotation at z. Right-left is z, x, y: a right rotation at y, then a left rotation at z.`,
        },
        {
          at: 'A double rotation is not a new operation',
          say: `A double rotation is not a new operation. It is two single rotations, and both of them lift x: first above y, then above z. Written as rotations, that is rotate x, twice. A single rotation is rotate y, once. Either way, you get exactly the tree that restructure builds in one step.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Replace the subtree rooted at z with a new subtree rooted at b',
          say: `Here is the algorithm. It takes a node x, with parent y and grandparent z. Step one: list x, y and z in inorder as a, b, c, and list their four outside subtrees from left to right as T one to T four. Step two: replace z's subtree with a new one rooted at b. Next, make a the left child of b, holding T one and T two. Then make c the right child of b, holding T three and T four. Finally, recompute the heights of a, then c, then b.`,
        },
        {
          at: 'Why does this balance everything',
          say: `Why does this balance everything? Suppose an insertion made z plus or minus two. Then the four subtrees have heights h or h minus one, as in the figure. a gets T one and T two, whose heights are within one of each other. c gets T three and T four. So a and c are both balanced, at height h plus one, and b sits on two subtrees of height h plus one. The result has height h plus two, exactly z's height before the insertion.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Inserting 49 makes 70 unbalanced',
          say: `Now the same thing in a real AVL tree. Inserting 49 makes 70 unbalanced. 45 is 70's taller child, and 58 is 45's taller child. 45 is a left child and 58 is a right child. That is left-right, so b is 58.`,
        },
        {
          figure: REAL,
          step: 0,
          say: `Walk up toward the root from the new key, 49. 45 has balance minus one. That is still balanced, so keep walking.`,
        },
        {
          figure: REAL,
          step: 1,
          say: `70 has balance plus two, so it is unbalanced. It is z, the first unbalanced node on the way up. y is 45, z's taller child, and x is 58, y's taller child. Both lie on the path down to the new node. y is a left child and x is a right child: the left-right case.`,
        },
        {
          figure: REAL,
          step: 2,
          say: `Name them by inorder: a is 45, b is 58, and c is 70. The four subtrees below them, left to right, are T one, holding 41, and T two, holding 49. T three is empty, and T four holds 84. The dashed boxes are empty subtrees.`,
        },
        {
          figure: REAL,
          step: 3,
          say: `x, y and z zig-zag, so b, which is x, sits at the bottom and has to rise two levels. Rotation one is a left rotation at y. It lifts x above y, and T two moves from x to y. Now z, x and y form a straight line.`,
        },
        {
          figure: REAL,
          step: 4,
          say: `Rotation two is a right rotation at z. It lifts x above z, and T three, the empty one, moves from x to z. Now x is b, the top of the subtree.`,
        },
        {
          figure: REAL,
          step: 5,
          say: `Done. One restructure always fixes an insertion. b's subtree is exactly as tall as z's subtree was before the insert, so no ancestor's height changes. Switch to One step mode to see the same result built at once.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next up is AVL insertion, where this one restructure does all the repair work.`,
        },
      ],
    },
  ],
};
