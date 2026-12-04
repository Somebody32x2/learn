/**
 * DSA's data: the subject (code, chalk colour, mark), its topics in the order the DSA home lists them, and the
 * extras. Each topic is a compartment: a folder with its own index.html (<html data-site="<storage>">), mounted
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
  blurb: 'Trees, recurrences, heaps, shortest paths, Huffman codes and dominators, stepped through figure by figure, with a checkpoint after every idea.',
  mark: '<svg viewBox="0 0 60 36"><path d="M10.69 10.07L15.31 13.93" class="t w"/><path d="M16.18 20.88L13.82 24.12" class="t w"/><circle cx="7" cy="7" r="3.6" class="w"/><circle cx="19" cy="17" r="3.6" class="w"/><circle cx="11" cy="28" r="3.6" class="dot"/><path d="M26 18L33 18M30 19.8L33 18L30 16.2" class="t"/><path d="M44.85 13.29L41.15 20.71" class="t w"/><path d="M49.15 13.29L52.85 20.71" class="t w"/><circle cx="47" cy="9" r="3.6" class="dot"/><circle cx="39" cy="25" r="3.6" class="w"/><circle cx="55" cy="25" r="3.6" class="w"/></svg>',
};

export const topics = [
  {
    href: 'trees/',
    title: 'Trees & AVL rotations',
    short: 'Tree Rotations', // sidebar and tab title of the topic site
    blurb: 'Binary search trees, balance, single and double rotations, restructure(x), AVL insertion and deletion, and their running times.',
    storage: 'tree-rotations', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M10.69 10.07L15.31 13.93" class="t w"/><path d="M16.18 20.88L13.82 24.12" class="t w"/><circle cx="7" cy="7" r="3.6" class="w"/><circle cx="19" cy="17" r="3.6" class="w"/><circle cx="11" cy="28" r="3.6" class="dot"/><path d="M26 18L33 18M30 19.8L33 18L30 16.2" class="t"/><path d="M44.85 13.29L41.15 20.71" class="t w"/><path d="M49.15 13.29L52.85 20.71" class="t w"/><circle cx="47" cy="9" r="3.6" class="dot"/><circle cx="39" cy="25" r="3.6" class="w"/><circle cx="55" cy="25" r="3.6" class="w"/></svg>',
    chapters: [
      { id: 'basics', title: 'Binary trees', blurb: 'The vocabulary everything else is built on, and one picture habit that will make rotations obvious later.' },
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
    blurb: 'Heap order and complete binary trees stored in an array: insert with up-heap, removeMin with down-heap, both O(log n).',
    storage: 'heaps', // localStorage namespace of the topic's checkpoint progress
    mark: '<svg viewBox="0 0 60 36"><path d="M26.58 9.08L23.42 11.92" class="t w"/><path d="M33.42 9.08L36.58 11.92" class="t w"/><circle cx="30" cy="6" r="3.4" class="dot"/><circle cx="20" cy="15" r="3.4" class="w"/><circle cx="40" cy="15" r="3.4" class="w"/><rect x="5" y="23" width="10" height="9" rx="1" class="soft"/><rect x="15" y="23" width="10" height="9" rx="1" class="t w"/><rect x="25" y="23" width="10" height="9" rx="1" class="t w"/><rect x="35" y="23" width="10" height="9" rx="1" class="t w"/><rect x="45" y="23" width="10" height="9" rx="1" class="t w"/></svg>',
    chapters: [
      { id: 'heaps', title: 'Heaps', blurb: 'A complete binary tree with the smallest key on top, stored in a plain array: min in O(1), insert and removeMin in O(log n).' },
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
    { id: 'union-find', title: 'Union-find', blurb: 'Keep a collection of disjoint sets under merges, and answer "same set?" in nearly constant time: a forest of parent pointers, union by size and path compression.' },
    { id: 'range-trees', title: 'Segment & Fenwick trees', blurb: 'Sums over any range of an array that keeps changing, both in O(log n): a tree of interval sums, and its compact cousin indexed by the bits of i.' },
  ],
};

/** The topic (or the extras) a compartment belongs to, by its storage namespace. */
export const topicOf = (storage) => [...topics, extras].find((t) => t.storage === storage);
