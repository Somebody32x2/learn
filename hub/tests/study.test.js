// hub/study.js: adding up the study time resume.js records, across devices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { studyTime, studyText, weekKey } from '../study.js';

const subjects = [{ slug: 'ldm' }, { slug: 'systems', offline: ['systems-lectures/'] }];
const now = new Date(2026, 11, 12, 15, 0); // Saturday 12 Dec 2026
const store = (weeks) => (key) => (key in weeks ? JSON.stringify(weeks[key]) : null);

test("a week's entries are stored under its Monday", () => {
  assert.equal(weekKey(now), 'learn.study.2026-12-07.visited.v1');
  assert.equal(weekKey(new Date(2026, 11, 7, 0, 30)), 'learn.study.2026-12-07.visited.v1');
  assert.equal(weekKey(new Date(2026, 11, 13, 23, 59)), 'learn.study.2026-12-07.visited.v1', 'Sunday ends the week');
});

test('every device counts: today, the week, per class, and practice apart', () => {
  const read = store({
    'learn.study.2026-12-07.visited.v1': {
      'phone|2026-12-12|ldm|l': 600,
      'laptop|2026-12-12|ldm|p': 1200,
      'laptop|2026-12-10|ldm|l': 1800,
      'tablet|2026-12-12|systems-lectures|l': 300,
      'tablet|2026-12-11|systems|p': 900,
      'phone|2026-12-12|lab|l': 60,
    },
    'learn.study.2026-11-30.visited.v1': { 'phone|2026-12-04|ldm|l': 9999 },
  });
  const t = studyTime(read, subjects, now);
  assert.deepEqual(t.today, { total: 2160, practice: 1200 });
  assert.deepEqual(t.week, { total: 4860, practice: 2100 });
  assert.deepEqual(t.bySlug.ldm, { today: { total: 1800, practice: 1200 }, week: { total: 3600, practice: 1200 } });
  assert.deepEqual(t.bySlug.systems, { today: { total: 300, practice: 0 }, week: { total: 1200, practice: 900 } });
});

test('nothing recorded, or a value that is not a number of seconds, adds nothing', () => {
  const empty = { total: 0, practice: 0 };
  assert.deepEqual(studyTime(() => null, subjects, now).week, empty);
  assert.deepEqual(studyTime(() => 'not json', subjects, now).week, empty);
  const odd = store({ 'learn.study.2026-12-07.visited.v1': { 'phone|2026-12-12|ldm|l': 'x', 'phone|2026-12-12|ldm|p': -5 } });
  assert.deepEqual(studyTime(odd, subjects, now).week, empty);
});

test('the time reads in minutes and hours, with the practice share', () => {
  assert.equal(studyText({ total: 2520, practice: 0 }), '42 min');
  assert.equal(studyText({ total: 20, practice: 10 }), '< 1 min, 50 % practice');
  assert.equal(studyText({ total: 11400, practice: 3990 }), '3 h 10 min, 35 % practice');
  assert.equal(studyText({ total: 7200, practice: 7200 }), '2 h, 100 % practice');
});
