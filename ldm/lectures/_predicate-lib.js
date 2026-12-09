/**
 * Shared pieces for Unit 2 (predicate logic and inference): truth values as TeX, small formula builders that
 * both typeset and evaluate (with quantifiers and a step-by-step "push the negation inward" rewriter), argument
 * checking by truth table, brute-force checks over small domains, predicate tables as TeX, and one stage helper
 * (`grid`) for predicate tables and two-variable predicate grids.
 *
 * Formulas are plain objects `{ op, args, tex, prec, ev }` (`op`: atom, not, and, or, imp, iff, all, some).
 * Propositional nodes evaluate on an environment `{ P: bool, … }`; a quantifier node evaluates on an
 * interpretation `I = { dom, val }` (see `interpretations`, `named`), so a statement built from quantifiers with
 * connectives on top is evaluated with `f.ev(I)`.
 *
 * Everything except `grid` is pure and imports in Node; `grid` only touches the stage it is given.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- truth values

export const TT = '\\mathrm{T}';
export const FF = '\\mathrm{F}';
export const tv = (b) => (b ? TT : FF);
export const tvWord = (b) => (b ? 'true' : 'false');

/** All assignments of `vars` in the standard order (all T first, counting down like binary). */
export function assignments(vars) {
  const n = vars.length;
  const out = [];
  for (let k = 0; k < 2 ** n; k++) {
    const v = {};
    vars.forEach((name, i) => (v[name] = ((k >> (n - 1 - i)) & 1) === 0));
    out.push(v);
  }
  return out;
}

// ---------------------------------------------------------------- formulas that typeset and evaluate

const PREC = { atom: 9, not: 8, and: 6, or: 5, imp: 4, iff: 3, quant: 8 };
const wrap = (f, prec) => (f.prec < prec || (f.prec === prec && f.prec <= PREC.imp) ? `(${f.tex})` : f.tex);
/** Operands of a binary connective: any binary or quantified operand gets parentheses, for readability. */
const wrapOperand = (f) => (f.prec < PREC.not || f.op === 'all' || f.op === 'some' ? `(${f.tex})` : f.tex);

/** An atom: `tex` is shown, `key` (default `tex`) is looked up in the environment. */
export const atom = (tex, key = tex) => ({ op: 'atom', key, args: [], tex, prec: PREC.atom, ev: (v) => !!v[key] });
export const neg = (a) => ({ op: 'not', args: [a], tex: `\\neg ${wrap(a, PREC.not)}`, prec: PREC.not, ev: (v) => !a.ev(v) });
const bin = (op, sym, prec, fn) => (a, b) => ({ op, args: [a, b], tex: `${wrapOperand(a)} ${sym} ${wrapOperand(b)}`, prec, ev: (v) => fn(a.ev(v), b.ev(v)) });
export const and = bin('and', '\\land', PREC.and, (x, y) => x && y);
export const or = bin('or', '\\lor', PREC.or, (x, y) => x || y);
export const imp = bin('imp', '\\to', PREC.imp, (x, y) => !x || y);
export const iff = bin('iff', '\\leftrightarrow', PREC.iff, (x, y) => x === y);

/** Quantifier nodes: `q` is 'all' or 'some'; `ev(I)` checks the body at every element of `I.dom`. */
export function quant(q, x, body) {
  const tex = `${q === 'all' ? '\\forall' : '\\exists'} ${x}\\, ${body.prec >= PREC.not ? body.tex : `(${body.tex})`}`;
  return { op: q, x, args: [body], tex, prec: PREC.quant, ev: (I) => I.dom[q === 'all' ? 'every' : 'some']((e) => body.ev(envAt(I, e))) };
}
export const forall = (x, body) => quant('all', x, body);
export const exists = (x, body) => quant('some', x, body);

const BUILD = { not: (a) => neg(a), and, or, imp, iff };
/** The same node with new children. */
export function rebuild(f, args) {
  if (f.op === 'atom') return f;
  if (f.op === 'all' || f.op === 'some') return quant(f.op, f.x, args[0]);
  return BUILD[f.op](...args);
}

/** Law names used by `pushNegation` (also handy as reasons in proofs). */
export const LAW = {
  dmq: 'De Morgan (quantifiers)',
  dm: 'De Morgan',
  cond: 'conditional identity',
  dn: 'double negation',
};

