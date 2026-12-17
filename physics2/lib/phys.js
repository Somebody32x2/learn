/**
 * Electrostatics stage helpers for physics2 (charge, field, gauss, potential, capacitance, and any lecture that draws
 * point charges, field vectors, field lines, equipotentials, plates or Gaussian surfaces).
 * Built from lectern primitives (s.svgMob, s.arrow, s.circle, s.tex, s.group), so everything fades, draws and moves on
 * the stage clock and lands exactly under instant replays. Stage coordinates (x right, y DOWN), the same convention
 * as model/fields.js, so a charge list [{ x, y, q }] in stage units feeds pointField / chargeFieldLines / isolines
 * directly (k = 1 figure units: good for directions, shapes and ratios; SI numbers come from model/electric.js).
 * Colors (physics2 legend): positive charge red, negative blue, E orange, F ink (thick), v green, B purple, I teal,
 * equipotentials dashed muted. Every factory takes `visible` (default false: build hidden in scene(), reveal in a step).
 *
 * Charges
 *   chargeRadius(q, { base = 20, per = 6 }) → px: the drawn radius for a charge of size |q| (in units of q)
 *   chargeTex(q, unit = 'q') → TeX label '+q', '+3q', '-2q' ('-' renders as a minus sign); '0' for zero
 *   pointCharge(s, x, y, q, { r, label, labelAt = 'below'|'above'|'left'|'right'|'center', size = 32, width = 3,
 *                             layer = 'back', visible })
 *       → Mob (svg <g> centred on (x, y)): a soft red (q > 0) / blue (q < 0) / muted (0) disc with a + / − glyph,
 *         radius chargeRadius(q) unless `r` is given (then fixed). `label` (TeX, e.g. chargeTex(q)) follows the charge
 *         and its opacity. .q, .r, .label; .place(x, y) now; .setSign(q) anim (shrinks, repaints, grows back);
 *         .setCharge(q, { label, duration }) anim (radius, sign and label change together); .setLabel(tex) now;
 *         .pop() anim; moveTo / fadeIn / fadeOut as any mob
 *   pointCharges(s, list, opts) → [pointCharge] for [{ x, y, q, label? }] (label defaults to none; pass
 *       `labels: true` for chargeTex(q)); opts as pointCharge
 *
 * Vectors
 *   VEC: default styles per kind { F: ink width 6, E: orange 4, v: green 4, B: purple 4, I: teal 4, a: ink 4 }
 *   vector(s, x1, y1, x2, y2, { kind = 'F', color, width, label, size = 32, gap = 8, dash, head, layer, visible })
 *       → ArrowMob with a TeX label just past its tip (default the kind's '\\vec F' / '\\vec E' / …; `label: false`
 *         for none; hidden while the arrow is shorter than 4 px). .point(x1, y1, x2, y2) now, .pointTo(…, { duration,
 *         delay }) anim, .along(x, y, dx, dy) now (tail at (x, y)), .ends, .label; .draw() grows it from the tail
 *
 * Fields (charges = [{ x, y, q }] in stage units)
 *   fieldGrid(s, charges, { x = 40, y = 30, w = 880, h = 540, step = 60, len = 0.8·step, mode = 'length'|'fade',
 *                           ref, skip = 14, center = true, color = C.orange, width = 3, head = 11, visible })
 *       → Mob: E arrows on a grid (model pointField). 'length': length ∝ sqrt(|E|/ref) capped at len; 'fade': fixed
 *         length, opacity grows with |E|. `ref` (default: the 80th-percentile |E| of the first layout) is kept, so
 *         later layouts compare. Grid points within chargeRadius + skip of a charge are left out.
 *         .draw() anim grows every arrow; .setCharges(charges) now; .to(charges, { duration }) anim blends the arrows
 *   fieldLines(s, charges, { bounds = [40, 30, 920, 570], perUnit = 8, ds = 4, color = C.orange, width = 3,
 *                            arrows = true, head = 14, visible })
 *       → Mob: field lines (model chargeFieldLines: |q|·perUnit lines per charge, + to −), trimmed at each charge's
 *         drawn radius, with one arrowhead per line at its middle. .draw() anim traces them; .lines (point lists);
 *         .setCharges(charges) now
 *   equipotentials(s, charges, levels, { bounds = [40, 30, 920, 570], step = 6, color = C.muted, width = 2.5,
 *                                       dash = '9 7', maxJump = Infinity, visible })
 *       → Mob: dashed curves V = const of model pointPotential (Σ q/r, figure units). `levels`: numbers, or stage
 *         points [x, y] (the level through that point). .draw() anim; .levels; .curves (point lists per level)
 *   potentialAt(charges, x, y) → Σ q/r (the same figure units the levels use)
 *
 * Plates and surfaces
 *   plates(s, { cx = 480, cy = 300, gap = 320, len = 380, orient = 'vertical'|'horizontal', signs = 6, arrows = 5,
 *               thick = 12, label = '\\vec E', size = 34, inset = 14, visible })
 *       → Group of mobs: the + plate (red; left / top) and − plate (blue; right / bottom) with their signs, and
 *         uniform E arrows from + to − (orange). .pos, .neg, .field (Group of arrows, .field.arrows), .label,
 *         .posAt / .negAt (inner face coordinate: x for vertical plates, y for horizontal), .draw() anim
 *   gaussianSurface(s, { cx, cy, r } | { x, y, w, h }, { flux = null|'out'|'in'|(angle) → signed number, n = 8,
 *                        len = 56, color = C.blue, width = 3, dash = '10 8', fill = true, label, size = 30,
 *                        visible })
 *       → Group: a dashed circle (with cx, cy, r) or box (with x, y, w, h) and flux arrows along the outward
 *         normal (orange) across it: `flux(angle)` gives each arrow's signed length in units of len (angle is the
 *         screen direction of the normal, radians counter-clockwise from +x); 'out' = 1, 'in' = −1, null = none.
 *         n arrows round a circle; n per side of a box. .surface, .arrows, .label; .draw() anim;
 *         .setFlux(flux, { duration }) anim
 *
 * Markers
 *   distance(s, x1, y1, x2, y2, { label = 'r', size = 32, color = C.muted, tick = 12, side = 1, gap = 8,
 *                                 width = 2.5, visible })
 *       → Mob: a dimension line with end ticks and a TeX label beside its middle (side = 1: below a left-to-right
 *         line, −1: above). .setEnds(x1, y1, x2, y2, { duration }) anim, .setEndsNow(…), .setLabel(tex), .ends, .label
 *   follow(host, mob, place) → entry: keeps `mob` at place() → [x, y] whenever `host` renders, its shown opacity
 *       the host's × its own (so mob.fadeOut() sticks); removing the host removes it. The glue the labels above use.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { svg } from '../../lectern/src/core/dom.js';
import { lerp, ease } from '../../lectern/src/core/tween.js';
import { pointField, pointPotential, chargeFieldLines, isolines } from '../model/fields.js';

// ---------- small pieces ----------

const stroke = (node, width, color = 'currentColor') => {
  node.setAttribute('stroke', color);
  node.setAttribute('stroke-width', width);
  node.setAttribute('stroke-linecap', 'round');
  node.setAttribute('stroke-linejoin', 'round');
  node.setAttribute('fill', 'none');
  return node;
};
const setLine = (node, x1, y1, x2, y2) => {
  node.setAttribute('x1', x1);
  node.setAttribute('y1', y1);
  node.setAttribute('x2', x2);
  node.setAttribute('y2', y2);
};
const polyD = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
/** Head triangle of an arrow ending at (x2, y2) coming from direction (ux, uy). */
const headPts = (x2, y2, ux, uy, hl) => {
  const hw = hl * 0.5;
  const bx = x2 - ux * hl;
  const by = y2 - uy * hl;
  return `${x2},${y2} ${bx - uy * hw},${by + ux * hw} ${bx + uy * hw},${by - ux * hw}`;
};
/**
 * An svg mob for a <g> drawn in absolute stage coordinates (as shapes.js does): placed at (0, 0), so its x, y are an
 * offset, and scale / rotate (indicate, morphs) act about the drawing's center rather than the stage origin.
 */
