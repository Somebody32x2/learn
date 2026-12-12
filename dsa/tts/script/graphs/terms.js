/** Narration for "Graphs and their vocabulary" (graphs/src/lessons/terms.js). Format: tts/README.md. */
const DEG = 'Count every degree, add them up';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'It is the shape of anything made of things and connections',
          say: `A graph is a set of vertices and a collection of edges, where each edge joins a pair of vertices. Graphs model anything made of things and connections: road maps, computer networks, friends on a social site, tasks that wait on other tasks. Throughout this topic, n is the number of vertices, and m is the number of edges.`,
        },
        {
          at: 'if it goes both ways, like a two-way street',
          say: `An edge from u to v is undirected if it goes both ways, like a two-way street. It is directed if it goes one way, from its origin u to its destination v, like a flight. If every edge is undirected, we have an undirected graph. If every edge is directed, we have a directed graph, or digraph. The figures draw directed edges as arrows.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Words for vertices and edges', 'The two vertices an edge joins are its'],
          say: `Now some vocabulary. The two vertices an edge joins are its end vertices, or endpoints. The edge is incident to each of them, and the two endpoints are adjacent to each other.`,
        },
        {
          at: 'is the number of edges incident to v',
          say: `The degree of a vertex v is the number of edges incident to v. In a directed graph we split this in two. The out-degree counts the edges leaving v, its outgoing edges. The in-degree counts the edges coming into v.`,
        },
        {
          at: 'An edge from a vertex to itself is a',
          say: `An edge from a vertex back to itself is a self-loop. Two edges with the same ends, and the same direction if they are directed, are parallel. A graph with neither is called simple. <short pause> Every graph in this part of the course is simple.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: DEG,
          step: 0,
          say: `Here is an undirected graph with 8 vertices and 7 edges. We'll visit each vertex, count the edges that touch it, which is its degree, and keep a running sum.`,
        },
        { figure: DEG, step: 1, say: `Vertex A has degree 2: it touches B and C. The running sum starts at 2.` },
        { figure: DEG, step: 2, say: `B has degree 3, because it touches A, C and D. The running sum climbs to 5.` },
        { figure: DEG, step: 3, say: `C also has degree 3: it touches A, B and D. The running sum is now 8.` },
        { figure: DEG, step: 4, say: `D has degree 3 as well, touching B, C and E. The running sum reaches 11.` },
        { figure: DEG, step: 5, say: `E has degree 1, since its only neighbour is D. The running sum is 12.` },
        { figure: DEG, step: 6, say: `F has degree 1: it touches only G. The running sum goes up to 13.` },
        { figure: DEG, step: 7, say: `G has degree 1 too, touching only F. The running sum is now 14.` },
        {
          figure: DEG,
          step: 8,
          say: `H has degree 0. No edge touches it, so we call it isolated. The running sum stays at 14.`,
        },
        {
          figure: DEG,
          step: 9,
          say: `The degrees add up to 14, which is two times 7, or two m. Every edge has two ends, so it gets counted once from each end, twice in total. That means the total is always even, so the number of odd-degree vertices is even too. Here there are 6. Switch the figure to Directed to see in- and out-degrees.`,
        },
        {
          at: 'Three counting rules',
          say: `This gives three counting rules. Rule one: in an undirected graph, the degrees add up to two m, because every edge is counted once from each of its ends. So the number of vertices with odd degree is always even.`,
        },
        {
          at: 'In a directed graph, the in-degrees add up to',
          say: `Rule two: in a directed graph, the in-degrees add up to m, and so do the out-degrees. Each directed edge adds one to the out-degree of its origin, and one to the in-degree of its destination.`,
        },
        {
          at: 'there are only that many pairs',
          say: `Rule three: a simple undirected graph has at most n times the quantity n minus one, all divided by two, edges. A simple directed graph has at most n times the quantity n minus one. There are only that many pairs. So m is big-Oh of n squared, and log m is big-Oh of log n.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Paths, cycles, connectivity', 'is a sequence of vertices, each adjacent to the next'],
          say: `Next, paths and cycles. A path is a sequence of vertices, each one adjacent to the next, like A, B, D, E in the graph above. It is simple if no vertex repeats. In a directed graph, a directed path follows every edge forward.`,
        },
        {
          at: 'that ends where it starts',
          say: `A cycle is a path with at least one edge that ends where it starts, such as A, B, C, and back to A. It is simple if only the first vertex comes back. A graph with no cycle at all is called acyclic.`,
        },
        {
          at: 'if some path leads from u to v',
          say: `v is reachable from u if some path leads from u to v. An undirected graph is connected if every vertex can reach every other one. A directed graph is strongly connected if every vertex can reach every other one along directed paths.`,
        },
        {
          at: 'uses some of the vertices and some of the edges between them',
          say: `A subgraph uses some of the vertices, and some of the edges between them. It is spanning if it keeps all the vertices. And the maximal connected subgraphs are the connected components.`,
        },
        {
          figure: 'Connected components',
          say: `Here is the same graph again. It has 3 components, so it is not connected. Click a vertex: the vertices you can reach from it turn blue, and the edges inside its component turn green. Try clicking H, the isolated vertex. Nothing is reachable from it, so it forms a component on its own.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'is an acyclic graph, and a',
          say: `A forest is an acyclic graph, and a tree is a connected forest. These trees have no root, no parents and no children. They are sometimes called free trees, to set them apart from the rooted trees of earlier chapters. Pick any vertex as the root, and a free tree becomes a rooted one.`,
        },
        {
          at: 'traversals build one, and the last chapters look for the lightest one',
          say: `A spanning tree of a connected graph is a spanning subgraph that is a tree. Graph traversals build one, and the last chapters of this topic look for the lightest one.`,
        },
        {
          at: 'Edges in connected graphs, trees and forests',
          say: `Now count the edges in an undirected graph. If it is connected, m is at least n minus one. You start with n separate components, and each edge can merge at most two of them. A tree has exactly n minus one edges.`,
        },
        {
          at: 'For an undirected graph with n vertices and m edges',
          say: `A forest has at most n minus one edges. In fact, m equals n minus the number of trees. The graph above has 8 vertices, 7 edges and 3 components. But it contains the cycle A, B, C, so it is not a forest.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. Next, we'll see how to store a graph in a computer.`,
        },
      ],
    },
  ],
};
