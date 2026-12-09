/**
 * Graphs, state machines and tapes (discrete math lectures). SVG mobs on the back layer, drawn around their own origin
 * and placed at x, y. Every animation runs on the stage clock (pause, speed, instant seeking, kill). Full reference:
 * lectern/docs/viz-graph.md.
 *
 *   s.graph({ x, y, nodes: { id: [x, y] } | [[id, x, y]], labels: { id: tex }, edges: [[a, b, label?, opts?]],
 *             directed = false, nodeR = 28, size = 32, edgeSize = 30, start, accept: [ids], visible })
 *     → Graph: build({ gap }), addNode(id, [x, y], opts), removeNode(id), addEdge(a, b, opts), removeEdge(a, b),
 *       highlightNodes(ids, color), highlightEdges(pairs, color), fadeEdges(pairs, opacity), clear(),
 *       relabel(id, tex), edgeLabel(a, b, tex), note(id, tex, opts) → Part, moveNodes({ id: [x, y] }),
 *       travel(a, b, opts), walk(ids, opts), setAccept(id, on), has(a, b), pos(id), nodeBox(id), edgeBox(a, b)
 *   s.tape({ x, y, cells: ['1', '0', …], cell = 64, size = 36, head, state, ends = true, visible })
 *     → Tape: write(i, sym, { color }), moveHead(i), setState(tex), highlight(i, color), dim(upTo), clear(),
 *       cellBox(i)
 */
import { svg } from '../core/dom.js';
import { ease, lerp } from '../core/tween.js';
import { extend } from '../core/stage.js';
import { Mob } from '../core/mobject.js';
import { tween, appear, vanish, paint, tone, Part } from './logic.js';
import { svgText, setLabel, textW, drawStroke, lengthOf } from './sets.js';

const HEAD = 'M0 0 L-16 -7.5 L-16 7.5 Z';
const pt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const unit = (x, y) => {
  const L = Math.hypot(x, y) || 1;
  return [x / L, y / L];
};
const deg = (v) => (Math.atan2(v[1], v[0]) * 180) / Math.PI;
const LOOP_DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Edge spec → { a, b, label, opts }. Accepts [a, b], [a, b, label], [a, b, label, opts], [a, b, opts], { from, to, … }. */
function edgeSpec(e) {
  if (!Array.isArray(e)) return { a: e.from, b: e.to, label: e.label, opts: e };
  const [a, b, third, fourth] = e;
  if (third && typeof third === 'object') return { a, b, label: third.label, opts: third };
  return { a, b, label: third, opts: fourth ?? {} };
}

export class Graph extends Mob {
  constructor(stage, { nodes = {}, labels = {}, edges = [], directed = false, nodeR = 28, size = 32, edgeSize = 30, start = null, startFrom = 'left', accept = [], ...opts } = {}) {
    super(stage, svg('g', { class: 'lx-graph' }), { layer: 'back', ...opts });
    this.directed = directed;
    this.nodeR = nodeR;
    this.size = size;
    this.edgeSize = edgeSize;
    this.edgeLayer = svg('g');
    this.labelLayer = svg('g');
    this.nodeLayer = svg('g');
    this.noteLayer = svg('g');
    this.tokenLayer = svg('g');
    this.node.append(this.edgeLayer, this.nodeLayer, this.labelLayer, this.noteLayer, this.tokenLayer);
    this.vertices = new Map();
    this.edges = [];
    this.notes = [];
    this.token = null;
    const list = Array.isArray(nodes) ? nodes.map(([id, x, y]) => [id, [x, y]]) : Object.entries(nodes);
    for (const [id, p] of list) this.makeNode(id, p, labels[id] ?? id);
    for (const e of edges) this.makeEdge(edgeSpec(e));
    this.startEdge = null;
    if (start !== null && start !== undefined) this.makeStart(start, startFrom);
    for (const id of accept) this.makeRing(this.v(id)).style.opacity = '1';
  }

