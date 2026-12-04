import { prog, lerp, clamp, easeInOut } from '../board.js';
import { mark, line, link, circ, box, arrow, hex, path, d } from '../kit.js';

/* ---------- 1. fork and exec growing the process tree ---------- */
let nextPid = 1076;
const pid = () => ++nextPid;
const FORKS = [{ pid: pid(), exec: 'ls' }, { pid: pid(), exec: 'wc' }];
const TREE = [
  { name: 'systemd', pid: 1, x: 90, y: 14 },
  { name: 'sshd', pid: 604, x: 50, y: 40, up: 0 },
  { name: 'cron', pid: 611, x: 130, y: 40, up: 0 },
  { name: 'bash', pid: 1023, x: 50, y: 66, up: 1 },
];
const forkStep = (t) => clamp(Math.floor((t - 1.8) / 1.5), -1, 3); // 0: fork ls, 1: exec ls, 2: fork wc, 3: exec wc
function procBox(g, n, label, p, hot) {
  const w = g.measure(label, { size: 4.4 }) + 8;
  g.rect(n.x - w / 2, n.y - 6.5, w, 13, { c: hot ? 'c' : 'w', w: hot ? 1 : 2, p, fill: hot ? 0.18 : 0 });
  g.text(label, n.x, n.y + 0.3, { size: 4.4, c: hot ? 'c' : 'w', p });
}
const procTree = {
  id: 'fork',
  name: 'fork() and exec() growing the process tree',
  tex: '\\text{pid} = \\texttt{fork}()',
  src: { lecture: 'processes' },
  dur: 9.8,
  still: 8.4,
  draw(g, t) {
    TREE.forEach((n, i) => {
      const p = prog(t, 0.2 + i * 0.3, 0.7 + i * 0.3);
      if (n.up != null) g.line(TREE[n.up].x, TREE[n.up].y + 6.5, n.x, n.y - 6.5, { c: 'd', w: 2, p });
      procBox(g, n, `${n.name} ${n.pid}`, p, false);
    });
    const k = forkStep(t);
    FORKS.forEach((f, i) => {
      if (k < 2 * i) return;
      const p = prog(t, 1.8 + 2 * i * 1.5, 2.4 + 2 * i * 1.5);
      const n = { x: i ? 80 : 20, y: 92 };
      const execd = k >= 2 * i + 1;
      g.line(50, 72.5, n.x, n.y - 6.5, { c: 'c', w: 2, dash: execd ? null : [2, 3], p });
      procBox(g, n, execd ? `${f.exec} ${f.pid}` : `bash ${f.pid}`, p, execd);
    });
    g.text('ls | wc -l', 130, 66, { size: 4.6, c: 'c', p: prog(t, 1.2, 1.8) });
  },
  mark: mark(
    box(22, 2, 16, 9, ''),
    line([[30, 11], [14, 22]], 't w'), line([[30, 11], [46, 22]], 't w'),
    box(6, 22, 16, 9, 'w'), box(38, 22, 16, 9, 'soft'),
  ),
};

