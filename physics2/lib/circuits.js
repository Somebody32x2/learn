/**
 * Circuit schematics on the lectern stage (dc-circuits, capacitance, current, rc, inductance lectures).
 * Every piece is a Shape (viz/shapes.js) drawn in absolute stage coordinates: `fadeIn`, `fadeOut`, `draw()`
 * (strokes trace along their length), `shift`, `recolor` all work, and every animation runs on the stage clock.
 * Elements span a segment a → b ([x, y] points) and include their own lead wires, so a chain of elements whose
 * endpoints meet is a closed drawing. Colors follow the course legend: wires and symbols C.ink, current C.teal,
 * bulb glow C.yellow. Pure geometry, no physics: the numbers come from model/circuits.js.
 *
 *   num(v, digits = 3)                       '0.667', '-1', '12': a model value for TeX labels (trailing zeros cut)
 *   glowOf(P, Pmax)                          bulb brightness in [0, 1] from a power and the brightest power shown
 *   wire(s, [[x, y], …], o)                  PathMob polyline (width 4)
 *   resistor(s, a, b, o)                     zigzag centered on a → b (o.len 64, o.amp 12)
 *   battery(s, a, b, o)                      long (+) plate toward b (o.plus: 'a' flips it), a small + sign on side
 *                                            o.sign (1 | -1, the normal's side; default -1)
 *   capacitor(s, a, b, o)                    two equal plates (o.gap 16, o.half 26)
 *   inductor(s, a, b, o)                     four coil loops (o.len 64)
 *   switchPart(s, a, b, o)                   SwitchMob: o.closed (default false); .close(opts) / .open(opts) animate the
 *                                            blade, .setClosed(bool) is immediate, .closed reads the state
 *   bulb(s, a, b, o)                         BulbMob: glass circle (o.r 22) at the middle of a → b, filament, halo;
 *                                            o.glow in [0, 1]; .glow(level, opts) animates it, .setGlow(level) immediate
 *   meter(s, a, b, letter, o)                MeterMob: circle (o.r 24) with a TeX letter ('A', 'V'); .letter is the Tex
 *   node(s, [x, y], o)                       junction dot (r 7) → DotMob
 *   currentArrow(s, [x, y], dir, o)          teal ArrowMob centered at the point; dir 'right' | 'left' | 'up' | 'down' |
 *                                            [dx, dy]; o.len 48; o.label (TeX, teal) on o.side ('above' | 'below' |
 *                                            'left' | 'right'; default above for horizontal, left for vertical); .label
 *   loopArrow(s, [cx, cy], r, o)             the direction you walk a loop: a 270° arc with a head (o.ccw, C.yellow)
 *   flow(s, pts, o)                          FlowMob: teal dots spaced o.gap (34) along a polyline; .run(speed, ms)
 *                                            moves them speed px/s (sign = direction; pass I × px per amp), .setPhase(px)
 *   label(s, tex, [x, y], o)                 Tex beside a point: o.side ('above' | 'below' | 'left' | 'right' |
 *                                            'center'), o.size 32, o.color, o.visible (default true)
 *   circuit(s, spec)                         a rectangular network from a compact description (below) → Circuit
 *   seriesCircuit(s, spec)                   source on the left, `items` along the top: { left, right, top, bottom,
 *                                            source, items, … } (any circuit() option passes through)
 *   parallelCircuit(s, spec)                 source on the left, one column per branch: { left, right, top, bottom,
 *                                            source, branches: [[el, …], …], first: [el, …] (top rail before the
 *                                            first branch), … }; a ladder is first: [R1], branches: [[R2, R3], [R4]]
 *   twoLoopCircuit(s, spec)                  three columns [left, middle, right] and the two top rails between them:
 *                                            { left, right, top, bottom, cols: [[…], […], […]], rails: [[…], […]], … }
 *
 * circuit(s, { xs, top, bottom, cols, rails, floor, nodes = 'auto', k = 1, labelSize = 32, color, visible = true })
 *   xs      column x positions, left to right; columns run from y = top to y = bottom
 *   cols    per column, its elements top to bottom ([] or missing = a plain wire)
 *   rails   per gap between columns i and i + 1, the elements along the top wire, left to right
 *   floor   the same along the bottom wire (default: plain wires)
 *   element { id, kind: 'R' | 'bulb' | 'bat' | 'C' | 'L' | 'switch' | 'A' | 'V' | 'wire', label?: TeX,
 *             side?: 'left' | 'right' | 'above' | 'below' (columns default right, rails above, floor below),
 *             plus?: 'top' | 'bottom' (columns, default top) | 'left' | 'right' (rails, default right),
 *             closed?, glow?, …any option of the element's maker }
 *   nodes   'auto' = junction dots where interior columns meet the rails; false; or [[x, y], …]
 *   k       scales symbols and strokes (interlude figures: 1.3–1.5 with labelSize 50+)
 * Circuit: { parts: { id: mob }, labels: { id: Tex }, wires: { key: PathMob } (plain wire pieces: 'col<i>',
 *   'top<i>', 'bot<i>'), nodes: [DotMob], xs, top, bottom, slot(id) → { a, b, c, n } (the element's segment, its
 *   middle and unit normal), rect(i, j) → closed polyline around the loop between columns i and j (counterclockwise
 *   on screen: up column i, along the top, down column j, back), column(i) → [[x, top], [x, bottom]], mobs(),
 *   draw({ duration }) (wires and symbols trace, dots pop, labels fade in), fadeIn(), fadeOut(), show(), hide() }
 *
 * Example (the dc-circuits ladder):
 *   const c = parallelCircuit(s, { left: 110, right: 700, top: 130, bottom: 430, source: { id: 'bat', kind: 'bat', label: '18\\,\\text{V}', side: 'left' },
 *     first: [{ id: 'R1', kind: 'R', label: 'R_1' }], branches: [[{ id: 'R2', kind: 'R' }, { id: 'R3', kind: 'R' }], [{ id: 'R4', kind: 'R' }]], visible: false });
 *   await c.draw();
 */
