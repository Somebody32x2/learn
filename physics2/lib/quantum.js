/**
 * Atom and photon pictures for physics2 lectures (atoms, matter-waves; reusable by photons and nuclear): energy-level
 * ladders, transitions, photons, spectra, Bohr orbits and matter waves. Stage coordinates (960 × 600, y down). Every
 * helper takes the stage `s` first and returns stage mobs, or a group (core/mobject.js Group: fadeIn, fadeOut, write,
 * shift, set, show, hide, box) with the extra methods listed. Everything is visible unless `visible: false`. All motion
 * runs on the stage clock and ends in a fixed state, so seeking replays it exactly. No physics here: energies and
 * wavelengths come from physics2/model (the caller passes them in); geometry only.
 *
 *   bandColor(nm)          → the stage color of light of wavelength nm (nm): purple < 425 ≤ blue < 480 ≤ teal < 510
 *                            ≤ green < 570 ≤ yellow < 590 ≤ orange < 625 ≤ red ≤ 750; C.muted outside 380–750 (UV, IR)
 *   lightRegion(nm)        → 'ultraviolet' | 'visible' | 'infrared' (limits 380 and 750 nm)
 *   energyScale({ top, bottom, lo, hi = 0, cut, cutY, gap = 70 })
 *                          → y(E): energies [lo, hi] mapped linearly onto [bottom, top]. With `cut` (an energy) and
 *                            `cutY`, [cut, hi] fills [cutY, top] and [lo, cut) fills [bottom, cutY + gap]: a broken axis
 *                            (hydrogen's n = 1 far below n = 2). `y.breakY` is the middle of the gap (null if unbroken)
 *   energyLadder(s, { levels: [{ key, E, left?, right?, dash?, color? }], y, x0 = 150, x1 = 420, axis = true,
 *                     axisX = 60, axisLabel = 'E', size = 30, color = C.ink, width = 4, visible })
 *                          → Ladder (a Group): .y(key) the level's height, .line(key) its LineMob, .leftLabel(key) /
 *                            .rightLabel(key) its TeX labels (left: e.g. 'n = 2', right: e.g. '-3.40\\text{ eV}'),
 *                            .axisMobs; .draw() *anim* (axis, levels bottom-up, labels); .mark(key, color) *anim*
 *                            recolors a level and its labels, .unmark(key) *anim* restores them
 *   transitionArrow(s, x, y1, y2, { color = C.ink, width = 5, label, labelSize = 30, side = 'right', labelColor, visible })
 *                          → ArrowMob from height y1 to y2 at x (down = emission, up = absorption); `label` (TeX) is
 *                            attached beside its middle (.label). .draw() grows it from its tail
 *   electron(s, x, y, { r = 11, visible })                 → DotMob in C.blue (negative charge); place it with moveTo(x, y)
 *   photon(s, x, y, { color = C.yellow, len = 96, waves = 3, amp = 13, angle = 0, width = 4, visible })
 *                          → Photon (a PathMob wave packet centered at x, y, heading `angle` degrees, 0 = right,
 *                            90 = up): .travel(x2, y2, { duration = 1100, fade = false }) *anim* flies to (x2, y2),
 *                            turned to its direction of motion (fade: fades out on arrival); .place(x, y, angle?) jumps;
 *                            .setWaves(k) redraws with k wiggles (more wiggles = shorter wavelength)
 *   spectrumBar(s, { x0, x1, y, h = 44, lo = 380, hi = 750, mode = 'emission', ticks = [400, 500, 600, 700],
 *                    tickSize = 30, ends = true, visible })
 *                          → Spectrum (a Group; y = top edge): .x(nm), .target(nm) → [x, y] where a photon of nm lands
 *                            (by the "UV" / "IR" tags when off the ends), .addLine(nm, { color, width = 5, visible })
 *                            → LineMob (emission: bandColor; absorption: C.ink), .absorption() / .emission() *anim*
 *                            switch the background (rainbow with dark lines / dim with bright lines), .uv / .ir tags,
 *                            .tickMobs; .fadeIn() / .show() reveal only the current mode's background
 *   bohrAtom(s, { cx, cy, radii, nucleusR = 16, labels, labelSize = 30, on = 0, angle = 90, visible })
 *                          → Atom (a Group): .nucleus (C.red dot with a +), .orbits[k] (dashed muted CircleMobs),
 *                            .labels[k] (TeX, `labels[k]` given), .electron (DotMob), .pos(k, deg) → [x, y] (deg
 *                            counter-clockwise from +x); .spin(turns, { duration }) *anim* runs the electron round its
 *                            orbit, .jumpTo(k, { duration }) *anim* moves it radially to orbit k, .state() → { k, deg }
 *   orbitWave(s, { cx, cy, r, n, amp = 16, color = C.blue, width = 4, seam = true, visible })
 *                          → OrbitWave (a PathMob): radius r + amp·cos(nθ) traced once round from the top, clockwise;
 *                            when n is not whole it ends out of step with its start, and .seam (a yellow LineMob)
 *                            joins the two ends. .setN(n, { duration }) *anim*, .vibrate(ms, { cycles = 2 }) *anim*
 *                            (the amplitude swings and ends at full), .n
 *   unrolledWave(s, { x0, x1, y, n, amp = 34, color = C.blue, width = 4, seam = true, visible })
 *                          → the same wave laid along one straight lap (x0 = start, x1 = one lap): .setN, .vibrate, .seam
 *   wavePacket(s, { x0, x1, y, amp = 60, wavelength = 40, sigma = 120, center, color = C.blue, width = 4, visible })
 *                          → Packet (a PathMob): a wave of the given wavelength (px) under a Gaussian envelope of width
 *                            sigma (px) about `center`; .setSigma(sigma, { duration }) *anim*, .sigma;
 *                            .setWavelength(px, { duration }) *anim*, .wavelength
 */
