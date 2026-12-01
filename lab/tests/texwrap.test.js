import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stackTex } from '../src/math/texwrap.js';

test('a chain of equalities goes one step per line', () => {
  assert.equal(stackTex('A = \\frac{1}{2} = 0.5'), '\\begin{aligned} A &= \\frac{1}{2} \\\\ &= 0.5 \\end{aligned}');
});

test('nothing to break gives null', () => {
  assert.equal(stackTex('A = 1'), null);
  assert.equal(stackTex('x^2 + y^2'), null);
});

test('only top-level equals signs break', () => {
  assert.equal(stackTex('f = \\left(a = b\\right) + \\text{x = y}'), null);
  assert.equal(stackTex('\\begin{bmatrix} a = 1 \\end{bmatrix}'), null);
});

test('statements joined by \\qquad go on their own lines', () => {
  assert.equal(stackTex('M = 1, \\qquad \\bar f = 2 = 3'), '\\begin{aligned} M &= 1 \\\\ \\bar f &= 2 \\\\ &= 3 \\end{aligned}');
  assert.equal(stackTex('P = x,\\quad Q = y'), '\\begin{aligned} P &= x \\\\ Q &= y \\end{aligned}');
});

test('aligned blocks keep their rows and break inside them', () => {
  assert.equal(
    stackTex('\\begin{aligned} &\\Phi = \\langle u, v \\rangle \\\\ &0 \\le u \\le 1,\\quad 0 \\le v \\le 2 \\end{aligned}'),
    '\\begin{aligned} \\Phi &= \\langle u, v \\rangle \\\\ &0 \\le u \\le 1 \\\\ &0 \\le v \\le 2 \\end{aligned}',
  );
  assert.equal(stackTex('\\begin{aligned} a &= 1 \\\\ b &= 2 \\end{aligned}'), null);
  assert.equal(stackTex('\\begin{aligned} a &= 1 = 2 && \\text{note} \\end{aligned}'), null);
});
