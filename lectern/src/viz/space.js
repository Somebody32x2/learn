/**
 * Space: projected 3D axes with vectors, points, lines and plane patches, and an animated camera.
 *
 *   const sp = s.space({ x: 480, y: 310, size: 440, range: 3, yaw: -35, pitch: 20 });
 *   const u = sp.vector([2, 0, 1], { color: C.blue, label: '\\mathbf{u}' });
 *   const P = sp.plane([2, 0, 1], [0, 2, 1], { color: C.teal });
 *   await sp.rotate(20, 30);  await sp.orbit(60, 4000);
 *
 * s.space({ x = 480, y = 300, size = 440, range = 3, yaw = -35, pitch = 20, axes = true,
 *           names = ['x_1', 'x_2', 'x_3'], visible,
 *           canvas = false, aspect = 'equal', perspective = 0, ticks = 0, tickLabels = false, floor = false,
 *           box = false, interactive = canvas })
 * World axes: x1, x2 horizontal, x3 up. Camera: yaw turns about x3 (−35 puts x1 toward the viewer on the left, x2 to
 * the right), pitch looks down from above. `size` is the on-stage length of the longest axis.
 * `range`: a number r (the cube [−r, r]³) or per axis `[[x0, x1], [y0, y1], [z0, z1]]` (an entry may be a number r
 * for [−r, r]). `aspect`: 'equal' (one unit is the same length on every axis) or 'cube' (each axis drawn the same
 * length) or [ax, ay, az] (display stretch per axis). `perspective`: 0 = orthographic, else the eye's distance from
 * the centre in half-box lengths (4–6 looks natural).
 *
 * Two renderers:
 * - SVG (default, the linear-algebra lectures): one <g> on the back layer; objects nest inside it and are
 *   depth-sorted per object (far first) whenever the camera moves.
 * - canvas (`canvas: true`, or `s.space3d(…)` = calculus defaults): one DPR-crisp <canvas> under the stage's HTML
 *   layer draws every object as depth-sorted primitives (faces, line pieces, heads, dots), so a vector piercing a
 *   surface or a curve on it are hidden exactly where they should be. Labels stay KaTeX on the HTML layer. The
 *   space's SVG <g> holds one invisible footprint <rect> (the drawn area) so box() and the layout audit see it.
 *   Extra options: ticks (step of tick marks), tickLabels (true or a step: numbers on the positive half-axes),
 *   floor (true | { z, step }: a grid in a horizontal plane, default z = 0 clamped into the range), box (the
 *   range's edges), interactive (drag-to-orbit, see below). Every object is a Mob (fadeIn/fadeOut, recolor,
 *   indicate, draw, box()).
 * Objects (both renderers):
 *   sp.vector([x, y, z], { color, label, width, tail })   → vector: grow(), moveTo([x, y, z]), moveTail(p), setLabel
 *   sp.point([x, y, z], { color, label })                   → point: draw(), moveTo([x, y, z])
 *   sp.line(through, dir, { color, width, dash })           → the line through `through` along `dir`, clipped to the box
 *   sp.segment(a, b, { color, width, dash })                → the segment a→b (not clipped); moveTo([a, b]) animates it
 *   sp.rightAngle(at, u, v, { size = 0.3, color, width })  → right-angle mark at `at` between directions u and v
 *   sp.plane(u, v, { color, fill, extent, center }) | sp.plane({ normal, d }, { extent, center })
 *                         → translucent patch: corners center ± e·u ± e·v (center default 0; e = extent, default so the
 *                           patch spans ~0.8·range),
 *                           or a square of half-width `extent` (default 0.8·range) on the plane n·x = d, centered at the
 *                           projection of opts.center onto it (default: the plane's point nearest 0)
 *   sp.label([x, y, z], tex, { color, size, offset, anchor })
 *   sp.project([x, y, z]) → [sx, sy] (inside the space's group)        sp.toStage([x, y, z]) (with translation)
 *   sp.rotate(yaw, pitch, { duration = 1200 })  animated camera        sp.orbit(deg = 360, duration = 6000) (linear yaw)
 *   sp.setCamera(yaw, pitch)                    instant                 sp.draw() grows the axes in
 * Canvas only: sp.path(points | { lines }, opts) (Path3D), sp.mesh(fn, opts) (Mesh3D), and everything viz/surface.js
 * adds (surfaces, curves, solids, fields…).
 *
 * Drag-to-orbit (canvas spaces; `interactive: false` turns it off): the learner drags the 3D view to turn it while
 * nothing is playing: the lecture player is paused (its window 'narration' event says playing: false), or no
 * animation runs on the stage clock (interlude figures, the kit). The drag is a view offset on top of the authored
 * camera; it eases back as soon as narration plays again (the next step) or an animation in the space starts.
 * A drag that moved stops its pointerup, so the player's tap-to-play and swipe-to-step ignore it; taps pass through.
 * No player code is involved: the hook is the 'narration' event plus the stage clock's paused/busy state.
 */
import { el, svg } from '../core/dom.js';
import { extend, C, W, H } from '../core/stage.js';
import { ease, lerp } from '../core/tween.js';
import { Shape, LineMob, PathMob, VectorBase, PointBase, ModelPolygon, ModelLabel, nums, soft, paint, anchorToward, setAnchor } from './shapes.js';

const rad = (d) => (d * Math.PI) / 180;
const norm3 = (v) => Math.hypot(v[0], v[1], v[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale3 = (k, v) => v.map((x) => x * k);
const add3 = (...vs) => [0, 1, 2].map((i) => vs.reduce((s, v) => s + v[i], 0));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const clamp01 = (t) => clamp(t, 0, 1);

class SpaceLine extends LineMob {
  constructor(owner, through, dir, opts = {}) {
    super(owner.stage, 0, 0, 0, 0, { color: C.ink, width: 3, ...opts, parent: owner });
    this.owner = owner;
    this.through = nums(through);
    this.dir = nums(dir);
    this.redraw();
  }
  seg() {
    return clipLine(this.owner.lo, this.owner.hi, this.through, this.dir);
  }
  modelCenter() {
    const s = this.seg();
    return s ? s[0].map((v, i) => (v + s[1][i]) / 2) : this.through;
  }
  redraw() {
    const s = this.seg();
    this.el.style.display = s ? '' : 'none';
    if (!s) return;
    const [a, b] = s.map((p) => this.owner.project(p));
    this.setEndsNow(a[0], a[1], b[0], b[1]);
  }
}

/** The part of the line through p along d inside the box [lo, hi], as [a, b], or null. */
export function clipLine(lo, hi, p, d) {
  let t0 = -Infinity, t1 = Infinity;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-12) {
      if (p[k] < lo[k] || p[k] > hi[k]) return null;
      continue;
    }
    let a = (lo[k] - p[k]) / d[k], b = (hi[k] - p[k]) / d[k];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, b);
  }
  if (!Number.isFinite(t0) || !Number.isFinite(t1) || t0 > t1) return null;
  const at = (t) => p.map((v, i) => v + t * d[i]);
  return [at(t0), at(t1)];
}

/** A 3D segment between two model points. */
class SpaceSegment extends LineMob {
  constructor(owner, a, b, opts = {}) {
    super(owner.stage, 0, 0, 0, 0, { color: C.ink, width: 3, ...opts, parent: owner });
    this.owner = owner;
    this.a = nums(a);
    this.b = nums(b);
    this.redraw();
  }
  modelCenter() {
    return this.a.map((v, i) => (v + this.b[i]) / 2);
  }
  redraw() {
    const [p, q] = [this.owner.project(this.a), this.owner.project(this.b)];
    this.setEndsNow(p[0], p[1], q[0], q[1]);
  }
  /** moveTo([a, b]) animates both ends to new model points; moveTo(x, y) moves it like any shape. */
  moveTo(target, ...rest) {
    if (!Array.isArray(target)) return super.moveTo(target, ...rest);
    return tweenEnds3(this, target, rest[0]);
  }
}

function tweenEnds3(obj, target, { duration = 800, delay = 0, ease: e = ease.inOut } = {}) {
  const to = target.map(nums);
  let from = null;
  return obj.clock.tween({
    duration,
    delay,
    ease: e,
    start: () => (from = [obj.a.slice(), obj.b.slice()]),
    update: (t) => {
      from ??= [obj.a.slice(), obj.b.slice()];
      obj.a = from[0].map((v, i) => lerp(v, to[0][i], t));
      obj.b = from[1].map((v, i) => lerp(v, to[1][i], t));
      obj.redraw();
    },
  });
}

/** A right-angle mark: the corner of a small square at `at` spanned by unit directions along u and v. */
class SpaceRightAngle extends Shape {
  constructor(owner, at, u, v, { size = 0.3, width = 2.5, color = C.ink, ...opts } = {}) {
    super(owner.stage, svg('g', { class: 'lx-right-angle' }), { color, ...opts, parent: owner });
    this.owner = owner;
    this.pts = rightAnglePts(at, u, v, size);
    this.el = paint(svg('polyline'), { width });
    this.node.append(this.el);
    this.redraw();
  }
  modelCenter() {
    return this.pts[1];
  }
  redraw() {
    const pts = this.pts.map((p) => this.owner.project(p));
    this.el.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
    this.pivot = pts[1];
    this.render();
  }
}

function rightAnglePts(at, u, v, size) {
  const unit = (w) => scale3(size / (norm3(w) || 1), w);
  const [A, U, V] = [nums(at), unit(nums(u)), unit(nums(v))];
  return [add3(A, U), add3(A, U, V), add3(A, V)];
}

// ======================================================================================================
// Canvas renderer
// ======================================================================================================

/** Resolved [r, g, b, a] (0–255, a 0–1) of CSS colors (tokens, color-mix…), cached until the theme changes. */
const colorCache = new Map();
let probe = null;
const painters = new Set();

function parseColor(v) {
  let m = /^rgba?\(([^)]+)\)/.exec(v);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [p[0], p[1], p[2], p[3] ?? 1];
  }
  m = /^color\(srgb ([^)]+)\)/.exec(v);
  if (m) {
    const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
    return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] ?? 1];
  }
  return [128, 128, 128, 1];
}

export function rgbOf(css) {
  let c = colorCache.get(css);
  if (c) return c;
  if (!probe) {
    probe = document.createElement('span');
    probe.style.display = 'none';
    document.body.append(probe);
  }
  if (!probe.isConnected) document.body.append(probe);
  probe.style.color = '';
  probe.style.color = css;
  c = parseColor(getComputedStyle(probe).color);
  colorCache.set(css, c);
  return c;
}

/** Stage color names ('blue') or CSS colors. */
export const cssColor = (c) => (typeof c === 'string' && C[c] ? C[c] : c);

const fills = new Map();
/** A cached 'rgb(…)' string for a color, quantized to 6 bits per channel. */
export function fillOf(r, g, b) {
  const R = clamp(Math.round(r), 0, 255) >> 2, G = clamp(Math.round(g), 0, 255) >> 2, B = clamp(Math.round(b), 0, 255) >> 2;
  const key = (R << 12) | (G << 6) | B;
  let s = fills.get(key);
  if (!s) fills.set(key, (s = `rgb(${R * 4 + 2},${G * 4 + 2},${B * 4 + 2})`));
  return s;
}

if (typeof window !== 'undefined' && window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    colorCache.clear();
    for (const p of painters) p.invalidate();
  });
}

/** Learner orbiting: narration state from the lecture player ('narration' window event). */
let narrating = false;
const orbitSpaces = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('narration', (e) => {
    narrating = Boolean(e.detail?.playing);
    for (const sp of orbitSpaces) {
      if (!sp.node.isConnected) orbitSpaces.delete(sp);
      else sp.narrationChanged();
    }
  });
}

