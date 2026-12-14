#!/usr/bin/env node
/**
 * Narration audio for the lectern subjects. See lectern/tts/README.md; voices and courses are in voices.mjs.
 *
 *   node lectern/tts/gen.mjs                 every ready course: missing Fish clips, then index.json (and prune)
 *   node lectern/tts/gen.mjs matrix os       only these courses
 *   node lectern/tts/gen.mjs --gemini 9      also up to 9 Gemini requests for courses with an `upgrade` voice
 *   node lectern/tts/gen.mjs --dry           per lecture: its voice, what is missing; records and writes nothing
 *   node lectern/tts/gen.mjs --max 100       at most 100 Fish clips this run
 *   node lectern/tts/gen.mjs --all           also lectures not marked ready (voices.mjs `ready`)
 *   node lectern/tts/gen.mjs --redo eigen    delete the clips (every voice) whose say matches /eigen/i, then record
 *   node lectern/tts/gen.mjs --recut         cut every saved Gemini recording again (after a change to cues.mjs),
 *                                            and the clips cut from a `reuse` folder's recordings
 *   node lectern/tts/gen.mjs --rename-voice gemini-charon=gemini-charon-2
 *                                            give a voice's clips the names of another slug (after a --recut that
 *                                            changed published clips: clips are served immutable, so a re-cut clip
 *                                            needs a new name or browsers keep the old one)
 *   node lectern/tts/gen.mjs --reuse-report  per lecture of the courses with `reuse`, ready or not: how many lines
 *                                            each Gemini voice could cut from the old recordings; writes nothing
 *
 * Every `say` of a scene step and of an interlude beat is one clip `<course>/audio/<clipKey(voice, say)>.mp3`
 * (lectern/src/core/hash.js; the browser computes the same name). Existing clips are never made again.
 *
 * Fish Audio (S3 Pro): one request per clip. Gemini (free tier, 10 requests a day): a run of consecutive missing
 * lines of one lecture per request (up to GROUP_CHARS), cut into one clip per line by aligning the script with the
 * words Vosk hears (align.py, cues.mjs). The raw audio of every request is kept in .work/ first, so nothing is ever
 * paid for twice. A recording that can't be cut (or reads a tag aloud) is set aside as <hash>.failed.wav, and the
 * next run records its lines again as two halves, each a request of its own. A course with `reuse` (voices.mjs)
 * first cuts each missing line out of the hub folder's old Gemini recordings when one of them, in the lecture's
 * Gemini voice, says the line's words in a row (reuse.mjs; the hub is LEARN_HUB, default ~/Coding/learn).
 *
 * After each lecture, `<course>/audio/index.json` is rewritten: { lectures: { <id>: voice }, clips: { key: seconds } }
 * with each lecture's voice from pickVoice (voices.mjs) and the clips of those voices. Then clips nobody needs
 * any more are deleted: those of replaced voices and of edited lines (a lecture's upgrade clips in progress stay).
 *
 * Needs ffmpeg, ffprobe; Fish: ~/.config/fish-audio.key; Gemini: ~/.config/gemini.key and Vosk (TTS_PY, a python
 * with vosk, and VOSK_MODEL; default lectern/tts/.venv and lectern/tts/models, README.md).
 */
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { clipKey } from '../src/core/hash.js';
import { spoken } from './speech.mjs';
import { cues, spokenTags } from './cues.mjs';
import { COURSES, ENCODING, FISH_MODEL, GEMINI_MODEL, GEMINI_STYLE, VOICES, pickVoice, upgradeOf, upgradesOf } from './voices.mjs';
import { cutTexts, matchLine, reusableCounts, sectionsOf, words } from './reuse.mjs';
import { DICTIONARY } from './pronounce.mjs';

