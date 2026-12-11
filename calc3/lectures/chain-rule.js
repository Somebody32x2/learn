/**
 * Lecture 16 · The chain rule (Workbook 3.2). Design: calc3/PLAN.md § 16.
 * Every function is typed once (core/expr.js); every derivative matrix, product, rate and answer key below is computed
 * from those with core/calc.js (jacobian, gradient, diff, bisect) and checked against the closed forms the narration
 * speaks. A wrong claim throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { bisect, diff, dot, gradient, jacobian, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
const UV = ['u', 'v'];
function assert(ok, what) {
  if (!ok) throw new Error(`chain-rule.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const closeM = (A, B, tol) => A.length === B.length && A.every((r, i) => r.length === B[i].length && r.every((x, j) => close(x, B[i][j], tol)));
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars })).replace(/([a-z]) ([a-z])/g, '$1$2');
  return g;
}
/** A matrix of typed entries evaluated at a point. */
const evalM = (M, vars, p) => M.map((row) => row.map((t) => compile(t, vars)(...p)));
const matMul = (A, B) => A.map((row) => B[0].map((_, j) => row.reduce((s, a, k) => s + a * B[k][j], 0)));
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
const bmat = (M) => `\\begin{bmatrix} ${M.map((r) => r.map((x) => (typeof x === 'number' ? n(x) : x)).join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

const L = { anchor: [0, 0.5] };
const XS = C.orange;
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beat 1: f = x²y along the unit circle, at t = π/4. */
const F1 = fn('x^2y');
const F1_GRAD = [fn('2xy'), fn('x^2')];
const r1 = (t) => [Math.cos(t), Math.sin(t)];
const r1p = (t) => [-Math.sin(t), Math.cos(t)];
const T0 = Math.PI / 4;
const P1 = r1(T0);
const G1 = gradient(F1, P1);
assert(F1_GRAD.every((g, i) => close(g(...P1), G1[i])), 'grad x^2y');
const V1 = r1p(T0);
assert(close(V1[0], -Math.SQRT1_2) && close(V1[1], Math.SQRT1_2), "r'(π/4) = ⟨−1, 1⟩/√2");
const RATE1 = dot(G1, V1);
const g1 = (t) => F1(...r1(t));
assert(close(G1[0], 1) && close(G1[1], 0.5) && close(RATE1, -Math.SQRT2 / 4), 'PLAN: grad (1, 1/2), rate −√2/4');
assert(close(diff(g1, T0), RATE1), 'the slope of g(t) = f(r(t)) agrees');
const G1_LEVELS = [-0.3, -0.1, 0.1, 0.3];
/** The g(t) panel: tall enough for the tangent at π/4 (half-length along the line, data units). */
const TAN1 = 1.0;
const G1_TOP = Math.max(g1(T0) + (Math.abs(RATE1) * TAN1) / 2 / Math.hypot(1, RATE1), 0.4) + 0.06;

/** Beats 2, 3, 8: f(u, v) = uv², g(x, y) = (x + y, x − y) at (2, 1). */
const FU = fn('uv^2', UV);
const DF = [['v^2', '2uv']];
const GXY = ['x + y', 'x - y'];
const gmap = (x, y) => GXY.map((t) => compile(t, XY)(x, y));
const DG = [['1', '1'], ['1', '-1']];
const X0 = [2, 1];
const U0 = gmap(...X0); // (3, 1)
const DF_AT = evalM(DF, UV, U0); // [1, 6]
const DG_AT = evalM(DG, XY, X0);
const DH = matMul(DF_AT, DG_AT); // [7, −5]
const H = (x, y) => FU(...gmap(x, y));
assert(closeM(jacobian((u, v) => [FU(u, v)], U0), DF_AT) && closeM(jacobian(gmap, X0), DG_AT), 'Df, Dg entries');
assert(closeM(jacobian((x, y) => [H(x, y)], X0), DH), 'chain rule = derivative of the composition');
assert(U0[0] === 3 && U0[1] === 1 && close(DH[0][0], 7) && close(DH[0][1], -5), 'PLAN: g(2,1) = (3,1), product [7, −5]');
const H0 = H(...X0); // 3
/** Beat 8: the trap, Df evaluated at (2, 1) instead of g(2, 1). */
const DF_WRONG = evalM(DF, UV, X0); // [1, 4]
const DH_WRONG = matMul(DF_WRONG, DG_AT); // [5, −3]
assert(close(DH_WRONG[0][0], 5) && close(DH_WRONG[0][1], -3), 'PLAN: the wrong product [5, −3]');
/** Beat 3: compose first, then differentiate: h = (x + y)(x − y)². */
const HC = fn('(x + y)(x - y)^2');
const HCX = fn('(x - y)^2 + 2(x^2 - y^2)');
const HCY = fn('(x - y)^2 - 2(x^2 - y^2)');
for (const p of [[2, 1], [0.5, 1.3], [-1, 0.4]]) assert(close(HC(...p), H(...p)) && closeM([gradient(HC, p)], [[HCX(...p), HCY(...p)]]), 'composed h and its partials');
const HCX_PARTS = [(X0[0] - X0[1]) ** 2, 2 * (X0[0] + X0[1]) * (X0[0] - X0[1])]; // 1, 6
/** Beat 3 figure: h near (2, 1) and its tangent plane of half-width TP3; the z-range holds both. */
const D3 = [X0[0] - 0.5, X0[0] + 0.5, X0[1] - 0.5, X0[1] + 0.5];
const TP3 = 0.35;
const Z3 = (() => {
  const zs = [];
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) zs.push(HC(D3[0] + (i / 20) * (D3[1] - D3[0]), D3[2] + (j / 20) * (D3[3] - D3[2])));
  for (const a of [-1, 1]) for (const b of [-1, 1]) zs.push(H0 + TP3 * (a * DH[0][0] + b * DH[0][1]));
  return [Math.floor(Math.min(...zs)) - 1, Math.ceil(Math.max(...zs)) + 1];
})();

/** Beat 4 (try-chain-exam): f = ln(xy²), r(1) = (e, 1/e), r'(1) = ⟨−2, 3⟩. */
const F4 = fn('ln(xy^2)');
const R4 = [Math.E, 1 / Math.E];
const V4 = [-2, 3];
const G4 = gradient(F4, R4);
const RATE4 = dot(G4, V4);
const KEY4 = '-2/e + 6e';
assert(close(compile(KEY4)(), RATE4) && close(G4[0], 1 / Math.E) && close(G4[1], 2 * Math.E), 'try-chain-exam key');

/** Beat 5: z = x²y, x = s + t, y = st, at s = 1, t = 2. */
const ZT = fn('x^2y');
const XT = (s, t) => s + t;
const YT = (s, t) => s * t;
const ST = [1, 2];
const XY5 = [XT(...ST), YT(...ST)]; // (3, 2)
const ZX = 2 * XY5[0] * XY5[1]; // z_x = 2xy = 12
const ZY = XY5[0] ** 2; // z_y = x² = 9
const PATH = [ZX * 1, ZY * ST[1]]; // z_x·x_s, z_y·y_s = 12, 18
const ZS = PATH[0] + PATH[1]; // 30
assert(close(diff((s) => ZT(XT(s, ST[1]), YT(s, ST[1])), ST[0]), ZS) && ZS === 30, 'tree: z_s = 30');
const PATH_T = [ZX * 1, ZY * ST[0]]; // z_x·x_t, z_y·y_t = 12, 9
const ZTT = PATH_T[0] + PATH_T[1]; // 21
assert(close(diff((t) => ZT(XT(ST[0], t), YT(ST[0], t)), ST[1]), ZTT), 'tree: z_t = 21');
assert(close(ZX, gradient(ZT, XY5)[0]) && close(ZY, gradient(ZT, XY5)[1]), 'tree partials');

/** Beat 6 (fill-chain): f = e^u + v², g = (x² + y, xy). */
const F6 = fn('e^u + v^2', UV);
const DF6 = [['e^u', '2v']];
const G6 = ['x^2 + y', 'xy'];
const DG6 = [['2x', '1'], ['y', 'x']];
const g6 = (x, y) => G6.map((t) => compile(t, XY)(x, y));
const H6_X = fn('2xe^(x^2 + y) + 2xy^2');
for (const p of [[0.3, 0.7], [1.1, -0.4], [-0.6, 1.2]]) {
  const u = g6(...p);
  assert(closeM(jacobian((a, b) => [F6(a, b)], u), evalM(DF6, UV, u)) && closeM(jacobian(g6, p), evalM(DG6, XY, p)), 'fill-chain Df, Dg');
  assert(close(jacobian((x, y) => [F6(...g6(x, y))], p)[0][0], H6_X(...p)), 'fill-chain first entry');
}
const H6_REST = '2xy^2';

/** Beat 7: x²z + yz³ = 10 near (1, 1, 2). */
const F7 = fn('x^2z + yz^3', ['x', 'y', 'z']);
const C7 = 10;
const P7 = [1, 1, 2];
assert(close(F7(...P7), C7), 'the point is on the surface');
const zOf = (x, y) => bisect((z) => F7(x, y, z) - C7, 0, 6);
const [F7X, , F7Z] = gradient(F7, P7);
const Z7X = -F7X / F7Z;
assert(close(F7X, 4) && close(F7Z, 13) && close(Z7X, -4 / 13), 'PLAN: F_x = 4, F_z = 13');
assert(close(diff((x) => zOf(x, P7[1]), P7[0]), Z7X, 1e-5), 'z_x agrees with the solved surface');
const Z7_RANGE = [zOf(1.6, 1.6), zOf(0.4, 0.4)];

/** Beat 9 (wo-chain): the exam problem. f(u, v) = v e^u, g(x, y) = (2xy, x + y). */
const F9 = fn('ve^u', UV);
const G9 = ['2xy', 'x + y'];
const g9 = (x, y) => G9.map((t) => compile(t, XY)(x, y));
const DF9 = [['ve^u', 'e^u']];
const DG9 = [['2y', '2x'], ['1', '1']];
const DH9 = [['e^(2xy) + 2y(x + y)e^(2xy)', 'e^(2xy) + 2x(x + y)e^(2xy)']];
for (const p of [[0.2, 0.5], [-0.4, 0.3], [0.7, -0.6]]) {
  const u = g9(...p);
  assert(closeM(jacobian((a, b) => [F9(a, b)], u), evalM(DF9, UV, u)) && closeM(jacobian(g9, p), evalM(DG9, XY, p)), 'wo-chain Df, Dg');
  assert(closeM(jacobian((x, y) => [F9(...g9(x, y))], p), evalM(DH9, XY, p)), 'wo-chain Dh');
}
const H9 = (x, y) => F9(...g9(x, y));
const H9_0 = H9(0, 0);
const H9_GRAD = gradient(H9, [0, 0]);
assert(close(H9_0, 0) && close(H9_GRAD[0], 1) && close(H9_GRAD[1], 1), 'linearization z = x + y');
const H9_EST = H9_0 + H9_GRAD[0] * 0.1 + H9_GRAD[1] * 0.1; // 1/5

/** Beat 10 (try-implicit): yz + x ln y = z². */
const F10 = fn('yz + x ln(y) - z^2', ['x', 'y', 'z']);
const KEY10 = '-ln(y)/(y - 2z)';
{
  const k = compile(KEY10, ['x', 'y', 'z']);
  for (const [x, y, z] of [[1, 2, 0.3], [0.5, 2.5, -0.4], [2, 1.7, 0.1]]) {
    const [Fx, , Fz] = gradient(F10, [x, y, z]);
    assert(close(k(x, y, z), -Fx / Fz), 'try-implicit key = −F_x/F_z');
  }
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'chain-rule',
  title: 'The chain rule',
  goals: [
    'Use $D(f\\circ g)(\\vec x) = Df(g(\\vec x))\\,Dg(\\vec x)$: evaluate the outer derivative where the inner function lands, then multiply matrices',
    'Compute $\\frac{d}{dt}f(\\vec r(t)) = \\nabla f(\\vec r(t))\\cdot\\vec r\\,\'(t)$, and $z_s$, $z_t$ with tree diagrams',
    'Differentiate implicitly: $\\frac{\\partial z}{\\partial x} = -\\frac{F_x}{F_z}$',
  ],
  beats: [
    // 1
    {
      id: 'rate-along-path',
      title: 'How fast does f change as you move?',
      scene(s) {
        const p = s.plane({ x: 250, y: 310, width: 400, height: 400, range: [-1.6, 1.6, -1.6, 1.6], labels: false, names: ['x', 'y'], visible: false });
        const map = p.contours(F1, G1_LEVELS, { labels: true, ramp: false, color: C.muted, visible: false });
        const circ = p.parametric(r1, { t: [0, 2 * Math.PI], color: C.blue, arrows: 3, visible: false });
        const mv = p.mover(circ, { t: 0.02, velocity: true, scale: 0.9, vLabel: "\\vec r\\,'", visible: false });
        const grad = p.vector(G1.map((g) => 0.6 * g), { tail: P1, color: C.purple, label: '\\nabla f', visible: false });
        const hero = s.tex(`f = ${F1.tex},\\ \\ \\vec r(t) = \\langle \\cos t, \\sin t\\rangle`, { ...L, x: 50, y: 50, size: 32, visible: false });
        const ax = s.axes({ x: 710, y: 225, width: 360, height: 190, range: [0, 3.5, -0.45, G1_TOP], names: ['t', 'g'], labels: false, visible: false });
        const gr = ax.graph(g1, { domain: [0, Math.PI], color: C.blue, visible: false });
        const gName = s.tex('g(t) = \\cos^2 t\\,\\sin t', { x: 710, y: 92, size: 30, visible: false });
        const mk = ax.marker(0.02, { graph: gr, color: C.orange, visible: false });
        const tan = gr.tangent(T0, { length: TAN1, color: C.green, visible: false });
        const v1 = s.tex('\\col{purple}{\\nabla f} = \\langle 1, 1/2\\rangle', { x: 710, y: 372, size: 30, visible: false });
        const v1b = s.tex("\\col{red}{\\vec r\\,'} = \\langle -1, 1\\rangle/\\sqrt2", { x: 710, y: 432, size: 30, visible: false });
        const v2 = s.tex(`g'(t) = \\nabla f\\cdot\\vec r\\,' = \\col{green}{${n(RATE1)}}`, { x: 710, y: 520, size: 30, visible: false });
        return { p, map, circ, mv, grad, hero, ax, gr, gName, mk, tan, v1, v1b, v2 };
      },
      steps: [
        {
          say: 'Walk around the unit circle on the contour map of $f = x^2y${f equals x squared y}. As you move, f changes, because x and y change. Plot the value as you go and you get a function of one variable, $g(t)${g of t}.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write(), o.ax.draw({ duration: 700 }));
            await s.all(o.map.draw(), o.circ.draw({ duration: 1400 }));
            o.gr.setShown(0, 0.02).show();
            await s.all(o.mv.draw(), o.mk.draw(), o.gName.fadeIn());
            await s.all(o.mv.moveT(T0, { duration: 2200 }), o.mk.slideTo(T0, { duration: 2200 }), o.gr.traceTo(T0, { duration: 2200 }));
          },
        },
        {
          say: 'The rate of change is the gradient dotted with the velocity. The gradient says how fast f climbs in each direction; the velocity says which way, and how fast, you are moving.',
          do: async (s, o) => {
            await s.all(o.grad.grow(), o.v1.write({ duration: 900 }));
            await o.v1b.write({ duration: 1000 });
          },
        },
        {
          say: 'At $\\frac{\\pi}{4}${pi over four} the dot product is $-\\frac{\\sqrt2}{4}${minus root two over four}: walking that way, f is going down. And the slope of the plotted curve agrees.',
          do: async (s, o) => {
            await o.v2.write({ duration: 1200 });
            await s.all(o.tan.draw(), o.gr.traceTo(Math.PI, { duration: 1200 }));
          },
        },
      ],
    },

    // 2
    {
      id: 'chain-matrix',
      title: 'The chain rule is matrix multiplication',
      scene(s) {
        const card = s.defCard({ kind: 'theorem', title: 'Chain rule', x: 480, y: 92, width: 640, tex: 'D(f\\circ g)(\\vec x) = Df\\,\\part{gx}{\\big(g(\\vec x)\\big)}\\,Dg(\\vec x)', visible: false });
        const ex = s.tex(`f(u,v) = ${FU.tex},\\quad g(x,y) = \\langle ${GXY.join(', ')}\\rangle`, { x: 480, y: 195, size: 32, visible: false });
        const diag = s.tex(`(${X0}) \\xrightarrow{\\;g\\;} \\part{u}{(${U0})} \\xrightarrow{\\;f\\;} ${n(H0)}`, { x: 480, y: 258, size: 34, visible: false });
        const sizes = s.tex('(1\\times 2)(2\\times 2) = 1\\times 2', { x: 480, y: 545, size: 30, color: C.muted, visible: false });
        const mf = s.matrix([DF[0].map((t) => fn(t, UV).tex)], { x: 250, y: 425, size: 40, visible: false });
        const mg = s.matrix(DG_AT, { x: 490, y: 425, size: 40, visible: false });
        const mr = s.matrix([DH[0].map((x) => `\\phantom{${n(x)}}`)], { x: 742, y: 425, size: 40, visible: false });
        const between = (a, b) => (a.box().x + a.box().w + b.box().x) / 2;
        const dot1 = s.tex('\\cdot', { x: between(mf, mg), y: 425, size: 40, visible: false });
        const eq = s.tex('=', { x: between(mg, mr), y: 425, size: 40, visible: false });
        const lf = s.tex(`Df(${U0})`, { x: 250, y: 320, size: 30, color: C.green, visible: false });
        const lg = s.tex(`Dg(${X0})`, { x: 490, y: 320, size: 30, visible: false });
        const lr = s.tex(`D(f\\circ g)(${X0})`, { x: 742, y: 320, size: 30, visible: false });
        return { card, ex, diag, sizes, mf, dot1, mg, eq, mr, lf, lg, lr };
      },
      steps: [
        {
          say: 'The derivative of a composition is the product of the derivatives. Here $g${g} takes $(2, 1)${two, one} to $(3, 1)${three, one}, and then $f${f} takes that to three.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.ex.write();
            await o.diag.write({ duration: 1200 });
          },
        },
        {
          say: 'Evaluate the outer derivative where the inner function lands: at three, one, not at two, one. There $Df${D f} is one, six.',
          do: async (s, o) => {
            await s.all(s.ring([o.card, 'gx'], { color: 'green', shape: 'box', pad: 4 }), s.ring([o.diag, 'u'], { color: 'green' }));
            await s.all(o.mf.fadeIn(), o.lf.fadeIn());
            for (const j of [0, 1]) await o.mf.setEntry(0, j, n(DF_AT[0][j]), { duration: 450 });
            await s.all(o.mg.fadeIn(), o.lg.fadeIn(), o.dot1.fadeIn());
          },
        },
        {
          say: 'Now multiply: row times column. One plus six is seven, and one minus six is minus five.',
          do: async (s, o) => {
            await s.all(o.eq.fadeIn(), o.mr.fadeIn(), o.lr.fadeIn(), o.sizes.fadeIn());
            for (const j of [0, 1]) {
              await s.all(o.mf.highlightRow(0, C.yellow), o.mg.highlightCol(j, C.yellow));
              await o.mr.setEntry(0, j, n(DH[0][j]), { duration: 450 });
              await s.all(o.mf.clearHighlights(), o.mg.clearHighlights());
            }
          },
        },
      ],
    },

    // 3
    {
      id: 'chain-check',
      title: 'Check by composing',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 45, w: 480, h: 350, size: 26, title: 'compose, then differentiate', visible: false });
        const note = s.defCard({ kind: 'note', title: 'On an exam', x: 275, y: 490, width: 470, body: 'Use the chain rule; compose only to **check**.', visible: false });
        const sp = s.space3d({ x: 722, y: 300, size: 240, range: [D3.slice(0, 2), D3.slice(2), Z3], aspect: 'cube', ticks: 0, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(HC, { domain: D3, color: C.blue, opacity: 0.38, mesh: 8, res: 26, visible: false });
        const T = sp.tangentPlane(S, X0, { extent: TP3, color: C.green, opacity: 0.35, lineColors: [C.orange, C.teal], visible: false });
        // The plane falls toward +y and −x (h_y < 0 < h_x), so the space above and right of the point stays clear.
        const tag = sp.label3d([...X0, H0], `(${X0}, ${n(H0)})`, { size: 30, anchor: 'above right', offset: [14, -42], backing: true, visible: false });
        return { pad, note, sp, S, T, tag };
      },
      steps: [
        {
          say: 'On scratch paper you can always check: compose first, then differentiate. Here $h = (x + y)(x - y)^2${h equals x plus y, times x minus y squared}.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.sp.draw());
            await o.S.grow({ duration: 1200 });
            await o.pad.add(`h = ${HC.tex}`, { tex: true });
          },
        },
        {
          say: 'The product rule gives $h_x${h sub x} at $(2, 1)${two, one}: one plus six, seven. And $h_y${h sub y} is one minus six, minus five. The same as the chain rule.',
          do: async (s, o) => {
            await o.pad.add(`h_x = ${HCX.tex}`, { color: 'blue', tex: true });
            await o.pad.add(`h_x(${X0}) = ${HCX_PARTS[0]} + ${HCX_PARTS[1]} = ${n(HCX(...X0))}\\ \\col{green}{\\checkmark}`, { tex: true });
            await o.pad.add(`h_y = ${HCY.tex}`, { color: 'blue', tex: true });
            await o.pad.add(`h_y(${X0}) = ${HCX_PARTS[0]} - ${HCX_PARTS[1]} = ${n(HCY(...X0))}\\ \\col{green}{\\checkmark}`, { tex: true });
            await s.all(o.T.draw(), o.tag.fadeIn());
          },
        },
        {
          say: 'Those are the slopes of the surface $z = h(x, y)${z equals h of x, y} in the x- and y-directions. On an exam, use the chain rule; compose only to check your work.',
          do: async (s, o) => {
            await o.note.reveal();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-chain-exam',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn, exam style. Gradient at the point, dotted with the velocity.',
      prompt: `Let $f(x,y) = ${F4.tex.replace('\\left(', '(').replace('\\right)', ')')}$. A curve has $\\vec r(1) = (e, e^{-1})$ and $\\vec r\\,'(1) = \\langle ${V4.join(', ')}\\rangle$. Find $\\dfrac{d}{dt}f(\\vec r(t))$ at $t = 1$, exactly.`,
      answer: { type: 'number', value: KEY4 },
      hint: '$\\nabla f = \\left\\langle \\frac1x, \\frac2y\\right\\rangle$, evaluated at $\\vec r(1)$, not at $t = 1$.',
      solution: [
        'Write $f = \\ln x + 2\\ln y$, so $\\nabla f = \\left\\langle \\frac1x, \\frac2y\\right\\rangle$.',
        'At $\\vec r(1) = (e, e^{-1})$: $\\nabla f = \\langle e^{-1}, 2e\\rangle$.',
        `$$\\frac{d}{dt}f(\\vec r(t))\\Big|_{t=1} = \\langle e^{-1}, 2e\\rangle\\cdot\\langle ${V4.join(', ')}\\rangle = -\\frac{2}{e} + 6e \\approx ${RATE4.toFixed(3)}.$$`,
      ],
    },

    // 5
    {
      id: 'tree',
      title: 'Tree diagrams',
      scene(s) {
        const node = (tex, x, y) => s.tex(tex, { x, y, size: 36, visible: false });
        const nz = node('z', 480, 60);
        const nx = node('x', 300, 180);
        const ny = node('y', 660, 180);
        const leaves = [['s', 205], ['t', 395], ['s', 565], ['t', 755]].map(([t, x]) => node(t, x, 300));
        const edge = (a, b, label, side) => {
          const A = a.box();
          const B = b.box();
          const [x1, y1, x2, y2] = [A.x + A.w / 2, A.y + A.h + 2, B.x + B.w / 2, B.y - 2];
          const line = s.line(x1, y1, x2, y2, { color: C.muted, width: 3, visible: false });
          // Off the midpoint along the edge's normal, on the outer side (up-left for left edges, up-right for right ones).
          const len = Math.hypot(x2 - x1, y2 - y1);
          const [ox, oy] = [(side * (y2 - y1)) / len, (-side * (x2 - x1)) / len];
          const tag = s.tex(label, { x: (x1 + x2) / 2 + 30 * ox, y: (y1 + y2) / 2 + 30 * oy, size: 30, color: C.muted, visible: false });
          return { line, tag };
        };
        const E = {
          zx: edge(nz, nx, 'z_x', -1),
          zy: edge(nz, ny, 'z_y', 1),
          xs: edge(nx, leaves[0], 'x_s', -1),
          xt: edge(nx, leaves[1], 'x_t', 1),
          ys: edge(ny, leaves[2], 'y_s', -1),
          yt: edge(ny, leaves[3], 'y_t', 1),
        };
        const given = s.tex('z = x^2y,\\quad x = s + t,\\quad y = st', { ...L, x: 50, y: 395, size: 30, visible: false });
        const zs = s.tex('z_s = \\part{p1}{z_x\\,x_s} + \\part{p2}{z_y\\,y_s} = 2xy\\cdot 1 + x^2\\cdot t', { ...L, x: 50, y: 460, size: 32, visible: false });
        const val = s.tex(`s = ${ST[0]},\\ t = ${ST[1]}:\\ \\ x = ${XY5[0]},\\ y = ${XY5[1]},\\ \\ z_s = ${PATH[0]} + ${PATH[1]} = \\col{green}{${ZS}}`, { ...L, x: 50, y: 535, size: 30, visible: false });
        const zt = `z_t = \\part{p1}{z_x\\,x_t} + \\part{p2}{z_y\\,y_t} = 2xy\\cdot 1 + x^2\\cdot s`;
        const valT = `s = ${ST[0]},\\ t = ${ST[1]}:\\ \\ z_t = ${PATH_T[0]} + ${PATH_T[1]} = \\col{green}{${ZTT}}`;
        return { nz, nx, ny, leaves, E, given, zs, val, zt, valT };
      },
      steps: [
        {
          say: 'When z depends on x and y, and they depend on s and t, draw a tree. Each edge carries a derivative: the top edges carry $z_x${z sub x} and $z_y${z sub y}, the lower ones carry $x_s${x sub s}, $x_t${x sub t}, $y_s${y sub s} and $y_t${y sub t}.',
          do: async (s, o) => {
            await o.given.fadeIn();
            await o.nz.fadeIn();
            await s.all(o.E.zx.line.draw(), o.E.zy.line.draw(), o.E.zx.tag.fadeIn(), o.E.zy.tag.fadeIn(), o.nx.fadeIn(), o.ny.fadeIn());
            await s.all(...['xs', 'xt', 'ys', 'yt'].flatMap((k) => [o.E[k].line.draw(), o.E[k].tag.fadeIn()]), ...o.leaves.map((l) => l.fadeIn({ delay: 300 })));
          },
        },
        {
          say: 'For $z_s${z sub s}, follow every path from z down to an s. Each path contributes the product of the derivatives along it, and you add the paths.',
          do: async (s, o) => {
            await s.all(o.E.zx.line.recolor(C.orange), o.E.xs.line.recolor(C.orange), o.E.zx.tag.recolor(C.orange), o.E.xs.tag.recolor(C.orange), o.leaves[0].recolor(C.orange));
            await s.all(o.E.zy.line.recolor(C.teal), o.E.ys.line.recolor(C.teal), o.E.zy.tag.recolor(C.teal), o.E.ys.tag.recolor(C.teal), o.leaves[2].recolor(C.teal));
            await o.zs.write({ duration: 1400 });
            await s.all(o.zs.color('p1', C.orange), o.zs.color('p2', C.teal));
          },
        },
        {
          say: 'Evaluate at $s = 1${s equals one}, $t = 2${t equals two}: there x is three and y is two, so the paths give twelve and eighteen. Thirty.',
          do: async (s, o) => {
            await o.val.write({ duration: 1400 });
          },
        },
        {
          say: 'For $z_t${z sub t}, follow the paths that end at t instead. The x-path picks up $x_t = 1${x sub t equals one}, the y-path picks up $y_t = s${y sub t equals s}: twelve plus nine, twenty-one.',
          do: async (s, o) => {
            const E = o.E;
            await s.all(...[E.xs, E.ys].flatMap((e) => [e.line.recolor(C.muted), e.tag.recolor(C.muted)]), o.leaves[0].recolor(C.ink), o.leaves[2].recolor(C.ink));
            await s.all(E.xt.line.recolor(C.orange), E.xt.tag.recolor(C.orange), o.leaves[1].recolor(C.orange), E.yt.line.recolor(C.teal), E.yt.tag.recolor(C.teal), o.leaves[3].recolor(C.teal));
            await o.zs.swap(o.zt, { duration: 500 });
            await s.all(o.zs.color('p1', C.orange), o.zs.color('p2', C.teal));
            await o.val.swap(o.valT, { duration: 500 });
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-chain',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Build both derivative matrices, then the first entry of the product.',
      prompt: `Let $f(u,v) = ${F6.tex}$ and $g(x,y) = \\langle ${G6.map((t) => fn(t).tex).join(', ')}\\rangle$. Fill in $Df$ (in $u, v$), $Dg$ (in $x, y$), and finish the first entry of $D(f\\circ g)$ in $x$ and $y$ only.`,
      lines: [
        ['Df = ', { matrix: [DF6[0].map((t, j) => ({ id: `f${j}`, answer: { type: 'expr', value: t, vars: UV }, hint: j === 0 ? 'Differentiate $e^u + v^2$ in $u$.' : 'Differentiate in $v$.' }))] }],
        ['Dg = ', { matrix: DG6.map((row, i) => row.map((t, j) => ({ id: `g${i}${j}`, answer: { type: 'expr', value: t, vars: XY }, hint: `Row ${i + 1} is $g_${i + 1} = ${fn(G6[i]).tex}$; column ${j + 1} is $\\partial/\\partial ${XY[j]}$.` }))) }],
        [
          {
            tex: '\\big(D(f\\circ g)\\big)_{11} = 2xe^{x^2+y} + \\blank{h}',
            blanks: { h: { answer: { type: 'expr', value: H6_REST, vars: XY }, width: 4, hint: 'Row of $Df$ times column 1 of $Dg$: $e^u\\cdot 2x + 2v\\cdot y$. Then put $v = xy$.' } },
          },
        ],
      ],
      solution: [
        `$Df = ${bmat([DF6[0].map((t) => fn(t, UV).tex)])}$ and $Dg = ${bmat(DG6.map((r) => r.map((t) => fn(t).tex)))}$.`,
        'First entry of $Df(g(x,y))\\,Dg(x,y)$: $e^{u}\\cdot 2x + 2v\\cdot y$, with $u = x^2 + y$ and $v = xy$:',
        '$$e^{x^2+y}\\cdot 2x + 2xy\\cdot y = 2xe^{x^2+y} + 2xy^2.$$',
      ],
    },

    // 7
    {
      id: 'implicit',
      title: 'Implicit differentiation',
      scene(s) {
        const hero = s.tex(`${F7.tex} = ${C7}`, { ...L, x: 50, y: 68, size: 38, visible: false });
        const r1t = s.tex(`\\text{near } (${P7}):\\ z = z(x, y)`, { ...L, x: 50, y: 128, size: 30, color: C.muted, visible: false });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Implicit derivative',
          x: 272,
          y: 262,
          width: 470,
          tex: '\\begin{aligned}&F_x + F_z\\,z_x = 0\\\\ &z_x = -\\dfrac{F_x}{F_z}\\quad (F_z \\ne 0)\\end{aligned}',
          visible: false,
        });
        const v1 = s.tex(`F_x = 2xz = ${n(F7X)}`, { ...L, x: 50, y: 402, size: 30, visible: false });
        const v1b = s.tex(`F_z = x^2 + 3yz^2 = ${n(F7Z)}`, { ...L, x: 50, y: 454, size: 30, visible: false });
        const v2 = s.tex(`z_x = \\col{green}{${n(Z7X)}}`, { ...L, x: 50, y: 522, size: 36, visible: false });
        const sp = s.space3d({ x: 712, y: 310, size: 280, range: [[0.4, 1.6], [0.4, 1.6], [Z7_RANGE[0] - 0.1, Z7_RANGE[1] + 0.1]], aspect: 'cube', ticks: 0, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(zOf, { domain: [0.4, 1.6, 0.4, 1.6], color: C.blue, opacity: 0.55, mesh: 8, res: 22, visible: false });
        const yP = sp.slicePlane({ axis: 'y', value: P7[1], color: XS, visible: false });
        const yT = S.sliceCurve('y', P7[1], { color: XS, visible: false });
        const dot1 = sp.point(P7, { color: C.ink, r: 8, visible: false });
        const e = 0.6;
        const tan = sp.segment([P7[0] - e, P7[1], P7[2] - e * Z7X], [P7[0] + e, P7[1], P7[2] + e * Z7X], { color: C.green, width: 5, visible: false });
        return { hero, r1t, card, v1, v1b, v2, sp, S, yP, yT, dot1, tan };
      },
      steps: [
        {
          say: 'This equation is not solved for z. But near the point $(1, 1, 2)${one, one, two}, where its derivative in z, $F_z${F sub z}, is not zero, it still defines z as a function of x and y: the surface you see.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.sp.draw());
            await s.all(o.S.grow({ duration: 1300 }), o.dot1.draw({ delay: 900 }), o.r1t.fadeIn());
          },
        },
        {
          say: 'Differentiate both sides of $F = c${F equals c} with respect to x, remembering that z depends on x. The chain rule gives $F_x + F_z\\,z_x = 0${F sub x plus F sub z times z sub x equals zero}, so $z_x${z sub x} is minus $F_x${F sub x} over $F_z${F sub z}.',
          do: async (s, o) => {
            await o.card.reveal();
          },
        },
        {
          say: 'Here $F_x${F sub x} is four and $F_z${F sub z} is thirteen, so $z_x${z sub x} is minus four thirteenths: the slope of the slice $y = 1${y equals one} at the point.',
          do: async (s, o) => {
            await o.v1.write({ duration: 800 });
            await o.v1b.write({ duration: 900 });
            await o.v2.write();
            await o.yP.fadeIn({ shift: [0, 0] });
            await o.yT.draw({ duration: 900 });
            await o.tan.draw();
            // Turn to yaw 100: x points right and the slice y = 1 faces the viewer, so the tangent falls left to right (z_x < 0).
            await o.sp.orbit(135, 5000);
          },
        },
      ],
    },

    // 8
    {
      id: 'mistake-evaluate',
      title: 'The trap: evaluating in the wrong place',
      scene(s) {
        const bad = s.tex(`Df(\\col{yellow}{${X0}})\\,Dg = ${bmat(DF_WRONG)}${bmat(DG_AT)} = \\part{res}{${bmat(DH_WRONG)}}`, { ...L, x: 50, y: 110, size: 32, visible: false });
        const good = s.tex(`Df(\\col{green}{${U0}})\\,Dg = ${bmat(DF_AT)}${bmat(DG_AT)} = \\col{green}{${bmat(DH)}}`, { ...L, x: 50, y: 250, size: 32, visible: false });
        const why = s.tex(`f \\text{ sees } g(${X0}) = (${U0})`, { ...L, x: 50, y: 360, size: 30, color: C.muted, visible: false });
        // The slice h(x, 1) over x in [1.6, 2.4]; the tangent spans x ± 0.35 so it stays inside the panel.
        const ax = s.axes({ x: 700, y: 445, width: 360, height: 200, range: [X0[0] - 0.4, X0[0] + 0.4, 0, Math.ceil(HC(X0[0] + 0.4, X0[1]))], names: ['x', ''], labels: false, visible: false });
        const slice = (x) => HC(x, X0[1]);
        const gr = ax.graph(slice, { domain: [X0[0] - 0.4, X0[0] + 0.4], color: XS, visible: false });
        const gName = s.tex(`h(x, ${X0[1]})`, { x: 640, y: 330, size: 30, color: XS, visible: false });
        const tan = gr.tangent(X0[0], { length: 0.7 * Math.hypot(1, DH[0][0]), color: C.green, visible: false });
        const wrong = ax.graph((x) => H0 + DH_WRONG[0][0] * (x - X0[0]), { domain: [X0[0] - 0.4, X0[0] + 0.4], color: C.yellow, width: 4, dash: true, visible: false });
        return { bad, good, why, ax, gr, gName, tan, wrong };
      },
      steps: [
        {
          say: "Here's the trap: plugging the original point, two, one, into the outer derivative. You get five, minus three. The slope five is visibly wrong: the dashed line cuts across the slice instead of touching it.",
          do: async (s, o) => {
            await o.bad.write({ duration: 1500 });
            await s.all(o.ax.draw({ duration: 700 }), o.gName.fadeIn());
            await o.gr.draw({ duration: 900 });
            await o.wrong.draw({ duration: 900 });
            await s.ring([o.bad, 'res'], { color: 'red', shape: 'box' });
          },
        },
        {
          say: 'The outer function never sees two, one. It sees $g(2, 1)${g of two, one}, which is three, one, so that is where you evaluate it. Seven, minus five, and the slope seven is the tangent.',
          do: async (s, o) => {
            await o.good.write({ duration: 1500 });
            await o.why.fadeIn();
            await o.tan.draw();
          },
        },
      ],
    },

    // 9
    {
      id: 'wo-chain',
      kind: 'workout',
      title: 'Work it out',
      say: 'An exam problem, all four parts. Use the chain rule, then check by composing.',
      prompt: `Let $f(u,v) = ${F9.tex}$, $g(x,y) = (${G9.map((t) => fn(t).tex).join(', ')})$ and $h = f\\circ g$.\n\n(a) Find $Df(u,v)$. (b) Find $Dg(x,y)$. (c) Use the chain rule to find $Dh$, written in $x$ and $y$ only. (d) Find the linearization of $z = h(x,y)$ at $(0, 0)$.\n\nEnter your answer to (d) as an equation, like \`z = 2x - y + 1\`.`,
      answer: { type: 'equation', value: 'z = x + y', vars: ['x', 'y', 'z'] },
      hints: [
        '(a) $Df = \\begin{bmatrix} f_u & f_v \\end{bmatrix}$; (b) $Dg$ has a row for each component of $g$.',
        '(c) Multiply $Df(g(x,y))\\,Dg(x,y)$ and substitute $u = 2xy$, $v = x + y$.',
        `(d) $h(0,0) = ${n(H9_0)}$; evaluate your $Dh$ at $(0,0)$ for the two slopes.`,
      ],
      solution: [
        `(a) $Df(u,v) = ${bmat([DF9[0].map((t) => fn(t, UV).tex)])}$.`,
        `(b) $Dg(x,y) = ${bmat(DG9.map((r) => r.map((t) => fn(t).tex)))}$.`,
        '(c) $Dh = Df(g(x,y))\\,Dg(x,y) = \\begin{bmatrix} 2y\\,ve^u + e^u & 2x\\,ve^u + e^u\\end{bmatrix}$, then $u = 2xy$, $v = x + y$: $$Dh = \\begin{bmatrix} e^{2xy} + 2y(x+y)e^{2xy} & e^{2xy} + 2x(x+y)e^{2xy}\\end{bmatrix}.$$',
        `(d) $h(0,0) = ${n(H9_0)}$ and $Dh(0,0) = ${bmat([H9_GRAD])}$, so $L(x,y) = ${n(H9_0)} + ${n(H9_GRAD[0])}(x - 0) + ${n(H9_GRAD[1])}(y - 0)$: $$z = x + y.$$ (So $h(\\tfrac{1}{10}, \\tfrac{1}{10}) \\approx ${n(H9_EST)}$.)`,
        'Check by composing: $h = (x + y)e^{2xy}$, and $h_x = e^{2xy} + 2y(x+y)e^{2xy}$ by the product rule, the same.',
      ],
      rubric: [
        `(a) $Df = ${bmat([DF9[0].map((t) => fn(t, UV).tex)])}$`,
        `(b) $Dg = ${bmat(DG9.map((r) => r.map((t) => fn(t).tex)))}$`,
        '(c) $Dh = Df(g)\\,Dg$ multiplied out, with $u = 2xy$, $v = x + y$ substituted (only $x$ and $y$ left)',
        '(d) $L(x,y) = x + y$, from $h(0,0) = 0$ and $\\nabla h(0,0) = \\langle 1, 1\\rangle$',
      ],
    },

    // 10
    {
      id: 'try-implicit',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn: an implicit derivative. Mind the sign.',
      prompt: 'Find $\\dfrac{\\partial z}{\\partial x}$ for the surface $yz + x\\ln y = z^2$ (an expression in $x$, $y$, $z$).',
      answer: { type: 'expr', value: KEY10, vars: ['x', 'y', 'z'], domain: { y: [1.5, 3], z: [0, 0.5] } },
      hint: 'Write it as $F = yz + x\\ln y - z^2 = 0$; then $z_x = -F_x/F_z$.',
      solution: [
        'Move everything to one side: $F(x,y,z) = yz + x\\ln y - z^2 = 0$.',
        '$F_x = \\ln y$ and $F_z = y - 2z$.',
        '$$\\frac{\\partial z}{\\partial x} = -\\frac{F_x}{F_z} = -\\frac{\\ln y}{y - 2z}.$$ (Equivalently $\\frac{\\ln y}{2z - y}$.)',
      ],
    },

    // 11
    {
      id: 'cp-chain',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: where do you evaluate the outer derivative, and why does the order matter?',
      prompt: 'In $D(f\\circ g)(\\vec x) = Df(g(\\vec x))\\,Dg(\\vec x)$, why is $Df$ evaluated at $g(\\vec x)$, and why does the order of the product matter?',
      points: [
        "$f$'s input is $g$'s output, so $f$'s derivative is taken where $g$ lands, at $g(\\vec x)$.",
        'The composition does $g$ first, then $f$; the product is written right to left the same way: $Dg$ on the right.',
        'The sizes must match: $(p\\times m)(m\\times n)$ gives $p\\times n$.',
        'Swapping the order changes the size and the meaning (or isn\'t even defined).',
      ],
    },

    // 12
    {
      id: 'summary-chain',
      title: 'What you have now',
      scene(s) {
        const a = s.tex('\\begin{aligned}&D(f\\circ g)\\\\ &= Df(g)\\,Dg\\end{aligned}', { x: 175, y: 230, size: 32, visible: false });
        const p = s.plane({ x: 480, y: 240, width: 240, height: 240, range: [-1.5, 1.5, -1.5, 1.5], labels: false, visible: false });
        const map = p.contours(F1, G1_LEVELS, { ramp: false, color: C.muted, visible: false });
        const circ = p.parametric(r1, { t: [0, 2 * Math.PI], color: C.blue, arrows: 2, visible: false });
        const c = s.tex('z_x = -\\dfrac{F_x}{F_z}', { x: 785, y: 230, size: 36, visible: false });
        const caps = [
          ['a matrix product', 175],
          ['∇f · r′ along a path', 480],
          ['implicit derivatives', 785],
        ].map(([t, x]) => s.text(t, { x, y: 420, size: 30, visible: false }));
        const next = s.text('Next: slopes in any direction', { x: 480, y: 510, size: 32, color: C.muted, visible: false });
        return { a, p, map, circ, c, caps, next };
      },
      steps: [
        {
          say: 'The chain rule is a matrix product: the outer derivative, evaluated where the inner function lands, times the inner derivative.',
          do: async (s, o) => {
            await s.all(o.a.write(), o.caps[0].fadeIn());
          },
        },
        {
          say: 'Along a path, that is $\\nabla f\\cdot\\vec r\\,\'${grad f dot r prime}.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 600 }), o.caps[1].fadeIn());
            await s.all(o.map.draw(), o.circ.draw());
          },
        },
        {
          say: 'And implicit derivatives come from the same rule. Next: slopes in any direction, and what the gradient really means.',
          do: async (s, o) => {
            await s.all(o.c.write(), o.caps[2].fadeIn());
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
