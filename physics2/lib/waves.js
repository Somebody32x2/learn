/**
 * Wave pictures for the Light & optics lectures (interference, em-waves, diffraction). Stage coordinates
 * (960 × 600, y down); every object is a mob (fadeIn, fadeOut, draw, write, recolor, set/show/hide, box) built from
 * lectern primitives (s.path, s.line, s.tex, s.svgMob, s.brace, s.axes). Pure geometry: no Math.random, and every
 * animation runs on the stage clock and lands in the same picture however a step is reached (seeking replays).
 * Pass `visible: false` to create an object hidden, then fadeIn()/draw() it in a step. Default color: light C.yellow.
 *
 *   wave(s, { x, y, w } | { from, to }, { amp = 22, lambda = 80, phase = 0, lag = 0, color, width = 4, dash, visible })
 *       → PathMob: a sinusoid along a horizontal run (x, y, w) or the segment from → to; displacement
 *         amp·sin(2πu/λ − phase − 2π·lag) at distance u. .setPhase(ph), .setLag(k) (k in wavelengths), .lagTo(k, { duration }),
 *         .run(ms, { speed = 1 }) (crests travel speed·λ per second), .setEnds(from, to), .disp(u), .crestAt(i) → [x, y]
 *   waveSum(s, [w1, w2, …], { color, width, scale = 1, visible }) → PathMob: the pointwise sum drawn along w1's axis;
 *         it follows every change of its waves (setPhase, run, lagTo)
 *   waveStack(s, { x, y, w, gap = 110, amp, lambda, colors, labels, labelSize = 30, visible })
 *       → { w1, w2, sum, labels, rows, setLag(k), lagTo(k, opts), run(ms, opts) }: wave 1, wave 2 (lag k) and their sum
 *         in three rows (labels on the left of each row, anchored at x − 20)
 *   lambdaBrace(s, wave, { i = 0, side = 'above', label = '\\lambda', color = C.ink, depth = 16, size = 32, visible })
 *       → BraceMob from crest i to crest i + 1 of a horizontal wave
 *   doubleSlit(s, { x, cy, d, top = 40, bottom = 560, gap = 16, width = 6, labels = true, labelDx = -18, visible })
 *       → Group (barrier with two openings; labels S_1 above, S_2 below on the left); .S1, .S2 the slit points [x, y],
 *         .barrier, .labels
 *   slitPaths(s, slit, P, { colors = [C.teal, C.orange], width = 3, wavy = false, lambda, amp, extra = true, arc = true,
 *         onMove(delta), visible })
 *       → Group: straight (or wavy, `.waves`) paths S1 → P and S2 → P, the extra length of path 2 as a thick
 *         translucent band (.extra) and the dashed equal-length arc (.arc); .P, .delta(), .setP(P), .moveP(P, { duration })
 *         (onMove(r2 − r1) on every frame, e.g. to drive a waveStack lag), .run(ms, opts) (wavy paths travel)
 *   fringeStrip(s, { x, y, w, h, I, vertical = true, n = 150, color = C.yellow, frame = true, visible })
 *       → mob: shaded bars of brightness I(stage coordinate along the strip) ∈ [0, 1] (y for vertical, x for
 *         horizontal); .setI(I), .blendTo(I, { duration }) anim
 *   intensityPanel(s, { x, y, width = 760, height = 200, range: [lo, hi], I, ticks = [], name, strip = true,
 *         stripGap = 30, stripH = 40, color = C.yellow, n = 900, visible })
 *       → { ax, graph, strip, ticks, name, draw() anim, setI(I, { duration }) anim, X(u) stage x of u,
 *           spacing(u0, u1, { label, color }) → BraceMob above the curve }: I(u) curve on axes (u along the screen) and
 *         the screen as it looks (a strip above it)
 *   filmStack(s, { x = 60, w = 420, top = 250, thick = 90, n: [n1, nf, n3], names, size = 30, visible })
 *       → { layers, labels, top, bottom, flips: [topFlips, bottomFlips], rays(opts), flipMarks(opts) }: a film
 *         between two media (substrate shaded when n3 > 1), labels "name n = …" per layer
 *     film.rays({ at = x + 120, angle = 0.42, len = 150, color = C.yellow, labels = true, visible })
 *       → { inc, r1, down, up, r2, labels, A, B, Cb, all: Group }: incoming ray, reflection 1 at the top surface,
 *         the path down and back inside the film, reflection 2 out of the top surface
 *     film.flipMarks(rays, { size = 30, visible }) → { top, bottom }: "½λ flip" (C.red) or "no flip" (C.muted) Tex
 *         at the two reflection points
 *   rippleTank(s, { x0 = 60, y0 = 40, w = 800, h = 520, d = 140, lambda = 40, screen = true, visible })
 *       → { barrier, crests, antinodal, nodal, strip, plane, S1, S2, run(ms, { speed }), setGeometry({ d, lambda }),
 *           all: Group }: two coherent sources in a barrier at x0 seen from above, crest circles (yellow, clipped),
 *         antinodal curves (solid ink, Δ = mλ) and nodal curves (dashed muted, Δ = (m + ½)λ), and the screen
 *         brightness strip on the right
 *   hyperbola(S1, S2, delta, xMax, step = 6) → points [x, y] where r1 − r2 = delta (sources on a vertical line),
 *         from the sources' x to xMax (delta > 0: nearer S2)
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { svg } from '../../lectern/src/core/dom.js';
import { ease, lerp } from '../../lectern/src/core/tween.js';

const TAU = 2 * Math.PI;
let uid = 0;

const dOf = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
const hyp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** A <g> mob on the back layer at offset 0 (its children use absolute stage coordinates). */
function gMob(s, node, { visible = true, layer = 'back' } = {}) {
  return s.svgMob(node, { x: 0, y: 0, visible, layer });
}

