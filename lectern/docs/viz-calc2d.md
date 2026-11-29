# 2D calculus stage components (viz/fields.js)

Reference for lecture authors. `src/viz/fields.js` adds methods to every `s.plane(…)` (see `viz-la.md` for the plane
itself) and registers `s.axes(…)`. Everything here is an object *inside a plane*: clipped to its rectangle, fading and
shifting with it, carried by `p.applyMatrix` and the nonlinear `p.applyMap`. Every object is a mob (`fadeIn`,
`fadeOut`, `recolor`, `indicate`, `set/show/hide/remove`, `box()`), defaults to visible, and its `draw()` animates
it in from nothing; create it with `visible: false` in `scene` and draw it in a step. Methods marked *anim* return a
Promise on the stage clock (pause, speed, seeking and `kill()` work; with `clock.instant` they land exactly in their end
state). Working examples of every call: `src/viz/demos-calc2d.js` (`#/kit`, titles "Calc 2D: …").

**Conventions.** Plane (model) coordinates; angles in radians. Scalar fields `f(x, y) → number`; vector fields
`F(x, y) → [P, Q]`; curves `r(t) → [x, y]`; polar curves `f(θ) → r`; maps `T(u, v) → [x, y]`. Labels are TeX strings
(default 30–34 px, never below 30). Colors are `C.*` from `core/stage.js`; the colour ramp (`ramp(t)`, blue → teal →
green → yellow → orange → red, token mixes) adapts to dark mode.

**Endless motion is seekable.** Flow particles, paddle wheels, divergence rings and spinning cells are pure functions
of a model time τ; `run(ms)` / `spin(ms)` advance τ on the clock, so any step lands in the same picture however it is
reached.

## Curves

| Call | Object and methods |
| --- | --- |
| `p.graph(f, { domain, color = C.blue, width = 4, n = 320, dash, label, labelAt })` | y = f(x). `draw()` *anim* traces left to right; `traceTo(x)` *anim*; `setShown(a, b)`; `morphTo(g, { duration })` *anim* blends f into g; `setFn(g)`; `at(x)`; `area(a, b, opts)` → shaded area; `tangent(x, opts)` → tangent line. `label` sits off the curve at `labelAt` (default 85 % across) |
| `graph.area(a, b, { color, base = 0, signed, posColor = C.green, negColor = C.red })` | area between the graph and `base` (number or function). `draw()` *anim* sweeps in from a; `growTo(b)` *anim*; `setSpan(a, b)`. `signed` colours positive and negative parts apart |
| `graph.tangent(x, { length = 3, color = C.red, label })` | tangent segment and dot. `slideTo(x)` *anim*; `slope()`. `label: (m) => tex` writes a live readout above the point |
| `p.parametric(r, { t = [0, 1], color, width = 4, arrows = 0, label, labelAt, dr })` | parametric curve. `draw()` *anim* traces in parameter order; `arrows: k` adds k orientation arrowheads (they appear as passed); `traceTo(t)` *anim*; `setShown(a, b)`; `at(t)`, `vel(t)` (`dr` gives r′ exactly, else numeric); `normals(opts)` → outward normals (see CurveMarks) |
| `p.polarCurve(f, { theta = [0, 2π], ray = false, rayColor, … })` | the polar curve r = f(θ) (a parametric curve). `sweep({ duration = 3000 })` *anim* traces it with the ray from the origin sweeping along (negative r points backwards); `hideRay()` |
| `p.mover(curve \| r, { t, velocity = true, accel = false, tangent = false, scale = 1, alen, trail = false, label, vLabel, aLabel })` | a point on the curve with its velocity (red, ×`scale`), unit tangent instead (`tangent: true`, label `\vec T`) and acceleration (purple, ×`alen`). `moveT(t1, { duration = 1500 })` *anim*; `draw()` *anim* (vectors grow); `pos()`, `vel()`, `speed()`. `trail: true` (with a curve object) traces the curve up to the point |
| `p.polarPoint([r, θ], { color = C.red, arcColor = C.orange, arc = true, legs = false, labels = true, rLabel = 'r', thetaLabel = '\\theta', label, arcR })` | polar construction: ray of length r, angle arc θ with an arrowhead, the point; `legs` adds the dashed x and y legs. `draw()` *anim* (ray grows, arc sweeps, point lands); `moveTo([r, θ])` *anim* |

