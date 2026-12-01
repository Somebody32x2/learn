import test from 'node:test';
import assert from 'node:assert/strict';
import { det2, trace2, charPoly2, eigen2, inverse2, svd2, classify2, niceVec, apply2, mul2 } from '../src/math/eigen2.js';

const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);
const nearVec = (u, v, tol) => u.forEach((x, i) => near(x, v[i], tol));
const c = Math.cos(0.7);
const s = Math.sin(0.7);

test('determinant, trace and characteristic polynomial', () => {
  const A = [[4, 7], [2, 6]];
  assert.equal(det2(A), 10);
  assert.equal(trace2(A), 10);
  assert.deepEqual(charPoly2(A), [1, -10, 10]);
});

test('two real eigenvalues with integer eigenvectors', () => {
  const e = eigen2([[4, 1], [2, 3]]);
  assert.equal(e.kind, 'distinct');
  nearVec(e.values, [5, 2]);
  assert.deepEqual(e.vectors, [[1, 1], [1, -2]]);
  const f = eigen2([[2, 1], [1, 2]]);
  nearVec(f.values, [3, 1]);
  assert.deepEqual(f.vectors, [[1, 1], [1, -1]]);
  // Eigenvectors really are: A v = λ v.
  const A = [[1, 1], [0.5, 1.5]];
  const g = eigen2(A);
  nearVec(g.values, [2, 0.5]);
  g.vectors.forEach((v, i) => nearVec(apply2(A, v), v.map((x) => g.values[i] * x)));
  assert.deepEqual(g.vectors, [[1, 1], [2, -1]]);
});

test('eigenvalues of trace zero and of a triangular matrix', () => {
  const e = eigen2([[0, 1], [1, 0]]);
  nearVec(e.values, [1, -1]);
  assert.deepEqual(e.vectors, [[1, 1], [1, -1]]);
  const t = eigen2([[3, 5], [0, -2]]);
  nearVec(t.values, [3, -2]);
  assert.deepEqual(t.vectors, [[1, 0], [1, -1]]);
});

test('complex eigenvalues: 2 ± i, and ± i for a quarter turn', () => {
  const A = [[1, -2], [1, 3]];
  const e = eigen2(A);
  assert.equal(e.kind, 'complex');
  near(e.values[0].re, 2);
  near(e.values[0].im, 1);
  near(e.values[1].im, -1);
  near(e.modulus, Math.sqrt(5));
  // A (re + i im) = (2 + i)(re + i im)
  const { re, im } = e.vector;
  nearVec(apply2(A, re), [2 * re[0] - im[0], 2 * re[1] - im[1]]);
  nearVec(apply2(A, im), [re[0] + 2 * im[0], re[1] + 2 * im[1]]);
  const r = eigen2([[0, -1], [1, 0]]);
  near(r.values[0].re, 0);
  near(r.values[0].im, 1);
  near(r.angle, Math.PI / 2);
});

test('repeated eigenvalues: defective vs scalar', () => {
  const e = eigen2([[2, 1], [0, 2]]);
  assert.equal(e.kind, 'repeated');
  nearVec(e.values, [2]);
  assert.deepEqual(e.vectors, [[1, 0]]);
  const k = eigen2([[3, 0], [0, 3]]);
  assert.equal(k.kind, 'scalar');
  assert.deepEqual(k.vectors, []);
  // 0.1 + 0.2 style round-off still counts as repeated.
  assert.equal(eigen2([[0.1 + 0.2, 1], [0, 0.3]]).kind, 'repeated');
});

test('inverse', () => {
  const inv = inverse2([[4, 7], [2, 6]]);
  nearVec(inv[0], [0.6, -0.7]);
  nearVec(inv[1], [-0.2, 0.4]);
  assert.equal(inverse2([[1, 2], [2, 4]]), null);
  const I = mul2([[c, -s], [s, c]], inverse2([[c, -s], [s, c]]));
  nearVec(I.flat(), [1, 0, 0, 1]);
});

