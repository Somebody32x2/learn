/**
 * Lecture 31 · Vector fields, curl, and divergence (Workbook 5.1). Design: calc3/PLAN.md § 31.
 * Fields are typed once as polynomial terms; their curl and divergence keys are differentiated exactly here and checked
 * numerically against core/calc.js (jacobian, partial) at sample points, so a wrong key throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import { jacobian, gradient, partial, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

function assert(ok, what) {
  if (!ok) throw new Error(`vector-fields.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const XYZ = ['x', 'y', 'z'];
const PTS3 = [[0.3, -0.7, 1.1], [1.2, 0.4, -0.5], [-0.8, 1.5, 0.6]];

/**
 * Polynomials in x, y, z as term lists [{ c, e: [a, b, c] }]: exact partial derivatives and typed text, so curl and
 * divergence keys are derived, never typed.
 */
const mono = (c, a = 0, b = 0, d = 0) => ({ c, e: [a, b, d] });
function tidy(terms) {
  const m = new Map();
  for (const t of terms) {
    const k = t.e.join(',');
    m.set(k, { c: (m.get(k)?.c ?? 0) + t.c, e: t.e });
  }
  return [...m.values()].filter((t) => t.c !== 0).sort((p, q) => q.e[0] + q.e[1] + q.e[2] - (p.e[0] + p.e[1] + p.e[2]) || q.e.join('').localeCompare(p.e.join('')));
}
const dP = (terms, i) => tidy(terms.filter((t) => t.e[i] > 0).map((t) => ({ c: t.c * t.e[i], e: t.e.map((k, j) => (j === i ? k - 1 : k)) })));
const neg = (terms) => terms.map((t) => ({ c: -t.c, e: t.e }));
const plus = (...ps) => tidy(ps.flat());
function termText(t) {
  const v = t.e.map((k, i) => (k === 0 ? '' : k === 1 ? XYZ[i] : `${XYZ[i]}^${k}`)).join('');
  if (!v) return String(t.c);
  return `${t.c === 1 ? '' : t.c === -1 ? '-' : t.c}${v}`;
}
/** '2xy - z', '0' (also valid TeX). */
function polyText(terms) {
  const ts = tidy(terms);
  if (!ts.length) return '0';
  return ts.map(termText).join(' + ').replaceAll('+ -', '- ');
}
const polyFn = (terms) => compile(polyText(terms), XYZ);
function curlOf([P, Q, R]) {
  return [plus(dP(R, 1), neg(dP(Q, 2))), plus(dP(P, 2), neg(dP(R, 0))), plus(dP(Q, 0), neg(dP(P, 1)))];
}
const divOf = ([P, Q, R]) => plus(dP(P, 0), dP(Q, 1), dP(R, 2));
/** Numeric curl and div from the derivative matrix (core/calc.js), to check the exact ones. */
function numCurl(F, p) {
  const J = jacobian((...a) => F(...a), p);
  return [J[2][1] - J[1][2], J[0][2] - J[2][0], J[1][0] - J[0][1]];
}
const numDiv = (F, p) => {
  const J = jacobian((...a) => F(...a), p);
  return J[0][0] + J[1][1] + J[2][2];
};
/** Throws unless the exact curl/div of the field agree with the numeric ones. */
function checkField(field, what) {
  const fs = field.map(polyFn);
  const F = (...p) => fs.map((f) => f(...p));
  const cu = curlOf(field).map(polyFn);
  const dv = polyFn(divOf(field));
  for (const p of PTS3) {
    const nc = numCurl(F, p);
    cu.forEach((f, i) => assert(close(f(...p), nc[i]), `${what}: curl component ${i}`));
    assert(close(dv(...p), numDiv(F, p)), `${what}: div`);
  }
}
const vecTex = (ps) => `\\langle ${ps.map(polyText).join(',\\ ')}\\rangle`;
/** 2D scalar curl Q_x − P_y and divergence P_x + Q_y of F(x, y) → [P, Q] at p. */
const curl2 = (F, p) => partial((x, y) => F(x, y)[1], p, 0) - partial((x, y) => F(x, y)[0], p, 1);
const div2 = (F, p) => partial((x, y) => F(x, y)[0], p, 0) + partial((x, y) => F(x, y)[1], p, 1);
const n = (x) => texNum(Math.abs(x) < 1e-9 ? 0 : x);

// ---------------------------------------------------------------- data

/** Beats 1, 2, 5, 8: the four shapes. */
const ROT = (x, y) => [-y, x];
const RAD = (x, y) => [x, y];
const UNI = () => [1, 0];
const SHEAR = (x, y) => [y, 0];
const SINK = (x, y) => [-x, -y];
const CW = (x, y) => [y, -x];
const SHAPES = [
  { F: ROT, tex: '\\langle -y,\\ x\\rangle', name: 'rotation' },
  { F: RAD, tex: '\\langle x,\\ y\\rangle', name: 'radial' },
  { F: UNI, tex: '\\langle 1,\\ 0\\rangle', name: 'uniform' },
  { F: SHEAR, tex: '\\langle y,\\ 0\\rangle', name: 'shear' },
];
const AT1 = ROT(1, 0); // ⟨0, 1⟩
const AT2 = ROT(0, 1); // ⟨−1, 0⟩
const SAMPLE = [0.4, -0.9];
const CURL_ROT = curl2(ROT, SAMPLE);
const CURL_RAD = curl2(RAD, SAMPLE);
const CURL_SHEAR = curl2(SHEAR, SAMPLE);
assert(close(CURL_ROT, 2) && close(CURL_RAD, 0) && close(CURL_SHEAR, -1), 'scalar curls 2, 0, −1');
const DIV_RAD = div2(RAD, SAMPLE);
const DIV_SINK = div2(SINK, SAMPLE);
const DIV_ROT = div2(ROT, SAMPLE);
/** Beat 3: ⟨y, −x⟩ at (1, 0) points down: clockwise. */
const CW_AT = CW(1, 0);
assert(CW_AT[0] === 0 && CW_AT[1] === -1, '⟨y, −x⟩ at (1,0)');
const CW_ANS = curl2(CW, SAMPLE) < 0 ? 'cw' : 'ccw';

