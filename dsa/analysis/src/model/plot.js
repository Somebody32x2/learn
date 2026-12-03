/**
 * Line plots as Scene frames (no DOM). Scene draws items and straight links, so a curve is a chain of
 * invisible points joined by links, and an axis is a link between two invisible anchors.
 *
 *   plotter({ xmax, ymax, w, h, xticks, yticks })   a coordinate system; returns helpers:
 *     .axes()                                       items + links for both axes and their tick labels
 *     .curve(id, fn, { role, cls, label, step, x0 })  samples fn on [x0, xmax], stops where it leaves the
 *                                                   top edge (the last point sits on the edge), labels the end
 *     .vline(id, x, { text, cls })                  a vertical guide from the axis to the top
 *     .point(id, x, y, opts)                        one marker (a small circle) at data coordinates
 *     .px(x), .py(y)                                data -> scene coordinates (y grows downward on screen)
 *   merge(...parts)                                 concatenates { items, links, roles } parts into one frame
 */

const DOT = 0.01; // invisible joint: a circle this small trims links by almost nothing

export function plotter({ xmax, ymax, w = 520, h = 300, xticks = [], yticks = [], xlabel = 'n', ylabel = '' }) {
  const px = (x) => (x / xmax) * w;
  const py = (y) => h - (y / ymax) * h;
  const anchor = (id, x, y) => ({ id, x, y, r: DOT, text: '', pick: false });

  function axes() {
    const items = [anchor('ax-o', 0, h), anchor('ax-x', w + 12, h), anchor('ax-y', 0, -12)];
    const links = [
      { id: 'ax-xl', from: 'ax-o', to: 'ax-x', directed: true, quiet: true },
      { id: 'ax-yl', from: 'ax-o', to: 'ax-y', directed: true, quiet: true },
    ];
    for (const t of xticks) items.push({ id: `xt${t}`, x: px(t), y: h + 16, shape: 'label', text: String(t), cls: 'index', pick: false });
    for (const t of yticks) items.push({ id: `yt${t}`, x: -10 - String(t).length * 3.4, y: py(t), shape: 'label', text: String(t), cls: 'index', pick: false });
    items.push({ id: 'ax-xn', x: w + 24, y: h, shape: 'label', text: xlabel, pick: false });
    if (ylabel) items.push({ id: 'ax-yn', x: 0, y: -26, shape: 'label', text: ylabel, pick: false });
    return { items, links, roles: {} };
  }

  function curve(id, fn, { role, cls, label, step = xmax / 120, x0 = 0, labelDx = 0, labelDy = -12 } = {}) {
    const items = [];
    const links = [];
    const roles = {};
    let prev = null;
    let last = null;
    for (let k = 0; ; k++) {
      let x = Math.min(x0 + k * step, xmax);
      let y = fn(x);
      if (!Number.isFinite(y)) {
        if (x >= xmax) break;
        continue;
      }
      let out = false;
      if (y > ymax) {
        // Cut the curve where it crosses the top edge (bisection between the previous point and this one).
        if (prev) {
          let lo = prev.x;
          let hi = x;
          for (let i = 0; i < 30; i++) {
            const mid = (lo + hi) / 2;
            if (fn(mid) > ymax) hi = mid;
            else lo = mid;
          }
          x = lo;
        }
        y = ymax;
        out = true;
      }
      const pid = `${id}-p${k}`;
      items.push(anchor(pid, px(x), py(Math.max(0, y))));
      if (prev) {
        const lid = `${id}-l${k}`;
        links.push({ id: lid, from: prev.id, to: pid, cls, quiet: true });
        if (role) roles[lid] = role;
      }
      prev = { id: pid, x };
      last = { x, y };
      if (out || x >= xmax) break;
    }
    if (label && last) items.push({ id: `${id}-label`, x: px(last.x) + labelDx, y: py(last.y) + labelDy, shape: 'label', text: label, cls: role === 'visit' ? 'pointer' : undefined, pick: false });
    return { items, links, roles };
  }

  function vline(id, x, { text, cls = 'idom', role } = {}) {
    const items = [anchor(`${id}-a`, px(x), h), anchor(`${id}-b`, px(x), 0)];
    const links = [{ id, from: `${id}-a`, to: `${id}-b`, cls, quiet: true }];
    if (text) items.push({ id: `${id}-t`, x: px(x), y: h + 34, shape: 'label', text, cls: 'pointer', pick: false });
    return { items, links, roles: role ? { [id]: role } : {} };
  }

  function point(id, x, y, { r = 4, role, text = '' } = {}) {
    return { items: [{ id, x: px(x), y: py(y), r, text, pick: false }], links: [], roles: role ? { [id]: role } : {} };
  }

  return { px, py, axes, curve, vline, point, w, h };
}

export function merge(...parts) {
  const out = { items: [], links: [], roles: {} };
  for (const p of parts) {
    if (!p) continue;
    out.items.push(...(p.items ?? []));
    out.links.push(...(p.links ?? []));
    Object.assign(out.roles, p.roles ?? {});
  }
  return out;
}
