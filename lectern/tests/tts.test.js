/** Which recording a lecture plays (lectern/tts/voices.mjs pickVoice): the order gen.mjs writes into index.json. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickVoice } from '../tts/voices.mjs';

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