const NO_DASH = [];
/** Light direction in camera coordinates [right, up, depth] (upper left, toward the viewer). */
const LIGHT = (() => {
  const l = [-0.42, 0.62, -0.66];
  const n = Math.hypot(...l);
  return l.map((v) => v / n);
})();

/**
 * Fill of a face with base color (r, g, b): two-sided Lambert from its camera-space normal (nx, ny, nz), the back
 * side (screen area > 0) a little darker, then `strength` of it over the stage background.
 */
export function faceFill(P, r, g, b, nx, ny, nz, area, strength, shade = true) {
  let kf = 1;
  if (shade) {
    const nn = Math.hypot(nx, ny, nz) || 1;
    const lam = Math.abs(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / nn;
    kf = 0.5 + 0.62 * lam;
    if (area > 0) kf *= 0.84;
  }
  const bg = P.bg;
  return fillOf(bg[0] + (r * kf - bg[0]) * strength, bg[1] + (g * kf - bg[1]) * strength, bg[2] + (b * kf - bg[2]) * strength);
}

/**
 * Draws one canvas space: collects depth-keyed primitives from its objects, sorts them far → near and paints them,
 * merging consecutive primitives of the same style into one path.
 */
class Painter {
  constructor(space) {
    this.space = space;
    this.stage = space.stage;
    this.canvas = el('canvas', { class: 'lx-space-canvas', 'aria-hidden': 'true', style: { position: 'absolute', left: '0', top: '0', width: `${W}px`, height: `${H}px`, pointerEvents: 'none' } });
    this.stage.html.prepend(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.px = 0;
    this.queued = false;
    this.n = 0;
    this.pd = new Float64Array(2048);
    this.pi = new Int32Array(2048);
    this.po = new Array(2048);
    this.ord = new Uint32Array(2048);
    this.foot = svg('rect', { class: 'lx-space-foot', fill: 'none', stroke: 'none', width: 0, height: 0 });
    space.node.append(this.foot);
    this.bb = null;
    this.frames = 0;
    this.ro = new ResizeObserver(() => this.invalidate());
    this.ro.observe(this.stage.el);
    // spaces of earlier scenes (stage.reset() / destroy() removed their canvas) let go of their observers
    for (const p of painters) if (p.frames && !p.canvas.isConnected) p.dispose();
    painters.add(this);
  }

  invalidate() {
    if (this.queued || this.dead) return;
    this.queued = true;
    queueMicrotask(() => this.queued && this.paint());
  }

  dispose() {
    this.dead = true;
    this.ro.disconnect();
    painters.delete(this);
  }

  push(d, o, i) {
    if (this.n === this.pd.length) {
      const m = this.n * 2;
      const pd = new Float64Array(m), pi = new Int32Array(m);
      pd.set(this.pd);
      pi.set(this.pi);
      this.pd = pd;
      this.pi = pi;
      this.po.length = m;
      this.ord = new Uint32Array(m);
    }
    this.pd[this.n] = d;
    this.pi[this.n] = i;
    this.po[this.n] = o;
    this.n++;
  }

  /** Grows the drawn area (space-local coordinates). */
  bound(x, y) {
    const b = this.bb;
    if (x < b[0]) b[0] = x;
    if (y < b[1]) b[1] = y;
    if (x > b[2]) b[2] = x;
    if (y > b[3]) b[3] = y;
  }

  /**
   * Starts (or continues) a run: mode 1 fill, 2 stroke, 3 both. Consecutive calls with equal style share one path.
   * Returns the context with a path begun. A dashed run never merges (each sets its own offset).
   */
  style(mode, fill, stroke, width, alpha, dash = null) {
    if (mode === this.rm && fill === this.rf && stroke === this.rs && width === this.rw && alpha === this.ra && !dash && !this.rd) return this.ctx;
    this.flush();
    const ctx = this.ctx;
    this.rm = mode;
    this.rf = fill;
    this.rs = stroke;
    this.rw = width;
    this.ra = alpha;
    this.rd = dash;
    ctx.globalAlpha = clamp01(alpha * this.alpha);
    if (mode & 1) ctx.fillStyle = fill;
    if (mode & 2) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
    }
    if (dash || this.dashed) {
      ctx.setLineDash(dash || NO_DASH);
      this.dashed = Boolean(dash);
    }
    ctx.beginPath();
    return ctx;
  }

  flush() {
    if (!this.rm) return;
    if (this.rm & 1) this.ctx.fill();
    if (this.rm & 2) this.ctx.stroke();
    this.rm = 0;
  }

  /** Paints now (normally coalesced to once per frame through invalidate()). */
  paint() {
    this.queued = false;
    const sp = this.space;
    const c = this.canvas;
    if (this.dead) return;
    // not in the document: a stage built before it is attached paints once it is (the ResizeObserver fires);
    // one that was shown and then removed (stage.reset(), destroy()) is done for good
    if (!c.isConnected) return this.frames ? this.dispose() : undefined;
    const t0 = performance.now();
    const dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    const k = (this.stage.el.clientWidth || W) / W;
    const px = k * dpr;
    if (Math.abs(px - this.px) > 1e-6) {
      c.width = Math.max(1, Math.round(W * px));
      c.height = Math.max(1, Math.round(H * px));
      this.px = px;
    }
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    let alpha = 1;
    for (let m = sp; m; m = m.parent) alpha *= m.state.opacity;
    this.bb = [Infinity, Infinity, -Infinity, -Infinity];
    this.n = 0;
    if (alpha > 0.002) {
      const { x, y, scale, rotate } = sp.state;
      const [pvx, pvy] = sp.pivot;
      ctx.setTransform(px, 0, 0, px, 0, 0);
      ctx.translate(x + pvx, y + pvy);
      if (rotate) ctx.rotate(rad(rotate));
      if (scale !== 1) ctx.scale(scale, scale);
      ctx.translate(-pvx, -pvy);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      this.dashed = true;
      this.alpha = alpha;
      this.hair = 1 / (px * Math.abs(scale || 1));
      this.V = sp.V;
      this.bg = rgbOf(C.bg);
      this.ink = rgbOf(C.ink);
      this.bgCss = fillOf(this.bg[0], this.bg[1], this.bg[2]);
      this.dark = this.bg[0] + this.bg[1] + this.bg[2] < 384;
      for (const kid of sp.kids) if (kid.emit && kid.state.opacity > 0.002) kid.emit(this, kid.state.opacity);
      const n = this.n, pd = this.pd, ord = this.ord.subarray(0, n);
      for (let i = 0; i < n; i++) ord[i] = i;
      ord.sort((a, b) => pd[b] - pd[a]);
      this.rm = 0;
      for (let i = 0; i < n; i++) {
        const j = ord[i];
        this.po[j].drawPrim(this, this.pi[j]);
      }
      this.flush();
      this.po.fill(undefined, 0, n);
    }
    this.footprint();
    sp.afterPaint?.();
    this.frames++;
    this.ms = performance.now() - t0;
  }

  footprint() {
    const b = this.bb;
    const ok = b && b[2] > b[0];
    const f = this.foot;
    f.setAttribute('x', ok ? b[0] : 0);
    f.setAttribute('y', ok ? b[1] : 0);
    f.setAttribute('width', ok ? b[2] - b[0] : 0);
    f.setAttribute('height', ok ? b[3] - b[1] : 0);
    this.space.placeHit?.(ok ? b : null);
  }
}

/** Projects world point (x, y, z) with view V into out[o..o+4] = [sx, sy, camX, camU, depth]. */
export function project5(V, x, y, z, out, o) {
  const dx = (x - V.c0) * V.s0, dy = (y - V.c1) * V.s1, dz = (z - V.c2) * V.s2;
  const X = dx * V.sa + dy * V.ca;
  const Dp = -dx * V.ca + dy * V.sa;
  const U = dz * V.cb + Dp * V.sb;
  const D = Dp * V.cb - dz * V.sb;
  const f = V.E ? V.E / Math.max(V.E * 0.15, V.E + D) : 1;
  out[o] = V.cx + X * f * V.unit;
  out[o + 1] = V.cy - U * f * V.unit;
  out[o + 2] = X;
  out[o + 3] = U;
  out[o + 4] = D;
}

const tmp5 = new Float64Array(5);

// ======================================================================================================
// Canvas objects
// ======================================================================================================

/**
 * Base of every canvas-space object: a Mob whose node is an empty <g> in the space (fades, shifts, recolor,
 * indicate and labels work as for SVG shapes); geometry is drawn by emit(painter, alpha) → painter.push(depth, this,
 * index) and drawPrim(painter, index). `reveal` (0–1) is what draw() animates.
 */
export class Obj3D extends Shape {
  constructor(owner, { color = C.ink, opacity, visible = true, parent } = {}) {
    if (!owner.painter) throw new Error('3D surfaces, curves and solids need a canvas space: s.space3d(…) or s.space({ canvas: true })');
    super(owner.stage, svg('g', { class: 'lx-3d' }), { color: cssColor(color), opacity, visible, parent: parent ?? owner });
    this.owner = owner;
    this.reveal = 1;
    this.tint = null;
    this.bb = null;
  }
  get painter() {
    return this.owner.painter;
  }
  render() {
    super.render();
    this.owner?.painter.invalidate();
  }
  redraw() {
    // scale/rotate animations (Mob.animate) act about the object's projected centre
    const c = this.modelCenter?.();
    if (c) this.pivot = this.owner.project(c);
    this.placeLabels?.();
    this.owner.painter.invalidate();
  }
  remove() {
    super.remove();
    this.owner.painter.invalidate();
  }
  /** Current color as [r, g, b, a]. */
  rgb() {
    return this.tint ?? rgbOf(this.node.style.color || C.ink);
  }
  /** 2D transform from the mob state (offsets of this object and its groups, own scale/rotate about the pivot) or null. */
  xform() {
    let x = 0, y = 0;
    for (let m = this; m && m !== this.owner; m = m.parent) {
      x += m.state.x;
      y += m.state.y;
    }
    const { scale, rotate } = this.state;
    if (!x && !y && scale === 1 && !rotate) return null;
    const [px, py] = this.pivot || [0, 0];
    const r = rad(rotate);
    const a = Math.cos(r) * scale, b = Math.sin(r) * scale;
    return [a, b, -b, a, x + px - (a * px - b * py), y + py - (b * px + a * py)];
  }
  /** Applies xform M to screen points in buf (stride 5) in place, and bounds them. */
  finish(P, buf, count, M) {
    for (let i = 0, o = 0; i < count; i++, o += 5) {
      if (M) {
        const x = buf[o], y = buf[o + 1];
        buf[o] = M[0] * x + M[2] * y + M[4];
        buf[o + 1] = M[1] * x + M[3] * y + M[5];
      }
      const x = buf[o], y = buf[o + 1];
      if (x === x && y === y) {
        P.bound(x, y);
        const b = this.bb;
        if (x < b[0]) b[0] = x;
        if (y < b[1]) b[1] = y;
        if (x > b[2]) b[2] = x;
        if (y > b[3]) b[3] = y;
      }
    }
  }
  /** Draws in by animating `reveal` 0 → 1. */
  draw({ duration = 900, delay = 0, ease: e = ease.inOut } = {}) {
    this.reveal = 0;
    this.set({ opacity: 1 });
    return this.clock.tween({
      duration,
      delay,
      ease: e,
      update: (t) => {
        this.reveal = t;
        this.redraw();
      },
    });
  }
  /**
   * Pulse: takes the accent colour while its strokes thicken and settle back (keeps the colour if `keep`). Unlike the
   * SVG mobs it never scales, so nothing moves in the 3D view.
   */
  indicate({ color = 'var(--lx-yellow)', duration = 800, delay = 0, keep = false } = {}) {
    let before = null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.linear,
      start: () => {
        before = this.node.style.color;
        this.node.style.color = cssColor(color);
      },
      update: (t) => {
        this.pulse = t >= 1 ? 0 : ease.there(t);
        if (t >= 1 && !keep && before !== null) this.node.style.color = before;
        this.owner.painter.invalidate();
      },
    });
  }
  /** Stroke-width factor during indicate(). */
  pw() {
    return 1 + 0.6 * (this.pulse || 0);
  }
  /** Color change on the stage clock (the canvas cannot use CSS transitions). */
  recolor(color, { duration = 350, delay = 0 } = {}) {
    color = cssColor(color);
    let from = null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.out,
      start: () => (from = this.rgb()),
      update: (t) => {
        from ??= this.rgb();
        if (t >= 1) {
          this.tint = null;
          this.node.style.color = color;
          this.color = color;
        } else {
          const to = rgbOf(color);
          this.tint = from.map((v, i) => lerp(v, to[i], t));
        }
        this.owner.painter.invalidate();
      },
    });
  }
  /** Bounding box in stage units of what was last drawn (paints first if needed). */
  box() {
    if (!this.bb) this.owner.painter.paint();
    const b = this.bb ?? [0, 0, 0, 0];
    const ok = b[2] >= b[0];
    let x = this.owner.state.x, y = this.owner.state.y;
    for (let m = this.owner.parent; m; m = m.parent) {
      x += m.state.x;
      y += m.state.y;
    }
    const r = ok ? { x: b[0] + x, y: b[1] + y, w: b[2] - b[0], h: b[3] - b[1] } : { x, y, w: 0, h: 0 };
    return { ...r, cx: r.x + r.w / 2, cy: r.y + r.h / 2 };
  }
  begin() {
    this.bb = [Infinity, Infinity, -Infinity, -Infinity];
  }
}

