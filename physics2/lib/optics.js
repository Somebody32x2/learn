/**
 * Ray-optics pictures for the Light & optics lectures (rays; reusable anywhere a lens, mirror, interface or ray is
 * drawn). Stage coordinates (960 × 600, y down). Every object is a mob, a Group, or a small handle of mobs built from
 * lectern primitives (s.line, s.arrow, s.path, s.polygon, s.rect, s.dot, s.tex); geometry comes from model/optics.js
 * (refract, reflectance, thinLens, principalRays, prism). Deterministic: no Math.random, and every animation runs on
 * the stage clock, so a step lands in the same picture however it is reached. Pass `visible: false` to create an
 * object hidden, then draw() / fadeIn() it in a step. Colours follow the physics2 legend: light rays C.yellow, glass
 * C.blue on a blue tint (deeper for a higher index), normals and the optical axis C.muted (normals dashed), real
 * objects and images C.ink (virtual images dashed C.muted). Angles in radians.
 *
 * Lenses and mirrors. Model units: u along the axis (light travels +u), v up, the optic at u = 0; any length unit
 * (cm, or multiples of f) times `scale` px.
 *   bench(s, { x = 480, y = 300, scale = 16, f, element = 'lens', x0 = 40, x1 = 920, top = 40, bottom = 560,
 *              h = 280, foci = true, twoF = true, size = 30, visible = true })
 *     → Bench: .axis (LineMob), .optic (lens PathMob or mirror Group), .foci (Group: dots, labels 'F' and '2F' on both
 *       sides of a lens; 'F' and 'C' on the focal side of a mirror), .parts (Group of all three), .P([u, v]) → stage
 *       [x, y], .X(u), .draw() anim (axis, optic, foci), .fadeIn(), .fadeOut(), .show(), .hide()
 *     element 'lens': f > 0 converging, f < 0 diverging. element 'mirror': f > 0 concave, f < 0 convex; light comes
 *     from the left and reflects back, so a real image forms in front of the mirror (u = −d_i) and a virtual one
 *     behind it.
 *   bench.object(dO, hO, { color = C.ink, width = 5, label, size = 30, visible }) → ArrowMob at u = −dO, height hO;
 *       .label (Tex beyond its tip, or null), .tip (stage point)
 *   bench.image(dO, hO, { color = C.ink, width = 5, label, size = 30, visible })
 *       → ArrowMob (solid when real; dashed C.muted when virtual) or null when there is no image (object at F) or it
 *         falls off the bench; .label, .tip, .img (thinLens result)
 *   bench.imagePoint(dO, hO) → stage [x, y] of the image tip, or null at infinity
 *   bench.rays(dO, hO, { ids = ['parallel', 'center', 'focal'], color = C.yellow, width = 3.5, back = true,
 *              labels = false, size = 30, bend, visible = false })
 *     → { parallel, center, focal (Ray; focal is missing when the object sits at F), list: [Ray], img,
 *         draw({ duration, gap }) anim (one ray after another), fadeIn(), fadeOut(), show(), hide() }
 *       The principal rays from the object tip (model principalRays): parallel in → through F; through the centre
 *       (a mirror: its vertex) → undeviated (reflected symmetrically); through the near F → parallel out.
 *       `bend(ray) → [du, dv]` overrides a ray's outgoing direction (a wrongly drawn ray for a spot-the-error figure).
 *   bench.beam(vs, { from = −(x − x0)/scale, color = C.yellow, width = 3.5, back = true, visible = false })
 *     → { list: [Ray], draw({ duration, gap }) anim, fadeIn(), fadeOut(), show(), hide() }: rays parallel to the axis
 *       at heights vs; out through F (converging, concave), or spreading as if from F (diverging, convex: dashed
 *       back-extensions to F).
 *   Ray: .inc (LineMob, start → optic), .out (LineMob, optic → bench edge), .heads (Group of two mid-segment
 *     arrowheads), .back (dashed LineMob to the virtual image or virtual focus, or null), .label (Tex or null),
 *     .hit (stage point on the optic), .draw({ duration = 1400 }) anim (in, then out, then back), .fadeIn(),
 *     .fadeOut(), .show(), .hide(), .recolor(c), .box()
 *   lens(s, { x, y, h = 280, kind = 'converging' | 'diverging', thick, color = C.blue, visible })
 *       → PathMob, a biconvex (thick in the middle) or biconcave (thin in the middle) outline centred at (x, y)
 *   mirror(s, { x, y, h = 280, kind = 'plane' | 'concave' | 'convex', sag, color = C.ink, hatch = true, visible })
 *       → Group (.surface PathMob facing left, .hatch PathMob on the back), concave = edges curl toward the light
 *
 * Interfaces and media:
 *   glassFill(n) → a blue tint for a medium of index n ('none' for n ≤ 1): deeper for higher n
 *   medium(s, { x, y, w, h, n, name, label = true, size = 30, labelAt = 'top-left' | 'bottom-left' | 'top-right' |
 *              'bottom-right', digits = 2, visible })
 *       → RectMob (top-left corner x, y) tinted by n, .label: Tex "name  n = 1.50" inside the given corner (or null)
 *   boundary(s, { x = 480, y = 300, w = 760, top = 230, bottom = 230, n1, n2, names = [], labels = true,
 *                  labelAt = ['top-left', 'bottom-left'], size = 30, normal = true, visible })
 *       → { x, y, n1, n2, upper, lower (medium RectMobs), line (the boundary), normal (dashed LineMob or null),
 *           parts (Group), fadeIn(), fadeOut(), show(), hide() }
 *   refraction(s, bnd, th1, { len = 210, color = C.yellow, width = 5, reflected = true, refracted = true,
 *              arcs = true, labels = true, arcR = 62, size = 32, names = ['\\theta_1', '\\theta_2', '\\theta_1'],
 *              visible })
 *       → { inc, refl, refr (ArrowMobs), arc1, arc2, arcR (PathMobs), lab1, lab2, labR (Tex), th1, th2 (null under
 *           total internal reflection), R (reflected fraction), setAngle(th1), angleTo(th1, { duration }) anim,
 *           draw() anim, fadeOut(), parts (Group) }
 *         The incident ray comes in from the upper left to (bnd.x, bnd.y); the refracted ray leaves lower right
 *         (hidden under total internal reflection); the reflected ray leaves upper right with an opacity that grows
 *         with the Fresnel reflectance (reflected: 'full' → always opaque, a mirror). arc1/lab1 measure θ1 from the
 *         normal, arc2/lab2 θ2, arcR/labR the reflected angle.
 *   fibre(s, { x0 = 60, x1 = 900, y = 300, h = 90, th, n1, n2, clad = 30, color = C.yellow, width = 4,
 *              leakLen = 70, visible })
 *       → { core (RectMob), cladding (Group), ray (PathMob zigzag that meets each wall at th from the wall's normal),
 *           leaks (Group: the part that escapes at each bounce when th < θc; empty when the ray is trapped),
 *           bounces: [[x, y]], trapped (boolean), parts (Group), draw() anim }
 *   prismFan(s, { x = 400, y = 330, side = 300, A = π/3, th1, ns, colors, spread = 1, len = 300, inLen = 230,
 *                 visible })
 *       → { body (PolygonMob), inc (white light, C.ink LineMob), inside: [LineMob], out: [ArrowMob], paths (model
 *           prism() per index), parts (Group), draw() anim }: a prism with its apex up; white light meets the left
 *         face at th1 and splits into one ray per index (colours[i]); spread > 1 exaggerates the angular differences
 *         between the colours (say so on the slide).
 *
 * Small pieces:
 *   arcPath(cx, cy, r, a0, a1) → SVG path string of the arc from stage angle a0 to a1 (0 = right, +π/2 = down)
 *   angleArc(s, [cx, cy], a0, a1, r, { color = C.muted, width = 2.5, visible }) → PathMob of that arc
 *   rayHead(s, [x, y], [dx, dy], { color = C.yellow, size = 15, visible }) → PolygonMob, an arrowhead at (x, y)
 *       pointing along (dx, dy)
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { ease, lerp } from '../../lectern/src/core/tween.js';
import { refract, reflectance, thinLens, principalRays, prism } from '../model/optics.js';

/** A translucent fill from a stage colour (the same mix as shapes.js soft()). */
const soft = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
const pathOf = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
const unit = ([dx, dy]) => {
  const L = Math.hypot(dx, dy) || 1;
  return [dx / L, dy / L];
};

