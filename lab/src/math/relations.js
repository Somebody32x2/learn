/**
 * Relations on finite sets: reading sets, pairs and rules, the six classic properties with counterexamples,
 * closures (Warshall for the transitive one), equivalence classes, partial orders (covering relation, ranks,
 * extremal elements) and function properties.
 *
 * A relation R ⊆ A × B is a boolean matrix M with M[i][j] = (A[i], B[j]) ∈ R. Elements are numbers or words.
 *
 *   parseSet(text) → elements                  '1,2,3', '1..12', '{a, b, c}', 'a..e', '-3..3, 10'
 *   parsePairs(text) → [[a, b], …]              '(1,2),(2,3)', '{(a, b)}', '1->2, 2->3'
 *   fromPairs(pairs, A, B) → M
 *   compileRule(text) → { node, params, test(x, y, pv), tex }   a predicate in x and y (safe, no eval)
 *   fromRule(rule, A, B, pv) → M
 *   pairsOf(M), countOf(M), same(M, N), added(M, N) → index pairs in N but not M
 *   properties(M) → { reflexive, irreflexive, symmetric, antisymmetric, asymmetric, transitive } each
 *                   { holds, witness } (witness: indices of a counterexample, null when it holds)
 *   reflexiveClosure, symmetricClosure, transitiveClosure (Warshall), equivalenceClosure
 *   classes(M) → [[i, …], …]                   equivalence classes (M an equivalence relation)
 *   order(M) → { strict, covers, rank, minimal, maximal, least, greatest, total }   (M a partial or strict order)
 *   functionInfo(M) → { isFunction, image, noImage, multi, injective, collision, surjective, missed, bijective, inverse }
 *   cycles(image) → [[i, …], …]                cycle decomposition of a bijection of a set onto itself
 */
export class RelError extends Error {}

export const MAX_ELEMENTS = 30;

// ---------------------------------------------------------------- sets and pairs

const NUM = /^[-+−]?(\d+(\.\d+)?|\.\d+)$/;
const WORD = /^[A-Za-z_][A-Za-z0-9_']*$/;

/** One element from its text: a number (canonical) or a word. */
export function element(t) {
  const s = t.trim().replace(/−/g, '-');
  if (NUM.test(s)) return Number(s);
  if (WORD.test(s)) return s;
  throw new RelError(`“${t.trim()}” is not an element: use numbers or names like a, b, x1.`);
}

export const keyOf = (v) => String(v);

/** Elements in order, duplicates dropped. Accepts lists, integer ranges a..b, and letter ranges a..e. */
export function parseSet(text, { max = MAX_ELEMENTS } = {}) {
  const body = String(text).trim().replace(/^\{/, '').replace(/\}$/, '').trim();
  if (!body) return [];
  const out = [];
  const seen = new Set();
  const add = (v) => {
    const k = keyOf(v);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(v);
    if (out.length > max) throw new RelError(`At most ${max} elements, so the pictures stay readable.`);
  };
  const list = body.replace(/\s*(?:\.\.\.|\.\.|…)\s*/g, '..').split(/[\s,;]+/).filter(Boolean);
  for (const raw of list) {
    const m = raw.match(/^(.+?)\s*(?:\.\.|…|\.\.\.)\s*(.+)$/);
    if (!m) {
      add(element(raw));
      continue;
    }
    const a = element(m[1]);
    const b = element(m[2]);
    if (typeof a === 'number' && typeof b === 'number') {
      if (!Number.isInteger(a) || !Number.isInteger(b)) throw new RelError(`A range ${raw} needs whole-number ends.`);
      if (b < a) throw new RelError(`The range ${raw} is empty: write the smaller end first.`);
      if (b - a >= max) throw new RelError(`At most ${max} elements, so the pictures stay readable.`);
      for (let v = a; v <= b; v++) add(v);
    } else if (typeof a === 'string' && typeof b === 'string' && a.length === 1 && b.length === 1) {
      const [p, q] = [a.charCodeAt(0), b.charCodeAt(0)];
      if (q < p) throw new RelError(`The range ${raw} is empty: write the earlier letter first.`);
      for (let c = p; c <= q; c++) add(String.fromCharCode(c));
    } else throw new RelError(`A range like ${raw} needs two whole numbers (1..12) or two letters (a..e).`);
  }
  return out;
}

/** Ordered pairs from '(1,2), (2,3)' or '1->2, 2→3' (braces and separators ignored). */
export function parsePairs(text) {
  const s = String(text).trim().replace(/^\{/, '').replace(/\}$/, '');
  const pairs = [];
  let rest = s.replace(/\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)|([A-Za-z0-9_.'−-]+)\s*(?:->|→)\s*([A-Za-z0-9_.'−-]+)/g, (_, a, b, c, d) => {
    pairs.push([element(a ?? c), element(b ?? d)]);
    return ' ';
  });
  rest = rest.replace(/[\s,;]+/g, '');
  if (rest) throw new RelError(`Couldn’t read “${rest.slice(0, 16)}”: write pairs like (1, 2), (2, 3).`);
  return pairs;
}

