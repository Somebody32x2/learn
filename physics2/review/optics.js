/**
 * Final review, section `optics` · Light & optics: electromagnetic waves and polarization, rays (reflection,
 * refraction, thin lenses and mirrors), interference and diffraction (the "Light & optics" unit). Every number comes
 * from physics2/model/optics.js (or the review's _lib.js); physics2/tests/review-optics.test.js re-derives each key by
 * hand.
 *
 * Items, in section order:
 *   q-em-ratio … q-rayleigh   fifteen quick questions (every option explained)
 *   blanks-medium, blanks-images   light entering glass; which images are real, virtual, upright, inverted
 *   wo-laser        peak field of a laser beam from its power and diameter (generated)
 *   wo-polarizers   unpolarized light through three polarizers (generated)
 *   wo-lens         image distance for a thin lens (generated)
 *   wo-mirror       image height for a spherical mirror (generated)
 *   wo-double-slit  position of a bright fringe (generated)
 *   wo-grating      second-order angle of a diffraction grating (generated)
 *   wo-single-slit  slit width from the width of the central band (generated)
 *   wo-fringe-derivation  derivation: bright-fringe positions of a double slit
 *   explain-interference  interference and diffraction, side by side
 */
import {
  C,
  bFromE,
  intensity,
  peakField,
  radiationPressure,
  polarizerChain,
  speedIn,
  inMedium,
  refract,
  criticalAngle,
  thinLens,
  mirror,
  fringeSpacing,
  fringeY,
  filmThickness,
  gratingSpacing,
  maxOrder,
  highestOrder,
  brightAngle,
  slitForWidth,
} from '../model/optics.js';
import { fx, sig, sci, num, deg, rad, intensityFromPower, quick } from './_lib.js';

const nm = 1e-9;
const mm = 1e-3;
const cm = 1e-2;

// q-em-ratio: E0 = 600 V/m
const EM = bFromE(600);
const EM_TIMES = 600 * C;
const EM_SQ = 600 / C ** 2;

// q-intensity-scale: peak field doubled
const IS = intensity(2) / intensity(1);

// q-pressure: absorbed versus reflected
const RP = radiationPressure(1, true) / radiationPressure(1);

// q-polarizers: unpolarized I0 through axes at 0 and 60 degrees
const PZ = polarizerChain(1, [0, rad(60)])[1];
const PZ_NOHALF = Math.cos(rad(60)) ** 2;
const PZ_SIN = 0.5 * Math.sin(rad(60)) ** 2;
const PZ_FIRST = polarizerChain(1, [0])[0];

// q-snell: air into water at 40 degrees
const SN = deg(refract(1, 1.33, rad(40)));
const SN_FLIP = deg(refract(1.33, 1, rad(40)));
const SN_DIV = 40 / 1.33;

// q-critical: glass (1.50) to air
const CR = deg(criticalAngle(1.5, 1));
const CR_COS = deg(Math.acos(1 / 1.5));
const CR_TAN = deg(Math.atan(1 / 1.5));

// q-lens-image: converging f = 20 cm, object at 30 cm
const LI = thinLens(20, 30);

// q-mirror-close: concave R = 40 cm, object at 10 cm
const MC = mirror(40, 10);

// q-fringe-spacing: 600 nm, d = 0.25 mm, L = 1.5 m
const FS = fringeSpacing(600 * nm, 1.5, 0.25 * mm);
const FS_MM = fringeSpacing(600 * nm, 1.5, 0.25);

// q-film: soap film n = 1.33 in air, thinnest strong reflection of 550 nm
const TF = filmThickness({ nf: 1.33, lambda: 550 * nm, want: 'bright' });
const TF_DARK = filmThickness({ nf: 1.33, lambda: 550 * nm, want: 'dark' });
const TF_NO_N = (550 * nm) / 4;
const TF_HALF = (550 * nm) / 2;

// q-grating-orders: 600 lines/mm at 500 nm
const GO = maxOrder(gratingSpacing(600), 500 * nm);

// blanks-medium: 600 nm light enters glass n = 1.50
const BM = { lam: inMedium(600 * nm, 1.5), v: speedIn(1.5) };

const chip = (id, words, word) => ({ id, chips: words.map((w) => `\\text{${w}}`), answer: `\\text{${word}}` });
const REAL = ['real', 'virtual'];
const UP = ['upright', 'inverted'];

// ---------------------------------------------------------------- generated workouts

/** Laser of power P (mW) in a round beam of diameter D (mm): intensity, then peak electric field. */
function laserItem({ P, D }) {
  const A = Math.PI * ((D * mm) / 2) ** 2;
  const I = intensityFromPower(P * 1e-3, A);
  const E0 = peakField(I);
  const B0 = bFromE(E0);
  return {
    prompt: `A $${P}\\ \\text{mW}$ laser makes a round beam $${fx(D, 1)}\\ \\text{mm}$ in diameter, with its power spread evenly over the beam. What is the peak (amplitude) electric field in the beam, **in V/m**? ($c = 3.00 \\times 10^8\\ \\text{m/s}$, $\\varepsilon_0 = 8.85 \\times 10^{-12}\\ \\text{F/m}$.)`,
    answer: num(E0),
    hints: [
      'First the intensity: power per area, $I = P/A$ with $A = \\pi r^2$ and $r = D/2$ in meters.',
      'The average intensity of a wave is $I = \\tfrac12 c\\varepsilon_0 E_0^2$; solve for $E_0$.',
      `$I = ${sig(I, 3)}\\ \\text{W/m}^2$; now $E_0 = \\sqrt{2I/(c\\varepsilon_0)}$.`,
    ],
    solution: [
      'Asked: the amplitude $E_0$ of the electric field in the beam. Route: power and beam size give the intensity, and the intensity fixes the field amplitude.',
      `Beam area: $A = \\pi r^2 = \\pi(${sci((D * mm) / 2, 3)}\\ \\text{m})^2 = ${sci(A, 3)}\\ \\text{m}^2$.`,
      `Intensity: $I = P/A = (${sci(P * 1e-3, 3)}\\ \\text{W})/(${sci(A, 3)}\\ \\text{m}^2) = ${sig(I, 4)}\\ \\text{W/m}^2$.`,
      `$E_0 = \\sqrt{\\dfrac{2I}{c\\varepsilon_0}} = \\sqrt{\\dfrac{2(${sig(I, 4)})}{(3.00 \\times 10^8)(8.85 \\times 10^{-12})}} = ${sig(E0, 4)}\\ \\text{V/m}$.`,
      `Check: units $\\sqrt{(\\text{W/m}^2)/(\\text{m/s}\\cdot\\text{F/m})} = \\text{V/m}$. The magnetic amplitude rides along: $B_0 = E_0/c = ${sci(B0, 3)}\\ \\text{T}$. A milliwatt laser, focused, has a stronger field than sunlight (about $900\\ \\text{V/m}$).`,
    ],
    data: { P, D },
  };
}

