/**
 * The umbrella's compartments, in the order the homepage lists them.
 * Adding a compartment: make a folder with its own index.html (<html data-site="<storage>">),
 * mount it with shared/shell.js, then add an entry here.
 */
export const topics = [
  {
    href: 'analysis/',
    title: 'Analysis & recursion',
    blurb: 'Shifting entries in arrays, the seven functions, big-Oh with real c and n\u2080, counting primitive operations, justification techniques, and recursion traced call by call.',
    chapters: ['Arrays and shifting', 'The seven functions', 'Big-Oh, Omega, Theta', 'Counting operations', 'Justification techniques', 'Recursion'],
    storage: 'analysis',
    art: '<svg viewBox="0 0 120 80"><path d="M14 10v60h96" /><path d="M18 66c30-2 58-18 86-54" /><path d="M18 66h86" stroke-dasharray="3 4" /><circle cx="70" cy="40" r="5" fill="var(--yellow-bg)" /></svg>',
  },
  {
    href: 'trees/',
    title: 'Trees & AVL rotations',
    blurb: 'General and binary trees, their representations and traversals, binary search trees, balance, single and double rotations, restructure(x), AVL insertion and deletion, and their running times.',
    chapters: ['Binary trees', 'General trees & traversals', 'BSTs', 'Height & balance', 'Rotations', 'restructure(x)', 'AVL insert', 'AVL delete', 'Running time', 'Drills', 'Playground'],
    storage: 'tree-rotations', // localStorage namespace of that compartment's quiz progress
    art: '<svg viewBox="0 0 120 80"><path d="M60 14 34 40M60 14l26 26M34 40 20 66M34 40l14 26" /><circle cx="60" cy="14" r="9" fill="var(--surface)" /><circle cx="34" cy="40" r="9" fill="var(--surface)" /><circle cx="86" cy="40" r="9" fill="var(--blue-bg)" /><circle cx="20" cy="66" r="9" fill="var(--surface)" /><circle cx="48" cy="66" r="9" fill="var(--surface)" /></svg>',
  },
  {
    href: 'master/',
    title: 'The master theorem',
    blurb: 'Solve divide-and-conquer recurrences T(n) = aT(n/b) + f(n): why the three cases work, how to remember them, and generated practice that walks you through mistakes.',
    chapters: ['Recurrences', 'Recursion trees', 'Who wins', 'The three cases', 'Fine print', 'Memorize', 'Practice', 'Walkthrough'],
    storage: 'master',
    art: '<svg viewBox="0 0 120 80"><rect x="10" y="10" width="100" height="10" rx="2" fill="var(--surface)" /><rect x="22" y="28" width="76" height="10" rx="2" fill="var(--surface)" /><rect x="34" y="46" width="52" height="10" rx="2" fill="var(--surface)" /><rect x="44" y="64" width="32" height="10" rx="2" fill="var(--yellow-bg)" /></svg>',
  },
  {
    href: 'heaps/',
    title: 'Heaps',
    blurb: 'Priority queues from lists to heaps: up-heap and down-heap in O(log n), bottom-up construction in O(n), heap-sort in place, and adaptable priority queues with location-aware entries.',
    chapters: ['Priority queues and lists', 'Heaps', 'Bottom-up heap construction', 'Sorting with a priority queue', 'Adaptable priority queues'],
    storage: 'heaps',
    art: '<svg viewBox="0 0 120 80"><path d="M60 12 36 34M60 12l24 22M36 34 24 52M36 34l12 18" /><circle cx="60" cy="12" r="8" fill="var(--blue-bg)" /><circle cx="36" cy="34" r="8" fill="var(--surface)" /><circle cx="84" cy="34" r="8" fill="var(--surface)" /><circle cx="24" cy="52" r="8" fill="var(--surface)" /><circle cx="48" cy="52" r="8" fill="var(--surface)" /><rect x="25" y="64" width="70" height="12" rx="2" fill="var(--surface)" /><path d="M39 64v12M53 64v12M67 64v12M81 64v12" /><rect x="81" y="64" width="14" height="12" rx="2" fill="var(--green-bg)" /></svg>',
  },
  {
    href: 'maps/',
    title: 'Maps & hash tables',
    blurb: 'Find a value by its key: hash codes and compression, chaining, linear and quadratic probing and double hashing, rehashing, and sorted maps for nearest-key queries.',
    chapters: ['The map ADT', 'Hash codes and compression', 'Separate chaining', 'Open addressing', 'Load factor and rehashing', 'Sorted maps', 'Sets, multisets and multimaps'],
    storage: 'maps',
    art: '<svg viewBox="0 0 120 80"><rect x="14" y="14" width="92" height="16" rx="2" fill="var(--surface)" /><path d="M32.4 14v16M50.8 14v16M69.2 14v16M87.6 14v16" /><rect x="51.8" y="15" width="16.4" height="14" fill="var(--blue-bg)" /><path d="M60 30v12" /><circle cx="60" cy="50" r="8" fill="var(--blue-bg)" /><circle cx="60" cy="70" r="7" fill="var(--surface)" /><path d="M60 58v5M23 30v8" /><circle cx="23" cy="44" r="6" fill="var(--surface)" /></svg>',
  },
  {
    href: 'graphs/',
    title: 'Graphs & traversals',
    blurb: 'Vertices, edges and degrees; edge lists, adjacency lists, maps and matrices; DFS and BFS with edge types; topological sort; minimum spanning trees with Prim-Jarn\u00edk and Kruskal; union-find.',
    chapters: ['Graphs and their vocabulary', 'Storing a graph', 'DFS and BFS', 'DAGs and topological sort', 'Minimum spanning trees', 'Union-find'],
    storage: 'graphs',
    art: '<svg viewBox="0 0 120 80"><path d="M22 20h76M22 20l38 44M98 20 60 64M22 20 60 40l38-20M60 40v24" /><circle cx="22" cy="20" r="7" fill="var(--blue-bg)" /><circle cx="98" cy="20" r="7" fill="var(--surface)" /><circle cx="60" cy="40" r="7" fill="var(--surface)" /><circle cx="60" cy="64" r="7" fill="var(--green-bg)" /></svg>',
  },
  {
    href: 'dijkstra/',
    title: 'Dijkstra\u2019s algorithm',
    blurb: 'Shortest paths from one source with nonnegative weights: labels, relaxation, why the nearest vertex is final, and O((n + m) log n) with a heap.',
    chapters: ['Dijkstra\u2019s algorithm'],
    storage: 'dijkstra',
    art: '<svg viewBox="0 0 120 80"><path d="M20 40 56 14M20 40l36 26M56 14l44 26M56 66l44-26M56 14v52" /><circle cx="20" cy="40" r="9" fill="var(--green-bg)" /><circle cx="56" cy="14" r="9" fill="var(--blue-bg)" /><circle cx="56" cy="66" r="9" fill="var(--surface)" /><circle cx="100" cy="40" r="9" fill="var(--surface)" /></svg>',
  },
  {
    href: 'huffman/',
    title: 'Huffman coding',
    blurb: 'Prefix-free codes drawn as binary trees: merge the two least frequent trees until one is left, decode bit by bit, and see why the greedy choice is optimal.',
    chapters: ['Huffman coding'],
    storage: 'huffman',
    art: '<svg viewBox="0 0 120 80"><path d="M60 12 34 36M60 12l26 24M86 36 70 60M86 36l16 24" /><circle cx="60" cy="12" r="8" fill="var(--surface)" /><rect x="26" y="29" width="16" height="14" rx="2" fill="var(--blue-bg)" /><circle cx="86" cy="36" r="8" fill="var(--surface)" /><rect x="62" y="53" width="16" height="14" rx="2" fill="var(--surface)" /><rect x="94" y="53" width="16" height="14" rx="2" fill="var(--surface)" /></svg>',
  },
  {
    href: 'dominance/',
    title: 'Dominance',
    blurb: 'Control-flow graphs from a compiler\u2019s view: dominators and the dominator tree, natural loops, dominance frontiers and \u03c6-placement for SSA, post-dominators and control dependence.',
    chapters: ['Dominators', 'Dominance frontiers', 'Post-dominators'],
    storage: 'dominance',
    art: '<svg viewBox="0 0 120 80"><path d="M60 16v14M60 30 34 48M60 30l26 18M34 48l26 18M86 48 60 66" /><rect x="50" y="6" width="20" height="12" rx="2" fill="var(--green-bg)" /><rect x="50" y="26" width="20" height="12" rx="2" fill="var(--green-bg)" /><rect x="24" y="44" width="20" height="12" rx="2" fill="var(--surface)" /><rect x="76" y="44" width="20" height="12" rx="2" fill="var(--surface)" /><rect x="50" y="62" width="20" height="12" rx="2" fill="var(--blue-bg)" /></svg>',
  },
];