/** Tweens a number from get() to `to`, calling apply(v) every frame. */
function tweenNum(s, get, apply, to, { duration = 1600, delay = 0, easing = ease.inOut } = {}) {
  let from = null;
  return s.clock.tween({
    duration,
    delay,
    ease: easing,
    start: () => (from = get()),
    update: (t) => {
      from ??= get();
      apply(lerp(from, to, t));
    },
  });
}

/** Parameter t ≥ 0 at which the ray p + t·d leaves the box [x0, x1] × [top, bottom]. */
function exitT([px, py], [dx, dy], { x0, x1, top, bottom }) {
  const ts = [];
  if (dx > 1e-9) ts.push((x1 - px) / dx);
  if (dx < -1e-9) ts.push((x0 - px) / dx);
  if (dy > 1e-9) ts.push((bottom - py) / dy);
  if (dy < -1e-9) ts.push((top - py) / dy);
  return Math.max(0, Math.min(...ts));
}

// ---------------------------------------------------------------- small pieces

export function arcPath(cx, cy, r, a0, a1) {
  const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
  const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  const sweep = a1 > a0 ? 1 : 0;
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  return `M${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A${r} ${r} 0 ${large} ${sweep} ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`;
}

export function angleArc(s, [cx, cy], a0, a1, r, { color = C.muted, width = 2.5, visible = true } = {}) {
  return s.path(arcPath(cx, cy, r, a0, a1), { color, width, visible });
}