  v(id) {
    const v = this.vertices.get(String(id));
    if (!v) throw new Error(`graph: no node ${id}`);
    return v;
  }

  makeNode(id, p, label) {
    const R = this.nodeR;
    const circle = svg('circle', { r: R, class: 'lx-graph-circle' });
    const text = svgText(label, { size: this.size });
    const inner = svg('g', { class: 'lx-graph-node' }, circle, text);
    const outer = svg('g', { transform: `translate(${pt(p)})` }, inner);
    this.nodeLayer.append(outer);
    const v = { id: String(id), p: [...p], outer, inner, circle, text, ring: null };
    this.vertices.set(v.id, v);
    return v;
  }

  makeRing(v) {
    if (!v.ring) {
      v.ring = svg('circle', { r: this.nodeR - 6, class: 'lx-graph-ring' });
      v.ring.style.opacity = '0';
      v.inner.insertBefore(v.ring, v.text);
    }
    return v.ring;
  }

  makeStart(id, from) {
    const v = this.v(id);
    const u = LOOP_DIRS[from] ?? LOOP_DIRS.left;
    const R = this.nodeR;
    const shaft = svg('path', { class: 'lx-graph-shaft' });
    const head = svg('path', { d: HEAD, class: 'lx-graph-head' });
    const g = svg('g', { class: 'lx-graph-edge' }, shaft, svg('g', {}, head));
    this.edgeLayer.append(g);
    this.startEdge = { v, u, g, shaft, headG: head.parentNode };
    this.renderStart();
  }

  renderStart() {
    const st = this.startEdge;
    if (!st) return;
    const R = this.nodeR;
    const [x, y] = st.v.p;
    const [ux, uy] = st.u;
    const tip = [x + ux * (R + 1), y + uy * (R + 1)];
    st.shaft.setAttribute('d', `M${pt([x + ux * (R + 62), y + uy * (R + 62)])} L${pt([tip[0] + ux * 8, tip[1] + uy * 8])}`);
    st.headG.setAttribute('transform', `translate(${pt(tip)}) rotate(${deg([-ux, -uy]).toFixed(1)})`);
  }

  /** Does an edge a→b exist (either way for undirected edges)? */
  match(e, a, b) {
    a = String(a);
    b = String(b);
    return (e.a === a && e.b === b) || (!e.directed && e.a === b && e.b === a);
  }

  find(a, b) {
    return this.edges.find((e) => this.match(e, a, b));
  }

  has(a, b) {
    return !!this.find(a, b);
  }

