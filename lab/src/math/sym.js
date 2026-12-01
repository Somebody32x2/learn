/**
 * Symbolic help for the lab's calculators, on the expression trees of lectern/src/core/expr.js:
 *
 *   read(text, { vars, params }) → { node, params }   parse; unknown letters become slider parameters
 *   simplify(node) → node                             fold numbers, collect like terms and powers
 *   deriv(node, v) → node                             ∂/∂v, simplified
 *   subst(node, { x: node, … }) → node                replace variables by expressions
 *   fn(node, vars) → (...args) => number              fast evaluation (generated JS; the tree is checked first)
 *   tex(node) → TeX                                   expr.js toTex
 *   num(v) → node                                     a number as a node (rationals as fractions)
 *
 * The simplifier is deliberately small: it makes derivatives readable (2 x y, not 1·2·x^(2−1)·y) without
 * pretending to be a CAS. It never changes the value of an expression where both sides are defined.
 */
import { parse, ExprError, toTex, canon } from '../../../lectern/src/core/expr.js';

export { ExprError };

// ---------------------------------------------------------------- nodes

const bin = (op, left, right) => ({ type: 'bin', op, left, right });
const neg = (arg) => ({ type: 'neg', arg });
const call = (name, arg) => ({ type: 'fn', name, arg });
export const V = (name) => ({ type: 'var', name });

/** p/q with q ≤ maxDen when x is (numerically) that fraction, else null. */
export function rational(x, maxDen = 1000) {
  if (!Number.isFinite(x)) return null;
  if (Number.isInteger(x)) return [x, 1];
  let [h0, h1, k0, k1] = [0, 1, 1, 0];
  let r = Math.abs(x);
  for (let i = 0; i < 24; i++) {
    const a = Math.floor(r);
    [h0, h1] = [h1, a * h1 + h0];
    [k0, k1] = [k1, a * k1 + k0];
    if (k1 > maxDen) return null;
    if (Math.abs(h1 / k1 - Math.abs(x)) < 1e-12 * Math.max(1, Math.abs(x))) return [Math.sign(x) * h1, k1];
    const f = r - a;
    if (f < 1e-15) break;
    r = 1 / f;
  }
  return null;
}

const plain = (v) => {
  if (Number.isInteger(v)) return String(v);
  const s = Number(v.toPrecision(6)).toString();
  return s.includes('e') ? v.toPrecision(4) : s;
};

/** A non-negative number as a node: integers and decimals as numbers, small rationals as a/b. */
function unsigned(v) {
  const r = rational(v);
  if (r && r[1] !== 1) return bin('/', { type: 'num', value: r[0], text: String(r[0]) }, { type: 'num', value: r[1], text: String(r[1]) });
  return { type: 'num', value: v, text: plain(v) };
}

/** Any number as a node (negative numbers as neg(…), so products never show "x · -3"). */
export function num(v) {
  return v < 0 ? neg(unsigned(-v)) : unsigned(v);
}

/** The value of a node made only of numbers (no constants or functions), else null. */
export function numValue(n) {
  switch (n.type) {
    case 'num':
      return n.value;
    case 'neg': {
      const a = numValue(n.arg);
      return a === null ? null : -a;
    }
    case 'bin': {
      const a = numValue(n.left);
      if (a === null) return null;
      const b = numValue(n.right);
      if (b === null) return null;
      if (n.op === '+') return a + b;
      if (n.op === '-') return a - b;
      if (n.op === '*') return a * b;
      if (n.op === '/') return b === 0 ? null : a / b;
      const p = Math.pow(a, b);
      return Number.isFinite(p) && Number.isInteger(b) ? p : null;
    }
    default:
      return null;
  }
}

