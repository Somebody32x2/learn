/**
 * The review page's sections and runs (no DOM).
 *
 * By default a run mixes everything: all 140 multiple-choice questions and the application problems, in a random
 * order (the page also shuffles each question's choices). Picking one section runs only its items, in the order
 * they are written. Exam mode is the exams' baseline section: at most 30 multiple-choice questions, drawn at random
 * from the pool (kept in written order when a section is picked); problems are graded by rubric, never in exam mode.
 *
 * Section: { id, group, title, blurb?, kind: 'mcq' | 'problem', items }. shared/topics.js lists the same ids,
 * groups, titles and blurbs for the DSA home (shared/tests/topics.test.js checks that they match).
 */
import { CUMULATIVE, SINCE_EXAM2 } from './bank.js';
import { PROBLEMS } from './problems.js';
import { UNITS } from './units.js';
import { rng, shuffle } from './make.js';

export const MIXED = 'mixed';
export const EXAM_SIZE = 30;
export const EXAM_PASS = 24;

export const SECTIONS = [
  { id: 'cumulative', group: 'Sections', title: 'Cumulative', blurb: '100 baseline-style questions over every unit, from array lists to minimum spanning trees, with every option explained.', kind: 'mcq', items: CUMULATIVE },
  { id: 'since-exam2', group: 'Sections', title: 'Since Exam 2', blurb: '40 harder questions on the units no midterm tested: hash tables, graph traversals and topological sort, Dijkstra, minimum spanning trees and union-find, and Huffman coding.', kind: 'mcq', items: SINCE_EXAM2 },
  { id: 'application', group: 'Sections', title: 'Application problems', blurb: 'Seven exam-style problems: choose a structure or algorithm, justify it, write the Java, trace it, bound it. Model solutions and a rubric as strict as the exams.', kind: 'problem', items: PROBLEMS },
  ...UNITS.filter((u) => CUMULATIVE.some((q) => q.unit === u.id)).map((u) => ({
    id: u.id,
    group: 'Cumulative, by unit',
    title: `${u.lg} \u00b7 ${u.title}`,
    kind: 'mcq',
    items: CUMULATIVE.filter((q) => q.unit === u.id),
  })),
];

export const section = (id) => SECTIONS.find((s) => s.id === id) ?? null;

/** Every item of the review (questions and problems) by id. */
export const ITEMS = new Map([...CUMULATIVE, ...SINCE_EXAM2, ...PROBLEMS].map((x) => [x.id, x]));
export const isProblem = (x) => !Array.isArray(x.choices);

/** The items a scope draws from: every question and problem (MIXED) or one section's, multiple choice only in exam mode. */
export function pool(scope, mode = 'learn') {
  const all = scope === MIXED ? [...CUMULATIVE, ...SINCE_EXAM2, ...PROBLEMS] : (section(scope)?.items ?? []);
  return mode === 'exam' ? all.filter((x) => !isProblem(x)) : all;
}

/**
 * The ids of a new run. MIXED: shuffled by `seed`. A section: in written order (an exam draws its 30 by `seed`, then
 * keeps them in that order). `missed`: only items not yet answered right (given the progress map).
 */
export function runIds(scope, { mode = 'learn', missed = false, progress = {}, seed = 0 } = {}) {
  const exam = mode === 'exam';
  const ids = pool(scope, mode).filter((x) => !missed || progress[x.id] !== true).map((x) => x.id);
  if (scope === MIXED) return shuffle(ids, rng(seed)).slice(0, exam ? EXAM_SIZE : Infinity);
  if (!exam || ids.length <= EXAM_SIZE) return ids;
  const drawn = new Set(shuffle(ids, rng(seed)).slice(0, EXAM_SIZE));
  return ids.filter((id) => drawn.has(id));
}
