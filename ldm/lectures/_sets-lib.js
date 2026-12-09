/**
 * Unit 4 (Sets) helpers shared by sets.js, set-operations.js, set-identities.js and products-partitions.js.
 * Pure: no DOM, imports cleanly in Node.
 *
 * Sets are sorted, duplicate-free arrays. An element is a number, a string, or a set (a nested array), so sets of
 * sets work. Tuples (Cartesian products) are a separate kind of value: `{ tuple: [...] }`.
 *
 *   set(xs)                         canonical set from any list (sorted, duplicates dropped)
 *   has(S, x), subset(A, B), proper(A, B), equal(A, B)
 *   union(...Ss), inter(...Ss), minus(A, B), sym(A, B), comp(A, U)
 *   powerset(A)                     every subset, by size, then in element order
 *   product(...Ss)                  every tuple, first coordinate slowest
 *   texEl(x), texSet(S), texTuple(t), texStr(t)
 *   partitionCheck(blocks, A)       the three conditions, with the witnesses that break them
 *
 * Set expressions (operations and identities): `X.v('A')`, `X.U`, `X.O`, `X.cup(a, b)`, `X.cap(a, b)`,
 * `X.minus(a, b)`, `X.sym(a, b)`, `X.bar(a)`; then `evalSet(e, env, U)`, `member(e, row)` (row: { A: bool, … }),
 * `texX(e)`, `regionX(e)` (a Venn region code), `rows(names)` (membership rows, 1 before 0), `diffRows(e1, e2, names)`.
 */

// ---------------------------------------------------------------- elements and sets

const rank = (x) => (typeof x === 'number' ? 0 : typeof x === 'string' ? 1 : Array.isArray(x) ? 2 : 3);

export function key(x) {
  if (Array.isArray(x)) return `{${x.map(key).join(',')}}`;
  if (x && typeof x === 'object' && x.tuple) return `(${x.tuple.map(key).join(',')})`;
  return `${typeof x}:${x}`;
}

