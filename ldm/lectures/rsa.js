/**
 * Fast exponentiation and RSA (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   bases          place value in base 2: (101101)₂ read off as a sum of powers of two; the general base-b formula
 *   to-base        decimal to octal by repeated division (chmod 755); each octal digit is three permission bits
 *   hex            binary ↔ hex in groups of four bits; how many digits n needs in base b (⌊log_b n⌋ + 1)
 *   blanks-bases   binary to decimal, decimal to base 3, binary to hex, bits needed for 5000
 *   squaring       3^13 from the binary expansion of 13: three squarings and two products instead of twelve
 *   fast-modexp    the iterative loop for x^y mod n, traced as a table on 3^13 mod 17
 *   crypto         Alice, Bob and Eve; plaintext, ciphertext, encryption, decryption, key; letters as numbers
 *   wo-modexp      x^y mod n by repeated squaring (generate)
 *   symmetric      a shift cipher with a shared key: encrypt and decrypt "OK"; its two weak spots
 *   rsa-keys       Bob's keys from p = 7, q = 13: N, φ, e, d; publish (N, e); the trap of inverting mod N
 *   rsa-run        Alice encrypts "OK"; Bob decrypts 76 with d = 29 by repeated squaring; why factoring matters
 *   wo-rsa         decrypt an RSA ciphertext from p, q, e (generate)
 *   explain-rsa    repeated squaring, the key recipe, and why publishing (N, e) is safe
 *   recap          the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- number theory (pure)

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
/** Multiplicative inverse of a mod m by the extended Euclidean algorithm (requires gcd(a, m) = 1). */
const inverse = (a, m) => {
  let [r0, r1, t0, t1] = [m, a % m, 0, 1];
  while (r1 !== 0) {
    const q = Math.floor(r0 / r1);
    [r0, r1, t0, t1] = [r1, r0 - q * r1, t1, t0 - q * t1];
  }
  if (r0 !== 1) throw new Error(`rsa: ${a} has no inverse mod ${m}`);
  return ((t0 % m) + m) % m;
};
/** Repeated division of n by b: one row per division, remainders are the digits from the right. */
const divisions = (n, b) => {
  const rows = [];
  for (let v = n; v > 0; v = Math.floor(v / b)) rows.push({ n: v, q: Math.floor(v / b), r: v % b });
  return rows;
};
const toBase = (n, b) => divisions(n, b).map((d) => DIGITS[d.r]).reverse().join('');
/** The iterative fast modular exponentiation loop: one row per iteration (y at its start, its low bit, p and s after). */
function fastTrace(x, y, n) {
  let [p, s] = [1, x % n];
  const rows = [];
  while (y > 0) {
    const bit = y % 2;
    const row = { y, bit, pIn: p, sIn: s };
    if (bit === 1) p = (p * s) % n;
    s = (s * s) % n;
    rows.push({ ...row, p, s });
    y = Math.floor(y / 2);
  }
  return { start: { p: 1, s: x % n }, rows, result: p };
}
const modPow = (x, y, n) => fastTrace(x, y, n).result;
/** Slow check: multiply y times. */
const slowPow = (x, y, n) => {
  let p = 1;
  for (let i = 0; i < y; i++) p = (p * x) % n;
  return p;
};
const check = (ok, what) => {
  if (!ok) throw new Error(`rsa: ${what}`);
};
const fmtNum = (v) => String(v);

// bases: reading a binary numeral
const BIN = '101101';
const BIN_VAL = parseInt(BIN, 2);
const BIN_TERMS = [...BIN].map((d, i) => (d === '1' ? 2 ** (BIN.length - 1 - i) : 0)).filter((v) => v > 0);
check(BIN_TERMS.reduce((a, b) => a + b, 0) === BIN_VAL, 'binary sum');
const HEX_EX = '2F';
const HEX_EX_VAL = parseInt(HEX_EX, 16);

// to-base: 493 to octal (file permissions)
const OCT_N = 493;
const OCT = divisions(OCT_N, 8);
const OCT_STR = toBase(OCT_N, 8);
check(OCT_STR === '755' && OCT_STR === OCT_N.toString(8), 'octal');
const PERM = [...OCT_STR].map((d) => {
  const bits = Number(d).toString(2).padStart(3, '0');
  return { d, bits, rwx: [...bits].map((b, i) => (b === '1' ? 'rwx'[i] : '-')).join('') };
});

// hex: binary to hex in groups of four
const HB = '1011011100';
const HB_PAD = HB.padStart(Math.ceil(HB.length / 4) * 4, '0');
const HB_GROUPS = HB_PAD.match(/.{4}/g);
const HB_HEX = HB_GROUPS.map((g) => DIGITS[parseInt(g, 2)]).join('');
check(HB_HEX === parseInt(HB, 2).toString(16).toUpperCase(), 'hex groups');
const HB_ZEROS = HB_PAD.length - HB.length;
const HX = 'F3';
const HX_BITS = [...HX].map((h) => parseInt(h, 16).toString(2).padStart(4, '0'));
check(parseInt(HX_BITS.join(''), 2) === parseInt(HX, 16), 'hex to binary');
const DC_N = 1000;
const DC_K = Math.floor(Math.log2(DC_N)) + 1;
check(DC_K === DC_N.toString(2).length, 'digit count');
const DC_LOG = Math.log2(DC_N).toFixed(2);

// blanks-bases
const BL_BIN = '11010';
const BL_BIN_VAL = parseInt(BL_BIN, 2);
const BL_TERN_N = 100;
const BL_TERN = toBase(BL_TERN_N, 3);
const BL_HEXB = '11101001';
const BL_HEX = parseInt(BL_HEXB, 2).toString(16).toUpperCase();
const BL_BITS_N = 5000;
const BL_BITS = Math.floor(Math.log2(BL_BITS_N)) + 1;
check(BL_BITS === BL_BITS_N.toString(2).length, 'bits of 5000');