const headPts = ([x, y], [dx, dy], size) => {
  const [ux, uy] = unit([dx, dy]);
  const bx = x - ux * size;
  const by = y - uy * size;
  const hw = size * 0.5;
  return [[x, y], [bx - uy * hw, by + ux * hw], [bx + uy * hw, by - ux * hw]];
};

export function rayHead(s, at, dir, { color = C.yellow, size = 15, visible = true } = {}) {
  return s.polygon(headPts(at, dir, size), { color, fill: color, width: 1, visible });
}

// ---------------------------------------------------------------- media

export const glassFill = (n) => (n <= 1.001 ? 'none' : soft(C.blue, Math.round(Math.min(44, 10 + 24 * (n - 1)))));

export function medium(s, { x, y, w, h, n, name, label = true, size = 30, labelAt = 'top-left', digits = 2, visible = true } = {}) {
  const rect = s.rect(x, y, w, h, { color: C.blue, width: 0, fill: glassFill(n), visible });
  rect.label = null;
  if (label) {
    const tex = `${name ? `\\text{${name}}\\quad ` : ''}n = ${n.toFixed(digits)}`;
    const right = labelAt.endsWith('right');
    const bottom = labelAt.startsWith('bottom');
    rect.label = s.tex(tex, {
      x: right ? x + w - 16 : x + 16,
      y: bottom ? y + h - 12 : y + 12,
      size,
      color: C.muted,
      anchor: [right ? 1 : 0, bottom ? 1 : 0],
      visible,
    });
  }
  return rect;
}

export function boundary(s, opts = {}) {
  const { x = 480, y = 300, w = 760, top = 230, bottom = 230, n1, n2, names = [], labels = true, labelAt = ['top-left', 'bottom-left'], size = 30, normal = true, visible = true } = opts;
  const upper = medium(s, { x: x - w / 2, y: y - top, w, h: top, n: n1, name: names[0], label: labels, labelAt: labelAt[0], size, visible });
  const lower = medium(s, { x: x - w / 2, y, w, h: bottom, n: n2, name: names[1], label: labels, labelAt: labelAt[1], size, visible });
  const line = s.line(x - w / 2, y, x + w / 2, y, { color: C.blue, width: 2.5, visible });
  const nrm = normal ? s.line(x, y - top + 12, x, y + bottom - 12, { color: C.muted, width: 2.5, dash: '10 8', visible }) : null;
  const parts = s.group(...[upper, lower, line, nrm, upper.label, lower.label].filter(Boolean));
  return {
    x,
    y,
    n1,
    n2,
    upper,
    lower,
    line,
    normal: nrm,
    parts,
    fadeIn: (o) => parts.fadeIn(o),
    fadeOut: (o) => parts.fadeOut(o),
    show: () => parts.show(),
    hide: () => parts.hide(),
  };
}