/** A stable text key of a node (structural equality). */
export function key(n) {
  switch (n.type) {
    case 'num':
      return `#${n.value}`;
    case 'const':
      return n.name;
    case 'var':
      return `$${n.name}`;
    case 'neg':
      return `-(${key(n.arg)})`;
    case 'bin':
      return `(${key(n.left)}${n.op}${key(n.right)})`;
    case 'fn':
      return `${n.name}${n.base ? `_${key(n.base)}` : ''}${n.index ? `[${key(n.index)}]` : ''}(${key(n.arg)})`;
    default:
      return '?';
  }
}

export const same = (a, b) => key(a) === key(b);

export function dependsOn(n, v) {
  if (n.type === 'var') return n.name === v;
  return ['arg', 'left', 'right', 'base', 'index'].some((k) => n[k] && dependsOn(n[k], v));
}

// ---------------------------------------------------------------- simplify

const ZERO = () => num(0);
const ONE = () => num(1);

/** coef · Π num^e / Π den^e from a product-ish node. */
function productParts(node) {
  let coef = 1;
  const order = [];
  const byKey = new Map();
  const addBase = (base, exp) => {
    const k = key(base);
    const have = byKey.get(k);
    if (have) have.exp = simplify(bin('+', have.exp, exp));
    else {
      const f = { base, exp };
      byKey.set(k, f);
      order.push(f);
    }
  };
  const walk = (n, sign) => {
    const v = numValue(n);
    if (v !== null) {
      coef *= sign > 0 ? v : 1 / v;
      return;
    }
    if (n.type === 'neg') {
      coef = -coef;
      walk(n.arg, sign);
    } else if (n.type === 'bin' && n.op === '*') {
      walk(n.left, sign);
      walk(n.right, sign);
    } else if (n.type === 'bin' && n.op === '/') {
      walk(n.left, sign);
      walk(n.right, -sign);
    } else if (n.type === 'bin' && n.op === '^') {
      addBase(n.left, sign > 0 ? n.right : simplify(neg(n.right)));
    } else addBase(n, sign > 0 ? ONE() : num(-1));
  };
  walk(node, 1);
  const numer = [];
  const denom = [];
  for (const f of order) {
    const e = numValue(f.exp);
    if (e === 0) continue;
    if (e !== null && e < 0) denom.push(power(f.base, num(-e)));
    else if (e === null && f.exp.type === 'neg') denom.push(power(f.base, f.exp.arg));
    else numer.push(power(f.base, f.exp));
  }
  // single-letter variables first (2 x y sin(x)), the rest in the order they appeared
  const rank = (n) => (n.type === 'var' ? 0 : n.type === 'bin' && n.op === '^' && n.left.type === 'var' ? 0 : 1);
  const name = (n) => (n.type === 'var' ? n.name : n.left?.name ?? '');
  numer.sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? name(a).localeCompare(name(b)) : 0));
  return { coef, numer, denom };
}

function power(base, exp) {
  const e = numValue(exp);
  if (e === 1) return base;
  if (e === 0) return ONE();
  return bin('^', base, exp);
}

const chain = (list) => list.reduce((acc, n) => (acc ? bin('*', acc, n) : n), null);

/** Rebuilds coef · numer / denom with a rational coefficient split across the fraction. */
function buildProduct(coef, numer, denom) {
  if (coef === 0) return ZERO();
  const sign = coef < 0 ? -1 : 1;
  const c = Math.abs(coef);
  const r = rational(c);
  let top = numer.slice();
  let bottom = denom.slice();
  if (r) {
    if (r[0] !== 1 || !top.length) top.unshift({ type: 'num', value: r[0], text: String(r[0]) });
    if (r[1] !== 1) bottom.unshift({ type: 'num', value: r[1], text: String(r[1]) });
  } else top.unshift(unsigned(c));
  let out = chain(top);
  if (bottom.length) out = bin('/', out, chain(bottom));
  return sign < 0 ? neg(out) : out;
}