/** Several 3D objects that fade, shift and draw as one (kids are created with { parent: group }). */
export class Group3D extends Obj3D {
  constructor(owner, opts = {}) {
    super(owner, opts);
    this.content = this.node;
    this.kids = new Set();
  }
  emit(P, a) {
    this.begin();
    for (const k of this.kids) {
      if (!k.emit || k.state.opacity <= 0.002) continue;
      k.emit(P, a * k.state.opacity);
      if (k.bb && k.bb[2] >= k.bb[0]) {
        const b = this.bb;
        b[0] = Math.min(b[0], k.bb[0]);
        b[1] = Math.min(b[1], k.bb[1]);
        b[2] = Math.max(b[2], k.bb[2]);
        b[3] = Math.max(b[3], k.bb[3]);
      }
    }
  }
  redraw() {
    for (const k of this.kids) k.redraw();
    this.owner.painter.invalidate();
  }
  modelCenter() {
    const cs = [...this.kids].filter((k) => k.modelCenter).map((k) => k.modelCenter());
    return cs.length ? [0, 1, 2].map((i) => cs.reduce((s, c) => s + c[i], 0) / cs.length) : [0, 0, 0];
  }
  /** Pulses every member together. */
  indicate(opts) {
    return Promise.all([...this.kids].map((k) => k.indicate?.(opts)));
  }
  /** Draws every member (staggered by `lag` ms). */
  draw({ duration = 900, delay = 0, lag = 0 } = {}) {
    this.set({ opacity: 1 });
    return Promise.all([...this.kids].map((k, i) => (k.draw ? k.draw({ duration, delay: delay + i * lag }) : null)));
  }
}

const dashOf = (dash, w) => (dash === true ? [w * 2.2, w * 2.2] : typeof dash === 'string' ? dash.split(/[\s,]+/).map(Number) : Array.isArray(dash) ? dash : null);

/** n points evenly spaced by arc length along a stage polyline. */
function resample(pts, n) {
  if (pts.length < 2) return Array.from({ length: n }, () => (pts[0] ?? [0, 0]).slice(0, 2));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1] || 1;
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const s = (total * k) / (n - 1);
    while (j < pts.length - 2 && cum[j + 1] < s) j++;
    const t = clamp01((s - cum[j]) / (cum[j + 1] - cum[j] || 1));
    out.push([lerp(pts[j][0], pts[j + 1][0], t), lerp(pts[j][1], pts[j + 1][1], t)]);
  }
  return out;
}

/** Stage points of a 2D source: an array of [x, y], a mob holding an SVG path/polyline, or an SVG geometry element. */
function stagePointsOf(stage, src, n) {
  if (Array.isArray(src)) return src.map(nums);
  if (typeof src?.stagePoints === 'function') return src.stagePoints();
  const geom = typeof SVGGeometryElement !== 'undefined' && src instanceof SVGGeometryElement ? src : src?.node?.querySelector?.('path, polyline, line, polygon');
  if (!geom) throw new Error('flyFrom: the source needs stage points or an SVG path');
  const L = geom.getTotalLength();
  const m = geom.getScreenCTM();
  const box = stage.inner.getBoundingClientRect();
  const k = box.width / W || 1;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = geom.getPointAtLength((L * i) / (n - 1));
    const c = new DOMPoint(p.x, p.y).matrixTransform(m);
    out.push([(c.x - box.left) / k, (c.y - box.top) / k]);
  }
  return out;
}

/**
 * Polylines in 3D: Path3D(owner, points | { lines: [points, …] }, { color, width = 3, dash, closed, split = 1,
 * bias = 0, arrows = 0, arrowAt, arrowSize, opacity }). `split` cuts every segment into pieces (long straight
 * segments then sort correctly against surfaces); `bias` (display units) draws it as if that much nearer (curves
 * lying on a surface); `arrows: n` puts n orientation heads along the path (or `arrowAt: [fractions]`).
 * draw() traces it along its length; setPoints(points) replaces it; `opacity` is the stroke's own opacity.
 */
export class Path3D extends Obj3D {
  constructor(owner, pts, { color = C.ink, width = 3, dash, closed = false, split = 1, bias = 0, arrows = 0, arrowAt, arrowSize, opacity, revealBy = 'length', visible = true, parent } = {}) {
    super(owner, { color, visible, parent });
    this.width = width;
    this.dash = dashOf(dash, width);
    this.closed = closed;
    this.split = Math.max(1, split | 0);
    this.bias = bias;
    this.strokeAlpha = opacity ?? 1;
    this.revealBy = revealBy;
    this.arrowAt = arrowAt ?? (arrows ? Array.from({ length: arrows }, (_, i) => (i + 0.5) / arrows) : []);
    this.arrowSize = arrowSize ?? Math.max(14, width * 4.2);
    this.S = new Float64Array(0);
    this.setPoints(pts);
  }
  setPoints(pts) {
    const lines = Array.isArray(pts) ? [pts] : pts.lines;
    this.lines = lines.filter((l) => l.length > 1).map((l) => l.map(nums));
    if (this.closed) for (const l of this.lines) l.push(l[0]);
    this.redraw();
    return this;
  }
  modelCenter() {
    let n = 0;
    const c = [0, 0, 0];
    for (const l of this.lines) for (const p of l) (c[0] += p[0], c[1] += p[1], c[2] += p[2], n++);
    return n ? c.map((v) => v / n) : c;
  }
  emit(P, a) {
    this.begin();
    this.al = a * this.strokeAlpha;
    const V = P.V, s = this.split;
    let count = 0;
    for (const l of this.lines) count += (l.length - 1) * s + 1;
    if (this.S.length < count * 5) this.S = new Float64Array(count * 5 * 1.5);
    if (!this.L || this.L.length < count) this.L = new Float64Array(count * 1.5);
    const S = this.S;
    let o = 0;
    this.starts = [];
    for (const l of this.lines) {
      this.starts.push(o / 5);
      for (let i = 0; i < l.length - 1; i++) {
        const p = l[i], q = l[i + 1];
        for (let j = 0; j < s; j++) {
          const t = j / s;
          project5(V, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, S, o);
          o += 5;
        }
      }
      const q = l[l.length - 1];
      project5(V, q[0], q[1], q[2], S, o);
      o += 5;
    }
    this.finish(P, S, count, this.xform());
    // cumulative screen length
    const L = this.L;
    let total = 0;
    this.ends = new Set();
    for (let li = 0; li < this.starts.length; li++) {
      const st = this.starts[li], en = li + 1 < this.starts.length ? this.starts[li + 1] : count;
      L[st] = total;
      for (let i = st + 1; i < en; i++) {
        total += Math.hypot(S[i * 5] - S[i * 5 - 5], S[i * 5 + 1] - S[i * 5 - 4]);
        L[i] = total;
      }
      this.ends.add(en - 1);
    }
    this.total = total;
    this.count = count;
    if (this.revealBy === 'param' && this.reveal < 1) {
      // by parameter: points are evenly spaced in the curve's parameter, so a fraction of them is a fraction of t
      const x = this.reveal * (count - 1), i = Math.floor(x);
      this.cut = L[i] + (L[Math.min(count - 1, i + 1)] - L[i]) * (x - i);
    } else this.cut = this.reveal * total;
    const bias = this.bias;
    for (let i = 0; i < count - 1; i++) {
      if (this.ends.has(i)) continue;
      if (L[i] >= this.cut && this.reveal < 1) break;
      P.push((S[i * 5 + 4] + S[i * 5 + 9]) / 2 - bias, this, i);
    }
    // orientation heads
    for (let k = 0; k < this.arrowAt.length; k++) {
      const at = this.arrowAt[k] * total;
      if (at > this.cut + 1e-9) continue;
      let i = 0;
      while (i < count - 2 && (L[i + 1] < at || this.ends.has(i))) i++;
      P.push(S[i * 5 + 4] - bias - 1e-6, this, -1 - k);
    }
  }
  drawPrim(P, i) {
    const S = this.S, [r, g, b] = this.rgb();
    const css = fillOf(r, g, b);
    if (i < 0) {
      const at = this.arrowAt[-1 - i] * this.total;
      const L = this.L;
      let j = 0;
      const count = this.count;
      while (j < count - 2 && (L[j + 1] < at || this.ends.has(j))) j++;
      const seg = L[j + 1] - L[j] || 1;
      const t = clamp01((at - L[j]) / seg);
      const x = lerp(S[j * 5], S[j * 5 + 5], t), y = lerp(S[j * 5 + 1], S[j * 5 + 6], t);
      let dx = S[j * 5 + 5] - S[j * 5], dy = S[j * 5 + 6] - S[j * 5 + 1];
      const n = Math.hypot(dx, dy) || 1;
      dx /= n;
      dy /= n;
      const h = this.arrowSize, w = h * 0.55;
      const ctx = P.style(1, css, null, 0, this.al);
      ctx.moveTo(x + dx * h * 0.55, y + dy * h * 0.55);
      ctx.lineTo(x - dx * h * 0.45 - dy * w, y - dy * h * 0.45 + dx * w);
      ctx.lineTo(x - dx * h * 0.45 + dy * w, y - dy * h * 0.45 - dx * w);
      ctx.closePath();
      return;
    }
    const ctx = P.style(2, null, css, this.width * this.pw(), this.al, this.dash);
    if (this.dash) ctx.lineDashOffset = -this.L[i];
    const x0 = S[i * 5], y0 = S[i * 5 + 1];
    let x1 = S[i * 5 + 5], y1 = S[i * 5 + 6];
    if (this.L[i + 1] > this.cut && this.reveal < 1) {
      const t = clamp01((this.cut - this.L[i]) / (this.L[i + 1] - this.L[i] || 1));
      x1 = lerp(x0, x1, t);
      y1 = lerp(y0, y1, t);
    }
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
  }
  /**
   * Flies a flat copy in from a 2D curve: `source` is an array of stage points [[x, y], …], a mob with an SVG
   * path/polyline (a plane graph, s.path…), or any SVG geometry element. A stage polyline tweens from the source's
   * on-screen points to this curve's projected points (its longest piece), then this curve takes over.
   * opts: { duration = 1400, delay, fadeSource = false (fade a mob source out on the way), samples = 120 }.
   */
  flyFrom(source, { duration = 1400, delay = 0, fadeSource = false, samples = 120 } = {}) {
    const n = samples;
    const from = resample(stagePointsOf(this.stage, source, n * 2), n);
    const target = () => {
      const longest = this.lines.reduce((a, l) => (l.length > (a?.length ?? 0) ? l : a), null) ?? [];
      return resample(longest.map((p) => this.owner.toStage(p)), n);
    };
    const fly = new PathMob(this.stage, '', { color: this.node.style.color, width: this.width, layer: 'front' });
    this.set({ opacity: 0 });
    const fade = fadeSource && source?.fadeOut ? source.fadeOut({ duration, delay }) : null;
    const go = this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      update: (t) => {
        const to = target();
        fly.setPath(from.map((p, i) => `${i ? 'L' : 'M'} ${lerp(p[0], to[i][0], t).toFixed(2)} ${lerp(p[1], to[i][1], t).toFixed(2)}`).join(' '));
      },
    }).then(() => {
      fly.remove();
      this.reveal = 1;
      this.set({ opacity: 1 });
    });
    return Promise.all([go, fade]);
  }
}

