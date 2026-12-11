/**
 * Lecture 21 · Global extrema (Workbook 3.5). Design: calc3/PLAN.md § 21.
 * Every function is typed once as text and read with core/expr.js; the critical points, the edge functions, every
 * candidate value on stage and every answer key are computed (and checked against the closed forms the narration
 * speaks) below. A mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { bisect, diff, gradient, hessian, linspace, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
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
  if (!ok) throw new Error(`global-extrema.js: ${what}`);
}
const near = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
const pt = (p) => `(${p.map(n).join(', ')})`;
const SAMPLES = linspace(0, 3, 13);
const isCritical = (f, p) => gradient(f, p).every((g) => Math.abs(g) < 1e-6);
const det2 = (H) => H[0][0] * H[1][1] - H[0][1] * H[1][0];
/** The vertex of a one-variable quadratic g on [a, b] (where g′ = 0). */
const vertex = (g, a, b) => bisect((t) => diff(g, t), a, b);
/** Max and min of f over a list of candidate points, by value. */
function extremes(f, pts) {
  const vals = pts.map((p) => f(...p));
  const hi = Math.max(...vals);
  const lo = Math.min(...vals);
  return { hi, lo, his: pts.filter((p, i) => near(vals[i], hi)), los: pts.filter((p, i) => near(vals[i], lo)) };
}
/** Brute force: f sampled densely over a region (a membership test on a grid, plus an optional rim curve on [0, 1]) never beats the claimed extremes. */
function bruteCheck(f, inside, box, hi, lo, what, rim) {
  const [x0, x1, y0, y1] = box;
  const vals = [];
  for (const x of linspace(x0, x1, 121)) for (const y of linspace(y0, y1, 121)) if (inside(x, y)) vals.push(f(x, y));
  if (rim) for (const t of linspace(0, 1, 721)) vals.push(f(...rim(t)));
  const mx = Math.max(...vals);
  const mn = Math.min(...vals);
  assert(mx <= hi + 1e-9 && mn >= lo - 1e-9 && hi - mx < 0.05 && mn - lo < 0.05, `${what}: brute force ${mn}..${mx} vs ${lo}..${hi}`);
}
const circle = (R) => (t) => [R * Math.cos(TAU * t), R * Math.sin(TAU * t)];

/** Camera conventions (PLAN): the default view. The saddle panels turn 50° further: from the default view the x-axis name sits on a minimum. */
const CAM = [-35, 20];
const SADDLE_YAW = CAM[0] + 50;

// ---------------------------------------------------------------- data

/** Beat 1: three domains. */
const BOWL = fn('x^2 + y^2');
const HALF_BOWL = fn('(x^2 + y^2)/2');
/** The unbounded panel is cut at height HALF_TOP; its dot climbs the diagonal to just under the cut. */
const HALF_TOP = 2.2;
const HALF_DOT = Math.sqrt(0.95 * HALF_TOP);
assert(HALF_BOWL(HALF_DOT, HALF_DOT) < HALF_TOP, 'unbounded panel dot under the cut');
const SADDLE = fn('x^2 - y^2');
const EVT_MAX = [[1, 0], [-1, 0]];
const EVT_MIN = [[0, 1], [0, -1]];
{
  const onRim = linspace(0, TAU, 73).map((t) => [Math.cos(t), Math.sin(t)]);
  const e = extremes(SADDLE, [...onRim, [0, 0]]);
  assert(near(e.hi, 1) && near(e.lo, -1) && EVT_MAX.every((p) => near(SADDLE(...p), e.hi)) && EVT_MIN.every((p) => near(SADDLE(...p), e.lo)), 'saddle on the closed disk');
}

/** Beats 3, 4: f = x² + y² − 2x on the disk of radius 2. */
const DISK_F = fn('x^2 + y^2 - 2x');
const DISK_R = 2;
const DISK_CP = [1, 0];
assert(isCritical(DISK_F, DISK_CP), 'disk interior critical point');
const DISK_IN = DISK_F(...DISK_CP); // −1
const RIM = (t) => [DISK_R * Math.cos(t), DISK_R * Math.sin(t)];
const RIM_G = fn('4 - 4cos(t)', ['t']);
assert(linspace(0, TAU, 25).every((t) => near(DISK_F(...RIM(t)), RIM_G(t))), 'f on the rim is 4 − 4 cos t');
const RIM_MIN_T = 0;
const RIM_MAX_T = Math.PI;
const RIM_LO = RIM_G(RIM_MIN_T); // 0
const RIM_HI = RIM_G(RIM_MAX_T); // 8
const DISK_MAX_P = RIM(RIM_MAX_T).map((v) => Math.round(v)); // (−2, 0)
const DISK_MIN_P = RIM(RIM_MIN_T).map((v) => Math.round(v)); // (2, 0)
const DISK_TOP = RIM(Math.PI / 2).map((v) => Math.round(v)); // (0, 2)
bruteCheck(DISK_F, (x, y) => x * x + y * y <= 4, [-2, 2, -2, 2], RIM_HI, DISK_IN, 'disk example', circle(DISK_R));
assert(near(DISK_F(...DISK_MAX_P), RIM_HI) && RIM_LO > DISK_IN, 'disk example extremes');
/** ∇f is linear (f is quadratic): each partial is its Hessian row · (x, y) plus the gradient at the origin. */
const DISK_H = hessian(DISK_F, [0, 0]).map((r) => r.map((v) => Math.round(v)));
const DISK_G0 = gradient(DISK_F, [0, 0]).map((v) => Math.round(v));
assert([[0, 0], [1, -2], [-1.5, 0.5]].every((p) => gradient(DISK_F, p).every((g, i) => near(g, DISK_H[i][0] * p[0] + DISK_H[i][1] * p[1] + DISK_G0[i], 1e-5))), 'disk gradient is linear');
const DISK_GRAD_TEX = `\\langle ${DISK_G0.map((g, i) => toTex(parse(poly([[DISK_H[i][0], 'x'], [DISK_H[i][1], 'y'], [g, '']]), { vars: XY }))).join(',\\ ')} \\rangle`;
const RIM_TEX = `\\langle ${n(DISK_R)}\\cos t,\\ ${n(DISK_R)}\\sin t \\rangle`;
/** The rim function's derivative: 4 − 4 cos t gives k sin t, k read off at t = π/2. */
const RIM_D = fn(poly([[Math.round(diff(RIM_G, Math.PI / 2)), 'sin(t)']]), ['t']);
assert(linspace(0, TAU, 25).every((t) => near(diff(RIM_G, t), RIM_D(t), 1e-5)), 'rim derivative is k sin t');