export function refraction(s, bnd, th1, opts = {}) {
  const {
    len = 210,
    color = C.yellow,
    width = 5,
    reflected = true,
    refracted = true,
    arcs = true,
    labels = true,
    arcR = 62,
    size = 32,
    names = ['\\theta_1', '\\theta_2', '\\theta_1'],
    visible = true,
  } = opts;
  const { x, y, n1, n2 } = bnd;
  const UP = -Math.PI / 2;
  const DOWN = Math.PI / 2;
  const inc = s.arrow(x - 1, y - 1, x, y, { color, width, visible });
  const refl = s.arrow(x, y, x + 1, y - 1, { color, width, visible: false });
  const refr = s.arrow(x, y, x + 1, y + 1, { color, width, visible: false });
  const arc1 = s.path('M0 0', { color: C.muted, width: 2.5, visible });
  const arc2 = s.path('M0 0', { color: C.muted, width: 2.5, visible: false });
  const arcRm = s.path('M0 0', { color: C.muted, width: 2.5, visible: false });
  const tex = (t) => s.tex(t, { x, y, size, color: C.ink, visible: false });
  const lab1 = tex(names[0]);
  const lab2 = tex(names[1]);
  const labR = tex(names[2]);
  const o = {
    inc,
    refl,
    refr,
    arc1,
    arc2,
    arcR: arcRm,
    lab1,
    lab2,
    labR,
    th1,
    th2: null,
    R: 0,
    live: visible,
    parts: s.group(inc, refl, refr, arc1, arc2, arcRm, lab1, lab2, labR),
  };
  const place = (mob, a0, a1) => {
    const mid = (a0 + a1) / 2;
    mob.set({ x: x + (arcR + 26) * Math.cos(mid), y: y + (arcR + 26) * Math.sin(mid) });
  };
  const reflOpacity = () => (reflected === 'full' ? 1 : 0.3 + 0.7 * Math.sqrt(o.R));
  o.setAngle = (t) => {
    o.th1 = t;
    o.th2 = refract(n1, n2, t);
    o.R = reflected === 'full' ? 1 : reflectance(n1, n2, t);
    const sn = Math.sin(t);
    const cs = Math.cos(t);
    inc.setEndsNow(x - len * sn, y - len * cs, x, y);
    refl.setEndsNow(x, y, x + len * sn, y - len * cs);
    const shown = t > 0.04;
    arc1.setPath(arcPath(x, y, arcR, UP - t, UP));
    arcRm.setPath(arcPath(x, y, arcR, UP, UP + t));
    place(lab1, UP - t, UP);
    place(labR, UP, UP + t);
    if (o.th2 !== null) {
      refr.setEndsNow(x, y, x + len * Math.sin(o.th2), y + len * Math.cos(o.th2));
      arc2.setPath(arcPath(x, y, arcR, DOWN - o.th2, DOWN));
      place(lab2, DOWN - o.th2, DOWN);
    }
    if (o.live) {
      const vis = (m, on) => m.set({ opacity: on ? 1 : 0 });
      vis(arc1, arcs && shown);
      vis(lab1, labels && shown);
      if (reflected) refl.set({ opacity: reflOpacity() });
      if (reflected) vis(arcRm, arcs && shown && o.reflArcs);
      if (reflected) vis(labR, labels && shown && o.reflArcs);
      if (refracted) {
        const on = o.th2 !== null;
        vis(refr, on);
        vis(arc2, arcs && on && o.th2 > 0.04);
        vis(lab2, labels && on && o.th2 > 0.04);
      }
    }
    return o;
  };
  o.reflArcs = reflected === 'full';
  o.angleTo = (t, opt) => tweenNum(s, () => o.th1, (v) => o.setAngle(v), t, opt);
  o.draw = async () => {
    o.live = false;
    o.parts.hide();
    await inc.draw({ duration: 700 });
    const anims = [];
    if (refracted && o.th2 !== null) anims.push(refr.draw({ duration: 700 }));
    if (reflected) anims.push(refl.fadeIn({ shift: [0, 0], to: reflOpacity() }));
    await s.all(anims);
    const shown = o.th1 > 0.04;
    const marks = [];
    if (arcs && shown) marks.push(arc1.draw({ duration: 500 }));
    if (labels && shown) marks.push(lab1.fadeIn({ shift: [0, 0] }));
    if (refracted && o.th2 !== null && o.th2 > 0.04) {
      if (arcs) marks.push(arc2.draw({ duration: 500 }));
      if (labels) marks.push(lab2.fadeIn({ shift: [0, 0] }));
    }
    if (reflected && o.reflArcs && shown) {
      if (arcs) marks.push(arcRm.draw({ duration: 500 }));
      if (labels) marks.push(labR.fadeIn({ shift: [0, 0] }));
    }
    await s.all(marks);
    o.live = true;
    o.setAngle(o.th1);
  };
  o.fadeOut = (opt) => o.parts.fadeOut(opt);
  o.setAngle(th1);
  if (!visible) o.parts.hide();
  return o;
}

