/**
 * Propositional logic: a parser with friendly errors, TeX and plain printing, truth tables with a column for every
 * subformula, canonical and minimal (Quine–McCluskey) normal forms, equivalence and entailment.
 *
 *   parse(src)                      → node; throws LogicError (message, at)
 *   parseList(src)                  → [node] (formulas separated by commas; empty → [])
 *   varsOf(nodes)                   → variable names in sorted order
 *   tex(node), str(node)            TeX / Unicode text, with parentheses wherever two different operators meet
 *   evaluate(node, env)             → boolean (env: { P: true, … })
 *   truthTable(roots, { vars })     → { vars, n, N, varCols, columns, rootCols, value(i, j) }
 *       rows in standard order (all T first); row i ↔ minterm N − 1 − i (first variable = most significant bit)
 *   classify(values)                → 'tautology' | 'contradiction' | 'contingency'
 *   minterms(values) / maxterms(values)
 *   primeImplicants(n, ms), minimalCover(primes, ones), qm(n, ones, dc) → { terms, exact }
 *   implicant = { bits, dash }: dash bits are eliminated variables; covers m when (m & ~dash) === bits
 *   pattern(t, n)                   → '10-1' (first variable first)
 *   dnfNode(terms, vars), cnfNode(terms, vars)   (cnf: implicants of the zeros, each negated into a clause)
 *   compare(a, b), entails(premises, conclusion)
 *
 * Precedence, tightest first: ¬, ∧, ⊕, ∨, → (right-associative), ↔.
 */

export class LogicError extends Error {
  constructor(message, at = -1) {
    super(message);
    this.at = at;
  }
}

// ---------------------------------------------------------------- tokens

const SYM = { not: '¬', and: '∧', or: '∨', xor: '⊕', imp: '→', iff: '↔' };

/** Longest first so "<->" wins over "<" and "->", "&&" over "&". */
const PUNCT = [
  ['<->', 'iff'], ['<=>', 'iff'], ['-->', 'imp'], ['->', 'imp'], ['=>', 'imp'], ['==', 'iff'],
  ['&&', 'and'], ['||', 'or'], ['/\\', 'and'], ['\\/', 'or'],
  ['¬', 'not'], ['~', 'not'], ['!', 'not'], ['∼', 'not'],
  ['∧', 'and'], ['&', 'and'], ['*', 'and'], ['^', 'and'], ['·', 'and'], ['⋅', 'and'],
  ['∨', 'or'], ['|', 'or'], ['+', 'or'],
  ['⊕', 'xor'], ['⊻', 'xor'],
  ['→', 'imp'], ['⇒', 'imp'], ['⟹', 'imp'], ['⊃', 'imp'],
  ['↔', 'iff'], ['⇔', 'iff'], ['⟺', 'iff'], ['≡', 'iff'],
];

const WORDS = { not: 'not', and: 'and', or: 'or', xor: 'xor', implies: 'imp', iff: 'iff' };
const TEX_WORDS = {
  neg: 'not', lnot: 'not', land: 'and', wedge: 'and', lor: 'or', vee: 'or', oplus: 'xor', to: 'imp', rightarrow: 'imp',
  implies: 'imp', Rightarrow: 'imp', iff: 'iff', leftrightarrow: 'iff', Leftrightarrow: 'iff', equiv: 'iff', top: true, bot: false,
};
const CONSTS = { T: true, F: false, true: true, false: false, True: true, False: false, TRUE: true, FALSE: false, '⊤': true, '⊥': false, 1: true, 0: false };