// squaring: 3^13 by repeated squaring
const SQ_X = 3;
const SQ_Y = 13;
const SQ_BIN = SQ_Y.toString(2);
const SQ_POWS = Array.from({ length: SQ_BIN.length }, (_, i) => 2 ** i); // 1, 2, 4, 8
const SQ_VALS = SQ_POWS.map((k) => SQ_X ** k);
const SQ_USED = SQ_POWS.filter((k) => (SQ_Y & k) !== 0).reverse(); // 8, 4, 1
const SQ_PRODUCT = SQ_USED.map((k) => SQ_X ** k).reduce((a, b) => a * b, 1);
check(SQ_PRODUCT === SQ_X ** SQ_Y, 'squaring product');
const SQ_SQUARINGS = SQ_BIN.length - 1;
const SQ_PRODUCTS = SQ_USED.length - 1;
const SQ_TOTAL = SQ_SQUARINGS + SQ_PRODUCTS;

// fast-modexp: the loop on 3^13 mod 17
const FM_N = 17;
const FM = fastTrace(SQ_X, SQ_Y, FM_N);
check(FM.result === SQ_PRODUCT % FM_N && FM.result === slowPow(SQ_X, SQ_Y, FM_N), 'fast modexp');
const FM_MAX = Math.max(...FM.rows.map((r) => r.sIn), FM.start.s);

// crypto, symmetric, rsa: letters as two-digit numbers, A = 10, ..., Z = 35
const code = (ch) => DIGITS.indexOf(ch);
const letter = (v) => DIGITS[v];
const MSG = 'OK';
const MSG_CODES = [...MSG].map(code);
check(MSG_CODES.every((v) => v >= 10 && v <= 35), 'letter codes');
const SH_N = 100;
const SH_K = 37;
const SH_C = MSG_CODES.map((m) => (m + SH_K) % SH_N);
const SH_BACK = SH_C.map((c) => (((c - SH_K) % SH_N) + SH_N) % SH_N);
check(SH_BACK.every((m, i) => m === MSG_CODES[i]), 'shift cipher inverts');

// rsa-keys, rsa-run
const P = 7;
const Q = 13;
const N = P * Q;
const PHI = (P - 1) * (Q - 1);
const E = 5;
check(gcd(E, PHI) === 1, 'e coprime to phi');
const D = inverse(E, PHI);
const ED_K = (E * D - 1) / PHI;
check((E * D) % PHI === 1, 'd inverts e');
const RSA_C = MSG_CODES.map((m) => modPow(m, E, N));
check(RSA_C.every((c, i) => modPow(c, D, N) === MSG_CODES[i] && slowPow(c, D, N) === MSG_CODES[i]), 'rsa round trip');
const DEC_I = 1; // decrypt the second letter on stage
const DEC_C = RSA_C[DEC_I];
const DEC_M = MSG_CODES[DEC_I];
const DEC_BIN = D.toString(2);
const DEC_POWS = Array.from({ length: DEC_BIN.length }, (_, i) => 2 ** i);
const DEC_SQ = DEC_POWS.map((k) => modPow(DEC_C, k, N));
const DEC_USED = DEC_POWS.filter((k) => (D & k) !== 0).reverse();
const DEC_FACTORS = DEC_USED.map((k) => modPow(DEC_C, k, N));
check(DEC_FACTORS.reduce((a, b) => (a * b) % N, 1) === DEC_M, 'decrypt by squares');
const BAD_D = inverse(E, N);
const BAD_M = modPow(DEC_C, BAD_D, N);
check(BAD_M !== DEC_M, 'trap must fail');

// ---------------------------------------------------------------- workout items

const traceTable = (x, n, t) => {
  const rows = t.rows.map((r) => `${r.y} & ${r.bit} & ${r.p} & ${r.s}`).join(' \\\\ ');
  return `\\begin{array}{c|c|c|c} y & y \\bmod 2 & p & s \\\\ \\hline \\text{start} & & 1 & ${x % n} \\\\ ${rows} \\end{array}`;
};

function modexpItem({ x, y, n }) {
  const t = fastTrace(x, y, n);
  check(t.result === slowPow(x, y, n), 'modexp item');
  const used = t.rows.filter((r) => r.bit === 1).map((r) => r.sIn);
  return {
    prompt: `Compute $${x}^{${y}} \\bmod ${n}$ by repeated squaring. Reduce mod $${n}$ after every multiplication, so no number you write down is larger than $${(n - 1) ** 2}$.`,
    answer: { type: 'number', value: t.result },
    hints: [
      `Write the exponent in binary: $${y} = (${y.toString(2)})_2$. Each bit decides whether the current square is multiplied into $p$.`,
      `The squares $s$ of $${x}$ mod $${n}$ go $${t.rows.map((r) => r.sIn).join(', ')}$. Multiply together the ones whose bit is $1$: $${used.join(', ')}$.`,
    ],
    solution: [
      `Run the loop: start with $p = 1$, $s = ${x % n}$. Each round, if the low bit of $y$ is $1$, set $p := p \\cdot s \\bmod ${n}$; then square $s$ mod $${n}$ and halve $y$. $$${traceTable(x, n, t)}$$`,
      `When $y$ reaches $0$, $p = ${t.result}$. So $${x}^{${y}} \\bmod ${n} = ${t.result}$, using ${t.rows.length} squarings and at most ${t.rows.length} products instead of ${y - 1} multiplications.`,
    ],
  };
}
const MODEXP_FIXED = { x: 4, y: 26, n: 33 };

