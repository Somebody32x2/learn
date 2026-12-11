/**
 * Lecture 17 · Directional derivatives and the gradient (Workbook 3.3). Design: calc3/PLAN.md § 17.
 * Every function is typed once as text and read with core/expr.js; gradients, unit vectors, slopes and answer keys
 * are computed below with core/calc.js and checked against the closed forms the narration speaks (a mismatch throws
 * when the module loads).
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { dot, gradient, linspace, norm, texNum, texVec, unit } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];
const TAU = 2 * Math.PI;

/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
function assert(ok, what) {
  if (!ok) throw new Error(`directional.js: ${what}`);
}
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const closeV = (u, v) => u.length === v.length && u.every((x, i) => close(x, v[i]));
/** Snap a computed number to the integer it is meant to be. */
const snap = (x) => (Math.abs(x - Math.round(x)) < 1e-7 ? Math.round(x) : x);
const n = (x) => texNum(snap(x));
const vec = (v) => texVec(v.map(snap));
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A computed rational as typed text ('13/3', '-8'); throws when x is not p/q with q ≤ 64. */
function ratText(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-9 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  throw new Error(`directional.js: ${x} is not a simple fraction`);
}
/** √k in TeX for a length whose square is the integer k (an integer when k is a perfect square). */
function rootTex(len) {
  const k = Math.round(len * len);
  assert(close(len * len, k), `${len}² is not an integer`);
  const r = Math.round(Math.sqrt(k));
  return r * r === k ? String(r) : `\\sqrt{${k}}`;
}
/** √k in simplest form (a√b) for a positive integer k. */
function surdTex(k) {
  let a = 1, b = k;
  for (let d = 2; d * d <= b; d++) while (b % (d * d) === 0) (b /= d * d, a *= d);
  return b === 1 ? String(a) : `${a === 1 ? '' : a}\\sqrt{${b}}`;
}
/** A number in TeX with full-size fractions (scratch lines render in text style). */
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');
const pt = (p) => `(${p.map(n).join(', ')})`;
/** The gradient of a typed function, checked against hand-typed partials at sample points. */
function gradOf(f, partials, vars, samples) {
  const ps = partials.map((t) => fn(t, vars));
  for (const p of samples) assert(closeV(gradient(f, p), ps.map((g) => g(...p))), `partials of ${f.text} at ${p}`);
  return ps;
}
const SAMPLES2 = [[0.3, -0.7], [1.2, 0.4], [-1.1, 1.6], [2, -1]];
const SAMPLES3 = [[0.3, -0.7, 1.1], [1.2, 0.4, -0.5], [1, 2, 3]];

// ---------------------------------------------------------------- data

/** Beats 1, 2, 3, 8: f = x²y + 3y at (2, −1), toward ⟨3, −4⟩. */
const F1 = fn('x^2 y + 3y');
const P1 = [2, -1];
const DF1 = gradOf(F1, ['2xy', 'x^2 + 3'], XY, SAMPLES2);
const G1 = gradient(F1, P1).map(snap); // ⟨−4, 7⟩
const V1 = [3, -4];
const V1LEN = snap(norm(V1)); // 5
const U1 = unit(V1);
const D1 = snap(dot(G1, U1)); // −8
const D1RAW = snap(dot(G1, V1)); // −40
const G1LEN = norm(G1); // √65
const TERMS1 = U1.map((u, i) => G1[i] * u); // −12/5, −28/5
assert(closeV(G1, [-4, 7]) && D1 === -8 && D1RAW === -40 && close(D1RAW / D1, V1LEN), 'beat 2 numbers');
assert(close(dot(G1, [1, 0]), G1[0]) && close(dot(G1, [0, 1]), G1[1]), 'east and north slopes are the partials');
const TH_U1 = Math.atan2(U1[1], U1[0]);
const TH_G1 = Math.atan2(G1[1], G1[0]);
/** The surface piece of beat 1: a disk around P1, its height range (for the box and the cutting plane). */
const R1 = 1.3;
const Z1 = (() => {
  let lo = Infinity, hi = -Infinity;
  for (const r of linspace(0, R1, 14)) for (const t of linspace(0, TAU, 49)) {
    const z = F1(P1[0] + r * Math.cos(t), P1[1] + r * Math.sin(t));
    lo = Math.min(lo, z);
    hi = Math.max(hi, z);
  }
  return [Math.floor(lo) - 1, Math.ceil(hi) + 1];
})();
const LEVELS1 = [-13, -10, -7, -4, -1];
assert(close(F1(...P1), -7), 'f(2, −1) = −7 is one of the drawn levels');

/** Beat 4: f = x² + 3xy − y² at (1, 2) toward ⟨4, −3⟩. */
const F4 = fn('x^2 + 3xy - y^2');
const P4 = [1, 2];
const V4 = [4, -3];
const DF4 = gradOf(F4, ['2x + 3y', '3x - 2y'], XY, SAMPLES2);
const G4 = gradient(F4, P4).map(snap); // ⟨8, −1⟩
const D4 = snap(dot(G4, unit(V4))); // 7
assert(D4 === 7, 'try-du is PLAN\'s 7');

/** Beat 5: f = xyz at (1, 2, 3) toward ⟨2, −1, 2⟩. */
const F5 = fn('xyz', XYZ);
const P5 = [1, 2, 3];
const V5 = [2, -1, 2];
const DF5 = gradOf(F5, ['yz', 'xz', 'xy'], XYZ, SAMPLES3);
const G5 = gradient(F5, P5).map(snap); // ⟨6, 3, 2⟩
const V5LEN = snap(norm(V5)); // 3
const D5 = dot(G5, unit(V5)); // 13/3
const D5NUM = snap(dot(G5, V5)); // 13
assert(close(D5, 13 / 3), 'du-3d is PLAN\'s 13/3');
const LEVEL5 = F5(...P5); // 6: the level surface through P5

/** Beat 6: f = ln(x² + y²) at (1, 1). */
const F6 = fn('ln(x^2 + y^2)');
const P6 = [1, 1];
const DF6 = gradOf(F6, ['2x/(x^2 + y^2)', '2y/(x^2 + y^2)'], XY, SAMPLES2);
const G6 = gradient(F6, P6).map(snap); // ⟨1, 1⟩
const G6LEN = norm(G6); // √2
const LEVEL6 = F6(...P6); // ln 2
assert(closeV(G6, [1, 1]) && close(LEVEL6, Math.LN2), 'steepest numbers');

