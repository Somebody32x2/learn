/**
 * Number theory workbench on exact integers (BigInt, any size up to about 1200 digits): gcd with the extended
 * Euclidean algorithm and its back-substitution, linear congruences and inverses, the Chinese remainder theorem
 * (coprime or not), fast modular exponentiation, and factorization with divisors, φ, σ, Miller–Rabin and a sieve.
 * Each mode leads with its answer, then shows its work as a step table and, when the numbers are small enough to
 * see, a picture.
 *
 * Published (integers are numbers while exact, decimal strings past 2^53): op ('gcd' | 'lin' | 'crt' | 'pow' |
 * 'fact') and per op
 *   gcd:  a, b, gcd, x, y (Bézout: a·x + b·y = gcd), lcm, divisions
 *   lin:  a, b, n, gcd, solvable, solution (x0, least), modulus (solutions repeat mod n/g), count, solutions (up to
 *         60, mod n), inverse (a⁻¹ mod n when gcd = 1, else null)
 *   crt:  solvable, solution, modulus (the solution is unique mod it), coprime
 *   pow:  base, exponent, n, result (null when a negative power has no inverse), order (of a mod n, or null)
 *   fact: n, factors ([[p, e], …], null if not fully factored), prime, complete, tau, sigma, phi
 * or error.
 */
import { el, svg } from '../../../lectern/src/core/dom.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { C, FILL } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, legend, math, useCss } from '../ui.js';
import * as nt from '../math/numtheory.js';

const MODES = [
  ['gcd', 'gcd'],
  ['lin', '$ax \\equiv b$'],
  ['crt', 'CRT'],
  ['pow', 'Power $a^k$'],
  ['fact', 'Factor'],
];

const PRESETS = {
  gcd: [
    { label: '$240,\\ 46$', values: { ga: '240', gb: '46' } },
    { label: 'Fibonacci $89,\\ 55$', values: { ga: '89', gb: '55' } },
    { label: '$1071,\\ 462$', values: { ga: '1071', gb: '462' } },
    { label: 'Negative', values: { ga: '-84', gb: '60' } },
    { label: 'Mersenne $2^{127}-1,\\ 2^{89}-1$', values: { ga: '2^127 - 1', gb: '2^89 - 1' } },
    { label: 'Big', values: { ga: '12345678901234567890', gb: '9876543210' } },
  ],
  lin: [
    { label: '$3^{-1} \\bmod 11$', values: { la: '3', lb: '1', ln: '11' } },
    { label: 'RSA $17^{-1} \\bmod 3120$', values: { la: '17', lb: '1', ln: '3120' } },
    { label: '$4x \\equiv 5\\ (9)$', values: { la: '4', lb: '5', ln: '9' } },
    { label: 'Six solutions', values: { la: '6', lb: '12', ln: '18' } },
    { label: 'No solution', values: { la: '6', lb: '4', ln: '9' } },
    { label: 'Big', values: { la: '2^64 + 13', lb: '10^20', ln: '10^30 + 57' } },
  ],
  crt: [
    { label: 'Sunzi', values: { sys: '2 mod 3\n3 mod 5\n2 mod 7' } },
    { label: 'Not coprime', values: { sys: '3 mod 4\n5 mod 6' } },
    { label: 'Inconsistent', values: { sys: '1 mod 4\n2 mod 6' } },
    { label: 'Egg basket', values: { sys: '1 mod 2\n1 mod 3\n1 mod 4\n1 mod 5\n1 mod 6\n0 mod 7' } },
    { label: 'Big moduli', values: { sys: '123456789 mod 10^9 + 7\n987654321 mod 998244353\n42 mod 2^61 - 1' } },
  ],
  pow: [
    { label: '$7^{13} \\bmod 11$', values: { pa: '7', pk: '13', pn: '11' } },
    { label: '$4^{13} \\bmod 497$', values: { pa: '4', pk: '13', pn: '497' } },
    { label: 'RSA $65^{17} \\bmod 3233$', values: { pa: '65', pk: '17', pn: '3233' } },
    { label: 'Fermat', values: { pa: '2', pk: '10^9 + 6', pn: '10^9 + 7' } },
    { label: 'Carmichael $561$', values: { pa: '2', pk: '560', pn: '561' } },
    { label: 'Inverse ($k = -1$)', values: { pa: '3', pk: '-1', pn: '11' } },
    { label: 'Huge exponent', values: { pa: '3', pk: '10^100', pn: '10^9 + 9' } },
  ],
  fact: [
    { label: '$360$', values: { fn: '360' } },
    { label: 'Perfect $28$', values: { fn: '28' } },
    { label: 'Carmichael $561$', values: { fn: '561' } },
    { label: '$F_5 = 2^{32}+1$', values: { fn: '2^32 + 1' } },
    { label: '$2^{64}+1$', values: { fn: '2^64 + 1' } },
    { label: '$20!$', values: { fn: '20!' } },
    { label: 'Mersenne $2^{61}-1$', values: { fn: '2^61 - 1' } },
    { label: '$600851475143$', values: { fn: '600851475143' } },
  ],
};

const NOTES = {
  gcd: [
    ['What you see', 'The table divides and keeps the remainder, $\\gcd(a, b) = \\gcd(b, a \\bmod b)$, until it reaches 0; the last nonzero remainder is the gcd. Read bottom-up, it gives $ax + by = \\gcd$. The picture tiles an $a \\times b$ rectangle with squares, one batch per row.'],
    ['Try', 'Pick **Fibonacci 89, 55**: every quotient is 1, the slowest case. Then type $b = 0$ and see why $\\gcd(a, 0) = |a|$.'],
  ],
  lin: [
    ['What you see', '$ax \\equiv b \\pmod n$ has solutions exactly when $g = \\gcd(a, n)$ divides $b$, and then $g$ of them, $n/g$ apart. The clock walks in steps of $a$: it reaches $b$ (blue) or never does (red).'],
    ['Try', 'Pick **Six solutions** and count where the walk lands on $b$. Then **No solution**, and change $b$ until it has one.'],
  ],
  crt: [
    ['What you see', 'Each row of the picture marks the $x$ that satisfy one congruence; a column marked in every row is a solution (blue), repeating every lcm of the moduli. The table builds it as $x = \\sum a_i N_i y_i$ when the moduli are coprime.'],
    ['Try', 'Pick **Not coprime**: it still has solutions. Then **Inconsistent**, and change one remainder so the two lines agree mod $\\gcd(4, 6) = 2$.'],
  ],
  pow: [
    ['What you see', 'Repeated squaring: square $a$ again and again and multiply in the squares where $k$ has a 1 bit, about $2\\log_2 k$ steps. The clock follows $1, a, a^2, \\dots$ mod $n$ into a cycle; the answer is blue.'],
    ['Try', 'Pick **Fermat** ($a^{p-1} \\equiv 1$ for prime $p$), then **Carmichael 561**: 1 again, though 561 is not prime.'],
  ],
  fact: [
    ['What you see', 'The prime factorization, and from it $\\varphi(n)$ (residues coprime to $n$), the divisors, $\\tau$ and $\\sigma$. The sieve crosses out multiples of each prime $p$ from $p^2$; what survives every prime up to $\\sqrt N$ is prime.'],
    ['Try', 'Drag **Sieve step** back to the start and step forward. Then pick **Carmichael 561** and compare its Miller–Rabin table with a prime.'],
  ],
};