/** Tweens a numeric property of `obj` from its value at start to `to`, calling `apply(v)` each frame. */
function tweenNum(s, get, apply, to, { duration = 900, delay = 0, easing = ease.inOut } = {}) {
  let from = null;
  return s.clock.tween({
    duration,
    delay,
    ease: easing,
    start: () => (from = get()),
    update: (t) => {
      from ??= get();
      apply(lerp(from, to, t));
    },
  });
}

// ---------------------------------------------------------------- waves

export function wave(s, place, opts = {}) {
  const { amp = 22, lambda = 80, phase = 0, lag = 0, color = C.yellow, width = 4, dash, visible = true } = opts;
  const from = place.from ?? [place.x, place.y];
  const to = place.to ?? [place.x + place.w, place.y];
  const m = s.path('M0 0', { color, width, dash, visible });
  Object.assign(m, {
    amp,
    lambda,
    phase,
    lag,
    from,
    to,
    subs: [],
    /** Displacement (px, along the normal) at distance u from the start. */
    disp(u) {
      return this.amp * Math.sin((TAU * u) / this.lambda - this.phase - TAU * this.lag);
    },
    axis() {
      const L = hyp(this.from, this.to) || 1;
      const ux = (this.to[0] - this.from[0]) / L;
      const uy = (this.to[1] - this.from[1]) / L;
      return { L, ux, uy, nx: uy, ny: -ux };
    },
    points(f = (u) => this.disp(u)) {
      const { L, ux, uy, nx, ny } = this.axis();
      const k = Math.max(8, Math.ceil(L / 3));
      const pts = [];
      for (let i = 0; i <= k; i++) {
        const u = (L * i) / k;
        const w = f(u);
        pts.push([this.from[0] + ux * u + nx * w, this.from[1] + uy * u + ny * w]);
      }
      return pts;
    },
    redraw() {
      this.setPath(dOf(this.points()));
      for (const fn of this.subs) fn();
      return this;
    },
    setPhase(ph) {
      this.phase = ph;
      return this.redraw();
    },
    setLag(k) {
      this.lag = k;
      return this.redraw();
    },
    setEnds(a, b) {
      this.from = a;
      this.to = b;
      return this.redraw();
    },
    lagTo(k, o) {
      return tweenNum(s, () => this.lag, (v) => this.setLag(v), k, o);
    },
    run(ms = 2000, { speed = 1 } = {}) {
      return tweenNum(s, () => this.phase, (v) => this.setPhase(v), this.phase + TAU * speed * (ms / 1000), { duration: ms, easing: ease.linear });
    },
    /** Stage point of crest i (i = 0: the first crest at or after the start). */
    crestAt(i = 0) {
      const { ux, uy, nx, ny } = this.axis();
      const c = this.phase / TAU + this.lag + 0.25;
      const u0 = this.lambda * (c - Math.floor(c));
      const u = u0 + i * this.lambda;
      return [this.from[0] + ux * u + nx * this.amp, this.from[1] + uy * u + ny * this.amp];
    },
  });
  return m.redraw();
}

