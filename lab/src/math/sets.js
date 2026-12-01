/**
 * Set algebra over up to three sets A, B, C for Venn diagrams: a forgiving parser for set expressions, evaluation to
 * the Venn regions an expression covers, TeX, the shortest equivalent expression, and evaluation on finite sets.
 *
 * Regions: a region is the membership pattern `bits` (bit i set = inside set i; A = bit 0, B = bit 1, C = bit 2), so
 * n sets have 2^n regions. An expression evaluates to a region mask: bit `bits` of the mask is set when that region
 * lies in the expression's set.
 *
 *   parseSet(src)               → AST  (throws SetError)
 *   setsUsed(ast)               → number of sets needed (index of the highest set used + 1)
 *   regionMask(ast, n)          → mask over the 2^n regions
 *   contains(ast, bits)         → whether region `bits` lies in the set
 *   setTex(ast), regionTex(bits, n), regionCode(bits, n), regionOrder(n)
 *   simplest(mask, n)           → shortest AST with that mask (∪ ∩ − △ and complement)
 *   subexpressions(ast)         → the compound parts, innermost first (for a membership table)
 *   parseElements(src)          → [element strings] ('1, 2, 3', '{a, b}', '1..10')
 *   evalElements(ast, sets, U)  → the members of the expression's set for finite A, B, C inside U
 */

export class SetError extends Error {}

export const NAMES = ['A', 'B', 'C'];
const OPS = {
  union: { tex: '\\cup', prec: 1 },
  minus: { tex: '\\setminus', prec: 1 },
  sym: { tex: '\\mathbin{\\triangle}', prec: 1 },
  inter: { tex: '\\cap', prec: 2 },
};
const SYMBOL = { union: '∪', inter: '∩', minus: '−', sym: '△' };

// ---------------------------------------------------------------- tokens

const WORDS = {
  or: 'union', cup: 'union', union: 'union',
  and: 'inter', cap: 'inter', inter: 'inter', intersect: 'inter', intersection: 'inter',
  minus: 'minus', without: 'minus', setminus: 'minus', diff: 'minus', less: 'minus',
  xor: 'sym', delta: 'sym', symdiff: 'sym',
  not: 'not', complement: 'not',
  empty: 'empty', emptyset: 'empty', none: 'empty', varnothing: 'empty',
};
const COMMANDS = {
  cup: 'union', vee: 'union', lor: 'union',
  cap: 'inter', wedge: 'inter', land: 'inter', cdot: 'inter',
  setminus: 'minus', backslash: 'minus', smallsetminus: 'minus',
  triangle: 'sym', bigtriangleup: 'sym', Delta: 'sym', ominus: 'sym', oplus: 'sym', triangledown: 'sym',
  emptyset: 'empty', varnothing: 'empty', lnot: 'not', neg: 'not', complement: 'comp',
};
const CHARS = {
  '∪': 'union', '|': 'union', '+': 'union', '∨': 'union',
  '∩': 'inter', '&': 'inter', '*': 'inter', '·': 'inter', '⋅': 'inter', '∧': 'inter',
  '−': 'minus', '-': 'minus', '–': 'minus', '∖': 'minus', '\\': 'minus', '/': 'minus',
  'Δ': 'sym', '∆': 'sym', '△': 'sym', '⊕': 'sym', '⊖': 'sym',
  "'": 'comp', '′': 'comp', '’': 'comp', 'ᶜ': 'comp', '∁': 'not',
  '~': 'not', '¬': 'not', '!': 'not',
  '∅': 'empty', 'Ø': 'empty', 'ø': 'empty', '⌀': 'empty', '0': 'empty', '1': 'U',
  '(': 'lp', '[': 'lp', ')': 'rp', ']': 'rp',
};
const BINARY = new Set(['union', 'inter', 'minus', 'sym']);