function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === '(' || c === ')' || c === '[' || c === ']') {
      out.push({ t: c === '(' || c === '[' ? '(' : ')', at: i, text: c });
      i++;
      continue;
    }
    if (c === '\\' && /[A-Za-z]/.test(src[i + 1] ?? '')) {
      const m = /^\\([A-Za-z]+)/.exec(src.slice(i));
      const w = TEX_WORDS[m[1]];
      if (w === undefined) throw new LogicError(`I don't know the TeX command \\${m[1]}.`, i);
      out.push(typeof w === 'boolean' ? { t: 'const', value: w, at: i, text: m[0] } : { t: 'op', op: w, at: i, text: m[0] });
      i += m[0].length;
      continue;
    }
    const p = PUNCT.find(([s]) => src.startsWith(s, i));
    if (p) {
      out.push({ t: 'op', op: p[1], at: i, text: p[0] });
      i += p[0].length;
      continue;
    }
    if (c === '⊤' || c === '⊥' || c === '1' || c === '0') {
      out.push({ t: 'const', value: CONSTS[c], at: i, text: c });
      i++;
      continue;
    }
    if (c === "'" || c === '’') {
      out.push({ t: 'prime', at: i, text: c });
      i++;
      continue;
    }
    const m = /^[A-Za-z][A-Za-z0-9_]*/.exec(src.slice(i));
    if (m) {
      const w = m[0];
      const low = w.toLowerCase();
      if (WORDS[low]) out.push({ t: 'op', op: WORDS[low], at: i, text: w });
      else if (w in CONSTS) out.push({ t: 'const', value: CONSTS[w], at: i, text: w });
      else if (low === 'if') out.push({ t: 'if', at: i, text: w });
      else if (low === 'then') out.push({ t: 'then', at: i, text: w });
      else out.push({ t: 'var', name: w, at: i, text: w });
      i += w.length;
      continue;
    }
    if (c === ',') throw new LogicError('A comma separates premises; put one formula in this field.', i);
    if (/\d/.test(c)) throw new LogicError(`Only 0 and 1 are constants; "${c}" can't start a name (names start with a letter).`, i);
    throw new LogicError(`I don't know the symbol "${c}". Use ¬ ∧ ∨ → ↔ ⊕ (or ~ & | -> <-> xor).`, i);
  }
  out.push({ t: 'end', at: src.length, text: '' });
  return out;
}

// ---------------------------------------------------------------- parser

const v = (name) => ({ op: 'var', name });
const k = (value) => ({ op: 'const', value });
const not = (a) => ({ op: 'not', a });
const bin = (op, a, b) => ({ op, a, b });
export const N = { v, k, not, and: (a, b) => bin('and', a, b), or: (a, b) => bin('or', a, b), xor: (a, b) => bin('xor', a, b), imp: (a, b) => bin('imp', a, b), iff: (a, b) => bin('iff', a, b) };

const describe = (tok) => (tok.t === 'end' ? 'the end' : `"${tok.text}"`);

