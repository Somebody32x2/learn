/**
 * Lecture 1 · Points, planes, and cylinders in R³ (Workbook 1.1). Design: calc3/PLAN.md § 1.
 * Every equation is typed once as text and read with core/expr.js (callable + TeX); intercepts, radii and keys are
 * computed from it below and checked at import, so the picture, the formula beside it and the answer cannot drift.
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
  if (!ok) throw new Error(`r3-graphing.js: ${what}`);
}
const near = (a, b) => Math.abs(a - b) < 1e-9;
const SAMPLES = linspace(-2, 2, 9);
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

/** 'ax + by + cz' from coefficients (1 → x, −1 → −x, 0 → dropped). */
function linTex(coefs, names = XYZ) {
  let out = '';
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const mag = Math.abs(c) === 1 ? '' : String(Math.abs(c));
    out += out ? (c < 0 ? ' - ' : ' + ') : c < 0 ? '-' : '';
    out += mag + names[i];
  });
  return out;
}

/** Camera conventions (PLAN): the default view. */
const CAM = [-35, 20];
/** Slice colours, as in `slices`: a plane x = c teal, a plane y = c orange; z = c blue. */
const XC = C.teal;
const YC = C.orange;
const ZC = C.blue;
const AXIS_COLORS = [C.orange, C.teal, C.blue]; // walking along x, then y, then z (the coordinate box)

// ---------------------------------------------------------------- data

/** Beat 2: the two points. */
const PT = [2, 4, 3];
const QT = [-2, 4, 4];

/** Beat 3: the three planes "one coordinate = 2". */
const LEVEL = 2;

/** Beat 5: 4x + 3y + 2z = 12 by its intercepts. */
const PL = fn('4x + 3y + 2z', XYZ);
const PL_D = 12;
const PL_COEF = [PL(1, 0, 0), PL(0, 1, 0), PL(0, 0, 1)];
const PL_INT = PL_COEF.map((c) => PL_D / c); // 3, 4, 6
PL_INT.forEach((a, i) => {
  const p = [0, 0, 0];
  p[i] = a;
  assert(near(PL(...p), PL_D), `intercept ${i}`);
});
/** Its trace in the floor (z = 0) and a point of the plane beyond the triangle, for the "goes on forever" patch. */
const PL_CENTER = PL_INT.map((a) => a / 3);
assert(near(PL(...PL_CENTER), PL_D), 'centroid lies on the plane');
/** The plane as a graph z = (D − 4x − 3y)/2, drawn faintly across the whole box. */
const PL_Z = (x, y) => (PL_D - PL(x, y, 0)) / PL_COEF[2];
assert(SAMPLES.every((x) => near(PL(x, 1, PL_Z(x, 1)), PL_D)), 'plane as a graph');

/** Beat 6: x + y = 1, z free. */
const MV = fn('x + y');
const MV_D = 1;
const MV_ENDS = [[3, MV_D - 3], [-2, MV_D + 2]];
assert(MV_ENDS.every(([x, y]) => near(MV(x, y), MV_D)), 'x + y = 1 floor segment');
const MV_STOPS = [1, 2, -1, -2];
/** Its two floor intercepts, listed on stage as sample points (x, y, z) with z free. */
const MV_PTS = [[MV_D / MV(1, 0), 0], [0, MV_D / MV(0, 1)]];
assert(MV_PTS.every(([x, y]) => near(MV(x, y), MV_D)), 'x + y = 1 sample points');

/** Beat 7: 2x + y + 3z = 6. */
const FI = fn('2x + y + 3z', XYZ);
const FI_D = 6;
const FI_COEF = [FI(1, 0, 0), FI(0, 1, 0), FI(0, 0, 1)];
const FI_INT = FI_COEF.map((c) => FI_D / c); // 3, 6, 2

/** Beat 8: three generalized cylinders. */
const CIRC = fn('x^2 + y^2');
const CIRC_R = bisect((r) => CIRC(r, 0) - 1, 0, 5); // 1
const PARAB = fn('y^2', ['y']);
const WAVE = fn('sin(x)', ['x']);
const PAR_S = 1.7; // the parabola is drawn for |y| ≤ 1.7
const SWEEP = 2.2; // half-length of each sweep

/** Beat 9: x² + z² = 4, and the paraboloid offered as a distractor. */
const TC = fn('x^2 + z^2', ['x', 'z']);
const TC_R = bisect((r) => TC(r, 0) - 4, 0, 5); // 2
assert(SAMPLES.every((t) => near(TC(TC_R * Math.cos(t), TC_R * Math.sin(t)), 4)), 'x^2 + z^2 = 4 circle');
const TC_PB = fn('x^2 + y^2 - 2');
const TC_H = 1.5; // half-length of each cylinder in the three small pictures

/** Beat 12 (explain): z = y² does not depend on x. */
const CP = fn('y^2');
assert(SAMPLES.every((x) => SAMPLES.every((y) => near(CP(x, y), CP(0, y)))), 'z = y^2 ignores x');

// ---------------------------------------------------------------- workout: a plane from its intercepts

