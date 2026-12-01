/**
 * Flux through a surface: any parametric surface Φ(u, v) and any field F(x, y, z), typed or from presets. Draws the
 * surface coloured by F · n̂ (blue along the normal, red against it), the field on it and around it, the normals and
 * the boundary. Leads with the flux and what its sign means, works it out step by step with the learner's formulas
 * (Φ_u × Φ_v, F(Φ), the dot product, the integral over the parameter rectangle), and keeps both big theorems as
 * collapsed checks: the divergence theorem when the surface is closed and star-shaped, Stokes' theorem always.
 *
 * Published: flux (∬ F · dS with the chosen orientation), area (surface area), closed (no boundary), flipped (normal
 * is Φ_v × Φ_u), outward (normal points out of the solid, null unless closed and star-shaped), divergence (∇ · F as
 * text), divergenceIntegral (∭ ∇ · F dV, null unless closed and star-shaped), volume (of that solid, or null),
 * curlFlux (∬ curl F · dS), circulation (∮ F · dr around the boundary), normal ([3 texts] Φ_u × Φ_v in u, v),
 * integrand (F(Φ) · (Φ_u × Φ_v) as text in u, v, before any flip).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, worked, legend, numTex } from '../ui.js';
import { tex, simplify, deriv, fn as compileNode } from '../math/sym.js';
import { patch, flux, area, circulation, closedness, enclosed, div, curl, cross, compose, dotN, normalAt, plain } from '../math/vcalc.js';
import { fitSpace, grid } from '../figs.js';

const SURFACES = [
  { label: 'Sphere', values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { R: 2 } },
  { label: 'Hemisphere (open)', values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi/2'], V: ['0', '2pi'] }, params: { R: 2 } },
  { label: 'Ellipsoid', values: { Phi: ['a sin u cos v', 'b sin u sin v', 'c cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { a: 2.4, b: 1.6, c: 1.2 } },
  { label: 'Bumpy sphere', values: { Phi: ['(2 + k sin(3u) sin(4v)) sin u cos v', '(2 + k sin(3u) sin(4v)) sin u sin v', '(2 + k sin(3u) sin(4v)) cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { k: 0.3 } },
  { label: 'Cylinder (no lids)', values: { Phi: ['R cos u', 'R sin u', 'v'], U: ['0', '2pi'], V: ['-1', '2'] }, params: { R: 1.5 } },
  { label: 'Cone', values: { Phi: ['u cos v', 'u sin v', 'u'], U: ['0', '2'], V: ['0', '2pi'] } },
  { label: 'Paraboloid', values: { Phi: ['u cos v', 'u sin v', 'u^2'], U: ['0', '2'], V: ['0', '2pi'] } },
  { label: 'Disk', values: { Phi: ['u cos v', 'u sin v', '0'], U: ['0', '2'], V: ['0', '2pi'] } },
  { label: 'Graph $z = g(x, y)$', values: { Phi: ['u', 'v', 'sin(u) cos(v)'], U: ['-2', '2'], V: ['-2', '2'] } },
  { label: 'Torus', values: { Phi: ['(R + r cos v) cos u', '(R + r cos v) sin u', 'r sin v'], U: ['0', '2pi'], V: ['0', '2pi'] }, params: { R: 2, r: 0.7 } },
  { label: 'Möbius strip (one-sided)', values: { Phi: ['(2 + v cos(u/2)) cos u', '(2 + v cos(u/2)) sin u', 'v sin(u/2)'], U: ['0', '2pi'], V: ['-0.7', '0.7'] } },
  { label: 'Helicoid', values: { Phi: ['u cos v', 'u sin v', 'v/3'], U: ['0', '2'], V: ['0', '3pi'] } },
];

const FIELDS = [
  { label: 'Radial $\\vec r$', values: { F: ['x', 'y', 'z'] } },
  { label: 'Point charge', values: { F: ['x/(x^2+y^2+z^2)^(3/2)', 'y/(x^2+y^2+z^2)^(3/2)', 'z/(x^2+y^2+z^2)^(3/2)'] } },
  { label: 'Uniform (up)', values: { F: ['0', '0', '1'] } },
  { label: 'Swirl (slides along)', values: { F: ['-y', 'x', '0'] } },
  { label: 'Rising swirl', values: { F: ['-y', 'x', '1'] } },
  { label: 'Wire ($\\vec B$)', values: { F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)', '0'] } },
  { label: 'Incompressible', values: { F: ['x', 'y', '-2z'] } },
  { label: 'Shear', values: { F: ['z', '0', '0'] } },
  { label: 'Messy', values: { F: ['x^2 - y', 'y z', 'sin(x) + z'] } },
];

const vecNodesTex = (ns) => `\\left\\langle ${ns.map(tex).join(',\\; ')} \\right\\rangle`;
const short = (t, max = 520) => (t.length <= max ? t : null);
const TOO_LONG = 'Too long to show here; the numbers below use it exactly.';
const agree = (a, b, scale) => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(scale ?? a), Math.abs(b));

export function render(page) {
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: { R: { value: 2, min: 0.2, max: 4 }, r: { value: 0.7, min: 0.1, max: 1.5 }, a: { min: 0.2, max: 4 }, b: { min: 0.2, max: 4 }, c: { min: 0.2, max: 4 }, k: { value: 0.3, min: -0.8, max: 0.8, step: 0.01 } },
  });
  const fig = new Figure(page.figure, { label: 'The surface coloured by how the field crosses it' });
  const how = el('div', { class: 'lab-how' });
  page.results.after(how);

  form.section('Surface $S$');
  form.presets('Presets', SURFACES);
  form.vector('Phi', { label: '$\\Phi(u, v) = \\langle x, y, z \\rangle$', vars: ['u', 'v'], names: ['$x$', '$y$', '$z$'], value: SURFACES[0].values.Phi, reserved: ['x', 'y', 'z'] });
  form.hint('Each of $x, y, z$ in terms of $u$ and $v$, like “R sin u cos v”. Other letters ($R$) become sliders.');
  form.range('U', { label: '$u$ runs from … to …', value: SURFACES[0].values.U });
  form.range('V', { label: '$v$ runs from … to …', value: SURFACES[0].values.V });
  form.hint('Numbers or expressions: “pi/2”, “2pi”.');
  form.toggle('flip', { label: 'Flip the normal (use $\\Phi_v \\times \\Phi_u$)' });

  form.section('Field $\\vec F$');
  form.presets('Presets', FIELDS);
  form.vector('F', { label: '$\\vec F(x, y, z) = \\langle P, Q, R \\rangle$', vars: ['x', 'y', 'z'], names: ['$P$', '$Q$', '$R$'], value: FIELDS[0].values.F, reserved: ['u', 'v'] });
  form.hint('Each component in $x, y, z$, like “-y”, “x”, “0” for a swirl.');

  form.section('Show');
  form.toggle('arrows', { label: '$\\vec F$ on the surface', value: true });
  form.toggle('normals', { label: 'Normals $\\vec n$' });
  form.toggle('ambient', { label: '$\\vec F$ in space (direction only)' });
  form.toggle('boundary', { label: 'Boundary $\\partial S$ with its direction', value: true });

  explain(page.notes, [
    ['What you see', 'The surface is shaded by how $\\vec F$ crosses it: blue along the normal, red against it, pale where it only slides along. The flux adds that crossing up over the whole surface.'],
    ['Try', 'Tick **Flip the normal**: every colour swaps and the flux changes sign. Pick **Swirl (slides along)** on the sphere: nothing crosses, so the flux is $0$.'],
    ['Also try', 'Pick **Point charge** on the sphere and drag $R$: the flux stays $4\\pi$ whatever the radius. Open **Divergence theorem** below to see why that one is special.'],
  ]);

  let state = null;
  form.fire();

  function update() {
    try {
      state = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    draw(state);
    report(state);
    explainWork(state);
    publish(state);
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
    // symbolic steps, with the learner's own letters (parameters unbound)
    const Pu = PhiSym.map((n) => deriv(n, 'u'));
    const Pv = PhiSym.map((n) => deriv(n, 'v'));
    const N = cross(Pu, Pv);
    const FofPhi = compose(FSym, PhiSym);
    const integrand = dotN(FofPhi, N);
    return { PhiSym, FSym, PhiNum, FNum, S, F, U, V, flip, divF, curlF, fluxV, areaV, circ, curlFlux, shape, solid, Pu, Pv, N, FofPhi, integrand };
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
        const Nv = normalAt(S, u, v);
        const L = Math.hypot(...Nv) || 1;
        const d = (flip * (f[0] * Nv[0] + f[1] * Nv[1] + f[2] * Nv[2])) / L;
        if (Number.isFinite(d)) maxDot = Math.max(maxDot, Math.abs(d));
        const m = Math.hypot(...f);
        if (Number.isFinite(m)) maxF = Math.max(maxF, m);
      }
    }
    const free = Object.values(shape.edges).some((k) => k === 'free');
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
          const Nv = normalAt(S, u, v);
          const L = Math.hypot(...Nv) || 1;
          const f = F(x, y, z);
          const d = (flip * (f[0] * Nv[0] + f[1] * Nv[1] + f[2] * Nv[2])) / L;
          return Number.isFinite(d) ? 0.5 + 0.5 * Math.max(-1, Math.min(1, d / maxDot)) : 0.5;
        },
        colors: ['red', 'orange', 'faint', 'teal', 'blue'],
        opacity: 0.94,
        mesh: [10, 8],
        clip: false,
      });
      if (form.get('ambient')) sp.field(F, { grid: 4, normalize: true, color: C.muted, width: 2.5 });
      if (form.get('arrows')) surf.flux(F, { n: 7, scale: (0.13 * size) / maxF, width: 3 });
      if (form.get('normals')) surf.normals({ n: 6, length: 0.16 * size, color: C.purple, width: 3 });
      if (form.get('boundary') && free) {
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
    legend(page.figure, [
      { color: 'blue', text: 'surface where $\\vec F$ crosses along the normal (adds to the flux)' },
      { color: 'red', text: 'where it crosses against the normal (subtracts)' },
      { color: 'muted', text: 'pale: $\\vec F$ slides along $S$ (adds nothing)' },
      form.get('arrows') && { color: 'blue', mark: 'arrow', text: '$\\vec F$ on the surface, coloured the same way' },
      form.get('normals') && { color: 'purple', mark: 'arrow', text: `normal $${state?.flip < 0 ? '\\Phi_v\\times\\Phi_u' : '\\Phi_u\\times\\Phi_v'}$ (direction only)` },
      form.get('ambient') && { color: 'muted', mark: 'arrow', text: 'direction of $\\vec F$ in space' },
      form.get('boundary') && free && { color: 'orange', mark: 'line', text: 'boundary $\\partial S$, arrows the way Stokes\u2019 theorem walks it' },
    ]);
  }

  /** Which way the normal points, in words, for the headline and the steps. */
  function sideOf(st) {
    if (!st.shape.closed || !st.solid) return null;
    return st.solid.outward === st.flip > 0 ? 'out' : 'in';
  }

  function reading(st) {
    const tiny = Math.abs(st.fluxV) <= 1e-6 * Math.max(1, st.areaV);
    const side = sideOf(st);
    if (tiny) return 'zero: as much of $\\vec F$ crosses $S$ along the normal as against it (or it only slides along)';
    const pos = st.fluxV > 0;
    if (side) {
      const leaves = pos === (side === 'out');
      return `${pos ? 'positive' : 'negative'}, normal pointing ${side}: more of $\\vec F$ ${leaves ? 'leaves the solid than enters it' : 'enters the solid than leaves it'}`;
    }
    return `${pos ? 'positive: more' : 'negative: less'} of $\\vec F$ crosses $S$ along the normal $${st.flip < 0 ? '\\Phi_v\\times\\Phi_u' : '\\Phi_u\\times\\Phi_v'}$ than against it`;
  }

  function report(st) {
    const rows = [];
    rows.push({ label: '\\iint_S \\vec F\\cdot d\\vec S', value: numTex(st.fluxV), big: true, note: reading(st) });
    rows.push({ label: '\\text{Area}(S) = \\iint_D |\\Phi_u\\times\\Phi_v|\\,du\\,dv', value: numTex(st.areaV) });

    const dv = [];
    dv.push({ label: '\\nabla\\cdot\\vec F', value: tex(div(st.FSym)) });
    if (!st.shape.closed) dv.push({ text: 'This surface has a boundary (the orange curve), so it does not enclose a solid and the theorem does not apply.' });
    else if (!st.solid) dv.push({ text: 'Closed, but not star-shaped about its centre (a torus, say), so the solid isn\u2019t filled here.' });
    else {
      const side = sideOf(st);
      const sign = side === 'out' ? 1 : -1;
      dv.push({ label: '\\iiint_E \\nabla\\cdot\\vec F\\,dV', value: numTex(st.solid.value), note: `volume of the solid $\\approx ${numTex(st.solid.volume, { exact: false })}$` });
      const match = agree(sign * st.fluxV, st.solid.value, st.areaV);
      dv.push({
        text: match
          ? `Normal pointing ${side}: the flux ${sign > 0 ? 'equals' : 'is minus'} the integral of the divergence, as the theorem says.`
          : 'These differ: the field is undefined somewhere inside (a point charge at the origin has $\\nabla\\cdot\\vec F = 0$ everywhere else, yet flux $4\\pi$).',
        tone: match ? 'ok' : 'warn',
      });
    }
    rows.push({ group: 'Divergence theorem', rows: dv });

    const ok = agree(st.curlFlux, st.circ, st.areaV);
    rows.push({
      group: 'Stokes\u2019 theorem',
      rows: [
        { label: '\\nabla\\times\\vec F', value: vecNodesTex(curl(st.FSym)) },
        { label: '\\iint_S (\\nabla\\times\\vec F)\\cdot d\\vec S', value: numTex(st.curlFlux) },
        { label: '\\oint_{\\partial S} \\vec F\\cdot d\\vec r', value: numTex(st.circ), note: st.shape.closed ? 'no boundary: the edges of the parameter rectangle cancel or collapse' : 'around the orange boundary, the way its arrows point' },
        { text: ok ? 'They agree, as Stokes\u2019 theorem says.' : 'They differ: $\\vec F$ is undefined somewhere on the surface (the wire field on a disk around the $z$-axis, say).', tone: ok ? 'ok' : 'warn' },
      ],
    });
    results(page.results, rows);
  }

  function explainWork(st) {
    const [u0, u1] = form.texOf('U');
    const [v0, v1] = form.texOf('V');
    const vt = (ns) => short(vecNodesTex(ns));
    const Phi = vt(st.PhiSym);
    const Pu = vt(st.Pu);
    const Pv = vt(st.Pv);
    const N = vt(st.N);
    const FP = vt(st.FofPhi);
    const I = short(tex(st.integrand), 420);
    const side = sideOf(st);
    const flipped = st.flip < 0;
    worked(how, [
      {
        title: 'Parametrize $S$ over a rectangle $D$ in the $uv$-plane',
        tex: Phi ? `\\begin{aligned} &\\Phi(u, v) = ${Phi} \\\\ &${u0} \\le u \\le ${u1},\\quad ${v0} \\le v \\le ${v1} \\end{aligned}` : null,
        text: Phi ? null : TOO_LONG,
      },
      {
        title: 'Differentiate in each parameter',
        tex: Pu && Pv ? `\\begin{aligned} \\Phi_u &= ${Pu} \\\\ \\Phi_v &= ${Pv} \\end{aligned}` : null,
        text: Pu && Pv ? null : TOO_LONG,
      },
      {
        title: 'Their cross product is the normal $\\vec N$ (its length is the area stretch)',
        tex: N ? `\\vec N = \\Phi_u \\times \\Phi_v = ${N}` : null,
        text: [N ? '' : TOO_LONG, flipped ? 'Flipped: the integral uses $\\Phi_v\\times\\Phi_u = -\\vec N$, so every sign below turns over.' : '', side ? `On this closed surface it points ${side === 'out' ? 'outward' : 'inward'}${flipped ? ' after the flip' : ''}.` : ''].filter(Boolean).join(' ') || null,
      },
      {
        title: 'Put the surface into the field: $\\vec F(\\Phi(u, v))$',
        tex: FP ? `\\vec F(\\Phi(u, v)) = ${FP}` : null,
        text: FP ? null : TOO_LONG,
      },
      {
        title: 'Dot it with the normal',
        tex: I ? `\\vec F(\\Phi)\\cdot\\vec N = ${I}` : null,
        text: I ? null : TOO_LONG,
      },
      {
        title: 'Integrate over $D$',
        tex: `\\iint_S \\vec F\\cdot d\\vec S = ${flipped ? '-' : ''}\\int_{${v0}}^{${v1}}\\!\\int_{${u0}}^{${u1}} ${I && I.length < 160 ? `\\left(${I}\\right)` : '\\vec F(\\Phi)\\cdot\\vec N'}\\,du\\,dv = ${numTex(st.fluxV)}`,
        text: 'Worked out numerically (Gauss\u2013Legendre on a grid of the rectangle).',
        tone: 'ok',
      },
    ]);
  }

  function publish(st) {
    const solid = st.shape.closed && st.solid;
    page.publish({
      flux: st.fluxV,
      area: st.areaV,
      closed: st.shape.closed,
      flipped: st.flip < 0,
      outward: solid ? sideOf(st) === 'out' : null,
      divergence: plain(div(st.FSym)),
      divergenceIntegral: solid ? st.solid.value : null,
      volume: solid ? st.solid.volume : null,
      curlFlux: st.curlFlux,
      circulation: st.circ,
      normal: st.N.map(plain),
      integrand: plain(st.integrand),
    });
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
