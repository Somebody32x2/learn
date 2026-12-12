import { p } from '../../../shared/ui/dom.js';
import { callout } from '../../../shared/ui/figure.js';
import { SETS } from '../model/bank.js';
import { drill } from '../ui/drill.js';

const set = SETS.cumulative;

export default {
  id: 'cumulative',
  title: 'Cumulative drill',
  group: 'Multiple choice',
  blurb: '100 baseline-style questions over every unit, from array lists to minimum spanning trees, with every option explained.',
  quiz: set.questions,
  render(root) {
    root.append(
      p('One hundred questions in the style of the baseline section, weighted toward the units with the most material: lists, stacks and queues; asymptotics; searching and sorting; recurrences; trees; heaps; hashing; graphs, shortest paths and spanning trees. Answers on traces (heap arrays, AVL rotations, probe sequences, traversal orders, Dijkstra labels, Kruskal\u2019s choices, master theorem cases) are computed by the same models as the lessons\u2019 figures.'),
      p('After you answer, every option says why it is right or which mistake leads to it. Pick units to focus on, shuffle, drill only what you have not got right yet, or switch to exam mode for 30 questions with the answers held back until the end.'),
      drill(set),
      callout('note', 'Answering the exam way', 'Read every choice before picking one: the distractors are the classic slips (1-based heap formulas, BFS order where DFS was asked, the first label instead of the final one). Assume the tightest bound unless the question says otherwise, as the exams do.'),
    );
  },
};