const index = (S) => new Map(S.map((v, i) => [keyOf(v), i]));

export const empty = (n, m = n) => Array.from({ length: n }, () => new Array(m).fill(false));

export function fromPairs(pairs, A, B = A) {
  const ia = index(A);
  const ib = index(B);
  const M = empty(A.length, B.length);
  const same = A === B;
  for (const [a, b] of pairs) {
    const i = ia.get(keyOf(a));
    const j = ib.get(keyOf(b));
    if (i === undefined) throw new RelError(`In (${a}, ${b}), ${a} is not in ${same ? 'the set' : 'A'}.`);
    if (j === undefined) throw new RelError(`In (${a}, ${b}), ${b} is not in ${same ? 'the set' : 'B'}.`);
    M[i][j] = true;
  }
  return M;
}

export function fromRule(rule, A, B = A, pv = {}) {
  for (const v of [...A, ...B]) if (typeof v !== 'number') throw new RelError(`A rule needs numbers in the sets (${v} is a name): list the pairs instead.`);
  return A.map((x) => B.map((y) => rule.test(x, y, pv)));
}

export function pairsOf(M) {
  const out = [];
  M.forEach((row, i) => row.forEach((on, j) => on && out.push([i, j])));
  return out;
}

export const countOf = (M) => M.reduce((s, row) => s + row.filter(Boolean).length, 0);
export const copy = (M) => M.map((row) => row.slice());
export const same = (M, N) => M.every((row, i) => row.every((v, j) => v === N[i][j]));
/** Index pairs in N but not in M. */
export const added = (M, N) => pairsOf(N).filter(([i, j]) => !M[i][j]);

// ---------------------------------------------------------------- properties

export function properties(M) {
  const n = M.length;
  let reflexive = null;
  let irreflexive = null;
  for (let i = 0; i < n; i++) {
    if (!M[i][i] && !reflexive) reflexive = [i];
    if (M[i][i] && !irreflexive) irreflexive = [i];
  }
  let symmetric = null;
  let antisymmetric = null;
  let asymmetric = null;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!M[i][j]) continue;
      if (!M[j][i] && !symmetric) symmetric = [i, j];
      if (M[j][i] && i !== j && !antisymmetric) antisymmetric = [i, j];
      if (M[j][i] && !asymmetric) asymmetric = [i, j];
    }
  }
  let transitive = null;
  outer: for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!M[i][j]) continue;
      for (let k = 0; k < n; k++) {
        if (M[j][k] && !M[i][k]) {
          transitive = [i, j, k];
          break outer;
        }
      }
    }
  }
  const p = (w) => ({ holds: !w, witness: w });
  return {
    reflexive: p(reflexive),
    irreflexive: p(irreflexive),
    symmetric: p(symmetric),
    antisymmetric: p(antisymmetric),
    asymmetric: p(asymmetric),
    transitive: p(transitive),
  };
}

/** Which named structure the properties make (equivalence, partial order, strict order) or null. */
export function kindOf(P) {
  if (P.reflexive.holds && P.symmetric.holds && P.transitive.holds) return 'equivalence';
  if (P.reflexive.holds && P.antisymmetric.holds && P.transitive.holds) return 'partial';
  if (P.irreflexive.holds && P.transitive.holds) return 'strict';
  return null;
}

