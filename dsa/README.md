# DSA, visually

Interactive lessons on data structures and algorithms. Each topic is a self-contained compartment with
animated figures you can step through, checkpoint quizzes, and practice that explains mistakes.

Part of [the lessons hub](../README.md): this folder is served at `<hub>/dsa/`.

| Compartment | Path | What it covers |
|---|---|---|
| Analysis & recursion | [`analysis/`](analysis/) | Sorted arrays and shifting costs, the seven functions and their growth, big-Oh/Omega/Theta with c and n₀ on a figure, counting primitive operations, justification techniques (counterexample, contrapositive, contradiction, induction, loop invariants), recursion traces and designing recursive algorithms |
| Trees & AVL rotations | [`trees/`](trees/) | BSTs, height and balance, rotations, trinode restructure(x), AVL insertion and deletion, running times (O(1) rotations and restructures, O(log n) search, insert, delete), drills, playground |
| The master theorem | [`master/`](master/) | Divide-and-conquer recurrences, recursion trees, the three cases, memorization drills, generated practice with guided walkthroughs, a step-by-step solver |
| Heaps | [`heaps/`](heaps/) | The priority queue ADT and its unsorted/sorted list implementations, heap order and complete binary trees stored in arrays (0-based index arithmetic), insert with up-heap, removeMin with down-heap, bottom-up construction in O(n), sorting with a priority queue (selection-sort, insertion-sort, heap-sort and in-place heap-sort), adaptable priority queues (location-aware entries, remove(e), replaceKey(e, k), replaceValue(e, v)), a sandbox |
| Maps & hash tables | [`maps/`](maps/) | The map ADT, hash codes (polynomial, cyclic shift) and compression (division, MAD), separate chaining, open addressing with linear and quadratic probing and double hashing, removal with a defunct marker, load factor and rehashing, sorted maps with floor/ceiling/lower/higher and subMap, sets, multisets and multimaps, a sandbox |
| Graphs & traversals | [`graphs/`](graphs/) | Terminology and degree facts, edge list / adjacency list / adjacency map / adjacency matrix with a running-time table, DFS and BFS step-throughs with tree/back/forward/cross edges, DAGs and topological sort (in-counts and reverse finishing order), the cut property, Prim-Jarník and Kruskal with running times |
| Disjoint partitions & union-find | [`partitions/`](partitions/) | The partition ADT (makeCluster, union, find; clusters and leaders), clusters as sequences (smaller list into larger, O(k + n log n) by the accounting method), clusters as trees with naive union vs union by size (height ≤ log₂ n, the tie rule), path compression with stale sizes, log* n and O(k log* n), a sandbox on every variant |
| Dijkstra's algorithm | [`dijkstra/`](dijkstra/) | Single-source shortest paths with nonnegative weights: dist labels and relaxation, a step-through from any source, why a removed vertex is final, the negative-edge counterexample, O((n + m) log n) with a heap and with lazy deletion |
| Huffman coding | [`huffman/`](huffman/) | Prefix-free codes as binary trees, the greedy merge of the two lightest trees (step-through, or type your own text), decoding bit by bit, why greedy is optimal, cost = sum of merged weights, O(n + d log d) |
| Dominance | [`dominance/`](dominance/) | Control-flow graphs: dominators (click a block, the iterative algorithm in reverse postorder), immediate dominators and the dominator tree, back edges and natural loops; dominance frontiers (Cooper, Harvey & Kennedy's runner algorithm) and φ-placement for SSA with the iterated frontier; post-dominators via the reverse CFG, reconvergence, control dependence |

### Final review

Not a topic: its own tab on the DSA home (`review` in `shared/topics.js`), opening [`review/`](review/) in lectern's
practice view (`lectern/src/practice/`, see `lectern/CONTRACT.md`): full screen, one question at a time, keyboard
driven. The bank (`review/src/model/practice.js`) holds the 140 multiple-choice questions (100 cumulative, 40 on the
post-Exam-2 units: hashing, graphs, Huffman) under their units and the seven application problems; pick any topics
or groups, shuffled or in order. "More like this" and "New questions" generate fresh ones from the lessons' models
(`review/src/model/generators.js`: heap insert and removeMin, AVL insertions, linear probing, BFS and DFS orders,
Dijkstra distances, MST weights, Huffman costs, the master theorem), each checked independently over many seeds in
`review/tests/generators.test.js`. Practice mode explains every option; exam mode is the baseline section (30
questions, an hour, answers at the end, 24 to pass). Performance shows accuracy and trend per topic, weakest first,
and drills the weak ones. Every question has paper to work on with the question printed on it; on the private site
the tutor grades the working on the paper and talks the question through. Guide explains how the final works.

### Extras (not on the syllabus)

One compartment, [`extra/`](extra/), one self-contained chapter per structure. The DSA home lists them after
the topics (`extras` in `shared/topics.js`).

| Chapter | What it covers |
|---|---|
| Red-black trees | The four properties, the (2,4)-tree view, height ≤ 2 log(n + 1), insertion (restructure or recolor) and removal (double black, three cases) step by step, a sandbox |
| Splay trees | zig, zig-zig, zig-zag; which node each operation splays; the potential and the access lemma, amortized O(log n), a sandbox |
| B-trees | Multiway search trees, (2,4) trees, order d, insertion with splits, deletion with transfer and fusion, disk transfers |
| Skip lists | Levels by coin flips, SkipSearch, insert and remove with towers, expected O(log n) time and O(n) space |
| Bloom filters | k hash functions over m bits, no false negatives, the false-positive rate and the best k, no deletion |
| Tries | Standard tries, insert, search and prefix queries, compressed tries |
| Segment & Fenwick trees | Range sums with point updates: canonical nodes of a query, lowbit walks, O(log n) for both |

## Run locally

No build step, no dependencies. ES modules need to be served over HTTP. From the repository root:

```sh
npm start        # http://localhost:5173/dsa/ (compartments at /dsa/analysis/, /dsa/trees/, /dsa/master/, /dsa/heaps/, /dsa/maps/, /dsa/graphs/, /dsa/partitions/, /dsa/dijkstra/, /dsa/huffman/, /dsa/dominance/, /dsa/extra/)
npm test         # model tests for every subject (node:test, Node 22+)
```

`npm start` and `npm test` inside `dsa/` work too, serving or testing this subject alone (the hub's
manifest and service worker then 404, and registration fails quietly).

Every chapter has narration: a Listen button that plays recorded voices (Kokoro-82M, made offline) while it
highlights the paragraph being read and steps the figures. Scripts, setup and generation: [`tts/README.md`](tts/README.md).

## Serving and the hub

The hub's `Dockerfile` serves this folder as is. Every `index.html` adds the trailing slash itself
(relative URLs need it), and the hub's `nginx.conf` serves folder indexes without nginx's own slash
redirect, which would lose a proxy's stripped prefix. The hub link ("Learn") goes one level up.

Each `index.html` links the hub's `manifest.webmanifest` and registers its `sw.js` (scope: the hub's
folder), which caches lessons as you open them so they work offline.

