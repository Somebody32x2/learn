/**
 * Lecture 3 · Graphing with slices and level curves (Workbook 1.3). Design: calc3/PLAN.md § 3.
 * Every function is typed once as text and read with core/expr.js, so the surfaces on stage, the TeX beside them and
 * the answer keys all come from the same source; slice equations, radii and keys are computed (and checked) below.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { bisect, linspace, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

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
  if (!ok) throw new Error(`slices.js: ${what}`);
}
const near = (a, b) => Math.abs(a - b) < 1e-9;
const SAMPLES = linspace(-2, 2, 9);
/** The r ≥ 0 where g(r) = 0 (g increasing or decreasing on [0, hi]). */
const rootIn = (g, hi = 10) => bisect(g, 0, hi);
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);

/** Camera conventions (PLAN): the default view, and straight down the z-axis with x right and y up. */
const CAM = [-35, 20];
const TOP = [90, 89];
/** The surfaces' colour-by-height ramp (space3d's default stops), for a 2D map that must match 3D contours. */
const HEIGHT_RAMP = [C.blue, C.teal, C.green, C.yellow, C.orange];
/** Contour-label azimuth for views that orbit away from CAM: midway between CAM's screen-right (90° − yaw) and where a
 * ~40° orbit turns it, so each label stays beside its own ring rather than on the front, pushed onto the ring below. */
const CAM_LABEL_AT = ((90 - CAM[0] - 20) * Math.PI) / 180;
const CAM_LABEL_SPREAD = 0.35;
/** Slice colors: by the variable that moves along the curve (x varies: orange, y varies: teal); level curves blue. */
const XS = C.teal; // a slice x = c (the curve runs in y)
const YS = C.orange; // a slice y = c (the curve runs in x)

// ---------------------------------------------------------------- data

/** Beats 1, 3, 13: the elliptic paraboloid. */
const BOWL3 = fn('x^2 + 3y^2');
const KX = BOWL3(1, 0); // 1
const KY = BOWL3(0, 1); // 3
assert(SAMPLES.every((y) => near(BOWL3(0, y), KY * y * y)), 'x = 0 slice of x^2 + 3y^2');
const TOP3 = 3; // the surface is drawn up to this height
const rim3 = (th) => Math.sqrt(TOP3 / (KX * Math.cos(th) ** 2 + KY * Math.sin(th) ** 2));
const Z_SLICES = [1, 2];
/** Beat 3 (try-slice): the level z = 4, its semi-axes. */
const C4 = 4;
const A4 = rootIn((x) => BOWL3(x, 0) - C4);
const B4 = rootIn((y) => BOWL3(0, y) - C4);
const SHAPE4 = near(A4, B4) ? 'circle' : 'ellipse';

/** Beat 2: the cylinder z = y². */
const CYL = fn('y^2');
const X_SLICES = [0, 1, 2, -1, -2];
assert(X_SLICES.every((x) => SAMPLES.every((y) => near(CYL(x, y), CYL(0, y)))), 'z = y^2 ignores x');
const CYL_Z = 1;
const CYL_Y = rootIn((y) => CYL(0, y) - CYL_Z); // 1: the lines y = ±1

/** Beat 4: the saddle. */
const SADDLE = fn('y^2 - x^2');
const LIFT = SADDLE(0, 1); // 1: the slice y = ±1 is z = 1 − x²
assert(SAMPLES.every((x) => near(SADDLE(x, 1), LIFT - x * x) && near(SADDLE(x, -1), LIFT - x * x)), 'saddle y = ±1 slices');
assert(SAMPLES.every((t) => near(SADDLE(t, t), 0) && near(SADDLE(t, -t), 0)), 'saddle z = 0 is y = ±x');
const SAD_LEVELS = [1, 0, -1];
assert(near(rootIn((y) => SADDLE(0, y) - 1), 1) && near(rootIn((x) => SADDLE(x, 0) + 1), 1), 'z = ±1 hyperbolas cross the y- and x-axis');

/** Beats 5, 6, 10: the bowl, the cone, the dome. */
const BOWL = fn('x^2 + y^2');
const CONE = fn('sqrt(x^2 + y^2)');
const DOME_N = fn('-(x^2 + y^2)');
const LEVELS5 = [1, 2, 3, 4, 5];
const TOP5 = 5.5;
const R_TOP5 = rootIn((r) => BOWL(r, 0) - TOP5);
const LEVELS4 = [1, 2, 3, 4];
const R_CONE = LEVELS4.map((c) => rootIn((r) => CONE(r, 0) - c)); // 1, 2, 3, 4: equal steps
const R_BOWL = LEVELS4.map((c) => rootIn((r) => BOWL(r, 0) - c)); // 1, √2, √3, 2: crowding
const gaps = (rs) => rs.slice(1).map((r, i) => r - rs[i]);
assert(gaps(R_CONE).every((g) => near(g, gaps(R_CONE)[0])), 'cone contours equally spaced');
assert(gaps(R_BOWL).every((g, i, a) => i === 0 || g < a[i - 1]), 'bowl contours crowd outward');
assert(SAMPLES.every((x) => SAMPLES.every((y) => near(DOME_N(x, y), -BOWL(x, y)))), 'dome is −bowl');