function rsaItem({ p, q, e, m }) {
  const n = p * q;
  const phi = (p - 1) * (q - 1);
  check(gcd(e, phi) === 1 && gcd(m, n) === 1, 'rsa item parameters');
  const d = inverse(e, phi);
  const c = modPow(m, e, n);
  const t = fastTrace(c, d, n);
  check(t.result === m, 'rsa item round trip');
  return {
    prompt: `Bob builds RSA keys from the primes $p = ${p}$ and $q = ${q}$, with public exponent $e = ${e}$. Alice sends him the ciphertext $c = ${c}$. Find Bob's private key $d$ and decrypt: what is the plaintext $m$?`,
    answer: { type: 'number', value: m },
    hints: [
      `First $N = pq = ${n}$ and $\\phi = (p - 1)(q - 1) = ${phi}$. The private key $d$ is the inverse of $e$ mod $\\phi$, not mod $N$.`,
      `$d = ${d}$, because $${e} \\cdot ${d} = ${e * d} = ${(e * d - 1) / phi} \\cdot ${phi} + 1$. Now compute $${c}^{${d}} \\bmod ${n}$ by repeated squaring.`,
    ],
    solution: [
      `$N = ${p} \\cdot ${q} = ${n}$ and $\\phi = ${p - 1} \\cdot ${q - 1} = ${phi}$. Euclid's algorithm (or a short search) gives $d = ${d}$: $${e} \\cdot ${d} = ${e * d} \\equiv 1 \\pmod{${phi}}$.`,
      `Decrypt with $m = c^d \\bmod N = ${c}^{${d}} \\bmod ${n}$, by repeated squaring: $$${traceTable(c, n, t)}$$`,
      `So $m = ${m}$. Check: $${m}^{${e}} \\bmod ${n} = ${c}$, the ciphertext Alice sent.`,
    ],
  };
}
const RSA_FIXED = { p: 5, q: 17, e: 5, m: 12 };
const RSA_PRIMES = [5, 7, 11, 13, 19];

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, anchor: [0, 0.5], visible: false, ...o });
const words = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, width: 840, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const fadeAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeIn({ shift: [0, 0] })));
const outAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeOut()));
const box = (s, x, y, w, h, label, color) => {
  const r = s.rect(x, y, w, h, { color: C[color], width: 3, radius: 10, visible: false });
  const t = s.text(label, { x: x + w / 2, y: y + h / 2, size: 32, color: C[color], visible: false });
  return [r, t];
};
const FM_COLS = [540, 650, 760, 860];
const FM_ROW_Y = (i) => 170 + 58 * i;

// ---------------------------------------------------------------- lecture

