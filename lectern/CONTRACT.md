# lectern: the shared contract

lectern is the lecture engine behind two subjects of the Learn hub: **Matrix Algebra**
(`matrix/`, WashU MATH 3300) and **Foundations for Higher Mathematics** (`foundations/`, WashU MATH 3010).
Lectures are narrated, slide-like scenes animated in the browser (manim-style, no prerendering), broken up by
practice. It is **hybrid**: everything works as a static public site; when the page is served by the private
*learn tutor* (`window.__tutor` exists), extra tutor features switch on (explain-back checkpoints with the AI
tutor, AI grading of worked problems, "help me through it").

This file is the contract every module is written against. Read it fully before writing code here.

## Ground rules

- Static ES modules, **no dependencies, no build step, no CDN at runtime** except the hub's Google Fonts link.
  KaTeX is vendored at `lectern/vendor/katex/` (`katex.min.js` sets `window.katex`; `katex.min.css`).
- **Every URL relative** (the site is served under a path prefix). Subject pages live at `<hub>/<slug>/`;
  lectern files are reached as `../lectern/...` from a subject's `index.html`.
- Public repo rules: no deployment details, hostnames, agent prompts or chat text in `lectern/`, `matrix/`,
  `foundations/`. Anything that talks to the tutor's AI (prompt text) lives in `lectern-tutor/` (private).
- Light and dark mode via `lectern/css/tokens.css` variables only. Fonts: `--sans` (Geist), `--serif` (Newsreader),
  `--mono` (Geist Mono). No new colors outside tokens.css.
- Mobile first: works at 360 px wide, touch targets ≥ 44 px, `env(safe-area-inset-*)` respected, no hover-only
  affordances (gate hover styles with `@media (hover: hover) and (pointer: fine)`).
- Motion: `--ease-out` for entrances/responses, `--ease-in-out` for movement; UI transitions ≤ 300 ms except
  sheets/drawers; `:active { transform: var(--press) }` on pressables; never animate from `scale(0)`; honour
  `prefers-reduced-motion` (keep opacity/color, drop movement). Keyboard-initiated actions are not animated.
- Accessibility: real `<button>`s, labels for inputs, `aria-live="polite"` for feedback, visible focus.

## Layout

```
lectern/
  CONTRACT.md            this file
  AUTHORING.md           how to write a lecture well
  docs/                  component references: viz-common.md, viz-la.md, viz-logic.md, viz-graph.md, viz-calc2d.md,
                         viz-calc3d.md, scene-player.md
  vendor/katex/          KaTeX 0.16 (MIT); loadKatex() (mobject.js) loads it on a page that did not link it
  vendor/fonts/          JetBrains Mono (SIL OFL), vendored for offline code rendering
  css/                   tokens.css (variables, the board, stage base), stage.css, stage-logic.css, app.css, tutor.css
                         (the tutor's conversation; link it after app.css, before interlude.css), interlude.css,
                         practice.css
  src/core/              dom.js (el, svg, helpers), tween.js (Clock, ease), stage.js (Stage, C, FILL, extend),
                         mobject.js (Mob, Tex, Text, Group, katexHtml, inlineMath), frac.js, linalg.js, answer.js,
                         expr.js (safe expression reader), calc.js (numeric calculus for answer keys),
                         hash.js (fnv64, clipKey, rng), md.js, highlight.js (syntax highlighter), code-mob.js (CodeMob)
  src/viz/               common.js (cards, stamps, scratch, strike, ring, symbols), shapes.js, matrix.js, plane.js,
                         fields.js (2D calculus on planes), space.js (3D, canvas-backed), surface.js (surfaces,
                         curves, solids, fields in 3D), logic.js, sets.js, graph.js (graphs, automata, tapes);
                         index.js registers them all; demos*.js feed #/kit
  src/interlude/         index.js (renderInterlude), try.js, blanks.js, workout.js, explain.js, lab.js, common.js,
                         samples.js, paper.js (pages to write on by hand, on vendor/ink), material.js (a problem printed on its paper)
  src/player/            player.js (LecturePlayer), narrator.js, controls.js, icons.js
  src/pages/             home.js, bank.js (the course menus), review.js (the final review: the practice view),
                         bank-items.js (bankItems), menu.js (their shared pieces), kit.js, audit.js
  src/practice/          bank.js (banks, decks, grading; pure), stats.js (records, performance; pure), beats.js (a
                         course's review as a bank), view.js (the practice view), cards.js, tutor.js (paper and tutor
                         under each card), index.js (for other sites)
  src/progress/store.js  Store
  src/tutor/             detect.js (getBridge(), tutorMode()), thread.js (inline tutor conversations), voice.js (mic,
                         read aloud), attach.js (images for the tutor), links.js (slide links in replies), queue.js,
                         queued-view.js, queue-mount.js (checks queued for later and their runner)
  src/app.js             boot(course): shell and router (the home up front, every other page on demand)
  src/scene-player.js    Player for the tutor's show_scene
  tests/*.test.js        node:test (pure modules and structural checks of every lecture)
  tts/                   narration generator (Fish Audio, Gemini): gen.mjs, voices.mjs, speech.mjs, cues.mjs, align.py, daily.sh (not deployed)
lectern-tutor/           PRIVATE (served only by the tutor): bridge.js, prompts.js, voice.js, images.js
matrix/, foundations/, calc3/   subjects: index.html, course.js, lectures/*.js, audio/, PLAN.md
dev/serve.mjs            dev server (private repo only): public :5173, tutor emulation :5174
```

## Stage (src/core/stage.js, mobject.js)

`new Stage(host)`: 960 × 600 logical units scaled to `host`, layers `s.back` (SVG), `s.html`, `s.front` (SVG), one
pausable `s.clock`. Factories `s.tex(latex, opts)`, `s.text(str, opts)`, `s.code(source, opts)`,
`s.group(...mobs)`, `s.svgMob(node, opts)`, `s.htmlMob(node, opts)`; timing `s.all(...)`, `s.wait(ms)`,
`s.stagger(fns, gap)`; `s.reset()`, `s.destroy()`.
Colors `C`, soft fills `FILL` (same names: ink, muted, blue, red, green, yellow, purple, teal, orange).
Readable text is ≥ 30 logical px; content stays inside the 24 px safe margin.

