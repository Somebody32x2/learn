# Calculus III authoring notes

What a `calc3/` lecture author needs beyond `lectern/AUTHORING.md`, `lectern/CONTRACT.md` and `calc3/PLAN.md`.
Component references: `lectern/docs/viz-calc3d.md` (3D), `lectern/docs/viz-calc2d.md` (2D), `viz-common.md`.

## 3D scenes (from the pilot `lectures/slices.js`)

### Imports and data

```js
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { bisect, linspace, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';   // presets (P.sphere, P.cone, …): Node-safe to import
```

Type every function **once**, as text, and let `expr.js` give you both the callable and the TeX. The surface on
stage, the formula beside it and the answer key then cannot drift apart:

```js
function fn(text, vars = ['x', 'y']) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));   // 'x^{2} + 3 y^{2}'
  return g;
}
const BOWL3 = fn('x^2 + 3y^2');
const KY = BOWL3(0, 1);                                    // the coefficient the x = 0 slice shows: z = 3y^2
const A4 = bisect((x) => BOWL3(x, 0) - 4, 0, 10);          // where the level z = 4 crosses the x-axis
assert(SAMPLES.every((y) => near(BOWL3(0, y), KY * y * y)), 'x = 0 slice');   // throw at import if a claim is false
```

Derived shapes come from the same source too: a level surface `z − x² − y² = c` is the graph
`(x, y) => c - PAR(x, y, 0)`, radii are `bisect` roots, typed-answer keys are checked by substituting them back
(`F8(key8(y), y) === 2`). Format with `texNum` (it snaps `1.9999999999` and `2/√3` to clean TeX).

### Camera conventions that read well

| view | `sp.rotate(yaw, pitch)` | use |
| --- | --- | --- |
| default | `-35, 20` (space3d's default) | building, growing, orbiting |
| down the z-axis | `90, 89` | contour maps: x right, y up, exactly like a 2D plane |
| along the x-axis | `0, 4` | an x-slice seen flat (the yz-plane): z = 3y² looks like its 2D graph |
| along the y-axis | `90, 0` | a y-slice seen flat (the xz-plane) |
| from above at an angle | `-35, 50` | reading a stack of horizontal slices (hyperbolas, ellipses) |

- Axes fade out by themselves as they turn end-on (no stray "z" in the middle of a contour map).
- Keep the constants at the top (`const CAM = [-35, 20]; const TOP = [90, 89];`) and return to `CAM` before the
  surface grows: the reveal reads best from the default view.
- A camera move is its own beat of attention: `await sp.rotate(0, 4, { duration: 1400 })`, *then* draw the trace,
  then rotate back. Rotating while drawing hides both.
- End a beat with `await sp.orbit(45–70, 4000–5500)` as the last line of the last step (the voice is still talking).
  Two spaces orbit together with `s.all(a.orbit(45, 4000), b.orbit(45, 4000))`. Never orbit during a computation.
- Orbit end states are what seeking lands on: after a 90° orbit the x-axis may point at the stage's bottom edge
  (see layout). 60–70° from the default is the safest end view for a single surface.

### Layout recipes (960 × 600)

- **Formulas left, 3D right.** Left column anchored at its left edge, not centered (centered rows of different
  widths look ragged): `s.tex(t, { x: 45–50, y, size: 34–36, anchor: [0, 0.5] })`, rows 58–70 apart from y ≈ 165,
  a hero line at y ≈ 85 (size 44–46). Space at `x: 650–690, y: 285–315, size: 400–440`. Rows up to ~400 px wide fit.
- **`size` is the longest axis** of the box after `aspect`. A tall z-range (a bowl up to z = 5.6) makes a tall
  picture: shrink `size`, not the range.
- **The x-axis label is the usual audit failure.** It points toward the viewer, down-left, and lands near
  `y + 0.6·size`; keep that under ~540 (e.g. `y: 285, size: 420`). Check the end of every orbit.
- **Two spaces side by side** (two contour maps, bowl vs dome): `x: 245` and `715`, `size ≤ 300`, `y ≈ 285`,
  `aspect: 'cube'` so both boxes are the same shape whatever their ranges (a cone over ±4 next to a bowl over ±2).
  Titles at the top (`y: 52, size: 32`), captions at the bottom (`y: 552, size: 30`). A space's footprint (what the
  audit sees) is its whole drawn area incl. the floor grid, so a stamp between two spaces always overlaps: put it
  below them (`y: 525, size: 28`).