/** Beat 9: level surfaces of three functions. */
const SPH = fn('x^2 + y^2 + z^2', XYZ);
const SPH_LEVELS = [1, 4, 9];
const SPH_R = SPH_LEVELS.map((c) => rootIn((r) => SPH(r, 0, 0) - c));
const LIN = fn('x + y + z', XYZ);
const LIN_LEVELS = [-2, 0, 2];
const LIN_N = [LIN(1, 0, 0), LIN(0, 1, 0), LIN(0, 0, 1)]; // the normal of every level plane
/** Where each sphere's label sits on the cut edge (angle from +z): staggered so nested labels never stack. */
const TAG_PHI = [1.5, 0.95, 0.45];
const PAR = fn('z - x^2 - y^2', XYZ);
const PAR_LEVELS = [-1, 0, 1];
/** PAR is z minus something, so its level c is the graph z = c − PAR(x, y, 0). */
const parLevel = (c) => (x, y) => c - PAR(x, y, 0);
assert(PAR_LEVELS.every((c) => SAMPLES.every((x) => near(PAR(x, 1, parLevel(c)(x, 1)), c))), 'paraboloid levels');

/** Beat 7: the two contour maps. */
const SUM = fn('x + y');
const PROD = fn('xy');
const MATCH_LEVELS = [-2, -1, 1, 2];

/** Beat 8: the level curve x + y² = 2. */
const F8 = fn('x + y^2');
const C8 = 2;
const KEY8 = '2 - y^2';
const key8 = compile(KEY8, ['y']);
assert(SAMPLES.every((y) => near(F8(key8(y), y), C8)), 'level curve key');
const DIR8 = key8(1) < key8(0) ? '-x' : '+x';

/** Beat 11 (workout): the dome z = 4 − x² − y². */
const DOME = fn('4 - x^2 - y^2');
const WO_X0 = fn('4 - y^2', ['y']);
assert(SAMPLES.every((y) => near(DOME(0, y), WO_X0(y))), 'workout x = 0 slice');
const WO_R0 = rootIn((r) => DOME(r, 0) - 0);
const WO_R3 = rootIn((r) => DOME(r, 0) - 3);
const WO_TOP = DOME(0, 0);
const WO_SHAPE = DOME(1, 0) < DOME(0, 0) ? 'dome' : 'bowl';

// ---------------------------------------------------------------- shared scene builders

/** A space whose contour map, seen from above, starts on screen (beats 6, 10). */
function mapSpace(s, x, range, f, levels, { color = C.blue, labels = true, domain } = {}) {
  const sp = s.space3d({ x, y: 285, size: 270, range, aspect: 'cube', floor: true, yaw: TOP[0], pitch: TOP[1], visible: false });
  const S = sp.surface(f, { domain, color, opacity: 0.8, mesh: 8, res: 32, visible: false });
  const L = S.contours(levels, { labels, dropped: true, labelAt: CAM_LABEL_AT, labelSpread: CAM_LABEL_SPREAD, visible: false });
  return { sp, S, L };
}

/** Beat 13 panel 1 and beat 1's final picture. */
function bowl3Surface(sp, opts = {}) {
  return sp.surface(BOWL3, { domain: { polar: { r: [0, rim3] } }, res: 32, color: C.blue, opacity: 0.55, mesh: 8, ...opts });
}

/** The stage rectangle a space's floor occupies when seen from TOP: a 2D plane laid exactly over it (beat 5). */
function planeOverFloor(s, sp, R) {
  const keep = [sp.yaw, sp.pitch];
  sp.setCamera(...TOP);
  const [cx, cy] = sp.toStage([0, 0, 0]);
  const [ex] = sp.toStage([R, 0, 0]);
  sp.setCamera(...keep);
  const w = 2 * (ex - cx);
  return s.plane({ x: cx, y: cy, width: w, height: w, range: [-R, R, -R, R], labels: false, visible: false });
}

// ---------------------------------------------------------------- the lecture

/** Level surface i of x² + y² + z²: the inner sphere whole, the outer ones with the quarter facing the camera peeled away. */
function shell(sp, r, i) {
  const theta = i === 0 ? [0, TAU] : [Math.PI / 2, TAU];
  return sp.parametric(P.sphere({ r, theta }), { color: C.blue, opacity: [0.95, 0.5, 0.28][i], mesh: [12, 6], res: [32, 18], visible: false });
}

