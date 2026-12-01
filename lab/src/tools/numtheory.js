/**
 * Number theory workbench on exact integers (BigInt, any size up to about 1200 digits): gcd with the extended
 * Euclidean algorithm and its back-substitution, linear congruences and inverses, the Chinese remainder theorem
 * (coprime or not), fast modular exponentiation, and factorization with divisors, φ, σ, Miller–Rabin and a sieve.
 * Each mode shows its work as a step table and, when the numbers are small enough to see, a picture.
 */
import { el, svg } from '../../../lectern/src/core/dom.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { C, FILL } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, math } from '../ui.js';
import * as nt from '../math/numtheory.js';

const MODES = [
  ['gcd', 'gcd'],
  ['lin', '$ax \\equiv b$'],
  ['crt', 'CRT'],
  ['pow', '$a^k \\bmod n$'],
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
    ['The algorithm', 'Divide, keep the remainder, repeat: $\\gcd(a, b) = \\gcd(b, a \\bmod b)$, because anything dividing two of $a$, $b$, $r = a - qb$ divides the third. The last nonzero remainder is the gcd.'],
    ['Back-substitution', 'Read the table bottom-up: write the gcd from the last useful row, then replace each remainder by the row that made it. What is left is $ax + by = \\gcd(a, b)$, Bézout\u2019s identity.'],
    ['The picture', 'Tile an $a \\times b$ rectangle with the largest squares that fit, then the leftover strip, and so on. Each row of the table is one batch of squares; the smallest square, the one that fits exactly, has side $\\gcd(a, b)$.'],
  ],
  lin: [
    ['When it has solutions', '$ax \\equiv b \\pmod n$ is solvable exactly when $g = \\gcd(a, n)$ divides $b$, and then it has $g$ solutions mod $n$, spaced $n/g$ apart.'],
    ['How to solve it', 'Divide everything by $g$, find $(a/g)^{-1}$ mod $n/g$ with the extended Euclidean algorithm, and multiply. With $b = 1$ and $g = 1$ this is the modular inverse.'],
    ['The picture', 'Walk around a clock of $n$ hours in steps of $a$. The walk visits only the multiples of $g$; it lands on $b$ (blue) after $x$ steps for each solution $x$, or never (red).'],
  ],
  crt: [
    ['Coprime moduli', 'With pairwise coprime moduli there is exactly one solution mod $N = n_1 n_2 \\cdots$: $x = \\sum a_i N_i y_i$ with $N_i = N/n_i$ and $y_i \\equiv N_i^{-1} \\pmod{n_i}$, since $N_i y_i$ is $1$ mod $n_i$ and $0$ mod the others.'],
    ['Any moduli', 'Merging two at a time works always: $x \\equiv a \\pmod L$ and $x \\equiv a\' \\pmod n$ agree iff $\\gcd(L, n)$ divides $a\' - a$, and then combine into one congruence mod $\\operatorname{lcm}(L, n)$. A system is solvable iff every pair agrees.'],
    ['The picture', 'Each row marks the $x$ that satisfy one congruence. A column marked in every row is a solution (blue); the pattern repeats with period $\\operatorname{lcm}$ of the moduli.'],
  ],
  pow: [
    ['Repeated squaring', 'Square $a$ over and over ($a, a^2, a^4, a^8, \\dots$ mod $n$) and multiply together the squares where $k$ has a 1 bit. That takes about $2\\log_2 k$ multiplications instead of $k - 1$, so $k = 10^{100}$ is instant.'],
    ['Euler and Fermat', 'If $\\gcd(a, n) = 1$ then $a^{\\varphi(n)} \\equiv 1$, so exponents only matter mod the order of $a$, which divides $\\varphi(n)$. For prime $p$, $a^{p-1} \\equiv 1$; Carmichael numbers like $561$ fool this test for every coprime $a$.'],
    ['The picture', 'The powers $1, a, a^2, \\dots$ mod $n$ walk around the clock of residues and fall into a cycle. Its length is the order of $a$ when $a$ is coprime to $n$; the answer $a^k$ is blue.'],
  ],
  fact: [
    ['Factoring', 'Trial division by the primes up to 1000, then Miller\u2013Rabin to recognise primes and Pollard\u2019s rho (Brent\u2019s version) to split what is left. Factoring is hard in general: products of two large primes are what RSA relies on.'],
    ['From the factorization', 'With $n = \\prod p_i^{e_i}$: $\\tau(n) = \\prod (e_i + 1)$ divisors, $\\sigma(n) = \\prod \\frac{p_i^{e_i+1} - 1}{p_i - 1}$ their sum, and $\\varphi(n) = \\prod p_i^{e_i - 1}(p_i - 1)$ residues coprime to $n$.'],
    ['The sieve', 'Eratosthenes: cross out the multiples of each prime $p$ starting at $p^2$ (smaller multiples are already gone). After every prime up to $\\sqrt N$, what is left is exactly the primes. Slide the step to watch it; your $n$ is outlined when it is on the grid.'],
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

/** A text field read by `parse` (BigInt expressions by default) with a live preview; form.get(name) returns the value. */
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
  s.svgMob(g);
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
  s.svgMob(g);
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
  s.svgMob(g);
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
  s.svgMob(g);
  const capText = k === 0 ? `Numbers 1 to ${N}: nothing crossed out yet.` : done ? `Done: every prime up to $\\sqrt{${N}}$ has crossed out its multiples, so what is left is prime.` : `Crossing out multiples of ${p} from $${p}^2 = ${p * p}$; everything left below $${next}^2 = ${next * next}$ is prime.`;
  caption(s, capText);
}

