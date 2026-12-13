import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// index.html preloads the contents page's module graph so it arrives in one round of requests. The graph is every
// module src/main.js reaches through static imports; dynamic import() (chapters, the narrator) is left out.
const ROOT = new URL('../', import.meta.url);
function graph(path, seen = new Set()) {
  for (const [, spec] of readFileSync(new URL(path, ROOT), 'utf8').matchAll(/^(?:import|export)\s[^'"]*?from\s*'(\.[^']+)'/gm)) {
    const dep = new URL(spec, new URL(path, ROOT)).href.slice(ROOT.href.length);
    if (!seen.has(dep)) graph(dep, seen.add(dep));
  }
  return seen;
}

test('index.html preloads exactly the modules the contents page imports', () => {
  const html = readFileSync(new URL('index.html', ROOT), 'utf8');
  const preloaded = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(preloaded.toSorted(), [...graph('src/main.js')].toSorted());
});

test('the contents page does not load any chapter or the narrator', () => {
  const home = graph('src/main.js');
  const chapters = [...readFileSync(new URL('src/lessons/index.js', ROOT), 'utf8').matchAll(/import\('\.\/([\w-]+\.js)'\)/g)].map((m) => `src/lessons/${m[1]}`);
  assert.ok(chapters.length > 0);
  for (const f of [...chapters, 'src/ui/narrator.js', 'src/ui/quiz.js']) assert.ok(!home.has(f), f);
});