/** Unpolarized I0 (W/m^2) through polarizers with axes at 0, a and b degrees. */
function polarItem({ I0, a, b }) {
  const [I1, I2, I3] = polarizerChain(I0, [0, rad(a), rad(b)]);
  return {
    prompt: `Unpolarized light of intensity $${I0}\\ \\text{W/m}^2$ passes through three polarizers in a row. Their transmission axes make angles $0^\\circ$, $${a}^\\circ$ and $${b}^\\circ$ with the vertical. What intensity leaves the third polarizer, **in W/m²**?`,
    answer: num(I3),
    hints: [
      'The first polarizer passes half of unpolarized light, whatever its angle.',
      'After that use Malus\'s law with the angle between **neighboring** axes: $I = I_\\text{in}\\cos^2\\Delta\\theta$.',
      `The angles to use are $${a}^\\circ$ (first to second) and $${b - a}^\\circ$ (second to third).`,
    ],
    solution: [
      'Picture: unpolarized → $0^\\circ$ → $' + a + '^\\circ$ → $' + b + '^\\circ$. Light leaving each polarizer is polarized along that polarizer\'s axis, so each Malus angle is measured from the previous axis.',
      `After the first: $I_1 = \\tfrac12 I_0 = ${sig(I1, 4)}\\ \\text{W/m}^2$, now polarized at $0^\\circ$.`,
      `After the second (turned $${a}^\\circ$ from the first): $I_2 = I_1\\cos^2 ${a}^\\circ = ${sig(I2, 4)}\\ \\text{W/m}^2$.`,
      `After the third (turned $${b} - ${a} = ${b - a}^\\circ$ from the second): $I_3 = I_2\\cos^2 ${b - a}^\\circ = ${sig(I3, 4)}\\ \\text{W/m}^2$.`,
      `Check: $I_3 = \\tfrac12 I_0\\cos^2 ${a}^\\circ\\cos^2 ${b - a}^\\circ$ is below $I_0/2$, as each polarizer can only remove light. Using the total $${b}^\\circ$ from vertical at the last step (instead of $${b - a}^\\circ$) is the classic slip.`,
    ],
    data: { I0, a, b },
  };
}

/** Thin lens of focal length f (cm, negative = diverging), object at dO (cm). */
function lensItem({ f, dO }) {
  const { di, m, real, upright } = thinLens(f, dO);
  const kind = f > 0 ? 'converging' : 'diverging';
  return {
    prompt: `An object stands $${dO}\\ \\text{cm}$ in front of a thin ${kind} lens with focal length $f = ${f}\\ \\text{cm}$. Where is the image, **in cm from the lens** (negative if it is on the same side as the object)?`,
    answer: num(di),
    hints: [
      `Thin-lens equation: $\\dfrac{1}{d_o} + \\dfrac{1}{d_i} = \\dfrac{1}{f}$, with $f ${f > 0 ? '> 0' : '< 0'}$ for a ${kind} lens.`,
      'A negative $d_i$ means a virtual image on the object\'s side; then $m = -d_i/d_o$ tells you upright or inverted.',
      `$\\dfrac{1}{d_i} = \\dfrac{1}{${f < 0 ? `(${f})` : f}} - \\dfrac{1}{${dO}}$: combine over a common denominator, then flip.`,
    ],
    solution: [
      `Signs: ${kind} lens, so $f = ${f}\\ \\text{cm}$; real object, $d_o = +${dO}\\ \\text{cm}$${f > 0 ? (dO > f ? ', outside the focal point' : ', inside the focal point') : ''}.`,
      `$\\dfrac{1}{d_i} = \\dfrac{1}{f} - \\dfrac{1}{d_o} = \\dfrac{1}{${f < 0 ? `(${f})` : f}} - \\dfrac{1}{${dO}} = ${fx(1 / di, 5)}\\ \\text{cm}^{-1}$, so $d_i = ${sig(di, 4)}\\ \\text{cm}$.`,
      `Magnification: $m = -\\dfrac{d_i}{d_o} = -\\dfrac{${sig(di, 4)}}{${dO}} = ${sig(m, 3)}$.`,
      `The image is ${real ? 'real (on the far side of the lens)' : 'virtual (on the object\'s side)'}, ${upright ? 'upright' : 'inverted'} and ${Math.abs(m) > 1 ? 'enlarged' : 'reduced'}. Check: ${real ? 'a real image from one lens is always inverted' : 'a virtual image from one lens is always upright'}${f < 0 ? ', and a diverging lens always gives a reduced virtual image' : ''}.`,
    ],
    data: { f, dO },
  };
}

/** Spherical mirror of radius R (cm, + concave, - convex), object height hO (cm) at dO (cm). */
function mirrorItem({ R, dO, hO }) {
  const f = R / 2;
  const { di, m } = mirror(R, dO);
  const hI = m * hO;
  const kind = R > 0 ? 'concave' : 'convex';
  return {
    prompt: `A $${hO}\\ \\text{cm}$ tall object stands $${dO}\\ \\text{cm}$ in front of a ${kind} mirror whose radius of curvature is $${Math.abs(R)}\\ \\text{cm}$. How tall is the image, **in cm** (negative if inverted)?`,
    answer: num(hI),
    hints: [
      `The focal length is half the radius: $f = R/2$, ${R > 0 ? 'positive for a concave mirror' : 'negative for a convex mirror'}.`,
      'Find $d_i$ from $\\dfrac{1}{d_o} + \\dfrac{1}{d_i} = \\dfrac{1}{f}$, then $h_i = m\\,h_o$ with $m = -d_i/d_o$.',
      `$f = ${sig(f, 3)}\\ \\text{cm}$ and $d_i = ${sig(di, 3)}\\ \\text{cm}$; keep the sign of $m$.`,
    ],
    solution: [
      `Asked: the image height, with its sign (negative = inverted). A spherical mirror focuses halfway to its center of curvature, so $f = R/2 = ${sig(f, 3)}\\ \\text{cm}$ (${R > 0 ? 'positive: concave' : 'negative: convex'}).`,
      `$\\dfrac{1}{d_i} = \\dfrac{1}{${f < 0 ? `(${sig(f, 3)})` : sig(f, 3)}} - \\dfrac{1}{${dO}}$, so $d_i = ${sig(di, 4)}\\ \\text{cm}$ (${di > 0 ? 'positive: a real image in front of the mirror' : 'negative: a virtual image behind the mirror'}).`,
      `$m = -d_i/d_o = ${sig(m, 3)}$, so $h_i = m\\,h_o = (${sig(m, 3)})(${hO}\\ \\text{cm}) = ${sig(hI, 3)}\\ \\text{cm}$: ${m > 0 ? 'upright' : 'inverted'}.`,
      `Check: ${di > 0 ? 'a real image (in front of the mirror) is inverted' : 'a virtual image (behind the mirror) is upright'}${R < 0 ? ', and a convex mirror always makes it smaller' : ''}.`,
    ],
    data: { R, dO, hO },
  };
}

