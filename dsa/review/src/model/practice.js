/**
 * The review as a practice bank for lectern's practice view (lectern/src/practice/, CONTRACT.md "Practice banks"),
 * no DOM: the 140 multiple-choice questions (bank.js) under their units, the application problems as written items,
 * the generators (generators.js), and the exams' baseline section as exam mode (30 questions, 24 to pass).
 *
 *   bankDef() → the definition makeBank() takes (figures as specs: `figureSpec` { height, frame() }; the page turns
 *               them into figure(host) with the site's Scene, in `prepare`)
 *   TOPICS, GROUPS   topic = a unit (its id), or 'application'; groups by the exam that tested the unit
 *   toItem(q)        a question (make.js) as a practice item
 *
 * Item ids are the questions' and problems' own (c.lg1.append, p.recurrence, …): the progress the review kept under
 * them (`review.progress.v1`) carries over.
 */
import { CUMULATIVE, SINCE_EXAM2 } from './bank.js';
import { PROBLEMS } from './problems.js';
import { UNITS } from './units.js';
import { GENERATORS, TYPE_OF } from './generators.js';

export const EXAM = { size: 30, pass: 24, minutes: 60, title: 'Exam', note: 'The baseline section: 30 multiple-choice questions drawn at random; 24 right earns Baseline. One hour, answers at the end.' };

export const GROUPS = [
  { id: 'exam1', title: 'Exam 1 units' },
  { id: 'exam2', title: 'Exam 2 units' },
  { id: 'final', title: 'Final only: since Exam 2' },
  { id: 'written', title: 'Application' },
];
const groupOf = (u) => (u.exam === 1 ? 'exam1' : u.exam === 2 ? 'exam2' : 'final');
export const TOPICS = [
  ...UNITS.map((u) => ({ id: u.id, title: `${u.lg} \u00b7 ${u.title}`, group: groupOf(u) })),
  { id: 'application', title: 'Application problems', group: 'written' },
];

const revisit = (unitId) => {
  const u = UNITS.find((x) => x.id === unitId);
  // hrefs in units.js are relative to review/
  return u ? { href: u.href, label: `${u.lg}, ${u.title}` } : null;
};

export function toItem(q) {
  return {
    id: q.id,
    topic: q.unit,
    kind: 'choice',
    prompt: q.prompt,
    choices: q.choices.map((c, i) => ({ id: String(i), label: c.html, why: c.why })),
    answer: String(q.answer ?? 0),
    type: TYPE_OF[q.id],
    revisit: revisit(q.unit),
    figureSpec: q.figure ?? null,
  };
}

const problemItem = (p) => ({
  id: p.id,
  topic: 'application',
  kind: 'written',
  title: p.title,
  prompt: p.scenario,
  parts: p.parts.map((x) => ({ label: x.label, prompt: x.prompt, solution: x.solution })),
  rubric: p.rubric,
  pitfalls: p.pitfalls ?? [],
  revisit: revisit(p.units[0]),
  figureSpec: p.figure ?? null,
});

export function bankDef() {
  return {
    id: 'dsa-review',
    title: 'Final review',
    subtitle: 'CSE 2407',
    courseTitle: 'Data Structures and Algorithms',
    source: 'dsa/review/src/model/',
    format: 'html',
    groups: GROUPS,
    topics: TOPICS,
    items: [...CUMULATIVE, ...SINCE_EXAM2].map(toItem).concat(PROBLEMS.map(problemItem)),
    generators: GENERATORS.map((g) => ({
      type: g.type,
      topic: g.unit,
      title: g.title,
      generate: (rand) => {
        const q = g.make(rand);
        return { ...toItem({ ...q, unit: g.unit }), id: undefined, type: g.type, params: q.params, value: q.value };
      },
    })),
    exam: EXAM,
    revisitLabel: 'Revisit',
    paperKey: (item) => `dsa:wo:review/${item.id}`,
  };
}