/** Beat 4: f = x² − y² and its gradient ⟨2x, −2y⟩. */
const SAD = (x, y) => x * x - y * y;
const GRAD_SAD = (x, y) => [2 * x, -2 * y];
for (const p of [[0.5, 1.2], [-1.1, 0.3]]) {
  const g = gradient(SAD, p);
  assert(close(g[0], GRAD_SAD(...p)[0]) && close(g[1], GRAD_SAD(...p)[1]), 'grad of x² − y²');
}
const SAD_LEVELS = [-2, -1, 0, 1, 2];

/** Beat 6: curl⟨xy, yz, xz⟩ = ⟨−y, −z, −x⟩; curl⟨−y, x, 0⟩ = ⟨0, 0, 2⟩. */
const EX6 = [[mono(1, 1, 1, 0)], [mono(1, 0, 1, 1)], [mono(1, 1, 0, 1)]];
checkField(EX6, 'curl example');
const EX6_CURL = curlOf(EX6);
const PIECES6 = [[dP(EX6[2], 1), dP(EX6[1], 2)], [dP(EX6[0], 2), dP(EX6[2], 0)], [dP(EX6[1], 0), dP(EX6[0], 1)]].map(([a, b]) => [polyText(a), polyText(b)]);
const SPIN3 = [[mono(-1, 0, 1, 0)], [mono(1, 1, 0, 0)], []];
checkField(SPIN3, 'spin field');
const SPIN3_CURL = curlOf(SPIN3).map(polyText); // ['0', '0', '2']
assert(SPIN3_CURL.join() === '0,0,2', 'curl⟨−y, x, 0⟩ = ⟨0, 0, 2⟩');
const SPIN3_F = (x, y) => [-y, x, 0];

/** Beat 7: curl⟨x²z, −2xy, yz⟩. */
const FILL7 = [[mono(1, 2, 0, 1)], [mono(-2, 1, 1, 0)], [mono(1, 0, 1, 1)]];
checkField(FILL7, 'fill-curl');
const FILL7_CURL = curlOf(FILL7).map(polyText);

/** Beat 8: div⟨x, y, z⟩ = 3, div⟨xy, yz, xz⟩ = y + z + x. */
const ID3 = [[mono(1, 1, 0, 0)], [mono(1, 0, 1, 0)], [mono(1, 0, 0, 1)]];
checkField(ID3, 'radial 3D');
const DIV_ID3 = polyText(divOf(ID3)); // '3'
const CURL_ID3 = curlOf(ID3).map(polyText); // all '0'
assert(DIV_ID3 === '3' && CURL_ID3.every((c) => c === '0'), 'div⟨x,y,z⟩ = 3, curl = 0');
const DIV_EX6 = polyText(divOf(EX6));

/** Beat 10: a field that is a gradient (curl 0), shown with a paddle that stays still. */
const GRADF = [[mono(2, 1, 0, 0)], [mono(-2, 0, 1, 0)], []];
checkField(GRADF, 'gradient field');
assert(curlOf(GRADF).every((c) => !c.length), 'curl of a gradient is 0');

// ---------------------------------------------------------------- workout: curl and divergence

function fieldItem(field) {
  checkField(field, 'workout');
  const cu = curlOf(field);
  const dv = divOf(field);
  const [P, Q, R] = field;
  const pt = (terms, i) => polyText(dP(terms, i));
  const F = vecTex(field);
  return {
    prompt: `For $\\vec F = ${F}$, find $\\operatorname{curl}\\vec F$ and $\\operatorname{div}\\vec F$. Enter the curl as a vector \`<a, b, c>\` (expressions in $x, y, z$); check the divergence against the solution.`,
    answer: { type: 'vector', value: cu.map(polyText), vars: XYZ },
    hints: [
      `Name the components: $P = ${polyText(P)}$, $Q = ${polyText(Q)}$, $R = ${polyText(R)}$. Then $\\operatorname{curl}\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle$.`,
      `Watch the middle component: $P_z - R_x = ${pt(P, 2)} - (${pt(R, 0)})$.`,
      `For the divergence, each component is differentiated by its own variable: $P_x + Q_y + R_z = ${pt(P, 0)} + (${pt(Q, 1)}) + (${pt(R, 2)})$.`,
    ],
    solution: [
      `$P = ${polyText(P)}$, $Q = ${polyText(Q)}$, $R = ${polyText(R)}$.`,
      `$$\\begin{aligned} R_y - Q_z &= ${pt(R, 1)} - (${pt(Q, 2)}) = ${polyText(cu[0])}\\\\ P_z - R_x &= ${pt(P, 2)} - (${pt(R, 0)}) = ${polyText(cu[1])}\\\\ Q_x - P_y &= ${pt(Q, 0)} - (${pt(P, 1)}) = ${polyText(cu[2])}\\end{aligned}$$`,
      `So $\\operatorname{curl}\\vec F = ${vecTex(cu)}$${cu.every((c) => !c.length) ? ' (the field is irrotational; in fact it is a gradient)' : ''}.`,
      `$\\operatorname{div}\\vec F = P_x + Q_y + R_z = ${pt(P, 0)} + (${pt(Q, 1)}) + (${pt(R, 2)}) = ${polyText(dv)}$, a scalar. Check: the curl has three components, the divergence one.`,
    ],
  };
}
const WO_FIELD = [[mono(1, 0, 1, 1)], [mono(1, 1, 0, 1), mono(2, 0, 1, 0)], [mono(1, 1, 1, 0)]];
const WO = fieldItem(WO_FIELD);
assert(WO.answer.value.join() === '0,0,0' && polyText(divOf(WO_FIELD)) === '2', 'wo-curl-div is PLAN\'s ⟨0,0,0⟩, div 2');
const MONOS = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1], [2, 0, 0], [0, 2, 0], [0, 0, 2], [2, 0, 1], [1, 2, 0]];
const COEFS = [1, 2, 3, -1, -2];

