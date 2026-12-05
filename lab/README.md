# Lab: calculators & explorers

Interactive calculators for every class on the hub. Each tool takes your own input (functions, surfaces, vector
fields, matrices, formulas, data) or a preset, works the answer out, draws it, and explains what it shows. Letters a
field doesn't expect (the `a` and `k` in `a sin(k x)`) become parameter sliders.

Static ES modules, no build. The tools reuse the lectern engine (`../lectern/`): its stage and 3D/2D components for
figures, its expression parser, exact fractions and linear algebra, KaTeX, and its design tokens.

```
lab/
  index.html            loads css/lab.css and src/app.js
  css/lab.css           tool page layout, form fields, results, tables (tokens only)
  css/exercise.css      a tool embedded in another page, and the guided exercise around it
  src/app.js            shell and routes: #/ (every tool by class, on the hub's board), #/c/<course>, #/t/<tool>
  src/tools/index.js    the registry: courses (with each class's chalk colour) and tools (id, course, title, blurb, lede, tags, load)
  src/tools/<id>.js     one tool: export function render(page, { tool }) → cleanup?
  src/ui.js             toolPage, Form (fields, presets, parameter sliders), Figure, results, numTex
  src/embed.js          mountTool: one tool inside another page (a lecture card)
  src/exercise.js       labExercise: worked example on a tool, then "Your turn" with a live check
  src/math/check.js     near, num, sameExpr: helpers for exercise checks
  src/math/texwrap.js   stackTex: a long worked-out formula broken one step per line for narrow panels
  src/figs.js           fitting a 3D space or 2D range around what is drawn
  src/math/sym.js       read (parse + parameters), simplify, deriv, subst, fn (fast evaluation), tex
  src/math/quad.js      composite Gauss–Legendre: gauss, gauss2, gauss3
  src/math/vcalc.js     div, curl, grad; surface patches, flux, area, circulation, closedness, enclosed
  tests/*.test.js       node:test for everything under src/math (run by the root npm test)
```

## Writing a tool

1. `src/tools/<id>.js` exports `render(page)`. `page` has `controls` (left column), `figure`, `results` and `notes`
   (right column, figure on top on phones). Return a cleanup function if you create a `Figure` (`() => fig.destroy()`).
2. Inputs go through `new Form(page.controls, { onChange: update, paramDefaults })`: `expr`, `vector`, `number`,
   `range`, `choice`, `slider`, `toggle`, `presets`, `section`, `hint`. Read values with `form.get(name)` (nodes for
   expressions, numbers for number/range fields; throws `FieldError` with a message when a field doesn't parse) and
   compile with `form.fn(name, vars)` (parameters bound). `form.bind(node)` substitutes parameter values into a node
   for symbolic work. Call `form.fire()` once at the end of `render` to draw the first state.
3. Figures: `const fig = new Figure(page.figure)`, then `fig.build((s) => { …; return { spaces: [sp] } })` on every
   update. `s` is a lectern stage (960 × 600 logical px); objects are created visible and nothing animates. Use the
   components in `../lectern/docs/` (`viz-calc3d.md` for `s.space3d`, `viz-calc2d.md` and `viz-la.md` for `s.plane`).
   Text on the stage is at least 28 px. Returning the 3D spaces keeps the learner's drag-to-orbit view across rebuilds.
4. Results: `results(page.results, rows)` with `{ label, value }` TeX rows (`big`, `note`, `tone: 'ok' | 'bad'`),
   `{ head }` and `{ text, tone }`. Format numbers with `numTex` (exact-looking form plus decimal) or `decTex`.
5. `explain(page.notes, [[title, text], …])`: two or three short notes on what the picture shows and what to try.
6. Model code (anything computed) goes in `src/math/` with tests in `tests/`; the tool file is UI only.
7. Register it in `src/tools/index.js`.

Look and wording follow the hub: warm monochrome, colour only for meaning (blue positive/out, red negative/in,
orange paths and boundaries, purple normals), no new fonts or colours, no emojis, plain sentences.

## Embedding and exercises

Any tool can run inside another page of the hub (lectern lectures use this for their `lab` interludes). Every URL is
resolved from the module, so it works from `/calc3/`, `/matrix/`, … as well as from `/lab/`. The host page needs
KaTeX and the lectern CSS (tokens, stage); `lab.css` and `exercise.css` are added once by `mountTool`. A tool with
its own stylesheet loads it with `useCss('../../css/<id>.css', import.meta.url)` (never a document-relative href).

```js
import { mountTool } from '<hub>/lab/src/embed.js';
const t = await mountTool(host, 'flux', { values, params, hide: ['ambient', 'presets'], onState: (snap) => … });
t.load({ values, params });   // set fields and sliders, then redraw
t.snapshot();                 // { values, params, results }: raw field text, sliders, what the tool published
t.destroy();
```

The embedded page has no header (`.lab-tool.is-embed`), compact boxes, and one column when its container is under
760 px wide (a container query, so a narrow card stacks even on a wide screen). `hide` takes field names, plus
`'presets'` (the preset chip rows) and `'notes'`; a section heading left with nothing visible goes too.

`labExercise(host, beat, { saved, onSave, onSolved, onReveal, onStatus }) → { ready, destroy() }` wraps a tool in a
guided exercise: an Example ↔ Your turn strip, the example's step notes ("Next" loads each step's values on top of
the previous ones), then the task prompt with Hint and "Show me". `task.check(snapshot, h)` runs on every change
(`h` = `near`, `num`, `sameExpr` from `src/math/check.js`) and returns `true | false | 'why not' | { ok, why }`;
the verdict appears under the tool's results (and, in one column, above the controls, pinned while they scroll), "not yet" only once the
learner changed something. State for `onSave` / `saved`: `{ phase, step, values, params, ok, revealed, hint, edited }`
(the learner's own values restore). `ready` resolves when solved, shown, or at once without a task. The beat shape
and the lectern side (store key, progress, the player's gate) are in `lectern/CONTRACT.md` under `lab`.

What a check can read is what the tool publishes: every tool calls `page.publish({ … })` after each compute (and
`page.publish({ error })` when inputs don't parse) and lists the keys in its header comment as `Published: …`.