function tokenize(src) {
  const s = String(src);
  const out = [];
  const braces = []; // open braces: 'group' (after \overline / \bar, acts as a bracket) or 'skip' (\mathbin{…} etc.)
  const push = (t, at, extra) => out.push({ t, at, ...extra });
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (c === '^') {
      const rest = s.slice(i + 1);
      const m = /^\s*(?:c|\{\s*c\s*\}|\{\s*\\complement\s*\}|\\complement)/.exec(rest);
      if (m) {
        push('comp', i);
        i += 1 + m[0].length;
      } else {
        push('sym', i);
        i++;
      }
      continue;
    }
    if (c === '{') {
      const m = /^\{\s*\}/.exec(s.slice(i));
      if (m) {
        push('empty', i);
        i += m[0].length;
        continue;
      }
      if (out.at(-1)?.group) {
        braces.push('group');
        push('lp', i);
        i++;
        continue;
      }
      throw new SetError(`Braces only make the empty set {} here; use ( ) to group.`);
    }
    if (c === '}') {
      if (!braces.length) throw new SetError('This } has no matching {.');
      if (braces.pop() === 'skip') {
        i++;
        continue;
      }
      push('rp', i);
      i++;
      continue;
    }
    if (c === '\\' && s[i + 1] === '{') {
      const m = /^\\\{\s*\\\}/.exec(s.slice(i));
      if (!m) throw new SetError('Only the empty set \\{\\} can be written with braces here.');
      push('empty', i);
      i += m[0].length;
      continue;
    }
    if (c === '\\' && /[A-Za-z]/.test(s[i + 1] ?? '')) {
      const name = /^[A-Za-z]+/.exec(s.slice(i + 1))[0];
      const after = i + 1 + name.length;
      if (name === 'left' || name === 'right') {
        i = after;
        continue;
      }
      if (name === 'mathbin' || name === 'mathrm' || name === 'text' || name === 'operatorname') {
        i = after;
        const m = /^\s*\{/.exec(s.slice(i));
        if (m) {
          braces.push('skip');
          i += m[0].length;
        }
        continue;
      }
      if (name === 'overline' || name === 'bar') {
        push('not', i, { group: true });
        i = after;
        continue;
      }
      if (name === 'mathcal' || name === 'mathbb') {
        const m = /^\s*\{?\s*U\s*\}?/.exec(s.slice(after));
        if (!m) throw new SetError(`\\${name} only makes the universe U here.`);
        push('U', i);
        i = after + m[0].length;
        continue;
      }
      if (COMMANDS[name]) {
        push(COMMANDS[name], i);
        i = after;
        continue;
      }
      // a backslash before a set name is set difference: A\B
      push('minus', i);
      i++;
      continue;
    }
    if (c === '\\' && /[,;:!]/.test(s[i + 1] ?? '')) {
      i += 2;
      continue;
    }
    if (/[A-Z]/.test(c)) {
      if (c === 'U') push('U', i);
      else if (NAMES.includes(c)) push('set', i, { i: NAMES.indexOf(c) });
      else throw new SetError(`Only the sets A, B, C and the universe U can be used (found ${c}).`);
      i++;
      continue;
    }
    if (/[a-z]/.test(c)) {
      const word = /^[a-z]+/.exec(s.slice(i))[0];
      if (WORDS[word]) push(WORDS[word], i);
      else if (/^[unabc]+$/.test(word)) {
        // u and n are the letter forms of ∪ and ∩; a, b, c stand for the sets ("aub", "a n b")
        [...word].forEach((ch, k) => (ch === 'u' ? push('union', i + k) : ch === 'n' ? push('inter', i + k) : push('set', i + k, { i: 'abc'.indexOf(ch) })));
      } else throw new SetError(`Unknown word "${word}". Write ∪ as u, | or "or"; ∩ as n, & or "and".`);
      i += word.length;
      continue;
    }
    if (CHARS[c]) {
      push(CHARS[c], i);
      i++;
      continue;
    }
    throw new SetError(`Unexpected "${c}".`);
  }
  if (braces.length) throw new SetError('A { is never closed.');
  return out;
}

// ---------------------------------------------------------------- parser

/**
 * Grammar (lowest precedence first): ∪, −, △ (left to right) < ∩ (also by juxtaposition, AB = A ∩ B) < prefix
 * complement (~A, ¬A, \overline{A}) < postfix complement (A', A^c, Aᶜ).
 */
