/**
 * Double and triple integrals with iterated bounds typed as expressions, in rectangular, polar, cylindrical and
 * spherical coordinates. The integrand is typed in x, y, z (or r, θ, φ, ρ) and converted to the chosen system, with
 * its Jacobian, by substitution. Computes the integral, the area or volume of the region and the average value of f,
 * and works it out step by step (the iterated integral as typed, the change of variables, the inner integral at a
 * sample point, the outer integral); draws the region (with a Riemann grid and a representative strip) or the solid's
 * boundary and a volume element.
 *
 * Published: value (the integral), regionMeasure (area of D or volume of E), average (value / regionMeasure),
 * coords ('yx' | 'xy' | 'polar' | 'rect3' | 'cyl' | 'sph': the system and order), dim (2 or 3),
 * riemannSum (Σ f ΔA when the Riemann preview is on, else null), error (when the inputs don't compute).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex, worked, legend } from '../ui.js';
import { tex, dependsOn } from '../math/sym.js';
import { SYSTEMS, integrate, slice, integrandNode, forbidden, faces, samples } from '../math/regions.js';
import { fitSpace, bounds, fitRange, niceStep } from '../figs.js';

const ALL = ['x', 'y', 'z', 'r', 'theta', 'phi', 'rho'];
const TAU = 2 * Math.PI;
const notIn = (vars) => ALL.filter((v) => !vars.includes(v));

/**
 * The bound fields of each system: an outer range of numbers, middle bounds in the outer variable, inner bounds in
 * the outer two (cylindrical inner bounds may also use x and y, read as r cos θ and r sin θ). `tpl` is the shape of
 * the iterated integral, shown above the fields so it is clear which bound goes where.
 */
