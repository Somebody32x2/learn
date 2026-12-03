import { h, p } from '../../../shared/ui/dom.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { sumHash, polySteps, polyHash, cyclicHash, division, mad, collisions, nextPrime, mod } from '../model/hashing.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- figure: a word through three hash codes and a compression ---------- */

function codeFigure() {
  let N = 13;
  const out = h('div', { class: 'table-wrap' });
  const input = h('input', {
    class: 'key-input',
    type: 'text',
    value: 'stop',
    maxlength: 16,
    'aria-label': 'Word to hash',
    oninput: () => draw(),
  });
  function draw() {
    const s = input.value.slice(0, 16);
    if (!s) return void (out.innerHTML = '<p class="lab-msg">Type a word.</p>');
    const steps = polySteps(s);
    const row = (name, code) => `<tr><td>${name}</td><td class="mono">${code}</td><td class="mono">${division(code, N)}</td></tr>`;
    out.innerHTML = `<table><thead><tr><th>Horner step</th><th>char code</th><th>h = 33\u00b7h + code (32-bit)</th></tr></thead><tbody>${steps
      .map((st) => `<tr><td class="mono">${esc(st.ch)}</td><td class="mono">${st.code}</td><td class="mono">${st.h}</td></tr>`)
      .join('')}</tbody></table>
      <table><thead><tr><th>Hash code</th><th>value</th><th>mod ${N}</th></tr></thead><tbody>
      ${row('sum of codes', sumHash(s))}${row('polynomial, a = 33', polyHash(s))}${row('cyclic shift, 5 bits', cyclicHash(s))}</tbody></table>`;
  }
  const fig = figure(
    {
      title: 'From a word to a bucket',
      wide: true,
      tools: [segmented([{ value: 13, label: 'N = 13' }, { value: 16, label: 'N = 16' }], N, (v) => ((N = v), draw()), { label: 'Capacity' })],
      note: 'Type an anagram of your word (stop, pots, tops, spot): the sum stays the same, the polynomial code does not. Large codes wrap around to negative numbers, and mod still gives an index in [0, N \u2212 1].',
    },
    h('div', { class: 'lab-form' }, input),
    out,
  );
  draw();
  return fig;
}

/* ---------- figure: division vs MAD on keys with a pattern ---------- */

const PATTERN = [8, 24, 40, 56, 72, 88, 104, 120];
const MAD = { a: 7, b: 3, p: 109, N: 16 };

function compressFigure() {
  let how = 'div16';
  const out = h('div', { class: 'table-wrap' });
  const F = {
    div16: (k) => division(k, 16),
    div13: (k) => division(k, 13),
    mad: (k) => mad(k, MAD),
  };
  function draw() {
    const f = F[how];
    const { buckets, colliding } = collisions(PATTERN, f);
    const N = how === 'div13' ? 13 : 16;
    const cells = Array.from({ length: N }, (_, i) => `<td class="mono"${buckets.get(i)?.length > 1 ? ' style="font-weight:600"' : ''}>${(buckets.get(i) ?? []).join(' ') || '\u00b7'}</td>`);
    out.innerHTML = `<table><thead><tr>${Array.from({ length: N }, (_, i) => `<th class="mono">${i}</th>`).join('')}</tr></thead><tbody><tr>${cells.join('')}</tr></tbody></table>
      <p>${buckets.size} of ${N} buckets used; ${colliding.length} of ${PATTERN.length} keys share a bucket.</p>`;
  }
  const fig = figure(
    {
      title: 'Keys with a pattern, three compression functions',
      wide: true,
      tools: [segmented([
        { value: 'div16', label: 'k mod 16' },
        { value: 'div13', label: 'k mod 13' },
        { value: 'mad', label: `MAD, N = 16` },
      ], how, (v) => ((how = v), draw()), { label: 'Compression' })],
      note: `Keys ${PATTERN.join(', ')}: all are 8 more than a multiple of 16. The MAD function here is ((${MAD.a}k + ${MAD.b}) mod ${MAD.p}) mod 16.`,
    },
    out,
  );
  draw();
  return fig;
}

/* ---------- checkpoint ---------- */

const ANAGRAMS = ['tops', 'spot', 'pots'];
const Q_KEY = 47;
const Q_MAD = { a: 5, b: 2, p: 31, N: 8 };
const madAnswer = mad(Q_KEY, Q_MAD);
const NEG = -17;
const QN = 7;