export function waveSum(s, waves, { color = C.yellow, width = 4, scale = 1, dash, visible = true } = {}) {
  const [w0] = waves;
  const m = s.path('M0 0', { color, width, dash, visible });
  m.redraw = () => m.setPath(dOf(w0.points((u) => scale * waves.reduce((acc, w) => acc + w.disp(u), 0))));
  for (const w of waves) w.subs.push(m.redraw);
  m.redraw();
  return m;
}

export function waveStack(s, { x = 560, y = 120, w = 340, gap = 110, amp = 22, lambda = 80, colors = [C.teal, C.orange, C.yellow], labels = ['\\text{wave 1}', '\\text{wave 2}', '\\text{sum}'], labelSize = 30, visible = true } = {}) {
  const w1 = wave(s, { x, y, w }, { amp, lambda, color: colors[0], width: 3.5, visible });
  const w2 = wave(s, { x, y: y + gap, w }, { amp, lambda, color: colors[1], width: 3.5, visible });
  const sum = waveSum(s, [w1, w2], { color: colors[2], width: 4.5, visible });
  sum.set({ y: 2 * gap });
  const axes = [0, 1, 2].map((i) => s.line(x, y + i * gap, x + w, y + i * gap, { color: C.muted, width: 1.5, dash: '4 6', visible }));
  const labs = labels.map((t, i) => s.tex(t, { x: x - 20, y: y + i * gap, size: labelSize, color: colors[i], anchor: [1, 0.5], visible }));
  const rows = [0, 1, 2].map((i) => s.group(axes[i], [w1, w2, sum][i], labs[i]));
  return {
    w1,
    w2,
    sum,
    labels: labs,
    axes,
    rows,
    all: s.group(...rows),
    setLag: (k) => w2.setLag(k),
    lagTo: (k, o) => w2.lagTo(k, o),
    run: (ms, o) => s.all(w1.run(ms, o), w2.run(ms, o)),
  };
}

export function lambdaBrace(s, w, { i = 0, side = 'above', label = '\\lambda', color = C.ink, depth = 16, size = 32, visible = true } = {}) {
  const a = w.crestAt(i);
  const b = w.crestAt(i + 1);
  const off = side === 'above' ? -10 : 10 + 2 * w.amp;
  return s.brace(a[0], a[1] + off, b[0], b[1] + off, { side, label, depth, size, color, visible });
}

// ---------------------------------------------------------------- double slit

export function doubleSlit(s, { x, cy, d, top = 40, bottom = 560, gap = 16, width = 6, color = C.ink, labels = true, labelDx = -18, size = 30, visible = true } = {}) {
  const S1 = [x, cy - d / 2];
  const S2 = [x, cy + d / 2];
  const g = gap / 2;
  const parts = [
    s.line(x, top, x, S1[1] - g, { color, width, visible }),
    s.line(x, S1[1] + g, x, S2[1] - g, { color, width, visible }),
    s.line(x, S2[1] + g, x, bottom, { color, width, visible }),
  ];
  const labs = labels ? [s.tex('S_1', { x: x + labelDx, y: S1[1], size, anchor: [1, 0.5], visible }), s.tex('S_2', { x: x + labelDx, y: S2[1], size, anchor: [1, 0.5], visible })] : [];
  const grp = s.group(...parts, ...labs);
  return Object.assign(grp, { S1, S2, barrier: s.group(...parts), labels: labs });
}