export function fibre(s, opts = {}) {
  const { x0 = 60, x1 = 900, y = 300, h = 90, th, n1, n2, clad = 30, color = C.yellow, width = 4, leakLen = 70, visible = true } = opts;
  const yt = y - h / 2;
  const yb = y + h / 2;
  const core = s.rect(x0, yt, x1 - x0, h, { color: C.blue, width: 0, fill: glassFill(n1), visible });
  const cladding = s.group(
    s.rect(x0, yt - clad, x1 - x0, clad, { color: C.blue, width: 1.5, fill: soft(C.blue, 9), visible }),
    s.rect(x0, yb, x1 - x0, clad, { color: C.blue, width: 1.5, fill: soft(C.blue, 9), visible }),
  );
  // the ray starts on the axis heading up; it meets each wall at th from the (vertical) wall normal
  const dx = Math.sin(th);
  let dy = -Math.cos(th);
  const pts = [[x0, y]];
  const bounces = [];
  let [px, py] = [x0, y];
  for (let k = 0; k < 60; k++) {
    const wall = dy < 0 ? yt : yb;
    const t = (wall - py) / dy;
    const nx = px + dx * t;
    if (nx >= x1) {
      const tt = (x1 - px) / dx;
      pts.push([x1, py + dy * tt]);
      break;
    }
    pts.push([nx, wall]);
    bounces.push([nx, wall]);
    [px, py] = [nx, wall];
    dy = -dy;
  }
  const ray = s.path(pathOf(pts), { color, width, visible });
  const th2 = refract(n1, n2, th);
  const leaks = s.group();
  if (th2 !== null) {
    for (const [bx, by] of bounces) {
      const up = by === yt ? -1 : 1;
      const L = leakLen + clad;
      leaks.add(s.arrow(bx, by, bx + L * Math.sin(th2), by + up * L * Math.cos(th2), { color, width: 3, visible }));
    }
  }
  const parts = s.group(core, cladding, ray, leaks);
  return {
    core,
    cladding,
    ray,
    leaks,
    bounces,
    trapped: th2 === null,
    parts,
    async draw() {
      await ray.draw({ duration: 1800 });
      await leaks.fadeIn({ shift: [0, 0] });
    },
  };
}

