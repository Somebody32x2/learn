/**
 * Line integrals along a parametric curve r(t), t ∈ [a, b], in the plane or in space. Symbolic where it reads well
 * (the integrands, the curl, a potential), numeric where it must (composite Gauss–Legendre).
 *
 *   curve(rNodes, t = 't') → { r(t), dr(t), nodes, dNodes }        compiled r and r′ (exact symbolic derivative)
 *   segment(A, B) → { r(s), dr(s) } on [0, 1]                       the straight path from A to B
 *   work(F, c, [a, b])                                              ∫ F · dr = ∫ F(r(t)) · r′(t) dt
 *   scalar(f, c, [a, b])                                            ∫ f ds = ∫ f(r(t)) |r′(t)| dt
 *   arcLength(c, [a, b])                                            ∫ |r′(t)| dt
 *   workIntegrand(F, r, vars, t) / speedNode(r, t) / scalarIntegrand(f, r, vars, t)   symbolic integrands in t
 *   curlNodes(F, vars)                                              Q_x − P_y (one node) or curl F (three)
 *   curlFree(curlFns, F, box, n)                                    { free, max, scale, undefined } sampled on a grid
 *   antideriv(node, v) → node | null                                a small table-driven ∫ … dv (null: not found)
 *   potential(F, vars) → node | null                                φ with ∇φ = F by integrating one variable at a time
 *   isPotential(phi, F, box, n)                                     ∇φ = F at every grid point where both are defined
 */
import { simplify, deriv, subst, fn, dependsOn, numValue, num, V } from './sym.js';
import { gauss } from './quad.js';
import { curl, curl2, compose, dotN } from './vcalc.js';

const bin = (op, left, right) => ({ type: 'bin', op, left, right });
const neg = (arg) => ({ type: 'neg', arg });
const call = (name, arg) => ({ type: 'fn', name, arg });
const dot = (u, w) => u.reduce((s, x, i) => s + x * w[i], 0);
const norm = (u) => Math.hypot(...u);

// ---------------------------------------------------------------- numeric

/** Compiled r(t) and r′(t) from component nodes in t (parameters already bound). */
export function curve(rNodes, t = 't') {
  const dNodes = rNodes.map((n) => deriv(n, t));
  const rs = rNodes.map((n) => fn(n, [t]));
  const ds = dNodes.map((n) => fn(n, [t]));
  return { r: (s) => rs.map((f) => f(s)), dr: (s) => ds.map((f) => f(s)), nodes: rNodes, dNodes };
}

/** The straight path from A to B, s ∈ [0, 1]. */
export function segment(A, B) {
  const d = B.map((b, i) => b - A[i]);
  return { r: (s) => A.map((a, i) => a + s * d[i]), dr: () => d };
}

/** ∫_a^b F(r(t)) · r′(t) dt. */
export function work(F, c, [a, b], panels = 48) {
  return gauss((t) => dot(F(...c.r(t)), c.dr(t)), a, b, panels);
}

/** ∫_a^b f(r(t)) |r′(t)| dt. */
export function scalar(f, c, [a, b], panels = 48) {
  return gauss((t) => f(...c.r(t)) * norm(c.dr(t)), a, b, panels);
}

export function arcLength(c, [a, b], panels = 48) {
  return gauss((t) => norm(c.dr(t)), a, b, panels);
}

// ---------------------------------------------------------------- symbolic integrands

const sub = (vars, rNodes) => Object.fromEntries(vars.map((v, i) => [v, rNodes[i]]));

/** F(r(t)) · r′(t) as a node in t. */
export function workIntegrand(F, rNodes, vars, t = 't') {
  return tidy(dotN(compose(F, rNodes, vars), rNodes.map((n) => deriv(n, t))));
}

/** d² with the square pushed through products and quotients, so the simplifier can collect R² sin² t + R² cos² t. */
function square(d) {
  if (d.type === 'neg') return square(d.arg);
  if (d.type === 'bin' && (d.op === '*' || d.op === '/')) return bin(d.op, square(d.left), square(d.right));
  return bin('^', d, num(2));
}

/** |r′(t)| as a node. */
export function speedNode(rNodes, t = 't') {
  const sq = simplify(rNodes.map((n) => square(deriv(n, t))).reduce((s, x) => bin('+', s, x)));
  const v = numValue(sq);
  if (v !== null && v >= 0 && Number.isInteger(Math.sqrt(v))) return num(Math.sqrt(v));
  return simplify(call('sqrt', sq));
}

