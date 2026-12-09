/**
 * Lecture 21 · Inverses and composition (ldm/PLAN.md). CSE 2400 schedule: Oct 8.
 *
 * Beat design:
 *   undo                a shift cipher on five letters; reversing every arrow gives f⁻¹; f⁻¹(y) = x ⟺ f(x) = y; swapped pairs
 *   no-inverse          reverse a non-one-to-one map (two outputs) and a non-onto map (no output): inverse ⟺ bijection
 *   solve-inverse       f(x) = 4x − 3 on ℝ: write y = f(x), solve for x, check; the trap f⁻¹ ≠ 1/f
 *   blanks-inverse      inverse values from a table and from a formula, then the general inverse formula (chips)
 *   compose             users → IDs → servers: trace g(f(u₂)), the composite g ∘ f, its domain, target and range
 *   order-matters       f(x) = 2x, g(x) = x + 1: g ∘ f ≠ f ∘ g at 5; a chain of three read right to left
 *   identity            encrypt then decrypt: f⁻¹ ∘ f = id_X, f ∘ f⁻¹ = id_Y; (g ∘ f)⁻¹ = f⁻¹ ∘ g⁻¹
 *   try-compose         which polynomial is g ∘ f for f(x) = 3x − 1, g(x) = x² (f ∘ g and f·g as distractors)
 *   preserved           proof: one-to-one ∘ one-to-one is one-to-one; the onto argument works backwards
 *   converse-trap       g ∘ f a bijection while f misses and g collides; what does follow
 *   wo-compose-inverse  solve (g ∘ f)(x) = z for affine f, g, two ways (generate)
 *   explain-inverse     why only bijections have inverses, and how the inverse relates to composition
 *   recap               the four ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const idx = (n) => Array.from({ length: n }, (_, i) => i);
const toArrows = (of) => of.map((j, i) => [i, j]);
const hits = (arrows) => [...new Set(arrows.map(([, j]) => j))].sort((a, b) => a - b);
const isInj = (arrows) => hits(arrows).length === arrows.length;
const isOnto = (m, arrows) => hits(arrows).length === m;
const shared = (arrows) => hits(arrows).filter((j) => arrows.filter(([, k]) => k === j).length > 1);
const missed = (m, arrows) => idx(m).filter((j) => !arrows.some(([, k]) => k === j));
const texList = (xs) => `\\{${xs.join(', ')}\\}`;
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const reduce = (p, q) => {
  const g = gcd(p, q) || 1;
  return q < 0 ? [-p / g, -q / g] : [p / g, q / g];
};
const fracStr = (p, q) => {
  const [n, d] = reduce(p, q);
  return d === 1 ? String(n) : `${n}/${d}`;
};
const fracTex = (p, q) => {
  const [n, d] = reduce(p, q);
  return d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\tfrac{${Math.abs(n)}}{${d}}`;
};
/** ax + b as TeX. */
const lin = (a, b, v = 'x') => `${a === 1 ? '' : a === -1 ? '-' : a}${v}${b > 0 ? ` + ${b}` : b < 0 ? ` - ${-b}` : ''}`;
const plus = (b) => (b > 0 ? ` + ${b}` : b < 0 ? ` - ${-b}` : '');
const paren = (n) => (n < 0 ? `(${n})` : String(n));

// undo / identity: shift each of five letters two places, wrapping around
const LET = ['a', 'b', 'c', 'd', 'e'];
const SHIFT = 2;
const ENC = LET.map((_, i) => (i + SHIFT) % LET.length);
const DEC = LET.map((_, j) => ENC.indexOf(j));
const ENC_ARROWS = toArrows(ENC);
const DEC_ARROWS = toArrows(DEC);
const EX = 1; // b
const EX_IMG = ENC[EX];
const BACK = 0; // f⁻¹(a)
const BACK_PRE = DEC[BACK];

// no-inverse
const G_DOM = ['x_1', 'x_2', 'x_3'];
const G_COD = ['y_1', 'y_2'];
const G_ARROWS = toArrows([0, 0, 1]);
const G_SPLIT = shared(G_ARROWS).map((j) => G_COD[j]);
const H_DOM = ['x_1', 'x_2'];
const H_COD = ['z_1', 'z_2', 'z_3'];
const H_ARROWS = toArrows([0, 2]);
const H_BLANK = missed(H_COD.length, H_ARROWS).map((j) => H_COD[j]);

