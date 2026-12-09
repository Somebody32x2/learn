/**
 * Shared helpers for the Unit 1 (propositional logic) lectures: a tiny formula language, truth evaluation,
 * truth tables, equivalence checks, step-by-step evaluation and partial assignments. Pure: imports in Node.
 *
 * Formula source syntax: variables are lowercase identifiers, constants T and F, connectives
 * ~ (not), & (and), | (or), ^ (xor), -> (if-then), <-> (iff), parentheses. Precedence: ~, then &, then | and ^,
 * then ->, then <->. The source's own parentheses are kept when printing, so `tex()` shows what was written.
 */

const OPS = { and: '\\land', or: '\\lor', xor: '\\oplus', imp: '\\to', iff: '\\leftrightarrow' };
export const TT = '\\mathrm{T}';
export const FF = '\\mathrm{F}';
export const tv = (b) => (b ? TT : FF);
export const letter = (b) => (b ? 'T' : 'F');

// ---------------------------------------------------------------- parsing

function tokenize(src) {
  const out = [];
  const re = /\s*(<->|->|[~&|^()]|[a-z][a-z0-9]*|T|F)/gy;
  let m;
  let at = 0;
  while (at < src.length) {
    re.lastIndex = at;
    m = re.exec(src);
    if (!m) {
      if (/^\s*$/.test(src.slice(at))) break;
      throw new Error(`logic: cannot read "${src.slice(at)}" in "${src}"`);
    }
    out.push(m[1]);
    at = re.lastIndex;
  }
  return out;
}

/** Source string → AST: { t: 'var', name } | { t: 'const', v } | { t: 'not', a } | { t: op, a, b }; `paren` marks written parentheses. */
export function parse(src) {
  if (typeof src !== 'string') return src;
  const toks = tokenize(src);
  let i = 0;
  const peek = () => toks[i];
  const eat = (x) => {
    if (toks[i] !== x) throw new Error(`logic: expected ${x} in "${src}"`);
    i++;
  };
  const atom = () => {
    const k = toks[i++];
    if (k === '(') {
      const e = iff();
      eat(')');
      return { ...e, paren: true };
    }
    if (k === '~') return { t: 'not', a: atom() };
    if (k === 'T' || k === 'F') return { t: 'const', v: k === 'T' };
    if (/^[a-z]/.test(k ?? '')) return { t: 'var', name: k };
    throw new Error(`logic: unexpected ${k} in "${src}"`);
  };
  const and = () => {
    let e = atom();
    while (peek() === '&') (i++, (e = { t: 'and', a: e, b: atom() }));
    return e;
  };
  const or = () => {
    let e = and();
    while (peek() === '|' || peek() === '^') {
      const op = toks[i++] === '|' ? 'or' : 'xor';
      e = { t: op, a: e, b: and() };
    }
    return e;
  };
  const imp = () => {
    const e = or();
    if (peek() === '->') return (i++, { t: 'imp', a: e, b: imp() });
    return e;
  };
  const iff = () => {
    let e = imp();
    while (peek() === '<->') (i++, (e = { t: 'iff', a: e, b: imp() }));
    return e;
  };
  const e = iff();
  if (i !== toks.length) throw new Error(`logic: trailing input in "${src}"`);
  return e;
}

// ---------------------------------------------------------------- evaluation

export function evaluate(f, env) {
  const n = parse(f);
  switch (n.t) {
    case 'var':
      if (!(n.name in env)) throw new Error(`logic: no value for ${n.name}`);
      return env[n.name];
    case 'const':
      return n.v;
    case 'not':
      return !evaluate(n.a, env);
    case 'and':
      return evaluate(n.a, env) && evaluate(n.b, env);
    case 'or':
      return evaluate(n.a, env) || evaluate(n.b, env);
    case 'xor':
      return evaluate(n.a, env) !== evaluate(n.b, env);
    case 'imp':
      return !evaluate(n.a, env) || evaluate(n.b, env);
    case 'iff':
      return evaluate(n.a, env) === evaluate(n.b, env);
  }
  throw new Error(`logic: bad node ${n.t}`);
}

