import test from 'node:test';
import assert from 'node:assert/strict';
import { readInt, readCongruences, NumberError, gcd, lcm, egcd, inverse, solveLinear, solutions, crt, powmod, pm, millerRabin, isPrime, iroot, factor, divisors, phi, sigma, tau, order, smallestFactors, kind, plainInt } from '../src/math/numtheory.js';

test('readInt reads integer expressions exactly', () => {
  assert.equal(readInt('2^61 - 1'), 2305843009213693951n);
  assert.equal(readInt('2**10'), 1024n);
  assert.equal(readInt('-2^2'), -4n);
  assert.equal(readInt('2^3^2'), 512n);
  assert.equal(readInt('10!'), 3628800n);
  assert.equal(readInt('3(4 + 5)'), 27n);
  assert.equal(readInt('1 000 000 + 1_000'), 1001000n);
  assert.equal(readInt('17 mod 5'), 2n);
  assert.equal(readInt('-7 % 3'), 2n);
  assert.equal(readInt('100/4'), 25n);
  assert.equal(readInt('12345678901234567890123'), 12345678901234567890123n);
  assert.throws(() => readInt('7/2'), NumberError);
  assert.throws(() => readInt('1.5'), NumberError);
  assert.throws(() => readInt('x + 1'), NumberError);
  assert.throws(() => readInt('(1 + 2'), NumberError);
  assert.throws(() => readInt('2^100000'), NumberError);
  assert.throws(() => readInt(''), NumberError);
});

test('readCongruences accepts the usual spellings', () => {
  assert.deepEqual(readCongruences('2 mod 3\nx ≡ 3 (mod 5); x = 2 mod 7'), [
    { a: 2n, n: 3n },
    { a: 3n, n: 5n },
    { a: 2n, n: 7n },
  ]);
  assert.throws(() => readCongruences('2, 3'), NumberError);
  assert.throws(() => readCongruences('2 mod 0'), NumberError);
});

test('gcd, lcm and the extended Euclidean algorithm', () => {
  assert.equal(gcd(240n, 46n), 2n);
  assert.equal(lcm(4n, 6n), 12n);
  const r = egcd(240n, 46n);
  assert.equal(r.g, 2n);
  assert.deepEqual([r.x, r.y], [-9n, 47n]);
  assert.deepEqual(
    r.rows.map(({ A, B, q, R }) => [A, B, q, R]),
    [
      [240n, 46n, 5n, 10n],
      [46n, 10n, 4n, 6n],
      [10n, 6n, 1n, 4n],
      [6n, 4n, 1n, 2n],
      [4n, 2n, 2n, 0n],
    ],
  );
  // every back-substitution line is an identity
  for (const b of r.back) assert.equal(b.x * b.A + b.y * b.B, 2n);
  const s = egcd(-240n, 46n);
  assert.equal(-240n * s.x + 46n * s.y, 2n);
  assert.deepEqual([egcd(12n, 4n).x, egcd(12n, 4n).y, egcd(12n, 4n).g], [0n, 1n, 4n]);
  assert.deepEqual([egcd(7n, 0n).g, egcd(7n, 0n).x], [7n, 1n]);
  assert.equal(egcd(0n, 0n).g, 0n);
  const big = egcd(2n ** 127n - 1n, 2n ** 89n - 1n);
  assert.equal(big.g, 1n);
  assert.equal((2n ** 127n - 1n) * big.x + (2n ** 89n - 1n) * big.y, 1n);
  // consecutive Fibonacci numbers take the most steps
  assert.equal(egcd(89n, 55n).rows.length, 9);
});

test('modular inverses and linear congruences', () => {
  assert.equal(inverse(3n, 11n), 4n);
  assert.equal(inverse(17n, 3120n), 2753n);
  assert.equal(inverse(6n, 9n), null);
  const one = solveLinear(4n, 5n, 9n);
  assert.equal(one.solvable, true);
  assert.equal(one.x0, 8n);
  assert.equal(one.count, 1n);
  const many = solveLinear(6n, 12n, 18n);
  assert.equal(many.g, 6n);
  assert.deepEqual(solutions(many), [2n, 5n, 8n, 11n, 14n, 17n]);
  for (const x of solutions(many)) assert.equal((6n * x) % 18n, 12n);
  assert.equal(solveLinear(6n, 4n, 9n).solvable, false);
  assert.deepEqual(solutions(solveLinear(-3n, 1n, 7n)), [2n]);
});

test('Chinese remainder theorem: coprime, non-coprime and inconsistent', () => {
  const sun = crt(readCongruences('2 mod 3\n3 mod 5\n2 mod 7'));
  assert.equal(sun.ok, true);
  assert.equal(sun.x, 23n);
  assert.equal(sun.L, 105n);
  assert.equal(sun.coprime, true);
  assert.equal(sun.classic.N, 105n);
  assert.deepEqual(
    sun.classic.rows.map((r) => [r.Ni, r.yi]),
    [
      [35n, 2n],
      [21n, 1n],
      [15n, 1n],
    ],
  );
  assert.equal(sun.classic.sum % 105n, 23n);
  const nc = crt(readCongruences('3 mod 4\n5 mod 6'));
  assert.equal(nc.ok, true);
  assert.equal(nc.coprime, false);
  assert.equal(nc.x, 11n);
  assert.equal(nc.L, 12n);
  const bad = crt(readCongruences('1 mod 4\n2 mod 6'));
  assert.equal(bad.ok, false);
  assert.deepEqual([bad.conflict.i, bad.conflict.j, bad.conflict.g], [0, 1, 2n]);
  const neg = crt([{ a: -1n, n: 10n }, { a: 0n, n: 3n }]);
  assert.equal(neg.x, 9n);
});

