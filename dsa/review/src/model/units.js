/**
 * The units of CSE 2407 the review drills, in syllabus order (learning goals 1 to 8, plus the special topic).
 * `exam`: the midterm that covered the unit (Exam 1: LGs 1-3, Exam 2: LGs 4-6); null for the units taught
 * after Exam 2, which only the final exam covers. `href`: the compartment that teaches it, from review/.
 */
export const UNITS = [
  { id: 'lg1', lg: 'LG 1', title: 'Lists, stacks and queues', exam: 1, href: '../analysis/#/arrays' },
  { id: 'lg2', lg: 'LG 2', title: 'Asymptotic analysis', exam: 1, href: '../analysis/#/bigoh' },
  { id: 'lg3', lg: 'LG 3', title: 'Searching and sorting', exam: 1, href: '../analysis/#/recursion' },
  { id: 'lg4', lg: 'LG 4', title: 'Recurrences and the master theorem', exam: 2, href: '../master/' },
  { id: 'lg5', lg: 'LG 5', title: 'Binary search trees and AVL trees', exam: 2, href: '../trees/' },
  { id: 'lg6', lg: 'LG 6', title: 'Heaps and priority queues', exam: 2, href: '../heaps/' },
  { id: 'lg7', lg: 'LG 7', title: 'Hash tables', exam: null, href: '../maps/' },
  { id: 'lg8-1', lg: 'LG 8.1', title: 'Graphs, BFS, DFS, topological sort', exam: null, href: '../graphs/' },
  { id: 'lg8-2', lg: 'LG 8.2', title: 'Shortest paths (Dijkstra)', exam: null, href: '../dijkstra/' },
  { id: 'lg8-3', lg: 'LG 8.3', title: 'Minimum spanning trees and union-find', exam: null, href: '../graphs/#/msts' },
  { id: 'st', lg: 'Special topic', title: 'Huffman coding', exam: null, href: '../huffman/' },
];

export const unit = (id) => UNITS.find((u) => u.id === id);

/** Units no midterm covered: taught after Exam 2 (LG 7 was taught before it but left to the final). */
export const SINCE_EXAM2 = UNITS.filter((u) => u.exam == null).map((u) => u.id);