import { C } from '../../lectern/src/core/stage.js';
import { ease, lerp } from '../../lectern/src/core/tween.js';

const soft = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
const DEG = Math.PI / 180;

/** Moves a shape so that its pivot (center) sits at (x, y), immediately. */
function place(mob, x, y) {
  const [px, py] = mob.pivot ?? [0, 0];
  mob.set({ x: x - px, y: y - py });
}

/** A tween on the stage clock that captures its start values when it starts (works with delays and seeking). */
function tween(s, { duration = 700, delay = 0, easing = ease.inOut, start, update }) {
  let from = null;
  return s.clock.tween({
    duration,
    delay,
    ease: easing,
    start: () => (from = start()),
    update: (t) => {
      from ??= start();
      update(from, t);
    },
  });
}

const pathOf = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

// ---------- light ----------

const BANDS = [
  [425, C.purple],
  [480, C.blue],
  [510, C.teal],
  [570, C.green],
  [590, C.yellow],
  [625, C.orange],
  [750.0001, C.red],
];

export function bandColor(nm) {
  if (nm < 380 || nm > 750) return C.muted;
  return BANDS.find(([edge]) => nm < edge)[1];
}

export const lightRegion = (nm) => (nm < 380 ? 'ultraviolet' : nm > 750 ? 'infrared' : 'visible');

// ---------- energy levels ----------

export function energyScale({ top, bottom, lo, hi = 0, cut, cutY, gap = 70 }) {
  const lin = (E, E0, E1, y0, y1) => y0 + ((E - E0) / (E1 - E0)) * (y1 - y0);
  if (cut === undefined) {
    const y = (E) => lin(E, lo, hi, bottom, top);
    y.breakY = null;
    return y;
  }
  const y = (E) => (E >= cut ? lin(E, cut, hi, cutY, top) : lin(E, lo, cut, bottom, cutY + gap));
  y.breakY = cutY + gap / 2;
  return y;
}