export function cmp(a, b) {
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 0) return a - b;
  if (ra === 1) return a < b ? -1 : a > b ? 1 : 0;
  if (ra === 2 && a.length !== b.length) return a.length - b.length;
  const ka = key(a);
  const kb = key(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

/** Canonical set: nested arrays are canonicalized too, then sorted, duplicates dropped. */
export function set(xs) {
  const out = [];
  const seen = new Set();
  for (const x0 of xs) {
    const x = Array.isArray(x0) ? set(x0) : x0;
    const k = key(x);
    if (!seen.has(k)) {
      seen.add(k);
      out.push(x);
    }
  }
  return out.sort(cmp);
}

export const has = (S, x) => S.some((y) => key(y) === key(Array.isArray(x) ? set(x) : x));
export const subset = (A, B) => A.every((x) => has(B, x));
export const equal = (A, B) => A.length === B.length && subset(A, B);
export const proper = (A, B) => subset(A, B) && !equal(A, B);
export const union = (...Ss) => set(Ss.flat(1));
export const inter = (first, ...rest) => set(first.filter((x) => rest.every((S) => has(S, x))));
export const minus = (A, B) => set(A.filter((x) => !has(B, x)));
export const sym = (A, B) => union(minus(A, B), minus(B, A));
export const comp = (A, U) => minus(U, A);
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Every subset of A, ordered by size, then by the positions of their elements in A. */
export function powerset(A) {
  const n = A.length;
  const subs = [];
  for (let mask = 0; mask < 2 ** n; mask++) subs.push(A.filter((_, i) => (mask >> (n - 1 - i)) & 1));
  const pos = (S) => S.map((x) => A.findIndex((y) => key(y) === key(x)));
  return subs.sort((S, T) => S.length - T.length || pos(S).join(',').localeCompare(pos(T).join(','), 'en', { numeric: true }));
}

/** Every tuple of the product, first coordinate changing slowest. */
export function product(...Ss) {
  return Ss.reduce((acc, S) => acc.flatMap((t) => S.map((x) => [...t, x])), [[]]).map((t) => ({ tuple: t }));
}

// ---------------------------------------------------------------- TeX

/** One element: numbers as is, one-letter strings as math letters, longer words upright, sets in braces. */
export function texEl(x) {
  if (Array.isArray(x)) return texSet(x);
  if (x && typeof x === 'object' && x.tuple) return texTuple(x);
  if (typeof x === 'number') return x < 0 ? `-${-x}` : String(x);
  if (/^\\/.test(x)) return x;
  return x.length === 1 ? x : `\\text{${x}}`;
}

export const texSet = (S) => (S.length ? `\\{${S.map(texEl).join(', ')}\\}` : '\\emptyset');
export const texTuple = (t) => `(${(t.tuple ?? t).map(texEl).join(', ')})`;
/** A tuple of symbols written as a string (no punctuation). */
export const texStr = (t) => `\\mathtt{${(t.tuple ?? t).join('')}}`;
/** Plain text list for answers and markdown: "1, 2, 3". */
export const plainList = (S) => S.map((x) => String(x)).join(', ');

// ---------------------------------------------------------------- partitions

/**
 * Checks whether `blocks` (sets) partition the set A. Returns
 * { ok, inside: [indices of blocks not ⊆ A], empty: [indices of empty blocks], overlaps: [[i, j, common]],
 *   missing: [elements of A in no block] }.
 */
export function partitionCheck(blocks, A) {
  const inside = blocks.map((B, i) => (subset(B, A) ? -1 : i)).filter((i) => i >= 0);
  const empty = blocks.map((B, i) => (B.length ? -1 : i)).filter((i) => i >= 0);
  const overlaps = [];
  for (let i = 0; i < blocks.length; i++)
    for (let j = i + 1; j < blocks.length; j++) {
      const common = inter(blocks[i], blocks[j]);
      if (common.length) overlaps.push([i, j, common]);
    }
  const missing = minus(A, union(...blocks));
  return { ok: !inside.length && !empty.length && !overlaps.length && !missing.length, inside, empty, overlaps, missing };
}

/** Pairs (i, j), i < j, of sets that share an element. */
export function sharedPairs(Ss) {
  const out = [];
  for (let i = 0; i < Ss.length; i++) for (let j = i + 1; j < Ss.length; j++) if (inter(Ss[i], Ss[j]).length) out.push([i, j]);
  return out;
}

// ---------------------------------------------------------------- set expressions

export const X = {
  v: (n) => ({ op: 'v', n }),
  U: { op: 'U' },
  O: { op: 'O' },
  cup: (a, b) => ({ op: 'cup', a, b }),
  cap: (a, b) => ({ op: 'cap', a, b }),
  minus: (a, b) => ({ op: 'minus', a, b }),
  sym: (a, b) => ({ op: 'sym', a, b }),
  bar: (a) => ({ op: 'bar', a }),
};

const BIN = { cup: '\\cup', cap: '\\cap', minus: '-', sym: '\\oplus' };

/** The set an expression names, given the sets in `env` and the universe U. */
export function evalSet(e, env, U) {
  switch (e.op) {
    case 'v':
      return env[e.n];
    case 'U':
      return U;
    case 'O':
      return [];
    case 'bar':
      return comp(evalSet(e.a, env, U), U);
    case 'cup':
      return union(evalSet(e.a, env, U), evalSet(e.b, env, U));
    case 'cap':
      return inter(evalSet(e.a, env, U), evalSet(e.b, env, U));
    case 'minus':
      return minus(evalSet(e.a, env, U), evalSet(e.b, env, U));
    case 'sym':
      return sym(evalSet(e.a, env, U), evalSet(e.b, env, U));
  }
  throw new Error(`unknown op ${e.op}`);
}

/** Is an element with this membership row ({ A: true, B: false, … }) in the expression's set? */
export function member(e, row) {
  switch (e.op) {
    case 'v':
      return !!row[e.n];
    case 'U':
      return true;
    case 'O':
      return false;
    case 'bar':
      return !member(e.a, row);
    case 'cup':
      return member(e.a, row) || member(e.b, row);
    case 'cap':
      return member(e.a, row) && member(e.b, row);
    case 'minus':
      return member(e.a, row) && !member(e.b, row);
    case 'sym':
      return member(e.a, row) !== member(e.b, row);
  }
  throw new Error(`unknown op ${e.op}`);
}

/** TeX with parentheses around every binary operand (sets have no precedence), except chains of ∪ or of ∩. */
export function texX(e) {
  switch (e.op) {
    case 'v':
      return e.n;
    case 'U':
      return 'U';
    case 'O':
      return '\\emptyset';
    case 'bar':
      return `\\overline{${texX(e.a)}}`;
  }
  const side = (c) => (BIN[c.op] && !(c.op === e.op && (e.op === 'cup' || e.op === 'cap') && c === e.a) ? `(${texX(c)})` : texX(c));
  return `${side(e.a)} ${BIN[e.op]} ${side(e.b)}`;
}

/** A Venn region code (viz/sets.js syntax). */
export function regionX(e) {
  switch (e.op) {
    case 'v':
      return e.n;
    case 'U':
      return 'U';
    case 'O':
      return '(A&!A)';
    case 'bar':
      return `!(${regionX(e.a)})`;
    case 'cup':
      return `(${regionX(e.a)}|${regionX(e.b)})`;
    case 'cap':
      return `(${regionX(e.a)}&${regionX(e.b)})`;
    case 'minus':
      return `(${regionX(e.a)}-${regionX(e.b)})`;
    case 'sym':
      return `(${regionX(e.a)}^${regionX(e.b)})`;
  }
  throw new Error(`unknown op ${e.op}`);
}

/** Membership rows in the standard order: all 1 first, counting down like binary. */
export function rows(names) {
  const k = names.length;
  return Array.from({ length: 2 ** k }, (_, i) => Object.fromEntries(names.map((n, j) => [n, !(((i >> (k - 1 - j)) & 1) === 1)])));
}

/** Indices of the membership rows where two expressions disagree (empty: an identity). */
export const diffRows = (e1, e2, names) =>
  rows(names)
    .map((r, i) => (member(e1, r) !== member(e2, r) ? i : -1))
    .filter((i) => i >= 0);

/** The Venn atoms (membership rows as region codes like 'A&!B&C') an expression covers. */
export const atomCode = (row, names) => names.map((n) => (row[n] ? n : `!${n}`)).join('&');

/** The smallest counterexample built from one membership row: each set is {1} if the row has it, else ∅. */
export function rowSets(row, names, el = 1) {
  return Object.fromEntries(names.map((n) => [n, row[n] ? [el] : []]));
}