test('fast modular exponentiation and its table', () => {
  const r = powmod(3n, 200n, 50n);
  assert.equal(r.value, 1n);
  assert.equal(powmod(5n, 117n, 19n).value, 1n);
  assert.equal(powmod(4n, 13n, 497n).value, 445n);
  const t = powmod(7n, 13n, 11n);
  assert.deepEqual(
    t.rows.map((x) => [x.bit, x.sq, x.acc]),
    [
      [1, 7n, 7n],
      [0, 5n, 7n],
      [1, 3n, 10n],
      [1, 9n, 2n],
    ],
  );
  assert.equal(t.value, 2n);
  assert.equal(powmod(2n, 0n, 1n).value, 0n);
  assert.equal(powmod(3n, -1n, 11n).value, 4n);
  assert.equal(powmod(2n, -1n, 4n).noInverse, true);
  assert.equal(powmod(2n, 2n ** 64n, 1000000007n).value, pm(2n, 2n ** 64n % 1000000006n, 1000000007n));
});

test('Miller–Rabin and primality', () => {
  assert.equal(isPrime(2n).prime, true);
  assert.equal(isPrime(1n).prime, false);
  assert.equal(isPrime(561n).prime, false); // Carmichael
  assert.equal(isPrime(1000000007n).prime, true);
  assert.deepEqual(isPrime(2n ** 61n - 1n), { prime: true, proven: true });
  assert.equal(isPrime(18446744073709551557n).prime, true); // largest 64-bit prime
  assert.equal(isPrime(3215031751n).prime, false); // 151 · 751 · 28351
  assert.equal(millerRabin(3215031751n, [2n, 3n, 5n, 7n]).prime, true); // strong pseudoprime to 2, 3, 5, 7
  assert.equal(isPrime(3825123056546413051n).prime, false); // strong pseudoprime to bases up to 23
  const mr = millerRabin(561n);
  assert.equal(mr.s, 4);
  assert.equal(mr.d, 35n);
  assert.equal(mr.trace[0].witness, true);
  assert.equal(isPrime(2n ** 127n - 1n).prime, true);
});

test('factorization, divisors, φ, σ, τ', () => {
  const f = factor(360n);
  assert.deepEqual(f.factors, [
    [2n, 3],
    [3n, 2],
    [5n, 1],
  ]);
  assert.equal(tau(f.factors), 24n);
  assert.equal(phi(f.factors), 96n);
  assert.equal(sigma(f.factors), 1170n);
  assert.deepEqual(divisors(factor(28n).factors), [1n, 2n, 4n, 7n, 14n, 28n]);
  assert.equal(kind(28n, sigma(factor(28n).factors)), 'perfect');
  assert.equal(kind(12n, sigma(factor(12n).factors)), 'abundant');
  assert.equal(phi(factor(1n).factors), 1n);
  assert.deepEqual(factor(-12n).sign, -1);
  // F5 = 641 · 6700417
  assert.deepEqual(factor(2n ** 32n + 1n).factors, [
    [641n, 1],
    [6700417n, 1],
  ]);
  assert.deepEqual(factor(1000003n ** 3n).factors, [[1000003n, 3]]);
  // two close 32-bit primes (Fermat) and two far-apart 30-bit primes (Pollard–Brent, with a larger budget)
  const sp = factor(4294967291n * 4294967279n);
  assert.equal(sp.complete, true);
  assert.deepEqual(sp.factors, [
    [4294967279n, 1],
    [4294967291n, 1],
  ]);
  assert.deepEqual(factor(1000000007n * 998244353n, { budget: 1000000 }).factors, [
    [998244353n, 1],
    [1000000007n, 1],
  ]);
  const hard = factor(2n * 1099511627791n * 35184372088891n, { budget: 50 });
  assert.equal(hard.complete, false);
  assert.deepEqual(hard.factors, [[2n, 1]]);
  assert.deepEqual(hard.rest, [1099511627791n * 35184372088891n]);
  assert.throws(() => factor(0n), NumberError);
});

test('multiplicative order and the sieve', () => {
  assert.equal(order(2n, 7n), 3n);
  assert.equal(order(3n, 7n), 6n);
  assert.equal(order(10n, 13n), 6n);
  assert.equal(order(2n, 6n), null);
  const spf = smallestFactors(100);
  let count = 0;
  for (let i = 2; i <= 100; i++) if (spf[i] === i) count++;
  assert.equal(count, 25);
  assert.equal(spf[91], 7);
  assert.equal(spf[1], 0);
});

test('plainInt keeps exact numbers as numbers and big ones as strings', () => {
  assert.equal(plainInt(240n), 240);
  assert.equal(plainInt(-7n), -7);
  assert.equal(plainInt(2n ** 53n - 1n), 9007199254740991);
  assert.equal(plainInt(2n ** 53n), '9007199254740992');
  assert.equal(plainInt(-(10n ** 30n)), '-1000000000000000000000000000000');
});
