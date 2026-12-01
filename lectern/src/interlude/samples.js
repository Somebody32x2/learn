/**
 * Sample interlude beats for #/kit: one of every kind and every answer type, with small linear-algebra, logic and
 * calculus examples. Default export: an array of plain interlude beats (render each with renderInterlude).
 */
import { arcLength } from '../core/calc.js';

const det2 = (a, b, c, d) => a * d - b * c;

export default [
  // ---------------------------------------------------------------- try
  {
    id: 'kit-try-choice',
    kind: 'try',
    title: 'Your turn',
    say: 'Pause and try this one.',
    prompt: 'In the echelon form shown, which column holds the **second** pivot?',
    figure: (s) => {
      s.tex('\\begin{bmatrix} \\boxed{1} & 2 & -1 & 3 \\\\ 0 & 0 & \\boxed{4} & 1 \\\\ 0 & 0 & 0 & 0 \\end{bmatrix}', { x: 480, y: 300, size: 64 });
    },
    answer: { type: 'choice', value: 'c3' },
    choices: [
      { id: 'c1', label: 'Column 1', why: 'Column 1 holds the first pivot.' },
      { id: 'c2', label: 'Column 2', why: 'Row 2 has a zero in column 2, so no pivot there.' },
      { id: 'c3', label: 'Column 3', why: 'The first nonzero entry of row 2 sits in column 3.' },
      { id: 'c4', label: 'Column 4', why: 'Row 2 already has a nonzero entry before column 4.' },
    ],
    hint: 'Look for the first nonzero entry of row 2.',
    solution: ['A pivot is the first nonzero entry of a nonzero row.', 'Row 2 is $(0, 0, 4, 1)$, so its pivot is in column 3.'],
  },
  {
    id: 'kit-try-multi',
    kind: 'try',
    title: 'Your turn',
    say: 'Select every statement that is a tautology.',
    prompt: 'Which of these are tautologies? Select all that apply.',
    answer: { type: 'multi', value: ['a', 'c'] },
    choices: [
      { id: 'a', label: '$P \\lor \\neg P$' },
      { id: 'b', label: '$P \\to \\neg P$', why: '$P \\to \\neg P$ is false when $P$ is true.' },
      { id: 'c', label: '$(P \\land Q) \\to P$' },
      { id: 'd', label: '$P \\to (P \\land Q)$', why: 'Take $P$ true and $Q$ false.' },
    ],
    solution: ['A tautology is true in every row of its truth table.', '$P \\lor \\neg P$ and $(P \\land Q) \\to P$ never fail; the other two fail for $P$ true.'],
  },
  {
    id: 'kit-try-number',
    kind: 'try',
    title: 'Your turn',
    say: 'Compute this determinant.',
    prompt: 'Compute $\\det \\begin{bmatrix} 2 & 1 \\\\ 3 & 4 \\end{bmatrix}$.',
    answer: { type: 'number', value: 5 },
    hint: 'For a $2 \\times 2$ matrix, $\\det = ad - bc$.',
    solution: ['$\\det = 2 \\cdot 4 - 1 \\cdot 3 = 8 - 3 = 5$.'],
  },
  {
    id: 'kit-try-vector',
    kind: 'try',
    title: 'Your turn',
    say: 'Multiply the matrix by the vector.',
    prompt: 'Compute $A\\mathbf{x}$ for $A = \\begin{bmatrix} 1 & 2 \\\\ 0 & 1 \\end{bmatrix}$ and $\\mathbf{x} = \\begin{bmatrix} 1 \\\\ 1 \\end{bmatrix}$.',
    answer: { type: 'vector', value: ['3', '1'] },
    hint: '$A\\mathbf{x}$ is $x_1$ times column 1 plus $x_2$ times column 2.',
    solution: ['$A\\mathbf{x} = 1\\begin{bmatrix}1\\\\0\\end{bmatrix} + 1\\begin{bmatrix}2\\\\1\\end{bmatrix} = \\begin{bmatrix}3\\\\1\\end{bmatrix}$.'],
  },
  {
    id: 'kit-try-matrix',
    kind: 'try',
    title: 'Your turn',
    say: 'Write down the transpose.',
    prompt: 'Write $A^T$ for $A = \\begin{bmatrix} 1 & 2 & 3 \\\\ 4 & 5 & 6 \\end{bmatrix}$.',
    answer: { type: 'matrix', value: [[1, 4], [2, 5], [3, 6]] },
    hint: 'Row $i$ of $A^T$ is column $i$ of $A$.',
    solution: ['The columns of $A$ become the rows of $A^T$.'],
  },
  {
    id: 'kit-try-text',
    kind: 'try',
    title: 'Your turn',
    say: 'Name this kind of function.',
    prompt: 'A function that is both one-to-one and onto is called ___.',
    answer: { type: 'text', accept: ['bijective', 'a bijection', 'bijection', 'one-to-one correspondence', 'a one-to-one correspondence'] },
    solution: ['One-to-one (injective) and onto (surjective) together make a **bijection**.'],
  },
  {
    id: 'kit-try-set',
    kind: 'try',
    title: 'Your turn',
    say: 'List the elements of this set.',
    prompt: 'List the elements of $\\{x \\in \\mathbb{Z} : x^2 < 5\\}$, separated by commas.',
    answer: { type: 'set', value: ['-2', '-1', '0', '1', '2'] },
    hint: 'Negative integers count too.',
    solution: ['$x^2 < 5$ holds for $x = 0, \\pm 1, \\pm 2$ and fails from $|x| = 3$ on.'],
  },

  // ---------------------------------------------------------------- blanks
  {
    id: 'kit-blanks',
    kind: 'blanks',
    title: 'Fill in the blanks',
    say: 'Fill in the missing pieces.',
    prompt: 'Complete the identities.',
    lines: [
      ['\\det(AB) = ', { id: 'a', chips: ['\\det A', '\\det B', '\\det(A+B)'], answer: '\\det A', hint: 'The determinant is multiplicative.' }, '\\cdot', { id: 'b', chips: ['\\det A', '\\det B', '\\det(A+B)'], answer: '\\det B' }],
      ['\\det\\begin{bmatrix}2&0\\\\0&3\\end{bmatrix} = ', { id: 'c', answer: { type: 'number', value: 6 }, hint: 'Multiply the diagonal entries.' }],
      ['\\neg(P \\land Q) \\equiv ', { id: 'd', chips: ['\\neg P \\lor \\neg Q', '\\neg P \\land \\neg Q', 'P \\lor Q'], answer: '\\neg P \\lor \\neg Q', hint: 'De Morgan swaps $\\land$ and $\\lor$.' }],
    ],
    solution: ['$\\det(AB) = \\det A \\cdot \\det B$.', 'A diagonal matrix has determinant equal to the product of its diagonal: $2 \\cdot 3 = 6$.', 'De Morgan: $\\neg(P \\land Q) \\equiv \\neg P \\lor \\neg Q$.'],
  },

  {
    id: 'kit-blanks-matrix',
    kind: 'blanks',
    title: 'Fill in the blanks',
    say: 'Finish the row operation.',
    prompt: 'Apply $R_2 \\to R_2 - 2R_1$ to the augmented matrix.',
    lines: [
      [
        { matrix: [['1', '2', '4'], ['2', '5', '7']], augment: 2 },
        '\\;\\sim\\;',
        {
          matrix: [
            ['1', '2', '4'],
            [{ id: 'm21', answer: { type: 'number', value: 0 }, hint: '$2 - 2 \\cdot 1$' }, { id: 'm22', answer: { type: 'number', value: 1 } }, { id: 'm23', chips: ['-1', '3', '-2'], answer: '-1', hint: '$7 - 2 \\cdot 4$' }],
          ],
          augment: 2,
        },
      ],
      ['\\mathbf{x} = ', { matrix: [[{ id: 'x1', answer: { type: 'number', value: 6 } }], [{ id: 'x2', answer: { type: 'number', value: -1 } }]] }],
    ],
    solution: ['Row 2 becomes $(2, 5, 7) - 2(1, 2, 4) = (0, 1, -1)$.', 'Back substitution: $x_2 = -1$, then $x_1 = 4 - 2x_2 = 6$.'],
  },

  {
    id: 'kit-blanks-tex',
    kind: 'blanks',
    title: 'Fill in the blanks',
    say: 'Fill in the pieces of these formulas.',
    prompt: 'Complete the inverse of a $2 \\times 2$ matrix and the length of a vector.',
    lines: [
      [
        'A^{-1} = ',
        {
          tex: '\\frac{1}{\\blank{det}} \\begin{bmatrix} d & \\blank{b} \\\\ -c & a \\end{bmatrix}',
          blanks: {
            det: { chips: ['ad - bc', 'ad + bc', 'ab - cd'], answer: 'ad - bc', hint: 'The determinant.' },
            b: { chips: ['-b', 'b', '-c'], answer: '-b', hint: 'Swap the diagonal, negate the off-diagonal.' },
          },
        },
      ],
      [
        '\\left\\| \\begin{bmatrix} 3 \\\\ 4 \\end{bmatrix} \\right\\| = ',
        { tex: '\\sqrt{3^{\\blank{p}} + 4^2} = \\blank{len}', blanks: { p: { answer: { type: 'number', value: 2 } }, len: { answer: { type: 'number', value: 5 }, hint: '$\\sqrt{25}$' } } },
      ],
    ],
    solution: ['$A^{-1} = \\frac{1}{ad - bc}\\begin{bmatrix} d & -b \\\\ -c & a \\end{bmatrix}$ when $ad - bc \\neq 0$.', '$\\sqrt{3^2 + 4^2} = \\sqrt{25} = 5$.'],
  },

  // ---------------------------------------------------------------- workout
  {
    id: 'kit-wo-matrix',
    kind: 'workout',
    title: 'Work it out',
    say: 'Grab paper and row reduce this matrix.',
    prompt: 'Row reduce $\\begin{bmatrix} 1 & 2 & 4 \\\\ 2 & 5 & 7 \\end{bmatrix}$ to reduced echelon form.',
    answer: { type: 'matrix', value: [[1, 0, 6], [0, 1, -1]] },
    hints: ['Start with $R_2 \\to R_2 - 2R_1$.', 'Then clear the entry above the second pivot with $R_1 \\to R_1 - 2R_2$.'],
    solution: ['$R_2 \\to R_2 - 2R_1$: $\\begin{bmatrix} 1 & 2 & 4 \\\\ 0 & 1 & -1 \\end{bmatrix}$.', '$R_1 \\to R_1 - 2R_2$: $\\begin{bmatrix} 1 & 0 & 6 \\\\ 0 & 1 & -1 \\end{bmatrix}$.'],
  },
  {
    id: 'kit-wo-matrix-free',
    kind: 'workout',
    title: 'Work it out',
    say: 'Find the product, including its size.',
    prompt: 'Compute $AB$ for $A = \\begin{bmatrix} 1 & 2 \\end{bmatrix}$ and $B = \\begin{bmatrix} 3 \\\\ 4 \\end{bmatrix}$, then $BA$. Enter $BA$ (pick the size yourself).',
    answer: { type: 'matrix', free: true, value: [[3, 6], [4, 8]] },
    hints: ['$B$ is $2 \\times 1$ and $A$ is $1 \\times 2$, so $BA$ is $2 \\times 2$.'],
    solution: ['$BA = \\begin{bmatrix} 3 \\\\ 4 \\end{bmatrix}\\begin{bmatrix} 1 & 2 \\end{bmatrix} = \\begin{bmatrix} 3 & 6 \\\\ 4 & 8 \\end{bmatrix}$.'],
  },
  {
    id: 'kit-wo-vector',
    kind: 'workout',
    title: 'Work it out',
    say: 'Solve the system.',
    prompt: 'Solve $x_1 + x_2 = 3$, $x_1 - x_2 = 1$. Enter $\\mathbf{x}$.',
    answer: { type: 'vector', value: ['2', '1'] },
    hints: ['Add the equations.'],
    solution: ['Adding gives $2x_1 = 4$, so $x_1 = 2$ and $x_2 = 1$.'],
  },
  {
    id: 'kit-wo-number',
    kind: 'workout',
    title: 'Work it out',
    say: 'Compute this determinant by cofactor expansion.',
    prompt: 'Compute $\\det \\begin{bmatrix} 1 & 0 & 2 \\\\ 0 & 3 & 0 \\\\ 4 & 0 & 5 \\end{bmatrix}$.',
    answer: { type: 'number', value: -9 },
    hints: ['Expand along row 2: it has only one nonzero entry.'],
    solution: ['Expanding along row 2: $\\det = 3 \\cdot \\det\\begin{bmatrix} 1 & 2 \\\\ 4 & 5 \\end{bmatrix} = 3(5 - 8) = -9$.'],
  },
  {
    id: 'kit-wo-text',
    kind: 'workout',
    title: 'Work it out',
    say: 'Name the property.',
    prompt: 'A relation that is reflexive, symmetric and transitive is called an ___ relation.',
    answer: { type: 'text', accept: ['equivalence', 'equivalence relation'] },
    solution: ['Reflexive + symmetric + transitive = an **equivalence** relation.'],
  },
  {
    id: 'kit-wo-choice',
    kind: 'workout',
    title: 'Work it out',
    say: 'Decide whether the columns are independent.',
    prompt: 'Are the columns of $\\begin{bmatrix} 1 & 2 \\\\ 2 & 4 \\end{bmatrix}$ linearly independent?',
    answer: { type: 'choice', value: 'no' },
    choices: [
      { id: 'yes', label: 'Yes, they are independent' },
      { id: 'no', label: 'No, one is a multiple of the other' },
    ],
    solution: ['Column 2 is $2 \\times$ column 1, so the columns are dependent.'],
  },
  {
    id: 'kit-wo-solution',
    kind: 'workout',
    title: 'Work it out',
    say: 'Describe every solution in parametric vector form.',
    prompt: 'Write the solution set of $x_1 + 2x_2 - x_3 = 4$ in parametric vector form: a particular solution plus free directions.',
    answer: { type: 'solution', particular: ['4', '0', '0'], basis: [['-2', '1', '0'], ['1', '0', '1']] },
    hints: ['$x_2$ and $x_3$ are free.', 'Solve for $x_1 = 4 - 2x_2 + x_3$.'],
    solution: ['$\\mathbf{x} = \\begin{bmatrix}4\\\\0\\\\0\\end{bmatrix} + x_2\\begin{bmatrix}-2\\\\1\\\\0\\end{bmatrix} + x_3\\begin{bmatrix}1\\\\0\\\\1\\end{bmatrix}$.'],
  },
  {
    id: 'kit-wo-basis',
    kind: 'workout',
    title: 'Work it out',
    say: 'Find a basis for the null space.',
    prompt: 'Find a basis for $\\operatorname{Nul} \\begin{bmatrix} 1 & 1 & 1 \\end{bmatrix}$.',
    answer: { type: 'basis', value: [['-1', '1', '0'], ['-1', '0', '1']] },
    hints: ['Two of the three variables are free.'],
    solution: ['$x_1 = -x_2 - x_3$, so $\\mathbf{x} = x_2\\begin{bmatrix}-1\\\\1\\\\0\\end{bmatrix} + x_3\\begin{bmatrix}-1\\\\0\\\\1\\end{bmatrix}$; those two vectors form a basis.'],
  },
  {
    id: 'kit-wo-proof',
    kind: 'workout',
    title: 'Work it out',
    say: 'Prove this statement.',
    prompt: 'Prove: the sum of two odd integers is even.',
    answer: { type: 'proof' },
    hints: ['Write the odd integers as $2a + 1$ and $2b + 1$.'],
    solution: ['Let $m$ and $n$ be odd. Then $m = 2a + 1$ and $n = 2b + 1$ for some integers $a, b$.', 'So $m + n = 2a + 2b + 2 = 2(a + b + 1)$.', 'Since $a + b + 1$ is an integer, $m + n$ is even. $\\blacksquare$'],
    rubric: ['Starts from arbitrary odd integers (not examples)', 'Uses the definition of odd: $2k + 1$ with $k$ an integer', 'Writes the sum as $2 \\cdot (\\text{an integer})$', 'Concludes that the sum is even'],
  },
  {
    id: 'kit-wo-generate',
    kind: 'workout',
    title: 'Work it out',
    say: 'Here is one with fresh numbers whenever you want them.',
    prompt: 'Compute $\\det \\begin{bmatrix} 3 & 1 \\\\ 2 & 2 \\end{bmatrix}$.',
    answer: { type: 'number', value: 4 },
    hints: ['$\\det = ad - bc$.'],
    solution: ['$3 \\cdot 2 - 1 \\cdot 2 = 4$.'],
    generate: (rand) => {
      const [a, b, c, d] = [rand.nonzero(-5, 5), rand.int(-5, 5), rand.int(-5, 5), rand.nonzero(-5, 5)];
      const m = `\\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{bmatrix}`;
      return {
        prompt: `Compute $\\det ${m}$.`,
        answer: { type: 'number', value: det2(a, b, c, d) },
        solution: [`$(${a})(${d}) - (${b})(${c}) = ${det2(a, b, c, d)}$.`],
      };
    },
  },

  // ---------------------------------------------------------------- calculus answers (typed expressions)
  {
    id: 'kit-calc-number',
    kind: 'try',
    title: 'Your turn',
    say: 'Give the exact arc length.',
    prompt: 'Find the length of the helix $\\vec r(t) = \\langle \\cos t, \\sin t, t \\rangle$ for $0 \\le t \\le 2\\pi$. Give the exact value (try `2pi sqrt(2)` or `2π√2`).',
    // the key is computed, never typed: any exact form equal to it passes
    answer: { type: 'number', value: arcLength((t) => [Math.cos(t), Math.sin(t), t], 0, 2 * Math.PI), exact: true },
    hint: 'The speed $|\\vec r\\,\'(t)|$ is constant.',
    solution: ['$|\\vec r\\,\'(t)| = |\\langle -\\sin t, \\cos t, 1 \\rangle| = \\sqrt{2}$.', 'Length $= \\int_0^{2\\pi} \\sqrt{2}\\,dt = 2\\pi\\sqrt{2}$.'],
  },
  {
    id: 'kit-calc-expr',
    kind: 'try',
    title: 'Your turn',
    say: 'Take the partial derivative with respect to x.',
    prompt: 'Find $f_x$ for $f(x, y) = x^2 y + \\sin(xy)$.',
    answer: { type: 'expr', value: '2xy + y cos(xy)', vars: ['x', 'y'] },
    hint: 'Treat $y$ as a constant; the chain rule handles $\\sin(xy)$.',
    solution: ['$\\frac{\\partial}{\\partial x}(x^2 y) = 2xy$ and $\\frac{\\partial}{\\partial x}\\sin(xy) = y\\cos(xy)$.'],
  },
  {
    id: 'kit-calc-vector',
    kind: 'try',
    title: 'Your turn',
    say: 'Write down the gradient.',
    prompt: 'Find $\\nabla f$ for $f(x, y) = x^2 y + y^3$.',
    answer: { type: 'vector', value: ['2xy', 'x^2 + 3y^2'], vars: ['x', 'y'] },
    solution: ['$\\nabla f = \\langle f_x, f_y \\rangle = \\langle 2xy,\\; x^2 + 3y^2 \\rangle$.'],
  },
  {
    id: 'kit-calc-parallel',
    kind: 'try',
    title: 'Your turn',
    say: 'Any normal vector will do.',
    prompt: 'Give a normal vector to the plane $2x - y + 3z = 5$ (any nonzero multiple is fine).',
    answer: { type: 'vector', value: ['2', '-1', '3'], parallel: true },
    solution: ['The coefficients of $x, y, z$ form a normal vector: $\\langle 2, -1, 3 \\rangle$.'],
  },
  {
    id: 'kit-calc-equation',
    kind: 'try',
    title: 'Your turn',
    say: 'Write the tangent plane.',
    prompt: 'Find the tangent plane to $z = x^2 + y^2$ at $(1, 2, 5)$.',
    answer: { type: 'equation', value: 'z = 2x + 4y - 5', vars: ['x', 'y', 'z'] },
    hint: '$z - z_0 = f_x(x_0, y_0)(x - x_0) + f_y(x_0, y_0)(y - y_0)$.',
    solution: ['$f_x = 2x = 2$ and $f_y = 2y = 4$ at $(1, 2)$.', '$z - 5 = 2(x - 1) + 4(y - 2)$, so $z = 2x + 4y - 5$.'],
  },
  {
    id: 'kit-calc-line',
    kind: 'try',
    title: 'Your turn',
    say: 'Parametrize the line.',
    prompt: 'Parametrize the line through $(1, 2, 3)$ parallel to $\\langle 2, 0, -1 \\rangle$.',
    answer: { type: 'line', point: [1, 2, 3], dir: [2, 0, -1] },
    solution: ['$\\vec r(t) = \\langle 1, 2, 3 \\rangle + t\\langle 2, 0, -1 \\rangle = \\langle 1 + 2t,\\; 2,\\; 3 - t \\rangle$.'],
  },
  {
    id: 'kit-calc-points',
    kind: 'try',
    title: 'Your turn',
    say: 'List every critical point.',
    prompt: 'Find all critical points of $f(x, y) = x^3 - 3x + y^2$.',
    answer: { type: 'points', value: [['1', '0'], ['-1', '0']] },
    hint: 'Solve $f_x = 3x^2 - 3 = 0$ and $f_y = 2y = 0$.',
    solution: ['$f_x = 0$ gives $x = \\pm 1$; $f_y = 0$ gives $y = 0$.', 'Critical points: $(1, 0)$ and $(-1, 0)$.'],
  },
  {
    id: 'kit-calc-point',
    kind: 'try',
    title: 'Your turn',
    say: 'Convert to rectangular coordinates.',
    prompt: 'Convert the spherical point $(\\rho, \\theta, \\phi) = (2, \\tfrac{\\pi}{2}, \\tfrac{\\pi}{4})$ to $(x, y, z)$.',
    answer: { type: 'point', value: ['0', 'sqrt(2)', 'sqrt(2)'] },
    solution: ['$x = \\rho\\cos\\theta\\sin\\phi = 0$, $y = \\rho\\sin\\theta\\sin\\phi = \\sqrt{2}$, $z = \\rho\\cos\\phi = \\sqrt{2}$.'],
  },
  {
    id: 'kit-calc-blanks',
    kind: 'blanks',
    title: 'Fill in the blanks',
    say: 'Set up the bounds, then the Jacobian.',
    prompt: 'The region between $y = x^2$ and $y = 2x$; then the Jacobian matrix of polar coordinates.',
    lines: [
      [
        '\\iint_R f\\,dA = ',
        {
          tex: '\\int_{0}^{2} \\int_{\\blank{lo}}^{\\blank{hi}} f(x, y)\\,dy\\,dx',
          blanks: {
            lo: { answer: { type: 'expr', value: 'x^2', vars: ['x'] }, width: 2.6, hint: 'The lower curve.' },
            hi: { answer: { type: 'expr', value: '2x', vars: ['x'] }, width: 2.6, hint: 'The upper curve: $2x \\ge x^2$ on $[0, 2]$.' },
          },
        },
      ],
      [
        '\\frac{\\partial(x, y)}{\\partial(r, \\theta)} = ',
        {
          matrix: [
            [{ id: 'j11', answer: { type: 'expr', value: 'cos(theta)', vars: ['r', 'theta'] } }, { id: 'j12', answer: { type: 'expr', value: '-r sin(theta)', vars: ['r', 'theta'] } }],
            [{ id: 'j21', answer: { type: 'expr', value: 'sin(theta)', vars: ['r', 'theta'] } }, { id: 'j22', answer: { type: 'expr', value: 'r cos(theta)', vars: ['r', 'theta'] } }],
          ],
        },
      ],
      // chip blanks whose choices are fractions (and roots: KaTeX's root SVG is far wider than it draws), inside TeX
      [{ tex: '\\int_0^1 x^2\\,dx = \\blank{area}', blanks: { area: { chips: ['\\frac{1}{3}', '\\frac{1}{2}', '\\frac{2}{3}'], answer: '\\frac{1}{3}', hint: '$\\left[\\frac{x^3}{3}\\right]_0^1$' } } }],
      [{ tex: '\\hat u = \\blank{k}\\,\\langle 2, -8, 1 \\rangle', blanks: { k: { chips: ['\\frac{1}{\\sqrt{69}}', '\\frac{1}{69}', '\\frac{1}{13}'], answer: '\\frac{1}{\\sqrt{69}}', hint: 'Divide by the length itself, not its square.' } } }],
    ],
    solution: ['On $[0, 2]$ the line $y = 2x$ lies above the parabola $y = x^2$.', '$x = r\\cos\\theta$, $y = r\\sin\\theta$: the columns are the partials in $r$ and in $\\theta$.', '$\\int_0^1 x^2\\,dx = \\frac13$, and $|\\langle 2, -8, 1 \\rangle| = \\sqrt{69}$.'],
  },
  {
    id: 'kit-calc-hessian',
    kind: 'workout',
    title: 'Work it out',
    say: 'Compute the Hessian matrix.',
    prompt: 'Find the Hessian matrix of $f(x, y) = x^2 y + e^y$.',
    answer: { type: 'matrix', value: [['2y', '2x'], ['2x', 'e^y']], vars: ['x', 'y'] },
    hints: ['$f_x = 2xy$, $f_y = x^2 + e^y$.', 'Differentiate each again; the mixed partials agree.'],
    solution: ['$f_{xx} = 2y$, $f_{xy} = f_{yx} = 2x$, $f_{yy} = e^y$.'],
  },
  {
    id: 'kit-calc-potential',
    kind: 'workout',
    title: 'Work it out',
    say: 'Find a potential function.',
    prompt: 'Find $f$ with $\\nabla f = \\langle 2xy,\\; x^2 + 1 \\rangle$ (any constant works).',
    answer: { type: 'expr', value: 'x^2 y + y', vars: ['x', 'y'], upToConstant: true },
    hints: ['Integrate $2xy$ in $x$: $f = x^2 y + g(y)$.', 'Match $f_y = x^2 + g\'(y)$ with $x^2 + 1$.'],
    solution: ['$f = x^2 y + g(y)$ and $g\'(y) = 1$, so $f = x^2 y + y + C$.'],
  },
  {
    id: 'kit-calc-setup',
    kind: 'workout',
    title: 'Work it out',
    say: 'Set up the integral, no need to evaluate it.',
    prompt: 'Set up $\\iint_R xy\\,dA$ over the region between $y = x^2$ and $y = 2x$ with $dx\\,dy$ order.',
    answer: { type: 'proof', noun: 'setup' },
    hints: ['Solve each curve for $x$: $x = \\sqrt{y}$ and $x = y/2$.'],
    solution: ['For $0 \\le y \\le 4$, $x$ runs from $y/2$ to $\\sqrt{y}$.', '$$\\int_0^4 \\int_{y/2}^{\\sqrt{y}} xy\\,dx\\,dy$$'],
    rubric: ['Outer bounds are constants: $0 \\le y \\le 4$', 'Inner bounds are functions of $y$: $y/2 \\le x \\le \\sqrt{y}$', 'The integrand and $dx\\,dy$ order match'],
  },
  {
    id: 'kit-calc-choice-math',
    kind: 'try',
    title: 'Your turn',
    say: 'Pick the gradient.',
    prompt: 'Which is $\\nabla f$ for $f(x, y) = x^2 y$?',
    answer: { type: 'choice', value: 'a' },
    choices: [
      { id: 'a', label: '$\\langle 2xy, x^2 \\rangle$' },
      { id: 'b', label: '$\\langle 2x, 1 \\rangle$', why: 'Keep the other variable as a constant factor.' },
      { id: 'c', label: '$2xy + x^2$', why: 'The gradient is a vector, not a sum.' },
    ],
    solution: ['$f_x = 2xy$ and $f_y = x^2$.'],
  },

  // ---------------------------------------------------------------- explain
  {
    id: 'kit-explain',
    kind: 'explain',
    title: 'Explain it back',
    say: 'Before we go on, explain this in your own words.',
    prompt: 'In your own words: why does a system with more unknowns than equations never have exactly one solution?',
    points: ['Each equation gives at most one pivot, so there are fewer pivots than variables', 'Columns without a pivot give free variables', 'With a free variable, a consistent system has infinitely many solutions', 'It can also be inconsistent: zero solutions'],
  },

  // ---------------------------------------------------------------- lab
  {
    id: 'kit-lab-flux',
    kind: 'lab',
    title: 'Flux in the lab',
    say: 'Here is the flux calculator from the lab. Watch the example, then try one yourself.',
    prompt: 'The lab\u2019s **flux calculator**: type a surface $\\Phi(u, v)$ and a field $\\vec F$ and it works out $\\iint_S \\vec F\\cdot d\\vec S$, shading the surface by how much of the field crosses it.',
    tool: 'flux',
    hide: ['ambient', 'presets'],
    example: {
      values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi'], V: ['0', '2pi'], flip: false, F: ['x', 'y', 'z'] },
      params: { R: 2 },
      steps: [
        { note: 'A sphere of radius $2$ in the radial field $\\vec F = \\langle x, y, z\\rangle$. Every arrow points straight out, so $\\vec F\\cdot\\hat n = 2$ all over and the flux is $2 \\cdot 16\\pi = 32\\pi$.' },
        { note: 'Flip the normal: same surface, same field, and the flux changes sign to $-32\\pi$. The orientation is part of the question.', values: { flip: true } },
        { note: 'Now the constant field $\\langle 0, 0, 1\\rangle$: as much enters through the bottom as leaves through the top, so the flux through the closed sphere is $0$.', values: { flip: false, F: ['0', '0', '1'] } },
      ],
    },
    task: {
      prompt: 'Only the top half of the sphere is left ($u$ from $0$ to $\\pi/2$), in the upward field $\\langle 0, 0, 1\\rangle$: the flux is $4\\pi$. **Change the field**, not the surface, so the flux is $12\\pi$.',
      start: { values: { U: ['0', 'pi/2'], F: ['0', '0', '1'], flip: false } },
      check(snap, h) {
        const r = snap.results;
        if (r.error) return r.error;
        if (typeof r.flux !== 'number') return false;
        if (!h.near(snap.params.R ?? 2, 2)) return 'Keep the radius at $R = 2$ and change the field instead.';
        if (!h.near(snap.values.U?.[1], 'pi/2') || !h.near(snap.values.U?.[0], 0)) return 'Keep the top half: $u$ from $0$ to $\\pi/2$.';
        if (snap.values.flip) return 'Turn the flip off: the normal should point up and out.';
        if (h.near(r.flux, 12 * Math.PI, 1e-4)) return true;
        return `The flux is now $${r.flux.toFixed(3)}$; you want $12\\pi \\approx 37.699$.`;
      },
      hint: 'A constant upward field $\\langle 0, 0, c\\rangle$ only sees the shadow of the surface: the flux is $c$ times the area of the disk under it, $\\pi \\cdot 2^2 = 4\\pi$.',
      solution: { values: { F: ['0', '0', '3'] }, note: 'With $\\vec F = \\langle 0, 0, 3\\rangle$, three times as much field crosses the same disk-shaped shadow: $3 \\cdot \\pi \\cdot 2^2 = 12\\pi$.' },
      success: '**That\u2019s $12\\pi$.** A constant field only sees the shadow of the surface, so tripling it triples the flux.',
    },
  },
];
