import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { listenMinutes } from '../src/lessons/listen.js';
import { site } from '../src/site.js';

const audio = (id) => new URL(`../audio/${id}.json`, import.meta.url);
// The Listen button's rounding (src/ui/narrator.js `minutes`).
const minutes = (blocks) => Math.max(1, Math.round(blocks.reduce((t, b) => t + (b.dur ?? b.text.length / 15), 0) / 60));
// Chapter ids, from the lesson files src/lessons/index.js imports by default (one chapter each).
const lesson = (file) => readFileSync(new URL(`../src/lessons/${file}.js`, import.meta.url), 'utf8');
const ids = [...lesson('index').matchAll(/import \w+ from '\.\/([\w-]+)\.js'/g)].map((m) => /\n  id: '([^']+)'/.exec(lesson(m[1]))[1]);

test('the contents list a narration length for exactly the narrated chapters', () => {
  assert.deepEqual(Object.keys(listenMinutes).sort(), ids.filter((id) => existsSync(audio(id))).sort());
});

test('each narration length matches its audio', () => {
  for (const [id, n] of Object.entries(listenMinutes)) {
    assert.equal(n, minutes(JSON.parse(readFileSync(audio(id), 'utf8')).blocks), id);
  }
});

test('site data: course code, chalk colour, mark', () => {
  assert.match(site.code, /^[A-Z]+ \d{4}$/);
  assert.match(site.color, /^#[0-9a-f]{6}$/);
  assert.match(site.mark, /^<svg viewBox="0 0 60 36">.*<\/svg>$/);
});
