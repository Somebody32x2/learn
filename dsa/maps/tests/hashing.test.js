import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mod, sumHash, polyHash, polySteps, rotl, cyclicHash, division, mad, isPrime, nextPrime, collisions, bits } from '../src/model/hashing.js';

/** Java's String.hashCode: s[0]*31^(n-1) + ... + s[n-1], in 32-bit int arithmetic. */
function javaStringHash(s) {
  let h = 0;
  for (const c of s) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0;
  return h;
}

test('mod is never negative', () => {
  assert.equal(mod(-1, 11), 10);
  assert.equal(mod(-22, 11), 0);
  assert.equal(division(-7, 5), 3);
});

test('polynomial hash with a = 31 is Java\u2019s String.hashCode, overflow included', () => {
  for (const s of ['', 'a', 'hash', 'polynomial', 'a fairly long string that overflows 32 bits many times'])
    assert.equal(polyHash(s, 31), javaStringHash(s), s);
  assert.equal(polyHash('hello', 31), 99162322);
});

test('polynomial steps are Horner\u2019s rule', () => {
  const st = polySteps('cab', 33);
  assert.deepEqual(st.map((x) => x.h), [99, 99 * 33 + 97, (99 * 33 + 97) * 33 + 98]);
});

test('component sum ignores order, the polynomial code does not', () => {
  assert.equal(sumHash('stop'), sumHash('pots'));
  assert.notEqual(polyHash('stop'), polyHash('pots'));
  const words = ['stop', 'pots', 'tops', 'spot', 'opts', 'post'];
  assert.equal(collisions(words, sumHash).colliding.length, 6);
  assert.equal(collisions(words, (s) => polyHash(s)).colliding.length, 0);
});

test('cyclic shift rotates bits around 32', () => {
  assert.equal(rotl(1, 5), 32);
  assert.equal(rotl(0x80000000 | 0, 1), 1);
  assert.equal(bits(rotl(0b1101 << 28, 3), 32), `1${'0'.repeat(28)}110`, 'the 3 high bits wrap to the bottom');
  assert.equal(rotl(12345, 32), 12345);
  // r = 0 makes the cyclic-shift code the plain component sum.
  assert.equal(cyclicHash('stop', 0), sumHash('stop'));
  assert.notEqual(cyclicHash('stop'), cyclicHash('pots'));
});

test('MAD is exact for large values and lands in [0, N)', () => {
  const p = 109345121;
  for (const i of [0, 1, -1, 2 ** 31 - 1, -(2 ** 31), 123456789]) {
    const v = mad(i, { a: 9876543, b: 54321, p, N: 13 });
    const ref = Number(((((9876543n * BigInt(i) + 54321n) % BigInt(p)) + BigInt(p)) % BigInt(p)) % 13n);
    assert.equal(v, ref);
    assert.ok(v >= 0 && v < 13);
  }
});

test('division by a non-prime N keeps patterns: multiples of 4 mod 8 use 2 buckets', () => {
  const keys = Array.from({ length: 20 }, (_, i) => 4 * i);
  assert.equal(new Set(keys.map((k) => division(k, 8))).size, 2);
  assert.equal(new Set(keys.map((k) => division(k, 11))).size, 11);
});

test('primes', () => {
  assert.deepEqual([2, 3, 4, 9, 11, 21, 22].map(isPrime), [true, true, false, false, true, false, false]);
  assert.equal(nextPrime(22), 23);
  assert.equal(nextPrime(14), 17);
  assert.equal(nextPrime(23), 23);
});