export function parseSet(src) {
  const toks = tokenize(src);
  if (!toks.length) throw new SetError('Type a set expression, like (A u B)\'.');
  let k = 0;
  const peek = () => toks[k]?.t;
  const startsOperand = (t) => t === 'set' || t === 'U' || t === 'empty' || t === 'lp' || t === 'not';
  const describe = (t) => (t === undefined ? 'the end' : BINARY.has(t) ? SYMBOL[t] : t === 'rp' ? ')' : t === 'comp' ? 'a complement mark' : 'this');

  const expr = () => {
    let left = inter();
    while (peek() === 'union' || peek() === 'minus' || peek() === 'sym') {
      const op = toks[k++].t;
      if (!startsOperand(peek())) throw new SetError(`Expected a set after ${SYMBOL[op]}, found ${describe(peek())}.`);
      left = { type: 'op', op, left, right: inter() };
    }
    return left;
  };
  const inter = () => {
    let left = unary();
    for (;;) {
      if (peek() === 'inter') {
        k++;
        if (!startsOperand(peek())) throw new SetError(`Expected a set after ∩, found ${describe(peek())}.`);
      } else if (!startsOperand(peek())) break;
      left = { type: 'op', op: 'inter', left, right: unary() };
    }
    return left;
  };
  const unary = () => {
    if (peek() === 'not') {
      const tok = toks[k++];
      if (tok.group && peek() !== 'lp') throw new SetError('\\overline needs braces: \\overline{A \\cup B}.');
      if (!startsOperand(peek())) throw new SetError(`Expected a set after the complement sign, found ${describe(peek())}.`);
      return postfix({ type: 'not', arg: unary() });
    }
    return postfix(primary());
  };
  const postfix = (node) => {
    while (peek() === 'comp') {
      k++;
      node = { type: 'not', arg: node };
    }
    return node;
  };
  const primary = () => {
    const tok = toks[k];
    if (!tok) throw new SetError('The expression ends too early.');
    k++;
    if (tok.t === 'set') return { type: 'set', i: tok.i };
    if (tok.t === 'U') return { type: 'U' };
    if (tok.t === 'empty') return { type: 'empty' };
    if (tok.t === 'lp') {
      const inner = expr();
      if (peek() !== 'rp') throw new SetError(peek() === undefined ? 'A bracket is never closed.' : `Expected ) but found ${describe(peek())}.`);
      k++;
      return inner;
    }
    throw new SetError(tok.t === 'rp' ? 'This ) has nothing to close.' : `Expected a set but found ${describe(tok.t)}.`);
  };

  const ast = expr();
  if (k < toks.length) throw new SetError(peek() === 'rp' ? 'This ) has nothing to close.' : `Unexpected ${describe(peek())} after a complete expression.`);
  return ast;
}

// ---------------------------------------------------------------- regions

export function setsUsed(ast) {
  if (ast.type === 'set') return ast.i + 1;
  if (ast.type === 'not') return setsUsed(ast.arg);
  if (ast.type === 'op') return Math.max(setsUsed(ast.left), setsUsed(ast.right));
  return 0;
}

export const fullMask = (n) => 2 ** 2 ** n - 1;

/** Mask of the regions inside set i (of n). */
export function setMask(i, n) {
  let m = 0;
  for (let bits = 0; bits < 2 ** n; bits++) if ((bits >> i) & 1) m |= 1 << bits;
  return m;
}

export function regionMask(ast, n) {
  const full = fullMask(n);
  const go = (a) => {
    switch (a.type) {
      case 'set':
        if (a.i >= n) throw new SetError(`${NAMES[a.i]} needs ${a.i + 1} sets.`);
        return setMask(a.i, n);
      case 'U':
        return full;
      case 'empty':
        return 0;
      case 'not':
        return full & ~go(a.arg);
      default: {
        const l = go(a.left);
        const r = go(a.right);
        return a.op === 'union' ? l | r : a.op === 'inter' ? l & r : a.op === 'minus' ? l & ~r : l ^ r;
      }
    }
  };
  return go(ast) >>> 0;
}

export function contains(ast, bits) {
  switch (ast.type) {
    case 'set':
      return Boolean((bits >> ast.i) & 1);
    case 'U':
      return true;
    case 'empty':
      return false;
    case 'not':
      return !contains(ast.arg, bits);
    default: {
      const l = contains(ast.left, bits);
      const r = contains(ast.right, bits);
      return ast.op === 'union' ? l || r : ast.op === 'inter' ? l && r : ast.op === 'minus' ? l && !r : l !== r;
    }
  }
}

