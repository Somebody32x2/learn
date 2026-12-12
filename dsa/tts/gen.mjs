/**
 * Narration audio for DSA's chapters (Kokoro-82M, local, offline). See tts/README.md.
 *
 *   node tts/gen.mjs                    generate every missing clip, then write audio/<topic>/<chapter>.json
 *   node tts/gen.mjs --dry              list what would be generated, synthesize nothing
 *   node tts/gen.mjs --jobs 2           Kokoro worker processes in parallel (default 2); KOKORO_THREADS=n sets threads per worker
 *   node tts/gen.mjs --max 10           stop after 10 clips
 *   node tts/gen.mjs heaps trees/bst    only these topics / chapters
 *   node tts/gen.mjs --partial          also publish chapters that still have missing clips (browser voice fills in)
 *
 * Scripts: tts/script/<topic folder>/<chapter id>.js. One clip per block, named by a hash of { model, voice,
 * speed, normalized pieces }, so an existing audio/<hash>.mp3 is never made again and editing one block
 * re-generates only that block. Clip names listed in tts/rerecord.json ([{ "clip": "<hash>" }]) are made again.
 * --jobs long-lived Python workers (tts/kokoro_say.py) share the clips, each loading the model once (~740 MB RSS
 * each); only this parent process writes manifests and audio/index.json. Needs ffmpeg/ffprobe.
 */
import { createHash } from 'node:crypto';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { promisify } from 'node:util';
import { createInterface } from 'node:readline';
import { existsSync, mkdirSync, openSync, closeSync, readFileSync, renameSync, unlinkSync, writeFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { plain, speak, UNNARRATED } from './normalize.mjs';
import { topics, extras } from '../shared/topics.js';

const TTS = dirname(fileURLToPath(import.meta.url));
const ROOT = join(TTS, '..');
const AUDIO = join(ROOT, 'audio');
const RAW = join(TTS, '.raw');
const SCRIPTS = join(TTS, 'script');
const PYTHON = join(TTS, '.venv', 'bin', 'python');
const MODEL = process.env.KOKORO_MODEL ?? join(TTS, 'models', 'kokoro-v1.0.int8.onnx');
const SPEED = 1.0;
const ENCODING = { rate: 24000, bitrate: '48k' }; // physics2's rate: speech stays clear, the offline copy stays small
/** Two voices alternating by section when a section names none. */
const DEFAULT_VOICES = ['af_heart', 'am_michael'];

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const partial = args.includes('--partial');
const maxClips = args.includes('--max') ? Number(args[args.indexOf('--max') + 1]) : Infinity;
const jobs = Math.max(1, args.includes('--jobs') ? Number(args[args.indexOf('--jobs') + 1]) : 2);
/** onnxruntime threads per worker: KOKORO_THREADS, else the cores split evenly between workers. */
const threads = Number(process.env.KOKORO_THREADS) || Math.max(2, Math.floor(cpus().length / jobs));
const only = args.filter((a, i) => !a.startsWith('--') && !['--max', '--jobs'].includes(args[i - 1]));

const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const rerecordFile = join(TTS, 'rerecord.json');
const rerecord = existsSync(rerecordFile) ? JSON.parse(readFileSync(rerecordFile, 'utf8')).map((r) => r.clip) : [];
/** Reading order of every chapter, "<topic folder>/<chapter id>", from shared/topics.js (unknown keys last). */
const order = [...topics, extras].filter((t) => !UNNARRATED.includes(t.href)).flatMap((t) => t.chapters.map((c) => `${t.href.replace(/\/$/, '')}/${c.id}`));
const rank = (key) => order.indexOf(key) + 1 || 1e9;

async function loadChapters() {
  const keys = readdirSync(SCRIPTS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => readdirSync(join(SCRIPTS, d.name)).filter((f) => f.endsWith('.js')).map((f) => `${d.name}/${f.slice(0, -3)}`))
    .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const out = [];
  for (const id of keys) {
    const name = id.split('/')[1];
    if (only.length ? !only.some((o) => o === id || o === id.split('/')[0]) : name.startsWith('_')) continue; // _sample etc. only when named
    const { default: script } = await import(pathToFileURL(join(SCRIPTS, `${id}.js`)).href);
    const blocks = [];
    script.sections.forEach((sec, s) => {
      const voice = sec.voice ?? DEFAULT_VOICES[s % 2];
      for (const b of sec.blocks) {
        const pieces = speak(b.say.trim());
        const name = sha(JSON.stringify({ model: basename(MODEL), voice, speed: SPEED, pieces, ENCODING }));
        blocks.push({ id, section: s, voice, at: [b.at ?? []].flat(), sel: b.sel ?? null, figure: b.figure ?? null, step: b.step ?? null, say: b.say.trim(), pieces, name });
      }
    });
    out.push({ id, blocks });
  }
  return out;
}

/** One long-lived Kokoro worker process: send a job, await its one-line reply. */
function startWorker() {
  const py = spawn(PYTHON, [join(TTS, 'kokoro_say.py')], { stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, KOKORO_MODEL: MODEL, KOKORO_THREADS: String(threads) } });
  const lines = createInterface({ input: py.stdout });
  const waiting = []; // [resolve, reject] per pending reply
  lines.on('line', (l) => waiting.shift()?.[0](JSON.parse(l)));
  py.on('exit', (c) => waiting.splice(0).forEach(([, rej]) => rej(new Error(`kokoro worker exited (${c})`))));
  const next = () => new Promise((res, rej) => waiting.push([res, rej]));
  const ready = next();
  return {
    ready,
    say: async (job) => {
      const reply = next();
      py.stdin.write(`${JSON.stringify(job)}\n`);
      const r = await reply;
      if (!r.ok) throw new Error(r.error);
      return r;
    },
    stop: () => py.stdin.end(),
  };
}