export function energyLadder(s, { levels, y, x0 = 150, x1 = 420, axis = true, axisX = 60, axisLabel = 'E', size = 30, color = C.ink, width = 4, visible = true }) {
  const rows = new Map();
  const mobs = [];
  const axisMobs = [];
  if (axis) {
    const ys = levels.map((l) => y(l.E));
    const yTop = Math.min(...ys) - 34;
    const yBot = Math.max(...ys) + 14;
    const brk = y.breakY;
    if (brk == null) {
      axisMobs.push(s.arrow(axisX, yBot, axisX, yTop, { color: C.muted, width: 3, head: 14, visible }));
    } else {
      axisMobs.push(s.line(axisX, yBot, axisX, brk + 9, { color: C.muted, width: 3, visible }));
      axisMobs.push(s.arrow(axisX, brk - 9, axisX, yTop, { color: C.muted, width: 3, head: 14, visible }));
      axisMobs.push(s.line(axisX - 11, brk + 13, axisX + 11, brk + 5, { color: C.muted, width: 3, visible }));
      axisMobs.push(s.line(axisX - 11, brk - 5, axisX + 11, brk - 13, { color: C.muted, width: 3, visible }));
    }
    axisMobs.push(s.tex(axisLabel, { x: axisX, y: yTop - 22, size, color: C.muted, visible }));
  }
  for (const lv of levels) {
    const yy = y(lv.E);
    const c = lv.color ?? color;
    const line = s.line(x0, yy, x1, yy, { color: c, width: lv.dash ? width - 1 : width, dash: lv.dash ? '10 8' : undefined, visible });
    const left = lv.left ? s.tex(lv.left, { x: x0 - 14, y: yy, size, color: c, anchor: [1, 0.5], visible }) : null;
    const right = lv.right ? s.tex(lv.right, { x: x1 + 14, y: yy, size, color: lv.dash ? C.muted : c, anchor: [0, 0.5], visible }) : null;
    rows.set(lv.key, { E: lv.E, y: yy, line, left, right, color: c, rightColor: lv.dash ? C.muted : c });
    mobs.push(line, ...[left, right].filter(Boolean));
  }
  const g = s.group(...axisMobs, ...mobs);
  const row = (key) => {
    const r = rows.get(key);
    if (!r) throw new Error(`energyLadder: no level ${key}`);
    return r;
  };
  return Object.assign(g, {
    x0,
    x1,
    axisMobs,
    y: (key) => row(key).y,
    line: (key) => row(key).line,
    leftLabel: (key) => row(key).left,
    rightLabel: (key) => row(key).right,
    draw() {
      const order = [...rows.values()].sort((a, b) => b.y - a.y);
      return s.all(
        ...axisMobs.map((m) => (m.layer === 'html' ? m.fadeIn({ shift: [0, 0] }) : m.draw({ duration: 700 }))),
        s.stagger(order.map((r) => () => s.all(r.line.draw({ duration: 600 }), r.left?.fadeIn({ shift: [0, 0] }), r.right?.fadeIn({ shift: [0, 0] }))), 160),
      );
    },
    mark(key, c = C.yellow) {
      const r = row(key);
      return s.all(r.line.recolor(c), r.left?.recolor(c), r.right?.recolor(c));
    },
    unmark(key) {
      const r = row(key);
      return s.all(r.line.recolor(r.color), r.left?.recolor(r.color), r.right?.recolor(r.rightColor));
    },
  });
}

export function transitionArrow(s, x, y1, y2, { color = C.ink, width = 5, label, labelSize = 30, side = 'right', labelColor, visible = true } = {}) {
  const a = s.arrow(x, y1, x, y2, { color, width, head: 18, visible });
  if (label) {
    const right = side === 'right';
    a.label = s.tex(label, { x: x + (right ? 14 : -14), y: (y1 + y2) / 2, size: labelSize, color: labelColor ?? color, anchor: [right ? 0 : 1, 0.5], visible });
    const draw = a.draw.bind(a);
    a.draw = (opts) => s.all(draw(opts), a.label.fadeIn({ shift: [0, 0], delay: (opts?.duration ?? 800) * 0.6 }));
    const fadeOut = a.fadeOut.bind(a);
    a.fadeOut = (opts) => s.all(fadeOut(opts), a.label.fadeOut(opts));
    const fadeIn = a.fadeIn.bind(a);
    a.fadeIn = (opts) => s.all(fadeIn(opts), a.label.fadeIn(opts));
    const recolor = a.recolor.bind(a);
    a.recolor = (c, opts) => s.all(recolor(c, opts), a.label.recolor(c, opts));
  }
  return a;
}

