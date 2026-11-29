/**
 * Lecture 29 · Review: optimization and multiple integrals (Workbook 3.5–4.6). Design: calc3/PLAN.md § 29.
 * Every answer key is computed below with core/calc.js (integrate, integrate2, integrate3, jacobian, newtonN,
 * gradient) and checked against the exact value it is typed as; a mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { integrate, integrate2, integrate3, jacobian, newtonN, gradient, texNum } from '../../lectern/src/core/calc.js';
import { compile } from '../../lectern/src/core/expr.js';

// ---------------------------------------------------------------- checks

const TAU = 2 * Math.PI;
const PI = Math.PI;
const HALF = Math.PI / 2;
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`review-2: ${what}`);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what, tol = 1e-6) {
  const v = compile(text)();
  assert(close(v, value, tol), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const sq = (x) => Math.sqrt(Math.max(0, x));
const dec = (x) => String(Number(x.toPrecision(4)));
const polar2 = (f, a, b, r0, r1) => integrate2((t, r) => f(r * Math.cos(t), r * Math.sin(t)) * r, a, b, r0, r1);

// ---------------------------------------------------------------- data

/** r2-ball-extrema: f = 2x + y + z on x² + y² + z² ≤ 6. ∇f is constant, so both extrema are on the sphere. */
const BALL_F = (x, y, z) => 2 * x + y + z;
const BALL_R2 = 6;
const lagr3 = (sign) =>
  newtonN((x, y, z, l) => {
    const [gx, gy, gz] = gradient(BALL_F, [x, y, z]);
    return [gx - 2 * l * x, gy - 2 * l * y, gz - 2 * l * z, x * x + y * y + z * z - BALL_R2];
  }, [sign * 2.2, sign * 0.8, sign * 1.1, sign * 0.5]);
const BALL_MAX = lagr3(1);
const BALL_MIN = lagr3(-1);
assert([2, 1, 1].every((c, i) => close(BALL_MAX[i], c, 1e-6)), 'the max is at (2, 1, 1)');
const BALL_KEY = keyed('6', BALL_F(...BALL_MAX.slice(0, 3)), 'ball max');
assert(close(BALL_F(...BALL_MIN.slice(0, 3)), -6, 1e-6), 'the min is −6');

/** r2-lagrange: x + 2y on x² + y² = 5. */
const L2_F = (x, y) => x + 2 * y;
const L2 = newtonN((x, y, l) => [1 - 2 * l * x, 2 - 2 * l * y, x * x + y * y - 5], [1.2, 1.8, 0.4]);
assert(close(L2[0], 1, 1e-6) && close(L2[1], 2, 1e-6), 'constrained max at (1, 2)');
const L2_KEY = keyed('5', L2_F(L2[0], L2[1]), 'lagrange max');

/** r2-iterated. */
const IT_V = integrate2((y, x) => x * x * y, 0, 3, 1, 2);
const IT_KEY = keyed('21/2', IT_V, 'iterated');

/** r2-switch: ∫_0^1 ∫_√y^1 e^{x³} dx dy = ∫_0^1 x² e^{x³} dx. */
const SW_GIVEN = integrate2((y, x) => Math.exp(x ** 3), 0, 1, (y) => Math.sqrt(y), 1);
const SW_REV = integrate2((x, y) => Math.exp(x ** 3), 0, 1, 0, (x) => x * x);
assert(close(SW_GIVEN, SW_REV, 1e-6), 'both orders agree');
const SW_KEY = keyed('(e - 1)/3', SW_REV, 'switch');

/** review2-solids, r2-cyl-volume: inside x² + y² = 4, above z = 0, below y + z = 3. */
const CYL_TOP = (x, y) => 3 - y;
const CYL_V = polar2(CYL_TOP, 0, TAU, 0, 2);
const CYL_KEY = keyed('12pi', CYL_V, 'cylinder under a slanted plane');
assert(close(polar2((x, y) => y, 0, TAU, 0, 2), 0), 'the sin θ term integrates to 0');

/** r2-tetra: 3x + 8y + 4z = 24 in the first octant. */
const TET = [24 / 3, 24 / 8, 24 / 4]; // intercepts 8, 3, 6
const TET_V = integrate2((x, y) => (24 - 3 * x - 8 * y) / 4, 0, TET[0], 0, (x) => (24 - 3 * x) / 8);
const TET_KEY = keyed('24', TET_V, 'tetrahedron');
assert(close(TET_V, (TET[0] * TET[1] * TET[2]) / 6), 'tetrahedron = abc/6');

/** r2-spherical: ρ ≤ 3, φ ≤ π/3. */
const SPH_V = integrate3((t, p, r) => r * r * Math.sin(p), 0, TAU, 0, PI / 3, 0, 3, { tol: 1e-8 });
const SPH_KEY = keyed('9pi', SPH_V, 'spherical cone');

/** r2-jacobian, r2 written cov: T(u, v) = ((u² − v²)/2, (u + v²)/2), det DT = uv + v/2. */
const T29 = (u, v) => [(u * u - v * v) / 2, (u + v * v) / 2];
for (const [u, v] of [[0.7, -1.2], [2, 0.5], [-1.3, 1.9]]) {
  const J = jacobian(T29, [u, v]);
  assert(close(J[0][0] * J[1][1] - J[0][1] * J[1][0], u * v + v / 2, 1e-6), 'det DT = uv + v/2');
}

