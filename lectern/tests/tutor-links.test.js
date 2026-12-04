import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tutorLink } from '../src/tutor/links.js';
import { md } from '../src/core/md.js';

const HERE = 'https://tutor.example/learn/matrix/#/l/systems/cp-span';

test('a slide link in the page\u2019s own course opens in place, at its step or else drawn at step 1', () => {
  assert.deepEqual(tutorLink('lecture:matrix/systems/row-ops/3', HERE), { href: '#/l/systems/row-ops/3', external: false });
  assert.deepEqual(tutorLink('lecture:matrix/systems', HERE), { href: '#/l/systems', external: false });
  assert.equal(tutorLink('lecture:matrix/systems/row-ops', 'https://tutor.example/learn/matrix/index.html#/').href, '#/l/systems/row-ops/1');
  assert.equal(tutorLink('#/l/systems/row-ops', HERE).href, '#/l/systems/row-ops/1');
  assert.equal(tutorLink('#/l/systems/end', HERE).href, '#/l/systems/end');
});

test('a slide link to another course goes to that course\u2019s page, under the same mount prefix', () => {
  assert.deepEqual(tutorLink('lecture:os/signals/sig-mask/2', HERE), { href: 'https://tutor.example/learn/os/#/l/signals/sig-mask/2', external: false });
  assert.equal(tutorLink('lecture:os/signals/sig-mask', HERE).href, 'https://tutor.example/learn/os/#/l/signals/sig-mask/1');
});

test('web links open in a new tab; anything else is not a link', () => {
  assert.deepEqual(tutorLink('https://en.wikipedia.org/wiki/Rank', HERE), { href: 'https://en.wikipedia.org/wiki/Rank', external: true });
  assert.deepEqual(tutorLink('#/l/systems/row-ops/2', HERE), { href: '#/l/systems/row-ops/2', external: false });
  for (const bad of ['javascript:alert(1)', 'lecture:../../etc', 'data:text/html,x', '../secret', 'lecture:matrix/a/b/c/d']) assert.equal(tutorLink(bad, HERE), null, bad);
});

test('md renders links only when asked, escaped, keeping the label\u2019s markup', () => {
  const link = (href) => tutorLink(href, HERE);
  assert.equal(md('See [the **row** slide](lecture:matrix/systems/row-ops/2).', { link }), '<p>See <a class="md-link" href="#/l/systems/row-ops/2">the <strong>row</strong> slide</a>.</p>');
  assert.equal(md('[docs](https://x.org/a?b=1&c=2)', { link, inline: true }), '<a class="md-link" href="https://x.org/a?b=1&#38;c=2" target="_blank" rel="noopener noreferrer">docs</a>');
  // not a link target: the label alone
  assert.equal(md('[wiki](https://x.org/?b="2")', { link, inline: true }), 'wiki');
  assert.equal(md('[click](javascript:void)', { link, inline: true }), 'click');
  // authored content: brackets stay as typed
  assert.equal(md('[a](lecture:matrix/systems)', { inline: true }), '[a](lecture:matrix/systems)');
});
