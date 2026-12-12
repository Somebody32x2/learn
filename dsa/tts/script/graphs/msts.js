/** Narration for "Minimum spanning trees" (graphs/src/lessons/msts.js). Format: tts/README.md. */
const CUT = 'Cuts along the way: the lightest crossing edge is always safe';
const PRIM = 'Prim-Jarník from A';
const KRUS = 'Kruskal, edge by edge';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Wire up n buildings, lay pipes between towns',
          say: `Imagine wiring up n buildings, laying pipes between towns, or linking the nodes of a network. Each possible connection has a cost. You want every site connected, and you want to pay as little as possible. In a connected, undirected graph with edge weights, a spanning tree is a set of edges that connects all n vertices and has no cycle. It always has exactly n minus one edges. A minimum spanning tree, or MST, is one whose total weight is as small as possible.`,
        },
        {
          at: 'An optimal set of connections never contains a cycle',
          say: `Why is the answer a tree? An optimal set of connections never contains a cycle. If you drop the heaviest edge of a cycle, everything stays connected, and the cost goes down or stays the same. A graph can have a huge number of spanning trees, so trying them all is hopeless. Instead, two greedy algorithms find an MST quickly, and both of them rest on one fact.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'splits the vertices into two nonempty groups',
          say: `That fact is about cuts. A cut splits the vertices into two nonempty groups, S and V minus S. An edge crosses the cut when its two ends are on different sides. Any spanning tree has to use at least one crossing edge. Otherwise the two sides would not be connected.`,
        },
        {
          at: 'For any cut, a lightest edge crossing it',
          say: `The cut property says this: for any cut, a lightest edge crossing it belongs to some minimum spanning tree. If all weights are distinct, it belongs to every one. <short pause> Here is why. Take an MST T that lacks that edge e, from u to v. T has a path from u to v, and that path crosses the cut along some edge f. Swap f out and e in. The result is still a spanning tree, and since e weighs at most as much as f, it is no heavier.`,
        },
        {
          figure: CUT,
          step: 0,
          say: `Let's watch a series of cuts. S is shaded light blue. Here S is just A, against the other six vertices. Two edges cross: AB with weight 5, and AC with weight 8. The darkest blue edge is the lightest one, AB, and it belongs to a minimum spanning tree.`,
        },
        {
          figure: CUT,
          step: 1,
          say: `Now S is A and B, against the other five. Four edges cross this cut: BD 7, AC 8, BC 9, and BE 10. The lightest is BD, weight 7, so BD is safe.`,
        },
        {
          figure: CUT,
          step: 2,
          say: `Add D to S. Now six edges cross: CD 3, DE 6, AC 8, BC 9, BE 10, and DF 11. The lightest, CD with weight 3, belongs to a minimum spanning tree.`,
        },
        {
          figure: CUT,
          step: 3,
          say: `With C in S as well, four edges cross: DE 6, BE 10, DF 11, and CF 12. The lightest is DE, weight 6. The green edges are the ones chosen at earlier cuts.`,
        },
        {
          figure: CUT,
          step: 4,
          say: `Add E to S. The crossing edges are now EF 2, EG 4, DF 11, and CF 12. The lightest is EF, with weight 2, so it is safe too.`,
        },
        {
          figure: CUT,
          step: 5,
          say: `Finally only G is left outside. Two edges cross: FG with weight 1, and EG with weight 4. The lightest, FG, belongs to a minimum spanning tree. That makes six cuts and six safe edges.`,
        },
        {
          at: 'Both algorithms below add one edge at a time',
          say: `Both algorithms in this chapter work the same way. They add one edge at a time, and it is always the lightest edge across some cut that no chosen edge crosses yet. By the cut property, every edge they add is safe, so they end with a minimum spanning tree.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Start from any root vertex',
          say: `First, Prim-Jarník, which grows one tree. Start from any root vertex. The vertices joined so far form a cloud, and the cut is the cloud against everything else. At each step, add the lightest edge leaving the cloud, along with the vertex at its far end. To find that edge fast, every vertex outside the cloud keeps a key: the weight of the cheapest edge known from the cloud to it. The keys live in a priority queue. It's the same loop as Dijkstra, except that a key is one edge weight, not a path length.`,
        },
        {
          at: 'priority queue of all vertices, by key',
          say: `In the pseudocode, the root gets key zero and every other vertex gets infinity, and all of them go into a priority queue by key. While the queue is not empty, removeMin gives the next vertex u to join the cloud. Unless u is the root, the edge from its parent to u joins the tree. Then, for each edge from u to a vertex z still in the queue, if that edge is lighter than z's key, lower z's key, make u its parent, and update the queue.`,
        },
        {
          figure: PRIM,
          step: 0,
          say: `Let's run it from A. A's key is zero, and every other key is infinity. The number beside each vertex is its key, and the queue below is kept in key order.`,
        },
        { figure: PRIM, step: 1, say: `removeMin returns the root, A. It joins the cloud with no edge, since it is the starting point. Now we look at A's edges.` },
        { figure: PRIM, step: 2, say: `Edge AB weighs 5, which is less than B's key of infinity. So B can now join through A more cheaply. Set B's key to 5.` },
        { figure: PRIM, step: 3, say: `Edge AC weighs 8, also less than infinity. C can join through A, so set C's key to 8.` },
        {
          figure: PRIM,
          step: 4,
          say: `removeMin returns B, with key 5. Edge AB is the lightest edge leaving the cloud, so it joins the tree. The tree weight is 5. Now look at B's edges to vertices outside the cloud.`,
        },
        { figure: PRIM, step: 5, say: `Edge BC weighs 9. That is no cheaper than C's current key of 8, so nothing changes.` },
        { figure: PRIM, step: 6, say: `Edge BD weighs 7, less than D's key of infinity. D can now join through B, so set D's key to 7.` },
        { figure: PRIM, step: 7, say: `Edge BE weighs 10, also less than infinity. E can now join through B, so set E's key to 10.` },
        {
          figure: PRIM,
          step: 8,
          say: `removeMin returns D, with key 7. Edge BD is the lightest edge leaving the cloud, so it joins the tree. Tree weight 12. Now look at D's edges.`,
        },
        { figure: PRIM, step: 9, say: `Edge DC weighs 3, less than C's key of 8. C can join more cheaply through D, so its key drops to 3.` },
        { figure: PRIM, step: 10, say: `Edge DE weighs 6, less than E's key of 10. E can join more cheaply through D, so its key drops to 6.` },
        { figure: PRIM, step: 11, say: `Edge DF weighs 11, less than F's key of infinity. F can now join through D, so its key becomes 11.` },
        {
          figure: PRIM,
          step: 12,
          say: `removeMin returns C, with key 3. Edge DC is now the lightest edge leaving the cloud, so it joins the tree. Tree weight 15. Next, C's edges.`,
        },
        { figure: PRIM, step: 13, say: `Edge CF weighs 12. That is no cheaper than F's key of 11, so nothing changes.` },
        {
          figure: PRIM,
          step: 14,
          say: `removeMin returns E, with key 6. Edge DE joins the tree, bringing the tree weight to 21. Now look at E's edges.`,
        },
        { figure: PRIM, step: 15, say: `Edge EF weighs 2, less than F's key of 11. F can join more cheaply through E, so its key drops to 2.` },
        { figure: PRIM, step: 16, say: `Edge EG weighs 4, less than G's key of infinity. G can now join through E, so its key becomes 4.` },
        {
          figure: PRIM,
          step: 17,
          say: `removeMin returns F, with key 2. Edge EF is the lightest edge leaving the cloud, so it joins the tree. Tree weight 23.`,
        },
        { figure: PRIM, step: 18, say: `Edge FG weighs 1, less than G's key of 4. G can join more cheaply through F, so its key drops to 1.` },
        {
          figure: PRIM,
          step: 19,
          say: `removeMin returns G, with key 1. Edge FG joins the tree, for a tree weight of 24. G has no edges left to vertices outside the cloud.`,
        },
        {
          figure: PRIM,
          step: 20,
          say: `Every vertex is now in the cloud. The green edges form a minimum spanning tree, with a total weight of 24.`,
        },
        {
          at: 'From A the tree grows in the order',
          say: `So, starting from A, the tree grows in the order A, B, D, C, E, F, G, and its total weight is 24.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Kruskal does not grow from one place',
          say: `Kruskal works differently: it does not grow from one place. Start with n separate clusters, one vertex each. Look at the edges from lightest to heaviest. An edge whose ends are in different clusters is the lightest edge leaving either cluster, because every lighter edge was already looked at. By the cut property it is safe, so keep it and merge the two clusters. An edge inside one cluster would close a cycle, so skip it. Stop after n minus one edges.`,
        },
        {
          at: 'vertex v: makeCluster(v)',
          say: `The pseudocode is short. First, make a cluster for each vertex. Then go through the edges in order of weight. If find gives different clusters for the two ends, add the edge to the tree and union the clusters. Once the tree has n minus one edges, stop and return it.`,
        },
        {
          at: 'Keeping track of the clusters is the job',
          say: `Keeping track of the clusters is the job of a partition structure, also called union-find. Its three operations are makeCluster, union and find. The chapter on disjoint partitions and union-find builds it two ways and times them. In the figure, the pill above each vertex names its cluster.`,
        },
        {
          figure: KRUS,
          step: 0,
          say: `Every vertex starts as its own cluster. Its pill names its cluster's root in the union-find forest. The 12 edges are sorted by weight in the row below.`,
        },
        {
          figure: KRUS,
          step: 1,
          say: `Edge FG, weight 1. find of F is F, and find of G is G, so they are different clusters. It's the lightest edge leaving F's cluster, so it is safe. Keep it and union the two clusters.`,
        },
        {
          figure: KRUS,
          step: 2,
          say: `Edge EF, weight 2. find of E is E, and find of F is G. These are different clusters, so EF is safe. Keep it and union.`,
        },
        {
          figure: KRUS,
          step: 3,
          say: `Edge CD, weight 3. find of C is C, and find of D is D. Different clusters again, so keep CD and union them.`,
        },
        {
          figure: KRUS,
          step: 4,
          say: `Edge EG, weight 4. This time find of E and find of G are both G. Kept edges already join E and G, so this one would close a cycle. Skip it. It is drawn faint.`,
        },
        {
          figure: KRUS,
          step: 5,
          say: `Edge AB, weight 5. find of A is A, and find of B is B. Different clusters, so AB is the lightest edge leaving A's cluster. Keep it.`,
        },
        {
          figure: KRUS,
          step: 6,
          say: `Edge DE, weight 6. find of D is D, and find of E is G. Different clusters, so DE is safe. Keep it and union the two clusters.`,
        },
        {
          figure: KRUS,
          step: 7,
          say: `Edge BD, weight 7. find of B is B, and find of D is G. Different clusters: keep it. That makes n minus one, or six, edges, and the tree spans every vertex. Done, with a total weight of 24.`,
        },
        {
          figure: KRUS,
          step: 8,
          say: `The minimum spanning tree is FG, EF, CD, AB, DE, and BD, with weight 24. Green edges were kept, and the faint one was skipped.`,
        },
        {
          at: 'found in a different order',
          say: `So Kruskal keeps FG, EF, CD, AB, DE and BD. That is the same tree Prim-Jarník found, with weight 24. It was just found in a different order.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'For a connected graph with n vertices and m edges',
          say: `Now the running times. Take a connected graph with n vertices and m edges, so m is at least n minus one, stored as adjacency lists.`,
        },
        {
          at: 'sorting m edges dominates',
          say: `Prim-Jarník with a heap does n removeMins and up to m key changes, each big-Oh of log n, for big-Oh of m log n in total. With an unsorted array, each removeMin scans n slots, but a key change is constant time, so the total is big-Oh of n squared. In Kruskal with union-find, sorting the m edges dominates, since finds and unions are nearly constant each. That gives big-Oh of m log n.`,
        },
        {
          at: 'Sorting costs O(m log m)',
          say: `Sorting costs big-Oh of m log m, which is big-Oh of m log n, because m is less than n squared. So pick the heap version or Kruskal for sparse graphs, and the array version when m is near n squared. And if the graph is not connected, Kruskal run to the end of the edge list gives a minimum spanning forest, with one tree per component.`,
        },
        {
          at: 'minimizes the total weight of the whole network',
          say: `One warning. An MST minimizes the total weight of the WHOLE network, not the distance between any two vertices. The tree path between two sites can be much longer than the shortest path. For distances, see the shortest paths chapter.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint on minimum spanning trees.`,
        },
      ],
    },
  ],
};