/** A 3D segment a → b (split for sorting): moveTo([a, b]) animates the ends. */
export class Seg3D extends Path3D {
  constructor(owner, a, b, { split = 10, ...opts } = {}) {
    super(owner, [a, b], { split, ...opts });
  }
  get a() {
    return this.lines[0][0];
  }
  set a(p) {
    this.lines[0][0] = nums(p);
  }
  get b() {
    return this.lines[0][1];
  }
  set b(p) {
    this.lines[0][1] = nums(p);
  }
  setEnds(a, b) {
    return this.setPoints([a, b]);
  }
  moveTo(target, ...rest) {
    if (!Array.isArray(target)) return super.moveTo(target, ...rest);
    return tweenEnds3(this, target, rest[0]);
  }
}

/** The line through `through` along `dir`, clipped to the space's box. */
class Line3D extends Path3D {
  constructor(owner, through, dir, { split = 16, ...opts } = {}) {
    super(owner, [], { color: C.ink, width: 3, split, ...opts });
    this.through = nums(through);
    this.dir = nums(dir);
    this.update();
  }
  update() {
    const s = clipLine(this.owner.lo, this.owner.hi, this.through, this.dir);
    this.setPoints(s ?? []);
  }
  moveTo(target, ...rest) {
    if (!target || Array.isArray(target) || typeof target !== 'object') return super.moveTo(target, ...rest);
    const from = { through: this.through.slice(), dir: this.dir.slice() };
    const to = { through: nums(target.through ?? from.through), dir: nums(target.dir ?? from.dir) };
    const { duration = 800, delay = 0 } = rest[0] ?? {};
    return this.clock.tween({
      duration,
      delay,
      update: (t) => {
        this.through = from.through.map((v, i) => lerp(v, to.through[i], t));
        this.dir = from.dir.map((v, i) => lerp(v, to.dir[i], t));
        this.update();
      },
    });
  }
}

/** Label placement shared by vectors: a TeX label just beyond the tip, toward the arrow's direction. */
function placeTipLabel(obj, x1, y1, x2, y2) {
  if (!obj.labelAtt) return;
  let dx = x2 - x1, dy = y2 - y1;
  if (Math.hypot(dx, dy) < 1) [dx, dy] = [0.7, -0.7];
  const k = (obj.labelGap ?? 10) / (Math.hypot(dx, dy) || 1);
  obj.labelAtt.x = x2 + dx * k;
  obj.labelAtt.y = y2 + dy * k;
  setAnchor(obj.label, anchorToward(dx, dy));
  obj.sync();
}

/**
 * A 3D arrow from `tail` to `tail + coords` (same API as the SVG space's vectors): grow(), moveTo([x, y, z]),
 * moveTail(p), setCoords, setTail, setLabel(tex), tipModel(); opts { color, width = 5, head, label, labelColor,
 * labelSize = 36, tail, split = 8, bias }.
 */
export class Vec3D extends Obj3D {
  constructor(owner, coords, { tail, label, labelColor, labelSize = 36, color = C.blue, width = 5, head, split = 8, bias = 0, opacity, visible = true, parent } = {}) {
    super(owner, { color, opacity, visible, parent });
    this.coords = nums(coords);
    this.tail = tail ? nums(tail) : [0, 0, 0];
    this.width = width;
    this.headLen = head ?? Math.max(16, width * 3.6);
    this.pieces = split;
    this.bias = bias;
    this.g = 1;
    this.S = new Float64Array((split + 3) * 5);
    this.label = null;
    this.labelAtt = null;
    this.labelStyle = { color: labelColor ?? this.node.style.color, size: labelSize };
    if (label) this.setLabel(label);
    this.redraw();
  }
  tipModel() {
    return this.tail.map((v, i) => v + (this.coords[i] ?? 0));
  }
  modelCenter() {
    return this.tail.map((v, i) => v + (this.coords[i] ?? 0) / 2);
  }
  placeLabels() {
    if (!this.labelAtt) return;
    const [x1, y1] = this.owner.project(this.tail);
    const [x2, y2] = this.owner.project(this.tipModel());
    this.labelAtt.alpha = (this.labelGrow ?? 1) * this.fade();
    placeTipLabel(this, x1, y1, x2, y2);
  }
  /** Visibility factor for the drawing and labels (axes fade when seen end-on). */
  fade() {
    return 1;
  }
  setLabel(tex) {
    if (this.label) this.label.setTex(tex);
    else {
      this.label = this.stage.tex(tex, { size: this.labelStyle.size, color: cssColor(this.labelStyle.color) });
      this.labelAtt = this.attach(this.label, 0, 0);
    }
    this.redraw();
    return this;
  }
  emit(P, a) {
    this.begin();
    this.al = a;
    const V = P.V, T = this.tail, C3 = this.coords, g = this.g, S = this.S;
    const m = this.pieces;
    project5(V, T[0], T[1], T[2], S, 0);
    project5(V, T[0] + C3[0] * g, T[1] + C3[1] * g, T[2] + C3[2] * g, S, 5);
    this.finish(P, S, 2, this.xform());
    const L = Math.hypot(S[5] - S[0], S[6] - S[1]);
    this.len = L;
    if (L < 0.5) return;
    this.hl = Math.min(this.headLen, L * 0.45);
    const tb = 1 - this.hl / L;
    // shaft pieces (in 3D, so they sort against surfaces), screen points from index 2
    const M = this.xform();
    for (let j = 0; j <= m; j++) {
      const t = (tb * j) / m * g;
      project5(V, T[0] + C3[0] * t, T[1] + C3[1] * t, T[2] + C3[2] * t, S, (j + 2) * 5);
    }
    this.finish(P, S.subarray(10), m + 1, M);
    for (let j = 0; j < m; j++) P.push((S[(j + 2) * 5 + 4] + S[(j + 3) * 5 + 4]) / 2 - this.bias, this, j);
    P.push(S[9] - this.bias - 1e-6, this, -1);
  }
  drawPrim(P, i) {
    const S = this.S, [r, g, b] = this.rgb();
    const css = fillOf(r, g, b);
    if (i >= 0) {
      const ctx = P.style(2, null, css, this.width * this.pw(), this.al);
      ctx.moveTo(S[(i + 2) * 5], S[(i + 2) * 5 + 1]);
      ctx.lineTo(S[(i + 3) * 5], S[(i + 3) * 5 + 1]);
      return;
    }
    const x2 = S[5], y2 = S[6];
    const dx = (x2 - S[0]) / this.len, dy = (y2 - S[1]) / this.len;
    const hl = this.hl * Math.sqrt(this.pw()), hw = hl * 0.5;
    const bx = x2 - dx * hl, by = y2 - dy * hl;
    const ctx = P.style(1, css, null, 0, this.al);
    ctx.moveTo(x2, y2);
    ctx.lineTo(bx - dy * hw, by + dx * hw);
    ctx.lineTo(bx + dy * hw, by - dx * hw);
    ctx.closePath();
  }
  grow({ duration = 900, delay = 0 } = {}) {
    this.g = 0;
    this.labelGrow = 0;
    this.set({ opacity: 1 });
    this.redraw();
    return this.clock.tween({
      duration,
      delay,
      update: (t) => {
        this.g = t;
        this.labelGrow = clamp01((t - 0.6) / 0.4);
        this.sync();
        this.redraw();
      },
    });
  }
  draw(opts) {
    return this.grow(opts);
  }
  moveTo(target, ...rest) {
    if (Array.isArray(target)) return tweenVec(this, 'coords', target, rest[0]);
    return super.moveTo(target, ...rest);
  }
  moveTail(target, opts) {
    return tweenVec(this, 'tail', target, opts);
  }
  setCoords(c) {
    this.coords = nums(c);
    this.redraw();
    return this;
  }
  setTail(p) {
    this.tail = nums(p);
    this.redraw();
    return this;
  }
}

function tweenVec(obj, key, to, { duration = 800, delay = 0, ease: e = ease.inOut } = {}) {
  to = nums(to);
  let from = null;
  return obj.clock.tween({
    duration,
    delay,
    ease: e,
    start: () => (from = obj[key].slice()),
    update: (t) => {
      from ??= obj[key].slice();
      obj[key] = from.map((v, i) => lerp(v, to[i], t));
      obj.redraw();
    },
  });
}

/** A dot at a model point (drawn as if slightly nearer, so it shows on a surface it lies on), optional TeX label. */
export class Dot3D extends Obj3D {
  constructor(owner, coords, { label, labelColor, labelSize = 34, color = C.ink, r = 9, ring = true, bias, opacity, visible = true, parent } = {}) {
    super(owner, { color, opacity, visible, parent });
    this.coords = nums(coords);
    this.r = r;
    this.ring = ring;
    this.bias = bias ?? owner.Rd * 0.04;
    this.S = new Float64Array(5);
    this.label = null;
    this.labelAtt = null;
    if (label) {
      this.label = this.stage.tex(label, { size: labelSize, color: cssColor(labelColor ?? color), anchor: [0, 1] });
      this.labelAtt = this.attach(this.label, 0, 0);
    }
    this.redraw();
  }
  modelCenter() {
    return this.coords;
  }
  placeLabels() {
    const [x, y] = this.owner.project(this.coords);
    this.pivot = [x, y];
    if (!this.labelAtt) return;
    this.labelAtt.x = x + 12;
    this.labelAtt.y = y - 10;
    this.sync();
  }
  emit(P, a) {
    this.begin();
    this.al = a;
    const p = this.coords;
    project5(P.V, p[0], p[1], p[2], this.S, 0);
    this.finish(P, this.S, 1, this.xform());
    const rr = this.r * this.state.scale + 2;
    P.bound(this.S[0] - rr, this.S[1] - rr);
    P.bound(this.S[0] + rr, this.S[1] + rr);
    this.bb = [this.S[0] - rr, this.S[1] - rr, this.S[0] + rr, this.S[1] + rr];
    P.push(this.S[4] - this.bias, this, 0);
  }
  drawPrim(P) {
    const [r, g, b] = this.rgb();
    const x = this.S[0], y = this.S[1], R = this.r * this.state.scale * Math.sqrt(this.pw());
    if (this.ring) {
      const c0 = P.style(1, P.bgCss, null, 0, this.al);
      c0.moveTo(x + R + 2.5, y);
      c0.arc(x, y, R + 2.5, 0, 2 * Math.PI);
    }
    const ctx = P.style(1, fillOf(r, g, b), null, 0, this.al);
    ctx.moveTo(x + R, y);
    ctx.arc(x, y, R, 0, 2 * Math.PI);
  }
  /** Pops in. */
  draw({ duration = 450, delay = 0 } = {}) {
    this.set({ opacity: 0, scale: 1.6 });
    return this.animate({ opacity: 1, scale: 1 }, { duration, delay, ease: ease.out });
  }
  moveTo(target, ...rest) {
    if (Array.isArray(target)) return tweenVec(this, 'coords', target, rest[0]);
    return super.moveTo(target, ...rest);
  }
}

