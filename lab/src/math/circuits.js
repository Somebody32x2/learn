/**
 * Series RC, RL, LC and RLC circuits in closed form (SI units: Ω, F, H, V, s, Hz).
 *
 *   transient({ type, R, L, C, V0, charging }) → model
 *     type 'RC' | 'RL' | 'LC' | 'RLC'. Charging: the source E = V0 is switched in at t = 0 with nothing stored.
 *     Discharging: the source is switched out at t = 0; C starts at V0 (RC, LC, RLC) or L carries V0 / R (RL).
 *     model.at(t) → { q, I, dI, VR, VL, VC, E, UC, UL, heat, work, total } with q the charge that has passed
 *     (the capacitor's charge when there is one), I = dq/dt, E = VR + VL + VC, total = UC + UL + heat.
 *     model.damping: 'first-order' | 'undamped' | 'underdamped' | 'critical' | 'overdamped'; tau, omega0, alpha,
 *     omegaD, period, Rcrit, Q, window (a good plotting span), final (the limits as t → ∞, or the centre of
 *     oscillation), coef (the constants of the solution), envelope(key).
 *   ac({ type, R, L, C, V0, f }) → impedance, phase, amplitudes, power, resonance or corner frequency, amplitude(f)
 *   siScale(x) → { k, prefix }   x · k lies in [1, 1000) with an SI prefix
 */

/** Which components a circuit type has. */
export const parts = (type) => ({ hasR: type.includes('R'), hasL: type.includes('L'), hasC: type.includes('C') });

/** Relative tolerance for calling a circuit critically damped. */
const CRIT = 1e-6;

/** x'' + 2αx' + ω0²x = 0 with x(0) = x0, x'(0) = v0: kind, constants and (t) → [x, x', x'']. */
export function secondOrder(x0, v0, alpha, omega0) {
  const w2 = omega0 * omega0;
  const acc = (x, v) => -2 * alpha * v - w2 * x;
  if (Math.abs(alpha - omega0) <= CRIT * omega0) {
    const A = x0;
    const B = v0 + alpha * x0;
    return {
      kind: 'critical',
      A,
      B,
      f(t) {
        const e = Math.exp(-alpha * t);
        const x = (A + B * t) * e;
        const v = (B - alpha * (A + B * t)) * e;
        return [x, v, acc(x, v)];
      },
    };
  }
  if (alpha < omega0) {
    const wd = Math.sqrt(w2 - alpha * alpha);
    const A = x0;
    const B = (v0 + alpha * x0) / wd;
    return {
      kind: alpha === 0 ? 'undamped' : 'underdamped',
      A,
      B,
      omegaD: wd,
      f(t) {
        const e = Math.exp(-alpha * t);
        const c = Math.cos(wd * t);
        const s = Math.sin(wd * t);
        const x = e * (A * c + B * s);
        const v = e * ((wd * B - alpha * A) * c - (alpha * B + wd * A) * s);
        return [x, v, acc(x, v)];
      },
    };
  }
  const beta = Math.sqrt(alpha * alpha - w2);
  const s1 = -alpha + beta;
  const s2 = -alpha - beta;
  const A = (v0 - s2 * x0) / (s1 - s2);
  const B = x0 - A;
  return {
    kind: 'overdamped',
    A,
    B,
    s1,
    s2,
    beta,
    f(t) {
      const e1 = A * Math.exp(s1 * t);
      const e2 = B * Math.exp(s2 * t);
      return [e1 + e2, s1 * e1 + s2 * e2, s1 * s1 * e1 + s2 * s2 * e2];
    },
  };
}