export const electron = (s, x, y, { r = 11, visible = true } = {}) => s.dot(x, y, { r, color: C.blue, visible });

// ---------- photons ----------

export function photon(s, x, y, { color = C.yellow, len = 96, waves = 3, amp = 13, angle = 0, width = 4, visible = true } = {}) {
  const st = { x, y, angle, waves };
  const shape = () => {
    const ux = Math.cos(st.angle * DEG);
    const uy = -Math.sin(st.angle * DEG);
    const pts = [];
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const along = -len / 2 + len * u;
      const side = amp * Math.sin(Math.PI * u) * Math.sin(2 * Math.PI * st.waves * u);
      pts.push([st.x + ux * along - uy * side, st.y + uy * along + ux * side]);
    }
    return pathOf(pts);
  };
  const p = s.path(shape(), { color, width, visible });
  const redraw = () => {
    p.setPath(shape());
  };
  return Object.assign(p, {
    place(x2, y2, a2 = st.angle) {
      Object.assign(st, { x: x2, y: y2, angle: a2 });
      redraw();
      return p;
    },
    setWaves(k) {
      st.waves = k;
      redraw();
      return p;
    },
    travel(x2, y2, { duration = 1100, delay = 0, fade = false } = {}) {
      return tween(s, {
        duration,
        delay,
        easing: ease.linear,
        start: () => {
          const from = { x: st.x, y: st.y };
          st.angle = Math.atan2(-(y2 - from.y), x2 - from.x) / DEG;
          if (p.state.opacity < 0.01) p.set({ opacity: 1 });
          return from;
        },
        update: (from, t) => {
          st.x = lerp(from.x, x2, t);
          st.y = lerp(from.y, y2, t);
          redraw();
          if (fade) p.set({ opacity: t < 0.85 ? 1 : (1 - t) / 0.15 });
        },
      });
    },
  });
}

// ---------- spectra ----------

export function spectrumBar(s, { x0, x1, y, h = 44, lo = 380, hi = 750, mode = 'emission', ticks = [400, 500, 600, 700], tickSize = 30, ends = true, visible = true }) {
  const X = (nm) => x0 + ((nm - lo) / (hi - lo)) * (x1 - x0);
  const absorb = mode === 'absorption';
  const dim = s.rect(x0, y, x1 - x0, h, { color: C.muted, width: 2, fill: soft(C.ink, 12), visible: visible && !absorb });
  const bands = [];
  let a = lo;
  for (const [edge, c] of BANDS) {
    const b = Math.min(edge, hi);
    if (b > a) bands.push(s.rect(X(a), y, X(b) - X(a), h, { color: c, width: 0, fill: soft(c, 55), visible: visible && absorb }));
    a = Math.max(a, b);
  }
  const frame = s.rect(x0, y, x1 - x0, h, { color: C.muted, width: 2, visible: visible && absorb });
  const rainbow = [...bands, frame];
  const tickMobs = ticks.map((nm) => s.tex(String(nm), { x: X(nm), y: y + h + 24, size: tickSize, color: C.muted, visible }));
  const uv = ends ? s.tex('\\text{UV}', { x: x0 - 36, y: y + h / 2, size: 30, color: C.muted, visible }) : null;
  const ir = ends ? s.tex('\\text{IR}', { x: x1 + 32, y: y + h / 2, size: 30, color: C.muted, visible }) : null;
  const lines = [];
  const st = { absorb };
  const g = s.group(dim, ...rainbow, ...tickMobs, ...[uv, ir].filter(Boolean));
  const setBg = (toAbsorb) => {
    st.absorb = toAbsorb;
    return s.all(
      (toAbsorb ? dim : null)?.fadeOut(),
      ...(toAbsorb ? rainbow.map((m) => m.fadeIn({ shift: [0, 0] })) : rainbow.map((m) => m.fadeOut())),
      (toAbsorb ? null : dim)?.fadeIn({ shift: [0, 0] }),
      ...lines.map((l) => l.recolor(toAbsorb ? C.ink : l.bright)),
    );
  };
  return Object.assign(g, {
    x: X,
    uv,
    ir,
    tickMobs,
    lines,
    target(nm) {
      const cy = y + h / 2;
      if (nm < lo) return [x0 - 36, cy];
      if (nm > hi) return [x1 + 32, cy];
      return [X(nm), cy];
    },
    addLine(nm, { color, width = 5, visible: v = true } = {}) {
      const bright = color ?? bandColor(nm);
      const l = s.line(X(nm), y + 3, X(nm), y + h - 3, { color: st.absorb ? C.ink : bright, width, visible: v });
      l.bright = bright;
      l.nm = nm;
      lines.push(l);
      g.add(l);
      return l;
    },
    absorption: () => setBg(true),
    emission: () => setBg(false),
    // a Group would fade in both backgrounds: show only the one the current mode uses
    fadeIn: (opts) => s.all(...(st.absorb ? rainbow : [dim]).map((m) => m.fadeIn(opts)), ...[...tickMobs, uv, ir, ...lines].filter(Boolean).map((m) => m.fadeIn(opts))),
    show() {
      for (const m of [...(st.absorb ? rainbow : [dim]), ...tickMobs, uv, ir, ...lines]) m?.set({ opacity: 1 });
      return g;
    },
  });
}