const stageMob = (s, g, visible) => {
  const m = s.svgMob(g, { x: 0, y: 0, visible });
  m.render = function () {
    const { x, y, scale, rotate, opacity } = this.state;
    let t = `translate(${x} ${y})`;
    if (scale !== 1 || rotate !== 0) {
      const b = g.getBBox();
      const px = b.x + b.width / 2;
      const py = b.y + b.height / 2;
      t = `translate(${x + px} ${y + py}) rotate(${rotate}) scale(${scale}) translate(${-px} ${-py})`;
    }
    g.setAttribute('transform', t);
    g.style.opacity = opacity;
    g.style.visibility = opacity <= 0.001 ? 'hidden' : '';
  };
  return m;
};

export function follow(host, mob, place) {
  const entry = { factor: 1 };
  const own = mob.render;
  mob.render = function () {
    own.call(this);
    const o = this.state.opacity * entry.factor;
    this.node.style.opacity = o;
    this.node.style.visibility = o <= 0.001 ? 'hidden' : '';
  };
  const hostRender = host.render;
  host.render = function () {
    hostRender.call(this);
    entry.factor = this.state.opacity;
    const [x, y] = place();
    mob.set({ x, y });
  };
  const hostRemove = host.remove;
  host.remove = function () {
    hostRemove.call(this);
    mob.remove();
  };
  host.render();
  return entry;
}

