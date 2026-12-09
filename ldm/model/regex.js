/**
 * Regular expressions for the ldm automata unit (pure, no DOM). Tests: ldm/tests/regex.test.js.
 *
 * Syntax (text): symbols are single characters other than the operators; ∅ (or 'empty'), λ (or ε) for the empty
 * string; union written ∪ or | (both accepted, shown as ∪); concatenation by juxtaposition; postfix * and +;
 * parentheses. Precedence: * and + bind tightest, then concatenation, then union.
 *
 * AST nodes: { t: 'empty' } | { t: 'lambda' } | { t: 'sym', c } | { t: 'cat', a, b } | { t: 'union', a, b }
 *            | { t: 'star', a } | { t: 'plus', a }          (A+ means AA*)
 *
 *   parse(text) → AST                       throws on bad input
 *   show(ast) → text with minimal parentheses ('∪' for union, 'λ' for the empty string)
 *   tex(ast) → TeX (\cup, \lambda, \varnothing, ^{*}, ^{+})
 *   matches(ast, x) → bool                  membership of string x in L(ast)
 *   lang(ast, alphabet, n) → strings of length ≤ n in L(ast), shortest first
 *   nullable(ast) → λ ∈ L(ast)
 *   symbols(ast) → the symbols that occur
 */

const OPS = new Set(['(', ')', '*', '+', '|', '∪', ' ']);

export function parse(text) {
  const src = String(text).replace(/\s+/g, '').replace(/empty/g, '∅').replace(/ε/g, 'λ');
  let i = 0;
  const peek = () => src[i];
  const fail = (m) => {
    throw new Error(`regex: ${m} at ${i} in "${text}"`);
  };
  function union() {
    let a = cat();
    while (peek() === '|' || peek() === '∪') {
      i++;
      a = { t: 'union', a, b: cat() };
    }
    return a;
  }
  function cat() {
    let a = null;
    while (i < src.length && peek() !== ')' && peek() !== '|' && peek() !== '∪') {
      const b = post();
      a = a ? { t: 'cat', a, b } : b;
    }
    if (!a) fail('empty operand');
    return a;
  }
  function post() {
    let a = atom();
    while (peek() === '*' || peek() === '+') a = { t: src[i++] === '*' ? 'star' : 'plus', a };
    return a;
  }
  function atom() {
    const c = peek();
    if (c === undefined) fail('unexpected end');
    if (c === '(') {
      i++;
      const a = union();
      if (peek() !== ')') fail('missing )');
      i++;
      return a;
    }
    if (OPS.has(c)) fail(`unexpected ${c}`);
    i++;
    if (c === '∅') return { t: 'empty' };
    if (c === 'λ') return { t: 'lambda' };
    return { t: 'sym', c };
  }
  const ast = union();
  if (i !== src.length) fail('trailing input');
  return ast;
}

const PREC = { union: 1, cat: 2, star: 3, plus: 3, sym: 4, lambda: 4, empty: 4 };

function render(ast, R, parent = 0) {
  const p = PREC[ast.t];
  let s;
  switch (ast.t) {
    case 'empty': s = R.empty; break;
    case 'lambda': s = R.lambda; break;
    case 'sym': s = ast.c; break;
    case 'cat': s = render(ast.a, R, 2) + render(ast.b, R, 2.5); break;
    case 'union': s = render(ast.a, R, 1) + R.union + render(ast.b, R, 1.5); break;
    case 'star': s = render(ast.a, R, 3.5) + R.star; break;
    case 'plus': s = render(ast.a, R, 3.5) + R.plus; break;
  }
  return p < parent ? R.open + s + R.close : s;
}

const TEXT = { empty: '∅', lambda: 'λ', union: ' ∪ ', star: '*', plus: '+', open: '(', close: ')' };
const TEX = { empty: '\\varnothing', lambda: '\\lambda', union: ' \\cup ', star: '^{*}', plus: '^{+}', open: '(', close: ')' };

export const show = (ast) => render(ast, TEXT);
export const tex = (ast) => render(ast, TEX);

export function nullable(ast) {
  switch (ast.t) {
    case 'empty': case 'sym': return false;
    case 'lambda': case 'star': return true;
    case 'plus': return nullable(ast.a);
    case 'cat': return nullable(ast.a) && nullable(ast.b);
    case 'union': return nullable(ast.a) || nullable(ast.b);
  }
}

/** Set of end positions j such that x[i..j) ∈ L(ast). */
function ends(ast, x, i) {
  switch (ast.t) {
    case 'empty': return new Set();
    case 'lambda': return new Set([i]);
    case 'sym': return new Set(x[i] === ast.c ? [i + 1] : []);
    case 'union': return new Set([...ends(ast.a, x, i), ...ends(ast.b, x, i)]);
    case 'cat': {
      const out = new Set();
      for (const j of ends(ast.a, x, i)) for (const k of ends(ast.b, x, j)) out.add(k);
      return out;
    }
    case 'star':
    case 'plus': {
      const out = new Set(ast.t === 'star' ? [i] : []);
      let frontier = ast.t === 'star' ? [i] : [...ends(ast.a, x, i)];
      for (const j of frontier) out.add(j);
      while (frontier.length) {
        const next = [];
        for (const j of frontier) for (const k of ends(ast.a, x, j)) if (!out.has(k)) (out.add(k), next.push(k));
        frontier = next;
      }
      return out;
    }
  }
}

export const matches = (ast, x) => ends(ast, x, 0).has(x.length);

export function lang(ast, alphabet, n) {
  const out = [];
  let layer = [''];
  for (let k = 0; k <= n; k++) {
    for (const w of layer) if (matches(ast, w)) out.push(w);
    layer = layer.flatMap((w) => alphabet.map((a) => w + a));
  }
  return out;
}

export function symbols(ast) {
  const out = new Set();
  const walk = (a) => (a.t === 'sym' ? out.add(a.c) : (a.a && walk(a.a), a.b && walk(a.b)));
  walk(ast);
  return [...out].sort();
}
