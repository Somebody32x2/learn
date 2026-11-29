/**
 * Calculus III in 3D: surfaces, curves, slices, tangent planes, solids, volume elements, coordinate constructions
 * and vector fields, all on a canvas space (`s.space3d(…)`, viz/space.js) and all animated on the stage clock.
 *
 *   const sp = s.space3d({ range: [[-3, 3], [-3, 3], [-1, 5]], floor: true });
 *   const S = sp.surface((x, y) => 4 - x * x - y * y, { domain: { disk: 2 }, colorBy: 'height' });
 *   await S.grow();  const tr = S.sliceCurve('x', 1);  await tr.draw();  await tr.moveTo(-1);
 *   const T = sp.parametric(P.torus({ R: 2, r: 0.7 }), { color: C.purple });
 *
 * Every factory returns a Mob (fadeIn/fadeOut/indicate/recolor/draw/box) and lives inside the space, so camera
 * moves, fades and drag-to-orbit carry it. Full reference with examples: docs/viz-calc3d.md; demos:
 * viz/demos-calc3d.js (#/kit).
 *
 * Surfaces
 *   sp.surface(f | spec, { domain, res = 32, color, colorBy: 'height' | fn, opacity, mesh = 8, … Mesh3D opts })
 *       graph z = f(x, y) over domain: [x0, x1, y0, y1] (default: the box) | { disk: r, center } | { annulus: [r0, r1] }
 *       | { polar: { r: [r0, r1], theta: [a, b] } } (r ends may be functions of θ) | { x: [a, b], y: [g1, g2] } (type I,
 *       g may be functions of x) | { y: [c, d], x: [h1, h2] } (type II) | { region: (x, y) => bool, bounds }
 *   sp.parametric(Φ | spec, { u: [a, b], v: [c, d], res, edges, flip, … })   Φ(u, v) → [x, y, z]; presets in P
 *   Surface: grow({ along }), setFn(g, { duration }) morph (same grid), pt(a, b), partials(a, b), normal(a, b),
 *     sliceCurve(axis, value) → Trace (moveTo(value)), slice(axis, value) → { plane, trace, moveTo },
 *     contours(levels) → Contours (drop(), lift()), isoCurve('u' | 'v', value) → Trace, ghostLines(),
 *     patch(a0, a1, b0, b1), point(a, b), normalAt(a, b), tangentsAt(a, b), normals(), flux(F)
 * Curves     sp.curve(r, { t: [a, b] }) → Curve3D: draw()/trace(), marker(t) (moveT), tangentAt(t), projection(…)
 * Planes     sp.slicePlane({ axis, value }), sp.tangentPlane(S | f, [a, b]), sp.gradient(f, [a, b]),
 *            sp.planeIntercepts(a, b, c), sp.parallelogram(u, v), sp.angleArc(u, v)
 * Solids     sp.solid({ domain, top, bottom }) (stick, slab), sp.block(F), sp.cuboid(min, max), sp.parallelepiped(u, v, w),
 *            sp.columns(f, { domain, n }) (grow, refine), sp.region(domain), sp.boxElement, sp.cylWedge, sp.sphWedge
 * Coordinates sp.coordBox(p), sp.cylCoords([r, θ, z]), sp.sphCoords([ρ, θ, φ]), sp.label3d(p, tex)
 * Fields     sp.field(F, { grid }), sp.paddle(at, axis)
 */
import { C } from '../core/stage.js';
import { ease, lerp } from '../core/tween.js';
import { nums, anchorToward, setAnchor } from './shapes.js';
import { extendSpace, Obj3D, Group3D, Path3D, Seg3D, Vec3D, Dot3D, Mesh3D, Patch3D, project5, fillOf, rgbOf, cssColor, faceFill } from './space.js';

