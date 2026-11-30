# DSA, visually

Interactive lessons on data structures and algorithms. Each topic is a self-contained compartment with
animated figures you can step through, checkpoint quizzes, and practice that explains mistakes.

Part of [the lessons hub](../README.md): this folder is served at `<hub>/dsa/`.

| Compartment | Path | What it covers |
|---|---|---|
| Trees & AVL rotations | [`trees/`](trees/) | BSTs, height and balance, rotations, trinode restructure(x), AVL insertion and deletion, running times (O(1) rotations and restructures, O(log n) search, insert, delete), drills, playground |
| The master theorem | [`master/`](master/) | Divide-and-conquer recurrences, recursion trees, the three cases, memorization drills, generated practice with guided walkthroughs, a step-by-step solver |
| Heaps | [`heaps/`](heaps/) | Heap order, complete binary trees stored in arrays (0-based index arithmetic), insert with up-heap, removeMin with down-heap, O(log n) running times, a sandbox |
| Dijkstra's algorithm | [`dijkstra/`](dijkstra/) | Single-source shortest paths with nonnegative weights: dist labels and relaxation, a step-through from any source, why a removed vertex is final, the negative-edge counterexample, O((n + m) log n) with a heap and with lazy deletion |
| Huffman coding | [`huffman/`](huffman/) | Prefix-free codes as binary trees, the greedy merge of the two lightest trees (step-through, or type your own text), decoding bit by bit, why greedy is optimal, cost = sum of merged weights, O(n + d log d) |

## Run locally

No build step, no dependencies. ES modules need to be served over HTTP. From the repository root:

```sh
npm start        # http://localhost:5173/dsa/ (compartments at /dsa/trees/, /dsa/master/, /dsa/heaps/, /dsa/dijkstra/, /dsa/huffman/)
npm test         # model tests for every subject (node:test, Node 22+)
```

`npm start` and `npm test` inside `dsa/` work too, serving or testing this subject alone (the hub's
manifest and service worker then 404, and registration fails quietly).

## Serving and the hub

The hub's `Dockerfile` serves this folder as is. Every `index.html` adds the trailing slash itself
(relative URLs need it), and the hub's `nginx.conf` serves folder indexes without nginx's own slash
redirect, which would lose a proxy's stripped prefix. The hub link ("All subjects") goes one level up.

Each `index.html` links the hub's `manifest.webmanifest` and registers its `sw.js` (scope: the hub's
folder), which caches lessons as you open them so they work offline.

## Layout

```
index.html          umbrella homepage (shared/hub.js renders the topic cards)
styles.css          shared design system (tokens, shell, figures, quizzes, scene SVG)
shared/
  topics.js         compartment registry: title, blurb, chapter list, path; the hub reads it
  shell.js          mountSite({ site, chapters, hero, legend }): sidebar with "All DSA topics", router, home, pager
  hub.js            homepage renderer
  core/scene.js     keyed SVG renderer: items glide between frames by id
  ui/               dom helpers, Player (stepper), checkpoint quizzes, figures, progress store
trees/              Trees compartment (its own engine, TreeView and copy of the UI; predates shared/)
master/             Master theorem compartment
  src/model/        master.js (analysis, generator, walkthrough), frames.js (recursion-tree figures)
  src/lessons/      one file per chapter; index.js sets the order
  src/ui/           practice tool (generated questions + guided walkthrough)
  tests/            model tests
heaps/              Heaps compartment
  src/model/heap.js min-heap (insert/up-heap, removeMin/down-heap) and tree + array frame builders
  src/lessons/      heaps.js (the chapter); index.js sets the order
  tests/            model tests
dijkstra/           Dijkstra compartment
  src/model/dijkstra.js  the run (one snapshot per step), Bellman-Ford reference, graph + queue frame builders
  src/lessons/      dijkstra.js (the chapter); index.js sets the order
  tests/            model tests (checked against Bellman-Ford on random graphs)
huffman/            Huffman coding compartment
  src/model/huffman.js   frequencies, the greedy run (one step per merge), encode/decode, forest + decode frame builders
  src/lessons/      huffman.js (the chapter); index.js sets the order
  tests/            model tests (cost checked against a two-queue Huffman and a brute-force optimum)
```

Each compartment's `index.html` sets `<html data-site="...">`, which namespaces its saved quiz progress.

## Adding a compartment

1. Create `<topic>/index.html` (copy `master/index.html`; change `data-site`, title, description).
2. `<topic>/src/main.js`: `mountSite({ site, chapters, hero, legend })` from `../../shared/shell.js`.
3. Put the topic's model in `<topic>/src/model/` (no DOM) with tests in `<topic>/tests/`, and chapters in `<topic>/src/lessons/`.
4. Add an entry to `shared/topics.js`; the homepage lists it.

## Notation

- Trees follow Goodrich & Tamassia: z is the first unbalanced node, y its taller child, x y's taller child;
  a, b, c are x, y, z in inorder; T1 to T4 are the subtrees left to right.
- The master theorem follows Proposition 13.1.22: T(n) = aT(n/b) + f(n), a ≥ 1, b > 1, with cases on
  n^(log_b a) − ε, n^(log_b a) log^k n (k ≥ 0), and n^(log_b a) + ε with the regularity condition a f(n/b) ≤ c f(n).
- Heaps follow Goodrich & Tamassia: a min-heap with the root at array index 0 (children 2i + 1 and 2i + 2,
  parent ⌊(i − 1)/2⌋), the last node at index n − 1, up-heap after insert and down-heap after removeMin.
- Dijkstra follows Goodrich & Tamassia's version: every vertex starts in an adaptable priority queue, removeMin
  adds a vertex to the cloud, its outgoing edges to vertices still in the queue are relaxed with replaceKey.
  The book's label D[v] is written dist[v] (the vertices are named A to F). Ties in removeMin go to the
  earlier name.
- Huffman coding follows Goodrich & Tamassia: removeMin twice (T1, then T2), and the new tree has T1 as its left
  subtree (bit 0) and T2 as its right (bit 1). Ties go to the tree created first: leaves in the order given,
  merged trees in the order they are made.

## License

MIT