// ---------- charges ----------

export const chargeRadius = (q, { base = 20, per = 6 } = {}) => base + per * Math.abs(q);

export function chargeTex(q, unit = 'q') {
  if (q === 0) return '0';
  const a = Math.abs(q);
  return `${q > 0 ? '+' : '-'}${a === 1 ? '' : String(Number(a.toFixed(3)))}${unit}`;
}

const signColor = (q) => (q > 0 ? C.red : q < 0 ? C.blue : C.muted);
const signFill = (q) => (q > 0 ? FILL.red : q < 0 ? FILL.blue : FILL.ink);

export function pointCharge(s, x, y, q, { r, label, labelAt = 'below', size = 32, width = 3, layer = 'back', visible = false } = {}) {
  const g = svg('g');
  const ring = stroke(svg('circle', { cx: 0, cy: 0 }), width);
  const minus = stroke(svg('line'), 3);
  const bar = stroke(svg('line'), 3);
  g.append(ring, minus, bar);
  const m = s.svgMob(g, { x, y, visible, layer });
  const fixed = r !== undefined;
  const shape = (rad) => {
    m.r = rad;
    ring.setAttribute('r', rad);
    const k = rad * 0.48;
    const w = Math.max(3, rad * 0.13);
    setLine(minus, -k, 0, k, 0);
    setLine(bar, 0, -k, 0, k);
    minus.setAttribute('stroke-width', w);
    bar.setAttribute('stroke-width', w);
  };
  const paintSign = (v) => {
    m.q = v;
    g.style.color = signColor(v);
    ring.style.fill = signFill(v);
    minus.style.display = v === 0 ? 'none' : '';
    bar.style.display = v > 0 ? '' : 'none';
    if (m.label) m.label.node.style.color = signColor(v);
  };
  m.label = null;
  shape(fixed ? r : chargeRadius(q));
  paintSign(q);
  if (label) {
    m.label = s.tex(label, { size, color: signColor(q), x, y });
    const off = () => {
      const rr = m.r * m.state.scale + 6 + size * 0.5;
      const lw = labelAt === 'left' || labelAt === 'right' ? (m.label.node.offsetWidth || size * 2) / 2 : 0;
      const d = { below: [0, rr], above: [0, -rr], left: [-rr - lw, 0], right: [rr + lw, 0], center: [0, 0] }[labelAt];
      return [m.state.x + d[0], m.state.y + d[1]];
    };
    follow(m, m.label, off);
  }
  m.place = (px, py) => m.set({ x: px, y: py });
  m.setLabel = (tex) => {
    m.label?.setTex(tex);
    m.render();
    return m;
  };
  m.setSign = async (v, { duration = 500 } = {}) => {
    await m.animate({ scale: 0.6, opacity: 0.2 }, { duration: duration / 2, ease: ease.out });
    paintSign(v);
    await m.animate({ scale: 1, opacity: 1 }, { duration: duration / 2, ease: ease.out });
  };
  m.setCharge = (v, { label: tex, duration = 700, delay = 0 } = {}) => {
    let r0 = null;
    let flipped = false;
    const r1 = fixed ? m.r : chargeRadius(v);
    return s.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (r0 = m.r),
      update: (t) => {
        r0 ??= m.r;
        shape(lerp(r0, r1, t));
        if (!flipped && t >= 0.5) {
          flipped = true;
          paintSign(v);
          if (tex !== undefined) m.label?.setTex(tex);
        }
        m.render();
      },
    });
  };
  m.pop = ({ duration = 450, delay = 0 } = {}) => {
    m.set({ opacity: 0, scale: 1.6 });
    return m.animate({ opacity: 1, scale: 1 }, { duration, delay, ease: ease.out });
  };
  return m;
}

