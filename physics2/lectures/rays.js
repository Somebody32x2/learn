import { C } from '../../lectern/src/core/stage.js';
import { MEDIA, refract, criticalAngle, thinLens, speedIn, toDeg, toRad, CROWN_GLASS, maxCladding, objectFor, objectForMagnification, prism } from '../model/optics.js';
import { bench, boundary, refraction, fibre, prismFan, mirror } from '../lib/optics.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (x, d = 1) => x.toFixed(d).replace('-', '-');
/** A signed number for substitution: negatives in parentheses. */
const par = (v) => (v < 0 ? `(${v})` : `${v}`);
const deg = (rad, d = 1) => toDeg(rad).toFixed(d);

// Snell demo: air into glass at 40 degrees
const SN = { n1: MEDIA.air.n, n2: MEDIA.glass.n, th1: toRad(40) };
const SN_TH2 = refract(SN.n1, SN.n2, SN.th1);

// critical angles
const TH_C_GLASS = criticalAngle(MEDIA.glass.n, MEDIA.air.n);
const TH_C_DIAMOND = criticalAngle(MEDIA.diamond.n, MEDIA.air.n);

// carried quizzes
const TH_C_WATER = toDeg(criticalAngle(MEDIA.water.n, MEDIA.air.n));
const GW_TH2 = toDeg(refract(1.5, 1.33, toRad(30)));
const GW_TC = toDeg(criticalAngle(1.5, 1.33));
const INSIDE = thinLens(10, 6);

// dispersion through a 60 degree crown-glass prism, 50 degrees in
const PR_A = toRad(60);
const PR_TH1 = toRad(50);
const PR_RED = prism(CROWN_GLASS.red.n, PR_A, PR_TH1);
const PR_VIO = prism(CROWN_GLASS.violet.n, PR_A, PR_TH1);

// fibre lab
const FIB = { n1: 1.48, th: toRad(80) };
const FIB_MAX = maxCladding(FIB.n1, FIB.th);

// mirror lab: concave f = 10 cm, m = -2
const MIR_DO = objectForMagnification(10, -2);
const MIR_DI = thinLens(10, MIR_DO).di;

// lens walk: f = 10 cm
const WALK_F = 10;
const WALK = [30, 20, 15, 10, 6];
const WALK_IMG = WALK.map((d) => thinLens(WALK_F, d));

// wrong-ray figure
const WR = { f: 10, dO: 25, hO: 4 };

// new checks
const GLASS_V = speedIn(MEDIA.glass.n);
const DIV = thinLens(-15, 30);
const BL = { f: 20, dO: 30 };
const BL_IMG = thinLens(BL.f, BL.dO);
const SCREEN = { f: 5, dI: 30 };
const SCREEN_DO = objectFor(SCREEN.f, SCREEN.dI);

// ---------------------------------------------------------------- interlude items

/** Snell workout: angle of refraction (deg) from n1, n2 and the incident angle (deg). */
function snellItem({ m1, m2, a }) {
  const n1 = MEDIA[m1].n;
  const n2 = MEDIA[m2].n;
  const s2 = (n1 / n2) * Math.sin(toRad(a));
  const th2 = toDeg(refract(n1, n2, toRad(a)));
  return {
    prompt: `Light passes from ${m1} ($n_1 = ${n1.toFixed(2)}$) into ${m2} ($n_2 = ${n2.toFixed(2)}$), arriving at $${a}^\\circ$ from the normal. What is the angle of refraction, **in degrees**?`,
    answer: { type: 'number', value: th2, tol: Math.max(0.2, th2 * 0.01) },
    hints: [
      'Snell\u2019s law: $n_1\\sin\\theta_1 = n_2\\sin\\theta_2$, with both angles measured from the normal.',
      'Solve for $\\sin\\theta_2 = (n_1/n_2)\\sin\\theta_1$, then take the inverse sine.',
      `$\\sin\\theta_2 = \\dfrac{${n1.toFixed(2)}}{${n2.toFixed(2)}}\\sin ${a}^\\circ = ${s2.toFixed(4)}$.`,
    ],
    solution: [
      `Picture: the ray goes from ${m1} ($n_1 = ${n1.toFixed(2)}$) into ${m2} ($n_2 = ${n2.toFixed(2)}$), at $\\theta_1 = ${a}^\\circ$ from the normal. Asked: $\\theta_2$, also from the normal.`,
      'Snell\u2019s law, $n_1\\sin\\theta_1 = n_2\\sin\\theta_2$, holds because the wave crests must match along the boundary while the speed changes from $c/n_1$ to $c/n_2$.',
      `$\\sin\\theta_2 = \\dfrac{n_1}{n_2}\\sin\\theta_1 = \\dfrac{${n1.toFixed(2)}}{${n2.toFixed(2)}}\\sin ${a}^\\circ = \\dfrac{${n1.toFixed(2)}}{${n2.toFixed(2)}}(${Math.sin(toRad(a)).toFixed(4)}) = ${s2.toFixed(4)}$.`,
      `$\\theta_2 = \\sin^{-1}(${s2.toFixed(4)}) = ${th2.toFixed(1)}^\\circ$.`,
      n2 > n1 ? `Check: into the higher index the ray slows and bends toward the normal, so $\\theta_2 < ${a}^\\circ$, as found.` : `Check: into the lower index the ray speeds up and bends away from the normal, so $\\theta_2 > ${a}^\\circ$, as found.`,
    ],
    data: { m1, m2, a },
  };
}
const SNELL_BASE = { m1: 'air', m2: 'water', a: 35 };