// ---------- meshes ----------

/** Sutherland–Hodgman: clips polygon (flat xyz array, n points) against lo ≤ p[k] ≤ hi. */
function clipPoly(pts, k, lo, hi) {
  for (const [bound, sign] of [[lo, 1], [hi, -1]]) {
    if (!Number.isFinite(bound)) continue;
    const out = [];
    const n = pts.length / 3;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = (pts[i * 3 + k] - bound) * sign, b = (pts[j * 3 + k] - bound) * sign;
      if (a >= 0) out.push(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
      if ((a >= 0) !== (b >= 0)) {
        const t = a / (a - b);
        out.push(lerp(pts[i * 3], pts[j * 3], t), lerp(pts[i * 3 + 1], pts[j * 3 + 1], t), lerp(pts[i * 3 + 2], pts[j * 3 + 2], t));
      }
    }
    pts = out;
    if (pts.length < 9) return pts;
  }
  return pts;
}

/** Clips segment p→q (arrays) to the clip ranges; returns [t0, t1] or null. */
function clipSegT(p, q, ranges) {
  let t0 = 0, t1 = 1;
  for (const [k, lo, hi] of ranges) {
    const d = q[k] - p[k];
    for (const [bound, sign] of [[lo, 1], [hi, -1]]) {
      if (!Number.isFinite(bound)) continue;
      const a = (p[k] - bound) * sign, db = d * sign;
      if (Math.abs(db) < 1e-14) {
        if (a < 0) return null;
        continue;
      }
      const t = -a / db;
      if (db > 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
    }
  }
  return t0 < t1 ? [t0, t1] : null;
}

const GRADIENT = ['blue', 'teal', 'green', 'yellow', 'orange'];

/**
 * A shaded parametric mesh: Mesh3D(owner, fn(u, v) → [x, y, z], opts) over u ∈ opts.u, v ∈ opts.v on a nu × nv grid.
 * opts: { u = [0, 1], v = [0, 1], res = 24 | [nu, nv], color = C.blue, colorBy ('height' | (x, y, z, u, v) → t in
 * [0, 1]), colors (gradient stops, default blue → teal → green → yellow → orange), heightRange, opacity (faces'
 * translucency, default 1; fades act on top), shade = true (two-sided Lambert; false = flat), mesh (false | true |
 * n | [nu, nv]: grid lines per direction), meshColor, meshWidth = 1.2, outline = true, outlineColor, outlineWidth = 2,
 * edges (which param edges are real boundary: subset of ['u0', 'u1', 'v0', 'v1'], default all), mask(u, v) → bool
 * (cells kept), clip (true: the space's box, 'z', or [[axis, lo, hi], …]), strength (how much of the colour
 * shows over the stage, default 0.92) }
 * draw() / grow({ along: 'u' | 'v' | '-u' | '-v', duration }) sweeps it in; setFn(fn2, { duration }) morphs on the
 * same grid; at(u, v) → point; faceSize (display units) is the bias for lines drawn on it.
 */
export class Mesh3D extends Obj3D {
  constructor(owner, fn, opts = {}) {
    const { u = [0, 1], v = [0, 1], res = 24, color = C.blue, colorBy = null, colors = GRADIENT, heightRange = null, opacity = 1, shade = true, mesh = false, meshColor = null, meshWidth = 1.2, meshOpacity = 0.55, outline = true, outlineColor = null, outlineWidth = 2, edges = ['u0', 'u1', 'v0', 'v1'], mask = null, clip = false, strength = 0.92, bias = 0, visible = true, parent, along = 'u' } = opts;
    super(owner, { color, visible, parent });
    this.fn = fn;
    this.u = nums(u);
    this.v = nums(v);
    [this.nu, this.nv] = Array.isArray(res) ? res : [res, res];
    this.colorBy = colorBy;
    this.colors = colors.map(cssColor);
    this.heightRange = heightRange;
    this.fillAlpha = opacity;
    this.shade = shade;
    this.meshLines = mesh === true ? [10, 10] : mesh ? (Array.isArray(mesh) ? mesh : [mesh, mesh]) : null;
    this.meshColor = meshColor && cssColor(meshColor);
    this.meshWidth = meshWidth;
    this.meshAlpha = meshOpacity;
    this.outline = outline;
    this.outlineColor = outlineColor && cssColor(outlineColor);
    this.outlineWidth = outlineWidth;
    this.edges = new Set(edges);
    this.maskFn = mask;
    this.clipRanges = this.clipOf(clip);
    this.strength = strength;
    this.along = along;
    this.faceBias = bias;
    this.SP = new Float64Array(0);
    this.sample();
  }

  clipOf(clip) {
    const { lo, hi } = this.owner;
    if (clip === true) return [0, 1, 2].map((k) => [k, lo[k] - 1e-9, hi[k] + 1e-9]);
    if (clip === 'z') return [[2, lo[2] - 1e-9, hi[2] + 1e-9]];
    return Array.isArray(clip) ? clip : [];
  }

  /** Samples fn on the grid into this.G (and the cell mask). */
  sample(fn = this.fn) {
    const { nu, nv } = this;
    this.mask = new Uint8Array(nu * nv).fill(1);
    this.snap = null;
    if (this.maskFn) this.snapToMask();
    this.G = this.gridOf(fn);
    this.dirty = true;
  }
  /**
   * A masked mesh keeps every cell with a corner inside; outside corners of kept cells move (in parameter space)
   * onto the region's boundary, found by bisection toward their inside neighbours, so the edge is smooth.
   */
  snapToMask() {
    const { nu, nv } = this;
    const inside = new Uint8Array((nu + 1) * (nv + 1));
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) inside[j * (nu + 1) + i] = this.maskFn(this.uAt(i / nu), this.vAt(j / nv)) ? 1 : 0;
    const corners = (i, j) => [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) this.mask[j * nu + i] = corners(i, j).some(([a, b]) => inside[b * (nu + 1) + a]) ? 1 : 0;
    this.snap = new Map();
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        if (inside[j * (nu + 1) + i]) continue;
        const ins = new Set();
        for (const [ci, cj] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) {
          if (ci < 0 || cj < 0 || ci >= nu || cj >= nv || !this.mask[cj * nu + ci]) continue;
          for (const [a, b] of corners(ci, cj)) if (inside[b * (nu + 1) + a]) ins.add(b * (nu + 1) + a);
        }
        if (!ins.size) continue;
        let su = 0, sv = 0;
        for (const k of ins) {
          const a = k % (nu + 1), b = Math.floor(k / (nu + 1));
          let lo = 0, hi = 1; // 0 = inside neighbour, 1 = this vertex
          for (let it = 0; it < 18; it++) {
            const m = (lo + hi) / 2;
            if (this.maskFn(this.uAt(lerp(a, i, m) / nu), this.vAt(lerp(b, j, m) / nv))) lo = m;
            else hi = m;
          }
          su += lerp(a, i, lo) / nu;
          sv += lerp(b, j, lo) / nv;
        }
        this.snap.set(j * (nu + 1) + i, [this.uAt(su / ins.size), this.vAt(sv / ins.size)]);
      }
    }
  }
  uAt(s) {
    return lerp(this.u[0], this.u[1], s);
  }
  vAt(s) {
    return lerp(this.v[0], this.v[1], s);
  }
  gridOf(fn) {
    const { nu, nv } = this;
    const G = new Float64Array((nu + 1) * (nv + 1) * 3);
    for (let j = 0; j <= nv; j++) {
      const vv = this.vAt(j / nv);
      for (let i = 0; i <= nu; i++) {
        let p;
        const s = this.snap?.get(j * (nu + 1) + i);
        try {
          p = s ? fn(s[0], s[1]) : fn(this.uAt(i / nu), vv);
        } catch {
          p = null;
        }
        const o = (j * (nu + 1) + i) * 3;
        G[o] = p ? +p[0] : NaN;
        G[o + 1] = p ? +p[1] : NaN;
        G[o + 2] = p ? +p[2] : NaN;
      }
    }
    return G;
  }
  at(u, v) {
    return nums(this.fn(u, v));
  }
  modelCenter() {
    if (this.dirty) this.build();
    return this.center;
  }

  /** Faces, grid lines and outline from the current grid G (world coordinates). */
  build() {
    this.dirty = false;
    const { nu, nv, G, mask } = this;
    const vi = (i, j) => (j * (nu + 1) + i) * 3;
    const FP = [], fOff = [], fLen = [], fKU = [], fKV = [], fT = [];
    const ranges = this.clipRanges;
    // the height ramp spans what is drawn (after clipping), recomputed on every build, so it follows morphs
    let zmin = Infinity, zmax = -Infinity;
    const cb = this.colorBy;
    const cs = [0, 0, 0];
    let cn = 0, size = 0, sizeN = 0;
    const s0 = this.owner.V.s0, s1 = this.owner.V.s1, s2 = this.owner.V.s2;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        if (!mask[j * nu + i]) continue;
        let pts = [];
        for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) {
          const o = vi(a, b);
          pts.push(G[o], G[o + 1], G[o + 2]);
        }
        if (pts.some((x) => x !== x)) continue;
        for (const [k, lo, hi] of ranges) {
          pts = clipPoly(pts, k, lo, hi);
          if (pts.length < 9) break;
        }
        if (pts.length < 9) continue;
        fOff.push(FP.length / 3);
        fLen.push(pts.length / 3);
        let x = 0, y = 0, z = 0;
        const m = pts.length / 3;
        for (let q = 0; q < m; q++) (x += pts[q * 3], y += pts[q * 3 + 1], z += pts[q * 3 + 2]);
        x /= m;
        y /= m;
        z /= m;
        cs[0] += x;
        cs[1] += y;
        cs[2] += z;
        cn++;
        const d = Math.hypot((pts[6] - pts[0]) * s0, (pts[7] - pts[1]) * s1, (pts[8] - pts[2]) * s2);
        if (d === d) (size += d, sizeN++);
        for (const v of pts) FP.push(v);
        fKU.push((i + 0.5) / nu);
        fKV.push((j + 0.5) / nv);
        const uu = this.uAt((i + 0.5) / nu), vv = this.vAt((j + 0.5) / nv);
        for (let q = 2; q < pts.length; q += 3) (zmin = Math.min(zmin, pts[q]), zmax = Math.max(zmax, pts[q]));
        fT.push(cb === 'height' ? z : typeof cb === 'function' ? cb(x, y, z, uu, vv) : -1);
      }
    }
    this.FP = Float64Array.from(FP);
    this.fOff = Int32Array.from(fOff);
    this.fLen = Uint8Array.from(fLen);
    this.fKU = Float32Array.from(fKU);
    this.fKV = Float32Array.from(fKV);
    if (cb === 'height') {
      const [h0, h1] = this.heightRange ?? [zmin, zmax];
      for (let f = 0; f < fT.length; f++) fT[f] = h1 > h0 ? (fT[f] - h0) / (h1 - h0) : 0.5;
    }
    this.fT = Float32Array.from(fT);
    this.nf = fOff.length;
    this.center = cn ? cs.map((v) => v / cn) : [0, 0, 0];
    this.faceSize = sizeN ? size / sizeN : this.owner.Rd * 0.1;
    // grid lines and outline as short polylines ("pieces" of up to `span` cells along one grid line: fewer
    // primitives than single cells, still short enough to sort against the faces)
    const LP = [], Lo = [], Ln = [], LK = [];
    const pt = (a) => [G[a], G[a + 1], G[a + 2]];
    const pieces = (segList, span) => {
      let run = null;
      const end = () => {
        if (run && run.pts.length > 1) {
          Lo.push(LP.length / 3);
          Ln.push(run.pts.length);
          for (const p of run.pts) LP.push(p[0], p[1], p[2]);
          LK.push(run.key);
        }
        run = null;
      };
      for (const s of segList) {
        if (!s) {
          end();
          continue;
        }
        const [a, b, key] = s;
        const p = pt(a), q = pt(b);
        if (p.some((x) => x !== x) || q.some((x) => x !== x)) {
          end();
          continue;
        }
        const t = ranges.length ? clipSegT(p, q, ranges) : [0, 1];
        if (!t) {
          end();
          continue;
        }
        const whole = t[0] === 0 && t[1] === 1;
        if (!run || !whole || run.pts.length > span) {
          end();
          run = { pts: [p.map((v, k) => lerp(v, q[k], t[0]))], key };
        }
        run.pts.push(q.map((v, k) => lerp(p[k], v, t[1])));
        if (!whole) end();
      }
      end();
    };
    const has = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && mask[j * nu + i] === 1;
    const range = (n, f) => Array.from({ length: n }, (_, k) => f(k));
    if (this.meshLines) {
      const [mu, mv] = this.meshLines;
      const su = Math.max(1, Math.round(nu / mu)), sv = Math.max(1, Math.round(nv / mv));
      for (let i = 0; i <= nu; i += su) {
        if (this.outline && ((i === 0 && this.edges.has('u0')) || (i === nu && this.edges.has('u1')))) continue;
        pieces(range(nv, (j) => (has(i - 1, j) || has(i, j) ? [vi(i, j), vi(i, j + 1), [i / nu, (j + 0.5) / nv]] : null)), 3);
      }
      for (let j = 0; j <= nv; j += sv) {
        if (this.outline && ((j === 0 && this.edges.has('v0')) || (j === nv && this.edges.has('v1')))) continue;
        pieces(range(nu, (i) => (has(i, j - 1) || has(i, j) ? [vi(i, j), vi(i + 1, j), [(i + 0.5) / nu, j / nv]] : null)), 3);
      }
    }
    this.Lm = Lo.length;
    if (this.outline) {
      const full = !this.maskFn;
      for (let i = 0; i <= nu; i++) {
        pieces(range(nv, (j) => {
          const l = has(i - 1, j), r = has(i, j);
          const edge = full ? (i === 0 && this.edges.has('u0')) || (i === nu && this.edges.has('u1')) : l !== r;
          return edge && (l || r) ? [vi(i, j), vi(i, j + 1), [i / nu, (j + 0.5) / nv]] : null;
        }), 4);
      }
      for (let j = 0; j <= nv; j++) {
        pieces(range(nu, (i) => {
          const d = has(i, j - 1), u = has(i, j);
          const edge = full ? (j === 0 && this.edges.has('v0')) || (j === nv && this.edges.has('v1')) : d !== u;
          return edge && (d || u) ? [vi(i, j), vi(i + 1, j), [(i + 0.5) / nu, j / nv]] : null;
        }), 4);
      }
    }
    this.LP = Float64Array.from(LP);
    this.Lo = Int32Array.from(Lo);
    this.Ln = Uint8Array.from(Ln);
    this.LK = LK;
  }

  keyOf(ku, kv) {
    switch (this.along) {
      case 'v':
        return kv;
      case '-u':
        return 1 - ku;
      case '-v':
        return 1 - kv;
      default:
        return ku;
    }
  }
  /** Alpha multiplier of an element at sweep key k while growing. */
  sweep(k) {
    if (this.reveal >= 1) return 1;
    const w = 0.12;
    return clamp01((this.reveal * (1 + w) - k) / w);
  }

  emit(P, a) {
    if (this.dirty) this.build();
    this.begin();
    this.al = a;
    const V = P.V, FP = this.FP, nf = this.nf;
    const npts = FP.length / 3, nlp = this.LP.length / 3;
    const total = npts + nlp;
    if (this.SP.length < total * 5) this.SP = new Float64Array(total * 5);
    const SP = this.SP, LP = this.LP;
    for (let i = 0; i < npts; i++) project5(V, FP[i * 3], FP[i * 3 + 1], FP[i * 3 + 2], SP, i * 5);
    for (let i = 0; i < nlp; i++) project5(V, LP[i * 3], LP[i * 3 + 1], LP[i * 3 + 2], SP, (npts + i) * 5);
    this.finish(P, SP, total, this.xform());

    // faces: depth, shading
    if (!this.fFill || this.fFill.length < nf) {
      this.fFill = new Array(nf);
      this.fA = new Float32Array(nf);
      this.fRev = new Uint8Array(nf);
    }
    const base = this.rgb();
    const mc = this.meshColor ? rgbOf(this.meshColor) : base.map((v) => v * (P.dark ? 0.45 : 0.55));
    const oc = this.outlineColor ? rgbOf(this.outlineColor) : base;
    this.meshCss = fillOf(mc[0], mc[1], mc[2]);
    this.outlineCss = fillOf(oc[0], oc[1], oc[2]);
    const grad = this.fT.length && this.fT[0] >= 0 ? this.colors.map(rgbOf) : null;
    const st = this.strength;
    const shade = this.shade;
    for (let f = 0; f < nf; f++) {
      const sa = this.sweep(this.keyOf(this.fKU[f], this.fKV[f]));
      if (sa <= 0.001) {
        this.fA[f] = 0;
        continue;
      }
      const o = this.fOff[f], m = this.fLen[f];
      let d = 0, nx = 0, ny = 0, nz = 0, area = 0;
      for (let q = 0; q < m; q++) {
        const A = (o + q) * 5, B = (o + ((q + 1) % m)) * 5;
        d += SP[A + 4];
        // Newell normal in camera space
        nx += (SP[A + 3] - SP[B + 3]) * (SP[A + 4] + SP[B + 4]);
        ny += (SP[A + 4] - SP[B + 4]) * (SP[A + 2] + SP[B + 2]);
        nz += (SP[A + 2] - SP[B + 2]) * (SP[A + 3] + SP[B + 3]);
        area += SP[A] * SP[B + 1] - SP[B] * SP[A + 1];
      }
      d /= m;
      let r = base[0], g = base[1], b = base[2];
      if (grad) {
        const t = clamp01(this.fT[f]) * (grad.length - 1);
        const k = Math.min(grad.length - 2, Math.floor(t)), s = t - k;
        r = lerp(grad[k][0], grad[k + 1][0], s);
        g = lerp(grad[k][1], grad[k + 1][1], s);
        b = lerp(grad[k][2], grad[k + 1][2], s);
      }
      this.fFill[f] = faceFill(P, r, g, b, nx, ny, nz, area, st, shade);
      this.fA[f] = Math.round(this.fillAlpha * sa * 32) / 32;
      this.fRev[f] = area > 0 ? 1 : 0;
      P.push(d - this.faceBias, this, f);
    }
    // grid lines and outline, drawn as if a little nearer than their faces
    const bias = this.faceSize * 0.6;
    const Lo = this.Lo, Ln = this.Ln;
    for (let s = 0; s < Lo.length; s++) {
      let d = 0;
      for (let q = 0; q < Ln[s]; q++) d += SP[(npts + Lo[s] + q) * 5 + 4];
      P.push(d / Ln[s] - bias, this, nf + s);
    }
  }

  drawPrim(P, i) {
    const SP = this.SP;
    if (i < this.nf) {
      const fa = this.fA[i];
      if (fa <= 0) return;
      const fill = this.fFill[i];
      const opaque = fa * this.al >= 0.999;
      const ctx = P.style(1, fill, null, 0, opaque ? 1 : fa * this.al);
      const o = this.fOff[i], m = this.fLen[i];
      // opaque faces grow by ~0.6 device px around their centre, so antialiased seams between them never show
      let cx = 0, cy = 0;
      const e = opaque ? P.hair * 0.6 : 0;
      if (e) {
        for (let q = 0; q < m; q++) (cx += SP[(o + q) * 5]), (cy += SP[(o + q) * 5 + 1]);
        cx /= m;
        cy /= m;
      }
      const rev = this.fRev[i];
      for (let k = 0; k < m; k++) {
        const A = (o + (rev ? m - 1 - k : k)) * 5;
        let x = SP[A], y = SP[A + 1];
        if (e) {
          const dx = x - cx, dy = y - cy, L = Math.hypot(dx, dy) || 1;
          x += (dx / L) * e;
          y += (dy / L) * e;
        }
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.closePath();
      return;
    }
    const s = i - this.nf;
    const isMesh = s < this.Lm;
    const key = this.LK[s];
    const sa = this.sweep(this.keyOf(key[0], key[1]));
    if (sa <= 0.001) return;
    const A = (this.FP.length / 3 + this.Lo[s]) * 5;
    const alpha = Math.round((isMesh ? this.meshAlpha : 1) * sa * 16) / 16;
    const ctx = P.style(2, null, isMesh ? this.meshCss : this.outlineCss, isMesh ? this.meshWidth : this.outlineWidth, alpha * this.al);
    ctx.moveTo(SP[A], SP[A + 1]);
    for (let q = 1; q < this.Ln[s]; q++) ctx.lineTo(SP[A + q * 5], SP[A + q * 5 + 1]);
  }

  /** Animates the faces' translucency (the `opacity` option). */
  setOpacity(alpha, { duration = 600, delay = 0 } = {}) {
    let from = null;
    return this.clock.tween({
      duration,
      delay,
      start: () => (from = this.fillAlpha),
      update: (t) => {
        from ??= this.fillAlpha;
        this.fillAlpha = lerp(from, alpha, t);
        this.redraw();
      },
    });
  }
  grow({ along, duration = 1400, delay = 0 } = {}) {
    if (along) this.along = along;
    return this.draw({ duration, delay, ease: ease.inOut });
  }

  /** Morphs to another function on the same grid (and the same u, v ranges). */
  setFn(fn, { duration = 1200, delay = 0, ease: e = ease.inOut } = {}) {
    let from = null, to = null, old = null;
    const begin = () => {
      if (from) return;
      old = this.fn;
      from = this.G.slice();
      to = this.gridOf(fn);
    };
    return this.clock.tween({
      duration,
      delay,
      ease: e,
      start: begin,
      update: (t) => {
        begin();
        const G = this.G;
        for (let n = 0; n < G.length; n++) G[n] = from[n] + (to[n] - from[n]) * t;
        if (t >= 1) {
          this.fn = fn;
          G.set(to);
        }
        // the in-between surface, for objects that follow it (traces, contours)
        this.morph = t >= 1 ? null : { from: old, to: fn, t };
        this.dirty = true;
        this.onMorph?.();
        this.redraw();
      },
    });
  }
  /** The current (possibly mid-morph) point at (u, v). */
  liveAt(u, v) {
    const m = this.morph;
    if (!m) return this.fn(u, v);
    const a = m.from(u, v), b = m.to(u, v);
    return [lerp(a[0], b[0], m.t), lerp(a[1], b[1], m.t), lerp(a[2], b[2], m.t)];
  }
  setFnNow(fn) {
    this.fn = fn;
    this.morph = null;
    this.sample();
    this.onMorph?.();
    this.redraw();
    return this;
  }
}

