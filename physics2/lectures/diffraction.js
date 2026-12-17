import { C } from '../../lectern/src/core/stage.js';
import {
  sinc, singleSlitI, singleSlitDark, centralWidth, gratingI, doubleSlitI, doubleSlitFiniteI, missingOrders, rayleigh,
  brightAngle, toDeg, toRad, gratingSpacing, maxOrder, highestOrder, slitForWidth, gratingLambda, resolvableSeparation, resolvableDistance,
} from '../model/optics.js';
import { intensityPanel } from '../lib/waves.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');
/** Scientific notation as TeX with n significant figures: 3.84 \times 10^{8}. */
const sciTex = (v, n = 3) => {
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = v / 10 ** e;
  return `${m.toFixed(n - 1)}\\times 10^{${e}}`;
};
const NM = 1e-9;
const UM = 1e-6;

// single slit, the shape: x axis v = a sin(theta) / lambda for a reference slit a = 4 lambda
const SS = (v, a = 4) => singleSlitI(Math.asin(v / 4), a, 1);
const SIDE = Math.max(...Array.from({ length: 121 }, (_, i) => SS(1.2 + i * 0.005))); // first side peak / center

// worked example: a = 40 um, 600 nm, screen 1 m
const EX_LAM = 600 * NM;
const EX_A = 40 * UM;
const EX_A2 = 20 * UM;
const EX_SIN = EX_LAM / EX_A;
const EX_TH = toDeg(singleSlitDark(1, EX_A, EX_LAM));
const EX_W = centralWidth(EX_LAM, 1, EX_A) * 1000; // mm
const EX_W2 = centralWidth(EX_LAM, 1, EX_A2) * 1000;
const exI = (a) => (ymm) => singleSlitI(Math.atan(ymm / 1000), a, EX_LAM);

// carried quiz: central width, 500 nm, 0.10 mm slit, 2.0 m
const CW = centralWidth(500 * NM, 2, 0.1e-3) * 1000;
const CW_HALF = centralWidth(500 * NM, 2, 0.05e-3) * 1000;

// grating: 600 lines/mm, green 532 nm, red 650 nm, violet 404 nm
const G_D = gratingSpacing(600);
const G_LAM = 532 * NM;
const G_SIN = G_LAM / G_D;
const G_TH1 = toDeg(brightAngle(1, G_LAM, G_D));
const G_MAX = highestOrder(G_D, G_LAM);
const G_RED = toDeg(brightAngle(1, 650 * NM, G_D));
const G_VIO = toDeg(brightAngle(1, 404 * NM, G_D));
const LAB_LAM = Math.round(gratingLambda(G_D, toRad(22)) / NM);
const grI = (N, lam = 1) => (u) => gratingI(Math.asin(u / 4), N, 4, lam);

// real double slit: a = 20 um, d = 60 um, 600 nm
const E_A = 20 * UM;
const E_D = 60 * UM;
const E_LAM = 600 * NM;
const E_S = 0.075; // plotted sin(theta) range
const E_MISS = missingOrders(E_D, E_A, 20).filter((m) => (m * E_LAM) / E_D < E_S);
const envI = (s) => singleSlitI(Math.asin(s), E_A, E_LAM);
const fullI = (s) => doubleSlitFiniteI(Math.asin(s), E_A, E_D, E_LAM);
const idealI = (s) => doubleSlitI(Math.asin(s), E_LAM, E_D);
const Q_A = 20 * UM;
const Q_D = 60 * UM;
const Q_MISS = missingOrders(Q_D, Q_A, 4);
const R_A = 15 * UM;
const R_MISS = missingOrders(60 * UM, R_A, 9);

// resolution: pupil 3 mm, 550 nm; headlights 1.5 m apart
const EYE = rayleigh(550 * NM, 3e-3);
const HEAD = resolvableDistance(550 * NM, 3e-3, 1.5) / 1000; // km
const blur = (sep) => (u) => sinc(Math.PI * (u + sep / 2)) ** 2 + sinc(Math.PI * (u - sep / 2)) ** 2;

// ---------------------------------------------------------------- figure helpers (stage coordinates)

/** A barrier at x with an opening of height a centered on cy. */
function barrier(s, x, cy, a, { top = 60, bottom = 540, visible = false } = {}) {
  return s.group(
    s.line(x, top, x, cy - a / 2, { color: C.ink, width: 6, visible }),
    s.line(x, cy + a / 2, x, bottom, { color: C.ink, width: 6, visible }),
  );
}

const dOf = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');

/** Wavefronts after an opening [top, bot] at x = bx: flat between the edges, quarter arcs around them, kept above y0 and below y1. */
function frontsPath(bx, top, bot, lam, n, y0 = 70, y1 = 530) {
  let d = '';
  for (let k = 1; k <= n; k++) {
    const r = k * lam;
    const arc = (cy, sg) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const ph = (i / 24) * (Math.PI / 2);
        const y = cy + sg * r * Math.sin(ph);
        if (y < y0 || y > y1) break;
        pts.push([bx + r * Math.cos(ph), y]);
      }
      return pts;
    };
    const up = arc(top, -1).reverse();
    const dn = arc(bot, 1);
    d += ' ' + dOf([...up, ...dn]);
  }
  return d;
}

/** Incoming plane-wave crests left of a barrier at bx. */
function planeWaves(s, x0, bx, lam, { top = 70, bottom = 530 } = {}) {
  let d = '';
  for (let x = x0; x < bx - 4; x += lam) d += `M${x} ${top} L${x} ${bottom} `;
  return s.path(d, { color: C.yellow, width: 3, opacity: 0.6, visible: false });
}

// "why a sin(theta) = lambda is dark": rays across the slit and the phasor chain
const SA = 200;
const SLAM = 60;
const SX = 120;
const STOP = 150;
const NR = 12;
const NPH = 24;
const PL = 14;
const HALF_K = [0, 0.5, 1, 1.5, 2];
const halfI = (k) => singleSlitI(Math.asin((k * SLAM) / SA), SA, SLAM);
const HALF_TEX = HALF_K.map((k) => {
  const v = halfI(k);
  return v > 0.999 ? 'I = I_0' : v < 1e-6 ? 'I = 0' : `I \\approx ${fx(v, v < 0.1 ? 3 : 2)}\\,I_0`;
});
const KTEX = ['0', '\\tfrac12\\lambda', '\\lambda', '\\tfrac32\\lambda', '2\\lambda'];

function chainPts(k) {
  const step = (2 * Math.PI * k) / NPH;
  let ang = -((NPH - 1) * step) / 2;
  let x = 0;
  let y = 0;
  const pts = [[0, 0]];
  for (let i = 0; i < NPH; i++) {
    x += PL * Math.cos(ang);
    y += PL * Math.sin(ang);
    pts.push([x, y]);
    ang += step;
  }
  return pts;
}

function halfFrame(s, i) {
  const k = HALF_K[i];
  const th = Math.asin((k * SLAM) / SA);
  const ux = Math.cos(th);
  const uy = -Math.sin(th);
  const parts = [];
  for (let j = 0; j < NR; j++) {
    const y = STOP + (SA * (j + 0.5)) / NR;
    parts.push(s.arrow(SX + 4, y, SX + 4 + ux * 150, y + uy * 150, { color: j < NR / 2 ? C.teal : C.orange, width: 3, visible: false }));
  }
  if (k > 0) {
    const by = STOP + SA;
    const px = SX + SA * Math.sin(th) * ux;
    const py = by + SA * Math.sin(th) * uy;
    parts.push(s.line(SX, STOP, px, py, { color: C.muted, width: 2, dash: true, visible: false }));
    parts.push(s.line(SX, by, px, py, { color: C.orange, width: 12, opacity: 0.4, visible: false }));
  }
  parts.push(s.tex(`a\\sin\\theta = ${KTEX[i]}`, { x: SX - 40, y: STOP + SA + 110, size: 34, color: C.orange, anchor: [0, 0.5], visible: false }));
  // phasor chain, centered on (690, 190); math y up
  const pts = chainPts(k);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const cx = 690 - (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = 190 + (Math.min(...ys) + Math.max(...ys)) / 2;
  const st = pts.map(([x, y]) => [cx + x, cy - y]);
  parts.push(s.path(dOf(st.slice(0, NPH / 2 + 1)), { color: C.teal, width: 4, visible: false }));
  parts.push(s.path(dOf(st.slice(NPH / 2)), { color: C.orange, width: 4, visible: false }));
  const [ex, ey] = st[NPH];
  if (Math.hypot(ex - st[0][0], ey - st[0][1]) > 6) parts.push(s.arrow(st[0][0], st[0][1], ex, ey, { color: C.yellow, width: 5, visible: false }));
  else parts.push(s.dot(st[0][0], st[0][1], { r: 9, color: C.yellow, visible: false }));
  return s.group(...parts);
}

/** The single-slit intensity panel in units of a sin(theta) / lambda. */
function slitPanel(s, { x = 480, y = 420, width = 700, height = 190, visible = false } = {}) {
  return intensityPanel(s, {
    x, y, width, height, range: [-3.5, 3.5], I: SS, n: 900, visible,
    ticks: [[-2, '-2'], [-1, '-1'], [0, '0'], [1, '1'], [2, '2']],
  });
}

/** The real double-slit panel: ideal fringes (muted), envelope (dashed teal), product (yellow). */
function envPanel(s, visible) {
  const p = intensityPanel(s, {
    x: 480, y: 400, width: 720, height: 200, range: [-E_S, E_S], I: fullI, n: 1400, visible, strip: true,
    ticks: [[-0.05, '-0.05'], [0, '0'], [0.05, '0.05']], name: '\\sin\\theta',
  });
  const ideal = p.ax.graph(idealI, { color: C.muted, width: 2, n: 1400, visible });
  const env = p.ax.graph(envI, { color: C.teal, width: 3, dash: true, n: 600, visible });
  const base = p.ax.toStage([0, 0])[1];
  const miss = E_MISS.flatMap((m) => [-1, 1].map((sg) => {
    const X = p.X((sg * m * E_LAM) / E_D);
    return s.group(
      s.dot(X, base, { r: 9, color: C.red, visible }),
      s.tex(`${sg < 0 ? '-' : ''}${m}`, { x: X, y: base - 160, size: 30, color: C.red, visible }),
    );
  }));
  return { ...p, ideal, env, miss };
}

/** Crystal lattice for X-ray diffraction. */
function lattice(s) {
  const dots = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) dots.push(s.dot(480 + i * 60, 180 + j * 60, { r: 9, color: C.ink, visible: false }));
  return s.group(...dots);
}