export function pointCharges(s, list, { labels = false, ...opts } = {}) {
  return list.map((c) => pointCharge(s, c.x, c.y, c.q, { ...opts, label: c.label ?? (labels ? chargeTex(c.q) : undefined) }));
}

// ---------- vectors ----------

export const VEC = {
  F: { color: C.ink, width: 6, label: '\\vec F' },
  E: { color: C.orange, width: 4, label: '\\vec E' },
  v: { color: C.green, width: 4, label: '\\vec v' },
  B: { color: C.purple, width: 4, label: '\\vec B' },
  I: { color: C.teal, width: 4, label: 'I' },
  a: { color: C.ink, width: 4, label: '\\vec a' },
};

export function vector(s, x1, y1, x2, y2, { kind = 'F', color, width, label, size = 32, gap = 8, dash, head, layer, visible = false } = {}) {
  const st = VEC[kind] ?? VEC.F;
  const col = color ?? st.color;
  const a = s.arrow(x1, y1, x2, y2, { color: col, width: width ?? st.width, head, dash, layer, visible });
  const tex = label === undefined ? st.label : label;
  let entry = null;
  if (tex) {
    a.label = s.tex(tex, { size, color: col, x: x2, y: y2 });
    entry = a.attach(a.label, x2, y2);
  }
  a.point = (p1, q1, p2, q2) => {
    if (entry) {
      const L = Math.hypot(p2 - p1, q2 - q1);
      const ux = L ? (p2 - p1) / L : 1;
      const uy = L ? (q2 - q1) / L : 0;
      const k = gap + size * 0.55;
      entry.x = p2 + ux * k;
      entry.y = q2 + uy * k;
      entry.alpha = L < 4 ? 0 : 1;
    }
    a.setEndsNow(p1, q1, p2, q2);
    return a;
  };
  a.along = (px, py, dx, dy) => a.point(px, py, px + dx, py + dy);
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
  a.draw = ({ duration = 800, delay = 0 } = {}) => {
    const [p1, q1, p2, q2] = a.ends;
    a.point(p1, q1, p1, q1);
    a.set({ opacity: 1 });
    return a.pointTo(p1, q1, p2, q2, { duration, delay });
  };
  a.point(x1, y1, x2, y2);
  return a;
}

// ---------- fields ----------

const nearCharge = (charges, x, y, pad) => charges.some((c) => Math.hypot(x - c.x, y - c.y) < (c.r ?? chargeRadius(c.q)) + pad);

