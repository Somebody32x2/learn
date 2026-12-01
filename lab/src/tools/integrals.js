/**
 * Double and triple integrals with iterated bounds typed as expressions, in rectangular, polar, cylindrical and
 * spherical coordinates. The integrand is typed in x, y, z (or r, θ, φ, ρ) and converted to the chosen system, with
 * its Jacobian, by substitution. Computes the integral, the area or volume of the region and the average value of f;
 * draws the region (with a Riemann grid and a representative strip) or the solid's boundary and a volume element.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex } from '../ui.js';
import { tex } from '../math/sym.js';
import { SYSTEMS, integrate, integrandNode, forbidden, faces, samples } from '../math/regions.js';
import { fitSpace, bounds, fitRange, niceStep } from '../figs.js';

const ALL = ['x', 'y', 'z', 'r', 'theta', 'phi', 'rho'];
const TAU = 2 * Math.PI;
const notIn = (vars) => ALL.filter((v) => !vars.includes(v));

/**
 * The bound fields of each system: an outer range of numbers, middle bounds in the outer variable, inner bounds in
 * the outer two (cylindrical inner bounds may also use x and y, read as r cos θ and r sin θ).
 */
const GROUPS = {
  yx: {
    o: ['yx_o', '$x$ from $a$ to $b$'],
    m: ['yx_m', '$y$ from $g_1(x)$ to $g_2(x)$', ['x']],
    names: ['x', 'y'],
  },
  xy: {
    o: ['xy_o', '$y$ from $c$ to $d$'],
    m: ['xy_m', '$x$ from $h_1(y)$ to $h_2(y)$', ['y']],
    names: ['y', 'x'],
  },
  polar: {
    o: ['po_o', '$\\theta$ from $\\alpha$ to $\\beta$'],
    m: ['po_m', '$r$ from $h_1(\\theta)$ to $h_2(\\theta)$', ['theta']],
    names: ['\\theta', 'r'],
  },
  rect3: {
    o: ['r3_o', '$x$ from $a$ to $b$'],
    m: ['r3_m', '$y$ from $g_1(x)$ to $g_2(x)$', ['x']],
    i: ['r3_i', '$z$ from $u_1(x, y)$ to $u_2(x, y)$', ['x', 'y']],
    names: ['x', 'y', 'z'],
  },
  cyl: {
    o: ['cy_o', '$\\theta$ from $\\alpha$ to $\\beta$'],
    m: ['cy_m', '$r$ from $h_1(\\theta)$ to $h_2(\\theta)$', ['theta']],
    i: ['cy_i', '$z$ from $u_1$ to $u_2$, in $r, \\theta$ (or $x, y$)', ['theta', 'r', 'x', 'y']],
    names: ['\\theta', 'r', 'z'],
  },
  sph: {
    o: ['sp_o', '$\\theta$ from $\\alpha$ to $\\beta$'],
    m: ['sp_m', '$\\phi$ from $g_1(\\theta)$ to $g_2(\\theta)$', ['theta']],
    i: ['sp_i', '$\\rho$ from $h_1(\\theta, \\phi)$ to $h_2(\\theta, \\phi)$', ['theta', 'phi']],
    names: ['\\theta', '\\phi', '\\rho'],
  },
};

/** Starting bounds of each system (a triangle both ways, a disk, a tetrahedron, a paraboloid cap, an ice-cream cone). */
const START = {
  yx_o: ['0', '1'],
  yx_m: ['0', 'x'],
  xy_o: ['0', '1'],
  xy_m: ['y', '1'],
  po_o: ['0', '2pi'],
  po_m: ['0', 'R'],
  r3_o: ['0', '1'],
  r3_m: ['0', '1 - x'],
  r3_i: ['0', '1 - x - y'],
  cy_o: ['0', '2pi'],
  cy_m: ['0', '2'],
  cy_i: ['0', '4 - x^2 - y^2'],
  sp_o: ['0', '2pi'],
  sp_m: ['0', 'pi/4'],
  sp_i: ['0', '2'],
};

