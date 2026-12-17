import { C } from '../../lectern/src/core/stage.js';
import {
  pathDifference, twoWaveI, doubleSlitI, brightAngle, fringeSpacing, screenPointForPath, thinFilm, reinforced,
  inMedium, fringeY, slitSeparation, fringeKind, filmThickness,
} from '../model/optics.js';
import { wave, waveStack, doubleSlit, slitPaths, fringeStrip, intensityPanel, filmStack, rippleTank } from '../lib/waves.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');
const mm = (m) => m * 1000;
const deg = (r) => (r * 180) / Math.PI;

// worked double-slit example (green light), and its red-light comparison
const EX = { lam: 550e-9, d: 0.15e-3, L: 1.5 };
const EX_DY = mm(fringeSpacing(EX.lam, EX.L, EX.d)); // 5.5 mm
const EX_TH = deg(brightAngle(1, EX.lam, EX.d)); // ~0.21 deg
const EX_RED = mm(fringeSpacing(650e-9, EX.L, EX.d)); // 6.5 mm

// fringe-spacing beat: three configurations on the same panel (y in mm)
const PAN = [
  { lam: 550e-9, d: 0.15e-3 },
  { lam: 700e-9, d: 0.15e-3 },
  { lam: 700e-9, d: 0.3e-3 },
].map((c) => ({ ...c, I: (y) => doubleSlitI(Math.atan(y / 1000 / EX.L), c.lam, c.d), dy: mm(fringeSpacing(c.lam, EX.L, c.d)) }));

// path-walk figure (stage px): slits 200 apart, screen 400 away, lambda 30
const PW = { x: 110, cy: 300, d: 200, L: 400, lam: 30 };
const PW_S1 = [PW.x, PW.cy - PW.d / 2];
const PW_S2 = [PW.x, PW.cy + PW.d / 2];
const PW_K = [0, 0.5, 1, 1.5, 2];
const PW_P = PW_K.map((k) => [PW.x + PW.L, PW.cy - (k ? screenPointForPath(k * PW.lam, PW.d, PW.L) : 0)]);
const pwI = (y) => twoWaveI(pathDifference(PW_S1, PW_S2, [PW.x + PW.L, y]), PW.lam);

// thin films
const SOAP = { n1: 1, nf: 1.33, n3: 1 };
const COAT = { n1: 1, nf: 1.38, n3: 1.5 };
const SOAP_120 = reinforced({ ...SOAP, t: 120e-9 }).map((l) => l * 1e9); // ~638 nm
const SOAP_250 = reinforced({ ...SOAP, t: 250e-9 }).map((l) => l * 1e9); // ~443 nm
const AR = filmThickness({ ...COAT, lambda: 550e-9, want: 'dark', k: 1 }) * 1e9; // ~99.6 nm
const AR_FLIPS = thinFilm({ ...COAT, t: 0, lambda: 1 }).flips;
const SOAP_FLIPS = thinFilm({ ...SOAP, t: 0, lambda: 1 }).flips;
const BLACK_I = thinFilm({ ...SOAP, t: 1e-9, lambda: 550e-9 }).I;
const reflect = (film, tnm) => (nm) => thinFilm({ ...film, t: tnm * 1e-9, lambda: nm * 1e-9 }).I;

// carried quiz: spacing
const Q_SP = mm(fringeSpacing(600e-9, 1.5, 0.2e-3)); // 4.5 mm
const RB_RATIO = fringeSpacing(650e-9, 1, 1) / fringeSpacing(450e-9, 1, 1);

// carried quiz: which point is dark (figure px: slits 240 apart, screen 600 away, lambda 80)
const QF = { x: 120, cy: 300, d: 240, L: 600, lam: 80 };
const Q_S1 = [QF.x, QF.cy - QF.d / 2];
const Q_S2 = [QF.x, QF.cy + QF.d / 2];
const Q_PTS = [
  { id: 'A', k: 1, side: -1 },
  { id: 'B', k: 0.5, side: -1 },
  { id: 'C', k: 0, side: 1 },
  { id: 'D', k: 1, side: 1 },
].map((c) => {
  const y = QF.cy + c.side * (c.k ? screenPointForPath(c.k * QF.lam, QF.d, QF.L) : 0);
  const P = [QF.x + QF.L, y];
  const delta = Math.abs(pathDifference(Q_S1, Q_S2, P));
  return { ...c, P, delta, kind: fringeKind(delta, QF.lam, 1e-6).kind };
});
const Q_DARK = Q_PTS.find((c) => c.kind === 'dark').id;

// new try: path difference reasoning
const HO = { lam: 600e-9, delta: 1.5e-6 };
const HO_KIND = fringeKind(HO.delta, HO.lam, 1e-6); // k = 2.5, dark

// new try: halve d
const HALF_RATIO = fringeSpacing(550e-9, 1, 0.1e-3) / fringeSpacing(550e-9, 1, 0.2e-3); // 2
// new try: in water
const WATER_N = 1.33;
const WATER_RATIO = fringeSpacing(inMedium(550e-9, WATER_N), 1, 0.2e-3) / fringeSpacing(550e-9, 1, 0.2e-3);
// new try: rank three setups by fringe spacing
const RANK_SETUPS = {
  X: { lam: 450e-9, L: 2.0, d: 0.1e-3 },
  Y: { lam: 650e-9, L: 1.0, d: 0.1e-3 },
  Z: { lam: 600e-9, L: 2.0, d: 0.3e-3 },
};
const RANK_DY = Object.fromEntries(Object.entries(RANK_SETUPS).map(([k, v]) => [k, mm(fringeSpacing(v.lam, v.L, v.d))]));
const RANK_ORDER = Object.keys(RANK_DY).sort((a, b) => RANK_DY[b] - RANK_DY[a]).join(' > ');

// blanks
const BL = { lam: 500e-9, d: 0.25e-3, L: 2.0 };
const BL_DY = mm(fringeSpacing(BL.lam, BL.L, BL.d));
const BL_Y3 = mm(fringeY(3, BL.lam, BL.L, BL.d));
const BL_DARK = mm(fringeY(0.5, BL.lam, BL.L, BL.d));

// fixed workout: slit separation from a measured pattern
const SEP = { lam: 633e-9, L: 2.0, span: 25.3e-3, gaps: 10 };
const SEP_DY = SEP.span / SEP.gaps;
const SEP_D = slitSeparation(SEP.lam, SEP.L, SEP_DY) * 1e6; // micrometres

// ---------------------------------------------------------------- workout items

/** Position of the m-th bright fringe, in mm. */
function fringeItem({ nm, dmm, L, m }) {
  const lam = nm * 1e-9;
  const d = dmm * 1e-3;
  const dy = mm(fringeSpacing(lam, L, d));
  const y = mm(fringeY(m, lam, L, d));
  const th = deg(brightAngle(m, lam, d));
  return {
    prompt: `Light of wavelength $\\lambda = ${nm}\\ \\text{nm}$ falls on two narrow slits $d = ${fx(dmm)}\\ \\text{mm}$ apart. The screen is $L = ${fx(L, 1)}\\ \\text{m}$ away. How far from the central bright fringe is the $m = ${m}$ bright fringe, **in mm**?`,
    answer: { type: 'number', value: y, tol: y * 0.015 },
    hints: [
      'Bright means the two paths differ by a whole number of wavelengths, $d\\sin\\theta = m\\lambda$. Convert every length to meters first.',
      `For small angles the bright fringes sit at $y_m = m\\lambda L/d$: find the spacing $\\Delta y = \\lambda L/d$, then go $m$ spacings out.`,
      `$\\Delta y = ${fx(dy, 3)}\\ \\text{mm}$; now multiply by $m = ${m}$.`,
    ],
    solution: [
      `Asked: the distance on the screen from the center ($m = 0$) to the bright fringe of order $m = ${m}$. In SI units: $\\lambda = ${nm} \\times 10^{-9}\\ \\text{m}$, $d = ${fx(dmm)} \\times 10^{-3}\\ \\text{m}$, $L = ${fx(L, 1)}\\ \\text{m}$.`,
      `Law: the waves from the two slits start in step, so a fringe is bright where the path difference $d\\sin\\theta$ is $m\\lambda$. The fringe sits at $y = L\\tan\\theta$, and for small angles $\\tan\\theta \\approx \\sin\\theta$, so $y_m = m\\lambda L/d$.`,
      `Spacing: $\\Delta y = \\dfrac{\\lambda L}{d} = \\dfrac{(${nm} \\times 10^{-9}\\ \\text{m})(${fx(L, 1)}\\ \\text{m})}{${fx(dmm)} \\times 10^{-3}\\ \\text{m}} = ${fx(dy / 1000, 6)}\\ \\text{m} = ${fx(dy, 3)}\\ \\text{mm}$.`,
      `The $m = ${m}$ fringe is $${m}$ spacings out: $y_{${m}} = ${m}\\,\\Delta y = ${m} \\times ${fx(dy, 3)}\\ \\text{mm} = ${fx(y, 2)}\\ \\text{mm}$.`,
      `Check the small-angle step: $\\sin\\theta_{${m}} = ${m}\\lambda/d$ gives $\\theta_{${m}} = ${fx(th, 3)}^\\circ$, tiny, so $\\tan\\theta \\approx \\sin\\theta$ holds.`,
    ],
    data: { nm, dmm, L, m },
  };
}