/** Variables in order of first appearance. */
export function varsOf(...fs) {
  const out = [];
  const walk = (n) => {
    if (n.t === 'var') !out.includes(n.name) && out.push(n.name);
    if (n.a) walk(n.a);
    if (n.b) walk(n.b);
  };
  fs.forEach((f) => walk(parse(f)));
  return out;
}

/** Every assignment of `vars` in the standard order (all T first, the last variable alternating). */
export function assignments(vars) {
  const n = vars.length;
  return Array.from({ length: 2 ** n }, (_, i) => Object.fromEntries(vars.map((v, k) => [v, !((i >> (n - 1 - k)) & 1)])));
}

/** The formula's column: one boolean per row of `assignments(vars)`. */
export const column = (f, vars = varsOf(f)) => assignments(vars).map((env) => evaluate(f, env));
export const countTrue = (f, vars) => column(f, vars).filter(Boolean).length;
export const isTautology = (f, vars) => column(f, vars).every(Boolean);
export const isContradiction = (f, vars) => column(f, vars).every((b) => !b);
export function classify(f, vars) {
  if (isTautology(f, vars)) return 'tautology';
  if (isContradiction(f, vars)) return 'contradiction';
  return 'neither';
}

/** Rows (assignments) where f and g differ. */
export function differ(f, g, vars = varsOf(f, g)) {
  return assignments(vars).filter((env) => evaluate(f, env) !== evaluate(g, env));
}
export const equivalent = (f, g, vars) => differ(f, g, vars).length === 0;

/** Truth value from a partial assignment: true / false when every completion agrees, null when it depends. */
export function partialValue(f, env) {
  const vals = new Set(completions(f, env).map((c) => c.value));
  return vals.size === 1 ? [...vals][0] : null;
}

/** Every way to fill in the variables `env` leaves open: [{ rest, value }] (rest = the free variables' values). */
export function completions(f, env) {
  const free = varsOf(f).filter((v) => !(v in env));
  return assignments(free).map((rest) => ({ rest, value: evaluate(f, { ...env, ...rest }) }));
}

/** Row indices (standard order over `vars`) where `pred(env)` holds. */
export const rowsWhere = (pred, vars) => assignments(vars).flatMap((env, i) => (pred(env) ? [i] : []));

/** Compound subformulas of f, innermost first, each once: [{ tex, node }] with outer parentheses dropped. */
export function subformulas(f) {
  const out = [];
  const walk = (n) => {
    if (n.t === 'var' || n.t === 'const') return;
    walk(n.a);
    if (n.b) walk(n.b);
    const node = { ...n, paren: false };
    const t = tex(node);
    if (!out.some((x) => x.tex === t)) out.push({ tex: t, node });
  };
  walk(parse(f));
  return out;
}

/** A column for s.truthTable evaluating formula f: { key, tex, fn }. */
export const ttCol = (key, f, label = tex(f)) => ({ key, tex: label, fn: (v) => evaluate(f, v) });

// ---------------------------------------------------------------- printing

/** TeX of a formula (or AST), keeping the written parentheses. `color(node)` may return a stage color name. */
export function tex(f, { color } = {}) {
  const print = (n) => {
    let s;
    if (n.t === 'var') s = n.name.length > 1 ? `\\mathit{${n.name}}` : n.name;
    else if (n.t === 'const') s = tv(n.v);
    else if (n.t === 'not') s = `\\neg ${print(n.a)}`;
    else s = `${print(n.a)} ${OPS[n.t]} ${print(n.b)}`;
    if (n.paren && n.t !== 'const' && n.t !== 'var') s = `(${s})`;
    const c = color?.(n);
    return c ? `\\col{${c}}{${s}}` : s;
  };
  return print(parse(f));
}