const quiz = [
  {
    type: 'mcq',
    id: 'hash-codes.anagram',
    prompt: `Which hash code gives the words ${ANAGRAMS.join(', ')} the same value?`,
    choices: ['The sum of the character codes', 'The polynomial code with a = 33', 'The cyclic-shift code', 'All three'],
    answer: (() => {
      const same = (f) => new Set(ANAGRAMS.map(f)).size === 1;
      return [same(sumHash), same(polyHash), same(cyclicHash)].every(Boolean) ? 3 : [sumHash, polyHash, cyclicHash].findIndex(same);
    })(),
    explain: `Addition does not care about order, so every anagram has the same sum (${sumHash(ANAGRAMS[0])}). The polynomial code multiplies each earlier character by another factor of a, and the cyclic code rotates it, so position matters: ${ANAGRAMS.map((w) => `${w} \u2192 ${polyHash(w)}`).join(', ')}.`,
  },
  {
    type: 'input',
    id: 'hash-codes.mad',
    prompt: `Compress the hash code ${Q_KEY} with MAD: ((${Q_MAD.a}\u00b7k + ${Q_MAD.b}) mod ${Q_MAD.p}) mod ${Q_MAD.N}. Which bucket?`,
    answers: [String(madAnswer)],
    placeholder: 'bucket',
    explain: `${Q_MAD.a}\u00b7${Q_KEY} + ${Q_MAD.b} = ${Q_MAD.a * Q_KEY + Q_MAD.b}; mod ${Q_MAD.p} that is ${mod(Q_MAD.a * Q_KEY + Q_MAD.b, Q_MAD.p)}; mod ${Q_MAD.N} that is <b>${madAnswer}</b>.`,
  },
  {
    type: 'input',
    id: 'hash-codes.negative',
    prompt: `A hash code is ${NEG} and N = ${QN}. Which bucket index in [0, ${QN - 1}] does the division method give?`,
    answers: [String(division(NEG, QN))],
    placeholder: 'bucket',
    explain: `In Java and JavaScript, ${NEG} % ${QN} is ${NEG % QN}, not a valid index. The mathematical mod is ${NEG} \u2212 ${QN}\u00b7\u230a${NEG}/${QN}\u230b = <b>${division(NEG, QN)}</b>; in code, ((k % N) + N) % N. That is why the compression step must handle negative codes.`,
  },
  {
    type: 'mcq',
    id: 'hash-codes.equals',
    prompt: 'You override equals so that two Point objects with the same x and y are equal, but you keep the default hashCode (based on the object\u2019s address). What goes wrong in a hash map?',
    choices: [
      'Nothing: get compares keys with equals',
      'get with a new Point(1, 2) usually looks in a different bucket from the stored Point(1, 2), and misses it',
      'put throws an exception',
      'Every key lands in bucket 0',
    ],
    answer: 1,
    explain: 'The bucket comes from the hash code, and the comparison with equals happens only inside that bucket. Equal keys must have <b>equal hash codes</b>; otherwise the search never reaches the entry it should match. Override hashCode whenever you override equals.',
  },
  {
    type: 'mcq',
    id: 'hash-codes.prime',
    prompt: `Integer keys that are all multiples of 8 go into a table with the division method. Which capacity spreads them best?`,
    choices: ['N = 16', 'N = 64', `N = ${nextPrime(16)}`, 'N = 8'],
    answer: 2,
    explain: `With N = 16 a multiple of 8 can only land in bucket 0 or 8, and with 8 or 64 it is just as bad: the key and N share the factor 8. A prime such as <b>${nextPrime(16)}</b> shares no factor with the pattern, so the keys spread over all buckets.`,
  },
];

export default {
  id: 'hash-codes',
  title: 'Hash codes and compression',
  group: 'Hash tables',
  blurb: 'A hash function in two stages: any key to an integer, then that integer to a bucket. Why order and primes matter.',
  quiz,
  render(root) {
    root.append(
      p('A <b>hash table</b> keeps an array A of capacity N, the <b>buckets</b>, and a <b>hash function</b> h that maps every key to an index in [0, N \u2212 1]. To find key k, look in A[h(k)]. If h spreads the keys evenly, each bucket holds about n/N entries and a lookup costs O(1) on average.'),
      p('Two different keys with h(k<sub>1</sub>) = h(k<sub>2</sub>) <b>collide</b>. Collisions cannot be avoided (there are far more possible keys than buckets), so a hash table needs a plan for them; that is the next two chapters. First, the function itself. It works in two stages:'),
      h('ol', { class: 'steps reveal', html: `
        <li><b>Hash code</b>: key \u2192 any integer, positive or negative. It depends only on the key, never on N, so a key keeps its code when the table grows.</li>
        <li><b>Compression</b>: integer \u2192 an index in [0, N \u2212 1]. It depends on N.</li>` }),
    );

    root.append(section('Hash codes'));
    root.append(
      p('The one hard rule: <b>keys that are equal must get equal codes</b>. Otherwise get would search the wrong bucket for a key that is there. The wish: keys that differ should get different codes as often as possible.'),
      p('Some ways to turn a key into an int:'),
      h('ul', { class: 'reveal', html: `
        <li><b>The bits themselves.</b> A byte, short, char or int already is an integer. A 64-bit long or double can fold its two 32-bit halves together with xor, so both halves count.</li>
        <li><b>Sum the parts.</b> For a string, add the character codes. Simple, but order-blind: every anagram collides, and short English words crowd into a narrow range of sums.</li>
        <li><b>Polynomial.</b> Treat the characters x<sub>0</sub> \u2026 x<sub>k\u22121</sub> as coefficients: x<sub>0</sub>a<sup>k\u22121</sup> + x<sub>1</sub>a<sup>k\u22122</sup> + \u2026 + x<sub>k\u22121</sub>, computed with Horner\u2019s rule as h = a\u00b7h + x<sub>i</sub>. Overflow simply wraps around. Constants such as 33, 37, 39 or 41 give very few collisions on English words; Java\u2019s String uses 31.</li>
        <li><b>Cyclic shift.</b> Rotate the running code by a few bits, then add the next character. Rotating by 5 bits works well for words.</li>` }),
    );
    root.append(codeFigure());

    root.append(section('Compression'));
    root.append(
      p('The <b>division method</b> uses i mod N. A prime N helps: if N shares a factor with a pattern in the codes (all multiples of 8, all ending in the same digits), those keys pile into a few buckets. Repeated patterns still collide when they line up with N, though.'),
      p('The <b>MAD method</b> (multiply, add, divide) uses ((a\u00b7i + b) mod p) mod N, with a prime p > N and random a in [1, p \u2212 1], b in [0, p \u2212 1]. It scrambles the pattern before the final mod, and over the random choice of a and b two distinct codes collide with probability about 1/N, the best one could hope for.'),
    );
    root.append(compressFigure());
    root.append(
      callout('key', 'Integer keys from here on', 'The next chapters use integer keys that are their own hash code, compressed by division: h(k) = k mod N. That keeps the arithmetic visible so you can check every bucket by hand.'),
    );

    root.append(checkpoint(quiz));
  },
};