function sumParts(node) {
  const order = [];
  const byKey = new Map();
  let constant = 0;
  const walk = (n, sign) => {
    if (n.type === 'bin' && (n.op === '+' || n.op === '-')) {
      walk(n.left, sign);
      walk(n.right, n.op === '+' ? sign : -sign);
      return;
    }
    if (n.type === 'neg') {
      walk(n.arg, -sign);
      return;
    }
    const v = numValue(n);
    if (v !== null) {
      constant += sign * v;
      return;
    }
    const { coef, numer, denom } = productParts(n);
    const rest = buildProduct(1, numer, denom);
    const k = key(rest);
    const have = byKey.get(k);
    if (have) have.coef += sign * coef;
    else {
      const t = { coef: sign * coef, numer, denom };
      byKey.set(k, t);
      order.push(t);
    }
  };
  walk(node, 1);
  return { terms: order.filter((t) => Math.abs(t.coef) > 1e-14), constant };
}

function buildSum({ terms, constant }) {
  const parts = terms.map((t) => ({ c: t.coef, node: buildProduct(Math.abs(t.coef), t.numer, t.denom) }));
  if (Math.abs(constant) > 1e-14) parts.push({ c: constant, node: num(Math.abs(constant)) });
  if (!parts.length) return ZERO();
  let out = parts[0].c < 0 ? neg(parts[0].node) : parts[0].node;
  for (const p of parts.slice(1)) out = bin(p.c < 0 ? '-' : '+', out, p.node);
  return out;
}

const squareOf = (f, name) => f.type === 'bin' && f.op === '^' && numValue(f.right) === 2 && f.left.type === 'fn' && f.left.name === name && !f.left.base && !f.left.index;

/**
 * a·cos²w + a·sin²w → a, the one identity that keeps surface normals and Jacobians readable (spheres, cylinders,
 * polar coordinates). Mutates the sum's terms; returns whether anything merged.
 */
function pythagoras(sum) {
  let any = false;
  for (let again = true; again; ) {
    again = false;
    search: for (const t of sum.terms) {
      for (let i = 0; i < t.numer.length; i++) {
        const f = t.numer[i];
        if (!squareOf(f, 'cos')) continue;
        const rest = t.numer.filter((_, k) => k !== i);
        const restKey = key(buildProduct(1, rest, t.denom));
        const w = key(f.left.arg);
        for (const s of sum.terms) {
          if (s === t || Math.abs(s.coef - t.coef) > 1e-12 * Math.max(1, Math.abs(t.coef))) continue;
          const j = s.numer.findIndex((g) => squareOf(g, 'sin') && key(g.left.arg) === w);
          if (j < 0 || key(buildProduct(1, s.numer.filter((_, k) => k !== j), s.denom)) !== restKey) continue;
          sum.terms = sum.terms.filter((x) => x !== s);
          if (!rest.length && !t.denom.length) {
            sum.terms = sum.terms.filter((x) => x !== t);
            sum.constant += t.coef;
          } else t.numer = rest;
          any = again = true;
          break search;
        }
      }
    }
  }
  return any;
}

const FOLD = {
  sin: (x) => (x === 0 ? 0 : null),
  cos: (x) => (x === 0 ? 1 : null),
  tan: (x) => (x === 0 ? 0 : null),
  arcsin: (x) => (x === 0 ? 0 : null),
  arctan: (x) => (x === 0 ? 0 : null),
  sinh: (x) => (x === 0 ? 0 : null),
  cosh: (x) => (x === 0 ? 1 : null),
  tanh: (x) => (x === 0 ? 0 : null),
  exp: (x) => (x === 0 ? 1 : null),
  ln: (x) => (x === 1 ? 0 : null),
  log: (x) => (x === 1 ? 0 : null),
  abs: (x) => Math.abs(x),
  sqrt: (x) => (x >= 0 && Number.isInteger(Math.sqrt(x)) ? Math.sqrt(x) : null),
  cbrt: (x) => (Number.isInteger(Math.cbrt(x)) ? Math.cbrt(x) : null),
};