/** r2-polar-convert: (x² + y²) over the cone z = r up to z = 2. */
const PC_CART = integrate3((x, y, z) => x * x + y * y, -2, 2, (x) => -sq(4 - x * x), (x) => sq(4 - x * x), (x, y) => Math.hypot(x, y), 2, { tol: 1e-6 });
const PC_CYL = integrate3((t, r, z) => r ** 3, 0, TAU, 0, 2, (t, r) => r, 2, { tol: 1e-8 });
keyed('16pi/5', PC_CYL, 'polar-convert value');
assert(close(PC_CART, PC_CYL, 1e-3), 'polar-convert: Cartesian and cylindrical agree');

/** r2-written-cov: ∬ (x + y) dA over x, y ≥ 0, x + y ≤ 4, with x = u + v, y = u − v. */
const COV_DET = Math.abs(jacobian((u, v) => [u + v, u - v], [0.3, 0.2]).reduce((d, r, i, J) => (i ? d : J[0][0] * J[1][1] - J[0][1] * J[1][0]), 0));
assert(close(COV_DET, 2, 1e-6), '|det DT| = 2');
const COV_UV = integrate2((u, v) => 2 * u * COV_DET, 0, 2, (u) => -u, (u) => u);
const COV_XY = integrate2((x, y) => x + y, 0, 4, 0, (x) => 4 - x);
assert(close(COV_UV, COV_XY, 1e-6), 'change of variables agrees with the direct integral');
const COV_KEY = keyed('64/3', COV_UV, 'written cov');
const COV_UV2 = integrate2((v, u) => 2 * u * COV_DET, -2, 2, (v) => Math.abs(v), 2);
assert(close(COV_UV2, COV_UV, 1e-6), 'the other order in (u, v)');

/** r2-written-global: x² + y² − 2x − 4y on [0, 3]². */
const GL_F = (x, y) => x * x + y * y - 2 * x - 4 * y;
const GL_CRIT = newtonN((x, y) => gradient(GL_F, [x, y]), [0.5, 0.5]);
assert(close(GL_CRIT[0], 1, 1e-6) && close(GL_CRIT[1], 2, 1e-6), 'critical point (1, 2)');
const GL_CANDS = [
  ['(1, 2)', 'critical point', [1, 2]],
  ['(0, 2)', 'edge $x = 0$', [0, 2]],
  ['(3, 2)', 'edge $x = 3$', [3, 2]],
  ['(1, 0)', 'edge $y = 0$', [1, 0]],
  ['(1, 3)', 'edge $y = 3$', [1, 3]],
  ['(0, 0)', 'corner', [0, 0]],
  ['(3, 0)', 'corner', [3, 0]],
  ['(0, 3)', 'corner', [0, 3]],
  ['(3, 3)', 'corner', [3, 3]],
].map(([pt, where, p]) => ({ pt, where, v: GL_F(...p) }));
let GL_GRID = [Infinity, -Infinity];
for (let i = 0; i <= 300; i++) for (let j = 0; j <= 300; j++) {
  const v = GL_F((3 * i) / 300, (3 * j) / 300);
  GL_GRID = [Math.min(GL_GRID[0], v), Math.max(GL_GRID[1], v)];
}
const GL_MAX = Math.max(...GL_CANDS.map((c) => c.v));
const GL_MIN = Math.min(...GL_CANDS.map((c) => c.v));
assert(close(GL_MAX, GL_GRID[1]) && close(GL_MIN, GL_GRID[0]), 'the candidate table finds the grid extremes');
assert(GL_MAX === 3 && GL_MIN === -5, 'PLAN: max 3, min −5');

// ---------------------------------------------------------------- scene helpers

