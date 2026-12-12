/** Narration for "Path compression and log* n" (partitions/src/lessons/path-compression.js). Format: tts/README.md. */
const FIG = 'find with path compression';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A find walks from x to the root anyway',
          say: `A find has to walk from x up to the root anyway. Path compression puts that walk to use. Once the root is known, every node passed on the way gets its parent pointer set straight to the root. That find costs about twice as much. But every later find from any of those nodes, or from anything below them, is shorter.`,
        },
        {
          at: 'the root, found recursively',
          say: `Here is find with compression, written recursively. If x is not its own parent, x is not the root. So we call find on x's parent, which returns the root, and we store that root as x's new parent. <short pause> Then we return x's parent, which is now the root.`,
        },
        {
          at: 'The recursion returns the root up the path',
          say: `The recursion hands the root back down the path, and each node on the way stores it. Union calls find on both of its positions, so union compresses too. Union by size still reads only the sizes of roots. Compression never changes which nodes are roots, or how many elements a tree has. So the two heuristics work together unchanged.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: FIG,
          step: 0,
          say: `Sixteen elements, joined by union by size, always merging two trees of equal size: pairs, then fours, then eights, and finally one tree of 16. Each equal union pushes half the nodes one level down, so this is the worst case. The height is 4, which is log base two of 16. Element 0 sits 4 pointers below the root.`,
        },
        {
          figure: FIG,
          step: 1,
          say: `Now find from 0. Follow the parent pointers up: 0, then 1, then 3, then 7, then 15. That's 4 hops. The root, 15, is the leader.`,
        },
        {
          figure: FIG,
          step: 2,
          say: `Path compression: the parents of 0, 1 and 3 are all set to the root, 15. Every node this find passed now points straight at the root, so the next find from any of them takes one hop.`,
        },
        {
          figure: FIG,
          step: 3,
          say: `Next, find from 2. It goes 2, then 3, then 15. Only 2 hops, because 3 was already moved up by the first find.`,
        },
        {
          figure: FIG,
          step: 4,
          say: `Compression sets the parent of 2 to the root, 15. Now 2 also reaches the root in one hop.`,
        },
        {
          figure: FIG,
          step: 5,
          say: `Last, find from 8. It climbs 8, then 9, then 11, then 15. That's 3 hops, in a part of the tree the earlier finds never touched.`,
        },
        {
          figure: FIG,
          step: 6,
          say: `Compression sets the parents of 8 and 9 to the root, 15. Look how flat the tree is getting. Each find pays once for its long walk, and later finds get cheaper.`,
        },
        {
          at: 'Sizes below the root go stale',
          say: `One side effect. A node's size field was correct when that node was last a root. Compression moves nodes out from under it, so afterwards its field can overcount. That's harmless. Only the sizes of roots are ever read, and a node that is not a root never becomes one again.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The bound for both heuristics together',
          say: `The bound for both heuristics together uses the iterated logarithm, log star of n. It counts how many times you can apply log base two before the value drops below 2, or equivalently, to 1 or less. It is the inverse of a tower of twos, so it grows absurdly slowly. Log star of 16 is 3, and log star of 65,536 is only 4.`,
        },
        {
          at: 'smallest n',
          say: `The table shows the smallest n for each value. Log star reaches 1 at n equal to 2, and 2 at 4. It reaches 3 at 16 and 4 at 65,536. To reach 5, n must be 2 to the 65,536.`,
        },
        {
          at: 'For any n that fits in a computer',
          say: `Here's the key result. With union by size and path compression, any sequence of k makeCluster, union and find operations, starting from an empty partition with at most n elements, takes big-Oh of k log star n time. For any n that fits in a computer, log star of n is at most 5. So each operation is constant time in practice, but only AMORTIZED. A single find can still climb log base two of n pointers.`,
        },
        {
          at: 'the height its subtree would have if nothing',
          say: `Where does log star come from? Here's a sketch. A node's rank is the height its subtree would have if nothing were ever compressed. Union by size gives a node of rank r at least 2 to the r descendants. So at most n over 2 to the r nodes have rank r, and ranks strictly increase up every path. The ranks are put into groups, from k up to 2 to the k: 0 and 1, then 2, then 3 and 4, then 5 to 16, then 17 to 65536. There are about log star of n groups.`,
        },
        {
          at: 'Tarjan sharpened this',
          say: `Now charge each hop of a find. If it crosses into a higher group or reaches the root, charge the find: at most log star n plus one per find. Otherwise, charge the node. Each charge gives that node a parent of higher rank, so it is charged fewer than 2 to the k times before its parent leaves its group. That's n charges per group, and n log star n in all. Tarjan sharpened this to k times alpha of n, the inverse Ackermann function, and showed this structure can't do better.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'For n elements and a sequence of k operations',
          say: `Let's put all the running times together, for n elements and a sequence of k operations, makeCluster, union and find, with k at least n.`,
        },
        {
          at: 'sequences, smaller into larger',
          say: `Sequences, merging smaller into larger, give constant time finds and linear time unions: k plus n log n in total. Trees with naive union are linear for both, so k times n. Union by size makes find and union big-Oh of log n, so k log n. Adding path compression keeps log n as the worst case for one operation, but the whole sequence drops to big-Oh of k log star n.`,
        },
        {
          at: 'a list reference or a parent, and a size',
          say: `Space is big-Oh of n in every row: for each element, a list reference or a parent, plus a size. And the union column counts the two finds inside union. The linking step alone is constant time.`,
        },
        {
          at: 'makes every other node on the path point to its grandparent',
          say: `A cheaper variant is path halving. It makes every other node on the path point to its grandparent, all in one upward loop, with no recursion and no second pass. It gives the same asymptotic bounds, and it's what many libraries use.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, the last chapter is a sandbox where you can build partitions of your own.`,
        },
      ],
    },
  ],
};