  geom(e) {
    const R = this.nodeR;
    const p1 = this.v(e.a).p;
    const p2 = this.v(e.b).p;
    if (e.a === e.b) {
      const [ux, uy] = LOOP_DIRS[e.opts.loop] ?? (Array.isArray(e.opts.loop) ? unit(...e.opts.loop) : LOOP_DIRS.up);
      const rot = (a, k) => [p1[0] + (ux * Math.cos(a) - uy * Math.sin(a)) * k, p1[1] + (ux * Math.sin(a) + uy * Math.cos(a)) * k];
      const s = rot(-0.55, R);
      const tip = rot(0.55, R + 1);
      const c1 = rot(-0.8, R * 3.2);
      const c2 = rot(0.8, R * 3.2);
      const dir = unit(tip[0] - c2[0], tip[1] - c2[1]);
      const end = e.directed ? [tip[0] - dir[0] * 8, tip[1] - dir[1] * 8] : tip;
      const reach = R * 2.45 + this.edgeSize * 0.62 + Math.abs(ux) * (textW(e.label ?? '', this.edgeSize) / 2);
      return { d: `M${pt(s)} C${pt(c1)} ${pt(c2)} ${pt(end)}`, tip, dir, len: R * 6, label: [p1[0] + ux * reach, p1[1] + uy * reach] };
    }
    const dx = p2[0] - p1[0];
    const dy = p2[1] - p1[1];
    const L = Math.hypot(dx, dy) || 1;
    const n = [dy / L, -dx / L]; // left of a→b on screen
    let bow = e.opts.bend ?? 0;
    if (e.opts.bend === undefined && e.directed && this.edges.some((f) => f !== e && f.directed && f.a === e.b && f.b === e.a)) bow = 26;
    const c = [(p1[0] + p2[0]) / 2 + n[0] * bow, (p1[1] + p2[1]) / 2 + n[1] * bow];
    const u1 = unit(c[0] - p1[0], c[1] - p1[1]);
    const u2 = unit(c[0] - p2[0], c[1] - p2[1]);
    const s = [p1[0] + u1[0] * R, p1[1] + u1[1] * R];
    const tip = [p2[0] + u2[0] * (R + 1), p2[1] + u2[1] * (R + 1)];
    const dir = unit(tip[0] - c[0], tip[1] - c[1]);
    const end = e.directed ? [tip[0] - dir[0] * 8, tip[1] - dir[1] * 8] : tip;
    const len = (Math.hypot(end[0] - s[0], end[1] - s[1]) + Math.hypot(c[0] - s[0], c[1] - s[1]) + Math.hypot(end[0] - c[0], end[1] - c[1])) / 2;
    const mid = [0.25 * s[0] + 0.5 * c[0] + 0.25 * end[0], 0.25 * s[1] + 0.5 * c[1] + 0.25 * end[1]];
    const on = e.opts.labelAt ? e.opts.labelAt === 'on' : !e.directed;
    let label = mid;
    if (!on) {
      // beside the curve, on its outer side (straight edges: the side facing up, or left for vertical ones)
      let side = bow ? Math.sign(bow) : n[1] < -1e-6 || (Math.abs(n[1]) <= 1e-6 && n[0] < 0) ? 1 : -1;
      if (e.opts.labelSide) side *= e.opts.labelSide;
      const w = textW(e.label ?? '', this.edgeSize);
      const off = this.edgeSize * 0.62 + Math.abs(n[0]) * (w / 2);
      label = [mid[0] + n[0] * side * off, mid[1] + n[1] * side * off];
    }
    return { d: `M${pt(s)} Q${pt(c)} ${pt(end)}`, tip, dir, len, label };
  }

  renderEdge(e) {
    const g = this.geom(e);
    e.shaft.setAttribute('d', g.d);
    e.len = g.len;
    e.headG?.setAttribute('transform', `translate(${pt(g.tip)}) rotate(${deg(g.dir).toFixed(1)})`);
    if (e.text) {
      e.text.setAttribute('x', g.label[0].toFixed(1));
      e.text.setAttribute('y', g.label[1].toFixed(1));
    }
    e.labelPos = g.label;
  }

  makeEdge({ a, b, label, opts = {} }) {
    a = String(a);
    b = String(b);
    this.v(a);
    this.v(b);
    const directed = opts.directed ?? this.directed;
    const shaft = svg('path', { class: 'lx-graph-shaft' });
    const headG = directed ? svg('g', {}, svg('path', { d: HEAD, class: 'lx-graph-head' })) : null;
    const g = svg('g', { class: 'lx-graph-edge' }, shaft, headG);
    const e = { a, b, directed, label: label === undefined || label === null ? null : String(label), opts, g, shaft, headG, text: null, len: 0 };
    if (e.label !== null) {
      e.text = svgText(e.label, { size: this.edgeSize, cls: 'lx-graph-elabel' });
      this.labelLayer.append(e.text);
    }
    this.edges.push(e);
    this.edgeLayer.append(g);
    this.renderAll();
    return e;
  }

  renderAll() {
    for (const v of this.vertices.values()) v.outer.setAttribute('transform', `translate(${pt(v.p)})`);
    for (const e of this.edges) this.renderEdge(e);
    this.renderStart();
    for (const nt of this.notes) this.placeNote(nt);
  }