// ---------------------------------------------------------------- closures

export function reflexiveClosure(M) {
  const N = copy(M);
  for (let i = 0; i < N.length; i++) N[i][i] = true;
  return N;
}

export function symmetricClosure(M) {
  const N = copy(M);
  for (let i = 0; i < N.length; i++) for (let j = 0; j < N.length; j++) if (M[i][j]) N[j][i] = true;
  return N;
}

/** Warshall: after step k, N[i][j] says j is reachable from i through intermediates among the first k + 1. */
export function transitiveClosure(M) {
  const N = copy(M);
  const n = N.length;
  for (let k = 0; k < n; k++) {
    const rk = N[k];
    for (let i = 0; i < n; i++) {
      if (!N[i][k]) continue;
      const ri = N[i];
      for (let j = 0; j < n; j++) if (rk[j]) ri[j] = true;
    }
  }
  return N;
}

export const equivalenceClosure = (M) => transitiveClosure(symmetricClosure(reflexiveClosure(M)));

// ---------------------------------------------------------------- equivalence and order

export function classes(M) {
  const n = M.length;
  const seen = new Array(n).fill(false);
  const out = [];
  for (let i = 0; i < n; i++) {
    if (seen[i]) continue;
    const c = [];
    for (let j = 0; j < n; j++) {
      if (M[i][j] && !seen[j]) {
        seen[j] = true;
        c.push(j);
      }
    }
    if (!seen[i]) {
      seen[i] = true;
      c.unshift(i);
    }
    out.push(c);
  }
  return out;
}

/** Covering relation and layout ranks of a partial (reflexive) or strict (irreflexive) order. */
export function order(M) {
  const n = M.length;
  const below = (i, j) => i !== j && M[i][j]; // i < j
  const covers = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!below(i, j)) continue;
      let direct = true;
      for (let k = 0; k < n && direct; k++) if (below(i, k) && below(k, j)) direct = false;
      if (direct) covers.push([i, j]);
    }
  }
  const minimal = [];
  const maximal = [];
  for (let i = 0; i < n; i++) {
    let low = true;
    let high = true;
    for (let j = 0; j < n; j++) {
      if (below(j, i)) low = false;
      if (below(i, j)) high = false;
    }
    if (low) minimal.push(i);
    if (high) maximal.push(i);
  }
  // rank: length of the longest chain of covers ending at the element (memoised; the order is acyclic)
  const rank = new Array(n).fill(-1);
  const down = Array.from({ length: n }, () => []);
  for (const [i, j] of covers) down[j].push(i);
  const r = (j) => {
    if (rank[j] < 0) rank[j] = down[j].length ? 1 + Math.max(...down[j].map(r)) : 0;
    return rank[j];
  };
  for (let j = 0; j < n; j++) r(j);
  let total = true;
  for (let i = 0; i < n && total; i++) for (let j = i + 1; j < n; j++) if (!M[i][j] && !M[j][i]) total = false;
  return {
    strict: n > 0 && !M[0][0],
    covers,
    rank,
    minimal,
    maximal,
    least: minimal.length === 1 && n > 0 && maximalOver(M, minimal[0]) ? minimal[0] : null,
    greatest: maximal.length === 1 && n > 0 && minimalUnder(M, maximal[0]) ? maximal[0] : null,
    total,
  };
}
const maximalOver = (M, i) => M.every((_, j) => j === i || M[i][j]);
const minimalUnder = (M, j) => M.every((row, i) => i === j || row[j]);

// ---------------------------------------------------------------- functions

