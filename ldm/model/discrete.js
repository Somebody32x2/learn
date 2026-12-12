/**
 * Discrete structures for the ldm final review (pure, no DOM): relations and posets, graphs, counting, recursively
 * defined sets and Turing machines. Problem data built on it: ./final-review.js; tests: ldm/tests/discrete.test.js.
 *
 * Relations: a domain A (array of values compared with ===) and R, an array of pairs [x, y].
 *   holds(R, x, y)                      (x, y) ∈ R
 *   relFrom(A, rule)                    every (x, y) ∈ A × A with rule(x, y)
 *   relProps(A, R)                      { refl, irr, sym, anti, trans } and a witness for each that fails:
 *                                       noLoop (x without x R x), loop (x with x R x), oneWay [x, y] (x R y, not y R x),
 *                                       twoWay [x, y] (x ≠ y both ways), broken [x, y, z] (x R y, y R z, not x R z)
 *   isEquivalence(A, R), isPartialOrder(A, R)
 *   classes(A, R)                       equivalence classes, in order of their first element
 *   covers(A, R)                        Hasse diagram edges [x, y] of a partial order (x ≺ y, nothing in between)
 *   minimal / maximal(A, R)             minimal / maximal elements of a partial order
 *   least / greatest(A, R)              the least / greatest element or undefined
 *   incomparable(A, R)                  pairs [x, y] (x before y in A) with neither x R y nor y R x
 *   countRelations(n, pred)             brute force: relations on {0, …, n−1} (n ≤ 4) with pred(A, R)
 *
 * Graphs: simple undirected, V an array of names and E an array of pairs [u, v].
 *   degree(E, v), degrees(V, E) → { v: d }, degreeSequence(V, E) (non-increasing)
 *   adjMatrix(V, E), adjList(V, E) → { v: [neighbours in V order] }, fromMatrix(V, M) → E
 *   components(V, E) → arrays of vertices; connected(V, E)
 *   vertexConnectivity(V, E) → { k, cut }   least vertices whose removal disconnects or leaves one vertex (K_n: n − 1)
 *   edgeConnectivity(V, E) → { k, cut }     least edges whose removal disconnects (one vertex: 0)
 *   oddVertices(V, E)
 *   eulerWalk(V, E) → { kind: 'circuit'|'trail'|null, walk }   Hierholzer from the first suitable vertex
 *   hamilton(V, E, { cycle }) → vertex list or null            backtracking, first in V order
 *   isomorphism(G, H) → { v: w } or null   G, H = { V, E }; brute force with a degree filter
 *   havelHakimi(seq) → boolean             is seq the degree sequence of a simple graph
 *   triangles(V, E) → [[a, b, c]]
 *
 * Counting: fact(n), perm(n, k) = P(n, k), choose(n, k); binomTerm(n, a, b, j) = the coefficient of
 *   x^(n−j) y^j in (a x + b y)^n; words(alphabet, n) every string of length n; kSubsets(xs, k); ceilDiv(a, b).
 *
 * Recursive sets: levels(basis, rules, k, keep?) → [S_0, S_1, …, S_k] where S_0 = basis and S_(j+1) is S_j plus every
 *   result of a rule on elements of S_j (rules: (x) → value, or (x, y) → value for binary rules, told apart by arity;
 *   a rule returns null where it does not apply).
 *   Elements are compared by JSON. keep(x) may drop elements (e.g. bound a search).
 *
 * Turing machines (the course convention, lecture turing-machines): states with q_acc = 'acc', q_rej = 'rej'; blank
 * '*'; tape with a leftmost cell (a move left there stays put); a missing table entry means (q_rej, same symbol, R).
 *   M = { states, start, delta: { q: { σ: [q', write, 'L'|'R'] } } }
 *   tmStep(M, c), tmRun(M, input, max) → { confs, steps, result: 'accept'|'reject'|'running' }
 *   tapeWord(c)  the tape without trailing blanks
 */

// ---------------------------------------------------------------- relations

export const holds = (R, x, y) => R.some(([a, b]) => a === x && b === y);
export const relFrom = (A, rule) => A.flatMap((x) => A.filter((y) => rule(x, y)).map((y) => [x, y]));

export function relProps(A, R) {
  const r = (x, y) => holds(R, x, y);
  const noLoop = A.find((x) => !r(x, x));
  const loop = A.find((x) => r(x, x));
  let oneWay;
  let twoWay;
  let broken;
  for (const x of A) for (const y of A) {
    if (!oneWay && r(x, y) && !r(y, x)) oneWay = [x, y];
    if (!twoWay && x !== y && r(x, y) && r(y, x)) twoWay = [x, y];
    if (!broken && r(x, y)) for (const z of A) if (!broken && r(y, z) && !r(x, z)) broken = [x, y, z];
  }
  return { refl: noLoop === undefined, irr: loop === undefined, sym: !oneWay, anti: !twoWay, trans: !broken, noLoop, loop, oneWay, twoWay, broken };
}

