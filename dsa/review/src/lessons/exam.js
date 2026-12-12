import { h, p } from '../../../shared/ui/dom.js';
import { callout } from '../../../shared/ui/figure.js';
import { UNITS } from '../model/units.js';
import { SETS } from '../model/bank.js';
import { PROBLEMS } from '../model/problems.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

function coverage() {
  const count = (set, id) => SETS[set].questions.filter((q) => q.unit === id).length;
  const rows = UNITS.map((u) => {
    const probs = PROBLEMS.filter((pr) => pr.units.includes(u.id)).length;
    return `<tr><td>${u.lg}</td><td><a href="${u.href}">${u.title}</a></td><td>${u.exam ? `Exam ${u.exam}` : '<b>final only</b>'}</td><td class="mono">${count('cumulative', u.id) || '\u2013'}</td><td class="mono">${count('since', u.id) || '\u2013'}</td><td class="mono">${probs || '\u2013'}</td></tr>`;
  });
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Goal</th><th>Unit</th><th>Tested on</th><th>Cumulative</th><th>Since Exam 2</th><th>Problems</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

export default {
  id: 'exam',
  title: 'How the final works',
  group: 'Start here',
  blurb: 'What the cumulative final covers, how its two sections are graded, which units it tests for the first time, and how to use this review.',
  render(root) {
    root.append(
      p('The final (Exam 3) is <b>cumulative</b>: every learning goal from linear ADTs to minimum spanning trees. The midterms each covered only the material since the one before: Exam 1 LGs 1\u20133, Exam 2 LGs 4\u20136. <b>Hash tables and graphs have never been on an exam</b>, which is why they get their own question set here.'),
    );
    root.append(section('The format'));
    root.append(
      p('If the final follows the midterms, it has two sections in 120 minutes, closed book with one note sheet:'),
      h('ul', { class: 'reveal' },
        h('li', { html: '<b>Baseline</b>: 30 multiple-choice questions on a bubble sheet. At least 24 right earns <b>B</b> (Baseline); fewer is <b>T</b> (Attempted).' }),
        h('li', { html: '<b>Application</b>: two written problems (design or choose a structure or algorithm, write Java, analyze it). <b>A</b> needs Baseline <i>and</i> a satisfactory answer on <i>both</i> problems.' }),
      ),
      p('So the multiple choice decides between T and B, and the application problems decide between B and A. They are graded as a whole: the syllabus allows "minor errors" but "no significant errors", and the midterms drew that line strictly.'),
      callout('key', 'What a satisfactory application answer has', '<ol style="margin:4px 0 0;padding-left:20px"><li>The structure or algorithm, named, and the property that makes it work.</li><li>Java with the exact signature asked for, that would compile: generics, return types, every path returning.</li><li>The edge cases the prompt implies: empty input, no answer (\u22121 or an empty list), unreachable vertices, cycles.</li><li>A tight bound (\u0398 or the tightest O) with one line of reason per term: what runs how many times at what cost.</li><li>A trace, if asked, with every intermediate value right.</li></ol>'),
    );
    root.append(section('What is here'));
    root.append(
      p(`<b>${SETS.cumulative.questions.length} cumulative questions</b> and <b>${SETS.since.questions.length} on the units since Exam 2</b>, each option explained, in drills you can filter by unit and shuffle, plus <b>${PROBLEMS.length} application problems</b> with model solutions and rubrics. The table shows where each unit is drilled and where it is taught.`),
      coverage(),
      p('A sensible order: run the since-Exam-2 set in learn mode, then a few cumulative runs in exam mode (30 questions, aim for 27 or more, not 24), retrying only what you miss; do the application problems on paper, timed at about 30 minutes each, and grade them strictly.'),
    );
  },
};