const TAU = 2 * Math.PI;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scl = (k, a) => [k * a[0], k * a[1], k * a[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const unit = (a) => scl(1 / (len(a) || 1), a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const clamp01 = (t) => clamp(t, 0, 1);
const fnOf = (g) => (typeof g === 'function' ? g : () => Number(g));
const AXIS = { x: 0, y: 1, z: 2 };
const axisIndex = (a) => (typeof a === 'number' ? a : AXIS[a]);

/** Tweens a numeric property (or array) of obj and calls apply() each frame. */
function tweenProp(obj, get, set, to, { duration = 900, delay = 0, ease: e = ease.inOut } = {}) {
  let from = null;
  return obj.clock.tween({
    duration,
    delay,
    ease: e,
    start: () => (from = get()),
    update: (t) => {
      from ??= get();
      set(Array.isArray(from) ? from.map((v, i) => lerp(v, to[i], t)) : lerp(from, to, t), t);
    },
  });
}

// ======================================================================================================
// Domains in the xy-plane
// ======================================================================================================

/**
 * A domain spec → { map(s, t) → [x, y] for s, t ∈ [0, 1], edges (real boundary edges of the unit square), mask?(s, t),
 * bounds [x0, x1, y0, y1], yRange?(x), xRange?(y) }.
 */
export function domainOf(d, sp) {
  if (!d || Array.isArray(d)) {
    const [x0, x1, y0, y1] = d ? nums(d) : [sp.lo[0], sp.hi[0], sp.lo[1], sp.hi[1]];
    return { map: (s, t) => [lerp(x0, x1, s), lerp(y0, y1, t)], edges: ['u0', 'u1', 'v0', 'v1'], bounds: [x0, x1, y0, y1], yRange: (x) => (x >= x0 - 1e-9 && x <= x1 + 1e-9 ? [y0, y1] : null), xRange: (y) => (y >= y0 - 1e-9 && y <= y1 + 1e-9 ? [x0, x1] : null) };
  }
  const [cx, cy] = d.center ? nums(d.center) : [0, 0];
  if (d.disk !== undefined || d.annulus) {
    const [r0, r1] = d.annulus ? nums(d.annulus) : [0, Number(d.disk)];
    const half = (r, x) => (Math.abs(x - cx) <= r ? Math.sqrt(r * r - (x - cx) ** 2) : null);
    return {
      map: (s, t) => {
        const r = lerp(r0, r1, s), a = TAU * t;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      },
      edges: r0 > 0 ? ['u0', 'u1'] : ['u1'],
      bounds: [cx - r1, cx + r1, cy - r1, cy + r1],
      yRange: r0 > 0 ? null : (x) => (half(r1, x) === null ? null : [cy - half(r1, x), cy + half(r1, x)]),
      xRange: r0 > 0 ? null : (y) => (half(r1, y - cy + cx) === null ? null : [cx - half(r1, y - cy + cx), cx + half(r1, y - cy + cx)]),
    };
  }
  if (d.polar) {
    const [ra, rb] = (d.polar.r ?? [0, 1]).map(fnOf);
    const [a, b] = nums(d.polar.theta ?? [0, TAU]);
    const full = Math.abs(b - a - TAU) < 1e-6;
    const r0zero = !(typeof d.polar.r?.[0] === 'function') && Number(d.polar.r?.[0] ?? 0) === 0;
    const edges = ['u1'];
    if (!r0zero) edges.push('u0');
    if (!full) edges.push('v0', 'v1');
    let R = 0;
    for (let i = 0; i <= 64; i++) R = Math.max(R, Math.abs(rb(lerp(a, b, i / 64))));
    return {
      map: (s, t) => {
        const th = lerp(a, b, t), r = lerp(ra(th), rb(th), s);
        return [cx + r * Math.cos(th), cy + r * Math.sin(th)];
      },
      edges,
      bounds: [cx - R, cx + R, cy - R, cy + R],
    };
  }
  const isFn = (g) => typeof g === 'function';
  if (d.x && d.y && !isFn(d.x[0]) && !isFn(d.x[1])) {
    const [a, b] = nums(d.x);
    const [g1, g2] = d.y.map(fnOf);
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i <= 64; i++) {
      const x = lerp(a, b, i / 64);
      y0 = Math.min(y0, g1(x), g2(x));
      y1 = Math.max(y1, g1(x), g2(x));
    }
    return { map: (s, t) => {
      const x = lerp(a, b, s);
      return [x, lerp(g1(x), g2(x), t)];
    }, edges: ['u0', 'u1', 'v0', 'v1'], bounds: [a, b, y0, y1], yRange: (x) => (x >= a - 1e-9 && x <= b + 1e-9 ? [g1(x), g2(x)] : null) };
  }
  if (d.x && d.y) {
    const [c, e] = nums(d.y);
    const [h1, h2] = d.x.map(fnOf);
    let x0 = Infinity, x1 = -Infinity;
    for (let i = 0; i <= 64; i++) {
      const y = lerp(c, e, i / 64);
      x0 = Math.min(x0, h1(y), h2(y));
      x1 = Math.max(x1, h1(y), h2(y));
    }
    return { map: (s, t) => {
      const y = lerp(c, e, t);
      return [lerp(h1(y), h2(y), s), y];
    }, edges: ['u0', 'u1', 'v0', 'v1'], bounds: [x0, x1, c, e], xRange: (y) => (y >= c - 1e-9 && y <= e + 1e-9 ? [h1(y), h2(y)] : null) };
  }
  if (d.region) {
    const [x0, x1, y0, y1] = d.bounds ? nums(d.bounds) : [sp.lo[0], sp.hi[0], sp.lo[1], sp.hi[1]];
    const map = (s, t) => [lerp(x0, x1, s), lerp(y0, y1, t)];
    return { map, edges: [], mask: (s, t) => d.region(...map(s, t)), bounds: [x0, x1, y0, y1], region: d.region };
  }
  throw new Error('unknown domain: use [x0, x1, y0, y1], { disk }, { annulus }, { polar }, { x, y } or { region }');
}

// ======================================================================================================
// Parametric presets
// ======================================================================================================

/** Moves a model built around the z-axis so that axis becomes `axis`, then shifts it to `center`. */
function place(fn, axis = 'z', center = [0, 0, 0]) {
  const c = nums(center);
  const perm = axis === 'x' ? (p) => [p[2], p[0], p[1]] : axis === 'y' ? (p) => [p[1], p[2], p[0]] : (p) => p;
  return (u, v) => add(perm(fn(u, v)), c);
}

/**
 * Parametric presets: P.<name>(opts) → spec { fn, u, v, edges, res } for sp.parametric (graph presets return
 * { graph, domain }). `axis` ('x' | 'y' | 'z') turns a surface of revolution to open along that axis, `center` moves
 * it. Angles in radians.
 */
export const P = {
  /** ρ = r: u = θ ∈ [0, 2π], v = φ ∈ [0, π] (φ from the north pole). */
  sphere: ({ r = 1, center, theta = [0, TAU], phi = [0, Math.PI] } = {}) => ({
    fn: place((t, f) => [r * Math.cos(t) * Math.sin(f), r * Math.sin(t) * Math.sin(f), r * Math.cos(f)], 'z', center),
    u: theta,
    v: phi,
    edges: [...(Math.abs(theta[1] - theta[0] - TAU) < 1e-9 ? [] : ['u0', 'u1']), ...(phi[0] > 1e-9 ? ['v0'] : []), ...(phi[1] < Math.PI - 1e-9 ? ['v1'] : [])],
    res: [40, 24],
    orient: -1,
  }),
  ellipsoid: ({ a = 1, b = 1, c = 1, center } = {}) => ({
    fn: place((t, f) => [a * Math.cos(t) * Math.sin(f), b * Math.sin(t) * Math.sin(f), c * Math.cos(f)], 'z', center),
    u: [0, TAU],
    v: [0, Math.PI],
    edges: [],
    res: [40, 24],
    orient: -1,
  }),
  /** r = radius around `axis`, from h[0] to h[1] along it: u = θ, v = height. */
  cylinder: ({ r = 1, h = [-1, 1], axis = 'z', center, theta = [0, TAU] } = {}) => ({
    fn: place((t, z) => [r * Math.cos(t), r * Math.sin(t), z], axis, center),
    u: theta,
    v: h,
    edges: [...(Math.abs(theta[1] - theta[0] - TAU) < 1e-9 ? [] : ['u0', 'u1']), 'v0', 'v1'],
    res: [40, 8],
  }),
  /** z² = k²(x² + y²) for z ∈ h (both nappes when h straddles 0): u = θ, v = z. */
  cone: ({ k = 1, h = [-2, 2], axis = 'z', center } = {}) => ({
    fn: place((t, z) => [(Math.abs(z) / k) * Math.cos(t), (Math.abs(z) / k) * Math.sin(t), z], axis, center),
    u: [0, TAU],
    v: h,
    edges: ['v0', 'v1'],
    res: [40, 20],
  }),
  /** The cone φ = phi (angle from the +z axis) out to ρ = rho: u = θ, v = ρ. */
  coneAngle: ({ phi = Math.PI / 4, rho = 2, center } = {}) => ({
    fn: place((t, p) => [p * Math.sin(phi) * Math.cos(t), p * Math.sin(phi) * Math.sin(t), p * Math.cos(phi)], 'z', center),
    u: [0, TAU],
    v: [0, rho],
    edges: ['v1'],
    res: [40, 12],
  }),
  /** z = a(x² + y²) up to z = h: u = θ, v = r. */
  paraboloid: ({ a = 1, h = 4, axis = 'z', center } = {}) => ({
    fn: place((t, r) => [r * Math.cos(t), r * Math.sin(t), a * r * r], axis, center),
    u: [0, TAU],
    v: [0, Math.sqrt(Math.abs(h / a))],
    edges: ['v1'],
    orient: -1,
    res: [40, 16],
  }),
  /** Hyperbolic paraboloid z = x²/a² − y²/b² over a rectangle (a graph). */
  saddle: ({ a = 1, b = 1, domain = [-2, 2, -2, 2] } = {}) => ({ graph: (x, y) => (x * x) / (a * a) - (y * y) / (b * b), domain }),
  /** x²/a² + y²/b² − z²/c² = 1 for z ∈ [−h, h]. */
  hyperboloid1: ({ a = 1, b = 1, c = 1, h = 2, axis = 'z', center } = {}) => {
    const S = Math.asinh(h / c);
    return { fn: place((t, s) => [a * Math.cosh(s) * Math.cos(t), b * Math.cosh(s) * Math.sin(t), c * Math.sinh(s)], axis, center), u: [0, TAU], v: [-S, S], edges: ['v0', 'v1'], res: [40, 16] };
  },
  /** −x²/a² − y²/b² + z²/c² = 1, the sheet z > 0 (sheet: −1 for the lower one), out to |z| = h. */
  hyperboloid2: ({ a = 1, b = 1, c = 1, h = 3, sheet = 1, axis = 'z', center } = {}) => {
    const S = Math.acosh(Math.max(1, h / c));
    return { fn: place((t, s) => [a * Math.sinh(s) * Math.cos(t), b * Math.sinh(s) * Math.sin(t), sheet * c * Math.cosh(s)], axis, center), u: [0, TAU], v: [0, S], edges: ['v1'], res: [40, 14], orient: sheet > 0 ? -1 : 1 };
  },
  /** Tube of radius r around a circle of radius R in the xy-plane: u = θ (around z), v = the tube angle. */
  torus: ({ R = 2, r = 0.7, axis = 'z', center } = {}) => ({
    fn: place((t, p) => [(R + r * Math.cos(p)) * Math.cos(t), (R + r * Math.cos(p)) * Math.sin(t), r * Math.sin(p)], axis, center),
    u: [0, TAU],
    v: [0, TAU],
    edges: [],
    res: [48, 20],
  }),
  /** (r cos θ, r sin θ, c θ): u = r ∈ [0, R], v = θ ∈ [0, 2π·turns]. */
  helicoid: ({ R = 2, turns = 1.5, c = 0.35, center } = {}) => ({
    fn: place((r, t) => [r * Math.cos(t), r * Math.sin(t), c * t], 'z', center),
    u: [0, R],
    v: [0, TAU * turns],
    edges: ['u1', 'v0', 'v1'],
    res: [10, 60],
  }),
  /** The disk of radius r in the plane z = z (axis turns it): u = θ, v = radius. */
  disk: ({ r = 1, z = 0, axis = 'z', center } = {}) => ({
    fn: place((t, s) => [s * Math.cos(t), s * Math.sin(t), z], axis, center),
    u: [0, TAU],
    v: [0, r],
    edges: ['v1'],
    orient: -1,
    res: [40, 6],
  }),
  /** The half-plane θ = theta (cylindrical/spherical coordinate surface): u = r ∈ [0, r], v = z ∈ h. */
  halfPlane: ({ theta = Math.PI / 4, r = 2, h = [-2, 2] } = {}) => ({
    fn: (s, z) => [s * Math.cos(theta), s * Math.sin(theta), z],
    u: [0, r],
    v: h,
    edges: ['u0', 'u1', 'v0', 'v1'],
    res: [6, 6],
  }),
  /**
   * A generalized cylinder: the curve s ↦ curve(s) (the other two coordinates, in x, y, z order) swept along `along`
   * over `extent`. z = y² along x: { curve: (s) => [s, s * s], s: [-2, 2], along: 'x', extent: [-2, 2] }.
   */
  genCylinder: ({ curve, s = [-2, 2], along = 'z', extent = [-2, 2] } = {}) => {
    const k = axisIndex(along);
    return {
      fn: (a, w) => {
        const c = curve(a);
        const p = [0, 0, 0];
        const others = [0, 1, 2].filter((i) => i !== k);
        p[others[0]] = c[0];
        p[others[1]] = c[1];
        p[k] = w;
        return p;
      },
      u: s,
      v: extent,
      edges: ['u0', 'u1', 'v0', 'v1'],
      res: [40, 6],
    };
  },
};

// ======================================================================================================
// Level sets on a sampled surface (marching squares)
// ======================================================================================================

/**
 * Polylines where scalar(p) = level on the grid G ((n + 1) × (m + 1) world points, row-major in v), cells kept by
 * keep(i, j). Saddle cells are split by their centre value.
 */
function levelLines(G, n, m, scalar, level, keep) {
  const N = (n + 1) * (m + 1);
  const S = new Float64Array(N);
  for (let q = 0; q < N; q++) S[q] = scalar(G[q * 3], G[q * 3 + 1], G[q * 3 + 2]) - level;
  const vid = (i, j) => j * (n + 1) + i;
  const pts = new Map();
  const edgePoint = (id) => {
    let p = pts.get(id);
    if (p) return p;
    const h = id % 2 === 0, base = id >> 1;
    const i = base % (n + 1), j = Math.floor(base / (n + 1));
    const a = vid(i, j), b = h ? vid(i + 1, j) : vid(i, j + 1);
    const t = S[a] / (S[a] - S[b]);
    p = [lerp(G[a * 3], G[b * 3], t), lerp(G[a * 3 + 1], G[b * 3 + 1], t), lerp(G[a * 3 + 2], G[b * 3 + 2], t)];
    pts.set(id, p);
    return p;
  };
  const segs = [];
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      if (keep && !keep(i, j)) continue;
      const a = S[vid(i, j)], b = S[vid(i + 1, j)], c = S[vid(i + 1, j + 1)], d = S[vid(i, j + 1)];
      if (!(a === a && b === b && c === c && d === d)) continue;
      // edges: bottom (a b), right (b c), top (d c), left (a d)
      const E = [2 * vid(i, j), 2 * vid(i + 1, j) + 1, 2 * vid(i, j + 1), 2 * vid(i, j) + 1];
      const pos = [a >= 0, b >= 0, c >= 0, d >= 0];
      const cut = [pos[0] !== pos[1], pos[1] !== pos[2], pos[3] !== pos[2], pos[0] !== pos[3]];
      const ids = E.filter((_, k) => cut[k]);
      if (ids.length === 2) segs.push(ids);
      else if (ids.length === 4) {
        const centre = (a + b + c + d) / 4 >= 0;
        if (centre === pos[0]) segs.push([E[0], E[1]], [E[2], E[3]]);
        else segs.push([E[0], E[3]], [E[1], E[2]]);
      }
    }
  }
  // chain segments into polylines
  const adj = new Map();
  segs.forEach(([p, q], k) => {
    for (const id of [p, q]) {
      if (!adj.has(id)) adj.set(id, []);
      adj.get(id).push(k);
    }
  });
  const used = new Uint8Array(segs.length);
  const lines = [];
  const walk = (k, from) => {
    const out = [];
    let id = from;
    while (k !== undefined && !used[k]) {
      used[k] = 1;
      const [p, q] = segs[k];
      id = p === id ? q : p;
      out.push(id);
      k = adj.get(id).find((s) => !used[s]);
    }
    return out;
  };
  for (let k = 0; k < segs.length; k++) {
    if (used[k]) continue;
    const [p, q] = segs[k];
    used[k] = 1;
    const fwd = walk(adj.get(q).find((s) => !used[s]), q);
    const back = walk(adj.get(p).find((s) => !used[s]), p);
    const ids = [...back.reverse(), p, q, ...fwd];
    lines.push(ids.map(edgePoint));
  }
  return lines;
}

/** Splits polylines where they leave the box [lo, hi] (with a small tolerance). */
function clipToBox(lines, lo, hi) {
  const tol = 1e-6;
  const inside = (p) => p.every((v, k) => v >= lo[k] - tol && v <= hi[k] + tol);
  const out = [];
  for (const l of lines) {
    let cur = [];
    for (const p of l) {
      if (inside(p)) cur.push(p);
      else {
        if (cur.length > 1) out.push(cur);
        cur = [];
      }
    }
    if (cur.length > 1) out.push(cur);
  }
  return out;
}

// ======================================================================================================
// Labels pinned in 3D
// ======================================================================================================

const SIDES = { center: [0.5, 0.5], above: [0.5, 1], below: [0.5, 0], left: [1, 0.5], right: [0, 0.5], 'above left': [1, 1], 'above right': [0, 1], 'below left': [1, 0], 'below right': [0, 0] };

/**
 * A TeX label at a 3D point that fades and moves with its group: sp.label3d(p, tex, { color, size = 34, anchor,
 * offset, away, gap = 10, backing, parent }). `away: point` keeps the label on the far side of `point`'s projection
 * (edge labels stay outside a solid as the camera turns); `backing: true` puts a stage-coloured backing behind it
 * (legible over surfaces and axis lines; the same look as viz/fields.js labels).
 */
