# Narration (Kokoro-82M, offline)

Every DSA chapter has a "Listen" button: pre-recorded narration that highlights the paragraph being read and
steps each figure in time with it (`shared/ui/narrator.js`, the same player as physics2). The voices are
Kokoro-82M, run locally; the site only plays the committed mp3 files.

- `tts/script/<topic folder>/<chapter id>.js`: what is said, block by block (format below).
- `tts/gen.mjs` turns each block into one `audio/<hash>.mp3` and writes `audio/<topic>/<chapter>.json` (the
  manifest the narrator loads) and `audio/index.json` (the chapters that have one).
- `shared/tests/narration.test.js`: every chapter has a script and a current manifest, every clip exists, every
  `at` and figure title is in the lesson, no symbol the voice would mangle.

## Install (once, no root)

```sh
cd tts
UV_PYTHON_INSTALL_DIR=$HOME/.cache/uv-python uv venv -p 3.12 .venv
uv pip install -p .venv/bin/python -r requirements.txt
mkdir -p models && cd models
for f in kokoro-v1.0.int8.onnx voices-v1.0.bin; do
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f
done
sha256sum -c ../models.sha256
```

Needs Node 22, `ffmpeg` and `ffprobe`. espeak-ng comes bundled (`espeakng-loader`). The venv, the models and
`.raw/` are not committed (`tts/.gitignore`).

## Generate (from `dsa/`)

```sh
node tts/gen.mjs --dry          # what is missing ("nothing missing" when every chapter is recorded)
node tts/gen.mjs                # everything missing; manifests for complete chapters
node tts/gen.mjs heaps trees/bst   # only these topics / chapters
node tts/gen.mjs --jobs 2       # parallel workers (default 2, ~740 MB RAM each)
node tts/gen.mjs --max 10       # stop after 10 clips
```

Clips are named by a hash of model, voice, speed and the normalized text, so nothing is made twice and editing a
block re-records only that block. Unreferenced old clips can be deleted by hand. To record a clip again, put its
hash in `tts/rerecord.json` (`[{ "clip": "35ae37cfabfe0cf4" }]`), run `gen.mjs`, then remove the entry. To fix a
mispronunciation, add a rule to `normalize.mjs` (`LEX`, `SPELL`, `KEEP`); the affected clips re-generate.

## Script format

```js
/** Narration for "Heaps" (heaps/src/lessons/heaps.js). Format: tts/README.md. */
export default {
  sections: [
    { blocks: [{ at: 'literal text of a paragraph', say: '...' }, ...] },
    { blocks: [{ figure: 'Exact figure title', step: 0, say: '...' }, ...] },
  ],
};
```

- A section is a run of related page content: an intro, one stepped figure, an `h2` part. 3 to 7 per chapter.
  Sections alternate between the voices `af_heart` and `am_michael`; a section may name another Kokoro `voice`.
- `{ at, say }` highlights page text: `at` is a short, unique, literal substring of one paragraph, list,
  heading or callout as it is written in the lesson source (no inline tags or `${...}` inside it). An array
  highlights several elements.
- `{ figure, step, say }` highlights a figure (its exact title) and moves its stepper to frame `step` (0-based).
  Steps go in order; give each frame its own block, except in very long figures, where neighbouring frames that
  say the same thing may be skipped (keep the first and the last). A figure without a stepper gets one block
  without `step`.
- End with `{ sel: '.quiz', say }`: a one-line invitation to the checkpoint. Narration waits there until the
  reader continues; a block after it (the playground, a pointer to the next chapter) plays after the checkpoint.

## Writing

- Written to be heard, close to the page but not a word-for-word read. Short sentences. Follow the figure's
  captions, with the real numbers the page shows.
- Say all math in words: "big-Oh of n log n", "Theta of n squared", "T of n equals two T of n over two, plus n",
  "log base b of a", "n to the p", "two to the h, minus one", "the floor of j minus one, over two", "at most",
  "is less than". No `= < > ^ _ * + / ( )` after a letter, Greek letters or other symbols (the test rejects
  them). Write method names as on the page (`removeMin`, `replaceKey`): they are read as "remove min".
- Acronyms are spelled (AVL, BST, ADT, DFS, BFS, MST, CFG); DAG is read "dag".
- `<short pause>` (300 ms) and `<pause>` (600 ms) mark a beat; one or two per block at most. ALL-CAPS on one
  word stresses it in the display text only; Kokoro reads it normally.
- Tables and long lists: summarize and name a few examples. For an interactive figure, suggest one concrete
  thing to try, taken from its note.
