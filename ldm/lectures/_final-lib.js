/**
 * Shared helpers for the final review lectures (final-*.js): TeX for strings, states, sets and Turing machine
 * configurations, automaton and graph figures, and the scope / recap scenes. Pure apart from the scene builders,
 * which only touch the stage they are given.
 */
import { C } from '../../lectern/src/core/stage.js';
import { edges } from '../model/automata.js';
import { BLANK, ACC, REJ } from '../model/discrete.js';

export const tt = (w) => (w === '' ? '\\lambda' : `\\mathtt{${w}}`);
/** 1518000 → 1{,}518{,}000 (TeX). */
export const big = (n) => (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('en-US').replace(/,/g, '{,}');
export const texSet = (xs) => (xs.length ? `\\{${xs.join(', ')}\\}` : '\\varnothing');
export const sub = (q) => q.replace(/^([a-z])(\d+)$/, '$1_{$2}');
/** A set of letters/digits written as a string ('ab' → {a, b}, '' → ∅). */
export const strSet = (x) => texSet([...x]);
export const pairsTex = (R, f = (v) => v) => `\\{${R.map(([x, y]) => `(${f(x)}, ${f(y)})`).join(', ')}\\}`;
export const listAnd = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

// ---------------------------------------------------------------- automata

/** s.graph edges for an automaton: parallel symbols merged, self-loops up unless opts say otherwise. */
export const autEdges = (M, opts = {}) => edges(M).map(([a, b, l]) => [a, b, l, { ...(a === b ? { loop: 'up' } : {}), ...(opts[`${a}>${b}`] ?? {}) }]);
/** f as a KaTeX array (rows = states, columns = symbols); lab names a state. */
export function deltaTable(M, lab = sub) {
  const head = `f & ${M.alphabet.join(' & ')}`;
  const cell = (q, a) => {
    const t = M.delta[q][a];
    return t.length === 1 ? lab(t[0]) : texSet(t.map(lab));
  };
  const mark = (q) => `${q === M.start ? '\\to ' : ''}${M.finals.includes(q) ? `{*}${lab(q)}` : lab(q)}`;
  const rows = M.states.map((q) => `${mark(q)} & ${M.alphabet.map((a) => cell(q, a)).join(' & ')}`);
  return `\\begin{array}{r|${'c'.repeat(M.alphabet.length)}} ${head} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
}
/** The same table as an NFA: every entry a set. */
export function nfaTable(M, lab = sub) {
  const head = `f & ${M.alphabet.join(' & ')}`;
  const mark = (q) => `${q === M.start ? '\\to ' : ''}${M.finals.includes(q) ? `{*}${lab(q)}` : lab(q)}`;
  const rows = M.states.map((q) => `${mark(q)} & ${M.alphabet.map((a) => texSet(M.delta[q][a].map(lab))).join(' & ')}`);
  return `\\begin{array}{r|${'c'.repeat(M.alphabet.length)}} ${head} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
}
export const runTex = (states, x, lab = sub) => states.map((q, i) => (i === 0 ? lab(q) : `\\xrightarrow{${x[i - 1]}} ${lab(q)}`)).join(' ');

// ---------------------------------------------------------------- Turing machines (the course's notation)

export const stTex = (q) => (q === ACC ? 'q_{\\text{acc}}' : q === REJ ? 'q_{\\text{rej}}' : /^q\d$/.test(q) ? `q_${q.slice(1)}` : `q_{\\text{${q}}}`);
export const symTex = (x) => (x === BLANK ? '{*}' : x);
const cellTex = ([q, w, d]) => `${stTex(q)}, ${symTex(w)}, ${d}`;
/** δ as a table: rows = states, columns = tape symbols; an empty cell means (q_rej, same symbol, R). */
export function tmTable(M, syms) {
  const head = `\\delta & ${syms.map(symTex).join(' & ')}`;
  const rows = M.states.map((q) => `${stTex(q)} & ${syms.map((x) => (M.delta[q][x] ? cellTex(M.delta[q][x]) : '')).join(' & ')}`);
  return `\\begin{array}{c|${'c'.repeat(syms.length)}} ${head} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
}
/** A configuration as the string u q v (state just left of the scanned symbol, trailing blanks dropped). */
export function confTex(c) {
  let end = c.tape.length;
  while (end > c.head + 1 && c.tape[end - 1] === BLANK) end--;
  const show = (xs) => xs.map(symTex).join('');
  const left = show(c.tape.slice(0, c.head));
  const right = show(c.tape.slice(c.head, end));
  return `${left ? `\\mathtt{${left}}\\,` : ''}${stTex(c.state)}\\,\\mathtt{${right}}`;
}

// ---------------------------------------------------------------- scenes

/** A left-aligned line of text (scope lists and recaps). */
export const line = (s, str, y, color = C.ink, o = {}) => s.text(str, { x: 70, y, size: 31, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false, ...o });

/** The opening slide: a muted source line, then the skills the exam guide lists, one line each. */
export function scope(s, source, items, { top = 140, gap = 92 } = {}) {
  const head = s.text(source, { x: 480, y: 62, size: 30, color: C.muted, visible: false });
  const rows = items.map((str, i) => line(s, str, top + i * gap));
  return { head, rows };
}

/** A proof template card: title and body, with a muted caption below. */
export function template(s, title, body, { y = 70, width = 860, kind = 'note' } = {}) {
  return s.defCard({ kind, title, body, width, y, anchor: [0.5, 0], visible: false });
}

export const fadeRow = (m, delay = 0) => m.fadeIn({ shift: [-16, 0], delay });