/* ---------- 2. CFS: always run the leftmost task in the red-black tree ---------- */
const WEIGHT = { '-5': 3121, 0: 1024, 5: 335, 10: 110 }; // the kernel's sched_prio_to_weight for these nice values
const TASKS = [
  { id: 'A', nice: 0, v: 8.0 },
  { id: 'B', nice: 5, v: 5.5 },
  { id: 'C', nice: -5, v: 9.2 },
  { id: 'D', nice: 0, v: 6.4 },
  { id: 'E', nice: 10, v: 12.1 },
  { id: 'F', nice: 0, v: 10.6 },
];
const SLICE = 3; // ms of wall time per pick
const CFS = (() => {
  const states = [TASKS.map((x) => ({ ...x }))], picks = [];
  for (let s = 0; s < 6; s++) {
    const cur = states.at(-1).map((x) => ({ ...x }));
    const m = cur.reduce((a, b) => (b.v < a.v ? b : a));
    const before = m.v;
    m.v += (SLICE * 1024) / WEIGHT[m.nice];
    picks.push({ id: m.id, before, after: m.v });
    states.push(cur);
  }
  return { states, picks };
})();
// balanced BST by vruntime; the bottom level is red, the rest black (a valid red-black colouring)
function layout(tasks) {
  const sorted = [...tasks].sort((a, b) => a.v - b.v);
  const out = {};
  let maxD = 0;
  (function build(lo, hi, depth, xl, xr, parent) {
    if (lo > hi) return;
    const mid = (lo + hi) >> 1, x = (xl + xr) / 2;
    out[sorted[mid].id] = { x, y: 16 + depth * 24, depth, parent, v: sorted[mid].v };
    maxD = Math.max(maxD, depth);
    build(lo, mid - 1, depth + 1, xl, x, sorted[mid].id);
    build(mid + 1, hi, depth + 1, x, xr, sorted[mid].id);
  })(0, sorted.length - 1, 0, 14, 166, null);
  // an incomplete bottom level coloured red keeps every root-to-leaf path at the same black height
  const perfect = sorted.length === 2 ** (maxD + 1) - 1;
  for (const k in out) out[k].red = !perfect && out[k].depth === maxD;
  return { pos: out, left: sorted[0].id };
}
const LAYOUTS = CFS.states.map(layout);
const cfsAt = (t) => { const u = Math.max(0, t - 1.6); const k = Math.min(Math.floor(u / 1.4), CFS.picks.length); return { k, s: k < CFS.picks.length ? easeInOut(clamp((u - k * 1.4 - 0.6) / 0.7, 0, 1)) : 0 }; };
const cfs = {
  id: 'cfs',
  name: 'CFS running the leftmost task',
  tex: '\\Delta v = \\Delta t\\cdot \\frac{w_0}{w}',
  src: { lecture: 'fair-scheduling' },
  dur: 11.2,
  still: 3.6,
  draw(g, t) {
    const { k, s } = cfsAt(t);
    const A = LAYOUTS[k], Bn = LAYOUTS[Math.min(k + 1, LAYOUTS.length - 1)];
    const P = (id) => ({ x: lerp(A.pos[id].x, Bn.pos[id].x, s), y: lerp(A.pos[id].y, Bn.pos[id].y, s) });
    const lay = s < 0.5 ? A : Bn;
    const draw = prog(t, 0, 1.2);
    for (const id in lay.pos) {
      const par = lay.pos[id].parent;
      if (par) { const a = P(par), b = P(id); g.line(a.x, a.y, b.x, b.y, { c: 'd', w: 2, p: draw }); }
    }
    const running = k < CFS.picks.length ? CFS.picks[k].id : null;
    for (const id in lay.pos) {
      const q = P(id), red = lay.pos[id].red;
      g.node(q.x, q.y, 7, { c: red ? 'c' : 'w', fill: red ? 0.9 : 0, p: draw });
      g.text(id, q.x, q.y + 0.3, { size: 4.6, c: red ? 'b' : 'w', p: draw, weight: 500 });
      const v = lerp(A.pos[id].v, Bn.pos[id].v, s);
      g.text(v.toFixed(1), q.x, q.y + 12, { size: 4, c: id === running ? 'c' : 'd', p: draw });
    }
    // the cached leftmost pointer
    if (running && s === 0) {
      const q = P(running);
      g.arrow(q.x - 22, q.y - 10, q.x - 9, q.y - 4, { c: 'c', p: prog(t, 1.6 + k * 1.4, 1.9 + k * 1.4) });
    }
    // what ran, slice by slice
    const done = CFS.picks.slice(0, k + (s > 0 ? 1 : 0));
    g.text('ran', 14, 101, { size: 4.2, c: 'd', align: 'left', p: draw });
    done.forEach((pk, i) => { g.rect(32 + i * 15, 95, 13, 12, { c: 'c', w: 2, fill: 0.15 }); g.text(pk.id, 38.5 + i * 15, 101.3, { size: 4.4, c: 'c' }); });
  },
  mark: mark(
    link([30, 8], [17, 19], 4.5), link([30, 8], [43, 19], 4.5), link([17, 19], [10, 30], 4.5),
    circ(30, 8, 4.5, 'w'), circ(17, 19, 4.5, 'w'), circ(43, 19, 4.5, 'w'), circ(10, 30, 4.5, 'dot'),
    arrow(52, 32, 18, 31, '', 3.5),
  ),
};

