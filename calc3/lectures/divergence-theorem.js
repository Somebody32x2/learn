/**
 * Lecture 37 · The divergence theorem (Workbook 5.7). Design: calc3/PLAN.md § 37.
 * Both sides of every example are computed below with core/calc.js: the triple integral of the divergence
 * (integrate3, in spherical or cylindrical coordinates where the solid is round) and the outward flux through every
 * piece of the boundary (flux on a parametrization whose normal points out). They must agree, and must equal the
 * closed forms the narration speaks; a mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { integrate, integrate2, integrate3, flux, partial, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- checks and formatting

const TAU = 2 * Math.PI;
const PI = Math.PI;
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`divergence-theorem.js: ${what}`);
}
function ratOrNull(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-7 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  return null;
}
/** A computed value as typed exact text: p/q or p/q·π. */
function exactText(x) {
  const r = ratOrNull(x);
  if (r !== null) return r;
  const k = ratOrNull(x / PI);
  assert(k !== null, `${x} is neither p/q nor p/q·π`);
  const [p, q] = k.split('/');
  const top = p === '1' ? 'pi' : p === '-1' ? '-pi' : `${p}pi`;
  return q ? `${top}/${q}` : top;
}
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const PTS3 = [[0.3, 0.7, -0.4], [-1.1, 0.4, 0.9], [0.9, -1.3, 0.2], [1.7, 1.2, -0.8]];

/** A field from typed components: F(x, y, z) → [P, Q, R] with its TeX and numeric divergence. */
function field3(texts) {
  const fs = texts.map((t) => compile(t, ['x', 'y', 'z']));
  const F = (x, y, z) => fs.map((f) => f(x, y, z));
  F.tex = `\\langle ${texts.map((t) => toTex(parse(t, { vars: ['x', 'y', 'z'] }))).join(',\\ ')}\\rangle`;
  F.div = (x, y, z) => fs.reduce((s, f, i) => s + partial(f, [x, y, z], i), 0);
  return F;
}
/** Checks the numeric divergence against the typed closed form, then uses the closed form (cheap) from here on. */
function divIs(F, text, what) {
  const g = compile(text, ['x', 'y', 'z']);
  for (const p of PTS3) assert(close(F.div(...p), g(...p), 1e-5), `${what}: div is not ${text} at ${p}`);
  F.div = g;
}

/** ∭ over solids, in their natural coordinates; the error target is relative to the size of g on the solid. */
const tolFor = (g, corner, vol) => ({ tol: 1e-9 * Math.max(1, (Math.abs(g(...corner)) + Math.abs(g(...corner.map((c) => -c))) + 1) * vol) });
const overBall = (g, R) => integrate3((th, ph, rho) => g(rho * Math.sin(ph) * Math.cos(th), rho * Math.sin(ph) * Math.sin(th), rho * Math.cos(ph)) * rho * rho * Math.sin(ph), 0, TAU, 0, PI, 0, R, tolFor(g, [R, R, R], 4 * R ** 3));
const overCyl = (g, R, h) => integrate3((th, r, z) => g(r * Math.cos(th), r * Math.sin(th), z) * r, 0, TAU, 0, R, 0, h, tolFor(g, [R, R, h], 3 * R * R * h));
const overBox = (g, a) => integrate3(g, 0, a, 0, a, 0, a, tolFor(g, [a, a, a], a ** 3));

/** Outward boundary pieces [Φ, u0, u1, v0, v1] (Φ_u × Φ_v points out of the solid). */
const sphereOut = (R) => [[(ph, th) => [R * Math.sin(ph) * Math.cos(th), R * Math.sin(ph) * Math.sin(th), R * Math.cos(ph)], 0, PI, 0, TAU]];
const cylOut = (R, h) => [
  [(th, z) => [R * Math.cos(th), R * Math.sin(th), z], 0, TAU, 0, h], // side
  [(r, th) => [r * Math.cos(th), r * Math.sin(th), h], 0, R, 0, TAU], // top, normal up
  [(th, r) => [r * Math.cos(th), r * Math.sin(th), 0], 0, TAU, 0, R], // bottom, normal down
];
/** The six faces of [0, a]³, each with its outward normal axis and sign. */
const cubeFaces = (a) => [0, 1, 2].flatMap((k) => [a, 0].map((c) => {
  const sign = c === a ? 1 : -1;
  const at = (u, v) => {
    const p = [u, v];
    p.splice(k, 0, c);
    return p;
  };
  return { k, c, sign, at };
}));
const cubeFlux = (F, a) => cubeFaces(a).map(({ k, sign, at }) => integrate2((u, v) => sign * F(...at(u, v))[k], 0, a, 0, a));
/** Outward flux through each piece; `scale` (the expected size) sets a relative error target. */
const outFlux = (F, pieces, scale = 1) => pieces.map(([Phi, ...lim]) => flux(F, Phi, ...lim, { tol: 1e-8 * Math.max(1, Math.abs(scale)) }));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------- data

/** Beat 1: cells of the cube [0.5, 2.5]³ in the radial field. */
const RADIAL = field3(['x', 'y', 'z']);
divIs(RADIAL, '3', 'radial');
const LO = 0.5;
const CELL = 1;
const CUTS = [LO, LO + CELL, LO + 2 * CELL];
/** Face centres of the 2 × 2 × 2 cells: [point, axis]; kind 'in' (the wall x = 0.5…), 'out' (2.5) or 'shared' (1.5). */
const FACES = [];
for (const k of [0, 1, 2]) for (const c of CUTS) for (const a of [1, 2]) for (const b of [1, 2]) {
  const p = [a, b];
  p.splice(k, 0, c);
  FACES.push({ p, k, kind: c === CUTS[0] ? 'in' : c === CUTS[2] ? 'out' : 'shared' });
}
/** Net outflow of the cell [a, a+1]³, face by face (each face has area 1 and F·n is constant on it). */
const cellOut = (a) => [0, 1, 2].reduce((s, k) => {
  const hi = [a + 0.5, a + 0.5, a + 0.5];
  const lo = hi.slice();
  hi[k] = a + 1;
  lo[k] = a;
  return s + RADIAL(...hi)[k] - RADIAL(...lo)[k];
}, 0);
const ONE_CELL = cellOut(LO + CELL); // the front cell
assert(close(ONE_CELL, 3 * CELL ** 3), 'one cell: out − in = div · ΔV');
const BIG = (2 * CELL) ** 3;
const TOTAL_OUT = sum(FACES.filter((f) => f.kind !== 'shared').map(({ p, k, kind }) => (kind === 'out' ? 1 : -1) * RADIAL(...p)[k] * CELL * CELL));
assert(close(TOTAL_OUT, 3 * BIG) && close(TOTAL_OUT, integrate3(RADIAL.div, LO, LO + 2, LO, LO + 2, LO, LO + 2)), 'cells: boundary flux = 3 · 8');
const HI = LO + 2 * CELL;
/** The three far walls (x, y or z = 2.5) and the three near ones (0.5): four unit faces each, F·n constant on each wall. */
const wallSum = (kind) => sum(FACES.filter((f) => f.kind === kind).map(({ p, k }) => RADIAL(...p)[k] * CELL * CELL));
const OUT_SUM = wallSum('out');
const IN_SUM = wallSum('in');
assert(close(OUT_SUM, 3 * 4 * HI) && close(IN_SUM, 3 * 4 * LO) && close(OUT_SUM - IN_SUM, TOTAL_OUT), 'cells: 30 − 6 = 24');
assert(close(ONE_CELL, 3 * (LO + 2 * CELL - (LO + CELL))), 'one cell: 3(2.5 − 1.5)');
const faceField = (kinds) => {
  const pts = FACES.filter((f) => kinds.includes(f.kind));
  const pick = (x, y, z) => pts.find(({ p }) => Math.abs(p[0] - x) + Math.abs(p[1] - y) + Math.abs(p[2] - z) < 1e-9);
  return {
    points: pts.map((f) => f.p),
    F: (x, y, z) => {
      const f = pick(x, y, z);
      const v = [0, 0, 0];
      if (f) v[f.k] = RADIAL(x, y, z)[f.k];
      return v;
    },
  };
};

/** Beat 2: the sphere of radius 2 in the radial field. */
const SR = 2;
const S_VOL = overBall(() => 1, SR);
const S_DIV = overBall(RADIAL.div, SR);
const S_FLUX = sum(outFlux(RADIAL, sphereOut(SR)));
assert(close(S_VOL, (32 * PI) / 3) && close(S_DIV, 32 * PI) && close(S_FLUX, S_DIV), 'sphere: 32π both ways');

