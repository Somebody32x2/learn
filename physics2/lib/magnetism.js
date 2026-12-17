/**
 * Magnetism stage helpers for physics2 (magnetic-force, magnetic-sources, induction, inductance).
 * Built from lectern primitives (s.svgMob, s.arrow, s.path, s.tex, s.group), so everything fades, draws and moves on
 * the stage clock. Motion is a pure function of one parameter that clock tweens advance, so seeking and instant
 * replays land exactly. Stage coordinates (x right, y down). 3-vectors use the model's screen convention
 * (model/magnetism.js): [x right, y DOWN, z INTO the page]; out of the page is −z.
 * Colors (physics2 legend): B purple, v green, F ink (thick), I teal, positive charge red, negative blue.
 * Every factory takes `visible` (default false: build hidden in scene(), reveal in a step).
 *
 *   bField(s, { x, y, w, h, dir: 'in'|'out', step = 60, r = 10, opacity = 0.55 })
 *       → Mob: a grid of ⊗ (into) / ⊙ (out of the page) symbols filling the box; .setDir(dir) now, .swapDir(dir) anim
 *   perpMark(s, x, y, dir, { r = 14, color = C.purple, width = 3, fill = true })
 *       → Mob centred on (x, y) (scales about its centre): ⊗ for 'in', ⊙ for 'out'; .setDir(dir), .place(x, y)
 *   bLines(s, { x, y, w, h, n = 4, dir: 'right'|'left'|'up'|'down', label = '\\vec B', size = 34 })
 *       → Group of parallel purple arrows (B in the page) + its label; .draw() grows them, .arrows, .label
 *   charge(s, x, y, sign, { r = 22 }) → Charge (one mob): red + / blue − ball; .place(x, y), .setSign(sign) anim,
 *       .pop() anim, moveTo/fadeIn/fadeOut as any mob
 *   vec(s, x1, y1, x2, y2, { color = C.ink, width = 5, label, size = 32, gap = 10 })
 *       → ArrowMob with a TeX label past its tip; .point(x1, y1, x2, y2) now, .pointTo(x1, y1, x2, y2, { duration }) anim
 *   mover(s, pts, { sign = 1, B = [0, 0, 1], inField, r = 16, vLen = 80, fLen = 70, force = true, trail = true,
 *                   vLabel = '\\vec v', fLabel = '\\vec F' })
 *       → Mover: a charge riding the polyline pts (arclength u ∈ [0, 1]) with v (green, along the path) and
 *         F = q v × B (ink, only where inField(x, y)); .at(u) now, .go(u, { duration }) anim (linear),
 *         .draw() reveals it, .fadeIn/.fadeOut, .trail (green path traced up to u), .pos()
 *   circlePts(cx, cy, r, { from = 0, turns = 1, ccw = true, n = 160 }) → [[x, y]] around a circle; `from` is a screen
 *       angle (rad, counterclockwise from +x), ccw = counterclockwise on screen
 *   helixPts(x0, x1, cy, R, pitch, { phase = 0, n = 600 }) → { pts, front, back }: side view of a helix about the line
 *       y = cy (axis along +x, the field direction); front / back are SVG path strings of its near / far halves
 *   wire(s, x1, y1, x2, y2, { I = 1, width = 7, label = 'I', side = 1, arrowAt = 0.5, arrowLen = 90, dots = true })
 *       → Wire: ink conductor, teal current arrow beside it (pointing x1 → x2 when I > 0), teal charge dots;
 *         .setCurrent(I) anim (the arrow turns round), .flow(ms) anim (dots drift with I), .draw(), .fadeIn, .fadeOut
 *   triad(s, x, y, { v, B, q = 1, len = 120 }) → Triad: v (green), B (purple) and F = q v × B (ink) from one point;
 *       a vector out of / into the page is a ⊙ / ⊗ at the point; .v .B .F, .draw(), .fadeOut()
 *   motorLoop(s, cx, cy, { R = 110, phi = 0.35, fLen = 70, normal = true })
 *       → MotorLoop: a current loop seen end-on in a field pointing right (+x), with a commutator: the side on the
 *         right carries current out of the page and is pushed up, so it turns counterclockwise;
 *         .set(phi) now, .turnTo(phi, o) anim, .spin(dphi, o) anim, .draw(), .fadeOut(), .phi, .ends()
 *   dirName([x, y, z], eps) → 'up'|'down'|'left'|'right'|'in'|'out'|'zero'; DIR_WORDS: those names as words
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { svg } from '../../lectern/src/core/dom.js';
import { lerp, ease } from '../../lectern/src/core/tween.js';
import { lorentz } from '../model/magnetism.js';

// ---------- small pieces ----------

const stroke = (node, width, color = 'currentColor') => {
  node.setAttribute('stroke', color);
  node.setAttribute('stroke-width', width);
  node.setAttribute('stroke-linecap', 'round');
  node.setAttribute('fill', 'none');
  return node;
};

/** ⊗ / ⊙ drawn into g around (x, y). */
function perpInto(g, x, y, dir, { r, width, fill }) {
  const ring = stroke(svg('circle', { cx: x, cy: y, r }), width);
  if (fill) ring.style.fill = fill;
  const k = r * 0.55;
  const cross = svg('g', {}, stroke(svg('line', { x1: x - k, y1: y - k, x2: x + k, y2: y + k }), width), stroke(svg('line', { x1: x - k, y1: y + k, x2: x + k, y2: y - k }), width));
  const dot = svg('circle', { cx: x, cy: y, r: Math.max(2.5, r * 0.3) });
  dot.style.fill = 'currentColor';
  g.append(ring, cross, dot);
  const set = (d) => {
    cross.style.display = d === 'in' ? '' : 'none';
    dot.style.display = d === 'in' ? 'none' : '';
  };
  set(dir);
  return set;
}

