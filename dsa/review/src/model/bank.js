/**
 * The review's two question sets (no DOM), each in syllabus order with its choices arranged (make.js):
 *   CUMULATIVE   100 questions over every unit (the final is cumulative)
 *   SINCE_EXAM2   40 questions on the units no midterm covered (LG 7, LG 8, Huffman)
 * The practice view's bank (topics, generators, exam mode): practice.js.
 */
import { arrange } from './make.js';
import { UNITS } from './units.js';
import * as computed from './computed.js';
import * as concepts from './concepts.js';

const byUnit = (qs) => {
  const rank = Object.fromEntries(UNITS.map((u, i) => [u.id, i]));
  return qs.map((q, i) => ({ q, i })).sort((x, y) => rank[x.q.unit] - rank[y.q.unit] || x.i - y.i).map((x) => x.q);
};

export const CUMULATIVE = byUnit([...computed.cumulative(), ...concepts.cumulative]).map(arrange);
export const SINCE_EXAM2 = byUnit([...computed.sinceExam2(), ...concepts.sinceExam2]).map(arrange);
