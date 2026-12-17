# Narration (Fish Audio S3 Pro, Gemini TTS, Kokoro)

`gen.mjs` records every narration line of the lectern courses and writes them next to the course:

```
<course>/audio/<clipKey>.mp3      one clip per `say` (scene step or interlude beat), mono 24 kHz 48 kbps
<course>/audio/index.json         { "lectures": { "<lecture id>": "<voice>" }, "clips": { "<clipKey>": seconds } }
```

A clip is named `clipKey(voice, say)` (`lectern/src/core/hash.js`, FNV-1a 64 over `VERSION|voice|say`); the
browser computes the same name from the lecture's voice in `index.json`. Each lecture plays in one voice; a step
whose clip is missing gets timed captions (never a second voice), and only a lecture with no voice uses the
browser's speech. This folder is not deployed.

## Voices (`voices.mjs`)

| Course | Voice | Replaced by |
| --- | --- | --- |
| `os` | Fish "Adrian" | Gemini Charon |
| `matrix` | Fish "Ethan" | Gemini Achird |
| `foundations` | Fish "calm storyteller male" | |
| `calc3` | Fish "Ethan" | |
| `systems-lectures` (private) | Fish "Adrian" | |
| `ldm` | Fish "calm storyteller male" | |
| `physics2` | Kokoro `am_michael` (local) | Gemini, per lecture Achird or Charon |

A lecture plays the first of these that has every one of its clips: the course's Gemini `upgrade`, its `voice`
(Fish or Kokoro), the voice `index.json` gave it before. So a lecture moves to its `voice` as soon as those clips
are all made, and to Gemini once Gemini has recorded all of its lines; until then it keeps playing what it had
(when none is complete, the one with the most clips). Clips no lecture can use any more (a replaced voice, an
edited line) are deleted; a lecture's `voice` clips are kept until its Gemini recording is complete, even on a
machine that cannot record them (the Pi and Kokoro).

A lecture is recorded only once `ready` in `voices.mjs` covers it: `true` for the whole course, or a list of
lecture ids. Add a lecture when its QA and polish are done, so clips are not made for lines that are still
changing. Editing a `say` later re-records only that line.

A course without a `voice` is never sent to Fish or Kokoro: its lectures play Gemini once they have clips, the
browser's speech until then. Fish (paid) skips a lecture already playing Gemini (after an edit Gemini records the
new line, its step captioned meanwhile); Kokoro (free) records every lecture whose Gemini is not complete, so a
physics2 lecture playing the Gemini lines cut from the old site's recordings moves to Kokoro once Kokoro has all
of its lines, and to Gemini when Gemini does. `upgrade` is one slug for the course, or one per lecture:
`{ '*': 'gemini-achird', '<lecture id>': 'gemini-charon-2', … }` (`upgradeOf`). Courses are recorded in the order
of `COURSES`, so `physics2` comes last and `os` and `matrix` get the daily Gemini quota first.

## Reusing physics2's recordings

The old physics2 chapter site (replaced in the hub by this course on 2026-12-17; `reuse: 'physics2'`) was narrated with
the same Gemini model: one request per section of its script, alternating Achird and Charon by section. Its `audio/<chapter>.json`
lists each recording's blocks (voice, text, start, end), and `tts/.raw/` keeps the raw `<hash>.wav` and the
words Vosk heard in it (`<hash>.words.json`). Before recording a lecture's missing lines in Gemini, `gen.mjs` cuts
every line it can out of these recordings, with no request. They are read from a checkout of the hub as it was before
the course replaced the site, `$LEARN_REUSE` (default `~/Coding/learn-chapters`: on the Pi, a `git worktree` of the hub
at the commit before the replacement, with the old `physics2/tts/.raw/` moved into it). Without it nothing is
reused and the lines are recorded as usual.



- **Matching** (`reuse.mjs`): a line matches when its spoken words (`$tex${words}` read as `words`; case,
  punctuation and pause tags ignored; digits kept) occur as one contiguous run in the words of one recording, made
  in the same Gemini voice as the lecture's. A line may span blocks of that recording, never two recordings; lines
  under three words are not matched.
- **Cutting**: the recording's words before and after the line are aligned with what Vosk heard, as if they were
  the lines around it (`cues.mjs`), and the line's segment is encoded as its clip (from the raw `.wav`, else the
  site's mp3). A recording without `words.json` gives only lines that are a whole block, cut at the block's
  start and end. A segment where Vosk hears "pause" or "break" that the line doesn't say gives no clip.
- The lines left are recorded as usual, and a `--recut` cuts the reused clips again too.

**Choosing a lecture's voice.** Each lecture can reuse only the recordings in its own voice, so give it the voice
that holds most of its lines: `node lectern/tts/gen.mjs --reuse-report` prints, for every lecture of a course with
`reuse` (ready or not), how many lines each voice could cut and the best one; `--dry` shows the same counts next to
each lecture's requests. Set it in `upgrade` (`{ '*': 'gemini-achird', charge: 'gemini-charon-2' }`) before the
lecture is `ready`: a voice changed later makes all of the lecture's clips again (cut where it can, recorded else).

## Engines

- **Fish Audio** (`FISH_MODEL`, `s3-pro-free`): one request per clip, 4 at a time. Pause tags become Fish's
  `[break]` / `[long-break]`. Requests carry the pronunciation dictionary in `pronounce.mjs` (alias or phoneme
  rules for what Fish misreads, mostly systems acronyms and kernel names; math names it reads well); it is not part
  of the clip name, so after changing a rule re-record its word with `--redo`. Key: `~/.config/fish-audio.key`.