export function functionInfo(M) {
  const n = M.length;
  const m = M[0]?.length ?? 0;
  const image = new Array(n).fill(-1);
  const noImage = [];
  const multi = [];
  for (let i = 0; i < n; i++) {
    const js = [];
    for (let j = 0; j < m; j++) if (M[i][j]) js.push(j);
    if (!js.length) noImage.push(i);
    else if (js.length > 1) multi.push([i, ...js]);
    else image[i] = js[0];
  }
  const isFunction = !noImage.length && !multi.length;
  if (!isFunction) return { isFunction, image, noImage, multi };
  const pre = Array.from({ length: m }, () => []);
  image.forEach((j, i) => pre[j].push(i));
  const hit = pre.find((p) => p.length > 1);
  const collision = hit ? [hit[0], hit[1], image[hit[0]]] : null;
  const missed = [];
  pre.forEach((p, j) => !p.length && missed.push(j));
  const injective = !collision;
  const surjective = !missed.length;
  const inverse = injective ? pre.map((p, j) => (p.length ? [j, p[0]] : null)).filter(Boolean) : null;
  return { isFunction, image, noImage, multi, injective, collision, surjective, missed, bijective: injective && surjective, inverse };
}

// ---------------------------------------------------------------- rules: a small safe parser

const KEYWORDS = new Set(['mod', 'and', 'or', 'not']);
const FUNCS = {
  abs: [1, Math.abs],
  floor: [1, Math.floor],
  ceil: [1, Math.ceil],
  sqrt: [1, Math.sqrt],
  sgn: [1, Math.sign],
  gcd: [2, (a, b) => gcd(a, b)],
  lcm: [2, (a, b) => (a && b ? Math.abs((a / gcd(a, b)) * b) : 0)],
  min: [2, Math.min],
  max: [2, Math.max],
};
function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) [a, b] = [b, a % b];
  return a;
}
export const mod = (a, n) => (n === 0 ? NaN : a - n * Math.floor(a / n));
const eq = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
export const divides = (a, b) => (a === 0 ? b === 0 : eq(b / a, Math.round(b / a)));

const SYMBOLS = [
  ['<=', '<='], ['≤', '<='], ['>=', '>='], ['≥', '>='], ['!=', '!='], ['≠', '!='], ['<>', '!='], ['==', '='],
  ['&&', 'and'], ['∧', 'and'], ['||', 'or'], ['∨', 'or'], ['¬', 'not'], ['!', 'not'], ['~', 'not'], ['≡', '≡'], ['∤', '∤'], ['∣', '|'],
  ['−', '-'], ['×', '*'], ['·', '*'], ['÷', '/'], ['%', 'mod'], ['**', '^'],
  ['<', '<'], ['>', '>'], ['=', '='], ['|', '|'], ['+', '+'], ['-', '-'], ['*', '*'], ['/', '/'], ['^', '^'], ['(', '('], [')', ')'], [',', ','],
];

function tokenize(text) {
  const toks = [];
  let i = 0;
  const s = String(text);
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const num = s.slice(i).match(/^(\d+(\.\d*)?|\.\d+)/);
    if (num) {
      toks.push({ t: 'num', v: Number(num[0]), at: i });
      i += num[0].length;
      continue;
    }
    const word = s.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (word) {
      const w = word[0];
      if (/^[xy]{2,}$/.test(w)) [...w].forEach((v, k) => toks.push({ t: 'id', v, at: i + k }));
      else toks.push(KEYWORDS.has(w) ? { t: w, at: i } : { t: 'id', v: w, at: i });
      i += w.length;
      continue;
    }
    const sym = SYMBOLS.find(([k]) => s.startsWith(k, i));
    if (!sym) throw new RelError(`Unexpected “${c}” in the rule.`);
    toks.push({ t: sym[1], at: i });
    i += sym[0].length;
  }
  return toks;
}

const CMP = new Set(['<', '<=', '=', '!=', '>=', '>', '|', '∤', '≡']);