/** Beat 3: the unit cube, ⟨xy, yz, zx⟩. */
const F_CUBE = field3(['xy', 'yz', 'zx']);
divIs(F_CUBE, 'x + y + z', 'cube');
const CUBE_DIV = overBox(F_CUBE.div, 1);
const CUBE_FACES = cubeFlux(F_CUBE, 1);
assert(close(CUBE_DIV, 3 / 2) && close(sum(CUBE_FACES), CUBE_DIV), 'cube: 3/2 both ways');
/** The iterated integral, innermost first: dz gives x + y + 1/2, dy gives x + 1, dx gives 3/2. */
const CUBE_IN1 = (x, y) => x + y + 0.5;
const CUBE_IN2 = (x) => x + 1;
for (const [x, y] of [[0.2, 0.7], [0.9, 0.3]]) {
  assert(close(integrate((z) => F_CUBE.div(x, y, z), 0, 1), CUBE_IN1(x, y)) && close(integrate((t) => CUBE_IN1(x, t), 0, 1), CUBE_IN2(x)), 'cube: inner integrals');
}
assert(close(integrate(CUBE_IN2, 0, 1), CUBE_DIV), 'cube: outer integral');
/** The face x = 1: F·î = xy = y there, and ∬ y dy dz = 1/2. */
assert(close(integrate2((y, z) => F_CUBE(1, y, z)[0], 0, 1, 0, 1), 1 / 2) && close(CUBE_FACES[0], 1 / 2), 'cube: face x = 1');
const FACE_NAMES = ['x = 1', 'x = 0', 'y = 1', 'y = 0', 'z = 1', 'z = 0'];
const cubeArrows = (() => {
  const pts = [];
  for (const { k, c, sign, at } of cubeFaces(1)) for (const u of [0.3, 0.7]) for (const v of [0.3, 0.7]) pts.push({ p: at(u, v), k, sign, c });
  return {
    points: pts.map((q) => q.p),
    F: (x, y, z) => {
      const q = pts.find(({ p }) => Math.abs(p[0] - x) + Math.abs(p[1] - y) + Math.abs(p[2] - z) < 1e-9);
      const v = [0, 0, 0];
      if (q) v[q.k] = F_CUBE(x, y, z)[q.k];
      return v;
    },
  };
})();

/** Beat 4: ⟨x³, y³, z³⟩ through the unit sphere. */
const F_CUBIC = field3(['x^3', 'y^3', 'z^3']);
divIs(F_CUBIC, '3x^2 + 3y^2 + 3z^2', 'cubic');
const TRY_V = overBall(F_CUBIC.div, 1);
const TRY_KEY = keyed('12pi/5', TRY_V, 'try-div-sphere');
assert(close(sum(outFlux(F_CUBIC, sphereOut(1))), TRY_V), 'try-div-sphere: both sides');

/** Beat 5: the cylinder r ≤ 1, 0 ≤ z ≤ 2, ⟨x, y, z²⟩. */
const F_CYL = field3(['x', 'y', 'z^2']);
divIs(F_CYL, '2 + 2z', 'cylinder');
const CYL_H = 2;
const CYL_DIV = overCyl(F_CYL.div, 1, CYL_H);
const [CYL_SIDE, CYL_TOP, CYL_BOT] = outFlux(F_CYL, cylOut(1, CYL_H));
assert(close(CYL_DIV, 8 * PI) && close(CYL_SIDE, 4 * PI) && close(CYL_TOP, 4 * PI) && close(CYL_BOT, 0), 'cylinder: 8π = 4π + 4π + 0');
/** Slices z = c are disks of area π: ∭ = ∫₀² (2 + 2z)·π dz = π[2z + z²]₀² = π · 8. Side F·N = 1 over area 2π·2; top z² = 4 over area π. */
const CYL_BRACKET = 2 * CYL_H + CYL_H ** 2;
assert(close(integrate((z) => F_CYL.div(0, 0, z) * PI, 0, CYL_H), CYL_DIV) && close(PI * CYL_BRACKET, CYL_DIV), 'cylinder: π · 8');
assert(close(CYL_SIDE, 1 * TAU * CYL_H) && close(CYL_TOP, F_CYL(0, 0, CYL_H)[2] * PI), 'cylinder: side 1·2π·2, top 4·π');

/** Beat 6: the dome z = 4 − x² − y² closed by the disk, ⟨y, x, z⟩; then the bowl y = x² + z² with ⟨0, y, −z⟩. */
const F_DOME = field3(['y', 'x', 'z']);
divIs(F_DOME, '1', 'dome field');
const DOME = (r, th) => [r * Math.cos(th), r * Math.sin(th), 4 - r * r];
const DOME_VOL = integrate2((r, th) => (4 - r * r) * r, 0, 2, 0, TAU);
const DOME_DIRECT = flux(F_DOME, DOME, 0, 2, 0, TAU); // Φ_r × Φ_θ points up
const DISK_DOWN = flux(F_DOME, (th, r) => [r * Math.cos(th), r * Math.sin(th), 0], 0, TAU, 0, 2);
assert(close(DOME_VOL, 8 * PI) && close(DISK_DOWN, 0) && close(DOME_DIRECT, DOME_VOL - DISK_DOWN), 'dome: 8π − 0 = 8π');
/** ∫₀^{2π}∫₀²∫₀^{4−r²} r dz dr dθ: dz gives (4 − r²)r, dr gives [2r² − r⁴/4]₀² = 4, dθ gives 2π · 4. */
const DOME_R = integrate((r) => (4 - r * r) * r, 0, 2);
assert(close(DOME_R, 2 * 2 ** 2 - 2 ** 4 / 4) && close(TAU * DOME_R, DOME_VOL), 'dome: 2π · 4');
const F_BOWL = field3(['0', 'y', '-z']);
divIs(F_BOWL, '0', 'bowl field');
const BOWL = (r, th) => [r * Math.cos(th), r * r, r * Math.sin(th)]; // Φ_r × Φ_θ has negative y: outward
const BOWL_DIRECT = flux(F_BOWL, BOWL, 0, 1, 0, TAU);
const CAP_OUT = flux(F_BOWL, (th, r) => [r * Math.cos(th), 1, r * Math.sin(th)], 0, TAU, 0, 1); // normal +y
assert(close(CAP_OUT, PI) && close(BOWL_DIRECT, 0 - CAP_OUT) && close(BOWL_DIRECT, -PI), 'bowl: 0 − π = −π');
assert(close(CAP_OUT, F_BOWL(0, 1, 0)[1] * PI * 1 ** 2), 'bowl cap: F·ĵ = y = 1 times the area π');

/** Beat 7: radial fields ⟨ax, ay, az⟩. */
for (const [a, R] of [[1, 1], [2, 3], [-1, 2]]) {
  const Fa = (x, y, z) => [a * x, a * y, a * z];
  assert(close(sum(outFlux(Fa, sphereOut(R))), 4 * PI * a * R ** 3), 'fill-div sphere');
  assert(close(sum(cubeFlux(Fa, 1)), 3 * a), 'fill-div cube');
}

/** Beat 8: ⟨x, −y, 0⟩ has divergence 0 but isn't zero. */
const F_SADDLE = field3(['x', '-y', '0']);
divIs(F_SADDLE, '0', 'try-div-tf b');
assert(close(sum(outFlux(F_SADDLE, sphereOut(1))), 0), 'try-div-tf b: zero flux');

/** Beat 9: F = k through the dome alone. */
const F_UP = field3(['0', '0', '1']);
const UP_DOME = flux(F_UP, DOME, 0, 2, 0, TAU);
const UP_DISK = flux(F_UP, (th, r) => [r * Math.cos(th), r * Math.sin(th), 0], 0, TAU, 0, 2);
assert(close(UP_DOME, 4 * PI) && close(UP_DISK, -4 * PI), 'F = k: dome 4π, disk −4π');
assert(close(UP_DOME, PI * 2 ** 2), 'F = k: dome flux is the area of the shadow disk r ≤ 2');

// ---------------------------------------------------------------- workout

