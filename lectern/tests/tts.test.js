/** Which recording a lecture plays (lectern/tts/voices.mjs pickVoice): the order gen.mjs writes into index.json. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickVoice } from '../tts/voices.mjs';
import { cues, spokenTags } from '../tts/cues.mjs';
import { spoken } from '../tts/speech.mjs';

const order = ['gemini', 'fish', 'kokoro']; // upgrade, voice, previous
const counts = (c) => (v) => c[v] ?? 0;

test('a complete upgrade replaces the lecture; one still in progress does not', () => {
  assert.equal(pickVoice(order, counts({ gemini: 30, fish: 30, kokoro: 30 }), 30), 'gemini');
  assert.equal(pickVoice(order, counts({ gemini: 12, fish: 30, kokoro: 30 }), 30), 'fish');
  assert.equal(pickVoice(order, counts({ gemini: 12, fish: 20, kokoro: 30 }), 30), 'kokoro');
});

test('an edited line keeps the lecture in the voice with the most clips until it is recorded again', () => {
  // gemini lost one clip to an edit, fish clips were deleted when gemini took over
  assert.equal(pickVoice(order, counts({ gemini: 29 }), 30), 'gemini');
  assert.equal(pickVoice(order, counts({}), 30), null);
  assert.equal(pickVoice([null, 'fish', null], counts({ fish: 3 }), 30), 'fish');
});

test('Gemini is sent no pause tags, and a recording that reads one aloud is caught', () => {
  const say = 'First the trap. <short pause> Then the handler <pause> runs. <long pause> Done.';
  assert.doesNotMatch(spoken(say), /pause|<|>|\[/i);
  const w = (words) => words.split(' ').map((x, i) => ({ w: x, s: i, e: i + 0.5 }));
  assert.deepEqual(spokenTags(w('first the trap short pause then'), spoken(say)).map((x) => x.w), ['pause']);
  assert.deepEqual(spokenTags(w('first the trap then the handler runs'), spoken(say)), []);
  // a line that really says "pause" is not flagged
  assert.deepEqual(spokenTags(w('press pause to stop'), 'Press pause to stop.'), []);
});

/** Heard words for a script, one word every 0.4 s and a 0.6 s pause between lines; `swap` replaces heard words. */
function hear(lines, swap = {}) {
  const out = [];
  let t = 0;
  for (const line of lines) {
    for (const w of line.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean)) {
      for (const h of (swap[w] ?? w).split(' ')) out.push({ w: h, s: +t.toFixed(2), e: +(t += 0.3).toFixed(2) }), (t += 0.1);
    }
    t += 0.6;
  }
  return { heard: out, dur: t };
}

test('Gemini cuts: a misheard opening is placed by the words around it, not taken by a look-alike line', () => {
  const lines = [
    'Here is the simplest possible kernel module: two functions and three macros.',
    'module init names the function the kernel calls when the module is loaded.',
    'module exit names the cleanup function the kernel calls just before it is removed.',
  ];
  // as Vosk heard the real recording: "module and knit names", "to potions", "colonel"
  const { heard, dur } = hear(lines, { init: 'and knit', two: 'to', functions: 'potions', kernel: 'colonel' });
  const t = cues(dur, lines, heard);
  const at = (w, from = 0) => heard.findIndex((h, i) => i >= from && h.w === w);
  assert.ok(t, 'cut');
  assert.ok(Math.abs(t[1][0] - heard[at('module', at('macros'))].s) < 0.31, `line 2 starts at its own "module": ${t[1][0]}`);
  assert.ok(Math.abs(t[2][0] - heard[at('exit') - 1].s) < 0.31, `line 3 starts at "module exit": ${t[2][0]}`);
});

test('Gemini cuts: a word the recognizer splits across the boundary stays with its line', () => {
  const lines = ['rmmod runs the exit function, as long as nothing is still using it.', 'lsmod lists every module that is loaded.'];
  // heard "using an ls | mod lists": the alignment pairs "lsmod" with "mod"; the pause is before "ls"
  const { heard, dur } = hear(lines, { it: 'an', lsmod: 'ls mod' });
  const ls = heard.findIndex((h) => h.w === 'ls');
  heard[ls].s += 0.6; // the pause between the lines sits before "ls", none between "ls" and "mod"
  heard[ls].e += 0.6;
  for (const h of heard.slice(ls + 1)) (h.s += 0.6), (h.e += 0.6);
  const t = cues(dur + 0.6, lines, heard);
  assert.ok(t && t[1][0] < heard[ls].s, `line 2 starts before "ls": ${t?.[1][0]}`);
});

test('Gemini cuts: a recording missing a line is not cut', () => {
  const lines = ['The first line says one thing.', 'The second line says another thing entirely.', 'And the third line ends it.'];
  const { heard, dur } = hear([lines[0], lines[2]]);
  assert.equal(cues(dur, lines, heard), null);
});