export class Label3D extends Obj3D {
  constructor(owner, p, tex, { color = C.ink, size = 34, anchor = 'center', offset, away, gap = 10, backing = false, visible = true, parent } = {}) {
    super(owner, { color, visible, parent });
    this.coords = nums(p);
    this.away = away ? nums(away) : null;
    this.gap = gap;
    const a = SIDES[anchor] ?? anchor;
    this.offset = offset ?? (typeof anchor === 'string' ? [(0.5 - a[0]) * 16, (0.5 - a[1]) * 16] : [0, 0]);
    this.label = this.stage.tex(tex, { size, color: cssColor(color), anchor: a });
    this.labelAtt = this.attach(this.label, 0, 0);
    if (backing) Object.assign(this.label.node.style, { background: 'var(--lx-stage)', padding: '0 6px', borderRadius: '8px' });
    this.redraw();
  }
  modelCenter() {
    return this.coords;
  }
  placeLabels() {
    const [x, y] = this.owner.project(this.coords);
    this.pivot = [x, y];
    if (this.away) {
      const [cx, cy] = this.owner.project(this.away);
      let dx = x - cx, dy = y - cy;
      const L = Math.hypot(dx, dy);
      if (L < 1) [dx, dy] = [0.7, -0.7];
      const k = this.gap / (Math.hypot(dx, dy) || 1);
      this.labelAtt.x = x + dx * k;
      this.labelAtt.y = y + dy * k;
      setAnchor(this.label, anchorToward(dx, dy));
    } else {
      this.labelAtt.x = x + this.offset[0];
      this.labelAtt.y = y + this.offset[1];
    }
    this.sync();
  }
  /** Pulses the TeX itself (the label is an HTML mob, so its usual scale pulse is fine). */
  indicate(opts) {
    return this.label.indicate(opts);
  }
  draw(opts = {}) {
    return this.fadeIn({ shift: [0, 0], ...opts });
  }
  moveTo(target, ...rest) {
    if (!Array.isArray(target)) return super.moveTo(target, ...rest);
    return tweenProp(this, () => this.coords.slice(), (v) => ((this.coords = v), this.redraw()), nums(target), rest[0]);
  }
}

// ======================================================================================================
// Surfaces
// ======================================================================================================

/** Numeric partial derivatives of Φ at (a, b). */
function partialsOf(fn, a, b, ha, hb) {
  const du = scl(1 / (2 * ha), sub(fn(a + ha, b), fn(a - ha, b)));
  const dv = scl(1 / (2 * hb), sub(fn(a, b + hb), fn(a, b - hb)));
  return [du, dv];
}

/**
 * A graph or parametric surface (a Mesh3D that knows its own parameters). For a graph, (a, b) in the methods are
 * (x, y); for a parametric surface they are (u, v) in its own ranges.
 */
export class Surface extends Mesh3D {
  constructor(sp, spec, opts = {}) {
    const isGraph = Boolean(spec.graph);
    let meshFn, u, v, edges, mask, dom = null;
    if (isGraph) {
      dom = domainOf(opts.domain ?? spec.domain, sp);
      const f = spec.graph;
      meshFn = (s, t) => {
        const [x, y] = dom.map(s, t);
        return [x, y, f(x, y)];
      };
      u = [0, 1];
      v = [0, 1];
      edges = dom.edges;
      mask = dom.mask ?? null;
    } else {
      meshFn = spec.fn;
      u = opts.u ?? spec.u ?? [0, 1];
      v = opts.v ?? spec.v ?? [0, 1];
      edges = spec.edges ?? ['u0', 'u1', 'v0', 'v1'];
      mask = null;
    }
    const { domain, flip = false, ...rest } = opts;
    super(sp, meshFn, { res: spec.res ?? 32, mesh: 8, clip: true, edges, mask, ...rest, u, v });
    this.isGraph = isGraph;
    this.f = spec.graph ?? null;
    this.phi = isGraph ? null : spec.fn;
    this.dom = dom;
    this.orient = (spec.orient ?? 1) * (flip ? -1 : 1);
    this.followers = new Set();
    this.version = 0;
  }
  onMorph() {
    this.version++;
    for (const f of this.followers) f.refresh();
  }
  /** The point at (a, b): (x, y, f(x, y)) for a graph, Φ(u, v) otherwise. */
  pt(a, b) {
    if (this.isGraph) return [a, b, this.liveF(a, b)];
    return this.liveAt(a, b);
  }
  liveF(x, y) {
    const m = this.morph;
    if (!m || !this.fFrom) return this.f(x, y);
    return lerp(this.fFrom(x, y), this.fTo(x, y), m.t);
  }
  /** [∂/∂a, ∂/∂b] at (a, b): (1, 0, f_x), (0, 1, f_y) for a graph; Φ_u, Φ_v otherwise. */
  partials(a, b) {
    if (this.isGraph) {
      const h = 1e-4 * (this.owner.R || 1);
      return [[1, 0, (this.liveF(a + h, b) - this.liveF(a - h, b)) / (2 * h)], [0, 1, (this.liveF(a, b + h) - this.liveF(a, b - h)) / (2 * h)]];
    }
    const ha = 1e-4 * (Math.abs(this.u[1] - this.u[0]) || 1), hb = 1e-4 * (Math.abs(this.v[1] - this.v[0]) || 1);
    return partialsOf((s, t) => this.liveAt(s, t), a, b, ha, hb);
  }
  /** Φ_u × Φ_v (graph: (−f_x, −f_y, 1)), flipped with `flip`. */
  normal(a, b) {
    const [du, dv] = this.partials(a, b);
    return scl(this.orient, crs(du, dv));
  }
  /** Morphs a graph to z = g(x, y) (or a parametric surface to Φ₂) on the same grid. */
  setFn(g, opts = {}) {
    if (!this.isGraph) {
      this.phi = g;
      return super.setFn(g, opts);
    }
    const dom = this.dom;
    this.fFrom = this.f;
    this.fTo = g;
    return super.setFn((s, t) => {
      const [x, y] = dom.map(s, t);
      return [x, y, g(x, y)];
    }, opts).then(() => {
      this.f = g;
      this.fFrom = this.fTo = null;
    });
  }

  /** Fine sample grid of the current surface for level sets: { G, n, m, keep }. */
  fineGrid() {
    if (this.fine?.version === this.version && !this.morph) return this.fine;
    const n = Math.min(120, Math.max(48, this.nu * 2)), m = Math.min(120, Math.max(48, this.nv * 2));
    const G = new Float64Array((n + 1) * (m + 1) * 3);
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i <= n; i++) {
        let p;
        try {
          p = this.liveAt(this.uAt(i / n), this.vAt(j / m));
        } catch {
          p = [NaN, NaN, NaN];
        }
        const o = (j * (n + 1) + i) * 3;
        G[o] = p[0];
        G[o + 1] = p[1];
        G[o + 2] = p[2];
      }
    }
    const mf = this.maskFn;
    const keep = mf ? (i, j) => mf(this.uAt((i + 0.5) / n), this.vAt((j + 0.5) / m)) : null;
    this.fine = { G, n, m, keep, version: this.version };
    return this.fine;
  }
  /** Polylines of the surface where coordinate `axis` ('x' | 'y' | 'z') equals value, inside the box. */
  levelSet(axis, value) {
    const k = axisIndex(axis);
    const { G, n, m, keep } = this.fineGrid();
    const lines = levelLines(G, n, m, k === 0 ? (x) => x : k === 1 ? (x, y) => y : (x, y, z) => z, value, keep);
    return clipToBox(lines, this.owner.lo, this.owner.hi);
  }
  lineBias() {
    if (this.dirty) this.build();
    return this.faceSize * 0.7;
  }

  /** The trace of the plane axis = value on the surface (yellow, drawn on it): Trace with moveTo(value). */
  sliceCurve(axis, value, opts = {}) {
    return this.owner.kid(new Trace(this, { axis, value }, opts));
  }
  /** The grid curve u = value ('u') or v = value ('v') in the surface's own parameters. */
  isoCurve(which, value, opts = {}) {
    return this.owner.kid(new Trace(this, { iso: which, value }, opts));
  }
  /** A slicing plane axis = value with the trace highlighted: { plane, trace, moveTo(value, opts) } (a group). */
  slice(axis, value, { color = C.yellow, planeColor = C.muted, opacity = 0.18, width = 5, visible = true } = {}) {
    const g = this.owner.group3d({ visible });
    g.plane = new SlicePlane(this.owner, { axis, value, color: planeColor, opacity, parent: g });
    g.trace = new Trace(this, { axis, value }, { color, width, parent: g });
    g.moveTo = (target, ...rest) => (typeof target === 'number' && typeof rest[0] !== 'number' ? Promise.all([g.plane.moveTo(target, rest[0]), g.trace.moveTo(target, rest[0])]) : Group3D.prototype.moveTo.call(g, target, ...rest));
    g.redraw();
    return g;
  }
  /** Level curves z = c for each c in levels, drawn on the surface: Contours (drop() lowers them to the floor). */
  contours(levels, opts = {}) {
    return this.owner.kid(new Contours(this, levels, opts));
  }
  /** A highlighted piece of the surface over [a0, a1] × [b0, b1] (graph: x and y; parametric: u and v). */
  patch(a0, a1, b0, b1, { color = C.yellow, opacity = 0.92, res = 8, ...opts } = {}) {
    const fn = this.isGraph ? (x, y) => [x, y, this.f(x, y)] : this.phi;
    if (this.dirty) this.build();
    return this.owner.kid(new Mesh3D(this.owner, fn, { u: [a0, a1], v: [b0, b1], res, color, opacity, bias: this.faceSize * 0.5, outlineWidth: 2.5, outlineColor: color, clip: true, ...opts }));
  }
  /** A dot on the surface at (a, b): slide([a2, b2], opts) moves it along the surface. */
  point(a, b, opts = {}) {
    const d = this.owner.kid(new Dot3D(this.owner, this.pt(a, b), { color: C.red, ...opts }));
    d.ab = [a, b];
    d.slide = (to, o) => tweenProp(d, () => d.ab.slice(), (ab) => ((d.ab = ab), (d.coords = this.pt(ab[0], ab[1])), d.redraw()), nums(to), o);
    return d;
  }
  /** The normal Φ_u × Φ_v at (a, b) as a vector (unit × length by default; unit: false keeps its size). */
  normalAt(a, b, { length = 1, unit: u = true, color = C.red, label, ...opts } = {}) {
    const vec = () => {
      const n = this.normal(a, b);
      return u ? scl(length / (len(n) || 1), n) : scl(length, n);
    };
    const V = this.owner.kid(new Vec3D(this.owner, vec(), { tail: this.pt(a, b), color, label, bias: this.lineBias() * 0.5, ...opts }));
    V.ab = [a, b];
    V.slide = (to, o) =>
      tweenProp(V, () => V.ab.slice(), (ab) => {
        V.ab = ab;
        [a, b] = ab;
        V.tail = this.pt(a, b);
        V.coords = vec();
        V.redraw();
      }, nums(to), o);
    return V;
  }
  /** The tangent vectors Φ_u and Φ_v (graph: (1, 0, f_x), (0, 1, f_y)) at (a, b): { du, dv } (scaled by `scale`). */
  tangentsAt(a, b, { scale = 1, labels = this.isGraph ? [null, null] : ['\\Phi_u', '\\Phi_v'], colors = [C.blue, C.green], ...opts } = {}) {
    const [du, dv] = this.partials(a, b);
    const p = this.pt(a, b);
    const bias = this.lineBias() * 0.5;
    return {
      du: this.owner.kid(new Vec3D(this.owner, scl(scale, du), { tail: p, color: colors[0], label: labels[0], bias, ...opts })),
      dv: this.owner.kid(new Vec3D(this.owner, scl(scale, dv), { tail: p, color: colors[1], label: labels[1], bias, ...opts })),
    };
  }
  /** Sample points (a, b) on an n × m grid of the surface's parameters (cell centres). */
  samples(n) {
    const [nu, nv] = Array.isArray(n) ? n : [n, n];
    const out = [];
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const s = (i + 0.5) / nu, t = (j + 0.5) / nv;
        if (this.isGraph) {
          if (this.dom.mask && !this.dom.mask(s, t)) continue;
          const [x, y] = this.dom.map(s, t);
          out.push([x, y]);
        } else out.push([this.uAt(s), this.vAt(t)]);
      }
    }
    return out;
  }
  /** Unit normals over the surface (its orientation): a group of vectors. */
  normals({ n = 6, length = 0.7, color = C.red, width = 3.5, visible = true, ...opts } = {}) {
    const g = this.owner.group3d({ visible });
    const bias = this.lineBias() * 0.5;
    for (const [a, b] of this.samples(n)) {
      const nv = this.normal(a, b);
      new Vec3D(this.owner, scl(length / (len(nv) || 1), nv), { tail: this.pt(a, b), color, width, bias, parent: g, ...opts });
    }
    g.redraw();
    return g;
  }
  /**
   * Field arrows F(p) at sample points of the surface, colored by the sign of F·n (out: blue, in: red), and
   * scaled by `scale`: a group (draw() grows them).
   */
  flux(F, { n = 6, scale = 0.5, width = 3.5, colors = [C.blue, C.red], visible = true, ...opts } = {}) {
    const g = this.owner.group3d({ visible });
    const bias = this.lineBias() * 0.5;
    for (const [a, b] of this.samples(n)) {
      const p = this.pt(a, b);
      const f = F(...p);
      const sign = dot(f, this.normal(a, b));
      new Vec3D(this.owner, scl(scale, f), { tail: p, color: sign >= 0 ? colors[0] : colors[1], width, bias, parent: g, ...opts });
    }
    g.redraw();
    return g;
  }
  /** Dashed grid curves (an open set's boundary look, or a ghost of a closed surface): a group. */
  ghostLines({ n = [8, 5], color = C.muted, width = 2, dash = true, visible = true } = {}) {
    const [nu, nv] = Array.isArray(n) ? n : [n, n];
    const g = this.owner.group3d({ visible });
    for (let i = 0; i < nu; i++) new Trace(this, { iso: 'u', value: this.uAt(i / nu) }, { color, width, dash, parent: g });
    for (let j = 1; j < nv; j++) new Trace(this, { iso: 'v', value: this.vAt(j / nv) }, { color, width, dash, parent: g });
    g.redraw();
    return g;
  }
}

