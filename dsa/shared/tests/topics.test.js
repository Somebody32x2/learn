import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { subject, topics, extras, review } from '../topics.js';

const dsa = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, dsa), 'utf8');

/** A string literal property at the top level of a lesson's `export default { ... }`. */
function prop(src, key) {
  const m = new RegExp(`\\n  ${key}: ('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")`).exec(src);
  return m ? Function(`return ${m[1]}`)() : null;
}

/** A compartment's chapters as its src/lessons/index.js orders them: [{ id, title, blurb }]. */
function lessons(folder) {
  const index = read(`${folder}src/lessons/index.js`);
  const files = Object.fromEntries([...index.matchAll(/import (\w+) from '\.\/([\w-]+)\.js'/g)].map((m) => [m[1], m[2]]));
  const order = /export const chapters = \[([^\]]*)\]/.exec(index)[1].split(',').map((s) => s.trim()).filter(Boolean);
  return order.map((name) => {
    const src = read(`${folder}src/lessons/${files[name]}.js`);
    const body = src.slice(src.indexOf('export default {'));
    return { id: prop(body, 'id'), title: prop(body, 'title'), blurb: prop(body, 'blurb') };
  });
}

for (const t of [...topics, extras]) {
  test(`${t.href}: the DSA home lists the compartment's chapters as its lessons do`, () => {
    assert.deepEqual(t.chapters, lessons(t.href));
  });
  test(`${t.href}: its storage namespace is the compartment's`, () => {
    const html = read(`${t.href}index.html`);
    const site = /data-site="([^"]+)"/.exec(html)?.[1];
    // trees/ predates shared/ and names its storage in its own progress module
    const own = site ?? /const KEY = '([^.']+)\.progress/.exec(read(`${t.href}src/ui/progress.js`))?.[1];
    assert.equal(own, t.storage);
  });
}

test('subject data: a chalk colour and a mark', () => {
  assert.match(subject.color, /^#[0-9a-f]{6}$/);
  for (const t of [subject, ...topics, extras]) assert.match(t.mark, /^<svg viewBox="0 0 60 36">.*<\/svg>$/);
});

test('review/: the DSA home lists the practice bank\'s groups and topics as its model does', async () => {
  const { TOPICS, GROUPS } = await import('../../review/src/model/practice.js');
  assert.deepEqual(review.topics, TOPICS.map(({ id, group, title }) => ({ id, group, title })));
  assert.deepEqual(review.groups, GROUPS);
  assert.equal(/data-site="([^"]+)"/.exec(read(`${review.href}index.html`))?.[1], review.storage);
  assert.match(review.mark, /^<svg viewBox="0 0 60 36">.*<\/svg>$/);
});
