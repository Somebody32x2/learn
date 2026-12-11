/**
 * Lecture 39 · Final review (Workbook ch. 1–5). Design: calc3/PLAN.md § 39.
 * Exam-style practice: every key is computed here with core/calc.js and must agree with the exact value it is
 * given as (the exact string is what "show answer" displays); a disagreement throws at import.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import {
  bisect, gradient, norm, scale, integrate, integrate2, integrate3, scalarLineIntegral, lineIntegral, flux, surfaceArea, partial, texNum,
} from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const TAU = 2 * Math.PI;
function assert(ok, what) {
  if (!ok) throw new Error(`review-final.js: ${what}`);
}
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
/** An exact answer string, checked against the computed value. */
function exact(text, computed) {
  assert(near(compile(text, [])(), computed), `${text} ≠ ${computed}`);
  return text;
}
/** A rational number as an expr string ('3/5'), denominators up to 12. */
function frac(x) {
  for (let d = 1; d <= 12; d++) if (near(x * d, Math.round(x * d), 1e-9)) return d === 1 ? String(Math.round(x)) : `${Math.round(x * d)}/${d}`;
  throw new Error(`frac: ${x}`);
}
const t = (x) => texNum(x);
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** rf-quadric: x² + y² − 2y − 6x − z + 12 = 0, completing the square. */
const Q = { x2: 1, y2: 1, x: -6, y: -2, z: -1, k: 12 };
const QV = [-Q.x / (2 * Q.x2), -Q.y / (2 * Q.y2)]; // (3, 1)
const QZ = (Q.k - Q.x2 * QV[0] ** 2 - Q.y2 * QV[1] ** 2) / -Q.z; // vertex height 2
const quad = (x, y, z) => Q.x2 * x * x + Q.y2 * y * y + Q.x * x + Q.y * y + Q.z * z + Q.k;
assert(near(quad(QV[0], QV[1], QZ), 0) && near(quad(QV[0] + 1, QV[1], QZ + 1), 0), 'quadric vertex');
const QVERT = [QV[0], QV[1], QZ];
/** Which rf-quadric statements hold: (a) paraboloid (z linear, x and y squared with one sign), (b) the vertex, (c) opens
 *  down, (d) slices above the vertex are circles, (e) hyperboloid. */
const Q_UP = -Q.z > 0 === Q.x2 > 0;
const Q_FLAGS = { a: Q.x2 * Q.y2 > 0, b: true, c: !Q_UP, d: Q.x2 === Q.y2, e: false };
const Q_TRUE = Object.keys(Q_FLAGS).filter((k) => Q_FLAGS[k]);

/** rf-plane-line. */
const LINE = (s) => [2 * s + 2, s + 2, s + 1];
const PLANE = { n: [1, 2, 4], d: 18 };
const onPlane = (s) => LINE(s).reduce((a, v, i) => a + PLANE.n[i] * v, 0) - PLANE.d;
const T_HIT = bisect(onPlane, -10, 10);
const HIT = LINE(T_HIT).map((v) => Math.round(v * 1e9) / 1e9);

/** rf-gradient. */
const FG = (x, y) => x * x + y * y;
const G_AT = [3, 4];
const G = gradient(FG, G_AT);
const G_RATE = norm(G);
const G_DIR = scale(1 / G_RATE, G);

/** rf-lagrange: max of xy on x²/8 + y²/2 = 1 (parametrize the ellipse, maximise). */
const LA = [Math.sqrt(8), Math.sqrt(2)];
const lagF = (s) => LA[0] * Math.cos(s) * LA[1] * Math.sin(s);
const L_ARG = bisect((s) => partial((u) => lagF(u), [s], 0), 0.1, 1.4);
const L_MAX = lagF(L_ARG);
const L_PT = [LA[0] * Math.cos(L_ARG), LA[1] * Math.sin(L_ARG)];

/** rf-polar. */
const POL = integrate2((th, r) => r * r * r, 0, TAU, 0, 2);
/** rf-spherical: ice-cream cone ρ ≤ 1, φ ≤ π/4. */
const SPHV = integrate3((th, ph, rho) => rho * rho * Math.sin(ph), 0, TAU, 0, Math.PI / 4, 0, 1);
/** rf-ds: ∫ (x + y) ds on the segment (1,0) → (0,1). */
const SEG = (s) => [1 - s, s, 0];
const DS = scalarLineIntegral((x, y) => x + y, SEG, 0, 1);
/** rf-conservative. */
const FC = (x, y) => [2 * x * y + 3, x * x + 4 * y];
const POT = (x, y) => x * x * y + 3 * x + 2 * y * y;
const PTS = [[0.3, -1.2], [1.7, 0.4], [-2, 2.5]];
assert(PTS.every(([x, y]) => near(partial((a, b) => FC(a, b)[0], [x, y], 1), partial((a, b) => FC(a, b)[1], [x, y], 0))), 'curl = 0');
assert(PTS.every(([x, y]) => gradient(POT, [x, y]).every((g, i) => near(g, FC(x, y)[i]))), 'potential');
const WORK = POT(1, 2) - POT(0, 0);
const F3 = (x, y) => [...FC(x, y), 0];
const W_STRAIGHT = lineIntegral(F3, (s) => [s, 2 * s, 0], 0, 1);
const W_BENT = lineIntegral(F3, (s) => [s, 2 * s * s, 0], 0, 1);
assert(near(W_STRAIGHT, WORK) && near(W_BENT, WORK), 'path independence');
/** rf-green: ∮ −y³ dx + x³ dy, unit circle ccw, both ways. */
const GREEN_LINE = lineIntegral((x, y) => [-(y ** 3), x ** 3, 0], (s) => [Math.cos(s), Math.sin(s), 0], 0, TAU);
const GREEN_AREA = integrate2((th, r) => 3 * r * r * r, 0, TAU, 0, 1);
assert(near(GREEN_LINE, GREEN_AREA), 'green');
/** rf-flux: ⟨x, y, z⟩ out of the cylinder side r = 2, 0 ≤ z ≤ 3. */
const CYL_R = 2, CYL_H = 3;
const FLUX = flux((x, y, z) => [x, y, z], (th, z) => [CYL_R * Math.cos(th), CYL_R * Math.sin(th), z], 0, TAU, 0, CYL_H);
const CYL_F = (x, y, z) => [x, y, z];
const FLUX_TOP = flux(CYL_F, (r, th) => [r * Math.cos(th), r * Math.sin(th), CYL_H], 0, CYL_R, 0, TAU);
const FLUX_BOT = -flux(CYL_F, (r, th) => [r * Math.cos(th), r * Math.sin(th), 0], 0, CYL_R, 0, TAU);
const SIDE_AREA = 2 * Math.PI * CYL_R * CYL_H;
const FN_SIDE = FLUX / SIDE_AREA; // F·n̂ on the side (constant)
/** rf-surface-area: z = x² + y² below z = 2. */
const AREA_TOP = 2;
const AREA = surfaceArea((r, th) => [r * Math.cos(th), r * Math.sin(th), r * r], 0, Math.sqrt(AREA_TOP), 0, TAU);
/** rf-written-stokes. */
const SF = (x, y, z) => [-y, x, x + y];
const SCURL = [1, -1, 2].map((_, i) => {
  const p = [0.4, -0.3, 1];
  const d = (j, k) => partial((...q) => SF(...q)[j], p, k);
  return [d(2, 1) - d(1, 2), d(0, 2) - d(2, 0), d(1, 0) - d(0, 1)][i];
});
const S_SURF = flux((...q) => SCURL, (r, th) => [r * Math.cos(th), r * Math.sin(th), 1], 0, 1, 0, TAU);
const S_LINE = lineIntegral(SF, (s) => [Math.cos(s), Math.sin(s), 1], 0, TAU);
assert(near(S_SURF, S_LINE), 'stokes');
/** rf-written-divergence: E = cylinder r ≤ 1, 0 ≤ z ≤ 3, F = ⟨x, y, z²⟩. */
const DF = (x, y, z) => [x, y, z * z];
const D_H = 3;
const D_VOL = integrate3((r, th, z) => (2 + 2 * z) * r, 0, 1, 0, TAU, 0, D_H);
const D_SIDE = flux(DF, (th, z) => [Math.cos(th), Math.sin(th), z], 0, TAU, 0, D_H);
const D_TOP = flux(DF, (r, th) => [r * Math.cos(th), r * Math.sin(th), D_H], 0, 1, 0, TAU);
const D_BOT = -flux(DF, (r, th) => [r * Math.cos(th), r * Math.sin(th), 0], 0, 1, 0, TAU);
assert(near(D_SIDE + D_TOP + D_BOT, D_VOL), 'divergence');