/** The plane with intercepts a, b, c (nonzero integers): (L/a)x + (L/b)y + (L/c)z = L with L = lcm(|a|, |b|, |c|). */
function planeItem([a, b, c]) {
  const L = lcm(lcm(a, b), c);
  const coefs = [L / a, L / b, L / c];
  const eq = `${linTex(coefs)} = ${L}`;
  const f = (x, y, z) => coefs[0] * x + coefs[1] * y + coefs[2] * z;
  const ints = coefs.map((k) => L / k);
  assert(ints.every((v, i) => near(v, [a, b, c][i])) && near(f(a, 0, 0), L) && near(f(0, b, 0), L) && near(f(0, 0, c), L), `plane item ${a}, ${b}, ${c}`);
  const neg = ints.map((v, i) => (v < 0 ? XYZ[i] : null)).filter(Boolean);
  const where = { x: 'behind the yz-plane', y: 'left of the xz-plane', z: 'below the floor' };
  return {
    prompt: `Sketch the plane $${eq}$ by its intercepts. Enter the $x$-, $y$- and $z$-intercepts in that order, as $\\langle a, b, c\\rangle$.`,
    answer: { type: 'vector', value: ints.map(String) },
    hints: [
      'On the $x$-axis, $y = z = 0$. Set them to zero and solve for $x$; do the same for the other two axes.',
      'A negative coefficient gives a negative intercept: that corner of the triangle sits on the negative half of its axis.',
    ],
    solution: [
      ...ints.map((v, i) => {
        const others = XYZ.filter((_, j) => j !== i);
        return `On the ${XYZ[i]}-axis, $${others[0]} = ${others[1]} = 0$: $${linTex(coefs.map((k, j) => (j === i ? k : 0)))} = ${L}$, so $${XYZ[i]} = ${n(v)}$.`;
      }),
      `The intercepts are $(${n(ints[0])}, 0, 0)$, $(0, ${n(ints[1])}, 0)$ and $(0, 0, ${n(ints[2])})$. Connect them: the three segments are the traces in the coordinate planes, and the triangle is the piece of the plane you draw.`,
      ...(neg.length ? [`A negative intercept sits on the negative half of its axis: ${neg.map((v) => `the ${v}-intercept is ${where[v]}`).join(', and ')}. The triangle still joins the three points, it just reaches across to that side.`] : []),
      `Check: substituting each of the three points into $${linTex(coefs)}$ gives $${L}$ $\\checkmark$.`,
    ],
  };
}
const WO_BASE = [3, 4, -6];
const WO_PLANE = planeItem(WO_BASE);
assert(WO_PLANE.prompt.includes('4x + 3y - 2z = 12'), "wo-plane-graph is PLAN's 4x + 3y − 2z = 12");
const WO_CHOICES = [1, 2, 3, 4, 5, 6].flatMap((v) => [v, -v]);

// ---------------------------------------------------------------- shared scene builders

/** A ring of points (a circle of radius r around the z-axis at height z). */
const ring = (r, z = 0, m = 72) => Array.from({ length: m + 1 }, (_, i) => [r * Math.cos((TAU * i) / m), r * Math.sin((TAU * i) / m), z]);

/** Beats 8, 10, 13: the cylinder x² + y² = 1 grown from the floor circle (two halves: up and down). */
function cylinderHalves(sp, { lo = -1.3, hi = 3.2, opacity = 0.55, visible = false } = {}) {
  const up = sp.parametric(P.cylinder({ r: CIRC_R, h: [0, hi] }), { color: C.blue, opacity, mesh: [12, 4], res: [36, 6], visible });
  const dn = sp.parametric(P.cylinder({ r: CIRC_R, h: [lo, 0] }), { color: C.blue, opacity, mesh: [12, 2], res: [36, 4], along: '-v', visible });
  return [up, dn];
}

/** A surface swept from x = 0 (or y = 0) both ways: [the half toward +, the half toward −]. */
function sweptHalves(sp, curve, along, { s, color = C.blue, opacity = 0.6, visible = false } = {}) {
  const mk = (extent, dir) => sp.parametric(P.genCylinder({ curve, s, along, extent }), { color, opacity, mesh: [10, 4], res: [36, 6], along: dir, visible });
  return [mk([0, SWEEP], 'v'), mk([-SWEEP, 0], '-v')];
}

/** Left column, left-anchored text. */
const L = { x: 50, anchor: [0, 0.5] };
/** Beat 8: the two left-column lines for a cylinder missing variable v. */
const MISS = (v) => [`\\text{missing: } ${v}`, `\\Rightarrow\\ \\text{sweep along } ${v}`];

// ---------------------------------------------------------------- the lecture