// ---------------------------------------------------------------- items

/** Single-slit width from the central band width. */
function slitItem({ lamNm, L, wMm }) {
  const a = slitForWidth(lamNm * NM, L, wMm / 1000);
  if (Math.abs(centralWidth(lamNm * NM, L, a) * 1000 - wMm) > 1e-9) throw new Error('slitItem: width does not check');
  const aUm = a / UM;
  return {
    prompt: `Laser light of wavelength $${lamNm}\\ \\text{nm}$ passes a single slit. On a screen $${L}\\ \\text{m}$ away the central bright band is $${wMm}\\ \\text{mm}$ wide (dark edge to dark edge). How wide is the slit, **in μm**?`,
    answer: { type: 'number', value: aUm, tol: aUm * 0.015 },
    hints: [
      'The central band runs from the first dark fringe on one side ($a\\sin\\theta = -\\lambda$) to the first on the other ($a\\sin\\theta = +\\lambda$).',
      'For small angles its full width is $W = 2\\lambda L/a$; solve for $a$.',
      `$a = 2\\lambda L/W$ with $\\lambda = ${lamNm}\\times 10^{-9}\\ \\text{m}$ and $W = ${fx(wMm / 1000, 3)}\\ \\text{m}$; give the result in μm.`,
    ],
    solution: [
      `Asked: the slit width $a$, given the full width $W = ${wMm}\\ \\text{mm}$ of the central band, dark edge to dark edge (not center to edge).`,
      `Law: the first dark fringes sit where the opening cancels itself in pairs, $a\\sin\\theta = \\pm\\lambda$. At small angles $y_1 = L\\tan\\theta \\approx L\\lambda/a$, so the full band is $W = 2y_1 = 2\\lambda L/a$, and $a = \\dfrac{2\\lambda L}{W}$.`,
      `$a = \\dfrac{2\\,(${lamNm}\\times 10^{-9}\\ \\text{m})(${L}\\ \\text{m})}{${fx(wMm / 1000, 3)}\\ \\text{m}} = ${fx(a * 1e6, 1)}\\times 10^{-6}\\ \\text{m} = ${fx(aUm, 1)}\\ \\mu\\text{m}$.`,
      `Check the small-angle step: $\\sin\\theta_1 = \\lambda/a = ${fx((lamNm * NM) / a, 4)}$, far below 1, so $\\tan\\theta \\approx \\sin\\theta$ is safe.`,
    ],
    data: { lamNm, L, wMm },
  };
}
const SLIT0 = slitItem({ lamNm: 633, L: 2, wMm: 25 });

/** Grating angle of order m. */
function gratingItem({ per, lamNm, m }) {
  const d = gratingSpacing(per);
  const th = brightAngle(m, lamNm * NM, d);
  const deg = toDeg(th);
  if (Math.abs(gratingLambda(d, th, m) / NM - lamNm) > 1e-6) throw new Error('gratingItem: angle does not check');
  const dNm = d / NM;
  return {
    prompt: `A diffraction grating has $${per}$ lines per millimeter. Light of wavelength $${lamNm}\\ \\text{nm}$ falls on it head-on. At what angle from the straight-through direction is the **order $m = ${m}$** bright line, **in degrees**?`,
    answer: { type: 'number', value: deg, tol: Math.max(0.1, deg * 0.01) },
    hints: [
      'First find the line spacing: $d = (1\\ \\text{mm})/(\\text{lines per mm})$.',
      `Bright lines of a grating: $d\\sin\\theta = m\\lambda$ with $m = ${m}$.`,
      `$d = ${fx(dNm, 0)}\\ \\text{nm}$, so $\\sin\\theta = ${m}(${lamNm})/${fx(dNm, 0)}$; take the inverse sine.`,
    ],
    solution: [
      `Asked: the angle of the order-${m} bright line. Neighboring lines of the grating differ in path by $d\\sin\\theta$, and all of them reinforce when that is a whole number of wavelengths: $d\\sin\\theta = m\\lambda$.`,
      `Spacing: $d = \\dfrac{1\\ \\text{mm}}{${per}} = ${fx(d * 1000, 6)}\\ \\text{mm} = ${fx(dNm, 0)}\\ \\text{nm}$.`,
      `Bright lines: $d\\sin\\theta = m\\lambda$, so $\\sin\\theta = \\dfrac{m\\lambda}{d} = \\dfrac{${m}\\,(${lamNm}\\ \\text{nm})}{${fx(dNm, 0)}\\ \\text{nm}} = ${fx(Math.sin(th), 4)}$.`,
      `$\\theta = \\arcsin(${fx(Math.sin(th), 4)}) = ${fx(deg, 1)}^\\circ$. Keep the sine exact: grating angles are usually too large for the small-angle shortcut.`,
      `Check: this order exists because $m\\lambda/d < 1$. Here $d/\\lambda = ${fx(dNm / lamNm, 2)}$, so the highest order that leaves the grating is $m = ${highestOrder(d, lamNm * NM)}$.`,
    ],
    data: { per, lamNm, m },
  };
}
const GRATING0 = gratingItem({ per: 500, lamNm: 589, m: 2 });

/** Rayleigh: smallest separation resolvable at distance L. */
function rayleighItem({ D, lamNm, target, L }) {
  const th = rayleigh(lamNm * NM, D);
  const sep = resolvableSeparation(lamNm * NM, D, L);
  return {
    prompt: `A telescope with a mirror of diameter $D = ${D}\\ \\text{m}$ observes ${target}, $${sciTex(L, 3)}\\ \\text{m}$ away, in light of $${lamNm}\\ \\text{nm}$. Assuming a perfect mirror (and no blurring by the air), what is the smallest separation between two features it can resolve there, **in meters**?`,
    answer: { type: 'number', value: sep, tol: sep * 0.015 },
    hints: [
      'A perfect circular aperture still blurs: the Rayleigh limit is $\\theta_{\\min} = 1.22\\lambda/D$ in radians.',
      'At small angles a separation $s$ seen from distance $L$ subtends $\\theta = s/L$.',
      `$\\theta_{\\min} = ${sciTex(th, 3)}\\ \\text{rad}$; multiply by $L$.`,
    ],
    solution: [
      `Asked: the smallest distance $s$ between two features on ${target} that still show as two, not one blur. The limit is diffraction at the mirror, a circular opening of diameter $D = ${D}\\ \\text{m}$.`,
      'Rayleigh: each point becomes a diffraction disk; two are just resolved when one disk\u2019s center sits on the other\u2019s first dark ring, $\\theta_{\\min} = 1.22\\lambda/D$ (radians; the 1.22 comes from the circular shape).',
      `$\\theta_{\\min} = \\dfrac{1.22\\,(${lamNm}\\times 10^{-9}\\ \\text{m})}{${D}\\ \\text{m}} = ${sciTex(th, 3)}\\ \\text{rad}$.`,
      `The features subtend $s/L$, so $s = L\\,\\theta_{\\min} = (${sciTex(L, 3)}\\ \\text{m})(${sciTex(th, 3)}) = ${sep >= 100 ? fx(sep, 0) : fx(sep, 1)}\\ \\text{m}$.`,
      `Check: $\\theta_{\\min}$ is tiny, so $s \\approx L\\theta$ is exact enough, and a bigger mirror or shorter wavelength would shrink $s$.`,
    ],
    data: { D, lamNm, L },
  };
}
const RAY0 = rayleighItem({ D: 2.4, lamNm: 550, target: 'the Moon', L: 3.84e8 });

// ---------------------------------------------------------------- lab