/** A curve on a surface: a level set (axis = value) or a grid curve (iso 'u' | 'v' = value); follows morphs. */
export class Trace extends Path3D {
  constructor(surface, { axis, iso, value }, { color = C.yellow, width = 5, samples = 120, ...opts } = {}) {
    super(surface.owner, [], { color, width, bias: surface.lineBias(), ...opts });
    this.surface = surface;
    this.axis = axis;
    this.iso = iso;
    this.value = value;
    this.samples = samples;
    surface.followers.add(this);
    this.refresh();
  }
  refresh() {
    const S = this.surface;
    if (this.iso) {
      const pts = [];
      for (let i = 0; i <= this.samples; i++) {
        const s = i / this.samples;
        pts.push(this.iso === 'u' ? S.liveAt(this.value, S.vAt(s)) : S.liveAt(S.uAt(s), this.value));
      }
      this.setPoints({ lines: clipToBox([pts], S.owner.lo, S.owner.hi) });
    } else this.setPoints({ lines: S.levelSet(this.axis, this.value) });
  }
  /** moveTo(value) slides the trace to another value (moveTo(x, y) still moves it on the stage). */
  moveTo(target, ...rest) {
    if (typeof target !== 'number' || typeof rest[0] === 'number') return super.moveTo(target, ...rest);
    return tweenProp(this, () => this.value, (v) => ((this.value = v), this.refresh()), target, rest[0]);
  }
  remove() {
    this.surface.followers.delete(this);
    super.remove();
  }
}

/** Level curves of a surface, colored along the height gradient by default; drop() lowers them to the floor. */
export class Contours extends Group3D {
  /**
   * opts: { color (one colour for all) | colors (gradient stops), width = 3.5, dropped (start on the floor),
   * labels (true: each level's value, or [tex, …]), labelSize = 30, labelAt (azimuth in radians about the
   * surface's centre where the middle label sits; default: the direction running right on screen), labelSpread
   * (radians between neighbouring levels' labels, default 0.6, so nested curves' labels don't stack), labelBacking
   * (stage-coloured backing behind the labels, default true), visible }
   */
  constructor(surface, levels, { color, colors, width = 3.5, dropped = false, labels = false, labelSize = 30, labelAt, labelSpread = 0.6, labelBacking = true, visible = true } = {}) {
    super(surface.owner, { visible });
    this.surface = surface;
    this.levels = levels.slice();
    this.lift = dropped ? 1 : 0;
    this.floorZ = surface.owner.floor?.z ?? clamp(0, surface.owner.lo[2], surface.owner.hi[2]);
    const lo = Math.min(...levels), hi = Math.max(...levels);
    const stops = (colors ?? surface.colors).map(rgbOf);
    this.colors = levels.map((L) => {
      if (color) return color;
      const t = hi > lo ? ((L - lo) / (hi - lo)) * (stops.length - 1) : 0;
      const k = Math.min(stops.length - 2, Math.floor(t)), s = t - k;
      const rgb = stops[k].map((v, i) => lerp(v, stops[k + 1][i], s));
      return `rgb(${rgb.slice(0, 3).map(Math.round).join(',')})`;
    });
    this.paths = levels.map((L, i) => new Path3D(surface.owner, [], { color: this.colors[i], width, bias: surface.lineBias(), parent: this }));
    // labels sit where each curve meets the ray from the centre at azimuth labelAt (default: the direction that runs
    // to the right on screen, so the labels of nested curves spread out)
    const V = surface.owner.V;
    this.labelAt = labelAt ?? Math.atan2(V.ca, V.sa);
    this.labelSpread = labelSpread;
    const fmt = (v) => (Number.isInteger(v) ? `${v}` : `${+v.toFixed(2)}`);
    this.labels = labels ? levels.map((L, i) => new Label3D(surface.owner, [0, 0, 0], Array.isArray(labels) ? labels[i] : `${fmt(L)}`, { color: this.colors[i], size: labelSize, gap: 8, backing: labelBacking, parent: this })) : [];
    surface.followers.add(this);
    this.refresh();
  }
  refresh() {
    const bias = this.surface.lineBias() * (1 - this.lift);
    if (this.surface.dirty) this.surface.build();
    const [cx, cy] = this.surface.center;
    this.levels.forEach((L, i) => {
      const lines = this.surface.levelSet('z', L).map((l) => l.map((p) => [p[0], p[1], lerp(p[2], this.floorZ, this.lift)]));
      this.paths[i].bias = bias;
      this.paths[i].setPoints({ lines });
      const lb = this.labels[i];
      if (!lb) return;
      let best = null, bd = Infinity;
      for (const l of lines) {
        for (const p of l) {
          const at = this.labelAt + (i - (this.levels.length - 1) / 2) * this.labelSpread;
          let d = Math.abs(Math.atan2(p[1] - cy, p[0] - cx) - at) % (2 * Math.PI);
          d = Math.min(d, 2 * Math.PI - d);
          if (d < bd) (bd = d), (best = p);
        }
      }
      lb.labelAtt.alpha = best ? 1 : 0;
      if (!best) return lb.sync();
      lb.coords = best;
      lb.away = [cx, cy, best[2]];
      lb.redraw();
    });
  }
  /** Lowers the curves onto the plane z = to (default: the floor): the contour map. */
  drop({ to, duration = 1400, delay = 0 } = {}) {
    if (to !== undefined) this.floorZ = to;
    return tweenProp(this, () => this.lift, (v) => ((this.lift = v), this.refresh()), 1, { duration, delay });
  }
  /** Raises them back onto the surface. */
  raise({ duration = 1200, delay = 0 } = {}) {
    return tweenProp(this, () => this.lift, (v) => ((this.lift = v), this.refresh()), 0, { duration, delay });
  }
  remove() {
    this.surface.followers.delete(this);
    super.remove();
  }
}

/** The plane axis = value across the box (or `extent` [[a, b], [c, d]] in the other two axes): moveTo(value). */
export class SlicePlane extends Patch3D {
  constructor(sp, { axis = 'x', value = 0, extent, color = C.muted, opacity = 0.18, ...opts }) {
    const k = axisIndex(axis);
    const others = [0, 1, 2].filter((i) => i !== k);
    const ext = extent ? extent.map(nums) : others.map((i) => [sp.lo[i], sp.hi[i]]);
    super(sp, SlicePlane.corners(k, value, others, ext), { color, opacity, res: 10, ...opts });
    Object.assign(this, { k, others, ext, value });
  }
  static corners(k, value, others, ext) {
    return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => {
      const p = [0, 0, 0];
      p[k] = value;
      p[others[0]] = ext[0][s];
      p[others[1]] = ext[1][t];
      return p;
    });
  }
  setValue(v) {
    this.value = v;
    this.pts = SlicePlane.corners(this.k, v, this.others, this.ext);
    this.setFnNow(Patch3D.fnOf(this.pts));
  }
  moveTo(target, ...rest) {
    if (typeof target !== 'number' || typeof rest[0] === 'number') return super.moveTo(target, ...rest);
    return tweenProp(this, () => this.value, (v) => this.setValue(v), target, rest[0]);
  }
}

// ======================================================================================================
// Curves
// ======================================================================================================

/** A parametric curve r(t), t ∈ [a, b]: draw()/trace() reveal it in t; marker, tangent, projections. */
export class Curve3D extends Path3D {
  constructor(sp, r, { t = [0, 1], samples = 200, color = C.blue, width = 4.5, ...opts } = {}) {
    const [a, b] = nums(t);
    super(sp, Curve3D.sample(r, a, b, samples), { color, width, revealBy: 'param', ...opts });
    Object.assign(this, { r, a, b, samples });
  }
  static sample(r, a, b, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(nums(r(lerp(a, b, i / n))));
    return pts;
  }
  at(t) {
    return nums(this.r(t));
  }
  /** r′(t) and r″(t) by central differences. */
  vel(t) {
    const h = 1e-4 * (this.b - this.a || 1);
    return scl(1 / (2 * h), sub(this.at(t + h), this.at(t - h)));
  }
  acc(t) {
    const h = 1e-3 * (this.b - this.a || 1);
    return scl(1 / (h * h), add(sub(this.at(t + h), scl(2, this.at(t))), this.at(t - h)));
  }
  /** Draws the curve in t while `marker` (optional) rides at its tip. */
  trace({ marker, duration = 2400, delay = 0 } = {}) {
    this.reveal = 0;
    this.set({ opacity: 1 });
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      update: (t) => {
        this.reveal = t;
        marker?.setT(lerp(this.a, this.b, t));
        this.redraw();
      },
    });
  }
  /** A point riding the curve with optional velocity / acceleration / unit tangent vectors: Marker. */
  marker(t0 = this.a, opts = {}) {
    return this.owner.kid(new Marker(this, t0, opts));
  }
  /** The vector r′(t) at r(t) (unit: true draws T(t) = r′/|r′|, times `length`). */
  tangentAt(t, { unit: u = false, length = 1, scale = 1, color = C.red, label, ...opts } = {}) {
    const v = this.vel(t);
    return this.owner.kid(new Vec3D(this.owner, u ? scl(length / (len(v) || 1), v) : scl(scale, v), { tail: this.at(t), color, label, ...opts }));
  }
  /**
   * The curve's shadow on a coordinate plane ('xy' | 'xz' | 'yz') at `at` (default 0 clamped into the box), dashed;
   * drops: n adds n dashed connectors from the curve to its shadow. Returns a group { shadow, drops }.
   */
  projection(plane = 'xy', { at, color = C.muted, width = 3, dash = true, drops = 0, visible = true } = {}) {
    const k = 3 - AXIS[plane[0]] - AXIS[plane[1]];
    const sp = this.owner;
    const c = at ?? clamp(0, sp.lo[k], sp.hi[k]);
    const flat = (p) => p.map((v, i) => (i === k ? c : v));
    const g = sp.group3d({ visible });
    g.shadow = new Path3D(sp, this.lines[0].map(flat), { color, width, dash, revealBy: 'param', parent: g });
    g.drops = [];
    for (let i = 0; i < drops; i++) {
      const p = this.at(lerp(this.a, this.b, (i + 0.5) / drops));
      g.drops.push(new Seg3D(sp, p, flat(p), { color, width: 2, dash: true, parent: g }));
    }
    g.redraw();
    return g;
  }
  /** Morphs to another curve r₂ on the same t-range. */
  setFn(r2, { duration = 1200, delay = 0 } = {}) {
    const to = Curve3D.sample(r2, this.a, this.b, this.samples);
    let from = null;
    return this.clock.tween({
      duration,
      delay,
      start: () => (from = this.lines[0].map((p) => p.slice())),
      update: (t) => {
        from ??= this.lines[0].map((p) => p.slice());
        this.setPoints(from.map((p, i) => p.map((v, k) => lerp(v, to[i][k], t))));
        if (t >= 1) this.r = r2;
      },
    });
  }
}

