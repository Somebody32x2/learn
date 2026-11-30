import test from 'node:test';
import assert from 'node:assert/strict';
import { read, simplify, deriv, subst, fn, tex, num, V } from '../src/math/sym.js';

const P = (s, vars = ['x', 'y', 'z']) => read(s, { vars }).node;
const D = (s, v, vars) => tex(deriv(P(s, vars), v));
const S = (s, vars) => tex(simplify(P(s, vars)));

/** Same values at a spread of sample points (where both are defined). */
function sameFn(a, b, vars = ['x', 'y', 'z']) {
  const f = fn(a, vars);
  const g = fn(b, vars);
  const pts = [[0.3, 0.7, 1.1], [1.2, -0.4, 0.5], [2.1, 1.5, -0.8], [-0.6, 0.9, 1.7]];
  for (const p of pts) {
    const u = f(...p);
    const w = g(...p);
    if (Number.isFinite(u) || Number.isFinite(w)) assert.ok(Math.abs(u - w) <= 1e-8 * Math.max(1, Math.abs(u)), `${u} vs ${w} at ${p}`);
  }
}

test('derivatives read like a textbook', () => {
  assert.equal(D('x^2 y', 'x'), '2 x y');
  assert.equal(D('x^2 y', 'y'), 'x^{2}');
  assert.equal(D('x^3/3', 'x'), 'x^{2}');
  assert.equal(D('sin(x y)', 'x'), 'y \\cos\\left(x y\\right)');
  assert.equal(D('e^(2x)', 'x'), '2 e^{2 x}');
  assert.equal(D('5', 'x'), '0');
  assert.equal(D('x', 'x'), '1');
  assert.equal(D('3x - 2y + 7', 'y'), '-2');
  assert.equal(D('ln x', 'x'), '\\frac{1}{x}');
});

test('derivatives have the right values', () => {
  const cases = ['x^2 y + sin(x y)', 'sqrt(x^2 + y^2)', 'x^y', 'e^(x y) cos z', 'arctan(y/x)', 'ln(1 + x^2) - tan x', '(x+1)/(y^2+1)', 'cbrt(x) + abs(y) x', 'log_2(x+3)', 'sec(x) csc(y)', 'tanh(x z)'];
  const h = 1e-5;
  for (const c of cases) {
    const node = P(c);
    const f = fn(node, ['x', 'y', 'z']);
    for (const [i, v] of ['x', 'y', 'z'].entries()) {
      const g = fn(deriv(node, v), ['x', 'y', 'z']);
      for (const p of [[0.7, 1.3, 0.4], [1.9, 0.6, -1.2]]) {
        const up = p.slice();
        const dn = p.slice();
        up[i] += h;
        dn[i] -= h;
        const numeric = (f(...up) - f(...dn)) / (2 * h);
        assert.ok(Math.abs(g(...p) - numeric) < 1e-5 * Math.max(1, Math.abs(numeric)), `${c} d/d${v} at ${p}: ${g(...p)} vs ${numeric}`);
      }
    }
  }
});

test('simplify collects like terms and keeps values', () => {
  assert.equal(S('x + x'), '2 x');
  assert.equal(S('x x'), 'x^{2}');
  assert.equal(S('2*3x'), '6 x');
  assert.equal(S('x - x'), '0');
  assert.equal(S('0 y + 1 x^1'), 'x');
  assert.equal(S('x/2 + x/2'), 'x');
  assert.equal(S('3 cos(x)^2 y + 3 y sin(x)^2'), '3 y');
  assert.equal(S('cos(t)^2 + sin(t)^2 + 1'), '2');
  assert.equal(S('r^2 cos(t)^2 + r^2 sin(s)^2'), 'r^{2} \\cos^{2} t + r^{2} \\sin^{2} s');
  assert.equal(S('-(-x)'), 'x');
  for (const c of ['x y x + 3 - x^2 y', '(x+1)(x-1) - x', 'x/y/z', '2^3 x - 1/2 x', 'sin(x)^2 + sin(x) sin(x)', '-x * -y']) sameFn(P(c), simplify(P(c)));
});

test('subst composes', () => {
  const F = P('x^2 + y');
  const g = subst(F, { x: P('cos t', ['t']), y: P('t', ['t']) });
  assert.ok(Math.abs(fn(g, ['t'])(0) - 1) < 1e-12);
  assert.equal(tex(simplify(subst(P('x y'), { x: V('y') }))), 'y^{2}');
});

test('unknown letters become parameters; reserved ones are refused', () => {
  const r = read('a sin(k x) + omega', { vars: ['x'] });
  assert.deepEqual(r.params, ['a', 'k', 'omega']);
  assert.equal(fn(r.node, ['x', ...r.params])(Math.PI / 2, 2, 1, 0.5), 2.5);
  assert.throws(() => read('x + y', { vars: ['x'], reserved: ['y'] }), /can't be used/);
  assert.throws(() => read('x +', { vars: ['x'] }), /missing/);
  assert.deepEqual(read('2pi', {}).params, []);
});

test('numbers print as fractions when they are small rationals', () => {
  assert.equal(tex(num(0.75)), '\\frac{3}{4}');
  assert.equal(tex(num(-2)), '-2');
  assert.equal(tex(num(Math.SQRT2)), '1.41421');
});

test('fn handles odd roots of negatives like expr.js', () => {
  assert.equal(fn(P('(-8)^(1/3)'), [])(), -2);
});
