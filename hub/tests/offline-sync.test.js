// hub/offline-sync.js against an in-memory Cache Storage and server: what an update downloads, deletes and reports.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const ROOT = 'https://site.test/';
const DIR = `${ROOT}ldm/`;
const LIST = 'offline-files.txt';

/** Cache Storage in memory; a stored response keeps its body, so it can be matched any number of times. */
function memoryCaches() {
  const stores = new Map();
  const open = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    const key = (r) => (typeof r === 'string' ? r : r.url);
    return {
      async match(r) {
        const hit = entries.get(key(r));
        return hit && new Response(hit.body, { status: hit.status, headers: hit.headers });
      },
      async put(r, res) {
        entries.set(key(r), { body: await res.arrayBuffer(), status: res.status, headers: new Headers(res.headers) });
      },
      async delete(r) {
        return entries.delete(key(r));
      },
      async keys() {
        return [...entries.keys()].map((url) => ({ url }));
      },
    };
  };
  return {
    async has(name) {
      return stores.has(name);
    },
    async open(name) {
      return open(name);
    },
    async delete(name) {
      return stores.delete(name);
    },
  };
}

// The server: path -> body; a list is built from `files` ({ path: [bytes, version] }).
let files, asked;
const listText = () => Object.entries(files).map(([path, [bytes, version]]) => `${bytes} ${version} ${path}\n`).join('');
globalThis.self = globalThis;
globalThis.fetch = async (url, { signal } = {}) => {
  if (signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError');
  const path = String(url).slice(DIR.length) || 'index.html';
  asked.push(path);
  if (path === LIST) return new Response(listText());
  return files[path] ? new Response(`${path}@${files[path][1]}`) : new Response('not found', { status: 404 });
};
await import('../offline-sync.js');
const { sync, pending, changes, saved, OFFLINE } = self.LearnOffline;

beforeEach(() => {
  globalThis.caches = memoryCaches();
  files = { 'index.html': [100, 'a1'], 'app.js': [2000, 'b1'], 'audio/0123456789ab.mp3': [50000, 'c1'] };
  asked = [];
});

test('changes: new and changed files are wanted, removed ones are gone, a folder page is keyed by the folder', () => {
  const before = '100 a1 index.html\n2000 b1 app.js\n30 d1 old.js\n';
  const now = '100 a1 index.html\n2100 b2 app.js\n7 e1 new.css\n';
  const { wanted, gone, bytes } = changes(before, now, DIR);
  assert.deepEqual(wanted, [{ url: `${DIR}app.js`, bytes: 2100, version: 'b2' }, { url: `${DIR}new.css`, bytes: 7, version: 'e1' }]);
  assert.deepEqual(gone, [`${DIR}old.js`]);
  assert.equal(bytes, 2207);
  assert.deepEqual(changes(null, '100 a1 index.html\n', DIR).wanted.map((f) => f.url), [DIR]);
});

test('a saved folder is up to date until a file changes; then only that file is pending', async () => {
  assert.equal(await pending(DIR, listText()), null, 'not saved yet');
  await sync([DIR]);
  assert.deepEqual(await pending(DIR, listText()), { files: 0, bytes: 0 });
  files['app.js'] = [2100, 'b2'];
  delete files['index.html'];
  assert.deepEqual(await pending(DIR, listText()), { files: 2, bytes: 2100 }, 'one to download, one to delete');
});

test('an update downloads only the changed files and deletes the removed ones', async () => {
  await sync([DIR]);
  files['app.js'] = [2100, 'b2'];
  delete files['index.html'];
  files['new.css'] = [7, 'e1'];
  asked = [];
  const result = await sync([DIR]);
  assert.deepEqual(asked.sort(), ['app.js', 'new.css', LIST]);
  assert.deepEqual(result, { fetched: 2, deleted: 1 });
  const cache = await caches.open(OFFLINE);
  assert.equal(await (await cache.match(`${DIR}app.js`)).text(), 'app.js@b2');
  assert.equal(await cache.match(DIR), undefined);
  assert.equal((await saved(ROOT)).get(DIR).bytes, 2100 + 50000 + 7);
});

test('a sync stopped halfway does not download again what it already got', async () => {
  await sync([DIR]);
  files['app.js'] = [2100, 'b2'];
  files['index.html'] = [110, 'a2'];
  const controller = new AbortController();
  // stop after the first file: the saved list stays the old one
  await assert.rejects(sync([DIR], { parallel: 1, signal: controller.signal, onProgress: () => controller.abort() }));
  assert.deepEqual(await pending(DIR, listText()), { files: 2, bytes: 2210 });
  asked = [];
  await sync([DIR]);
  assert.equal(asked.filter((p) => p !== LIST).length, 1);
  assert.deepEqual(await pending(DIR, listText()), { files: 0, bytes: 0 });
});
