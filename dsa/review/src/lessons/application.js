import { h, p } from '../../../shared/ui/dom.js';
import { callout } from '../../../shared/ui/figure.js';
import { PROBLEMS } from '../model/problems.js';
import { problemCard } from '../ui/problem.js';

export default {
  id: 'application',
  title: 'Application problems',
  group: 'Application',
  blurb: 'Seven exam-style problems: choose a structure or algorithm, justify it, write the Java, trace it, bound it. Model solutions and a rubric as strict as the exams.',
  quiz: PROBLEMS,
  render(root) {
    root.append(
      p('Each problem is the kind the application section asks: a scenario, a choice of data structure or algorithm to justify, a Java method to write, a trace on a small instance, and a tight running time with its reason. Write your full answer first (on paper, or on the page\u2019s paper if you have a pen), then open the model solution and grade yourself with the rubric.'),
      callout('warn', 'Grade it the way the exams do', 'A problem is satisfactory only if <b>every</b> rubric item holds. On the midterms, one significant error in an application answer cost the A even with a perfect bubble sheet: a condition that means something else because of a misplaced parenthesis or a "!", code that is pseudocode rather than Java, a missing edge case the prompt names, a bound that is not tight, or a bound stated without its reason.'),
      ...PROBLEMS.map((pr, i) => problemCard(pr, i + 1)),
      h('p', { class: 'muted', text: 'Traces and numbers in the solutions are computed by the lessons\u2019 models (and by direct ports of the Java shown), so they match the figures elsewhere on this site.' }),
    );
  },
};
