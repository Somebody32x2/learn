import { p } from '../../../shared/ui/dom.js';
import { SETS } from '../model/bank.js';
import { drill } from '../ui/drill.js';

const set = SETS.since;

export default {
  id: 'since-exam2',
  title: 'Since Exam 2',
  group: 'Multiple choice',
  blurb: '40 harder questions on the units no midterm tested: hash tables, graph traversals and topological sort, Dijkstra, minimum spanning trees and union-find, and Huffman coding.',
  quiz: set.questions,
  render(root) {
    root.append(
      p('Exam 1 covered LGs 1 to 3 and Exam 2 LGs 4 to 6. Hash tables (LG 7) and graphs (LG 8) were taught around and after Exam 2 but never examined, so the final is the first exam on them. These 40 questions go deeper than the cumulative set on exactly those units: probe sequences after removals and rehashing, edge types, cycles in topological sort, Dijkstra with lazy deletion, union by size, the cut property, and the special topic, Huffman coding.'),
      drill(set),
    );
  },
};