```js
const p = s.plane({ range: [-3.5, 3.5, -2.2, 2.2], width: 860, names: ['x', 'y'], visible: false });
const c = p.parametric((t) => [2.6 * Math.cos(t), 1.6 * Math.sin(2 * t)], { t: [0, 2 * Math.PI], arrows: 4, visible: false });
const m = p.mover(c, { accel: true, scale: 0.45, alen: 0.18, visible: false });
// steps: await p.draw(); await c.draw(); await m.draw(); await m.moveT(Math.PI, { duration: 3000 });
```

### Plot panels

`s.axes({ x = 480, y = 300, width = 420, height = 260, range, names, grid = false, labels, step, labelStep })` is a
plane with free x/y scales and no grid, for one-variable plots beside a figure (the integrand along a path, a slice
z = f(x, b), g(t) = f(r(t))). Graph on it with `ax.graph`, shade with `graph.area`, and point at a value with
`ax.marker(x, { graph, color = C.orange, label })`: a dashed vertical line (with a dot on `graph`), `slideTo(x)` *anim*.
To keep a marker in step with a mover, start both with the same duration: `s.all(m.moveT(0, { duration: 3000 }),
k.slideTo(0, { duration: 3000 }))`.

## Scalar fields

| Call | Object and methods |
| --- | --- |
| `p.contours(f, levels = 7, { labels = false, fill = false, fillOpacity = 0.35, ramp = true, color, colors, width = 3, n = 80, domain, digits = 2, lines = true })` | contour map by marching squares. `levels`: an array, or a count (round values between min and max of f). Level curves are coloured along the ramp (`ramp: false` → `color`; `colors`: array or `c => color`); `fill` adds filled bands; `labels: true` or an array of levels writes the values on the curves (stage-coloured backing, placed apart). `draw()` *anim* (bands fade, levels draw low → high, labels last); `highlight(c, { color, dim = 0.25 })` *anim* (adds the level if missing); `unhighlight()` *anim*; `addLevel(c, { color, label })` *anim*; `level(c)` → `{ c, color, el, lines }` |
| `p.heatmap(f, { levels = 14, fillOpacity = 0.55, … })` | filled bands only (a contour map without lines); `draw()` *anim* |
| `p.levelCurve(f, c, { color = C.blue, width = 4 })` | the single level set f = c |
| `p.gradientField(f, opts)` | `p.vectorField` of ∇f (numeric gradient); with `normalize: true` the arrows show direction only |
| `p.directional(f, at, { angle = 0, ulen = 1.5, gscale = 1, grad = true, projection = true, polarPlot = false, readout = { x: 760, y: 70 }, readoutLabel = 'D_{\\vec u} f', uLabel = '\\vec u', uColor = C.orange, gColor = C.red, digits = 2 })` | directional derivative at a point: unit vector u (length `ulen`), ∇f (×`gscale`), the projection of ∇f on u as a bar of signed length D_u f (green ≥ 0, purple < 0) and a live readout `readoutLabel = …` at a stage point (`readout: false` hides it; pass `uLabel: '\\hat u', readoutLabel: 'D_{\\hat u} f'` for hat notation). `polarPlot` adds the circle with diameter ∇f traced by the bar's tip. `turnTo(angle)` *anim*; `moveTo([x, y])` *anim*; `draw()` *anim*; `value()`, `gradient()`, `gradAngle()` |
| `p.lagrange(f, g, k, { at = 0.2, len = 1.2, color = C.purple, fColor = C.blue, gColor = C.red, hitColor = C.yellow, curve = true })` | constraint curve g = k (its longest component), a point on it, and ∇f, ∇g at the point (both drawn `len` long). The point turns `hitColor` when they are parallel. `slide(u \| [x, y])` *anim* (arclength fraction, or the curve point nearest a model point); `angle()`; `draw()` *anim* |
| `p.critical(at, 'min' \| 'max' \| 'saddle', { color, label, size = 13 })` | critical-point glyph (min: blue ring, max: filled red ring, saddle: purple crossing arcs); `draw()` *anim* pops it in |