const GROUPS = {
  yx: {
    o: ['yx_o', 'Outer integral, $dx$: $x$ from … to … (numbers)'],
    m: ['yx_m', 'Inner integral, $dy$: $y$ from … to … (may use $x$)', ['x']],
    names: ['x', 'y'],
    tpl: '\\int_{x=a}^{b}\\Big(\\int_{y=g_1(x)}^{g_2(x)} f\\,dy\\Big)\\,dx',
  },
  xy: {
    o: ['xy_o', 'Outer integral, $dy$: $y$ from … to … (numbers)'],
    m: ['xy_m', 'Inner integral, $dx$: $x$ from … to … (may use $y$)', ['y']],
    names: ['y', 'x'],
    tpl: '\\int_{y=c}^{d}\\Big(\\int_{x=h_1(y)}^{h_2(y)} f\\,dx\\Big)\\,dy',
  },
  polar: {
    o: ['po_o', 'Outer integral, $d\\theta$: $\\theta$ from … to … (numbers)'],
    m: ['po_m', 'Inner integral, $dr$: $r$ from … to … (may use $\\theta$)', ['theta']],
    names: ['\\theta', 'r'],
    tpl: '\\int_{\\theta=\\alpha}^{\\beta}\\Big(\\int_{r=h_1(\\theta)}^{h_2(\\theta)} f\\,r\\,dr\\Big)\\,d\\theta',
  },
  rect3: {
    o: ['r3_o', 'Outer integral, $dx$: $x$ from … to … (numbers)'],
    m: ['r3_m', 'Middle integral, $dy$: $y$ from … to … (may use $x$)', ['x']],
    i: ['r3_i', 'Inner integral, $dz$: $z$ from … to … (may use $x, y$)', ['x', 'y']],
    names: ['x', 'y', 'z'],
    tpl: '\\int_{x=a}^{b}\\int_{y=g_1(x)}^{g_2(x)}\\int_{z=u_1(x,y)}^{u_2(x,y)} f\\,dz\\,dy\\,dx',
  },
  cyl: {
    o: ['cy_o', 'Outer integral, $d\\theta$: $\\theta$ from … to … (numbers)'],
    m: ['cy_m', 'Middle integral, $dr$: $r$ from … to … (may use $\\theta$)', ['theta']],
    i: ['cy_i', 'Inner integral, $dz$: $z$ from … to … (may use $r, \\theta$, or $x, y$)', ['theta', 'r', 'x', 'y']],
    names: ['\\theta', 'r', 'z'],
    tpl: '\\int_{\\theta=\\alpha}^{\\beta}\\int_{r=h_1(\\theta)}^{h_2(\\theta)}\\int_{z=u_1}^{u_2} f\\,r\\,dz\\,dr\\,d\\theta',
  },
  sph: {
    o: ['sp_o', 'Outer integral, $d\\theta$: $\\theta$ from … to … (numbers)'],
    m: ['sp_m', 'Middle integral, $d\\phi$: $\\phi$ from … to … (may use $\\theta$)', ['theta']],
    i: ['sp_i', 'Inner integral, $d\\rho$: $\\rho$ from … to … (may use $\\theta, \\phi$)', ['theta', 'phi']],
    names: ['\\theta', '\\phi', '\\rho'],
    tpl: '\\int_{\\theta=\\alpha}^{\\beta}\\int_{\\phi=g_1}^{g_2}\\int_{\\rho=h_1}^{h_2} f\\,\\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta',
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

const TRIANGLE = { f: 'x y', yx_o: ['0', '1'], yx_m: ['0', 'x'], xy_o: ['0', '1'], xy_m: ['y', '1'] };
const PRESETS = [
  { label: 'Triangle $dy\\,dx$', values: { sys: 'rect2', order: 'yx', ...TRIANGLE } },
  { label: 'Same triangle $dx\\,dy$', values: { sys: 'rect2', order: 'xy', ...TRIANGLE } },
  { label: 'Area of a disk (polar)', values: { sys: 'polar', f: '1', po_o: ['0', '2pi'], po_m: ['0', 'R'] }, params: { R: 2 } },
  { label: 'Rose petal', values: { sys: 'polar', f: '1', po_o: ['-pi/6', 'pi/6'], po_m: ['0', 'cos(3theta)'] } },
  { label: 'Under $x^2 + y^2$ on a square', values: { sys: 'rect2', order: 'yx', f: 'x^2 + y^2', yx_o: ['-1', '1'], yx_m: ['-1', '1'], xy_o: ['-1', '1'], xy_m: ['-1', '1'] } },
  { label: 'Between parabolas, $dx\\,dy$', values: { sys: 'rect2', order: 'xy', f: '1', xy_o: ['-1', '2'], xy_m: ['y^2', 'y + 2'] } },
  { label: 'Gaussian (polar)', values: { sys: 'polar', f: 'e^(-(x^2 + y^2))', po_o: ['0', '2pi'], po_m: ['0', 'R'] }, params: { R: 2 } },
  { label: 'Tetrahedron', values: { sys: 'rect3', f: '1', r3_o: ['0', '1'], r3_m: ['0', '1 - x'], r3_i: ['0', '1 - x - y'] } },
  { label: 'Under $z = 4 - x^2 - y^2$ (cylindrical)', values: { sys: 'cyl', f: '1', cy_o: ['0', '2pi'], cy_m: ['0', '2'], cy_i: ['0', '4 - x^2 - y^2'] } },
  { label: 'Cone (cylindrical)', values: { sys: 'cyl', f: '1', cy_o: ['0', '2pi'], cy_m: ['0', 'a'], cy_i: ['h r/a', 'h'] }, params: { a: 1.5, h: 3 } },
  { label: 'Ice-cream cone (spherical)', values: { sys: 'sph', f: '1', sp_o: ['0', '2pi'], sp_m: ['0', 'pi/4'], sp_i: ['0', '2'] } },
  { label: 'Ball mass, density $x^2 + y^2 + z^2$', values: { sys: 'sph', f: 'x^2 + y^2 + z^2', sp_o: ['0', '2pi'], sp_m: ['0', 'pi'], sp_i: ['0', 'R'] }, params: { R: 1 } },
  { label: 'Half ball, $f = z$', values: { sys: 'sph', f: 'z', sp_o: ['0', 'pi'], sp_m: ['0', 'pi/2'], sp_i: ['0', '2'] } },
];

const FACE_STYLE = {
  'inner-lo': { color: C.blue, opacity: 0.62 },
  'inner-hi': { color: C.blue, opacity: 0.82 },
  'mid-lo': { color: C.teal, opacity: 0.62 },
  'mid-hi': { color: C.teal, opacity: 0.78 },
  'outer-lo': { color: C.muted, opacity: 0.5 },
  'outer-hi': { color: C.muted, opacity: 0.5 },
};

/** How each system changes variables, for the worked steps. */
const CHANGE = {
  polar: { name: 'polar', jac: 'r', why: 'a small $dr$ by $d\\theta$ box has sides $dr$ and $r\\,d\\theta$' },
  cyl: { name: 'cylindrical', jac: 'r', why: 'a small box has sides $dr$, $r\\,d\\theta$ and $dz$' },
  sph: { name: 'spherical', jac: '\\rho^{2}\\sin\\phi', why: 'a small box has sides $d\\rho$, $\\rho\\,d\\phi$ and $\\rho\\sin\\phi\\,d\\theta$' },
};

const short = (t, max = 520) => (t && t.length <= max ? t : null);
const label = (t) => (t && t.length <= 36 ? t : undefined);
const wrap = (node, t) => (node.type === 'bin' && (node.op === '+' || node.op === '-') ? `\\left(${t}\\right)` : t);
const mod = (a, m) => ((a % m) + m) % m;
const d3 = (x) => decTex(x, 4);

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
  const how = el('div');
  page.results.after(how);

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
    label: 'Order of integration',
    options: [
      ['yx', '$dy\\,dx$ ($y$ first)'],
      ['xy', '$dx\\,dy$ ($x$ first)'],
    ],
    value: 'yx',
  });
  form.hint('Each order has its own bounds below; switching does not rewrite them. Describe the same region the other way round (compare the two Triangle presets).');
  const orderHint = form.host.lastElementChild;

  form.section('Integrand');
  form.expr('f', { label: '$f(x, y, z)$', vars: ALL, value: 'x y' });
  form.hint('Type $f$ in $x, y, z$, for example x y, x^2 + y^2 or e^(-(x^2+y^2)); or in r, theta, phi, rho. It is rewritten in the chosen coordinates for you.');

  form.section('Bounds, from the outside in');
  form.hint('');
  const boundsHint = form.host.lastElementChild;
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
    ['What you see', 'In the plane: the region $D$ and one strip, the inner integral for one fixed outer value. In space: the solid $E$, its bounding surfaces and one small volume element $dV$.'],
    ['Try', 'Pick the preset Triangle $dy\\,dx$, then Same triangle $dx\\,dy$: the bounds change, the value $\\tfrac18$ does not. Pick **Area of a disk** and drag $R$: the area is $\\pi R^2$ only because of the Jacobian $r$.'],
    ['Also try', 'Turn on **Riemann sum preview** and raise the grid cells: $\\sum f\\,\\Delta A$ closes in on the integral.'],
  ]);

  const key = () => (form.get('sys') === 'rect2' ? form.get('order') : form.get('sys'));
  function arrange() {
    const k = key();
    const dim = SYSTEMS[k].dim;
    const rect2 = form.get('sys') === 'rect2';
    form.show('order', rect2);
    orderHint.hidden = !rect2;
    boundsHint.innerHTML = inlineMath(`The outer bounds are numbers, on the outside sign; each inner bound may use the variables outside it: $${GROUPS[k].tpl}$.`);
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
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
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
    // a type I region's lower bound labels sit under the x axis, a type II's to the left of the y axis: leave room
    let [x0, x1] = fitRange(bb[0], { pad: 0.1 });
    let [y0, y1] = fitRange(bb[1], { pad: 0.1 });
    if (k === 'yx') y0 -= 0.12 * (y1 - y0);
    if (k === 'xy') x0 -= 0.12 * (x1 - x0);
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
    const p = s.plane({ x: 480, y: 300, width: W, height: H, range: [x0, x1, y0, y1], step: niceStep(Math.max(x1 - x0, y1 - y0), 4), names: ['x', 'y'] });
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
    if (form.get('strip')) {
      const strip = R.strip(B.outer[0] + 0.55 * (B.outer[1] - B.outer[0]), { labels: true, limits: true });
      // the plane's tick labels have no size until the stage is laid out; place the bound labels again around them
      requestAnimationFrame(() => strip.redraw());
    }
    return out;
  }

  function draw3d(s, { k, B, f7 }) {
    const pts = samples(k, B, 6);
    const sp = fitSpace(s, pts, { origin: true, y: 334, size: 400 });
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
    const { k, sys, g, B, f7, res, fNode } = st;
    const two = sys.dim === 2;
    const D = two ? 'D' : 'E';
    const sign = two ? '\\iint_D f\\,dA' : '\\iiint_E f\\,dV';
    const measureName = two ? 'area' : 'volume';
    const measureLabel = two ? '\\text{Area}(D)' : '\\text{Volume}(E)';

    // the headline, read in words
    const constant = !ALL.some((v) => dependsOn(fNode, v));
    const fc = constant ? f7(0.3, 0.4, 0.5, 0.5, 0.9, 1, 0.7) : NaN;
    let reading;
    if (constant && Math.abs(fc - 1) < 1e-12) reading = `With $f = 1$ this is just the ${measureName} of $${D}$.`;
    else if (constant) reading = `$f$ is the constant $${d3(fc)}$, so this is $${d3(fc)}$ times the ${measureName} of $${D}$.`;
    else {
      reading = `The total of $f$ over $${D}$: its average value $${d3(res.average)}$ times the ${measureName} $${d3(res.measure)}$.`;
      if (res.value < 0) reading += ` Negative: $f$ is mostly below zero on $${D}$.`;
      else if (Math.abs(res.value) < 1e-9 * Math.max(1, Math.abs(res.measure))) reading += ' Zero: the positive and negative parts of $f$ cancel.';
    }
    const rows = [{ label: sign, value: numTex(res.value), big: true, note: reading }];
    rows.push({ label: measureLabel, value: numTex(res.measure), note: `the same bounds with $f = 1$` });
    rows.push({ label: `\\bar f = \\frac{1}{|${D}|}${two ? '\\iint_D' : '\\iiint_E'} f`, value: numTex(res.average), note: `the average value of $f$ on $${D}$` });
    if (extra.riemann) rows.push({ label: '\\sum f\\,\\Delta A', value: decTex(extra.riemann.sum), note: `the Riemann sum: ${extra.riemann.cells} cells, $f$ at each cell's centre` });
    if (res.measure < 0) rows.push({ text: `The ${measureName} came out negative: somewhere a lower bound is above its upper bound, so that part counts negatively.`, tone: 'warn' });
    if (st.holes) rows.push({ text: 'A bound is undefined somewhere in the outer range (the square root of a negative, say); those slices are left out.', tone: 'warn' });
    results(page.results, rows);

    worked(how, steps(st));
    legend(page.figure, keyItems(st, extra));
    page.publish({ value: res.value, regionMeasure: res.measure, average: res.average, coords: k, dim: sys.dim, riemannSum: extra.riemann ? extra.riemann.sum : null });
  }

  /** The worked steps: setup as typed → change of variables → inner integral(s) at a sample point → outer → value. */
  function steps({ k, sys, g, B, f7, res, fNode }) {
    const two = sys.dim === 2;
    const [vo, vm, vi] = g.names;
    const bt = (name) => form.texOf(name);
    const [oa, ob] = bt(g.o[0]);
    const [ma, mb] = bt(g.m[0]);
    const [ia, ib] = g.i ? bt(g.i[0]) : [];
    const ft = tex(fNode);
    const fw = wrap(fNode, ft);
    const out = [];
    const ch = CHANGE[k];
    const elem = two ? 'dA' : 'dV';
    const dOrder = sys.d;

    // 1. the region and the iterated integral as typed
    const ints = `\\int_{${vo}=${oa}}^{${ob}}\\int_{${vm}=${ma}}^{${mb}}${two ? '' : `\\int_{${vi}=${ia}}^{${ib}}`}`;
    const region = two
      ? `For each $${vo}$ from $${oa}$ to $${ob}$ (outer, numbers), $${vm}$ runs from $${ma}$ to $${mb}$ (inner).`
      : `For each $${vo}$ from $${oa}$ to $${ob}$ (outer), $${vm}$ runs from $${ma}$ to $${mb}$ (middle), and for each of those $${vi}$ runs from $${ia}$ to $${ib}$ (inner).`;
    out.push({ title: 'Read the region from the outside in', tex: short(`${ints} ${fw}\\,${ch ? elem : dOrder}`), text: region });

    // 2. the change of variables and its Jacobian
    const J = integrandNode(fNode, k);
    const Jt = short(tex(J), 420);
    const Jw = Jt ? wrap(J, Jt) : null;
    if (ch) {
      out.push({
        title: `Change to ${ch.name} coordinates: $${sys.map}$`,
        tex: short(`${elem} = ${ch.jac}\\,${dOrder}${ft === '1' ? '' : ` \\qquad ${ft.length < 80 ? fw : 'f'} \\cdot ${ch.jac} = ${Jt ?? '\\dots'}`}`),
        text: `The Jacobian $${ch.jac}$ is there because ${ch.why}. The integral becomes $${short(`${ints} ${Jw ?? 'f'}\\,${dOrder}`, 300) ?? '\\dots'}$.`,
      });
    } else out.push({ title: `Rectangular coordinates: $${elem} = ${dOrder}$`, text: 'No change of variables, so no Jacobian (it is $1$).' });

    // 3. inner integral(s) at a sample point, 4. outer integral
    const [a, b] = B.outer;
    const u = (a + b) / 2;
    const integrand = Jw ?? 'f';
    if (two) {
      out.push({
        title: `Inner integral: hold $${vo}$ fixed, integrate in $${vm}$`,
        tex: short(`A(${vo}) = \\int_{${ma}}^{${mb}} ${integrand}\\,d${vm}`),
        text: `This is one strip in the figure. At $${vo} = ${d3(u)}$, the middle of the outer range: $A = ${d3(slice(k, B, f7, u))}$.`,
      });
      out.push({ title: `Outer integral: add up the strips over $${vo}$`, tex: `\\int_{${oa}}^{${ob}} A(${vo})\\,d${vo} = ${numTex(res.value)}`, tone: 'ok' });
    } else {
      const [lo, hi] = B.mid(u);
      const v = (lo + hi) / 2;
      out.push({
        title: `Inner integral: hold $${vo}, ${vm}$ fixed, integrate in $${vi}$`,
        tex: short(`B(${vo}, ${vm}) = \\int_{${ia}}^{${ib}} ${integrand}\\,d${vi}`),
        text: `At $${vo} = ${d3(u)}$, $${vm} = ${d3(v)}$ (middle values): $B = ${d3(slice(k, B, f7, u, v))}$.`,
      });
      out.push({
        title: `Middle integral: integrate $B$ in $${vm}$`,
        tex: `A(${vo}) = \\int_{${ma}}^{${mb}} B(${vo}, ${vm})\\,d${vm}`,
        text: `At $${vo} = ${d3(u)}$: $A = ${d3(slice(k, B, f7, u))}$.`,
      });
      out.push({ title: `Outer integral: integrate $A$ in $${vo}$`, tex: `\\int_{${oa}}^{${ob}} A(${vo})\\,d${vo} = ${numTex(res.value)}`, tone: 'ok' });
    }

    // 5. size of the region and the average
    const M = two ? '\\text{Area}(D)' : '\\text{Volume}(E)';
    out.push({
      title: `The ${two ? 'area' : 'volume'} and the average value`,
      tex: `${M} = ${two ? '\\iint_D 1\\,dA' : '\\iiint_E 1\\,dV'} = ${numTex(res.measure)}, \\qquad \\bar f = \\frac{${d3(res.value)}}{${d3(res.measure)}} = ${numTex(res.average)}`,
      text: `The same bounds${ch ? ' and Jacobian' : ''} with $f = 1$ measure the region; the integral divided by that is the average of $f$.`,
    });
    return out;
  }

  /** The figure's key: what each colour and mark is. */
  function keyItems({ sys, g }, extra) {
    const [vo, vm, vi] = g.names;
    if (sys.dim === 2) {
      const [ma, mb] = form.texOf(g.m[0]);
      const items = [{ color: 'blue', text: 'the region $D$' }];
      if (form.get('strip')) {
        items.push({ color: 'yellow', mark: 'line', text: `one strip: $${vo}$ fixed, $${vm}$ from lower to upper bound` });
        items.push({ color: 'green', mark: 'arrow', text: `enters at the lower bound $${vm} = ${label(ma) ?? 'g_1'}$` });
        items.push({ color: 'red', mark: 'arrow', text: `leaves at the upper bound $${vm} = ${label(mb) ?? 'g_2'}$` });
      }
      if (extra.riemann) items.push({ color: 'teal', text: 'Riemann cells, coloured by $f$ at their centres (blue low, red high)' });
      return items;
    }
    const shade = form.get('shade');
    const both = (name, v) => {
      const [lo, hi] = form.texOf(name).map(label);
      return lo && hi ? `$${v} = ${lo}$ and $${v} = ${hi}$` : `$${v} = $ its bounds`;
    };
    return [
      shade ? { color: 'teal', text: 'the boundary coloured by $f$: blue low, red high' } : { color: 'blue', text: `inner bounds: ${both(g.i[0], vi)}` },
      !shade && { color: 'teal', text: `middle bounds: ${both(g.m[0], vm)}` },
      !shade && { color: 'muted', text: `outer bounds: ${both(g.o[0], vo)} (flat ends)` },
      { color: 'orange', mark: 'line', text: 'edges of the solid' },
      form.get('element') && { color: 'orange', text: `a volume element $dV${sys.jac === '1' ? '' : ` = ${sys.jac}\\,${sys.d}`}$` },
    ];
  }

  return () => fig.destroy();
}
