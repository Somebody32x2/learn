/**
 * Fields: the 2D calculus components (calc III). Graphs, parametric and polar curves with moving points; contour
 * maps, heat maps, gradients, directional derivatives and Lagrange tangency; regions for double integrals (type I,
 * type II, polar) with sweeping strips, Riemann grids, polar tiles and nonlinear changes of variables; vector fields,
 * particle flow, streamlines, curl paddle wheels, divergence rings, line-integral walkers and Green's-theorem cells.
 *
 * Everything lives inside a Plane (viz/plane.js): this module adds methods to Plane.prototype, so
 *   const p = s.plane({ range: [-3, 3, -2, 2], names: ['x', 'y'] });
 *   const c = p.contours((x, y) => x * x + y * y, 6, { labels: true });
 *   await c.draw();
 * Objects are plane kids (clipped to it, fading and shifting with it, carried by p.applyMatrix and p.applyMap).
 * Every animation is a tween on the stage clock and lands exactly in its end state when seeking; motions that run
 * "forever" (flow particles, paddle wheels, spinning cells) are functions of a model time τ that `run(ms)` advances.
 *
 * Conventions: plane (model) coordinates, angles in radians. f(x, y) → number; F(x, y) → [P, Q]; r(t) → [x, y];
 * polar f(θ) → r; maps T(u, v) → [x, y]. Every object defaults to visible; its draw() animates it in from nothing.
 * Labels are TeX (≥ 30 px). Full reference: lectern/docs/viz-calc2d.md; demos: viz/demos-calc2d.js (#/kit).
 *
 * Curves      p.graph(f, opts) · p.parametric(r, opts) · p.polarCurve(f, opts) · p.mover(curve | r, opts)
 *             p.polarPoint([r, θ], opts) · s.axes(opts) (a plot panel) · p.marker(x, opts)
 * Scalar f    p.contours(f, levels, opts) · p.heatmap(f, opts) · p.levelCurve(f, c, opts) · p.gradientField(f, opts)
 *             p.directional(f, at, opts) · p.lagrange(f, g, k, opts) · p.critical(at, kind, opts)
 * Integrals   p.region(spec, opts) (.strip, .switchTo, .orient, .normals) · p.riemann(region | spec, opts)
 *             p.polarGrid(opts) · p.polarTile([r, θ], opts) · p.disk(center, r, opts) · p.tile(corner, size, opts)
 *             p.applyMap(T, opts) · p.resetMap()
 * Fields      p.vectorField(F, opts) · p.flow(F, opts) · p.streamlines(F, opts) · p.paddle(at, F, opts)
 *             p.divMarker(at, F, opts) · p.walker(F, r, opts) · p.circulation(F, opts)
 * Numerics (exported): deriv, deriv2, grad, curl2, div2, rk4, halton, sampleGrid, isoLines, superLevel, niceLevels,
 *             ramp, num, piTex
 */
import { svg } from '../core/dom.js';
import { extend, C } from '../core/stage.js';
import { ease, lerp } from '../core/tween.js';
import { Plane } from './plane.js';
import { Shape, paint, soft, nums, setAnchor, anchorToward, drawParts, clipSeg } from './shapes.js';

const TAU = 2 * Math.PI;
const clamp01 = (t) => Math.max(0, Math.min(1, t));
const isFn = (v) => typeof v === 'function';
const fnOf = (v) => (isFn(v) ? v : () => Number(v));
const mod = (a, n) => ((a % n) + n) % n;
const R1 = (v) => Math.round(v * 10) / 10;
const lerp2 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const add2 = (p, q, k = 1) => [p[0] + k * q[0], p[1] + k * q[1]];
const len2 = (v) => Math.hypot(v[0], v[1]);
const window01 = (t, a, b) => clamp01((t - a) / (b - a));

// ---------- numerics ----------

/** Central difference of a scalar or vector function of one variable. */
export function deriv(f, x, h = 1e-4 * (1 + Math.abs(x))) {
  const a = f(x + h), b = f(x - h);
  return Array.isArray(a) ? a.map((v, i) => (v - b[i]) / (2 * h)) : (a - b) / (2 * h);
}
/** Second derivative (central). */
export function deriv2(f, x, h = 1e-3 * (1 + Math.abs(x))) {
  const a = f(x + h), m = f(x), b = f(x - h);
  return Array.isArray(a) ? a.map((v, i) => (v - 2 * m[i] + b[i]) / (h * h)) : (a - 2 * m + b) / (h * h);
}
/** ∇f at (x, y). */
export function grad(f, x, y, h = 1e-4 * (1 + Math.abs(x) + Math.abs(y))) {
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
}
/** Scalar curl ∂Q/∂x − ∂P/∂y of F = [P, Q]. */
export function curl2(F, x, y, h = 1e-4 * (1 + Math.abs(x) + Math.abs(y))) {
  return (F(x + h, y)[1] - F(x - h, y)[1]) / (2 * h) - (F(x, y + h)[0] - F(x, y - h)[0]) / (2 * h);
}
/** Divergence ∂P/∂x + ∂Q/∂y. */
export function div2(F, x, y, h = 1e-4 * (1 + Math.abs(x) + Math.abs(y))) {
  return (F(x + h, y)[0] - F(x - h, y)[0]) / (2 * h) + (F(x, y + h)[1] - F(x, y - h)[1]) / (2 * h);
}
/** One classical Runge–Kutta step of p' = F(p). */
export function rk4(F, p, dt) {
  const k1 = F(p[0], p[1]);
  const k2 = F(p[0] + (dt / 2) * k1[0], p[1] + (dt / 2) * k1[1]);
  const k3 = F(p[0] + (dt / 2) * k2[0], p[1] + (dt / 2) * k2[1]);
  const k4 = F(p[0] + dt * k3[0], p[1] + dt * k3[1]);
  return [p[0] + (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), p[1] + (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
}
/** Halton low-discrepancy sequence (deterministic, evenly spread seeds). */
export function halton(i, b) {
  let f = 1, r = 0;
  for (let n = i; n > 0; n = Math.floor(n / b)) {
    f /= b;
    r += f * (n % b);
  }
  return r;
}

/** Samples f on an (nx + 1) × (ny + 1) grid over [x0, x1] × [y0, y1]; non-finite values become NaN (holes). */
export function sampleGrid(f, [x0, x1, y0, y1], nx, ny) {
  const v = new Float64Array((nx + 1) * (ny + 1));
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const z = f(x0 + (i / nx) * (x1 - x0), y0 + (j / ny) * (y1 - y0));
      if (Number.isFinite(z)) {
        lo = Math.min(lo, z);
        hi = Math.max(hi, z);
        v[j * (nx + 1) + i] = z;
      } else v[j * (nx + 1) + i] = NaN;
    }
  return { f, dom: [x0, x1, y0, y1], nx, ny, v, lo, hi };
}
const gx = (g, i) => g.dom[0] + (i / g.nx) * (g.dom[1] - g.dom[0]);
const gy = (g, j) => g.dom[2] + (j / g.ny) * (g.dom[3] - g.dom[2]);
// Cell corners counter-clockwise from bottom-left; edge e joins corner e and e + 1.
const CORNER = [[0, 0], [1, 0], [1, 1], [0, 1]];
const EDGE = [[0, 1], [1, 2], [2, 3], [3, 0]];
const SEG = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[0, 2]], 11: [[1, 2]], 12: [[1, 3]], 13: [[0, 1]], 14: [[3, 0]] };

function cellZ(g, i, j) {
  const W = g.nx + 1;
  return CORNER.map(([a, b]) => g.v[(j + b) * W + i + a]);
}
/** Saddle cells: is the cell's center above c? (Used by lines and fills alike, so they agree.) */
function centerAbove(g, i, j, c, z) {
  const m = g.f(gx(g, i + 0.5), gy(g, j + 0.5));
  return (Number.isFinite(m) ? m : (z[0] + z[1] + z[2] + z[3]) / 4) >= c;
}
function edgePt(g, i, j, e, z, c) {
  const [p, q] = EDGE[e];
  const t = z[p] === z[q] ? 0.5 : (c - z[p]) / (z[q] - z[p]);
  return [lerp(gx(g, i + CORNER[p][0]), gx(g, i + CORNER[q][0]), t), lerp(gy(g, j + CORNER[p][1]), gy(g, j + CORNER[q][1]), t)];
}
const edgeKey = (i, j, e) => (e === 0 ? `h${i},${j}` : e === 2 ? `h${i},${j + 1}` : e === 1 ? `v${i + 1},${j}` : `v${i},${j}`);

/** Marching squares: the level set f = c as polylines in model coordinates (closed loops repeat their first point). */
export function isoLines(g, c) {
  const pts = new Map(), segs = [];
  for (let j = 0; j < g.ny; j++)
    for (let i = 0; i < g.nx; i++) {
      const z = cellZ(g, i, j);
      if (z.some(Number.isNaN)) continue;
      let code = 0;
      z.forEach((v, k) => v >= c && (code |= 1 << k));
      let list = SEG[code];
      if (code === 5 || code === 10) list = (code === 5) === centerAbove(g, i, j, c, z) ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
      if (!list) continue;
      for (const pair of list) {
        const keys = pair.map((e) => {
          const k = edgeKey(i, j, e);
          if (!pts.has(k)) pts.set(k, edgePt(g, i, j, e, z, c));
          return k;
        });
        segs.push(keys);
      }
    }
  const at = new Map();
  segs.forEach((s, n) => s.forEach((k) => (at.get(k) ?? at.set(k, []).get(k)).push(n)));
  const used = new Uint8Array(segs.length);
  const lines = [];
  for (let n = 0; n < segs.length; n++) {
    if (used[n]) continue;
    used[n] = 1;
    const chain = segs[n].slice();
    for (const forward of [true, false])
      for (;;) {
        const end = forward ? chain[chain.length - 1] : chain[0];
        const next = (at.get(end) ?? []).find((m) => !used[m]);
        if (next === undefined) break;
        used[next] = 1;
        const other = segs[next][0] === end ? segs[next][1] : segs[next][0];
        if (forward) chain.push(other);
        else chain.unshift(other);
      }
    lines.push(chain.map((k) => pts.get(k)));
  }
  return lines;
}

/** The superlevel set {f ≥ c} as polygons (runs of full cells merged into rectangles), for filled bands. */
export function superLevel(g, c) {
  const polys = [];
  for (let j = 0; j < g.ny; j++) {
    let run = -1;
    for (let i = 0; i <= g.nx; i++) {
      const z = i < g.nx ? cellZ(g, i, j) : null;
      const bad = !z || z.some(Number.isNaN);
      let code = 0;
      if (!bad) z.forEach((v, k) => v >= c && (code |= 1 << k));
      if (code === 15 && run < 0) run = i;
      if (code !== 15 && run >= 0) {
        const [xa, xb, ya, yb] = [gx(g, run), gx(g, i), gy(g, j), gy(g, j + 1)];
        polys.push([[xa, ya], [xb, ya], [xb, yb], [xa, yb]]);
        run = -1;
      }
      if (bad || code === 0 || code === 15) continue;
      const corner = (k) => [gx(g, i + CORNER[k][0]), gy(g, j + CORNER[k][1])];
      if ((code === 5 || code === 10) && !centerAbove(g, i, j, c, z)) {
        for (let k = 0; k < 4; k++) if (code & (1 << k)) polys.push([edgePt(g, i, j, (k + 3) % 4, z, c), corner(k), edgePt(g, i, j, k, z, c)]);
        continue;
      }
      const poly = [];
      for (let k = 0; k < 4; k++) {
        const a = Boolean(code & (1 << k)), b = Boolean(code & (1 << ((k + 1) % 4)));
        if (a) poly.push(corner(k));
        if (a !== b) poly.push(edgePt(g, i, j, k, z, c));
      }
      polys.push(poly);
    }
  }
  return polys;
}

/** About k round levels strictly between lo and hi (steps 1, 2, 2.5, 5 × 10ⁿ). */
export function niceLevels(lo, hi, k = 6) {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / (k + 1);
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw * 0.999);
  const out = [];
  for (let c = (Math.floor(lo / step + 1e-9) + 1) * step; c < hi - 1e-9; c += step) out.push(Number(c.toFixed(10)));
  return out;
}

const RAMP = [C.blue, C.teal, C.green, C.yellow, C.orange, C.red];
/** Colour ramp t ∈ [0, 1] → a token mix (blue → teal → green → yellow → orange → red); adapts to dark mode. */
export function ramp(t) {
  const x = clamp01(Number.isFinite(t) ? t : 0) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(x));
  const u = Math.round((x - i) * 100);
  if (u <= 0) return RAMP[i];
  if (u >= 100) return RAMP[i + 1];
  return `color-mix(in srgb, ${RAMP[i + 1]} ${u}%, ${RAMP[i]})`;
}

