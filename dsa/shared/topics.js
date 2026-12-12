/**
 * DSA's data: the subject (code, chalk colour, mark), its topics in the order the DSA home lists them, the
 * extras, and the final review (a tab of its own). Each topic is a compartment: a folder with its own index.html (<html data-site="<storage>">), mounted
 * with shared/shell.js (trees/ has its own copy). Its `chapters` mirror the compartment's src/lessons (id, title,
 * blurb, in reading order) so this page can list them without loading every lesson; shared/tests/topics.test.js
 * checks that they match. Marks: one 60 x 36 line drawing in chrome.css's vocabulary (.t thin, .w white chalk,
 * .dot / .soft filled in the class's chalk).
 */
export const subject = {
  code: 'CSE 2407',
  title: 'Data Structures & Algorithms',
  short: 'DSA',
  color: '#93c1ea', // the class's chalk on the hub's board
  blurb: 'Analysis, trees, recurrences, heaps, hash tables, graphs, union-find, shortest paths, Huffman codes and dominators, stepped through figure by figure, with a checkpoint after every idea.',
  mark: '<svg viewBox="0 0 60 36"><path d="M10.69 10.07L15.31 13.93" class="t w"/><path d="M16.18 20.88L13.82 24.12" class="t w"/><circle cx="7" cy="7" r="3.6" class="w"/><circle cx="19" cy="17" r="3.6" class="w"/><circle cx="11" cy="28" r="3.6" class="dot"/><path d="M26 18L33 18M30 19.8L33 18L30 16.2" class="t"/><path d="M44.85 13.29L41.15 20.71" class="t w"/><path d="M49.15 13.29L52.85 20.71" class="t w"/><circle cx="47" cy="9" r="3.6" class="dot"/><circle cx="39" cy="25" r="3.6" class="w"/><circle cx="55" cy="25" r="3.6" class="w"/></svg>',
};