export function fieldGrid(s, charges, { x = 40, y = 30, w = 880, h = 540, step = 60, len, mode = 'length', ref, skip = 14, center = true, color = C.orange, width = 3, head = 11, visible = false } = {}) {
  const L = len ?? 0.8 * step;
  const g = svg('g');
  const m = stageMob(s, g, visible);
  g.style.color = color;
  const pts = [];
  for (let px = x + step / 2; px < x + w; px += step) for (let py = y + step / 2; py < y + h; py += step) pts.push([px, py]);
  const arrows = pts.map(() => {
    const shaft = stroke(svg('line'), width);
    const tip = svg('polygon');
    tip.style.fill = 'currentColor';
    const a = svg('g', {}, shaft, tip);
    g.append(a);
    return { a, shaft, tip, v: [0, 0, 0] };
  });
  // geometry for a layout: per point [dx, dy, opacity] (opacity 0 = left out)
  const layout = (cs) => {
    const E = pointField(cs);
    const raw = pts.map(([px, py]) => (nearCharge(cs, px, py, skip) ? null : E(px, py)));
    if (m.ref === undefined) {
      const mags = raw.filter(Boolean).map(([ex, ey]) => Math.hypot(ex, ey)).sort((a, b) => a - b);
      m.ref = ref ?? (mags[Math.floor(mags.length * 0.8)] || 1);
    }
    return raw.map((e) => {
      if (!e) return [0, 0, 0];
      const mag = Math.hypot(e[0], e[1]);
      if (mag < 1e-15) return [0, 0, 0];
      const t = Math.min(1, Math.sqrt(mag / m.ref));
      const len2 = mode === 'fade' ? L : L * t;
      return [(e[0] / mag) * len2, (e[1] / mag) * len2, mode === 'fade' ? 0.2 + 0.8 * t : 1];
    });
  };
  const paint = (k = 1) => {
    arrows.forEach(({ a, shaft, tip, v }, i) => {
      const [dx, dy, op] = v;
      const ll = Math.hypot(dx, dy) * k;
      if (op <= 0 || ll < 3) {
        a.style.display = 'none';
        return;
      }
      a.style.display = '';
      a.style.opacity = op;
      const [px, py] = pts[i];
      const ux = dx / Math.hypot(dx, dy);
      const uy = dy / Math.hypot(dx, dy);
      const x1 = center ? px - (ux * ll) / 2 : px;
      const y1 = center ? py - (uy * ll) / 2 : py;
      const x2 = x1 + ux * ll;
      const y2 = y1 + uy * ll;
      const hl = Math.min(head, ll * 0.45);
      setLine(shaft, x1, y1, x2 - ux * hl * 0.9, y2 - uy * hl * 0.9);
      tip.setAttribute('points', headPts(x2, y2, ux, uy, hl));
    });
  };
  const apply = (geo) => geo.forEach((v, i) => (arrows[i].v = v));
  m.charges = charges;
  m.setCharges = (cs) => {
    m.charges = cs;
    apply(layout(cs));
    paint();
    return m;
  };
  m.to = (cs, { duration = 900, delay = 0 } = {}) => {
    let from = null;
    let to = null;
    return s.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => {
        from = arrows.map((a) => a.v.slice());
        to = layout(cs);
        m.charges = cs;
      },
      update: (t) => {
        if (!from) {
          from = arrows.map((a) => a.v.slice());
          to = layout(cs);
          m.charges = cs;
        }
        // blend vectors; an arrow that appears or vanishes fades through zero length
        apply(from.map((f, i) => {
          const g2 = to[i];
          const fo = f[2] > 0 ? f : [0, 0, g2[2]];
          const go = g2[2] > 0 ? g2 : [0, 0, f[2]];
          return [lerp(fo[0], go[0], t), lerp(fo[1], go[1], t), lerp(fo[2], go[2], t)];
        }));
        paint();
      },
    });
  };
  m.draw = ({ duration = 900, delay = 0 } = {}) => {
    m.set({ opacity: 1 });
    paint(0);
    return s.clock.tween({ duration, delay, ease: ease.out, update: (t) => paint(t) });
  };
  m.setCharges(charges);
  return m;
}

/** Cuts a polyline where it enters any charge's drawn disc (start and end). */
function trim(pts, charges) {
  const inside = ([x, y]) => nearCharge(charges, x, y, 2);
  let a = 0;
  let b = pts.length - 1;
  while (a < b && inside(pts[a])) a++;
  while (b > a && inside(pts[b])) b--;
  return pts.slice(a, b + 1);
}