const gratingLab = {
  id: 'lab-grating',
  kind: 'lab',
  title: 'Lab: a grating as a spectrometer',
  say: 'Now use a grating as a spectrometer, on the optics bench.',
  tool: 'optics',
  prompt: 'The lab\u2019s **optics bench** computes the full pattern of $N$ slits on a screen, with each bright order $m$ marked and its angle from $d\\sin\\theta = m\\lambda$.',
  hide: ['presets', 'notes', 'mode', 'logd', 'loga', 'envelope'],
  example: {
    values: { mode: 'slits', lambda: 532, N: 20, logd: Math.log10(1 / 600), loga: Math.log10(0.0008), L: 1, envelope: true },
    steps: [
      { note: `A grating with $600$ lines per mm, so $d = 1/600$ mm $\\approx ${fx(G_D / UM, 2)}\\ \\mu$m, lit by a green laser, $\\lambda = 532$ nm. $\\sin\\theta_1 = \\lambda/d = ${fx(G_SIN, 3)}$ puts the first order at $\\theta_1 = ${fx(G_TH1, 1)}^\\circ$, and only orders up to $m = ${G_MAX}$ exist, since $\\sin\\theta \\le 1$.` },
      { note: 'Only $N = 2$ slits at the same spacing: the bright fringes sit at the same angles, but they are broad. More slits only sharpen them.', values: { N: 2 } },
      { note: `Back to $20$ slits, with red light ($650$ nm): every order moves out, $\\theta_1 \\approx ${fx(G_RED, 1)}^\\circ$. Each wavelength lands at its own angle.`, values: { N: 20, lambda: 650 } },
    ],
  },
  task: {
    prompt: 'Use the grating as a spectrometer: a lamp seen through it shows a line in **first order at $22.0^\\circ$**. **Find the line\u2019s wavelength** with the $\\lambda$ slider.',
    start: { values: { lambda: 532, N: 20 } },
    check(snap, h) {
      const r = snap.results;
      if (r.error) return r.error;
      if (r.mode !== 'slits') return false;
      if (!h.near(r.d * 1000, 1.66, 1e-2)) return 'Keep the grating at $600$ lines per mm.';
      if (typeof r.firstOrderAngle !== 'number') return false;
      if (Math.abs(r.firstOrderAngle - 22) <= 0.05) return true;
      return `First order at $${r.firstOrderAngle.toFixed(2)}^\\circ$: ${r.firstOrderAngle < 22 ? 'a longer' : 'a shorter'} wavelength would land at $22.0^\\circ$.`;
    },
    hint: `$d\\sin\\theta = m\\lambda$ with $m = 1$: $\\lambda = d\\sin 22^\\circ$, with $d \\approx ${fx(G_D / NM, 0)}$ nm.`,
    solution: { values: { lambda: LAB_LAM }, note: `$\\lambda = d\\sin 22^\\circ \\approx ${fx(G_D / NM, 0)}\\ \\text{nm} \\times ${fx(Math.sin(toRad(22)), 3)} \\approx ${LAB_LAM}$ nm: orange-red light.` },
    success: `**About $${LAB_LAM}$ nm.** Measure the angle, and $d\\sin\\theta = m\\lambda$ gives the wavelength: this is how spectral lines identify the atoms that made them.`,
  },
};

// ---------------------------------------------------------------- lecture