const execFileP = promisify(execFile);
async function toMp3(wav, mp3) {
  const tmp = `${mp3}.tmp.mp3`;
  await execFileP('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-ar', String(ENCODING.rate), '-b:a', ENCODING.bitrate, tmp]);
  renameSync(tmp, mp3);
}

const duration = (mp3) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3]).toString().trim());

async function main() {
  mkdirSync(AUDIO, { recursive: true });
  mkdirSync(RAW, { recursive: true });
  const chapters = await loadChapters();
  const lock = join(TTS, '.lock');
  let fd;
  if (!dry) {
    try {
      fd = openSync(lock, 'wx');
    } catch {
      throw new Error(`another run holds ${lock} (delete it if no run is active)`);
    }
  }
  let workers = [];
  let failed = null;
  try {
    const todo = new Map(); // name -> block, identical blocks made once
    for (const ch of chapters) for (const b of ch.blocks) if (!existsSync(join(AUDIO, `${b.name}.mp3`)) || rerecord.includes(b.name)) todo.set(b.name, b);
    const chars = [...todo.values()].reduce((n, b) => n + b.say.length, 0);
    console.log(`${todo.size} clip(s) to make (${chars} characters)${dry ? ', dry run' : ''}`);

    let made = 0;
    let audioSec = 0;
    const t0 = Date.now();
    if (dry) for (const b of todo.values()) console.log(`  ${b.id} #${b.section} ${b.voice}  ${b.name}: ${b.say.slice(0, 60)}...`);
    else if (todo.size) {
      const queue = [...todo.values()].slice(0, maxClips);
      if (queue.length < todo.size) console.log(`stopping at --max ${maxClips}; run again to continue`);
      workers = Array.from({ length: Math.min(jobs, queue.length) }, startWorker);
      console.log(`${workers.length} worker(s) × ${threads} thread(s)`);
      const { voices } = await workers[0].ready;
      for (const b of queue) if (!voices.includes(b.voice)) throw new Error(`${b.id}: unknown Kokoro voice ${b.voice}`);
      // Each worker pulls the next block until the queue is empty or one fails (the others finish their current clip).
      const run = async (worker) => {
        await worker.ready;
        for (let b; !failed && (b = queue.shift()); ) {
          const wav = join(RAW, `${b.name}.wav`);
          const t = Date.now();
          try {
            const r = await worker.say({ out: wav, voice: b.voice, speed: SPEED, lang: b.voice.startsWith('b') ? 'en-gb' : 'en-us', pieces: b.pieces });
            await toMp3(wav, join(AUDIO, `${b.name}.mp3`));
            unlinkSync(wav);
            made++;
            audioSec += r.dur;
            console.log(`made   ${b.id} #${b.section} ${b.voice}  ${b.name}  ${r.dur.toFixed(1)}s audio in ${((Date.now() - t) / 1000).toFixed(1)}s  (${made}/${made + queue.length})`);
          } catch (e) {
            failed ??= new Error(`${b.id} ${b.name}: ${e.message}`);
          }
        }
      };
      await Promise.all(workers.map(run));
      if (failed) console.error(`stopped early: ${failed.message}`);
      const wall = (Date.now() - t0) / 1000;
      if (made) console.log(`${audioSec.toFixed(1)}s of audio in ${wall.toFixed(1)}s (${(audioSec / wall).toFixed(2)}x realtime, incl. model load)`);
    }

    // One manifest per chapter, physics2 schema; src relative to dsa/. One clip per block: start 0, end = dur.
    let missingTotal = 0;
    for (const ch of chapters) {
      const blocks = ch.blocks.map((b) => {
        const mp3 = join(AUDIO, `${b.name}.mp3`);
        const d = existsSync(mp3) ? Math.round(duration(mp3) * 100) / 100 : null;
        return {
          section: b.section, voice: b.voice, at: b.at, sel: b.sel, figure: b.figure, step: b.step, text: plain(b.say),
          src: d != null ? `audio/${b.name}.mp3` : null,
          start: d != null ? 0 : null,
          end: d,
          dur: d != null ? Math.round(d * 10) / 10 : null,
        };
      });
      const missing = blocks.filter((b) => !b.src).length;
      missingTotal += missing;
      if (!dry && (!missing || partial)) {
        mkdirSync(join(AUDIO, dirname(ch.id)), { recursive: true });
        writeFileSync(join(AUDIO, `${ch.id}.json`), `${JSON.stringify({ chapter: ch.id.split('/')[1], blocks }, null, 1)}\n`);
      }
      console.log(`${ch.id}: ${blocks.length} blocks, ${missing ? `${missing} missing` : 'all recorded'}, ${(blocks.reduce((s, b) => s + (b.dur ?? 0), 0) / 60).toFixed(1)} min`);
    }
    // Chapters in shared/topics.js with no script at all.
    const scripted = new Set(chapters.map((c) => c.id));
    const unscripted = only.length ? [] : order.filter((k) => !scripted.has(k));
    for (const k of unscripted) console.log(`${k}: no script`);
    console.log(missingTotal || unscripted.length ? `missing: ${missingTotal} clip(s), ${unscripted.length} chapter(s) without a script` : 'nothing missing');
    // audio/index.json: keys with a published manifest (all runs, not just this one), so the narrator fetches only those.
    if (!dry) {
      const published = readdirSync(AUDIO, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .flatMap((d) => readdirSync(join(AUDIO, d.name)).filter((f) => f.endsWith('.json')).map((f) => `${d.name}/${f.slice(0, -5)}`));
      writeFileSync(join(AUDIO, 'index.json'), `${JSON.stringify(published.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)), null, 1)}\n`);
    }
    if (failed) throw failed; // after the manifests, so finished chapters are still published
  } finally {
    for (const w of workers) w.stop();
    if (fd !== undefined) {
      closeSync(fd);
      unlinkSync(lock);
    }
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