/** Point and direction at a fraction of a polyline's length. */
function along(pts, f) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let goal = total * f;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (goal <= d && d > 0) {
      const t = goal / d;
      return { x: lerp(pts[i - 1][0], pts[i][0], t), y: lerp(pts[i - 1][1], pts[i][1], t), ux: (pts[i][0] - pts[i - 1][0]) / d, uy: (pts[i][1] - pts[i - 1][1]) / d };
    }
    goal -= d;
  }
  return null;
}

export function fieldLines(s, charges, { bounds = [40, 30, 920, 570], perUnit = 8, ds = 4, color = C.orange, width = 3, arrows = true, head = 14, visible = false } = {}) {
  const g = svg('g');
  g.style.color = color;
  const m = stageMob(s, g, visible);
  m.setCharges = (cs) => {
    g.replaceChildren();
    m.lines = chargeFieldLines(cs, { perUnit, bounds, ds, r0: 16 })
      .map(({ pts }) => trim(pts, cs))
      .filter((pts) => pts.length > 2);
    for (const pts of m.lines) {
      g.append(stroke(svg('path', { d: polyD(pts) }), width));
      const mid = arrows && along(pts, 0.5);
      if (mid) {
        const tip = svg('polygon', { points: headPts(mid.x + mid.ux * head * 0.5, mid.y + mid.uy * head * 0.5, mid.ux, mid.uy, head) });
        tip.style.fill = 'currentColor';
        g.append(tip);
      }
    }
    return m;
  };
  m.setCharges(charges);
  return m;
}

export const potentialAt = (charges, x, y) => pointPotential(charges)(x, y);

/** Joins marching-squares segments into polylines. */
function chain(segs) {
  const key = (x, y) => `${Math.round(x * 50)},${Math.round(y * 50)}`;
  const at = new Map();
  segs.forEach(([a, b, c, d], i) => {
    for (const k of [key(a, b), key(c, d)]) {
      if (!at.has(k)) at.set(k, []);
      at.get(k).push(i);
    }
  });
  const used = new Uint8Array(segs.length);
  const next = (p) => {
    for (const i of at.get(key(...p)) ?? []) {
      if (used[i]) continue;
      used[i] = 1;
      const [a, b, c, d] = segs[i];
      return key(a, b) === key(...p) ? [c, d] : [a, b];
    }
    return null;
  };
  const out = [];
  segs.forEach(([a, b, c, d], i) => {
    if (used[i]) return;
    used[i] = 1;
    const pts = [[a, b], [c, d]];
    for (let p = next(pts.at(-1)); p; p = next(pts.at(-1))) pts.push(p);
    for (let p = next(pts[0]); p; p = next(pts[0])) pts.unshift(p);
    out.push(pts);
  });
  return out;
}

export function equipotentials(s, charges, levels, { bounds = [40, 30, 920, 570], step = 6, color = C.muted, width = 2.5, dash = '9 7', maxJump = Infinity, visible = false } = {}) {
  const V = pointPotential(charges);
  const lv = levels.map((l) => (Array.isArray(l) ? V(l[0], l[1]) : l));
  const [x0, y0, x1, y1] = bounds;
  const sets = isolines(V, lv, { x0, y0, x1, y1, step, maxJump });
  const g = svg('g');
  g.style.color = color;
  const m = stageMob(s, g, visible);
  m.levels = lv;
  m.curves = sets.map(({ segs }) => chain(segs).filter((pts) => !pts.every(([x, y]) => nearCharge(charges, x, y, 0))));
  for (const curves of m.curves) {
    for (const pts of curves) {
      const p = stroke(svg('path', { d: polyD(pts) }), width);
      if (dash) p.setAttribute('stroke-dasharray', dash);
      g.append(p);
    }
  }
  return m;
}

// ---------- plates and surfaces ----------