/* ---------- 3. a four-level page walk on AArch64 (4 KiB pages, 48-bit addresses), as the lecture draws it ---------- */
const VA = 0x7f3a9c4e51a8;
const FIELDS = [39, 30, 21, 12].map((sh) => Math.floor(VA / 2 ** sh) % 512);
const OFF = VA % 4096;
const LEVELS = ['L0', 'L1', 'L2', 'L3'];
const walkAt = (t) => clamp(Math.floor((t - 1.6) / 1.15), -1, 4);
const pageWalk = {
  id: 'page-walk',
  name: 'A virtual address walked through four tables',
  tex: '\\text{PA} = \\text{PFN}\\cdot 2^{12} + \\text{offset}',
  src: { lecture: 'page-tables' },
  dur: 10.4,
  still: 8.6,
  draw(g, t) {
    const x0 = 12, U = 156 / 48; // logical units per bit
    const widths = [9, 9, 9, 9, 12].map((b) => b * U);
    const xs = widths.reduce((a, w, i) => (a.push(i ? a[i - 1] + widths[i - 1] : x0), a), []);
    const top = prog(t, 0, 0.9);
    g.text(`VA ${hex(VA, 12)}`, 90, 8, { size: 4.8, c: 'w', p: top });
    const k = walkAt(t);
    widths.forEach((w, i) => {
      const lit = i === Math.min(k, 4) || (i === 4 && k >= 4);
      g.rect(xs[i], 15, w, 11, { c: lit ? 'c' : 'w', w: lit ? 1 : 2, fill: lit ? 0.2 : 0, p: prog(t, 0.3 + i * 0.12, 0.8 + i * 0.12) });
      g.text(i < 4 ? String(FIELDS[i]) : hex(OFF, 3), xs[i] + w / 2, 20.8, { size: 4.4, c: lit ? 'c' : 'w', p: prog(t, 0.5 + i * 0.12, 0.9 + i * 0.12) });
    });
    // the four tables and the page, each a column under its field
    const ty = 38, th = 54, tw = 20;
    for (let i = 0; i < 5; i++) {
      const cx = xs[i] + widths[i] / 2, p = prog(t, 0.8 + i * 0.12, 1.4 + i * 0.12);
      g.rect(cx - tw / 2, ty, tw, th, { c: i === 4 ? 'c' : 'd', w: 2, p });
      g.text(i < 4 ? LEVELS[i] : 'page', cx, ty + th + 7, { size: 4.2, c: 'd', p, font: 'sans' });
      const frac = i < 4 ? FIELDS[i] / 512 : OFF / 4096;
      const ey = ty + 3 + frac * (th - 6);
      if (k >= i) {
        const q = prog(t, 1.6 + i * 1.15, 2.2 + i * 1.15);
        g.arrow(cx, 26, cx, ey - 1.5, { c: 'c', w: 2, p: q, head: 4 });
        g.rect(cx - tw / 2 + 1.5, ey - 1.6, tw - 3, 3.2, { c: 'c', fill: 0.9, noStroke: true, p: q });
        if (i < 4) {
          const nx = xs[i + 1] + widths[i + 1] / 2 - tw / 2;
          g.arrowPath([[cx + tw / 2 - 1.5, ey], [cx + tw / 2 + 3, ey], [nx - 2, ty + 1]], { c: 'w', w: 2, p: prog(t, 2.0 + i * 1.15, 2.6 + i * 1.15), head: 4 });
        }
      }
    }
    // TTBR0 holds the top table's address
    const cr = prog(t, 1.0, 1.4), pgdL = xs[0] + widths[0] / 2 - tw / 2;
    if (!g.small) g.text('TTBR0', 3, ty + 4, { size: 3.8, c: 'd', align: 'left', p: cr });
    g.arrow(4, ty + 9, pgdL - 1, ty + 9, { c: 'd', w: 2, p: cr, head: 3.5 });
  },
  mark: (() => {
    const parts = [];
    const xs = [4, 18, 32, 46];
    xs.forEach((x, i) => {
      parts.push(box(x, 6, 10, 26, i === 3 ? '' : 't w', 1.5));
      const y = 10 + ((i * 7) % 20);
      parts.push(line([[x + 2, y], [x + 8, y]]));
      if (i < 3) parts.push(path(d([[x + 10, y], [x + 14, 8 + (((i + 1) * 7) % 20)]]), 't'));
    });
    return mark(...parts);
  })(),
};

