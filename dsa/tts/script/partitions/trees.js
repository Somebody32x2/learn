/** Narration for "Clusters as trees" (partitions/src/lessons/trees.js). Format: tts/README.md. */
const FIG = 'The same unions, two ways';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'The sequence version made find free and paid in union.',
          say: `The sequence version made find free and paid for it in union. Now we turn that around: make union cheap, and let find do a little work. Each cluster becomes a tree of positions. Each position stores just two things, its element and a reference to its parent. The root's parent is the root itself, and the root is the cluster's leader. No node points to its children: nothing ever walks down.`,
        },
        {
          at: 'Number the elements 0 to n',
          say: `If we number the elements from zero to n minus one, the whole forest is just one array, parent of x. We add a second array, size of x, for the union by size rule we'll meet below.`,
        },
        {
          at: 'a root is its own parent',
          say: `Here is the pseudocode. makeCluster sets the parent of x to x itself, and its size to one: a root is its own parent. find starts at x and keeps moving to the parent until it reaches a node whose parent is itself. That node is the root, and find returns it.`,
        },
        {
          at: 'already one cluster',
          say: `union of p and q first finds both roots. If they are the same root, p and q are already in one cluster, so there is nothing to do. Otherwise, if the first root's tree is larger, the second root goes under it. If not, the first root goes under the second. Either way, the new top root's size becomes the sum of both sizes.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Which root goes under',
          say: `So the real question in this chapter is simple: when two trees merge, which root goes under which?`,
        },
        {
          at: 'one pointer and one size',
          say: `Linking is big-Oh of one: change one pointer and one size. All the cost is in the two finds, which climb as far as the tree is tall. The naive union always hangs the first root under the second, and it can build a long chain. Union by size, the rule in the code, puts the root of the cluster with fewer elements under the other root and adds the sizes. Let's run the same unions both ways.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: FIG,
          step: 0,
          say: `We start with makeCluster for x from 0 to 7. That gives eight clusters of one element each. Every element is the root of its own tree, its own cluster's leader, so its parent is itself.`,
        },
        {
          figure: FIG,
          step: 1,
          say: `First, union of 0 and 1. Find both roots: 0 is a root, and 1 is a root. They are two different roots, so there are two clusters to merge.`,
        },
        {
          figure: FIG,
          step: 2,
          say: `With the naive rule, the first root always goes under the second. So the parent of 0 becomes 1. Only one pointer changes, which is big-Oh of one once the roots are known.`,
        },
        {
          figure: FIG,
          step: 3,
          say: `Next, union of 1 and 2. Find both roots: 1 is now the root of its tree, and 2 is a root on its own. Two different roots, so we merge.`,
        },
        {
          figure: FIG,
          step: 4,
          say: `Naive union again: the root 1 goes under the root 2. Now the parent of 1 is 2, and the chain from 0 is two pointers long.`,
        },
        {
          figure: FIG,
          step: 5,
          say: `Then union of 2 and 3. Both 2 and 3 are roots, so once again there are two different clusters that need to be merged into one.`,
        },
        {
          figure: FIG,
          step: 6,
          say: `The naive rule puts 2 under 3, so the parent of 2 becomes 3. Notice the chain getting taller: 0, then 1, then 2, then 3.`,
        },
        {
          figure: FIG,
          step: 7,
          say: `Now a fresh pair: union of 4 and 5. Find both roots: 4 is a root, and 5 is a root. Two different clusters to merge.`,
        },
        {
          figure: FIG,
          step: 8,
          say: `Naive union hangs 4 under 5, so the parent of 4 becomes 5. That gives us a small tree of two elements beside the chain.`,
        },
        {
          figure: FIG,
          step: 9,
          say: `Next, union of 3 and 5. Here, 3 is the root of the four-element chain, and 5 is the root of the two-element tree. Two different roots.`,
        },
        {
          figure: FIG,
          step: 10,
          say: `The naive rule doesn't look at sizes. It simply puts the first root, 3, under the second, 5. So the big chain now hangs below a smaller tree's root.`,
        },
        {
          figure: FIG,
          step: 11,
          say: `Then union of 6 and 7. Both are still roots of one-element trees, so these are two different clusters that we need to merge.`,
        },
        {
          figure: FIG,
          step: 12,
          say: `Naive union hangs 6 under 7, so the parent of 6 becomes 7. Once more, a single pointer change, big-Oh of one.`,
        },
        {
          figure: FIG,
          step: 13,
          say: `The last union is union of 5 and 7. Find both roots: 5 leads the big tree of six elements, and 7 leads the tree of two. Two different roots.`,
        },
        {
          figure: FIG,
          step: 14,
          say: `And the naive rule puts 5 under 7, so the parent of 5 becomes 7. All eight elements now form one cluster with 7 as its leader.`,
        },
        {
          figure: FIG,
          step: 15,
          say: `Finally, find of 0. It follows parent pointers up: 0, 1, 2, 3, 5, and then 7. That is five hops to reach the leader, 7. Now switch the figure to union by size and play it again. Watch the size pills above the roots, and compare the height badge at the end.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Same operations, same clusters, different shapes',
          say: `Same operations, and the same clusters at the end, but very different shapes. The naive union ends at height 5. Union by size ends at height 2, and the final find climbs only that far.`,
        },
        {
          at: 'Follow one element x',
          say: `Why does union by size stay short? Follow one element x. Its depth grows by one only when its root goes under another root, and with union by size, that other tree is at least as large. So each time x sinks one level, its tree at least doubles. A tree holds at most n elements, so that happens at most log base two of n times. Every find and every union is big-Oh of log n.`,
        },
        {
          at: 'When both clusters have the same size',
          say: `What about ties? When both clusters have the same size, either root may go under, and the doubling argument still holds. In this course, the code and every figure send the FIRST root under the second, just like the naive rule. Some presentations keep the first root on top instead, so check which rule a question uses. The leader changes, but the cluster does not.`,
        },
        {
          at: 'works on positions anywhere in their trees',
          say: `A warning: union of p and q works on positions anywhere in their trees. It finds the two roots first, and links those. If you linked p directly under q, you would cut p off from its own root and split a cluster apart.`,
        },
        {
          at: 'an upper bound on its height',
          say: `Another common rule is union by rank. Each root keeps a rank, an upper bound on its height. The root with lower rank goes under the other, and on a tie, the new root's rank goes up by one. The same doubling argument gives height at most log base two of n. Size has one advantage: it also tells you how big every cluster is.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, we'll make find even faster with path compression, and meet log star of n.`,
        },
      ],
    },
  ],
};