/** A number for TeX: rounded to `digits`, no "-0". */
export function num(v, digits = 2) {
  if (!Number.isFinite(v)) return '\\text{undef}';
  const r = Number(v.toFixed(digits));
  return r === 0 ? '0' : String(r);
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
/** An angle as TeX: multiples of π/12 as fractions of π, anything else as a decimal. */
export function piTex(th) {
  const q = th / Math.PI;
  for (const d of [1, 2, 3, 4, 6, 8, 12]) {
    const n = Math.round(q * d);
    if (Math.abs(q * d - n) > 1e-6) continue;
    if (n === 0) return '0';
    const k = gcd(Math.abs(n), d), nn = n / k, dd = d / k;
    const top = `${Math.abs(nn) === 1 ? '' : Math.abs(nn)}\\pi`;
    return `${nn < 0 ? '-' : ''}${dd === 1 ? top : `\\frac{${top}}{${dd}}`}`;
  }
  return num(th);
}

// ---------- drawing helpers ----------

const ANCHORS = {
  center: [0.5, 0.5],
  above: [0.5, 1],
  below: [0.5, 0],
  left: [1, 0.5],
  right: [0, 0.5],
  'above left': [1, 1],
  'above right': [0, 1],
  'below left': [1, 0],
  'below right': [0, 0],
};
const anchorOf = (a) => (typeof a === 'string' ? ANCHORS[a] ?? ANCHORS.center : a);

const okPt = (p) => p && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 2e4 && Math.abs(p[1]) <= 2e4;
/**
 * SVG path data through screen points; null / non-finite / far-off points break the line. With `view` the geometry is
 * clipped to that rectangle (lines segment by segment, closed shapes as polygons), so nothing reaches past the plane.
 */
function dPath(pts, close = false, view = null) {
  if (view) return close ? dPath(clipPoly(pts.filter(okPt), view), true) : dClip(pts, view);
  let d = '', pen = false;
  for (const p of pts) {
    if (!okPt(p)) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${R1(p[0])} ${R1(p[1])}`;
    pen = true;
  }
  return close && d ? `${d}Z` : d;
}
function dClip(pts, view) {
  let d = '', end = null;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i];
    const c = okPt(p) && okPt(q) ? clipSeg(p, q, view) : null;
    if (!c) {
      end = null;
      continue;
    }
    if (!end || Math.abs(c[0] - end[0]) > 0.05 || Math.abs(c[1] - end[1]) > 0.05) d += `M${R1(c[0])} ${R1(c[1])}`;
    d += `L${R1(c[2])} ${R1(c[3])}`;
    end = [c[2], c[3]];
  }
  return d;
}
/** Sutherland–Hodgman: the part of a polygon inside the rectangle. */
function clipPoly(pts, { x, y, w, h }) {
  const sides = [
    [(p) => p[0] >= x, 0, x],
    [(p) => p[0] <= x + w, 0, x + w],
    [(p) => p[1] >= y, 1, y],
    [(p) => p[1] <= y + h, 1, y + h],
  ];
  let out = pts;
  for (const [inside, k, v] of sides) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const cur = src[i], prev = src[(i + src.length - 1) % src.length];
      const cut = () => {
        const t = (v - prev[k]) / (cur[k] - prev[k]);
        return [lerp(prev[0], cur[0], t), lerp(prev[1], cur[1], t)];
      };
      if (inside(cur)) {
        if (!inside(prev)) out.push(cut());
        out.push(cur);
      } else if (inside(prev)) out.push(cut());
    }
    if (!out.length) break;
  }
  return out;
}
const inView = (v, [x, y], m = 2) => x >= v.x - m && x <= v.x + v.w + m && y >= v.y - m && y <= v.y + v.h + m;

/** Arrowhead triangle at (x, y) pointing along unit (ux, uy). */
function headPts(x, y, ux, uy, hl = 14) {
  const w = hl * 0.5, bx = x - ux * hl, by = y - uy * hl;
  return `${R1(x)},${R1(y)} ${R1(bx - uy * w)},${R1(by + ux * w)} ${R1(bx + uy * w)},${R1(by - ux * w)}`;
}

/** A light arrow (line + head) inside `parent`; color through currentColor. */
function mkArrow(parent, { width = 4, color, head } = {}) {
  const g = svg('g', { class: 'lx-fx-arrow' });
  if (color) g.style.color = color;
  const line = paint(svg('line'), { width });
  const tip = paint(svg('polygon'), { width: 1, fill: 'currentColor' });
  g.append(line, tip);
  parent.append(g);
  return { g, line, tip, hl: head ?? Math.max(12, width * 3.4) };
}
function setArrow(a, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  if (!(L > 0.5)) {
    a.g.style.display = 'none';
    return;
  }
  a.g.style.display = '';
  const ux = dx / L, uy = dy / L, hl = Math.min(a.hl, L * 0.5);
  a.line.setAttribute('x1', R1(x1));
  a.line.setAttribute('y1', R1(y1));
  a.line.setAttribute('x2', R1(x2 - ux * hl * 0.8));
  a.line.setAttribute('y2', R1(y2 - uy * hl * 0.8));
  a.tip.setAttribute('points', headPts(x2, y2, ux, uy, hl));
}
function setLine(e, x1, y1, x2, y2) {
  e.setAttribute('x1', R1(x1));
  e.setAttribute('y1', R1(y1));
  e.setAttribute('x2', R1(x2));
  e.setAttribute('y2', R1(y2));
}
function setDot(e, x, y, r) {
  e.setAttribute('cx', R1(x));
  e.setAttribute('cy', R1(y));
  e.setAttribute('r', r);
}
const dot = (parent, r = 8) => {
  const e = svg('circle', { r, fill: 'currentColor' });
  parent.append(e);
  return e;
};
const path = (parent, { width = 3, fill = 'none', dash, color } = {}) => {
  const e = paint(svg('path'), { width, fill, dash });
  if (color) e.style.color = color;
  parent.append(e);
  return e;
};

/** Tween one numeric (or array) property of obj from its value at start to `to`, redrawing each frame. */
function tweenProp(obj, key, to, { duration = 800, delay = 0, ease: e = ease.inOut } = {}) {
  const arr = Array.isArray(to);
  let from = null;
  const grab = () => (arr ? obj[key].slice() : obj[key]);
  return obj.clock.tween({
    duration,
    delay,
    ease: e,
    start: () => (from = grab()),
    update: (t) => {
      from ??= grab();
      obj[key] = arr ? from.map((v, i) => lerp(v, to[i], t)) : lerp(from, to, t);
      obj.redraw();
    },
  });
}

/** Points along a screen polyline at arclength fractions, with unit tangents: [{ x, y, ux, uy }]. */
function alongPolyline(pts, fracs) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = L[L.length - 1];
  if (!(total > 0)) return [];
  return fracs.map((f) => {
    const s = f * total;
    let i = 1;
    while (i < L.length - 1 && L[i] < s) i++;
    const seg = L[i] - L[i - 1] || 1, t = (s - L[i - 1]) / seg;
    const [a, b] = [pts[i - 1], pts[i]];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), ux: dx / d, uy: dy / d };
  });
}

function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

// ---------- base ----------

/** A label's size in stage px, cached per TeX (re-measured when it changes; unrendered labels count as 0). */
function labelSize(a) {
  const key = a.mob.latex;
  if (a.sizeKey !== key) {
    const w = a.mob.node.offsetWidth, h = a.mob.node.offsetHeight;
    if (!w) return [0, 0];
    a.size = [w, h];
    a.sizeKey = key;
  }
  return a.size;
}
/**
 * Base of every field object: an SVG <g> nested in its plane (clipped, fading and moving with it). Subclasses keep
 * model data and rebuild their SVG in redraw() through this.P (model → stage, maps and warps included).
 * Labels are attached Tex mobs kept wholly inside the plane's rectangle; `free: true` labels (readouts) are exempt.
 */
export class FieldBase extends Shape {
  constructor(owner, cls, { color = C.blue, visible = true, opacity } = {}) {
    super(owner.stage, svg('g', { class: `lx-fx ${cls}` }), { color, visible, opacity, parent: owner });
    this.owner = owner;
  }
  /** Path data clipped to the plane's rectangle. */
  d(pts, close = false) {
    return dPath(pts, close, this.owner.view);
  }
  P(p) {
    return this.owner.project(p, this);
  }
  /** Scale: stage px per model unit (x). */
  get ux() {
    return this.owner.ux;
  }
  modelCenter() {
    return [0, 0];
  }
  redraw() {}
  sync() {
    if (this.att?.length) {
      let x = 0, y = 0, o = 1;
      for (let m = this; m; m = m.parent) {
        x += m.state.x;
        y += m.state.y;
        o *= m.state.opacity;
      }
      // Labels stay wholly inside the plane's rectangle (readouts with `free` are exempt).
      const v = this.parent?.clampPoint ? this.parent.view : null, mg = 6;
      const fit = (p, k, size, lo0, span) => {
        const lo = lo0 + mg + k * size, hi = lo0 + span - mg - (1 - k) * size;
        return lo <= hi ? Math.max(lo, Math.min(hi, p)) : lo0 + span / 2 + (k - 0.5) * size;
      };
      for (const a of this.att) {
        let ax = a.x, ay = a.y;
        if (v && !a.free) {
          const [w, h] = labelSize(a), [kx, ky] = a.mob.anchor;
          ax = fit(ax, kx, w, v.x, v.w);
          ay = fit(ay, ky, h, v.y, v.h);
        }
        a.factor = o * a.alpha;
        a.mob.set({ x: ax + x, y: ay + y });
      }
    }
    if (this.kids) for (const k of this.kids) k.sync();
  }
  /**
   * Attaches a TeX label; returns its entry { mob, x, y, alpha, free }. `bg` puts a stage-coloured box behind it (for
   * labels sitting on a line on purpose); `halo` a soft stage-coloured glow around the glyphs (lines nearby stay visible).
   */
  addLabel(tex, { size = 32, color, anchor = 'center', bg = false, halo = false, free = false } = {}) {
    const m = this.stage.tex(tex, { size, color: color ?? this.color, anchor: anchorOf(anchor) });
    if (bg) Object.assign(m.node.style, { background: 'var(--lx-stage)', padding: '0 6px', borderRadius: '8px' });
    if (halo) m.node.style.textShadow = [2, 3, 5].map((r) => `0 0 ${r}px var(--lx-stage)`).join(', ');
    const a = this.attach(m, 0, 0);
    a.free = free;
    return a;
  }
  pin(a, x, y, anchor) {
    if (!a) return;
    a.x = x;
    a.y = y;
    if (anchor) setAnchor(a.mob, anchorOf(anchor));
  }
  /** Places a label just beyond (x, y) in screen direction (dx, dy). */
  pinToward(a, x, y, dx, dy, gap = 10) {
    if (!a) return;
    const L = Math.hypot(dx, dy) || 1;
    this.pin(a, x + (dx / L) * gap, y + (dy / L) * gap, anchorToward(dx, dy));
  }
  /** Labels at the tips A, B of two arrows from S; arrows that nearly line up get their labels on opposite sides. */
  pinTips(S, a, A, b, B) {
    const da = [A[0] - S[0], A[1] - S[1]], db = [B[0] - S[0], B[1] - S[1]];
    const cr = da[0] * db[1] - da[1] * db[0], ang = Math.abs(Math.atan2(cr, da[0] * db[0] + da[1] * db[1]));
    const rot = ([x, y], p) => [x * Math.cos(p) - y * Math.sin(p), x * Math.sin(p) + y * Math.cos(p)];
    const phi = ang > 0.5 ? 0 : (cr >= 0 ? 1 : -1) * 1.2;
    if (a) this.pinToward(a, ...A, ...rot(da, -phi));
    if (b) this.pinToward(b, ...B, ...rot(db, phi));
  }
  labelsAlpha(v) {
    for (const a of this.att ?? []) a.alpha = v;
    this.sync();
  }
  /** Generic reveal: tween g from 0 to 1 (subclasses draw partially by this.g), labels fade in at the end. */
  reveal({ duration = 900, delay = 0, labels = true } = {}) {
    this.set({ opacity: 1 });
    this.g = 0;
    if (labels) this.labelsAlpha(0);
    this.redraw();
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      update: (t) => {
        this.g = t;
        if (labels) this.labelsAlpha(window01(t, 0.65, 1));
        this.redraw();
      },
    });
  }
  /** Moves a model-positioned object: moveTo([a, b]) animates `at`; moveTo(x, y) moves it like any shape. */
  moveTo(target, ...rest) {
    if (Array.isArray(target) && 'at' in this) return tweenProp(this, 'at', nums(target), rest[0]);
    return super.moveTo(target, ...rest);
  }
}
const kid = (owner, obj, opts) => owner.kid(obj, opts ?? {});

// ---------- curves ----------

/** Screen normal of a curve label: away from the plane's middle. */
function awayFromMiddle(owner, obj, x, y) {
  const [x0, x1, y0, y1] = owner.range;
  const [cx, cy] = owner.project([(x0 + x1) / 2, (y0 + y1) / 2], obj);
  const dx = x - cx, dy = y - cy;
  return Math.hypot(dx, dy) > 1 ? [dx, dy] : [0.7, -0.7];
}

/** y = f(x) over `domain`; `shown` is the drawn x-interval (draw() and traceTo grow it left to right). */
export class FnGraph extends FieldBase {
  constructor(owner, f, { domain, color = C.blue, width = 4, n = 320, dash, label, labelAt, labelSize = 32, ...opts } = {}) {
    super(owner, 'lx-graph', { color, ...opts });
    this.f = f;
    this.domain = nums(domain ?? owner.range.slice(0, 2));
    this.shown = this.domain.slice();
    this.n = n;
    this.el = path(this.node, { width, dash });
    this.labelX = labelAt ?? lerp(this.domain[0], this.domain[1], 0.85);
    this.labelAtt = label ? this.addLabel(label, { size: labelSize }) : null;
    kid(owner, this, opts);
  }
  at(x) {
    return [x, this.f(x)];
  }
  redraw() {
    const [a, b] = this.shown, pts = [];
    const [, , y0, y1] = this.owner.range, span = y1 - y0;
    const k = Math.max(2, Math.ceil((this.n * Math.abs(b - a)) / (Math.abs(this.domain[1] - this.domain[0]) || 1)));
    for (let i = 0; i <= k; i++) {
      const x = lerp(a, b, i / k), y = this.f(x);
      pts.push(Number.isFinite(y) && y > y0 - 4 * span && y < y1 + 4 * span ? this.P([x, y]) : null);
    }
    this.el.setAttribute('d', this.d(pts));
    if (this.labelAtt) {
      const x = this.labelX, [sx, sy] = this.P([x, this.f(x)]);
      const m = deriv(this.f, x), tx = this.owner.ux, ty = -m * this.owner.uy;
      this.pinToward(this.labelAtt, sx, sy, ty, -tx, 12);
    }
    this.sync();
  }
  /** Traces the graph from the left end of its domain. */
  draw({ duration = 1200, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    const [a, b] = this.domain;
    this.shown = [a, a];
    this.labelsAlpha(0);
    this.redraw();
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      update: (t) => {
        this.shown = [a, lerp(a, b, t)];
        this.labelsAlpha(window01(t, 0.7, 1));
        this.redraw();
      },
    });
  }
  /** Animates the drawn right end to x. */
  traceTo(x, opts) {
    return tweenProp(this, 'shown', [this.shown[0], x], opts);
  }
  setShown(a, b) {
    this.shown = [a, b];
    this.redraw();
    return this;
  }
  setFn(f) {
    this.f = f;
    this.redraw();
    return this;
  }
  /** morphTo(g): the graph blends from f to g (values interpolate); a mob argument works as on any mob. */
  morphTo(target, opts = {}) {
    if (!isFn(target)) return super.morphTo(target, opts);
    const { duration = 1000, delay = 0 } = opts;
    let f0 = null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (f0 = this.f),
      update: (t) => {
        f0 ??= this.f;
        const from = f0;
        this.f = t >= 1 ? target : (x) => lerp(from(x), target(x), t);
        this.redraw();
      },
    });
  }
  /** Shaded area between the graph and `base` (default the x-axis) over [a, b]. */
  area(a, b, opts) {
    return new AreaUnder(this.owner, this, a, b, opts);
  }
  /** Tangent line at x (slideTo(x) moves it along the graph). */
  tangent(x, opts) {
    return new Tangent(this.owner, this, x, opts);
  }
}

/** Area between y = f(x) and y = base(x) over span [a, b]; `signed` fills positive and negative parts apart. */
export class AreaUnder extends FieldBase {
  constructor(owner, f, a, b, { color = C.blue, base = 0, signed = false, posColor = C.green, negColor = C.red, n = 160, ...opts } = {}) {
    super(owner, 'lx-area', { color, ...opts });
    this.f = f instanceof FnGraph ? (x) => f.f(x) : f;
    this.base = fnOf(base);
    this.span = [Number(a), Number(b)];
    this.signed = signed;
    this.n = n;
    this.posEl = path(this.node, { width: 0, fill: soft(signed ? posColor : color, 32) });
    this.negEl = signed ? path(this.node, { width: 0, fill: soft(negColor, 32) }) : null;
    kid(owner, this, opts);
  }
  redraw() {
    const [a, b] = this.span, k = Math.max(2, Math.ceil(this.n * Math.min(1, Math.abs(b - a) / 2 + 0.2)));
    const xs = Array.from({ length: k + 1 }, (_, i) => lerp(a, b, i / k));
    const val = (x) => {
      const y = this.f(x);
      return Number.isFinite(y) ? y : this.base(x);
    };
    const band = (pick) => {
      if (Math.abs(b - a) < 1e-9) return '';
      const top = xs.map((x) => this.P([x, pick(val(x), this.base(x))]));
      const bot = xs.slice().reverse().map((x) => this.P([x, this.base(x)]));
      return this.d([...top, ...bot], true);
    };
    this.posEl.setAttribute('d', band(this.signed ? Math.max : (y) => y));
    if (this.negEl) this.negEl.setAttribute('d', band(Math.min));
  }
  /** Animates the right end of the span to b. */
  growTo(b, opts) {
    return tweenProp(this, 'span', [this.span[0], b], opts);
  }
  setSpan(a, b) {
    this.span = [a, b];
    this.redraw();
    return this;
  }
  /** Sweeps the shading in from the left end. */
  draw({ duration = 1000, delay = 0 } = {}) {
    const [a, b] = this.span;
    this.set({ opacity: 1 });
    this.span = [a, a];
    this.redraw();
    return tweenProp(this, 'span', [a, b], { duration, delay });
  }
}

/** Tangent segment to a graph at x, with a dot; `label: (m) => tex` writes the slope at its right end. */
export class Tangent extends FieldBase {
  constructor(owner, graph, x, { length = 3, color = C.red, width = 4, label, labelSize = 30, ...opts } = {}) {
    super(owner, 'lx-tangent', { color, ...opts });
    this.graph = graph;
    this.xv = Number(x);
    this.length = length;
    this.g = 1;
    this.el = paint(svg('line'), { width });
    this.node.append(this.el);
    this.dotEl = dot(this.node, 8);
    this.labelFn = isFn(label) ? label : label ? () => label : null;
    this.labelAtt = this.labelFn ? this.addLabel('', { size: labelSize, bg: true }) : null;
    kid(owner, this, opts);
  }
  slope() {
    return deriv(this.graph.f, this.xv);
  }
  redraw() {
    const f = this.graph.f, x = this.xv, y = f(x), m = this.slope();
    const L = Math.hypot(1, m), h = ((this.length / 2) * this.g) / L;
    const A = this.P([x - h, y - h * m]), B = this.P([x + h, y + h * m]), S = this.P([x, y]);
    setLine(this.el, ...A, ...B);
    setDot(this.dotEl, ...S, 8);
    if (this.labelAtt) {
      const tex = this.labelFn(m);
      if (tex !== this.labelAtt.mob.latex) this.labelAtt.mob.setTex(tex);
      const dx = B[0] - A[0], dy = B[1] - A[1], up = dx >= 0 ? [dy, -dx] : [-dy, dx];
      this.pinToward(this.labelAtt, ...S, ...up, 26);
    }
    this.sync();
  }
  /** Slides the tangent along the graph to x. */
  slideTo(x, opts) {
    return tweenProp(this, 'xv', x, { duration: 1200, ...opts });
  }
  draw(opts) {
    return this.reveal(opts);
  }
}

/** A parametric curve r(t) = [x, y], t ∈ [t0, t1]; `shown` is the traced t-interval. Polar curves are ParamCurves too. */
export class ParamCurve extends FieldBase {
  constructor(owner, r, { t = [0, 1], n = 400, color = C.blue, width = 4, dash, arrows = 0, ray = false, rayColor = C.orange, label, labelAt, labelSize = 32, dr, ...opts } = {}) {
    super(owner, 'lx-curve', { color, ...opts });
    this.r = r;
    this.dr = dr;
    this.t = nums(t);
    this.shown = this.t.slice();
    this.n = n;
    this.el = path(this.node, { width, dash });
    this.heads = Array.from({ length: arrows }, () => {
      const h = paint(svg('polygon'), { width: 1, fill: 'currentColor' });
      this.node.append(h);
      return h;
    });
    this.rayOn = ray;
    this.rayG = svg('g', { class: 'lx-fx-ray' });
    this.rayG.style.color = rayColor;
    this.rayEl = paint(svg('line'), { width: 3 });
    this.rayDot = dot(this.rayG, 8);
    this.rayG.prepend(this.rayEl);
    this.node.append(this.rayG);
    this.labelT = labelAt ?? lerp(this.t[0], this.t[1], 0.8);
    this.labelAtt = label ? this.addLabel(label, { size: labelSize }) : null;
    kid(owner, this, opts);
  }
  at(t) {
    return this.r(t);
  }
  vel(t) {
    return this.dr ? this.dr(t) : deriv(this.r, t);
  }
  /** Model polyline of the whole curve (n samples). */
  polyline(n = 240) {
    const [a, b] = this.t;
    return Array.from({ length: n + 1 }, (_, i) => this.r(lerp(a, b, i / n)));
  }
  redraw() {
    const [a, b] = this.shown, [t0, t1] = this.t;
    const k = Math.max(2, Math.ceil((this.n * Math.abs(b - a)) / (Math.abs(t1 - t0) || 1)));
    const pts = [];
    for (let i = 0; i <= k; i++) pts.push(this.P(this.r(lerp(a, b, i / k))));
    this.el.setAttribute('d', this.d(pts));
    const h = 1e-3 * (Math.abs(t1 - t0) || 1);
    this.heads.forEach((e, i) => {
      const ti = lerp(t0, t1, (i + 0.5) / this.heads.length);
      const on = (ti - a) * (ti - b) <= 0 && Math.abs(b - a) > 1e-9;
      e.style.display = on ? '' : 'none';
      if (!on) return;
      const [x, y] = this.P(this.r(ti)), [xa, ya] = this.P(this.r(ti - h)), [xb, yb] = this.P(this.r(ti + h));
      const d = Math.hypot(xb - xa, yb - ya) || 1, ux = (xb - xa) / d, uy = (yb - ya) / d;
      e.setAttribute('points', headPts(x + ux * 9, y + uy * 9, ux, uy, 18));
    });
    this.rayG.style.display = this.rayOn ? '' : 'none';
    if (this.rayOn) {
      const O = this.P([0, 0]), E = this.P(this.r(b));
      setLine(this.rayEl, ...O, ...E);
      setDot(this.rayDot, ...E, 8);
    }
    if (this.labelAtt) {
      const [x, y] = this.P(this.r(this.labelT));
      this.pinToward(this.labelAtt, x, y, ...awayFromMiddle(this.owner, this, x, y), 14);
    }
    this.sync();
  }
  /** Traces the curve from t0 to t1 in parameter order (orientation arrows appear as they are passed). */
  draw({ duration = 1500, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    const [a, b] = this.t;
    this.shown = [a, a];
    this.labelsAlpha(0);
    this.redraw();
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      update: (t) => {
        this.shown = [a, lerp(a, b, t)];
        this.labelsAlpha(window01(t, 0.7, 1));
        this.redraw();
      },
    });
  }
  /** Polar curves: traces from θ0 with the ray from the origin sweeping along (it stays; hideRay() removes it). */
  sweep({ duration = 3000, delay = 0, to } = {}) {
    this.rayOn = true;
    return this.draw({ duration, delay }).then(() => (to === undefined ? null : this.traceTo(to)));
  }
  hideRay() {
    this.rayOn = false;
    this.redraw();
    return this;
  }
  /** Animates the traced end to parameter t. */
  traceTo(t, opts) {
    return tweenProp(this, 'shown', [this.shown[0], t], { duration: 1200, ...opts });
  }
  setShown(a, b) {
    this.shown = [a, b];
    this.redraw();
    return this;
  }
  /** Outward normals along a closed counter-clockwise curve (flip: true for clockwise ones). */
  normals(opts) {
    return new CurveMarks(this.owner, () => [this.polyline()], 'normal', opts);
  }
}

/** Arrowheads (orient) or outward normal arrows (normal) spaced evenly along closed CCW model polylines. */
export class CurveMarks extends FieldBase {
  constructor(owner, lines, mode = 'orient', { count = 6, length = 0.8, color = C.ink, width = 3.5, head = 18, flip = false, ...opts } = {}) {
    super(owner, `lx-marks-${mode}`, { color, ...opts });
    Object.assign(this, { lines, mode, count, length, width, head, flip, g: 1, pool: [] });
    kid(owner, this, opts);
  }
  item(i) {
    if (!this.pool[i]) {
      if (this.mode === 'normal') this.pool[i] = mkArrow(this.node, { width: this.width });
      else {
        const e = paint(svg('polygon'), { width: 1, fill: 'currentColor' });
        this.node.append(e);
        this.pool[i] = { g: e };
      }
    }
    return this.pool[i];
  }
  redraw() {
    let n = 0;
    const fr = Array.from({ length: this.count }, (_, i) => (i + 0.5) / this.count);
    for (const line of this.lines()) {
      const pts = line.map((p) => this.P(p));
      for (const { x, y, ux, uy } of alongPolyline(pts, fr)) {
        const it = this.item(n++);
        it.g.style.display = '';
        if (this.mode === 'normal') {
          const L = this.length * this.ux * this.g * (this.flip ? -1 : 1);
          setArrow(it, x, y, x - uy * L, y + ux * L);
        } else {
          const hl = this.head * this.g;
          it.g.style.display = hl > 1 ? '' : 'none';
          it.g.setAttribute('points', headPts(x + (ux * hl) / 2, y + (uy * hl) / 2, ux, uy, Math.max(1, hl)));
        }
      }
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].g.style.display = 'none';
  }
  draw(opts) {
    return this.reveal(opts);
  }
}

/** A point moving along r(t) with its velocity (or unit tangent) and acceleration vectors; moveT(t1) animates t. */
export class Mover extends FieldBase {
  constructor(owner, curve, { t, velocity = true, accel = false, tangent = false, scale = 1, alen, color = C.ink, vColor = C.red, aColor = C.purple, r = 9, label, vLabel, aLabel = '\\vec a', trail = false, width = 4, labelSize = 32, ...opts } = {}) {
    super(owner, 'lx-mover', { color, ...opts });
    this.curve = curve instanceof ParamCurve ? curve : null;
    this.r = this.curve ? this.curve.r : curve;
    this.dr = this.curve?.dr;
    this.t = Number(t ?? this.curve?.t[0] ?? 0);
    Object.assign(this, { velocity, accel, tangent, scale, alen: alen ?? scale, trail, rad: r, g: 1 });
    this.aArrow = mkArrow(this.node, { width, color: aColor });
    this.vArrow = mkArrow(this.node, { width, color: vColor });
    this.dotEl = dot(this.node, r);
    this.vAtt = velocity && (vLabel ?? true) ? this.addLabel(vLabel ?? (tangent ? '\\vec T' : '\\vec v'), { size: labelSize, color: vColor }) : null;
    this.aAtt = accel && aLabel ? this.addLabel(aLabel, { size: labelSize, color: aColor }) : null;
    this.pAtt = label ? this.addLabel(label, { size: labelSize, color }) : null;
    kid(owner, this, opts);
  }
  pos() {
    return this.r(this.t);
  }
  vel() {
    return this.dr ? this.dr(this.t) : deriv(this.r, this.t);
  }
  speed() {
    return len2(this.vel());
  }
  redraw() {
    const p = this.pos(), S = this.P(p);
    setDot(this.dotEl, ...S, this.rad);
    let v = this.vel();
    if (this.tangent) v = v.map((c) => c / (len2(v) || 1));
    const g = this.g;
    const V = this.P(add2(p, v, this.scale * g));
    setArrow(this.vArrow, ...S, ...V);
    if (!this.velocity) this.vArrow.g.style.display = 'none';
    const a = deriv2(this.r, this.t), A = this.P(add2(p, a, this.alen * g));
    setArrow(this.aArrow, ...S, ...A);
    if (!this.accel) this.aArrow.g.style.display = 'none';
    if (this.vAtt) this.pinToward(this.vAtt, ...V, V[0] - S[0], V[1] - S[1]);
    if (this.aAtt) this.pinToward(this.aAtt, ...A, A[0] - S[0], A[1] - S[1]);
    if (this.pAtt) this.pinToward(this.pAtt, ...S, -(V[1] - S[1]) || -0.7, V[0] - S[0] || -0.7, 14);
    if (this.trail && this.curve) this.curve.setShown(this.curve.t[0], this.t);
    this.sync();
  }
  /** Moves the point along the curve to parameter t1 (vectors and trail follow). */
  moveT(t1, opts) {
    return tweenProp(this, 't', t1, { duration: 1500, ...opts });
  }
  /** The dot pops in, then its vectors grow. */
  draw({ duration = 900, delay = 0 } = {}) {
    return this.reveal({ duration, delay });
  }
}

/** Vertical marker line at x across a plot (with a dot on `graph`); slideTo(x) moves it. */
export class Marker extends FieldBase {
  constructor(owner, x, { graph, color = C.orange, width = 3, dash = true, label, labelSize = 30, ...opts } = {}) {
    super(owner, 'lx-marker', { color, ...opts });
    this.xv = Number(x);
    this.graph = graph;
    this.g = 1;
    this.el = paint(svg('line'), { width, dash });
    this.node.append(this.el);
    this.dotEl = graph ? dot(this.node, 8) : null;
    this.labelAtt = label ? this.addLabel(label, { size: labelSize, bg: true }) : null;
    kid(owner, this, opts);
  }
  redraw() {
    const [, , y0, y1] = this.owner.range;
    const A = this.P([this.xv, y0]), B = this.P([this.xv, lerp(y0, y1, this.g)]);
    setLine(this.el, ...A, ...B);
    if (this.dotEl) {
      const y = this.graph.f(this.xv);
      this.dotEl.style.display = Number.isFinite(y) && this.g > 0.6 ? '' : 'none';
      setDot(this.dotEl, ...this.P([this.xv, Number.isFinite(y) ? y : 0]), 8);
    }
    if (this.labelAtt) this.pin(this.labelAtt, ...this.P([this.xv, y1]), 'below');
    this.sync();
  }
  slideTo(x, opts) {
    return tweenProp(this, 'xv', x, { duration: 1200, ...opts });
  }
  draw(opts) {
    return this.reveal(opts);
  }
}

/** Polar construction of the point (r, θ): the ray of length r, the angle arc θ, the point, optional legs to the axes. */
export class PolarPoint extends FieldBase {
  constructor(owner, at, { color = C.red, arcColor = C.orange, arc = true, legs = false, labels = true, arcR, rLabel = 'r', thetaLabel = '\\theta', label, labelSize = 32, width = 4, ...opts } = {}) {
    super(owner, 'lx-polar-point', { color, ...opts });
    this.at = nums(at);
    Object.assign(this, { arc, legs, arcR, g: 1 });
    this.legX = paint(svg('line'), { width: 2.5, dash: true });
    this.legY = paint(svg('line'), { width: 2.5, dash: true });
    const legG = svg('g');
    legG.style.color = C.muted;
    legG.append(this.legX, this.legY);
    this.ray = paint(svg('line'), { width });
    this.arcG = svg('g');
    this.arcG.style.color = arcColor;
    this.arcEl = path(this.arcG, { width: 3.5 });
    this.arcHead = paint(svg('polygon'), { width: 1, fill: 'currentColor' });
    this.arcG.append(this.arcHead);
    this.node.append(legG, this.arcG, this.ray);
    this.dotEl = dot(this.node, 9);
    this.rAtt = labels && rLabel ? this.addLabel(rLabel, { size: labelSize, color }) : null;
    this.tAtt = labels && arc && thetaLabel ? this.addLabel(thetaLabel, { size: labelSize, color: arcColor }) : null;
    this.pAtt = label ? this.addLabel(label, { size: labelSize, color }) : null;
    kid(owner, this, opts);
  }
  redraw() {
    const [r, th] = this.at, g = this.g;
    const O = this.P([0, 0]), E = this.P([r * Math.cos(th), r * Math.sin(th)]);
    const gr = window01(g, 0, 0.4), ga = window01(g, 0.3, 0.8);
    setLine(this.ray, ...O, ...lerp2(O, E, gr));
    this.ray.style.display = gr > 0 ? '' : 'none';
    const ar = this.arcR ?? Math.min(0.9, Math.max(0.4, 0.3 * Math.abs(r)));
    const end = th * ga, pts = [];
    for (let i = 0; i <= 40; i++) {
      const a = (end * i) / 40;
      pts.push(this.P([ar * Math.cos(a), ar * Math.sin(a)]));
    }
    this.arcG.style.display = this.arc && ga > 0 ? '' : 'none';
    this.arcEl.setAttribute('d', this.d(pts));
    const big = Math.abs(end) * ar * this.ux > 26;
    this.arcHead.style.display = big ? '' : 'none';
    if (big) {
      const s = Math.sign(end), ux = -Math.sin(end) * s, uy = -Math.cos(end) * s, [hx, hy] = pts[40];
      this.arcHead.setAttribute('points', headPts(hx + ux * 4, hy + uy * 4, ux, uy, 16));
    }
    const show = g > 0.75;
    this.dotEl.style.display = show ? '' : 'none';
    setDot(this.dotEl, ...E, 9);
    this.legX.parentNode.style.display = this.legs && show ? '' : 'none';
    setLine(this.legX, ...E, ...this.P([r * Math.cos(th), 0]));
    setLine(this.legY, ...E, ...this.P([0, r * Math.sin(th)]));
    const mid = lerp2(O, E, 0.55), nx = -Math.sin(th), ny = -Math.cos(th);
    if (this.rAtt) this.pinToward(this.rAtt, ...mid, nx, ny, 10);
    if (this.tAtt) {
      const h = th / 2, R = ar + 0.12;
      const [x, y] = this.P([R * Math.cos(h), R * Math.sin(h)]);
      this.pinToward(this.tAtt, x, y, Math.cos(h), -Math.sin(h), 6);
    }
    if (this.pAtt) this.pinToward(this.pAtt, ...E, E[0] - O[0] || 1, E[1] - O[1], 14);
    this.sync();
  }
  /** Ray grows, the arc sweeps, the point lands; labels fade in. */
  draw({ duration = 1500, delay = 0 } = {}) {
    return this.reveal({ duration, delay });
  }
}

// ---------- scalar fields ----------

/** Grid size for a domain: n cells along the longer screen side. */
function gridDims(owner, [x0, x1, y0, y1], n) {
  const w = (x1 - x0) * owner.ux, h = (y1 - y0) * owner.uy;
  return w >= h ? [n, Math.max(4, Math.round((n * h) / w))] : [Math.max(4, Math.round((n * w) / h)), n];
}

/**
 * Contour map of f: level curves (marching squares) coloured along a ramp, optional filled bands and TeX level labels.
 * levels: an array of values or a count (round values chosen between the min and max of f on the domain).
 */
export class ContourMap extends FieldBase {
  constructor(owner, f, levels = 7, { n = 80, domain, ramp: useRamp = true, color = C.blue, colors, width = 3, labels = false, labelSize = 30, digits = 2, fill = false, fillOpacity = 0.35, lines = true, ...opts } = {}) {
    super(owner, 'lx-contours', { color, ...opts });
    this.f = f;
    const dom = nums(domain ?? owner.range);
    this.grid = sampleGrid(f, dom, ...gridDims(owner, dom, n));
    const cs = Array.isArray(levels) ? levels.map(Number) : niceLevels(this.grid.lo, this.grid.hi, levels);
    const lo = Math.min(...cs), hi = Math.max(...cs);
    this.colorOf = (c, k) => (colors ? (isFn(colors) ? colors(c) : colors[k % colors.length]) : useRamp && hi > lo ? ramp((c - lo) / (hi - lo)) : color);
    Object.assign(this, { width, labelSize, digits, fill, fillOpacity, showLines: lines, hl: null });
    this.bandG = svg('g', { class: 'lx-contour-bands' });
    this.lineG = svg('g', { class: 'lx-contour-lines' });
    this.node.append(this.bandG, this.lineG);
    this.bandG.style.opacity = fill ? fillOpacity : 0;
    this.lineG.style.display = lines ? '' : 'none';
    this.bands = [];
    if (fill) {
      const sorted = [...cs].sort((a, b) => a - b), K = sorted.length;
      const [x0, x1, y0, y1] = dom;
      const band = (polys, c) => {
        const el = path(this.bandG, { width: 0.8, fill: 'currentColor' });
        el.style.color = c;
        this.bands.push({ el, polys });
      };
      band([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], ramp(0));
      sorted.forEach((c, k) => band(superLevel(this.grid, c), ramp((k + 1) / K)));
    }
    this.levels = [];
    const want = labels === true ? cs : Array.isArray(labels) ? labels.map(Number) : [];
    cs.forEach((c, k) => this.makeLevel(c, this.colorOf(c, k), want.some((w) => Math.abs(w - c) < 1e-9)));
    kid(owner, this, opts);
  }
  makeLevel(c, color, label) {
    const el = path(this.lineG, { width: this.width });
    el.style.color = color;
    const L = { c, color, el, lines: isoLines(this.grid, c), att: label ? this.addLabel(num(c, this.digits), { size: this.labelSize, color, bg: true }) : null };
    this.levels.push(L);
    return L;
  }
  /** The level record { c, color, el, lines, att } for value c. */
  level(c) {
    return this.levels.find((L) => Math.abs(L.c - c) < 1e-9) ?? null;
  }
  redraw() {
    for (const L of this.levels) L.el.setAttribute('d', L.lines.map((l) => this.d(l.map((p) => this.P(p)))).join(''));
    for (const B of this.bands) B.el.setAttribute('d', B.polys.map((pl) => this.d(pl.map((p) => this.P(p)), true)).join(''));
    this.placeLabels();
    this.sync();
  }
  placeLabels() {
    const placed = [], v = this.owner.view, m = 34;
    for (const L of this.levels) {
      if (!L.att) continue;
      const cands = [];
      for (const l of [...L.lines].sort((a, b) => b.length - a.length).slice(0, 3))
        for (const fr of [0.5, 0.25, 0.75, 0.12, 0.88, 0.4, 0.6]) cands.push(this.P(l[Math.floor(fr * (l.length - 1))]));
      let best = null;
      for (const [x, y] of cands) {
        if (x < v.x + m || x > v.x + v.w - m || y < v.y + m || y > v.y + v.h - m) continue;
        if (placed.every(([a, b]) => Math.hypot(a - x, b - y) > 84)) {
          best = [x, y];
          break;
        }
        best ??= [x, y];
      }
      best ??= cands[0] ?? [-999, -999];
      placed.push(best);
      this.pin(L.att, ...best, 'center');
    }
  }
  /** Bands fade in, level curves draw from the lowest to the highest, labels fade in last. */
  draw({ duration = 1600, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    const k = this.levels.length, win = k > 1 ? duration * 0.55 : duration;
    const jobs = this.levels.map((L, i) => drawParts(this.clock, [L.el], { duration: win, delay: delay + (k > 1 ? ((duration - win) * i) / (k - 1) : 0) }));
    const bandTo = this.fill ? this.fillOpacity : 0;
    this.bandG.style.opacity = 0;
    this.labelsAlpha(0);
    jobs.push(
      this.clock.tween({
        duration,
        delay,
        ease: ease.linear,
        update: (t) => {
          this.bandG.style.opacity = bandTo * window01(t, 0, 0.5);
          this.labelsAlpha(window01(t, 0.8, 1));
        },
      }),
    );
    return Promise.all(jobs);
  }
  /** Adds the level curve f = c (drawn in); `label: true` labels it. */
  addLevel(c, { color, label = false, duration = 900, delay = 0 } = {}) {
    const L = this.level(c) ?? this.makeLevel(c, color ?? this.colorOf(c, this.levels.length), label);
    this.redraw();
    if (L.att) L.att.alpha = 0;
    return Promise.all([
      drawParts(this.clock, [L.el], { duration, delay }),
      L.att &&
        this.clock.tween({
          duration: 400,
          delay: delay + duration * 0.8,
          update: (t) => {
            L.att.alpha = t;
            this.sync();
          },
        }),
    ]);
  }
  /** Thickens level c (added if missing) and dims the others; highlight(null) or unhighlight() restores. */
  highlight(c, { color, dim = 0.25, duration = 600, delay = 0 } = {}) {
    let L = c === null || c === undefined ? null : this.level(c);
    if (c !== null && c !== undefined && !L) {
      L = this.makeLevel(c, color ?? this.colorOf(c, this.levels.length), false);
      L.el.style.opacity = 0;
      this.redraw();
    }
    if (L && color) L.el.style.color = color;
    const from = this.levels.map((K) => [parseFloat(K.el.style.opacity || '1'), parseFloat(K.el.getAttribute('stroke-width'))]);
    this.hl = L ? L.c : null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      update: (t) =>
        this.levels.forEach((K, i) => {
          const on = !L || K === L;
          K.el.style.opacity = lerp(from[i][0], on ? 1 : dim, t);
          K.el.setAttribute('stroke-width', lerp(from[i][1], L && K === L ? this.width * 2.2 : this.width, t));
          if (t >= 1 && !L) K.el.style.color = K.color;
        }),
    });
  }
  unhighlight(opts) {
    return this.highlight(null, opts);
  }
}

/**
 * Directional derivative at a point: unit vector u (angle), ∇f, the projection of ∇f on u (a bar of signed length
 * D_u f = ∇f·u), an optional polar plot of D_u f (the circle with diameter ∇f) and a live readout.
 */
export class Directional extends FieldBase {
  constructor(owner, f, at, { angle = 0, ulen = 1.5, gscale = 1, grad: showGrad = true, projection = true, polarPlot = false, color = C.ink, uColor = C.orange, gColor = C.red, posColor = C.green, negColor = C.purple, uLabel = '\\vec u', gLabel = '\\nabla f', readout = { x: 760, y: 70 }, readoutLabel = 'D_{\\vec u} f', readoutSize = 34, digits = 2, labelSize = 32, ...opts } = {}) {
    super(owner, 'lx-directional', { color, ...opts });
    this.f = f;
    this.at = nums(at);
    Object.assign(this, { angle, ulen, gscale, showGrad, projection, polarPlot, posColor, negColor, digits, readoutLabel, g: 1 });
    this.circle = path(this.node, { width: 2.5, dash: true, color: C.muted });
    this.projLine = paint(svg('line'), { width: 2.5, dash: true });
    this.projLine.style.color = C.muted;
    this.bar = paint(svg('line'), { width: 9 });
    this.node.append(this.projLine, this.bar);
    this.gArrow = mkArrow(this.node, { width: 4.5, color: gColor });
    this.uArrow = mkArrow(this.node, { width: 4.5, color: uColor });
    this.polarDot = dot(this.node, 7);
    this.dotEl = dot(this.node, 9);
    this.uAtt = uLabel ? this.addLabel(uLabel, { size: labelSize, color: uColor }) : null;
    this.gAtt = showGrad && gLabel ? this.addLabel(gLabel, { size: labelSize, color: gColor }) : null;
    this.rd = readout ? this.addLabel('', { size: readoutSize, color, free: true, anchor: 'center' }) : null;
    if (this.rd) this.pin(this.rd, readout.x, readout.y);
    kid(owner, this, opts);
  }
  gradient() {
    return grad(this.f, ...this.at);
  }
  /** D_u f = ∇f · u at the current point and angle. */
  value() {
    const g = this.gradient();
    return g[0] * Math.cos(this.angle) + g[1] * Math.sin(this.angle);
  }
  /** The angle of ∇f (turnTo(d.gradAngle()) points u uphill). */
  gradAngle() {
    const g = this.gradient();
    return Math.atan2(g[1], g[0]);
  }
  redraw() {
    const p = this.at, S = this.P(p), gv = this.gradient(), k = this.gscale * this.g;
    const u = [Math.cos(this.angle), Math.sin(this.angle)], D = gv[0] * u[0] + gv[1] * u[1];
    const U = this.P(add2(p, u, this.ulen * this.g)), G = this.P(add2(p, gv, k)), F = this.P(add2(p, u, D * k));
    setArrow(this.uArrow, ...S, ...U);
    setArrow(this.gArrow, ...S, ...G);
    if (!this.showGrad) this.gArrow.g.style.display = 'none';
    const pr = this.projection && this.showGrad;
    this.projLine.style.display = this.bar.style.display = pr ? '' : 'none';
    setLine(this.projLine, ...G, ...F);
    setLine(this.bar, ...S, ...F);
    this.bar.style.color = D >= 0 ? this.posColor : this.negColor;
    this.bar.style.opacity = 0.75;
    this.circle.style.display = this.polarDot.style.display = this.polarPlot ? '' : 'none';
    if (this.polarPlot) {
      const c = add2(p, gv, k / 2), R = (len2(gv) * k) / 2, pts = [];
      for (let i = 0; i <= 72; i++) pts.push(this.P([c[0] + R * Math.cos((i / 72) * TAU), c[1] + R * Math.sin((i / 72) * TAU)]));
      this.circle.setAttribute('d', this.d(pts));
      setDot(this.polarDot, ...F, 7);
      this.polarDot.style.color = this.bar.style.color;
    }
    setDot(this.dotEl, ...S, 9);
    this.pinTips(S, this.uAtt, U, this.gAtt, G);
    if (this.rd) {
      const tex = `${this.readoutLabel} = ${num(D, this.digits)}`;
      if (tex !== this.rd.mob.latex) this.rd.mob.setTex(tex);
    }
    this.sync();
  }
  /** Turns u to `angle` (radians); the bar, polar dot and readout follow. */
  turnTo(angle, opts) {
    return tweenProp(this, 'angle', angle, { duration: 1400, ...opts });
  }
  /** Vectors grow from the point, readout fades in. */
  draw({ duration = 1000, delay = 0 } = {}) {
    return this.reveal({ duration, delay });
  }
}

/** Lagrange picture: the constraint curve g = k, a point sliding along it, ∇f and ∇g (normalized) at the point. */
export class Lagrange extends FieldBase {
  constructor(owner, f, g, k, { at = 0.2, len = 1.2, n = 120, color = C.purple, fColor = C.blue, gColor = C.red, hitColor = C.yellow, curve = true, fLabel = '\\nabla f', gLabel = '\\nabla g', labelSize = 32, width = 4, ...opts } = {}) {
    super(owner, 'lx-lagrange', { color, ...opts });
    Object.assign(this, { f, gfn: g, k, len, hitColor, ptColor: C.ink, g: 1 });
    const grid = sampleGrid(g, owner.range, ...gridDims(owner, owner.range, n));
    this.path = isoLines(grid, k).sort((a, b) => b.length - a.length)[0] ?? [[0, 0]];
    const P = this.path;
    this.closed = P.length > 2 && len2(add2(P[0], P[P.length - 1], -1)) < 1e-6;
    this.cum = [0];
    for (let i = 1; i < P.length; i++) this.cum.push(this.cum[i - 1] + len2(add2(P[i], P[i - 1], -1)));
    this.curveEl = curve ? path(this.node, { width }) : null;
    this.fArrow = mkArrow(this.node, { width: 4.5, color: fColor });
    this.gArrow = mkArrow(this.node, { width: 4.5, color: gColor });
    this.dotEl = dot(this.node, 10);
    this.fAtt = fLabel ? this.addLabel(fLabel, { size: labelSize, color: fColor }) : null;
    this.gAtt = gLabel ? this.addLabel(gLabel, { size: labelSize, color: gColor }) : null;
    this.u = this.paramOf(at);
    kid(owner, this, opts);
  }
  /** Arclength fraction u ∈ [0, 1] → point on the constraint (wraps on closed curves). */
  pointAt(u) {
    const total = this.cum[this.cum.length - 1] || 1;
    const s = (this.closed ? mod(u, 1) : clamp01(u)) * total;
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < s) i++;
    const t = (s - this.cum[i - 1]) / (this.cum[i] - this.cum[i - 1] || 1);
    return lerp2(this.path[i - 1], this.path[i] ?? this.path[i - 1], t);
  }
  /** A fraction or a model point (→ the fraction of the nearest point on the curve). */
  paramOf(target) {
    if (!Array.isArray(target)) return Number(target);
    let best = 0, bd = Infinity;
    this.path.forEach((p, i) => {
      const d = len2(add2(p, target, -1));
      if (d < bd) [bd, best] = [d, i];
    });
    return this.cum[best] / (this.cum[this.cum.length - 1] || 1);
  }
  /** Angle between ∇f and ∇g (radians; 0 or π at a tangency). */
  angle() {
    const p = this.pointAt(this.u), a = grad(this.f, ...p), b = grad(this.gfn, ...p);
    return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (len2(a) * len2(b) || 1))));
  }
  redraw() {
    if (this.curveEl) this.curveEl.setAttribute('d', this.d(this.path.map((p) => this.P(p))));
    const p = this.pointAt(this.u), S = this.P(p);
    const unit = (v) => v.map((c) => (c / (len2(v) || 1)) * this.len * this.g);
    const F = this.P(add2(p, unit(grad(this.f, ...p)))), G = this.P(add2(p, unit(grad(this.gfn, ...p))));
    setArrow(this.fArrow, ...S, ...F);
    setArrow(this.gArrow, ...S, ...G);
    setDot(this.dotEl, ...S, 10);
    const a = this.angle();
    this.dotEl.style.color = Math.min(a, Math.PI - a) < 0.05 ? this.hitColor : this.ptColor;
    this.pinTips(S, this.fAtt, F, this.gAtt, G);
    this.sync();
  }
  /** Slides the point to arclength fraction u, or to the curve point nearest [x, y]. */
  slide(target, opts) {
    return tweenProp(this, 'u', this.paramOf(target), { duration: 1600, ...opts });
  }
  draw({ duration = 1200, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    return Promise.all([this.curveEl && drawParts(this.clock, [this.curveEl], { duration, delay }), this.reveal({ duration: duration * 0.6, delay: delay + duration * 0.4 })]);
  }
}

/** A critical-point glyph: 'min' (ring), 'max' (filled ring), 'saddle' (two crossing arcs). */
export class Critical extends FieldBase {
  constructor(owner, at, kind = 'min', { color, label, labelSize = 30, size = 13, ...opts } = {}) {
    const col = color ?? { min: C.blue, max: C.red, saddle: C.purple }[kind] ?? C.ink;
    super(owner, `lx-critical lx-critical-${kind}`, { color: col, ...opts });
    Object.assign(this, { at: nums(at), kind, size });
    this.ring = paint(svg('circle'), { width: 3.5, fill: kind === 'max' ? soft(col, 45) : 'none' });
    this.arcs = path(this.node, { width: 3.5 });
    this.node.prepend(this.ring);
    this.core = dot(this.node, 5);
    this.labelAtt = label ? this.addLabel(label, { size: labelSize, color: col, bg: true }) : null;
    kid(owner, this, opts);
  }
  redraw() {
    const [x, y] = this.P(this.at), r = this.size;
    this.pivot = [x, y];
    setDot(this.ring, x, y, r);
    this.ring.style.display = this.kind === 'saddle' ? 'none' : '';
    setDot(this.core, x, y, 5);
    this.arcs.setAttribute('d', this.kind === 'saddle' ? `M${x - r} ${y - r}Q${x} ${y} ${x - r} ${y + r}M${x + r} ${y - r}Q${x} ${y} ${x + r} ${y + r}` : '');
    if (this.labelAtt) this.pin(this.labelAtt, x + r + 4, y - r - 4, 'above right');
    this.render();
  }
  /** Pops in (lands from a little larger). */
  draw({ duration = 450, delay = 0 } = {}) {
    this.set({ opacity: 0, scale: 1.6 });
    return this.animate({ opacity: 1, scale: 1 }, { duration, delay, ease: ease.out });
  }
}

// ---------- regions ----------

/**
 * A region piece: type I { x: [a, b], y: [g1, g2] } (g's functions of x or numbers), type II { y: [c, d], x: [h1, h2] }
 * (h's functions of y), polar { theta: [α, β], r: [r1, r2] } (r's functions of θ; r: [r2] means r1 = 0). A rectangle
 * { x: [a, b], y: [c, d] } is type I unless `type: 'II'`. tex: { a, b, lo, hi } labels the strip ends and limits.
 * Internally: outer variable s ∈ [a, b], inner bounds lo(s) ≤ · ≤ hi(s).
 */
function pieceOf(spec) {
  const tex = spec.tex ?? {};
  const th = spec.theta ?? spec['θ'];
  if (th) {
    const r = spec.r.length === 1 ? [0, spec.r[0]] : spec.r;
    return { kind: 'polar', a: Number(th[0]), b: Number(th[1]), lo: fnOf(r[0]), hi: fnOf(r[1]), tex };
  }
  const xs = spec.x, ys = spec.y;
  const kind = spec.type ?? (xs.some(isFn) && !ys.some(isFn) ? 'II' : 'I');
  if (kind === 'II') return { kind, a: Number(ys[0]), b: Number(ys[1]), lo: fnOf(xs[0]), hi: fnOf(xs[1]), tex };
  return { kind: 'I', a: Number(xs[0]), b: Number(xs[1]), lo: fnOf(ys[0]), hi: fnOf(ys[1]), tex };
}
function piecePt(pc, s, u) {
  const r = lerp(pc.lo(s), pc.hi(s), u);
  return pc.kind === 'I' ? [s, r] : pc.kind === 'II' ? [r, s] : [r * Math.cos(s), r * Math.sin(s)];
}
function pieceHas(pc, x, y) {
  let s, w;
  if (pc.kind === 'I') [s, w] = [x, y];
  else if (pc.kind === 'II') [s, w] = [y, x];
  else {
    w = Math.hypot(x, y);
    s = pc.a + mod(Math.atan2(y, x) - pc.a, TAU);
  }
  if (s < pc.a - 1e-9 || s > pc.b + 1e-9) return false;
  const lo = pc.lo(s), hi = pc.hi(s);
  return w >= Math.min(lo, hi) - 1e-9 && w <= Math.max(lo, hi) + 1e-9;
}
/** Counter-clockwise outline (model) of a piece. */
function pieceOutline(pc, n = 120) {
  const m = Math.max(8, Math.round(n / 4)), pts = [];
  for (let i = 0; i <= n; i++) pts.push(piecePt(pc, lerp(pc.a, pc.b, i / n), 0));
  for (let i = 1; i < m; i++) pts.push(piecePt(pc, pc.b, i / m));
  for (let i = n; i >= 0; i--) pts.push(piecePt(pc, lerp(pc.a, pc.b, i / n), 1));
  for (let i = m - 1; i > 0; i--) pts.push(piecePt(pc, pc.a, i / m));
  return signedArea(pts) < 0 ? pts.reverse() : pts;
}
/** Bound curves lo (u = 0), hi (u = 1) and the sides at s = a, s = b, all sampled (maps can bend the sides too). */
function pieceEdges(pc, n = 120) {
  const m = Math.max(8, Math.round(n / 4));
  const curve = (u) => Array.from({ length: n + 1 }, (_, i) => piecePt(pc, lerp(pc.a, pc.b, i / n), u));
  const side = (s) => Array.from({ length: m + 1 }, (_, i) => piecePt(pc, s, i / m));
  return { lo: curve(0), hi: curve(1), sa: side(pc.a), sb: side(pc.b) };
}
const fullTurn = (pc) => pc.kind === 'polar' && pc.b - pc.a >= TAU - 1e-9;
function zeroLo(pc) {
  for (let i = 0; i <= 16; i++) if (Math.abs(pc.lo(lerp(pc.a, pc.b, i / 16))) > 1e-12) return false;
  return true;
}
/** Boundary loops of a piece: its outline, or for a full turn of θ the outer loop (CCW) and the inner one (CW, a hole). */
function pieceLoops(pc, n = 120) {
  if (!fullTurn(pc)) return [pieceOutline(pc, n)];
  const ring = (u) => Array.from({ length: n + 1 }, (_, i) => piecePt(pc, lerp(pc.a, pc.b, i / n), u));
  const outer = ring(1);
  if (signedArea(outer) < 0) outer.reverse();
  if (zeroLo(pc)) return [outer];
  const inner = ring(0);
  if (signedArea(inner) > 0) inner.reverse();
  return [outer, inner];
}
const piecesOf = (spec) => (spec instanceof Region ? spec.pieces : [spec].flat().map(pieceOf));
function bboxOf(pieces) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const pc of pieces)
    for (const [x, y] of pieceOutline(pc, 60)) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return [x0, x1, y0, y1];
}

/**
 * A region for double integrals: one piece or an array of pieces of the same kind (see pieceOf). Filled softly, with
 * its boundary edges (lower/upper, left/right or inner/outer curves, plus the straight sides); `open: true` dashes
 * the boundary (an open set). strip(s) adds the representative strip; switchTo(spec) changes the order of integration.
 */
export class Region extends FieldBase {
  constructor(owner, spec, { color = C.blue, fill, width = 3.5, open = false, n = 120, loColor = C.green, hiColor = C.red, ...opts } = {}) {
    super(owner, 'lx-region', { color, ...opts });
    Object.assign(this, { width, open, n, loColor, hiColor, roles: false, activeStrip: null });
    this.fillEl = path(this.node, { width: 0, fill: fill ?? soft(color, 22) });
    this.setSpec(spec);
    kid(owner, this, opts);
  }
  setSpec(spec) {
    this.pieces = piecesOf(spec);
    this.edgeG = svg('g', { class: 'lx-region-edges' });
    this.node.append(this.edgeG);
    this.edges = this.pieces.map(() => {
      const mk = (c) => path(this.edgeG, { width: this.width, dash: this.open, color: c });
      return { lo: mk(), hi: mk(), sa: mk(), sb: mk() };
    });
    this.paintRoles();
  }
  paintRoles() {
    for (const e of this.edges) {
      e.lo.style.color = this.roles ? this.loColor : '';
      e.hi.style.color = this.roles ? this.hiColor : '';
    }
  }
  /** Colour the inner-bound edges (lo: where a strip enters, hi: where it leaves). */
  showRoles(on = true) {
    this.roles = on;
    this.paintRoles();
    return this;
  }
  contains(x, y) {
    return this.pieces.some((pc) => pieceHas(pc, x, y));
  }
  bbox() {
    return bboxOf(this.pieces);
  }
  /** Positively oriented boundary loops of the pieces (model): outer loops counter-clockwise, holes clockwise. */
  outlines() {
    return this.pieces.flatMap((pc) => pieceLoops(pc, this.n));
  }
  redraw() {
    this.fillEl.setAttribute('d', this.outlines().map((o) => this.d(o.map((p) => this.P(p)), true)).join(''));
    this.pieces.forEach((pc, i) => {
      const E = pieceEdges(pc, this.n), el = this.edges[i], full = fullTurn(pc);
      for (const k of ['lo', 'hi', 'sa', 'sb']) {
        const skip = full && (k === 'sa' || k === 'sb' || (k === 'lo' && zeroLo(pc)));
        el[k].setAttribute('d', skip ? '' : this.d(E[k].map((p) => this.P(p))));
      }
    });
  }
  /** Edges draw in, then the fill fades in. */
  draw({ duration = 1200, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    this.fillEl.style.opacity = 0;
    return Promise.all([
      drawParts(this.clock, [...this.edgeG.children], { duration, delay }),
      this.clock.tween({ duration: duration * 0.5, delay: delay + duration * 0.5, ease: ease.out, update: (t) => (this.fillEl.style.opacity = t) }),
    ]);
  }
  /** The representative strip at outer value s (x for type I, y for type II, θ for polar). */
  strip(s, opts) {
    this.activeStrip = new Strip(this.owner, this, s, opts);
    return this.activeStrip;
  }
  /** Arrowheads around the boundary, counter-clockwise (positive orientation). */
  orient(opts) {
    return new CurveMarks(this.owner, () => this.outlines(), 'orient', opts);
  }
  /** Outward unit normals along the boundary. */
  normals(opts) {
    return new CurveMarks(this.owner, () => this.outlines(), 'normal', opts);
  }
  /**
   * Re-describes the same set in the other order: the old edges fade, the new description's edges draw in, and a
   * strip (if one was showing) is replaced by the new kind of strip at the middle of the new outer range.
   */
  switchTo(spec, { duration = 1800, delay = 0 } = {}) {
    const oldG = this.edgeG, old = this.activeStrip;
    this.setSpec(spec);
    this.redraw();
    const jobs = [
      this.clock.tween({ duration: duration * 0.45, delay, ease: ease.out, update: (t) => (oldG.style.opacity = 1 - t) }).then(() => oldG.remove()),
      drawParts(this.clock, [...this.edgeG.children], { duration: duration * 0.55, delay: delay + duration * 0.45 }),
    ];
    if (old) {
      const pcs = this.pieces, a = Math.min(...pcs.map((p) => p.a)), b = Math.max(...pcs.map((p) => p.b));
      jobs.push(old.fadeOut({ duration: duration * 0.4, delay }).then(() => old.remove()));
      const ns = this.strip((a + b) / 2, old.opts);
      jobs.push(ns.draw({ duration: duration * 0.5, delay: delay + duration * 0.5 }));
    }
    return Promise.all(jobs);
  }
}

/** Stage box [x, y, w, h] of a pinned label (plane-local, before any clamping). */
function attBox(a) {
  const [w, h] = labelSize(a), [kx, ky] = a.mob.anchor;
  return [a.x - kx * w, a.y - ky * h, w, h];
}
const overlap = (a, b) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));

const elSize = new WeakMap();
/** Boxes of the plane's visible tick labels and axis names (plane-local stage px), so strip labels can avoid them. */
function planeLabelBoxes(plane, skip) {
  const box = plane.ticks?.node;
  if (!box || plane.tickAtt?.alpha <= 0.01) return [];
  const out = [];
  for (const e of box.children) {
    if (skip?.has(e) || e.style.visibility === 'hidden') continue;
    let s = elSize.get(e);
    if (!s) {
      s = [e.offsetWidth, e.offsetHeight];
      if (!s[0]) continue;
      elSize.set(e, s);
    }
    const [w, h] = s, x = parseFloat(e.style.left), y = parseFloat(e.style.top), c = e.classList;
    const [kx, ky] = c.contains('lx-tick-x') ? [0.5, 0] : c.contains('lx-tick-y') ? [1, 0.5] : c.contains('lx-name-x') ? [1, 1] : [0, 0];
    out.push([x - kx * w, y - ky * h, w, h]);
  }
  return out;
}
/**
 * The representative strip of a region at outer value s: a segment from the inner lower bound to the upper one,
 * an arrow entering (lo colour) and one leaving (hi colour) labelled with the bounds' TeX, and dashed limit lines at
 * the ends of the outer range labelled with tex.a / tex.b. sweep(to) moves it across.
 */
export class Strip extends FieldBase {
  constructor(owner, region, s, opts = {}) {
    const { color = C.yellow, ds = 0, arrows = true, labels = true, limits = true, width = 5, labelSize = 32, ...rest } = opts;
    super(owner, 'lx-strip', { color, ...rest });
    Object.assign(this, { region, s: Number(s), ds, arrows, limits, opts, g: 1 });
    const pcs = region.pieces;
    this.a = Math.min(...pcs.map((p) => p.a));
    this.b = Math.max(...pcs.map((p) => p.b));
    this.limitG = svg('g');
    this.limitG.style.color = C.muted;
    this.limA = paint(svg('line'), { width: 2.5, dash: true });
    this.limB = paint(svg('line'), { width: 2.5, dash: true });
    this.limitG.append(this.limA, this.limB);
    this.band = path(this.node, { width: 0, fill: soft(color, 35) });
    this.node.prepend(this.limitG);
    this.seg = paint(svg('line'), { width });
    this.node.append(this.seg);
    this.inA = mkArrow(this.node, { width: 4, color: region.loColor });
    this.outA = mkArrow(this.node, { width: 4, color: region.hiColor });
    const first = pcs[0].tex, last = pcs[pcs.length - 1].tex;
    const L = (tex, c) => (labels && tex ? this.addLabel(tex, { size: labelSize, color: c, halo: true }) : null);
    const texOf = (k) => pcs.find((p) => p.tex[k])?.tex[k];
    this.loAtt = L(texOf('lo'), region.loColor);
    this.hiAtt = L(texOf('hi'), region.hiColor);
    this.aAtt = limits ? L(first.a, C.ink) : null;
    this.bAtt = limits ? L(last.b, C.ink) : null;
    if (rest.visible !== false) region.showRoles(true);
    kid(owner, this, rest);
  }
  piece() {
    const pcs = this.region.pieces;
    return pcs.find((p) => this.s >= p.a - 1e-9 && this.s <= p.b + 1e-9) ?? pcs[0];
  }
  redraw() {
    const pc = this.piece(), s = this.s;
    const A = this.P(piecePt(pc, s, 0)), B0 = this.P(piecePt(pc, s, 1)), B = lerp2(A, B0, this.g);
    let dx = B0[0] - A[0], dy = B0[1] - A[1];
    if (Math.hypot(dx, dy) < 1) [dx, dy] = pc.kind === 'I' ? [0, -1] : pc.kind === 'II' ? [1, 0] : [Math.cos(s), -Math.sin(s)];
    const d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d, L = 48;
    setLine(this.seg, ...A, ...B);
    const ar = this.arrows && this.g > 0.6 ? '' : 'none';
    this.inA.g.style.display = this.outA.g.style.display = ar;
    if (!ar) {
      setArrow(this.inA, A[0] - ux * L, A[1] - uy * L, A[0], A[1]);
      setArrow(this.outA, B0[0], B0[1], B0[0] + ux * L, B0[1] + uy * L);
    }
    if (this.ds > 0) {
      const h = this.ds / 2, pts = [];
      for (let i = 0; i <= 12; i++) pts.push(this.P(piecePt(pc, lerp(s - h, s + h, i / 12), 0)));
      for (let i = 12; i >= 0; i--) pts.push(this.P(piecePt(pc, lerp(s - h, s + h, i / 12), lerp(0, 1, this.g))));
      this.band.setAttribute('d', this.d(pts, true));
    } else this.band.setAttribute('d', '');
    const tex = pc.tex;
    if (this.loAtt && tex.lo && tex.lo !== this.loAtt.mob.latex) this.loAtt.mob.setTex(tex.lo);
    if (this.hiAtt && tex.hi && tex.hi !== this.hiAtt.mob.latex) this.hiAtt.mob.setTex(tex.hi);
    this.limitG.style.display = this.limits ? '' : 'none';
    const placed = [];
    if (this.limits) {
      const [x0, x1, y0, y1] = this.region.bbox(), [px0, px1, py0, py1] = this.owner.range;
      const R = Math.hypot(Math.max(Math.abs(x0), Math.abs(x1)), Math.max(Math.abs(y0), Math.abs(y1)));
      // Type I / II limits sit on the axis row (taking the place of the plane's tick there) when the axis is in view.
      const ay = py0 <= 0 && 0 <= py1 ? 0 : y0, ax = px0 <= 0 && 0 <= px1 ? 0 : x0;
      const ends = (v) => (pc.kind === 'I' ? [[v, Math.min(y0, ay)], [v, Math.max(y1, ay)]] : pc.kind === 'II' ? [[Math.min(x0, ax), v], [Math.max(x1, ax), v]] : [[0, 0], [R * Math.cos(v), R * Math.sin(v)]]);
      const [a0, a1] = ends(this.a).map((p) => this.P(p)), [b0, b1] = ends(this.b).map((p) => this.P(p));
      setLine(this.limA, ...a0, ...a1);
      setLine(this.limB, ...b0, ...b1);
      if (pc.kind === 'I') {
        const [qa, qb] = [this.P([this.a, ay]), this.P([this.b, ay])];
        this.pin(this.aAtt, qa[0], qa[1] + 8, 'below');
        this.pin(this.bAtt, qb[0], qb[1] + 8, 'below');
      } else if (pc.kind === 'II') {
        const [qa, qb] = [this.P([ax, this.a]), this.P([ax, this.b])];
        this.pin(this.aAtt, qa[0] - 8, qa[1], 'left');
        this.pin(this.bAtt, qb[0] - 8, qb[1], 'left');
      } else {
        this.pinToward(this.aAtt, ...a1, a1[0] - a0[0], a1[1] - a0[1], 8);
        this.pinToward(this.bAtt, ...b1, b1[0] - b0[0], b1[1] - b0[1], 8);
      }
      for (const att of [this.aAtt, this.bAtt]) if (att) placed.push(attBox(att));
    }
    if (this.loAtt || this.hiAtt) {
      const outline = this.region.outlines().flatMap((o) => o.map((p) => this.P(p)));
      // the strip and its two arrows are obstacles too
      const s0 = [A[0] - ux * L, A[1] - uy * L], s1 = [B0[0] + ux * L, B0[1] + uy * L], sl = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
      for (let i = 0, k = Math.max(2, Math.ceil(sl / 6)); i <= k; i++) outline.push(lerp2(s0, s1, i / k));
      placed.push(...planeLabelBoxes(this.owner, this.hiddenTicks));
      this.placeBound(this.loAtt, A, [-ux, -uy], L, placed, outline);
      this.placeBound(this.hiAtt, B0, [ux, uy], L, placed, outline);
    }
    this.sync();
  }
  /**
   * Places a bound label near its arrow: beyond the arrow, or beside it on either side, whichever keeps the label inside
   * the plane, off the other labels and off the region's boundary (in that order of importance).
   */
  placeBound(att, [x, y], [ux, uy], L, placed, obstacles) {
    if (!att) return;
    const [w, h] = labelSize(att), v = this.owner.view, m = 6, n = [-uy, ux];
    const at = (d) => [x + ux * d, y + uy * d];
    const dir = (a, b) => [ux * a + n[0] * b, uy * a + n[1] * b];
    const tip = at(L + 6), mid = at(L * 0.5), far = at(L + 40);
    const cands = [[tip, dir(1, 0)], [tip, dir(1, 1)], [tip, dir(1, -1)], [mid, dir(0, 1)], [mid, dir(0, -1)], [tip, dir(0, 1)], [tip, dir(0, -1)], [far, dir(1, 1)], [far, dir(1, -1)]];
    // further out to either side, for crowded corners
    for (const d of [60, 100]) for (const sgn of [1, -1]) cands.push([[tip[0] + n[0] * d * sgn, tip[1] + n[1] * d * sgn], dir(0, sgn)]);
    let best = null;
    for (const [[cx, cy], [dx, dy]] of cands) {
      const dl = Math.hypot(dx, dy), k = anchorToward(dx, dy), px = cx + (dx / dl) * 10, py = cy + (dy / dl) * 10;
      const bx0 = px - k[0] * w, by0 = py - k[1] * h;
      // where the label really lands once kept inside the plane; moving it there costs a little
      const bx = Math.min(Math.max(bx0, v.x + m), v.x + v.w - m - w), by = Math.min(Math.max(by0, v.y + m), v.y + v.h - m - h);
      const box = [bx, by, w, h];
      let score = Math.abs(bx - bx0) + Math.abs(by - by0);
      for (const b of placed) score += overlap(box, b) * 2;
      for (const [ox, oy] of obstacles) if (ox > bx - 4 && ox < bx + w + 4 && oy > by - 4 && oy < by + h + 4) score += 10;
      if (!best || score < best.score - 1e-9) best = { score, px: px + bx - bx0, py: py + by - by0, k, box };
    }
    this.pin(att, best.px, best.py, best.k);
    placed.push(best.box);
  }
  /** Sweeps the strip to outer value `to` (default: the far end of the range). */
  sweep(to = this.b, opts) {
    return tweenProp(this, 's', to, { duration: 2400, ...opts });
  }
  slideTo(s, opts) {
    return tweenProp(this, 's', s, { duration: 900, ...opts });
  }
  /** Limit lines and the segment draw in, arrows and labels follow; the region's bound edges take their colours. */
  draw({ duration = 1200, delay = 0 } = {}) {
    this.region.showRoles(true);
    return Promise.all([this.reveal({ duration, delay }), this.limits && drawParts(this.clock, [this.limA, this.limB], { duration: duration * 0.6, delay })]);
  }
  /** The plane's tick labels under the limit labels (same place, usually the same number) are hidden while they show. */
  sync() {
    super.sync();
    const box = this.region && this.owner.ticks?.node;
    if (!box) return;
    this.hiddenTicks ??= new Set();
    const pts = [this.aAtt, this.bAtt].filter((a) => a && this.limits && a.factor > 0.3).map((a) => [a.x, a.y]);
    for (const t of box.querySelectorAll('.lx-plane-tick')) {
      const tx = parseFloat(t.style.left), ty = parseFloat(t.style.top);
      const hit = pts.some(([x, y]) => Math.hypot(x - tx, y - ty) < 34);
      if (hit === this.hiddenTicks.has(t)) continue;
      t.style.visibility = hit ? 'hidden' : '';
      if (hit) this.hiddenTicks.add(t);
      else this.hiddenTicks.delete(t);
    }
  }
  remove() {
    for (const t of this.hiddenTicks ?? []) t.style.visibility = '';
    this.hiddenTicks?.clear();
    super.remove();
  }
}

/**
 * Riemann grid over a region (or a rectangle spec): cells whose sample point lies in the region, coloured by f along
 * the ramp (or soft `color`); polar regions get polar cells (n = [nr, nθ]). refine(n) crossfades to a finer grid.
 */
export class Riemann extends FieldBase {
  constructor(owner, region, { n = 4, f, color = C.blue, rule = 'mid', polar, readout, readoutSize = 34, ...opts } = {}) {
    super(owner, 'lx-riemann', { color, ...opts });
    this.pieces = piecesOf(region);
    this.polar = polar ?? this.pieces[0].kind === 'polar';
    Object.assign(this, { f, rule, readout, gen: null });
    const bb = bboxOf(this.pieces);
    this.dom = this.polar ? [0, Math.max(Math.hypot(bb[0], bb[2]), Math.hypot(bb[1], bb[3]), Math.hypot(bb[0], bb[3]), Math.hypot(bb[1], bb[2])), Math.min(...this.pieces.map((p) => p.a)), Math.max(...this.pieces.map((p) => p.b))] : bb;
    if (this.polar) this.dom[1] = Math.max(...this.pieces.map((pc) => Math.max(...Array.from({ length: 41 }, (_, i) => pc.hi(lerp(pc.a, pc.b, i / 40))))));
    this.rd = readout ? this.addLabel('', { size: readoutSize, color: C.ink, free: true }) : null;
    if (this.rd) this.pin(this.rd, readout.x, readout.y);
    this.build(n);
    kid(owner, this, opts);
  }
  build(n) {
    const [nx, ny] = Array.isArray(n) ? n : [n, n];
    const [a0, a1, b0, b1] = this.dom, da = (a1 - a0) / nx, db = (b1 - b0) / ny;
    const off = this.rule === 'mid' ? 0.5 : this.rule === 'll' ? 0 : 1;
    const toXY = (a, b) => (this.polar ? [a * Math.cos(b), a * Math.sin(b)] : [a, b]);
    const cells = [];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const sp = toXY(a0 + (i + off) * da, b0 + (j + off) * db);
        if (!this.pieces.some((pc) => pieceHas(pc, ...sp))) continue;
        const ra = a0 + i * da, rb = b0 + j * db;
        const poly = this.polar
          ? [...Array.from({ length: 9 }, (_, k) => toXY(ra, rb + (db * k) / 8)), ...Array.from({ length: 9 }, (_, k) => toXY(ra + da, rb + db - (db * k) / 8))]
          : [[ra, rb], [ra + da, rb], [ra + da, rb + db], [ra, rb + db]];
        const area = this.polar ? (ra + da / 2) * da * db : da * db;
        cells.push({ poly, sp, v: this.f ? this.f(...sp) : 1, area });
      }
    const vs = cells.map((c) => c.v), lo = Math.min(...vs), hi = Math.max(...vs);
    const g = svg('g', { class: 'lx-riemann-gen' });
    for (const c of cells) {
      const col = this.f && hi > lo ? ramp((c.v - lo) / (hi - lo)) : this.color;
      c.el = paint(svg('path'), { width: Math.max(0.5, Math.min(1.5, (Math.min(da, this.polar ? da : db) * this.owner.ux) / 10)), fill: soft(col, this.f ? 55 : 28) });
      c.el.style.color = this.f ? col : this.color;
      g.append(c.el);
    }
    this.node.append(g);
    this.n = [nx, ny];
    this.cells = cells;
    this.sumValue = cells.reduce((s, c) => s + c.v * c.area, 0);
    const prev = this.gen;
    this.gen = g;
    this.redraw();
    return prev;
  }
  /** Σ f(sample) ΔA over the current cells (area if no f). */
  sum() {
    return this.sumValue;
  }
  redraw() {
    for (const c of this.cells ?? []) c.el.setAttribute('d', this.d(c.poly.map((p) => this.P(p)), true));
    if (this.rd) {
      const tex = isFn(this.readout.tex) ? this.readout.tex(this.sumValue, this.n) : `\\sum f\\,\\Delta A \\approx ${num(this.sumValue)}`;
      if (tex !== this.rd.mob.latex) this.rd.mob.setTex(tex);
    }
    this.sync();
  }
  /** Cells appear in a quick sweep. */
  draw({ duration = 1000, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    const cells = this.cells, k = cells.length;
    cells.forEach((c) => (c.el.style.opacity = 0));
    this.labelsAlpha(0);
    return this.clock.tween({
      duration,
      delay,
      ease: ease.linear,
      update: (t) => {
        cells.forEach((c, i) => (c.el.style.opacity = window01(t, (0.7 * i) / k, (0.7 * i) / k + 0.3)));
        this.labelsAlpha(window01(t, 0.7, 1));
      },
    });
  }
  /** Crossfades to an n (or [nx, ny]) grid; the readout updates. */
  refine(n, { duration = 900, delay = 0 } = {}) {
    const old = this.build(n), cells = this.cells;
    cells.forEach((c) => (c.el.style.opacity = 0));
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      update: (t) => {
        if (old) old.style.opacity = 1 - t;
        cells.forEach((c) => (c.el.style.opacity = t));
        if (t >= 1) old?.remove();
      },
    });
  }
}

/** Polar grid: circles every rStep up to rMax and rays every thetaStep (optional θ labels at the rim). */
export class PolarGrid extends FieldBase {
  constructor(owner, { rMax, rStep = 1, thetaStep = Math.PI / 6, labels = false, labelSize = 30, color = 'color-mix(in srgb, var(--lx-blue) 40%, var(--lx-faint))', width = 1.8, ...opts } = {}) {
    super(owner, 'lx-polar-grid', { color, ...opts });
    const [x0, x1, y0, y1] = owner.range;
    this.rMax = rMax ?? Math.max(Math.hypot(x0, y0), Math.hypot(x1, y1), Math.hypot(x0, y1), Math.hypot(x1, y0));
    Object.assign(this, { rStep, thetaStep });
    this.rings = [];
    for (let r = rStep; r <= this.rMax + 1e-9; r += rStep) this.rings.push({ r, el: path(this.node, { width }) });
    this.rays = [];
    for (let th = 0; th < TAU - 1e-9; th += thetaStep) this.rays.push({ th, el: path(this.node, { width }), att: labels ? this.addLabel(piTex(th), { size: labelSize, color: C.ink, bg: true }) : null });
    kid(owner, this, opts);
  }
  redraw() {
    for (const { r, el } of this.rings) el.setAttribute('d', this.d(Array.from({ length: 97 }, (_, i) => this.P([r * Math.cos((i / 96) * TAU), r * Math.sin((i / 96) * TAU)]))));
    const lab = this.rMax * 0.92;
    for (const { th, el, att } of this.rays) {
      el.setAttribute('d', this.d([this.P([0, 0]), this.P([this.rMax * Math.cos(th), this.rMax * Math.sin(th)])]));
      if (att) this.pin(att, ...this.P([lab * Math.cos(th), lab * Math.sin(th)]), 'center');
    }
    this.sync();
  }
  draw({ duration = 1200, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    this.labelsAlpha(0);
    return Promise.all([
      drawParts(this.clock, [...this.rings, ...this.rays].map((o) => o.el), { duration, delay }),
      this.clock.tween({ duration: 400, delay: delay + duration * 0.7, update: (t) => this.labelsAlpha(t) }),
    ]);
  }
}

/** The polar area element: the tile r..r+dr × θ..θ+dθ, labelled dr (radial side) and r dθ (outer arc). */
export class PolarTile extends FieldBase {
  constructor(owner, at, { dr = 0.5, dtheta = Math.PI / 8, color = C.orange, width = 3, labels = true, drLabel = 'dr', arcLabel = 'r\\,d\\theta', labelSize = 30, ...opts } = {}) {
    super(owner, 'lx-polar-tile', { color, ...opts });
    this.at = nums(at);
    this.size = [dr, dtheta];
    this.g = 1;
    this.el = path(this.node, { width, fill: soft(color, 40) });
    this.drAtt = labels && drLabel ? this.addLabel(drLabel, { size: labelSize, color, bg: true }) : null;
    this.arcAtt = labels && arcLabel ? this.addLabel(arcLabel, { size: labelSize, color, bg: true }) : null;
    kid(owner, this, opts);
  }
  redraw() {
    const [r, th] = this.at, dr = this.size[0] * this.g, dt = this.size[1] * this.g;
    const pt = (rr, tt) => this.P([rr * Math.cos(tt), rr * Math.sin(tt)]);
    const pts = [...Array.from({ length: 17 }, (_, k) => pt(r, th + (dt * k) / 16)), ...Array.from({ length: 17 }, (_, k) => pt(r + dr, th + dt - (dt * k) / 16))];
    this.el.setAttribute('d', this.d(pts, true));
    const S = pt(r + dr / 2, th), O = this.P([0, 0]);
    this.pinToward(this.drAtt, ...S, Math.sin(th), Math.cos(th), 8);
    const M = pt(r + dr, th + dt / 2);
    this.pinToward(this.arcAtt, ...M, M[0] - O[0], M[1] - O[1], 8);
    this.sync();
  }
  /** Grows from nothing to its full dr × dθ. */
  grow(opts) {
    return this.reveal({ duration: 1000, ...opts });
  }
  draw(opts) {
    return this.grow(opts);
  }
  /** Animates to new dr, dθ. */
  resize(dr, dtheta, opts) {
    return tweenProp(this, 'size', [dr, dtheta], opts);
  }
}

/** A disk of radius r about a point; `open: true` (default) dashes its boundary. resize(r), moveTo([a, b]). */
export class Disk extends FieldBase {
  constructor(owner, at, r, { open = true, color = C.purple, fill, width = 3, center = true, label, labelSize = 30, ...opts } = {}) {
    super(owner, 'lx-disk', { color, ...opts });
    this.at = nums(at);
    this.r = Number(r);
    this.g = 1;
    this.el = path(this.node, { width, dash: open, fill: fill ?? soft(color, 20) });
    this.dotEl = center ? dot(this.node, 6) : null;
    this.labelAtt = label ? this.addLabel(label, { size: labelSize, color }) : null;
    kid(owner, this, opts);
  }
  redraw() {
    const r = this.r * this.g, [a, b] = this.at;
    this.el.setAttribute('d', this.d(Array.from({ length: 73 }, (_, i) => this.P([a + r * Math.cos((i / 72) * TAU), b + r * Math.sin((i / 72) * TAU)])), true));
    if (this.dotEl) setDot(this.dotEl, ...this.P(this.at), 6);
    if (this.labelAtt) this.pinToward(this.labelAtt, ...this.P([a + r * 0.71, b + r * 0.71]), 1, -1, 6);
    this.sync();
  }
  resize(r, opts) {
    return tweenProp(this, 'r', r, opts);
  }
  draw(opts) {
    return this.reveal(opts);
  }
}

/** A (u, v) tile [u0, u0 + du] × [v0, v0 + dv], sampled so maps curve it; `map: T` draws its image T(tile). */
export class Tile extends FieldBase {
  constructor(owner, corner, size, { map, color = C.orange, width = 3, n = 12, label, labelSize = 30, ...opts } = {}) {
    super(owner, 'lx-tile', { color, ...opts });
    Object.assign(this, { corner: nums(corner), size: nums(size), map, n, g: 1 });
    this.el = path(this.node, { width, fill: soft(color, 40) });
    this.labelAtt = label ? this.addLabel(label, { size: labelSize, color, bg: true }) : null;
    kid(owner, this, opts);
  }
  points() {
    const [u0, v0] = this.corner, [du, dv] = this.size.map((v) => v * this.g), n = this.n, T = this.map ?? ((u, v) => [u, v]);
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([u0 + (du * i) / n, v0]);
    for (let i = 0; i < n; i++) pts.push([u0 + du, v0 + (dv * i) / n]);
    for (let i = 0; i < n; i++) pts.push([u0 + du - (du * i) / n, v0 + dv]);
    for (let i = 0; i < n; i++) pts.push([u0, v0 + dv - (dv * i) / n]);
    return pts.map((p) => T(...p));
  }
  redraw() {
    const pts = this.points().map((p) => this.P(p));
    this.el.setAttribute('d', this.d(pts, true));
    if (this.labelAtt) {
      const [x, y] = pts[Math.floor(this.n * 1.5)];
      this.pinToward(this.labelAtt, x, y, ...awayFromMiddle(this.owner, this, x, y), 10);
    }
    this.sync();
  }
  draw(opts) {
    return this.reveal(opts);
  }
  /**
   * The tangent parallelogram at T(u0, v0) with sides T_u du and T_v dv (area |J| du dv), drawn in plane
   * coordinates. T: opts.map, else the tile's map, else the plane's last applyMap.
   */
  jacobian({ map, ...opts } = {}) {
    const T = map ?? this.map ?? this.owner.mapT ?? ((u, v) => [u, v]);
    const [u0, v0] = this.corner, [du, dv] = this.size;
    const base = T(u0, v0), Tu = deriv((u) => T(u, v0), u0).map((c) => c * du), Tv = deriv((v) => T(u0, v), v0).map((c) => c * dv);
    return new Parallelogram(this.owner, base, Tu, Tv, opts);
  }
}

/** Parallelogram base + s·a + t·b (dashed by default), with optional side labels. */
export class Parallelogram extends FieldBase {
  constructor(owner, base, a, b, { color = C.ink, width = 3, dash = true, labels, labelSize = 30, ...opts } = {}) {
    super(owner, 'lx-parallelogram', { color, ...opts });
    Object.assign(this, { base: nums(base), a: nums(a), b: nums(b), g: 1 });
    this.el = path(this.node, { width, dash, fill: soft(color, 12) });
    this.aArrow = mkArrow(this.node, { width: 3.5 });
    this.bArrow = mkArrow(this.node, { width: 3.5 });
    this.atts = (labels ?? []).map((tex) => (tex ? this.addLabel(tex, { size: labelSize, color, bg: true }) : null));
    kid(owner, this, opts);
  }
  redraw() {
    const g = this.g, o = this.base, A = add2(o, this.a, g), B = add2(o, this.b, g), AB = add2(A, this.b, g);
    const [So, Sa, Sb, Sab] = [o, A, B, AB].map((p) => this.P(p));
    this.el.setAttribute('d', this.d([So, Sa, Sab, Sb], true));
    setArrow(this.aArrow, ...So, ...Sa);
    setArrow(this.bArrow, ...So, ...Sb);
    const C0 = lerp2(So, Sab, 0.5);
    [Sa, Sb].forEach((S, i) => {
      const M = lerp2(So, S, 0.5);
      this.pinToward(this.atts[i], ...M, M[0] - C0[0], M[1] - C0[1], 8);
    });
    this.sync();
  }
  draw(opts) {
    return this.reveal(opts);
  }
}

/** Sampled copy of the plane's grid and axes, used while a nonlinear map bends them. */
class WarpGrid extends FieldBase {
  constructor(owner, { step = 1 } = {}) {
    super(owner, 'lx-warp-grid', { color: C.muted, visible: false });
    owner.content.prepend(this.node);
    const [x0, x1, y0, y1] = owner.range, sx = x1 - x0, sy = y1 - y0;
    this.lines = [];
    const add = (p, q, axis) => {
      const k = Math.max(16, Math.ceil(len2(add2(q, p, -1)) * 6));
      const el = path(this.node, axis ? { width: 3, color: C.muted } : { width: 1.6, color: 'color-mix(in srgb, var(--lx-blue) 40%, var(--lx-faint))' });
      if (!axis) el.style.strokeOpacity = 0.8;
      this.lines.push({ el, pts: Array.from({ length: k + 1 }, (_, i) => lerp2(p, q, i / k)) });
    };
    for (let i = Math.ceil((x0 - sx) / step); i * step <= x1 + sx + 1e-9; i++) if (i) add([i * step, y0 - sy], [i * step, y1 + sy]);
    for (let i = Math.ceil((y0 - sy) / step); i * step <= y1 + sy + 1e-9; i++) if (i) add([x0 - sx, i * step], [x1 + sx, i * step]);
    add([x0 - sx, 0], [x1 + sx, 0], true);
    add([0, y0 - sy], [0, y1 + sy], true);
    owner.kid(this, {});
  }
  redraw() {
    for (const { el, pts } of this.lines) el.setAttribute('d', this.d(pts.map((p) => this.P(p))));
  }
}


// ---------- vector fields ----------

/** Grid points (multiples of step) strictly inside a domain. */
function latticeIn([x0, x1, y0, y1], step) {
  const pts = [], m = step * 0.2;
  for (let i = Math.ceil((x0 + m) / step); i * step <= x1 - m + 1e-9; i++)
    for (let j = Math.ceil((y0 + m) / step); j * step <= y1 - m + 1e-9; j++) pts.push([i * step, j * step]);
  return pts;
}

/** Quiver plot of F: arrows from grid points, scaled so the longest is maxLen (or all maxLen if normalize). */
export class VectorField extends FieldBase {
  constructor(owner, F, { step = 1, domain, scale, normalize = false, colorBy = 'magnitude', color = C.blue, width = 3, head = 11, maxLen, center = false, ...opts } = {}) {
    super(owner, 'lx-vector-field', { color, ...opts });
    const dom = nums(domain ?? owner.range);
    Object.assign(this, { F, scaleOpt: scale, normalize, colorBy, center, maxLen: maxLen ?? 0.85 * step, g: 1, dom });
    this.pts = latticeIn(dom, step);
    this.arrows = this.pts.map(() => mkArrow(this.node, { width, head }));
    [this.k, this.maxM] = this.measure(F);
    kid(owner, this, opts);
  }
  measure(F) {
    let M = 0;
    for (const p of this.pts) {
      const m = len2(F(...p));
      if (Number.isFinite(m)) M = Math.max(M, m);
    }
    return [this.scaleOpt ?? (M > 0 ? this.maxLen / M : 1), M || 1];
  }
  redraw() {
    const [x0, x1] = this.dom;
    this.pts.forEach((p, i) => {
      const a = this.arrows[i], v = this.F(...p), m = len2(v);
      const gi = window01(this.g, ((p[0] - x0) / (x1 - x0 || 1)) * 0.5, ((p[0] - x0) / (x1 - x0 || 1)) * 0.5 + 0.5);
      if (!Number.isFinite(m) || m < 1e-12 || gi <= 0) {
        a.g.style.display = 'none';
        return;
      }
      const w = this.normalize ? v.map((c) => (c / m) * this.maxLen) : v.map((c) => c * this.k);
      const tail = this.center ? add2(p, w, -0.5) : p;
      const T0 = this.P(tail), T1 = this.P(add2(tail, w, gi));
      if (!inView(this.owner.view, T0) || !inView(this.owner.view, T1)) {
        a.g.style.display = 'none';
        return;
      }
      setArrow(a, ...T0, ...T1);
      a.g.style.color = this.colorBy === 'magnitude' ? ramp(m / this.maxM) : '';
    });
  }
  /** Arrows grow from their tails, sweeping left to right. */
  draw({ duration = 1200, delay = 0 } = {}) {
    return this.reveal({ duration, delay, labels: false });
  }
  /** Blends the field into G (arrows, scale and colours interpolate). */
  setField(G, { duration = 1200, delay = 0 } = {}) {
    let from = null;
    const [k1, M1] = this.measure(G);
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (from = [this.F, this.k, this.maxM]),
      update: (t) => {
        from ??= [this.F, this.k, this.maxM];
        const [F0, k0, M0] = from;
        this.F = t >= 1 ? G : (x, y) => lerp2(F0(x, y), G(x, y), t);
        this.k = lerp(k0, k1, t);
        this.maxM = lerp(M0, M1, t);
        this.redraw();
      },
    });
  }
}

/**
 * Particles drifting along F. Each particle's path is integrated once (RK4) from a deterministic seed; at model time
 * τ it sits at age (τ + phase) mod life with a short trail, so any τ is drawn exactly (seeking works). run(ms) advances τ.
 */
export class Flow extends FieldBase {
  constructor(owner, F, { particles = 60, seeds, life = 3, trail = 0.6, dt = 0.02, speed = 1, color = C.ink, colorBy, r = 5, width = 3, domain, ...opts } = {}) {
    super(owner, 'lx-flow', { color, ...opts });
    const [x0, x1, y0, y1] = nums(domain ?? owner.range), ex = 0.15 * (x1 - x0), ey = 0.15 * (y1 - y0);
    Object.assign(this, { F, life, trail, dt, speed, colorBy, rad: r, tau: 0 });
    const ss = seeds ?? Array.from({ length: particles }, (_, k) => [lerp(x0, x1, halton(k + 1, 2)), lerp(y0, y1, halton(k + 1, 3))]);
    const steps = Math.ceil(life / dt);
    let M = 0;
    this.parts = ss.map((seed, k) => {
      const traj = [nums(seed)];
      let p = traj[0];
      for (let i = 0; i < steps; i++) {
        const q = rk4(F, p, dt);
        if (!Number.isFinite(q[0]) || !Number.isFinite(q[1]) || q[0] < x0 - ex || q[0] > x1 + ex || q[1] < y0 - ey || q[1] > y1 + ey) break;
        traj.push((p = q));
      }
      M = Math.max(M, len2(F(...traj[0])) || 0);
      const g = svg('g');
      const tr = path(g, { width });
      tr.style.strokeOpacity = 0.5;
      const d = dot(g, r);
      this.node.append(g);
      return { traj, phase: halton(k + 1, 5) * life, g, tr, d };
    });
    this.maxM = M || 1;
    kid(owner, this, opts);
  }
  redraw() {
    const { life, dt } = this;
    for (const P of this.parts) {
      const age = mod(this.tau + P.phase, life), idx = age / dt, i0 = Math.floor(idx);
      if (i0 >= P.traj.length - 1) {
        P.g.style.display = 'none';
        continue;
      }
      P.g.style.display = '';
      const pos = lerp2(P.traj[i0], P.traj[i0 + 1], idx - i0);
      const start = Math.max(0, Math.ceil(idx - this.trail / dt));
      const pts = [];
      for (let i = start; i <= i0; i++) pts.push(this.P(P.traj[i]));
      const S = this.P(pos);
      pts.push(S);
      P.tr.setAttribute('d', this.d(pts));
      setDot(P.d, ...S, this.rad);
      P.d.style.display = inView(this.owner.view, S) ? '' : 'none';
      const left = (P.traj.length - 1) * dt - age;
      P.g.style.opacity = Math.min(1, age / 0.25, left / 0.25);
      if (this.colorBy === 'magnitude') P.g.style.color = ramp(len2(this.F(...pos)) / this.maxM);
    }
  }
  /** Advances model time by ms/1000 × speed (linear); the end state depends only on the final τ. */
  run(ms = 4000, { delay = 0 } = {}) {
    return tweenProp(this, 'tau', this.tau + (ms / 1000) * this.speed, { duration: ms, delay, ease: ease.linear });
  }
  setTime(tau) {
    this.tau = tau;
    this.redraw();
    return this;
  }
  draw({ duration = 500, delay = 0 } = {}) {
    return this.fadeIn({ shift: [0, 0], duration, delay });
  }
}

/** Streamlines of F through seeds (default: an even spread), each `length` long, with a direction arrowhead. */
export class Streamlines extends FieldBase {
  constructor(owner, F, { seeds, n = 14, length = 6, h = 0.04, color = C.teal, width = 2.5, arrows = true, domain, ...opts } = {}) {
    super(owner, 'lx-streamlines', { color, ...opts });
    const [x0, x1, y0, y1] = nums(domain ?? owner.range), ex = 0.1 * (x1 - x0), ey = 0.1 * (y1 - y0);
    const G = (x, y) => {
      const v = F(x, y), m = len2(v);
      return m > 1e-9 && Number.isFinite(m) ? [v[0] / m, v[1] / m] : [NaN, NaN];
    };
    const ss = seeds ?? Array.from({ length: n }, (_, k) => [lerp(x0, x1, halton(k + 1, 2)), lerp(y0, y1, halton(k + 1, 3))]);
    const steps = Math.ceil(length / 2 / h);
    const run = (p0, sgn) => {
      const out = [];
      let p = p0;
      for (let i = 0; i < steps; i++) {
        const q = rk4((x, y) => G(x, y).map((c) => c * sgn), p, h);
        if (!Number.isFinite(q[0]) || q[0] < x0 - ex || q[0] > x1 + ex || q[1] < y0 - ey || q[1] > y1 + ey) break;
        out.push((p = q));
      }
      return out;
    };
    this.lines = ss.map((s) => {
      const seed = nums(s);
      return [...run(seed, -1).reverse(), seed, ...run(seed, 1)];
    });
    this.els = this.lines.map(() => path(this.node, { width }));
    this.heads = arrows ? this.lines.map(() => {
      const e = paint(svg('polygon'), { width: 1, fill: 'currentColor' });
      this.node.append(e);
      return e;
    }) : [];
    kid(owner, this, opts);
  }
  redraw() {
    this.lines.forEach((l, i) => {
      const pts = l.map((p) => this.P(p));
      this.els[i].setAttribute('d', this.d(pts));
      const h = this.heads[i];
      if (!h) return;
      const [m] = alongPolyline(pts, [0.5]);
      h.style.display = m ? '' : 'none';
      if (m) h.setAttribute('points', headPts(m.x + m.ux * 7, m.y + m.uy * 7, m.ux, m.uy, 14));
    });
  }
  draw({ duration = 1400, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    return drawParts(this.clock, [...this.els, ...this.heads], { duration, delay });
  }
}

/** Curl meter: a paddle wheel at a point that turns at the fluid's angular speed curl F / 2 (× k) as τ advances. */
export class Paddle extends FieldBase {
  constructor(owner, at, F, { size = 0.45, spokes = 4, k = 1, color = C.purple, width = 4, label, labelSize = 30, ...opts } = {}) {
    super(owner, 'lx-paddle', { color, ...opts });
    Object.assign(this, { at: nums(at), F, size, k, angle: 0, g: 1 });
    this.rim = paint(svg('circle'), { width: 2, dash: true });
    this.node.append(this.rim);
    this.spokes = Array.from({ length: spokes }, () => {
      const s = paint(svg('line'), { width }), b = paint(svg('line'), { width: width + 3 });
      this.node.append(s, b);
      return [s, b];
    });
    this.hub = dot(this.node, 6);
    this.labelAtt = label ? this.addLabel(label, { size: labelSize, color, bg: true }) : null;
    kid(owner, this, opts);
  }
  curl() {
    return curl2(this.F, ...this.at);
  }
  redraw() {
    const S = this.P(this.at), R = this.size * this.ux * this.g;
    setDot(this.rim, ...S, R);
    setDot(this.hub, ...S, 6);
    this.spokes.forEach(([s, b], i) => {
      const psi = this.angle + (i * TAU) / this.spokes.length, ux = Math.cos(psi), uy = -Math.sin(psi);
      const E = [S[0] + ux * R, S[1] + uy * R], w = R * 0.32;
      setLine(s, ...S, ...E);
      setLine(b, E[0] - uy * w, E[1] + ux * w, E[0] + uy * w, E[1] - ux * w);
    });
    if (this.labelAtt) this.pin(this.labelAtt, S[0], S[1] - R - 10, 'above');
    this.sync();
  }
  /** Turns for ms of clock time at angular speed k · curl F / 2 (counter-clockwise when curl > 0). */
  spin(ms = 3000, { delay = 0 } = {}) {
    return tweenProp(this, 'angle', this.angle + ((this.k * this.curl()) / 2) * (ms / 1000), { duration: ms, delay, ease: ease.linear });
  }
  draw(opts) {
    return this.reveal(opts);
  }
}

/** Divergence meter: a ring of dots carried by F, drawn relative to its moving centre, so it swells where div F > 0. */
export class DivMarker extends FieldBase {
  constructor(owner, at, F, { radius = 0.45, dots = 12, period = 1.6, color = C.teal, r = 5, ...opts } = {}) {
    super(owner, 'lx-div-marker', { color, ...opts });
    Object.assign(this, { at: nums(at), F, radius, n: dots, period, rad: r, tau: 0, steps: 80, key: '' });
    this.ref = paint(svg('circle'), { width: 2, dash: true });
    this.ref.style.color = C.muted;
    this.ringEl = path(this.node, { width: 2.5, fill: soft(color, 18) });
    this.node.prepend(this.ref);
    this.dots = Array.from({ length: dots }, () => dot(this.node, r));
    kid(owner, this, opts);
  }
  div() {
    return div2(this.F, ...this.at);
  }
  trajectories() {
    const key = this.at.join(',');
    if (key === this.key) return;
    this.key = key;
    const dt = this.period / this.steps;
    const integ = (p0) => {
      const out = [p0];
      for (let i = 0; i < this.steps; i++) out.push(rk4(this.F, out[i], dt));
      return out;
    };
    this.center = integ(this.at);
    this.trajs = Array.from({ length: this.n }, (_, k) => integ(add2(this.at, [Math.cos((k / this.n) * TAU), Math.sin((k / this.n) * TAU)], this.radius)));
  }
  redraw() {
    this.trajectories();
    const age = mod(this.tau, this.period), idx = (age / this.period) * this.steps, i0 = Math.min(this.steps - 1, Math.floor(idx)), f = idx - i0;
    const c = lerp2(this.center[i0], this.center[i0 + 1], f);
    const pts = this.trajs.map((tr) => this.P(add2(this.at, add2(lerp2(tr[i0], tr[i0 + 1], f), c, -1))));
    pts.forEach((S, k) => setDot(this.dots[k], ...S, this.rad));
    this.ringEl.setAttribute('d', this.d(pts, true));
    const o = Math.min(1, (this.period - age) / 0.2);
    this.ringEl.style.opacity = o;
    this.dots.forEach((d) => (d.style.opacity = o));
    setDot(this.ref, ...this.P(this.at), this.radius * this.ux);
  }
  /** Advances model time (the ring breathes once per period). */
  run(ms = 4000, { delay = 0 } = {}) {
    return tweenProp(this, 'tau', this.tau + ms / 1000, { duration: ms, delay, ease: ease.linear });
  }
  draw({ duration = 500, delay = 0 } = {}) {
    return this.fadeIn({ shift: [0, 0], duration, delay });
  }
}

/**
 * Line-integral walker: a point moving along r(t) with F (at the point) and the unit tangent T, the projection of F on
 * T as a bar (F·T, green when F helps), live readouts, and beside it a plot of the integrand whose running area is
 * the work so far. against: 's' plots F·T against arclength; 't' plots F(r(t))·r′(t) against t. go(t) walks.
 */
export class Walker extends FieldBase {
  constructor(owner, F, r, opts = {}) {
    const { t = [0, 1], at, Fscale = 0.5, tlen = 1, color = C.ink, fColor = C.blue, tColor = C.red, posColor = C.green, negColor = C.purple, curveColor = C.ink, against = 's', readout = { x: 760, y: 70 }, readoutSize = 32, plot = { x: 740, y: 410, width: 360, height: 220 }, curve = true, arrows = 3, fLabel = '\\vec F', tLabel = '\\vec T', labelSize = 32, digits = 2, N = 400, ...rest } = opts;
    super(owner, 'lx-walker', { color, ...rest });
    Object.assign(this, { F, r, tr: nums(t), Fscale, tlen, against, posColor, negColor, digits, g: 1 });
    this.t = Number(at ?? t[0]);
    if (curve) {
      this.curve = new ParamCurve(owner, r, { t, color: curveColor, width: 4, arrows, visible: rest.visible });
      owner.content.insertBefore(this.curve.node, this.node);
    }
    // tables over t: x (s or t), integrand, cumulative work
    const [t0, t1] = this.tr;
    this.ts = [];
    this.xs = [];
    this.vals = [];
    this.W = [];
    let s = 0, w = 0, prev = null;
    for (let i = 0; i <= N; i++) {
      const tt = lerp(t0, t1, i / N), v = deriv(r, tt), sp = len2(v), Fv = F(...r(tt));
      const fr = Fv[0] * v[0] + Fv[1] * v[1];
      if (prev) {
        s += ((prev.sp + sp) / 2) * ((t1 - t0) / N);
        w += ((prev.fr + fr) / 2) * ((t1 - t0) / N);
      }
      prev = { sp, fr };
      this.ts.push(tt);
      this.xs.push(against === 's' ? s : tt);
      this.vals.push(against === 's' ? (sp > 1e-12 ? fr / sp : 0) : fr);
      this.W.push(w);
    }
    this.proj = paint(svg('line'), { width: 2.5, dash: true });
    this.proj.style.color = C.muted;
    this.bar = paint(svg('line'), { width: 9 });
    this.node.append(this.proj, this.bar);
    this.tArrow = mkArrow(this.node, { width: 4.5, color: tColor });
    this.fArrow = mkArrow(this.node, { width: 4.5, color: fColor });
    this.dotEl = dot(this.node, 9);
    this.fAtt = fLabel ? this.addLabel(fLabel, { size: labelSize, color: fColor }) : null;
    this.tAtt = tLabel ? this.addLabel(tLabel, { size: labelSize, color: tColor }) : null;
    this.rd1 = readout ? this.addLabel('', { size: readoutSize, color, free: true }) : null;
    this.rd2 = readout ? this.addLabel('', { size: readoutSize, color, free: true }) : null;
    if (readout) {
      this.pin(this.rd1, readout.x, readout.y);
      this.pin(this.rd2, readout.x, readout.y + readoutSize * 1.6);
    }
    this.plot = null;
    if (plot) {
      const lo = Math.min(0, ...this.vals), hi = Math.max(0, ...this.vals), pad = (hi - lo || 1) * 0.15;
      const xa = this.xs[0], xb = this.xs[N] > xa ? this.xs[N] : xa + 1;
      const yName = against === 's' ? '\\vec F\\cdot\\vec T' : "\\vec F\\cdot\\vec r\\,'";
      this.plot = new Plane(this.stage, { grid: false, labels: true, names: [against, yName], ...plot, range: [xa, xb, lo - (lo < 0 ? pad : 0), hi + pad], visible: rest.visible });
      const fx = (x) => this.valAtX(x);
      this.pArea = new AreaUnder(this.plot, fx, xa, xa, { signed: true, posColor, negColor });
      this.pGraph = new FnGraph(this.plot, fx, { domain: [xa, xb], color: C.ink, width: 3 });
      this.pMark = new Marker(this.plot, xa, { graph: this.pGraph, color: C.orange });
    }
    kid(owner, this, rest);
  }
  /** Index position of parameter t in the tables. */
  idx(t) {
    const [t0, t1] = this.tr, N = this.ts.length - 1;
    return clamp01((t - t0) / (t1 - t0 || 1)) * N;
  }
  interp(arr, t) {
    const k = this.idx(t), i = Math.min(arr.length - 2, Math.floor(k));
    return lerp(arr[i], arr[i + 1], k - i);
  }
  valAtX(x) {
    const xs = this.xs;
    let lo = 0, hi = xs.length - 1;
    if (x <= xs[0]) return this.vals[0];
    if (x >= xs[hi]) return this.vals[hi];
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (xs[m] < x) lo = m;
      else hi = m;
    }
    return lerp(this.vals[lo], this.vals[hi], (x - xs[lo]) / (xs[hi] - xs[lo] || 1));
  }
  /** Work so far ∫ F·dr from t0 to the current t (total: walker.work(t1)). */
  work(t = this.t) {
    return this.interp(this.W, t);
  }
  redraw() {
    const p = this.r(this.t), v = deriv(this.r, this.t), sp = len2(v) || 1, T = [v[0] / sp, v[1] / sp];
    const Fv = this.F(...p), FT = Fv[0] * T[0] + Fv[1] * T[1], g = this.g;
    const S = this.P(p), Fe = this.P(add2(p, Fv, this.Fscale * g)), Te = this.P(add2(p, T, this.tlen * g)), foot = this.P(add2(p, T, FT * this.Fscale * g));
    setArrow(this.fArrow, ...S, ...Fe);
    setArrow(this.tArrow, ...S, ...Te);
    setLine(this.proj, ...Fe, ...foot);
    setLine(this.bar, ...S, ...foot);
    this.bar.style.color = FT >= 0 ? this.posColor : this.negColor;
    this.bar.style.opacity = 0.75;
    setDot(this.dotEl, ...S, 9);
    this.pinTips(S, this.fAtt, Fe, this.tAtt, Te);
    if (this.rd1) {
      const a = this.against === 's' ? `\\vec F\\cdot\\vec T = ${num(FT, this.digits)}` : `\\vec F\\cdot\\vec r\\,'(t) = ${num(Fv[0] * v[0] + Fv[1] * v[1], this.digits)}`;
      const b = `W \\approx ${num(this.work(), this.digits)}`;
      if (a !== this.rd1.mob.latex) this.rd1.mob.setTex(a);
      if (b !== this.rd2.mob.latex) this.rd2.mob.setTex(b);
    }
    if (this.plot) {
      const x = this.interp(this.xs, this.t), xa = this.xs[0];
      this.pGraph.setShown(xa, x);
      this.pArea.setSpan(xa, x);
      this.pMark.xv = x;
      this.pMark.redraw();
    }
    this.sync();
  }
  /** Walks to parameter t1 (vectors, readouts and the plot's running area follow). */
  go(t1, opts) {
    return tweenProp(this, 't', t1, { duration: 3000, ...opts });
  }
  /** Path traces, plot axes draw, then the vectors grow. */
  draw({ duration = 1800, delay = 0 } = {}) {
    return Promise.all([
      this.curve?.draw({ duration: duration * 0.6, delay }),
      this.plot?.draw({ duration: duration * 0.6, delay }),
      this.reveal({ duration: duration * 0.4, delay: delay + duration * 0.6 }),
    ]);
  }
  fadeIn(opts) {
    return Promise.all([super.fadeIn(opts), this.curve?.fadeIn(opts), this.plot?.fadeIn(opts)]);
  }
  fadeOut(opts) {
    return Promise.all([super.fadeOut(opts), this.curve?.fadeOut(opts), this.plot?.fadeOut(opts)]);
  }
  remove() {
    super.remove();
    this.curve?.remove();
    this.plot?.remove();
  }
}