// ---------------------------------------------------------------- scene helpers

const left = (s, tex, y, opts = {}) => s.tex(tex, { x: 50, y, size: 34, anchor: [0, 0.5], visible: false, ...opts });
const RANGE = [-2.4, 2.4, -2.4, 2.4];
/** One of three small panels at x = 170 / 480 / 790. */
const panel = (s, x, opts = {}) => s.plane({ x, y: 230, width: 270, height: 270, range: [-2, 2, -2, 2], step: 1, labels: false, names: null, visible: false, ...opts });
const PX = [170, 480, 790];

// ---------------------------------------------------------------- the lecture

export default {
  id: 'vector-fields',
  title: 'Vector fields, curl, and divergence',
  goals: [
    'Sketch and read vector fields $\\vec F : \\mathbb{R}^n \\to \\mathbb{R}^n$, their flow lines, and gradient fields $\\nabla f$ against a contour map',
    'Compute $\\operatorname{curl}\\vec F = \\nabla\\times\\vec F = \\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle$ (spin: axis and rate; $Q_x - P_y$ in the plane) and $\\operatorname{div}\\vec F = P_x + Q_y + R_z$ (spreading: sources and sinks)',
    'Use $\\nabla\\times(\\nabla f) = \\vec 0$ and $\\nabla\\cdot(\\nabla\\times\\vec F) = 0$ (for functions with continuous second partials), and keep track of which operations take and return scalars or vectors',
  ],
  beats: [
    // 1
    {
      id: 'arrows-everywhere',
      title: 'An arrow at every point',
      scene(s) {
        const p = s.plane({ x: 650, y: 300, width: 500, height: 500, range: RANGE, step: 1, names: ['x', 'y'], visible: false });
        const field = p.vectorField(ROT, { step: 0.6, scale: 0.32, visible: false });
        const v1 = p.vector(AT1.map((c) => c * 0.32), { tail: [1, 0], color: C.yellow, width: 6, visible: false });
        const v2 = p.vector(AT2.map((c) => c * 0.32), { tail: [0, 1], color: C.yellow, width: 6, visible: false });
        const hero = left(s, `\\vec F(x, y) = \\part{f}{${SHAPES[0].tex}}`, 80, { size: 40 });
        const e1 = left(s, `\\vec F(1, 0) = \\langle ${AT1.map(n).join(', ')}\\rangle`, 180, { color: C.yellow, size: 32 });
        const e2 = left(s, `\\vec F(0, 1) = \\langle ${AT2.map(n).join(', ')}\\rangle`, 240, { color: C.yellow, size: 32 });
        const name = left(s, `\\text{${SHAPES[0].name}}`, 360, { size: 36, color: C.green });
        const uses = s.text('wind, currents, forces', { x: 50, y: 470, size: 30, anchor: [0, 0.5], color: C.muted, visible: false });
        return { p, field, v1, v2, hero, e1, e2, name, uses };
      },
      steps: [
        {
          say: 'A vector field attaches an arrow to every point of the plane, or of space: the wind on a weather map, the current in a river, the force on a charge.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write());
            await o.field.draw();
            await o.uses.fadeIn();
          },
        },
        {
          say: 'To sketch one, evaluate it at a grid of points. At $(1, 0)${one, zero} the rotation field $\\langle -y, x\\rangle${the vector minus y, x} gives $\\langle 0, 1\\rangle${the vector zero, one}: straight up. At $(0, 1)${zero, one} it points left.',
          do: async (s, o) => {
            await s.all(o.v1.grow(), o.e1.write());
            await s.all(o.v2.grow(), o.e2.write());
            await o.name.fadeIn();
          },
        },
        {
          say: 'Four shapes to remember. Rotation. Radial, pointing straight out. Uniform, the same arrow everywhere. And the shear, $\\langle y, 0\\rangle${the vector y, zero}: horizontal arrows that grow as you go up.',
          do: async (s, o) => {
            await s.all(o.v1.fadeOut(), o.v2.fadeOut(), o.e1.fadeOut(), o.e2.fadeOut());
            for (const sh of SHAPES.slice(1)) {
              await s.all(o.field.setField(sh.F, { duration: 1200 }), o.hero.swap(`\\vec F(x, y) = ${sh.tex}`), o.name.swap(`\\text{${sh.name}}`));
              await s.wait(700);
            }
          },
        },
      ],
    },

    // 2
    {
      id: 'flow-lines',
      title: 'Flow lines',
      scene(s) {
        const mk = (x) => s.plane({ x, y: 270, width: 400, height: 400, range: [-2.2, 2.2, -2.2, 2.2], step: 1, labels: false, names: ['x', 'y'], visible: false });
        const a = mk(250);
        const b = mk(710);
        const fa = a.vectorField(ROT, { step: 0.55, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const fb = b.vectorField(RAD, { step: 0.55, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const flA = a.flow(ROT, { particles: 40, life: 4, visible: false });
        const flB = b.flow(RAD, { particles: 40, life: 2, visible: false });
        const stA = a.streamlines(ROT, { seeds: [[0.5, 0], [1, 0], [1.5, 0], [2, 0]], length: 14, color: C.blue, visible: false });
        const stB = b.streamlines(RAD, { n: 12, length: 4, color: C.blue, visible: false });
        const ta = s.tex('\\langle -y,\\ x\\rangle:\\ \\text{circles}', { x: 250, y: 510, size: 32, visible: false });
        const tb = s.tex('\\langle x,\\ y\\rangle:\\ \\text{rays}', { x: 710, y: 510, size: 32, visible: false });
        return { a, b, fa, fb, flA, flB, stA, stB, ta, tb };
      },
      steps: [
        {
          say: 'Drop a cork in the current and let it drift. Its path is a flow line: at every moment it moves along the arrow it\'s sitting on, so the arrows are tangent to it.',
          do: async (s, o) => {
            await s.all(o.a.draw({ duration: 700 }), o.b.draw({ duration: 700 }));
            await s.all(o.fa.draw({ duration: 800 }), o.fb.draw({ duration: 800 }));
            await s.all(o.flA.draw(), o.flB.draw());
            await s.all(o.flA.run(5000), o.flB.run(5000));
          },
        },
        {
          say: 'The rotation field\'s flow lines are circles around the origin. The radial field\'s are rays shooting straight out.',
          do: async (s, o) => {
            await s.all(o.flA.fadeOut(), o.flB.fadeOut());
            await s.all(o.stA.draw(), o.stB.draw());
            await s.all(o.ta.fadeIn(), o.tb.fadeIn());
          },
        },
      ],
    },

    // 3
    {
      id: 'try-match-field',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Which picture is this field? Evaluate it at a couple of points.',
      prompt: 'Which plot shows $\\vec F(x, y) = \\langle y,\\ -x\\rangle$?',
      figure(s) {
        const fields = [ROT, SHEAR, CW, RAD];
        ['A', 'B', 'C', 'D'].forEach((L, i) => {
          const x = i % 2 ? 715 : 245;
          const y = i < 2 ? 160 : 445;
          const p = s.plane({ x, y, width: 260, height: 260, range: [-2, 2, -2, 2], step: 1, labels: false, names: null });
          p.vectorField(fields[i], { step: 0.8, colorBy: null, color: C.blue, width: 3.5, head: 14 });
          s.tex(L, { x: x - 185, y: y - 95, size: 54 });
        });
      },
      answer: { type: 'choice', value: CW_ANS },
      choices: [
        { id: 'ccw', label: 'Plot A', why: `At $(1,0)$, $\\langle y, -x\\rangle = \\langle ${CW_AT.map(n).join(', ')}\\rangle$ points down, so the field turns clockwise; plot A turns counterclockwise (that's $\\langle -y, x\\rangle$).` },
        { id: 'shear', label: 'Plot B', why: 'Plot B has only horizontal arrows: that is the shear $\\langle y, 0\\rangle$. Our field has a nonzero second component $-x$.' },
        { id: 'cw', label: 'Plot C', why: `Right: at $(1,0)$ the arrow is $\\langle ${CW_AT.map(n).join(', ')}\\rangle$ (down) and at $(0,1)$ it is $\\langle 1, 0\\rangle$ (right): clockwise circles.` },
        { id: 'radial', label: 'Plot D', why: 'Plot D points away from the origin: that is $\\langle x, y\\rangle$. Ours is perpendicular to $\\langle x, y\\rangle$ (their dot product $xy - yx$ is 0).' },
      ],
      hint: 'Evaluate $\\vec F$ at $(1, 0)$ and at $(0, 1)$, and find those arrows.',
      solution: [
        `$\\vec F(1, 0) = \\langle ${CW_AT.map(n).join(', ')}\\rangle$ points down; $\\vec F(0, 1) = \\langle ${CW(0, 1).map(n).join(', ')}\\rangle$ points right.`,
        'Down on the right, right on top: the arrows circle **clockwise**. That is plot C, the mirror image of the counterclockwise rotation $\\langle -y, x\\rangle$ in plot A.',
      ],
    },

    // 4
    {
      id: 'gradient-fields',
      title: 'Gradient fields',
      scene(s) {
        const p = s.plane({ x: 650, y: 300, width: 500, height: 500, range: RANGE, step: 1, labels: false, names: ['x', 'y'], visible: false });
        const map = p.contours(SAD, SAD_LEVELS, { labels: true, visible: false });
        const gf = p.gradientField(SAD, { step: 0.6, normalize: true, maxLen: 0.42, colorBy: null, color: C.purple, visible: false });
        const f = left(s, 'f(x, y) = x^2 - y^2', 90, { size: 38 });
        const g = left(s, '\\nabla f = \\langle 2x,\\ -2y\\rangle', 170, { size: 38, color: C.purple });
        const r1 = left(s, '\\perp\\ \\text{level curves}', 280, { size: 32 });
        const r2 = left(s, '\\text{points uphill}', 340, { size: 32 });
        const card = s.defCard({ kind: 'definition', title: 'Conservative field', x: 215, y: 475, width: 360, body: '$\\vec F = \\nabla f$ for a potential $f$', visible: false });
        return { p, map, gf, f, g, r1, r2, card };
      },
      steps: [
        {
          say: 'Here is the contour map of $f = x^2 - y^2${f equals x squared minus y squared}. Draw its gradient, $\\langle 2x, -2y\\rangle${the vector two x, minus two y}, at every point. That\'s a gradient field, and $f${f} is called its potential.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.f.write());
            await o.map.draw();
            await o.g.write();
            await o.gf.draw();
          },
        },
        {
          say: 'Its arrows cross every level curve at a right angle, and they point uphill, toward larger values of $f${f}.',
          do: async (s, o) => {
            await o.map.highlight(1, { color: C.blue });
            await o.r1.fadeIn();
            await o.map.unhighlight();
            await o.r2.fadeIn();
          },
        },
        {
          say: 'Fields that are gradients are called conservative. Not every field is one, and in two lectures we\'ll learn to test for it.',
          do: async (s, o) => {
            await o.card.reveal();
          },
        },
      ],
    },

    // 5
    {
      id: 'curl-paddle',
      title: 'Curl: does a paddle wheel spin?',
      scene(s) {
        const fs = [ROT, RAD, SHEAR];
        const ps = PX.map((x) => panel(s, x));
        const fields = ps.map((p, i) => p.vectorField(fs[i], { step: 0.5, scale: 0.22, colorBy: null, color: C.blue, width: 2.5, visible: false }));
        const wheels = ps.map((p, i) => p.paddle([0, 0], fs[i], { size: 0.6, k: 2, visible: false }));
        const names = ['\\langle -y,\\ x\\rangle', '\\langle x,\\ y\\rangle', '\\langle y,\\ 0\\rangle'].map((t, i) => s.tex(t, { x: PX[i], y: 60, size: 32, visible: false }));
        const curls = [CURL_ROT, CURL_RAD, CURL_SHEAR].map((c, i) => s.tex(`Q_x - P_y = ${n(c)}`, { x: PX[i], y: 392, size: 32, color: C.purple, visible: false }));
        const card = s.defCard({ kind: 'definition', title: 'Scalar curl', y: 500, width: 600, tex: '(\\operatorname{curl}\\vec F)\\cdot\\hat k = Q_x - P_y', visible: false });
        const top = ps[2].vector([0.5, 0], { tail: [-0.25, 1.1], color: C.yellow, width: 6, visible: false });
        const bot = ps[2].vector([-0.5, 0], { tail: [0.25, -1.1], color: C.yellow, width: 6, visible: false });
        return { ps, fields, wheels, names, curls, card, top, bot };
      },
      steps: [
        {
          say: 'Put a tiny paddle wheel in the flow, held in place but free to turn. Does it spin?',
          do: async (s, o) => {
            await s.all(...o.ps.map((p) => p.draw({ duration: 600 })), ...o.names.map((t) => t.fadeIn()));
            await s.all(...o.fields.map((f) => f.draw({ duration: 900 })));
            await s.all(...o.wheels.map((w) => w.draw()));
          },
        },
        {
          say: 'The rotation field spins it counterclockwise, and $Q_x - P_y${Q sub x minus P sub y} is two: that\'s its curl. In the radial field every push is straight out from the axle, so it doesn\'t turn: curl zero.',
          do: async (s, o) => {
            await s.all(o.wheels[0].spin(4000), o.wheels[1].spin(4000), o.curls[0].fadeIn(), o.curls[1].fadeIn({ delay: 1500 }));
          },
        },
        {
          say: 'Here\'s the surprise. In the shear every arrow is straight and horizontal, but the top of the wheel is pushed right and the bottom is pushed left, so it spins clockwise. Curl minus one.',
          do: async (s, o) => {
            await s.all(o.top.grow(), o.bot.grow());
            await s.all(o.wheels[2].spin(4000), o.curls[2].fadeIn());
            await o.card.reveal();
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-curl',
      kind: 'lab',
      title: 'Paddle wheels in the lab',
      say: 'Here is a field plotter with a paddle wheel you can move around. Watch which way it turns, then build a field that turns it yourself.',
      prompt: 'The lab\u2019s **vector field plotter** shades the plane by $\\operatorname{curl}\\vec F = Q_x - P_y$ and spins a paddle wheel at the probe, so you can see the curl and the arrows together.',
      tool: 'field2d',
      hide: ['presets', 'notes', 'r', 'T', 'reverse', 'normals'],
      example: {
        values: { F: ['-y', 'x'], r: ['1.5 cos t', '1.5 sin t'], T: ['0', '2pi'], px: 0.8, py: 0.6, shade: 'curl' },
        steps: [
          { note: 'The rotation field $\\langle -y, x\\rangle$: the wheel turns counterclockwise, and the curl is $2$ everywhere (the shading is even).' },
          { note: 'The radial field $\\langle x, y\\rangle$: every push is straight out from the axle, so the wheel does not turn. Curl $0$.', values: { F: ['x', 'y'] } },
          { note: 'The shear $\\langle y, 0\\rangle$: straight, horizontal arrows, but faster on top than below, so the wheel turns clockwise. Curl $-1$.', values: { F: ['y', '0'] } },
        ],
      },
      task: {
        prompt: 'Make a field whose arrows are **all horizontal** ($Q = 0$) but whose paddle wheel at the probe turns **counterclockwise**.',
        check(snap, h) {
          const r = snap.results;
          const F = snap.values.F ?? [];
          if (r.error) return r.error;
          if (!h.sameExpr(F[1], '0', ['x', 'y'])) return 'Keep the arrows horizontal: $Q = 0$.';
          const c = r.curlAtProbe;
          if (typeof c !== 'number') return 'The curl is not defined at the probe; pick a field that is defined there.';
          if (c > 0.05) return true;
          if (c < -0.05) return `The curl at the probe is $${c.toFixed(2)}$: the wheel turns clockwise. Reverse the shear.`;
          return 'The curl at the probe is $0$: the wheel does not turn. The arrows must change in size as you move up or down.';
        },
        hint: 'With $Q = 0$ the curl is $-P_y$. To turn the wheel counterclockwise, the arrows above it must be weaker (or point left) compared with those below.',
        solution: { values: { F: ['-y', '0'] }, note: '$\\vec F = \\langle -y, 0\\rangle$: above the $x$-axis the arrows point left, below it they point right, so the wheel turns counterclockwise. $Q_x - P_y = 0 - (-1) = 1$.' },
        success: '**Counterclockwise, with straight arrows.** Curl is about how the field changes across the wheel, not whether the arrows curve.',
      },
    },

    // 6
    {
      id: 'curl-3d',
      title: 'Curl in three dimensions',
      scene(s) {
        const det = left(s, '\\operatorname{curl}\\vec F = \\nabla\\times\\vec F = \\begin{vmatrix} \\hat\\imath & \\hat\\jmath & \\hat k\\\\ \\partial_x & \\partial_y & \\partial_z\\\\ P & Q & R\\end{vmatrix}', 105, { size: 32 });
        const comp = left(s, '= \\langle R_y - Q_z,\\ \\part{m}{P_z - R_x},\\ Q_x - P_y\\rangle', 215, { size: 30 });
        const ex = left(s, `\\nabla\\times${vecTex(EX6)}`, 305, { size: 32 });
        const exv = left(s, `= \\langle ${PIECES6[0][0]} - ${PIECES6[0][1]},\\ \\part{m}{${PIECES6[1][0]} - ${PIECES6[1][1]}},\\ ${PIECES6[2][0]} - ${PIECES6[2][1]}\\rangle`, 370, { size: 32 });
        const exr = left(s, `= \\col{green}{${vecTex(EX6_CURL)}}`, 435, { size: 32 });
        const sp = s.space3d({ x: 748, y: 300, size: 300, range: 2, ticks: 0, yaw: -35, pitch: 22, visible: false });
        const field = sp.field(SPIN3_F, { grid: [5, 5, 2], bounds: [[-1.6, 1.6], [-1.6, 1.6], [-0.8, 0.8]], scale: 0.3, color: C.blue, width: 2.5, visible: false });
        const pad = sp.paddle([0, 0, 0], [0, 0, 1], { r: 0.7, visible: false });
        const cv = sp.vector([0, 0, Number(SPIN3_CURL[2]) * 0.75], { tail: [0, 0, 0.2], color: C.purple, width: 6, visible: false });
        const cl = sp.label3d([0, 0, 1.75], `\\langle ${SPIN3_CURL.join(', ')}\\rangle`, { size: 30, color: C.purple, anchor: 'right', backing: true, visible: false });
        const ft = s.tex('\\vec F = \\langle -y,\\ x,\\ 0\\rangle', { x: 748, y: 520, size: 32, visible: false });
        return { det, comp, ex, exv, exr, sp, field, pad, cv, cl, ft };
      },
      steps: [
        {
          say: 'In space, curl is a cross product with del: the determinant with $\\hat\\imath${i hat}, $\\hat\\jmath${j hat}, $\\hat k${k hat} on top, the partial derivatives in the middle, and $P${P}, $Q${Q}, $R${R} at the bottom.',
          do: async (s, o) => {
            await o.det.write({ duration: 1500 });
            await o.comp.write({ duration: 1300 });
          },
        },
        {
          say: 'The result is a vector. Its direction is the axis the paddle wheel spins around, by the right-hand rule; its length says how fast. For $\\langle -y, x, 0\\rangle${the vector minus y, x, zero} the wheel spins about the z-axis, and the curl is $\\langle 0, 0, 2\\rangle${the vector zero, zero, two}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.ft.fadeIn());
            await o.field.grow();
            await o.pad.fadeIn({ shift: [0, 0] });
            await o.pad.spin({ turns: 1, duration: 3000 });
            await s.all(o.cv.grow(), o.cl.fadeIn());
          },
        },
        {
          say: 'For $\\langle xy, yz, xz\\rangle${the vector x y, y z, x z}: $R_y - Q_z${R sub y minus Q sub z} is $0 - y${zero minus y}. Watch the middle component: it\'s $P_z - R_x${P sub z minus R sub x}, in that order. Here that\'s $0 - z${zero minus z}. The curl is $\\langle -y, -z, -x\\rangle${the vector minus y, minus z, minus x}.',
          do: async (s, o) => {
            await o.ex.write();
            await o.exv.write({ duration: 1400 });
            await s.all(s.ring([o.comp, 'm'], { color: 'yellow' }), s.ring([o.exv, 'm'], { color: 'yellow' }));
            await o.exr.write();
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-curl',
      kind: 'blanks',
      title: 'Fill in the curl',
      say: 'Compute this curl, one component at a time.',
      prompt: `Find $\\operatorname{curl}\\vec F$ for $\\vec F = ${vecTex(FILL7)}$. Each blank is an expression in $x, y, z$.`,
      lines: [
        [{ tex: '\\nabla\\times\\vec F = \\langle \\blank{c1},\\ \\blank{c2},\\ \\blank{c3}\\rangle', blanks: {
          c1: { answer: { type: 'expr', value: FILL7_CURL[0], vars: XYZ }, width: 2.3, hint: 'First component: $R_y - Q_z$.' },
          c2: { answer: { type: 'expr', value: FILL7_CURL[1], vars: XYZ }, width: 2.3, hint: 'Middle component: $P_z - R_x$ (not $R_x - P_z$).' },
          c3: { answer: { type: 'expr', value: FILL7_CURL[2], vars: XYZ }, width: 2.3, hint: 'Last component: $Q_x - P_y$.' },
        } }],
      ],
      solution: [
        `$P = ${polyText(FILL7[0])}$, $Q = ${polyText(FILL7[1])}$, $R = ${polyText(FILL7[2])}$.`,
        `$R_y - Q_z = ${polyText(dP(FILL7[2], 1))} - ${polyText(dP(FILL7[1], 2))}$, $\\ P_z - R_x = ${polyText(dP(FILL7[0], 2))} - ${polyText(dP(FILL7[2], 0))}$, $\\ Q_x - P_y = ${polyText(dP(FILL7[1], 0))} - ${polyText(dP(FILL7[0], 1))}$.`,
        `So $\\operatorname{curl}\\vec F = \\langle ${FILL7_CURL.join(',\\ ')}\\rangle$.`,
      ],
    },

    // 8
    {
      id: 'divergence',
      title: 'Divergence: spreading out',
      scene(s) {
        const fs = [RAD, SINK, ROT];
        const ps = PX.map((x) => panel(s, x, { y: 185, width: 240, height: 240 }));
        const fields = ps.map((p, i) => p.vectorField(fs[i], { step: 0.5, scale: 0.22, colorBy: null, color: C.muted, width: 2.5, visible: false }));
        const rings = ps.map((p, i) => p.divMarker([0.5, 0.3], fs[i], { radius: 0.4, period: 1.1, color: C.teal, visible: false }));
        const names = [['\\langle x, y\\rangle', DIV_RAD], ['\\langle -x, -y\\rangle', DIV_SINK], ['\\langle -y, x\\rangle', DIV_ROT]].map(([t, d], i) => s.tex(`${t}:\\ \\operatorname{div} = ${n(d)}`, { x: PX[i], y: 335, size: 30, visible: false }));
        const card = s.defCard({ kind: 'definition', title: 'Divergence', y: 435, width: 860, body: '$\\operatorname{div}\\vec F = \\nabla\\cdot\\vec F = P_x + Q_y + R_z$, a scalar', visible: false });
        const ex = s.tex(`\\nabla\\cdot\\langle x, y, z\\rangle = ${DIV_ID3},\\qquad \\nabla\\cdot${vecTex(EX6)} = ${DIV_EX6}`, { x: 480, y: 535, size: 30, visible: false });
        return { ps, fields, rings, names, card, ex };
      },
      steps: [
        {
          say: 'Divergence measures spreading: the net flow out of a tiny region, per unit volume. Carry a ring of dots along with each field and watch its area.',
          do: async (s, o) => {
            await s.all(...o.ps.map((p) => p.draw({ duration: 600 })));
            await s.all(...o.fields.map((f) => f.draw({ duration: 900 })));
            await s.all(...o.rings.map((r) => r.draw()));
            await s.all(...o.rings.map((r) => r.run(3600)));
          },
        },
        {
          say: 'To compute it, differentiate each component by its own variable and add: $P_x + Q_y + R_z${P sub x plus Q sub y plus R sub z}. The answer is a number at each point, not a vector.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.ex.write({ duration: 1400 });
          },
        },
        {
          say: 'The radial field is a source: in space, $\\langle x, y, z\\rangle${the vector x, y, z} has divergence three. The sink has negative divergence. The rotation field only spins the ring without changing its area: divergence zero.',
          do: async (s, o) => {
            await s.all(...o.rings.map((r) => r.run(3600)), s.stagger(o.names.map((t) => () => t.fadeIn()), 900));
          },
        },
      ],
    },

    // 9
    {
      id: 'try-div-curl',
      kind: 'try',
      title: 'Your turn',
      say: 'Select all the true statements. Watch out for scalars and vectors.',
      prompt: 'For $\\vec F = \\langle x,\\ y,\\ z\\rangle$, select **all** true statements.',
      answer: { type: 'multi', value: ['div3', 'curl0'] },
      choices: [
        { id: 'div3', label: `$\\operatorname{div}\\vec F = ${DIV_ID3}$`, why: `True: $1 + 1 + 1 = ${DIV_ID3}$.` },
        { id: 'curl0', label: '$\\operatorname{curl}\\vec F = \\vec 0$', why: 'True: every cross partial ($R_y$, $Q_z$, …) is zero.' },
        { id: 'divvec', label: '$\\operatorname{div}\\vec F = \\langle 1, 1, 1\\rangle$', why: 'Divergence is a scalar: one plus one plus one, added up.' },
        { id: 'curl3', label: '$\\operatorname{curl}\\vec F = 3$', why: 'Curl is a vector, and here every cross partial is zero.' },
      ],
      hint: 'Divergence adds $P_x + Q_y + R_z$; curl uses only cross partials like $R_y$ and $Q_z$.',
      solution: [
        `$P = x$, $Q = y$, $R = z$. Divergence: $P_x + Q_y + R_z = 1 + 1 + 1 = ${DIV_ID3}$, a **scalar**.`,
        `Curl: $\\langle R_y - Q_z,\\ P_z - R_x,\\ Q_x - P_y\\rangle = \\langle ${CURL_ID3.join(', ')}\\rangle$, a **vector**. The radial field spreads out but doesn't spin.`,
      ],
    },

    // 10
    {
      id: 'identities',
      title: 'Two identities',
      scene(s) {
        const a1 = left(s, '\\nabla\\times(\\nabla f) = \\nabla\\times\\langle f_x,\\ f_y,\\ f_z\\rangle', 90, { size: 32 });
        const a2 = left(s, '= \\langle \\part{p1}{f_{zy} - f_{yz}},\\ \\part{p2}{f_{xz} - f_{zx}},\\ \\part{p3}{f_{yx} - f_{xy}}\\rangle = \\vec 0', 165, { size: 32 });
        const b1 = left(s, '\\nabla\\cdot(\\nabla\\times\\vec F)', 290, { size: 32 });
        const b2 = left(s, '= (R_y - Q_z)_x + (P_z - R_x)_y + (Q_x - P_y)_z', 355, { size: 30 });
        const b3 = left(s, '= \\part{q1}{R_{yx} - R_{xy}} + \\part{q2}{P_{zy} - P_{yz}} + \\part{q3}{Q_{xz} - Q_{zx}} = 0', 420, { size: 30 });
        const tag = left(s, '\\begin{array}{l}\\text{Clairaut: mixed partials agree}\\\\ \\text{(for continuous second partials)}\\end{array}', 515, { size: 30, color: C.muted });
        const p = s.plane({ x: 805, y: 230, width: 220, height: 220, range: [-2, 2, -2, 2], step: 1, labels: false, names: null, visible: false });
        const gf = p.vectorField(GRAD_SAD, { step: 0.5, scale: 0.12, colorBy: null, color: C.purple, width: 2.5, visible: false });
        const w = p.paddle([0.8, 0.6], GRAD_SAD, { size: 0.5, k: 2, visible: false });
        const cap = s.tex('\\nabla f:\\ \\text{no spin}', { x: 805, y: 75, size: 30, visible: false });
        return { a1, a2, b1, b2, b3, tag, p, gf, w, cap };
      },
      steps: [
        {
          say: 'For $f${f} with continuous second partials, the curl of a gradient is zero. Each component is a difference of mixed partials, like $f_{zy} - f_{yz}${f sub z y minus f sub y z}, and by Clairaut those cancel in pairs. Gradient fields don\'t spin.',
          do: async (s, o) => {
            await o.a1.write();
            await o.a2.write({ duration: 1400 });
            await s.stagger(['p1', 'p2', 'p3'].map((k) => () => s.ring([o.a2, k], { color: 'green' })), 400);
            await o.tag.fadeIn();
            await s.all(o.p.draw({ duration: 500 }), o.gf.draw({ duration: 800 }), o.cap.fadeIn());
            await o.w.draw();
            await o.w.spin(2500);
          },
        },
        {
          say: 'And the divergence of a curl is zero too: expand it, and the six second partials cancel in the same pairs.',
          do: async (s, o) => {
            await o.b1.write();
            await o.b2.write({ duration: 1300 });
            await o.b3.write({ duration: 1300 });
            await s.stagger(['q1', 'q2', 'q3'].map((k) => () => s.ring([o.b3, k], { color: 'green' })), 400);
          },
        },
      ],
    },

    // 11
    {
      id: 'mistake-scalar',
      title: 'The trap: vectors vs scalars',
      scene(s) {
        const bad1 = s.tex('\\nabla\\cdot f', { x: 270, y: 110, size: 48, color: C.yellow, visible: false });
        const bad2 = s.tex('\\nabla\\times(\\nabla\\cdot\\vec F)', { x: 690, y: 110, size: 48, color: C.yellow, visible: false });
        const st1 = s.stamp('meaningless', { x: 270, y: 185, size: 30, rotate: -5 });
        const st2 = s.stamp('meaningless', { x: 690, y: 185, size: 30, rotate: -5 });
        const rows = [
          ['\\operatorname{grad}', '\\nabla f', '\\text{scalar} \\to \\col{blue}{\\text{vector}}'],
          ['\\operatorname{curl}', '\\nabla\\times\\vec F', '\\text{vector} \\to \\col{blue}{\\text{vector}}'],
          ['\\operatorname{div}', '\\nabla\\cdot\\vec F', '\\text{vector} \\to \\col{green}{\\text{scalar}}'],
        ].map((r, i) => [
          s.tex(r[0], { x: 210, y: 300 + 75 * i, size: 36, visible: false }),
          s.tex(r[1], { x: 400, y: 300 + 75 * i, size: 36, visible: false }),
          s.tex(r[2], { x: 670, y: 300 + 75 * i, size: 36, visible: false }),
        ]);
        return { bad1, bad2, st1, st2, rows };
      },
      steps: [
        {
          say: 'Here\'s the trap: mixing up what each operation eats and what it returns. $\\nabla\\cdot f${del dot f} for a function $f${f} means nothing: there\'s nothing to dot. And the curl of a divergence means nothing either, because the divergence is a scalar.',
          do: async (s, o) => {
            await o.bad1.write();
            await o.st1.slam();
            await o.bad2.write();
            await o.st2.slam();
          },
        },
        {
          say: 'Keep the table straight. The gradient takes a function and returns a field. Curl and divergence take fields. Only curl returns a field; divergence returns a number at each point.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r) => () => s.all(...r.map((t) => t.fadeIn()))), 900);
          },
        },
      ],
    },

    // 12
    {
      id: 'wo-curl-div',
      kind: 'workout',
      title: 'Work it out',
      say: 'Compute both, carefully. The middle component of the curl is where the sign slips happen.',
      ...WO,
      generate(rand) {
        const comp = () => {
          const k = rand.pick([1, 1, 2]);
          const picks = rand.shuffle(MONOS.slice()).slice(0, k);
          return picks.map((e) => mono(rand.pick(COEFS), ...e));
        };
        return fieldItem([comp(), comp(), comp()]);
      },
    },

    // 13
    {
      id: 'cp-curl',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what does curl measure?',
      prompt: 'What does $\\operatorname{curl}\\vec F$ measure, and why can a field whose arrows all point in straight parallel lines still have nonzero curl?',
      points: [
        'Curl measures local rotation: the axis a tiny paddle wheel spins around (by the right-hand rule) and how fast.',
        'It compares how the field changes across a point, e.g. $Q_x - P_y$ in the plane: the push on one side of the wheel versus the other.',
        'In a shear like $\\langle y, 0\\rangle$ the arrows are parallel, but faster on one side than the other, so the wheel turns (curl $-1$).',
        'Circular flow lines are not required, and not sufficient: curl is about spin at a point.',
      ],
    },

    // 14
    {
      id: 'summary-fields',
      title: 'What you have now',
      scene(s) {
        const ps = PX.map((x) => panel(s, x));
        const fl = ps[0].vectorField(ROT, { step: 0.5, scale: 0.2, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const flow = ps[0].flow(ROT, { particles: 30, life: 4, visible: false });
        const sh = ps[1].vectorField(SHEAR, { step: 0.5, scale: 0.22, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const w = ps[1].paddle([0, 0], SHEAR, { size: 0.6, k: 2, visible: false });
        const rd = ps[2].vectorField(RAD, { step: 0.5, scale: 0.22, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const ring = ps[2].divMarker([0.5, 0.3], RAD, { radius: 0.4, period: 1.1, visible: false });
        const caps = ['\\text{fields, flow lines}', '\\operatorname{curl} = \\text{spin}', '\\operatorname{div} = \\text{spread}'].map((t, i) => s.tex(t, { x: PX[i], y: 420, size: 32, visible: false }));
        const next = s.text('Next: work along a path', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { ps, fl, flow, sh, w, rd, ring, caps, next };
      },
      steps: [
        {
          say: 'Vector fields put an arrow at every point; flow lines follow the arrows; gradient fields cross the level curves of their potential.',
          do: async (s, o) => {
            await o.ps[0].draw({ duration: 500 });
            await s.all(o.fl.draw({ duration: 700 }), o.caps[0].fadeIn());
            await o.flow.draw();
            await o.flow.run(3500);
          },
        },
        {
          say: 'Curl measures spin, and divergence measures spreading. Next: the work a field does on you as you walk along a path.',
          do: async (s, o) => {
            await s.all(o.ps[1].draw({ duration: 500 }), o.ps[2].draw({ duration: 500 }));
            await s.all(o.sh.draw({ duration: 700 }), o.rd.draw({ duration: 700 }), o.caps[1].fadeIn(), o.caps[2].fadeIn());
            await s.all(o.w.draw(), o.ring.draw());
            await s.all(o.w.spin(3500), o.ring.run(3500), o.next.fadeIn());
          },
        },
      ],
    },
  ],
};
