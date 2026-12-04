/**
 * Small helpers the scenes share: number formatting, contour tracing, and the builders for each scene's
 * line-art mark. Marks live in a 60 × 36 box drawn at two weights (the default stroke and `t`, thin), in the
 * class's chalk or white (`w`); `dot` fills a shape with the class's chalk, `wdot` with white. Every mark is
 * built from coordinates computed here or in its scene, so a curve's tangent really is its tangent.
 */

const MINUS = '\u2212';
/** a number to d places with a real minus sign and no "-0" */
export const fmt = (x, d = 2) => {
  const r = Math.round(x * 10 ** d) / 10 ** d;
  const v = Math.abs(r).toFixed(d);
  return (r < 0 ? MINUS : '') + v;
};
export const hex = (n, w = 2) => '0x' + n.toString(16).padStart(w, '0');
export const sub = (n) => String(n).replace(/\d/g, (c) => '\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089'[c]);

/* ---------- marks ---------- */
const n2 = (v) => +v.toFixed(2);
const cls = (c) => (c ? ` class="${c}"` : '');
export const d = (pts, close = false) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n2(x)} ${n2(y)}`).join('') + (close ? 'Z' : '');
export const path = (dd, c) => `<path d="${dd}"${cls(c)}/>`;
export const line = (pts, c) => path(d(pts), c);
export const poly = (pts, c) => path(d(pts, true), c);
export const circ = (x, y, r, c) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}"${cls(c)}/>`;
export const ell = (x, y, rx, ry, c) => `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(rx)}" ry="${n2(ry)}"${cls(c)}/>`;
/** an edge between two nodes of radius r, stopping at their rims (plus a hair of air) */
export const link = ([x1, y1], [x2, y2], r, c = 't w') => {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, g = r + 1.2;
  return line([[x1 + ux * g, y1 + uy * g], [x2 - ux * g, y2 - uy * g]], c);
};
export const box = (x, y, w, h, c, rx = 1.5) => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" rx="${rx}"${cls(c)}/>`;
export const plot = (f, a, b, n, c) => {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(f(a + ((b - a) * i) / n));
  return line(pts, c);
};
/** an arrow from (x1, y1) to (x2, y2) with a head of size h */
export const arrow = (x1, y1, x2, y2, c, h = 4) => {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  return path(`${d([[x1, y1], [x2, y2]])}${d([[x2 - ux * h - uy * h * 0.6, y2 - uy * h + ux * h * 0.6], [x2, y2], [x2 - ux * h + uy * h * 0.6, y2 - uy * h - ux * h * 0.6]])}`, c);
};
export const mark = (...parts) => `<svg viewBox="0 0 60 36" aria-hidden="true">${parts.join('')}</svg>`;

/* ---------- contours (marching squares) of f over [-1, 1]^2, as segments ---------- */
export function contours(f, levels, n = 44) {
  const v = [];
  const at = (i) => -1 + (2 * i) / n;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(f(at(i), at(j)));
  const segs = [];
  for (const c of levels) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = [v[j * (n + 1) + i], v[j * (n + 1) + i + 1], v[(j + 1) * (n + 1) + i + 1], v[(j + 1) * (n + 1) + i]];
      const P = [[at(i), at(j)], [at(i + 1), at(j)], [at(i + 1), at(j + 1)], [at(i), at(j + 1)]];
      const cut = [];
      for (let e = 0; e < 4; e++) {
        const a = q[e] - c, b = q[(e + 1) % 4] - c;
        if ((a < 0) !== (b < 0)) {
          const s = a / (a - b), A = P[e], B = P[(e + 1) % 4];
          cut.push([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s]);
        }
      }
      if (cut.length === 2) segs.push([cut[0], cut[1], c]);
      else if (cut.length === 4) { segs.push([cut[0], cut[1], c]); segs.push([cut[2], cut[3], c]); }
    }
  }
  return segs;
}