/** Beat 7: f = x² + y² at (3, 4). */
const F7 = fn('x^2 + y^2');
const P7 = [3, 4];
const G7 = gradient(F7, P7).map(snap); // ⟨6, 8⟩
const G7LEN = snap(norm(G7)); // 10
const DIR7 = unit(G7); // ⟨3/5, 4/5⟩
const PERP7 = [-DIR7[1], DIR7[0]];
assert(G7LEN === 10 && close(dot(G7, PERP7), 0), 'try-steepest numbers');

/** Beat 9: the gradient from two directional derivatives. */
const B_U = [unit([3, 4]), unit([4, -3])];
const B_D = [5, 0];
/** Solve [u1; u2] g = D (Cramer). */
const B_G = (() => {
  const [[a, b], [c, d]] = B_U;
  const det = a * d - b * c;
  return [(B_D[0] * d - b * B_D[1]) / det, (a * B_D[1] - c * B_D[0]) / det].map(snap);
})();
assert(closeV(B_G, [3, 4]) && B_U.every((u, i) => close(dot(B_G, u), B_D[i])), 'backwards gives ⟨3, 4⟩');
/** The equations with the 5 cleared: 3a + 4b = 25, 4a − 3b = 0. */
const B_ROWS = B_U.map((u, i) => [...u.map((x) => snap(5 * x)), snap(5 * B_D[i])]);

// ---------------------------------------------------------------- workout: polynomial directional derivatives

const VARS = ['x', 'y', 'z'];
/** A polynomial as terms { c, e: [px, py, pz] } over the first k variables. */
function monoText(e, k) {
  return e.slice(0, k).map((p, i) => (p === 0 ? '' : p === 1 ? VARS[i] : `${VARS[i]}^${p}`)).filter(Boolean).join(' ');
}
function polyText(terms, k) {
  let out = '';
  for (const { c, e } of terms) {
    if (c === 0) continue;
    const m = monoText(e, k);
    const a = Math.abs(c);
    const body = m ? `${a === 1 ? '' : a}${m}` : String(a);
    out += out ? ` ${c < 0 ? '-' : '+'} ${body}` : `${c < 0 ? '-' : ''}${body}`;
  }
  return out || '0';
}
function polyDiff(terms, i) {
  return terms.filter(({ e }) => e[i] > 0).map(({ c, e }) => ({ c: c * e[i], e: e.map((p, j) => (j === i ? p - 1 : p)) }));
}
const polyAt = (terms, p) => terms.reduce((s, { c, e }) => s + c * e.reduce((m, q, j) => m * (p[j] ?? 0) ** q, 1), 0);

/** dot/√(len²) as typed text: '13/3', '-10sqrt(3)'. */
function slopeText(d, len2) {
  const r = Math.round(Math.sqrt(len2));
  if (r * r === len2) return ratText(d / r);
  const k = ratText(d / len2);
  const [p, q] = k.split('/');
  const coef = p === '1' ? '' : p === '-1' ? '-' : p;
  return `${coef}sqrt(${len2})${q ? `/${q}` : ''}`;
}

/** One directional-derivative problem: f (terms over k variables), point, direction. */
function duItem({ terms, k, at, dir }) {
  const text = polyText(terms, k);
  const f = fn(text, VARS.slice(0, k));
  const parts = [0, 1, 2].slice(0, k).map((i) => polyText(polyDiff(terms, i), k));
  const G = [0, 1, 2].slice(0, k).map((i) => polyAt(polyDiff(terms, i), at));
  assert(closeV(gradient(f, at), G), `wo gradient of ${text}`);
  const len2 = dir.reduce((s, x) => s + x * x, 0);
  const d = dot(G, dir);
  const key = slopeText(d, len2);
  assert(close(compile(key)(), dot(G, unit(dir))), `wo key ${key}`);
  const tex = toTex(parse(text, { vars: VARS.slice(0, k) }));
  const partsTex = parts.map((t) => toTex(parse(t, { vars: VARS.slice(0, k) })));
  const len = Math.sqrt(len2);
  const lenTex = rootTex(len);
  const ptTex = `(${at.join(', ')})`;
  const dirTex = `\\langle ${dir.join(', ')}\\rangle`;
  const keyTex = toTex(parse(key));
  const products = G.map((x, i) => `(${x})(${dir[i]})`).join(' + ');
  return {
    prompt: `Find the directional derivative of $$f(${VARS.slice(0, k).join(',')}) = ${tex}$$ at $${ptTex}$ in the direction of $${dirTex}$. Give the exact value (\`sqrt\` and fractions work).`,
    answer: { type: 'number', value: key },
    hints: [
      `$\\nabla f = \\left\\langle ${partsTex.join(',\\ ')}\\right\\rangle$. Evaluate it at $${ptTex}$.`,
      `$\\nabla f${ptTex} = ${texVec(G)}$. Now divide the direction by its length, $${lenTex}$.`,
    ],
    solution: [
      `Gradient: $\\nabla f = \\left\\langle ${partsTex.join(',\\ ')}\\right\\rangle$, so $\\nabla f${ptTex} = ${texVec(G)}$.`,
      `The direction must be a unit vector: $|${dirTex}| = ${lenTex}$, so $\\hat u = \\frac{1}{${lenTex}}${dirTex}$.`,
      `$$D_{\\hat u} f${ptTex} = \\nabla f\\cdot\\hat u = \\frac{${products}}{${lenTex}} = \\frac{${d}}{${lenTex}} = ${keyTex}.$$`,
      `Check: the slope can't exceed $|\\nabla f| = ${surdTex(dot(G, G))} \\approx ${norm(G).toFixed(2)}$ in size, and $|${keyTex}| \\approx ${Math.abs(dot(G, unit(dir))).toFixed(3)}$ doesn't.`,
    ],
  };
}

const WO_BASE = {
  k: 3,
  terms: [
    { c: 1, e: [2, 0, 0] }, { c: 1, e: [0, 2, 0] }, { c: 1, e: [0, 0, 2] },
    { c: 1, e: [2, 0, 1] }, { c: -1, e: [0, 2, 1] }, { c: -1, e: [0, 0, 0] },
  ],
  at: [1, 5, 3],
  dir: [1, 1, 1],
};
const WO = duItem(WO_BASE);
assert(close(compile(WO.answer.value)(), -10 * Math.sqrt(3)), 'wo-directional is PLAN\'s −10√3');

