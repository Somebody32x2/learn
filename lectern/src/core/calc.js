/**
 * Numeric calculus for authors: compute figures and answer keys, never type them. Pure and deterministic.
 * Functions of several variables take positional arguments, f(x, y, z); points are arrays [x, y, z].
 *
 * Sampling
 *   linspace(a, b, n) → n evenly spaced numbers from a to b (inclusive)
 * Integrals (adaptive Simpson; `opts.tol` absolute error target, default 1e-10 in 1D)
 *   integrate(f, a, b, opts) → ∫_a^b f(x) dx
 *   integrate2(f, xa, xb, ya, yb, opts) → ∫_xa^xb ∫_ya(x)^yb(x) f(x, y) dy dx      (ya, yb numbers or functions of x)
 *   integrate3(f, xa, xb, ya, yb, za, zb, opts) → ∫∫∫ f(x, y, z) dz dy dx          (za, zb numbers or f(x, y))
 * Derivatives (central differences, error ~1e-9 for smooth f of moderate size)
 *   diff(f, x, order = 1) → f'(x) (order 1 or 2)
 *   partial(f, p, i) → ∂f/∂x_i at the point p;  gradient(f, p) → ∇f(p);  hessian(f, p) → matrix of 2nd partials
 *   jacobian(F, p) → matrix ∂F_i/∂x_j for F(...p) → array (derivative matrix DF, change of variables)
 * Roots
 *   newton(f, x0, opts) → a root near x0 (opts.df, tol 1e-12, maxIter 60); throws when it fails to converge
 *   bisect(f, a, b, opts) → a root in [a, b] (needs a sign change; throws otherwise)
 *   newtonN(F, p0, opts) → a zero of F: R^n → R^n near p0 (critical points, Lagrange systems)
 * Curves and surfaces (r(t) → [x, y, z]; Φ(u, v) → [x, y, z]; F(x, y, z) → vector; f scalar)
 *   arcLength(r, a, b) → ∫ |r'(t)| dt
 *   scalarLineIntegral(f, r, a, b) → ∫_C f ds;  lineIntegral(F, r, a, b) → ∫_C F · dr
 *   surfaceArea(Φ, ua, ub, va, vb) → ∬ |Φ_u × Φ_v| du dv
 *   surfaceIntegral(f, Φ, ua, ub, va, vb) → ∬_S f dS;  flux(F, Φ, ua, ub, va, vb) → ∬_S F · (Φ_u × Φ_v) du dv
 *   (va, vb may be functions of u)
 * Contours
 *   marchingSquares(f, box, level, n) → [[[x, y], …], …] polylines of f(x, y) = level; box [x0, x1, y0, y1],
 *   n cells per side (or [nx, ny]); closed loops repeat their first point at the end
 * Vectors (any length unless noted)
 *   dot(a, b), cross(a, b) (3D), norm(a), add(a, b), sub(a, b), scale(k, a), unit(a)
 * TeX for answer keys and captions
 *   texNum(x) → '\\frac{3}{4}', '-\\frac{\\pi}{2}', '2\\sqrt{3}', or a 4-significant-digit decimal
 *   texVec(v) → '\\left\\langle 1, -\\frac{1}{2}, 0 \\right\\rangle' (numbers through texNum, strings kept)
 */

// ---------------------------------------------------------------- sampling

export function linspace(a, b, n) {
  if (n <= 1) return [a];
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? b : a + ((b - a) * i) / (n - 1)));
}

// ---------------------------------------------------------------- integrals

const valueAt = (bound, ...args) => (typeof bound === 'function' ? bound(...args) : bound);

/** Adaptive Simpson on [a, b]. */
export function integrate(f, a, b, { tol = 1e-10, maxDepth = 40 } = {}) {
  if (a === b) return 0;
  const fa = f(a);
  const fb = f(b);
  const m = (a + b) / 2;
  const fm = f(m);
  const whole = ((b - a) / 6) * (fa + 4 * fm + fb);
  // start from a few panels so a symmetric integrand can't fool the first estimate
  const panels = 4;
  let sum = 0;
  const h = (b - a) / panels;
  for (let i = 0; i < panels; i++) {
    const x0 = a + i * h;
    const x1 = i === panels - 1 ? b : x0 + h;
    const y0 = i === 0 ? fa : f(x0);
    const y1 = i === panels - 1 ? fb : f(x1);
    const xm = (x0 + x1) / 2;
    const ym = f(xm);
    const s = ((x1 - x0) / 6) * (y0 + 4 * ym + y1);
    sum += step(f, x0, x1, y0, ym, y1, s, tol / panels, maxDepth);
  }
  return Number.isFinite(sum) ? sum : whole;
}