export function parse(src) {
  if (!String(src ?? '').trim()) throw new LogicError('Type a formula, like P → Q.', 0);
  const toks = tokenize(String(src));
  let pos = 0;
  const peek = () => toks[pos];
  const next = () => toks[pos++];
  const isOp = (op) => peek().t === 'op' && peek().op === op;

  const binary = (op, sub, right = false) => () => {
    let a = sub();
    while (isOp(op)) {
      next();
      if (right) return bin(op, a, binary(op, sub, true)());
      a = bin(op, a, sub());
    }
    return a;
  };
  const atom = () => {
    const tok = next();
    if (tok.t === 'var') return v(tok.name);
    if (tok.t === 'const') return k(tok.value);
    if (tok.t === 'op' && tok.op === 'not') return not(atom());
    if (tok.t === 'if') {
      const a = iff();
      if (peek().t !== 'then') throw new LogicError(`"if" needs a "then": if P then Q.`, peek().at);
      next();
      return bin('imp', a, iff());
    }
    if (tok.t === 'then') throw new LogicError(`"then" needs an "if" before it: if P then Q.`, tok.at);
    if (tok.t === 'prime') throw new LogicError(`A ' (not) goes right after a letter or a ), as in P' or (P ∧ Q)'.`, tok.at);
    if (tok.t === '(') {
      if (peek().t === ')') throw new LogicError('There is nothing inside these parentheses.', tok.at);
      const a = iff();
      if (peek().t !== ')') {
        if (peek().t === 'end') throw new LogicError('A ( is never closed.', tok.at);
        throw new LogicError(`Expected ) but found ${describe(peek())}.`, peek().at);
      }
      next();
      return a;
    }
    const prev = toks[pos - 2];
    if (tok.t === 'end') {
      if (prev?.t === 'op') throw new LogicError(`Something is missing after ${SYM[prev.op]}.`, tok.at);
      if (prev?.t === '(') throw new LogicError('A ( is never closed.', prev.at);
      throw new LogicError('Type a formula, like P → Q.', tok.at);
    }
    if (tok.t === ')') {
      if (prev?.t === 'op') throw new LogicError(`Something is missing after ${SYM[prev.op]}.`, tok.at);
      throw new LogicError('There is a ) without a matching (.', tok.at);
    }
    if (prev?.t === 'op') throw new LogicError(`Two operators in a row: ${SYM[prev.op]} then ${SYM[tok.op]}.`, tok.at);
    throw new LogicError(`${SYM[tok.op]} needs a formula on its left.`, tok.at);
  };
  const postfix = () => {
    let a = atom();
    while (peek().t === 'prime') {
      next();
      a = not(a);
    }
    return a;
  };
  const and = binary('and', postfix);
  const xor = binary('xor', and);
  const or = binary('or', xor);
  const imp = binary('imp', or, true);
  const iff = binary('iff', imp);

  const node = iff();
  const tok = peek();
  if (tok.t !== 'end') {
    if (tok.t === ')') throw new LogicError('There is a ) without a matching (.', tok.at);
    if (tok.t === 'then') throw new LogicError(`"then" needs an "if" before it: if P then Q.`, tok.at);
    if (tok.t === 'op' && tok.op === 'not') throw new LogicError(`¬ goes in front of a formula; did you mean ∧ ¬ or ∨ ¬ here?`, tok.at);
    const prev = toks[pos - 1];
    throw new LogicError(`Missing an operator between ${describe(prev)} and ${describe(tok)} (write P ∧ Q, not P Q).`, tok.at);
  }
  return node;
}

/** Formulas separated by commas (premises). An empty string is no formulas. */
export function parseList(src) {
  const parts = String(src ?? '').split(/[,;]/);
  if (parts.length === 1 && !parts[0].trim()) return [];
  return parts.map((p, i) => {
    if (!p.trim()) throw new LogicError(parts.length > 1 ? `Formula ${i + 1} of the list is empty.` : 'Type a formula.', 0);
    try {
      return parse(p);
    } catch (err) {
      if (err instanceof LogicError && parts.length > 1) throw new LogicError(`In formula ${i + 1}: ${err.message}`, err.at);
      throw err;
    }
  });
}

// ---------------------------------------------------------------- printing

const isBin = (n) => n.op in SYM && n.op !== 'not';
const ASSOC = new Set(['and', 'or', 'xor']);

/** Parentheses around a binary child unless it continues the same associative chain. */
const needParens = (child, parentOp) => isBin(child) && !(child.op === parentOp && ASSOC.has(parentOp));

export function texVar(name) {
  if (/^[A-Za-z]$/.test(name)) return name;
  const m = /^([A-Za-z])_?(\d+)$/.exec(name);
  if (m) return `${m[1]}_{${m[2]}}`;
  return `\\mathit{${name.replace(/_/g, '\\_')}}`;
}

const TEX = { and: '\\land', or: '\\lor', xor: '\\oplus', imp: '\\to', iff: '\\leftrightarrow' };

export function tex(n) {
  if (n.op === 'var') return texVar(n.name);
  if (n.op === 'const') return n.value ? '\\mathrm{T}' : '\\mathrm{F}';
  if (n.op === 'not') return `\\lnot ${isBin(n.a) ? `(${tex(n.a)})` : tex(n.a)}`;
  const side = (c) => (needParens(c, n.op) ? `(${tex(c)})` : tex(c));
  return `${side(n.a)} ${TEX[n.op]} ${side(n.b)}`;
}