/** f(r(t)) |r′(t)| as a node. */
export function scalarIntegrand(f, rNodes, vars, t = 't') {
  return tidy(bin('*', simplify(subst(f, sub(vars, rNodes))), speedNode(rNodes, t)));
}

const isSum = (n) => n.type === 'bin' && (n.op === '+' || n.op === '-');

/** Products distributed over sums (signs pushed in), so like terms can meet. */
function distribute(n) {
  if (n.type === 'neg') {
    const a = distribute(n.arg);
    return isSum(a) ? bin(a.op === '+' ? '-' : '+', distribute(neg(a.left)), a.right) : neg(a);
  }
  if (n.type !== 'bin') return n;
  const a = distribute(n.left);
  const b = distribute(n.right);
  if (n.op === '*') {
    if (isSum(a)) return bin(a.op, distribute(bin('*', a.left, b)), distribute(bin('*', a.right, b)));
    if (isSum(b)) return bin(b.op, distribute(bin('*', a, b.left)), distribute(bin('*', a, b.right)));
  }
  if (n.op === '/' && isSum(a)) return bin(a.op, distribute(bin('/', a.left, b)), distribute(bin('/', a.right, b)));
  // (2 cos t)² → 2² cos² t, (−u)² → u²
  const e = numValue(b);
  if (n.op === '^' && Number.isInteger(e)) {
    if (a.type === 'bin' && (a.op === '*' || a.op === '/')) return bin(a.op, distribute(bin('^', a.left, b)), distribute(bin('^', a.right, b)));
    if (a.type === 'neg') return e % 2 ? neg(distribute(bin('^', a.arg, b))) : distribute(bin('^', a.arg, b));
  }
  return bin(n.op, a, b);
}

const size = (n) => (n.type === 'bin' ? size(n.left) + size(n.right) + 1 : n.arg ? size(n.arg) + 1 : 1);

/** The simplified node, or its expanded form when that is smaller (−(cos²t − sin t) sin t + cos²t sin t → sin²t). */
export function tidy(node) {
  const s = simplify(node);
  if (size(s) > 300) return s;
  const e = simplify(distribute(s));
  return size(e) < size(s) ? e : s;
}

/** 2D: the scalar curl Q_x − P_y (one node); 3D: curl F (three nodes). */
export function curlNodes(F, vars) {
  return F.length === 2 ? [curl2(F, vars)] : curl(F, vars);
}

/**
 * Whether the curl vanishes: sampled at the centres of an n-per-side grid over `box` ([[lo, hi], …], one per
 * coordinate), relative to the field's own size (|F| / box size has the units of a curl). Points where F or its curl
 * is undefined are skipped and counted.
 */
export function curlFree(curlFns, F, box, n = 8) {
  const dim = box.length;
  const size = Math.max(...box.map(([lo, hi]) => hi - lo), 1e-9);
  let max = 0;
  let fmax = 0;
  let undef = 0;
  let count = 0;
  for (const p of gridPoints(box, n)) {
    count++;
    const f = F(...p);
    const c = curlFns.map((g) => g(...p));
    if (!f.every(Number.isFinite) || !c.every(Number.isFinite)) {
      undef++;
      continue;
    }
    fmax = Math.max(fmax, norm(f));
    max = Math.max(max, norm(c));
  }
  const scale = fmax / size;
  return { free: max <= 1e-7 * Math.max(scale, 1e-12), max, scale, undefined: undef, count, dim };
}

/** Cell centres of an n-per-side grid over a box. */
export function gridPoints(box, n) {
  const at = (k, i) => box[k][0] + ((box[k][1] - box[k][0]) * (i + 0.5)) / n;
  const out = [];
  if (box.length === 2) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out.push([at(0, i), at(1, j)]);
  else for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) out.push([at(0, i), at(1, j), at(2, k)]);
  return out;
}

// ---------------------------------------------------------------- antiderivatives and potentials

const isZero = (n) => numValue(n) === 0;

/** The rate k when `arg` is k·v + c with k free of v (and not 0), else null. */
function rate(arg, v) {
  const k = deriv(arg, v);
  return dependsOn(k, v) || isZero(k) ? null : k;
}

const over = (top, k) => (numValue(k) === 1 ? top : bin('/', top, k));