- **Kokoro** (Kokoro-82M, `kokoro-v1.0.int8.onnx`, local and free): recorded only with `--kokoro`, so the Pi's daily
  run (which has no Kokoro) leaves a Kokoro course's missing clips missing and never deletes the ones made here.
  `kokoro_say.py` is a persistent worker (one model load, ~750 MB each, `--jobs N`, `KOKORO_THREADS` onnxruntime
  threads per worker). A `say` is read in pieces: the text between pause tags (300 / 600 / 900 ms of silence,
  `PAUSES` in `speech.mjs`), chunked at sentence ends to at most 400 characters. Names espeak misreads (Kirchhoff,
  Huygens, de Broglie, Biot-Savart, emf as E-M-F, …) are fixed at the phoneme level in `kokoro_say.py`
  `PHONEME_FIXES`; after adding one, `--redo` its word. Needs `KOKORO_PY` (a python with `kokoro-onnx` and
  `soundfile`) and `KOKORO_MODEL`, default `.venv/` and `models/kokoro-v1.0.int8.onnx` with `models/voices-v1.0.bin`
  here (gitignored; on the desktop): `.venv/bin/pip install kokoro-onnx soundfile` and the two files from the
  kokoro-onnx releases on GitHub.
- **Gemini** (`gemini-3.8-flash-tts`, free tier: 10 requests a day): one request per run of consecutive missing
  lines of a lecture (up to ~1500 characters), cut into one clip per line by aligning the script with the words
  Vosk (`align.py`) hears, so a misheard word is placed by the words around it (`cues.mjs`). Gemini reads any tag
  aloud ("short pause"), so it is sent none: pause tags become sentence breaks, and a recording in which Vosk hears
  "pause" or "break" that the text doesn't say makes no clips. A recording that makes no clips (that, or a line it
  doesn't hold) is set aside in `.work/gemini/` as `<hash>.failed.wav`, and the next run records its lines again as
  two halves. Key: `~/.config/gemini.key`; Vosk: `TTS_PY` (a python with `vosk`) and `VOSK_MODEL`, default
  `.venv/` and `models/vosk-model-small-en-us-0.15/` here (gitignored), set up with
  `python3 -m venv .venv && .venv/bin/pip install vosk` and the model zip from alphacephei.com/vosk/models.

The raw audio of every request is saved in `.work/` before anything else, so a failed conversion is never paid
for (or counted against the quota) twice. A lock file (holding the run's PID) stops two runs at once; a lock left
by a run that died is taken over.

## Run (from the repo root)

```sh
node lectern/tts/gen.mjs --dry               # per lecture: its voice, Fish clips missing, Gemini requests to go
node lectern/tts/gen.mjs --reuse-report      # per lecture of physics2: lines each Gemini voice can reuse; writes nothing
node lectern/tts/gen.mjs                     # every ready course: missing Fish clips, index.json, prune
node lectern/tts/gen.mjs os --gemini 9       # also up to 9 Gemini requests
KOKORO_THREADS=4 node lectern/tts/gen.mjs physics2 --kokoro --jobs 2   # also the missing Kokoro clips (desktop)
node lectern/tts/gen.mjs --max 50            # at most 50 Fish clips
node lectern/tts/gen.mjs --all               # also lectures not marked ready
node lectern/tts/gen.mjs --redo softirq      # delete the clips whose say matches /softirq/i, then record them
node lectern/tts/gen.mjs --recut             # cut every saved Gemini recording again (after a change to cues.mjs)
node lectern/tts/gen.mjs os --rename-voice gemini-charon-2=gemini-charon-3   # then give the clips new names
```

After editing physics2's `say` lines, run the `--kokoro` line on the desktop and commit `physics2/audio/`: the
edited lines get Kokoro clips at once, and Gemini replaces each lecture as the daily run completes it.

Clips are served `immutable` for a year, so a clip's name must never get new audio: after a `--recut` that changed
published clips, add the next slug of that voice to `voices.mjs` (`gemini-charon-3`), point the course's `upgrade`
at it and rename the clips with `--rename-voice`, so browsers and Cloudflare fetch the new cuts.

`index.json` is rewritten after every lecture, so an interrupted run keeps what it made. A lecture that fails to
import keeps its earlier entry, and nothing is deleted that run.

## Daily run on the Pi (`daily.sh`)

`daily.sh` runs `gen.mjs --gemini 9 --max 1000` (`GEMINI_REQUESTS`, `FISH_CLIPS`: at most 1000 Fish clips a night, so
a large backlog on the free tier is spread over a few nights; no `--kokoro`: Kokoro clips are made on the desktop),
commits the courses' `audio/` folders, copies the
public ones to the hub repo (`$LEARN_HUB`), runs its tests and pushes both. Cron, after the Gemini quota resets at
03:00 US Eastern:

```
15 3 * * * PATH=<node's bin dir>:$PATH ~/Coding/learn-lectern/lectern/tts/daily.sh >> ~/.cache/narration-daily.log 2>&1
```

Recording OS and Matrix Algebra in Gemini takes about 200 requests, so about three weeks at 9 a day.

## Text (`speech.mjs`)

`spoken()` turns a `say` into what the voice reads: `$tex${words}` and `` `code`{words} `` become the words (a
bare `$…$` is dropped with a warning, which fails the lecture tests), pause tags become Fish breaks (Gemini gets
sentence breaks: it would read a tag aloud), and `LEX` turns notation and acronyms into words (`RREF` → R-R-E-F,
`R^n` → R n, `Aᵀ` → A transpose, `iff`, `gcd`, `jth`, `sin`, `AArch64`, `softirq`, `→`, …). Add a `LEX` row when a
clip reads something wrongly, then re-record the clips it touches with `--redo <regex>` (LEX is not part of the
clip name).