// ---------------------------------------------------------------- formatting

const group = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
/** TeX of an integer: digit groups, abbreviated past `max` digits. */
function tx(v, max = 90) {
  const s = nt.abs(v).toString();
  const body = s.length > max ? `${s.slice(0, 16)}\\ldots${s.slice(-16)}` : s.length > 4 ? group(s) : s;
  return (v < 0n ? '-' : '') + body;
}
const tp = (v, max) => (v < 0n ? `(${tx(v, max)})` : tx(v, max));
/** Plain text of an integer for tables: abbreviated past `max` digits. */
function plain(v, max = 36) {
  const s = v.toString();
  return s.length > max ? `${s.slice(0, 14)}\u2026${s.slice(-14)}` : s.replace('-', '\u2212');
}
const digits = (v) => nt.abs(v).toString().length;

/** A result row for one integer: TeX when short, wrapped monospace digits when long. */
function intRow(label, v, extra = {}) {
  if (digits(v) <= 40) return { label, value: tx(v), ...extra };
  return { label, valueHtml: `<span class="nt-long">${v.toString()}</span><span class="nt-digits">${digits(v)} digits</span>`, ...extra };
}

const factTex = (fs) => (fs.length ? fs.map(([p, e]) => (e > 1 ? `${tx(p)}^{${e}}` : tx(p))).join(' \\cdot ') : '1');

// ---------------------------------------------------------------- blocks

function block(caption, ...children) {
  return el('div', { class: 'nt-block' }, caption && el('p', { class: 'nt-cap', html: inlineMath(caption) }), ...children);
}

/** A lab-table: head cells are TeX, body cells strings or { text, cls, title, html }. Long tables keep head and tail. */
function table(head, rows, { cap = 40, keep = 8 } = {}) {
  const cell = (c) => {
    if (c && typeof c === 'object') return el('td', { class: c.cls, title: c.title, html: c.html, text: c.html ? undefined : c.text });
    return el('td', { text: c });
  };
  let shown = rows.map((r) => el('tr', { class: r.cls }, ...(r.cells ?? r).map(cell)));
  if (rows.length > cap) {
    const gap = el('tr', { class: 'nt-gap' }, el('td', { colspan: head.length, text: `\u2026 ${rows.length - cap + keep} more rows \u2026` }));
    shown = [...shown.slice(0, cap - keep), gap, ...shown.slice(-keep)];
  }
  return el('div', { class: 'lab-table-wrap' }, el('table', { class: 'lab-table nt-table' }, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', { html: math(h) })))), el('tbody', {}, ...shown)));
}

/** lab-steps: [[TeX, op text with $math$]]; long lists keep head and tail. */
function steps(items, { cap = 24, keep = 8 } = {}) {
  let list = items.map(([t, op]) => el('div', { class: 'lab-step' }, el('div', { html: math(t) }), el('div', { class: 'lab-step-op', html: inlineMath(op ?? '') })));
  if (items.length > cap) list = [...list.slice(0, cap - keep), el('div', { class: 'lab-step lab-step-op', text: `\u2026 ${items.length - cap + keep} more steps \u2026` }), ...list.slice(-keep)];
  return el('div', { class: 'lab-steps nt-steps' }, ...list);
}

const lin2 = (x, A, y, B) => `${tx(x)} \\cdot ${tp(A)} ${y < 0n ? '-' : '+'} ${tx(nt.abs(y))} \\cdot ${tp(B)}`;

/** The Euclidean table and the back-substitution for |a|, |b| (shared by gcd and the inverse in lin). */
function euclidBlocks(r) {
  const out = [];
  if (r.rows.length) {
    const last = r.rows.length - 2;
    out.push(
      block(
        'Euclidean algorithm: $a = q\\,b + r$',
        table(
          ['', 'a', '=', 'q', '\\cdot\\, b', '+\\ r'],
          r.rows.map((row, j) => [{ text: String(j + 1), cls: 'nt-op' }, plain(row.A), { text: '=', cls: 'nt-op' }, plain(row.q), plain(row.B), { text: plain(row.R), cls: j === last ? 'is-hit' : row.R === 0n ? 'is-f' : undefined }]),
        ),
      ),
    );
  }
  if (r.back.length) {
    const g = r.g;
    const items = [];
    let prev = null;
    for (const b of r.back) {
      if (!prev) items.push([`${tx(g)} = ${tx(b.A)} - ${tx(b.q)} \\cdot ${tx(b.B)}`, `row ${b.j + 1}, solved for its remainder`]);
      else items.push([`${tx(g)} = ${tx(prev.x)} \\cdot ${tp(b.B)} ${prev.y < 0n ? '-' : '+'} ${tx(nt.abs(prev.y))} \\cdot (${tx(b.A)} - ${tx(b.q)} \\cdot ${tx(b.B)}) = ${lin2(b.x, b.A, b.y, b.B)}`, `substitute $${tx(b.R)} = ${tx(b.A)} - ${tx(b.q)} \\cdot ${tx(b.B)}$ (row ${b.j + 1})`]);
      prev = b;
    }
    out.push(block('Back-substitution', steps(items)));
  }
  return out;
}

// ---------------------------------------------------------------- integer fields

let uid = 0;

/** A text field read by `parse` (BigInt expressions by default) with a live preview; field.read() returns the value. */
function intField(form, name, { label, value, parse = nt.readInt, preview = null, lines = 0, placeholder = '' }) {
  preview ??= (v) => (typeof v === 'bigint' ? previewInt(v) : '');
  const id = `nt-f${++uid}`;
  const attrs = { class: 'lab-in', id, spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', placeholder, 'aria-describedby': `${id}-p` };
  const input = lines ? el('textarea', { ...attrs, rows: lines }) : el('input', { ...attrs, type: 'text', inputmode: 'text' });
  input.value = value;
  const prev = el('div', { class: 'lab-preview', id: `${id}-p`, 'aria-live': 'polite' });
  const box = el('div', { class: 'lab-field' }, el('label', { for: id, class: 'lab-label', html: inlineMath(label) }), input, prev);
  const name0 = label.replace(/\$/g, '');
  const f = {
    name,
    kind: 'int',
    box,
    input,
    parsed: null,
    error: null,
    parse() {
      try {
        f.parsed = parse(input.value);
        f.error = null;
        box.classList.remove('is-bad');
        prev.innerHTML = preview(f.parsed, input.value);
      } catch (err) {
        if (!(err instanceof nt.NumberError)) console.error(err);
        f.parsed = null;
        f.error = err.message;
        box.classList.add('is-bad');
        prev.textContent = err.message;
      }
    },
    set(v) {
      input.value = v;
      f.parse();
    },
    get value() {
      return input.value;
    },
    /** The parsed value; throws a FieldError naming the field when it doesn't read. */
    read() {
      if (f.error) throw new FieldError(`${name0}: ${f.error}`);
      return f.parsed;
    },
  };
  function previewInt(v) {
    const raw = input.value.replace(/[\s_]/g, '');
    const same = raw === v.toString();
    const d = digits(v);
    if (same && d < 10) return '';
    return math(`${same ? '' : '= '}${tx(v, 40)}${d >= 10 ? `\\quad \\text{(${d} digits)}` : ''}`);
  }
  input.addEventListener('input', () => {
    f.parse();
    form.later();
  });
  f.parse();
  form.host.append(box);
  form.fields.set(name, f);
  return f;
}

// ---------------------------------------------------------------- figures

const FONT = 'font-family: var(--sans); font-variant-numeric: tabular-nums';
const T = (x, y, str, { size = 28, color = C.ink, anchor = 'middle', weight } = {}) =>
  svg('text', { x, y, 'font-size': size, 'text-anchor': anchor, 'dominant-baseline': 'central', fill: color, 'font-weight': weight, style: FONT, text: str });

function caption(s, str) {
  s.text(str, { x: 480, y: 566, size: 28, color: C.muted, width: 900 });
}

/** Squares tiling an a × b rectangle, one batch per row of the Euclidean algorithm. */
function drawEuclid(s, r) {
  const A = r.rows[0].A;
  const B = r.rows[0].B;
  const shift = BigInt(Math.max(0, Math.max(nt.bits(A), nt.bits(B)) - 60));
  const num = (v) => Number(v >> shift);
  const W = 900;
  const H = 500;
  const k = Math.min(W / num(A), H / num(B));
  const w = num(A) * k;
  const h = num(B) * k;
  const g = svg('g');
  let x = 30 + (W - w) / 2;
  let y = 20 + (H - h) / 2;
  let rw = w;
  let rh = h;
  g.append(svg('rect', { x, y, width: rw, height: rh, fill: 'none', stroke: C.ink, 'stroke-width': 2.5 }));
  let drawn = 0;
  const last = r.rows.length - 1;
  for (let j = 0; j < r.rows.length && drawn < 600; j++) {
    const { B: side0, q } = r.rows[j];
    const side = num(side0) * k;
    if (side < 1.2) break;
    const across = rw >= rh - 1e-9;
    const final = j === last;
    const count = Number(q > 600n ? 600n : q);
    for (let i = 0; i < count && drawn < 600; i++, drawn++) {
      const sx = across ? x + i * side : x;
      const sy = across ? y : y + i * side;
      g.append(svg('rect', { x: sx, y: sy, width: side, height: side, fill: final ? FILL.blue : j % 2 ? FILL.ink : 'none', stroke: final ? C.blue : C.muted, 'stroke-width': final ? 2 : 1.5 }));
      if (i === 0) {
        const label = side0.toString();
        if (side >= 64 && label.length * 17 + 12 < side) g.append(T(sx + side / 2, sy + side / 2, label, { color: final ? C.blue : C.ink }));
      }
    }
    if (across) {
      x += count * side;
      rw -= count * side;
    } else {
      y += count * side;
      rh -= count * side;
    }
  }
  s.svgMob(g, { x: 0, y: 0 });
  caption(s, r.g === r.rows[0].B && r.rows.length === 1 ? `$${tx(B)}$ divides $${tx(A)}$: the squares fit exactly.` : `The smallest squares (blue) have side $\\gcd = ${tx(r.g, 30)}$.`);
}

function clock(n, { cx = 480, cy = 282, R = 232 } = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = -Math.PI / 2 + (2 * Math.PI * i) / n;
    pts.push([cx + R * Math.cos(t), cy + R * Math.sin(t)]);
  }
  return { pts, label: (i, d = 36) => [cx + (R + d) * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n), cy + (R + d) * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n)] };
}