function parse(text) {
  const toks = tokenize(text);
  let p = 0;
  const peek = (k = 0) => toks[p + k]?.t;
  const take = (t) => {
    if (peek() !== t) throw new RelError(toks[p] ? `Expected “${t}” before “${text.slice(toks[p].at, toks[p].at + 8)}”.` : `The rule ends early: expected “${t}”.`);
    return toks[p++];
  };
  const orE = () => {
    let a = andE();
    while (peek() === 'or') {
      p++;
      a = { type: 'or', a, b: andE() };
    }
    return a;
  };
  const andE = () => {
    let a = notE();
    while (peek() === 'and') {
      p++;
      a = { type: 'and', a, b: notE() };
    }
    return a;
  };
  const notE = () => {
    if (peek() === 'not') {
      p++;
      return { type: 'not', a: notE() };
    }
    return cmpE();
  };
  const modSuffix = () => peek() === '(' && peek(1) === 'mod';
  const cmpE = () => {
    const first = sum();
    const links = [];
    let left = first;
    while (CMP.has(peek())) {
      const op = toks[p++].t;
      let right = sum();
      if (op === '≡') {
        let n = null;
        if (modSuffix()) {
          p += 2;
          n = sum();
          take(')');
        } else if (right.type === 'bin' && right.op === 'mod') {
          n = right.b;
          right = right.a;
        } else throw new RelError('A congruence needs its modulus: x ≡ y (mod 3).');
        links.push({ type: 'cong', a: left, b: right, n });
      } else links.push({ type: 'cmp', op, a: left, b: right });
      left = right;
    }
    if (!links.length) return first;
    return links.reduce((acc, l) => (acc ? { type: 'and', a: acc, b: l, chain: true } : l), null);
  };
  const sum = () => {
    let a = term();
    while (peek() === '+' || peek() === '-') a = { type: 'bin', op: toks[p++].t, a, b: term() };
    return a;
  };
  const startsFactor = () => {
    const t = peek();
    return t === 'num' || t === 'id' || (t === '(' && !modSuffix());
  };
  const term = () => {
    let a = unary();
    for (;;) {
      const t = peek();
      if (t === '*' || t === '/' || t === 'mod') {
        p++;
        a = { type: 'bin', op: t, a, b: unary() };
      } else if (startsFactor()) a = { type: 'bin', op: '*', a, b: unary(), implicit: true };
      else return a;
    }
  };
  const unary = () => {
    if (peek() === '-') {
      p++;
      return { type: 'neg', a: unary() };
    }
    if (peek() === '+') {
      p++;
      return unary();
    }
    return power();
  };
  const power = () => {
    const a = primary();
    if (peek() === '^') {
      p++;
      return { type: 'bin', op: '^', a, b: unary() };
    }
    return a;
  };
  const primary = () => {
    const tk = toks[p];
    if (!tk) throw new RelError('The rule ends early.');
    if (tk.t === 'num') {
      p++;
      return { type: 'num', v: tk.v };
    }
    if (tk.t === 'id') {
      p++;
      const f = FUNCS[tk.v];
      if (f && peek() === '(') {
        p++;
        const args = [orE()];
        while (peek() === ',') {
          p++;
          args.push(orE());
        }
        take(')');
        if (args.length !== f[0]) throw new RelError(`${tk.v} takes ${f[0]} argument${f[0] > 1 ? 's' : ''}.`);
        return { type: 'call', f: tk.v, args };
      }
      if (tk.v.length > 1 && tk.v !== 'pi') throw new RelError(`Unknown word “${tk.v}”: use x, y, numbers, one-letter parameters and abs gcd lcm min max floor ceil.`);
      return tk.v === 'pi' ? { type: 'num', v: Math.PI, pi: true } : { type: 'var', v: tk.v };
    }
    if (tk.t === '(') {
      p++;
      const e = orE();
      take(')');
      return { type: 'paren', a: e };
    }
    throw new RelError(`Unexpected “${text.slice(tk.at, tk.at + 6)}” in the rule.`);
  };
  if (!toks.length) throw new RelError('Type a rule in x and y, like x | y or x mod 3 = y mod 3.');
  const node = orE();
  if (p < toks.length) throw new RelError(`Unexpected “${text.slice(toks[p].at, toks[p].at + 8)}” in the rule.`);
  return node;
}

const BOOL = new Set(['and', 'or', 'not', 'cmp', 'cong']);
const isBool = (n) => BOOL.has(n.type) || (n.type === 'paren' && isBool(n.a));