/** Lens workout: image distance (cm) for a lens of focal length f (cm) and object distance dO (cm). */
function lensItem({ f, dO }) {
  const img = thinLens(f, dO);
  const inv = 1 / f - 1 / dO;
  return {
    prompt: `An object stands $${dO}\\ \\text{cm}$ from a ${f > 0 ? 'converging' : 'diverging'} lens with $f = ${f}\\ \\text{cm}$. Where is the image, **in cm** (negative for a virtual image on the object\u2019s side)?`,
    answer: { type: 'number', value: img.di, tol: Math.abs(img.di) * 0.015 },
    hints: [
      `Thin-lens equation: $\\dfrac1f = \\dfrac1{d_o} + \\dfrac1{d_i}$. A ${f > 0 ? 'converging' : 'diverging'} lens has $f ${f > 0 ? '> 0' : '< 0'}$: keep that sign.`,
      'Solve $\\dfrac1{d_i} = \\dfrac1f - \\dfrac1{d_o}$ over a common denominator, which gives $d_i = \\dfrac{f\\,d_o}{d_o - f}$.',
      `$d_i = \\dfrac{${par(f)}(${dO})}{${dO} - ${par(f)}}$; its sign tells you real or virtual.`,
    ],
    solution: [
      `Picture: object at $d_o = ${dO}\\ \\text{cm}$ (positive: a real object), ${f > 0 ? 'converging' : 'diverging'} lens so $f = ${f}\\ \\text{cm}$${f > 0 ? (dO > f ? ', object outside F: expect a real image' : ', object inside F: expect a virtual image') : ': expect a virtual image'}.`,
      'The thin-lens equation $\\dfrac1f = \\dfrac1{d_o} + \\dfrac1{d_i}$ holds for any thin lens with these signs; solved for the image, $\\dfrac1{d_i} = \\dfrac1f - \\dfrac1{d_o}$, so $d_i = \\dfrac{f\\,d_o}{d_o - f}$.',
      `Substitute: $\\dfrac1{d_i} = \\dfrac1{${par(f)}} - \\dfrac1{${dO}} = ${inv.toFixed(4)}\\ \\text{cm}^{-1}$, or directly $d_i = \\dfrac{${par(f)}(${dO})}{${dO} - ${par(f)}}\\ \\text{cm}$.`,
      `$d_i = ${img.di.toFixed(1)}\\ \\text{cm}$: ${img.real ? 'positive, a real image on the far side of the lens' : 'negative, a virtual image on the object\u2019s side'}.`,
      `Check with the magnification: $m = -d_i/d_o = ${img.m.toFixed(2)}$, so the image is ${img.upright ? 'upright' : 'inverted'} and ${Math.abs(img.m) > 1 ? 'enlarged' : 'smaller'}, ${img.real ? 'as a real image from a single lens must be inverted' : 'as a virtual image from a single lens must be upright'}.`,
    ],
    data: { f, dO },
  };
}
const LENS_BASE = { f: 12, dO: 40 };