const PRESETS = [
  { label: 'Area of a disk', values: { sys: 'polar', f: '1', po_o: ['0', '2pi'], po_m: ['0', 'R'] }, params: { R: 2 } },
  { label: '$\\iint xy$ over a triangle', values: { sys: 'rect2', order: 'yx', f: 'x y', yx_o: ['0', '1'], yx_m: ['0', 'x'], xy_o: ['0', '1'], xy_m: ['y', '1'] } },
  { label: 'Rose petal', values: { sys: 'polar', f: '1', po_o: ['-pi/6', 'pi/6'], po_m: ['0', 'cos(3theta)'] } },
  { label: 'Under a paraboloid', values: { sys: 'rect2', order: 'yx', f: 'x^2 + y^2', yx_o: ['-1', '1'], yx_m: ['-1', '1'], xy_o: ['-1', '1'], xy_m: ['-1', '1'] } },
  { label: 'Between parabolas, $dx\\,dy$', values: { sys: 'rect2', order: 'xy', f: '1', xy_o: ['-1', '2'], xy_m: ['y^2', 'y + 2'] } },
  { label: 'Gaussian', values: { sys: 'polar', f: 'e^(-(x^2 + y^2))', po_o: ['0', '2pi'], po_m: ['0', 'R'] }, params: { R: 2 } },
  { label: 'Tetrahedron', values: { sys: 'rect3', f: '1', r3_o: ['0', '1'], r3_m: ['0', '1 - x'], r3_i: ['0', '1 - x - y'] } },
  { label: 'Cylinder, top $z = 4 - x^2 - y^2$', values: { sys: 'cyl', f: '1', cy_o: ['0', '2pi'], cy_m: ['0', '2'], cy_i: ['0', '4 - x^2 - y^2'] } },
  { label: 'Cone', values: { sys: 'cyl', f: '1', cy_o: ['0', '2pi'], cy_m: ['0', 'a'], cy_i: ['h r/a', 'h'] }, params: { a: 1.5, h: 3 } },
  { label: 'Ice-cream cone', values: { sys: 'sph', f: '1', sp_o: ['0', '2pi'], sp_m: ['0', 'pi/4'], sp_i: ['0', '2'] } },
  { label: 'Ball mass, density $x^2 + y^2 + z^2$', values: { sys: 'sph', f: 'x^2 + y^2 + z^2', sp_o: ['0', '2pi'], sp_m: ['0', 'pi'], sp_i: ['0', 'R'] }, params: { R: 1 } },
  { label: 'Quarter ball, $z$ on top', values: { sys: 'sph', f: 'z', sp_o: ['0', 'pi'], sp_m: ['0', 'pi/2'], sp_i: ['0', '2'] } },
];

const FACE_STYLE = {
  'inner-lo': { color: C.blue, opacity: 0.62 },
  'inner-hi': { color: C.blue, opacity: 0.82 },
  'mid-lo': { color: C.teal, opacity: 0.62 },
  'mid-hi': { color: C.teal, opacity: 0.78 },
  'outer-lo': { color: C.muted, opacity: 0.5 },
  'outer-hi': { color: C.muted, opacity: 0.5 },
};

const short = (t, max = 520) => (t.length <= max ? t : null);
const label = (t) => (t && t.length <= 36 ? t : undefined);
const wrap = (node, t) => (node.type === 'bin' && (node.op === '+' || node.op === '-') ? `\\left(${t}\\right)` : t);
const mod = (a, m) => ((a % m) + m) % m;