/** Fields: typed components, the divergence, and its form in spherical / cylindrical coordinates (with the Jacobian). */
const WF = [
  { F: ['x^3', 'y^3', 'z^3'], div: '3x^2 + 3y^2 + 3z^2', divParts: '3x^2 + 3y^2 + 3z^2', divTex: '3(x^2 + y^2 + z^2)', sph: '3\\rho^2\\cdot\\rho^2\\sin\\varphi', cyl: '3(r^2 + z^2)\\,r' },
  { F: ['xy', 'yz', 'zx'], div: 'x + y + z', divParts: 'y + z + x', divTex: 'y + z + x', sph: null, cyl: '(r\\cos\\theta + r\\sin\\theta + z)\\,r' },
  { F: ['x', 'y', 'z^2'], div: '2 + 2z', divParts: '1 + 1 + 2z', divTex: '2 + 2z', sph: '(2 + 2\\rho\\cos\\varphi)\\,\\rho^2\\sin\\varphi', cyl: '(2 + 2z)\\,r' },
  { F: ['x + y^2', 'y - z', 'z + x^2'], div: '3', divParts: '1 + 1 + 1', divTex: '3', sph: '3\\rho^2\\sin\\varphi', cyl: '3r' },
  { F: ['x^3', 'y^3', '0'], div: '3x^2 + 3y^2', divParts: '3x^2 + 3y^2 + 0', divTex: '3(x^2 + y^2)', sph: '3\\rho^2\\sin^2\\varphi\\cdot\\rho^2\\sin\\varphi', cyl: '3r^2\\cdot r' },
].map((w, i) => {
  const F = field3(w.F);
  divIs(F, w.div, `workout field ${i}`);
  return { ...w, Fn: F };
});

/** c₁m₁ + c₂m₂ + … in TeX (zero terms dropped, unit coefficients hidden), in parentheses when it has several terms. */
function polyTex(terms) {
  const parts = terms.filter(([c]) => Math.abs(c) > 1e-12).map(([c, m]) => (!m ? texNum(c) : close(c, 1) ? m : `${texNum(c)}\\,${m}`));
  if (!parts.length) return '0';
  return parts.length > 1 ? `\\left(${parts.join(' + ')}\\right)` : parts[0];
}
/**
 * The integrand after the innermost integral, per field and solid (closed forms, checked numerically in iterSteps):
 * ball (dρ first): s·sin φ + sc·sin φ cos φ + s3·sin³ φ; cylinder (dr first): cs·(cos θ + sin θ) + z2·z² + z·z + c;
 * cube [0, a]³ (dz first): x2·x² + y2·y² + x·x + y·y + c.
 */
const ITER = [
  { ball: (R) => ({ s: (3 * R ** 5) / 5 }), cyl: (R) => ({ z2: (3 * R * R) / 2, c: (3 * R ** 4) / 4 }), box: (a) => ({ x2: 3 * a, y2: 3 * a, c: a ** 3 }) },
  { ball: null, cyl: (R) => ({ cs: R ** 3 / 3, z: (R * R) / 2 }), box: (a) => ({ x: a, y: a, c: (a * a) / 2 }) },
  { ball: (R) => ({ s: (2 * R ** 3) / 3, sc: R ** 4 / 2 }), cyl: (R) => ({ z: R * R, c: R * R }), box: (a) => ({ c: 2 * a + a * a }) },
  { ball: (R) => ({ s: R ** 3 }), cyl: (R) => ({ c: (3 * R * R) / 2 }), box: (a) => ({ c: 3 * a }) },
  { ball: (R) => ({ s3: (3 * R ** 5) / 5 }), cyl: (R) => ({ c: (3 * R ** 4) / 4 }), box: (a) => ({ x2: 3 * a, y2: 3 * a }) },
];
/** The two intermediate lines of the iterated integral (innermost done, middle done), each checked against calc.js. */
function iterSteps(f, solid, R, h, value) {
  const k = ITER[f][solid](R);
  const g = (key) => k[key] ?? 0;
  const div = WF[f].Fn.div;
  const what = `workout ${f} ${solid} ${R} ${h}`;
  if (solid === 'ball') {
    const [A, B, C3] = [g('s'), g('sc'), g('s3')];
    const g1 = (ph) => A * Math.sin(ph) + B * Math.sin(ph) * Math.cos(ph) + C3 * Math.sin(ph) ** 3;
    const K = 2 * A + (4 * C3) / 3;
    for (const ph of [0.7, 2.1]) {
      const th = 0.4;
      const inner = integrate((rho) => div(rho * Math.sin(ph) * Math.cos(th), rho * Math.sin(ph) * Math.sin(th), rho * Math.cos(ph)) * rho * rho * Math.sin(ph), 0, R);
      assert(close(inner, g1(ph)), `${what}: ρ integral`);
    }
    assert(close(integrate(g1, 0, PI), K) && close(TAU * K, value), `${what}: φ and θ integrals`);
    return [
      `\\int_0^{2\\pi}\\!\\int_0^{\\pi} ${polyTex([[A, '\\sin\\varphi'], [B, '\\sin\\varphi\\cos\\varphi'], [C3, '\\sin^3\\varphi']])}\\,d\\varphi\\,d\\theta`,
      `\\int_0^{2\\pi} ${texNum(K)}\\,d\\theta`,
    ];
  }
  if (solid === 'cyl') {
    const [A, Bz, Cz, D] = [g('cs'), g('z'), g('z2'), g('c')];
    const g1 = (th, z) => A * (Math.cos(th) + Math.sin(th)) + Bz * z + Cz * z * z + D;
    const g2 = (z) => TAU * (Bz * z + Cz * z * z + D);
    for (const [th, z] of [[0.4, 0.3 * h], [2.0, 0.8 * h]]) {
      assert(close(integrate((r) => div(r * Math.cos(th), r * Math.sin(th), z) * r, 0, R), g1(th, z)), `${what}: r integral`);
      assert(close(integrate((t) => g1(t, z), 0, TAU), g2(z)), `${what}: θ integral`);
    }
    assert(close(integrate(g2, 0, h), value), `${what}: z integral`);
    return [
      `\\int_0^{${h}}\\!\\int_0^{2\\pi} ${polyTex([[A, '(\\cos\\theta + \\sin\\theta)'], [Cz, 'z^2'], [Bz, 'z'], [D, '']])}\\,d\\theta\\,dz`,
      `\\int_0^{${h}} ${polyTex([[TAU * Cz, 'z^2'], [TAU * Bz, 'z'], [TAU * D, '']])}\\,dz`,
    ];
  }
  const a = R;
  const [x2, y2, x1, y1, c] = [g('x2'), g('y2'), g('x'), g('y'), g('c')];
  const g1 = (x, y) => x2 * x * x + y2 * y * y + x1 * x + y1 * y + c;
  const c2 = (y2 * a ** 3) / 3 + (y1 * a * a) / 2 + c * a;
  const g2 = (x) => x2 * a * x * x + x1 * a * x + c2;
  for (const [x, y] of [[0.3 * a, 0.6 * a], [0.9 * a, 0.2 * a]]) {
    assert(close(integrate((z) => div(x, y, z), 0, a), g1(x, y)), `${what}: z integral`);
    assert(close(integrate((t) => g1(x, t), 0, a), g2(x)), `${what}: y integral`);
  }
  assert(close(integrate(g2, 0, a), value), `${what}: x integral`);
  return [
    `\\int_0^{${a}}\\!\\int_0^{${a}} ${polyTex([[x2, 'x^2'], [y2, 'y^2'], [x1, 'x'], [y1, 'y'], [c, '']])}\\,dy\\,dx`,
    `\\int_0^{${a}} ${polyTex([[x2 * a, 'x^2'], [x1 * a, 'x'], [c2, '']])}\\,dx`,
  ];
}
/** The divergence as an integrand: a sum gets parentheses, a product like 3(x² + y²) doesn't. */
const divFactor = (t) => (/^[^()]*[+-]/.test(t) ? `(${t})` : t);