const KEYS = {
  polar: exact('8pi', POL),
  sph: exact('pi(2 - sqrt(2))/3', SPHV),
  ds: exact('sqrt(2)', DS),
  green: exact('3pi/2', GREEN_LINE),
  flux: exact('24pi', FLUX),
  fluxTop: exact('12pi', FLUX_TOP),
  fluxBot: exact('0', FLUX_BOT),
  area: exact('13pi/3', AREA),
  stokes: exact('2pi', S_LINE),
  div: exact('15pi', D_VOL),
  lagrange: exact('2', L_MAX),
};

// ---------------------------------------------------------------- shared scene builders

const CH_X = [110, 295, 480, 665, 850];
const CH_NAMES = ['Space', 'Curves', 'Derivatives', 'Integrals', 'Fields'];

/** The five chapter thumbnails (beat 1; ghosted in the summary). */
function chapterThumbs(s, { y = 250, visible = false } = {}) {
  const size = 140;
  const sp = (x, range, o = {}) => s.space3d({ x, y, size, range, axes: false, ticks: 0, visible, interactive: false, ...o });
  const a = sp(CH_X[0], [[-1.6, 1.6], [-1.6, 1.6], [0, 2.6]]);
  const bowl = a.surface((x, y2) => x * x + y2 * y2, { domain: { disk: 1.5 }, color: C.blue, opacity: 0.8, res: 16, mesh: 4, visible });
  const b = sp(CH_X[1], [[-1.4, 1.4], [-1.4, 1.4], [0, 3]]);
  const helix = b.curve((u) => [Math.cos(u), Math.sin(u), u / 4.4], { t: [0, 4 * Math.PI], color: C.blue, visible });
  const c = sp(CH_X[2], [[-1.6, 1.6], [-1.6, 1.6], [-0.5, 2.5]]);
  const hill = c.surface((x, y2) => 2 - 0.5 * (x * x + y2 * y2), { domain: [-1.4, 1.4, -1.4, 1.4], color: C.blue, opacity: 0.75, res: 16, mesh: 4, visible });
  const tp = c.tangentPlane(hill, [0.6, 0.4], { extent: 0.7, visible });
  const d = sp(CH_X[3], [[-0.3, 2.3], [-0.3, 2.3], [0, 2.6]]);
  const cols = d.columns((x, y2) => 1.6 - 0.25 * (x * x + y2), { domain: [0, 2, 0, 2], n: 4, color: C.teal, visible });
  const p = s.plane({ x: CH_X[4], y, width: 140, range: [-2, 2, -2, 2], labels: false, axes: true, visible });
  const vf = p.vectorField((x, y2) => [-y2, x], { step: 1, maxLen: 0.8, visible });
  const names = CH_NAMES.map((nm, i) => s.text(nm, { x: CH_X[i], y: y + 105, size: 30, visible, color: C.muted }));
  return { spaces: [a, b, c, d], objs: [bowl, helix, [hill, tp], cols, vf], p, names };
}

/** A decision box sized to its question (beat 1 flowchart): left edge `x` (or centre, with `center`), centre height `y`. */
function decision(s, text, x, y, { center = false } = {}) {
  const pad = 18;
  const label = s.text(text, { x, y, size: 30, anchor: [0, 0.5], visible: false });
  const w = label.box().w + 2 * pad;
  const left = center ? x - w / 2 : x;
  label.set({ x: left + pad });
  const rect = s.rect(left, y - 30, w, 60, { radius: 12, color: C.muted, width: 2.5, visible: false });
  return { label, rect, x: left, w, cx: left + w / 2, r: left + w, y, show: () => s.all(rect.draw({ duration: 500 }), label.fadeIn({ delay: 200 })) };
}