export function plates(s, { cx = 480, cy = 300, gap = 320, len = 380, orient = 'vertical', signs = 6, arrows = 5, thick = 12, label = '\\vec E', size = 34, inset = 14, visible = false } = {}) {
  const vert = orient === 'vertical';
  // along: coordinate along the plates; across: the field direction (+ plate first)
  const P = (across, alongC) => (vert ? [cx + across, cy + alongC] : [cx + alongC, cy + across]);
  const plate = (sgn) => {
    const g = svg('g');
    const off = (sgn > 0 ? -1 : 1) * (gap / 2 + thick / 2);
    const [rx, ry] = P(off, 0);
    const rect = stroke(svg('rect', vert ? { x: rx - thick / 2, y: ry - len / 2, width: thick, height: len, rx: 3 } : { x: rx - len / 2, y: ry - thick / 2, width: len, height: thick, rx: 3 }), 2.5);
    rect.style.fill = sgn > 0 ? FILL.red : FILL.blue;
    g.append(rect);
    const outer = off + (sgn > 0 ? -1 : 1) * (thick / 2 + 18);
    for (let i = 0; i < signs; i++) {
      const [gx, gy] = P(outer, -len / 2 + (len * (i + 0.5)) / signs);
      const k = 8;
      g.append(stroke(svg('line', { x1: gx - k, y1: gy, x2: gx + k, y2: gy }), 3.5));
      if (sgn > 0) g.append(stroke(svg('line', { x1: gx, y1: gy - k, x2: gx, y2: gy + k }), 3.5));
    }
    g.style.color = sgn > 0 ? C.red : C.blue;
    return stageMob(s, g, visible);
  };
  const pos = plate(1);
  const neg = plate(-1);
  const fieldArrows = [];
  for (let i = 0; i < arrows; i++) {
    const a = -len / 2 + (len * (i + 0.5)) / arrows;
    const [x1, y1] = P(-gap / 2 + inset, a);
    const [x2, y2] = P(gap / 2 - inset, a);
    fieldArrows.push(s.arrow(x1, y1, x2, y2, { color: C.orange, width: 3.5, head: 16, visible }));
  }
  const field = s.group(...fieldArrows);
  field.arrows = fieldArrows;
  let lab = null;
  if (label) {
    const [lx, ly] = vert ? P(0, -len / 2 - size * 0.7) : P(0, len / 2 + size * 1.1);
    lab = s.tex(label, { x: lx, y: ly, size, color: C.orange, visible });
  }
  const grp = s.group(pos, neg, ...fieldArrows, ...(lab ? [lab] : []));
  grp.pos = pos;
  grp.neg = neg;
  grp.field = field;
  grp.label = lab;
  grp.posAt = (vert ? cx : cy) - gap / 2;
  grp.negAt = (vert ? cx : cy) + gap / 2;
  grp.draw = async ({ duration = 700 } = {}) => {
    await Promise.all([pos.fadeIn({ shift: [0, 0], duration: 500 }), neg.fadeIn({ shift: [0, 0], duration: 500 })]);
    await Promise.all([...fieldArrows.map((a, i) => a.draw({ duration, delay: i * 90 })), lab?.fadeIn({ shift: [0, 0], delay: 300 })]);
  };
  return grp;
}