export function prismFan(s, opts = {}) {
  const { x = 400, y = 330, side = 300, A = Math.PI / 3, th1, ns, colors = [C.red, C.purple], spread = 1, len = 300, inLen = 230, visible = true } = opts;
  const H = side / 2 / Math.tan(A / 2);
  const L = [x - side / 2, y + H / 3];
  const R = [x + side / 2, y + H / 3];
  const T = [x, y - (2 * H) / 3];
  const body = s.polygon([L, R, T], { color: C.blue, width: 3, fill: glassFill(1.5), visible });
  const dir = (a) => [Math.cos(a), -Math.sin(a)]; // math angle (y up) → stage direction
  const E = [lerp(L[0], T[0], 0.5), lerp(L[1], T[1], 0.5)];
  const d1 = dir(-A / 2 + th1);
  const inc = s.line(E[0] - inLen * d1[0], E[1] - inLen * d1[1], E[0], E[1], { color: C.ink, width: 5, visible });
  const paths = ns.map((n) => prism(n, A, th1));
  const mean = (k) => paths.reduce((a, p) => a + p[k], 0) / paths.length;
  const m2 = mean('th2');
  const m4 = mean('th4');
  const inside = [];
  const out = [];
  paths.forEach((p, i) => {
    const a2 = -A / 2 + (m2 + (p.th2 - m2) * spread);
    const v = dir(a2);
    // where E + t v meets the right face R + u (T − R)
    const ex = T[0] - R[0];
    const ey = T[1] - R[1];
    const den = v[0] * -ey - v[1] * -ex;
    const t = ((R[0] - E[0]) * -ey - (R[1] - E[1]) * -ex) / den;
    const X = [E[0] + t * v[0], E[1] + t * v[1]];
    inside.push(s.line(E[0], E[1], X[0], X[1], { color: colors[i], width: 4, visible }));
    const a4 = A / 2 - (m4 + (p.th4 - m4) * spread);
    const w = dir(a4);
    out.push(s.arrow(X[0], X[1], X[0] + len * w[0], X[1] + len * w[1], { color: colors[i], width: 4, visible }));
  });
  const parts = s.group(body, inc, ...inside, ...out);
  return {
    body,
    inc,
    inside,
    out,
    paths,
    parts,
    async draw() {
      await inc.draw({ duration: 700 });
      await s.all(inside.map((m) => m.draw({ duration: 500 })));
      await s.all(out.map((m) => m.draw({ duration: 800 })));
    },
  };
}

// ---------------------------------------------------------------- lenses and mirrors

export function lens(s, { x, y, h = 280, kind = 'converging', thick, color = C.blue, visible = true } = {}) {
  const top = y - h / 2;
  const bot = y + h / 2;
  let d;
  if (kind === 'converging') {
    const t = thick ?? h * 0.09;
    d = `M${x} ${top} Q${x + 2 * t} ${y} ${x} ${bot} Q${x - 2 * t} ${y} ${x} ${top} Z`;
  } else {
    const e = thick ?? h * 0.08;
    const c = h * 0.018;
    d = `M${x - e} ${top} L${x + e} ${top} Q${x + 2 * c - e} ${y} ${x + e} ${bot} L${x - e} ${bot} Q${x - 2 * c + e} ${y} ${x - e} ${top} Z`;
  }
  return s.path(d, { color, width: 3, fill: FILL.blue, visible });
}

export function mirror(s, { x, y, h = 280, kind = 'plane', sag, color = C.ink, hatch = true, visible = true } = {}) {
  const top = y - h / 2;
  const bot = y + h / 2;
  const g = sag ?? h * 0.07;
  const k = kind === 'concave' ? -1 : kind === 'convex' ? 1 : 0;
  const P0 = [x + k * g, top];
  const Cp = [x - k * g, y];
  const P2 = [x + k * g, bot];
  const at = (t) => [0, 1].map((i) => (1 - t) ** 2 * P0[i] + 2 * (1 - t) * t * Cp[i] + t * t * P2[i]);
  const surface = s.path(`M${P0[0]} ${P0[1]} Q${Cp[0]} ${Cp[1]} ${P2[0]} ${P2[1]}`, { color, width: 5, visible });
  let hd = '';
  const n = Math.round(h / 22);
  for (let i = 0; i <= n; i++) {
    const [hx, hy] = at(i / n);
    hd += `M${(hx + 4).toFixed(1)} ${hy.toFixed(1)} L${(hx + 18).toFixed(1)} ${(hy - 12).toFixed(1)} `;
  }
  const hatchMob = s.path(hd, { color: C.muted, width: 2, visible: visible && hatch });
  const grp = s.group(surface, hatchMob);
  grp.surface = surface;
  grp.hatch = hatchMob;
  return grp;
}

