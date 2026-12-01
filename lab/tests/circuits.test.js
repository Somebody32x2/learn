import test from 'node:test';
import assert from 'node:assert/strict';
import { transient, ac, secondOrder, siScale } from '../src/math/circuits.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

/** Kirchhoff's loop rule L q'' + R q' + q / C = E at a few times. */
const loopHolds = (m, ts) => {
  for (const t of ts) {
    const s = m.at(t);
    near(s.VR + s.VL + s.VC, m.E, 1e-9);
  }
};

test('RC charging reaches 1 − 1/e of the EMF after one time constant', () => {
  const m = transient({ type: 'RC', R: 1000, C: 100e-6, V0: 12, charging: true });
  near(m.tau, 0.1);
  near(m.at(m.tau).VC, 12 * (1 - 1 / Math.E));
  near(m.at(m.tau).VR, 12 / Math.E);
  near(m.at(0).I, 12 / 1000);
  near(m.at(5 * m.tau).VC / 12, 1 - Math.exp(-5));
  loopHolds(m, [0, 0.03, 0.2]);
  // half the work done by the source ends up as heat
  const end = m.at(60 * m.tau);
  near(end.work, 100e-6 * 144, 1e-9);
  near(end.UC, (100e-6 * 144) / 2, 1e-9);
  near(end.heat, (100e-6 * 144) / 2, 1e-9);
});

test('RC discharging falls to 1/e; RL currents grow and decay with τ = L/R', () => {
  const d = transient({ type: 'RC', R: 2000, C: 50e-6, V0: 9, charging: false });
  near(d.at(d.tau).VC, 9 / Math.E);
  near(d.at(0).I, -9 / 2000);
  loopHolds(d, [0, 0.05, 0.3]);
  near(d.at(40 * d.tau).heat, d.U0, 1e-9);

  const r = transient({ type: 'RL', R: 10, L: 0.5, V0: 12, charging: true });
  near(r.tau, 0.05);
  near(r.at(r.tau).I, 1.2 * (1 - 1 / Math.E));
  near(r.at(0).VL, 12);
  loopHolds(r, [0, 0.01, 0.2]);
  const off = transient({ type: 'RL', R: 10, L: 0.5, V0: 12, charging: false });
  near(off.at(off.tau).I, 1.2 / Math.E);
  near(off.U0, 0.5 * 0.5 * 1.44);
  loopHolds(off, [0, 0.02, 0.1]);
});

test('LC oscillates with period 2π√(LC) and conserves energy', () => {
  const L = 0.1;
  const C = 10e-6;
  const m = transient({ type: 'LC', L, C, V0: 5, charging: false });
  assert.equal(m.damping, 'undamped');
  near(m.period, 2 * Math.PI * Math.sqrt(L * C));
  near(m.at(m.period).q, C * 5, 1e-9);
  near(m.at(m.period / 2).q, -C * 5, 1e-9);
  near(m.at(m.period / 4).I, -C * 5 * m.omega0, 1e-9);
  for (const t of [0, 0.0013, 0.004, 0.011]) near(m.at(t).UC + m.at(t).UL, m.U0, 1e-9);
  loopHolds(m, [0.001, 0.0047]);
  const env = m.envelope('VC');
  near(env.center, 0);
  near(env.amp, 5);
  const ch = transient({ type: 'LC', L, C, V0: 5, charging: true });
  near(ch.at(ch.period / 2).VC, 10, 1e-9); // overshoots to twice the EMF
});

test('RLC is critically damped exactly when R = 2√(L/C)', () => {
  const L = 0.1;
  const C = 10e-6;
  const Rc = 2 * Math.sqrt(L / C);
  near(Rc, 200);
  const crit = transient({ type: 'RLC', R: Rc, L, C, V0: 10, charging: false });
  assert.equal(crit.damping, 'critical');
  near(crit.Rcrit, 200);
  assert.equal(transient({ type: 'RLC', R: 0.9 * Rc, L, C, V0: 10 }).damping, 'underdamped');
  assert.equal(transient({ type: 'RLC', R: 1.1 * Rc, L, C, V0: 10 }).damping, 'overdamped');

  for (const R of [40, Rc, 800]) {
    for (const charging of [true, false]) {
      const m = transient({ type: 'RLC', R, L, C, V0: 10, charging });
      near(m.at(0).q, charging ? 0 : C * 10, 1e-12);
      near(m.at(0).I, 0, 1e-12);
      loopHolds(m, [0, 0.0007, 0.003, 0.02]);
      // energy: stored + heat = work by the source + what was stored at the start
      const s = m.at(0.004);
      near(s.total, s.work + m.U0, 1e-9);
    }
  }
  const under = transient({ type: 'RLC', R: 40, L, C, V0: 10, charging: false });
  near(under.alpha, 200);
  near(under.omegaD, Math.sqrt(1000 ** 2 - 200 ** 2));
  near(under.tau, 1 / 200);
  near(under.Q, 2.5);
  const env = under.envelope('q');
  for (const t of [0.001, 0.0031, 0.009]) assert.ok(Math.abs(under.at(t).q - env.center) <= env.amp * Math.exp(-env.alpha * t) + 1e-15);
});

test('series RLC resonates at 1/(2π√(LC)) with |Z| = R and zero phase', () => {
  const L = 0.1;
  const C = 10e-6;
  const R = 20;
  const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
  const a = ac({ type: 'RLC', R, L, C, V0: 10, f: f0 });
  near(a.f0, f0);
  near(a.Z, R, 1e-9);
  near(a.phi, 0, 1e-9);
  near(a.I0, 0.5, 1e-9);
  near(a.VL0, a.VC0, 1e-9);
  near(a.VL0, a.Q * 10, 1e-9);
  near(a.Q, 5);
  assert.ok(a.amplitude(f0 * 0.98) < a.I0 && a.amplitude(f0 * 1.02) < a.I0);
  near(a.amplitude(a.fLow), a.peak / Math.SQRT2, 1e-9);
  near(a.amplitude(a.fHigh), a.peak / Math.SQRT2, 1e-9);
  near(a.fHigh - a.fLow, a.bandwidth, 1e-9);
  // above resonance the circuit is inductive: voltage leads current
  assert.ok(ac({ type: 'RLC', R, L, C, V0: 10, f: 2 * f0 }).phi > 0);
  const rc = ac({ type: 'RC', R: 1000, C: 1e-6, V0: 1, f: 1 / (2 * Math.PI * 1e-3) });
  near(rc.fc, rc.f);
  near(rc.phi, -Math.PI / 4, 1e-9);
  near(rc.Z, 1000 * Math.SQRT2, 1e-9);
});

test('SI prefixes', () => {
  assert.equal(siScale(0.0123).prefix, 'm');
  near(siScale(0.0123).k, 1e3);
  assert.equal(siScale(4.7e-6).prefix, 'μ');
  assert.equal(siScale(526000).prefix, 'k');
  assert.equal(siScale(12).prefix, '');
  assert.equal(siScale(0).prefix, '');
});

test('second-order solutions satisfy their initial conditions', () => {
  for (const [alpha, w0] of [[0, 3], [1, 3], [3, 3], [5, 3]]) {
    const s = secondOrder(2, -1, alpha, w0);
    near(s.f(0)[0], 2, 1e-12);
    near(s.f(0)[1], -1, 1e-12);
  }
});