function dropDoubles(f) {
  if (f.op === 'not' && f.args[0].op === 'not') return dropDoubles(f.args[0].args[0]);
  const args = f.args.map(dropDoubles);
  return args.every((a, i) => a === f.args[i]) ? f : rebuild(f, args);
}

function firstRewrite(f) {
  if (f.op === 'not') {
    const a = f.args[0];
    const [p, q] = a.args;
    if (a.op === 'all') return { f: exists(a.x, neg(p)), law: LAW.dmq };
    if (a.op === 'some') return { f: forall(a.x, neg(p)), law: LAW.dmq };
    if (a.op === 'and') return { f: or(neg(p), neg(q)), law: LAW.dm };
    if (a.op === 'or') return { f: and(neg(p), neg(q)), law: LAW.dm };
    if (a.op === 'imp') return { f: neg(or(neg(p), q)), law: LAW.cond };
  }
  for (let i = 0; i < f.args.length; i++) {
    const r = firstRewrite(f.args[i]);
    if (r) return { f: rebuild(f, f.args.map((x, j) => (j === i ? r.f : x))), law: r.law };
  }
  return null;
}

/**
 * Pushes every negation inward, one law per step: `[{ f, law: null }, { f, law }, …]`, the last `f` has every ¬
 * directly on an atom. Double negations are cancelled as soon as they appear; otherwise the outermost, leftmost
 * negated non-atom is rewritten (¬∀ / ¬∃ by De Morgan for quantifiers, ¬(p → q) by the conditional identity,
 * ¬(p ∧ q) / ¬(p ∨ q) by De Morgan). Biconditionals are left alone.
 */
export function pushNegation(f) {
  const steps = [{ f, law: null }];
  for (let cur = f; ; ) {
    const d = dropDoubles(cur);
    if (d !== cur) {
      steps.push({ f: d, law: LAW.dn });
      cur = d;
      continue;
    }
    const r = firstRewrite(cur);
    if (!r) return steps;
    steps.push(r);
    cur = r.f;
  }
}

/**
 * First interpretation of `preds` over domains of size 1..maxN where the statements `f` and `g` differ, or null
 * when they agree on all of them (equivalent, as far as small domains can tell).
 */
export function differOver(f, g, preds, maxN = 3) {
  for (const I of interpretations(preds, maxN)) if (f.ev(I) !== g.ev(I)) return I;
  return null;
}
export const sameOver = (f, g, preds, maxN = 3) => differOver(f, g, preds, maxN) === null;

/**
 * An argument checked by truth table: `rows` in standard order, each `{ v, hs, c, critical, bad }`
 * (critical = every hypothesis true; bad = critical with a false conclusion).
 */
export function argument(vars, hyps, concl) {
  const rows = assignments(vars).map((v) => {
    const hs = hyps.map((h) => h.ev(v));
    const c = concl.ev(v);
    const critical = hs.every(Boolean);
    return { v, hs, c, critical, bad: critical && !c };
  });
  return { vars, hyps, concl, rows, critical: rows.map((r, i) => (r.critical ? i : -1)).filter((i) => i >= 0), bad: rows.map((r, i) => (r.bad ? i : -1)).filter((i) => i >= 0), valid: rows.every((r) => !r.bad) };
}

/** "$p = \mathrm{T}$, $q = \mathrm{F}$" for an assignment (markdown with math). */
export const assignMd = (vars, v) => vars.map((x) => `$${x} = ${tv(v[x])}$`).join(', ');
/** The same as one TeX string. */
export const assignTex = (vars, v) => vars.map((x) => `${x} = ${tv(v[x])}`).join(',\\ ');

// ---------------------------------------------------------------- small domains

/**
 * Every interpretation of the predicates `preds` (names) over domains of size 1..maxN: yields
 * `{ n, dom: [0..n-1], val: { P: [bool per element], … } }`.
 */
export function* interpretations(preds, maxN = 3) {
  for (let n = 1; n <= maxN; n++) {
    const bits = preds.length * n;
    for (let k = 0; k < 2 ** bits; k++) {
      const val = {};
      preds.forEach((p, i) => (val[p] = Array.from({ length: n }, (_, e) => ((k >> (i * n + e)) & 1) === 1)));
      yield { n, dom: Array.from({ length: n }, (_, e) => e), val };
    }
  }
}

/** The environment of element `e` under interpretation `I`: `{ P: bool, Q: bool, … }`. */
export const envAt = (I, e) => Object.fromEntries(Object.entries(I.val).map(([p, xs]) => [p, xs[e]]));

