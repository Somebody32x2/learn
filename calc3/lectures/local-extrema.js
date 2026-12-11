/**
 * Lecture 19 · Local extrema and the second derivative test (Workbook 3.4). Design: calc3/PLAN.md § 19.
 * Every function is typed once as text and read with core/expr.js. Critical points are checked (∇f = 0, with
 * calc.gradient), Hessians, D and the classifications are computed with calc.hessian, and every value on stage and in
 * the answer keys comes from those computations (a mismatch throws when the module loads).
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { gradient, hessian, norm, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];

/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
function assert(ok, what) {
  if (!ok) throw new Error(`local-extrema.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const snap = (x) => (Math.abs(x - Math.round(x)) < 1e-6 ? Math.round(x) : x);
const n = (x) => texNum(snap(x));
const pt = (p) => `(${p.map(n).join(', ')})`;
const SAMPLES = [[0.3, -0.7], [1.2, 0.4], [-1.1, 1.6], [2, -1]];
/** Typed second partials [fxx, fxy, fyy], checked against calc.hessian at sample points. */
function hessOf(f, [xx, xy, yy]) {
  const H = [fn(xx), fn(xy), fn(yy)];
  for (const p of SAMPLES) {
    const h = hessian(f, p);
    assert(close(h[0][0], H[0](...p), 1e-4) && close(h[0][1], H[1](...p), 1e-4) && close(h[1][1], H[2](...p), 1e-4), `Hessian of ${f.text} at ${p}`);
  }
  return H;
}
/** The second derivative test at a critical point (checked: ∇f = 0 there). */
function classify(f, p) {
  assert(norm(gradient(f, p)) < 1e-6, `${pt(p)} is critical for ${f.text}`);
  const h = hessian(f, p).map((r) => r.map(snap));
  const D = snap(h[0][0] * h[1][1] - h[0][1] * h[1][0]);
  const kind = D < 0 ? 'saddle' : D > 0 ? (h[0][0] > 0 ? 'min' : 'max') : 'none';
  return { p, fxx: h[0][0], fxy: h[0][1], fyy: h[1][1], D, kind, value: snap(f(...p)) };
}
const KIND_WORD = { min: 'local min', max: 'local max', saddle: 'saddle point', none: 'test is silent' };
const KIND_COLOR = { min: 'blue', max: 'red', saddle: 'purple', none: 'muted' };
/** Inline TeX (scratch lines render in text style) with full-size fractions. */
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

// ---------------------------------------------------------------- data

/** Beats 1–3: f = x³ − 3x + y² − 2y. */
const F1 = fn('x^3 - 3x + y^2 - 2y');
const F1X = fn('3x^2 - 3');
const F1Y = fn('2y - 2');
assert(SAMPLES.every((p) => close(gradient(F1, p)[0], F1X(...p)) && close(gradient(F1, p)[1], F1Y(...p))), 'F1 partials');
const H1 = hessOf(F1, ['6x', '0', '2']);
const CR1 = [[1, 1], [-1, 1]].map((p) => classify(F1, p));
assert(CR1[0].kind === 'min' && CR1[0].D === 12 && CR1[0].value === -3, '(1,1) is a min of −3');
assert(CR1[1].kind === 'saddle' && CR1[1].D === -12 && CR1[1].value === 1, '(−1,1) is a saddle at 1');
const LEVELS1 = [-2.5, -1.5, -0.5, 0.5, 1, 1.5, 2.5, 3.5];

/** Beat 4: fxx = −2, fyy = −2, fxy = 1. */
const T4 = { fxx: -2, fyy: -2, fxy: 1 };
const D4 = T4.fxx * T4.fyy - T4.fxy ** 2;
const ANS4 = D4 < 0 ? 'saddle' : D4 === 0 ? 'none' : T4.fxx > 0 ? 'min' : 'max';
assert(D4 === 3 && ANS4 === 'max', 'try-classify');

/** Beats 5, 10: f = x³ − 3xy + y³. */
const F5 = fn('x^3 - 3xy + y^3');
const H5 = hessOf(F5, ['6x', '-3', '6y']);
const CR5 = [[0, 0], [1, 1]].map((p) => classify(F5, p));
assert(CR5[0].kind === 'saddle' && CR5[0].D === -9 && CR5[1].kind === 'min' && CR5[1].D === 27 && CR5[1].value === -1, 'tangled');
/** x⁴ = x has the roots 0 and 1 (x(x³ − 1) = 0); dividing by x keeps only 1. */
const ROOTS5 = [0, 1];
assert(ROOTS5.every((x) => x ** 4 === x) && ROOTS5.every((x) => close(gradient(F5, [x, x * x])[0], 0)), 'x⁴ = x roots');

/** Beat 6: f = x²y + 3x + 4y² + xy + 6. */
const F6 = fn('x^2 y + 3x + 4y^2 + xy + 6');
const H6TXT = [['2y', '2x + 1'], ['2x + 1', '8']];
hessOf(F6, [H6TXT[0][0], H6TXT[0][1], H6TXT[1][1]]);

/** Beat 7: f = x³ + y³ − 3x − 12y. */
const F7 = fn('x^3 + y^3 - 3x - 12y');
const H7 = hessOf(F7, ['6x', '0', '6y']);
const F7X = fn('3x^2 - 3');
const F7Y = fn('3y^2 - 12');
const D7 = fn('36xy');
assert(SAMPLES.every((p) => close(gradient(F7, p)[0], F7X(...p)) && close(gradient(F7, p)[1], F7Y(...p)) && close(H7[0](...p) * H7[2](...p), D7(...p))), 'F7 partials and D');
const CR7 = [[1, 2], [1, -2], [-1, 2], [-1, -2]].map((p) => classify(F7, p));
assert(CR7.map((c) => `${c.kind}${c.value}`).join() === 'min-18,saddle14,saddle-14,max18', 'four points');