export function isEquivalence(A, R) {
  const p = relProps(A, R);
  return p.refl && p.sym && p.trans;
}
export function isPartialOrder(A, R) {
  const p = relProps(A, R);
  return p.refl && p.anti && p.trans;
}

export function classes(A, R) {
  if (!isEquivalence(A, R)) throw new Error('discrete: classes of a relation that is not an equivalence relation');
  const out = [];
  for (const x of A) if (!out.some((c) => c.includes(x))) out.push(A.filter((y) => holds(R, x, y)));
  return out;
}

const below = (A, R, x, y) => x !== y && holds(R, x, y);
export function covers(A, R) {
  if (!isPartialOrder(A, R)) throw new Error('discrete: covers of a relation that is not a partial order');
  return A.flatMap((x) => A.filter((y) => below(A, R, x, y) && !A.some((z) => below(A, R, x, z) && below(A, R, z, y))).map((y) => [x, y]));
}
export const minimal = (A, R) => A.filter((x) => !A.some((y) => below(A, R, y, x)));
export const maximal = (A, R) => A.filter((x) => !A.some((y) => below(A, R, x, y)));
export const least = (A, R) => A.find((x) => A.every((y) => holds(R, x, y)));
export const greatest = (A, R) => A.find((x) => A.every((y) => holds(R, y, x)));
export const incomparable = (A, R) => A.flatMap((x, i) => A.slice(i + 1).filter((y) => !holds(R, x, y) && !holds(R, y, x)).map((y) => [x, y]));

export function countRelations(n, pred) {
  if (n > 4) throw new Error('discrete: countRelations is brute force (n ≤ 4)');
  const A = Array.from({ length: n }, (_, i) => i);
  const cells = A.flatMap((x) => A.map((y) => [x, y]));
  let count = 0;
  for (let mask = 0; mask < 2 ** cells.length; mask++) if (pred(A, cells.filter((_, i) => (mask >> i) & 1))) count++;
  return count;
}

// ---------------------------------------------------------------- graphs

const same = ([a, b], [c, d]) => (a === c && b === d) || (a === d && b === c);
export const degree = (E, v) => E.reduce((n, [a, b]) => n + (a === v) + (b === v), 0);
export const degrees = (V, E) => Object.fromEntries(V.map((v) => [v, degree(E, v)]));
export const degreeSequence = (V, E) => V.map((v) => degree(E, v)).sort((a, b) => b - a);
export const adjMatrix = (V, E) => V.map((u) => V.map((v) => (E.some((e) => same(e, [u, v])) ? 1 : 0)));
export const adjList = (V, E) => Object.fromEntries(V.map((u) => [u, V.filter((v) => E.some((e) => same(e, [u, v])))]));
export const fromMatrix = (V, M) => V.flatMap((u, i) => V.slice(i + 1).flatMap((v, j) => (M[i][i + 1 + j] ? [[u, v]] : [])));

export function components(V, E) {
  const seen = new Set();
  const out = [];
  for (const v of V) {
    if (seen.has(v)) continue;
    const comp = [];
    const stack = [v];
    seen.add(v);
    while (stack.length) {
      const u = stack.pop();
      comp.push(u);
      for (const [a, b] of E) {
        const w = a === u ? b : b === u ? a : null;
        if (w !== null && V.includes(w) && !seen.has(w)) (seen.add(w), stack.push(w));
      }
    }
    out.push(V.filter((x) => comp.includes(x)));
  }
  return out;
}
export const connected = (V, E) => components(V, E).length <= 1;

/** Every k-subset of xs, in lexicographic order of positions. */
export function kSubsets(xs, k) {
  const out = [];
  const go = (i, acc) => {
    if (acc.length === k) return void out.push(acc);
    for (let j = i; j <= xs.length - (k - acc.length); j++) go(j + 1, [...acc, xs[j]]);
  };
  go(0, []);
  return out;
}

export function vertexConnectivity(V, E) {
  for (let k = 0; k < V.length - 1; k++) {
    for (const cut of kSubsets(V, k)) {
      const W = V.filter((v) => !cut.includes(v));
      if (!connected(W, E.filter(([a, b]) => W.includes(a) && W.includes(b)))) return { k, cut };
    }
  }
  return { k: V.length - 1, cut: null }; // complete: removing all but one vertex
}

export function edgeConnectivity(V, E) {
  if (V.length <= 1) return { k: 0, cut: [] };
  for (let k = 0; k <= E.length; k++) for (const cut of kSubsets(E, k)) if (!connected(V, E.filter((e) => !cut.includes(e)))) return { k, cut };
  return { k: E.length, cut: E };
}

export const oddVertices = (V, E) => V.filter((v) => degree(E, v) % 2 === 1);

