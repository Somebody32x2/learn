/** Narration for "General trees and traversals" (trees/src/lessons/traversals.js). Format: tts/README.md. */
const ANATOMY = 'Anatomy of a general tree';
const LEVEL = 'Level numbering';
const FOUR = 'Four traversals';
const EULER = 'Printing an expression with an Euler tour';
const DISK = 'Disk space, in postorder';
const EVAL = 'Evaluating an expression tree';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A binary tree allows at most two children',
          say: `A binary tree allows at most two children. A general tree drops that limit. There is one root, every other node has exactly one parent, and a node can have any number of children. Recursively, a tree is either empty, or a root with a possibly empty list of subtrees, whose roots are its children. File systems, organization charts and the outline of a document are all trees like this.`,
        },
        {
          figure: ANATOMY,
          step: 0,
          say: `Here is a general tree. A is the root, the one node without a parent. Every other node has exactly one parent, but a node can have any number of children.`,
        },
        {
          figure: ANATOMY,
          step: 1,
          say: `D has three children: G, H and I. Children of the same parent are siblings. This tree is ordered: the children have a first, a second and a third, drawn left to right.`,
        },
        {
          figure: ANATOMY,
          step: 2,
          say: `A node with no children is a leaf, also called external. Here that is E, J, C, G, H and I. A node with at least one child is internal: A, B, F and D.`,
        },
        {
          figure: ANATOMY,
          step: 3,
          say: `The ancestors of J are J itself, F, B and A: the node, its parent, and the parent's ancestors. Turned around, J is a descendant of each of them.`,
        },
        {
          figure: ANATOMY,
          step: 4,
          say: `The subtree rooted at B is B together with all of its descendants: B, E, F and J. Any node of a tree is the root of a smaller tree.`,
        },
        {
          figure: ANATOMY,
          step: 5,
          say: `The depth of a node is its number of proper ancestors, which is the number of edges from the root down to it. A has depth zero, B has depth one, and J has depth three.`,
        },
        {
          figure: ANATOMY,
          step: 6,
          say: `The height of a node counts edges on the longest path down to a leaf. A leaf has height zero, and any other node has one plus the largest height among its children. D has height one. The tree's height, which is its root's height, is three. That is also the largest depth, reached at J.`,
        },
        {
          at: 'Two ways to count height',
          say: `A note on counting. Here height counts edges, so a leaf has height zero. The search-tree chapters show a key with no children as height one, because they count the empty spots below a key as leaves of height zero, one edge further down. It's the same idea shifted by one, and differences of heights come out the same.`,
        },
        {
          at: 'Computing the height with the recursive rule',
          say: `Computing the height with this recursive rule visits each node once and looks at each child once, so it takes big-Oh of n time for the whole tree. The naive way is to take the depth of every leaf and keep the largest. That repeats the walk to the root for every leaf, and it can cost big-Oh of n squared.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The usual representation is',
          say: `How do we store a tree? The usual way is linked. A binary tree node stores its element and references to its parent, its left child and its right child, and any of these can be null. A general tree node can't have a fixed field per child. So it stores its element, its parent, and a list of its children. Either way, the space is big-Oh of n.`,
        },
        {
          at: 'one parent step per ancestor',
          say: `In a linked general tree, root, parent, isRoot and isLeaf take constant time: they need one stored link, or the size of the child list. Listing the children of a node takes time proportional to its number of children, plus one. Depth takes one parent step per ancestor. And the height of the whole tree is big-Oh of n.`,
        },
        {
          at: 'A binary tree can also live in an',
          say: `A binary tree can also live in an array, with no links at all. Give every position a level number f. The root gets zero. If a position has number f, its left child gets two f plus one, and its right child gets two f plus two. Store each element at its number. The parent of position f is at the floor of f minus one, over two.`,
        },
        { figure: LEVEL, step: 0, say: `Let's number the positions of this binary tree, level by level. The pill over each node will show its number. The root gets zero.` },
        { figure: LEVEL, step: 1, say: `50 is the root, so its level number is zero. That is also its index in the array below.` },
        { figure: LEVEL, step: 2, say: `30 is the left child of 50. Two times zero, plus one, gives one. So 30 goes in cell one.` },
        { figure: LEVEL, step: 3, say: `70 is the right child of 50. Two times zero, plus two, gives two. So 70 goes in cell two.` },
        { figure: LEVEL, step: 4, say: `20 is the left child of 30. Two times one, plus one, gives three.` },
        { figure: LEVEL, step: 5, say: `40 is the right child of 30. Two times one, plus two, gives four.` },
        { figure: LEVEL, step: 6, say: `80 is the right child of 70. Two times two, plus two, gives six. Notice that cell five is skipped, because 70 has no left child.` },
        { figure: LEVEL, step: 7, say: `35 is the left child of 40. Two times four, plus one, gives nine.` },
        {
          figure: LEVEL,
          step: 8,
          say: `Done. The array needs ten cells for seven nodes: it reads 50, 30, 70, 20, 40, a gap, 80, two more gaps, then 35 at index nine. Cells 5, 7 and 8 stay empty, because those positions have no node. The numbers depend on where a position is, not on which positions are filled.`,
        },
        {
          at: 'Parent and child moves become arithmetic',
          say: `Moving to a parent or a child becomes arithmetic. That is fast and compact when the tree is complete, with no gaps, as in a heap. For other shapes the gaps cost space. A chain of n right children needs two to the n, minus one cells for just n nodes. Updates are slow too. Removing a node and moving its child up shifts every descendant of that child to a new index, which is big-Oh of n work. The linked version changes one link.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'means whatever the task needs',
          say: `A traversal visits every node once. Visiting means whatever the task needs: printing the element, adding up a number, testing a condition. What tells traversals apart is the order.`,
        },
        {
          at: 'visit the node, then traverse each child',
          say: `There are four orders. Preorder visits the node, then each child's subtree in turn, so parents come before their descendants. Postorder does the subtrees first and then the node, so descendants come before their parent. Breadth-first goes depth by depth, each depth left to right. It isn't recursive: it uses a queue. And inorder, for binary trees only, does the left subtree, then the node, then the right subtree.`,
        },
        { figure: FOUR, step: 0, say: `Here is preorder on the general tree: visit v, then run preorder on each child of v, in order. The number on a node tells when it was visited.` },
        { figure: FOUR, step: 1, say: `Visit A. Preorder starts at the root and visits it before anything below it.` },
        { figure: FOUR, step: 2, say: `Visit B. A was visited, so its first child comes next. A node always comes before its subtree.` },
        { figure: FOUR, step: 3, say: `Visit E, the first child of B. Again, the node comes before what is below it.` },
        { figure: FOUR, step: 4, say: `The subtree of E is finished, so the call moves on to the next child of B. Visit F.` },
        { figure: FOUR, step: 5, say: `Visit J. F was visited, so its first child comes next.` },
        { figure: FOUR, step: 6, say: `The subtree of B is finished, so the call moves on to the next child of A. Visit C.` },
        { figure: FOUR, step: 7, say: `C is a leaf, so its subtree is already finished. Move on to the next child of A, and visit D.` },
        { figure: FOUR, step: 8, say: `Visit G. D was visited, so its first child comes next.` },
        { figure: FOUR, step: 9, say: `The subtree of G is finished, so the call moves on to the next child of D. Visit H.` },
        { figure: FOUR, step: 10, say: `The subtree of H is finished too. Visit I, the last child of D.` },
        {
          figure: FOUR,
          step: 11,
          say: `Done: A, B, E, F, J, C, D, G, H, I. Each node comes before all of its descendants, and the root is first. Now switch the figure to postorder, and watch each parent wait until its whole subtree is done.`,
        },
        {
          at: 'every node is visited once, and the work',
          say: `Each of these traversals runs in big-Oh of n time. Every node is visited once. Beyond the recursive calls or queue operations, the work at a node is proportional to its number of children, and over the whole tree that adds up to n minus one.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Preorder, inorder and postorder are three views of one walk',
          say: `Preorder, inorder and postorder are really three views of one walk. An Euler tour walks around the tree, tracing each edge down and back up. It meets every node on its left, a pre visit. It meets it from below, between its subtrees, an in visit, for binary trees only. And it meets it on its right, a post visit. Attach an action to each kind of visit, and one walk does the work of all three.`,
        },
        {
          figure: EULER,
          step: 0,
          say: `The tour keeps the tree on its left. It starts left of the root and traces every edge down and back up, so each node is met up to three times. The rule here: print an open parenthesis on an operator's left, its symbol from below, and a close parenthesis on its right.`,
        },
        { figure: EULER, step: 1, say: `First, the tour meets the times sign at the root on its left. That's a pre visit, so print an open parenthesis.` },
        { figure: EULER, step: 2, say: `Next it meets plus on its left, another pre visit. Print an open parenthesis. The output is now two open parentheses.` },
        { figure: EULER, step: 3, say: `Leaf 3. Its three visits come back to back, and only the visit from below prints. So print 3.` },
        { figure: EULER, step: 4, say: `Now the tour meets plus from below, the in visit. Print plus. So far: two open parentheses, then 3 plus.` },
        { figure: EULER, step: 5, say: `Leaf 1. Again, only the visit from below prints, so print 1.` },
        { figure: EULER, step: 6, say: `The tour meets plus on its right, the post visit. Print a close parenthesis. That wraps up 3 plus 1 in its own pair.` },
        { figure: EULER, step: 7, say: `Back at the root, now from below: the in visit of times. Print the times sign.` },
        { figure: EULER, step: 8, say: `Down the right side, the tour meets minus on its left. Print an open parenthesis.` },
        { figure: EULER, step: 9, say: `Leaf 9. Its three visits come back to back, and only the one from below prints: 9.` },
        { figure: EULER, step: 10, say: `The tour meets minus from below, its in visit. Print minus.` },
        { figure: EULER, step: 11, say: `Now it meets the division sign on its left, a pre visit. Print an open parenthesis.` },
        { figure: EULER, step: 12, say: `Leaf 8. Only the visit from below prints, so print 8.` },
        { figure: EULER, step: 13, say: `The tour meets division from below, its in visit. Print the division sign.` },
        { figure: EULER, step: 14, say: `Leaf 4. Only the visit from below prints, so print 4.` },
        { figure: EULER, step: 15, say: `Now the walk climbs back up. Division on its right, the post visit: print a close parenthesis around 8 divided by 4.` },
        { figure: EULER, step: 16, say: `Minus on its right, another post visit: print a close parenthesis around 9 minus that quotient.` },
        { figure: EULER, step: 17, say: `Finally the root, times, on its right: print the last close parenthesis.` },
        {
          figure: EULER,
          step: 18,
          say: `Done: 3 plus 1, times, 9 minus 8 over 4, with every pair of parentheses in place. The pre visits alone give preorder, the in visits give inorder, and the post visits give postorder. Notice, too, that reading the drawing left to right gives the expression without parentheses: the drawing is inorder.`,
        },
        {
          at: 'Visits that see a node twice can measure what lies between',
          say: `Because the tour sees a node twice, it can measure what lies in between. Keep a counter that goes up at every pre visit. Between a node's pre visit and its post visit, the tour counts exactly the rest of that node's subtree. So the subtree size is the count at post, minus the count at pre, plus one. That gives every node's size in one big-Oh of n tour.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A document is a tree of chapters, sections and paragraphs',
          say: `Now some applications. Preorder gives outlines. A document is a tree of chapters, sections and paragraphs, and its table of contents lists it in preorder. To indent each line by its depth, pass the depth down as a parameter: the root gets zero, and each child gets its parent's depth plus one. Calling depth at every node instead could cost big-Oh of n squared in a tall tree.`,
        },
        {
          at: 'Passing down the list of child numbers',
          say: `Passing down the list of child numbers gives numbered labels as well. In the outline of our tree, A is at the top. B is one, with E at one dot one, F at one dot two, and J at one dot two dot one. C is two. And D is three, with G, H and I numbered three dot one through three dot three.`,
        },
        {
          at: 'it loses where each subtree ends',
          say: `A plain preorder listing can't be turned back into the tree, because it loses where each subtree ends.`,
        },
        {
          at: 'representations inside parentheses, separated by commas',
          say: `The parenthetic representation keeps that information. Write a node's key, then its children's representations inside parentheses, separated by commas. For our tree, A is followed by a group of three children. First B, with its own group E and F, where F has a group holding J. Then C, a leaf with no group. Then D, with the group G, H, I.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The disk space a folder uses is its own size',
          say: `Postorder gives totals. The disk space a folder uses is its own size plus the space of everything inside it. A node's total needs its children's totals, so it can only be computed after them.`,
        },
        { figure: DISK, step: 0, say: `Each number here is the space a node uses by itself. A node's total needs its children's totals first, so we go in postorder.` },
        { figure: DISK, step: 1, say: `E is a leaf, so its total is just its own size, 5. The sigma pill fills in with 5.` },
        { figure: DISK, step: 2, say: `J is also a leaf. Its total is just its own 8.` },
        { figure: DISK, step: 3, say: `F is next: its own 1, plus its child J's total of 8, makes 9.` },
        { figure: DISK, step: 4, say: `B is next: its own 2, plus its children's totals, 5 and 9, makes 16.` },
        { figure: DISK, step: 5, say: `C is a leaf, so its total is just its own 3.` },
        { figure: DISK, step: 6, say: `Over to D's children. G is a leaf, so its total is its own 4.` },
        { figure: DISK, step: 7, say: `H is a leaf, so its total is its own 6.` },
        { figure: DISK, step: 8, say: `I is a leaf too, so its total is its own 2.` },
        { figure: DISK, step: 9, say: `Now D: its own 1, plus its children's totals 4, 6 and 2, makes 13.` },
        { figure: DISK, step: 10, say: `Last, the root A: its own 1, plus 16, 3 and 13, makes 33.` },
        {
          figure: DISK,
          step: 11,
          say: `The root's total, 33, is the space of the whole tree. Each node was visited once, with one addition per child, so this is big-Oh of n.`,
        },
        {
          at: 'An operator can be applied only once both of its operands have values',
          say: `Postorder also evaluates expressions. An operator can be applied only once both of its operands have values. So an expression tree is evaluated in postorder: leaves first, root last.`,
        },
        {
          figure: EVAL,
          step: 0,
          say: `Here is our expression tree again. Leaves are numbers, and every other node is an operator applied to its left and right subtrees. Each operator needs both operand values first, so we evaluate in postorder.`,
        },
        { figure: EVAL, step: 1, say: `3 is a leaf, so its value is simply 3.` },
        { figure: EVAL, step: 2, say: `1 is a leaf, so its value is 1.` },
        { figure: EVAL, step: 3, say: `Now plus: both operands are known. 3 plus 1 is 4.` },
        { figure: EVAL, step: 4, say: `Over to the right side. 9 is a leaf, so its value is 9.` },
        { figure: EVAL, step: 5, say: `8 is a leaf, so its value is 8.` },
        { figure: EVAL, step: 6, say: `4 is a leaf, so its value is 4.` },
        { figure: EVAL, step: 7, say: `Division: both operands are known. 8 divided by 4 is 2.` },
        { figure: EVAL, step: 8, say: `Minus: both operands are known. 9 minus 2 is 7.` },
        { figure: EVAL, step: 9, say: `And the root, times: 4 times 7 is 28.` },
        { figure: EVAL, step: 10, say: `The root's value is the value of the whole expression: 28.` },
        {
          at: 'Which traversal when',
          say: `So which traversal when? Use preorder when a node must be handled before what's below it, like outlines or copying a tree top-down. Use postorder when a node needs results from below: totals, sizes, heights, evaluating expressions, deleting a tree. Use breadth-first to go nearest-first, depth by depth. Use inorder to read a binary tree left to right, which gives sorted keys in a binary search tree. And use the Euler tour when a node needs work both before and after its subtree.`,
        },
        { sel: '.quiz', say: `Now take the checkpoint. Next, we'll put inorder to work in binary search trees.` },
      ],
    },
  ],
};