/** Thinnest film that reflects lambda strongly ('bright') or not at all ('dark'), in nm. */
const FILM_POOL = [
  { name: 'A soap film ($n = 1.33$) in air', n1: 1, nf: 1.33, n3: 1, want: 'bright', top: 'air → soap: low to high, flip', bot: 'soap → air: high to low, no flip' },
  { name: 'A magnesium fluoride coating ($n = 1.38$) on glass ($n = 1.50$)', n1: 1, nf: 1.38, n3: 1.5, want: 'dark', top: 'air → coating: low to high, flip', bot: 'coating → glass: low to high, flip' },
  { name: 'An oil film ($n = 1.45$) floating on water ($n = 1.33$)', n1: 1, nf: 1.45, n3: 1.33, want: 'bright', top: 'air → oil: low to high, flip', bot: 'oil → water: high to low, no flip' },
  { name: 'An oil film ($n = 1.45$) floating on water ($n = 1.33$)', n1: 1, nf: 1.45, n3: 1.33, want: 'dark', top: 'air → oil: low to high, flip', bot: 'oil → water: high to low, no flip' },
  { name: 'A titanium dioxide film ($n = 2.30$) on glass ($n = 1.50$)', n1: 1, nf: 2.3, n3: 1.5, want: 'bright', top: 'air → film: low to high, flip', bot: 'film → glass: high to low, no flip' },
  { name: 'A magnesium fluoride coating ($n = 1.38$) on glass ($n = 1.50$)', n1: 1, nf: 1.38, n3: 1.5, want: 'bright', top: 'air → coating: low to high, flip', bot: 'coating → glass: low to high, flip' },
];
function filmItem(f, nm) {
  const t = filmThickness({ ...f, lambda: nm * 1e-9, want: f.want, k: 1 }) * 1e9;
  const flips = thinFilm({ ...f, t: 0, lambda: 1 }).flips;
  const odd = flips % 2 === 1;
  const half = odd === (f.want === 'bright');
  const cond = half ? '2 n t = (m + \\tfrac12)\\lambda' : '2 n t = m\\lambda';
  const first = half ? 'm = 0' : 'm = 1';
  const rhs = half ? '\\tfrac12\\lambda' : '\\lambda';
  const word = f.want === 'bright' ? '**reflects most strongly**' : '**reflects as little as possible**';
  return {
    prompt: `${f.name} is lit almost straight on with light of $\\lambda = ${nm}\\ \\text{nm}$ (in air). What is the **thinnest** nonzero film thickness that ${word} at this wavelength, **in nm**?`,
    answer: { type: 'number', value: t, tol: t * 0.015 },
    hints: [
      'Count the half-wave flips first: one at each reflection off a higher index.',
      `${odd ? 'One flip' : 'Zero or two flips'}: strong reflection when $${odd ? '2nt = (m + \\tfrac12)\\lambda' : '2nt = m\\lambda'}$, cancellation for the other condition. Take the smallest $m$ that gives $t > 0$.`,
      `Here that is $2nt = ${rhs}$: solve for $t$ with $n = ${fx(f.nf)}$.`,
    ],
    solution: [
      `Flips: top surface ${f.top}; bottom surface ${f.bot}. That is ${flips} flip${flips === 1 ? '' : 's'}, so the flips ${odd ? 'add half a wavelength' : 'cancel out (or there are none)'}.`,
      `${f.want === 'bright' ? 'Strong reflection' : 'Cancellation'} then needs $${cond}$, and the thinnest nonzero film is $${first}$: $2 n t = ${rhs}$.`,
      `$t = \\dfrac{${half ? '\\lambda' : '\\lambda'}}{${half ? '4n' : '2n'}} = \\dfrac{${nm}\\ \\text{nm}}{${half ? 4 : 2} \\times ${fx(f.nf)}} = ${fx(t, 1)}\\ \\text{nm}$.`,
      `Check: the extra path $2nt = ${fx(2 * f.nf * t, 1)}\\ \\text{nm}$ is ${half ? 'half' : 'one whole'} wavelength, and with ${flips} flip${flips === 1 ? '' : 's'} that ${f.want === 'bright' ? 'puts the two reflections in step' : 'puts crest on trough'}. The $n$ is there because the wavelength inside the film is $\\lambda/n$: the extra path is $2nt$, not $2t$.`,
    ],
    data: { f, nm },
  };
}

// ---------------------------------------------------------------- figure helpers

/** Crest arcs (circles of radius r = k·lam around S) clipped to x in [S.x, xMax] and y in [y0, y1], as one path. */
function crestPath(s, sources, lam, xMax, y0, y1, opts) {
  let d = '';
  for (const S of sources) {
    for (let r = lam; r < 1200; r += lam) {
      let pen = false;
      for (let a = -Math.PI / 2; a <= Math.PI / 2 + 1e-9; a += 0.01) {
        const x = S[0] + r * Math.cos(a);
        const y = S[1] + r * Math.sin(a);
        const ok = x <= xMax && y >= y0 && y <= y1;
        if (ok) d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
        pen = ok;
      }
    }
  }
  return s.path(d || 'M0 0', { color: C.yellow, width: 2, opacity: 0.55, ...opts });
}

/** The dark-point question's picture. */
function darkPointFigure(s, reveal = false) {
  doubleSlit(s, { x: QF.x, cy: QF.cy, d: QF.d, top: 40, bottom: 560, size: 44, labelDx: -16 });
  crestPath(s, [Q_S1, Q_S2], QF.lam, QF.x + QF.L, 40, 560);
  s.line(QF.x + QF.L, 40, QF.x + QF.L, 560, { color: C.muted, width: 3 });
  for (const c of Q_PTS) {
    s.dot(c.P[0], c.P[1], { r: 14, color: C.blue });
    s.tex(`\\text{${c.id}}`, { x: c.P[0] + 34, y: c.P[1], size: 56, anchor: [0, 0.5] });
    if (reveal) s.tex(`\\Delta = ${c.k}\\lambda`, { x: c.P[0] - 30, y: c.P[1], size: 40, anchor: [1, 0.5] });
  }
}

/** A line of TeX at (x, y), hidden. */
const line = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, anchor: [0, 0.5], visible: false, ...o });

/** Walk-up figure: move P (paths and dot) to point k. moveTo places the dot's center. */
const walkTo = (s, o, k, duration) => s.all(o.paths.moveP(PW_P[k], { duration }), o.dot.moveTo(PW_P[k][0], PW_P[k][1], { duration }));

// ---------------------------------------------------------------- lecture