/* ---------- 4. a pipe: sixteen pipe_buffer slots in a ring ---------- */
const RING = 16, TICK = 0.33, TOTAL = 24;
const PIPE = (() => {
  const s = [{ head: 0, tail: 0 }];
  let head = 0, tail = 0;
  for (let k = 1; k < 40; k++) {
    if (head < TOTAL) head = Math.min(head + 2, TOTAL, tail + RING);
    if (k >= 2 && tail < head) tail++;
    s.push({ head, tail });
    if (head === TOTAL && tail === head) break;
  }
  return s;
})();
const pipeAt = (t) => PIPE[clamp(Math.floor((t - 1.4) / TICK), 0, PIPE.length - 1)];
const pipe = {
  id: 'pipe',
  name: 'A pipe as a ring of buffers',
  tex: '\\text{in use} = \\text{head} - \\text{tail}',
  src: { lecture: 'pipes-fifos' },
  dur: 11.4,
  still: 4.2,
  draw(g, t) {
    const C = [90, 56], r0 = 22, r1 = 36;
    const { head, tail } = pipeAt(t);
    const p = prog(t, 0, 1.2);
    for (let i = 0; i < RING; i++) {
      const a0 = -Math.PI / 2 + (2 * Math.PI * i) / RING + 0.04, a1 = a0 + (2 * Math.PI) / RING - 0.08;
      const pts = [];
      for (let n = 0; n <= 6; n++) { const a = lerp(a0, a1, n / 6); pts.push([C[0] + r1 * Math.cos(a), C[1] + r1 * Math.sin(a)]); }
      for (let n = 6; n >= 0; n--) { const a = lerp(a0, a1, n / 6); pts.push([C[0] + r0 * Math.cos(a), C[1] + r0 * Math.sin(a)]); }
      // slot i holds page j if tail <= j < head and j ≡ i (mod 16)
      const used = Array.from({ length: head - tail }, (_, n) => (tail + n) % RING).includes(i);
      g.path([...pts, pts[0]], { c: used ? 'c' : 'd', w: 2, fill: used ? 0.55 : 0, p });
    }
    const mk = (idx, label, out) => {
      const a = -Math.PI / 2 + (2 * Math.PI * ((idx % RING) + 0.5)) / RING;
      const ra = out ? r1 + 3 : r0 - 3, rb = out ? r1 + 11 : r0 - 11;
      g.arrow(C[0] + rb * Math.cos(a), C[1] + rb * Math.sin(a), C[0] + ra * Math.cos(a), C[1] + ra * Math.sin(a), { c: out ? 'c' : 'w', w: 2, p, head: 4 });
      g.text(label, C[0] + (rb + (out ? 6 : -5)) * Math.cos(a), C[1] + (rb + (out ? 6 : -5)) * Math.sin(a), { size: 4, c: out ? 'c' : 'w', p });
    };
    mk(head, 'head', true);
    mk(tail, 'tail', false);
    // writer and reader
    g.rect(8, 48, 26, 16, { c: 'w', w: 2, p });
    g.text('ls', 21, 56.3, { size: 4.8, p });
    g.rect(146, 48, 26, 16, { c: 'w', w: 2, p });
    g.text('wc -l', 159, 56.3, { size: 4.4, p });
    g.arrow(35, 56, 50, 56, { c: 'c', w: 2, p, head: 4 });
    g.arrow(130, 56, 145, 56, { c: 'w', w: 2, p, head: 4 });
    g.text(`write: ${head}`, 21, 72, { size: 4, c: 'c', p });
    g.text(`read: ${tail}`, 159, 72, { size: 4, c: 'd', p });
  },
  mark: (() => {
    const parts = [];
    for (let i = 0; i < 8; i++) {
      const a0 = -Math.PI / 2 + (2 * Math.PI * i) / 8 + 0.12, a1 = a0 + (2 * Math.PI) / 8 - 0.24;
      parts.push(line([[30 + 12 * Math.cos(a0), 18 + 12 * Math.sin(a0)], [30 + 12 * Math.cos(a1), 18 + 12 * Math.sin(a1)]], i < 3 ? '' : 't w'));
    }
    parts.push(arrow(3, 18, 13, 18, '', 3.4), arrow(47, 18, 57, 18, 'w', 3.4));
    return mark(...parts);
  })(),
};

export default [procTree, cfs, pageWalk, pipe];