function divItem({ f, solid, R, h }) {
  const w = WF[f];
  let value;
  let direct;
  let md;
  let setup;
  let coords;
  let bounds;
  if (solid === 'ball') {
    value = overBall(w.Fn.div, R);
    direct = sum(outFlux(w.Fn, sphereOut(R), value));
    md = `the sphere $x^2 + y^2 + z^2 = ${R * R}$`;
    coords = 'spherical coordinates, $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$';
    bounds = `$0 \\le \\rho \\le ${R}$ (center to sphere), $0 \\le \\varphi \\le \\pi$ (top to bottom), $0 \\le \\theta \\le 2\\pi$`;
    setup = `\\int_0^{2\\pi}\\!\\int_0^{\\pi}\\!\\int_0^{${R}} ${w.sph}\\,d\\rho\\,d\\varphi\\,d\\theta`;
  } else if (solid === 'cyl') {
    value = overCyl(w.Fn.div, R, h);
    direct = sum(outFlux(w.Fn, cylOut(R, h), value));
    md = `the closed cylinder $x^2 + y^2 \\le ${R * R}$, $0 \\le z \\le ${h}$ (side, top and bottom)`;
    coords = 'cylindrical coordinates, $dV = r\\,dr\\,d\\theta\\,dz$';
    bounds = `$0 \\le r \\le ${R}$, $0 \\le \\theta \\le 2\\pi$, $0 \\le z \\le ${h}$`;
    setup = `\\int_0^{${h}}\\!\\int_0^{2\\pi}\\!\\int_0^{${R}} ${w.cyl}\\,dr\\,d\\theta\\,dz`;
  } else {
    value = overBox(w.Fn.div, R);
    direct = sum(cubeFlux(w.Fn, R));
    md = `the cube $[0, ${R}]^3$ (all six faces)`;
    coords = 'rectangular coordinates with constant limits, $dV = dz\\,dy\\,dx$';
    bounds = `each of $x$, $y$, $z$ from $0$ to $${R}$`;
    setup = `\\int_0^{${R}}\\!\\int_0^{${R}}\\!\\int_0^{${R}} ${divFactor(w.divTex)}\\,dz\\,dy\\,dx`;
  }
  assert(close(direct, value, 1e-5), `workout ${f} ${solid} ${R} ${h}: divergence theorem fails (${direct} vs ${value})`);
  const [step1, step2] = iterSteps(f, solid, R, h, value);
  const text = keyed(exactText(value), value, `workout ${f} ${solid}`);
  const Ftex = field3(w.F).tex;
  return {
    prompt: `Use the divergence theorem to find the outward flux of $\\vec F = ${Ftex}$ through ${md}. Give the exact value.`,
    answer: { type: 'number', value: text },
    hints: [
      `$\\operatorname{div}\\vec F = P_x + Q_y + R_z$: differentiate each component by its own variable, then add.`,
      `The solid is ${solid === 'ball' ? 'a ball' : solid === 'cyl' ? 'a cylinder' : 'a cube'}: use ${coords}.`,
    ],
    solution: [
      `The surface is closed and oriented outward, and $\\vec F$ is smooth everywhere, so $\\iint_S \\vec F\\cdot d\\vec S = \\iiint_E \\operatorname{div}\\vec F\\,dV$ with $\\operatorname{div}\\vec F = P_x + Q_y + R_z = ${w.divParts}${w.divParts === w.divTex ? '' : ` = ${w.divTex}`}$.`,
      `In ${coords}, the solid is ${bounds}. Integrate the innermost variable first: $$\\begin{aligned} \\iiint_E ${divFactor(w.divTex)}\\,dV &= ${setup} \\\\ &= ${step1} \\\\ &= ${step2} \\\\ &= ${texNum(value)}. \\end{aligned}$$ Don't drop the Jacobian factor in $dV$.`,
      `Check: computing the flux through ${solid === 'ball' ? 'the sphere' : solid === 'cyl' ? 'the side, top and bottom' : 'the six faces'} directly gives the same number (numerically $${value.toFixed(4)}$).`,
    ],
  };
}
const WO_SOLIDS = [
  ['ball', [1, 2, 3]],
  ['cyl', [1, 2]],
  ['box', [1, 2]],
];
const WO_DIV = divItem({ f: 0, solid: 'ball', R: 2 });
assert(WO_DIV.answer.value === '384pi/5', 'wo-divergence is PLAN\'s 384π/5');

// ---------------------------------------------------------------- scene helpers

