/** Narration for "Splay trees" (extra/src/lessons/splay.js). Format: tts/README.md. */
const STEPS = 'The three splay steps';
const OPS = 'Search, insert and remove, each followed by a splay';
const PATH_AT = 'Here is the worst case paying off';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'stores nothing extra and never checks a balance condition',
          say: `AVL and red-black trees keep every operation big-Oh of log n by storing balance information and restructuring when it tells them to. A splay tree, from Sleator and Tarjan in 1985, stores NOTHING extra and never checks a balance condition. Instead, after every access it splays the node it reached: a series of rotations moves that node all the way up to the root.`,
        },
        {
          at: 'That sounds like it could make things worse',
          say: `That sounds risky, and for one operation it is. A splay tree can become a path, and a search at the bottom costs Theta of n. <short pause> But splaying also folds the path roughly in half, so the tree can't stay bad for long. Averaged over any sequence of operations, each one costs big-Oh of log n. And keys used often stay near the root, which balanced trees can't do.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'repeats one of three steps until x is the root',
          say: `Splay of x repeats one of three steps until x is the root. Which step you take depends on x's parent, called y, and its grandparent, called z.`,
        },
        {
          at: 'x and y are both left children, or both right children',
          say: `Zig-zig is for when x and y are both left children, or both right children: rotate y over z, then x over y. Zig-zag is for one left and one right: rotate x over y, then over z, so x ends up with y and z as its two children. And zig is for when y is the root: one rotation, and it only happens as the very last step.`,
        },
        {
          at: 'both left or both right children',
          say: `The pseudocode is a simple loop. While x is not the root, look at its parent. If the parent is the root, rotate x once: that's the zig. If x and its parent lean the same way, rotate the parent first, then x: that's the zig-zig. Otherwise, rotate x twice: that's the zig-zag.`,
        },
        {
          figure: STEPS,
          step: 0,
          say: `Here's a zig-zig. x and its parent y are both left children, with z above them. The triangles, T one through T four, are whole subtrees. Rotate y over z first, then x over y.`,
        },
        {
          figure: STEPS,
          step: 1,
          say: `First rotation: y goes above z. Notice the order: the parent rotates first. Rotating x twice instead would be the plain move-to-root heuristic, and that does not give the amortized bound.`,
        },
        {
          figure: STEPS,
          step: 2,
          say: `Second rotation: x over y. Now x has taken z's place. y hangs below x, and z hangs below y, both on the right. x moved up two levels and is the root.`,
        },
        {
          figure: STEPS,
          step: 3,
          say: `After the zig-zig, the subtrees T one to T four still read left to right, so it's still a binary search tree, and x is two levels higher. Use the buttons to watch the zig-zag and the zig too. The mirror images work the same way.`,
        },
        {
          at: 'In a zig-zig, the parent rotates first',
          say: `This is the key warning. Rotating x up one level at a time also brings x to the root, but it is NOT splaying. On a path it leaves the path almost as long as before, and n operations can then cost Theta of n squared. Rotating y first is what folds the path in half. The zig-zig step is the whole trick.`,
        },
        {
          at: 'Each step moves x up two levels',
          say: `Each step moves x up two levels, and a zig moves it one. So splaying a node at depth d takes the ceiling of d over two steps, and exactly d rotations. That's the same order of work as walking down to the node in the first place.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The rule is to splay the deepest node the operation touched',
          say: `Search, insert and remove are the ordinary binary search tree operations, each followed by one splay. The rule is to splay the deepest node the operation touched, so the splay pays for the walk down.`,
        },
        {
          at: 'the last node the search reached',
          say: `A successful search splays the node it found. An unsuccessful search splays the last node it reached, which holds the next smaller or next larger key. Insert splays the new node. Remove splays the parent of the node taken out; if the key's node has two children, its inorder successor's key moves in, and the successor's node is the one taken out.`,
        },
        {
          figure: OPS,
          step: 0,
          say: `Let's search for 42, just as in any binary search tree. It's found at depth 4. Now we splay it, moving it to the root with zig-zig, zig-zag and zig steps.`,
        },
        {
          figure: OPS,
          step: 1,
          say: `First step: a zig-zag. 42 is a right child, but its parent, 40, is a left child, with 45 above. So rotate 42 over 40, then over 45.`,
        },
        {
          figure: OPS,
          step: 2,
          say: `42 took 45's place, with 40 and 45 as its two children, split around it in order. 42 moved up two levels and is now at depth 2.`,
        },
        {
          figure: OPS,
          step: 3,
          say: `Another zig-zag. 42 is a right child, but its parent, 30, is a left child, with 60 above. Rotate 42 over 30, then over 60.`,
        },
        {
          figure: OPS,
          step: 4,
          say: `Again 42 takes the grandparent's place, with 30 and 60 as its two children, in order. It moved up two more levels and is now the root.`,
        },
        {
          figure: OPS,
          step: 5,
          say: `42 is the root. It started at depth 4: two splay steps, four rotations, one per level it climbed. Compare with the first frame: the nodes on its old path are now roughly half as deep. Try the button for a missing key, or type your own key and press Search.`,
        },
        {
          at: 'Many implementations remove k differently',
          say: `Many implementations remove a key differently. Splay it to the root and take the root away. Then splay the largest key of the left subtree to its root; it has no right child, so attach the right subtree there. The amortized bounds are the same.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A path has a high potential',
          say: `Why is it fast? Give every node v a rank: log base two of the number of nodes in v's subtree. The tree's potential, called Phi, is the sum of all the ranks. A path has a high potential, with big subtrees all the way down; a balanced tree has a low one. Each operation is charged its rotations, plus the change in potential.`,
        },
        {
          at: 'A deep splay is expensive',
          say: `The access lemma: splaying x costs at most three times the difference between the rank of the root and the rank of x, plus one, which is at most three log base two of n, plus one, amortized. Each step's bound telescopes into that sum. A deep splay is expensive, but it lowers the potential by about as much. Insertions raise it by big-Oh of log n, removals don't raise it, so m operations take big-Oh of m plus n, times log n.`,
        },
        {
          at: PATH_AT,
          say: `Here is the worst case paying off. The first search is as bad as it gets, and the ones after it are cheap. In the figure, inserting 1 through 8 in order leaves a path of height 8. Every insertion was cheap, one zig each. Now the bill comes.`,
        },
        {
          at: PATH_AT,
          say: `Searching for 1 at depth 7 takes three zig-zigs and a final zig: seven rotations. But watch the shape: the old path folds roughly in half. Searching for 2 then takes four rotations, 3 takes three, and 4 takes only one.`,
        },
        {
          at: PATH_AT,
          say: `The rest stay cheap: three rotations for 5, one for 6, two for 7, and one for 8. All eight searches took 22 rotations together, under three per search, even though the first alone took seven. Searching every key in order costs big-Oh of n in total on any splay tree: the sequential access theorem.`,
        },
        {
          at: 'with other weights in place of subtree sizes',
          say: `The same analysis, with other weights in place of subtree sizes, gives even stronger results, all for the same unchanged algorithm.`,
        },
        {
          at: 'as good as the best fixed tree for those frequencies',
          say: `Static optimality: if key i is accessed q i times out of m, the total cost is big-Oh of m plus the sum of q i times log of m over q i. That's as good as the best fixed tree for those frequencies, without knowing them. Working set: a key last accessed t distinct keys ago costs big-Oh of the log of the quantity t plus one, like a cache. And sequential access costs big-Oh of n in total.`,
        },
        {
          at: 'within a constant factor of the best possible',
          say: `One question is still open. Are splay trees within a constant factor of the best possible binary search tree on every access sequence? That's the dynamic optimality conjecture, unsolved since 1985.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'no balance field at all',
          say: `To sum up the running times: search, insert and remove can each take big-Oh of n in the worst case for a single operation, but only big-Oh of log n amortized. Any m operations on at most n keys take big-Oh of m plus n, times log n in total. Space is big-Oh of n, with no balance field at all.`,
        },
        {
          at: 'When not to use one',
          say: `When not to use one? Amortized means no single operation is promised to be fast, so a real-time system should use a red-black or AVL tree. Even searches change the tree, which makes sharing between threads awkward. In exchange, a splay tree is simple and adapts to skewed and local access patterns. That's why caches, memory allocators and compilers have used them.`,
        },
        { sel: '.quiz', say: `Now try the checkpoint. Next up: B-trees.` },
      ],
    },
  ],
};