function step(f, a, b, fa, fm, fb, whole, tol, depth) {
  const m = (a + b) / 2;
  const lm = (a + m) / 2;
  const rm = (m + b) / 2;
  const flm = f(lm);
  const frm = f(rm);
  const left = ((m - a) / 6) * (fa + 4 * flm + fm);
  const right = ((b - m) / 6) * (fm + 4 * frm + fb);
  const delta = left + right - whole;
  if (depth <= 0 || Math.abs(delta) <= 15 * tol) return left + right + delta / 15;
  return step(f, a, m, fa, flm, fm, left, tol / 2, depth - 1) + step(f, m, b, fm, frm, fb, right, tol / 2, depth - 1);
}

/** ∫_xa^xb ∫_ya(x)^yb(x) f(x, y) dy dx. */
export function integrate2(f, xa, xb, ya, yb, { tol = 1e-8 } = {}) {
  const inner = (x) => integrate((y) => f(x, y), valueAt(ya, x), valueAt(yb, x), { tol: tol / 10, maxDepth: 30 });
  return integrate(inner, xa, xb, { tol, maxDepth: 30 });
}

/** ∫_xa^xb ∫_ya(x)^yb(x) ∫_za(x,y)^zb(x,y) f(x, y, z) dz dy dx. */
export function integrate3(f, xa, xb, ya, yb, za, zb, { tol = 1e-6 } = {}) {
  const inner = (x) => integrate2((y, z) => f(x, y, z), valueAt(ya, x), valueAt(yb, x), (y) => valueAt(za, x, y), (y) => valueAt(zb, x, y), { tol: tol / 10 });
  return integrate(inner, xa, xb, { tol, maxDepth: 25 });
}

// ---------------------------------------------------------------- derivatives

const stepFor = (x, h) => h * Math.max(1, Math.abs(x));

/** f'(x) (5-point stencil) or f''(x) with order 2. */
export function diff(f, x, order = 1) {
  if (order === 2) {
    const h = stepFor(x, 1e-3);
    return (-f(x + 2 * h) + 16 * f(x + h) - 30 * f(x) + 16 * f(x - h) - f(x - 2 * h)) / (12 * h * h);
  }
  const h = stepFor(x, 1e-3);
  return (-f(x + 2 * h) + 8 * f(x + h) - 8 * f(x - h) + f(x - 2 * h)) / (12 * h);
}

const along = (p, i, t) => p.map((v, j) => (j === i ? v + t : v));

/** ∂f/∂x_i at p (f takes positional arguments). */
export function partial(f, p, i) {
  return diff((t) => f(...along(p, i, t - p[i])), p[i]);
}

export function gradient(f, p) {
  return p.map((_, i) => partial(f, p, i));
}

/** Matrix of second partials at p. */
export function hessian(f, p) {
  const n = p.length;
  const H = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    H[i][i] = diff((t) => f(...along(p, i, t - p[i])), p[i], 2);
    for (let j = i + 1; j < n; j++) {
      const hi = stepFor(p[i], 1e-4);
      const hj = stepFor(p[j], 1e-4);
      const at = (si, sj) => f(...p.map((v, k) => (k === i ? v + si * hi : k === j ? v + sj * hj : v)));
      H[i][j] = H[j][i] = (at(1, 1) - at(1, -1) - at(-1, 1) + at(-1, -1)) / (4 * hi * hj);
    }
  }
  return H;
}

/** Derivative matrix of F(...p) → array: rows are components, columns variables. */
export function jacobian(F, p) {
  const m = F(...p).length;
  const cols = p.map((_, j) => {
    const h = stepFor(p[j], 1e-3);
    const at = (s) => F(...along(p, j, s * h));
    const [a2, a1, b1, b2] = [at(2), at(1), at(-1), at(-2)];
    return Array.from({ length: m }, (_, i) => (-a2[i] + 8 * a1[i] - 8 * b1[i] + b2[i]) / (12 * h));
  });
  return Array.from({ length: m }, (_, i) => cols.map((c) => c[i]));
}

// ---------------------------------------------------------------- roots

export function newton(f, x0, { df, tol = 1e-12, maxIter = 60 } = {}) {
  let x = x0;
  for (let k = 0; k < maxIter; k++) {
    const fx = f(x);
    const d = df ? df(x) : diff(f, x);
    if (!Number.isFinite(fx) || !Number.isFinite(d) || d === 0) break;
    const next = x - fx / d;
    if (Math.abs(next - x) <= tol * Math.max(1, Math.abs(next))) return next;
    x = next;
  }
  throw new Error(`newton: no convergence from ${x0}`);
}