const TTS = dirname(fileURLToPath(import.meta.url));
const ROOT = join(TTS, '..', '..');
const WORK = join(TTS, '.work');
const FISH_JOBS = 4; // Fish allows 5 concurrent requests on pay-as-you-go
const GROUP_CHARS = 1500; // Gemini: about 1.5 minutes of speech per request
const GROUP_LINES = 12;
const ALIGN_PY = process.env.TTS_PY ?? join(TTS, '.venv', 'bin', 'python');
const ALIGN_MODEL = process.env.VOSK_MODEL ?? join(TTS, 'models', 'vosk-model-small-en-us-0.15');
const HUB = process.env.LEARN_HUB ?? join(homedir(), 'Coding', 'learn');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? Number(args[args.indexOf(name) + 1]) : fallback);
const dry = args.includes('--dry');
const all = args.includes('--all');
const maxFish = opt('--max', Infinity);
let geminiLeft = opt('--gemini', 0);
const redoArg = args.includes('--redo') ? args[args.indexOf('--redo') + 1] : null;
const redo = redoArg ? new RegExp(redoArg, 'i') : null;
const recut = args.includes('--recut');
const reuseReport = args.includes('--reuse-report');
const renameArg = args.includes('--rename-voice') ? args[args.indexOf('--rename-voice') + 1] : null;
const only = args.filter((a, i) => !a.startsWith('--') && !['--max', '--gemini', '--redo', '--rename-voice'].includes(args[i - 1]));

const run = promisify(execFile);
const round = (s) => Math.round(s * 100) / 100;
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const key = (name) => readFileSync(join(homedir(), '.config', name), 'utf8').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const save = (path, data) => {
  writeFileSync(`${path}.tmp`, data);
  renameSync(`${path}.tmp`, path);
};

async function duration(file) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return round(Number(stdout.trim()));
}

/** Encodes (a slice of) a recording as a site clip. */
async function toMp3(input, mp3, from, to) {
  const cut = from == null ? [] : ['-ss', String(from), '-to', String(to)];
  await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', input, ...cut, '-ac', '1', '-ar', String(ENCODING.rate), '-b:a', ENCODING.bitrate, `${mp3}.tmp.mp3`]);
  renameSync(`${mp3}.tmp.mp3`, mp3);
}

// ---------- courses and index.json ----------

/** Every narration line of a lecture, in order, deduplicated: [{ say, where }]. */
function linesOf(lecture) {
  const out = [];
  const seen = new Set();
  const add = (say, where) => {
    if (typeof say !== 'string' || !say.trim() || seen.has(say)) return;
    seen.add(say);
    out.push({ say, where });
  };
  for (const beat of lecture.beats ?? []) {
    add(beat.say, beat.id);
    (beat.steps ?? []).forEach((step, i) => add(step.say, `${beat.id}#${i + 1}`));
  }
  return out;
}

async function loadCourse(slug) {
  const { default: course } = await import(pathToFileURL(join(ROOT, slug, 'course.js')).href);
  const audio = join(ROOT, slug, 'audio');
  const index = readIndex(audio);
  const lectures = [];
  let failed = false;
  const entries = (course.units ?? []).flatMap((u) => u.lectures ?? []);
  for (const entry of entries) {
    try {
      const { default: lecture } = await entry.load();
      lectures.push({ id: entry.id, lines: linesOf(lecture), previous: index.lectures[entry.id] ?? index.voice });
    } catch (e) {
      failed = true;
      console.error(`${slug}/${entry.id}: could not load (${e.message}); skipped, and nothing is pruned`);
    }
  }
  const cfg = COURSES[slug];
  for (const v of [cfg.voice, ...upgradesOf(cfg)].filter(Boolean)) if (!VOICES[v]) throw new Error(`${slug}: unknown voice ${v}`);
  return { slug, cfg, audio, lectures, failed, index, ids: entries.map((e) => e.id), durations: index.clips };
}

