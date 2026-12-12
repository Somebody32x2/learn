/** Narration for "DAGs and topological sort" (graphs/src/lessons/dags.js). Format: tts/README.md. */
const TOPO = 'Topological sort: output a vertex nothing waits on, repeat';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'Some directed graphs describe dependencies: course prerequisites',
          say: `Some directed graphs describe dependencies. Think of course prerequisites, build steps where one file needs another compiled first, or spreadsheet cells that read other cells. An edge from u to v says u must come before v. Such a graph is only usable if it has no directed cycle, because a cycle would say a task has to come before itself. A directed graph with no directed cycle is a directed acyclic graph, or dag.`,
        },
        {
          at: 'lists all its n vertices so that every edge points forward',
          say: `A topological order lists all n vertices so that every edge points forward. Whenever there is an edge from u to v, u is listed before v. Do the tasks in that order, and every task runs after everything it needs.`,
        },
        {
          at: 'its vertices cannot all point forward',
          say: `A topological order exists exactly for dags. With a directed cycle, the first cycle vertex in any listing has an edge coming in from a later one. Conversely, a dag always has a vertex with in-degree zero, since walking backwards along in-edges would otherwise repeat a vertex, which is a cycle. <short pause> Put that vertex first, delete it, and the rest is still a dag. Repeat. That argument is also the algorithm.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: ['Sorting by in-counts', 'Deleting vertices is not necessary'],
          say: `We don't actually need to delete vertices. Instead, keep an in-count for each vertex: how many of its in-edges come from vertices not yet output. A vertex is ready when its count is zero. Output a ready vertex, then lower the count of each of its out-neighbors. Any that reach zero become ready.`,
        },
        {
          at: 'outgoing edge (u, w)',
          say: `Here is the pseudocode. Start with an empty stack of ready vertices. Set each vertex's count to its in-degree, and push the ones at zero. Then, while the stack isn't empty, pop a vertex, give it the next rank, and lower the count of each vertex it points to, pushing any that hit zero. <short pause> At the end, if the counter is still at most n, some vertex never got a rank, so the graph has a directed cycle.`,
        },
        {
          at: 'could just as well be a queue or any container',
          say: `The stack could just as well be a queue, or any container. It only holds vertices that are free to go next. Later, you can switch the figure to a graph with one extra edge, from H to C, to watch the algorithm get stuck on a cycle.`,
        },
      ],
    },
    {
      blocks: [
        {
          figure: TOPO,
          step: 0,
          say: `The number beside each vertex is its in-count: how many edges come into it. A and B both have in-count zero. Nothing has to come before them, so both are pushed on the ready stack.`,
        },
        {
          figure: TOPO,
          step: 1,
          say: `Pop B, the last one pushed, and output it as number 1. Its out-edges no longer count, so the in-counts of C and E go down by one.`,
        },
        {
          figure: TOPO,
          step: 2,
          say: `Pop A and output it as number 2. Lower the in-counts of C and D. C drops to zero: everything it waited on is done, so push it.`,
        },
        {
          figure: TOPO,
          step: 3,
          say: `Pop C and output it as number 3. Lower the in-counts of D and E. Both drop to zero, so both are pushed on the stack.`,
        },
        {
          figure: TOPO,
          step: 4,
          say: `Pop E, the one pushed last, and output it as number 4. Lower the in-counts of F and H. Neither reaches zero yet.`,
        },
        {
          figure: TOPO,
          step: 5,
          say: `Pop D and output it as number 5. Lower the in-counts of F and G. F drops to zero, so push it.`,
        },
        {
          figure: TOPO,
          step: 6,
          say: `Pop F and output it as number 6. Lower the in-counts of G and H. Both drop to zero, and both are pushed.`,
        },
        {
          figure: TOPO,
          step: 7,
          say: `Pop H and output it as number 7. H has no out-edges, so no counts change. G is still waiting on the stack.`,
        },
        {
          figure: TOPO,
          step: 8,
          say: `Pop G and output it as number 8. It has no out-edges, and nothing new is ready. Every vertex was output, so this is a topological order. Now switch to the graph with a cycle, and see where it gets stuck.`,
        },
        {
          at: 'Computing in-degrees reads every edge once',
          say: `Running time. Computing in-degrees reads every edge once. After that, each vertex is pushed and popped once, and each edge lowers one count once, when its tail is output. With an adjacency list, that's big-Oh of n plus m time, and big-Oh of n extra space for the counts and the stack.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'Depth-first search gives a second',
          say: `Depth-first search gives a second big-Oh of n plus m algorithm. A directed graph is acyclic exactly when a full DFS finds no back edge. Then every edge from u to v ends at a vertex that finishes before u does. So listing the vertices in REVERSE order of finishing is a topological order. For the eight tasks it gives B, A, C, E, D, F, H, G. Any topological order is just as correct.`,
        },
        {
          at: 'many questions about DAGs take one pass',
          say: `Where does this go next? Once the vertices are in topological order, many questions about dags take a single pass, handling vertices left to right. For example: the longest chain of tasks, which is the least time a project can take if independent tasks run in parallel, the number of paths between two vertices, or shortest paths with negative weights.`,
        },
        {
          sel: '.quiz',
          say: `Now try the checkpoint. After that, we move on to minimum spanning trees.`,
        },
      ],
    },
  ],
};