export default {
  id: 'interference',
  title: 'Interference',
  goals: [
    'Add two waves by superposition and tell constructive from destructive interference.',
    'Decide bright or dark from the path difference: $\\Delta = m\\lambda$ bright, $\\Delta = (m + \\tfrac12)\\lambda$ dark.',
    'Use $d\\sin\\theta = m\\lambda$ and $\\Delta y = \\lambda L/d$ for Young\u2019s double slit.',
    'Count half-wave flips and find thin-film thicknesses from $2nt$.',
  ],
  beats: [
    // ------------------------------------------------ superposition
    {
      id: 'superposition',
      title: 'Waves add',
      scene(s) {
        const st = waveStack(s, { x: 330, y: 140, w: 540, gap: 150, amp: 30, lambda: 135, visible: false });
        const con = s.tex('\\text{constructive}', { x: 600, y: 530, size: 36, color: C.green, visible: false });
        const des = s.tex('\\text{destructive}', { x: 600, y: 530, size: 36, color: C.yellow, visible: false });
        return { st, con, des };
      },
      steps: [
        {
          say: 'Rays explain lenses, but not the colors of a soap bubble, or the stripes behind two narrow slits.',
          do: async (s, o) => {
            await o.st.rows[0].fadeIn();
            await o.st.w1.run(2000);
          },
        },
        {
          say: 'For those, you need the fact that light is a wave, and waves obey superposition: where two waves overlap, their fields simply add.',
          do: async (s, o) => {
            await o.st.rows[1].fadeIn();
            await o.st.rows[2].fadeIn();
            await o.st.run(2500);
          },
        },
        { say: "Two crests make a bigger crest: that's constructive interference.", do: (s, o) => s.all(o.con.fadeIn(), o.st.sum.flash({ color: C.green })) },
        {
          say: 'A crest and a trough cancel: destructive.',
          do: async (s, o) => {
            await o.con.fadeOut({ duration: 200 });
            await s.all(o.st.lagTo(0.5, { duration: 1500 }), o.des.fadeIn());
          },
        },
      ],
    },
    {
      id: 'path-difference',
      title: 'The path difference',
      scene(s) {
        const sl = doubleSlit(s, { x: 160, cy: 300, d: 180, top: 60, bottom: 540, visible: false });
        const P = [800, 150];
        const paths = slitPaths(s, sl, P, { width: 4, visible: false });
        const dot = s.dot(P[0], P[1], { r: 10, color: C.ink, visible: false });
        const pl = s.tex('P', { x: P[0] + 26, y: P[1] - 10, size: 36, visible: false });
        const r1 = s.tex('r_1', { x: 470, y: 160, size: 36, color: C.teal, visible: false });
        const r2 = s.tex('r_2', { x: 470, y: 330, size: 36, color: C.orange, visible: false });
        const del = s.tex('\\Delta = r_2 - r_1', { x: 640, y: 395, size: 44, visible: false });
        const cmp = s.tex('\\dfrac{\\Delta}{\\lambda} = \\;?', { x: 640, y: 495, size: 44, color: C.yellow, visible: false });
        return { sl, paths, dot, pl, r1, r2, del, cmp };
      },
      steps: [
        {
          say: 'Whether two waves from the same source arrive in step depends on how much farther one of them traveled.',
          do: async (s, o) => {
            await o.sl.fadeIn();
            await s.all(o.dot.draw(), o.pl.fadeIn());
            await s.all(o.paths.r1.fadeIn(), o.paths.r2.fadeIn(), o.r1.fadeIn(), o.r2.fadeIn());
          },
        },
        {
          say: 'That extra distance is the path difference, $\\Delta${delta}.',
          do: async (s, o) => {
            await s.all(o.paths.arc.fadeIn(), o.paths.extra.fadeIn());
            await o.del.write();
          },
        },
        { say: 'Every interference problem in this course comes down to computing $\\Delta${delta}, and comparing it to the wavelength.', do: (s, o) => o.cmp.write() },
      ],
    },
    {
      id: 'conditions',
      title: 'Bright or dark',
      scene(s) {
        const bright = s.tex('\\text{bright: } \\Delta = m\\lambda', { x: 230, y: 110, size: 40, color: C.green, visible: false });
        const dark = s.tex('\\text{dark: } \\Delta = (m + \\tfrac12)\\lambda', { x: 680, y: 110, size: 40, visible: false });
        const mm_ = s.tex('m = 0, \\pm1, \\pm2, \\dots', { x: 480, y: 185, size: 32, color: C.muted, visible: false });
        const a1 = wave(s, { x: 80, y: 340, w: 340 }, { amp: 34, lambda: 100, color: C.teal, visible: false });
        const a2 = wave(s, { x: 80, y: 340, w: 340 }, { amp: 34, lambda: 100, lag: 1, color: C.orange, width: 3, dash: '10 7', visible: false });
        const b1 = wave(s, { x: 540, y: 340, w: 340 }, { amp: 34, lambda: 100, color: C.teal, visible: false });
        const b2 = wave(s, { x: 540, y: 340, w: 340 }, { amp: 34, lambda: 100, lag: 0.5, color: C.orange, visible: false });
        const la = s.tex('1\\lambda\\ \\text{late: in step}', { x: 250, y: 430, size: 36, color: C.green, visible: false });
        const lb = s.tex('\\tfrac12\\lambda\\ \\text{late: cancel}', { x: 710, y: 430, size: 36, visible: false });
        const only = s.tex('\\text{only } \\Delta \\text{ matters, not } r_1 \\text{ or } r_2', { x: 480, y: 520, size: 38, color: C.yellow, visible: false });
        return { bright, dark, mm_, a1, a2, b1, b2, la, lb, only };
      },
      steps: [
        { say: 'Bright where $\\Delta = m\\lambda${delta equals m lambda}, a whole number of wavelengths.', do: async (s, o) => { await o.bright.write(); await o.mm_.fadeIn(); } },
        { say: 'Dark where $\\Delta = (m + \\tfrac12)\\lambda${delta equals m plus a half, times lambda}.', do: (s, o) => o.dark.write() },
        {
          say: 'A whole number of wavelengths late is the same as on time. Half a wavelength late puts crest on trough.',
          do: async (s, o) => {
            await s.all(o.a1.fadeIn(), o.a2.fadeIn(), o.la.fadeIn());
            await s.all(o.b1.fadeIn(), o.b2.fadeIn(), o.lb.fadeIn());
          },
        },
        { say: 'And only the path difference matters, not the total distance.', do: (s, o) => o.only.fadeIn({ shift: [0, 10] }) },
      ],
    },
    {
      id: 'ripple',
      title: 'Two sources, seen from above',
      scene(s) {
        const t = rippleTank(s, { x0: 90, y0: 40, w: 820, h: 520, d: 140, lambda: 40, visible: false });
        return { t };
      },
      steps: [
        {
          say: 'Here are two sources, seen from above. The yellow circles are wave crests spreading out.',
          do: async (s, o) => {
            await s.all(o.t.barrier.fadeIn(), o.t.plane.fadeIn(), o.t.crests.fadeIn());
            await o.t.run(2500);
          },
        },
        {
          say: 'The solid dark curves are always constructive, and the dashed ones always cancel.',
          do: async (s, o) => {
            await s.all(o.t.antinodal.fadeIn(), o.t.run(1500));
            await s.all(o.t.nodal.fadeIn(), o.t.run(1500));
          },
        },
        {
          say: 'The strip on the right is what a screen would show.',
          do: async (s, o) => {
            await o.t.strip.fadeIn();
            await s.ring(o.t.strip, { color: 'yellow', shape: 'box' });
          },
        },
        {
          say: 'Spread the sources apart, or shorten the wavelength: you get more lines, packed closer together.',
          do: async (s, o) => {
            await o.t.setGeometry({ d: 230 }, { duration: 1600 });
            await o.t.setGeometry({ lambda: 30 }, { duration: 1600 });
          },
        },
      ],
    },
    // ------------------------------------------------ Young's double slit
    {
      id: 'young',
      title: 'Young\u2019s double slit',
      scene(s) {
        const beam = s.group(...[40, 70, 100, 130].map((x) => s.line(x, 120, x, 480, { color: C.yellow, width: 3, opacity: 0.6, visible: false })));
        const sl = doubleSlit(s, { x: 200, cy: 300, d: 120, top: 60, bottom: 540, visible: false });
        const SX = 820;
        const strip = fringeStrip(s, { x: SX, y: 60, w: 30, h: 480, I: (y) => twoWaveI(pathDifference(sl.S1, sl.S2, [SX, y]), 24), visible: false });
        const crests = crestPath(s, [sl.S1, sl.S2], 48, SX - 10, 60, 540, { visible: false });
        const wave_ = s.tex('\\text{light is a wave}', { x: 510, y: 530, size: 36, color: C.green, visible: false });
        const P = [SX - 6, 300];
        const w1 = wave(s, { from: sl.S1, to: P }, { amp: 8, lambda: 40, color: C.teal, width: 3, visible: false });
        const w2 = wave(s, { from: sl.S2, to: P }, { amp: 8, lambda: 40, color: C.orange, width: 3, visible: false });
        const dot = s.dot(P[0], P[1], { r: 10, color: C.ink, visible: false });
        const pl = s.tex('P', { x: P[0] - 34, y: P[1] + 40, size: 36, visible: false });
        const up = s.arrow(SX - 40, 280, SX - 40, 140, { color: C.ink, width: 4, visible: false });
        return { beam, sl, strip, crests, wave_, w1, w2, dot, pl, up };
      },
      steps: [
        {
          say: 'In eighteen oh one, Thomas Young sent one beam of light through two narrow slits, and saw stripes of light and dark on a far screen.',
          do: async (s, o) => {
            await s.all(o.beam.fadeIn(), o.sl.fadeIn());
            await o.crests.fadeIn();
            await o.strip.fadeIn({ shift: [0, 0] });
          },
        },
        { say: 'That experiment made the case that light is a wave.', do: (s, o) => o.wave_.fadeIn({ shift: [0, 10] }) },
        {
          say: 'One beam through two slits guarantees the two waves start in step, so only the path difference to each point on the screen decides the brightness.',
          do: async (s, o) => {
            await o.crests.fadeOut();
            await s.all(o.w1.fadeIn(), o.w2.fadeIn());
            await s.all(o.w1.run(2000), o.w2.run(2000));
          },
        },
        { say: "Let's follow a point P up the screen.", do: async (s, o) => { await s.all(o.dot.draw(), o.pl.fadeIn()); await o.up.draw(); } },
      ],
    },
    {
      id: 'walk-up',
      title: 'Path difference decides bright or dark',
      scene(s) {
        const sl = doubleSlit(s, { x: PW.x, cy: PW.cy, d: PW.d, top: 50, bottom: 550 });
        const SX = PW.x + PW.L;
        const strip = fringeStrip(s, { x: SX, y: 50, w: 18, h: 500, I: pwI });
        const st = waveStack(s, { x: 680, y: 150, w: 230, gap: 140, amp: 22, lambda: 70, labels: ['S_1', 'S_2', '\\text{sum}'] });
        const paths = slitPaths(s, sl, PW_P[0], { wavy: true, lambda: PW.lam, amp: 6, width: 3, onMove: (dl) => st.setLag(dl / PW.lam) });
        const dot = s.dot(PW_P[0][0], PW_P[0][1], { r: 9, color: C.ink });
        const del = s.tex('\\Delta = 0', { x: 300, y: 530, size: 36, color: C.yellow });
        const kind = s.tex('\\text{bright}', { x: 795, y: 530, size: 34, color: C.green });
        return { sl, strip, st, paths, dot, del, kind };
      },
      steps: [
        {
          say: "Point P is straight across from the slits. Both paths have the same length, so the waves arrive crest with crest. That's constructive: the bright central fringe.",
          do: async (s, o) => {
            await s.all(o.paths.run(2000), o.st.run(2000));
            await o.kind.flash({ color: C.green });
          },
        },
        {
          say: 'Move P up. Now the path from slit two is longer by half a wavelength.',
          do: async (s, o) => {
            await walkTo(s, o, 1, 1500);
            await o.del.swap('\\Delta = \\tfrac12\\lambda');
          },
        },
        {
          say: "Its wave arrives half a cycle late, crest on trough, and they cancel. That's the first dark fringe.",
          do: async (s, o) => {
            await s.all(o.paths.run(1500), o.st.run(1500));
            await o.kind.swap('\\text{dark}');
            await o.kind.recolor(C.muted);
          },
        },
        {
          say: 'Farther up, the path difference is one whole wavelength. One cycle late is the same as on time, so crest meets crest again: the next bright fringe.',
          do: async (s, o) => {
            await walkTo(s, o, 2, 1500);
            await s.all(o.del.swap('\\Delta = 1\\lambda'), o.kind.swap('\\text{bright}'), o.kind.recolor(C.green));
          },
        },
        {
          say: 'One and a half wavelengths: out of step again, so dark. Bright and dark simply alternate, as the path difference grows by half wavelengths.',
          do: async (s, o) => {
            await walkTo(s, o, 3, 1300);
            await s.all(o.del.swap('\\Delta = 1\\tfrac12\\lambda'), o.kind.swap('\\text{dark}'), o.kind.recolor(C.muted));
          },
        },
        {
          say: "Two wavelengths: bright again. In general, bright where the path difference is $m\\lambda${m lambda}, and dark where it's $(m + \\tfrac12)\\lambda${m plus a half, times lambda}.",
          do: async (s, o) => {
            await walkTo(s, o, 4, 1300);
            await s.all(o.del.swap('\\Delta = 2\\lambda'), o.kind.swap('\\text{bright}'), o.kind.recolor(C.green));
          },
        },
      ],
    },
    {
      id: 'dark-point',
      kind: 'try',
      title: 'Which point is dark?',
      say: 'Find the dark point.',
      prompt: 'Two slits send out waves (yellow arcs are crests). Which point on the screen stays **dark**?',
      figure(s) {
        darkPointFigure(s);
      },
      answer: { type: 'choice', value: Q_DARK },
      choices: Q_PTS.map((c) => ({
        id: c.id,
        label: `Point ${c.id}`,
        why: c.kind === 'dark'
          ? `Right: ${c.id} is $\\tfrac12\\lambda$ farther from one slit than the other, so a crest from one slit arrives with a trough from the other.`
          : c.k === 0
            ? `${c.id} is straight across from the slits: equal paths, $\\Delta = 0$, the bright central fringe.`
            : `${c.id} is a whole wavelength farther from one slit ($\\Delta = ${c.k}\\lambda$): crests arrive together, so it is bright. Being off center does not make a point dark.`,
      })),
      hint: 'Dark needs a path difference of a half-odd number of wavelengths. Where does a crest from one slit sit halfway between crests from the other?',
      solution: [
        'Both slits are fed by the same wave, so they start in step: only the path difference $\\Delta$ to a point decides it. Count crest circles from each slit to the point; the difference in the count is $\\Delta/\\lambda$.',
        `Dark means the path difference is a half-odd number of wavelengths. Point ${Q_DARK} is $${Q_PTS.find((c) => c.id === Q_DARK).k}\\lambda$ farther from one slit than the other, so crest meets trough there.`,
        `The others, ${Q_PTS.filter((c) => c.id !== Q_DARK).map((c) => `${c.id} ($\\Delta = ${c.k}\\lambda$)`).join(', ')}, have whole-wavelength differences and are bright.`,
        'In the picture, bright points are where crests from both slits cross; at the dark point a crest from one slit sits halfway between crests from the other.',
      ],
    },
    {
      id: 'half-odd',
      kind: 'try',
      title: 'Read the path difference',
      say: 'Now decide from numbers alone.',
      prompt: `Two slits are lit with $\\lambda = ${fx(HO.lam * 1e9, 0)}\\ \\text{nm}$ light. A point P on the screen is $${fx(HO.delta * 1e6, 1)}\\ \\mu\\text{m}$ farther from one slit than from the other. What does P look like?`,
      answer: { type: 'choice', value: HO_KIND.kind },
      choices: [
        { id: 'bright', label: 'Bright', why: `$\\Delta/\\lambda = ${fx(HO_KIND.k, 1)}$ is not a whole number. A path difference that looks "large" does not make a point bright; only whole wavelengths do.` },
        { id: 'dark', label: 'Dark', why: `Right: $\\Delta/\\lambda = ${fx(HO.delta * 1e6, 1)}\\ \\mu\\text{m} / ${fx(HO.lam * 1e6, 1)}\\ \\mu\\text{m} = ${fx(HO_KIND.k, 1)}$, a half-odd number, so crest meets trough.` },
        { id: 'between', label: 'Halfway between bright and dark', why: `That would be a quarter-odd ratio like 2.25. Here the ratio is exactly ${fx(HO_KIND.k, 1)}.` },
        { id: 'distance', label: 'It depends on how far P is from the slits', why: 'Only the path **difference** matters, not the total distance: the waves started in step.' },
      ],
      hint: 'Put both lengths in the same unit and divide $\\Delta$ by $\\lambda$.',
      solution: [
        `$\\lambda = ${fx(HO.lam * 1e9, 0)}\\ \\text{nm} = ${fx(HO.lam * 1e6, 1)}\\ \\mu\\text{m}$, so $\\Delta/\\lambda = ${fx(HO.delta * 1e6, 1)}/${fx(HO.lam * 1e6, 1)} = ${fx(HO_KIND.k, 1)}$.`,
        `That is $m + \\tfrac12$ with $m = ${HO_KIND.m}$: the wave from the farther slit arrives two and a half cycles late. Whole cycles do not matter, so it is effectively half a cycle late: crest on trough. P is dark (the third dark fringe from the center, after $\\tfrac12\\lambda$ and $\\tfrac32\\lambda$).`,
      ],
    },
    {
      id: 'far-screen',
      title: 'Far screen: d sin θ',
      scene(s) {
        const th = 0.38;
        const S1 = [230, 220];
        const S2 = [230, 400];
        const d = S2[1] - S1[1];
        const u = [Math.cos(th), -Math.sin(th)];
        const len = 480;
        const sl = doubleSlit(s, { x: 230, cy: 310, d, top: 60, bottom: 540 });
        const r1 = s.arrow(...S1, S1[0] + len * u[0], S1[1] + len * u[1], { color: C.teal, width: 4, visible: false });
        const r2 = s.arrow(...S2, S2[0] + len * u[0], S2[1] + len * u[1], { color: C.orange, width: 4, visible: false });
        const k = d * Math.sin(th);
        const F = [S2[0] + k * u[0], S2[1] + k * u[1]];
        const perp = s.line(...S1, ...F, { color: C.muted, width: 3, dash: '6 6', visible: false });
        const extra = s.line(...S2, ...F, { color: C.yellow, width: 12, opacity: 0.5, visible: false });
        const dlab = s.tex('d', { x: 200, y: 310, size: 38, visible: false });
        const elab = s.tex('d\\sin\\theta', { x: F[0] + 40, y: F[1] + 52, size: 36, color: C.yellow, anchor: [0, 0.5], visible: false });
        const thl = s.tex('\\theta', { x: 285, y: 250, size: 34, visible: false });
        const par = s.tex('\\text{P far away: paths nearly parallel}', { x: 900, y: 60, size: 30, color: C.muted, anchor: [1, 0.5], visible: false });
        const eq = s.tex('d\\sin\\theta = m\\lambda', { x: 690, y: 470, size: 48, color: C.green, visible: false });
        const eqn = s.tex('\\text{bright fringes}', { x: 690, y: 530, size: 30, color: C.muted, visible: false });
        return { sl, r1, r2, perp, extra, dlab, elab, thl, par, eq, eqn };
      },
      steps: [
        {
          say: 'With the screen far away, the two paths are nearly parallel, and the path difference is just $d\\sin\\theta${d sine theta}, where $\\theta${theta} is the angle to P.',
          do: async (s, o) => {
            await s.all(o.r1.draw(), o.r2.draw(), o.par.fadeIn());
            await s.all(o.perp.fadeIn(), o.dlab.fadeIn(), o.thl.fadeIn());
            await s.all(o.extra.fadeIn(), o.elab.write());
          },
        },
        { say: 'So bright fringes are where $d\\sin\\theta = m\\lambda${d sine theta equals m lambda}.', do: async (s, o) => { await o.eq.write(); await o.eqn.fadeIn(); } },
      ],
    },
    {
      id: 'fringe-spacing',
      title: 'Evenly spaced fringes',
      scene(s) {
        const pan = intensityPanel(s, { x: 480, y: 410, width: 760, height: 170, range: [-20, 20], I: PAN[0].I, ticks: [-20, -10, 0, 10, 20], stripGap: 80, visible: false });
        const unit = s.tex('y\\ (\\text{mm})', { x: 575, y: 545, size: 30, color: C.muted, visible: false });
        const eq = s.tex('\\Delta y \\approx \\dfrac{\\lambda L}{d}', { x: 240, y: 100, size: 48, visible: false });
        const braces = PAN.map((c) => pan.spacing(0, c.dy, { visible: false }));
        const cfg = PAN.map((c) => s.tex(`\\lambda = ${fx(c.lam * 1e9, 0)}\\ \\text{nm},\\ d = ${fx(c.d * 1e3)}\\ \\text{mm}`, { x: 660, y: 100, size: 30, color: C.muted, visible: false }));
        return { pan, unit, eq, braces, cfg };
      },
      steps: [
        {
          say: 'For small angles, that gives an evenly spaced row of fringes, $\\lambda L/d${lambda L over d} apart on the screen.',
          do: async (s, o) => {
            await s.all(o.pan.draw(), o.unit.fadeIn());
            await s.all(o.eq.write(), o.braces[0].fadeIn(), o.cfg[0].fadeIn());
          },
        },
        {
          say: 'A longer wavelength, or a farther screen, spreads them out.',
          do: async (s, o) => {
            await s.all(o.braces[0].fadeOut({ duration: 200 }), o.cfg[0].fadeOut({ duration: 200 }));
            await s.all(o.pan.setI(PAN[1].I, { duration: 1400 }), o.cfg[1].fadeIn());
            await o.braces[1].fadeIn();
          },
        },
        {
          say: 'Slits farther apart squeeze them together.',
          do: async (s, o) => {
            await s.all(o.braces[1].fadeOut({ duration: 200 }), o.cfg[1].fadeOut({ duration: 200 }));
            await s.all(o.pan.setI(PAN[2].I, { duration: 1400 }), o.cfg[2].fadeIn());
            await o.braces[2].fadeIn();
          },
        },
      ],
    },
    {
      id: 'slit-example',
      title: 'Worked example: green light',
      scene(s) {
        const giv = line(s, `\\lambda = ${fx(EX.lam * 1e9, 0)}\\ \\text{nm},\\quad d = ${fx(EX.d * 1e3)}\\ \\text{mm},\\quad L = ${fx(EX.L, 1)}\\ \\text{m}`, 70, 80, { color: C.blue });
        const l1 = line(s, `\\Delta y = \\dfrac{\\lambda L}{d} = \\dfrac{(${fx(EX.lam * 1e9, 0)} \\times 10^{-9}\\ \\text{m})(${fx(EX.L, 1)}\\ \\text{m})}{${fx(EX.d * 1e3)} \\times 10^{-3}\\ \\text{m}}`, 70, 185);
        const l2 = line(s, `\\Delta y = ${fx(EX_DY / 1000, 4)}\\ \\text{m} = ${fx(EX_DY, 1)}\\ \\text{mm}`, 70, 285, { color: C.green });
        const l3 = line(s, `\\sin\\theta_1 = \\dfrac{\\lambda}{d} = ${fx(EX.lam / EX.d, 5)} \\;\\Rightarrow\\; \\theta_1 = ${fx(EX_TH, 2)}^\\circ`, 70, 385);
        const l4 = line(s, `\\lambda = 650\\ \\text{nm}: \\quad \\Delta y = ${fx(EX_RED, 1)}\\ \\text{mm}`, 70, 490, { color: C.red });
        return { giv, l1, l2, l3, l4 };
      },
      steps: [
        { say: "Here's the pattern for real numbers.", do: (s, o) => o.giv.fadeIn() },
        {
          say: 'With green light at five hundred fifty nanometers, slits fifteen hundredths of a millimeter apart, and a screen a meter and a half away, the fringes are five and a half millimeters apart.',
          do: async (s, o) => {
            await o.l1.write();
            await o.l2.write();
          },
          hold: 2500,
        },
        { say: 'The first bright fringe is only about a fifth of a degree off center, which is why the screen has to be so far away.', do: (s, o) => o.l3.write() },
        { say: 'Switch to red light at six hundred fifty nanometers, and the fringes spread to six and a half millimeters.', do: (s, o) => o.l4.write() },
      ],
    },
    {
      id: 'one-idea',
      title: 'The one idea',
      scene(s) {
        const a = s.tex('\\dfrac{\\Delta}{\\lambda} = \\;?', { x: 480, y: 120, size: 48, visible: false });
        const b = s.tex('\\text{whole number} \\to \\text{bright} \\qquad \\text{half-odd} \\to \\text{dark}', { x: 480, y: 270, size: 38, visible: false });
        const c = s.tex('\\text{two slits: } \\Delta = d\\sin\\theta, \\qquad \\Delta y = \\dfrac{\\lambda L}{d}', { x: 480, y: 420, size: 40, color: C.green, visible: false });
        return { a, b, c };
      },
      steps: [
        { say: 'So, the one idea. Compute the path difference, and divide by lambda.', do: (s, o) => o.a.write() },
        { say: 'A whole number: bright. A half-odd number: dark.', do: (s, o) => o.b.fadeIn() },
        { say: 'For two slits, the path difference is $d\\sin\\theta${d sine theta}, and the fringe spacing, $\\lambda L/d${lambda L over d}, grows with lambda and L, and shrinks with d.', do: (s, o) => o.c.write() },
      ],
    },
    {
      id: 'longer-lambda',
      kind: 'try',
      title: 'Blue to red',
      say: 'Check yourself: what happens to the fringes when the color changes?',
      prompt: 'In a double-slit experiment you switch from blue light to red light (longer $\\lambda$), keeping the slits and screen the same. The bright fringes…',
      answer: { type: 'choice', value: 'apart' },
      choices: [
        { id: 'closer', label: 'move closer together', why: 'Backwards: $\\Delta y = \\lambda L/d$ grows with $\\lambda$. Moving the slits apart (bigger $d$) is what squeezes the fringes.' },
        { id: 'apart', label: 'spread farther apart', why: 'Right: the spacing $\\lambda L/d$ is proportional to $\\lambda$, so the longer red wavelength spreads the pattern.' },
        { id: 'same', label: 'stay where they are; only the color changes', why: 'Each bright fringe needs a whole-wavelength path difference, and that difference depends on $\\lambda$, so the positions move.' },
        { id: 'none', label: 'disappear, because red light does not interfere', why: 'Every wavelength of light interferes; red simply has a longer wavelength.' },
      ],
      hint: 'Which of $\\lambda$, $L$, $d$ is in the numerator of $\\Delta y$?',
      solution: [
        'Fringe spacing is $\\Delta y = \\lambda L/d$, proportional to $\\lambda$.',
        `Red ($\\approx 650$ nm) versus blue ($\\approx 450$ nm) spreads the pattern by $650/450 \\approx ${fx(RB_RATIO)}\\times$.`,
        'Each bright fringe needs a path difference of a whole wavelength, and a longer wavelength takes a bigger angle to build up.',
      ],
    },
    {
      id: 'spacing',
      kind: 'try',
      title: 'Fringe spacing',
      say: 'Now put numbers in.',
      prompt: 'Light of $600\\ \\text{nm}$ hits two slits $0.20\\ \\text{mm}$ apart. The screen is $1.5\\ \\text{m}$ away. What is the spacing between bright fringes, **in mm**?',
      answer: { type: 'number', value: Q_SP, tol: 0.05 },
      hint: 'Use $\\Delta y = \\lambda L/d$ with every length in meters.',
      solution: [
        'Asked: the distance between neighboring bright fringes. In meters: $\\lambda = 600\\times 10^{-9}$, $d = 0.20\\times 10^{-3}$, $L = 1.5$.',
        'Neighbors differ by one wavelength of path, $d\\sin\\theta = m\\lambda$; at small angles $y = L\\sin\\theta$, so the spacing is $\\Delta y = \\lambda L/d$.',
        `$\\Delta y = \\dfrac{(600 \\times 10^{-9}\\ \\text{m})(1.5\\ \\text{m})}{0.20 \\times 10^{-3}\\ \\text{m}} = ${fx(Q_SP / 1000, 4)}\\ \\text{m} = ${fx(Q_SP, 1)}\\ \\text{mm}$.`,
        `Check: a few millimeters is what you see on a lab screen, and the angle $\\lambda/d = ${fx(600e-9 / 0.2e-3, 4)}$ rad is tiny, so the small-angle step holds. Mixing mm and nm is the usual factor-of-1000 slip.`,
      ],
    },
    {
      id: 'halve-d',
      kind: 'try',
      title: 'Slits closer together',
      say: 'A ratio question.',
      prompt: 'You replace the slits with a pair half as far apart ($d \\to d/2$), keeping the light and the screen. The fringe spacing becomes…',
      answer: { type: 'choice', value: 'x2' },
      choices: [
        { id: 'x2', label: 'twice as large', why: `Right: $\\Delta y = \\lambda L/d$ is inversely proportional to $d$, so halving $d$ multiplies the spacing by ${fx(HALF_RATIO, 0)}.` },
        { id: 'half', label: 'half as large', why: 'That treats $d$ as if it were in the numerator. Closer slits need a bigger angle to build up one wavelength of path difference.' },
        { id: 'x4', label: 'four times as large', why: 'The spacing depends on $d$ to the first power, not squared.' },
        { id: 'same', label: 'unchanged', why: 'The path difference $d\\sin\\theta$ depends on $d$, so the fringe angles change.' },
      ],
      hint: 'Is $d$ in the numerator or the denominator of $\\lambda L/d$?',
      solution: [
        '$\\Delta y = \\lambda L/d$, so $\\Delta y \\propto 1/d$.',
        `New spacing over old: $\\dfrac{\\lambda L/(d/2)}{\\lambda L/d} = ${fx(HALF_RATIO, 0)}$. Physically, with the slits closer, the path difference $d\\sin\\theta$ grows more slowly with angle, so each fringe sits at a larger angle.`,
      ],
    },
    {
      id: 'rank-spacing',
      kind: 'try',
      title: 'Rank the patterns',
      say: 'Rank three setups by their fringe spacing.',
      prompt: `Rank by fringe spacing, largest first.\n\n- X: $\\lambda = 450$ nm, $L = 2.0$ m, $d = 0.10$ mm\n- Y: $\\lambda = 650$ nm, $L = 1.0$ m, $d = 0.10$ mm\n- Z: $\\lambda = 600$ nm, $L = 2.0$ m, $d = 0.30$ mm`,
      answer: { type: 'choice', value: RANK_ORDER },
      choices: [
        { id: 'X > Y > Z', label: 'X > Y > Z', why: RANK_ORDER === 'X > Y > Z' ? `Right: $\\lambda L/d$ gives X ${fx(RANK_DY.X, 1)} mm, Y ${fx(RANK_DY.Y, 1)} mm, Z ${fx(RANK_DY.Z, 1)} mm.` : 'Compute $\\lambda L/d$ for each.' },
        { id: 'Y > X > Z', label: 'Y > X > Z', why: `Y has the longest wavelength, but its screen is half as far away: $\\lambda L$ for X is $900$ nm·m against Y's $650$. Spacing needs all three of $\\lambda$, $L$ and $d$.` },
        { id: 'Z > X > Y', label: 'Z > X > Y', why: 'Z\'s slits are three times farther apart, which **shrinks** the spacing: $d$ is in the denominator.' },
        { id: 'Y > Z > X', label: 'Y > Z > X', why: 'Ranking by wavelength alone ignores $L$ and $d$.' },
      ],
      hint: 'Compute $\\lambda L/d$ for each; the units are the same for all three, so you can compare the numbers directly.',
      solution: [
        `X: $\\dfrac{(450 \\times 10^{-9})(2.0)}{0.10 \\times 10^{-3}} = ${fx(RANK_DY.X, 1)}\\ \\text{mm}$. Y: $\\dfrac{(650 \\times 10^{-9})(1.0)}{0.10 \\times 10^{-3}} = ${fx(RANK_DY.Y, 1)}\\ \\text{mm}$. Z: $\\dfrac{(600 \\times 10^{-9})(2.0)}{0.30 \\times 10^{-3}} = ${fx(RANK_DY.Z, 1)}\\ \\text{mm}$.`,
        `So ${RANK_ORDER}. The longest wavelength does not win on its own: the farther screen and the closer slits matter just as much.`,
      ],
    },
    {
      id: 'in-water',
      kind: 'try',
      title: 'Under water',
      say: 'Here is a trap: the whole experiment goes under water.',
      prompt: `A double-slit setup is submerged in water ($n = ${WATER_N}$), light, slits, screen and all. Compared with the same setup in air, the fringe spacing is…`,
      answer: { type: 'choice', value: 'smaller' },
      choices: [
        { id: 'smaller', label: `smaller, by a factor of ${WATER_N}`, why: `Right: in water the wavelength is $\\lambda/n$, and the spacing $\\lambda L/d$ scales with it: ${fx(WATER_RATIO, 3)} of the air value.` },
        { id: 'same', label: 'the same: the color of the light has not changed', why: 'The frequency (and so the color you would see) stays the same, but the **wavelength** in water is shorter, and interference counts wavelengths.' },
        { id: 'larger', label: `larger, by a factor of ${WATER_N}`, why: 'Light slows down in water, so it packs more wavelengths into a path: the wavelength shrinks, not grows.' },
        { id: 'gone', label: 'zero: water absorbs the interference', why: 'Water barely absorbs visible light; the waves still overlap and interfere.' },
      ],
      hint: 'What happens to the wavelength of light inside a medium of index $n$?',
      solution: [
        `Inside water the wavelength is $\\lambda_n = \\lambda/n = \\lambda/${WATER_N}$, while the frequency is unchanged.`,
        `The path difference is counted in wavelengths **in the medium the paths are in**: bright where $d\\sin\\theta = m\\lambda_n$. So every fringe angle shrinks, and $\\Delta y = \\lambda_n L/d = \\Delta y_{\\text{air}}/${WATER_N}$, about ${fx(WATER_RATIO * 100, 0)}% of the air spacing.`,
        'Check: the frequency (and so the color) is set by the source and does not change; only the wavelength does, which is all interference cares about.',
      ],
    },
    {
      id: 'pattern-blanks',
      kind: 'blanks',
      title: 'Read off the pattern',
      say: 'Fill in a whole pattern from one setup.',
      prompt: `Light of $\\lambda = ${fx(BL.lam * 1e9, 0)}$ nm passes through two slits $d = ${fx(BL.d * 1e3)}$ mm apart onto a screen $L = ${fx(BL.L, 1)}$ m away. Give the distances from the center in mm, then finish the thin-film rule.`,
      lines: [
        [{ tex: '\\Delta y = \\dfrac{\\lambda L}{d} = \\blank{dy}\\ \\text{mm}', blanks: { dy: { answer: { type: 'number', value: BL_DY, tol: 0.05 }, hint: 'Put $\\lambda$ and $d$ in meters, then convert the result to mm.' } } }],
        [{ tex: 'y_3 = 3\\,\\Delta y = \\blank{y3}\\ \\text{mm}', blanks: { y3: { answer: { type: 'number', value: BL_Y3, tol: 0.1 }, hint: 'The third bright fringe is three spacings from the center.' } } }],
        [{ tex: '\\text{first dark fringe: } y = \\blank{yd}\\ \\text{mm}', blanks: { yd: { answer: { type: 'number', value: BL_DARK, tol: 0.05 }, hint: 'Dark means $\\Delta = \\tfrac12\\lambda$: half a spacing out.' } } }],
        [{ tex: '\\text{soap film in air, strong reflection: } 2nt = \\blank{c}\\,\\lambda', blanks: { c: { chips: ['m', '(m + \\tfrac12)'], answer: '(m + \\tfrac12)', hint: 'Count the flips: one at the top surface, none at the bottom.' } } }],
      ],
      solution: [
        'Bright fringes: $d\\sin\\theta = m\\lambda$, and at small angles $y = L\\sin\\theta$, so they are evenly spaced by $\\Delta y = \\lambda L/d$.',
        `$\\Delta y = \\dfrac{(${fx(BL.lam * 1e9, 0)} \\times 10^{-9}\\ \\text{m})(${fx(BL.L, 1)}\\ \\text{m})}{${fx(BL.d * 1e3)} \\times 10^{-3}\\ \\text{m}} = ${fx(BL_DY / 1000, 3)}\\ \\text{m} = ${fx(BL_DY, 1)}\\ \\text{mm}$.`,
        `The third bright fringe is three spacings out: $y_3 = ${fx(BL_Y3, 1)}\\ \\text{mm}$. The first dark fringe ($\\Delta = \\tfrac12\\lambda$) is half a spacing out: $${fx(BL_DARK, 1)}\\ \\text{mm}$.`,
        `A soap film in air has ${SOAP_FLIPS} flip (top surface only), so strong reflection needs $2nt = (m + \\tfrac12)\\lambda$.`,
      ],
    },
    {
      id: 'fringe-workout',
      kind: 'workout',
      title: 'Where is the m-th fringe?',
      say: 'Work out a fringe position, every line.',
      ...fringeItem({ nm: 589, dmm: 0.25, L: 1.2, m: 3 }),
      rubric: [
        'Converted nm and mm to meters before computing.',
        'Used $\\Delta y = \\lambda L/d$ (or $y_m = m\\lambda L/d$) and multiplied by $m$.',
        'Gave the answer in mm, and checked the angle is small.',
      ],
      generate(rand) {
        for (;;) {
          const it = fringeItem({
            nm: rand.pick([450, 480, 520, 550, 589, 633, 650, 700]),
            dmm: rand.pick([0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4]),
            L: rand.pick([1.0, 1.2, 1.5, 2.0, 2.5]),
            m: rand.int(2, 5),
          });
          const { nm, dmm, L, m } = it.data;
          const th = brightAngle(m, nm * 1e-9, dmm * 1e-3);
          // self-check: the small-angle answer agrees with the exact position L tan(theta) to 1 %
          if (th !== null && Math.abs(it.answer.value - mm(L * Math.tan(th))) < 0.01 * it.answer.value) return it;
        }
      },
    },
    {
      id: 'separation-workout',
      kind: 'workout',
      title: 'Measure the slits',
      say: 'Run the formula backwards: find the slits from the pattern.',
      prompt: `A red laser ($\\lambda = ${fx(SEP.lam * 1e9, 0)}$ nm) shines on a double slit. On a screen $${fx(SEP.L, 1)}$ m away, you measure ${SEP.gaps + 1} bright fringes in a row spanning $${fx(SEP.span * 1e3, 1)}$ mm from the first to the last. What is the slit separation, **in μm**?`,
      answer: { type: 'number', value: SEP_D, tol: SEP_D * 0.015 },
      hints: [
        `${SEP.gaps + 1} fringes in a row have ${SEP.gaps} gaps between them, not ${SEP.gaps + 1}.`,
        'Solve $\\Delta y = \\lambda L/d$ for $d$.',
        `$\\Delta y = ${fx(SEP_DY * 1e3, 2)}\\ \\text{mm}$; now $d = \\lambda L/\\Delta y$ with all three in meters.`,
      ],
      solution: [
        'Asked: the slit separation $d$, from a measured fringe pattern. Neighboring bright fringes are $\\Delta y = \\lambda L/d$ apart (small angles), so measure $\\Delta y$ and solve for $d$.',
        `${SEP.gaps + 1} fringes span ${SEP.gaps} spacings: $\\Delta y = ${fx(SEP.span * 1e3, 1)}\\ \\text{mm}/${SEP.gaps} = ${fx(SEP_DY * 1e3, 2)}\\ \\text{mm} = ${fx(SEP_DY * 1e3, 2)} \\times 10^{-3}\\ \\text{m}$.`,
        `$d = \\dfrac{\\lambda L}{\\Delta y} = \\dfrac{(${fx(SEP.lam * 1e9, 0)} \\times 10^{-9}\\ \\text{m})(${fx(SEP.L, 1)}\\ \\text{m})}{${fx(SEP_DY * 1e3, 2)} \\times 10^{-3}\\ \\text{m}} = ${fx(SEP_D / 1e6, 6)}\\ \\text{m}$.`,
        `$d = ${fx(SEP_D, 0)}\\ \\mu\\text{m}$, about half a millimeter.`,
        `Check: $\\lambda/d \\approx ${fx(SEP.lam / (SEP_D * 1e-6), 4)}$ rad, so the small-angle formula was safe. Measuring many fringes at once and dividing makes the spacing far more precise than measuring one.`,
      ],
      rubric: [
        `Counted ${SEP.gaps} spacings, not ${SEP.gaps + 1}.`,
        'Rearranged to $d = \\lambda L/\\Delta y$ with every length in meters.',
        'Converted the result to μm.',
      ],
    },
    {
      id: 'derive-spacing',
      kind: 'workout',
      title: 'Derive the fringe spacing',
      say: 'Derive the double-slit formulas from the picture.',
      prompt: 'Two narrow slits a distance $d$ apart are lit in phase; the screen is a distance $L \\gg d$ away. Derive (a) the path difference $\\Delta = d\\sin\\theta$ to a point at angle $\\theta$, (b) the bright-fringe positions $y_m \\approx m\\lambda L/d$ for small angles, and (c) the fringe spacing $\\Delta y = \\lambda L/d$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'With $L \\gg d$ the two paths are nearly parallel. Drop a perpendicular from one slit onto the other path.',
        'The extra path is the side opposite $\\theta$ in a right triangle with hypotenuse $d$. Bright means it is a whole number of wavelengths.',
        'For small angles, $\\sin\\theta \\approx \\tan\\theta = y/L$; then subtract neighboring $y_m$.',
      ],
      solution: [
        '(a) Far away, both rays leave the slits at the same angle $\\theta$. Dropping a perpendicular from the upper slit onto the lower ray cuts off equal lengths beyond it; the leftover piece of the lower ray is the extra path. It is the side opposite $\\theta$ in a right triangle with hypotenuse $d$, so $\\Delta = d\\sin\\theta$.',
        '(b) Bright fringes need $\\Delta = m\\lambda$: $d\\sin\\theta_m = m\\lambda$. The fringe sits at $y_m = L\\tan\\theta_m$ on the screen. For small angles $\\tan\\theta \\approx \\sin\\theta$, so $y_m \\approx L\\,\\dfrac{m\\lambda}{d} = \\dfrac{m\\lambda L}{d}$.',
        '(c) Neighbors differ by one in $m$: $\\Delta y = y_{m+1} - y_m = \\dfrac{\\lambda L}{d}$, the same for every $m$, so the fringes are evenly spaced (as long as the angles stay small).',
      ],
      rubric: [
        'Justified the nearly parallel rays from $L \\gg d$ and identified the extra path as $d\\sin\\theta$ in a right triangle.',
        'Set $d\\sin\\theta = m\\lambda$ for bright fringes and used $y = L\\tan\\theta$.',
        'Stated the small-angle approximation $\\tan\\theta \\approx \\sin\\theta$ explicitly.',
        'Subtracted neighboring positions to get a spacing independent of $m$.',
      ],
    },
    // ------------------------------------------------ thin films
    {
      id: 'thin-film',
      title: 'Thin films',
      scene(s) {
        const f = filmStack(s, { x: 60, w: 600, top: 260, thick: 110, n: [SOAP.n1, SOAP.nf, SOAP.n3], names: ['\\text{air}', '\\text{soap film}', '\\text{air}'], visible: false });
        const r = f.rays({ at: 230, len: 160, visible: false });
        const fl = f.flipMarks(r, { size: 36, visible: false });
        const extra = s.tex('\\text{ray 2: extra } 2nt', { x: 800, y: 150, size: 32, color: C.yellow, visible: false });
        const why = s.tex('\\lambda_{\\text{film}} = \\lambda/n', { x: 800, y: 215, size: 32, color: C.muted, visible: false });
        const tb = s.brace(672, 260, 672, 370, { side: 'right', label: 't', depth: 14, size: 34, color: C.ink, visible: false });
        const rule = s.tex('\\text{low} \\to \\text{high } n:\\ \\tfrac12\\lambda \\text{ flip}', { x: 690, y: 470, size: 36, color: C.red, visible: false });
        const rule2 = s.tex('\\text{high} \\to \\text{low } n:\\ \\text{no flip}', { x: 690, y: 530, size: 36, color: C.muted, visible: false });
        return { f, r, fl, extra, why, tb, rule, rule2 };
      },
      steps: [
        { say: 'Soap bubbles and oil slicks are colored for the same reason.', do: (s, o) => o.f.all.fadeIn() },
        {
          say: 'Light reflects from the top and the bottom of a thin film, and the second reflection travels an extra $2nt${two n t}: down and back through thickness $t${t}, in a material where the wavelength is shorter by $n${n}.',
          do: async (s, o) => {
            await o.r.inc.draw();
            await o.r.r1.draw();
            await s.all(o.r.down.fadeIn(), o.r.up.fadeIn({ delay: 300 }));
            await s.all(o.r.r2.draw(), ...o.r.labels.map((l) => l.fadeIn()), o.tb.fadeIn());
            await s.all(o.extra.write(), o.why.fadeIn());
          },
          hold: 2500,
        },
        {
          say: "There's one more rule. A reflection off a material with higher $n${n} flips the wave by half a wavelength, like a rope pulse bouncing off a fixed end.",
          do: async (s, o) => {
            await o.fl.top.fadeIn();
            await o.rule.fadeIn();
          },
        },
        { say: "A reflection off a lower $n${n} doesn't.", do: async (s, o) => { await o.fl.bottom.fadeIn(); await o.rule2.fadeIn(); } },
      ],
    },
    {
      id: 'count-flips',
      title: 'Count the flips',
      scene(s) {
        const L = filmStack(s, { x: 40, w: 520, top: 140, thick: 60, n: [SOAP.n1, SOAP.nf, SOAP.n3], names: ['\\text{air}', '\\text{soap}', '\\text{air}'], visible: false });
        const R = filmStack(s, { x: 40, w: 520, top: 370, thick: 60, n: [COAT.n1, COAT.nf, COAT.n3], names: ['\\text{air}', '\\text{coating}', '\\text{glass}'], visible: false });
        const rl = L.rays({ at: 200, len: 90, labels: false, visible: false });
        const rr = R.rays({ at: 200, len: 90, labels: false, visible: false });
        const fl = L.flipMarks(rl, { size: 36, visible: false });
        const fr = R.flipMarks(rr, { size: 36, visible: false });
        const col = (tex, y, o = {}) => s.tex(tex, { x: 745, y, size: 36, color: C.green, visible: false, ...o });
        const eqL = s.group(col('\\text{1 flip:}', 120), col('2nt = (m + \\tfrac12)\\lambda', 170));
        const eqR = s.group(col(`\\text{${AR_FLIPS} flips:}`, 345), col('2nt = m\\lambda', 395));
        const sub = col('\\text{(strongest reflection)}', 225, { size: 30, color: C.muted });
        const ar = s.group(col('\\text{anti-reflective:}', 470, { size: 32, color: C.yellow }), col(`t = \\lambda/4n \\approx ${fx(AR, 0)}\\ \\text{nm}`, 525, { color: C.yellow }));
        return { L, R, rl, rr, fl, fr, eqL, eqR, sub, ar };
      },
      steps: [
        {
          say: 'So count the flips first.',
          do: async (s, o) => {
            await s.all(o.L.all.fadeIn(), o.R.all.fadeIn());
            await s.all(o.rl.all.fadeIn(), o.rr.all.fadeIn());
          },
        },
        {
          say: 'With one flip, like a soap film in air, reflection is strongest when $2nt = (m + \\tfrac12)\\lambda${two n t equals m plus a half, times lambda}.',
          do: async (s, o) => {
            await s.all(o.fl.top.fadeIn(), o.fl.bottom.fadeIn());
            await s.all(o.eqL.write(), o.sub.fadeIn());
          },
        },
        {
          say: "With zero or two flips, like a coating between air and glass, it's strongest when $2nt = m\\lambda${two n t equals m lambda}.",
          do: async (s, o) => {
            await s.all(o.fr.top.fadeIn(), o.fr.bottom.fadeIn());
            await o.eqR.write();
          },
        },
        { say: 'An anti-reflective coating is a quarter wavelength thick, so the two reflections cancel in the middle of the visible range.', do: (s, o) => o.ar.write() },
      ],
    },
    {
      id: 'film-colors',
      title: 'Thin-film colors',
      scene(s) {
        const ax = s.axes({ x: 500, y: 300, width: 700, height: 320, range: [400, 700, 0, 1.15], labels: false, visible: false });
        const g = ax.graph(reflect(SOAP, 120), { domain: [400, 700], color: C.yellow, width: 4, visible: false });
        const t = (tex, x, y, o = {}) => s.tex(tex, { x, y, size: 30, color: C.muted, visible: false, ...o });
        const [ox, oy] = ax.toStage([400, 0]);
        const frame = s.group(
          t('\\text{reflected}', ox, oy - 325, { anchor: [0, 0.5] }),
          ...[400, 500, 600, 700].map((v) => t(String(v), ax.toStage([v, 0])[0], oy + 26)),
          t('\\lambda\\ (\\text{nm})', 762, oy + 62),
        );
        const peak = (nm) => {
          const [px, py] = ax.toStage([nm, 0]);
          return s.line(px, py, px, ax.toStage([nm, 1.1])[1], { color: C.ink, width: 2.5, dash: '6 6', visible: false });
        };
        const p1 = peak(SOAP_120[0]);
        const l1 = s.tex(`${fx(SOAP_120[0], 0)}\\ \\text{nm: red}`, { x: ax.toStage([SOAP_120[0], 0])[0] - 12, y: 70, size: 32, color: C.red, anchor: [1, 0.5], visible: false });
        const p2 = peak(SOAP_250[0]);
        const l2 = s.tex(`t = 250\\ \\text{nm: } ${fx(SOAP_250[0], 0)}\\ \\text{nm, blue}`, { x: ax.toStage([SOAP_250[0], 0])[0] + 12, y: 70, size: 32, color: C.blue, anchor: [0, 0.5], visible: false });
        const tag = s.tex('\\text{soap film, } t = 120\\ \\text{nm}', { x: 400, y: 540, size: 30, visible: false });
        const tag3 = s.tex(`\\text{coating on glass, } t = ${fx(AR, 0)}\\ \\text{nm}`, { x: 400, y: 540, size: 30, visible: false });
        return { ax, g, frame, p1, l1, p2, l2, tag, tag3 };
      },
      steps: [
        {
          say: 'Plot how strongly each visible wavelength reflects from a soap film.',
          do: async (s, o) => {
            await s.all(o.ax.fadeIn(), o.frame.fadeIn(), o.tag.fadeIn());
            await o.g.draw();
          },
        },
        {
          say: 'A soap film a hundred twenty nanometers thick reflects most strongly at about six hundred forty nanometers, so it looks red.',
          do: async (s, o) => {
            await o.p1.fadeIn();
            await o.l1.fadeIn();
          },
        },
        {
          say: 'Make it thicker, and the peak slides: at two hundred fifty nanometers the film looks blue, so the colors cycle with thickness.',
          do: async (s, o) => {
            await s.all(o.p1.fadeOut(), o.l1.fadeOut());
            await o.g.morphTo(reflect(SOAP, 250), { duration: 1500 });
            await s.all(o.p2.fadeIn(), o.l2.fadeIn());
          },
        },
        {
          say: 'Now a coating on glass, near a hundred nanometers thick: the reflection nearly vanishes across the middle of the spectrum.',
          do: async (s, o) => {
            await s.all(o.p2.fadeOut(), o.l2.fadeOut(), o.tag.fadeOut());
            await s.all(o.g.morphTo(reflect(COAT, AR), { duration: 1500 }), o.tag3.fadeIn());
          },
        },
      ],
    },
    {
      id: 'coating-example',
      title: 'Worked example: a lens coating',
      scene(s) {
        const giv = line(s, `\\text{MgF}_2\\ (n = ${fx(COAT.nf)})\\ \\text{on glass}\\ (n = ${fx(COAT.n3)}),\\quad \\lambda = 550\\ \\text{nm}`, 70, 85, { color: C.blue, size: 30 });
        const l1 = line(s, '\\begin{aligned}&\\text{top: air} \\to \\text{MgF}_2\\ \\text{flip};\\\\ &\\text{bottom: MgF}_2 \\to \\text{glass flip}\\end{aligned}', 70, 210);
        const l2 = line(s, `${AR_FLIPS}\\ \\text{flips cancel} \\;\\Rightarrow\\; \\text{dark when } 2nt = (m + \\tfrac12)\\lambda`, 70, 305);
        const l3 = line(s, 'm = 0:\\quad t = \\dfrac{\\lambda}{4n} = \\dfrac{550\\ \\text{nm}}{4(1.38)}', 70, 400);
        const l4 = line(s, `t = ${fx(AR, 1)}\\ \\text{nm}`, 70, 500, { color: C.green, size: 44 });
        return { giv, l1, l2, l3, l4 };
      },
      steps: [
        { say: 'Design a coating that kills the reflection of green light, five hundred fifty nanometers, from a glass lens.', do: (s, o) => o.giv.fadeIn() },
        { say: 'Both reflections go from lower to higher index, so both flip.', do: (s, o) => o.l1.write() },
        { say: 'Two flips cancel, so the reflections cancel when $2nt${two n t} is a half-odd number of wavelengths.', do: (s, o) => o.l2.write() },
        {
          say: 'The thinnest one takes half a wavelength: $t = \\lambda/4n${t equals lambda over four n}, about a hundred nanometers.',
          do: async (s, o) => {
            await o.l3.write();
            await o.l4.write();
            await s.ring(o.l4, { color: 'yellow' });
          },
        },
      ],
    },
    {
      id: 'mistakes',
      title: 'Classic mistakes',
      scene(s) {
        const m1 = line(s, '\\text{forgot the } \\tfrac12\\lambda \\text{ flips}', 70, 110);
        const f1 = line(s, '\\text{low} \\to \\text{high } n \\text{ flips; high} \\to \\text{low does not}', 70, 170, { color: C.green, size: 32 });
        const m2 = line(s, '\\text{extra path } 2t', 70, 280);
        const f2 = line(s, '\\text{extra path } 2nt \\quad (\\lambda_{\\text{film}} = \\lambda/n)', 70, 340, { color: C.green, size: 32 });
        const m3 = line(s, 'd\\sin\\theta = m\\lambda \\text{ gives dark fringes}', 70, 450);
        const f3 = line(s, '\\text{double slit: bright; single slit (next): dark}', 70, 510, { color: C.green, size: 32 });
        return { m1, f1, m2, f2, m3, f3 };
      },
      steps: [
        {
          say: "Classic mistakes. Forgetting the half-wave flips: count them for each reflection. Low to high $n${n} flips; high to low doesn't.",
          do: async (s, o) => {
            await o.m1.fadeIn();
            await s.strike(o.m1, { color: 'yellow' });
            await o.f1.fadeIn();
          },
        },
        {
          say: 'Using two t instead of two n t, since the wavelength inside the film is lambda over n.',
          do: async (s, o) => {
            await o.m2.fadeIn();
            await s.strike(o.m2, { color: 'yellow' });
            await o.f2.fadeIn();
          },
        },
        {
          say: 'And one to watch for next chapter: the double-slit condition gives bright fringes, while the single-slit formula looks the same but gives dark ones.',
          do: async (s, o) => {
            await o.m3.fadeIn();
            await s.strike(o.m3, { color: 'yellow' });
            await o.f3.fadeIn();
          },
        },
      ],
    },
    {
      id: 'thin-soap',
      kind: 'try',
      title: 'The black top of a soap film',
      say: 'Check yourself on thin films.',
      prompt: 'The top of a vertical soap film thins out to almost zero thickness and looks **black** in reflected light. Why?',
      answer: { type: 'choice', value: 'flip' },
      choices: [
        { id: 'gone', label: 'There is no film left there, so nothing reflects', why: 'The film is still there (it would pop otherwise); it reflects two waves that cancel.' },
        { id: 'flip', label: 'The two reflections are half a wavelength out of step: one flips at the air→soap surface, the other does not', why: 'Right: with $2nt \\to 0$ the only difference left is the single half-wave flip, so the reflections cancel for every color.' },
        { id: 'all', label: 'Black means every wavelength is reinforced', why: 'Backwards: every wavelength reinforced would look bright white. Black means every wavelength cancels.' },
        { id: 'absorb', label: 'The film absorbs light when it is thin', why: 'A thinner film absorbs less, not more. The light passes through instead of reflecting.' },
      ],
      hint: 'As $t \\to 0$, what is left of the difference between the two reflected waves?',
      solution: [
        'The front reflection (air → soap, low to high $n$) gets a half-wave flip; the back one (soap → air) does not.',
        `With $t \\to 0$ the extra path $2nt$ is zero, so the only difference is that flip, and the two reflected waves cancel for **every** wavelength (computed reflected intensity at $t = 1$ nm, $\\lambda = 550$ nm: ${fx(BLACK_I, 4)}).`,
        'Check: the film is still there (it would pop otherwise); it just reflects nothing. As it thickens, the reflection grows back for every color, and violet reaches its peak first ($2nt = \\tfrac12\\lambda$ needs the smallest $t$ for the smallest $\\lambda$).',
      ],
    },
    {
      id: 'oil-flips',
      kind: 'try',
      title: 'Oil on water',
      say: 'Count the flips for an oil slick.',
      prompt: 'A thin oil film ($n = 1.45$) floats on water ($n = 1.33$). Which condition gives the **strongest** reflection (light nearly straight on)?',
      answer: { type: 'choice', value: 'half' },
      choices: [
        { id: 'half', label: '$2nt = (m + \\tfrac12)\\lambda$', why: 'Right: only the top reflection (air → oil) flips; oil → water goes from high to low $n$ and does not. One flip shifts the condition by half a wavelength.' },
        { id: 'whole', label: '$2nt = m\\lambda$', why: 'That is the rule for zero or two flips. Oil → water goes from higher to lower index, so the bottom reflection does not flip.' },
        { id: 'twot', label: '$2t = m\\lambda$', why: 'The path inside the oil must be counted in the oil\'s wavelength $\\lambda/n$: the extra path is $2nt$.' },
        { id: 'quarter', label: '$t = \\lambda/4$ only', why: 'A quarter wavelength (inside the film, $\\lambda/4n$) is just the thinnest bright case, and it uses $\\lambda/n$, not $\\lambda$.' },
      ],
      hint: 'At each surface, is the light going from lower to higher index?',
      solution: [
        'Top: air ($1.00$) → oil ($1.45$), low to high: half-wave flip. Bottom: oil ($1.45$) → water ($1.33$), high to low: no flip.',
        'One flip means the reflections start half a wavelength apart, so the extra path $2nt$ must supply another half (plus any whole number): they reinforce when $2nt = (m + \\tfrac12)\\lambda$.',
        `Check with numbers: the thinnest bright film for $550$ nm has $2nt = \\tfrac12\\lambda$, so $t = \\lambda/4n = 550/(4 \\times 1.45) = ${fx(filmThickness({ n1: 1, nf: 1.45, n3: 1.33, lambda: 550e-9, want: 'bright', k: 1 }) * 1e9, 1)}$ nm.`,
      ],
    },
    {
      id: 'film-workout',
      kind: 'workout',
      title: 'How thick is the film?',
      say: 'Now find a film thickness.',
      ...filmItem(FILM_POOL[0], 600),
      rubric: [
        'Counted the flips at both surfaces from the indices.',
        'Chose the right condition for the wanted result and the smallest allowed $m$.',
        'Used $2nt$ (the film\'s index) and gave the answer in nm.',
      ],
      generate(rand) {
        const f = rand.pick(FILM_POOL);
        const nm = rand.pick([450, 480, 500, 520, 550, 580, 600, 633, 650]);
        const it = filmItem(f, nm);
        // self-check: the film found really gives the wanted reflection (I = 1 bright, 0 dark)
        const I = thinFilm({ ...f, t: it.answer.value * 1e-9, lambda: nm * 1e-9 }).I;
        if (Math.abs(I - (f.want === 'bright' ? 1 : 0)) > 1e-9) throw new Error('film item does not check');
        return it;
      },
    },
    {
      id: 'explain-it',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the big picture in your own words.',
      prompt: 'Explain why one beam of light through two slits makes evenly spaced bright and dark stripes, how the spacing depends on $\\lambda$, $L$ and $d$, and why the same idea (with one extra rule) colors a soap film.',
      points: [
        'One beam through two slits makes two sources that start in step, so only the path difference decides brightness.',
        'Bright where $\\Delta = m\\lambda$, dark where $\\Delta = (m + \\tfrac12)\\lambda$; far away $\\Delta = d\\sin\\theta$.',
        'Small angles give evenly spaced fringes, $\\Delta y = \\lambda L/d$: longer $\\lambda$ or $L$ spreads them, larger $d$ squeezes them.',
        'A thin film makes two reflections differing by $2nt$, plus a half-wave flip at each reflection off a higher index.',
        'Which wavelengths reinforce depends on thickness, so the film shows colors (and a vanishing film looks black).',
      ],
    },
  ],
};