function check(n, want) {
  const bool = isBool(n);
  if (want === 'bool' && !bool) throw new RelError('The rule must be a condition on x and y, like x < y or y = 2x mod 7.');
  if (want === 'num' && bool) throw new RelError('A condition (true or false) is used where a number is expected.');
  switch (n.type) {
    case 'and':
    case 'or':
      check(n.a, 'bool');
      check(n.b, 'bool');
      break;
    case 'not':
      check(n.a, 'bool');
      break;
    case 'cmp':
      check(n.a, 'num');
      check(n.b, 'num');
      break;
    case 'cong':
      check(n.a, 'num');
      check(n.b, 'num');
      check(n.n, 'num');
      break;
    case 'paren':
      check(n.a, want);
      break;
    case 'bin':
      check(n.a, 'num');
      check(n.b, 'num');
      break;
    case 'neg':
      check(n.a, 'num');
      break;
    case 'call':
      n.args.forEach((a) => check(a, 'num'));
      break;
  }
}

function compile(n) {
  switch (n.type) {
    case 'num':
      return () => n.v;
    case 'var':
      return (env) => env[n.v];
    case 'paren':
      return compile(n.a);
    case 'neg': {
      const a = compile(n.a);
      return (env) => -a(env);
    }
    case 'not': {
      const a = compile(n.a);
      return (env) => !a(env);
    }
    case 'and': {
      const [a, b] = [compile(n.a), compile(n.b)];
      return (env) => a(env) && b(env);
    }
    case 'or': {
      const [a, b] = [compile(n.a), compile(n.b)];
      return (env) => a(env) || b(env);
    }
    case 'call': {
      const f = FUNCS[n.f][1];
      const args = n.args.map(compile);
      return (env) => f(...args.map((g) => g(env)));
    }
    case 'bin': {
      const [a, b] = [compile(n.a), compile(n.b)];
      switch (n.op) {
        case '+':
          return (env) => a(env) + b(env);
        case '-':
          return (env) => a(env) - b(env);
        case '*':
          return (env) => a(env) * b(env);
        case '/':
          return (env) => a(env) / b(env);
        case '^':
          return (env) => a(env) ** b(env);
        case 'mod':
          return (env) => mod(a(env), b(env));
      }
      break;
    }
    case 'cmp': {
      const [a, b] = [compile(n.a), compile(n.b)];
      const op = {
        '<': (u, v) => u < v && !eq(u, v),
        '<=': (u, v) => u < v || eq(u, v),
        '=': eq,
        '!=': (u, v) => !eq(u, v),
        '>=': (u, v) => u > v || eq(u, v),
        '>': (u, v) => u > v && !eq(u, v),
        '|': divides,
        '∤': (u, v) => !divides(u, v),
      }[n.op];
      return (env) => {
        const u = a(env);
        const v = b(env);
        return Number.isFinite(u) && Number.isFinite(v) && op(u, v);
      };
    }
    case 'cong': {
      const [a, b, m] = [compile(n.a), compile(n.b), compile(n.n)];
      return (env) => {
        const k = m(env);
        const d = a(env) - b(env);
        return Number.isFinite(d) && Number.isFinite(k) && divides(k, d);
      };
    }
  }
  throw new Error(`Unknown node ${n.type}`);
}

// ---- TeX of a rule

const PREC = { or: 1, and: 2, not: 3, cmp: 4, cong: 4, '+': 5, '-': 5, '*': 6, '/': 6, mod: 6, neg: 7, '^': 8, atom: 9 };
const precOf = (n) => (n.type === 'bin' ? PREC[n.op] : n.type === 'paren' ? precOf(n.a) : PREC[n.type] ?? PREC.atom);
const CMP_TEX = { '<': '<', '<=': '\\le', '=': '=', '!=': '\\ne', '>=': '\\ge', '>': '>', '|': '\\mid', '∤': '\\nmid' };