// ---------- Bohr atom ----------

export function bohrAtom(s, { cx, cy, radii, nucleusR = 16, labels, labelSize = 30, on = 0, angle = 90, visible = true }) {
  const orbits = radii.map((r) => s.circle(cx, cy, r, { color: C.muted, width: 2.5, dash: '7 7', visible }));
  const nucleus = s.dot(cx, cy, { r: nucleusR, color: C.red, visible });
  const plus = s.tex('+', { x: cx, y: cy, size: 30, color: C.bg, visible });
  const lab = (labels ?? []).map((t, k) => (t ? s.tex(t, { x: cx + radii[k] * Math.cos(-38 * DEG) + 10, y: cy - radii[k] * Math.sin(38 * DEG) - 10, size: labelSize, color: C.muted, anchor: [0, 1], visible }) : null));
  const st = { k: on, deg: angle, r: radii[on] };
  const pos = (k, deg) => [cx + radii[k] * Math.cos(deg * DEG), cy - radii[k] * Math.sin(deg * DEG)];
  const at = (r, deg) => [cx + r * Math.cos(deg * DEG), cy - r * Math.sin(deg * DEG)];
  const e = electron(s, ...pos(on, angle), { visible });
  const g = s.group(...orbits, nucleus, plus, ...lab.filter(Boolean), e);
  const put = () => place(e, ...at(st.r, st.deg));
  return Object.assign(g, {
    nucleus: s.group(nucleus, plus),
    orbits,
    labels: lab,
    electron: e,
    pos,
    state: () => ({ k: st.k, deg: st.deg }),
    spin(turns = 1, { duration = 2400, delay = 0 } = {}) {
      return tween(s, {
        duration,
        delay,
        easing: ease.linear,
        start: () => st.deg,
        update: (d0, t) => {
          st.deg = d0 + 360 * turns * t;
          put();
        },
      });
    },
    jumpTo(k, { duration = 600, delay = 0 } = {}) {
      return tween(s, {
        duration,
        delay,
        start: () => st.r,
        update: (r0, t) => {
          st.r = lerp(r0, radii[k], t);
          if (t >= 1) st.k = k;
          put();
        },
      });
    },
  });
}

// ---------- matter waves ----------

