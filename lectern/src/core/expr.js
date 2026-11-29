/**
 * A small, safe math-expression reader for typed answers (no eval): what learners type in a calculus course.
 *
 *   parse(text, { vars }) → node            throws ExprError with a learner-friendly message
 *   evaluate(node, env) → number             env: { x: 1, theta: 0.5 } (Greek variables spelled out)
 *   compile(text, vars) → f                  f(1, 2) positionally in `vars` order, or f({ x: 1, y: 2 })
 *   toTex(node) → TeX                        echoes how the input was read (explicit parentheses for function
 *                                            arguments, fractions as \frac)
 *   varsOf(node) → Set of variable names     canon(name) → the canonical spelling of a variable ('θ' → 'theta')
 *   isPlainNumber(text) → true for "3", "-3/4", "0.25" (what core/frac.js reads exactly)
 *
 * Accepted input
 *   numbers (3, 0.5, .5), declared variables (any names: x, y, t, theta, rho, phi, x1 …), constants pi π e,
 *   + - * / ^ (also ** and unicode − – · × ⋅ ÷), unary minus, parentheses ( ) [ ] { }, absolute value |x|,
 *   implicit multiplication: 2x, xy (when x and y are declared), 2pi, 3sin(x), (x+1)(x-1), x(y+1);
 *   functions sin cos tan sec csc cot arcsin arccos arctan (asin acos atan, sin^-1 x) sinh cosh tanh exp ln
 *   log (base 10; log_2 x) sqrt cbrt abs, applied with or without parentheses: sin x, sin 2x = sin(2x),
 *   sin^2 x = (sin x)^2, sin x cos x = sin(x)·cos(x); a root without parentheses takes one factor: √3π = √3·π,
 *   4√2 x = 4·√2·x (sqrt(…) for more);
 *   unicode √x ∛x π θ ρ φ … and superscripts x² x³ x⁻¹;
 *   LaTeX-ish: \frac{1}{2}, \dfrac, \sqrt{2}, \sqrt[3]{x}, x^{2}, \cdot, \times, \left( \right), \pi, \theta,
 *   \sin, \ln, \operatorname{sec}, \, spacing.
 *
 * Precedence (loosest first): + −  ·  ×/÷ and implicit products (left to right: 1/2x = (1/2)x)  ·  unary minus
 * (−x^2 = −(x^2))  ·  ^ (right associative: 2^3^2 = 2^9; e^2x = e²·x, x^2y = x²·y).
 *
 * Node shapes: { type: 'num', value, text } · { type: 'const', name: 'pi'|'e' } · { type: 'var', name }
 *   · { type: 'neg', arg } · { type: 'bin', op: '+'|'-'|'*'|'/'|'^', left, right, implicit? }
 *   · { type: 'fn', name, arg, base? (log) | index? (root) }.
 */

export class ExprError extends Error {}

const FUNCS = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'arcsin', 'arccos', 'arctan', 'arcsec', 'arccsc', 'arccot', 'sinh', 'cosh', 'tanh', 'exp', 'ln', 'log', 'sqrt', 'cbrt', 'abs']);
const ALIASES = { asin: 'arcsin', acos: 'arccos', atan: 'arctan', sen: 'sin', tg: 'tan', cosec: 'csc', arcsinh: 'arcsinh', root: 'sqrt' };
const INVERSE = { sin: 'arcsin', cos: 'arccos', tan: 'arctan', sec: 'arcsec', csc: 'arccsc', cot: 'arccot' };
const CONSTS = new Set(['pi', 'e']);
const GREEK = {
  α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ϵ: 'epsilon', ζ: 'zeta', η: 'eta', θ: 'theta', ϑ: 'theta', ι: 'iota', κ: 'kappa',
  λ: 'lambda', μ: 'mu', ν: 'nu', ξ: 'xi', ρ: 'rho', σ: 'sigma', τ: 'tau', υ: 'upsilon', φ: 'phi', ϕ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega',
  Δ: 'Delta', Φ: 'Phi', Ψ: 'Psi', Ω: 'Omega', Θ: 'Theta', Λ: 'Lambda', Σ: 'Sigma',
};
const GREEK_NAMES = new Set(Object.values(GREEK));
const SUPER = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
/** LaTeX commands read as plain text; anything else unknown is an error. */
const TEX_WORDS = { cdot: '*', times: '*', div: '/', ast: '*', left: '', right: '', big: '', Big: '', bigl: '', bigr: '', quad: ' ', qquad: ' ', mathrm: '', mathit: '', displaystyle: '', textstyle: '' };

