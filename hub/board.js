/**
 * The board: one canvas, one render loop, two kinds of scene drawn in the same chalk.
 *
 * Mesh scenes are a height field z = f(x, y, t) over [-1, 1]^2 turned in 3D: every quad is filled with the
 * slate (hidden-line removal by painter's order) and edged in the class's chalk. A scene's overlays (curves,
 * patches such as a tangent plane, points) go into the same depth sort, so the near rim of a surface hides
 * the part of a curve behind it. Flat scenes draw in a logical box with a small chalk API (lines, arcs, boxes,
 * arrows, labels, a whole SVG line drawing), every element revealed by the scene's own clock. Both end with the
 * board's grain eaten out of the drawing, which is what makes the lines read as chalk.
 *
 * hub/scenes/README.md documents the scene API for authors.
 *
 * The clock only runs while the figure is on screen, the tab is visible, nothing is paused and the page isn't on
 * its way out (suspend()). It ticks at most FPS times a second; a turn the hand drives runs at the display's rate.
 */

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
export const easeOut = (p) => 1 - Math.pow(1 - p, 3);
export const lerp = (a, b, s) => a + (b - a) * s;
/** eased 0..1 progress of t through [a, b] */
export const prog = (t, a, b) => easeInOut(clamp((t - a) / (b - a), 0, 1));

/**
 * Stations: a value that glides between fixed stops and rests at each one, so a label written at the stop
 * always matches the figure. Returns { k, next, s }: k is the stop just reached, next the one after it, s the
 * eased glide toward it.
 */
export function stations(t, n, { start = 0, hold = 1, glide = 0.6, loop = false } = {}) {
  const per = hold + glide;
  const u = Math.max(0, t - start);
  let k = Math.floor(u / per);
  const r = u - k * per;
  let s = r < hold ? 0 : easeInOut((r - hold) / glide);
  if (!loop && k >= n - 1) { k = n - 1; s = 0; }
  return { k: loop ? k % n : k, next: loop ? (k + 1) % n : Math.min(k + 1, n - 1), s };
}

