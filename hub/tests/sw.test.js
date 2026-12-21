// sw.js in a fresh worker scope per test, against an in-memory Cache Storage, a network that answers, fails or hangs
// as each test says, and mocked timers: how long a page or file waits before it answers, and what it answers with.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const ROOT = 'https://site.test/';
const PAGE = `${ROOT}ldm/`;
const SCRIPT = `${ROOT}ldm/app.js`;
const STAMP_URL = `${ROOT}ldm/offline-files.txt`;
const source = await readFile(new URL('../../sw.js', import.meta.url), 'utf8');
const syncSource = await readFile(new URL('../offline-sync.js', import.meta.url), 'utf8');

/** A same-origin response, as the browser's fetch gives it (Node's are not 'basic'). */
function basic(body, headers = {}, status = 200) {
  const res = new Response(body, { status, headers });
  Object.defineProperty(res, 'type', { value: 'basic' });
  return res;
}

/** Cache Storage in memory, with match's cacheName and ignoreSearch. */
function memoryCaches() {
  const stores = new Map();
  const key = (r, ignoreSearch) => {
    const url = new URL(typeof r === 'string' ? r : r.url);
    if (ignoreSearch) url.search = '';
    return url.href;
  };
  const find = (entries, r, { ignoreSearch = false } = {}) => {
    for (const [url, hit] of entries) {
      if (key(url, ignoreSearch) === key(r, ignoreSearch)) return new Response(hit.body, { status: hit.status, headers: hit.headers });
    }
  };
  const open = (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      async match(r, options) {
        return find(entries, r, options);
      },
      async put(r, res) {
        entries.set(key(r), { body: await res.arrayBuffer(), status: res.status, headers: new Headers(res.headers) });
      },
      async addAll() {},
    };
  };
  return {
    async open(name) {
      return open(name);
    },
    async match(r, { cacheName, ...options } = {}) {
      if (cacheName) return stores.has(cacheName) ? find(stores.get(cacheName), r, options) : undefined;
      for (const entries of stores.values()) {
        const hit = find(entries, r, options);
        if (hit) return hit;
      }
    },
    async keys() {
      return [...stores.keys()];
    },
  };
}

const hang = () => new Promise(() => {});
let sw, caches, answer, asked;

/** A fresh worker; `answer(url, method)` is the network (it hangs unless a test says otherwise). */
function load() {
  const listeners = {};
  const scope = {
    URL,
    Request,
    Response,
    Headers,
    console,
    setTimeout: (...args) => globalThis.setTimeout(...args),
    clearTimeout: (id) => globalThis.clearTimeout(id),
    location: new URL(ROOT),
    navigator: { onLine: true },
    caches,
    fetch: async (r, init) => {
      const url = typeof r === 'string' ? r : r.url;
      const method = r.method ?? 'GET';
      asked.push({ url, method, init });
      return answer(url, method);
    },
    registration: { scope: ROOT },
    clients: { matchAll: async () => [] },
    addEventListener: (type, listener) => {
      listeners[type] = listener;
    },
    importScripts: () => vm.runInContext(syncSource, scope),
  };
  scope.self = scope;
  vm.createContext(scope);
  vm.runInContext(source, scope);
  return { scope, listeners, CACHE: vm.runInContext('CACHE', scope), OFFLINE: vm.runInContext('OFFLINE', scope) };
}

/** Dispatches a GET; `done` tells whether the worker has answered yet. */
function get(url, { navigate = false } = {}) {
  const request = navigate ? { url, method: 'GET', mode: 'navigate', headers: new Headers(), destination: 'document' } : new Request(url);
  const waits = [];
  let response;
  const out = { waits, done: false, value: undefined };
  sw.listeners.fetch({
    request,
    preloadResponse: undefined,
    respondWith: (p) => (response = Promise.resolve(p)),
    waitUntil: (p) => waits.push(p),
  });
  assert.ok(response, 'the worker answers the request');
  out.response = response.then((value) => {
    out.done = true;
    out.value = value;
    return value;
  });
  return out;
}

// Promise jobs and the body streams' work, none of which is on the mocked timers.
async function flush() {
  for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve));
}
async function advance(ms) {
  await flush();
  mock.timers.tick(ms);
  await flush();
}
/** Everything the worker is still doing in the background (the waits can grow while earlier ones finish). */
async function settle(waits) {
  for (let n = 0; n !== waits.length; ) {
    n = waits.length;
    await Promise.all(waits);
    await flush();
  }
}
const seed = async (name, url, body, headers = {}) => (await caches.open(name)).put(url, new Response(body, { headers }));

beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  caches = memoryCaches();
  answer = hang;
  asked = [];
  sw = load();
});
afterEach(() => mock.timers.reset());

test('offline: a saved page answers from the cache at once, whatever the query', async () => {
  sw.scope.navigator.onLine = false;
  await seed(sw.OFFLINE, PAGE, 'saved page');
  const nav = get(`${PAGE}?step=3`, { navigate: true });
  await flush(); // no time passes
  assert.ok(nav.done, 'answered without waiting on the network');
  assert.equal(await nav.value.text(), 'saved page');
});