/** Residues 0 … n − 1 on a circle, a path through `seq` (orange), and marked residues. */
function drawClock(s, n, seq, { on = new Set(), blue = null, red = null }) {
  const N = Number(n);
  const R = N <= 24 ? 218 : 236;
  const c = clock(N, { R });
  const g = svg('g');
  g.append(svg('circle', { cx: 480, cy: 282, r: R, fill: 'none', stroke: C.line, 'stroke-width': 1.5 }));
  if (seq.length > 1) g.append(svg('polyline', { points: seq.map((v) => c.pts[v].join(',')).join(' '), fill: 'none', stroke: C.orange, 'stroke-width': 3, 'stroke-linejoin': 'round', opacity: 0.8 }));
  const dot = N <= 24 ? 9 : N <= 48 ? 6.5 : 5;
  for (let i = 0; i < N; i++) {
    const [px, py] = c.pts[i];
    const isBlue = blue === i;
    const isRed = red === i;
    if (isBlue || isRed) g.append(svg('circle', { cx: px, cy: py, r: dot + 7, fill: isBlue ? FILL.blue : 'none', stroke: isBlue ? C.blue : C.red, 'stroke-width': 3 }));
    g.append(svg('circle', { cx: px, cy: py, r: dot, fill: isBlue ? C.blue : on.has(i) ? C.ink : C.faint }));
    if (N <= 24 || isBlue || isRed || i === 0) {
      const [lx, ly] = c.label(i, N <= 24 ? 34 : 30);
      g.append(T(lx, ly, String(i), { color: isBlue ? C.blue : isRed ? C.red : on.has(i) ? C.ink : C.muted, size: 28 }));
    }
  }
  s.svgMob(g, { x: 0, y: 0 });
}

/** One row per congruence over x = 0 … M − 1, dots where it holds, solution columns blue. */
function drawCRT(s, list, M) {
  const rows = list.length;
  const left = Math.min(260, 40 + Math.max(...list.map(({ a, n }) => `${nt.mod(a, n)} mod ${n}`.length)) * 15);
  const right = 930;
  const cw = (right - left) / M;
  const top = 24;
  const rh = Math.min(64, 440 / rows);
  const g = svg('g');
  const hit = (x, { a, n }) => nt.mod(BigInt(x) - a, n) === 0n;
  for (let x = 0; x < M; x++) if (list.every((c) => hit(x, c))) g.append(svg('rect', { x: left + x * cw, y: top - 6, width: cw, height: rows * rh + 12, fill: FILL.blue, stroke: C.blue, 'stroke-width': 1.5 }));
  const r = Math.max(2.5, Math.min(cw * 0.34, rh * 0.22, 11));
  list.forEach((c, i) => {
    const y = top + (i + 0.5) * rh;
    g.append(svg('line', { x1: left, x2: right, y1: y, y2: y, stroke: C.line, 'stroke-width': 1.2 }));
    g.append(T(left - 14, y, `${nt.mod(c.a, c.n)} mod ${c.n}`, { anchor: 'end' }));
    for (let x = 0; x < M; x++) if (hit(x, c)) g.append(svg('circle', { cx: left + (x + 0.5) * cw, cy: y, r, fill: C.ink }));
  });
  const yAxis = top + rows * rh + 30;
  const step = [1, 2, 5, 10, 20, 25, 50].find((t) => t * cw >= 64) ?? 100;
  for (let x = 0; x < M; x += step) g.append(T(left + (x + 0.5) * cw, yAxis, String(x), { color: C.muted }));
  s.svgMob(g, { x: 0, y: 0 });
}

