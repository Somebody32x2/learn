# Calculus III 3D components

Reference for lecture authors. Everything here lives inside a **canvas space** made with `s.space3d(…)` (or
`s.space({ canvas: true, … })`) once `src/viz/index.js` is imported; `viz/space.js` holds the space and the renderer,
`viz/surface.js` the calculus objects and the parametric presets `P`. Every object is a mob: `fadeIn`, `fadeOut`,
`indicate`, `recolor`, `draw`, `set/show/hide/remove` and `box()` work on it; methods marked *anim* return a Promise
on the stage clock (pause, speed, seeking and `kill()` work; with `clock.instant` each lands in its end state).
Working examples of every call: `src/viz/demos-calc3d.js` (`#/kit`, the demos after the linear-algebra and logic
ones).

```js
import { P } from '../../lectern/src/viz/surface.js'; // presets, only when you use them
const sp = s.space3d({ range: [[-2.5, 2.5], [-2.5, 2.5], [-1, 4.5]], floor: true });
const S = sp.surface((x, y) => 4 - x * x - y * y, { domain: { disk: 2 }, colorBy: 'height', visible: false });
const cut = S.slice('x', 1, { visible: false });
// steps: await sp.draw(); await S.grow(); await cut.draw(); await cut.moveTo(-1, { duration: 2000 }); await sp.orbit(90, 4000);
```

## The space

`s.space3d(opts)` = `s.space({ names: ['x', 'y', 'z'], canvas: true, ticks: 1, yaw: -35, pitch: 20, …opts })`.

| Option | |
| --- | --- |
| `x = 480, y = 300` | stage point of the centre of the box |
| `size = 440` | on-stage length of the longest axis |
| `range = 3` | the cube [−3, 3]³, or per axis `[[x0, x1], [y0, y1], [z0, z1]]` (an entry may be a number r for [−r, r]); the axes run through the origin (clamped into the box) from each axis' low end to its high end |
| `aspect = 'equal'` | `'equal'` (a unit is the same length on every axis), `'cube'` (each axis drawn the same length; for z ranges much taller than x and y), or `[ax, ay, az]` |
| `yaw = -35, pitch = 20` | camera, degrees: yaw turns about z (−35 puts x toward the viewer on the left, y to the right), pitch looks down from above (±89 max) |
| `perspective = 0` | 0 = orthographic; else the eye's distance in half-box lengths (4–6 looks natural) |
| `ticks = 1` | tick-mark step on every axis (0 for none); marks are short screen-space dashes |
| `tickLabels = false` | `true` (every tick) or a step: numbers on the positive half-axes (28 px) |
| `floor = false` | `true` or `{ z, step = 1, color, width }`: a faint grid in the plane z = `z` (default 0 clamped into the range); `sp.floor.z` is its height |
| `box = false` | the range's twelve edges, faint |
| `axes = true`, `names` | axes and their TeX names |
| `interactive = true` | learner drag-to-orbit (below) |
| `visible` | |

Camera *anim*: `sp.rotate(yaw, pitch, { duration = 1200 })` (omit one to keep it), `sp.orbit(deg = 360, duration =
6000)` (constant speed about z); instant `sp.setCamera(yaw, pitch)`. `sp.draw()` *anim* grows the axes (tick numbers
fade in after), the floor and box draw with them. `sp.project(p)` / `sp.toStage(p)` → stage point; `sp.cam(p)` →
camera coordinates `[right, up, depth]`; `sp.stats()` → `{ frames, ms }` of the renderer (`ms` = last paint).

An axis fades out as it turns toward the viewer (from 30 % down to 12 % of its full projected length): looking
straight down (pitch ≈ 90) hides z and its name, looking along x hides x.

### How it draws