/** A flat translucent patch through 4 corners (bilinear), drawn as a mesh so it sorts against everything else. */
export class Patch3D extends Mesh3D {
  constructor(owner, corners, { color = C.blue, opacity = 0.24, res = 8, outlineWidth = 2, shade = false, ...opts } = {}) {
    const cs = corners.map(nums);
    super(owner, Patch3D.fnOf(cs), { color, opacity, res, outlineWidth, shade, strength: 1, ...opts });
    this.pts = cs;
  }
  static fnOf(cs) {
    return (u, v) => [0, 1, 2].map((k) => (1 - u) * (1 - v) * cs[0][k] + u * (1 - v) * cs[1][k] + u * v * cs[2][k] + (1 - u) * v * cs[3][k]);
  }
  /** Animates the corners to new model points. */
  morphTo(target, opts) {
    if (!Array.isArray(target)) return super.morphTo(target, opts);
    this.pts = target.map(nums);
    return this.setFn(Patch3D.fnOf(this.pts), { duration: 800, ...opts });
  }
}

// ---------- canvas axes ----------

/** A canvas axis: arrow from the negative end to the positive end, screen-space tick marks, optional tick numbers. */
class Axis3D extends Vec3D {
  constructor(owner, k, { name, ticks, tickLabels }) {
    const tail = owner.axisBase(), tip = owner.axisBase();
    tail[k] = owner.lo[k];
    tip[k] = owner.hi[k];
    super(owner, tip.map((v, i) => v - tail[i]), { tail, color: C.muted, width: 2.5, head: 14, label: name, labelColor: C.muted, labelSize: 32, split: 12 });
    this.k = k;
    this.isAxis = true;
    this.ticks = [];
    if (ticks > 0) {
      const first = Math.ceil((owner.lo[k] + 1e-9) / ticks) * ticks;
      for (let t = first; t < owner.hi[k] - ticks * 0.4; t += ticks) if (Math.abs(t) > 1e-9) this.ticks.push(+t.toFixed(10));
    }
    this.tickTex = [];
    const step = tickLabels === true ? ticks : tickLabels;
    if (step > 0) {
      for (const t of this.ticks) {
        if (t <= 0 || Math.abs(t / step - Math.round(t / step)) > 1e-6) continue;
        const tex = this.stage.tex(Number.isInteger(t) ? `${t}` : `${+t.toFixed(2)}`, { size: 28, color: C.muted });
        this.tickTex.push({ t, att: this.attach(tex, 0, 0), mob: tex });
      }
    }
    this.T = new Float64Array(this.ticks.length * 5);
    this.placeLabels();
  }
  tickPoint(t) {
    const p = this.tail.slice();
    p[this.k] = t;
    return p;
  }
  /** Screen direction of the axis and the side the numbers go. */
  perp() {
    const [x1, y1] = this.owner.project(this.tail);
    const [x2, y2] = this.owner.project(this.tipModel());
    const L = Math.hypot(x2 - x1, y2 - y1) || 1;
    let px = -(y2 - y1) / L, py = (x2 - x1) / L;
    if (py < -0.05 || (Math.abs(py) <= 0.05 && px > 0)) (px = -px, py = -py);
    return [px, py];
  }
  /** 1 while the axis is seen well, fading to 0 as it turns toward the viewer (projected length 30 % → 12 %). */
  fade() {
    const [x1, y1] = this.owner.project(this.tail);
    const [x2, y2] = this.owner.project(this.tipModel());
    const full = (this.owner.hi[this.k] - this.owner.lo[this.k]) * this.owner.stretch[this.k] * this.owner.unit;
    return clamp01((Math.hypot(x2 - x1, y2 - y1) / (full || 1) - 0.12) / 0.18);
  }
  placeLabels() {
    super.placeLabels();
    if (!this.tickTex?.length) return;
    const [px, py] = this.perp();
    const f = this.fade();
    for (const { t, att, mob } of this.tickTex) {
      const [x, y] = this.owner.project(this.tickPoint(t));
      att.x = x + px * 14;
      att.y = y + py * 14;
      att.alpha = (this.tickGrow ?? 1) * f;
      setAnchor(mob, anchorToward(px, py));
    }
    this.sync();
  }
  emit(P, a) {
    super.emit(P, a);
    this.al *= this.fade();
    if (!this.ticks.length || this.g < 1 || this.al <= 0.002) return;
    for (let i = 0; i < this.ticks.length; i++) {
      const p = this.tickPoint(this.ticks[i]);
      project5(P.V, p[0], p[1], p[2], this.T, i * 5);
      P.push(this.T[i * 5 + 4], this, 1000 + i);
    }
    this.finish(P, this.T, this.ticks.length, this.xform());
    this.tp = this.perp();
  }
  drawPrim(P, i) {
    if (i < 1000) return super.drawPrim(P, i);
    const [r, g, b] = this.rgb();
    const o = (i - 1000) * 5, [px, py] = this.tp, h = 6;
    const ctx = P.style(2, null, fillOf(r, g, b), 2.5, this.al);
    ctx.moveTo(this.T[o] - px * h, this.T[o + 1] - py * h);
    ctx.lineTo(this.T[o] + px * h, this.T[o + 1] + py * h);
  }
  /** Shows tick numbers with the axis. */
  grow(opts = {}) {
    this.tickGrow = 0;
    const p = super.grow(opts);
    const { duration = 900, delay = 0 } = opts;
    if (this.tickTex.length) {
      this.clock.tween({
        duration: 400,
        delay: delay + duration,
        update: (t) => {
          this.tickGrow = t;
          this.placeLabels();
        },
      });
    }
    return p;
  }
}