export function gaussianSurface(s, geom, { flux = null, n = 8, len = 56, color = C.blue, width = 3, dash = '10 8', fill = true, label, size = 30, visible = false } = {}) {
  const box = geom.r === undefined;
  const surface = box
    ? s.rect(geom.x, geom.y, geom.w, geom.h, { color, width, dash, radius: 8, fill: fill ? FILL.blue : 'none', visible })
    : s.circle(geom.cx, geom.cy, geom.r, { color, width, dash, fill: fill ? FILL.blue : 'none', visible });
  // crossing points with their outward normals
  const spots = [];
  if (box) {
    const { x, y, w, h } = geom;
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      spots.push([x + f * w, y, 0, -1], [x + w, y + f * h, 1, 0], [x + f * w, y + h, 0, 1], [x, y + f * h, -1, 0]);
    }
  } else {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      spots.push([geom.cx + geom.r * Math.cos(a), geom.cy - geom.r * Math.sin(a), Math.cos(a), -Math.sin(a)]);
    }
  }
  const fn = (f) => (f === 'out' ? () => 1 : f === 'in' ? () => -1 : typeof f === 'function' ? f : () => 0);
  const ends = (f) =>
    spots.map(([px, py, nx, ny]) => {
      const k = fn(f)(Math.atan2(-ny, nx)) * len;
      // the arrow straddles the surface: from px − k/2·n to px + k/2·n (k < 0 points inward)
      return [px - (nx * k) / 2, py - (ny * k) / 2, px + (nx * k) / 2, py + (ny * k) / 2];
    });
  const arrows = ends(flux).map((e) => s.arrow(...e, { color: C.orange, width: 3.5, head: 14, visible: visible && flux !== null }));
  let lab = null;
  if (label) {
    const [lx, ly] = box ? [geom.x + geom.w / 2, geom.y + geom.h + 20 + size * 0.5] : [geom.cx, geom.cy + geom.r + 20 + size * 0.5];
    lab = s.tex(label, { x: lx, y: ly, size, color, visible });
  }
  const grp = s.group(surface, ...arrows, ...(lab ? [lab] : []));
  grp.surface = surface;
  grp.arrows = arrows;
  grp.label = lab;
  grp.flux = flux;
  grp.draw = async ({ duration = 900 } = {}) => {
    await surface.draw({ duration });
    await Promise.all([...(grp.flux === null ? [] : arrows.map((a, i) => a.draw({ duration: 600, delay: i * 60 }))), lab?.fadeIn({ shift: [0, 0] })]);
  };
  grp.setFlux = (f, { duration = 700, delay = 0 } = {}) => {
    grp.flux = f;
    const to = ends(f);
    arrows.forEach((a) => a.state.opacity < 0.01 && a.set({ opacity: 1 }));
    return Promise.all(arrows.map((a, i) => a.setEnds(...to[i], { duration, delay })));
  };
  return grp;
}

// ---------- markers ----------

export function distance(s, x1, y1, x2, y2, { label = 'r', size = 32, color = C.muted, tick = 12, side = 1, gap = 8, width = 2.5, visible = false } = {}) {
  const g = svg('g');
  g.style.color = color;
  const main = stroke(svg('line'), width);
  const t1 = stroke(svg('line'), width);
  const t2 = stroke(svg('line'), width);
  g.append(main, t1, t2);
  const m = stageMob(s, g, visible);
  m.label = label ? s.tex(label, { size, color, x: (x1 + x2) / 2, y: (y1 + y2) / 2 }) : null;
  m.setEndsNow = (a, b, c, d) => {
    m.ends = [a, b, c, d];
    const L = Math.hypot(c - a, d - b) || 1;
    const nx = (-(d - b) / L) * side;
    const ny = ((c - a) / L) * side;
    setLine(main, a, b, c, d);
    setLine(t1, a - nx * tick, b - ny * tick, a + nx * tick, b + ny * tick);
    setLine(t2, c - nx * tick, d - ny * tick, c + nx * tick, d + ny * tick);
    m.mid = [(a + c) / 2 + nx * (tick + gap + size * 0.5), (b + d) / 2 + ny * (tick + gap + size * 0.5)];
    m.render();
    return m;
  };
  m.ends = [x1, y1, x2, y2];
  m.mid = [(x1 + x2) / 2, (y1 + y2) / 2];
  if (m.label) follow(m, m.label, () => [m.mid[0] + m.state.x, m.mid[1] + m.state.y]);
  m.setEnds = (a, b, c, d, { duration = 700, delay = 0 } = {}) => {
    let from = null;
    return s.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (from = m.ends.slice()),
      update: (t) => {
        from ??= m.ends.slice();
        const to = [a, b, c, d];
        m.setEndsNow(...from.map((v, i) => lerp(v, to[i], t)));
      },
    });
  };
  m.setLabel = (tex) => {
    m.label?.setTex(tex);
    return m;
  };
  m.setEndsNow(x1, y1, x2, y2);
  return m;
}
