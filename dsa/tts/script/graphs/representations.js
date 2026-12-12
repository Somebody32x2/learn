/** Narration for "Storing a graph" (graphs/src/lessons/representations.js). Format: tts/README.md. */
const FIG = 'One graph, four structures';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'A graph structure stores vertices and edges as objects',
          say: `A graph structure stores vertices and edges as objects. Each one can carry an element, like a name or a weight. The structure then answers questions about them. Here are the questions that matter most to algorithms.`,
        },
        {
          at: 'the edge from u to v, or null if there is none',
          say: `First, counts and iterations: numVertices and numEdges, and loops over all vertices or all edges. Then getEdge, which returns the edge from u to v, or null if there isn't one. Then degrees, outDegree and inDegree, and the edges themselves, outgoingEdges and incomingEdges. In an undirected graph, both of those just mean the edges touching v. Finally, updates: insert a vertex or an edge, remove an edge, or remove a vertex along with all its edges.`,
        },
        {
          at: ['Four classic structures, from least to most organized', 'one unordered list of all vertices and one of all edges'],
          say: `There are four classic structures, from least to most organized. The edge list is the simplest: one unordered list of all the vertices, and one of all the edges. Each edge knows its two ends, but no vertex knows its edges. The adjacency list keeps that edge list and adds, for every vertex, a list of its incident edges. In a directed graph, that means two lists per vertex, one outgoing and one incoming.`,
        },
        {
          at: 'each vertex keeps a hash map from the neighbor',
          say: `The adjacency map is the same idea, but each vertex keeps a hash map. Its key is the neighbor at the other end, and its value is the edge. <short pause> Finally, the adjacency matrix numbers the vertices from zero to n minus one and keeps an n by n table. The cell in row u, column v holds the edge from u to v, or nothing. An undirected graph fills both cells, u v and v u.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: FIG,
          step: 0,
          say: `This figure stores one small graph in each of the four structures. We start by asking for the incident edges of B, using an adjacency list. Each vertex keeps a list of its incident edges, so we just walk B's list.`,
        },
        {
          figure: FIG,
          step: 1,
          say: `The first entry in B's list is A. That is a real edge, so we report edge B A. It turns green, which marks an entry that was reported.`,
        },
        {
          figure: FIG,
          step: 2,
          say: `The next entry in B's list is C. Report edge B C. Notice that nothing is wasted here: every entry we read is part of the answer.`,
        },
        {
          figure: FIG,
          step: 3,
          say: `The last entry is D, so we report edge B D. That makes exactly three entries, the degree of B. So the cost is big-Oh of the degree, which is the best possible. <short pause> Now switch the structure to the adjacency matrix and ask the same question. The badge counts the entries looked at, and faint entries were read for nothing.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'is the degree of v. Hash maps give expected times',
          say: `Now the running times. In the table, d sub v is the degree of v. Times that rely on hash maps are expected times. A removal is handed the edge or vertex object itself. That object remembers its place in every list it belongs to, so the removal never has to search.`,
        },
        {
          at: 'numVertices, numEdges',
          say: `Start with space. The edge list, adjacency list and adjacency map all take big-Oh of n plus m. The matrix takes n squared. Counting vertices and edges is constant time in all four. Listing all vertices costs big-Oh of n, and listing all edges costs big-Oh of m. For getEdge, an edge list costs big-Oh of m, an adjacency list the smaller of the two degrees, and a map or matrix constant time.`,
        },
        {
          at: 'outgoingEdges(v), incomingEdges(v)',
          say: `Degrees cost big-Oh of m with an edge list, constant time with a list or map, and big-Oh of n with a matrix. Listing the edges at v follows the same pattern. It costs big-Oh of m for the edge list, the degree of v for a list or map, and big-Oh of n for a matrix.`,
        },
        {
          at: 'insertEdge(u, v, x), removeEdge(e)',
          say: `Now the updates. Inserting a vertex is constant time, except in the matrix, where it costs n squared. Removing a vertex costs big-Oh of m for the edge list, the degree of v for a list or map, and n squared for the matrix. Inserting or removing an edge is constant time in all four.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Reading the table row by row', 'is the simplest and fine for algorithms'],
          say: `Let's read the table row by row. The edge list is the simplest, and it is fine for algorithms that only ever sweep over all the edges, like Kruskal's, later on. But any question about a single vertex means scanning all m edges.`,
        },
        {
          at: 'own list answers degree and incident-edge questions',
          say: `The adjacency list fixes that. A vertex's own list answers degree and incident-edge questions in time proportional to the answer. But getEdge still has to search through a list.`,
        },
        {
          at: 'also makes getEdge one hash lookup',
          say: `The adjacency map also turns getEdge into a single hash lookup, at no extra asymptotic space. It is optimal in every row of the table, so it is the DEFAULT choice.`,
        },
        {
          at: 'gives O(1) getEdge without hashing',
          say: `The adjacency matrix gives constant-time getEdge without any hashing. But it pays n squared space, whatever m is. It needs big-Oh of n to list one vertex's edges. And adding or removing a vertex costs n squared, because the whole table has to be rebuilt at a new size.`,
        },
        {
          at: 'Sparse or dense',
          say: `Most graphs met in practice are sparse: m is big-Oh of n, as in road maps or the web. A list or map then uses big-Oh of n space, and a traversal costs big-Oh of n plus m, which is just big-Oh of n. A matrix fits only dense graphs, where m is close to n squared anyway, or very small graphs. Every running time in the next chapters assumes an adjacency list or map.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, we'll put these structures to work in depth-first and breadth-first search.`,
        },
      ],
    },
  ],
};