Mob animations (Promises on the stage clock): `fadeIn({ shift })`, `fadeOut()`, `write()`, `moveTo`, `shift`,
`scaleTo`, `rotateTo`, `animate({ x, y, scale, rotate, opacity })`, `recolor(c)`, `indicate()`, `flash()`,
`morphTo(other)`; immediate `set`, `show`, `hide`, `remove`; `box()`. `Tex` adds `part(name)`, `color(name, c)`,
`partBox(name)`.

TeX extensions (katexHtml, everywhere on the stage): `\col{blue}{…}` colors with a stage color; `\part{name}{…}`
marks a part for `part()` / `color()` / `partBox()`.

## Code blocks and inline code (src/core/code-mob.js, highlight.js)

**Never put code through KaTeX.** `$tex$` is for real math only; `\texttt{}` mangles `#`, `\`, `%`, `&`.

**Stage code block:** `s.code(source, { lang, x, y, size, anchor, visible, hl })` → `CodeMob` on the HTML
layer. `lang`: `'c'`, `'sh'`, `'asm'`, `'plain'`, `'strace'`. Source is HTML-escaped and syntax-highlighted
(never raw HTML). `size` default 24. Methods: `highlightLines([1, 3])` (1-based), `clearHighlights()`,
`lineEl(n)`, `lineBox(n)`. Mob animations (`fadeIn`, `write`, `shift`, etc.) all work. Font: `--code`
(JetBrains Mono, vendored at `vendor/fonts/`).

```js
const c = s.code('#include <unistd.h>\nint main() {\n  write(1, "hello\\n", 6);\n  return 0;\n}', { lang: 'c', x: 480, y: 300, size: 24 });
await c.write();
c.highlightLines([3]);
```

**Inline code in narration (`say`):** `` `code`{spoken words} `` — the caption shows `code` in a monospace
pill (`<code class="lx-icode">`), the voice reads the spoken words. A bare `` `code` `` without `{…}` shows
the code and the voice reads the identifier as-is. Example:

```
say: 'The kernel calls `sys_write`{sys write} to handle the request.'
caption: "The kernel calls sys_write to handle the request."  (sys_write in mono pill)
voice:   "The kernel calls sys write to handle the request."
```

**Inline code in text, markdown, and interlude prompts:** backticks `` `code` `` render as
`<code class="lx-icode">` (JetBrains Mono, light background pill). In markdown (`md.js`), fenced
` ``` ` blocks are plain `<code>` and backtick spans use the same `lx-icode` class.

**Formulas that mention identifiers:** prefer splitting code out of the formula. For remaining `\texttt` or
`\mathtt` inside KaTeX, a CSS override in `tokens.css` renders them in the code font.

**Every stage animation goes through `stage.clock`** (tweens or Mob methods), so pause, rate, instant seeking and
`kill()` work; never setTimeout, CSS transitions or WAAPI. Components register factories with
`extend({ name(...) { … } })` from `core/stage.js`; lectures call `s.matrix(...)`, `s.plane(...)`, `s.venn(...)`, …
(full APIs in each module's header and `lectern/docs/`).

## A course (matrix/course.js, foundations/course.js)

```js
export default {
  slug: 'matrix',                 // folder and storage namespace
  title: 'Matrix Algebra',
  course: 'MATH 3300 · WashU',     // code first: the menus show the part before ' · '
  color: '#ecd27e',                // the class's chalk color (see below)
  blurb: '…',                     // the course menu shows its first sentence
  units: [{ title, supplementary?, note?, practice?, lectures: [{ id, title, section, minutes, summary, practice?, load: () => import('./lectures/<id>.js') }] }],
  review: { title?, note?, sections: [{ id, title, summary?, load: () => import('./review/<id>.js') }] },  // optional
  sources: [...],                 // optional: listed under "Sources" at the bottom of the course home
};
```

`color` is the class's chalk on the hub's graphite board (`#1e1f20`): its mark, links, progress and accents on
the hub row and on the course menus (`#/`, `#/bank`). The same value as the class's `color` in the hub's
`subjects.js` (Systems Software: `#c6da7f`, also used by `systems-lectures`). A new class picks a new pigment that
reads at AA contrast on the board and is not violet. Lecture pages ignore it.

**Units:** optional `supplementary: true` marks material that accompanies the course but is not on its syllabus
(put those units last). The course home sets them apart under a "Supplementary" divider and numbers them S1, S2, …
in the contents and the unit index; their lectures keep counting on from the main ones, and the header counts them
separately ("24 lectures · 8 supplementary"). Optional `note` (markdown) is shown under any unit's heading, e.g. what
a supplementary unit is for.

**Sources:** optional `course.sources` is listed as "Sources" at the bottom of the course home. Each entry is a
string (inline math allowed) or `{ title, url?, detail? }` (title linked when `url` is given, opening in a new tab;
`detail` underneath). Use it for textbooks, the course syllabus and attribution. Courses without it show nothing.

**Practice links:** a unit or lecture can point into the final review's practice view (needs `review`, below).
- A lecture's `practice: '<topic id>'` (a topic of a review section; by convention the topic's id is the lecture's
  id): its row on the course home gets a "Practice problems" link under it (right / questions of that topic), and its
  end card a "Practice problems" action. Both open `#/review/<topic id>`, a deck on that topic.