/** Shared state and animation for a wave drawn from (n, amplitude factor); `pts(n, f)` builds its points. */
function waveMob(s, { color, width, visible, seam, n, pts, ends }) {
  const st = { n, f: 1 };
  const path = s.path(pathOf(pts(st.n, st.f)), { color, width, visible });
  const sm = seam ? s.line(0, 0, 0, 0, { color: C.yellow, width: 5, visible: false }) : null;
  const closes = (k) => Math.abs(k - Math.round(k)) < 0.02;
  const redraw = () => {
    path.setPath(pathOf(pts(st.n, st.f)));
    if (sm) {
      const [[ax, ay], [bx, by]] = ends(st.n, st.f);
      sm.setEndsNow(ax, ay, bx, by);
      sm.set({ opacity: closes(st.n) || path.state.opacity < 0.01 ? 0 : 1 });
    }
  };
  redraw();
  Object.defineProperty(path, 'n', { get: () => st.n });
  return Object.assign(path, {
    seam: sm,
    setN(n2, { duration = 1200, delay = 0 } = {}) {
      return tween(s, {
        duration,
        delay,
        start: () => st.n,
        update: (n0, t) => {
          st.n = lerp(n0, n2, t);
          redraw();
        },
      });
    },
    vibrate(ms = 2400, { cycles = 2, delay = 0 } = {}) {
      return tween(s, {
        duration: ms,
        delay,
        easing: ease.linear,
        start: () => 0,
        update: (_, t) => {
          st.f = Math.cos(2 * Math.PI * cycles * t);
          redraw();
        },
      });
    },
    refresh: redraw,
  });
}

export function orbitWave(s, { cx, cy, r, n, amp = 16, color = C.blue, width = 4, seam = true, visible = true }) {
  const N = 360;
  const point = (th, n2, f) => {
    const rr = r + amp * f * Math.cos(n2 * th);
    return [cx + rr * Math.cos(th - Math.PI / 2), cy + rr * Math.sin(th - Math.PI / 2)];
  };
  const pts = (n2, f) => Array.from({ length: N + 1 }, (_, i) => point((2 * Math.PI * i) / N, n2, f));
  const ends = (n2, f) => [point(2 * Math.PI, n2, f), point(0, n2, f)];
  return waveMob(s, { color, width, visible, seam, n, pts, ends });
}

export function unrolledWave(s, { x0, x1, y, n, amp = 34, color = C.blue, width = 4, seam = true, visible = true }) {
  const N = 240;
  const point = (u, n2, f) => [x0 + (x1 - x0) * u, y - amp * f * Math.cos(2 * Math.PI * n2 * u)];
  const pts = (n2, f) => Array.from({ length: N + 1 }, (_, i) => point(i / N, n2, f));
  const ends = (n2, f) => [point(1, n2, f), [x1, y - amp * f]];
  return waveMob(s, { color, width, visible, seam, n, pts, ends });
}

export function wavePacket(s, { x0, x1, y, amp = 60, wavelength = 40, sigma = 120, center, color = C.blue, width = 4, visible = true }) {
  const c = center ?? (x0 + x1) / 2;
  const st = { sigma, wavelength };
  const shape = () => {
    const N = 320;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const x = x0 + ((x1 - x0) * i) / N;
      const u = (x - c) / st.sigma;
      pts.push([x, y - amp * Math.exp(-0.5 * u * u) * Math.cos((2 * Math.PI * (x - c)) / st.wavelength)]);
    }
    return pathOf(pts);
  };
  const p = s.path(shape(), { color, width, visible });
  Object.defineProperty(p, 'sigma', { get: () => st.sigma });
  Object.defineProperty(p, 'wavelength', { get: () => st.wavelength });
  return Object.assign(p, {
    setSigma(s2, { duration = 1400, delay = 0 } = {}) {
      return tween(s, {
        duration,
        delay,
        start: () => st.sigma,
        update: (s0, t) => {
          st.sigma = lerp(s0, s2, t);
          p.setPath(shape());
        },
      });
    },
    setWavelength(w2, { duration = 1400, delay = 0 } = {}) {
      return tween(s, {
        duration,
        delay,
        start: () => st.wavelength,
        update: (w0, t) => {
          st.wavelength = lerp(w0, w2, t);
          p.setPath(shape());
        },
      });
    },
  });
}

/** A translucent fill from a stage color (same token mix as shapes.js `soft`). */
export const tint = (color, pct = 18) => soft(color, pct);
