/** Narration for "Red-black trees" (extra/src/lessons/red-black.js). Format: tts/README.md. */
const TWO_FOUR = 'A red-black tree is a (2,4) tree in disguise';
const REPAIR = 'Repairing a double red';
const BUILD = 'Build a red-black tree';
const REMOVE = 'Removal and the double black';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'An AVL tree stays balanced by storing a height',
          say: `An AVL tree stays balanced by storing a height in every node, and restructuring whenever two sibling subtrees differ by more than one. A red-black tree gets the same big-Oh of log n guarantees with less information: one bit per node, its color, and a looser rule. The payoff is that updates change the shape of the tree less. An insertion does at most one trinode restructure, and a removal at most two.`,
        },
        {
          at: 'many parts of the Linux kernel',
          say: `This is not just a textbook structure. Red-black trees sit behind Java's TreeMap, most C plus plus standard map implementations, and many parts of the Linux kernel, including its process scheduler. This chapter uses the same names x, y and z, and the same restructure of x, as the AVL trees chapter.`,
        },
        {
          at: 'Treat every null child as an',
          say: `First, treat every null child as an external node: a null leaf that holds no key. A red-black tree is then a binary search tree whose nodes are colored red or black, so that four properties hold.`,
        },
        {
          at: 'The children of a red node are black',
          say: `The root property: the root is black. The external property: every null leaf is black. The red property: the children of a red node are black, so there are never two reds in a row. <short pause> And the depth property: all null leaves have the same black depth, meaning the number of black nodes on the path from the root down to them.`,
        },
        {
          at: 'Red nodes are free in the count',
          say: `That common black depth is called the black height of the tree. Red nodes are free in the count, but the red property keeps them sparse. The cleanest way to see why these rules keep the tree balanced is to look at the groups they form.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: TWO_FOUR,
          step: 0,
          say: `Here is a red-black tree built by inserting 50, 95, 75, 25, 60, 35, 15, 80, 85 and 40. Dark nodes are black, light ones red, and the small black squares are null leaves. The number under each null leaf is its black depth, and every one of them is 2.`,
        },
        {
          figure: TWO_FOUR,
          step: 1,
          say: `Now circle every black node together with its red children. There are at most two of them, and a red node never has a red child, so the groups never overlap. Each group holds one, two or three keys.`,
        },
        {
          figure: TWO_FOUR,
          step: 2,
          say: `Pull each group's red keys up into one node, and the result is a two-four tree. A node with k keys has k plus one children. Every path from the root to a null leaf crosses the same number of nodes, 2, which is exactly the black depth, because each two-four node holds exactly one black key.`,
        },
        {
          at: 'no red child is a 2-node',
          say: `So a black node with its red children is a two-four node: no red child makes a 2-node, one red child a 3-node, two red children a 4-node. The depth property says every two-four leaf sits at the same depth, which is exactly how two-four trees stay balanced. The other way works too: make the middle key of each node black and the others its red children. A 3-node can lean either way, so the red-black tree is not unique.`,
        },
        {
          at: 'Drop the red nodes and you are left with a',
          say: `Now the height bound. Let d be the black height. Drop the red nodes, and you have a two-four tree of height d where every node has at least 2 children, so n is at least two to the d, minus one. That means d is at most log base two of the quantity n plus one. Reds never come two in a row and the root is black, so any path has at most d reds. Every path is at most 2 d long, so search takes big-Oh of log n.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'in a new node x that replaces the null leaf',
          say: `To insert, place the key as in a binary search tree, in a new node x at the null leaf where the search ended, and color x red. A red node adds no black to any path, so the depth property survives. Only the red property can break: if x's parent y is also red, that's a double red. Then y is not the root, its parent z is black, and everything depends on y's sibling u, the uncle.`,
        },
        {
          at: 'at the null leaf where the search for k ends',
          say: `The pseudocode: create the new red node where the search ended. If it's the root, color it black and stop. Otherwise, while x and its parent y are both red, find the grandparent z and the uncle u. If the uncle is black, and a null leaf counts as black, that's Case 1: restructure, color the middle node black and its children red, and stop. If the uncle is red, that's Case 2: color y and u black. If z is the root, stop; otherwise color z red and continue from z.`,
        },
        {
          figure: REPAIR,
          step: 0,
          say: `Here's the first example, with a black uncle. Insert 2. First search for it as in any binary search tree: the highlighted edges show the path down to the null leaf where it belongs.`,
        },
        {
          figure: REPAIR,
          step: 1,
          say: `Put 2 where the search ended, as a red node with two null leaves. Red keeps every path's count of black nodes unchanged, so the depth property still holds. But its parent, 5, is red too: a double red.`,
        },
        {
          figure: REPAIR,
          step: 2,
          say: `So x is 2, y is 5, and the grandparent z is 10, which is black, since the tree was valid before. The uncle is a null leaf, and null leaves count as black. That's Case 1: a trinode restructure fixes it.`,
        },
        {
          figure: REPAIR,
          step: 3,
          say: `Restructure of x: of 2, 5 and 10, the middle key is 5. It takes z's place, with 2 and 10 as its children. Color 5 black, and 2 and 10 red. Every path keeps its black count, and no red node has a red child. Done. Try the other examples too; in the last one, inserting 40 recolors once, then restructures.`,
        },
        {
          at: 'z, y and u already form a 4-node',
          say: `Why do the two cases work? Think in two-four terms. In Case 1, with a black uncle, z, y and x all belong to one two-four node that has room; it's just drawn the wrong way, and restructuring redraws it properly. In Case 2, with a red uncle, z, y and u already form a 4-node, and x makes it overflow. Recoloring is the split: y and u become separate nodes, and z moves up into its parent's node, where it may overflow again, two levels higher.`,
        },
        {
          at: 'Each Case 2 moves the problem up two levels',
          say: `Each Case 2 moves the problem up two levels, so there are at most big-Oh of log n recolorings, and the first Case 1 ends the insertion. So an insertion does at most one restructure, a constant number of pointer changes. Now let's build some trees.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: BUILD,
          step: 0,
          say: `This figure builds the same ten-key tree from scratch. Insert 50. First search for it as in any binary search tree: the highlighted edges show the path down to the null leaf where it belongs.`,
        },
        {
          figure: BUILD,
          step: 1,
          say: `The tree was empty, so 50 becomes the root. A new node is red, but the root must be black, so we color it black. Done.`,
        },
        {
          figure: BUILD,
          step: 2,
          say: `Insert 95. It goes in where the search ended, as a red node with two null leaves. Its parent 50 is black, so no red node has a red child. Done, with no repair needed.`,
        },
        {
          figure: BUILD,
          step: 3,
          say: `Next, 75. It lands as a red child of 95, but 95 is red too. That's a double red: the red property is broken between x and its parent y.`,
        },
        {
          figure: BUILD,
          step: 4,
          say: `Name the nodes: x is 75, y is 95, and the grandparent z is 50, which is black. The uncle, y's sibling, is a null leaf, so it counts as black. That's Case 1: a trinode restructure.`,
        },
        {
          figure: BUILD,
          step: 5,
          say: `Of 75, 95 and 50, the middle key in order is 75. It takes z's place, with 50 and 95 as its children. Color 75 black and the other two red. One restructure always ends the insertion.`,
        },
        {
          figure: BUILD,
          step: 6,
          say: `Insert 25. It goes in as a red node under 50, and 50 is red now, after that restructure. So we have another double red, between x and its parent y.`,
        },
        {
          figure: BUILD,
          step: 7,
          say: `This time x is 25, y is 50, and z is 75. The uncle, 95, is red. That makes it Case 2: we recolor instead of restructuring.`,
        },
        {
          figure: BUILD,
          step: 8,
          say: `50 and 95 become black. 75 would turn red, but it's the root, so it stays black. Every path from the root gained one black node, all equally. Done.`,
        },
        {
          figure: BUILD,
          step: 9,
          say: `Insert 60. It goes in as a red node under 50, which is black now. No red node has a red child, so no repair is needed.`,
        },
        {
          figure: BUILD,
          step: 10,
          say: `Insert 35. It lands as a red child of 25, and 25 is red. So we have a double red again, between x and its parent y, and the repair begins.`,
        },
        {
          figure: BUILD,
          step: 11,
          say: `Now x is 35, y is 25, and z is 50. The uncle, 60, is red. So this is Case 2 again: recolor.`,
        },
        {
          figure: BUILD,
          step: 12,
          say: `25 and 60 become black, and 50 becomes red. Every path through 50 still passes the same number of black nodes. But 50 is red now, so the double red may have moved up two levels. Check 50 against its parent.`,
        },
        {
          figure: BUILD,
          step: 13,
          say: `The parent of 50 is 75, which is black. So no double red is left, and this insertion is done after a single recoloring.`,
        },
        {
          figure: BUILD,
          step: 16,
          say: `The next two keys, 15 and 80, go in under black parents, 25 and 95, with no repair. Then 85 lands as a red child of 80, which is red. A double red.`,
        },
        {
          figure: BUILD,
          step: 17,
          say: `Here x is 85, y is 80, and z is 95. The uncle is a null leaf, which counts as black. So it's Case 1: a trinode restructure.`,
        },
        {
          figure: BUILD,
          step: 18,
          say: `Of 85, 80 and 95, the middle key in order is 85. It takes z's place, with 80 and 95 as its children. Color 85 black, and 80 and 95 red. Done.`,
        },
        {
          figure: BUILD,
          step: 19,
          say: `Last key: 40. It goes in as a red node under 35, and 35 is red. One more double red to repair.`,
        },
        {
          figure: BUILD,
          step: 20,
          say: `Now x is 40, y is 35, and z is 25. The uncle, 15, is red. So this is Case 2: recolor.`,
        },
        {
          figure: BUILD,
          step: 21,
          say: `35 and 15 become black, and 25 becomes red. Every path through 25 keeps its black count. But 25 is red now, so the double red may have moved up two levels. Check 25 against its parent.`,
        },
        {
          figure: BUILD,
          step: 22,
          say: `It has. Now x is 25, its parent y is 50, which is red, and the grandparent z is 75. The uncle is 85, which is black. So it's Case 1: a trinode restructure.`,
        },
        {
          figure: BUILD,
          step: 23,
          say: `Of 25, 50 and 75, the middle key is 50. It takes 75's place, with 25 and 75 as its children. Color 50 black, and 25 and 75 red. One recolor, then one restructure, and the insertion is over.`,
        },
        {
          figure: BUILD,
          step: 24,
          say: `All 10 keys are in. The tree has height 4, well under the bound of about 6.9, and black height 2. Now try the Ascending sequence, 1 to 12: a plain binary search tree would become a path of height 12, but here the height stays small.`,
        },
        {
          at: 'A missing uncle is a null leaf, which is black',
          say: `A few pitfalls. Look at the uncle, not at x's sibling. A missing uncle is a null leaf, which is black, so that's Case 1, not "no uncle, nothing to do." And in Case 2, the grandparent turns red only if it is not the root. The root stays black, and that is the one moment the black height grows.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Removal starts as in a binary search tree.',
          say: `Removal starts as in a binary search tree. If the key's node has two children, copy its inorder successor into it, and remove the successor's node instead. That way the node v actually removed has at least one null child. v's other child, r, which may be a node or a null leaf, takes its place.`,
        },
        {
          at: 'no path lost a black node',
          say: `Then, if v was red, no path lost a black node, and we're done. If v was black and r is red, color r black, and the paths through r get their black back. Otherwise every path through r is one black short. We call r double black, carrying one extra black still to place, and look at r's sibling y and their parent z.`,
        },
        {
          at: 'y is black and has a red child x',
          say: `Case 1: y is black and has a red child x. Restructure of x. The middle node b takes z's place and z's old color, while a and c become black, and so does r. The red x turned black on r's side, which supplies the missing black. Done.`,
        },
        {
          at: 'y is black and both its children are black',
          say: `Case 2: y is black, and both its children are black. Recolor: y becomes red, which takes a black off y's side too, so the shortage moves up to z. If z was red, color it black, and we're done. If z was black, z is now double black, and we repeat one level up. At the root, the extra black is simply dropped.`,
        },
        {
          at: 'restructure with x the child of y on',
          say: `Case 3: y is red. Do an adjustment: restructure with x being the child of y on y's own side, so y rises above z. Color y black and z red. Nothing is fixed yet, but r's new sibling is black, so Case 1 or Case 2 applies next. And Case 2 stops right away, because z is red.`,
        },
        {
          at: 'which can make the parent underflow in turn',
          say: `In two-four terms, the double black is an underflow. Case 1 is a transfer of a key from a sibling node with keys to spare. Case 2 is a fusion with a sibling that has none, which can make the parent underflow in turn. And Case 3 only redraws a 3-node the other way round, so one of the other two cases applies.`,
        },
        {
          figure: REMOVE,
          step: 0,
          say: `Here's the Case 1 example. Remove 50. First, search for it as in any binary search tree.`,
        },
        {
          figure: REMOVE,
          step: 1,
          say: `The node to remove, v, is 50. It has no children, only null leaves. So we remove v, and a null leaf r takes its place.`,
        },
        {
          figure: REMOVE,
          step: 2,
          say: `v was black, and r is a null leaf, which is black too. Every path through r now has one black node too few. So r counts as double black, with one extra black to place, and we repair from there.`,
        },
        {
          figure: REMOVE,
          step: 3,
          say: `r's sibling y is 60. It's black, and it has a red child x, which is 70. That's Case 1: restructure of x.`,
        },
        {
          figure: REMOVE,
          step: 4,
          say: `The middle key, 60, takes z's place and z's old color, red. 55 and 70 become black. A red node became a black one on r's side, so r gets back its missing black. Done. Try the other examples too, like Case 3, or removing a node with two children.`,
        },
        {
          at: 'Case 2 can repeat up the tree, but it only recolors',
          say: `How many restructures does a removal need? Case 2 can repeat up the tree, but it only recolors. Case 3 happens at most once, and is followed by Case 1 or a final Case 2. Case 1 ends the removal. So a removal does big-Oh of log n recolorings and at most two restructures: one adjustment, and one restructure.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'every step of the repairs is',
          say: `To sum up the running time: with n keys, the height is at most two times log base two of the quantity n plus one, and every step of the repairs is constant work at one level of the tree.`,
        },
        {
          at: 'one color bit per node',
          say: `So search is big-Oh of log n, with no restructures or recolorings. Insert is big-Oh of log n, with at most one restructure and big-Oh of log n recolorings. Remove is also big-Oh of log n, with at most two restructures and big-Oh of log n recolorings. Space is big-Oh of n: just one color bit per node.`,
        },
        {
          at: 'That is a big part of why libraries pick red-black trees',
          say: `An AVL insertion also needs at most one restructure, but an AVL removal can need one at every level. That's a big reason libraries pick red-black trees: their shape changes a constant number of times per update, which matters when nodes are large or shared. The price is a looser height bound, about 2 log n against roughly 1.44 log n, so searches can be a little longer. And over any sequence of updates, recolorings are constant per update on average.`,
        },
        { sel: '.quiz', say: `Now take the checkpoint. After that, the next chapter covers splay trees.` },
      ],
    },
  ],
};