export const topics = [
  {
    href: 'analysis/',
    title: 'Analysis & recursion',
    short: 'Analysis & Recursion', // sidebar and tab title of the topic site
    blurb: 'Shifting entries in arrays, the seven functions, big-Oh with real c and n\u2080, counting primitive operations, justification techniques, and recursion traced call by call.',
    storage: 'analysis', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M8 4V31H56" class="t w"/><path d="M10 29C26 28 42 20 54 5"/><path d="M10 29H54" class="t dash"/><circle cx="40" cy="17.4" r="3" class="dot"/></svg>',
    chapters: [
      { id: 'arrays', title: 'Arrays and shifting', blurb: 'Keep a sorted array of best lap times: inserting and removing means shifting neighbors, and the shifts grow with n.' },
      { id: 'growth', title: 'The seven functions', blurb: 'Constant, logarithm, linear, n log n, quadratic, cubic, exponential: plotted, tabulated, and raced against a budget.' },
      { id: 'bigoh', title: 'Big-Oh, Omega, Theta', blurb: 'Bound a function by c\u00b7g(n) from some n\u2080 on: pick c, find n\u2080 on the plot, and learn the rules that let you skip the algebra.' },
      { id: 'loops', title: 'Counting operations', blurb: 'Count primitive operations line by line, find the best and worst cases, and read the big-Oh of common loop shapes.' },
      { id: 'justify', title: 'Justification techniques', blurb: 'Counterexamples, contrapositive and contradiction, induction pictured as growing squares, and loop invariants checked on every pass.' },
      { id: 'recursion', title: 'Recursion', blurb: 'Calls that call themselves: traced call by call, sorted into linear, binary and multiple recursion, with a recipe for writing your own.' },
    ],
  },
  {
    href: 'trees/',
    title: 'Trees & AVL rotations',
    short: 'Tree Rotations', // sidebar and tab title of the topic site
    blurb: 'General and binary trees, their representations and traversals, binary search trees, balance, single and double rotations, restructure(x), AVL insertion and deletion, and their running times.',
    storage: 'tree-rotations', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M10.69 10.07L15.31 13.93" class="t w"/><path d="M16.18 20.88L13.82 24.12" class="t w"/><circle cx="7" cy="7" r="3.6" class="w"/><circle cx="19" cy="17" r="3.6" class="w"/><circle cx="11" cy="28" r="3.6" class="dot"/><path d="M26 18L33 18M30 19.8L33 18L30 16.2" class="t"/><path d="M44.85 13.29L41.15 20.71" class="t w"/><path d="M49.15 13.29L52.85 20.71" class="t w"/><circle cx="47" cy="9" r="3.6" class="dot"/><circle cx="39" cy="25" r="3.6" class="w"/><circle cx="55" cy="25" r="3.6" class="w"/></svg>',
    chapters: [
      { id: 'basics', title: 'Binary trees', blurb: 'The vocabulary everything else is built on, and one picture habit that will make rotations obvious later.' },
      { id: 'traversals', title: 'General trees and traversals', blurb: 'Trees with any number of children, two ways to store a tree, and the walks that visit every node: preorder, postorder, breadth-first, inorder and the Euler tour, with what each is good for.' },
      { id: 'bst', title: 'Binary search trees', blurb: 'Ordered keys make search fast, as long as the tree stays short.' },
      { id: 'balance', title: 'Height and balance', blurb: 'The one rule an AVL tree keeps, and what an insertion does to it.' },
      { id: 'rotations', title: 'Rotations', blurb: 'The single move every balanced tree is built from: swap a parent and child without breaking the order.' },
      { id: 'restructure', title: 'Trinode restructure', blurb: 'restructure(x): the single operation behind every AVL fix. Four cases, one result.' },
      { id: 'avl-insert', title: 'AVL insertion', blurb: 'Insert like a BST, walk up, restructure once. Every step, on real keys.' },
      { id: 'avl-delete', title: 'AVL deletion', blurb: 'Same restructure, two twists: y is on the other side, and the fix can cascade.' },
      { id: 'running-time', title: 'Running time', blurb: 'Rotations and restructures are O(1); search, insertion and deletion are O(log n). Why.' },
      { id: 'practice', title: 'Restructure drills', blurb: 'Endless random trees. Find z, y, x, name the case, predict b, then watch it run.' },
      { id: 'playground', title: 'Playground', blurb: 'Any keys, any order. Compare a plain BST with an AVL tree on the same input.' },
    ],
  },
  {
    href: 'master/',
    title: 'The master theorem',
    short: 'Master Theorem', // sidebar and tab title of the topic site
    blurb: 'Solve divide-and-conquer recurrences T(n) = aT(n/b) + f(n): why the three cases work, how to remember them, and generated practice that walks you through mistakes.',
    storage: 'master', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M10.78 9.8L8.22 14.2" class="t w"/><path d="M15.22 9.8L17.78 14.2" class="t w"/><circle cx="13" cy="6" r="3.2" class="w"/><circle cx="6" cy="18" r="3.2" class="w"/><circle cx="20" cy="18" r="3.2" class="w"/><circle cx="3" cy="30" r="1.6" class="wdot"/><circle cx="8" cy="30" r="1.6" class="wdot"/><circle cx="13" cy="30" r="1.6" class="wdot"/><circle cx="18" cy="30" r="1.6" class="wdot"/><circle cx="23" cy="30" r="1.6" class="wdot"/><rect x="30" y="3" width="28.8" height="6" rx="1" class="soft"/><rect x="30" y="15" width="21.6" height="6" rx="1" class="soft"/><rect x="30" y="27" width="14.4" height="6" rx="1" class="soft"/></svg>',
    chapters: [
      { id: 'recurrences', title: 'Divide-and-conquer recurrences', blurb: 'Where T(n) = aT(n/b) + f(n) comes from: read a, b and f(n) straight off the code.' },
      { id: 'recursion-tree', title: 'The recursion tree', blurb: 'Unroll the recurrence into a tree: level i costs a^i f(n/b^i), and there are n^(log_b a) leaves.' },
      { id: 'who-wins', title: 'Root, levels, or leaves', blurb: 'For f(n) = n^p the level costs form a geometric series with ratio a/b^p. Compare a with b^p and you know the case.' },
      { id: 'three-cases', title: 'The three cases', blurb: 'Proposition 13.1.22 word for word, what epsilon, k and the regularity condition mean, and one worked example per case.' },
      { id: 'fine-print', title: 'The fine print', blurb: 'When the theorem does not apply, why regularity holds for polynomial f, and which details (constants, lower-order terms, floors) you can ignore.' },
      { id: 'memorize', title: 'Memorize it', blurb: 'A one-line mnemonic, a fill-in-the-blanks drill of the exact statement, and the a versus b^p shortcut.' },
      { id: 'practice', title: 'Practice', blurb: 'Generated problems for every case. A wrong answer starts a guided walkthrough that marks the step where your reasoning broke.' },
      { id: 'walkthrough', title: 'Walk through any recurrence', blurb: 'Type in any T(n) = aT(n/b) + c n^p log^k n, or pick a classic, and get the full solution step by step, as a quiz or as a worked example.' },
    ],
  },
  {
    href: 'heaps/',
    title: 'Heaps',
    short: 'Heaps', // sidebar and tab title of the topic site
    blurb: 'Priority queues from lists to heaps: up-heap and down-heap in O(log n), bottom-up construction in O(n), heap-sort in place, and adaptable priority queues with location-aware entries.',
    storage: 'heaps', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M26.58 9.08L23.42 11.92" class="t w"/><path d="M33.42 9.08L36.58 11.92" class="t w"/><circle cx="30" cy="6" r="3.4" class="dot"/><circle cx="20" cy="15" r="3.4" class="w"/><circle cx="40" cy="15" r="3.4" class="w"/><rect x="5" y="23" width="10" height="9" rx="1" class="soft"/><rect x="15" y="23" width="10" height="9" rx="1" class="t w"/><rect x="25" y="23" width="10" height="9" rx="1" class="t w"/><rect x="35" y="23" width="10" height="9" rx="1" class="t w"/><rect x="45" y="23" width="10" height="9" rx="1" class="t w"/></svg>',
    chapters: [
      { id: 'pq-lists', title: 'Priority queues and lists', blurb: 'The priority queue ADT (insert, min, removeMin, size, isEmpty) and its two list implementations: an unsorted list makes insert O(1), a sorted list makes removeMin O(1).' },
      { id: 'heaps', title: 'Heaps', blurb: 'A complete binary tree with the smallest key on top, stored in a plain array: min in O(1), insert and removeMin in O(log n) with up-heap and down-heap bubbling.' },
      { id: 'bottom-up', title: 'Bottom-up heap construction', blurb: 'When all n keys are known up front, put them in the array and call downheap on every internal node from the last back to the root: a heap in O(n), not O(n log n).' },
      { id: 'sorting', title: 'Sorting with a priority queue', blurb: 'pqSort: insert everything, then removeMin until empty. With an unsorted list it is selection-sort, with a sorted list insertion-sort, both O(n\u00b2); with a heap it is heap-sort, O(n log n), and it can run inside the array itself.' },
      { id: 'adaptable', title: 'Adaptable priority queues', blurb: 'Entries that know their own index: insert returns a token, and remove(e), replaceKey(e, k) and replaceValue(e, v) use it to reach the entry in O(1), then bubble in O(log n).' },
    ],
  },
  {
    href: 'maps/',
    title: 'Maps & hash tables',
    short: 'Maps & Hash Tables', // sidebar and tab title of the topic site
    blurb: 'Find a value by its key: hash codes and compression, chaining, linear and quadratic probing and double hashing, rehashing, and sorted maps for nearest-key queries.',
    storage: 'maps', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><rect x="4" y="4" width="52" height="9" rx="1" class="t w"/><path d="M14.4 4V13M24.8 4V13M35.2 4V13M45.6 4V13" class="t w"/><rect x="24.8" y="4" width="10.4" height="9" rx="1" class="soft"/><path d="M30 13V19.3" class="t w"/><circle cx="30" cy="22.5" r="3.2" class="dot"/><path d="M30 25.7V28.7" class="t w"/><circle cx="30" cy="31.5" r="2.8" class="w"/></svg>',
    chapters: [
      { id: 'map-adt', title: 'The map ADT', blurb: 'Key-value entries with unique keys: get, put and remove, what each returns, and why a plain list makes them all O(n).' },
      { id: 'hash-codes', title: 'Hash codes and compression', blurb: 'A hash function in two stages: any key to an integer, then that integer to a bucket. Why order and primes matter.' },
      { id: 'chaining', title: 'Separate chaining', blurb: 'Each bucket keeps a small list of the entries that hash there. Collisions just make a list longer; searches stay inside one list.' },
      { id: 'open-addressing', title: 'Open addressing', blurb: 'One entry per slot: a colliding key probes other slots in a fixed order. Linear, quadratic and double hashing, and why removal leaves a marker.' },
      { id: 'load-rehash', title: 'Load factor and rehashing', blurb: 'Keep \u03bb = n/N bounded by doubling to a fresh prime and reinserting everything. Expected O(1) operations, O(n) worst case.' },
      { id: 'sorted-maps', title: 'Sorted maps', blurb: 'Keys kept in order answer what a hash table cannot: the nearest key above or below, the first and last, every key in a range.' },
      { id: 'sets', title: 'Sets, multisets and multimaps', blurb: 'Relatives of the map: keys without values, keys with counts, and keys with many values, each built on a map.' },
    ],
  },
  {
    href: 'graphs/',
    title: 'Graphs & traversals',
    short: 'Graphs & Traversals', // sidebar and tab title of the topic site
    blurb: 'Vertices, edges and degrees; edge lists, adjacency lists, maps and matrices; DFS and BFS with edge types; topological sort; minimum spanning trees with Prim-Jarn\u00edk and Kruskal.',
    storage: 'graphs', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M8 8H52M8 8L30 30M52 8L30 30M8 8L30 19L52 8M30 19V30" class="t w"/><circle cx="8" cy="8" r="3.4" class="dot"/><circle cx="52" cy="8" r="3.4" class="w"/><circle cx="30" cy="19" r="3.4" class="w"/><circle cx="30" cy="30" r="3.4" class="dot"/></svg>',
    chapters: [
      { id: 'terms', title: 'Graphs and their vocabulary', blurb: 'Vertices, edges, degrees, paths, cycles and components, and the counting facts that bound every graph algorithm: degrees add up to 2m, and m is at most n(n \u2212 1)/2.' },
      { id: 'representations', title: 'Storing a graph', blurb: 'Edge list, adjacency list, adjacency map, adjacency matrix: what each stores, how it answers getEdge and incident edges, and the running-time table that decides between them.' },
      { id: 'traversals', title: 'Depth-first and breadth-first search', blurb: 'Visit every vertex you can reach, in O(n + m): DFS dives along one path and backs up, BFS spreads out in levels. Tree, back, forward and cross edges, and what each traversal proves.' },
      { id: 'dags', title: 'DAGs and topological sort', blurb: 'Directed graphs with no cycles model "this before that". Put every vertex in an order that respects all the edges, in O(n + m), or find out that a cycle makes it impossible.' },
      { id: 'msts', title: 'Minimum spanning trees', blurb: 'Connect every vertex with the lightest set of edges. The cut property says which edges are safe; Prim-Jarník grows one tree, Kruskal merges a forest. Both in O(m log n).' },
    ],
  },
  {
    href: 'partitions/',
    title: 'Disjoint partitions & union-find',
    short: 'Union-Find', // sidebar and tab title of the topic site
    blurb: 'Elements in disjoint clusters that only ever merge: the partition ADT, clusters as sequences (move the smaller one, O(k + n log n) in all), clusters as trees with union by size and path compression (O(k log* n)), and how Kruskal uses them.',
    storage: 'partitions', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M7.2 25.9L10.8 10.1M16.8 25.9L13.2 10.1" class="t w"/><path d="M40.3 17.4L43.7 10.1M49.7 17.4L46.3 10.1M38.6 23.7V28.2" class="t w"/><circle cx="12" cy="7" r="3.4" class="dot"/><circle cx="6" cy="29" r="3.2" class="w"/><circle cx="18" cy="29" r="3.2" class="w"/><circle cx="45" cy="7" r="3.4" class="dot"/><circle cx="39" cy="20.5" r="3.2" class="w"/><circle cx="51" cy="20.5" r="3.2" class="w"/><circle cx="38.6" cy="31" r="2.8" class="w"/></svg>',
    chapters: [
      { id: 'partition-adt', title: 'The partition ADT', blurb: 'Clusters that never overlap and only ever merge, each named by a leader: makeCluster, union and find, and the problems they answer, Kruskal\u2019s first.' },
      { id: 'sequences', title: 'Clusters as sequences', blurb: 'Each cluster a list, each position pointing at its list: find in O(1), union moves the smaller list into the larger, and k operations cost O(k + n log n).' },
      { id: 'trees', title: 'Clusters as trees', blurb: 'Each position points only at its parent and the root leads: union links two roots in O(1), and union by size keeps every find at most log\u2082 n hops.' },
      { id: 'path-compression', title: 'Path compression and log* n', blurb: 'Every find points the nodes it passed straight at the root. With union by size, k operations take O(k log* n): constant per operation in practice.' },
      { id: 'sandbox', title: 'Sandbox', blurb: 'Your own operations on sequences or on trees, with or without the two heuristics: predict each leader, each move and each pointer, then step through.' },
    ],
  },
  {
    href: 'dijkstra/',
    title: 'Dijkstra\u2019s algorithm',
    short: 'Dijkstra\u2019s Algorithm', // sidebar and tab title of the topic site
    blurb: 'Shortest paths from one source with nonnegative weights: labels, relaxation, why the nearest vertex is final, and O((n + m) log n) with a heap.',
    storage: 'dijkstra', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M6 18L22 6L40 8L54 22"/><path d="M6 18L24 30L42 28L54 22" class="t w"/><path d="M22 6L24 30" class="t w"/><circle cx="6" cy="18" r="3.2" class="dot"/><circle cx="22" cy="6" r="3.2" class="dot"/><circle cx="40" cy="8" r="3.2" class="dot"/><circle cx="54" cy="22" r="3.2" class="dot"/><circle cx="24" cy="30" r="3.2" class="w"/><circle cx="42" cy="28" r="3.2" class="w"/></svg>',
    chapters: [
      { id: 'dijkstra', title: 'Dijkstra\u2019s algorithm', blurb: 'Shortest paths from one source in a graph with nonnegative edge weights: grow a cloud of finished vertices, nearest first, relaxing edges as you go.' },
    ],
  },
  {
    href: 'huffman/',
    title: 'Huffman coding',
    short: 'Huffman Coding', // sidebar and tab title of the topic site
    blurb: 'Prefix-free codes drawn as binary trees: merge the two least frequent trees until one is left, decode bit by bit, and see why the greedy choice is optimal.',
    storage: 'huffman', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M27.6 7.2 20 13" class="t w"/><path d="M32.4 7.2 41.6 14.6" class="t w"/><path d="M42.2 19.8 39.5 25" class="t w"/><path d="M45.8 19.8 48.5 25" class="t w"/><circle cx="30" cy="5" r="3.2" class="w"/><rect x="11" y="13" width="11" height="8" rx="1" class="soft"/><circle cx="44" cy="17" r="3.2" class="w"/><rect x="33" y="25" width="10" height="8" rx="1" class="t w"/><rect x="45" y="25" width="10" height="8" rx="1" class="t w"/></svg>',
    chapters: [
      { id: 'huffman', title: 'Huffman coding', blurb: 'Give frequent characters short codes and rare ones long codes, with no code the beginning of another: repeatedly merge the two least frequent trees.' },
    ],
  },
  {
    href: 'dominance/',
    title: 'Dominance',
    short: 'Dominance', // sidebar and tab title of the topic site
    blurb: 'Control-flow graphs from a compiler\u2019s view: dominators and the dominator tree, natural loops, dominance frontiers and \u03c6-placement for SSA, post-dominators and control dependence.',
    storage: 'dominance', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M27 9 17 14.5M33 9 43 14.5M17 21.5 27 27M43 21.5 33 27" class="t w"/><path d="M30 9.5v17" class="t dash"/><rect x="24" y="2" width="12" height="7" rx="1" class="soft"/><rect x="8" y="14.5" width="12" height="7" rx="1" class="t w"/><rect x="40" y="14.5" width="12" height="7" rx="1" class="t w"/><rect x="24" y="27" width="12" height="7" rx="1" class="soft"/></svg>',
    chapters: [
      { id: 'dominators', title: 'Dominators', blurb: 'Which blocks every path to a block must pass through: the iterative algorithm, immediate dominators, the dominator tree, and loops.' },
      { id: 'frontiers', title: 'Dominance frontiers', blurb: 'Where a block\u2019s dominance ends: the definition, Cooper, Harvey and Kennedy\u2019s runner algorithm, and \u03c6-placement for SSA form.' },
      { id: 'post-dominators', title: 'Post-dominators', blurb: 'Dominance run backwards from the exit: what must run after a block, where branches meet again, and control dependence.' },
    ],
  },
];