  /** Hides everything, then nodes pop in one by one and edges draw (with their labels). */
  build({ gap = 110, edgeGap = 90 } = {}) {
    const clock = this.clock;
    this.set({ opacity: 1 });
    const vs = [...this.vertices.values()];
    vs.forEach((v) => (v.outer.style.opacity = '0'));
    this.edges.forEach((e) => {
      e.g.style.opacity = '0';
      if (e.text) e.text.style.opacity = '0';
    });
    if (this.startEdge) this.startEdge.g.style.opacity = '0';
    const t0 = vs.length * gap;
    const anims = vs.map((v, k) => appear(clock, v.outer, { delay: k * gap, dy: 0, scale: 0.6 }));
    this.edges.forEach((e, k) => {
      const delay = t0 + k * edgeGap;
      anims.push(clock.wait(delay).then(() => {
        if (clock.dead) return;
        e.g.style.opacity = '1';
        return drawStroke(clock, e.shaft, lengthOf(e.shaft, e.len) + 2, { duration: 500, head: e.headG });
      }));
      if (e.text) anims.push(appear(clock, e.text, { delay: delay + 350, dy: 0 }));
    });
    if (this.startEdge) anims.push(appear(clock, this.startEdge.g, { delay: t0, dy: 0 }));
    return Promise.all(anims);
  }

  addNode(id, p, { label, color, accept = false } = {}) {
    const v = this.makeNode(id, p, label ?? id);
    if (accept) this.makeRing(v).style.opacity = '1';
    if (color) {
      const { fg, bg } = tone(color);
      v.circle.style.fill = bg;
      v.circle.style.stroke = fg;
    }
    v.outer.style.opacity = '0';
    return appear(this.clock, v.outer, { dy: 0, scale: 0.6 });
  }

  removeNode(id) {
    const v = this.v(id);
    const gone = this.edges.filter((e) => e.a === v.id || e.b === v.id);
    this.edges = this.edges.filter((e) => !gone.includes(e));
    this.vertices.delete(v.id);
    const notes = this.notes.filter((nt) => nt.v === v);
    this.notes = this.notes.filter((nt) => nt.v !== v);
    return vanish(this.clock, [v.outer, ...gone.flatMap((e) => [e.g, e.text]), ...notes.map((nt) => nt.node)].filter(Boolean), { remove: true });
  }

  addEdge(a, b, opts = {}) {
    const clock = this.clock;
    if (clock.dead) return Promise.resolve();
    const e = this.makeEdge({ a, b, label: opts.label, opts });
    if (opts.color) e.g.style.color = tone(opts.color).fg;
    if (e.text) e.text.style.opacity = '0';
    return Promise.all([
      drawStroke(clock, e.shaft, lengthOf(e.shaft, e.len) + 2, { duration: opts.duration ?? 650, head: e.headG }),
      e.text ? appear(clock, e.text, { delay: 400, dy: 0 }) : null,
    ]);
  }

  removeEdge(a, b) {
    const e = this.find(a, b);
    if (!e) return Promise.resolve();
    this.edges.splice(this.edges.indexOf(e), 1);
    this.renderAll();
    return vanish(this.clock, [e.g, e.text].filter(Boolean), { remove: true });
  }

  pick(pairs) {
    if (typeof pairs === 'function') return this.edges.filter((e) => pairs(e.a, e.b, e));
    return this.edges.filter((e) => pairs.some(([a, b]) => this.match(e, a, b)));
  }

  highlightNodes(ids, color = 'yellow') {
    const { fg, bg } = tone(color);
    return paint(this.clock, [ids].flat().map((id) => this.v(id).circle), { fill: bg, stroke: fg });
  }

  /** pairs: [[a, b], …] or (a, b, edge) => bool. */
  highlightEdges(pairs, color = 'blue') {
    const list = this.pick(pairs);
    const clock = this.clock;
    return Promise.all([
      paint(clock, list.map((e) => e.g), { color: tone(color).fg, opacity: 1 }),
      paint(clock, list.map((e) => e.shaft), { 'stroke-width': 5.5 }),
    ]);
  }