/** index.json as { lectures, voice, clips }; `voice` is the course-wide voice of the format before per-lecture voices. */
function readIndex(audio) {
  try {
    const idx = JSON.parse(readFileSync(join(audio, 'index.json'), 'utf8'));
    return { lectures: idx.lectures ?? {}, voice: idx.voice ?? null, clips: { ...idx.clips } };
  } catch {
    return { lectures: {}, voice: null, clips: {} };
  }
}

const mp3Of = (c, voice, say) => join(c.audio, `${clipKey(voice, say)}.mp3`);
const recorded = (c, voice, l) => l.lines.filter((x) => existsSync(mp3Of(c, voice, x.say))).length;
const chosen = (c, l) => pickVoice([upgradeOf(c.cfg, l.id), c.cfg.voice, l.previous], (v) => recorded(c, v, l), l.lines.length);

/** Rewrites index.json from the clips on disk, then deletes the clips no lecture needs. */
async function writeIndex(c) {
  const lectures = {};
  const clips = {};
  const keep = new Set();
  for (const l of c.lectures) {
    const voice = chosen(c, l);
    const upgrade = upgradeOf(c.cfg, l.id);
    if (!voice) continue;
    lectures[l.id] = voice;
    l.previous = voice;
    for (const { say } of l.lines) {
      const k = clipKey(voice, say);
      if (existsSync(join(c.audio, `${k}.mp3`))) clips[k] = c.durations[k] ??= await duration(join(c.audio, `${k}.mp3`));
      // keep the lecture's voice and the recordings that may replace it
      for (const v of [voice, upgrade, voice === upgrade ? null : c.cfg.voice]) if (v) keep.add(clipKey(v, say));
    }
  }
  // A lecture that failed to load this run keeps its earlier entry and clips (they are still valid, just unread).
  if (c.failed) {
    const loaded = new Set(c.lectures.map((l) => l.id));
    for (const id of c.ids) if (!loaded.has(id) && (c.index.lectures[id] ?? c.index.voice)) lectures[id] = c.index.lectures[id] ?? c.index.voice;
    for (const [k, s] of Object.entries(c.index.clips)) if (!(k in clips) && existsSync(join(c.audio, `${k}.mp3`))) clips[k] = s;
  }
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  if (!dry) save(join(c.audio, 'index.json'), `${JSON.stringify({ lectures: sorted(lectures), clips: sorted(clips) }, null, 1)}\n`);
  if (dry || c.failed) return;
  let pruned = 0;
  for (const f of readdirSync(c.audio)) {
    if (!f.endsWith('.mp3') || keep.has(f.slice(0, -4))) continue;
    unlinkSync(join(c.audio, f));
    pruned++;
  }
  if (pruned) console.log(`${c.slug}: deleted ${pruned} clip(s) no lecture uses`);
}

// ---------- Fish Audio ----------

async function fish(voice, say, mp3) {
  const body = {
    text: spoken(say, { pauses: 'fish' }),
    reference_id: VOICES[voice].id,
    format: 'wav',
    sample_rate: ENCODING.rate,
    latency: 'normal',
    ...(DICTIONARY.length ? { pronunciation_dictionary: [{ items: DICTIONARY }] } : {}),
  };
  const wav = join(WORK, `${sha(JSON.stringify({ FISH_MODEL, body }))}.wav`);
  if (!existsSync(wav)) {
    for (let attempt = 1; ; attempt++) {
      let res;
      let audio = null;
      try {
        res = await fetch('https://api.fish.audio/v1/tts', {
          method: 'POST',
          headers: { Authorization: `Bearer ${key('fish-audio.key')}`, 'Content-Type': 'application/json', model: FISH_MODEL },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(120_000),
        });
        if (res.ok) audio = Buffer.from(await res.arrayBuffer());
      } catch (e) {
        // the connection dropped or hung ("terminated"): no complete audio came back, so nothing to keep; retry
        if (attempt < 6) {
          await sleep(2000 * 2 ** attempt);
          continue;
        }
        throw e;
      }
      if (audio) {
        save(wav, audio);
        break;
      }
      const text = await res.text();
      // 429: over the concurrency limit (no Retry-After); 5xx: retry. Neither made audio, so nothing is paid twice.
      if ((res.status === 429 || res.status >= 500) && attempt < 6) {
        await sleep(2000 * 2 ** attempt);
        continue;
      }
      throw new Error(`Fish ${res.status}: ${text.slice(0, 300)}`);
    }
  }
  await toMp3(wav, mp3);
  unlinkSync(wav);
}

