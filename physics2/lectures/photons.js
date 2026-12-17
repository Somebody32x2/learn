import { C, FILL } from '../../lectern/src/core/stage.js';
import {
  planck, rayleighJeans, wienPeak, photonEV, freqOf, metal, METALS, kMax, ejects, thresholdF, thresholdNM, H_EV,
  H, E_CHARGE, electronSpeed, photonMomentum, photonRate, COMPTON, comptonShift, rng,
} from '../model/quantum.js';
import { photon, bandColor } from '../lib/quantum.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');
const SODIUM = metal('sodium');
const ZINC = metal('zinc');
const CALCIUM = metal('calcium');
const PHI = SODIUM.phi;
const KE = (nm, phi = PHI) => kMax(freqOf(nm), phi);
const KE450 = KE(450);
const KE350 = KE(350);
const NA_THRESH = thresholdNM(PHI);
const SUN_PEAK = wienPeak(5800) * 1e9; // nm
const P_GREEN = photonMomentum(500e-9);
const COMPTON_MAX = 2 * COMPTON * 1e12; // pm
const COMPTON_XRAY_PCT = ((2 * COMPTON) / 0.1e-9) * 100;

/** The wave-theory-vs-experiment frames (sodium plate). Wave theory: energy per electron grows with intensity only. */
const FRAMES = [
  [450, 1],
  [450, 2],
  [700, 2],
  [700, 4],
  [350, 1],
  [450, 0.15, true],
].map(([nm, I, wait = false]) => {
  const on = ejects(freqOf(nm), PHI);
  return { nm, I, wait, pRate: wait ? 0 : I, pKE: wait ? 0 : KE450 * I, oRate: on ? I : 0, oKE: KE(nm) };
});

// photon-energy examples
const E_RED = photonEV(700);
const E_BLUE = photonEV(450);
const E_XRAY = photonEV(0.1);
const E_620 = photonEV(620);

// photoelectric graph: KE_max against f (10^14 Hz)
const GRAPH_METALS = METALS;

// carried quizzes
const BR = { nm: 700, E: photonEV(700) };
const Q_F = 1.5e15;
const Q_KE = kMax(Q_F, ZINC.phi);
const H_GIVEN = 4.14e-15;
const LAMPS = [
  { id: 'l700', nm: 700, note: 'very bright', I: 1 },
  { id: 'l450', nm: 450, note: 'bright', I: 0.7 },
  { id: 'l250', nm: 250, note: 'dim', I: 0.25 },
  { id: 'l200', nm: 200, note: 'dim', I: 0.25 },
];
const LAMP_ANSWER = LAMPS.filter((l) => photonEV(l.nm) > ZINC.phi).map((l) => l.id);

// new tries
const DF = { nm1: 400, nm2: 200 };
const DF_K1 = KE(DF.nm1);
const DF_K2 = KE(DF.nm2);
const DF_RATIO = DF_K2 / DF_K1;
const DF_ANSWER = DF_RATIO > 2.02 ? 'more' : DF_RATIO < 1.98 ? 'less' : 'double';

const LONGEST = METALS.slice().sort((a, b) => thresholdNM(b.phi) - thresholdNM(a.phi))[0].id;

const RATE_P = 1e-3;
const RATE_RED = photonRate(RATE_P, 650);
const RATE_BLUE = photonRate(RATE_P, 450);
const RATE_RATIO = RATE_RED / RATE_BLUE;
const RATE_ANSWER = RATE_RATIO > 1 ? 'red' : 'blue';

const ANGLES = [0, 45, 90, 180];
const SHIFT_PM = ANGLES.map((d) => comptonShift((d * Math.PI) / 180) * 1e12);
const ANGLE_ANSWER = `a${ANGLES[SHIFT_PM.indexOf(Math.max(...SHIFT_PM))]}`;

// blanks: 310 nm on calcium
const BL = { nm: 310 };
const BL_E = photonEV(BL.nm);
const BL_K = KE(BL.nm, CALCIUM.phi);
const BL_L0 = thresholdNM(CALCIUM.phi);

/** Stopping-potential workout for light of wavelength nm on a metal. */
function stoppingItem({ id, nm }) {
  const m = metal(id);
  const E = photonEV(nm);
  const K = kMax(freqOf(nm), m.phi);
  return {
    prompt: `Light of wavelength $\\lambda = ${nm}\\ \\text{nm}$ shines on clean ${m.name.toLowerCase()} (work function $\\phi = ${fx(m.phi)}\\ \\text{eV}$). Using $hc = 1240\\ \\text{eV}\\cdot\\text{nm}$, find the **stopping potential in volts**.`,
    answer: { type: 'number', value: K, tol: Math.max(0.015 * K, 0.01) },
    hints: [
      'Chain: wavelength → energy of one photon → $K_{\\max}$ of the fastest electron → the voltage that stops it.',
      `Photon energy first: $E = hc/\\lambda = 1240/${nm}$ in eV; check it beats $\\phi$, then $K_{\\max} = E - \\phi$.`,
      `$K_{\\max} = ${fx(E)} - ${fx(m.phi)}$ eV; then $eV_0 = K_{\\max}$, so $V_0$ in volts is the same number as $K_{\\max}$ in eV.`,
    ],
    solution: [
      'Asked: the reverse voltage $V_0$ that just stops the fastest photoelectrons.',
      `Photon energy: $E = \\dfrac{hc}{\\lambda} = \\dfrac{1240\\ \\text{eV}\\cdot\\text{nm}}{${nm}\\ \\text{nm}} = ${fx(E)}\\ \\text{eV}$.`,
      `It is above $\\phi = ${fx(m.phi)}\\ \\text{eV}$, so electrons are ejected. One electron absorbs one photon and pays $\\phi$ to escape: $K_{\\max} = E - \\phi = ${fx(E)} - ${fx(m.phi)} = ${fx(K)}\\ \\text{eV}$.`,
      `Stopping potential: crossing $V_0$ costs the electron $eV_0$ of kinetic energy, so it just stops when $eV_0 = K_{\\max}$: $V_0 = \\dfrac{${fx(K)}\\ \\text{eV}}{e} = ${fx(K)}\\ \\text{V}$.`,
      `Check: $V_0$ is positive and a few volts at most, as it must be for photons of a few eV; ${nm} nm is shorter than ${m.name.toLowerCase()}'s threshold $1240/${fx(m.phi)} = ${Math.round(thresholdNM(m.phi))}$ nm.`,
    ],
    data: { id, nm, phi: m.phi },
  };
}

/** Fastest photoelectron speed (km/s) for light of wavelength nm on a metal. */
const SP = { id: 'sodium', nm: 350 };
const SP_K = KE(SP.nm);
const SP_V = electronSpeed(SP_K) / 1000;

/** Photon-rate workout: a laser of power mW at nm. */
const LR = { mW: 5, nm: 532 };
const LR_E = photonEV(LR.nm);
const LR_RATE = photonRate(LR.mW * 1e-3, LR.nm) / 1e15;

// ---------------------------------------------------------------- figure helpers (stage coordinates)

/** One panel of the wave-theory-vs-experiment figure, starting at x = ox (width 420). */
function wavePanel(s, ox, title, side, f, visible) {
  const rate = side === 'p' ? f.pRate : f.oRate;
  const ke = side === 'p' ? f.pKE : f.oKE;
  const col = bandColor(f.nm);
  const o = {
    side,
    title: s.tex(`\\text{${title}}`, { x: ox + 210, y: 50, size: 32, color: C.muted, visible }),
    plate: s.rect(ox + 110, 290, 280, 18, { color: C.muted, fill: FILL.muted, visible }),
    plateLab: s.tex('\\text{sodium}', { x: ox + 250, y: 335, size: 30, color: C.muted, visible }),
    lamp: s.dot(ox + 60, 110, { r: 22, color: col, visible }),
    beam: s.line(ox + 80, 128, ox + 200, 286, { color: col, width: 10, opacity: beamOp(f.I), visible }),
    dots: Array.from({ length: 8 }, (_, i) => s.dot(ox + 225 + (i % 4) * 42, 250 - Math.floor(i / 4) * 50 - (i % 2) * 18, { r: 10, color: C.blue, visible: visible && i < nDots(rate) })),
    rateLab: s.tex('e^-/\\text{s}', { x: ox + 20, y: 405, size: 30, anchor: [0, 0.5], visible }),
    keLab: s.tex('K_{\\max}', { x: ox + 20, y: 470, size: 30, anchor: [0, 0.5], visible }),
    rateBar: s.rect(ox + 130, 390, barW(rate, 45), 30, { color: C.blue, fill: FILL.blue, visible }),
    keBar: s.rect(ox + 130, 455, barW(ke, 90), 30, { color: C.green, fill: FILL.green, visible }),
    rateVal: s.tex(rateTex(rate), { x: ox + 320, y: 405, size: 30, anchor: [0, 0.5], visible }),
    keVal: s.tex(keTex(ke), { x: ox + 320, y: 470, size: 30, anchor: [0, 0.5], visible }),
    wait: side === 'p' ? s.tex('\\begin{array}{c}\\text{soaking}\\\\\\text{up energy}\\end{array}', { x: ox + 310, y: 215, size: 30, color: C.yellow, visible: visible && f.wait }) : null,
    rate,
    ke,
    ox,
  };
  return o;
}
function beamOp(I) {
  return 0.2 + 0.8 * Math.min(I, 4) / 4;
}
function nDots(rate) {
  return rate <= 0.01 ? 0 : Math.max(1, Math.min(8, Math.round(rate * 2)));
}
function barW(v, k) {
  return Math.max(0.5, v * k);
}
function rateTex(r) {
  return r > 0.01 ? `\\times ${+r.toFixed(2)}` : '\\text{none}';
}
function keTex(k) {
  return k > 0.01 ? `${fx(k)}\\ \\text{eV}` : '\\text{none}';
}