  /** Mutes edges (opacity 0.2 by default): the ones a walk, tree or cut leaves out. */
  fadeEdges(pairs, opacity = 0.2) {
    return paint(this.clock, this.pick(pairs).flatMap((e) => [e.g, e.text].filter(Boolean)), { opacity });
  }

  /** Back to plain: node and edge colors, widths, opacity; the token goes. */
  clear() {
    const clock = this.clock;
    const anims = [
      paint(clock, [...this.vertices.values()].map((v) => v.circle), { fill: null, stroke: null }),
      paint(clock, this.edges.flatMap((e) => [e.g, e.text].filter(Boolean)), { color: null, opacity: null }),
      paint(clock, this.edges.map((e) => e.shaft), { 'stroke-width': null }),
    ];
    if (this.token) {
      anims.push(vanish(clock, this.token.node, { remove: true }));
      this.token = null;
    }
    return Promise.all(anims);
  }

  swapText(node, tex, size) {
    return tween(
      this.clock,
      (t) => {
        if (t < 0.5) node.style.opacity = String(1 - 2 * t);
        else {
          if (node.dataset.swapped !== tex) {
            setLabel(node, tex, size);
            node.dataset.swapped = tex;
          }
          node.style.opacity = String(2 * t - 1);
        }
      },
      { duration: 500, ease: ease.linear },
    );
  }

  relabel(id, tex) {
    return this.swapText(this.v(id).text, String(tex), this.size);
  }

  edgeLabel(a, b, tex) {
    const e = this.find(a, b);
    if (!e) return Promise.resolve();
    if (!e.text) {
      e.label = String(tex);
      e.text = svgText(e.label, { size: this.edgeSize, cls: 'lx-graph-elabel' });
      this.labelLayer.append(e.text);
      this.renderEdge(e);
      e.text.style.opacity = '0';
      return appear(this.clock, e.text, { dy: 0 });
    }
    e.label = String(tex);
    this.renderEdge(e);
    return this.swapText(e.text, e.label, this.edgeSize);
  }

  placeNote(nt) {
    const [ux, uy] = unit(...nt.dir);
    const w = textW(nt.tex, nt.size);
    const r = this.nodeR + 8 + nt.size * 0.45;
    const x = nt.v.p[0] + ux * (r + (w / 2) * Math.abs(ux));
    const y = nt.v.p[1] + uy * r;
    nt.node.setAttribute('x', x.toFixed(1));
    nt.node.setAttribute('y', y.toFixed(1));
  }

  /** A small label beside a node (a degree, a distance, a color number). dir: [dx, dy] from the node (default up-right). */
  note(id, tex, { color, dir = [1, -1], size = 30 } = {}) {
    const nt = { v: this.v(id), tex: String(tex), dir, size, node: svgText(String(tex), { size, cls: 'lx-graph-note' }) };
    if (color) nt.node.style.color = tone(color).fg;
    this.notes.push(nt);
    this.noteLayer.append(nt.node);
    this.placeNote(nt);
    nt.node.style.opacity = '0';
    return new Part(nt.node, appear(this.clock, nt.node, { dy: 0, scale: 0.8 }), this);
  }

  /** Removes every note (or the notes of one node). */
  clearNotes(id) {
    const gone = this.notes.filter((nt) => id === undefined || nt.v.id === String(id));
    this.notes = this.notes.filter((nt) => !gone.includes(nt));
    return vanish(this.clock, gone.map((nt) => nt.node), { remove: true });
  }

  /** Slides nodes to new positions; edges, labels and notes follow. map: { id: [x, y] }. */
  moveNodes(map, { duration = 1000 } = {}) {
    const targets = Object.entries(map).map(([id, p]) => [this.v(id), p]);
    let from = null;
    return tween(
      this.clock,
      (t) => {
        from ??= targets.map(([v]) => [...v.p]);
        targets.forEach(([v, p], k) => (v.p = [lerp(from[k][0], p[0], t), lerp(from[k][1], p[1], t)]));
        this.renderAll();
      },
      { duration, ease: ease.inOut, start: () => (from = targets.map(([v]) => [...v.p])) },
    );
  }

