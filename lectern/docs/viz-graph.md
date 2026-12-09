# Graphs, state machines and tapes (viz/graph.js)

Stage components for discrete math: graphs drawn at given positions (graph theory, Hasse diagrams, trees, DAGs,
relation digraphs with labels), finite automata, and the tape of a Turing machine or an automaton's input. SVG on
the back layer, styles in `css/stage-logic.css`, every animation on the stage clock. Demos: "Graph" and "State
machine and tape" in `#/kit` (`src/viz/demos-graph.js`). Colors take a name (`'blue'`), `C.blue` or `FILL.blue`.

Labels are light TeX set as SVG text (`q_0`, `v_1`, `\deg 3`, `a, b`, `\infty`): the same rules as the Venn and
relation-graph labels in `viz-logic.md`.

## `s.graph(opts)` → Graph

`{ x, y, nodes, labels = {}, edges = [], directed = false, nodeR = 28, size = 32, edgeSize = 30, start, startFrom = 'left', accept = [], visible }`

- `nodes`: `{ id: [dx, dy] }` (offsets from `x, y`) or `[[id, dx, dy], …]`. A node shows `labels[id]` or its id.
- `edges`: `[a, b]`, `[a, b, label]`, `[a, b, label, opts]` or `{ from, to, label, … }`. Edge opts:
  `bend` (px the curve bows to the left of a→b; opposite directed edges bow apart by themselves), `loop`
  (`'up' | 'down' | 'left' | 'right'` for a self-loop), `directed` (override per edge), `labelAt: 'on' | 'side'`
  (default: on the line, with a halo, for undirected edges; beside the curve for directed ones), `labelSide: -1`
  (other side).
- `start: id` draws the start arrow of an automaton (from `startFrom`); `accept: [ids]` double-circles states.
- Size guide: graphs up to ~8 nodes at `nodeR` 26–30 fit a 600 × 420 region; keep nodes ≥ 110 px apart, loops
  need ~85 px clear above the node, beside-labels ~40 px.

| method | does |
| --- | --- |
| `build({ gap, edgeGap })` | (create with `visible: false`) nodes pop in one by one, then edges draw with their labels |
| `addNode(id, [dx, dy], { label, color, accept })` / `removeNode(id)` | a node pops in / it and its edges fade |
| `addEdge(a, b, { label, color, bend, loop, directed })` / `removeEdge(a, b)` | drawn from a / faded out |
| `highlightNodes(ids, color = 'yellow')` | soft fill + strong stroke |
| `highlightEdges(pairs \| (a, b, e) => bool, color = 'blue')` | colored and thicker |
| `fadeEdges(pairs, opacity = 0.2)` | mutes edges (what a spanning tree, path or cut leaves out) |
| `clear()` | node and edge styles back to plain, token removed (notes stay) |
| `relabel(id, tex)`, `edgeLabel(a, b, tex)` | crossfade a node's label / set or change an edge label |
| `note(id, tex, { color, dir = [1, -1], size = 30 })` → Part | a label beside a node (degree, distance, color); `clearNotes(id?)` |
| `moveNodes({ id: [dx, dy] }, { duration })` | nodes slide, edges/labels/notes follow (isomorphism, redrawing) |
| `travel(a, b, { color = 'yellow', duration })` | a token runs along the edge, which lights up, then b lights up |
| `walk([ids], { color, gap })` | travels a whole walk |
| `setAccept(id, on)` | double circle appears / goes |
| `has(a, b)`, `pos(id)`, `nodeBox(id)`, `edgeBox(a, b)` | queries; boxes are stage boxes for `s.ring` / `s.surround` |

```js
const g = s.graph({ x: 480, y: 300, nodes: { a: [-200, 0], b: [0, -120], c: [200, 0] }, edges: [['a', 'b', '3'], ['b', 'c']], visible: false });
await g.build();
await g.walk(['a', 'b', 'c'], { color: 'green' });
```

## `s.tape(opts)` → Tape

`{ x, y, cells: [symbols], cell = 64, size = 36, head = null, state = null, ends = true, visible }`. A row of cells
(`⋯` at both ends unless `ends: false`); the head is a yellow pointer under a cell with the state written below it.
A blank cell is `''`.

| method | does |
| --- | --- |
| `write(i, sym, { color })` | the symbol in cell i crossfades (cell tinted if `color`) |
| `moveHead(i)` | the head slides to cell i (appears there the first time) |
| `setState(tex)` | the state under the head crossfades |
| `highlight(i \| [i…], color)`, `dim(upTo)`, `clear()` | tint cells; mute symbols already read; reset |
| `cellBox(i)` | stage box of a cell |

Automaton runs pair the two: `s.all(m.travel(q, r), t.moveHead(k + 1), t.dim(k + 1), t.setState(r))`.