export function simplify(n) {
  switch (n.type) {
    case 'num':
    case 'const':
    case 'var':
      return n;
    case 'neg':
    case 'bin': {
      if (n.type === 'bin' && n.op === '^') {
        const base = simplify(n.left);
        const exp = simplify(n.right);
        const b = numValue(base);
        const e = numValue(exp);
        if (e === 0) return ONE();
        if (e === 1) return base;
        if (b === 1) return ONE();
        if (b === 0 && e !== null && e > 0) return ZERO();
        if (b !== null && e !== null && Number.isInteger(e)) {
          const p = Math.pow(b, e);
          if (Number.isFinite(p) && rational(p)) return num(p);
        }
        // (u^a)^b = u^(ab) for integer a, b
        if (base.type === 'bin' && base.op === '^' && e !== null && Number.isInteger(e)) {
          const a = numValue(base.right);
          if (a !== null && Number.isInteger(a)) return simplify(bin('^', base.left, num(a * e)));
        }
        // e^(ln u) = u
        if (base.type === 'const' && base.name === 'e' && exp.type === 'fn' && exp.name === 'ln') return exp.arg;
        return bin('^', base, exp);
      }
      const inner = n.type === 'neg' ? neg(simplify(n.arg)) : bin(n.op, simplify(n.left), simplify(n.right));
      const v = numValue(inner);
      if (v !== null) return num(v);
      if (inner.type === 'bin' && (inner.op === '*' || inner.op === '/')) {
        const { coef, numer, denom } = productParts(inner);
        return buildProduct(coef, numer, denom);
      }
      const parts = sumParts(inner);
      return buildSum(pythagoras(parts) ? sumParts(buildSum(parts)) : parts);
    }
    case 'fn': {
      const out = { ...n, arg: simplify(n.arg) };
      if (n.base) out.base = simplify(n.base);
      if (n.index) out.index = simplify(n.index);
      const v = numValue(out.arg);
      if (v !== null && !n.base && !n.index && FOLD[n.name]) {
        const r = FOLD[n.name](v);
        if (r !== null) return num(r);
      }
      if (n.name === 'ln' && out.arg.type === 'const' && out.arg.name === 'e') return ONE();
      if (n.name === 'ln' && out.arg.type === 'fn' && out.arg.name === 'exp') return out.arg.arg;
      return out;
    }
    default:
      return n;
  }
}

// ---------------------------------------------------------------- derivatives

const sq = (u) => bin('^', u, num(2));

/** d/du of each function, as a node in u. */
const DF = {
  sin: (u) => call('cos', u),
  cos: (u) => neg(call('sin', u)),
  tan: (u) => sq(call('sec', u)),
  sec: (u) => bin('*', call('sec', u), call('tan', u)),
  csc: (u) => neg(bin('*', call('csc', u), call('cot', u))),
  cot: (u) => neg(sq(call('csc', u))),
  arcsin: (u) => bin('/', ONE(), call('sqrt', bin('-', ONE(), sq(u)))),
  arccos: (u) => neg(bin('/', ONE(), call('sqrt', bin('-', ONE(), sq(u))))),
  arctan: (u) => bin('/', ONE(), bin('+', ONE(), sq(u))),
  arcsec: (u) => bin('/', ONE(), bin('*', call('abs', u), call('sqrt', bin('-', sq(u), ONE())))),
  arccsc: (u) => neg(bin('/', ONE(), bin('*', call('abs', u), call('sqrt', bin('-', sq(u), ONE()))))),
  arccot: (u) => neg(bin('/', ONE(), bin('+', ONE(), sq(u)))),
  sinh: (u) => call('cosh', u),
  cosh: (u) => call('sinh', u),
  tanh: (u) => bin('/', ONE(), sq(call('cosh', u))),
  exp: (u) => call('exp', u),
  ln: (u) => bin('/', ONE(), u),
  sqrt: (u) => bin('/', ONE(), bin('*', num(2), call('sqrt', u))),
  cbrt: (u) => bin('/', ONE(), bin('*', num(3), sq(call('cbrt', u)))),
  abs: (u) => bin('/', u, call('abs', u)),
};