// ---------- Gemini ----------

const geminiBody = (voice, lines) => ({
  model: GEMINI_MODEL,
  input: [{ type: 'user_input', content: lines.map((x) => ({ type: 'text', text: spoken(x.say), annotations: [{ type: 'speech_metadata', style: GEMINI_STYLE }] })) }],
  response_format: { type: 'audio' },
  generation_config: { speech_config: [{ voice: VOICES[voice].voice }] },
});

async function callGemini(body) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: { 'x-goog-api-key': key('gemini.key'), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const json = await res.json();
      const audio = json.steps?.filter((s) => s.type === 'model_output').flatMap((s) => s.content ?? []).filter((c) => c.type === 'audio').at(-1);
      if (!audio?.data) throw new Error(`Gemini: no audio in response: ${JSON.stringify(json).slice(0, 300)}`);
      return Buffer.from(audio.data, 'base64');
    }
    const text = await res.text();
    const perMinute = res.status === 429 && !/per ?day|PerDay|daily/i.test(text);
    if (perMinute && attempt < 4) {
      await sleep((Number(text.match(/"retryDelay":\s*"(\d+)/)?.[1] ?? 60) + 2) * 1000);
      continue;
    }
    throw new Error(`Gemini ${res.status}: ${text.slice(0, 400)}`);
  }
}

/** The saved recording of a request for `lines`, without extension. */
const geminiBase = (voice, lines) => join(WORK, 'gemini', sha(JSON.stringify(geminiBody(voice, lines))));

/**
 * One Gemini request for `lines` (consecutive, all missing), cut into their clips. True when cut, false when it
 * could not be (the recording is set aside), null when it needs a request and none is left today (a saved
 * recording needs none). Lines whose recording was set aside before are recorded as two halves instead.
 */
async function gemini(c, voice, lines) {
  const base = geminiBase(voice, lines);
  if (lines.length > 1 && existsSync(`${base}.failed.wav`) && !existsSync(`${base}.wav`)) {
    const half = Math.ceil(lines.length / 2);
    const a = await gemini(c, voice, lines.slice(0, half));
    if (a === null) return null;
    const b = await gemini(c, voice, lines.slice(half));
    return b === null ? null : a && b;
  }
  const wav = `${base}.wav`;
  if (!existsSync(wav)) {
    if (geminiLeft <= 0) return null;
    geminiLeft--;
    save(wav, await callGemini(geminiBody(voice, lines)));
  }
  if (await cut(c, voice, lines, base)) return true;
  renameSync(wav, `${base}.failed.wav`);
  renameSync(`${base}.words.json`, `${base}.failed.words.json`);
  console.warn(`  set aside as ${base}.failed.wav: the next run records these ${lines.length} line(s) again${lines.length > 1 ? ', in two halves' : ''}`);
  return false;
}

/** Cuts the saved recording `base` of `lines` into their clips (overwriting them). False when it can't. */
async function cut(c, voice, lines, base) {
  const wav = `${base}.wav`;
  if (!existsSync(`${base}.words.json`)) {
    const { stdout } = await run(ALIGN_PY, ['-I', join(TTS, 'align.py'), wav, ALIGN_MODEL], { maxBuffer: 1 << 26 });
    save(`${base}.words.json`, stdout);
  }
  const texts = lines.map((x) => spoken(x.say));
  const heard = JSON.parse(readFileSync(`${base}.words.json`, 'utf8'));
  // Gemini is sent no tags (spoken() turns pause tags into sentence breaks), but it has read markup aloud before
  // ("short pause"): a recording with a tag word the text doesn't have makes no clips.
  const said = spokenTags(heard, texts.join(' '));
  if (said.length) {
    console.warn(`  ${wav} says ${said.map((w) => `"${w.w}" at ${w.s}s`).join(', ')}, which the text doesn't: no clips made`);
    return false;
  }
  const t = cues(await duration(wav), texts, heard);
  if (!t) {
    console.warn(`  could not find where each line starts in ${wav}: no clips made`);
    return false;
  }
  for (const [k, x] of lines.entries()) {
    await toMp3(wav, mp3Of(c, voice, x.say), t[k][0], t[k][1]);
    delete c.durations[clipKey(voice, x.say)];
  }
  return true;
}

/** Every saved recording of a run of a lecture's lines: [{ lines, base }]. */
function saved(voice, l) {
  const out = [];
  for (let a = 0; a < l.lines.length; a++) {
    for (let z = a + 1; z <= Math.min(l.lines.length, a + GROUP_LINES); z++) {
      const base = geminiBase(voice, l.lines.slice(a, z));
      if (existsSync(`${base}.wav`)) out.push({ lines: l.lines.slice(a, z), base });
    }
  }
  return out;
}

/** Runs of consecutive missing lines, each up to GROUP_CHARS / GROUP_LINES; lines in `skip` count as recorded. */
function groups(c, voice, l, skip = null) {
  const out = [];
  let cur = [];
  let chars = 0;
  const flush = () => {
    if (cur.length) out.push(cur);
    cur = [];
    chars = 0;
  };
  for (const x of l.lines) {
    if (existsSync(mp3Of(c, voice, x.say)) || skip?.has(x.say)) {
      flush();
      continue;
    }
    const n = spoken(x.say).length;
    if (cur.length && (chars + n > GROUP_CHARS || cur.length >= GROUP_LINES)) flush();
    cur.push(x);
    chars += n;
  }
  flush();
  return out;
}

// ---------- reusing another site's recordings ----------

const GEMINI_NAMES = [...new Set(Object.values(VOICES).filter((v) => v.engine === 'gemini').map((v) => v.voice))].sort();
const sources = new Map();

/**
 * The old Gemini recordings of the hub folder `folder` (voices.mjs `reuse`): { dir, raw(src), sections }
 * (reuse.mjs sectionsOf). `raw(src)`: the saved recording of a section, without extension (.wav, .words.json).
 */
function reuseSource(folder) {
  if (!sources.has(folder)) {
    const dir = join(HUB, folder);
    const raw = (src) => join(dir, 'tts', '.raw', basename(src, '.mp3'));
    let manifests = [];
    try {
      const audio = join(dir, 'audio');
      manifests = readdirSync(audio).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(audio, f), 'utf8')));
    } catch (e) {
      console.warn(`reuse: cannot read ${join(dir, 'audio')} (${e.message}); nothing is reused`);
    }
    const sections = sectionsOf(manifests, (src) => existsSync(`${raw(src)}.words.json`)).filter((s) => existsSync(`${raw(s.src)}.wav`) || existsSync(join(dir, s.src)));
    sources.set(folder, { dir, raw, sections });
  }
  return sources.get(folder);
}