/** One <g> as a mob on the back layer; its drawing is in absolute coordinates unless placed (x, y). */
function gMob(s, g, color, { x = 0, y = 0, visible = false, layer = 'back' } = {}) {
  g.style.color = color;
  return s.svgMob(g, { x, y, visible, layer });
}

export const DIR_WORDS = { up: 'up', down: 'down', left: 'left', right: 'right', in: 'into the page', out: 'out of the page', zero: 'zero' };

/** Dominant direction of a screen-convention 3-vector [x, y (down), z (into the page)]. */
export function dirName([x, y, z], eps = 1e-9) {
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const az = Math.abs(z);
  if (Math.max(ax, ay, az) < eps) return 'zero';
  if (az >= ax && az >= ay) return z > 0 ? 'in' : 'out';
  if (ax >= ay) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
}

// ---------- fields ----------

export function bField(s, { x, y, w, h, dir = 'in', step = 60, r = 10, width = 2.5, opacity = 0.55, color = C.purple, visible = false } = {}) {
  const g = svg('g');
  const inner = svg('g', { opacity });
  g.append(inner);
  const setters = [];
  for (let px = x + step / 2; px < x + w; px += step) for (let py = y + step / 2; py < y + h; py += step) setters.push(perpInto(inner, px, py, dir, { r, width }));
  const m = gMob(s, g, color, { visible });
  m.dir = dir;
  m.setDir = (d) => {
    m.dir = d;
    setters.forEach((f) => f(d));
    return m;
  };
  m.swapDir = async (d, { duration = 600 } = {}) => {
    await m.animate({ opacity: 0 }, { duration: duration / 2, ease: ease.out });
    m.setDir(d);
    await m.animate({ opacity: 1 }, { duration: duration / 2, ease: ease.out });
  };
  return m;
}

export function perpMark(s, x, y, dir, { r = 14, color = C.purple, width = 3, fill = true, visible = false } = {}) {
  const g = svg('g');
  const set = perpInto(g, 0, 0, dir, { r, width, fill: fill ? FILL.ink : null });
  const m = gMob(s, g, color, { x, y, visible });
  m.dir = dir;
  m.setDir = (d) => {
    m.dir = d;
    set(d);
    return m;
  };
  m.place = (px, py) => m.set({ x: px, y: py });
  return m;
}

const UNIT = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };

export function bLines(s, { x, y, w, h, n = 4, dir = 'right', label = '\\vec B', size = 34, width = 3, color = C.purple, visible = false } = {}) {
  const [ux, uy] = UNIT[dir];
  const arrows = [];
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    if (ux) {
      const py = y + f * h;
      arrows.push(s.arrow(ux > 0 ? x : x + w, py, ux > 0 ? x + w : x, py, { color, width, head: 16, visible }));
    } else {
      const px = x + f * w;
      arrows.push(s.arrow(px, uy > 0 ? y : y + h, px, uy > 0 ? y + h : y, { color, width, head: 16, visible }));
    }
  }
  const mobs = [...arrows];
  let lab = null;
  if (label) {
    const [lx, ly] = ux ? [ux > 0 ? x + w - 16 : x + 16, y - 6] : [x + w + 10, uy > 0 ? y + h - 16 : y + 16];
    lab = s.tex(label, { x: lx, y: ly, size, color, anchor: ux ? [0.5, 1] : [0, 0.5], visible });
    mobs.push(lab);
  }
  const grp = s.group(mobs);
  grp.arrows = arrows;
  grp.label = lab;
  grp.draw = (o = {}) => Promise.all([...arrows.map((a, i) => a.draw({ duration: 700, ...o, delay: (o.delay ?? 0) + i * 80 })), lab?.fadeIn({ shift: [0, 0], delay: 300 })]);
  return grp;
}

// ---------- charges and vectors ----------

export function charge(s, x, y, sign, { r = 22, width = 3, visible = false } = {}) {
  const g = svg('g');
  const ring = stroke(svg('circle', { cx: 0, cy: 0, r }), width);
  const k = r * 0.5;
  const minus = stroke(svg('line', { x1: -k, y1: 0, x2: k, y2: 0 }), Math.max(3, r * 0.16));
  const bar = stroke(svg('line', { x1: 0, y1: -k, x2: 0, y2: k }), Math.max(3, r * 0.16));
  g.append(ring, minus, bar);
  const m = gMob(s, g, C.ink, { x, y, visible });
  const paintSign = (q) => {
    m.sign = q;
    const pos = q > 0;
    g.style.color = pos ? C.red : C.blue;
    ring.style.fill = pos ? FILL.red : FILL.blue;
    bar.style.display = pos ? '' : 'none';
  };
  paintSign(sign);
  m.place = (px, py) => m.set({ x: px, y: py });
  m.setSign = async (q, { duration = 500 } = {}) => {
    await m.animate({ scale: 0.6, opacity: 0.2 }, { duration: duration / 2, ease: ease.out });
    paintSign(q);
    await m.animate({ scale: 1, opacity: 1 }, { duration: duration / 2, ease: ease.out });
  };
  m.pop = ({ duration = 450, delay = 0 } = {}) => {
    m.set({ opacity: 0, scale: 1.6 });
    return m.animate({ opacity: 1, scale: 1 }, { duration, delay, ease: ease.out });
  };
  return m;
}

export function vec(s, x1, y1, x2, y2, { color = C.ink, width = 5, head, label, size = 32, gap = 10, visible = false } = {}) {
  const a = s.arrow(x1, y1, x2, y2, { color, width, head, visible });
  let entry = null;
  if (label) entry = a.attach(s.tex(label, { size, color, x: x2, y: y2 }), x2, y2);
  a.point = (p1, q1, p2, q2) => {
    if (entry) {
      const L = Math.hypot(p2 - p1, q2 - q1);
      const ux = L ? (p2 - p1) / L : 1;
      const uy = L ? (q2 - q1) / L : 0;
      const k = gap + size * 0.5;
      entry.x = p2 + ux * k;
      entry.y = q2 + uy * k;
      entry.alpha = L < 2 ? 0 : 1;
    }
    a.setEndsNow(p1, q1, p2, q2);
    return a;
  };
  a.pointTo = (p1, q1, p2, q2, { duration = 700, delay = 0 } = {}) => {
    let from = null;
    return s.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (from = a.ends.slice()),
      update: (t) => {
        from ??= a.ends.slice();
        const to = [p1, q1, p2, q2];
        a.point(...from.map((v, i) => lerp(v, to[i], t)));
      },
    });
  };
  a.point(x1, y1, x2, y2);
  return a;
}

