# Narration (Fish Audio S3 Pro, Gemini TTS)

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

A lecture plays the first of these that has every one of its clips: the course's Gemini `upgrade`, its Fish
`voice`, the voice `index.json` gave it before (Kokoro, the first recordings). So a lecture moves to Fish as soon
as its Fish clips are all made, and to Gemini once Gemini has recorded all of its lines; until then it keeps
playing what it had. Clips no lecture can use any more (a replaced voice, an edited line) are deleted.

A lecture is recorded only once `ready` in `voices.mjs` covers it: `true` for the whole course, or a list of
lecture ids. Add a lecture when its QA and polish are done, so clips are not made for lines that are still
changing. Editing a `say` later re-records only that line.

## Engines

- **Fish Audio** (`FISH_MODEL`, `s3-pro-free`): one request per clip, 4 at a time. Pause tags become Fish's
  `[break]` / `[long-break]`. Requests carry the pronunciation dictionary in `pronounce.mjs` (alias or phoneme
  rules for what Fish misreads, mostly systems acronyms and kernel names; math names it reads well); it is not part
  of the clip name, so after changing a rule re-record its word with `--redo`. Key: `~/.config/fish-audio.key`.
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
node lectern/tts/gen.mjs                     # every ready course: missing Fish clips, index.json, prune
node lectern/tts/gen.mjs os --gemini 9       # also up to 9 Gemini requests
node lectern/tts/gen.mjs --max 50            # at most 50 Fish clips
node lectern/tts/gen.mjs --all               # also lectures not marked ready
node lectern/tts/gen.mjs --redo softirq      # delete the clips whose say matches /softirq/i, then record them
node lectern/tts/gen.mjs --recut             # cut every saved Gemini recording again (after a change to cues.mjs)
node lectern/tts/gen.mjs os --rename-voice gemini-charon-2=gemini-charon-3   # then give the clips new names
```

Clips are served `immutable` for a year, so a clip's name must never get new audio: after a `--recut` that changed
published clips, add the next slug of that voice to `voices.mjs` (`gemini-charon-3`), point the course's `upgrade`
at it and rename the clips with `--rename-voice`, so browsers and Cloudflare fetch the new cuts.

`index.json` is rewritten after every lecture, so an interrupted run keeps what it made. A lecture that fails to
import keeps its earlier entry, and nothing is deleted that run.

## Daily run on the Pi (`daily.sh`)

`daily.sh` runs `gen.mjs --gemini 9 --max 1000` (`GEMINI_REQUESTS`, `FISH_CLIPS`: at most 1000 Fish clips a night, so
a large backlog on the free tier is spread over a few nights), commits the courses' `audio/` folders, copies the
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