const WHITE = [236, 235, 229];
const FPS = 30;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// The slate's grain, cut out of the drawing so lines break up the way chalk does on a real board.
function grain() {
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  const g = c.getContext('2d');
  const img = g.createImageData(192, 192);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let p = 0; p < img.data.length; p += 4) {
    const r = rnd();
    img.data[p + 3] = r < 0.2 ? 60 + r * 700 : 0;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** An SVG line drawing (a class's `art` mark) as Path2D shapes in its viewBox units, parsed once per string. */
const svgCache = new Map();
function parseSvg(markup) {
  let out = svgCache.get(markup);
  if (out) return out;
  const root = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  const vb = (root.getAttribute('viewBox') || '0 0 100 100').trim().split(/[\s,]+/).map(Number);
  const shapes = [];
  const n = (el, a) => Number(el.getAttribute(a)) || 0;
  for (const el of root.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon')) {
    const p = new Path2D();
    const kind = el.localName;
    if (kind === 'path') p.addPath(new Path2D(el.getAttribute('d') || ''));
    else if (kind === 'circle') p.arc(n(el, 'cx'), n(el, 'cy'), n(el, 'r'), 0, Math.PI * 2);
    else if (kind === 'ellipse') p.ellipse(n(el, 'cx'), n(el, 'cy'), n(el, 'rx'), n(el, 'ry'), 0, 0, Math.PI * 2);
    else if (kind === 'rect') p.roundRect(n(el, 'x'), n(el, 'y'), n(el, 'width'), n(el, 'height'), n(el, 'rx'));
    else if (kind === 'line') { p.moveTo(n(el, 'x1'), n(el, 'y1')); p.lineTo(n(el, 'x2'), n(el, 'y2')); }
    else {
      const v = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
      for (let i = 0; i + 1 < v.length; i += 2) (i ? p.lineTo : p.moveTo).call(p, v[i], v[i + 1]);
      if (kind === 'polygon') p.closePath();
    }
    const cls = ` ${el.getAttribute('class') || ''} `;
    const style = el.getAttribute('style') || '';
    shapes.push({
      p,
      // `.dot` is filled with chalk; any other closed shape not marked fill:none hides what is drawn under it
      fill: / (dot|wdot) /.test(cls) ? 'chalk' : /fill:\s*none/.test(style) || kind === 'line' ? null : 'slate',
      white: / (w|wdot) /.test(cls),
      dash: /dasharray/.test(style),
    });
  }
  out = { vb, shapes };
  svgCache.set(markup, out);
  return out;
}

export function createBoard(canvas, { reduced = false } = {}) {
  const ctx = canvas.getContext('2d');
  const smallMq = matchMedia('(max-width: 760px)');
  const boardHex = getComputedStyle(canvas).getPropertyValue('--board').trim() || '#1e1f20';
  const B = [1, 3, 5].map((i) => parseInt(boardHex.slice(i, i + 2), 16));
  const grit = ctx.createPattern(grain(), 'repeat');

  const st = {
    scene: null, C: [...WHITE], t: 0, paused: reduced, visible: true, suspended: false,
    dragYaw: 0, dragPitch: 0, vel: 0, dragging: false, onFrame: null,
  };

  /* ---------- size ---------- */
  let W = 0, H = 0, dpr = 1, small = false;
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    small = smallMq.matches || W < 520;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    alloc();
    if (!raf) render();
    kick();
  }

  /* ---------- colour ---------- */
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;
  const mix = (a, b, s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
  // 'c' the class's chalk, 'w' white chalk, 'd' white pressed lightly, 'f' the class's chalk, faint
  function ink(c = 'c', a = 1) {
    if (c === 'w') return rgba(WHITE, 0.94 * a);
    if (c === 'd') return rgba(WHITE, 0.5 * a);
    if (c === 'f') return rgba(st.C, 0.42 * a);
    if (c === 'b') return rgba(B, a);
    return rgba(st.C, 0.96 * a);
  }

  /* ---------- flat scenes: the chalk API, in the scene's logical units ---------- */
  let s = 1; // logical units to screen pixels
  const px = (v) => v / s; // screen pixels to logical units
  const weight = (w) => px(w === 2 ? (small ? 1.05 : 1.35) : small ? 1.7 : 2.3);
  const FONTS = { mono: "'Geist Mono', ui-monospace, monospace", sans: "Geist, ui-sans-serif, system-ui, sans-serif", serif: "Newsreader, Georgia, serif" };

  function strokePath(pts, o = {}) {
    const p = o.p ?? 1;
    if (p <= 0 || pts.length < 2) return null;
    let L = 0;
    const seg = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let left = L * p;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    let end = pts[0], dir = [1, 0];
    for (let i = 1; i < pts.length; i++) {
      const d = seg[i - 1];
      const a = pts[i - 1], b = pts[i];
      if (d > 1e-9) dir = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      if (left >= d) { ctx.lineTo(b[0], b[1]); end = b; left -= d; continue; }
      end = [a[0] + dir[0] * left, a[1] + dir[1] * left];
      ctx.lineTo(end[0], end[1]);
      break;
    }
    if (o.close && p >= 1) ctx.closePath();
    ctx.setLineDash(o.dash ? o.dash.map(px) : []);
    ctx.lineWidth = weight(o.w);
    ctx.strokeStyle = ink(o.c, o.a ?? 1);
    ctx.stroke();
    ctx.setLineDash([]);
    return { end, dir };
  }
  function head(end, dir, o) {
    const h = px(o.head ?? (small ? 5.5 : 8));
    const [x, y] = end, [dx, dy] = dir;
    ctx.beginPath();
    ctx.moveTo(x - dx * h - dy * h * 0.6, y - dy * h + dx * h * 0.6);
    ctx.lineTo(x, y);
    ctx.lineTo(x - dx * h + dy * h * 0.6, y - dy * h - dx * h * 0.6);
    ctx.lineWidth = weight(o.w);
    ctx.strokeStyle = ink(o.c, o.a ?? 1);
    ctx.stroke();
  }
  const g = {
    get small() { return small; },
    get s() { return s; },
    px,
    prog,
    line(x1, y1, x2, y2, o) { strokePath([[x1, y1], [x2, y2]], o); },
    path(pts, o = {}) {
      if (o.fill && (o.p ?? 1) > 0) {
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = ink(o.fc ?? o.c, o.fill * (o.p ?? 1));
        ctx.fill();
      }
      if (!o.noStroke) strokePath(pts, o);
    },
    arrow(x1, y1, x2, y2, o = {}) {
      const r = strokePath([[x1, y1], [x2, y2]], o);
      if (r && (o.p ?? 1) > 0.25) head(r.end, r.dir, o);
    },
    /** a polyline with an arrowhead at its (drawn) end */
    arrowPath(pts, o = {}) {
      const r = strokePath(pts, o);
      if (r && (o.p ?? 1) > 0.15) head(r.end, r.dir, o);
    },
    curve(fn, a, b, o = {}) {
      const n = o.n ?? 64, pts = [];
      for (let i = 0; i <= n; i++) pts.push(fn(a + ((b - a) * i) / n));
      g.path(pts, o);
      return pts;
    },
    circle(x, y, r, o = {}) {
      const p = o.p ?? 1;
      if (p <= 0) return;
      if (o.fill) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = ink(o.fc ?? o.c, o.fill * p);
        ctx.fill();
      }
      if (o.noStroke) return;
      const a0 = o.a0 ?? -Math.PI / 2;
      ctx.beginPath();
      ctx.arc(x, y, r, a0, a0 + Math.PI * 2 * p);
      ctx.setLineDash(o.dash ? o.dash.map(px) : []);
      ctx.lineWidth = weight(o.w);
      ctx.strokeStyle = ink(o.c, o.a ?? 1);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    /** a filled node with a ring: the way the lessons draw tree and graph vertices */
    node(x, y, r, o = {}) {
      const p = o.p ?? 1;
      if (p <= 0) return;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = o.fill ? ink(o.fc ?? o.c, o.fill * p) : ink('b', p);
      ctx.fill();
      g.circle(x, y, r, { ...o, fill: 0 });
    },
    rect(x, y, w, h, o = {}) {
      const p = o.p ?? 1;
      if (p <= 0) return;
      if (o.fill) { ctx.fillStyle = ink(o.fc ?? o.c, o.fill * p); ctx.fillRect(x, y, w, h); }
      if (!o.noStroke) strokePath([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], o);
    },
    text(str, x, y, o = {}) {
      const p = o.p ?? 1;
      if (p <= 0) return;
      const size = Math.max(o.min ?? (small ? 10.5 : 11), (o.size ?? 5) * s);
      ctx.font = `${o.weight ?? 400} ${size}px ${FONTS[o.font ?? 'mono']}`;
      ctx.textAlign = o.align ?? 'center';
      ctx.textBaseline = o.base ?? 'middle';
      ctx.fillStyle = ink(o.c ?? 'w', (o.a ?? 1) * p);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 / s, 1 / s);
      ctx.fillText(str, 0, 0);
      ctx.restore();
    },
    /** width of a label in logical units */
    measure(str, o = {}) {
      const size = Math.max(o.min ?? (small ? 10.5 : 11), (o.size ?? 5) * s);
      ctx.font = `${o.weight ?? 400} ${size}px ${FONTS[o.font ?? 'mono']}`;
      return ctx.measureText(str).width / s;
    },
    /** keep what follows inside a polygon, until unclip() */
    clip(pts) {
      ctx.save();
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.clip();
    },
    unclip() { ctx.restore(); },
    /**
     * an SVG line drawing (path, circle, ellipse, rect, line, polyline, polygon) fitted into the box x, y, w, h;
     * `.dot` shapes are filled, `.w` ones drawn in white chalk; o.p chalks it on one shape after another
     */
    svg(markup, x, y, w, h, o = {}) {
      const { vb, shapes } = parseSvg(markup);
      const k = Math.min(w / vb[2], h / vb[3]);
      const m = new DOMMatrix([k, 0, 0, k, x + (w - vb[2] * k) / 2 - vb[0] * k, y + (h - vb[3] * k) / 2 - vb[1] * k]);
      const p = o.p ?? 1;
      shapes.forEach((sh, i) => {
        const q = clamp(p * (shapes.length + 1) - i, 0, 1);
        if (q <= 0) return;
        const path = new Path2D();
        path.addPath(sh.p, m);
        const c = sh.white ? 'w' : o.c ?? 'c';
        if (sh.fill) { ctx.fillStyle = sh.fill === 'chalk' ? ink(c, 0.9 * q) : ink('b', q); ctx.fill(path); }
        ctx.setLineDash(sh.dash ? [px(4), px(5)] : []);
        ctx.lineWidth = weight(o.w);
        ctx.strokeStyle = ink(c, q);
        ctx.stroke(path);
        ctx.setLineDash([]);
      });
    },
  };

  /* ---------- mesh scenes ---------- */
  const D = 5.2;
  // N × N samples; quads[] holds one reusable depth-sort item per quad, edges[] which of its sides are ruled
  let N = 0, V, P, quads, edges;
  const EDGE_L = 1, EDGE_R = 2, EDGE_B = 4, EDGE_T = 8;
  function alloc() {
    const n = small ? 26 : 38;
    if (n === N) return;
    N = n;
    V = new Float32Array(N * N * 3);
    P = new Float32Array(N * N * 3);
    quads = [];
    edges = new Uint8Array((N - 1) * (N - 1));
    // every other grid line is ruled, the rim always, and a few short stretches are left out the way chalk skips
    const step = 2, last = N - 2;
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
      quads.push({ type: 0, i, j, d: 0 });
      edges[j * (N - 1) + i] =
        (i % step === 0 && hash(i, j * 2) > 0.04 ? EDGE_L : 0) |
        (((i + 1) % step === 0 || i === last) && hash(i + 1, j * 2) > 0.04 ? EDGE_R : 0) |
        (j % step === 0 && hash(i, j * 2 + 1) > 0.04 ? EDGE_B : 0) |
        (((j + 1) % step === 0 || j === last) && hash(i, j * 2 + 3) > 0.04 ? EDGE_T : 0);
    }
  }
  // The colours a mesh repeats thousands of times a frame, as strings made once: quad fills by their light
  // (WASH_STEPS levels), rulings by height and fog. Cleared whenever the scene or its chalk changes.
  const WASH_STEPS = 64, RULE_STEPS = 32;
  const washes = [], rules = new Map();
  const washOf = (lam) => (washes[Math.round(lam * WASH_STEPS)] ??= rgba(mix(B, st.C, 0.02 + (0.05 * Math.round(lam * WASH_STEPS)) / WASH_STEPS)));
  function ruleOf(zt, fog, alpha) {
    const kz = Math.round(zt * RULE_STEPS), kf = Math.round(fog * RULE_STEPS);
    const key = kz * (RULE_STEPS + 1) + kf;
    let c = rules.get(key);
    if (!c) {
      const z = kz / RULE_STEPS;
      c = rgba(mix(st.C, WHITE, 0.4 * z * z), (alpha * kf) / RULE_STEPS);
      rules.set(key, c);
    }
    return c;
  }
  let cx = 0, cy = 0, S = 1, ca = 1, sa = 0, cp = 1, sp = 0, zs = 1;
  function setView(m, t) {
    const sway = reduced ? 0 : (m.sway ?? 0.38) * Math.sin(t * 0.22);
    const a = (m.yaw ?? -0.62) + sway + st.dragYaw;
    const pmin = 0.12, pmax = 1.3;
    const p = clamp((m.pitch ?? 0.58) + st.dragPitch, pmin, pmax);
    ca = Math.cos(a); sa = Math.sin(a); cp = Math.cos(p); sp = Math.sin(p);
    cx = W / 2; cy = H / 2 + (m.lift ?? 0) * H;
    S = Math.max(40, Math.min(W / 2.9, H / 2.75)) * (m.zoom ?? 1);
  }
  function proj(x, y, z, out = [], k = zs) {
    z *= k;
    const x1 = x * ca - y * sa, y1 = x * sa + y * ca;
    const depth = y1 * cp - z * sp;
    const f = D / (D + depth);
    out[0] = cx + x1 * S * f;
    out[1] = cy - (z * cp + y1 * sp) * S * f;
    out[2] = depth;
    return out;
  }

  const items = [];
  function drawMesh(sc, t) {
    const m = sc.mesh;
    setView(m, t);
    zs = reduced ? 1 : easeOut(clamp(t / 1.4, 0, 1));
    items.length = 0;

    // the floor, ruled faintly the way you'd sketch axes under a surface
    const fz = m.floor ?? -0.82;
    if (m.floor !== false) {
      ctx.beginPath();
      const E = 1.2, n = 8, q = [];
      for (let i = 0; i <= n; i++) {
        const u = -E + (2 * E * i) / n;
        proj(u, -E, fz, q, 1); ctx.moveTo(q[0], q[1]); proj(u, E, fz, q, 1); ctx.lineTo(q[0], q[1]);
        proj(-E, u, fz, q, 1); ctx.moveTo(q[0], q[1]); proj(E, u, fz, q, 1); ctx.lineTo(q[0], q[1]);
      }
      ctx.strokeStyle = 'rgba(236,235,229,0.07)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    let zmin = Infinity, zmax = -Infinity;
    if (m.f) {
      const q = [];
      for (let j = 0, k = 0; j < N; j++) {
        const y = -1 + (2 * j) / (N - 1);
        for (let i = 0; i < N; i++, k += 3) {
          const x = -1 + (2 * i) / (N - 1);
          const z = m.f(x, y, t);
          V[k] = x; V[k + 1] = y; V[k + 2] = z;
          if (z < zmin) zmin = z; if (z > zmax) zmax = z;
          proj(x, y, z, q);
          P[k] = q[0]; P[k + 1] = q[1]; P[k + 2] = q[2];
        }
      }
      if (zmax - zmin < 0.3) { const c = (zmax + zmin) / 2; zmin = c - 0.15; zmax = c + 0.15; }
      for (const q of quads) {
        const k = (q.j * N + q.i) * 3;
        q.d = (P[k + 2] + P[k + 5] + P[k + N * 3 + 2] + P[k + N * 3 + 5]) / 4;
        items.push(q);
      }
    }

    const api = {
      floorZ: fz,
      t,
      /** a 3D polyline; o.p draws part of it, o.arrow puts a head on its drawn end */
      curve(pts, o = {}) {
        const p = o.p ?? 1;
        if (p <= 0 || pts.length < 2) return;
        const n = (pts.length - 1) * p;
        const whole = Math.floor(n);
        const sp = pts.map((v) => proj(v[0], v[1], v[2], [], o.floor ? 1 : zs));
        let last = null;
        for (let i = 0; i < Math.min(whole + 1, pts.length - 1); i++) {
          let b = sp[i + 1];
          if (i === whole) {
            const f = n - whole;
            if (f <= 0) break;
            b = [sp[i][0] + (b[0] - sp[i][0]) * f, sp[i][1] + (b[1] - sp[i][1]) * f, sp[i][2] + (b[2] - sp[i][2]) * f];
          }
          const a = sp[i];
          items.push({ type: 1, a, b, o, d: (a[2] + b[2]) / 2 - (o.bias ?? 0.05) });
          last = [a, b];
        }
        if (o.arrow && last) items.push({ type: 3, a: last[0], b: last[1], o, d: last[1][2] - 0.08 });
      },
      /** a patch r(u, v) on [0,1]^2: filled with the slate and ruled in o.c */
      patch(r, nu, nv, o = {}) {
        const grid = [];
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const w = r(i / nu, j / nv); grid.push(proj(w[0], w[1], w[2])); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
          const a = grid[j * (nu + 1) + i], b = grid[j * (nu + 1) + i + 1], c = grid[(j + 1) * (nu + 1) + i + 1], d = grid[(j + 1) * (nu + 1) + i];
          items.push({ type: 2, q: [a, b, c, d], o, edge: [j === 0, i === nu - 1, j === nv - 1, i === 0], d: (a[2] + b[2] + c[2] + d[2]) / 4 - (o.bias ?? 0.02) });
        }
      },
      point(v, o = {}) {
        const a = proj(v[0], v[1], v[2]);
        items.push({ type: 4, a, o, d: a[2] - (o.bias ?? 0.08) });
      },
      labels: [],
      label(v, str, o = {}) { api.labels.push({ a: proj(v[0], v[1], v[2]), str, o }); },
      proj: (x, y, z) => proj(x, y, z),
    };
    m.overlay?.(api, t);
    items.sort((a, b) => b.d - a.d);

    const C = st.C;
    const lw = small ? 1.05 : 1.25;
    const lwO = small ? 1.8 : 2.4;
    const meshAlpha = m.meshAlpha ?? 0.7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // sorted far to near, so the depth range is the two ends
    const dmax = items.length ? items[0].d : 0, dmin = items.length ? items[items.length - 1].d : 0;
    const dr = dmax - dmin || 1;
    for (const it of items) {
      const fog = 1 - 0.42 * ((it.d - dmin) / dr);
      if (it.type === 0) {
        const { i, j } = it;
        const k00 = (j * N + i) * 3, k10 = k00 + 3, k01 = k00 + N * 3, k11 = k01 + 3;
        const ux = V[k10] - V[k00], uy = V[k10 + 1] - V[k00 + 1], uz = (V[k10 + 2] - V[k00 + 2]) * zs;
        const vx = V[k01] - V[k00], vy = V[k01 + 1] - V[k00 + 1], vz = (V[k01 + 2] - V[k00 + 2]) * zs;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const lam = Math.abs((-0.45 * nx - 0.35 * ny + 0.82 * nz) / (Math.hypot(nx, ny, nz) || 1));
        ctx.beginPath();
        ctx.moveTo(P[k00], P[k00 + 1]); ctx.lineTo(P[k10], P[k10 + 1]); ctx.lineTo(P[k11], P[k11 + 1]); ctx.lineTo(P[k01], P[k01 + 1]);
        ctx.closePath();
        ctx.fillStyle = washOf(lam);
        ctx.fill();
        const e = edges[j * (N - 1) + i];
        if (!e) continue;
        const zt = clamp(((V[k00 + 2] + V[k11 + 2]) / 2 - zmin) / (zmax - zmin), 0, 1);
        ctx.strokeStyle = ruleOf(zt, fog, meshAlpha);
        ctx.lineWidth = lw;
        ctx.beginPath();
        if (e & EDGE_L) { ctx.moveTo(P[k00], P[k00 + 1]); ctx.lineTo(P[k01], P[k01 + 1]); }
        if (e & EDGE_R) { ctx.moveTo(P[k10], P[k10 + 1]); ctx.lineTo(P[k11], P[k11 + 1]); }
        if (e & EDGE_B) { ctx.moveTo(P[k00], P[k00 + 1]); ctx.lineTo(P[k10], P[k10 + 1]); }
        if (e & EDGE_T) { ctx.moveTo(P[k01], P[k01 + 1]); ctx.lineTo(P[k11], P[k11 + 1]); }
        ctx.stroke();
      } else if (it.type === 1) {
        const { a, b, o } = it;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
        ctx.strokeStyle = ink(o.c ?? 'w', (o.a ?? 1) * (o.fog === false ? 1 : 0.55 + 0.45 * fog));
        ctx.lineWidth = o.w === 2 ? lw : lwO;
        ctx.setLineDash(o.dash ?? []);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (it.type === 2) {
        const { q, o, edge } = it;
        ctx.beginPath();
        q.forEach((v, n) => (n ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])));
        ctx.closePath();
        ctx.fillStyle = rgba(mix(B, o.c === 'c' ? C : WHITE, o.wash ?? 0.08), o.alpha ?? 0.9);
        ctx.fill();
        ctx.strokeStyle = ink(o.c ?? 'w', (o.a ?? 0.8) * fog);
        ctx.lineWidth = lw;
        ctx.stroke();
        ctx.lineWidth = lwO;
        ctx.strokeStyle = ink(o.c ?? 'w', fog);
        ctx.beginPath();
        for (let e = 0; e < 4; e++) if (edge[e]) { ctx.moveTo(q[e][0], q[e][1]); ctx.lineTo(q[(e + 1) % 4][0], q[(e + 1) % 4][1]); }
        ctx.stroke();
      } else if (it.type === 3) {
        const { a, b, o } = it;
        const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        const ux = dx / L, uy = dy / L, h = small ? 6 : 9;
        ctx.beginPath();
        ctx.moveTo(b[0] - ux * h - uy * h * 0.6, b[1] - uy * h + ux * h * 0.6);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(b[0] - ux * h + uy * h * 0.6, b[1] - uy * h - ux * h * 0.6);
        ctx.strokeStyle = ink(o.c ?? 'w', o.a ?? 1);
        ctx.lineWidth = lwO;
        ctx.stroke();
      } else {
        const { a, o } = it;
        const r = (o.r ?? 5) * (small ? 0.8 : 1);
        ctx.beginPath(); ctx.arc(a[0], a[1], r + 2.5, 0, 7); ctx.fillStyle = rgba(B, 0.9); ctx.fill();
        ctx.beginPath(); ctx.arc(a[0], a[1], r, 0, 7); ctx.fillStyle = ink(o.c ?? 'w', o.a ?? 1); ctx.fill();
      }
    }
    for (const { a, str, o } of api.labels) {
      const size = small ? 11 : 13.5;
      ctx.font = `400 ${size}px ${FONTS.mono}`;
      ctx.textAlign = o.align ?? 'left';
      ctx.textBaseline = 'middle';
      const x = a[0] + (o.dx ?? 10), y = a[1] + (o.dy ?? 0);
      ctx.lineWidth = 4; ctx.strokeStyle = rgba(B, 0.85); ctx.strokeText(str, x, y);
      ctx.fillStyle = ink(o.c ?? 'w', o.a ?? 1);
      ctx.fillText(str, x, y);
    }
  }

  function drawFlat(sc, t) {
    const [bw, bh] = sc.box ?? [180, 110];
    const pad = small ? 4 : 12;
    s = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
    const ox = (W - bw * s) / 2, oy = (H - bh * s) / 2;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    sc.draw(g, t);
  }

  function render() {
    if (!W || !st.scene) return;
    const sc = st.scene, t = st.t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    if (sc.mesh) drawMesh(sc, t);
    else drawFlat(sc, t);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = grit;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    // the board is wiped left to right as the scene ends
    const wipe = reduced ? 0 : clamp((t - (sc.dur - 0.7)) / 0.7, 0, 1);
    if (wipe > 0) {
      const w = canvas.width, x = (wipe * 1.4 - 0.4) * w;
      const gr = ctx.createLinearGradient(x, 0, x + 0.4 * w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, canvas.height);
    }
    ctx.globalCompositeOperation = 'source-over';
    st.onFrame?.(t);
  }

  /* ---------- one loop ---------- */
  let raf = 0, lastTs = 0;
  const turning = () => st.dragging || Math.abs(st.vel) > 1e-4;
  const needsFrames = () => st.visible && !st.suspended && !document.hidden && (turning() || !st.paused);
  // a little under the frame interval, so a display's every other (or fourth) refresh qualifies
  const MIN_FRAME_MS = 1000 / FPS - 4;
  function frame(ts) {
    raf = 0;
    if (lastTs && !turning() && ts - lastTs < MIN_FRAME_MS) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    if (!st.paused) st.t += dt;
    if (!st.dragging && Math.abs(st.vel) > 1e-4) {
      st.dragYaw += st.vel * dt * 60;
      st.vel *= Math.pow(0.9, dt * 60);
    }
    render();
    if (needsFrames()) raf = requestAnimationFrame(frame);
    else lastTs = 0;
  }
  function kick() {
    if (!raf && needsFrames()) raf = requestAnimationFrame(frame);
  }

  /* ---------- drag to turn a mesh scene ---------- */
  let ptrX = 0, ptrY = 0, pid = null, lastDx = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (pid !== null || !st.scene?.mesh) return;
    pid = e.pointerId;
    ptrX = e.clientX; ptrY = e.clientY;
    st.dragging = true; st.vel = 0;
    canvas.setPointerCapture(pid);
    canvas.classList.add('is-dragging');
    kick();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - ptrX, dy = e.clientY - ptrY;
    ptrX = e.clientX; ptrY = e.clientY;
    st.dragYaw += dx * 0.008;
    st.dragPitch = clamp(st.dragPitch + dy * 0.006, -1, 1);
    lastDx = dx * 0.008;
  });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    st.dragging = false;
    st.vel = reduced ? 0 : lastDx;
    lastDx = 0;
    canvas.classList.remove('is-dragging');
    kick();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('keydown', (e) => {
    if (!st.scene?.mesh) return;
    const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key];
    if (!d) return;
    e.preventDefault();
    st.dragYaw += d[0];
    st.dragPitch = clamp(st.dragPitch + d[1], -1, 1);
    if (!raf) render();
  });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([en]) => { st.visible = en.isIntersecting; kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { lastTs = 0; kick(); });
  // back from the back/forward cache after a class was opened
  addEventListener('pageshow', (e) => { if (e.persisted) board.suspend(false); });
  addEventListener('pagehide', () => board.suspend(true));
  document.fonts?.ready.then(() => { if (!raf) render(); });

  const board = {
    /** put a scene on the board; a paused or reduced board shows its finished frame */
    show(scene, rgb, { at } = {}) {
      st.scene = scene;
      st.C = rgb;
      washes.length = 0;
      rules.clear();
      st.t = at ?? (st.paused ? scene.still ?? scene.dur * 0.8 : 0);
      st.dragYaw = 0; st.dragPitch = 0; st.vel = 0;
      canvas.classList.toggle('is-turnable', !!scene.mesh);
      if (!raf) render();
      kick();
    },
    set onFrame(f) { st.onFrame = f; },
    setPaused(p) { st.paused = p; lastTs = 0; kick(); if (p && !raf) render(); },
    /** stop the clock while the page is on its way to another one (its frame stays up); false starts it again */
    suspend(on) {
      if (st.suspended === on) return;
      st.suspended = on;
      lastTs = 0;
      if (on) { cancelAnimationFrame(raf); raf = 0; } else kick();
    },
    get paused() { return st.paused; },
    get suspended() { return st.suspended; },
    get t() { return st.t; },
  };
  return board;
}