/** ∫ f(arg) dv for one factor that depends on v (no constant factors), or null. */
function single(n, v) {
  if (n.type === 'var') return bin('/', bin('^', n, num(2)), num(2));
  if (n.type === 'bin' && n.op === '^') {
    const { left: base, right: exp } = n;
    if (!dependsOn(exp, v)) {
      const k = rate(base, v);
      const e = numValue(exp);
      if (!k) return null;
      if (e === -1) return over(call('ln', call('abs', base)), k);
      return over(bin('/', bin('^', base, simplify(bin('+', exp, num(1)))), simplify(bin('+', exp, num(1)))), k);
    }
    if (!dependsOn(base, v)) {
      const k = rate(exp, v);
      if (!k) return null;
      const lnb = base.type === 'const' && base.name === 'e' ? num(1) : call('ln', base);
      return over(n, simplify(bin('*', k, lnb)));
    }
    return null;
  }
  if (n.type === 'fn' && !n.base && !n.index) {
    const k = rate(n.arg, v);
    if (!k) return null;
    const a = n.arg;
    const table = {
      sin: () => neg(call('cos', a)),
      cos: () => call('sin', a),
      exp: () => call('exp', a),
      sinh: () => call('cosh', a),
      cosh: () => call('sinh', a),
      tan: () => neg(call('ln', call('abs', call('cos', a)))),
      sqrt: () => bin('*', bin('/', num(2), num(3)), bin('^', a, bin('/', num(3), num(2)))),
      cbrt: () => bin('*', bin('/', num(3), num(4)), bin('^', a, bin('/', num(4), num(3)))),
    };
    return table[n.name] ? over(table[n.name](), k) : null;
  }
  return null;
}

function factors(n, out = []) {
  if (n.type === 'bin' && n.op === '*') {
    factors(n.left, out);
    factors(n.right, out);
  } else out.push(n);
  return out;
}

/**
 * Substitution: ∫ c · g′(v) · f(g(v)) dv = c · ∫ f(u) du at u = g(v), for an outer factor f(g) (a function of g, a
 * power of g, or a constant to the power g) and the other factors equal to c · g′ with c free of v.
 */
function chainRule(outer, other, v) {
  let g;
  let make;
  if (outer.type === 'fn' && !outer.base && !outer.index) [g, make] = [outer.arg, (u) => call(outer.name, u)];
  else if (outer.type === 'bin' && outer.op === '^' && !dependsOn(outer.right, v)) [g, make] = [outer.left, (u) => bin('^', u, outer.right)];
  else if (outer.type === 'bin' && outer.op === '^' && !dependsOn(outer.left, v)) [g, make] = [outer.right, (u) => bin('^', outer.left, u)];
  else return null;
  const dg = deriv(g, v);
  if (isZero(dg)) return null;
  const c = simplify(bin('/', other, dg));
  if (dependsOn(c, v)) return null;
  const U = '_u';
  const s = single(make(V(U)), U);
  return s && bin('*', c, subst(s, { [U]: g }));
}

function integrate(n, v) {
  if (!dependsOn(n, v)) return bin('*', n, V(v));
  if (n.type === 'neg') {
    const a = integrate(n.arg, v);
    return a && neg(a);
  }
  if (n.type === 'bin' && (n.op === '+' || n.op === '-')) {
    const a = integrate(n.left, v);
    const b = a && integrate(n.right, v);
    return b && bin(n.op, a, b);
  }
  if (n.type === 'bin' && n.op === '/') {
    if (!dependsOn(n.right, v)) {
      const a = integrate(n.left, v);
      return a && bin('/', a, n.right);
    }
    // N / D = N · D^(−1): a logarithm or a power once N is a multiple of D′ (x / (x² + y²) → ln(x² + y²) / 2)
    const D = n.right;
    const outer = D.type === 'bin' && D.op === '^' && !dependsOn(D.right, v) ? bin('^', D.left, simplify(neg(D.right))) : bin('^', D, num(-1));
    return chainRule(outer, n.left, v);
  }
  if (n.type === 'bin' && n.op === '*') {
    const fs = factors(n);
    const dep = fs.filter((f) => dependsOn(f, v));
    const rest = fs.filter((f) => !dependsOn(f, v));
    let core = null;
    if (dep.length === 1) core = dep[0].type === 'bin' && (dep[0].op === '+' || dep[0].op === '-' || dep[0].op === '/') ? integrate(dep[0], v) : single(dep[0], v);
    else {
      // a product of powers of v alone: v · v² → v³
      const e = dep.reduce((s, f) => (s === null ? null : f.type === 'var' && f.name === v ? s + 1 : f.type === 'bin' && f.op === '^' && f.left.type === 'var' && f.left.name === v && numValue(f.right) !== null ? s + numValue(f.right) : null), 0);
      if (e !== null) core = single(bin('^', V(v), num(e)), v);
      // otherwise one factor may be f(g(v)) and the rest a multiple of g′(v): x e^(x²) → e^(x²) / 2
      for (let i = 0; !core && i < dep.length; i++) core = chainRule(dep[i], dep.filter((_, k) => k !== i).reduce((s, f) => bin('*', s, f)), v);
    }
    if (!core) return null;
    return rest.length ? bin('*', rest.reduce((s, f) => bin('*', s, f)), core) : core;
  }
  return single(n, v);
}