/** How many of a lecture's lines each Gemini voice could cut from the course's `reuse` recordings. */
function reuseCounts(c, l) {
  const n = reusableCounts(reuseSource(c.cfg.reuse).sections, l.lines.map((x) => words(x.say)), GEMINI_NAMES);
  return { n, text: `${GEMINI_NAMES.map((v) => `${v} ${n[v]}`).join(', ')} / ${l.lines.length} lines` };
}

/** The says of a lecture's lines missing in `voice` that its course's `reuse` recordings hold. */
function reusable(c, l, voice) {
  const { sections } = reuseSource(c.cfg.reuse);
  return new Set(l.lines.filter((x) => !existsSync(mp3Of(c, voice, x.say)) && matchLine(sections, VOICES[voice].voice, words(x.say))).map((x) => x.say));
}

/**
 * Cuts the lecture's lines missing in `voice` out of the course's `reuse` recordings in the same Gemini voice:
 * at the line's words in the recording's Vosk words (cues.mjs, with the words before and after it as the lines
 * around it), or at a whole block's start/end when the recording has no words. `again`: cut the lines that have
 * a clip again instead (--recut). Returns how many clips were made.
 */
async function importReuse(c, l, voice, again = false) {
  const { dir, raw, sections } = reuseSource(c.cfg.reuse);
  const name = VOICES[voice].voice;
  let todo = 0;
  let n = 0;
  for (const x of l.lines) {
    const mp3 = mp3Of(c, voice, x.say);
    if (existsSync(mp3) !== again) continue;
    todo++;
    const line = words(x.say);
    const m = matchLine(sections, name, line);
    if (!m) continue;
    const base = raw(m.section.src);
    const audio = existsSync(`${base}.wav`) ? `${base}.wav` : join(dir, m.section.src);
    let span = [];
    if (m.block) {
      if (m.block.start != null) span = [m.block.start, m.block.end];
    } else {
      const text = spoken(x.say);
      const heard = JSON.parse(readFileSync(`${base}.words.json`, 'utf8'));
      const { texts, index } = cutTexts(m.section, m.at, line.length, text);
      span = cues(await duration(audio), texts, heard)?.[index];
      // an old recording that read markup aloud ("short pause") inside the line makes no clip
      if (!span || spokenTags(heard.filter((h) => h.s >= span[0] && h.e <= span[1]), text).length) {
        console.warn(`  ${c.slug}/${l.id} ${x.where}: found in ${m.section.src}, but it cannot be cut there`);
        continue;
      }
    }
    await toMp3(audio, mp3, ...span);
    delete c.durations[clipKey(voice, x.say)];
    n++;
  }
  if (todo) console.log(`reuse ${c.slug}/${l.id}: ${n} of ${todo} line(s) ${again ? 'cut again' : 'cut'} from ${c.cfg.reuse}'s ${name} recordings`);
  return n;
}