// solve-inverse: f(x) = 4x - 3
const SA = 4;
const SB = -3;
const S_X = 3;
const S_Y = SA * S_X + SB;
const S_INV = `\\frac{y ${SB < 0 ? '+' : '-'} ${Math.abs(SB)}}{${SA}}`;

// blanks-inverse: a table bijection and g(x) = 3x - 4
const TB_DOM = [1, 2, 3, 4];
const TB_IMG = [30, 10, 40, 20];
const TB_ASK = [10, 40];
const TB_ANS = TB_ASK.map((y) => TB_DOM[TB_IMG.indexOf(y)]);
const BA = 3;
const BB = -4;
const B_ASK = [11, 0];
const B_ANS = B_ASK.map((y) => [y - BB, BA]);

// compose: users → IDs → servers
const USERS = ['u_1', 'u_2', 'u_3'];
const UIDS = ['17', '42', '58', '63'];
const SERVERS = ['s_1', 's_2', 's_3'];
const F_OF = [1, 3, 0];
const G_OF = [2, 0, 2, 0];
const GF_OF = F_OF.map((j) => G_OF[j]);
const TR = 1; // u_2
const GF_RANGE = hits(toArrows(GF_OF));

// order-matters: f(x) = 2x, g(x) = x + 1, h(x) = x²
const OF = (x) => 2 * x;
const OG = (x) => x + 1;
const OH = (x) => x * x;
const O_X = 5;
const GF_X = OG(OF(O_X));
const FG_X = OF(OG(O_X));
const HGF_X = OH(OG(OF(O_X)));

// try-compose: f(x) = 3x - 1, g(x) = x²
const CA = 3;
const CB = -1;
/** c₂x² + c₁x + c₀ as TeX. */
const quad = (c2, c1, c0) => {
  const term = (c, v, first) => {
    if (c === 0) return '';
    const sign = c < 0 ? (first ? '-' : ' - ') : first ? '' : ' + ';
    const mag = Math.abs(c) === 1 && v ? '' : String(Math.abs(c));
    return `${sign}${mag}${v}`;
  };
  const parts = [[c2, 'x^2'], [c1, 'x'], [c0, '']];
  let out = '';
  for (const [c, v] of parts) out += term(c, v, out === '');
  return out || '0';
};
const COMP_CHOICES = [
  { id: 'a', tex: quad(CA * CA, 2 * CA * CB, CB * CB), right: true },
  { id: 'b', tex: quad(CA, 0, CB) },
  { id: 'c', tex: quad(CA * CA, 0, CB * CB) },
  { id: 'd', tex: `${CA}x^3 ${CB < 0 ? '-' : '+'} ${Math.abs(CB) === 1 ? '' : Math.abs(CB)}x^2` },
];
const COMP_ANSWER = COMP_CHOICES.find((c) => c.right).id;

// converse-trap
const TX = ['x'];
const TY = ['y_1', 'y_2'];
const TZ = ['z'];
const T_F = toArrows([0]);
const T_G = toArrows([0, 0]);
const T_GF = T_F.map(([i, j]) => [i, T_G.find(([k]) => k === j)[1]]);
const T_GF_BIJ = isInj(T_GF) && isOnto(TZ.length, T_GF);
const T_F_MISS = missed(TY.length, T_F);

