import test from 'node:test';
import assert from 'node:assert/strict';
import { near, num, sameExpr, verdict } from '../src/math/check.js';

test('num reads typed numbers', () => {
  assert.ok(Math.abs(num('2pi') - 2 * Math.PI) < 1e-12);
  assert.ok(Math.abs(num('sqrt 2') - Math.SQRT2) < 1e-12);
  assert.equal(num('-1/4'), -0.25);
  assert.equal(num(3), 3);
  assert.ok(Number.isNaN(num('x + 1')));
  assert.ok(Number.isNaN(num('2 +')));
});

test('near is relative with a floor of 1', () => {
  assert.ok(near(1e6, 1e6 + 0.5));
  assert.ok(!near(1, 1.001));
  assert.ok(near(1e-9, 0));
  assert.ok(near('4pi', 4 * Math.PI));
  assert.ok(near(1, 1.05, 0.1));
  assert.ok(!near(NaN, NaN));
  assert.ok(!near('nope', 1));
});

test('sameExpr compares typed expressions numerically', () => {
  assert.ok(sameExpr('2 sin x cos x', 'sin(2x)', ['x']));
  assert.ok(sameExpr('(x+y)^2', 'x^2 + 2xy + y^2', ['x', 'y']));
  assert.ok(!sameExpr('x^2 + y', 'x^2 - y', ['x', 'y']));
  assert.ok(!sameExpr('x +', 'x', ['x']));
  assert.ok(!sameExpr('a x', 'x', ['x']), 'unknown letters are not parameters here');
  assert.ok(!sameExpr('sqrt(x)', 'sqrt(-x)', ['x']), 'defined at different points');
});

test('verdict normalises check results', () => {
  assert.deepEqual(verdict(true), { ok: true, why: null });
  assert.deepEqual(verdict(false), { ok: false, why: null });
  assert.deepEqual(verdict(undefined), { ok: false, why: null });
  assert.deepEqual(verdict('Too big.'), { ok: false, why: 'Too big.' });
  assert.deepEqual(verdict({ ok: false, why: 'Sign.' }), { ok: false, why: 'Sign.' });
  assert.deepEqual(verdict({ ok: true, why: 'ignored' }), { ok: true, why: null });
});
