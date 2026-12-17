import { test } from 'node:test';
import assert from 'node:assert/strict';
import lecture from '../lectures/interference.js';
import { inMedium, fringeY, slitSeparation, fringeKind, filmThickness } from '../model/optics.js';
import { check } from '../../lectern/src/core/answer.js';
import { rng } from '../../lectern/src/core/hash.js';
import { spoken } from '../../lectern/tts/speech.mjs';

const beat = (id) => lecture.beats.find((b) => b.id === id);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} expected ${b} +/- ${tol}, got ${a}`);

test('model helpers for interference', () => {
  near(inMedium(600e-9, 1.5), 400e-9, 1e-15);
  near(fringeY(2, 500e-9, 1, 0.1e-3), 10e-3, 1e-12);
  near(slitSeparation(500e-9, 1, 5e-3), 0.1e-3, 1e-12);
  assert.equal(fringeKind(1.2e-6, 600e-9).kind, 'bright');
  assert.equal(fringeKind(1.5e-6, 600e-9).kind, 'dark');
  assert.equal(fringeKind(1.6e-6, 600e-9).kind, 'between');
  // soap in air (1 flip): bright lambda/4n; coating on glass (2 flips): dark lambda/4n, bright lambda/2n
  near(filmThickness({ nf: 1.33, lambda: 532e-9, want: 'bright' }), 532e-9 / (4 * 1.33), 1e-15);
  near(filmThickness({ nf: 1.38, n3: 1.5, lambda: 550e-9, want: 'dark' }), 550e-9 / (4 * 1.38), 1e-15);
  near(filmThickness({ nf: 1.38, n3: 1.5, lambda: 550e-9, want: 'bright' }), 550e-9 / (2 * 1.38), 1e-15);
});

test('carried quizzes: keys re-derived by hand', () => {
  assert.equal(beat('longer-lambda').answer.value, 'apart');
  // 600e-9 * 1.5 / 0.2e-3 = 4.5e-3 m
  near(beat('spacing').answer.value, 4.5, 1e-9);
  assert.equal(check(beat('spacing').answer, '4.5').ok, true);
  assert.equal(check(beat('spacing').answer, '0.0045').ok, false);
  // the dark point is the one at half a wavelength (B)
  assert.equal(beat('dark-point').answer.value, 'B');
  assert.equal(beat('thin-soap').answer.value, 'flip');
});

test('new tries', () => {
  // 1.5 um / 0.6 um = 2.5 -> dark
  assert.equal(beat('half-odd').answer.value, 'dark');
  assert.equal(beat('halve-d').answer.value, 'x2');
  assert.equal(beat('in-water').answer.value, 'smaller');
  // X: 450e-9*2/1e-4 = 9 mm, Y: 650e-9*1/1e-4 = 6.5 mm, Z: 600e-9*2/3e-4 = 4 mm
  assert.equal(beat('rank-spacing').answer.value, 'X > Y > Z');
  // oil 1.45 on water 1.33: one flip
  assert.equal(beat('oil-flips').answer.value, 'half');
});

test('blanks: 500 nm, 0.25 mm, 2.0 m', () => {
  const b = beat('pattern-blanks');
  const spec = (i, id) => b.lines[i][0].blanks[id].answer;
  near(spec(0, 'dy').value, 4, 1e-9);
  near(spec(1, 'y3').value, 12, 1e-9);
  near(spec(2, 'yd').value, 2, 1e-9);
  assert.equal(spec(3, 'c'), '(m + \\tfrac12)');
});

test('workouts: fixed problems', () => {
  // 3 * 589e-9 * 1.2 / 0.25e-3 = 8.4816 mm
  near(beat('fringe-workout').answer.value, 8.4816, 1e-6);
  // 10 gaps: dy = 2.53 mm; d = 633e-9 * 2 / 2.53e-3 = 500.4 um
  near(beat('separation-workout').answer.value, 500.395, 0.01);
  // soap 1.33 in air, 600 nm, bright: 600 / (4 * 1.33) = 112.78 nm
  near(beat('film-workout').answer.value, 112.782, 0.001);
  assert.equal(beat('derive-spacing').answer.type, 'proof');
});

test('workouts: generated variants check by hand', () => {
  for (let i = 0; i < 40; i++) {
    const v = beat('fringe-workout').generate(rng(`fw${i}`));
    const { nm, dmm, L, m } = v.data;
    near(v.answer.value, (m * nm * 1e-9 * L) / (dmm * 1e-3) * 1000, 1e-9);
    assert.deepEqual(beat('fringe-workout').generate(rng(`fw${i}`)).answer, v.answer);
    const f = beat('film-workout').generate(rng(`ff${i}`));
    const { f: film, nm: lam } = f.data;
    const flips = (film.nf > film.n1 ? 1 : 0) + (film.n3 > film.nf ? 1 : 0);
    const quarter = (flips === 1) === (film.want === 'bright');
    near(f.answer.value, lam / ((quarter ? 4 : 2) * film.nf), 1e-9);
  }
});

test('narration is speakable', () => {
  for (const b of lecture.beats) {
    for (const say of [b.say, ...(b.steps ?? []).map((st) => st.say)].filter(Boolean)) {
      const warn = [];
      const text = spoken(say, { pauses: 'fish', warn: (m) => warn.push(m) });
      assert.deepEqual(warn, [], `${b.id}: ${say}`);
      assert.ok(!/[$<>{}]/.test(text), `${b.id}: ${text}`);
    }
  }
});