// wo-compose-inverse
function compItem({ a, b, c, d, x0 }) {
  const y1 = a * x0 + b;
  const z = c * y1 + d;
  const m = c * a;
  const k = c * b + d;
  return {
    prompt: `Let $f, g: \\mathbb{R} \\to \\mathbb{R}$ with $f(x) = ${lin(a, b)}$ and $g(x) = ${lin(c, d)}$. Both are bijections, so $g \\circ f$ is one too. Find $(g \\circ f)^{-1}(${z})$, the input $x$ with $g(f(x)) = ${z}$.`,
    answer: { type: 'number', value: String(x0) },
    hints: [
      'Route 1: substitute $f(x)$ into $g$ to get one formula for $g \\circ f$, then solve.',
      'Route 2: undo the last step first, $(g \\circ f)^{-1} = f^{-1} \\circ g^{-1}$: apply $g^{-1}$, then $f^{-1}$.',
    ],
    solution: [
      `Compose: $(g \\circ f)(x) = ${c}(${lin(a, b)})${plus(d)} = ${lin(m, k)}$.`,
      `Solve $${lin(m, k)} = ${z}$: $${m}x = ${z - k}$, so $x = ${fracTex(z - k, m)}$.`,
      `The other route: $g^{-1}(${z}) = \\frac{${z} ${d < 0 ? '+' : '-'} ${Math.abs(d)}}{${c}} = ${y1}$, then $f^{-1}(${y1}) = \\frac{${y1} ${b < 0 ? '+' : '-'} ${Math.abs(b)}}{${a}} = ${x0}$.`,
      `Check: $f(${x0}) = ${a} \\cdot ${paren(x0)}${plus(b)} = ${y1}$ and $g(${y1}) = ${c} \\cdot ${paren(y1)}${plus(d)} = ${z}$.`,
    ],
  };
}
const COMP_FIXED = { a: 3, b: -5, c: -2, d: 7, x0: 4 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const drawArrows = (s, d, arrows, gap = 250) => s.stagger(arrows.map(([i, j]) => () => d.addArrow(i, j)), gap);

/** Two diagrams side by side, the middle set Y drawn in both: X → Y at x 120/340, Y → Z at x 570/790. */
const chain = (s, { y, spacing, X, Y, Z, labels = [null, null], names, visible = false }) => [
  s.mapDiagram({ x: 230, y, gap: 220, spacing, domain: X, codomain: Y, arrows: [], labels: labels[0], name: names[0], visible }),
  s.mapDiagram({ x: 680, y, gap: 220, spacing, domain: Y, codomain: Z, arrows: [], labels: labels[1], name: names[1], visible }),
];

// ---------------------------------------------------------------- lecture

export default {
  id: 'inverse-composition',
  title: 'Inverses and composition',
  goals: [
    'Decide whether a function has an inverse, and evaluate the inverse at a value',
    'Find the inverse of a function on an infinite domain by solving $y = f(x)$ for $x$',
    'Compose functions, find the domain, target and range of a composition, and see that order matters',
    'Relate a bijection, its inverse and the identity, and know which properties composition preserves',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'undo',
      title: 'Undoing a function',
      scene(s) {
        const d = s.mapDiagram({ x: 270, y: 310, domain: LET, codomain: LET, arrows: [], labels: null, name: 'f', gap: 280, spacing: 66, visible: false });
        const rule = tl(s, 'f^{-1}(y) = x \\iff f(x) = y', 490, 130, { color: C.purple });
        const ex = tl(s, `f(${LET[EX]}) = ${LET[EX_IMG]},\\ \\ f^{-1}(${LET[EX_IMG]}) = ${LET[EX]}`, 490, 200);
        const back = tl(s, `f^{-1}(${LET[BACK]}) = ${LET[BACK_PRE]}`, 490, 265, { color: C.blue });
        const pairsL = note(s, 'swap the entries of every pair', 490, 350);
        const pairs = tl(s, 'f^{-1} = \\{(y, x) : (x, y) \\in f\\}', 490, 410, { size: 32, color: C.green });
        return { d, rule, ex, back, pairsL, pairs };
      },
      steps: [
        {
          say: 'A toy cipher shifts each of five letters two places along, wrapping around at the end. Every letter is used exactly once, so this is a bijection.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await drawArrows(s, o.d, ENC_ARROWS);
          },
        },
        {
          say: 'To decrypt, reverse every arrow. The result is again a function, called the inverse, $f^{-1}${f inverse}.',
          do: (s, o) => o.d.invert(),
        },
        {
          say: 'The inverse sends each output back to the input it came from: $f^{-1}(y) = x${f inverse of y equals x} exactly when $f(x) = y${f of x equals y}. Since $f(b) = d${f of b equals d}, decrypting $d${d} gives $b${b}.',
          do: async (s, o) => {
            await o.rule.write();
            await s.all(o.d.highlightElement('dom', EX, 'teal'), o.d.highlightElement('cod', EX_IMG, 'teal'), o.ex.write());
            await o.back.fadeIn();
          },
        },
        {
          say: 'As a set of pairs, the inverse simply swaps the two entries of every pair in $f${f}.',
          do: async (s, o) => {
            await o.pairsL.fadeIn();
            await o.pairs.write();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'no-inverse',
      title: 'When reversing fails',
      scene(s) {
        const opts = { y: 225, gap: 200, spacing: 64, arrows: [], labels: null, visible: false };
        const g = s.mapDiagram({ ...opts, x: 245, domain: G_DOM, codomain: G_COD, arrows: G_ARROWS, name: 'g' });
        const h = s.mapDiagram({ ...opts, x: 715, domain: H_DOM, codomain: H_COD, arrows: H_ARROWS, name: 'h' });
        const gS = s.stamp(`two outputs for $${G_SPLIT[0]}$`, { x: 245, y: 401, color: 'red', size: 30 });
        const hS = s.stamp(`no output for $${H_BLANK[0]}$`, { x: 715, y: 401, color: 'red', size: 30 });
        const card = s.defCard({
          kind: 'theorem',
          y: 511,
          width: 860,
          title: false,
          body: 'A function $f: X \\to Y$ has an inverse $f^{-1}: Y \\to X$ **if and only if** $f$ is a bijection.',
          visible: false,
        });
        return { g, h, gS, hS, card };
      },
      steps: [
        {
          say: 'Reverse the arrows of $g${g}, which is not one-to-one. Now $y_1${y one} has two arrows leaving it, so the reversed rule gives it two outputs: not a function.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await o.g.invert();
            await o.g.showCollision();
            await o.gS.slam();
          },
        },
        {
          say: 'Reverse $h${h}, which is not onto. Nothing leaves $z_2${z two}, so the reversed rule gives no output there.',
          do: async (s, o) => {
            await o.h.fadeIn({ shift: [0, 0] });
            await o.h.invert();
            await o.h.showMissed();
            await o.hS.slam();
          },
        },
        {
          say: 'So a function has an inverse exactly when it is a bijection. One-to-one stops the reverse from splitting, and onto stops it from coming up empty.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'solve-inverse',
      title: 'An inverse from a formula',
      scene(s) {
        const head = tc(s, `f: \\mathbb{R} \\to \\mathbb{R},\\quad f(x) = ${lin(SA, SB)}`, 480, 70, { size: 38 });
        const l1 = tc(s, `y = ${lin(SA, SB)}`, 250, 160);
        const l2 = tc(s, `y${plus(-SB)} = ${SA}x`, 250, 240);
        const l3 = tc(s, `x = ${S_INV}`, 250, 330);
        const l4 = tc(s, `f^{-1}(y) = ${S_INV}`, 250, 445, { size: 38, color: C.green });
        const chkL = note(s, 'check: undo, then redo', 450, 160);
        const chk = tl(s, `f^{-1}(f(x)) = \\frac{(${lin(SA, SB)})${plus(-SB)}}{${SA}} = x`, 450, 240, { size: 30 });
        const val = tl(s, `f(${S_X}) = ${S_Y} \\ \\Rightarrow\\ f^{-1}(${S_Y}) = ${S_X}`, 450, 325, { size: 32, color: C.blue });
        const trap = tl(s, 'f^{-1}(y) \\neq \\frac{1}{f(y)}', 450, 430, { color: C.yellow });
        const trapL = note(s, 'inverse, not reciprocal', 450, 510, { color: C.yellow });
        return { head, l1, l2, l3, l4, chkL, chk, val, trap, trapL };
      },
      steps: [
        {
          say: 'To find a formula for an inverse, write $y = f(x)${y equals f of x} and solve for $x${x}.',
          do: async (s, o) => {
            await o.head.write();
            await o.l1.write();
          },
        },
        {
          say: 'Add three to both sides, then divide by four. That expresses $x${x} in terms of $y${y}, and that expression is the inverse.',
          do: async (s, o) => {
            await o.l2.write();
            await o.l3.write();
            await o.l4.write();
          },
        },
        {
          say: 'Check it: applying $f${f} and then $f^{-1}${f inverse} gives back $x${x}. For example $f(3) = 9${f of three equals nine}, so $f^{-1}(9) = 3${f inverse of nine equals three}.',
          do: async (s, o) => {
            await o.chkL.fadeIn();
            await o.chk.write();
            await o.val.write();
          },
        },
        {
          say: 'Here is the trap: the little minus one means the inverse function, not one over $f${f}. The reciprocal is a different function entirely.',
          do: async (s, o) => {
            await o.trap.write();
            await o.trapL.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-inverse',
      kind: 'blanks',
      title: 'Evaluate inverses',
      say: 'Your turn. To evaluate an inverse, ask which input produced the given output.',
      prompt: `The bijection $h: ${texList(TB_DOM)} \\to ${texList([...TB_IMG].sort((p, q) => p - q))}$ is $h = ${texList(TB_DOM.map((x, i) => `(${x}, ${TB_IMG[i]})`))}$, and $g: \\mathbb{R} \\to \\mathbb{R}$ is $g(x) = ${lin(BA, BB)}$. Type each value (fractions like 2/3 are fine), then choose the formula for $g^{-1}$.`,
      lines: [
        ...TB_ASK.map((y, k) => [`h^{-1}(${y}) =`, { id: `h${k}`, answer: { type: 'number', value: String(TB_ANS[k]) }, hint: `Find the pair whose second entry is $${y}$.` }]),
        ...B_ASK.map((y, k) => [`g^{-1}(${y}) =`, { id: `g${k}`, answer: { type: 'number', value: fracStr(...B_ANS[k]) }, hint: `Solve $${lin(BA, BB)} = ${y}$.` }]),
        [
          'g^{-1}(y) =',
          { id: 'gen', chips: ['\\frac{y + 4}{3}', '\\frac{y - 4}{3}', '3y - 4', '\\frac{1}{3y - 4}'], answer: '\\frac{y + 4}{3}', hint: 'Undo $g$ in reverse order: add $4$, then divide by $3$.' },
        ],
      ],
      solution: [
        ...TB_ASK.map((y, k) => `$h(${TB_ANS[k]}) = ${y}$, so $h^{-1}(${y}) = ${TB_ANS[k]}$.`),
        ...B_ASK.map((y, k) => `$${lin(BA, BB)} = ${y} \\Rightarrow ${BA}x = ${B_ANS[k][0]} \\Rightarrow g^{-1}(${y}) = ${fracTex(...B_ANS[k])}$.`),
        `In general $y = ${lin(BA, BB)}$ gives $g^{-1}(y) = \\frac{y + ${-BB}}{${BA}}$. The reciprocal $\\frac{1}{3y - 4}$ is the classic wrong turn.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'compose',
      title: 'Composition: one function after another',
      scene(s) {
        const [f, g] = chain(s, { y: 250, spacing: 56, X: USERS, Y: UIDS, Z: SERVERS, labels: [['X', 'Y'], ['Y', 'Z']], names: ['f', 'g'] });
        const gf = s.mapDiagram({ x: 300, y: 270, gap: 300, spacing: 72, domain: USERS, codomain: SERVERS, arrows: [], labels: ['X', 'Z'], name: 'g ∘ f', visible: false });
        const sig = tl(s, 'g \\circ f: X \\to Z', 560, 150);
        const def = tl(s, '(g \\circ f)(x) = g(f(x))', 560, 220, { color: C.purple });
        const dom = note(s, 'domain $X$, target $Z$', 560, 310);
        const ran = tl(s, `\\text{range} = ${texList(GF_RANGE.map((j) => SERVERS[j]))}`, 560, 390, { color: C.green });
        return { f, g, gf, sig, def, dom, ran };
      },
      steps: [
        {
          say: 'Two lookups in a row. $f${f} gives each user an ID, and $g${g} sends each ID to the server that stores its data.',
          do: async (s, o) => {
            await s.all(o.f.fadeIn({ shift: [0, 0] }), o.g.fadeIn({ shift: [0, 0] }));
            await drawArrows(s, o.f, toArrows(F_OF), 200);
            await drawArrows(s, o.g, toArrows(G_OF), 200);
          },
        },
        {
          say: 'Where does user two end up? Follow $f${f} to sixty-three, then $g${g} to server one. That is $g(f(u_2))${g of f of u two}.',
          do: (s, o) =>
            s.stagger(
              [() => o.f.highlightElement('dom', TR, 'teal'), () => o.g.highlightElement('dom', F_OF[TR], 'teal'), () => o.g.highlightElement('cod', GF_OF[TR], 'teal')],
              500,
            ),
        },
        {
          say: 'Doing one and then the other is the composition $g \\circ f${g composed with f}: $(g \\circ f)(x) = g(f(x))${g composed with f, of x, equals g of f of x}. It only makes sense when the outputs of $f${f} are inputs of $g${g}.',
          do: async (s, o) => {
            await s.all(o.f.fadeOut(), o.g.fadeOut());
            await o.gf.fadeIn({ shift: [0, 0] });
            await s.all(drawArrows(s, o.gf, toArrows(GF_OF), 200), o.sig.write());
            await o.def.write();
          },
        },
        {
          say: 'Its domain is $X${X}, where $f${f} starts, and its target is $Z${Z}, where $g${g} ends. The range is only what is actually reached: here server two is never used.',
          do: async (s, o) => {
            await o.dom.fadeIn();
            await s.all(...GF_RANGE.map((j) => o.gf.highlightElement('cod', j, 'green')), o.gf.showMissed());
            await o.ran.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'order-matters',
      title: 'Order matters',
      scene(s) {
        const head = tc(s, 'f(x) = 2x, \\qquad g(x) = x + 1 \\qquad (\\text{on } \\mathbb{Z})', 480, 60, { size: 36 });
        const gf = tc(s, '(g \\circ f)(x) = g(2x) = 2x + 1', 480, 130, { color: C.blue });
        const fg = tc(s, '(f \\circ g)(x) = f(x + 1) = 2x + 2', 480, 195, { color: C.red });
        const at = tc(s, `(g \\circ f)(${O_X}) = ${GF_X} \\neq ${FG_X} = (f \\circ g)(${O_X})`, 480, 260, { size: 34, color: C.yellow });
        const card = s.defCard({
          kind: 'warning',
          y: 400,
          width: 860,
          body: 'Composition is **not commutative**: $g \\circ f$ and $f \\circ g$ are usually different. Read right to left: in $g \\circ f$, $f$ acts first.',
          visible: false,
        });
        const three = tc(s, `h(x) = x^2:\\quad (h \\circ g \\circ f)(${O_X}) = h(g(f(${O_X}))) = h(${GF_X}) = ${HGF_X}`, 480, 526, { size: 30 });
        return { head, gf, fg, at, card, three };
      },
      steps: [
        {
          say: 'Take $f(x) = 2x${f of x equals two x} and $g(x) = x + 1${g of x equals x plus one}. In binary, $f${f} shifts left one place and $g${g} adds one.',
          do: (s, o) => o.head.write(),
        },
        {
          say: 'The composition $g \\circ f${g composed with f} doubles first, then adds one, giving $2x + 1${two x plus one}.',
          do: (s, o) => o.gf.write(),
        },
        {
          say: 'The other order adds one first, then doubles, giving $2x + 2${two x plus two}. At five, one gives eleven and the other gives twelve.',
          do: async (s, o) => {
            await o.fg.write();
            await o.at.write();
          },
        },
        {
          say: 'So order matters: composition is not commutative. Longer chains read the same way, right to left, so $h \\circ g \\circ f${h composed with g composed with f} applies $f${f} first and $h${h} last.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.three.write();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'identity',
      title: 'Inverse and identity',
      scene(s) {
        const [f, fi] = chain(s, { y: 250, spacing: 52, X: LET, Y: LET, Z: LET, names: ['f', 'f^{-1}'] });
        const ids = tc(s, 'f^{-1} \\circ f = \\mathrm{id}_X, \\qquad f \\circ f^{-1} = \\mathrm{id}_Y', 480, 465, { size: 36, color: C.green });
        const idDef = tc(s, '\\mathrm{id}_X(x) = x \\ \\text{ for every } x \\in X', 480, 530, { size: 32, color: C.muted });
        const socks = tc(s, '(g \\circ f)^{-1} = f^{-1} \\circ g^{-1}', 480, 190, { size: 44, color: C.blue });
        const socksL = s.text('undo the last step first: shoes come off before socks', { x: 480, y: 270, size: 30, color: C.muted, visible: false });
        return { f, fi, ids, idDef, socks, socksL };
      },
      steps: [
        {
          say: 'Run the cipher, then its inverse: encrypt with $f${f}, then decrypt with $f^{-1}${f inverse}.',
          do: async (s, o) => {
            await s.all(o.f.fadeIn({ shift: [0, 0] }), o.fi.fadeIn({ shift: [0, 0] }));
            await drawArrows(s, o.f, ENC_ARROWS, 150);
            await drawArrows(s, o.fi, DEC_ARROWS, 150);
          },
        },
        {
          say: 'Follow $b${b}: encryption sends it to $d${d}, and decryption brings it straight back to $b${b}. Every letter makes the same round trip.',
          do: (s, o) =>
            s.stagger([() => o.f.highlightElement('dom', EX, 'teal'), () => o.fi.highlightElement('dom', ENC[EX], 'teal'), () => o.fi.highlightElement('cod', DEC[ENC[EX]], 'teal')], 500),
        },
        {
          say: 'A round trip that changes nothing is the identity function. So $f^{-1} \\circ f${f inverse composed with f} is the identity on $X${X}, and $f \\circ f^{-1}${f composed with f inverse} is the identity on $Y${Y}.',
          do: async (s, o) => {
            await o.ids.write();
            await o.idDef.fadeIn();
          },
        },
        {
          say: 'To undo a composition, undo the last step first: $(g \\circ f)^{-1} = f^{-1} \\circ g^{-1}${the inverse of g composed with f is f inverse composed with g inverse}. Shoes come off before socks.',
          do: async (s, o) => {
            await s.all(o.f.fadeOut(), o.fi.fadeOut());
            await o.socks.write();
            await o.socksL.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-compose',
      kind: 'try',
      title: 'Compose two formulas',
      say: 'Your turn. Remember which function acts first.',
      prompt: `Let $f, g: \\mathbb{R} \\to \\mathbb{R}$ with $f(x) = ${lin(CA, CB)}$ and $g(x) = x^2$. Which formula is $(g \\circ f)(x)$?`,
      answer: { type: 'choice', value: COMP_ANSWER },
      choices: COMP_CHOICES.map((c) => ({
        id: c.id,
        label: `$${c.tex}$`,
        why: {
          a: `Right: $f$ acts first, so $g(f(x)) = (${lin(CA, CB)})^2 = ${c.tex}$.`,
          b: `That is $f(g(x)) = ${CA}x^2 ${CB < 0 ? '-' : '+'} ${Math.abs(CB)}$: the order is reversed.`,
          c: `Squaring a difference needs the middle term: $(${lin(CA, CB)})^2 \\neq (${CA}x)^2 + (${CB})^2$.`,
          d: 'That is the product $f(x) \\cdot g(x)$, not a composition.',
        }[c.id],
      })),
      hint: '$(g \\circ f)(x) = g(f(x))$: put the whole expression $f(x)$ in place of $x$ in $g$.',
      solution: [
        `$(g \\circ f)(x) = g(f(x)) = g(${lin(CA, CB)}) = (${lin(CA, CB)})^2 = ${COMP_CHOICES.find((c) => c.right).tex}$.`,
        `For contrast, $(f \\circ g)(x) = f(x^2) = ${CA}x^2 ${CB < 0 ? '-' : '+'} ${Math.abs(CB)}$, a different function.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'preserved',
      title: 'What composition preserves',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          y: 110,
          width: 860,
          title: false,
          body: 'Let $f: X \\to Y$ and $g: Y \\to Z$. If both are **one-to-one**, so is $g \\circ f$. If both are **onto**, so is $g \\circ f$. So bijections compose to bijections.',
          visible: false,
        });
        const p = s.proof({ x: 480, y: 205, width: 840, size: 30 });
        return { card, p };
      },
      steps: [
        {
          say: 'Composition keeps the good properties. If both functions are one-to-one, so is their composition, and the same goes for onto.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Suppose $g \\circ f${g composed with f} sends $a${a} and $b${b} to the same place. That says $g(f(a)) = g(f(b))${g of f of a equals g of f of b}, and since $g${g} is one-to-one, $f(a) = f(b)${f of a equals f of b}.',
          do: async (s, o) => {
            await o.p.add('Let $a, b \\in X$ with $(g \\circ f)(a) = (g \\circ f)(b)$.', { kind: 'assume', why: 'assumption' });
            await o.p.add('g(f(a)) = g(f(b))', { why: 'definition of $\\circ$' });
            await o.p.add('f(a) = f(b)', { why: '$g$ one-to-one' });
          },
        },
        {
          say: 'Since $f${f} is one-to-one too, $a = b${a equals b}. So the composition is one-to-one.',
          do: async (s, o) => {
            await o.p.add('a = b', { why: '$f$ one-to-one' });
            await o.p.add('So $g \\circ f$ is one-to-one.', { kind: 'conclude' });
            await o.p.qed();
          },
        },
        {
          say: 'For onto, work backwards from any $z${z} in $Z${Z}. Since $g${g} is onto, some $y${y} has $g(y) = z${g of y equals z}; since $f${f} is onto, some $x${x} has $f(x) = y${f of x equals y}, and then $g(f(x)) = z${g of f of x equals z}.',
          do: async (s, o) => {
            await o.p.clear();
            await o.p.add('Let $z \\in Z$.', { kind: 'assume', why: 'arbitrary target' });
            await o.p.add('Some $y \\in Y$ has $g(y) = z$.', { why: '$g$ onto' });
            await o.p.add('Some $x \\in X$ has $f(x) = y$.', { why: '$f$ onto' });
            await o.p.add('So $(g \\circ f)(x) = g(y) = z$: $g \\circ f$ is onto.', { kind: 'conclude' });
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'converse-trap',
      title: 'It does not run backwards',
      scene(s) {
        const [f, g] = chain(s, { y: 215, spacing: 72, X: TX, Y: TY, Z: TZ, labels: [['X', 'Y'], ['Y', 'Z']], names: ['f', 'g'] });
        const st = s.stamp(`$g \\circ f$ is ${T_GF_BIJ ? 'a bijection' : 'not a bijection'}`, { x: 480, y: 385, color: T_GF_BIJ ? 'green' : 'red', size: 32 });
        const fN = tc(s, `f \\text{ misses } ${TY[T_F_MISS[0]]}`, 250, 385, { size: 32, color: C.red });
        const gN = tc(s, `g \\text{ is not one-to-one}`, 650, 385, { size: 32, color: C.red });
        const card = s.defCard({
          kind: 'theorem',
          y: 500,
          width: 860,
          title: false,
          body: 'What does follow: if $g \\circ f$ is one-to-one, then $f$ is one-to-one; if $g \\circ f$ is onto, then $g$ is onto.',
          visible: false,
        });
        return { f, g, st, fN, gN, card };
      },
      steps: [
        {
          say: 'Does the theorem run backwards? Here $f${f} sends a single point to $y_1${y one}, and $g${g} sends both $y_1${y one} and $y_2${y two} to $z${z}.',
          do: async (s, o) => {
            await s.all(o.f.fadeIn({ shift: [0, 0] }), o.g.fadeIn({ shift: [0, 0] }));
            await drawArrows(s, o.f, T_F);
            await drawArrows(s, o.g, T_G);
          },
        },
        {
          say: 'The composition sends the one element of $X${X} to the one element of $Z${Z}. That is a bijection.',
          do: (s, o) => o.st.slam(),
        },
        {
          say: 'Yet neither piece is a bijection: $f${f} misses $y_2${y two}, and $g${g} has a collision. A bijective composition does not make both pieces bijections.',
          do: async (s, o) => {
            await o.st.fadeOut();
            await s.all(o.f.showMissed(), o.g.highlightElement('dom', T_F_MISS[0], 'red'), o.g.showCollision(), o.fN.fadeIn(), o.gN.fadeIn());
          },
        },
        {
          say: 'Half of it does survive. If $g \\circ f${g composed with f} is one-to-one, then $f${f} is; and if $g \\circ f${g composed with f} is onto, then $g${g} is.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-compose-inverse',
      kind: 'workout',
      title: 'Undo a composition',
      say: 'Grab paper. Try it both ways: compose first, or undo the last step first.',
      ...compItem(COMP_FIXED),
      generate(rand) {
        const a = rand.pick([2, 3, 4, 5, -2, -3]);
        const c = rand.pick([2, 3, 4, -2, -3, -4]);
        const b = rand.pick([-9, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8]);
        const d = rand.pick([-8, -6, -5, -3, -1, 1, 2, 4, 5, 7, 9]);
        const x0 = rand.int(-6, 6);
        return compItem({ a, b, c, d, x0 });
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-inverse',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain inverses and composition in your own words.',
      prompt: 'Explain why a function $f: X \\to Y$ has an inverse exactly when it is a bijection: what goes wrong with the reversed arrows otherwise? Then describe how $f^{-1}$ relates to composition and the identity function.',
      points: [
        'The inverse reverses every pair: $f^{-1}(y) = x$ exactly when $f(x) = y$.',
        'If $f$ is not one-to-one, some $y$ comes from two inputs, so the reversed rule gives $y$ two outputs.',
        'If $f$ is not onto, some $y$ comes from no input, so the reversed rule gives $y$ no output.',
        'For a bijection, $f^{-1} \\circ f = \\mathrm{id}_X$ and $f \\circ f^{-1} = \\mathrm{id}_Y$; composition applies the right-hand function first.',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $f^{-1}$ exists exactly when $f$ is a bijection; $f^{-1}(y) = x \\iff f(x) = y$.', 75),
          recapItem(s, '• For a formula, write $y = f(x)$ and solve for $x$; the inverse is not $1/f$.', 175),
          recapItem(s, '• $(g \\circ f)(x) = g(f(x))$: $f$ first. Order matters, and $f^{-1} \\circ f = \\mathrm{id}_X$.', 275),
          recapItem(s, '• Composition keeps one-to-one, onto and bijective, but not the other way round.', 375),
          recapItem(s, 'Next: logarithms, the inverses of exponential functions.', 475, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A function has an inverse exactly when it is a bijection, and the inverse sends each output back to its input.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To invert a formula, write $y = f(x)${y equals f of x} and solve for $x${x}. And the inverse is never the reciprocal.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Composition applies the right-hand function first, order matters, and a function followed by its inverse is the identity.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Composing one-to-one functions gives a one-to-one function, and likewise for onto. The reverse does not hold.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: logarithms, which are the inverses of exponential functions.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