/** AST of a formula with every variable that `env` assigns replaced by its value (others stay variables). */
export function substitute(f, env) {
  const sub = (n) => {
    if (n.t === 'var') return n.name in env ? { t: 'const', v: env[n.name] } : n;
    if (n.t === 'const') return n;
    return { ...n, a: sub(n.a), ...(n.b ? { b: sub(n.b) } : {}) };
  };
  return sub(parse(f));
}

/**
 * Step-by-step evaluation: [{ tex, node }] from the substituted formula down to one constant, each step
 * evaluating the leftmost operator whose operands are already values (precedence and parentheses decide which).
 * Each line's TeX colors the part about to be evaluated yellow (`mark`), and the next line colors its result.
 */
export function reduceSteps(f, env) {
  let cur = substitute(f, env);
  const ready = (n) => n.t !== 'const' && (n.t === 'not' ? n.a.t === 'const' : n.a.t === 'const' && n.b.t === 'const');
  const find = (n) => {
    if (n.t === 'const' || n.t === 'var') return null;
    if (ready(n)) return n;
    return find(n.a) ?? (n.b ? find(n.b) : null);
  };
  const replace = (n, target, val) => {
    if (n === target) return val;
    if (n.t === 'const' || n.t === 'var') return n;
    return { ...n, a: replace(n.a, target, val), ...(n.b ? { b: replace(n.b, target, val) } : {}) };
  };
  const out = [];
  let made = null;
  while (cur.t !== 'const') {
    const target = find(cur);
    const prev = made;
    out.push({ tex: tex(cur, { color: (n) => (n === target ? 'yellow' : n === prev ? 'green' : null) }), plain: tex(cur) });
    made = { t: 'const', v: evaluate(target, {}) };
    cur = replace(cur, target, made);
  }
  out.push({ tex: tex(cur, { color: (n) => (n === made ? 'green' : null) }), plain: tex(cur), value: cur.v });
  return out;
}

/** KaTeX array of a truth table, for solutions: columns = vars, then each [tex, formula]. */
export function tableTex(vars, cols, { mark } = {}) {
  const head = [...vars, ...cols.map(([t]) => t)].join(' & ');
  const rows = assignments(vars).map((env) => {
    const cells = [...vars.map((v) => tv(env[v])), ...cols.map(([, f]) => tv(evaluate(f, env)))];
    if (mark) {
      const c = mark(env);
      if (c) cells[cells.length - 1] = `\\col{${c}}{${cells.at(-1)}}`;
    }
    return cells.join(' & ');
  });
  const spec = `${'c'.repeat(vars.length)}|${'c'.repeat(cols.length)}`;
  return `$$\\begin{array}{${spec}} ${head} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}$$`;
}

/** "p = T, q = F" in TeX. */
export const envTex = (env, vars = Object.keys(env)) => vars.map((v) => `${v} = ${tv(env[v])}`).join(',\\ ');
/** "TFT"-style key of an assignment. */
export const envKey = (env, vars = Object.keys(env)) => vars.map((v) => letter(env[v])).join('');

/** Accepted typings of an assignment key: TFT, T F T, T,F,T, (T, F, T) … (text answers are lower-cased). */
export function keyForms(key) {
  const ls = key.toLowerCase().split('');
  return [ls.join(''), ls.join(' '), ls.join(','), ls.join(', '), `(${ls.join(',')})`, `(${ls.join(', ')})`];
}

/** Throws unless the chain of formulas is pairwise equivalent (used to check law-by-law proofs at import). */
export function assertChain(lines, vars) {
  for (let k = 1; k < lines.length; k++) {
    if (!equivalent(lines[k - 1], lines[k], vars)) throw new Error(`logic: step ${k} is not an equivalence: ${lines[k - 1]}  ≢  ${lines[k]}`);
  }
  return lines;
}

/** A left-aligned recap line (scene helper). */
export const recapItem = (s, str, y, color) =>
  s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 840, align: 'left', color, visible: false });