/**
 * The final review: not a topic but its own tab on the DSA home and one page (review/, <html data-site="review">,
 * its own src/main.js). Its practice mixes every section by default; `sections` mirror review/src/model/sections.js
 * (id, group, title, blurb) so the DSA home can list them without loading the question banks; shared/tests/topics.test.js
 * checks that they match.
 */
export const review = {
  href: 'review/',
  title: 'Final review',
  short: 'Final Review', // sidebar and tab title of the review page
  blurb: '140 exam-style questions (100 cumulative, 40 on hashing and graphs, which no midterm covered) with every option explained, and application problems graded as strictly as the exams.',
  storage: 'review', // localStorage namespace of the review's progress
  mark: '<svg viewBox="0 0 60 36"><rect x="6" y="3" width="8" height="8" rx="1" class="t w"/><path d="M7.6 7.2 9.6 9.2 13 4.6" class="t"/><path d="M20 7H54" class="t w"/><rect x="6" y="14" width="8" height="8" rx="1" class="t w"/><path d="M7.6 18.2 9.6 20.2 13 15.6" class="t"/><path d="M20 18H46" class="t w"/><rect x="6" y="25" width="8" height="8" rx="1" class="soft"/><path d="M20 29H38" class="t w"/></svg>',
  sections: [
    { id: 'cumulative', group: 'Sections', title: 'Cumulative', blurb: '100 baseline-style questions over every unit, from array lists to minimum spanning trees, with every option explained.' },
    { id: 'since-exam2', group: 'Sections', title: 'Since Exam 2', blurb: '40 harder questions on the units no midterm tested: hash tables, graph traversals and topological sort, Dijkstra, minimum spanning trees and union-find, and Huffman coding.' },
    { id: 'application', group: 'Sections', title: 'Application problems', blurb: 'Seven exam-style problems: choose a structure or algorithm, justify it, write the Java, trace it, bound it. Model solutions and a rubric as strict as the exams.' },
    { id: 'lg1', group: 'Cumulative, by unit', title: 'LG 1 \u00b7 Lists, stacks and queues' },
    { id: 'lg2', group: 'Cumulative, by unit', title: 'LG 2 \u00b7 Asymptotic analysis' },
    { id: 'lg3', group: 'Cumulative, by unit', title: 'LG 3 \u00b7 Searching and sorting' },
    { id: 'lg4', group: 'Cumulative, by unit', title: 'LG 4 \u00b7 Recurrences and the master theorem' },
    { id: 'lg5', group: 'Cumulative, by unit', title: 'LG 5 \u00b7 Binary search trees and AVL trees' },
    { id: 'lg6', group: 'Cumulative, by unit', title: 'LG 6 \u00b7 Heaps and priority queues' },
    { id: 'lg7', group: 'Cumulative, by unit', title: 'LG 7 \u00b7 Hash tables' },
    { id: 'lg8-1', group: 'Cumulative, by unit', title: 'LG 8.1 \u00b7 Graphs, BFS, DFS, topological sort' },
    { id: 'lg8-2', group: 'Cumulative, by unit', title: 'LG 8.2 \u00b7 Shortest paths (Dijkstra)' },
    { id: 'lg8-3', group: 'Cumulative, by unit', title: 'LG 8.3 \u00b7 Minimum spanning trees and union-find' },
  ],
};