/** Regions in membership-table order: everything-in first (A B C = 111, 110, 101, …, 000). */
export function regionOrder(n) {
  const out = [];
  for (let t = 0; t < 2 ** n; t++) {
    let bits = 0;
    for (let i = 0; i < n; i++) if (!((t >> (n - 1 - i)) & 1)) bits |= 1 << i;
    out.push(bits);
  }
  return out;
}

/** The regions a mask covers, in table order. */
export const regionsOf = (mask, n) => regionOrder(n).filter((bits) => (mask >> bits) & 1);

/** TeX of the region itself: A ∩ B^c ∩ C. */
export const regionTex = (bits, n) => NAMES.slice(0, n).map((x, i) => ((bits >> i) & 1 ? x : `${x}^{c}`)).join(' \\cap ');

/** Words for a region: "in A and C, not in B", "in none of the sets". */
export function regionWords(bits, n) {
  const names = NAMES.slice(0, n);
  const ins = names.filter((_, i) => (bits >> i) & 1);
  const outs = names.filter((_, i) => !((bits >> i) & 1));
  const list = (xs) => (xs.length <= 2 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  if (!ins.length) return n === 1 ? 'outside A' : n === 2 ? 'in neither A nor B' : `in none of ${names.join(', ')}`;
  if (!outs.length) return n === 2 ? 'in both A and B' : `in all of ${list(names)}`;
  return `in ${list(ins)} but not ${outs.length === 1 ? outs[0] : `in ${list(outs).replace(' and ', ' or ')}`}`;
}

/**
 * A set (by the regions it covers) in plain words: "everything outside A", "the elements in A but not B, or in B but
 * not A", "everything except the elements in all of A, B and C".
 */
export function maskWords(mask, n) {
  const full = fullMask(n);
  const names = NAMES.slice(0, n);
  if (mask === full) return 'the whole universe';
  if (mask === 0) return 'nothing: it is always empty';
  for (let i = 0; i < n; i++) {
    if (mask === setMask(i, n)) return `all of ${names[i]}`;
    if (mask === (full & ~setMask(i, n)) >>> 0) return `everything outside ${names[i]}`;
  }
  const ins = regionsOf(mask, n);
  const outs = regionsOf((full & ~mask) >>> 0, n);
  if (ins.length === 1) return `the elements ${regionWords(ins[0], n)}`;
  if (outs.length === 1) return `everything except the elements ${regionWords(outs[0], n)}`;
  if (ins.length <= 3) return `the elements ${ins.map((b) => regionWords(b, n)).join(', or ')}`;
  return `everything except the elements ${outs.map((b) => regionWords(b, n)).join(', or ')}`;
}

/** Region code for lectern's Venn (compileRegion syntax): 'A&!B&C'. */
export const regionCode = (bits, n) => NAMES.slice(0, n).map((x, i) => ((bits >> i) & 1 ? x : `!${x}`)).join('&');

// ---------------------------------------------------------------- TeX

const assoc = new Set(['union', 'inter', 'sym']);

/** TeX with brackets wherever two different operations meet (A ∪ B − C is printed (A ∪ B) ∖ C). */
export function setTex(ast) {
  switch (ast.type) {
    case 'set':
      return NAMES[ast.i];
    case 'U':
      return 'U';
    case 'empty':
      return '\\varnothing';
    case 'not':
      return ast.arg.type === 'set' || ast.arg.type === 'U' || ast.arg.type === 'empty' ? `${setTex(ast.arg)}^{c}` : `\\left(${setTex(ast.arg)}\\right)^{c}`;
    default: {
      const side = (c, left) => {
        if (c.type !== 'op') return setTex(c);
        if (left && c.op === ast.op && assoc.has(ast.op)) return setTex(c);
        return `(${setTex(c)})`;
      };
      return `${side(ast.left, true)} ${OPS[ast.op].tex} ${side(ast.right, false)}`;
    }
  }
}

/** Number of leaves + operations (complements count one each). */
export function size(ast) {
  if (ast.type === 'not') return 1 + size(ast.arg);
  if (ast.type === 'op') return 1 + size(ast.left) + size(ast.right);
  return 1;
}

/** The compound parts of an expression, innermost first, without repeats (by TeX). */
export function subexpressions(ast) {
  const out = [];
  const seen = new Set();
  const walk = (a) => {
    if (a.type === 'not') walk(a.arg);
    if (a.type === 'op') {
      walk(a.left);
      walk(a.right);
    }
    if (a.type === 'not' || a.type === 'op') {
      const t = setTex(a);
      if (!seen.has(t)) {
        seen.add(t);
        out.push(a);
      }
    }
  };
  walk(ast);
  return out;
}

// ---------------------------------------------------------------- shortest form

const cache = new Map();

/** For every mask over n sets, a shortest expression (fewest symbols; ties prefer ∪ ∩ − over △). */
function table(n) {
  if (cache.has(n)) return cache.get(n);
  const total = 2 ** 2 ** n;
  const best = new Map();
  const byCost = [[]];
  const add = (mask, ast, cost) => {
    mask >>>= 0;
    if (best.has(mask)) return;
    best.set(mask, ast);
    byCost[cost].push(mask);
  };
  byCost[1] = [];
  for (let i = 0; i < n; i++) add(setMask(i, n), { type: 'set', i }, 1);
  add(0, { type: 'empty' }, 1);
  add(fullMask(n), { type: 'U' }, 1);
  const full = fullMask(n);
  for (let cost = 2; best.size < total; cost++) {
    byCost[cost] = [];
    // complements first, so (A ∪ B)ᶜ wins over Aᶜ − B
    for (const op of ['not', 'union', 'inter', 'minus', 'sym']) {
      if (op === 'not') {
        for (const m of byCost[cost - 1]) add(full & ~m, { type: 'not', arg: best.get(m) }, cost);
        continue;
      }
      for (let a = 1; a <= cost - 2; a++) {
        const b = cost - 1 - a;
        for (const l of byCost[a]) {
          for (const r of byCost[b]) {
            const m = op === 'union' ? l | r : op === 'inter' ? l & r : op === 'minus' ? l & ~r : l ^ r;
            add(m, { type: 'op', op, left: best.get(l), right: best.get(r) }, cost);
          }
        }
      }
    }
  }
  cache.set(n, best);
  return best;
}

export function simplest(mask, n) {
  return table(n).get(mask >>> 0);
}

// ---------------------------------------------------------------- finite sets

/** '1, 2, 3', '{a, b}', '1..5', '2 4 6' → distinct element strings in order (at most 500). */
export function parseElements(src) {
  const body = String(src).trim().replace(/^\{/, '').replace(/\}$/, '');
  const out = [];
  const seen = new Set();
  const add = (x) => {
    if (seen.has(x)) return;
    if (out.length >= 500) throw new SetError('At most 500 elements, please.');
    seen.add(x);
    out.push(x);
  };
  for (const part of body.split(/[,;\s]+/)) {
    if (!part) continue;
    const range = /^(-?\d+)\.\.\.?(-?\d+)$/.exec(part);
    if (range) {
      const [a, b] = [Number(range[1]), Number(range[2])];
      if (b < a) throw new SetError(`The range ${part} is empty (write the smaller end first).`);
      if (b - a >= 500) throw new SetError(`The range ${part} is too long (at most 500 elements).`);
      for (let x = a; x <= b; x++) add(String(x));
      continue;
    }
    if (/[{}]/.test(part)) throw new SetError('Separate elements with commas; nested braces are not supported.');
    add(part);
  }
  return out;
}

/** Members of the expression's set: the elements of U (in order) whose region lies in it. */
export function evalElements(ast, sets, U) {
  const lookup = sets.map((S) => new Set(S));
  return U.filter((x) => contains(ast, lookup.reduce((b, S, i) => (S.has(x) ? b | (1 << i) : b), 0)));
}

/** Inclusion–exclusion for |A ∪ B (∪ C)|: { terms: [{ tex, value, sign }], total }. */
export function inclusionExclusion(sets) {
  const n = sets.length;
  const lookup = sets.map((S) => new Set(S));
  const terms = [];
  for (let sub = 1; sub < 2 ** n; sub++) {
    const idx = [...Array(n).keys()].filter((i) => (sub >> i) & 1);
    const inter = sets[idx[0]].filter((x) => idx.every((i) => lookup[i].has(x)));
    terms.push({ idx, tex: `|${idx.map((i) => NAMES[i]).join(' \\cap ')}|`, value: inter.length, sign: idx.length % 2 ? 1 : -1 });
  }
  terms.sort((p, q) => p.idx.length - q.idx.length);
  return { terms, total: terms.reduce((s, t) => s + t.sign * t.value, 0) };
}