export function bisect(f, a, b, { tol = 1e-13, maxIter = 200 } = {}) {
  let fa = f(a);
  const fb = f(b);
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (Math.sign(fa) === Math.sign(fb)) throw new Error('bisect: f(a) and f(b) have the same sign');
  for (let k = 0; k < maxIter && Math.abs(b - a) > tol * Math.max(1, Math.abs(a)); k++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (fm === 0) return m;
    if (Math.sign(fm) === Math.sign(fa)) {
      a = m;
      fa = fm;
    } else b = m;
  }
  return (a + b) / 2;
}

/** Solves A x = b by Gaussian elimination with partial pivoting (small dense systems). */
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-300) throw new Error('newtonN: singular Jacobian');
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const k = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let j = r + 1; j < n; j++) s -= M[r][j] * x[j];
    x[r] = s / M[r][r];
  }
  return x;
}

export function newtonN(F, p0, { tol = 1e-12, maxIter = 60 } = {}) {
  let p = p0.slice();
  for (let k = 0; k < maxIter; k++) {
    const Fp = F(...p);
    const dx = solve(jacobian(F, p), Fp.map((v) => -v));
    p = p.map((v, i) => v + dx[i]);
    if (norm(dx) <= tol * Math.max(1, norm(p))) return p;
  }
  throw new Error('newtonN: no convergence');
}

// ---------------------------------------------------------------- curves and surfaces

/** r'(t) componentwise. */
const velocity = (r, t) => {
  const h = stepFor(t, 1e-3);
  const [a2, a1, b1, b2] = [r(t + 2 * h), r(t + h), r(t - h), r(t - 2 * h)];
  return a2.map((_, i) => (-a2[i] + 8 * a1[i] - 8 * b1[i] + b2[i]) / (12 * h));
};

export function arcLength(r, a, b, opts) {
  return integrate((t) => norm(velocity(r, t)), a, b, opts);
}

export function scalarLineIntegral(f, r, a, b, opts) {
  return integrate((t) => f(...r(t)) * norm(velocity(r, t)), a, b, opts);
}

export function lineIntegral(F, r, a, b, opts) {
  return integrate((t) => dot(F(...r(t)), velocity(r, t)), a, b, opts);
}

/** Φ_u × Φ_v at (u, v). */
function normalOf(Phi, u, v) {
  const Pu = velocity((s) => Phi(s, v), u);
  const Pv = velocity((s) => Phi(u, s), v);
  return cross(Pu, Pv);
}

export function surfaceArea(Phi, ua, ub, va, vb, opts) {
  return integrate2((u, v) => norm(normalOf(Phi, u, v)), ua, ub, va, vb, opts);
}

export function surfaceIntegral(f, Phi, ua, ub, va, vb, opts) {
  return integrate2((u, v) => f(...Phi(u, v)) * norm(normalOf(Phi, u, v)), ua, ub, va, vb, opts);
}

export function flux(F, Phi, ua, ub, va, vb, opts) {
  return integrate2((u, v) => dot(F(...Phi(u, v)), normalOf(Phi, u, v)), ua, ub, va, vb, opts);
}

// ---------------------------------------------------------------- contours

/**
 * Level curves of f(x, y) = level on the box [x0, x1, y0, y1] with n cells per side (or [nx, ny]). Edges are
 * linearly interpolated; saddle cells are split by the value at the cell centre. Segments are joined into
 * polylines; closed loops end with their first point.
 */