```js
const f = (x, y) => (x * x) / 4 + y * y;
const c = p.contours(f, [0.5, 1, 2, 3, 4], { labels: true, fill: true, visible: false });
const g = p.gradientField(f, { step: 0.8, normalize: true, maxLen: 0.5, colorBy: null, color: C.red, visible: false });
// steps: await c.draw(); await c.highlight(2); await c.unhighlight(); await g.draw();
```

## Regions and double integrals

A **region spec** is one piece or an array of pieces (a union, e.g. after switching the order):

- type I `{ x: [a, b], y: [g1, g2] }` (g's are functions of x or numbers);
- type II `{ y: [c, d], x: [h1, h2] }` (h's functions of y);
- polar `{ theta: [α, β], r: [r1, r2] }` (functions of θ or numbers; `r: [r2]` means r1 = 0); a full turn
  (β − α = 2π) has no seam and an inner bound > 0 makes a hole;
- a rectangle `{ x: [a, b], y: [c, d] }` is type I unless `type: 'II'`;
- `tex: { a, b, lo, hi }` labels the outer limits and the inner bounds (`hi: 'y = x'`, `a: '0'`).

| Call | Object and methods |
| --- | --- |
| `p.region(spec, { color = C.blue, fill, width = 3.5, open = false, loColor = C.green, hiColor = C.red, n = 120 })` | the shaded region with its boundary (bound curves and straight sides). `open: true` dashes the boundary (an open set). `draw()` *anim*; `contains(x, y)`; `bbox()`; `outlines()` (positively oriented loops); `strip(s, opts)` → Strip; `switchTo(spec)` *anim*; `orient(opts)`, `normals(opts)` → CurveMarks; `showRoles(on)` colours the lower/upper bound edges |
| `region.strip(s, { color = C.yellow, ds = 0, arrows = true, labels = true, limits = true, width = 5 })` | the representative strip at outer value s (x for type I, y for type II, θ for polar): a segment from the lower bound to the upper one, an arrow entering (`loColor`) labelled `tex.lo` and one leaving (`hiColor`) labelled `tex.hi`, dashed limit lines at the ends of the outer range labelled `tex.a`, `tex.b`. `ds > 0` adds a thin band (a Riemann strip). `draw()` *anim* (also colours the region's bound edges); `sweep(to = b, { duration = 2400 })` *anim*; `slideTo(s)` *anim*. Across a union the labels follow the piece the strip is in. Placement is automatic: type I / II limit labels sit on the axis row and the plane's tick labels under them are hidden while they show (no need for `labels: false` on the plane); bound labels carry a soft halo (no box) and go beyond their arrow or beside it, whichever stays inside the plane, clear of the other labels and off the region's boundary |
| `region.switchTo(spec, { duration = 1800 })` *anim* | the same set described in the other order: old edges fade, the new description's edges draw in, and a showing strip is replaced by the new kind of strip at the middle of the new range (`region.activeStrip`) |
| `region.orient({ count = 6, color, head = 18 })`, `curve.normals(…)`, `region.normals({ count = 6, length = 0.8, color, flip })` | CurveMarks: arrowheads around the boundary (positive orientation: counter-clockwise, holes clockwise) or outward unit normals (`length` model units). `draw()` *anim*. A parametric curve's normals point outward for counter-clockwise curves (`flip: true` for clockwise ones) |
| `p.riemann(region \| spec, { n = 4, f, color, rule = 'mid' \| 'll' \| 'ur', polar, readout: { x, y, tex? } })` | grid cells (rectangles; polar cells for polar regions, n = [nr, nθ]) whose sample point lies in the region, coloured by f along the ramp (soft `color` without f). `readout` writes `\sum f\,\Delta A \approx …` at a stage point (or `tex: (sum, n) => …`). `draw()` *anim*; `refine(n)` *anim* crossfades to a finer grid; `sum()` |
| `p.polarGrid({ rMax, rStep = 1, thetaStep = π/6, labels = false })` | circles and rays (θ labels at the rim with `labels`); `draw()` *anim*. Make the plane with `grid: false` under it |
| `p.polarTile([r, θ], { dr = 0.5, dtheta = π/8, color = C.orange, labels = true, drLabel = 'dr', arcLabel = 'r\\,d\\theta' })` | the area element: `grow()` / `draw()` *anim*; `resize(dr, dθ)` *anim*; `moveTo([r, θ])` *anim* |
| `p.disk(center, r, { open = true, color = C.purple, center = true, label })` | an ε-disk (dashed when open): `draw()` *anim*; `resize(r)` *anim*; `moveTo([a, b])` *anim* |

```js
const R = p.region({ x: [0, 1], y: [(x) => x * x, (x) => x], tex: { a: '0', b: '1', lo: 'y = x^2', hi: 'y = x' } }, { visible: false });
const st = R.strip(0.5, { visible: false });
// steps: await R.draw(); await st.draw(); await st.sweep(0.8);
//        await R.switchTo({ y: [0, 1], x: [(y) => y, Math.sqrt], tex: { a: '0', b: '1', lo: 'x = y', hi: 'x = \\sqrt{y}' } });
//        await R.activeStrip.sweep(0.75);
```

### Change of variables

| Call | |
| --- | --- |
| `p.applyMap(T, { duration = 2000, grid = true, step = 1 })` *anim* | nonlinear map: every transformable object moves from p to T(p) along the straight blend (1 − t)p + t·T(p); the grid is replaced by a sampled copy that bends with it, tick labels and axis names fade. With `grid: false` only the objects move: the straight grid, axes, tick labels and names stay. Maps compose; `p.mapT` is the composite. Objects created afterwards are not mapped. Sampled objects (curves, regions, tiles, contours) bend; plane vectors and points move by their end points |
| `p.resetMap()` | instantly back (straight grid, ticks, unmapped objects) |
| `p.tile([u0, v0], [du, dv], { map, color = C.orange, n = 12, label })` | a small (u, v) rectangle, sampled so maps curve it; `map: T` draws its image T(tile) directly (for a separate xy plane). `draw()` *anim*; `jacobian({ map, labels: [texU, texV], color })` → the tangent parallelogram at T(u0, v0) spanned by T_u du and T_v dv (area \|J\| du dv), map defaulting to the tile's, then the plane's `mapT` |

Two-plane layout: a uv plane with the region and tile, and an xy plane holding copies that `applyMap(T)` warps (or
`tile(…, { map: T })` drawn straight in xy). See the kit demo "change of variables".

## Vector fields

| Call | Object and methods |
| --- | --- |
| `p.vectorField(F, { step = 1, scale, normalize = false, colorBy = 'magnitude', color = C.blue, width = 3, head = 11, maxLen = 0.85·step, center = false, domain })` | arrows from the grid points (multiples of `step` inside the domain), scaled so the longest is `maxLen` (or `scale` model units per unit of F), coloured by magnitude along the ramp (`colorBy: null` → `color`); `center` centres arrows on their points. `draw()` *anim* grows them left to right; `setField(G)` *anim* blends F into G |
| `p.flow(F, { particles = 60, seeds, life = 3, trail = 0.6, dt = 0.02, speed = 1, colorBy, r = 5 })` | particles drifting along F with short trails; each path is integrated once (RK4) from an evenly spread seed and particles respawn every `life` model seconds. `run(ms = 4000)` *anim* advances τ by ms/1000 × speed; `setTime(τ)`; `draw()` *anim* fades in |
| `p.streamlines(F, { seeds, n = 14, length = 6, h = 0.04, color = C.teal, arrows = true })` | streamlines through the seeds (both directions, `length` long) with a direction arrowhead; `draw()` *anim* |
| `p.paddle(at, F, { size = 0.45, spokes = 4, k = 1, color = C.purple, label })` | curl meter: `spin(ms = 3000)` *anim* turns it at k · curl F / 2 rad per second (counter-clockwise when the curl is positive); `curl()`; `moveTo([x, y])` *anim* |
| `p.divMarker(at, F, { radius = 0.45, dots = 12, period = 1.6, color = C.teal })` | divergence meter: a ring of dots carried by F, drawn relative to its moving centre, so it swells where div F > 0 and shrinks where < 0; restarts every `period`. `run(ms)` *anim*; `div()`; `moveTo([x, y])` |
| `p.walker(F, r, { t = [0, 1], at, Fscale = 0.5, tlen = 1, against = 's', readout = { x: 760, y: 70 }, plot = { x: 740, y: 410, width: 360, height: 220 }, curve = true, arrows = 3 })` | line integral / work: the path (with orientation arrows), a point with F (blue, ×`Fscale`) and the unit tangent T (red), the projection of F on T as a bar (F·T; green helps, purple fights), readouts `\vec F\cdot\vec T = …` and `W \approx …`, and beside it a plot panel of the integrand (against arclength s: F·T; `against: 't'`: F(r(t))·r′(t)) whose signed running area is the work so far, with a marker. `go(t1, { duration = 3000 })` *anim*; `draw()` *anim*; `work(t)`. `plot: false` / `readout: false` drop them. `walker.plot` is the panel (a plane), `walker.curve` the path |
| `p.circulation(F, { x, y, n = [4, 3], region, mode = 'circulation' \| 'flux', inset = 0.14, loopColor = C.orange, fscale })` | Green's theorem cells: the rectangle `x × y` (or the cells of that grid whose centres lie in `region`) cut into cells tinted by curl F (flux mode: div F; blue +, red −). Circulation mode draws each cell's counter-clockwise boundary with arrowheads; flux mode draws outward flux arrows on every edge (length ∝ F·n). `draw()` *anim*; `spin(ms)` *anim* runs dashes around each cell at the sign of its circulation; `cancel({ duration = 2600 })` *anim* closes the gaps, fades the shared interior edges (each crossed both ways) and lights up the outer boundary |

```js
const F = (x, y) => [-y, 0.5 * x * x];
const cells = p.circulation(F, { x: [-2.4, 2.4], y: [-1.2, 1.2], n: [5, 3], visible: false });
// steps: await cells.draw(); await cells.spin(3000); await cells.cancel();
```

## Numerics (exported)

`deriv(f, x)`, `deriv2(f, x)` (scalar or vector functions of one variable), `grad(f, x, y)`, `curl2(F, x, y)`,
`div2(F, x, y)`, `rk4(F, p, dt)`, `halton(i, base)`, `sampleGrid(f, [x0, x1, y0, y1], nx, ny)`, `isoLines(grid, c)`
(marching squares → polylines), `superLevel(grid, c)` (polygons of {f ≥ c}), `niceLevels(lo, hi, k)`, `ramp(t)`,
`num(v, digits)` (a number for TeX), `piTex(θ)` (multiples of π/12 as fractions). Building blocks for new components:
`FieldBase` (a plane kid with `P(p)`, `addLabel`, `pin`, `pinToward`, `pinTips`, `reveal`) and the classes behind every
call above.

## Rules these components follow

- Everything is recomputed from model data in `redraw()`, so `applyMatrix`, `applyMap`, shifting and seeking all stay
  exact.
- Labels attached to field objects follow their owner's position and opacity (a label's own `fadeOut` sticks); plane
  objects' labels are kept wholly inside the plane (their whole box, not just their anchor), readouts (`free`) are not.
- Geometry is clipped to the plane's rectangle when it is built (curves, grids, regions, contours, streamlines, polar
  grids with any `rMax`), and quiver arrows or flow particles that would stick out are hidden, so the layout audit
  never sees anything past the plane. Strip labels also steer clear of the plane's tick labels and axis names.
- Plane change for this module: `Plane.project(p, obj)` applies an object's nonlinear `warp` (set by `applyMap`)
  before its linear map; objects without one behave exactly as before.
- Cost: a contour map samples f once on an n-cell grid (~80 × 50); flows integrate each particle once at creation.
  Keep particle counts ≤ 80 and grids ≤ 40 × 40 cells on phones.