// ---------------------------------------------------------------- the tool

export function render(page) {
  const link = el('link', { rel: 'stylesheet', href: 'css/numtheory.css' });
  document.head.append(link);
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Number theory picture' });
  let sievePrimes = [];
  let deep = null; // the n (as a string) for which a longer factor search was asked
  let shownMode = null;

  form.choice('mode', { label: 'Tool', options: MODES, value: 'gcd' });
  const boxes = {};
  const fieldsOf = { gcd: ['ga', 'gb'], lin: ['la', 'lb', 'ln'], crt: ['sys'], pow: ['pa', 'pk', 'pn'], fact: ['fn', 'N', 'stage'] };

  boxes.gcd = form.presets('Examples', PRESETS.gcd).box;
  intField(form, 'ga', { label: '$a$', value: '240' });
  intField(form, 'gb', { label: '$b$', value: '46' });

  boxes.lin = form.presets('Examples', PRESETS.lin).box;
  intField(form, 'la', { label: '$a$ in $ax \\equiv b \\pmod n$', value: '4' });
  intField(form, 'lb', { label: '$b$', value: '5' });
  intField(form, 'ln', { label: 'modulus $n$', value: '9' });

  boxes.crt = form.presets('Examples', PRESETS.crt).box;
  intField(form, 'sys', {
    label: 'Congruences $x \\equiv a \\pmod n$, one per line',
    value: PRESETS.crt[0].values.sys,
    lines: 5,
    placeholder: '2 mod 3',
    parse: nt.readCongruences,
    preview: (list) => math(list.length > 6 ? `\\text{${list.length} congruences}` : list.map(({ a, n }) => `x \\equiv ${tx(a, 20)} \\pmod{${tx(n, 20)}}`).join(',\\quad ')),
  });

  boxes.pow = form.presets('Examples', PRESETS.pow).box;
  intField(form, 'pa', { label: 'base $a$', value: '7' });
  intField(form, 'pk', { label: 'exponent $k$', value: '13' });
  intField(form, 'pn', { label: 'modulus $n$', value: '11' });

  boxes.fact = form.presets('Examples', PRESETS.fact).box;
  intField(form, 'fn', { label: '$n$', value: '360' });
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
      results(page.results, [{ text: known ? err.message : `Can\u2019t compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    results(page.results, out.rows);
    page.results.append(...(out.blocks ?? []).filter(Boolean));
    page.figure.hidden = !out.draw;
    if (out.draw) fig.build((s) => (out.draw(s), {}));
  }

  // ---- gcd ----
  function doGcd() {
    const a = form.get('ga');
    const b = form.get('gb');
    const r = nt.egcd(a, b);
    const rows = [intRow('\\gcd(a, b)', r.g, { big: true })];
    if (a === 0n && b === 0n) rows.push({ text: 'Every integer divides 0, so $\\gcd(0, 0)$ is taken to be 0.' });
    else {
      rows.push({ label: '\\text{Bézout}', value: `${tp(a)} \\cdot ${tp(r.x)} + ${tp(b)} \\cdot ${tp(r.y)} = ${tx(r.g)}`, note: `$x = ${tx(r.x)}$, $y = ${tx(r.y)}$` });
      rows.push(intRow('\\operatorname{lcm}(a, b)', nt.lcm(a, b), { note: '$\\gcd \\cdot \\operatorname{lcm} = |ab|$' }));
      if (r.g === 1n && nt.abs(b) > 1n) rows.push({ text: `Coprime, so $a$ is invertible mod $|b|$: $a^{-1} \\equiv ${tx(nt.mod(r.x, nt.abs(b)), 40)} \\pmod{${tx(nt.abs(b), 40)}}$.`, tone: 'ok' });
      rows.push({ label: '\\text{divisions}', value: String(r.rows.length) });
    }
    const blocks = euclidBlocks(r);
    if (!r.rows.length && !(a === 0n && b === 0n)) blocks.push(block(null, steps([[`\\gcd(${tx(a)}, 0) = ${tx(r.g)} = ${tp(a)} \\cdot ${tp(r.x)} + 0 \\cdot ${tp(r.y)}`, 'every integer divides 0']])));
    const draw = r.rows.length && r.rows[0].B > 0n ? (s) => drawEuclid(s, r) : null;
    return { rows, blocks, draw };
  }

  // ---- linear congruence ----
  function doLin() {
    const a = form.get('la');
    const b = form.get('lb');
    const n = form.get('ln');
    if (n < 1n) throw new FieldError('The modulus $n$ must be at least 1.');
    const sol = nt.solveLinear(a, b, n);
    const eq = `${tx(a, 40)}\\,x \\equiv ${tx(b, 40)} \\pmod{${tx(n, 40)}}`;
    const rows = [{ label: '\\text{solve}', value: eq }];
    const items = [];
    if (sol.ar !== a || sol.br !== b) items.push([`${tx(sol.ar)}\\,x \\equiv ${tx(sol.br)} \\pmod{${tx(n)}}`, 'reduce $a$ and $b$ mod $n$']);
    items.push([`g = \\gcd(${tx(sol.ar)}, ${tx(n)}) = ${tx(sol.g)}`, sol.g === 1n ? '$a$ is invertible mod $n$' : 'a common factor of $a$ and $n$']);
    let inverseBlocks = [];
    if (!sol.solvable) {
      items.push([`${tx(sol.g)} \\nmid ${tx(sol.br)}`, '$g$ divides $ax$ and $n$, so it divides $ax - kn = b$ for any solution; here it doesn\u2019t']);
      rows.push({ text: `No solutions: $\\gcd(a, n) = ${tx(sol.g)}$ does not divide $b \\bmod n = ${tx(sol.br)}$.`, tone: 'bad' });
      if (b === 1n || sol.br === 1n % n) rows.push({ text: `So $${tx(a, 30)}$ has no inverse mod $${tx(n, 30)}$.`, tone: 'bad' });
    } else {
      if (sol.g > 1n) items.push([`${tx(sol.a1)}\\,x \\equiv ${tx(sol.b1)} \\pmod{${tx(sol.m)}}`, `$g \\mid ${tx(sol.br)}$: divide everything by $${tx(sol.g)}$`]);
      const e = nt.egcd(sol.a1, sol.m);
      items.push([`${tx(sol.a1)}^{-1} \\equiv ${tx(sol.inv)} \\pmod{${tx(sol.m)}}`, sol.m === 1n ? 'everything is $\\equiv 0$ mod 1' : `extended Euclid: $${lin2(e.x, sol.a1, e.y, sol.m)} = 1$`]);
      items.push([`x \\equiv ${tx(sol.b1)} \\cdot ${tx(sol.inv)} \\equiv ${tx(sol.x0)} \\pmod{${tx(sol.m)}}`, 'multiply both sides by the inverse']);
      const isInverse = sol.g === 1n && sol.br === 1n % n;
      rows.push(intRow(isInverse ? `${tp(a)}^{-1} \\bmod ${tx(n, 30)}` : 'x', sol.x0, { big: true, note: sol.g === 1n ? 'the only solution mod $n$' : `mod $n/g = ${tx(sol.m, 30)}$` }));
      if (sol.g > 1n) {
        const list = nt.solutions(sol, 60);
        rows.push({ label: `\\text{all ${sol.count <= 60n ? sol.count : ''} mod } ${tx(n, 30)}`, valueHtml: `<span class="nt-list">${list.join(', ')}${sol.count > 60n ? `, \u2026 (${sol.count} in all)` : ''}</span>`, note: `$x = ${tx(sol.x0, 30)} + ${tx(sol.m, 30)}\\,t$` });
      }
      rows.push({ label: '\\text{check}', value: `${tx(sol.ar, 30)} \\cdot ${tx(sol.x0, 30)} = ${tx(sol.ar * sol.x0, 40)} \\equiv ${tx(nt.mod(sol.ar * sol.x0, n), 30)}`, tone: 'ok' });
      if (sol.m > 1n) inverseBlocks = euclidBlocks(e);
    }
    const blocks = [block('Steps', steps(items)), ...inverseBlocks.map((bk) => bk)];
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
    return { rows, blocks, draw };
  }

  // ---- CRT ----
  function doCrt() {
    const list = form.get('sys');
    const r = nt.crt(list);
    const sysTex = `\\begin{cases} ${list.map(({ a, n }) => `x \\equiv ${tx(a, 30)} \\pmod{${tx(n, 30)}}`).join(' \\\\ ')} \\end{cases}`;
    const rows = [{ label: '\\text{system}', value: list.length <= 8 ? sysTex : `\\text{${list.length} congruences}` }];
    if (!r.ok) {
      const { i, j, g } = r.conflict;
      const ci = list[i];
      const cj = list[j];
      rows.push({ text: `No solution. Lines ${i + 1} and ${j + 1} disagree: both moduli are multiples of $\\gcd(${tx(ci.n, 20)}, ${tx(cj.n, 20)}) = ${tx(g, 20)}$, but $${tx(ci.a, 20)} \\not\\equiv ${tx(cj.a, 20)} \\pmod{${tx(g, 20)}}$.`, tone: 'bad' });
    } else {
      rows.push({ ...intRow('x \\equiv', r.x, { big: true }), note: `mod $${tx(r.L, 40)}$${r.coprime ? ' (the product of the moduli)' : ' (the lcm of the moduli)'}` });
      rows.push({ label: '\\text{all solutions}', value: `x = ${tx(r.x, 30)} + ${tx(r.L, 30)}\\,t,\\ t \\in \\mathbb Z` });
      rows.push({ text: r.coprime ? 'The moduli are pairwise coprime, so the solution is unique mod their product.' : 'Not all moduli are coprime, but every pair agrees on their common factor, so solutions exist (unique mod the lcm).', tone: 'ok' });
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
              { cls: undefined, cells: [{ text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: '', cls: 'nt-op' }, { text: 'sum', cls: 'nt-op' }, plain(r.classic.sum)] },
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
    return { rows, blocks, draw };
  }

  // ---- powers ----
  function doPow() {
    const a = form.get('pa');
    const k = form.get('pk');
    const n = form.get('pn');
    if (n < 1n) throw new FieldError('The modulus $n$ must be at least 1.');
    const r = nt.powmod(a, k, n);
    const head = `${tp(a, 30)}^{${tx(k, 30)}} \\bmod ${tx(n, 30)}`;
    if (r.noInverse) return { rows: [{ label: head, value: '\\text{undefined}' }, { text: `A negative power needs $a^{-1}$ mod $n$, and $\\gcd(${tx(a, 20)}, ${tx(n, 20)}) = ${tx(nt.gcd(a, n), 20)} \\ne 1$.`, tone: 'bad' }], draw: null };
    const rows = [intRow(head, r.value, { big: true })];
    const e = k < 0n ? -k : k;
    if (r.inverted) rows.push(intRow(`${tp(a, 30)}^{-1} \\bmod ${tx(n, 30)}`, r.base, { note: `then raise it to $${tx(e, 30)}$` }));
    if (e > 0n) {
      const bin = e.toString(2);
      rows.push({ label: '\\text{exponent in binary}', valueHtml: `<span class="nt-long">${bin.length > 200 ? `${bin.slice(0, 90)}\u2026${bin.slice(-90)}` : bin}</span><span class="nt-digits">${bin.length} bits, ${[...bin].filter((c) => c === '1').length} ones</span>` });
      rows.push({ label: '\\text{multiplications}', value: `${r.mults}`, note: e > 1n ? `instead of $${tx(e - 1n, 30)}$ one at a time` : '' });
    }
    const coprime = nt.gcd(a, n) === 1n;
    if (n > 1n && coprime && nt.bits(n) <= 128) {
      const f = nt.factor(n);
      if (f.complete) {
        const ph = nt.phi(f.factors);
        const ord = nt.order(nt.mod(a, n), n);
        if (ord !== null) rows.push(intRow(`\\text{order of } ${tx(nt.mod(a, n), 20)}`, ord, { note: `divides $\\varphi(${tx(n, 20)}) = ${tx(ph, 30)}$; so $a^{k} \\equiv a^{k \\bmod ${tx(ord, 20)}} = a^{${tx(nt.mod(k, ord), 20)}}$` }));
        if (f.factors.length === 1 && f.factors[0][1] === 1) rows.push({ text: `$${tx(n, 30)}$ is prime, so Fermat says $a^{${tx(n - 1n, 30)}} \\equiv 1$ for every $a$ it doesn\u2019t divide.`, tone: 'ok' });
        else if (k === n - 1n && r.value === 1n) rows.push({ text: `$a^{n-1} \\equiv 1$ even though $${tx(n, 30)}$ is composite: a Fermat liar${f.factors.length >= 2 && f.factors.every(([p, ex]) => ex === 1 && (n - 1n) % (p - 1n) === 0n) ? ` (and $${tx(n, 20)}$ is a Carmichael number)` : ''}.`, tone: 'warn' });
      }
    }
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
    return { rows, blocks, draw };
  }

  // ---- factor ----
  function doFact() {
    const n = form.get('fn');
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

    if (n === 0n) return { rows: [{ text: '0 is divisible by every integer, so it has no prime factorization.', tone: 'bad' }], draw };
    const m = nt.abs(n);
    const f = nt.factor(n, { budget: deep === n.toString() ? 2000000 : 20000 });
    const rows = [];
    const sign = n < 0n ? '-1 \\cdot ' : '';
    const restTex = f.rest.map((c) => `\\underbrace{${tx(c, 40)}}_{\\text{composite}}`);
    rows.push({ label: tx(n, 40), value: `${n === 1n || n === -1n ? (n < 0n ? '-1' : '1') : sign + [factTex(f.factors), ...restTex].filter((t) => t !== '1' || !restTex.length).join(' \\cdot ')}`, big: true, note: m === 1n ? '1 is neither prime nor composite' : '' });
    const pr = nt.isPrime(m);
    if (m > 1n) rows.push({ label: '\\text{prime?}', value: pr.prime ? (pr.proven ? '\\text{prime}' : '\\text{probably prime}') : '\\text{composite}', tone: pr.prime ? 'ok' : undefined, note: pr.prime && !pr.proven ? 'Miller\u2013Rabin with 8 bases: a composite gets through with probability under $4^{-8}$, and none is known that passes' : pr.prime && m >= 1000000n ? 'Miller\u2013Rabin with the first 13 prime bases is a proof below $3.3 \\times 10^{24}$' : '' });
    const blocks = [];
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
      rows.push(intRow('\\tau(n)', t, { note: fs.length ? `$${fs.map(([, e]) => `(${e}+1)`).join('')}$ divisors` : '' }));
      rows.push(intRow('\\sigma(n)', sg, { note: `sum of divisors; $\\sigma(n) - n = ${tx(sg - m, 30)}$ so $n$ is ${nt.kind(m, sg)}` }));
      rows.push(intRow('\\varphi(n)', ph, { note: `residues mod $n$ coprime to $n$${fs.length ? `: $n\\prod(1 - 1/p)$` : ''}` }));
      const ds = nt.divisors(fs, 400);
      rows.push(ds ? { label: '\\text{divisors}', valueHtml: `<span class="nt-list">${ds.join(', ')}</span>` } : { label: '\\text{divisors}', value: `\\text{${t} of them (too many to list)}` });
      if (f.probable.length) rows.push({ text: `Factors marked prime by Miller\u2013Rabin only (probable primes): ${f.probable.map((p) => `${digits(p)} digits`).join(', ')}.` });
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
    return { rows, blocks, draw };
  }

  return () => {
    fig.destroy();
    link.remove();
  };
}