export default {
  id: 'rsa',
  title: 'Fast exponentiation and RSA',
  goals: [
    'Convert numbers between decimal and other bases, and between binary and hexadecimal',
    'Find how many digits a number needs in a given base using logarithms',
    'Compute $x^y$ and $x^y \\bmod n$ quickly by repeated squaring',
    'Use the language of cryptography, turn text into numbers, and run a shared-key cipher',
    'Build RSA keys from two primes, and encrypt and decrypt small messages',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'bases',
      title: 'Place value in any base',
      scene(s) {
        const n = BIN.length;
        const xs = [...BIN].map((_, i) => 480 + (i - (n - 1) / 2) * 110);
        const digits = [...BIN].map((d, i) => tc(s, d, xs[i], 120, { size: 56 }));
        const pows = [...BIN].map((_, i) => tc(s, `2^{${n - 1 - i}}`, xs[i], 200, { size: 34, color: C.muted }));
        const sum = tc(s, `(${BIN})_2 = ${BIN_TERMS.join(' + ')} = ${BIN_VAL}`, 480, 290, { size: 40 });
        const gen = tc(s, '(d_{k-1} \\cdots d_1 d_0)_b = d_{k-1}\\, b^{k-1} + \\cdots + d_1\\, b + d_0', 480, 390, { size: 38, color: C.blue });
        const hex = words(s, `Base $b$ uses the digits $0$ to $b - 1$. Base $16$ adds A to F for ten to fifteen: $(${HEX_EX})_{16} = 2 \\cdot 16 + 15 = ${HEX_EX_VAL}$.`, 480, 485);
        return { digits, pows, sum, gen, hex };
      },
      steps: [
        {
          say: 'This supplementary lecture goes past the course schedule, to the math that keeps web traffic private. It starts with how numbers are written. In base two, each position is worth a power of two, starting from one on the right.',
          do: async (s, o) => {
            await s.stagger(o.digits.map((m) => () => m.fadeIn()), 120);
            await s.stagger(o.pows.map((m) => () => m.fadeIn({ shift: [0, 0] })), 120);
          },
        },
        {
          say: `To read $(${BIN})_2$\{one zero one one zero one, base two}, add the weights under the ones: ${BIN_TERMS.join(', ')}. That makes ${BIN_VAL}.`,
          do: async (s, o) => {
            await s.all(...[...BIN].flatMap((d, i) => (d === '1' ? [o.digits[i].recolor(C.yellow), o.pows[i].recolor(C.yellow)] : [])));
            await o.sum.write();
          },
        },
        {
          say: 'Every base works the same way. In base $b${b}, the digit $k${k} places from the right is multiplied by $b${b} to that power, counting from zero.',
          do: (s, o) => o.gen.write({ duration: 1300 }),
        },
        {
          say: `Base $b$\{b} needs $b$\{b} digits. Hexadecimal, base sixteen, borrows the letters A to F for ten through fifteen, so 2F in hex is ${HEX_EX_VAL}.`,
          do: (s, o) => o.hex.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'to-base',
      title: 'From decimal to another base',
      scene(s) {
        const cmd = s.code(`chmod ${OCT_STR} deploy.sh`, { lang: 'plain', x: 700, y: 120, size: 30, visible: false });
        const rows = OCT.map((d, i) => tl(s, `${d.n} = 8 \\cdot ${d.q} + \\col{yellow}{${d.r}}`, 80, 130 + 70 * i, { size: 38 }));
        const up = s.arrow(410, 130 + 70 * (OCT.length - 1) + 10, 410, 120, { color: C.yellow, width: 4, visible: false });
        const res = tc(s, `${OCT_N} = (${OCT_STR})_8`, 240, 370, { size: 46, color: C.green });
        const back = tc(s, `${[...OCT_STR].map((d, i) => `${d} \\cdot 8^{${OCT_STR.length - 1 - i}}`).join(' + ')} = ${OCT_N}`, 480, 535, { size: 32 });
        const perm = tc(
          s,
          `\\begin{array}{ccc} ${PERM.map((p) => p.d).join(' & ')} \\\\ ${PERM.map((p) => `\\mathtt{${p.bits}}`).join(' & ')} \\\\ ${PERM.map((p) => `\\mathtt{${p.rwx}}`).join(' & ')} \\end{array}`,
          700,
          290,
          { size: 36 },
        );
        const note = words(s, 'One octal digit is exactly three bits: read, write, execute.', 700, 440, { width: 380, color: C.muted });
        return { cmd, rows, up, res, back, perm, note };
      },
      steps: [
        {
          say: `Unix file permissions are written in base eight. Which octal numeral is the decimal number ${OCT_N}? Divide by eight: the remainder is the last digit.`,
          do: async (s, o) => {
            await o.cmd.fadeIn({ shift: [0, 0] });
            await o.rows[0].write();
          },
        },
        {
          say: 'Now divide the quotient by eight, and keep going until the quotient is zero. Each division peels off one more digit, working from right to left.',
          do: (s, o) => s.stagger(o.rows.slice(1).map((m) => () => m.write()), 900),
        },
        {
          say: `Read the remainders from the bottom up: ${OCT_N} is ${[...OCT_STR].join(' ')} in base eight. Multiplying back out by powers of eight confirms it.`,
          do: async (s, o) => {
            await o.up.draw();
            await o.res.write();
            await o.back.write();
          },
        },
        {
          say: 'That is why permissions use octal: each octal digit is exactly three bits, one each for read, write and execute.',
          do: async (s, o) => {
            await o.perm.write({ duration: 1300 });
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'hex',
      title: 'Binary and hexadecimal',
      scene(s) {
        const lead = words(s, 'Since $16 = 2^4$, one hex digit holds exactly four bits.', 480, 80);
        const bits = tc(s, `(${HB})_2`, 480, 160, { size: 44 });
        const gx = (i) => 480 + (i - (HB_GROUPS.length - 1) / 2) * 190;
        const groups = HB_GROUPS.map((g, i) => tc(s, i === 0 && HB_ZEROS ? `\\mathtt{\\col{muted}{${g.slice(0, HB_ZEROS)}}${g.slice(HB_ZEROS)}}` : `\\mathtt{${g}}`, gx(i), 255, { size: 44 }));
        const downs = HB_GROUPS.map((_, i) => tc(s, '\\downarrow', gx(i), 315, { size: 34, color: C.muted }));
        const hexd = HB_GROUPS.map((_, i) => tc(s, `\\text{${HB_HEX[i]}}`, gx(i), 375, { size: 46, color: C.blue }));
        const res = tc(s, `(${HB})_2 = (\\text{${HB_HEX}})_{16}`, 480, 455, { size: 38, color: C.green });
        const rev = tc(s, `(\\text{${HX}})_{16} = (\\mathtt{${HX_BITS.join('\\;')}})_2`, 480, 530, { size: 36 });
        const q = words(s, 'How many digits does $n$ need in base $b$?', 480, 110);
        const rule = tc(s, 'b^{k-1} \\le n < b^k \\iff k = \\lfloor \\log_b n \\rfloor + 1', 480, 210, { size: 38, color: C.blue });
        const ex1 = tc(s, `2^{${DC_K - 1}} = ${2 ** (DC_K - 1)} \\le ${DC_N} < ${2 ** DC_K} = 2^{${DC_K}}`, 480, 310, { size: 38 });
        const ex2 = tc(s, `\\lfloor \\log_2 ${DC_N} \\rfloor + 1 = \\lfloor ${DC_LOG} \\rfloor + 1 = ${DC_K} \\text{ bits}`, 480, 400, { size: 38, color: C.green });
        return { lead, bits, groups, downs, hexd, res, rev, q, rule, ex1, ex2 };
      },
      steps: [
        {
          say: 'Hexadecimal is shorthand for binary. Sixteen is two to the fourth, so one hex digit holds exactly four bits.',
          do: async (s, o) => {
            await o.lead.fadeIn();
            await o.bits.write();
          },
        },
        {
          say: `Cut the bits into groups of four, starting from the right, and pad the leftmost group with zeros. Each group becomes one hex digit: ${[...HB_HEX].join(', ')}.`,
          do: async (s, o) => {
            await s.stagger(o.groups.map((m) => () => m.fadeIn()), 250);
            await s.stagger(o.hexd.map((m, i) => () => s.all(o.downs[i].fadeIn({ shift: [0, 0] }), m.fadeIn())), 250);
            await o.res.write();
          },
        },
        {
          say: 'Going back is just as quick: expand each hex digit into its four bits. F is four ones, and three is zero zero one one.',
          do: (s, o) => o.rev.write(),
        },
        {
          say: `How many digits does a number need? With $k$\{k} digits in base $b$\{b} you reach up to $b^k$\{b to the k}, so $k$\{k} is the floor of log base $b$\{b} of $n$\{n}, plus one. A thousand needs ${DC_K} bits.`,
          do: async (s, o) => {
            await outAll(s, [o.lead, o.bits, ...o.groups, ...o.downs, ...o.hexd, o.res, o.rev]);
            await o.q.fadeIn();
            await o.rule.write();
            await o.ex1.write();
            await o.ex2.write();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-bases',
      kind: 'blanks',
      title: 'Switch bases',
      say: 'Your turn. Weights for reading a numeral, repeated division for writing one, and groups of four for hex.',
      prompt: 'Fill in each blank. Type numerals in other bases as plain digits, and hex digits as capital letters.',
      lines: [
        [`(${BL_BIN})_2 =`, { id: 'b1', answer: { type: 'number', value: BL_BIN_VAL }, hint: 'The weights are 16, 8, 4, 2 and 1.' }],
        [`${BL_TERN_N} = (\\;?\\;)_3`, { id: 'b2', answer: { type: 'text', accept: [BL_TERN] }, hint: 'Divide by 3 repeatedly and read the remainders from the bottom up.' }],
        [`(${BL_HEXB})_2 = (\\;?\\;)_{16}`, { id: 'b3', answer: { type: 'text', accept: [BL_HEX, BL_HEX.toLowerCase()] }, hint: 'Split into two groups of four bits.' }],
        [`\\text{bits needed to write } ${BL_BITS_N}`, { id: 'b4', answer: { type: 'number', value: BL_BITS }, hint: 'Find the power of two just at or below 5000.' }],
      ],
      solution: [
        `$(${BL_BIN})_2 = ${[...BL_BIN].map((d, i) => (d === '1' ? 2 ** (BL_BIN.length - 1 - i) : 0)).filter((v) => v).join(' + ')} = ${BL_BIN_VAL}$.`,
        `Divide $${BL_TERN_N}$ by $3$ repeatedly: ${divisions(BL_TERN_N, 3).map((d) => `$${d.n} = 3 \\cdot ${d.q} + ${d.r}$`).join(', ')}. Reading the remainders upward gives $(${BL_TERN})_3$.`,
        `$${BL_HEXB.match(/.{4}/g).map((g) => `\\mathtt{${g}}`).join('\\;')}$ is $${BL_HEXB.match(/.{4}/g).map((g) => parseInt(g, 2)).join(', ')}$, which are the hex digits $\\text{${BL_HEX}}$.`,
        `$2^{${BL_BITS - 1}} = ${2 ** (BL_BITS - 1)} \\le ${BL_BITS_N} < ${2 ** BL_BITS} = 2^{${BL_BITS}}$, so $\\lfloor \\log_2 ${BL_BITS_N} \\rfloor + 1 = ${BL_BITS}$ bits.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'squaring',
      title: 'Powers by repeated squaring',
      scene(s) {
        const naive = tc(s, `${SQ_X}^{${SQ_Y}} = ${SQ_X} \\cdot ${SQ_X} \\cdot ${SQ_X} \\cdots ${SQ_X} : \\ ${SQ_Y - 1} \\text{ multiplications}`, 480, 80, { size: 36 });
        const bin = tc(s, `${SQ_Y} = (${SQ_BIN})_2 = ${SQ_USED.join(' + ')}`, 480, 160, { size: 38 });
        const split = tc(s, `${SQ_X}^{${SQ_Y}} = ${SQ_USED.map((k) => `${SQ_X}^{${k}}`).join(' \\cdot ')}`, 480, 230, { size: 38, color: C.blue });
        const chain = tc(s, SQ_POWS.map((k, i) => `${SQ_X}^{${k}} = ${SQ_VALS[i]}`).join(' \\;\\to\\; '), 480, 310, { size: 36 });
        const prod = tc(s, `${SQ_X}^{${SQ_Y}} = ${SQ_USED.map((k) => SQ_X ** k).join(' \\cdot ')} = ${SQ_PRODUCT}`, 480, 390, { size: 38 });
        const count = tc(s, `${SQ_SQUARINGS} \\text{ squarings} + ${SQ_PRODUCTS} \\text{ products} = ${SQ_TOTAL} \\text{ multiplications}`, 480, 462, { size: 34, color: C.green });
        const gen = words(s, 'In general: about $2 \\log_2 y$ multiplications instead of $y - 1$.', 480, 530);
        return { naive, bin, split, chain, prod, count, gen };
      },
      steps: [
        {
          say: `Encryption needs huge powers. Computing $${SQ_X}^{${SQ_Y}}$\{${SQ_X} to the ${SQ_Y}th} the obvious way takes ${SQ_Y - 1} multiplications, and with an exponent hundreds of digits long that would never finish.`,
          do: (s, o) => o.naive.write(),
        },
        {
          say: `Instead, write the exponent in binary: ${SQ_Y} is ${SQ_USED.join(' plus ')}. So the power splits into a product of powers whose exponents are powers of two.`,
          do: async (s, o) => {
            await o.bin.write();
            await o.split.write();
          },
        },
        {
          say: 'Those come cheaply: squaring a power doubles its exponent. Each square costs one multiplication.',
          do: (s, o) => o.chain.write({ duration: 1400 }),
        },
        {
          say: `Multiply the squares the bits ask for: ${SQ_SQUARINGS} squarings and ${SQ_PRODUCTS} products, ${SQ_TOTAL} multiplications instead of ${SQ_Y - 1}. In general the count grows with the number of bits, not with the exponent itself.`,
          do: async (s, o) => {
            await o.prod.write();
            await o.count.write();
            await o.gen.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'fast-modexp',
      title: 'The fast modular exponentiation loop',
      scene(s) {
        const par = tc(s, `x = ${SQ_X}, \\ y = ${SQ_Y}, \\ n = ${FM_N}`, 230, 70, { size: 34 });
        const src = 'p := 1\ns := x mod n\nwhile y > 0\n    if y mod 2 = 1\n        p := p·s mod n\n    s := s·s mod n\n    y := y div 2\nreturn p';
        const prog = s.code(src, { lang: 'plain', x: 45, y: 290, size: 30, anchor: [0, 0.5], visible: false });
        const head = ['y', 'y \\bmod 2', 'p', 's'].map((h, j) => tc(s, h, FM_COLS[j], 110, { size: 32, color: C.muted }));
        const rule = s.line(490, 138, 910, 138, { color: C.muted, width: 2, visible: false });
        const cells = [
          ['\\text{start}', '', FM.start.p, FM.start.s],
          ...FM.rows.map((r) => [r.y, r.bit, r.p, r.s]),
        ].map((row, i) => row.map((v, j) => tc(s, String(v), FM_COLS[j], FM_ROW_Y(i), { size: 34, color: j === 2 ? C.yellow : C.ink })));
        const res = tc(s, `${SQ_X}^{${SQ_Y}} \\bmod ${FM_N} = ${FM.result}`, 700, 490, { size: 38, color: C.green });
        const note = words(s, `Nothing ever exceeds $${FM_N - 1}^2$, however large $y$ is.`, 480, 550, { width: 860 });
        return { par, prog, head, rule, cells, res, note };
      },
      steps: [
        {
          say: `Now reduce mod $n$\{n} after every multiplication. The loop reads the bits of $y$\{y} from the right: $s$\{s} runs through the squares of $x$\{x}, and $p$\{p} collects the ones whose bit is one.`,
          do: async (s, o) => {
            await s.all(o.par.fadeIn({ shift: [0, 0] }), o.prog.fadeIn({ shift: [0, 0] }));
            o.prog.highlightLines([1, 2]);
            await s.all(...o.head.map((m) => m.fadeIn({ shift: [0, 0] })), o.rule.fadeIn({ shift: [0, 0] }));
            await fadeAll(s, o.cells[0]);
          },
        },
        {
          say: `Take $${SQ_X}^{${SQ_Y}} \\bmod ${FM_N}$\{${SQ_X} to the ${SQ_Y}, mod ${FM_N}}. The lowest bit is ${FM.rows[0].bit}, so $p$\{p} becomes ${FM.rows[0].p}. The next bit is ${FM.rows[1].bit}, so $p$\{p} stays put while $s$\{s} keeps squaring.`,
          do: async (s, o) => {
            o.prog.highlightLines([3, 4, 5, 6, 7]);
            await fadeAll(s, o.cells[1]);
            await fadeAll(s, o.cells[2]);
          },
        },
        {
          say: `The last two bits are both one, so $p$\{p} takes in the next two squares, reduced mod ${FM_N} each time. When $y$\{y} hits zero, $p$\{p} is the answer: ${FM.result}.`,
          do: async (s, o) => {
            await s.stagger(o.cells.slice(3).map((row) => () => fadeAll(s, row)), 600);
            o.prog.highlightLines([8]);
            await o.res.write();
          },
        },
        {
          say: `No number in the table is bigger than ${FM_MAX}, so no product is bigger than ${FM_N - 1} squared. The same loop handles exponents with hundreds of digits, and RSA relies on exactly that.`,
          do: (s, o) => o.note.fadeIn(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'crypto',
      title: 'Secret messages',
      scene(s) {
        const alice = box(s, 50, 80, 180, 70, 'Alice', 'blue');
        const bob = box(s, 730, 80, 180, 70, 'Bob', 'green');
        const wire = s.arrow(240, 115, 720, 115, { color: C.ink, width: 3, visible: false });
        const cLab = tc(s, 'c', 480, 85, { size: 34 });
        const eve = box(s, 400, 205, 160, 64, 'Eve', 'red');
        const tap = s.line(480, 205, 480, 125, { color: C.red, width: 3, visible: false });
        const terms = words(s, 'Alice turns the **plaintext** $m$ into **ciphertext** $c$. Only $c$ travels, so $c$ is all Eve sees.', 480, 330);
        const fns = tc(s, 'c = e(m), \\qquad m = d(c)', 480, 410, { size: 38, color: C.blue });
        const key = words(s, '$e$ must be one-to-one, or Bob could not tell which $m$ was sent. The secret that makes $d$ work is the **key**.', 480, 490);
        const table = tc(s, '\\text{A} \\mapsto 10, \\ \\text{B} \\mapsto 11, \\ \\dots, \\ \\text{Z} \\mapsto 35', 480, 340, { size: 36 });
        const ok = tc(s, `\\text{${MSG}} \\mapsto ${MSG_CODES.join('\\ ')} \\mapsto ${MSG_CODES.join('')}`, 480, 420, { size: 38, color: C.green });
        const split = words(s, 'Every letter gets exactly two digits, so the number splits back into letters.', 480, 495);
        return { alice, bob, wire, cLab, eve, tap, terms, fns, key, table, ok, split };
      },
      steps: [
        {
          say: 'Cryptography names its players. Alice wants to send a message to Bob over a public network.',
          do: async (s, o) => {
            await s.all(...[...o.alice, ...o.bob].map((m) => m.fadeIn({ shift: [0, 0] })));
            await o.wire.draw();
          },
        },
        {
          say: 'Eve, an eavesdropper, can read everything on the wire. So Alice sends ciphertext, a scrambled version of her plaintext, and only the ciphertext travels.',
          do: async (s, o) => {
            await s.all(...o.eve.map((m) => m.fadeIn({ shift: [0, 0] })), o.tap.draw());
            await o.cLab.fadeIn();
            await o.terms.fadeIn();
          },
        },
        {
          say: 'Encryption is a function $e${e} from plaintexts to ciphertexts, and decryption $d${d} undoes it. For that to work, $e${e} must be one-to-one, and the secret that lets Bob compute $d${d} is called the key.',
          do: async (s, o) => {
            await o.fns.write();
            await o.key.fadeIn();
          },
        },
        {
          say: `These functions work on numbers, so text must become a number first. One simple code gives A ten, B eleven, up to Z at thirty-five. The message ${[...MSG].join(" ")} becomes ${MSG_CODES.join(' ')}.`,
          do: async (s, o) => {
            await outAll(s, [o.terms, o.fns, o.key]);
            await o.table.write();
            await o.ok.write();
            await o.split.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-modexp',
      kind: 'workout',
      title: 'Square and multiply',
      say: 'Grab paper. Write the exponent in binary first, and reduce after every single multiplication.',
      ...modexpItem(MODEXP_FIXED),
      generate(rand) {
        const n = rand.int(15, 60);
        return modexpItem({ x: rand.int(2, n - 1), y: rand.int(17, 40), n });
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'symmetric',
      title: 'A shared secret key',
      scene(s) {
        const enc = tc(s, 'e(m) = (m + k) \\bmod N', 480, 80, { size: 40, color: C.blue });
        const dec = tc(s, 'd(c) = (c - k) \\bmod N', 480, 145, { size: 40, color: C.blue });
        const setup = words(s, `Shared key $k = ${SH_K}$, with $N = ${SH_N}$, one letter at a time:`, 480, 220);
        const rows = [...MSG].map((ch, i) => tc(s, `\\text{${ch}}: \\ ${MSG_CODES[i]} \\mapsto (${MSG_CODES[i]} + ${SH_K}) \\bmod ${SH_N} = ${SH_C[i]}`, 480, 290 + 60 * i, { size: 36 }));
        const back = tc(s, `(${SH_C[0]} - ${SH_K}) \\bmod ${SH_N} = ${SH_BACK[0]} = \\text{${letter(SH_BACK[0])}}`, 480, 430, { size: 36, color: C.green });
        const weak = words(s, `Weak spots: Eve can simply try all $${SH_N}$ keys, and Alice and Bob must agree on $k$ in secret beforehand.`, 480, 515, { color: C.red });
        return { enc, dec, setup, rows, back, weak };
      },
      steps: [
        {
          say: 'The simplest kind of key is a shift. Alice adds the key $k${k} and reduces mod $N${N}; Bob subtracts $k${k} and reduces.',
          do: async (s, o) => {
            await o.enc.write();
            await o.dec.write();
          },
        },
        {
          say: `With key ${SH_K} and $N = ${SH_N}$\{N equals ${SH_N}}, Alice encrypts O, ${MSG_CODES[0]}, as ${SH_C[0]}, and K, ${MSG_CODES[1]}, as ${SH_C[1]}.`,
          do: async (s, o) => {
            await o.setup.fadeIn();
            await s.stagger(o.rows.map((m) => () => m.write()), 900);
          },
        },
        {
          say: `Bob subtracts the same key: ${SH_C[0]} minus ${SH_K} is ${SH_BACK[0]}, the letter O again. Subtracting $k$\{k} undoes adding $k$\{k}, so decryption really is the inverse of encryption.`,
          do: (s, o) => o.back.write(),
        },
        {
          say: `Both partners use the same secret, so this is a symmetric cipher. It has two weak spots: with only ${SH_N} possible keys Eve can try them all, and Alice and Bob must somehow share the key before they can talk.`,
          do: (s, o) => o.weak.fadeIn(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'rsa-keys',
      title: 'Public and private keys',
      scene(s) {
        const idea = words(s, 'Bob publishes a key that locks, and keeps the only key that unlocks.', 480, 70);
        const r1 = tl(s, `p = ${P}, \\quad q = ${Q} \\quad \\text{(primes, kept secret)}`, 80, 145);
        const r2 = tl(s, `N = pq = ${N}, \\quad \\part{phi}{\\phi = (p - 1)(q - 1) = ${PHI}}`, 80, 210);
        const r3 = tl(s, `e = ${E}, \\quad \\gcd(${E}, ${PHI}) = 1`, 80, 275);
        const r4 = tl(s, `d = ${D}, \\quad ${E} \\cdot ${D} = ${E * D} = ${ED_K} \\cdot ${PHI} + 1`, 80, 340);
        const pub = words(s, `Public: $(N, e) = (${N}, ${E})$`, 260, 430, { width: 400, color: C.green, size: 32 });
        const priv = words(s, `Private: $d = ${D}$`, 720, 430, { width: 360, color: C.red, size: 32 });
        const trap = words(s, `Invert $e$ mod $\\phi$, not mod $N$: mod $${N}$ the inverse is $${BAD_D}$, and it decrypts to garbage.`, 480, 520, { color: C.red });
        return { idea, r1, r2, r3, r4, pub, priv, trap };
      },
      steps: [
        {
          say: `Public key cryptography removes the shared secret. Bob makes two keys: a public one anyone may use to encrypt, and a private one only he can use to decrypt. He starts with two primes, here ${P} and ${Q}; real ones have hundreds of digits.`,
          do: async (s, o) => {
            await o.idea.fadeIn();
            await o.r1.write();
          },
        },
        {
          say: `He multiplies them to get $N = ${N}$\{N equals ${N}}, and computes $\\phi$\{phi}, the product of each prime minus one: ${PHI}.`,
          do: (s, o) => o.r2.write(),
        },
        {
          say: `He picks $e = ${E}$\{e equals ${E}}, which shares no factor with ${PHI}. Then Euclid's algorithm gives its inverse mod ${PHI}: $d = ${D}$\{d equals ${D}}, since ${E} times ${D} is one more than a multiple of ${PHI}.`,
          do: async (s, o) => {
            await o.r3.write();
            await o.r4.write();
          },
        },
        {
          say: `Bob publishes $N$\{N} and $e$\{e}, and keeps $d$\{d}. A classic slip is to invert $e$\{e} mod $N$\{N} instead of mod $\\phi$\{phi}: that gives ${BAD_D}, which does not decrypt.`,
          do: async (s, o) => {
            await s.all(o.pub.fadeIn(), o.priv.fadeIn());
            await s.ring([o.r2, 'phi'], { color: 'red' });
            await o.trap.fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'rsa-run',
      title: 'Sending a message with RSA',
      scene(s) {
        const rule = tc(s, 'c = m^e \\bmod N, \\qquad m = c^d \\bmod N', 480, 65, { size: 38, color: C.blue });
        const enc = tc(s, [...MSG].map((ch, i) => `\\text{${ch}}: ${MSG_CODES[i]}^{${E}} \\bmod ${N} = ${RSA_C[i]}`).join(', \\qquad '), 480, 135, { size: 36 });
        const bin = tc(s, `${D} = (${DEC_BIN})_2 = ${DEC_USED.join(' + ')}`, 480, 205, { size: 36 });
        const sq = tc(s, `${DEC_POWS.map((k) => `${DEC_C}^{${k}}`).join(', ')} \\equiv ${DEC_SQ.join(', ')}`, 480, 265, { size: 34 });
        const prod = tc(s, `${DEC_C}^{${D}} \\equiv ${DEC_FACTORS.join(' \\cdot ')} \\equiv ${DEC_M} \\pmod{${N}}`, 480, 330, { size: 36 });
        const back = tc(s, `${DEC_M} \\mapsto \\text{${letter(DEC_M)}}`, 480, 392, { size: 38, color: C.green });
        const safe = words(s, `Eve sees $N$, $e$ and $c$. Finding $d$ needs $\\phi$, so the factors of $N$: easy for $${N} = ${P} \\cdot ${Q}$, hopeless at $600$ digits.`, 480, 495, { color: C.ink, width: 880 });
        return { rule, enc, bin, sq, prod, back, safe };
      },
      steps: [
        {
          say: 'To encrypt, Alice raises her message to the power $e${e} mod $N${N}. To decrypt, Bob raises the ciphertext to the power $d${d} mod $N${N}.',
          do: (s, o) => o.rule.write(),
        },
        {
          say: `Alice sends ${[...MSG].join(" ")} one letter at a time, using only the public key: O, ${MSG_CODES[0]}, becomes ${RSA_C[0]}, and K, ${MSG_CODES[1]}, becomes ${RSA_C[1]}.`,
          do: (s, o) => o.enc.write({ duration: 1300 }),
        },
        {
          say: `Bob decrypts ${DEC_C} by repeated squaring, with ${D} written in binary. The product comes out to ${DEC_M}, the letter K. A theorem from number theory guarantees this always works, because $e d$\{e times d} is one more than a multiple of $\\phi$\{phi}.`,
          do: async (s, o) => {
            await o.bin.write();
            await o.sq.write({ duration: 1300 });
            await o.prod.write();
            await o.back.write();
          },
        },
        {
          say: 'Why is this safe? Eve knows the public key, but to find $d${d} she needs $\\phi${phi}, and that needs the prime factors of $N${N}. No one knows a fast way to factor numbers hundreds of digits long.',
          do: (s, o) => o.safe.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-rsa',
      kind: 'workout',
      title: 'Be Bob',
      say: 'Now play Bob. Build the private key first, then decrypt with repeated squaring.',
      ...rsaItem(RSA_FIXED),
      generate(rand) {
        const [p, q] = rand.shuffle(RSA_PRIMES).slice(0, 2);
        const n = p * q;
        const phi = (p - 1) * (q - 1);
        const e = rand.pick([3, 5, 7, 11, 13].filter((v) => v < phi && gcd(v, phi) === 1));
        const ms = Array.from({ length: n - 3 }, (_, i) => i + 2).filter((v) => gcd(v, n) === 1);
        return rsaItem({ p, q, e, m: rand.pick(ms) });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-rsa',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the whole pipeline into your own words.',
      prompt: 'Explain why repeated squaring computes $x^y \\bmod n$ with so few multiplications, how Bob builds his RSA keys and how Alice and Bob use them, and why publishing $(N, e)$ does not give away $d$.',
      points: [
        'Writing $y$ in binary splits $x^y$ into a product of $x^{2^i}$ for the one-bits, and each $x^{2^i}$ is the square of the one before, so about $2 \\log_2 y$ multiplications suffice; reducing mod $n$ after each keeps the numbers small.',
        'Bob picks primes $p, q$, sets $N = pq$ and $\\phi = (p - 1)(q - 1)$, chooses $e$ with $\\gcd(e, \\phi) = 1$, and lets $d$ be the inverse of $e$ mod $\\phi$.',
        'Alice encrypts with the public key: $c = m^e \\bmod N$. Bob decrypts with the private key: $m = c^d \\bmod N$.',
        'Computing $d$ needs $\\phi$, which needs the factors of $N$; factoring a number with hundreds of digits is believed to be infeasible.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Base $b$: digit $d_i$ is worth $d_i b^i$; convert by repeated division, remainders read upward.', 95),
          recapItem(s, '• One hex digit is four bits; $n$ needs $\\lfloor \\log_b n \\rfloor + 1$ digits in base $b$.', 185),
          recapItem(s, '• Repeated squaring: $x^y \\bmod n$ in about $2 \\log_2 y$ multiplications.', 275),
          recapItem(s, '• RSA: $N = pq$, $ed \\equiv 1 \\pmod{\\phi}$; $c = m^e \\bmod N$ and $m = c^d \\bmod N$.', 365),
          recapItem(s, 'Next: Boolean algebra and circuits.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A numeral in base $b${b} is a sum of digits times powers of $b${b}; to convert a number, divide repeatedly and read the remainders upward.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Hex and binary trade four bits per digit, and the number of digits grows like a logarithm.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Repeated squaring computes huge modular powers in a handful of steps.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'RSA turns that into public key encryption, and its safety rests on how hard it is to factor $N${N}.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: Boolean algebra and circuits.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