/** A point on a curve with attached vectors; moveT(t1, { duration }) animates t. */
export class Marker extends Group3D {
  constructor(curve, t0, { color = C.ink, r = 9, label, velocity = false, acceleration = false, tangent = false, scale = 1, visible = true } = {}) {
    super(curve.owner, { visible });
    this.curve = curve;
    this.t = t0;
    this.scale = scale;
    const sp = curve.owner;
    this.dot = new Dot3D(sp, curve.at(t0), { color, r, label, parent: this });
    const vecOpt = (o, c, l) => (o ? { color: c, label: l, ...(typeof o === 'object' ? o : {}) } : null);
    this.specs = { velocity: vecOpt(velocity, C.red, "\\vec{r}\\,'(t)"), acceleration: vecOpt(acceleration, C.green, "\\vec{r}\\,''(t)"), tangent: vecOpt(tangent, C.orange, '\\vec{T}') };
    this.vel = this.specs.velocity ? new Vec3D(sp, [0, 0, 0], { ...this.specs.velocity, width: 4, parent: this }) : null;
    this.accel = this.specs.acceleration ? new Vec3D(sp, [0, 0, 0], { ...this.specs.acceleration, width: 4, parent: this }) : null;
    this.tan = this.specs.tangent ? new Vec3D(sp, [0, 0, 0], { ...this.specs.tangent, width: 4, parent: this }) : null;
    this.setT(t0);
  }
  setT(t) {
    const c = this.curve;
    this.t = t;
    const p = c.at(t);
    this.dot.coords = p;
    const s = this.specs;
    if (this.vel) this.vel.setTail(p).setCoords(scl(s.velocity.scale ?? this.scale, c.vel(t)));
    if (this.accel) this.accel.setTail(p).setCoords(scl(s.acceleration.scale ?? this.scale, c.acc(t)));
    if (this.tan) this.tan.setTail(p).setCoords(scl((s.tangent.length ?? 1) / (len(c.vel(t)) || 1), c.vel(t)));
    this.redraw();
    return this;
  }
  moveT(t1, opts = {}) {
    return tweenProp(this, () => this.t, (v) => this.setT(v), t1, { duration: 1600, ...opts });
  }
  draw({ duration = 700, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    return Promise.all([this.dot.draw({ delay }), ...[this.vel, this.accel, this.tan].filter(Boolean).map((v) => v.grow({ duration, delay: delay + 200 }))]);
  }
}

// ======================================================================================================
// Tangent planes, gradients, planes
// ======================================================================================================

/**
 * The tangent plane to a surface (or to z = f(x, y)) at (a, b): a patch of half-width `extent`, the two tangent
 * lines (graph: the x- and y-slice tangents), the point and optionally the normal. moveTo([a2, b2]) slides it.
 */
export class TangentPlane extends Group3D {
  constructor(sp, src, ab, { extent = 1, color = C.purple, opacity = 0.32, lines = true, point = true, normal = false, lineColors = [C.red, C.green], visible = true } = {}) {
    super(sp, { visible });
    this.src = typeof src === 'function' ? new Surface(sp, { graph: src }, { visible: false, res: 4, mesh: false }) : src;
    if (typeof src === 'function') this.src.remove();
    this.extent = extent;
    this.ab = nums(ab);
    const bias = (this.src.dirty ? (this.src.build(), this.src.faceSize) : this.src.faceSize) * 1.1;
    this.patch = new Patch3D(sp, this.corners(), { color, opacity, bias, outlineColor: color, parent: this });
    this.lineX = lines ? new Seg3D(sp, [0, 0, 0], [0, 0, 0], { color: lineColors[0], width: 3.5, bias, parent: this }) : null;
    this.lineY = lines ? new Seg3D(sp, [0, 0, 0], [0, 0, 0], { color: lineColors[1], width: 3.5, bias, parent: this }) : null;
    this.dot = point ? new Dot3D(sp, [0, 0, 0], { color: C.ink, parent: this }) : null;
    this.normal = normal ? new Vec3D(sp, [0, 0, 1], { color: C.red, width: 4, parent: this, ...(typeof normal === 'object' ? normal : {}) }) : null;
    this.update();
  }
  frame() {
    const [a, b] = this.ab;
    const p = this.src.pt(a, b);
    let [du, dv] = this.src.partials(a, b);
    if (!this.src.isGraph) [du, dv] = [scl(1 / (len(du) || 1), du), scl(1 / (len(dv) || 1), dv)];
    return { p, du, dv };
  }
  corners() {
    const { p, du, dv } = this.frame();
    const e = this.extent;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => add(p, add(scl(s * e, du), scl(t * e, dv))));
  }
  update() {
    const { p, du, dv } = this.frame();
    const e = this.extent;
    this.patch.pts = this.corners();
    this.patch.setFnNow(Patch3D.fnOf(this.patch.pts));
    this.lineX?.setPoints([add(p, scl(-e, du)), add(p, scl(e, du))]);
    this.lineY?.setPoints([add(p, scl(-e, dv)), add(p, scl(e, dv))]);
    if (this.dot) this.dot.coords = p;
    if (this.normal) {
      const n = unit(scl(this.src.orient ?? 1, crs(du, dv)));
      this.normal.setTail(p).setCoords(n);
    }
    this.redraw();
  }
  moveTo(target, ...rest) {
    if (!Array.isArray(target)) return super.moveTo(target, ...rest);
    return tweenProp(this, () => this.ab.slice(), (v) => ((this.ab = v), this.update()), nums(target), { duration: 1400, ...rest[0] });
  }
  draw({ duration = 900, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    const parts = [this.patch.draw({ duration, delay })];
    if (this.lineX) parts.push(this.lineX.draw({ duration, delay: delay + 200 }), this.lineY.draw({ duration, delay: delay + 350 }));
    if (this.dot) parts.push(this.dot.draw({ delay }));
    if (this.normal) parts.push(this.normal.grow({ delay: delay + 500 }));
    return Promise.all(parts);
  }
}

/** ∇f(a, b) drawn in the plane z = `z` (default: the floor) under the surface: moveAt([a2, b2]) slides it. */
export class GradientVec extends Vec3D {
  constructor(sp, f, ab, { z, scale = 1, color = C.red, label = '\\nabla f', ...opts } = {}) {
    const fz = z ?? sp.floor?.z ?? clamp(0, sp.lo[2], sp.hi[2]);
    super(sp, [0, 0, 0], { color, label, width: 4.5, ...opts });
    Object.assign(this, { f, fz, gscale: scale, ab: nums(ab) });
    this.update();
  }
  grad(a, b) {
    const h = 1e-4 * (this.owner.R || 1);
    return [(this.f(a + h, b) - this.f(a - h, b)) / (2 * h), (this.f(a, b + h) - this.f(a, b - h)) / (2 * h)];
  }
  update() {
    const [a, b] = this.ab;
    const [gx, gy] = this.grad(a, b);
    this.tail = [a, b, this.fz];
    this.coords = [gx * this.gscale, gy * this.gscale, 0];
    this.redraw();
  }
  moveAt(ab, opts) {
    return tweenProp(this, () => this.ab.slice(), (v) => ((this.ab = v), this.update()), nums(ab), opts);
  }
}

// ======================================================================================================
// Blocks and solids
// ======================================================================================================

/**
 * A curved block: the image of the unit cube under F(s, t, w) → [x, y, z], drawn as its six faces (meshes):
 * sp.block(F, { res = [6, 6, 6], color, opacity, outline }). setF(F2) instant, morphF(F2, opts) animated.
 * Boxes, wedges, slabs and parallelepipeds are blocks.
 */
export class Block3D extends Group3D {
  constructor(sp, F, { res = 6, color = C.teal, opacity = 1, outlineWidth = 2, outlineColor, mesh = false, shade = true, bias = 0, visible = true, parent } = {}) {
    super(sp, { color, visible, parent });
    this.F = F;
    const [rs, rt, rw] = Array.isArray(res) ? res : [res, res, res];
    const faces = [
      [(a, b) => this.F(0, a, b), rt, rw],
      [(a, b) => this.F(1, a, b), rt, rw],
      [(a, b) => this.F(a, 0, b), rs, rw],
      [(a, b) => this.F(a, 1, b), rs, rw],
      [(a, b) => this.F(a, b, 0), rs, rt],
      [(a, b) => this.F(a, b, 1), rs, rt],
    ];
    this.faces = faces.map(([fn, nu, nv]) => new Mesh3D(sp, fn, { res: [nu, nv], color, opacity, outlineWidth, outlineColor, mesh, shade, bias, parent: this }));
    this.redraw();
  }
  setF(F) {
    this.F = F;
    for (const f of this.faces) f.setFnNow(f.fn);
    this.redraw();
    return this;
  }
  morphF(F2, opts = {}) {
    const old = this.F;
    return tweenProp(this, () => 0, (t) => {
      this.F = (s, u, w) => {
        const a = old(s, u, w), b = F2(s, u, w);
        return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
      };
      for (const f of this.faces) f.setFnNow(f.fn);
      if (t >= 1) this.F = F2;
    }, 1, opts);
  }
  draw({ duration = 900, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    return Promise.all(this.faces.map((f) => f.grow({ duration, delay })));
  }
  /** A point of the block by its cube coordinates (for labels). */
  at(s, t, w) {
    return nums(this.F(s, t, w));
  }
}

/** Box [min, max] (axis-aligned) as a block. */
const boxF = (min, max) => (s, t, w) => [lerp(min[0], max[0], s), lerp(min[1], max[1], t), lerp(min[2], max[2], w)];

/**
 * The solid between z = bottom(x, y) and z = top(x, y) over a domain: top and bottom surfaces and side walls along
 * the domain's boundary. .top, .bottom, .walls; stick(x, y), slab(axis, value, thickness).
 */
export class Solid extends Group3D {
  constructor(sp, { domain, top, bottom = 0, color = C.teal, opacity = 0.92, res = 28, mesh = false, walls = true, wallRes = 10, visible = true, ...opts } = {}) {
    super(sp, { color, visible });
    this.dom = domainOf(domain, sp);
    this.domain = domain;
    this.topF = fnOf(top);
    this.bottomF = fnOf(bottom);
    this.color = color;
    this.style = { opacity, mesh, ...opts };
    this.top = new Surface(sp, { graph: this.topF }, { domain, res, color, opacity, mesh, parent: this, clip: false, ...opts });
    this.bottom = new Surface(sp, { graph: this.bottomF }, { domain, res, color, opacity, mesh, parent: this, clip: false, ...opts });
    this.walls = [];
    if (walls) {
      const n = Math.max(24, res * 2);
      for (const e of this.dom.edges) {
        const edge = e === 'u0' ? (s) => this.dom.map(0, s) : e === 'u1' ? (s) => this.dom.map(1, s) : e === 'v0' ? (s) => this.dom.map(s, 0) : (s) => this.dom.map(s, 1);
        const fn = (s, w) => {
          const [x, y] = edge(s);
          return [x, y, lerp(this.bottomF(x, y), this.topF(x, y), w)];
        };
        this.walls.push(new Mesh3D(sp, fn, { res: [n, wallRes], color, opacity, mesh: false, parent: this, edges: [], outline: false, strength: 0.88, ...opts }));
      }
    }
    this.redraw();
  }
  /** Grows the top, bottom and walls in together (sweeping along x by default). */
  draw({ duration = 1400, delay = 0, along } = {}) {
    this.set({ opacity: 1 });
    return Promise.all([this.top, this.bottom, ...this.walls].map((m) => m.grow({ duration, delay, along })));
  }
  /** A vertical segment from the bottom to the top at (x, y) (bounds of the inner integral): moveTo([x2, y2]). */
  stick(x, y, { color = C.red, width = 5, ends = true, visible = true, ...opts } = {}) {
    const sp = this.owner;
    const g = sp.group3d({ visible });
    const ends3 = (a, b) => [[a, b, this.bottomF(a, b)], [a, b, this.topF(a, b)]];
    const [p, q] = ends3(x, y);
    g.seg = new Seg3D(sp, p, q, { color, width, split: 16, parent: g, ...opts });
    g.lo = ends ? new Dot3D(sp, p, { color, r: 7, parent: g }) : null;
    g.hi = ends ? new Dot3D(sp, q, { color, r: 7, parent: g }) : null;
    g.xy = [x, y];
    const set = ([a, b]) => {
      g.xy = [a, b];
      const [P0, P1] = ends3(a, b);
      g.seg.setPoints([P0, P1]);
      if (g.lo) g.lo.coords = P0;
      if (g.hi) g.hi.coords = P1;
      g.redraw();
    };
    g.moveTo = (target, ...rest) => (Array.isArray(target) ? tweenProp(g, () => g.xy.slice(), set, nums(target), rest[0]) : Group3D.prototype.moveTo.call(g, target, ...rest));
    g.draw = ({ duration = 700, delay = 0 } = {}) => (g.set({ opacity: 1 }), Promise.all([g.seg.draw({ duration, delay }), g.lo?.draw({ delay }), g.hi?.draw({ delay: delay + duration })]));
    g.redraw();
    return g;
  }
  /**
   * A thin slab of the solid: axis 'x' (x ∈ [value, value + thickness]) or 'y'; a Block3D with moveTo(value)
   * (sweeping it through the solid). Needs a rectangle, disk or type I (x) / type II (y) domain.
   */
  slab(axis = 'x', value = 0, thickness = 0.25, { color = C.yellow, opacity = 1, res = [3, 16, 3], visible = true } = {}) {
    const range = axis === 'x' ? this.dom.yRange : this.dom.xRange;
    if (!range) throw new Error(`slab('${axis}') needs a domain with ${axis === 'x' ? 'y' : 'x'}-bounds at each ${axis}`);
    const F = (v) => (s, t, w) => {
      const a = v + s * thickness;
      const r = range(a) ?? range(clamp(a, ...this.boundsOf(axis))) ?? [0, 0];
      const b = lerp(r[0], r[1], t);
      const [x, y] = axis === 'x' ? [a, b] : [b, a];
      return [x, y, lerp(this.bottomF(x, y), this.topF(x, y), w)];
    };
    const blk = new Block3D(this.owner, F(value), { res, color, opacity, visible });
    // its top, bottom and side faces lie on the solid's surfaces and walls: draw them as if a little nearer
    const bias = Math.max(this.top.lineBias(), this.bottom.lineBias());
    for (const f of blk.faces.slice(2)) f.faceBias = bias;
    this.owner.kid(blk);
    blk.value = value;
    blk.moveTo = (target, ...rest) => (typeof target === 'number' && typeof rest[0] !== 'number' ? tweenProp(blk, () => blk.value, (v) => ((blk.value = v), blk.setF(F(v))), target, { duration: 1600, ...rest[0] }) : Group3D.prototype.moveTo.call(blk, target, ...rest));
    return blk;
  }
  boundsOf(axis) {
    const [x0, x1, y0, y1] = this.dom.bounds;
    return axis === 'x' ? [x0, x1] : [y0, y1];
  }
}

/**
 * Riemann columns over a rectangle: one box per cell of an nx × ny grid, height f at the sample point
 * ('center' | 'lower' | 'upper' corner). grow() raises them (staggered), refine(n) splits them into a finer grid,
 * sum() is the Riemann sum. Drawn as one object: each column sorts as a unit (front faces only when opaque).
 */
export class Columns extends Obj3D {
  constructor(sp, f, { domain, n = 4, sample = 'center', z0 = 0, color = C.blue, colorBy = null, colors, opacity = 1, gap = 0, strength = 0.92, visible = true } = {}) {
    super(sp, { color, visible });
    this.f = f;
    this.rect = domain ? nums(domain) : [sp.lo[0], sp.hi[0], sp.lo[1], sp.hi[1]];
    this.sampleAt = sample;
    this.z0 = z0;
    this.colorBy = colorBy;
    this.colors = (colors ?? ['blue', 'teal', 'green', 'yellow', 'orange']).map(cssColor);
    this.fillAlpha = opacity;
    this.gap = gap;
    this.strength = strength;
    this.g = 1;
    this.setGrid(n);
  }
  setGrid(n) {
    [this.nx, this.ny] = Array.isArray(n) ? n : [n, n];
    this.cols = this.cells(this.nx, this.ny);
    this.redraw();
  }
  cells(nx, ny) {
    const [x0, x1, y0, y1] = this.rect;
    const dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
    const off = this.sampleAt === 'lower' ? [0, 0] : this.sampleAt === 'upper' ? [1, 1] : Array.isArray(this.sampleAt) ? this.sampleAt : [0.5, 0.5];
    const out = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = x0 + i * dx, b = y0 + j * dy;
        const h = this.f(a + off[0] * dx, b + off[1] * dy);
        out.push({ x: [a + this.gap * dx, a + dx - this.gap * dx], y: [b + this.gap * dy, b + dy - this.gap * dy], h, from: h, k: (i + j) / Math.max(1, nx + ny - 2) });
      }
    }
    return out;
  }
  /** The Riemann sum Σ f(sample) ΔA. */
  sum() {
    const [x0, x1, y0, y1] = this.rect;
    return this.cols.reduce((s, c) => s + c.h, 0) * ((x1 - x0) / this.nx) * ((y1 - y0) / this.ny);
  }
  modelCenter() {
    const [x0, x1, y0, y1] = this.rect;
    return [(x0 + x1) / 2, (y0 + y1) / 2, this.z0];
  }
  height(c) {
    const t = this.g >= 1 ? 1 : clamp01((this.g * 1.6 - c.k * 0.6));
    return lerp(this.z0, this.z0 + lerp(c.from, c.h, this.morphT ?? 1), ease.out(t));
  }
  emit(P, a) {
    this.begin();
    this.al = a;
    const V = P.V;
    const nc = this.cols.length;
    if (!this.S || this.S.length < nc * 8 * 5) this.S = new Float64Array(nc * 8 * 5);
    const S = this.S;
    for (let q = 0; q < nc; q++) {
      const c = this.cols[q];
      const top = this.height(c);
      for (let m = 0; m < 8; m++) project5(V, c.x[m & 1], c.y[(m >> 1) & 1], m & 4 ? top : this.z0, S, (q * 8 + m) * 5);
    }
    this.finish(P, S, nc * 8, this.xform());
    for (let q = 0; q < nc; q++) {
      let d = 0;
      for (let m = 0; m < 8; m++) d += S[(q * 8 + m) * 5 + 4];
      P.push(d / 8, this, q);
    }
    this.base = this.rgb();
    this.grad = this.colorBy === 'height' ? this.colors.map(rgbOf) : null;
    if (this.grad) {
      const hs = this.cols.map((c) => c.h);
      this.hr = [Math.min(...hs), Math.max(...hs)];
    }
  }
  drawPrim(P, q) {
    const c = this.cols[q], S = this.S, o = q * 8;
    const h = this.height(c) - this.z0;
    if (Math.abs(h) < 1e-9) return;
    let [r, g, b] = this.base;
    if (this.grad) {
      const t = clamp01((c.h - this.hr[0]) / (this.hr[1] - this.hr[0] || 1)) * (this.grad.length - 1);
      const k = Math.min(this.grad.length - 2, Math.floor(t)), s = t - k;
      [r, g, b] = [0, 1, 2].map((i) => lerp(this.grad[k][i], this.grad[k + 1][i], s));
    }
    // faces by corner index (bit 0: x, bit 1: y, bit 2: top), each listed counter-clockwise seen from outside
    const F = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
    const opaque = this.fillAlpha * this.al >= 0.999;
    const flip = h < 0 ? -1 : 1;
    const faces = [];
    for (const f of F) {
      let area = 0, nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < 4; i++) {
        const A = (o + f[i]) * 5, B = (o + f[(i + 1) % 4]) * 5;
        area += S[A] * S[B + 1] - S[B] * S[A + 1];
        nx += (S[A + 3] - S[B + 3]) * (S[A + 4] + S[B + 4]);
        ny += (S[A + 4] - S[B + 4]) * (S[A + 2] + S[B + 2]);
        nz += (S[A + 2] - S[B + 2]) * (S[A + 3] + S[B + 3]);
      }
      const front = area * flip < 0;
      if (opaque && !front) continue;
      faces.push({ f, front, fill: faceFill(P, r, g, b, nx, ny, nz, front ? -1 : 1, this.strength) });
    }
    faces.sort((p, q2) => p.front - q2.front);
    const edge = fillOf(r * 0.55, g * 0.55, b * 0.55);
    for (const { f, front, fill } of faces) {
      const ctx = opaque ? P.style(3, fill, fill, P.hair * 1.1, 1) : P.style(1, fill, null, 0, this.fillAlpha * this.al);
      ctx.moveTo(S[(o + f[0]) * 5], S[(o + f[0]) * 5 + 1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(S[(o + f[i]) * 5], S[(o + f[i]) * 5 + 1]);
      ctx.closePath();
      if (front) {
        const e = P.style(2, null, edge, 1.4, 0.7 * this.al);
        e.moveTo(S[(o + f[0]) * 5], S[(o + f[0]) * 5 + 1]);
        for (let i = 1; i < 4; i++) e.lineTo(S[(o + f[i]) * 5], S[(o + f[i]) * 5 + 1]);
        e.closePath();
      }
    }
  }
  /** Columns rise from the floor, front to back. */
  grow({ duration = 1600, delay = 0 } = {}) {
    this.g = 0;
    this.set({ opacity: 1 });
    return this.clock.tween({ duration, delay, ease: ease.linear, update: (t) => ((this.g = t), this.redraw()) });
  }
  draw(opts) {
    return this.grow(opts);
  }
  /** Splits into an n × n (or [nx, ny]) grid: each new column starts at its parent's height and settles. */
  refine(n, { duration = 1200, delay = 0 } = {}) {
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      const old = { cols: this.cols, nx: this.nx, ny: this.ny, rect: this.rect };
      [this.nx, this.ny] = Array.isArray(n) ? n : [n, n];
      const [x0, x1, y0, y1] = old.rect;
      this.cols = this.cells(this.nx, this.ny).map((c) => {
        const cx = (c.x[0] + c.x[1]) / 2, cy = (c.y[0] + c.y[1]) / 2;
        const i = clamp(Math.floor(((cx - x0) / (x1 - x0)) * old.nx), 0, old.nx - 1), j = clamp(Math.floor(((cy - y0) / (y1 - y0)) * old.ny), 0, old.ny - 1);
        return { ...c, from: old.cols[j * old.nx + i].h };
      });
    };
    return this.clock.tween({
      duration,
      delay,
      start: begin,
      update: (t) => {
        begin();
        this.morphT = t;
        if (t >= 1) {
          for (const c of this.cols) c.from = c.h;
          this.morphT = null;
        }
        this.redraw();
      },
    });
  }
}

