/**
 * Optics bench. Three experiments on one page, each leading with its answer in words:
 *   lens    thin lens or spherical mirror: the three principal rays, the image (solid when real, dashed when virtual),
 *           where the image is, real or virtual, upright or inverted and how much bigger, from 1/f = 1/d_o + 1/d_i;
 *   snell   refraction at a flat interface: the refracted angle from Snell's law, the critical angle and total
 *           internal reflection, the reflected share (Fresnel) with a plot of it against the angle;
 *   slits   N slits of width a at spacing d: the fringe spacing, the intensity I(y) on the screen, the bright and dark
 *           positions, and the pattern as it looks, in the colour of the light.
 * "How it's worked out" walks the equation with the numbers; every colour on the figure is in the legend.
 *
 * Published (keys depend on mode; error: message when an input doesn't parse):
 *   all     mode ('lens' | 'snell' | 'slits');
 *   lens    element ('converging' | 'diverging' | 'concave' | 'convex'), f (cm, signed: negative for diverging lenses
 *           and convex mirrors), objectDistance, objectHeight (cm), imageDistance (cm, signed d_i; null when the image
 *           is at infinity), magnification (m = −d_i/d_o; null at infinity), imageHeight (cm), real, upright (booleans;
 *           false at infinity), atInfinity (boolean);
 *   snell   n1, n2, theta1 (degrees), theta2 (degrees, null under total internal reflection), tir (boolean),
 *           criticalAngle (degrees, null when n2 ≥ n1), brewsterAngle (degrees), reflectance, transmittance (0–1);
 *   slits   lambda (nm), N, d (mm, slit spacing), a (mm, slit width, null when the slits are thin lines), L (m),
 *           fringeSpacing (mm, λL/d; null for one slit), firstOrderAngle (degrees, null when λ > d or N = 1),
 *           mMax (highest order), firstDarkAngle (degrees, a sin θ = λ; null without an envelope or when λ > a),
 *           centralWidth (mm, the envelope's central peak), missingOrders (orders that land on envelope zeros).
 */
import { C, FILL } from '../../../lectern/src/core/stage.js';
import { el, svg } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, worked, legend, decTex } from '../ui.js';
import { niceStep } from '../figs.js';
import {
  thinLens,
  principalRays,
  snell,
  envelopeIntensity,
  samplePattern,
  maxima,
  envelopeZeros,
  interferenceZeros,
  missingOrders,
  fringeSpacing,
  yAt,
  wavelengthRGB,
  colourName,
} from '../math/optics.js';

const DEG = Math.PI / 180;
const cm = (x) => `${decTex(x, 3)}\\text{ cm}`;
const degTex = (rad, digits = 4) => `${decTex(rad / DEG, digits)}^\\circ`;

const LENS_PRESETS = [
  { label: 'Camera ($d_o > 2f$)', values: { kind: 'converging', f: 10, dO: 35, hO: 2 } },
  { label: 'Projector ($f < d_o < 2f$)', values: { kind: 'converging', f: 10, dO: 14, hO: 1.5 } },
  { label: 'Object at $2f$', values: { kind: 'converging', f: 10, dO: 20, hO: 2 } },
  { label: 'Object at $F$', values: { kind: 'converging', f: 10, dO: 10, hO: 2 } },
  { label: 'Magnifier ($d_o < f$)', values: { kind: 'converging', f: 10, dO: 6, hO: 1.5 } },
  { label: 'Diverging lens', values: { kind: 'diverging', f: 12, dO: 24, hO: 3 } },
  { label: 'Shaving mirror', values: { kind: 'concave', f: 15, dO: 8, hO: 1.5 } },
  { label: 'Concave, far object', values: { kind: 'concave', f: 10, dO: 30, hO: 2 } },
  { label: 'Car side mirror', values: { kind: 'convex', f: 12, dO: 30, hO: 3 } },
];

const MEDIA_PRESETS = [
  { label: 'Air $\\to$ water', values: { n1: '1', n2: '1.333', theta: 40 } },
  { label: 'Air $\\to$ glass', values: { n1: '1', n2: '1.5', theta: 40 } },
  { label: 'Glass $\\to$ air', values: { n1: '1.5', n2: '1', theta: 35 } },
  { label: 'Water $\\to$ air', values: { n1: '1.333', n2: '1', theta: 50 } },
  { label: 'Diamond $\\to$ air', values: { n1: '2.417', n2: '1', theta: 20 } },
  { label: 'Optical fibre core $\\to$ cladding', values: { n1: '1.48', n2: '1.46', theta: 82 } },
  { label: 'Brewster, air $\\to$ glass', values: { n1: '1', n2: '1.5', theta: 56.5 } },
];

const lg = Math.log10;
const SLIT_PRESETS = [
  { label: 'Young\u2019s double slit', values: { lambda: 633, N: 2, logd: lg(0.25), loga: lg(0.05), L: 1, envelope: true } },
  { label: 'Ideal double slit ($\\cos^2$)', values: { lambda: 550, N: 2, logd: lg(0.2), loga: lg(0.05), L: 1, envelope: false } },
  { label: 'Single slit', values: { lambda: 550, N: 1, loga: lg(0.08), L: 1, envelope: true } },
  { label: 'Missing orders ($d = 4a$)', values: { lambda: 500, N: 2, logd: lg(0.2), loga: lg(0.05), L: 1, envelope: true } },
  { label: 'Five slits', values: { lambda: 450, N: 5, logd: lg(0.1), loga: lg(0.02), L: 1.5, envelope: true } },
  { label: 'Grating, 600 lines/mm', values: { lambda: 532, N: 20, logd: lg(1 / 600), loga: lg(0.0008), L: 1, envelope: true } },
];

