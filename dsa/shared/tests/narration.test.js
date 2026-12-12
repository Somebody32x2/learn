import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { topics, extras } from '../topics.js';
import { plain, UNNARRATED } from '../../tts/normalize.mjs';

// Every chapter has a narration script (tts/script/<topic>/<chapter>.js) and a published manifest
// (audio/<topic>/<chapter>.json, listed in audio/index.json) that matches the script, and every clip the
// manifest names exists. Scripts point at page text (`at`) and figure titles: a reworded paragraph must not leave
// a block highlighting nothing. Lesson sources are matched after unescaping \uXXXX and dropping tags.
const dsa = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, dsa), 'utf8');
const index = JSON.parse(read('audio/index.json'));
const narrated = [...topics, extras].filter((t) => !UNNARRATED.includes(t.href));

function lessonText(folder, id) {
  const dir = new URL(`${folder}/src/lessons/`, dsa);
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    if (src.includes(`id: '${id}'`))
      return src
        .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
        .replace(/\\'/g, "'")
        .replace(/<\/?[a-z][a-z0-9]*(\s[^<>]*)?>/g, ''); // HTML tags only, not JS comparisons
  }
  return null;
}

/** A figure title as the page shows it: a literal in the lesson, or a `...${x}...` template that matches it. */
const titled = (src, title) =>
  src.includes(title) ||
  [...src.matchAll(/title: `([^`]*)`/g)].some((m) => new RegExp(`^${m[1].replace(/[.*+?^()|[\]\\]/g, '\\$&').replace(/\$\{[^}]*\}/g, '.+?')}$`).test(title));

// Symbols the voice would mangle or skip: math is spoken in words (tts/README.md, "Writing").
const UNSPOKEN = /[=^_*+×·≤≥≠<>∈∪∩θΘΩωαβγδεσλμπφ√∑→←⌈⌉⌊⌋{}[\]|~#&@$\\/]|\w\(/;

for (const topic of narrated) {
  const folder = topic.href.replace(/\/$/, '');
  for (const { id } of topic.chapters) {
    const key = `${folder}/${id}`;
    test(`narration ${key}: script targets exist, manifest is current, clips exist`, async () => {
      const scriptUrl = new URL(`tts/script/${key}.js`, dsa);
      assert.ok(existsSync(scriptUrl), `no script tts/script/${key}.js`);
      const src = lessonText(folder, id);
      assert.ok(src, `no lesson with id '${id}' in ${folder}/src/lessons`);
      const { default: script } = await import(scriptUrl);
      const says = [];
      script.sections.forEach((sec, s) => {
        assert.ok(sec.blocks.length, `section ${s} is empty`);
        for (const b of sec.blocks) {
          assert.ok(b.say?.trim(), `section ${s}: empty block`);
          says.push(b.say.trim());
          const bare = b.say.replace(/<(short pause|pause|long pause)>/g, '');
          assert.ok(!UNSPOKEN.test(bare), `section ${s}: unspoken symbol ${bare.match(UNSPOKEN)?.[0]} in: ${b.say.slice(0, 60)}`);
          assert.ok(b.at || b.figure || b.sel, `section ${s}: block highlights nothing: ${b.say.slice(0, 40)}`);
          for (const a of [b.at ?? []].flat()) assert.ok(src.includes(a), `section ${s}: "${a}" not found in the lesson`);
          if (b.figure) assert.ok(titled(src, b.figure), `section ${s}: no figure titled "${b.figure}"`);
          if (b.step != null) assert.ok(b.figure && Number.isInteger(b.step) && b.step >= 0, `section ${s}: step without a figure`);
        }
      });

      assert.ok(index.includes(key), `audio/index.json does not list ${key}`);
      const manifest = JSON.parse(read(`audio/${key}.json`));
      assert.equal(manifest.chapter, id);
      assert.deepEqual(manifest.blocks.map((b) => b.text), says.map(plain), 'manifest is stale: run node tts/gen.mjs');
      for (const b of manifest.blocks) {
        assert.ok(b.src, `unrecorded block: ${b.text.slice(0, 40)}`);
        assert.ok(existsSync(new URL(b.src, dsa)), `missing clip ${b.src}`);
        assert.ok(b.dur > 0, `clip ${b.src} has no duration`);
      }
    });
  }
}

test('audio/index.json lists only manifests that exist', () => {
  for (const key of index) assert.ok(existsSync(new URL(`audio/${key}.json`, dsa)), `index lists ${key}, but audio/${key}.json is missing`);
});