function toTex(n, ctx = 0) {
  const wrap = (s, p) => (p < ctx ? `\\left(${s}\\right)` : s);
  switch (n.type) {
    case 'num':
      return n.pi ? '\\pi' : String(n.v);
    case 'var':
      return n.v;
    case 'paren':
      return toTex(n.a, ctx);
    case 'neg':
      return wrap(`-${toTex(n.a, PREC.neg)}`, PREC.neg);
    case 'not':
      return wrap(`\\lnot ${toTex(n.a, PREC.not)}`, PREC.not);
    case 'and':
      if (n.chain && n.b.type === 'cmp') return wrap(`${toTex(n.a, PREC.cmp)} ${CMP_TEX[n.b.op]} ${toTex(n.b.b, PREC.cmp + 1)}`, PREC.cmp);
      if (n.chain) return wrap(`${toTex(n.a, PREC.and)}\\text{ and }${toTex(n.b, PREC.cmp + 1)}`, PREC.and);
      return wrap(`${toTex(n.a, PREC.and)} \\land ${toTex(n.b, PREC.and + 1)}`, PREC.and);
    case 'or':
      return wrap(`${toTex(n.a, PREC.or)} \\lor ${toTex(n.b, PREC.or + 1)}`, PREC.or);
    case 'cmp':
      return wrap(`${toTex(n.a, PREC.cmp + 1)} ${CMP_TEX[n.op]} ${toTex(n.b, PREC.cmp + 1)}`, PREC.cmp);
    case 'cong':
      return wrap(`${toTex(n.a, PREC.cmp + 1)} \\equiv ${toTex(n.b, PREC.cmp + 1)} \\pmod{${toTex(n.n)}}`, PREC.cmp);
    case 'call':
      if (n.f === 'abs') return `\\left|${toTex(n.args[0])}\\right|`;
      if (n.f === 'floor') return `\\left\\lfloor ${toTex(n.args[0])}\\right\\rfloor`;
      if (n.f === 'ceil') return `\\left\\lceil ${toTex(n.args[0])}\\right\\rceil`;
      if (n.f === 'sqrt') return `\\sqrt{${toTex(n.args[0])}}`;
      return `\\${['gcd', 'min', 'max'].includes(n.f) ? n.f : `operatorname{${n.f}}`}\\left(${n.args.map((a) => toTex(a)).join(', ')}\\right)`;
    case 'bin': {
      const p = PREC[n.op];
      if (n.op === '/') return `\\frac{${toTex(n.a)}}{${toTex(n.b)}}`;
      if (n.op === '^') return wrap(`{${toTex(n.a, PREC['^'] + 1)}}^{${toTex(n.b)}}`, p);
      if (n.op === 'mod') return wrap(`${toTex(n.a, p)} \\bmod ${toTex(n.b, p + 1)}`, p);
      if (n.op === '*') {
        const l = toTex(n.a, p);
        const r = toTex(n.b, p + 1);
        const juxt = n.b.type !== 'num' && !(n.b.type === 'neg') && !/^[\d.]/.test(r);
        return wrap(juxt ? `${l}${/[A-Za-z]$/.test(l) && /^[A-Za-z]/.test(r) ? ' ' : ''}${r}` : `${l} \\cdot ${r}`, p);
      }
      return wrap(`${toTex(n.a, p)} ${n.op} ${toTex(n.b, p + 1)}`, p);
    }
  }
  return '?';
}

function varsOf(n, out = new Set()) {
  if (n.type === 'var') out.add(n.v);
  for (const k of ['a', 'b', 'n']) if (n[k]) varsOf(n[k], out);
  for (const a of n.args ?? []) varsOf(a, out);
  return out;
}

/** A predicate in x and y. Other single letters are parameters (pv supplies their values). */
export function compileRule(text) {
  const node = parse(text);
  check(node, 'bool');
  const params = [...varsOf(node)].filter((v) => v !== 'x' && v !== 'y').sort();
  const f = compile(node);
  return {
    node,
    params,
    tex: toTex(node),
    test: (x, y, pv = {}) => Boolean(f({ ...pv, x, y })),
  };
}

/** Cycles of a permutation given as image[i] (a bijection of a set onto itself), each starting at its smallest index. */
export function cycles(image) {
  const seen = new Array(image.length).fill(false);
  const out = [];
  for (let i = 0; i < image.length; i++) {
    if (seen[i]) continue;
    const c = [];
    for (let j = i; !seen[j]; j = image[j]) {
      seen[j] = true;
      c.push(j);
    }
    out.push(c);
  }
  return out;
}