/** Double slit: wavelength lam (nm), separation d (mm), screen at L (m), bright order m. */
function slitItem({ lam, d, L, m }) {
  const dy = fringeSpacing(lam * nm, L, d * mm);
  const y = fringeY(m, lam * nm, L, d * mm);
  return {
    prompt: `Light of wavelength $${lam}\\ \\text{nm}$ falls on two narrow slits $${fx(d, 2)}\\ \\text{mm}$ apart. On a screen $${fx(L, 2)}\\ \\text{m}$ away, how far from the center of the pattern is the bright fringe of order $m = ${m}$, **in mm**?`,
    answer: num(y / mm),
    hints: [
      'Bright fringes: $d\\sin\\theta = m\\lambda$. The screen is far away, so $\\sin\\theta \\approx \\tan\\theta = y/L$.',
      'That gives $y_m = m\\lambda L/d$. Put every length in meters first.',
      `$\\Delta y = ${sci(dy, 3)}\\ \\text{m}$; the order-${m} fringe is ${m} spacings from the center.`,
    ],
    solution: [
      `Asked: the distance from the central bright fringe to order $m = ${m}$. Bright fringes need a whole-wavelength path difference, $d\\sin\\theta = m\\lambda$; the screen is far, so $y = L\\tan\\theta \\approx L\\sin\\theta$ and $y_m = m\\lambda L/d$.`,
      `Fringe spacing: $\\Delta y = \\dfrac{\\lambda L}{d} = \\dfrac{(${lam} \\times 10^{-9})(${fx(L, 2)})}{${sci(d * mm, 3)}} = ${sci(dy, 3)}\\ \\text{m}$.`,
      `$y_{${m}} = ${m}\\,\\Delta y = ${sci(y, 3)}\\ \\text{m} = ${sig(y / mm, 3)}\\ \\text{mm}$.`,
      `Check the small-angle step: $y/L = ${fx(y / L, 4)}$, far below 1.`,
    ],
    data: { lam, d, L, m },
  };
}

/** Grating with perMm lines per mm, wavelength lam (nm): angle of the second-order bright line. */
function gratingItem({ perMm, lam }) {
  const d = gratingSpacing(perMm);
  const th = deg(brightAngle(2, lam * nm, d));
  const top = highestOrder(d, lam * nm);
  return {
    prompt: `Light of wavelength $${lam}\\ \\text{nm}$ falls straight onto a grating with $${perMm}$ lines per millimeter. At what angle from the straight-through direction is the **second-order** bright line, **in degrees**?`,
    answer: num(th, 0.01),
    hints: [
      'The line spacing is $d = (1\\ \\text{mm})/N$: convert to meters.',
      'Bright lines: $d\\sin\\theta = m\\lambda$. The angle is not small here, so use the sine exactly.',
      `$\\sin\\theta_2 = 2\\lambda/d = ${fx((2 * lam * nm) / d, 4)}$; take the inverse sine.`,
    ],
    solution: [
      'Asked: the angle of the second-order line. All the slits reinforce where neighbors differ in path by a whole number of wavelengths: $d\\sin\\theta = m\\lambda$, here with $m = 2$.',
      `$d = \\dfrac{10^{-3}\\ \\text{m}}{${perMm}} = ${sci(d, 4)}\\ \\text{m}$.`,
      `$\\sin\\theta_2 = \\dfrac{2\\lambda}{d} = \\dfrac{2(${lam} \\times 10^{-9})}{${sci(d, 4)}} = ${fx((2 * lam * nm) / d, 4)}$, so $\\theta_2 = ${fx(th, 2)}^\\circ$.`,
      `Check: the order exists because $2\\lambda/d < 1$; since $d/\\lambda = ${fx(d / (lam * nm), 2)}$, the highest order on the screen is $m = ${top}$.`,
    ],
    data: { perMm, lam },
  };
}

/** Single slit: wavelength lam (nm), screen at L (m), measured central band width w (mm): slit width. */
function singleItem({ lam, L, w }) {
  const a = slitForWidth(lam * nm, L, w * mm);
  return {
    prompt: `Laser light of wavelength $${lam}\\ \\text{nm}$ passes through a single narrow slit. On a screen $${fx(L, 1)}\\ \\text{m}$ away the central bright band is $${w}\\ \\text{mm}$ wide (from the first dark fringe on one side to the first on the other). How wide is the slit, **in μm**?`,
    answer: num(a / 1e-6),
    hints: [
      'The first dark fringes sit at $a\\sin\\theta = \\pm\\lambda$.',
      'Small angles: each dark fringe is $y_1 = \\lambda L/a$ from the center, so the band is $w = 2\\lambda L/a$ wide.',
      `Solve for $a = 2\\lambda L/w$ with $w = ${sci(w * mm, 3)}\\ \\text{m}$.`,
    ],
    solution: [
      'Asked: the slit width $a$. The first dark fringes are where the opening cancels itself in pairs, $a\\sin\\theta = \\pm\\lambda$; the given width runs between them.',
      `At small angles $y_1 = L\\tan\\theta \\approx L\\lambda/a$. Each first dark fringe is $w/2 = ${fx(w / 2, 1)}\\ \\text{mm}$ from the center, so $w = 2\\lambda L/a$.`,
      `$a = \\dfrac{2\\lambda L}{w} = \\dfrac{2(${lam} \\times 10^{-9}\\ \\text{m})(${fx(L, 1)}\\ \\text{m})}{${sci(w * mm, 3)}\\ \\text{m}} = ${sci(a, 4)}\\ \\text{m} = ${sig(a / 1e-6, 4)}\\ \\mu\\text{m}$.`,
      `Check: $\\lambda/a = ${sci((lam * nm) / a, 2)}$, small, so the small-angle step holds. A narrower slit would spread the band wider: $w \\propto 1/a$.`,
    ],
    data: { lam, L, w },
  };
}