/** Beats 5, 6, 8: f = x² + y² − 2x − 4y on [0, 3]². */
const SQ_F = fn('x^2 + y^2 - 2x - 4y');
const SQ_N = 3;
const SQ_CP = [1, 2];
assert(isCritical(SQ_F, SQ_CP), 'square interior critical point');
const SQ_IN = SQ_F(...SQ_CP); // −5
/** Each edge: the fixed coordinate, the one-variable function (typed), and the point at parameter s. */
const SQ_EDGES = [
  { name: 'y = 0', g: fn('x^2 - 2x', ['x']), v: 'x', at: (s) => [s, 0] },
  { name: 'x = 0', g: fn('y^2 - 4y', ['y']), v: 'y', at: (s) => [0, s] },
  { name: 'y = 3', g: fn('x^2 - 2x - 3', ['x']), v: 'x', at: (s) => [s, SQ_N] },
  { name: 'x = 3', g: fn('y^2 - 4y + 3', ['y']), v: 'y', at: (s) => [SQ_N, s] },
].map((e) => {
  assert(SAMPLES.every((s) => near(SQ_F(...e.at(s)), e.g(s))), `square edge ${e.name}`);
  const s = vertex(e.g, 0, SQ_N);
  const p = e.at(s).map((v) => Math.round(v));
  assert(near(SQ_F(...p), e.g(s)), `square edge ${e.name} vertex`);
  return { ...e, s, p, val: e.g(s) };
});
const SQ_CORNERS = [[0, 0], [SQ_N, 0], [SQ_N, SQ_N], [0, SQ_N]];
const SQ_CANDS = [SQ_CP, ...SQ_EDGES.map((e) => e.p), ...SQ_CORNERS];
const SQ_EXT = extremes(SQ_F, SQ_CANDS); // max 3 at (3, 0), min −5 at (1, 2)
bruteCheck(SQ_F, () => true, [0, 3, 0, 3], SQ_EXT.hi, SQ_EXT.lo, 'square example');
const SQ_MAX_P = SQ_EXT.his[0];
assert(SQ_EXT.his.length === 1 && SQ_EXT.los.length === 1 && near(SQ_EXT.lo, SQ_IN), 'square: one max, interior min');
const EDGE0 = SQ_EDGES[1]; // x = 0: the blanks beat
/** Its derivative 2y − 2s (g is a monic quadratic with vertex s), and the completed square (y − s)² + g(s), with g(s) < 0. */
const EDGE0_D = toTex(parse(poly([[2, 'y'], [-2 * EDGE0.s, '']]), { vars: ['y'] }));
assert([0, 1, 3].every((y) => near(diff(EDGE0.g, y), 2 * y - 2 * EDGE0.s, 1e-5)) && EDGE0.val < 0 && [0, 1, 3].every((y) => near(EDGE0.g(y), (y - EDGE0.s) ** 2 + EDGE0.val)), 'x = 0 edge: derivative and completed square');

/** Beat 7: f = xy − x − y + 3 on the triangle (0,0), (4,0), (0,4). */
const TRI_F = fn('xy - x - y + 3');
const TRI_N = 4;
const TRI_CP = [1, 1];
assert(isCritical(TRI_F, TRI_CP), 'triangle interior critical point');
const TRI_IN = TRI_F(...TRI_CP); // 2
const TRI_D = det2(hessian(TRI_F, TRI_CP)); // −1: a saddle
assert(near(TRI_D, -1, 1e-5), 'triangle Hessian D = −1');
const TRI_EDGES = [
  { name: 'y = 0', g: fn('3 - x', ['x']), at: (s) => [s, 0] },
  { name: 'x = 0', g: fn('3 - y', ['y']), at: (s) => [0, s] },
  { name: `y = ${TRI_N} - x`, g: fn('-x^2 + 4x - 1', ['x']), at: (s) => [s, TRI_N - s] },
];
TRI_EDGES.forEach((e) => assert(linspace(0, 4, 9).every((s) => near(TRI_F(...e.at(s)), e.g(s))), `triangle edge ${e.name}`));
const HYP_S = vertex(TRI_EDGES[2].g, 0, TRI_N);
const HYP_P = TRI_EDGES[2].at(HYP_S).map((v) => Math.round(v)); // (2, 2)
const TRI_CORNERS = [[0, 0], [TRI_N, 0], [0, TRI_N]];
const TRI_EXT = extremes(TRI_F, [TRI_CP, HYP_P, ...TRI_CORNERS]); // max 3 twice, min −1 twice
bruteCheck(TRI_F, (x, y) => x + y <= TRI_N + 1e-9, [0, 4, 0, 4], TRI_EXT.hi, TRI_EXT.lo, 'triangle example', (t) => [TRI_N * t, TRI_N * (1 - t)]);
assert(TRI_EXT.his.length === 2 && TRI_EXT.los.length === 2 && TRI_IN < TRI_EXT.hi && TRI_IN > TRI_EXT.lo, 'triangle: two maxima, two minima, saddle in between');

// ---------------------------------------------------------------- workout: f = ax² + by² + cy on a disk

/** Clean polynomial text from [coefficient, monomial] pairs: [[2, 'x^2'], [-1, 'y^2'], [6, 'y']] → '2x^2 - y^2 + 6y'. */
function poly(terms) {
  let out = '';
  for (const [k, m] of terms) {
    if (Math.abs(k) < 1e-12) continue;
    const mag = Math.abs(k);
    const body = m ? `${mag === 1 ? '' : n(mag)}${m}` : n(mag);
    out += out ? (k < 0 ? ` - ${body}` : ` + ${body}`) : k < 0 ? `-${body}` : body;
  }
  return out || '0';
}
const polyTex = (terms, vars) => toTex(parse(poly(terms), { vars }));
/** √m in TeX, simplified (√15, 2√3, 4). */
function radTex(m) {
  let out = 1;
  let inside = Math.round(m);
  for (let k = 2; k * k <= inside; k++) while (inside % (k * k) === 0) [out, inside] = [out * k, inside / (k * k)];
  return inside === 1 ? String(out) : `${out === 1 ? '' : out}\\sqrt{${inside}}`;
}