test('a hanging network: a cached page answers after the short timeout, and the next one at once', async () => {
  await seed(sw.CACHE, PAGE, 'cached page');
  const nav = get(PAGE, { navigate: true });
  await advance(1000);
  assert.ok(!nav.done, 'the network gets its chance first');
  await advance(300);
  assert.ok(nav.done, 'answered within 1300 ms');
  assert.equal(await nav.value.text(), 'cached page');

  const next = get(PAGE, { navigate: true });
  await flush();
  assert.ok(next.done, 'the network just hung: no second wait');
  assert.equal(await next.value.text(), 'cached page');
});

test('a hanging network with no copy: the offline page after the full timeout', async () => {
  const nav = get(PAGE, { navigate: true });
  await advance(3900);
  assert.ok(!nav.done);
  await advance(200);
  assert.ok(nav.done);
  assert.equal(nav.value.status, 503);
});

test('a failing network: a cached page answers at once, a page with no copy gets the offline page', async () => {
  answer = async () => {
    throw new TypeError('Failed to fetch');
  };
  await seed(sw.CACHE, PAGE, 'cached page');
  const nav = get(PAGE, { navigate: true });
  await flush();
  assert.ok(nav.done);
  assert.equal(await nav.value.text(), 'cached page');
  const other = get(`${ROOT}os/`, { navigate: true });
  await flush();
  assert.ok(other.done);
  assert.equal(other.value.status, 503);
});

test('a working network answers, and its newer copy replaces the cached one', async () => {
  await seed(sw.CACHE, PAGE, 'old page', { ETag: '"1"' });
  answer = async (url) => (url === PAGE ? basic('new page', { ETag: '"2"' }) : hang());
  const nav = get(PAGE, { navigate: true });
  await flush();
  assert.ok(nav.done);
  assert.equal(await nav.value.text(), 'new page');
  await settle(nav.waits);
  assert.equal(await (await caches.match(PAGE, { cacheName: sw.CACHE })).text(), 'new page');
});

test('a slow network still updates the copy after the cache has answered', async () => {
  await seed(sw.CACHE, PAGE, 'old page', { ETag: '"1"' });
  let arrive;
  answer = (url) => (url === PAGE ? new Promise((resolve) => (arrive = () => resolve(basic('new page', { ETag: '"2"' })))) : hang());
  const nav = get(PAGE, { navigate: true });
  await advance(1300);
  assert.equal(await nav.value.text(), 'old page');
  arrive();
  await settle(nav.waits);
  assert.equal(await (await caches.match(PAGE, { cacheName: sw.CACHE })).text(), 'new page');
});

test('a cached script whose folder stamp hangs answers within the stamp timeout', async () => {
  await seed(sw.CACHE, SCRIPT, 'cached script', { 'Learn-Stamp': '"s1"' });
  const script = get(SCRIPT);
  await advance(800);
  assert.ok(script.done, 'answered within 800 ms');
  assert.equal(await script.value.text(), 'cached script');
  assert.ok(!asked.some((a) => a.url === SCRIPT), 'the script itself is not asked for');
});

test('an unchanged folder stamp answers from the cache without asking for the file', async () => {
  await seed(sw.CACHE, SCRIPT, 'cached script', { 'Learn-Stamp': '"s1"' });
  answer = async (url) => (url === STAMP_URL ? basic(null, { ETag: '"s1"' }) : hang());
  const script = get(SCRIPT);
  await flush();
  assert.ok(script.done);
  assert.equal(await script.value.text(), 'cached script');
  assert.ok(!asked.some((a) => a.url === SCRIPT));
});

test('a changed folder stamp fetches the file from the server and stores it with the new stamp', async () => {
  await seed(sw.CACHE, SCRIPT, 'old script', { 'Learn-Stamp': '"s1"' });
  answer = async (url) => (url === STAMP_URL ? basic(null, { ETag: '"s2"' }) : url === SCRIPT ? basic('new script') : hang());
  const script = get(SCRIPT);
  await flush();
  assert.ok(script.done);
  assert.equal(await script.value.text(), 'new script');
  assert.equal(asked.find((a) => a.url === SCRIPT).init?.cache, 'no-cache', 'not from the HTTP cache');
  await settle(script.waits);
  const stored = await caches.match(SCRIPT, { cacheName: sw.CACHE });
  assert.equal(stored.headers.get('Learn-Stamp'), '"s2"');
  assert.equal(await stored.text(), 'new script');
});

test('a slow stamp that then shows a change replaces the copy in the background', async () => {
  await seed(sw.CACHE, SCRIPT, 'old script', { 'Learn-Stamp': '"s1"' });
  let stampArrives;
  answer = (url) =>
    url === STAMP_URL
      ? new Promise((resolve) => (stampArrives = () => resolve(basic(null, { ETag: '"s2"' }))))
      : url === SCRIPT
        ? Promise.resolve(basic('new script'))
        : hang();
  const script = get(SCRIPT);
  await advance(800);
  assert.equal(await script.value.text(), 'old script');
  stampArrives();
  await settle(script.waits);
  const stored = await caches.match(SCRIPT, { cacheName: sw.CACHE });
  assert.equal(stored.headers.get('Learn-Stamp'), '"s2"');
  assert.equal(await stored.text(), 'new script');
});