/** Beat 8: f = xy − x² + y. */
const F8 = fn('xy - x^2 + y');
const CR8 = classify(F8, [-1, -2]);
assert(CR8.kind === 'saddle' && CR8.D === -1, 'try-saddles');
const CANDS8 = { '00': [0, 0], 11: [1, 1], m1m2: [-1, -2], 20: [2, 0] };
const SADDLES8 = Object.keys(CANDS8).filter((k) => norm(gradient(F8, CANDS8[k])) < 1e-6 && classify(F8, CANDS8[k]).kind === 'saddle');
assert(SADDLES8.join() === 'm1m2', 'only (−1, −2)');

/** Beat 9: D = 0 at the origin, three different shapes. */
const DZ = [fn('x^4 + y^4'), fn('-x^4 - y^4'), fn('x^3 - 3x y^2')];
const DZ_C = DZ.map((f) => classify(f, [0, 0]));
assert(DZ_C.every((c) => c.D === 0), 'D = 0 at the origin for all three');
assert(DZ[0](0.3, -0.2) > 0 && DZ[1](0.3, -0.2) < 0 && DZ[2](0.3, 0) > 0 && DZ[2](-0.3, 0) < 0, 'min, max, saddle near 0');

// ---------------------------------------------------------------- workout 1: the exam problem

const WO1 = fn('x^3/3 - 3x^2/2 + y^3/3 - 5y^2/2 + 4y');
hessOf(WO1, ['2x - 3', '0', '2y - 5']);
const WO1_PTS = [[0, 1], [0, 4], [3, 1], [3, 4]];
const WO1_C = WO1_PTS.map((p) => classify(WO1, p));
assert(WO1_C.map((c) => c.kind).join() === 'max,saddle,saddle,min', 'wo-classify kinds');
const ptKey = (p) => p.map((v) => String(snap(v)));

// ---------------------------------------------------------------- workout 2: generated

/** A polynomial in x, y as typed text from terms { c, e: [px, py] } (c may be a fraction string). */
function polyText(terms) {
  let out = '';
  for (const { c, e } of terms) {
    if (c === 0) continue;
    const m = e.map((p, i) => (p === 0 ? '' : p === 1 ? XY[i] : `${XY[i]}^${p}`)).filter(Boolean).join(' ');
    const a = Math.abs(c);
    const body = m ? `${a === 1 ? '' : a}${m}` : String(a);
    out += out ? ` ${c < 0 ? '-' : '+'} ${body}` : `${c < 0 ? '-' : ''}${body}`;
  }
  return out || '0';
}
const lin = (a, b, k) => toTex(parse(polyText([{ c: a, e: [1, 0] }, { c: b, e: [0, 1] }, { c: k, e: [0, 0] }]), { vars: XY }));

/** Quadratic ax² + bxy + cy² + dx + ey with its critical point at (p, q). */
function quadItem({ a, b, c, p, q }) {
  const d = -(2 * a * p + b * q);
  const e = -(b * p + 2 * c * q);
  const f = fn(polyText([{ c: a, e: [2, 0] }, { c: b, e: [1, 1] }, { c, e: [0, 2] }, { c: d, e: [1, 0] }, { c: e, e: [0, 1] }]));
  const cr = classify(f, [p, q]);
  assert(cr.D === 4 * a * c - b * b && cr.D !== 0, 'quad D');
  return {
    prompt: `Find and classify every critical point of $$f(x,y) = ${f.tex}.$$ Enter the critical point(s), like \`(1, 2)\`; classify them on paper.`,
    answer: { type: 'points', value: [ptKey([p, q])] },
    hints: [
      `Set both partials to zero: $f_x = ${lin(2 * a, b, d)} = 0$ and $f_y = ${lin(b, 2 * c, e)} = 0$. Two linear equations.`,
      `$Hf = \\begin{bmatrix} ${2 * a} & ${b} \\\\ ${b} & ${2 * c} \\end{bmatrix}$ is constant here, so $D = (${2 * a})(${2 * c}) - ${b < 0 ? `(${b})` : b}^2$.`,
    ],
    solution: [
      `$f_x = ${lin(2 * a, b, d)}$ and $f_y = ${lin(b, 2 * c, e)}$. Setting both to zero gives a linear system with the single solution $${pt([p, q])}$ (eliminate one variable; check: both partials vanish there).`,
      `$Hf = \\begin{bmatrix} ${2 * a} & ${b} \\\\ ${b} & ${2 * c} \\end{bmatrix}$, so $D = (${2 * a})(${2 * c}) - (${b})^2 = ${cr.D}$${cr.D > 0 ? ` and $f_{xx} = ${2 * a}$` : ''}.`,
      `So $${pt([p, q])}$ is a **${KIND_WORD[cr.kind]}**${cr.kind === 'saddle' ? '' : `, with value $f${pt([p, q])} = ${n(cr.value)}$`}.`,
    ],
  };
}
/** x³ − 3p²x + ε(y² − 2qy): critical points (±p, q). */
function cubicItem({ p, q, eps }) {
  const f = fn(polyText([{ c: 1, e: [3, 0] }, { c: -3 * p * p, e: [1, 0] }, { c: eps, e: [0, 2] }, { c: -2 * eps * q, e: [0, 1] }]));
  const pts = [[p, q], [-p, q]];
  const cs = pts.map((P) => classify(f, P));
  const fy = lin(0, 2 * eps, -2 * eps * q);
  return {
    prompt: `Find and classify every critical point of $$f(x,y) = ${f.tex}.$$ Enter the critical point(s), like \`(1, 2), (3, 4)\`; classify them on paper.`,
    answer: { type: 'points', value: pts.map(ptKey) },
    hints: [
      `$f_x = 3x^2 - ${3 * p * p}$ and $f_y = ${fy}$ each involve one variable only.`,
      `$Hf = \\begin{bmatrix} 6x & 0 \\\\ 0 & ${2 * eps} \\end{bmatrix}$, so $D = ${12 * eps}x$: its sign depends on the sign of $x$.`,
    ],
    solution: [
      `$f_x = 3x^2 - ${3 * p * p} = 0$ gives $x = \\pm ${p}$; $f_y = ${fy} = 0$ gives $y = ${q}$. Critical points: $${pt(pts[0])}$ and $${pt(pts[1])}$.`,
      `$Hf = \\begin{bmatrix} 6x & 0 \\\\ 0 & ${2 * eps} \\end{bmatrix}$, $D = ${12 * eps}x$.`,
      ...cs.map((c) => `At $${pt(c.p)}$: $D = ${c.D}$${c.D > 0 ? `, $f_{xx} = ${c.fxx}$` : ''}: a **${KIND_WORD[c.kind]}**${c.kind === 'saddle' ? '' : ` with value $${n(c.value)}$`}.`),
    ],
  };
}
const WO2 = quadItem({ a: 1, b: 1, c: 1, p: 2, q: -1 });
assert(WO2.prompt.includes('x^{2} + x y + y^{2} - 3 x') && classify(fn('x^2 + xy + y^2 - 3x'), [2, -1]).value === -3, 'wo-crit-gen is PLAN\'s');