export function slitPaths(s, slit, P0, { colors = [C.teal, C.orange], width = 3, wavy = false, lambda = 34, amp = 7, extra = true, arc = true, onMove, visible = true } = {}) {
  const { S1, S2 } = slit;
  const mk = (S, c) => (wavy ? wave(s, { from: S, to: P0 }, { lambda, amp, color: c, width, visible }) : s.line(S[0], S[1], P0[0], P0[1], { color: c, width, visible }));
  const r1 = mk(S1, colors[0]);
  const r2 = mk(S2, colors[1]);
  const band = extra ? s.line(0, 0, 1, 1, { color: C.yellow, width: 14, visible }) : null;
  band?.el.setAttribute('stroke-opacity', '0.35');
  const arcM = arc ? s.path('M0 0', { color: C.muted, width: 2.5, dash: '5 6', visible }) : null;
  const grp = s.group(...[r1, r2, band, arcM].filter(Boolean));
  const st = { P: P0.slice() };
  const geo = () => {
    const P = st.P;
    const L1 = hyp(S1, P);
    const L2 = hyp(S2, P);
    const u = [(P[0] - S2[0]) / L2, (P[1] - S2[1]) / L2];
    // E: the point on S2 → P at distance r1 from P, so S2 → E is the extra length of path 2
    return { L1, L2, E: [P[0] - u[0] * L1, P[1] - u[1] * L1] };
  };
  const setP = (P) => {
    st.P = P.slice();
    const { L1, L2, E } = geo();
    for (const [r, S] of [[r1, S1], [r2, S2]]) {
      if (wavy) r.setEnds(S, P);
      else r.setEndsNow(S[0], S[1], P[0], P[1]);
    }
    if (band) {
      band.setEndsNow(S2[0], S2[1], E[0], E[1]);
      band.el.style.visibility = L2 - L1 > 2 ? '' : 'hidden';
    }
    if (arcM) {
      // the equal-length arc: centred on P, radius r1, from S1 to E
      const sweep = (S1[0] - P[0]) * (E[1] - P[1]) - (S1[1] - P[1]) * (E[0] - P[0]) > 0 ? 1 : 0;
      arcM.setPath(L2 - L1 > 2 ? `M${S1[0]} ${S1[1]} A${L1} ${L1} 0 0 ${sweep} ${E[0].toFixed(2)} ${E[1].toFixed(2)}` : 'M0 0');
    }
    onMove?.(L2 - L1);
    return grp;
  };
  setP(P0);
  return Object.assign(grp, {
    r1,
    r2,
    extra: band,
    arc: arcM,
    waves: wavy ? [r1, r2] : [],
    get P() {
      return st.P;
    },
    delta: () => geo().L2 - geo().L1,
    setP,
    moveP(P, o) {
      let a = null;
      return s.clock.tween({
        duration: o?.duration ?? 1200,
        delay: o?.delay ?? 0,
        ease: ease.inOut,
        start: () => (a = st.P.slice()),
        update: (t) => {
          a ??= st.P.slice();
          setP([lerp(a[0], P[0], t), lerp(a[1], P[1], t)]);
        },
      });
    },
    run: (ms, o) => (wavy ? s.all(r1.run(ms, o), r2.run(ms, o)) : s.wait(ms)),
  });
}

// ---------------------------------------------------------------- screens

export function fringeStrip(s, { x, y, w, h, I, vertical = true, n = 150, color = C.yellow, frame = true, visible = true } = {}) {
  const node = svg('g', { class: 'wv-strip' });
  const bars = [];
  for (let i = 0; i < n; i++) {
    const r = vertical ? svg('rect', { x, y: y + (h * i) / n, width: w, height: h / n + 0.6 }) : svg('rect', { x: x + (w * i) / n, y, width: w / n + 0.6, height: h });
    r.style.fill = color;
    r.setAttribute('stroke', 'none');
    node.append(r);
    bars.push(r);
  }
  if (frame) node.append(svg('rect', { x, y, width: w, height: h, fill: 'none', style: `stroke: ${C.muted}`, 'stroke-width': 1.5 }));
  const m = gMob(s, node, { visible });
  const at = (i) => (vertical ? y + (h * (i + 0.5)) / n : x + (w * (i + 0.5)) / n);
  m.I = I;
  m.paint = (f) => bars.forEach((r, i) => r.setAttribute('fill-opacity', (0.04 + 0.92 * Math.max(0, Math.min(1, f(at(i))))).toFixed(3)));
  m.setI = (f) => {
    m.I = f;
    m.paint(f);
    return m;
  };
  m.blendTo = (f, { duration = 1000, delay = 0 } = {}) => {
    let f0 = null;
    return s.clock.tween({
      duration,
      delay,
      ease: ease.inOut,
      start: () => (f0 = m.I),
      update: (t) => {
        f0 ??= m.I;
        const a = f0;
        if (t >= 1) m.setI(f);
        else m.paint((u) => lerp(a(u), f(u), t));
      },
    });
  };
  m.setI(I);
  return m;
}