export function str(n) {
  if (n.op === 'var') return n.name;
  if (n.op === 'const') return n.value ? 'T' : 'F';
  if (n.op === 'not') return `¬${isBin(n.a) ? `(${str(n.a)})` : str(n.a)}`;
  const side = (c) => (needParens(c, n.op) ? `(${str(c)})` : str(c));
  return `${side(n.a)} ${SYM[n.op]} ${side(n.b)}`;
}

// ---------------------------------------------------------------- evaluation

export function varsOf(nodes) {
  const set = new Set();
  const walk = (n) => {
    if (n.op === 'var') set.add(n.name);
    if (n.a) walk(n.a);
    if (n.b) walk(n.b);
  };
  [nodes].flat().forEach(walk);
  return [...set].sort((x, y) => x.toLowerCase().localeCompare(y.toLowerCase()) || (x < y ? -1 : x > y ? 1 : 0));
}

const APPLY = {
  and: (a, b) => a && b,
  or: (a, b) => a || b,
  xor: (a, b) => a !== b,
  imp: (a, b) => !a || b,
  iff: (a, b) => a === b,
};

export function evaluate(n, env) {
  if (n.op === 'var') {
    if (!(n.name in env)) throw new LogicError(`No value for ${n.name}.`);
    return Boolean(env[n.name]);
  }
  if (n.op === 'const') return n.value;
  if (n.op === 'not') return !evaluate(n.a, env);
  return APPLY[n.op](evaluate(n.a, env), evaluate(n.b, env));
}

export const MAX_VARS = 12;

/** Value of variable j in row i (rows in standard order: all T first). */
export const varValue = (i, j, n) => ((i >> (n - 1 - j)) & 1) === 0;

/** Row i as { variable: true | false } (rows in standard order). */
export const assignment = (i, vars) => Object.fromEntries(vars.map((name, j) => [name, varValue(i, j, vars.length)]));

/** classify() as the adjective an exercise checks: 'tautology' | 'contradiction' | 'contingent'. */
export const kindWord = (kind) => (kind === 'contingency' ? 'contingent' : kind);

/**
 * Truth table of several formulas over shared variables. Every distinct subformula gets one column, in the order it
 * is evaluated (children before parents, left before right). Each column: { key, node, tex, values: Uint8Array(N),
 * isVar }. rootCols[r] is the column of roots[r] (a variable column when that root is a bare variable; a constant
 * root gets its own column).
 */
export function truthTable(roots, { vars } = {}) {
  roots = [roots].flat();
  vars = vars ?? varsOf(roots);
  const n = vars.length;
  if (n > MAX_VARS) throw new LogicError(`That is ${n} variables (${2 ** n} rows); the table goes up to ${MAX_VARS}.`);
  const R = 2 ** n;
  const byKey = new Map();
  const varCols = vars.map((name, j) => {
    const values = new Uint8Array(R);
    for (let i = 0; i < R; i++) values[i] = varValue(i, j, n) ? 1 : 0;
    const col = { key: name, node: v(name), tex: texVar(name), values, isVar: true };
    byKey.set(name, col);
    return col;
  });
  const columns = [];
  const visit = (node, root = false) => {
    if (node.op === 'var') {
      const col = byKey.get(node.name);
      if (!col) throw new LogicError(`${node.name} is not one of the table's variables.`);
      return col;
    }
    const key = str(node);
    if (byKey.has(key)) return byKey.get(key);
    let values;
    if (node.op === 'const') {
      if (!root) return { values: new Uint8Array(R).fill(node.value ? 1 : 0) };
      values = new Uint8Array(R).fill(node.value ? 1 : 0);
    } else if (node.op === 'not') {
      const a = visit(node.a).values;
      values = new Uint8Array(R);
      for (let i = 0; i < R; i++) values[i] = a[i] ^ 1;
    } else {
      const a = visit(node.a).values;
      const b = visit(node.b).values;
      values = new Uint8Array(R);
      const f = APPLY[node.op];
      for (let i = 0; i < R; i++) values[i] = f(a[i] === 1, b[i] === 1) ? 1 : 0;
    }
    const col = { key, node, tex: tex(node), values, isVar: false };
    byKey.set(key, col);
    columns.push(col);
    return col;
  };
  const rootCols = roots.map((r) => visit(r, true));
  return { vars, n, N: R, varCols, columns, rootCols };
}