/** The canonical spelling of a variable name: 'θ' / '\theta' → 'theta'. */
export const canon = (name) => {
  const s = String(name).trim().replace(/^\\/, '');
  return GREEK[s] ?? s;
};

const PLAIN = /^\s*[+\-\u2212]?(\d+(\.\d*)?|\.\d+)(\s*\/\s*[+\-\u2212]?\d+)?\s*$/;
/** True for what core/frac.js reads exactly: integers, decimals, a/b. */
export const isPlainNumber = (text) => PLAIN.test(String(text ?? ''));

// ---------------------------------------------------------------- tokens

function prep(text) {
  let s = String(text ?? '');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => `^(${[...m].map((c) => SUPER[c]).join('')})`);
  s = s
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[·⋅×∙∗]/g, '*')
    .replace(/÷/g, '/')
    .replace(/\*\*/g, '^')
    .replace(/√/g, ' sqrt ')
    .replace(/∛/g, ' cbrt ')
    .replace(/π/g, ' pi ')
    .replace(/[⟨⟩]/g, (c) => (c === '⟨' ? '(' : ')'))
    .replace(/\\[,;:! ]/g, ' ')
    .replace(/\\\{/g, '{')
    .replace(/\\\}/g, '}')
    .replace(/\\operatorname\s*\{\s*([A-Za-z]+)\s*\}/g, ' \\$1 ')
    .replace(/\\(?:mathrm|text)\s*\{\s*([A-Za-z]+)\s*\}/g, ' $1 ');
  for (const [g, name] of Object.entries(GREEK)) s = s.split(g).join(` ${name} `);
  return s;
}

/** Splits a run of letters into known names (longest match first). */
function splitWord(word, known, vars) {
  const out = [];
  let i = 0;
  while (i < word.length) {
    let hit = null;
    for (let j = word.length; j > i; j--) {
      const w = word.slice(i, j);
      if (known.has(w)) {
        hit = w;
        break;
      }
    }
    if (!hit) {
      // no known name starts here: report the letter
      const c = word[i];
      throw new ExprError(unknownMsg(c, vars));
    }
    out.push(hit);
    i += hit.length;
  }
  return out;
}

function unknownMsg(name, vars) {
  if (!vars.length) return `This answer is a number, so it can't contain "${name}".`;
  const list = vars.length === 1 ? vars[0] : `${vars.slice(0, -1).join(', ')} and ${vars.at(-1)}`;
  const hint = vars.some((v) => v.toLowerCase() === String(name).toLowerCase() && v !== name) ? ' (letters are case-sensitive)' : '';
  return `I don't know "${name}" here${hint}. The answer uses ${list}, plus numbers, pi, e and functions like sin or sqrt.`;
}