- **Three panels**: `x: 185 / 480 / 775, size: 240`, captions at `y: 495`. A floor grid widens the footprint;
  `x: 170, size: 270` already touched the left margin.
- **A 2D map exactly over a 3D floor** (crossfade from the top view to a clean plane with grid): measure the space
  at the top camera, then restore it (scene() runs instantly, nothing animates):
  ```js
  function planeOverFloor(s, sp, R) {
    const keep = [sp.yaw, sp.pitch];
    sp.setCamera(90, 89);
    const [cx, cy] = sp.toStage([0, 0, 0]);
    const [ex] = sp.toStage([R, 0, 0]);
    sp.setCamera(...keep);
    const w = 2 * (ex - cx);
    return s.plane({ x: cx, y: cy, width: w, height: w, range: [-R, R, -R, R], names: ['x', 'y'], labels: false, visible: false });
  }
  ```
  Give the 2D contours the 3D ramp so colours don't jump: `p.contours(f, levels, { labels: true,
  colors: [C.blue, C.teal, C.green, C.yellow, C.orange] })` (5 levels = the 5 stops of colour-by-height). Then
  `s.all(sp.fadeOut(), p.fadeIn({ shift: [0, 0] }))`.

### Choreography that worked

- **Slice plane + trace as two objects.** `sp.slicePlane({ axis, value, color })` and `S.sliceCurve(axis, value,
  { color })` separately (not `S.slice`) so the plane can fade in first and the trace draw second. Slide both with
  the same duration: `s.all(P.moveTo(2, { duration: 1300 }), T.moveTo(2, { duration: 1300 }))`.
- **Leave copies behind.** Pre-create hidden traces at each stop (`S.sliceCurve('z', c, { visible: false })`) and
  `show()` one when the moving trace arrives; the slices accumulate into a wireframe, then `S.grow()` fills it in.
- **Draw slices before the surface exists.** Traces of a `visible: false` surface draw fine.
- **A trace through a vertex is empty** (z = 0 on a bowl): show a `sp.point` there instead.
- **Flat curve flies into space:** draw the slice in a 2D side panel (`p.graph`), then
  `await S.sliceCurve('x', 1).flyFrom(o.flat, { duration: 1200 })` (source stays; `fadeSource: true` to fade it).
- **Contour maps:** `S.contours(levels, { labels: true })` → `draw({ lag: 250 })` on the surface → `drop()` to the
  floor while `S.setOpacity(0.12)` → `sp.rotate(90, 89)`. For a beat that *opens* on a map, create them
  `{ dropped: true }` in a space built with `yaw: 90, pitch: 89`, then `rotate(-35, 20)` + `raise()` + `S.grow()`.
- **Nested level surfaces:** peel the quarter facing the default camera, `P.sphere({ r, theta: [Math.PI / 2, 2 * Math.PI] })`,
  opacities 0.95 / 0.5 / 0.28 from inside out. Label each with a dot + `label3d(p, tex, { anchor: 'right',
  backing: true })` grouped in `sp.group3d()`, at staggered points of the cut edge so nested labels don't stack.
- **Labels over a surface need `backing: true`** (a stage-coloured halo); contour labels have it by default.
- **Don't let a level sit on the domain's rim:** marching squares drops it. Pad the domain (`{ disk: R + 0.08 }`).
  Likewise keep slice values off the domain edges (a trace at x = 2 on a [-2, 2] domain doubles the outline).

### Colours in 3D (pilot's reading of the PLAN, please keep consistent)

Colour a slice by the variable that **moves along the curve**: a slice `x = c` is a curve in y → teal; a slice
`y = c` is a curve in x → orange (this matches `f_x` orange / `f_y` teal in `partials`). Horizontal slices and
level curves: blue, or the height ramp when the surface is coloured by height. Note: PLAN § 3 beat 1 says the x = 0
slice is orange; the pilot uses teal there for consistency with beat 4 and `partials`.

### Drag-to-orbit moments

Nothing to code: every `space3d` can be turned by the learner whenever narration is paused, and in interlude
figures (no clock running). Make it worth doing:
- Give `try` beats a real 3D figure (the surface plus the slicing plane, *without* the answer drawn): the learner
  turns it to see the cut. Figures render at ≈ 0.54 scale: `size: 500–520`, labels `size: 40`.
- End scene beats in a still, readable view (not mid-orbit edge-on); a paused learner will grab it.
- Don't set `interactive: false` unless two spaces overlap.

### Performance

- One canvas per space; three spaces in a beat played fine. Surfaces `res ≤ 32` (graph default 32; sphere preset
  pass `res: [32, 18]`), mesh lines 6–8. Hidden objects still cost sampling at creation, not per frame.
- `Trace`/`Contours` recompute on every morph and slide (fine at these sizes); avoid > 6 moving traces at once.
- Headless Chromium runs the clock ~8× slow: check end states by keyboard stepping (→) and `#/audit/<id>`, timing in
  a real browser.