// ---------- paths and a charge that rides them ----------

export function circlePts(cx, cy, r, { from = 0, turns = 1, ccw = true, n = 160 } = {}) {
  const pts = [];
  const sgn = ccw ? 1 : -1;
  const m = Math.max(8, Math.round(n * turns));
  for (let i = 0; i <= m; i++) {
    const a = from + (sgn * 2 * Math.PI * turns * i) / m;
    pts.push([cx + r * Math.cos(a), cy - r * Math.sin(a)]);
  }
  return pts;
}

export function helixPts(x0, x1, cy, R, pitch, { phase = 0, n = 600 } = {}) {
  const pts = [];
  let front = '';
  let back = '';
  let prevBack = null;
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n);
    const ph = phase + (2 * Math.PI * (x - x0)) / pitch;
    const p = [x, cy - R * Math.sin(ph)];
    const isBack = Math.cos(ph) > 0; // cos > 0: the far half, behind the axis
    pts.push(p);
    const cmd = prevBack === isBack ? 'L' : 'M';
    if (isBack) back += `${cmd}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    else front += `${cmd}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    prevBack = isBack;
  }
  return { pts, front, back };
}

const pathD = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');

export function mover(s, pts, { sign = 1, B = [0, 0, 1], inField = () => true, r = 16, vLen = 80, fLen = 70, force = true, trail = true, vLabel = '\\vec v', fLabel = '\\vec F', size = 30, visible = false } = {}) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum.at(-1) || 1;
  const tr = trail ? s.path('M0 0', { color: C.green, width: 3, visible }) : null;
  tr?.el.setAttribute('stroke-opacity', '0.5');
  const v = vec(s, 0, 0, 1, 0, { color: C.green, width: 4, label: vLabel, size, visible });
  const F = force ? vec(s, 0, 0, 1, 0, { color: C.ink, width: 5, label: fLabel, size, visible }) : null;
  const q = charge(s, pts[0][0], pts[0][1], sign, { r, visible });
  const mobs = [tr, v, F, q].filter(Boolean);
  const o = { q, v, F, trail: tr, u: 0, pts, sign };
  o.pos = () => [q.x, q.y];
  o.at = (u) => {
    o.u = Math.max(0, Math.min(1, u));
    const d = o.u * total;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const t = (d - cum[i - 1]) / seg;
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const x = lerp(ax, bx, t);
    const y = lerp(ay, by, t);
    const L = Math.hypot(bx - ax, by - ay) || 1;
    const tx = (bx - ax) / L;
    const ty = (by - ay) / L;
    q.place(x, y);
    v.point(x + tx * (r + 4), y + ty * (r + 4), x + tx * (r + vLen), y + ty * (r + vLen));
    if (F) {
      const f = inField(x, y) ? lorentz(sign, [tx, ty, 0], B) : [0, 0, 0];
      const m = Math.hypot(f[0], f[1]);
      if (m < 1e-6) F.point(x, y, x, y);
      else F.point(x + (f[0] / m) * (r + 4), y + (f[1] / m) * (r + 4), x + (f[0] / m) * (r + 4 + fLen * m), y + (f[1] / m) * (r + 4 + fLen * m));
    }
    tr?.setPath(pathD([...pts.slice(0, i), [x, y]]));
    return o;
  };
  o.go = (u1, { duration = 2000, delay = 0 } = {}) => {
    let u0 = null;
    return s.clock.tween({
      duration,
      delay,
      ease: ease.linear,
      start: () => (u0 = o.u),
      update: (t) => {
        u0 ??= o.u;
        o.at(lerp(u0, u1, t));
      },
    });
  };
  o.draw = () => Promise.all([q.pop(), v.draw({ duration: 500 }), F?.draw({ duration: 500 }), tr?.fadeIn({ shift: [0, 0] })]);
  o.fadeIn = (opts) => Promise.all(mobs.map((m) => m.fadeIn({ shift: [0, 0], ...opts })));
  o.fadeOut = (opts) => Promise.all(mobs.map((m) => m.fadeOut(opts)));
  o.set = (props) => (mobs.forEach((m) => m.set(props)), o);
  o.at(0);
  return o;
}

