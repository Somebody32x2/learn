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
assert(close(integrate((r) => (3 - r * Math.sin(1)) * r, 0, 2), 6 - (8 / 3) * Math.sin(1)), 'cyl-volume inner integral 6 − (8/3) sin θ');
assert(close(polar2((x, y) => y, 0, TAU, 0, 2), 0), 'the sin θ term integrates to 0');

/** r2-tetra: 3x + 8y + 4z = 24 in the first octant. */
const TET = [24 / 3, 24 / 8, 24 / 4]; // intercepts 8, 3, 6
const TET_V = integrate2((x, y) => (24 - 3 * x - 8 * y) / 4, 0, TET[0], 0, (x) => (24 - 3 * x) / 8);
const TET_KEY = keyed('24', TET_V, 'tetrahedron');
assert(close(integrate((y) => (24 - 3 * 2 - 8 * y) / 4, 0, (24 - 3 * 2) / 8), (24 - 3 * 2) ** 2 / 64), 'tetra inner integral (24 − 3x)²/64');
assert(close(TET_V, 24 ** 3 / 576), 'tetra outer integral 24³/576');
assert(close(TET_V, (TET[0] * TET[1] * TET[2]) / 6), 'tetrahedron = abc/6');

/** r2-spherical: ρ ≤ 3, φ ≤ π/3. */
const SPH_V = integrate3((t, p, r) => r * r * Math.sin(p), 0, TAU, 0, PI / 3, 0, 3, { tol: 1e-8 });
const SPH_KEY = keyed('9pi', SPH_V, 'spherical cone');
assert(close(integrate((r) => r * r, 0, 3), 9) && close(integrate((p) => 9 * Math.sin(p), 0, PI / 3), 9 / 2), 'spherical cone: inner 9, middle 9/2');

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
assert(close(integrate((r) => 2 * r ** 3 - r ** 4, 0, 2), 8 / 5), 'polar-convert middle integral 8/5');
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
assert(close(integrate((v) => 8 - 2 * v * v, -2, 2), 64 / 3) && close(integrate((x) => (16 - x * x) / 2, 0, 4), 64 / 3), 'written cov: the du dv order and the direct check');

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
        // The level line of f through the constrained max: tangent to the circle there (thumbnail: no ∇ labels, too small).
        const tan = p1.levelCurve(L2_F, L2_F(L2[0], L2[1]), { color: C.blue, width: 3, visible: false });
        const lag = p1.lagrange(L2_F, (x, y) => x * x + y * y, 5, { at: 0.05, len: 0.7, fLabel: null, gLabel: null, visible: false });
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
        const sp6 = s.space3d({ x: X[2], y: Y[1] + 30, size: 190, range: [[0, 2.4], [0, 2.4], [0, 2.4]], axes: false, visible: false });
        const wedge = sp6.sphWedge({ rho: 1.2, theta: 0.2, phi: 0.5, drho: 0.9, dtheta: 0.9, dphi: 0.6, color: C.yellow, labels: false, visible: false });
        const caps = [
          ['constraints', X[0], Y[0]], ['regions and strips', X[1], Y[0]], ['solids and sticks', X[2], Y[0]],
          ['change of variables', X[0], Y[1]], ['polar', X[1], Y[1]], ['spherical', X[2], Y[1]],
        ].map(([t, x, y]) => s.text(t, { x, y: y + 118, size: 30, visible: false }));
        return { p1, tan, lag, p2, R2, st, sp3, E3, stick, p4, tile, p5, pg, pt, sp6, wedge, caps };
      },
      steps: [
        {
          say: 'This review covers optimization and multiple integrals. Optimization first: extremes on regions, and on constraint curves, where a level curve of $f${f} just touches the constraint.',
          do: async (s, o) => {
            await o.p1.draw({ duration: 600 });
            await s.all(o.lag.draw(), o.caps[0].fadeIn());
            await o.lag.slide([1, 2], { duration: 2200 });
            await o.tan.draw({ duration: 800 });
          },
        },
        {
          say: 'Then integrals. Setting them up is most of the work, and every setup starts with a picture: a strip across a region, a stick through a solid, a warped tile, a polar tile, a spherical wedge.',
          hold: 3000,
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
        'Interior: $\\nabla f = \\langle f_x, f_y, f_z\\rangle = \\langle 2, 1, 1\\rangle$ is never $\\vec 0$, so there are no critical points inside. Both extrema are on the boundary, the sphere $g(x,y,z) = x^2 + y^2 + z^2 = 6$.',
        'Lagrange: $\\nabla f = \\lambda\\nabla g$ with $\\nabla g = \\langle 2x, 2y, 2z\\rangle$: $$2 = 2\\lambda x,\\qquad 1 = 2\\lambda y,\\qquad 1 = 2\\lambda z.$$ The first equation rules out $\\lambda = 0$, so $x = \\frac{1}{\\lambda}$ and $y = z = \\frac{1}{2\\lambda}$: $(x, y, z) = t(2, 1, 1)$ with $t = \\frac{1}{2\\lambda}$.',
        'On the sphere: $(2t)^2 + t^2 + t^2 = 6t^2 = 6$, so $t = \\pm 1$: the points $(2, 1, 1)$ and $(-2, -1, -1)$.',
        `$f(2, 1, 1) = 4 + 1 + 1 = ${texNum(BALL_F(2, 1, 1))}$, the maximum. $f(-2, -1, -1) = -4 - 1 - 1 = ${texNum(BALL_F(-2, -1, -1))}$, the minimum.`,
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
        const p = s.plane({ x: 480, y: 300, width: 594, height: 520, range: [-3.4, 3.9, -3.2, 3.2], labels: false, names: ['x', 'y'] });
        p.contours(L2_F, [-4, -2, 0, 2, 4], { labels: true, width: 3 });
        p.levelCurve((x, y) => x * x + y * y, 5, { color: C.red, width: 5 });
      },
      answer: { type: 'number', value: L2_KEY },
      hint: 'Solve $\\langle 1, 2\\rangle = \\lambda\\langle 2x, 2y\\rangle$ with $x^2 + y^2 = 5$.',
      solution: [
        'The constraint is $g(x,y) = x^2 + y^2 = 5$: $\\nabla f = \\langle 1, 2\\rangle$ and $\\nabla g = \\langle 2x, 2y\\rangle$.',
        '$\\nabla f = \\lambda\\nabla g$: $1 = 2\\lambda x$ and $2 = 2\\lambda y$. Neither $\\lambda$, $x$ nor $y$ can be $0$, so $x = \\frac{1}{2\\lambda}$ and $y = \\frac{1}{\\lambda} = 2x$.',
        'On the circle: $x^2 + (2x)^2 = 5x^2 = 5$, so $x = \\pm 1$: the points $(1, 2)$ and $(-1, -2)$.',
        `$f(1, 2) = 1 + 4 = ${texNum(L2_F(1, 2))}$ is the maximum (and $f(-1,-2) = ${texNum(L2_F(-1, -2))}$ the minimum). In the figure the level line $x + 2y = 4$ still crosses the circle twice; sliding on, the last one to touch it is $x + 2y = 5$, tangent at $(1, 2)$.`,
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
        'Along a constraint curve $\\vec r(t)$ the chain rule gives $\\frac{d}{dt}f(\\vec r(t)) = \\nabla f\\cdot\\vec r\\,\'(t)$, which is $0$ at an extremum: $\\nabla f$ is perpendicular to the tangent vector $\\vec r\\,\'(t)$, so it is normal to the curve, parallel to $\\nabla g$ (e).',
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
        'Inner integral in $x$ (the $dx$ comes first), holding $y$ fixed: $$\\int_1^2 x^2 y\\,dx = y\\Big[\\frac{x^3}{3}\\Big]_1^2 = y\\Big(\\frac{8}{3} - \\frac{1}{3}\\Big) = \\frac{7}{3}y.$$',
        `Outer integral in $y$: $$\\int_0^3 \\frac{7}{3}y\\,dy = \\frac{7}{3}\\Big[\\frac{y^2}{2}\\Big]_0^3 = \\frac{7}{3}\\cdot\\frac{9}{2} = ${texNum(IT_V)}.$$`,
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
        'As written: $0 \\le y \\le 1$ outside and $\\sqrt{y} \\le x \\le 1$ inside. The left edge $x = \\sqrt{y}$ is the curve $y = x^2$, so the region lies under $y = x^2$. Reversed: $0 \\le x \\le 1$ outside, and for each $x$, $y$ runs from $0$ up to $x^2$.',
        '$e^{x^3}$ has no elementary antiderivative in $x$, so integrate in $y$ first; the integrand does not involve $y$: $$\\int_0^1\\!\\int_0^{x^2} e^{x^3}\\,dy\\,dx = \\int_0^1 \\Big[y\\,e^{x^3}\\Big]_{y=0}^{y=x^2}dx = \\int_0^1 x^2e^{x^3}\\,dx.$$',
        'Substitute $u = x^3$, $du = 3x^2\\,dx$, with $u$ from $0$ to $1$: $$\\int_0^1 x^2e^{x^3}\\,dx = \\frac{1}{3}\\int_0^1 e^u\\,du = \\frac{1}{3}\\Big[e^u\\Big]_0^1 = \\frac{e - 1}{3}.$$',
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
        // Label the plane at its highest point over the disk, (0, −2, 5), above the rim (clear of the rows on the left).
        const plane = sp.label3d([0, -2, CYL_TOP(0, -2)], 'y + z = 3', { color: C.blue, size: 32, anchor: 'above', backing: true, visible: false });
        const sp2 = s.space3d({ x: 700, y: 300, size: 380, range: [[-1.2, 1.2], [-1.2, 1.2], [0, 1.35]], ticks: 0.5, visible: false });
        const cone = sp2.parametric({ fn: (t, r) => sphPt(r, t, PI / 4), u: [0, TAU], v: [0, 1.3], edges: ['v1'] }, { color: C.red, opacity: 0.25, mesh: [12, 4], visible: false });
        const ic = icSolid(sp2, { visible: false });
        // Left column (x 45 to ≤ 490): the 3D view starts near x 540. The cylinder's rows fade out before the cone's.
        const tex = ([t, y, size, color]) => s.tex(t, { ...L, y, size, color, visible: false });
        const rows = [
          ['0 \\le z \\le \\col{blue}{3 - y}', 85, 36],
          ['\\text{shadow: } x^2 + y^2 \\le 4', 160, 34],
          ['\\Rightarrow\\ \\text{polar: } 0 \\le r \\le 2,\\ \\ 0 \\le \\theta \\le 2\\pi', 230, 32],
          ['V = \\iint_D (3 - y)\\,dA', 310, 36],
          ['D\\text{: the shadow disk},\\ \\ dA = r\\,dr\\,d\\theta', 395, 28, C.muted],
        ].map(tex);
        const sph = [
          ['\\text{cone + sphere} \\Rightarrow \\text{spherical}', 85, 34],
          ['x^2 + y^2 + z^2 = 1:\\ \\ \\rho = 1', 160, 32],
          ['\\col{red}{z = \\sqrt{x^2 + y^2}}:\\ \\ \\varphi = \\frac{\\pi}{4}', 230, 32],
          ['\\rho\\cos\\varphi = \\rho\\sin\\varphi \\Rightarrow \\tan\\varphi = 1', 285, 28, C.muted],
          ['0 \\le \\rho \\le 1,\\ \\ 0 \\le \\varphi \\le \\frac{\\pi}{4}', 360, 34],
          ['0 \\le \\theta \\le 2\\pi', 425, 34],
          ['dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', 485, 28, C.muted],
          ['\\varphi\\text{: the angle down from the positive } z\\text{-axis}', 530, 28, C.muted],
        ].map(tex);
        return { sp, shadow, E, stick, plane, sp2, cone, ic, rows, sph };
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
          say: 'So the volume adds up the stick heights over the shadow: $V = \\iint_D (3 - y)\\,dA${V equals the double integral over D of three minus y, d A}, and in polar $dA = r\\,dr\\,d\\theta${d A is r d r d theta}.',
          hold: 2500,
          do: async (s, o) => {
            await o.rows[3].write();
            await o.rows[4].fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'And when the boundaries are a cone and a sphere about the origin, like this ice-cream cone, go spherical: the cone is a limit on phi, the sphere a limit on rho.',
          do: async (s, o) => {
            await s.all(o.sp.fadeOut(), o.sp2.fadeIn({ shift: [0, 0] }), ...o.rows.map((r) => r.fadeOut()));
            await s.all(o.cone.grow(), o.sph[0].write());
            await o.ic.draw({ duration: 1200 });
          },
        },
        {
          say: 'Turn the surfaces into limits. The sphere $x^2 + y^2 + z^2 = 1${x squared plus y squared plus z squared equals one} is $\\rho = 1${rho equals one}. On the cone, $\\rho\\cos\\varphi = \\rho\\sin\\varphi${rho cos phi equals rho sin phi}, so $\\varphi = \\frac{\\pi}{4}${phi equals pi over four}.',
          hold: 2500,
          do: async (s, o) => {
            await s.all(o.sph[1].write(), o.ic.top.indicate());
            await s.all(o.sph[2].write(), o.cone.indicate(), o.sph[7].fadeIn({ shift: [0, 0] }));
            await o.sph[3].fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'So $\\rho${rho} runs from zero to one, $\\varphi${phi} from zero to $\\frac{\\pi}{4}${pi over four}, $\\theta${theta} all the way around, and every piece carries $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta${d V equals rho squared sine phi, d rho, d phi, d theta}.',
          hold: 3000,
          do: async (s, o) => {
            await s.all(o.sp2.orbit(40, 4500), (async () => {
              await o.sph[4].write();
              await o.sph[5].write();
              await o.sph[6].fadeIn({ shift: [0, 0] });
            })());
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
        'Sticks run from the floor $z = 0$ up to the plane $z = 3 - y$, over the shadow $D$: the disk $x^2 + y^2 \\le 4$. So $V = \\iint_D (3 - y)\\,dA$.',
        'Polar: $0 \\le r \\le 2$, $0 \\le \\theta \\le 2\\pi$, $y = r\\sin\\theta$ and $dA = r\\,dr\\,d\\theta$: $$V = \\int_0^{2\\pi}\\!\\int_0^2 (3 - r\\sin\\theta)\\,r\\,dr\\,d\\theta = \\int_0^{2\\pi}\\!\\int_0^2 (3r - r^2\\sin\\theta)\\,dr\\,d\\theta.$$',
        'Inner integral in $r$: $\\Big[\\frac{3r^2}{2} - \\frac{r^3}{3}\\sin\\theta\\Big]_0^2 = 6 - \\frac{8}{3}\\sin\\theta$.',
        `Outer integral in $\\theta$: $$\\int_0^{2\\pi}\\Big(6 - \\frac{8}{3}\\sin\\theta\\Big)d\\theta = \\Big[6\\theta + \\frac{8}{3}\\cos\\theta\\Big]_0^{2\\pi} = \\Big(12\\pi + \\frac{8}{3}\\Big) - \\frac{8}{3} = ${texNum(CYL_V)}.$$`,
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
        `Intercepts: set the other two variables to $0$. $3x = 24$, $8y = 24$, $4z = 24$ give $(${TET[0]}, 0, 0)$, $(0, ${TET[1]}, 0)$, $(0, 0, ${TET[2]})$.`,
        'Sticks run from the floor $z = 0$ up to the plane $z = \\frac{24 - 3x - 8y}{4}$. The shadow ends where the plane meets the floor, $3x + 8y = 24$: the triangle $0 \\le x \\le 8$, $0 \\le y \\le \\frac{24 - 3x}{8}$. $$V = \\int_0^8\\!\\int_0^{(24 - 3x)/8} \\frac{24 - 3x - 8y}{4}\\,dy\\,dx.$$',
        'Inner integral in $y$, writing $Y = \\frac{24 - 3x}{8}$ (so $24 - 3x = 8Y$): $$\\int_0^{Y} \\frac{24 - 3x - 8y}{4}\\,dy = \\frac{1}{4}\\Big[(24 - 3x)y - 4y^2\\Big]_0^{Y} = \\frac{8Y^2 - 4Y^2}{4} = Y^2 = \\frac{(24 - 3x)^2}{64}.$$',
        `Outer integral in $x$: $$\\int_0^8 \\frac{(24 - 3x)^2}{64}\\,dx = \\Big[-\\frac{(24 - 3x)^3}{576}\\Big]_0^8 = 0 + \\frac{24^3}{576} = ${texNum(TET_V)}.$$`,
        `Check: a tetrahedron with legs $a, b, c$ along the axes has volume $\\frac{abc}{6} = \\frac{8\\cdot 3\\cdot 6}{6} = ${texNum(TET_V)}$.`,
      ],
    },

    // 10
    {
      id: 'r2-spherical',
      kind: 'try',
      title: 'A spherical cone',
      say: 'Spherical coordinates: all the limits are constants.',
      prompt: 'Find the volume of the solid with $\\rho \\le 3$ and $0 \\le \\varphi \\le \\frac{\\pi}{3}$ ($\\rho$: distance to the origin; $\\varphi$: angle down from the positive $z$-axis). Exact value (`pi` works).',
      answer: { type: 'number', value: SPH_KEY },
      hint: '$V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/3}\\!\\int_0^3 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$: three factors.',
      solution: [
        'Limits: $0 \\le \\rho \\le 3$, $0 \\le \\varphi \\le \\frac{\\pi}{3}$, and nothing restricts $\\theta$: $0 \\le \\theta \\le 2\\pi$. With $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$: $$V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/3}\\!\\int_0^3 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta.$$',
        'Inner integral in $\\rho$: $\\int_0^3 \\rho^2\\,d\\rho = \\Big[\\frac{\\rho^3}{3}\\Big]_0^3 = 9$, leaving $9\\sin\\varphi$.',
        'Middle integral in $\\varphi$: $\\int_0^{\\pi/3} 9\\sin\\varphi\\,d\\varphi = 9\\Big[-\\cos\\varphi\\Big]_0^{\\pi/3} = 9\\Big(1 - \\frac{1}{2}\\Big) = \\frac{9}{2}$.',
        `Outer integral in $\\theta$: $\\int_0^{2\\pi} \\frac{9}{2}\\,d\\theta = \\frac{9}{2}\\cdot 2\\pi = ${texNum(SPH_V)}$.`,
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
        'Partials: $x = \\frac{u^2 - v^2}{2}$ gives $x_u = u$, $x_v = -v$; $y = \\frac{u + v^2}{2}$ gives $y_u = \\frac{1}{2}$, $y_v = v$.',
        '$DT = \\begin{bmatrix}x_u & x_v\\\\ y_u & y_v\\end{bmatrix} = \\begin{bmatrix}u & -v\\\\ \\frac{1}{2} & v\\end{bmatrix}$, so $\\det DT = x_u y_v - x_v y_u = uv - (-v)\\cdot\\frac{1}{2} = uv + \\frac{v}{2}$.',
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
        'Read the limits: $-2 \\le x \\le 2$ and $-\\sqrt{4 - x^2} \\le y \\le \\sqrt{4 - x^2}$ fill the disk $x^2 + y^2 \\le 4$, so $0 \\le r \\le 2$, $0 \\le \\theta \\le 2\\pi$. In $z$: the bottom is the cone $z = \\sqrt{x^2+y^2} = r$, the top $z = 2$.',
        'The integrand $x^2 + y^2 = r^2$, times the Jacobian $r$ from $dV = r\\,dz\\,dr\\,d\\theta$: $r^3$. So $$\\int_0^{2\\pi}\\!\\int_0^2\\!\\int_{r}^{2} r^3\\,dz\\,dr\\,d\\theta.$$',
        'Evaluate: inner $\\int_r^2 r^3\\,dz = r^3(2 - r)$; middle $\\int_0^2 (2r^3 - r^4)\\,dr = \\Big[\\frac{r^4}{2} - \\frac{r^5}{5}\\Big]_0^2 = 8 - \\frac{32}{5} = \\frac{8}{5}$; outer $\\int_0^{2\\pi}\\frac{8}{5}\\,d\\theta = \\frac{16\\pi}{5}$.',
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
        '$\\frac{\\partial(x,y)}{\\partial(u,v)} = \\det DT = \\det\\begin{bmatrix}x_u & x_v\\\\ y_u & y_v\\end{bmatrix} = \\det\\begin{bmatrix}1 & 1\\\\ 1 & -1\\end{bmatrix} = -2$, so $dA = 2\\,du\\,dv$. And $x + y = 2u$.',
        '$x \\ge 0$ and $y \\ge 0$ say $v \\ge -u$ and $v \\le u$; $x + y \\le 4$ says $u \\le 2$.',
      ],
      solution: [
        `Jacobian: $x_u = 1$, $x_v = 1$, $y_u = 1$, $y_v = -1$, so $\\frac{\\partial(x,y)}{\\partial(u,v)} = \\det\\begin{bmatrix}1 & 1\\\\ 1 & -1\\end{bmatrix} = -1 - 1 = -2$ and $dA = |-2|\\,du\\,dv = ${texNum(COV_DET)}\\,du\\,dv$. The integrand: $x + y = (u + v) + (u - v) = 2u$.`,
        'Region: $x = u + v \\ge 0$ and $y = u - v \\ge 0$ give $-u \\le v \\le u$; $x + y = 2u \\le 4$ gives $u \\le 2$. So $0 \\le u \\le 2$, $-u \\le v \\le u$; in the other order $-2 \\le v \\le 2$, $|v| \\le u \\le 2$. (Check the corners: with $u = \\frac{x+y}{2}$, $v = \\frac{x-y}{2}$, the corners $(0,0)$, $(4,0)$, $(0,4)$ go to $(0,0)$, $(2,2)$, $(2,-2)$.)',
        `Order $dv\\,du$: $$\\int_0^2\\!\\int_{-u}^{u} 2u\\cdot 2\\,dv\\,du = \\int_0^2 \\Big[4uv\\Big]_{v=-u}^{v=u}du = \\int_0^2 8u^2\\,du = \\Big[\\frac{8u^3}{3}\\Big]_0^2 = ${texNum(COV_UV)}.$$`,
        `Order $du\\,dv$: $$\\int_{-2}^{2}\\!\\int_{|v|}^{2} 4u\\,du\\,dv = \\int_{-2}^{2}\\Big[2u^2\\Big]_{u=|v|}^{u=2}dv = \\int_{-2}^{2}(8 - 2v^2)\\,dv = 32 - \\frac{32}{3} = ${texNum(COV_UV2)}.$$`,
        `Check directly in $x, y$: $\\int_0^{4-x}(x + y)\\,dy = x(4 - x) + \\frac{(4 - x)^2}{2} = \\frac{16 - x^2}{2}$, and $\\int_0^4 \\frac{16 - x^2}{2}\\,dx = \\frac{1}{2}\\Big(64 - \\frac{64}{3}\\Big) = ${texNum(COV_XY)}$.`,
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
        p.contours(GL_F, [-4, -3, -2], { labels: true, domain: [0, 3, 0, 3] });
      },
      answer: { type: 'vector', value: [String(GL_MAX), String(GL_MIN)] },
      hints: [
        'Interior: $f_x = 2x - 2$, $f_y = 2y - 4$.',
        'On each edge one variable is fixed: minimize/maximize a one-variable quadratic, and don\'t forget the four corners.',
      ],
      solution: [
        `Interior: $f_x = 2x - 2 = 0$ and $f_y = 2y - 4 = 0$ give $(1, 2)$, inside the square, with $f(1, 2) = 1 + 4 - 2 - 8 = ${GL_F(1, 2)}$.`,
        'Edges, one variable fixed each time (a one-variable quadratic: set its derivative to $0$):',
        [
          '- $x = 0$: $f = y^2 - 4y$, derivative $2y - 4 = 0$ at $y = 2$.',
          '- $x = 3$: $f = 9 + y^2 - 6 - 4y = y^2 - 4y + 3$, derivative $2y - 4 = 0$ at $y = 2$.',
          '- $y = 0$: $f = x^2 - 2x$, derivative $2x - 2 = 0$ at $x = 1$.',
          '- $y = 3$: $f = x^2 + 9 - 2x - 12 = x^2 - 2x - 3$, derivative $2x - 2 = 0$ at $x = 1$.',
          '- The four corners: the ends of the edges.',
        ].join('\n'),
        'Candidates:',
        GL_CANDS.map((c) => `- $${c.pt}$ (${c.where}): $f = ${c.v}$`).join('\n'),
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
        const W = { rho: 1.2, theta: 0.2, phi: 0.5, drho: 0.9, dtheta: 0.9, dphi: 0.6 };
        const wPt = (sr, st, sp) => sphPt(W.rho + sr * W.drho, W.theta + st * W.dtheta, W.phi + sp * W.dphi);
        // dρ and ρ sin φ dθ placed by hand: the engine's `away` placement lands dρ on the outer corner and grazes the bottom arc.
        const sph = c.sphWedge({ ...W, color: C.yellow, labels: [null, '\\rho\\,d\\varphi', null], visible: false });
        const sphLabels = [
          c.label3d(wPt(0.5, 1, 0), 'd\\rho', { size: 30, anchor: 'right', offset: [22, 0], visible: false }),
          c.label3d(wPt(1, 0.5, 1), '\\rho\\sin\\varphi\\,d\\theta', { size: 30, anchor: 'below', offset: [0, 26], visible: false }),
        ];
        const caps = [
          ['dx\\,dy\\,dz', 170],
          ['r\\,dz\\,dr\\,d\\theta', 480],
          ['\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta', 790],
        ].map(([t, x]) => s.tex(t, { x, y: 435, size: 30, visible: false }));
        const next = s.text('Next: integrals over surfaces', { x: 480, y: 525, size: 32, color: C.muted, visible: false });
        return { a, b, c, box, cyl, sph, sphLabels, caps, next };
      },
      steps: [
        {
          say: 'Three volume elements, one idea: a small box, a cylindrical wedge, a spherical wedge, each with its own stretch factor.',
          hold: 3000,
          do: async (s, o) => {
            await s.all(o.a.fadeIn({ shift: [0, 0] }), o.b.fadeIn({ shift: [0, 0] }), o.c.fadeIn({ shift: [0, 0] }));
            const sphDraw = () => s.all(o.sph.draw(), o.caps[2].write(), ...o.sphLabels.map((l, i) => l.draw({ delay: 900 + i * 150 })));
            await s.stagger([() => s.all(o.box.draw(), o.caps[0].write()), () => s.all(o.cyl.draw(), o.caps[1].write()), sphDraw], 900);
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
