/**
 * Writes `offline-files.txt` at the site root and in each top-level folder: one line per file the site serves
 * from there, `<bytes> <version> <path>`, the path relative to that folder (the root's lists its own files only)
 * and the version a hash of the file's content. The hub's "Save offline" reads them to download a class with
 * everything it needs, and later only what changed (hub/offline-sync.js). The private tutor generates the same
 * lists itself.
 *
 * Run by `npm start` and by the Docker build, so the lists always match what is served; they are not committed.
 *
 *   node offline-files.mjs [site root, default .]
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT = 'offline-files.txt';
// Never served (see .dockerignore and the Dockerfile), or not needed to use a page.
const SKIP = new Set(['node_modules', 'tests', 'tts', 'package.json', 'package-lock.json', 'LICENSE', 'Dockerfile', 'nginx.conf', 'offline-files.mjs', OUT]);
const skipped = (name) => name.startsWith('.') || SKIP.has(name) || name.endsWith('.md');

/** `<bytes> <version> <path>` lines for the files below `dir` (recursively unless `flat`). */
async function list(dir, flat, prefix = '') {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (skipped(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isFile()) {
      const body = await readFile(path);
      files.push(`${body.length} ${createHash('sha1').update(body).digest('hex').slice(0, 12)} ${prefix}${entry.name}`);
    } else if (entry.isDirectory() && !flat) files.push(...(await list(path, false, `${prefix}${entry.name}/`)));
  }
  return files;
}

async function write(dir, flat) {
  const path = (line) => line.slice(line.indexOf(' ', line.indexOf(' ') + 1) + 1);
  const lines = (await list(dir, flat)).sort((a, b) => (path(a) < path(b) ? -1 : 1));
  await writeFile(join(dir, OUT), lines.map((line) => `${line}\n`).join(''));
}

const root = process.argv[2] ?? '.';
const dirs = (await readdir(root, { withFileTypes: true })).filter((e) => e.isDirectory() && !skipped(e.name));
await Promise.all([write(root, true), ...dirs.map((e) => write(join(root, e.name), false))]);
console.log(`offline-files.txt: the root and ${dirs.length} folders`);