export default {
  id: 'diffraction',
  title: 'Diffraction',
  goals: [
    'Explain diffraction with Huygens\u2019 wavelets: spreading by an angle of about \u03bb over the opening size.',
    'Locate single-slit dark fringes with a sin\u03b8 = m\u03bb and the central band width 2\u03bbL/a.',
    'Tell single-slit darks (width a) from grating brights (spacing d), and use a grating as a spectrometer.',
    'Find missing orders where the interference fringes meet zeros of the single-slit envelope.',
    'Apply the Rayleigh criterion \u03b8 = 1.22\u03bb/D to the resolution of eyes and telescopes.',
  ],
  beats: [
    // ------------------------------------------------ spreading
    {
      id: 'spreading',
      title: 'Waves spread through openings',
      scene(s) {
        const wideIn = planeWaves(s, 70, 230, 30);
        const narrowIn = planeWaves(s, 530, 690, 30);
        const wideBar = barrier(s, 230, 300, 150, { top: 70, bottom: 530 });
        const narrowBar = barrier(s, 690, 300, 26, { top: 70, bottom: 530 });
        const wideOut = s.path(frontsPath(230, 225, 375, 30, 6), { color: C.yellow, width: 3, visible: false });
        const narrowOut = s.path(frontsPath(690, 300, 300, 30, 6), { color: C.yellow, width: 3, visible: false });
        const wideLab = s.tex('a \\gg \\lambda', { x: 230, y: 543, size: 32, visible: false });
        const narrowLab = s.tex('a \\approx \\lambda', { x: 690, y: 543, size: 32, visible: false });
        const wl = [];
        for (let i = 0; i < 6; i++) wl.push(s.circle(234, 232 + i * 27, 16, { color: C.yellow, width: 2, opacity: 0.7, visible: false }));
        wl.push(s.circle(694, 300, 16, { color: C.yellow, width: 2, opacity: 0.7, visible: false }));
        const wavelets = s.group(...wl);
        return { wideIn, narrowIn, wideBar, narrowBar, wideOut, narrowOut, wideLab, narrowLab, wavelets };
      },
      steps: [
        {
          say: 'A wave squeezing through an opening doesn\'t make a sharp-edged beam. It spreads. That spreading is diffraction, and how much it spreads depends on one ratio: the width of the opening, compared to the wavelength.',
          do: async (s, o) => {
            await s.all(o.wideIn.fadeIn(), o.narrowIn.fadeIn(), o.wideBar.fadeIn(), o.narrowBar.fadeIn());
            await s.all(o.wideOut.draw({ duration: 1400 }), o.narrowOut.draw({ duration: 1400 }));
          },
        },
        {
          say: 'Sound, with wavelengths around a meter, bends around doorways. Light, at half a micrometer, mostly casts sharp shadows, until the opening is only a few micrometers wide.',
          do: async (s, o) => {
            await o.narrowLab.write();
            await o.wideLab.write();
          },
        },
        {
          say: 'The tool for thinking about it is Huygens\' principle. Every point of a wavefront acts as a source of little spherical wavelets, and the next wavefront is their envelope.',
          do: (s, o) => o.wavelets.fadeIn(),
        },
        {
          say: 'Through a wide opening, the wavelets add up to a flat front with slightly rounded edges. Through a narrow one, there are only a few wavelets, and the front comes out nearly circular.',
          do: async (s, o) => {
            await o.wideOut.indicate({ color: C.yellow });
            await o.narrowOut.indicate({ color: C.yellow });
          },
        },
      ],
    },
    // ------------------------------------------------ single slit
    {
      id: 'single-slit',
      title: 'One slit, a pattern on the screen',
      scene(s) {
        const p = slitPanel(s);
        const name = s.tex('a\\sin\\theta/\\lambda', { x: 860, y: 549, size: 30, color: C.muted, anchor: [1, 0.5], visible: false });
        const base = p.ax.toStage([0, 0])[1];
        const zeros = s.group(...[-2, -1, 1, 2].map((v) => s.dot(p.X(v), base, { r: 9, color: C.ink, visible: false })));
        return { p, name, zeros };
      },
      steps: [
        {
          say: 'On a far screen, a single slit makes a bright central band, with weaker bands on each side.',
          do: async (s, o) => {
            await o.p.draw();
            await o.name.fadeIn();
          },
        },
        {
          say: 'The dark gaps come from wavelets in different parts of the same opening, cancelling each other.',
          do: (s, o) => s.stagger(o.zeros.mobs.map((d) => () => d.draw()), 250),
        },
      ],
    },
    {
      id: 'halves',
      title: 'Why a sin\u03b8 = \u03bb is dark',
      scene(s) {
        const bar = s.group(
          s.line(SX, 60, SX, STOP, { color: C.ink, width: 6 }),
          s.line(SX, STOP + SA, SX, STOP + SA + 60, { color: C.ink, width: 6 }),
          s.tex('a', { x: SX - 30, y: STOP + SA / 2, size: 34 }),
        );
        const frames = HALF_K.map((_, i) => halfFrame(s, i));
        const ax = s.axes({ x: 690, y: 450, width: 420, height: 120, range: [-2.6, 2.6, 0, 1.15], labels: false, visible: false });
        const curve = ax.graph((v) => halfI(v), { domain: [-2.6, 2.6], color: C.ink, width: 3, n: 400, visible: false });
        const ticks = s.group(...[-2, -1, 0, 1, 2].map((v) => s.tex(String(v), { x: ax.toStage([v, 0])[0], y: 538, size: 30, color: C.muted, visible: false })));
        const [dx, dy] = ax.toStage([0, halfI(0)]);
        const dot = s.dot(dx, dy, { r: 10, color: C.yellow, visible: false });
        const read = s.tex(HALF_TEX[0], { x: 690, y: 340, size: 34, visible: false });
        return { bar, frames, ax, curve, ticks, dot, read };
      },
      steps: HALF_K.map((k, i) => ({
        say: [
          'Straight ahead, every point of the opening is the same distance from the far screen, so all the wavelets arrive in step. Head to tail, their little arrows make a straight line: the central maximum.',
          'Tilt, so the two edges differ by half a wavelength. Neighboring wavelets are slightly out of step, so the chain of arrows curls into a half circle, and the sum is shorter: about forty percent of the center.',
          'Now the edges differ by a whole wavelength. Pair each wavelet in the top half with the one exactly half the opening below it. Every pair differs by half a wavelength, and cancels. The chain closes into a full circle: dark. That\'s the first dark fringe.',
          'At one and a half wavelengths, the chain goes around one and a half times. Two thirds of the opening cancel each other, and one third survives: a weak side maximum, under five percent of the center.',
          'At two wavelengths, split the opening into quarters. They cancel in pairs, and the chain closes twice: dark again. In general, dark where $a\\sin\\theta = m\\lambda${a sine theta equals m lambda}.',
        ][i],
        hold: i === 2 ? 2500 : undefined,
        do: async (s, o) => {
          if (i === 0) {
            await o.frames[0].fadeIn();
            await s.all(o.ax.fadeIn(), o.curve.draw(), o.ticks.fadeIn(), o.dot.draw(), o.read.fadeIn());
            return;
          }
          const [x, y] = o.ax.toStage([k, halfI(k)]);
          await s.all(o.frames[i - 1].fadeOut({ duration: 400 }), o.dot.moveTo(x, y, { duration: 900 }));
          await s.all(o.frames[i].fadeIn(), o.read.swap(HALF_TEX[i]));
        },
      })),
    },
    {
      id: 'dark-rule',
      title: 'Single-slit dark fringes',
      scene(s) {
        const p = slitPanel(s, { visible: true });
        const eq = s.tex('a\\sin\\theta = m\\lambda \\qquad (m = \\pm 1, \\pm 2, \\dots)', { x: 480, y: 70, size: 44, visible: false });
        const dark = s.tex('\\text{dark}', { x: 480, y: 130, size: 36, color: C.yellow, visible: false });
        const top = p.ax.toStage([0, 1.1])[1];
        const central = s.brace(p.X(-1), top, p.X(1), top, { side: 'above', label: '2\\lambda/a', size: 32, visible: false });
        const side = s.brace(p.X(1), top + 120, p.X(2), top + 120, { side: 'above', label: '\\lambda/a', size: 32, visible: false });
        const halve = s.tex('a \\to a/2', { x: 800, y: 200, size: 36, color: C.yellow, visible: false });
        return { p, eq, dark, central, side, halve };
      },
      steps: [
        {
          say: 'So for a single slit, $a\\sin\\theta = m\\lambda${a sine theta equals m lambda} gives the dark fringes, where $a${a} is the slit width, and $m${m} is plus or minus one, two, and so on.',
          do: async (s, o) => {
            await o.eq.write();
            await o.dark.fadeIn();
          },
        },
        {
          say: 'The central bright band runs from minus one to plus one, so it\'s twice as wide as the side bands.',
          do: async (s, o) => {
            await o.central.fadeIn();
            await o.side.fadeIn();
          },
        },
        {
          say: 'And a narrower slit gives a wider pattern: halve $a${a}, and every angle roughly doubles.',
          do: async (s, o) => {
            await s.all(o.central.fadeOut(), o.side.fadeOut(), o.halve.write());
            await o.p.setI((v) => SS(v, 2), { duration: 1400 });
          },
        },
      ],
    },
    {
      id: 'intensity',
      title: 'How bright, and how wide',
      scene(s) {
        const p = intensityPanel(s, { x: 330, y: 420, width: 540, height: 180, range: [-3.5, 3.5], I: SS, n: 900, ticks: [[-1, '-1'], [0, '0'], [1, '1']] });
        const eq = s.tex('I = I_0\\left(\\frac{\\sin\\beta}{\\beta}\\right)^{2},\\quad \\beta = \\frac{\\pi a\\sin\\theta}{\\lambda}', { x: 480, y: 95, size: 34, visible: false });
        const sideBox = s.surround({ x: p.X(1.05), y: p.ax.toStage([0, 0.2])[1], w: p.X(2) - p.X(1.05), h: p.ax.toStage([0, 0])[1] - p.ax.toStage([0, 0.2])[1] }, { color: C.yellow, visible: false });
        const side = s.tex(`I_1 \\approx ${fx(SIDE, 3)}\\,I_0`, { x: 760, y: 220, size: 34, visible: false });
        const y1 = s.tex('y_1 = L\\tan\\theta_1 \\approx \\frac{\\lambda L}{a}', { x: 760, y: 320, size: 34, visible: false });
        const W = s.tex('W = \\frac{2\\lambda L}{a}', { x: 760, y: 420, size: 40, color: C.green, visible: false });
        return { p, eq, sideBox, side, y1, W };
      },
      steps: [
        {
          say: 'Between the dark fringes, the intensity is a tall central peak, with side peaks that fall off fast; the first is under five percent of the center.',
          do: async (s, o) => {
            await o.eq.write();
            await s.all(o.sideBox.fadeIn(), o.side.fadeIn());
          },
        },
        {
          say: 'The first dark fringe lands a distance $y_1 \\approx \\lambda L/a${y one, about lambda L over a} from the center of a screen, so the bright band reaches that far on both sides.',
          do: async (s, o) => {
            await o.sideBox.fadeOut();
            await o.y1.write();
          },
        },
        {
          say: 'On a screen at distance L, the central band is $\\frac{2\\lambda L}{a}${two lambda L over a} wide.',
          do: async (s, o) => {
            await o.W.write();
            await o.W.indicate({ color: C.green });
          },
        },
      ],
    },
    {
      id: 'single-example',
      title: 'Worked example: a 40 \u03bcm slit',
      scene(s) {
        const p = intensityPanel(s, {
          x: 480, y: 440, width: 600, height: 150, range: [-50, 50], I: exI(EX_A), n: 900, visible: false,
          ticks: [[-40, '-40'], [-20, '-20'], [0, '0'], [20, '20'], [40, '40']], name: 'y\\ (\\text{mm})', stripGap: 20, stripH: 34,
        });
        const t = (tex, y, color = C.ink) => s.tex(tex, { x: 480, y, size: 30, color, visible: false });
        const given = t('a = 40\\ \\mu\\text{m},\\quad \\lambda = 600\\ \\text{nm},\\quad L = 1\\ \\text{m}', 55, C.muted);
        const l1 = t(`\\sin\\theta_1 = \\frac{\\lambda}{a} = \\frac{600\\times 10^{-9}}{40\\times 10^{-6}} = ${fx(EX_SIN, 3)} \\;\\Rightarrow\\; \\theta_1 = ${fx(EX_TH, 2)}^\\circ`, 128);
        const l2 = t(`W = \\frac{2\\lambda L}{a} = \\frac{2(600\\times 10^{-9})(1)}{40\\times 10^{-6}}\\ \\text{m} = ${fx(EX_W, 0)}\\ \\text{mm}`, 215, C.green);
        const l3 = t(`a = 20\\ \\mu\\text{m}: \\quad W = ${fx(EX_W2, 0)}\\ \\text{mm}`, 285, C.yellow);
        return { p, given, l1, l2, l3 };
      },
      steps: [
        {
          say: 'Put in numbers: a slit $40\\ \\mu\\text{m}${forty micrometers} wide, light of $600\\ \\text{nm}${six hundred nanometers}, and a screen one meter away.',
          do: async (s, o) => {
            await o.given.fadeIn();
            await o.p.draw();
          },
        },
        {
          say: 'With a forty micrometer slit and six hundred nanometer light, the first dark fringe is less than a degree off center, and the central band on a screen a meter away is three centimeters wide.',
          hold: 3000,
          do: async (s, o) => {
            await o.l1.write();
            await o.l2.write();
          },
        },
        {
          say: 'Narrow the slit, and watch the pattern spread.',
          do: async (s, o) => {
            await o.p.setI(exI(EX_A2), { duration: 1400 });
            await o.l3.fadeIn();
          },
        },
      ],
    },
    {
      id: 'same-formula',
      title: 'Same formula, opposite meaning',
      scene(s) {
        const L = 250;
        const R = 710;
        const eqL = s.tex('\\part{a}{a}\\sin\\theta = m\\lambda', { x: L, y: 110, size: 44, visible: false });
        const eqR = s.tex('\\part{d}{d}\\sin\\theta = m\\lambda', { x: R, y: 110, size: 44, visible: false });
        const left = s.group(
          s.tex('\\text{one slit, } a = \\text{width}', { x: L, y: 190, size: 32, color: C.muted, visible: false }),
          s.line(L - 60, 250, L - 60, 300, { color: C.ink, width: 6, visible: false }),
          s.line(L - 60, 380, L - 60, 430, { color: C.ink, width: 6, visible: false }),
          s.brace(L - 72, 380, L - 72, 300, { side: 'left', label: 'a', size: 32, visible: false }),
          s.tex('\\Rightarrow \\text{ dark}', { x: L, y: 500, size: 40, color: C.yellow, visible: false }),
        );
        const right = s.group(
          s.tex('\\text{many slits, } d = \\text{spacing}', { x: R, y: 190, size: 32, color: C.muted, visible: false }),
          ...[250, 315, 380].map((y) => s.line(R - 60, y, R - 60, y + 40, { color: C.ink, width: 6, visible: false })),
          s.brace(R - 72, 355, R - 72, 300, { side: 'left', label: 'd', size: 32, visible: false }),
          s.tex('\\Rightarrow \\text{ bright}', { x: R, y: 500, size: 40, color: C.yellow, visible: false }),
        );
        return { eqL, eqR, left, right };
      },
      steps: [
        {
          say: 'Here\'s the trap: the same formula, with opposite meaning.',
          do: (s, o) => s.all(o.eqL.write(), o.eqR.write()),
        },
        {
          say: 'For a single slit, $a\\sin\\theta = m\\lambda${a sine theta equals m lambda}, with $a${a} the slit width, gives dark fringes.',
          do: (s, o) => o.left.fadeIn(),
        },
        {
          say: 'For a double slit or grating, $d\\sin\\theta = m\\lambda${d sine theta equals m lambda}, with $d${d} the slit separation, gives bright fringes.',
          do: (s, o) => o.right.fadeIn(),
        },
        {
          say: 'Before using either, ask: is this one opening cancelling itself, or separate openings reinforcing each other?',
          do: (s, o) => s.all(s.ring([o.eqL, 'a']), s.ring([o.eqR, 'd'])),
        },
      ],
    },
    {
      id: 'trap',
      kind: 'try',
      title: 'Dark or bright?',
      say: 'Check the trap first.',
      prompt: 'For a **single** slit of width $a$, the angles where $a\\sin\\theta = m\\lambda$ ($m = 1, 2, \\dots$) are\u2026',
      answer: { type: 'choice', value: 'dark' },
      choices: [
        { id: 'bright', label: 'bright fringes, just like $d\\sin\\theta = m\\lambda$ for a double slit', why: 'That mixes up the letters: $d$ (separation of two openings) gives brights; $a$ (width of one opening) gives darks.' },
        { id: 'dark', label: 'dark fringes', why: 'Right: at $a\\sin\\theta = m\\lambda$ the opening splits into $2m$ strips that cancel in pairs.' },
        { id: 'shadow', label: 'the edges of the slit\u2019s geometric shadow', why: 'Geometric shadows ignore the wavelength; these angles depend on $\\lambda/a$, a wave effect.' },
        { id: 'alternate', label: 'bright for even $m$ and dark for odd $m$', why: 'Every whole $m$ splits the opening into pairs of strips that cancel, so every one is dark; the side maxima sit roughly halfway between.' },
      ],
      hint: 'Is this one opening cancelling itself, or two openings reinforcing?',
      solution: [
        'Same-looking formula, opposite meaning. For one slit, $a\\sin\\theta = m\\lambda$ means the opening splits into $2m$ strips that cancel in pairs: **dark**.',
        'For two slits, $d\\sin\\theta = m\\lambda$ means the two waves are a whole number of wavelengths apart: **bright**.',
        'Check which letter it is: $a$ (width) is single-slit, $d$ (separation) is double-slit or grating.',
      ],
    },
    {
      id: 'narrower',
      kind: 'try',
      title: 'A narrower slit',
      say: 'What happens when the slit gets narrower?',
      prompt: 'You make the slit **narrower**. The diffraction pattern on the screen\u2026',
      answer: { type: 'choice', value: 'wider' },
      choices: [
        { id: 'shrinks', label: 'shrinks, because less light gets through', why: 'Less light makes it dimmer, not smaller: the angles are set by $\\sin\\theta = \\lambda/a$, which grows as $a$ shrinks.' },
        { id: 'wider', label: 'spreads out wider', why: 'Right: the first dark fringe is at $\\sin\\theta = \\lambda/a$, so smaller $a$ means a bigger angle.' },
        { id: 'same', label: 'stays the same width but gets dimmer', why: 'It does get dimmer, but the width changes too: $W = 2\\lambda L/a$ depends on $a$.' },
        { id: 'image', label: 'turns into a sharp image of the slit', why: 'That is ray optics, valid only when $a \\gg \\lambda$. Narrowing pushes the other way, toward a wave that spreads.' },
      ],
      hint: 'Where is the first dark fringe, in terms of $a$?',
      solution: [
        'The first dark fringe is at $\\sin\\theta = \\lambda/a$: smaller $a$ means a bigger angle, so the pattern **spreads** (it also gets dimmer, since less light gets through).',
        'Squeezing a wave makes it spread more: the same reason a wide telescope mirror gives sharper images.',
      ],
    },
    {
      id: 'central-width',
      kind: 'try',
      title: 'Width of the central band',
      say: 'Now put numbers into the central band width.',
      prompt: 'Light of $500\\ \\text{nm}$ passes a slit $0.10\\ \\text{mm}$ wide onto a screen $2.0\\ \\text{m}$ away. How wide is the central bright band, **in mm**?',
      answer: { type: 'number', value: CW, tol: 0.2 },
      hint: 'The band runs from the first dark fringe on one side to the first on the other.',
      solution: [
        'Asked: the full width of the central bright band, from the first dark fringe on one side to the first on the other. In meters: $\\lambda = 500\\times 10^{-9}$, $a = 0.10\\times 10^{-3}$, $L = 2.0$.',
        'The first dark fringes are where the slit cancels itself in pairs: $a\\sin\\theta = \\pm\\lambda$. The angle is small ($\\lambda/a = 0.005$), so $y = L\\tan\\theta \\approx L\\sin\\theta = \\pm\\lambda L/a$.',
        `$y_1 = \\dfrac{(500\\times 10^{-9}\\ \\text{m})(2.0\\ \\text{m})}{0.10\\times 10^{-3}\\ \\text{m}} = ${fx(CW / 2000, 3)}\\ \\text{m} = ${fx(CW / 2, 0)}\\ \\text{mm}$ on each side.`,
        `The central band spans both: $W = 2y_1 = 2\\lambda L/a = ${fx(CW, 0)}\\ \\text{mm}$.`,
        'Check: forgetting the factor of 2 (half-width instead of full width) is the common slip; the central band is twice as wide as each side band.',
      ],
    },
    {
      id: 'halve-width',
      kind: 'try',
      title: 'Halve the slit',
      say: 'Same setup, half the slit.',
      prompt: `In the last setup the central band was $${fx(CW, 0)}\\ \\text{mm}$ wide. The slit is replaced by one $0.05\\ \\text{mm}$ wide, everything else the same. The central band is now\u2026`,
      answer: { type: 'choice', value: 'w40' },
      choices: [
        { id: 'w10', label: `$${fx(CW / 2, 0)}\\ \\text{mm}$`, why: 'That treats the slit like a window whose image shrinks with it. Diffraction runs the other way: $W \\propto 1/a$.' },
        { id: 'w20', label: `$${fx(CW, 0)}\\ \\text{mm}$`, why: 'The width depends on $a$: $W = 2\\lambda L/a$.' },
        { id: 'w40', label: `$${fx(CW_HALF, 0)}\\ \\text{mm}$`, why: `Right: $W = 2\\lambda L/a$, so halving $a$ doubles $W$ to $${fx(CW_HALF, 0)}\\ \\text{mm}$.` },
        { id: 'w80', label: `$${fx(2 * CW_HALF, 0)}\\ \\text{mm}$`, why: 'That is $1/a^2$. The width is inversely proportional to $a$, not to its square (the brightness falls faster).' },
      ],
      hint: 'How does $W = 2\\lambda L/a$ scale with $a$?',
      solution: [
        '$W = 2\\lambda L/a$, with $\\lambda$ and $L$ unchanged, is inversely proportional to the slit width. Why: the first dark fringe needs a path difference of $\\lambda$ across the opening, and a narrower opening needs a bigger angle to build it up.',
        `Halving $a$ doubles every small angle, so $W$ goes from $${fx(CW, 0)}$ to $${fx(CW_HALF, 0)}\\ \\text{mm}$. (It also gets dimmer: less light gets through.)`,
      ],
    },
    {
      id: 'slit-workout',
      kind: 'workout',
      title: 'How wide is the slit?',
      say: 'Work backwards from the pattern to the slit width.',
      ...SLIT0,
      rubric: [
        'Used the full width $W = 2\\lambda L/a$ (both first dark fringes), not the half-width.',
        'Converted nm, mm and m consistently before dividing.',
        'Gave the slit width in micrometers.',
      ],
      generate(rand) {
        for (;;) {
          const d = { lamNm: rand.int(9, 14) * 50, L: rand.pick([1, 1.5, 2, 2.5, 3]), wMm: rand.int(2, 12) * 5 };
          const a = slitForWidth(d.lamNm * NM, d.L, d.wMm / 1000);
          if (a > 20 * d.lamNm * NM && a < 500 * UM) return slitItem(d);
        }
      },
    },
    {
      id: 'slit-derivation',
      kind: 'workout',
      title: 'Derive the central band width',
      say: 'Now derive the central band width yourself.',
      prompt: 'A slit of width $a$ is lit by light of wavelength $\\lambda$. Using the pairing argument (split the opening into halves), show that the first dark fringe is at $a\\sin\\theta = \\lambda$, then show that on a screen a distance $L$ away the central bright band is $W = 2\\lambda L/a$ wide when the angles are small.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Pair each point of the top half with the point $a/2$ below it. What is their path difference toward angle $\\theta$?',
        'Each pair cancels when that path difference is $\\lambda/2$. Then place the dark fringe on the screen with $y = L\\tan\\theta$.',
        'For small angles, $\\tan\\theta \\approx \\sin\\theta \\approx \\theta$; the band runs from $-y_1$ to $+y_1$.',
      ],
      solution: [
        'Toward angle $\\theta$, two points a distance $a/2$ apart differ in path by $\\tfrac{a}{2}\\sin\\theta$.',
        'Pair every point of the top half with the point $a/2$ below it. If $\\tfrac{a}{2}\\sin\\theta = \\tfrac{\\lambda}{2}$, every pair is half a wavelength apart and cancels, so the whole opening gives zero: dark at $a\\sin\\theta = \\lambda$.',
        'On the screen the first dark fringe is at $y_1 = L\\tan\\theta_1 \\approx L\\sin\\theta_1 = \\lambda L/a$, and by symmetry another at $-y_1$.',
        'The central band runs between them: $W = 2y_1 = \\dfrac{2\\lambda L}{a}$.',
      ],
      rubric: [
        'Path difference $\\tfrac{a}{2}\\sin\\theta$ between paired points.',
        'Set it equal to $\\lambda/2$ for cancellation and concluded $a\\sin\\theta = \\lambda$.',
        'Used $\\tan\\theta \\approx \\sin\\theta$ for small angles to get $y_1 = \\lambda L/a$.',
        'Doubled the half-width: $W = 2\\lambda L/a$.',
      ],
    },
    // ------------------------------------------------ gratings
    {
      id: 'gratings',
      title: 'Many slits: gratings',
      scene(s) {
        const p = intensityPanel(s, {
          x: 480, y: 400, width: 760, height: 200, range: [-3.4, 3.4], I: grI(2), n: 1600, visible: false,
          ticks: [[-2, '-2'], [-1, '-1'], [0, '0'], [1, '1'], [2, '2']],
        });
        const name = s.tex('d\\sin\\theta/\\lambda', { x: 860, y: 552, size: 30, color: C.muted, anchor: [1, 0.5], visible: false });
        const n = s.tex('N = 2', { x: 120, y: 60, size: 38, visible: false });
        const eq = s.tex('d\\sin\\theta = m\\lambda \\;\\Rightarrow\\; \\text{bright}', { x: 560, y: 60, size: 38, visible: false });
        const width = s.tex('\\text{peak width} \\propto 1/N', { x: 560, y: 120, size: 34, color: C.green, visible: false });
        const other = p.ax.graph(grI(20, 0.75), { color: C.teal, width: 3, n: 1600, visible: false });
        const otherLab = s.tex('\\text{shorter } \\lambda', { x: 120, y: 120, size: 32, color: C.teal, visible: false });
        return { p, name, n, eq, width, other, otherLab };
      },
      steps: [
        {
          say: 'Now add more slits, at the same spacing $d${d}.',
          do: async (s, o) => {
            await s.all(o.p.draw(), o.name.fadeIn(), o.n.fadeIn());
          },
        },
        {
          say: 'The bright fringes stay exactly where $d\\sin\\theta = m\\lambda${d sine theta equals m lambda} puts them. But everywhere else, the many waves mostly cancel.',
          do: async (s, o) => {
            await o.eq.write();
            await s.all(o.n.swap('N = 5'), o.p.setI(grI(5), { duration: 1400 }));
          },
        },
        {
          say: 'So the peaks get sharper, and the spaces between them get darker.',
          do: (s, o) => s.all(o.n.swap('N = 20'), o.p.setI(grI(20), { duration: 1400 })),
        },
        {
          say: 'Compare two, five, and twenty slits. The peaks stay put; only their width changes, shrinking as one over the number of slits.',
          do: (s, o) => o.width.write(),
        },
        {
          say: 'A diffraction grating has thousands of slits per centimeter, making razor-thin lines at well-separated angles. Each wavelength lands at its own angle, which is how a spectrometer measures wavelengths.',
          do: async (s, o) => {
            await o.other.draw({ duration: 1400 });
            await o.otherLab.fadeIn();
          },
        },
      ],
    },
    {
      id: 'grating-example',
      title: 'Worked example: a 600 line/mm grating',
      scene(s) {
        const t = (tex, y, color = C.ink, size = 36) => s.tex(tex, { x: 480, y, size, color, visible: false });
        const given = t('600\\ \\text{lines/mm},\\quad \\lambda = 532\\ \\text{nm}', 60, C.muted);
        const l1 = t(`d = \\frac{1\\ \\text{mm}}{600} = ${fx(G_D / UM, 2)}\\ \\mu\\text{m} = ${fx(G_D / NM, 0)}\\ \\text{nm}`, 140);
        const l2 = t(`\\sin\\theta_1 = \\frac{\\lambda}{d} = \\frac{532}{${fx(G_D / NM, 0)}} = ${fx(G_SIN, 3)} \\;\\Rightarrow\\; \\theta_1 = ${fx(G_TH1, 1)}^\\circ`, 230);
        const l3 = t(`\\sin\\theta \\le 1:\\quad m \\le \\frac{d}{\\lambda} = ${fx(G_D / G_LAM, 2)} \\;\\Rightarrow\\; m_{\\max} = ${G_MAX}`, 320, C.green);
        const l4 = t(`\\lambda = 650\\ \\text{nm}: \\quad \\theta_1 = ${fx(G_RED, 1)}^\\circ`, 410, C.yellow);
        return { given, l1, l2, l3, l4 };
      },
      steps: [
        {
          say: 'A real grating: $600${six hundred} lines per millimeter, lit by a green laser at $532\\ \\text{nm}${five hundred thirty-two nanometers}. The spacing is $d = 1/600\\ \\text{mm}${one six-hundredth of a millimeter}, about $1.67\\ \\mu\\text{m}${one point six seven micrometers}.',
          do: async (s, o) => {
            await o.given.fadeIn();
            await o.l1.write();
          },
        },
        {
          say: 'First order: $\\sin\\theta_1 = \\lambda/d${sine theta one equals lambda over d} is about $0.32${zero point three two}, so the line sits at $18.6^\\circ${eighteen point six degrees}.',
          do: (s, o) => o.l2.write(),
        },
        {
          say: 'A sine can\'t exceed one, so $m \\le d/\\lambda${m is at most d over lambda}, about $3.1${three point one}: only orders up to three exist.',
          do: (s, o) => o.l3.write(),
        },
        {
          say: 'Red light at $650\\ \\text{nm}${six hundred fifty nanometers} lands farther out, at about $23^\\circ${twenty-three degrees}.',
          do: (s, o) => o.l4.fadeIn(),
        },
      ],
    },
    gratingLab,
    {
      id: 'color-order',
      kind: 'try',
      title: 'Which color bends most?',
      say: 'Which color does a grating send out farthest?',
      prompt: 'White light falls on a $600$ line/mm grating. Rank the first-order angles of violet ($404\\ \\text{nm}$), green ($532\\ \\text{nm}$) and red ($650\\ \\text{nm}$) light, **largest first**.',
      answer: { type: 'choice', value: 'rgv' },
      choices: [
        { id: 'rgv', label: 'red, green, violet', why: `Right: $\\sin\\theta_1 = \\lambda/d$ grows with $\\lambda$: red ${fx(G_RED, 1)}°, green ${fx(G_TH1, 1)}°, violet ${fx(G_VIO, 1)}°.` },
        { id: 'vgr', label: 'violet, green, red', why: 'That is a prism, where violet bends most because glass has a higher index for it. A grating spreads longer wavelengths farther.' },
        { id: 'same', label: 'all the same angle', why: 'The angle depends on the wavelength: that is what makes a grating a spectrometer.' },
        { id: 'grv', label: 'green, red, violet', why: 'The angle grows steadily with $\\lambda$; green is in the middle of the three.' },
      ],
      hint: 'In $d\\sin\\theta = \\lambda$, which side grows with the wavelength?',
      solution: [
        'First order of a grating: neighboring slits differ in path by exactly one wavelength, $d\\sin\\theta_1 = \\lambda$. A longer wavelength needs a bigger path difference, so a bigger angle.',
        `$d = 1/600\\ \\text{mm} = ${fx(G_D / NM, 0)}\\ \\text{nm}$, and $\\sin\\theta_1 = \\lambda/d$.`,
        `Violet: $\\theta_1 = ${fx(G_VIO, 1)}^\\circ$; green: $${fx(G_TH1, 1)}^\\circ$; red: $${fx(G_RED, 1)}^\\circ$. Longer wavelength, bigger angle.`,
        'A prism orders the colors the other way (violet bends most), which is how you can tell the two spectra apart.',
      ],
    },
    {
      id: 'grating-workout',
      kind: 'workout',
      title: 'Grating angle',
      say: 'Find a grating angle, every line.',
      ...GRATING0,
      rubric: [
        'Found $d$ from the lines per millimeter, in the same unit as $\\lambda$.',
        'Used $d\\sin\\theta = m\\lambda$ with the given order.',
        'Took the arcsine and gave the angle in degrees.',
      ],
      generate(rand) {
        for (;;) {
          const per = rand.pick([300, 400, 500, 600, 800]);
          const lamNm = rand.int(40, 70) * 10;
          const d = gratingSpacing(per);
          const m = rand.int(1, Math.max(1, maxOrder(d, lamNm * NM)));
          if ((m * lamNm * NM) / d <= 0.95) return gratingItem({ per, lamNm, m });
        }
      },
    },
    {
      id: 'grating-blanks',
      kind: 'blanks',
      title: 'The grating, line by line',
      say: 'Fill in the grating numbers from the example.',
      prompt: 'A grating with $600$ lines per mm is lit with $532\\ \\text{nm}$ light. Fill in each step (round as shown).',
      lines: [
        [{ tex: 'd = \\blank{d}\\ \\text{nm}', blanks: { d: { answer: { type: 'number', value: G_D / NM, tol: 2 }, hint: '$1\\ \\text{mm} = 10^6\\ \\text{nm}$; divide by 600.' } } }],
        [{ tex: '\\sin\\theta_1 = \\lambda/d = \\blank{s}', blanks: { s: { answer: { type: 'number', value: G_SIN, tol: 0.003 }, hint: 'Both lengths in nm; the ratio has no unit.' } } }],
        [{ tex: '\\theta_1 = \\blank{t}^\\circ', blanks: { t: { answer: { type: 'number', value: G_TH1, tol: 0.2 }, hint: 'Take the inverse sine, calculator in degrees.' } } }],
        [{ tex: 'm_{\\max} = \\blank{m}', blanks: { m: { answer: { type: 'number', value: G_MAX }, hint: 'The largest whole $m$ with $m\\lambda/d < 1$: $\\sin\\theta$ cannot exceed 1.' } } }],
      ],
      solution: [
        'The bright lines of a grating sit where neighboring slits differ by whole wavelengths: $d\\sin\\theta = m\\lambda$, with $d$ the spacing between lines.',
        `$d = \\dfrac{1\\ \\text{mm}}{600} = \\dfrac{10^6\\ \\text{nm}}{600} = ${fx(G_D / NM, 0)}\\ \\text{nm}$.`,
        `First order: $\\sin\\theta_1 = \\dfrac{\\lambda}{d} = \\dfrac{532\\ \\text{nm}}{${fx(G_D / NM, 0)}\\ \\text{nm}} = ${fx(G_SIN, 3)}$, so $\\theta_1 = \\sin^{-1}(${fx(G_SIN, 3)}) = ${fx(G_TH1, 1)}^\\circ$.`,
        `Highest order: $\\sin\\theta = m\\lambda/d < 1$ needs $m < d/\\lambda = ${fx(G_D / G_LAM, 2)}$, so $m_{\\max} = ${G_MAX}$.`,
        `Check: the third order sits at $\\sin\\theta_3 = ${fx(3 * G_SIN, 3)}$, about $${fx(toDeg(Math.asin(3 * G_SIN)), 0)}^\\circ$, close to grazing, as expected for the last order.`,
      ],
    },
    // ------------------------------------------------ envelope and missing orders
    {
      id: 'envelope',
      title: 'Fringes inside an envelope',
      scene(s) {
        const p = envPanel(s, false);
        const eq = s.tex('I = I_{\\text{double}} \\times I_{\\text{single}}', { x: 480, y: 70, size: 40, visible: false });
        return { p, eq };
      },
      steps: [
        {
          say: 'Real slits have a width, as well as a separation, so both effects happen at once.',
          do: async (s, o) => {
            await s.all(o.p.ax.fadeIn(), ...o.p.ticks.map((t) => t.fadeIn()), o.p.name.fadeIn());
            await o.p.ideal.draw({ duration: 1400 });
          },
        },
        {
          say: 'Each slit by itself spreads light into a single-slit pattern, and then the slits\' waves interfere.',
          do: (s, o) => o.p.env.draw({ duration: 1400 }),
        },
        {
          say: 'The result is the double-slit fringes, multiplied by the single-slit envelope.',
          do: async (s, o) => {
            await o.eq.write();
            await s.all(o.p.graph.draw({ duration: 1400 }), o.p.strip.fadeIn({ shift: [0, 0] }), o.p.ideal.fadeOut());
          },
        },
        {
          say: 'Where an interference maximum falls on a zero of the envelope, it vanishes: a missing order.',
          do: (s, o) => s.stagger(o.p.miss.map((m) => () => m.fadeIn()), 250),
        },
      ],
    },
    {
      id: 'missing-orders',
      title: 'Missing orders',
      scene(s) {
        const p = envPanel(s, true);
        p.ideal.hide();
        const eq = s.tex('I = I_{\\text{double}} \\times I_{\\text{single}}', { x: 480, y: 70, size: 40 });
        const nums = s.tex('a = 20\\ \\mu\\text{m},\\quad d = 60\\ \\mu\\text{m} = 3a', { x: 480, y: 70, size: 38, visible: false });
        const rule = s.tex('d\\sin\\theta = m\\lambda,\\;\\; a\\sin\\theta = k\\lambda \\;\\Rightarrow\\; m = k\\,\\frac{d}{a}', { x: 480, y: 140, size: 36, color: C.green, visible: false });
        return { p, eq, nums, rule };
      },
      steps: [
        {
          say: 'Here the slits are twenty micrometers wide and sixty apart, so the separation is three times the width.',
          do: async (s, o) => {
            await o.eq.fadeOut();
            await o.nums.write();
          },
        },
        {
          say: 'That makes orders three and six land on zeros of the envelope, and disappear.',
          do: (s, o) => s.all(...o.p.miss.map((m) => m.indicate({ color: C.red }))),
        },
        {
          say: 'In general, order $m${m} goes missing when $m = k\\,d/a${m equals k times d over a}: the bright condition and a dark condition of the envelope hold at the same angle.',
          do: (s, o) => o.rule.write(),
        },
      ],
    },
    {
      id: 'missing-order',
      kind: 'try',
      title: 'Find the missing order',
      say: 'Spot the order that goes missing.',
      prompt: `A double slit has slits $${Q_A / UM}\\ \\mu\\text{m}$ wide and $${Q_D / UM}\\ \\mu\\text{m}$ apart, lit with $600\\ \\text{nm}$ light. The boxes mark where the double-slit bright fringes $m = 1$ to $4$ should be. Which one is **missing**?`,
      figure(s) {
        const S = 0.046;
        const ax = s.axes({ x: 480, y: 280, width: 820, height: 320, range: [0, S, 0, 1.15], labels: false });
        ax.graph((x) => doubleSlitFiniteI(Math.asin(x), Q_A, Q_D, E_LAM), { domain: [0, S], color: C.yellow, width: 5, n: 900 });
        const base = ax.toStage([0, 0])[1];
        for (const m of [1, 2, 3, 4]) {
          const X = ax.toStage([(m * E_LAM) / Q_D, 0])[0];
          s.rect(X - 60, base + 25, 120, 70, { color: C.ink, width: 3, radius: 10 });
          s.tex(`m = ${m}`, { x: X, y: base + 60, size: 44 });
        }
        s.tex('\\sin\\theta', { x: 830, y: base - 30, size: 44, color: C.muted, anchor: [1, 0.5] });
      },
      answer: { type: 'choice', value: `m${Q_MISS[0]}` },
      choices: [1, 2, 3, 4].map((m) => ({
        id: `m${m}`,
        label: `$m = ${m}$`,
        why: Q_MISS.includes(m)
          ? `Right: $d/a = ${Q_D / Q_A}$, so the order $m = ${m}$ sits exactly on the envelope\u2019s first zero, $\\sin\\theta = \\lambda/a$, and is multiplied by zero.`
          : `Order $${m}$ is at $\\sin\\theta = ${m}\\lambda/d$, which is not a zero of the envelope ($\\lambda/a = ${Q_D / Q_A}\\lambda/d$), so it survives${m > Q_MISS[0] ? ', dimmed, in the first side band' : ''}.`,
      })),
      hint: 'The envelope is zero at $\\sin\\theta = \\lambda/a$; the bright order $m$ sits at $m\\lambda/d$.',
      solution: [
        'The bright fringe of order $m$ sits at $\\sin\\theta = m\\lambda/d$; the single-slit envelope is zero at $\\sin\\theta = \\lambda/a$.',
        `With $d/a = ${Q_D / Q_A}$, the order **$m = ${Q_MISS.join(', ')}$** lands exactly on the envelope\u2019s first zero ($${Q_MISS[0]}\\lambda/d = \\lambda/a$), so the interference maximum is multiplied by zero and vanishes.`,
        `Check in the picture: orders $1$ and $2$ sit inside the central envelope band, and order $4$ survives, dimmed, in the first side band.`,
      ],
    },
    {
      id: 'missing-ratio',
      kind: 'try',
      title: 'Which orders vanish?',
      say: 'Now predict missing orders without a picture.',
      prompt: 'A double slit has slits $15\\ \\mu\\text{m}$ wide and $60\\ \\mu\\text{m}$ apart. Which bright orders between $m = 1$ and $m = 9$ are missing?',
      answer: { type: 'choice', value: 'four' },
      choices: [
        { id: 'four', label: `$m = ${R_MISS.join(', ')}$`, why: `Right: $d/a = ${60 / 15}$, so orders that are whole multiples of ${60 / 15} land on envelope zeros.` },
        { id: 'three', label: '$m = 3, 6, 9$', why: 'That is the $d = 3a$ case from before. Here $d/a = 4$.' },
        { id: 'even', label: '$m = 2, 4, 6, 8$', why: 'Halving would need $d = 2a$; the envelope zeros come every $d/a = 4$ orders.' },
        { id: 'none', label: 'none: every order shows', why: 'Whenever $d/a$ is a whole number, some orders fall exactly on envelope zeros.' },
      ],
      hint: 'Missing orders are $m = k\\,d/a$ for $k = 1, 2, \\dots$',
      solution: [
        'Order $m$ is bright at $d\\sin\\theta = m\\lambda$; the envelope is zero at $a\\sin\\theta = k\\lambda$. Both hold when $m = k\\,d/a$.',
        `Here $d/a = 60/15 = 4$, so $m = ${R_MISS.join(', ')}$ vanish (up to 9).`,
        'Check: order 4 sits at $\\sin\\theta = 4\\lambda/d = \\lambda/a$, the envelope\u2019s first zero; order 8 at $2\\lambda/a$, its second. The other orders fall between zeros and survive.',
      ],
    },
    {
      id: 'remember',
      title: 'What to remember',
      scene(s) {
        const t = (tex, y, color = C.ink) => s.tex(tex, { x: 480, y, size: 38, color, visible: false });
        const lines = [
          t('\\theta \\sim \\dfrac{\\lambda}{\\text{opening}}', 110, C.green),
          t('\\text{one opening: } a\\sin\\theta = m\\lambda \\;\\to\\; \\text{dark}', 230),
          t('\\text{many openings: } d\\sin\\theta = m\\lambda \\;\\to\\; \\text{bright}', 330),
          t('\\text{real slits: envelope (width)} \\times \\text{fringes (spacing)}', 430),
        ];
        return { lines };
      },
      steps: [
        { say: 'What to remember: diffraction spreads a wave by an angle of about lambda over the opening size.', do: (s, o) => o.lines[0].write() },
        { say: 'One opening: dark fringes at $a\\sin\\theta = m\\lambda${a sine theta equals m lambda}.', do: (s, o) => o.lines[1].write() },
        { say: 'Many openings: bright fringes at $d\\sin\\theta = m\\lambda${d sine theta equals m lambda}, sharper the more openings there are.', do: (s, o) => o.lines[2].write() },
        { say: 'And the envelope from the width multiplies the fringes from the spacing.', do: (s, o) => o.lines[3].write() },
      ],
    },
    // ------------------------------------------------ resolution
    {
      id: 'resolution',
      title: 'Resolution: the Rayleigh limit',
      scene(s) {
        const p = intensityPanel(s, { x: 480, y: 430, width: 700, height: 170, range: [-3, 3], I: blur(3), n: 600, visible: false, stripGap: 20, stripH: 34 });
        const eq = s.tex('\\theta_{\\min} = 1.22\\,\\frac{\\lambda}{D}', { x: 230, y: 90, size: 44, visible: false });
        const eye = s.tex(`\\theta_{\\min} = \\frac{1.22\\,(550\\ \\text{nm})}{3\\ \\text{mm}} = ${fx(EYE * 1e4, 1)}\\times 10^{-4}\\ \\text{rad}`, { x: 480, y: 90, size: 34, visible: false });
        const finer = s.tex('D\\uparrow \\text{ or } \\lambda\\downarrow \\;\\Rightarrow\\; \\theta_{\\min}\\downarrow', { x: 480, y: 168, size: 34, color: C.green, visible: false });
        const head = s.tex(`L = \\frac{s}{\\theta_{\\min}} = \\frac{1.5\\ \\text{m}}{${fx(EYE * 1e4, 2)}\\times 10^{-4}} = ${fx(HEAD, 1)}\\ \\text{km}`, { x: 480, y: 242, size: 34, color: C.yellow, visible: false });
        return { p, eq, eye, finer, head };
      },
      steps: [
        {
          say: 'Resolution. A lens or a telescope mirror is itself an opening, so even a perfect one turns a point of light into a small blur.',
          do: (s, o) => o.p.draw(),
        },
        {
          say: 'Two points can just be told apart when their angular separation is at least the Rayleigh limit: about $1.22\\,\\lambda/D${one point two two lambda over D}, for a circular opening of diameter $D${D}.',
          do: async (s, o) => {
            await o.p.setI(blur(1), { duration: 1400 });
            await o.eq.write();
          },
        },
        {
          say: 'Your three millimeter pupil, in green light, gives about two times ten to the minus four radians.',
          do: async (s, o) => {
            await o.eq.fadeOut();
            await o.eye.write();
          },
        },
        {
          say: 'Bigger telescopes, and shorter wavelengths, resolve finer detail.',
          do: (s, o) => o.finer.write(),
        },
        {
          say: 'So car headlights one and a half meters apart stay two separate lights out to about $6.7\\ \\text{km}${six point seven kilometers}; beyond that they blur into one.',
          hold: 3000,
          do: (s, o) => o.head.write(),
        },
      ],
    },
    {
      id: 'xray',
      title: 'X-ray diffraction',
      scene(s) {
        const lat = lattice(s);
        const inc = s.arrow(80, 420, 470, 300, { color: C.yellow, width: 5, visible: false });
        const outs = s.group(...[-0.55, -0.25, 0.1].map((ang) => s.arrow(800, 300, 800 + 130 * Math.cos(ang), 300 + 130 * Math.sin(ang), { color: C.yellow, width: 4, visible: false })));
        const sp = s.brace(480, 160, 540, 160, { side: 'above', label: '\\approx 0.1\\ \\text{nm}', size: 30, visible: false });
        return { lat, inc, outs, sp };
      },
      steps: [
        {
          say: 'And X-ray diffraction. The atoms of a crystal form a three-dimensional grating, with spacings near a tenth of a nanometer, comparable to X-ray wavelengths.',
          do: async (s, o) => {
            await o.lat.fadeIn();
            await s.all(o.sp.fadeIn(), o.inc.draw());
          },
        },
        {
          say: 'The angles of the diffracted beams reveal the atomic spacing.',
          do: (s, o) => s.stagger(o.outs.mobs.map((a) => () => a.draw()), 300),
        },
        {
          say: 'That is how the structure of DNA was found.',
          do: (s, o) => o.lat.indicate({ color: C.yellow }),
        },
      ],
    },
    {
      id: 'rayleigh-improve',
      kind: 'try',
      title: 'Sharper telescope images',
      say: 'Which change really sharpens a telescope?',
      prompt: 'An astronomer wants to **halve** the smallest angle her telescope can resolve (diffraction-limited). Which change does it?',
      answer: { type: 'choice', value: 'diameter' },
      choices: [
        { id: 'diameter', label: 'Double the mirror diameter', why: 'Right: $\\theta_{\\min} = 1.22\\lambda/D$, so doubling $D$ halves it.' },
        { id: 'magnify', label: 'Use an eyepiece with twice the magnification', why: 'Magnifying a blur gives a bigger blur: it adds no detail beyond $1.22\\lambda/D$ ("empty magnification").' },
        { id: 'red', label: 'Observe in red light instead of blue', why: 'Backwards: longer $\\lambda$ makes $\\theta_{\\min}$ bigger. Blue or ultraviolet resolves finer detail.' },
        { id: 'exposure', label: 'Take an exposure twice as long', why: 'More light makes faint things visible, but the blur from diffraction stays the same size.' },
      ],
      hint: 'Which quantities appear in $\\theta_{\\min} = 1.22\\lambda/D$?',
      solution: [
        'The Rayleigh limit $\\theta_{\\min} = 1.22\\lambda/D$ depends only on the wavelength and the aperture diameter.',
        'Doubling $D$ (or halving $\\lambda$) halves it. Magnification and exposure time change the size and brightness of the image, not the blur set by diffraction.',
      ],
    },
    {
      id: 'rayleigh-workout',
      kind: 'workout',
      title: 'What can a telescope see on the Moon?',
      say: 'Use the Rayleigh limit for a telescope.',
      ...RAY0,
      rubric: [
        'Used $\\theta_{\\min} = 1.22\\lambda/D$ in radians, with $\\lambda$ in meters.',
        'Converted the angle to a separation with $s = L\\theta$.',
        'Gave the separation in meters.',
      ],
      generate(rand) {
        const D = rand.pick([0.1, 0.2, 0.5, 1, 2.4, 4, 10]);
        const lamNm = rand.int(9, 13) * 50;
        const [target, L] = rand.pick([['the Moon', 3.84e8], ['a geostationary satellite', 3.58e7]]);
        return rayleighItem({ D, lamNm, target, L });
      },
    },
    {
      id: 'explain-spread',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the big picture in your own words.',
      prompt: 'A classmate says: "Narrowing a slit should narrow the spot on the screen, adding slits to a grating should spread its lines out, and a bigger magnification always shows finer detail." Explain what really happens in each case and why.',
      points: [
        'Diffraction spreads a wave by an angle of about $\\lambda$ over the opening size, so a narrower slit gives a **wider** pattern ($\\sin\\theta_1 = \\lambda/a$, $W = 2\\lambda L/a$).',
        'Single-slit $a\\sin\\theta = m\\lambda$ marks darks; grating $d\\sin\\theta = m\\lambda$ marks brights.',
        'More slits at the same spacing keep the bright lines at the same angles and make them **sharper** (width $\\propto 1/N$).',
        'A telescope\u2019s aperture blurs each point; detail is limited by $\\theta_{\\min} = 1.22\\lambda/D$, which magnification cannot beat.',
      ],
    },
  ],
};
