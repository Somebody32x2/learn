/**
 * Demo scenes for the 2D calculus components (viz/fields.js), shown in #/kit and meant as copy-paste examples for
 * lecture authors. Shape: [{ title, scene(s) → o, steps: [{ say, do(s, o) }] }]. Between them they call every
 * component and animation in docs/viz-calc2d.md.
 */
import { C } from '../core/stage.js';
import { num } from './fields.js';
import './plane.js';

const PI = Math.PI;
const TAU = 2 * PI;

export default [
  {
    title: 'Calc 2D: graph, tangent line, area under a curve',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 860, height: 520, range: [-1, 6, -1, 3.5], names: ['x', 'y'], visible: false });
      const f = (x) => 1.2 + 0.8 * Math.sin(x) + 0.15 * x;
      const g = p.graph(f, { domain: [-1, 6], label: 'y = f(x)', visible: false });
      const area = g.area(1, 5, { color: C.blue, visible: false });
      const tan = g.tangent(0.5, { length: 2.4, label: (m) => `m = ${num(m)}`, visible: false });
      return { p, g, area, tan };
    },
    steps: [
      { say: 'A graph $y = f(x)${y equals f of x} traces from left to right.', do: async (s, o) => { await o.p.draw(); await o.g.draw(); } },
      { say: 'A tangent line slides along it, and its slope updates as it goes.', do: async (s, o) => { await o.tan.draw(); await o.tan.slideTo(4.5, { duration: 2400 }); } },
      { say: 'The area under the curve sweeps in, then its right end moves.', do: async (s, o) => { await o.area.draw(); await o.area.growTo(3, { duration: 1400 }); } },
      { say: 'A graph can morph into another function.', do: async (s, o) => { await s.all(o.tan.fadeOut(), o.area.fadeOut()); await o.g.morphTo((x) => 0.4 + 0.12 * x * x); } },
    ],
  },

  {
    title: 'Calc 2D: parametric curve, moving point, velocity and acceleration',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 860, height: 540, range: [-3.5, 3.5, -2.2, 2.2], names: ['x', 'y'], visible: false });
      const r = (t) => [2.6 * Math.cos(t), 1.6 * Math.sin(2 * t)];
      const curve = p.parametric(r, { t: [0, TAU], arrows: 4, label: '\\vec r(t)', labelAt: 2.4, visible: false });
      const m = p.mover(curve, { t: 0, accel: true, scale: 0.45, alen: 0.18, visible: false });
      return { p, curve, m };
    },
    steps: [
      { say: 'The curve traces in parameter order; arrowheads show its orientation.', do: async (s, o) => { await o.p.draw({ duration: 800 }); await o.curve.draw({ duration: 2200 }); } },
      { say: 'A point rides the curve with its velocity in red and acceleration in purple.', do: async (s, o) => { await o.m.draw(); await o.m.moveT(PI, { duration: 3000 }); } },
      { say: 'With a trail, the curve is traced behind the point.', do: async (s, o) => { o.m.trail = true; await o.m.moveT(TAU, { duration: 3000 }); } },
    ],
  },

  {
    title: 'Calc 2D: polar coordinates and a polar curve',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 760, height: 540, range: [-2.8, 2.8, -2, 2], names: ['x', 'y'], labels: false, grid: false, visible: false });
      const grid = p.polarGrid({ rStep: 0.5, thetaStep: PI / 6, visible: false });
      const pt = p.polarPoint([1.8, PI / 3], { legs: true, label: '(r, \\theta)', visible: false });
      const rose = p.polarCurve((t) => 1.8 * Math.cos(2 * t), { theta: [0, TAU], color: C.blue, visible: false });
      return { p, grid, pt, rose };
    },
    steps: [
      { say: 'The polar grid: circles of constant $r${r} and rays of constant $\\theta${theta}.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.grid.draw(); } },
      { say: 'A point is reached by a ray of length $r${r}, turned $\\theta${theta} from the positive x-axis.', do: (s, o) => o.pt.draw() },
      { say: 'Its coordinates update as it moves.', do: (s, o) => o.pt.moveTo([1.2, (5 * PI) / 6], { duration: 1800 }) },
      { say: 'The rose $r = \\cos 2\\theta${r equals cosine two theta} is swept by its ray; negative $r${r} points backwards.', do: async (s, o) => { await o.pt.fadeOut(); await o.rose.sweep({ duration: 5000 }); o.rose.hideRay(); } },
    ],
  },

  {
    title: 'Calc 2D: contour map, filled bands, gradient field',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 860, height: 540, range: [-3.2, 3.2, -2, 2], names: ['x', 'y'], visible: false });
      const f = (x, y) => (x * x) / 4 + y * y;
      const c = p.contours(f, [0.5, 1, 2, 3, 4], { labels: true, fill: true, visible: false });
      const gf = p.gradientField(f, { step: 0.8, normalize: true, maxLen: 0.5, colorBy: null, color: C.red, visible: false });
      return { p, c, gf };
    },
    steps: [
      { say: 'Level curves draw from low to high over coloured bands, each labelled with its value.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.c.draw(); } },
      { say: 'One level is highlighted, the rest dim.', do: (s, o) => o.c.highlight(2) },
      { say: 'A new level is added, then the map goes back to normal.', do: async (s, o) => { await o.c.addLevel(1.5, { label: true }); await o.c.unhighlight(); } },
      { say: 'The gradient field: every arrow crosses the level curves at right angles, pointing uphill.', do: (s, o) => o.gf.draw() },
    ],
  },

  {
    title: 'Calc 2D: heat map and critical points',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 600, height: 560, range: [-2.2, 2.2, -2.05, 2.05], names: ['x', 'y'], visible: false });
      const f = (x, y) => x ** 3 - 3 * x + y ** 3 - 3 * y;
      const heat = p.heatmap(f, { visible: false });
      const lines = p.contours(f, 10, { ramp: false, color: C.muted, width: 2, visible: false });
      const pts = [
        p.critical([1, 1], 'min', { label: '\\text{min}', visible: false }),
        p.critical([-1, -1], 'max', { label: '\\text{max}', visible: false }),
        p.critical([1, -1], 'saddle', { label: '\\text{saddle}', visible: false }),
        p.critical([-1, 1], 'saddle', { visible: false }),
      ];
      return { p, heat, lines, pts };
    },
    steps: [
      { say: 'A heat map: colour stands for height, blue low and red high.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.heat.draw(); } },
      { say: 'Thin level curves on top show the shape.', do: (s, o) => o.lines.draw() },
      { say: 'Critical points: a minimum, a maximum, and two saddles.', do: (s, o) => s.stagger(o.pts.map((c) => () => c.draw()), 250) },
    ],
  },

  {
    title: 'Calc 2D: directional derivative',
    scene(s) {
      const p = s.plane({ x: 330, y: 300, width: 600, height: 540, range: [-2.5, 2.5, -2.25, 2.25], names: ['x', 'y'], visible: false });
      const f = (x, y) => (x * x + x * y + y * y) / 2;
      const c = p.contours(f, [0.25, 0.75, 1.5, 2.5], { ramp: false, color: C.muted, width: 2, visible: false });
      const d = p.directional(f, [0.6, 0.4], { angle: 0, gscale: 1, polarPlot: true, readout: { x: 790, y: 120 }, visible: false });
      return { p, c, d };
    },
    steps: [
      { say: 'At a point: the unit vector $\\vec u${u}, the gradient, and the projection of the gradient on $\\vec u${u}.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.c.draw({ duration: 800 }); await o.d.draw(); } },
      { say: 'Turning $\\vec u${u} toward the gradient makes the directional derivative largest.', do: (s, o) => o.d.turnTo(o.d.gradAngle()) },
      { say: 'Perpendicular to the gradient it is zero: along the level curve.', do: (s, o) => o.d.turnTo(o.d.gradAngle() + PI / 2) },
      { say: 'Its tip traces a circle whose diameter is the gradient.', do: (s, o) => o.d.turnTo(o.d.gradAngle() + PI * 1.5, { duration: 2400 }) },
      { say: 'Moved to another point, everything updates.', do: (s, o) => o.d.moveTo([-1, 0.9], { duration: 1600 }) },
    ],
  },

  {
    title: 'Calc 2D: Lagrange multipliers (tangency)',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 600, height: 560, range: [-3, 3, -2.8, 2.8], names: ['x', 'y'], visible: false });
      const f = (x, y) => x + y;
      const c = p.contours(f, [-2 * Math.SQRT2, -2, -1, 0, 1, 2, 2 * Math.SQRT2], { ramp: true, width: 2.5, visible: false });
      const L = p.lagrange(f, (x, y) => x * x + y * y, 4, { at: [2, -0.4], visible: false });
      return { p, c, L };
    },
    steps: [
      { say: 'Level lines of $f = x + y${f equals x plus y}, and the constraint circle in purple.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.c.draw({ duration: 900 }); await o.L.draw(); } },
      { say: 'Sliding along the constraint, the two gradients turn at different rates.', do: (s, o) => o.L.slide([0.3, 2], { duration: 2200 }) },
      { say: 'Where they are parallel the point turns yellow: the constrained maximum.', do: (s, o) => o.L.slide([Math.SQRT2, Math.SQRT2]) },
    ],
  },

  {
    title: 'Calc 2D: type I and type II regions, switching the order',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 600, height: 530, range: [-0.3, 1.4, -0.3, 1.2], names: ['x', 'y'], labels: false, visible: false });
      const R = p.region({ x: [0, 1], y: [(x) => x * x, (x) => x], tex: { a: '0', b: '1', lo: 'y = x^2', hi: 'y = x' } }, { visible: false });
      const st = R.strip(0.5, { visible: false });
      return { p, R, st };
    },
    steps: [
      { say: 'The region between $y = x^2${y equals x squared} and $y = x${y equals x}.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.R.draw(); } },
      { say: 'Type one: a vertical strip enters at the lower curve and leaves at the upper one, for x from zero to one.', do: (s, o) => o.st.draw() },
      { say: 'It sweeps across.', do: async (s, o) => { await o.st.sweep(0.1, { duration: 1000 }); await o.st.sweep(0.8, { duration: 2400 }); } },
      {
        say: 'Switch the order: now horizontal strips, from $x = y${x equals y} to $x = \\sqrt y${x equals root y}.',
        do: (s, o) => o.R.switchTo({ y: [0, 1], x: [(y) => y, (y) => Math.sqrt(y)], tex: { a: '0', b: '1', lo: 'x = y', hi: 'x = \\sqrt{y}' } }),
      },
      { say: 'The new strip sweeps from bottom to top.', do: (s, o) => o.R.activeStrip.sweep(0.75, { duration: 2400 }) },
    ],
  },

  {
    title: 'Calc 2D: Riemann sums over a region',
    scene(s) {
      const p = s.plane({ x: 300, y: 300, width: 520, height: 520, range: [-0.3, 2.3, -0.3, 2.3], names: ['x', 'y'], visible: false });
      const R = p.region({ x: [0, 2], y: [0, (x) => Math.sqrt(Math.max(0, 4 - x * x))] }, { visible: false });
      const sum = p.riemann(R, { n: 4, f: (x, y) => x * y, readout: { x: 760, y: 220 }, visible: false });
      const exact = s.tex('\\iint_R xy\\,dA = 2', { x: 760, y: 320, size: 36, visible: false });
      return { p, R, sum, exact };
    },
    steps: [
      { say: 'A quarter disk.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.R.draw(); } },
      { say: 'Cells whose midpoints lie inside, coloured by $f = xy${f equals x y}, with the Riemann sum.', do: (s, o) => o.sum.draw() },
      { say: 'Refining the grid, the sum settles toward the integral.', do: async (s, o) => { await o.sum.refine(8); await o.sum.refine(16); await o.sum.refine(32); await o.exact.fadeIn(); } },
    ],
  },

  {
    title: 'Calc 2D: polar region, ray strip, dA = r dr dθ',
    scene(s) {
      const p = s.plane({ x: 480, y: 290, width: 700, height: 480, range: [-1.3, 2.5, -0.6, 2], names: ['x', 'y'], labels: false, grid: false, visible: false });
      const grid = p.polarGrid({ rStep: 0.5, thetaStep: PI / 6, visible: false });
      const R = p.region({ theta: [0, PI], r: [0, (t) => 1 + Math.cos(t)], tex: { a: '\\theta = 0', b: '\\theta = \\pi', hi: 'r = 1 + \\cos\\theta' } }, { color: C.teal, visible: false });
      const st = R.strip(PI / 4, { visible: false });
      const tile = p.polarTile([1, PI / 3], { dr: 0.35, dtheta: PI / 9, visible: false });
      const cells = p.riemann(R, { n: [4, 9], visible: false });
      return { p, grid, R, st, tile, cells };
    },
    steps: [
      { say: 'The top half of a cardioid on the polar grid.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.grid.draw({ duration: 900 }); await o.R.draw(); } },
      { say: 'A ray strip runs from the origin out to the curve, for theta from zero to pi.', do: async (s, o) => { await o.st.draw(); await o.st.sweep(PI * 0.6, { duration: 2600 }); } },
      { say: 'The area element: a little polar tile, $dr${d r} by $r\\,d\\theta${r d theta}.', do: async (s, o) => { await o.st.fadeOut(); await o.tile.grow(); await o.tile.resize(0.25, PI / 14); } },
      { say: 'Polar cells fill the region.', do: async (s, o) => { await o.tile.fadeOut(); await o.cells.draw(); await o.cells.refine([8, 18]); } },
    ],
  },

  {
    title: 'Calc 2D: change of variables, a grid warped by a map',
    scene(s) {
      const uv = s.plane({ x: 175, y: 290, width: 290, height: 400, range: [-0.3, 2.4, -0.3, 3.4], names: ['r', '\\theta'], visible: false });
      const xy = s.plane({ x: 670, y: 290, width: 520, height: 412, range: [-2.4, 2.4, -0.4, 3.4], names: ['x', 'y'], visible: false });
      const T = (r, t) => [r * Math.cos(t), r * Math.sin(t)];
      const spec = { x: [0, 2], y: [0, PI] };
      const srcR = uv.region(spec, { color: C.teal, visible: false });
      const srcT = uv.tile([1.2, 0.8], [0.3, 0.4], { visible: false });
      const R = xy.region(spec, { color: C.teal, visible: false });
      const tile = xy.tile([1.2, 0.8], [0.3, 0.4], { visible: false });
      const map = s.tex('T(r, \\theta) = (r\\cos\\theta,\\ r\\sin\\theta)', { x: 480, y: 555, size: 34, visible: false });
      return { uv, xy, T, srcR, srcT, R, tile, map };
    },
    steps: [
      { say: 'A rectangle in the $r\\theta${r theta} plane, copied into the $xy${x y} plane.', do: async (s, o) => { await s.all(o.uv.draw({ duration: 700 }), o.xy.draw({ duration: 700 })); await s.all(o.srcR.draw(), o.R.draw(), o.srcT.draw(), o.tile.draw()); } },
      { say: 'The polar map bends the grid: lines of constant $r${r} become circles, constant $\\theta${theta} become rays.', do: async (s, o) => { await o.map.fadeIn(); await o.xy.applyMap(o.T, { duration: 2600 }); } },
      { say: 'The small tile becomes nearly a parallelogram, spanned by the partial derivatives; its area is the Jacobian times $dr\\,d\\theta${d r d theta}.', do: (s, o) => o.tile.jacobian({ labels: ['T_r\\,dr', 'T_\\theta\\,d\\theta'] }).draw() },
    ],
  },

  {
    title: 'Calc 2D: vector field, flow particles, streamlines',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 860, height: 540, range: [-3.2, 3.2, -2, 2], names: ['x', 'y'], visible: false });
      const F = (x, y) => [-y, x];
      const G = (x, y) => [x * 0.5 - y, x + y * 0.5];
      const field = p.vectorField(F, { step: 0.5, visible: false });
      const flow = p.flow(F, { particles: 50, life: 3, visible: false });
      const lines = p.streamlines(G, { n: 16, length: 8, visible: false });
      return { p, F, G, field, flow, lines };
    },
    steps: [
      { say: 'A rotation field, arrows coloured by length.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.field.draw(); } },
      { say: 'Particles drift along it; their positions depend only on time, so seeking is exact.', do: async (s, o) => { await o.flow.draw(); await o.flow.run(4000); } },
      { say: 'The field morphs into a spiral source.', do: async (s, o) => { await o.flow.fadeOut(); await o.field.setField(o.G); } },
      { say: 'Streamlines follow it outward.', do: (s, o) => o.lines.draw() },
    ],
  },

  {
    title: 'Calc 2D: curl paddle wheel and divergence ring',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 860, height: 540, range: [-3.2, 3.2, -2, 2], names: ['x', 'y'], visible: false });
      const F = (x, y) => [Math.sin(y), 0.6 * x];
      const field = p.vectorField(F, { step: 0.5, visible: false });
      const wheel = p.paddle([-1.6, 0.4], F, { label: '\\operatorname{curl}\\vec F', visible: false });
      const wheel2 = p.paddle([1.6, 0], F, { visible: false });
      const ring = p.divMarker([0, -1], (x, y) => [0.6 * x, 0.6 * (y + 1)], { radius: 0.4, period: 1.4, visible: false });
      return { p, field, wheel, wheel2, ring };
    },
    steps: [
      { say: 'Paddle wheels turn at half the curl: counter-clockwise where the curl is positive.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.field.draw(); await s.all(o.wheel.draw(), o.wheel2.draw()); await s.all(o.wheel.spin(4000), o.wheel2.spin(4000)); } },
      { say: 'A ring of dots carried by a source field swells: positive divergence.', do: async (s, o) => { await s.all(o.field.fadeOut(), o.wheel.fadeOut(), o.wheel2.fadeOut()); await o.ring.draw(); await o.ring.run(3600); } },
    ],
  },

  {
    title: 'Calc 2D: work along a path (line integral)',
    scene(s) {
      const p = s.plane({ x: 280, y: 300, width: 520, height: 336, range: [-3.4, 3.4, -2.2, 2.2], names: ['x', 'y'], visible: false });
      const F = (x, y) => [-y, 0.6];
      const field = p.vectorField(F, { step: 0.8, colorBy: null, color: C.muted, width: 2.5, visible: false });
      const w = p.walker(F, (t) => [t, 1.2 * Math.sin(t)], { t: [-3, 3], Fscale: 0.6, readout: { x: 770, y: 90 }, plot: { x: 770, y: 410, width: 320, height: 230 }, visible: false });
      return { p, field, w };
    },
    steps: [
      { say: 'A field, a path, and at the point the field $\\vec F${F} and the unit tangent $\\vec T${T}.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.field.draw({ duration: 700 }); await o.w.draw(); } },
      { say: 'The green bar is $\\vec F \\cdot \\vec T${F dot T}; beside it, its running area is the work so far.', do: (s, o) => o.w.go(0, { duration: 3200 }) },
      { say: 'Where the field fights the motion the area goes negative.', do: (s, o) => o.w.go(3, { duration: 3200 }) },
    ],
  },

  {
    title: "Calc 2D: Green's theorem, circulation cells cancel",
    scene(s) {
      const p = s.plane({ x: 480, y: 280, width: 780, height: 468, range: [-3, 3, -1.8, 1.8], names: ['x', 'y'], labels: false, visible: false });
      const F = (x, y) => [-y, 0.5 * x * x];
      const cells = p.circulation(F, { x: [-2.4, 2.4], y: [-1.2, 1.2], n: [5, 3], visible: false });
      const note = s.tex('\\oint_{\\partial R} \\vec F\\cdot d\\vec r = \\iint_R \\operatorname{curl}\\vec F\\,dA', { x: 480, y: 560, size: 34, visible: false });
      return { p, cells, note };
    },
    steps: [
      { say: 'Cut the rectangle into cells, each with its counter-clockwise circulation; blue cells have positive curl, red negative.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.cells.draw(); } },
      { say: 'Circulation runs around every cell.', do: (s, o) => o.cells.spin(3000) },
      { say: 'Shared edges are crossed both ways and cancel; only the outer boundary is left.', do: async (s, o) => { await o.cells.cancel(); await o.note.fadeIn(); } },
    ],
  },

  {
    title: "Calc 2D: flux form, orientation, outward normals",
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 760, height: 540, range: [-2.8, 2.8, -2, 2], names: ['x', 'y'], labels: false, visible: false });
      const disk = { theta: [0, TAU], r: [1.6] };
      const R = p.region(disk, { color: C.teal, visible: false });
      const orient = R.orient({ count: 8, visible: false });
      const normals = R.normals({ count: 12, length: 0.5, color: C.purple, visible: false });
      const F = (x, y) => [x + 0.3 * y, y];
      const flux = p.circulation(F, { region: disk, n: [6, 6], x: [-1.8, 1.8], y: [-1.8, 1.8], mode: 'flux', visible: false });
      return { p, R, orient, normals, flux };
    },
    steps: [
      { say: 'Positive orientation: the boundary runs counter-clockwise, the region on its left.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await o.R.draw(); await o.orient.draw(); } },
      { say: 'Outward unit normals along the boundary.', do: (s, o) => o.normals.draw() },
      { say: 'Flux cells: arrows show the flow out of each cell.', do: async (s, o) => { await s.all(o.orient.fadeOut(), o.normals.fadeOut()); await o.flux.draw(); } },
      { say: 'Flux across shared edges cancels; what is left crosses the boundary.', do: (s, o) => o.flux.cancel() },
    ],
  },

  {
    title: 'Calc 2D: limits along paths, with a plot panel',
    scene(s) {
      const p = s.plane({ x: 270, y: 300, width: 480, height: 480, range: [-0.4, 1.6, -0.4, 1.6], names: ['x', 'y'], visible: false });
      const f = (x, y) => (2 * x * y) / (x * x + y * y);
      const line = p.parametric((t) => [t, t], { t: [0, 1.5], color: C.blue, visible: false });
      const para = p.parametric((t) => [t, t * t], { t: [0, 1.25], color: C.red, visible: false });
      const m1 = p.mover(line, { t: 1.4, velocity: false, color: C.blue, visible: false });
      const m2 = p.mover(para, { t: 1.2, velocity: false, color: C.red, visible: false });
      const ax = s.axes({ x: 720, y: 300, width: 380, height: 280, range: [0, 1.5, -0.2, 1.3], names: ['t', 'f'], visible: false });
      const g1 = ax.graph((t) => f(t, t), { domain: [0.02, 1.5], color: C.blue, visible: false });
      const g2 = ax.graph((t) => f(t, t * t), { domain: [0.02, 1.5], color: C.red, visible: false });
      const k1 = ax.marker(1.4, { graph: g1, color: C.blue, visible: false });
      const k2 = ax.marker(1.2, { graph: g2, color: C.red, visible: false });
      const eps = p.disk([0, 0], 0.5, { label: '\\varepsilon', visible: false });
      return { p, line, para, m1, m2, ax, g1, g2, k1, k2, eps };
    },
    steps: [
      { say: 'Two paths into the origin: the line $y = x${y equals x} and the parabola $y = x^2${y equals x squared}.', do: async (s, o) => { await s.all(o.p.draw({ duration: 700 }), o.ax.draw({ duration: 700 })); await s.all(o.line.draw(), o.para.draw(), o.g1.draw(), o.g2.draw()); } },
      { say: 'Points slide in along each path while the plot follows the values of $f${f}.', do: async (s, o) => { await s.all(o.m1.draw(), o.m2.draw(), o.k1.draw(), o.k2.draw()); await s.all(o.m1.moveT(0.03, { duration: 3000 }), o.m2.moveT(0.03, { duration: 3000 }), o.k1.slideTo(0.03, { duration: 3000 }), o.k2.slideTo(0.03, { duration: 3000 })); } },
      { say: 'One heads to one, the other to zero, so the limit does not exist; no disk around the origin keeps the values close.', do: async (s, o) => { await o.eps.draw(); await o.eps.resize(0.15, { duration: 1500 }); } },
    ],
  },

  {
    title: 'Calc 2D: open and closed sets, boundary probes',
    scene(s) {
      const p = s.plane({ x: 480, y: 300, width: 860, height: 520, range: [-3.3, 3.3, -2, 2], names: ['x', 'y'], labels: false, visible: false });
      const open = p.region({ x: [-3, -0.6], y: [-1.2, (x) => 1.2 - 0.2 * (x + 1.8) ** 2] }, { open: true, color: C.blue, visible: false });
      const closed = p.region({ x: [0.6, 2.8], y: [(x) => -1.2 + 0.3 * Math.sin(3 * x), 1.2] }, { color: C.green, visible: false });
      const inner = p.disk([-1.8, 0], 0.4, { visible: false });
      const edge = p.disk([-1.8, -1.2], 0.4, { color: C.red, visible: false });
      return { p, open, closed, inner, edge };
    },
    steps: [
      { say: 'A dashed boundary marks an open set; a solid one a closed set.', do: async (s, o) => { await o.p.draw({ duration: 700 }); await s.all(o.open.draw(), o.closed.draw()); } },
      { say: 'An interior point has a small disk inside the set.', do: async (s, o) => { await o.inner.draw(); await o.inner.resize(0.6); } },
      { say: 'A boundary point: every disk around it pokes outside, however small.', do: async (s, o) => { await o.edge.draw(); await o.edge.resize(0.15, { duration: 1400 }); } },
    ],
  },
];