function d(n, v) {
  switch (n.type) {
    case 'num':
    case 'const':
      return ZERO();
    case 'var':
      return n.name === v ? ONE() : ZERO();
    case 'neg':
      return neg(d(n.arg, v));
    case 'bin': {
      const { op, left: a, right: b } = n;
      if (op === '+' || op === '-') return bin(op, d(a, v), d(b, v));
      if (op === '*') return bin('+', bin('*', d(a, v), b), bin('*', a, d(b, v)));
      if (op === '/') {
        if (!dependsOn(b, v)) return bin('/', d(a, v), b);
        return bin('/', bin('-', bin('*', d(a, v), b), bin('*', a, d(b, v))), sq(b));
      }
      // ^
      const aDep = dependsOn(a, v);
      const bDep = dependsOn(b, v);
      if (!aDep && !bDep) return ZERO();
      if (!bDep) return bin('*', bin('*', b, bin('^', a, bin('-', b, ONE()))), d(a, v));
      const lnA = a.type === 'const' && a.name === 'e' ? null : call('ln', a);
      if (!aDep) return bin('*', lnA ? bin('*', n, lnA) : n, d(b, v));
      // u^w (w' ln u + w u'/u)
      return bin('*', n, bin('+', bin('*', d(b, v), call('ln', a)), bin('/', bin('*', b, d(a, v)), a)));
    }
    case 'fn': {
      if (!dependsOn(n, v)) return ZERO();
      const u = n.arg;
      if (n.index) return d(bin('^', u, bin('/', ONE(), n.index)), v);
      if (n.base) return d(bin('/', call('ln', u), call('ln', n.base)), v);
      if (n.name === 'log') return bin('/', d(u, v), bin('*', u, call('ln', num(10))));
      return bin('*', DF[n.name](u), d(u, v));
    }
    default:
      throw new Error(`Unknown node ${n.type}`);
  }
}

/** ∂node/∂v, simplified. */
export function deriv(node, v) {
  return simplify(d(node, v));
}

// ---------------------------------------------------------------- substitution

export function subst(n, map) {
  if (n.type === 'var') return map[n.name] ?? n;
  const out = { ...n };
  for (const k of ['arg', 'left', 'right', 'base', 'index']) if (n[k]) out[k] = subst(n[k], map);
  return out;
}

// ---------------------------------------------------------------- evaluation

const FN = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  cot: (x) => Math.cos(x) / Math.sin(x),
  arcsin: Math.asin,
  arccos: Math.acos,
  arctan: Math.atan,
  arcsec: (x) => Math.acos(1 / x),
  arccsc: (x) => Math.asin(1 / x),
  arccot: (x) => Math.PI / 2 - Math.atan(x),
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log10,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
};

/** expr.js's power: real odd roots of negatives, (-8)^(1/3) = -2. */
function pow(a, b) {
  const r = Math.pow(a, b);
  if (Number.isNaN(r) && a < 0 && Number.isFinite(b)) {
    const q = 1 / b;
    if (Math.abs(q - Math.round(q)) < 1e-9 && Math.round(q) % 2 !== 0) return -Math.pow(-a, b);
  }
  return r;
}

function js(n, names) {
  switch (n.type) {
    case 'num':
      return `(${Number(n.value)})`;
    case 'const':
      return n.name === 'pi' ? '(3.141592653589793)' : '(2.718281828459045)';
    case 'var': {
      const i = names.indexOf(n.name);
      if (i < 0) throw new ExprError(`No value for ${n.name}.`);
      return `a${i}`;
    }
    case 'neg':
      return `(-${js(n.arg, names)})`;
    case 'bin': {
      const a = js(n.left, names);
      const b = js(n.right, names);
      return n.op === '^' ? `P(${a},${b})` : `(${a}${n.op}${b})`;
    }
    case 'fn': {
      if (!Object.hasOwn(FN, n.name)) throw new ExprError(`Unknown function ${n.name}.`);
      const a = js(n.arg, names);
      if (n.base) return `(Math.log(${a})/Math.log(${js(n.base, names)}))`;
      if (n.index) return `P(${a},1/${js(n.index, names)})`;
      return `F.${n.name}(${a})`;
    }
    default:
      throw new ExprError('Unknown expression.');
  }
}

