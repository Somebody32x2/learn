/**
 * Lecture 38 · One fundamental theorem (Workbook 5.8). Design: calc3/PLAN.md § 38.
 * Every example re-uses a computation from earlier lectures, recomputed here with core/calc.js: both sides of each
 * theorem (boundary side and derivative side) are computed separately and must agree, or the module throws.
 * Colours (Unit 5 convention): oriented boundaries red, the region and its derivative green.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import { integrate, integrate2, lineIntegral, flux, gradient, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- checks

const TAU = 2 * Math.PI;
const PI = Math.PI;
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`one-theorem.js: ${what}`);
}

// ---------------------------------------------------------------- data

/** Beat 2: f(x) = x² on [1, 2]. */
const F1 = compile('x^2', ['x']);
const A1 = 1;
const B1 = 2;
const FTC_INT = integrate((x) => 2 * x, A1, B1);
assert(close(FTC_INT, F1(B1) - F1(A1)) && close(FTC_INT, 3), 'FTC: ∫ 2x = 3');

/** Beat 3: f = x²y + 3x + 2y² along a bent path from A = (0, 0) to B = (1, 2). */
const POT = compile('x^2 y + 3x + 2y^2', ['x', 'y']);
const GRAD = (x, y) => gradient(POT, [x, y]);
const PATH = (t) => [t, 2 * t + 0.9 * Math.sin(PI * t)];
const GT_LINE = lineIntegral(GRAD, PATH, 0, 1);
const GT_DIFF = POT(1, 2) - POT(0, 0);
assert(close(GT_LINE, GT_DIFF) && close(GT_DIFF, 13), 'gradient theorem: 13');

/** Beat 4a: Green on the triangle, F = ⟨xy, x²⟩. */
const F_TRI = (x, y) => [x * y, x * x];
const TRI_LINE = [[(t) => [t, 0]], [(t) => [1 - t, t]], [(t) => [0, 1 - t]]].reduce((s, [r]) => s + lineIntegral(F_TRI, r, 0, 1), 0);
const TRI_DBL = integrate2((x) => 2 * x - x, 0, 1, 0, (x) => 1 - x);
assert(close(TRI_LINE, 1 / 6) && close(TRI_DBL, TRI_LINE), 'Green: 1/6');

/** Beat 4b: Stokes on the plane y + z = 2 inside x² + y² = 1, F = ⟨−y², x, z²⟩, curl = ⟨0, 0, 1 + 2y⟩. */
const F_ST = (x, y, z) => [-y * y, x, z * z];
const ELL = (t) => [Math.cos(t), Math.sin(t), 2 - Math.sin(t)];
const ST_LINE = lineIntegral(F_ST, ELL, 0, TAU);
const CURL_ST = (x, y) => [0, 0, 1 + 2 * y];
const ST_FLUX = flux((x, y) => CURL_ST(x, y), (r, th) => [r * Math.cos(th), r * Math.sin(th), 2 - r * Math.sin(th)], 0, 1, 0, TAU);
assert(close(ST_LINE, PI) && close(ST_FLUX, ST_LINE), 'Stokes: π');

/** Beat 5: the dome z = 4 − x² − y² over the disk, F = ⟨y, x, z⟩ (div 1). */
const F_DOME = (x, y, z) => [y, x, z];
const DOME = (r, th) => [r * Math.cos(th), r * Math.sin(th), 4 - r * r];
const DIV_VOL = integrate2((r) => (4 - r * r) * r, 0, 2, 0, TAU);
const DOME_OUT = flux(F_DOME, DOME, 0, 2, 0, TAU) + flux(F_DOME, (th, r) => [r * Math.cos(th), r * Math.sin(th), 0], 0, TAU, 0, 2);
assert(close(DIV_VOL, 8 * PI) && close(DOME_OUT, DIV_VOL), 'divergence: 8π');