function tokenize(text, vars) {
  const s = prep(text);
  const known = new Set([...FUNCS, ...Object.keys(ALIASES), ...CONSTS, ...GREEK_NAMES, ...vars]);
  // declared variables override the constant e and Greek names; functions always win
  const toks = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i));
      if (!m) throw new ExprError('A lone "." is not a number.');
      toks.push({ t: 'num', v: m[1] });
      i += m[1].length;
      continue;
    }
    if (c === '\\') {
      const m = /^\\([A-Za-z]+)/.exec(s.slice(i));
      if (!m) throw new ExprError(`I can't read "${s.slice(i, i + 2)}".`);
      i += m[0].length;
      const w = m[1];
      if (w in TEX_WORDS) {
        const r = TEX_WORDS[w];
        if (r === '*' || r === '/') toks.push({ t: 'op', v: r });
        continue;
      }
      if (w === 'frac' || w === 'dfrac' || w === 'tfrac') toks.push({ t: 'frac' });
      else if (w === 'sqrt') toks.push({ t: 'name', v: 'sqrt', tex: true });
      else if (FUNCS.has(w) || w in ALIASES || CONSTS.has(w) || GREEK_NAMES.has(w) || vars.includes(w)) toks.push({ t: 'name', v: ALIASES[w] ?? w });
      else throw new ExprError(`I don't know the command "\\${w}".`);
      continue;
    }
    if (/[A-Za-z]/.test(c)) {
      const m = /^[A-Za-z]+(\d+)?/.exec(s.slice(i));
      let word = m[0];
      // a declared variable with digits ("x1") is one name; otherwise digits are a number after the letters
      if (m[1] && !vars.includes(word)) word = word.slice(0, -m[1].length);
      if (vars.includes(word)) toks.push({ t: 'name', v: word });
      else for (const w of splitWord(word, known, vars)) toks.push({ t: 'name', v: ALIASES[w] ?? w });
      i += word.length;
      continue;
    }
    if ('+-*/^'.includes(c)) {
      toks.push({ t: 'op', v: c });
      i++;
      continue;
    }
    if ('([{'.includes(c)) {
      toks.push({ t: 'open', v: c });
      i++;
      continue;
    }
    if (')]}'.includes(c)) {
      toks.push({ t: 'close', v: c });
      i++;
      continue;
    }
    if (c === '|' || c === '_' || c === '=' || c === ',' || c === '!') {
      toks.push({ t: c });
      i++;
      continue;
    }
    throw new ExprError(`I can't read "${c}".`);
  }
  return toks;
}

// ---------------------------------------------------------------- parser

const CLOSE = { '(': ')', '[': ']', '{': '}' };
const num = (value, text = String(value)) => ({ type: 'num', value, text });
const bin = (op, left, right, implicit = false) => ({ type: 'bin', op, left, right, ...(implicit ? { implicit: true } : {}) });

/**
 * Parses `text`. opts.vars: the variable names the answer may use (canonical or Greek letters). Throws ExprError
 * with a message meant for the learner.
 */