const NOTES = {
  lens: [
    ['What you see', 'Three rays from the tip of the object (orange): one parallel to the axis, one through the centre, one through $F$. Where they meet is the tip of the image; when they only seem to come from a point (dashed), the image is virtual.'],
    ['Try', 'Pick **Camera** and slide $d_o$ in through $2f$ and $f$: the real, inverted image grows, matches the object\u2019s size at $2f$, runs off to infinity at $F$, then turns into an upright virtual image (the **Magnifier**).'],
  ],
  snell: [
    ['What you see', 'The incoming ray, the reflected one (fainter the less light it carries) and the refracted one. The right panel is the share reflected at every angle, with your angle marked.'],
    ['Try', 'Pick the preset Glass $\\to$ air and raise $\\theta_1$ past the red critical angle: the refracted ray vanishes and all the light reflects. Tick the fan of rays to see the cut-off at once.'],
  ],
  slits: [
    ['What you see', 'Top: the screen as it looks. Below: the intensity, with the bright fringes (blue ticks, numbered by order $m$) and the dark ones (red ticks); the dashed curve is the single-slit envelope.'],
    ['Try', 'On **Young\u2019s double slit**, halve $d$: the fringes spread twice as far apart ($\\Delta y = \\lambda L/d$). Then raise $N$: the bright fringes stay put but get sharper.'],
  ],
};

