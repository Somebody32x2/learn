/**
 * Ink on paper (src/interlude/paper.js): the stroke model, hit testing, drawing onto a 2D context and the plan for
 * turning pages into images for the tutor. No DOM: tested in tests/ink.test.js.
 *
 * Coordinates are paper units: a page is PAGE_W units wide whatever its size on screen, so ink keeps its place when
 * the card is resized or the paper goes full screen. y grows down; a page is `h` units tall.
 *
 *   stroke { c, w, p, k? }   c: color index (COLORS), w: pen size in units, p: flat [x, y, pressure, …];
 *                            k: 1 = highlighter (constant width w, translucent, drawn under the ink)
 *   page   { h, strokes }
 *
 *   widthAt(w, pressure)               the line width at a point (pressure 0..1)
 *   addPoint(stroke, x, y, pressure)   appends a point (rounded) unless it is too close to the last one → added?
 *   strokeBox(stroke) → [x0, y0, x1, y1]   bounds including the line's half width (cached on the stroke)
 *   hitStroke(stroke, x, y, r)         a circle of radius r at (x, y) touches the line
 *   inkBounds(page) → [x0, y0, x1, y1] | null
 *   unionBox(strokes) → [x0, y0, x1, y1] | null
 *   inLasso(strokes, poly) → strokes   the strokes with at least half their points inside the polygon [[x, y], …]
 *   moved(stroke, { dx, dy, s, ox, oy }) → { p, w }   the stroke's points scaled by s about (ox, oy), then shifted
 *   byLayer(strokes) → strokes          highlighter strokes first (they sit under the ink)
 *   traceStroke(g, stroke, { scale, x, y, color })   draws the stroke on a canvas context, offset by (x, y) units
 *   imagePlan(pages, { maxEdge, maxImages, scale, minScale, margin }) → { scale, tiles: [{ page, x, y, w, h }], dropped }
 *       crops each page with ink to its ink (plus a margin) and cuts tall ones into tiles of at most maxEdge px a
 *       side, preferably at a blank band between lines of writing; lowers the scale (not below minScale) until the
 *       tiles fit in maxImages, then drops the last ones (`dropped`: how many).
 */

export const PAGE_W = 1000;
export const PAGE_H = 720;
export const GROW_H = 480;
export const MAX_H = 6000;
/** Pen sizes in units (fine, normal, bold); highlighter widths. */
export const SIZES = [1.6, 2.6, 4.2];
export const HL_SIZES = [10, 16, 26];
export const HL_ALPHA = 0.32;
/** Ink colors by index: CSS variables for the screen, fixed colors for images sent to the tutor (on white). */
export const COLORS = [
  { name: 'Ink', css: '--lx-ink', print: '#1b1d1f' },
  { name: 'Blue', css: '--lx-blue', print: '#1f5f9a' },
  { name: 'Red', css: '--lx-red', print: '#b33a36' },
  { name: 'Green', css: '--lx-green', print: '#2f6f35' },
  { name: 'Yellow', css: '--lx-yellow', print: '#d9a400' },
];

const MIN_STEP = 0.6;
const round1 = (v) => Math.round(v * 10) / 10;
const round2 = (v) => Math.round(v * 100) / 100;

export const widthAt = (w, pressure) => w * (0.4 + 0.9 * Math.min(1, Math.max(0, pressure)));
/** Half the widest the line gets. */
const halfWidth = (stroke) => (stroke.k === 1 ? stroke.w : widthAt(stroke.w, 1)) / 2;

export function addPoint(stroke, x, y, pressure) {
  const p = stroke.p;
  const n = p.length;
  if (n >= 3) {
    const dx = x - p[n - 3];
    const dy = y - p[n - 2];
    if (dx * dx + dy * dy < MIN_STEP * MIN_STEP) {
      // the pen pressing harder in place still counts
      if (pressure > p[n - 1]) p[n - 1] = round2(pressure);
      return false;
    }
  }
  p.push(round1(x), round1(y), round2(pressure));
  stroke.box = null;
  return true;
}