export function classify(values) {
  let ones = 0;
  for (const x of values) ones += x;
  return ones === values.length ? 'tautology' : ones === 0 ? 'contradiction' : 'contingency';
}

/** Minterm numbers (first variable = most significant bit, T = 1) where the column is true, ascending. */
export function minterms(values) {
  const N = values.length;
  const out = [];
  for (let m = 0; m < N; m++) if (values[N - 1 - m]) out.push(m);
  return out;
}

export function maxterms(values) {
  const N = values.length;
  const out = [];
  for (let m = 0; m < N; m++) if (!values[N - 1 - m]) out.push(m);
  return out;
}

export const rowOf = (m, N) => N - 1 - m;

// ---------------------------------------------------------------- Quine–McCluskey

const popcount = (x) => {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
};

export const covers = (t, m) => (m & ~t.dash) === t.bits;
export const literalCount = (t, n) => n - popcount(t.dash);

/** '10-1': the implicant's literal on each variable, first variable first. */
export function pattern(t, n) {
  let s = '';
  for (let j = n - 1; j >= 0; j--) s += (t.dash >> j) & 1 ? '-' : (t.bits >> j) & 1 ? '1' : '0';
  return s;
}

/** All prime implicants of the minterms ms (ones and don't-cares together). */
export function primeImplicants(n, ms) {
  let cur = new Map([...new Set(ms)].map((m) => [`0:${m}`, { bits: m, dash: 0 }]));
  const primes = [];
  while (cur.size) {
    const arr = [...cur.values()];
    const used = new Set();
    const next = new Map();
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i];
        const b = arr[j];
        if (a.dash !== b.dash) continue;
        const x = a.bits ^ b.bits;
        if (!x || x & (x - 1)) continue;
        const t = { bits: a.bits & ~x, dash: a.dash | x };
        next.set(`${t.dash}:${t.bits}`, t);
        used.add(a);
        used.add(b);
      }
    }
    for (const t of arr) if (!used.has(t)) primes.push(t);
    cur = next;
  }
  return sortTerms(primes, n);
}

const ORDER = { 1: 0, 0: 1, '-': 2 };
export function sortTerms(terms, n) {
  const keyOf = (t) => [...pattern(t, n)].map((c) => ORDER[c]).join('');
  return [...terms].sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : keyOf(a) > keyOf(b) ? 1 : 0));
}

/**
 * A cheapest set of primes covering every one (fewest terms, then fewest literals): essential primes first, then a
 * branch-and-bound search. exact is false only if the search ran out of budget (the best cover found so far is used).
 */