/** u^(1/2) written as √u (display only; the value is the same). */
function roots(n) {
  if (n.type === 'bin' && n.op === '^' && numValue(n.right) === 0.5) return call('sqrt', roots(n.left));
  const out = { ...n };
  for (const k of ['arg', 'left', 'right', 'base', 'index']) if (n[k]) out[k] = roots(n[k]);
  return out;
}

/** ∫ node dv (no constant), simplified, or null when the small table doesn't cover it. */
export function antideriv(node, v) {
  const out = integrate(simplify(node), v);
  return out && roots(simplify(out));
}

/** Every variable name in a node. */
function names(n, out = new Set()) {
  if (n.type === 'var') out.add(n.name);
  for (const k of ['arg', 'left', 'right', 'base', 'index']) if (n[k]) names(n[k], out);
  return out;
}

/**
 * Whether two nodes take the same values (checked at a dozen spread-out points, every variable and parameter
 * between ±0.3 and ±2.3): catches the cancellations the simplifier misses ((u^(1/2))² against u, |u|² against u²).
 */
export function sameValues(a, b) {
  const vs = [...new Set([...names(a), ...names(b)])];
  const fa = fn(a, vs);
  const fb = fn(b, vs);
  let seen = 0;
  for (let i = 0; i < 12; i++) {
    const p = vs.map((_, k) => (k % 2 ? -1 : 1) * (0.3 + 2 * ((((i + 1) * 0.6180339887 + k * 0.4142135624) % 1 + 1) % 1)));
    const x = fa(...p);
    const y = fb(...p);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (Math.abs(x - y) > 1e-9 * Math.max(1, Math.abs(x), Math.abs(y))) return false;
    seen++;
  }
  return seen >= 4;
}

/**
 * A potential φ with ∇φ = F, found the textbook way: φ = ∫ P dx, then each further component adds the integral of
 * what ∂φ/∂(that variable) still misses. Only meaningful when F is conservative; the result is not checked here
 * (isPotential does that on a grid), and null means the integration table ran out.
 */
export function potential(F, vars) {
  let phi = antideriv(F[0], vars[0]);
  if (!phi) return null;
  for (let i = 1; i < F.length; i++) {
    const dphi = deriv(phi, vars[i]);
    if (sameValues(F[i], dphi)) continue;
    let rest = simplify(bin('-', F[i], dphi));
    // for a conservative field what is left no longer depends on the earlier variables; set them to 0 if it still
    // shows them (cancellation the simplifier missed) and let isPotential judge
    if (vars.slice(0, i).some((w) => dependsOn(rest, w))) rest = simplify(subst(rest, Object.fromEntries(vars.slice(0, i).map((w) => [w, num(0)]))));
    if (isZero(rest)) continue;
    const g = antideriv(rest, vars[i]);
    if (!g) return null;
    phi = simplify(bin('+', phi, g));
  }
  return roots(phi);
}

/** ∇φ = F (compiled F, φ a node with parameters bound) at the centres of a grid over `box`. */
export function isPotential(phi, F, vars, box, n = 5) {
  const ph = fn(phi, vars);
  const gs = vars.map((v) => fn(deriv(phi, v), vars));
  let checked = 0;
  for (const p of gridPoints(box, n)) {
    const f = F(...p);
    const g = gs.map((d) => d(...p));
    if (!Number.isFinite(ph(...p)) || !f.every(Number.isFinite) || !g.every(Number.isFinite)) continue;
    const scale = Math.max(1, norm(f));
    if (f.some((x, i) => Math.abs(x - g[i]) > 1e-7 * scale)) return false;
    checked++;
  }
  return checked > 0;
}
