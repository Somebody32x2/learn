/** Narration for "Dijkstra’s algorithm" (dijkstra/src/lessons/dijkstra.js). Format: tts/README.md. */
const NEG = 'One negative edge is enough to break it';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'The length of a path is the sum of its weights',
          say: `In a weighted graph, every edge carries a number, its weight. It could be a travel time, a cost, or a delay. The length of a path is the sum of its weights. The distance from s to v is the length of the shortest path between them, or infinity if there is none. The single-source problem asks for the distance from one source, s, to every vertex.`,
        },
        {
          at: 'Breadth-first search solves this when every edge counts as 1',
          say: `Breadth-first search already solves this when every edge counts as one. It finds vertices in order of how many edges away they are. With weights, though, the path with the fewest edges is often not the shortest. Dijkstra's algorithm keeps the idea of finding vertices in order of distance, but it uses a priority queue to pick the next vertex. It needs every weight to be zero or more.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'the length of the shortest path to v found so far',
          say: `Every vertex v carries a label, dist of v. It is the length of the shortest path to v found so far. It starts at zero for the source and infinity for everything else, and it only ever goes down. Labels improve by relaxing an edge from u to z, with weight w.`,
        },
        {
          at: 'Going to u and then along the edge is shorter',
          say: `Relaxing an edge is one test. If dist of u, plus w, is less than dist of z, then set dist of z to dist of u plus w. In words: going to u and then along this edge beats the best route to z known so far, so use it.`,
        },
        {
          at: 'adds it to the cloud, and relaxes its outgoing edges',
          say: `The algorithm keeps a cloud of vertices whose dist is final. Each round, it takes the vertex outside the cloud with the SMALLEST dist. It adds that vertex to the cloud and relaxes its outgoing edges.`,
        },
        {
          at: 'a priority queue of all vertices, keyed by dist',
          say: `Here it is as pseudocode. The source gets the label zero and every other vertex gets infinity, and all vertices go into a priority queue keyed by dist. While the queue is not empty, removeMin gives the next vertex u. Its dist is now final, so u joins the cloud. Then the algorithm relaxes each edge from u to a vertex z still in the queue. If going through u is shorter, it lowers dist of z and calls replaceKey. At the end, it returns the labels.`,
        },
        {
          at: 'follow parents back from any vertex to read off its shortest path',
          say: `For each vertex, also remember which vertex last lowered its label. That vertex is its parent. The parent edges form a shortest-path tree. To read off the shortest path to any vertex, follow the parents back to the source.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Step through the run below',
          say: `Now step through a run from source A on six vertices. At the start, A has dist zero and the rest have infinity. All six are in the queue, and the cloud is empty. removeMin returns A, with zero, and A joins the cloud. Relaxing its two edges sets B to 4 and C to 2, both coming from A.`,
        },
        {
          at: 'it first gets 4 straight from A, then 3 through C',
          say: `Next, removeMin returns C, with 2. Watch B here. The edge from C to B has weight 1, and 2 plus 1 is 3, which is less than 4. So B drops from 4 to 3, and its best route now comes from C. The edge from C to E, weight 10, sets E to 12.`,
        },
        {
          at: 'Watch B',
          say: `Then B comes out with 3, and its edge to D gives D a dist of 8. D comes out next, with 8. Through D, E drops from 12 to 10, because 8 plus 2 is 10. F gets 14.`,
        },
        {
          at: 'and the parent edges form a',
          say: `E comes out with 10. Its edge back to B is skipped, because B is already in the cloud. The edge to F gives 10 plus 3, which is 13 and beats 14. Finally F leaves with 13, and it has no outgoing edges. Done: the green edges form the shortest-path tree from A. Try picking F as the source. From F, nothing else is reachable.`,
        },
        {
          at: 'Why a vertex is finished when it leaves the queue',
          say: `Why is a vertex finished the moment it leaves the queue? Suppose removeMin returns u, but some path P to u is shorter than dist of u. P starts at the source, inside the cloud, and ends at u, outside it. Let y be the first vertex on P outside the cloud, and let x be the one just before it.`,
        },
        {
          at: 'Then y had a smaller key than u',
          say: `x is in the cloud, so its edge to y was relaxed when x was removed. That means dist of y is at most the length of P up to y. Weights are zero or more, so the rest of P adds nothing negative. So dist of y is less than dist of u, and removeMin would have returned y instead. <short pause> That is a contradiction, so dist of u is the true distance.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'the rest of a path never makes it shorter',
          say: `That argument used one fact about weights: continuing along a path never makes it shorter. Drop that fact, and the algorithm finishes a vertex too early. Here is a graph with three vertices and one negative edge.`,
        },
        {
          figure: NEG,
          step: 0,
          say: `Start from S. dist of S is zero, and A and B are both infinity. All three vertices go into the queue, and the cloud is empty.`,
        },
        {
          figure: NEG,
          step: 1,
          say: `removeMin returns S, with zero, the smallest key in the queue. S joins the cloud, and we relax its two outgoing edges.`,
        },
        {
          figure: NEG,
          step: 2,
          say: `First, S to A, with weight 2. Zero plus 2 is 2, which is less than infinity. So dist of A becomes 2, and the best route to A comes from S.`,
        },
        {
          figure: NEG,
          step: 3,
          say: `Then S to B, with weight 3. Zero plus 3 is 3, which is less than infinity, so dist of B becomes 3. It also comes from S.`,
        },
        {
          figure: NEG,
          step: 4,
          say: `Now removeMin returns A, with 2, the smallest key. A joins the cloud, and its dist of 2 is declared final. A has no outgoing edges.`,
        },
        {
          figure: NEG,
          step: 5,
          say: `Next, removeMin returns B, with 3, the smallest key left. B joins the cloud, and we relax its one outgoing edge.`,
        },
        {
          figure: NEG,
          step: 6,
          say: `That edge goes from B to A, with weight minus 2. A is already in the cloud, so the edge is skipped. Yet 3 plus minus 2 is 1, which is shorter than 2. That is only possible because the weight is negative.`,
        },
        {
          figure: NEG,
          step: 7,
          say: `The run is done, but dist of A is WRONG. It says 2, while the path through B costs 1. A finished vertex is never updated, so Dijkstra missed it.`,
        },
        {
          at: 'before B was even processed, and a finished vertex is never updated',
          say: `So Dijkstra is only correct when every weight is zero or more. The path S, B, A costs 3 plus minus 2, which is 1. But A left the queue with 2 before B was even processed, and a finished vertex is never updated. Graphs with negative edges need a different algorithm: Bellman-Ford, which relaxes every edge n minus 1 times.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'each vertex is removed once and each edge is relaxed once',
          say: `Now the running time. Take n vertices, m edges, and adjacency lists. Each vertex is removed once, and each edge is relaxed once, from its tail. An undirected edge is looked at from both ends, which is still a constant number of times. We use an adaptable heap, where every entry knows its own index, so replaceKey can up-heap it in place.`,
        },
        {
          at: 'scan an adjacency list entry',
          say: `Add it up. Inserting every vertex takes n operations, each big-Oh of log n. removeMin also runs n times, at log n each. replaceKey runs whenever a label goes down, at most m times, again log n each. Scanning the adjacency lists is m steps of constant work. The total is big-Oh of n plus m, times log n.`,
        },
        {
          at: 'for the labels and the queue',
          say: `Space is big-Oh of n plus m for the graph, plus big-Oh of n for the labels and the queue. That is all the memory the algorithm needs.`,
        },
        {
          at: 'Without replaceKey',
          say: `What if your priority queue cannot change a key? Many library queues can't, including Java's PriorityQueue. Instead, insert a fresh entry for z every time its label goes down. When removeMin returns an entry for a vertex already in the cloud, throw it away, because it is stale. The queue then holds up to m plus 1 entries, so its space grows to big-Oh of m. But log m is at most two log n, so the time stays big-Oh of n plus m, times log n.`,
        },
        {
          sel: '.quiz',
          say: `Now take the checkpoint. You will run Dijkstra by hand on a new graph, then answer questions on negative edges and running time.`,
        },
      ],
    },
  ],
};