/** A one-variable quantified statement over a body formula in atoms P, Q, …: `{ q: 'all' | 'some', body }`. */
export const quantTex = (st, x = 'x') => `${st.q === 'all' ? '\\forall' : '\\exists'} ${x}\\, ${st.body.prec === PREC.atom || st.body.prec === PREC.not ? st.body.tex : `(${st.body.tex})`}`;
export const quantEval = (st, I) => (st.q === 'all' ? I.dom.every((e) => st.body.ev(envAt(I, e))) : I.dom.some((e) => st.body.ev(envAt(I, e))));

/** A named finite domain: `names` (display strings), `val` = `{ P: [bool per element], … }` → interpretation. */
export const named = (names, val) => ({ n: names.length, dom: names.map((_, e) => e), names, val });
/** Indices of the elements where `body` holds (witnesses) / fails (counterexamples). */
export const witnesses = (body, I) => I.dom.filter((e) => body.ev(envAt(I, e)));
export const counterexamples = (body, I) => I.dom.filter((e) => !body.ev(envAt(I, e)));

/**
 * A predicate table as display TeX: one row per element of the named interpretation `I`, one column per
 * `{ tex, key }` (an atom's value) or `{ tex, f }` (a formula evaluated at the element).
 */
export function tableTex(I, cols, { head = 'x' } = {}) {
  const val = (c, e) => (c.f ? c.f.ev(envAt(I, e)) : I.val[c.key][e]);
  const rows = I.dom.map((e) => `\\text{${I.names[e]}} & ${cols.map((c) => tv(val(c, e))).join(' & ')}`);
  return `\\begin{array}{l|${'c'.repeat(cols.length)}} ${head} & ${cols.map((c) => c.tex).join(' & ')} \\\\ \\hline ${rows.join(' \\\\ ')} \\end{array}`;
}

/** Seeded pick of k distinct items. */
export const pickK = (rand, xs, k) => rand.shuffle(xs).slice(0, k);

// ---------------------------------------------------------------- stage: a table / grid of values

/**
 * A table with a header row and a header column, cells written as TeX. Rows and columns 0-based (headers excluded).
 *   grid(s, { x, y, rows: [TeX], cols: [TeX], cell: (i, j) => TeX, corner, size = 32, colW = 96 | [px], headW = 130,
 *             rowH = 54, cellsVisible = false, visible = false, later = [] })
 * → { frame (Group: lines + headers), cells[i][j] (Tex), fadeIn(), fillCol(j, gap), fillRow(i, gap), revealAll(gap),
 *     showCol(j), fadeOutAll(), hl(i, j, color), hlRow(i, color, { from }), hlCol(j, color), clear(), cellBox(i, j), rowBox(i),
 *     colBox(j), mark(i, tex, color) → Tex, box }
 * `later`: column indices whose header (and its piece of the header rule) stay hidden, outside `frame`, until
 * `showCol(j)`; their cells appear with `fillCol(j)` as usual (keep them out of `revealAll`).
 * Highlights are soft rectangles behind the cells.
 */