/**
 * Extras: structures that come up in interviews, libraries and later courses but are not on the syllabus.
 * One compartment (extra/, one chapter each), listed after the topics. Chapter id = extra/#/<id>.
 */
export const extras = {
  href: 'extra/',
  title: 'Extras',
  short: 'Extras',
  blurb: 'Not on the syllabus: data structures you will meet in libraries, interviews and later courses.',
  storage: 'extra',
  mark: '<svg viewBox="0 0 60 36"><path d="M6 30H54M6 19H54" class="t w"/><path d="M6 8H54"/><circle cx="6" cy="8" r="2.4" class="dot"/><circle cx="38" cy="8" r="2.4" class="dot"/><circle cx="54" cy="8" r="2.4" class="dot"/><circle cx="6" cy="19" r="2" class="wdot"/><circle cx="22" cy="19" r="2" class="wdot"/><circle cx="38" cy="19" r="2" class="wdot"/><circle cx="54" cy="19" r="2" class="wdot"/><circle cx="6" cy="30" r="1.6" class="wdot"/><circle cx="14" cy="30" r="1.6" class="wdot"/><circle cx="22" cy="30" r="1.6" class="wdot"/><circle cx="30" cy="30" r="1.6" class="wdot"/><circle cx="38" cy="30" r="1.6" class="wdot"/><circle cx="46" cy="30" r="1.6" class="wdot"/><circle cx="54" cy="30" r="1.6" class="wdot"/></svg>',
  chapters: [
    { id: 'red-black', title: 'Red-black trees', blurb: 'Balance a binary search tree with one bit per node: a color. Height at most 2 log(n + 1), at most one restructure per insertion, and a hidden (2,4) tree.' },
    { id: 'splay', title: 'Splay trees', blurb: 'A binary search tree with no balance information at all: every access rotates the node to the root. Any single operation can be slow, but every sequence of m of them costs O(m log n).' },
    { id: 'b-trees', title: 'B-trees', blurb: 'Search trees with many keys per node and every leaf at the same depth: split on overflow, transfer or fuse on underflow, and a search reads only O(log_d n) nodes. The index behind databases and file systems.' },
    { id: 'skip-lists', title: 'Skip lists', blurb: 'A sorted linked list with express lanes: each key climbs to the next level on a coin flip, which gives O(log n) expected search, insert and remove without any rebalancing.' },
    { id: 'bloom', title: 'Bloom filters', blurb: 'A bit array and k hash functions that answer \u201cnot in the set\u201d for certain or \u201cmaybe\u201d: about 10 bits per item for a 1% false positive rate, whatever the items are.' },
    { id: 'tries', title: 'Tries', blurb: 'A tree that branches on one character per level: look up a word of length m in O(dm) time no matter how many words are stored, and list every word with a given prefix.' },
    { id: 'range-trees', title: 'Segment & Fenwick trees', blurb: 'Sums over any range of an array that keeps changing, both in O(log n): a tree of interval sums, and its compact cousin indexed by the bits of i.' },
  ],
};

/** The topic (or the extras) a compartment belongs to, by its storage namespace. */
export const topicOf = (storage) => [...topics, extras].find((t) => t.storage === storage);