export function strokeBox(stroke) {
  if (stroke.box) return stroke.box;
  const p = stroke.p;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    if (p[i] < x0) x0 = p[i];
    if (p[i] > x1) x1 = p[i];
    if (p[i + 1] < y0) y0 = p[i + 1];
    if (p[i + 1] > y1) y1 = p[i + 1];
  }
  const r = halfWidth(stroke);
  const box = [x0 - r, y0 - r, x1 + r, y1 + r];
  Object.defineProperty(stroke, 'box', { value: box, writable: true, enumerable: false, configurable: true });
  return box;
}

/** Squared distance from (x, y) to the segment a-b. */
function segDist2(x, y, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  let t = len ? ((x - ax) * dx + (y - ay) * dy) / len : 0;
  t = Math.max(0, Math.min(1, t));
  const ex = ax + t * dx - x;
  const ey = ay + t * dy - y;
  return ex * ex + ey * ey;
}

export function hitStroke(stroke, x, y, r) {
  const [x0, y0, x1, y1] = strokeBox(stroke);
  if (x < x0 - r || x > x1 + r || y < y0 - r || y > y1 + r) return false;
  const p = stroke.p;
  const reach = r + halfWidth(stroke);
  const reach2 = reach * reach;
  if (p.length === 3) return (p[0] - x) ** 2 + (p[1] - y) ** 2 <= reach2;
  for (let i = 3; i < p.length; i += 3) {
    if (segDist2(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) <= reach2) return true;
  }
  return false;
}

export function inkBounds(page) {
  return unionBox(page?.strokes ?? []);
}

export function unionBox(strokes) {
  if (!strokes.length) return null;
  const out = [Infinity, Infinity, -Infinity, -Infinity];
  for (const s of strokes) {
    const b = strokeBox(s);
    out[0] = Math.min(out[0], b[0]);
    out[1] = Math.min(out[1], b[1]);
    out[2] = Math.max(out[2], b[2]);
    out[3] = Math.max(out[3], b[3]);
  }
  return out;
}