export function grid(s, { x = 480, y = 300, rows, cols, cell, corner = '', size = 32, colW = 96, headW = 130, rowH = 54, cellsVisible = false, visible = false, headColor = C.ink, later = [] }) {
  const widths = cols.map((_, j) => (Array.isArray(colW) ? colW[j] : colW));
  const W = headW + widths.reduce((a, b) => a + b, 0);
  const H = rowH * (rows.length + 1);
  const x0 = x - W / 2;
  const y0 = y - H / 2;
  const colX = [];
  let acc = x0 + headW;
  for (const w of widths) {
    colX.push(acc);
    acc += w;
  }
  const rowY = rows.map((_, i) => y0 + rowH * (i + 1));
  const isLater = (j) => later.includes(j);
  const frameMobs = [];
  // The header rule: one piece under the corner, one per column (so a later column brings its own piece).
  frameMobs.push(s.line(x0 + 6, y0 + rowH, colX[0] ?? x0 + W - 6, y0 + rowH, { color: C.line, width: 2, visible }));
  const segs = widths.map((w, j) => s.line(colX[j], y0 + rowH, j === widths.length - 1 ? colX[j] + w - 6 : colX[j] + w, y0 + rowH, { color: C.line, width: 2, visible: visible && !isLater(j) }));
  frameMobs.push(s.line(x0 + headW, y0 + 6, x0 + headW, y0 + H - 6, { color: C.line, width: 2, visible }));
  if (corner) frameMobs.push(s.tex(corner, { x: x0 + headW / 2, y: y0 + rowH / 2, size, color: C.muted, visible }));
  const colHeads = cols.map((t, j) => s.tex(t, { x: colX[j] + widths[j] / 2, y: y0 + rowH / 2, size, color: headColor, visible: visible && !isLater(j) }));
  const rowHeads = rows.map((t, i) => s.tex(t, { x: x0 + headW / 2, y: rowY[i] + rowH / 2, size, color: headColor, visible }));
  frameMobs.push(...segs.filter((_, j) => !isLater(j)), ...colHeads.filter((_, j) => !isLater(j)), ...rowHeads);
  const frame = s.group(...frameMobs);
  const cells = rows.map((_, i) => cols.map((_, j) => s.tex(cell(i, j), { x: colX[j] + widths[j] / 2, y: rowY[i] + rowH / 2, size, visible: !isLater(j) && (cellsVisible || visible === 'all') })));
  const hls = [];
  const box = (i, j) => ({ x: colX[j] + 3, y: rowY[i] + 3, w: widths[j] - 6, h: rowH - 6 });
  const withC = (b) => ({ ...b, cx: b.x + b.w / 2, cy: b.y + b.h / 2 });
  const soft = (b, color) => {
    const r = s.rect(b.x, b.y, b.w, b.h, { fill: FILL[color] ?? color, width: 0, radius: 6, visible: false });
    hls.push(r);
    return r.fadeIn({ shift: [0, 0], duration: 300 });
  };
  const g = {
    frame,
    cells,
    colHeads,
    rowHeads,
    box: { x: x0, y: y0, w: W, h: H },
    fadeIn: () => frame.fadeIn({ shift: [0, 0] }),
    /** Everything (frame, later headers, cells, highlights) fades out. */
    fadeOutAll: () => s.all(frame.fadeOut(), colHeads.map((h) => h.fadeOut()), segs.map((l) => l.fadeOut()), cells.flat().map((c) => c.fadeOut()), hls.splice(0).map((r) => r.fadeOut({ duration: 250 }))),
    show: () => frame.show(),
    showCol: (j) => s.all(colHeads[j].fadeIn({ shift: [0, 0] }), segs[j].fadeIn({ shift: [0, 0] })),
    fillCol: (j, gap = 160) => s.stagger(cells.map((r) => () => r[j].fadeIn({ shift: [0, 0], duration: 300 })), gap),
    fillRow: (i, gap = 160) => s.stagger(cells[i].map((c) => () => c.fadeIn({ shift: [0, 0], duration: 300 })), gap),
    revealAll: (gap = 30) => s.stagger(cells.flat().map((c) => () => c.fadeIn({ shift: [0, 0], duration: 250 })), gap),
    hl: (i, j, color = 'yellow') => soft(box(i, j), color),
    hlRow: (i, color = 'yellow', { from = 0, to = cols.length - 1, head = false } = {}) => {
      const a = head ? { x: x0 + 3, y: rowY[i] + 3 } : box(i, from);
      const b = box(i, to);
      return soft({ x: a.x, y: a.y, w: b.x + b.w - a.x, h: rowH - 6 }, color);
    },
    hlCol: (j, color = 'yellow') => soft({ x: colX[j] + 3, y: y0 + 3, w: widths[j] - 6, h: H - 6 }, color),
    clear: () => s.all(hls.splice(0).map((r) => r.fadeOut({ duration: 250 }))),
    cellBox: (i, j) => withC(box(i, j)),
    rowBox: (i) => withC({ x: x0, y: rowY[i], w: W, h: rowH }),
    colBox: (j) => withC({ x: colX[j], y: y0, w: widths[j], h: H }),
    /** A label right of row i (or of the header row when i = -1), hidden; fade it in yourself. */
    mark: (i, tex, color = C.ink, { dx = 40, msize = size } = {}) => s.tex(tex, { x: x0 + W + dx, y: (i < 0 ? y0 : rowY[i]) + rowH / 2, size: msize, color, anchor: [0, 0.5], visible: false }),
  };
  return g;
}

/** A row of left-anchored recap lines (hidden). */
export const recapLine = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 31, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