One `<canvas>` (device-pixel-ratio crisp, resized with the stage) sits at the bottom of the stage's HTML layer. Each
frame every object emits primitives (mesh faces, short line pieces, arrow heads, dots) with a depth; they are
sorted far → near and painted, so a vector piercing a surface, a curve on it, or an axis behind it are hidden
exactly where they should be. Consecutive primitives of the same style share one path. Painting is coalesced to once
per frame (a microtask after the clock's updates). Labels stay KaTeX on the HTML layer, always on top.

- Lines lying on a surface (traces, contours, grid lines, outlines, patches) carry a small `bias` so they win
  against their own faces; you rarely set it yourself.
- Opaque faces are drawn slightly enlarged (0.6 device px) so no antialiasing seams show; translucent faces
  (`opacity < 1`) are plain.
- Colours are stage tokens (`C.blue`, `'teal'`…), resolved for the current theme; dark mode repaints by itself.
- The space's SVG `<g>` (`.lx-space`, back layer) holds one invisible `<rect class="lx-space-foot">` the size of
  everything drawn, so `box()` and the layout audit (`#/audit`) see the 3D view.
- `s.space` without `canvas` is the SVG space of the linear-algebra lectures (docs/viz-la.md); the calculus objects
  below need a canvas space and throw otherwise.

### Drag-to-orbit (learner)

On a canvas space the learner can drag the 3D view (mouse, pen or one finger) to turn it — yaw left/right, pitch
up/down — but only while nothing plays: the lecture is paused (the player's window `'narration'` event says
`playing: false`), or no animation runs on the stage clock (interlude figures, the kit). The drag is a view offset on
top of the authored camera, so scene code is unaffected; it eases back (0.7 s) as soon as narration plays again or an
animation starts in the space. A drag that moved stops its `pointerup`, so the player's tap-to-play and swipe-to-step
ignore it; a plain tap still plays. While narration plays the drag area lets touch pans scroll the page
(`touch-action: pan-y`); paused it takes them (`none`). No player code is involved. `interactive: false` turns it
off; `sp.restoreView()` *anim* resets the offset.

## Objects common to both renderers

`sp.vector`, `sp.point`, `sp.line`, `sp.segment`, `sp.rightAngle`, `sp.plane`, `sp.label` keep the API of
docs/viz-la.md (`grow`, `moveTo([x, y, z])`, `moveTail`, `setLabel`, `morphTo(corners)` for planes…). In a canvas
space they sort against everything else; `sp.plane` patches are translucent meshes (`opacity` 0.24). Canvas extras:

| Factory | |
| --- | --- |
| `sp.path(points \| { lines: [points, …] }, opts)` | `Path3D`: polylines; `{ color, width = 3, dash, closed, split, bias, arrows: n \| arrowAt: [fractions], arrowSize, opacity, revealBy: 'length' \| 'param' }`; `draw()` *anim* traces it; `setPoints(…)`; `flyFrom(source, { duration = 1400, fadeSource })` *anim* (below) |
| `sp.quad([p0, p1, p2, p3], opts)` | a flat patch through four corners |
| `sp.mesh(fn(u, v), opts)` | `Mesh3D`, the shaded surface engine (options as for surfaces) |
| `sp.label3d(p, tex, { color, size = 34, anchor, offset, away, gap, backing })` | `Label3D`: TeX pinned to a 3D point; `away: q` keeps it on the far side of q's projection (edge labels stay outside a solid as the camera turns); `backing: true` puts a stage-coloured backing behind it (legible over a surface or an axis line); `moveTo([x, y, z])` *anim* |
| `sp.group3d({ visible })` | `Group3D`: members created with `{ parent: group }` fade, shift and `draw({ lag })` together |

**`path.flyFrom(source, opts)`** flies a flat copy in from a 2D curve: `source` is an array of stage points
`[[x, y], …]`, a mob with an SVG path/polyline (`s.path`, a plane graph…), or an SVG geometry element. A stage
polyline tweens from the source's on-screen points to this curve's projected points (its longest piece, followed as
the camera moves), then the 3D curve takes over. Every trace and curve below is a `Path3D`, so
`S.sliceCurve('x', 1).flyFrom(flat2d)` works.

## Surfaces

`sp.surface(f, opts)`: the graph z = f(x, y) over `opts.domain`; `sp.parametric(Φ, opts)`: Φ(u, v) → [x, y, z] over
`opts.u × opts.v`. Either also takes a preset spec from `P` (`sp.parametric(P.torus({ R: 2 }))`,
`sp.surface(P.saddle())`). Both return a `Surface`.

**Domains** (graphs, solids, regions): `[x0, x1, y0, y1]` (default: the box) · `{ disk: r, center }` ·
`{ annulus: [r0, r1], center }` · `{ polar: { r: [r0, r1], theta: [a, b] }, center }` (r ends may be functions of θ)
· `{ x: [a, b], y: [g1, g2] }` (type I; g may be functions of x) · `{ y: [c, d], x: [h1, h2] }` (type II) ·
`{ region: (x, y) => bool, bounds: [x0, x1, y0, y1] }` (any region; its edge is snapped smooth).

| Option | |
| --- | --- |
| `res = 32` (presets: their own) | grid cells per direction, or `[nu, nv]`; keep ≤ 40 × 40 per surface |
| `color = C.blue` | flat colour, shaded |
| `colorBy` | `'height'` (gradient over the z range of what is drawn — after clipping, and following `setFn` morphs frame by frame — or a fixed `heightRange: [z0, z1]`) or `(x, y, z, u, v) => t ∈ [0, 1]`; `colors` = gradient stops (default blue → teal → green → yellow → orange) |
| `opacity = 1` | translucency of the faces (fades act on top); `setOpacity(a)` *anim* |
| `mesh = 8` | grid lines per direction (`[nu, nv]`, `true` = 10, `false`); `meshColor`, `meshWidth = 1.2`, `meshOpacity = 0.55` |
| `outline = true` | the boundary (real edges only: `edges` ⊂ `['u0', 'u1', 'v0', 'v1']`); `outlineColor`, `outlineWidth = 2` |
| `shade = true` | two-sided Lambert from a light at the upper left (the back side a little darker); `false` = flat |
| `clip = true` | cut at the box (`'z'` for z only, `false` for none) |
| `flip` | reverse the orientation (normals, flux colours) |
| `strength = 0.92` | how much of the colour shows over the stage |
| `along = 'u'` | sweep direction of `grow()`: `'u' \| 'v' \| '-u' \| '-v'` |

For a graph, `(a, b)` in the methods below are `(x, y)`; for a parametric surface they are `(u, v)` in its own
ranges.

| Method | |
| --- | --- |
| `grow({ along, duration = 1400 })` *anim* (also `draw()`) | sweeps it in |
| `setFn(g, { duration = 1200 })` *anim* | morph on the same grid: a graph to z = g(x, y), a parametric surface to Φ₂ (Stokes: disk → dome with the rim fixed); traces and contours follow |
| `pt(a, b)`, `partials(a, b)`, `normal(a, b)` | point, `[Φ_u, Φ_v]` (graph: `(1, 0, f_x)`, `(0, 1, f_y)`), `Φ_u × Φ_v` (graph: `(−f_x, −f_y, 1)`) |
| `sliceCurve(axis, value, opts)` | `Trace`: where the plane axis = value cuts it (yellow, width 5); `moveTo(value)` *anim* slides it; `draw()` *anim* |
| `slice(axis, value, opts)` | group `{ plane, trace }` with `moveTo(value)` *anim* moving both; opts `color`, `planeColor`, `opacity` |
| `isoCurve('u' \| 'v', value, opts)` | `Trace` of a grid curve (u or v fixed); `moveTo(value)` *anim* |
| `contours(levels, opts)` | `Contours`: level curves z = c drawn on the surface, coloured along the gradient (or `color`); `drop({ to, duration })` *anim* lowers them to the floor (the contour map), `raise()` *anim* lifts them back; `dropped: true` starts on the floor; `labels: true \| [tex, …]` (`labelSize = 30`, `labelAt` azimuth of the middle label, `labelSpread = 0.6` rad between levels, `labelBacking = true`); labels follow drops and morphs |
| `patch(a0, a1, b0, b1, { color = C.yellow, opacity = 0.92 })` | a highlighted tile of the surface (ΔS) |
| `point(a, b, opts)` | dot on the surface; `slide([a2, b2])` *anim* moves it along the surface |
| `normalAt(a, b, { length = 1, unit = true, label })` | the normal as a vector; `slide([a2, b2])` *anim* |
| `tangentsAt(a, b, { scale, labels })` | `{ du, dv }`: Φ_u, Φ_v (graph: the x- and y-direction tangents) |
| `normals({ n = 6 \| [nu, nv], length = 0.7 })` | group of unit normals over the surface (its orientation) |
| `flux(F, { n, scale = 0.5, colors: [out, in] })` | group: F at sample points, blue where F·n > 0, red where < 0 |
| `ghostLines({ n = [8, 5], dash = true })` | dashed grid curves: the "open set" look (a translucent surface with `mesh: false` plus these) |

**Presets `P`** (`import { P } from '…/viz/surface.js'`). Angles in radians; `axis: 'x' | 'y' | 'z'` turns a surface
of revolution to open along that axis, `center` moves it. Normals point outward (sphere, ellipsoid, cylinder, cones,
hyperboloid of one sheet, torus) or up, away from the vertex (paraboloid, disk, the upper sheet of two).

| Preset | Parameters |
| --- | --- |
| `P.sphere({ r, center, theta, phi })` | u = θ, v = φ from the north pole; partial ranges make caps and wedges |
| `P.ellipsoid({ a, b, c, center })` | |
| `P.cylinder({ r, h: [z0, z1], axis, center, theta })` | |
| `P.cone({ k, h, axis, center })` | z² = k²(x² + y²); both nappes when h straddles 0 |
| `P.coneAngle({ phi, rho })` | the coordinate surface φ = const |
| `P.paraboloid({ a, h, axis, center })` | z = a(x² + y²) up to z = h |
| `P.saddle({ a, b, domain })` | z = x²/a² − y²/b² (a graph: use with `sp.surface`) |
| `P.hyperboloid1({ a, b, c, h, axis, center })` | one sheet, \|z\| ≤ h |
| `P.hyperboloid2({ a, b, c, h, sheet = ±1, axis, center })` | one of the two sheets |
| `P.torus({ R, r, axis, center })`, `P.helicoid({ R, turns, c })`, `P.disk({ r, z, axis })`, `P.halfPlane({ theta, r, h })` | |
| `P.genCylinder({ curve: (s) => [a, b], s, along, extent })` | the curve in the other two coordinates (x, y, z order) swept along `along`: z = y² along x is `{ curve: (s) => [s, s * s], along: 'x' }` |

## Curves

`sp.curve(r, { t: [a, b], samples = 200, color = C.blue, width = 4.5, arrows, dash })` → `Curve3D` (a `Path3D`).

| Method | |
| --- | --- |
| `draw()` / `trace({ marker, duration = 2400 })` *anim* | reveals it in t (with `marker` riding at the tip) |
| `marker(t0, { velocity, acceleration, tangent, scale, label })` | `Marker`: a dot with r′(t) (red), r″(t) (green), T(t) (orange) vectors (`true` or `{ scale, length, color, label }`); `moveT(t1, { duration })` *anim*, `setT(t)`, `draw()` *anim* |
| `tangentAt(t, { unit, length, scale, label })` | the vector r′(t) at r(t) |
| `projection('xy' \| 'xz' \| 'yz', { at, drops: n })` | group `{ shadow, drops }`: the dashed shadow on a coordinate plane, n dashed connectors |
| `at(t)`, `vel(t)`, `acc(t)` | numeric values |
| `setFn(r2, { duration })` *anim* | morph to another curve on the same t-range |

`arrows: n` puts n orientation heads along it (boundary curves for Green and Stokes).

## Planes, tangent planes, gradients

| Factory | |
| --- | --- |
| `sp.slicePlane({ axis, value, extent, color = C.muted, opacity = 0.18 })` | the plane axis = value across the box (or `extent` in the other two axes); `moveTo(value)` *anim* |
| `sp.tangentPlane(S \| f, [a, b], { extent = 1, color = C.purple, opacity, lines = true, point = true, normal })` | patch, the two tangent lines (red: x-direction, green: y-direction), the point and optionally the normal; `draw()` *anim*, `moveTo([a2, b2])` *anim* slides all of it along the surface |
| `sp.gradient(f, [a, b], { z, scale = 1, label = '\\nabla f' })` | ∇f(a, b) as a vector in the plane z = `z` (default the floor) under the surface; `moveAt([a2, b2])` *anim* |
| `sp.planeIntercepts(a, b, c, { color, labels, points })` | the plane through (a,0,0), (0,b,0), (0,0,c) in the first octant: triangle, its traces, intercept points; `draw()` *anim* in that order |
| `sp.parallelogram(u, v, { at })`, `sp.parallelepiped(u, v, w, { at })` | spanned by vectors from `at` |
| `sp.angleArc(u, v, { at, r = 0.7, label })` | the angle between u and v (group with `arc`, `label`) |

## Solids, regions, volume elements

| Factory | |
| --- | --- |
| `sp.solid({ domain, top, bottom = 0, color = C.teal, opacity = 0.92, res = 28, walls = true })` | `Solid`: `.top`, `.bottom` (surfaces), `.walls` (along the domain's boundary); `draw({ along })` *anim*; `stick(x, y)` → group (segment bottom → top, `moveTo([x2, y2])` *anim*); `slab('x' \| 'y', value, thickness)` → block with `moveTo(value)` *anim* sweeping through the solid (needs a rectangle, disk, type I for 'x' or type II for 'y') |
| `sp.region(domain, { z, color = C.yellow, opacity = 0.35 })` | the flat region (a solid's shadow on the floor), outlined |
| `sp.columns(f, { domain, n = 4 \| [nx, ny], sample: 'center' \| 'lower' \| 'upper' \| [sx, sy], z0, colorBy, opacity, gap })` | Riemann columns: `grow()` *anim* rises front to back, `refine(n)` *anim* splits each column and settles the new heights, `sum()` = Σ f ΔA |
| `sp.block(F(s, t, w), { res, color, opacity })` | `Block3D`: the image of the unit cube (its six faces); `setF(F2)`, `morphF(F2)` *anim*, `at(s, t, w)` |
| `sp.cuboid(min, max, opts)` | axis-aligned box (a block; `box()` is every mob's bounding box) |
| `sp.boxElement(corner, [dx, dy, dz], { labels })` | dV = dx dy dz with labelled edges |
| `sp.cylWedge({ r, theta, z, dr, dtheta, dz, labels })` | dV = r dr dθ dz: edges dr, r dθ, dz |
| `sp.sphWedge({ rho, theta, phi, drho, dtheta, dphi, labels })` | dV = ρ² sin φ dρ dφ dθ: edges dρ, ρ dφ, ρ sin φ dθ (TeX uses `\varphi`) |

Volume elements return a group (`.block`, `.labels`); `draw()` *anim* grows the block, then the labels. Draw them
large (they are pictures of the idea, not to scale). `labels` is an array of three TeX strings (or `false`), in the
order of the defaults.

## Coordinates

| Factory | |
| --- | --- |
| `sp.coordBox([x, y, z], { label })` | plotting a point: dashed legs along x, then y, then up z, then the point (`draw()` *anim* in that order) |
| `sp.cylCoords([r, θ, z], { labels })` | r in the floor (orange), the θ arc from the x-axis (green), the height z (blue), the point; `labels`: `true`, `false` or three TeX strings |
| `sp.sphCoords([ρ, θ, φ], { labels })` | ρ from the origin, the φ arc down from +z (purple), the dashed shadow in the floor and the θ arc; labels `\rho`, `\varphi`, `\theta` by default, or three TeX strings |

Coordinate surfaces: `P.sphere` (ρ = c), `P.coneAngle` (φ = c), `P.halfPlane` (θ = c), `P.cylinder` (r = c).

## Vector fields

| Factory | |
| --- | --- |
| `sp.field(F(x, y, z), { grid = 4 \| [nx, ny, nz], bounds, scale = 'auto', normalize, color, colors, width = 3 })` | arrows on a grid (centred on their points), coloured by magnitude unless `color`; `grow()` *anim*, `setFn(F2)` *anim* |
| `sp.paddle(at, axis, { r = 0.8, h = 0.5, blades = 4 })` | a paddle wheel; `spin({ turns, duration })` *anim* (negative turns: clockwise seen from the axle's tip — follow the sign of curl F · axis) |

Flux pictures use `surface.flux(F)` and `surface.normals()`; boundary orientation uses `sp.curve(…, { arrows: n })`.

## Performance

A 30 × 30 shaded height-coloured graph with mesh lines and axes is ~1160 primitives. One frame of orbiting
(camera change, labels, paint) measured in headless Chromium (software canvas): ~3 ms on a desktop core; at 390 px
width with the CPU throttled 4× ≈ 15 ms (p50 14 ms), 6× ≈ 19 ms (p50 17 ms) — ≥ 50 fps even at 6×. Phones paint
canvas on the GPU, so their share is smaller. Keep `res` ≤ 40 per surface and a few thousand primitives per
space; prefer one space per figure; `mesh: false` and `outline: false` are the cheapest savings.

## Rules these components follow

- Every animation runs on `stage.clock`; seeking replays steps instantly and every call lands in its end state.
  Objects made inside a step are fine (steps are deterministic).
- `opacity` on surfaces, patches and paths is the drawing's own translucency; `fadeIn`/`fadeOut` multiply on top.
- Labels follow their objects (and groups) in position and opacity, like the SVG components.
- `indicate()` on a 3D object is a colour pulse with thicker strokes (bigger dots and heads); it never scales or
  moves anything in the view. On a group it pulses every member; on `label3d` it pulses the TeX.
- Text stays ≥ 28 px (tick numbers are 28, names 32, labels 30–36).