function waveFigure(s, k, visible = true) {
  const f = FRAMES[k];
  const left = wavePanel(s, 40, 'Wave theory predicted', 'p', f, visible);
  const right = wavePanel(s, 500, 'Experiment shows', 'o', f, visible);
  const divider = s.line(480, 40, 480, 500, { color: C.muted, width: 2, dash: true, visible });
  const cap = s.tex(capTex(f), { x: 480, y: 545, size: 32, visible });
  return { left, right, divider, cap, k };
}
function capTex(f) {
  return `${f.nm}\\ \\text{nm light, intensity} \\times ${+f.I.toFixed(2)}`;
}

/** Animate both panels to frame k. */
function toFrame(s, o, k) {
  const f = FRAMES[k];
  const col = bandColor(f.nm);
  const anims = [o.cap.swap(capTex(f))];
  for (const p of [o.left, o.right]) {
    const rate = p.side === 'p' ? f.pRate : f.oRate;
    const ke = p.side === 'p' ? f.pKE : f.oKE;
    anims.push(p.lamp.recolor(col), p.beam.recolor(col), p.beam.animate({ opacity: beamOp(f.I) }));
    anims.push(p.rateBar.resize(p.ox + 130, 390, barW(rate, 45), 30), p.keBar.resize(p.ox + 130, 455, barW(ke, 90), 30));
    if (rateTex(rate) !== rateTex(p.rate)) anims.push(p.rateVal.swap(rateTex(rate)));
    if (keTex(ke) !== keTex(p.ke)) anims.push(p.keVal.swap(keTex(ke)));
    const n0 = nDots(p.rate);
    const n1 = nDots(rate);
    p.dots.forEach((d, i) => {
      if (i < n1 && i >= n0) anims.push(d.fadeIn({ shift: [0, 20] }));
      if (i >= n1 && i < n0) anims.push(d.fadeOut());
    });
    if (p.wait) anims.push(f.wait ? p.wait.fadeIn() : p.wait.fadeOut({ duration: 200 }));
    p.rate = rate;
    p.ke = ke;
  }
  o.k = k;
  return s.all(...anims);
}

/** KE_max-vs-frequency axes (f in 10^14 Hz). */
function peGraph(s, visible) {
  const ax = s.axes({ x: 520, y: 380, width: 700, height: 300, range: [0, 16, -3, 5], labels: false, visible });
  const t = (tex, x, y, anchor, color = C.muted) => s.tex(tex, { x, y, size: 30, color, anchor, visible });
  const [x0, y0] = ax.toStage([0, 0]);
  const frame = s.group(
    t('K_{\\max}\\ (\\text{eV})', x0 + 12, ax.toStage([0, 5])[1] + 6, [0, 0.5]),
    t('f\\ (10^{14}\\,\\text{Hz})', ax.toStage([16, 0])[0], y0 + 28, [1, 0.5]),
    ...[5, 10].map((v) => t(String(v), ax.toStage([v, 0])[0], y0 + 28, [0.5, 0.5])),
  );
  const lines = GRAPH_METALS.map((m) =>
    ax.graph((x) => H_EV * x * 1e14 - m.phi, { domain: [thresholdF(m.phi) / 1e14, 16], color: m.id === 'sodium' ? C.green : C.muted, width: m.id === 'sodium' ? 5 : 3, visible }),
  );
  const ext = ax.graph((x) => H_EV * x * 1e14 - PHI, { domain: [0, thresholdF(PHI) / 1e14], color: C.green, width: 3, dash: true, visible });
  const [fx0, fy0] = ax.toStage([thresholdF(PHI) / 1e14, 0]);
  const f0 = s.group(s.dot(fx0, fy0, { r: 8, color: C.green, visible }), s.tex('f_0', { x: fx0 - 16, y: fy0 - 28, size: 30, color: C.green, visible }));
  const [ix, iy] = ax.toStage([0, -PHI]);
  const icept = s.tex('-\\phi', { x: ix + 14, y: iy + 6, size: 30, color: C.green, anchor: [0, 0.5], visible });
  return { ax, frame, lines, ext, f0, icept };
}

/** A lamp with a glow ring, for the which-lamps figure. */
function lampsFigure(s) {
  s.rect(80, 470, 800, 24, { color: C.muted, fill: FILL.muted });
  s.tex(`\\text{zinc plate},\\ \\phi = ${fx(ZINC.phi)}\\ \\text{eV}`, { x: 480, y: 540, size: 44, color: C.muted });
  LAMPS.forEach((l, i) => {
    const x = 180 + i * 200;
    const col = bandColor(l.nm);
    s.circle(x, 260, 40 + 50 * l.I, { color: col, fill: col, opacity: 0.15 + 0.3 * l.I });
    s.dot(x, 260, { r: 26, color: col });
    s.tex(`\\text{${String.fromCharCode(65 + i)}}`, { x, y: 80, size: 50 });
    s.tex(`${l.nm}\\ \\text{nm}`, { x, y: 140, size: 44 });
    s.tex(`\\text{${l.note}}`, { x, y: 400, size: 40, color: C.muted });
  });
}

/** Sample n screen positions in [-1, 1] from a two-slit pattern, deterministically. */
function slitHits(n, seed) {
  const r = rng(seed);
  const I = (u) => {
    const a = 1.3 * Math.PI * u;
    const env = a === 0 ? 1 : (Math.sin(a) / a) ** 2;
    return Math.cos(3 * Math.PI * u) ** 2 * env;
  };
  const out = [];
  while (out.length < n) {
    const u = 2 * r() - 1;
    if (r() < I(u)) out.push([u, r()]);
  }
  return out;
}
const dotsPath = (pts) => pts.map(([x, y]) => `M${(x - 4).toFixed(1)} ${y.toFixed(1)}a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`).join('');

// ---------------------------------------------------------------- the lecture