export default {
  id: 'optics',
  title: 'Light & optics',
  guide: [
    '#### What the exam asks\n- Electromagnetic waves: $c = f\\lambda$, $E = cB$, intensity from the field amplitude or from power over area, radiation pressure, and polarizers (half, then Malus\'s law).\n- Rays: reflection, Snell\'s law, total internal reflection and the critical angle; images in thin lenses and spherical mirrors from the thin-lens equation and a ray sketch.\n- Interference: double-slit fringe positions, thin films with their half-wave flips.\n- Diffraction: single-slit dark fringes and the central band, gratings (angles and highest order), and the Rayleigh limit.',
    '#### Key equations (SI units)\n| Equation | Symbols | Units |\n| --- | --- | --- |\n| $c = f\\lambda$, $E = cB$ | $c = 3.00 \\times 10^8$ | m/s, V/m, T |\n| $I = \\tfrac12 c\\varepsilon_0 E_0^2 = \\dfrac{P}{A}$ | $\\varepsilon_0 = 8.85 \\times 10^{-12}$ | W/m² |\n| $p = I/c$ (absorbed), $2I/c$ (reflected) | radiation pressure | Pa |\n| $I = \\tfrac12 I_0$, then $I = I_\\text{in}\\cos^2\\theta$ | unpolarized, then Malus | W/m² |\n| $n_1\\sin\\theta_1 = n_2\\sin\\theta_2$, $\\sin\\theta_c = n_2/n_1$ | angles from the normal; $v = c/n$, $\\lambda_n = \\lambda/n$ | — |\n| $\\dfrac{1}{d_o} + \\dfrac{1}{d_i} = \\dfrac{1}{f}$, $m = -\\dfrac{d_i}{d_o}$, $f_\\text{mirror} = \\dfrac{R}{2}$ | $f > 0$ converging / concave | m or cm |\n| $d\\sin\\theta = m\\lambda$ (bright), $y_m = \\dfrac{m\\lambda L}{d}$ | double slit or grating, spacing $d$ | m |\n| $2n_f t = m\\lambda$ or $(m + \\tfrac12)\\lambda$ | thin film; which one depends on the flips | m |\n| $a\\sin\\theta = m\\lambda$ (dark), $w = \\dfrac{2\\lambda L}{a}$ | single slit of width $a$ | m |\n| $\\theta_\\text{min} = 1.22\\,\\lambda/D$ | circular aperture $D$ | rad |',
    '#### Templates\n**Image.** Signs first: $f$ (converging/concave $+$), $d_o > 0$. Solve $1/d_i = 1/f - 1/d_o$; $d_i > 0$ real, $< 0$ virtual; $m < 0$ inverted. Confirm with two principal rays.\n\n**Polarizer chain.** Halve for unpolarized light, then multiply by $\\cos^2$ of each angle between neighboring axes.\n\n**Fringes.** Write the condition ($d\\sin\\theta = m\\lambda$ bright for slits, $a\\sin\\theta = m\\lambda$ dark for one slit), then use $y = L\\tan\\theta \\approx L\\sin\\theta$ only when the angle is small.\n\n**Thin film.** Count the half-wave flips (one at each reflection off a higher index). Zero or two flips: bright when $2n_ft = m\\lambda$. One flip: bright when $2n_ft = (m + \\tfrac12)\\lambda$.',
    '#### Traps\n- Angles in Snell\'s law are measured from the normal, not from the surface.\n- Total internal reflection only happens going into a lower index.\n- The first polarizer halves unpolarized light; Malus\'s law uses the angle between neighboring axes.\n- In a medium the frequency stays the same; speed and wavelength drop by $n$. Use $\\lambda/n$ inside a film.\n- The double-slit $m$ counts bright fringes; the single-slit $m$ counts dark ones.\n- Convert nm and mm to meters; keep a grating\'s angle exact (it is rarely small).',
  ],
  items: [
    quick(
      'q-em-ratio',
      'the magnetic field of a light wave',
      'A light wave in vacuum has an electric-field amplitude of $600\\ \\text{V/m}$. What is its magnetic-field amplitude?',
      [
        { label: `$${sig(EM * 1e6, 3)}\\ \\mu\\text{T}$`, why: `Right: $B_0 = E_0/c = 600/(3.00 \\times 10^8) = ${sci(EM, 3)}\\ \\text{T}$.` },
        { label: `$${sci(EM_TIMES, 3)}\\ \\text{T}$`, why: 'This multiplies by $c$. The magnetic field of light is tiny in tesla: divide by $c$.' },
        { label: `$${sci(EM_SQ, 3)}\\ \\text{T}$`, why: 'This divides by $c^2$; the relation is $E = cB$, one power of $c$.' },
        { label: '$600\\ \\mu\\text{T}$', why: 'The two amplitudes are not numerically equal in SI units; they are linked by $E = cB$.' },
      ],
      'In an electromagnetic wave $E = cB$ at every instant.',
      [
        'In a light wave the two fields rise and fall together, and Maxwell\'s equations lock their sizes: $E = cB$ at every point and instant, so the amplitudes obey $E_0 = cB_0$.',
        `$B_0 = \\dfrac{E_0}{c} = \\dfrac{600\\ \\text{V/m}}{3.00 \\times 10^8\\ \\text{m/s}} = ${sci(EM, 3)}\\ \\text{T} = ${sig(EM * 1e6, 3)}\\ \\mu\\text{T}$.`,
        'Check: $\\text{V/m} \\div \\text{m/s} = \\text{V·s/m}^2 = \\text{T}$. Microtesla is tiny, yet the magnetic field carries half the wave\'s energy.',
      ],
    ),
    quick(
      'q-intensity-scale',
      'intensity and field amplitude',
      'The electric-field amplitude of a light wave is doubled. By what factor does its intensity change?',
      [
        { label: `$\\times ${sig(IS, 1)}$`, why: 'Right: $I = \\tfrac12 c\\varepsilon_0 E_0^2$, so doubling $E_0$ multiplies $I$ by $2^2 = 4$.' },
        { label: '$\\times 2$', why: 'Intensity goes as the square of the amplitude, not linearly.' },
        { label: '$\\times \\sqrt{2}$', why: 'That would be the amplitude change for a doubled intensity: the relation runs the other way.' },
        { label: '$\\times 8$', why: 'Only $E_0$ appears, squared; there is no third power.' },
      ],
      'Write $I$ in terms of $E_0$.',
      [
        'Intensity is energy flow, and the energy stored in a field goes as its square: $I = \\tfrac12 c\\varepsilon_0 E_0^2$, so $I \\propto E_0^2$.',
        `$(2E_0)^2 = 4E_0^2$, so the intensity grows by a factor of $${sig(IS, 1)}$. (The magnetic amplitude doubles too, since $B_0 = E_0/c$.)`,
      ],
    ),
    quick(
      'q-pressure',
      'radiation pressure',
      'The same beam shines first on a black (absorbing) card, then on a mirror facing the beam squarely. How does the radiation pressure on the mirror compare?',
      [
        { label: `$${sig(RP, 1)}$ times as large`, why: 'Right: reflected light reverses its momentum, so the change in momentum, and the pressure $2I/c$, is twice the absorbed value $I/c$.' },
        { label: 'The same', why: 'An absorber only stops the light\'s momentum; a mirror stops it and sends it back.' },
        { label: 'Half as large', why: 'A mirror does not let the momentum pass by; it reverses it, which takes a larger push.' },
        { label: 'Zero, because the light carries its energy away again', why: 'The reflected light keeps its energy, but its momentum is reversed, and that takes a force.' },
      ],
      'Pressure is the rate of momentum change per area.',
      [
        'Light of energy $U$ carries momentum $U/c$; the force on a surface is the rate at which it changes the light\'s momentum, and pressure is that force per area.',
        'Absorbed: the momentum goes from $U/c$ to 0, a change of $U/c$, so $p = I/c$.',
        `Reflected: it goes from $+U/c$ to $-U/c$, a change of $2U/c$, so $p = 2I/c$, $${sig(RP, 1)}$ times as much (like a ball that bounces versus one that sticks).`,
      ],
    ),
    quick(
      'q-polarizers',
      'two polarizers',
      'Unpolarized light of intensity $I_0$ passes through a polarizer with a vertical axis, then a second polarizer whose axis is $60^\\circ$ from vertical. What intensity gets through?',
      [
        { label: `$${sig(PZ, 3)}\\,I_0$`, why: `Right: the first passes $\\tfrac12 I_0$; the second $\\tfrac12 I_0\\cos^2 60^\\circ = ${sig(PZ, 3)}\\,I_0$.` },
        { label: `$${sig(PZ_NOHALF, 3)}\\,I_0$`, why: 'This applies Malus\'s law to the unpolarized light. The first polarizer passes only half of it.' },
        { label: `$${sig(PZ_SIN, 3)}\\,I_0$`, why: 'Malus\'s law uses $\\cos^2$ of the angle between the axes, not $\\sin^2$.' },
        { label: `$${sig(PZ_FIRST, 3)}\\,I_0$`, why: 'That is what leaves the first polarizer; the second one cuts it further.' },
      ],
      'Halve, then multiply by $\\cos^2\\theta$.',
      [
        'First polarizer: unpolarized light has no direction to measure an angle from, and $\\cos^2\\theta$ averages to $\\tfrac12$ over all directions, so it passes $\\tfrac12 I_0$, polarized vertically.',
        'Second polarizer: the light is now polarized $60^\\circ$ from its axis, so Malus\'s law applies; the passed field is $E\\cos 60^\\circ$ and the intensity goes as its square.',
        `$I = \\tfrac12 I_0 \\cos^2 60^\\circ = \\tfrac12 I_0 (0.5)^2 = ${sig(PZ, 3)}\\,I_0$.`,
      ],
    ),
    quick(
      'q-medium',
      'light entering water',
      'Light passes from air into water ($n = 1.33$). What happens to its frequency, speed and wavelength?',
      [
        { label: 'Frequency stays the same; speed and wavelength both drop by $n$', why: 'Right: the wave crests arrive at the boundary at the source\'s rate, so $f$ is fixed; $v = c/n$ and $\\lambda = v/f$ shrink together.' },
        { label: 'Wavelength stays the same; frequency and speed drop', why: 'The frequency is set by the source and cannot change at a boundary; it is the wavelength that adjusts.' },
        { label: 'All three drop by $n$', why: 'If $f$ and $\\lambda$ both dropped by $n$, $v = f\\lambda$ would drop by $n^2$.' },
        { label: 'Speed rises; frequency and wavelength stay the same', why: 'Light is slower in a material: $v = c/n$ with $n > 1$.' },
      ],
      'Which quantity must match on both sides of the boundary, crest for crest?',
      [
        'At the boundary the crests cannot pile up or vanish: as many arrive per second as leave, so $f$ is the same on both sides.',
        'The index is defined by the speed, $n = c/v$, so in water $v = c/1.33$.',
        'With $f$ fixed, $\\lambda = v/f$ falls by the same factor 1.33. Check: $v = f\\lambda$ then drops by exactly $n$, as it must.',
      ],
    ),
    quick(
      'q-snell',
      'refraction into water',
      'A ray in air hits a flat water surface ($n = 1.33$) at $40^\\circ$ from the normal. At what angle from the normal does it travel in the water?',
      [
        { label: `$${fx(SN, 1)}^\\circ$`, why: `Right: $\\sin\\theta_2 = \\sin 40^\\circ/1.33 = ${fx(Math.sin(rad(SN)), 3)}$, bent toward the normal.` },
        { label: `$${fx(SN_FLIP, 1)}^\\circ$`, why: 'This multiplies by 1.33: going into a higher index the ray bends toward the normal, so the angle shrinks.' },
        { label: `$${fx(SN_DIV, 1)}^\\circ$`, why: 'Snell\'s law relates the sines of the angles, not the angles themselves.' },
        { label: '$40.0^\\circ$', why: 'Only a ray along the normal passes undeviated; at $40^\\circ$ it bends.' },
      ],
      '$n_1\\sin\\theta_1 = n_2\\sin\\theta_2$.',
      [
        'Snell\'s law, $n_1\\sin\\theta_1 = n_2\\sin\\theta_2$, with both angles from the normal: air $n_1 = 1.00$, $\\theta_1 = 40^\\circ$; water $n_2 = 1.33$.',
        `$\\sin\\theta_2 = \\dfrac{1.00 \\sin 40^\\circ}{1.33} = \\dfrac{${fx(Math.sin(rad(40)), 4)}}{1.33} = ${fx(Math.sin(rad(SN)), 4)}$, so $\\theta_2 = \\sin^{-1}(${fx(Math.sin(rad(SN)), 4)}) = ${fx(SN, 1)}^\\circ$.`,
        'Check: into the slower medium the ray bends toward the normal, so $\\theta_2 < 40^\\circ$.',
      ],
    ),
    quick(
      'q-critical',
      'the critical angle',
      'Light inside glass ($n = 1.50$) meets a glass–air surface. Above what angle of incidence is it totally internally reflected?',
      [
        { label: `$${fx(CR, 1)}^\\circ$`, why: `Right: $\\sin\\theta_c = n_2/n_1 = 1/1.50$, so $\\theta_c = ${fx(CR, 1)}^\\circ$.` },
        { label: `$${fx(CR_COS, 1)}^\\circ$`, why: 'This used the cosine: $\\theta_c$ is where the refracted angle reaches $90^\\circ$, giving $\\sin\\theta_c = n_2/n_1$.' },
        { label: `$${fx(CR_TAN, 1)}^\\circ$`, why: 'This used the tangent ($\\tan\\theta = n_2/n_1$ is Brewster\'s polarizing angle), not the critical-angle condition.' },
        { label: 'None: total internal reflection cannot happen here', why: 'It happens going into a lower index, which glass to air is.' },
      ],
      'Set the refracted angle to $90^\\circ$ in Snell\'s law.',
      [
        'Going from glass into air (a lower index), the ray bends away from the normal; the critical angle is the incidence angle at which the refracted ray just skims the surface, $\\theta_2 = 90^\\circ$.',
        `Snell: $1.50\\sin\\theta_c = 1.00\\sin 90^\\circ \\Rightarrow \\sin\\theta_c = \\dfrac{1.00}{1.50} = 0.667 \\Rightarrow \\theta_c = ${fx(CR, 1)}^\\circ$.`,
        'Beyond it Snell would need $\\sin\\theta_2 > 1$: no refracted ray exists, and all the light reflects.',
      ],
    ),
    quick(
      'q-lens-image',
      'a converging lens',
      'An object sits $30\\ \\text{cm}$ from a converging lens with $f = 20\\ \\text{cm}$. Describe the image.',
      [
        { label: `Real, inverted, $${sig(LI.di, 2)}\\ \\text{cm}$ beyond the lens, ${sig(Math.abs(LI.m), 1)} times as tall`, why: `Right: $1/d_i = 1/20 - 1/30$ gives $d_i = ${sig(LI.di, 2)}\\ \\text{cm}$ and $m = -${sig(LI.di, 2)}/30 = ${sig(LI.m, 1)}$.` },
        { label: `Virtual, upright, $${sig(LI.di, 2)}\\ \\text{cm}$ in front of the lens`, why: 'Virtual images from a converging lens need the object inside $f$; here $d_o > f$.' },
        { label: `Real, inverted, $${sig(1 / (1 / 20 + 1 / 30), 2)}\\ \\text{cm}$ beyond the lens`, why: 'This adds $1/f$ and $1/d_o$; the equation gives $1/d_i = 1/f - 1/d_o$.' },
        { label: 'Real, inverted and smaller than the object', why: 'The image is smaller only when the object is beyond $2f = 40\\ \\text{cm}$; at $30\\ \\text{cm}$ it is enlarged.' },
      ],
      '$1/d_i = 1/f - 1/d_o$, then $m = -d_i/d_o$.',
      [
        'Signs: converging lens, so $f = +20\\ \\text{cm}$; real object, $d_o = +30\\ \\text{cm}$, between $f$ and $2f$, so expect a real, inverted, enlarged image.',
        `Thin-lens equation: $\\dfrac{1}{d_i} = \\dfrac{1}{f} - \\dfrac{1}{d_o} = \\dfrac{1}{20} - \\dfrac{1}{30} = \\dfrac{3 - 2}{60} = \\dfrac{1}{60}$, so $d_i = +${sig(LI.di, 2)}\\ \\text{cm}$: positive, real, beyond the lens.`,
        `$m = -\\dfrac{d_i}{d_o} = -\\dfrac{60}{30} = ${sig(LI.m, 1)}$: inverted and twice as tall, as expected.`,
      ],
    ),
    quick(
      'q-diverging',
      'a diverging lens',
      'What kind of image does a single diverging lens form of a real object, wherever the object is placed?',
      [
        { label: 'Virtual, upright and smaller', why: 'Right: with $f < 0$ and $d_o > 0$, $d_i$ is always negative with $|d_i| < d_o$, so $0 < m < 1$.' },
        { label: 'Real, inverted and smaller', why: 'Rays leaving a diverging lens spread apart, so they never meet to form a real image.' },
        { label: 'Virtual, upright and larger', why: 'That is a magnifying glass, a converging lens with the object inside $f$.' },
        { label: 'It depends on whether the object is inside or outside the focal length', why: 'For a converging lens it does; for a diverging lens every real object gives the same kind of image.' },
      ],
      'Try $f = -10\\ \\text{cm}$ with a few object distances.',
      [
        'With $f < 0$ and $d_o > 0$, both terms of $1/d_i = 1/f - 1/d_o$ are negative, so $d_i < 0$ for every object: the image is virtual, on the object\'s side.',
        'Also $|1/d_i| = 1/|f| + 1/d_o > 1/d_o$, so $|d_i| < d_o$, and $m = -d_i/d_o$ lies between 0 and 1: upright and reduced.',
        'Check: $f = -10$, $d_o = 10$ gives $d_i = -5$, $m = +0.5$.',
      ],
    ),
    quick(
      'q-mirror-close',
      'close to a concave mirror',
      'An object sits $10\\ \\text{cm}$ in front of a concave mirror with radius of curvature $40\\ \\text{cm}$. Where is the image?',
      [
        { label: `$${sig(Math.abs(MC.di), 2)}\\ \\text{cm}$ behind the mirror, upright, $\\times ${sig(MC.m, 1)}$`, why: `Right: $f = 20\\ \\text{cm}$, $1/d_i = 1/20 - 1/10$ gives $d_i = ${sig(MC.di, 2)}\\ \\text{cm}$: virtual, $m = +${sig(MC.m, 1)}$.` },
        { label: `$${sig(Math.abs(MC.di), 2)}\\ \\text{cm}$ in front of the mirror, inverted`, why: 'A negative $d_i$ means a virtual image behind the mirror; the object is inside the focal point.' },
        { label: `$${sig(Math.abs(thinLens(40, 10).di), 3)}\\ \\text{cm}$ behind the mirror, upright`, why: 'This used $f = R = 40\\ \\text{cm}$. A mirror\'s focal length is half its radius.' },
        { label: 'No image forms: the reflected rays leave parallel', why: 'That happens with the object at the focal point, $20\\ \\text{cm}$ away, not $10\\ \\text{cm}$.' },
      ],
      '$f = R/2$, then the same equation as a lens.',
      [
        'A spherical mirror focuses parallel rays halfway to its center of curvature: $f = R/2 = +20\\ \\text{cm}$ (positive for concave). The object, at $10\\ \\text{cm}$, is inside $f$.',
        `Mirror equation: $\\dfrac{1}{d_i} = \\dfrac{1}{20} - \\dfrac{1}{10} = \\dfrac{1 - 2}{20} = -\\dfrac{1}{20}$, so $d_i = ${sig(MC.di, 2)}\\ \\text{cm}$: negative, a virtual image behind the mirror.`,
        `$m = -d_i/d_o = -(${sig(MC.di, 2)})/10 = +${sig(MC.m, 1)}$: upright and enlarged (a shaving mirror).`,
      ],
    ),
    quick(
      'q-fringe-spacing',
      'double-slit fringe spacing',
      'Light of $600\\ \\text{nm}$ passes two slits $0.25\\ \\text{mm}$ apart onto a screen $1.5\\ \\text{m}$ away. How far apart are neighboring bright fringes?',
      [
        { label: `$${sig(FS / mm, 3)}\\ \\text{mm}$`, why: `Right: $\\Delta y = \\lambda L/d = (600 \\times 10^{-9})(1.5)/(2.5 \\times 10^{-4}) = ${sci(FS, 3)}\\ \\text{m}$.` },
        { label: `$${sig((2 * FS) / mm, 3)}\\ \\text{mm}$`, why: 'That is $2\\lambda L/d$, the single-slit central-band formula with $d$ in place of $a$.' },
        { label: `$${sig(FS / 2 / mm, 3)}\\ \\text{mm}$`, why: 'That is the distance from a bright fringe to the next dark one, half the spacing.' },
        { label: `$${sig(FS_MM / mm, 3)}\\ \\text{mm}$`, why: 'The slit separation was left in millimeters; convert it to $2.5 \\times 10^{-4}\\ \\text{m}$.' },
      ],
      '$\\Delta y = \\lambda L/d$, all lengths in meters.',
      [
        'Bright fringes: $d\\sin\\theta = m\\lambda$. At small angles $y = L\\tan\\theta \\approx L\\sin\\theta$, so $y_m = m\\lambda L/d$ and neighbors are $\\Delta y = \\lambda L/d$ apart.',
        `$\\Delta y = \\dfrac{(6.00 \\times 10^{-7}\\ \\text{m})(1.5\\ \\text{m})}{2.5 \\times 10^{-4}\\ \\text{m}} = ${sci(FS, 3)}\\ \\text{m} = ${sig(FS / mm, 3)}\\ \\text{mm}$.`,
        `Check: $\\lambda/d = ${sci((600 * nm) / (0.25 * mm), 2)}$ rad, tiny, so the small-angle step holds.`,
      ],
    ),
    quick(
      'q-film',
      'a soap film',
      'A soap film ($n = 1.33$) in air is lit from straight on. What is the thinnest film that reflects $550\\ \\text{nm}$ light strongly?',
      [
        { label: `$${sig(TF / nm, 3)}\\ \\text{nm}$`, why: 'Right: one half-wave flip (at the front surface), so bright needs $2n_ft = \\tfrac12\\lambda$: $t = \\lambda/(4n_f)$.' },
        { label: `$${sig(TF_DARK / nm, 3)}\\ \\text{nm}$`, why: 'This ignores the flip at the air-to-soap reflection; with one flip, $2n_ft = \\lambda$ cancels instead.' },
        { label: `$${sig(TF_NO_N / nm, 3)}\\ \\text{nm}$`, why: 'Inside the film the wavelength is $\\lambda/n_f$: divide by 1.33.' },
        { label: `$${sig(TF_HALF / nm, 3)}\\ \\text{nm}$`, why: 'This both ignores the flip and leaves out the film\'s index.' },
      ],
      'Count the flips: air to soap (higher index, flip); soap to air (lower index, no flip).',
      [
        'Flips: the front reflection (air → soap, low to high index) gets a half-wave flip; the back one (soap → air, high to low) does not. One flip in total.',
        'The back ray travels an extra $2n_ft$ (down and back, counted in the film\'s wavelength $\\lambda/n_f$). With one flip already putting them half a wave apart, they reinforce when $2n_ft = (m + \\tfrac12)\\lambda$.',
        `Thinnest ($m = 0$): $2n_ft = \\tfrac12\\lambda$, so $t = \\dfrac{\\lambda}{4n_f} = \\dfrac{550\\ \\text{nm}}{4(1.33)} = ${sig(TF / nm, 3)}\\ \\text{nm}$.`,
      ],
    ),
    quick(
      'q-single-slit',
      'narrowing a slit',
      'Laser light makes a single-slit pattern on a screen. The slit is made narrower. What happens to the central bright band?',
      [
        { label: 'It gets wider', why: 'Right: the first dark fringe sits at $\\sin\\theta = \\lambda/a$, so a smaller $a$ pushes it out: $w = 2\\lambda L/a$.' },
        { label: 'It gets narrower', why: 'Squeezing the opening spreads the light more, the opposite of a shadow getting sharper.' },
        { label: 'It stays the same width but gets dimmer', why: 'It does dim, but its width depends on $a$ too: $w \\propto 1/a$.' },
        { label: 'It splits into many equally bright fringes', why: 'Equal fringes come from many slits (a grating); one slit gives one wide bright center.' },
      ],
      'Where is the first dark fringe?',
      [
        'Dark fringes of one slit: $a\\sin\\theta = m\\lambda$ ($m = \\pm1, \\pm2, \\ldots$), where the opening splits into strips that cancel in pairs. A narrower opening needs a bigger angle to build up the same path difference $\\lambda$.',
        'The central band runs between $m = \\pm 1$, with width $w \\approx 2\\lambda L/a$: halve $a$ and the band doubles in width (and gets dimmer).',
      ],
    ),
    quick(
      'q-grating-orders',
      'orders of a grating',
      'Light of $500\\ \\text{nm}$ falls on a grating with $600$ lines per millimeter. What is the highest bright order that appears?',
      [
        { label: `$m = ${GO}$`, why: `Right: $d = 1.667\\ \\mu\\text{m}$ and $\\sin\\theta = m\\lambda/d \\le 1$ gives $m \\le ${fx(gratingSpacing(600) / (500 * nm), 2)}$, so $m = ${GO}$.` },
        { label: `$m = ${GO + 1}$`, why: `This rounds $${fx(gratingSpacing(600) / (500 * nm), 2)}$ up; that order would need $\\sin\\theta > 1$.` },
        { label: `$m = ${2 * GO + 1}$`, why: `That counts every bright line: orders $-${GO}$ to $+${GO}$, including the center. The highest order is $${GO}$.` },
        { label: '$m = 1$', why: 'Higher orders appear whenever $m\\lambda < d$; here $d$ is more than three wavelengths.' },
      ],
      'The largest $m$ with $m\\lambda/d \\le 1$.',
      [
        'Bright lines: $d\\sin\\theta = m\\lambda$. Since $\\sin\\theta$ cannot exceed 1, an order exists only if $m \\le d/\\lambda$.',
        `$d = 10^{-3}\\ \\text{m}/600 = ${sci(gratingSpacing(600), 4)}\\ \\text{m}$, and $d/\\lambda = ${sci(gratingSpacing(600), 4)}/(5.00 \\times 10^{-7}) = ${fx(gratingSpacing(600) / (500 * nm), 3)}$.`,
        `The largest whole number below that is $m = ${GO}$ (at $\\sin\\theta = ${fx((GO * 500 * nm) / gratingSpacing(600), 2)}$, about $${fx(deg(Math.asin((GO * 500 * nm) / gratingSpacing(600))), 0)}^\\circ$).`,
      ],
    ),
    quick(
      'q-rayleigh',
      'resolving two stars',
      'A telescope cannot quite separate two close stars. Which change helps it resolve them?',
      [
        { label: 'A larger mirror, or observing at a shorter wavelength', why: 'Right: the smallest resolvable angle is $1.22\\lambda/D$; it shrinks with larger $D$ or smaller $\\lambda$.' },
        { label: 'A smaller aperture to sharpen the image', why: 'A smaller opening diffracts more, blurring each star into a wider disk.' },
        { label: 'Observing at a longer wavelength, such as infrared', why: 'Longer $\\lambda$ widens the diffraction disks and makes the limit worse.' },
        { label: 'Using a stronger eyepiece', why: 'Magnifying a diffraction-blurred image only enlarges the blur; the limit is set by $\\lambda/D$.' },
      ],
      'Rayleigh: $\\theta_\\text{min} = 1.22\\,\\lambda/D$.',
      [
        'The telescope\'s opening diffracts, so each star becomes a small disk; two are just resolved when the center of one lies on the first dark ring of the other, $\\theta_\\text{min} = 1.22\\lambda/D$.',
        'Bigger $D$ or shorter $\\lambda$ shrinks $\\theta_\\text{min}$. Magnification, exposure time and smaller apertures do not help: they enlarge, brighten or widen the same blur.',
      ],
    ),
    {
      id: 'blanks-medium',
      kind: 'blanks',
      title: 'Fill in: light entering glass',
      prompt: 'Light of wavelength $600\\ \\text{nm}$ (in vacuum) enters glass with $n = 1.50$. Fill in its wavelength and speed in the glass, and what its frequency does.',
      lines: [
        [{ tex: `\\lambda_\\text{glass} = \\blank{l}\\ \\text{nm} \\qquad v = \\blank{v} \\times 10^8\\ \\text{m/s}`, blanks: { l: { answer: num(BM.lam / nm) }, v: { answer: num(BM.v / 1e8) } } }],
        ['\\text{Its frequency}', chip('f', ['increases', 'decreases', 'stays the same'], 'stays the same')],
      ],
      solution: [
        'The frequency is set by the source: crests cross the boundary at the rate they arrive, so $f$ is the same on both sides.',
        `Speed: $n = c/v$, so $v = c/n = (3.00 \\times 10^8\\ \\text{m/s})/1.50 = ${sci(BM.v, 3)}\\ \\text{m/s}$.`,
        `Wavelength: $\\lambda = v/f$ with the same $f$, so it drops by the same factor: $\\lambda_\\text{glass} = \\lambda/n = 600\\ \\text{nm}/1.50 = ${sig(BM.lam / nm, 3)}\\ \\text{nm}$.`,
      ],
    },
    {
      id: 'blanks-images',
      kind: 'blanks',
      title: 'Fill in: what kind of image',
      prompt: 'Choose the words that describe each image.',
      lines: [
        ['\\text{Converging lens, object beyond } 2f\\text{: image is}', chip('c1', REAL, 'real'), '\\text{and}', chip('c2', UP, 'inverted')],
        ['\\text{Converging lens, object inside } f\\text{: image is}', chip('m1', REAL, 'virtual'), '\\text{and}', chip('m2', UP, 'upright')],
        ['\\text{Convex mirror, any object: image is}', chip('x1', REAL, 'virtual'), '\\text{and}', chip('x2', UP, 'upright')],
      ],
      solution: [
        'Sign rules: $d_i > 0$ real, $d_i < 0$ virtual; $m = -d_i/d_o$, so a real image (from a real object) is inverted and a virtual one upright.',
        'Beyond $2f$: $f < d_i < 2f$, real, inverted and reduced (a camera).',
        'Inside $f$: $1/d_i = 1/f - 1/d_o < 0$, virtual, upright and enlarged (a magnifying glass).',
        'Convex mirror: $f < 0$, so like a diverging lens it always gives a virtual, upright, reduced image (a car\'s side mirror).',
      ],
    },
    {
      id: 'wo-laser',
      kind: 'workout',
      title: 'Problem: the field in a laser beam',
      ...laserItem({ P: 5, D: 2 }),
      rubric: [
        'Beam area from the radius, in m² (1 point).',
        'Intensity $I = P/A$ in W/m² (2 points).',
        '$I = \\tfrac12 c\\varepsilon_0E_0^2$ solved for $E_0$ and evaluated in V/m (2 points).',
      ],
      generate(rand) {
        return laserItem({ P: rand.int(1, 10), D: rand.int(1, 6) * 0.5 });
      },
    },
    {
      id: 'wo-polarizers',
      kind: 'workout',
      title: 'Problem: three polarizers',
      ...polarItem({ I0: 800, a: 30, b: 75 }),
      rubric: [
        'First polarizer halves the unpolarized light (1 point).',
        'Malus\'s law with the angle between neighboring axes at each later polarizer (3 points).',
        'Final intensity in W/m² (1 point).',
      ],
      generate(rand) {
        const a = rand.int(1, 8) * 10;
        return polarItem({ I0: rand.int(2, 20) * 50, a, b: a + rand.int(1, 8) * 10 });
      },
    },
    {
      id: 'wo-lens',
      kind: 'workout',
      title: 'Problem: locating a lens image',
      ...lensItem({ f: 15, dO: 10 }),
      rubric: [
        'Sign of $f$ set by the lens type (1 point).',
        'Thin-lens equation solved for $d_i$ with its sign (2 points).',
        'Magnification $-d_i/d_o$ and the image described: real or virtual, upright or inverted (2 points).',
      ],
      generate(rand) {
        for (;;) {
          const f = rand.int(2, 6) * 5 * rand.pick([1, -1]);
          const dO = rand.int(1, 12) * 5;
          if (Math.abs(dO - f) >= 5) return lensItem({ f, dO });
        }
      },
    },
    {
      id: 'wo-mirror',
      kind: 'workout',
      title: 'Problem: the image in a curved mirror',
      ...mirrorItem({ R: 30, dO: 25, hO: 3 }),
      rubric: [
        '$f = R/2$ with the sign for concave or convex (1 point).',
        'Mirror equation solved for $d_i$ (2 points).',
        '$m = -d_i/d_o$ and $h_i = m h_o$ with its sign (2 points).',
      ],
      generate(rand) {
        for (;;) {
          const R = rand.int(2, 8) * 10 * rand.pick([1, -1]);
          const dO = rand.int(1, 10) * 5;
          if (Math.abs(dO - R / 2) >= 5) return mirrorItem({ R, dO, hO: rand.int(1, 6) });
        }
      },
    },
    {
      id: 'wo-double-slit',
      kind: 'workout',
      title: 'Problem: where a bright fringe lands',
      ...slitItem({ lam: 550, d: 0.2, L: 2, m: 3 }),
      rubric: [
        'Bright condition $d\\sin\\theta = m\\lambda$ (1 point).',
        'Small-angle step $\\sin\\theta \\approx y/L$, giving $y_m = m\\lambda L/d$ (2 points).',
        'Lengths in meters and the answer in mm (2 points).',
      ],
      generate(rand) {
        return slitItem({ lam: rand.int(40, 70) * 10, d: rand.int(1, 8) * 0.05, L: rand.int(4, 12) * 0.25, m: rand.int(1, 4) });
      },
    },
    {
      id: 'wo-grating',
      kind: 'workout',
      title: 'Problem: a diffraction grating',
      ...gratingItem({ perMm: 500, lam: 600 }),
      rubric: [
        'Line spacing $d = 1/N$ in meters (1 point).',
        '$d\\sin\\theta = m\\lambda$ with $m = 2$, solved exactly (no small-angle step) (3 points).',
        'Angle in degrees (1 point).',
      ],
      generate(rand) {
        for (;;) {
          const perMm = rand.pick([100, 200, 300, 400, 500, 600]);
          const lam = rand.int(40, 70) * 10;
          if (highestOrder(gratingSpacing(perMm), lam * nm) >= 2) return gratingItem({ perMm, lam });
        }
      },
    },
    {
      id: 'wo-single-slit',
      kind: 'workout',
      title: 'Problem: measuring a slit',
      ...singleItem({ lam: 633, L: 3, w: 12 }),
      rubric: [
        'First dark fringes at $a\\sin\\theta = \\pm\\lambda$ (1 point).',
        'Central width $w = 2\\lambda L/a$ (small angles) (2 points).',
        'Solved for $a$ in SI units and given in μm (2 points).',
      ],
      generate(rand) {
        return singleItem({ lam: rand.pick([450, 532, 589, 633, 650]), L: rand.int(2, 8) * 0.5, w: rand.int(4, 30) });
      },
    },
    {
      id: 'wo-fringe-derivation',
      kind: 'workout',
      title: 'Derivation: double-slit bright fringes',
      prompt: 'Two narrow slits a distance $d$ apart are lit by the same light of wavelength $\\lambda$; a screen is a distance $L \\gg d$ away. Derive the condition for bright fringes, $d\\sin\\theta = m\\lambda$, and from it the positions $y_m = \\dfrac{m\\lambda L}{d}$ on the screen. State where you use $L \\gg d$ and the small-angle approximation.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'With the screen far away, the two rays to a point on it are nearly parallel. Drop a perpendicular from one slit onto the other ray.',
        'The extra path is one side of a small right triangle with hypotenuse $d$. Bright means the waves arrive in step.',
      ],
      solution: [
        '**Path difference.** For $L \\gg d$ the rays from both slits to a point at angle $\\theta$ are nearly parallel. Dropping a perpendicular from the upper slit onto the lower ray cuts off a right triangle with hypotenuse $d$ and angle $\\theta$, so the lower ray travels $\\Delta r = d\\sin\\theta$ farther.',
        '**Bright condition.** The slits are in phase, so the waves arrive in phase when the extra path is a whole number of wavelengths: $d\\sin\\theta = m\\lambda$, $m = 0, \\pm1, \\pm2, \\ldots$ (dark: $d\\sin\\theta = (m + \\tfrac12)\\lambda$).',
        '**Onto the screen.** The point is at height $y = L\\tan\\theta$. For small angles $\\tan\\theta \\approx \\sin\\theta \\approx \\theta$, so $y \\approx L\\sin\\theta$.',
        '**Result.** $y_m = L\\,\\dfrac{m\\lambda}{d} = \\dfrac{m\\lambda L}{d}$: equally spaced fringes, $\\Delta y = \\lambda L/d$ apart.',
      ],
      rubric: [
        'Parallel-ray argument ($L \\gg d$) giving $\\Delta r = d\\sin\\theta$, with a sketch or the triangle described (3 points).',
        'Bright when $\\Delta r = m\\lambda$, with the reason (in phase) (2 points).',
        '$y = L\\tan\\theta$ and the small-angle step stated (2 points).',
        'Final $y_m = m\\lambda L/d$ (1 point).',
      ],
    },
    {
      id: 'explain-interference',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'Explain how a double-slit pattern and a single-slit pattern differ: what interferes in each, what condition gives bright or dark fringes, how the fringe widths depend on the slit dimensions, and what you see with real slits that have both a width and a separation.',
      points: [
        'Double slit: waves from two sources a distance $d$ apart interfere; bright when $d\\sin\\theta = m\\lambda$, evenly spaced fringes $\\Delta y = \\lambda L/d$.',
        'Single slit: waves from different parts of one opening of width $a$ interfere; dark when $a\\sin\\theta = m\\lambda$ ($m \\ne 0$), with a central band $2\\lambda L/a$ twice as wide as the side bands.',
        'Both scale inversely: smaller $d$ or $a$ spreads the pattern; longer $\\lambda$ spreads it too.',
        'Real double slits: the fine double-slit fringes sit under the single-slit envelope; orders that fall on an envelope zero go missing.',
      ],
    },
  ],
};