test('singular values: semi-axes of the image of the unit circle', () => {
  const { values, V, U } = svd2([[3, 0], [4, 5]]);
  near(values[0], 3 * Math.sqrt(5));
  near(values[1], Math.sqrt(5));
  const A = [[3, 0], [4, 5]];
  V.forEach((v, i) => nearVec(apply2(A, v), U[i].map((x) => values[i] * x)));
  near(V[0][0] * V[1][0] + V[0][1] * V[1][1], 0);
  const r = svd2([[c, -s], [s, c]]);
  nearVec(r.values, [1, 1]);
  const p = svd2([[1, 0], [0, 0]]);
  nearVec(p.values, [1, 0]);
  near(Math.abs(p.U[0][0]), 1);
  near(Math.abs(p.U[1][1]), 1);
});

test('niceVec gives short integer directions', () => {
  assert.deepEqual(niceVec([0.5, 1]), [1, 2]);
  assert.deepEqual(niceVec([-3, 1.5]), [2, -1]);
  assert.deepEqual(niceVec([0, -2]), [0, 1]);
  const w = niceVec([1, Math.SQRT2]);
  near(w[1], 1);
});

test('classification of the standard maps', () => {
  assert.equal(classify2([[0, 0], [0, 0]]).kind, 'zero');
  assert.equal(classify2([[1, 0], [0, 1]]).kind, 'identity');
  assert.deepEqual([classify2([[2, 0], [0, 2]]).kind, classify2([[2, 0], [0, 2]]).k], ['scaling', 2]);
  const rot = classify2([[c, -s], [s, c]]);
  assert.equal(rot.kind, 'rotation');
  near(rot.angle, 0.7);
  const ref = classify2([[Math.cos(1), Math.sin(1)], [Math.sin(1), -Math.cos(1)]]);
  assert.equal(ref.kind, 'reflection');
  near(ref.angle, 0.5);
  assert.equal(ref.orientation, 'reverses');
  const rs = classify2([[1, -1], [1, 1]]);
  assert.equal(rs.kind, 'rotation-scaling');
  near(rs.scale, Math.SQRT2);
  near(rs.angle, Math.PI / 4);
  const sh = classify2([[1, 1.5], [0, 1]]);
  assert.equal(sh.kind, 'shear');
  assert.deepEqual(sh.dir, [1, 0]);
  near(sh.lambda, 1);
  const pr = classify2([[1, 0], [0, 0]]);
  assert.deepEqual([pr.kind, pr.orthogonal, pr.rank, pr.invertible], ['projection', true, 1, false]);
  assert.deepEqual(pr.onto, [1, 0]);
  assert.deepEqual(pr.along, [0, 1]);
  const ob = classify2([[1, 1], [0, 0]]);
  assert.deepEqual([ob.kind, ob.orthogonal], ['projection', false]);
  assert.deepEqual(ob.along, [1, -1]);
  const co = classify2([[1, 2], [2, 4]]);
  assert.equal(co.kind, 'collapse');
  assert.deepEqual(co.onto, [1, 2]);
  assert.deepEqual(co.kernel, [2, -1]);
  const or = classify2([[1, 2], [0, -1]]);
  assert.equal(or.kind, 'oblique-reflection');
  assert.deepEqual(or.fixed, [1, 0]);
  assert.deepEqual(or.flipped, [1, -1]);
  const sp = classify2([[1, -2], [1, 3]]);
  assert.equal(sp.kind, 'spiral');
  near(sp.modulus, Math.sqrt(5));
  const st = classify2([[2, 1], [1, 2]]);
  assert.deepEqual([st.kind, st.orthogonal, st.orientation], ['stretch', true, 'keeps']);
  const flip = classify2([[1, 2], [3, 1]]);
  assert.deepEqual([flip.kind, flip.orthogonal, flip.orientation], ['stretch', false, 'reverses']);
});