## Layout

```
index.html          DSA home (shared/hub.js renders it)
styles.css          shared design system (tokens, shell, figures, quizzes, scene SVG)
chrome.css          the hub's graphite board: menu pages, sidebar and phone top bar (same file as physics2/chrome.css)
shared/
  topics.js         the subject (code, chalk colour, mark) and every compartment: title, blurb, mark, storage, and
                    its chapters (id, title, blurb) mirrored from its lessons; tests/topics.test.js checks the mirror
  shell.js          mountSite({ chapters, hero, legend }): contents page, sidebar, router, chapter pages, pager
  hub.js            DSA home: every topic's chapters with checkpoint progress, and where to continue
  menu.js           menu page pieces (top bar, header, contents rows, progress rings, next chapter), shared by
                    hub.js, shell.js and trees/; same module as physics2/src/ui/menu.js
  core/scene.js     keyed SVG renderer: items glide between frames by id
  ui/               dom helpers, Player (stepper), checkpoint quizzes, figures, progress store
  ui/narrator.js    narration player (Listen button, bar, figure stepping; links ui/narration.css)
audio/              narration: one mp3 per block, <topic>/<chapter>.json manifests, index.json (made by tts/gen.mjs)
tts/                narration scripts (script/<topic>/<chapter>.js) and the Kokoro generator; not served
trees/              Trees compartment (its own engine, TreeView and copy of the UI; predates shared/)
master/             Master theorem compartment
  src/model/        master.js (analysis, generator, walkthrough), frames.js (recursion-tree figures)
  src/lessons/      one file per chapter; index.js sets the order
  src/ui/           practice tool (generated questions + guided walkthrough)
  tests/            model tests
heaps/              Heaps compartment
  src/model/        heap.js (up-heap/down-heap, tree + array frames), lists.js, bottomup.js, sorting.js (PQ-sort, in-place heap-sort), adaptable.js (location-aware entries)
  src/lessons/      pq-lists.js, heaps.js, bottom-up.js, sorting.js, adaptable.js; index.js sets the order
  tests/            model tests
partitions/         Disjoint partitions & union-find compartment
  src/model/        lists.js (clusters as sequences, smaller into larger), union-find.js (parent-pointer forest, union
                    by size, path compression, stale sizes; graphs/ runs Kruskal's clusters on it)
  src/lessons/      adt.js, sequences.js, trees.js, path-compression.js, sandbox.js; index.js sets the order
  tests/            model tests (checked against brute-force labeling on random operation sequences)
dijkstra/           Dijkstra compartment
  src/model/dijkstra.js  the run (one snapshot per step), Bellman-Ford reference, graph + queue frame builders
  src/lessons/      dijkstra.js (the chapter); index.js sets the order
  tests/            model tests (checked against Bellman-Ford on random graphs)
huffman/            Huffman coding compartment
  src/model/huffman.js   frequencies, the greedy run (one step per merge), encode/decode, forest + decode frame builders
  src/lessons/      huffman.js (the chapter); index.js sets the order
  tests/            model tests (cost checked against a two-queue Huffman and a brute-force optimum)
dominance/          Dominance compartment
  src/model/dominance.js iterative dominators, idoms, frontiers, φ-placement, reverse CFG; CFG + dominator-tree frame builders
  src/lessons/      dominators.js, frontiers.js, post-dominators.js; index.js sets the order
  tests/            model tests (checked against brute-force dominance, Cooper-Harvey-Kennedy idoms, and the
                    definition of the frontier on random CFGs)
extra/              Extras compartment (not on the syllabus): one chapter per structure
  src/model/        red-black.js, splay.js, b-trees.js, skip-lists.js, bloom.js, tries.js, range-trees.js
  src/lessons/      one file per chapter; index.js sets the order
  tests/            model tests (each checked against a reference set, brute force or formula on random input)
```

