/** #/kit demos for viz/graph.js: a graph, a state machine and a tape, each step running one of its animations. */

export default [
  {
    title: 'Graph',
    scene(s) {
      const g = s.graph({
        x: 480,
        y: 300,
        nodes: { a: [-240, -110], b: [0, -170], c: [240, -110], d: [-150, 120], e: [150, 120] },
        edges: [['a', 'b', '4'], ['b', 'c', '2'], ['a', 'd', '7'], ['d', 'e', '1'], ['e', 'c', '3'], ['b', 'e', '5']],
        visible: false,
      });
      return { g };
    },
    steps: [
      { say: 'Nodes pop in, then the edges draw with their weights.', do: (s, o) => o.g.build() },
      { say: 'A walk: the token runs edge by edge.', do: (s, o) => o.g.walk(['a', 'b', 'e', 'd'], { color: 'blue' }) },
      { say: 'Notes beside nodes, then clear.', do: async (s, o) => { await s.all(o.g.note('a', '\\deg 2'), o.g.note('b', '\\deg 3', { color: 'green' })); await o.g.clear(); } },
      { say: 'Fade the edges a tree leaves out, highlight the rest.', do: (s, o) => s.all(o.g.fadeEdges([['b', 'e'], ['a', 'd']]), o.g.highlightEdges([['a', 'b'], ['b', 'c'], ['c', 'e'], ['e', 'd']], 'green')) },
      { say: 'Move the nodes: same graph, new drawing.', do: async (s, o) => { await o.g.clear(); await o.g.moveNodes({ a: [-280, 0], b: [-120, 0], c: [40, 0], e: [200, 0], d: [330, 0] }); } },
      { say: 'Add and remove an edge, relabel a node.', do: async (s, o) => { await o.g.addEdge('a', 'c', { label: '9', bend: 80, color: 'red' }); await o.g.removeEdge('b', 'e'); await o.g.relabel('a', 'a\'') ; } },
    ],
  },
  {
    title: 'State machine and tape',
    scene(s) {
      const m = s.graph({
        x: 480,
        y: 200,
        directed: true,
        nodes: { q0: [-200, 0], q1: [0, 0], q2: [200, 0] },
        labels: { q0: 'q_0', q1: 'q_1', q2: 'q_2' },
        edges: [['q0', 'q1', 'a'], ['q1', 'q0', 'b'], ['q1', 'q2', 'a'], ['q2', 'q2', 'a, b'], ['q0', 'q0', 'b']],
        start: 'q0',
        accept: ['q2'],
      });
      const t = s.tape({ x: 480, y: 450, cells: ['b', 'a', 'a', 'b'], head: 0, state: 'q_0' });
      return { m, t };
    },
    steps: [
      { say: 'Read b: stay put.', do: (s, o) => s.all(o.m.travel('q0', 'q0'), o.t.moveHead(1), o.t.dim(1)) },
      { say: 'Read a, then a again: on to the accepting state.', do: async (s, o) => { await s.all(o.m.travel('q0', 'q1'), o.t.moveHead(2), o.t.dim(2), o.t.setState('q_1')); await s.all(o.m.travel('q1', 'q2', { color: 'green' }), o.t.moveHead(3), o.t.dim(3), o.t.setState('q_2')); } },
      { say: 'Write on the tape and mark a cell.', do: (s, o) => s.all(o.t.write(3, 'X', { color: 'blue' }), o.m.setAccept('q1', true)) },
    ],
  },
];