// ======================================================================================================
// Space
// ======================================================================================================

export class Space extends Shape {
  constructor(stage, opts = {}) {
    const { x = 480, y = 300, size = 440, range = 3, aspect = 'equal', yaw = -35, pitch = 20, perspective = 0, axes = true, names = ['x_1', 'x_2', 'x_3'], canvas = false, interactive = canvas, ticks = 0, tickLabels = false, floor = false, box = false, visible = true } = opts;
    super(stage, svg('g', { class: 'lx-space' }), { visible });
    this.cx = x;
    this.cy = y;
    const rs = Array.isArray(range) ? range.map((r) => (Array.isArray(r) ? nums(r) : [-r, r])) : [0, 1, 2].map(() => [-range, range]);
    this.lo = rs.map((r) => r[0]);
    this.hi = rs.map((r) => r[1]);
    this.R = Math.max(...rs.map((r) => (r[1] - r[0]) / 2));
    const half = rs.map((r) => (r[1] - r[0]) / 2);
    this.center3 = Array.isArray(range) ? rs.map((r) => (r[0] + r[1]) / 2) : [0, 0, 0];
    this.stretch = aspect === 'cube' ? half.map((h) => this.R / (h || 1)) : Array.isArray(aspect) ? nums(aspect) : [1, 1, 1];
    this.Rd = Math.max(...half.map((h, k) => h * this.stretch[k]));
    this.unit = size / (2 * this.Rd);
    this.perspective = perspective;
    this.yaw = yaw;
    this.pitch = pitch;
    this.dyaw = 0;
    this.dpitch = 0;
    this.pivot = [x, y];
    this.kids = new Set();
    this.axesG = svg('g', { class: 'lx-space-axes' });
    this.content = svg('g', { class: 'lx-space-objects' });
    this.node.append(this.axesG, this.content);
    this.axes = [];
    this.updateView();
    if (canvas) {
      this.painter = new Painter(this);
      if (box) this.boxFrame = this.path(this.boxEdges(), { color: C.faint, width: 1.5, split: 8 });
      if (floor) this.floor = this.floorGrid(floor === true ? {} : floor);
      if (axes) for (let k = 0; k < 3; k++) this.axes.push(this.kid(new Axis3D(this, k, { name: names?.[k], ticks, tickLabels })));
      if (interactive) this.setupOrbit();
    } else if (axes) {
      for (let k = 0; k < 3; k++) {
        const e = [0, 0, 0], t = this.axisBase();
        e[k] = this.hi[k] - this.lo[k];
        t[k] = this.lo[k];
        const a = new VectorBase(this, e, { tail: t, color: C.muted, width: 3, head: 14, label: names?.[k], labelColor: C.muted, labelSize: 30 });
        a.isAxis = true;
        this.axesG.append(a.node);
        this.axes.push(a);
      }
    }
    this.redraw();
  }

  /** The axes' common point: the origin, clamped into the box. */
  axisBase() {
    return [0, 1, 2].map((k) => clamp(0, this.lo[k], this.hi[k]));
  }

  boxEdges() {
    const { lo, hi } = this;
    const c = (m) => [m & 1 ? hi[0] : lo[0], m & 2 ? hi[1] : lo[1], m & 4 ? hi[2] : lo[2]];
    const lines = [];
    for (let m = 0; m < 8; m++) for (const bit of [1, 2, 4]) if (!(m & bit)) lines.push([c(m), c(m | bit)]);
    return { lines };
  }

  floorGrid({ z, step = 1, color = C.line, width = 1.5 } = {}) {
    const fz = z ?? clamp(0, this.lo[2], this.hi[2]);
    const lines = [];
    const [x0, y0] = this.lo, [x1, y1] = this.hi;
    for (let v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step) lines.push([[v, y0, fz], [v, y1, fz]]);
    for (let v = Math.ceil(y0 / step) * step; v <= y1 + 1e-9; v += step) lines.push([[x0, v, fz], [x1, v, fz]]);
    const g = this.path({ lines }, { color, width, split: 6 });
    g.z = fz;
    return g;
  }

  updateView() {
    const pitch = clamp(this.pitch + this.dpitch, -89, 89);
    const a = rad(this.yaw + this.dyaw), b = rad(pitch);
    const [c0, c1, c2] = this.center3, [s0, s1, s2] = this.stretch;
    this.V = { sa: Math.sin(a), ca: Math.cos(a), sb: Math.sin(b), cb: Math.cos(b), E: this.perspective ? this.perspective * this.Rd : 0, unit: this.unit, cx: this.cx, cy: this.cy, c0, c1, c2, s0, s1, s2 };
  }