export function render(page) {
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: {
      R: { value: 2, min: 0.2, max: 4 },
      a: { value: 1.5, min: 0.2, max: 3 },
      h: { value: 3, min: 0.2, max: 5 },
      k: { value: 1, min: -3, max: 3 },
    },
  });
  const fig = new Figure(page.figure, { label: 'The region of integration' });

  form.presets('Presets', PRESETS.map((p) => ({ ...p, onPick: arrange })));
  form.section('Coordinates');
  form.choice('sys', {
    options: [
      ['rect2', '$dA$ in $x, y$'],
      ['polar', '$dA$ polar'],
      ['rect3', '$dV$ in $x, y, z$'],
      ['cyl', 'Cylindrical'],
      ['sph', 'Spherical'],
    ],
    value: 'rect2',
  });
  form.choice('order', {
    label: 'Order',
    options: [
      ['yx', '$dy\\,dx$'],
      ['xy', '$dx\\,dy$'],
    ],
    value: 'yx',
  });

  form.section('Integrand');
  form.expr('f', { label: '$f(x, y, z)$', vars: ALL, value: 'x y' });
  form.hint('Type $f$ in $x, y, z$, or in $r$, $\\theta$ (theta), $\\phi$ (phi), $\\rho$ (rho); it is rewritten in the chosen coordinates.');

  form.section('Bounds, outside to inside');
  for (const g of Object.values(GROUPS)) {
    form.range(g.o[0], { label: g.o[1], value: START[g.o[0]] });
    for (const part of [g.m, g.i]) {
      if (!part) continue;
      const [name, text, vars] = part;
      form.vector(name, { label: text, vars, names: ['from', 'to'], value: START[name], reserved: notIn(vars) });
    }
  }

  form.section('Show');
  form.toggle('strip', { label: 'A representative strip', value: true });
  form.toggle('riemann', { label: 'Riemann sum preview' });
  form.slider('n', { label: 'Grid cells across', min: 2, max: 24, step: 1, value: 8, fmt: (v) => String(v) });
  form.toggle('element', { label: 'The volume element $dV$', value: true });
  form.toggle('shade', { label: 'Colour the boundary by $f$' });

  explain(page.notes, [
    ['Reading the bounds', 'The outer limits are numbers; the middle bounds may depend on the outer variable, the inner ones on both. Read from the outside in, that is the region: for each $x$ in $[a, b]$, $y$ runs from $g_1(x)$ to $g_2(x)$. A strip in the figure shows one such slice. To switch the order, describe the same region the other way round.'],
    ['The Jacobian', 'Changing coordinates changes the size of the small pieces: $dA = r\\,dr\\,d\\theta$ in polar, $dV = r\\,dz\\,dr\\,d\\theta$ in cylindrical and $dV = \\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta$ in spherical coordinates. The integrand is rewritten (here $x = r\\cos\\theta$, …) and multiplied by that factor; forget it and a disk of radius $R$ gets area $2\\pi R$.'],
    ['Area, average, mass', 'With $f = 1$ the integral is the area or volume. Dividing $\\iint f\\,dA$ by the area gives the average value of $f$; when $f$ is a density, the integral is the mass. In 3D the top and bottom (inner bounds) are blue, the sides from the middle bounds teal and the flat ends grey.'],
  ]);

  const key = () => (form.get('sys') === 'rect2' ? form.get('order') : form.get('sys'));
  function arrange() {
    const k = key();
    const dim = SYSTEMS[k].dim;
    form.show('order', form.get('sys') === 'rect2');
    for (const [gk, g] of Object.entries(GROUPS)) for (const part of [g.o, g.m, g.i]) if (part) form.show(part[0], gk === k);
    form.show('strip', dim === 2);
    form.show('riemann', dim === 2);
    form.show('n', dim === 2 && form.get('riemann'));
    form.show('element', dim === 3);
    form.show('shade', dim === 3);
    form.syncParams();
  }

  arrange();
  form.fire();

  function update() {
    arrange();
    let st;
    try {
      st = compute(key());
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    const extra = draw(st);
    report(st, extra);
  }

  function compute(k) {
    const sys = SYSTEMS[k];
    const g = GROUPS[k];
    const fNode = form.get('f');
    const bad = forbidden(fNode, k);
    if (bad.length) throw new FieldError(`A double integral lives in the plane, so $f$ can't use $${bad.map((v) => (v === 'z' ? 'z' : `\\${v}`)).join(', ')}$ here.`);
    const outer = form.get(g.o[0]);
    if (!(outer[1] > outer[0])) throw new FieldError(`The outer range needs from < to.`);
    form.get(g.m[0]);
    const mid = form.fn(g.m[0], g.m[2]);
    let inner = null;
    if (g.i) {
      form.get(g.i[0]);
      const h = form.fn(g.i[0], g.i[2]);
      inner = k === 'cyl' ? (t, r) => h(t, r, r * Math.cos(t), r * Math.sin(t)) : h;
    }
    const B = { outer, mid, inner };
    const holes = undefinedBounds(B, sys.dim);
    const f7 = form.fn('f', ALL);
    const res = integrate(k, B, f7);
    if (!Number.isFinite(res.value)) throw new FieldError('The integral does not come out finite for these inputs.');
    return { k, sys, g, B, f7, fNode, res, holes };
  }

  /** True if a bound is undefined somewhere along the outer range (a square root of a negative, say). */
  function undefinedBounds({ outer: [a, b], mid, inner }, dim) {
    for (let i = 0; i <= 8; i++) {
      const u = a + ((b - a) * i) / 8;
      const [lo, hi] = mid(u);
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return true;
      if (dim === 3) {
        for (let j = 0; j <= 4; j++) {
          const [lo2, hi2] = inner(u, lo + ((hi - lo) * j) / 4);
          if (!Number.isFinite(lo2) || !Number.isFinite(hi2)) return true;
        }
      }
    }
    return false;
  }

  function draw(st) {
    let extra = {};
    fig.build((s) => {
      if (st.sys.dim === 2) {
        extra = draw2d(s, st);
        return {};
      }
      return { spaces: [draw3d(s, st)] };
    });
    return extra;
  }

  function draw2d(s, { k, B, f7 }) {
    const pts = samples(k, B, 24);
    const bb = bounds(pts);
    let [x0, x1] = fitRange(bb[0], { pad: 0.1 });
    let [y0, y1] = fitRange(bb[1], { pad: 0.1 });
    const W = 900;
    const H = 560;
    if ((x1 - x0) / (y1 - y0) > W / H) {
      const m = (y0 + y1) / 2;
      const half = ((x1 - x0) * H) / W / 2;
      [y0, y1] = [m - half, m + half];
    } else {
      const m = (x0 + x1) / 2;
      const half = ((y1 - y0) * W) / H / 2;
      [x0, x1] = [m - half, m + half];
    }
    const p = s.plane({ x: 480, y: 300, width: W, height: H, range: [x0, x1, y0, y1], step: niceStep(Math.max(x1 - x0, y1 - y0), 8), names: ['x', 'y'] });
    const lo = (u) => B.mid(u)[0];
    const hi = (u) => B.mid(u)[1];
    const [ta, tb] = form.texOf(GROUPS[k].o[0]);
    const [tlo, thi] = form.texOf(GROUPS[k].m[0]);
    const inner = k === 'polar' ? 'r' : k === 'yx' ? 'y' : 'x';
    const outerName = k === 'polar' ? '\\theta' : k === 'yx' ? 'x' : 'y';
    const texs = { a: label(`${outerName} = ${ta}`), b: label(`${outerName} = ${tb}`), lo: label(`${inner} = ${tlo}`), hi: label(`${inner} = ${thi}`) };
    const spec = k === 'polar' ? { theta: B.outer, r: [lo, hi], tex: texs } : k === 'yx' ? { x: B.outer, y: [lo, hi], type: 'I', tex: texs } : { y: B.outer, x: [lo, hi], type: 'II', tex: texs };
    const R = p.region(spec, { color: C.blue });
    const out = {};
    if (form.get('riemann')) {
      const n = form.get('n');
      const a = B.outer[0];
      const f = (x, y) => {
        const r = Math.hypot(x, y);
        const t = k === 'polar' ? a + mod(Math.atan2(y, x) - a, TAU) : Math.atan2(y, x);
        return f7(x, y, 0, r, t, Math.PI / 2, r);
      };
      const rs = p.riemann(R, { n: k === 'polar' ? [n, 2 * n] : n, f });
      out.riemann = { sum: rs.sum(), cells: rs.cells.length };
    }
    if (form.get('strip')) R.strip(B.outer[0] + 0.55 * (B.outer[1] - B.outer[0]), { labels: true, limits: true });
    return out;
  }

  function draw3d(s, { k, B, f7 }) {
    const pts = samples(k, B, 6);
    const sp = fitSpace(s, pts, { origin: true });
    const shade = form.get('shade');
    const element = form.get('element');
    let colorBy;
    if (shade) {
      let lo = Infinity;
      let hi = -Infinity;
      const fx = (x, y, z) => {
        const r = Math.hypot(x, y);
        const rho = Math.hypot(x, y, z);
        return f7(x, y, z, r, Math.atan2(y, x), rho ? Math.acos(z / rho) : 0, rho);
      };
      for (const q of pts) {
        const v = fx(...q);
        if (Number.isFinite(v)) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
      colorBy = (x, y, z) => {
        const v = fx(x, y, z);
        return Number.isFinite(v) && hi > lo ? (v - lo) / (hi - lo) : 0.5;
      };
    }
    for (const face of faces(k, B)) {
      const style = FACE_STYLE[face.key];
      const around = face.key.startsWith('outer') ? [16, 12] : [30, 12];
      sp.parametric(face.map, {
        u: [0, 1],
        v: [0, 1],
        res: around,
        color: style.color,
        colorBy,
        opacity: element ? Math.min(style.opacity, 0.5) : style.opacity,
        mesh: [6, 3],
        edges: face.edges,
        outlineColor: C.orange,
        outlineWidth: 2.5,
        clip: false,
      });
    }
    if (element) addElement(sp, k, B);
    return sp;
  }

  /** dV at the middle of the region, drawn a fair size so its edges read. */
  function addElement(sp, k, { outer: [a, b], mid, inner }) {
    const u = a + 0.45 * (b - a);
    const [lo, hi] = mid(u);
    const v = lo + 0.45 * (hi - lo);
    const [lo2, hi2] = inner(u, v);
    const w = lo2 + 0.45 * (hi2 - lo2);
    const du = 0.2 * (b - a);
    const dv = 0.25 * (hi - lo);
    const dw = 0.25 * (hi2 - lo2);
    if (![u, v, w, du, dv, dw].every(Number.isFinite)) return;
    if (k === 'rect3') sp.boxElement([u, v, w], [du, dv, dw]);
    else if (k === 'cyl') sp.cylWedge({ theta: u, r: v, z: w, dtheta: Math.min(du, 0.6), dr: dv, dz: dw });
    else sp.sphWedge({ theta: u, phi: v, rho: w, dtheta: Math.min(du, 0.6), dphi: Math.min(dv, 0.5), drho: dw });
  }

  function report(st, extra) {
    const { k, sys, g, res, fNode } = st;
    const rows = [];
    const sign = sys.dim === 2 ? '\\iint_D f\\,dA' : '\\iiint_E f\\,dV';
    rows.push({ label: sign, value: numTex(res.value), big: true });

    const integrand = integrandNode(fNode, k);
    const itex = tex(integrand);
    const [ta, tb] = form.texOf(g.o[0]);
    const [ma, mb] = form.texOf(g.m[0]);
    let iter = `\\int_{${ta}}^{${tb}}\\int_{${ma}}^{${mb}}`;
    if (g.i) {
      const [ia, ib] = form.texOf(g.i[0]);
      iter += `\\int_{${ia}}^{${ib}}`;
    }
    iter += ` ${wrap(integrand, itex)}\\,${sys.d}`;
    const iterTex = short(iter);
    if (iterTex) rows.push({ label: '\\text{Iterated}', value: iterTex, note: sys.map ? `with $${sys.map}$` : null });
    const jacLabel = sys.jac === '1' ? 'f' : `f \\cdot ${sys.jac}`;
    const element = sys.dim === 2 ? (sys.jac === '1' ? 'dA' : `dA = ${sys.jac}\\,${sys.d}`) : sys.jac === '1' ? 'dV' : `dV = ${sys.jac}\\,${sys.d}`;
    const jt = short(itex, 420);
    if (jt) rows.push({ label: jacLabel, value: jt, note: sys.jac === '1' ? `$${element} = ${sys.d}$` : `the Jacobian: $${element}$` });

    rows.push({ label: sys.dim === 2 ? '\\text{Area}(D)' : '\\text{Volume}(E)', value: numTex(res.measure) });
    rows.push({ label: sys.dim === 2 ? '\\bar f = \\frac{1}{|D|}\\iint_D f\\,dA' : '\\bar f = \\frac{1}{|E|}\\iiint_E f\\,dV', value: numTex(res.average) });
    if (extra.riemann) {
      rows.push({ label: '\\sum f\\,\\Delta A', value: decTex(extra.riemann.sum), note: `${extra.riemann.cells} cells, $f$ at each cell's centre` });
    }
    if (res.measure < 0) rows.push({ text: 'The area or volume came out negative: somewhere a lower bound is above its upper bound, so that part counts negatively.', tone: 'warn' });
    if (st.holes) rows.push({ text: 'A bound is undefined somewhere in the outer range (the square root of a negative, say); those slices are left out.', tone: 'warn' });
    results(page.results, rows);
  }

  return () => fig.destroy();
}