export function intensityPanel(s, { x = 480, y = 380, width = 760, height = 200, range, I, ticks = [], name, strip = true, stripGap = 30, stripH = 40, color = C.yellow, n = 900, visible = true } = {}) {
  const [lo, hi] = range;
  const ax = s.axes({ x, y, width, height, range: [lo, hi, 0, 1.15], labels: false, visible });
  const graph = ax.graph(I, { color, width: 3.5, n, visible });
  const X = (u) => ax.toStage([u, 0])[0];
  const base = ax.toStage([0, 0])[1];
  const tickM = ticks.map((u) => s.tex(typeof u === 'number' ? String(u) : u[1], { x: X(typeof u === 'number' ? u : u[0]), y: base + 24, size: 30, color: C.muted, visible }));
  const nameM = name ? s.tex(name, { x: x + width / 2 + 10, y: base + 24, size: 30, color: C.muted, anchor: [0, 0.5], visible }) : null;
  const top = y - height / 2;
  const fx = (sx) => I(lo + ((sx - (x - width / 2)) / width) * (hi - lo));
  const stripM = strip ? fringeStrip(s, { x: x - width / 2, y: top - stripGap - stripH, w: width, h: stripH, I: fx, vertical: false, n: 240, color, visible }) : null;
  const toFx = (f) => (sx) => f(lo + ((sx - (x - width / 2)) / width) * (hi - lo));
  return {
    ax,
    graph,
    strip: stripM,
    ticks: tickM,
    name: nameM,
    X,
    all: s.group(ax, graph, ...tickM, ...(nameM ? [nameM] : []), ...(stripM ? [stripM] : [])),
    draw: async () => {
      await s.all(ax.draw?.() ?? ax.fadeIn(), ...tickM.map((t) => t.fadeIn()), nameM?.fadeIn(), stripM?.fadeIn({ shift: [0, 0] }));
      await graph.draw();
    },
    setI: (f, o) => s.all(graph.morphTo(f, o), stripM?.blendTo(toFx(f), o)),
    spacing(u0, u1, { label = '\\Delta y', color: c = C.ink, visible: v = true } = {}) {
      const yy = ax.toStage([0, 1.08])[1];
      return s.brace(X(u0), yy, X(u1), yy, { side: 'above', label, depth: 14, size: 32, color: c, visible: v });
    },
  };
}

// ---------------------------------------------------------------- thin films