const L = { x: 45, anchor: [0, 0.5] };
const CAM = [-35, 20];
const dome = (sp, o = {}) => sp.parametric(DOME, { u: [0, 2], v: [0, TAU], res: [12, 32], edges: ['u1'], color: C.red, opacity: 0.4, mesh: [5, 10], ...o });
const diskZ0 = (sp, o = {}) => sp.parametric(P.disk({ r: 2, z: 0 }), { flip: true, color: C.red, opacity: 0.4, mesh: false, ...o });
/** A theorem stated on stage (left column): title, formula lines, note; reveal() writes them in turn. */
function banner(s, title, tex, { y, note, x = 45 } = {}) {
  const t = s.text(title, { x, y, size: 30, color: C.blue, anchor: [0, 0.5], visible: false });
  const fs = [tex].flat().map((line, i) => s.tex(line, { x: x + (i ? 30 : 0), y: y + 62 + 92 * i, size: 32, anchor: [0, 0.5], visible: false }));
  const n = note ? s.tex(note, { x, y: y + 62 + 92 * fs.length - 15, size: 30, color: C.muted, anchor: [0, 0.5], visible: false }) : null;
  return {
    t, fs, n,
    reveal: async () => {
      await t.fadeIn();
      for (const f of fs) await f.write({ duration: 1000 });
      if (n) await n.fadeIn();
    },
  };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'divergence-theorem',
  title: 'The divergence theorem',
  goals: [
    'State the divergence theorem $\\iint_{\\partial E}\\vec F\\cdot d\\vec S = \\iiint_E \\operatorname{div}\\vec F\\,dV$ for a solid $E$ with its boundary oriented outward',
    'Use it to compute fluxes through spheres, cubes and cylinders, and to handle open surfaces by adding a cap and subtracting it',
    'Read it physically: sources inside push flux out; zero divergence means zero net flux through closed surfaces',
  ],
  beats: [
    // 1
    {
      id: 'sources',
      title: 'What comes out was made inside',
      scene(s) {
        const sp = s.space3d({ x: 715, y: 300, size: 340, range: [[0, 3], [0, 3], [0, 3]], ticks: 0, axes: false, yaw: -50, pitch: 28, visible: false });
        const cells = [];
        for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) {
          const lo = [LO + a, LO + b, LO + c];
          cells.push(sp.cuboid(lo, lo.map((v) => v + CELL - 0.04), { color: C.blue, opacity: 0.16, visible: false }));
        }
        const front = cells[7]; // [1.5, 2.5]³
        const one = (() => {
          const a = LO + CELL;
          const pts = [];
          for (const k of [0, 1, 2]) for (const c of [a, a + CELL]) {
            const p = [a + 0.5, a + 0.5, a + 0.5];
            p[k] = c;
            pts.push(p);
          }
          return sp.field(RADIAL, { points: pts, scale: 0.28, color: C.orange, visible: false });
        })();
        const sh = faceField(['shared']);
        const shared = sp.field(sh.F, { points: sh.points, scale: 0.28, color: C.yellow, visible: false });
        const ou = faceField(['out']);
        const outer = sp.field(ou.F, { points: ou.points, scale: 0.28, color: C.blue, visible: false });
        const inn = faceField(['in']);
        const inner = sp.field(inn.F, { points: inn.points, scale: 0.28, color: C.red, visible: false });
        const hero = s.tex(`\\vec F = ${RADIAL.tex},\\ \\ \\operatorname{div}\\vec F = 1 + 1 + 1 = 3`, { ...L, y: 75, size: 32, visible: false });
        const r1 = s.tex(`\\text{out} - \\text{in} = 3(${LO + 2 * CELL} - ${LO + CELL}) = ${texNum(ONE_CELL)}`, { ...L, y: 150, size: 30, visible: false });
        const r1b = s.tex(`= (\\operatorname{div}\\vec F)\\,\\Delta V = 3\\cdot ${CELL ** 3}`, { ...L, y: 210, size: 30, color: C.orange, visible: false });
        const r2 = s.text('shared walls cancel', { ...L, y: 280, size: 30, color: C.yellow, visible: false });
        const r3 = s.tex(`\\text{boundary: } 3\\cdot 4\\cdot ${HI} - 3\\cdot 4\\cdot ${LO}`, { ...L, y: 345, size: 30, visible: false });
        const r3b = s.tex(`= ${texNum(OUT_SUM)} - ${texNum(IN_SUM)} = ${texNum(TOTAL_OUT)} = 3\\cdot ${BIG}`, { ...L, y: 405, size: 30, visible: false });
        const r4 = s.tex('\\iint_{\\col{red}{\\partial E}} \\vec F\\cdot d\\vec S = \\iiint_E \\operatorname{div}\\vec F\\,dV', { ...L, y: 478, size: 32, visible: false });
        const r4n = s.tex('\\col{red}{\\partial E}\\text{: the boundary surface of } E', { ...L, y: 548, size: 28, color: C.muted, visible: false });
        return { sp, cells, front, one, shared, outer, inner, hero, r1, r1b, r2, r3, r3b, r4, r4n };
      },
      steps: [
        {
          say: 'Divergence is outflow per unit volume. Take one small cell in the field $\\langle x, y, z\\rangle${x, y, z}: what leaves through its six walls, minus what comes in, is about its divergence times its volume.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.front.draw({ duration: 800 });
            await o.one.grow();
            await o.r1.write();
            await o.r1b.fadeIn();
          },
        },
        {
          say: 'Now fill a cube with cells. Every inside wall is shared by two cells, and what leaves one enters its neighbour. In the total, those cancel.',
          do: async (s, o) => {
            await o.one.fadeOut({ duration: 500 });
            await s.stagger(o.cells.filter((c) => c !== o.front).map((c) => () => c.draw({ duration: 500 })), 150);
            await o.shared.grow();
            await o.r2.fadeIn();
            await o.shared.fadeOut({ duration: 1200 });
          },
        },
        {
          say: "What survives is the flow through the outer walls: a strong flow out through the three walls far from the origin, a weak flow in through the three nearest it. So the flux out of the boundary is the total divergence inside: twenty-four, three times the cube's volume of eight.",
          do: async (s, o) => {
            await s.all(o.outer.grow(), o.inner.grow());
            await o.r3.write();
            await o.r3b.write();
            await o.r4.write({ duration: 1300 });
            await o.r4n.fadeIn();
            await o.sp.orbit(30, 4000);
          },
          hold: 3000,
        },
      ],
    },

    // 2
    {
      id: 'div-card',
      title: 'The theorem',
      scene(s) {
        const sp = s.space3d({ x: 705, y: 300, size: 360, range: 2.6, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric(P.sphere({ r: SR }), { color: C.red, opacity: 0.35, mesh: [12, 6], res: [32, 18], visible: false });
        const fl = S.flux(RADIAL, { n: [8, 5], scale: 0.35, visible: false });
        const card = banner(s, 'The divergence theorem', ['\\iint_{\\col{red}{\\partial E}} \\vec F\\cdot d\\vec S', '= \\iiint_E \\operatorname{div}\\vec F\\,dV'], { y: 55, note: '\\col{red}{\\partial E}\\text{: boundary, outward}' });
        const r1 = s.tex(`\\operatorname{div}${RADIAL.tex} = 1 + 1 + 1 = 3`, { ...L, y: 330, size: 30, visible: false });
        const r2 = s.tex(`\\iiint_E 3\\,dV = 3\\cdot\\frac43\\pi\\cdot ${SR}^3`, { ...L, y: 398, size: 32, visible: false });
        const r2b = s.tex(`= 3\\cdot ${texNum(S_VOL)} = \\col{green}{${texNum(S_DIV)}}`, { ...L, y: 488, size: 32, visible: false });
        const r3 = s.tex(`\\text{parametrized (flux lecture): } ${texNum(S_FLUX)}\\ \\checkmark`, { ...L, y: 552, size: 30, color: C.muted, visible: false });
        return { sp, S, fl, card, r1, r2, r2b, r3 };
      },
      steps: [
        {
          say: 'Here it is. For a solid $E${E} whose boundary is a closed surface oriented outward, the flux out through the boundary equals the triple integral of the divergence.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.S.grow({ along: 'v', duration: 1400 }));
            await o.card.reveal();
          },
        },
        {
          say: 'Take the sphere of radius two and the radial field. Its divergence is three, so the flux is three times the volume of the ball.',
          do: async (s, o) => {
            await o.fl.draw({ lag: 30 });
            await o.r1.write();
            await o.r2.write({ duration: 1000 });
            await o.r2b.write({ duration: 1000 });
          },
          hold: 2500,
        },
        {
          say: 'Thirty-two pi: exactly what we got in the flux lecture by parametrizing the sphere. No normal vectors, no parametrization.',
          do: async (s, o) => {
            await o.r3.fadeIn();
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-divergence',
      kind: 'lab',
      title: 'The divergence theorem in the lab',
      say: 'The flux calculator checks the divergence theorem on closed surfaces. See it on the sphere, then build a surface with a flux we choose.',
      prompt: 'The lab\u2019s **flux calculator**: for a closed surface it also works out $\\iiint_E \\nabla\\cdot\\vec F\\,dV$ over the solid inside (open the divergence theorem check), so you can compare it with the flux.',
      tool: 'flux',
      hide: ['ambient'],
      example: {
        values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi'], V: ['0', '2pi'], flip: false, F: ['x', 'y', 'z'] },
        params: { R: 2 },
        steps: [
          { note: 'The sphere of radius $2$ in the radial field: $\\nabla\\cdot\\vec F = 3$, so the flux is $3$ times the volume, $3 \\cdot \\frac{32\\pi}{3} = 32\\pi$.' },
          { note: '$\\vec F = \\langle x, y, -2z\\rangle$ has divergence $0$: nothing is made inside, so the flux out is $0$ even though the field crosses the sphere.', values: { F: ['x', 'y', '-2z'] } },
        ],
      },
      task: {
        prompt: 'Back to $\\vec F = \\langle x, y, z\\rangle$. Build a **closed** surface whose outward flux is $24\\pi \\approx 75.40$.',
        start: { values: { F: ['x', 'y', 'z'], flip: false } },
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (typeof r.flux !== 'number') return false;
          if (!['x', 'y', 'z'].every((c, i) => h.sameExpr(v.F?.[i], c, ['x', 'y', 'z']))) return 'Keep the radial field $\\vec F = \\langle x, y, z\\rangle$ and change the surface.';
          if (!r.closed) return 'The surface must be closed, with no edge, so it encloses a solid.';
          if (h.near(r.flux, -24 * Math.PI, 0.01)) return 'That is the inward flux: flip the normal so it points out.';
          return h.near(r.flux, 24 * Math.PI, 0.01) || `The flux is $${r.flux.toFixed(2)}$; you want $24\\pi \\approx 75.40$.`;
        },
        hint: '$\\nabla\\cdot\\vec F = 3$, so the flux is $3$ times the enclosed volume: you need a solid of volume $8\\pi$. The Ellipsoid preset has volume $\\frac43\\pi abc$.',
        solution: { values: { Phi: ['a sin u cos v', 'b sin u sin v', 'c cos u'], U: ['0', 'pi'], V: ['0', '2pi'], flip: false }, params: { a: 3, b: 2, c: 1 }, note: 'The ellipsoid with $a = 3$, $b = 2$, $c = 1$ has volume $\\frac43\\pi \\cdot 6 = 8\\pi$, so the flux is $3 \\cdot 8\\pi = 24\\pi$.' },
        success: '**$24\\pi$** from volume alone. With constant divergence the flux through any closed surface is that constant times the volume inside: no normals needed.',
      },
    },

    // 3
    {
      id: 'cube',
      title: 'A cube, six faces at once',
      scene(s) {
        const sp = s.space3d({ x: 710, y: 300, size: 300, range: [[-0.3, 1.6], [-0.3, 1.6], [-0.3, 1.6]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const box = sp.cuboid([0, 0, 0], [1, 1, 1], { color: C.red, opacity: 0.25, visible: false });
        const arr = sp.field(cubeArrows.F, { points: cubeArrows.points, scale: 0.6, color: C.blue, visible: false });
        const hero = s.tex(`\\vec F = ${F_CUBE.tex}`, { ...L, y: 70, size: 34, visible: false });
        // group the faces by flux; "x, y, z = 1" when a group's faces share the coordinate value (keeps the row left of the cube's z-axis)
        const faceGroup = (names) => (new Set(names.map((n) => n.split(' = ')[1])).size === 1 ? `${names.map((n) => n.split(' = ')[0]).join(', ')} = ${names[0].split(' = ')[1]}` : names.join(',\\ '));
        const faces = s.tex([...new Set(CUBE_FACES.map((v) => texNum(v)))].map((t) => `${faceGroup(FACE_NAMES.filter((_, i) => texNum(CUBE_FACES[i]) === t))}:\\ ${t}`).join(';\\quad '), { ...L, y: 145, size: 30, visible: false });
        const dv = s.tex('\\operatorname{div}\\vec F = y + z + x', { ...L, y: 225, size: 32, visible: false });
        const tri = [
          ['\\int_0^1\\!\\int_0^1\\!\\int_0^1 (x + y + z)\\,dz\\,dy\\,dx', 305],
          ['= \\int_0^1\\!\\int_0^1 \\left(x + y + \\frac12\\right)dy\\,dx', 400],
          [`= \\int_0^1 (x + 1)\\,dx = \\col{green}{${texNum(CUBE_DIV)}}`, 495],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 30, visible: false }));
        const res = s.tex(`\\iiint_E \\operatorname{div}\\vec F\\,dV = \\col{green}{${texNum(CUBE_DIV)}}`, { ...L, y: 225, size: 30, visible: false });
        const face = [
          ['x = 1:\\ \\ \\vec F\\cdot\\hat\\imath = xy = y', 305],
          [`\\int_0^1\\!\\int_0^1 y\\,dy\\,dz = ${texNum(CUBE_FACES[0])}`, 390],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 30, visible: false }));
        const chk = s.tex(`${CUBE_FACES.filter((v) => Math.abs(v) > 1e-9).map((v) => texNum(v)).join(' + ')} = ${texNum(sum(CUBE_FACES))}\\ \\checkmark`, { ...L, y: 485, size: 32, visible: false });
        return { sp, box, arr, hero, faces, dv, tri, res, face, chk };
      },
      steps: [
        {
          say: 'The unit cube, and $\\vec F = \\langle xy, yz, zx\\rangle${F equals x y, y z, z x}. The flux out of it is six face integrals, one per face, each with its own normal. Or one triple integral.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.box.draw({ duration: 900 });
            await o.arr.grow();
            await o.faces.fadeIn();
          },
        },
        {
          say: 'The divergence: differentiate $xy${x y} by $x${x}, $yz${y z} by $y${y}, $zx${z x} by $z${z}. That gives $y + z + x${y plus z plus x}.',
          do: async (s, o) => {
            await o.dv.write();
          },
        },
        {
          say: 'Integrate it over the cube, innermost first. The $z${z} integral leaves $x + y + \\tfrac12${x plus y plus one half}, the $y${y} integral leaves $x + 1${x plus one}, and the last one gives three halves.',
          do: async (s, o) => {
            await o.tri[0].write({ duration: 1000 });
            await o.tri[1].write({ duration: 1000 });
            await o.tri[2].write({ duration: 1000 });
          },
          hold: 3000,
        },
        {
          say: 'And the faces agree. On the face $x = 1${x equals one}, $\\vec F\\cdot\\hat\\imath${F dot i hat} is $y${y}, which integrates to one half; the faces $y = 1${y equals one} and $z = 1${z equals one} work the same way, and on the other three the field runs along the face.',
          do: async (s, o) => {
            await s.all(o.dv.fadeOut({ duration: 500 }), ...o.tri.map((t) => t.fadeOut({ duration: 500 })));
            await o.res.fadeIn();
            await o.face[0].write();
            await o.face[1].write();
            await o.chk.write();
            await o.sp.orbit(50, 4500);
          },
          hold: 2500,
        },
      ],
    },

    // 4
    {
      id: 'try-div-sphere',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Spherical coordinates will be your friend.',
      prompt: 'Find the outward flux of $\\vec F = \\langle x^3, y^3, z^3\\rangle$ through the unit sphere $x^2 + y^2 + z^2 = 1$. Exact value (type `pi` for π).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 300, size: 500, range: 1.6, ticks: 0 });
        const S = sp.parametric(P.sphere({ r: 1 }), { color: C.red, opacity: 0.35, mesh: [12, 6], res: [32, 18] });
        S.flux(F_CUBIC, { n: [8, 5], scale: 0.35 });
      },
      answer: { type: 'number', value: TRY_KEY },
      hint: '$\\operatorname{div}\\vec F = 3x^2 + 3y^2 + 3z^2 = 3\\rho^2$, and $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$.',
      solution: [
        '$\\operatorname{div}\\vec F = 3x^2 + 3y^2 + 3z^2 = 3\\rho^2$ (since $\\rho^2 = x^2 + y^2 + z^2$). The unit ball is $0 \\le \\rho \\le 1$, $0 \\le \\varphi \\le \\pi$, $0 \\le \\theta \\le 2\\pi$, and $dV = \\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta$.',
        `$$\\begin{aligned} \\iiint_E 3\\rho^2\\,dV &= \\int_0^{2\\pi}\\!\\int_0^{\\pi}\\!\\int_0^1 3\\rho^2\\cdot\\rho^2\\sin\\varphi\\,d\\rho\\,d\\varphi\\,d\\theta \\\\ &= \\int_0^{2\\pi}\\!\\int_0^{\\pi} \\tfrac35\\sin\\varphi\\,d\\varphi\\,d\\theta \\qquad \\textstyle\\int_0^1 3\\rho^4\\,d\\rho = \\frac35 \\\\ &= \\int_0^{2\\pi} \\tfrac65\\,d\\theta \\qquad \\textstyle\\int_0^{\\pi}\\sin\\varphi\\,d\\varphi = 2 \\\\ &= ${texNum(TRY_V)}. \\end{aligned}$$`,
        'Forgetting the Jacobian $\\rho^2\\sin\\varphi$ is the usual slip; so is writing $\\operatorname{div}\\vec F$ as a vector.',
      ],
    },

    // 5
    {
      id: 'cylinder',
      title: 'A cylinder, checked both ways',
      scene(s) {
        const sp = s.space3d({ x: 735, y: 280, size: 330, range: [[-1.5, 1.5], [-1.5, 1.5], [0, 2.9]], ticks: 0, yaw: CAM[0], pitch: 24, visible: false });
        const side = sp.parametric(P.cylinder({ r: 1, h: [0, CYL_H] }), { color: C.red, opacity: 0.3, mesh: [12, 4], visible: false });
        const top = sp.parametric(P.disk({ r: 1, z: CYL_H }), { color: C.red, opacity: 0.4, mesh: false, visible: false });
        const bot = sp.parametric(P.disk({ r: 1, z: 0 }), { flip: true, color: C.red, opacity: 0.4, mesh: false, visible: false });
        const fs = side.flux(F_CYL, { n: [10, 2], scale: 0.25, visible: false });
        const ft = top.flux(F_CYL, { n: [6, 2], scale: 0.15, visible: false });
        const hero = s.tex(`\\vec F = ${F_CYL.tex},\\ \\ r \\le 1,\\ 0 \\le z \\le ${CYL_H}`, { ...L, y: 70, size: 32, visible: false });
        const dv = s.tex('\\operatorname{div}\\vec F = 1 + 1 + 2z = 2 + 2z', { ...L, y: 145, size: 32, visible: false });
        const tri = [
          ['\\iiint_E (2 + 2z)\\,dV', 220, 30],
          [`= \\int_0^{${CYL_H}} (2 + 2z)\\cdot\\pi\\,dz`, 308, 30],
          ['\\text{slice at height } z\\text{: a disk of area } \\pi\\cdot 1^2', 372, 28],
          [`= \\pi\\left[2z + z^2\\right]_0^{${CYL_H}} = \\pi\\cdot ${CYL_BRACKET} = \\col{green}{${texNum(CYL_DIV)}}`, 435, 30],
        ].map(([t, y, size], i) => s.tex(t, { ...L, y, size, color: i === 2 ? C.muted : undefined, visible: false }));
        const res = s.tex(`\\iiint_E \\operatorname{div}\\vec F\\,dV = \\col{green}{${texNum(CYL_DIV)}}`, { ...L, y: 145, size: 30, visible: false });
        const rows = [
          ['\\text{side: } \\vec N = \\langle\\cos\\theta, \\sin\\theta, 0\\rangle', 220],
          ['\\vec F\\cdot\\vec N = \\cos^2\\theta + \\sin^2\\theta = 1', 285],
          [`\\int_0^{2\\pi}\\!\\int_0^{${CYL_H}} 1\\,dz\\,d\\theta = ${texNum(CYL_SIDE)}`, 355],
          [`\\text{top } (\\vec N = \\hat k)\\text{: } z^2 = ${F_CYL(0, 0, CYL_H)[2]},\\ \\ ${F_CYL(0, 0, CYL_H)[2]}\\cdot\\pi = ${texNum(CYL_TOP)}`, 425],
          [`\\text{bottom } (\\vec N = -\\hat k)\\text{: } {-z^2} = 0,\\ \\ ${texNum(CYL_BOT)}`, 485],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 30, visible: false }));
        const tot = s.tex(`${texNum(CYL_SIDE)} + ${texNum(CYL_TOP)} + ${texNum(CYL_BOT)} = ${texNum(CYL_SIDE + CYL_TOP + CYL_BOT)}\\ \\checkmark`, { ...L, y: 548, size: 30, color: C.green, visible: false });
        return { sp, side, top, bot, fs, ft, hero, dv, tri, res, rows, tot };
      },
      steps: [
        {
          say: 'A solid cylinder of radius one and height two, in the field $\\langle x, y, z^2\\rangle${x, y, z squared}. Its divergence is $2 + 2z${two plus two z}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await s.all(o.side.grow({ duration: 1200 }), o.top.grow({ duration: 1200 }), o.bot.grow({ duration: 1200 }));
            await o.dv.write();
          },
        },
        {
          say: 'Each horizontal slice is a disk of area pi, so the triple integral is pi times the integral of $2 + 2z${two plus two z} from zero to two: eight pi.',
          do: async (s, o) => {
            await o.tri[0].write({ duration: 800 });
            await o.tri[1].write({ duration: 1000 });
            await o.tri[2].fadeIn();
            await o.tri[3].write({ duration: 1100 });
          },
          hold: 2500,
        },
        {
          say: 'Now the hard way, piece by piece. On the side the outward normal is $\\langle\\cos\\theta, \\sin\\theta, 0\\rangle${cos theta, sin theta, zero}, so $\\vec F\\cdot\\vec N${F dot N} is one, and the side carries its area: four pi.',
          do: async (s, o) => {
            await s.all(o.dv.fadeOut({ duration: 500 }), ...o.tri.map((t) => t.fadeOut({ duration: 500 })));
            await o.res.fadeIn();
            await s.all(o.fs.draw({ lag: 30 }), o.rows[0].write());
            await o.rows[1].write();
            await o.rows[2].write();
          },
          hold: 2500,
        },
        {
          say: 'On the top the normal is $\\hat k${k hat}, and $z^2${z squared} is four there: four times the area pi. On the bottom, $z${z} is zero, so nothing. Eight pi again.',
          do: async (s, o) => {
            await s.all(o.ft.draw({ lag: 30 }), o.rows[3].write());
            await s.all(o.bot.indicate(), o.rows[4].write());
            await o.tot.write();
            await o.sp.orbit(30, 4000);
          },
        },
      ],
    },

    // 6
    {
      id: 'close-surface',
      title: 'Closing an open surface',
      scene(s) {
        const sp = s.space3d({ x: 715, y: 290, size: 360, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 5]], ticks: 0, yaw: CAM[0], pitch: CAM[1], interactive: false, visible: false });
        const D = dome(sp, { visible: false });
        const B = diskZ0(sp, { visible: false });
        const fd = D.flux(F_DOME, { n: [2, 8], scale: 0.2, visible: false });
        const sp2 = s.space3d({ x: 715, y: 300, size: 400, range: [[-1.4, 1.4], [-0.2, 1.6], [-1.4, 1.4]], ticks: 0, yaw: -12, pitch: 16, visible: false });
        const bowl = sp2.parametric(BOWL, { u: [0, 1], v: [0, TAU], res: [10, 32], edges: ['u1'], color: C.red, opacity: 0.4, mesh: [5, 10], visible: false });
        const cap = sp2.parametric((r, th) => [r * Math.cos(th), 1, r * Math.sin(th)], { u: [0, 1], v: [0, TAU], res: [6, 32], edges: [], flip: true, color: C.red, opacity: 0.4, mesh: false, visible: false });
        const fb = bowl.flux(F_BOWL, { n: [2, 8], scale: 0.4, visible: false });
        const rows = [
          ['\\text{dome } z = 4 - x^2 - y^2', 55, 30],
          [`\\vec F = ${F_DOME.tex},\\ \\ \\operatorname{div}\\vec F = 1`, 110, 30],
          ['\\iiint_E 1\\,dV = \\int_0^{2\\pi}\\!\\int_0^2\\!\\int_0^{4 - r^2} r\\,dz\\,dr\\,d\\theta', 190, 30],
          ['= \\int_0^{2\\pi}\\!\\int_0^2 (4r - r^3)\\,dr\\,d\\theta', 285, 30],
          [`= 2\\pi\\left[2r^2 - \\frac{r^4}{4}\\right]_0^2 = 2\\pi\\cdot ${texNum(DOME_R)} = \\col{green}{${texNum(DOME_VOL)}}`, 385, 30],
          ['dV = r\\,dz\\,dr\\,d\\theta', 458, 28, C.muted],
          [`\\text{disk } (\\vec N = -\\hat k)\\text{: } \\vec F\\cdot\\vec N = -z = ${texNum(DISK_DOWN)}`, 505, 30],
          [`\\text{dome} = ${texNum(DOME_VOL)} - ${texNum(DISK_DOWN)} = \\col{green}{${texNum(DOME_DIRECT)}}\\ \\checkmark`, 552, 30],
        ].map(([t, y, size, color]) => s.tex(t, { ...L, y, size, color, visible: false }));
        const brows = [
          ['\\text{bowl } y = x^2 + z^2', 80],
          [`\\vec F = ${F_BOWL.tex},\\ \\ \\operatorname{div}\\vec F = 0`, 150],
          ['\\text{bowl} + \\text{cap} = \\iiint_E 0\\,dV = 0', 225],
          ['\\text{cap } y = 1,\\ \\vec N = \\hat\\jmath\\text{: } \\vec F\\cdot\\vec N = y = 1', 305],
          [`\\iint_{\\text{cap}} 1\\,dS = \\pi\\cdot 1^2 = ${texNum(CAP_OUT)}`, 380],
          [`\\text{bowl} = 0 - ${texNum(CAP_OUT)} = \\col{green}{${texNum(BOWL_DIRECT)}}\\ \\checkmark`, 460],
        ].map(([t, y]) => s.tex(t, { ...L, y, size: 30, visible: false }));
        return { sp, D, B, fd, sp2, bowl, cap, fb, rows, brows };
      },
      steps: [
        {
          say: "The divergence theorem needs a closed surface. The dome from the flux lecture isn't closed, but add the disk underneath and it is.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.D.grow({ duration: 1300 });
            await o.B.grow({ duration: 900 });
          },
        },
        {
          say: 'Apply the theorem to the whole closed surface first. With divergence one, the total flux is just the volume under the dome; in cylindrical coordinates that comes to eight pi.',
          do: async (s, o) => {
            await o.rows[1].write();
            await o.rows[2].write({ duration: 1300 });
            await o.rows[3].write({ duration: 1000 });
            await o.rows[4].write({ duration: 1100 });
            await o.rows[5].fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'Now subtract the cap. On the disk the outward normal points down, so $\\vec F\\cdot\\vec N${F dot N} is $-z${minus z}, which is zero there. So the dome gets eight pi, as we found the hard way.',
          do: async (s, o) => {
            await o.rows[6].write();
            await o.fd.draw({ lag: 30 });
            await o.rows[7].write();
          },
        },
        {
          say: 'Same trick for the bowl from the flux lecture, opening along the y-axis. The field has divergence zero, so the closed surface, bowl plus cap, has total flux zero.',
          do: async (s, o) => {
            await s.all(o.sp.fadeOut({ duration: 600 }), ...o.rows.map((r) => r.fadeOut({ duration: 600 })));
            await o.sp2.draw();
            await s.all(o.bowl.grow({ duration: 1200 }), o.brows[0].write());
            await s.all(o.cap.grow({ duration: 800 }), o.brows[1].write());
            await o.brows[2].write();
          },
        },
        {
          say: "On the cap at $y = 1${y equals one} the outward normal is $\\hat\\jmath${j hat}, so $\\vec F\\cdot\\vec N${F dot N} is $y${y}, which is one: the cap carries its area, pi. So the bowl's outward flux is minus pi: net flow into the bowl.",
          do: async (s, o) => {
            await o.brows[3].write();
            await o.brows[4].write();
            await o.fb.draw({ lag: 30 });
            await o.brows[5].write();
          },
          hold: 2500,
        },
      ],
    },

    // 7
    {
      id: 'fill-div',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Two quick ones with the radial field, for any constant a.',
      prompt: 'Let $\\vec F = \\langle ax, ay, az\\rangle$ for a constant $a$. Give the outward flux as an expression in $a$ (and the radius $R$; type `R`).',
      lines: [
        ['\\text{through the sphere of radius } R:\\ ', { id: 'sphere', answer: { type: 'expr', value: '4pi a R^3', vars: ['a', 'R'], domain: { a: [-3, 3], R: [0.5, 3] } }, width: 5, hint: '$\\operatorname{div}\\vec F = 3a$, times the volume $\\frac43\\pi R^3$.' }],
        ['\\text{through the unit cube } [0,1]^3:\\ ', { id: 'cube', answer: { type: 'expr', value: '3a', vars: ['a'] }, width: 3, hint: 'Divergence times volume, and the volume is 1.' }],
      ],
      solution: [
        '$\\operatorname{div}\\vec F = a + a + a = 3a$, a constant, so the flux is $3a$ times the volume.',
        'Sphere: $3a\\cdot\\frac43\\pi R^3 = 4\\pi a R^3$. Unit cube: $3a\\cdot 1 = 3a$.',
      ],
    },

    // 8
    {
      id: 'try-div-tf',
      kind: 'try',
      title: 'True or false',
      say: 'Select all the true statements. Think about what divergence can and cannot tell you.',
      prompt: 'Select **all** true statements. (Every field here is smooth on all of $\\mathbb{R}^3$.)',
      answer: { type: 'multi', value: ['a', 'c'] },
      choices: [
        { id: 'a', label: 'If $\\operatorname{div}\\vec F = 0$ everywhere, the flux through every closed surface is $0$.', why: 'True: the triple integral of zero is zero.' },
        { id: 'b', label: 'If the flux through a sphere is $0$, then $\\vec F = \\vec 0$ inside it.', why: 'Sources and sinks can cancel: $\\langle x, -y, 0\\rangle$ has divergence $0$, so zero flux, but it isn\'t zero.' },
        { id: 'c', label: 'The flux of $\\operatorname{curl}\\vec G$ through a closed surface is $0$.', why: 'True: $\\operatorname{div}(\\operatorname{curl}\\vec G) = 0$, so the triple integral vanishes.' },
        { id: 'd', label: 'The theorem applies directly to the open upper hemisphere.', why: 'It needs a closed surface: add the disk underneath, then subtract its flux.' },
      ],
      hint: 'Each statement is about $\\iiint_E \\operatorname{div}\\vec F\\,dV$. When is that forced to be zero, and what does zero not tell you?',
      solution: [
        '**(a)** True: with $\\operatorname{div}\\vec F = 0$ the theorem gives $\\iiint_E 0\\,dV = 0$ for every solid.',
        '**(b)** False: the theorem only says the *total* divergence is zero. $\\vec F = \\langle x, -y, 0\\rangle$ has $\\operatorname{div}\\vec F = 1 - 1 + 0 = 0$ (flow comes in along $y$ and leaves along $x$), so its flux through any sphere is $0$, yet $\\vec F \\ne \\vec 0$.',
        '**(c)** True: $\\nabla\\cdot(\\nabla\\times\\vec G) = 0$ for every smooth $\\vec G$.',
        '**(d)** False: the hemisphere has an edge. Close it with the disk, use the theorem on the half-ball, and subtract the disk\'s flux.',
      ],
    },

    // 9
    {
      id: 'mistake-open',
      title: 'The trap: an open surface',
      scene(s) {
        const sp = s.space3d({ x: 740, y: 290, size: 340, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 5]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const D = dome(sp, { visible: false });
        const B = diskZ0(sp, { visible: false });
        const up = sp.field(F_UP, { grid: [3, 3, 2], bounds: [[-1.6, 1.6], [-1.6, 1.6], [0.8, 3.2]], scale: 0.7, color: C.muted, visible: false });
        const fd = D.flux(F_UP, { n: [2, 8], scale: 0.6, visible: false });
        const fb = B.flux(F_UP, { n: [10, 2], scale: 0.6, visible: false });
        const bad = s.tex(`\\text{dome alone: } \\iiint_E \\operatorname{div}\\vec F\\,dV = ${texNum(DOME_VOL)}\\,?`, { ...L, y: 80, size: 32, color: C.yellow, visible: false });
        const why = s.text('right only by luck: the disk happened to carry 0', { ...L, y: 180, size: 30, color: C.muted, width: 440, align: 'left', visible: false });
        const k1 = s.tex('\\vec F = \\hat k:\\ \\ \\operatorname{div}\\vec F = 0', { ...L, y: 170, size: 32, visible: false });
        const k2a = s.tex('\\text{dome: } \\vec F\\cdot\\vec N = 1', { ...L, y: 240, size: 30, visible: false });
        const k2 = s.tex(`\\iint_{x^2 + y^2 \\le 4} 1\\,dA = \\col{blue}{${texNum(UP_DOME)}} \\ne 0`, { ...L, y: 315, size: 30, visible: false });
        const k3 = s.tex(`\\text{disk: } \\vec F\\cdot(-\\hat k) = -1,\\ \\ \\col{red}{{${texNum(UP_DISK)}}}`, { ...L, y: 400, size: 30, visible: false });
        const k4 = s.tex(`\\text{total: } ${texNum(UP_DOME)} ${texNum(UP_DISK)} = 0\\ \\checkmark`, { ...L, y: 475, size: 32, color: C.green, visible: false });
        const kn = s.tex('\\vec N = \\langle -g_x, -g_y, 1\\rangle = \\langle 2x, 2y, 1\\rangle', { ...L, y: 548, size: 28, color: C.muted, visible: false });
        return { sp, D, B, up, fd, fb, bad, why, k1, k2a, k2, k3, k4, kn };
      },
      steps: [
        {
          say: "Here's the trap: applying the theorem to a surface with an edge. For the dome alone, the volume eight pi looked right, but only because the disk happened to carry nothing.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.D.grow({ duration: 1200 }));
            await o.bad.write();
            await o.why.fadeIn();
            await s.strike(o.bad, { color: 'red' });
          },
        },
        {
          say: 'Change the field to $\\vec F = \\hat k${F equals k hat}, straight up. Its divergence is zero, yet four pi flows up through the dome: $\\vec F\\cdot\\vec N${F dot N} is one, so the flux is the area of the shadow disk.',
          do: async (s, o) => {
            await o.why.fadeOut({ duration: 500 });
            await s.all(o.k1.write(), o.up.grow());
            await s.all(o.fd.draw({ lag: 30 }), o.k2a.write(), o.kn.fadeIn());
            await o.k2.write();
          },
          hold: 2500,
        },
        {
          say: 'The closing disk, with its normal pointing down, carries minus four pi, and only the closed total is zero.',
          do: async (s, o) => {
            await o.B.grow({ duration: 800 });
            await s.all(o.fb.draw({ lag: 30 }), o.k3.write());
            await o.k4.write();
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-divergence',
      kind: 'workout',
      title: 'Work it out',
      say: 'A written problem, exam style. Divergence first, then the right coordinates.',
      ...WO_DIV,
      generate(rand) {
        for (;;) {
          const f = rand.int(0, WF.length - 1);
          const [solid, Rs] = rand.pick(WO_SOLIDS);
          const R = rand.pick(Rs);
          const h = rand.pick([1, 2, 3]);
          if (solid === 'ball' && !WF[f].sph) continue;
          return divItem({ f, solid, R, h });
        }
      },
    },

    // 11
    {
      id: 'cp-divergence',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words now: why should the flux out of a closed surface equal the integral of the divergence?',
      prompt: 'Explain in words why the total outward flux through a closed surface equals the triple integral of the divergence over the solid inside.',
      points: [
        'Divergence is outflow per unit volume at a point',
        'Cut the solid into small cells; each cell\'s outflow is about div F times its volume',
        'Interior walls are shared by two cells, crossed in opposite directions, so their fluxes cancel in the sum',
        'What remains is the flux through the outer boundary, so boundary flux = sum of cell outflows = the triple integral of div F',
      ],
    },

    // 12
    {
      id: 'summary-divergence',
      title: 'What you have now',
      scene(s) {
        const a = s.space3d({ x: 245, y: 255, size: 280, range: 2.6, ticks: 0, axes: false, aspect: 'cube', yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = a.parametric(P.sphere({ r: SR }), { color: C.red, opacity: 0.35, mesh: [12, 6], res: [28, 16], visible: false });
        const fl = S.flux(RADIAL, { n: [8, 4], scale: 0.3, visible: false });
        const b = s.space3d({ x: 715, y: 255, size: 280, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 4.3]], ticks: 0, axes: false, aspect: 'cube', yaw: CAM[0], pitch: CAM[1], visible: false });
        const D = dome(b, { visible: false });
        const B = diskZ0(b, { visible: false });
        const caps = [
          ['\\text{closed: flux} = \\iiint_E \\operatorname{div}\\vec F\\,dV', 270],
          ['\\text{open: add a cap}', 715],
        ].map(([t, x]) => s.tex(t, { x, y: 465, size: 30, visible: false }));
        const next = s.text('Next: one theorem behind all of them', { x: 480, y: 555, size: 30, color: C.muted, visible: false });
        return { a, S, fl, b, D, B, caps, next };
      },
      steps: [
        {
          say: 'For a closed surface, oriented outward, the flux is the triple integral of the divergence inside.',
          do: async (s, o) => {
            await s.all(o.a.draw(), o.S.grow({ along: 'v' }), o.caps[0].fadeIn());
            await o.fl.draw({ lag: 25 });
          },
        },
        {
          say: 'For an open surface, add a cap, use the theorem, and subtract the cap. Next: the one theorem behind all of these.',
          do: async (s, o) => {
            await s.all(o.b.draw(), o.D.grow(), o.caps[1].fadeIn());
            await o.B.grow({ duration: 800 });
            await o.next.fadeIn();
            await s.all(o.a.orbit(40, 4000), o.b.orbit(40, 4000));
          },
        },
      ],
    },
  ],
};