/** A ray: a straight path start → hit (on the optic), then from hit along dir to the bench edge, optional back line. */
function makeRay(s, b, start, hit, dir, backTo, { color, width, label, size, labelAt = 0.45, visible }) {
  const [ox, oy] = unit(dir);
  const t = exitT(hit, [ox, oy], b.bounds);
  const end = [hit[0] + ox * t, hit[1] + oy * t];
  const inc = s.line(start[0], start[1], hit[0], hit[1], { color, width, visible });
  const out = s.line(hit[0], hit[1], end[0], end[1], { color, width, visible });
  const mid = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  const inLen = Math.hypot(hit[0] - start[0], hit[1] - start[1]);
  const heads = s.group(
    ...(inLen > 40 ? [rayHead(s, mid(start, hit, 0.55), [hit[0] - start[0], hit[1] - start[1]], { color, visible })] : []),
    ...(t > 60 ? [rayHead(s, mid(hit, end, Math.min(0.5, 160 / t)), [ox, oy], { color, visible })] : []),
  );
  const back = backTo ? s.line(hit[0], hit[1], backTo[0], backTo[1], { color, width: 2.5, dash: '9 7', opacity: 0.85, visible }) : null;
  let lab = null;
  if (label) {
    const [px, py] = mid(start, hit, labelAt);
    const [ux, uy] = unit([hit[0] - start[0], hit[1] - start[1]]);
    lab = s.tex(label, { x: px + uy * 24, y: py - ux * 24, size, color, visible });
  }
  const all = [inc, out, heads, back, lab].filter(Boolean);
  const grp = s.group(...all);
  return {
    inc,
    out,
    heads,
    back,
    label: lab,
    hit,
    end,
    group: grp,
    async draw({ duration = 1400 } = {}) {
      grp.hide();
      const L2 = Math.hypot(end[0] - hit[0], end[1] - hit[1]);
      const k = inLen / (inLen + L2 || 1);
      if (lab) lab.fadeIn({ shift: [0, 0] });
      await inc.draw({ duration: Math.max(250, duration * k) });
      await out.draw({ duration: Math.max(250, duration * (1 - k)) });
      await s.all(heads.fadeIn({ shift: [0, 0], duration: 250 }), back?.fadeIn({ shift: [0, 0], to: 0.85 }));
    },
    fadeIn: (o) => grp.fadeIn({ shift: [0, 0], ...o }),
    fadeOut: (o) => grp.fadeOut(o),
    show: () => {
      grp.show();
      back?.set({ opacity: 0.85 });
    },
    hide: () => grp.hide(),
    recolor: (c, o) => grp.recolor(c, o),
    box: () => grp.box(),
  };
}

function rayBundle(s, list, extra = {}) {
  return {
    ...extra,
    list,
    async draw({ duration = 1400, gap = 250 } = {}) {
      for (const r of list) {
        await r.draw({ duration });
        if (gap) await s.wait(gap);
      }
    },
    fadeIn: (o) => s.all(list.map((r) => r.fadeIn(o))),
    fadeOut: (o) => s.all(list.map((r) => r.fadeOut(o))),
    show: () => list.forEach((r) => r.show()),
    hide: () => list.forEach((r) => r.hide()),
  };
}