// ======================================================================================================
// Vector fields and curl
// ======================================================================================================

/**
 * Arrows of F(x, y, z) on a grid (`grid` points per axis inside `bounds`, default the box inset by 15 %),
 * colored by magnitude (gradient) or one `color`; scale 'auto' makes the longest arrow ~0.85 grid spacing
 * (normalize: true draws equal lengths). grow() lengthens them in; setFn(F2) morphs.
 */
export class Field3D extends Obj3D {
  constructor(sp, F, { grid = 4, bounds, scale = 'auto', normalize = false, color, colors, width = 3, head = 11, points, visible = true } = {}) {
    super(sp, { color: color ?? C.blue, visible });
    this.F = F;
    this.byMag = !color;
    this.colors = (colors ?? ['blue', 'teal', 'green', 'yellow', 'orange']).map(cssColor);
    this.width = width;
    this.head = head;
    this.normalize = normalize;
    const [nx, ny, nz] = Array.isArray(grid) ? grid : [grid, grid, grid];
    const b = bounds ? bounds.map(nums) : [0, 1, 2].map((k) => {
      const pad = (sp.hi[k] - sp.lo[k]) * 0.15;
      return [sp.lo[k] + pad, sp.hi[k] - pad];
    });
    this.pts = points ? points.map(nums) : [];
    if (!points) {
      const at = (r, i, n) => (n === 1 ? (r[0] + r[1]) / 2 : lerp(r[0], r[1], i / (n - 1)));
      for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) this.pts.push([at(b[0], i, nx), at(b[1], j, ny), at(b[2], k, nz)]);
    }
    const spacing = Math.min(...[0, 1, 2].map((k) => (b[k][1] - b[k][0]) / Math.max(1, [nx, ny, nz][k] - 1)));
    this.spacing = spacing;
    this.scaleOpt = scale;
    this.g = 1;
    this.setFnNow(F);
  }
  setFnNow(F) {
    this.F = F;
    this.vecs = this.pts.map((p) => nums(F(...p)));
    this.mags = this.vecs.map(len);
    const max = Math.max(...this.mags, 1e-9);
    this.maxMag = max;
    this.k = this.scaleOpt === 'auto' ? (0.85 * this.spacing) / (this.normalize ? 1 : max) : this.scaleOpt;
    this.redraw();
    return this;
  }
  modelCenter() {
    const n = this.pts.length || 1;
    return [0, 1, 2].map((i) => this.pts.reduce((s, p) => s + p[i], 0) / n);
  }
  emit(P, a) {
    this.begin();
    this.al = a;
    const n = this.pts.length;
    if (!this.S || this.S.length < n * 10) this.S = new Float64Array(n * 10);
    const S = this.S, V = P.V;
    for (let i = 0; i < n; i++) {
      const p = this.pts[i], v = this.vecs[i];
      const k = (this.normalize ? this.k / (this.mags[i] || 1) : this.k) * this.g;
      project5(V, p[0] - (v[0] * k) / 2, p[1] - (v[1] * k) / 2, p[2] - (v[2] * k) / 2, S, i * 10);
      project5(V, p[0] + (v[0] * k) / 2, p[1] + (v[1] * k) / 2, p[2] + (v[2] * k) / 2, S, i * 10 + 5);
    }
    this.finish(P, S, n * 2, this.xform());
    for (let i = 0; i < n; i++) if (this.mags[i] > 1e-12) P.push((S[i * 10 + 4] + S[i * 10 + 9]) / 2, this, i);
    this.stops = this.byMag ? this.colors.map(rgbOf) : null;
    this.base = this.rgb();
  }
  drawPrim(P, i) {
    const S = this.S, o = i * 10;
    let [r, g, b] = this.base;
    if (this.stops) {
      const t = clamp01(this.mags[i] / this.maxMag) * (this.stops.length - 1);
      const k = Math.min(this.stops.length - 2, Math.floor(t)), s = t - k;
      [r, g, b] = [0, 1, 2].map((c) => lerp(this.stops[k][c], this.stops[k + 1][c], s));
    }
    const css = fillOf(r, g, b);
    const x1 = S[o], y1 = S[o + 1], x2 = S[o + 5], y2 = S[o + 6];
    const L = Math.hypot(x2 - x1, y2 - y1);
    if (L < 0.5) return;
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const hl = Math.min(this.head, L * 0.45), hw = hl * 0.5;
    const bx = x2 - ux * hl, by = y2 - uy * hl;
    const s = P.style(2, null, css, this.width * this.pw(), this.al);
    s.moveTo(x1, y1);
    s.lineTo(bx, by);
    const f = P.style(1, css, null, 0, this.al);
    f.moveTo(x2, y2);
    f.lineTo(bx - uy * hw, by + ux * hw);
    f.lineTo(bx + uy * hw, by - ux * hw);
    f.closePath();
  }
  grow({ duration = 1000, delay = 0 } = {}) {
    this.g = 0;
    this.set({ opacity: 1 });
    return this.clock.tween({ duration, delay, update: (t) => ((this.g = t), this.redraw()) });
  }
  draw(opts) {
    return this.grow(opts);
  }
  setFn(F2, { duration = 1200, delay = 0 } = {}) {
    const to = this.pts.map((p) => nums(F2(...p)));
    let from = null;
    const k0 = this.k;
    return this.clock.tween({
      duration,
      delay,
      start: () => (from = this.vecs.map((v) => v.slice())),
      update: (t) => {
        from ??= this.vecs.map((v) => v.slice());
        this.vecs = from.map((v, i) => v.map((x, c) => lerp(x, to[i][c], t)));
        this.mags = this.vecs.map(len);
        this.k = k0;
        if (t >= 1) this.setFnNow(F2);
        this.redraw();
      },
    });
  }
}