/** Even-odd point-in-polygon. */
function inside(x, y, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

export function inLasso(strokes, poly) {
  if (poly.length < 3) return [];
  return strokes.filter((s) => {
    const p = s.p;
    let n = 0;
    for (let i = 0; i < p.length; i += 3) if (inside(p[i], p[i + 1], poly)) n++;
    return n * 2 >= p.length / 3;
  });
}

export function moved(stroke, { dx = 0, dy = 0, s = 1, ox = 0, oy = 0 } = {}) {
  const p = stroke.p.slice();
  for (let i = 0; i < p.length; i += 3) {
    p[i] = Math.round((ox + (p[i] - ox) * s + dx) * 10) / 10;
    p[i + 1] = Math.round((oy + (p[i + 1] - oy) * s + dy) * 10) / 10;
  }
  return { p, w: Math.round(stroke.w * s * 100) / 100 };
}

export const byLayer = (strokes) => [...strokes.filter((s) => s.k === 1), ...strokes.filter((s) => s.k !== 1)];

/**
 * Draws the stroke as quadratic curves through the midpoints of its points, each piece as wide as the pressure at
 * its control point; pieces of about the same width share one path (round caps hide the joins). A highlighter
 * stroke is one translucent path of constant width (so its overlaps don't darken).
 */
export function traceStroke(g, stroke, { scale = 1, x = 0, y = 0, color = '#000' } = {}) {
  const p = stroke.p;
  const n = p.length / 3;
  if (!n) return;
  const X = (i) => (p[i * 3] - x) * scale;
  const Y = (i) => (p[i * 3 + 1] - y) * scale;
  const W = (i) => Math.max(0.6, widthAt(stroke.w, p[i * 3 + 2]) * scale);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (stroke.k === 1) {
    g.save();
    g.globalAlpha = HL_ALPHA;
    g.lineWidth = Math.max(1, stroke.w * scale);
    g.beginPath();
    g.moveTo(X(0), Y(0));
    if (n === 1) g.lineTo(X(0) + 0.01, Y(0));
    for (let i = 1; i < n; i++) {
      if (i === n - 1) g.lineTo(X(i), Y(i));
      else g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    }
    g.stroke();
    g.restore();
    return;
  }
  if (n === 1) {
    g.beginPath();
    g.arc(X(0), Y(0), W(0) / 2, 0, Math.PI * 2);
    g.fill();
    return;
  }
  if (n === 2) {
    g.lineWidth = (W(0) + W(1)) / 2;
    g.beginPath();
    g.moveTo(X(0), Y(0));
    g.lineTo(X(1), Y(1));
    g.stroke();
    return;
  }
  let sx = X(0);
  let sy = Y(0);
  let width = -1;
  let open = false;
  const flush = () => {
    if (open) g.stroke();
    open = false;
  };
  for (let i = 1; i < n; i++) {
    const last = i === n - 1;
    const ex = last ? X(i) : (X(i) + X(i + 1)) / 2;
    const ey = last ? Y(i) : (Y(i) + Y(i + 1)) / 2;
    const w = Math.round(W(i) * 4) / 4;
    if (w !== width) {
      flush();
      width = w;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(sx, sy);
      open = true;
    }
    if (last) g.lineTo(ex, ey);
    else g.quadraticCurveTo(X(i), Y(i), ex, ey);
    sx = ex;
    sy = ey;
  }
  flush();
}

/**
 * Cuts [y0, y1] into bands of at most maxH, each cut where no box crosses it when there is such a place in the
 * lower half of the band (between lines of writing), else straight through at maxH.
 */
export function cutBands(boxes, y0, y1, maxH) {
  const bands = [];
  let top = y0;
  while (y1 - top > maxH) {
    const limit = top + maxH;
    const floor = top + maxH / 2;
    // candidate cuts: the bottoms of boxes in range, plus the limit; the lowest free one wins
    const cands = boxes.map((b) => b[3] + 1).filter((c) => c > floor && c <= limit).sort((a, b) => b - a);
    const free = (c) => !boxes.some((b) => b[1] < c && b[3] > c);
    const cut = cands.find(free) ?? limit;
    bands.push([top, cut]);
    top = cut;
  }
  bands.push([top, y1]);
  return bands;
}

export function imagePlan(pages, { maxEdge = 1568, maxImages = 6, scale = 1.4, minScale = 0.75, margin = 28 } = {}) {
  const inked = [];
  pages.forEach((page, index) => {
    const b = inkBounds(page);
    if (!b) return;
    const x0 = Math.max(0, b[0] - margin);
    const x1 = Math.min(PAGE_W, b[2] + margin);
    const y0 = Math.max(0, b[1] - margin);
    const y1 = Math.min(page.h ?? Infinity, b[3] + margin);
    inked.push({ index, x0, x1, y0, y1, boxes: page.strokes.map(strokeBox) });
  });
  if (!inked.length || maxImages < 1) return { scale, tiles: [], dropped: 0 };
  const plan = (s) => {
    const maxH = maxEdge / s;
    const tiles = [];
    for (const pg of inked) {
      for (const [top, bottom] of cutBands(pg.boxes, pg.y0, pg.y1, maxH)) tiles.push({ page: pg.index, x: pg.x0, y: top, w: pg.x1 - pg.x0, h: bottom - top });
    }
    return tiles;
  };
  // never wider than maxEdge
  let s = Math.min(scale, maxEdge / Math.max(...inked.map((pg) => pg.x1 - pg.x0)));
  let tiles = plan(s);
  while (tiles.length > maxImages && s > minScale) {
    s = Math.max(minScale, s * 0.85);
    tiles = plan(s);
  }
  const dropped = Math.max(0, tiles.length - maxImages);
  return { scale: s, tiles: tiles.slice(0, maxImages), dropped };
}

/** A copy of the pages that is safe to store (plain arrays, no cached boxes). */
export function serialize(pages) {
  return pages.map((pg) => ({ h: pg.h, strokes: pg.strokes.map((s) => ({ c: s.c, w: s.w, p: [...s.p], ...(s.k === 1 ? { k: 1 } : {}) })) }));
}

/** Pages read back from storage, dropping anything malformed. */
export function deserialize(data) {
  const pages = Array.isArray(data?.pages) ? data.pages : [];
  return pages
    .filter((pg) => pg && Array.isArray(pg.strokes))
    .map((pg) => ({
      h: Math.min(MAX_H, Math.max(PAGE_H, Number(pg.h) || PAGE_H)),
      strokes: pg.strokes
        .filter((s) => s && Array.isArray(s.p) && s.p.length >= 3 && s.p.length % 3 === 0)
        .map((s) => ({ c: COLORS[s.c] ? s.c : 0, w: Number(s.w) || SIZES[1], p: s.p.map(Number), ...(s.k === 1 ? { k: 1 } : {}) })),
    }));
}
