/**
 * The review's two question sets (no DOM), each in syllabus order with its choices arranged (make.js):
 *   CUMULATIVE   100 questions over every unit (the final is cumulative)
 *   SINCE_EXAM2   40 questions on the units no midterm covered (LG 7, LG 8, Huffman)
 * and the run helpers: a question with its choices shuffled, the score of a run by unit. Sections and runs: sections.js.
 */
import { arrange, rng, shuffle } from './make.js';
import { UNITS } from './units.js';
import * as computed from './computed.js';
import * as concepts from './concepts.js';

const byUnit = (qs) => {
  const rank = Object.fromEntries(UNITS.map((u, i) => [u.id, i]));
  return qs.map((q, i) => ({ q, i })).sort((x, y) => rank[x.q.unit] - rank[y.q.unit] || x.i - y.i).map((x) => x.q);
};

export const CUMULATIVE = byUnit([...computed.cumulative(), ...concepts.cumulative]).map(arrange);
export const SINCE_EXAM2 = byUnit([...computed.sinceExam2(), ...concepts.sinceExam2]).map(arrange);

/** A question with its choices shuffled by `seed` (answer index updated); the same seed gives the same order. */
export function shuffled(q, seed) {
  const idx = shuffle(q.choices.map((_, i) => i), rng(seed));
  return { ...q, choices: idx.map((i) => q.choices[i]), answer: idx.indexOf(q.answer) };
}

/** Score of a run: total and per unit. answers: { id: chosen choice's text }. */
export function score(questions, ids, answers) {
  const byId = new Map(questions.map((q) => [q.id, q]));
  const right = (id) => answers[id] != null && byId.get(id).choices[byId.get(id).answer].html === answers[id];
  const units = UNITS.map((u) => {
    const mine = ids.filter((id) => byId.get(id).unit === u.id);
    return { unit: u, total: mine.length, answered: mine.filter((id) => answers[id] != null).length, correct: mine.filter(right).length };
  }).filter((x) => x.total > 0);
  const answered = ids.filter((id) => answers[id] != null).length;
  return { total: ids.length, answered, correct: ids.filter(right).length, units };
}
