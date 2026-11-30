/**
 * Flux through a surface: any parametric surface Φ(u, v) and any field F(x, y, z), typed or from presets. Draws the
 * surface coloured by F · n̂ (blue out, red in), the field on it and around it, the normals and the boundary, and
 * computes the flux, the surface area, and both big theorems as checks: the divergence theorem when the surface is
 * closed and star-shaped, Stokes' theorem (∬ curl F · dS = ∮ F · dr) always.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, numTex } from '../ui.js';
import { tex, simplify, deriv, fn as compileNode } from '../math/sym.js';
import { patch, flux, area, circulation, closedness, enclosed, div, curl, cross, compose, dotN, normalAt } from '../math/vcalc.js';
import { fitSpace, grid } from '../figs.js';

const SURFACES = [
  { label: 'Sphere', values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { R: 2 } },
  { label: 'Hemisphere', values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi/2'], V: ['0', '2pi'] }, params: { R: 2 } },
  { label: 'Ellipsoid', values: { Phi: ['a sin u cos v', 'b sin u sin v', 'c cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { a: 2.4, b: 1.6, c: 1.2 } },
  { label: 'Bumpy sphere', values: { Phi: ['(2 + k sin(3u) sin(4v)) sin u cos v', '(2 + k sin(3u) sin(4v)) sin u sin v', '(2 + k sin(3u) sin(4v)) cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { k: 0.3 } },
  { label: 'Cylinder', values: { Phi: ['R cos u', 'R sin u', 'v'], U: ['0', '2pi'], V: ['-1', '2'] }, params: { R: 1.5 } },
  { label: 'Cone', values: { Phi: ['u cos v', 'u sin v', 'u'], U: ['0', '2'], V: ['0', '2pi'] } },
  { label: 'Paraboloid', values: { Phi: ['u cos v', 'u sin v', 'u^2'], U: ['0', '2'], V: ['0', '2pi'] } },
  { label: 'Disk', values: { Phi: ['u cos v', 'u sin v', '0'], U: ['0', '2'], V: ['0', '2pi'] } },
  { label: 'Graph $z = g(x, y)$', values: { Phi: ['u', 'v', 'sin(u) cos(v)'], U: ['-2', '2'], V: ['-2', '2'] } },
  { label: 'Torus', values: { Phi: ['(R + r cos v) cos u', '(R + r cos v) sin u', 'r sin v'], U: ['0', '2pi'], V: ['0', '2pi'] }, params: { R: 2, r: 0.7 } },
  { label: 'Möbius strip', values: { Phi: ['(2 + v cos(u/2)) cos u', '(2 + v cos(u/2)) sin u', 'v sin(u/2)'], U: ['0', '2pi'], V: ['-0.7', '0.7'] } },
  { label: 'Helicoid', values: { Phi: ['u cos v', 'u sin v', 'v/3'], U: ['0', '2'], V: ['0', '3pi'] } },
];

const FIELDS = [
  { label: 'Radial $\\vec r$', values: { F: ['x', 'y', 'z'] } },
  { label: 'Point charge', values: { F: ['x/(x^2+y^2+z^2)^(3/2)', 'y/(x^2+y^2+z^2)^(3/2)', 'z/(x^2+y^2+z^2)^(3/2)'] } },
  { label: 'Uniform', values: { F: ['0', '0', '1'] } },
  { label: 'Swirl', values: { F: ['-y', 'x', '0'] } },
  { label: 'Rising swirl', values: { F: ['-y', 'x', '1'] } },
  { label: 'Wire ($\\vec B$)', values: { F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)', '0'] } },
  { label: 'Incompressible', values: { F: ['x', 'y', '-2z'] } },
  { label: 'Shear', values: { F: ['z', '0', '0'] } },
  { label: 'Messy', values: { F: ['x^2 - y', 'y z', 'sin(x) + z'] } },
];

const vecNodesTex = (ns) => `\\left\\langle ${ns.map(tex).join(',\\; ')} \\right\\rangle`;
const short = (t, max = 520) => (t.length <= max ? t : null);
const agree = (a, b, scale) => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(scale ?? a), Math.abs(b));

export function render(page) {
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: { R: { value: 2, min: 0.2, max: 4 }, r: { value: 0.7, min: 0.1, max: 1.5 }, a: { min: 0.2, max: 4 }, b: { min: 0.2, max: 4 }, c: { min: 0.2, max: 4 }, k: { value: 0.3, min: -0.8, max: 0.8, step: 0.01 } },
  });
  const fig = new Figure(page.figure, { label: 'The surface and the field' });

  form.section('Surface $S$');
  form.presets('Presets', SURFACES);
  form.vector('Phi', { label: '$\\Phi(u, v) = \\langle x, y, z \\rangle$', vars: ['u', 'v'], names: ['$x$', '$y$', '$z$'], value: SURFACES[0].values.Phi, reserved: ['x', 'y', 'z'] });
  form.range('U', { label: '$u$ from … to …', value: SURFACES[0].values.U });
  form.range('V', { label: '$v$ from … to …', value: SURFACES[0].values.V });
  form.toggle('flip', { label: 'Flip the orientation ($\\Phi_v \\times \\Phi_u$)' });

  form.section('Field $\\vec F$');
  form.presets('Presets', FIELDS);
  form.vector('F', { label: '$\\vec F(x, y, z) = \\langle P, Q, R \\rangle$', vars: ['x', 'y', 'z'], names: ['$P$', '$Q$', '$R$'], value: FIELDS[0].values.F, reserved: ['u', 'v'] });

  form.section('Show');
  form.toggle('arrows', { label: '$\\vec F$ on the surface', value: true });
  form.toggle('normals', { label: 'Normals $\\vec n$' });
  form.toggle('ambient', { label: '$\\vec F$ in space (direction only)' });
  form.toggle('boundary', { label: 'Boundary $\\partial S$ with its orientation', value: true });

  explain(page.notes, [
    ['What the colours mean', 'The surface is shaded by $\\vec F\\cdot\\hat n$: blue where the field crosses it along the normal (counts positive), red where it crosses against it, pale where it only slides along. Flux adds that up: $\\iint_S \\vec F\\cdot d\\vec S = \\iint_D \\vec F(\\Phi)\\cdot(\\Phi_u\\times\\Phi_v)\\,du\\,dv$.'],
    ['Orientation', 'The normal is $\\Phi_u \\times \\Phi_v$; flipping it flips the sign of the flux. On a Möbius strip the normal comes back reversed after one lap, so no choice of side works: the number computed is for the parametrisation, not for the (one-sided) surface.'],
    ['The checks', "Stokes: the flux of $\\nabla\\times\\vec F$ equals the circulation of $\\vec F$ around the boundary (both 0 for a closed surface). Divergence theorem: for a closed surface, outward flux equals $\\iiint \\nabla\\cdot\\vec F\\,dV$ (computed by filling the solid from its centre, so it needs a surface every ray from the centre meets once)."],
  ]);

  let state = null;
  form.fire();

  function update() {
    try {
      state = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    draw(state);
    report(state);
  }

  function compute() {
    const PhiSym = form.get('Phi');
    const FSym = form.get('F');
    const U = form.get('U');
    const V = form.get('V');
    if (!(U[1] > U[0]) || !(V[1] > V[0])) throw new FieldError('Each range needs from < to.');
    const flip = form.get('flip') ? -1 : 1;
    const PhiNum = PhiSym.map((n) => simplify(form.bind(n)));
    const FNum = FSym.map((n) => simplify(form.bind(n)));
    const S = patch(PhiNum, U, V);
    const F = form.fn('F', ['x', 'y', 'z']);
    const divF = div(FNum);
    const curlF = curl(FNum);
    const divFn = numeric(divF);
    const curlFn = numericVec(curlF);
    const fluxV = flip * flux(S, F);
    const areaV = area(S);
    const circ = flip * circulation(S, F);
    const curlFlux = flip * flux(S, curlFn);
    const shape = closedness(S);
    const solid = shape.closed ? enclosed(S, divFn) : null;
    return { PhiSym, FSym, PhiNum, FNum, S, F, U, V, flip, divF, curlF, fluxV, areaV, circ, curlFlux, shape, solid };
  }

  function draw({ S, F, U, V, flip, shape }) {
    const pts = grid(U, V, S.Phi, 22);
    const n = 18;
    let maxDot = 1e-12;
    let maxF = 1e-12;
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        const u = U[0] + ((U[1] - U[0]) * (i + 0.5)) / (n + 1);
        const v = V[0] + ((V[1] - V[0]) * (j + 0.5)) / (n + 1);
        const p = S.Phi(u, v);
        const f = F(...p);
        const N = normalAt(S, u, v);
        const L = Math.hypot(...N) || 1;
        const d = (flip * (f[0] * N[0] + f[1] * N[1] + f[2] * N[2])) / L;
        if (Number.isFinite(d)) maxDot = Math.max(maxDot, Math.abs(d));
        const m = Math.hypot(...f);
        if (Number.isFinite(m)) maxF = Math.max(maxF, m);
      }
    }
    fig.build((s) => {
      const sp = fitSpace(s, pts, { origin: true });
      const size = Math.max(...sp.hi.map((h, k) => h - sp.lo[k]));
      const surf = sp.parametric((u, v) => S.Phi(u, v), {
        u: U,
        v: V,
        res: [40, 28],
        flip: flip < 0,
        edges: Object.entries(shape.edges).filter(([, k]) => k === 'free').map(([e]) => e),
        colorBy: (x, y, z, u, v) => {
          const N = normalAt(S, u, v);
          const L = Math.hypot(...N) || 1;
          const f = F(x, y, z);
          const d = (flip * (f[0] * N[0] + f[1] * N[1] + f[2] * N[2])) / L;
          return Number.isFinite(d) ? 0.5 + 0.5 * Math.max(-1, Math.min(1, d / maxDot)) : 0.5;
        },
        colors: ['red', 'orange', 'faint', 'teal', 'blue'],
        opacity: 0.94,
        mesh: [10, 8],
        clip: false,
      });
      if (form.get('ambient')) sp.field(F, { grid: 4, normalize: true, width: 2.5 });
      if (form.get('arrows')) surf.flux(F, { n: 7, scale: (0.13 * size) / maxF, width: 3 });
      if (form.get('normals')) surf.normals({ n: 6, length: 0.16 * size, color: C.purple, width: 3 });
      if (form.get('boundary')) {
        const [a, b] = U;
        const [c, d] = V;
        const edges = {
          v0: (t) => S.Phi(a + (b - a) * t, c),
          u1: (t) => S.Phi(b, c + (d - c) * t),
          v1: (t) => S.Phi(b - (b - a) * t, d),
          u0: (t) => S.Phi(a, d - (d - c) * t),
        };
        for (const [e, kind] of Object.entries(shape.edges)) {
          if (kind !== 'free') continue;
          const r = flip > 0 ? edges[e] : (t) => edges[e](1 - t);
          sp.curve(r, { t: [0, 1], color: C.orange, width: 4.5, arrows: 2, samples: 160 });
        }
      }
      return { spaces: [sp] };
    });
  }

  function report(st) {
    const rows = [];
    rows.push({ label: '\\iint_S \\vec F\\cdot d\\vec S', value: numTex(st.fluxV), big: true, note: st.flip < 0 ? 'orientation flipped: $\\Phi_v\\times\\Phi_u$' : 'orientation $\\Phi_u\\times\\Phi_v$' });
    const Nsym = crossSym(st.PhiSym);
    const Ntex = short(vecNodesTex(Nsym));
    if (Ntex) rows.push({ label: '\\Phi_u \\times \\Phi_v', value: Ntex });
    const integrand = short(tex(dotN(compose(st.FSym, st.PhiSym), Nsym)), 420);
    if (integrand) {
      const [u0, u1] = form.texOf('U');
      const [v0, v1] = form.texOf('V');
      rows.push({ label: '\\vec F(\\Phi)\\cdot(\\Phi_u\\times\\Phi_v)', value: integrand, note: `integrated over $${u0} \\le u \\le ${u1}$, $${v0} \\le v \\le ${v1}$` });
    }
    rows.push({ label: '\\text{Area}(S)', value: numTex(st.areaV) });

    rows.push({ head: 'Divergence theorem' });
    rows.push({ label: '\\nabla\\cdot\\vec F', value: tex(div(st.FSym)) });
    if (!st.shape.closed) rows.push({ text: 'This surface has a boundary (the orange curve), so it does not enclose a solid.' });
    else if (!st.solid) rows.push({ text: 'Closed, but not star-shaped about its centre (a torus, say), so the solid isn\u2019t filled here.' });
    else {
      const outwardSign = st.solid.outward === st.flip > 0 ? 1 : -1;
      rows.push({ label: '\\iiint_E \\nabla\\cdot\\vec F\\,dV', value: numTex(st.solid.value), note: `volume of the solid $\\approx ${numTex(st.solid.volume, { exact: false })}$` });
      const match = agree(outwardSign * st.fluxV, st.solid.value, st.areaV);
      rows.push({
        text: match
          ? `Closed surface, normal pointing ${outwardSign > 0 ? 'out' : 'in'}: the flux ${outwardSign > 0 ? 'equals' : 'is minus'} the integral of the divergence.`
          : 'These differ: the field is probably undefined somewhere inside (a point charge at the origin has $\\nabla\\cdot\\vec F = 0$ everywhere else, yet flux $4\\pi$).',
        tone: match ? 'ok' : 'warn',
      });
    }

    rows.push({ head: 'Stokes\u2019 theorem' });
    rows.push({ label: '\\nabla\\times\\vec F', value: vecNodesTex(curl(st.FSym)) });
    rows.push({ label: '\\iint_S (\\nabla\\times\\vec F)\\cdot d\\vec S', value: numTex(st.curlFlux) });
    rows.push({ label: '\\oint_{\\partial S} \\vec F\\cdot d\\vec r', value: numTex(st.circ), note: st.shape.closed ? 'no boundary: the edges of the parameter square cancel or collapse' : 'around the orange boundary, in the direction of its arrows' });
    const ok = agree(st.curlFlux, st.circ, st.areaV);
    rows.push({ text: ok ? 'They agree, as Stokes\u2019 theorem says.' : 'They differ: $\\vec F$ is probably undefined somewhere on the surface (the wire field on a disk around the $z$-axis, say).', tone: ok ? 'ok' : 'warn' });
    results(page.results, rows);
  }

  function numeric(node) {
    const f = compileXYZ(node);
    return (x, y, z) => f(x, y, z);
  }
  function numericVec(nodes) {
    const fs = nodes.map(compileXYZ);
    return (x, y, z) => fs.map((f) => f(x, y, z));
  }
  return () => fig.destroy();
}

const compileXYZ = (node) => compileNode(node, ['x', 'y', 'z']);
const crossSym = (Phi) => cross(Phi.map((n) => deriv(n, 'u')), Phi.map((n) => deriv(n, 'v')));
