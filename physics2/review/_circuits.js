/**
 * Circuit formulas the circuits review needs that model/circuits.js does not have. Pure, SI or consistent units.
 *
 *   capShare(C1, V0, C2)          C1 charged to V0, isolated, then joined to an empty C2 (+ to +): charge shared
 *                                 { Q0, V, Q1, Q2, U0, U, lost } (units of C and V as given: μF, V → μC, μJ)
 *   twoReadings(V1, I1, V2, I2)   a real battery read at two currents: { r, emf } from V = emf - I r
 *   electronCount(I, t)           electrons through a cross-section: I t / e
 *   divider(emf, R1, R2)          voltage across R2 of R1, R2 in series on emf
 *   loaded(R2, Rm)                R2 with a meter of resistance Rm across it: R2 ∥ Rm
 *   rcSwitch({ emf, R1, R2, R3, C })  battery → R1 → node; node → R2 → ground; node → R3 → C → ground, the capacitor
 *                                 empty when the switch closes: { I0, I30, Iinf, Vc, Rth, tau } (kΩ, μF → mA, ms)
 *   dischargeHeat(U0, t, tau)     heat a discharge has put into R by time t: U0 (1 - e^(-2t/tau))
 */
import { E_CHARGE, capEnergy, parallelR, seriesR, rcSteadyState } from '../model/circuits.js';

export function capShare(C1, V0, C2) {
  const Q0 = C1 * V0;
  const V = Q0 / (C1 + C2);
  const U0 = capEnergy(C1, V0);
  const U = capEnergy(C1 + C2, V);
  return { Q0, V, Q1: C1 * V, Q2: C2 * V, U0, U, lost: U0 - U };
}

export function twoReadings(V1, I1, V2, I2) {
  const r = (V1 - V2) / (I2 - I1);
  return { r, emf: V1 + I1 * r };
}

export const electronCount = (I, t) => (I * t) / E_CHARGE;

export const divider = (emf, R1, R2) => (emf * R2) / seriesR([R1, R2]);

export const loaded = (R2, Rm) => parallelR([R2, Rm]);

export function rcSwitch({ emf, R1, R2, R3, C }) {
  // t = 0: the empty capacitor is a wire, so R3 is in parallel with R2
  const R23 = parallelR([R2, R3]);
  const I0 = emf / seriesR([R1, R23]);
  const I30 = (I0 * R23) / R3;
  // t → ∞: the full capacitor is a break (the model's steady state)
  const ss = rcSteadyState({ emf, R1, R2, R3 });
  // the capacitor sees R3 in series with R1 ∥ R2 (the battery shorted)
  const Rth = seriesR([R3, parallelR([R1, R2])]);
  return { I0, I30, Iinf: ss.I.R1, Vc: ss.Vc, Rth, tau: Rth * C };
}

export const dischargeHeat = (U0, t, tau) => U0 * (1 - Math.exp((-2 * t) / tau));