export function filmStack(s, { x = 60, w = 420, top = 250, thick = 90, n = [1, 1.33, 1], names = ['\\text{air}', '\\text{film}', '\\text{air}'], size = 30, visible = true } = {}) {
  const [n1, nf, n3] = n;
  const bottom = top + thick;
  const film = s.rect(x, top, w, thick, { color: C.blue, width: 2, fill: FILL.blue, visible });
  const sub = n3 > 1 ? s.rect(x, bottom, w, 110, { color: C.muted, width: 0, fill: FILL.ink, visible }) : null;
  const fmt = (v) => v.toFixed(2);
  const labels = [
    s.tex(`${names[0]}\\ \\ n = ${fmt(n1)}`, { x: x + w - 10, y: top - 26, size, color: C.muted, anchor: [1, 0.5], visible }),
    s.tex(`${names[1]}\\ \\ n = ${fmt(nf)}`, { x: x + w - 10, y: top + thick / 2, size, anchor: [1, 0.5], visible }),
    s.tex(`${names[2]}\\ \\ n = ${fmt(n3)}`, { x: x + w - 10, y: bottom + 30, size, color: C.muted, anchor: [1, 0.5], visible }),
  ];
  const layers = s.group(...[film, sub].filter(Boolean));
  const flips = [nf > n1, n3 > nf];
  return {
    layers,
    film,
    labels,
    top,
    bottom,
    flips,
    all: s.group(layers, ...labels),
    rays({ at = x + 110, angle = 0.42, len = 150, color = C.yellow, width = 4, labels: lab = true, visible: v = true } = {}) {
      const A = [at, top];
      const ti = Math.tan(angle);
      const tr = Math.tan(angle * 0.75);
      const Cb = [at + thick * tr, bottom];
      const B = [at + 2 * thick * tr, top];
      const out = (P) => [P[0] + len * ti, P[1] - len];
      const inc = s.arrow(A[0] - len * ti, top - len, A[0], A[1], { color, width, visible: v });
      const r1 = s.arrow(A[0], A[1], ...out(A), { color, width, visible: v });
      const down = s.line(A[0], A[1], Cb[0], Cb[1], { color, width: width - 1, visible: v });
      const up = s.line(Cb[0], Cb[1], B[0], B[1], { color, width: width - 1, visible: v });
      const r2 = s.arrow(B[0], B[1], ...out(B), { color, width, visible: v });
      const labs = lab ? [s.tex('1', { x: out(A)[0] - 6, y: out(A)[1] - 22, size: 30, color, visible: v }), s.tex('2', { x: out(B)[0] + 10, y: out(B)[1] - 22, size: 30, color, visible: v })] : [];
      return { inc, r1, down, up, r2, labels: labs, A, B, Cb, all: s.group(inc, r1, down, up, r2, ...labs) };
    },
    flipMarks(r, { size: sz = 30, visible: v = true } = {}) {
      const mk = (on, P, dx, dy, anchor) => s.tex(on ? '\\tfrac12\\lambda\\text{ flip}' : '\\text{no flip}', { x: P[0] + dx, y: P[1] + dy, size: sz, color: on ? C.red : C.muted, anchor, visible: v });
      return { top: mk(flips[0], r.A, -16, 26, [1, 0.5]), bottom: mk(flips[1], r.Cb, -16, 30, [1, 0.5]) };
    },
  };
}

// ---------------------------------------------------------------- two sources from above

/** Points where r1 − r2 = delta for sources S1 (above) and S2 (below) on a vertical line, from their x to xMax. */
export function hyperbola(S1, S2, delta, xMax, step = 6) {
  const a = Math.abs(delta) / 2;
  const c = Math.abs(S2[1] - S1[1]) / 2;
  const cy = (S1[1] + S2[1]) / 2;
  const b = Math.sqrt(Math.max(1e-9, c * c - a * a));
  const sign = delta > 0 ? 1 : -1;
  const pts = [];
  for (let X = 0; X <= xMax - S1[0] + 1e-9; X += step) pts.push([S1[0] + X, cy + sign * a * Math.sqrt(1 + (X * X) / (b * b))]);
  return pts;
}

