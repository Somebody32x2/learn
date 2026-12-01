/**
 * Geometric and wave optics for the optics bench.
 *
 *   thinLens(f, dO, hO = 1) → { di, m, hi, real, upright, infinite, power }   1/f = 1/d_o + 1/d_i (mirrors too)
 *   principalRays(f, dO, h) → [{ id, from, hit, dir, through }]                the three principal rays, "unfolded"
 *   snell(n1, n2, theta1) → { theta2, tir, critical, brewster, Rs, Rp, R, T }  refraction at a flat interface
 *   criticalAngle(n1, n2) → radians | null
 *   slitIntensity({ lambda, d, a, N, L, envelope }) → (y) → I / I0           N slits of width a, spacing d
 *   fringeSpacing(lambda, L, d) → λL/d
 *   maxima / envelopeZeros / interferenceZeros(opts, Y) → [{ m, y }]           positions on the screen within ±Y
 *   samplePattern(opts, Y, n) → [[y, I], …]                                     samples with every maximum included
 *   wavelengthRGB(nm) → [r, g, b] (0–255), colourName(nm)
 *
 * Lengths are in any one unit (the bench uses cm for lenses and metres for slits); angles in radians.
 *
 * Sign convention (thin lens and mirror alike): f > 0 converging lens / concave mirror, f < 0 diverging lens /
 * convex mirror; d_o > 0 for a real object; d_i > 0 is a real image (behind a lens, in front of a mirror), d_i < 0
 * a virtual one; m = −d_i / d_o, m > 0 upright.
 */

const EPS = 1e-12;

export function thinLens(f, dO, hO = 1) {
  if (!f || !Number.isFinite(f)) throw new Error('The focal length must be a non-zero number.');
  if (!(dO > 0)) throw new Error('The object distance must be positive.');
  const inv = 1 / f - 1 / dO;
  const infinite = Math.abs(inv) < EPS * Math.max(1 / Math.abs(f), 1 / dO) * 1e3;
  const di = infinite ? Infinity : 1 / inv;
  const m = infinite ? Infinity : -di / dO;
  return { di, m, hi: m * hO, real: !infinite && di > 0, upright: !infinite && m > 0, infinite, power: 1 / f };
}

/**
 * The three principal rays from the top of an object of height h at x = −d_o, the lens (or mirror) at x = 0.
 * Coordinates are "unfolded": for a mirror, mirror the outgoing part (x → −x) to draw it.
 *   parallel: comes in parallel to the axis, leaves through (or as if from) F' = (f, 0)
 *   centre:   through the centre of the lens (the vertex of a mirror), undeviated
 *   focal:    comes in through (or aimed at) F = (−f, 0), leaves parallel; null when the object sits at F
 * Each ray: from (object tip), hit (on the lens), dir (unit outgoing direction, going right), and `through`, the focal
 * point its incoming or outgoing line passes through.
 */
export function principalRays(f, dO, h) {
  const img = thinLens(f, dO, h);
  const unit = (x, y) => {
    const L = Math.hypot(x, y);
    return [x / L, y / L];
  };
  const P = [-dO, h];
  const out = (hitY) => {
    if (img.infinite) return unit(dO, -h); // all leave parallel to the central ray
    const s = img.di > 0 ? 1 : -1;
    return unit(s * img.di, s * (img.hi - hitY));
  };
  const rays = [
    { id: 'parallel', from: P, hit: [0, h], dir: out(h), through: [f, 0] },
    { id: 'centre', from: P, hit: [0, 0], dir: out(0), through: null },
  ];
  if (Math.abs(dO - f) > EPS * Math.abs(f)) {
    const y3 = (h * f) / (f - dO);
    rays.push({ id: 'focal', from: P, hit: [0, y3], dir: [1, 0], through: [-f, 0] });
  }
  return rays;
}

export function criticalAngle(n1, n2) {
  return n1 > n2 ? Math.asin(n2 / n1) : null;
}

export function snell(n1, n2, theta1) {
  if (!(n1 > 0) || !(n2 > 0)) throw new Error('Refractive indices must be positive.');
  const s2 = (n1 / n2) * Math.sin(theta1);
  const critical = criticalAngle(n1, n2);
  const brewster = Math.atan(n2 / n1);
  if (Math.abs(s2) > 1) return { theta2: null, tir: true, critical, brewster, Rs: 1, Rp: 1, R: 1, T: 0 };
  const theta2 = Math.asin(s2);
  const c1 = Math.cos(theta1);
  const c2 = Math.cos(theta2);
  const rs = (n1 * c1 - n2 * c2) / (n1 * c1 + n2 * c2);
  const rp = (n1 * c2 - n2 * c1) / (n1 * c2 + n2 * c1);
  const Rs = rs * rs;
  const Rp = rp * rp;
  const R = (Rs + Rp) / 2;
  return { theta2, tir: false, critical, brewster, Rs, Rp, R, T: 1 - R };
}

/** Unpolarised reflectance at incidence angle theta1 (1 past the critical angle). */
export const reflectance = (n1, n2, theta1) => snell(n1, n2, theta1).R;

// ---------------------------------------------------------------- slits and gratings

const sinc2 = (b) => (Math.abs(b) < 1e-8 ? 1 : (Math.sin(b) / b) ** 2);

/** N-slit factor (sin Nα / N sin α)², 1 at every principal maximum. */
function arrayFactor(alpha, N) {
  if (N <= 1) return 1;
  const s = Math.sin(alpha);
  if (Math.abs(s) < 1e-9) return 1;
  const r = Math.sin(N * alpha) / (N * s);
  return r * r;
}