/** Beat 8: ∮ ∇f · dr around a closed loop is 0 (the gradient theorem with B = A). */
const LOOP = (t) => [1.2 * Math.cos(t) + 0.3, 0.8 * Math.sin(t) + 0.2 * Math.sin(2 * t) + 1];
assert(Math.abs(lineIntegral(GRAD, LOOP, 0, TAU)) < 1e-6, 'closed loop of a gradient: 0');

// ---------------------------------------------------------------- TeX

/** The workbook's cover: [boundary side, derivative side]. */
const COVER = [
  ['f(b) - f(a)', '\\int_a^b f\'(x)\\,dx'],
  ['f(Q) - f(P)', '\\int_C \\nabla f\\cdot d\\vec r'],
  ['\\int_{\\partial S} \\vec F\\cdot d\\vec r', '\\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S'],
  ['\\int_{\\partial D} \\vec F\\cdot d\\vec r', '\\iint_D \\operatorname{curl}\\vec F\\cdot\\hat k\\,dA'],
  ['\\iint_{\\partial E} \\vec F\\cdot d\\vec S', '\\iiint_E \\operatorname{div}\\vec F\\,dV'],
  ['\\int_{\\partial E} \\omega', '\\int_E d\\omega'],
];
const coverTex = ([l, r]) => `\\part{l}{${l}} = \\part{r}{${r}}`;
/** Cover rows: size 28, 90 px apart, so the display integrals' limits clear the next row. */
const coverRow = (s, r, i, opts) => s.tex(coverTex(r), { x: 480, y: 72 + 90 * i, size: 28, ...opts });
const ONE = '\\int_{\\col{red}{\\partial E}} \\omega = \\int_{\\col{green}{E}} d\\omega';

const TABLE = [
  ['\\text{FTC}', '[a, b]', '\\text{2 points}', '\\pm', "f'"],
  ['\\text{gradient}', '\\text{curve}', '\\text{2 points}', '\\pm', '\\nabla f'],
  ['\\text{Green}', '\\text{flat piece}', '\\text{curve}', '\\text{left}', 'Q_x - P_y'],
  ['\\text{Stokes}', '\\text{surface}', '\\text{curve}', '\\text{right hand}', '\\operatorname{curl}'],
  ['\\text{div.}', '\\text{solid}', '\\text{surface}', '\\text{outward}', '\\operatorname{div}'],
];
const tableTex = `\\begin{array}{lllll} & \\col{green}{\\text{region}} & \\col{red}{\\text{boundary}} & \\text{orient.} & \\col{green}{\\text{deriv.}} \\\\ \\hline ${TABLE.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{array}`;

const L = { x: 45, anchor: [0, 0.5] };
const CAM = [-35, 20];

// ---------------------------------------------------------------- the lecture