/**
 * Green's theorem cells: the rectangle (or the cells of a grid whose centres lie in `region`) cut into cells, each with
 * its counter-clockwise boundary (mode 'circulation': arrowheads; spin() runs dashes at the sign of curl F) or its
 * outward flux arrows (mode 'flux': length ∝ F·n). Cells are tinted by curl F (or div F). cancel() closes the gaps:
 * shared interior edges cancel and fade, the outer boundary is all that is left.
 */
export class Circulation extends FieldBase {
  constructor(owner, F, { x, y, n = [4, 3], region, mode = 'circulation', inset = 0.14, color = C.ink, loopColor = C.orange, width = 3.5, fscale, ...opts } = {}) {
    super(owner, `lx-circulation lx-${mode}`, { color, ...opts });
    const pieces = region ? piecesOf(region) : null;
    const bb = pieces ? bboxOf(pieces) : [-2, 2, -1.5, 1.5];
    const [x0, x1] = nums(x ?? bb.slice(0, 2)), [y0, y1] = nums(y ?? bb.slice(2));
    const [nx, ny] = Array.isArray(n) ? n : [n, n];
    const cw = (x1 - x0) / nx, ch = (y1 - y0) / ny;
    Object.assign(this, { F, mode, inset, loopColor, width, iota: 1, inner: 1, emph: 0, tau: 0, spinning: false });
    this.fillG = svg('g');
    this.edgeG = svg('g');
    this.node.append(this.fillG, this.edgeG);
    const cells = [];
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const c = [x0 + (i + 0.5) * cw, y0 + (j + 0.5) * ch];
        if (pieces && !pieces.some((pc) => pieceHas(pc, ...c))) continue;
        const v = mode === 'flux' ? div2(F, ...c) : curl2(F, ...c);
        const corners = [[x0 + i * cw, y0 + j * ch], [x0 + (i + 1) * cw, y0 + j * ch], [x0 + (i + 1) * cw, y0 + (j + 1) * ch], [x0 + i * cw, y0 + (j + 1) * ch]];
        cells.push({ c, v, corners, el: path(this.fillG, { width: 0 }) });
      }
    const maxV = Math.max(1e-9, ...cells.map((c) => Math.abs(c.v)));
    for (const cell of cells) {
      cell.el.setAttribute('fill', soft(cell.v >= 0 ? C.blue : C.red, Math.round(8 + (34 * Math.abs(cell.v)) / maxV)));
    }
    const key = (p, q) => [p, q].map((u) => u.map((c) => c.toFixed(6)).join(',')).sort().join('|');
    const count = new Map();
    this.edges = [];
    for (const cell of cells)
      for (let e = 0; e < 4; e++) {
        const a = cell.corners[e], b = cell.corners[(e + 1) % 4], k = key(a, b);
        count.set(k, (count.get(k) ?? 0) + 1);
        const g = svg('g');
        const line = paint(svg('line'), { width });
        g.append(line);
        const arrow = mode === 'flux' ? mkArrow(g, { width: 3.5, color: C.teal }) : null;
        const head = mode === 'flux' ? null : paint(svg('polygon'), { width: 1, fill: 'currentColor' });
        if (head) g.append(head);
        this.edgeG.append(g);
        const mid = lerp2(a, b, 0.5), d = add2(b, a, -1), L = len2(d), nrm = [d[1] / L, -d[0] / L], Fm = F(...mid);
        this.edges.push({ cell, a, b, k, g, line, head, arrow, nrm, flux: Fm[0] * nrm[0] + Fm[1] * nrm[1] });
      }
    for (const e of this.edges) e.interior = count.get(e.k) > 1;
    const maxF = Math.max(1e-9, ...this.edges.map((e) => Math.abs(e.flux)));
    this.fscale = fscale ?? (0.4 * Math.min(cw, ch)) / maxF;
    this.cells = cells;
    kid(owner, this, opts);
  }
  redraw() {
    const q = 1 - this.inset * this.iota;
    const shrink = (cell, p) => add2(cell.c, add2(p, cell.c, -1), q);
    for (const cell of this.cells) cell.el.setAttribute('d', this.d(cell.corners.map((p) => this.P(shrink(cell, p))), true));
    for (const e of this.edges) {
      const A = this.P(shrink(e.cell, e.a)), B = this.P(shrink(e.cell, e.b));
      setLine(e.line, ...A, ...B);
      e.g.style.opacity = e.interior ? this.inner : 1;
      e.g.style.display = e.interior && this.inner <= 0.001 ? 'none' : '';
      const hot = !e.interior && this.emph > 0.5;
      e.g.style.color = hot ? this.loopColor : '';
      e.line.setAttribute('stroke-width', this.width * (1 + 0.5 * (e.interior ? 0 : this.emph)));
      const M = lerp2(A, B, 0.5), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
      if (e.head) e.head.setAttribute('points', headPts(M[0] + (dx / L) * 8, M[1] + (dy / L) * 8, dx / L, dy / L, 16));
      if (e.arrow) {
        const mid = lerp2(shrink(e.cell, e.a), shrink(e.cell, e.b), 0.5);
        setArrow(e.arrow, ...this.P(mid), ...this.P(add2(mid, e.nrm, e.flux * this.fscale)));
      }
      if (this.spinning && this.mode !== 'flux') {
        e.line.style.strokeDasharray = '12 9';
        e.line.style.strokeDashoffset = `${-this.tau * 40 * Math.sign(e.cell.v)}`;
      }
    }
  }
  /** Dashes run around every cell at the sign of its circulation, for ms of clock time. */
  spin(ms = 3000, { delay = 0 } = {}) {
    this.spinning = true;
    return tweenProp(this, 'tau', this.tau + ms / 1000, { duration: ms, delay, ease: ease.linear });
  }
  /** Gaps close, interior edges (each traversed both ways) fade, the boundary lights up. */
  cancel({ duration = 2600, delay = 0 } = {}) {
    let from = null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.linear,
      start: () => (from = [this.iota, this.inner, this.emph]),
      update: (t) => {
        from ??= [this.iota, this.inner, this.emph];
        this.iota = lerp(from[0], 0, ease.inOut(window01(t, 0, 0.35)));
        this.inner = lerp(from[1], 0, ease.inOut(window01(t, 0.4, 0.8)));
        this.emph = lerp(from[2], 1, window01(t, 0.75, 1));
        this.redraw();
      },
    });
  }
  /** Cells fade in one after another, edges with them. */
  draw({ duration = 1200, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    const k = this.cells.length, idx = new Map(this.cells.map((c, i) => [c, i]));
    const apply = (t) => {
      this.cells.forEach((c, i) => (c.el.style.opacity = window01(t, (0.6 * i) / k, (0.6 * i) / k + 0.4)));
      for (const e of this.edges) {
        const i = idx.get(e.cell);
        const o = window01(t, (0.6 * i) / k, (0.6 * i) / k + 0.4);
        e.line.style.opacity = o;
        if (e.head) e.head.style.opacity = o;
        if (e.arrow) e.arrow.g.style.opacity = e.line.style.opacity;
      }
    };
    apply(0);
    return this.clock.tween({ duration, delay, ease: ease.linear, update: apply });
  }
}