// ---------- currents ----------

export function wire(s, x1, y1, x2, y2, { I = 1, width = 7, color = C.ink, label = 'I', size = 32, side = 1, arrowAt = 0.5, arrowLen = 90, dots = true, gap = 40, visible = false } = {}) {
  const L = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const nx = -uy * side;
  const ny = ux * side;
  const line = s.line(x1, y1, x2, y2, { color, width, visible });
  const mx = lerp(x1, x2, arrowAt) + nx * 28;
  const my = lerp(y1, y2, arrowAt) + ny * 28;
  const half = arrowLen / 2;
  const ends = (i) => [mx - ux * half * Math.sign(i || 1), my - uy * half * Math.sign(i || 1), mx + ux * half * Math.sign(i || 1), my + uy * half * Math.sign(i || 1)];
  const arrow = s.arrow(...ends(I), { color: C.teal, width: 4, visible });
  const lab = label ? s.tex(label, { x: mx + nx * (size * 0.7), y: my + ny * (size * 0.7), size, color: C.teal, visible }) : null;
  let dotsMob = null;
  const circles = [];
  if (dots) {
    const g = svg('g');
    for (let d = 0; d < L; d += gap) {
      const c = svg('circle', { r: 4.5 });
      c.style.fill = 'currentColor';
      circles.push(c);
      g.append(c);
    }
    dotsMob = gMob(s, g, C.teal, { visible });
  }
  const o = { line, arrow, label: lab, dots: dotsMob, I, phase: 0 };
  const place = () => {
    circles.forEach((c, k) => {
      const d = (((k * gap + o.phase) % L) + L) % L;
      c.setAttribute('cx', (x1 + ux * d).toFixed(1));
      c.setAttribute('cy', (y1 + uy * d).toFixed(1));
    });
  };
  place();
  const mobs = [line, arrow, lab, dotsMob].filter(Boolean);
  o.draw = () => Promise.all([line.draw({ duration: 700 }), arrow.draw({ duration: 600, delay: 400 }), lab?.fadeIn({ shift: [0, 0], delay: 600 }), dotsMob?.fadeIn({ shift: [0, 0], delay: 500 })]);
  o.fadeIn = (opts) => Promise.all(mobs.map((m) => m.fadeIn({ shift: [0, 0], ...opts })));
  o.fadeOut = (opts) => Promise.all(mobs.map((m) => m.fadeOut(opts)));
  o.setCurrent = (I2, opts = {}) => {
    o.I = I2;
    return arrow.setEnds(...ends(I2), { duration: 700, ...opts });
  };
  /** Dots drift along the wire, `speed` px/s per unit current, in the current's direction. */
  o.flow = (ms = 2000, { speed = 60 } = {}) => {
    let p0 = null;
    const dist = (Math.sign(o.I) * speed * ms) / 1000;
    return s.clock.tween({
      duration: ms,
      ease: ease.linear,
      start: () => (p0 = o.phase),
      update: (t) => {
        p0 ??= o.phase;
        o.phase = p0 + dist * t;
        place();
      },
    });
  };
  return o;
}

// ---------- the right-hand-rule triad ----------

export function triad(s, x, y, { v, B, q = 1, len = 120, size = 32, visible = false } = {}) {
  const F = lorentz(q, v, B);
  const make = (u, color, label, width) => {
    const ip = Math.hypot(u[0], u[1]);
    const k = len / Math.hypot(...u);
    if (ip > 1e-6) return vec(s, x, y, x + u[0] * k, y + u[1] * k, { color, width, label, size, visible });
    if (Math.abs(u[2]) < 1e-6) return null;
    const mark = perpMark(s, x, y, u[2] > 0 ? 'in' : 'out', { r: 18, color, visible });
    const lab = s.tex(label, { x: x - 38, y: y - 38, size, color, visible });
    return {
      mark,
      lab,
      draw: () => Promise.all([mark.fadeIn({ shift: [0, 0] }), lab.fadeIn({ shift: [0, 0] })]),
      fadeOut: (opts) => Promise.all([mark.fadeOut(opts), lab.fadeOut(opts)]),
    };
  };
  const o = { v: make(v, C.green, '\\vec v', 4), B: make(B, C.purple, '\\vec B', 4), F: make(F, C.ink, '\\vec F', 6), force: F };
  const parts = [o.v, o.B, o.F].filter(Boolean);
  o.draw = async () => {
    for (const p of parts) await p.draw({ duration: 600 });
  };
  o.fadeOut = (opts) => Promise.all(parts.map((p) => p.fadeOut(opts)));
  return o;
}