function globalItem({ a, b, c, R }) {
  const ftext = poly([[a, 'x^2'], [b, 'y^2'], [c, 'y']]);
  const f = fn(ftext);
  const R2 = R * R;
  const hTerms = [[a * R2, ''], [b - a, 'y^2'], [c, 'y']];
  const h = fn(poly(hTerms), ['y']);
  const hTex = polyTex(hTerms, ['y']);
  assert(linspace(-R, R, 9).every((y) => near(f(Math.sqrt(R2 - y * y), y), h(y))), `wo-global boundary ${ftext}`);
  const cands = [];
  const y0 = -c / (2 * b);
  const inside = y0 * y0 < R2;
  if (inside) {
    assert(isCritical(f, [0, y0]), `wo-global critical point ${ftext}`);
    cands.push({ tex: `(0, ${n(y0)})`, v: f(0, y0) });
  }
  const ys = -c / (2 * (b - a));
  const vert = ys * ys < R2;
  const xs2 = R2 - ys * ys;
  if (vert) cands.push({ tex: `(\\pm ${radTex(xs2)}, ${n(ys)})`, v: h(ys) });
  cands.push({ tex: `(0, ${R})`, v: h(R) }, { tex: `(0, ${-R})`, v: h(-R) });
  const hi = Math.max(...cands.map((k) => k.v));
  const lo = Math.min(...cands.map((k) => k.v));
  bruteCheck(f, (x, y) => x * x + y * y <= R2, [-R, R, -R, R], hi, lo, `wo-global ${ftext} on radius ${R}`, circle(R));
  const at = (v) => cands.filter((k) => near(k.v, v)).map((k) => k.tex).join(',\\ ');
  const fTex = f.tex;
  const table = cands.map((k) => `$${k.tex}$: $f = ${n(k.v)}$`).join('; ');
  return {
    prompt: `Find the global maximum and minimum of $$f(x, y) = ${fTex}$$ on the closed disk $x^2 + y^2 \\le ${R2}$. Enter them as $\\langle \\text{max}, \\text{min} \\rangle$.`,
    answer: { type: 'vector', value: [String(Math.round(hi)), String(Math.round(lo))] },
    hints: [
      `Interior first: solve $f_x = 0$ and $f_y = 0$. On the boundary circle, substitute $x^2 = ${R2} - y^2$ so that $f$ depends on $y$ alone.`,
      `On the boundary $y$ runs from $${-R}$ to $${R}$: check the vertex of the one-variable function **and** the endpoints $y = \\pm ${R}$.`,
    ],
    solution: [
      `**Interior.** $f_x = ${n(2 * a)}x = 0$ gives $x = 0$; $f_y = ${polyTex([[2 * b, 'y'], [c, '']], ['y'])} = 0$ gives $y = ${n(y0)}$. ${inside ? `The point $(0, ${n(y0)})$ is inside the disk, and $f(0, ${n(y0)}) = ${n(f(0, y0))}$.` : `The point $(0, ${n(y0)})$ is outside the disk: no interior candidate.`}`,
      `**Boundary.** On $x^2 + y^2 = ${R2}$, put $x^2 = ${R2} - y^2$: $$f = ${a === 1 ? '' : a === -1 ? '-' : n(a)}(${R2} - y^2) ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : n(Math.abs(b))}y^2 ${c < 0 ? '-' : '+'} ${n(Math.abs(c))}y = ${hTex}, \\qquad ${-R} \\le y \\le ${R}.$$ ${vert ? `Its derivative $${polyTex([[2 * (b - a), 'y'], [c, '']], ['y'])}$ is zero at $y = ${n(ys)}$, where $x = \\pm\\sqrt{${R2} - ${n(ys * ys)}} = \\pm ${radTex(xs2)}$ and $f = ${n(h(ys))}$.` : `Its vertex lies outside $[${-R}, ${R}]$, so only the endpoints matter.`} The endpoints $y = \\pm ${R}$ (where $x = 0$) give $f = ${n(h(R))}$ and $f = ${n(h(-R))}$.`,
      `**Compare.** ${table}. The global maximum is $${n(hi)}$ at $${at(hi)}$; the global minimum is $${n(lo)}$ at $${at(lo)}$.`,
      'Check: the extreme value theorem promises both exist, since $f$ is continuous and the closed disk is closed and bounded; a dense sample of $f$ over the disk finds nothing outside this range.',
    ],
  };
}
const WO_BASE = { a: 2, b: -1, c: 6, R: 4 };
const WO_GLOBAL = globalItem(WO_BASE);
assert(WO_GLOBAL.answer.value.join() === '35,-40', `wo-global is not PLAN's ⟨35, −40⟩: ${WO_GLOBAL.answer.value}`);

/** A clean random variant: integer critical point and boundary vertex, both inside, integer values. */
function drawGlobal(rand) {
  for (let i = 0; i < 400; i++) {
    const a = rand.pick([1, 2, 3, -1, -2]);
    const b = rand.pick([-1, -2, 1, 2, 3]);
    const c = 2 * rand.pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
    const R = rand.pick([2, 3, 4, 5]);
    if (a === b) continue;
    const y0 = -c / (2 * b);
    const ys = -c / (2 * (b - a));
    if (!Number.isInteger(y0) || !Number.isInteger(ys) || y0 * y0 >= R * R || ys * ys >= R * R || ys === 0) continue;
    return { a, b, c, R };
  }
  return WO_BASE;
}

// ---------------------------------------------------------------- scene helpers