  /** Camera coordinates [right, up, depth] of a world point (depth grows away from the viewer). */
  cam(p) {
    const V = this.V;
    const [x = 0, y = 0, z = 0] = p;
    const dx = (x - V.c0) * V.s0, dy = (y - V.c1) * V.s1, dz = (z - V.c2) * V.s2;
    const X = dx * V.sa + dy * V.ca;
    const D = -dx * V.ca + dy * V.sa;
    return [X, dz * V.cb + D * V.sb, D * V.cb - dz * V.sb];
  }
  project(p) {
    const [X, U, D] = this.cam(p);
    const V = this.V;
    const f = V.E ? V.E / Math.max(V.E * 0.15, V.E + D) : 1;
    return [this.cx + X * f * this.unit, this.cy - U * f * this.unit];
  }
  toStage(p) {
    const [x, y] = this.project(nums(p));
    return [x + this.state.x, y + this.state.y];
  }

  render() {
    super.render();
    this.painter?.invalidate();
  }

  redraw() {
    if (this.painter) {
      for (const k of this.kids) k.redraw();
      this.painter.invalidate();
      return;
    }
    for (const k of this.kids) if (!k.isAxis) k.redraw();
    // Axis names sit just beyond the axis tip, unless an object's label is there (a vector along the axis):
    // then the name moves further out along the axis.
    const marks = [...this.kids].filter((k) => !k.isAxis && k.labelAtt).map((k) => [k.labelAtt.x, k.labelAtt.y]);
    for (const a of this.axes) {
      a.labelGap = 10;
      a.redraw();
      if (!a.labelAtt) continue;
      const near = () => marks.some(([x, y]) => Math.hypot(x - a.labelAtt.x, y - a.labelAtt.y) < 46);
      while (near() && a.labelGap < 130) {
        a.labelGap += 24;
        a.redraw();
      }
    }
    this.sort();
  }

  /** Re-stacks objects far → near (SVG renderer; the canvas sorts every primitive itself). */
  sort() {
    const objs = [...this.kids].filter((k) => !k.isAxis);
    const sorted = objs
      .map((o) => [o, o.modelCenter ? this.cam(o.modelCenter())[2] : 0])
      .sort((p, q) => q[1] - p[1])
      .map((p) => p[0]);
    if (sorted.some((o, i) => this.content.children[i] !== o.node)) sorted.forEach((o) => this.content.append(o.node));
  }

  setCamera(yaw = this.yaw, pitch = this.pitch) {
    this.yaw = yaw;
    this.pitch = Math.max(-89, Math.min(89, pitch));
    this.updateView();
    this.redraw();
    return this;
  }

  camTo(target, { duration = 1200, delay = 0, ease: e = ease.inOut } = {}) {
    let from = null, to = null;
    const begin = () => {
      if (from) return;
      from = [this.yaw, this.pitch];
      to = target();
    };
    return this.clock.tween({
      duration,
      delay,
      ease: e,
      start: begin,
      update: (t) => {
        begin();
        this.setCamera(lerp(from[0], to[0], t), lerp(from[1], to[1], t));
      },
    });
  }
  /** Animates the camera to (yaw, pitch) in degrees (omit one to keep it). */
  rotate(yaw, pitch, opts) {
    return this.camTo(() => [yaw ?? this.yaw, pitch ?? this.pitch], opts);
  }
  /** Turns the camera `deg` degrees about the vertical axis at constant speed. */
  orbit(deg = 360, duration = 6000) {
    return this.camTo(() => [this.yaw + deg, this.pitch], { duration, ease: ease.linear });
  }

  /** Grows the axes in (objects keep their own visibility); the floor grid and box draw with them. */
  draw({ duration = 900, delay = 0 } = {}) {
    this.set({ opacity: 1 });
    const extra = [this.floor, this.boxFrame].filter(Boolean).map((o) => o.draw({ duration, delay }));
    return Promise.all([...extra, ...this.axes.map((a, i) => a.grow({ duration, delay: delay + i * 120 }))]);
  }

  // ---- learner orbiting (canvas) ----

  setupOrbit() {
    const hit = el('div', { class: 'lx-space-hit', style: { position: 'absolute', left: '0', top: '0', width: '0', height: '0', pointerEvents: 'auto', touchAction: 'none', cursor: 'grab' } });
    this.painter.canvas.after(hit);
    this.hit = hit;
    this.restoreId = 0;
    let drag = null;
    hit.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || !this.canOrbit()) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.dyaw, pitch: this.dpitch, moved: false };
    });
    hit.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const k = (this.stage.el.clientWidth || W) / W;
      const dx = (e.clientX - drag.x) / k, dy = (e.clientY - drag.y) / k;
      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 8) return;
        drag.moved = true;
        this.dragging = true;
        this.restoreId++;
        this.restoring = false;
        try {
          hit.setPointerCapture(drag.id);
        } catch {}
        hit.style.cursor = 'grabbing';
      }
      // grab-and-turn: the side facing the viewer follows the pointer
      this.setView(drag.yaw + dx * 0.4, drag.pitch + dy * 0.3);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) e.stopPropagation();
      drag = null;
      this.dragging = false;
      hit.style.cursor = narrating ? '' : 'grab';
    };
    hit.addEventListener('pointerup', end);
    hit.addEventListener('pointercancel', end);
    for (const sp of orbitSpaces) if (!sp.node.isConnected) orbitSpaces.delete(sp);
    orbitSpaces.add(this);
    this.narrationChanged();
  }

  /** The learner may turn the view: nothing plays (paused, or no animation running on the clock). */
  canOrbit() {
    const c = this.stage.clock;
    return !c.dead && !narrating && (c.paused || !c.busy);
  }

  narrationChanged() {
    if (!this.hit) return;
    this.hit.style.touchAction = narrating ? 'pan-y' : 'none';
    this.hit.style.cursor = narrating ? '' : 'grab';
    if (narrating) this.restoreView();
  }

  /** The learner's view offset on top of the authored camera (instant). */
  setView(dyaw, dpitch) {
    this.dyaw = dyaw;
    this.dpitch = clamp(this.pitch + dpitch, -89, 89) - this.pitch;
    this.updateView();
    this.redraw();
  }

  /** Eases the learner's offset back to the authored camera. */
  restoreView({ duration = 700 } = {}) {
    if (!this.dyaw && !this.dpitch) return Promise.resolve();
    const from = [this.dyaw, this.dpitch];
    const id = ++this.restoreId;
    this.restoring = true;
    return this.clock
      .tween({
        duration,
        ease: ease.inOut,
        update: (t) => {
          if (id === this.restoreId) this.setView(lerp(from[0], 0, t), lerp(from[1], 0, t));
        },
      })
      .then(() => id === this.restoreId && (this.restoring = false));
  }

  afterPaint() {
    // an animation started in this space while the learner's offset is on: ease back (kit, interludes)
    if (this.hit && (this.dyaw || this.dpitch) && !this.dragging && !this.restoring) {
      const c = this.stage.clock;
      if (c.busy && !c.paused) queueMicrotask(() => this.restoreView());
    }
  }

  placeHit(b) {
    if (!this.hit) return;
    const s = this.hit.style;
    if (!b) return (s.width = s.height = '0');
    const pad = 12;
    const x = b[0] + this.state.x - pad, y = b[1] + this.state.y - pad;
    s.transform = `translate(${x}px, ${y}px)`;
    s.width = `${b[2] - b[0] + 2 * pad}px`;
    s.height = `${b[3] - b[1] + 2 * pad}px`;
  }

  /** Frame statistics of the canvas renderer: { frames, ms (last paint) }. */
  stats() {
    return this.painter ? { frames: this.painter.frames, ms: this.painter.ms } : null;
  }

  // ---- objects ----

  kid(obj) {
    this.redraw();
    return obj;
  }
  vector(coords, opts = {}) {
    return this.kid(this.painter ? new Vec3D(this, coords, opts) : new VectorBase(this, coords, opts));
  }
  point(coords, opts = {}) {
    return this.kid(this.painter ? new Dot3D(this, coords, opts) : new PointBase(this, coords, opts));
  }
  rightAngle(at, u, v, opts = {}) {
    if (!this.painter) return this.kid(new SpaceRightAngle(this, at, u, v, opts));
    const { size = 0.3, width = 2.5, ...rest } = opts;
    return this.kid(new Path3D(this, rightAnglePts(at, u, v, size), { width, ...rest }));
  }
  segment(a, b, opts = {}) {
    return this.kid(this.painter ? new Seg3D(this, a, b, opts) : new SpaceSegment(this, a, b, opts));
  }
  line(through, dir, opts = {}) {
    return this.kid(this.painter ? new Line3D(this, through, dir, opts) : new SpaceLine(this, through, dir, opts));
  }
  plane(u, v, opts) {
    let corners;
    if (!Array.isArray(u)) {
      opts = v ?? {};
      const n = nums(u.normal);
      const nn = norm3(n) || 1;
      const nh = scale3(1 / nn, n);
      let p0 = scale3(Number(u.d ?? 0) / nn, nh);
      if (opts.center) {
        const c = nums(opts.center);
        const off = (c[0] * nh[0] + c[1] * nh[1] + c[2] * nh[2]) - Number(u.d ?? 0) / nn;
        p0 = add3(c, scale3(-off, nh));
      }
      const axis = [0, 1, 2].reduce((best, k) => (Math.abs(nh[k]) < Math.abs(nh[best]) ? k : best), 0);
      const e = [0, 0, 0];
      e[axis] = 1;
      const a0 = cross(nh, e);
      const a = scale3(1 / norm3(a0), a0);
      const b = cross(nh, a);
      const ext = opts.extent ?? this.R * 0.8;
      corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => add3(p0, scale3(s * ext, a), scale3(t * ext, b)));
    } else {
      opts = opts ?? {};
      const [U, V] = [nums(u), nums(v)];
      const ext = opts.extent ?? (this.R * 0.8) / Math.max(norm3(U), norm3(V), 1e-9);
      const c0 = opts.center ? nums(opts.center) : [0, 0, 0];
      corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => add3(c0, scale3(s * ext, U), scale3(t * ext, V)));
    }
    const color = opts.color ?? C.blue;
    if (this.painter) {
      const { extent, center, fill, ...rest } = opts;
      return this.kid(new Patch3D(this, corners, { ...rest, color }));
    }
    return this.kid(new ModelPolygon(this, corners, { width: 2, fill: soft(color, 22), ...opts, color }));
  }
  /** A flat patch through four corners (canvas): `quad([p0, p1, p2, p3], { color, opacity, outline })`. */
  quad(corners, opts = {}) {
    return this.kid(new Patch3D(this, corners, opts));
  }
  label(p, tex, opts = {}) {
    return this.kid(new ModelLabel(this, p, tex, opts));
  }
  /** Canvas: polylines (see Path3D). */
  path(pts, opts = {}) {
    return this.kid(new Path3D(this, pts, opts));
  }
  /** Canvas: a parametric mesh (see Mesh3D). */
  mesh(fn, opts = {}) {
    return this.kid(new Mesh3D(this, fn, opts));
  }
  /** Canvas: an empty group to build composite objects in (create members with { parent: group }). */
  group3d(opts = {}) {
    return this.kid(new Group3D(this, opts));
  }
}

/** Adds methods to Space (viz/surface.js uses this): extendSpace({ surface(f, opts) { … } }). */
export function extendSpace(methods) {
  for (const [name, fn] of Object.entries(methods)) {
    if (name in Space.prototype) throw new Error(`Space.${name} already exists`);
    Space.prototype[name] = fn;
  }
}

extend({
  space(opts) {
    return new Space(this, opts);
  },
  /** A canvas space with calculus defaults: axes x, y, z, tick marks every unit, camera −35°/20°, drag-to-orbit. */
  space3d(opts = {}) {
    return new Space(this, { names: ['x', 'y', 'z'], canvas: true, ticks: 1, yaw: -35, pitch: 20, perspective: 0, ...opts });
  },
});