export function minimalCover(primes, ones, n, { budget = 40000 } = {}) {
  if (!ones.length) return { terms: [], exact: true };
  const coverers = new Map(ones.map((m) => [m, primes.filter((p) => covers(p, m))]));
  const chosen = [];
  let left = [...ones];
  // essential primes: the only cover of some minterm
  for (const m of ones) {
    const cs = coverers.get(m);
    if (cs.length === 1 && !chosen.includes(cs[0])) chosen.push(cs[0]);
  }
  left = left.filter((m) => !chosen.some((p) => covers(p, m)));
  const lits = (sel) => sel.reduce((s, t) => s + literalCount(t, n), 0);
  let best = null;
  let bestLits = Infinity;
  let nodes = 0;
  let exact = true;
  const search = (rest, sel) => {
    if (!rest.length) {
      const l = lits(sel);
      if (!best || sel.length < best.length || (sel.length === best.length && l < bestLits)) {
        best = [...sel];
        bestLits = l;
      }
      return;
    }
    if (best && sel.length + 1 > best.length) return;
    if (++nodes > budget) {
      exact = false;
      if (best) return;
    }
    let pick = rest[0];
    let few = Infinity;
    for (const m of rest) {
      const c = coverers.get(m).length;
      if (c < few) {
        few = c;
        pick = m;
      }
    }
    const options = [...coverers.get(pick)].sort((a, b) => rest.filter((m) => covers(b, m)).length - rest.filter((m) => covers(a, m)).length || literalCount(a, n) - literalCount(b, n));
    for (const p of options) {
      sel.push(p);
      search(rest.filter((m) => !covers(p, m)), sel);
      sel.pop();
      if (!exact && best) return;
    }
  };
  search(left, [...chosen]);
  return { terms: sortTerms(best, n), exact };
}

/** Minimal sum of products of the ones (with optional don't-cares). */
export function qm(n, ones, dc = []) {
  const primes = primeImplicants(n, [...ones, ...dc]);
  const { terms, exact } = minimalCover(primes, ones, n);
  return { terms, primes, exact };
}

// ---------------------------------------------------------------- normal forms as formulas

const chain = (op, items, empty) => (items.length ? items.reduce((a, b) => bin(op, a, b)) : k(empty));

const literals = (t, vars, negateForClause = false) => {
  const n = vars.length;
  const out = [];
  vars.forEach((name, j) => {
    const bit = n - 1 - j;
    if ((t.dash >> bit) & 1) return;
    const pos = ((t.bits >> bit) & 1) === 1;
    out.push(pos !== negateForClause ? v(name) : not(v(name)));
  });
  return out;
};

/** OR of ANDs: one term per implicant (minterm m = { bits: m, dash: 0 } for the canonical form). */
export const dnfNode = (terms, vars) => chain('or', terms.map((t) => chain('and', literals(t, vars), true)), false);

/** AND of ORs: each implicant of the zeros, negated into a clause (De Morgan). */
export const cnfNode = (terms, vars) => chain('and', terms.map((t) => chain('or', literals(t, vars, true), false)), true);

export const canonicalDNF = (values, vars) => dnfNode(minterms(values).map((m) => ({ bits: m, dash: 0 })), vars);
export const canonicalCNF = (values, vars) => cnfNode(maxterms(values).map((m) => ({ bits: m, dash: 0 })), vars);

/** Minimal DNF and CNF from a column (Quine–McCluskey on the ones, and on the zeros for the CNF). */
export function simplest(values, vars) {
  const n = vars.length;
  const d = qm(n, minterms(values));
  const c = qm(n, maxterms(values));
  return { dnf: dnfNode(d.terms, vars), cnf: cnfNode(c.terms, vars), dnfTerms: d.terms, cnfTerms: c.terms, exact: d.exact && c.exact };
}

// ---------------------------------------------------------------- comparing

/** Rows (standard order) where two formulas differ, over their shared variables. */
export function compare(a, b) {
  const t = truthTable([a, b]);
  const [x, y] = t.rootCols.map((c) => c.values);
  const diff = [];
  for (let i = 0; i < t.N; i++) if (x[i] !== y[i]) diff.push(i);
  return { equivalent: !diff.length, diff, table: t };
}

/** premises ⊨ conclusion: counterexamples are rows with every premise true and the conclusion false. */
export function entails(premises, conclusion) {
  const t = truthTable([...premises, conclusion]);
  const pcols = t.rootCols.slice(0, premises.length).map((c) => c.values);
  const ccol = t.rootCols[premises.length].values;
  const support = [];
  const counter = [];
  for (let i = 0; i < t.N; i++) {
    if (!pcols.every((p) => p[i])) continue;
    support.push(i);
    if (!ccol[i]) counter.push(i);
  }
  return { valid: !counter.length, counter, support, table: t };
}