export default {
  id: 'slices',
  title: 'Graphing with slices and level curves',
  goals: [
    'Graph a surface by drawing traces ($x = 0$, $y = 0$, $z = 0$) and slices ($x = c$, $y = c$, $z = c$) and fitting them together',
    'Draw level curves $f(x,y) = c$ as a labelled contour map, and read a surface from its contour map',
    'Describe the level surfaces $f(x,y,z) = c$ of a function of three variables',
  ],
  beats: [
    // 1
    {
      id: 'slicing-idea',
      title: 'Reduce a dimension, then rebuild',
      scene(s) {
        const sp = s.space3d({ x: 650, y: 285, size: 400, range: [[-2, 2], [-1.6, 1.6], [0, 3.4]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = bowl3Surface(sp, { visible: false });
        const xP = sp.slicePlane({ axis: 'x', value: 0, color: XS, visible: false });
        const xT = S.sliceCurve('x', 0, { color: XS, visible: false });
        const zP = sp.slicePlane({ axis: 'z', value: 0, color: C.blue, visible: false });
        const zT = S.sliceCurve('z', 0, { color: C.blue, visible: false });
        const rings = Z_SLICES.map((c) => S.sliceCurve('z', c, { color: C.blue, visible: false }));
        const vtx = sp.point([0, 0, 0], { color: C.blue, r: 7, visible: false });
        const hero = s.tex(`z = ${BOWL3.tex}`, { x: 50, y: 95, size: 46, anchor: [0, 0.5], visible: false });
        const rows = [
          `\\col{teal}{x = 0}:\\ \\ z = ${n(KY)}y^2`,
          '\\col{blue}{z = 0}:\\ \\ (0, 0, 0)',
          ...Z_SLICES.map((c) => `\\col{blue}{z = ${n(c)}}:\\ \\ ${BOWL3.tex} = ${n(c)}`),
        ].map((t, i) => s.tex(t, { x: 50, y: 200 + 70 * i, size: 36, anchor: [0, 0.5], visible: false }));
        const name = s.text('an elliptic paraboloid', { x: 50, y: 505, size: 32, anchor: [0, 0.5], color: C.green, visible: false });
        return { sp, S, xP, xT, zP, zT, rings, vtx, hero, rows, name };
      },
      steps: [
        {
          say: "We can't draw a surface in one stroke, but we can draw curves. So we slice it: cut it with a plane, draw the curve where they meet, and repeat.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.xP.fadeIn({ shift: [0, 0], duration: 800 });
          },
        },
        {
          say: 'The slice $x = 0${x equals zero} kills the $x^2${x squared} term and leaves $z = 3y^2${z equals three y squared}: a parabola, sitting in the yz-plane.',
          do: async (s, o) => {
            await s.all(o.sp.rotate(0, 4, { duration: 1400 }), o.rows[0].write());
            await o.xT.draw({ duration: 1200 });
            await o.sp.rotate(...CAM, { duration: 1400 });
          },
        },
        {
          say: 'Now slice horizontally. At height zero the plane only touches the bottom: a single point. Higher up the slices are ellipses, and they grow as the plane rises.',
          do: async (s, o) => {
            await s.all(o.xP.fadeOut(), o.zP.fadeIn({ shift: [0, 0] }), o.vtx.draw(), o.rows[1].write());
            o.zT.show();
            for (const [i, c] of Z_SLICES.entries()) {
              await s.all(o.zP.moveTo(c, { duration: 1300 }), o.zT.moveTo(c, { duration: 1300 }));
              o.rings[i].show();
              await o.rows[2 + i].write({ duration: 700 });
            }
          },
        },
        {
          say: 'Fit the slices together and the bowl appears. Parabolas one way, ellipses the other: this is an elliptic paraboloid.',
          do: async (s, o) => {
            await s.all(o.zP.fadeOut(), o.zT.fadeOut(), o.S.grow({ duration: 1600 }), o.name.fadeIn({ delay: 900 }));
            await o.sp.orbit(70, 5000);
          },
        },
      ],
    },

    // 2
    {
      id: 'slice-procedure',
      title: "The workbook's method",
      scene(s) {
        const hero = s.tex(`z = ${CYL.tex}`, { x: 215, y: 70, size: 44, visible: false });
        const tag = s.tex(`\\col{teal}{x = ${n(X_SLICES[0])}}`, { x: 215, y: 128, size: 36, visible: false });
        const p = s.plane({ x: 215, y: 335, width: 280, range: [-2, 2, 0, 4], names: ['y', 'z'], visible: false });
        const flat = p.graph((y) => CYL(X_SLICES[0], y), { domain: [-2, 2], color: XS, visible: false });
        const zRow = s.tex(`\\col{blue}{z = ${n(CYL_Z)}}:\\ \\ y = \\pm ${n(CYL_Y)}`, { x: 215, y: 545, size: 32, visible: false });
        const sp = s.space3d({ x: 660, y: 320, size: 400, range: [[-2.6, 2.6], [-2, 2], [0, 4]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(CYL, { domain: [-2.4, 2.4, -2, 2], color: C.blue, opacity: 0.6, mesh: 8, visible: false });
        const traces = X_SLICES.map((x) => S.sliceCurve('x', x, { color: XS, visible: false }));
        const zP = sp.slicePlane({ axis: 'z', value: CYL_Z, color: C.blue, visible: false });
        const zT = S.sliceCurve('z', CYL_Z, { color: C.blue, visible: false });
        return { hero, tag, p, flat, zRow, sp, S, traces, zP, zT };
      },
      steps: [
        {
          say: 'Here is the method from the workbook. Step one: pick a slice and draw it flat. For $z = y^2${z equals y squared}, the slice $x = 0${x equals zero} is the parabola $z = y^2${z equals y squared} in the yz-plane.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw());
            await s.all(o.tag.fadeIn(), o.flat.draw({ duration: 1100 }));
          },
        },
        {
          say: 'Step two: put it where it lives. The slice $x = 0${x equals zero} lies in the plane $x = 0${x equals zero}, so that is where the curve goes in space.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.traces[0].flyFrom(o.flat, { duration: 1500 });
          },
        },
        {
          say: 'Step three: repeat. The slices $x = 1${x equals one} and $x = 2${x equals two} are the same parabola, and so are $x = -1${x equals minus one} and $x = -2${x equals minus two}. The letter $x${x} never appears in the equation, so it cannot change anything.',
          do: async (s, o) => {
            for (let i = 1; i < X_SLICES.length; i++) {
              await o.tag.swap(`\\col{teal}{x = ${n(X_SLICES[i])}}`, { duration: 350 });
              await o.traces[i].flyFrom(o.flat, { duration: i < 3 ? 1200 : 800 });
            }
          },
        },
        {
          say: 'A horizontal slice agrees. At $z = 1${z equals one}, $y^2 = 1${y squared equals one} gives two lines, $y = \\pm 1${y equals plus or minus one}, both running parallel to the x-axis.',
          do: async (s, o) => {
            await o.zP.fadeIn({ shift: [0, 0] });
            await s.all(o.zT.draw({ duration: 1000 }), o.zRow.write());
          },
        },
        {
          say: 'Every x-slice is the same parabola, so the surface is that parabola dragged along the x-axis. A surface with one variable missing like this is called a cylinder.',
          do: async (s, o) => {
            await s.all(o.zP.fadeOut(), o.zT.fadeOut(), o.S.grow({ along: 'u', duration: 1800 }));
            await o.sp.orbit(60, 4500);
          },
        },
      ],
    },

    // 3
    {
      id: 'try-slice',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. What does this horizontal slice look like?',
      prompt: `What is the slice $z = ${C4}$ of the surface $z = ${BOWL3.tex}$?`,
      figure(s) {
        const sp = s.space3d({ x: 480, y: 280, size: 420, range: [[-2.2, 2.2], [-1.5, 1.5], [0, 4.6]], floor: true, yaw: CAM[0], pitch: CAM[1] });
        sp.surface(BOWL3, { domain: { polar: { r: [0, (th) => Math.sqrt(4.4 / (KX * Math.cos(th) ** 2 + KY * Math.sin(th) ** 2))] } }, color: C.blue, opacity: 0.55, mesh: 8 });
        sp.slicePlane({ axis: 'z', value: C4, color: C.yellow, opacity: 0.22 });
        sp.label3d([2.2, -1.5, C4], `z = ${C4}`, { size: 40, color: C.yellow, anchor: 'left' });
      },
      answer: { type: 'choice', value: SHAPE4 },
      choices: [
        { id: 'circle', label: 'A circle', why: 'The coefficients $1$ and $3$ differ, so the curve is stretched: an ellipse.' },
        { id: 'ellipse', label: 'An ellipse', why: `$x^2 + 3y^2 = ${C4}$ reaches $x = \\pm ${n(A4)}$ but only $y = \\pm ${n(B4)}$: a stretched circle, an ellipse.` },
        { id: 'parabola', label: 'A parabola', why: 'Parabolas come from vertical slices like $x = 0$.' },
        { id: 'point', label: 'A single point', why: 'Only $z = 0$ gives a point.' },
      ],
      hint: `Set $z = ${C4}$ and look at the curve $${BOWL3.tex} = ${C4}$ in the xy-plane.`,
      solution: [
        `Set $z = ${C4}$: the slice is the curve $${BOWL3.tex} = ${C4}$ at height ${C4}.`,
        `It crosses the x-axis where $x^2 = ${C4}$, at $x = \\pm ${n(A4)}$, and the y-axis where $3y^2 = ${C4}$, at $y = \\pm ${n(B4)}$.`,
        'Different reaches in the two directions: an **ellipse**, wider in $x$ than in $y$. (Equal coefficients would give a circle.)',
      ],
    },

    // 4
    {
      id: 'saddle-slices',
      title: "A surface you can't guess",
      scene(s) {
        const sp = s.space3d({ x: 690, y: 305, size: 420, range: [[-1.8, 1.8], [-1.8, 1.8], [-2.6, 2.6]], yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(SADDLE, { domain: [-1.6, 1.6, -1.6, 1.6], color: C.blue, opacity: 0.6, mesh: 8, visible: false });
        const xP = sp.slicePlane({ axis: 'x', value: 0, color: XS, visible: false });
        const xT = S.sliceCurve('x', 0, { color: XS, visible: false });
        const yP = sp.slicePlane({ axis: 'y', value: 0, color: YS, visible: false });
        const yT = S.sliceCurve('y', 0, { color: YS, visible: false });
        const yCopies = [0, LIFT, -LIFT].map((v) => S.sliceCurve('y', v, { color: YS, visible: false }));
        const zP = sp.slicePlane({ axis: 'z', value: SAD_LEVELS[0], color: C.blue, visible: false });
        const zT = S.sliceCurve('z', SAD_LEVELS[0], { color: C.blue, visible: false });
        const zCopies = SAD_LEVELS.map((c) => S.sliceCurve('z', c, { color: C.blue, visible: false }));
        const hero = s.tex(`z = ${SADDLE.tex}`, { x: 50, y: 85, size: 44, anchor: [0, 0.5], visible: false });
        const rows = [
          '\\col{teal}{x = 0}:\\ \\ z = y^2',
          '\\col{orange}{y = 0}:\\ \\ z = -x^2',
          `\\col{orange}{y = \\pm 1}:\\ \\ z = ${n(LIFT)} - x^2`,
          ...SAD_LEVELS.map((c) => (c === 0 ? '\\col{blue}{z = 0}:\\ \\ y = \\pm x' : `\\col{blue}{z = ${n(c)}}:\\ \\ ${SADDLE.tex} = ${n(c)}`)),
        ].map((t, i) => s.tex(t, { x: 50, y: 165 + 58 * i, size: 34, anchor: [0, 0.5], visible: false }));
        const name = s.text('a saddle: the hyperbolic paraboloid', { x: 50, y: 530, size: 30, anchor: [0, 0.5], color: C.green, visible: false });
        return { sp, S, xP, xT, yP, yT, yCopies, zP, zT, zCopies, hero, rows, name };
      },
      steps: [
        {
          say: "This one is hard to guess, so let the slices tell us. Along the y-axis, where $x = 0${x is zero}, it's $z = y^2${z equals y squared}, opening up. Along the x-axis it's $z = -x^2${z equals minus x squared}, opening down.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await s.all(o.xP.fadeIn({ shift: [0, 0] }), o.xT.draw({ delay: 300 }), o.rows[0].write({ delay: 300 }));
            await s.all(o.yP.fadeIn({ shift: [0, 0] }), o.yT.draw({ delay: 300 }), o.rows[1].write({ delay: 300 }));
          },
        },
        {
          say: 'Slide that plane to $y = 1${y equals one}: you get $z = 1 - x^2${z equals one minus x squared}, the same downward parabola lifted up by one. The same happens at $y = -1${y equals minus one}.',
          do: async (s, o) => {
            o.yCopies[0].show();
            await o.xP.fadeOut();
            await s.all(o.yP.moveTo(LIFT, { duration: 1300 }), o.yT.moveTo(LIFT, { duration: 1300 }));
            o.yCopies[1].show();
            await o.rows[2].write({ duration: 700 });
            await s.all(o.yP.moveTo(-LIFT, { duration: 1800 }), o.yT.moveTo(-LIFT, { duration: 1800 }));
            o.yCopies[2].show();
            await s.all(o.yP.fadeOut(), o.yT.fadeOut());
          },
        },
        {
          say: 'Horizontal slices are hyperbolas. At $z = 1${z equals one} it opens along the y-axis. At zero it collapses into two crossing lines, $y = \\pm x${y equals plus or minus x}. Below zero it flips and opens along the x-axis.',
          do: async (s, o) => {
            await s.all(o.sp.rotate(-35, 50, { duration: 1200 }), o.zP.fadeIn({ shift: [0, 0] }), o.zT.draw({ delay: 400 }));
            o.zCopies[0].show();
            await o.rows[3].write({ duration: 700 });
            for (let i = 1; i < SAD_LEVELS.length; i++) {
              await s.all(o.zP.moveTo(SAD_LEVELS[i], { duration: 1200 }), o.zT.moveTo(SAD_LEVELS[i], { duration: 1200 }));
              o.zCopies[i].show();
              await o.rows[3 + i].write({ duration: 700 });
            }
            await s.all(o.zP.fadeOut(), o.zT.fadeOut());
          },
        },
        {
          say: "Put it together: up in one direction, down in the other. That's a saddle, and its proper name is the hyperbolic paraboloid.",
          do: async (s, o) => {
            await s.all(o.sp.rotate(...CAM, { duration: 1200 }), o.S.grow({ duration: 1600 }), o.name.fadeIn({ delay: 900 }));
            await o.sp.orbit(70, 5500);
          },
        },
      ],
    },

    // 5
    {
      id: 'level-curves',
      title: 'Level curves: a map from above',
      scene(s) {
        const R = 2.6;
        const sp = s.space3d({ x: 660, y: 280, size: 370, range: [[-R, R], [-R, R], [0, 5.6]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(BOWL, { domain: { disk: R_TOP5 }, colorBy: 'height', opacity: 0.7, mesh: 8, visible: false });
        const L = S.contours(LEVELS5, { labels: true, visible: false });
        const p = planeOverFloor(s, sp, R);
        const map = p.contours(BOWL, LEVELS5, { labels: true, colors: HEIGHT_RAMP });
        const hero = s.tex(`z = ${BOWL.tex}`, { x: 220, y: 90, size: 44, visible: false });
        const row = s.tex(`\\col{blue}{z = c}:\\ \\ ${BOWL.tex} = c`, { x: 220, y: 165, size: 34, visible: false });
        const card = s.defCard({
          x: 215,
          y: 390,
          width: 340,
          title: 'Level curve',
          body: 'The **level curve** $f(x,y) = c$: the points of the **xy-plane** where $f$ equals $c$, labelled $c$.',
          visible: false,
        });
        return { sp, S, L, p, map, hero, row, card };
      },
      steps: [
        {
          say: 'Take the bowl $z = x^2 + y^2${z equals x squared plus y squared} and slice it at heights one, two, three, four and five. Each slice is a circle, and we tag it with its height.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.S.grow({ delay: 300 }));
            await s.all(o.L.draw({ lag: 250 }), o.row.write());
          },
        },
        {
          say: "Now drop every circle straight down onto the floor, and look at it from above. What's left is a topographic map, each circle labelled with its height.",
          do: async (s, o) => {
            await s.all(o.L.drop({ duration: 1600 }), o.S.setOpacity(0.12, { duration: 1600 }));
            await s.all(o.sp.rotate(...TOP, { duration: 2200 }), o.S.fadeOut({ duration: 1600 }));
            await s.all(o.sp.fadeOut({ duration: 700 }), o.p.fadeIn({ shift: [0, 0], duration: 700 }));
          },
        },
        {
          say: 'A level curve lives in the xy-plane, not up at its height; the label beside it carries the third dimension.',
          do: async (s, o) => {
            await o.card.reveal();
          },
        },
      ],
    },

    // 6
    {
      id: 'reading-contours',
      title: 'Reading spacing',
      scene(s) {
        const A = mapSpace(s, 245, [[-4.2, 4.2], [-4.2, 4.2], [0, 4.4]], CONE, LEVELS4, { domain: { disk: R_CONE.at(-1) + 0.15 } });
        const B = mapSpace(s, 715, [[-2.2, 2.2], [-2.2, 2.2], [0, 4.4]], BOWL, LEVELS4, { domain: { disk: R_BOWL.at(-1) + 0.08 } });
        const tA = s.tex(`f = ${CONE.tex}`, { x: 245, y: 52, size: 32, visible: false });
        const tB = s.tex(`f = ${BOWL.tex}`, { x: 715, y: 52, size: 32, visible: false });
        const cA = s.text('equal steps: a cone', { x: 245, y: 552, size: 30, color: C.green, visible: false });
        const cB = s.text('crowding: a bowl', { x: 715, y: 552, size: 30, color: C.green, visible: false });
        const pA = planeOverFloor(s, A.sp, 4.2);
        const pB = planeOverFloor(s, B.sp, 2.2);
        pA.contours(CONE, LEVELS4, { labels: true });
        pB.contours(BOWL, LEVELS4, { labels: true });
        return { A, B, pA, pB, tA, tB, cA, cB };
      },
      steps: [
        {
          say: 'Here are two contour maps with the same levels, one through four. The only difference is the spacing.',
          do: async (s, o) => {
            await s.all(o.pA.fadeIn({ shift: [0, 0] }), o.pB.fadeIn({ shift: [0, 0] }), o.tA.write(), o.tB.write());
          },
        },
        {
          say: 'On the left the circles are equally spaced: every step outward raises the height by the same amount. Lift the curves and you get a cone.',
          do: async (s, o) => {
            await s.all(o.pA.fadeOut(), o.A.sp.draw(), o.A.L.show());
            await s.all(o.A.sp.rotate(...CAM, { duration: 1800 }), o.A.L.raise({ duration: 1800 }));
            await s.all(o.A.S.grow({ duration: 1400 }), o.cA.fadeIn());
          },
        },
        {
          say: 'On the right the circles crowd together as you go out. Each new unit of height takes a shorter step outward, so the surface gets steeper and steeper: the bowl.',
          do: async (s, o) => {
            await s.all(o.pB.fadeOut(), o.B.sp.draw(), o.B.L.show());
            await s.all(o.B.sp.rotate(...CAM, { duration: 1800 }), o.B.L.raise({ duration: 1800 }));
            await s.all(o.B.S.grow({ duration: 1400 }), o.cB.fadeIn());
            await s.all(o.A.sp.orbit(45, 4000), o.B.sp.orbit(45, 4000));
          },
        },
      ],
    },

    // 7
    {
      id: 'try-match-contours',
      kind: 'try',
      title: 'Your turn',
      say: 'Two contour maps. Which one belongs to $f(x,y) = xy${f of x, y equals x y}?',
      prompt: 'Which contour map is the one of $f(x,y) = xy$?',
      figure(s) {
        [[SUM, 'A', 245], [PROD, 'B', 715]].forEach(([f, name, x]) => {
          s.tex(`\\textbf{${name}}`, { x, y: 80, size: 48 });
          const p = s.plane({ x, y: 340, width: 380, range: [-2.5, 2.5, -2.5, 2.5], labels: false });
          p.contours(f, MATCH_LEVELS, { labels: true, labelSize: 40, width: 5 });
        });
      },
      answer: { type: 'choice', value: 'B' },
      choices: [
        { id: 'A', label: 'Map A', why: `Straight parallel lines come from a plane like $f = ${SUM.tex}$: its level curves $${SUM.tex} = c$ are lines.` },
        { id: 'B', label: 'Map B', why: '$xy = c$ is a hyperbola: in quadrants I and III for $c > 0$, II and IV for $c < 0$; $c = 0$ is the two axes.' },
        { id: 'both', label: 'Both: the level curves are the same', why: 'Lines $x + y = c$ and hyperbolas $xy = c$ are different families.' },
      ],
      hint: 'Pick a level, say $xy = 1$. What curve is $y = 1/x$?',
      solution: [
        'The level curve $xy = c$ is $y = c/x$: a hyperbola.',
        'For $c > 0$ (labels $1, 2$) both branches sit in quadrants I and III; for $c < 0$ in quadrants II and IV. That is **map B**.',
        `Map A has straight parallel lines $${SUM.tex} = c$: the contour map of the plane $f = ${SUM.tex}$.`,
      ],
    },

    // 8
    {
      id: 'fill-level-curve',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Solve for the level curve, then say which way it opens.',
      prompt: `Find the level curve $f(x,y) = ${F8.tex} = ${C8}$.`,
      lines: [
        [`${F8.tex} = ${C8} \\;\\Longrightarrow\\; x =`, { id: 'x', answer: { type: 'expr', value: KEY8, vars: ['y'] }, hint: 'Solve for $x$: move $y^2$ to the other side.' }],
        ['\\text{a parabola opening toward }', { id: 'dir', chips: ['-x', '+x', '+y'], answer: DIR8, hint: 'Does $x$ grow or shrink as $|y|$ grows?' }],
      ],
      solution: [
        `Subtract $y^2$: $x = ${toTex(parse(KEY8, { vars: ['y'] }))}$.`,
        `At $y = 0$ the curve is at $x = ${n(key8(0))}$; as $|y|$ grows, $x$ shrinks (at $y = \\pm 1$, $x = ${n(key8(1))}$). So the parabola opens toward **negative** $x$, with its vertex at $(${n(key8(0))}, 0)$.`,
      ],
    },

    // 9
    {
      id: 'level-surfaces',
      title: 'Functions of three variables',
      scene(s) {
        const sp = s.space3d({ x: 680, y: 315, size: 390, range: 3.3, yaw: CAM[0], pitch: CAM[1], visible: false });
        const shells = SPH_R.map((r, i) => shell(sp, r, i));
        const tags = SPH_R.map((r, i) => {
          const g = sp.group3d({ visible: false });
          const at = [0, r * Math.sin(TAG_PHI[i]), r * Math.cos(TAG_PHI[i])];
          sp.point(at, { color: C.blue, r: 6, parent: g });
          sp.label3d(at, `f = ${n(SPH_LEVELS[i])}`, { size: 32, anchor: 'right', color: C.blue, backing: true, parent: g });
          return g;
        });
        const planes = LIN_LEVELS.map((c) => sp.plane({ normal: LIN_N, d: c }, { extent: 1.7, color: C.blue, opacity: 0.32, clip: true, visible: false }));
        const bowls = PAR_LEVELS.map((c) => sp.surface(parLevel(c), { domain: { disk: 1.5 }, color: C.blue, opacity: 0.45, mesh: 6, res: 24, visible: false }));
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f(x,y,z) = ${SPH.tex}`, { ...L, y: 85, size: 36, visible: false });
        const sub = s.text('draw the level surfaces f = c', { ...L, y: 145, size: 30, color: C.muted, visible: false });
        const rows = SPH_LEVELS.map((c, i) => s.tex(`\\col{blue}{f = ${n(c)}}:\\ \\text{radius } ${n(SPH_R[i])}`, { ...L, y: 240 + 64 * i, size: 34, visible: false }));
        const linRow = s.tex(`\\text{planes } ${LIN.tex} = c`, { ...L, y: 240, size: 34, visible: false });
        const parRow = s.tex('z = x^2 + y^2 + c', { ...L, y: 240, size: 36, visible: false });
        const parSub = s.text('the same bowl, shifted up by c', { ...L, y: 300, size: 30, color: C.muted, visible: false });
        return { sp, shells, tags, planes, bowls, hero, sub, rows, linRow, parRow, parSub };
      },
      steps: [
        {
          say: 'A function of three variables, like $f(x,y,z) = x^2 + y^2 + z^2${f of x, y, z equals x squared plus y squared plus z squared}, would need four dimensions to graph. So instead we draw where it is constant: its level surfaces.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await s.all(o.sub.fadeIn(), o.shells[0].grow({ along: 'v' }), o.tags[0].draw({ delay: 800 }), o.rows[0].write({ delay: 600 }));
          },
        },
        {
          say: 'Each positive level is a sphere centered at the origin. Level four is the sphere of radius two, and level nine is the sphere of radius three.',
          do: async (s, o) => {
            for (const i of [1, 2]) await s.all(o.shells[i].grow({ along: 'v', duration: 1200 }), o.tags[i].draw({ delay: 600 }), o.rows[i].write({ delay: 400 }));
          },
        },
        {
          say: 'A linear function like $x + y + z${x plus y plus z} has parallel planes for its level surfaces, one for each value of $c${c}.',
          do: async (s, o) => {
            await s.all(...o.shells.map((m) => m.fadeOut()), ...o.tags.map((m) => m.fadeOut()), ...o.rows.map((m) => m.fadeOut()), o.hero.swap(`f(x,y,z) = ${LIN.tex}`));
            await s.all(o.linRow.write(), s.stagger(o.planes.map((m) => () => m.fadeIn({ shift: [0, 0] })), 400));
          },
        },
        {
          say: 'And for $z - x^2 - y^2${z minus x squared minus y squared}, the level $c${c} is $z = x^2 + y^2 + c${z equals x squared plus y squared plus c}: the same bowl, shifted up by $c${c}.',
          do: async (s, o) => {
            await s.all(...o.planes.map((m) => m.fadeOut()), o.linRow.fadeOut(), o.hero.swap(`f(x,y,z) = ${PAR.tex}`));
            await s.all(o.parRow.write(), o.parSub.fadeIn({ delay: 400 }), s.stagger(o.bowls.map((m) => () => m.grow({ duration: 1000 })), 500));
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-updown',
      title: 'The trap: which way is up?',
      scene(s) {
        const p = s.plane({ x: 480, y: 320, width: 380, range: [-2.2, 2.2, -2.2, 2.2], names: ['x', 'y'], labels: false, visible: false });
        const plain = p.contours(BOWL, LEVELS4, { ramp: false, color: C.blue, visible: false });
        const R = R_BOWL.at(-1) + 0.08;
        const up = mapSpace(s, 245, [[-2.2, 2.2], [-2.2, 2.2], [0, 4.4]], BOWL, LEVELS4, { labels: false, domain: { disk: R } });
        const dn = mapSpace(s, 715, [[-2.2, 2.2], [-2.2, 2.2], [-4.4, 0]], DOME_N, LEVELS4.map((c) => -c), { labels: false, color: C.red, domain: { disk: R } });
        const upL = up.S.contours(LEVELS4, { labels: true, labelAt: CAM_LABEL_AT, labelSpread: CAM_LABEL_SPREAD, visible: false });
        const dnL = dn.S.contours(LEVELS4.map((c) => -c), { labels: true, labelAt: CAM_LABEL_AT, labelSpread: CAM_LABEL_SPREAD, visible: false });
        const tUp = s.tex(`f = ${BOWL.tex}`, { x: 245, y: 52, size: 32, visible: false });
        const tDn = s.tex(`-f = ${DOME_N.tex}`, { x: 715, y: 52, size: 32, visible: false });
        const stamp = s.stamp('same curves!', { x: 480, y: 525, color: 'yellow', size: 28, rotate: -4 });
        return { p, plain, up, dn, upL, dnL, tUp, tDn, stamp };
      },
      steps: [
        {
          say: "Here's the trap. This contour map has no labels. Is it a hill, or a pit?",
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw());
            await o.plain.draw();
          },
        },
        {
          say: 'It could be either. Lift the circles and you get the bowl $x^2 + y^2${x squared plus y squared}; push them down and you get the dome $-(x^2 + y^2)${minus the quantity x squared plus y squared}. $f${f} and $-f${minus f} have exactly the same level curves.',
          do: async (s, o) => {
            await s.all(o.p.fadeOut(), o.up.sp.draw(), o.dn.sp.draw(), o.up.L.show(), o.dn.L.show());
            await s.all(o.up.sp.rotate(...CAM, { duration: 1600 }), o.dn.sp.rotate(...CAM, { duration: 1600 }));
            await s.all(o.up.L.raise(), o.dn.L.raise(), o.up.S.grow({ delay: 500 }), o.dn.S.grow({ delay: 500 }), o.tUp.write(), o.tDn.write());
            await o.stamp.slam();
          },
        },
        {
          say: 'So always read the labels: one through four climbing on the bowl, minus one through minus four sinking on the dome. Later in the course, gradient arrows will point uphill for you.',
          do: async (s, o) => {
            await s.all(o.up.L.fadeOut(), o.dn.L.fadeOut(), o.upL.draw({ lag: 150 }), o.dnL.draw({ lag: 150 }));
            await s.all(o.up.sp.orbit(40, 4000), o.dn.sp.orbit(40, 4000));
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-slices',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full graphing problem. Work it on paper, then pick the surface.',
      prompt: `For the surface $z = ${DOME.tex}$, describe the slices $x = 0$, $z = 0$ and $z = 3$ on paper, then name the surface.`,
      answer: { type: 'choice', value: WO_SHAPE },
      choices: [
        { id: 'dome', label: 'A dome: a paraboloid opening downward' },
        { id: 'bowl', label: 'A bowl: a paraboloid opening upward' },
        { id: 'saddle', label: 'A saddle' },
        { id: 'cone', label: 'A cone' },
      ],
      hints: [
        'Substitute the constant: $x = 0$ leaves an equation in $y$ and $z$; $z = 0$ and $z = 3$ leave equations in $x$ and $y$.',
        'As you move away from the z-axis, $x^2 + y^2$ grows. Does $z$ grow or shrink?',
      ],
      solution: [
        `$x = 0$: $z = ${WO_X0.tex}$, a parabola in the yz-plane opening **down**, top at $z = ${n(WO_TOP)}$.`,
        `$z = 0$: $x^2 + y^2 = ${n(WO_R0 ** 2)}$, the circle of radius $${n(WO_R0)}$ in the xy-plane.`,
        `$z = 3$: $x^2 + y^2 = ${n(WO_R3 ** 2)}$, a circle of radius $${n(WO_R3)}$: the horizontal circles shrink as $z$ rises.`,
        `Circles that shrink upward and downward parabolas: an upside-down paraboloid (a **dome**) with vertex $(0, 0, ${n(WO_TOP)})$. Check: at the vertex $x = y = 0$ gives $z = ${n(WO_TOP)}$, the largest value.`,
      ],
      rubric: [
        `$x = 0$ gives the downward parabola $z = ${WO_X0.tex}$.`,
        `$z = 0$ gives the circle $x^2 + y^2 = ${n(WO_R0 ** 2)}$ (radius $${n(WO_R0)}$).`,
        `$z = 3$ gives the circle of radius $${n(WO_R3)}$.`,
        `The surface is a paraboloid opening downward, vertex $(0, 0, ${n(WO_TOP)})$.`,
      ],
    },

    // 12
    {
      id: 'cp-level',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: how is a contour map related to the surface it comes from?',
      prompt: 'How are the level curves of $f(x,y)$ related to the graph $z = f(x,y)$? Explain as if to a classmate.',
      points: [
        'A level curve $f(x,y) = c$ is the horizontal slice $z = c$ of the graph.',
        'It is drawn in the xy-plane (not at height $c$), labelled with its value $c$.',
        'Close contours mean the surface is steep; widely spaced contours mean it is gentle.',
        'The labels (later: gradient arrows) say which way is uphill: $f$ and $-f$ have the same curves.',
      ],
    },

    // 13
    {
      id: 'summary-slices',
      title: 'What you have now',
      scene(s) {
        const a = s.space3d({ x: 190, y: 265, size: 220, range: [[-2, 2], [-1.6, 1.6], [0, 3.4]], floor: true, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = bowl3Surface(a, { visible: false });
        const xs = [-1, 0, 1].map((x) => S.sliceCurve('x', x, { color: XS, width: 4, visible: false }));
        const zs = Z_SLICES.map((c) => S.sliceCurve('z', c, { color: C.blue, width: 4, visible: false }));
        const p = s.plane({ x: 480, y: 265, width: 250, range: [-2.4, 2.4, -2.4, 2.4], labels: false, visible: false });
        const map = p.contours(BOWL, LEVELS4, { labels: true, visible: false });
        const c = s.space3d({ x: 775, y: 265, size: 220, range: 3.3, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const shells = SPH_R.map((r, i) => shell(c, r, i));
        const caps = [
          ['slice and fit', 185],
          ['flat, labelled maps', 480],
          ['level surfaces', 775],
        ].map(([t, x]) => s.text(t, { x, y: 495, size: 32, visible: false }));
        return { a, S, xs, zs, p, map, c, shells, caps };
      },
      steps: [
        {
          say: 'Slice, place, fit together, repeat: that is how you graph a surface by hand.',
          do: async (s, o) => {
            await s.all(o.a.draw(), s.stagger([...o.xs, ...o.zs].map((m) => () => m.draw({ duration: 700 })), 250), o.caps[0].fadeIn());
            await o.S.grow({ duration: 1200 });
          },
        },
        {
          say: 'Level curves are horizontal slices, drawn flat in the xy-plane and labelled with their heights.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw(), o.caps[1].fadeIn());
            await o.map.draw();
          },
        },
        {
          say: "And level surfaces picture functions of three variables. Next: the quadric surfaces, which you'll meet all semester.",
          do: async (s, o) => {
            await s.all(o.c.draw(), s.stagger(o.shells.map((m) => () => m.grow({ along: 'v', duration: 1000 })), 400), o.caps[2].fadeIn());
            await s.all(o.a.orbit(45, 4000), o.c.orbit(45, 4000));
          },
        },
      ],
    },
  ],
};