export function render(page) {
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Optics bench' });
  const how = el('div');
  page.results.after(how);
  const groups = { lens: [], snell: [], slits: [] };
  let into = 'lens';
  const keep = (node) => groups[into].push(node);
  const section = (t) => {
    form.section(t);
    keep(form.host.lastElementChild);
  };
  const hint = (t) => {
    form.hint(t);
    keep(form.host.lastElementChild);
  };

  form.choice('mode', {
    label: 'Experiment',
    options: [
      ['lens', 'Lenses and mirrors'],
      ['snell', 'Refraction'],
      ['slits', 'Slits and gratings'],
    ],
  });

  into = 'lens';
  section('Lens or mirror');
  keep(form.presets('Setups', LENS_PRESETS).box);
  keep(
    form.choice('kind', {
      label: 'Element',
      options: [
        ['converging', 'Converging lens'],
        ['diverging', 'Diverging lens'],
        ['concave', 'Concave mirror'],
        ['convex', 'Convex mirror'],
      ],
    }).box,
  );
  keep(form.slider('f', { label: 'Focal length $|f|$', min: 2, max: 30, step: 0.5, value: 10, fmt: cm }).box);
  keep(form.slider('dO', { label: 'Object distance $d_o$', min: 1, max: 60, step: 0.5, value: 30, fmt: cm }).box);
  keep(form.slider('hO', { label: 'Object height $h_o$', min: 0.5, max: 5, step: 0.1, value: 2, fmt: cm }).box);
  hint('Lengths in cm. Pick the element for the sign of $f$: positive for a converging lens or concave mirror, negative for the other two. The figure stretches heights to keep the rays readable; distances along the axis are to scale.');

  into = 'snell';
  section('Interface');
  keep(form.presets('Media', MEDIA_PRESETS).box);
  keep(form.number('n1', { label: 'Index $n_1$ (light comes from here)', value: '1' }).box);
  keep(form.number('n2', { label: 'Index $n_2$ (across the interface)', value: '1.5' }).box);
  keep(form.slider('theta', { label: 'Angle of incidence $\\theta_1$', min: 0, max: 89.5, step: 0.5, value: 40, fmt: (x) => `${decTex(x, 3)}^\\circ` }).box);
  keep(form.toggle('fan', { label: 'A fan of rays at every angle' }).box);
  hint('Indices accept expressions such as sqrt(2) or 4/3.');

  into = 'slits';
  section('Slits and screen');
  keep(form.presets('Setups', SLIT_PRESETS).box);
  keep(form.slider('lambda', { label: 'Wavelength $\\lambda$', min: 380, max: 750, step: 1, value: 633, fmt: (x) => `${x}\\text{ nm}` }).box);
  keep(form.slider('N', { label: 'Number of slits $N$', min: 1, max: 20, step: 1, value: 2, fmt: (x) => String(x) }).box);
  keep(form.slider('logd', { label: 'Slit spacing $d$', min: -3, max: 0.3, step: 0.005, value: lg(0.25), fmt: mmFmt }).box);
  keep(form.slider('loga', { label: 'Slit width $a$', min: -3.3, max: -0.5, step: 0.005, value: lg(0.05), fmt: mmFmt }).box);
  keep(form.slider('L', { label: 'Screen distance $L$', min: 0.1, max: 5, step: 0.05, value: 1, fmt: (x) => `${decTex(x, 3)}\\text{ m}` }).box);
  keep(form.toggle('envelope', { label: 'Slits have width $a$ (single-slit envelope)', value: true }).box);

  let shown = null;
  form.fire();

  function update() {
    const mode = form.get('mode');
    if (mode !== shown) {
      for (const [m, nodes] of Object.entries(groups)) for (const n of nodes) n.hidden = m !== mode;
      for (const name of ['n1', 'n2']) form.show(name, mode === 'snell');
      explain(page.notes, NOTES[mode]);
      shown = mode;
    }
    try {
      if (mode === 'lens') lensMode();
      else if (mode === 'snell') snellMode();
      else slitMode();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      legend(page.figure, []);
      page.publish({ mode, error: msg });
    }
  }

  // ---------------------------------------------------------------- lenses and mirrors

  function lensMode() {
    const kind = form.get('kind');
    const mirror = kind === 'concave' || kind === 'convex';
    const sign = kind === 'converging' || kind === 'concave' ? 1 : -1;
    const f = sign * form.get('f');
    const dO = form.get('dO');
    const h = form.get('hO');
    const img = thinLens(f, dO, h);
    const rays = principalRays(f, dO, h);
    fig.build((s) => drawLens(s, { f, dO, h, mirror, img, rays, kind }));
    legend(page.figure, [
      { color: 'orange', mark: 'arrow', text: 'the three principal rays from the tip of the object' },
      !img.real && !img.infinite && { color: 'orange', mark: 'line', text: 'orange dashed: the outgoing rays traced back to the virtual image' },
      { color: 'muted', mark: 'line', text: 'dashed: where a ray only aims, or seems to come from' },
      { color: 'ink', mark: 'arrow', text: 'the object' },
      { color: 'blue', mark: 'arrow', text: 'the image (dashed when virtual)' },
      { color: 'ink', mark: 'dot', text: mirror ? 'the focal point $F$ and the centre of curvature $C$' : 'the focal points $F$, $F\'$ and $2F$, $2F\'$' },
    ]);
    reportLens({ f, dO, h, mirror, img });
    page.publish({
      mode: 'lens',
      element: kind,
      f,
      objectDistance: dO,
      objectHeight: h,
      imageDistance: img.infinite ? null : img.di,
      magnification: img.infinite ? null : img.m,
      imageHeight: img.infinite ? null : img.hi,
      real: img.real,
      upright: img.upright,
      atInfinity: img.infinite,
    });
  }

  function drawLens(s, { f, dO, h, mirror, img, rays }) {
    const ix = img.infinite ? null : mirror ? -img.di : img.di;
    const far = 3.2 * Math.max(dO, Math.abs(f));
    const showImg = ix !== null && Math.abs(ix) <= far;
    const xs = mirror ? [-dO, 0, -f] : [-dO, 0, f, -f];
    if (showImg) xs.push(ix);
    let x0 = Math.min(...xs);
    let x1 = Math.max(...xs);
    const pad = 0.1 * (x1 - x0);
    x0 -= pad;
    x1 += pad;
    x1 = Math.max(x1, -x0 * (mirror ? 0.16 : 0.34));
    const hMax = Math.min(4 * h, Math.max(h, showImg ? Math.abs(img.hi) : 0));
    const Yw = 1.28 * hMax;
    const box = [x0, x1, -Yw, Yw];
    const left = 40;
    const right = 920;
    const axisY = 330;
    const half = 225;
    const X = (x) => left + ((x - x0) / (x1 - x0)) * (right - left);
    const Y = (y) => axisY - (y / Yw) * half;
    const P = ([x, y]) => [X(x), Y(y)];
    const flip = ([x, y]) => (mirror ? [-x, y] : [x, y]);

    // axis
    s.line(left - 10, axisY, right + 10, axisY, { color: C.muted, width: 2 });

    // element
    const cx = X(0);
    const top = axisY - half - 10;
    const bot = axisY + half + 10;
    if (!mirror) {
      const t = 16;
      const d =
        f > 0
          ? `M ${cx} ${top} Q ${cx + 2 * t} ${axisY} ${cx} ${bot} Q ${cx - 2 * t} ${axisY} ${cx} ${top} Z`
          : `M ${cx - t} ${top} L ${cx + t} ${top} Q ${cx + t - 2 * (t - 4)} ${axisY} ${cx + t} ${bot} L ${cx - t} ${bot} Q ${cx - t + 2 * (t - 4)} ${axisY} ${cx - t} ${top} Z`;
      s.path(d, { color: C.muted, width: 2.5, fill: FILL.ink });
    } else {
      const sag = f > 0 ? 10 : -10; // concave: edges bend toward the object (left)
      const at = (u) => {
        const y = top + (bot - top) * u;
        const v = 2 * u - 1;
        return [cx - sag * v * v, y];
      };
      const pts = [];
      for (let i = 0; i <= 40; i++) pts.push(at(i / 40));
      s.path(`M ${pts.map((p) => p.join(' ')).join(' L ')}`, { color: C.ink, width: 5 });
      let hatch = '';
      for (let i = 1; i < 20; i++) {
        const [px, py] = at(i / 20);
        hatch += `M ${px + 3} ${py} L ${px + 17} ${py - 12} `;
      }
      s.path(hatch, { color: C.muted, width: 2 });
    }

    // focal points
    const marks = mirror
      ? [[-f, 'F'], [-2 * f, 'C']]
      : [[-f, 'F'], [f, "F'"], [-2 * f, '2F'], [2 * f, "2F'"]];
    for (const [x, name] of marks) {
      if (x < x0 || x > x1) continue;
      s.dot(X(x), axisY, { r: 6, color: C.ink });
      s.tex(name, { x: X(x), y: axisY + 30, size: 28, color: C.muted });
    }

    // rays
    const BIG = 8 * (x1 - x0 + 2 * Yw);
    for (const r of rays) {
      seg(s, box, P, r.from, r.hit, { color: C.orange, width: 3.5, head: 0.5 });
      const dir = flip(r.dir);
      seg(s, box, P, r.hit, [r.hit[0] + BIG * dir[0], r.hit[1] + BIG * dir[1]], { color: C.orange, width: 3.5, head: 0.3 });
      // dashed guides to a focal point the ray only aims at
      if (r.id === 'parallel' && (r.through[0] - r.hit[0]) / r.dir[0] < 0) seg(s, box, P, r.hit, flip(r.through), { color: C.muted, width: 2, dash: '6 6' });
      if (r.id === 'focal') {
        const u = (r.through[0] - r.from[0]) / (r.hit[0] - r.from[0]);
        if (u < 0) seg(s, box, P, r.through, r.from, { color: C.muted, width: 2, dash: '6 6' });
        else if (u > 1) seg(s, box, P, r.hit, r.through, { color: C.muted, width: 2, dash: '6 6' });
      }
      if (ix !== null && !img.real) seg(s, box, P, r.hit, [ix, img.hi], { color: C.orange, width: 2.5, dash: '10 8', opacity: 0.75 });
    }

    // object and image
    s.arrow(X(-dO), axisY, X(-dO), Y(h), { color: C.ink, width: 6 });
    s.tex('\\text{object}', { x: X(-dO), y: Y(h) - 24, size: 28, color: C.ink });
    if (showImg && Math.abs(img.hi) <= Yw * 1.02) {
      s.arrow(X(ix), axisY, X(ix), Y(img.hi), { color: C.blue, width: 6, dash: img.real ? false : '12 8' });
      s.tex(img.real ? '\\text{image}' : '\\text{virtual image}', { x: X(ix), y: Y(img.hi) + (img.hi > 0 ? -24 : 26), size: 28, color: C.blue });
    } else {
      const why = img.infinite ? 'The rays leave parallel: the image is at infinity.' : showImg ? 'The image is taller than the figure.' : 'The image is off the figure.';
      s.text(why, { x: 480, y: 40, size: 28, color: C.muted });
    }
  }

  function reportLens({ f, dO, h, mirror, img }) {
    const rows = [];
    const thing = mirror ? 'mirror' : 'lens';
    const inv = 1 / f - 1 / dO;
    if (img.infinite) {
      rows.push({ label: 'd_i', value: '\\infty', big: true, note: 'the object sits at the focal point, so the rays leave parallel and never meet: no image forms (it is "at infinity")' });
    } else {
      const where = img.real ? (mirror ? 'in front of the mirror' : 'behind the lens') : mirror ? 'behind the mirror' : 'on the object\u2019s side of the lens';
      const k = Math.abs(img.m);
      const size = Math.abs(k - 1) < 1e-9 ? 'the same size as the object' : k > 1 ? `enlarged $${decTex(k, 3)}\\times$` : `reduced to $${decTex(k, 3)}\\times$`;
      const catchIt = img.real ? 'a screen there would show it' : `you see it by looking into the ${thing}; no screen catches it`;
      rows.push({ label: 'd_i', value: cm(img.di), big: true, tone: 'ok', note: `${img.real ? 'a real' : 'a virtual'} image ${decTex(Math.abs(img.di), 3)} cm ${where}, ${img.upright ? 'upright' : 'inverted'} and ${size}: ${catchIt}` });
      rows.push({ label: 'm = -\\dfrac{d_i}{d_o}', value: decTex(img.m, 4), note: `${img.m > 0 ? 'positive: upright' : 'negative: inverted'}; $|m| ${k > 1 + 1e-9 ? '> 1' : k < 1 - 1e-9 ? '< 1' : '= 1'}$` });
      rows.push({ label: 'h_i = m\\,h_o', value: cm(img.hi) });
    }
    const more = [{ label: 'f', value: cm(f), note: f > 0 ? (mirror ? 'concave: converging' : 'converging') : mirror ? 'convex: diverging' : 'diverging' }];
    if (mirror) more.push({ label: 'R = 2f', value: cm(2 * f), note: 'radius of curvature' });
    else more.push({ label: 'P = 1/f', value: `${decTex(100 / f, 4)}\\text{ D}`, note: 'power in dioptres, with $f$ in metres' });
    if (!img.infinite && !mirror) more.push({ label: 'd_o + d_i', value: cm(dO + img.di), note: 'object-to-image distance along the axis' });
    rows.push({ group: mirror ? 'The mirror' : 'The lens', rows: more });
    results(page.results, rows);

    worked(how, [
      { title: `The ${thing} equation, solved for $d_i$ (lengths in cm, $f ${f > 0 ? '> 0' : '< 0'}$ for a ${f > 0 ? 'converging' : 'diverging'} ${thing})`, tex: `\\frac{1}{d_i} = \\frac{1}{f} - \\frac{1}{d_o} = \\frac{1}{${decTex(f, 4)}} - \\frac{1}{${decTex(dO, 4)}} = ${decTex(inv, 4)}` },
      img.infinite
        ? { title: '$1/d_i = 0$: the image is at infinity', text: 'The rays leave the ' + thing + ' parallel.' }
        : { title: `So $d_i = ${decTex(img.di, 4)}$ cm: ${img.di > 0 ? 'positive, a real image' : 'negative, a virtual image'}`, tex: `d_i = \\frac{1}{${decTex(inv, 4)}} = ${cm(img.di)}` },
      !img.infinite && { title: `The magnification: ${img.m > 0 ? 'positive, so upright' : 'negative, so inverted'}`, tex: `\\begin{aligned} m &= -\\frac{d_i}{d_o} = -\\frac{${decTex(img.di, 4)}}{${decTex(dO, 4)}} = ${decTex(img.m, 4)} \\\\ h_i &= m\\,h_o = ${cm(img.hi)} \\end{aligned}`, tone: 'ok' },
    ]);
  }

  // ---------------------------------------------------------------- refraction

  function snellMode() {
    const n1 = form.get('n1');
    const n2 = form.get('n2');
    if (!(n1 > 0) || !(n2 > 0)) throw new FieldError('Refractive indices must be positive.');
    const th = form.get('theta') * DEG;
    const r = snell(n1, n2, th);
    const fan = form.get('fan');
    fig.build((s) => drawSnell(s, { n1, n2, th, r, fan }));
    legend(page.figure, [
      { color: 'orange', mark: 'arrow', text: 'the incoming ray, the reflected ray (fainter when less light reflects) and the refracted ray' },
      r.critical !== null && { color: 'red', mark: 'line', text: 'dashed: the critical angle $\\theta_c$' },
      { color: 'muted', mark: 'line', text: 'dashed: the normal' },
      { color: 'ink', mark: 'line', text: 'right: the share reflected, $R$ ($R_s$ and $R_p$ for the two polarisations)' },
      { color: 'orange', mark: 'dot', text: 'your angle $\\theta_1$ on that plot' },
    ]);
    reportSnell({ n1, n2, th, r });
    page.publish({
      mode: 'snell',
      n1,
      n2,
      theta1: th / DEG,
      theta2: r.tir ? null : r.theta2 / DEG,
      tir: r.tir,
      criticalAngle: r.critical === null ? null : r.critical / DEG,
      brewsterAngle: r.brewster / DEG,
      reflectance: r.R,
      transmittance: r.T,
    });
  }

  function drawSnell(s, { n1, n2, th, r, fan }) {
    const ox = 300;
    const oy = 300;
    const len = 255;
    const shade = (n) => Math.max(0.02, Math.min(0.3, 0.05 + 0.12 * (n - 1)));
    s.rect(20, 20, 560, 280, { color: C.ink, width: 0, fill: 'currentColor', opacity: shade(n1) });
    s.rect(20, 300, 560, 280, { color: C.ink, width: 0, fill: 'currentColor', opacity: shade(n2) });
    s.line(20, oy, 580, oy, { color: C.ink, width: 3 });
    s.line(ox, 30, ox, 570, { color: C.muted, width: 2, dash: '8 8' });
    s.tex(`n_1 = ${decTex(n1, 4)}`, { x: 40, y: 55, size: 30, anchor: [0, 0.5] });
    s.tex(`n_2 = ${decTex(n2, 4)}`, { x: 40, y: 545, size: 30, anchor: [0, 0.5] });

    const dirIn = (t) => [Math.sin(t), Math.cos(t)]; // stage direction of travel for incidence t (down-right)
    if (fan) {
      for (let k = 1; k <= 17; k++) {
        const t = k * 5 * DEG;
        const q = snell(n1, n2, t);
        const d = dirIn(t);
        s.line(ox - len * d[0], oy - len * d[1], ox, oy, { color: C.orange, width: 1.5, opacity: 0.35 });
        if (q.tir) s.line(ox, oy, ox + len * d[0], oy - len * d[1], { color: C.orange, width: 1.5, opacity: 0.35 });
        else s.line(ox, oy, ox + len * Math.sin(q.theta2), oy + len * Math.cos(q.theta2), { color: C.orange, width: 1.5, opacity: 0.35 });
      }
    }
    if (r.critical !== null) {
      const c = r.critical;
      s.line(ox - len * Math.sin(c), oy - len * Math.cos(c), ox, oy, { color: C.red, width: 2.5, dash: '10 8' });
      s.tex('\\theta_c', { x: ox - (len + 22) * Math.sin(c), y: oy - (len + 22) * Math.cos(c), size: 28, color: C.red });
    }

    const d = dirIn(th);
    const A = [ox - len * d[0], oy - len * d[1]];
    s.line(A[0], A[1], ox, oy, { color: C.orange, width: 5 });
    head(s, [A[0] + 0.55 * (ox - A[0]), A[1] + 0.55 * (oy - A[1])], d, C.orange);
    const reflOpacity = Math.max(0.18, Math.sqrt(r.R));
    const B = [ox + len * d[0], oy - len * d[1]];
    s.line(ox, oy, B[0], B[1], { color: C.orange, width: r.tir ? 5 : 3.5, opacity: reflOpacity });
    head(s, [ox + 0.55 * (B[0] - ox), oy + 0.55 * (B[1] - oy)], [d[0], -d[1]], C.orange, reflOpacity);
    arc(s, ox, oy, 70, -Math.PI / 2 - th, -Math.PI / 2, C.ink);
    s.tex('\\theta_1', { x: ox + 105 * Math.cos(-Math.PI / 2 - th / 2), y: oy + 105 * Math.sin(-Math.PI / 2 - th / 2), size: 28 });
    if (!r.tir) {
      const t2 = r.theta2;
      const D = [ox + len * Math.sin(t2), oy + len * Math.cos(t2)];
      s.line(ox, oy, D[0], D[1], { color: C.orange, width: 5, opacity: Math.max(0.3, Math.sqrt(r.T)) });
      head(s, [ox + 0.55 * (D[0] - ox), oy + 0.55 * (D[1] - oy)], [Math.sin(t2), Math.cos(t2)], C.orange);
      arc(s, ox, oy, 70, Math.PI / 2 - t2, Math.PI / 2, C.ink);
      s.tex('\\theta_2', { x: ox + 105 * Math.cos(Math.PI / 2 - t2 / 2), y: oy + 105 * Math.sin(Math.PI / 2 - t2 / 2), size: 28 });
    } else {
      s.text('Total internal reflection', { x: ox, y: 430, size: 30, color: C.red });
    }

    // reflectance panel
    const ax = s.axes({ x: 780, y: 320, width: 260, height: 300, range: [0, 90, 0, 1], labels: false, names: ['\\theta_1', 'R'] });
    s.text('Share reflected', { x: 780, y: 96, size: 28, color: C.muted });
    const legend = [['R', C.ink, false, 4], ['R_s', C.muted, '8 6', 2.5], ['R_p', C.purple, false, 2.5]];
    legend.forEach(([name, color, dash, width], i) => {
      const lx0 = 668 + i * 82;
      s.line(lx0, 138, lx0 + 28, 138, { color, dash, width });
      s.tex(name, { x: lx0 + 34, y: 138, size: 28, color, anchor: [0, 0.5] });
    });
    const curve = (g, n = 180) => {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = (90 * i) / n;
        pts.push(ax.toStage([t, g(t * DEG)]));
      }
      return `M ${pts.map((p) => p.join(' ')).join(' L ')}`;
    };
    s.path(curve((t) => snell(n1, n2, Math.min(t, 89.999 * DEG)).Rs), { color: C.muted, width: 2.5, dash: '8 6' });
    s.path(curve((t) => snell(n1, n2, Math.min(t, 89.999 * DEG)).Rp), { color: C.purple, width: 2.5 });
    s.path(curve((t) => snell(n1, n2, Math.min(t, 89.999 * DEG)).R), { color: C.ink, width: 4 });
    for (const t of [0, 45, 90]) {
      const [px, py] = ax.toStage([t, 0]);
      s.tex(String(t), { x: px, y: py + 24, size: 28, color: C.muted });
    }
    const [lx, ly] = ax.toStage([0, 1]);
    s.tex('1', { x: lx - 20, y: ly, size: 28, color: C.muted });
    const [mx] = ax.toStage([th / DEG, 0]);
    const [, my] = ax.toStage([0, r.R]);
    s.line(mx, ax.toStage([0, 0])[1], mx, ax.toStage([0, 1])[1], { color: C.orange, width: 2.5, dash: '6 6' });
    s.dot(mx, my, { r: 7, color: C.orange });
  }

  function reportSnell({ n1, n2, th, r }) {
    const rows = [];
    const s2 = (n1 / n2) * Math.sin(th);
    if (r.tir) {
      rows.push({ label: '\\theta_2', value: '\\text{none}', big: true, tone: 'bad', note: `total internal reflection: $\\theta_1 = ${degTex(th, 3)}$ is past the critical angle $${degTex(r.critical)}$, so no light gets through and all of it reflects` });
    } else {
      const words = n2 > n1 ? `bent toward the normal: light slows down going into the denser medium ($n_2 > n_1$)` : n2 < n1 ? `bent away from the normal: light speeds up going into the less dense medium ($n_2 < n_1$)` : 'not bent at all: the two indices are equal';
      rows.push({ label: '\\theta_2', value: degTex(r.theta2), big: true, note: `the refracted ray is ${words}` });
    }
    if (r.critical !== null) rows.push({ label: '\\theta_c = \\arcsin\\dfrac{n_2}{n_1}', value: degTex(r.critical), note: th > r.critical ? 'the incidence angle is past it' : 'beyond this angle, total internal reflection' });
    else rows.push({ text: 'Light enters a denser (or equal) medium, so there is no critical angle.' });
    rows.push({ label: 'R', value: `${decTex(100 * r.R, 4)}\\%`, note: `of the light reflects; $T = 1 - R = ${decTex(100 * r.T, 4)}\\%$ gets through` });
    rows.push({
      group: 'Polarisation and speed',
      rows: [
        { label: 'R_s,\\ R_p', value: `${decTex(100 * r.Rs, 3)}\\%,\\ ${decTex(100 * r.Rp, 3)}\\%`, note: 'the two polarisations; unpolarised light reflects their average' },
        { label: '\\theta_B = \\arctan\\dfrac{n_2}{n_1}', value: degTex(r.brewster), note: 'Brewster\u2019s angle: reflected light is fully s-polarised' },
        { label: 'v_2 / v_1 = n_1 / n_2', value: decTex(n1 / n2, 4), note: 'speed ratio; the wavelength scales the same way' },
      ],
    });
    results(page.results, rows);

    worked(how, [
      { title: 'Snell\u2019s law', tex: `n_1\\sin\\theta_1 = n_2\\sin\\theta_2` },
      { title: 'Solve for $\\sin\\theta_2$', tex: `\\sin\\theta_2 = \\frac{n_1}{n_2}\\sin\\theta_1 = \\frac{${decTex(n1, 4)}}{${decTex(n2, 4)}}\\sin ${degTex(th, 3)} = ${decTex(s2, 4)}` },
      r.tir
        ? { title: 'No angle has a sine above 1', text: `So there is no refracted ray: total internal reflection. That starts at $\\sin\\theta_c = n_2/n_1$, $\\theta_c = ${degTex(r.critical)}$.`, tone: 'ok' }
        : { title: 'Take the arcsine', tex: `\\theta_2 = \\arcsin ${decTex(s2, 4)} = ${degTex(r.theta2)}`, tone: 'ok' },
    ]);
  }

  // ---------------------------------------------------------------- slits

  function slitMode() {
    const nm = form.get('lambda');
    const N = Math.round(form.get('N'));
    const dmm = 10 ** form.get('logd');
    const amm = 10 ** form.get('loga');
    const L = form.get('L');
    const envelope = form.get('envelope') || N === 1;
    const opts = { lambda: nm * 1e-9, d: dmm * 1e-3, a: amm * 1e-3, N, L, envelope };
    if (N >= 2 && envelope && opts.a > opts.d) {
      fig.build((s) => s.text('Slits overlap: $a > d$', { x: 480, y: 300, size: 32, color: C.muted }));
      throw new FieldError('The slits are wider than their spacing ($a > d$): they would overlap. Make $a$ smaller or $d$ larger.');
    }
    const sw = Math.min(0.97, envelope ? 2.2 * (opts.lambda / opts.a) : N >= 2 ? 3.3 * (opts.lambda / opts.d) : 0.5, N >= 2 ? 30 * (opts.lambda / opts.d) : Infinity);
    const Y = yAt(sw, L);
    const fringes = N >= 2 ? (2 * sw * opts.d) / opts.lambda : 2;
    const n = Math.max(600, Math.min(3000, Math.ceil(fringes * N * 10)));
    const pts = samplePattern(opts, Y, n);
    fig.build((s) => drawSlits(s, { opts, Y, pts, nm }));
    legend(page.figure, [
      { color: 'ink', mark: 'line', text: `the intensity $I/I_0$ on the screen (shaded and on the strip above in the colour of ${nm} nm light)` },
      N >= 2 && envelope && { color: 'muted', mark: 'line', text: 'dashed: the single-slit envelope' },
      N >= 2 && { color: 'blue', mark: 'line', text: 'bright fringes, numbered by their order $m$' },
      (envelope || N === 2) && { color: 'red', mark: 'line', text: N === 1 ? 'dark fringes, $a\\sin\\theta = p\\lambda$' : [envelope && 'long red ticks: zeros of the envelope', N === 2 && 'short red ticks: the dark fringes between the bright ones'].filter(Boolean).join('; ') },
    ]);
    reportSlits({ opts, nm, dmm, amm });
  }

  function drawSlits(s, { opts, Y, pts, nm }) {
    const mm = 1e3;
    const Ymm = Y * mm;
    const ax = s.axes({ x: 480, y: 385, width: 840, height: 330, range: [-Ymm, Ymm, 0, 1.12], labels: false, names: ['y\\ (\\text{mm})', 'I/I_0'] });
    const [sx0, base] = ax.toStage([-Ymm, 0]);
    const [sx1] = ax.toStage([Ymm, 0]);
    const rgb = wavelengthRGB(nm);
    const col = `rgb(${rgb.join(',')})`;

    // the screen as it looks
    const bins = 480;
    const peak = new Float64Array(bins);
    for (const [y, I] of pts) {
      const k = Math.min(bins - 1, Math.max(0, Math.floor(((y + Y) / (2 * Y)) * bins)));
      if (I > peak[k]) peak[k] = I;
    }
    const id = `optics-strip-${++stripId}`;
    const grad = svg('linearGradient', { id, x1: '0', x2: '1', y1: '0', y2: '0' });
    for (let k = 0; k < bins; k++) grad.append(svg('stop', { offset: ((k + 0.5) / bins).toFixed(5), 'stop-color': col, 'stop-opacity': Math.sqrt(peak[k]).toFixed(3) }));
    const sy = 34;
    const sh = 76;
    s.svgMob(
      svg(
        'g',
        {},
        svg('defs', {}, grad),
        svg('rect', { x: sx0, y: sy, width: sx1 - sx0, height: sh, fill: '#0b0b0a', rx: 4 }),
        svg('rect', { x: sx0, y: sy, width: sx1 - sx0, height: sh, fill: `url(#${id})`, rx: 4 }),
      ),
    );

    // intensity curve
    const path = pts.map(([y, I]) => ax.toStage([y * mm, I]));
    const line = `M ${path.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L ')}`;
    s.path(`${line} L ${sx1} ${base} L ${sx0} ${base} Z`, { color: col, width: 0, fill: col, opacity: 0.28 });
    if (opts.N >= 2 && opts.envelope) {
      const env = envelopeIntensity(opts);
      const e = [];
      for (let i = 0; i <= 300; i++) {
        const y = -Y + (2 * Y * i) / 300;
        e.push(ax.toStage([y * mm, env(y)]));
      }
      s.path(`M ${e.map((p) => p.join(' ')).join(' L ')}`, { color: C.muted, width: 2.5, dash: '8 6' });
    }
    s.path(line, { color: C.ink, width: 2.5 });

    // axis ticks
    const step = niceStep(2 * Ymm, 6);
    for (let k = Math.ceil(-Ymm / step); k * step <= Ymm + 1e-9; k++) {
      const [px] = ax.toStage([k * step, 0]);
      s.line(px, base, px, base + 8, { color: C.muted, width: 2 });
      if (k !== 0) s.tex(decTex(k * step, 4), { x: px, y: base + 30, size: 28, color: C.muted });
    }
    const [lx, ly] = ax.toStage([0, 1]);
    s.line(lx - 8, ly, lx, ly, { color: C.muted, width: 2 });
    s.tex('1', { x: lx - 24, y: ly, size: 28, color: C.muted });

    // bright and dark positions, between the strip and the plot
    const tickTop = sy + sh + 6;
    const ms = maxima(opts, Y);
    const label = ms.length <= 13 ? 1 : Math.ceil(ms.length / 13);
    for (const { m, y } of ms) {
      const [px] = ax.toStage([y * mm, 0]);
      s.line(px, tickTop, px, tickTop + 16, { color: C.blue, width: 3 });
      if (m % label === 0) s.tex(String(m), { x: px, y: tickTop + 38, size: 28, color: C.blue });
    }
    const zeros = opts.envelope ? envelopeZeros(opts, Y) : [];
    for (const { y } of zeros) {
      const [px] = ax.toStage([y * mm, 0]);
      s.line(px, tickTop, px, tickTop + 22, { color: C.red, width: 3 });
      s.line(px, ax.toStage([0, 1.12])[1], px, base, { color: C.red, width: 1.5, dash: '4 6', opacity: 0.6 });
    }
    if (opts.N === 2) {
      const iz = interferenceZeros(opts, Y);
      if (iz.length <= 40) {
        for (const { y } of iz) {
          const [px] = ax.toStage([y * mm, 0]);
          s.line(px, tickTop, px, tickTop + 9, { color: C.red, width: 2, opacity: 0.7 });
        }
      }
    }
  }

  function reportSlits({ opts, nm, dmm, amm }) {
    const { lambda, d, a, N, L, envelope } = opts;
    const rows = [];
    const spacing = N >= 2 ? fringeSpacing(lambda, L, d) * 1e3 : null;
    const s1 = lambda / d;
    const first = N >= 2 && s1 < 1 ? Math.asin(s1) : null;
    const mMax = N >= 2 ? Math.floor(d / lambda - 1e-12) : 0;
    const sa = lambda / a;
    const dark = envelope && sa < 1 ? Math.asin(sa) : null;
    const width = dark !== null ? 2 * yAt(sa, L) * 1e3 : null;
    const miss = envelope && N >= 2 ? missingOrders(opts).filter((m) => m <= mMax) : [];
    const colour = `${colourName(nm)} light, $\\lambda = ${nm}$ nm`;
    if (N >= 2) {
      rows.push({ label: '\\Delta y = \\dfrac{\\lambda L}{d}', value: `${decTex(spacing, 4)}\\text{ mm}`, big: true, note: `the bright fringes near the centre are ${decTex(spacing, 3)} mm apart on a screen ${decTex(L, 3)} m away (${colour}, slits $${decTex(dmm, 3)}$ mm apart)` });
      rows.push({ label: '\\sin\\theta_1 = \\dfrac{\\lambda}{d}', value: decTex(s1, 4), note: first !== null ? `first-order bright fringe at $\\theta_1 = ${degTex(first)}$; orders up to $|m| = ${mMax}$ exist` : 'no first order: $\\lambda > d$' });
    } else if (width !== null) {
      rows.push({ label: '\\text{central width}', value: `${decTex(width, 4)}\\text{ mm}`, big: true, note: `the bright central peak on a screen ${decTex(L, 3)} m away, between the first dark fringes at $\\theta = \\pm${degTex(dark)}$ (${colour})` });
    }
    if (miss.length) rows.push({ text: `Missing orders: $m = \\pm ${miss.slice(0, 4).join(', \\pm ')}${miss.length > 4 ? ', \\dots' : ''}$ land on zeros of the envelope.` });
    if (envelope) {
      const env = [{ label: 'a', value: mmFmt(lg(amm)) }];
      if (dark !== null) {
        env.push({ label: 'a \\sin\\theta = \\lambda', value: `\\theta = ${degTex(dark)}`, note: 'first dark fringe of each slit' });
        if (N >= 2) env.push({ label: '\\text{central width}', value: `${decTex(width, 4)}\\text{ mm}`, note: `about $2\\lambda L/a = ${decTex((2 * lambda * L * 1e3) / a, 4)}$ mm` });
        if (N >= 2) env.push({ label: '\\text{fringes in the central peak}', value: String(2 * Math.ceil(d / a - 1e-9) - 1), note: `$d/a = ${decTex(d / a, 4)}$` });
      } else env.push({ text: `The slit is narrower than the wavelength ($a = ${decTex(amm * 1e3, 3)}\\ \\mu\\text{m}$), so its envelope never reaches zero: it spreads light over every angle.` });
      rows.push({ group: 'Single-slit envelope', open: N === 1, rows: env });
    }
    if (N >= 3) {
      rows.push({
        group: 'Grating',
        rows: [
          { label: 'd', value: `${decTex(dmm, 4)}\\text{ mm}`, note: `$${decTex(1 / dmm, 4)}$ lines per mm` },
          { label: '\\Delta\\lambda_{\\min} = \\dfrac{\\lambda}{mN}', value: `${decTex(nm / N, 4)}\\text{ nm}`, note: `in first order with $N = ${N}$ lit slits; a real grating lights thousands` },
        ],
      });
    }
    results(page.results, rows);

    worked(
      how,
      N >= 2
        ? [
            { title: 'Bright fringes: neighbouring slits arrive in step', tex: 'd\\sin\\theta = m\\lambda' },
            { title: 'On the screen, for small angles $\\sin\\theta \\approx \\tan\\theta = y/L$', tex: 'y_m = \\frac{m\\lambda L}{d}' },
            { title: 'Neighbouring orders are one $\\lambda L/d$ apart', tex: `\\Delta y = \\frac{\\lambda L}{d} = \\frac{${nm}\\times 10^{-9}\\,\\text{m} \\times ${decTex(L, 4)}\\,\\text{m}}{${decTex(dmm, 4)}\\times 10^{-3}\\,\\text{m}} = ${decTex(spacing, 4)}\\text{ mm}`, tone: 'ok' },
          ]
        : [
            { title: 'Dark fringes: the two halves of the slit cancel', tex: 'a\\sin\\theta = p\\lambda,\\quad p = \\pm 1, \\pm 2, \\dots' },
            dark !== null
              ? { title: 'The first one, $p = 1$', tex: `\\sin\\theta = \\frac{\\lambda}{a} = ${decTex(sa, 4)}, \\quad \\theta = ${degTex(dark)}`, text: `So the central peak is $${decTex(width, 4)}$ mm wide on the screen.`, tone: 'ok' }
              : { title: '$\\lambda > a$', text: 'No angle satisfies it, so there is no dark fringe at all.' },
          ],
    );

    page.publish({
      mode: 'slits',
      lambda: nm,
      N,
      d: dmm,
      a: envelope ? amm : null,
      L,
      fringeSpacing: spacing,
      firstOrderAngle: first === null ? null : first / DEG,
      mMax,
      firstDarkAngle: dark === null ? null : dark / DEG,
      centralWidth: width,
      missingOrders: miss,
    });
  }

  return () => fig.destroy();
}

