/**
 * Lecture 2 · Distance, spheres, and the shape of a set (Workbook 1.2). Design: calc3/PLAN.md § 2.
 * Distances, centers, radii and keys are computed below (core/calc.js vector helpers, exact integer arithmetic for
 * completing the square) and checked at import; the TeX of every sphere equation is generated from the same numbers.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import { norm, sub, add, scale, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const XYZ = ['x', 'y', 'z'];
function assert(ok, what) {
  if (!ok) throw new Error(`spheres-sets.js: ${what}`);
}
const near = (a, b) => Math.abs(a - b) < 1e-9;
const sq = (v) => v.reduce((s, x) => s + x * x, 0);

/** √k for a nonnegative integer k, simplified: 17 → \sqrt{17}, 8 → 2\sqrt{2}, 9 → 3. */
function rootTex(k) {
  let out = 1;
  let inside = k;
  for (let f = 2; f * f <= inside; f++) while (inside % (f * f) === 0) [out, inside] = [out * f, inside / (f * f)];
  if (inside === 1) return String(out);
  return `${out === 1 ? '' : out}\\sqrt{${inside}}`;
}
/** √k as typed text (for answer keys). */
function rootText(k) {
  const t = rootTex(k);
  return t.replace(/\\sqrt\{(\d+)\}/, 'sqrt($1)');
}
/** '(x - 2)^2', '(y + 3)^2', 'z^2' */
const shiftSq = (v, h) => (h === 0 ? `${v}^2` : `(${v} ${h > 0 ? '-' : '+'} ${Math.abs(h)})^2`);
/** ' - 4x', ' + 6y', '' */
const linTerm = (k, v) => (k === 0 ? '' : ` ${k < 0 ? '-' : '+'} ${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}`);
const constTerm = (c) => (c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}`);
/** A signed number for TeX sums: (-29) → '-29', in a sum '+ 4'. */
const signed = (c) => `${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
/** '4^2 + 2^2 + 1^2' for the vector ⟨−4, 2, −1⟩ (squares, so signs drop). */
const sqSumTex = (v) => v.map((x) => `${Math.abs(x)}^2`).join(' + ');
/** '(2 - 1)^2 + (3 - 2)^2 + (4 - 3)^2': the squared coordinate differences p − q. */
const diffSqTex = (p, q) => p.map((x, i) => `(${x} ${signed(-q[i])})^2`).join(' + ');

/**
 * A sphere-like equation x² + y² + z² + a x + b y + c z + d = 0 with even integer a, b, c: its center (−a/2, …) and
 * the right side h² + k² + l² − d after completing the square (r² when positive).
 */
function complete({ lin, d }) {
  const center = lin.map((a) => -a / 2);
  assert(center.every(Number.isInteger), 'even linear coefficients');
  const adds = center.map((h) => h * h);
  const rhs = adds.reduce((s, x) => s + x, 0) - d;
  return { center, adds, rhs };
}
/** 'x^2 + y^2 + z^2 + 4x - 2y + 6z + 5 = 0' */
const expandedTex = ({ lin, d }) => `x^2 + y^2 + z^2${lin.map((k, i) => linTerm(k, XYZ[i])).join('')}${constTerm(d)} = 0`;
/** 'x^2 - 4x + y^2 + 6y + z^2 - 10z + 29 = 0' (grouped by variable) */
const groupedTex = ({ lin, d }) => `${lin.map((k, i) => `${XYZ[i]}^2${linTerm(k, XYZ[i])}`).join(' + ')}${constTerm(d)} = 0`;
/** '(x^2 - 6x) + (y^2 + 2y) + z^2 = -6'; with `adds`, each group is completed: '(x^2 + 2x + 1) + y^2 + z^2 = -6'. */
const movedTex = ({ lin, d }, adds) =>
  `${lin.map((k, i) => (k === 0 ? `${XYZ[i]}^2` : `(${XYZ[i]}^2${linTerm(k, XYZ[i])}${adds ? ` + ${adds[i]}` : ''})`)).join(' + ')} = ${-d}`;
/** '(x - 2)^2 + (y + 3)^2 + (z - 5)^2' */
const centeredTex = (center) => center.map((h, i) => shiftSq(XYZ[i], h)).join(' + ');
const ptTex = (p) => `(${p.join(', ')})`;

/** Checks an equation numerically: the expanded and the completed forms agree at sample points. */
function checkComplete(eq, what) {
  const { center, rhs } = complete(eq);
  const lhs = compile(`x^2 + y^2 + z^2 + (${eq.lin[0]})x + (${eq.lin[1]})y + (${eq.lin[2]})z + (${eq.d})`, XYZ);
  for (const p of [[0.3, -1.2, 2], [1, 1, 1], [-2.5, 0.7, -0.4]]) {
    const done = sq(sub(p, center)) - rhs;
    assert(near(lhs(...p), done), `${what}: completing the square`);
  }
}

/** Camera conventions (PLAN): the default view. */
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beat 1: the distance from A to B. */
const A = [1, 2, -2];
const B = [-1, 0, 1];
const D = sub(B, A); // [-2, -2, 3]
const FLOOR2 = D[0] ** 2 + D[1] ** 2; // 8
const DIST2 = sq(D); // 17
assert(near(norm(D) ** 2, DIST2) && near(Math.hypot(Math.sqrt(FLOOR2), D[2]), norm(D)), 'Pythagoras twice');
const CORNER = [B[0], B[1], A[2]]; // under B, at A's height
const MID_X = [B[0], A[1], A[2]]; // walking x first

/** Beat 2: a unit-ish sphere for the definition. */
const R_DEF = 2;

/** Beat 3: completing the square. */
const CS = { lin: [-4, 6, -10], d: 29 };
checkComplete(CS, 'complete-square');
const CS_C = complete(CS); // center (2, -3, 5), rhs 9
const CS_R = Math.sqrt(CS_C.rhs);
assert(CS_C.center.join() === '2,-3,5' && CS_R === 3, "PLAN's center (2, −3, 5), radius 3");

/** Beat 4: which is a sphere. */
const IS_A = { lin: [2, 0, 0], d: 6 };
const IS_B = { lin: [-6, 2, 0], d: 6 };
checkComplete(IS_A, 'try a');
checkComplete(IS_B, 'try b');
const IS_AC = complete(IS_A);
const IS_BC = complete(IS_B);
assert(IS_AC.rhs < 0 && IS_BC.rhs > 0, 'a is empty, b is a sphere');

/** Beat 5: sphere through a point; sphere on a diameter. */
const FS_C = [1, 2, 3];
const FS_P = [2, 3, 4];
const FS_R2 = sq(sub(FS_P, FS_C)); // 3
const DI_P = [1, 2, 3];
const DI_Q = [5, -2, 5];
const DI_M = scale(0.5, add(DI_P, DI_Q)); // (3, 0, 4)
const DI_R = norm(sub(DI_Q, DI_P)) / 2; // 3
assert(near(DI_R, 3) && DI_M.join() === '3,0,4', 'diameter sphere');

/** Beats 6, 7, 12: the strip D = {1 < y ≤ 3}. */
const LO = 1;
const HI = 3;
const PR = 0.45; // probe radius

/** Beat 7: the closed disk. */
const DISK_R = 2;

/** Beat 10: two functions. */
const LOGR2 = 9; // ln(9 − x² − y²): inside positive ⇔ x² + y² < 9
const LOG_R = Math.sqrt(LOGR2);
const LOG_MAX = Math.log(LOGR2);
const LOGF = compile('ln(9 - x^2 - y^2)', ['x', 'y']);
assert(near(LOGF(0, 0), LOG_MAX) && LOGF(2, 2) < LOG_MAX, 'ln image peaks at the center');

/** Beat 11: √(x + y + 1). */
const FD_C = -1; // x + y ≥ −1
const FD = compile('sqrt(x + y + 1)', ['x', 'y']);
assert(near(FD(0, FD_C), 0) && Number.isNaN(FD(0, FD_C - 0.5)), 'domain edge x + y = −1');

/** Beat 14: two spheres' gap. */
const SD_C1 = [0, 0, 0];
const SD_R1 = 2;
const SD_C2 = [4, 2, -1];
const SD_R2 = 1;
const SD_D2 = sq(sub(SD_C2, SD_C1)); // 21
const SD_GAP = Math.sqrt(SD_D2) - SD_R1 - SD_R2;
const SD_KEY = `${rootText(SD_D2)} - ${SD_R1 + SD_R2}`;
assert(near(compile(SD_KEY)(), SD_GAP) && SD_GAP > 0, 'sphere gap key');

// ---------------------------------------------------------------- workout: center and radius

function sphereItem({ center, r }) {
  const lin = center.map((h) => -2 * h);
  const d = sq(center) - r * r;
  const eq = { lin, d };
  checkComplete(eq, `workout ${center} ${r}`);
  const { adds, rhs } = complete(eq);
  assert(rhs === r * r, 'workout radius');
  const halves = lin.map((k, i) => (k === 0 ? null : `half of $${k}$ is $${k / 2}$, squared $${adds[i]}$`)).filter(Boolean);
  return {
    prompt: `Find the center and radius of the sphere $$${expandedTex(eq)}.$$ Enter $\\langle h, k, l, r\\rangle$: the center $(h, k, l)$, then the radius $r$.`,
    answer: { type: 'vector', value: [...center, r].map(String) },
    hints: [
      'Group the terms of each variable and complete each square: add (half the coefficient)² to both sides.',
      `Move the constant to the right first; the right side becomes $${-d < 0 ? `-${Math.abs(d)}` : Math.abs(-d)}${adds.filter((a) => a).map((a) => ` + ${a}`).join('')}$.`,
    ],
    solution: [
      `Group and move the constant: $${lin.map((k, i) => `(${XYZ[i]}^2${linTerm(k, XYZ[i])})`).join(' + ')} = ${-d}$.`,
      `Complete each square (${halves.join('; ')}) and add the same amounts on the right: $$${centeredTex(center)} = ${-d}${adds.filter((a) => a).map((a) => ` + ${a}`).join('')} = ${rhs}.$$`,
      `So the center is $${ptTex(center)}$ and the radius is $\\sqrt{${rhs}} = ${r}$: enter $\\langle ${[...center, r].join(', ')}\\rangle$.`,
      `Check: the point $${ptTex(add(center, [r, 0, 0]))}$ is $${r}$ from the center; substituted into the original equation it gives $0$ $\\checkmark$.`,
    ],
  };
}
const WO_SPHERE = sphereItem({ center: [-2, 1, -3], r: 3 });
assert(WO_SPHERE.prompt.includes('x^2 + y^2 + z^2 + 4x - 2y + 6z + 5 = 0'), "workout is PLAN's equation");

// ---------------------------------------------------------------- shared scene builders

/** Left column, left-anchored. */
const L = { x: 50, anchor: [0, 0.5] };

/** Fibonacci directions on the unit sphere (spokes of the sphere definition). */
const spokes = (m) =>
  Array.from({ length: m }, (_, i) => {
    const z = 1 - (2 * (i + 0.5)) / m;
    const t = i * Math.PI * (3 - Math.sqrt(5));
    const s = Math.sqrt(1 - z * z);
    return [s * Math.cos(t), s * Math.sin(t), z];
  });

/** The strip 1 < y ≤ 3 on a plane: soft fill, solid top edge (in the set), dashed bottom edge (not in it). */
function strip(p, { lo = LO, hi = HI, loOpen = true, hiOpen = false, visible = false, X = [-1, 5] } = {}) {
  const fill = p.polygon([[X[0], lo], [X[1], lo], [X[1], hi], [X[0], hi]], { color: C.blue, width: 0, visible });
  const top = p.line({ a: 0, b: 1, c: hi }, { color: C.blue, width: 4, dash: hiOpen, visible });
  const bot = p.line({ a: 0, b: 1, c: lo }, { color: C.blue, width: 4, dash: loOpen, visible });
  return { fill, top, bot, all: [fill, top, bot] };
}
const stripPlane = (s, o) => s.plane({ range: [-1, 5, -0.6, 4.4], labels: false, names: ['x', 'y'], ...o });

/** A number line for an image: t ∈ [t0, t1] mapped onto [x0, x1] at height y; returns { X, parts }. */
function numberLine(s, { x0, x1, y, t0, t1, ticks, visible = false }) {
  const X = (t) => x0 + ((t - t0) / (t1 - t0)) * (x1 - x0);
  const axis = s.arrow(x0 - 10, y, x1 + 10, y, { color: C.muted, width: 3, visible });
  const marks = ticks.map(([t, tex]) => s.group(s.line(X(t), y - 9, X(t), y + 9, { color: C.muted, width: 3 }), s.tex(tex, { x: X(t), y: y + 34, size: 30, color: C.muted })).set({ opacity: visible ? 1 : 0 }));
  return { X, axis, marks };
}

/** Beat 2/9: a sphere with its three looks: surface, closed ball, open ball. */
function sphereLooks(sp, r) {
  const surf = sp.parametric(P.sphere({ r }), { color: C.blue, opacity: 0.45, mesh: [12, 6], res: [32, 18], visible: false });
  const solid = sp.parametric(P.sphere({ r }), { color: C.blue, opacity: 1, mesh: false, res: [32, 18], visible: false });
  const ghost = sp.parametric(P.sphere({ r }), { color: C.blue, opacity: 0.22, mesh: false, outline: false, res: [32, 18], visible: false });
  const dashes = ghost.ghostLines({ n: [10, 6], visible: false });
  return { surf, solid, ghost, dashes };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'spheres-sets',
  title: 'Distance, spheres, and the shape of a set',
  goals: [
    'Use the distance formula in $\\mathbb{R}^3$; write the equation of a sphere; find its center and radius by completing the square',
    'Tell a sphere from a closed or open ball, and describe sets in set-builder notation',
    'Decide whether a set is open, closed, neither, bounded or compact, and find its boundary',
    'State the domain, target and image of a function of several variables',
  ],
  beats: [
    // 1
    {
      id: 'distance',
      title: 'Distance is Pythagoras twice',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 300, size: 320, range: [[-2, 2.5], [-1, 3], [-2.6, 2]], floor: { z: A[2] }, visible: false });
        const pA = sp.point(A, { color: C.blue, visible: false });
        const pB = sp.point(B, { color: C.red, visible: false });
        const nA = sp.label3d(A, 'A', { color: C.blue, size: 34, anchor: 'below right', visible: false });
        const nB = sp.label3d(B, 'B', { color: C.red, size: 34, anchor: 'above right', visible: false });
        const legX = sp.segment(A, MID_X, { color: C.orange, width: 4, visible: false });
        const legY = sp.segment(MID_X, CORNER, { color: C.teal, width: 4, visible: false });
        const diag = sp.segment(A, CORNER, { color: C.green, width: 4, dash: true, visible: false });
        const up = sp.segment(CORNER, B, { color: C.blue, width: 4, visible: false });
        const hyp = sp.segment(A, B, { color: C.yellow, width: 5, visible: false });
        const ra1 = sp.rightAngle(MID_X, sub(A, MID_X), sub(CORNER, MID_X), { size: 0.3, color: C.muted, visible: false });
        const ra2 = sp.rightAngle(CORNER, sub(A, CORNER), sub(B, CORNER), { size: 0.3, color: C.muted, visible: false });
        const lab = (p, q, t, c) => sp.label3d(scale(0.5, add(p, q)), t, { color: c, size: 30, backing: true, visible: false });
        const labs = [lab(A, MID_X, String(Math.abs(D[0])), C.orange), lab(MID_X, CORNER, String(Math.abs(D[1])), C.teal), lab(CORNER, B, String(Math.abs(D[2])), C.blue)];
        const pts = s.tex(`A = ${ptTex(A)},\\ \\ B = ${ptTex(B)}`, { ...L, y: 70, size: 32, visible: false });
        const [dx, dy, dz] = D.map(Math.abs);
        const r1 = s.tex(`\\text{floor: } \\col{green}{\\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{${FLOOR2}}}`, { ...L, y: 150, size: 32, visible: false });
        const r2 = s.tex(`\\col{yellow}{|AB|}^2 = \\col{green}{(\\sqrt{${FLOOR2}})^2} + \\col{blue}{${dz}^2}`, { ...L, y: 230, size: 32, visible: false });
        const r3 = s.tex(`\\col{yellow}{|AB|} = \\sqrt{${dx}^2 + ${dy}^2 + ${dz}^2} = ${rootTex(DIST2)}`, { ...L, y: 310, size: 32, visible: false });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Distance in R³',
          x: 280,
          y: 440,
          width: 470,
          tex: '|PQ| = \\sqrt{\\Delta x^2 + \\Delta y^2 + \\Delta z^2}',
          visible: false,
        });
        return { sp, pA, pB, nA, nB, legX, legY, diag, up, hyp, ra1, ra2, labs, pts, r1, r2, r3, card };
      },
      steps: [
        {
          say: 'How far is $A${A} from $B${B}? Go across first. In the floor through $A${A} the legs are two and two, so the floor diagonal is $\\sqrt 8${the square root of eight}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.pts.write());
            await s.all(o.pA.draw(), o.pB.draw(), o.nA.draw(), o.nB.draw());
            await s.all(o.legX.draw({ duration: 700 }), o.labs[0].draw());
            await s.all(o.legY.draw({ duration: 700 }), o.labs[1].draw(), o.ra1.draw());
            await s.all(o.diag.draw({ duration: 800 }), o.r1.write());
          },
        },
        {
          say: 'Then straight up three. That vertical leg is at a right angle to the floor diagonal, so the segment from $A${A} to $B${B} is the hypotenuse of a second right triangle, standing on the first.',
          do: async (s, o) => {
            await s.all(o.up.draw({ duration: 800 }), o.labs[2].draw());
            await o.ra2.draw();
            await s.all(o.hyp.draw({ duration: 900 }), o.r2.write());
          },
        },
        {
          say: 'So $|AB| = \\sqrt{2^2 + 2^2 + 3^2} = \\sqrt{17}${the distance from A to B is the square root of two squared plus two squared plus three squared, the square root of seventeen}. Square each difference, add, take the root.',
          do: async (s, o) => {
            await o.r3.write();
            await o.card.reveal();
            await o.sp.orbit(25, 3500);
          },
        },
      ],
    },

    // 2
    {
      id: 'sphere-def',
      title: 'A sphere is every point at one distance',
      scene(s) {
        const sp = s.space3d({ x: 710, y: 400, size: 270, range: 3.2, visible: false });
        const ctr = sp.point([0, 0, 0], { color: C.ink, r: 7, visible: false });
        const rays = spokes(26).map((u) => sp.segment([0, 0, 0], scale(R_DEF, u), { color: C.yellow, width: 2.5, visible: false }));
        const tips = sp.group3d({ visible: false });
        spokes(26).forEach((u) => sp.point(scale(R_DEF, u), { color: C.blue, r: 5, parent: tips }));
        const looks = sphereLooks(sp, R_DEF);
        const card = s.defCard({
          title: 'Sphere',
          x: 480,
          y: 30,
          anchor: [0.5, 0],
          width: 880,
          body: 'All points at distance exactly $r$ from a center $(h, k, l)$.',
          visible: false,
        });
        const eq = s.tex('(x - h)^2 + (y - k)^2 + (z - l)^2 \\part{rel}{=} r^2', { ...L, y: 200, size: 32, visible: false });
        const rows = [
          ['\\le r^2:\\ \\text{closed ball}', C.green],
          ['< r^2:\\ \\text{open ball}', C.purple],
        ].map(([t, c], i) => s.tex(t, { ...L, y: 330 + 70 * i, size: 32, color: c, visible: false }));
        return { sp, ctr, rays, tips, looks, card, eq, rows };
      },
      steps: [
        {
          say: 'Fix a center and a radius. Every point at exactly that distance from the center lies on one surface: a sphere.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.card.reveal());
            await o.ctr.draw();
            await s.stagger(o.rays.map((m) => () => m.draw({ duration: 500 })), 70);
            await o.tips.draw({ duration: 500 });
            await s.all(o.looks.surf.grow({ along: 'v', duration: 1400 }), ...o.rays.map((m) => m.fadeOut()), o.tips.fadeOut());
          },
        },
        {
          say: 'Square the distance formula and you get its equation: $(x-h)^2 + (y-k)^2 + (z-l)^2 = r^2${x minus h squared, plus y minus k squared, plus z minus l squared, equals r squared}.',
          do: async (s, o) => {
            await o.eq.write({ duration: 1400 });
          },
        },
        {
          say: 'The points at most $r${r} away, with less than or equal, form the closed ball: the solid inside, together with its skin.',
          do: async (s, o) => {
            await s.all(o.eq.color('rel', C.green), o.rows[0].write());
            await s.all(o.looks.surf.fadeOut(), o.looks.solid.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: "The points strictly less than $r${r} away form the open ball. It's the inside without the skin, so we draw its boundary dashed.",
          do: async (s, o) => {
            await s.all(o.eq.color('rel', C.purple), o.rows[1].write());
            await s.all(o.looks.solid.fadeOut(), o.looks.ghost.fadeIn({ shift: [0, 0] }), o.looks.dashes.draw({ duration: 1000 }));
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'complete-square',
      title: 'Center and radius from a messy equation',
      scene(s) {
        const [h, k, l] = CS_C.center;
        const sp = s.space3d({ x: 750, y: 320, size: 235, range: [[h - 3.6, h + 3.6], [k - 3.6, k + 3.6], [l - 3.6, l + 3.6]], ticks: 0, box: true, axes: false, visible: false });
        const ball = sp.parametric(P.sphere({ r: CS_R, center: CS_C.center }), { color: C.blue, opacity: 0.45, mesh: [12, 6], res: [32, 18], visible: false });
        const ctr = sp.point(CS_C.center, { color: C.ink, r: 7, visible: false });
        const ctrL = sp.label3d(CS_C.center, ptTex(CS_C.center), { size: 30, anchor: 'above left', backing: true, visible: false });
        const rad = sp.segment(CS_C.center, add(CS_C.center, [0, CS_R, 0]), { color: C.yellow, width: 5, visible: false });
        const radL = sp.label3d(add(CS_C.center, [0, CS_R / 2, 0]), `r = ${CS_R}`, { size: 30, color: C.yellow, anchor: 'below', backing: true, visible: false });
        const hero = s.tex(groupedTex(CS), { x: 480, y: 62, size: 36, visible: false });
        const sqs = CS_C.center.map((c, i) => shiftSq(XYZ[i], c));
        const rows = [
          [`${CS.lin.map((a, i) => `(${XYZ[i]}^2${linTerm(a, XYZ[i])})`).join(' + ')} = ${-CS.d}`, C.blue],
          ...CS.lin.map((a, i) => [`${XYZ[i]}^2${linTerm(a, XYZ[i])} \\col{yellow}{+ ${CS_C.adds[i]}} = ${sqs[i]}`, C.blue]),
          [sqs.join(' + '), C.ink],
          [`= ${-CS.d} \\col{yellow}{${CS_C.adds.map((a) => `+ ${a}`).join(' ')}} = \\col{green}{${CS_C.rhs}}`, C.ink],
        ].map(([t, c], i) => s.tex(t, { ...L, y: 150 + 66 * i, size: i === 0 ? 30 : 32, color: c, visible: false }));
        return { sp, ball, ctr, ctrL, rad, radL, hero, rows };
      },
      steps: [
        {
          say: 'This is a sphere in disguise. Group the terms of each variable, and move the constant to the other side.',
          do: async (s, o) => {
            await o.hero.write();
            await o.rows[0].write();
          },
        },
        {
          say: 'Complete each square. Half of minus four is minus two; squared, four. Then nine for the $y${y} terms, and twenty-five for the $z${z} terms. Whatever you add on the left, add on the right.',
          do: async (s, o) => {
            for (let i = 1; i <= 3; i++) await o.rows[i].write({ duration: 900 });
          },
        },
        {
          say: 'The right side is $-29 + 4 + 9 + 25 = 9${minus twenty-nine plus four plus nine plus twenty-five, which is nine}. So the center is two, minus three, five, and the radius is three.',
          do: async (s, o) => {
            await o.rows[4].write();
            await o.rows[5].write();
            await o.sp.draw();
            await s.all(o.ctr.draw(), o.ctrL.draw());
            await s.all(o.ball.grow({ along: 'v', duration: 1300 }), o.rad.draw({ delay: 500 }), o.radL.draw({ delay: 900 }));
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 4
    {
      id: 'try-is-sphere',
      kind: 'try',
      title: 'Your turn',
      say: 'Only one of these is really a sphere. Complete the squares to find it.',
      prompt: 'Which equation describes a sphere?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: `$${expandedTex(IS_A)}$`, why: `Completing the square gives $${centeredTex(IS_AC.center)} = ${IS_AC.rhs}$: a sum of squares can't be negative, so no points at all.` },
        { id: 'b', label: `$${expandedTex(IS_B)}$`, why: `$${centeredTex(IS_BC.center)} = ${IS_BC.rhs}$: center $${ptTex(IS_BC.center)}$, radius $${rootTex(IS_BC.rhs)}$.` },
        { id: 'c', label: '$x^2 + y^2 - z^2 = 4$', why: 'A minus sign on $z^2$: that is a hyperboloid of one sheet, not a sphere.' },
      ],
      hint: 'Complete the square in each. The right side must come out positive.',
      solution: [
        `**b**: group, $${movedTex(IS_B)}$; add $${IS_BC.adds.filter((a) => a).join('$ and $')}$ to both sides: $${centeredTex(IS_BC.center)} = ${IS_BC.rhs}$. A sphere, center $${ptTex(IS_BC.center)}$, radius $${rootTex(IS_BC.rhs)}$.`,
        `**a** looks like one, but $${movedTex(IS_A, IS_AC.adds)}${IS_AC.adds.filter((a) => a).map((a) => ` + ${a}`).join('')}$ gives $${centeredTex(IS_AC.center)} = ${IS_AC.rhs}$. Squares add up to something $\\ge 0$, so the set is empty.`,
        '**c** has a minus sign on $z^2$; its slices $z = c$ are the circles $x^2 + y^2 = 4 + c^2$, which grow with $|c|$: a hyperboloid of one sheet.',
      ],
    },

    // 5
    {
      id: 'fill-sphere',
      kind: 'blanks',
      title: 'Fill in the spheres',
      say: 'Two spheres from their data. Use the distance formula for each radius.',
      prompt: `(1) The sphere with center $${ptTex(FS_C)}$ through $${ptTex(FS_P)}$. (2) The sphere whose diameter runs from $${ptTex(DI_P)}$ to $${ptTex(DI_Q)}$: type its center as a point, \`(a, b, c)\`.`,
      lines: [
        [`${centeredTex(FS_C)} = `, { id: 'r2', answer: { type: 'number', value: String(FS_R2) }, hint: 'The right side is $r^2$: the squared distance from the center to the given point.' }],
        ['\\text{center: }', { id: 'c', answer: { type: 'point', value: DI_M.map(String) }, hint: 'The center of a diameter is its midpoint: average the coordinates.' }],
        ['\\text{radius: }', { id: 'r', answer: { type: 'number', value: String(DI_R) }, hint: 'Half the length of the diameter.' }],
      ],
      solution: [
        `(1) $r^2 = ${diffSqTex(FS_P, FS_C)} = ${FS_R2}$, so the sphere is $${centeredTex(FS_C)} = ${FS_R2}$.`,
        `(2) The center is the midpoint $\\left(${DI_P.map((p, i) => `\\frac{${p} ${signed(DI_Q[i])}}{2}`).join(', ')}\\right) = ${ptTex(DI_M)}$. The diameter has length $\\sqrt{${sqSumTex(sub(DI_Q, DI_P))}} = \\sqrt{${sq(sub(DI_Q, DI_P))}} = ${2 * DI_R}$, so $r = ${DI_R}$.`,
      ],
    },

    // 6
    {
      id: 'boundary',
      title: 'Boundary points',
      scene(s) {
        const p = stripPlane(s, { x: 680, y: 300, width: 440, visible: false });
        const st = strip(p);
        const probe = p.disk([2, HI], PR, { open: true, color: C.purple, visible: false });
        const def = s.tex('D = \\{(x, y) : 1 < y \\le 3\\}', { ...L, y: 70, size: 36, visible: false });
        const card = s.defCard({
          title: 'Boundary point',
          x: 40,
          y: 118,
          anchor: [0, 0],
          width: 400,
          body: 'Every disk around it, however small, contains points **in** the set and points **not** in it.',
          visible: false,
        });
        const inD = s.text('y = 3: in D (solid)', { ...L, y: 400, size: 30, color: C.blue, visible: false });
        const outD = s.text('y = 1: not in D (dashed)', { ...L, y: 448, size: 30, color: C.muted, visible: false });
        const inter = s.text('between: interior points', { ...L, y: 510, size: 30, color: C.green, visible: false });
        return { p, st, probe, def, card, inD, outD, inter };
      },
      steps: [
        {
          say: 'A boundary point of a set is one where every little disk around it, however small, catches points inside the set and points outside it. On the top edge of this strip, half of every disk sticks out.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw(), o.def.write());
            await s.all(...o.st.all.map((m) => m.fadeIn({ shift: [0, 0] })), o.card.reveal());
            await o.probe.draw();
            await o.probe.resize(PR / 3, { duration: 900 });
            await o.probe.resize(PR, { duration: 700 });
          },
        },
        {
          say: "Here both lines are boundary. The top one belongs to the set: it's solid. The bottom one doesn't, so we draw it dashed. A point there is still a boundary point, even though it isn't in $D${D}.",
          do: async (s, o) => {
            await o.inD.fadeIn();
            await o.probe.moveTo([3, LO], { duration: 1300 });
            await o.outD.fadeIn();
          },
        },
        {
          say: 'Points strictly between the lines are interior points: a small enough disk around them fits entirely inside the set.',
          do: async (s, o) => {
            await o.probe.moveTo([2.5, (LO + HI) / 2], { duration: 1200 });
            await s.all(o.probe.recolor(C.green), o.inter.fadeIn());
          },
        },
      ],
    },

    // 7
    {
      id: 'open-closed',
      title: 'Open, closed, bounded, compact',
      scene(s) {
        const card = s.defCard({
          title: 'Kinds of sets',
          x: 480,
          y: 30,
          anchor: [0.5, 0],
          width: 880,
          body: '**Closed**: has all its boundary. **Open**: has none of it. **Bounded**: fits in a ball. **Compact**: closed and bounded.',
          visible: false,
        });
        const xs = [170, 480, 790];
        const mk = (x, range) => s.plane({ x, y: 362, width: 190, range, labels: false, names: null, visible: false });
        const ps = [mk(xs[0], [-2.6, 2.6, -0.6, 4.6]), mk(xs[1], [-2.6, 2.6, -0.6, 4.6]), mk(xs[2], [-2.6, 2.6, -2.6, 2.6])];
        const s1 = strip(ps[0], { lo: LO, hi: HI, loOpen: true, hiOpen: true, X: [-2.6, 2.6] });
        const s2 = strip(ps[1], { lo: LO, hi: HI, loOpen: true, hiOpen: false, X: [-2.6, 2.6] });
        const disk = ps[2].disk([0, 0], DISK_R, { open: false, color: C.blue, center: false, visible: false });
        const tops = [
          '1 < y < 3',
          '1 < y \\le 3',
          `x^2 + y^2 \\le ${DISK_R * DISK_R}`,
        ].map((t, i) => s.tex(t, { x: xs[i], y: 236, size: 32, visible: false }));
        const caps = [
          ['open, unbounded', C.purple],
          ['neither', C.yellow],
          ['closed, bounded', C.green],
        ].map(([t, c], i) => s.text(t, { x: xs[i], y: 480, size: 30, color: c, visible: false }));
        const stamp = s.stamp('compact', { x: 790, y: 536, color: 'green', size: 26 });
        return { card, ps, s1, s2, disk, tops, caps, stamp };
      },
      steps: [
        {
          say: 'Closed means the set keeps its whole boundary. The closed disk, with less than or equal, keeps its circle.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(o.ps[2].fadeIn({ shift: [0, 0] }), o.tops[2].write());
            await o.disk.draw();
          },
        },
        {
          say: 'Open means it keeps none of its boundary: the strip with two strict inequalities has both edges dashed.',
          do: async (s, o) => {
            await s.all(o.ps[0].fadeIn({ shift: [0, 0] }), o.tops[0].write());
            await s.all(...o.s1.all.map((m) => m.fadeIn({ shift: [0, 0] })), o.caps[0].fadeIn());
          },
        },
        {
          say: "Most sets are neither. Keep one edge and drop the other, and the set is not open and not closed. Not open does not mean closed.",
          do: async (s, o) => {
            await s.all(o.ps[1].fadeIn({ shift: [0, 0] }), o.tops[1].write());
            await s.all(...o.s2.all.map((m) => m.fadeIn({ shift: [0, 0] })), o.caps[1].fadeIn());
          },
        },
        {
          say: "Bounded means the set fits inside some ball: the strips run off forever sideways, the disk doesn't. Compact means closed and bounded, so the closed disk is compact. Remember this one: the Extreme Value Theorem needs it.",
          do: async (s, o) => {
            await o.caps[2].fadeIn();
            await o.stamp.slam();
          },
        },
      ],
    },

    // 8
    {
      id: 'try-topology',
      kind: 'try',
      title: 'Select all',
      say: 'Select every statement that is true about this disk. Watch the inequality.',
      prompt: 'Select ALL true statements about $D = \\{(x, y) : x^2 + y^2 < 4\\}$.',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 520, height: 520, range: [-3, 3, -3, 3], labels: false, names: ['x', 'y'] });
        p.disk([0, 0], DISK_R, { open: true, color: C.blue, center: false, width: 5 });
      },
      answer: { type: 'multi', value: ['open', 'bounded'] },
      choices: [
        { id: 'open', label: '$D$ is open', why: 'Right: the strict inequality leaves out every point of the circle, which is the whole boundary.' },
        { id: 'closed', label: '$D$ is closed', why: 'The circle $x^2 + y^2 = 4$ is the boundary, and none of it is in $D$.' },
        { id: 'bounded', label: '$D$ is bounded', why: 'Right: it fits inside the ball of radius $3$, for example.' },
        { id: 'compact', label: '$D$ is compact', why: 'Compact needs closed too, and $D$ is not closed.' },
        { id: 'boundary-disk', label: 'Its boundary is the disk $x^2 + y^2 \\le 4$', why: 'The boundary is only the circle $x^2 + y^2 = 4$; points inside are interior.' },
      ],
      hint: 'What is the boundary of $D$, and how much of it is in $D$?',
      solution: [
        'The boundary of $D$ is the circle $x^2 + y^2 = 4$: every disk around a point of the circle reaches both inside and outside.',
        'The inequality is strict, so no point of the circle is in $D$: $D$ is **open** (and not closed). It sits inside a ball of radius $3$, so it is **bounded**.',
        'Bounded but not closed means not compact.',
      ],
    },

    // 9
    {
      id: 'set-builder',
      title: 'Set-builder notation',
      scene(s) {
        const sp = s.space3d({ x: 735, y: 345, size: 290, range: 2.0, visible: false });
        const looks = sphereLooks(sp, 1);
        const S = s.tex('S = \\{\\part{pts}{(x, y, z)} \\part{st}{:} \\part{cond}{x^2 + y^2 + z^2 \\part{rel}{=} 1}\\}', { x: 480, y: 75, size: 38, visible: false });
        const keys = [
          ['\\col{blue}{(x, y, z)}', '\\text{the points}'],
          ['\\col{yellow}{:}', '\\text{such that}'],
          ['\\col{green}{x^2 + y^2 + z^2 = 1}', '\\text{the condition}'],
        ].map(([a, b], i) => s.tex(`${a}\\ \\ ${b}`, { ...L, y: 220 + 62 * i, size: 32, visible: false }));
        const shape = s.text('the unit sphere', { ...L, y: 450, size: 32, color: C.blue, visible: false });
        return { sp, looks, S, keys, shape };
      },
      steps: [
        {
          say: 'Set-builder notation reads like a sentence: the points $(x, y, z)${x, y, z}, such that, a condition. Read the colon as "such that".',
          do: async (s, o) => {
            await o.S.write();
            await s.all(o.S.color('pts', C.blue), o.keys[0].fadeIn());
            await s.all(o.S.color('st', C.yellow), o.keys[1].fadeIn());
            await s.all(o.S.color('cond', C.green), o.keys[2].fadeIn());
            await s.all(o.sp.draw(), o.looks.surf.grow({ along: 'v' }), o.shape.fadeIn());
          },
        },
        {
          say: 'Change one symbol and the shape changes. Equals gives the sphere; less than or equal gives the closed ball; less than gives the open ball.',
          do: async (s, o) => {
            await s.all(o.S.swap('S = \\{\\col{blue}{(x, y, z)} \\col{yellow}{:} \\col{green}{x^2 + y^2 + z^2} \\col{yellow}{\\le} \\col{green}{1}\\}'), o.keys[2].swap('\\col{green}{x^2 + y^2 + z^2 \\le 1}\\ \\ \\text{the condition}'));
            await s.all(o.looks.surf.fadeOut(), o.looks.solid.fadeIn({ shift: [0, 0] }), o.shape.fadeOut());
            o.shape.setText('the closed ball');
            await o.shape.fadeIn();
            await s.all(o.S.swap('S = \\{\\col{blue}{(x, y, z)} \\col{yellow}{:} \\col{green}{x^2 + y^2 + z^2} \\col{yellow}{<} \\col{green}{1}\\}'), o.keys[2].swap('\\col{green}{x^2 + y^2 + z^2 < 1}\\ \\ \\text{the condition}'));
            await s.all(o.looks.solid.fadeOut(), o.looks.ghost.fadeIn({ shift: [0, 0] }), o.looks.dashes.draw({ duration: 900 }), o.shape.fadeOut());
            o.shape.setText('the open ball');
            await o.shape.fadeIn();
            await o.sp.orbit(45, 3500);
          },
        },
      ],
    },

    // 10
    {
      id: 'functions-vocab',
      title: 'Domain, target, image',
      scene(s) {
        const card = s.defCard({
          title: 'Function vocabulary',
          x: 480,
          y: 30,
          anchor: [0.5, 0],
          width: 880,
          body: '**Domain**: the allowed inputs. **Target**: where outputs live. **Image**: the outputs that actually occur.',
          visible: false,
        });
        const f1 = s.tex('f(x, y) = x^2 + y^2', { ...L, y: 250, size: 36, visible: false });
        const f2 = s.tex(`f(x, y) = \\ln(${LOGR2} - x^2 - y^2)`, { ...L, y: 250, size: 36, visible: false });
        const rows1 = ['\\text{domain: } \\mathbb{R}^2', '\\text{target: } \\mathbb{R}', '\\text{image: } [0, \\infty)'].map((t, i) => s.tex(t, { ...L, y: 318 + 56 * i, size: 32, visible: false }));
        const rows2 = [`\\text{domain: } x^2 + y^2 < ${LOGR2}`, '\\text{target: } \\mathbb{R}', `\\text{image: } (-\\infty, \\ln ${LOGR2}]`].map((t, i) => s.tex(t, { ...L, y: 318 + 56 * i, size: 32, visible: false }));
        const p = s.plane({ x: 715, y: 330, width: 230, range: [-5.2, 5.2, -5.2, 5.2], labels: false, names: ['x', 'y'], visible: false });
        const whole = p.polygon([[-5.2, -5.2], [5.2, -5.2], [5.2, 5.2], [-5.2, 5.2]], { color: C.blue, width: 0, visible: false });
        const dom = p.disk([0, 0], LOG_R, { open: true, color: C.blue, center: false, visible: false });
        const NL = numberLine(s, { x0: 540, x1: 890, y: 500, t0: -3, t1: 4.2, ticks: [[0, '0'], [LOG_MAX, `\\ln ${LOGR2}`]] });
        const img1 = s.group(s.line(NL.X(0), 500, 900, 500, { color: C.green, width: 7 }), s.dot(NL.X(0), 500, { color: C.green, r: 8 })).set({ opacity: 0 });
        const img2 = s.group(s.line(530, 500, NL.X(LOG_MAX), 500, { color: C.green, width: 7 }), s.dot(NL.X(LOG_MAX), 500, { color: C.green, r: 8 })).set({ opacity: 0 });
        return { card, f1, f2, rows1, rows2, p, whole, dom, NL, img1, img2 };
      },
      steps: [
        {
          say: 'The workbook avoids the word "range", because people use it for two different things. Instead: the domain is what you may put in, the target is where outputs live, and the image is what actually comes out.',
          do: async (s, o) => {
            await o.card.reveal();
          },
        },
        {
          say: 'For $x^2 + y^2${x squared plus y squared}, any input works, so the domain is the whole plane. The output is a number, so the target is $\\mathbb{R}${R}. But only nonnegative numbers come out: the image is zero and up, zero included.',
          do: async (s, o) => {
            await s.all(o.f1.write(), o.p.fadeIn({ shift: [0, 0] }), o.p.draw());
            await s.all(o.whole.fadeIn(), o.rows1[0].write());
            await s.all(o.rows1[1].write(), o.NL.axis.fadeIn(), o.NL.marks[0].fadeIn());
            await s.all(o.rows1[2].write(), o.img1.fadeIn());
          },
        },
        {
          say: 'Now $\\ln(9 - x^2 - y^2)${the natural log of nine minus x squared minus y squared}. A log needs a positive input, so $x^2 + y^2 < 9${x squared plus y squared is less than nine}: the open disk of radius three, dashed.',
          do: async (s, o) => {
            await s.all(o.f1.fadeOut(), ...o.rows1.map((m) => m.fadeOut()), o.img1.fadeOut(), o.whole.fadeOut());
            await o.f2.write();
            await s.all(o.dom.draw(), o.rows2[0].write(), o.rows2[1].write());
          },
        },
        {
          say: 'The inside is at most nine, reached at the origin, so the outputs go up to $\\ln 9${the natural log of nine}. Near the circle the inside goes to zero and the log heads down without bound.',
          do: async (s, o) => {
            await s.all(o.rows2[2].write(), o.NL.marks[1].fadeIn(), o.img2.fadeIn());
          },
        },
      ],
    },

    // 11
    {
      id: 'fill-domain',
      kind: 'blanks',
      title: 'Domain and image',
      say: 'Your turn with the vocabulary. Find the domain and the image of this square root.',
      prompt: 'For $f(x, y) = \\sqrt{x + y + 1}$, fill in the domain condition and choose the image.',
      lines: [
        ['\\text{domain: } x + y \\ge', { id: 'dom', answer: { type: 'number', value: String(FD_C) }, hint: 'A square root needs a nonnegative inside: $x + y + 1 \\ge 0$.' }],
        ['\\text{target: } \\mathbb{R}'],
        ['\\text{image: }', { id: 'img', chips: ['[0, \\infty)', '\\mathbb{R}', '(0, \\infty)'], answer: '[0, \\infty)', hint: 'Can the output be $0$? Can it be negative? Can it be large?' }],
      ],
      solution: [
        `The square root needs $x + y + 1 \\ge 0$, so the domain is the half-plane $x + y \\ge ${FD_C}$ (on and above the line $y = -x - 1$).`,
        'Square roots are never negative, and every $s \\ge 0$ occurs: take $y = 0$ and $x = s^2 - 1$, then $f = \\sqrt{s^2} = s$. So the image is $[0, \\infty)$, zero included (on the line $x + y = -1$).',
      ],
    },

    // 12
    {
      id: 'mistake-not-open',
      title: 'The trap: "not open, so closed"',
      scene(s) {
        const p = stripPlane(s, { x: 680, y: 300, width: 440 });
        const st = strip(p, { visible: true });
        const def = s.tex('D = \\{(x, y) : 1 < y \\le 3\\}', { ...L, y: 80, size: 36 });
        const chain = s.tex('\\text{not open} \\;\\Rightarrow\\; \\text{closed}', { ...L, y: 190, size: 38, visible: false });
        const why = s.text('closed needs every boundary point, and the line y = 1 is missing', { ...L, y: 300, size: 30, width: 380, align: 'left', visible: false });
        const verdict = s.text('D is neither open nor closed', { ...L, y: 420, size: 32, width: 380, align: 'left', color: C.green, visible: false });
        const [x0, y0] = p.toStage([-1, LO]);
        const [x1] = p.toStage([5, LO]);
        const edge = { x: x0, y: y0 - 6, w: x1 - x0, h: 12 };
        return { p, st, def, chain, why, verdict, edge };
      },
      steps: [
        {
          say: "Here's the trap. This strip isn't open: its top edge belongs to it. So, the reasoning goes, it must be closed.",
          do: async (s, o) => {
            await o.chain.write();
          },
        },
        {
          say: "Closed needs every boundary point, and the line $y = 1${y equals one} is boundary but not in $D${D}. So the set is neither. Open and closed aren't opposites.",
          do: async (s, o) => {
            await s.ring(o.edge, { color: 'yellow', shape: 'box' });
            await o.why.fadeIn();
            await s.strike(o.chain, { color: 'red' });
            await o.verdict.fadeIn();
          },
        },
      ],
    },

    // 13
    {
      id: 'wo-complete-square',
      kind: 'workout',
      title: 'Work it out',
      say: 'Complete the squares on paper, then enter the center and the radius.',
      ...WO_SPHERE,
      generate(rand) {
        const center = [rand.int(-4, 4), rand.int(-4, 4), rand.int(-4, 4)];
        if (center.every((h) => h === 0)) center[0] = 1;
        return sphereItem({ center, r: rand.int(1, 5) });
      },
    },

    // 14
    {
      id: 'try-sphere-distance',
      kind: 'try',
      title: 'Your turn',
      say: 'How close do these two spheres come to each other? Think about the line through their centers.',
      prompt: `How far apart are the spheres $x^2 + y^2 + z^2 = ${SD_R1 ** 2}$ and $${centeredTex(SD_C2)} = ${SD_R2 ** 2}$ at their closest points? Give the exact value (\`sqrt\` works).`,
      figure(s) {
        const sp = s.space3d({ x: 480, y: 310, size: 560, range: [[-2.4, 6.6], [-2.4, 3.4], [-2.4, 2.4]], ticks: 0, yaw: 65, pitch: 15 });
        sp.parametric(P.sphere({ r: SD_R1 }), { color: C.blue, opacity: 0.5, mesh: [12, 6], res: [28, 14] });
        sp.parametric(P.sphere({ r: SD_R2, center: SD_C2 }), { color: C.red, opacity: 0.5, mesh: [12, 6], res: [28, 14] });
        sp.segment(SD_C1, SD_C2, { color: C.yellow, width: 4, dash: true });
        sp.point(SD_C1, { color: C.blue, r: 7 });
        sp.point(SD_C2, { color: C.red, r: 7 });
      },
      answer: { type: 'number', value: SD_KEY, exact: true },
      hint: 'The closest points lie on the line through the centers: distance between the centers, minus both radii.',
      solution: [
        `Sphere one has center $${ptTex(SD_C1)}$ and radius $${SD_R1}$; sphere two has center $${ptTex(SD_C2)}$ and radius $${SD_R2}$.`,
        `The centers are $\\sqrt{${sqSumTex(sub(SD_C2, SD_C1))}} = \\sqrt{${SD_D2}} \\approx ${Math.sqrt(SD_D2).toFixed(2)}$ apart, more than $${SD_R1} + ${SD_R2} = ${SD_R1 + SD_R2}$, so the spheres neither touch nor overlap.`,
        `Along the line of centers, each sphere uses up its radius: the gap is $\\sqrt{${SD_D2}} - ${SD_R1 + SD_R2} \\approx ${SD_GAP.toFixed(2)}$.`,
      ],
    },

    // 15
    {
      id: 'cp-compact',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what makes a set compact, and why does the open disk fail?',
      prompt: 'What does it mean for a set to be compact, and why is the open disk $x^2 + y^2 < 1$ not compact?',
      points: [
        'Compact means closed and bounded',
        'Closed means the set contains all of its boundary points',
        'The boundary of the open disk is the unit circle, and none of it is in the set',
        'So the open disk is bounded but not closed, hence not compact',
      ],
    },

    // 16
    {
      id: 'summary-sets',
      title: 'What you have now',
      scene(s) {
        const a = s.space3d({ x: 200, y: 255, size: 240, range: [[-2, 2.5], [-1, 3], [-2.6, 2]], ticks: 0, visible: false });
        const pa = a.point(A, { color: C.blue, visible: false });
        const pb = a.point(B, { color: C.red, visible: false });
        const hyp = a.segment(A, B, { color: C.yellow, width: 4, visible: false });
        const ball = a.parametric(P.sphere({ r: 0.9, center: B }), { color: C.blue, opacity: 0.35, mesh: [10, 5], res: [24, 12], visible: false });
        const p = s.plane({ x: 480, y: 255, width: 250, range: [-1, 5, -0.6, 4.4], labels: false, names: null, visible: false });
        const st = strip(p);
        const probe = p.disk([2, HI], PR, { open: true, color: C.purple, visible: false });
        const NL = numberLine(s, { x0: 680, x1: 880, y: 255, t0: -0.5, t1: 3, ticks: [[0, '0']] });
        const img = s.group(s.line(NL.X(0), 255, 890, 255, { color: C.green, width: 7 }), s.dot(NL.X(0), 255, { color: C.green, r: 8 })).set({ opacity: 0 });
        const imgT = s.tex('[0, \\infty)', { x: 780, y: 200, size: 34, color: C.green, visible: false });
        const caps = [
          ['spheres', 200],
          ['open and closed', 480],
          ['domain and image', 780],
        ].map(([t, x]) => s.text(t, { x, y: 430, size: 30, visible: false }));
        const next = s.text('Next: drawing surfaces by slicing them', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { a, pa, pb, hyp, ball, p, st, probe, NL, img, imgT, caps, next };
      },
      steps: [
        {
          say: 'Distance is Pythagoras twice; a sphere is every point at one distance, and completing the square finds its center and radius.',
          do: async (s, o) => {
            await s.all(o.a.draw(), o.caps[0].fadeIn());
            await s.all(o.pa.draw(), o.pb.draw());
            await o.hyp.draw();
            await o.ball.grow({ along: 'v' });
          },
        },
        {
          say: 'Boundary points touch both the set and its outside. Closed keeps them all, open keeps none, and compact is closed and bounded.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw(), o.caps[1].fadeIn());
            await s.all(...o.st.all.map((m) => m.fadeIn({ shift: [0, 0] })));
            await o.probe.draw();
          },
        },
        {
          say: 'And a function has a domain, a target, and an image. Next: drawing surfaces by slicing them.',
          do: async (s, o) => {
            await s.all(o.NL.axis.fadeIn(), ...o.NL.marks.map((m) => m.fadeIn()), o.caps[2].fadeIn());
            await s.all(o.img.fadeIn(), o.imgT.fadeIn());
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