// ---------- the plane API ----------

Object.assign(Plane.prototype, {
  graph(f, opts) {
    return new FnGraph(this, f, opts);
  },
  parametric(r, opts) {
    return new ParamCurve(this, r, opts);
  },
  polarCurve(f, { theta = [0, TAU], ...opts } = {}) {
    const c = new ParamCurve(this, (t) => [f(t) * Math.cos(t), f(t) * Math.sin(t)], { t: theta, ...opts });
    c.polar = f;
    return c;
  },
  mover(curve, opts) {
    return new Mover(this, curve, opts);
  },
  marker(x, opts) {
    return new Marker(this, x, opts);
  },
  polarPoint(at, opts) {
    return new PolarPoint(this, at, opts);
  },
  contours(f, levels, opts) {
    return new ContourMap(this, f, levels, opts);
  },
  heatmap(f, { levels = 14, ...opts } = {}) {
    return new ContourMap(this, f, levels, { lines: false, fill: true, fillOpacity: 0.55, ...opts });
  },
  levelCurve(f, c, opts) {
    return new ContourMap(this, f, [c], { ramp: false, width: 4, ...opts });
  },
  gradientField(f, opts) {
    return new VectorField(this, (x, y) => grad(f, x, y), opts);
  },
  directional(f, at, opts) {
    return new Directional(this, f, at, opts);
  },
  lagrange(f, g, k, opts) {
    return new Lagrange(this, f, g, k, opts);
  },
  critical(at, kind, opts) {
    return new Critical(this, at, kind, opts);
  },
  region(spec, opts) {
    return new Region(this, spec, opts);
  },
  riemann(region, opts) {
    return new Riemann(this, region, opts);
  },
  polarGrid(opts) {
    return new PolarGrid(this, opts);
  },
  polarTile(at, opts) {
    return new PolarTile(this, at, opts);
  },
  disk(at, r, opts) {
    return new Disk(this, at, r, opts);
  },
  tile(corner, size, opts) {
    return new Tile(this, corner, size, opts);
  },
  vectorField(F, opts) {
    return new VectorField(this, F, opts);
  },
  flow(F, opts) {
    return new Flow(this, F, opts);
  },
  streamlines(F, opts) {
    return new Streamlines(this, F, opts);
  },
  paddle(at, F, opts) {
    return new Paddle(this, at, F, opts);
  },
  divMarker(at, F, opts) {
    return new DivMarker(this, at, F, opts);
  },
  walker(F, r, opts) {
    return new Walker(this, F, r, opts);
  },
  circulation(F, opts) {
    return new Circulation(this, F, opts);
  },
  /**
   * Nonlinear map: the grid (a sampled copy replaces the straight one) and every transformable object move from
   * p to T(p) (linear blend (1 − t)p + t·T(p)). Maps compose; p.mapT is the composite; objects made later are unmapped.
   */
  applyMap(T, { duration = 2000, delay = 0, grid = true, step = 1 } = {}) {
    let items = null, k0 = 0;
    const begin = () => {
      if (items) return;
      if (grid) {
        this.warpGrid ??= new WarpGrid(this, { step });
        this.warpGrid.set({ opacity: 1 });
        this.gridG.style.opacity = this.axesG.style.opacity = '0';
      }
      items = [...this.kids].filter((k) => k.transformable).map((k) => [k, k.warp ?? null]);
      k0 = this.tickAtt?.alpha ?? 0;
    };
    const prevT = this.mapT;
    this.mapT = prevT ? (u, v) => T(...prevT(u, v)) : T;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: begin,
      update: (t) => {
        begin();
        for (const [k, prev] of items) {
          k.warp = (p) => {
            const q = prev ? prev(p) : p, w = T(q[0], q[1]);
            return t >= 1 ? w : lerp2(q, w, t);
          };
          k.redraw();
        }
        if (grid && this.tickAtt) {
          this.tickAtt.alpha = lerp(k0, 0, Math.min(1, t * 3));
          this.sync();
        }
      },
    });
  },
  /** Instantly undoes every applyMap (straight grid, tick labels and unmapped objects back). */
  resetMap() {
    for (const k of this.kids) {
      if (!k.warp) continue;
      k.warp = null;
      k.redraw();
    }
    this.warpGrid?.set({ opacity: 0 });
    this.gridG.style.opacity = this.axesG.style.opacity = '';
    if (this.tickAtt) this.tickAtt.alpha = 1;
    this.mapT = null;
    this.sync();
    return this;
  },
});

extend({
  /** A plot panel: a Plane with free x/y scales, no grid by default (s.axes({ x, y, width, height, range, names })). */
  axes({ width = 420, height = 260, grid = false, ...opts } = {}) {
    return new Plane(this, { width, height, grid, ...opts });
  },
});