/**
 * Extras: structures that come up in interviews, libraries and later courses but are not on the syllabus.
 * They live in one compartment (extra/, one chapter each) and the homepage lists them in their own, quieter
 * section below the topics. `id` is the chapter id (extra/#/<id>).
 */
export const extras = {
  href: 'extra/',
  title: 'Extras',
  blurb: 'Not on the syllabus: data structures you will meet in libraries, interviews and later courses.',
  storage: 'extra',
  chapters: [
    { id: 'red-black', title: 'Red-black trees', blurb: 'A balanced BST that colors nodes instead of storing heights: recolor or restructure after insert.' },
    { id: 'splay', title: 'Splay trees', blurb: 'No balance info at all: move every accessed node to the root with zig, zig-zig and zig-zag.' },
    { id: 'b-trees', title: 'B-trees', blurb: 'Many keys per node, all leaves at one depth: split a full node and push its middle key up.' },
    { id: 'skip-lists', title: 'Skip lists', blurb: 'Sorted linked lists stacked in levels by coin flips: expected O(log n) search with no rotations.' },
    { id: 'bloom', title: 'Bloom filters', blurb: 'A bit array and k hash functions: "definitely not here" or "probably here" in very little space.' },
    { id: 'tries', title: 'Tries', blurb: 'A tree of characters: search and prefix queries in time set by the word, not by how many words.' },
    { id: 'range-trees', title: 'Segment & Fenwick trees', blurb: 'Range sums with point updates, both in O(log n): a tree of interval sums and a lowbit trick on an array.' },
  ],
};