export default {
  id: 'one-theorem',
  title: 'One fundamental theorem',
  goals: [
    'See the fundamental theorem of calculus, the gradient theorem, Green, Stokes and the divergence theorem as one statement: $\\int_{\\partial E}\\omega = \\int_E d\\omega$',
    'Know which derivative ($\\frac{d}{dx}$, $\\nabla$, curl, div), which region and which boundary orientation go with each',
    'Explain why gradients have zero circulation and curls have zero flux: a boundary has no boundary',
  ],
  beats: [
    // 1
    {
      id: 'cover-page',
      title: "The workbook's cover",
      scene(s) {
        const rows = COVER.map((r, i) => coverRow(s, r, i, { visible: false }));
        return { rows };
      },
      steps: [
        {
          say: 'Your workbook opens with six formulas, before a single word. The fundamental theorem of calculus, then one for gradients, then Stokes, Green, the divergence theorem, and a last one that looks like shorthand.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r) => () => r.write({ duration: 1000 })), 700);
          },
        },
        {
          say: 'Read each one the same way. On one side, the original thing, added up over a boundary. On the other, a derivative, added up over the inside. Same answer, every time.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r) => () => r.color('l', C.red)), 200);
            await s.stagger(o.rows.map((r) => () => r.color('r', C.green)), 200);
          },
        },
      ],
    },

    // 2
    {
      id: 'ftc',
      title: 'Dimension one',
      scene(s) {
        const ax = s.axes({ x: 705, y: 290, width: 400, height: 380, range: [-0.3, 2.6, -0.5, 5], names: ['x', 'y'], labels: false, visible: false });
        const g = ax.graph((x) => 2 * x, { domain: [0, 2.5], color: C.green, visible: false });
        // inside the angle between the y-axis and the line, clear of both
        const gl = ax.label([0.15, 3.6], "f'(x) = 2x", { size: 32, color: C.green, anchor: 'right', visible: false });
        const area = g.area(A1, B1, { color: C.green, visible: false });
        const pa = ax.point([A1, 0], { color: C.red, visible: false });
        const pb = ax.point([B1, 0], { color: C.red, visible: false });
        const la = ax.label([A1, 0], '-\\,f(1)', { size: 32, color: C.red, anchor: 'below', visible: false });
        const lb = ax.label([B1, 0], '+\\,f(2)', { size: 32, color: C.red, anchor: 'below', visible: false });
        const r1 = s.tex('E = [a, b],\\ \\ \\col{red}{\\partial E} = \\col{red}{\\{a, b\\}}', { ...L, y: 100, size: 34, visible: false });
        const r2 = s.tex("\\col{red}{f(b) - f(a)} = \\col{green}{\\int_a^b f'(x)\\,dx}", { ...L, y: 210, size: 34, visible: false });
        const r3 = s.tex('f = x^2,\\ \\ [a, b] = [1, 2]', { ...L, y: 330, size: 32, visible: false });
        const r4 = s.tex(`\\col{red}{4 - 1} = \\col{green}{\\int_1^2 2x\\,dx} = ${texNum(FTC_INT)}`, { ...L, y: 430, size: 32, visible: false });
        return { ax, g, gl, area, pa, pb, la, lb, r1, r2, r3, r4 };
      },
      steps: [
        {
          say: 'Start in dimension one. The region is an interval, and its boundary is just two points: the end counts plus, the start counts minus. That sign is the interval\'s orientation.',
          do: async (s, o) => {
            await s.all(o.ax.draw({ duration: 700 }), o.r1.write());
            await s.all(o.pa.draw(), o.pb.draw());
            await s.all(o.la.fadeIn(), o.lb.fadeIn());
          },
        },
        {
          say: 'The derivative goes inside, the function goes on the boundary. For $f = x^2${f equals x squared} from one to two: the area under $2x${two x} is three, and so is four minus one.',
          do: async (s, o) => {
            await o.r2.write();
            await s.all(o.g.draw(), o.gl.fadeIn());
            await o.area.draw();
            await o.r3.write();
            await o.r4.write();
          },
        },
      ],
    },

    // 3
    {
      id: 'gradient-theorem',
      title: 'A curve',
      scene(s) {
        const p = s.plane({ x: 720, y: 300, width: 350, height: 500, range: [-0.6, 1.8, -0.6, 3.2], labels: false, names: ['', 'y'], visible: false });
        const map = p.contours((x, y) => POT(x, y), [3, 6, 10, 13], { labels: true, visible: false });
        const c = p.parametric(PATH, { t: [0, 1], color: C.green, width: 5, arrows: 2, visible: false });
        const a = p.point([0, 0], { color: C.red, label: 'A', visible: false });
        const b = p.point([1, 2], { color: C.red, label: 'B', visible: false });
        const r1 = s.tex('f = x^2y + 3x + 2y^2', { ...L, y: 90, size: 32, visible: false });
        const r2 = s.tex('\\col{green}{\\int_C \\nabla f\\cdot d\\vec r} = \\col{red}{f(B) - f(A)}', { ...L, y: 200, size: 32, visible: false });
        const r3 = s.tex(`= ${texNum(POT(1, 2))} - ${texNum(POT(0, 0))} = ${texNum(GT_DIFF)}`, { ...L, y: 290, size: 32, visible: false });
        const r4 = s.tex(`\\text{along this curve: } ${GT_LINE.toFixed(3)}`, { ...L, y: 380, size: 30, color: C.muted, visible: false });
        return { p, map, c, a, b, r1, r2, r3, r4 };
      },
      steps: [
        {
          say: 'Now bend the interval into a curve, from $A${A} to $B${B}. Its boundary is still two points, start and end, and the derivative is now the gradient.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.r1.write());
            await o.map.draw();
            await s.all(o.a.draw(), o.b.draw());
            await o.c.draw({ duration: 1400 });
          },
        },
        {
          say: 'This is the potential from the path-independence lecture. $A${A} sits at level zero and $B${B} on the level-thirteen contour, so adding up $\\nabla f${grad f} along the curve gives $f(B) - f(A)${f of B minus f of A}: thirteen, whatever the route.',
          do: async (s, o) => {
            await o.r2.write();
            await o.r3.write();
            await o.r4.fadeIn();
          },
        },
      ],
    },

    // 4
    {
      id: 'green-stokes',
      title: 'A surface',
      scene(s) {
        const p = s.plane({ x: 245, y: 240, width: 280, range: [-0.3, 1.35, -0.3, 1.35], labels: false, names: ['x', 'y'], visible: false });
        const R = p.region({ x: [0, 1], y: [0, (x) => 1 - x] }, { color: C.green, visible: false });
        const or = R.orient({ count: 3, color: C.red, visible: false });
        const edge = p.parametric((t) => (t < 1 ? [t, 0] : t < 2 ? [2 - t, t - 1] : [0, 3 - t]), { t: [0, 3], color: C.red, width: 5, visible: false });
        const sp = s.space3d({ x: 715, y: 235, size: 280, range: [[-1.4, 1.4], [-1.4, 1.4], [0, 3.2]], ticks: 0, axes: false, aspect: 'cube', yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric((r, th) => [r * Math.cos(th), r * Math.sin(th), 2 - r * Math.sin(th)], { u: [0, 1], v: [0, TAU], res: [8, 32], edges: ['u1'], color: C.green, opacity: 0.55, mesh: false, visible: false });
        const cyl = sp.parametric(P.cylinder({ r: 1, h: [0, 3.1] }), { color: C.muted, opacity: 0.12, mesh: false, visible: false });
        const ell = sp.curve(ELL, { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        const c1 = s.tex(`\\text{Green: } \\col{red}{\\oint_C} = \\col{green}{\\iint_D} = ${texNum(TRI_DBL)}`, { x: 245, y: 455, size: 30, visible: false });
        const c2 = s.tex(`\\text{Stokes: } \\col{red}{\\oint_{\\partial S}} = \\col{green}{\\iint_S} = ${texNum(ST_FLUX)}`, { x: 715, y: 455, size: 30, visible: false });
        const gen = s.text('a surface, its edge, and the curl', { x: 480, y: 545, size: 30, color: C.muted, visible: false });
        return { p, R, or, edge, sp, S, cyl, ell, c1, c2, gen };
      },
      steps: [
        {
          say: 'Up one dimension. The region is a surface, its boundary a closed curve, and the derivative is the curl. On the right, the tilted ellipse from the Stokes lecture: the circulation and the flux of the curl are both pi.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.cyl.fadeIn(), o.S.grow({ duration: 1200 }));
            await o.ell.draw({ duration: 1500 });
            await o.c2.write();
          },
        },
        {
          say: "Lay the surface flat and you get Green's theorem: the triangle, one sixth both ways. Same sentence, smaller world.",
          do: async (s, o) => {
            await o.p.draw({ duration: 600 });
            await o.R.draw();
            await s.all(o.edge.draw(), o.or.draw());
            await o.c1.write();
            await o.gen.fadeIn();
            // turn away from the ellipse's edge-on view (it lies near yaw +20), not toward it
            await o.sp.orbit(-40, 4000);
          },
        },
      ],
    },

    // 5
    {
      id: 'divergence',
      title: 'A solid',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 290, size: 360, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 4.3]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const D = sp.parametric(DOME, { u: [0, 2], v: [0, TAU], res: [12, 32], edges: ['u1'], color: C.red, opacity: 0.08, mesh: [5, 12], meshColor: C.red, meshOpacity: 0.9, outlineColor: C.red, visible: false });
        const B = sp.parametric(P.disk({ r: 2, z: 0 }), { flip: true, color: C.red, opacity: 0.08, mesh: [12, 3], meshColor: C.red, meshOpacity: 0.9, outlineColor: C.red, visible: false });
        const E = sp.solid({ domain: { disk: 2 }, top: (x, y) => 4 - x * x - y * y, color: C.green, opacity: 0.35, visible: false });
        const r1 = s.tex('\\vec F = \\langle y, x, z\\rangle,\\ \\ \\operatorname{div}\\vec F = 1', { ...L, y: 100, size: 32, visible: false });
        const r2 = s.tex(`\\col{red}{\\iint_{\\partial E} \\vec F\\cdot d\\vec S} = ${texNum(DOME_OUT)}`, { ...L, y: 220, size: 32, visible: false });
        const r3 = s.tex(`\\col{green}{\\iiint_E 1\\,dV} = ${texNum(DIV_VOL)}`, { ...L, y: 330, size: 32, visible: false });
        const gen = s.text('region: a solid\nboundary: a closed surface\nderivative: divergence', { ...L, y: 460, size: 30, align: 'left', color: C.muted, visible: false });
        return { sp, D, B, E, r1, r2, r3, gen };
      },
      steps: [
        {
          say: 'One more dimension: the region is a solid, and the derivative is the divergence. For the dome solid and $\\vec F = \\langle y, x, z\\rangle${F equals y, x, z}, the divergence is one, so its integral is the volume: eight pi.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r1.write());
            await o.E.draw({ duration: 1200 });
            await o.r3.write();
          },
        },
        {
          say: 'The boundary is a closed surface, the dome together with its disk, oriented outward. The flux out through it: eight pi again.',
          do: async (s, o) => {
            await s.all(o.D.grow(), o.B.grow());
            await o.r2.write();
            await o.gen.fadeIn();
            await o.sp.orbit(40, 4000);
          },
        },
      ],
    },

    // 6
    {
      id: 'one-line',
      title: 'One sentence',
      scene(s) {
        const hero = s.tex(ONE, { x: 480, y: 100, size: 48, visible: false });
        const tab = s.tex(tableTex, { x: 480, y: 330, size: 30, visible: false });
        const dim = s.text('each boundary has one dimension less than its region', { x: 480, y: 545, size: 30, color: C.muted, visible: false });
        return { hero, tab, dim };
      },
      steps: [
        {
          say: 'All five say one sentence: integrating the derivative over the region equals integrating the original over the boundary. Mathematicians write it in one line.',
          do: async (s, o) => {
            await o.hero.write({ duration: 1500 });
          },
        },
        {
          say: 'Here is the dictionary. In each row the region has one dimension more than its boundary, and the derivative matches: intervals and the plain derivative, curves and the gradient, surfaces and the curl, solids and the divergence.',
          do: async (s, o) => {
            await o.tab.fadeIn({ duration: 1200 });
            await o.dim.fadeIn();
          },
        },
        {
          say: 'And the orientation rules are really one rule: the boundary is oriented to go with the region. Plus and minus at the ends, region on your left, the right hand, outward.',
          do: async () => {},
        },
      ],
    },

    // 7
    {
      id: 'try-which-theorem',
      kind: 'try',
      title: 'Your turn',
      say: 'Which theorem would you reach for?',
      prompt: 'To compute $\\oint_C \\vec F\\cdot d\\vec r$ around a closed curve $C$ in space that bounds a nice surface, you would use:',
      answer: { type: 'choice', value: 'stokes' },
      choices: [
        { id: 'ftc', label: 'The fundamental theorem for line integrals', why: 'Only if $\\vec F$ is conservative, and then the answer is simply $0$.' },
        { id: 'stokes', label: "Stokes' theorem", why: 'Right: a closed curve in space is the boundary of a surface, and the derivative that goes with surfaces is the curl.' },
        { id: 'div', label: 'The divergence theorem', why: 'That one is for flux through a closed surface, the boundary of a solid.' },
        { id: 'green', label: "Green's theorem", why: 'Only for curves lying in the plane.' },
      ],
      hint: 'What is $C$ the boundary of, and which derivative belongs to that kind of region?',
      solution: [
        "$C$ is a closed curve, so it is the boundary of a surface $S$. The theorem that trades a curve for a surface is Stokes': $\\oint_C \\vec F\\cdot d\\vec r = \\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S$, with $S$ oriented by the right hand.",
        "Green is the special case where $C$ lies in the plane; the divergence theorem is one dimension up (surfaces bounding solids).",
      ],
    },

    // 8
    {
      id: 'boundary-of-boundary',
      title: 'The boundary of a boundary is empty',
      scene(s) {
        const sp = s.space3d({ x: 245, y: 230, size: 280, range: 1.6, ticks: 0, axes: false, visible: false });
        const S = sp.parametric(P.sphere({ r: 1.2 }), { color: C.red, opacity: 0.45, mesh: [12, 6], res: [28, 16], visible: false });
        const p = s.plane({ x: 715, y: 230, width: 300, range: [-1.2, 1.8, -0.2, 2.3], labels: false, axes: false, grid: false, visible: false });
        const loop = p.parametric(LOOP, { t: [0, TAU], color: C.red, width: 5, arrows: 3, visible: false });
        const c1 = s.text('a sphere has no edge', { x: 245, y: 385, size: 30, visible: false });
        const c2 = s.text('a loop has no endpoints', { x: 715, y: 385, size: 30, visible: false });
        const pair = (x, a, b) => {
          const m = [s.tex(a, { x, y: 465, size: 30, visible: false }), s.tex(b, { x, y: 550, size: 30, visible: false })];
          return { write: async () => { await m[0].write(); await m[1].write(); } };
        };
        const i1 = pair(245, '\\iint_{\\partial E} \\operatorname{curl}\\vec F\\cdot d\\vec S = 0', '\\nabla\\cdot(\\nabla\\times\\vec F) = 0');
        const i2 = pair(715, '\\oint \\nabla f\\cdot d\\vec r = 0', '\\nabla\\times(\\nabla f) = \\vec 0');
        return { sp, S, p, loop, c1, c2, i1, i2 };
      },
      steps: [
        {
          say: 'One last idea. A sphere is the boundary of a ball, and it has no edge of its own. A closed loop is a boundary too, and it has no endpoints. The boundary of a boundary is empty.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.S.grow({ along: 'v' }), o.c1.fadeIn());
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.loop.draw({ duration: 1500 }), o.c2.fadeIn());
          },
        },
        {
          say: 'That is why the flux of a curl through a closed surface is zero, and why a gradient has zero circulation around a loop. Through the theorems these are the two identities from the vector fields lecture: the divergence of a curl is zero, and the curl of a gradient is the zero vector.',
          do: async (s, o) => {
            await o.i1.write();
            await o.i2.write();
            await o.sp.orbit(40, 4000);
          },
        },
      ],
    },

    // 9
    {
      id: 'fill-table',
      kind: 'blanks',
      title: 'Fill in the table',
      say: 'Fill in the dictionary.',
      prompt: 'Choose the right entry for each theorem.',
      lines: [
        ["\\text{Green's theorem: the region is a }", { id: 'green', chips: ['\\text{plane region}', '\\text{solid}', '\\text{curve}'], answer: '\\text{plane region}', hint: 'Green lives in the xy-plane.' }],
        ['\\text{Divergence theorem: the derivative is }', { id: 'div', chips: ['\\nabla\\cdot\\vec F', '\\nabla\\times\\vec F', '\\nabla f'], answer: '\\nabla\\cdot\\vec F', hint: 'It is in the name.' }],
        ["\\text{Stokes' theorem: the boundary is a }", { id: 'stokes', chips: ['\\text{closed curve}', '\\text{two points}', '\\text{closed surface}'], answer: '\\text{closed curve}', hint: 'The region is a surface; its edge is one dimension lower.' }],
      ],
      solution: [
        "Green: a region $D$ in the plane, bounded by a closed curve, derivative $Q_x - P_y$.",
        'Divergence: a solid $E$, bounded by a closed surface, derivative $\\nabla\\cdot\\vec F$.',
        "Stokes: a surface $S$, bounded by a closed curve $\\partial S$, derivative $\\nabla\\times\\vec F$.",
      ],
    },

    // 10
    {
      id: 'cp-one',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what is the one pattern, and what does it look like for Stokes?',
      prompt: "State the common pattern of the fundamental theorems, and give the region, boundary and derivative for Stokes' theorem.",
      points: [
        'The integral of a derivative over a region equals the integral of the original function or field over the oriented boundary',
        'The boundary has one dimension less than the region',
        "Stokes: region = an oriented surface S, boundary = the closed curve ∂S oriented by the right-hand rule, derivative = curl F",
      ],
    },

    // 11
    {
      id: 'summary-one',
      title: 'The whole course in one line',
      scene(s) {
        const rows = COVER.map((r, i) => {
          const t = coverRow(s, r, i);
          t.color('l', C.red);
          t.color('r', C.green);
          return t;
        });
        const hero = s.tex(ONE, { x: 480, y: 140, size: 56, visible: false });
        const units = s.text('geometry, then derivatives, then integrals, then this', { x: 480, y: 265, size: 30, color: C.muted, visible: false });
        // montage: a path in a potential, Green's triangle, flux out of a sphere
        const a = s.plane({ x: 200, y: 420, width: 190, height: 190, range: [-0.4, 1.6, -0.4, 2.6], labels: false, axes: false, visible: false });
        const am = a.contours((x, y) => POT(x, y), [3, 6, 10, 13], { visible: false });
        const ap = a.parametric(PATH, { t: [0, 1], color: C.green, width: 4, arrows: 1, visible: false });
        const b = s.plane({ x: 480, y: 420, width: 190, height: 190, range: [-0.2, 1.2, -0.2, 1.2], labels: false, axes: false, visible: false });
        const bR = b.region({ x: [0, 1], y: [0, (x) => 1 - x] }, { color: C.green, visible: false });
        const bE = b.parametric((t) => (t < 1 ? [t, 0] : t < 2 ? [2 - t, t - 1] : [0, 3 - t]), { t: [0, 3], color: C.red, width: 4, visible: false });
        const bo = bR.orient({ count: 3, color: C.red, visible: false });
        const c = s.space3d({ x: 760, y: 420, size: 190, range: 1.6, ticks: 0, axes: false, visible: false });
        const cS = c.parametric(P.sphere({ r: 1.1 }), { color: C.red, opacity: 0.4, mesh: [10, 5], res: [24, 14], visible: false });
        const cf = cS.flux((x, y, z) => [x, y, z], { n: [8, 4], scale: 0.35, visible: false });
        const next = s.text('Next: the final review', { x: 480, y: 555, size: 30, color: C.muted, visible: false });
        return { rows, hero, units, a, am, ap, b, bR, bE, bo, c, cS, cf, next };
      },
      steps: [
        {
          say: 'Geometry, then derivatives, then integrals, and finally this: six formulas that are one.',
          do: async (s, o) => {
            await s.all(...o.rows.map((r) => r.fadeOut({ duration: 900 })), o.hero.fadeIn({ duration: 1200 }));
            await o.units.fadeIn();
          },
        },
        {
          say: 'Work along a path, circulation around a region, flux out of a solid: one idea each time. Next: a final review of the whole course.',
          do: async (s, o) => {
            await s.all(o.a.fadeIn({ shift: [0, 0] }), o.am.draw(), o.ap.draw());
            await s.all(o.b.fadeIn({ shift: [0, 0] }), o.bR.draw(), o.bE.draw(), o.bo.draw());
            await s.all(o.c.draw(), o.cS.grow({ along: 'v' }));
            await o.cf.draw({ lag: 25 });
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