const POOL2 = [[2, 1, 0], [1, 2, 0], [2, 0, 0], [0, 2, 0], [1, 1, 0], [3, 0, 0], [0, 3, 0]];
const LIN2 = [[1, 0, 0], [0, 1, 0]];
const DIRS2 = [[3, 4], [4, -3], [-3, 4], [3, -4], [4, 3], [5, 12], [12, -5], [-5, 12]];
const POOL3 = [[1, 1, 0], [0, 1, 1], [1, 0, 1], [2, 0, 0], [0, 2, 0], [0, 0, 2], [2, 0, 1], [0, 2, 1], [1, 1, 1], [1, 0, 2]];
const DIRS3 = [[1, 2, 2], [2, -1, 2], [2, 2, -1], [-2, 1, 2], [2, 3, 6], [6, -2, 3], [3, 6, -2], [2, -2, 1]];

function generateDu(rand) {
  for (;;) {
    const k = rand.pick([2, 3]);
    const pool = k === 2 ? POOL2 : POOL3;
    const picks = rand.shuffle(pool).slice(0, k === 2 ? 2 : 3);
    const terms = picks.map((e) => ({ c: rand.nonzero(-3, 3), e }));
    if (k === 2) terms.push({ c: rand.nonzero(-4, 4), e: rand.pick(LIN2) });
    const at = Array.from({ length: k }, () => rand.int(-2, 3));
    const dir = rand.pick(k === 2 ? DIRS2 : DIRS3);
    const G = [0, 1, 2].slice(0, k).map((i) => polyAt(polyDiff(terms, i), at));
    const d = dot(G, dir);
    if (G.every((x) => x === 0) || d === 0 || Math.abs(d) > 150) continue;
    return duItem({ terms, k, at, dir });
  }
}

// ---------------------------------------------------------------- scene helpers

const CAM = [-35, 20];
/** Beat 5: at the default yaw ∇f = ⟨6, 3, 2⟩ points almost straight at the viewer, so that beat starts turned to show it. */
const CAM5 = [50, 20];

/**
 * Beat 1's rig: a vertical plane through P1 at heading th, the slice it cuts from the surface, the slice's tangent
 * line at P1, and û on the floor. `set(th)` places everything; the slope is ∇f·û.
 */
function headingRig(sp) {
  const [a, b] = P1;
  const z0 = F1(a, b);
  const fz = Z1[0];
  const rig = { th: 0 };
  const dirOf = (th) => [Math.cos(th), Math.sin(th)];
  const planeFn = (u, v) => {
    const [c, s] = dirOf(rig.th);
    const t = (2 * u - 1) * R1;
    return [a + t * c, b + t * s, Z1[0] + v * (Z1[1] - Z1[0])];
  };
  const slicePts = () => {
    const [c, s] = dirOf(rig.th);
    return linspace(-R1, R1, 61).map((t) => [a + t * c, b + t * s, F1(a + t * c, b + t * s)]);
  };
  const tanPts = () => {
    const [c, s] = dirOf(rig.th);
    const D = dot(G1, [c, s]);
    const h = 0.75;
    return [[a - h * c, b - h * s, z0 - h * D], [a + h * c, b + h * s, z0 + h * D]];
  };
  rig.plane = sp.mesh(planeFn, { color: C.yellow, opacity: 0.2, shade: false, res: [4, 4], outline: true, visible: false });
  rig.slice = sp.path(slicePts(), { color: C.yellow, width: 5, bias: 2, visible: false });
  rig.tan = sp.path(tanPts(), { color: C.green, width: 4.5, bias: 3, visible: false });
  rig.dot = sp.point([a, b, z0], { color: C.ink, r: 8, visible: false });
  rig.drop = sp.path([[a, b, fz], [a, b, z0]], { color: C.muted, width: 2.5, dash: true, visible: false });
  rig.u = sp.vector([1, 0, 0], { tail: [a, b, fz], color: C.orange, label: '\\hat u', width: 4.5, visible: false });
  rig.slope = () => dot(G1, dirOf(rig.th));
  rig.set = (th) => {
    rig.th = th;
    rig.plane.setFnNow(planeFn);
    rig.slice.setPoints(slicePts());
    rig.tan.setPoints(tanPts());
    rig.u.setCoords([...dirOf(th).map((x) => 0.6 * x), 0]);
  };
  rig.set(0);
  return rig;
}
const slopeTex = (D, exact) => `D_{\\hat u} f(2,-1) = ${exact ? n(D) : (Math.abs(D) < 0.05 ? 0 : D).toFixed(1)}`;

/** Turn the rig (and the live slope readout) from its heading to th1 on the stage clock. */
function turn(s, o, th1, duration = 1600) {
  const th0 = o.rig.th;
  return s.clock.tween({
    duration,
    update: (t) => {
      o.rig.set(th0 + (th1 - th0) * t);
      o.read.setTex(slopeTex(o.rig.slope(), t === 1 && o.exact));
    },
  });
}

/** The compass-rose readout (beat 3): a live decimal while û turns, the exact value (TeX) once it stops. */
const roseTex = (D, exact) => `D_{\\hat u} f = ${exact ?? (Math.abs(D) < 0.005 ? '0' : D.toFixed(2))}`;
function spin(s, o, angle, duration, exact) {
  const live = s.clock.tween({ duration, update: (t) => t < 1 && o.read.setTex(roseTex(o.d.value())) });
  return s.all(o.d.turnTo(angle, { duration }), live).then(() => o.read.setTex(roseTex(0, exact)));
}