// ---------- main ----------

async function main() {
  const slugs = only.length ? only : Object.keys(COURSES).filter((s) => existsSync(join(ROOT, s, 'course.js')));
  for (const s of slugs) if (!COURSES[s]) throw new Error(`${s}: not in voices.mjs COURSES`);
  const courses = [];
  for (const s of slugs) courses.push(await loadCourse(s));
  // `ready`: true (the whole course) or the ids of the lectures whose QA is done
  const recordable = (c, l) => all || c.cfg.ready === true || (Array.isArray(c.cfg.ready) && c.cfg.ready.includes(l.id));

  if (reuseReport) {
    const withReuse = courses.filter((c) => c.cfg.reuse);
    if (!withReuse.length) console.log('--reuse-report: no course with `reuse` in voices.mjs has a course.js');
    for (const c of withReuse) {
      let best = 0;
      let lines = 0;
      for (const l of c.lectures) {
        const { n, text } = reuseCounts(c, l);
        const top = GEMINI_NAMES.reduce((a, b) => (n[b] > n[a] ? b : a));
        const now = upgradeOf(c.cfg, l.id);
        const note = n[top] && now && VOICES[now].voice !== top && n[top] > n[VOICES[now].voice] ? `; set to ${now}, a ${top} voice reuses more` : '';
        console.log(`  ${c.slug}/${l.id}: ${n[top] ? `best ${top}` : 'nothing reusable'} (${text})${recordable(c, l) ? '' : ', not ready'}${note}`);
        best += n[top];
        lines += l.lines.length;
      }
      console.log(`${c.slug}: ${best}/${lines} lines reusable from ${c.cfg.reuse}, each lecture in its best voice`);
    }
    return;
  }

  if (redo) {
    let n = 0;
    for (const c of courses)
      for (const l of c.lectures)
        for (const x of l.lines)
          for (const v of Object.keys(VOICES))
            if (redo.test(x.say) && existsSync(mp3Of(c, v, x.say))) {
              n++;
              if (!dry) unlinkSync(mp3Of(c, v, x.say));
            }
    console.log(`--redo ${redo}: ${n} clip(s) ${dry ? 'would be ' : ''}deleted`);
  }

  if (renameArg) {
    const [from, to] = renameArg.split('=');
    if (!from || !to || !VOICES[to]) throw new Error(`--rename-voice from=to, with "to" in voices.mjs VOICES (got ${renameArg})`);
    for (const c of courses) {
      let n = 0;
      for (const l of c.lectures) {
        for (const x of l.lines) {
          if (!existsSync(mp3Of(c, from, x.say))) continue;
          n++;
          if (!dry) renameSync(mp3Of(c, from, x.say), mp3Of(c, to, x.say));
        }
        if (l.previous === from && !dry) l.previous = to;
      }
      if (n) console.log(`--rename-voice ${c.slug}: ${n} clip(s) of ${from} ${dry ? 'would be' : ''} renamed to ${to}`.replace('  ', ' '));
    }
  }

  // What is missing. Fish skips a lecture already playing its upgrade voice (Gemini records its new lines), and a
  // course without a Fish `voice`.
  const fishTodo = (c, l) =>
    c.cfg.voice && recordable(c, l) && chosen(c, l) !== upgradeOf(c.cfg, l.id) ? l.lines.filter((x) => !existsSync(mp3Of(c, c.cfg.voice, x.say))) : [];
  for (const c of courses) {
    let fishN = 0;
    let fishChars = 0;
    let gem = 0;
    let kept = 0;
    for (const l of c.lectures) {
      const todo = fishTodo(c, l);
      const upgrade = upgradeOf(c.cfg, l.id);
      // lines the reuse import will cut need no request
      const runs = recordable(c, l) && upgrade ? groups(c, upgrade, l, c.cfg.reuse ? reusable(c, l, upgrade) : null) : [];
      // a run with its recording saved needs no request (it is cut, or set aside and split)
      const waiting = runs.filter((g) => existsSync(`${geminiBase(upgrade, g)}.wav`)).length;
      fishN += todo.length;
      fishChars += todo.reduce((t, x) => t + spoken(x.say, { pauses: 'fish' }).length, 0);
      gem += runs.length - waiting;
      kept += waiting;
      const fishText = c.cfg.voice ? `; Fish ${todo.length}/${l.lines.length} missing` : '';
      const gemini = runs.length ? `; Gemini ${runs.length - waiting} request(s)${waiting ? `, ${waiting} saved recording(s) to cut` : ''}` : '';
      const reuse = c.cfg.reuse && dry ? `; reusable from ${c.cfg.reuse}: ${reuseCounts(c, l).text}` : '';
      if (dry) console.log(`  ${c.slug}/${l.id}: ${chosen(c, l) ?? 'no recording'}${fishText}${gemini}${reuse}`);
    }
    const ready = c.lectures.filter((l) => recordable(c, l)).length;
    const fishText = c.cfg.voice ? `; Fish ${fishN} clip(s) to make (${fishChars} characters)` : '';
    const gemini = c.cfg.upgrade ? `; Gemini ${gem} request(s) to go${kept ? ` (and ${kept} saved recording(s) to cut)` : ''}` : '';
    console.log(`${c.slug}: ${ready}/${c.lectures.length} lectures ready${fishText}${gemini}`);
  }
  if (dry) return;

  mkdirSync(join(WORK, 'gemini'), { recursive: true });
  // The lock holds the run's PID. A lock whose process is gone (the Pi rebooted mid-run) is taken over, so one
  // reboot during the nightly run does not block every night after it.
  const lock = join(WORK, '.lock');
  const alive = (pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch (e) {
      return e.code === 'EPERM';
    }
  };
  let fd;
  for (let tries = 0; ; tries++) {
    try {
      fd = openSync(lock, 'wx');
      writeFileSync(fd, `${process.pid}\n`);
      break;
    } catch (e) {
      if (e.code !== 'EEXIST' || tries) throw e;
      const pid = Number(readFileSync(lock, 'utf8').trim());
      if (pid && alive(pid)) throw new Error(`another run (pid ${pid}) holds ${lock}`);
      console.warn(`taking over ${lock}: its run (${pid ? `pid ${pid}` : 'no pid'}) is gone`);
      unlinkSync(lock);
    }
  }
  let made = 0;
  let started = 0; // the --max budget counts requests as they start (FISH_JOBS run at once)
  let failed = null;
  try {
    if (recut) {
      for (const c of courses) {
        if (!c.cfg.upgrade) continue;
        let n = 0;
        let r = 0;
        for (const l of c.lectures) {
          const upgrade = upgradeOf(c.cfg, l.id);
          if (!upgrade) continue;
          for (const s of saved(upgrade, l)) if (await cut(c, upgrade, s.lines, s.base)) n += s.lines.length;
          if (c.cfg.reuse) r += await importReuse(c, l, upgrade, true);
        }
        await writeIndex(c);
        console.log(`--recut ${c.slug}: ${n} clip(s) cut again from saved recordings${c.cfg.reuse ? `, ${r} from ${c.cfg.reuse}'s` : ''}`);
      }
    }
    for (const c of courses) {
      mkdirSync(c.audio, { recursive: true });
      for (const l of c.lectures) {
        // Fish: the lecture's missing lines, FISH_JOBS at a time
        const queue = fishTodo(c, l);
        const worker = async () => {
          for (let x; !failed && started < maxFish && (x = queue.shift()); ) {
            started++;
            try {
              await fish(c.cfg.voice, x.say, mp3Of(c, c.cfg.voice, x.say));
              made++;
            } catch (e) {
              failed ??= new Error(`${c.slug}/${l.id} ${x.where}: ${e.message}`);
            }
          }
        };
        await Promise.all(Array.from({ length: FISH_JOBS }, worker));
        // Gemini: first what the course's `reuse` recordings hold, then requests while any are left today
        const upgrade = upgradeOf(c.cfg, l.id);
        if (recordable(c, l) && upgrade && !failed) {
          if (c.cfg.reuse) {
            try {
              await importReuse(c, l, upgrade);
            } catch (e) {
              failed = new Error(`${c.slug}/${l.id} (reuse from ${c.cfg.reuse}): ${e.message}`);
            }
          }
          for (const g of failed ? [] : groups(c, upgrade, l)) {
            let cut;
            try {
              cut = await gemini(c, upgrade, g);
            } catch (e) {
              failed = new Error(`${c.slug}/${l.id} ${g[0].where} (Gemini): ${e.message}`);
              break;
            }
            if (cut === null) break;
            if (cut) console.log(`gemini ${c.slug}/${l.id}: ${g.length} line(s) from ${g[0].where}`);
          }
        }
        const before = l.previous;
        await writeIndex(c);
        if (l.previous !== before) console.log(`${c.slug}/${l.id}: now plays in ${l.previous}`);
        if (failed) break;
      }
      if (failed) break;
    }
    console.log(`${made} Fish clip(s) made this run`);
    if (failed) throw failed;
  } finally {
    closeSync(fd);
    unlinkSync(lock);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