export default {
  id: 'photons',
  title: 'Photons',
  goals: [
    'Explain how blackbody radiation and the photoelectric effect broke the pure wave picture of light.',
    'Use $E = hf = hc/\\lambda$ (and $E \\approx 1240/\\lambda$ in eV and nm) for the energy of one photon.',
    'Apply $K_{\\max} = hf - \\phi = eV_0$: work function, threshold frequency, stopping potential.',
    'Separate what intensity changes (how many photons) from what frequency changes (the energy of each).',
    'Describe photon momentum, Compton scattering and wave-particle duality.',
  ],
  beats: [
    // ------------------------------------------------ light as lumps
    {
      id: 'cracks',
      title: 'Light, a wave… mostly',
      scene(s) {
        const pts = Array.from({ length: 161 }, (_, i) => {
          const x = 80 + i * 5;
          return `${i ? 'L' : 'M'}${x} ${(220 + 50 * Math.sin((i * 5 * 2 * Math.PI) / 160)).toFixed(1)}`;
        }).join('');
        const wave = s.path(pts, { color: C.yellow, width: 5, visible: false });
        const tags = s.tex('\\text{interferes}\\quad\\text{diffracts}\\quad\\text{Maxwell}', { x: 480, y: 330, size: 36, color: C.muted, visible: false });
        const stamp = s.stamp('around 1900', { x: 480, y: 420, rotate: -6 });
        const photons = [180, 380, 580, 780].map((x) => photon(s, x, 220, { waves: 3, visible: false }));
        const lumps = s.tex('\\text{lumps: } E \\propto f', { x: 480, y: 500, size: 40, color: C.green, visible: false });
        return { wave, tags, stamp, photons, lumps };
      },
      steps: [
        {
          say: "By the end of the optics chapters, light is a wave: it interferes, it diffracts, and Maxwell's equations say exactly what's waving.",
          do: async (s, o) => {
            await o.wave.draw({ duration: 1500 });
            await o.tags.fadeIn();
          },
        },
        { say: 'But around nineteen hundred, a few experiments refused to fit that picture.', do: (s, o) => o.stamp.fadeIn() },
        {
          say: "Fixing them needed one new idea: light's energy comes in lumps, called photons, each carrying an energy set by its frequency.",
          do: async (s, o) => {
            await s.all(o.wave.fadeOut(), o.stamp.fadeOut(), o.tags.fadeOut());
            await s.stagger(o.photons.map((p) => () => p.fadeIn({ shift: [-30, 0] })), 250);
            await o.lumps.write();
          },
        },
      ],
    },
    {
      id: 'blackbody',
      title: 'Blackbody radiation',
      scene(s) {
        const ax = s.axes({ x: 500, y: 300, width: 760, height: 360, range: [0, 2.5, 0, 1.15], labels: false, visible: false });
        const norm = planck(wienPeak(5800), 5800);
        const B = (T) => (x) => planck(x * 1e-6, T) / norm;
        const temps = [5800, 4800, 4000];
        const curves = temps.map((T, i) => ax.graph(B(T), { domain: [0.05, 2.5], color: i === 0 ? C.yellow : C.orange, width: i === 0 ? 5 : 3, visible: false }));
        const rj = ax.graph((x) => rayleighJeans(x * 1e-6, 5800) / norm, { domain: [0.3, 2.5], color: C.red, width: 4, dash: true, visible: false });
        const [x0, y0] = ax.toStage([0, 0]);
        const t = (tex, x, y, anchor, color = C.muted) => s.tex(tex, { x, y, size: 30, color, anchor, visible: false });
        const frame = s.group(
          t('\\text{brightness}', x0 + 12, 130, [0, 0.5]),
          t('\\lambda\\ (\\mu\\text{m})', ax.toStage([2.5, 0])[0], y0 + 30, [1, 0.5]),
          ...[1, 2].map((v) => t(String(v), ax.toStage([v, 0])[0], y0 + 30, [0.5, 0.5])),
        );
        const [bx0, bx1] = [ax.toStage([0.38, 0])[0], ax.toStage([0.75, 0])[0]];
        const band = s.group(...Array.from({ length: 37 }, (_, i) => s.rect(bx0 + (i * (bx1 - bx0)) / 37, y0 + 4, (bx1 - bx0) / 37 + 0.5, 14, { color: bandColor(380 + i * 10), width: 0, fill: bandColor(380 + i * 10), visible: false })));
        const labels = temps.map((T, i) => {
          const pk = wienPeak(T) * 1e6;
          const [px, py] = ax.toStage([pk, B(T)(pk)]);
          return i === 0 ? t(`${T}\\ \\text{K}`, px + 40, py - 6, [0, 0.5], C.yellow) : t(`${T}\\ \\text{K}`, px + 25, py - 30, [0.5, 0.5], C.orange);
        });
        const [sx, sy] = ax.toStage([wienPeak(5800) * 1e6, 1]);
        const peak = s.group(s.dot(sx, sy, { r: 8, color: C.yellow, visible: false }), s.line(sx, sy, sx, y0, { color: C.yellow, width: 2, dash: true, visible: false }));
        const wien = s.tex(`\\lambda_{\\max} T = 2.9\\times 10^{-3}\\ \\text{m}\\cdot\\text{K}`, { x: 660, y: 80, size: 36, visible: false });
        const sun = s.tex(`\\text{Sun: } \\lambda_{\\max} \\approx ${Math.round(SUN_PEAK)}\\ \\text{nm}`, { x: 700, y: 140, size: 34, color: C.yellow, visible: false });
        const cat = s.tex('\\text{wave theory}', { x: 300, y: 70, size: 32, color: C.red, visible: false });
        const planckEq = s.tex('E = hf\\ \\text{per chunk}', { x: 700, y: 200, size: 40, color: C.green, visible: false });
        return { ax, curves, rj, frame, band, labels, peak, wien, sun, cat, planckEq };
      },
      steps: [
        {
          say: 'The first crack was blackbody radiation: the glow of anything hot, like a stove coil, a filament, or a star.',
          do: async (s, o) => {
            await s.all(o.ax.fadeIn(), o.frame.fadeIn(), o.band.fadeIn());
            await s.all(o.curves[0].draw({ duration: 1200 }), o.labels[0].fadeIn());
          },
        },
        {
          say: "The spectrum has a peak, and the peak moves to shorter wavelengths as the object heats up. That's Wien's law.",
          do: async (s, o) => {
            await s.all(o.curves[2].draw(), o.labels[2].fadeIn());
            await s.all(o.curves[1].draw(), o.labels[1].fadeIn());
            await o.wien.write();
          },
        },
        {
          say: 'The Sun, at about fifty-eight hundred kelvin, peaks near five hundred nanometers, right in the middle of the visible band.',
          do: async (s, o) => {
            await o.peak.fadeIn();
            await o.sun.fadeIn();
          },
        },
        {
          say: 'Wave theory predicted the glow should keep growing without limit at short wavelengths: the "ultraviolet catastrophe".',
          do: async (s, o) => {
            await o.rj.draw({ duration: 1400 });
            await o.cat.fadeIn();
          },
        },
        {
          say: 'Max Planck got the right curve only by assuming light is emitted and absorbed in chunks, with energy proportional to frequency.',
          do: async (s, o) => {
            await s.all(o.rj.fadeOut(), o.cat.fadeOut());
            await o.curves[0].flash({ color: C.green });
            await o.planckEq.write();
          },
        },
      ],
    },
    {
      id: 'photon-energy',
      title: 'The energy of one photon',
      scene(s) {
        const eq = s.tex('E = hf = \\dfrac{hc}{\\lambda}', { x: 480, y: 95, size: 52, visible: false });
        const hNote = s.tex('h = 6.63\\times 10^{-34}\\ \\text{J}\\cdot\\text{s} = 4.14\\times 10^{-15}\\ \\text{eV}\\cdot\\text{s}', { x: 480, y: 185, size: 30, color: C.muted, visible: false });
        const rows = [
          { col: C.red, waves: 2, tex: `700\\ \\text{nm}:\\ ${fx(E_RED)}\\ \\text{eV}` },
          { col: C.blue, waves: 3, tex: `450\\ \\text{nm}:\\ ${fx(E_BLUE)}\\ \\text{eV}` },
          { col: C.purple, waves: 8, tex: `\\text{X-ray } 0.1\\ \\text{nm}:\\ ${Math.round(E_XRAY / 100) * 100}\\ \\text{eV}` },
        ].map((r, i) => ({
          ph: photon(s, 200, 250 + i * 75, { color: r.col, waves: r.waves, len: 120, visible: false }),
          lab: s.tex(r.tex, { x: 320, y: 250 + i * 75, size: 34, anchor: [0, 0.5], visible: false }),
        }));
        const rule = s.tex('E\\,[\\text{eV}] \\approx \\dfrac{1240}{\\lambda\\,[\\text{nm}]}', { x: 300, y: 500, size: 40, color: C.yellow, visible: false });
        const ex = s.tex(`\\dfrac{1240}{620} = ${fx(E_620)}\\ \\text{eV}`, { x: 700, y: 500, size: 40, color: C.green, visible: false });
        return { eq, hNote, rows, rule, ex };
      },
      steps: [
        {
          say: "Each photon's energy is $E = hf${E equals h f}, or $hc/\\lambda${h c over lambda}, where $h${h} is Planck's constant.",
          do: async (s, o) => {
            await o.eq.write();
            await o.hNote.fadeIn();
          },
        },
        {
          say: 'Blue photons carry more energy than red ones, and X-ray photons far more.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => s.all(r.ph.fadeIn({ shift: [-30, 0] }), r.lab.fadeIn())), 500),
        },
        {
          say: 'A handy form: the energy in electron-volts is about $E \\approx 1240/\\lambda${twelve hundred forty, divided by the wavelength in nanometers}.',
          do: (s, o) => o.rule.write(),
        },
        { say: 'So a six hundred twenty nanometer photon carries two electron-volts.', do: (s, o) => o.ex.fadeIn({ shift: [0, 10] }) },
      ],
    },
    {
      id: 'redder-photon',
      kind: 'try',
      title: 'Which photon carries more?',
      say: 'Quick check on photon energy.',
      prompt: 'A red photon (700 nm) and a violet photon (400 nm). How does the violet photon\'s energy compare with the red one\'s?',
      answer: { type: 'choice', value: 'more' },
      choices: [
        { id: 'more', label: `About ${fx(photonEV(400) / photonEV(700))} times more`, why: `Right: $E = hc/\\lambda$, so the ratio is $700/400 = ${fx(photonEV(400) / photonEV(700))}$.` },
        { id: 'less', label: `About ${fx(photonEV(700) / photonEV(400))} times less`, why: 'That treats energy as growing with wavelength. Shorter wavelength means higher frequency, so more energy per photon.' },
        { id: 'same', label: 'The same: all light travels at $c$', why: 'Same speed, but not the same frequency: the energy of one photon is $hf$, set by the frequency.' },
        { id: 'bright', label: 'It depends on which beam is brighter', why: 'Brightness sets how many photons arrive, not the energy of each one.' },
      ],
      hint: '$E = hc/\\lambda$: which wavelength is shorter?',
      solution: [
        'Asked: the ratio $E_{\\text{violet}}/E_{\\text{red}}$ for **one** photon of each color (brightness plays no part).',
        'One photon carries $E = hf = hc/\\lambda$: $h$ and $c$ are the same for both, so $E \\propto 1/\\lambda$ and the shorter wavelength wins.',
        `With $E \\approx 1240/\\lambda$ (eV, nm): red $1240/700 = ${fx(photonEV(700))}$ eV, violet $1240/400 = ${fx(photonEV(400))}$ eV.`,
        `Ratio: $\\dfrac{E_{\\text{violet}}}{E_{\\text{red}}} = \\dfrac{\\lambda_{\\text{red}}}{\\lambda_{\\text{violet}}} = \\dfrac{700}{400} = ${fx(photonEV(400) / photonEV(700))}$, the same as $${fx(photonEV(400))}/${fx(photonEV(700))}$.`,
        'Check: violet sits at the high-frequency end of the visible band, red at the low end, so violet photons should be the more energetic ones.',
      ],
    },
    // ------------------------------------------------ photoelectric effect
    {
      id: 'photoelectric',
      title: 'The photoelectric effect',
      scene(s) {
        const lamp = s.dot(150, 110, { r: 24, color: C.blue, visible: false });
        const beam = s.line(172, 128, 296, 280, { color: C.blue, width: 10, opacity: 0.6, visible: false });
        const plate = s.rect(300, 180, 22, 220, { color: C.muted, fill: FILL.muted, visible: false });
        const coll = s.rect(640, 180, 22, 220, { color: C.muted, fill: FILL.muted, visible: false });
        const wire = s.path('M311 400V500H651V400', { color: C.muted, width: 3, visible: false });
        const meter = s.group(s.circle(420, 500, 26, { color: C.teal, fill: FILL.teal, visible: false }), s.tex('A', { x: 420, y: 500, size: 30, color: C.teal, visible: false }));
        const els = [230, 290, 350].map((y) => s.dot(335, y, { r: 10, color: C.blue, visible: false }));
        const count = s.tex('\\text{how many: current } I', { x: 480, y: 547, size: 30, color: C.teal, visible: false });
        const batt = s.group(s.circle(560, 500, 26, { color: C.ink, fill: FILL.ink, visible: false }), s.tex('V_0', { x: 560, y: 500, size: 28, visible: false }));
        const stopEq = s.tex('eV_0 = K_{\\max}', { x: 480, y: 60, size: 40, color: C.green, visible: false });
        const ask = s.tex('\\begin{array}{c}\\text{brighter?}\\\\\\text{bluer?}\\end{array}', { x: 800, y: 290, size: 34, color: C.yellow, visible: false });
        return { lamp, beam, plate, coll, wire, meter, els, count, batt, stopEq, ask };
      },
      steps: [
        {
          say: 'The second crack was the photoelectric effect. Light shining on a clean metal knocks electrons out of it.',
          do: async (s, o) => {
            await s.all(o.plate.fadeIn(), o.coll.fadeIn(), o.wire.draw(), o.lamp.fadeIn());
            await o.beam.fadeIn();
            for (const e of o.els) e.show();
            await s.stagger(o.els.map((e, i) => () => e.moveTo(630, 230 + i * 60, { duration: 900 })), 200);
          },
        },
        {
          say: 'You measure how many come out, and how fast the fastest ones are, using a reverse voltage just big enough to stop them: the stopping potential.',
          do: async (s, o) => {
            await s.all(o.meter.fadeIn(), o.count.fadeIn());
            await o.batt.fadeIn();
            await s.all(...o.els.map((e, i) => e.moveTo(335, 230 + i * 60, { duration: 300 })));
            await s.all(...o.els.map((e, i) => e.moveTo(580, 230 + i * 60, { duration: 900 })));
            await s.all(...o.els.map((e, i) => e.moveTo(335, 230 + i * 60, { duration: 900 })));
            await o.stopEq.write();
          },
        },
        {
          say: "Wave theory made clear predictions about what brighter or bluer light should do. Let's step through what actually happened.",
          do: (s, o) => o.ask.fadeIn({ shift: [0, 10] }),
        },
      ],
    },
    {
      id: 'wave-vs-experiment',
      title: 'Wave theory vs the experiment',
      scene(s) {
        return waveFigure(s, 0, false);
      },
      steps: [
        {
          say: 'Blue light, at four hundred fifty nanometers, shines on a sodium plate. Electrons come off, and the fastest ones have about half an electron-volt of kinetic energy. So far, both pictures can agree.',
          do: async (s, o) => {
            const all = [o.left, o.right].flatMap((p) => [p.title, p.plate, p.plateLab, p.lamp, p.beam, p.rateLab, p.keLab, p.rateBar, p.keBar, p.rateVal, p.keVal]);
            await s.all(...all.map((m) => m.fadeIn()), o.divider.fadeIn(), o.cap.fadeIn());
            await s.all(...[o.left, o.right].flatMap((p) => p.dots.slice(0, nDots(p.rate)).map((d) => d.fadeIn({ shift: [0, 20] }))));
          },
          hold: 2500,
        },
        {
          say: 'Double the intensity. Wave theory says a stronger wave shakes each electron harder, so their energy should double. The experiment: twice as many electrons, but their maximum energy stays exactly the same.',
          do: (s, o) => toFrame(s, o, 1),
          hold: 2500,
        },
        {
          say: "Switch to red light, at seven hundred nanometers, still bright. Wave theory says color shouldn't matter, only intensity. The experiment: no electrons at all.",
          do: (s, o) => toFrame(s, o, 2),
        },
        {
          say: "Make the red light twice as bright again. Wave theory: even faster electrons. The experiment: still none. It's not a weak effect; it's zero below a threshold, about five hundred forty nanometers for sodium.",
          do: async (s, o) => {
            await toFrame(s, o, 3);
            await s.ring(o.right.keVal, { color: 'yellow' });
          },
        },
      ],
    },
    {
      id: 'uv-and-dim',
      title: 'Bluer, and dimmer',
      scene(s) {
        return waveFigure(s, 3);
      },
      steps: [
        {
          say: 'Now ultraviolet light, at three hundred fifty nanometers, at the original intensity. Wave theory says: same as the first step. The experiment: the maximum energy jumps to about one and a quarter electron-volts. Higher frequency, faster electrons.',
          do: async (s, o) => {
            await toFrame(s, o, 4);
            await o.right.keBar.flash({ color: C.green });
          },
          hold: 2500,
        },
        {
          say: 'Very dim blue light. Wave theory says each electron must soak up energy for a while before it can escape, so expect a delay. The experiment: electrons appear instantly, within nanoseconds. Just fewer of them, still with the same maximum energy.',
          do: (s, o) => toFrame(s, o, 5),
          hold: 2500,
        },
      ],
    },
    {
      id: 'einstein',
      title: "Einstein's photons",
      scene(s) {
        const plate = s.rect(120, 220, 300, 20, { color: C.muted, fill: FILL.muted });
        s.tex('\\text{sodium}', { x: 270, y: 265, size: 30, color: C.muted });
        const ph = photon(s, 140, 50, { color: C.blue, angle: -50, visible: false });
        const el = s.dot(300, 210, { r: 11, color: C.blue, visible: false });
        const eq = s.tex('E = hf', { x: 660, y: 80, size: 48, visible: false });
        const one = s.tex('\\text{one photon} \\to \\text{one electron}', { x: 660, y: 150, size: 34, visible: false });
        const x0 = 120;
        const k = 280;
        const xPhi = x0 + PHI * k;
        const xE = x0 + E_BLUE * k;
        const phiBar = s.rect(x0, 380, PHI * k, 40, { color: C.muted, fill: FILL.muted, visible: false });
        const keBar = s.rect(xPhi, 380, KE450 * k, 40, { color: C.green, fill: FILL.green, visible: false });
        const hfBrace = s.brace(x0, 372, xE, 372, { label: `hf = ${fx(E_BLUE)}\\ \\text{eV}`, side: 'above', size: 32 });
        hfBrace.hide();
        const phiBrace = s.brace(x0, 428, xPhi, 428, { label: `\\phi = ${fx(PHI)}\\ \\text{eV}`, side: 'below', size: 32 });
        phiBrace.hide();
        const keLab = s.tex(`K_{\\max} = ${fx(KE450)}\\ \\text{eV}`, { x: xE, y: 470, size: 32, color: C.green, anchor: [1, 0.5], visible: false });
        const sum = s.tex('\\text{intensity} \\to \\text{how many};\\quad f \\to \\text{energy of each}', { x: 480, y: 550, size: 34, color: C.yellow, visible: false });
        return { plate, ph, el, eq, one, phiBar, keBar, hfBrace, phiBrace, keLab, sum };
      },
      steps: [
        {
          say: "Einstein's fix, in nineteen oh five: light arrives in photons of energy $hf${h f}, and one photon gives all its energy to one electron.",
          do: async (s, o) => {
            await s.all(o.ph.fadeIn(), o.eq.write());
            await o.ph.travel(300, 210, { duration: 900, fade: true });
            o.el.show();
            await s.all(o.el.moveTo(440, 95, { duration: 900 }), o.one.fadeIn());
          },
        },
        {
          say: 'At four hundred fifty nanometers, each photon carries about two point seven six electron-volts. Two point two eight pays to leave the metal, leaving about half an electron-volt.',
          do: async (s, o) => {
            await s.all(o.phiBar.fadeIn(), o.keBar.fadeIn(), o.hfBrace.fadeIn());
            await o.phiBrace.fadeIn();
            await o.keLab.fadeIn({ shift: [-10, 0] });
          },
          hold: 2500,
        },
        { say: 'So intensity is how many photons, and frequency is the energy of each.', do: (s, o) => o.sum.write() },
      ],
    },
    {
      id: 'brighter-red',
      kind: 'try',
      title: 'Brighter red light',
      say: 'Check yourself: does brighter red light help?',
      prompt: `Red light ($${BR.nm}$ nm) shines on sodium ($\\phi = ${fx(PHI)}$ eV) and ejects no electrons. You make the light 10 times brighter. What happens?`,
      answer: { type: 'choice', value: 'none' },
      choices: [
        { id: 'none', label: 'Still no electrons', why: `Right: each ${BR.nm} nm photon carries only ${fx(BR.E)} eV, below the ${fx(PHI)} eV work function. More photons, each too weak, still free nobody.` },
        { id: 'slow', label: 'Electrons come off, but slowly', why: 'That is the wave picture: more intensity, some energy. But energy arrives in photons, and no single photon has enough.' },
        { id: 'delay', label: 'Electrons come off after a delay while they absorb enough energy', why: 'Electrons do not store up energy from several photons: one electron absorbs one photon, and it either escapes at once or not at all.' },
        { id: 'ten', label: 'Ten times as many electrons as before', why: 'Ten times as many photons does multiply the electron count, but ten times zero is zero.' },
      ],
      hint: `Compare one red photon's energy, $1240/${BR.nm}$ eV, with the work function.`,
      solution: [
        'What decides whether *any* electron escapes is the energy of a single photon, because one electron absorbs one whole photon (it cannot pool energy from several).',
        `Each ${BR.nm} nm photon carries $hc/\\lambda = 1240/${BR.nm} = ${fx(BR.E)}$ eV, less than the ${fx(PHI)} eV needed to escape sodium (threshold $1240/${fx(PHI)} = ${Math.round(NA_THRESH)}$ nm).`,
        'Ten times brighter means ten times **more** photons per second, each still too weak. Ten times zero electrons is zero.',
        'Check: to get electrons you must shorten the wavelength below the threshold, not turn up the brightness.',
      ],
    },
    {
      id: 'pe-equation',
      title: 'The photoelectric equation',
      scene(s) {
        const eq = s.tex('K_{\\max} = hf - \\phi', { x: 330, y: 70, size: 46, visible: false });
        const eq2 = s.tex('= eV_0', { x: 520, y: 70, size: 46, anchor: [0, 0.5], visible: false });
        const thr = s.tex('f_0 = \\dfrac{\\phi}{h}', { x: 780, y: 75, size: 40, color: C.green, visible: false });
        const g = peGraph(s, false);
        const [sx, sy] = g.ax.toStage([11, H_EV * 11e14 - PHI]);
        const slope = s.tex('\\text{slope } h', { x: sx - 30, y: sy - 40, size: 32, color: C.green, visible: false });
        return { eq, eq2, thr, ...g, slope };
      },
      steps: [
        {
          say: "That's the photoelectric equation: $K_{\\max} = hf - \\phi${the maximum kinetic energy equals h f, minus phi}, the work function, which is the minimum energy to free an electron from that metal.",
          do: async (s, o) => {
            await o.eq.write();
            await o.eq.indicate();
          },
        },
        { say: 'And it equals $eV_0${e times the stopping potential}.', do: (s, o) => o.eq2.write() },
        {
          say: 'Below the threshold frequency, $\\phi/h${phi over h}, nothing comes out, however bright the light.',
          do: async (s, o) => {
            await o.thr.write();
            await s.all(o.ax.fadeIn(), o.frame.fadeIn());
            await o.lines[0].draw();
            await o.f0.fadeIn();
          },
        },
        {
          say: 'On the graph, each metal is a line of slope $h${h}, starting at its threshold frequency.',
          do: async (s, o) => {
            await s.stagger(o.lines.slice(1).map((l) => () => l.draw()), 300);
            await s.all(o.ext.draw(), o.icept.fadeIn(), o.slope.fadeIn());
          },
        },
      ],
    },
    {
      id: 'kemax',
      kind: 'try',
      title: 'Kinetic energy from zinc',
      say: 'Put the equation to work.',
      prompt: `Light of frequency $1.5\\times 10^{15}$ Hz hits zinc ($\\phi = ${fx(ZINC.phi)}$ eV). What is $K_{\\max}$ of the ejected electrons, **in eV**? (Use $h = 4.14\\times 10^{-15}$ eV·s.)`,
      answer: { type: 'number', value: Q_KE, tol: 0.03 },
      hint: 'Find the photon energy $hf$ in eV, then subtract the work function.',
      solution: [
        'Asked: the largest kinetic energy an ejected electron can have, in eV.',
        'One electron absorbs one photon ($hf$) and spends at least $\\phi$ escaping, so the fastest leave with $K_{\\max} = hf - \\phi$. With $h$ in eV·s, $hf$ comes out directly in eV.',
        `Photon energy: $hf = (4.14\\times 10^{-15}\\ \\text{eV·s})(1.5\\times 10^{15}\\ \\text{Hz}) = ${fx(H_GIVEN * Q_F)}$ eV, above $\\phi = ${fx(ZINC.phi)}$ eV, so electrons do come out.`,
        `Subtract the work function: $K_{\\max} = ${fx(H_GIVEN * Q_F)}\\ \\text{eV} - ${fx(ZINC.phi)}\\ \\text{eV} = ${fx(H_GIVEN * Q_F - ZINC.phi)}$ eV.`,
        `Check: $1.5\\times 10^{15}$ Hz is ultraviolet ($\\lambda = c/f = ${Math.round((2.998e8 / Q_F) * 1e9)}$ nm), and a couple of eV left over is typical. The stopping potential would be $${fx(H_GIVEN * Q_F - ZINC.phi)}$ V.`,
      ],
    },
    {
      id: 'counts-and-prices',
      title: 'Intensity counts, frequency prices',
      scene(s) {
        const head = s.tex('\\text{intensity} \\to \\#\\text{photons}\\qquad f \\to \\text{energy each}', { x: 480, y: 60, size: 36, visible: false });
        const dim = [0, 1].map((i) => photon(s, 120 + i * 160, 200, { color: C.blue, waves: 3, len: 100, visible: false }));
        const bright = [0, 1, 2, 3, 4].map((i) => photon(s, 110 + (i % 3) * 120, 300 + Math.floor(i / 3) * 70, { color: C.blue, waves: 3, len: 100, visible: false }));
        const dimLab = s.tex(`\\text{dim: few } e^-,\\ K_{\\max} = ${fx(KE450)}\\ \\text{eV}`, { x: 305, y: 145, size: 30, visible: false });
        const brLab = s.tex(`\\text{bright: many } e^-,\\ K_{\\max} = ${fx(KE450)}\\ \\text{eV}`, { x: 305, y: 470, size: 30, visible: false });
        const red = photon(s, 720, 200, { color: C.red, waves: 2, len: 110, visible: false });
        const uv = photon(s, 720, 320, { color: C.purple, waves: 4, len: 110, visible: false });
        const redLab = s.tex(`${fx(photonEV(700))}\\ \\text{eV}:\\ \\text{none}`, { x: 720, y: 248, size: 30, visible: false });
        const uvLab = s.tex(`${fx(photonEV(350))}\\ \\text{eV}:\\ K_{\\max} = ${fx(KE350)}\\ \\text{eV}`, { x: 720, y: 368, size: 30, color: C.green, visible: false });
        const manyRed = [0, 1, 2, 3].map((i) => photon(s, 630 + (i % 2) * 120, 440 + Math.floor(i / 2) * 60, { color: C.red, waves: 2, len: 90, visible: false }));
        const never = s.tex('\\text{still } 0', { x: 860, y: 470, size: 32, color: C.red, visible: false });
        return { head, dim, bright, dimLab, brLab, red, uv, redLab, uvLab, manyRed, never };
      },
      steps: [
        { say: 'So, intensity counts photons, and frequency prices them.', do: (s, o) => o.head.write() },
        {
          say: 'Brighter light of the same color means more photons per second, so more electrons, each with the same maximum energy.',
          do: async (s, o) => {
            await s.all(...o.dim.map((p) => p.fadeIn()), o.dimLab.fadeIn());
            await s.all(...o.bright.map((p) => p.fadeIn()), o.brLab.fadeIn());
          },
        },
        {
          say: 'Higher frequency means more energy per photon, so faster electrons.',
          do: async (s, o) => {
            await s.all(o.red.fadeIn(), o.redLab.fadeIn());
            await s.all(o.uv.fadeIn(), o.uvLab.fadeIn());
          },
        },
        {
          say: "Brightness never makes up for a photon that's individually too weak.",
          do: async (s, o) => {
            await s.stagger(o.manyRed.map((p) => () => p.fadeIn()), 150);
            await o.never.fadeIn();
          },
        },
      ],
    },
    {
      id: 'stopping-intensity',
      kind: 'try',
      title: 'Double the intensity',
      say: 'What does intensity do to the stopping potential?',
      prompt: 'Light above the threshold frequency gives a stopping potential of 1.2 V. You double the intensity and keep the frequency. The stopping potential becomes:',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: '1.2 V (unchanged)', why: 'Right: $V_0$ measures $K_{\\max} = hf - \\phi$, which depends only on the frequency and the metal.' },
        { id: 'double', label: '2.4 V', why: 'That treats intensity as energy per electron. Doubling intensity doubles the number of photons, so the current doubles, not $K_{\\max}$.' },
        { id: 'root', label: '1.7 V ($\\sqrt2$ times larger)', why: 'That reads $V_0$ like a wave amplitude ($I \\propto E^2$). Each electron still gets one photon of energy $hf$.' },
        { id: 'half', label: '0.6 V', why: 'Nothing about more photons makes each electron slower: $K_{\\max}$ is unchanged.' },
      ],
      hint: 'Which quantity does the stopping potential measure, and what does it depend on?',
      solution: [
        'The stopping potential is the reverse voltage that just stops the fastest electrons: $eV_0 = K_{\\max}$.',
        'Each electron absorbs one photon, so $K_{\\max} = hf - \\phi$ depends only on the frequency and the metal, not on how many photons arrive.',
        'Doubling the intensity at fixed $f$ doubles the number of photons per second, so the **current** doubles, but each electron still gets the same $hf$: $eV_0$ stays 1.2 eV, so $V_0 = 1.2$ V.',
        'Check: only changing $f$ (or the metal) moves $V_0$; that is exactly what the wave picture got wrong.',
      ],
    },
    {
      id: 'classic-mistake',
      title: 'The classic mistake',
      scene(s) {
        const wrong = s.tex('\\text{brighter light} \\Rightarrow \\text{faster electrons}', { x: 480, y: 110, size: 40, visible: false });
        const right1 = s.tex('\\text{intensity: how many } e^-\\ (\\text{current})', { x: 480, y: 230, size: 36, visible: false });
        const right2 = s.tex('K_{\\max},\\ V_0:\\ \\text{only } f \\text{ and } \\phi', { x: 480, y: 300, size: 40, color: C.green, visible: false });
        const units = s.tex('hf\\,(\\text{eV}) - \\phi\\,(\\text{eV}) = K_{\\max}\\,(\\text{eV})', { x: 480, y: 420, size: 38, visible: false });
        const units2 = s.tex(`\\text{e.g. } ${fx(KE450)}\\ \\text{eV} \\;\\Rightarrow\\; V_0 = ${fx(KE450)}\\ \\text{V}`, { x: 480, y: 490, size: 38, color: C.green, visible: false });
        return { wrong, right1, right2, units, units2 };
      },
      steps: [
        {
          say: 'A classic mistake: saying more intense light gives faster electrons, or dim light gives slower ones.',
          do: async (s, o) => {
            await o.wrong.write();
            await s.strike(o.wrong, { color: 'yellow' });
          },
        },
        {
          say: 'Intensity only changes how many electrons. The maximum energy, and the stopping potential, depend only on the frequency and the work function.',
          do: async (s, o) => {
            await o.right1.fadeIn();
            await o.right2.write();
          },
        },
        {
          say: 'And watch units: if $hf${h f} is in electron-volts, the kinetic energy comes out in electron-volts, and the stopping potential in volts is the same number.',
          do: async (s, o) => {
            await o.units.write();
            await o.units2.fadeIn();
          },
        },
      ],
    },
    {
      id: 'which-lamps',
      kind: 'try',
      title: 'Which lamps work?',
      say: 'Pick every lamp that frees electrons from zinc.',
      prompt: `Select **every** lamp that will eject electrons from zinc ($\\phi = ${fx(ZINC.phi)}$ eV).`,
      figure(s) {
        lampsFigure(s);
      },
      answer: { type: 'multi', value: LAMP_ANSWER },
      choices: LAMPS.map((l, i) => ({
        id: l.id,
        label: `${String.fromCharCode(65 + i)}: ${l.nm} nm (${l.note})`,
        why: photonEV(l.nm) > ZINC.phi
          ? `Yes: ${fx(photonEV(l.nm))} eV per photon is more than ${fx(ZINC.phi)} eV, dim or not.`
          : `No: ${fx(photonEV(l.nm))} eV per photon is less than ${fx(ZINC.phi)} eV, however bright the lamp.`,
      })),
      hint: `Convert each wavelength to a photon energy with $E \\approx 1240/\\lambda$ and compare with $${fx(ZINC.phi)}$ eV. Ignore the brightness.`,
      solution: [
        'Asked: which lamps free *any* electrons. One electron absorbs one photon, so what matters is the energy of a single photon, not the brightness.',
        `Condition: $hc/\\lambda > \\phi = ${fx(ZINC.phi)}$ eV, i.e. $\\lambda < \\lambda_0 = 1240/${fx(ZINC.phi)} = ${Math.round(thresholdNM(ZINC.phi))}$ nm.`,
        `Photon energies ($1240/\\lambda$): ${LAMPS.map((l) => `${l.nm} nm → ${fx(photonEV(l.nm))} eV`).join(', ')}.`,
        `Only the ${LAMP_ANSWER.length} **ultraviolet** lamps exceed ${fx(ZINC.phi)} eV, so they work, dim or not (dim just means fewer electrons). The very bright red lamp sends many photons, but each one is too weak.`,
      ],
    },
    {
      id: 'double-frequency',
      kind: 'try',
      title: 'Double the frequency',
      say: 'A ratio question that catches many people.',
      prompt: `Light of ${DF.nm1} nm ejects electrons from sodium ($\\phi = ${fx(PHI)}$ eV). You switch to ${DF.nm2} nm, doubling the frequency. What happens to $K_{\\max}$?`,
      answer: { type: 'choice', value: DF_ANSWER },
      choices: [
        { id: 'double', label: 'It exactly doubles', why: '$K_{\\max}$ is not proportional to $f$: the work function is subtracted from $hf$, not scaled with it.' },
        { id: 'more', label: 'It more than doubles', why: `Right: $hf$ doubles but $\\phi$ stays, so $K_{\\max}$ goes from ${fx(DF_K1)} to ${fx(DF_K2)} eV, about ${fx(DF_RATIO, 1)} times.` },
        { id: 'less', label: 'It less than doubles', why: 'That would be true if something were added to $hf$; the work function is subtracted, which makes the relative change bigger.' },
        { id: 'same', label: 'It stays the same', why: 'That is what intensity does. Frequency sets the energy of each photon, so $K_{\\max}$ grows.' },
      ],
      hint: 'Write $K_1 = hf - \\phi$ and $K_2 = 2hf - \\phi$. Is $K_2$ bigger or smaller than $2K_1$?',
      solution: [
        `Halving the wavelength (${DF.nm1} → ${DF.nm2} nm) doubles $f = c/\\lambda$, so each photon carries twice the energy. Asked: the factor on $K_{\\max}$.`,
        '$K_{\\max} = hf - \\phi$ is a straight line in $f$ that does **not** pass through the origin, so it is not proportional to $f$.',
        `At ${DF.nm1} nm: $hf = 1240/${DF.nm1} = ${fx(photonEV(DF.nm1))}$ eV, so $K_1 = ${fx(photonEV(DF.nm1))} - ${fx(PHI)} = ${fx(DF_K1)}$ eV. At ${DF.nm2} nm: $hf = 1240/${DF.nm2} = ${fx(photonEV(DF.nm2))}$ eV, so $K_2 = ${fx(photonEV(DF.nm2))} - ${fx(PHI)} = ${fx(DF_K2)}$ eV.`,
        `Ratio $K_2/K_1 = ${fx(DF_K2)}/${fx(DF_K1)} = ${fx(DF_RATIO)}$.`,
        `Check in general: $K_2 = 2hf - \\phi = 2(hf - \\phi) + \\phi = 2K_1 + \\phi > 2K_1$, because the work function is paid only once.`,
      ],
    },
    {
      id: 'longest-threshold',
      kind: 'try',
      title: 'Longest threshold wavelength',
      say: 'Rank the metals by their threshold.',
      prompt: `Work functions: ${METALS.map((m) => `${m.name.toLowerCase()} ${fx(m.phi)} eV`).join(', ')}. Which metal still emits electrons under the **longest** wavelength of light?`,
      answer: { type: 'choice', value: LONGEST },
      choices: METALS.map((m) => ({
        id: m.id,
        label: m.name,
        why: m.id === LONGEST
          ? `Right: the smallest work function gives the longest threshold, $\\lambda_0 = 1240/${fx(m.phi)} = ${Math.round(thresholdNM(m.phi))}$ nm.`
          : `Its threshold is $\\lambda_0 = 1240/${fx(m.phi)} = ${Math.round(thresholdNM(m.phi))}$ nm. ${m.phi > PHI ? 'A bigger work function needs more energetic, so shorter-wavelength, photons.' : ''}`,
      })),
      hint: 'The threshold wavelength is $\\lambda_0 = hc/\\phi$. Which $\\phi$ makes it largest?',
      solution: [
        'Longer wavelength means weaker photons, so we want the metal that still accepts the weakest photon: the one with the longest threshold wavelength $\\lambda_0$.',
        'At threshold the photon just pays the work function: $hc/\\lambda_0 = \\phi$, so $\\lambda_0 = hc/\\phi$: the smaller $\\phi$, the longer $\\lambda_0$.',
        `Thresholds ($1240/\\phi$): ${METALS.map((m) => `${m.name.toLowerCase()} ${Math.round(thresholdNM(m.phi))} nm`).join(', ')}.`,
        `Sodium, with the smallest work function, has the longest threshold (${Math.round(thresholdNM(PHI))} nm, green light). Check: that is why alkali metals make photocathodes for visible light, while platinum needs ultraviolet.`,
      ],
    },
    {
      id: 'photon-count',
      kind: 'try',
      title: 'Same power, which color?',
      say: 'Count the photons in two beams of equal power.',
      prompt: 'A red laser (650 nm) and a blue laser (450 nm) both emit 1.0 mW. Which emits more photons per second, and by about what factor?',
      answer: { type: 'choice', value: RATE_ANSWER },
      choices: [
        { id: 'red', label: `Red, about ${fx(RATE_RATIO)} times more`, why: `Right: same power, but each red photon carries less energy, so it takes more of them: $650/450 = ${fx(RATE_RATIO)}$.` },
        { id: 'blue', label: `Blue, about ${fx(RATE_RATIO)} times more`, why: 'Blue photons are the energetic ones, so equal power means **fewer** blue photons.' },
        { id: 'equal', label: 'The same: equal power means equal photons', why: 'Power is photons per second times the energy of each. The energies differ, so the counts do too.' },
        { id: 'red-sq', label: `Red, about ${fx(RATE_RATIO ** 2)} times more`, why: 'Photon energy is proportional to $1/\\lambda$, not $1/\\lambda^2$: the ratio is $650/450$.' },
      ],
      hint: 'Photons per second $= P/E_{\\text{photon}}$, with $E = hc/\\lambda$.',
      solution: [
        'Asked: which beam delivers more photons per second at the same power, and the factor.',
        'Power is (photons per second) × (energy of each), so $N = P/E = P/(hc/\\lambda) = P\\lambda/hc$: at fixed power, $N \\propto \\lambda$.',
        `For 1.0 mW: red $E = 1240/650 = ${fx(photonEV(650))}$ eV, $N = ${fx(RATE_RED / 1e15)}\\times 10^{15}$/s; blue $E = 1240/450 = ${fx(photonEV(450))}$ eV, $N = ${fx(RATE_BLUE / 1e15)}\\times 10^{15}$/s.`,
        `Ratio $N_{\\text{red}}/N_{\\text{blue}} = \\lambda_{\\text{red}}/\\lambda_{\\text{blue}} = 650/450 = ${fx(RATE_RATIO)}$.`,
        'Check: the red beam sends more photons, each weaker, so the products (the powers) come out equal.',
      ],
    },
    {
      id: 'pe-chain',
      kind: 'blanks',
      title: 'Calcium under ultraviolet',
      say: 'Fill in the chain from wavelength to stopping potential.',
      prompt: `Light of ${BL.nm} nm falls on calcium ($\\phi = ${fx(CALCIUM.phi)}$ eV). Use $hc = 1240$ eV·nm; give each number to two decimals (one for the wavelength).`,
      lines: [
        [{ tex: `E = \\dfrac{1240}{${BL.nm}} = \\blank{e}\\ \\text{eV}`, blanks: { e: { answer: { type: 'number', value: BL_E, tol: 0.02 } } } }],
        [{ tex: `K_{\\max} = E - ${fx(CALCIUM.phi)} = \\blank{k}\\ \\text{eV}`, blanks: { k: { answer: { type: 'number', value: BL_K, tol: 0.02 } } } }],
        [{ tex: 'V_0 = \\blank{v}\\ \\text{V}', blanks: { v: { answer: { type: 'number', value: BL_K, tol: 0.02 }, hint: '$eV_0 = K_{\\max}$: the same number in volts.' } } }],
        [{ tex: `\\lambda_0 = \\dfrac{1240}{${fx(CALCIUM.phi)}} = \\blank{l}\\ \\text{nm}`, blanks: { l: { answer: { type: 'number', value: BL_L0, tol: 1 } } } }],
      ],
      solution: [
        `Photon energy: $E = hc/\\lambda = 1240\\ \\text{eV·nm}/${BL.nm}\\ \\text{nm} = ${fx(BL_E)}$ eV, above $\\phi = ${fx(CALCIUM.phi)}$ eV, so electrons come out.`,
        `One photon per electron, $\\phi$ paid to escape: $K_{\\max} = E - \\phi = ${fx(BL_E)} - ${fx(CALCIUM.phi)} = ${fx(BL_K)}$ eV.`,
        `The reverse voltage stops them when $eV_0 = K_{\\max}$; an energy of ${fx(BL_K)} eV divided by $e$ is ${fx(BL_K)} V, so $V_0 = ${fx(BL_K)}$ V.`,
        `Threshold: a photon that just pays $\\phi$ has $\\lambda_0 = 1240/${fx(CALCIUM.phi)} = ${fx(BL_L0, 1)}$ nm. Light longer than that frees no electrons from calcium.`,
        `Check: ${BL.nm} nm < ${fx(BL_L0, 0)} nm, consistent with electrons being ejected.`,
      ],
    },
    {
      id: 'stopping-workout',
      kind: 'workout',
      title: 'Stopping potential',
      say: 'A numeric problem: find the stopping potential, every line.',
      ...stoppingItem({ id: 'calcium', nm: 365 }),
      rubric: [
        'Converted the wavelength to a photon energy in eV.',
        'Checked the photon energy exceeds the work function, then subtracted it.',
        'Used $eV_0 = K_{\\max}$ and gave $V_0$ in volts.',
      ],
      generate(rand) {
        for (;;) {
          const id = rand.pick(METALS.map((m) => m.id));
          const nm = rand.int(15, 60) * 5;
          const K = kMax(freqOf(nm), metal(id).phi);
          if (K >= 0.3 && K <= 3.5) return stoppingItem({ id, nm });
        }
      },
    },
    {
      id: 'speed-workout',
      kind: 'workout',
      title: 'How fast is the fastest electron?',
      say: 'Now turn the kinetic energy into a speed.',
      prompt: `Ultraviolet light of ${SP.nm} nm hits sodium ($\\phi = ${fx(PHI)}$ eV). Using $hc = 1240$ eV·nm, $e = 1.602\\times 10^{-19}$ J/eV and $m_e = 9.11\\times 10^{-31}$ kg, find the speed of the fastest ejected electrons **in km/s**.`,
      answer: { type: 'number', value: SP_V, tol: SP_V * 0.015 },
      hints: [
        'Fastest electron = $K_{\\max}$; find it in eV with $hc/\\lambda - \\phi$, then turn kinetic energy into speed.',
        `$K_{\\max} = 1240/${SP.nm} - ${fx(PHI)} = ${fx(SP_K)}$ eV. Convert to joules before using $m_e$ in kg.`,
        `$K = ${fx(SP_K)} \\times 1.602\\times 10^{-19}$ J; then $v = \\sqrt{2K/m_e}$ (non-relativistic is fine for a few eV).`,
      ],
      solution: [
        'Asked: the speed of the fastest photoelectrons, so we need $K_{\\max}$ and then $K = \\tfrac12 m_e v^2$.',
        `$E = 1240/${SP.nm} = ${fx(photonEV(SP.nm))}$ eV, so $K_{\\max} = E - \\phi = ${fx(photonEV(SP.nm))} - ${fx(PHI)} = ${fx(SP_K)}$ eV.`,
        `In joules: $K = ${fx(SP_K)} \\times 1.602\\times 10^{-19} = ${fx((SP_K * E_CHARGE) / 1e-19, 3)}\\times 10^{-19}$ J.`,
        `$v = \\sqrt{\\dfrac{2K}{m_e}} = \\sqrt{\\dfrac{2(${fx((SP_K * E_CHARGE) / 1e-19, 3)}\\times 10^{-19})}{9.11\\times 10^{-31}}} = ${fx(SP_V * 1000 / 1e5, 2)}\\times 10^{5}$ m/s $= ${Math.round(SP_V)}$ km/s.`,
        'Fast, but well under 1% of $c$, so the non-relativistic formula is fine.',
      ],
      rubric: [
        'Found $K_{\\max}$ in eV from $hc/\\lambda - \\phi$.',
        'Converted eV to J before using $m_e$ in kg.',
        'Took $v = \\sqrt{2K/m_e}$ and reported km/s.',
      ],
    },
    {
      id: 'rate-workout',
      kind: 'workout',
      title: 'Photons in a laser beam',
      say: 'How many photons does a laser pointer send each second?',
      prompt: `A green laser pointer emits $${LR.mW}.0$ mW at $${LR.nm}$ nm. Using $hc = 1240$ eV·nm and $1\\ \\text{eV} = 1.602\\times 10^{-19}$ J, how many photons does it emit per second, **in units of $10^{15}$ photons/s**?`,
      answer: { type: 'number', value: LR_RATE, tol: LR_RATE * 0.015 },
      hints: [
        'Power is energy per second; each photon carries a fixed energy, so photons per second $=$ power / energy per photon.',
        `Energy of one photon: $1240/${LR.nm}$ eV, converted to joules with $1.602\\times 10^{-19}$ J/eV. Power in W: $${LR.mW}.0\\times 10^{-3}$ J/s.`,
        `$N = ${LR.mW}.0\\times 10^{-3} / (${fx((LR_E * E_CHARGE) / 1e-19, 3)}\\times 10^{-19})$ per second; then divide by $10^{15}$.`,
      ],
      solution: [
        'Asked: photons per second, $N = P/E_{\\text{photon}}$, since each second the beam carries $P$ joules in lumps of $E_{\\text{photon}}$.',
        `One photon: $E = 1240/${LR.nm} = ${fx(LR_E, 3)}$ eV $= ${fx(LR_E, 3)}\\times 1.602\\times 10^{-19} = ${fx((LR_E * E_CHARGE) / 1e-19, 3)}\\times 10^{-19}$ J.`,
        `Rate: $N = \\dfrac{P}{E} = \\dfrac{${LR.mW}.0\\times 10^{-3}\\ \\text{J/s}}{${fx((LR_E * E_CHARGE) / 1e-19, 3)}\\times 10^{-19}\\ \\text{J}} = ${fx(LR_RATE / 10, 2)}\\times 10^{16}$ photons/s.`,
        `In units of $10^{15}$/s: $${fx(LR_RATE, 1)}$. Even a weak beam is an enormous stream of photons, which is why light looks continuous.`,
      ],
      rubric: [
        'Found the energy of one photon in joules.',
        'Divided the power (in W = J/s) by the photon energy.',
        'Reported the count in units of $10^{15}$ per second.',
      ],
    },
    // ------------------------------------------------ momentum, Compton, duality
    {
      id: 'momentum',
      title: 'Photon momentum',
      scene(s) {
        const ph = photon(s, 160, 230, { color: C.green, waves: 3, visible: false });
        const p = s.arrow(240, 230, 400, 230, { color: C.ink, width: 6, visible: false });
        const pLab = s.tex('\\vec p', { x: 320, y: 190, size: 34, visible: false });
        const zero = s.tex('m = 0', { x: 160, y: 300, size: 34, color: C.muted, visible: false });
        const pres = s.tex('\\text{radiation pressure} = \\text{photons} \\times p', { x: 660, y: 120, size: 32, visible: false });
        const eq = s.tex('p = \\dfrac{h}{\\lambda} = \\dfrac{E}{c}', { x: 660, y: 240, size: 48, visible: false });
        const num = s.tex(`500\\ \\text{nm}:\\ p = ${fx(P_GREEN / 1e-27, 1)}\\times 10^{-27}\\ \\text{kg}\\cdot\\text{m/s}`, { x: 480, y: 400, size: 34, color: C.green, visible: false });
        const xray = photon(s, 300, 500, { color: C.purple, waves: 8, len: 120, visible: false });
        const xLab = s.tex('\\text{X-ray: kicks electrons}', { x: 560, y: 500, size: 32, anchor: [0, 0.5], visible: false });
        return { ph, p, pLab, zero, pres, eq, num, xray, xLab };
      },
      steps: [
        {
          say: 'Photons also carry momentum, even though they have no mass.',
          do: async (s, o) => {
            await s.all(o.ph.fadeIn(), o.zero.fadeIn());
            await s.all(o.p.draw(), o.pLab.fadeIn());
          },
        },
        { say: "That's what radiation pressure was, counted photon by photon.", do: (s, o) => o.pres.fadeIn() },
        { say: 'The momentum is $p = h/\\lambda${h over lambda}, or $E/c${E over c}.', do: (s, o) => o.eq.write() },
        {
          say: "Shorter wavelength, more momentum. For visible light it's tiny, around ten to the minus twenty-seven kilogram meters per second, but X-ray photons carry enough to knock electrons around.",
          do: async (s, o) => {
            await o.num.fadeIn();
            await s.all(o.xray.fadeIn(), o.xLab.fadeIn());
          },
          hold: 2500,
        },
      ],
    },
    {
      id: 'compton',
      title: 'Compton scattering',
      scene(s) {
        const el = s.dot(440, 300, { r: 13, color: C.blue, visible: false });
        const inc = photon(s, 120, 300, { color: C.purple, waves: 5, len: 130, visible: false });
        const out = photon(s, 440, 300, { color: C.purple, waves: 3, len: 130, angle: 40, visible: false });
        const v = s.arrow(452, 312, 600, 430, { color: C.green, width: 5, visible: false });
        const vLab = s.tex('v', { x: 620, y: 412, size: 32, color: C.green, visible: false });
        const theta = s.tex('\\theta', { x: 540, y: 270, size: 32, visible: false });
        const axis = s.line(440, 300, 700, 300, { color: C.muted, width: 2, dash: true, visible: false });
        const year = s.tex('\\text{Compton, 1923}', { x: 220, y: 90, size: 34, color: C.muted, visible: false });
        const law = s.tex('\\Delta\\lambda = \\dfrac{h}{m_e c}(1 - \\cos\\theta)', { x: 700, y: 100, size: 40, visible: false });
        const max = s.tex(`\\Delta\\lambda_{\\max} = \\dfrac{2h}{m_e c} = ${fx(COMPTON_MAX)}\\ \\text{pm}`, { x: 480, y: 478, size: 34, color: C.green, visible: false });
        const pct = s.tex(`0.1\\ \\text{nm X-ray: } ${Math.round(COMPTON_XRAY_PCT)}\\%\\qquad 500\\ \\text{nm: } 0.001\\%`, { x: 480, y: 553, size: 30, color: C.muted, visible: false });
        return { el, inc, out, v, vLab, theta, axis, year, law, max, pct };
      },
      steps: [
        {
          say: 'Compton scattering, in nineteen twenty-three, showed this directly.',
          do: async (s, o) => {
            await s.all(o.year.fadeIn(), o.el.fadeIn(), o.inc.fadeIn());
          },
        },
        {
          say: 'X-rays bouncing off electrons come out with a longer wavelength, exactly as if a photon collided with an electron like two billiard balls, and handed it some energy and momentum.',
          do: async (s, o) => {
            await o.inc.travel(440, 300, { duration: 900, fade: true });
            o.out.show();
            await s.all(o.out.travel(560, 200, { duration: 900 }), o.el.moveTo(600, 430, { duration: 900 }));
            await s.all(o.v.draw(), o.vLab.fadeIn(), o.axis.fadeIn(), o.theta.fadeIn());
          },
          hold: 2500,
        },
        {
          say: "The shift is at most about five picometers. That's negligible for visible light, but a few percent for X-rays, which is why it shows up there.",
          do: async (s, o) => {
            await o.law.write();
            await o.max.fadeIn();
            await o.pct.fadeIn();
          },
          hold: 2500,
        },
      ],
    },
    {
      id: 'compton-angle',
      kind: 'try',
      title: 'Biggest Compton shift',
      say: 'Which way does the most-shifted photon go?',
      prompt: 'X-rays scatter off free electrons. At which scattering angle is the scattered wavelength **longest**?',
      answer: { type: 'choice', value: ANGLE_ANSWER },
      choices: ANGLES.map((d, i) => ({
        id: `a${d}`,
        label: `$\\theta = ${d}^\\circ$`,
        why: `a${d}` === ANGLE_ANSWER
          ? `Right: straight back, $1 - \\cos 180^\\circ = 2$, the largest shift, ${fx(SHIFT_PM[i])} pm: the photon hands the electron the most momentum.`
          : `There $1 - \\cos\\theta = ${fx(1 - Math.cos((d * Math.PI) / 180))}$, a shift of ${fx(SHIFT_PM[i])} pm. ${d === 0 ? 'Going straight on, the photon barely touched the electron.' : 'Backscattering gives more.'}`,
      })),
      hint: '$\\Delta\\lambda = \\dfrac{h}{m_e c}(1 - \\cos\\theta)$: where is $1 - \\cos\\theta$ largest?',
      solution: [
        'The scattered wavelength is $\\lambda\' = \\lambda + \\Delta\\lambda$, so the longest one is where the Compton shift is biggest.',
        `Compton's formula (energy and momentum conserved in a photon–electron collision): $\\Delta\\lambda = \\dfrac{h}{m_e c}(1 - \\cos\\theta)$, with $h/m_e c = ${fx(COMPTON * 1e12)}$ pm. It grows from 0 at $\\theta = 0$ to its maximum at $\\theta = 180^\\circ$, where $1 - \\cos\\theta = 2$.`,
        `Shifts: ${ANGLES.map((d, i) => `${d}°: ${fx(SHIFT_PM[i])} pm`).join(', ')}.`,
        'Check: a head-on bounce reverses the photon, transferring the most momentum to the electron, so the photon loses the most energy and its wavelength grows the most.',
      ],
    },
    {
      id: 'duality',
      title: 'Wave-particle duality',
      scene(s) {
        const wall = s.path('M300 60V250M300 280V320M300 350V540', { color: C.ink, width: 8, visible: false });
        const screen = s.line(760, 60, 760, 540, { color: C.muted, width: 4, visible: false });
        const src = s.dot(100, 300, { r: 14, color: C.yellow, visible: false });
        const waveArcs = s.group(...[60, 120, 180].map((r) => s.path(`M${300 + r * 0.2} ${265 - r}A${r} ${r} 0 0 1 ${300 + r * 0.2} ${335 + r}`, { color: C.yellow, width: 2, opacity: 0.6, visible: false })));
        const left = s.tex('\\text{wave: interference}', { x: 520, y: 55, size: 30, color: C.muted, visible: false });
        const right = s.tex('\\text{lump: one dot}', { x: 520, y: 545, size: 30, color: C.muted, visible: false });
        const batches = [12, 90, 520].map((n, b) => {
          const pts = slitHits(n, 11 + b).map(([u, r]) => [775 + r * 110, 300 + u * 230]);
          return s.path(dotsPath(pts), { color: C.yellow, fill: C.yellow, width: 0, visible: false });
        });
        const ph = photon(s, 130, 300, { waves: 3, len: 70, visible: false });
        return { wall, screen, src, waveArcs, left, right, batches, ph };
      },
      steps: [
        {
          say: 'So which is light: a wave, or a stream of particles? Both descriptions are needed, and each experiment picks one.',
          do: async (s, o) => {
            await s.all(o.wall.draw(), o.screen.draw(), o.src.fadeIn());
          },
        },
        {
          say: 'Interference and diffraction need waves. Emission and absorption happen one photon at a time.',
          do: async (s, o) => {
            await s.all(o.waveArcs.fadeIn(), o.left.fadeIn());
            o.ph.show();
            await o.ph.travel(740, 300, { duration: 900, fade: true });
            await s.all(o.batches[0].fadeIn(), o.right.fadeIn());
          },
        },
        {
          say: 'The modern statement, wave-particle duality, is that the wave tells you where photons are likely to land, and each one lands as a single lump.',
          do: (s, o) => o.batches[1].fadeIn({ duration: 1500 }),
        },
        {
          say: 'Fire photons one at a time through a double slit, and the dots slowly build up the interference pattern.',
          do: (s, o) => o.batches[2].fadeIn({ duration: 2500 }),
        },
      ],
    },
    // ------------------------------------------------ practice
    {
      id: 'derive-stopping',
      kind: 'workout',
      title: 'Deriving the stopping-potential line',
      say: 'Derive the straight line an experimenter measures.',
      prompt: 'One photon of frequency $f$ frees an electron from a metal of work function $\\phi$. Using energy conservation, derive $eV_0 = hf - \\phi$ for the stopping potential, and show that a graph of $V_0$ against $f$ is a straight line. Give its slope, its $f$-intercept and its $V_0$-intercept, and say which are the same for every metal.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'The fastest electron gets $hf$ and spends exactly $\\phi$ escaping.',
        'Across a reverse voltage $V_0$, an electron loses $eV_0$ of kinetic energy; "just stopped" means it arrives with zero.',
      ],
      solution: [
        'Absorbing one photon gives the electron energy $hf$. Escaping costs at least $\\phi$, so the fastest electrons leave with $K_{\\max} = hf - \\phi$.',
        'Moving against the reverse voltage $V_0$ the electron loses kinetic energy $eV_0$. The fastest electrons are just stopped when $eV_0 = K_{\\max}$, so $eV_0 = hf - \\phi$.',
        'Divide by $e$: $V_0 = \\dfrac{h}{e}f - \\dfrac{\\phi}{e}$, a straight line in $f$.',
        `Slope $h/e = ${fx(H / E_CHARGE / 1e-15)}\\times 10^{-15}$ V·s, the same for every metal (that is how Millikan measured $h$). $V_0$-intercept $-\\phi/e$; $f$-intercept $f_0 = \\phi/h$, the threshold. Both depend on the metal.`,
      ],
      rubric: [
        'Used one photon per electron: energy $hf$ in, $\\phi$ spent to escape.',
        'Set the work done by the reverse voltage, $eV_0$, equal to $K_{\\max}$.',
        'Rearranged to $V_0 = (h/e)f - \\phi/e$ and named slope $h/e$ (universal) and intercepts $-\\phi/e$, $\\phi/h$ (metal-dependent).',
      ],
    },
    {
      id: 'explain-photons',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the photon picture in your own words.',
      prompt: 'A friend says: "Light is a wave, so a bright enough red lamp must eventually knock electrons out of any metal." Explain what actually happens and why, and what the photoelectric effect tells us about light.',
      points: [
        'Light delivers energy in photons of $E = hf = hc/\\lambda$; one electron absorbs one whole photon.',
        'An electron escapes only if $hf > \\phi$; below the threshold $f_0 = \\phi/h$ nothing comes out, however bright the light.',
        'Intensity sets the number of photons (the current); frequency sets $K_{\\max} = hf - \\phi = eV_0$.',
        'There is no delay at low intensity: emission is instant, which a spread-out wave cannot explain.',
        'Light still interferes and diffracts: the wave says where photons land, each arrives as a lump (wave-particle duality).',
      ],
    },
  ],
};