/** The sieve of Eratosthenes on 1 … N after crossing out the multiples of the first `k` primes. */
function drawSieve(s, N, spf, primes, k, n) {
  let best = { cell: 0, cols: 10 };
  for (let cols = 5; cols <= 40; cols++) {
    const rows = Math.ceil(N / cols);
    const cell = Math.min(920 / cols, 516 / rows);
    if (cell > best.cell) best = { cell, cols };
  }
  const { cell, cols } = best;
  const rows = Math.ceil(N / cols);
  const x0 = 480 - (cols * cell) / 2;
  const y0 = 16 + (516 - rows * cell) / 2;
  const done = k >= primes.length;
  const p = k > 0 ? primes[k - 1] : 0;
  const next = done ? Infinity : primes[k] ?? Infinity;
  const showText = cell >= (N >= 100 ? 46 : 40);
  const gap = Math.max(1.5, cell * 0.08);
  const g = svg('g');
  const mark = BigInt(N) >= n && n >= 1n ? Number(n) : 0;
  for (let x = 1; x <= N; x++) {
    const i = x - 1;
    const cx = x0 + (i % cols) * cell;
    const cy = y0 + Math.floor(i / cols) * cell;
    const prime = spf[x] === x;
    const crossedBefore = !prime && x > 1 && spf[x] < p;
    const crossedNow = !prime && x > 1 && spf[x] === p;
    const confirmed = prime && (done || x <= p || x < next * next);
    let fill = 'none';
    let stroke = C.line;
    let ink = C.ink;
    if (x === 1) ink = C.faint;
    else if (crossedNow) {
      fill = FILL.orange;
      stroke = C.orange;
      ink = C.orange;
    } else if (crossedBefore) {
      fill = FILL.ink;
      ink = C.faint;
    } else if (confirmed) {
      fill = FILL.blue;
      stroke = C.blue;
      ink = C.blue;
    }
    g.append(svg('rect', { x: cx + gap / 2, y: cy + gap / 2, width: cell - gap, height: cell - gap, rx: Math.min(6, cell * 0.12), fill, stroke, 'stroke-width': crossedNow || confirmed ? 1.8 : 1 }));
    if (crossedBefore && showText) g.append(svg('line', { x1: cx + cell * 0.22, y1: cy + cell * 0.78, x2: cx + cell * 0.78, y2: cy + cell * 0.22, stroke: C.faint, 'stroke-width': 1.5 }));
    if (showText) g.append(T(cx + cell / 2, cy + cell / 2, String(x), { color: ink, size: cell >= 64 ? 30 : 28, weight: confirmed ? 600 : undefined }));
    if (x === mark) g.append(svg('rect', { x: cx + 1, y: cy + 1, width: cell - 2, height: cell - 2, rx: Math.min(8, cell * 0.14), fill: 'none', stroke: C.ink, 'stroke-width': 3.5 }));
  }
  s.svgMob(g, { x: 0, y: 0 });
  const capText = k === 0 ? `Numbers 1 to ${N}: nothing crossed out yet.` : done ? `Done: every prime up to $\\sqrt{${N}}$ has crossed out its multiples, so what is left is prime.` : `Crossing out multiples of ${p} from $${p}^2 = ${p * p}$; everything left below $${next}^2 = ${next * next}$ is prime.`;
  caption(s, capText);
}

// ---------------------------------------------------------------- the tool