### Pitfalls I hit

1. `#/audit` checks scene beats only. Open every interlude at 390 px too (`#/l/<id>/<beat>`): figure labels, chips,
   long prompts.
2. `sp.draw()` on a `visible: false` space sets it visible and grows the axes; objects keep their own visibility.
3. `mesh.setOpacity(a)` animates face translucency; `fadeOut()` the whole object.
4. Stage text over a space's footprint counts as an overlap only for blocks (stamps, cards); text labels are fine
   unless they collide with axis names. The axis names move with the camera: re-check after orbits.

### Skeleton of one 3D beat

```js
{
  id: 'slicing-idea',
  title: 'Reduce a dimension, then rebuild',
  scene(s) {
    const sp = s.space3d({ x: 650, y: 285, size: 420, range: [[-2, 2], [-1.6, 1.6], [0, 3.4]], floor: true, visible: false });
    const S = sp.surface(BOWL3, { domain: { polar: { r: [0, rim] } }, color: C.blue, opacity: 0.55, mesh: 8, visible: false });
    const xP = sp.slicePlane({ axis: 'x', value: 0, color: C.teal, visible: false });
    const xT = S.sliceCurve('x', 0, { color: C.teal, visible: false });
    const hero = s.tex(`z = ${BOWL3.tex}`, { x: 50, y: 95, size: 46, anchor: [0, 0.5], visible: false });
    const row = s.tex(`\\col{teal}{x = 0}:\\ \\ z = ${texNum(KY)}y^2`, { x: 50, y: 200, size: 36, anchor: [0, 0.5], visible: false });
    return { sp, S, xP, xT, hero, row };
  },
  steps: [
    { say: 'We slice it: cut it with a plane and draw the curve where they meet.',
      do: async (s, o) => { await s.all(o.sp.draw(), o.hero.write()); await o.xP.fadeIn({ shift: [0, 0] }); } },
    { say: 'The slice $x = 0${x equals zero} leaves $z = 3y^2${z equals three y squared}: a parabola in the yz-plane.',
      do: async (s, o) => {
        await s.all(o.sp.rotate(0, 4, { duration: 1400 }), o.row.write());   // look along x: the slice is flat
        await o.xT.draw({ duration: 1200 });
        await o.sp.rotate(-35, 20, { duration: 1400 });
      } },
    { say: 'Fit the slices together and the bowl appears.',
      do: async (s, o) => { await s.all(o.xP.fadeOut(), o.S.grow({ duration: 1600 })); await o.sp.orbit(70, 5000); } },
  ],
}
```

## 2D scenes, regions and typed answers (from the pilot `lectures/double-general.js`)

### Imports and data

```js
import { C } from '../../lectern/src/core/stage.js';
import { integrate, integrate2, bisect, texNum } from '../../lectern/src/core/calc.js';
import { compile } from '../../lectern/src/core/expr.js';
```

Every number on stage, in prompts and in answer keys is computed at module top level, and every closed form the
narration speaks is **checked** against the computation, so a typo throws when the module loads (the tests import it):