export default {
  id: 'r3-graphing',
  title: 'Points, planes, and cylinders in R³',
  goals: [
    'Read and draw right-handed coordinates in $\\mathbb{R}^3$; plot a point with its coordinate box',
    'Graph simple planes ($z = 2$, $y = 2$, $x + y = 1$) and general planes $Ax + By + Cz = D$ from intercepts and traces',
    'Recognize a generalized cylinder: an equation missing a variable is a plane curve swept along that axis',
  ],
  beats: [
    // 1
    {
      id: 'hello-r3',
      title: 'A third direction',
      scene(s) {
        const sp = s.space3d({ x: 590, y: 285, size: 400, range: 3, floor: true, visible: false });
        const E = 2.6;
        const floor = sp.quad([[-E, -E, 0], [E, -E, 0], [E, E, 0], [-E, E, 0]], { color: ZC, opacity: 0.22, visible: false });
        const xz = sp.quad([[-E, 0, -E], [E, 0, -E], [E, 0, E], [-E, 0, E]], { color: YC, opacity: 0.22, visible: false });
        const yz = sp.quad([[0, -E, -E], [0, E, -E], [0, E, E], [0, -E, E]], { color: XC, opacity: 0.22, visible: false });
        const names = [
          [[E, E, 0], 'xy\\text{-plane}', ZC],
          [[E, 0, E], 'xz\\text{-plane}', YC],
          [[0, E, E], 'yz\\text{-plane}', XC],
        ].map(([p, t, c]) => sp.label3d(p, t, { color: c, size: 32, backing: true, visible: false }));
        const arcPts = Array.from({ length: 41 }, (_, i) => {
          const t = 0.12 + ((Math.PI / 2 - 0.24) * i) / 40;
          return [1.5 * Math.cos(t), 1.5 * Math.sin(t), 0.02];
        });
        const curl = sp.path(arcPts, { color: C.yellow, width: 5, arrowAt: [1], visible: false });
        const thumb = sp.vector([0, 0, 2.4], { color: C.yellow, width: 6, visible: false });
        const hero = s.tex('\\mathbb{R}^3 = \\{(x, y, z)\\}', { ...L, y: 70, size: 40, visible: false });
        const rule = s.text('right-handed: curl x toward y, thumb up along z', { ...L, y: 545, size: 30, color: C.yellow, visible: false });
        const oct = s.text('three planes, eight octants', { ...L, y: 545, size: 30, color: C.muted, visible: false });
        return { sp, floor, xz, yz, names, curl, thumb, hero, rule, oct };
      },
      steps: [
        {
          say: 'In the plane you had two directions, $x${x} and $y${y}. Space adds a third, $z${z}, pointing straight up out of the floor. A point is now a list of three numbers.',
          do: async (s, o) => {
            await s.all(o.sp.draw({ duration: 1400 }), o.hero.write());
          },
        },
        {
          say: 'We always use right-handed axes. Curl the fingers of your right hand from the x-axis toward the y-axis, and your thumb points up the positive z-axis.',
          do: async (s, o) => {
            await o.curl.draw({ duration: 1300 });
            await s.all(o.thumb.grow({ duration: 900 }), o.rule.fadeIn());
          },
        },
        {
          say: 'Now turn the picture. The floor is the xy-plane, and the two walls are the xz-plane and the yz-plane. Together they cut space into eight octants.',
          do: async (s, o) => {
            await s.all(o.curl.fadeOut(), o.thumb.fadeOut(), o.rule.fadeOut());
            for (const [i, m] of [o.floor, o.xz, o.yz].entries()) await s.all(m.fadeIn({ shift: [0, 0], duration: 600 }), o.names[i].fadeIn({ duration: 600 }));
            await s.all(o.oct.fadeIn(), o.sp.orbit(60, 5000));
          },
        },
      ],
    },

    // 2
    {
      id: 'plot-point',
      title: 'Plotting a point',
      scene(s) {
        const sp = s.space3d({ x: 630, y: 280, size: 380, range: [[-3, 3], [-1, 5], [0, 5]], floor: true, visible: false });
        const cornersOf = (p) => [[0, 0, 0], [p[0], 0, 0], [p[0], p[1], 0], p];
        const legs = (p, colors) => {
          const corners = cornersOf(p);
          return [0, 1, 2].map((i) => sp.segment(corners[i], corners[i + 1], { color: colors[i], width: 4, dash: true, visible: false }));
        };
        const pLegs = legs(PT, AXIS_COLORS);
        // each leg's length at its midpoint, pushed to the side away from the box (x-leg: away from y = PT[1]; y-leg: away from the y-axis; z-leg: away from the xz-plane)
        const pc = cornersOf(PT);
        const mids = [0, 1, 2].map((i) => pc[i].map((v, k) => (v + pc[i + 1][k]) / 2));
        const aways = [[mids[0][0], PT[1], 0], [0, mids[1][1], 0], [PT[0], 0, mids[2][2]]];
        const pTags = mids.map((m, i) => sp.label3d(m, String(PT[i]), { color: AXIS_COLORS[i], size: 30, away: aways[i], gap: 14, backing: true, visible: false }));
        const pDot = sp.point(PT, { color: C.ink, label: 'P', visible: false });
        const pRect = sp.segment([0, PT[1], 0], [PT[0], PT[1], 0], { color: C.muted, width: 3, dash: true, visible: false });
        const qLegs = legs(QT, [C.red, C.red, C.red]);
        const qDot = sp.point(QT, { color: C.red, label: 'Q', visible: false });
        const hero = s.tex(`P = (\\col{orange}{${PT[0]}}, \\col{teal}{${PT[1]}}, \\col{blue}{${PT[2]}})`, { ...L, y: 90, size: 44, visible: false });
        const rows = [
          `\\col{orange}{${PT[0]}} \\text{ along } x`,
          `\\col{teal}{${PT[1]}} \\text{ parallel to } y`,
          `\\col{blue}{${PT[2]}} \\text{ up, parallel to } z`,
        ].map((t, i) => s.tex(t, { ...L, y: 175 + 60 * i, size: 34, visible: false }));
        const q = s.tex(`\\col{red}{Q = (${QT.join(', ')})}`, { ...L, y: 420, size: 40, visible: false });
        const qNote = s.text('negative $x$: walk backward', { ...L, y: 480, size: 30, color: C.muted, visible: false });
        return { sp, pLegs, pTags, pDot, pRect, qLegs, qDot, hero, rows, q, qNote };
      },
      steps: [
        {
          say: 'To place the point two, four, three, start at the origin and walk two units along the x-axis.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await s.all(o.pLegs[0].draw({ duration: 900 }), o.rows[0].write(), o.pTags[0].draw({ delay: 500 }));
          },
        },
        {
          say: 'Then four units parallel to the y-axis. You are still on the floor.',
          do: async (s, o) => {
            await s.all(o.pLegs[1].draw({ duration: 900 }), o.rows[1].write(), o.pTags[1].draw({ delay: 500 }));
          },
        },
        {
          say: 'Then three units straight up, and there is the point. The dashed box is what makes a 3D sketch readable: a dot on its own could be anywhere along your line of sight.',
          do: async (s, o) => {
            await s.all(o.pLegs[2].draw({ duration: 900 }), o.rows[2].write(), o.pTags[2].draw({ delay: 500 }));
            await o.pDot.draw();
            await o.pRect.draw({ duration: 600 });
          },
        },
        {
          say: 'Negative coordinates go the other way. For minus two, four, four, walk two units backward along the x-axis, behind the yz-plane, then four along y and four up.',
          do: async (s, o) => {
            await o.q.write();
            for (const leg of o.qLegs) await leg.draw({ duration: 700 });
            await s.all(o.qDot.draw(), o.qNote.fadeIn());
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 3
    {
      id: 'simple-planes',
      title: 'Setting one coordinate',
      scene(s) {
        const sp = s.space3d({ x: 630, y: 290, size: 380, range: 3, floor: true, visible: false });
        const E = 2.6;
        const zP = sp.plane({ normal: [0, 0, 1], d: LEVEL }, { extent: E, color: ZC, opacity: 0.35, visible: false });
        const yP = sp.plane({ normal: [0, 1, 0], d: LEVEL }, { extent: E, color: YC, opacity: 0.35, visible: false });
        const xP = sp.plane({ normal: [1, 0, 0], d: LEVEL }, { extent: E, color: XC, opacity: 0.35, visible: false });
        const dot = sp.point([1.5, -1.8, LEVEL], { color: C.ink, r: 8, visible: false });
        const eq = s.tex(`\\col{blue}{z = ${LEVEL}}`, { ...L, y: 90, size: 46, visible: false });
        const set = s.tex(`\\{(x, y, ${LEVEL})\\}`, { ...L, y: 165, size: 38, visible: false });
        const desc = s.text('$x$ and $y$ are free: a horizontal plane', { ...L, y: 250, size: 30, width: 380, align: 'left', color: C.green, visible: false });
        const card = s.defCard({
          kind: 'note',
          title: 'In R³',
          x: 220,
          y: 440,
          width: 360,
          body: 'One equation in $x, y, z$ usually cuts out a **surface**, not a curve.',
          visible: false,
        });
        return { sp, zP, yP, xP, dot, eq, set, desc, card };
      },
      steps: [
        {
          say: 'The equation $z = 2${z equals two} says nothing about $x${x} or $y${y}. So every point at height two qualifies, wherever it is over the floor: a horizontal plane.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.eq.write());
            await s.all(o.zP.fadeIn({ shift: [0, 0] }), o.set.write());
            await o.dot.draw();
            await o.dot.moveTo([-1.8, 1.6, LEVEL], { duration: 1300 });
            await s.all(o.dot.moveTo([1.2, 2, LEVEL], { duration: 900 }), o.desc.fadeIn());
          },
        },
        {
          say: 'Now $y = 2${y equals two}. This time $x${x} and $z${z} are free, so it is a wall, standing parallel to the xz-plane, two units out along the y-axis.',
          do: async (s, o) => {
            await s.all(o.zP.fadeOut(), o.dot.fadeOut(), o.desc.fadeOut());
            await s.all(o.eq.swap(`\\col{orange}{y = ${LEVEL}}`), o.set.swap(`\\{(x, ${LEVEL}, z)\\}`), o.yP.fadeIn({ shift: [0, 0] }));
            o.desc.setText('$x$ and $z$ are free: a wall parallel to the xz-plane');
            await o.desc.fadeIn();
          },
        },
        {
          say: 'And $x = 2${x equals two} is the other wall, parallel to the yz-plane. Notice the pattern: in space, a single equation usually cuts out a surface, not a curve.',
          do: async (s, o) => {
            await s.all(o.yP.fadeOut(), o.desc.fadeOut());
            await s.all(o.eq.swap(`\\col{teal}{x = ${LEVEL}}`), o.set.swap(`\\{(${LEVEL}, y, z)\\}`), o.xP.fadeIn({ shift: [0, 0] }));
            await o.card.reveal();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-y2',
      kind: 'try',
      title: 'Your turn',
      say: 'Quick check. In space, what kind of set does this one equation describe?',
      prompt: `What is the set $y = ${LEVEL}$ in $\\mathbb{R}^3$?`,
      answer: { type: 'choice', value: 'plane' },
      choices: [
        { id: 'line', label: 'A line', why: 'In the xy-plane it would be a line; in $\\mathbb{R}^3$, $x$ and $z$ are still free.' },
        { id: 'plane', label: 'A plane', why: `$x$ and $z$ are free and $y$ is fixed: a plane parallel to the xz-plane, ${LEVEL} units out along the y-axis.` },
        { id: 'point', label: 'A point', why: 'A point needs all three coordinates fixed.' },
      ],
      hint: 'Which coordinates are still free?',
      solution: [
        `The set is $\\{(x, ${LEVEL}, z) : x, z \\text{ any real numbers}\\}$.`,
        `Two free coordinates sweep out a **plane**: the wall parallel to the xz-plane that crosses the y-axis at $y = ${LEVEL}$.`,
      ],
    },

    // 5
    {
      id: 'planes-intercepts',
      title: 'A general plane from its intercepts',
      scene(s) {
        const R = [[-0.6, 4.2], [-0.6, 5.2], [-0.6, 6.8]];
        const sp = s.space3d({ x: 680, y: 305, size: 350, range: R, floor: true, visible: false });
        const g = sp.planeIntercepts(...PL_INT, { color: C.blue, labels: false });
        [...g.points, ...g.traces, g.face].forEach((m) => m.hide());
        const tags = PL_INT.map((a, i) => {
          const p = [0, 0, 0];
          p[i] = a;
          return sp.label3d(p, `(${p.join(', ')})`, { size: 30, color: AXIS_COLORS[i], anchor: ['below right', 'above', 'right'][i], backing: true, visible: false });
        });
        const wide = sp.surface(PL_Z, { domain: [R[0][0], R[0][1], R[1][0], R[1][1]], color: C.blue, opacity: 0.12, mesh: false, outline: false, res: 8, visible: false });
        const hero = s.tex(`\\part{x}{${PL_COEF[0]}x} + \\part{y}{${PL_COEF[1]}y} + \\part{z}{${PL_COEF[2]}z} = ${PL_D}`, { ...L, y: 90, size: 44, visible: false });
        const rows = XYZ.map((v, i) => {
          const others = XYZ.filter((_, j) => j !== i);
          return s.tex(`${others[0]} = ${others[1]} = 0:\\ \\ ${PL_COEF[i]}${v} = ${PL_D},\\ \\ \\col{${['orange', 'teal', 'blue'][i]}}{${v} = ${n(PL_INT[i])}}`, { ...L, y: 180 + 62 * i, size: 32, visible: false });
        });
        const trace = s.tex(`z = 0:\\ \\ ${linTex([PL_COEF[0], PL_COEF[1], 0])} = ${PL_D}`, { ...L, y: 400, size: 32, color: C.blue, visible: false });
        const note = s.text('the first-octant piece of an infinite plane', { ...L, y: 480, size: 30, width: 380, align: 'left', color: C.muted, visible: false });
        return { sp, g, tags, wide, hero, rows, trace, note };
      },
      steps: [
        {
          say: 'To graph $4x + 3y + 2z = 12${four x plus three y plus two z equals twelve}, find where it hits each axis.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
          },
        },
        {
          say: 'On the x-axis, $y${y} and $z${z} are zero, so $4x = 12${four x equals twelve} and $x = 3${x equals three}. In the same way, $y = 4${y equals four} and $z = 6${z equals six}.',
          do: async (s, o) => {
            for (let i = 0; i < 3; i++) {
              await s.all(o.hero.color(XYZ[i], AXIS_COLORS[i]), o.rows[i].write({ duration: 800 }));
              await s.all(o.g.points[i].draw(), o.tags[i].draw({ duration: 500 }));
            }
          },
        },
        {
          say: 'Connect them. Each segment is a trace: where the plane meets a coordinate plane. In the floor, $z = 0${z equals zero} leaves the line $4x + 3y = 12${four x plus three y equals twelve}.',
          do: async (s, o) => {
            await s.all(o.g.traces[0].draw({ duration: 900 }), o.trace.write());
            await o.g.traces[1].draw({ duration: 800 });
            await o.g.traces[2].draw({ duration: 800 });
          },
        },
        {
          say: 'The triangle is the part of the plane in the first octant, where no coordinate is negative. The plane itself goes on forever; the triangle is just the piece we draw.',
          do: async (s, o) => {
            await o.g.face.grow({ duration: 1000 });
            await s.all(o.wide.fadeIn({ shift: [0, 0] }), o.note.fadeIn());
            await o.sp.orbit(-20, 3500);
          },
        },
      ],
    },

    // 6
    {
      id: 'missing-variable-plane',
      title: 'A plane with a variable missing',
      scene(s) {
        const H = 2.4;
        const sp = s.space3d({ x: 630, y: 290, size: 380, range: [[-2, 3], [-2, 3], [-H - 0.1, H + 0.1]], floor: true, visible: false });
        const at = (z) => MV_ENDS.map(([x, y]) => [x, y, z]);
        const base = sp.segment(...at(0), { color: C.green, width: 5, visible: false });
        const slider = sp.segment(...at(0), { color: C.green, width: 4, visible: false });
        const copies = MV_STOPS.map((z) => sp.segment(...at(z), { color: C.green, width: 2.5, opacity: 0.7, visible: false }));
        const wall = sp.quad([[...MV_ENDS[0], -H], [...MV_ENDS[1], -H], [...MV_ENDS[1], H], [...MV_ENDS[0], H]], { color: C.blue, opacity: 0.3, visible: false });
        const hero = s.tex(`${MV.tex} = ${MV_D}`, { ...L, y: 90, size: 46, visible: false });
        const free = s.tex('z \\text{ is free}', { ...L, y: 170, size: 36, color: C.yellow, visible: false });
        const pts = s.tex(`${MV_PTS.map(([x, y]) => `(${n(x)}, ${n(y)}, z)`).join(',\\ ')},\\ \\ldots`, { ...L, y: 240, size: 34, visible: false });
        const name = s.text('a vertical plane, parallel to the $z$-axis', { ...L, y: 330, size: 30, width: 380, align: 'left', color: C.green, visible: false });
        return { sp, base, slider, copies, wall, hero, free, pts, name, at };
      },
      steps: [
        {
          say: "There's no $z${z} in this equation. That doesn't mean $z${z} is zero: it means $z${z} can be anything. Any point whose $x${x} and $y${y} add to one is on the set, at every height.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.free.write();
            await o.pts.write();
          },
        },
        {
          say: 'So draw the line $x + y = 1${x plus y equals one} in the floor, then slide it up and down. The copies stack into a vertical plane, standing parallel to the z-axis.',
          do: async (s, o) => {
            await o.base.draw({ duration: 900 });
            o.slider.show();
            for (const [i, z] of MV_STOPS.entries()) {
              await o.slider.moveTo(o.at(z), { duration: i === 2 ? 1200 : 600 });
              o.copies[i].show();
            }
            await s.all(o.slider.fadeOut(), o.wall.fadeIn({ shift: [0, 0] }), o.name.fadeIn());
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-intercepts',
      kind: 'blanks',
      title: 'Fill in the intercepts',
      say: 'Find where this plane meets each axis.',
      prompt: `The plane $${FI.tex} = ${FI_D}$ meets the three axes at:`,
      lines: [
        ['x\\text{-intercept: } (', { id: 'x', answer: { type: 'number', value: String(FI_INT[0]) }, hint: 'Set $y = z = 0$.' }, ', 0, 0)'],
        ['y\\text{-intercept: } (0,', { id: 'y', answer: { type: 'number', value: String(FI_INT[1]) }, hint: 'Set $x = z = 0$.' }, ', 0)'],
        ['z\\text{-intercept: } (0, 0,', { id: 'z', answer: { type: 'number', value: String(FI_INT[2]) }, hint: 'Set $x = y = 0$.' }, ')'],
      ],
      solution: [
        `On each axis the other two variables are $0$: ${XYZ.map((v, i) => (FI_COEF[i] === 1 ? `$${v} = ${FI_D}$` : `$${FI_COEF[i]}${v} = ${FI_D}$ gives $${v} = ${n(FI_INT[i])}$`)).join('; ')}.`,
        `So the triangle has corners $(${FI_INT[0]}, 0, 0)$, $(0, ${FI_INT[1]}, 0)$ and $(0, 0, ${FI_INT[2]})$.`,
      ],
    },

    // 8
    {
      id: 'cylinders',
      title: 'Cylinders: a curve swept along an axis',
      scene(s) {
        const sp = s.space3d({ x: 640, y: 290, size: 390, range: [[-2.5, 2.5], [-2.5, 2.5], [-1.5, 3.4]], floor: true, visible: false });
        const circle = sp.path(ring(CIRC_R, 0.01), { color: C.blue, width: 5, visible: false });
        const cyl = cylinderHalves(sp);
        const parab = sp.curve((t) => [0, t, PARAB(t)], { t: [-PAR_S, PAR_S], color: XC, width: 5, visible: false });
        const parSurf = sweptHalves(sp, (t) => [t, PARAB(t)], 'x', { s: [-PAR_S, PAR_S] });
        const wave = sp.curve((t) => [t, 0, WAVE(t)], { t: [-2.4, 2.4], color: YC, width: 5, visible: false });
        const waveSurf = sweptHalves(sp, (t) => [t, WAVE(t)], 'y', { s: [-2.4, 2.4] });
        const hero = s.tex(`${CIRC.tex} = 1`, { ...L, y: 85, size: 44, visible: false });
        const miss = s.tex(MISS('z')[0], { ...L, y: 160, size: 32, color: C.yellow, visible: false });
        const sweep = s.tex(MISS('z')[1], { ...L, y: 212, size: 32, color: C.yellow, visible: false });
        const card = s.defCard({
          title: 'Generalized cylinder',
          x: 215,
          y: 410,
          width: 350,
          body: 'An equation **missing a variable** is a curve in the other two, swept along the missing variable\'s axis.',
          visible: false,
        });
        return { sp, circle, cyl, parab, parSurf, wave, waveSurf, hero, miss, sweep, card };
      },
      steps: [
        {
          say: 'In the plane, $x^2 + y^2 = 1${x squared plus y squared equals one} is a circle. In space $z${z} is free, so the circle slides up and down: a cylinder.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.circle.draw({ duration: 1000 });
            await s.all(o.miss.write(), o.sweep.write(), ...o.cyl.map((m) => m.grow({ duration: 1600 })));
          },
        },
        {
          say: 'Same rule for $z = y^2${z equals y squared}. Here $x${x} is missing, so draw the parabola in the yz-plane, where $x${x} is zero, then sweep it along the x-axis.',
          do: async (s, o) => {
            await s.all(...o.cyl.map((m) => m.fadeOut()), o.circle.fadeOut(), o.hero.swap(`z = ${PARAB.tex}`), o.miss.swap(MISS('x')[0]), o.sweep.swap(MISS('x')[1]));
            await o.parab.draw({ duration: 1100 });
            await s.all(...o.parSurf.map((m) => m.grow({ duration: 1600 })));
          },
        },
        {
          say: 'And $z = \\sin x${z equals sine x} has no $y${y}: the sine wave in the xz-plane, swept along the y-axis, like a sheet of corrugated metal.',
          do: async (s, o) => {
            await s.all(...o.parSurf.map((m) => m.fadeOut()), o.parab.fadeOut(), o.hero.swap(`z = ${WAVE.tex}`), o.miss.swap(MISS('y')[0]), o.sweep.swap(MISS('y')[1]));
            await o.wave.draw({ duration: 1100 });
            await s.all(...o.waveSurf.map((m) => m.grow({ duration: 1600 })));
          },
        },
        {
          say: "The workbook calls any surface like this a generalized cylinder: an equation missing a variable is a curve in the other two, dragged along the missing variable's axis.",
          do: async (s, o) => {
            await o.card.reveal();
            await o.sp.orbit(55, 4500);
          },
        },
      ],
    },

    // 9
    {
      id: 'try-cylinder',
      kind: 'try',
      title: 'Your turn',
      say: 'Which of these three surfaces is the one in the question? Find the missing variable first.',
      prompt: `Which picture is the surface $${TC.tex} = 4$ in $\\mathbb{R}^3$?`,
      figure(s) {
        const box = [[-2.4, 2.4], [-2.4, 2.4], [-2.4, 2.4]];
        [['A', 175], ['B', 480], ['C', 785]].forEach(([name, x]) => {
          s.tex(`\\textbf{${name}}`, { x, y: 95, size: 52 });
          const sp = s.space3d({ x, y: 340, size: 260, range: box, ticks: 0 });
          if (name === 'A') sp.parametric(P.cylinder({ r: TC_R, h: [-TC_H, TC_H], axis: 'y' }), { color: C.blue, opacity: 0.7, mesh: [12, 4], res: [32, 6] });
          if (name === 'B') sp.parametric(P.cylinder({ r: TC_R, h: [-TC_H, TC_H], axis: 'z' }), { color: C.blue, opacity: 0.7, mesh: [12, 4], res: [32, 6] });
          if (name === 'C') sp.surface(TC_PB, { domain: { disk: TC_R }, color: C.blue, opacity: 0.7, mesh: 6, res: 24 });
        });
      },
      answer: { type: 'choice', value: 'A' },
      choices: [
        { id: 'A', label: 'A', why: `$y$ is missing, so the circle $${TC.tex} = 4$ in the xz-plane is swept along the y-axis.` },
        { id: 'B', label: 'B', why: `That one is $x^2 + y^2 = ${n(TC_R ** 2)}$: there $z$ is the missing variable, so its axis is the z-axis.` },
        { id: 'C', label: 'C', why: `That is the paraboloid $z = ${TC_PB.tex}$: one variable appears to the first power. In $${TC.tex} = 4$ both variables are squared and the third is missing.` },
      ],
      hint: 'Which variable is missing? The surface is swept along that axis.',
      solution: [
        `The equation has no $y$, so $y$ is free. In the xz-plane ($y = 0$), $${TC.tex} = 4$ is the circle of radius $${n(TC_R)}$.`,
        'Sweep that circle along the y-axis: a circular cylinder lying on its side, with the y-axis through its middle. That is **A**.',
        `B is the same circle swept along z ($x^2 + y^2 = ${n(TC_R ** 2)}$); C is the paraboloid $z = ${TC_PB.tex}$.`,
      ],
    },

    // 10
    {
      id: 'mistake-circle',
      title: "The trap: it isn't a circle anymore",
      scene(s) {
        const sp = s.space3d({ x: 680, y: 300, size: 390, range: [[-1.8, 1.8], [-1.8, 1.8], [-1.4, 2.4]], floor: true, yaw: 90, pitch: 89, visible: false });
        const keep = [sp.yaw, sp.pitch];
        const [cx, cy] = sp.toStage([0, 0, 0]);
        const [ex] = sp.toStage([1.8, 0, 0]);
        sp.setCamera(...keep);
        const w = 2 * (ex - cx);
        const p = s.plane({ x: cx, y: cy, width: w, height: w, range: [-1.8, 1.8, -1.8, 1.8], names: ['x', 'y'], labels: false, visible: false });
        const flat = p.levelCurve(CIRC, 1, { color: C.blue, width: 5, visible: false });
        const circle = sp.path(ring(CIRC_R, 0.01), { color: C.blue, width: 5, visible: false });
        const cyl = cylinderHalves(sp, { lo: -1.2, hi: 2.2 });
        const floorP = sp.slicePlane({ axis: 'z', value: 0, color: C.green, opacity: 0.2, visible: false });
        const hit = sp.path(ring(CIRC_R, 0.02), { color: C.green, width: 7, visible: false });
        const LM = { ...L, x: 64 }; // inset so the box drawn around the equation stays inside the safe area
        const eq = s.tex(`${CIRC.tex} = 1`, { ...LM, y: 100, size: 46, visible: false });
        const stamp = s.stamp('in R³?', { x: 190, y: 205, color: 'yellow', size: 34 });
        const surf = s.text('in R³: a whole cylinder', { ...LM, y: 290, size: 32, color: C.yellow, visible: false });
        const two = s.tex(`${CIRC.tex} = 1,\\ \\ z = 0`, { ...LM, y: 390, size: 34, color: C.green, visible: false });
        const rule = s.text('one equation: a surface; two equations: a curve', { ...LM, y: 470, size: 30, width: 360, align: 'left', color: C.muted, visible: false });
        return { sp, p, flat, circle, cyl, floorP, hit, eq, stamp, surf, two, rule };
      },
      steps: [
        {
          say: "Here's the trap: reading $x^2 + y^2 = 1${x squared plus y squared equals one} as a circle, because that's what it was in the plane.",
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw(), o.eq.write());
            await o.flat.draw({ duration: 1000 });
            await o.stamp.slam();
          },
        },
        {
          say: 'In $\\mathbb{R}^3${R three} the same equation is a whole cylinder: nothing pins down $z${z}, so every height is allowed.',
          do: async (s, o) => {
            o.circle.show();
            await s.all(o.p.fadeOut({ duration: 600 }), o.sp.fadeIn({ shift: [0, 0], duration: 600 }));
            await o.sp.rotate(...CAM, { duration: 1600 });
            await s.all(...o.cyl.map((m) => m.grow({ duration: 1500 })), s.ring(o.eq, { color: 'yellow', shape: 'box', pad: 12 }), o.surf.fadeIn());
          },
        },
        {
          say: 'To get only the circle you need a second equation, like $z = 0${z equals zero}: the cylinder meets the floor in exactly that circle. One equation gives a surface; it takes two to give a curve.',
          do: async (s, o) => {
            await s.all(o.two.write(), o.floorP.fadeIn({ shift: [0, 0] }), ...o.cyl.map((m) => m.setOpacity(0.25)));
            await s.all(o.hit.draw({ duration: 1100 }), o.rule.fadeIn({ delay: 500 }));
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-plane-graph',
      kind: 'workout',
      title: 'Work it out',
      say: 'Sketch this plane on paper, by its intercepts. Watch the sign of the z term.',
      ...WO_PLANE,
      generate(rand) {
        for (;;) {
          const ints = [rand.pick(WO_CHOICES), rand.pick(WO_CHOICES), rand.pick(WO_CHOICES)];
          if (lcm(lcm(ints[0], ints[1]), ints[2]) > 24) continue;
          if (new Set(ints.map(Math.abs)).size < 2) continue;
          return planeItem(ints);
        }
      },
    },

    // 12
    {
      id: 'cp-missing',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why is this equation a surface, and how would you draw it?',
      prompt: 'Why is $z = y^2$ a surface in $\\mathbb{R}^3$, and how do you draw it?',
      points: [
        '$x$ does not appear in the equation, so it can be anything',
        'For each fixed $x$, the slice is the same parabola $z = y^2$',
        'Draw the parabola in the yz-plane and translate it along the x-axis: a generalized cylinder',
        'One equation in three variables gives a surface, not a curve',
      ],
    },

    // 13
    {
      id: 'summary-r3',
      title: 'What you have now',
      scene(s) {
        const mk = (x, range, size = 240) => s.space3d({ x, y: 260, size, range, floor: true, ticks: 0, visible: false });
        const a = mk(185, [[-0.5, PT[0] + 0.6], [-0.5, PT[1] + 0.6], [0, PT[2] + 0.6]], 220);
        const corners = [[0, 0, 0], [PT[0], 0, 0], [PT[0], PT[1], 0], PT];
        const legs = [0, 1, 2].map((i) => a.segment(corners[i], corners[i + 1], { color: AXIS_COLORS[i], width: 3.5, dash: true, visible: false }));
        const dot = a.point(PT, { color: C.ink, visible: false });
        const b = mk(495, [[-0.5, PL_INT[0] + 1], [-0.5, PL_INT[1] + 1], [-0.5, PL_INT[2] + 0.6]]);
        const tri = b.planeIntercepts(...PL_INT, { color: C.blue, labels: false, visible: false });
        const c = mk(790, [[-1.6, 1.6], [-1.6, 1.6], [-1, 2.4]]);
        const cyl = c.parametric(P.cylinder({ r: CIRC_R, h: [-0.9, 2.2] }), { color: C.blue, opacity: 0.6, mesh: [12, 4], res: [32, 6], visible: false });
        const caps = [
          ['plot a point:\ncoordinate box', 185],
          ['graph a plane:\nintercepts, traces', 495],
          ['missing variable:\nsweep along it', 790],
        ].map(([t, x]) => s.text(t, { x, y: 470, size: 28, visible: false }));
        const next = s.text('Next: distance and spheres', { x: 480, y: 548, size: 30, color: C.muted, visible: false });
        return { a, legs, dot, b, tri, c, cyl, caps, next };
      },
      steps: [
        {
          say: 'Plot a point by walking along $x${x}, then $y${y}, then up $z${z}, and keep the dashed box.',
          do: async (s, o) => {
            await s.all(o.a.draw(), o.caps[0].fadeIn());
            for (const leg of o.legs) await leg.draw({ duration: 500 });
            await o.dot.draw();
          },
        },
        {
          say: 'Graph a plane by its three intercepts, joined by its traces.',
          do: async (s, o) => {
            await s.all(o.b.draw(), o.caps[1].fadeIn());
            await o.tri.draw();
          },
        },
        {
          say: 'And when a variable is missing, draw the curve in the other two and sweep it along that axis. Next: distance and spheres.',
          do: async (s, o) => {
            await s.all(o.c.draw(), o.caps[2].fadeIn());
            await s.all(o.cyl.grow({ along: 'v', duration: 1200 }), o.next.fadeIn({ delay: 600 }));
            await s.all(o.a.orbit(-25, 4000), o.b.orbit(-25, 4000), o.c.orbit(-25, 4000));
          },
        },
      ],
    },
  ],
};