/**
 * A paddle wheel at `at` with its axle along `axis` (a vector): `blades` vanes of radius r; spin({ turns, duration })
 * turns it (negative turns: clockwise seen from the axle's tip) — curl F · axis decides the direction.
 */
export class Paddle extends Group3D {
  constructor(sp, at, axis = [0, 0, 1], { r = 0.8, h = 0.5, blades = 4, color = C.orange, axleColor = C.ink, visible = true } = {}) {
    super(sp, { visible });
    this.at = nums(at);
    this.axis = unit(nums(axis));
    const helper = Math.abs(this.axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    this.e1 = unit(crs(this.axis, helper));
    this.e2 = crs(this.axis, this.e1);
    this.r = r;
    this.h = h;
    this.angle = 0;
    this.axle = new Seg3D(sp, add(this.at, scl(-h * 1.6, this.axis)), add(this.at, scl(h * 1.6, this.axis)), { color: axleColor, width: 4, parent: this });
    this.blades = Array.from({ length: blades }, (_, i) => new Patch3D(sp, this.blade(i, blades), { color, opacity: 0.9, shade: true, strength: 0.92, res: 2, parent: this }));
    this.n = blades;
    this.redraw();
  }
  blade(i, n) {
    const a = this.angle + (i * TAU) / n;
    const dir = add(scl(Math.cos(a), this.e1), scl(Math.sin(a), this.e2));
    const p0 = add(this.at, scl(-this.h, this.axis)), p1 = add(this.at, scl(this.h, this.axis));
    return [p0, add(p0, scl(this.r, dir)), add(p1, scl(this.r, dir)), p1];
  }
  setAngle(a) {
    this.angle = a;
    this.blades.forEach((b, i) => {
      b.pts = this.blade(i, this.n);
      b.setFnNow(Patch3D.fnOf(b.pts));
    });
  }
  spin({ turns = 1, duration = 3000, delay = 0, ease: e = ease.inOut } = {}) {
    return tweenProp(this, () => this.angle, (v) => this.setAngle(v), this.angle + turns * TAU, { duration, delay, ease: e });
  }
}

// ======================================================================================================
// Coordinate constructions and small geometry
// ======================================================================================================

/** Points of the arc from direction u toward v (radius r, angle `angle`, default the angle between them) about c. */
function arcPoints(c, u, v, r, angle, n = 32) {
  const e1 = unit(u);
  const w = sub(v, scl(dot(v, e1), e1));
  const e2 = unit(w);
  const ang = angle ?? Math.acos(clamp(dot(unit(u), unit(v)), -1, 1));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = (ang * i) / n;
    pts.push(add(c, add(scl(r * Math.cos(a), e1), scl(r * Math.sin(a), e2))));
  }
  return pts;
}

function drawSequence(g, parts, { duration = 600, lag = 350, delay = 0 } = {}) {
  g.set({ opacity: 1 });
  return Promise.all(parts.filter(Boolean).map((p, i) => (p.grow ?? p.draw).call(p, { duration, delay: delay + i * lag })));
}