export function eulerWalk(V, E) {
  const used = V.filter((v) => degree(E, v) > 0);
  if (!connected(used, E)) return { kind: null, walk: null };
  const odd = oddVertices(V, E);
  if (odd.length !== 0 && odd.length !== 2) return { kind: null, walk: null };
  const start = odd.length ? odd[0] : used[0];
  const left = E.map(() => true);
  const stack = [start];
  const walk = [];
  while (stack.length) {
    const u = stack.at(-1);
    const i = E.findIndex(([a, b], j) => left[j] && (a === u || b === u));
    if (i < 0) walk.push(stack.pop());
    else {
      left[i] = false;
      stack.push(E[i][0] === u ? E[i][1] : E[i][0]);
    }
  }
  walk.reverse();
  return { kind: odd.length ? 'trail' : 'circuit', walk };
}

export function hamilton(V, E, { cycle = false } = {}) {
  const adj = adjList(V, E);
  const n = V.length;
  const go = (path) => {
    if (path.length === n) return !cycle || adj[path.at(-1)].includes(path[0]) ? path : null;
    for (const w of adj[path.at(-1)]) {
      if (path.includes(w)) continue;
      const r = go([...path, w]);
      if (r) return r;
    }
    return null;
  };
  for (const v of cycle ? V.slice(0, 1) : V) {
    const r = go([v]);
    if (r) return cycle ? [...r, r[0]] : r;
  }
  return null;
}

export function isomorphism(G, H) {
  if (G.V.length !== H.V.length || G.E.length !== H.E.length) return null;
  const dG = degrees(G.V, G.E);
  const dH = degrees(H.V, H.E);
  const map = {};
  const usedW = new Set();
  const edgeOK = (v) => G.V.every((u) => !(u in map) || (G.E.some((e) => same(e, [u, v])) === H.E.some((e) => same(e, [map[u], map[v]]))));
  const go = (i) => {
    if (i === G.V.length) return true;
    const v = G.V[i];
    for (const w of H.V) {
      if (usedW.has(w) || dG[v] !== dH[w]) continue;
      map[v] = w;
      usedW.add(w);
      if (edgeOK(v) && go(i + 1)) return true;
      delete map[v];
      usedW.delete(w);
    }
    return false;
  };
  return go(0) ? { ...map } : null;
}

export function havelHakimi(seq) {
  let s = [...seq].sort((a, b) => b - a);
  while (s.length && s[0] > 0) {
    const d = s.shift();
    if (d > s.length) return false;
    for (let i = 0; i < d; i++) if (--s[i] < 0) return false;
    s.sort((a, b) => b - a);
  }
  return s.every((d) => d === 0);
}

export const triangles = (V, E) => kSubsets(V, 3).filter(([a, b, c]) => [[a, b], [b, c], [a, c]].every((p) => E.some((e) => same(e, p))));

// ---------------------------------------------------------------- counting

export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
export const perm = (n, k) => (k < 0 || k > n ? 0 : fact(n) / fact(n - k));
export function choose(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) r = (r * (n - i + 1)) / i;
  return Math.round(r);
}
export const binomTerm = (n, a, b, j) => choose(n, j) * a ** (n - j) * b ** j;
export function words(alphabet, n) {
  let out = [''];
  for (let i = 0; i < n; i++) out = out.flatMap((w) => alphabet.map((c) => w + c));
  return out;
}
export const ceilDiv = (a, b) => Math.ceil(a / b);

// ---------------------------------------------------------------- recursively defined sets

export function levels(basis, rules, k, keep = () => true) {
  const key = (x) => JSON.stringify(x);
  const out = [basis.filter(keep)];
  const seen = new Set(out[0].map(key));
  for (let j = 0; j < k; j++) {
    const prev = out[j];
    const next = [...prev];
    const add = (v) => {
      if (v !== null && keep(v) && !seen.has(key(v))) (seen.add(key(v)), next.push(v));
    };
    for (const rule of rules) {
      if (rule.length === 2) for (const x of prev) for (const y of prev) add(rule(x, y));
      else for (const x of prev) add(rule(x));
    }
    out.push(next);
  }
  return out;
}

// ---------------------------------------------------------------- Turing machines

export const BLANK = '*';
export const ACC = 'acc';
export const REJ = 'rej';
export const halted = (q) => q === ACC || q === REJ;

export function tmStep(M, c) {
  const tape = [...c.tape];
  const sym = tape[c.head] ?? BLANK;
  const [state, write, move] = M.delta[c.state]?.[sym] ?? [REJ, sym, 'R'];
  tape[c.head] = write;
  const head = move === 'L' ? Math.max(0, c.head - 1) : c.head + 1;
  while (tape.length <= head) tape.push(BLANK);
  return { tape, head, state };
}

export function tmRun(M, input, max = 500) {
  const confs = [{ tape: input ? [...input] : [BLANK], head: 0, state: M.start }];
  while (!halted(confs.at(-1).state) && confs.length <= max) confs.push(tmStep(M, confs.at(-1)));
  const last = confs.at(-1).state;
  return { confs, steps: confs.length - 1, result: last === ACC ? 'accept' : last === REJ ? 'reject' : 'running' };
}

export const tapeWord = (c) => c.tape.join('').replace(/\*+$/, '');