/** The wrong-ray figure: the focal ray is bent through the far F instead of leaving parallel. */
function wrongRay(s, reveal = false) {
  const b = bench(s, { f: WR.f, scale: 15, x: 480, y: 330, h: 260 });
  b.object(WR.dO, WR.hO);
  const r = b.rays(WR.dO, WR.hO, { labels: true, visible: true, bend: (ray) => (ray.id === 'focal' ? [WR.f, -ray.hit[1]] : null) });
  if (reveal) r.focal.recolor(C.red);
  return b;
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'rays',
  title: 'Reflection, refraction & lenses',
  goals: [
    'Use the law of reflection and Snell\u2019s law with angles measured from the normal.',
    'Find a critical angle and decide when total internal reflection traps light, as in a fibre.',
    'Explain dispersion: why a prism splits white light, violet bending most.',
    'Trace the three principal rays through a lens or mirror and classify the image.',
    'Solve the thin-lens equation and magnification with the sign conventions.',
  ],
  beats: [
    // ------------------------------------------------ reflection and refraction
    {
      id: 'rays-intro',
      title: 'Follow the rays',
      scene(s) {
        const b = bench(s, { f: 10, scale: 14, y: 320, foci: false, twoF: false });
        b.hide();
        const beam = b.beam([-6, -3, 0, 3, 6]);
        const t = s.tex('\\text{geometric optics: object} \\gg \\lambda', { x: 480, y: 60, size: 34, color: C.muted, visible: false });
        return { b, beam, t };
      },
      steps: [
        {
          say: 'When everything light meets is much bigger than its wavelength, like lenses, mirrors, and windows, you can forget the wave, and follow rays: straight lines along the direction the light travels.',
          do: async (s, o) => {
            await o.b.draw();
            await o.beam.draw({ duration: 1600 });
          },
        },
        {
          say: 'This is geometric optics. Interference and diffraction, the next two chapters, are what happens when that approximation fails.',
          do: (s, o) => o.t.fadeIn(),
        },
      ],
    },
    {
      id: 'reflection',
      title: 'Reflection',
      scene(s) {
        const bnd = boundary(s, { n1: MEDIA.air.n, n2: MEDIA.glass.n, names: ['air', 'glass'], visible: false });
        const r = refraction(s, bnd, toRad(40), { refracted: false, reflected: 'full', names: ['\\theta_1', '', '\\theta_1\''], visible: false });
        const law = s.tex("\\theta_1' = \\theta_1", { x: 770, y: 220, size: 44, visible: false });
        return { bnd, r, law };
      },
      steps: [
        {
          say: 'At a smooth surface, some light bounces back.',
          do: async (s, o) => {
            await o.bnd.fadeIn();
            await o.r.draw();
          },
        },
        {
          say: 'The law of reflection says the angle of reflection equals the angle of incidence, both measured from the normal, the line perpendicular to the surface.',
          do: async (s, o) => {
            await o.bnd.normal.indicate();
            await o.law.write();
          },
        },
      ],
    },
    {
      id: 'index',
      title: 'The index of refraction',
      scene(s) {
        const eq = s.tex('n = \\dfrac{c}{v}', { x: 480, y: 130, size: 60, visible: false });
        const rows = ['air', 'water', 'glass', 'diamond'].map((k, i) =>
          s.tex(`\\text{${k}}:\\ n = ${MEDIA[k].n.toFixed(2)}`, { x: 480, y: 260 + 70 * i, size: 36, color: C.blue, visible: false }),
        );
        return { eq, rows };
      },
      steps: [
        {
          say: 'The rest of the light crosses into the new material, where it travels slower. How much slower is the index of refraction, $n = c/v${n equals c over v}.',
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'One for air, one point three three for water, and about one and a half for glass.',
          do: async (s, o) => {
            for (const r of o.rows) await r.fadeIn();
          },
        },
      ],
    },
    {
      id: 'snell',
      title: 'Snell\u2019s law',
      scene(s) {
        const bnd = boundary(s, { y: 280, top: 230, bottom: 230, n1: SN.n1, n2: SN.n2, names: ['air', 'glass'], visible: false });
        const r = refraction(s, bnd, SN.th1, { visible: false });
        const law = s.tex('n_1\\sin\\theta_1 = n_2\\sin\\theta_2', { x: 250, y: 545, size: 36, visible: false });
        const num = s.tex(`\\theta_1 = ${deg(SN.th1, 0)}^\\circ \\Rightarrow \\theta_2 = ${deg(SN_TH2)}^\\circ`, { x: 700, y: 540, size: 32, color: C.green, visible: false });
        return { bnd, r, law, num };
      },
      steps: [
        {
          say: 'And because the light changes speed, it changes direction.',
          do: async (s, o) => {
            await o.bnd.fadeIn();
            await o.r.draw();
          },
        },
        {
          say: 'That\u2019s Snell\u2019s law: $n_1\\sin\\theta_1 = n_2\\sin\\theta_2${n one sine theta one equals n two sine theta two}, with both angles measured from the normal.',
          do: (s, o) => s.all(o.law.write(), o.num.fadeIn({ delay: 900 })),
        },
        {
          say: 'Going into a slower, higher-n material, light bends toward the normal. Going into a faster one, it bends away.',
          do: (s, o) => o.r.angleTo(toRad(65), { duration: 2000 }),
        },
        {
          say: 'The frequency stays the same across the boundary; the speed and the wavelength drop by the factor n.',
          do: (s, o) => o.r.angleTo(SN.th1, { duration: 1200 }),
        },
      ],
    },
    {
      id: 'glass-to-water',
      kind: 'try',
      title: 'Glass into water',
      say: 'Which way does the ray bend?',
      prompt: 'A ray passes from glass ($n = 1.50$) into water ($n = 1.33$) at $30^\\circ$ from the normal. In the water it\u2026',
      answer: { type: 'choice', value: 'away' },
      choices: [
        { id: 'toward', label: 'bends toward the normal, because water is a liquid', why: 'Being a liquid has nothing to do with it; only the indices matter, and water\u2019s is lower.' },
        { id: 'away', label: 'bends away from the normal', why: `Right: water has the lower index, so light speeds up and bends away, to $\\theta_2 = ${GW_TH2.toFixed(1)}^\\circ$.` },
        { id: 'straight', label: 'goes straight, because both are transparent', why: 'Only an unequal index matters, and $1.50 \\ne 1.33$: the ray bends.' },
        { id: 'tir', label: 'is totally internally reflected', why: `Total internal reflection would need more than the critical angle, $${GW_TC.toFixed(1)}^\\circ$ here; $30^\\circ$ is well below it.` },
      ],
      hint: 'Compare the indices: into a lower $n$ means faster, so away from the normal.',
      solution: [
        'Only the indices decide the bending: from $n_1 = 1.50$ into $n_2 = 1.33$ the light speeds up, so it bends away from the normal.',
        `Snell: $\\sin\\theta_2 = \\dfrac{1.50}{1.33}\\sin 30^\\circ = \\dfrac{1.50}{1.33}(0.500) = ${(1.5 / 1.33 * 0.5).toFixed(4)}$, so $\\theta_2 = ${GW_TH2.toFixed(1)}^\\circ$, larger than $30^\\circ$.`,
        `Is it trapped instead? Total internal reflection needs $\\theta_1 > \\theta_c = \\sin^{-1}(1.33/1.50) = ${GW_TC.toFixed(1)}^\\circ$; $30^\\circ$ is well below that, so the ray gets out.`,
      ],
    },
    {
      id: 'snell-workout',
      kind: 'workout',
      title: 'Bend a ray',
      say: 'Now compute an angle of refraction, every line.',
      ...snellItem(SNELL_BASE),
      rubric: ['Measured both angles from the normal.', 'Solved Snell\u2019s law for $\\sin\\theta_2$ with the indices the right way round.', 'Took the inverse sine and checked the bending direction.'],
      generate(rand) {
        const [m1, m2] = rand.pick([['air', 'water'], ['air', 'glass'], ['water', 'glass'], ['air', 'diamond'], ['glass', 'water']]);
        return snellItem({ m1, m2, a: rand.int(15, 55) });
      },
    },
    // ------------------------------------------------ total internal reflection
    {
      id: 'tir',
      title: 'Total internal reflection',
      scene(s) {
        const bnd = boundary(s, { y: 300, n1: MEDIA.glass.n, n2: MEDIA.air.n, names: ['glass', 'air'], visible: false });
        const r = refraction(s, bnd, toRad(25), { visible: false });
        const eq = s.tex('\\sin\\theta_c = \\dfrac{n_2}{n_1}', { x: 720, y: 400, size: 40, visible: false });
        const v = s.tex(`\\theta_c = ${deg(TH_C_GLASS)}^\\circ`, { x: 720, y: 475, size: 34, color: C.green, visible: false });
        const all = s.tex('100\\%\\ \\text{reflected}', { x: 720, y: 540, size: 34, color: C.yellow, visible: false });
        return { bnd, r, eq, v, all };
      },
      steps: [
        {
          say: 'Going from a slower medium into a faster one, the refracted ray bends away from the normal.',
          do: async (s, o) => {
            await o.bnd.fadeIn();
            await o.r.draw();
          },
        },
        {
          say: 'At some incoming angle, it would have to leave at ninety degrees, skimming the surface. That\u2019s the critical angle, where $\\sin\\theta_c = n_2/n_1${sine theta c equals n two over n one}.',
          do: async (s, o) => {
            await o.r.angleTo(TH_C_GLASS - toRad(0.5), { duration: 2000 });
            await o.eq.write();
            await o.v.fadeIn();
          },
        },
        {
          say: 'Beyond it there\u2019s no refracted ray at all: one hundred percent of the light reflects.',
          do: async (s, o) => {
            await o.r.angleTo(toRad(55), { duration: 1500 });
            await o.all.fadeIn();
          },
        },
        {
          say: `This total internal reflection keeps light trapped inside optical fibers for kilometers, and makes diamonds sparkle: their critical angle is only $${deg(TH_C_DIAMOND, 0)}^\\circ$\{about ${deg(TH_C_DIAMOND, 0)} degrees}.`,
          do: (s, o) => o.all.indicate(),
        },
      ],
    },
    {
      id: 'critical-water',
      kind: 'try',
      title: 'A light in a pool',
      say: 'Find a critical angle.',
      prompt: 'A light at the bottom of a pool (water, $n = 1.33$) shines up toward the surface. Above what angle from the normal, **in degrees**, is it totally internally reflected?',
      answer: { type: 'number', value: TH_C_WATER, tol: 0.3 },
      hint: 'Set the refracted angle to $90^\\circ$ in Snell\u2019s law.',
      solution: [
        'Picture: light goes from water ($n_1 = 1.33$) up into air ($n_2 = 1.00$), into the faster medium, so it bends away from the normal. Asked: the incidence angle at which the refracted ray just skims the surface.',
        'At the critical angle the refracted ray leaves at $90^\\circ$, so Snell\u2019s law becomes $n_1\\sin\\theta_c = n_2\\sin 90^\\circ = n_2$.',
        `$\\sin\\theta_c = \\dfrac{n_2}{n_1} = \\dfrac{1.00}{1.33} = ${(1 / 1.33).toFixed(4)}$.`,
        `$\\theta_c = \\sin^{-1}(${(1 / 1.33).toFixed(4)}) = ${TH_C_WATER.toFixed(1)}^\\circ$.`,
        'Check: $\\theta_c$ must be below $90^\\circ$, and a smaller index ratio would give a smaller angle (glass, $41.8^\\circ$). Beyond it, a swimmer looking up sees the surface as a mirror.',
      ],
    },
    {
      id: 'fibre',
      title: 'Light in a fibre',
      scene(s) {
        const trapped = fibre(s, { y: 200, h: 90, th: toRad(80), n1: 1.48, n2: 1.44, visible: false });
        const leaky = fibre(s, { y: 415, h: 90, th: toRad(60), n1: 1.48, n2: 1.44, visible: false });
        const t1 = s.tex('80^\\circ > \\theta_c:\\ \\text{trapped}', { x: 480, y: 80, size: 32, color: C.green, visible: false });
        const t2 = s.tex('60^\\circ < \\theta_c:\\ \\text{leaks}', { x: 480, y: 535, size: 32, color: C.red, visible: false });
        return { trapped, leaky, t1, t2 };
      },
      steps: [
        {
          say: 'An optical fibre is a glass core inside a cladding of slightly lower index. A ray that meets the wall beyond the critical angle reflects every time.',
          do: async (s, o) => {
            await s.all(o.trapped.core.fadeIn(), o.trapped.cladding.fadeIn());
            await o.trapped.draw();
            await o.t1.fadeIn();
          },
        },
        {
          say: 'A steeper ray, below the critical angle, leaks a little at every bounce. The closer the cladding\u2019s index to the core\u2019s, the more grazing a ray has to be to stay in.',
          do: async (s, o) => {
            await s.all(o.leaky.core.fadeIn(), o.leaky.cladding.fadeIn());
            await o.leaky.draw();
            await o.t2.fadeIn();
          },
        },
      ],
    },
    {
      id: 'lab-fibre',
      kind: 'lab',
      title: 'Lab: what keeps light in a fibre',
      say: 'Now try it on the optics bench: find the cladding that just traps a ray.',
      tool: 'optics',
      prompt: 'The lab\u2019s **optics bench** takes any two indices, so you can try real materials: it gives $\\theta_2$ from Snell\u2019s law, the critical angle, and how much of the light reflects.',
      hide: ['presets', 'notes', 'mode'],
      example: {
        values: { mode: 'snell', n1: '1.333', n2: '1', theta: 50, fan: false },
        steps: [
          { note: 'Water to air at $50^\\circ$: there is no refracted ray. $\\sin\\theta_c = 1/1.333$ gives $\\theta_c = 48.6^\\circ$, and $50^\\circ$ is past it, so all the light reflects.' },
          { note: 'At $40^\\circ$ the light gets out, bent **away** from the normal into the faster medium: $\\theta_2 = 59.0^\\circ$.', values: { theta: 40 } },
          { note: 'Diamond ($n = 2.417$) to air: $\\theta_c = 24.4^\\circ$, so at $30^\\circ$ all the light already reflects. Light inside a cut diamond hits most faces past $\\theta_c$ and bounces around before it leaves: the sparkle.', values: { n1: '2.417', theta: 30 } },
        ],
      },
      task: {
        prompt: 'An optical fibre: a glass core ($n_1 = 1.48$) inside a cladding. A ray hits the wall at $80^\\circ$ and, with $n_2 = 1.46$, part of it escapes. **Find the largest cladding index $n_2$ (two decimals) that still traps the ray.**',
        start: { values: { n1: '1.48', n2: '1.46', theta: 80 } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (r.mode !== 'snell') return false;
          if (!h.near(r.n1, 1.48) || !h.near(r.theta1, 80)) return 'Keep the core at $n_1 = 1.48$ and the ray at $80^\\circ$: change only $n_2$.';
          if (!r.tir) return `With $n_2 = ${r.n2}$ the ray still gets out at $\\theta_2 = ${r.theta2.toFixed(1)}^\\circ$ (critical angle ${r.criticalAngle === null ? 'none: $n_2 \\ge n_1$' : `$${r.criticalAngle.toFixed(1)}^\\circ$, above $80^\\circ$`}). Lower $n_2$.`;
          if (r.n2 >= 1.445) return true;
          return `Trapped, but $n_2 = ${r.n2}$ is lower than it needs to be. Find the **largest** $n_2$ that still traps the ray.`;
        },
        hint: 'Total internal reflection needs $\\theta_1 \\ge \\theta_c$, that is $\\sin 80^\\circ \\ge n_2/n_1$. Solve for $n_2$.',
        solution: { values: { n2: '1.45' }, note: `$n_2 \\le n_1 \\sin 80^\\circ = 1.48 \\times ${Math.sin(FIB.th).toFixed(3)} = ${FIB_MAX.toFixed(4)}$. The largest two-decimal index at or below that is $n_2 = 1.45$ ($1.46$ is above the limit, so the ray escapes); its critical angle is $${deg(criticalAngle(1.48, 1.45))}^\\circ$, below $80^\\circ$. The cladding only has to be slightly slower than the core.` },
        success: '**Trapped.** Past $\\theta_c$ nothing gets out, and $\\sin\\theta_c = n_2/n_1$: the closer the cladding\u2019s index to the core\u2019s, the more grazing a ray has to be to stay in.',
      },
    },
    {
      id: 'tir-direction',
      kind: 'try',
      title: 'Which way can it happen?',
      say: 'Which interface can trap light?',
      prompt: 'Total internal reflection is possible for light going from\u2026',
      answer: { type: 'choice', value: 'water-air' },
      choices: [
        { id: 'air-glass', label: 'air into glass', why: 'Into a higher index the ray bends toward the normal: it can always get in, so there is no critical angle.' },
        { id: 'water-air', label: 'water into air', why: `Right: from higher to lower $n$, with $\\theta_c = ${TH_C_WATER.toFixed(1)}^\\circ$.` },
        { id: 'air-water', label: 'air into water', why: 'Into the slower medium the ray bends toward the normal and always gets through.' },
        { id: 'any', label: 'any interface, at a steep enough angle', why: '$\\sin\\theta_c = n_2/n_1$ only has a solution when $n_1 > n_2$.' },
      ],
      hint: '$\\sin\\theta_c = n_2/n_1$ must be less than 1.',
      solution: [
        'Total internal reflection means the refracted ray would need $\\theta_2 > 90^\\circ$. That can only happen if the ray bends **away** from the normal, i.e. goes into a faster medium, $n_1 > n_2$.',
        'Equivalently, $\\sin\\theta_c = n_2/n_1$ has a solution only when $n_2/n_1 < 1$. Into a higher index (air into glass or water) the ray bends toward the normal and always gets in.',
        `Water to air: $\\sin\\theta_c = 1/1.33$, $\\theta_c = ${TH_C_WATER.toFixed(1)}^\\circ$.`,
      ],
    },
    {
      id: 'derive-critical',
      kind: 'workout',
      title: 'Where the critical angle comes from',
      say: 'Derive the critical angle from Snell\u2019s law.',
      prompt: 'Starting from Snell\u2019s law, derive $\\sin\\theta_c = n_2/n_1$ for light going from index $n_1$ into $n_2$. Explain why it exists only when $n_1 > n_2$ and what happens for $\\theta_1 > \\theta_c$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Into a faster medium the refracted angle is always the larger one. What is the largest it can be?',
        'At the critical angle the refracted ray skims the surface: $\\theta_2 = 90^\\circ$.',
        'A sine can never exceed 1: what does that require of $n_2/n_1$, and of $\\sin\\theta_2$ when $\\theta_1 > \\theta_c$?',
      ],
      solution: [
        '$n_1\\sin\\theta_1 = n_2\\sin\\theta_2$. As $\\theta_1$ grows into a faster medium, $\\theta_2$ grows faster and reaches $90^\\circ$ first.',
        'Set $\\theta_2 = 90^\\circ$: $n_1\\sin\\theta_c = n_2$, so $\\sin\\theta_c = n_2/n_1$.',
        'This needs $n_2/n_1 \\le 1$, i.e. $n_1 > n_2$; into a slower medium there is no solution, and every ray gets through.',
        'For $\\theta_1 > \\theta_c$, Snell would need $\\sin\\theta_2 > 1$: no refracted ray exists, and all the light reflects.',
      ],
      rubric: ['Set $\\theta_2 = 90^\\circ$ in Snell\u2019s law.', 'Argued $\\sin\\theta_c \\le 1$ requires $n_1 > n_2$.', 'Explained that beyond $\\theta_c$ there is no refracted ray, so reflection is total.'],
    },
    // ------------------------------------------------ dispersion
    {
      id: 'dispersion',
      title: 'Dispersion',
      scene(s) {
        const p = prismFan(s, { th1: PR_TH1, ns: [CROWN_GLASS.red.n, CROWN_GLASS.violet.n], colors: [C.red, C.purple], spread: 6, visible: false });
        const t = s.tex(`n_{\\text{violet}} = ${CROWN_GLASS.violet.n} > n_{\\text{red}} = ${CROWN_GLASS.red.n}`, { x: 480, y: 60, size: 34, visible: false });
        const d = s.tex(`\\delta_{\\text{red}} = ${deg(PR_RED.deviation)}^\\circ,\\ \\delta_{\\text{violet}} = ${deg(PR_VIO.deviation)}^\\circ`, { x: 480, y: 540, size: 32, color: C.muted, visible: false });
        const note = s.text('spread exaggerated ×6', { x: 740, y: 120, size: 30, color: C.muted, visible: false });
        return { p, t, d, note };
      },
      steps: [
        {
          say: 'The index also depends slightly on wavelength. In glass, violet light has a higher n than red, so it bends more.',
          do: async (s, o) => {
            await o.t.write();
            await o.p.body.fadeIn();
            await o.p.draw();
            await o.note.fadeIn();
          },
        },
        {
          say: 'So a prism fans white light out into its colors. That\u2019s dispersion, and it\u2019s also why rainbows have red on the outside.',
          do: (s, o) => o.d.fadeIn(),
        },
      ],
    },
    {
      id: 'prism-colour',
      kind: 'try',
      title: 'Which colour bends most?',
      say: 'Check dispersion.',
      prompt: 'White light enters a crown-glass prism. Which colour is turned through the largest angle?',
      answer: { type: 'choice', value: 'violet' },
      choices: [
        { id: 'red', label: 'red', why: `Red has the lowest index, $${CROWN_GLASS.red.n}$, so it bends least: $${deg(PR_RED.deviation)}^\\circ$.` },
        { id: 'green', label: 'green', why: 'Green sits between red and violet, in index and in deviation.' },
        { id: 'violet', label: 'violet', why: `Right: highest index, $${CROWN_GLASS.violet.n}$, so the most bending: $${deg(PR_VIO.deviation)}^\\circ$.` },
        { id: 'same', label: 'all the same: glass has one index', why: 'The index depends slightly on wavelength; that is exactly what dispersion is.' },
      ],
      hint: 'Higher index, more bending. Which end of the spectrum has the higher index in glass?',
      solution: [
        `Glass slows short wavelengths slightly more than long ones: in crown glass $n = ${CROWN_GLASS.red.n}$ at ${CROWN_GLASS.red.nm} nm (red) and $${CROWN_GLASS.violet.n}$ at ${CROWN_GLASS.violet.nm} nm (violet).`,
        'By Snell\u2019s law, a higher $n$ gives a smaller angle inside at the first face and a larger one out of the second face: more turning at both faces.',
        `Through a $60^\\circ$ prism entered at $50^\\circ$: red turns $${deg(PR_RED.deviation, 2)}^\\circ$, violet $${deg(PR_VIO.deviation, 2)}^\\circ$. Violet is turned most, about $${toDeg(PR_VIO.deviation - PR_RED.deviation).toFixed(1)}^\\circ$ more than red.`,
      ],
    },
    {
      id: 'glass-speed',
      kind: 'try',
      title: 'Speed in glass',
      say: 'How fast is light in glass?',
      prompt: `Glass has $n = ${MEDIA.glass.n.toFixed(2)}$. How fast does light travel in it?`,
      answer: { type: 'choice', value: 'two' },
      choices: [
        { id: 'three', label: '$3.0\\times10^8$ m/s, like everywhere', why: 'That is the speed in vacuum; $n = c/v$ means it is slower in any material.' },
        { id: 'two', label: '$2.0\\times10^8$ m/s', why: `Right: $v = c/n = ${(GLASS_V / 1e8).toFixed(2)}\\times10^8$ m/s.` },
        { id: 'four5', label: '$4.5\\times10^8$ m/s', why: 'That multiplies by n; the index divides the speed.' },
        { id: 'one5', label: '$1.5\\times10^8$ m/s', why: 'That would be $n = 2$.' },
      ],
      hint: '$n = c/v$, so $v = c/n$.',
      solution: [
        'The index is defined as how many times slower light is in the material: $n = c/v$, so $v = c/n$.',
        `$v = \\dfrac{3.00\\times10^8\\ \\text{m/s}}{${MEDIA.glass.n.toFixed(2)}} = ${(GLASS_V / 1e8).toFixed(2)}\\times10^8\\ \\text{m/s}$.`,
        'Check: $n > 1$, so the speed must be below $c$; the frequency stays the same, and the wavelength shrinks by the same factor.',
      ],
    },
    // ------------------------------------------------ lenses
    {
      id: 'lenses',
      title: 'Converging and diverging lenses',
      scene(s) {
        const top = bench(s, { f: 8, scale: 14, y: 170, h: 200, top: 45, bottom: 300, twoF: false, visible: false });
        const tb = top.beam([-4, 0, 4]);
        const bot = bench(s, { f: -8, scale: 14, y: 450, h: 200, top: 320, bottom: 565, twoF: false, visible: false });
        const bb = bot.beam([-4, 0, 4]);
        return { top, tb, bot, bb };
      },
      steps: [
        {
          say: 'A lens is shaped so that refraction at its two curved surfaces sends rays to a common point. A converging lens, thicker in the middle, bends incoming parallel rays so they meet at the focal point, a distance f behind it.',
          do: async (s, o) => {
            await o.top.draw();
            await o.tb.draw();
          },
        },
        {
          say: 'A diverging lens, thinner in the middle, spreads parallel rays so they seem to come from a focal point in front of it.',
          do: async (s, o) => {
            await o.bot.draw();
            await o.bb.draw();
          },
        },
      ],
    },
    {
      id: 'principal-rays',
      title: 'Three principal rays',
      scene(s) {
        const b = bench(s, { f: WR.f, scale: 15, y: 320, visible: false });
        const obj = b.object(WR.dO, WR.hO, { visible: false });
        const r = b.rays(WR.dO, WR.hO);
        const img = b.image(WR.dO, WR.hO, { visible: false });
        const lab = (t, x, y) => s.tex(t, { x, y, size: 30, color: C.yellow, visible: false });
        const labs = { parallel: lab('1', 255, 236), center: lab('2', 420, 286), focal: lab('3', 420, 372) };
        return { b, obj, r, img, labs };
      },
      steps: [
        {
          say: 'To find an image, trace three easy rays from the tip of the object. A ray coming in parallel to the axis goes out through the far focal point.',
          do: async (s, o) => {
            await o.b.draw();
            await o.obj.fadeIn();
            await s.all(o.r.parallel.draw(), o.labs.parallel.fadeIn());
          },
        },
        { say: 'A ray through the center of the lens goes straight through.', do: (s, o) => s.all(o.r.center.draw(), o.labs.center.fadeIn()) },
        { say: 'And a ray through the near focal point comes out parallel to the axis.', do: (s, o) => s.all(o.r.focal.draw(), o.labs.focal.fadeIn()) },
        {
          say: 'Where the outgoing rays cross is the image. If they really cross, light actually gets there, and you could put a screen at that spot: a real image.',
          do: (s, o) => o.img.fadeIn(),
        },
      ],
    },
    {
      id: 'virtual-image',
      title: 'Real and virtual images',
      scene(s) {
        const b = bench(s, { f: 10, scale: 15, y: 300, visible: false });
        const obj = b.object(6, 3, { visible: false });
        const r = b.rays(6, 3, { ids: ['parallel', 'center'] });
        const img = b.image(6, 3, { visible: false });
        const t = s.tex('\\text{virtual: no screen can catch it}', { x: 480, y: 545, size: 32, color: C.muted, visible: false });
        return { b, obj, r, img, t };
      },
      steps: [
        {
          say: 'If they spread apart, extend them backward.',
          do: async (s, o) => {
            await o.b.draw();
            await o.obj.fadeIn();
            await o.r.draw();
          },
        },
        {
          say: 'They seem to come from a point on the object\u2019s side: a virtual image, which you can see by looking through the lens, but no screen can catch.',
          do: (s, o) => s.all(o.img.fadeIn(), o.t.fadeIn()),
        },
      ],
    },
    {
      id: 'wrong-ray',
      kind: 'try',
      title: 'Spot the wrong ray',
      say: 'One of these rays is drawn wrong. Which one?',
      prompt: 'One of these three rays from the object\u2019s tip through a converging lens is drawn **wrong**. Which?',
      figure: (s) => wrongRay(s),
      answer: { type: 'choice', value: 'focal' },
      choices: [
        { id: 'parallel', label: 'Ray 1: in parallel, out through the far F', why: 'That one follows its rule: parallel in, through the far F out.' },
        { id: 'center', label: 'Ray 2: through the center', why: 'Correct as drawn: through the center the ray goes straight.' },
        { id: 'focal', label: 'Ray 3: through the near F', why: 'Right: a ray through the near F must leave parallel to the axis; here it was bent through the far F instead.' },
      ],
      hint: 'Check each ray against its rule. Parallel in → through F out; through F in → parallel out.',
      solution: [
        'Check ray 1 against its rule: in parallel to the axis, out through the far F. Correct.',
        'Ray 2: through the center the two faces of a thin lens are parallel, so the ray goes straight. Correct.',
        'Ray 3 came in through the near F, so it must leave **parallel** to the axis; here it was bent through the far F instead. Why parallel: light paths are reversible, so ray 1 run backward (in through F, out parallel) is also a valid ray.',
      ],
    },
    {
      id: 'lens-equation',
      title: 'The thin-lens equation',
      scene(s) {
        const eq = s.tex('\\dfrac1f = \\dfrac1{d_o} + \\dfrac1{d_i}', { x: 300, y: 140, size: 52, visible: false });
        const m = s.tex('m = -\\dfrac{d_i}{d_o}', { x: 700, y: 140, size: 52, color: C.green, visible: false });
        const signs = [
          'f > 0:\\ \\text{converging lens, concave mirror}',
          'd_i > 0:\\ \\text{real};\\ d_i < 0:\\ \\text{virtual}',
          'm > 0:\\ \\text{upright};\\ m < 0:\\ \\text{inverted}',
        ].map((t, i) => s.tex(t, { x: 480, y: 310 + 80 * i, size: 34, color: C.muted, visible: false }));
        return { eq, m, signs };
      },
      steps: [
        { say: 'The thin-lens equation gives the same answer without drawing.', do: (s, o) => o.eq.write() },
        { say: 'Object distance and image distance trade off: move the object toward F and the image runs off to infinity. The magnification m is image height over object height.', do: (s, o) => o.m.write() },
        {
          say: 'Write down the signs before plugging in: f is negative for a diverging lens or convex mirror, and a negative image distance means a virtual image, not a mistake.',
          do: async (s, o) => {
            for (const t of o.signs) await t.fadeIn();
          },
        },
      ],
    },
    {
      id: 'lens-walk',
      title: 'The object walks toward the lens',
      scene(s) {
        const b = bench(s, { f: WALK_F, scale: 12, y: 300, visible: false });
        const frames = WALK.map((d) => ({ obj: b.object(d, 4, { visible: false }), r: b.rays(d, 4), img: b.image(d, 4, { visible: false }) }));
        const caps = WALK_IMG.map((im, i) =>
          s.tex(im.none ? `d_o = ${WALK[i]}:\\ \\text{no image}` : `d_o = ${WALK[i]}:\\ d_i = ${fx(im.di)},\\ m = ${fx(im.m, 2)}`, { x: 480, y: 545, size: 32, color: C.green, visible: false }),
        );
        return { b, frames, caps };
      },
      steps: WALK.map((d, i) => ({
        say: [
          'Watch one converging lens as the object walks in toward it. Beyond 2F: a real, inverted, smaller image, like a camera.',
          'At 2F, the image is real, inverted and the same size, at 2F on the far side.',
          'Between F and 2F, the image is real, inverted and enlarged, like a projector.',
          'At F, the rays leave parallel: there is no image at all.',
          'Inside F, the rays diverge: a virtual, upright, enlarged image. That is a magnifying glass.',
        ][i],
        do: async (s, o) => {
          if (i === 0) await o.b.draw();
          else await s.all(o.frames[i - 1].obj.fadeOut(), o.frames[i - 1].r.fadeOut(), o.frames[i - 1].img?.fadeOut(), o.caps[i - 1].fadeOut());
          const f = o.frames[i];
          await f.obj.fadeIn();
          await f.r.draw({ duration: 1200, gap: 200 });
          await s.all(f.img?.fadeIn(), o.caps[i].fadeIn());
        },
      })),
    },
    {
      id: 'inside-f',
      kind: 'try',
      title: 'Object inside F',
      say: 'Classify the image.',
      prompt: 'An object sits $6\\ \\text{cm}$ from a converging lens with $f = 10\\ \\text{cm}$. The image is\u2026',
      answer: { type: 'choice', value: 'virtual' },
      choices: [
        { id: 'real', label: 'real, inverted, on the far side', why: 'That needs the object outside F; at 6 cm it is inside.' },
        { id: 'virtual', label: 'virtual, upright, enlarged, on the same side as the object', why: `Right: $d_i = ${INSIDE.di.toFixed(0)}\\ \\text{cm}$ and $m = +${INSIDE.m.toFixed(1)}$: a magnifying glass.` },
        { id: 'smaller', label: 'real, upright, smaller', why: 'A single lens\u2019s real images are always inverted.' },
        { id: 'none', label: 'there is no image', why: '"No image" is only for an object exactly at F.' },
      ],
      hint: 'Solve $1/d_i = 1/10 - 1/6$ and read the signs.',
      solution: [
        'Picture: converging lens, $f = +10\\ \\text{cm}$, object at $d_o = 6\\ \\text{cm}$, inside F. The rays leaving the lens still diverge, so expect a virtual image.',
        `Thin-lens equation: $\\dfrac1{d_i} = \\dfrac1f - \\dfrac1{d_o} = \\dfrac1{10} - \\dfrac16 = \\dfrac{3 - 5}{30} = -\\dfrac1{15}$, so $d_i = ${INSIDE.di.toFixed(0)}\\ \\text{cm}$: negative, on the object\u2019s side, virtual.`,
        `$m = -d_i/d_o = -(${INSIDE.di.toFixed(0)})/6 = +${INSIDE.m.toFixed(1)}$: upright and enlarged. That is a magnifying glass.`,
      ],
    },
    {
      id: 'diverging-image',
      kind: 'try',
      title: 'A diverging lens',
      say: 'What does a diverging lens do?',
      prompt: 'An object is $30\\ \\text{cm}$ from a diverging lens with $f = -15\\ \\text{cm}$. The image is\u2026',
      answer: { type: 'choice', value: 'virtual-small' },
      choices: [
        { id: 'real-inv', label: 'real and inverted', why: `$d_i = ${DIV.di.toFixed(0)}\\ \\text{cm}$ is negative: virtual.` },
        { id: 'virtual-small', label: 'virtual, upright and smaller', why: `Right: $d_i = ${DIV.di.toFixed(0)}\\ \\text{cm}$, $m = +${DIV.m.toFixed(2)}$. A diverging lens always does this.` },
        { id: 'virtual-big', label: 'virtual, upright and enlarged', why: `$|m| = ${DIV.m.toFixed(2)} < 1$: smaller.` },
        { id: 'depends', label: 'it depends: closer than 2f it turns real', why: 'A diverging lens gives a virtual, upright, smaller image wherever the object is.' },
      ],
      hint: 'Keep $f$ negative in $1/d_i = 1/f - 1/d_o$.',
      solution: [
        'Picture: diverging lens, so $f = -15\\ \\text{cm}$ (the sign is part of the data); real object at $d_o = +30\\ \\text{cm}$.',
        `Thin-lens equation: $\\dfrac1{d_i} = \\dfrac1f - \\dfrac1{d_o} = -\\dfrac1{15} - \\dfrac1{30} = -\\dfrac{2 + 1}{30} = -\\dfrac1{10}$, so $d_i = ${DIV.di.toFixed(0)}\\ \\text{cm}$: virtual, on the object\u2019s side.`,
        `$m = -d_i/d_o = -(${DIV.di.toFixed(0)})/30 = +${DIV.m.toFixed(2)}$: upright and smaller.`,
        'Why always: with $f < 0$ both terms of $1/f - 1/d_o$ are negative, so $d_i < 0$ and $|d_i| < d_o$ for every real object.',
      ],
    },
    {
      id: 'lens-blanks',
      kind: 'blanks',
      title: 'An image, line by line',
      say: 'Fill in each line of a thin-lens calculation.',
      prompt: `An object stands $${BL.dO}\\ \\text{cm}$ from a converging lens with $f = ${BL.f}\\ \\text{cm}$. Fill in each line.`,
      lines: [
        [{ tex: `\\dfrac1{d_i} = \\dfrac1{${BL.f}} - \\dfrac1{${BL.dO}} \\Rightarrow d_i = \\blank{di}\\ \\text{cm}`, blanks: { di: { answer: { type: 'number', value: BL_IMG.di }, hint: 'Use the common denominator $60$, then flip the fraction.' } } }],
        [{ tex: `m = -\\dfrac{d_i}{d_o} = \\blank{m}`, blanks: { m: { answer: { type: 'number', value: BL_IMG.m }, hint: 'Keep the minus sign: a real image from one lens is inverted.' } } }],
      ],
      solution: [
        `Picture: converging lens, $f = +${BL.f}\\ \\text{cm}$, object at $d_o = ${BL.dO}\\ \\text{cm}$, between F and 2F: expect a real, inverted, enlarged image.`,
        `$\\dfrac1{d_i} = \\dfrac1{20} - \\dfrac1{30} = \\dfrac{3 - 2}{60} = \\dfrac1{60}$, so $d_i = ${BL_IMG.di.toFixed(0)}\\ \\text{cm}$: positive, real, on the far side.`,
        `$m = -\\dfrac{${BL_IMG.di.toFixed(0)}}{${BL.dO}} = ${BL_IMG.m.toFixed(0)}$: inverted and twice as tall, as expected for an object between F and 2F.`,
      ],
    },
    {
      id: 'lens-workout',
      kind: 'workout',
      title: 'Locate an image',
      say: 'Now locate an image with the thin-lens equation, every line.',
      ...lensItem(LENS_BASE),
      rubric: ['Used $1/f = 1/d_o + 1/d_i$ with the correct sign of $f$.', 'Solved for $d_i$ and read its sign as real or virtual.', 'Found $m = -d_i/d_o$ and described the image.'],
      generate(rand) {
        const f = rand.pick([-20, -10, 5, 8, 10, 15, 20]);
        let dO = rand.int(4, 60);
        if (dO === f) dO += 3;
        return lensItem({ f, dO });
      },
    },
    {
      id: 'projector',
      kind: 'workout',
      title: 'Focus a projector',
      say: 'Work backward: where must the object go?',
      prompt: `A converging lens with $f = ${SCREEN.f}\\ \\text{cm}$ must throw a sharp image on a screen $${SCREEN.dI}\\ \\text{cm}$ away. How far from the lens must the slide sit, **in cm**?`,
      answer: { type: 'number', value: SCREEN_DO, tol: SCREEN_DO * 0.015 },
      hints: [
        'A screen can only catch a real image. What sign does that give $d_i$?',
        `With $d_i = +${SCREEN.dI}\\ \\text{cm}$, solve the thin-lens equation for the object: $1/d_o = 1/f - 1/d_i$.`,
        `$\\dfrac1{d_o} = \\dfrac1{${SCREEN.f}} - \\dfrac1{${SCREEN.dI}}$: use the common denominator ${SCREEN.dI}.`,
      ],
      solution: [
        `Picture: the slide (object) sits somewhere in front of the lens; its image must land on the screen, $${SCREEN.dI}\\ \\text{cm}$ behind the lens. A screen catches only real images, so $d_i = +${SCREEN.dI}\\ \\text{cm}$, with $f = +${SCREEN.f}\\ \\text{cm}$.`,
        'The same thin-lens equation, solved for the object this time: $\\dfrac1{d_o} = \\dfrac1f - \\dfrac1{d_i}$.',
        `$\\dfrac1{d_o} = \\dfrac1{${SCREEN.f}} - \\dfrac1{${SCREEN.dI}} = \\dfrac{${SCREEN.dI / SCREEN.f} - 1}{${SCREEN.dI}} = \\dfrac{${SCREEN.dI / SCREEN.f - 1}}{${SCREEN.dI}}\\ \\text{cm}^{-1}$.`,
        `$d_o = \\dfrac{${SCREEN.dI}}{${SCREEN.dI / SCREEN.f - 1}} = ${SCREEN_DO.toFixed(1)}\\ \\text{cm}$, just outside $f$.`,
        `Check: $m = -d_i/d_o = -${(SCREEN.dI / SCREEN_DO).toFixed(1)}$: real, inverted and enlarged ${(SCREEN.dI / SCREEN_DO).toFixed(0)} times, as a projector should be, so the slide goes in upside down.`,
      ],
      rubric: ['Took $d_i$ positive for an image on a screen.', 'Solved the thin-lens equation for $d_o$.', 'Gave $d_o$ just outside $f$, in cm.'],
    },
    // ------------------------------------------------ mirrors
    {
      id: 'mirrors',
      title: 'Mirrors use the same equation',
      scene(s) {
        const cc = bench(s, { f: 8, scale: 12, x: 380, y: 270, h: 240, element: 'mirror', x0: 60, x1: 420, top: 90, bottom: 450, visible: false });
        const cv = bench(s, { f: -8, scale: 12, x: 720, y: 270, h: 240, element: 'mirror', x0: 520, x1: 900, top: 90, bottom: 450, visible: false });
        const beam = cc.beam([-5, 0, 5]);
        const t1 = s.tex('\\text{concave}:\\ f = R/2 > 0', { x: 250, y: 520, size: 32, visible: false });
        const t2 = s.tex('\\text{convex}:\\ f < 0', { x: 720, y: 520, size: 32, visible: false });
        return { cc, cv, beam, t1, t2 };
      },
      steps: [
        { say: 'Mirrors follow the same equation, with $f = R/2${f equals R over 2}, R the radius of curvature.', do: (s, o) => s.all(o.cc.draw(), o.cv.draw()) },
        { say: 'A concave mirror behaves like a converging lens; a convex mirror, the passenger-side mirror, like a diverging one.', do: (s, o) => s.all(o.t1.fadeIn(), o.t2.fadeIn()) },
        { say: 'The only change is that a mirror\u2019s real images form in front of it, on the same side as the object.', do: (s, o) => o.beam.draw({ duration: 1000, gap: 100 }) },
      ],
    },
    {
      id: 'lab-mirror',
      kind: 'lab',
      title: 'Lab: images in a curved mirror',
      say: 'Now place an object in front of a concave mirror on the optics bench.',
      tool: 'optics',
      prompt: 'The lab\u2019s **optics bench** traces the principal rays for mirrors too, and solves $\\frac1f = \\frac1{d_o} + \\frac1{d_i}$ with the signs done for you: a negative $d_i$ is a virtual image behind the mirror.',
      hide: ['presets', 'notes', 'mode'],
      example: {
        values: { mode: 'lens', kind: 'concave', f: 15, dO: 8, hO: 1.5 },
        steps: [
          { note: 'A shaving mirror: concave, $f = 15$ cm, your face $8$ cm away, inside $F$. $d_i = -17.1$ cm and $m = +2.14$: a virtual, upright image, more than twice as big, behind the mirror.' },
          { note: 'A car\u2019s side mirror: convex, $f = -12$ cm, a car $30$ cm away (scaled down). $d_i = -8.57$ cm and $m = +0.29$: virtual, upright and smaller, wherever the object is.', values: { kind: 'convex', f: 12, dO: 30, hO: 3 } },
        ],
      },
      task: {
        prompt: 'A concave mirror with $f = 10$ cm. **Place the object so that its image is real, inverted, and twice as tall.**',
        start: { values: { kind: 'concave', f: 10, dO: 30, hO: 2 } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (r.mode !== 'lens') return false;
          if (r.element !== 'concave' || !h.near(r.f, 10)) return 'Keep the concave mirror with $f = 10$ cm and move the object.';
          if (r.atInfinity) return 'At $d_o = f$ the rays come out parallel: no image at all. Move the object.';
          if (h.near(r.magnification, -2, 1e-2)) return true;
          if (!r.real) return `The image is virtual ($m = ${r.magnification.toFixed(2)}$): the object is inside $F$. A real image needs $d_o > f$.`;
          return `$m = ${r.magnification.toFixed(2)}$: real and inverted, but ${Math.abs(r.magnification) < 2 ? 'too small, so bring the object closer to $F$' : 'too big, so move the object farther out'}.`;
        },
        hint: '$m = -d_i/d_o = -2$ means $d_i = 2d_o$. Put that into $\\frac1f = \\frac1{d_o} + \\frac1{d_i}$.',
        solution: { values: { dO: MIR_DO }, note: `$\\frac1{10} = \\frac1{d_o} + \\frac1{2d_o} = \\frac{3}{2d_o}$, so $d_o = ${MIR_DO}$ cm and $d_i = ${MIR_DI}$ cm: $m = -${MIR_DI}/${MIR_DO} = -2$. The object sits between $f$ and $2f$.` },
        success: `**Real, inverted, twice as tall.** With the object between $f$ and $2f$ the image forms in front of the mirror, at $d_i = ${MIR_DI}$ cm, where a screen would catch it.`,
      },
    },
    {
      id: 'explain-sign',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the big picture in your own words.',
      prompt: 'Explain how a magnifying glass works: where the object must sit, why the image is upright and enlarged, why no screen can catch it, and what the signs of $d_i$ and $m$ tell you.',
      points: [
        'The object sits inside the focal length of a converging lens.',
        'The outgoing rays diverge; traced backward they meet on the object\u2019s side, a virtual image.',
        'The thin-lens equation gives $d_i < 0$ (virtual) and $m = -d_i/d_o > 1$ (upright, enlarged).',
        'No light actually reaches the image point, so no screen can show it; the eye sees it through the lens.',
      ],
    },
  ],
};