extendSpace({
  /** Graph z = f(x, y) over opts.domain, or a preset spec (P.saddle(…), P.sphere(…)…). */
  surface(f, opts = {}) {
    const spec = typeof f === 'function' ? { graph: f } : f;
    return this.kid(new Surface(this, spec, opts));
  },
  /** Parametric surface Φ(u, v) over opts.u × opts.v, or a preset spec from P. */
  parametric(fn, opts = {}) {
    const spec = typeof fn === 'function' ? { fn } : fn;
    return this.kid(new Surface(this, spec, opts));
  },
  curve(r, opts = {}) {
    return this.kid(new Curve3D(this, r, opts));
  },
  slicePlane(opts = {}) {
    return this.kid(new SlicePlane(this, opts));
  },
  tangentPlane(src, ab, opts = {}) {
    return this.kid(new TangentPlane(this, src, ab, opts));
  },
  gradient(f, ab, opts = {}) {
    return this.kid(new GradientVec(this, f, ab, opts));
  },
  solid(opts = {}) {
    return this.kid(new Solid(this, opts));
  },
  block(F, opts = {}) {
    return this.kid(new Block3D(this, F, opts));
  },
  /** Axis-aligned box [min, max] (a block; named cuboid because box() is every mob's bounding box). */
  cuboid(min, max, opts = {}) {
    return this.kid(new Block3D(this, boxF(nums(min), nums(max)), { res: 3, ...opts }));
  },
  columns(f, opts = {}) {
    return this.kid(new Columns(this, f, opts));
  },
  /** A flat region of the xy-plane (at height z, default the floor), outlined: the shadow of a solid. */
  region(domain, { z, color = C.yellow, opacity = 0.35, res = 32, ...opts } = {}) {
    const fz = z ?? this.floor?.z ?? clamp(0, this.lo[2], this.hi[2]);
    return this.kid(new Surface(this, { graph: () => fz }, { domain, color, opacity, res, mesh: false, shade: false, strength: 1, outlineWidth: 3, clip: false, ...opts }));
  },
  label3d(p, tex, opts = {}) {
    return this.kid(new Label3D(this, p, tex, opts));
  },
  /** Box element dx dy dz at corner p, edges labelled (labels: false for none). */
  boxElement(p, d = [0.6, 0.6, 0.6], { labels = ['dx', 'dy', 'dz'], color = C.orange, opacity = 1, visible = true, ...opts } = {}) {
    const [x, y, z] = nums(p), [dx, dy, dz] = nums(d);
    const blk = new Block3D(this, boxF([x, y, z], [x + dx, y + dy, z + dz]), { res: 2, color, opacity, ...opts });
    return this.kid(withEdgeLabels(this, blk, labels, [[0.5, 1, 0], [1, 0.5, 0], [1, 0, 0.5]], visible));
  },
  /** Cylindrical wedge r ∈ [r, r + dr], θ ∈ [θ, θ + dθ], z ∈ [z, z + dz]; edges dr, r dθ, dz. */
  cylWedge({ r = 1.5, theta = 0.5, z = 0.5, dr = 0.6, dtheta = 0.5, dz = 0.8, labels = ['dr', 'r\\,d\\theta', 'dz'], color = C.orange, opacity = 1, visible = true, ...opts } = {}) {
    const F = (s, t, w) => {
      const R = r + s * dr, T = theta + t * dtheta;
      return [R * Math.cos(T), R * Math.sin(T), z + w * dz];
    };
    const blk = new Block3D(this, F, { res: [2, 10, 2], color, opacity, ...opts });
    return this.kid(withEdgeLabels(this, blk, labels, [[0.5, 1, 1], [1, 0.5, 0], [1, 0, 0.5]], visible));
  },
  /** Spherical wedge ρ ∈ [ρ, ρ + dρ], θ ∈ [θ, θ + dθ], φ ∈ [φ, φ + dφ]; edges dρ, ρ dφ, ρ sin φ dθ. */
  sphWedge({ rho = 2, theta = 0.4, phi = 0.7, drho = 0.6, dtheta = 0.5, dphi = 0.4, labels = ['d\\rho', '\\rho\\,d\\varphi', '\\rho\\sin\\varphi\\,d\\theta'], color = C.orange, opacity = 1, visible = true, ...opts } = {}) {
    const F = (s, t, w) => {
      const R = rho + s * drho, T = theta + t * dtheta, Ph = phi + w * dphi;
      return [R * Math.cos(T) * Math.sin(Ph), R * Math.sin(T) * Math.sin(Ph), R * Math.cos(Ph)];
    };
    const blk = new Block3D(this, F, { res: [2, 10, 10], color, opacity, ...opts });
    return this.kid(withEdgeLabels(this, blk, labels, [[0.5, 1, 0], [1, 0, 0.5], [1, 0.5, 1]], visible));
  },
  /** A parallelogram spanned by u, v from `at`. */
  parallelogram(u, v, { at = [0, 0, 0], color = C.purple, opacity = 0.35, ...opts } = {}) {
    const p = nums(at), U = nums(u), V = nums(v);
    return this.kid(new Patch3D(this, [p, add(p, U), add(add(p, U), V), add(p, V)], { color, opacity, outlineColor: color, ...opts }));
  },
  /** The parallelepiped spanned by u, v, w from `at` (a block). */
  parallelepiped(u, v, w, { at = [0, 0, 0], color = C.purple, opacity = 0.5, ...opts } = {}) {
    const p = nums(at), U = nums(u), V = nums(v), Wv = nums(w);
    return this.kid(new Block3D(this, (s, t, q) => add(p, add(scl(s, U), add(scl(t, V), scl(q, Wv)))), { res: 2, color, opacity, ...opts }));
  },
  /** The arc of the angle between u and v at `at` (radius r), with an optional label: a group (draw()). */
  angleArc(u, v, { at = [0, 0, 0], r = 0.7, label, color = C.yellow, width = 3.5, size = 32, visible = true } = {}) {
    const g = this.group3d({ visible });
    const pts = arcPoints(nums(at), nums(u), nums(v), r);
    g.arc = new Path3D(this, pts, { color, width, parent: g });
    if (label) g.label = new Label3D(this, pts[Math.floor(pts.length / 2)], label, { color, size, away: nums(at), parent: g });
    g.draw = (o) => drawSequence(g, [g.arc, g.label], o);
    g.redraw();
    return g;
  },
  /** The plane x/a + y/b + z/c = 1 in the first octant: triangle, its three traces and the intercepts. */
  planeIntercepts(a, b, c, { color = C.blue, opacity = 0.32, labels = true, points = true, visible = true } = {}) {
    const A = [a, 0, 0], B = [0, b, 0], Cc = [0, 0, c];
    const g = this.group3d({ visible });
    g.face = new Mesh3D(this, (s, t) => add(scl(1 - s, Cc), scl(s, add(scl(1 - t, A), scl(t, B)))), { res: 10, color, opacity, shade: false, strength: 1, outline: false, parent: g });
    g.traces = [[A, B], [B, Cc], [Cc, A]].map(([p, q]) => new Seg3D(this, p, q, { color, width: 4, parent: g }));
    g.points = points ? [A, B, Cc].map((p) => new Dot3D(this, p, { color, r: 8, parent: g })) : [];
    const fmt = (v) => (Number.isInteger(v) ? `${v}` : `${+v.toFixed(2)}`);
    g.labels = labels ? [[A, `(${fmt(a)},0,0)`], [B, `(0,${fmt(b)},0)`], [Cc, `(0,0,${fmt(c)})`]].map(([p, t]) => new Label3D(this, p, t, { size: 30, color, away: [a / 3, b / 3, c / 3], gap: 14, parent: g })) : [];
    g.draw = (o = {}) => Promise.all([drawSequence(g, [...g.points, ...g.labels], { ...o, lag: 150 }), drawSequence(g, g.traces, { ...o, delay: (o.delay ?? 0) + 500 }), g.face.grow({ delay: (o.delay ?? 0) + 1400, duration: 900 })]);
    g.redraw();
    return g;
  },
  /** Dashed path O → (x, 0, 0) → (x, y, 0) → (x, y, z) to plot a point (x, then y, then z), and the point. */
  coordBox(p, { color = C.orange, pointColor = C.red, label, width = 3, visible = true } = {}) {
    const [x, y, z] = nums(p);
    const g = this.group3d({ visible });
    const fz = clamp(0, this.lo[2], this.hi[2]);
    g.legs = [
      new Seg3D(this, [0, 0, fz], [x, 0, fz], { color, width, dash: true, parent: g }),
      new Seg3D(this, [x, 0, fz], [x, y, fz], { color, width, dash: true, parent: g }),
      new Seg3D(this, [x, y, fz], [x, y, z], { color, width, dash: true, parent: g }),
    ];
    g.point = new Dot3D(this, [x, y, z], { color: pointColor, label, parent: g });
    g.draw = (o) => drawSequence(g, [...g.legs, g.point], o);
    g.redraw();
    return g;
  },
  /** Cylindrical coordinates of a point: r in the floor, the θ arc from the x-axis, the height z. */
  cylCoords([r, theta, z], { color = C.red, labels = true, arc = 0.55, visible = true } = {}) {
    const tex = Array.isArray(labels) ? labels : ['r', '\\theta', 'z'];
    const g = this.group3d({ visible });
    const fz = clamp(0, this.lo[2], this.hi[2]);
    const Q = [r * Math.cos(theta), r * Math.sin(theta), fz], Pt = [Q[0], Q[1], z];
    const O = [0, 0, fz];
    g.r = new Seg3D(this, O, Q, { color: C.orange, width: 4, parent: g });
    g.arc = new Path3D(this, arcPoints(O, [1, 0, 0], [Math.cos(theta), Math.sin(theta), 0], Math.min(arc * r, 1.2), theta, 40), { color: C.green, width: 3.5, parent: g });
    g.z = new Seg3D(this, Q, Pt, { color: C.blue, width: 4, parent: g });
    g.point = new Dot3D(this, Pt, { color, parent: g });
    g.labels = labels
      ? [
          new Label3D(this, scl(0.5, add(O, Q)), tex[0], { color: C.orange, away: [0, 0, fz + 1], parent: g }),
          new Label3D(this, arcPoints(O, [1, 0, 0], [Math.cos(theta), Math.sin(theta), 0], Math.min(arc * r, 1.2), theta / 2, 1)[1], tex[1], { color: C.green, away: O, gap: 14, parent: g }),
          new Label3D(this, scl(0.5, add(Q, Pt)), tex[2], { color: C.blue, away: [0, 0, (fz + z) / 2], parent: g }),
        ]
      : [];
    g.draw = (o) => drawSequence(g, [g.r, g.arc, g.labels[0], g.labels[1], g.z, g.labels[2], g.point].filter(Boolean), o);
    g.redraw();
    return g;
  },
  /** Spherical coordinates (φ from the +z axis): ρ from O, the φ arc from +z, the shadow in the floor, the θ arc. */
  sphCoords([rho, theta, phi], { color = C.red, labels = true, arc = 0.5, visible = true } = {}) {
    const tex = Array.isArray(labels) ? labels : ['\\rho', '\\varphi', '\\theta'];
    const g = this.group3d({ visible });
    const O = [0, 0, 0];
    const dir = [Math.cos(theta) * Math.sin(phi), Math.sin(theta) * Math.sin(phi), Math.cos(phi)];
    const Pt = scl(rho, dir), Q = [Pt[0], Pt[1], 0];
    const ra = Math.min(arc * rho, 1.2);
    g.rho = new Seg3D(this, O, Pt, { color: C.orange, width: 4, parent: g });
    g.phi = new Path3D(this, arcPoints(O, [0, 0, 1], dir, ra, phi, 40), { color: C.purple, width: 3.5, parent: g });
    g.drop = new Seg3D(this, Pt, Q, { color: C.muted, width: 3, dash: true, parent: g });
    g.shadow = new Seg3D(this, O, Q, { color: C.muted, width: 3, dash: true, parent: g });
    g.theta = new Path3D(this, arcPoints(O, [1, 0, 0], [Math.cos(theta), Math.sin(theta), 0], ra, theta, 40), { color: C.green, width: 3.5, parent: g });
    g.point = new Dot3D(this, Pt, { color, parent: g });
    const mid = (u, v, ang) => arcPoints(O, u, v, ra, ang / 2, 1)[1];
    g.labels = labels
      ? [
          new Label3D(this, scl(0.6, Pt), tex[0], { color: C.orange, away: [0, 0, rho], parent: g }),
          new Label3D(this, mid([0, 0, 1], dir, phi), tex[1], { color: C.purple, away: O, gap: 12, parent: g }),
          new Label3D(this, mid([1, 0, 0], [Math.cos(theta), Math.sin(theta), 0], theta), tex[2], { color: C.green, away: O, gap: 12, parent: g }),
        ]
      : [];
    g.draw = (o) => drawSequence(g, [g.rho, g.labels[0], g.phi, g.labels[1], g.drop, g.shadow, g.theta, g.labels[2], g.point].filter(Boolean), o);
    g.redraw();
    return g;
  },
  field(F, opts = {}) {
    return this.kid(new Field3D(this, F, opts));
  },
  paddle(at, axis, opts = {}) {
    return this.kid(new Paddle(this, at, axis, opts));
  },
});

/** Wraps a block in a group with edge labels at cube points `at` (labels stay outside the block). */
function withEdgeLabels(sp, blk, labels, at, visible = true) {
  if (!labels) return blk.set({ opacity: visible ? 1 : 0 });
  const g = new Group3D(sp, { visible });
  sp.kids.delete(blk);
  g.content.append(blk.node);
  blk.parent = g;
  g.kids.add(blk);
  g.block = blk;
  const c = blk.at(0.5, 0.5, 0.5);
  g.labels = labels.map((tex, i) => tex && new Label3D(sp, blk.at(...at[i]), tex, { size: 30, color: C.ink, away: c, gap: 12, parent: g })).filter(Boolean);
  g.draw = (o = {}) => (g.set({ opacity: 1 }), Promise.all([blk.draw(o), ...g.labels.map((l, i) => l.draw({ delay: (o.delay ?? 0) + (o.duration ?? 900) + i * 150 }))]));
  g.redraw();
  return g;
}
