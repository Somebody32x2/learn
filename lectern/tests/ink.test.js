/** Ink on paper (core/ink.js): hit testing, cropping and cutting pages into images for the tutor, storage. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addPoint, hitStroke, inkBounds, imagePlan, cutBands, serialize, deserialize, PAGE_W } from '../src/core/ink.js';

/** A horizontal stroke from x0 to x1 at height y. */
const line = (y, x0 = 100, x1 = 600) => {
  const s = { c: 0, w: 2.6, p: [] };
  for (let x = x0; x <= x1; x += 10) addPoint(s, x, y, 0.5);
  return s;
};

test('points closer than the minimum step are merged, keeping the harder pressure', () => {
  const s = { c: 0, w: 2, p: [] };
  assert.equal(addPoint(s, 10, 10, 0.3), true);
  assert.equal(addPoint(s, 10.2, 10.1, 0.7), false);
  assert.deepEqual(s.p, [10, 10, 0.7]);
  assert.equal(addPoint(s, 12, 10, 0.5), true);
  assert.equal(s.p.length, 6);
});

test('the eraser hits a line where it passes, not beside it, and a single dot', () => {
  const s = line(200);
  assert.equal(hitStroke(s, 350, 205, 6), true);
  assert.equal(hitStroke(s, 350, 230, 6), false);
  assert.equal(hitStroke(s, 640, 200, 6), false);
  const dot = { c: 0, w: 2, p: [50, 50, 0.5] };
  assert.equal(hitStroke(dot, 53, 50, 3), true);
  assert.equal(hitStroke(dot, 60, 50, 3), false);
});

test('a short page becomes one image cropped to its ink plus the margin', () => {
  const page = { h: 720, strokes: [line(100), line(160)] };
  const plan = imagePlan([page], { margin: 20 });
  assert.equal(plan.tiles.length, 1);
  const [t] = plan.tiles;
  const [x0, y0, x1, y1] = inkBounds(page);
  assert.ok(Math.abs(t.x - (x0 - 20)) < 1e-9 && Math.abs(t.y - (y0 - 20)) < 1e-9);
  assert.ok(Math.abs(t.w - (x1 - x0 + 40)) < 1e-9 && Math.abs(t.h - (y1 - y0 + 40)) < 1e-9);
  assert.ok(t.w * plan.scale <= 1568 && t.h * plan.scale <= 1568);
});

test('blank pages send nothing, and pages keep their order', () => {
  const plan = imagePlan([{ h: 720, strokes: [] }, { h: 720, strokes: [line(300)] }, { h: 720, strokes: [line(50)] }]);
  assert.deepEqual(plan.tiles.map((t) => t.page), [1, 2]);
  assert.deepEqual(imagePlan([{ h: 720, strokes: [] }]).tiles, []);
});

test('a tall page is cut between lines of writing, never through one', () => {
  // lines of writing every 60 units down a 3000-unit page
  const strokes = [];
  for (let y = 40; y < 2960; y += 60) strokes.push(line(y));
  const page = { h: 3000, strokes };
  const plan = imagePlan([page], { maxImages: 6 });
  assert.ok(plan.tiles.length > 1);
  for (const t of plan.tiles) {
    assert.ok(t.h * plan.scale <= 1568 + 1e-6, 'each tile fits the model\'s edge');
    for (const s of strokes) {
      const [, sy0, , sy1] = s.box;
      const cut = t.y + t.h;
      assert.ok(!(sy0 < cut && sy1 > cut) || cut >= page.h, `a cut at ${cut} crosses the line at ${sy0}–${sy1}`);
    }
  }
  // the tiles cover the ink without gaps
  plan.tiles.slice(1).forEach((t, i) => assert.equal(t.y, plan.tiles[i].y + plan.tiles[i].h));
});

test('too many tiles: the scale drops until they fit, then the rest are dropped and counted', () => {
  const strokes = [];
  for (let y = 40; y < 5960; y += 60) strokes.push(line(y, 0, PAGE_W));
  const pages = [{ h: 6000, strokes }, { h: 6000, strokes: strokes.map((s) => ({ ...s, p: [...s.p] })) }];
  const fit = imagePlan(pages, { maxImages: 6, minScale: 0.3 });
  assert.equal(fit.dropped, 0);
  assert.ok(fit.tiles.length <= 6 && fit.scale < 1.4);
  const capped = imagePlan(pages, { maxImages: 2, minScale: 1 });
  assert.equal(capped.tiles.length, 2);
  assert.ok(capped.dropped > 0);
});

test('a band with no free place to cut is cut straight at the limit', () => {
  // one tall stroke covering the whole range
  const boxes = [[0, 0, 10, 1000]];
  assert.deepEqual(cutBands(boxes, 0, 1000, 400), [[0, 400], [400, 800], [800, 1000]]);
});

test('stored pages round-trip, and malformed ones are dropped', () => {
  const pages = [{ h: 1200, strokes: [line(100)] }];
  const back = deserialize(JSON.parse(JSON.stringify({ pages: serialize(pages) })));
  assert.deepEqual(back[0].strokes[0].p, pages[0].strokes[0].p);
  assert.equal(back[0].h, 1200);
  const bad = deserialize({ pages: [null, { h: 'x', strokes: [{ p: [1, 2] }, { c: 99, p: [1, 2, 0.5] }] }] });
  assert.equal(bad.length, 1);
  assert.equal(bad[0].strokes.length, 1);
  assert.equal(bad[0].strokes[0].c, 0);
  assert.deepEqual(deserialize(undefined), []);
});