/** The square of beats 5 and 8: plane, contour map, region, edges, the critical point and candidates. */
function squareScene(s, { x = 690, y = 300, width = 430, shown = false } = {}) {
  const v = !shown ? { visible: false } : {};
  const p = s.plane({ x, y, width, range: [-0.7, 3.7, -0.7, 3.7], labels: false, names: ['x', 'y'], ...v });
  const map = p.contours(SQ_F, [-4, -3, -2, -1, 0, 1, 2], { domain: [0, SQ_N, 0, SQ_N], width: 2.5, ...v });
  const R = p.region({ x: [0, SQ_N], y: [0, SQ_N] }, { color: C.blue, ...v });
  const edges = SQ_EDGES.map((e) => p.parametric((t) => e.at(t * SQ_N), { t: [0, 1], color: C.yellow, width: 6, visible: false }));
  const cp = p.critical(SQ_CP, 'min', { ...v });
  const verts = SQ_EDGES.map((e) => p.point(e.p, { color: C.orange, r: 8, visible: false }));
  const corners = SQ_CORNERS.map((c) => p.point(c, { color: C.teal, r: 8, visible: false }));
  return { p, map, R, edges, cp, verts, corners };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'global-extrema',
  title: 'Global extrema',
  goals: [
    'Tell a global (absolute) maximum or minimum from a local one, and state the extreme value theorem: a continuous $f$ on a closed and bounded set attains both',
    'Find global extrema on a closed bounded region: interior critical points, the boundary as one-variable problems (endpoints and corners included), then compare values',
  ],
  beats: [
    // 1
    {
      id: 'evt',
      title: 'When must a max exist?',
      scene(s) {
        const mk = (x, range, extra = {}) => s.space3d({ x, y: 185, size: 230, range, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false, ...extra });
        const A = mk(170, [[-1.2, 1.2], [-1.2, 1.2], [0, 1.3]]);
        const open = A.surface(BOWL, { domain: { disk: 0.995 }, color: C.blue, opacity: 0.35, mesh: false, outline: false, res: 24, visible: false });
        const ghost = open.ghostLines({ n: [8, 5], color: C.blue, visible: false });
        const rim = A.path(linspace(0, TAU, 65).map((t) => [Math.cos(t), Math.sin(t), 1]), { color: C.yellow, width: 3, dash: true, visible: false });
        const dotA = open.point(0.3, 0, { color: C.yellow, visible: false });
        const tagA = A.label3d([-1, 0, 1], 'f \\to 1', { size: 30, color: C.yellow, anchor: 'above right', backing: true, visible: false });
        const B = mk(480, [[-2, 2], [-2, 2], [0, HALF_TOP]]);
        const up = B.surface(HALF_BOWL, { domain: [-2, 2, -2, 2], color: C.blue, opacity: 0.6, mesh: 6, res: 24, visible: false });
        const dotB = up.point(0.2, 0.15, { color: C.yellow, visible: false });
        const Cc = mk(775, [[-1.2, 1.2], [-1.2, 1.2], [-1.2, 1.2]], { y: 200, size: 215, yaw: SADDLE_YAW });
        const closed = Cc.surface(SADDLE, { domain: { disk: 1 }, color: C.blue, opacity: 0.8, mesh: 6, res: 24, visible: false });
        const hi = EVT_MAX.map(([x, y]) => Cc.point([x, y, SADDLE(x, y)], { color: C.green, r: 7, visible: false }));
        const lo = EVT_MIN.map(([x, y]) => Cc.point([x, y, SADDLE(x, y)], { color: C.red, r: 7, visible: false }));
        const caps = [
          ['open disk: no max', 170],
          ['unbounded: no max', 480],
          ['closed and bounded', 775],
        ].map(([t, x]) => s.text(t, { x, y: 350, size: 30, visible: false }));
        const card = s.defCard({
          kind: 'theorem',
          title: 'Extreme value theorem',
          y: 480,
          width: 880,
          body: 'If $f$ is **continuous** on a **closed and bounded** set $D$, then $f$ attains a global maximum and a global minimum on $D$.',
          visible: false,
        });
        return { A, open, ghost, rim, dotA, tagA, B, up, dotB, Cc, closed, hi, lo, caps, card };
      },
      steps: [
        {
          say: 'Take the bowl $x^2 + y^2${x squared plus y squared} on the open unit disk, the disk without its edge. Walk outward and the value creeps toward one, but the edge is missing, so it never gets there. No maximum.',
          do: async (s, o) => {
            await o.A.draw();
            await s.all(o.open.grow({ duration: 1000 }), o.ghost.draw({ delay: 500 }), o.caps[0].fadeIn({ delay: 500 }));
            await s.all(o.rim.draw({ duration: 900 }), o.dotA.fadeIn(), o.tagA.fadeIn({ delay: 500 }));
            await o.dotA.slide([0.97, 0], { duration: 2000 });
          },
        },
        {
          say: 'On the whole plane, a function can grow forever. This bowl keeps rising past any height you name. Again, no maximum.',
          do: async (s, o) => {
            await o.B.draw();
            await s.all(o.up.grow({ duration: 1400 }), o.caps[1].fadeIn({ delay: 400 }));
            await o.dotB.fadeIn();
            await o.dotB.slide([HALF_DOT, HALF_DOT], { duration: 2400 });
          },
        },
        {
          say: 'Now a closed and bounded set: the disk with its edge. The saddle $x^2 - y^2${x squared minus y squared} over it reaches a highest value, one, and a lowest value, minus one, both on the rim.',
          do: async (s, o) => {
            await o.Cc.draw();
            await s.all(o.closed.grow({ duration: 1200 }), o.caps[2].fadeIn({ delay: 400 }));
            await s.all(...o.hi.map((m) => m.draw()));
            await s.all(...o.lo.map((m) => m.draw()));
          },
        },
        {
          say: 'That\'s the extreme value theorem. Continuous on a closed and bounded set, and the global max and min both exist. Our job today is finding them.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.Cc.orbit(360, 6000);
          },
        },
      ],
    },

    // 2
    {
      id: 'method',
      title: 'Interior, boundary, compare',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const head = s.text('On a closed, bounded region D:', { ...L, y: 90, size: 32, visible: false });
        const rows = [
          ['1. Interior: solve $\\nabla f = \\vec 0$', C.blue],
          ['2. Boundary: one variable', C.orange],
          ['(ends and corners too)', C.orange, 36],
          ['3. Compare every value', C.green],
        ].map(([t, c, dx = 0], i) => s.text(t, { ...L, x: L.x + dx, y: 175 + 62 * i, size: 32, color: c, visible: false }));
        const note = s.text('largest = max, smallest = min', { ...L, y: 445, size: 30, color: C.muted, visible: false });
        const p = s.plane({ x: 745, y: 300, width: 340, range: [-2.2, 2.2, -2.2, 2.2], labels: false, names: ['x', 'y'], visible: false });
        const blob = (th) => 1.55 - 0.2 * Math.cos(3 * th);
        const R = p.region({ theta: [0, TAU], r: [blob] }, { color: C.blue, visible: false });
        const cp = p.critical([-0.7, -0.9], 'min', { label: '\\nabla f = \\vec 0', visible: false });
        const edge = p.parametric((t) => [blob(t) * Math.cos(t), blob(t) * Math.sin(t)], { t: [0, TAU], color: C.orange, width: 6, visible: false });
        const m = p.mover(edge, { t: 0.4, velocity: false, color: C.orange, visible: false });
        return { head, rows, note, p, R, cp, edge, m };
      },
      steps: [
        {
          say: 'Inside the region, a global max or min is also a local one. So if $f${f} is differentiable there, its gradient is zero: look for critical points.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.head.fadeIn());
            await o.R.draw();
            await s.all(o.rows[0].fadeIn(), o.cp.draw({ delay: 300 }));
          },
        },
        {
          say: 'On the boundary the gradient doesn\'t have to vanish: the region just stops there. So walk along the edge and treat $f${f} as a function of one variable, checking the ends of every piece.',
          do: async (s, o) => {
            await s.all(o.edge.draw({ duration: 1200 }), o.rows[1].fadeIn(), o.rows[2].fadeIn({ delay: 400 }));
            await o.m.draw();
            await o.m.moveT(0.4 + TAU * 0.75, { duration: 3000 });
          },
        },
        {
          say: 'Then compare the values of every candidate. The largest is the global max, the smallest is the global min. No second derivative test needed.',
          do: async (s, o) => {
            await o.rows[3].fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 3
    {
      id: 'disk-example',
      title: 'On a disk',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${DISK_F.tex},\\ \\ x^2 + y^2 \\le ${DISK_R * DISK_R}`, { ...L, y: 70, size: 30, visible: false });
        const rows = [
          `${DISK_GRAD_TEX} = \\vec 0`,
          `\\col{blue}{${pt(DISK_CP)}}:\\ \\ f = ${n(DISK_IN)}`,
          `\\vec r(t) = ${RIM_TEX}`,
          `\\col{orange}{f(\\vec r(t)) = ${RIM_G.tex}}`,
          `\\col{green}{\\text{max } {${n(RIM_HI)}} \\text{ at } ${pt(DISK_MAX_P)}}`,
          `\\col{red}{\\text{min } {${n(DISK_IN)}} \\text{ at } ${pt(DISK_CP)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: 150 + 62 * i, size: 32, visible: false }));
        const sp = s.space3d({ x: 735, y: 215, size: 300, range: [[-2.3, 2.3], [-2.3, 2.3], [-1.2, 8.4]], aspect: [1, 1, 0.42], floor: true, ticks: 0, yaw: 60, pitch: 18, visible: false });
        const S = sp.surface(DISK_F, { domain: { disk: DISK_R }, colorBy: 'height', opacity: 0.55, mesh: 6, res: 28, visible: false });
        const cpDot = sp.point([...DISK_CP, DISK_IN], { color: C.blue, r: 8, visible: false });
        const rimC = sp.curve((t) => [...RIM(t), RIM_G(t)], { t: [0, TAU], color: C.orange, width: 5, visible: false });
        const mk = rimC.marker(0, { visible: false });
        const hiDot = sp.point([...DISK_MAX_P, RIM_HI], { color: C.green, r: 9, visible: false });
        const loDot = sp.point([...DISK_CP, DISK_IN], { color: C.red, r: 9, visible: false });
        const ax = s.axes({ x: 700, y: 460, width: 400, height: 130, range: [0, TAU, -1.5, 9], labels: false, names: ['t', 'f'], visible: false });
        const gr = ax.graph(RIM_G, { domain: [0, TAU], color: C.orange, visible: false });
        const km = ax.marker(0, { graph: gr, color: C.orange, visible: false });
        const ticks = [
          ax.label([Math.PI, 0], '\\pi', { size: 30, anchor: 'below', visible: false }),
          ax.label([TAU, 0], '2\\pi', { size: 30, anchor: 'below left', visible: false }),
          ax.label([Math.PI, RIM_HI], n(RIM_HI), { size: 30, anchor: 'above left', offset: [-12, -10], color: C.green, visible: false }),
        ];
        return { hero, rows, sp, S, cpDot, rimC, mk, hiDot, loDot, ax, gr, km, ticks };
      },
      steps: [
        {
          say: 'Find the global extrema of $f = x^2 + y^2 - 2x${f equals x squared plus y squared minus two x} on the disk of radius two. Inside: the gradient is zero only at $(1, 0)${one, zero}, where $f = -1${f equals minus one}.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.sp.draw());
            await o.S.grow({ duration: 1300 });
            await o.rows[0].write();
            await s.all(o.rows[1].write(), o.cpDot.draw());
          },
        },
        {
          say: 'On the boundary circle, put in $x = 2\\cos t${x equals two cosine t} and $y = 2\\sin t${y equals two sine t}. Then $f${f} becomes $4 - 4\\cos t${four minus four cosine t}, a function of one variable. It\'s smallest, zero, at $t = 0${t equals zero}, and largest, eight, at $t = \\pi${t equals pi}.',
          do: async (s, o) => {
            await s.all(o.rows[2].write(), o.ax.draw({ duration: 600 }), o.ticks[0].fadeIn(), o.ticks[1].fadeIn());
            await s.all(o.rows[3].write(), o.mk.draw(), o.km.draw());
            await s.all(o.rimC.trace({ marker: o.mk, duration: 3600 }), o.km.slideTo(TAU, { duration: 3600 }), o.gr.draw({ duration: 3600 }));
            await s.all(o.mk.moveT(RIM_MAX_T, { duration: 1500 }), o.km.slideTo(RIM_MAX_T, { duration: 1500 }));
            await o.ticks[2].fadeIn();
          },
        },
        {
          say: 'Now compare all three candidates: minus one inside, zero and eight on the rim. The global max is eight at $(-2, 0)${minus two, zero}, and the global min is minus one at $(1, 0)${one, zero}.',
          do: async (s, o) => {
            await s.all(o.rows[4].write(), o.hiDot.draw());
            await s.all(o.rows[5].write(), o.loDot.draw());
            await o.sp.orbit(-30, 3500);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-candidates',
      kind: 'try',
      title: 'Your turn',
      say: 'Which points on that boundary circle are candidates?',
      prompt: `For $f = ${DISK_F.tex}$ on $x^2 + y^2 \\le ${DISK_R * DISK_R}$, the boundary gives $f(\\vec r(t)) = ${RIM_G.tex}$ with $\\vec r(t) = ${RIM_TEX}$. Select **all** the points the boundary contributes as candidates.`,
      figure(s) {
        const p = s.plane({ x: 480, y: 310, width: 880, height: 540, range: [-5.2, 5.2, -3, 3.4], labels: false });
        p.parametric((t) => RIM(t), { t: [0, TAU], color: C.orange, width: 5 });
        [[DISK_MIN_P, 'above right'], [DISK_MAX_P, 'above left'], [DISK_TOP, 'above right'], [DISK_CP, 'below', [-10, 8]]].forEach(([q, anchor, offset]) => {
          p.point(q, { color: C.ink, r: 10 });
          p.label(q, pt(q), { size: 52, anchor, offset });
        });
      },
      answer: { type: 'multi', value: ['20', 'm20'] },
      choices: [
        { id: '20', label: `$${pt(DISK_MIN_P)}$`, why: `Right: $t = 0$, where $${RIM_G.tex}$ is smallest ($f = ${n(RIM_LO)}$).` },
        { id: 'm20', label: `$${pt(DISK_MAX_P)}$`, why: `Right: $t = \\pi$, where $${RIM_G.tex}$ is largest ($f = ${n(RIM_HI)}$).` },
        { id: '02', label: `$${pt(DISK_TOP)}$`, why: `$f = ${n(DISK_F(...DISK_TOP))}$ there: $t = \\pi/2$ is neither the max nor the min of $${RIM_G.tex}$.` },
        { id: '10', label: `$${pt(DISK_CP)}$`, why: 'That point is a candidate, but it comes from the interior, not from the boundary.' },
      ],
      hint: `Where is $${RIM_G.tex}$ largest and smallest on $[0, 2\\pi]$? Its derivative is $${RIM_D.tex}$.`,
      solution: [
        `On the circle $f(\\vec r(t)) = ${RIM_G.tex}$. Its derivative $${RIM_D.tex}$ is zero at $t = 0$ and $t = \\pi$ (the ends $0$ and $2\\pi$ are the same point).`,
        `$t = 0$ is $${pt(DISK_MIN_P)}$ with $f = ${n(RIM_LO)}$; $t = \\pi$ is $${pt(DISK_MAX_P)}$ with $f = ${n(RIM_HI)}$. Those are the boundary candidates.`,
        `$${pt(DISK_CP)}$ is a candidate too, but from the interior. All together: global max $${n(RIM_HI)}$, global min $${n(DISK_IN)}$.`,
      ],
    },

    // 5
    {
      id: 'square-example',
      title: 'On a square: edges and corners',
      scene(s) {
        const q = squareScene(s);
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${SQ_F.tex}`, { ...L, y: 70, size: 34, visible: false });
        const sub = s.tex(`0 \\le x \\le ${SQ_N},\\ \\ 0 \\le y \\le ${SQ_N}`, { ...L, y: 120, size: 30, color: C.muted, visible: false });
        const inRow = s.tex(`\\col{blue}{\\text{inside } ${pt(SQ_CP)}}:\\ \\ \\part{mn}{${n(SQ_IN)}}`, { ...L, y: 180, size: 32, visible: false });
        const edgeRows = SQ_EDGES.map((e, i) => s.tex(`\\col{orange}{${e.name}}:\\ ${e.g.tex} \\to ${n(e.val)}`, { ...L, y: 240 + 54 * i, size: 30, visible: false }));
        const cornerRow = s.tex(`\\col{teal}{\\text{corners}}:\\ ${SQ_CORNERS.map((c) => (near(SQ_F(...c), SQ_EXT.hi) ? `\\part{mx}{${n(SQ_F(...c))}}` : n(SQ_F(...c)))).join(',\\ ')}`, { ...L, y: 465, size: 30, visible: false });
        const result = s.tex(`\\col{green}{\\text{max } {${n(SQ_EXT.hi)}} \\text{ at } ${pt(SQ_MAX_P)}},\\ \\col{red}{\\text{min } {${n(SQ_EXT.lo)}}}`, { ...L, y: 535, size: 32, visible: false });
        const vlabels = SQ_EDGES.map((e) => q.p.label(e.p, n(e.val), { size: 30, color: C.orange, anchor: e.p[1] === 0 ? 'below right' : e.p[1] === SQ_N ? 'above right' : e.p[0] === 0 ? 'above left' : 'above right', visible: false }));
        const clabels = SQ_CORNERS.map((c) => q.p.label(c, n(SQ_F(...c)), { size: 30, color: C.teal, anchor: `${c[1] === 0 ? 'below' : 'above'} ${c[0] === 0 ? 'left' : 'right'}`, visible: false }));
        const cpLabel = q.p.label(SQ_CP, n(SQ_IN), { size: 30, color: C.blue, anchor: 'above right', offset: [12, -12], visible: false });
        return { ...q, hero, sub, inRow, edgeRows, cornerRow, result, vlabels, clabels, cpLabel };
      },
      steps: [
        {
          say: 'Now $f = x^2 + y^2 - 2x - 4y${f equals x squared plus y squared minus two x minus four y} on the square from zero to three. Inside, the gradient vanishes only at $(1, 2)${one, two}, where $f${f} is minus five.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write(), o.sub.fadeIn());
            await s.all(o.R.draw({ duration: 800 }), o.map.draw({ duration: 1000 }));
            await s.all(o.cp.draw(), o.inRow.write(), o.cpLabel.fadeIn({ delay: 400 }));
          },
        },
        {
          say: 'The boundary has four edges. On each one, a variable is fixed and $f${f} is a parabola in the other. Check its vertex, and its endpoints: those are the corners.',
          do: async (s, o) => {
            for (let i = 0; i < SQ_EDGES.length; i++) {
              await s.all(o.edges[i].draw({ duration: 600 }), o.edgeRows[i].write({ duration: 700 }));
              await s.all(o.verts[i].draw(), o.vlabels[i].fadeIn(), o.edges[i].fadeOut({ delay: 300 }));
            }
            await s.all(...o.corners.map((c) => c.draw()), ...o.clabels.map((c) => c.fadeIn()), o.cornerRow.write());
          },
        },
        {
          say: 'Line up every value. The largest is three, at the corner $(3, 0)${three, zero}. The smallest is minus five, at the interior point.',
          do: async (s, o) => {
            await o.result.write();
            await s.all(s.ring([o.cornerRow, 'mx'], { color: 'green' }), s.ring([o.inRow, 'mn'], { color: 'red' }), o.corners[SQ_CORNERS.findIndex((c) => near(SQ_F(...c), SQ_EXT.hi))].flash({ color: C.green }), o.cp.flash({ color: C.red }));
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-edge',
      kind: 'blanks',
      title: 'One edge, by hand',
      say: 'Do one edge yourself: set x to zero and minimize what\'s left.',
      prompt: `For $f(x, y) = ${SQ_F.tex}$ on the square $0 \\le x, y \\le ${SQ_N}$, restrict to the edge $x = 0$. Type the one-variable function (in $y$), its minimum on the edge, and where it happens.`,
      lines: [
        [
          'x = 0:\\quad f = ',
          { id: 'g', answer: { type: 'expr', value: EDGE0.g.text, vars: ['y'] }, hint: 'Substitute $x = 0$ into every term.' },
        ],
        [
          '\\text{minimum } ',
          { id: 'min', answer: { type: 'number', value: n(EDGE0.val) }, hint: `Complete the square, or set the derivative $${EDGE0_D}$ to zero.` },
          '\\ \\text{ at } y = ',
          { id: 'y', answer: { type: 'number', value: n(EDGE0.s) }, hint: 'Where is the derivative zero?' },
        ],
      ],
      solution: [
        `With $x = 0$ the terms $x^2$ and $-2x$ vanish: $f(0, y) = ${EDGE0.g.tex}$ for $0 \\le y \\le ${SQ_N}$.`,
        `Its derivative $${EDGE0_D}$ is zero at $y = ${n(EDGE0.s)}$, where $f = ${n(EDGE0.val)}$. The endpoints give $f(0, 0) = ${n(SQ_F(0, 0))}$ and $f(0, ${SQ_N}) = ${n(SQ_F(0, SQ_N))}$, both larger.`,
        `Check by completing the square: $${EDGE0.g.tex} = (y - ${n(EDGE0.s)})^2 - ${n(-EDGE0.val)}$, smallest when $y = ${n(EDGE0.s)}$.`,
      ],
    },

    // 7
    {
      id: 'triangle-example',
      title: 'A saddle inside a triangle',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${TRI_F.tex}`, { ...L, y: 70, size: 36, visible: false });
        const sub = s.text(`on the triangle ${TRI_CORNERS.map((c) => `(${c.map(n).join(',')})`).join(', ')}`, { ...L, y: 118, size: 30, color: C.muted, visible: false });
        const rows = [
          `\\col{purple}{${pt(TRI_CP)}}:\\ f = ${n(TRI_IN)},\\ D = ${n(Math.round(TRI_D))}`,
          `\\col{orange}{y = 0}:\\ ${TRI_EDGES[0].g.tex}`,
          `\\col{orange}{x = 0}:\\ ${TRI_EDGES[1].g.tex}`,
          `\\col{orange}{${TRI_EDGES[2].name}}:\\ ${TRI_EDGES[2].g.tex}`,
          `\\col{green}{\\text{max } {${n(TRI_EXT.hi)}}}:\\ ${TRI_EXT.his.map(pt).join(',\\ ')}`,
          `\\col{red}{\\text{min } {${n(TRI_EXT.lo)}}}:\\ ${TRI_EXT.los.map(pt).join(',\\ ')}`,
        ].map((t, i) => s.tex(t, { ...L, y: 185 + 62 * i, size: 30, visible: false }));
        const sp = s.space3d({ x: 700, y: 315, size: 310, range: [[0, 4.4], [0, 4.4], [-1.4, 3.6]], floor: true, ticks: 1, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(TRI_F, { domain: { x: [0, TRI_N], y: [0, (x) => TRI_N - x] }, color: C.blue, opacity: 0.65, mesh: 6, res: 28, visible: false });
        const shadow = sp.region({ x: [0, TRI_N], y: [0, (x) => TRI_N - x] }, { color: C.blue, opacity: 0.18, visible: false });
        const tp = sp.tangentPlane(S, TRI_CP, { extent: 0.8, color: C.purple, lines: false, visible: false });
        const edgeCurves = TRI_EDGES.map((e) => sp.curve((t) => [...e.at(t), TRI_F(...e.at(t))], { t: [0, TRI_N], color: C.orange, width: 5, visible: false }));
        const hiDots = TRI_EXT.his.map((q) => sp.point([...q, TRI_F(...q)], { color: C.green, r: 8, visible: false }));
        const loDots = TRI_EXT.los.map((q) => sp.point([...q, TRI_F(...q)], { color: C.red, r: 8, visible: false }));
        return { hero, sub, rows, sp, S, shadow, tp, edgeCurves, hiDots, loDots };
      },
      steps: [
        {
          say: 'Here\'s $f = xy - x - y + 3${f equals x y minus x minus y plus three} on a triangle. Inside, the gradient is zero at $(1, 1)${one, one}, value two. But the Hessian there has $D = -1${D equals minus one}: it\'s a saddle. Flat, yet not an extremum. It stays on the list anyway; comparing will sort it out.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.sub.fadeIn());
            await s.all(o.shadow.fadeIn(), o.S.grow({ duration: 1300 }));
            await s.all(o.tp.draw(), o.rows[0].write({ delay: 300 }));
          },
        },
        {
          say: 'The two legs are easy: on $y = 0${y equals zero}, $f = 3 - x${f equals three minus x}, and on $x = 0${x equals zero}, $f = 3 - y${f equals three minus y}. On the slanted edge, substitute $y = 4 - x${y equals four minus x}: you get a downward parabola, with its top at $(2, 2)${two, two}.',
          do: async (s, o) => {
            await s.all(o.edgeCurves[0].draw({ duration: 900 }), o.rows[1].write());
            await s.all(o.edgeCurves[1].draw({ duration: 900 }), o.rows[2].write());
            await s.all(o.edgeCurves[2].draw({ duration: 1200 }), o.rows[3].write());
          },
        },
        {
          say: 'Compare. The max, three, happens twice: at the origin and at $(2, 2)${two, two}. The min, minus one, also happens twice, at the far corners. The saddle\'s value, two, is neither.',
          do: async (s, o) => {
            await s.all(o.rows[4].write(), ...o.hiDots.map((d) => d.draw()));
            await s.all(o.rows[5].write(), ...o.loDots.map((d) => d.draw()));
            await o.sp.orbit(55, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'mistake-interior-only',
      title: 'The trap: stopping at the critical points',
      scene(s) {
        const q = squareScene(s, { x: 715, shown: true });
        const L = { x: 45, anchor: [0, 0.5] };
        const bad = s.tex(`\\nabla f = \\vec 0:\\ ${pt(SQ_CP)},\\ f = ${n(SQ_IN)}`, { ...L, y: 150, size: 32, visible: false });
        const claim = s.tex(`\\text{so max} = \\text{min} = {${n(SQ_IN)}}\\,?`, { ...L, y: 225, size: 34, color: C.yellow, visible: false });
        const fix = s.text('The max is on the boundary, where the gradient is not zero.', { ...L, y: 360, size: 30, width: 430, align: 'left', visible: false });
        const good = s.tex(`\\col{green}{\\text{max } {${n(SQ_EXT.hi)}} \\text{ at } ${pt(SQ_MAX_P)}}`, { ...L, y: 470, size: 34, visible: false });
        const hiDot = q.p.point(SQ_MAX_P, { color: C.green, r: 10, visible: false });
        const hiLab = q.p.label(SQ_MAX_P, n(SQ_EXT.hi), { size: 32, color: C.green, anchor: 'below left', visible: false });
        const gHere = q.p.vector(gradient(SQ_F, SQ_MAX_P).map((v) => v / 8), { tail: SQ_MAX_P, color: C.purple, visible: false });
        return { ...q, bad, claim, fix, good, hiDot, hiLab, gHere };
      },
      steps: [
        {
          say: 'Here\'s the trap: you find the one critical point, compute minus five, and stop. Then minus five would be both the max and the min, as if $f${f} were constant. It isn\'t.',
          do: async (s, o) => {
            await o.bad.write();
            await o.claim.write();
            await s.ring(o.cp, { color: 'yellow' });
            await s.strike(o.claim, { color: 'red' });
          },
        },
        {
          say: 'The maximum, three, sits on the boundary at the corner $(3, 0)${three, zero}. The gradient there isn\'t zero at all; the square simply ends. Always check the boundary.',
          do: async (s, o) => {
            await s.all(...o.edges.map((e) => e.draw({ duration: 900 })));
            await s.all(o.hiDot.draw(), o.hiLab.fadeIn(), o.gHere.grow({ delay: 300 }));
            await s.all(o.fix.fadeIn(), o.good.write({ delay: 300 }));
          },
        },
      ],
    },

    // 9
    {
      id: 'try-evt-tf',
      kind: 'try',
      title: 'True or false',
      say: 'Exam style: select all the true statements.',
      prompt: 'Let $f$ be continuous on a closed and bounded region $D$. Select **all** true statements.',
      answer: { type: 'multi', value: ['a', 'c', 'd'] },
      choices: [
        { id: 'a', label: 'An absolute extremum of $f$ on $D$ may occur in the interior or on the boundary.', why: 'True: the disk example had its min inside and its max on the rim.' },
        { id: 'b', label: 'The largest interior critical value is the absolute maximum.', why: `False: on the square the only interior critical value was $${n(SQ_IN)}$, but the max was $${n(SQ_EXT.hi)}$, on the boundary.` },
        { id: 'c', label: 'If $f$ is differentiable and has an absolute extremum at an interior point, then $\\nabla f = \\vec 0$ there.', why: 'True: an absolute extremum at an interior point is also a local one, so both partials vanish.' },
        { id: 'd', label: 'If $f$ has no critical points in the interior, both absolute extrema are on the boundary.', why: 'True: they exist (extreme value theorem) and can\'t be inside, so they are on the boundary.' },
      ],
      hint: 'Picture the examples: the disk (min inside, max on the rim) and the square (one interior critical point).',
      solution: [
        `**(a) True.** Both happen: on the disk the min $${n(DISK_IN)}$ was interior, the max $${n(RIM_HI)}$ on the boundary.`,
        `**(b) False.** Boundary values can be larger: the square's interior value was $${n(SQ_IN)}$ but its max was $${n(SQ_EXT.hi)}$ at a corner.`,
        '**(c) True.** An interior absolute extremum is also a local extremum, so the tangent plane is horizontal: $\\nabla f = \\vec 0$.',
        '**(d) True.** The extreme value theorem says both exist; by (c) they can\'t be at interior points that aren\'t critical, so both lie on the boundary.',
      ],
    },

    // 10
    {
      id: 'wo-global',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full problem: interior, boundary, compare. Watch the endpoints of the boundary function.',
      ...WO_GLOBAL,
      generate: (rand) => globalItem(drawGlobal(rand)),
    },

    // 11
    {
      id: 'cp-global',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why does the method check the boundary separately?',
      prompt: 'Why does the closed-and-bounded method check the boundary separately, instead of just solving $\\nabla f = \\vec 0$?',
      points: [
        'The extreme value theorem guarantees a global max and min exist on a closed and bounded set (for continuous $f$).',
        'At an interior extremum of a differentiable $f$ the gradient must be zero, so interior candidates are critical points.',
        'On the boundary the domain stops, so $f$ can be largest or smallest there without $\\nabla f = \\vec 0$.',
        'So each boundary piece is optimized as a one-variable problem, including its endpoints (corners), and all candidates are compared.',
      ],
    },

    // 12
    {
      id: 'summary-global',
      title: 'What you have now',
      scene(s) {
        const sp = s.space3d({ x: 250, y: 250, size: 300, range: [[-1.2, 1.2], [-1.2, 1.2], [-1.2, 1.2]], floor: true, ticks: 0, yaw: SADDLE_YAW, pitch: CAM[1], visible: false });
        const S = sp.surface(SADDLE, { domain: { disk: 1 }, color: C.blue, opacity: 0.8, mesh: 6, res: 24, visible: false });
        const dots = [...EVT_MAX.map((q) => [q, C.green]), ...EVT_MIN.map((q) => [q, C.red])].map(([[x, y], c]) => sp.point([x, y, SADDLE(x, y)], { color: c, r: 7, visible: false }));
        const q = squareScene(s, { x: 710, y: 250, width: 300 });
        const caps = [
          ['EVT: closed and bounded', 250],
          ['interior, boundary, compare', 710],
        ].map(([t, x]) => s.text(t, { x, y: 450, size: 30, visible: false }));
        const next = s.text('Next: optimizing on a curve without parametrizing it', { x: 480, y: 530, size: 30, color: C.muted, visible: false });
        return { sp, S, dots, q, caps, next };
      },
      steps: [
        {
          say: 'A continuous function on a closed and bounded set always has a global max and a global min. That\'s the extreme value theorem.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.caps[0].fadeIn());
            await o.S.grow({ duration: 1100 });
            await s.all(...o.dots.map((d) => d.draw()));
          },
        },
        {
          say: 'To find them: critical points inside, the boundary as one-variable problems with its corners, then compare values. Next time, a faster way to handle a curved boundary: Lagrange multipliers.',
          do: async (s, o) => {
            await s.all(o.q.p.draw({ duration: 600 }), o.caps[1].fadeIn());
            await s.all(o.q.R.draw({ duration: 700 }), o.q.map.draw({ duration: 900 }));
            await s.all(o.q.cp.draw(), ...o.q.verts.map((v) => v.draw()), ...o.q.corners.map((c) => c.draw()));
            await s.all(o.next.fadeIn(), o.sp.orbit(360, 6000));
          },
        },
      ],
    },
  ],
};