- A unit's `practice: { review: '<section or topic id>', title?, summary? }`: its lecture list on the course home ends
  with a row of its own (title default "Practice problems", summary default the section's `summary`), showing how
  many fixed questions the section or topic has, how many stand right (newest answer right: the practice records
  `pr:<item id>`, else `store.mark`), and a ring of that share. It opens `#/review/<id>`.
The course home loads the review's section modules for the counts (pages/menu.js `reviewIds`, once); the rows show
without counts until then. tests/lectures.test.js checks every id exists in the bank (a lecture's must be a topic)
and has questions.

**Review:** optional `course.review` is the course's final review: the "Final review" tab beside "Lectures" on the
course home (and the last entry of its unit index) opens it in the practice view (`#/review`, full screen; below),
never mixed into the lecture list. `review: { title?, note?, exam?, sections: [{ id, title, summary?, load }] }`. Each
section is a module `<subject>/review/<id>.js` (that path: the tutor reads it as the items' source) whose default
export is `{ id, title, guide?, items: [...], topics?, generators? }`:
- `guide`: markdown (a string or paragraphs: what the exam asks, templates, a recap), shown in the view's Guide.
- `items`: interlude beats (`try`, `blanks`, `workout`, `explain`) without `say`, or practice-bank `written` items (the
  shape under "Practice banks" below: `parts` with checkable `answer` / `choice` parts and parts on paper; `figure(s)` a
  compact Stage), passed through as they are. A `try` with a choice / multi answer
  becomes a choice item, a typed `try` a short-answer item (checked by core/answer.js), the rest written items that
  render as the interlude itself (tutor grading, explain-back, Work on paper). Ids are `review.<section>.<beat>` (the
  progress ids) and answers keep their interlude keys (`q:` / `wo:` / `cp:review/<section>/<beat>`), so item ids are
  stable forever within a section. Keep choices' `why` free of letters ("option B"): the letters follow the shown order.
  An optional `type` on a beat names a generator, so "More like this" on it makes new ones.
- `topics`: `[{ id, title, items: [beat id] }]` splits the section into topics (every item in exactly one; the section
  is the topics' group). Without it the section is one topic.
- `generators`: `[{ type, topic, title, generate(rand) → item }]` (practice bank items, below; `stage(s)` draws a
  compact Stage figure). Every key a generator returns must come from the subject's model and be re-derived over many
  seeds in the subject's tests.
- `exam`: `{ size, pass?, minutes?, title?, note? }` turns on exam mode (below).
`lectern/src/practice/beats.js` (`loadCourseBank`) turns all this into a practice bank; tests/lectures.test.js checks
every item and 150 seeds of every generator.

## Practice banks and the practice view (src/practice/)

A full-screen frame for doing many questions, one at a time, used by every class's final review: lectern courses
(above) and other sites, which import it from `<root>/lectern/src/practice/` (DSA: `dsa/review/`; Systems on the
private site). Framework-agnostic: a bank is plain data plus functions; the view needs only a host element and a Store.

```js
import { makeBank, openPractice, Store } from '<root>/lectern/src/practice/index.js';
const bank = makeBank({
  id: 'dsa-review',                       // namespace of paper keys and seeds
  title: 'Final review', subtitle: 'CSE 2407', courseTitle: 'Data Structures and Algorithms', source: 'dsa/review/…',
  format: 'html',                         // 'md' (lectern Markdown + $math$, default) or 'html' (trusted HTML)
  groups: [{ id, title, guide? }],        // optional: topics by group; a group's guide shows in Guide
  topics: [{ id, title, group? }],
  items: [item],                          // fixed items, authored order
  generators: [{ type, topic, title, generate(rand) → item }],   // rand: core/hash.js rng (int, pick, shuffle)
  exam: { size: 30, pass: 24, minutes: 50, title: 'Exam', note: '…' },   // optional; kinds?, deck?(rand, items) → [ref]
  guide: '…',                             // optional, shown in Guide
  paperKey: (item) => '…',                // optional: a card's paper (default `<id>:wo:practice/<item id>`)
  prepare: (item) => item,                // optional: e.g. turn a site's figure spec into figure(host)
  sheets: { title: 'Crib sheets', note?, sets: [{ id, title, pages: [{ id, label, src, width, height }] }] },
                                          // optional: reference sheets in a side panel of their own (key h); a page
                                          // opens full screen (pinch, Ctrl + wheel, ← →); every question they are
                                          // looked at on is recorded (stats.js sheetItem) and listed in Performance
});
const view = await openPractice(host, { bank, store: new Store('review'), exit: { href: '../', label: 'DSA' }, topic? });
```

Items share `{ id, topic, kind, title?, prompt, figure?(host) → { destroy() }?, hints?, solution?, revisit?: { href,
label }, type? }` (`type`: the generator type "More like this" uses; a generated item gets it, its topic and the id
`~<type>/<seed>` itself, and comes back from that ref after a reload):
- `choice`: `choices: [{ id?, label, why }]` (or strings; ids default to their index), `answer`: a choice id or index,
  or an array of them for "select all that apply". Every option's `why` is shown after answering. Options are shuffled
  per deck (`keepOrder: true` keeps them).
- `answer`: short answer, `check(text) → boolean | { ok, why? }`, `key` (the answer as shown, Markdown/HTML),
  `accept?` (a typed answer the check must take: validated), `placeholder?`, `inputmode?`.
- `written`: `parts?: [{ label, prompt, solution, kind? }]`, `solution`, `rubric: [text]`, `pitfalls?`. A part with
  `kind: 'choice'` or `'answer'` carries that kind's own fields (choices / answer, or check / key / accept /
  placeholder / inputmode; validated the same way, `gradePart(part, value)`) and is a small question inside the card:
  its input or options (selected, then Check: never on a tap), its own feedback, "Show answer" after a wrong try, its
  solution once right or shown. A part without `kind` is written on paper. The problem is right when every checkable
  part was right at its first try ("3 of 5 parts right") and, when it has parts on paper (or no parts at all), the
  self-grade says so: Show the model solution, tick the rubric (all ticked: right), or Not yet. The rubric is for the
  parts on paper only. A partly answered problem counts as not yet when you move on. The tutor gets each part's
  entries. Exam mode collects the entries and marks them at the end.
`validateItem(item, bank)` lists what is wrong with one (tests run it over every fixed item and many seeds).

The view (practice/view.js, practice.css; on the graphite board, `.lx-board` in tokens.css, full screen with safe
areas): a top bar (close, title and scope, score, Topics / Performance / Guide), a strip of the deck (a bar past 60),
one card at a time, and a foot (Previous, More like this / 5 more, Next). Keys outside text fields: 1–9 or a–i
answer, Enter checks then goes on, ← → move, m more like this, t / s / g the panels, Escape closes a panel.
- **Topics**: practice or exam mode, shuffled (seeded, Reshuffle) or authored order, any subset of topics (a group's
  box ticks all of its topics, each topic shows one mark per question: right, wrong, skipped, seen, not seen), Start;
  "Quick decks" from the ticked topics: Retry what I got wrong (newest answer wrong, revealed included), Skipped,
  Not seen yet; "Previous deck": back to the deck the current one replaced; "New questions": +1 / +5 of any
  generator, inserted after the current card.
- **History and restore**: every question shown, left without an answer (skipped), answered (first try and newest
  result), or revealed is recorded, a written problem's checkable parts too (practice/stats.js). The strip marks the
  deck's questions (right, wrong, skipped here; how an untouched one stood before, faintly) and the line above a card
  says how it went before ("Skipped last time · seen twice"). The deck (order, position, topics, mode, answers, typed
  drafts, revealed answers, written parts, the exam's timer) is saved on every change and comes back as it was after a
  reload, on another device, or when a newer copy arrives while the view is open (merged: practice/session.js).
  Nothing replaces it but Start, Reshuffle, a quick deck, a drill or a topic link, and the replaced deck stays one
  step back (Previous deck); leaving an exam in progress asks first.
- **Practice mode**: instant feedback (every option explained, solution, revisit link). **Exam mode** (when the bank
  has `exam`): `size` items of `kinds` (default choice) drawn at random, or the refs `exam.deck(rand, items)` returns
  (`items`: the fixed items of the chosen topics; generated refs `~<type>/<seed>` allowed, e.g. a mock exam's plan),
  a timer when `minutes`, answers changeable until Finish; then the
  score, the pass line (`pass` of `size`, scaled to the deck), a table by topic, and the missed ones with explanations.
- **Performance**: answers, accuracy, streak, today, time, questions seen / skipped / wrong / right; per topic attempts,
  accuracy, a trend of the last 10, those counts and time,
  weakest first (smoothed accuracy), then the untried; "Drill my weak topics" draws 20 weighted by the smoothed
  error rate of each topic and item (practice/stats.js). Clear practice history resets the records.
- **Every card**: Work on paper (interlude/paper.js; the card's own pages, a generated card's keyed by its seed), with
  the question, its figure and its options printed at the top of the first page (interlude/material.js, rendered
  once into the page's picture: paper.js materialPicture, the left 62 % of the page, leaving room to write beside it) and, in private mode, put on the
  tablet's desk as soon as the card is shown (Work on paper or not), so the tablet always shows the problem on screen.
  The desk can answer it too (desk/: the header's answer controls, then an explicit Submit, sent back through the
  desk value: interlude/paper.js putOnDesk `ask` / `onSubmit`): the card on the laptop acts as if answered there
  and its result (feedback, the tutor's reply to Check my working) goes back to the desk. Typed answers show on the
  other side as they are typed (never checked until a Submit or Check), and the desk's top line has the view's Next
  on every question (interlude/desk-next.js). With the tutor bridge (private mode;
  looked up when not given): **Check my working** (the tutor grades the handwritten pages and the answer against the
  key, says where the reasoning goes wrong, a VERDICT on every reply; on a written problem not yet graded the verdict
  grades it; an optional note goes with it) and **Ask a question** (the learner's own question or a quick one: the
  tutor answers just that, a next step or a hint, briefly, and keeps the key to itself until they have answered). Both
  open a composer first (the paper's pages and the question attached, each removable; nothing sent before Send), on
  the desk too. Both are lecture-card threads (bridge kinds `practice` / `practice-chat`, prompts in
  lectern-tutor/prompts.js), one per card at a time, resumed after a reload; Ask again goes on in its thread. No tutor
  during an exam.
- **On a tablet** (the Learn app, or a touch-only device whose screen is at least 600 px on its short side, while the
  view is at least 700 px wide; practice/tablet.js) the view is laid out as the desk: the card in the desk's header
  (interlude/desk-head.js: short by default, folds to its top line, a grip to resize it, both kept per device), its
  question on the left and how it is answered on the right (stacked in portrait), its paper filling the rest of the
  screen with the question printed. The top line has the close link, where the question is and how it went, the
  score or the exam's timer, Topics / Performance / Guide (a drawer, closed at first), Finish, Previous and Next;
  More like this is under the answers; a choice is selected by a tap and answered with Check; the results show under
  the top line. The page is the desk there (paper.js deskHere): its papers are never put on the tutor's desk, and
  the tutor's state shim never sends the tablet to `desk/` from the view (it knows the view's addresses, `#/review…`,
  Systems' `#/final…`, DSA's `review/`, so a fresh load stays too; and `data-desk-hold` on <html> while it is open).

Storage (the given Store's synced attempts area, so it follows the learner across devices): `pv:session` { mode,
topics, order, seed, deck: [ref], i, answers, exam, drill, quick, skips, drafts, counted } (the deck in progress,
practice/session.js); `pv:prev` the deck it replaced, same shape; `pr:<item id>` and `pr:~<type>` { n, right, ms,
hist: [[at, 0|1]], seen, skip, shown, first, last, st, ls, parts? } (records, practice/stats.js; a generator type
shares one and counts only answers; records from before seen/skipped read through `upgrade`); `pw:<item id>` a
written problem's rubric ticks and open solution, for the deck (`deck`: its seed) they were made in; `pt:<item id>` its
tutor conversation, and a check queued for later (`queued`, `returned`: "Queued tutor checks" below). A fixed item's result also goes to `store.mark(id, ok)` (true sticks), and records read that as a
first attempt when an item has none, so progress from the old review pages counts.

## A lecture (`<subject>/lectures/<id>.js`, default export)

`{ id, title, goals: [string], beats: [...] }`; `id` equals the course entry's id. Beat ids are stable forever
(progress keys).

**Scene beat:** `{ id, title, scene(s) → refs, steps: [{ say, do(s, refs), hold? }] }`.
- `title` is the slide heading (`h2.fig-title`, a tutor anchor).
- `say` is one narration clip. Math in narration is `$tex${spoken words}`: captions show the TeX, the voice reads the
  words; a bare `$…$` fails the tests. Pause tags `<short pause>`, `<pause>`, `<long pause>`.
- `do` returns nothing, a Promise or an array of Promises; the step ends when the clip **and** its animations end.
  Steps must be deterministic given the scene (seeking replays them instantly).
- Then the player holds the finished step for a moment before the next one starts: 1.2 s, 2 s after a beat's last
  step (at 1×; scaled by the speed, paused with the lecture). `hold` (ms) replaces that for one step: longer after a
  step that puts a lot on stage at once (a full integral setup, a table), 0 for a step that flows straight on.
- `more: { title, body: [md], figure?(s) }` on a step: the prepared explanation of a conclusion or move a first-time
  reader could not see for themselves (why the square, where the algebra goes, why a field cancels). Without a tutor
  (public site, offline) the player shows **Why?** beside the step count for that step and the rest of its slide;
  it opens a box under the caption with the title, the drawing (`figure` builds a static compact stage, as for
  interludes; audited as `<beat>~why<step>`) and `body` as numbered-feeling steps. Never narrated. With the tutor
  live, Ask takes its place.

**Interlude beats** (`kind`: try, blanks, workout, explain, lab) share `{ id, kind, title, say?, prompt, figure?(s) }`
(`prompt`, hints and solutions are Markdown + `$math$`; `figure` builds a small static stage).

- `try`: `answer` (core/answer.js spec), `choices: [{ id, label, why? }]` for choice/multi, `hint`, `solution: [md]`.
  A label with `$math$` gets a spoken-style accessible name (`texWords`: "P or not P"), since KaTeX renders HTML only.
- `blanks`: `lines: [line, …]`, `solution`. A line is an array of pieces:
  - TeX strings and inline blanks `{ id, chips: [TeX], answer: TeX, hint? }` (chip blank) or
    `{ id, answer: spec | number | string, hint? }` (typed blank);
  - `{ matrix: [[cell, …], …], augment? }`: cells are TeX strings or blank objects; `augment: k` draws the bar after
    column k;
  - `{ tex: '…\\blank{a}…', blanks: { a: { answer, chips?, hint?, width? } } }`: blanks anywhere inside TeX.
- `workout`: `answer` (any spec, incl. `{ type: 'proof' }`), `hints: [md]`, `solution: [md]`, `rubric: [md]` (shown as
  a self-check for proofs), `generate(rand) → { prompt, answer, solution, … }` (optional: 'New numbers' variants).
  A written answer that isn't a proof names itself: `{ type: 'proof', noun: 'setup' }` → "Your setup", "Compare
  with a model setup", "Check your setup: does it…".
- `explain`: `points: [md]` (the key ideas; the public self-check list, never sent to the tutor).
- `lab`: a calculator from the hub's lab (`<hub>/lab/`, loaded on demand) as a guided exercise. `prompt` says what
  the tool is and why it is here (1–2 sentences); the card then shows a worked example on the tool and "Your turn".
  ```js
  { id, kind: 'lab', title, say?, prompt,
    tool: 'flux',                          // a lab tool id (lab/src/tools/index.js)
    hide?: ['ambient', 'presets'],         // field names to hide; 'presets' = the preset chips, 'notes' = the notes
    example: { values, params?,            // form.load() input: raw field text ({ F: ['x','y','z'], flip: false })
               steps?: [{ note: md, values?, params? }] },   // "Next" loads each step on top of the ones before
    task?: { prompt: md,                   // what to do, concretely
             start?: { values, params? },  // loaded (on top of the example's last step) when the task opens
             check(snap, h) → true | false | 'why not' | { ok, why? },
             hint?: md, solution?: { values, params?, note: md }, success?: md } }
  ```
  `snap` = the tool's `page.snapshot()`: `{ values, params, results }` (`results` = what the tool publishes; each
  tool lists its keys in its header comment as `Published: …`, and `results.error` is set when inputs don't parse).
  `h` = `{ near(a, b, tol = 1e-6 relative), num(text), sameExpr(text, expected, vars) }` (lab/src/math/check.js;
  `a`/`b` may be typed text like `'pi/2'`). The check runs on every change; a string or `why` is shown as "not
  yet" only once the learner changed something; a check that throws counts as not yet. "Show me" loads `solution`
  and shows its note. Without `task` the beat is explore-only and `ready` at once.

### Answer specs (src/core/answer.js)

`check(spec, response) → { ok, why?, wrongAt? }`; `answerTex(spec)` is the "show answer" TeX. Exact types:
`number` (fractions, decimals; `tol`), `vector`, `matrix` (`free`), `basis`, `span`, `solution`, `text` (`accept`),
`choice`, `multi`, `set`, `proof` (never graded). Fractions stay exact Fracs (core/frac.js) wherever the spec holds
plain numbers.

Calculus types take typed expressions, read by `core/expr.js` (`parse(text, { vars })`, `evaluate`, `compile`,
`toTex`; no eval): numbers, declared variables (Greek letters spelled out or typed: θ = `theta`), `pi`/π, `e`,
`+ - * / ^`, implicit products (`2x`, `xy`, `3sin(x)`), sin … arctan, sinh/cosh/tanh, exp, ln, log, sqrt, abs,
unicode (−, ·, √, ², π) and LaTeX-ish input (`\frac{1}{2}`, `\sqrt{2}`, `x^{2}`). Equivalence is numeric at 12
seeded points of the domain (relative and absolute tolerance; points where the expected answer is undefined are
skipped):

- `{ type: 'number', value: '15pi/8' }`: exact symbolic values (`'4sqrt(2)/3'`, `'(e^2-1)/2'`, `'ln 2'`) or a computed
  float; any equal expression passes.
- Decimals follow exam rules in every number-valued answer (`number`, numeric `vector` / `point` / `points`): a key
  that is a terminating decimal or integer (`3/4`, `0.125`, `7`) takes equal decimals; any other key (`4/3`, `15pi/8`,
  a computed float) does not, and a decimal that is right to its shown digits gets "That's the right value as a
  decimal. Give it exactly …". `approx: true` accepts such decimals (≥ 3 significant digits); `tol: ε` accepts
  anything within ε. (`exact: true` is the default and may be left out.) Inputs for such keys say so up front
  (`wantsExact(spec)`): placeholder "exact value, e.g. 3π/2 or √2" (cells: "exact"; blanks inside TeX: the echo line).
- `{ type: 'expr', value: 'x^2 y + 3', vars: ['x', 'y'], domain?, upToConstant? }`: `domain` `[lo, hi]` or
  `{ x: [lo, hi] }` (default [-2.5, 2.5]); without vars it is a number, with an array value a vector.
- `{ type: 'vector', value: ['2x', 'y^2', '0'], vars, parallel?, unit? }`: expression components (also with
  `vars: []`); typed per cell or as `<a, b, c>`; `parallel` accepts any nonzero multiple, `unit` wants length 1.
- `{ type: 'point', value: ['0', 'pi'] }`; `{ type: 'points', value: [['0', '0'], ['1', '1']] }` (unordered).
- `{ type: 'equation', value: 'x + 2y - z = 4', vars }`: the same equation up to a nonzero multiple of lhs − rhs.
- `{ type: 'line', point: [1, 2, 3], dir: [2, 0, -1], param? }`: any parametrization of the same line.
- `{ type: 'matrix', value: [['2x', '1'], …], vars }`: expression cells (Df, Jacobians, Hessians).

`why` names the near miss: the sign, a constant factor, an additive constant, the right normal but the wrong
constant, the right direction through the wrong point. These inputs use a text keyboard, phone keys (^ ( ) √ π /)
and a live KaTeX "Reads …" echo of how the input was read (`previewTex(spec, text)`). `core/calc.js` computes keys
and figures (integrate/integrate2/integrate3, diff, partial, gradient, hessian, jacobian, newton, bisect, newtonN,
arcLength, line/surface integrals, flux, marchingSquares, vec helpers, texNum, texVec): see its header.

## Progress (src/progress/store.js)

localStorage, namespace = course slug. Only the three `.v1` keys are synced by the tutor:

- `<ns>.progress.v1` `{ "<lecture>.<beat>": bool }`: correctness; true never downgrades.
- `<ns>.visited.v1` `{ "<lecture>": ms }`.
- `<ns>.attempts.v1` `{ key: { …, at } }`, merged per key by newest `at`:
  - `pos:<lecture>` `{ beat, step, furthest, done, total, title, seen: [beat index] }`; `done` = every beat seen and
    the end reached.
  - `q:<lecture>/<beat>` (try, blanks) `{ value, results, ok, revealed, tries, hint? }`.
  - `lab:<lecture>/<beat>` `{ phase: 'example'|'task', step, values, params, ok, revealed, hint, edited }`
    (`values` / `params` are the learner's own task state, restored on reload). Progress: `mark(id, true)` when the
    check passes live, `mark(id, false)` when "Show me" is used before solving.
  - `wo:<lecture>/<beat>` `{ status: 'open'|'solved'|'banked'|'revealed', answer, work, hintsShown, verdict,
    feedback, verdictFor, seed, rubric: [bool], tries, chat: { kind: 'grade'|'help', thread, since, turns, log },
    everSolved, bankedAt, lastCheck: { ok, why, wrongAt } }`. `everSolved` survives 'New numbers'. `verdict` is the
    newest grade (`verdictFor`: the tutor reply that gave it); `log` entries of a grading carry their `verdict`.
  - `cp:<lecture>/<beat>` `{ status: 'open'|'talking'|'passed', text, thread, since, turns, log: [{ role, text,
    error }], later, compared, checks: [bool], tutorPassed }` (`log`: the inline conversation's finished messages,
    capped; `tutorPassed`: the tutor passed it, as opposed to the written self-check).
  - `wo:`, `cp:` and `pt:` records also carry `queued` and `returned` ("Queued tutor checks").
- `<ns>.prefs` `{ rate, captions, sound, autoAdvance }`: device-only.

```js
const store = new Store('matrix');     // one instance per namespace
store.mark(id, ok); store.correct(id) → true | false | undefined
store.visit(lectureId); store.visited(lectureId) → ms | undefined
store.get(key) → object | null; store.put(key, patch)   // shallow merge, sets `at`, debounced write (≤ 300 ms)
store.entries(prefix) → [[key, value]]; store.flush()
store.onChange(fn) → unsubscribe       // fn({ areas }) after another tab or the tutor sync changed data
store.prefs(); store.setPrefs(patch)
```

Writes re-read and merge areas changed elsewhere first (true wins, newest `at` wins). Drafts never write `status`.

`bankItems(store, course?)` (pages/bank-items.js) is the one definition of "in the bank": workouts with status `banked`,
checkpoints not passed that are `later` or `talking`, and every `wo:` / `cp:` / `pt:` record with a tutor check queued or
come back unread (`queued` / `returned`, whatever its status; lecture `review` for the final review's, kept when the
course has a review); with `course`, unknown lectures are dropped. `inBank(kind, record)` is the same test for one
record. Home, the end card and `#/bank` all count with it.

## Interludes (src/interlude/index.js)

`renderInterlude(beat, ctx) → { node, ready: Promise<void>, destroy() }`; `ready` resolves when the learner may go
on; `destroy()` stops tutor watchers / grading and releases figure stages.

ctx: `{ store, course, lecture, beat, key, id, source?, bridge, onDone(), speak?(text), inLecture?, inBank?, inReview? }`.
`key` = `<lecture>/<beat>`, `id` = `<lecture>.<beat>` (derived when missing; course / lecture may be objects or
ids). `source` is the module the tutor reads for the beat (default `<course>/lectures/<lecture>.js`). `bridge` is the
tutor bridge or null. `onDone()` fires on a live completion (not on restore). `inLecture` (set by the player),
`inBank` (set by the bank) and `inReview` (set by the review page) hide the card's own 'Skip for now'; `inBank` and
`inReview` also hide 'remind me later'. All inputs restore from the store and save as the learner types.

The player shows the interlude in place of the stage with a gate: **Continue** (active once `ready`), plus **Skip**
for try/blanks/lab and **Bank it, go on** for workouts. In private mode (bridge present) an explain checkpoint locks
Continue until it is passed with the tutor or deferred ('remind me later', which puts it in the bank); publicly it
is a written self-check against `points`. A lab exercise with a task holds Continue (and stepping on, `p.locked`)
until it is solved or shown; its Skip goes on without it. Solved labs count as practice answered (home, outline, end
card).

## Tutor bridge (private side)

`getBridge()` (src/tutor/detect.js, cached) → null unless `window.__tutor.live` is set, then imports
`<__tutor.root>lectern-tutor/bridge.js` (null on failure). Every AI feature runs **inline**, in the lecture: each
card conversation is a thread of the tutor's own card chat, never shown in the tutor panel, and the bridge never
opens the panel (only `open()` does, on the learner's request). API (details in lectern-tutor/bridge.js):

```js
bridge.open() → boolean                 // the tutor panel
bridge.reveal() → boolean               // scrolls to the newest figure the tutor drew on the page
bridge.conversation({ kind: 'explain'|'grade'|'help'|'ask', context, saved, onUpdate, onMark }) → {
  start({ spoken, images }), reply(text, { spoken, images }), retry(), stop(), close()   // → Promise<{ ok, error }>
}
  // onUpdate({ status: 'idle'|'sending'|'waiting'|'writing'|'ready'|'busy'|'error', activity, messages:
  //   [{ id, role: 'tutor'|'learner', text, images?, done, error, effects, verdict? }], images, passed,
  //   verdict, verdictAt, feedback, error, retry, thread, since, turns }); onMark({ thread, since, turns }) →
  //   store it, pass it back as `saved`. `images`: thumbnails (data URLs) of the images sent with the first message
  //   (view) or a follow-up (message). Grading: every tutor reply carries its own `verdict`; the view's `verdict` is
  //   the newest (`verdictAt`: that reply's id), so a follow-up that re-grades the answer moves it.
bridge.images                           // optional: { max, prepare(blob) → Promise<{ data, mimeType, thumb }> }
  //   a picture made ready to send (downscaled, with a thumbnail); rejects with a learner-facing message
bridge.voice                            // dictation and spoken replies through the tutor
  .stt, .tts                            // set up on the tutor (false until known)
  .subscribe(fn) → unsubscribe          // fn() on any change below
  .auto (get/set)                       // read new replies aloud as they stream (kept per device)
  .unlock()                             // inside a tap that can lead to speech (iOS)
  .follow(key, text, done), .say(key, text), .stop(), .reading   // read a streaming / finished reply; the key read
  .record({ onUpdate }) → { finish(), cancel() }, .recording     // onUpdate({ phase: 'starting'|'listening'|
                                        //   'transcribing'|'done'|'error'|'cancelled', seconds, levels, quiet, words, text, error })
```

Speaking or recording fires `learn:pause-narration` (the player pauses); the player's `narration` event with
`playing` stops the reading.

`src/tutor/thread.js` `tutorThread({ bridge, kind, context, saved, lead, badge, placeholder, background, onView, onSave })`
renders a conversation inside a card (`background`: off-screen, for the queue runner: no scrolling, focus, announcing or
reading aloud; streaming Markdown + math, Stop, errors with Try again, a reply box, a polite
live region). Explain-back runs its whole conversation in the checkpoint card (stored in `cp:` as `thread`,
`since`, `turns`, `log`); a workout shows grading (each reply's verdict chip, follow-up questions, the newest verdict
applied to the card) or help (a guided conversation) above its buttons (stored in `wo:` as `chat`); the player's
**Ask** button (private only) opens `section.lx-ask-box` under the caption for the slide and step on screen.

Voice (`src/tutor/voice.js`, shown only when the tutor reports it): a mic beside every tutor reply box, the Ask box's
question and the explain / workout text boxes (**Speak**: hold to talk or tap to talk hands-free; a recording row
shows the level, the time and the words heard so far; the transcription lands in the box and goes out marked as
spoken), **Read replies aloud** (reply box and status line: replies arriving while it is on are read as they stream,
and a dictated reply is then sent at once, a spoken conversation) and a play button on each finished reply.

Images (`src/tutor/attach.js`, shown only when the bridge has `images`): every tutor reply box, the Ask box's
question and the workout's proof / work box take images, pasted, dropped or picked with an attach button (**Add a
photo** in the workout; a phone offers its camera). Thumbnails wait with a remove button and go out with the message
(a reply may then have no text); a workout's photos stay attached and go with every grading and help request of the
card until removed (memory only, not stored). Sent images show as thumbnails under their message. Every reply box but
a workout's, and the Ask box, also have **Draw**: a sketch pad (not kept) whose drawing joins the attached images.

Paper (`src/interlude/paper.js` over the shared ink library in `vendor/ink/`, a copy of
github.com/Somebody32x2/ink's `src/`: change it there and copy it over; public and private): squared pages to write
on with a stylus (S Pen, Apple Pencil),
a finger or a mouse, with the problem (its title, prompt and figure; interlude/material.js) printed at the top of the
first page, under the ink and never erased: rendered ONCE into a picture kept in the paper's document (the ink
library's page `bg`; paper.js materialPicture, in a print theme, 2×), so the laptop, the desk and every other device
draw the same pixels and ink lines up with the problem everywhere; the tutor's images of the paper show it too. A workout has **Work on paper** (open by itself on a device where a stylus has drawn, or when
the card has kept pages); a try card with a typed answer has **Scratch paper**. The stylus always draws and its side
button (or eraser end, or the right mouse button) erases whole strokes while held; a finger draws until a stylus has
been seen, then scrolls, and touches while the stylus is near are the palm (the hand button switches fingers to
drawing). In a card the toolbar is short (pen, eraser, undo, redo, full screen); full screen shows the problem above
the pages and every tool: highlighter, lasso (move, resize, delete, duplicate, recolor), 5 colors, 3 sizes, zoom 50–400 %
(pinch, Ctrl + wheel, buttons; a finger pans with momentum; two / three fingers tapped undo / redo), squared, lined or
plain paper (Back, Escape or Done leave it). A pen held still at the end of a stroke snaps it to the shape it was drawn
as (a straight line, circle, ellipse, rectangle, triangle or four-sided figure; anything else stays as drawn), which
follows the pen until it lifts; one undo brings back the stroke as drawn.
More pages; a page grows as you near its bottom. Pages are kept per card on the device (IndexedDB `lectern-paper`, key
`<course>:wo:<key>` / `<course>:q:<key>`) and, in private mode, on the tutor as ink document
`paper/<course>/wo|q/<key>`, synced live between devices (the device copy is the sync cache, so paper drawn offline
goes up later); cleared by **New numbers**. In private mode, opening a card's paper on a device without a stylus
(the laptop) also puts it on the tutor's desk (`_tutor/desk`): the tablet's pages switch to `desk/` (the tutor's
state shim), which shows that paper in full screen with the problem above it, live both ways (never from the Learn
app, nor from the practice view on a tablet, which shows its paper itself). In private mode a workout's
pages with ink go to the tutor first among the images of grading and help (cropped to the ink, tall pages cut
between lines, PNG on white; the context's `paper` says how many, prompts.js tells the tutor they are handwritten),
and again with any follow-up after they changed. Ink on the paper is enough to ask for grading.

Links (`src/tutor/links.js`): tutor replies render Markdown links (`md(text, { link: tutorLink })`). The tutor
links a slide as `lecture:<course>/<lecture>[/<beat>[/<step>]]`, which opens it (a hash change when it is this
course, else the sibling course's page; a slide without a step at step 1, drawn); `http(s)` links open in a new
tab; anything else shows as plain text.

## Queued tutor checks (src/tutor/queue.js)

AI checks never have to wait for the network, and are never the only check: every card keeps its references (hints,
the model solution, the rubric or key ideas) for a self-check. When the tutor can't be reached they can be queued
and go out later by themselves.

- **When.** `tutorMode()` (tutor/detect.js) is `'public'` (no `window.__tutor`: nothing is queued, nothing shown),
  `'offline'` (a private page the service worker answered from its cache: no bridge) or `'live'`. Offline the cards
  offer the queue in place of the AI action; live, a request that fails for want of a network (`networkFailure(view)`:
  an `error` view with no thread) offers it under the card ("The tutor can't be reached right now").
  - Workout: **Grade when back online** (after the hints and the model solution); Help me through it is
    interactive, hidden offline, never queued.
  - Explain-back: offline the card runs the public written self-check (which passes it and unlocks the lecture),
    plus **Send it to the tutor when back online**.
  - Practice view (`practice/tutor.js`, `queue: true` by default): Check my working and Ask a question open their
    composer as usual (the paper as one attachment that can be taken off; no photos), and its send queues it.
- **Record** (the card's own synced record, so it survives reloads and follows the learner across devices):
  `queued: { kind: 'grade'|'explain'|'practice'|'practice-chat', at, id, device, claim: { by, at } | null, tries,
  paper? }` plus, for the practice view, `text` (note or question), `withQuestion`, `answer` (what the card had:
  `{ answered, right, text }`) and `order` (the choices as shown). The answer, work and explanation are read from the
  record when it is sent, the paper as it is then (synced through the tutor); photos are memory-only and never wait
  (the card says so). `returned: { kind, at, verdict?, passed?, error? }` is set when a check sent in the background
  came back (or was given up after `MAX_TRIES` refusals), and cleared when the card is shown.
- **UI.** The card shows the queued state where the reply will be (`tutor/queued-view.js` `queuedBox`: queued with
  Cancel, sending, or the offer), the top bar a status link to `#/bank` while checks wait or have come back
  ("2 checks queued for the tutor", "Sending to the tutor…", "2 checks came back"; app.js), and the bank lists them
  (row: queued / sending / the tutor replied with its verdict; opening it shows the card with its thread, practice
  questions as their prompt with the practice view's tools). A result shows in the card as a normal thread with its
  verdict; a verdict is applied as when asked live (a correct one solves the workout, a pass passes the checkpoint;
  a self-checked checkpoint keeps the conversation open until the tutor passes it).
- **Sending.** One at a time, never twice. A card with a bridge that shows a queued check sends it itself through its
  own code path (as if the button was pressed: context, paper images), after `claim(store, key, token, source)` and
  `confirmClaim` (the claim is flushed, left `CONFIRM_MS` for the tutor's state sync to merge the devices' copies,
  re-read and checked to be still its own); the thread's first mark clears `queued`, so a reload resumes the thread
  instead of resending. A claim older than `CLAIM_TTL` is taken as abandoned. On a live page the runner
  (`queueRunner(store, bridge)`, one per store; app.js registers `wo:` / `cp:` / `pt:` mounts through
  `tutor/queue-mount.js startCourseQueue`, the practice view registers `pt:` for its bank on any site) picks the oldest
  claimable check (`pickNext`; one with paper queued on another device waits `PAPER_GRACE` for that ink), mounts its
  card off-screen (`.lx-queue-host`, inert) with `ctx.sendQueued(result)` / practiceTools `sendQueued`, waits for
  `{ ok } | { offline } | { skipped }` (at most `REPLY_WAIT`), destroys it and goes on; it stops on `offline`. Cards on
  screen hold their key (`hold`), so the runner leaves them alone and nudges them instead. It runs on load, on
  `online`, when something is queued, when the store changes from elsewhere, when the page is shown again, and after a
  backoff while checks wait. Page-local events (`emitQueue` / `onQueue`: queued, cancel, claim, sent, done, released,
  seen, nudge, running, idle) keep the cards, the bank and the status line in step.
- **Offline writes.** With no state shim on an offline page, detect.js adds every synced key the page writes to the
  shim's `_tutor.pending` list, so the next live page pushes it (merged by the tutor) instead of overwriting it with
  the server's older copy: the queue (and all other offline progress) survives coming back online.

## Player and routes

`boot(course)` (src/app.js) routes on the hash:
`#/` home (`#/u/<n>`: scrolled to unit n) · `#/l/<lecture>` (resumes) · `#/l/<lecture>/<beat>` (also `/end`) · `#/l/<lecture>/<beat>/<step>`
(step from 1: that step shown, paused; the tutor's slide links) · `#/bank` · `#/review[/<topic or section>]` (the final
review in the practice view, when the course has one; a topic starts a deck on it) · `#/kit` (every viz demo and interlude sample, in-memory store) · `#/audit[/<lecture>]` (dev
layout audit, not linked; report in `window.__audit`).

- Lecture page: `<article class="page">` → `<figure class="lx-figure">` with `h2.fig-title`, `.lx-screen` (stage,
  interlude, title or end card) and `.player` (`.caption`, `.count`); the tutor overlay reads these.
- Control bar `body > .tts-bar`: previous, play/pause, next, beat scrubber, speed, captions, sound, outline.
- Window events: dispatches `narration` `{ detail: { playing, gated } }`; pauses on `learn:pause-narration`.
- Saves `pos:` on every step; restores paused.

**Narration:** `audio/index.json` `{ lectures: { <lecture id>: voice }, clips: { <clipKey>: seconds } }`, clip
`audio/<clipKey(voice, say)>.mp3` in the lecture's voice (lectern/tts/voices.mjs picks it; a re-recorded lecture gets
a new voice, so new clip names). A lecture with a voice plays its clips, and uses timed captions for a step whose
clip is missing (never a second voice). Only a lecture without a voice uses the browser's speechSynthesis (falling
back to timed captions). Sound off is always timed captions.

## Scene player (src/scene-player.js)

`new Player(host, { frames, view: { height } })` draws the tutor's `show_scene` figures on a lectern stage; frames
are plain JSON (`{ caption, objects: [{ id, kind, … }] }`), each the complete picture. Format: the module header and
`docs/scene-player.md`. The tutor maps both subjects to it (`players` in its config).