export function parse(text, { vars = [] } = {}) {
  vars = vars.map(canon);
  if (String(text ?? '').trim() === '') throw new ExprError('Type an expression.');
  const toks = tokenize(text, vars);
  let pos = 0;
  let absDepth = 0;
  const peek = () => toks[pos];
  const next = () => toks[pos++];
  const isOp = (tok, v) => tok?.t === 'op' && tok.v === v;
  const isFunc = (tok) => tok?.t === 'name' && FUNCS.has(tok.v);
  const startsAtom = (tok) => !!tok && (tok.t === 'num' || tok.t === 'name' || tok.t === 'open' || tok.t === 'frac' || (tok.t === '|' && absDepth === 0));

  const describe = (tok) => (!tok ? 'the end' : tok.t === 'op' || tok.t === 'open' || tok.t === 'close' ? `"${tok.v}"` : tok.t === 'num' || tok.t === 'name' ? `"${tok.v}"` : `"${tok.t}"`);

  function sum() {
    let left = product();
    while (isOp(peek(), '+') || isOp(peek(), '-')) {
      const op = next().v;
      if (!peek() || peek().t === 'close' || peek().t === '|') throw new ExprError(`Something is missing after "${op}".`);
      left = bin(op, left, product());
    }
    return left;
  }

  function product() {
    let left = unary();
    for (;;) {
      const tok = peek();
      if (isOp(tok, '*') || isOp(tok, '/')) {
        next();
        if (!peek() || peek().t === 'close') throw new ExprError(`Something is missing after "${tok.v === '*' ? '×' : '/'}".`);
        left = bin(tok.v, left, unary());
      } else if (startsAtom(tok)) {
        left = bin('*', left, power(), true);
      } else return left;
    }
  }

  function unary() {
    if (isOp(peek(), '-')) {
      next();
      if (!peek()) throw new ExprError('Something is missing after "-".');
      return { type: 'neg', arg: unary() };
    }
    if (isOp(peek(), '+')) {
      next();
      return unary();
    }
    return power();
  }

  function exponent() {
    if (isOp(peek(), '-')) {
      next();
      return { type: 'neg', arg: exponent() };
    }
    if (isOp(peek(), '+')) {
      next();
      return exponent();
    }
    if (!startsAtom(peek())) throw new ExprError('Something is missing after "^".');
    return power();
  }

  function power() {
    const base = atom();
    if (isOp(peek(), '^')) {
      next();
      return bin('^', base, exponent());
    }
    return base;
  }

  function group() {
    const open = next();
    const inner = sum();
    const close = peek();
    if (!close || close.t !== 'close') {
      if (close?.t === ',') throw new ExprError('A comma is not allowed here.');
      if (close?.t === '=') throw new ExprError('Leave out "=": the answer is an expression.');
      if (!close) throw new ExprError(`A "${open.v}" is never closed.`);
      throw new ExprError(`I didn't expect ${describe(close)} here.`);
    }
    if (close.v !== CLOSE[open.v]) throw new ExprError(`"${open.v}" is closed by "${close.v}".`);
    next();
    return inner;
  }

  function atom() {
    const tok = peek();
    if (!tok) throw new ExprError('Something is missing at the end.');
    if (tok.t === 'num') {
      next();
      return num(Number(tok.v), tok.v);
    }
    if (tok.t === 'open') return group();
    if (tok.t === '|') {
      next();
      absDepth++;
      const inner = sum();
      absDepth--;
      if (peek()?.t !== '|') throw new ExprError('An absolute value bar "|" is never closed.');
      next();
      return { type: 'fn', name: 'abs', arg: inner };
    }
    if (tok.t === 'frac') {
      next();
      const a = fracArg();
      const b = fracArg();
      return bin('/', a, b);
    }
    if (tok.t === 'name') {
      const name = tok.v;
      if (vars.includes(name)) {
        next();
        return { type: 'var', name };
      }
      if (FUNCS.has(name)) return func();
      if (CONSTS.has(name)) {
        next();
        return { type: 'const', name };
      }
      throw new ExprError(GREEK_NAMES.has(name) ? (vars.length ? unknownMsg(name, vars) : `This answer is a number, so it can't contain ${name}.`) : unknownMsg(name, vars));
    }
    if (tok.t === 'close') throw new ExprError(pos === 0 ? `The answer can't start with "${tok.v}".` : `There is an extra "${tok.v}".`);
    if (tok.t === 'op') throw new ExprError(pos === 0 ? `The answer can't start with "${tok.v}".` : `Two operations in a row: "${toks[pos - 1].v ?? ''}${tok.v}".`);
    if (tok.t === '=') throw new ExprError('Leave out "=": the answer is an expression.');
    if (tok.t === ',') throw new ExprError('A comma is not allowed here.');
    if (tok.t === '|') throw new ExprError('Put the absolute value in parentheses, like 2(|x|).');
    throw new ExprError(`I didn't expect ${describe(tok)} here.`);
  }

  /** \frac{a}{b} arguments; \frac12 reads digit by digit, as in TeX. */
  function fracArg() {
    const tok = peek();
    if (!tok) throw new ExprError('\\frac needs two parts, like \\frac{1}{2}.');
    if (tok.t === 'num' && /^\d{2,}$/.test(tok.v)) {
      const first = tok.v[0];
      tok.v = tok.v.slice(1);
      return num(Number(first), first);
    }
    if (tok.t === 'open') return group();
    return atom();
  }

  function func() {
    const tok = next();
    let name = tok.v;
    let post = null; // a power applied to the result: sin^2 x
    let base = null;
    let index = null;
    if (name === 'sqrt' && peek()?.t === 'open' && peek().v === '[') {
      // \sqrt[3]{x}
      index = group();
    }
    if (name === 'log' && peek()?.t === '_') {
      next();
      base = peek()?.t === 'open' ? group() : atom();
    }
    if (isOp(peek(), '^')) {
      next();
      let e;
      if (isOp(peek(), '-')) {
        next();
        e = { type: 'neg', arg: atom() };
      } else e = atom();
      if (e.type === 'neg' && e.arg.type === 'num' && e.arg.value === 1 && INVERSE[name]) name = INVERSE[name];
      else post = e;
    }
    let arg;
    const t = peek();
    if (t?.t === 'open') arg = group();
    else if (t && (t.t === 'num' || t.t === 'name' || t.t === 'frac' || t.t === '|' || isOp(t, '-'))) arg = name === 'sqrt' || name === 'cbrt' ? exponent() : bareArg();
    else throw new ExprError(`"${tok.v}" needs an argument, like ${tok.v}(x).`);
    let node = { type: 'fn', name, arg };
    if (base) node.base = base;
    if (index) node.index = index;
    if (post) node = bin('^', node, post);
    return node;
  }

  /** A function argument without parentheses: sin 2x, sin x^2, ln 2; stops at the next function and at + −. */
  function bareArg() {
    if (isOp(peek(), '-')) {
      next();
      return { type: 'neg', arg: bareArg() };
    }
    let left = power();
    while (peek() && (peek().t === 'num' || (peek().t === 'name' && !isFunc(peek())))) left = bin('*', left, power(), true);
    return left;
  }

  const tree = sum();
  if (pos < toks.length) {
    const tok = toks[pos];
    if (tok.t === '=') throw new ExprError('Leave out "=": the answer is an expression.');
    if (tok.t === ',') throw new ExprError('A comma is not allowed here.');
    if (tok.t === 'close') throw new ExprError(`There is an extra "${tok.v}".`);
    throw new ExprError(`I didn't expect ${describe(tok)} here.`);
  }
  return tree;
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

function pow(a, b) {
  const r = Math.pow(a, b);
  if (Number.isNaN(r) && a < 0 && Number.isFinite(b)) {
    // real odd roots of negatives: (-8)^(1/3) = -2
    const q = 1 / b;
    if (Math.abs(q - Math.round(q)) < 1e-9 && Math.round(q) % 2 !== 0) return -Math.pow(-a, b);
  }
  return r;
}

/** Evaluates a parsed node. env maps canonical variable names to numbers. */
export function evaluate(node, env = {}) {
  switch (node.type) {
    case 'num':
      return node.value;
    case 'const':
      return node.name === 'pi' ? Math.PI : Math.E;
    case 'var': {
      const v = env[node.name];
      if (typeof v !== 'number') throw new Error(`No value for ${node.name}`);
      return v;
    }
    case 'neg':
      return -evaluate(node.arg, env);
    case 'bin': {
      const a = evaluate(node.left, env);
      const b = evaluate(node.right, env);
      switch (node.op) {
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return a / b;
        default:
          return pow(a, b);
      }
    }
    case 'fn': {
      const x = evaluate(node.arg, env);
      if (node.base) return Math.log(x) / Math.log(evaluate(node.base, env));
      if (node.index) return pow(x, 1 / evaluate(node.index, env));
      return FN[node.name](x);
    }
    default:
      throw new Error(`Unknown node ${node.type}`);
  }
}

/** The variable names a node uses. */
export function varsOf(node, out = new Set()) {
  if (node.type === 'var') out.add(node.name);
  for (const k of ['arg', 'left', 'right', 'base', 'index']) if (node[k]) varsOf(node[k], out);
  return out;
}

/**
 * compile('x^2 y', ['x', 'y']) → f with f(2, 3) = 12 and f({ x: 2, y: 3 }) = 12. Throws ExprError on bad input.
 */
export function compile(text, vars = []) {
  const names = vars.map(canon);
  const node = parse(text, { vars: names });
  return (...args) => {
    const env = {};
    if (args.length === 1 && args[0] !== null && typeof args[0] === 'object') {
      const given = args[0];
      for (const [k, v] of Object.entries(given)) env[canon(k)] = v;
    } else names.forEach((n, i) => (env[n] = args[i]));
    return evaluate(node, env);
  };
}

// ---------------------------------------------------------------- TeX

const TEX_FN = { arcsec: '\\operatorname{arcsec}', arccsc: '\\operatorname{arccsc}', arccot: '\\operatorname{arccot}' };
const TRIG = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot', 'sinh', 'cosh', 'tanh']);
const paren = (s) => `\\left(${s}\\right)`;
const varTex = (name) => (GREEK_NAMES.has(name) ? `\\${name}` : name.length === 1 ? name : /^[A-Za-z]\d+$/.test(name) ? `${name[0]}_{${name.slice(1)}}` : `\\mathit{${name}}`);

/** The leftmost leaf of a node (decides whether a product needs a visible dot). */
function leftmost(node) {
  if (node.type === 'bin' && node.op !== '/') return leftmost(node.left);
  return node;
}

function tex(node) {
  switch (node.type) {
    case 'num':
      return { s: node.text || String(node.value), p: 5 };
    case 'const':
      return { s: node.name === 'pi' ? '\\pi' : 'e', p: 5 };
    case 'var':
      return { s: varTex(node.name), p: 5 };
    case 'neg': {
      const a = tex(node.arg);
      return { s: `-${a.p >= 2 ? a.s : paren(a.s)}`, p: 1.5 };
    }
    case 'fn': {
      const a = tex(node.arg).s;
      if (node.name === 'sqrt') return { s: node.index ? `\\sqrt[${tex(node.index).s}]{${a}}` : `\\sqrt{${a}}`, p: 5 };
      if (node.name === 'cbrt') return { s: `\\sqrt[3]{${a}}`, p: 5 };
      if (node.name === 'abs') return { s: `\\left|${a}\\right|`, p: 5 };
      const head = TEX_FN[node.name] ?? `\\${node.name}`;
      const sub = node.base ? `_{${tex(node.base).s}}` : '';
      return { s: `${head}${sub}${argTex(node.arg)}`, p: 5 };
    }
    case 'bin': {
      const L = tex(node.left);
      const R = tex(node.right);
      switch (node.op) {
        case '+':
          return { s: `${L.s} + ${R.p > 1.5 ? R.s : paren(R.s)}`, p: 1 };
        case '-':
          return { s: `${L.s} - ${R.p > 1.5 ? R.s : paren(R.s)}`, p: 1 };
        case '/':
          return { s: `\\frac{${L.s}}{${R.s}}`, p: 3 };
        case '*': {
          const l = L.p >= 1.5 ? L.s : paren(L.s);
          const r = R.p >= 2 ? R.s : paren(R.s);
          const rl = leftmost(node.right);
          // "\sin x \cdot y", never "\sin x y" (it would read as sin(xy))
          const dot = R.p >= 2 && (rl.type === 'num' || bareFn(rightmost(node.left)) || (node.right.type === 'bin' && node.right.op === '/') || (node.left.type === 'bin' && node.left.op === '/' && rl.type === 'num'));
          const sep = dot ? ' \\cdot ' : node.left.type === 'var' && node.right.type === 'var' && (node.left.name.length > 1 || node.right.name.length > 1) ? '\\,' : ' ';
          return { s: `${l}${sep}${r}`.replace(/ +/g, ' '), p: 2 };
        }
        default: {
          const e = R.s;
          if (node.left.type === 'fn' && TRIG.has(node.left.name)) {
            // sin^{2} x, sin^{2}(x + 1)
            return { s: `\\${node.left.name}^{${e}}${argTex(node.left.arg)}`, p: 4 };
          }
          const b = L.p >= 5 && !(node.left.type === 'fn' && node.left.name === 'sqrt') ? L.s : paren(L.s);
          return { s: `${b}^{${e}}`, p: 4 };
        }
      }
    }
    default:
      return { s: '?', p: 5 };
  }
}

const ATOM_ARG = new Set(['num', 'var', 'const']);
/** A function argument: bare when it is one number, variable or constant (\cos 1, \sin \theta), else (…). */
const argTex = (arg) => (ATOM_ARG.has(arg.type) ? ` ${tex(arg).s}` : paren(tex(arg).s));
const bareFn = (node) => node.type === 'fn' && !['sqrt', 'cbrt', 'abs'].includes(node.name) && ATOM_ARG.has(node.arg.type);
const rightmost = (node) => (node.type === 'bin' && node.op === '*' ? rightmost(node.right) : node);

/** TeX of a parsed node, showing how the input was read. */
export function toTex(node) {
  return tex(node).s;
}