/**
 * A fast evaluator for a parsed node: fn(node, ['x', 'y'])(1, 2). The generated code only contains numbers,
 * argument names, operators and calls into FN (every name is checked above), so it is as safe as evaluate().
 */
export function fn(node, vars = []) {
  const names = vars.map(canon);
  const args = names.map((_, i) => `a${i}`).join(',');
  const body = js(node, names);
  try {
    // eslint-disable-next-line no-new-func
    return new Function('F', 'P', `"use strict";return (${args})=>${body};`)(FN, pow);
  } catch {
    // a page with a strict Content-Security-Policy: walk the tree instead
    return (...a) => walkEval(node, Object.fromEntries(names.map((n, i) => [n, a[i]])));
  }
}

function walkEval(n, env) {
  switch (n.type) {
    case 'num':
      return n.value;
    case 'const':
      return n.name === 'pi' ? Math.PI : Math.E;
    case 'var':
      return env[n.name];
    case 'neg':
      return -walkEval(n.arg, env);
    case 'bin': {
      const a = walkEval(n.left, env);
      const b = walkEval(n.right, env);
      return n.op === '+' ? a + b : n.op === '-' ? a - b : n.op === '*' ? a * b : n.op === '/' ? a / b : pow(a, b);
    }
    case 'fn': {
      const x = walkEval(n.arg, env);
      if (n.base) return Math.log(x) / Math.log(walkEval(n.base, env));
      if (n.index) return pow(x, 1 / walkEval(n.index, env));
      return FN[n.name](x);
    }
    default:
      return NaN;
  }
}

// ---------------------------------------------------------------- reading input

const GREEK_PARAMS = new Set(['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'rho', 'phi', 'psi', 'chi', 'omega', 'sigma', 'tau']);

/** expr.js speaks to someone answering a problem; here the input is a field of a calculator. */
function reword(msg) {
  return msg
    .replace('This answer is a number, so it', 'This field is a number, so it')
    .replace(/The answer uses (.*), plus numbers/, 'Use $1, plus numbers')
    .replace('The answer can\u2019t', 'The expression can\u2019t')
    .replace("The answer can't", "The expression can't")
    .replace('Leave out "=": the answer is an expression.', 'Leave out "=": type just the expression.');
}

/**
 * Parses a calculator field. `vars` are the field's variables; any other single letter (or Greek name such as
 * alpha, omega) is taken as a parameter (returned in `params`, in order of first use) when `params` is true, so
 * "a sin(k x)" works with sliders for a and k. `reserved` names are never parameters (other fields' variables).
 * Throws ExprError with a message for the field.
 */
export function read(text, { vars = [], params = true, reserved = [] } = {}) {
  const found = [];
  for (let tries = 0; tries < 12; tries++) {
    try {
      const node = parse(text, { vars: [...vars, ...found] });
      return { node, params: found };
    } catch (err) {
      if (!(err instanceof ExprError)) throw err;
      const m = /I don't know "([A-Za-z]+)" here|can't contain "?([A-Za-z]+)"?\./.exec(err.message);
      const name = m && (m[1] ?? m[2]);
      if (params && name && (name.length === 1 || GREEK_PARAMS.has(name)) && name !== 'e' && !reserved.includes(name) && !found.includes(name)) {
        found.push(name);
        continue;
      }
      if (name && reserved.includes(name)) throw new ExprError(`"${name}" can't be used in this field.`);
      throw new ExprError(reword(err.message));
    }
  }
  throw new ExprError('Too many unknown letters.');
}

export const tex = (node) => toTex(node);