```js
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function agree(f, g, pts, what) { for (const x of pts) if (!close(f(x), g(x))) throw new Error(`${what} disagrees at ${x}`); }
function keyed(text, value, what) { if (!close(compile(text)(), value)) throw new Error(what); return text; }

const LENS_I = integrate2((x, y) => x * y, 0, 1, (x) => x * x, (x) => x);          // ∫0^1 ∫x²^x xy dy dx
const LENS_II = integrate2((y, x) => x * y, 0, 1, (y) => y, Math.sqrt);           // the other order: same value
agree((x) => integrate((y) => x * y, x * x, x), (x) => (x ** 3 - x ** 5) / 2, PTS, 'inner dy');  // the scratch line
keyed('(1 - cos(1))/2', integrate2((y, x) => Math.sin(y * y), 0, 1, 0, (y) => y), 'switch');    // the spoken answer
const B = bisect((x) => x * x - 2 * x, 1, 3);                                     // where the curves meet
```

- `integrate2(f, a, b, lo, hi)` integrates **f's second argument first**. For dx dy order write `f = (y, x) => …`
  with `lo, hi` functions of y. Intersection points come from `bisect`, never typed.
- `texNum(v)` for stage/prompt TeX (fractions, multiples of π, √k, e). For a **typed** key that is a fraction use the
  text form `'4/3'` (a `ratText(x)` helper: smallest p/q with q ≤ 64, throw otherwise); `String(bisect(…))` gives
  `'2.0000000000001'`, which the exact fraction path then rejects for `2`.
- Check numbers that two orders must share (`LENS_I === LENS_II`, a split region's two pieces vs the one-piece
  order, both orders with f = 1): it catches a wrong region description, not just arithmetic.

### Regions and strips: the idioms

```js
const lens = { x: [0, 1], y: [(x) => x * x, (x) => x], tex: { a: '0', b: '1', lo: 'y = x^2', hi: 'y = x' } };      // type I
const lensII = { y: [0, 1], x: [(y) => y, Math.sqrt], tex: { a: '0', b: '1', lo: 'x = y', hi: 'x = \\sqrt{y}' } }; // type II
const split = [                                                                                                   // union
  { x: [0, 1], y: [0, (x) => x], tex: { a: '0', hi: 'y = x' } },
  { x: [1, 2], y: [0, (x) => 2 - x], tex: { b: '2', hi: 'y = 2 - x' } },
];
// scene:  const p = s.plane({ …, labels: false, names: ['x', 'y'] });
//         const R = p.region(lens, { visible: false });  const st = R.strip(0.5, { visible: false });
// steps:  await p.draw(); await R.draw(); await st.draw();
//         await st.sweep(0.02, { duration: 1000 }); await st.sweep(0.98, { duration: 2600 }); await st.slideTo(0.6);
//         await R.switchTo(lensII); await R.activeStrip.sweep(0.7, { duration: 1400 });
```

- Keep the spec objects at module top level: the same object feeds the region, the next beat's `scene()` (rebuild
  the previous end state), the summary thumbnails and the interlude figure.
- **Limit labels replace tick labels.** While a strip shows, its `tex.a/b` labels sit on the axis row and the
  plane's tick numbers under them are hidden (restored when the strip fades). `labels: false` on the plane is no
  longer required, but it still reads cleaner when the limits are the only numbers that matter. Keep them short
  (`'0'`, `'1'`, `'-1'`), not `'y = 0'` (type II labels sit left of the region, next to left-column text).
- Leave `tex.lo` out when the strip starts on an axis (`y = 0` under the x-axis is clutter); leave `tex.a/b` out
  when the outer limits already show in the formula (disk: the dashed limit lines still draw).
- Colours: the component's own `loColor` green / `hiColor` red (where the strip enters / leaves). Colour the inner
  limits in your TeX the same way: `\int_{\col{green}{x^2}}^{\col{red}{x}}`, and ring them (`s.ring([tex, 'lo'])`
  with `\part{lo}{…}`). The strip itself stays yellow (the representative element).
- **"Two formulas, so split"**: draw the region as the union in the bad order, sweep the strip across the break and
  draw `p.line({ through: [1, 0], dir: [0, 1] }, { color: C.yellow, dash: true })` at it; the lo/hi label swaps
  formula by itself when the strip crosses into the next piece. Then `switchTo` the one-piece order.