export function transient({ type, R = 0, L = 0, C = 0, V0, charging = true }) {
  const { hasR, hasL, hasC } = parts(type);
  if (!hasR) R = 0;
  if (!hasL) L = 0;
  const E = charging ? V0 : 0;
  const m = { type, charging, R, L, C: hasC ? C : 0, V0, E, hasR, hasL, hasC, tau: Infinity, omega0: null, alpha: null, omegaD: null, period: null, Rcrit: null, Q: null };
  let state; // t → { q, I, dI }
  let q0 = 0;

  if (!hasL) {
    // RC: q' R + q / C = E
    const tau = R * C;
    const qf = C * E;
    q0 = charging ? 0 : C * V0;
    const A = q0 - qf;
    state = (t) => {
      const e = Math.exp(-t / tau);
      return { q: qf + A * e, I: (-A / tau) * e, dI: (A / (tau * tau)) * e };
    };
    Object.assign(m, { order: 1, tau, damping: 'first-order', window: 5 * tau, coef: { qf, q0, A } });
    m.final = { q: qf, I: 0, VR: 0, VL: 0, VC: E };
  } else if (!hasC) {
    // RL: L I' + R I = E
    const tau = L / R;
    const If = E / R;
    const I0 = charging ? 0 : V0 / R;
    const A = I0 - If;
    state = (t) => {
      const e = Math.exp(-t / tau);
      return { q: If * t + A * tau * (1 - e), I: If + A * e, dI: (-A / tau) * e };
    };
    Object.assign(m, { order: 1, tau, damping: 'first-order', window: 5 * tau, coef: { If, I0, A } });
    m.final = { I: If, VR: E, VL: 0, VC: 0 };
  } else {
    // LC / RLC: L q'' + R q' + q / C = E, q(0) = q0, I(0) = 0
    const omega0 = 1 / Math.sqrt(L * C);
    const alpha = R / (2 * L);
    const qf = C * E;
    q0 = charging ? 0 : C * V0;
    const sol = secondOrder(q0 - qf, 0, alpha, omega0);
    state = (t) => {
      const [x, v, a] = sol.f(t);
      return { q: qf + x, I: v, dI: a };
    };
    const Rcrit = 2 * Math.sqrt(L / C);
    Object.assign(m, { order: 2, omega0, alpha, Rcrit, Q: R > 0 ? (omega0 * L) / R : Infinity, damping: sol.kind, coef: { qf, q0, ...sol } });
    if (sol.omegaD) {
      m.omegaD = sol.omegaD;
      m.period = (2 * Math.PI) / sol.omegaD;
    }
    if (sol.kind === 'undamped') m.window = 3 * m.period;
    else if (sol.kind === 'underdamped') {
      m.tau = 1 / alpha;
      m.window = Math.min(5 * m.tau, 8 * m.period);
    } else if (sol.kind === 'critical') {
      m.tau = 1 / alpha;
      m.window = 7 * m.tau;
    } else {
      m.tau = 1 / (alpha - sol.beta);
      m.window = 5 * m.tau;
    }
    m.final = { q: qf, I: 0, VR: 0, VL: 0, VC: E };
  }

  const U0 = hasC ? (C * V0 * V0 * (charging ? 0 : 1)) / 2 : charging ? 0 : (L * (V0 / R) ** 2) / 2;
  m.U0 = U0;
  m.q0 = q0;

  m.at = (t) => {
    const { q, I, dI } = state(t);
    const VR = R * I;
    const VL = L * dI;
    const VC = hasC ? q / C : 0;
    const UC = hasC ? (q * q) / (2 * C) : 0;
    const UL = (L * I * I) / 2;
    const work = E * (q - q0);
    const heat = work + U0 - UC - UL;
    return { q, I, dI, VR, VL, VC, E, UC, UL, heat, work, total: UC + UL + heat };
  };

  /** For an oscillating circuit, key(t) = centre ± amp·e^{−αt} bounds a linear quantity (q, I, VR, VL, VC). */
  m.envelope = (key) => {
    if (!m.omegaD || !(key in m.final)) return null;
    const center = m.final[key];
    const a = m.at(0)[key] - center;
    const t1 = Math.PI / (2 * m.omegaD);
    const b = (m.at(t1)[key] - center) * Math.exp(m.alpha * t1);
    return { center, amp: Math.hypot(a, b), alpha: m.alpha };
  };
  return m;
}

export function ac({ type, R = 0, L = 0, C = 0, V0, f }) {
  const { hasR, hasL, hasC } = parts(type);
  if (!hasR) R = 0;
  const reactance = (fr) => {
    const w = 2 * Math.PI * fr;
    return { w, XL: hasL ? w * L : 0, XC: hasC ? 1 / (w * C) : 0 };
  };
  const amplitude = (fr) => {
    const { XL, XC } = reactance(fr);
    return V0 / Math.hypot(R, XL - XC);
  };
  const { w, XL, XC } = reactance(f);
  const X = XL - XC;
  const Z = Math.hypot(R, X);
  const I0 = V0 / Z;
  const out = {
    type,
    hasR,
    hasL,
    hasC,
    R,
    L,
    C,
    V0,
    f,
    omega: w,
    XL,
    XC,
    X,
    Z,
    phi: Math.atan2(X, R),
    I0,
    VR0: I0 * R,
    VL0: I0 * XL,
    VC0: I0 * XC,
    P: (I0 * I0 * R) / 2,
    pf: Z > 0 ? R / Z : 1,
    amplitude,
    f0: null,
    fc: null,
  };
  if (hasL && hasC) {
    const omega0 = 1 / Math.sqrt(L * C);
    const alpha = R / (2 * L);
    const root = Math.sqrt(omega0 * omega0 + alpha * alpha);
    Object.assign(out, {
      omega0,
      f0: omega0 / (2 * Math.PI),
      Z0: Math.sqrt(L / C),
      Q: R > 0 ? Math.sqrt(L / C) / R : Infinity,
      bandwidth: R / (2 * Math.PI * L),
      fLow: (root - alpha) / (2 * Math.PI),
      fHigh: (root + alpha) / (2 * Math.PI),
      peak: R > 0 ? V0 / R : Infinity,
    });
  } else if (hasR && hasC) out.fc = 1 / (2 * Math.PI * R * C);
  else if (hasR && hasL) out.fc = R / (2 * Math.PI * L);
  return out;
}

const PREFIXES = [
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'μ'],
  [1e-9, 'n'],
  [1e-12, 'p'],
];

/** Scale factor and SI prefix that bring |x| into [1, 1000) (values that round up to 1000 move up a prefix). */
export function siScale(x) {
  const a = Math.abs(x);
  if (!(a > 0) || !Number.isFinite(a)) return { k: 1, prefix: '' };
  for (const [m, prefix] of PREFIXES) if (a >= m * 0.9995) return { k: 1 / m, prefix };
  const [m, prefix] = PREFIXES[PREFIXES.length - 1];
  return { k: 1 / m, prefix };
}
