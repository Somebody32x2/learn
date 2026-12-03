/**
 * Hash codes and compression functions (no DOM). A hash function is two stages:
 *   hash code    key -> integer (any int, possibly negative), computed from the key alone
 *   compression  integer -> bucket index in [0, N - 1], depends on the table's capacity N
 * Integers here follow 32-bit two's-complement arithmetic, like a hash code in Java: overflow wraps.
 *
 *   mod(a, n)                      a mod n in [0, n - 1], also for negative a
 *   int32(x)                       x wrapped to a signed 32-bit integer
 *   sumHash(s)                     sum of the character codes (anagrams collide)
 *   polyHash(s, a)                 polynomial hash code by Horner's rule, 32-bit
 *   polySteps(s, a)                [{ ch, code, h }] one Horner step per character
 *   rotl(x, r)                     32-bit cyclic shift left by r bits
 *   cyclicHash(s, r)               rotate the running code by r bits, then add the next character
 *   division(i, N)                 i mod N
 *   mad(i, { a, b, p, N })         ((a*i + b) mod p) mod N, exact (BigInt inside)
 *   isPrime(n), nextPrime(n)       smallest prime >= n
 *   collisions(keys, f)            { buckets: Map index -> keys, colliding: keys that share an index }
 *   bits(x, w)                     x as a w-bit binary string
 */

export const mod = (a, n) => ((a % n) + n) % n;
export const int32 = (x) => x | 0;

export const codes = (s) => [...s].map((c) => c.codePointAt(0));

export function sumHash(s) {
  return codes(s).reduce((h, c) => int32(h + c), 0);
}

/** Horner: h = c0; h = a*h + c1; ... so h = c0*a^(k-1) + c1*a^(k-2) + ... + c(k-1). */
export function polySteps(s, a = 33) {
  const out = [];
  let h = 0;
  for (const ch of s) {
    const code = ch.codePointAt(0);
    h = int32(Math.imul(h, a) + code);
    out.push({ ch, code, h });
  }
  return out;
}

export const polyHash = (s, a = 33) => polySteps(s, a).at(-1)?.h ?? 0;

export function rotl(x, r) {
  r = mod(r, 32);
  return r === 0 ? int32(x) : int32((x << r) | (x >>> (32 - r)));
}

export function cyclicHash(s, r = 5) {
  let h = 0;
  for (const c of codes(s)) h = int32(rotl(h, r) + c);
  return h;
}

export const division = (i, N) => mod(i, N);

export function mad(i, { a, b, p, N }) {
  const big = (x) => BigInt(x);
  const m = (x, n) => ((x % n) + n) % n;
  return Number(m(m(big(a) * big(i) + big(b), big(p)), big(N)));
}

export function isPrime(n) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

export function nextPrime(n) {
  let p = Math.max(2, Math.ceil(n));
  while (!isPrime(p)) p++;
  return p;
}

export function collisions(keys, f) {
  const buckets = new Map();
  for (const k of keys) {
    const i = f(k);
    if (!buckets.has(i)) buckets.set(i, []);
    buckets.get(i).push(k);
  }
  const colliding = keys.filter((k) => buckets.get(f(k)).length > 1);
  return { buckets, colliding };
}

export function bits(x, w = 8) {
  return (x >>> 0).toString(2).padStart(32, '0').slice(32 - w);
}