  /** A token runs along the edge a→b (an undirected edge either way); the edge and b light up in `color`. */
  travel(a, b, { color = 'yellow', duration = 750, mark = true } = {}) {
    const clock = this.clock;
    const e = this.find(a, b);
    if (!e) throw new Error(`graph: no edge ${a}–${b}`);
    const backwards = e.a !== String(a);
    if (!this.token) {
      const node = svg('circle', { r: 10, class: 'lx-graph-token' });
      this.tokenLayer.append(node);
      this.token = { node };
    }
    const tok = this.token.node;
    tok.style.color = tone(color).fg;
    tok.style.opacity = '1';
    let len = 0;
    const anims = [
      tween(
        clock,
        (t) => {
          len ||= lengthOf(e.shaft, e.len);
          const s = backwards ? 1 - t : t;
          let p;
          try {
            p = e.shaft.getPointAtLength(s * len);
          } catch {
            p = null;
          }
          if (p) {
            tok.setAttribute('cx', p.x.toFixed(1));
            tok.setAttribute('cy', p.y.toFixed(1));
          }
        },
        { duration, ease: ease.inOut },
      ),
    ];
    if (mark) {
      anims.push(this.highlightEdges([[e.a, e.b]], color));
      anims.push(clock.wait(duration * 0.7).then(() => !clock.dead && this.highlightNodes(String(b), color)));
    }
    return Promise.all(anims);
  }

  /** Travels the walk ids[0] → ids[1] → …, lighting ids[0] first. */
  async walk(ids, { color = 'yellow', gap = 150, duration } = {}) {
    const clock = this.clock;
    await this.highlightNodes(String(ids[0]), color);
    for (let k = 1; k < ids.length; k++) {
      if (clock.dead) return;
      await this.travel(ids[k - 1], ids[k], { color, duration });
      if (gap) await clock.wait(gap);
    }
  }

  setAccept(id, on = true) {
    const ring = this.makeRing(this.v(id));
    return tween(this.clock, (t) => (ring.style.opacity = String(on ? t : 1 - t)), { duration: 450 });
  }

  /** Stage position of a node's center. */
  pos(id) {
    const { x, y, scale } = this.state;
    const p = this.v(id).p;
    return { x: x + p[0] * scale, y: y + p[1] * scale };
  }

  nodeBox(id) {
    const c = this.pos(id);
    const r = this.nodeR * this.state.scale;
    return { x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r, cx: c.x, cy: c.y };
  }

  /** Box around an edge's label spot (or its midpoint). */
  edgeBox(a, b) {
    const e = this.find(a, b);
    const { x, y, scale } = this.state;
    const [lx, ly] = e.labelPos;
    const w = Math.max(30, textW(e.label ?? '', this.edgeSize)) * scale;
    const h = this.edgeSize * 1.1 * scale;
    const cx = x + lx * scale;
    const cy = y + ly * scale;
    return { x: cx - w / 2, y: cy - h / 2, w, h, cx, cy };
  }
}

export class Tape extends Mob {
  constructor(stage, { cells = [], cell = 64, size = 36, head = null, state = null, ends = true, ...opts } = {}) {
    super(stage, svg('g', { class: 'lx-tape' }), { layer: 'back', ...opts });
    this.cell = cell;
    this.size = size;
    const n = cells.length;
    this.x0 = (-n * cell) / 2;
    this.cells = cells.map((sym, i) => {
      const rect = svg('rect', { x: this.x0 + i * cell, y: -cell / 2, width: cell, height: cell, class: 'lx-tape-cell' });
      const text = svgText(String(sym ?? ''), { x: this.x0 + (i + 0.5) * cell, y: 2, size });
      const g = svg('g', {}, rect, text);
      this.node.append(g);
      return { rect, text, g, sym: String(sym ?? '') };
    });
    if (ends) {
      this.node.append(svgText('⋯', { x: this.x0 - 30, y: 0, size, cls: 'lx-tape-dots' }));
      this.node.append(svgText('⋯', { x: -this.x0 + 30, y: 0, size, cls: 'lx-tape-dots' }));
    }
    this.headG = svg('g', { class: 'lx-tape-head' }, svg('path', { d: `M0 ${cell / 2 + 6} l-13 22 h26 Z` }));
    this.stateText = svgText(state ?? '', { x: 0, y: cell / 2 + 54, size: Math.max(30, size - 4) });
    this.headG.append(this.stateText);
    this.node.append(this.headG);
    this.headAt = head;
    this.headG.style.opacity = head === null || head === undefined ? '0' : '1';
    if (head !== null && head !== undefined) this.headG.setAttribute('transform', `translate(${this.cx(head).toFixed(1)} 0)`);
  }