export function rippleTank(s, { x0 = 60, y0 = 40, w = 800, h = 520, d = 140, lambda = 40, screen = true, I, visible = true } = {}) {
  const cy = y0 + h / 2;
  const sw = screen ? 30 : 0;
  const right = x0 + w - (screen ? sw + 14 : 0);
  const id = `wv-clip-${++uid}`;
  s.defs.append(svg('clipPath', { id, clipPathUnits: 'userSpaceOnUse' }, svg('rect', { x: x0, y: y0, width: right - x0, height: h })));
  const st = { d, lambda, phase: 0 };
  const src = () => [[x0, cy - st.d / 2], [x0, cy + st.d / 2]];
  const crestG = svg('g', { 'clip-path': `url(#${id})`, fill: 'none', style: `stroke: ${C.yellow}`, 'stroke-width': 2, 'stroke-opacity': 0.6 });
  const planeG = svg('g', { style: `stroke: ${C.yellow}`, 'stroke-width': 2, 'stroke-opacity': 0.6 });
  const antiG = svg('g', { 'clip-path': `url(#${id})`, fill: 'none', style: `stroke: ${C.ink}`, 'stroke-width': 2.5, 'stroke-opacity': 0.75 });
  const nodalG = svg('g', { 'clip-path': `url(#${id})`, fill: 'none', style: `stroke: ${C.muted}`, 'stroke-width': 2.5, 'stroke-dasharray': '8 7' });
  const barG = svg('g', { style: `stroke: ${C.ink}`, 'stroke-width': 6, 'stroke-linecap': 'round' });
  const crests = gMob(s, crestG, { visible });
  const plane = gMob(s, planeG, { visible });
  const antinodal = gMob(s, antiG, { visible });
  const nodal = gMob(s, nodalG, { visible });
  const barrier = gMob(s, barG, { visible });
  const stripFn = (yy) => {
    const [S1, S2] = src();
    const P = [right + 14 + sw / 2, yy];
    return Math.cos((Math.PI * (hyp(S2, P) - hyp(S1, P))) / st.lambda) ** 2;
  };
  const strip = screen ? fringeStrip(s, { x: right + 14, y: y0, w: sw, h, I: I ?? stripFn, n: 130, visible }) : null;
  const rmax = Math.hypot(w, h) + 20;
  const redrawCrests = () => {
    const [S1, S2] = src();
    const shift = ((st.phase / TAU) * st.lambda) % st.lambda;
    crestG.replaceChildren();
    for (const S of [S1, S2]) for (let r = shift; r < rmax; r += st.lambda) if (r > 3) crestG.append(svg('circle', { cx: S[0], cy: S[1], r: r.toFixed(2) }));
    planeG.replaceChildren();
    for (let xx = x0 - st.lambda + shift; xx > x0 - 2 - 4 * st.lambda && xx > 30; xx -= st.lambda) if (xx < x0 - 4) planeG.append(svg('line', { x1: xx, y1: y0 + 20, x2: xx, y2: y0 + h - 20 }));
  };
  const redrawLines = () => {
    const [S1, S2] = src();
    antiG.replaceChildren();
    nodalG.replaceChildren();
    for (let m = 0; m * st.lambda < st.d; m++) for (const sg of m === 0 ? [1] : [1, -1]) antiG.append(svg('path', { d: dOf(m === 0 ? [[x0, cy], [right, cy]] : hyperbola(S1, S2, sg * m * st.lambda, right)) }));
    for (let m = 0; (m + 0.5) * st.lambda < st.d; m++) for (const sg of [1, -1]) nodalG.append(svg('path', { d: dOf(hyperbola(S1, S2, sg * (m + 0.5) * st.lambda, right)) }));
    barG.replaceChildren();
    const g = 7;
    barG.append(svg('line', { x1: x0, y1: y0, x2: x0, y2: S1[1] - g }), svg('line', { x1: x0, y1: S1[1] + g, x2: x0, y2: S2[1] - g }), svg('line', { x1: x0, y1: S2[1] + g, x2: x0, y2: y0 + h }));
    if (strip && !I) strip.setI(stripFn);
  };
  redrawCrests();
  redrawLines();
  const all = s.group(...[plane, crests, antinodal, nodal, barrier, strip].filter(Boolean));
  return {
    barrier,
    crests,
    plane,
    antinodal,
    nodal,
    strip,
    all,
    get S1() {
      return src()[0];
    },
    get S2() {
      return src()[1];
    },
    run(ms = 3000, { speed = 1 } = {}) {
      return tweenNum(s, () => st.phase, (v) => ((st.phase = v), redrawCrests()), st.phase + TAU * speed * (ms / 1000), { duration: ms, easing: ease.linear });
    },
    setGeometry({ d: dd = st.d, lambda: lam = st.lambda } = {}, { duration = 1600 } = {}) {
      let a = null;
      return s.clock.tween({
        duration,
        ease: ease.inOut,
        start: () => (a = { d: st.d, lambda: st.lambda }),
        update: (t) => {
          a ??= { d: st.d, lambda: st.lambda };
          st.d = lerp(a.d, dd, t);
          st.lambda = lerp(a.lambda, lam, t);
          redrawCrests();
          redrawLines();
        },
      });
    },
  };
}