let stripId = 0;

const mmFmt = (x) => {
  const v = 10 ** x;
  return v < 0.01 ? `${decTex(v * 1000, 3)}\\ \\mu\\text{m}` : `${decTex(v, 3)}\\text{ mm}`;
};

/** A ray segment a → b in model coordinates, clipped to the box, with an optional arrowhead part way (head: 0–1). */
function seg(s, box, P, a, b, { head: at, ...opts }) {
  const c = clip(a, b, box);
  if (!c) return;
  const [p, q] = c.map(P);
  s.line(p[0], p[1], q[0], q[1], opts);
  if (at !== undefined) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 40) return;
    head(s, [p[0] + at * (q[0] - p[0]), p[1] + at * (q[1] - p[1])], [(q[0] - p[0]) / L, (q[1] - p[1]) / L], opts.color, opts.opacity);
  }
}

/** A filled arrowhead centred at p pointing along the unit direction u (stage coordinates). */
function head(s, p, u, color, opacity = 1) {
  const len = 16;
  const w = 7;
  const tip = [p[0] + (u[0] * len) / 2, p[1] + (u[1] * len) / 2];
  const back = [p[0] - (u[0] * len) / 2, p[1] - (u[1] * len) / 2];
  s.polygon(
    [tip, [back[0] - u[1] * w, back[1] + u[0] * w], [back[0] + u[1] * w, back[1] - u[0] * w]],
    { color, fill: 'currentColor', width: 1, opacity },
  );
}

/** Circular arc from angle a0 to a1 (stage angles, y down) around (cx, cy). */
function arc(s, cx, cy, r, a0, a1, color) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = a0 + ((a1 - a0) * i) / 24;
    pts.push(`${(cx + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`);
  }
  s.path(`M ${pts.join(' L ')}`, { color, width: 2.5 });
}

/** Liang–Barsky: the part of segment a → b inside [x0, x1] × [y0, y1], or null. */
function clip(a, b, [x0, x1, y0, y1]) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) {
      if (t > t1) return null;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return null;
      if (t < t1) t1 = t;
    }
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
}