/** sin θ of the point y on a screen at distance L (exact, not small-angle). */
export const sinAt = (y, L) => y / Math.hypot(y, L);
/** The screen position of angle θ given by its sine. */
export const yAt = (s, L) => (L * s) / Math.sqrt(1 - s * s);

/**
 * I(y) / I0 for N slits of width a at spacing d (envelope: false treats the slits as infinitely narrow).
 * I = sinc²(π a sinθ / λ) · (sin(Nπ d sinθ/λ) / (N sin(π d sinθ/λ)))², with N = 2 the familiar cos² form.
 */
export function slitIntensity({ lambda, d, a, N = 2, L, envelope = true }) {
  const kd = (Math.PI * d) / lambda;
  const ka = (Math.PI * a) / lambda;
  return (y) => {
    const s = sinAt(y, L);
    return (envelope ? sinc2(ka * s) : 1) * arrayFactor(kd * s, N);
  };
}

/** Single-slit envelope sinc²(π a sinθ / λ) alone. */
export function envelopeIntensity({ lambda, a, L }) {
  const ka = (Math.PI * a) / lambda;
  return (y) => sinc2(ka * sinAt(y, L));
}

export const fringeSpacing = (lambda, L, d) => (lambda * L) / d;

/** Principal maxima d sinθ = mλ within |y| ≤ Y (only m = 0 for a single slit). */
export function maxima({ lambda, d, N = 2, L }, Y) {
  if (N <= 1) return [{ m: 0, y: 0 }];
  const out = [];
  const top = Math.floor(d / lambda - 1e-12);
  for (let m = -top; m <= top; m++) {
    const y = yAt((m * lambda) / d, L);
    if (Math.abs(y) <= Y * (1 + 1e-12)) out.push({ m, y });
  }
  return out;
}

/** Dark fringes of the single-slit envelope a sinθ = pλ (p ≠ 0) within |y| ≤ Y. */
export function envelopeZeros({ lambda, a, L }, Y) {
  const out = [];
  for (let p = 1; p * lambda < a; p++) {
    const y = yAt((p * lambda) / a, L);
    if (y > Y) break;
    out.push({ m: -p, y: -y }, { m: p, y });
  }
  return out.sort((u, v) => u.y - v.y);
}

/** Zeros of the N-slit factor: d sinθ = (k/N)λ with k not a multiple of N, within |y| ≤ Y. */
export function interferenceZeros({ lambda, d, N = 2, L }, Y) {
  if (N <= 1) return [];
  const out = [];
  for (let k = 1; (k * lambda) / (N * d) < 1; k++) {
    if (k % N === 0) continue;
    const y = yAt((k * lambda) / (N * d), L);
    if (y > Y) break;
    out.push({ m: -k / N, y: -y }, { m: k / N, y });
  }
  return out.sort((u, v) => u.y - v.y);
}

/** Orders m that fall on a zero of the envelope (d/a = m/p): present in theory, missing on the screen. */
export function missingOrders({ lambda, d, a, N = 2 }) {
  if (N <= 1) return [];
  const out = [];
  const top = Math.floor(d / lambda - 1e-12);
  for (let m = 1; m <= top; m++) {
    const p = (m * a) / d;
    if (Math.abs(p - Math.round(p)) < 1e-9 && Math.round(p) >= 1) out.push(m);
  }
  return out;
}

/** n samples of I(y) on [−Y, Y], with each principal maximum added so no peak is missed. Sorted by y. */
export function samplePattern(opts, Y, n) {
  const I = slitIntensity(opts);
  const ys = [];
  for (let i = 0; i < n; i++) ys.push(-Y + (2 * Y * i) / (n - 1));
  for (const { y } of maxima(opts, Y)) ys.push(y);
  ys.sort((u, v) => u - v);
  return ys.map((y) => [y, I(y)]);
}

// ---------------------------------------------------------------- colour of light

/** Approximate sRGB colour of monochromatic light (after Dan Bruton), dimmed toward the edges of vision. */
export function wavelengthRGB(nm) {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) [r, g, b] = [-(nm - 440) / 60, 0, 1];
  else if (nm >= 440 && nm < 490) [r, g, b] = [0, (nm - 440) / 50, 1];
  else if (nm >= 490 && nm < 510) [r, g, b] = [0, 1, -(nm - 510) / 20];
  else if (nm >= 510 && nm < 580) [r, g, b] = [(nm - 510) / 70, 1, 0];
  else if (nm >= 580 && nm < 645) [r, g, b] = [1, -(nm - 645) / 65, 0];
  else if (nm >= 645 && nm <= 780) [r, g, b] = [1, 0, 0];
  let k = 0;
  if (nm >= 380 && nm < 420) k = 0.3 + (0.7 * (nm - 380)) / 40;
  else if (nm >= 420 && nm <= 700) k = 1;
  else if (nm > 700 && nm <= 780) k = 0.3 + (0.7 * (780 - nm)) / 80;
  const c = (x) => Math.round(255 * (x > 0 ? (x * k) ** 0.8 : 0));
  return [c(r), c(g), c(b)];
}

export function colourName(nm) {
  if (nm < 380) return 'ultraviolet';
  if (nm < 450) return 'violet';
  if (nm < 485) return 'blue';
  if (nm < 500) return 'cyan';
  if (nm < 565) return 'green';
  if (nm < 590) return 'yellow';
  if (nm < 625) return 'orange';
  if (nm <= 750) return 'red';
  return 'infrared';
}
