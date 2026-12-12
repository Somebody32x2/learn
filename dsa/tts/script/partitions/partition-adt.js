/** Narration for "The partition ADT" (partitions/src/lessons/adt.js). Format: tts/README.md. */
export default {
  sections: [
    {
      blocks: [
        {
          at: 'keeps a forest of trees and now and then merges',
          say: `Kruskal's algorithm keeps a forest of trees, and now and then it merges two neighbors. Behind that is a more general problem. We have n elements split into disjoint groups. Every element sits in exactly one group, and groups only ever grow, by merging. <short pause> Which computers can reach each other as cables get plugged in? Which pixels belong to the same blob? Which variables in a program must have the same type?`,
        },
        {
          at: 'data structure manages exactly this',
          say: `A partition data structure manages exactly this. Its groups are called clusters, so we don't confuse them with the Set ADT. A partition can't walk through a cluster, and it can't ask whether a cluster contains some element. It only needs to tell clusters apart. So each cluster has one designated element, its leader. Two elements are in the same cluster exactly when they have the same leader.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Three operations', 'one per element, so an operation reaches its element'],
          say: `The partition ADT has three operations, and it works with positions, one per element. That way, an operation reaches its element in big-Oh of one time, without searching for it.`,
        },
        {
          at: 'creates a new cluster holding only the new element x',
          say: `First, makeCluster of x creates a new cluster holding only x, and returns x's position. Second, union of p and q merges the cluster containing p with the cluster containing q. If they're already one cluster, nothing happens. Third, find of p returns the position of the leader of p's cluster.`,
        },
        {
          at: 'are p and q together',
          say: `So to ask whether p and q are together, check whether find of p equals find of q. You'll also see this structure called union-find, or disjoint sets. And the leader is sometimes called a representative.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'The structure is also called',
          say: `The next figure shows one partition of the elements 0 to 7. We start with makeCluster on each of them. Then we call union of 4 and 1, union of 1 and 0, union of 3 and 2, union of 6 and 2, and union of 7 and 6. That leaves three clusters. The first is 0, 1 and 4. The second is 2, 3, 6 and 7. The third is 5 on its own.`,
        },
        {
          at: 'The structure is also called',
          say: `In the Sequences view, each cluster is a list, and its first position is the leader: 1, 2 and 5. Every position refers back to its list. Now switch the figure to Trees. It holds the same clusters with the same leaders. The next two chapters build each of these structures.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['What it is for', 'is the classic user: every vertex starts with makeCluster'],
          say: `So what is it for? Kruskal's algorithm is the classic user. Every vertex starts with makeCluster. An edge from u to v is kept only when find of u differs from find of v, and keeping it calls union of u and v. Kruskal does up to two m finds and n minus one unions. How fast those are decides whether sorting the edges stays the slowest part.`,
        },
        {
          at: 'as edges arrive one by one',
          say: `The same pattern answers connectivity as edges arrive one by one. Call union on each edge, and compare finds to ask. It also labels connected regions in an image. And it decides equivalence. Given facts like a equals b and b equals c, union each pair. Then a equals c holds when their finds match. Compilers do exactly this to unify types.`,
        },
        {
          at: 'Two implementations ahead',
          say: `Two implementations lie ahead. Store each cluster as a sequence, and find is big-Oh of one, while union has to move positions. Store it as a tree of parent pointers, and union is big-Oh of one once the roots are known, while find has to climb. With the right rules, k operations cost big-Oh of k plus n log n for sequences, and big-Oh of k log star of n for trees.`,
        },
        {
          sel: '.quiz',
          say: `Try the checkpoint. Then we'll build the first version: clusters as sequences.`,
        },
      ],
    },
  ],
};