// ---------- a motor loop, end-on ----------

export function motorLoop(s, cx, cy, { R = 110, phi = 0.35, fLen = 70, normal = true, size = 32, visible = false } = {}) {
  const loop = s.line(0, 0, 1, 0, { color: C.ink, width: 6, visible });
  const axle = s.dot(cx, cy, { r: 6, color: C.muted, visible });
  const marks = [perpMark(s, 0, 0, 'out', { r: 16, color: C.teal, visible }), perpMark(s, 0, 0, 'in', { r: 16, color: C.teal, visible })];
  const forces = [vec(s, 0, 0, 1, 0, { color: C.ink, width: 5, label: '\\vec F', size, visible }), vec(s, 0, 0, 1, 0, { color: C.ink, width: 5, label: '\\vec F', size, visible })];
  const n = normal ? vec(s, cx, cy, cx, cy - 1, { color: C.muted, width: 3, label: '\\hat n', size, visible }) : null;
  const o = { loop, axle, marks, forces, normal: n, phi };
  o.ends = () => {
    const c = Math.cos(o.phi);
    const sn = Math.sin(o.phi);
    return [[cx + R * c, cy - R * sn], [cx - R * c, cy + R * sn]];
  };
  o.set = (p) => {
    o.phi = p;
    const E = o.ends();
    loop.setEndsNow(E[0][0], E[0][1], E[1][0], E[1][1]);
    // commutator: the end on the right carries current out of the page (pushed up), the left one into it (pushed down)
    const right = E[0][0] >= cx ? 0 : 1;
    E.forEach(([x, y], k) => {
      const out = k === right;
      marks[k].setDir(out ? 'out' : 'in').place(x, y);
      const f = lorentz(1, [0, 0, out ? -1 : 1], [1, 0, 0]);
      const dy = Math.sign(f[1]);
      forces[k].point(x, y + dy * 20, x, y + dy * (20 + fLen));
    });
    if (n) {
      // normal (right-hand rule for this current): (sin phi, cos phi) on screen, flipped with the commutator
      const c = Math.cos(o.phi);
      const sn = Math.sin(o.phi);
      const sgn = E[0][0] >= cx ? 1 : -1;
      n.point(cx, cy, cx + sgn * sn * R * 0.8, cy + sgn * c * R * 0.8);
    }
    return o;
  };
  o.turnTo = (p1, { duration = 1200, delay = 0, ease: e = ease.inOut } = {}) => {
    let p0 = null;
    return s.clock.tween({
      duration,
      delay,
      ease: e,
      start: () => (p0 = o.phi),
      update: (t) => {
        p0 ??= o.phi;
        o.set(lerp(p0, p1, t));
      },
    });
  };
  o.spin = (dphi, opts = {}) => o.turnTo(o.phi + dphi, { ease: ease.linear, ...opts });
  const mobs = [loop, axle, ...marks, ...forces, n].filter(Boolean);
  o.draw = async () => {
    await Promise.all([loop.draw({ duration: 600 }), axle.draw()]);
    await Promise.all(marks.map((m) => m.fadeIn({ shift: [0, 0] })));
    await Promise.all(forces.map((f) => f.draw({ duration: 600 })));
  };
  o.fadeIn = (opts) => Promise.all(mobs.map((m) => m.fadeIn({ shift: [0, 0], ...opts })));
  o.fadeOut = (opts) => Promise.all(mobs.map((m) => m.fadeOut(opts)));
  o.set(phi);
  return o;
}