export function render(page) {
  useCss('../../css/numtheory.css', import.meta.url);
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Number theory picture' });
  let sievePrimes = [];
  let deep = null; // the n (as a string) for which a longer factor search was asked
  let shownMode = null;
  const get = (name) => form.field(name).read();

  form.choice('mode', { label: 'Tool', options: MODES, value: 'gcd' });
  const boxes = {};
  const hints = {};
  const fieldsOf = { gcd: ['ga', 'gb'], lin: ['la', 'lb', 'ln'], crt: ['sys'], pow: ['pa', 'pk', 'pn'], fact: ['fn', 'N', 'stage'] };
  const INT_HINT = 'Integers of any size; expressions work too: 2^127 - 1, 10^9 + 7, 20!, 3*(4 + 5), 17 mod 5.';
  const hint = (mode, text) => {
    form.hint(text);
    hints[mode] = form.host.lastElementChild;
  };

  boxes.gcd = form.presets('Examples', PRESETS.gcd).box;
  intField(form, 'ga', { label: '$a$', value: '240' });
  intField(form, 'gb', { label: '$b$', value: '46' });
  hint('gcd', INT_HINT);

  boxes.lin = form.presets('Examples', PRESETS.lin).box;
  intField(form, 'la', { label: '$a$ in $ax \\equiv b \\pmod n$', value: '3' });
  intField(form, 'lb', { label: '$b$ (1 for the inverse of $a$)', value: '1' });
  intField(form, 'ln', { label: 'modulus $n$', value: '11' });
  hint('lin', INT_HINT);

  boxes.crt = form.presets('Examples', PRESETS.crt).box;
  intField(form, 'sys', {
    label: 'Congruences $x \\equiv a \\pmod n$, one per line',
    value: PRESETS.crt[0].values.sys,
    lines: 5,
    placeholder: '2 mod 3',
    parse: nt.readCongruences,
    preview: (list) => math(list.length > 6 ? `\\text{${list.length} congruences}` : list.map(({ a, n }) => `x \\equiv ${tx(a, 20)} \\pmod{${tx(n, 20)}}`).join(',\\quad ')),
  });
  hint('crt', 'One congruence per line, written 2 mod 3, x ≡ 2 (mod 3) or x = 2 mod 3; the moduli need not be coprime.');

  boxes.pow = form.presets('Examples', PRESETS.pow).box;
  intField(form, 'pa', { label: 'base $a$', value: '7' });
  intField(form, 'pk', { label: 'exponent $k$ (negative: a power of $a^{-1}$)', value: '13' });
  intField(form, 'pn', { label: 'modulus $n$', value: '11' });
  hint('pow', INT_HINT);

  boxes.fact = form.presets('Examples', PRESETS.fact).box;
  intField(form, 'fn', { label: '$n$', value: '360' });
  hint('fact', INT_HINT);
  form.slider('N', { label: 'Sieve grid $1 \\ldots N$', min: 30, max: 400, step: 10, value: 120, fmt: (v) => `N = ${v}` });
  form.slider('stage', {
    label: 'Sieve step',
    min: 0,
    max: 5,
    step: 1,
    value: 5,
    fmt: (k) => (k === 0 ? '\\text{start}' : k >= sievePrimes.length ? `p = ${sievePrimes.at(-1) ?? 2}\\ \\text{(done)}` : `p = ${sievePrimes[k - 1]}`),
  });

  form.fire();

  function showMode(mode) {
    for (const [m, names] of Object.entries(fieldsOf)) {
      boxes[m].hidden = m !== mode;
      hints[m].hidden = m !== mode;
      for (const n of names) form.show(n, m === mode);
    }
    if (shownMode !== mode) explain(page.notes, NOTES[mode]);
    shownMode = mode;
  }

  function update() {
    const mode = form.get('mode');
    showMode(mode);
    let out;
    try {
      out = { gcd: doGcd, lin: doLin, crt: doCrt, pow: doPow, fact: doFact }[mode]();
    } catch (err) {
      const known = err instanceof FieldError || err instanceof nt.NumberError;
      if (!known) console.error(err);
      const msg = known ? err.message : `Can\u2019t compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      page.publish({ op: mode, error: msg });
      return;
    }
    results(page.results, out.rows);
    page.results.append(...(out.blocks ?? []).filter(Boolean));
    page.figure.hidden = !out.draw;
    if (out.draw) {
      fig.build((s) => (out.draw(s), {}));
      legend(page.figure, out.key ?? []);
    }
    page.publish({ op: mode, ...out.pub });
  }

  // ---- gcd ----
  function doGcd() {
    const a = get('ga');
    const b = get('gb');
    const r = nt.egcd(a, b);
    const zero = a === 0n && b === 0n;
    const rows = [intRow('\\gcd(a, b)', r.g, { big: true, note: zero ? 'Every integer divides 0, so $\\gcd(0, 0)$ is taken to be 0.' : `the largest integer dividing both $${tx(a, 30)}$ and $${tx(b, 30)}$${r.g === 1n ? ': they are coprime' : ''}` })];
    if (!zero) {
      rows.push({ label: '\\text{Bézout}', value: `${tp(a)} \\cdot ${tp(r.x)} + ${tp(b)} \\cdot ${tp(r.y)} = ${tx(r.g)}`, note: `$x = ${tx(r.x)}$, $y = ${tx(r.y)}$: read off the back-substitution below` });
      const more = [intRow('\\operatorname{lcm}(a, b)', nt.lcm(a, b), { note: '$\\gcd \\cdot \\operatorname{lcm} = |ab|$' }), { label: '\\text{divisions}', value: String(r.rows.length) }];
      if (r.g === 1n && nt.abs(b) > 1n) more.push({ text: `Coprime, so $a$ is invertible mod $|b|$: $a^{-1} \\equiv ${tx(nt.mod(r.x, nt.abs(b)), 40)} \\pmod{${tx(nt.abs(b), 40)}}$.`, tone: 'ok' });
      rows.push({ group: 'More: lcm, inverse', rows: more });
    }
    const blocks = euclidBlocks(r);
    if (!r.rows.length && !zero) blocks.push(block(null, steps([[`\\gcd(${tx(a)}, 0) = ${tx(r.g)} = ${tp(a)} \\cdot ${tp(r.x)} + 0 \\cdot ${tp(r.y)}`, 'every integer divides 0']])));
    const draw = r.rows.length && r.rows[0].B > 0n ? (s) => drawEuclid(s, r) : null;
    const key = [
      { color: 'muted', text: 'Squares cut from the rectangle, one batch per row of the table (alternately shaded)' },
      { color: 'blue', text: `The smallest squares: side $\\gcd = ${tx(r.g, 30)}$, they fit exactly` },
    ];
    return { rows, blocks, draw, key, pub: { a: nt.plainInt(a), b: nt.plainInt(b), gcd: nt.plainInt(r.g), x: nt.plainInt(r.x), y: nt.plainInt(r.y), lcm: nt.plainInt(nt.lcm(a, b)), divisions: r.rows.length } };
  }

  // ---- linear congruence ----
  function doLin() {
    const a = get('la');
    const b = get('lb');
    const n = get('ln');
    if (n < 1n) throw new FieldError('The modulus $n$ must be at least 1.');
    const sol = nt.solveLinear(a, b, n);
    const eq = `${tx(a, 40)}\\,x \\equiv ${tx(b, 40)} \\pmod{${tx(n, 40)}}`;
    const rows = [];
    const items = [];
    if (sol.ar !== a || sol.br !== b) items.push([`${tx(sol.ar)}\\,x \\equiv ${tx(sol.br)} \\pmod{${tx(n)}}`, 'reduce $a$ and $b$ mod $n$']);
    items.push([`g = \\gcd(${tx(sol.ar)}, ${tx(n)}) = ${tx(sol.g)}`, sol.g === 1n ? '$a$ is invertible mod $n$' : 'a common factor of $a$ and $n$']);
    let inverseBlocks = [];
    const isInverse = sol.solvable && sol.g === 1n && sol.br === 1n % n;
    if (!sol.solvable) {
      items.push([`${tx(sol.g)} \\nmid ${tx(sol.br)}`, '$g$ divides $ax$ and $n$, so it divides $ax - kn = b$ for any solution; here it doesn\u2019t']);
      rows.push({ label: 'x', value: '\\text{no solution}', big: true, tone: 'bad', note: `$\\gcd(a, n) = ${tx(sol.g)}$ does not divide $b \\bmod n = ${tx(sol.br)}$${b === 1n || sol.br === 1n % n ? `, so $${tx(a, 30)}$ has no inverse mod $${tx(n, 30)}$` : ''}.` });
      rows.push({ label: '\\text{solve}', value: eq });
    } else {
      if (sol.g > 1n) items.push([`${tx(sol.a1)}\\,x \\equiv ${tx(sol.b1)} \\pmod{${tx(sol.m)}}`, `$g \\mid ${tx(sol.br)}$: divide everything by $${tx(sol.g)}$`]);
      const e = nt.egcd(sol.a1, sol.m);
      items.push([`${tx(sol.a1)}^{-1} \\equiv ${tx(sol.inv)} \\pmod{${tx(sol.m)}}`, sol.m === 1n ? 'everything is $\\equiv 0$ mod 1' : `extended Euclid: $${lin2(e.x, sol.a1, e.y, sol.m)} = 1$`]);
      items.push([`x \\equiv ${tx(sol.b1)} \\cdot ${tx(sol.inv)} \\equiv ${tx(sol.x0)} \\pmod{${tx(sol.m)}}`, 'multiply both sides by the inverse']);
      rows.push(intRow(isInverse ? `${tp(a)}^{-1} \\bmod ${tx(n, 30)}` : 'x \\equiv', sol.x0, { big: true, note: isInverse ? `the number that times $${tx(a, 30)}$ leaves remainder 1 mod $${tx(n, 30)}$` : sol.g === 1n ? `the only solution mod $${tx(n, 30)}$` : `mod $n/g = ${tx(sol.m, 30)}$, so ${sol.count} solutions mod $${tx(n, 30)}$` }));
      rows.push({ label: '\\text{solve}', value: eq });
      if (sol.g > 1n) {
        const list = nt.solutions(sol, 60);
        rows.push({ label: `\\text{all ${sol.count <= 60n ? sol.count : ''} mod } ${tx(n, 30)}`, valueHtml: `<span class="nt-list">${list.join(', ')}${sol.count > 60n ? `, \u2026 (${sol.count} in all)` : ''}</span>`, note: `$x = ${tx(sol.x0, 30)} + ${tx(sol.m, 30)}\\,t$` });
      }
      rows.push({ label: '\\text{check}', value: `${tx(sol.ar, 30)} \\cdot ${tx(sol.x0, 30)} = ${tx(sol.ar * sol.x0, 40)} \\equiv ${tx(nt.mod(sol.ar * sol.x0, n), 30)}`, tone: 'ok' });
      if (sol.m > 1n) inverseBlocks = euclidBlocks(e);
    }
    const blocks = [block('Steps', steps(items)), ...inverseBlocks];
    let draw = null;
    if (n >= 2n && n <= 72n) {
      const N = Number(n);
      const A = Number(sol.ar);
      const seq = [];
      const on = new Set();
      for (let x = 0; x < N; x++) {
        const v = (A * x) % N;
        if (x > 0 && v === 0) break;
        seq.push(v);
        on.add(v);
      }
      seq.push(0);
      const target = Number(sol.br);
      draw = (s) => {
        drawClock(s, n, seq, { on, blue: sol.solvable ? target : null, red: sol.solvable ? null : target });
        caption(s, sol.solvable ? `Steps of ${A} around ${N}: lands on ${target} after x = ${nt.solutions(sol, 4).join(', ')}${sol.count > 4n ? ', \u2026' : ''} steps.` : `Steps of ${A} around ${N} visit only multiples of ${sol.g}, never ${target}.`);
      };
    }
    const key = [
      { color: 'orange', mark: 'line', text: `The walk $0, a, 2a, \\dots$ mod $n$ in steps of $a = ${tx(sol.ar, 20)}$` },
      { color: 'ink', mark: 'dot', text: 'Residues the walk visits' },
      sol.solvable ? { color: 'blue', mark: 'dot', text: '$b$: reached after $x$ steps for each solution $x$' } : { color: 'red', mark: 'dot', text: '$b$: never reached, so no solution' },
    ];
    const pub = sol.solvable
      ? { a: nt.plainInt(a), b: nt.plainInt(b), n: nt.plainInt(n), gcd: nt.plainInt(sol.g), solvable: true, solution: nt.plainInt(sol.x0), modulus: nt.plainInt(sol.m), count: nt.plainInt(sol.count), solutions: nt.solutions(sol, 60).map(nt.plainInt), inverse: sol.g === 1n ? nt.plainInt(sol.inv) : null }
      : { a: nt.plainInt(a), b: nt.plainInt(b), n: nt.plainInt(n), gcd: nt.plainInt(sol.g), solvable: false, solution: null, modulus: null, count: 0, solutions: [], inverse: null };
    return { rows, blocks, draw, key, pub };
  }

  // ---- CRT ----
  function doCrt() {
    const list = get('sys');
    const r = nt.crt(list);
    const sysTex = `\\begin{cases} ${list.map(({ a, n }) => `x \\equiv ${tx(a, 30)} \\pmod{${tx(n, 30)}}`).join(' \\\\ ')} \\end{cases}`;
    const sysRow = { label: '\\text{system}', value: list.length <= 8 ? sysTex : `\\text{${list.length} congruences}` };
    const rows = [];
    if (!r.ok) {
      const { i, j, g } = r.conflict;
      const ci = list[i];
      const cj = list[j];
      rows.push({ label: 'x', value: '\\text{no solution}', big: true, tone: 'bad', note: `Lines ${i + 1} and ${j + 1} disagree: both moduli are multiples of $\\gcd(${tx(ci.n, 20)}, ${tx(cj.n, 20)}) = ${tx(g, 20)}$, but $${tx(ci.a, 20)} \\not\\equiv ${tx(cj.a, 20)} \\pmod{${tx(g, 20)}}$.` });
      rows.push(sysRow);
    } else {
      rows.push({ ...intRow('x \\equiv', r.x, { big: true }), note: `mod $${tx(r.L, 40)}$${r.coprime ? ', the product of the moduli: they are pairwise coprime, so the solution is unique mod their product' : ', the lcm of the moduli: they share factors but every pair agrees on them'}` });
      rows.push(sysRow);
      rows.push({ label: '\\text{all solutions}', value: `x = ${tx(r.x, 30)} + ${tx(r.L, 30)}\\,t,\\ t \\in \\mathbb Z` });
    }
    const blocks = [];
    if (r.classic) {
      const N = r.classic.N;
      blocks.push(
        block(
          `Construction: $N = ${tx(N, 40)}$, $\\ x = \\sum a_i N_i y_i$`,
          table(
            ['i', 'a_i', 'n_i', 'N_i = N/n_i', 'y_i \\equiv N_i^{-1}', 'a_i N_i y_i'],
            [
              ...r.classic.rows.map((row, i) => [String(i + 1), plain(row.a), plain(row.n), plain(row.Ni), plain(row.yi), plain(row.term)]),
              { cells: [{ text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: 'sum', cls: 'nt-op' }, plain(r.classic.sum)] },
              { cells: [{ text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: `mod N`, cls: 'nt-op' }, { text: plain(r.x), cls: 'is-hit' }] },
            ],
          ),
        ),
      );
    }
    if (r.merges.length) {
      const items = r.merges.map((m) => {
        const head = `x \\equiv ${tx(m.x, 30)} \\ (${tx(m.L, 30)}),\\ x \\equiv ${tx(m.a, 30)} \\ (${tx(m.n, 30)})`;
        if (!m.ok) return [`${head}:\\ ${tx(m.g, 30)} \\nmid ${tx(m.diff, 30)}`, `$\\gcd = ${tx(m.g, 30)}$ must divide the difference: inconsistent`];
        const lhs = m.g === 1n ? `${tx(m.L, 30)}\\,t \\equiv ${tx(m.diff, 30)} \\ (${tx(m.n, 30)})` : `${tx(m.L / m.g, 30)}\\,t \\equiv ${tx(m.diff / m.g, 30)} \\ (${tx(m.ng, 30)})`;
        return [`${head} \\;\\Rightarrow\\; ${lhs} \\;\\Rightarrow\\; t = ${tx(m.t, 30)} \\;\\Rightarrow\\; x \\equiv ${tx(m.x2, 30)} \\ (${tx(m.L2, 30)})`, `put $x = ${tx(m.x, 20)} + ${tx(m.L, 20)}\\,t$ into congruence ${m.k + 1}${m.g > 1n ? `, divide by $\\gcd = ${tx(m.g, 20)}$` : ''}`];
      });
      blocks.push(block(r.classic ? 'Or merge two at a time' : 'Merge two at a time', steps(items)));
    }
    let M = 1n;
    for (const c of list) M = nt.lcm(M, c.n);
    const draw = M >= 2n && M <= 120n && list.length <= 10 ? (s) => {
      drawCRT(s, list, Number(M));
      caption(s, r.ok ? `Solutions (blue) repeat every ${M}: x = ${r.x}, ${r.x + r.L}${r.x + 2n * r.L < M ? ', \u2026' : ''}` : 'No column is marked in every row: the system has no solution.');
    } : null;
    const key = [
      { color: 'ink', mark: 'dot', text: 'The $x$ that satisfy that row\u2019s congruence' },
      { color: 'blue', text: 'A column marked in every row: a solution' },
    ];
    const pub = r.ok ? { solvable: true, solution: nt.plainInt(r.x), modulus: nt.plainInt(r.L), coprime: r.coprime } : { solvable: false, solution: null, modulus: null, coprime: false };
    return { rows, blocks, draw, key, pub };
  }

  // ---- powers ----
  function doPow() {
    const a = get('pa');
    const k = get('pk');
    const n = get('pn');
    if (n < 1n) throw new FieldError('The modulus $n$ must be at least 1.');
    const r = nt.powmod(a, k, n);
    const head = `${tp(a, 30)}^{${tx(k, 30)}} \\bmod ${tx(n, 30)}`;
    const base = { base: nt.plainInt(a), exponent: nt.plainInt(k), n: nt.plainInt(n) };
    if (r.noInverse) return { rows: [{ label: head, value: '\\text{undefined}', big: true, tone: 'bad', note: `A negative power needs $a^{-1}$ mod $n$, and $\\gcd(${tx(a, 20)}, ${tx(n, 20)}) = ${tx(nt.gcd(a, n), 20)} \\ne 1$.` }], draw: null, pub: { ...base, result: null, order: null } };
    const e = k < 0n ? -k : k;
    const rows = [intRow(head, r.value, { big: true, note: `${r.inverted ? `$(a^{-1})^{${tx(e, 20)}}$ reduced mod $${tx(n, 20)}$` : `the remainder of $${tp(a, 20)}^{${tx(k, 20)}}$ on division by $${tx(n, 20)}$`}${e > 1n ? `, found with ${r.mults} multiplications instead of $${tx(e - 1n, 30)}$` : ''}` })];
    if (r.inverted) rows.push(intRow(`${tp(a, 30)}^{-1} \\bmod ${tx(n, 30)}`, r.base, { note: `then raise it to $${tx(e, 30)}$` }));
    const more = [];
    if (e > 0n) {
      const bin = e.toString(2);
      more.push({ label: '\\text{exponent in binary}', valueHtml: `<span class="nt-long">${bin.length > 200 ? `${bin.slice(0, 90)}\u2026${bin.slice(-90)}` : bin}</span><span class="nt-digits">${bin.length} bits, ${[...bin].filter((c) => c === '1').length} ones</span>` });
      more.push({ label: '\\text{multiplications}', value: `${r.mults}`, note: e > 1n ? `instead of $${tx(e - 1n, 30)}$ one at a time` : '' });
    }
    let ordV = null;
    const coprime = nt.gcd(a, n) === 1n;
    if (n > 1n && coprime && nt.bits(n) <= 128) {
      const f = nt.factor(n);
      if (f.complete) {
        const ph = nt.phi(f.factors);
        const ord = nt.order(nt.mod(a, n), n);
        ordV = ord;
        if (ord !== null) more.push(intRow(`\\text{order of } ${tx(nt.mod(a, n), 20)}`, ord, { note: `divides $\\varphi(${tx(n, 20)}) = ${tx(ph, 30)}$; so $a^{k} \\equiv a^{k \\bmod ${tx(ord, 20)}} = a^{${tx(nt.mod(k, ord), 20)}}$` }));
        if (f.factors.length === 1 && f.factors[0][1] === 1) rows.push({ text: `$${tx(n, 30)}$ is prime, so Fermat says $a^{${tx(n - 1n, 30)}} \\equiv 1$ for every $a$ it doesn\u2019t divide.`, tone: 'ok' });
        else if (k === n - 1n && r.value === 1n) rows.push({ text: `$a^{n-1} \\equiv 1$ even though $${tx(n, 30)}$ is composite: a Fermat liar${f.factors.length >= 2 && f.factors.every(([p, ex]) => ex === 1 && (n - 1n) % (p - 1n) === 0n) ? ` (and $${tx(n, 20)}$ is a Carmichael number)` : ''}.`, tone: 'warn' });
      }
    }
    if (more.length) rows.push({ group: 'More: binary exponent, order', rows: more });
    const blocks = [];
    if (r.rows.length) {
      blocks.push(
        block(
          'Repeated squaring (right to left over the bits)',
          table(
            ['i', 'k_i', `${r.inverted ? 'a^{-1}' : 'a'}^{2^i} \\bmod n`, '\\text{result so far}'],
            r.rows.map((row) => [String(row.i), { text: String(row.bit), cls: row.bit ? 'is-t' : 'is-f' }, plain(row.sq), { text: plain(row.acc), cls: row.bit ? 'is-hit' : 'is-f' }]),
          ),
        ),
      );
    }
    let draw = null;
    if (n >= 2n && n <= 72n) {
      const N = Number(n);
      const A = Number(nt.mod(r.inverted ? r.base : a, n));
      const seen = new Map();
      const seq = [];
      let v = 1 % N;
      while (!seen.has(v)) {
        seen.set(v, seq.length);
        seq.push(v);
        v = (v * A) % N;
      }
      const tail = seen.get(v);
      const period = seq.length - tail;
      seq.push(v);
      draw = (s) => {
        drawClock(s, n, seq, { on: new Set(seq), blue: Number(r.value) });
        const walk = seq.length <= 14 ? `${seq.join(' \u2192 ')}` : `${seq.slice(0, 8).join(' \u2192 ')} \u2192 \u2026`;
        caption(s, tail === 0 ? `Powers of ${A}: ${walk} (period ${period})` : `Powers of ${A}: ${walk}, a cycle of length ${period} after ${tail} step${tail > 1 ? 's' : ''}`);
      };
    }
    const key = [
      { color: 'orange', mark: 'line', text: 'The powers $1, a, a^2, \\dots$ mod $n$ in order' },
      { color: 'ink', mark: 'dot', text: 'Residues that are a power of $a$' },
      { color: 'blue', mark: 'dot', text: `The answer $a^k \\bmod n = ${tx(r.value, 20)}$` },
    ];
    return { rows, blocks, draw, key, pub: { ...base, result: nt.plainInt(r.value), order: ordV === null ? null : nt.plainInt(ordV) } };
  }

  // ---- factor ----
  function doFact() {
    const n = get('fn');
    const N = form.get('N');
    const spf = nt.smallestFactors(N);
    sievePrimes = [];
    for (let p = 2; p * p <= N; p++) if (spf[p] === p) sievePrimes.push(p);
    const st = form.field('stage');
    const wasDone = st.value >= Number(st.input.max);
    st.input.max = sievePrimes.length;
    st.set(wasDone ? sievePrimes.length : Math.min(st.value, sievePrimes.length));
    const k = st.value;
    const draw = (s) => drawSieve(s, N, spf, sievePrimes, k, n);
    const key = [
      { color: 'blue', text: 'Prime (nothing crossed it out)' },
      { color: 'orange', text: k > 0 && k <= sievePrimes.length ? `Crossed out at this step: multiples of ${sievePrimes[k - 1]}` : 'Crossed out at the current step' },
      { color: 'muted', text: 'Crossed out at an earlier step' },
      BigInt(N) >= n && n >= 1n && { color: 'ink', mark: 'line', text: `Outlined: your $n = ${tx(n, 20)}$` },
    ];

    if (n === 0n) return { rows: [{ label: '0', value: '\\text{no factorization}', big: true, tone: 'bad', note: '0 is divisible by every integer.' }], draw, key, pub: { n: 0, factors: null, prime: false, complete: false, tau: null, sigma: null, phi: null } };
    const m = nt.abs(n);
    const f = nt.factor(n, { budget: deep === n.toString() ? 2000000 : 20000 });
    const rows = [];
    const sign = n < 0n ? '-1 \\cdot ' : '';
    const restTex = f.rest.map((c) => `\\underbrace{${tx(c, 40)}}_{\\text{composite}}`);
    const pr = nt.isPrime(m);
    const count = f.factors.reduce((s2, [, e]) => s2 + e, 0);
    const reading = m === 1n ? '1 is neither prime nor composite' : pr.prime ? `${pr.proven ? 'prime' : 'probably prime'}: no factors but itself and 1` : f.complete ? `composite: ${count} prime factors counted with repetition, ${f.factors.length} distinct` : 'composite, only partly factored';
    rows.push({ label: tx(n, 40), value: `${n === 1n || n === -1n ? (n < 0n ? '-1' : '1') : sign + [factTex(f.factors), ...restTex].filter((t) => t !== '1' || !restTex.length).join(' \\cdot ')}`, big: true, tone: pr.prime && m > 1n ? 'ok' : undefined, note: reading });
    const blocks = [];
    let pub = { n: nt.plainInt(n), factors: f.complete ? f.factors.map(([p, e]) => [nt.plainInt(p), e]) : null, prime: m > 1n && pr.prime, complete: f.complete, tau: null, sigma: null, phi: null };
    if (m > 1n && pr.prime && !pr.proven) rows.push({ text: 'Miller\u2013Rabin with 8 bases: a composite gets through with probability under $4^{-8}$, and none is known that passes.' });
    if (!f.complete) {
      rows.push({ text: `The quick search couldn\u2019t split the composite part${f.rest.length > 1 ? 's' : ''} (${f.rest.map((c) => `${digits(c)} digits`).join(', ')}): no small factor, and Pollard\u2019s rho ran out of steps.`, tone: 'warn' });
      if (deep !== n.toString()) {
        const btn = el('button', { type: 'button', class: 'lab-chip', text: 'Search longer (can take a few seconds)' });
        btn.addEventListener('click', () => {
          deep = n.toString();
          btn.disabled = true;
          btn.textContent = 'Searching\u2026';
          setTimeout(() => form.fire(), 30);
        });
        blocks.push(el('div', { class: 'nt-block nt-actions' }, btn));
      }
    } else if (m > 1n) {
      const fs = f.factors;
      const t = nt.tau(fs);
      const sg = nt.sigma(fs);
      const ph = nt.phi(fs);
      rows.push(intRow('\\varphi(n)', ph, { note: `residues mod $n$ coprime to $n$${fs.length ? `: $\\prod p^{e-1}(p - 1) = ${fs.map(([p, e]) => (e > 2 ? `${tx(p)}^{${e - 1}}` : e === 2 ? tx(p) : '') + `(${tx(p)} - 1)`).join(' \\cdot ')}$` : ''}` }));
      const ds = nt.divisors(fs, 400);
      rows.push({
        group: 'More: divisors, $\\tau$, $\\sigma$',
        rows: [
          intRow('\\tau(n)', t, { note: fs.length ? `$${fs.map(([, e]) => `(${e}+1)`).join('')}$ divisors` : '' }),
          intRow('\\sigma(n)', sg, { note: `sum of divisors; $\\sigma(n) - n = ${tx(sg - m, 30)}$ so $n$ is ${nt.kind(m, sg)}` }),
          ds ? { label: '\\text{divisors}', valueHtml: `<span class="nt-list">${ds.join(', ')}</span>` } : { label: '\\text{divisors}', value: `\\text{${t} of them (too many to list)}` },
          f.probable.length && { text: `Factors marked prime by Miller\u2013Rabin only (probable primes): ${f.probable.map((p) => `${digits(p)} digits`).join(', ')}.` },
        ],
      });
      pub = { ...pub, tau: nt.plainInt(t), sigma: nt.plainInt(sg), phi: nt.plainInt(ph) };
    }
    if (m >= 5n && m % 2n === 1n && nt.bits(m) <= 128) {
      const mr = nt.millerRabin(m, nt.MR_BASES.filter((b) => b < m - 1n));
      const show = (v) => (v === m - 1n ? '\u22121' : plain(v, 24));
      blocks.push(
        block(
          `Miller\u2013Rabin: $n - 1 = 2^{${mr.s}} \\cdot ${tx(mr.d, 40)}$`,
          table(
            ['a', 'a^d,\\ a^{2d},\\ \\dots \\pmod n', '\\text{verdict}'],
            mr.trace.map((t) => [plain(t.a), { text: t.seq.map(show).join(' \u2192 '), cls: 'nt-l' }, { text: t.witness ? 'witness: composite' : 'passes', cls: t.witness ? 'is-hit' : 'is-t' }]),
          ),
        ),
      );
    }
    return { rows, blocks, draw, key, pub };
  }

  return () => fig.destroy();
}