export function marchingSquares(f, box, level = 0, n = 48) {
  const [x0, x1, y0, y1] = box;
  const [nx, ny] = Array.isArray(n) ? n : [n, n];
  const dx = (x1 - x0) / nx;
  const dy = (y1 - y0) / ny;
  const V = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => f(x0 + i * dx, y0 + j * dy) - level));
  // edge ids: horizontal edge (i, j)→(i+1, j) is `h:i:j`, vertical (i, j)→(i, j+1) is `v:i:j`
  const pointOn = (id) => {
    const [kind, si, sj] = id.split(':');
    const i = +si;
    const j = +sj;
    const a = V[j][i];
    const b = kind === 'h' ? V[j][i + 1] : V[j + 1][i];
    const t = a === b ? 0.5 : a / (a - b);
    return kind === 'h' ? [x0 + (i + t) * dx, y0 + j * dy] : [x0 + i * dx, y0 + (j + t) * dy];
  };
  const segs = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = V[j][i];
      const b = V[j][i + 1];
      const c = V[j + 1][i + 1];
      const d = V[j + 1][i];
      if (![a, b, c, d].every(Number.isFinite)) continue;
      const code = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0);
      if (code === 0 || code === 15) continue;
      const B = `h:${i}:${j}`; // bottom
      const R = `v:${i + 1}:${j}`; // right
      const T = `h:${i}:${j + 1}`; // top
      const L = `v:${i}:${j}`; // left
      const centre = (a + b + c + d) / 4 > 0;
      switch (code) {
        case 1: case 14: segs.push([L, B]); break;
        case 2: case 13: segs.push([B, R]); break;
        case 3: case 12: segs.push([L, R]); break;
        case 4: case 11: segs.push([R, T]); break;
        case 6: case 9: segs.push([B, T]); break;
        case 7: case 8: segs.push([L, T]); break;
        case 5: if (centre) segs.push([L, T], [B, R]); else segs.push([L, B], [R, T]); break;
        case 10: if (centre) segs.push([L, B], [R, T]); else segs.push([L, T], [B, R]); break;
      }
    }
  }
  // join segments sharing edge ids
  const byEdge = new Map();
  segs.forEach((s, k) => s.forEach((e) => (byEdge.get(e) ?? byEdge.set(e, []).get(e)).push(k)));
  const used = new Array(segs.length).fill(false);
  const lines = [];
  const walk = (start, chain) => {
    let cur = start;
    for (;;) {
      const nextSeg = (byEdge.get(cur) ?? []).find((k) => !used[k]);
      if (nextSeg === undefined) return;
      used[nextSeg] = true;
      const [p, q] = segs[nextSeg];
      cur = p === cur ? q : p;
      chain.push(cur);
    }
  };
  for (let k = 0; k < segs.length; k++) {
    if (used[k]) continue;
    used[k] = true;
    const forward = [segs[k][0], segs[k][1]];
    walk(segs[k][1], forward);
    const backward = [];
    if (forward[forward.length - 1] !== forward[0]) walk(segs[k][0], backward);
    const ids = [...backward.reverse(), ...forward];
    lines.push(ids.map(pointOn));
  }
  return lines;
}

// ---------------------------------------------------------------- vectors

export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => Math.hypot(...a);
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
export const scale = (k, a) => a.map((x) => k * x);
export const unit = (a) => scale(1 / norm(a), a);

// ---------------------------------------------------------------- TeX

/** p/q with q ≤ maxDen when x is (numerically) that fraction, else null. */
function rational(x, maxDen = 64) {
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return [p, q];
  }
  return null;
}

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** "p/q · sym" in TeX for integers p, q > 0 (sym '' for none). */
function fracTex(p, q, sym = '') {
  const g = gcd(p, q) || 1;
  p /= g;
  q /= g;
  const sign = p < 0 ? '-' : '';
  const n = Math.abs(p);
  const top = sym ? (n === 1 ? sym : `${n}${sym}`) : String(n);
  return q === 1 ? `${sign}${top}` : `${sign}\\frac{${top}}{${q}}`;
}

/**
 * TeX of a computed number: exact-looking forms when x is p/q, p/q·π, p/q·√k (k = 2, 3, 5, 6, 7) or p/q·e;
 * otherwise 4 significant digits.
 */
export function texNum(x) {
  if (!Number.isFinite(x)) return x > 0 ? '\\infty' : x < 0 ? '-\\infty' : '\\text{undefined}';
  if (Math.abs(x) < 1e-12) return '0';
  const r = rational(x);
  if (r) return fracTex(r[0], r[1]);
  for (const [k, sym] of [[Math.PI, '\\pi'], [Math.SQRT2, '\\sqrt{2}'], [Math.sqrt(3), '\\sqrt{3}'], [Math.sqrt(5), '\\sqrt{5}'], [Math.sqrt(6), '\\sqrt{6}'], [Math.sqrt(7), '\\sqrt{7}'], [Math.E, 'e'], [Math.PI * Math.PI, '\\pi^2'], [Math.PI * Math.SQRT2, '\\sqrt{2}\\,\\pi'], [Math.PI * Math.sqrt(3), '\\sqrt{3}\\,\\pi']]) {
    const s = rational(x / k, 24);
    if (s) return fracTex(s[0], s[1], sym);
  }
  return String(Number(x.toPrecision(4)));
}

/** ⟨a, b, c⟩ in TeX; numbers go through texNum, strings are TeX already. */
export function texVec(v) {
  return `\\left\\langle ${v.map((x) => (typeof x === 'number' ? texNum(x) : String(x))).join(', ')} \\right\\rangle`;
}