Each compartment's `index.html` sets `<html data-site="...">`, which namespaces its saved quiz progress. Opening a
compartment also saves which questions belong to which chapter (`<storage>.chapters.v1`), so the DSA home can show
each chapter's progress without loading the lessons.

## Adding a compartment

1. Create `<topic>/index.html` (copy `master/index.html`; change `data-site`, title, description).
2. `<topic>/src/main.js`: `mountSite({ chapters, hero, legend })` from `../../shared/shell.js`.
3. Put the topic's model in `<topic>/src/model/` (no DOM) with tests in `<topic>/tests/`, and chapters in `<topic>/src/lessons/`.
4. Add an entry to `shared/topics.js` (title, short, blurb, storage = `data-site`, a 60 × 36 chalk mark, and the
   chapters as the lessons have them; `npm test` says when they differ); the DSA home lists it. A structure that is not on the syllabus goes in
   `extra/` as a chapter instead, with an entry in `extras` in the same file.
5. Narrate each chapter: `tts/script/<topic>/<chapter>.js`, then `node tts/gen.mjs` ([`tts/README.md`](tts/README.md));
   `npm test` says which chapters have no narration.

## Notation

- Trees follow the CSE 2407 conventions: z is the first unbalanced node, y its taller child, x y's taller child;
  a, b, c are x, y, z in inorder; T1 to T4 are the subtrees left to right.
- The master theorem in the form CSE 2407 uses: T(n) = aT(n/b) + f(n), a ≥ 1, b > 1, with cases on
  n^(log_b a) − ε, n^(log_b a) log^k n (k ≥ 0), and n^(log_b a) + ε with the regularity condition a f(n/b) ≤ c f(n).
- Heaps: a min-heap with the root at array index 0 (children 2i + 1 and 2i + 2,
  parent ⌊(i − 1)/2⌋), the last node at index n − 1, up-heap after insert and down-heap after removeMin.
- Dijkstra: every vertex starts in an adaptable priority queue, removeMin
  adds a vertex to the cloud, its outgoing edges to vertices still in the queue are relaxed with replaceKey.
  The distance label is written dist[v] (the vertices are named A to F). Ties in removeMin go to the
  earlier name.
- Huffman coding: removeMin twice (T1, then T2), and the new tree has T1 as its left
  subtree (bit 0) and T2 as its right (bit 1). Ties go to the tree created first: leaves in the order given,
  merged trees in the order they are made.
- Dominance follows Cooper & Torczon (Engineering a Compiler), with their example CFG B0 to B8: every block
  dominates itself, idom(n) is the closest strict dominator, the entry has no predecessors. Sets print as
  B-numbers ({0,1,5} is {B0, B1, B5}). Post-dominators are the dominators of the reverse CFG, and y is control
  dependent on x exactly when x is in y's dominance frontier in the reverse CFG.

## License

MIT