  cx(i) {
    return this.x0 + (i + 0.5) * this.cell;
  }

  /** Writes sym into cell i (crossfade), optionally tinting the cell. */
  write(i, sym, { color } = {}) {
    const c = this.cells[i];
    const next = String(sym ?? '');
    c.sym = next;
    const anims = [
      tween(
        this.clock,
        (t) => {
          if (t < 0.5) c.text.style.opacity = String(1 - 2 * t);
          else {
            if (c.text.dataset.sym !== next) {
              setLabel(c.text, next, this.size);
              c.text.dataset.sym = next;
            }
            c.text.style.opacity = String(2 * t - 1);
          }
        },
        { duration: 450, ease: ease.linear },
      ),
    ];
    if (color) anims.push(this.highlight(i, color));
    return Promise.all(anims);
  }

  moveHead(i, { duration = 500 } = {}) {
    const node = this.headG;
    if (this.headAt === null || this.headAt === undefined) {
      this.headAt = i;
      node.setAttribute('transform', `translate(${this.cx(i).toFixed(1)} 0)`);
      return appear(this.clock, node, { dy: 0 });
    }
    let from = null;
    const to = this.cx(i);
    this.headAt = i;
    return tween(
      this.clock,
      (t) => {
        from ??= Number(/translate\(([-\d.]+)/.exec(node.getAttribute('transform') ?? '')?.[1] ?? to);
        node.setAttribute('transform', `translate(${lerp(from, to, t).toFixed(1)} 0)`);
      },
      { duration, ease: ease.inOut, start: () => (from = Number(/translate\(([-\d.]+)/.exec(node.getAttribute('transform') ?? '')?.[1] ?? to)) },
    );
  }

  setState(tex) {
    const node = this.stateText;
    const next = String(tex);
    return tween(
      this.clock,
      (t) => {
        if (t < 0.5) node.style.opacity = String(1 - 2 * t);
        else {
          if (node.dataset.state !== next) {
            setLabel(node, next, Math.max(30, this.size - 4));
            node.dataset.state = next;
          }
          node.style.opacity = String(2 * t - 1);
        }
      },
      { duration: 400, ease: ease.linear },
    );
  }

  highlight(i, color = 'yellow') {
    const { fg, bg } = tone(color);
    return paint(this.clock, [i].flat().map((k) => this.cells[k].rect), { fill: bg, stroke: fg });
  }

  /** Mutes the symbols of cells 0..upTo-1 (input already read). */
  dim(upTo) {
    return paint(this.clock, this.cells.slice(0, upTo).map((c) => c.text), { opacity: 0.35 });
  }

  clear() {
    return Promise.all([
      paint(this.clock, this.cells.map((c) => c.rect), { fill: null, stroke: null }),
      paint(this.clock, this.cells.map((c) => c.text), { opacity: null }),
    ]);
  }

  cellBox(i) {
    const { x, y, scale } = this.state;
    const cx = x + this.cx(i) * scale;
    const h = this.cell * scale;
    return { x: cx - h / 2, y: y - h / 2, w: h, h, cx, cy: y };
  }
}

extend({
  graph(opts) {
    return new Graph(this, opts);
  },
  tape(opts) {
    return new Tape(this, opts);
  },
});