/** The contour plane around P1 (beats 2, 3, 8, 12). */
function mapAroundP1(s, opts) {
  return s.plane({ range: [0.2, 3.8, -2.9, 1.3], step: 1, labels: false, names: ['x', ''], ...opts });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'directional',
  title: 'Directional derivatives and the gradient',
  goals: [
    'Compute $D_{\\hat u}f(\\vec a) = \\lim_{h\\to0}\\frac{f(\\vec a + h\\hat u) - f(\\vec a)}{h} = \\nabla f(\\vec a)\\cdot\\hat u$ for a unit vector $\\hat u$',
    'Know that $\\nabla f$ points in the direction of steepest ascent, with rate $|\\nabla f|$; $-\\nabla f$ is steepest descent; the slope is zero perpendicular to $\\nabla f$',
    'Recover $\\nabla f$ from two directional derivatives',
  ],
  beats: [
    // 1
    {
      id: 'any-direction',
      title: 'A slope for every heading',
      scene(s) {
        const sp = s.space3d({
          x: 680, y: 300, size: 380, aspect: [1, 1, 0.08], axes: false,
          range: [[P1[0] - R1 - 0.2, P1[0] + R1 + 0.2], [P1[1] - R1 - 0.2, P1[1] + R1 + 0.2], Z1],
          ticks: 0, floor: { z: Z1[0] }, yaw: CAM[0], pitch: CAM[1], visible: false,
        });
        const S = sp.surface(F1, { domain: { disk: R1, center: P1 }, color: C.blue, opacity: 0.55, mesh: 8, res: 28, visible: false });
        const rig = headingRig(sp);
        const L = { x: 50, anchor: [0, 0.5] };
        const hero = s.tex(`f(x,y) = ${F1.tex}`, { ...L, y: 70, size: 40, visible: false });
        const at = s.tex('\\text{at } (2,-1)', { ...L, y: 120, size: 32, color: C.muted, visible: false });
        const east = s.tex(`\\text{east: } \\col{orange}{f_x} = ${n(G1[0])}`, { ...L, y: 172, size: 34, visible: false });
        const north = s.tex(`\\text{north: } \\col{teal}{f_y} = ${n(G1[1])}`, { ...L, y: 222, size: 34, visible: false });
        const read = s.tex(slopeTex(0, false), { ...L, y: 282, size: 36, color: C.green, visible: false });
        const card = s.defCard({
          x: 240, y: 330, width: 380, title: 'Directional derivative',
          body: 'For a unit vector $\\hat u$, $D_{\\hat u}f(\\vec a)$ is the limit as $h \\to 0$ of $\\dfrac{f(\\vec a + h\\hat u) - f(\\vec a)}{h}$.',
          visible: false,
        });
        return { sp, S, rig, hero, at, east, north, read, card, exact: false };
      },
      steps: [
        {
          say: 'Stand on this surface above the point $(2,-1)${two, minus one}. Partial derivatives gave you two slopes: facing east, $f_x = -4${f sub x equals minus four}; facing north, $f_y = 7${f sub y equals seven}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.at.fadeIn({ delay: 400 }));
            await s.all(o.S.grow({ duration: 1200 }), o.rig.dot.draw(), o.rig.drop.draw());
            await s.all(o.rig.plane.fadeIn({ shift: [0, 0] }), o.rig.u.grow());
            await s.all(o.rig.slice.draw({ duration: 900 }), o.rig.tan.draw({ duration: 900, delay: 500 }), o.east.write());
            await turn(s, o, Math.PI / 2, 1500);
            await o.north.write();
          },
        },
        {
          say: 'But you can face any direction $\\hat u${u hat}. Slice the surface with the vertical plane facing that way, and take the slope of that slice.',
          do: async (s, o) => {
            await o.read.fadeIn();
            await turn(s, o, Math.PI / 2 - TAU, 5200);
          },
        },
        {
          say: 'Facing the direction of $\\langle 3, -4\\rangle${the vector three, minus four}, the slice goes downhill at a slope of $-8${minus eight}. That slope is the directional derivative, defined by the limit on this card.',
          do: async (s, o) => {
            o.exact = true;
            await turn(s, o, TH_U1 - TAU, 1400);
            await s.all(o.hero.fadeOut(), o.at.fadeOut(), o.east.fadeOut(), o.north.fadeOut());
            await o.read.moveTo(o.read.state.x, 90, { duration: 600 });
            await o.card.reveal();
            await o.sp.orbit(35, 4500);
          },
        },
      ],
    },

    // 2
    {
      id: 'du-formula',
      title: 'The formula',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem', y: 95, width: 860, title: false,
          body: 'If $f$ is differentiable at $\\vec a$ and $\\hat u$ is a **unit** vector, then $D_{\\hat u} f(\\vec a) = \\nabla f(\\vec a)\\cdot\\hat u$.',
          visible: false,
        });
        const pad = s.scratch({ x: 40, y: 165, w: 470, h: 405, title: `$f = ${F1.tex}$`, visible: false });
        const p = mapAroundP1(s, { x: 730, y: 370, width: 340, visible: false });
        const map = p.contours(F1, LEVELS1, { ramp: false, color: C.muted, width: 2, visible: false });
        const d = p.directional(F1, P1, { angle: TH_U1, gscale: 0.2, ulen: 1, uLabel: '\\hat u', gColor: C.purple, projection: false, readout: false, visible: false });
        return { card, pad, p, map, d };
      },
      steps: [
        {
          say: 'Here is the shortcut. For a differentiable $f${f} and a unit vector $\\hat u${u hat}, the directional derivative is the gradient dotted with $\\hat u${u hat}. First the gradient: at $(2,-1)${two, minus one} it is $\\langle -4, 7\\rangle${the vector minus four, seven}.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.pad.reveal();
            await o.pad.add(`\\nabla f = \\left\\langle ${DF1[0].tex},\\ ${DF1[1].tex}\\right\\rangle`, { tex: true });
            await o.pad.add(`\\nabla f(2,-1) = ${vec(G1)}`, { tex: true, color: 'blue' });
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await o.map.draw({ duration: 900 });
          },
        },
        {
          say: 'Next, turn the direction into a unit vector. $\\langle 3, -4\\rangle${the vector three, minus four} has length five, so $\\hat u = \\langle \\frac35, -\\frac45\\rangle${u hat is three fifths, minus four fifths}.',
          do: async (s, o) => {
            await o.pad.add(`|\\langle 3,-4\\rangle| = ${n(V1LEN)}`, { tex: true, color: 'blue' });
            await o.pad.add(dfrac(`\\hat u = ${vec(U1)}`), { tex: true, color: 'blue' });
            await o.d.draw();
          },
        },
        {
          say: 'Dot them: minus twelve fifths, minus twenty-eight fifths, which is $-8${minus eight}. Negative, so facing that way you walk downhill.',
          do: async (s, o) => {
            await o.pad.add(dfrac(`D_{\\hat u} f = ${n(TERMS1[0])} ${TERMS1[1] < 0 ? '-' : '+'} ${n(Math.abs(TERMS1[1]))} = \\col{green}{${n(D1)}}`), { tex: true });
          },
        },
      ],
    },

    // 3
    {
      id: 'compass-rose',
      title: 'The circle of slopes',
      scene(s) {
        const L = { x: 50, anchor: [0, 0.5] };
        const r1 = s.tex('D_{\\hat u} f = \\nabla f\\cdot\\hat u', { ...L, y: 80, size: 38, visible: false });
        const r2 = s.tex('= |\\nabla f|\\cos\\varphi\\ \\ (|\\hat u| = 1)', { ...L, y: 145, size: 34, visible: false });
        const rMax = s.tex(`\\varphi = 0:\\ \\ \\col{green}{|\\nabla f| = ${rootTex(G1LEN)}}`, { ...L, y: 225, size: 34, visible: false });
        const capMax = s.text('steepest ascent', { ...L, y: 270, size: 30, color: C.green, visible: false });
        const rZero = s.tex('\\varphi = 90^\\circ:\\ \\ 0', { ...L, y: 325, size: 34, visible: false });
        const capZero = s.text('along a level curve', { ...L, y: 368, size: 30, color: C.muted, visible: false });
        const rMin = s.tex(`\\varphi = 180^\\circ:\\ \\ \\col{red}{-${rootTex(G1LEN)}}`, { ...L, y: 420, size: 34, visible: false });
        const capMin = s.text('steepest descent', { ...L, y: 465, size: 30, color: C.red, visible: false });
        const p = s.plane({ x: 690, y: 310, width: 430, range: [0.7, 3.3, -2.15, 0.85], step: 1, labels: false, names: ['x', 'y'], visible: false });
        const map = p.contours(F1, LEVELS1, { ramp: false, color: C.muted, width: 2, visible: false });
        const d = p.directional(F1, P1, { angle: TH_U1, gscale: 0.17, ulen: 0.75, uLabel: '\\hat u', gColor: C.purple, negColor: C.red, polarPlot: true, readout: false, visible: false });
        const read = s.tex(roseTex(D1), { ...L, y: 535, size: 34, visible: false });
        return { r1, r2, rMax, capMax, rZero, capZero, rMin, capMin, p, map, d, read };
      },
      steps: [
        {
          say: 'Why is the gradient so important? A dot product is the lengths times the cosine of the angle between, and $\\hat u${u hat} has length one, so $D_{\\hat u} f = |\\nabla f|\\cos\\varphi${D u hat f equals the length of grad f times cosine phi}, with $\\varphi${phi} the angle from the gradient to $\\hat u${u hat}. Turn $\\hat u${u hat} all the way around, lay each slope along it, and the tips trace out this circle.',
          do: async (s, o) => {
            await s.all(o.r1.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await s.all(o.r2.write(), o.map.draw({ duration: 800 }), o.d.draw(), o.read.fadeIn());
            await spin(s, o, TH_U1 + TAU, 4200, n(D1));
          },
        },
        {
          say: 'It is biggest when $\\hat u${u hat} points along the gradient. That direction is the steepest ascent, and the slope there is $|\\nabla f| = \\sqrt{65}${the length of grad f, root sixty-five}.',
          do: async (s, o) => {
            await spin(s, o, TH_G1 + TAU, 1600, rootTex(G1LEN));
            await s.all(o.rMax.write(), o.capMax.fadeIn());
          },
        },
        {
          say: 'A quarter turn from the gradient, the slope is zero: you walk along the level curve. Zero slope in one direction doesn\'t make this a critical point, though: the gradient here is still $\\sqrt{65}${root sixty-five} long.',
          do: async (s, o) => {
            await spin(s, o, TH_G1 + TAU + Math.PI / 2, 1300, '0');
            await s.all(o.rZero.write(), o.capZero.fadeIn());
          },
        },
        {
          say: 'Face straight against the gradient and the slope is most negative, $-\\sqrt{65}${minus root sixty-five}: the steepest descent.',
          do: async (s, o) => {
            await spin(s, o, TH_G1 + TAU + Math.PI, 1300, `-${rootTex(G1LEN)}`);
            await s.all(o.rMin.write(), o.capMin.fadeIn());
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-compass',
      kind: 'lab',
      title: 'Turning the direction in the lab',
      say: 'Here is the surface explorer from the lab, on the contour map. Turn the direction and watch the slope run around the circle of slopes.',
      prompt: 'The lab\u2019s **surface explorer** computes $D_{\\hat u} f = \\nabla f \\cdot \\hat u$ for any direction $\\theta$ you choose: turn $\\hat u$ and watch the slope trace the circle from the board.',
      tool: 'surface',
      hide: ['presets', 'f', 'X', 'Y', 'x0', 'y0', 'tangent', 'crit'],
      example: {
        values: { f: 'x^2 y + 3y', X: ['0', '4'], Y: ['-3', '1'], x0: 2, y0: -1, theta: 307, view: 'contour', dir: true, tangent: false, crit: false },
        steps: [
          { note: 'At $(2, -1)$, $\\nabla f = \\langle -4, 7\\rangle$. With $\\theta = 307^\\circ$, $\\hat u$ is about the direction of $\\langle 3, -4\\rangle$, and $D_{\\hat u} f \\approx -8$: downhill.' },
          { note: 'Turn $\\hat u$ to $\\theta = 120^\\circ$, almost along $\\nabla f$: the slope is nearly its largest, $|\\nabla f| = \\sqrt{65} \\approx 8.06$.', values: { theta: 120 } },
        ],
      },
      task: {
        prompt: 'Turn $\\hat u$ (the $\\theta$ slider) until the slope $D_{\\hat u} f$ is $0$.',
        start: { values: { theta: 120 } },
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (typeof r.dirDeriv !== 'number') return false;
          if (!h.sameExpr(v.f, 'x^2 y + 3y', ['x', 'y']) || !h.near(r.x0, 2, 1e-3) || !h.near(r.y0, -1, 1e-3)) return 'Keep $f = x^2 y + 3y$ at the point $(2, -1)$.';
          if (Math.abs(r.dirDeriv) < 0.15) return true;
          return `The slope is $${r.dirDeriv.toFixed(2)}$ at $\\theta = ${Math.round(r.theta)}^\\circ$. ${r.dirDeriv > 0 ? 'Still uphill' : 'Downhill'}: keep turning.`;
        },
        hint: 'The slope is $|\\nabla f|\\cos\\varphi$: it is zero when $\\hat u$ is perpendicular to $\\nabla f$, about $90^\\circ$ away from $120^\\circ$.',
        solution: { values: { theta: 30 }, note: 'At $\\theta = 30^\\circ$ (or $210^\\circ$), $\\hat u$ is perpendicular to $\\nabla f = \\langle -4, 7\\rangle$ (which points at about $119.7^\\circ$), so $D_{\\hat u} f \\approx 0$.' },
        success: '**Slope zero.** $\\hat u$ is perpendicular to $\\nabla f = \\langle -4, 7\\rangle$, so it runs along the level curve: on the map it is tangent to the contour through the point.',
      },
    },

    // 4
    {
      id: 'try-du',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Gradient, unit vector, dot.',
      prompt: `For $f(x,y) = ${F4.tex}$, find $D_{\\hat u} f(1,2)$ in the direction of $\\langle ${V4.join(', ')}\\rangle$.`,
      answer: { type: 'number', value: ratText(D4) },
      hint: `$\\nabla f = \\langle ${DF4[0].tex},\\ ${DF4[1].tex}\\rangle$. And $\\langle ${V4.join(', ')}\\rangle$ has length ${n(norm(V4))}.`,
      solution: [
        `$\\nabla f = \\langle ${DF4[0].tex},\\ ${DF4[1].tex}\\rangle$, so $\\nabla f(1,2) = ${vec(G4)}$.`,
        `$|\\langle ${V4.join(', ')}\\rangle| = ${n(norm(V4))}$, so $\\hat u = ${vec(unit(V4))}$.`,
        `$D_{\\hat u} f(1,2) = ${vec(G4)}\\cdot${vec(unit(V4))} = \\frac{${G4[0] * V4[0]} + ${G4[1] * V4[1]}}{${n(norm(V4))}} = ${n(D4)}$. (Forgetting to divide by ${n(norm(V4))} gives $${n(dot(G4, V4))}$.)`,
      ],
    },

    // 5
    {
      id: 'du-3d',
      title: 'Three variables, same recipe',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 50, w: 470, h: 470, title: `$f(x,y,z) = ${F5.tex}$ at $(1,2,3)$`, visible: false });
        const sp = s.space3d({ x: 715, y: 300, size: 330, range: [[0, 2.8], [0, 3.4], [0, 4.4]], floor: true, ticks: 1, yaw: CAM5[0], pitch: CAM5[1], visible: false });
        const lvl = sp.surface((x, y) => LEVEL5 / (x * y), {
          domain: { region: (x, y) => x * y >= LEVEL5 / 4.3, bounds: [0.35, 2.7, 0.35, 3.3] },
          color: C.blue, opacity: 0.3, mesh: 6, res: 26, visible: false,
        });
        const P = sp.point(P5, { color: C.ink, visible: false });
        const gs = 0.3;
        const g = sp.vector(G5.map((x) => gs * x), { tail: P5, color: C.purple, label: '\\nabla f', visible: false });
        const u = sp.vector(unit(V5).map((x) => 1.5 * x), { tail: P5, color: C.orange, label: '\\hat u', visible: false });
        const tag = s.text(`level surface $xyz = ${n(LEVEL5)}$`, { x: 715, y: 55, size: 30, color: C.blue, visible: false });
        return { pad, sp, lvl, P, g, u, tag };
      },
      steps: [
        {
          say: 'Three variables, same recipe. For $f = xyz${f equals x y z} the gradient is $\\langle yz, xz, xy\\rangle${the vector y z, x z, x y}, and at $(1,2,3)${one, two, three} that is $\\langle 6, 3, 2\\rangle${the vector six, three, two}.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.sp.draw());
            await o.pad.add(`\\nabla f = \\langle ${DF5.map((g) => g.tex).join(',\\ ')}\\rangle`, { tex: true });
            await s.all(o.pad.add(`\\nabla f(1,2,3) = ${vec(G5)}`, { tex: true, color: 'blue' }), o.P.draw());
            await o.g.grow();
          },
        },
        {
          say: 'The direction $\\langle 2, -1, 2\\rangle${the vector two, minus one, two} has length three: root of four plus one plus four. Divide by three.',
          do: async (s, o) => {
            await o.pad.add(`|\\langle 2,-1,2\\rangle| = \\sqrt{9} = ${n(V5LEN)}`, { tex: true, color: 'blue' });
            await o.pad.add(dfrac(`\\hat u = ${vec(unit(V5))}`), { tex: true, color: 'blue' });
            await o.u.grow();
          },
        },
        {
          say: 'Dot: twelve minus three plus four, over three, which is thirteen thirds. Notice the gradient sticks straight out of the level surface through the point. More on that next time.',
          do: async (s, o) => {
            await o.pad.add(dfrac(`D_{\\hat u} f = \\frac{12 - 3 + 4}{${n(V5LEN)}} = \\col{green}{${texNum(D5)}}`), { tex: true });
            await s.all(o.lvl.grow({ duration: 1200 }), o.tag.fadeIn());
            await o.sp.orbit(30, 4500);
          },
        },
      ],
    },

    // 6
    {
      id: 'steepest',
      title: 'Steepest ascent',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${F6.tex}`, { ...L, y: 80, size: 38, visible: false });
        const r1 = s.tex(`\\nabla f = \\left\\langle ${DF6[0].tex}, ${DF6[1].tex}\\right\\rangle`, { ...L, y: 160, size: 30, visible: false });
        const r2 = s.tex(`\\nabla f(1,1) = ${vec(G6)}`, { ...L, y: 240, size: 34, visible: false });
        const r3 = s.tex(`\\text{direction: } \\frac{1}{\\sqrt2}${vec(G6)}`, { ...L, y: 315, size: 34, visible: false });
        const r4 = s.tex(`\\text{max rate: } \\col{green}{|\\nabla f| = \\sqrt{2}}`, { ...L, y: 390, size: 34, visible: false });
        const r5 = s.tex(`\\text{fastest decrease: } \\col{red}{-\\sqrt{2}}`, { ...L, y: 465, size: 34, visible: false });
        const p = s.plane({ x: 710, y: 300, width: 400, range: [-2.4, 2.9, -2.4, 2.9], step: 1, labels: false, names: ['x', 'y'], visible: false });
        const map = p.contours(F6, [-1, 0, 1, 1.5], { labels: [0, 1], visible: false });
        const tan = p.line({ through: P6, dir: [-G6[1], G6[0]] }, { color: C.muted, width: 2.5, dash: true, visible: false });
        const pt = p.point(P6, { color: C.ink, visible: false });
        const g = p.vector(G6, { tail: P6, color: C.purple, label: '\\nabla f', visible: false });
        const ng = p.vector(G6.map((x) => -x), { tail: P6, color: C.red, label: '-\\nabla f', visible: false });
        return { hero, r1, r2, r3, r4, r5, p, map, tan, pt, g, ng };
      },
      steps: [
        {
          say: 'Take $f = \\ln(x^2 + y^2)${f equals the natural log of x squared plus y squared} at $(1,1)${one, one}. Its gradient there is $\\langle 1, 1\\rangle${the vector one, one}, so the direction of greatest increase is $\\langle 1, 1\\rangle${one, one} divided by its length.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await s.all(o.map.draw({ duration: 900 }), o.r1.write());
            await s.all(o.r2.write(), o.pt.draw());
            await s.all(o.g.grow(), o.r3.write());
          },
        },
        {
          say: 'The greatest rate is the gradient\'s length, $\\sqrt2${root two}. And look at the picture: the arrow crosses the level circle through the point at a right angle.',
          do: async (s, o) => {
            await o.r4.write();
            await s.all(o.map.highlight(LEVEL6, { color: C.blue }), o.tan.draw());
          },
        },
        {
          say: 'The fastest decrease is the opposite direction, at rate $-\\sqrt2${minus root two}: straight toward the origin, where the circles shrink.',
          do: async (s, o) => {
            await s.all(o.ng.grow(), o.r5.write());
          },
        },
      ],
    },

    // 7
    {
      id: 'try-steepest',
      kind: 'try',
      title: 'Select TWO',
      say: 'An exam-style question. Exactly two of these are true.',
      prompt: `$f(x,y) = ${F7.tex}$ at the point $(3,4)$. Select the **TWO** correct statements.`,
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 640, height: 570, range: [-0.5, 6.7, -0.5, 6.7], labels: false, names: ['x', 'y'] });
        p.contours(F7, [9, 25, 49], { labels: [9, 49], labelSize: 56, width: 5 });
        p.point(P7, { color: C.ink, r: 12 });
        p.label(P7, '(3,4)', { size: 60, anchor: 'below left' });
      },
      answer: { type: 'multi', value: ['dir', 'rate'] },
      choices: [
        { id: 'dir', label: `The unit vector in the direction of greatest increase is $${vec(DIR7)}$.`, why: `$\\nabla f(3,4) = ${vec(G7)}$; divided by its length ${n(G7LEN)} that is $${vec(DIR7)}$.` },
        { id: 'rate', label: `The maximum rate of increase is $${n(G7LEN)}$.`, why: `The maximum rate is $|\\nabla f| = |${vec(G7)}| = ${n(G7LEN)}$.` },
        { id: 'rate2', label: `The maximum rate of increase is $${n(G7LEN ** 2)}$.`, why: `That's $|\\nabla f|^2$: $6^2 + 8^2$ without the square root.` },
        { id: 'perp', label: `The rate of change is zero in the direction $${vec(DIR7)}$.`, why: `The rate is zero perpendicular to the gradient: along $${vec(PERP7)}$. Along $${vec(DIR7)}$ the rate is the maximum.` },
        { id: 'dir2', label: `The unit vector in the direction of greatest increase is $${vec(G7)}$.`, why: `$${vec(G7)}$ points the right way, but it is ${n(G7LEN)} long, not $1$: divide by ${n(G7LEN)} to get $${vec(DIR7)}$.` },
      ],
      hint: '$\\nabla f = \\langle 2x, 2y\\rangle$. Its direction is the steepest way up; its length is the steepest rate.',
      solution: [
        `$\\nabla f = \\langle 2x, 2y\\rangle$, so $\\nabla f(3,4) = ${vec(G7)}$ with length $\\sqrt{36 + 64} = ${n(G7LEN)}$.`,
        `Greatest increase: the unit vector $${vec(DIR7)}$ (straight away from the origin, across the circles). Its rate: $${n(G7LEN)}$.`,
        `The rate is zero perpendicular to the gradient, along $\\pm${vec(PERP7)}$, tangent to the circle through $(3,4)$.`,
      ],
    },

    // 8
    {
      id: 'mistake-normalize',
      title: 'The trap: not normalizing',
      scene(s) {
        const L = { x: 50, anchor: [0, 0.5] };
        const bad = s.tex(`${vec(G1)}\\cdot\\langle 3,-4\\rangle = ${n(D1RAW)}`, { ...L, y: 120, size: 34, color: C.yellow, visible: false });
        const why = s.text(`⟨3, −4⟩ is ${n(V1LEN)} units long, so the "slope" comes out ${n(V1LEN)} times too big.`, { ...L, y: 265, size: 30, width: 470, align: 'left', visible: false });
        const good = s.tex(`${vec(G1)}\\cdot${vec(U1)} = \\col{green}{${n(D1)}}`, { ...L, y: 390, size: 34, visible: false });
        const stamp = s.stamp(`×${n(V1LEN)}`, { x: 510, y: 120, size: 34, color: 'red', rotate: -8 });
        const rule = s.text('Normalize first, always.', { ...L, y: 480, size: 32, color: C.green, visible: false });
        const p = mapAroundP1(s, { x: 735, y: 300, width: 330, range: [1.2, 5.8, -6.2, 0.4], visible: false });
        const v = p.vector(V1, { tail: P1, color: C.yellow, label: '\\vec v', visible: false });
        const u = p.vector(U1, { tail: P1, color: C.orange, visible: false });
        const uLab = p.label([P1[0] + U1[0], P1[1] + U1[1]], '\\hat u', { color: C.orange, size: 36, anchor: 'above right', visible: false });
        const pt = p.point(P1, { color: C.ink, visible: false });
        return { bad, why, good, stamp, rule, p, v, u, uLab, pt };
      },
      steps: [
        {
          say: 'Here\'s the trap: dotting the gradient with the raw direction $\\langle 3, -4\\rangle${three, minus four} instead of the unit vector. You get minus twelve minus twenty-eight: $-40${minus forty}.',
          do: async (s, o) => {
            await o.bad.write();
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }), o.pt.draw());
            await o.v.grow();
          },
        },
        {
          say: 'That is exactly five times the true slope, because the arrow you dotted with is five units long. A slope can\'t depend on how long an arrow you happened to draw.',
          do: async (s, o) => {
            await o.stamp.slam();
            await s.all(o.why.fadeIn(), o.u.grow(), o.uLab.draw({ delay: 500 }));
            await s.strike(o.bad, { color: 'red' });
          },
        },
        {
          say: 'With the unit vector you get the real slope, $-8${minus eight}. Normalize first, always.',
          do: async (s, o) => {
            await o.good.write();
            await o.rule.fadeIn();
          },
        },
      ],
    },

    // 9
    {
      id: 'backwards',
      title: 'Running it backwards',
      scene(s) {
        const L = { x: 50, anchor: [0, 0.5] };
        const hero = s.tex('\\nabla f = \\langle a, b\\rangle = \\;?', { ...L, y: 80, size: 40, visible: false });
        const m1 = s.tex(`D_{\\hat u_1} f = ${B_D[0]},\\ \\ \\hat u_1 = ${vec(B_U[0])}`, { ...L, y: 160, size: 30, visible: false });
        const m2 = s.tex(`D_{\\hat u_2} f = ${B_D[1]},\\ \\ \\hat u_2 = ${vec(B_U[1])}`, { ...L, y: 260, size: 30, visible: false });
        const e1 = s.tex(`${B_ROWS[0][0]}a + ${B_ROWS[0][1]}b = ${B_ROWS[0][2]}`, { ...L, y: 355, size: 36, color: C.blue, visible: false });
        const e2 = s.tex(`${B_ROWS[1][0]}a - ${-B_ROWS[1][1]}b = ${B_ROWS[1][2]}`, { ...L, y: 415, size: 36, color: C.blue, visible: false });
        const ans = s.tex(`\\nabla f = \\col{green}{${vec(B_G)}}`, { ...L, y: 500, size: 40, visible: false });
        const p = s.plane({ x: 715, y: 300, width: 380, range: [-2, 4.6, -2.6, 4.6], step: 1, labels: false, names: ['x', 'y'], visible: false });
        const o0 = p.point([0, 0], { color: C.ink, visible: false });
        const g = p.vector(B_G, { color: C.purple, label: '\\nabla f', visible: false });
        const perp = p.line({ through: [0, 0], dir: B_U[1] }, { color: C.muted, width: 2, dash: true, visible: false });
        const u1 = p.vector(B_U[0].map((x) => 1.6 * x), { color: C.orange, label: '\\hat u_1', visible: false });
        const u2 = p.vector(B_U[1].map((x) => 1.6 * x), { color: C.teal, label: '\\hat u_2', visible: false });
        return { hero, m1, m2, e1, e2, ans, p, o0, u1, u2, g, perp };
      },
      steps: [
        {
          say: 'Now run it backwards. You don\'t know the gradient, but you measured two slopes: five in one direction, and zero in a perpendicular direction.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }), o.o0.draw());
            await s.all(o.m1.write(), o.u1.grow());
            await s.all(o.m2.write(), o.u2.grow());
          },
        },
        {
          say: 'Each directional derivative is one linear equation in $a${a} and $b${b}. Clear the fifths: $3a + 4b = 25${three a plus four b equals twenty-five}, and $4a - 3b = 0${four a minus three b equals zero}.',
          do: async (s, o) => {
            await o.e1.write();
            await o.e2.write();
          },
        },
        {
          say: 'Solve: the gradient is $\\langle 3, 4\\rangle${the vector three, four}. Two independent directions always pin it down. And it fits the picture: zero slope along the second direction means the gradient is perpendicular to it.',
          do: async (s, o) => {
            await o.ans.write();
            await s.all(o.perp.draw(), o.g.grow());
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-directional',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full problem in three variables. Gradient, evaluate, normalize, dot.',
      ...WO,
      generate: generateDu,
    },

    // 11
    {
      id: 'cp-gradient',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why does the gradient point uphill as steeply as possible?',
      prompt: 'Why does $\\nabla f$ point in the direction of steepest ascent, and why is the steepest slope $|\\nabla f|$?',
      points: [
        '$D_{\\hat u} f = \\nabla f\\cdot\\hat u = |\\nabla f|\\cos\\varphi$, where $\\varphi$ is the angle between $\\nabla f$ and $\\hat u$ (and $|\\hat u| = 1$).',
        'This is largest when $\\cos\\varphi = 1$, i.e. $\\varphi = 0$: $\\hat u$ points along $\\nabla f$.',
        'The largest value is then $|\\nabla f|$.',
        'The opposite direction ($\\varphi = \\pi$) gives the most negative slope, $-|\\nabla f|$; perpendicular directions give $0$.',
      ],
    },

    // 12
    {
      id: 'summary-directional',
      title: 'What you have now',
      scene(s) {
        const L = { x: 50, anchor: [0, 0.5] };
        const r1 = s.tex('D_{\\hat u} f = \\nabla f\\cdot\\hat u,\\ \\ |\\hat u| = 1', { ...L, y: 150, size: 36, visible: false });
        const c1 = s.text('gradient, normalize, dot', { ...L, y: 210, size: 30, color: C.muted, visible: false });
        const r2 = s.tex('\\text{steepest ascent: along } \\nabla f', { ...L, y: 300, size: 32, visible: false });
        const r3 = s.tex('\\text{steepest slope: } |\\nabla f|', { ...L, y: 355, size: 32, visible: false });
        const next = s.text('Next: gradients and level sets', { ...L, y: 470, size: 32, color: C.muted, visible: false });
        const p = s.plane({ x: 730, y: 300, width: 360, range: [0.7, 3.3, -2.15, 0.85], step: 1, labels: false, names: ['x', 'y'], visible: false });
        const map = p.contours(F1, LEVELS1, { ramp: false, color: C.muted, width: 2, visible: false });
        const d = p.directional(F1, P1, { angle: TH_U1, gscale: 0.17, ulen: 0.75, uLabel: '\\hat u', gColor: C.purple, negColor: C.red, polarPlot: true, readout: false, visible: false });
        return { r1, c1, r2, r3, next, p, map, d };
      },
      steps: [
        {
          say: 'For the slope in any direction: find the gradient, make the direction a unit vector, and dot.',
          do: async (s, o) => {
            await s.all(o.r1.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await s.all(o.c1.fadeIn(), o.map.draw({ duration: 800 }), o.d.draw());
          },
        },
        {
          say: 'The gradient points the steepest way up, and its length is that steepest slope. Next: what the gradient has to do with level curves and surfaces.',
          do: async (s, o) => {
            await s.all(o.r2.write(), o.r3.write({ delay: 500 }), o.d.turnTo(TH_G1, { duration: 1800 }));
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
