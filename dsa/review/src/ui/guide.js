import { h, p } from '../../../shared/ui/dom.js';
import { callout } from '../../../shared/ui/figure.js';
import { UNITS } from '../model/units.js';
import { CUMULATIVE, SINCE_EXAM2 } from '../model/bank.js';
import { PROBLEMS } from '../model/problems.js';
import { EXAM } from '../model/practice.js';

const EXAM_SIZE = EXAM.size;
const EXAM_PASS = EXAM.pass;

/**
 * "How the final works": what the final covers, how it is graded, and where each unit is drilled and taught. The
 * practice view shows it under Guide (main.js passes its HTML as the bank's guide); its #/<topic> links start a deck.
 */
const heading = (title) => h('h2', { class: 'reveal', html: title });

function coverage() {
  const count = (qs, id) => qs.filter((q) => q.unit === id).length;
  const rows = UNITS.map((u) => {
    const probs = PROBLEMS.filter((pr) => pr.units.includes(u.id)).length;
    const c = count(CUMULATIVE, u.id);
    return `<tr><td>${u.lg}</td><td><a href="${u.href}">${u.title}</a></td><td>${u.exam ? `Exam ${u.exam}` : '<b>final only</b>'}</td><td class="mono">${c ? `<a href="#/${u.id}">${c}</a>` : '\u2013'}</td><td class="mono">${count(SINCE_EXAM2, u.id) || '\u2013'}</td><td class="mono">${probs || '\u2013'}</td></tr>`;
  });
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Goal</th><th>Unit</th><th>Tested on</th><th>Cumulative</th><th>Since Exam 2</th><th>Problems</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

export function guide(root) {
  root.append(
    p('The final (Exam 3) is <b>cumulative</b>: every learning goal from linear ADTs to minimum spanning trees. The midterms each covered only the material since the one before: Exam 1 LGs 1\u20133, Exam 2 LGs 4\u20136. <b>Hash tables and graphs have never been on an exam</b>, which is why they get their own question set here.'),
    heading('The format'),
    p('If the final follows the midterms, it has two sections in 120 minutes, closed book with one note sheet:'),
    h('ul', { class: 'reveal' },
      h('li', { html: `<b>Baseline</b>: ${EXAM_SIZE} multiple-choice questions on a bubble sheet. At least ${EXAM_PASS} right earns <b>B</b> (Baseline); fewer is <b>T</b> (Attempted).` }),
      h('li', { html: '<b>Application</b>: two written problems (design or choose a structure or algorithm, write Java, analyze it). <b>A</b> needs Baseline <i>and</i> a satisfactory answer on <i>both</i> problems.' }),
    ),
    p('So the multiple choice decides between T and B, and the application problems decide between B and A. They are graded as a whole: the syllabus allows "minor errors" but "no significant errors", and the midterms drew that line strictly.'),
    callout('key', 'What a satisfactory application answer has', '<ol style="margin:4px 0 0;padding-left:20px"><li>The structure or algorithm, named, and the property that makes it work.</li><li>Java with the exact signature asked for, that would compile: generics, return types, every path returning.</li><li>The edge cases the prompt implies: empty input, no answer (\u22121 or an empty list), unreachable vertices, cycles.</li><li>A tight bound (\u0398 or the tightest O) with one line of reason per term: what runs how many times at what cost.</li><li>A trace, if asked, with every intermediate value right.</li></ol>'),
    callout('warn', 'Grade it the way the exams do', 'A problem is satisfactory only if <b>every</b> rubric item holds. On the midterms, one significant error in an application answer cost the A even with a perfect bubble sheet: a condition that means something else because of a misplaced parenthesis or a "!", code that is pseudocode rather than Java, a missing edge case the prompt names, a bound that is not tight, or a bound stated without its reason.'),
    heading('What is here'),
    p(`<b>${CUMULATIVE.length} cumulative questions</b> and <b>${SINCE_EXAM2.length} on the units since Exam 2</b>, each option explained, plus <b>${PROBLEMS.length} application problems</b> with model solutions and rubrics. <a href="#/all">All topics</a> serves them all in a random order with the choices shuffled; pick topics under Topics, or a unit below, to work on them alone. "More like this" makes new questions on heaps, AVL trees, hashing, traversals, Dijkstra, spanning trees, Huffman codes and the master theorem. The table shows where each unit is drilled and where it is taught.`),
    coverage(),
    p(`A sensible order: practice the <a href="#/final">units since Exam 2</a> with feedback after each question, then a few runs in exam mode (${EXAM_SIZE} questions, aim for 27 or more, not ${EXAM_PASS}), and \u201cDrill my weak topics\u201d under Performance as you go; do the <a href="#/application">application problems</a> on paper, timed at about 30 minutes each, and grade them strictly.`),
    callout('note', 'Answering the exam way', 'Read every choice before picking one: the distractors are the classic slips (1-based heap formulas, BFS order where DFS was asked, the first label instead of the final one). Assume the tightest bound unless the question says otherwise, as the exams do.'),
    h('p', { class: 'muted', text: 'Answers on traces (heap arrays, AVL rotations, probe sequences, traversal orders, Dijkstra labels, Kruskal\u2019s choices, master theorem cases) and the numbers in the model solutions are computed by the lessons\u2019 models, so they match the figures elsewhere on this site.' }),
  );
}
