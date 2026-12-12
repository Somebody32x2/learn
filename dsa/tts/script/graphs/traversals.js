/** Narration for "Depth-first and breadth-first search" (graphs/src/lessons/traversals.js). Format: tts/README.md. */
const DFS = 'DFS(A), one edge at a time';
const BFS = 'BFS(A), one edge at a time';

export default {
  sections: [
    {
      blocks: [
        {
          at: 'visits every vertex reachable from a start vertex s',
          say: `A traversal visits every vertex reachable from a start vertex s, and examines every edge it can reach, in a systematic way. One traversal answers many questions. Is the graph connected? Is there a path from u to v, and which one? Is there a cycle? Which vertices form each component? Both traversals in this chapter run in big-Oh of n plus m time, so they're the first tool to reach for.`,
        },
        {
          at: 'record, for each newly found vertex, the edge it was found by',
          say: `Both traversals mark vertices as visited. For each newly found vertex, they record the edge it was found by. Those tree edges form a tree rooted at s, the DFS tree or the BFS tree, and following parent edges gives a path back to s. Every other edge examined is a nontree edge, and its kind tells you something about the graph. In every figure, a vertex tries its edges in alphabetical order of the other end.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'exploring a maze with a ball of string',
          say: `Depth-first search behaves like exploring a maze with a ball of string. Always go through the next unexplored edge. When you reach a vertex you've already seen, turn back at once. And when the current vertex has no edges left to try, follow the string back one step.`,
        },
        {
          at: 'mark u visited',
          say: `Here's the pseudocode. DFS of u marks u visited, then goes through u's edges, the outgoing ones if the graph is directed. For each neighbor v that is not yet visited, it records the edge as the one that found v, a tree edge, and calls itself on v. When the loop ends, u is finished.`,
        },
        {
          at: 'The recursion keeps a stack of',
          say: `The recursion keeps a stack of active vertices: those whose calls have started but not yet returned. The figure draws this stack under the graph. A vertex is finished once all its edges have been tried. Watch the discovery numbers above each vertex, too.`,
        },
        {
          figure: DFS,
          step: 0,
          say: `Let's run DFS from A on the undirected grid. A is marked visited with discovery number 1 and pushed on the stack. Then it tries its edges, one by one, in alphabetical order.`,
        },
        {
          figure: DFS,
          step: 1,
          say: `First edge, A to B. B is new, so this is a tree edge, and DFS recurses into B. B gets number 2 and is pushed on the stack.`,
        },
        {
          figure: DFS,
          step: 3,
          say: `From B, the first edge tried goes to C. C is new: another tree edge. DFS dives into C, which gets number 3 and goes on the stack above B.`,
        },
        {
          figure: DFS,
          step: 5,
          say: `From C, the edge to D. D is new, so again a tree edge, and D becomes number 4. Notice how DFS keeps going deeper instead of looking sideways.`,
        },
        {
          figure: DFS,
          step: 7,
          say: `D tries its edge to H. H is new: a tree edge. H gets number 5, and the stack now holds A, B, C, D and H.`,
        },
        {
          figure: DFS,
          step: 9,
          say: `From H, the edge to G. G is new, so it's a tree edge too. G becomes number 6 and is pushed. The stack is now six vertices deep.`,
        },
        {
          figure: DFS,
          step: 11,
          say: `G's first edge goes to C. C is already visited and still on the stack, so it's an ancestor of G. That's a back edge. <short pause> It closes a cycle: C, D, H, G.`,
        },
        {
          figure: DFS,
          step: 12,
          say: `Next, G to F. F is new: a tree edge. F becomes number 7 and is pushed on the stack, as DFS keeps diving deeper.`,
        },
        {
          figure: DFS,
          step: 14,
          say: `F tries its edge to A. A is visited and still active on the stack, an ancestor of F. Another back edge, closing a cycle.`,
        },
        {
          figure: DFS,
          step: 15,
          say: `Then F to B. B is also still on the stack, an ancestor of F, so this is a back edge as well.`,
        },
        {
          figure: DFS,
          step: 16,
          say: `Last, F to E. E is new, so it's a tree edge. E gets number 8 and goes on the stack: the last vertex to be discovered.`,
        },
        {
          figure: DFS,
          step: 18,
          say: `E tries its edge to A. A is still on the stack, an ancestor of E. One more back edge, closing yet another cycle.`,
        },
        {
          figure: DFS,
          step: 19,
          say: `Now every edge of E has been tried. E is finished: it turns green, is popped off the stack, and DFS backs up to F, which carries on with its next edge.`,
        },
        {
          figure: DFS,
          step: 22,
          say: `The same thing happens all the way back. F, then G, then H run out of edges, finish, and are popped. Here H is done, and DFS is back at D.`,
        },
        {
          figure: DFS,
          step: 25,
          say: `D, C and B finish in turn. Here B is popped, and control returns to A, which carries on with any edges it has left.`,
        },
        {
          figure: DFS,
          step: 26,
          say: `Every edge of A has been tried, and the stack is empty. All eight vertices were reached, and the green edges form the DFS tree. Switch to the directed graph to replay it and see more edge kinds.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'is classified by where v stands relative to u',
          say: `When DFS examines an edge from u to v and v was already visited, the edge gets a kind, based on where v stands relative to u in the DFS tree.`,
        },
        {
          at: 'reached earlier by another route',
          say: `The table lists the four kinds. A tree edge goes to a vertex not visited yet: v is found through u. A back edge goes to an active vertex on the stack, an ancestor, so it closes a cycle. A forward edge goes to a finished vertex discovered after u: a descendant, reached earlier by another route. A cross edge goes to a finished vertex discovered before u: another branch, or an earlier tree.`,
        },
        {
          at: 'only the first two kinds occur',
          say: `In an undirected graph, only the first two kinds occur: tree and back. Any edge to an already visited vertex leads to an ancestor. To see all four kinds, switch the DFS figure to the directed graph and replay it.`,
        },
        {
          at: 'What DFS proves',
          say: `What does DFS prove? Undirected: DFS from s visits exactly the vertices of s's connected component, and its tree edges form a spanning tree of it. The graph is connected if and only if that tree has n minus one edges. Directed: it visits exactly the vertices reachable from s, with a directed tree path to each. And a graph has a cycle if and only if a restarting DFS finds a back edge, like C, D, H, G in the grid.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'BFS works outward in rounds',
          say: `Breadth-first search works outward in rounds. The start s is level zero. Every vertex adjacent to level i and not yet found goes into level i plus one. A first-in, first-out queue does this in one loop: vertices leave in the order they were found, so all of level i is handled before any of the next level.`,
        },
        {
          at: 'mark s visited',
          say: `In the pseudocode, BFS marks s visited, gives it level zero, and puts it in a queue. Then, while the queue is not empty, it dequeues a vertex u and looks at each of its edges. Every neighbor not yet visited is marked, gets a level one more than u's, has its edge recorded as a tree edge, and is enqueued.`,
        },
        {
          figure: BFS,
          step: 0,
          say: `Now BFS from A on the same grid. A is level zero, and it goes into the queue. The pill above each vertex will show its level.`,
        },
        {
          figure: BFS,
          step: 1,
          say: `Take A from the front of the queue. BFS looks at ALL of its edges right away, in alphabetical order, before moving on to anyone else.`,
        },
        {
          figure: BFS,
          step: 2,
          say: `Edge A to B. B is new, so it goes to level one, one more than A, and to the back of the queue. That's a tree edge.`,
        },
        {
          figure: BFS,
          step: 4,
          say: `The same happens for E and then F. Both are new, both go to level one, and both join the back of the queue behind B.`,
        },
        {
          figure: BFS,
          step: 5,
          say: `A is done. Take B from the front of the queue. It's in level one, and now its edges get examined in order.`,
        },
        {
          figure: BFS,
          step: 6,
          say: `Edge B to C. C is new, so it lands in level two, one more than B, and goes to the back of the queue. A tree edge.`,
        },
        {
          figure: BFS,
          step: 7,
          say: `Edge B to F. F was found already, in level one. That's a cross edge, and its two ends differ by at most one level.`,
        },
        {
          figure: BFS,
          step: 9,
          say: `Next, E comes off the queue. Its edge to F also leads to a vertex found already, so it's another cross edge, inside level one.`,
        },
        {
          figure: BFS,
          step: 11,
          say: `Then F comes off the queue. Its edge to G finds a new vertex, so G goes to level two and to the back of the queue.`,
        },
        {
          figure: BFS,
          step: 13,
          say: `Now level two begins: C comes off the queue. Its edge to D finds a new vertex, so D joins level three.`,
        },
        {
          figure: BFS,
          step: 14,
          say: `C's edge to G: G was found already, in level two, same as C. A cross edge, with both ends in the same level.`,
        },
        {
          figure: BFS,
          step: 16,
          say: `G comes off the queue next. Its edge to H finds a new vertex, so H also goes to level three, at the back of the queue.`,
        },
        {
          figure: BFS,
          step: 18,
          say: `Then D leaves the queue. Its edge to H leads to a vertex already found, in level three: one last cross edge.`,
        },
        {
          figure: BFS,
          step: 20,
          say: `After H, the queue is empty. Each level i holds the vertices exactly i edges from A, and the green tree edges give a path with the fewest edges to each one.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'What BFS proves',
          say: `What does BFS prove? For a vertex in level i, the tree path from s has exactly i edges, and EVERY path from s has at least i. So level i is exactly the vertices at distance i. In the grid: A; then B, E and F; then C and G; then D and H. Undirected, every nontree edge is a cross edge, within a level or between neighbors. Directed, a nontree edge is back or cross, never forward.`,
        },
        {
          figure: 'The tree gives a path to every vertex it reached',
          say: `This figure compares the two trees, both started at A. Click a vertex to draw its path back to A along tree edges. In the DFS tree, G's path is A, B, C, D, H, G: five edges. The BFS tree reaches G in just two. A DFS path is a path, not a shortest one. Switch to the BFS tree and click G to compare.`,
        },
        {
          at: 'Fewest edges is not the same as shortest',
          say: `One caution: fewest edges is not the same as shortest, once edges have weights, like lengths, costs or times. For that, BFS's queue becomes a priority queue keyed by distance. That's Dijkstra's algorithm.`,
        },
      ],
    },
    {
      blocks: [
        {
          at: 'each traversal handles every vertex once',
          say: `Now the running time. With an adjacency list or map, each traversal handles every vertex once: DFS calls itself at most once per vertex, and BFS enqueues each vertex once. Each edge is examined once from each end if undirected, once from its origin if directed. The work at vertex v is big-Oh of one plus the degree of v, and the degrees add up to two m. So a traversal costs the size of the part it reaches, at most big-Oh of n plus m.`,
        },
        {
          at: 'Restarting from every vertex not yet visited covers',
          say: `Restarting from every vertex not yet visited covers the whole graph, still in big-Oh of n plus m, and the trees form a spanning forest, one tree per connected component. So in linear time you get connectivity, the components, a path between any two vertices, a cycle if there is one, and, with BFS, the fewest-edge distance from s to every vertex.`,
        },
        { sel: '.quiz', say: `Now try the checkpoint. After that, we'll turn to DAGs and topological sort.` },
      ],
    },
  ],
};