function generateCrit(rand) {
  if (rand() < 0.3) return cubicItem({ p: rand.pick([1, 2]), q: rand.int(-2, 2), eps: rand.pick([1, -1]) });
  for (;;) {
    const a = rand.nonzero(-3, 3);
    const c = rand.nonzero(-3, 3);
    const b = rand.int(-3, 3);
    if (4 * a * c - b * b === 0) continue;
    const p = rand.int(-3, 3);
    const q = rand.int(-3, 3);
    if (p === 0 && q === 0) continue;
    return quadItem({ a, b, c, p, q });
  }
}

// ---------------------------------------------------------------- scene helpers

const CAM = [-35, 20];

/** The contour map of F1 with its critical points (beats 2, 3, 14). */
function mapF1(s, opts) {
  const p = s.plane({ range: [-2.3, 2.3, -1.3, 3.3], labels: false, names: ['x', 'y'], ...opts });
  const map = p.contours(F1, LEVELS1, { ramp: true, width: 2.5, visible: false });
  return { p, map };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'local-extrema',
  title: 'Local extrema and the second derivative test',
  goals: [
    'Find critical points: $\\nabla f = \\vec 0$ (or undefined); at a local extremum of a differentiable $f$ the tangent plane is horizontal',
    'Build the Hessian $Hf = \\begin{bmatrix}f_{xx}&f_{xy}\\\\f_{yx}&f_{yy}\\end{bmatrix}$ and $D = \\det Hf$; apply the test: $D > 0, f_{xx} > 0$ min; $D > 0, f_{xx} < 0$ max; $D < 0$ saddle; $D = 0$ inconclusive',
    'Solve tangled critical-point systems by factoring, and classify every point',
  ],
  beats: [
    // 1
    {
      id: 'flat-ground',
      title: 'Where the ground goes flat',
      scene(s) {
        const sp = s.space3d({ x: 675, y: 300, size: 380, range: [[-2.2, 2.2], [-1.2, 3.2], [-4.5, 6.5]], aspect: [1, 1, 0.45], floor: { z: -4.5 }, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(F1, { domain: [-2.1, 2.1, -1.1, 3.1], colorBy: 'height', opacity: 0.8, mesh: 8, res: 30, visible: false });
        const Tmin = sp.tangentPlane(S, CR1[0].p, { extent: 0.7, color: C.green, lines: false, visible: false });
        const Tsad = sp.tangentPlane(S, CR1[1].p, { extent: 0.7, color: C.green, lines: false, visible: false });
        const g = sp.gradient(F1, [0, -0.6], { z: -4.5, scale: 0.35, color: C.purple, visible: false });
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${F1.tex}`, { ...L, y: 80, size: 34, visible: false });
        const r1 = s.text('pit: level tangent plane', { ...L, y: 170, size: 30, visible: false });
        const r2 = s.tex('\\nabla f = \\vec 0:\\ \\text{critical point}', { ...L, y: 240, size: 30, color: C.purple, visible: false });
        const r3 = s.text('saddle: level too!', { ...L, y: 320, size: 30, color: C.yellow, visible: false });
        const r4 = s.text('flat is a suspect, not a verdict', { ...L, y: 390, size: 30, color: C.muted, visible: false });
        return { sp, S, Tmin, Tsad, g, hero, r1, r2, r3, r4 };
      },
      steps: [
        {
          say: 'At the bottom of a pit, or the top of a hill, the ground is level. The tangent plane there is horizontal.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write(), o.S.grow({ delay: 300 }));
            await s.all(o.Tmin.draw(), o.r1.fadeIn());
          },
        },
        {
          say: 'A horizontal tangent plane means both partial derivatives are zero: the gradient vanishes. Watch the gradient on the floor shrink to nothing as we slide under the pit. That point is a critical point.',
          do: async (s, o) => {
            await o.g.grow();
            await o.g.moveAt(CR1[0].p, { duration: 2400 });
            await o.g.fadeOut({ duration: 400 });
            await o.r2.write();
          },
        },
        {
          say: 'But here is a saddle, and its tangent plane is level too. So a critical point is a suspect, not a verdict.',
          do: async (s, o) => {
            await s.all(o.Tsad.draw(), o.r3.fadeIn());
            await o.r4.fadeIn();
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 2
    {
      id: 'find-crit',
      title: 'Finding critical points',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 50, w: 450, h: 470, title: `$f = ${F1.tex}$`, visible: false });
        const { p, map } = mapF1(s, { x: 715, y: 300, width: 370, visible: false });
        const dots = CR1.map((c, i) => p.point(c.p, { color: C.ink, visible: false }));
        const tags = CR1.map((c, i) => p.label(c.p, pt(c.p), { size: 32, anchor: i ? 'above left' : 'above right', visible: false }));
        for (const t of tags) Object.assign(t.label.node.style, { background: 'var(--lx-stage)', padding: '0 6px', borderRadius: '8px' }); // legible over contour lines
        return { pad, p, map, dots, tags };
      },
      steps: [
        {
          say: 'Set both partial derivatives equal to zero, and solve the two equations together. Points where a partial derivative doesn\'t exist count as critical too, like the tip of the cone $\\sqrt{x^2 + y^2}${root of x squared plus y squared}; this polynomial has none.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await s.all(o.pad.add(`f_x = ${F1X.tex} = 0`, { tex: true }), o.map.draw({ duration: 900 }));
            await o.pad.add(`f_y = ${F1Y.tex} = 0`, { tex: true });
          },
        },
        {
          say: 'Here they separate. The first says $x^2 = 1${x squared equals one}, so $x = \\pm 1${x equals plus or minus one}. The second says $y = 1${y equals one}.',
          do: async (s, o) => {
            await o.pad.add('x^2 = 1 \\Rightarrow x = \\pm 1', { tex: true, color: 'blue' });
            await o.pad.add('y = 1', { tex: true, color: 'blue' });
          },
        },
        {
          say: 'Two critical points: $(1, 1)${one, one} and $(-1, 1)${minus one, one}. On the contour map, one sits inside closed loops, the other where the contours cross.',
          do: async (s, o) => {
            await o.pad.add(`\\col{green}{${pt(CR1[0].p)},\\ ${pt(CR1[1].p)}}`, { tex: true });
            await s.stagger(o.dots.map((d, i) => () => s.all(d.draw(), o.tags[i].draw())), 500);
          },
        },
      ],
    },

    // 3
    {
      id: 'hessian-test',
      title: 'The second derivative test',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem', y: 100, width: 880, title: false, size: 30,
          body: 'At a critical point, $D = f_{xx}f_{yy} - f_{xy}^2$. $D > 0$: min if $f_{xx} > 0$, max if $f_{xx} < 0$; $D < 0$: saddle; $D = 0$: no conclusion.',
          visible: false,
        });
        const lab = s.tex('Hf =', { x: 60, y: 275, size: 38, anchor: [0, 0.5], visible: false });
        const m = s.matrix([[H1[0].tex, H1[1].tex], [H1[1].tex, H1[2].tex]], { x: 280, y: 275, size: 38, visible: false });
        const L = { x: 50, anchor: [0, 0.5] };
        const rows = CR1.map((c, i) => s.tex(`${pt(c.p)}:\\ D = ${c.D}${c.D > 0 ? `,\\ f_{xx} = ${c.fxx}` : ''}\\ \\Rightarrow\\ \\col{${KIND_COLOR[c.kind]}}{\\text{${c.kind}}}`, { ...L, y: 390 + 65 * i, size: 30, visible: false }));
        const zero = s.tex('D = 0:\\ \\text{the test says nothing}', { ...L, y: 530, size: 30, color: C.muted, visible: false });
        const { p, map } = mapF1(s, { x: 755, y: 375, width: 320, visible: false });
        const glyphs = CR1.map((c) => p.critical(c.p, c.kind, { visible: false }));
        return { card, lab, m, rows, zero, p, map, glyphs };
      },
      steps: [
        {
          say: 'To tell them apart, use second derivatives. Put them in a matrix, the Hessian: here six x, zero, zero, two.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.map.draw({ duration: 700 }));
            await s.all(o.lab.fadeIn(), o.m.fadeIn());
          },
        },
        {
          say: 'Its determinant $D${D} decides. Positive $D${D} with $f_{xx}${f sub x x} positive is a minimum. At $(1,1)${one, one}, $D = 12${D equals twelve} and $f_{xx} = 6${f sub x x equals six}: a minimum, with value $-3${minus three}. Positive $D${D} with $f_{xx}${f sub x x} negative would be a maximum.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(o.rows[0].write(), o.glyphs[0].draw());
          },
        },
        {
          say: 'Negative $D${D} is a saddle. At $(-1,1)${minus one, one}, $D = -12${D equals minus twelve}: a saddle point.',
          do: async (s, o) => {
            await s.all(o.rows[1].write(), o.glyphs[1].draw());
          },
        },
        {
          say: 'And if $D = 0${D equals zero}, the test says nothing at all.',
          do: async (s, o) => {
            await o.zero.fadeIn();
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-hessian',
      kind: 'lab',
      title: 'The second derivative test in the lab',
      say: 'Here is the surface explorer from the lab. It finds every critical point and runs the second derivative test on each one.',
      prompt: 'The lab\u2019s **surface explorer** finds the critical points of $f$ in the window and applies the test with $D = f_{xx} f_{yy} - f_{xy}^2$: the picture shows what a minimum and a saddle look like.',
      tool: 'surface',
      hide: ['dir', 'theta'],
      example: {
        values: { f: 'x^3 - 3x + y^2 - 2y', X: ['-2', '2'], Y: ['-1', '3'], x0: 1, y0: 1, view: '3d', tangent: true, dir: false, crit: true },
        steps: [
          { note: 'The two critical points from the board. At $(1, 1)$ the tangent plane is flat and $D = 12 > 0$ with $f_{xx} = 6 > 0$: a minimum, $f = -3$.' },
          { note: 'Slide to $(-1, 1)$: the plane is flat again, but $D = -12 < 0$. The surface rises one way and falls the other: a saddle.', values: { x0: -1 } },
        ],
      },
      task: {
        prompt: 'Type $f(x, y) = x^4 + y^4 - 4xy$ (or pick **Two wells**) and slide the point onto a **local minimum**.',
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (!Array.isArray(r.critical)) return false;
          if (!h.sameExpr(snap.values.f, 'x^4 + y^4 - 4x y', ['x', 'y'])) return 'Set $f = x^4 + y^4 - 4xy$ first.';
          const p = r.critical.find((q) => Math.hypot(q.x - r.x0, q.y - r.y0) < 0.05);
          if (!p) return 'The point is not on a critical point yet: there $f_x = f_y = 0$ and the tangent plane is flat.';
          if (p.kind !== 'min') return `That critical point is a ${p.kind}, with $D = ${p.D.toFixed(0)}$. Find one where $D > 0$ and $f_{xx} > 0$.`;
          return true;
        },
        hint: '$f_x = 4x^3 - 4y$ and $f_y = 4y^3 - 4x$ give $y = x^3$ and $x = y^3$: the critical points are $(0, 0)$ and $\\pm(1, 1)$.',
        solution: { values: { f: 'x^4 + y^4 - 4x y', X: ['-2', '2'], Y: ['-2', '2'], x0: 1, y0: 1 }, note: 'At $(1, 1)$: $f_{xx} = 12$, $f_{yy} = 12$, $f_{xy} = -4$, so $D = 144 - 16 = 128 > 0$ with $f_{xx} > 0$: a minimum, $f = -2$. $(-1, -1)$ is the other one.' },
        success: '**A local minimum.** $D > 0$ and $f_{xx} > 0$; the origin, with $D = -16$, is the saddle between the two wells.',
      },
    },

    // 4
    {
      id: 'try-classify',
      kind: 'try',
      title: 'Your turn',
      say: 'Compute D, then decide.',
      prompt: `At a critical point of $f$, $f_{xx} = ${T4.fxx}$, $f_{yy} = ${T4.fyy}$ and $f_{xy} = ${T4.fxy}$. The point is:`,
      answer: { type: 'choice', value: ANS4 },
      choices: [
        { id: 'min', label: 'a local minimum', why: `$D = ${D4} > 0$, but $f_{xx} = ${T4.fxx} < 0$: the surface curves down.` },
        { id: 'max', label: 'a local maximum', why: `$D = (${T4.fxx})(${T4.fyy}) - ${T4.fxy}^2 = ${D4} > 0$ and $f_{xx} < 0$.` },
        { id: 'saddle', label: 'a saddle point', why: `$D = ${T4.fxx * T4.fyy} - ${T4.fxy ** 2} = ${D4} > 0$, so not a saddle.` },
        { id: 'none', label: 'the test is inconclusive', why: `Only $D = 0$ is inconclusive; here $D = ${D4}$.` },
      ],
      hint: '$D = f_{xx}f_{yy} - f_{xy}^2$.',
      solution: [
        `$D = f_{xx}f_{yy} - f_{xy}^2 = (${T4.fxx})(${T4.fyy}) - ${T4.fxy}^2 = ${D4}$.`,
        `$D > 0$, so it's a max or a min; $f_{xx} = ${T4.fxx} < 0$, so it's a **local maximum**.`,
      ],
    },

    // 5
    {
      id: 'tangled',
      title: 'A tangled system',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 480, h: 520, title: `$f = ${F5.tex}$`, visible: false });
        const sp = s.space3d({ x: 730, y: 300, size: 300, range: [[-1.3, 1.9], [-1.3, 1.9], [-4, 4]], aspect: [1, 1, 0.3], floor: { z: -4 }, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.surface(F5, { domain: [-1.2, 1.8, -1.2, 1.8], colorBy: 'height', opacity: 0.8, mesh: 8, res: 30, visible: false });
        const marks = CR5.map((c) => {
          const g = sp.group3d({ visible: false });
          sp.point([...c.p, c.value], { color: C.ink, r: 8, parent: g });
          sp.label3d([...c.p, c.value], `\\text{${c.kind}}`, { color: C[KIND_COLOR[c.kind]], size: 30, anchor: 'above', backing: true, parent: g });
          return g;
        });
        return { pad, sp, S, marks };
      },
      steps: [
        {
          say: 'Now a system that doesn\'t separate. For $f = x^3 - 3xy + y^3${f equals x cubed minus three x y plus y cubed}, the partials give $3x^2 = 3y${three x squared equals three y} and $3y^2 = 3x${three y squared equals three x}. Solve the first for $y${y} and substitute.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.sp.draw(), o.S.grow({ delay: 300 }));
            await o.pad.add('3x^2 = 3y,\\ \\ 3y^2 = 3x', { tex: true });
            await o.pad.add('y = x^2 \\Rightarrow x^4 = x', { tex: true });
          },
        },
        {
          say: 'Factor, don\'t divide: $x(x^3 - 1) = 0${x times x cubed minus one equals zero}, so $x = 0${x equals zero} or $x = 1${x equals one}. Dividing by $x${x} would lose the origin.',
          do: async (s, o) => {
            await o.pad.add('x(x^3 - 1) = 0', { tex: true, color: 'blue' });
            await o.pad.add(`\\col{green}{${CR5.map((c) => pt(c.p)).join(',\\ ')}}`, { tex: true });
          },
        },
        {
          say: 'Classify with the Hessian: six x, minus three, minus three, six y. At the origin $D = -9${D equals minus nine}: a saddle. At $(1,1)${one, one}, $D = 27${D equals twenty-seven} and $f_{xx} = 6${f sub x x equals six}: a minimum, of value $-1${minus one}.',
          do: async (s, o) => {
            await o.pad.add(`Hf = \\begin{bmatrix} ${H5[0].tex} & ${H5[1].tex} \\\\ ${H5[1].tex} & ${H5[2].tex} \\end{bmatrix}`, { tex: true });
            for (const c of CR5) await o.pad.add(`D${pt(c.p)} = ${c.D}`, { tex: true, color: 'blue' });
            await s.stagger(o.marks.map((g) => () => g.draw()), 600);
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 6
    {
      id: 'fill-hessian',
      kind: 'blanks',
      title: 'Build the Hessian',
      say: 'Fill in the Hessian. Watch the mixed entry.',
      prompt: `For $f(x,y) = ${F6.tex}$, fill in the Hessian (expressions in $x$ and $y$, typed like \`3x + y\`).`,
      lines: [
        ['Hf = ', {
          matrix: H6TXT.map((row, i) => row.map((v, j) => ({
            id: `h${i}${j}`,
            answer: { type: 'expr', value: v, vars: XY },
            hint: ['Differentiate $f_x$ with respect to $x$.', 'Differentiate $f_x$ with respect to $y$.', 'Differentiate $f_y$ with respect to $x$: the same as $f_{xy}$ (Clairaut).', 'Differentiate $f_y$ with respect to $y$.'][2 * i + j],
          }))),
        }],
      ],
      solution: [
        '$f_x = 2xy + 3 + y$ and $f_y = x^2 + 8y + x$.',
        `$f_{xx} = ${toTex(parse(H6TXT[0][0], { vars: XY }))}$, $f_{xy} = (f_x)_y = ${toTex(parse(H6TXT[0][1], { vars: XY }))}$, $f_{yx} = (f_y)_x = ${toTex(parse(H6TXT[1][0], { vars: XY }))}$ (they agree), $f_{yy} = ${H6TXT[1][1]}$.`,
      ],
    },

    // 7
    {
      id: 'four-points',
      title: 'Four critical points',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const hero = s.tex(`f = ${F7.tex}`, { ...L, y: 70, size: 34, visible: false });
        const r1 = s.tex(`f_x = ${F7X.tex},\\ \\ f_y = ${F7Y.tex}`, { ...L, y: 130, size: 30, visible: false });
        const r2 = s.tex('x = \\pm 1,\\ \\ y = \\pm 2', { ...L, y: 180, size: 30, color: C.blue, visible: false });
        const r3 = s.tex(`Hf = \\begin{bmatrix} ${H7[0].tex} & ${H7[1].tex} \\\\ ${H7[1].tex} & ${H7[2].tex} \\end{bmatrix},\\ \\ D = ${D7.tex}`, { ...L, y: 250, size: 30, visible: false });
        const rows = CR7.map((c, i) => s.tex(`${pt(c.p)}:\\ D = ${c.D}\\ \\Rightarrow\\ \\col{${KIND_COLOR[c.kind]}}{\\text{${c.kind}}}\\ (${c.value})`, { ...L, y: 335 + 55 * i, size: 30, visible: false }));
        const sp = s.space3d({ x: 728, y: 290, size: 320, range: [[-2.3, 2.3], [-3.2, 3.2], [-22, 22]], aspect: [1, 1, 0.1], ticks: 0, yaw: CAM[0], pitch: 30, visible: false });
        const S = sp.surface(F7, { domain: [-2.2, 2.2, -3.1, 3.1], colorBy: 'height', opacity: 0.8, mesh: 8, res: 30, visible: false });
        const dots = (kind) => CR7.map((c) => {
          const g = sp.group3d({ visible: false });
          sp.point([...c.p, c.value], { color: kind ? C[KIND_COLOR[c.kind]] : C.ink, r: 8, parent: g });
          return g;
        });
        const marks = dots(false);
        const kmarks = dots(true);
        return { hero, r1, r2, r3, rows, sp, S, marks, kmarks };
      },
      steps: [
        {
          say: 'For $f = x^3 + y^3 - 3x - 12y${f equals x cubed plus y cubed minus three x minus twelve y}, each partial involves one variable: $x = \\pm 1${x equals plus or minus one} and $y = \\pm 2${y equals plus or minus two}. That\'s four combinations, four critical points.',
          do: async (s, o) => {
            await s.all(o.hero.write(), o.sp.draw(), o.S.grow({ delay: 300 }));
            await o.r1.write();
            await s.all(o.r2.write(), s.stagger(o.marks.map((g) => () => g.draw()), 250));
          },
        },
        {
          say: 'The Hessian is diagonal, so $D${D} is just the product, $36xy${thirty-six x y}: positive when $x${x} and $y${y} have the same sign.',
          do: async (s, o) => {
            await o.r3.write();
          },
        },
        {
          say: 'One minimum, at $(1, 2)${one, two}. One maximum, at $(-1, -2)${minus one, minus two}. And two saddles.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r, i) => () => s.all(r.write({ duration: 700 }), o.kmarks[i].draw())), 600);
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'try-saddles',
      kind: 'try',
      title: 'Select ALL',
      say: 'Exam style. Find the critical points first, then pick the saddles.',
      prompt: `$f(x,y) = ${F8.tex}$. Select **ALL** saddle points of $f$.`,
      answer: { type: 'multi', value: SADDLES8 },
      choices: [
        { id: 'none', label: 'There are no saddle points.', why: `$(-1,-2)$ is critical and $D = ${CR8.D} < 0$ there.` },
        { id: '00', label: '$(0, 0)$', why: '$f_y = x + 1 = 1 \\ne 0$ at the origin: not even a critical point.' },
        { id: '11', label: '$(1, 1)$', why: '$f_x = y - 2x = -1 \\ne 0$: not a critical point.' },
        { id: 'm1m2', label: '$(-1, -2)$', why: `The only critical point, and $D = ${CR8.D} < 0$: a saddle.` },
        { id: '20', label: '$(2, 0)$', why: '$f_y = x + 1 = 3 \\ne 0$: not a critical point.' },
      ],
      hint: '$\\nabla f = \\langle y - 2x,\\ x + 1\\rangle$. Where is it zero?',
      solution: [
        '$\\nabla f = \\langle y - 2x,\\ x + 1\\rangle = \\vec 0$ gives $x = -1$, then $y = 2x = -2$: the only critical point is $(-1, -2)$.',
        `$Hf = \\begin{bmatrix} ${CR8.fxx} & ${CR8.fxy} \\\\ ${CR8.fxy} & ${CR8.fyy} \\end{bmatrix}$, $D = (${CR8.fxx})(${CR8.fyy}) - ${CR8.fxy}^2 = ${CR8.D} < 0$: a saddle point.`,
      ],
    },

    // 9
    {
      id: 'd-zero',
      title: 'When D = 0',
      scene(s) {
        const xs = [185, 480, 775];
        const sps = DZ.map((f, i) => {
          const sp = s.space3d({ x: xs[i], y: 270, size: 240, range: [[-1.3, 1.3], [-1.3, 1.3], [-2, 2]], aspect: 'cube', ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
          const S = sp.surface(f, { domain: { disk: 1.2 }, colorBy: 'height', opacity: 0.85, mesh: 8, res: 28, visible: false });
          return { sp, S };
        });
        const eqs = DZ.map((f, i) => s.tex(`f = ${f.tex}`, { x: xs[i], y: 60, size: 30, visible: false }));
        const ds = s.tex('D(0,0) = 0\\ \\text{ for all three}', { x: 480, y: 515, size: 32, color: C.muted, visible: false });
        const caps = ['min', 'max', 'saddle'].map((k, i) => s.tex(`\\col{${KIND_COLOR[k]}}{\\text{${k === 'saddle' ? 'monkey saddle' : k}}}`, { x: xs[i], y: 450, size: 32, visible: false }));
        const stamp = s.stamp('the test is silent', { x: 480, y: 515, size: 30, color: 'yellow', rotate: -3 });
        return { sps, eqs, ds, caps, stamp };
      },
      steps: [
        {
          say: 'Three functions, and at the origin all three have $D = 0${D equals zero}.',
          do: async (s, o) => {
            await s.all(...o.sps.map((q) => q.sp.draw()), ...o.eqs.map((e) => e.write()));
            await o.ds.fadeIn();
          },
        },
        {
          say: 'But the first is a minimum, the second a maximum, and the third a monkey saddle, with three valleys and three ridges.',
          do: async (s, o) => {
            for (const [i, q] of o.sps.entries()) await s.all(q.S.grow({ duration: 1100 }), o.caps[i].fadeIn({ delay: 500 }));
          },
        },
        {
          say: 'So $D = 0${D equals zero} is no verdict. Look at the function itself near the point.',
          do: async (s, o) => {
            await o.ds.fadeOut({ duration: 300 });
            await o.stamp.slam();
            await s.all(...o.sps.map((q) => q.sp.orbit(45, 4000)));
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-divide',
      title: 'The trap: dividing by a variable',
      scene(s) {
        const L = { x: 50, anchor: [0, 0.5] };
        const e0 = s.tex('x^4 = x', { ...L, y: 90, size: 40, visible: false });
        const bad = s.tex('\\text{divide by } x:\\ x^3 = 1 \\Rightarrow x = 1', { ...L, y: 175, size: 32, color: C.yellow, visible: false });
        const lost = s.text('lost: x = 0, the saddle at the origin', { ...L, y: 255, size: 30, color: C.red, visible: false });
        const good = s.tex('x^4 - x = x(x^3 - 1) = 0', { ...L, y: 360, size: 36, visible: false });
        const good2 = s.tex('\\Rightarrow x = 0 \\text{ or } x = 1\\ \\col{green}{\\checkmark}', { ...L, y: 430, size: 34, visible: false });
        const p = s.plane({ x: 740, y: 300, width: 340, range: [-1.4, 1.9, -1.4, 1.9], labels: false, names: ['x', 'y'], visible: false });
        const map = p.contours(F5, [-0.8, -0.5, 0, 0.5, 1.5, 3], { ramp: true, width: 2.5, visible: false });
        const gMin = p.critical(CR5[1].p, 'min', { label: '\\text{min}', visible: false });
        const gSad = p.critical(CR5[0].p, 'saddle', { label: '\\text{saddle}', visible: false });
        return { e0, bad, lost, good, good2, p, map, gMin, gSad };
      },
      steps: [
        {
          say: 'Here\'s the trap. From $x^4 = x${x to the fourth equals x}, it\'s tempting to cancel an $x${x} and get $x^3 = 1${x cubed equals one}: so $x = 1${x equals one}, and the only critical point is $(1, 1)${one, one}.',
          do: async (s, o) => {
            await s.all(o.e0.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await s.all(o.bad.write(), o.map.draw({ duration: 900 }));
            await o.gMin.draw();
          },
        },
        {
          say: 'Dividing by $x${x} silently assumed $x${x} isn\'t zero. You lose the solution $x = 0${x equals zero}, and with it the saddle at the origin. Factor instead, and both solutions stay.',
          do: async (s, o) => {
            await s.all(o.gSad.draw(), o.lost.fadeIn());
            await s.strike(o.bad, { color: 'red' });
            await o.good.write();
            await o.good2.write();
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-classify',
      kind: 'workout',
      title: 'An exam problem',
      say: 'This is a written problem from the exam. Gradient, Hessian, critical points, classification.',
      prompt: `Let $$f(x,y) = ${WO1.tex}.$$ (a) Find $\\nabla f$. (b) Find $Hf$. (c) Find all critical points. (d) Classify each one. Enter the critical points from (c), like \`(1, 2), (3, 4)\`; write the rest on paper.`,
      answer: { type: 'points', value: WO1_PTS.map(ptKey) },
      hints: [
        'Both partials factor: $f_x = x^2 - 3x$ and $f_y = y^2 - 5y + 4$.',
        '$Hf$ is diagonal, so $D = (2x - 3)(2y - 5)$.',
      ],
      solution: [
        '(a) $\\nabla f = \\langle x^2 - 3x,\\ y^2 - 5y + 4\\rangle = \\langle x(x - 3),\\ (y - 1)(y - 4)\\rangle$.',
        '(b) $Hf = \\begin{bmatrix} 2x - 3 & 0 \\\\ 0 & 2y - 5 \\end{bmatrix}$.',
        `(c) $x = 0$ or $3$, $y = 1$ or $4$: the four points ${WO1_PTS.map((p) => `$${pt(p)}$`).join(', ')}.`,
        `(d) $D = (2x - 3)(2y - 5)$. ${WO1_C.map((c) => `$${pt(c.p)}$: $D = ${c.D}$${c.D > 0 ? `, $f_{xx} = ${c.fxx}$` : ''}, **${KIND_WORD[c.kind]}**`).join('; ')}.`,
      ],
      rubric: [
        '(a) 2 pts: $\\nabla f = \\langle x^2 - 3x,\\ y^2 - 5y + 4\\rangle$',
        '(b) 2 pts: $Hf = \\begin{bmatrix} 2x - 3 & 0 \\\\ 0 & 2y - 5 \\end{bmatrix}$',
        '(c) 2 pts: $(0,1), (0,4), (3,1), (3,4)$',
        '(d) 4 pts: $(0,1)$ max, $(0,4)$ saddle, $(3,1)$ saddle, $(3,4)$ min',
      ],
    },

    // 12
    {
      id: 'wo-crit-gen',
      kind: 'workout',
      title: 'Work it out',
      say: 'One more: find the critical points, then classify them.',
      ...WO2,
      generate: generateCrit,
    },

    // 13
    {
      id: 'cp-second-test',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what does the sign of D tell you about the shape?',
      prompt: 'What does the sign of $D = f_{xx}f_{yy} - f_{xy}^2$ tell you about the shape of the graph near a critical point?',
      points: [
        '$D > 0$: the surface curves the same way in every direction, a bowl or a dome.',
        'Then $f_{xx}$ picks which: positive is a bowl (local min), negative a dome (local max).',
        '$D < 0$: it curves up in some directions and down in others: a saddle.',
        '$D = 0$: the quadratic part doesn\'t decide; look at the function itself.',
      ],
    },

    // 14
    {
      id: 'summary-extrema',
      title: 'What you have now',
      scene(s) {
        const L = { x: 50, anchor: [0, 0.5] };
        const r1 = s.tex('\\nabla f = \\vec 0 \\text{ or undefined}', { ...L, y: 120, size: 34, visible: false });
        const r2 = s.tex('D = f_{xx}f_{yy} - f_{xy}^2', { ...L, y: 205, size: 34, visible: false });
        const r2b = s.tex('D > 0:\\ \\text{min or max}', { ...L, y: 272, size: 30, color: C.muted, visible: false });
        const r2c = s.tex('D < 0:\\ \\text{saddle};\\ \\ D = 0:\\ \\text{no verdict}', { ...L, y: 322, size: 30, color: C.muted, visible: false });
        const r3 = s.text('Factor, never divide.', { ...L, y: 415, size: 32, color: C.yellow, visible: false });
        const next = s.text('Next: a review, then global extrema', { ...L, y: 490, size: 30, color: C.muted, visible: false });
        const { p, map } = mapF1(s, { x: 785, y: 300, width: 270, visible: false });
        const glyphs = CR1.map((c) => p.critical(c.p, c.kind, { visible: false }));
        return { r1, r2, r2b, r2c, r3, next, p, map, glyphs };
      },
      steps: [
        {
          say: 'Critical points are where the gradient is zero or undefined: set both partials to zero and solve.',
          do: async (s, o) => {
            await s.all(o.r1.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 600 }));
            await o.map.draw({ duration: 800 });
          },
        },
        {
          say: 'The Hessian\'s determinant classifies them: minimum, maximum, or saddle, and no verdict when it is zero.',
          do: async (s, o) => {
            await s.all(o.r2.write(), o.r2b.fadeIn({ delay: 500 }), o.r2c.fadeIn({ delay: 800 }));
            await s.stagger(o.glyphs.map((g) => () => g.draw()), 400);
          },
        },
        {
          say: 'And when you solve, factor, never divide. Next: a review, and then global extrema on closed regions.',
          do: async (s, o) => {
            await o.r3.fadeIn();
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