/** Draw one flowchart row of beat 1 (curve or surface): the branch, each question with its "yes" tool, then "parametrize". */
async function drawRow(s, c) {
  if (c.branch.leg) await c.branch.leg.draw({ duration: 250 });
  await s.all(c.branch.arrow.draw({ duration: 400 }), c.branch.tag.fadeIn());
  for (const st of c.steps) {
    await st.box.show();
    await s.all(st.yes.draw({ duration: 300 }), st.yesTag.fadeIn(), st.out.write({ delay: 150, duration: 500 }));
    await s.all(st.no.draw({ duration: 300 }), st.noTag.fadeIn());
  }
  await c.last.write({ duration: 500 });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'review-final',
  title: 'Final review',
  goals: [
    'Practise the whole course in the exam format: select-all multiple choice and two written problems',
    'Decide which tool computes a line, surface or flux integral: potential, Green, Stokes, divergence, or a parametrization',
    'Write a full Stokes and a full divergence-theorem verification',
  ],
  beats: [
    // 1
    {
      id: 'final-map',
      title: 'The whole course',
      scene(s) {
        const th = chapterThumbs(s);
        const arrow = (x1, y1, x2, y2) => s.arrow(x1, y1, x2, y2, { color: C.muted, width: 3, visible: false });
        const tag = (tx, x, y) => s.text(tx, { x, y, size: 30, color: C.muted, visible: false });
        const out = (tx, x, y, { color = C.green, anchor = [0.5, 0.5] } = {}) => s.tex(tx, { x, y, size: 30, anchor, color, visible: false });
        // root and kind boxes on a left spine; each branch is one row read left to right: "no" moves right to the
        // next question, "yes" drops to the tool under the box, and the row ends in "parametrize".
        const Y = { root: 60, kind: 160, curve: 270, surf: 445 }, DROP = 92, GAP = 60, SPINE = 200;
        const rootBox = decision(s, 'scalar f or field F?', SPINE, Y.root, { center: true });
        const root = {
          box: rootBox,
          arrow: arrow(rootBox.r + 8, Y.root, rootBox.r + 98, Y.root),
          tag: tag('scalar', rootBox.r + 53, Y.root + 26),
          out: out('\\int_C f\\,ds,\\ \\ \\iint_S f\\,dS', rootBox.r + 110, Y.root + 12, { color: C.ink, anchor: [0, 0.5] }),
        };
        const kindBox = decision(s, 'curve or surface?', SPINE, Y.kind, { center: true });
        const kind = { down: arrow(SPINE, Y.root + 32, SPINE, Y.kind - 32), tag: tag('field', SPINE + 42, (Y.root + Y.kind) / 2), box: kindBox };
        const textW = (q) => {
          const m = s.text(q, { size: 30, visible: false });
          const w = m.box().w;
          m.remove();
          return w;
        };
        const row = (y, qs, outs) => {
          const last = out('\\text{parametrize}', 0, y, { anchor: [0, 0.5] });
          // start at x = 300, pulled left if the measured row would run past x = 905
          const width = qs.reduce((a, q) => a + textW(q) + 36 + GAP, 0) + last.box().w;
          const x0 = Math.min(300, 905 - width);
          const boxes = [];
          let x = x0;
          for (const q of qs) {
            const b = decision(s, q, x, y);
            boxes.push(b);
            x = b.r + GAP;
          }
          last.set({ x });
          const steps = boxes.map((b, i) => {
            const next = i + 1 < boxes.length ? boxes[i + 1].x : x;
            return {
              box: b,
              yes: arrow(b.cx, y + 30, b.cx, y + DROP - 24),
              yesTag: tag('yes', b.cx + 30, y + (30 + DROP - 24) / 2),
              out: out(outs[i], b.cx, y + DROP),
              no: arrow(b.r + 8, y, next - 8, y),
              noTag: tag('no', (b.r + next) / 2, y - 24),
            };
          });
          return { steps, last, x0 };
        };
        const curveRow = row(Y.curve, ['conservative?', 'closed?'], ['f(B) - f(A)', '\\text{Green, Stokes}']);
        const surfRow = row(Y.surf, ['closed?', 'F a curl?'], ['\\text{divergence}', '\\text{Stokes}']);
        const curve = {
          ...curveRow,
          branch: { arrow: arrow(SPINE + 40, Y.kind + 32, curveRow.x0 - 6, Y.curve - 8), tag: tag('curve', SPINE + 110, Y.kind + 52) },
        };
        const surf = {
          ...surfRow,
          branch: {
            leg: s.line(SPINE - 40, Y.kind + 32, SPINE - 40, Y.surf, { color: C.muted, width: 3, visible: false }),
            arrow: arrow(SPINE - 40, Y.surf, surfRow.x0 - 8, Y.surf),
            tag: tag('surface', SPINE - 100, (Y.kind + Y.surf) / 2),
          },
        };
        // reminder for the curve row's f(B) − f(A): here f is a potential of F, not the scalar f of the top box
        const potNote = s.tex('f(B) - f(A):\\ \\ \\nabla f = \\vec F', { x: 380, y: 168, size: 28, color: C.muted, anchor: [0, 0.5], visible: false });
        return { th, root, kind, curve, surf, potNote };
      },
      steps: [
        {
          say: 'Five chapters: the geometry of space, curves and surfaces, derivatives, integrals, and vector fields. Everything on the final comes from these five pictures.',
          do: (s, o) =>
            s.stagger(
              [0, 1, 2, 3, 4].map((i) => () =>
                s.all(
                  i < 4 ? o.th.spaces[i].draw({ duration: 600 }) : s.all(o.th.p.fadeIn({ shift: [0, 0] }), o.th.p.draw()),
                  [o.th.objs[i]].flat().map((m) => (m.grow ?? m.draw).call(m, { duration: 900, delay: 300 })),
                  o.th.names[i].fadeIn({ delay: 300 }),
                ),
              ),
              900,
            ),
        },
        {
          say: 'For chapter five, one flowchart decides almost everything. A scalar function you just parametrize. For a field, ask next: along a curve, or through a surface?',
          do: async (s, o) => {
            await s.all(...o.th.spaces.map((m) => m.fadeOut()), o.th.p.fadeOut(), ...o.th.names.map((m) => m.fadeOut()));
            await o.root.box.show();
            await s.all(o.root.arrow.draw({ duration: 400 }), o.root.tag.fadeIn(), o.root.out.write({ delay: 200, duration: 700 }));
            await s.all(o.kind.down.draw({ duration: 350 }), o.kind.tag.fadeIn());
            await o.kind.box.show();
          },
        },
        {
          say: 'Along a curve: if the field is conservative, subtract the potential at the two ends; if the curve is closed, use Green or Stokes. Otherwise, parametrize.',
          do: async (s, o) => {
            await drawRow(s, o.curve);
            await o.potNote.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Through a surface: if it is closed, use the divergence theorem; if the field is a curl, use Stokes. Every answer no? Parametrize.',
          do: (s, o) => drawRow(s, o.surf),
          hold: 3000,
        },
      ],
    },

    // 2
    {
      id: 'rf-quadric',
      kind: 'try',
      title: 'Chapter 1: select ALL true',
      say: 'Start with chapter one. Select every true statement about this surface.',
      prompt: 'For the surface $x^2 + y^2 - 2y - 6x - z + 12 = 0$, select ALL true statements.',
      answer: { type: 'multi', value: Q_TRUE },
      choices: [
        { id: 'a', label: 'It is an elliptic paraboloid', why: '$z$ appears to the first power and $x$, $y$ are squared with the same sign: a paraboloid.' },
        { id: 'b', label: `Its vertex is $(${QVERT.map(t).join(', ')})$`, why: `Completing the squares gives $(x - ${t(QV[0])})^2 + (y - ${t(QV[1])})^2 = z - ${t(QZ)}$.` },
        { id: 'c', label: 'It opens downward', why: `The squares are $\\ge 0$, so $z \\ge ${t(QZ)}$: it opens **upward**.` },
        { id: 'd', label: `Every slice $z = c$ with $c > ${t(QZ)}$ is a circle`, why: `$(x - ${t(QV[0])})^2 + (y - ${t(QV[1])})^2 = c - ${t(QZ)}$: equal coefficients, so circles.` },
        { id: 'e', label: 'It is a hyperboloid', why: '$z$ appears to the first power; hyperboloids have $z^2$.' },
      ],
      hint: 'Complete the square in $x$ and in $y$; then read off the vertex, the direction, and the horizontal slices.',
      solution: [
        `Group the $x$ terms and the $y$ terms, and move the rest across: $(x^2 - 6x) + (y^2 - 2y) = z - 12$.`,
        `Complete each square by adding $${t(QV[0] ** 2)}$ and $${t(QV[1] ** 2)}$ to both sides: $(x^2 - 6x + ${t(QV[0] ** 2)}) + (y^2 - 2y + ${t(QV[1] ** 2)}) = z - 12 + ${t(QV[0] ** 2)} + ${t(QV[1] ** 2)}$, so $(x - ${t(QV[0])})^2 + (y - ${t(QV[1])})^2 = z - ${t(QZ)}$.`,
        `Squares in $x$ and $y$, first power in $z$: an elliptic (here circular) paraboloid with vertex $(${QVERT.map(t).join(', ')})$, opening upward because $z - ${t(QZ)} \\ge 0$.`,
        `Slices $z = c > ${t(QZ)}$ are circles of radius $\\sqrt{c - ${t(QZ)}}$. True: ${Q_TRUE.map((k) => `(${k})`).join(', ')}.`,
      ],
    },

    // 3
    {
      id: 'rf-plane-line',
      kind: 'try',
      title: 'Chapter 1: line meets plane',
      say: 'Where does the line hit the plane?',
      prompt: 'Where does the line $\\vec r(t) = \\langle 2t + 2,\\ t + 2,\\ t + 1\\rangle$ meet the plane $x + 2y + 4z = 18$? Enter the point.',
      answer: { type: 'point', value: HIT.map(String) },
      hint: 'Substitute the components of $\\vec r(t)$ into the plane and solve for $t$.',
      solution: [
        'Substitute $x = 2t + 2$, $y = t + 2$, $z = t + 1$ into the plane: $(2t + 2) + 2(t + 2) + 4(t + 1) = 18$.',
        `Expand: $2t + 2 + 2t + 4 + 4t + 4 = 8t + 10 = 18$, so $8t = 8$ and $t = ${t(T_HIT)}$.`,
        `$\\vec r(${t(T_HIT)}) = (${HIT.map(t).join(', ')})$. Check: $${HIT.map((v, i) => `${PLANE.n[i] === 1 ? '' : PLANE.n[i] + '\\cdot '}${t(v)}`).join(' + ')} = ${PLANE.d}$.`,
      ],
    },

    // 4
    {
      id: 'rf-gradient',
      kind: 'try',
      title: 'Chapter 3: fastest increase',
      say: 'Which way does f increase fastest, and how fast?',
      prompt: `For $f(x,y) = x^2 + y^2$ at $(${G_AT.join(', ')})$, find the unit direction of fastest increase and the rate. Enter $\\langle u_1, u_2, \\text{rate}\\rangle$.`,
      answer: { type: 'vector', value: [...G_DIR.map(frac), frac(G_RATE)] },
      hint: 'Fastest increase is along $\\nabla f$; the rate is $|\\nabla f|$.',
      solution: [
        `$\\nabla f = \\langle f_x, f_y\\rangle = \\langle 2x, 2y\\rangle$, so $\\nabla f(${G_AT.join(', ')}) = \\langle ${G.map(t).join(', ')}\\rangle$.`,
        `The maximum rate is $|\\nabla f(${G_AT.join(', ')})| = \\sqrt{${G.map((v) => `${t(v)}^2`).join(' + ')}} = \\sqrt{${t(G_RATE ** 2)}} = ${t(G_RATE)}$.`,
        `The unit direction is $\\dfrac{\\nabla f}{|\\nabla f|} = \\dfrac{1}{${t(G_RATE)}}\\langle ${G.map(t).join(', ')}\\rangle = \\langle ${G_DIR.map(t).join(', ')}\\rangle$.`,
        `Answer: $\\langle ${[...G_DIR, G_RATE].map(t).join(', ')}\\rangle$.`,
      ],
    },

    // 5
    {
      id: 'rf-lagrange',
      kind: 'try',
      title: 'Chapter 3: a constrained maximum',
      say: 'Maximize $xy${x y} on the ellipse. Which tool handles a constraint?',
      prompt: 'Find the maximum of $f(x,y) = xy$ on the ellipse $\\dfrac{x^2}{8} + \\dfrac{y^2}{2} = 1$.',
      answer: { type: 'number', value: KEYS.lagrange },
      hint: '$\\nabla f = \\lambda\\nabla g$: $y = \\lambda x/4$ and $x = \\lambda y$. Combine to compare $x^2$ and $y^2$.',
      solution: [
        'Constraint $g(x,y) = \\frac{x^2}{8} + \\frac{y^2}{2} = 1$: $\\nabla f = \\langle y, x\\rangle$ and $\\nabla g = \\langle \\frac{x}{4},\\ y\\rangle$.',
        '$\\nabla f = \\lambda\\nabla g$ gives $y = \\frac{\\lambda x}{4}$ and $x = \\lambda y$. Multiply the first by $y$ and the second by $x$ (no dividing): $y^2 = \\frac{\\lambda xy}{4}$ and $x^2 = \\lambda xy$, so $x^2 = 4y^2$.',
        'On the ellipse: $\\frac{4y^2}{8} + \\frac{y^2}{2} = y^2 = 1$, so $y = \\pm 1$ and $x = \\pm 2$: four points.',
        `Compare: $f(2, 1) = f(-2, -1) = 2$ and $f(2, -1) = f(-2, 1) = -2$. The maximum is $f(${L_PT.map(t).join(', ')}) = ${t(L_MAX)}$.`,
      ],
    },

    // 6
    {
      id: 'rf-polar',
      kind: 'try',
      title: 'Chapter 4: an integral over a disk',
      say: 'A double integral over a disk. Which coordinates make it easy?',
      prompt: 'Compute $\\displaystyle\\iint_{x^2 + y^2 \\le 4} (x^2 + y^2)\\,dA$.',
      answer: { type: 'number', value: KEYS.polar },
      hint: 'Polar: $x^2 + y^2 = r^2$ and $dA = r\\,dr\\,d\\theta$.',
      solution: [
        'The disk $x^2 + y^2 \\le 4$ is $0 \\le r \\le 2$, $0 \\le \\theta \\le 2\\pi$; the integrand is $x^2 + y^2 = r^2$ and $dA = r\\,dr\\,d\\theta$:',
        '$$\\iint_D (x^2 + y^2)\\,dA = \\int_0^{2\\pi}\\!\\int_0^2 r^2 \\cdot r\\,dr\\,d\\theta.$$',
        `Inner: $\\int_0^2 r^3\\,dr = \\left[\\frac{r^4}{4}\\right]_0^2 = 4$. Outer: $\\int_0^{2\\pi} 4\\,d\\theta = ${t(POL)}$. (Forgetting the $r$ in $dA$ gives $\\frac{16\\pi}{3}$.)`,
      ],
    },

    // 7
    {
      id: 'rf-spherical',
      kind: 'try',
      title: 'Chapter 4: an ice cream cone',
      say: 'An ice cream cone: a cone capped by a sphere. Which coordinates describe both surfaces simply?',
      prompt: 'Find the volume above the cone $z = \\sqrt{x^2 + y^2}$ and inside the sphere $x^2 + y^2 + z^2 = 1$.',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 500, range: [[-1.1, 1.1], [-1.1, 1.1], [0, 1.1]], ticks: 0.5 });
        sp.parametric(P.coneAngle({ phi: Math.PI / 4, rho: 1 }), { color: C.blue, opacity: 0.6 });
        sp.parametric(P.sphere({ r: 1, phi: [0, Math.PI / 4] }), { color: C.teal, opacity: 0.6 });
      },
      answer: { type: 'number', value: KEYS.sph },
      hint: 'The cone is $\\varphi = \\pi/4$, the sphere $\\rho = 1$; $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$.',
      solution: [
        'The cone $z = \\sqrt{x^2 + y^2}$ is $\\rho\\cos\\varphi = \\rho\\sin\\varphi$, so $\\varphi = \\frac{\\pi}{4}$; the sphere is $\\rho = 1$. The solid: $0 \\le \\rho \\le 1$, $0 \\le \\varphi \\le \\frac{\\pi}{4}$, $0 \\le \\theta \\le 2\\pi$.',
        '$$V = \\int_0^{2\\pi}\\!\\int_0^{\\pi/4}\\!\\int_0^1 \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta.$$',
        'Inner: $\\int_0^1 \\rho^2\\,d\\rho = \\frac13$. Middle: $\\int_0^{\\pi/4} \\frac13\\sin\\varphi\\,d\\varphi = \\frac13\\left[-\\cos\\varphi\\right]_0^{\\pi/4} = \\frac13\\left(1 - \\frac{\\sqrt2}{2}\\right)$.',
        `Outer: $V = 2\\pi\\cdot\\frac13\\left(1 - \\frac{\\sqrt2}{2}\\right) = \\dfrac{\\pi(2 - \\sqrt2)}{3} \\approx ${SPHV.toFixed(4)}$.`,
      ],
    },

    // 8
    {
      id: 'final-vector',
      title: 'Chapter five, quickly',
      scene(s) {
        // 2 × 2: row 1 = line integrals (any path, conservative), row 2 = closed boundaries (curve, surface);
        // each picture has its formula and note to its right.
        const COL = [128, 570], ROW = [165, 425], W = 170;
        const X = [COL[0], COL[1], COL[0], COL[1]], Yc = [ROW[0], ROW[0], ROW[1], ROW[1]];
        const Y = ROW[0];
        const phi = (x, y) => 0.5 * x * x + 0.4 * y * y + 0.3 * x * y;
        const F2 = (x, y) => [x + 0.3 * y, 0.8 * y + 0.3 * x];
        const pa = s.plane({ x: X[0], y: Y, width: W, range: [-2, 2, -2, 2], labels: false, visible: false });
        const field = pa.vectorField(F2, { step: 1, maxLen: 0.7, colorBy: null, color: C.muted, visible: false });
        const walk = pa.walker(F2, (u) => [-1.4 + 2.8 * u, 1.6 * Math.sin(Math.PI * u) - 1.2], { plot: false, readout: false, Fscale: 0.35, tlen: 0.7, fLabel: '', tLabel: '', visible: false });
        const pb = s.plane({ x: X[1], y: Y, width: W, range: [-2, 2, -2, 2], labels: false, visible: false });
        const cont = pb.contours(phi, [0.25, 0.75, 1.5, 2.5], { visible: false });
        const A = pb.point([-1.4, -0.9], { color: C.blue, visible: false });
        const B = pb.point([1.4, -0.9], { color: C.green, visible: false });
        const AB = [['A', -1.4, C.blue], ['B', 1.4, C.green]].map(([n, x, color]) => pb.label([x, -0.9], n, { color, size: 30, anchor: 'below', visible: false }));
        const sc = s.space3d({ x: X[2], y: ROW[1] - 10, size: W - 10, range: [[-1.2, 1.2], [-1.2, 1.2], [0, 1.6]], names: null, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const dome = sc.surface((x, y) => 1 - x * x - y * y, { domain: { disk: 1 }, color: C.blue, opacity: 0.6, res: 20, mesh: 4, visible: false });
        const curl = dome.flux(() => SCURL, { n: 3, scale: 0.18, visible: false });
        const rim = sc.curve((u) => [Math.cos(u), Math.sin(u), 0], { t: [0, TAU], color: C.red, arrows: 3, visible: false });
        const sd = s.space3d({ x: X[3], y: ROW[1] - 10, size: W - 10, range: 1.5, names: null, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const ball = sd.parametric(P.sphere({ r: 1 }), { color: C.blue, opacity: 0.55, res: [24, 14], mesh: [8, 4], visible: false });
        const out = ball.flux((x, y, z) => [x, y, z], { n: [6, 4], scale: 0.45, visible: false });
        const caps = [
          ['\\int_C \\vec F\\cdot d\\vec r', C.ink],
          ['f(B) - f(A)', C.green],
          ['\\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S', C.green],
          ['\\iiint_E \\operatorname{div}\\vec F\\,dV', C.green],
        ].map(([tx, color], i) => s.tex(tx, { x: X[i] + W / 2 + 22, y: Yc[i] - 20, size: 30, color, anchor: [0, 0.5], visible: false }));
        const notes = ['a path', 'conservative', 'closed curve', 'closed surface'].map((tx, i) => s.text(tx, { x: X[i] + W / 2 + 22, y: Yc[i] + 42, size: 30, color: C.muted, anchor: [0, 0.5], visible: false }));
        // reminder: the f in f(B) − f(A) is a potential of the field
        const potNote = s.tex('\\vec F = \\nabla f', { x: X[1] + W / 2 + 22, y: Y + 84, size: 28, color: C.muted, anchor: [0, 0.5], visible: false });
        return { pa, field, walk, pb, cont, A, B, AB, sc, dome, curl, rim, sd, ball, out, caps, notes, potNote };
      },
      steps: [
        {
          say: 'Line integrals of a field: first ask whether it is conservative. If it is, skip the path and subtract the potential at the two ends.',
          do: async (s, o) => {
            await s.all(o.pa.fadeIn({ shift: [0, 0] }), o.pa.draw(), o.field.draw({ delay: 300 }), o.caps[0].write(), o.notes[0].fadeIn());
            await o.walk.draw();
            await o.walk.go(1, { duration: 2000 });
            await s.all(o.pb.fadeIn({ shift: [0, 0] }), o.pb.draw(), o.cont.draw({ delay: 300 }), o.notes[1].fadeIn(), o.potNote.fadeIn({ delay: 300 }));
            await s.all(o.A.draw(), o.B.draw({ delay: 200 }), ...o.AB.map((m) => m.fadeIn({ delay: 300 })), o.caps[1].write({ delay: 300 }));
          },
          hold: 2500,
        },
        {
          say: 'A closed curve: in the plane use Green. In space, Stokes turns the circulation into the flux of the curl through any surface the curve bounds.',
          do: async (s, o) => {
            await s.all(o.sc.draw(), o.notes[2].fadeIn());
            await s.all(o.rim.draw({ duration: 1000 }), o.dome.grow({ delay: 400 }));
            await s.all(o.curl.draw(), o.caps[2].write());
          },
        },
        {
          say: 'A closed surface: the divergence theorem trades the flux for the triple integral of the divergence inside.',
          do: async (s, o) => {
            await s.all(o.sd.draw(), o.ball.grow({ along: 'v' }), o.notes[3].fadeIn());
            await s.all(o.out.draw(), o.caps[3].write());
            await s.all(o.sc.orbit(45, 4000), o.sd.orbit(45, 4000));
          },
        },
      ],
    },

    // 9
    {
      id: 'rf-ds',
      kind: 'try',
      title: 'Chapter 2: a scalar line integral',
      say: 'A scalar line integral along a segment.',
      prompt: 'Compute $\\displaystyle\\int_C (x + y)\\,ds$ along the segment from $(1, 0)$ to $(0, 1)$.',
      answer: { type: 'number', value: KEYS.ds },
      hint: 'On the segment $x + y = 1$, and its length is $\\sqrt2$.',
      solution: [
        'Parametrize: $\\vec r(t) = \\langle 1 - t, t\\rangle$, $0 \\le t \\le 1$, so $\\vec r\\,\'(t) = \\langle -1, 1\\rangle$ and $|\\vec r\\,\'(t)| = \\sqrt{(-1)^2 + 1^2} = \\sqrt2$.',
        'With $f(x, y) = x + y$: along the segment $f(\\vec r(t)) = (1 - t) + t = 1$.',
        `$$\\int_C (x + y)\\,ds = \\int_0^1 f(\\vec r(t))\\,|\\vec r\\,'(t)|\\,dt = \\int_0^1 1 \\cdot \\sqrt2\\,dt = ${t(DS)}.$$`,
        "(Dropping $ds$'s $\\sqrt2$ gives $1$, a classic slip.)",
      ],
    },

    // 10
    {
      id: 'rf-conservative',
      kind: 'try',
      title: 'Chapter 5: select ALL true',
      say: 'Select all that are true.',
      prompt: 'For $\\vec F = \\langle 2xy + 3,\\ x^2 + 4y\\rangle$, select ALL true statements.',
      answer: { type: 'multi', value: ['a', 'b', 'd'] },
      choices: [
        { id: 'a', label: '$\\vec F$ is conservative', why: '$\\partial_y(2xy + 3) = 2x = \\partial_x(x^2 + 4y)$ on all of $\\mathbb{R}^2$.' },
        { id: 'b', label: '$\\oint_C \\vec F\\cdot d\\vec r = 0$ for every closed curve $C$', why: 'True for any conservative field: start and end agree.' },
        { id: 'c', label: 'The work from $(0,0)$ to $(1,2)$ depends on the path', why: `Path independent: it is $f(1,2) - f(0,0) = ${t(WORK)}$ along every path.` },
        { id: 'd', label: 'A potential is $f = x^2y + 3x + 2y^2$', why: '$f_x = 2xy + 3$ and $f_y = x^2 + 4y$.' },
      ],
      hint: 'Test $P_y = Q_x$, then integrate $P$ in $x$ to find a potential.',
      solution: [
        '$P_y = 2x = Q_x$ on the whole plane (simply connected), so $\\vec F$ is conservative: (a) and (b).',
        '$\\int (2xy + 3)\\,dx = x^2y + 3x + g(y)$; matching $f_y = x^2 + g\'(y) = x^2 + 4y$ gives $g = 2y^2$: (d).',
        `So the work from $(0,0)$ to $(1,2)$ is $f(1,2) - f(0,0) = (1^2\\cdot 2 + 3\\cdot 1 + 2\\cdot 2^2) - 0 = ${t(WORK)}$ on every path, and (c) is false. (Straight line and parabola both give ${t(W_STRAIGHT)}.)`,
      ],
    },

    // 11
    {
      id: 'rf-green',
      kind: 'try',
      title: 'Chapter 5: a circulation',
      say: 'A circulation around the unit circle.',
      prompt: 'Compute $\\displaystyle\\oint_C -y^3\\,dx + x^3\\,dy$ around the unit circle, counterclockwise.',
      answer: { type: 'number', value: KEYS.green },
      hint: 'Green: $\\oint P\\,dx + Q\\,dy = \\iint (Q_x - P_y)\\,dA$, then polar.',
      solution: [
        '$P = -y^3$ and $Q = x^3$: $Q_x = 3x^2$ and $P_y = -3y^2$, so $Q_x - P_y = 3x^2 + 3y^2 = 3r^2$.',
        'Green (the unit disk $D$ is on the left of the counterclockwise circle), then polar, $dA = r\\,dr\\,d\\theta$:',
        '$$\\oint_C -y^3\\,dx + x^3\\,dy = \\iint_D 3r^2\\,dA = \\int_0^{2\\pi}\\!\\int_0^1 3r^2\\cdot r\\,dr\\,d\\theta.$$',
        `Inner: $\\int_0^1 3r^3\\,dr = \\left[\\frac{3r^4}{4}\\right]_0^1 = \\frac34$. Outer: $\\int_0^{2\\pi} \\frac34\\,d\\theta = ${t(GREEN_AREA)}$. Parametrizing the circle directly gives the same.`,
      ],
    },

    // 12
    {
      id: 'rf-flux',
      kind: 'try',
      title: 'Chapter 5: select ALL true',
      say: 'Flux through the side of a cylinder. Select every true statement.',
      prompt: `Let $S$ be the side of the cylinder $x^2 + y^2 = ${CYL_R * CYL_R}$ for $0 \\le z \\le ${CYL_H}$ (no top or bottom), oriented outward, and $\\vec F = \\langle x, y, z\\rangle$. Select ALL true statements.`,
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 500, range: [[-2.4, 2.4], [-2.4, 2.4], [0, 3.2]], ticks: 0 });
        const S = sp.parametric(P.cylinder({ r: CYL_R, h: [0, CYL_H] }), { color: C.blue, opacity: 0.5, mesh: [12, 3] });
        S.normals({ n: [8, 3], length: 0.6, color: C.purple });
      },
      answer: { type: 'multi', value: ['a', 'b', ...(near(FLUX_TOP, 0) ? ['c'] : []), ...(near(FLUX_BOT, 0) ? ['d'] : []), ...(near(FN_SIDE, 1) ? ['e'] : [])] },
      choices: [
        { id: 'a', label: `$\\vec F\\cdot\\hat n = ${t(FN_SIDE)}$ everywhere on $S$`, why: `$\\hat n = \\langle x, y, 0\\rangle/${CYL_R}$, so $\\vec F\\cdot\\hat n = (x^2 + y^2)/${CYL_R} = ${t(FN_SIDE)}$.` },
        { id: 'b', label: `The outward flux through $S$ is $${t(FLUX)}$`, why: `A constant ${t(FN_SIDE)} times the area $2\\pi\\cdot${CYL_R}\\cdot${CYL_H} = ${t(SIDE_AREA)}$.` },
        { id: 'c', label: `Adding the top disk $z = ${CYL_H}$ leaves the total flux unchanged`, why: `On the top $\\vec F\\cdot\\hat k = z = ${CYL_H}$ over area $${t(Math.PI * CYL_R * CYL_R)}$: it adds $${t(FLUX_TOP)}$.` },
        { id: 'd', label: 'Adding the bottom disk $z = 0$ leaves the total flux unchanged', why: 'On the bottom $\\vec F\\cdot(-\\hat k) = -z = 0$.' },
        { id: 'e', label: `The flux equals the area of $S$, $${t(SIDE_AREA)}$`, why: `Only if $\\vec F\\cdot\\hat n = 1$; here it is ${t(FN_SIDE)}.` },
      ],
      hint: 'On the side, the outward unit normal is $\\langle x, y, 0\\rangle/2$, so $\\vec F\\cdot\\hat n$ is constant. On a top or bottom disk, $\\hat n = \\pm\\hat k$.',
      solution: [
        `On the side the outward unit normal is $\\hat n = \\frac{\\langle x, y, 0\\rangle}{${CYL_R}}$, so $\\vec F\\cdot\\hat n = \\frac{x^2 + y^2}{${CYL_R}} = \\frac{${CYL_R * CYL_R}}{${CYL_R}} = ${t(FN_SIDE)}$ everywhere on $S$: (a).`,
        `Flux $= \\iint_S \\vec F\\cdot\\hat n\\,dS = ${t(FN_SIDE)}\\cdot\\text{area}(S) = ${t(FN_SIDE)}\\cdot(2\\pi\\cdot${CYL_R}\\cdot${CYL_H}) = ${t(FN_SIDE)}\\cdot ${t(SIDE_AREA)} = ${t(FLUX)}$: (b), and (e) is false.`,
        `Top disk ($\\hat n = \\hat k$): $\\vec F\\cdot\\hat k = z = ${CYL_H}$ over area $\\pi\\cdot ${CYL_R}^2 = ${t(Math.PI * CYL_R * CYL_R)}$, flux $${t(FLUX_TOP)}$, so (c) is false. Bottom ($\\hat n = -\\hat k$): $\\vec F\\cdot(-\\hat k) = -z = 0$, flux $0$: (d).`,
        `Check with the divergence theorem on the closed can: $\\operatorname{div}\\vec F = 1 + 1 + 1 = 3$, so the total is $3\\cdot\\text{volume} = 3\\cdot${t(Math.PI * CYL_R * CYL_R * CYL_H)} = ${t(FLUX + FLUX_TOP + FLUX_BOT)} = ${t(FLUX)} + ${t(FLUX_TOP)} + 0$.`,
      ],
    },

    // 13
    {
      id: 'rf-surface-area',
      kind: 'try',
      title: 'Chapter 4: surface area',
      say: 'The area of a piece of a paraboloid.',
      prompt: `Find the area of the part of $z = x^2 + y^2$ below $z = ${AREA_TOP}$.`,
      figure(s) {
        const sp = s.space3d({ x: 480, y: 330, size: 500, range: [[-1.6, 1.6], [-1.6, 1.6], [0, 2.3]], ticks: 0 });
        sp.surface((x, y) => x * x + y * y, { domain: { disk: Math.sqrt(AREA_TOP) }, color: C.blue, opacity: 0.7, mesh: 8 });
      },
      answer: { type: 'number', value: KEYS.area },
      hint: 'Parametrize $\\Phi(r, \\theta) = \\langle r\\cos\\theta, r\\sin\\theta, r^2\\rangle$: $dS = |\\Phi_r \\times \\Phi_\\theta|\\,dr\\,d\\theta = \\sqrt{1 + 4r^2}\\,r\\,dr\\,d\\theta$ (for a graph, $\\sqrt{1 + f_x^2 + f_y^2}\\,dA$), over $r \\le \\sqrt2$.',
      solution: [
        `$\\Phi(r, \\theta) = \\langle r\\cos\\theta, r\\sin\\theta, r^2\\rangle$; below $z = ${AREA_TOP}$ means $r^2 \\le ${AREA_TOP}$: $0 \\le r \\le \\sqrt{${AREA_TOP}}$, $0 \\le \\theta \\le 2\\pi$.`,
        '$\\Phi_r = \\langle\\cos\\theta, \\sin\\theta, 2r\\rangle$, $\\Phi_\\theta = \\langle -r\\sin\\theta, r\\cos\\theta, 0\\rangle$, $\\Phi_r\\times\\Phi_\\theta = \\langle -2r^2\\cos\\theta, -2r^2\\sin\\theta, r\\rangle$, so $|\\Phi_r\\times\\Phi_\\theta| = \\sqrt{4r^4 + r^2} = r\\sqrt{1 + 4r^2}$.',
        '$$A = \\iint_S 1\\,dS = \\int_0^{2\\pi}\\!\\int_0^{\\sqrt2} \\sqrt{1 + 4r^2}\\,r\\,dr\\,d\\theta.$$',
        'Inner, with $u = 1 + 4r^2$, $du = 8r\\,dr$, $u$ from $1$ to $9$: $\\int_1^9 \\sqrt u\\,\\frac{du}{8} = \\frac18\\cdot\\frac23\\left[u^{3/2}\\right]_1^9 = \\frac{1}{12}(27 - 1) = \\frac{13}{6}$.',
        `Outer: $A = \\int_0^{2\\pi} \\frac{13}{6}\\,d\\theta = 2\\pi \\cdot \\frac{13}{6} = ${t(AREA)}$.`,
      ],
    },

    // 14
    {
      id: 'rf-written-stokes',
      kind: 'workout',
      title: "Written problem: Stokes' theorem",
      say: 'A written problem, exam style. Do both sides on paper.',
      prompt: "Verify Stokes' theorem for $\\vec F = \\langle -y, x, x + y\\rangle$ on the disk $x^2 + y^2 \\le 1$ in the plane $z = 1$, oriented upward: compute both sides. Enter the common value.",
      figure(s) {
        const sp = s.space3d({ x: 480, y: 320, size: 480, range: [[-1.4, 1.4], [-1.4, 1.4], [0, 1.6]], ticks: 0 });
        sp.surface(() => 1, { domain: { disk: 1 }, color: C.blue, opacity: 0.45, mesh: 4 });
        sp.curve((u) => [Math.cos(u), Math.sin(u), 1], { t: [0, TAU], color: C.red, arrows: 3 });
        sp.vector([0, 0, 0.6], { tail: [0, 0, 1], color: C.purple, label: '\\vec N' });
      },
      answer: { type: 'number', value: KEYS.stokes },
      hints: [
        '$\\operatorname{curl}\\vec F = \\nabla\\times\\vec F$; upward on $z = 1$ means $\\vec N = \\langle 0, 0, 1\\rangle$.',
        'The boundary is $\\vec r(t) = \\langle\\cos t, \\sin t, 1\\rangle$, counterclockwise seen from above.',
      ],
      solution: [
        `Curl, with $P = -y$, $Q = x$, $R = x + y$: $\\operatorname{curl}\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle = \\langle 1 - 0,\\ 0 - 1,\\ 1 - (-1)\\rangle = \\langle ${SCURL.map(t).join(', ')}\\rangle$.`,
        `Surface side: upward on $z = 1$ means $\\vec N = \\hat k$ with $dA$ (from $\\Phi(r, \\theta) = \\langle r\\cos\\theta, r\\sin\\theta, 1\\rangle$: $\\Phi_r\\times\\Phi_\\theta = \\langle 0, 0, r\\rangle$, the same thing). So $\\operatorname{curl}\\vec F\\cdot\\hat k = ${t(SCURL[2])}$ and`,
        `$$\\iint_S \\operatorname{curl}\\vec F\\cdot d\\vec S = \\int_0^{2\\pi}\\!\\int_0^1 ${t(SCURL[2])}\\,r\\,dr\\,d\\theta = \\int_0^{2\\pi} \\left[r^2\\right]_0^1 d\\theta = \\int_0^{2\\pi} 1\\,d\\theta = ${t(S_SURF)}.$$`,
        'Orientation: an upward normal means the boundary runs counterclockwise seen from above (right-hand rule): $\\vec r(t) = \\langle\\cos t, \\sin t, 1\\rangle$, $0 \\le t \\le 2\\pi$.',
        `Line side: $\\vec r\\,'(t) = \\langle -\\sin t, \\cos t, 0\\rangle$ and $\\vec F(\\vec r(t)) = \\langle -\\sin t, \\cos t, \\cos t + \\sin t\\rangle$, so $\\vec F\\cdot\\vec r\\,' = \\sin^2 t + \\cos^2 t + 0 = 1$ and $\\oint_C \\vec F\\cdot d\\vec r = \\int_0^{2\\pi} 1\\,dt = ${t(S_LINE)}$.`,
        `Both sides are $${t(S_LINE)}$: Stokes checks out.`,
      ],
      rubric: [
        `Curl correct: $\\langle ${SCURL.map(t).join(', ')}\\rangle$ (2 points).`,
        `Surface integral set up and evaluated to $${t(S_SURF)}$ (3 points).`,
        'Orientation stated: upward normal, counterclockwise boundary (1 point).',
        `Line integral parametrized and evaluated to $${t(S_LINE)}$ (3 points).`,
        'Conclusion: the two sides agree (1 point).',
      ],
    },

    // 15
    {
      id: 'rf-written-divergence',
      kind: 'workout',
      title: 'Written problem: the divergence theorem',
      say: 'The second written problem. Compute the flux two ways.',
      prompt: `Let $E$ be the solid cylinder $x^2 + y^2 \\le 1$ with $0 \\le z \\le ${D_H}$, and $\\vec F = \\langle x, y, z^2\\rangle$. Compute the outward flux through $\\partial E$ (the closed surface bounding $E$: side, top and bottom) (a) with the divergence theorem, (b) directly, face by face. Enter the flux.`,
      answer: { type: 'number', value: KEYS.div },
      hints: [
        '$\\operatorname{div}\\vec F = 1 + 1 + 2z$; integrate it over the cylinder in cylindrical coordinates.',
        `Faces: side ($\\hat n = \\langle x, y, 0\\rangle$), top $z = ${D_H}$ ($\\hat n = \\hat k$), bottom $z = 0$ ($\\hat n = -\\hat k$).`,
      ],
      solution: [
        `(a) $\\operatorname{div}\\vec F = \\frac{\\partial}{\\partial x}x + \\frac{\\partial}{\\partial y}y + \\frac{\\partial}{\\partial z}z^2 = 2 + 2z$. In cylindrical coordinates ($dV = r\\,dz\\,dr\\,d\\theta$), $E$ is $0 \\le r \\le 1$, $0 \\le \\theta \\le 2\\pi$, $0 \\le z \\le ${D_H}$:`,
        `$$\\iiint_E (2 + 2z)\\,dV = \\int_0^{2\\pi}\\!\\int_0^1\\!\\int_0^{${D_H}} (2 + 2z)\\,r\\,dz\\,dr\\,d\\theta.$$`,
        `Inner: $\\int_0^{${D_H}} (2 + 2z)\\,dz = \\left[2z + z^2\\right]_0^{${D_H}} = ${2 * D_H} + ${D_H * D_H} = ${2 * D_H + D_H * D_H}$. Middle: $\\int_0^1 ${2 * D_H + D_H * D_H}\\,r\\,dr = ${t((2 * D_H + D_H * D_H) / 2)}$. Outer: $2\\pi\\cdot ${t((2 * D_H + D_H * D_H) / 2)} = ${t(D_VOL)}$.`,
        `(b) Side ($\\hat n = \\langle x, y, 0\\rangle$, already unit since the radius is $1$): $\\vec F\\cdot\\hat n = x^2 + y^2 = 1$, area $2\\pi\\cdot1\\cdot${D_H}$: flux $${t(D_SIDE)}$.`,
        `Top ($\\hat n = \\hat k$): $\\vec F\\cdot\\hat k = z^2 = ${D_H * D_H}$ over area $\\pi$: $${t(D_TOP)}$. Bottom ($\\hat n = -\\hat k$): $\\vec F\\cdot(-\\hat k) = -z^2 = 0$: $0$.`,
        `Total: $${t(D_SIDE)} + ${t(D_TOP)} + 0 = ${t(D_SIDE + D_TOP + D_BOT)}$, matching (a).`,
      ],
      rubric: [
        `$\\operatorname{div}\\vec F = 2 + 2z$ (1 point) and the triple integral $= ${t(D_VOL)}$ (3 points).`,
        `Side face: outward normal and flux $${t(D_SIDE)}$ (3 points).`,
        `Top $${t(D_TOP)}$ and bottom $0$ with normal $-\\hat k$ (2 points).`,
        'Conclusion: the two answers agree (1 point).',
      ],
    },

    // 16
    {
      id: 'cp-final',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Last checkpoint. Talk through how you would decide.',
      prompt: 'Given a vector field and a closed curve in space, how do you decide how to compute the circulation $\\oint_C \\vec F\\cdot d\\vec r$?',
      points: [
        'If $\\operatorname{curl}\\vec F = \\vec 0$ on a simply connected domain, the field is conservative and the circulation is $0$.',
        "Otherwise, if $C$ bounds a simple surface, use Stokes: choose the easiest surface and orient it by the right-hand rule.",
        'Otherwise parametrize $C$ and compute $\\int_a^b \\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t)\\,dt$ directly.',
        "In the plane, Stokes is Green's theorem: $\\iint_D (Q_x - P_y)\\,dA$.",
      ],
    },

    // 17
    {
      id: 'summary-final',
      title: 'Good luck',
      scene(s) {
        const th = chapterThumbs(s, { y: 140, visible: true });
        [...th.spaces, th.p, ...th.names].forEach((m) => m.set({ opacity: 0.35 }));
        const thm = s.tex('\\int_{\\partial E} \\omega = \\int_E d\\omega', { x: 340, y: 355, size: 54, color: C.blue, visible: false });
        // reminders for the notation of lecture 38 (one-theorem)
        const marks = [
          s.tex('\\partial E:\\ \\text{boundary of } E', { x: 575, y: 330, size: 28, color: C.muted, anchor: [0, 0.5], visible: false }),
          s.tex('d\\omega:\\ \\text{derivative of } \\omega', { x: 575, y: 380, size: 28, color: C.muted, anchor: [0, 0.5], visible: false }),
        ];
        const bank = s.text('1. Redo what is in your bank.', { x: 480, y: 480, size: 32, visible: false });
        const pic = s.text('2. Draw the picture first; the integral follows.', { x: 480, y: 532, size: 32, visible: false });
        return { th, thm, marks, bank, pic };
      },
      steps: [
        {
          say: 'One theorem runs through the whole course: the integral over the boundary equals the integral of the derivative inside. Before the exam, redo every problem waiting in your bank.',
          do: async (s, o) => {
            await o.thm.write({ duration: 1400 });
            await s.all(...o.marks.map((m, i) => m.fadeIn({ delay: 200 * i })));
            await o.bank.fadeIn();
          },
        },
        {
          say: 'And on every problem, draw the picture first. The integral follows from it. Good luck.',
          do: async (s, o) => {
            await o.pic.fadeIn();
            await o.thm.indicate({ color: C.green });
          },
        },
      ],
    },
  ],
};