export function bench(s, opts = {}) {
  const { x = 480, y = 300, scale = 16, f, element = 'lens', x0 = 40, x1 = 920, top = 40, bottom = 560, h = 280, foci = true, twoF = true, size = 30, visible = true } = opts;
  const isMirror = element === 'mirror';
  const P = ([u, v]) => [x + u * scale, y - v * scale];
  const X = (u) => x + u * scale;
  const axis = s.line(x0, y, x1, y, { color: C.muted, width: 2, visible });
  const optic = isMirror
    ? mirror(s, { x, y, h, kind: f > 0 ? 'concave' : 'convex', visible })
    : lens(s, { x, y, h, kind: f > 0 ? 'converging' : 'diverging', visible });
  const marks = [];
  const mark = (u, tex) => {
    const px = X(u);
    if (px < x0 + 12 || px > x1 - 40) return;
    marks.push(s.dot(px, y, { r: 6, color: C.ink, visible }));
    marks.push(s.tex(tex, { x: px + 8, y: y + 8, size, color: C.muted, anchor: [0, 0], visible }));
  };
  if (foci) {
    const af = Math.abs(f);
    if (isMirror) {
      const side = f > 0 ? -1 : 1;
      mark(side * af, 'F');
      if (twoF) mark(side * 2 * af, 'C');
    } else {
      for (const sd of [-1, 1]) {
        mark(sd * af, 'F');
        if (twoF) mark(sd * 2 * af, '2F');
      }
    }
  }
  const fociG = s.group(...marks);
  const parts = s.group(axis, optic, fociG);
  const b = {
    x,
    y,
    scale,
    f,
    element,
    axis,
    optic,
    foci: fociG,
    parts,
    bounds: { x0, x1, top, bottom },
    P,
    X,
    async draw() {
      parts.hide();
      await axis.draw({ duration: 600 });
      await optic.fadeIn({ shift: [0, 0] });
      await fociG.fadeIn({ shift: [0, 0] });
    },
    fadeIn: (o) => parts.fadeIn({ shift: [0, 0], ...o }),
    fadeOut: (o) => parts.fadeOut(o),
    show: () => parts.show(),
    hide: () => parts.hide(),
  };
  /** Model point after the optic: a mirror folds the far side back to the front. */
  const fold = ([u, v]) => (isMirror ? [-u, v] : [u, v]);
  b.imagePoint = (dO, hO) => {
    const img = thinLens(f, dO);
    if (img.none) return null;
    return P(fold([img.di, img.m * hO]));
  };
  b.object = (dO, hO, { color = C.ink, width = 5, label, size: ls = size, visible: v = visible } = {}) => {
    const [bx, by] = P([-dO, 0]);
    const [, ty] = P([-dO, hO]);
    const a = s.arrow(bx, by, bx, ty, { color, width, visible: v });
    a.tip = [bx, ty];
    a.label = label ? s.tex(label, { x: bx, y: hO > 0 ? ty - 24 : ty + 24, size: ls, color, visible: v }) : null;
    return a;
  };
  b.image = (dO, hO, { color = C.ink, width = 5, label, size: ls = size, visible: v = visible } = {}) => {
    const img = thinLens(f, dO);
    if (img.none) return null;
    const [ix, iy] = P(fold([img.di, img.m * hO]));
    if (ix < x0 + 4 || ix > x1 - 4 || iy < top - 4 || iy > bottom + 4) return null;
    const a = s.arrow(ix, y, ix, iy, { color: img.real ? color : C.muted, width, dash: img.real ? undefined : '10 7', visible: v });
    a.img = img;
    a.tip = [ix, iy];
    const up = iy < y;
    a.label = label ? s.tex(label, { x: ix, y: up ? iy - 24 : iy + 24, size: ls, color: img.real ? color : C.muted, visible: v }) : null;
    return a;
  };
  b.rays = (dO, hO, { ids = ['parallel', 'center', 'focal'], color = C.yellow, width = 3.5, back = true, labels = false, size: ls = size, bend, visible: v = false } = {}) => {
    const img = thinLens(f, dO);
    const ipt = b.imagePoint(dO, hO);
    const names = { parallel: '1', center: '2', focal: '3' };
    const out = { img };
    const list = [];
    for (const r of principalRays(f, dO, hO)) {
      if (!ids.includes(r.id)) continue;
      const dir = fold(bend ? bend(r) ?? r.dir : r.dir);
      const sdir = [dir[0], -dir[1]];
      // a lens's centre ray runs back along its own incoming line: no separate back-extension
      const needBack = back && ipt && !img.real && !(r.id === 'center' && !isMirror) && !bend;
      const ray = makeRay(s, b, P(r.from), P(r.hit), sdir, needBack ? ipt : null, {
        color,
        width,
        label: labels ? names[r.id] : null,
        labelAt: { parallel: 0.4, center: 0.78, focal: 0.62 }[r.id],
        size: ls,
        visible: v,
      });
      ray.id = r.id;
      out[r.id] = ray;
      list.push(ray);
    }
    return rayBundle(s, list, out);
  };
  b.beam = (vs, { from = -(x - x0) / scale, color = C.yellow, width = 3.5, back = true, visible: v = false } = {}) => {
    const list = vs.map((h0) => {
      const dir = fold([Math.sign(f) * f, -Math.sign(f) * h0]);
      const virtualF = f < 0;
      return makeRay(s, b, P([from, h0]), P([0, h0]), [dir[0], -dir[1]], back && virtualF ? P(fold([f, 0])) : null, { color, width, visible: v });
    });
    return rayBundle(s, list);
  };
  return b;
}