- **End a sweep where the labels are readable**, not at the region's tip (labels pile up in the corner): sweep
  across, then `slideTo` back to the middle. lo/hi labels carry a soft halo and keep themselves inside the plane and
  off the region outline, but still screenshot the final position.
- **Volume picture** (a solid over the same region): `sp.solid({ domain: <the same type I spec without tex>, top })`,
  `sp.region(domain)` as the shadow, and `solid.slab('x', v, 0.08)` swept with `slab.moveTo(v1)` while the 2D strip
  `slideTo`s in step (strip at slab value + thickness/2, same duration). A camera of `yaw: 60, pitch: 22` puts x to
  the right, so the slab sweeps left to right like the strip; end with a small `orbit(-40)`.

### Layout recipes (960 × 600)

- **Picture right, work left**: plane `x: 690–730, width: 360–460`; left column centered at `x: 190–280`. A double
  integral is much wider than it looks: `\int_0^1\!\int_{x^2}^{x} f\,dy\,dx` at 40 px ≈ 270 px, with an `\iint_R f\,dA
  =` in front ≈ 470 px. Drop the left side, or move it to its own row. Rows with an integral are ~100 px tall at
  32 px: space them 90–110 apart.
- **Scratch pane + plane**: `s.scratch({ x: 40, y: 40, w: 430, h: 520 })` with a plane `x: 700, width: 380`. Five
  lines with fractions fill it; more scroll the first ones away.
- **Plane on top, formula rows below** (a split): plane `x: 480, y: 205, width: 560` over rows at `y: 425` and
  `y: 522` (size 30–32).
- **Mistake beat**: right integral at `x: 230`, arrow `420 → 510`, struck version at `x: 705` (size 44); explanation
  text `width: 800` at `y: 265`; corrected version with a 200-px thumbnail plane (`names: null`) below.
- Non-square ranges are fine: give `height` (`range: [-1, 17.5, -0.6, 2.9], width: 860, height: 460` for x up to 16).
- Interlude figures (≈ 0.54 scale): plane `width: 520–860, height: 460–540`, `labels: false`, curve labels
  `size: 54–56` placed beside the curve (`anchor: 'left' | 'below right'`), corner/point labels `size: 50`. Don't
  label anything the question asks for (no tick at the intersection the learner must find).

### TeX on stage

1. `s.scratch().add()` guesses TeX vs text: any 4-letter word outside a command (`\col{green}`!) makes it text, and
   the raw TeX shows. Always pass `{ tex: true }` for TeX lines.
2. Scratch lines (and choice labels) render in text style: `\frac` shrinks below 28 px (audit "small"). Use
   `\dfrac` in scratch lines (`tex.replaceAll('\\frac', '\\dfrac')`); `s.tex` is display style already. Avoid
   `\tfrac` on stage.
3. Choice labels holding integrals: `$\displaystyle\int_0^2\!\int_0^{2x} …$`, else the limits are tiny.
4. `defCard` bodies: inline TeX breaks at `=` inside a narrow card. Use a sentence with short math pieces.
5. In-place change of a description: `r.swap(newTex)` (`0 \le x \le 1, x \le y \le 1` becomes
   `0 \le y \le 1, 0 \le x \le y` during `switchTo`) keeps the left column short.

### Interludes with expression answers

- Bounds as typed blanks inside one TeX piece:
  ```js
  lines: [['A = ', { tex: '\\int_0^{\\blank{b}}\\!\\int_{\\blank{lo}}^{\\blank{hi}} dy\\,dx = \\blank{A}', blanks: {
    b: { answer: { type: 'number', value: ratText(B) }, hint: 'Where do the curves meet?' },
    lo: { answer: { type: 'expr', value: 'x^2', vars: ['x'] }, width: 2.6, hint: 'Where does a vertical strip enter?' },
    hi: { answer: { type: 'expr', value: '2x', vars: ['x'] }, width: 2.6 },
    A: { answer: { type: 'number', value: ratText(AREA) }, width: 2.6 } } }]],
  ```
  `width` (em) for expression blanks: 2.6 fits `x^2`, `\sqrt{x}`; numbers default to 2.2.
