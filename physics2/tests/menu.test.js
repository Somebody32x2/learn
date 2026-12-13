import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { listenMinutes } from '../src/lessons/listen.js';
import { site } from '../src/site.js';
import { chapters } from '../src/lessons/index.js';

const audio = (id) => new URL(`../audio/${id}.json`, import.meta.url);
// The Listen button's rounding (src/ui/narrator.js `minutes`).
const minutes = (blocks) => Math.max(1, Math.round(blocks.reduce((t, b) => t + (b.dur ?? b.text.length / 15), 0) / 60));
const ids = chapters.map((ch) => ch.id);

// The contents pages show chapters from src/lessons/index.js without loading the lessons, so its ids and quiz ids
// must be the lesson modules' own.
test('each chapter entry matches the lesson it loads', async () => {
  assert.equal(new Set(ids).size, ids.length, 'chapter ids are unique');
  for (const ch of chapters) {
    const { default: lesson } = await ch.load();
    assert.equal(lesson.id, ch.id);
    assert.deepEqual(ch.quizIds, lesson.quiz.map((q) => q.id), `${ch.id}: quizIds`);
    assert.equal(typeof lesson.render, 'function', ch.id);
    for (const key of ['title', 'group', 'blurb']) assert.ok(ch[key], `${ch.id}: ${key}`);
  }
  const lessons = readdirSync(new URL('../src/lessons/', import.meta.url)).filter((f) => /^export default /m.test(readFileSync(new URL(`../src/lessons/${f}`, import.meta.url), 'utf8')));
  assert.deepEqual(lessons.map((f) => f.replace(/\.js$/, '')).sort(), [...ids].sort(), 'every lesson file is listed once');
});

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