import { C } from '../../lectern/src/core/stage.js';
import { svg } from '../../lectern/src/core/dom.js';
import { ease, lerp } from '../../lectern/src/core/tween.js';
import { Shape, paint } from '../../lectern/src/viz/shapes.js';

const WIDTH = 4;

/** A model value for a TeX label: up to `digits` significant figures, trailing zeros cut, ASCII minus. */
export function num(v, digits = 3) {
  if (!Number.isFinite(v)) return '?';
  if (Math.abs(v) < 1e-12) return '0';
  return String(Number(v.toPrecision(digits)));
}

/** Bulb brightness in [0, 1]: power over the brightest power on show. */
export const glowOf = (P, Pmax) => Math.max(0, Math.min(1, P / Pmax));

// ---------- geometry ----------

/** Frame of segment a → b: length, unit direction u, unit normal n (u turned +90° on screen), and a point maker. */
function frame([x1, y1], [x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const u = [dx / L, dy / L];
  const n = [-u[1], u[0]];
  const c = [(x1 + x2) / 2, (y1 + y2) / 2];
  /** Point at distance t from the middle along u, h along n. */
  const at = (t, h = 0) => [c[0] + u[0] * t + n[0] * h, c[1] + u[1] * t + n[1] * h];
  return { L, u, n, c, at };
}

const dOf = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

/** A circuit symbol: a <g> of stroked SVG pieces in stage coordinates, scaling about `pivot`. */
class Part extends Shape {
  constructor(s, pivot, { color = C.ink, layer, visible, opacity } = {}) {
    super(s, svg('g', { class: 'lx-circuit' }), { color, layer, visible, opacity });
    this.pivot = pivot;
    this.render();
  }
  /** Appends a stroked path. */
  stroke(d, width = WIDTH, extra = {}) {
    const p = paint(svg('path', { d }), { width, ...extra });
    this.node.append(p);
    return p;
  }
}

// ---------- elements ----------

/** Polyline wire. */
export function wire(s, pts, { width = WIDTH, ...o } = {}) {
  return s.path(dOf(pts), { width, ...o });
}

/** Resistor: leads from a and b to a zigzag of 6 teeth centered on the segment. */
export function resistor(s, a, b, { len = 64, amp = 12, k = 1, width = WIDTH * k, ...o } = {}) {
  const f = frame(a, b);
  const half = Math.min((len * k) / 2, f.L / 2);
  const teeth = 6;
  const pts = [a, f.at(-half)];
  for (let i = 0; i < teeth; i++) pts.push(f.at(-half + ((i + 0.5) * 2 * half) / teeth, (i % 2 ? 1 : -1) * amp * k));
  pts.push(f.at(half), b);
  const p = new Part(s, f.c, o);
  p.stroke(dOf(pts), width);
  return p;
}

/** Battery: the long plate (+) sits toward b unless o.plus === 'a'; a small + sign beside it on side o.sign. */
export function battery(s, a, b, { plus = 'b', sign = -1, gap = 16, half = 26, k = 1, width = WIDTH * k, ...o } = {}) {
  const f = frame(a, b);
  const g = (gap * k) / 2, hl = half * k, hs = hl / 2;
  const toB = plus !== 'a' ? 1 : -1;
  const p = new Part(s, f.c, o);
  p.stroke(dOf([a, f.at(-g)]) + dOf([f.at(g), b]).replace('M', ' M'), width);
  p.stroke(dOf([f.at(toB * g, -hl), f.at(toB * g, hl)]), width);
  p.stroke(dOf([f.at(-toB * g, -hs), f.at(-toB * g, hs)]), width * 2);
  const [px, py] = f.at(toB * (g + 12 * k), sign * (hl + 4 * k));
  const arm = 7 * k;
  p.stroke(`M${px - arm} ${py} L${px + arm} ${py} M${px} ${py - arm} L${px} ${py + arm}`, 3 * k);
  return p;
}

/** Capacitor: two equal plates. */
export function capacitor(s, a, b, { gap = 16, half = 26, k = 1, width = WIDTH * k, ...o } = {}) {
  const f = frame(a, b);
  const g = (gap * k) / 2, hl = half * k;
  const p = new Part(s, f.c, o);
  p.stroke(dOf([a, f.at(-g)]) + dOf([f.at(g), b]).replace('M', ' M'), width);
  p.stroke(dOf([f.at(-g, -hl), f.at(-g, hl)]), width * 1.25);
  p.stroke(dOf([f.at(g, -hl), f.at(g, hl)]), width * 1.25);
  return p;
}

/** Inductor: four loops along the segment. */
export function inductor(s, a, b, { len = 64, k = 1, width = WIDTH * k, ...o } = {}) {
  const f = frame(a, b);
  const half = Math.min((len * k) / 2, f.L / 2);
  const loops = 4;
  const seg = (2 * half) / loops;
  const p = new Part(s, f.c, o);
  const [sx, sy] = f.at(-half);
  let d = `${dOf([a, [sx, sy]])}`;
  for (let i = 1; i <= loops; i++) {
    const [x, y] = f.at(-half + i * seg);
    d += ` A${(seg / 2).toFixed(2)} ${(seg / 2).toFixed(2)} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  d += ` L${b[0]} ${b[1]}`;
  p.stroke(d, width);
  return p;
}

/** Switch: contacts at ±len/2 around the middle; the blade swings open by 30° toward side o.side (1 | -1). */
class SwitchMob extends Part {
  constructor(s, a, b, { closed = false, len = 56, side = -1, k = 1, width = WIDTH * k, ...o } = {}) {
    const f = frame(a, b);
    super(s, f.c, o);
    const half = Math.min((len * k) / 2, f.L / 2);
    this.f = f;
    this.half = half;
    this.side = side;
    this.stroke(dOf([a, f.at(-half)]) + dOf([f.at(half), b]).replace('M', ' M'), width);
    for (const t of [-half, half]) {
      const [x, y] = f.at(t);
      this.node.append(svg('circle', { cx: x, cy: y, r: 5.5 * k, fill: 'currentColor', stroke: 'none' }));
    }
    this.blade = paint(svg('line'), { width });
    this.node.append(this.blade);
    this.angle = closed ? 0 : 1;
    this.place();
  }
  get closed() {
    return this.angle < 0.5;
  }
  place() {
    const th = (this.angle * 30 * Math.PI) / 180;
    const L = 2 * this.half;
    const [x0, y0] = this.f.at(-this.half);
    const { u, n } = this.f;
    const dx = Math.cos(th) * L, dy = Math.sin(th) * L * this.side;
    this.blade.setAttribute('x1', x0);
    this.blade.setAttribute('y1', y0);
    this.blade.setAttribute('x2', x0 + u[0] * dx + n[0] * dy);
    this.blade.setAttribute('y2', y0 + u[1] * dx + n[1] * dy);
  }
  setClosed(closed) {
    this.angle = closed ? 0 : 1;
    this.place();
    return this;
  }
  swing(to, { duration = 450, delay = 0 } = {}) {
    let from = null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (from = this.angle),
      update: (t) => {
        from ??= this.angle;
        this.angle = lerp(from, to, t);
        this.place();
      },
    });
  }
  close(opts) {
    return this.swing(0, opts);
  }
  open(opts) {
    return this.swing(1, opts);
  }
}
export const switchPart = (s, a, b, o) => new SwitchMob(s, a, b, o);

/** Light bulb: glass circle at the middle of a → b with a filament and a yellow halo whose size and strength follow the glow. */
class BulbMob extends Part {
  constructor(s, a, b, { r = 22, glow = 0, k = 1, width = WIDTH * k, ...o } = {}) {
    const f = frame(a, b);
    super(s, f.c, o);
    const R = r * k;
    this.R = R;
    const [cx, cy] = f.c;
    this.halo = svg('circle', { cx, cy, r: R, stroke: 'none' });
    this.halo.style.fill = C.yellow;
    this.node.append(this.halo);
    this.stroke(dOf([a, f.at(-R)]) + dOf([f.at(R), b]).replace('M', ' M'), width);
    this.glass = paint(svg('circle', { cx, cy, r: R }), { width });
    this.glass.style.fill = C.yellow;
    this.node.append(this.glass);
    this.stroke(`M${cx - R * 0.5} ${cy + R * 0.35} l${R * 0.2} ${-R * 0.7} l${R * 0.3} ${R * 0.5} l${R * 0.3} ${-R * 0.5} l${R * 0.2} ${R * 0.7}`, Math.max(2, width * 0.7));
    this.setGlow(glow);
  }
  setGlow(g) {
    this.level = Math.max(0, Math.min(1, g));
    const v = this.level;
    this.halo.setAttribute('r', this.R * (1 + 1.3 * v));
    this.halo.setAttribute('fill-opacity', v > 0.001 ? (0.18 + 0.5 * v).toFixed(3) : '0');
    this.glass.setAttribute('fill-opacity', (0.08 + 0.72 * v).toFixed(3));
    return this;
  }
  glow(level, { duration = 700, delay = 0 } = {}) {
    let from = null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (from = this.level),
      update: (t) => this.setGlow(lerp(from ?? this.level, level, t)),
    });
  }
}
export const bulb = (s, a, b, o) => new BulbMob(s, a, b, o);

/** Meter: a circle with a TeX letter (A ammeter, V voltmeter) on the segment's middle. */
class MeterMob extends Part {
  constructor(s, a, b, letter, { r, size, k = 1, width = WIDTH * k, ...o } = {}) {
    const f = frame(a, b);
    super(s, f.c, o);
    size ??= 30 * k;
    const R = r ?? Math.max(24 * k, size * 0.8);
    this.R = R;
    this.stroke(dOf([a, f.at(-R)]) + dOf([f.at(R), b]).replace('M', ' M'), width);
    this.node.append(paint(svg('circle', { cx: f.c[0], cy: f.c[1], r: R }), { width }));
    this.letter = s.tex(`\\text{${letter}}`, { size, color: o.color ?? C.ink });
    this.attach(this.letter, f.c[0], f.c[1]);
  }
}
export const meter = (s, a, b, letter, o) => new MeterMob(s, a, b, letter, o);

/** Junction dot. */
export const node = (s, [x, y], { r = 7, ...o } = {}) => s.dot(x, y, { r, ...o });

const DIRS = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
const SIDES = { above: [0, -1], below: [0, 1], left: [-1, 0], right: [1, 0], center: [0, 0] };
const ANCHOR = { above: [0.5, 1], below: [0.5, 0], left: [1, 0.5], right: [0, 0.5], center: [0.5, 0.5] };

/** Tex beside a point. */
export function label(s, tex, [x, y], { side = 'center', size = 32, color = C.ink, visible = true, gap = 0, ...o } = {}) {
  const [dx, dy] = SIDES[side];
  return s.tex(tex, { x: x + dx * gap, y: y + dy * gap, size, color, anchor: ANCHOR[side], visible, ...o });
}

/** Teal current arrow centered at a point, with an optional teal TeX label attached (it fades with the arrow). */
export function currentArrow(s, [x, y], dir, { len = 48, width = 4, label: tex, side, size = 32, gap = 10, color = C.teal, ...o } = {}) {
  const [ux, uy] = Array.isArray(dir) ? dir.map((v) => v / Math.hypot(...dir)) : DIRS[dir];
  const ar = s.arrow(x - (ux * len) / 2, y - (uy * len) / 2, x + (ux * len) / 2, y + (uy * len) / 2, { color, width, head: 16, ...o });
  ar.label = null;
  if (tex) {
    const sd = side ?? (Math.abs(ux) >= Math.abs(uy) ? 'above' : 'left');
    const [dx, dy] = SIDES[sd];
    const off = (sd === 'above' || sd === 'below' ? 8 : 4) + gap;
    ar.label = s.tex(tex, { size, color, anchor: ANCHOR[sd] });
    ar.attach(ar.label, x + dx * off, y + dy * off);
  }
  return ar;
}

/** The direction you walk a loop: a 270° arc around (cx, cy) with an arrowhead (clockwise on screen unless o.ccw). */
export function loopArrow(s, [cx, cy], r, { ccw = false, color = C.yellow, width = 3.5, ...o } = {}) {
  const deg = Math.PI / 180;
  const a0 = ccw ? -20 : 200;
  const a1 = ccw ? -290 : 470;
  const pt = (a) => [cx + r * Math.cos(a * deg), cy + r * Math.sin(a * deg)];
  const [x0, y0] = pt(a0);
  const [x1, y1] = pt(a1);
  const p = new Part(s, [cx, cy], { color, ...o });
  p.stroke(`M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 1 ${ccw ? 0 : 1} ${x1.toFixed(2)} ${y1.toFixed(2)}`, width);
  const sgn = ccw ? -1 : 1;
  const t = [-Math.sin(a1 * deg) * sgn, Math.cos(a1 * deg) * sgn];
  const hl = 14, hw = 7;
  const tip = [x1 + t[0] * hl * 0.6, y1 + t[1] * hl * 0.6];
  const base = [x1 - t[0] * hl * 0.4, y1 - t[1] * hl * 0.4];
  const head = svg('polygon', {
    points: `${tip[0]},${tip[1]} ${base[0] - t[1] * hw},${base[1] + t[0] * hw} ${base[0] + t[1] * hw},${base[1] - t[0] * hw}`,
    fill: 'currentColor',
    stroke: 'none',
  });
  p.node.append(head);
  return p;
}

/** Teal dots spaced evenly along a polyline; `run` slides them (speed px/s, negative = backwards). */
class FlowMob extends Part {
  constructor(s, pts, { gap = 34, r = 5, color = C.teal, phase = 0, ...o } = {}) {
    super(s, pts[0], { color, ...o });
    this.segs = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i];
      const len = Math.hypot(bx - ax, by - ay);
      this.segs.push({ ax, ay, bx, by, len, start: total });
      total += len;
    }
    this.total = total;
    const count = Math.max(1, Math.round(total / gap));
    this.gap = total / count;
    this.dots = Array.from({ length: count }, () => {
      const d = svg('circle', { r, fill: 'currentColor', stroke: 'none' });
      this.node.append(d);
      return d;
    });
    this.setPhase(phase);
  }
  pointAt(dist) {
    let q = this.segs[0];
    for (const sg of this.segs) if (dist >= sg.start) q = sg;
    const k = q.len ? (dist - q.start) / q.len : 0;
    return [q.ax + (q.bx - q.ax) * k, q.ay + (q.by - q.ay) * k];
  }
  setPhase(phase) {
    this.phase = phase;
    const T = this.total;
    this.dots.forEach((d, i) => {
      const at = ((((phase + i * this.gap) % T) + T) % T);
      const [x, y] = this.pointAt(at);
      d.setAttribute('cx', x.toFixed(2));
      d.setAttribute('cy', y.toFixed(2));
    });
    return this;
  }
  /** Slides the dots at `speed` px/s for `duration` ms (linear). */
  run(speed, duration = 3000, { delay = 0 } = {}) {
    let from = null;
    return this.clock.tween({
      duration,
      delay,
      ease: ease.linear,
      start: () => (from = this.phase),
      update: (t) => this.setPhase((from ?? this.phase) + (speed * duration * t) / 1000),
    });
  }
}
export const flow = (s, pts, o) => new FlowMob(s, pts, o);

// ---------- layouts ----------

const MAKERS = {
  R: resistor,
  bulb,
  bat: battery,
  C: capacitor,
  L: inductor,
  switch: switchPart,
  A: (s, a, b, o) => meter(s, a, b, 'A', o),
  V: (s, a, b, o) => meter(s, a, b, 'V', o),
  wire: (s, a, b, { k = 1, ...o }) => wire(s, [a, b], { width: WIDTH * k, ...o }),
};
/** Half-width of each symbol across its segment (labels sit just beyond it). */
const EXTENT = { R: 12, bulb: 22, bat: 26, C: 26, L: 14, switch: 18, A: 24, V: 24, wire: 0 };

/** A rectangular network from columns and rails; see the header. */
export function circuit(s, { xs, top, bottom, cols = [], rails = [], floor = [], nodes = 'auto', k = 1, labelSize = 32, color = C.ink, visible = true }) {
  const parts = {};
  const labels = {};
  const wires = {};
  const slots = {};
  const order = [];
  const mk = { color, visible, k };

  /** Places the elements of one straight run a → b; `where` = 'col' | 'top' | 'bot'. */
  const place = (els, a, b, where, key) => {
    if (!els?.length) {
      wires[key] = wire(s, [a, b], { width: WIDTH * k, color, visible });
      order.push(wires[key]);
      return;
    }
    const m = els.length;
    els.forEach((el, j) => {
      const p = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      const sa = p(j / m), sb = p((j + 1) / m);
      const f = frame(sa, sb);
      const defSide = where === 'col' ? 'right' : where === 'top' ? 'above' : 'below';
      const side = el.side ?? defSide;
      const sv = SIDES[side];
      const sideSign = sv[0] * f.n[0] + sv[1] * f.n[1] >= 0 ? 1 : -1;
      const { id, kind, label: tex, side: _side, plus, ...opts } = el;
      if (kind === 'bat') {
        opts.plus = where === 'col' ? (plus === 'bottom' ? 'a' : 'b') : plus === 'left' ? 'a' : 'b';
        opts.sign ??= -sideSign;
      }
      const mob = MAKERS[kind](s, sa, sb, { ...mk, ...opts });
      parts[id] = mob;
      slots[id] = { a: sa, b: sb, c: f.c, n: f.n };
      order.push(mob);
      if (tex) {
        const off = (EXTENT[kind] ?? 12) * k + 12;
        labels[id] = label(s, tex, [f.c[0] + sv[0] * off, f.c[1] + sv[1] * off], { side, size: labelSize, color, visible });
      }
    });
  };

  // columns run bottom → top, so an element's b end is its upper end (battery + up by default)
  xs.forEach((x, i) => place(cols[i], [x, bottom], [x, top], 'col', `col${i}`));
  for (let i = 0; i + 1 < xs.length; i++) {
    place(rails[i], [xs[i], top], [xs[i + 1], top], 'top', `top${i}`);
    place(floor[i], [xs[i], bottom], [xs[i + 1], bottom], 'bot', `bot${i}`);
  }
  const dots = [];
  const spots = nodes === 'auto' ? xs.slice(1, -1).flatMap((x) => [[x, top], [x, bottom]]) : nodes || [];
  for (const pt of spots) dots.push(node(s, pt, { color, visible, r: 7 * k }));

  const c = {
    parts,
    labels,
    wires,
    nodes: dots,
    xs,
    top,
    bottom,
    slot: (id) => slots[id],
    column: (i) => [[xs[i], top], [xs[i], bottom]],
    rect: (i, j) => [[xs[i], bottom], [xs[i], top], [xs[j], top], [xs[j], bottom], [xs[i], bottom]],
    mobs: () => [...order, ...dots, ...Object.values(labels)],
    draw({ duration = 1000 } = {}) {
      return s.all(
        order.map((m) => m.draw({ duration })),
        dots.map((d) => d.draw({ delay: duration * 0.8 })),
        Object.values(labels).map((t) => t.fadeIn({ shift: [0, 0], delay: duration * 0.6 })),
      );
    },
    fadeIn: (opts) => s.all(c.mobs().map((m) => m.fadeIn({ shift: [0, 0], ...opts }))),
    fadeOut: (opts) => s.all(c.mobs().map((m) => m.fadeOut(opts))),
    show: () => c.mobs().forEach((m) => m.show()),
    hide: () => c.mobs().forEach((m) => m.hide()),
  };
  return c;
}

const spread = (left, right, n) => Array.from({ length: n }, (_, i) => left + ((right - left) * i) / Math.max(1, n - 1));

/** Source on the left column, `items` along the top rail, a plain wire down the right. */
export function seriesCircuit(s, { left, right, source, items = [], ...rest }) {
  return circuit(s, { xs: [left, right], cols: [[source], []], rails: [items], ...rest });
}

/** Source on the left, one column per branch, optional elements `first` on the top rail before the first branch. */
export function parallelCircuit(s, { left, right, source, branches, first = [], xs, ...rest }) {
  return circuit(s, { xs: xs ?? spread(left, right, branches.length + 1), cols: [[source], ...branches], rails: [first], ...rest });
}

/** Three columns and the two top rails between them (Kirchhoff's two-loop circuits). */
export function twoLoopCircuit(s, { left, right, xs, ...rest }) {
  return circuit(s, { xs: xs ?? spread(left, right, 3), ...rest });
}
