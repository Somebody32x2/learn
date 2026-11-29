/** The expression reader (core/expr.js) and the calculus answer types of core/answer.js built on it. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, evaluate, compile, toTex, varsOf, canon, isPlainNumber, ExprError } from '../src/core/expr.js';
import { check, answerTex, previewTex, isExprSpec, exprRevealText } from '../src/core/answer.js';

const XY = { vars: ['x', 'y'] };
const val = (text, env = {}, vars = Object.keys(env)) => evaluate(parse(text, { vars }), env);
const near = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≉ ${b}`);
const fails = (text, re, vars = []) => assert.throws(() => parse(text, { vars }), (e) => e instanceof ExprError && re.test(e.message), text);

const ok = (spec, response) => assert.equal(check(spec, response).ok, true, JSON.stringify(response));
const no = (spec, response, why) => {
  const r = check(spec, response);
  assert.equal(r.ok, false, JSON.stringify(response));
  if (why) assert.match(r.why ?? '', why, JSON.stringify(response));
};

test('implicit multiplication', () => {
  near(val('2x', { x: 3 }), 6);
  near(val('xy', { x: 3, y: 5 }), 15);
  near(val('x^2y', { x: 3, y: 5 }), 45); // x²·y, not x^(2y)
  near(val('2pi'), 2 * Math.PI);
  near(val('3sin(x)', { x: 1 }), 3 * Math.sin(1));
  near(val('(x+1)(x-1)', { x: 3 }), 8);
  near(val('x(y+1)', { x: 3, y: 5 }), 18);
  near(val('2|x-4|', { x: 1 }), 6);
  near(val('|x||y|', { x: -2, y: 3 }), 6);
  near(val('rθ', { r: 2, theta: 0.5 }, ['r', 'θ']), 1);
  near(val('2x1', { x1: 4 }), 8); // a declared variable with digits
  near(val('x2', { x: 4 }), 8);
});

test('precedence: unary minus, ^, division', () => {
  near(val('-x^2', { x: 3 }), -9);
  near(val('(-x)^2', { x: 3 }), 9);
  near(val('2^3^2'), 512);
  near(val('2^-1'), 0.5);
  near(val('-2^2'), -4);
  near(val('1/2x', { x: 4 }), 2); // (1/2)·x
  near(val('e^2x', { x: 2 }), 2 * Math.E ** 2); // e²·x
  near(val('e^{2x}', { x: 2 }), Math.E ** 4);
  near(val('2*-3'), -6);
  near(val('x - -y', { x: 1, y: 2 }), 3);
  near(val('6/2/3'), 1);
});

test('functions with and without parentheses', () => {
  near(val('sin x', { x: 1 }), Math.sin(1));
  near(val('sin 2x', { x: 1 }), Math.sin(2));
  near(val('sin x^2', { x: 2 }), Math.sin(4));
  near(val('sin^2 x + cos^2 x', { x: 0.3 }), 1);
  near(val('sin(x)^2', { x: 0.3 }), Math.sin(0.3) ** 2);
  near(val('sin x cos x', { x: 0.3 }), Math.sin(0.3) * Math.cos(0.3));
  near(val('sin^-1(1)'), Math.PI / 2);
  near(val('tan^{-1} 1'), Math.PI / 4);
  near(val('arctan(1)'), Math.PI / 4);
  near(val('sec(0) + csc(pi/2) + cot(pi/4)'), 3);
  near(val('ln e + log 100 + log_2 8'), 6);
  near(val('sqrt 9 + cbrt(-8) + abs(-1)'), 2);
  near(val('exp(1)'), Math.E);
  near(val('cosh 0 + sinh 0'), 1);
  near(val('(-8)^(1/3)'), -2);
});

test('unicode and LaTeX-ish input', () => {
  near(val('15π/8'), (15 * Math.PI) / 8);
  near(val('√2/2'), Math.SQRT1_2);
  near(val('x²+y³', { x: 2, y: 1 }), 5);
  near(val('x⁻¹', { x: 4 }), 0.25);
  near(val('2·3 − 4×1 ÷ 2'), 4);
  near(val('\\frac{1}{2}'), 0.5);
  near(val('\\dfrac{\\pi}{4}'), Math.PI / 4);
  near(val('\\frac12'), 0.5);
  near(val('\\sqrt{2}'), Math.SQRT2);
  near(val('\\sqrt[3]{27}'), 3);
  near(val('x^{2}', { x: 3 }), 9);
  near(val('\\left(1+2\\right)\\cdot 3'), 9);
  near(val('\\sin\\left(\\pi/2\\right)'), 1);
  near(val('\\operatorname{sec}(0)'), 1);
  near(val('2\\,\\theta', { theta: 2 }, ['theta']), 4);
  near(val('2**3'), 8);
});

test('learner-friendly errors', () => {
  fails('', /Type an expression/);
  fails('x+', /missing after "\+"/, ['x']);
  fails('(x', /never closed/, ['x']);
  fails('x)', /extra "\)"/, ['x']);
  fails('q', /don't know "q".*x and y/, ['x', 'y']);
  fails('X', /case-sensitive/, ['x']);
  fails('x', /a number, so it can't contain "x"/);
  fails('sin', /needs an argument/, ['x']);
  fails('x = 2', /Leave out "="/, ['x']);
  fails('1, 2', /comma/);
  fails('@', /can't read "@"/);
  fails('*2', /can't start with/);
  fails('(1]', /closed by/);
  fails('\\foo{1}', /command/);
});

test('compile, varsOf, canon, isPlainNumber', () => {
  const f = compile('x^2 y', ['x', 'y']);
  assert.equal(f(2, 3), 12);
  assert.equal(f({ x: 2, y: 3 }), 12);
  const g = compile('r cos θ', ['r', 'θ']);
  near(g({ r: 2, θ: 0 }), 2);
  near(g(2, Math.PI), -2);
  assert.deepEqual([...varsOf(parse('x + sin(y) + 2', XY))].sort(), ['x', 'y']);
  assert.equal(canon('θ'), 'theta');
  assert.equal(canon('\\phi'), 'phi');
  assert.ok(isPlainNumber(' -3/4 ') && isPlainNumber('0.25') && isPlainNumber('7'));
  assert.ok(!isPlainNumber('pi') && !isPlainNumber('1/2x') && !isPlainNumber(''));
});

test('toTex echoes how the input was read', () => {
  const t = (s, vars = ['x', 'y']) => toTex(parse(s, { vars }));
  assert.equal(t('x^2y'), 'x^{2} y');
  assert.equal(t('1/2x'), '\\frac{1}{2} x');
  assert.equal(t('sin 2x'), '\\sin\\left(2 x\\right)');
  assert.equal(t('sin^2 x'), '\\sin^{2} x');
  assert.equal(t('sin(x+1)^2'), '\\sin^{2}\\left(x + 1\\right)');
  assert.equal(t('(1 - cos(1))/2'), '\\frac{1 - \\cos 1}{2}');
  assert.equal(t('sin(x) y'), '\\sin x \\cdot y'); // never "\sin x y"
  assert.equal(t('ln 2 + log_2 8'), '\\ln 2 + \\log_{2} 8');
  assert.equal(t('-x^2'), '-x^{2}');
  assert.equal(t('2*3'), '2 \\cdot 3');
  assert.equal(t('15pi/8'), '\\frac{15 \\pi}{8}');
  assert.equal(t('sqrt(x+1)'), '\\sqrt{x + 1}');
  assert.equal(t('|x|'), '\\left|x\\right|');
  assert.equal(t('x - (y + 1)'), 'x - \\left(y + 1\\right)');
  assert.equal(t('(x+1)^2'), '\\left(x + 1\\right)^{2}');
  assert.equal(t('r θ', ['r', 'theta']), 'r\\,\\theta');
});

test('number: exact symbolic values', () => {
  const spec = { type: 'number', value: '15pi/8' };
  ok(spec, '15π/8');
  ok(spec, '\\frac{15\\pi}{8}');
  ok(spec, '1.875pi');
  // exam rules: a decimal for a key that doesn't terminate is not accepted, and the why says it is the right value
  no(spec, '5.890', /right value as a decimal.*exactly/);
  no(spec, '5.9', /right value as a decimal/);
  no(spec, '5.890486225480862', /right value as a decimal/); // full precision too
  no(spec, '5.95'); // not that close: just wrong
  no(spec, '-15pi/8', /Check the sign/);
  no(spec, '15pi/4', /twice the answer/);
  no(spec, '15pi/', /missing after/);
  no(spec, 'x', /can't contain "x"/);
  no(spec, '', /Enter a number/);
  ok({ type: 'number', value: 'sqrt(2)/2' }, '1/sqrt(2)');
  ok({ type: 'number', value: '(e^2-1)/2' }, '(e²−1)/2');
  ok({ type: 'number', value: 'ln 2' }, 'ln(2)');
  ok({ type: 'number', value: '4sqrt(2)/3' }, '4√2/3');
  no({ type: 'number', value: 'sqrt(2)/2', exact: true }, '0.7071', /right value/);
  ok({ type: 'number', value: 'sqrt(2)/2', exact: true }, 'sqrt(2)/2');
  // opt in to decimals with `approx` (≥ 3 significant digits) or `tol`
  ok({ type: 'number', value: '15pi/8', approx: true }, '5.890');
  ok({ type: 'number', value: '15pi/8', approx: true }, '15π/8');
  no({ type: 'number', value: '15pi/8', approx: true }, '5.9', /3 significant digits/);
  ok({ type: 'number', value: 'pi', tol: 0.01 }, '3.14');
  // plain fractions keep their Frac behaviour, and also take equal expressions
  ok({ type: 'number', value: '1/2' }, 'sin(pi/6)');
  no({ type: 'number', value: '4/3' }, '1.333', /right value as a decimal.*as a fraction/);
  ok({ type: 'number', value: '4/3', approx: true }, '1.333');
  no({ type: 'number', value: '4/3' }, '1.5');
  // keys that are terminating decimals take equal decimals as before
  ok({ type: 'number', value: '1/2' }, '0.5');
  ok({ type: 'number', value: '3/8' }, '0.375');
  no({ type: 'number', value: '3/8' }, '0.38');
  no({ type: 'number', value: '3/4' }, 'three quarters', /Enter a number/);
  // computed floats (answer keys from core/calc.js)
  ok({ type: 'number', value: 8 / 3 }, '8/3');
  no({ type: 'number', value: 8 / 3 }, '2.667', /right value/);
  ok({ type: 'number', value: 8 / 3, approx: true }, '2.667');
  // the same rules for numeric vector components and point coordinates
  no({ type: 'vector', value: ['2sqrt(2)', 'pi/2'] }, ['2.828', 'pi/2'], /right value/);
  ok({ type: 'vector', value: ['2sqrt(2)', 'pi/2'], approx: true }, ['2.828', '1.571']);
  no({ type: 'point', value: ['0', 'sqrt(2)'] }, '(0, 1.414)', /right value/);
  ok({ type: 'point', value: ['0.5', 'sqrt(2)'] }, '(0.5, √2)');
  no({ type: 'points', value: [['0', 'sqrt(3)'], ['1', '1']] }, '(0, 1.732), (1, 1)', /right value/);
  ok({ type: 'points', value: [['0', 'sqrt(3)'], ['1', '1']], approx: true }, '(0, 1.732), (1, 1)');
  ok({ type: 'expr', value: '3*pi/2' }, '3π/2'); // expr without vars is a number
});

test('expr: equivalence at random points', () => {
  const spec = { type: 'expr', value: 'x^2 y + 3', vars: ['x', 'y'] };
  ok(spec, 'x^2y+3');
  ok(spec, 'y x^2 + 3');
  ok(spec, '3 + x*x*y');
  ok(spec, '(x^2y^2 + 3y)/y');
  no(spec, 'x^2y', /Off by a constant: yours is the answer − 3/);
  no(spec, '-x^2y-3', /Check the sign/);
  no(spec, '2x^2y+6', /twice the answer/);
  no(spec, 'x^2+3');
  no(spec, 'x^2 y + 3z', /don't know "z"/);
  no(spec, '', /Type an expression/);
  ok({ type: 'expr', value: 'sin(2t)', vars: ['t'] }, '2 sin t cos t');
  ok({ type: 'expr', value: 'r^2 sin(phi)', vars: ['r', 'φ'] }, 'r²sin φ');
  ok({ type: 'expr', value: 'ln(x)', vars: ['x'] }, 'ln x'); // undefined points skipped
  no({ type: 'expr', value: 'ln(x)', vars: ['x'] }, 'ln(-x)', /undefined/);
  ok({ type: 'expr', value: 'sqrt(x)', vars: ['x'], domain: [0, 4] }, 'x^(1/2)');
  const potential = { type: 'expr', value: 'x^2 y + sin(z)', vars: ['x', 'y', 'z'], upToConstant: true };
  ok(potential, 'x^2y + sin z + 7');
  no(potential, 'x^2y + 2sin z');
});

test('vector: expression components, parallel, unit', () => {
  const spec = { type: 'vector', value: ['2x', 'y^2', '0'], vars: ['x', 'y'] };
  ok(spec, ['2x', 'y*y', '0']);
  ok(spec, '<2x, y^2, 0>');
  ok(spec, '⟨2x, y², 0⟩');
  ok(spec, '\\langle 2x, y^2, 0 \\rangle');
  const one = check(spec, ['2x', '-y^2', '0']);
  assert.match(one.why, /One component is off: check its sign/);
  assert.deepEqual(one.wrongAt, [false, true, false]);
  no(spec, ['-2x', '-y^2', '0'], /Check the sign/);
  no(spec, '(2x, y^2)', /3 components/);
  no(spec, ['2x', '', '0'], /Fill every entry/);
  ok({ type: 'expr', value: ['2*x*y', 'x^2'], vars: ['x', 'y'] }, '<2xy, x^2>');
  const n = { type: 'vector', value: ['1', '-2', '3'], parallel: true };
  ok(n, '<-2, 4, -6>');
  no(n, '<1, 2, 3>', /different direction/);
  no(n, '<0, 0, 0>', /no direction/);
  const u = { type: 'vector', value: ['1', '-2', '3'], parallel: true, unit: true };
  ok(u, '(1/sqrt(14))<1,-2,3>');
  no(u, '<1,-2,3>', /not a unit vector/);
  ok({ type: 'vector', value: ['sqrt(2)/2', 'sqrt(2)/2'] }, ['1/√2', '1/√2']);
  // plain-number vectors keep their messages
  no({ type: 'vector', value: ['1', '-2', '0'] }, ['1', 'x', '0'], /Fill every entry with a number/);
  ok({ type: 'vector', value: ['1', '-2', '0'] }, ['1', '-2', 'sin(0)']);
});

test('point and points', () => {
  ok({ type: 'point', value: ['0', 'pi'] }, '(0, π)');
  ok({ type: 'point', value: ['0', 'pi'] }, ['0', 'pi']);
  no({ type: 'point', value: ['0', 'pi'] }, '(0, 1)', /One coordinate is off/);
  const spec = { type: 'points', value: [['0', '0'], ['1', '1']] };
  ok(spec, '(0,0), (1,1)');
  ok(spec, '{(1, 1), (0, 0)}');
  no(spec, '(0,0)', /there are more.*2 points/);
  no(spec, '(0,0),(1,2)', /One of your points/);
  no(spec, '(0,0),(1,1),(2,2)', /2 points/);
  no(spec, '(0,0,0),(1,1,1)', /2 coordinates/);
  ok({ type: 'points', value: [] }, 'none');
});

test('equation: same equation up to a nonzero multiple', () => {
  const spec = { type: 'equation', value: 'x + 2y - z = 4', vars: ['x', 'y', 'z'] };
  ok(spec, 'x+2y-z=4');
  ok(spec, 'z = x + 2y - 4');
  ok(spec, '2x+4y-2z-8=0');
  ok(spec, '-x - 2y + z + 4 = 0');
  no(spec, 'x+2y-z=5', /constant is off/);
  no(spec, 'x+2y+z=4');
  no(spec, 'x+2y-z', /with "="/);
  no(spec, 'x = x', /holds everywhere/);
  no(spec, 'x = y = z', /one "="/);
  no(spec, '= 4', /empty/);
  ok({ type: 'equation', value: 'x^2 + y^2 = 4', vars: ['x', 'y'] }, 'y^2 = 4 - x^2');
  ok({ type: 'equation', value: 'z = 4x + 2y - 3', vars: ['x', 'y', 'z'] }, '4(x-1) + 2(y-1) - (z-3) = 0');
});

test('line: any parametrization of the same line', () => {
  const spec = { type: 'line', point: [1, 2, 3], dir: [2, 0, -1] };
  ok(spec, '<1,2,3> + t<2,0,-1>');
  ok(spec, 'r(t) = (1+2t, 2, 3-t)');
  ok(spec, '<3,2,2> + t<-4,0,2>');
  ok(spec, ['1+2t', '2', '3-t']);
  ok({ type: 'line', point: ['0', '1'], direction: ['1', '1'], param: 's' }, '(s, 1+s)');
  no(spec, '<0,2,3>+t<2,0,-1>', /misses the given point/);
  no(spec, '<1,2,3>+t<1,0,0>', /wrong way/);
  no(spec, '(1+t^2, 2, 3)', /first power/);
  no(spec, '<1,2,3>', /does not move/);
  no(spec, '<1,2> + t<2,0>', /3 components/);
});

test('matrix with expression cells', () => {
  const spec = { type: 'matrix', value: [['2x', '1'], ['0', 'e^y']], vars: ['x', 'y'] };
  ok(spec, [['2x', '1'], ['0', 'exp(y)']]);
  const r = check(spec, [['2x', '1'], ['0', 'y']]);
  assert.equal(r.ok, false);
  assert.deepEqual(r.wrongAt, [[false, false], [false, true]]);
  no(spec, [['2x', '1'], ['0', '']], /Fill every entry/);
  // plain matrices are untouched
  no({ type: 'matrix', value: [[1, 0], [0, 1]] }, [['1', '0'], ['0', 'x']], /Fill every entry with a number/);
});

test('answerTex, previewTex, isExprSpec, exprRevealText', () => {
  assert.equal(answerTex({ type: 'number', value: '15pi/8' }), '\\frac{15 \\pi}{8}');
  assert.equal(answerTex({ type: 'number', value: '-3/4' }), '-\\frac{3}{4}');
  assert.equal(answerTex({ type: 'expr', value: 'x^2 y + 3', vars: ['x', 'y'] }), 'x^{2} y + 3');
  assert.equal(answerTex({ type: 'vector', value: ['2x', 'y'], vars: ['x', 'y'] }), '\\left\\langle 2 x, y \\right\\rangle');
  assert.equal(answerTex({ type: 'vector', value: [1, 2] }), '\\begin{bmatrix}1\\\\2\\end{bmatrix}');
  assert.equal(answerTex({ type: 'equation', value: 'x + 2y = 4', vars: ['x', 'y'] }), 'x + 2 y = 4');
  assert.equal(answerTex({ type: 'line', point: [1, 2], dir: [3, -1] }), '\\left\\langle 1, 2 \\right\\rangle + t\\,\\left\\langle 3, -1 \\right\\rangle');
  assert.equal(answerTex({ type: 'points', value: [['0', '0'], ['1', 'pi']] }), '\\left\\{(0, 0),\\; (1, \\pi)\\right\\}');
  assert.deepEqual(previewTex({ type: 'expr', value: 'x', vars: ['x', 'y'] }, 'x^2y'), { tex: 'x^{2} y' });
  assert.match(previewTex({ type: 'expr', value: 'x', vars: ['x'] }, 'x+').error, /missing/);
  assert.equal(previewTex({ type: 'number', value: '3/4' }, '3/4'), null); // plain numbers need no echo
  assert.equal(previewTex({ type: 'number', value: '3/4' }, 'three'), null); // no nagging on plain questions
  assert.deepEqual(previewTex({ type: 'number', value: 'pi' }, 'sqrt(2'), { error: 'A "(" is never closed.' });
  assert.match(previewTex({ type: 'line', point: [1, 2], dir: [1, 0] }, '<1,2> + t<1,0>').tex, /\\langle 1, 2 \\right\\rangle \+ t/);
  assert.ok(isExprSpec({ type: 'number', value: 'pi' }) && !isExprSpec({ type: 'number', value: '3/4' }));
  assert.ok(isExprSpec({ type: 'vector', value: ['1'], vars: [] }) && !isExprSpec({ type: 'vector', value: ['1'] }));
  assert.equal(exprRevealText({ type: 'line', point: [1, 2], dir: [3, -1] }), '<1, 2> + t<3, -1>');
  assert.equal(exprRevealText({ type: 'points', value: [['0', '0'], ['1', '1']] }), '(0, 0), (1, 1)');
});

test('calc3 answer keys accept themselves and equal forms', () => {
  const numbers = [
    ['2pi', '2π'], ['-2pi', '-2π'], ['3pi/2', '1.5pi'], ['13pi/3', '13π/3'], ['384pi/5', '76.8pi'], ['12pi/5', '2.4π'],
    ['32sqrt(3)pi', '32√3π'], ['sqrt(3)pi/2', 'π√3/2'], ['4sqrt(2)pi', '4π√2'], ['pi(1 - e^(-4))', 'π - π e^-4'],
    ['pi(2 - sqrt(2))/3', '(2π - π√2)/3'], ['(e-1)/2', 'e/2 - 1/2'], ['1 - cos(2)', '1-cos 2'], ['-2/e + 6e', '6e - 2e^(-1)'],
    ['sqrt(21) - 3', '√21-3'], ['2/sqrt(5)', '2√5/5'], ['-10sqrt(3)', '-10√3'], ['3ln(2)/2', 'ln(2^(3/2))'], ['41/12', '3 + 5/12'],
  ];
  for (const [value, other] of numbers) {
    ok({ type: 'number', value }, value);
    ok({ type: 'number', value }, other);
    assert.ok(answerTex({ type: 'number', value }));
  }
  const path = { type: 'vector', value: ['-1 + 5cos(t)', '3 - 2sin(t)'], vars: ['t'] };
  ok(path, ['-1 + 5cos(t)', '3 - 2sin(t)']);
  ok(path, '<5cos t - 1, 3 - 2 sin t>');
  ok({ type: 'vector', value: ['2sqrt(2)', 'pi/2', 'pi/4'] }, '(√8, π/2, π/4)');
  const sph = ['rho', 'phi', 'theta'];
  ok({ type: 'expr', value: '2/cos(phi)', vars: sph }, '2sec φ');
  ok({ type: 'expr', value: 'rho^3 cos(phi) sin(phi)^2', vars: sph }, 'ρ³ sin²φ cos φ');
  ok({ type: 'expr', value: '6sin(theta)', vars: sph }, '6 sin θ');
  const dom = { type: 'expr', value: '-ln(y)/(y - 2z)', vars: ['y', 'z'], domain: { y: [1.5, 3], z: [0, 0.5] } };
  ok(dom, '-ln(y)/(y - 2z)');
  ok(dom, 'ln(y)/(2z - y)');
  const xyz = ['x', 'y', 'z'];
  ok({ type: 'equation', value: 'x^2 + y^2 + (z-3)^2 = 9', vars: xyz }, 'x^2+y^2+z^2 = 6z');
  ok({ type: 'equation', value: 'z = 3 + 7(x-2) - 5(y-1)', vars: xyz }, '7x - 5y - z = 6');
  ok({ type: 'equation', value: 'z = x + y', vars: xyz }, 'x + y - z = 0');
  const line = { type: 'line', point: [1, 2, 3], direction: [1, 12, -6] };
  ok(line, '<1,2,3> + t<1,12,-6>');
  ok(line, '(2 + t, 14 + 12t, -3 - 6t)');
  const H = { type: 'matrix', value: [['2y', '2x+1'], ['2x+1', '8']], vars: ['x', 'y'] };
  ok(H, [['2y', '2x+1'], ['1+2x', '8']]);
  // a key that uses undeclared variables is an authoring error that says how to fix it
  assert.throws(() => answerTex({ type: 'matrix', value: H.value }), /Answer key "2y".*vars/);
  ok({ type: 'points', value: [['0', '1'], ['0', '4'], ['3', '1'], ['3', '4']] }, '(3,4), (0,1), (3,1), (0,4)');
  // roots without parentheses take one factor
  near(val('32√3π'), 32 * Math.sqrt(3) * Math.PI);
  near(val('√2x', { x: 3 }), 3 * Math.SQRT2);
});
