/**
 * Demo scenes for the Calculus III 3D components (viz/space.js canvas spaces, viz/surface.js), shown in #/kit and
 * meant as copy-paste examples for lecture authors. Shape: [{ title, scene(s) → o, steps: [{ say, do(s, o) }] }].
 * Between them they call every component and animation in docs/viz-calc3d.md.
 */
import { C } from '../core/stage.js';
import './space.js';
import { P } from './surface.js';

const paraboloid = (x, y) => 4 - x * x - y * y;

export default [
  {
    title: '3D space: axes, ticks, floor, camera',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 320, size: 420, range: 3, floor: true, tickLabels: 2, perspective: 5, visible: false });
      const P0 = sp.plane({ normal: [0, 0, 1], d: 1 }, { color: C.teal, visible: false });
      const u = sp.vector([2, 1, 2.5], { label: '\\vec{u}', visible: false });
      const p = sp.point([-1, 2, 1], { color: C.red, label: 'P', visible: false });
      return { sp, u, P0, p };
    },
    steps: [
      { say: 'Axes x, y and z draw in, with tick marks and a floor grid.', do: (s, o) => o.sp.draw() },
      { say: 'A vector pierces a plane: the part below it shows through the plane.', do: (s, o) => s.all(o.P0.draw(), o.u.grow({ delay: 300 }), o.p.draw({ delay: 700 })) },
      { say: 'The camera orbits and tilts; everything stays depth sorted.', do: async (s, o) => { await o.sp.orbit(90, 3000); await o.sp.rotate(undefined, 45); } },
    ],
  },

  {
    title: 'Graph surface: grow, colour by height, morph',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 330, size: 420, range: [[-2.5, 2.5], [-2.5, 2.5], [-1, 4.5]], floor: true });
      const S = sp.surface(paraboloid, { domain: { disk: 2 }, colorBy: 'height', visible: false });
      const t = s.tex('z = 4 - x^2 - y^2', { x: 40, y: 64, size: 36, anchor: [0, 0.5], visible: false });
      const t2 = s.tex('z = 4 - x^2 - y^2 + \\sin(2x)', { x: 40, y: 64, size: 36, anchor: [0, 0.5], visible: false });
      return { sp, S, t, t2 };
    },
    steps: [
      { say: 'The graph sweeps in over a disk, coloured by height.', do: (s, o) => s.all(o.S.grow(), o.t.fadeIn()) },
      { say: 'It morphs into another function on the same grid.', do: (s, o) => s.all(o.S.setFn((x, y) => paraboloid(x, y) + Math.sin(2 * x), { duration: 1600 }), o.t.fadeOut(), o.t2.fadeIn()) },
      { say: 'And it can turn translucent.', do: (s, o) => o.S.setOpacity(0.5) },
    ],
  },

  {
    title: 'General regions: type I, polar, any region',
    scene(s) {
      const sp = s.space3d({ x: 260, y: 330, size: 300, range: [[-0.2, 2.2], [-0.2, 2.2], [0, 2.4]], floor: true, ticks: 0.5 });
      const dom = { x: [0, 2], y: [0, (x) => x * (2 - x) + 0.2] };
      const S = sp.surface((x, y) => 1.9 - 0.35 * x, { domain: dom, color: C.blue, visible: false });
      const R = sp.region(dom, { visible: false });
      const sp2 = s.space3d({ x: 700, y: 330, size: 300, range: [[-2.2, 2.2], [-2.2, 2.2], [0, 3]], floor: true });
      const ring = { region: (x, y) => x * x + y * y > 0.6 && Math.abs(x) + Math.abs(y) < 2, bounds: [-2, 2, -2, 2] };
      const S2 = sp2.surface((x, y) => 2.4 - 0.2 * (x * x + y * y), { domain: ring, color: C.teal, res: 40, visible: false });
      const R2 = sp2.region(ring, { color: C.teal, visible: false });
      return { S, R, S2, R2 };
    },
    steps: [
      { say: 'A type I region, x from 0 to 2 and y between two curves: its shadow, then the surface over it.', do: async (s, o) => { await o.R.grow({ duration: 900 }); await o.S.grow(); } },
      { say: 'Any region given by a test on x and y works too.', do: async (s, o) => { await o.R2.grow({ duration: 900 }); await o.S2.grow({ along: 'v' }); } },
    ],
  },

  {
    title: 'Traces: slicing planes, a slice flying in, labelled level curves',
    scene(s) {
      const sp = s.space3d({ x: 600, y: 330, size: 380, range: [[-2.5, 2.5], [-2.5, 2.5], [-1, 4.5]], floor: true });
      const S = sp.surface(paraboloid, { domain: [-2, 2, -2, 2], color: C.blue, opacity: 0.85 });
      const cut = S.slice('x', 1, { visible: false });
      cut.trace.set({ opacity: 0 });
      const levels = S.contours([0.5, 1.5, 2.5, 3.5], { labels: true, visible: false });
      // the slice x = 1 drawn flat in a side panel: z = 3 − y², y ∈ [−2, 2]
      const pts = Array.from({ length: 41 }, (_, i) => {
        const y = -2 + i / 10;
        return [60 + (y + 2) * 45, 380 - (3 - y * y) * 50];
      });
      const flat = s.path(`M ${pts.map((p) => p.join(' ')).join(' L ')}`, { color: C.yellow, width: 5, visible: false });
      const tag = s.tex('x = 1:\\ z = 3 - y^2', { x: 150, y: 470, size: 32, visible: false });
      return { sp, S, cut, levels, flat, tag };
    },
    steps: [
      { say: 'The plane x = 1 cuts the surface.', do: (s, o) => o.cut.plane.draw() },
      { say: 'In that plane the cut is the parabola z = 3 − y².', do: (s, o) => s.all(o.flat.draw(), o.tag.fadeIn()) },
      { say: 'It flies into place on the surface: the trace.', do: (s, o) => o.cut.trace.flyFrom(o.flat, { duration: 1600 }) },
      { say: 'The plane slides and the trace follows.', do: (s, o) => o.cut.moveTo(-1.2, { duration: 2000 }) },
      { say: 'Level curves z = c, labelled, drawn on the surface…', do: (s, o) => s.all(o.cut.fadeOut(), o.flat.fadeOut(), o.tag.fadeOut(), o.levels.draw({ lag: 150 })) },
      { say: '…drop to the floor: the contour map.', do: (s, o) => s.all(o.levels.drop(), o.S.animate({ opacity: 0.3 })) },
    ],
  },

  {
    title: 'Quadric surfaces (presets)',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 320, size: 380, range: 3, floor: false, ticks: 0 });
      const list = [
        ['x^2 + y^2 + z^2 = 4', sp.parametric(P.sphere({ r: 2 }), { color: C.blue, visible: false })],
        ['\\tfrac{x^2}{4} + y^2 + \\tfrac{z^2}{2} = 1', sp.parametric(P.ellipsoid({ a: 2, b: 1, c: 1.4 }), { color: C.teal, visible: false })],
        ['z^2 = x^2 + y^2', sp.parametric(P.cone({ h: [-2.5, 2.5] }), { color: C.orange, visible: false })],
        ['x = y^2 + z^2', sp.parametric(P.paraboloid({ h: 2.8, axis: 'x', center: [-1.4, 0, 0] }), { color: C.green, colorBy: 'height', visible: false })],
        ['z = x^2 - y^2', sp.surface(P.saddle({ domain: [-1.8, 1.8, -1.8, 1.8] }), { colorBy: 'height', visible: false })],
        ['x^2 + y^2 - z^2 = 1', sp.parametric(P.hyperboloid1({ h: 2.4 }), { color: C.purple, visible: false })],
        ['z^2 - x^2 - y^2 = 1', [sp.parametric(P.hyperboloid2({ h: 2.8 }), { color: C.red, visible: false }), sp.parametric(P.hyperboloid2({ h: 2.8, sheet: -1 }), { color: C.red, visible: false })]],
        ['x^2 + z^2 = 1', sp.parametric(P.cylinder({ r: 1, h: [-2.5, 2.5], axis: 'y' }), { color: C.yellow, visible: false })],
      ];
      const labels = list.map(([t]) => s.tex(t, { x: 40, y: 60, size: 36, anchor: [0, 0.5], visible: false }));
      return { sp, list: list.map(([, m]) => [m].flat()), labels };
    },
    steps: Array.from({ length: 8 }, (_, i) => ({
      say: ['A sphere.', 'An ellipsoid.', 'A double cone.', 'A paraboloid opening along x.', 'A hyperbolic paraboloid, the saddle.', 'A hyperboloid of one sheet.', 'A hyperboloid of two sheets.', 'A cylinder along the y-axis.'][i],
      do: (s, o) =>
        s.all(
          i > 0 && o.list[i - 1].map((m) => m.fadeOut()),
          i > 0 && o.labels[i - 1].fadeOut(),
          o.list[i].map((m) => m.grow({ along: 'v', duration: 1200 })),
          o.labels[i].fadeIn(),
        ),
    })),
  },

  {
    title: 'More surfaces: torus, helicoid, generalized cylinder',
    scene(s) {
      const a = s.space3d({ x: 170, y: 330, size: 260, range: 3, axes: false });
      const b = s.space3d({ x: 480, y: 330, size: 260, range: [[-2.2, 2.2], [-2.2, 2.2], [0, 3.4]], axes: false });
      const c = s.space3d({ x: 780, y: 320, size: 250, range: 2.2, ticks: 0 });
      const torus = a.parametric(P.torus({ R: 2, r: 0.8 }), { color: C.purple, visible: false });
      const heli = b.parametric(P.helicoid({ R: 2, turns: 1.5, c: 0.34 }), { color: C.teal, mesh: [4, 12], visible: false });
      const cyl = c.parametric(P.genCylinder({ curve: (y) => [y, y * y], s: [-1.45, 1.45], along: 'x', extent: [-2, 2] }), { color: C.orange, visible: false });
      const tags = [['\\text{torus}', 170], ['\\text{helicoid}', 480], ['z = y^2', 780]].map(([t, x]) => s.tex(t, { x, y: 525, size: 32, visible: false }));
      return { torus, heli, cyl, tags, a, b, c };
    },
    steps: [
      { say: 'A torus, a helicoid, and the cylinder z = y squared swept along x.', do: (s, o) => s.all(o.torus.grow({ along: 'u' }), o.heli.grow({ along: 'v', delay: 200 }), o.cyl.grow({ delay: 400 }), o.tags.map((t) => t.fadeIn({ delay: 600 }))) },
      { say: 'Three spaces orbit together.', do: (s, o) => s.all(o.a.orbit(60, 2500), o.b.orbit(60, 2500), o.c.orbit(60, 2500)) },
    ],
  },

  {
    title: 'Parametric surface: grid curves, patch, normal, Φ_u and Φ_v',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 320, size: 400, range: 2.6, ticks: 0, axes: false });
      const S = sp.parametric(P.sphere({ r: 2 }), { color: C.blue, mesh: [12, 8], visible: false });
      const iu = S.isoCurve('u', 0.6, { color: C.yellow, visible: false });
      const iv = S.isoCurve('v', 1.0, { color: C.green, visible: false });
      const patch = S.patch(0.6, 0.95, 1.0, 1.3, { visible: false });
      const { du, dv } = S.tangentsAt(0.6, 1.0, { scale: 0.6, visible: false });
      const n = S.normalAt(0.6, 1.0, { length: 1.3, label: '\\vec{N}', visible: false });
      return { sp, S, iu, iv, patch, du, dv, n };
    },
    steps: [
      { say: 'The sphere Φ(θ, φ) sweeps in.', do: (s, o) => o.S.grow({ along: 'v' }) },
      { say: 'Grid curves: θ fixed, then φ fixed.', do: (s, o) => s.all(o.iu.draw(), o.iv.draw({ delay: 400 })) },
      { say: 'A small patch of the surface…', do: (s, o) => o.patch.grow({ duration: 800 }) },
      { say: '…its edge vectors Φ_u, Φ_v and the normal N = Φ_u × Φ_v.', do: async (s, o) => { await s.all(o.du.grow(), o.dv.grow({ delay: 200 })); await o.n.grow(); } },
      { say: 'The normal slides over the surface.', do: (s, o) => s.all(o.n.slide([2.2, 0.6], { duration: 1800 }), o.du.fadeOut(), o.dv.fadeOut()) },
    ],
  },

  {
    title: 'Curves: helix, moving point, velocity, acceleration, projection',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 300, size: 340, range: [[-2, 2], [-2, 2], [0, 4]], floor: true });
      const r = (t) => [1.5 * Math.cos(t), 1.5 * Math.sin(t), t / (2 * Math.PI) * 1.6];
      const h = sp.curve(r, { t: [0, 4 * Math.PI], visible: false, arrows: 4 });
      const m = h.marker(0, { velocity: { scale: 0.6 }, acceleration: { scale: 0.6 }, visible: false });
      const sh = h.projection('xy', { drops: 6, visible: false });
      return { sp, h, m, sh };
    },
    steps: [
      { say: 'The helix is traced out with its moving point.', do: (s, o) => s.all(o.m.draw(), o.h.trace({ marker: o.m, duration: 3000 })) },
      { say: 'Velocity and acceleration ride along as t changes.', do: (s, o) => o.m.moveT(2.5 * Math.PI, { duration: 2400 }) },
      { say: 'Its shadow on the xy-plane is the circle.', do: (s, o) => o.sh.draw({ lag: 100 }) },
    ],
  },

  {
    title: 'Tangent plane and gradient',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 330, size: 400, range: [[-2.5, 2.5], [-2.5, 2.5], [-1, 4.5]], floor: true });
      const f = (x, y) => 3 - 0.4 * x * x - 0.25 * y * y + 0.3 * x;
      const S = sp.surface(f, { domain: [-2.2, 2.2, -2.2, 2.2], color: C.blue, opacity: 0.8 });
      const T = sp.tangentPlane(S, [1, 0.8], { extent: 0.9, visible: false });
      const g = sp.gradient(f, [1, 0.8], { scale: 1.4, visible: false });
      return { sp, S, T, g };
    },
    steps: [
      { say: 'The tangent plane at a point, with the x- and y-slice tangent lines.', do: (s, o) => o.T.draw() },
      { say: 'Under it, in the xy-plane, the gradient points uphill.', do: (s, o) => o.g.grow() },
      { say: 'Both slide to a new point together.', do: (s, o) => s.all(o.T.moveTo([1.6, -0.9], { duration: 2000 }), o.g.moveAt([1.6, -0.9], { duration: 2000 })) },
    ],
  },

  {
    title: 'Solids: between surfaces, stick, sweeping slab',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 320, size: 330, range: [[-0.4, 2.4], [-0.4, 2.4], [0, 3]], floor: true, ticks: 0.5 });
      const dom = [0, 2, 0, 2];
      const E = sp.solid({ domain: dom, top: (x, y) => 2.4 - 0.3 * x * x - 0.2 * y, bottom: (x, y) => 0.3 + 0.1 * x * y, color: C.teal, opacity: 0.55, visible: false });
      const shadow = sp.region(dom, { visible: false });
      const st = E.stick(0.6, 0.8, { visible: false });
      const slab = E.slab('x', 0.1, 0.22, { visible: false });
      return { sp, E, shadow, st, slab };
    },
    steps: [
      { say: 'The solid between two surfaces over a square, and its shadow on the floor.', do: (s, o) => s.all(o.shadow.grow({ duration: 800 }), o.E.draw({ delay: 400 })) },
      { say: 'A stick from the bottom surface to the top one: the z-bounds.', do: async (s, o) => { await o.st.draw(); await o.st.moveTo([1.6, 1.4], { duration: 1600 }); } },
      { say: 'A slab sweeps through the solid in x.', do: async (s, o) => { await s.all(o.st.fadeOut(), o.slab.fadeIn({ shift: [0, 0] })); await o.slab.moveTo(1.68, { duration: 2400 }); } },
    ],
  },

  {
    title: 'Riemann columns',
    scene(s) {
      const sp = s.space3d({ x: 520, y: 330, size: 300, range: [[0, 2], [0, 2], [0, 2.5]], floor: true, ticks: 0.5, aspect: 'cube' });
      const f = (x, y) => 2.2 - 0.25 * x * x - 0.2 * y * y;
      const cols = sp.columns(f, { domain: [0, 2, 0, 2], n: 2, colorBy: 'height', visible: false });
      const S = sp.surface(f, { domain: [0, 2, 0, 2], color: C.muted, opacity: 0.3, mesh: false, visible: false });
      const sum = s.tex(`\\sum f\\,\\Delta A \\approx ${cols.sum().toFixed(3)}`, { x: 40, y: 70, size: 34, anchor: [0, 0.5], visible: false });
      return { sp, cols, S, sum };
    },
    steps: [
      { say: 'Four columns rise over a 2 by 2 grid.', do: (s, o) => s.all(o.cols.grow(), o.sum.fadeIn({ delay: 800 })) },
      { say: 'Refine to 4 by 4, then 10 by 10: the columns split and settle.', do: async (s, o) => { await o.cols.refine(4); o.sum.setTex(`\\sum f\\,\\Delta A \\approx ${o.cols.sum().toFixed(3)}`); await o.cols.refine(10); o.sum.setTex(`\\sum f\\,\\Delta A \\approx ${o.cols.sum().toFixed(3)}`); } },
      { say: 'The surface above them is what they approximate.', do: (s, o) => o.S.grow() },
    ],
  },

  {
    title: 'Volume elements: dV in three coordinate systems',
    scene(s) {
      const mk = (x) => s.space3d({ x, y: 300, size: 300, range: [[0, 2.4], [0, 2.4], [0, 2.4]], axes: false });
      const a = mk(170), b = mk(480), c = mk(790);
      const box = a.boxElement([0.6, 0.6, 0.5], [1.1, 1.1, 1.1], { visible: false });
      const cyl = b.cylWedge({ r: 0.9, theta: 0.25, z: 0.5, dr: 0.9, dtheta: 0.8, dz: 1.1, visible: false });
      const sph = c.sphWedge({ rho: 1.2, theta: 0.2, phi: 0.5, drho: 0.9, dtheta: 0.9, dphi: 0.6, visible: false });
      return { box, cyl, sph };
    },
    steps: [
      { say: 'dx dy dz, then r dr dθ dz, then ρ² sin φ dρ dφ dθ: each edge labelled.', do: (s, o) => s.stagger([() => o.box.draw(), () => o.cyl.draw(), () => o.sph.draw()], 600) },
    ],
  },

  {
    title: 'Coordinates: plotting, cylindrical, spherical',
    scene(s) {
      const mk = (x) => s.space3d({ x, y: 320, size: 260, range: 2.4, ticks: 0 });
      const a = mk(170), b = mk(480), c = mk(780);
      const box = a.coordBox([2, 1.6, 1.8], { label: '(x, y, z)', visible: false });
      const cyl = b.cylCoords([2, 1.1, 1.8], { visible: false });
      const sph = c.sphCoords([2.3, 0.9, 0.8], { visible: false });
      return { box, cyl, sph };
    },
    steps: [
      { say: 'Plot (x, y, z): along x, then y, then up z.', do: (s, o) => o.box.draw() },
      { say: 'Cylindrical: r and θ in the floor, then the height z.', do: (s, o) => o.cyl.draw() },
      { say: 'Spherical: ρ from the origin, φ down from the z-axis, θ around it.', do: (s, o) => o.sph.draw() },
    ],
  },

  {
    title: 'Vector geometry: planes by intercepts, parallelogram, angle, parallelepiped',
    scene(s) {
      const a = s.space3d({ x: 290, y: 320, size: 300, range: [[-0.5, 4.2], [-0.5, 4.2], [-0.5, 4.2]], ticks: 1 });
      const pl = a.planeIntercepts(3, 2, 2.5, { visible: false });
      const b = s.space3d({ x: 720, y: 330, size: 340, range: 2.5, ticks: 0 });
      const u = b.vector([2, 0, 0.3], { label: '\\vec{u}', visible: false });
      const v = b.vector([0.4, 1.8, 0.2], { color: C.red, label: '\\vec{v}', visible: false });
      const pg = b.parallelogram([2, 0, 0.3], [0.4, 1.8, 0.2], { visible: false });
      const ang = b.angleArc([2, 0, 0.3], [0.4, 1.8, 0.2], { label: '\\theta', visible: false });
      const w = b.vector([0.2, 0.3, 1.6], { color: C.green, label: '\\vec{w}', visible: false });
      const pp = b.parallelepiped([2, 0, 0.3], [0.4, 1.8, 0.2], [0.2, 0.3, 1.6], { visible: false });
      return { pl, u, v, pg, ang, w, pp };
    },
    steps: [
      { say: 'Graph a plane by its intercepts: the points, the traces, the triangle.', do: (s, o) => o.pl.draw() },
      { say: 'Two vectors, the angle between them, the parallelogram they span.', do: async (s, o) => { await s.all(o.u.grow(), o.v.grow({ delay: 200 })); await s.all(o.ang.draw(), o.pg.draw()); } },
      { say: 'A third vector gives a parallelepiped.', do: async (s, o) => { await s.all(o.w.grow(), o.ang.fadeOut()); await o.pp.draw(); } },
    ],
  },

  {
    title: 'Vector fields, flux and curl',
    scene(s) {
      const a = s.space3d({ x: 250, y: 330, size: 340, range: 2, ticks: 0 });
      const F = (x, y, z) => [-y, x, 0.4 * z];
      const field = a.field(F, { grid: 4, visible: false });
      const pad = a.paddle([0, 0, 0.4], [0, 0, 1], { visible: false });
      const b = s.space3d({ x: 710, y: 330, size: 340, range: 2, ticks: 0 });
      const cap = b.parametric(P.sphere({ r: 1.6, phi: [0, Math.PI / 2] }), { color: C.blue, opacity: 0.6, mesh: [8, 4], visible: false });
      const flux = cap.flux((x, y, z) => [0.2 * x, 0.2 * y, 0.6 - 0.25 * z * z + 0.3 * x], { n: [8, 3], scale: 0.9, visible: false });
      const rim = b.curve((t) => [1.6 * Math.cos(t), 1.6 * Math.sin(t), 0], { t: [0, 2 * Math.PI], color: C.yellow, arrows: 3, visible: false });
      return { field, pad, cap, flux, rim };
    },
    steps: [
      { say: 'A field in space, coloured by magnitude.', do: (s, o) => o.field.grow() },
      { say: 'A paddle wheel turns where the field circulates: curl.', do: async (s, o) => { await o.pad.fadeIn({ shift: [0, 0] }); await o.pad.spin({ turns: 1, duration: 2600 }); } },
      { say: 'Flux: field arrows through a cap, blue going out, red going in…', do: async (s, o) => { await o.cap.grow({ along: 'v' }); await o.flux.draw({ lag: 40 }); } },
      { say: '…and the rim oriented for Stokes’ theorem.', do: (s, o) => o.rim.draw({ duration: 1400 }) },
    ],
  },

  {
    title: 'Stokes: the cap morphs with its rim fixed; orientation',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 330, size: 400, range: [[-2, 2], [-2, 2], [-0.5, 2.5]], floor: true, ticks: 0 });
      const disk = (t, r) => [r * Math.cos(t), r * Math.sin(t), 0];
      const dome = (t, r) => [r * Math.cos(t), r * Math.sin(t), 1.8 * (1 - (r * r) / 2.25)];
      // (t, r) runs clockwise seen from above, so flip makes the normals point up, matching the counterclockwise rim
      const S = sp.parametric(disk, { u: [0, 2 * Math.PI], v: [0, 1.5], res: [36, 10], edges: ['v1'], flip: true, color: C.purple, opacity: 0.7, mesh: [12, 4], clip: false, visible: false });
      const rim = sp.curve((t) => [1.5 * Math.cos(t), 1.5 * Math.sin(t), 0], { t: [0, 2 * Math.PI], color: C.yellow, width: 5, arrows: 4, visible: false });
      return { sp, S, rim, dome };
    },
    steps: [
      { say: 'A disk and its boundary circle, counterclockwise.', do: (s, o) => s.all(o.S.grow(), o.rim.draw({ delay: 600 })) },
      { say: 'The surface balloons into a dome; the rim never moves.', do: (s, o) => o.S.setFn(o.dome, { duration: 2000 }) },
      { say: 'Its normals point up: the orientation that matches the rim.', do: async (s, o) => { o.normals = o.S.normals({ n: [6, 2], length: 0.6, visible: false }); await o.normals.draw({ lag: 60 }); } },
    ],
  },

  {
    title: 'Open ball vs closed ball',
    scene(s) {
      const a = s.space3d({ x: 250, y: 320, size: 320, range: 2, axes: false });
      const b = s.space3d({ x: 710, y: 320, size: 320, range: 2, axes: false });
      const closed = a.parametric(P.sphere({ r: 1.5 }), { color: C.blue, mesh: [12, 8], visible: false });
      const open = b.parametric(P.sphere({ r: 1.5 }), { color: C.blue, opacity: 0.14, mesh: false, visible: false });
      const ghost = open.ghostLines({ n: [8, 6], color: C.blue, visible: false });
      const t1 = s.tex('\\rho \\le 1.5', { x: 250, y: 545, size: 34, visible: false });
      const t2 = s.tex('\\rho < 1.5', { x: 710, y: 545, size: 34, visible: false });
      return { closed, open, ghost, t1, t2 };
    },
    steps: [
      { say: 'A closed ball draws its boundary solid; an open one only a dashed ghost of it.', do: (s, o) => s.all(o.closed.grow({ along: 'v' }), o.open.grow({ along: 'v' }), o.ghost.draw({ delay: 600 }), o.t1.fadeIn(), o.t2.fadeIn()) },
    ],
  },

  {
    title: 'Performance: 30 × 30 shaded mesh, orbiting',
    scene(s) {
      const sp = s.space3d({ x: 480, y: 320, size: 420, range: [[-3, 3], [-3, 3], [-2, 2]] });
      const S = sp.surface((x, y) => 1.2 * Math.sin(x) * Math.cos(y), { res: 30, colorBy: 'height', mesh: 10 });
      return { sp, S };
    },
    steps: [{ say: 'One full turn; sp.stats() reports frames and the last paint time.', do: (s, o) => o.sp.orbit(360, 8000) }],
  },
];