const L = { x: 45, anchor: [0, 0.5] };
const sphPt = (r, t, p) => [r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)];
const cylSpace = (s, o) => s.space3d({ range: [[-2.3, 2.3], [-2.3, 2.3], [0, 5.2]], ticks: 1, ...o });
const cylSolid = (sp, o) => sp.solid({ domain: { disk: 2 }, top: CYL_TOP, bottom: 0, color: C.blue, opacity: 0.55, res: 28, ...o });
const IC_R = Math.SQRT1_2;
const icSolid = (sp, o) =>
  sp.solid({ domain: { disk: IC_R }, top: (x, y) => sq(1 - x * x - y * y), bottom: (x, y) => Math.hypot(x, y), walls: false, color: C.blue, opacity: 0.7, res: 28, ...o });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'review-2',
  title: 'Review: optimization and multiple integrals',
  goals: [
    'Find global extrema on closed bounded regions and constrained extrema with Lagrange multipliers',
    'Evaluate iterated integrals, switch the order of integration, and set up volumes of solids',
    'Change variables with the Jacobian; choose and use polar, cylindrical and spherical coordinates',
  ],
  beats: [
    // 1
    {
      id: 'review2-map',
      title: 'What\'s on the exam',
      scene(s) {
        const X = [170, 480, 790];
        const Y = [150, 390];
        const pl = (x, y, range, o = {}) => s.plane({ x, y, width: 240, height: 190, range, labels: false, names: null, visible: false, ...o });
        const p1 = pl(X[0], Y[0], [-3.2, 3.2, -2.8, 3.2], { height: 225 });
        const lag = p1.lagrange(L2_F, (x, y) => x * x + y * y, 5, { at: 0.05, len: 0.7, visible: false });
        const p2 = pl(X[1], Y[0], [-0.2, 1.25, -0.15, 1.1]);
        const R2 = p2.region({ x: [0, 1], y: [(x) => x * x, (x) => x] }, { visible: false });
        const st = R2.strip(0.5, { labels: false, limits: false, visible: false });
        const sp3 = cylSpace(s, { x: X[2], y: Y[0] - 5, size: 175, ticks: 0, axes: false, visible: false });
        const E3 = cylSolid(sp3, { visible: false });
        const stick = E3.stick(0.8, -0.6, { color: C.yellow, visible: false });
        const p4 = pl(X[0], Y[1], [-0.3, 2.2, -0.2, 1.9]);
        const tile = p4.tile([1.2, 0.8], [0.5, 0.5], { map: T29, visible: false });
        const p5 = pl(X[1], Y[1], [-0.3, 2.6, -0.3, 2.2], { grid: false });
        const pg = p5.polarGrid({ rMax: 2.5, rStep: 0.5, thetaStep: PI / 12, visible: false });
        const pt = p5.polarTile([1.3, PI / 6], { dr: 0.5, dtheta: PI / 8, labels: false, visible: false });
        const sp6 = s.space3d({ x: X[2], y: Y[1], size: 190, range: [[0, 2.4], [0, 2.4], [0, 2.4]], axes: false, visible: false });
        const wedge = sp6.sphWedge({ rho: 1.2, theta: 0.2, phi: 0.5, drho: 0.9, dtheta: 0.9, dphi: 0.6, color: C.yellow, labels: false, visible: false });
        const caps = [
          ['constraints', X[0], Y[0]], ['regions and strips', X[1], Y[0]], ['solids and sticks', X[2], Y[0]],
          ['change of variables', X[0], Y[1]], ['polar', X[1], Y[1]], ['spherical', X[2], Y[1]],
        ].map(([t, x, y]) => s.text(t, { x, y: y + 118, size: 30, visible: false }));
        return { p1, lag, p2, R2, st, sp3, E3, stick, p4, tile, p5, pg, pt, sp6, wedge, caps };
      },
      steps: [
        {
          say: 'This review covers optimization and multiple integrals. Optimization first: extremes on regions, and on constraint curves, where a level curve of $f${f} just touches the constraint.',
          do: async (s, o) => {
            await o.p1.draw({ duration: 600 });
            await s.all(o.lag.draw(), o.caps[0].fadeIn());
            await o.lag.slide([1, 2], { duration: 2200 });
          },
        },
        {
          say: 'Then integrals. Setting them up is most of the work, and every setup starts with a picture: a strip across a region, a stick through a solid, a warped tile, a polar tile, a spherical wedge.',
          do: async (s, o) => {
            await s.all(o.p2.draw({ duration: 500 }), o.caps[1].fadeIn());
            await o.R2.draw({ duration: 700 });
            await o.st.draw({ duration: 500 });
            await s.all(o.sp3.draw(), o.caps[2].fadeIn());
            await o.E3.draw({ duration: 900 });
            await o.stick.draw();
            await s.all(o.p4.draw({ duration: 500 }), o.caps[3].fadeIn());
            await o.tile.draw();
            await s.all(o.p5.draw({ duration: 500 }), o.caps[4].fadeIn());
            await s.all(o.pg.draw({ duration: 600 }), o.pt.grow());
            await s.all(o.sp6.fadeIn({ shift: [0, 0] }), o.caps[5].fadeIn());
            await o.wedge.draw();
          },
        },
      ],
    },

    // 2
    {
      id: 'r2-ball-extrema',
      kind: 'try',
      title: 'Extrema on a ball',
      say: 'First, a global maximum on a solid ball. Check the inside, then the boundary.',
      prompt: 'Find the absolute maximum of $f(x,y,z) = 2x + y + z$ on the ball $x^2 + y^2 + z^2 \\le 6$.',
      answer: { type: 'number', value: BALL_KEY },
      hint: 'There are no interior critical points ($\\nabla f$ is a constant vector), so the maximum is on the sphere: use Lagrange.',
      solution: [
        'Interior: $\\nabla f = \\langle 2, 1, 1\\rangle$ is never $\\vec 0$, so there are no critical points inside. Both extrema are on the sphere $x^2 + y^2 + z^2 = 6$.',
        'Lagrange: $\\langle 2, 1, 1\\rangle = \\lambda\\langle 2x, 2y, 2z\\rangle$, so $(x, y, z)$ is parallel to $\\langle 2, 1, 1\\rangle$: $(x,y,z) = t(2, 1, 1)$. On the sphere $6t^2 = 6$, $t = \\pm 1$.',
        `At $(2, 1, 1)$: $f = ${texNum(BALL_F(2, 1, 1))}$, the maximum. At $(-2, -1, -1)$: $f = ${texNum(BALL_F(-2, -1, -1))}$, the minimum.`,
        'Check: $f = \\langle 2,1,1\\rangle\\cdot\\langle x,y,z\\rangle \\le |\\langle 2,1,1\\rangle|\\,|\\langle x,y,z\\rangle| \\le \\sqrt6\\cdot\\sqrt6 = 6$.',
      ],
    },

    // 3
    {
      id: 'r2-lagrange',
      kind: 'try',
      title: 'Lagrange on a circle',
      say: 'Now a constraint curve. Picture the level lines sliding until the last one touches the circle.',
      prompt: 'Find the maximum of $f(x,y) = x + 2y$ on the circle $x^2 + y^2 = 5$.',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 560, height: 520, range: [-3.4, 3.4, -3.2, 3.2], labels: false, names: ['x', 'y'] });
        p.contours(L2_F, [-5, -2.5, 0, 2.5, 5], { labels: true, width: 3 });
        p.levelCurve((x, y) => x * x + y * y, 5, { color: C.red, width: 5 });
      },
      answer: { type: 'number', value: L2_KEY },
      hint: 'Solve $\\langle 1, 2\\rangle = \\lambda\\langle 2x, 2y\\rangle$ with $x^2 + y^2 = 5$.',
      solution: [
        '$\\nabla f = \\lambda\\nabla g$: $1 = 2\\lambda x$, $2 = 2\\lambda y$, so $y = 2x$.',
        '$x^2 + 4x^2 = 5$ gives $x = \\pm 1$: the points $(1, 2)$ and $(-1, -2)$.',
        `$f(1, 2) = ${texNum(L2_F(1, 2))}$ is the maximum (and $f(-1,-2) = ${texNum(L2_F(-1, -2))}$ the minimum). In the figure, the level line $x + 2y = 5$ is tangent to the circle at $(1, 2)$.`,
      ],
    },

    // 4
    {
      id: 'r2-tf',
      kind: 'try',
      title: 'True or false',
      say: 'Select all the true statements. This is the exam\'s favorite format.',
      prompt: 'Select **ALL** true statements.',
      answer: { type: 'multi', value: ['a', 'c', 'd', 'e'] },
      choices: [
        { id: 'a', label: 'An absolute extremum of a continuous $f$ on a closed bounded region may occur in the interior or on the boundary.', why: 'True: that is why the method checks both.' },
        { id: 'b', label: 'The largest interior critical value is the absolute maximum.', why: 'False: boundary values can be larger.' },
        { id: 'c', label: 'If a differentiable $f$ has an absolute extremum at an interior point, then $\\nabla f = \\vec 0$ there.', why: 'True: an interior extremum is a local extremum, so the gradient vanishes.' },
        { id: 'd', label: 'If $f$ has no interior critical points, both absolute extrema are on the boundary.', why: 'True: an interior extremum would be a critical point.' },
        { id: 'e', label: 'At a constrained extremum, $\\nabla f$ is perpendicular to every tangent vector of the constraint curve.', why: 'True: that is $\\nabla f = \\lambda\\nabla g$ said geometrically.' },
        { id: 'f', label: 'Every absolute extremum must occur in the interior.', why: 'False: the maximum on the ball two questions ago is on the sphere.' },
      ],
      solution: [
        'True: a, c, d, e. False: b and f.',
        'The closed bounded method: critical points inside, plus the extremes on the boundary, then compare all the values. An interior extremum forces $\\nabla f = \\vec 0$ (c), so with no critical points everything happens on the boundary (d).',
        'On a constraint curve the derivative of $f$ along the curve is $\\nabla f\\cdot\\vec T = 0$ at an extremum: $\\nabla f$ is normal to the curve, parallel to $\\nabla g$ (e).',
      ],
    },

    // 5
    {
      id: 'r2-iterated',
      kind: 'try',
      title: 'An iterated integral',
      say: 'A quick one: an iterated integral over a rectangle.',
      prompt: 'Evaluate $$\\int_0^3\\!\\int_1^2 x^2y\\,dx\\,dy.$$',
      answer: { type: 'number', value: IT_KEY },
      hint: 'The inner integral is in $x$: $\\int_1^2 x^2\\,dx = \\frac{7}{3}$, then multiply by $y$.',
      solution: [
        '$\\int_1^2 x^2 y\\,dx = y\\Big[\\frac{x^3}{3}\\Big]_1^2 = \\frac{7}{3}y$.',
        `$\\int_0^3 \\frac{7}{3}y\\,dy = \\frac{7}{3}\\cdot\\frac{9}{2} = ${texNum(IT_V)}$.`,
        'Check: on a rectangle the integral of a product splits: $\\int_1^2 x^2\\,dx\\cdot\\int_0^3 y\\,dy = \\frac{7}{3}\\cdot\\frac{9}{2}$.',
      ],
    },

    // 6
    {
      id: 'r2-switch',
      kind: 'try',
      title: 'Switch the order',
      say: 'This one can\'t be done as written. Draw the region and switch.',
      prompt: 'Evaluate $$\\int_0^1\\!\\int_{\\sqrt{y}}^1 e^{x^3}\\,dx\\,dy.$$ Give the exact value (`e` works).',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 560, height: 520, range: [-0.25, 1.35, -0.2, 1.3], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 1], y: [0, (x) => x * x] }, {});
        p.label([0.55, 0.32], 'x = \\sqrt{y}', { size: 54, color: C.blue, anchor: 'above left' });
        p.label([1, 0], '1', { size: 50, anchor: 'below' });
      },
      answer: { type: 'number', value: SW_KEY },
      hint: 'Reverse: the region is $0 \\le x \\le 1$, $0 \\le y \\le x^2$.',
      solution: [
        'As written: for $0 \\le y \\le 1$, $x$ runs from $\\sqrt{y}$ to $1$. That is the region under the curve $y = x^2$, for $0 \\le x \\le 1$.',
        '$e^{x^3}$ has no elementary antiderivative, so integrate in $y$ first: $$\\int_0^1\\!\\int_0^{x^2} e^{x^3}\\,dy\\,dx = \\int_0^1 x^2e^{x^3}\\,dx = \\Big[\\frac{e^{x^3}}{3}\\Big]_0^1 = \\frac{e - 1}{3}.$$',
        `Check: computed numerically in the given order, $\\approx ${dec(SW_GIVEN)}$.`,
      ],
    },

    // 7
    {
      id: 'review2-solids',
      title: 'Sticks and shadows again',
      scene(s) {
        const sp = cylSpace(s, { x: 700, y: 282, size: 360, visible: false });
        const shadow = sp.region({ disk: 2 }, { color: C.blue, visible: false });
        const E = cylSolid(sp, { visible: false });
        const stick = E.stick(0.8, -0.6, { color: C.yellow, visible: false });
        const plane = sp.label3d([0, -1.4, 4.4], 'y + z = 3', { color: C.blue, size: 32, anchor: 'left', backing: true, visible: false });
        const sp2 = s.space3d({ x: 700, y: 300, size: 380, range: [[-1.2, 1.2], [-1.2, 1.2], [0, 1.35]], ticks: 0.5, visible: false });
        const cone = sp2.parametric({ fn: (t, r) => sphPt(r, t, PI / 4), u: [0, TAU], v: [0, 1.3], edges: ['v1'] }, { color: C.red, opacity: 0.25, mesh: [12, 4], visible: false });
        const ic = icSolid(sp2, { visible: false });
        const rows = [
          ['0 \\le z \\le \\col{blue}{3 - y}', 85, 36],
          ['\\text{shadow: } x^2 + y^2 \\le 4', 165, 34],
          ['\\Rightarrow\\ \\text{polar: } 0 \\le r \\le 2', 235, 34],
          ['\\text{cone + sphere} \\Rightarrow \\text{spherical}', 360, 34],
          ['0 \\le \\rho \\le 1,\\ \\ 0 \\le \\varphi \\le \\frac{\\pi}{4}', 440, 34],
        ].map(([t, y, size]) => s.tex(t, { ...L, y, size, visible: false }));
        return { sp, shadow, E, stick, plane, sp2, cone, ic, rows };
      },
      steps: [
        {
          say: 'A cylinder, $x^2 + y^2 = 4${x squared plus y squared equals four}, cut by the floor and the slanted plane $y + z = 3${y plus z equals three}. Every stick runs from the floor up to the plane: $z${z} from zero to $3 - y${three minus y}.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.E.draw({ duration: 1400 }), o.plane.fadeIn({ delay: 900 }));
            await s.all(o.stick.draw(), o.rows[0].write());
            await o.stick.moveTo([-0.9, 1.1], { duration: 1500 });
          },
        },
        {
          say: 'The sticks stand on the shadow, a disk of radius two. A disk means polar: $r${r} from zero to two, theta all the way around.',
          do: async (s, o) => {
            await s.all(o.shadow.fadeIn({ shift: [0, 0] }), o.E.top.setOpacity(0.25), o.rows[1].write());
            await o.rows[2].write();
            await o.sp.orbit(25, 3000);
          },
        },
        {
          say: 'And when the boundaries are a cone and a sphere about the origin, like this ice-cream cone, go spherical: the cone is a limit on phi, the sphere a limit on rho.',
          do: async (s, o) => {
            await s.all(o.sp.fadeOut(), o.sp2.fadeIn({ shift: [0, 0] }));
            await s.all(o.cone.grow(), o.rows[3].write());
            await s.all(o.ic.draw({ duration: 1200 }), o.rows[4].write());
          },
        },
      ],
    },

    // 8
    {
      id: 'r2-cyl-volume',
      kind: 'try',
      title: 'Volume under a slanted plane',
      say: 'Now finish that first solid yourself.',
      prompt: 'Find the volume of the solid inside $x^2 + y^2 = 4$, above $z = 0$ and below $y + z = 3$. Exact value (`pi` works).',
      figure(s) {
        const sp = cylSpace(s, { x: 480, y: 300, size: 440 });
        sp.region({ disk: 2 }, { color: C.blue, opacity: 0.3 });
        cylSolid(sp);
      },
      answer: { type: 'number', value: CYL_KEY },
      hint: 'In polar: $V = \\int_0^{2\\pi}\\!\\int_0^2 (3 - r\\sin\\theta)\\,r\\,dr\\,d\\theta$. What does the $\\sin\\theta$ term integrate to?',
      solution: [
        'Sticks from $z = 0$ to $z = 3 - y$ over the disk $r \\le 2$: $$V = \\int_0^{2\\pi}\\!\\int_0^2 (3 - r\\sin\\theta)\\,r\\,dr\\,d\\theta.$$',
        'The inner integral is $\\Big[\\frac{3r^2}{2} - \\frac{r^3}{3}\\sin\\theta\\Big]_0^2 = 6 - \\frac{8}{3}\\sin\\theta$, and $\\int_0^{2\\pi}\\sin\\theta\\,d\\theta = 0$.',
        `So $V = 6\\cdot 2\\pi = ${texNum(CYL_V)}$.`,
        'Check by symmetry: the plane tilts up on one side of the disk exactly as much as it tilts down on the other, so the volume equals the cylinder of height 3: $\\pi\\cdot 2^2\\cdot 3 = 12\\pi$.',
      ],
    },

    // 9
    {
      id: 'r2-tetra',
      kind: 'try',
      title: 'A tetrahedron',
      say: 'A tetrahedron cut off by a plane. Find the intercepts first.',
      prompt: 'Find the volume of the tetrahedron in the first octant under the plane $3x + 8y + 4z = 24$.',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 500, range: [[0, 8.6], [0, 3.6], [0, 6.6]], ticks: 1 });
        sp.planeIntercepts(...TET, { labels: false });
      },
      answer: { type: 'number', value: TET_KEY },
      hint: 'Intercepts: $x = 8$, $y = 3$, $z = 6$. Shadow: the triangle under $3x + 8y = 24$.',
      solution: [
        `The intercepts are $(${TET[0]}, 0, 0)$, $(0, ${TET[1]}, 0)$, $(0, 0, ${TET[2]})$. Sticks run from $z = 0$ to $z = \\frac{24 - 3x - 8y}{4}$ over the triangle $0 \\le x \\le 8$, $0 \\le y \\le \\frac{24 - 3x}{8}$.`,
        `$$V = \\int_0^8\\!\\int_0^{(24 - 3x)/8} \\frac{24 - 3x - 8y}{4}\\,dy\\,dx = ${texNum(TET_V)}.$$`,
        `Check: a tetrahedron with legs $a, b, c$ along the axes has volume $\\frac{abc}{6} = \\frac{8\\cdot 3\\cdot 6}{6} = ${texNum(TET_V)}$.`,
      ],
    },

    // 10
    {
      id: 'r2-spherical',
      kind: 'try',
      title: 'A spherical cone',
      say: 'Spherical coordinates: all the limits are constants.',
      prompt: 'Find the volume of the solid with $\\rho \\le 3$ and $0 \\le \\varphi \\le \\frac{\\pi}{3}$. Exact value (`pi` works).',
      answer: { type: 'number', value: SPH_KEY },
      hint: '$V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/3}\\!\\int_0^3 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$: three factors.',
      solution: [
        '$V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/3}\\!\\int_0^3 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta = 2\\pi\\cdot\\Big(1 - \\cos\\frac{\\pi}{3}\\Big)\\cdot 9$.',
        `$= 2\\pi\\cdot\\frac{1}{2}\\cdot 9 = ${texNum(SPH_V)}$.`,
        'Don\'t forget the $\\sin\\varphi$: without it you would get $2\\pi\\cdot\\frac{\\pi}{3}\\cdot 9 = 6\\pi^2$.',
      ],
    },

    // 11
    {
      id: 'r2-jacobian',
      kind: 'try',
      title: 'The area factor',
      say: 'A change of variables. Which expression scales the area?',
      prompt: 'For $T(u,v) = \\left(\\frac{u^2 - v^2}{2}, \\frac{u + v^2}{2}\\right)$, the area factor in $dA = (\\;?\\;)\\,du\\,dv$ is:',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$\\left|uv + \\frac{v}{2}\\right|$', why: 'Right: $\\det\\begin{bmatrix}u & -v\\\\ \\frac{1}{2} & v\\end{bmatrix} = uv + \\frac{v}{2}$, and areas take its absolute value.' },
        { id: 'b', label: '$uv + \\frac{v}{2}$', why: 'Area factors take the absolute value: $uv + \\frac{v}{2} = v\\left(u + \\frac{1}{2}\\right)$ is negative wherever $v$ and $u + \\frac{1}{2}$ have opposite signs, e.g. at $(0, -1)$.' },
        { id: 'c', label: '$\\left|u^2 + v^2\\right|$', why: 'That is not the determinant of $DT$: compute $x_u y_v - x_v y_u$.' },
      ],
      solution: [
        '$DT = \\begin{bmatrix}x_u & x_v\\\\ y_u & y_v\\end{bmatrix} = \\begin{bmatrix}u & -v\\\\ \\frac{1}{2} & v\\end{bmatrix}$, so $\\det DT = uv - (-v)\\cdot\\frac{1}{2} = uv + \\frac{v}{2}$.',
        'A small $du\\,dv$ rectangle maps to a parallelogram of area $|\\det DT|\\,du\\,dv$: the absolute value, because area is positive.',
      ],
    },

    // 12
    {
      id: 'r2-polar-convert',
      kind: 'blanks',
      title: 'Convert to cylindrical',
      say: 'Rewrite this one in cylindrical coordinates. Watch for the Jacobian.',
      prompt: 'Rewrite $$\\int_{-2}^2\\!\\int_{-\\sqrt{4-x^2}}^{\\sqrt{4-x^2}}\\!\\int_{\\sqrt{x^2+y^2}}^{2}(x^2+y^2)\\,dz\\,dy\\,dx$$ in cylindrical coordinates. Fill in the lower $z$-limit and the integrand (expressions in $r$).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 480, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 2.3]], ticks: 1 });
        sp.solid({ domain: { disk: 2 }, top: 2, bottom: (x, y) => Math.hypot(x, y), walls: false, color: C.blue, opacity: 0.6, res: 28 });
      },
      lines: [
        [
          {
            tex: '\\int_0^{2\\pi}\\!\\int_0^2\\!\\int_{\\blank{lo}}^{2} \\blank{f}\\,dz\\,dr\\,d\\theta',
            blanks: {
              lo: { answer: { type: 'expr', value: 'r', vars: ['r'], domain: [0, 2] }, width: 2.6, hint: 'The bottom surface is the cone $z = \\sqrt{x^2 + y^2}$.' },
              f: { answer: { type: 'expr', value: 'r^3', vars: ['r'], domain: [0, 2] }, width: 2.6, hint: 'The integrand in $r$, times the Jacobian of cylindrical coordinates.' },
            },
          },
        ],
      ],
      solution: [
        'The shadow is the disk $x^2 + y^2 \\le 4$: $0 \\le r \\le 2$, $0 \\le \\theta \\le 2\\pi$. The bottom is the cone $z = \\sqrt{x^2+y^2} = r$, the top $z = 2$.',
        'The integrand $x^2 + y^2 = r^2$, times the Jacobian $r$ from $dV = r\\,dz\\,dr\\,d\\theta$: $r^3$. So $$\\int_0^{2\\pi}\\!\\int_0^2\\!\\int_{r}^{2} r^3\\,dz\\,dr\\,d\\theta = 2\\pi\\int_0^2 r^3(2 - r)\\,dr = \\frac{16\\pi}{5}.$$',
        `Check: computed in Cartesian coordinates the original integral is $\\approx ${dec(PC_CART)}$, and $\\frac{16\\pi}{5} \\approx ${dec(PC_CYL)}$.`,
      ],
    },

    // 13
    {
      id: 'r2-written-cov',
      kind: 'workout',
      title: 'Written problem: change of variables',
      say: 'A written problem, exam style. Transform the region carefully, in both orders.',
      prompt: 'Evaluate $\\iint_R (x + y)\\,dA$, where $R = \\{(x,y) : x \\ge 0,\\ y \\ge 0,\\ x + y \\le 4\\}$, using $x = u + v$, $y = u - v$. Give the transformed region in both orders, then the value.',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 520, height: 520, range: [-0.6, 4.8, -0.6, 4.8], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 4], y: [0, (x) => 4 - x] }, {});
        p.label([2.2, 2.2], 'x + y = 4', { size: 54, color: C.blue, anchor: 'above right' });
        p.label([4, 0], '4', { size: 50, anchor: 'below' });
        p.label([0, 4], '4', { size: 50, anchor: 'left' });
      },
      answer: { type: 'number', value: COV_KEY },
      hints: [
        '$\\det\\begin{bmatrix}1 & 1\\\\ 1 & -1\\end{bmatrix} = -2$, so $dA = 2\\,du\\,dv$. And $x + y = 2u$.',
        '$x \\ge 0$ and $y \\ge 0$ say $v \\ge -u$ and $v \\le u$; $x + y \\le 4$ says $u \\le 2$.',
      ],
      solution: [
        `Jacobian: $\\frac{\\partial(x,y)}{\\partial(u,v)} = \\det\\begin{bmatrix}1 & 1\\\\ 1 & -1\\end{bmatrix} = -2$, so $dA = ${texNum(COV_DET)}\\,du\\,dv$. The integrand is $x + y = 2u$.`,
        'Region: $x = u + v \\ge 0$, $y = u - v \\ge 0$ give $-u \\le v \\le u$; $x + y = 2u \\le 4$ gives $u \\le 2$. So $0 \\le u \\le 2$, $-u \\le v \\le u$; in the other order $-2 \\le v \\le 2$, $|v| \\le u \\le 2$.',
        `$$\\int_0^2\\!\\int_{-u}^{u} 2u\\cdot 2\\,dv\\,du = \\int_0^2 8u^2\\,du = ${texNum(COV_UV)}.$$ The other order gives $\\int_{-2}^{2}\\!\\int_{|v|}^{2} 4u\\,du\\,dv = ${texNum(COV_UV2)}$ too.`,
        `Check directly in $x, y$: $\\int_0^4\\!\\int_0^{4-x}(x + y)\\,dy\\,dx = ${texNum(COV_XY)}$.`,
      ],
    },

    // 14
    {
      id: 'r2-written-global',
      kind: 'workout',
      title: 'Written problem: global extrema',
      say: 'Another written problem: global extrema on a square. Make the table.',
      prompt: 'Find the absolute maximum and minimum of $f(x,y) = x^2 + y^2 - 2x - 4y$ on the square $0 \\le x \\le 3$, $0 \\le y \\le 3$. Enter (max, min).',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 520, height: 520, range: [-0.5, 3.6, -0.5, 3.6], labels: false, names: ['x', 'y'] });
        p.region({ x: [0, 3], y: [0, 3] }, { color: C.blue });
        p.contours(GL_F, [-4, -2, 0, 2], { labels: true, domain: [0, 3, 0, 3] });
      },
      answer: { type: 'vector', value: [String(GL_MAX), String(GL_MIN)] },
      hints: [
        'Interior: $f_x = 2x - 2$, $f_y = 2y - 4$.',
        'On each edge one variable is fixed: minimize/maximize a one-variable quadratic, and don\'t forget the four corners.',
      ],
      solution: [
        `Interior: $\\nabla f = \\langle 2x - 2, 2y - 4\\rangle = \\vec 0$ at $(1, 2)$, inside the square, with $f = ${GL_F(1, 2)}$.`,
        'Edges: on $x = 0$, $f = y^2 - 4y$ (vertex $y = 2$); on $x = 3$, $f = y^2 - 4y + 3$ (vertex $y = 2$); on $y = 0$, $f = x^2 - 2x$ (vertex $x = 1$); on $y = 3$, $f = x^2 - 2x - 3$ (vertex $x = 1$). Plus the corners.',
        `| point | where | $f$ |\n| --- | --- | --- |\n${GL_CANDS.map((c) => `| $${c.pt}$ | ${c.where} | $${c.v}$ |`).join('\n')}`,
        `Maximum $${GL_MAX}$ at $(3, 0)$; minimum $${GL_MIN}$ at $(1, 2)$. Check: $f = (x-1)^2 + (y-2)^2 - 5$, the squared distance to $(1,2)$ minus 5: smallest at $(1, 2)$, largest at the corner farthest from it, $(3, 0)$.`,
      ],
    },

    // 15
    {
      id: 'cp-review2',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Last one: how do you choose coordinates for an integral?',
      prompt: 'How do you decide between Cartesian, polar/cylindrical, and spherical coordinates for an integral?',
      points: [
        'Look at the boundaries: planes and boxes suggest Cartesian; circles and cylinders around the $z$-axis suggest polar/cylindrical; spheres and cones about the origin suggest spherical',
        'Look at the integrand: $x^2 + y^2$ becomes $r^2$, $x^2 + y^2 + z^2$ becomes $\\rho^2$',
        'Include the right Jacobian: $r$ for polar and cylindrical, $\\rho^2\\sin\\varphi$ for spherical',
        'Read the limits off a picture of the region, not from habit',
      ],
    },

    // 16
    {
      id: 'summary-review2',
      title: 'Where you stand',
      scene(s) {
        const mk = (x) => s.space3d({ x, y: 250, size: 230, range: [[0, 2.4], [0, 2.4], [0, 2.4]], axes: false, visible: false });
        const a = mk(170), b = mk(480), c = mk(790);
        const box = a.boxElement([0.6, 0.6, 0.5], [1.1, 1.1, 1.1], { color: C.yellow, visible: false });
        const cyl = b.cylWedge({ r: 0.9, theta: 0.25, z: 0.5, dr: 0.9, dtheta: 0.8, dz: 1.1, color: C.yellow, visible: false });
        const sph = c.sphWedge({ rho: 1.2, theta: 0.2, phi: 0.5, drho: 0.9, dtheta: 0.9, dphi: 0.6, color: C.yellow, labels: ['d\\rho', '\\rho\\,d\\varphi', '\\rho\\sin\\varphi\\,d\\theta'], visible: false });
        const caps = [
          ['dx\\,dy\\,dz', 170],
          ['r\\,dz\\,dr\\,d\\theta', 480],
          ['\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', 790],
        ].map(([t, x]) => s.tex(t, { x, y: 435, size: 30, visible: false }));
        const next = s.text('Next: integrals over surfaces', { x: 480, y: 525, size: 32, color: C.muted, visible: false });
        return { a, b, c, box, cyl, sph, caps, next };
      },
      steps: [
        {
          say: 'Three volume elements, one idea: a small box, a cylindrical wedge, a spherical wedge, each with its own stretch factor.',
          do: async (s, o) => {
            await s.all(o.a.fadeIn({ shift: [0, 0] }), o.b.fadeIn({ shift: [0, 0] }), o.c.fadeIn({ shift: [0, 0] }));
            await s.stagger([() => s.all(o.box.draw(), o.caps[0].write()), () => s.all(o.cyl.draw(), o.caps[1].write()), () => s.all(o.sph.draw(), o.caps[2].write())], 900);
          },
        },
        {
          say: 'Anything you skipped is waiting in the bank: do those before the exam. Next, we integrate over surfaces.',
          do: async (s, o) => {
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
