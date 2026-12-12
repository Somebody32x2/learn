/** Narration for "Dominators" (dominance/src/lessons/dominators.js). Format: tts/README.md. */
const ITER = 'The iterative algorithm';
const TREE = 'From dominators to the dominator tree';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A compiler sees a function as a',
          say: `A compiler sees a function as a control-flow graph, or CFG. Each node is a basic block: straight-line code that always runs from top to bottom. An edge from B to C means control can jump from the end of B to the start of C. One block is the entry, where every run starts.`,
        },
        {
          at: 'Many questions a compiler asks are of the form',
          say: `A compiler often needs to know whether one block is CERTAIN to have run before another. Can this computation be moved earlier? Is this value always defined here? Which blocks make up a loop? <short pause> Dominance answers all of these questions.`,
        },
        {
          at: 'every path from the entry to n goes through d',
          say: `Here are the three definitions. A block d dominates n when every path from the entry to n goes through d, and every block dominates itself. d strictly dominates n when it dominates n and is a different block. The immediate dominator of n, idom of n, is the strict dominator closest to n. Every other strict dominator of n also dominates it. Every block except the entry has exactly one.`,
        },
        {
          at: 'Watch B3: two ways lead into it',
          say: `Now try the CFG below. Watch B3. Control can come into it through B2 or through B7, so neither of those dominates B3. Only the blocks that every way in must pass, B0 and B1, dominate it.`,
        },
        {
          figure: 'Who dominates whom',
          say: `Each box is a basic block, and each arrow is a possible jump. The curved arrow from B3 back to B1 closes a loop. Click a block, B3 for example. Its dominators light up green, its immediate dominator gets a tag, and the faded blocks are the ones some path can avoid.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'A block dominates n if it is n itself',
          say: `How do we compute dominators? A block dominates n if it is n itself, or if it dominates ALL of n's predecessors. Whichever way control comes into n, it has already passed that block. This gives us one equation for each block.`,
        },
        {
          at: 'Solve by starting every other set at',
          say: `The entry's Dom set holds only the entry. For any other block n, the Dom set is n itself, together with the intersection of its predecessors' Dom sets. To solve this, start every other set at all blocks, then recompute until nothing changes. The sets only ever shrink, so the process stops.`,
        },
        {
          at: 'no set changed in a whole round',
          say: `This is the pseudocode. Set the entry's Dom set to just the entry, and every other block's to all blocks. Then repeat rounds. In each round, visit every block except the entry in reverse postorder, and replace its set with the block itself plus the intersection over its predecessors. Stop after a whole round in which no set changed.`,
        },
        {
          at: 'visits a block after all its predecessors except those',
          say: `Reverse postorder is the reverse of the order in which a depth-first search finishes blocks. It visits each block after all of its predecessors, except the ones that reach it through a back edge. So information flows forward in a single sweep. Let's step through it.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: ITER,
          step: 0,
          say: `To start, the Dom set of B0 is just B0, because only the entry dominates the entry. Every other block starts at all blocks, the most it could be. The visiting order is B0, B1, B5, B8, B6, B7, B2, B3, B4, so a block usually comes after its predecessors.`,
        },
        {
          figure: ITER,
          step: 1,
          say: `First, B1. It has two predecessors, B0 and B3, so we intersect their sets. B3 is still at all blocks, so the result comes from B0. Adding B1 itself, Dom of B1 is B0 and B1.`,
        },
        {
          figure: ITER,
          step: 2,
          say: `B5 has one predecessor, B1. Whatever dominates B1 also dominates B5. So Dom of B5 is B0, B1 and B5.`,
        },
        {
          figure: ITER,
          step: 3,
          say: `B8 has one predecessor, B5. So Dom of B8 is the set for B5 plus B8 itself: B0, B1, B5 and B8.`,
        },
        {
          figure: ITER,
          step: 4,
          say: `B6 also has the single predecessor B5. So Dom of B6 is B0, B1, B5 and B6.`,
        },
        {
          figure: ITER,
          step: 5,
          say: `B7 has two predecessors, B6 and B8. Intersecting their sets keeps only what they share: B0, B1 and B5. Adding B7 gives B0, B1, B5 and B7. Neither B6 nor B8 dominates B7.`,
        },
        {
          figure: ITER,
          step: 6,
          say: `B2 has one predecessor, B1. So Dom of B2 is B0, B1 and B2.`,
        },
        {
          figure: ITER,
          step: 7,
          say: `B3 has two predecessors, B2 and B7. Their sets share only B0 and B1. So Dom of B3 is B0, B1 and B3. This is the join we saw earlier.`,
        },
        {
          figure: ITER,
          step: 8,
          say: `B4 has one predecessor, B3. So Dom of B4 is B0, B1, B3 and B4.`,
        },
        {
          figure: ITER,
          step: 9,
          say: `That ends round one. B1, B5, B8, B6, B7, B2, B3 and B4 all changed, so we go around again.`,
        },
        {
          figure: ITER,
          step: 10,
          say: `Round two recomputes every block, and nothing changes, so the sets are final. Reverse postorder made one round enough here. The loop's back edge only fed in all blocks, which the intersection ignores. The second round just confirms the result.`,
        },
        {
          at: 'intersects by walking up the tree',
          say: `Each round costs big-Oh of n set operations, each one big-Oh of n. Most compilers use the version by Cooper, Harvey and Kennedy. It stores only idom of n and intersects by walking up the tree, and on real CFGs it needs very few rounds. On huge graphs, Lengauer and Tarjan's algorithm wins: big-Oh of m times alpha of m and n, which is nearly linear.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'So the strict dominators of n form a chain',
          say: `Suppose two blocks both strictly dominate n. Then one of them dominates the other: on any path to n, the one passed later is dominated by the one passed earlier. So the strict dominators of n form a chain, and the last link of that chain is idom of n. Draw an edge from idom of n to n for every block, and you get a tree.`,
        },
        {
          figure: TREE,
          step: 0,
          say: `Here are the finished Dom sets. For each block, the immediate dominator is the strict dominator closest to it. That is the one whose own Dom set is the largest.`,
        },
        {
          figure: TREE,
          step: 1,
          say: `Now draw the green edges. B0 is the idom of B1. B1 is the idom of B5, B2 and B3. B5 is the idom of B8, B6 and B7. B3 is the idom of B4. Every block except the entry gets exactly one edge, so the edges form a tree.`,
        },
        {
          figure: TREE,
          step: 2,
          say: `This is the dominator tree. Dom of n is exactly the path from B0 down to n, so an ancestor is a dominator. Look at B3. It is reached from B2 and from B7, so its parent in the tree is B1, which is not even one of its predecessors.`,
        },
        {
          at: 'the tree stores every Dom set in',
          say: `This is the key fact. In the dominator tree, d dominates n exactly when d is an ancestor of n, or n itself. So the tree stores every Dom set in big-Oh of n space, and asking whether d dominates n becomes a simple ancestor test.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'control returns to a block it must already have passed',
          say: `Finally, loops. An edge from t to h is a back edge when its head h dominates its tail t: control returns to a block it must already have passed. Each back edge defines a natural loop with header h. The loop is h plus every block that can reach t without going through h. This is how compilers find loops without ever seeing a while in the source.`,
        },
        {
          figure: 'A back edge and its natural loop',
          step: 0,
          say: `The edge from B3 to B1 is a back edge, because its head, B1, dominates its tail, B3. Every other edge here goes to a block that its tail does not dominate.`,
        },
        {
          figure: 'A back edge and its natural loop',
          step: 1,
          say: `Its natural loop is the header B1, plus every block that can reach B3 without passing B1. That gives B1, B2, B3, B5, B6, B7 and B8. B4 and B0 are outside the loop.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint on a new CFG. Next, we'll look at dominance frontiers.`,
        },
      ],
    },
  ],
};