- **Preview**: while a typed blank or answer box has focus, one quiet "Reads …" line shows KaTeX of how the input was
  parsed (`x^2` → x², `2*x` → 2x, `(e − 1)/2` → a fraction). Unknown letters are explained right there ("I don't
  know "y" here…"), so the prompt only has to say what *kind* of thing to type: "expressions in $x$, typed like
  `3x^2`", "exact value (`e`, `sin`, `cos`, `sqrt` and fractions all work)". **Never put the answer in the typing
  example** (my first draft said "type the limits (`x^2`, `2x`)").
- What the checker says (verified in the browser): `e - 1` for `(e-1)/2` → "Off by a constant factor: yours is twice
  the answer"; `(1-e)/2` → "Check the sign"; swapped limits → plain red; `4/3` key with `1.333` → "That's the right
  value as a decimal. Give it exactly, as a fraction" (exam rules: any key that doesn't terminate, `'(e-1)/2'` too, refuses decimals unless `approx: true`). Write
  hints for the misconception, not for the message.
- Hints must not leak another blank's answer ("On $[0,2]$, $x^2 \le 2x$" gave away the bound).
- Symbolic number keys: write them the way "show answer" should display them: `'(e - 1)/2'`, `'2(1 - cos(1))'`,
  `'sin(1)/3'`, not `'1/2 * (e^1 - 1)'` (answerTex renders the key string). A generator should reduce its
  coefficient (`scaled(p, q, body)` in double-general) and `keyed()` every draw against `integrate2` of the
  *given* integral, so a wrong template can't ship.
- Workout generators (`generate(rand)`): pick a template and parameters from short lists (`rand.pick`) so every draw
  is clean by construction, and still check it numerically. The fixed problem is `item(base)` and must equal PLAN's.
- Setup-only (or sketch / explanation) workouts: `{ type: 'proof', noun: 'setup' }` with a `rubric`; the card then
  says "Your setup", "Compare with a model setup". Put the f = 1 cross-check of both orders in the solution.

### Pitfalls I hit

1. `#/audit` all zeros is not enough: screenshot each beat's last step (labels can still pile up at a region's tip),
   and interludes aren't audited at all.
2. Navigating to `#/l/<id>/<beat>` and pressing → steps instantly; → on the last step goes to the next beat. When
   scripting screenshots, press until `.count` reads `n / N`.
3. A scratch pane that scrolls hides its first line (the integral you set up). Merge steps instead.
4. Edge-case keys: `16 ** 0.25` and `bisect` results are floats; format with `texNum`, type keys with a fraction helper.

### Skeleton of one 2D region beat

```js
{
  id: 'switch',
  title: 'Switching the order',
  scene(s) {
    const given = s.tex('\\int_0^1\\!\\int_x^1 \\part{g}{\\sin(y^2)}\\,dy\\,dx', { x: 280, y: 90, size: 36, visible: false });
    const r = s.tex('0 \\le x \\le 1,\\ \\ \\col{green}{x} \\le y \\le \\col{red}{1}', { x: 280, y: 260, size: 32, visible: false });
    const p = s.plane({ x: 730, y: 300, width: 360, range: [-0.25, 1.3, -0.25, 1.3], step: 0.5, labels: false, names: ['x', 'y'], visible: false });
    const R = p.region(SW_I, { visible: false });
    const st = R.strip(0.35, { visible: false, labelSize: 30 });
    return { given, r, p, R, st };
  },
  steps: [
    { say: 'Read the region off the limits: $x${x} from zero to one, $y${y} from the line $y = x${y equals x} up to one.',
      do: async (s, o) => { await o.given.write(); await o.r.write(); await o.p.draw({ duration: 700 }); await o.R.draw(); await o.st.draw(); } },
    { say: 'Now describe it with horizontal strips: $x${x} from zero to $y${y}.',
      do: async (s, o) => {
        await o.R.switchTo(SW_II);
        await o.r.swap('0 \\le y \\le 1,\\ \\ \\col{green}{0} \\le x \\le \\col{red}{y}');
        await o.R.activeStrip.sweep(0.55, { duration: 1200 });
      } },
  ],
}
```
