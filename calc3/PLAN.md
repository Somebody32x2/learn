# Calculus III: lecture plan

The design for every lecture in `course.js` (WashU MATH 2130, Blake Thornton's workbook *Calculus 3: Multivariable
Calculus, Lectures and Problems*, which roughly follows Stewart). Units are the workbook's five chapters; every
lecture names its workbook section. Authors turn each entry below into `lectures/<id>.js` following
`lectern/CONTRACT.md` and `lectern/AUTHORING.md`. Beat ids here are final (they become progress keys).

Every number in this plan was checked symbolically (sympy) when the plan was written: worked examples, practice
answers, the deliberately wrong answers in mistake beats, and the values on stage. Still compute every figure and
answer in the lecture file from `lectern/src/core/calc.js` / `expr.js` (or exact arithmetic you write once at module
top level), never by typing a number you did not derive, and let the tests catch drift. Where an exact answer is
given here (`8π`, `√83/2`), that is the value your code must reproduce.

The course is problem-based, not proof-based, and heavy on geometry: the student is tested on drawing and reading
pictures (slices, contour maps, regions, solids) as much as on computation. His exams are multiple choice
("select TWO", "select ALL") plus two written problems, no calculators. Practice below mirrors that: many `try`
beats are multi-select, workouts are written problems with exact answers.

## Style guide for authors

**Voice.** A warm, precise professor sitting next to one student. Second person, contractions fine, short sentences,
one idea per `say` (1–3 sentences). Never "In this video", "welcome back", filler praise. Ask, then answer ("So what
does the slice at height two look like? An ellipse."). Order inside every topic: the picture first (build the
object, turn it, slice it), then the definition or theorem stated exactly on a card, then two fully worked examples
(the second harder than the first), then the trap ("Here's the trap…", usually computing the wrong answer for real
and showing how far off it lands), then practice.

**Narration math.** Every formula in a `say` is `$tex${spoken words}`: `$\nabla f(1,2)${grad f at one, two}`,
`$f_x${f sub x}`, `$\frac{\partial f}{\partial y}${partial f, partial y}`, `$\vec r\,'(t)${r prime of t}`,
`$\Phi_u \times \Phi_v${phi sub u cross phi sub v}`, `$\rho${rho}`, `$\varphi${phi}`, `$\theta${theta}`,
`$\iint_R${the double integral over R}`, `$\operatorname{curl}\vec F${curl F}`, `$\operatorname{div}\vec F${div F}`,
`$\nabla\cdot\vec F${del dot F}`, `$\mathbb{R}^3${R three}`, `$\sqrt{2}${root two}`, `$\pi${pi}`. Never a bare
`$…$`. Say "the vector one, two, three" for `\langle 1,2,3\rangle` and "the point one, two, three" for `(1,2,3)`.

**Notation (the user's course).** Points `(1,2,3)`, vectors `\langle 1, 2, 3\rangle` and `\vec v`, `\vec r(t)`,
`\vec r\,'(t)`, `|\vec v|` for length, unit vectors `\hat u`, `\vec{PQ}`; standard basis `\hat\imath,\hat\jmath,\hat k`.
Partials `f_x`, `\frac{\partial f}{\partial x}`, `f_{xy} = (f_x)_y`; gradient `\nabla f`; derivative matrix `Df`,
Hessian `Hf`, `D = f_{xx}f_{yy} - f_{xy}^2`; directional derivative `D_{\hat u} f`. Parametrized surface
`\Phi(u,v)`, normal `\vec N = \Phi_u \times \Phi_v`, `dS = |\Phi_u\times\Phi_v|\,du\,dv`,
`d\vec S = \vec N\,du\,dv`. Polar/cylindrical `(r,\theta,z)`, spherical `(\rho,\theta,\varphi)` with φ measured
down from the positive z-axis: `x = \rho\sin\varphi\cos\theta,\ y = \rho\sin\varphi\sin\theta,\ z = \rho\cos\varphi`,
`0 \le \varphi \le \pi`. Integrals `\iint_R f\,dA`, `\iiint_E f\,dV`, `\int_C f\,ds`, `\int_C \vec F\cdot d\vec r`,
`\oint_C`, `\iint_S f\,dS`, `\iint_S \vec F\cdot d\vec S`, `\operatorname{curl}\vec F = \nabla\times\vec F`,
`\operatorname{div}\vec F = \nabla\cdot\vec F`. Function vocabulary from the workbook: domain, **target** (not
"range"), image. Projections `\operatorname{comp}_{\vec a}\vec b`, `\operatorname{proj}_{\vec a}\vec b`,
`\operatorname{orth}_{\vec a}\vec b` (the workbook's names). Use `\varphi` everywhere for the spherical angle.

**Colors** (`C` from `core/stage.js`, always semantic):
- `C.blue` the given object: the surface, curve, region, solid or field we are studying; first vector.
- `C.red` second vector / second surface (the plane that cuts the cone, the constraint curve), and every oriented
  boundary in Unit 5 (∂D, ∂S, ∂E and their orientation arrows; `\col{red}{\partial S}` in TeX).
- `C.orange` anything "in the x-direction": x-slices, `f_x`, `\Phi_u` and u-curves, `dx`-strips.
- `C.teal` anything "in the y-direction": y-slices, `f_y`, `\Phi_v` and v-curves, `dy`-strips.
- `C.purple` derived directions: `\nabla f`, normals `\vec N`, curl vectors.
- `C.green` the result: answers, tangent planes, the curve of intersection, the integral's value, checks.
- `C.yellow` attention: the term being worked on, the representative strip/stick/slab, the trap in a mistake beat.
- `C.muted` ghosts, axes labels, finished pieces.
Definitions, theorems and warnings use `s.defCard` with its own kind colors.

**Components.** Reuse the engine's components, never hand-roll a 3D projection:
- 3D: `s.space3d(…)` from `lectern/src/viz/surface.js` (VizSurface; reference `lectern/docs/viz-calc3d.md`). Axes
  are named `x, y, z`, z up, right-handed. Objects hang off the space (`sp.surface`, `sp.parametric`, `sp.curve`,
  `sp.slicePlane`, …). The matrix course's `s.space` still exists for plain vectors; prefer `space3d` here so
  every 3D scene shares a renderer and the camera conventions below.
- 2D: plane methods from `lectern/src/viz/fields.js` (VizField2D; reference `lectern/docs/viz-calc2d.md`) on
  `s.plane({ names: ['x', 'y'] })`, plus `s.axes(…)` for graphs of one variable.
- Common: `s.defCard`, `s.stamp`, `s.scratch`, `s.strike`, `s.ring`, `s.brace`, `s.surround`, `s.arrow`.
The section **Visual components** below lists what each lecture needs; the method names there are the ones the viz
authors announced. If the shipped docs differ, follow the docs and note it in your report.

**3D camera conventions.** Default view yaw −35°, pitch 20° (x toward the viewer-left, y right, z up). Start every
3D beat still, let the narration name the object, then move: `sp.rotate` to a view that shows the point being made
(look down the z-axis for level curves, along the x-axis for an x-slice), and end a beat with a slow `sp.orbit`
(40–90° over the last step) while the voice talks. Never orbit during a computation. Surfaces translucent
(opacity ≈ 0.75) when a curve, slice or vector must show through. Keep `res` modest (≤ 40×40 for surfaces): the
stage must run on a phone.

**Layout** (960 × 600 stage). 3D scene on the right (`x ≈ 620–680`, size ≈ 420) with formulas on the left
(x ≈ 220), or the 3D scene centered when it is the whole point. Text ≥ 30 px, body math 36–44, hero 48.
A computation that runs 4+ lines goes in an `s.scratch` pane on the left; the picture keeps running on the right.
Interlude figures render at ≈ 0.54 scale: big labels, few objects, no animation needed.

**Pacing.** 11–18 beats per lecture (reviews more); an interlude after every 2–4 scene beats; scene beats 2–5 steps; each step's
animation shorter than its narration (≈ 2.5 words/s). Every lecture: intuition beat(s) → definition/theorem card →
worked example 1 → worked example 2 → mistake beat → practice → `explain` → summary. Exactly one `explain` per
lecture, near the end; one or two `workout`s (marked **(generate)** when they need `generate(rand)`); the rest
`try` / `blanks`. Review lectures are mostly interludes with short scene beats that re-draw the key picture.

**Interludes.** `try`: 3–5 choices, each with a `why` naming the misconception it represents; multi-select
(`multi`) mirrors his exams' "select TWO / select ALL". `solution` 2–4 short paragraphs that redo the problem.
`blanks`: typed blanks use the specs below; chip blanks for choosing a formula piece. `workout`: one
`item(data) → { prompt, answer, hints, solution }` used for the fixed problem and `generate(rand)`; draws rejected
until answers are clean (integers or simple fractions, simple multiples of π or √k) — check with `calc.js`.
Solutions are written the way the work should appear on paper and end with a check by another route where one
exists (dot products for a cross product, the other order of integration, the theorem's other side).

**Answer specs** (`lectern/src/core/answer.js` + CalcCore's `expr.js`). **Every key that contains letters must list them in
`vars`** (vectors, matrices, equations, bounds included), or the lecture tests fail with "list its variables in the spec's
vars". In typed keys a root without parentheses covers only the next factor: `32sqrt(3)pi` is 32·√3·π; write `sqrt(3pi)`
for √(3π).
- `{ type: 'number', value: '3pi/2' }` exact constants with π, √, e, ln, fractions (`'4sqrt(2)/3'`, `'(e^2-1)/2'`,
  `'ln 2'`); decimals are refused for any key that doesn't terminate (the learner is told the value is right and to give
  it exactly; the field says "exact value"). `approx: true` (≥ 3 significant digits) or `tol` for estimates.
- `{ type: 'expr', value: '2xy + 3', vars: ['x', 'y'] }` expressions (`vars` may include `t, u, v, r, theta, rho,
  phi, s, z`); `upToConstant: true` for potentials and antiderivatives; `domain` to sample inside a valid region.
- `{ type: 'vector', value: ['2x', 'y^2', '0'], vars? }` vectors of numbers or expressions; `parallel: true` for
  normals and directions (any nonzero multiple), `unit: true` to demand length 1.
- `{ type: 'point', value: ['0', '1', 'pi'] }`; `{ type: 'points', value: [['0','0'], ['1','1']] }` unordered.
- `{ type: 'equation', value: '2x - y + 3z = 5', vars: ['x', 'y', 'z'] }` equal up to a nonzero multiple
  (planes, tangent planes, Cartesian forms).
- `{ type: 'line', point: [1, 2, 3], direction: [2, 0, -1] }` any parametrization of the same line.
- `{ type: 'matrix', value: [['2x', '1'], ['0', 'e^y']], vars: ['x', 'y'] }` expression matrices (Df, Hf, Jacobians).
- Integral bounds: one typed blank per bound, each `{ type: 'expr', value: 'x^2', vars: ['x'] }`.
- `choice`, `multi`, `set`, `text` as in the matrix course.

**Format below.** Each lecture: goals, misconceptions, then beats in order. `scene` beats: id — *slide title*.
*Stage:* what is built and how it moves. *Steps:* the narration, one numbered item per `say`. Interludes give the
prompt, answer spec, choices with their `why`, hint and solution outline. All numbers verified.

---

## Visual components

What the lectures need, grouped by owner, with the lectures that use each. The 3D table below has been reconciled
with the shipped `lectern/docs/viz-calc3d.md` (demos in `#/kit`); the 2D table uses the names VizField2D announced. Where
a doc and this plan disagree, the doc is the truth. Shipped extras worth using: `surface.contours(levels, { labels,
dropped }).drop()`, `path.flyFrom(curve2d)` (a 2D slice flying into place in 3D), `P.genCylinder` (generalized
cylinders), `sp.label3d(p, tex, { backing })`, `sp.gradient(f, [a, b])`, `sp.angleArc(u, v, { at, label })`.

### 3D (VizSurface: `lectern/src/viz/space.js`, `surface.js`, doc `docs/viz-calc3d.md`)

| Component | API wanted | Used in |
| --- | --- | --- |
| Space | `s.space3d({ x, y, size, range: 3 \| [[x0,x1],[y0,y1],[z0,z1]], aspect, ticks, tickLabels, floor, box, yaw, pitch })`; `rotate(yaw, pitch)`, `orbit(deg, ms)`, `setCamera`, `draw()` (axes grow), `toStage([x,y,z])`, `label([x,y,z], tex)`, `point`, `vector`, `segment`, `line(P, v)` | every 3D lecture |
| Point construction | `sp.coordBox([a,b,c])`: dashed box/drops from the point to the floor and axes, drawn in order x, y, z | r3-graphing, spheres-sets, vectors-lines |
| Plane patch | `sp.plane({ normal, d }, { center, extent })` and by intercepts: `sp.planeIntercepts(a, b, c)` triangle in the first octant (traces drawn as segments) | r3-graphing, planes, triple-general |
| Graph surface | `sp.surface(f, { domain: [x0,x1,y0,y1] \| { disk: r } \| { region }, color, colorBy: 'height', opacity, mesh, res })`; `draw()` sweeps in; `setFn(g, { duration })` morph; `sliceCurve(axis, value)` → curve on the surface; `contours(levels)` on the surface with `drop()` (curves descend to the floor = contour map) and `lift()`; `patch(...)`; `normalAt(x, y)` | slices, quadrics, partials, tangent-planes, directional, local-extrema, global-extrema, double-rect, surface-integrals, flux |
| Parametric surface | `sp.parametric(P.sphere({ r }) \| P.cylinder({ r, h }) \| P.cone(…) \| P.paraboloid(…) \| P.torus(…) \| Φ, { u:[a,b], v:[c,d], color, opacity, mesh })`; `grow({ along: 'u' \| 'v' })`; `isoCurve('u' \| 'v', value)`; `patch(u0,u1,v0,v1)`; `normalAt(u, v)` (also shows `Φ_u`, `Φ_v`); `normals({ n })` field of normals; `setFn(Φ2)` morph with fixed boundary | quadrics, spherical-coords, parametric-surfaces, surface-integrals, flux, stokes, divergence-theorem |
| Quadric presets | ellipsoid, both hyperboloids, cone (two nappes), elliptic and hyperbolic paraboloid, generalized cylinders `x²+z²=1`, `z=y²`, `z=sin x`; any axis (`axis: 'x'\|'y'\|'z'`), shifted center | r3-graphing, quadrics, review-1 |
| Space curve | `sp.curve(r, { t:[a,b], color, width, arrows })`: `draw()` traces; `mover({ t, velocity, accel, trail })` with `moveT(t1, { duration })`; `tangentAt(t)` (r′, unit T); `pointAt(t)` | parametric-curves, curve-calculus, work, path-independence, stokes |
| Slice plane | `sp.slicePlane({ axis: 'x'\|'y'\|'z', value, extent })`: translucent; `moveTo(value)` anim; paired with `surface.sliceCurve` to light the trace | slices, quadrics, partials, double-rect (Fubini blade), triple-general |
| Tangent plane | `sp.tangentPlane(surface \| f, [a, b], { extent })` with the two tangent lines (x-slice, y-slice) | tangent-planes, gradient-geometry, local-extrema, parametric-surfaces |
| Solids | `sp.solid({ domain, top, bottom, walls })` with side walls, and `solid.stick(x, y)` for the vertical stick from bottom to top; `sp.cuboid(min, max)` (an axis-aligned block; `box()` is every mob's bounding box); `sp.region(domain)` on the floor (the shadow); Riemann columns `sp.columns(f, { domain, n, sample })` with `refine(n)`; a moving slice is `sp.slicePlane(...).moveTo(v)` | double-rect, triple-general, polar-cyl-integrals, spherical-integrals, change-variables |
| Coordinates | `sp.cylCoords([r,θ,z])` (r on the floor, θ arc, height); `sp.sphCoords([ρ,θ,φ])` (ρ segment, φ arc from +z, θ arc on the floor); coordinate surfaces `P.sphere` (ρ = c), `P.coneAngle` (φ = c), `P.halfPlane` (θ = c), `P.cylinder` (r = c); volume elements `sp.cylWedge({ r, theta, z, dr, dtheta, dz, labels })`, `sp.sphWedge({ rho, theta, phi, drho, dtheta, dphi, labels })` with labelled edges (`dρ`, `ρ\,d\varphi`, `\rho\sin\varphi\,d\theta`), `sp.boxElement(corner, [dx, dy, dz])` | polar-cylindrical, spherical-coords, polar-cyl-integrals, spherical-integrals |
| Vector geometry | `sp.parallelogram(u, v, { at })`, `sp.parallelepiped(u, v, w)`, angle arc between vectors with label, `rightAngle` | vectors-lines, dot-product, cross-product, planes |
| 3D fields | `sp.field(F, { grid, scale, color })`; `sp.paddle(at, axis)` with `spin({ turns })` (axis = the curl direction; negative turns spin clockwise); flux arrows through a surface `surface.flux(F)` colored by the sign of F·N, `surface.normals()`; boundary orientation via `sp.curve(…, { arrows: n })` | vector-fields, flux, stokes, divergence-theorem |
| Spheres and balls | sphere/ball look: solid surface = closed, dashed or ghosted boundary = open; distance segment between two points | spheres-sets |

### 2D (VizField2D: `lectern/src/viz/fields.js`, doc `docs/viz-calc2d.md`)

| Component | API (announced) | Used in |
| --- | --- | --- |
| Graphs | `p.graph(f, { domain })`; `s.axes({ x, y, width, height, range, names })` + `p.marker(x)` for one-variable graphs (slice curves z = f(x, b), g(t) = f(r(t)), integrands) | partials, curve-calculus, global-extrema, lagrange, work |
| Parametric curves | `p.parametric(r, { t, arrows })` `.draw()`, `.traceTo(t)`, `.normals()`; `p.mover(curve, { t, velocity, accel, trail })` `.moveT(t1)`; `p.polarCurve(f, { theta })` `.sweep()` | parametric-curves, curve-calculus, polar-cylindrical, work, green |
| Contours | `p.contours(f, levels, { labels, ramp, fill })` `.highlight(c)`; `p.levelCurve(f, c)`; `p.heatmap(f)` | slices, partials, directional, gradient-geometry, local-extrema, lagrange |
| Vector fields | `p.vectorField(F, { step, scale, normalize, colorBy })` `.setField(G)`; `p.gradientField(f)`; `p.flow(F, { particles, speed })` `.run(ms)`; `p.streamlines(F)`; `p.paddle(pt, F)` `.spin(ms)`; `p.divMarker(pt, F)` `.run(ms)` | gradient-geometry, vector-fields, work, path-independence, green |
| Regions | `p.region({ x:[a,b], y:[g1,g2] } \| { y:[c,d], x:[h1,h2] } \| { theta:[α,β], r:[r1,r2] }, { open })`; `.strip(v)` → `.sweep(to)`; `.switchTo(spec)` (type I ↔ type II); `.orient()` boundary arrows, `.normals()` outward | spheres-sets, global-extrema, double-general, triple-general (shadows), polar-cyl-integrals, green |
| Riemann | `p.riemann(region \| rect, { n })` `.refine(n)` | double-rect, polar-cyl-integrals |
| Polar | `p.polarGrid({ rStep, thetaStep })`, `p.polarTile([r, θ], { dr, dtheta })`, `p.polarPoint([r, θ])` `.moveTo` | polar-cylindrical, polar-cyl-integrals |
| Change of variables | `p.applyMap(T)` nonlinear warp of grid and objects; `p.tile([u0, v0], [du, dv])` `.jacobian(T)` (curved image + tangent parallelogram) | change-variables, polar-cyl-integrals |
| Line integrals | `p.walker(F, r, { t, plot })` (F and r′ at the walker, dot readout, running-area plot); `p.circulation(F, { x, y, n, mode })` `.spin()` / `.cancel()` (subdivide-and-cancel) | work, path-independence, green, stokes, one-theorem |
| Optimization | `p.lagrange(f, g, k)` `.slide(u)` (point on the constraint with ∇f, ∇g); `p.critical(pt, 'min'\|'max'\|'saddle')` | local-extrema, global-extrema, lagrange |
| Directional | `p.directional(f, pt, { angle, polarPlot })` `.turnTo(θ)` (compass rose; circle of slopes with diameter ∇f) | directional |
| Sets | `p.disk(c, r, { open })` (ε-disk; dashed = open), interior / boundary / exterior point probes | spheres-sets, partials (limits) |
| Limits | paths into a point (y = mx, y = x²) with a dot sliding in and the value read beside it (build from `p.parametric` + `p.mover` + `s.axes`) | partials |

---
## Lecture index

| # | id | title | section | min |
| --- | --- | --- | --- | --- |
| 1 | `r3-graphing` | Points, planes, and cylinders in R³ | Workbook 1.1 | 14 |
| 2 | `spheres-sets` | Distance, spheres, and the shape of a set | Workbook 1.2 | 16 |
| 3 | `slices` | Graphing with slices and level curves | Workbook 1.3 | 16 |
| 4 | `quadrics` | Quadric surfaces | Workbook 1.3 | 15 |
| 5 | `vectors-lines` | Vectors and lines | Workbook 1.4 | 16 |
| 6 | `dot-product` | Dot products, angles, and projections | Workbook 1.5 | 16 |
| 7 | `cross-product` | Determinants and the cross product | Workbook 1.6 | 16 |
| 8 | `planes` | Planes | Workbook 1.6 | 15 |
| 9 | `parametric-curves` | Parametric curves | Workbook 2.1 | 15 |
| 10 | `curve-calculus` | Velocity, arc length, and line integrals of functions | Workbook 2.2 | 18 |
| 11 | `polar-cylindrical` | Polar and cylindrical coordinates | Workbook 2.3 | 15 |
| 12 | `spherical-coords` | Spherical coordinates | Workbook 2.3 | 16 |
| 13 | `parametric-surfaces` | Parametric surfaces | Workbook 2.4 | 17 |
| 14 | `partials` | Limits, continuity, and partial derivatives | Workbook 3.1 | 16 |
| 15 | `tangent-planes` | Tangent planes and the derivative | Workbook 3.1 | 17 |
| 16 | `chain-rule` | The chain rule | Workbook 3.2 | 16 |
| 17 | `directional` | Directional derivatives and the gradient | Workbook 3.3 | 16 |
| 18 | `gradient-geometry` | Gradients, level sets, and normal vectors | Workbook 3.3 | 15 |
| 19 | `local-extrema` | Local extrema and the second derivative test | Workbook 3.4 | 17 |
| 20 | `review-1` | Review: curves, surfaces, and derivatives | Workbook 1.1–3.4 | 16 |
| 21 | `global-extrema` | Global extrema | Workbook 3.5 | 15 |
| 22 | `lagrange` | Lagrange multipliers | Workbook 3.6 | 17 |
| 23 | `double-rect` | Double and triple integrals over rectangles | Workbook 4.1 | 15 |
| 24 | `double-general` | Double integrals over general regions | Workbook 4.2 | 18 |
| 25 | `triple-general` | Triple integrals over general regions | Workbook 4.3 | 17 |
| 26 | `change-variables` | Change of variables and the Jacobian | Workbook 4.4 | 17 |
| 27 | `polar-cyl-integrals` | Integrals in polar and cylindrical coordinates | Workbook 4.5 | 16 |
| 28 | `spherical-integrals` | Integrals in spherical coordinates | Workbook 4.6 | 15 |
| 29 | `review-2` | Review: optimization and multiple integrals | Workbook 3.5–4.6 | 16 |
| 30 | `surface-integrals` | Surface area and surface integrals | Workbook 4.7 | 17 |
| 31 | `vector-fields` | Vector fields, curl, and divergence | Workbook 5.1 | 18 |
| 32 | `work` | Vector line integrals and work | Workbook 5.2 | 16 |
| 33 | `path-independence` | The fundamental theorem for line integrals | Workbook 5.3 | 17 |
| 34 | `flux` | Flux integrals | Workbook 5.4 | 17 |
| 35 | `stokes` | Stokes' theorem | Workbook 5.5 | 17 |
| 36 | `green` | Green's theorem | Workbook 5.6 | 16 |
| 37 | `divergence-theorem` | The divergence theorem | Workbook 5.7 | 16 |
| 38 | `one-theorem` | One fundamental theorem | Workbook 5.8 | 14 |
| 39 | `review-final` | Final review | Workbook ch. 1–5 | 16 |

39 lectures, 628 minutes. Units = the workbook chapters.

---

# Unit 1 · The geometry of R³

## 1. `r3-graphing` — Points, planes, and cylinders in R³ (Workbook 1.1 · 14 min)

**Goals**
- Read and draw right-handed coordinates; plot a point with its coordinate box.
- Graph simple planes (`z = 2`, `y = 2`, `x + y = 1`) and general planes `Ax + By + Cz = D` from intercepts and traces.
- Recognize a "generalized cylinder": an equation missing a variable is a plane curve swept along that axis.

**Misconceptions:** `x² + y² = 1` is a circle (in R³ it is a cylinder); `y = 2` is a line; a plane with a missing
variable "doesn't reach" that axis (it is parallel to it); points and planes need all three intercepts drawn exactly.

**Beats**
1. `scene` **hello-r3** — *A third direction.* Stage: `s.space3d` range 5, axes grow (`sp.draw()`); a right hand icon
   is not needed: the x→y arc and z arrow are drawn as a curved `s.arrow` near the origin; `sp.orbit(60)`.
   Steps: (1) In the plane you had two directions; space adds a third, straight up out of the floor. (2) We always use
   right-handed axes: curl from x toward y and your thumb points along z. (3) Turn the picture: the floor is the
   xy-plane, the two walls are the xz- and yz-planes.
2. `scene` **plot-point** — *Plotting a point.* Stage: `sp.coordBox([2, 4, 3])` drawn in order: 2 along x (orange), 4
   along y (teal), 3 up (blue), then the point `P = (2,4,3)` pops; second point `(-2, 4, 4)` likewise in red.
   Steps: (1) To place the point two, four, three: walk two along x… (2) four parallel to y… (3) then three up. The dashed
   box is what makes a 3D sketch readable. (4) Negative coordinates go behind the axes: minus two, four, four.
3. `scene` **simple-planes** — *Setting one coordinate.* Stage: `z = 2` as a horizontal patch (blue) with its label; it
   fades to `y = 2` (a wall parallel to the xz-plane, teal), then `x = 2` (orange). Steps: (1) The equation z equals two
   says nothing about x or y, so every point at height two qualifies: a horizontal plane. (2) y equals two is a wall.
   (3) In R³ a single equation usually cuts out a surface, not a curve.
4. `try` **try-y2** — "What is the set $y = 2$ in $\mathbb{R}^3$?" answer `{ type: 'choice', value: 'plane' }`. Choices:
   `line` (why: "In the xy-plane it would be a line; in R³, x and z are still free."), `plane` ✓ (why: "x and z are free,
   y is fixed: a plane parallel to the xz-plane."), `point` (why: "A point needs all three coordinates fixed."). Hint:
   which coordinates are still free? Solution: the set is $\{(x,2,z)\}$; two free coordinates make a plane.
5. `scene` **planes-intercepts** — *A general plane from its intercepts.* Stage: left tex `4x + 3y + 2z = 12`; set two
   variables to zero one at a time (`\part` coloring): `x = 3`, `y = 4`, `z = 6`; points drop on the axes; the three
   trace segments draw; triangle fills (`sp.planeIntercepts(3, 4, 6)`); orbit 45°. Steps: (1) To graph
   $4x + 3y + 2z = 12${four x plus three y plus two z equals twelve}, find where it hits each axis. (2) On the x-axis y and
   z are zero, so $x = 3$; likewise $y = 4$ and $z = 6$. (3) Connect them: those segments are the traces in the
   coordinate planes. (4) The triangle is the part of the plane in the first octant; the plane goes on forever.
6. `scene` **missing-variable-plane** — *A plane with a variable missing.* Stage: `x + y = 1` drawn: its line in the floor
   (green), then that line swept up and down in z into a vertical plane. Steps: (1) No z in the equation means z is free.
   (2) Draw the line $x + y = 1$ in the floor, then slide it up and down: a vertical plane.
7. `blanks` **fill-intercepts** — "The plane $2x + y + 3z = 6$ meets the axes at" lines: `x\text{-intercept } (`
   [typed number 3] `, 0, 0)`; `(0,` [typed 6] `, 0)`; `(0, 0,` [typed 2] `)`. Solution: set the other two variables to 0.
8. `scene` **cylinders** — *Cylinders: a curve swept along an axis.* Stage: `x² + y² = 1` circle in the floor (blue), then
   swept along z into a cylinder (`sp.parametric(P.cylinder({ r: 1, h: 4 }))` grows along v); then `z = y²`: parabola
   in the yz-plane (teal) swept along x; then `z = \sin x` swept along y. Steps: (1) In the plane $x^2+y^2=1${x squared plus
   y squared equals one} is a circle. In space z is free, so the circle slides up and down: a cylinder. (2) Same rule for
   $z = y^2${z equals y squared}: draw the parabola where x is zero, then sweep it along x. (3) The workbook calls any
   such surface a generalized cylinder: an equation missing a variable is a curve dragged along that variable's axis.
9. `try` **try-cylinder** — figure: three small 3D thumbnails (A: cylinder along y, B: cylinder along z, C: paraboloid).
   "Which picture is $x^2 + z^2 = 4$?" answer `{ type: 'choice', value: 'A' }`. Choices: `A` ✓ (why: "y is missing, so the
   circle in the xz-plane is swept along y."), `B` (why: "That one is $x^2+y^2=4$: z is the missing variable there."),
   `C` (why: "A paraboloid needs a variable to the first power, like $z = x^2 + y^2$."). Hint: which variable is missing?
10. `scene` **mistake-circle** — *The trap: it isn't a circle anymore.* Stage: a 2D plane with the circle $x^2+y^2=1$;
    `s.stamp('in R³?')`; the plane tilts into `space3d` and the circle extrudes into the cylinder; yellow surround on the
    equation. Steps: (1) Here's the trap: reading $x^2 + y^2 = 1$ as a circle. (2) In R³ the same equation is a whole
    cylinder. To get only the circle you need a second equation, like $z = 0$. One equation, one surface.
11. `workout` **wo-plane-graph** **(generate)** — "Sketch the plane $4x + 3y - 2z = 12$: give its three intercepts."
    answer `{ type: 'vector', value: ['3', '4', '-6'] }` (the x, y, z intercepts in order). Hints: (1) set $y = z = 0$;
    (2) a negative coefficient gives a negative intercept: the z-intercept is below the floor. Solution: $x = 3$, $y = 4$,
    $z = -6$; the triangle hangs below the xy-plane. `generate`: pick intercepts a, b, c from ±{1,…,6} with lcm ≤ 24,
    plane $\frac{L}{a}x + \frac{L}{b}y + \frac{L}{c}z = L$ with L = lcm(|a|,|b|,|c|).
12. `explain` **cp-missing** — "Why is $z = y^2$ a surface in $\mathbb{R}^3$, and how do you draw it?" Points: x does not
    appear so it can be anything; for each fixed x the slice is the same parabola $z = y^2$; draw the parabola in the yz-plane
    and translate it along the x-axis; one equation in three variables gives a surface.
13. `scene` **summary-r3** — *What you have now.* Stage: thumbnails: coordinate box, intercept triangle, cylinder. Steps:
    (1) Plot points with a coordinate box. (2) Graph planes by intercepts and traces. (3) A missing variable means
    sweep along that axis. Next: distance and spheres.

---

## 2. `spheres-sets` — Distance, spheres, and the shape of a set (Workbook 1.2 · 16 min)

**Goals**
- Use the 3D distance formula; write the equation of a sphere; find center and radius by completing the square.
- Distinguish sphere, closed ball, open ball; describe sets in set-builder notation.
- Decide whether a set is open, closed, neither, bounded, compact; find its boundary.
- State domain, target and image of a function of several variables.

**Misconceptions:** "not open" means closed; a sphere is solid (the sphere is the surface; the ball is solid); every
equation with $x^2+y^2+z^2$ is a sphere (the right side can be negative); image and target are the same.

**Beats**
1. `scene` **distance** — *Distance is Pythagoras twice.* Stage: points $A = (1,2,-2)$, $B = (-1,0,1)$ in `space3d` with
   the coordinate box between them; the floor diagonal (green dashed) then the vertical leg, right angles marked.
   Steps: (1) The distance from A to B: first across the floor, a right triangle with legs two and two. (2) Then up
   three, a second right triangle standing on the first. (3) $|AB| = \sqrt{2^2+2^2+3^2} = \sqrt{17}${the square root of
   seventeen}: square each difference, add, take the root.
2. `scene` **sphere-def** — *A sphere is every point at one distance.* Stage: defCard: sphere = set of points at distance
   r from a center: $(x-h)^2+(y-k)^2+(z-l)^2 = r^2$. A center point and many radius segments (all same length) whose
   tips trace the sphere (`P.sphere`), translucent. Then the closed ball (solid, filled) and the open ball (dashed
   boundary). Steps: (1) Fix a center and a radius; every point at exactly that distance forms a sphere. (2) Square the
   distance formula and you get its equation. (3) Points at most r away form the closed ball, with $\le$. (4) Points
   strictly less than r away form the open ball, with $<$: it does not include its skin.
3. `scene` **complete-square** — *Center and radius from a messy equation.* Stage: scratch pane: $x^2-4x+y^2+6y+z^2-10z+29=0$;
   group, add 4, 9, 25 to both sides (yellow), factor to $(x-2)^2+(y+3)^2+(z-5)^2 = 9$; sphere appears at right with
   center $(2,-3,5)$ and radius 3. Steps: (1) Group each variable. (2) Complete each square: half of minus four is minus
   two, square it, four; then nine; then twenty-five, added to both sides. (3) The right side is nine, so the center is
   two, minus three, five and the radius is three.
4. `try` **try-is-sphere** — "Which equation is a sphere?" answer `{ type: 'choice', value: 'b' }`. Choices:
   `a` $x^2+y^2+z^2+2x+6=0$ (why: "Completing the square gives $(x+1)^2+y^2+z^2 = -5$: no points at all."),
   `b` $x^2+y^2+z^2-6x+2y+6=0$ ✓ (why: "$(x-3)^2+(y+1)^2+z^2 = 4$: center $(3,-1,0)$, radius 2."),
   `c` $x^2+y^2-z^2=4$ (why: "A minus sign on $z^2$: that is a hyperboloid, not a sphere."). Hint: complete the square;
   the right side must be positive. Solution: walk b, show a's negative right side.
5. `blanks` **fill-sphere** — "The sphere with center $(1,2,3)$ through $(2,3,4)$ is" `(x-1)^2+(y-2)^2+(z-3)^2 = `
   [typed number 3]; "and the sphere whose diameter runs from $(1,2,3)$ to $(5,-2,5)$ has center" [point blank,
   `{ type: 'point', value: ['3','0','4'] }`] "and radius" [typed 3]. Solution: $r^2 = 1+1+1$; midpoint; half of
   $\sqrt{16+16+4} = 6$.
6. `scene` **boundary** — *Boundary points.* Stage: `s.plane` range [-1,5,-1,5]; the strip $D = \{1 < y \le 3\}$ shaded with
   `y = 1` dashed (not in D) and `y = 3` solid (in D); a probe `p.disk(c, 0.4)` slides onto the edge: half inside half
   outside (boundary point), then into the interior (wholly inside). Steps: (1) A boundary point is one where every
   little disk around it, however small, catches points inside the set and points outside. (2) Here both lines are
   boundary; the top one belongs to the set, the bottom one doesn't. (3) Points strictly between are interior: a
   small enough disk fits inside.
7. `scene` **open-closed** — *Open, closed, bounded, compact.* Stage: defCard list (definitions from the workbook): closed =
   contains all its boundary; open = contains none of it; bounded = fits in some ball; compact = closed and bounded.
   Then three panels: $1<y<3$ (open, unbounded), $1 < y \le 3$ (neither), $x^2+y^2\le 4$ (closed, bounded ⇒ compact,
   stamp "compact"). Steps: (1) Closed means the set keeps its whole boundary. (2) Open means it keeps none of it.
   (3) Most sets are neither; "not open" does not mean closed. (4) Compact is closed and bounded: remember it, the
   Extreme Value Theorem needs it.
8. `try` **try-topology** (multi) — "Select ALL true statements about $D = \{(x,y) : x^2 + y^2 < 4\}$." answer
   `{ type: 'multi', value: ['open', 'bounded'] }`. Choices: `open` ✓, `closed` (why: "The circle $x^2+y^2=4$ is the boundary
   and none of it is in D."), `bounded` ✓, `compact` (why: "Compact needs closed too."), `boundary-disk` "its boundary is
   the disk $x^2+y^2\le 4$" (why: "The boundary is only the circle."). Solution: strict inequality, circle not included.
9. `scene` **set-builder** — *Set-builder notation.* Stage: tex $S = \{(x,y,z) : x^2+y^2+z^2 = 1\}$ with parts colored:
   "the points" / "such that" / "condition"; the unit sphere draws; swaps to `≤` (ball fills) and `<` (dashed). Steps:
   (1) Read the colon as "such that". (2) Changing one symbol changes the shape: equals is the sphere, less-or-equal the
   closed ball, less-than the open ball.
10. `scene` **functions-vocab** — *Domain, target, image.* Stage: defCard: $f : D \to T$, domain = allowed inputs, target =
    the space outputs live in (always some $\mathbb{R}^k$ here), image = the outputs that actually occur. Example
    $f(x,y) = x^2+y^2$: domain $\mathbb{R}^2$ (whole plane shaded), target $\mathbb{R}$, image $[0,\infty)$ on a number
    line. Then $f(x,y) = \ln(9 - x^2 - y^2)$: domain the open disk of radius 3 (dashed circle), image $(-\infty, \ln 9]$.
    Steps: (1) The workbook avoids "range": it's ambiguous. (2) For x squared plus y squared, any input works, the output is
    a number, and only nonnegative numbers come out. (3) For the log, the inside must be positive: inside the circle of
    radius three. (4) The inside is at most nine, so outputs go up to $\ln 9$ and down without bound.
11. `blanks` **fill-domain** — For $f(x,y) = \sqrt{x + y + 1}$: "domain: $x + y \ge$" [typed −1]; "target: $\mathbb{R}$";
    "image:" chips [`[0,\infty)` ✓, `\mathbb{R}`, `(0,\infty)`]. Solution: square root needs a nonnegative inside; it outputs
    every nonnegative number (take $y=0$, $x = s^2 - 1$).
12. `scene` **mistake-not-open** — *The trap: "not open, so closed."* Stage: the strip $1 < y \le 3$ from beat 6; a false
    chain "not open ⇒ closed" struck through (`s.strike`); bottom edge rings yellow. Steps: (1) Here's the trap: the set
    isn't open, so it must be closed. (2) Closed needs every boundary point, and $y = 1$ is missing. It's neither.
13. `workout` **wo-complete-square** **(generate)** — "Find the center and radius of
    $x^2 + y^2 + z^2 + 4x - 2y + 6z + 5 = 0$." answer `{ type: 'vector', value: ['-2', '1', '-3', '3'] }` (center then
    radius; prompt says "enter $\langle h, k, l, r\rangle$"). Check: $4+1+9-5 = 9$, r = 3. Hints: (1) group and complete
    each square; (2) move the constants to the right: $4 + 1 + 9 - 5$. `generate`: integer center in [−4,4]³, r in 1..5,
    expand.
14. `try` **try-sphere-distance** — "How far apart are the spheres $x^2+y^2+z^2 = 4$ and $(x-4)^2+(y-2)^2+(z+1)^2 = 1$ (closest
    points)?" answer `{ type: 'number', value: 'sqrt(21) - 3' }` as a typed try. Hint: distance between centers minus both
    radii. Solution: centers $\sqrt{16+4+1} = \sqrt{21} \approx 4.58 > 3$, so they are separate; gap $\sqrt{21} - 3$.
15. `explain` **cp-compact** — "What does it mean for a set to be compact, and why is the open disk $x^2+y^2<1$ not
    compact?" Points: compact = closed and bounded; closed means it contains all its boundary points; the open disk's
    boundary is the unit circle, none of which is in the set; it is bounded but not closed.
16. `scene` **summary-sets** — *What you have now.* Steps: (1) Distance, spheres, completing the square. (2) Boundary,
    open, closed, bounded, compact. (3) Domain, target, image. Next: drawing surfaces by slicing them.

---

## 3. `slices` — Graphing with slices and level curves (Workbook 1.3 · 16 min)

**Goals**
- Graph a surface by drawing traces ($x=0$, $y=0$, $z=0$) and slices ($x=c$, $y=c$, $z=c$) and fitting them together.
- Draw level curves $f(x,y) = c$ as a labelled contour map, and read a surface from its contour map.
- Describe level surfaces $f(x,y,z) = c$ of a function of three variables.

**Misconceptions:** level curves are drawn in 3D at their height (they live in the xy-plane, labelled); equally spaced
contours mean the surface rises linearly; a contour map tells you which way is up (f and −f have the same curves,
only labels differ); traces alone determine the surface.

**Beats**
1. `scene` **slicing-idea** — *Reduce a dimension, then rebuild.* Stage: `space3d` with $z = x^2 + 3y^2$ hidden; the slice
   plane `x = 0` (orange) appears and its trace curve $z = 3y^2$ lights; then `z = 1`, `z = 2` (blue ellipses
   $x^2+3y^2 = 1, 2$); then the surface fills in between; orbit. Steps: (1) We can't draw a surface in one go, but we can
   draw curves, so we slice it. (2) The slice $x = 0$ is the parabola $z = 3y^2$. (3) Horizontal slices are ellipses that
   grow with height; at $z = 0$ just a point. (4) Fit the slices together and the bowl appears: an elliptic paraboloid.
2. `scene` **slice-procedure** — *The workbook's method.* Stage: 2D side panel shows each slice as a flat curve, then it
   flies into place in the 3D view (morph to `sliceCurve`). For $z = y^2$: slices $x = 0, 1, 2$ are the same parabola;
   slices $z = 1$ are two lines $y = \pm 1$. Steps: (1) Draw the slice in 2D. (2) Place it in 3D. (3) Repeat with more
   slices until the shape is obvious; here every x-slice is the same parabola, so it is a cylinder.
3. `try` **try-slice** — "What is the slice $z = 4$ of $z = x^2 + 3y^2$?" answer `{ type: 'choice', value: 'ellipse' }`.
   Choices: `circle` (why: "The coefficients 1 and 3 differ, so the curve is stretched: an ellipse."), `ellipse` ✓,
   `parabola` (why: "Parabolas come from vertical slices like $x = 0$."), `point` (why: "Only $z = 0$ gives a point.").
4. `scene` **saddle-slices** — *A surface you can't guess.* Stage: $z = y^2 - x^2$ built from slices: $x = 0$ upward
   parabola (teal), $y = 0$ downward parabola (orange), $y = \pm 1$ downward parabolas shifted up, $z = 0$ the lines
   $y = \pm x$, $z = 1$ a hyperbola opening along y, $z = -1$ along x; surface fills; orbit 90°. Steps: (1) Along the
   y-axis it curves up, along the x-axis it curves down. (2) Horizontal slices are hyperbolas that flip direction as z
   crosses zero; at zero, two crossing lines. (3) That is a saddle: the hyperbolic paraboloid.
5. `scene` **level-curves** — *Level curves: a map from above.* Stage: the bowl $z = x^2 + y^2$ with `contours([1,2,3,4,5])`
   on the surface, labelled; `contours.drop()` moves them to the floor; camera rotates to look straight down; a 2D
   `p.contours` replaces it with labels 1–5. Steps: (1) Slice at heights one through five and label each curve with its
   height. (2) Drop the curves onto the floor and look down: a topographic map. (3) Level curves are drawn in the
   xy-plane, each tagged with its height; that tag is the third dimension.
6. `scene` **reading-contours** — *Reading spacing.* Stage: two contour maps side by side: $f = \sqrt{x^2+y^2}$ (equally
   spaced circles) and $f = x^2 + y^2$ (circles crowding outward); each lifts into its surface (cone and bowl).
   Steps: (1) Same levels, different spacing. (2) Equally spaced circles: height grows at a constant rate, a cone.
   (3) Circles crowding together: the surface gets steeper as you go out, a bowl.
7. `try` **try-match-contours** — figure: two contour maps (A: lines $x + y = c$; B: hyperbolas $xy = c$ with labels).
   "Which map is $f(x,y) = xy$?" answer `{ type: 'choice', value: 'B' }`. Choices: `A` (why: "Straight parallel lines come
   from a plane like $f = x + y$."), `B` ✓ (why: "$xy = c$ is a hyperbola in quadrants I and III for $c>0$, II and IV for
   $c<0$; $c = 0$ is the two axes."). Solution as above.
8. `blanks` **fill-level-curve** — "The level curve $f(x,y) = x + y^2 = 2$ is the parabola $x = $" [typed expr
   `{ type: 'expr', value: '2 - y^2', vars: ['y'] }`] "which opens toward" chips [`-x` ✓ "negative x", `+x`, `+y`].
9. `scene` **level-surfaces** — *Functions of three variables.* Stage: $f(x,y,z) = x^2+y^2+z^2$: nested translucent spheres
   at levels 1, 4, 9 (radii 1, 2, 3), peeled open; then $f = x + y + z$: parallel planes; then $f = z - x^2 - y^2$:
   stacked paraboloids. Steps: (1) The graph of $f(x,y,z)$ would need four dimensions, so instead draw where f is constant.
   (2) For $x^2 + y^2 + z^2$, the level sets are spheres; level nine is the sphere of radius three. (3) For $z - x^2 - y^2$,
   each level $c$ is the paraboloid $z = x^2 + y^2 + c$, the same bowl shifted up.
10. `scene` **mistake-updown** — *The trap: which way is up?* Stage: contour map of $x^2 + y^2$ without labels, then two
    surfaces rise from it: the bowl and the dome $-(x^2+y^2)$; `s.stamp('same curves!')`. Steps: (1) Here's the trap:
    a contour map without its labels can't tell a hill from a pit. (2) $f$ and $-f$ have the same level curves. (3) Always
    read the labels; later, the gradient arrows decide.
11. `workout` **wo-slices** — "For $z = 4 - x^2 - y^2$ describe the slices $x = 0$, $z = 0$ and $z = 3$, and name the surface."
    answer `{ type: 'choice', value: 'dome' }` with choices (dome / bowl / saddle / cone) plus a self-check rubric:
    $x = 0$: $z = 4 - y^2$, downward parabola; $z = 0$: circle $x^2+y^2 = 4$; $z = 3$: circle radius 1; an
    upside-down paraboloid with vertex $(0,0,4)$. Hints: (1) substitute the constant; (2) is z growing or shrinking as you
    move out?
12. `explain` **cp-level** — "How are level curves of $f(x,y)$ related to the graph $z = f(x,y)$?" Points: a level curve is
    the horizontal slice $z = c$ of the graph; it is drawn in the xy-plane labelled with $c$; close contours mean steep;
    the labels (or arrows) say which way is uphill.
13. `scene` **summary-slices** — *What you have now.* Steps: (1) Slice, place, fit together, repeat. (2) Level curves are
    horizontal slices drawn flat and labelled. (3) Level surfaces picture functions of three variables. Next: the
    quadric surfaces, which you'll meet all semester.

---

## 4. `quadrics` — Quadric surfaces (Workbook 1.3 · 15 min)

**Goals**
- Know the six quadric surfaces (ellipsoid, cone, elliptic paraboloid, hyperbolic paraboloid, hyperboloids of one and
  two sheets) by shape, equation and slices.
- Identify a quadric from its equation (the decision recipe) including its axis and shifted vertex/center.

**Misconceptions:** the variable with the minus sign is never the axis (for one sheet it is); every quadric is centered
at the origin (complete the square); $x^2+y^2+4y = -z^2$ is a hyperboloid (it is a sphere); the cone is a hyperboloid.

**Beats**
1. `scene` **gallery** — *Six shapes to know by heart.* Stage: 2×3 grid of small `space3d` panels, each quadric preset
   drawing in turn with its name, then all slowly orbit together. Steps: (1) Quadric surfaces are the 3D cousins of the
   conic sections: every term has degree at most two. (2) Six of them cover everything you'll see. (3) We'll learn each
   one by its slices, then a recipe to tell them apart from the equation alone.
2. `scene` **ellipsoid-cone** — *Ellipsoid and cone.* Stage: big panel, $\frac{x^2}{4}+\frac{y^2}{16}+\frac{z^2}{9}=1$
   with intercepts 2, 4, 3 marked and a z-slice plane sweeping (ellipses shrink to nothing at $z = \pm 3$); then the
   cone $z^2 = x^2 + y^2$: z-slices are circles growing linearly, the $x = 0$ slice is two crossing lines. Steps: (1) The
   ellipsoid: all three squares, all plus, equal to one; the denominators' roots are the intercepts. (2) Every slice is an
   ellipse, and slices beyond an intercept are empty. (3) The cone: equal to zero instead of one; slices grow linearly and
   two lines cross at the vertex.
3. `scene` **paraboloids** — *Two paraboloids.* Stage: $z = x^2 + y^2$ (bowl, z-slices circles) and $z = y^2 - x^2$ (saddle)
   side by side; a variable to the first power is highlighted yellow in both equations. Steps: (1) One variable not
   squared means a paraboloid opening along that variable. (2) Same signs on the squares: elliptic, a bowl. (3) Opposite
   signs: hyperbolic, a saddle.
4. `scene` **hyperboloids** — *One sheet or two.* Stage: $x^2 + y^2 - z^2 = 1$ (one sheet; waist circle at $z = 0$
   highlighted) morphs through the cone (right side 0) into $-x^2 - y^2 + z^2 = 1$ (two sheets; slice plane at $z = 0.5$
   finds nothing). Steps: (1) All squared, equal to one, one minus sign: one sheet, wrapped around the axis of the odd
   variable. Every slice is an ellipse, smallest at the waist. (2) Turn the right side down to zero: the cone sits between.
   (3) Two minus signs: two sheets, with a gap where the slices are empty.
5. `scene` **recipe** — *The recipe.* Stage: flowchart (text boxes + arrows, built from `txt.box()`): "a variable to the
   first power?" → yes → "squares same sign?" elliptic / hyperbolic paraboloid; no → "= 0?" → cone; "= 1": count minus
   signs 0 / 1 / 2 → ellipsoid / one sheet / two sheets. Steps: (1) First ask: is some variable not squared? (2) If all are
   squared, look at the right side: zero gives a cone. (3) Otherwise count the minus signs: none, one, or two.
6. `try` **try-identify** (multi) — "Select ALL correct identifications." answer `{ type: 'multi', value: ['a', 'c', 'd'] }`.
   Choices: `a` $x^2 + 2y^2 - 3z^2 = 4$: hyperboloid of one sheet, axis z ✓; `b` $x^2 - 2y^2 - 3z^2 = 4$: one sheet (why:
   "Two minus signs: two sheets, opening along x."); `c` $x - 2y^2 - 3z^2 = 4$: elliptic paraboloid opening along +x ✓;
   `d` $x^2 - 2y^2 - 3z^2 = 0$: cone with axis x ✓; `e` $x + 2y^2 - 3z^2 = 4$: elliptic paraboloid (why: "The squares have
   opposite signs: a saddle."). Solution: apply the recipe to each.
7. `scene` **axis-rule** — *Which axis?* Stage: $x^2 + 2y^2 - 3z^2 = 4$ (axis z, the minus) and $x^2 - 2y^2 - 3z^2 = 4$ (axis x,
   the lone plus) drawn with their axes in yellow; $\frac{x}{4} = \frac{y^2}{4} + \frac{z^2}{9}$ opens along x. Steps:
   (1) One sheet: the minus sign marks the axis. (2) Two sheets: the lone plus sign marks the axis. (3) Paraboloid: the
   unsquared variable is the axis.
8. `scene` **shifted** — *Shifted quadrics.* Stage: scratch: $x^2+y^2-2y-6x-z+12=0$ → $(x-3)^2 + (y-1)^2 = z - 2$; the bowl
   draws with vertex $(3,1,2)$ marked. Steps: (1) Linear terms in a squared variable mean a shift: complete the square. (2)
   Here we get a bowl, an elliptic paraboloid, with its vertex moved to three, one, two.
9. `blanks` **fill-shift** — "$x^2+y^2+4y = -z^2$ becomes $x^2 + (y+$" [typed 2] "$)^2 + z^2 = $" [typed 4] ", a" chips
   [`\text{sphere}` ✓, `\text{hyperboloid of two sheets}`, `\text{cone}`]. Solution: move $z^2$ left; true/false 16 of the
   workbook ("two-sheeted hyperboloid") is false.
10. `scene` **mistake-signs** — *The trap: miscounting signs.* Stage: $-x^2 - y^2 + z^2 = -1$ with a tempting "two minus signs
    ⇒ two sheets" (struck); multiply by −1: $x^2 + y^2 - z^2 = 1$, one sheet. Steps: (1) Here's the trap: count signs only
    after the right side is $+1$. (2) Multiplying through by minus one flips every sign: this is one sheet.
11. `try` **try-match** — figure: five small surfaces A–E (workbook 1.3 #15). "Which graph is $z^2 = 2x^2 + 5y^2$?" answer
    `{ type: 'choice', value: 'cone' }`; choices name the shapes: bowl (why: "$z = 2x^2+5y^2$ would be the bowl; here $z$ is
    squared."), saddle, cone ✓, ellipsoid (why: "That's $z^2 = -2x^2 - 5y^2 + 5$.").
12. `workout` **wo-identify** **(generate)** — "Identify $4x^2 + y^2 + z^2 - 8x - 24y + 4z + 55 = 0$ and give its center." answer
    `{ type: 'point', value: ['1', '12', '-2'] }`, plus the name ellipsoid in the solution. Work: $4(x-1)^2 + (y-12)^2 +
    (z+2)^2 = -55 + 4 + 144 + 4 = 97$: an ellipsoid centered $(1,12,-2)$. Hints: (1) factor the 4 before completing the
    square in x; (2) collect the constants on the right. `generate`: random center in [−5,5]³, positive coefficients
    (a, b, c) ∈ {1,2,4}, right side a perfect positive value.
13. `explain` **cp-quadric** — "How do you tell a hyperboloid of one sheet from one of two sheets, using slices?" Points:
    write it with right side +1; one minus sign → every slice perpendicular to the axis is a nonempty ellipse (connected,
    one piece); two minus signs → slices near the center are empty (a gap), so two pieces; the odd variable is the axis.
14. `scene` **summary-quadrics** — *What you have now.* Stage: the gallery returns, each tile labelled with its equation and
    recipe branch. Steps: (1) Six surfaces, one recipe. (2) Shifts by completing the square. Next: vectors, the language
    for everything else.

---

## 5. `vectors-lines` — Vectors and lines (Workbook 1.4 · 16 min)

**Goals**
- Add vectors and scale them, algebraically and tip-to-tail; find $\vec{PQ} = Q - P$, length, unit vectors.
- Write a parametric line $\vec r(t) = P + t\vec v$; find where it meets a coordinate plane.
- Decide whether two lines intersect, are parallel, or are skew (solve with two different parameters).

**Misconceptions:** using one parameter for both lines; $\vec{PQ} = P - Q$; parallel lines must be the same line;
two non-parallel lines in R³ must meet; a direction vector must be a unit vector.

**Beats**
1. `scene` **arrows** — *A vector is a displacement.* Stage: `space3d`: point $P = (-2,3,1)$, point $Q = (1,2,3)$, vector
   $\vec{PQ}$ (blue) grows; a copy slides to the origin (same arrow); tex $\vec{PQ} = Q - P = \langle 3,-1,2\rangle$.
   Steps: (1) A vector has a length and a direction, but no fixed home. (2) The arrow from P to Q is end minus start:
   three, minus one, two. (3) Points get parentheses, vectors angle brackets.
2. `scene` **operations** — *Adding and scaling.* Stage: 2D plane: $\vec A = \langle 1,4\rangle$, $\vec B = \langle 3,1\rangle$,
   tip-to-tail sum (green) $\langle 4,5\rangle$, then $2\vec A$, $-\vec A$, $\vec A - \vec B$ as $\vec A + (-\vec B)$. Steps: (1)
   Add componentwise; geometrically put B's tail on A's tip. (2) Scaling stretches, and a negative scalar flips the
   direction. (3) A minus B is the arrow from B's tip to A's tip.
3. `scene` **length-unit** — *Length and unit vectors.* Stage: $\vec v = \langle 2,3,6\rangle$ with its coordinate box; length
   $\sqrt{4+9+36} = 7$; the unit vector $\langle \tfrac27, \tfrac37, \tfrac67\rangle$ shrinks onto it (green). Steps: (1) Length
   is the distance formula: seven. (2) Divide by the length to get a unit vector in the same direction. (3) Basis vectors
   $\hat\imath, \hat\jmath, \hat k$ are the unit vectors along the axes: $\langle 2,3,6\rangle = 2\hat\imath + 3\hat\jmath + 6\hat k$.
4. `blanks` **fill-vectors** — `\langle 1,2,3\rangle - 3\langle 4,-2,8\rangle = ` [vector blank `['-11','8','-21']`];
   "the length of $\langle 4,-2,7\rangle$ is" [typed number `sqrt(69)`], "so a unit vector along it is $\frac{1}{\sqrt{69}}\langle 4,-2,7\rangle$".
   Solution: componentwise; $16 + 4 + 49 = 69$.
5. `scene` **lines** — *A line is a point plus a direction.* Stage: $P = (2,1,-3)$, $Q = (1,-3,8)$; direction
   $\vec v = \vec{PQ} = \langle -1,-4,11\rangle$; mover on $\vec r(t) = P + t\vec v$ with t readout (t = 0 at P, t = 1 at Q, t
   = −0.5 behind P); the full line draws. Steps: (1) Start at P and walk in the direction v: $\vec r(t) = P + t\vec v$.
   (2) t is a time stamp: at zero you're at P, at one at Q, negative t goes backwards. (3) Any point on the line and any
   multiple of v give the same line: the equation is not unique.
6. `scene` **line-meets-plane** — *Where does a line cross the floor?* Stage: line through $(1,2,3)$ and $(4,6,8)$:
   $\vec r(t) = (1,2,3) + t\langle 3,4,5\rangle$; the floor plane; set $z(t) = 3 + 5t = 0$, $t = -\tfrac35$; point
   $(-\tfrac45, -\tfrac25, 0)$ lights green. Steps: (1) The xy-plane is where z is zero. (2) Solve $3 + 5t = 0$: t is minus
   three fifths. (3) Plug that t into all three coordinates.
7. `try` **try-line-plane** — "Where does $\vec r(t) = (1,2,3) + t\langle 3,4,5\rangle$ meet the plane $z = 13$?" answer
   `{ type: 'point', value: ['7','10','13'] }`. Hint: solve $3 + 5t = 13$. Solution: $t = 2$, $(1+6, 2+8, 13)$.
8. `scene` **intersect-lines** — *Do two lines meet?* Stage: $\vec r_1(t) = \langle 5+t, 1-t, 8-3t\rangle$ (blue),
   $\vec r_2(s) = \langle 1+2s, -4+s, 8-2s\rangle$ (red); scratch: three equations, two unknowns; solve the first two: $t = 2$,
   $s = 3$; check the third: $8 - 6 = 8 - 6$ ✓; both movers arrive at $(7,-1,2)$ (green) at their own times. Steps:
   (1) Give each line its own parameter: they can pass the same point at different times. (2) Three equations, two
   unknowns: solve two of them. (3) The third is the test: it holds, so they cross at seven, minus one, two.
9. `scene` **skew** — *Skew lines.* Stage: $\vec r_1 = \langle t, -4+t, 8-2t\rangle$, $\vec r_2 = \langle 2+2s, -1+s, 3-2s\rangle$;
   solve first two: $t = 4$, $s = 1$; third: $0 \ne 1$ ✗; directions $\langle 1,1,-2\rangle$, $\langle 2,1,-2\rangle$ not
   parallel; the camera orbits to show they pass over each other. Steps: (1) Same recipe: the first two equations give
   t four, s one. (2) The third fails: zero is not one. (3) The directions aren't parallel either, so the lines are skew:
   not parallel, never meeting, something that can't happen in the plane.
10. `scene` **mistake-one-param** — *The trap: one parameter for both.* Stage: tex $\vec r_1(t) = \vec r_2(t)$ (yellow) giving
    three equations in one unknown, inconsistent ("no intersection!" stamp struck), versus the correct $t, s$ system.
    Steps: (1) Here's the trap: setting both lines equal at the same t asks whether two particles collide, not whether
    their paths cross. (2) With one parameter you'll usually find "no solution" for lines that really do meet.
11. `try` **try-classify** — "$\vec r_1 = (1,3,4) + t\langle 1,-1,2\rangle$ and $\vec r_2 = (2,3,-1) + t\langle 1,-1,2\rangle$
    are:" answer `{ type: 'choice', value: 'parallel' }`. Choices: `same` (why: "$(2,3,-1) - (1,3,4) = \langle 1,0,-5\rangle$ is
    not a multiple of the direction, so the second line's point isn't on the first."), `parallel` ✓, `intersect`, `skew`
    (why: "Skew lines have non-parallel directions; these directions are equal.").
12. `workout` **wo-intersect** **(generate)** — "Do $\vec r_1(t) = \langle 1+2t, 3t, 2-t\rangle$ and
    $\vec r_2(s) = \langle 9+2s, 5-4s, 1+2s\rangle$ intersect? If so, where?" Solve: $1+2t = 9+2s$, $3t = 5-4s$ → $t = 3$, $s = -1$;
    third: $2 - 3 = -1$ and $1 - 2 = -1$ ✓ → point $(7, 9, -1)$. answer `{ type: 'point', value: ['7','9','-1'] }`. Hints:
    (1) use t and s; (2) solve the first two equations, test the third. `generate`: pick an intersection point and two
    non-parallel integer directions and parameter values, so the answer exists; one in three draws make the lines skew
    instead (answer then a `choice`-style "none": prompt asks "enter the point, or 'none'"; use `{ type: 'text',
    accept: ['none'] }` for those).
13. `explain` **cp-skew** — "What does it mean for two lines in R³ to be skew, and how do you show it?" Points: skew = not
    parallel and not intersecting; check directions are not multiples; solve $\vec r_1(t) = \vec r_2(s)$ with two parameters;
    the system has no solution (the third equation fails).
14. `scene` **summary-vectors** — *What you have now.* Steps: (1) $\vec{PQ} = Q - P$, length, unit vectors. (2) $P + t\vec v$.
    (3) Intersect with two parameters. Next: the dot product measures angles.

---

## 6. `dot-product` — Dot products, angles, and projections (Workbook 1.5 · 16 min)

**Goals**
- Compute $\vec A\cdot\vec B$, use $\vec A\cdot\vec B = |\vec A||\vec B|\cos\theta$ to find angles and test orthogonality.
- Compute $\operatorname{comp}_{\vec A}\vec B$, $\operatorname{proj}_{\vec A}\vec B$, $\operatorname{orth}_{\vec A}\vec B$.
- Multiply matrices (rows dot columns), needed for derivative matrices later.

**Misconceptions:** the dot product is a vector; $\operatorname{proj}_{\vec A}\vec B = \operatorname{proj}_{\vec B}\vec A$;
the component is always positive; dividing by $|\vec A|$ once instead of $|\vec A|^2$ in the vector projection.

**Beats**
1. `scene` **dot-def** — *Multiply matching parts, add.* Stage: $\vec A = \langle 1,4,2\rangle$, $\vec B = \langle -2,3,1\rangle$ on
   the left with the products $-2, 12, 2$ appearing under each pair, sum 12 (green); properties list on a card
   ($\vec A\cdot\vec A = |\vec A|^2$, commutative, distributive). Steps: (1) Multiply matching components and add: one number
   comes out, twelve. (2) A vector dotted with itself is its length squared.
2. `scene` **angle** — *The dot product knows the angle.* Stage: `space3d` with A and B from a common tail, angle arc θ;
   theorem card $\vec A\cdot\vec B = |\vec A||\vec B|\cos\theta$; B swings: as θ passes 90° the value readout crosses zero
   and goes negative. Then $\cos\theta = \frac{12}{\sqrt{21}\sqrt{14}} = \frac{12}{7\sqrt 6}$, $\theta \approx 45.6°$. Steps:
   (1) The law of cosines turns into this formula. (2) Positive means acute, zero means perpendicular, negative means
   obtuse. (3) For our pair, $\cos\theta$ is twelve over seven root six, about forty-six degrees.
3. `scene` **clean-angle** — *An exact angle.* Stage: $\langle 1,1,0\rangle$ and $\langle 0,1,1\rangle$; dot 1, lengths $\sqrt2$,
   $\cos\theta = \tfrac12$, $\theta = \tfrac{\pi}{3}$; the arc labelled $60°$. Steps: (1) Dot product one, each length root two.
   (2) Cosine one half: the angle is pi over three.
4. `try` **try-orthogonal** — "For which $a$ are $\langle 1,2,3\rangle$ and $\langle 1,2,a\rangle$ orthogonal?" answer
   `{ type: 'number', value: '-5/3' }`. Hint: set the dot product to zero. Solution: $1 + 4 + 3a = 0$.
5. `scene` **projection** — *How much of B points along A?* Stage: 2D first: $\vec A = \langle 1,0\rangle$, $\vec B = \langle 2,3\rangle$;
   a light shines perpendicular to A, B's shadow on A's line is $\langle 2,0\rangle$ (green); dashed drop with right angle;
   then defCard of the three formulas: $\operatorname{comp}_{\vec A}\vec B = \frac{\vec A\cdot\vec B}{|\vec A|}$,
   $\operatorname{proj}_{\vec A}\vec B = \frac{\vec A\cdot\vec B}{|\vec A|^2}\vec A$,
   $\operatorname{orth}_{\vec A}\vec B = \vec B - \operatorname{proj}_{\vec A}\vec B$. Steps: (1) Drop a perpendicular from B's
   tip to A's line: the shadow is the projection. (2) The component is its signed length; the projection is the shadow
   as a vector. (3) What's left over, B minus the projection, is perpendicular to A.
6. `scene` **projection-3d** — *A projection in space.* Stage: $\vec A = \langle -2,2,1\rangle$, $\vec B = \langle 3,1,7\rangle$;
   scratch: $\vec A\cdot\vec B = 3$, $|\vec A|^2 = 9$, comp $= 1$, proj $= \tfrac13\langle -2,2,1\rangle$, orth
   $= \langle \tfrac{11}{3}, \tfrac13, \tfrac{20}{3}\rangle$; check orth·A $= 0$ ✓; the 3D picture shows B = proj + orth with a
   right angle. Steps: (1) Dot product three, A's length squared nine. (2) The projection is a third of A. (3) Subtract to
   get the orthogonal part, and check it: its dot product with A is zero.
7. `blanks` **fill-proj** — For $\vec A = \langle 2,-1,5\rangle$, $\vec B = \langle -1,2,1\rangle$: "$\vec A\cdot\vec B = $" [typed 1];
   "$\operatorname{proj}_{\vec A}\vec B = $" [vector `['1/15','-1/30','1/6']`]. Solution: $-2 - 2 + 5 = 1$, $|\vec A|^2 = 30$,
   proj $= \tfrac{1}{30}\langle 2,-1,5\rangle$.
8. `scene` **mistake-proj** — *The traps: order and the square.* Stage: compute $\operatorname{proj}_{\vec B}\vec A$ for the beat-6
   pair: $\frac{3}{59}\langle 3,1,7\rangle$, a different vector (yellow); then the "divide once" error
   $\frac{3}{3}\vec A = \vec A$ struck through. Steps: (1) Projecting A onto B is a different arrow: order matters. (2) The
   vector projection divides by the length squared; dividing once gives the wrong length.
9. `try` **try-proj-tf** (multi) — "Select ALL true statements." answer `{ type: 'multi', value: ['b', 'd'] }`. Choices:
   `a` "$\operatorname{proj}_{\vec A}\vec B = \operatorname{proj}_{\vec B}\vec A$ for all A, B" (why: "Beat 8: different lines,
   different arrows."); `b` "$|\operatorname{proj}_{\vec V}\vec W| \le |\vec W|$" ✓; `c` "$\operatorname{comp}_{\vec A}\vec B$ is
   never negative" (why: "Obtuse angle ⇒ negative component."); `d` "If $\vec A\cdot\vec B < 0$ the angle is obtuse" ✓.
10. `scene` **work** — *Work: force along the motion.* Stage: crate dragged along a displacement $\vec d = \langle 4,2,1\rangle$ by
    force $\vec F = \langle 2,1,3\rangle$; only the projection along d does work; $W = \vec F\cdot\vec d = 13$. Steps: (1) Only the
    part of the force along the motion does work. (2) That is exactly a dot product: thirteen.
11. `scene` **matrices** — *Matrix multiplication is dot products.* Stage: `s.matrix` 2×3 times 3×2:
    `[[1,2,0],[0,-1,3]]·[[0,-2],[3,-1],[1,0]]`; each entry highlights a row and a column and fills in: `[[6,-4],[0,1]]`.
    Steps: (1) Entry i, j is row i of the first dotted with column j of the second. (2) Inner sizes must match; the outer
    sizes give the shape. (3) We'll use this for derivative matrices and the chain rule.
12. `blanks` **fill-matmul** — `\begin{bmatrix}1&4\\2&-3\end{bmatrix}\begin{bmatrix}3&2\\1&-1\end{bmatrix}` = matrix blank
    `[['7','-2'],['3','7']]`. Solution: rows dot columns: $3+4$, $2-4$, $6-3$, $4+3$.
13. `workout` **wo-angle** **(generate)** — "Find the angle between $\vec v = \langle 1,0,1\rangle$ and
    $\vec w = \langle 1,1,0\rangle$, and $\operatorname{proj}_{\vec w}\vec v$." answer `{ type: 'vector', value: ['1/2','1/2','0'] }`
    with the angle $\pi/3$ in the solution (and checked in a first blank-style step: prompt asks for the projection; the
    solution shows $\cos\theta = \tfrac12$). `generate`: integer vectors with entries in {−2,…,2}, nonzero, dot product ≠ 0.
14. `explain` **cp-dot** — "What does the sign of $\vec A\cdot\vec B$ tell you, and why?" Points: $\vec A\cdot\vec B =
    |\vec A||\vec B|\cos\theta$ and lengths are positive; positive ⇔ θ < 90°; zero ⇔ perpendicular; negative ⇔ obtuse; the
    component of B along A has the same sign.
15. `scene` **summary-dot** — *What you have now.* Steps: (1) Dot product, angles, orthogonality. (2) comp, proj, orth.
    (3) Matrix products. Next: the cross product builds perpendicular vectors.

---

## 7. `cross-product` — Determinants and the cross product (Workbook 1.6 · 16 min)

**Goals**
- Compute 2×2 and 3×3 determinants by cofactor expansion (the + − + pattern).
- Compute $\vec A\times\vec B$ as a determinant; know it is perpendicular to both, right-handed, with length
  $|\vec A||\vec B|\sin\theta$ = parallelogram area; anticommutative; zero for parallel vectors.
- Areas of parallelograms and triangles; volume of a parallelepiped $|\vec A\cdot(\vec B\times\vec C)|$.

**Misconceptions:** forgetting the minus on the $\hat\jmath$ term; $|\vec A\times\vec B|$ is the triangle's area;
$\vec A\times\vec B = \vec 0$ means one vector is zero; crossing position vectors instead of edge vectors; cross product
is associative or commutative.

**Beats**
1. `scene` **determinants** — *Determinants by expansion.* Stage: `s.matrix([[8,1],[3,8]], { brackets: '||' })` = 61 by
   diagonals; then `[[5,4,-1],[1,2,3],[7,3,2]]`: the + − + signs float over the top row, each entry's minor highlighted
   (row and column greyed), minors $-5, -19, -11$, total $5(-5) - 4(-19) - 1(-11) = 62$. Steps: (1) Two by two: down-right
   product minus up-right product. (2) Three by three: walk along the top row with signs plus, minus, plus, each times the
   two by two left when you cover its row and column. (3) Sixty-two.
2. `scene` **cross-what** — *A vector perpendicular to both.* Stage: `space3d`: $\vec a = \langle 2,-1,3\rangle$ (blue),
   $\vec b = \langle 1,4,-2\rangle$ (red), parallelogram between them; $\vec a\times\vec b$ (purple) rises perpendicular;
   right-angle marks to both; orbit. Steps: (1) Given two vectors, the cross product is a third vector standing straight
   out of the parallelogram they span. (2) Its direction comes from the right hand: fingers along a, curl toward b, thumb.
   (3) Its length is the parallelogram's area.
3. `scene` **cross-compute** — *Computing it.* Stage: the determinant `[[i,j,k],[2,-1,3],[1,4,-2]]`; i-minor $2 - 12 = -10$;
   j-minor $-4 - 3 = -7$ with the minus written first (yellow) → $+7$; k-minor $8 + 1 = 9$; result $\langle -10, 7, 9\rangle$;
   checks: $\vec a\cdot(\vec a\times\vec b) = -20 - 7 + 27 = 0$ ✓, $\vec b\cdot(\vec a\times\vec b) = -10 + 28 - 18 = 0$ ✓.
   Steps: (1) Put i, j, k on top, then a, then b, and expand. (2) The middle term carries a minus: write it before you
   evaluate the minor. (3) Check by dotting with both inputs: both zero.
4. `blanks` **fill-cross** — `\langle 1,2,3\rangle \times \langle 7,3,2\rangle = ` [vector `['-5','19','-11']`]. Hint: the
   $\hat\jmath$ component is $-(1\cdot 2 - 3\cdot 7)$. Solution: $4 - 9$, $-(2-21)$, $3 - 14$.
5. `scene` **cross-props** — *Properties.* Stage: card: $|\vec A\times\vec B| = |\vec A||\vec B|\sin\theta$,
   $\vec B\times\vec A = -\vec A\times\vec B$, parallel ⇒ $\vec 0$, $\hat\imath\times\hat\jmath = \hat k$ cycle diagram; the 3D
   picture flips to $\vec b\times\vec a$ (pointing down); b swings toward a and the cross product shrinks to zero. Steps:
   (1) Swap the order and the arrow flips. (2) As the angle closes, the parallelogram flattens and the cross product
   vanishes: parallel vectors have zero cross product. (3) The basis cycle: i cross j is k, j cross k is i, k cross i is j.
6. `try` **try-cross-tf** (multi) — "Select ALL true." answer `{ type: 'multi', value: ['a', 'c'] }`. Choices: `a`
   "$\langle 1,2,3\rangle\times\langle 2,4,6\rangle = \vec 0$" ✓; `b` "$\vec A\times\vec B = \vec B\times\vec A$" (why: "They
   are negatives."); `c` "$\hat k\times(\hat\jmath\times\hat\imath) = \vec 0$" ✓ (why: "$\hat\jmath\times\hat\imath = -\hat k$, and
   $\hat k\times(-\hat k) = \vec 0$."); `d` "there are unit vectors with $|\vec U\times\vec V| = 2$" (why: "$|\sin\theta| \le 1$.").
7. `scene` **triangle-area** — *Area of a triangle.* Stage: $P = (1,1,0)$, $Q = (2,3,1)$, $R = (0,2,4)$; edges
   $\vec{PQ} = \langle 1,2,1\rangle$, $\vec{PR} = \langle -1,1,4\rangle$; cross $\langle 7,-5,3\rangle$, length $\sqrt{83}$; the
   parallelogram is drawn and split by its diagonal; area $\tfrac{\sqrt{83}}{2}$. Steps: (1) Turn the points into edge
   vectors from one corner. (2) Cross them: seven, minus five, three, with length root eighty-three. (3) That's the
   parallelogram; the triangle is half.
8. `scene` **mistake-middle** — *The trap: the middle sign.* Stage: $\langle 3,-2,1\rangle\times\langle 1,4,-2\rangle$ computed
   wrong as $\langle 0,-7,14\rangle$ (yellow), dot check $3\cdot0 + (-2)(-7) + 14 = 28 \ne 0$ ✗; corrected
   $\langle 0, 7, 14\rangle$, check 0 ✓. Steps: (1) Here's the trap: drop the minus on the middle term. (2) The length is
   still right, so only the dot check catches it: twenty-eight is not zero.
9. `scene` **triple-product** — *Volume of a parallelepiped.* Stage: `sp.parallelepiped` on $\vec A = \langle 2,1,0\rangle$,
   $\vec B = \langle 0,1,3\rangle$, $\vec C = \langle 0,2,0\rangle$; base = $|\vec B\times\vec C|$, height = component of A along
   $\vec B\times\vec C$; determinant `[[2,1,0],[0,1,3],[0,2,0]]` $= -12$, volume 12. Steps: (1) Volume is base area times
   height. (2) Base area is a cross product, height a component along it: together $\vec A\cdot(\vec B\times\vec C)$.
   (3) That's the determinant with the three vectors as rows: minus twelve, so the volume is twelve.
10. `try` **try-unit-normal** — "How many unit vectors are perpendicular to both $\langle 1,2,1\rangle$ and $\langle 2,-1,3\rangle$?"
    answer `{ type: 'choice', value: 'two' }`; choices one / two ✓ / infinitely many (why: "Perpendicular to two
    non-parallel vectors pins down a line; a line has two unit directions: $\pm\langle 7,-1,-5\rangle/(5\sqrt3)$."). Solution
    gives both.
11. `workout` **wo-cross** **(generate)** — "Compute $\langle 3,-1,9\rangle\times\langle 2,-3,-2\rangle$ and the area of the
    triangle with those two edges." answer `{ type: 'vector', value: ['29','24','-7'] }`; solution area $\tfrac12\sqrt{841+576+49}
    = \tfrac{\sqrt{1466}}{2}$ and both dot checks. Hints: (1) minus on the j term; (2) check with two dot products.
    `generate`: integer entries in [−4,4], non-parallel.
12. `explain` **cp-cross** — "Why is $|\vec A\times\vec B|$ the area of the parallelogram, and when is it zero?" Points:
    area = base × height = $|\vec A|\,|\vec B|\sin\theta$; that is the cross product's length; zero exactly when $\sin\theta = 0$
    (parallel, or a zero vector); the triangle is half.
13. `scene` **summary-cross** — *What you have now.* Steps: (1) Determinants. (2) Cross product: perpendicular, right-handed,
    area. (3) Triple product: volume. Next: planes, where the cross product earns its keep.

---

## 8. `planes` — Planes (Workbook 1.6 · 15 min)

**Goals**
- Write a plane from a point and a normal, $A(x-x_0)+B(y-y_0)+C(z-z_0) = 0$, and read the normal off $Ax+By+Cz=D$.
- Find the plane through three points with $\vec N = \vec{PQ}\times\vec{PR}$.
- Intersect lines with planes, find the line where two planes meet, the angle between planes, distance point–plane.

**Misconceptions:** the normal can be read from the point; a plane through three points needs three equations solved;
parallel planes have the same equation; the line of intersection's direction is one of the normals.

**Beats**
1. `scene` **point-normal** — *A point and a direction it faces.* Stage: `space3d`: point $P = (1,1,2)$, normal
   $\vec N = \langle -1,1,1\rangle$ (purple); a variable point Q wanders on the plane with $\vec{PQ}$ always at a right angle to
   N (rightAngle mark); the plane patch fills. Steps: (1) A plane is every point Q such that the arrow from P to Q is
   perpendicular to the normal. (2) In symbols, $\vec{PQ}\cdot\vec N = 0$. (3) Expand: $-(x-1) + (y-1) + (z-2) = 0$, or
   $-x + y + z = 2$.
2. `scene` **read-normal** — *Reading a normal off an equation.* Stage: tex $x + 2y + z = 1$ with coefficients colored purple
   → $\vec N = \langle 1,2,1\rangle$; point $(1,0,0)$ by guessing; examples $-2x + y = 13$ (normal $\langle -2,1,0\rangle$, plane
   parallel to z), $z = 13$ (normal $\hat k$). Steps: (1) The coefficients of x, y, z are a normal vector. (2) For a point,
   choose any values that satisfy the equation.
3. `try` **try-normal** — "Which vector is normal to the plane $y - z = 1$?" answer `{ type: 'choice', value: 'b' }`.
   Choices: `a` $\langle 1,-1,1\rangle$ (why: "x has coefficient 0, not 1."), `b` $\langle 0,1,-1\rangle$ ✓, `c` $\langle 0,1,1\rangle$
   (why: "z's coefficient is −1."), `d` $\langle 1,1,0\rangle$.
4. `scene` **three-points** — *The plane through three points.* Stage: $P = (1,0,0)$, $Q = (0,4,0)$, $R = (2,3,2)$; edges
   $\vec{PQ} = \langle -1,4,0\rangle$, $\vec{PR} = \langle 1,3,2\rangle$; cross product $\langle 8,2,-7\rangle$ (purple) rises
   from P; plane $8x + 2y - 7z = 8$; all three points check (green ticks). Steps: (1) Two edges from P lie in the plane.
   (2) Their cross product is perpendicular to both, so it's a normal: eight, two, minus seven. (3) Plug P in to get the
   right side: eight. (4) Check Q and R.
5. `workout` **wo-three-points** **(generate)** — "Find the plane through $A(1,0,2)$, $B(3,1,0)$, $C(2,-1,1)$." answer
   `{ type: 'equation', value: 'x + z = 3', vars: ['x','y','z'] }`. Hints: (1) $\vec{AB} = \langle 2,1,-2\rangle$,
   $\vec{AC} = \langle 1,-1,-1\rangle$; (2) the cross product is $\langle -3,0,-3\rangle$; simplify it. Solution with the three
   checks. `generate`: three integer points, reject collinear and normals with gcd-reduced entries > 9.
6. `scene` **line-plane** — *Where a line pierces a plane.* Stage: plane $x + 2y + 4z = 18$, line
   $\vec r(t) = \langle 2t+2, t+2, t+1\rangle$; substitute: $8t + 10 = 18$, $t = 1$; point $(4,3,2)$ glows. Steps: (1)
   Substitute the line's coordinates into the plane's equation. (2) One equation in t: t is one. (3) Plug back in.
7. `scene` **two-planes** — *Two planes meet in a line.* Stage: $x + y + z = 1$ (blue), $x + y - z = 1$ (red), normals
   $\vec N_1$, $\vec N_2$ drawn; the line of intersection (green) has direction $\vec N_1\times\vec N_2 = \langle -2,2,0\rangle$
   through $(1,0,0)$; angle between planes from $\cos\theta = \frac{\vec N_1\cdot\vec N_2}{|\vec N_1||\vec N_2|} = \tfrac13$.
   Steps: (1) The line lies in both planes, so it is perpendicular to both normals. (2) That's a cross product: minus two,
   two, zero. (3) A shared point: $(1,0,0)$ works in both. (4) The angle between the planes is the angle between the
   normals: cosine one third.
8. `try` **try-parallel-planes** — "$2x + 2y - z = 4$ and $-4x - 4y + 2z = 3$:" answer `{ type: 'choice', value: 'parallel' }`.
   Choices: line (why: "Normals $\langle 2,2,-1\rangle$ and $\langle -4,-4,2\rangle$ are parallel: no line of intersection."),
   `parallel` ✓, same (why: "Scaling the first by −2 gives right side −8, not 3.").
9. `scene` **distance** — *Distance from a point to a plane.* Stage: point $(3,1,4)$, plane $2x - y + 2z = 1$; dashed segment
   along the normal to the plane, right-angle mark; formula $\frac{|2\cdot3 - 1 + 2\cdot4 - 1|}{\sqrt{4+1+4}} = \frac{12}{3} = 4$.
   Steps: (1) The shortest path to a plane runs along the normal. (2) Plug the point into $Ax+By+Cz-D$ and divide by the
   normal's length: four.
10. `scene` **mistake-direction** — *The trap: using a normal as the line's direction.* Stage: beat 7's planes with a red
    line along $\vec N_1$ that leaves the second plane (struck); the green cross-product line stays in both. Steps: (1)
    Here's the trap: a normal points out of the plane, so a line along it can't lie inside. (2) The line lies in both
    planes only along $\vec N_1\times\vec N_2$.
11. `blanks` **fill-planes** — "The line through $(1,0,6)$ perpendicular to $x + 3y + z = 5$ is $\vec r(t) = (1,0,6) + t$"
    [vector `['1','3','1']`, parallel allowed]; "the plane through the origin parallel to $2x - y + 3z = 14$ is" [equation
    `2x - y + 3z = 0`, vars x, y, z].
12. `explain` **cp-plane** — "Why does $\vec{PQ}\times\vec{PR}$ give a normal to the plane through P, Q, R, and when does the
    method fail?" Points: both edges lie in the plane; the cross product is perpendicular to both, hence to the plane;
    if the points are collinear the edges are parallel and the cross product is $\vec 0$: no unique plane.
13. `scene` **summary-planes** — *What you have now.* Stage: the four constructions as thumbnails. Steps: (1) Point and normal.
    (2) Three points via a cross product. (3) Lines meet planes in a point; planes meet in a line. Chapter 1 complete.
    Next: curves that move.

---

# Unit 2 · Parametric curves and surfaces

## 9. `parametric-curves` — Parametric curves (Workbook 2.1 · 15 min)

**Goals**
- Read $\vec r : \mathbb{R}\to\mathbb{R}^n$ as a moving point: its image is the curve, t is time, the parametrization has a
  direction and a speed.
- Parametrize lines, segments, graphs, circles and ellipses (with a chosen start and direction), helices.
- Parametrize the curve where two surfaces intersect (substitute, recognize, parametrize).

**Misconceptions:** a curve has one parametrization; $\langle\cos t, \sin t\rangle$ and $\langle\sin t, \cos t\rangle$ trace the
circle the same way; the parameter must be an angle; squaring when solving can be ignored (check the sign, e.g. a cone
half).

**Beats**
1. `scene` **moving-point** — *A curve is a point in motion.* Stage: 2D plane; `p.mover` on $\vec r(t) = \langle \cos t, \sin t\rangle$
   with trail and t readout from 0 to $2\pi$; then the same circle traced by $\langle \cos 2t, \sin 2t\rangle$ (twice as fast) and
   $\langle \sin t, \cos t\rangle$ (clockwise, starting at the top). Steps: (1) Think of $\vec r(t)$ as where a particle is at time
   t; the curve is the trail. (2) The same circle can be traced faster… (3) or the other way around. A parametrization is
   the curve plus a schedule.
2. `scene` **lines-graphs** — *Lines, segments, graphs.* Stage: segment from $P = (1,2)$ to $Q = (4,0)$ as
   $(1-t)P + tQ$, $0\le t\le1$; graph $y = x^2$ as $\langle t, t^2\rangle$. Steps: (1) A line is $P + t\vec v$; restrict t to
   $[0,1]$ and you get the segment from P to Q. (2) Any graph $y = f(x)$ is $\langle t, f(t)\rangle$: let x be the parameter.
3. `scene` **ellipse-direction** — *Ellipses with a start and a direction.* Stage: $\frac{(x-2)^2}{9} + \frac{(y+1)^2}{4} = 1$;
   build $\langle 2 + 3\cos t, -1 + 2\sin t\rangle$ (counterclockwise from $(5,-1)$); then flip the sign of the sine:
   $\langle 2 + 3\cos t, -1 - 2\sin t\rangle$ runs clockwise; velocity arrow at t = 0 points down. Steps: (1) Scale the unit
   circle by the semi-axes three and two, then shift the center to two, minus one. (2) At t zero we're at the rightmost
   point, five, minus one. (3) A minus sign on the sine flips the direction: now it runs clockwise. Check with the
   velocity at t zero: it points down.
4. `try` **try-direction** — "Does $\vec r(t) = \langle 1 + 2\cos t, -3 + 2\sin t\rangle$ trace its circle clockwise?" answer
   `{ type: 'choice', value: 'no' }`. Choices: `yes` (why: "At t = 0 it's at the rightmost point moving up (velocity
   $\langle 0, 2\rangle$): counterclockwise."), `no` ✓. Solution as above.
5. `scene` **helix** — *A helix.* Stage: `space3d`: `sp.curve(⟨cos t, sin t, t/2⟩, t ∈ [0, 4π])` traced with a mover; the
   shadow on the floor traces the circle. Steps: (1) Circle in the floor plus steady climb: a helix. (2) The x, y part goes
   around; z rises in proportion to t.
6. `scene` **intersection-1** — *Where a cylinder meets a plane.* Stage: cylinder $x^2 + y^2 = 4$ (blue), plane
   $z = 3 - x$ (red), intersection (green) traced: $\langle 2\cos t, 2\sin t, 3 - 2\cos t\rangle$. Steps: (1) The cylinder
   says x and y move on a circle of radius two: $x = 2\cos t$, $y = 2\sin t$. (2) The plane says what z must be:
   $3 - x$. (3) Put them together: an ellipse tilted in space.
7. `scene` **intersection-2** — *Substitute, recognize, parametrize.* Stage: paraboloid $z = x^2 + y^2$, plane $z = 2y$;
   scratch: $x^2 + y^2 = 2y$, $x^2 + (y-1)^2 = 1$; its shadow circle on the floor; lift: $\langle \cos t, 1 + \sin t, 2 + 2\sin t\rangle$.
   Steps: (1) Set the two z's equal: $x^2 + y^2 = 2y$. (2) Complete the square: a circle of radius one centered at zero,
   one. That's the curve's shadow. (3) Parametrize the shadow, then get z from either surface.
8. `try` **try-intersection** (multi, exam-style) — "The surfaces $x^2 + z^2 = 3(y+4)^2$ and $z = 2y + 6$ meet in a curve
   C. Select the TWO true statements." answer `{ type: 'multi', value: ['circle', 'param'] }`. Choices: `circle` "C's shadow in
   the xy-plane is a circle" ✓; `parabola` "C is a parabola" (why: "Substituting gives $x^2 + y^2 = 12$: bounded, closed."),
   `param` $\langle 2\sqrt3\cos t, 2\sqrt3\sin t, 4\sqrt3\sin t + 6\rangle$ ✓; `wrong-z` $\langle 2\sqrt3\cos t, 2\sqrt3\sin t, 4\sqrt3\sin t\rangle$
   (why: "z = 2y + 6: the +6 is missing."); `wrong-r` $\langle 12\cos t, 12\sin t, 24\sin t + 6\rangle$ (why: "The radius is
   $\sqrt{12}$, not 12."). Solution: $x^2 + 4y^2 + 24y + 36 = 3y^2 + 24y + 48 \Rightarrow x^2 + y^2 = 12$.
9. `scene` **cone-plane** — *When the shadow isn't a circle.* Stage: upper cone $z = \sqrt{x^2+y^2}$ and plane $z = 1 + y$;
   square: $1 + 2y + y^2 = x^2 + y^2$, $y = \frac{x^2 - 1}{2}$; parametrize with $x = t$:
   $\langle t, \tfrac{t^2-1}{2}, \tfrac{t^2+1}{2}\rangle$; note $z > 0$ so squaring added nothing. Steps: (1) Squaring both sides
   gives $y = \frac{x^2-1}{2}$: a parabola for the shadow. (2) Let x be t. (3) z came out positive, so squaring didn't sneak
   in points from the lower cone.
10. `scene` **mistake-swap** — *The trap: the wrong pairing.* Stage: $\langle \cos t, \sin(2t)\rangle$ vs $\langle\cos t, \sin t\rangle$
    and the exam choice $\Phi$-style "$\langle\cos u, \sin v\rangle$" for a circle (a square region fills instead). Steps: (1)
    Here's the trap: the cosine and the sine must share the same angle. (2) With different angles you don't stay on the
    circle at all.
11. `workout` **wo-ellipse** **(generate)** — "Parametrize $4(x+1)^2 + 25(y-3)^2 = 100$ traced once clockwise, starting at its
    rightmost point. Give $\vec r(t)$ and the interval." answer `{ type: 'vector', value: ['-1 + 5cos(t)', '3 - 2sin(t)'],
    vars: ['t'] }` with $0 \le t \le 2\pi$ in the solution. Hints: (1) divide by 100: semi-axes 5 and 2; (2) a minus on the
    sine gives clockwise. `generate`: integer center in [−4,4]², semi-axes a ≠ b from 1..6, direction random (answer
    sign follows).
12. `blanks` **fill-intersect** — "The curve where $x^2 + y^2 = 9$ meets $z = x + y$:" vector blank
    `['3cos(t)', '3sin(t)', '3cos(t) + 3sin(t)']` (`vars: ['t']`).
13. `explain` **cp-param** — "What is the difference between a curve and a parametrization of it?" Points: the curve is a
    set of points (an image); a parametrization is a function of t whose image is that set; many parametrizations give
    the same curve (speed, start, direction differ); direction and starting point matter for later integrals.
14. `scene` **summary-curves** — *What you have now.* Steps: (1) Lines, graphs, circles and ellipses with direction. (2)
    Intersections: substitute, recognize the shadow, lift. Next: calculus on curves.

---

## 10. `curve-calculus` — Velocity, arc length, and line integrals of functions (Workbook 2.2 · 18 min)

**Goals**
- Differentiate $\vec r(t)$ componentwise: velocity $\vec r\,'(t)$, speed $|\vec r\,'(t)|$, acceleration; find tangent lines
  and when a particle is at rest.
- Recover $\vec v(t)$ and $\vec r(t)$ from $\vec a(t)$ with initial conditions.
- Arc length $L = \int_a^b |\vec r\,'(t)|\,dt$; scalar line integral $\int_C f\,ds = \int_a^b f(\vec r(t))\,|\vec r\,'(t)|\,dt$
  (mass of a wire, area of a curtain); it doesn't depend on direction or parametrization.

**Misconceptions:** "at rest" when one velocity component is zero; acceleration and initial velocity alone determine
position; forgetting $|\vec r\,'(t)|$ in $\int_C f\,ds$; $\int_C f\,ds$ changes sign with direction.

**Beats**
1. `scene` **velocity** — *Velocity is the derivative.* Stage: `space3d` curve $\vec r(t) = \langle t^3, t^2, 2t\rangle$ with
   mover; secant from $\vec r(1)$ to $\vec r(1+h)$ shrinking as h → 0 into the tangent arrow $\vec r\,'(1) = \langle 3,2,2\rangle$.
   Steps: (1) Differentiate each component: $\vec r\,'(t) = \langle 3t^2, 2t, 2\rangle$. (2) It's the limit of secant arrows,
   so it points along the curve: the velocity. (3) Its length is the speed.
2. `scene` **tangent-line** — *Tangent lines.* Stage: same curve, tangent line $L(s) = (1,1,2) + s\langle 3,2,2\rangle$ drawn
   through $\vec r(1)$. Steps: (1) Point: $\vec r(1) = (1,1,2)$. (2) Direction: the velocity there. (3) The tangent line is
   point plus s times direction.
3. `try` **try-tangent-hit** — "Let $\vec r(t) = \langle t^2, 2/t, \sqrt{t+8}\rangle$ and L its tangent line at $t = 1$. Where
   does L meet the plane $z = 4$?" answer `{ type: 'point', value: ['13','-10','4'] }` (exam-style; offer as a typed point).
   Hint: $\vec r(1) = (1,2,3)$, $\vec r\,'(1) = \langle 2, -2, \tfrac16\rangle$. Solution: $L(s) = (1+2s, 2-2s, 3+\tfrac s6)$,
   $z = 4 \Rightarrow s = 6$.
4. `scene` **leave-curve** — *Flying off on the tangent.* Stage: particle on $\vec r(t) = \langle 2t, t^2, \ln t\rangle$ until
   $t = 1$, then continues straight along $\vec r(1) + (t-1)\vec r\,'(1)$; at $t = 3$ it's at $(2,1,0) + 2\langle 2,2,1\rangle = (6,5,2)$.
   Steps: (1) Leaving the curve at t one, it keeps the velocity it had: two, two, one. (2) Two seconds later it has moved
   twice that velocity: six, five, two. (3) The common slip is using t equals three in the line instead of the elapsed
   time two.
5. `scene` **at-rest** — *At rest means all of it stops.* Stage: $\vec r(t) = \langle t^3 - 3t, t^2 - 2t, (t-1)^2\rangle$;
   $\vec r\,'(t) = \langle 3t^2 - 3, 2t - 2, 2t - 2\rangle$; components' zero sets on a number line: $\{\pm1\}$, $\{1\}$,
   $\{1\}$; only $t = 1$ is in all three. Steps: (1) At rest means the velocity vector is zero: every component at once.
   (2) The first component vanishes at plus and minus one, the others only at one. (3) So the particle stops only at t
   equals one.
6. `scene` **from-acceleration** — *Undoing the derivative.* Stage: scratch: $\vec a(t) = \langle 12t, 2\rangle$,
   $\vec v(t) = \langle 6t^2 + C_1, 2t + C_2\rangle$, $\vec v(0) = \langle 0,1\rangle$ ⇒ $\vec v = \langle 6t^2, 2t+1\rangle$;
   $\vec r(t) = \langle 2t^3 + C_3, t^2 + t + C_4\rangle$, $\vec r(0) = \langle 1,0\rangle$ ⇒ $\vec r = \langle 2t^3 + 1, t^2 + t\rangle$;
   the path draws to $\vec r(1) = (3,2)$. Steps: (1) Integrate each component, one constant each. (2) The initial velocity
   pins down the first constants. (3) Integrate again; the initial position pins down the rest. Without $\vec r(0)$ you
   couldn't finish.
7. `blanks` **fill-accel** — "$\vec a(t) = \langle 6t, 2, 0\rangle$, $\vec v(0) = \langle 1,-1,2\rangle$, $\vec r(0) = \langle 0,3,-1\rangle$:
   $\vec v(t) = $" [vector `['3t^2+1','2t-1','2']`, vars t] "$\vec r(2) = $" [point `['10','5','3']`]. Solution:
   $\vec r = \langle t^3 + t, t^2 - t + 3, 2t - 1\rangle$.
8. `scene` **arc-length** — *Length is the integral of speed.* Stage: helix $\langle \cos t, \sin t, 2t\rangle$; tiny chord
   pieces of length $|\vec r\,'(t)|\Delta t$ tile it; speed $\sqrt{\sin^2 t + \cos^2 t + 4} = \sqrt5$ constant; $L =
   \int_0^{2\pi}\sqrt5\,dt = 2\pi\sqrt5$. Steps: (1) Over a tiny time the particle moves speed times time. (2) Add them up:
   arc length is the integral of speed. (3) The helix has constant speed root five, so one turn has length two pi root five.
9. `scene` **arc-length-2** — *A speed that's a perfect square.* Stage: $\vec r(t) = \langle t^2, 2t, \ln t\rangle$, $1 \le t\le e$;
   $|\vec r\,'|^2 = 4t^2 + 4 + \frac{1}{t^2} = (2t + \frac1t)^2$; $L = [t^2 + \ln t]_1^e = e^2$. Steps: (1) Speed squared is
   four t squared plus four plus one over t squared. (2) That's a perfect square: two t plus one over t. (3) The length is
   e squared. Textbook arc lengths are rigged this way; look for the square.
10. `try` **try-speed** — "What is the speed of $\vec r(t) = \langle 3\cos t, 3\sin t, 4t\rangle$?" answer
    `{ type: 'number', value: '5' }`. Hint: $9\sin^2 t + 9\cos^2 t + 16$.
11. `scene` **ds-integral** — *Integrating a function along a curve.* Stage: quarter circle radius 2 in the floor from $(2,0)$
    to $(0,2)$; a curtain of height $f(x,y) = x$ rises over it (`sp.solid`-like ribbon); defCard: $\int_C f\,ds =
    \int_a^b f(\vec r(t))|\vec r\,'(t)|\,dt$; scratch: $\vec r = \langle 2\cos t, 2\sin t\rangle$, $ds = 2\,dt$,
    $\int_0^{\pi/2} 2\cos t\cdot 2\,dt = 4$. Steps: (1) Weight each little piece of the curve by f: think mass of a wire
    with density f, or the area of a curtain of height f. (2) Each piece has length $ds = |\vec r\,'(t)|\,dt$. (3) Here the
    speed is two, and the answer is four.
12. `scene` **ds-helix** — *Along a helix.* Stage: helix $\langle\cos t, \sin t, t\rangle$, $0\le t\le 2\pi$, density $f = z$;
    $|\vec r\,'| = \sqrt2$; $\int_0^{2\pi} t\sqrt2\,dt = 2\sqrt2\pi^2$. Steps: (1) Plug the curve into f: z becomes t. (2)
    Speed root two. (3) The mass is two root two pi squared.
13. `scene` **mistake-ds** — *The traps: the missing speed and the direction.* Stage: beat 11 redone without $|\vec r\,'|$:
    $\int_0^{\pi/2} 2\cos t\,dt = 2$ (yellow, half the truth); then the curve traversed backwards gives the same 4
    (green), contrasted with a signed integral. Steps: (1) Drop the speed and you get two, off by exactly the speed factor.
    (2) Walking the curve the other way changes nothing: lengths are positive. That's different from the work integrals
    in chapter five.
14. `workout` **wo-ds** **(generate)** — "Evaluate $\int_C (xy^2 + 3)\,ds$ where C is the unit circle." answer
    `{ type: 'number', value: '6pi' }`. Hints: (1) $ds = dt$ for the unit circle; (2) $\int_0^{2\pi}\cos t\sin^2 t\,dt = 0$ by
    $u = \sin t$. `generate`: f = (a x y² + b) or (a x² y + b) on circle radius R ∈ {1,2,3}; answer $2\pi R b$ (odd part
    integrates to 0); check with `calc.scalarLineIntegral`.
15. `explain` **cp-ds** — "Why does $\int_C f\,ds$ include $|\vec r\,'(t)|$, and why doesn't the direction of travel matter?"
    Points: ds is the length of a small piece of curve; $ds = |\vec r\,'(t)|\,dt$ converts time to length; a different
    speed changes dt and $|\vec r\,'|$ in compensating ways; lengths are positive in either direction.
16. `scene` **summary-curve-calc** — *What you have now.* Steps: (1) Velocity, speed, tangent lines, rest. (2) From
    acceleration back to position. (3) Arc length and $\int_C f\,ds$. Next: new coordinates for round things.

---

## 11. `polar-cylindrical` — Polar and cylindrical coordinates (Workbook 2.3 · 15 min)

**Goals**
- Convert points between Cartesian and polar ($x = r\cos\theta$, $y = r\sin\theta$, $r^2 = x^2+y^2$, $\tan\theta = y/x$),
  choosing θ in the right quadrant.
- Convert curves both ways ($r = 2\cos\theta$ is a circle); graph simple polar curves.
- Cylindrical coordinates $(r,\theta,z)$: convert points, surfaces ($r = 3$, $\theta = \pi/3$, $z = r^2$, $r^2 + z^2 = 25$) and
  functions.

**Misconceptions:** $\theta = \arctan(y/x)$ always (wrong quadrant); $r^2 + z^2 = 9$ is a cylinder (sphere); $\theta = c$ is a
whole plane (half-plane when $r \ge 0$); polar curves through the origin need negative r.

**Beats**
1. `scene` **polar-point** — *Distance and direction.* Stage: plane with `p.polarGrid`; `p.polarPoint([2, π/3])`: ray rotates
   from the x-axis to $\pi/3$, then extends 2; Cartesian $(1, \sqrt3)$ read off. Steps: (1) Polar coordinates say how far
   and which way: r and theta. (2) $x = r\cos\theta$, $y = r\sin\theta$: two times cos of pi over three is one, the other is
   root three.
2. `scene` **quadrant-trap** — *Back to polar, and the quadrant trap.* Stage: point $(-1,-1)$; $r = \sqrt2$; calculator
   $\arctan(1) = \pi/4$ points into quadrant I (yellow ray, struck); correct $5\pi/4$. Steps: (1) $r = \sqrt{x^2+y^2}$:
   root two. (2) Here's the trap: arctan of y over x gives pi over four, but our point is in the third quadrant. (3) Add pi:
   five pi over four. Always look at the picture.
3. `try` **try-polar** — "Polar coordinates of $(-\sqrt3, 1)$ with $r > 0$, $0 \le \theta < 2\pi$?" answer
   `{ type: 'vector', value: ['2', '5pi/6'] }`. Hint: quadrant II.
4. `scene` **polar-curves** — *Curves in polar.* Stage: `p.polarCurve(θ => 2cos θ)` sweeps with a ray; it closes into a circle;
   convert: multiply by r: $r^2 = 2r\cos\theta$, $x^2 + y^2 = 2x$, $(x-1)^2 + y^2 = 1$. Then $r = 4\sin\theta$ → circle
   center $(0,2)$ radius 2. Steps: (1) Sweep the angle and plot the distance: a circle through the origin. (2) To prove it,
   multiply by r and substitute. (3) The sine version sits above the origin.
5. `blanks` **fill-polar-convert** — "$x^2 + y^2 = 6y$ in polar is $r = $" [expr `6sin(theta)`, vars theta]; "$r = 3\sec\theta$ in
   Cartesian is $x = $" [typed 3].
6. `scene` **cylindrical** — *Cylindrical: polar plus height.* Stage: `space3d` with `sp.cylCoords([2, π/6, 3])`: r and θ on the
   floor, then up 3; point $(\sqrt3, 1, 3)$. Steps: (1) Use polar for x and y, keep z. (2) The point two, pi over six, three
   is root three, one, three.
7. `scene` **cyl-surfaces** — *Simple equations, round surfaces.* Stage: coordinate surfaces in turn: $r = 3$ (cylinder),
   $\theta = \pi/3$ (half-plane, with $r \ge 0$; the full plane $y = \sqrt3 x$ ghosted for signed r), $z = r^2$ (paraboloid),
   $z = r$ (cone), $r^2 + z^2 = 25$ (sphere). Steps: (1) r equals three: every point three from the z-axis, a cylinder.
   (2) theta fixed: a half-plane hinged on the z-axis. (3) $r^2 + z^2 = 25$ is $x^2 + y^2 + z^2 = 25$: a sphere, not a
   cylinder.
8. `try` **try-cyl-surface** (multi) — "Select ALL true." answer `{ type: 'multi', value: ['a', 'c'] }`. Choices: `a` "$z = r$ is a
   cone" ✓; `b` "$r^2 + z^2 = 9$ is a cylinder" (why: "It's $x^2+y^2+z^2 = 9$, a sphere."); `c` "in cylindrical coordinates
   $xy^2z = r^3\cos\theta\sin^2\theta\, z$" ✓; `d` "$\theta = \pi/4$ with $r\ge0$ is the whole plane $y = x$" (why: "Only the half
   with $x \ge 0$.").
9. `scene` **mistake-negative-r** — *The trap: forgetting what $r \ge 0$ means.* Stage: $\theta = \pi/3$ with $r \ge 0$ (half
   plane) vs signed r (full plane), side by side. Steps: (1) Here's the trap: with $r \ge 0$ a fixed angle gives only half a
   plane. (2) If an exam allows negative r, the other half joins in. Read the convention.
10. `workout` **wo-cyl** — "Convert to cylindrical and identify: $x^2 + y^2 = 4z$; then convert the point
    $(r,\theta,z) = (4, 3\pi/4, -1)$ to Cartesian." answer `{ type: 'point', value: ['-2sqrt(2)', '2sqrt(2)', '-1'] }`
    (solution also gives $r^2 = 4z$, a paraboloid). Hints: (1) $x^2 + y^2 = r^2$; (2) $\cos\frac{3\pi}{4} = -\frac{\sqrt2}{2}$.
11. `explain` **cp-cyl** — "Why is $r = 3$ a cylinder in cylindrical coordinates but a circle in polar coordinates?" Points:
    in the plane r = 3 fixes distance from the origin: a circle; in space z is free; the circle is swept up and down the
    z-axis; same as the "missing variable" rule.
12. `scene` **summary-polar** — *What you have now.* Steps: (1) Polar points with the right quadrant. (2) Polar curves both
    ways. (3) Cylindrical surfaces. Next: spherical coordinates.

---

## 12. `spherical-coords` — Spherical coordinates (Workbook 2.3 · 16 min)

**Goals**
- Know $(\rho, \theta, \varphi)$: distance to the origin, the polar angle in the floor, the angle down from the positive
  z-axis; $x = \rho\sin\varphi\cos\theta$, $y = \rho\sin\varphi\sin\theta$, $z = \rho\cos\varphi$, $\rho^2 = x^2+y^2+z^2$,
  $r = \rho\sin\varphi$.
- Convert points and equations both ways; recognize $\rho = c$, $\varphi = c$ (cones), $\theta = c$, $\rho = 2\cos\varphi$,
  $\rho\cos\varphi = c$.

**Misconceptions:** φ measured from the floor (it's from the north pole); φ and θ interchangeable; $\varphi$ ranges to $2\pi$;
dividing by ρ loses nothing (the origin); a cone $z = k\sqrt{x^2+y^2}$ has $\tan\varphi = k$ (it's $1/k$).

**Beats**
1. `scene` **sph-def** — *Distance and two angles.* Stage: `space3d`; `sp.sphCoords([4, π/3, π/6])` built in order: ρ segment
   from the origin, φ arc down from +z, the shadow on the floor and θ arc; dropping: $r = \rho\sin\varphi$ (horizontal leg),
   $z = \rho\cos\varphi$ (vertical leg) in a right triangle (green). Steps: (1) Rho is the distance to the origin. (2) Phi is
   the angle down from the north pole, between zero and pi. (3) Theta is the same polar angle as before. (4) The right
   triangle gives $z = \rho\cos\varphi$ and the shadow length $r = \rho\sin\varphi$; then polar finishes x and y.
2. `scene` **sph-point** — *A point to Cartesian.* Stage: scratch: $(4, \pi/3, \pi/6)$: $x = 4\cdot\tfrac12\cdot\tfrac12 = 1$,
   $y = 4\cdot\tfrac{\sqrt3}{2}\cdot\tfrac12 = \sqrt3$, $z = 4\cdot\tfrac{\sqrt3}{2} = 2\sqrt3$; the point lights. Steps: (1) Plug
   into the three formulas. (2) One, root three, two root three. Check: $1 + 3 + 12 = 16 = \rho^2$.
3. `try` **try-sph-point** — "Spherical coordinates of $(0, 2, 2)$?" answer `{ type: 'vector', value: ['2sqrt(2)', 'pi/2',
   'pi/4'] }` (order ρ, θ, φ; prompt says so). Hint: $\rho = \sqrt8$; the point is in the yz-plane, halfway between the
   y- and z-axes.
4. `scene` **sph-surfaces** — *The surfaces spherical makes easy.* Stage: $\rho = 2$ (sphere), $\varphi = \pi/4$ (upper cone),
   $\varphi = \pi/2$ (the floor), $\varphi = 3\pi/4$ (lower cone), $\theta = \pi/3$ (half-plane). Steps: (1) Rho constant: a
   sphere. (2) Phi constant: a cone around the z-axis; pi over four is the cone $z = \sqrt{x^2+y^2}$; pi over two is the
   floor; past that the cone opens downward. (3) Theta constant: a half-plane.
5. `scene` **sph-convert-eq** — *Converting equations.* Stage: scratch: $x^2+y^2+z^2 = 2z$ → $\rho^2 = 2\rho\cos\varphi$ →
   $\rho = 2\cos\varphi$ (the sphere of radius 1 centered $(0,0,1)$ draws); then $x^2 + y^2 + z^2 = 4x$ → $\rho = 4\sin\varphi\cos\theta$.
   Steps: (1) Replace $x^2+y^2+z^2$ by $\rho^2$, z by $\rho\cos\varphi$. (2) Divide by rho: you lose only the origin, which
   $\rho = 2\cos\varphi$ still contains at $\varphi = \pi/2$. (3) Same idea with x: four sine phi cosine theta.
6. `scene` **sph-cone** — *Cones: which tangent?* Stage: the yz-plane slice of $x^2 + y^2 = 3z^2$: the line $z = y/\sqrt3$ with
   the angle φ marked from the z-axis; $\tan\varphi = \frac{r}{z} = \sqrt3$, $\varphi = \pi/3$ (and $2\pi/3$ below). Steps: (1)
   Substitute: $\rho^2\sin^2\varphi = 3\rho^2\cos^2\varphi$, so $\tan^2\varphi = 3$. (2) Phi is pi over three for the upper
   half, two pi over three for the lower. (3) Picture check: tan phi is horizontal over vertical, r over z.
7. `try` **try-sph-eq** — "Which is $x^2 + y^2 + z^2 - 3y = 0$ in spherical coordinates?" answer
   `{ type: 'choice', value: 'b' }`. Choices: `a` $\rho = 3\sin\theta$ (why: "y is $\rho\sin\varphi\sin\theta$; the $\sin\varphi$ is
   missing."), `b` $\rho = 3\sin\varphi\sin\theta$ ✓, `c` $\rho = 3\sin\varphi\cos\theta$ (why: "That's x, not y."), `d` $\varphi = \pi/4$.
8. `blanks` **fill-sph** — "$z = 2$ is $\rho = $" [expr `2/cos(phi)`, vars phi]; "$z(x^2+y^2)$ is" [expr
   `rho^3 cos(phi) sin(phi)^2`, vars rho, phi]; "$z = \sqrt{3(x^2+y^2)}$ is $\varphi = $" [number `pi/6`].
   Solution: $\rho\cos\varphi = 2$; $z\cdot r^2$; $\tan\varphi = 1/\sqrt3$.
9. `scene` **mistake-phi** — *The trap: phi from the floor.* Stage: two constructions of the same point: φ measured from the
   floor (yellow, wrong) vs from the z-axis; formulas swap sin and cos. Steps: (1) Here's the trap: measuring phi up from
   the floor. (2) Our phi starts at the north pole; if you measure from the floor, sine and cosine trade places and every
   answer is wrong.
10. `workout` **wo-sph** **(generate)** — "Convert $\rho = 6\cos\varphi$ to Cartesian and describe it." answer
    `{ type: 'equation', value: 'x^2 + y^2 + (z-3)^2 = 9', vars: ['x','y','z'] }`. Hints: (1) multiply by ρ; (2) complete the
    square in z. Solution: sphere center $(0,0,3)$ radius 3. `generate`: $\rho = 2a\cos\varphi$ or $2a\sin\varphi\cos\theta$ or
    $2a\sin\varphi\sin\theta$ with a ∈ 1..5.
11. `explain` **cp-sph** — "Why is $\varphi = c$ a cone, and how do you find c for $z = k\sqrt{x^2+y^2}$?" Points: fixed angle from
    the z-axis, every ρ and θ: a surface of revolution of a ray, a cone; in a vertical slice the cone is the line $z = k r$;
    $\tan\varphi = r/z = 1/k$.
12. `scene` **summary-sph** — *What you have now.* Stage: coordinate-surface trio (sphere, cone, half-plane). Steps: (1)
    Formulas from one right triangle. (2) Points and equations both ways. (3) Next: surfaces as maps from a flat domain.

---

## 13. `parametric-surfaces` — Parametric surfaces (Workbook 2.4 · 17 min)

**Goals**
- Read $\Phi: D\subseteq\mathbb{R}^2\to\mathbb{R}^3$ as bending a flat parameter domain into space; grid curves u = c, v = c.
- Parametrize planes ($P + s\vec a + t\vec b$), graphs, cylinders, spheres and ellipsoids, cones, surfaces of revolution.
- Eliminate parameters to find a Cartesian equation and decide whether Φ covers the whole surface.
- Tangent vectors $\Phi_u, \Phi_v$, normal $\vec N = \Phi_u\times\Phi_v$, tangent plane at a point.

**Misconceptions:** $\langle\cos u, \sin v, 1\rangle$ parametrizes a circle/cylinder; a parametrization automatically covers
the whole surface ($\langle u^2, uv, v^2\rangle$ misses half); the normal is $\Phi_u + \Phi_v$; the order of the cross
product doesn't matter.

**Beats**
1. `scene` **bend-domain** — *Bending a flat sheet.* Stage: left: 2D uv-rectangle with a grid (u lines orange, v lines teal);
   right: `space3d`; the grid maps to the cylinder $\Phi(u,v) = \langle 3\cos u, 3\sin u, v\rangle$, $0\le u\le 2\pi$,
   $0 \le v\le 4$ as the rectangle rolls up (`grow({ along: 'u' })`). Steps: (1) A parametric surface takes a flat region of
   the uv-plane and places it in space. (2) Lines of constant u become vertical lines; constant v, circles. (3) Rolled up,
   the rectangle becomes a cylinder of radius three.
2. `scene` **gallery-param** — *A gallery.* Stage: four quick builds: plane $\Phi = (1,2,3) + s\langle 1,0,1\rangle + t\langle 0,1,2\rangle$;
   graph $\langle u, v, u^2 + v^2\rangle$; sphere $\langle 2\sin\varphi\cos\theta, 2\sin\varphi\sin\theta, 2\cos\varphi\rangle$;
   cone $\langle v\cos u, v\sin u, v\rangle$. Steps: (1) A plane: a point plus two directions. (2) A graph: let x and y be
   the parameters. (3) A sphere: spherical coordinates with ρ fixed. (4) A cone: circles whose radius grows with height.
3. `try` **try-match-param** (multi, exam-style) — "Select the TWO options where Φ parametrizes the surface." answer
   `{ type: 'multi', value: ['b', 'd'] }`. Choices: `a` $\langle u\cos v, u\sin v, u^2\rangle$, $x^2+y^2 = z^2$ (why: "This gives
   $x^2 + y^2 = u^2 = z$: a paraboloid."); `b` $\langle u, v^3 - 1, v\rangle$, $y = z^3 - 1$ ✓; `c` $\langle\cos u, \sin v, 1\rangle$,
   $x^2+y^2 = 1$ (why: "Different angles: $\cos^2u + \sin^2v \ne 1$ in general, and z is stuck at 1."); `d`
   $\langle 3\cos u, 3\sin u, v\rangle$, $x^2 + y^2 = 9$ ✓; `e` $\langle v^2 - 1, u, v\rangle$, $z = x^2 - 1$ (why: "This gives
   $x = z^2 - 1$.").
4. `scene` **ellipsoid-param** — *Ellipsoids: stretch a sphere.* Stage: unit sphere parametrization morphs to
   $\langle 2\sin\varphi\cos\theta, 3\sin\varphi\sin\theta, \cos\varphi\rangle$; check $\frac{x^2}{4} + \frac{y^2}{9} + z^2 =
   \sin^2\varphi + \cos^2\varphi = 1$. Steps: (1) Scale each coordinate of the sphere by the semi-axis. (2) Substituting
   checks it lies on $\frac{x^2}{4}+\frac{y^2}{9}+z^2=1$; the ranges $0\le\theta<2\pi$, $0\le\varphi\le\pi$ cover all of it.
5. `scene` **eliminate** — *From Φ back to an equation.* Stage: $\Phi = \langle u + v, u - v, uv\rangle$: scratch $x + y = 2u$,
   $x - y = 2v$, $z = uv = \frac{x^2 - y^2}{4}$; a saddle draws. Then $\Phi = \langle u^2, uv, v^2\rangle$: $y^2 = xz$ but
   $x, z \ge 0$; the slice $v = 0$ is only the nonnegative x-axis. Steps: (1) Solve for the parameters in terms of x and y,
   then substitute into z. (2) A hyperbolic paraboloid. (3) Second example: the equation is $y^2 = xz$, but squares are
   never negative, so Φ only reaches the part with x and z nonnegative.
6. `blanks` **fill-eliminate** — "$\Phi = \langle u, v^2 - u^2, v\rangle$ lies on $y = $" [expr `z^2 - x^2`, vars x, z]; "it covers"
   chips [`\text{the whole surface}` ✓, `\text{only } y \ge 0`, `\text{only } x\ge0`]. Solution: every (x, z) is hit with
   u = x, v = z.
7. `scene` **grid-curves** — *Grid curves and tangent vectors.* Stage: graph surface $\langle u, v, u^2+v^2\rangle$; the u-curve
   (v fixed, orange) and v-curve (u fixed, teal) through $(1,1,2)$ light; their tangent vectors $\Phi_u = \langle 1,0,2\rangle$,
   $\Phi_v = \langle 0,1,2\rangle$ grow. Steps: (1) Freeze v and vary u: a curve on the surface; its velocity is $\Phi_u$. (2)
   Freeze u: another curve, velocity $\Phi_v$. (3) Both are tangent to the surface.
8. `scene` **normal** — *The normal: cross the two.* Stage: $\vec N = \Phi_u\times\Phi_v = \langle -2,-2,1\rangle$ (purple) rises;
   tangent plane (green) $-2(x-1) - 2(y-1) + (z - 2) = 0$, i.e. $z = 2x + 2y - 2$; orbit. Steps: (1) Two tangent vectors span
   the tangent plane, so their cross product is normal to the surface. (2) Minus two, minus two, one. (3) Point plus normal
   gives the tangent plane: $z = 2x + 2y - 2$.
9. `scene` **cone-normal** — *A normal on a cone.* Stage: cone $\Phi = \langle v\cos u, v\sin u, v\rangle$ at $(0,2,2)$ ($u = \pi/2$,
   $v = 2$): $\Phi_u = \langle -2,0,0\rangle$, $\Phi_v = \langle 0,1,1\rangle$, $\vec N = \langle 0,2,-2\rangle$; tangent plane $y = z$ touches
   along a whole line. Steps: (1) Find u and v for the point first. (2) Cross the tangent vectors: zero, two, minus two.
   (3) The tangent plane $y = z$ touches the cone along an entire line through the vertex.
10. `try` **try-normal-order** — "For the cylinder $\Phi = \langle 3\cos u, 3\sin u, v\rangle$, $\Phi_u\times\Phi_v$ points:" answer
    `{ type: 'choice', value: 'out' }`. Choices: `out` ✓ (why: "$\langle 3\cos u, 3\sin u, 0\rangle$ points away from the
    axis."), `in` (why: "That's $\Phi_v\times\Phi_u$: reversing the order flips it."), `up`.
11. `scene` **mistake-coverage** — *The trap: checking only the equation.* Stage: $\langle u^2, uv, v^2\rangle$'s image (half cone
    surface) vs the full $y^2 = xz$ (ghost); `s.stamp('half missing')`. Steps: (1) Here's the trap: substituting proves Φ lies
    on the surface, not that it covers all of it. (2) Ask whether every point of the surface is hit.
12. `workout` **wo-surface-plane** — "Parametrize the cone $x^2 + y^2 = 4z^2$, then find the tangent plane at $(0, 4, 2)$."
    answer `{ type: 'equation', value: 'y - 2z = 0', vars: ['x','y','z'] }`. Work: $\Phi = \langle 2v\cos u, 2v\sin u, v\rangle$,
    point at $u = \pi/2$, $v = 2$; $\Phi_u = \langle -4,0,0\rangle$, $\Phi_v = \langle 0,2,1\rangle$, $\vec N = \langle 0, 4, -8\rangle \parallel \langle 0,1,-2\rangle$;
    plane $(y - 4) - 2(z - 2) = 0$. Hints: (1) the cross-section at height v has radius 2v; (2) find u, v at the point.
13. `explain` **cp-normal** — "Why is $\Phi_u\times\Phi_v$ normal to the surface?" Points: $\Phi_u$ and $\Phi_v$ are velocities
    of grid curves on the surface, so both are tangent; the cross product is perpendicular to both; so it is perpendicular to
    the tangent plane; swapping the order flips its direction.
14. `scene` **summary-surfaces** — *What you have now.* Steps: (1) Φ bends a flat domain. (2) Eliminate parameters and check
    coverage. (3) $\vec N = \Phi_u\times\Phi_v$. Chapter 2 complete; next: derivatives of functions of several variables.

---

# Unit 3 · Differential calculus

## 14. `partials` — Limits, continuity, and partial derivatives (Workbook 3.1 · 16 min)

**Goals**
- Evaluate limits of continuous functions by substitution; show a limit does not exist with two paths; know paths can't
  prove a limit exists (polar can).
- Define $f_x(a,b) = \lim_{h\to0}\frac{f(a+h,b) - f(a,b)}{h}$; read it as the slope of the slice $y = b$.
- Compute partials (hold the other variables constant), second partials, and use Clairaut ($f_{xy} = f_{yx}$ for $C^2$).
- Read the signs of $f_x$, $f_y$ off a contour map.

**Misconceptions:** two paths agreeing proves the limit; $f_x$ is "the" slope of the surface; $\partial$ is just a fancy d;
in $\frac{\partial}{\partial x}[x^2 y]$ the y differentiates too; $f_{xy}$ means differentiate in y first.

**Beats**
1. `scene` **limits-continuity** — *Most limits: just plug in.* Stage: tex list of continuous building blocks (polynomials,
   rational functions where defined, roots, exp, log, trig, compositions); example $\lim_{(x,y)\to(1,2)} x^2 - y^2 + xy - 1
   = -2$ and $\lim_{(x,y)\to(-2,3)}\frac{(x+y)^3}{(x-y)^2} = \frac{1}{25}$. Steps: (1) Continuous at a point means the limit
   equals the value. (2) Everything built from the usual functions is continuous where it's defined, so substitute.
   (3) Only when substitution gives zero over zero is there anything to think about.
2. `scene` **paths** — *Two roads, two answers.* Stage: left plane: paths into the origin along $y = 0$ and $x = 0$ with a dot
   sliding in; right: surface of $f = \frac{x^2 - y^2}{x^2 + y^2}$ (spiky at the origin) with the two slice curves heading
   to heights 1 and −1; `s.axes` plot of the values. Steps: (1) Approach along the x-axis: the value is always one. (2)
   Along the y-axis: always minus one. (3) A limit has to be the same along every path, so this one doesn't exist.
3. `scene` **paths-lines** — *Lines aren't enough to prove anything.* Stage: $f = \frac{xy}{x^2+y^2}$ along $y = mx$: value
   $\frac{m}{1+m^2}$ (slider m: 0 → 0, 1 → ½); stamp "DNE". Then $\frac{x^3}{x^2+y^2}$ in polar: $r\cos^3\theta \to 0$. Steps:
   (1) Along the line of slope m you get m over one plus m squared: different slopes, different limits. (2) Agreement along
   every path you try only makes you suspect the limit exists. (3) Polar can prove it: $\frac{x^3}{x^2+y^2} = r\cos^3\theta$,
   which is squeezed to zero as r shrinks.
4. `try` **try-limit** — "$\lim_{(x,y)\to(0,0)}\frac{3x^2}{x^2+y^2}$:" answer `{ type: 'choice', value: 'dne' }`. Choices: `0` (why:
   "Along the y-axis it's 0, but along the x-axis it's 3."), `3`, `dne` ✓. Hint: try both axes.
5. `scene` **partial-def** — *Freeze y, slice, take the slope.* Stage: `space3d` surface $f = 100 - x^2 - 3y^2$ (domain
   $[-4,4]^2$) — the lab's hill; slice plane $y = 1$ (orange) cuts the slice curve; tangent line at $x = 2$ with slope −4;
   then the $x = 2$ slice (teal) with slope −6. defCard: $f_x(a,b) = \lim_{h\to0}\frac{f(a+h,b)-f(a,b)}{h}$. Steps: (1) Hold y
   fixed at one: the surface becomes a curve. (2) Its slope at x equals two is the partial derivative $f_x$: minus four.
   (3) Hold x fixed instead and you get $f_y$: minus six. (4) Formally, it's the one-variable derivative with the other
   variable frozen.
6. `scene` **partial-compute** — *Computing partials.* Stage: scratch: $f = x^2y + \sin y$: $f_x = 2xy$ (the $\sin y$ greyed,
   "constant"), $f_y = x^2 + \cos y$; then $\sin(xy)$: $f_x = y\cos(xy)$, $f_y = x\cos(xy)$; then $\ln(x^2+y^2)$ at $(1,2)$:
   $f_x = \frac{2x}{x^2+y^2} = \frac25$. Steps: (1) Treat every other variable as a constant and differentiate as usual.
   (2) The chain rule works the same; only the inner derivative changes. (3) In the log, the inner derivative with respect
   to x is two x and nothing else.
7. `blanks` **fill-partials** — For $f(x,y) = x^3y^2 - 4x + y$: "$f_x = $" [expr `3x^2y^2 - 4`, vars x, y]; "$f_y = $" [expr `2x^3y + 1`, vars x, y];
   "$\nabla$-style check: $f_x(1,2) = $" [number 8].
8. `scene` **second-partials** — *Second partials and Clairaut.* Stage: tree: $f = x^3y^2 + e^{xy}$ → $f_x$, $f_y$ → $f_{xx}$,
   $f_{xy}$, $f_{yx}$, $f_{yy}$; $f_{xy}$ and $f_{yx}$ both $6x^2y + e^{xy} + xye^{xy}$ ring green. Steps: (1) Differentiate again:
   four second partials. (2) $f_{xy}$ means x first, then y: read left to right in the subscript. (3) The mixed ones agree:
   Clairaut's theorem says they always do when they're continuous.
9. `scene` **contour-signs** — *Reading partials from a contour map.* Stage: contour map of $f = x^2 - y^2$ with labelled
   levels and points A–D; at each point a small horizontal arrow (east) and vertical arrow (north) show whether the label
   increases (+), decreases (−), or the contour is tangent (0). Steps: (1) $f_x$ asks: walking east, do the labels go up or
   down? (2) Where the contour is horizontal, walking east keeps you on it: $f_x = 0$. (3) Same for $f_y$ walking north;
   vertical tangent means $f_y = 0$.
10. `try` **try-contour** (multi, exam-style) — figure: contours of $f = x^2 + y^2$ labelled 1, 4, 9 with points P = (2, 0),
    Q = (0, 2), R = (−2, 0), S = (√2, √2). "Select ALL points where $f_x = 0$." answer `{ type: 'multi', value: ['Q'] }`.
    Choices P (why: "At (2,0) the circle is vertical: walking east crosses levels; $f_y = 0$ there."), Q ✓ (why: "The circle
    is horizontal at the top."), R, S. Solution: $f_x = 2x$ is zero only where x = 0.
11. `scene` **mistake-constant** — *The trap: the frozen variable.* Stage: $\frac{\partial}{\partial x}\ln(x^2+y^2)$ computed wrong
    as $\frac{2x + 2y}{x^2+y^2}$ (yellow, struck) vs right. Steps: (1) Here's the trap: differentiating y squared when y is
    frozen. (2) With respect to x, y squared is a constant, just like seven.
12. `workout` **wo-partials** **(generate)** — "For $f(x,y) = x/(x^2+y^2)$ find $f_x$ and $f_y$ at $(1,2)$." answer
    `{ type: 'vector', value: ['3/25', '-4/25'] }`. Hints: (1) quotient rule for $f_x$; (2) for $f_y$, the numerator is a
    constant: use the power rule. `generate`: f from templates (x^a y^b + c x, x/(x²+y²), e^{axy}, sin(ax+by)) at a small
    integer point; answer from `calc.gradient` with exact `expr` differentiation.
13. `explain` **cp-partial** — "What does $f_x(a,b)$ mean geometrically, and why isn't it the whole story about the slope at
    $(a,b)$?" Points: slope of the slice $y = b$ at $x = a$; rate of change walking in the x-direction only; there's a slope
    in every direction; $f_x$ and $f_y$ are two of them (directional derivatives later).
14. `scene` **summary-partials** — *What you have now.* Steps: (1) Limits by substitution; paths disprove. (2) Partials as
    slice slopes. (3) Second partials, Clairaut, contour reading. Next: the tangent plane.

---

## 15. `tangent-planes` — Tangent planes and the derivative (Workbook 3.1 · 17 min)

**Goals**
- Tangent plane / linearization $L(x,y) = f(a,b) + f_x(a,b)(x-a) + f_y(a,b)(y-b)$; estimate values; differentials.
- The derivative matrix $Df$ (rows = outputs, columns = inputs) for $f:\mathbb{R}^n\to\mathbb{R}^m$; special cases $\vec r\,'$
  and $\nabla f$.
- Differentiability: $\lim\frac{|f(\vec x) - f(\vec a) - Df(\vec a)(\vec x - \vec a)|}{|\vec x - \vec a|} = 0$; $C^1$ ⇒ differentiable
  ⇒ continuous; partials existing is not enough.

**Misconceptions:** the linearization lacks the constant term; Df of $\mathbb{R}^2\to\mathbb{R}^3$ is 2×3; partials existing ⇒
differentiable; the tangent plane stays on one side of the surface.

**Beats**
1. `scene` **zoom-flat** — *Zoom in until it's flat.* Stage: surface $f = x^2y$ around $(2,3)$; camera zooms toward
   $(2,3,12)$ while the tangent plane (green) is drawn; the gap between surface and plane shrinks (the lab's zoom window).
   Steps: (1) Zoom in on a smooth surface and it looks flatter and flatter. (2) The plane it turns into is the tangent
   plane. (3) Differentiable means exactly this: locally, the surface is a plane.
2. `scene` **tp-formula** — *Building the tangent plane.* Stage: the x-slice tangent line (orange, slope $f_x = 12$) and
   y-slice tangent line (teal, slope $f_y = 4$) through $(2,3,12)$; the plane through both lines; card
   $z = f(a,b) + f_x(a,b)(x-a) + f_y(a,b)(y-b)$ → $z = 12 + 12(x-2) + 4(y-3)$. Steps: (1) The plane must contain both slice
   tangent lines. (2) Start at the height, add slope in x times the step in x, plus slope in y times the step in y. (3)
   Here: twelve plus twelve times x minus two plus four times y minus three.
3. `scene` **estimate** — *Using it to estimate.* Stage: $L(2.05, 2.97) = 12 + 12(0.05) + 4(-0.03) = 12.48$ vs true
   $12.481425$; then $f = \sqrt{x^2+y^2}$ at $(3,4)$: $L(2.9, 4.2) = 5 - 0.06 + 0.16 = 5.10$ vs $5.1039$. Steps: (1) Near
   the base point, the plane is a great stand-in. (2) The error is tiny, and it shrinks like the square of the step.
4. `try` **try-linear** — "$f(1,2) = 5$, $f_x(1,2) = 3$, $f_y(1,2) = -2$. Estimate $f(1.1, 1.9)$." answer
   `{ type: 'number', value: '5.5' }`. Hint: $5 + 3(0.1) - 2(-0.1)$.
5. `scene` **tp-log** — *A second example.* Stage: scratch: $z = \ln(x - 3y)$ at $(7,2)$: inside $= 1$, $f = 0$, $f_x = 1$,
   $f_y = -3$, plane $z = x - 3y - 1$; check at $(7,2)$: 0 ✓. Steps: (1) Height zero, since ln one is zero. (2) Partials one
   and minus three. (3) The plane passes through the point: always check that.
6. `blanks` **fill-tp** — "The linearization of $f(x,y) = \cos x\cos y + \sin x\sin y$ at $(\pi/4, \pi/2)$ is
   $L = \frac{\sqrt2}{2} + $" [number `sqrt(2)/2`] "$(x - \tfrac\pi4) + $" [number `-sqrt(2)/2`] "$(y - \tfrac\pi2)$". Solution:
   $f = \cos(x - y)$; $f_x = -\sin(x-y) = \frac{\sqrt2}{2}$ at the point, $f_y = \sin(x - y) = -\frac{\sqrt2}{2}$.
7. `scene` **differentials** — *Differentials and error.* Stage: rectangle 30 × 24 with ±0.1 bands; $dA = y\,dx + x\,dy = 2.4 + 3.0 =
   5.4$, $5.4/720 = 0.75\%$. Steps: (1) The differential $df = f_x\,dx + f_y\,dy$ is the plane's prediction of the change.
   (2) For the area of a 30 by 24 rectangle measured to a tenth, the error is about five point four square centimeters.
8. `scene` **derivative-matrix** — *The derivative is a matrix.* Stage: $f(x,y) = \langle x^2y, x + y^3\rangle$; `s.matrix` of
   partials fills: rows = outputs ($f_1$, $f_2$), columns = inputs (x, y): `[['2xy','x^2'],['1','3y^2']]`; then special
   cases: $\vec r(t)$ ⇒ a 3×1 column $\vec r\,'(t)$; $f(x,y)$ ⇒ a 1×2 row $\nabla f$. Steps: (1) Each output gets a row, each
   input a column. (2) For a curve, the matrix is the velocity column. (3) For a real-valued function, it's a single row,
   the gradient.
9. `try` **try-df-size** — "If $f:\mathbb{R}^2\to\mathbb{R}^3$, what size is $Df$?" answer `{ type: 'choice', value: '3x2' }`. Choices
   `2x3` (why: "Rows are outputs: three of them."), `3x2` ✓, `3x3`.
10. `scene` **differentiable** — *What differentiable means.* Stage: defCard with the limit definition; then the classic
    counterexample $f = \frac{xy}{x^2+y^2}$, $f(0,0) = 0$: both axes are in the zero level, so $f_x(0,0) = f_y(0,0) = 0$ and the
    tangent "plane" would be $z = 0$; but along $y = x$ the surface sits at height ½ arbitrarily close to the origin: not even
    continuous. Card: $C^1$ ⇒ differentiable ⇒ continuous. Steps: (1) Differentiable means the error of the linear
    approximation goes to zero faster than the step. (2) Partials only look along the axes. This function is zero on both
    axes, so its partials exist, yet it jumps to one half along the diagonal. (3) The safe test: continuous partials
    guarantee differentiability.
11. `scene` **mistake-constant-term** — *The trap: dropping f(a, b).* Stage: linearization of $e^{x+2y}$ at $(0,0)$ written as
    $x + 2y$ (yellow, struck); correct $1 + x + 2y$; plane drawn through the wrong height. Steps: (1) Here's the trap:
    forgetting the height. (2) The plane must pass through the point; without the one, it's off by one everywhere.
12. `workout` **wo-linearize** **(generate)** — "Use the linearization of $f(x,y) = x + y + \frac{1}{xy}$ at $(1,2)$ to estimate
    $f(\tfrac43, \tfrac53)$." answer `{ type: 'number', value: '41/12' }`. Hints: (1) $f(1,2) = \frac72$; (2) $f_x = 1 - \frac{1}{x^2y}$,
    $f_y = 1 - \frac{1}{xy^2}$. Solution: $L = \frac72 + \frac12(x - 1) + \frac34(y - 2)$; $L = \frac72 + \frac16 - \frac14 = \frac{41}{12}$.
    `generate`: polynomial/rational templates at an integer point, step to a nearby rational point with denominator 3–10;
    answer exact.
13. `explain` **cp-differentiable** — "Why doesn't the existence of $f_x$ and $f_y$ at a point guarantee a tangent plane?"
    Points: partials only use the two axis directions; the function can behave badly along other directions (the
    $xy/(x^2+y^2)$ example); differentiable needs the linear error to vanish in every direction; continuous partials ($C^1$)
    are enough.
14. `scene` **summary-tp** — *What you have now.* Steps: (1) Tangent plane and estimates. (2) Df, rows outputs, columns inputs.
    (3) $C^1$ ⇒ differentiable ⇒ continuous. Next: the chain rule as matrix multiplication.

---

## 16. `chain-rule` — The chain rule (Workbook 3.2 · 16 min)

**Goals**
- $D(f\circ g)(\vec x) = Df(g(\vec x))\,Dg(\vec x)$: evaluate the outer derivative at the inner output, multiply matrices.
- The everyday case $\frac{d}{dt}f(\vec r(t)) = \nabla f(\vec r(t))\cdot\vec r\,'(t)$; tree diagrams for $z_s$, $z_t$.
- Implicit differentiation: $\frac{\partial z}{\partial x} = -\frac{F_x}{F_z}$.

**Misconceptions:** evaluating Df at $\vec x$ instead of $g(\vec x)$; multiplying in the wrong order; leaving u, v in the final
answer; implicit derivative sign.

**Beats**
1. `scene` **rate-along-path** — *How fast does f change as you move?* Stage: contour map of $f = x^2y$ with a mover on the unit
   circle $\vec r(t) = \langle\cos t, \sin t\rangle$; at $t = \pi/4$: $\nabla f = \langle 1, \tfrac12\rangle$ (purple) and
   $\vec r\,' = \langle -\tfrac{\sqrt2}2, \tfrac{\sqrt2}2\rangle$; dot $= -\tfrac{\sqrt2}{4}$; side `s.axes` plot of
   $g(t) = f(\vec r(t)) = \cos^2t\sin t$ with the tangent slope at $\pi/4$. Steps: (1) Walking along a path, f changes because
   x and y change. (2) The rate is the gradient dotted with the velocity. (3) At pi over four that's minus root two over
   four, and the slope of the plotted curve agrees.
2. `scene` **chain-matrix** — *The chain rule is matrix multiplication.* Stage: card $D(f\circ g)(\vec x) = Df(g(\vec x))\,Dg(\vec x)$;
   size bookkeeping: $(p\times m)(m\times n)$; example $f(u,v) = uv^2$, $g(x,y) = \langle x + y, x - y\rangle$ at $(2,1)$:
   $g(2,1) = (3,1)$; $Df(3,1) = [1\ \ 6]$; $Dg = \begin{bmatrix}1&1\\1&-1\end{bmatrix}$; product $[7\ \ -5]$ (matrix rows/columns
   highlight as in dot-product lecture). Steps: (1) The derivative of a composition is the product of the derivatives. (2)
   Evaluate the outer derivative where the inner function lands: at three, one, not at two, one. (3) Multiply: seven,
   minus five.
3. `scene` **chain-check** — *Check by composing.* Stage: $h = (x+y)(x-y)^2$; $h_x(2,1) = 1 + 6 = 7$, $h_y(2,1) = 1 - 6 = -5$ ✓.
   Steps: (1) On scratch paper you can always compose first and differentiate to check. (2) Same answer. (On his exam the
   chain rule is mandatory for full credit.)
4. `try` **try-chain-exam** — "$f(x,y) = \ln(xy^2)$, $\vec r(1) = (e, e^{-1})$, $\vec r\,'(1) = \langle -2, 3\rangle$. Find
   $\frac{d}{dt}f(\vec r(t))$ at $t = 1$." answer `{ type: 'number', value: '-2/e + 6e' }`. Choices-free typed. Hint:
   $\nabla f = \langle \frac1x, \frac2y\rangle$ evaluated at $\vec r(1)$. Solution: $\langle e^{-1}, 2e\rangle\cdot\langle -2,3\rangle$.
5. `scene` **tree** — *Tree diagrams.* Stage: tree z → x, y → s, t with edge labels $z_x, z_y, x_s, \ldots$; $z = x^2y$,
   $x = s + t$, $y = st$; $z_s = 2xy\cdot 1 + x^2\cdot t$; at $s = 1$, $t = 2$: $x = 3$, $y = 2$, $z_s = 12 + 18 = 30$. Steps:
   (1) Each path from z down to s contributes a product of derivatives along it. (2) Add the paths. (3) Evaluate: thirty.
6. `blanks` **fill-chain** — "$f(u,v) = e^u + v^2$, $g(x,y) = \langle x^2 + y, xy\rangle$: $Df = $" [matrix `[['e^u','2v']]`,
   vars u, v]; "$Dg = $" [matrix `[['2x','1'],['y','x']]`, vars x, y]; "$D(f\circ g)$ first entry $= 2xe^{x^2+y} + $" [expr `2xy^2`, vars x, y].
7. `scene` **implicit** — *Implicit differentiation.* Stage: surface $x^2z + yz^3 = 10$ near $(1,1,2)$; card
   $\frac{\partial z}{\partial x} = -\frac{F_x}{F_z}$ (from differentiating $F(x,y,z(x,y)) = c$ with the chain rule);
   $F_x = 2xz = 4$, $F_z = x^2 + 3yz^2 = 13$, $z_x = -\frac{4}{13}$. Steps: (1) The equation defines z as a function of x and y
   near the point. (2) Differentiate $F = c$ in x: $F_x + F_z z_x = 0$. (3) So $z_x$ is minus four thirteenths here.
8. `scene` **mistake-evaluate** — *The trap: evaluating in the wrong place.* Stage: beat 2 redone with $Df(2,1) = [1\ \ 4]$ (yellow)
   giving $[5\ \ -3]$ (struck); correct $[7\ \ -5]$. Steps: (1) Here's the trap: plugging the original point into the outer
   derivative. (2) The outer function sees $g(\vec x)$, so evaluate it there.
9. `workout` **wo-chain** (exam written-problem style) — "$f(u,v) = ve^u$, $g(x,y) = (2xy, x + y)$, $h = f\circ g$. (a) $Df$; (b) $Dg$;
   (c) $Dh$ by the chain rule, in x and y only; (d) the linearization of h at $(0,0)$." answer `{ type: 'equation', value:
   'z = x + y', vars: ['x','y','z'] }` (part d). Solution: $Df = [ve^u\ \ e^u]$, $Dg = \begin{bmatrix}2y&2x\\1&1\end{bmatrix}$,
   $Dh = [e^{2xy} + 2y(x+y)e^{2xy}\ \ \ e^{2xy} + 2x(x+y)e^{2xy}]$, $h(0,0) = 0$, $\nabla h(0,0) = \langle 1,1\rangle$. Rubric lists
   the four parts. (Use the exam's own problem; it is the model of his written questions.)
10. `try` **try-implicit** — "Find $\frac{\partial z}{\partial x}$ for $yz + x\ln y = z^2$." answer
    `{ type: 'expr', value: '-ln(y)/(y - 2z)', vars: ['x','y','z'], domain: { y: [1.5, 3], z: [0, 0.5] } }`. Hint:
    $F = yz + x\ln y - z^2$.
11. `explain` **cp-chain** — "In $D(f\circ g)(\vec x) = Df(g(\vec x))Dg(\vec x)$, why is Df evaluated at $g(\vec x)$, and why does the
    order of the product matter?" Points: f's input is g's output; matrices multiply right to left following the
    composition (first g, then f); sizes must match (p×m times m×n); order changes the size and meaning.
12. `scene` **summary-chain** — *What you have now.* Steps: (1) Chain rule as a matrix product. (2) $\nabla f\cdot\vec r\,'$ along a
    path. (3) Implicit derivatives. Next: slopes in any direction.

---

## 17. `directional` — Directional derivatives and the gradient (Workbook 3.3 · 16 min)

**Goals**
- $D_{\hat u}f(\vec a) = \lim_{h\to0}\frac{f(\vec a + h\hat u) - f(\vec a)}{h} = \nabla f(\vec a)\cdot\hat u$ for unit $\hat u$.
- $\nabla f$ points in the direction of steepest ascent with rate $|\nabla f|$; $-\nabla f$ steepest descent; zero slope
  perpendicular to $\nabla f$.
- Recover $\nabla f$ from two directional derivatives.

**Misconceptions:** forgetting to normalize; $D_{\hat u}f$ is a vector; the gradient lives on the surface in 3D (it lives in the
domain); a zero directional derivative means a critical point.

**Beats**
1. `scene` **any-direction** — *A slope for every heading.* Stage: `space3d` surface $f = x^2y + 3y$ near $(2,-1)$ (domain
   [0,4]×[−3,1]); a vertical cutting plane through $(2,-1)$ rotates with heading θ; its slice curve's tangent slope readout
   changes; floor shows the unit vector $\hat u$. Steps: (1) Partials gave slopes facing east and north. (2) Face any
   direction $\hat u$, slice the surface vertically, and take the slope of that slice. (3) That's the directional derivative.
2. `scene` **du-formula** — *The formula.* Stage: card $D_{\hat u}f = \nabla f\cdot\hat u$ ($|\hat u| = 1$); scratch: $\nabla f =
   \langle 2xy, x^2 + 3\rangle$, at $(2,-1)$: $\langle -4, 7\rangle$; $\vec v = \langle 3,-4\rangle$, $|\vec v| = 5$, $\hat u =
   \langle\tfrac35, -\tfrac45\rangle$; $D_{\hat u}f = -\tfrac{12}{5} - \tfrac{28}{5} = -8$. Steps: (1) Gradient at the point. (2)
   Make the direction a unit vector. (3) Dot: minus eight, so that heading goes downhill.
3. `scene` **compass-rose** — *The circle of slopes.* Stage: 2D `p.directional(f, [2,-1], { polarPlot: true })` for the same f;
   $\hat u$ turns (`turnTo`), each heading's slope laid out along it; the tips trace a circle whose diameter is $\nabla f$;
   max at the gradient direction ($\sqrt{65}$), zero at ±90°, min opposite. Steps: (1) $\nabla f\cdot\hat u = |\nabla f|\cos\varphi$.
   (2) Biggest when $\hat u$ points along the gradient: the steepest ascent, with slope $|\nabla f| = \sqrt{65}$. (3) Zero when
   perpendicular, most negative straight opposite.
4. `try` **try-du** — "For $f = x^2 + 3xy - y^2$, find $D_{\hat u}f(1,2)$ in the direction of $\langle 4,-3\rangle$." answer
   `{ type: 'number', value: '7' }`. Hint: $\nabla f(1,2) = \langle 8,-1\rangle$; normalize by 5.
5. `scene` **du-3d** — *Three variables, same recipe.* Stage: scratch: $f = xyz$ at $(1,2,3)$, $\nabla f = \langle 6,3,2\rangle$,
   direction $\langle 2,-1,2\rangle$, length 3, $D_{\hat u}f = \frac{12 - 3 + 4}{3} = \frac{13}{3}$. Steps: (1) Gradient: six,
   three, two. (2) Length of the direction three. (3) Thirteen thirds.
6. `scene` **steepest** — *Steepest ascent.* Stage: $f = \ln(x^2 + y^2)$ at $(1,1)$: $\nabla f = \langle 1,1\rangle$; direction
   $\langle 1,1\rangle/\sqrt2$, max rate $\sqrt2$; on a contour map the arrow is perpendicular to the circle. Steps: (1) The
   direction of greatest increase is the gradient's direction. (2) The greatest rate is its length, root two. (3) Fastest
   decrease: the opposite direction, rate minus root two.
7. `try` **try-steepest** (multi, exam-style) — "$f(x,y) = x^2 + y^2$ at $(3,4)$. Select the TWO correct statements." answer
   `{ type: 'multi', value: ['dir', 'rate'] }`. Choices: `dir` "direction of greatest increase $\langle 3,4\rangle/5$" ✓; `rate`
   "maximum rate 10" ✓; `rate2` "maximum rate 100" (why: "That's $|\nabla f|^2$."); `perp` "the rate is zero along $\langle 3,4\rangle$"
   (why: "Zero is perpendicular: along $\langle -4,3\rangle$."); `dir2` "direction $\langle 6,8\rangle$" (why: "A direction
   answer should be the unit vector, $\langle 3/5,4/5\rangle$.").
8. `scene` **mistake-normalize** — *The trap: not normalizing.* Stage: beat 2 with raw $\langle 3,-4\rangle$: $-12 - 28 = -40$
   (yellow), exactly 5 times too big; `s.stamp('×5')`. Steps: (1) Here's the trap: dotting with the raw direction. (2) You get
   minus forty, off by the length five. Normalize first, always.
9. `scene` **backwards** — *Running it backwards.* Stage: unknown $\nabla f = \langle a,b\rangle$; given $D_{\hat u}f = 5$ along
   $\langle\tfrac35,\tfrac45\rangle$ and 0 along $\langle\tfrac45,-\tfrac35\rangle$: $3a + 4b = 25$, $4a - 3b = 0$ ⇒ $\langle 3,4\rangle$.
   Steps: (1) Each directional derivative is one linear equation in the gradient's components. (2) Two independent
   directions determine the gradient: three, four.
10. `workout` **wo-directional** **(generate)** — "For $f(x,y,z) = x^2 + y^2 + z^2 + x^2z - y^2z - 1$, find the directional derivative
    at $(1,5,3)$ toward $\langle 1,1,1\rangle$." answer `{ type: 'number', value: '-10sqrt(3)' }`. Hints: (1) $\nabla f =
    \langle 2x + 2xz, 2y - 2yz, 2z + x^2 - y^2\rangle$; (2) $\nabla f(1,5,3) = \langle 8,-20,-18\rangle$. `generate`: polynomial f in
    x, y (or x, y, z) with small integer coefficients, integer point, direction with integer length (3-4-5, 1-2-2, 2-3-6).
11. `explain` **cp-gradient** — "Why does the gradient point in the direction of steepest ascent?" Points: $D_{\hat u}f = \nabla f\cdot\hat u =
    |\nabla f|\cos\varphi$; largest when $\varphi = 0$, i.e. $\hat u$ along $\nabla f$; the maximum value is $|\nabla f|$; opposite
    direction gives the most negative slope.
12. `scene` **summary-directional** — *What you have now.* Steps: (1) Gradient, normalize, dot. (2) Steepest ascent along $\nabla f$
    at rate $|\nabla f|$. Next: the gradient and level sets.

---

## 18. `gradient-geometry` — Gradients, level sets, and normal vectors (Workbook 3.3 · 15 min)

**Goals**
- $\nabla f(\vec a)$ is perpendicular to the level curve (level surface) of f through $\vec a$; it points uphill; its length is
  big where contours crowd.
- Read gradient directions and partial-derivative signs from contour maps; match gradient fields to contour maps.
- Tangent plane to a level surface $F(x,y,z) = c$: $\nabla F(P)\cdot(\vec x - P) = 0$; normal line $P + t\nabla F(P)$.

**Misconceptions:** the gradient is perpendicular to the graph surface; contour maps alone give uphill; for a graph
$z = f(x,y)$ the normal is $\langle f_x, f_y, 1\rangle$ (it's $\langle f_x, f_y, -1\rangle$ up to sign); tangent plane to
$F = c$ needs solving for z.

**Beats**
1. `scene` **perp-level** — *Gradients cross contours at right angles.* Stage: contour map of $f = x^2 + y^2$ with gradient arrows
   (`p.gradientField`) crossing circles at right angles; then $f = x^2 - y^2$ and $f = xy$. Steps: (1) Along a contour, f doesn't
   change, so the directional derivative along it is zero. (2) Zero dot product means perpendicular: the gradient crosses
   the contour at a right angle. (3) It points toward higher labels, longer where contours crowd.
2. `scene` **match-rules** — *Matching gradient fields and contours.* Stage: three-panel gradient fields with their contour maps
   (from the user's notes): min (arrows out), max (arrows in), saddle (out in two directions, in along two). Steps: (1)
   Perpendicular, uphill, longer where steep. (2) Arrows all pointing away from a point: a minimum. All toward: a maximum.
   (3) A mix: a saddle.
3. `try` **try-gradient-dir** — figure: three contours labelled 1, 2, 3 around the origin (circles growing outward), point P on
   the right of the middle circle. "Which way does $\nabla f(P)$ point?" answer `{ type: 'choice', value: 'right' }`. Choices:
   right ✓ (why: "Perpendicular to the circle, toward larger labels, which increase outward."), left (why: "That's downhill."),
   up, down (why: "Up and down run along the contour at P.").
4. `try` **try-contour-partials** (multi) — figure: contours with regular points A (contour tangent vertical) and B (contour tangent
   horizontal). "Select ALL true." answer `{ type: 'multi', value: ['a', 'b'] }`. Choices: `a` "$f_y(A) = 0$" ✓ (why: "Vertical
   tangent ⇒ gradient horizontal ⇒ no y-component."); `b` "$f_x(B) = 0$" ✓; `c` "$\nabla f(A) = \vec 0$" (why: "A is regular: the
   gradient isn't zero, it's horizontal."); `d` "$f_x(A) = 0$".
5. `scene` **level-surface-plane** — *Tangent planes to level surfaces.* Stage: `space3d` ellipsoid $x^2 + 2y^2 + 3z^2 = 6$ with
   point $(1,1,1)$; $\nabla F = \langle 2,4,6\rangle$ (purple) normal; tangent plane $x + 2y + 3z = 6$ (green); orbit. Steps: (1) One
   dimension up, the gradient of F is perpendicular to the level surface. (2) So it's a normal vector, and the tangent plane
   is $\nabla F(P)\cdot(\vec x - P) = 0$. (3) Here: two, four, six, simplified to $x + 2y + 3z = 6$.
6. `scene` **level-plane-2** — *A messier surface.* Stage: scratch: $x^2y + yz^3 + xz = 5$ at $(1,2,1)$: $\nabla F = \langle 2xy + z,
   x^2 + z^3, 3yz^2 + x\rangle = \langle 5,2,7\rangle$; plane $5(x-1) + 2(y-2) + 7(z-1) = 0$; normal line
   $(1,2,1) + t\langle 5,2,7\rangle$. Steps: (1) Three partials, evaluated. (2) Point and normal give the plane. (3) The normal
   line is the point plus t times the gradient.
7. `blanks` **fill-level-plane** — "Tangent plane to $xy + yz + zx = 11$ at $(1,2,3)$:" [equation `5x + 4y + 3z = 22`, vars x, y, z]; "normal line to
   $x^2 + y - z^3 = 0$ at $(1,0,1)$:" [line `{ type: 'line', point: [1,0,1], direction: [2,1,-3] }`].
8. `scene` **graph-as-level** — *A graph is a level surface.* Stage: $z = x^2 + y^2$ at $(1,2,5)$ written as $F = x^2 + y^2 - z = 0$;
   $\nabla F = \langle 2,4,-1\rangle$; tangent plane $z = 5 + 2(x-1) + 4(y-2)$ = the old formula; normal line
   $(1,2,5) + t\langle 2,4,-1\rangle$. Steps: (1) Move everything to one side: the graph is the zero level of F. (2) Its gradient
   is $\langle f_x, f_y, -1\rangle$: same plane as the linearization. (3) So you have one method for both.
9. `scene` **mistake-graph-gradient** — *The trap: whose gradient?* Stage: surface $z = x^2+y^2$ with $\nabla f = \langle 2,4\rangle$ drawn
   on the floor (it lives in the domain) vs the 3D normal $\langle 2,4,-1\rangle$; an arrow "tangent to the surface" labelled
   $\nabla f$ struck. Steps: (1) Here's the trap: $\nabla f$ of a two-variable function is a 2D vector on the map, perpendicular to
   contours, not to the surface. (2) The surface's normal comes from F of three variables.
10. `workout` **wo-normal-line** **(generate)** — "Find the tangent plane and normal line to $x + y^3 - z^2 = 0$ at $(1,2,3)$." answer
    `{ type: 'line', point: [1,2,3], direction: [1,12,-6] }` (prompt asks for the normal line; solution gives the plane
    $(x-1) + 12(y-2) - 6(z-3) = 0$). Hints: (1) $\nabla F = \langle 1, 3y^2, -2z\rangle$; (2) check the point is on the surface.
    `generate`: F = a x^p + b y^q + c z^r with small powers, point chosen on the surface.
11. `explain` **cp-perp** — "Why is $\nabla f$ perpendicular to the level curve through a point?" Points: along the level curve f is
    constant; the derivative of f along the curve is $\nabla f\cdot\vec r\,' = 0$ (chain rule); $\vec r\,'$ is tangent to the curve; so
    the gradient is perpendicular to the tangent.
12. `scene` **summary-gradient-geometry** — *What you have now.* Steps: (1) Gradient ⟂ level sets, uphill. (2) Contour reading. (3)
    Tangent planes and normal lines to $F = c$. Next: where the gradient vanishes.

---

## 19. `local-extrema` — Local extrema and the second derivative test (Workbook 3.4 · 17 min)

**Goals**
- Critical points: $\nabla f = \vec 0$ (or undefined); at a local extremum of a differentiable f the tangent plane is horizontal.
- The Hessian $Hf = \begin{bmatrix}f_{xx}&f_{xy}\\f_{yx}&f_{yy}\end{bmatrix}$, $D = \det Hf$; the test: $D > 0, f_{xx} > 0$ min;
  $D > 0, f_{xx} < 0$ max; $D < 0$ saddle; $D = 0$ inconclusive.
- Solve tangled critical-point systems; classify every point.

**Misconceptions:** every critical point is an extremum; $D = 0$ means saddle (or means nothing ever); forgetting a branch
when solving (x = 0 or …); the Hessian's mixed entry differentiated wrong.

**Beats**
1. `scene` **flat-ground** — *Where the ground goes flat.* Stage: surface $f = x^3 - 3x + y^2 - 2y$ with horizontal tangent
   planes appearing at $(1,1)$ (a pit) and $(-1,1)$ (a saddle); gradient field on the floor shrinking to zero there. Steps:
   (1) At the top of a hill or bottom of a pit, the tangent plane is level. (2) Level tangent plane means both partials are
   zero: a critical point. (3) But a saddle is flat too, so flat is a suspect, not a verdict.
2. `scene` **find-crit** — *Finding critical points.* Stage: scratch: $f_x = 3x^2 - 3 = 0 \Rightarrow x = \pm1$; $f_y = 2y - 2 = 0
   \Rightarrow y = 1$; points $(1,1)$ and $(-1,1)$ on the contour map. Steps: (1) Set both partials to zero. (2) Here they
   separate: x is plus or minus one, y is one. (3) Two critical points.
3. `scene` **hessian-test** — *The second derivative test.* Stage: card with the test; `s.matrix([['6x','0'],['0','2']])`; at $(1,1)$:
   D = 12, $f_{xx} = 6$: min (value −3); at $(-1,1)$: D = −12: saddle (value 1); local contour shapes (ellipses vs hyperbolas)
   pop in at each point (`p.critical`). Steps: (1) Build the Hessian, the matrix of second partials. (2) Its determinant D
   decides: positive with $f_{xx}$ positive is a min, with $f_{xx}$ negative a max. (3) Negative D is a saddle. (4) Zero:
   the test says nothing.
4. `try` **try-classify** — "At a critical point, $f_{xx} = -2$, $f_{yy} = -2$, $f_{xy} = 1$. The point is:" answer
   `{ type: 'choice', value: 'max' }`. Choices min, max ✓, saddle (why: "D = 4 − 1 = 3 > 0, so not a saddle."), inconclusive.
5. `scene` **tangled** — *A tangled system.* Stage: $f = x^3 - 3xy + y^3$: $3x^2 = 3y$, $3y^2 = 3x$ ⇒ $y = x^2$, $x^4 = x$ ⇒
   $x(x^3 - 1) = 0$ ⇒ $(0,0)$, $(1,1)$; Hessian $\begin{bmatrix}6x&-3\\-3&6y\end{bmatrix}$; $(0,0)$: D = −9 saddle; $(1,1)$: D = 27,
   $f_{xx} = 6$: min, value −1. The surface shows both. Steps: (1) Solve one equation for y and substitute. (2) Factor, don't
   divide: dividing by x would lose the origin. (3) Classify: saddle at the origin, a minimum of minus one at one, one.
6. `blanks` **fill-hessian** — "For $f = x^2y + 3x + 4y^2 + xy + 6$: $Hf = $" [matrix `[['2y','2x+1'],['2x+1','8']]`, vars x, y].
7. `scene` **four-points** — *Four critical points.* Stage: $f = x^3 + y^3 - 3x - 12y$: $x = \pm1$, $y = \pm2$; table with D and $f_{xx}$:
   $(1,2)$ min (−18), $(1,-2)$ saddle (14), $(-1,2)$ saddle (−14), $(-1,-2)$ max (18); surface with markers. Steps: (1) Each
   partial gives two values: four combinations. (2) With a diagonal Hessian, D is the product $36xy$. (3) One min, one max,
   two saddles.
8. `try` **try-saddles** (multi, exam-style) — "$f(x,y) = xy - x^2 + y$. Select ALL saddle points." answer
   `{ type: 'multi', value: ['m1m2'] }`. Choices: `none` "no saddle points", `00` $(0,0)$, `11` $(1,1)$, `m1m2` $(-1,-2)$ ✓, `20` $(2,0)$.
   Solution: $\nabla f = \langle y - 2x, x + 1\rangle$ ⇒ only $(-1,-2)$; $H = \begin{bmatrix}-2&1\\1&0\end{bmatrix}$, D = −1.
9. `scene` **d-zero** — *When D = 0.* Stage: three surfaces with D = 0 at the origin: $x^4 + y^4$ (min), $-x^4 - y^4$ (max),
   $x^3 - 3xy^2$ (monkey saddle); stamp "test is silent". Steps: (1) All three have D equal to zero at the origin. (2) One is a
   minimum, one a maximum, one a saddle. (3) So D = 0 is no verdict; look at the function directly.
10. `scene` **mistake-divide** — *The trap: dividing by a variable.* Stage: beat 5's $x^4 = x$ "divided by x" to $x^3 = 1$ (yellow) → only
    $(1,1)$; the saddle at the origin flashes "lost". Steps: (1) Here's the trap: cancelling x. (2) You lose the solution x = 0
    and with it a saddle point. Factor instead.
11. `workout` **wo-classify** (exam written problem) — "Let $f(x,y) = \frac13x^3 - \frac32x^2 + \frac13y^3 - \frac52y^2 + 4y$. (a) $\nabla f$;
    (b) $Hf$; (c) all critical points; (d) classify." answer `{ type: 'points', value: [['0','1'],['0','4'],['3','1'],['3','4']] }`
    (part c); solution: $\nabla f = \langle x(x-3), (y-1)(y-4)\rangle$, $H = \mathrm{diag}(2x - 3, 2y - 5)$, (0,1) max, (0,4) saddle,
    (3,1) saddle, (3,4) min. Rubric from the exam's grading (2 / 2 / 2 / 4 points). Hints: (1) both partials factor; (2) D =
    (2x−3)(2y−5).
12. `workout` **wo-crit-gen** **(generate)** — "Find and classify the critical points of $f = x^2 + xy + y^2 - 3x$." answer
    `{ type: 'points', value: [['2','-1']] }`; solution min, D = 3, value −3. `generate`: quadratic $ax^2 + bxy + cy^2 + dx + ey$
    with integer critical point and D ≠ 0, or cubic-separable $x^3 - 3p^2x + \epsilon y^2 + \ldots$; classification in the solution.
13. `explain` **cp-second-test** — "What does the sign of $D = f_{xx}f_{yy} - f_{xy}^2$ tell you about the shape near a critical point?"
    Points: D > 0: the surface curves the same way in every direction (bowl or dome), $f_{xx}$ picks which; D < 0: up in some
    directions, down in others (saddle); D = 0: the quadratic part doesn't decide.
14. `scene` **summary-extrema** — *What you have now.* Steps: (1) Critical points from $\nabla f = \vec 0$. (2) Hessian and D. (3)
    Factor, never divide. Next: a review, then global extrema.

---

## 20. `review-1` — Review: curves, surfaces, and derivatives (Workbook 1.1–3.4 · 16 min)

**Goals:** consolidate chapters 1–3.4 in his exam's format: select-all multiple choice, quick computations, two written
problems. Mostly interludes; each block opens with a short scene that redraws the key picture.

**Beats**
1. `scene` **review1-map** — *What's on the exam.* Stage: a grid of thumbnails (quadric, line/plane, intersection curve, spherical
   coordinates, surface normal, tangent plane, gradient on contours, saddle) lighting in turn. Steps: (1) Geometry first:
   surfaces, lines and planes. (2) Curves and surfaces as parametrizations. (3) Derivatives: tangent planes, chain rule,
   gradients, extrema.
2. `try` **r1-quadric** — "$x^2 - y^2 + 4y = z^2 + 2z$ is:" answer `{ type: 'choice', value: 'one-sheet' }`. Choices: `one-sheet` ✓
   (why: "$x^2 - (y-2)^2 + 4 = (z+1)^2 - 1$ rearranges to $(y-2)^2 + (z+1)^2 - x^2 = 5$: one minus sign with right side
   +5, a hyperboloid of one sheet around the x-axis."), `two-sheet` (why: "Make the right side positive first: only one minus
   sign remains."), `paraboloid` (why: "Every variable is squared." — workbook T/F 17 calls it an elliptic paraboloid: false),
   `cone` (why: "The constant is 5, not 0."). Hint: complete the squares in y and z.
3. `try` **r1-plane** — "The plane through $(5,3,1)$, $(-2,1,6)$, $(4,-2,0)$:" answer `{ type: 'equation', value:
   '9x - 4y + 11z = 44', vars: ['x','y','z'] }`. Hint: $\vec{PQ} = \langle -7,-2,5\rangle$, $\vec{PR} = \langle -1,-5,-1\rangle$.
   Solution: $\vec{PQ}\times\vec{PR} = \langle 27,-12,33\rangle = 3\langle 9,-4,11\rangle$; $9(5) - 4(3) + 11(1) = 44$; check
   $Q$: $-18 - 4 + 66 = 44$ ✓, $R$: $36 + 8 + 0 = 44$ ✓.
4. `scene` **review1-curves** — *Curves and surfaces.* Stage: the cylinder $y^2 + z^2 = 4$ and plane $x = y + z$ with their
   intersection traced. Steps: (1) Parametrize the circle the cylinder gives you. (2) Get the last coordinate from the plane.
5. `blanks` **r1-intersection** — vector blank for the intersection of $y^2 + z^2 = 4$ and $x = y + z$:
   `['2cos(t) + 2sin(t)', '2cos(t)', '2sin(t)']` (vars t; accept any equivalent via a note in the solution).
6. `try` **r1-tangent-flight** — "A particle on $\vec r(t) = \langle e^t, e^{-t}, \cos t\rangle$ leaves the curve at $t = 1$ along its
   tangent. Where is it at $t = 3$?" answer `{ type: 'choice', value: 'c' }`. Choices: `a` $(e, e^{-1}, \cos1)$ (why: "That's where
   it leaves."), `b` $(e^3, e^{-3}, \cos 3)$ (why: "It no longer follows the curve."), `c` $(3e, -e^{-1}, \cos1 - 2\sin1)$ ✓,
   `d` $(4e, -2e^{-1}, \cos 1 - 3\sin 1)$ (why: "Two seconds elapse, not three.").
7. `try` **r1-spherical** — "$x^2 + y^2 + z^2 = 6z$ in spherical coordinates:" answer `{ type: 'choice', value: 'a' }`; choices
   `a` $\rho = 6\cos\varphi$ ✓, `b` $\rho = 6\sin\varphi$ (why: "z is $\rho\cos\varphi$."), `c` $\varphi = \pi/4$, `d` $\rho = 6$.
8. `try` **r1-param-surface** (multi) — "$\Phi(u,v) = \langle u^2, uv, v^2\rangle$. Select the TWO true statements." answer
   `{ type: 'multi', value: ['a', 'd'] }`. Choices: `a` "it lies on $y^2 = xz$ with $x, z \ge 0$" ✓; `b` "the $u = -1$ slice is
   $y = z^2$ in the plane $x = 1$" (why: "It's $(1, -v, v^2)$: the parabola $z = y^2$, not $y = z^2$."); `c` "the $v = 0$ slice is a parabola" (why:
   "$(u^2, 0, 0)$ is the nonnegative x-axis."); `d` "the $v = 0$ slice is the nonnegative x-axis" ✓; `e` "the $v = 1$ slice is a
   hyperbola" (why: "$(u^2, u, 1)$ is the parabola $x = y^2$ in $z = 1$.").
9. `scene` **review1-derivatives** — *Derivatives.* Stage: surface with tangent plane, then contour map with a gradient arrow, then a
   saddle. Steps: (1) Linearize, chain, differentiate in a direction. (2) Then find and classify flat points.
10. `try` **r1-linearize** — "Use the linearization of $f = \sqrt{x^2+y^2+z^2}$ at $(2,3,6)$ to estimate $f(1.9, 3.2, 6.1)$." answer
    `{ type: 'number', value: '50/7' }`. Hint: $f = 7$, $\nabla f = \langle\tfrac27,\tfrac37,\tfrac67\rangle$. Solution: $7 + \frac{-0.2 +
    0.6 + 0.6}{7} = 7 + \frac17$.
11. `try` **r1-chain** — "$f(x,y) = xe^y$, $\vec r(1) = (2,0)$, $\vec r\,'(1) = \langle 3,-1\rangle$. $\frac{d}{dt}f(\vec r(t))\big|_{t=1} = $"
    answer `{ type: 'number', value: '1' }`. Solution: $\nabla f(2,0) = \langle 1,2\rangle$, dot $3 - 2$.
12. `try` **r1-max-rate** — "Maximum rate of increase of $f = \ln(x^2+y^2)$ at $(1,2)$:" answer `{ type: 'number', value:
    '2/sqrt(5)' }`. Solution: $\nabla f = \langle \tfrac25, \tfrac45\rangle$, length $\frac{\sqrt{20}}{5}$.
13. `blanks` **r1-tangent-level** — "Tangent plane to $x^2 + y^2 - z = 1$ at $(1,1,1)$:" [equation `2x + 2y - z = 3`, vars x, y, z]. Solution:
    $\nabla F = \langle 2x, 2y, -1\rangle = \langle 2,2,-1\rangle$; $2(x-1) + 2(y-1) - (z-1) = 0$.
14. `workout` **r1-written-extrema** (written problem) — "$f(x,y) = x^3 - 12x + y^2 + 4y$: gradient, Hessian, critical points,
    classification." answer `{ type: 'points', value: [['2','-2'],['-2','-2']] }`; solution: $(2,-2)$ min with D = 24, value −20;
    $(-2,-2)$ saddle, D = −24. Rubric as the exam's.
15. `workout` **r1-written-chain** (written problem) — "$f(u,v) = uv^2$, $g(x,y) = (x + y, x - y)$: Df, Dg, $D(f\circ g)$ at $(2,1)$ by
    the chain rule, and the linearization of $h = f\circ g$ at $(2,1)$." answer `{ type: 'equation', value: 'z = 3 + 7(x-2) - 5(y-1)',
    vars: ['x','y','z'] }`. Solution: $h(2,1) = 3\cdot 1 = 3$, $Dh(2,1) = [7\ -5]$.
16. `explain` **cp-review1** — "Explain how to classify a critical point of $f(x,y)$, including what to do when the test fails."
    Points: solve $\nabla f = 0$ (factor); Hessian and D; D>0 & sign of $f_{xx}$; D<0 saddle; D=0 inconclusive → examine f
    along lines/curves or compare values.
17. `scene` **summary-review1** — *Where you stand.* Steps: (1) Redo any interlude you skipped from the bank. (2) Next: global extrema.

---

## 21. `global-extrema` — Global extrema (Workbook 3.5 · 15 min)

**Goals**
- Global vs local max/min; the Extreme Value Theorem (continuous f on a compact D attains a global max and min).
- The closed-and-bounded method: interior critical points, boundary (parametrize each piece; check endpoints/corners),
  compare values.

**Misconceptions:** the largest interior critical value is the global max; extrema must be at critical points; skipping
corners; using the second derivative test for global questions; EVT applies on open sets.

**Beats**
1. `scene` **evt** — *When must a max exist?* Stage: three domains with a surface over each: open disk (sup not attained;
   a bowl's rim value never reached), the whole plane (unbounded growth), closed disk (max and min marked). Card: EVT.
   Steps: (1) On an open disk a function can creep toward a value it never reaches. (2) On an unbounded domain it can grow
   forever. (3) On a closed and bounded set, a continuous function always has a global max and a global min.
2. `scene` **method** — *Interior, boundary, compare.* Stage: card with the three steps; picture: region with interior
   critical point (dot) and boundary (orange) with a mover. Steps: (1) Inside, an extremum must be a critical point. (2) On
   the boundary the gradient needn't vanish, so treat the boundary as a one-variable problem. (3) Compare every candidate's
   value: the largest wins, the smallest loses.
3. `scene` **disk-example** — *On a disk.* Stage: $f = x^2 + y^2 - 2x$ on $x^2 + y^2 \le 4$: interior $(1,0)$, $f = -1$; boundary
   $\vec r(t) = \langle 2\cos t, 2\sin t\rangle$, $f = 4 - 4\cos t$ plotted on `s.axes` over $[0,2\pi]$: min 0 at $t = 0$, max 8
   at $t = \pi$; results: global min −1 at $(1,0)$, global max 8 at $(-2,0)$. Steps: (1) Interior: one critical point, value
   minus one. (2) Boundary: parametrize the circle and f becomes four minus four cosine t. (3) Compare: max eight at minus two,
   zero; min minus one at one, zero.
4. `try` **try-candidates** — "On the boundary circle above, which points are candidates?" answer `{ type: 'multi', value:
   ['20', 'm20'] }`; choices $(2,0)$ ✓, $(-2,0)$ ✓, $(0,2)$ (why: "$f = 4$ there, neither extreme of $4 - 4\cos t$."), $(1,0)$ (why:
   "That's interior.").
5. `scene` **square-example** — *On a square: edges and corners.* Stage: $f = x^2 + y^2 - 2x - 4y$ on $[0,3]^2$; interior $(1,2)$,
   $f = -5$; each edge as a one-variable function with its own min ($(1,0)$: −1, $(0,2)$: −4, $(1,3)$: −4, $(3,2)$: −1); corners
   $0, 3, -3, 0$; table; max 3 at $(3,0)$, min −5 at $(1,2)$. Steps: (1) Interior critical point: one, two, value minus five. (2)
   Each edge is a parabola in one variable: check its vertex and its endpoints, the corners. (3) Largest value three at three,
   zero; smallest minus five.
6. `blanks` **fill-edge** — "On the edge $x = 0$, $f = $" [expr `y^2 - 4y`, vars y] "with minimum" [number −4] "at $y = $" [number 2].
7. `scene` **triangle-example** — *A saddle inside a triangle.* Stage: $f = xy - x - y + 3$ on the triangle $(0,0), (4,0), (0,4)$:
   interior $(1,1)$, $f = 2$ (a saddle, D = −1: not an extremum, but still a candidate); edges $y = 0$: $3 - x$; $x = 0$: $3 - y$;
   hypotenuse $-x^2 + 4x - 1$, max 3 at $(2,2)$; corners $3, -1, -1$. Result: max 3 at $(0,0)$ and $(2,2)$; min −1 at $(4,0)$, $(0,4)$.
   Steps: (1) The interior critical point is a saddle; its value two is neither the max nor the min. (2) On the slanted edge
   substitute $y = 4 - x$. (3) The max three happens twice, the min minus one twice.
8. `scene` **mistake-interior-only** — *The trap: stopping at the critical points.* Stage: beat 5 with only the interior value −5
   circled as "max and min" (struck); boundary values light. Steps: (1) Here's the trap: one critical point can't be both the
   max and the min. (2) The max of this function is on the boundary, where the gradient isn't zero.
9. `try` **try-evt-tf** (multi) — "Select ALL true." answer `{ type: 'multi', value: ['a', 'c', 'd'] }`. Choices: `a` "an absolute extremum
   on a closed bounded region may occur in the interior or on the boundary" ✓; `b` "the largest interior critical value is the
   absolute max" (why: "Boundary values can be larger."); `c` "a differentiable f with an absolute extremum at an interior point
   has $\nabla f = \vec 0$ there" ✓; `d` "no interior critical points ⇒ both extrema on the boundary" ✓.
10. `workout` **wo-global** **(generate)** — "Global extrema of $f = 2x^2 - y^2 + 6y$ on $x^2 + y^2 \le 16$." Interior: $f_x = 4x = 0$,
    $f_y = -2y + 6 = 0$ ⇒ $(0,3)$, $f = 9$. Boundary: $x^2 = 16 - y^2$, $f = 32 - 3y^2 + 6y$ for $-4 \le y \le 4$: vertex $y = 1$ ⇒
    $f = 35$ at $(\pm\sqrt{15}, 1)$; endpoints $y = 4$: $f = 32 - 48 + 24 = 8$; $y = -4$: $32 - 48 - 24 = -40$. Max 35, min −40 at
    $(0,-4)$. answer `{ type: 'vector', value: ['35', '-40'] }` (max, min). Hints: (1) substitute $x^2 = 16 - y^2$ on the boundary;
    (2) remember the endpoints $y = \pm4$. `generate`: $ax^2 + by^2 + cy$ on a disk radius R, with nice values.
11. `explain` **cp-global** — "Why does the closed-and-bounded method check the boundary separately?" Points: EVT guarantees the
    extrema exist on a compact set; interior extrema must be critical points; on the boundary the gradient need not be zero
    (the domain stops); so boundary points must be optimized as a one-variable problem, including corners.
12. `scene` **summary-global** — *What you have now.* Steps: (1) EVT on compact sets. (2) Interior, boundary, compare. Next:
    optimizing on a curve without parametrizing it.

---

## 22. `lagrange` — Lagrange multipliers (Workbook 3.6 · 17 min)

**Goals**
- At a constrained extremum of f on $g = c$ (with $\nabla g \ne \vec 0$), $\nabla f = \lambda\nabla g$: the level curve of f is
  tangent to the constraint.
- Solve the system $\nabla f = \lambda\nabla g$, $g = c$ (cases!), evaluate f at every solution, compare (compact constraint ⇒
  max and min exist).
- Two constraints: $\nabla f = \lambda\nabla g + \mu\nabla h$.

**Misconceptions:** Lagrange tells you which point is the max; dividing by a variable that might be zero; forgetting the
constraint equation; λ must be positive.

**Beats**
1. `scene` **leash** — *Optimizing on a leash.* Stage: `p.contours` of $f = xy$ with labels; the unit circle (red); `p.lagrange(f, g, 1)`:
   a point slides around the circle with $\nabla f$ (purple) and $\nabla g$ (red) arrows; side plot of $f$ along the circle; at the
   max/min the arrows line up and the contour just touches. Steps: (1) Walk around the circle and watch f. (2) Where f is
   biggest, the level curve of f just kisses the circle. (3) Tangent curves have parallel normals: $\nabla f = \lambda\nabla g$.
2. `scene` **lagrange-card** — *The method.* Stage: card: solve $\nabla f = \lambda\nabla g$, $g(x,y) = c$; evaluate f at every solution;
   on a closed bounded constraint the largest is the max, the smallest the min. Steps: (1) Three equations, three unknowns: x,
   y and lambda. (2) Solve, evaluate, compare. The method finds candidates; comparing decides.
3. `scene` **xy-circle** — *xy on the unit circle.* Stage: scratch: $y = 2\lambda x$, $x = 2\lambda y$, $x^2 + y^2 = 1$; solve $\lambda$ from
   both (cases x, y ≠ 0) ⇒ $x^2 = y^2$ ⇒ $x = \pm\tfrac{1}{\sqrt2}$, $y = \pm\tfrac1{\sqrt2}$; values ±½; the four points on the picture.
   Steps: (1) Write the system. (2) If x or y were zero, both would be, which breaks the constraint; so divide safely. (3)
   Four candidates: max one half where x and y share a sign, min minus one half otherwise.
4. `try` **try-lagrange-setup** — "For f = $2x^2 + 3y^2$ on $x^2 + y^2 = 4$, which is the Lagrange system?" answer
   `{ type: 'choice', value: 'a' }`. Choices: `a` $4x = 2\lambda x,\ 6y = 2\lambda y,\ x^2 + y^2 = 4$ ✓; `b` without the constraint (why:
   "Two equations can't pin down three unknowns."); `c` $4x = \lambda,\ 6y = \lambda$ (why: "$\nabla g = \langle 2x, 2y\rangle$, not $\langle 1,1\rangle$.").
5. `scene` **cases** — *Cases, not division.* Stage: $f = 2x^2 + 3y^2$, $x^2 + y^2 = 4$: $x(4 - 2\lambda) = 0$, $y(6 - 2\lambda) = 0$; branches:
   x = 0 ⇒ $y = \pm2$, f = 12; y = 0 ⇒ $x = \pm2$, f = 8; λ can't be 2 and 3 at once. Max 12, min 8. Steps: (1) Each equation factors:
   either the variable is zero or lambda is fixed. (2) Lambda can't be two and three at once, so x or y is zero. (3) Min eight,
   max twelve.
6. `scene` **ellipse-xy** — *xy on an ellipse.* Stage: $f = xy$ on $\frac{x^2}{8} + \frac{y^2}{2} = 1$: $y = \lambda\frac{x}{4}$, $x = \lambda y$ ⇒
   $\lambda = \pm2$, $y = \pm\frac x2$; $x = \pm2$, $y = \pm1$; max 2, min −2; ellipse with tangent level curves $xy = \pm2$. Steps:
   (1) Substitute one equation into the other. (2) Lambda is plus or minus two. (3) Max two at two, one and minus two, minus one.
7. `blanks` **fill-lagrange** — "Max of $x^2y$ on $x^2 + 2y^2 = 6$:" [number 4] "at $(\pm2,$" [number 1] "$)$; min" [number −4].
   Solution: $2xy = 2\lambda x$, $x^2 = 4\lambda y$; x = 0 gives f = 0; else $y = \lambda$, $x^2 = 4y^2$, $6y^2 = 6$.
8. `scene` **three-vars** — *Three variables.* Stage: `space3d` sphere $x^2 + y^2 + z^2 = 36$ and planes $2x - y + 2z = c$ sliding until
   tangent at $(4,-2,4)$, $c = 18$. Steps: (1) Same condition: the gradient of f, two, minus one, two, parallel to the gradient
   of g, two x, two y, two z. (2) So the point is a multiple of two, minus one, two on the sphere of radius six: four, minus
   two, four. (3) Max eighteen; the min, minus eighteen, is at the opposite point.
9. `scene` **two-constraints** — *Two constraints.* Stage: sphere $x^2 + y^2 + z^2 = 2$ cut by the plane $z = 1$: a circle; system
   $\nabla f = \lambda\nabla g + \mu\nabla h$ for $f = xy + xz + yz$; solutions $(-1,0,1)$, $(0,-1,1)$ give −1;
   $(\pm\tfrac{\sqrt2}{2}, \pm\tfrac{\sqrt2}2, 1)$ give $\tfrac12 \pm \sqrt2$. Steps: (1) With two constraints, the gradient of f is a
   combination of both constraint gradients. (2) Write the five equations; the constraint z = 1 simplifies the rest. (3) Min
   minus one, max one half plus root two.
10. `scene` **mistake-which** — *The trap: thinking Lagrange labels them.* Stage: the four candidates of beat 3 without values,
    "λ > 0 ⇒ max?" struck; values computed. Steps: (1) Here's the trap: the multiplier doesn't say max or min. (2) Evaluate f at
    every candidate and compare.
11. `workout` **wo-lagrange** **(generate)** — "Find the max and min of $f = 2x - y + 2z$ on $x^2 + y^2 + z^2 = 36$." answer
    `{ type: 'vector', value: ['18', '-18'] }`. Hints: (1) $\langle 2,-1,2\rangle = \lambda\langle 2x,2y,2z\rangle$; (2) so
    $(x,y,z) = \frac{1}{2\lambda}\langle 2,-1,2\rangle$. `generate`: linear f with integer coefficient vector of integer length
    (1-2-2, 2-3-6, 1-4-8) on a sphere of radius R: answers $\pm R|\vec a|$.
12. `explain` **cp-lagrange** — "Why is $\nabla f$ parallel to $\nabla g$ at a constrained maximum?" Points: along the constraint curve
    the derivative of f is zero at the max, so $\nabla f$ is perpendicular to the curve's tangent; $\nabla g$ is also
    perpendicular to its own level curve; in 2D two vectors perpendicular to the same tangent are parallel; level curve of f
    tangent to the constraint.
13. `scene` **summary-lagrange** — *What you have now.* Steps: (1) $\nabla f = \lambda\nabla g$ plus the constraint. (2) Cases, then
    compare values. (3) Two constraints, two multipliers. Chapter 3 complete; next: integrals.

---

# Unit 4 · Integral calculus

## 23. `double-rect` — Double and triple integrals over rectangles (Workbook 4.1 · 15 min)

**Goals**
- $\iint_R f\,dA$ as a limit of Riemann sums of columns; volume under a positive surface; average value
  $\frac{1}{\text{Area}(R)}\iint_R f\,dA$.
- Iterated integrals: integrate the inside variable holding the outside one constant; Fubini on rectangles (either order).
- Triple integrals over boxes.

**Misconceptions:** a double integral is always a volume (signed!); integrating the inner variable's partner too; Fubini
means any order is fine on any region (only rectangles have constant limits both ways).

**Beats**
1. `scene` **columns** — *Volume as a sum of columns.* Stage: `space3d` surface $f = x^2 + y^2$ over $[0,2]^2$; `sp.columns(f, { domain,
   n: 2, sample: 'center' })` (total 10), then `refine(4)` (4×4: 10.5), `refine(16)`; readout approaches $\frac{32}{3} \approx 10.667$.
   Steps: (1) Chop the rectangle into little squares and stand a column on each, as tall as the surface above its center.
   (2) Two by two gives ten. Four by four gives ten and a half. (3) The limit is the double integral: thirty-two thirds.
2. `scene` **fubini-blade** — *Slice, then add the slices.* Stage: a slice plane $x = c$ sweeps across (the lab's blade); each
   slice's area $A(x) = \int_0^2 (x^2 + y^2)\,dy = 2x^2 + \tfrac83$ appears on an `s.axes` plot; total $\int_0^2 A(x)\,dx =
   \tfrac{32}{3}$. Steps: (1) Freeze x: the slice's area is an ordinary integral in y. (2) Then integrate those areas in x.
   (3) Fubini: on a rectangle you can slice the other way and get the same answer.
3. `scene` **iterated-example** — *Both orders.* Stage: scratch, two columns: $\int_1^3\!\int_0^2 x^2y\,dx\,dy = \int_1^3 \tfrac83 y\,dy =
   \tfrac{32}{3}$ and $\int_0^2\!\int_1^3 x^2y\,dy\,dx = \int_0^2 4x^2\,dx = \tfrac{32}{3}$. Steps: (1) Inside first; the other
   variable is a constant. (2) Same answer either way: a free check.
4. `try` **try-iterated** — "$\int_0^1\!\int_4^5 xy\,dy\,dx = $" answer `{ type: 'number', value: '9/4' }`. Hint: the inner integral
   is $x\cdot\frac{25 - 16}{2}$.
5. `scene` **signed** — *Not always a volume.* Stage: $\iint_{[0,\pi]\times[1,2]} x\sin(xy)\,dA$; inner in y: $-\cos(xy)$ ⇒
   $\cos x - \cos 2x$; outer gives 0; the surface shows positive and negative parts cancelling (blue above, red below).
   Steps: (1) Integrate in y first: x times sine of x y has antiderivative minus cosine of x y. (2) The outer integral is
   zero. (3) The surface is above the floor in places and below in others: a double integral is signed volume.
6. `blanks` **fill-average** — "Average value of $x^2y$ on $[0,2]\times[1,3]$:" `\frac{1}{` [typed 4] `}\cdot\frac{32}{3} = ` [number `8/3`].
7. `scene` **order-choice** — *Choosing the order.* Stage: $\int_0^1\!\int_0^1 xe^{xy}\,dx\,dy$ (inner by parts) vs
   $\int_0^1\!\int_0^1 xe^{xy}\,dy\,dx$ (inner is $e^{xy}$ at once): $\int_0^1 (e^x - 1)\,dx = e - 2$. Steps: (1) Fubini lets you
   pick. (2) Integrating in y first is instant here: the answer is e minus two.
8. `scene` **triple-box** — *Triple integrals over a box.* Stage: box $[0,1]\times[0,2]\times[0,3]$ with density $xyz^2$ shading;
   $\iiint = \tfrac12\cdot 2\cdot 9 = 9$. Steps: (1) Same idea one dimension up: chop the box into tiny boxes. (2) When the
   integrand factors on a box, the integral factors: one half times two times nine.
9. `scene` **mistake-variable** — *The trap: integrating the wrong letter.* Stage: inner $\int_4^5 xy\,dy$ written as $\frac{x^2}{2}y$
   (yellow, struck). Steps: (1) Here's the trap: integrating x when the d says y. (2) dy means x is a constant: $x\frac{y^2}{2}$.
10. `workout` **wo-rect** **(generate)** — "Evaluate $\iint_R x^2y\,dA$ over $R = [-1,4]\times[1,3]$." answer `{ type: 'number',
    value: '260/3' }`. Check: $\int_{-1}^4 x^2 dx = \frac{65}{3}$, $\int_1^3 y\,dy = 4$. Hints: (1) the integrand factors; (2)
    $\frac{64 + 1}{3}$. `generate`: monomials $x^ay^b$ on integer rectangles; answer with `calc.integrate2` and exact
    arithmetic.
11. `explain` **cp-fubini** — "Why can you integrate in either order over a rectangle?" Points: slicing by x or by y both add up
    the same volume (columns regrouped); on a rectangle the limits are constants either way; Fubini needs continuity on the
    rectangle; on other regions the limits change when you swap.
12. `scene` **summary-rect** — *What you have now.* Steps: (1) Riemann sums of columns. (2) Iterated integrals, either order on
    rectangles. (3) Boxes. Next: regions that aren't rectangles.

---

## 24. `double-general` — Double integrals over general regions (Workbook 4.2 · 18 min)

**Goals**
- Type I regions ($a\le x\le b$, $g_1(x)\le y\le g_2(x)$) and type II ($c\le y\le d$, $h_1(y)\le x\le h_2(y)$); describe a region
  with inequalities from its picture.
- Set up and evaluate; areas as $\iint_R 1\,dA$; volumes under surfaces over regions.
- Switch the order of integration by redrawing the region (including integrals impossible in one order), splitting when
  needed.

**Misconceptions:** swapping the d's without changing the limits; outer limits depending on the inner variable; limits
in the wrong place (lower curve on top); a circle region as one function.

**Beats**
1. `scene` **type-i** — *Vertical strips.* Stage: region between $y = x^2$ and $y = x$ on $[0,1]$; `region.strip(0.5, 'vertical')` with
   arrow "enters at $y = x^2$, exits at $y = x$" then `sweep()` from x = 0 to 1. Steps: (1) Draw a vertical strip: it enters the
   region on the bottom curve and leaves on the top curve. (2) Those curves are the inner limits, functions of x. (3) Sweep
   the strip across: x from zero to one, constant outer limits.
2. `scene` **type-i-eval** — *Evaluating it.* Stage: scratch: $\iint_R xy\,dA = \int_0^1\!\int_{x^2}^{x} xy\,dy\,dx = \int_0^1 \frac{x^3 -
   x^5}{2}\,dx = \frac1{24}$; then `region.switchTo` type II: $\int_0^1\!\int_y^{\sqrt y} xy\,dx\,dy = \frac1{24}$ ✓. Steps: (1) Inner
   integral in y. (2) One twenty-fourth. (3) Horizontal strips: x runs from the line $x = y$ to the parabola $x = \sqrt y$:
   same answer.
3. `scene` **triangle** — *A triangle.* Stage: triangle $(0,0), (1,0), (0,1)$; vertical strip $0 \le y \le 1 - x$;
   $\iint (x + y)\,dA = \frac13$. Steps: (1) The hypotenuse is $y = 1 - x$. (2) Integrate and get one third.
4. `try` **try-bounds** — figure: triangle $(0,0), (2,0), (2,4)$. "Which iterated integral is the volume under $z = x^2y$ above it?"
   answer `{ type: 'choice', value: 'a' }`. Choices: `a` $\int_0^2\!\int_0^{2x} x^2y\,dy\,dx$ ✓; `b` $\int_0^2\!\int_{2x}^{4}$ (why: "That's
   the triangle above the line: $(0,0), (0,4), (2,4)$."); `c` $\int_0^{2x}\!\int_0^2$ (why: "Outer limits must be constants."); `d`
   $\int_0^4\!\int_0^{y/2}$ (why: "For fixed y the strip runs from $x = y/2$ to $x = 2$."). Solution: value $\frac{64}{5}$.
5. `scene` **type-ii** — *When horizontal is easier.* Stage: region between $x = y^2$ and $x = y + 2$; vertical strips would need two
   formulas (strip changes at x = 1); horizontal strips: $-1 \le y \le 2$, $y^2 \le x \le y + 2$; area $\int_{-1}^2 (y + 2 - y^2)\,dy
   = \frac92$. Steps: (1) Vertical strips hit different curves on the left and right: you'd split. (2) Horizontal strips always
   run from the parabola to the line. (3) Intersections at y equals minus one and two; the area is nine halves.
6. `blanks` **fill-area** — "Area between $y = x^2$ and $y = 2x$: $\int_0^{\square}\!\int_{\square}^{\square} dy\,dx$" with typed blanks
   [number 2], [expr `x^2`, vars x], [expr `2x`, vars x]; "$= $" [number `4/3`].
7. `scene` **circle-region** — *Circles: two halves.* Stage: disk $x^2 + y^2 \le 4$; vertical strip from $-\sqrt{4 - x^2}$ to
   $\sqrt{4 - x^2}$; $\int_{-2}^2\!\int_{-\sqrt{4-x^2}}^{\sqrt{4-x^2}} f\,dy\,dx$; a polar preview card. Steps: (1) A circle isn't one
   function, but each vertical strip runs from the bottom half to the top half. (2) Those square roots are why polar
   coordinates will help.
8. `scene` **switch** — *Switching the order.* Stage: $\int_0^1\!\int_x^1 \sin(y^2)\,dy\,dx$: stamp "no antiderivative"; draw the region
   from the limits (strip from $y = x$ to $y = 1$, x from 0 to 1: the triangle above $y = x$); redraw with horizontal strips:
   $0\le x\le y$, $0\le y\le1$; $\int_0^1 y\sin(y^2)\,dy = \frac{1 - \cos1}{2}$. Steps: (1) $\sin(y^2)$ has no elementary
   antiderivative. (2) Read the region off the limits and draw it. (3) Describe it the other way: x from zero to y. (4) Now an
   extra y appears and u-substitution finishes: one minus cosine one, over two.
9. `try` **try-switch** — "Reverse the order: $\int_0^{16}\!\int_0^{x^{1/4}} f\,dy\,dx = $" answer `{ type: 'choice', value: 'a' }`.
   Choices: `a` $\int_0^2\!\int_{y^4}^{16} f\,dx\,dy$ ✓; `b` $\int_0^{x^{1/4}}\!\int_0^{16}$ (why: "Swapping the d's without redrawing
   leaves a variable in the outer limits."); `c` $\int_0^2\!\int_0^{y^4} f\,dx\,dy$ (why: "The region is to the right of the curve
   $x = y^4$, up to $x = 16$."); `d` $\int_0^{16}\!\int_{y^4}^{16}$ (why: "y only goes up to $16^{1/4} = 2$.").
10. `scene` **switch-split** — *A switch that needs two pieces.* Stage: $\int_0^1\!\int_y^{2-y} f\,dx\,dy$ drawn: triangle $(0,0), (2,0),
    (1,1)$; vertical strips change top at x = 1: $\int_0^1\!\int_0^x f\,dy\,dx + \int_1^2\!\int_0^{2-x} f\,dy\,dx$. Steps: (1) Draw the
    region from the limits. (2) Vertical strips hit the line $y = x$ on the left half and $y = 2 - x$ on the right. (3) So the
    other order needs two integrals.
11. `scene` **mistake-swap** — *The trap: swapping without drawing.* Stage: $\int_0^1\!\int_x^1 \to \int_x^1\!\int_0^1$ (yellow, struck); the
    leftover x in the outer limit rings red. Steps: (1) Here's the trap: trading the d's and keeping the limits. (2) The outer
    limits end up depending on a variable that's already been integrated away. Always redraw the region.
12. `workout` **wo-switch** **(generate)** — "Evaluate $\int_0^1\!\int_y^1 e^{x^2}\,dx\,dy$." answer `{ type: 'number', value: '(e-1)/2' }`.
    Hints: (1) draw the triangle $y \le x \le 1$; (2) in the other order the inner integral is $\int_0^x e^{x^2}dy = xe^{x^2}$.
    `generate`: templates $\int_0^a\!\int_{y^k}^{\ldots} g(x)\,dx\,dy$ where reversing gives $x^{?}g(x)$ with a clean substitution:
    $e^{x^2}$, $\sin(x^2)$, $\cos(x^3)$, $\sqrt{1 + x^3}$; answers exact.
13. `workout` **wo-setup** — "Set up (don't evaluate) $\iint_R f\,dA$ over the region bounded by $y = \sqrt{x}$, $y = 0$, $x = 4$ in both
    orders." answer `{ type: 'proof' }` (self-check rubric): (1) type I $\int_0^4\!\int_0^{\sqrt x} f\,dy\,dx$; (2) type II
    $\int_0^2\!\int_{y^2}^{4} f\,dx\,dy$; (3) a sketch with both strips. Hints: (1) $y = \sqrt x$ meets $x = 4$ at $y = 2$; (2) solved for x
    the curve is $x = y^2$. Check with $f = 1$: both give $\frac{16}{3}$.
14. `explain` **cp-switch** — "How do you reverse the order of integration of an iterated integral?" Points: read the inequalities off
    the limits; draw the region; describe it with strips in the other direction (new constant outer limits, inner limits as
    functions of the outer variable); split if the boundary formula changes.
15. `scene` **summary-general** — *What you have now.* Steps: (1) Strips give the limits. (2) Type I and type II. (3) Switch by
    redrawing. Next: triple integrals over solids.

---

## 25. `triple-general` — Triple integrals over general regions (Workbook 4.3 · 17 min)

**Goals**
- Set up $\iiint_E f\,dV$ by a vertical stick (z from bottom surface to top surface) over the shadow D, then a double integral
  over D.
- Tetrahedra from intercepts; solids bounded by planes, cylinders and paraboloids; volume $= \iiint_E 1\,dV$.
- Read a solid from given limits (shadow in another plane), rewrite in another order.

**Misconceptions:** a triple integral is a volume (only with integrand 1); limits in any order; using the solid's top as the
shadow; outer variables inside inner limits.

**Beats**
1. `scene` **stick-shadow** — *Stick, then shadow.* Stage: solid under $z = 3 - x - y$, above the floor, over the triangle $0\le y\le x$,
   $0\le x\le 1$ (first octant, $y = 0$, $y = x$, $x = 1$); a yellow stick `solid.stick(x, y)` enters at $z = 0$ and exits at $z = 3 - x - y$;
   the shadow `sp.region` lights on the floor; then 2D shadow with its vertical strip. Steps: (1) Push a vertical stick up
   through the solid: it enters on the bottom surface and leaves on the top. Those are the z limits. (2) The solid's shadow
   on the floor is the region D. (3) Describe D as you did in two dimensions. (4) Volume one.
2. `scene` **tetrahedron** — *A tetrahedron.* Stage: plane $3x + 8y + 4z = 24$ intercepts 8, 3, 6 (`sp.planeIntercepts`); stick from 0 to
   $\frac{24 - 3x - 8y}{4}$; shadow triangle under $3x + 8y = 24$; $V = 24$ (and $\frac16\cdot 8\cdot 3\cdot 6$). Steps: (1) The top is the
   plane solved for z. (2) The shadow is where the plane meets the floor: $3x + 8y = 24$. (3) The volume is twenty-four, a sixth
   of the box, as for any such corner.
3. `try` **try-triple-bounds** — "For the tetrahedron $x + y + z \le 1$ (first octant), the inner limits for z are:" answer
   `{ type: 'choice', value: 'a' }`. Choices: `a` $0 \le z \le 1 - x - y$ ✓; `b` $0 \le z \le 1$ (why: "That's the box, not the tetrahedron."),
   `c` $0 \le z \le 1 - x$ (why: "The top depends on y too."). Then a follow-up line in the solution: $\iiint x\,dV = \frac1{24}$.
4. `scene` **cylinder-solid** — *A solid with curved sides.* Stage: first-octant solid under $z = 9 - y^2$ between $x = 0$ and $x = 2$;
   stick $0\le z\le 9 - y^2$; shadow rectangle $0\le x\le2$, $0\le y\le3$; $V = 36$. Steps: (1) Missing x: the top is a parabolic
   cylinder. (2) The shadow is a rectangle. (3) Thirty-six.
5. `blanks` **fill-triple** — "$E = \{0\le x\le1,\ 0\le y\le 3x,\ 0\le z\le\sqrt{9 - y^2}\}$: $\iiint_E z\,dV = \int_0^1\!\int_0^{3x}$" [expr
   `(9 - y^2)/2`, vars y] "$dy\,dx = $" [number `45/8`].
6. `scene` **bounds-to-picture** — *From limits to a solid.* Stage: $\int_0^1\!\int_0^{\sqrt{1-y^2}}\!\int_0^{\sqrt{1-y^2-z^2}} f\,dx\,dz\,dy$:
   outer two give the shadow in the yz-plane (quarter disk), inner x from 0 to the sphere; the eighth of the unit ball builds.
   Steps: (1) The outer two limits describe a region in the plane of their variables: here y and z, a quarter disk. (2) The
   inner limit is the stick, along x, out to the sphere. (3) An eighth of a ball: volume pi over six.
7. `scene` **order-change-3d** — *Another order.* Stage: tetrahedron $x + y + z\le 1$ with sticks along x instead: $0\le x\le 1 - y - z$
   over the shadow in the yz-plane; both orders give $\frac16$. Steps: (1) Any of the six orders works if you redo the stick and
   shadow. (2) Same volume.
8. `try` **try-tetra-4pts** — "Volume of the tetrahedron with vertices $(0,0,0), (0,1,0), (1,1,0), (0,1,1)$:" answer `{ type: 'number',
   value: '1/6' }`. Hint: edges from $(0,1,0)$ are $\langle 0,-1,0\rangle$, $\langle 1,0,0\rangle$, $\langle 0,0,1\rangle$, mutually
   perpendicular with length 1. Solution: $\frac16|\det| = \frac16$; also as an iterated integral.
9. `scene` **mistake-not-volume** — *The trap: the integrand matters.* Stage: tetrahedron $x+y+z\le1$: $\iiint 1\,dV = \frac16$ vs
   $\iiint x\,dV = \frac1{24}$; stamp "not a volume". Steps: (1) Here's the trap: a triple integral of x isn't a volume. (2) It's
   the total of x over the solid; only the integrand one gives volume.
10. `workout` **wo-volume** **(generate)** — "Find the volume of the first-octant solid under the plane $2x + y + z = 4$." answer
    `{ type: 'number', value: '16/3' }`. Hints: (1) intercepts 2, 4, 4; (2) stick $0\le z\le 4 - 2x - y$ over the triangle
    $0\le y\le 4 - 2x$. `generate`: plane $ax + by + cz = d$ with integer intercepts $d/a$, $d/b$, $d/c$; volume
    $\frac{1}{6}\cdot$ product.
11. `explain` **cp-stick** — "Describe the stick-and-shadow method for setting up a triple integral." Points: pick the stick
    direction (usually z); find the surface where it enters and where it exits (inner limits); project the solid to get the
    shadow region; set up the double integral over the shadow with strips; outer limits constant.
12. `scene` **summary-triple** — *What you have now.* Steps: (1) Stick, shadow, strip. (2) Read solids from limits. Next: changing
    variables.

---

## 26. `change-variables` — Change of variables and the Jacobian (Workbook 4.4 · 17 min)

**Goals**
- A map $T(u,v) = (x(u,v), y(u,v))$ sends a simple region S to R; a small $du\,dv$ rectangle becomes a parallelogram of area
  $\left|\frac{\partial(x,y)}{\partial(u,v)}\right|du\,dv$.
- $\iint_R f\,dA = \iint_S f(T(u,v))\left|\det DT\right|du\,dv$; choosing u, v from the boundary; the reciprocal shortcut
  $\frac{\partial(x,y)}{\partial(u,v)} = 1\big/\frac{\partial(u,v)}{\partial(x,y)}$; 3D version.

**Misconceptions:** forgetting the absolute value; using $\frac{\partial(u,v)}{\partial(x,y)}$ instead of its reciprocal;
transforming the integrand but not the region; the Jacobian is "the derivative".

**Beats**
1. `scene` **warp** — *Straightening a region.* Stage: two planes: uv-square $[0,2]^2$ (left) and the xy-parallelogram bounded by
   $x + y = 0, 2$, $x - y = 0, 2$ (right); `p.applyMap` warps the uv-grid onto it. Steps: (1) The parallelogram is awkward in x
   and y, but its sides are $x + y$ constant and $x - y$ constant. (2) So call those u and v: the region becomes a square.
2. `scene` **jacobian-tile** — *How area stretches.* Stage: `p.tile([u0, v0], [du, dv]).jacobian(T)`: small square in uv, its image
   (tangent parallelogram spanned by $T_u\,du$, $T_v\,dv$); area ratio readout = $|\det DT|$. Card: Jacobian
   $\frac{\partial(x,y)}{\partial(u,v)} = \det\begin{bmatrix}x_u & x_v\\ y_u & y_v\end{bmatrix}$. Steps: (1) A tiny square maps to a tiny
   parallelogram. (2) Its sides are $T_u\,du$ and $T_v\,dv$, so its area is the absolute determinant times du dv. (3) That
   factor is the Jacobian, an area-stretch factor.
3. `scene` **cov-formula** — *The formula and the example.* Stage: card $\iint_R f\,dA = \iint_S f(T(u,v))\,|\det DT|\,du\,dv$; scratch:
   $u = x + y$, $v = x - y$; $\frac{\partial(u,v)}{\partial(x,y)} = \det\begin{bmatrix}1&1\\1&-1\end{bmatrix} = -2$ so $|\det DT| = \frac12$;
   $\iint_R (x+y)^2\,dA = \int_0^2\!\int_0^2 u^2\cdot\frac12\,du\,dv = \frac83$. Steps: (1) Three translations: the integrand, the region,
   and the area factor. (2) Here u and v are given in terms of x and y, so take the Jacobian of the inverse and flip it: one
   half. (3) Eight thirds.
4. `try` **try-jacobian** — "For $x = u + v$, $y = u - v$, $|\det DT| = $" answer `{ type: 'number', value: '2' }`. Choices-free. Hint:
   $\det\begin{bmatrix}1&1\\1&-1\end{bmatrix}$.
5. `scene` **ellipse** — *The area of an ellipse.* Stage: unit disk in uv maps to the ellipse $\frac{x^2}{a^2} + \frac{y^2}{b^2}\le1$ by
   $x = au$, $y = bv$; Jacobian ab; area $ab\cdot\pi$. Steps: (1) Stretch the unit disk by a and b. (2) Areas scale by ab. (3) Pi a b.
6. `blanks` **fill-cov** — "$R$: $1\le x+y\le3$, $-1\le x - y\le1$. $\iint_R (x+y)\,dA = \int_{-1}^{1}\!\int_1^3 u\cdot$" [number `1/2`]
   "$du\,dv = $" [number 4].
7. `scene` **nonlinear** — *A curved region.* Stage: first-quadrant region $1 \le xy \le 4$, $1 \le y/x \le 2$ (between two hyperbolas
   and two lines); $u = xy$, $v = y/x$: $\frac{\partial(u,v)}{\partial(x,y)} = \frac{2y}{x} = 2v$, so $dA = \frac{1}{2v}du\,dv$; area
   $\int_1^4\!\int_1^2\frac{1}{2v}\,dv\,du = \frac32\ln2$. Steps: (1) The boundaries say u is x y and v is y over x. (2) The inverse
   Jacobian is two v; flip it. (3) The area is three halves log two.
8. `scene` **mistake-reciprocal** — *The trap: the Jacobian upside down.* Stage: beat 3 with $|{-2}| = 2$ used directly (yellow): result
   $\frac{32}{3}$, four times too big; struck. Steps: (1) Here's the trap: using the Jacobian of u and v with respect to x and y. (2)
   The formula needs x and y with respect to u and v: its reciprocal. Off by a factor of four here.
9. `try` **try-cov-region** — "Using $x = u + v$, $y = u - v$, the triangle $x, y\ge0$, $x + y\le 4$ becomes:" answer
   `{ type: 'choice', value: 'a' }`. Choices: `a` $0\le u\le 2$, $-u\le v\le u$ ✓; `b` $0\le u\le4$, $0\le v\le4$ (why: "$u = \frac{x+y}{2}$ goes
   up to 2, and $x\ge0$, $y\ge0$ become $v\ge -u$, $v\le u$."); `c` the unit square. Solution: then $\iint (x+y)\,dA = \int_0^2\!\int_{-u}^u
   2u\cdot 2\,dv\,du = \frac{64}{3}$, matching the direct computation.
10. `scene` **jacobian-3d** — *Three dimensions.* Stage: card $dV = \left|\frac{\partial(x,y,z)}{\partial(u,v,w)}\right|du\,dv\,dw$; preview:
    cylindrical gives r, spherical gives $\rho^2\sin\varphi$ (computed in the next lectures). Steps: (1) Same story with a three by
    three determinant. (2) Polar's r and spherical's $\rho^2\sin\varphi$ are just Jacobians.
11. `workout` **wo-cov** **(generate)** — "For $T(u,v) = \left(\frac{u^2 - v^2}{2}, \frac{u + v^2}{2}\right)$ compute $DT$ and its determinant."
    answer `{ type: 'expr', value: 'u*v + v/2', vars: ['u','v'] }`. Hints: (1) $DT = \begin{bmatrix}u & -v\\ \tfrac12 & v\end{bmatrix}$;
    (2) $uv - (-v)(\tfrac12)$. `generate`: polynomial maps with small coefficients; determinant via `calc.jacobian`.
12. `explain` **cp-jacobian** — "Why does the change of variables formula include $|\det DT|$?" Points: a small rectangle du dv maps
    to (approximately) a parallelogram spanned by $T_u du$ and $T_v dv$; its area is $|T_u\times T_v|\,du\,dv = |\det DT|\,du\,dv$;
    the integral adds f times area; absolute value because area is positive.
13. `scene` **summary-cov** — *What you have now.* Steps: (1) Pick u, v from the boundary. (2) Integrand, region, Jacobian. (3)
    Reciprocal shortcut. Next: the most useful change of variables, polar.

---

## 27. `polar-cyl-integrals` — Integrals in polar and cylindrical coordinates (Workbook 4.5 · 16 min)

**Goals**
- $dA = r\,dr\,d\theta$ (geometrically and as a Jacobian); polar regions (disks, annuli, sectors, $r\le 2\cos\theta$).
- Convert Cartesian integrals to polar, including reading the region off Cartesian limits.
- Cylindrical $dV = r\,dz\,dr\,d\theta$ for solids with circular symmetry.

**Misconceptions:** dropping the r; θ always $0..2\pi$ and r always $0..R$; converting the integrand but not the limits; r in
cylindrical vs ρ in spherical.

**Beats**
1. `scene` **polar-tile** — *Why the extra r.* Stage: `p.polarGrid`; a `p.polarTile([r, θ], { dr, dtheta })` moves outward and grows;
   its sides $dr$ and $r\,d\theta$ labelled; area ≈ $r\,dr\,d\theta$; Jacobian card $\det\begin{bmatrix}\cos\theta & -r\sin\theta\\ \sin\theta &
   r\cos\theta\end{bmatrix} = r$. Steps: (1) A polar tile is a bit of a ring: radial side dr, arc side r d theta. (2) Farther out,
   the same dr and d theta give a bigger tile. (3) The Jacobian agrees: $dA = r\,dr\,d\theta$.
2. `scene` **disk-example** — *Over a disk.* Stage: $\iint_{x^2+y^2\le4}(x^2 + y^2)\,dA = \int_0^{2\pi}\!\int_0^2 r^2\cdot r\,dr\,d\theta = 8\pi$.
   Steps: (1) Integrand $r^2$, region r from zero to two, all the way around. (2) Don't forget the r. (3) Eight pi.
3. `scene` **quarter-annulus** — *A quarter annulus, and the missing r.* Stage: region $1\le r\le 2$, $0\le\theta\le\frac\pi2$; correct
   $\int_0^{\pi/2}\!\int_1^2 r^3\,dr\,d\theta = \frac{15\pi}{8} \approx 5.89$; wrong (no r) $\frac{7\pi}{6}\approx 3.67$ (yellow, 38% low).
   Steps: (1) A region painful in x and y is a rectangle in r and theta. (2) Fifteen pi over eight. (3) Here's the trap: drop the r
   and you get seven pi over six, wrong by a lot and looking perfectly reasonable.
4. `try` **try-gaussian** — "$\iint_{x^2+y^2\le4} e^{-(x^2+y^2)}\,dA = $" answer `{ type: 'number', value: 'pi(1 - e^(-4))' }`. Hint: the r
   makes $u = r^2$ work.
5. `scene` **off-center** — *A circle off the origin.* Stage: $\int_0^2\!\int_0^{\sqrt{2x - x^2}}\frac{1}{\sqrt{x^2+y^2}}\,dy\,dx$: region = upper
   half of $(x-1)^2 + y^2 = 1$, i.e. $r\le 2\cos\theta$, $0\le\theta\le\frac\pi2$; integral $\int_0^{\pi/2}\!\int_0^{2\cos\theta}\frac1r\,r\,dr\,d\theta = 2$.
   Steps: (1) Read the region: y from zero up to the circle through the origin. (2) In polar that circle is $r = 2\cos\theta$, and the
   upper half has theta from zero to pi over two. (3) The r cancels the one over r: the answer is two.
6. `blanks` **fill-polar-limits** — "$\int_{-1}^1\!\int_0^{\sqrt{1-x^2}} f\,dy\,dx = \int_0^{\square}\!\int_0^{\square} f\,r\,dr\,d\theta$:" [number `pi`],
   [number 1].
7. `scene` **cylindrical-volume** — *Solids in cylindrical coordinates.* Stage: `space3d`: between $z = x^2 + y^2$ and $z = 2 - x^2 - y^2$;
   they meet at $r = 1$; stick $r^2\le z\le 2 - r^2$; `sp.cylWedge` element with $dV = r\,dz\,dr\,d\theta$; $V = \pi$. Steps: (1) Bowl below,
   dome above, meeting where $r^2 = 2 - r^2$: r equals one. (2) Stick from bowl to dome, shadow the unit disk. (3) $dV = r\,dz\,dr\,d\theta$;
   the volume is pi.
8. `scene` **cyl-example-2** — *An integrand that loves cylindrical.* Stage: same solid, $\iiint (x^2 + y^2)^{3/2}\,dV = 2\pi\int_0^1 r^3(2 -
   2r^2)\,r\,dr = \frac{8\pi}{35}$. Steps: (1) $(x^2+y^2)^{3/2}$ is r cubed. (2) Times the r from dV. (3) Eight pi over thirty-five.
9. `try` **try-sphere-cyl** — "Volume inside $x^2 + y^2 + z^2 = 16$ and outside $x^2 + y^2 = 4$:" answer `{ type: 'number',
   value: '32sqrt(3)pi' }`. Hint: $\int_0^{2\pi}\!\int_2^4 2\sqrt{16 - r^2}\,r\,dr\,d\theta$.
10. `scene` **mistake-limits** — *The trap: always 0 to 2π.* Stage: beat 5's region with θ from 0 to $2\pi$ and r from 0 to 2 (a full disk,
    yellow) vs the true half-circle. Steps: (1) Here's the trap: default limits. (2) Draw the region; let the picture choose the
    limits.
11. `workout` **wo-polar** **(generate)** — "Evaluate $\iint_R xy\,dA$ over the unit disk, then over the first-quadrant quarter of it."
    answer `{ type: 'vector', value: ['0', '1/8'] }`. Hints: (1) $xy = r^2\cos\theta\sin\theta$; (2) $\int_0^{\pi/2}\cos\theta\sin\theta\,d\theta =
    \frac12$, $\int_0^1 r^3 dr = \frac14$. `generate`: integrands $x^2 + y^2$, $(x^2+y^2)^k$, $e^{-(x^2+y^2)}$, $y$, $xy$ over disks/annuli/sectors
    with clean answers.
12. `explain` **cp-polar** — "Where does the r in $dA = r\,dr\,d\theta$ come from?" Points: polar tile has sides dr and $r\,d\theta$ (arc
    length); area ≈ product; equivalently the Jacobian of $x = r\cos\theta$, $y = r\sin\theta$ is r; tiles farther out are bigger.
13. `scene` **summary-polar-int** — *What you have now.* Steps: (1) $dA = r\,dr\,d\theta$. (2) Read regions in polar. (3) Cylindrical
    $dV$. Next: spherical.

---

## 28. `spherical-integrals` — Integrals in spherical coordinates (Workbook 4.6 · 15 min)

**Goals**
- $dV = \rho^2\sin\varphi\,d\rho\,d\varphi\,d\theta$ from the spherical box (edges $d\rho$, $\rho\,d\varphi$, $\rho\sin\varphi\,d\theta$).
- Balls, shells, cones ("ice-cream cones"), spheres through the origin ($\rho\le 2\cos\varphi$); centroid of a hemisphere.
- Choose cylindrical vs spherical.

**Misconceptions:** φ up to $2\pi$; forgetting $\sin\varphi$; swapping θ and φ limits; spherical whenever a sphere appears.

**Beats**
1. `scene` **sph-element** — *Where ρ² sin φ comes from.* Stage: `space3d` `sp.sphWedge({ rho, theta, phi, drho, dtheta, dphi, labels: true })` with labelled edges; the
   latitude circle of radius $\rho\sin\varphi$ drawn; φ slides toward the pole and the θ-edge shrinks (the lab's centrepiece).
   Steps: (1) A spherical box has a radial edge $d\rho$. (2) Moving phi traces an arc of radius rho: $\rho\,d\varphi$. (3) Moving
   theta traces a circle of latitude of radius $\rho\sin\varphi$: $\rho\sin\varphi\,d\theta$. (4) Multiply: $\rho^2\sin\varphi$.
2. `scene` **ball** — *The volume of a ball.* Stage: $\int_0^{2\pi}\!\int_0^\pi\!\int_0^R\rho^2\sin\varphi\,d\rho\,d\varphi\,d\theta = 2\pi\cdot2\cdot\frac{R^3}{3}$;
   card $\frac43\pi R^3$. Steps: (1) Rho up to R, phi from zero to pi, theta all around. (2) The integral splits into three factors.
   (3) Four thirds pi R cubed.
3. `scene` **shell** — *A shell with a radial integrand.* Stage: between $\rho = 1$ and $\rho = 2$, $\iiint\sqrt{x^2+y^2+z^2}\,dV = \int\!\int\!\int
   \rho\cdot\rho^2\sin\varphi = 2\pi\cdot2\cdot\frac{15}{4} = 15\pi$. Steps: (1) The integrand is just rho. (2) Fifteen pi.
4. `try` **try-sph-limits** — "The solid above the cone $z = \sqrt{x^2+y^2}$ and inside $x^2 + y^2 + z^2 = 1$ has:" answer
   `{ type: 'choice', value: 'a' }`. Choices: `a` $0\le\rho\le1$, $0\le\varphi\le\frac\pi4$, $0\le\theta\le2\pi$ ✓; `b` $\frac\pi4\le\varphi\le\pi$ (why:
   "That's below the cone."); `c` $0\le\varphi\le\frac\pi2$ (why: "That's the whole upper half-ball."); `d` $0\le\theta\le\frac\pi4$ (why: "The
   cone restricts phi, not theta.").
5. `scene` **ice-cream** — *An ice-cream cone.* Stage: the solid of beat 4 builds; $V = \frac{2\pi}{3}\left(1 - \frac{\sqrt2}{2}\right) =
   \frac{\pi(2 - \sqrt2)}{3}$. Then variation: under $z = \sqrt{8 - x^2 - y^2}$ above the cone: $\rho\le 2\sqrt2$:
   $\frac{32\pi(\sqrt2 - 1)}{3}$. Steps: (1) The cone is phi equals pi over four. (2) Integrate: two pi over three times one minus
   root two over two. (3) Same shape, radius two root two.
6. `blanks` **fill-sph-int** — "The solid inside $\rho\le3$ with $0\le\varphi\le\frac\pi3$ has volume $\int_0^{2\pi}\!\int_0^{\pi/3}\!\int_0^3
   \rho^2\sin\varphi\,d\rho\,d\varphi\,d\theta = $" [number `9pi`]. Solution: $9\cdot\left(1 - \frac12\right)\cdot 2\pi$.
7. `scene` **centroid** — *Center of mass of a hemisphere.* Stage: upper hemisphere radius R; $\iiint z\,dV = \frac{\pi R^4}{4}$; volume
   $\frac23\pi R^3$; $\bar z = \frac{3R}{8}$ marked. Steps: (1) The balance height is the average of z. (2) $z = \rho\cos\varphi$; the
   integral is pi R to the fourth over four. (3) Divide by the volume: three eighths of R.
8. `scene` **off-origin-sphere** — *A sphere through the origin.* Stage: $\rho\le2\cos\varphi$, $0\le\varphi\le\frac\pi2$ (ball of radius 1 centered
   $(0,0,1)$); volume integral gives $\frac{4\pi}{3}$ ✓. Steps: (1) From the conversions lecture: this sphere is $\rho = 2\cos\varphi$.
   (2) Rho runs from zero to the sphere; phi only to pi over two. (3) Four pi over three, as it must.
9. `scene` **mistake-sin** — *The trap: losing sin φ.* Stage: ball volume without $\sin\varphi$: $2\pi\cdot\pi\cdot\frac{R^3}{3}$ (yellow) vs
   $\frac43\pi R^3$. Steps: (1) Here's the trap: drop the sine and the ball's volume comes out two pi squared over three R cubed.
   (2) The sine is the shrinking of latitude circles near the poles.
10. `try` **try-which-coords** — "Volume in the first octant inside $x^2+y^2+z^2 = 4$ and outside $x^2 + y^2 = 1$. Best coordinates and
    value?" answer `{ type: 'number', value: 'sqrt(3)pi/2' }`. Hint: cylindrical: $\int_0^{\pi/2}\!\int_1^2\sqrt{4 - r^2}\,r\,dr\,d\theta$.
11. `workout` **wo-spherical** **(generate)** — "Evaluate $\iiint_E z\,dV$ over the upper unit hemisphere." answer `{ type: 'number',
    value: 'pi/4' }`. Hints: (1) $z = \rho\cos\varphi$; (2) $\int_0^{\pi/2}\cos\varphi\sin\varphi\,d\varphi = \frac12$. `generate`: integrands
    1, ρ, z, $x^2 + y^2$ over balls/shells/cones with φ-limit in {π/6, π/4, π/3, π/2}.
12. `explain` **cp-spherical** — "Explain each factor in $\rho^2\sin\varphi\,d\rho\,d\varphi\,d\theta$." Points: $d\rho$ radial edge; $\rho\,d\varphi$
    arc of a circle of radius ρ; $\rho\sin\varphi\,d\theta$ arc of the latitude circle of radius $\rho\sin\varphi$; product = volume of the
    small spherical box.
13. `scene` **summary-sph-int** — *What you have now.* Steps: (1) $\rho^2\sin\varphi$. (2) Cones are φ-limits. (3) Pick coordinates
    by the boundaries. Next: review, then surfaces.

---

## 29. `review-2` — Review: optimization and multiple integrals (Workbook 3.5–4.6 · 16 min)

**Goals:** consolidate 3.5–4.6 (his Exam 3 range): global extrema, Lagrange (one and two constraints), iterated integrals,
switching order, triple-integral setup, change of variables, polar/cylindrical/spherical.

**Beats**
1. `scene` **review2-map** — *What's on the exam.* Stage: thumbnails: constraint curve with tangent contour, region with strip,
   solid with stick, warped tile, polar tile, spherical wedge. Steps: (1) Optimization on regions and constraints. (2) Setting up
   integrals is most of the work: pictures first.
2. `try` **r2-ball-extrema** — "Absolute max of $f = 2x + y + z$ on $x^2 + y^2 + z^2\le6$:" answer `{ type: 'number', value: '6' }`. Hint:
   no interior critical points (∇f is constant); on the sphere, Lagrange. Solution: $(x,y,z)\parallel\langle 2,1,1\rangle$ with length
   $\sqrt6$: $(2,1,1)$, $f = 6$; min −6 at $(-2,-1,-1)$.
3. `try` **r2-lagrange** — "Max of $f = x + 2y$ on $x^2 + y^2 = 5$:" answer `{ type: 'number', value: '5' }`. Solution: $(1,2)$.
4. `try` **r2-tf** (multi) — "Select ALL true statements." answer `{ type: 'multi', value: ['a', 'c', 'd', 'e'] }`. Choices: `a` "an
   absolute extremum of a continuous f on a closed bounded region may occur in the interior or on the boundary" ✓; `b` "the
   largest interior critical value is the absolute max" (why: "Boundary values can be larger."); `c` "a differentiable f with an
   absolute extremum at an interior point has $\nabla f = \vec 0$ there" ✓; `d` "no interior critical points ⇒ both extrema on the
   boundary" ✓; `e` "at a constrained extremum, $\nabla f$ is perpendicular to every tangent vector of the constraint curve" ✓; `f`
   "every absolute extremum must occur in the interior" (why: "The max in r2-ball-extrema is on the sphere.").
5. `try` **r2-iterated** — "$\int_0^3\!\int_1^2 x^2y\,dx\,dy = $" answer `{ type: 'number', value: '21/2' }`.
6. `try` **r2-switch** — "$\int_0^1\!\int_{\sqrt y}^1 e^{x^3}\,dx\,dy = $" answer `{ type: 'number', value: '(e-1)/3' }`. Hint: reverse:
   $0\le y\le x^2$.
7. `scene` **review2-solids** — *Sticks and shadows again.* Stage: the cylinder $x^2 + y^2 = 4$ cut by $z = 0$ and $y + z = 3$ with a stick;
   then a cone-and-sphere solid. Steps: (1) Stick from the floor to the slanted plane. (2) Shadow a disk: polar.
8. `try` **r2-cyl-volume** — "Volume inside $x^2+y^2 = 4$, above $z = 0$, below $y + z = 3$:" answer `{ type: 'number', value: '12pi' }`.
   Solution: $\int_0^{2\pi}\!\int_0^2 (3 - r\sin\theta)\,r\,dr\,d\theta$; the $\sin\theta$ term integrates to 0.
9. `try` **r2-tetra** — "Volume of the first-octant tetrahedron under $3x + 8y + 4z = 24$:" answer `{ type: 'number', value: '24' }`.
10. `try` **r2-spherical** — "Volume inside $\rho\le3$ with $0\le\varphi\le\frac\pi3$:" answer `{ type: 'number', value: '9pi' }`.
11. `try` **r2-jacobian** — "$T(u,v) = \left(\frac{u^2-v^2}{2}, \frac{u+v^2}{2}\right)$: the area factor is" answer `{ type: 'choice',
    value: 'a' }`; choices `a` $|uv + \frac v2|$ ✓, `b` $uv + \frac v2$ (why: "Area factors take the absolute value."), `c` $|u^2 + v^2|$.
12. `blanks` **r2-polar-convert** — "$\int_{-2}^2\!\int_{-\sqrt{4-x^2}}^{\sqrt{4-x^2}}\!\int_{\sqrt{x^2+y^2}}^{2}(x^2+y^2)\,dz\,dy\,dx$ in cylindrical:
    $\int_0^{2\pi}\!\int_0^2\!\int_{\square}^{2}$" [expr `r`, vars r] "$\square\,dz\,dr\,d\theta$" [expr `r^3`, vars r]. Solution: integrand $r^2$
    times the Jacobian r; the cone $z = r$ is the bottom.
13. `workout` **r2-written-cov** (written problem) — "Evaluate $\iint_R (x + y)\,dA$, $R = \{x\ge0, y\ge0, x+y\le4\}$, using
    $x = u + v$, $y = u - v$. Give the transformed region in both orders." answer `{ type: 'number', value: '64/3' }`. Solution:
    $|\det DT| = 2$; region $0\le u\le2$, $-u\le v\le u$ (or $-2\le v\le2$, $|v|\le u\le2$); $\int_0^2\!\int_{-u}^u 4u\,dv\,du = \frac{64}{3}$; check
    directly in x, y.
14. `workout` **r2-written-global** (written problem) — "Global extrema of $f = x^2 + y^2 - 2x - 4y$ on $[0,3]^2$." answer
    `{ type: 'vector', value: ['3', '-5'] }` (max, min). Solution table from `global-extrema` beat 5.
15. `explain` **cp-review2** — "How do you decide between Cartesian, polar/cylindrical, and spherical coordinates for an integral?"
    Points: look at the boundaries (planes → Cartesian; circles/cylinders around the z-axis → polar/cylindrical; spheres and cones
    about the origin → spherical); look at the integrand ($x^2+y^2$ → r²; $x^2+y^2+z^2$ → ρ²); include the right Jacobian.
16. `scene` **summary-review2** — *Where you stand.* Steps: (1) Bank anything you skipped. (2) Next: integrals over surfaces.

---

## 30. `surface-integrals` — Surface area and surface integrals (Workbook 4.7 · 17 min)

**Goals**
- $dS = |\Phi_u\times\Phi_v|\,du\,dv$ (the surface analogue of $ds = |\vec r\,'|\,dt$); area $= \iint_S 1\,dS$.
- Standard $|\vec N|$: graph $z = g(x,y)$: $\sqrt{1 + g_x^2 + g_y^2}$; sphere radius R: $R^2\sin\varphi$; cylinder radius R: R.
- Scalar surface integrals $\iint_S f\,dS = \iint_D f(\Phi(u,v))\,|\Phi_u\times\Phi_v|\,du\,dv$ (mass of a sheet); independent of
  orientation.

**Misconceptions:** forgetting $|\vec N|$; using $\vec N$ itself (that's flux); integrating over the surface as if it were its
shadow; area of a graph = area of its shadow.

**Beats**
1. `scene` **patch-area** — *How big is a little patch?* Stage: paraboloid $\Phi = \langle u, v, u^2 + v^2\rangle$; a `patch(u0, u0+du, v0,
   v0+dv)` highlighted; its tangent parallelogram spanned by $\Phi_u\,du$ (orange) and $\Phi_v\,dv$ (teal); area
   $|\Phi_u\times\Phi_v|\,du\,dv$; the patch's shadow on the floor is smaller. Steps: (1) A tiny rectangle in the parameter domain
   becomes a tiny curved patch. (2) It's nearly the parallelogram spanned by $\Phi_u\,du$ and $\Phi_v\,dv$. (3) So
   $dS = |\Phi_u\times\Phi_v|\,du\,dv$: the same idea as $ds = |\vec r\,'|\,dt$.
2. `scene` **sphere-area** — *The area of a sphere.* Stage: sphere radius R in $(\varphi,\theta)$; $|\Phi_\varphi\times\Phi_\theta| = R^2\sin\varphi$;
   $\int_0^{2\pi}\!\int_0^\pi R^2\sin\varphi\,d\varphi\,d\theta = 4\pi R^2$. Steps: (1) For the sphere, the normal has length $R^2\sin\varphi$.
   (2) Integrate: four pi R squared.
3. `scene` **paraboloid-area** — *A paraboloid's area.* Stage: $z = x^2 + y^2$ below $z = 2$; $\vec N = \langle -2x, -2y, 1\rangle$,
   $|\vec N| = \sqrt{1 + 4r^2}$; polar: $\int_0^{2\pi}\!\int_0^{\sqrt2}\sqrt{1 + 4r^2}\,r\,dr\,d\theta = \frac{\pi}{6}(27 - 1) = \frac{13\pi}{3}$; the
   shadow disk's area $2\pi$ shown for contrast. Steps: (1) For a graph, $|\vec N| = \sqrt{1 + g_x^2 + g_y^2}$. (2) Polar coordinates,
   with $u = 1 + 4r^2$. (3) Thirteen pi over three, more than the shadow's two pi because the surface tilts.
4. `try` **try-cone-area** — "Area of the cone $z = \sqrt{x^2+y^2}$ for $0\le z\le2$:" answer `{ type: 'number', value: '4sqrt(2)pi' }`.
   Hint: $\sqrt{1 + g_x^2 + g_y^2} = \sqrt2$; the shadow is a disk of radius 2.
5. `scene` **scalar-integral** — *Integrating a function over a surface.* Stage: upper unit hemisphere colored by $f = z$; card
   $\iint_S f\,dS = \iint_D f(\Phi)\,|\Phi_u\times\Phi_v|\,du\,dv$; $\int_0^{2\pi}\!\int_0^{\pi/2}\cos\varphi\sin\varphi\,d\varphi\,d\theta = \pi$. Steps: (1)
   Weight each patch by f: mass of a sheet with density f. (2) On the hemisphere, $f = \cos\varphi$ and $dS = \sin\varphi\,d\varphi\,d\theta$.
   (3) Pi.
6. `scene` **cylinder-integral** — *On a cylinder.* Stage: cylinder $x^2+y^2 = 4$, $0\le z\le3$, $\Phi = \langle 2\cos\theta, 2\sin\theta, z\rangle$,
   $|\vec N| = 2$; $\iint_S (x^2 + y^2)\,dS = \int_0^{2\pi}\!\int_0^3 4\cdot2\,dz\,d\theta = 48\pi$. Steps: (1) On the cylinder $x^2+y^2$ is four.
   (2) The normal has length two. (3) Forty-eight pi.
7. `blanks` **fill-ds** — "For $\Phi(u,v) = \langle u, v, 3 - u - v\rangle$, $|\Phi_u\times\Phi_v| = $" [number `sqrt(3)`]; "the area over the unit square is"
   [number `sqrt(3)`].
8. `scene` **mistake-shadow** — *The trap: integrating over the shadow.* Stage: beat 3 computed as the shadow's area $2\pi$ (yellow) vs
   $\frac{13\pi}{3}$. Steps: (1) Here's the trap: forgetting $|\vec N|$, which secretly computes the shadow. (2) The tilt factor is the
   whole point.
9. `try` **try-orientation** — "If you replace $\vec N$ by $-\vec N$ (opposite orientation), $\iint_S f\,dS$:" answer `{ type: 'choice',
   value: 'same' }`. Choices `same` ✓ (why: "dS uses the length $|\vec N|$."), `negates` (why: "That happens for flux, next chapter.").
10. `workout` **wo-surface-area** **(generate)** — "Find the area of the part of the plane $2x + 2y + z = 8$ above the triangle $x, y\ge0$,
    $x + y\le 2$." answer `{ type: 'number', value: '6' }`. Work: $|\vec N| = \sqrt{1 + 4 + 4} = 3$, shadow area 2, area 6. Hints: (1)
    $z = 8 - 2x - 2y$; (2) the factor is constant for a plane. `generate`: planes $z = c - ax - by$ with $(a, b)\in\{(2,2), (4,8), (8,4)\}$
    (so $\sqrt{1 + a^2 + b^2}$ is 3 or 9) over integer rectangles or right triangles.
11. `explain` **cp-ds** — "Why does $dS = |\Phi_u\times\Phi_v|\,du\,dv$?" Points: Φ maps a small du dv rectangle to a small patch;
    patch ≈ parallelogram with sides $\Phi_u du$, $\Phi_v dv$; area of a parallelogram = magnitude of cross product; analogous to
    $ds = |\vec r\,'|dt$.
12. `scene` **summary-surface** — *What you have now.* Steps: (1) $dS = |\vec N|\,du\,dv$. (2) Areas of spheres, cylinders, graphs. (3)
    $\iint f\,dS$. Chapter 4 complete; next: vector fields.

---

# Unit 5 · Vector calculus

## 31. `vector-fields` — Vector fields, curl, and divergence (Workbook 5.1 · 18 min)

**Goals**
- Sketch and read vector fields $\vec F : \mathbb{R}^n\to\mathbb{R}^n$; flow lines; gradient fields $\nabla f$ and their relation to
  contour maps.
- $\operatorname{curl}\vec F = \nabla\times\vec F = \langle R_y - Q_z, P_z - R_x, Q_x - P_y\rangle$ (spin: axis and rate; scalar curl $Q_x - P_y$
  in 2D); $\operatorname{div}\vec F = P_x + Q_y + R_z$ (spread: source/sink).
- Identities $\nabla\times(\nabla f) = \vec 0$, $\nabla\cdot(\nabla\times\vec F) = 0$.

**Misconceptions:** curl measures whether field lines are circles (a shear with straight lines has curl); curl is a scalar in
3D; divergence uses cross partials; div/curl of a scalar.

**Beats**
1. `scene` **arrows-everywhere** — *An arrow at every point.* Stage: `p.vectorField` of $\langle -y, x\rangle$ (rotation), morph
   (`setField`) to $\langle x, y\rangle$ (radial), to $\langle 1, 0\rangle$ (uniform), to $\langle y, 0\rangle$ (shear). Steps: (1) A vector
   field attaches an arrow to every point: wind, current, force. (2) To sketch one, evaluate at a grid of points: at one, zero,
   the rotation field gives zero, one. (3) Four shapes to remember: rotation, radial, uniform, shear.
2. `scene` **flow-lines** — *Flow lines.* Stage: `p.flow` particles drifting in $\langle -y, x\rangle$ (circles) and $\langle x, y\rangle$
   (rays out); `p.streamlines`. Steps: (1) Drop a cork in the current: its path is a flow line, tangent to the arrows everywhere.
   (2) The rotation field's flow lines are circles; the radial field's are rays.
3. `try` **try-match-field** — figure: four small quivers A–D. "Which is $\vec F = \langle y, -x\rangle$?" answer `{ type: 'choice',
   value: 'cw' }`. Choices: `ccw` rotation (why: "At $(1,0)$, $\langle y,-x\rangle = \langle 0,-1\rangle$ points down: clockwise."), `cw` ✓,
   `radial`, `shear`. Hint: evaluate at $(1,0)$ and $(0,1)$.
4. `scene` **gradient-fields** — *Gradient fields.* Stage: contour map of $f = x^2 - y^2$ with `p.gradientField` overlaid
   ($\langle 2x, -2y\rangle$); arrows cross contours at right angles, point uphill. Steps: (1) A gradient field is $\nabla f$ drawn
   everywhere: f is called a potential. (2) Its arrows cross the level curves of f at right angles and point uphill. (3) Fields
   that are gradients are called conservative; we'll test for that next lecture.
5. `scene` **curl-paddle** — *Curl: does a paddle wheel spin?* Stage: `p.paddle` at points of $\langle -y, x\rangle$ (spins CCW everywhere,
   same rate), $\langle x, y\rangle$ (doesn't spin), then the shear $\langle y, 0\rangle$: wheel spins clockwise although every arrow is
   horizontal. Scalar curl $Q_x - P_y$: 2, 0, −1. Steps: (1) Put a tiny paddle wheel in the flow. (2) The rotation field spins it
   counterclockwise; its curl is two. (3) Here's the surprise: the shear's arrows are all straight, but the top of the wheel is
   pushed harder than the bottom, so it spins clockwise. Curl minus one.
6. `scene` **curl-3d** — *Curl in three dimensions.* Stage: card: $\operatorname{curl}\vec F = \begin{vmatrix}\hat\imath&\hat\jmath&\hat k\\
   \partial_x&\partial_y&\partial_z\\ P&Q&R\end{vmatrix}$; example $\vec F = \langle xy, yz, xz\rangle$: $\langle 0 - y, 0 - z, 0 - x\rangle =
   \langle -y, -z, -x\rangle$ with the middle sign highlighted; `sp.paddle` in 3D for $\langle -y, x, 0\rangle$: axis along $\hat k$, curl
   $\langle 0,0,2\rangle$. Steps: (1) Curl is a cross product with del. (2) Its direction is the axis the wheel spins around, by the
   right hand; its length, how fast. (3) Watch the middle component: $P_z - R_x$.
7. `blanks` **fill-curl** — "$\operatorname{curl}\langle x^2z, -2xy, yz\rangle = $" [vector `['z','x^2','-2y']`, vars x, y, z]. Solution: $R_y - Q_z = z - 0$,
   $P_z - R_x = x^2 - 0$, $Q_x - P_y = -2y - 0$.
8. `scene` **divergence** — *Divergence: spreading out.* Stage: `p.divMarker` rings in $\langle x, y\rangle$ (expanding: source),
   $\langle -x, -y\rangle$ (sink), $\langle -y, x\rangle$ (ring rotates without changing area: div 0); card $\nabla\cdot\vec F = P_x + Q_y + R_z$;
   $\nabla\cdot\langle x,y,z\rangle = 3$, $\nabla\cdot\langle xy, yz, xz\rangle = y + z + x$. Steps: (1) Divergence measures net outflow per unit
   volume. (2) Each component differentiated by its own variable, then added: a scalar. (3) The radial field is a source with
   divergence three; the rotation field only spins, divergence zero.
9. `try` **try-div-curl** (multi) — "For $\vec F = \langle x, y, z\rangle$, select ALL true." answer `{ type: 'multi', value: ['div3',
   'curl0'] }`. Choices: `div3` "$\operatorname{div}\vec F = 3$" ✓; `curl0` "$\operatorname{curl}\vec F = \vec 0$" ✓; `divvec` "$\operatorname{div}\vec F =
   \langle 1,1,1\rangle$" (why: "Divergence is a scalar: one plus one plus one."); `curl3` "$\operatorname{curl}\vec F = 3$" (why: "Curl is a vector, and
   here every cross partial is zero.").
10. `scene` **identities** — *Two identities.* Stage: $\nabla\times(\nabla f) = \vec 0$: components $f_{zy} - f_{yz}$ etc. cancel by Clairaut
    (pairs flash); $\nabla\cdot(\nabla\times\vec F) = 0$ similarly. Steps: (1) The curl of a gradient is zero: mixed partials cancel in
    pairs. Gradient fields don't spin. (2) The divergence of a curl is zero too.
11. `scene` **mistake-scalar** — *The trap: vectors vs scalars.* Stage: "$\nabla\cdot f$" and "$\nabla\times(\nabla\cdot\vec F)$" stamped
    "meaningless"; table: grad: scalar → vector; curl: vector → vector; div: vector → scalar. Steps: (1) Here's the trap: mixing up
    what each operation eats and returns. (2) Gradient takes a function, curl and divergence take fields; only curl returns a
    field.
12. `workout` **wo-curl-div** **(generate)** — "For $\vec F = \langle yz, xz + 2y, xy\rangle$ find curl and div." answer
    `{ type: 'vector', value: ['0','0','0'] }` (curl; div $= 2$ in the solution). Hints: (1) middle component $P_z - R_x = y - y$; (2)
    div: $0 + 2 + 0$. `generate`: polynomial fields with small monomials; answers via `expr` differentiation.
13. `explain` **cp-curl** — "What does curl measure, and why can a field with straight-line arrows have nonzero curl?" Points: curl
    measures local rotation (a paddle wheel's spin axis and rate); it compares how the field changes across a point (e.g. $Q_x - P_y$);
    in a shear, speeds differ on the two sides, so the wheel turns; circular flow lines aren't required.
14. `scene` **summary-fields** — *What you have now.* Steps: (1) Fields, flow lines, gradient fields. (2) Curl = spin, div = spread.
    Next: work along a path.

---

## 32. `work` — Vector line integrals and work (Workbook 5.2 · 16 min)

**Goals**
- Work $\int_C\vec F\cdot d\vec r = \int_a^b\vec F(\vec r(t))\cdot\vec r\,'(t)\,dt = \int_C\vec F\cdot\hat T\,ds$; component form
  $\int_C P\,dx + Q\,dy\,(+R\,dz)$.
- Compute along segments, arcs, graphs and piecewise paths; reversing orientation flips the sign; independent of the
  parametrization's speed.
- Circulation $\oint_C$ around closed curves; path dependence in general.

**Misconceptions:** including $|\vec r\,'|$; plugging the path into only some slots; orientation doesn't matter; work is the
length weighted by $|\vec F|$.

**Beats**
1. `scene` **walker** — *Pushing along the path.* Stage: `p.walker(F, r, { plot: true })` with $\vec F = \langle -y, x\rangle$ on the unit
   circle: at the walker, $\vec F$ (blue) and $\vec r\,'$ (green), their dot product readout, running area on a side plot ($\equiv 1$,
   total $2\pi$). Steps: (1) Work adds up the part of the force along the direction you move. (2) At each instant that's
   $\vec F(\vec r(t))\cdot\vec r\,'(t)$. (3) Here the field always pushes along the circle: the integrand is one, the work two pi.
2. `scene` **work-formula** — *The recipe.* Stage: card $\int_C\vec F\cdot d\vec r = \int_a^b\vec F(\vec r(t))\cdot\vec r\,'(t)\,dt$; four steps
   (parametrize; substitute into every slot of F; dot with $\vec r\,'$; integrate). Steps: (1) Parametrize the path. (2) Plug x of t
   and y of t into F, everywhere. (3) Dot with the velocity. (4) Integrate in t. No $|\vec r\,'|$ here: the velocity already carries it.
3. `scene` **two-paths** — *Same endpoints, different work.* Stage: $\vec F = \langle y^2, x\rangle$; path 1: segment $\langle t, t\rangle$:
   $\int_0^1 (t^2 + t)\,dt = \frac56$; path 2: parabola $\langle t, t^2\rangle$: $\int_0^1 (t^4 + 2t^2)\,dt = \frac{13}{15}$; both walkers. Steps:
   (1) Along the segment: five sixths. (2) Along the parabola: thirteen fifteenths. (3) Same start and finish, different work: for
   most fields the path matters.
4. `try` **try-work** — "$\int_C x^2\,dx + xy\,dy$ along the segment from $(0,0)$ to $(1,2)$:" answer `{ type: 'number', value: '5/3' }`.
   Hint: $x = t$, $y = 2t$, $dx = dt$, $dy = 2\,dt$.
5. `scene` **reverse** — *Turn around, change sign.* Stage: path 1 reversed $\langle 1 - t, 1 - t\rangle$: $-\frac56$; arrows on the curve flip.
   Card $\int_{-C} = -\int_C$. Steps: (1) Walk the same segment backward: the velocity flips, so every dot product flips. (2) Minus
   five sixths. Unlike $\int_C f\,ds$, orientation matters here.
6. `scene` **helix-work** — *Work in space.* Stage: helix $\langle\cos t, \sin t, t\rangle$, $0\le t\le 2\pi$, $\vec F = \langle y, z, x\rangle$; integrand
   $-\sin^2t + t\cos t + \cos t$; total $-\pi$. Steps: (1) Substitute: F becomes sine t, t, cosine t. (2) Dot with the velocity.
   (3) The last two pieces integrate to zero over a full turn; the work is minus pi.
7. `blanks` **fill-work** — "For $\vec F = \langle -y, x\rangle$ around the unit circle counterclockwise: $\vec F(\vec r(t))\cdot\vec r\,'(t) = $" [number 1];
   "circulation $= $" [number `2pi`]; "clockwise:" [number `-2pi`].
8. `scene` **piecewise** — *Piecewise paths.* Stage: triangle $(0,0)\to(1,0)\to(0,1)\to(0,0)$ with $\vec F = \langle xy, x^2\rangle$; three segments
   parametrized and computed on screen: bottom $\langle t, 0\rangle$ gives 0; hypotenuse $\langle 1-t, t\rangle$ gives $\int_0^1 [-(1-t)t + (1-t)^2]\,dt = \frac16$; left side $\langle 0, 1-t\rangle$ gives 0; total
   $\frac16$. Steps: (1) Break the loop into pieces and parametrize each. (2) Bottom and left side contribute zero here. (3) The
   circulation is one sixth. Keep this number: Green's theorem will get it without parametrizing anything.
9. `scene` **mistake-ds** — *The trap: the stray speed.* Stage: beat 3 with $|\vec r\,'|$ inserted: $\sqrt2\cdot\frac56$ (yellow, struck); and a version
   with x replaced but y left as y (struck). Steps: (1) Here's the trap: multiplying by the speed, as in $\int f\,ds$. The dot with
   $\vec r\,'$ already includes it. (2) And every x and y in F must become functions of t.
10. `workout` **wo-work** **(generate)** — "Compute $\int_C\vec F\cdot d\vec r$ for $\vec F = \langle y^2, x\rangle$ along $y = x^2$ from $(0,0)$ to
    $(1,1)$." answer `{ type: 'number', value: '13/15' }`. Hints: (1) $\vec r(t) = \langle t, t^2\rangle$; (2) $\vec F = \langle t^4, t\rangle$,
    $\vec r\,' = \langle 1, 2t\rangle$. `generate`: polynomial fields and polynomial paths (segments, $y = x^k$), endpoints with small
    integers; answer exact rational.
11. `explain` **cp-work** — "Why does reversing the direction of C change the sign of $\int_C\vec F\cdot d\vec r$ but not of $\int_C f\,ds$?" Points:
    work uses the velocity direction; reversing flips $\vec r\,'$ and hence each $\vec F\cdot\vec r\,'$; $ds = |\vec r\,'|\,dt$ is a length,
    positive both ways.
12. `scene` **summary-work** — *What you have now.* Steps: (1) Parametrize, substitute, dot, integrate. (2) Orientation flips the
    sign. (3) In general the path matters. Next: when it doesn't.

---

## 33. `path-independence` — The fundamental theorem for line integrals (Workbook 5.3 · 17 min)

**Goals**
- Fundamental theorem: $\int_C\nabla f\cdot d\vec r = f(B) - f(A)$; closed loops give 0.
- Conservative ⇔ path independent ⇔ zero circulation on every loop ⇔ (on simply connected domains) curl $\vec F = \vec 0$;
  2D test $P_y = Q_x$.
- Find potentials by partial integration ($+g(y)$, not $+C$); 3D potentials.
- The vortex field: zero curl, circulation $2\pi$, domain with a hole.

**Misconceptions:** forgetting $g(y)$; comparing $P_x$ with $Q_y$; zero curl ⇒ conservative always; the potential is unique.

**Beats**
1. `scene` **ftc-line** — *Only the endpoints matter.* Stage: contour map of $f = 3x + x^2y - y^3$ with $\nabla f = \langle 3 + 2xy, x^2 - 3y^2\rangle$;
   several paths from $(0,0)$ to $(1,1)$ with walkers; every running total ends at 3. Card: $\int_C\nabla f\cdot d\vec r = f(B) - f(A)$.
   Steps: (1) If F is a gradient, the work is the change in the potential: it's the fundamental theorem of calculus along a path.
   (2) Every route ends at the same total: three. (3) And a closed loop gives zero.
2. `scene` **test** — *Is it a gradient?* Stage: card: if $\vec F = \langle P, Q\rangle = \nabla f$ then $P_y = f_{xy} = f_{yx} = Q_x$; examples:
   $\langle 3 + 2xy, x^2 - 3y^2\rangle$: $P_y = 2x = Q_x$ ✓; $\langle x^2y, xy\rangle$: $x^2 \ne y$ ✗. Steps: (1) Clairaut forces the cross partials
   to match. (2) Mismatch: not conservative, stop. (3) Match on a domain without holes: conservative.
3. `try` **try-conservative** — "Which field is conservative on $\mathbb{R}^2$?" answer `{ type: 'choice', value: 'b' }`. Choices: `a`
   $\langle x^2y, xy\rangle$ (why: "$P_y = x^2$, $Q_x = y$."); `b` $\langle 2xy + 3, x^2 + 4y\rangle$ ✓; `c` $\langle y, -x\rangle$ (why: "$P_y = 1$,
   $Q_x = -1$: it rotates."); `d` $\langle x, xy\rangle$ (why: "$P_y = 0$, $Q_x = y$.").
4. `scene` **find-potential** — *Finding f.* Stage: scratch: $f = \int(2xy + 3)\,dx = x^2y + 3x + g(y)$ (the $g(y)$ in yellow); $f_y = x^2 + g'(y) =
   x^2 + 4y$ ⇒ $g' = 4y$ ⇒ $g = 2y^2$; $f = x^2y + 3x + 2y^2$; check $\nabla f$ ✓; $\int$ from $(0,0)$ to $(1,2)$: $13$. Steps: (1) Integrate P in x;
   the constant can depend on y. (2) Differentiate in y and match Q to find g. (3) Check by taking the gradient. (4) Work from
   zero, zero to one, two is $f(1,2) - f(0,0) = 13$.
5. `blanks` **fill-potential** — "$\vec F = \langle 3 + 2xy, x^2 - 3y^2\rangle = \nabla f$ with $f = $" [expr `3x + x^2y - y^3`, vars x, y, upToConstant];
   "$\int_C\vec F\cdot d\vec r$ from $(0,0)$ to $(1,1)$ $= $" [number 3].
6. `scene` **potential-3d** — *Three dimensions.* Stage: $\vec F = \langle yz, xz + 2y, xy\rangle$: curl $\vec 0$; $f = xyz + g(y,z)$, match:
   $g = y^2$; $f = xyz + y^2$; work from $(0,0,0)$ to $(1,2,3)$: $6 + 4 = 10$. Steps: (1) Curl zero on all of space: conservative. (2)
   Integrate one component, fix the leftover function with the others. (3) Ten.
7. `scene` **vortex** — *The field that breaks the rule.* Stage: $\vec F = \left\langle\frac{-y}{x^2+y^2}, \frac{x}{x^2+y^2}\right\rangle$; `p.vectorField`
   swirling around a hole at the origin (marked); $Q_x - P_y = 0$ everywhere it's defined; walker around the unit circle: circulation
   $2\pi$. Steps: (1) This field's scalar curl is zero wherever it's defined. (2) Yet around the unit circle the work is two pi, not
   zero. (3) The catch is the hole at the origin: the test needs a domain without holes, simply connected.
8. `try` **try-vortex** — "Around a circle that does **not** enclose the origin, the vortex field's circulation is:" answer `{ type: 'choice',
   value: '0' }`. Choices `0` ✓ (why: "On a hole-free region around that circle the test applies, so the field is conservative there."),
   `2pi` (why: "Only loops around the hole pick up 2π."), `depends`.
9. `scene` **equivalences** — *Four ways to say conservative.* Stage: four boxes with arrows: $\vec F = \nabla f$ ⇔ path independent ⇔ every
   closed loop gives 0 ⇒ curl $\vec F = \vec 0$; the last arrow back requires "simply connected" (dashed, labelled). Strategy card: test
   first; conservative → $f(B) - f(A)$; otherwise parametrize. Steps: (1) A gradient, path independence and zero circulation are all
   the same property. (2) Zero curl follows, and gives it back on a domain with no holes.
10. `scene` **mistake-g** — *The trap: + C instead of + g(y).* Stage: beat 4 with $+C$: $f = x^2y + 3x + C$ (yellow); its gradient misses $4y$;
    struck. Steps: (1) Here's the trap: writing plus C after integrating in x. (2) You lose every pure-y term; the gradient check
    catches it.
11. `workout` **wo-potential** **(generate)** — "Show $\vec F = \langle 2xy + 3, x^2 + 4y\rangle$ is conservative, find f with $f(0,0) = 0$, and evaluate
    $\int_C\vec F\cdot d\vec r$ along any path from $(0,0)$ to $(1,2)$." answer `{ type: 'number', value: '13' }`. Hints: (1) $P_y = Q_x = 2x$; (2)
    $f = x^2y + 3x + g(y)$. `generate`: f a random polynomial in x, y (and z) with 3 small terms; F = ∇f; endpoints small integers.
12. `explain` **cp-conservative** — "Why is $\oint_C\nabla f\cdot d\vec r = 0$ for every closed curve, and why doesn't the vortex field contradict
    the curl test?" Points: FTC gives $f(B) - f(A)$ and B = A on a loop; the curl test only guarantees conservative on simply connected
    domains; the vortex field is undefined at the origin, so loops around it can have nonzero circulation.
13. `scene` **summary-conservative** — *What you have now.* Steps: (1) $f(B) - f(A)$. (2) Test, then find f with $+g(y)$. (3) Holes
    matter. Next: flux through surfaces.

---

## 34. `flux` — Flux integrals (Workbook 5.4 · 17 min)

**Goals**
- Orientation of a surface (a continuous choice of unit normal; outward for closed surfaces); flux
  $\iint_S\vec F\cdot d\vec S = \iint_D\vec F(\Phi(u,v))\cdot(\Phi_u\times\Phi_v)\,du\,dv$ (± to match orientation).
- Standard normals: graph $z = g$: $\langle -g_x, -g_y, 1\rangle$ (up); sphere: outward $R\sin\varphi\,\Phi$; cylinder: $\langle R\cos\theta, R\sin\theta, 0\rangle$.
- Flux through graphs, cylinders, spheres, planes; the user's notes' bowl example.

**Misconceptions:** using $|\vec N|$ (that's $dS$); ignoring orientation; normal direction set by preference rather than the
problem; flux zero means F is zero.

**Beats**
1. `scene` **through** — *How much crosses?* Stage: `space3d` flat patch with flow arrows of $\vec F$ passing through; tilt the patch: flux
   readout falls as the normal turns away from the flow; arrows colored by sign of $\vec F\cdot\vec N$ (`surface.flux(F)`). Steps: (1) Flux
   measures how much of the field passes through a surface per unit time. (2) Only the component along the normal counts. (3)
   Tilt the surface edge-on and nothing passes through.
2. `scene` **orientation** — *Choosing a side.* Stage: sphere with outward normals (purple), then inward; open paraboloid with up/down
   choices; card: orientation = a continuous choice of normal; closed surfaces default outward. Steps: (1) Every surface has two
   sides; flux needs you to pick one. (2) For a closed surface, outward is standard. (3) Swap the side and the flux changes sign.
3. `scene` **flux-formula** — *The formula.* Stage: card $\iint_S\vec F\cdot d\vec S = \iint_D\vec F(\Phi(u,v))\cdot\vec N\,du\,dv$ with
   $d\vec S = \vec N\,du\,dv = \hat n\,dS$; contrasted with $dS = |\vec N|\,du\,dv$. Steps: (1) Parametrize; plug Φ into F. (2) Dot with
   $\vec N = \Phi_u\times\Phi_v$ itself, not its length: the length is built in. (3) Flip the sign if $\vec N$ points the wrong way.
4. `scene` **sphere-flux** — *Out of a sphere.* Stage: sphere radius 2, $\vec F = \langle x, y, z\rangle$ (radial arrows); $\vec N = 2\sin\varphi\,\Phi$
   outward; $\vec F\cdot\vec N = 2\sin\varphi\cdot 4 = 8\sin\varphi$; flux $\int_0^{2\pi}\!\int_0^\pi 8\sin\varphi = 32\pi$. Steps: (1) On the sphere,
   the radial field is parallel to the normal. (2) The dot product is eight sine phi. (3) Thirty-two pi; keep it for the divergence
   theorem.
5. `scene` **graph-flux** — *Through a dome.* Stage: $z = 4 - x^2 - y^2$, $z\ge0$, upward; $\vec F = \langle y, x, z\rangle$; $\vec N = \langle 2x, 2y, 1\rangle$;
   $\vec F\cdot\vec N = 4xy + 4 - x^2 - y^2$; polar: $\int_0^{2\pi}\!\int_0^2 (4 - r^2)\,r\,dr\,d\theta = 8\pi$ (the $4xy$ term vanishes). Steps: (1) For a graph,
   the upward normal is minus $g_x$, minus $g_y$, one. (2) Substitute $z = 4 - x^2 - y^2$ into F. (3) Polar coordinates; eight pi.
6. `try` **try-graph-normal** — "Upward normal for $z = g(x,y)$ via $\Phi = \langle x, y, g\rangle$:" answer `{ type: 'choice', value: 'a' }`. Choices:
   `a` $\langle -g_x, -g_y, 1\rangle$ ✓; `b` $\langle g_x, g_y, 1\rangle$ (why: "Compute $\langle 1,0,g_x\rangle\times\langle 0,1,g_y\rangle$: the first two entries
   are negative."); `c` $\langle g_x, g_y, -1\rangle$ (why: "That's the downward one.").
7. `scene` **cylinder-flux** — *Through a cylinder's side.* Stage: $x^2 + y^2 = 4$, $0\le z\le3$, outward; $\vec F = \langle x, y, z\rangle$; $\vec N =
   \langle 2\cos\theta, 2\sin\theta, 0\rangle$, $\vec F\cdot\vec N = 4$; flux $4\cdot 2\pi\cdot3 = 24\pi$. Steps: (1) On the side, the normal is
   horizontal. (2) Only x and y matter: four. (3) Twenty-four pi.
8. `blanks` **fill-flux** — "Flux of $\vec F = \langle x, y, z\rangle$ upward through the triangle $x + y + z = 1$ in the first octant: $\vec N = $" [vector
   `['1','1','1']`]; "$\vec F\cdot\vec N = $" [number 1] "on the plane; flux $= $" [number `1/2`].
9. `scene` **bowl** — *The notes' bowl, outward.* Stage: $y = x^2 + z^2$, $0\le y\le1$ (opening along +y), outward = away from the y-axis;
   $\Phi = \langle u, u^2 + v^2, v\rangle$, $\vec N = \langle 2u, -1, 2v\rangle$ (y-component negative ✓ outward); $\vec F = \langle 0, y, -z\rangle$:
   $\vec F\cdot\vec N = -u^2 - 3v^2$; polar on the unit disk: $-\pi$. Steps: (1) Parametrize over the xz-plane. (2) Check the normal: its
   y-component is negative, so it points away from the axis, outward. (3) The flux is minus pi: net flow into the bowl.
10. `scene` **mistake-length** — *The trap: |N| instead of N.* Stage: beat 5 computed with $|\vec N|$ (a scalar surface integral, yellow) vs
    $\vec N$; also beat 9 with the wrong-sign normal giving $+\pi$ (struck). Steps: (1) Here's the trap: using the length of the normal
    makes it an area-type integral, not flux. (2) And with the normal pointing the wrong way, the sign flips.
11. `workout` **wo-flux** **(generate)** — "Flux of $\vec F = \langle x, y, z\rangle$ outward through the sphere of radius 2." answer `{ type: 'number',
    value: '32pi' }`. Hints: (1) $\vec N = 2\sin\varphi\,\Phi$; (2) $\vec F\cdot\vec N = 8\sin\varphi$. `generate`: radial fields $\langle ax, ay, az\rangle$ on
    spheres of radius R (flux $4\pi aR^3$), or constant-z fields through graphs $z = c - x^2 - y^2$ (polar answers).
12. `explain` **cp-flux** — "What's the difference between $\iint_S f\,dS$ and $\iint_S\vec F\cdot d\vec S$?" Points: dS uses $|\vec N|$ (area),
    orientation-free; $d\vec S = \vec N\,du\,dv$ uses direction; flux measures F's component along the normal; flipping orientation
    negates flux only.
13. `scene` **summary-flux** — *What you have now.* Steps: (1) Orient, parametrize, dot with N. (2) Standard normals. Next: Stokes'
    theorem.

---

## 35. `stokes` — Stokes' theorem (Workbook 5.5 · 17 min)

**Goals**
- $\oint_{\partial S}\vec F\cdot d\vec r = \iint_S\operatorname{curl}\vec F\cdot d\vec S$ for an oriented surface with boundary; boundary orientation by the
  right-hand rule (walk with head along $\vec N$, surface on your left).
- Use either side: compute a hard circulation as a curl flux, or a curl flux by a simpler surface with the same boundary.
- Closed surfaces: flux of a curl is 0.

**Misconceptions:** orientation can be fixed at the end; you must use the surface given; Stokes needs a closed surface; the
boundary of a hemisphere is the whole hemisphere.

**Beats**
1. `scene` **cancel-cells** — *Little circulations add up.* Stage: `p.circulation(F, { mode: 'circulation' })` on a surface patch drawn flat:
   cells with small CCW circulations; `cancel()` animates interior edges cancelling in pairs; only the boundary remains. Steps: (1)
   Cut the surface into tiny cells; each has a little circulation, about curl F dot N times its area. (2) Neighbouring cells walk
   their shared edge in opposite directions, so those cancel. (3) What survives is the boundary: circulation around the edge equals
   total curl through the surface.
2. `scene` **stokes-card** — *The theorem and the right hand.* Stage: card: $\oint_{\partial S}\vec F\cdot d\vec r = \iint_S\operatorname{curl}\vec F\cdot d\vec S$;
   hemisphere with upward normal and its boundary circle oriented CCW seen from above; a small figure walks the edge with head along
   $\vec N$, surface on its left. Steps: (1) Work around the boundary equals flux of the curl through the surface. (2) The orientations
   must match: thumb along the normal, fingers curl in the boundary's direction.
3. `scene` **disk-example** — *Both sides on a disk.* Stage: $\vec F = \langle -y, x, x + y\rangle$, S: disk $z = 1$, $x^2 + y^2\le1$, upward;
   $\operatorname{curl}\vec F = \langle 1, -1, 2\rangle$, $\vec N = \langle 0,0,1\rangle$, flux $2\cdot\pi = 2\pi$; boundary $\langle\cos t, \sin t, 1\rangle$:
   $\vec F\cdot\vec r\,' = \sin^2t + \cos^2t = 1$, $2\pi$ ✓. Steps: (1) Curl is one, minus one, two; dotted with the upward normal, two. (2)
   Two times the disk's area: two pi. (3) The boundary integral agrees: two pi.
4. `try` **try-boundary-orient** — "S is the upper hemisphere with outward (upward) normal. $\partial S$ is the unit circle traversed:" answer
   `{ type: 'choice', value: 'ccw' }`. Choices `ccw` "counterclockwise seen from above" ✓, `cw` (why: "With your thumb up, your fingers curl
   counterclockwise."), `either`.
5. `scene` **any-surface** — *The surface doesn't matter.* Stage: rim fixed: unit circle; the cap morphs (`setFn`) from flat disk to dome to
   tall bulb (the lab's centrepiece) for $\vec F = \langle -y, x, 0\rangle$; curl flux readout stays at $2\pi$; hemisphere flux computed
   $2\pi$. Steps: (1) Keep the boundary, change the surface. (2) The curl flux can't change, because it always equals the same boundary
   integral. (3) So pick the easiest surface with that boundary.
6. `scene` **plane-cylinder** — *A circulation done as a flux.* Stage: C = plane $y + z = 2$ ∩ cylinder $x^2 + y^2 = 1$ (tilted ellipse), CCW from
   above; $\vec F = \langle -y^2, x, z^2\rangle$; $\operatorname{curl}\vec F = \langle 0, 0, 1 + 2y\rangle$; S = the flat piece of the plane, $\vec N = \langle 0,1,1\rangle$;
   $\iint (1 + 2y)\,dA$ over the unit disk $= \pi$; the direct line integral also gives π. Steps: (1) Parametrizing this ellipse and
   integrating is messy. (2) Use the flat piece of the plane inside the cylinder: upward normal zero, one, one. (3) Curl dot normal is
   one plus two y; the y part cancels by symmetry: pi.
7. `blanks` **fill-stokes** — "For $\vec F = \langle z, x, y\rangle$ and the upper unit hemisphere (upward): $\operatorname{curl}\vec F = $" [vector `['1','1','1']`];
   "$\iint_S\operatorname{curl}\vec F\cdot d\vec S = \oint_C\vec F\cdot d\vec r = $" [number `pi`]. Solution: on the boundary $z = 0$, $\int x\,dy =
   \int_0^{2\pi}\cos^2t\,dt = \pi$ (or the flat disk: $\langle 1,1,1\rangle\cdot\hat k\cdot\pi$).
8. `scene` **closed-zero** — *Closed surfaces.* Stage: a sphere has no boundary curve; flux of any curl through it is 0; check: $\vec F = \langle y, z, x\rangle$,
   curl $\langle -1,-1,-1\rangle$, flux through the unit sphere 0 by symmetry. Steps: (1) A closed surface has no edge. (2) So the flux of a
   curl through it is zero. (3) The divergence theorem will say the same thing another way.
9. `scene` **mistake-orientation** — *The trap: mismatched orientations.* Stage: beat 6 with the boundary walked clockwise but $\vec N$ up: $-\pi$
   vs $\pi$ (yellow). Steps: (1) Here's the trap: choosing the normal and the boundary direction independently. (2) Right hand first,
   then compute.
10. `workout` **wo-stokes** **(generate)** — "Use Stokes' theorem to compute $\oint_C\vec F\cdot d\vec r$ for $\vec F = \langle -y^2, x, z^2\rangle$, C the
    intersection of $y + z = 2$ and $x^2 + y^2 = 1$, counterclockwise from above." answer `{ type: 'number', value: 'pi' }`. Hints: (1)
    curl $= \langle 0,0,1 + 2y\rangle$; (2) $\vec N = \langle 0,1,1\rangle$ for $z = 2 - y$. `generate`: fields with curl $\langle 0,0,a + by\rangle$
    or constant curl, planes $z = c - mx$ or $c - my$, circles of radius R: answer $a\pi R^2$.
11. `explain` **cp-stokes** — "Why can you replace the surface in Stokes' theorem with any other surface sharing the same boundary?" Points:
    both flux integrals equal the same line integral around the boundary; orientation must induce the same boundary direction;
    choose the simplest (often flat) surface.
12. `scene` **summary-stokes** — *What you have now.* Steps: (1) Circulation = curl flux. (2) Right-hand orientation. (3) Swap
    surfaces freely. Next: the flat case, Green's theorem.

---

## 36. `green` — Green's theorem (Workbook 5.6 · 16 min)

**Goals**
- Circulation form $\oint_C P\,dx + Q\,dy = \iint_D (Q_x - P_y)\,dA$ (C positively oriented: region on the left); Stokes with
  $\vec N = \hat k$.
- Flux form $\oint_C\vec F\cdot\hat n\,ds = \iint_D (P_x + Q_y)\,dA$.
- Area $= \frac12\oint_C x\,dy - y\,dx$; regions with holes (outer CCW, inner CW); closing an open path.

**Misconceptions:** Green applies to any closed curve (needs F smooth on all of D; the vortex field); orientation optional;
$P_x + Q_y$ in the circulation form; two unrelated theorems.

**Beats**
1. `scene` **green-from-stokes** — *Stokes, lying flat.* Stage: `space3d` view of a flat region in the floor with $\hat k$ normals, rotating to
   look down into 2D; curl $\cdot\hat k = Q_x - P_y$; card with Green's circulation form and "region on the left". Steps: (1) Lay the
   surface flat in the plane: its normal is k. (2) Curl F dot k is $Q_x - P_y$. (3) So circulation around the boundary equals the
   double integral of the scalar curl.
2. `scene` **triangle-check** — *Checking it on a triangle.* Stage: triangle $(0,0), (1,0), (0,1)$, $\vec F = \langle xy, x^2\rangle$: line integral
   from `work` = $\frac16$; double integral $\iint_D (2x - x)\,dA = \iint_D x\,dA = \frac16$ ✓. Steps: (1) In the work lecture, three
   parametrizations gave one sixth. (2) Green: $Q_x - P_y$ is x; integrate over the triangle: one sixth. Same number, one integral.
3. `scene` **half-annulus** — *A region that's easy inside, hard on the edge.* Stage: upper half-annulus $1\le r\le2$; $\oint y^2\,dx + 3xy\,dy$;
   $Q_x - P_y = 3y - 2y = y$; polar $\int_0^\pi\!\int_1^2 r\sin\theta\,r\,dr\,d\theta = \frac{14}{3}$; the four boundary pieces with arrows (outer arc
   CCW, inner arc CW). Steps: (1) The boundary has four pieces. (2) Green turns it into one double integral of y. (3) Polar: fourteen
   thirds.
4. `try` **try-green-sign** — "C is the unit circle traversed **clockwise**, $\vec F = \langle -y, x\rangle$. $\oint_C\vec F\cdot d\vec r = $" answer
   `{ type: 'number', value: '-2pi' }`. Hint: Green gives $2\cdot\text{area}$ for positive orientation.
5. `scene` **flux-form** — *The flux form.* Stage: boundary with outward normals `region.normals()`; card $\oint_C\vec F\cdot\hat n\,ds = \iint_D
   (P_x + Q_y)\,dA$; $\vec F = \langle x^3, y^3\rangle$ on the circle of radius 2: $\iint 3r^2\cdot r = 24\pi$. Steps: (1) Swap tangent for
   outward normal: flux across the curve. (2) Then the divergence appears inside. (3) Twenty-four pi.
6. `scene` **area** — *Areas from line integrals.* Stage: ellipse $\langle a\cos t, b\sin t\rangle$; $\frac12\oint x\,dy - y\,dx = \frac12\int_0^{2\pi} ab\,dt = \pi ab$.
   Steps: (1) Choose F with $Q_x - P_y = 1$: then the double integral is the area. (2) For the ellipse, pi a b, from a one-line integral.
7. `blanks` **fill-green** — "$\oint_C -y^3\,dx + x^3\,dy$ around the unit circle (CCW) $= \iint_D$" [expr `3x^2 + 3y^2`, vars x, y] "$dA = $" [number
   `3pi/2`].
8. `scene` **holes** — *Regions with holes, and the vortex.* Stage: annulus with outer CCW and inner CW arrows; the vortex field: Green
   can't be used on the disk (undefined at 0) but works on the annulus: outer and inner circulations both $2\pi$ so their difference is 0.
   Steps: (1) Holes add boundary pieces, oriented to keep the region on your left. (2) The vortex field isn't defined at the origin,
   so Green doesn't apply to the disk: that's why it had circulation two pi with zero curl. (3) On the annulus Green says outer minus
   inner is zero: every loop around the hole has the same circulation.
9. `scene` **close-path** — *Closing an open path.* Stage: $\int_C xy\,dx + x^2\,dy$ along $y = x^2$ from $(0,0)$ to $(2,4)$; close the region under the
   parabola with the segments $(0,0)\to(2,0)\to(2,4)$; positive orientation runs bottom, right side, then back down the parabola. Green:
   $\iint_D (2x - x)\,dA = \int_0^2 x\cdot x^2\,dx = 4 = 0 + 16 + \int_{\text{parabola, down}}$ (bottom: 0; right side $x = 2$ upward:
   $\int_0^4 4\,dy = 16$), so the parabola downward gives $-12$ and upward, as asked, $12$. Steps: (1)
   Add segments to close the curve. (2) Green handles the closed loop; subtract the easy segments. (3) Twelve. Check directly:
   $\int_0^2 (t\cdot t^2 + t^2\cdot 2t)\,dt = \int_0^2 3t^3\,dt = 12$ ✓.
10. `scene` **mistake-orient** — *The trap: the region on the wrong side.* Stage: beat 3's inner arc drawn CCW (yellow) giving the wrong total;
    fixed. Steps: (1) Here's the trap: orienting every circle counterclockwise. (2) The rule is region on your left; around a hole that
    means clockwise.
11. `workout` **wo-green** **(generate)** — "Use Green's theorem: $\oint_C y^2\,dx + 3xy\,dy$, C the positively oriented boundary of the upper half-annulus
    $1\le x^2 + y^2\le4$, $y\ge0$." answer `{ type: 'number', value: '14/3' }`. Hints: (1) $Q_x - P_y = y$; (2) polar. `generate`: P, Q
    polynomials with $Q_x - P_y$ in {constant, x, y, $x^2 + y^2$} over disks, half-disks, annuli, rectangles, triangles; exact answers.
12. `explain` **cp-green** — "When can Green's theorem be used, and how is it related to Stokes' theorem?" Points: C simple closed,
    positively oriented (region on the left); F with continuous partials on the whole region D (no singularities inside); it's Stokes
    with S flat in the plane and $\vec N = \hat k$; flux form is the 2D divergence theorem.
13. `scene` **summary-green** — *What you have now.* Steps: (1) Circulation and flux forms. (2) Areas and holes. Next: the divergence
    theorem.

---

## 37. `divergence-theorem` — The divergence theorem (Workbook 5.7 · 16 min)

**Goals**
- $\iint_{\partial E}\vec F\cdot d\vec S = \iiint_E\operatorname{div}\vec F\,dV$ for a solid E with outward-oriented boundary.
- Use it to compute fluxes through spheres, cubes, cylinders; to close open surfaces (add a cap, subtract it).
- Interpret: sources inside push flux out; div 0 ⇒ zero net flux through closed surfaces.

**Misconceptions:** applies to open surfaces; zero flux ⇒ F = 0 inside; outward orientation optional; forgetting the solid's
Jacobian.

**Beats**
1. `scene` **sources** — *What comes out was made inside.* Stage: `space3d` cube with `sp.field` of $\langle x, y, z\rangle$; tiny cells each with outflow
   ≈ div · volume; shared faces cancel (3D version of the cell picture); outward flux on the outer faces. Steps: (1) Divergence is
   outflow per unit volume. (2) Chop the solid into cells; flux through shared walls cancels. (3) The total out of the boundary is
   the total divergence inside.
2. `scene` **div-card** — *The theorem.* Stage: card $\iint_{\partial E}\vec F\cdot d\vec S = \iiint_E\nabla\cdot\vec F\,dV$, outward normal; sphere
   radius 2 with $\vec F = \langle x,y,z\rangle$: $\iiint 3\,dV = 3\cdot\frac{32\pi}{3} = 32\pi$, matching the flux lecture. Steps: (1) Closed surface,
   outward normal. (2) The radial field has divergence three, so the flux is three times the volume. (3) Thirty-two pi, exactly what
   we got by parametrizing.
3. `scene` **cube** — *A cube, six faces at once.* Stage: unit cube $[0,1]^3$, $\vec F = \langle xy, yz, zx\rangle$; div $= x + y + z$; $\iiint = \frac32$.
   Steps: (1) Six face integrals, or one triple integral. (2) Divergence y plus z plus x. (3) Three halves.
4. `try` **try-div-sphere** — "Outward flux of $\vec F = \langle x^3, y^3, z^3\rangle$ through the unit sphere:" answer `{ type: 'number', value: '12pi/5' }`.
   Hint: div $= 3\rho^2$ in spherical.
5. `scene` **cylinder** — *A cylinder, checked both ways.* Stage: $r\le1$, $0\le z\le2$, $\vec F = \langle x, y, z^2\rangle$: div $= 2 + 2z$,
   $\iiint = \pi\int_0^2 (2 + 2z)\,dz = 8\pi$; direct: side $1\cdot 2\pi\cdot 2 = 4\pi$, top $4\cdot\pi = 4\pi$, bottom 0 ✓. Steps: (1) Divergence two plus
   two z. (2) Eight pi. (3) The three pieces of the boundary, done directly, add to the same.
6. `scene` **close-surface** — *Closing an open surface.* Stage: dome $z = 4 - x^2 - y^2$ (from the flux lecture, flux $8\pi$) plus bottom disk
   (downward normal); $\vec F = \langle y, x, z\rangle$, div $= 1$: volume $8\pi$; bottom flux $\iint -z\,dA = 0$; so dome $= 8\pi - 0 = 8\pi$ ✓. Then
   the notes' bowl: $\vec F = \langle 0, y, -z\rangle$, div 0, cap $y = 1$ flux $\pi$ ⇒ bowl $= -\pi$ ✓. Steps: (1) An open surface plus a
   cap is closed. (2) Divergence theorem for the whole, minus the cap. (3) Both match the hard way.
7. `blanks` **fill-div** — "For a radial field $\langle ax, ay, az\rangle$ the outward flux through a sphere of radius R is" [expr `4pi a R^3`, vars a, R]
   ; "through the unit cube it is" [expr `3a`, vars a].
8. `try` **try-div-tf** (multi) — "Select ALL true." answer `{ type: 'multi', value: ['a', 'c'] }`. Choices: `a` "if div F = 0 everywhere, the flux
   through every closed surface is 0" ✓; `b` "zero flux through a sphere means F = 0 inside" (why: "Sources and sinks can cancel:
   $\langle x, -y, 0\rangle$ has div 0 but isn't zero."); `c` "the flux of a curl through a closed surface is 0" ✓ (why: "div curl = 0."); `d`
   "the theorem applies to the open hemisphere directly" (why: "It needs a closed surface: add the disk.").
9. `scene` **mistake-open** — *The trap: an open surface.* Stage: dome alone with "div theorem ⇒ 8π" (struck because it ignores the cap; here
   the cap happens to give 0) then a field where the cap isn't 0 ($\langle 0,0,1\rangle$: div 0, but the dome's flux is $4\pi$, the disk's
   $-4\pi$). Steps: (1) Here's the trap: applying it to a surface with an edge. (2) With F = k the divergence is zero, yet four pi flows
   up through the dome; the closing disk carries minus four pi.
10. `workout` **wo-divergence** **(generate)** — "Use the divergence theorem to find the outward flux of $\vec F = \langle x^3, y^3, z^3\rangle$ through the
    sphere of radius 2." answer `{ type: 'number', value: '384pi/5' }`. Hints: (1) div $= 3(x^2+y^2+z^2) = 3\rho^2$; (2)
    $\int_0^2 3\rho^4\,d\rho = \frac{96}{5}$, times $4\pi$. `generate`: fields with div in {const, $x + y + z$, $3\rho^2$, $2 + 2z$} over cubes,
    spheres, cylinders.
11. `explain` **cp-divergence** — "Explain in words why the total outward flux equals the integral of the divergence." Points: divergence is
    outflow per unit volume at a point; split E into small cells; interior faces are shared and their fluxes cancel; what remains is
    flux through the outer boundary; so boundary flux = sum of cell outflows = triple integral of div.
12. `scene` **summary-divergence** — *What you have now.* Steps: (1) Closed surface, outward, triple integral of div. (2) Close open
    surfaces with a cap. Next: one theorem to rule them all.

---

## 38. `one-theorem` — One fundamental theorem (Workbook 5.8 · 14 min)

**Goals**
- See FTC, the gradient theorem, Green, Stokes and divergence as one statement: integrating a derivative over a region equals
  integrating the original over its oriented boundary ($\int_{\partial E}\omega = \int_E d\omega$).
- Know which derivative (d/dx, ∇, curl, div), which region and which boundary orientation go with each.

**Misconceptions:** five unrelated formulas; orientation conventions are separate rules (they're one rule: boundary oriented
compatibly with the region).

**Beats**
1. `scene` **cover-page** — *The workbook's cover.* Stage: the six formulas from the workbook's title page written one under another; the
   left sides (boundaries) tint blue, the right sides (derivatives) tint green. Steps: (1) The workbook opens with six formulas. (2)
   Each one says: add up a derivative inside, or add up the original on the boundary. Same answer.
2. `scene` **ftc** — *Dimension one.* Stage: interval $[a,b]$ with endpoints marked − and +; $f(b) - f(a) = \int_a^b f'(x)\,dx$. Steps: (1) The
   region is an interval; its boundary is two points, the end counted plus, the start minus. (2) The derivative inside, the function
   on the boundary.
3. `scene` **gradient-theorem** — *A curve in space.* Stage: path from A to B (from `path-independence`) with $f(B) - f(A) = \int_C\nabla f\cdot d\vec r = 13$
   example ($f = x^2y + 3x + 2y^2$). Steps: (1) Bend the interval into a curve: the boundary is still two points. (2) The derivative is
   the gradient.
4. `scene` **green-stokes** — *A surface.* Stage: the triangle check (Green, $\frac16$) and the tilted ellipse (Stokes, π) side by side, boundaries
   blue, insides green. Steps: (1) Region a surface, boundary a curve, derivative the curl. (2) Flat case: Green.
5. `scene` **divergence** — *A solid.* Stage: the dome-plus-disk solid with $8\pi$ out, div 1 inside. Steps: (1) Region a solid, boundary a closed
   surface, derivative the divergence.
6. `scene` **one-line** — *One sentence.* Stage: all collapse into $\displaystyle\int_{\partial E}\omega = \int_E d\omega$; a table: region / boundary /
   derivative / orientation rule for each. Steps: (1) Integrate the derivative over the region, or the original over the boundary.
   (2) The derivative grows by one dimension, the boundary drops by one. (3) Orientation: the boundary always goes with the region,
   right hand or outward.
7. `try` **try-which-theorem** — "To compute $\oint_C\vec F\cdot d\vec r$ around a curve in space bounding a nice surface, you'd use:" answer
   `{ type: 'choice', value: 'stokes' }`; choices FTC for line integrals (why: "Only if F is conservative; then the answer is 0."), `stokes` ✓,
   divergence (why: "That's for flux through closed surfaces."), Green (why: "Only for curves in the plane.").
8. `scene` **boundary-of-boundary** — *The boundary of a boundary is empty.* Stage: a sphere (boundary of a ball) has no edge; a closed loop has
   no endpoints; consequences: $\nabla\times\nabla f = \vec 0$ ↔ $\oint\nabla f\cdot d\vec r = 0$, $\nabla\cdot(\nabla\times\vec F) = 0$ ↔ flux of a curl through
   a closed surface is 0. Steps: (1) A closed surface has no boundary curve; a closed curve has no endpoints. (2) That's why gradients
   have zero circulation and curls have zero flux: the identities and the theorems say the same thing.
9. `blanks` **fill-table** — chips table: "Green: region" [chips `\text{plane region}` ✓, `\text{solid}`, `\text{curve}`]; "Divergence: derivative"
   [chips `\nabla\cdot\vec F` ✓, `\nabla\times\vec F`, `\nabla f`]; "Stokes: boundary" [chips `\text{closed curve}` ✓, `\text{two points}`,
   `\text{closed surface}`].
10. `explain` **cp-one** — "State the common pattern of the fundamental theorems, and give the region, boundary and derivative for Stokes'
    theorem." Points: integral of a derivative over a region equals integral of the function over the oriented boundary; Stokes:
    region = oriented surface S, boundary = closed curve ∂S (right-hand orientation), derivative = curl F; dimension of boundary is one
    less.
11. `scene` **summary-one** — *The whole course in one line.* Stage: the cover formulas fade into the one-line statement and a montage of
    the course's centrepieces. Steps: (1) Geometry, then derivatives, then integrals, then this. (2) Next: a final review.

---

## 39. `review-final` — Final review (Workbook ch. 1–5 · 16 min)

**Goals:** cumulative practice weighted to 4.7–5.7, with one or two items from each earlier chapter. Format as the exams:
select-all multiple choice and two written problems.

**Beats**
1. `scene` **final-map** — *The whole course.* Stage: the chapter thumbnails in a row lighting in turn; then a decision flowchart for
   integrals over curves and surfaces (scalar or vector? closed? conservative? which theorem?). Steps: (1) Five chapters. (2) For
   chapter five, one flowchart decides almost everything.
2. `try` **rf-quadric** — "$x^2 + y^2 - 2y - 6x - z + 12 = 0$ is:" answer `{ type: 'choice', value: 'parab' }`; choices elliptic paraboloid with vertex
   $(3,1,2)$ ✓ (`parab`), hyperboloid (why: "z appears to the first power."), cone, sphere.
3. `try` **rf-plane-line** — "Where does $\vec r(t) = \langle 2t + 2, t + 2, t + 1\rangle$ meet $x + 2y + 4z = 18$?" answer `{ type: 'point',
   value: ['4','3','2'] }`.
4. `try` **rf-gradient** — "Direction of fastest increase of $f = x^2 + y^2$ at $(3,4)$ and the rate:" answer `{ type: 'vector', value: ['3/5',
   '4/5', '10'] }` (prompt: enter $\langle u_1, u_2, \text{rate}\rangle$).
5. `try` **rf-lagrange** — "Max of $xy$ on $\frac{x^2}{8} + \frac{y^2}{2} = 1$:" answer `{ type: 'number', value: '2' }`.
6. `try` **rf-polar** — "$\iint_{x^2+y^2\le4}(x^2+y^2)\,dA = $" answer `{ type: 'number', value: '8pi' }`.
7. `try` **rf-spherical** — "Volume above $z = \sqrt{x^2+y^2}$, inside $x^2+y^2+z^2 = 1$:" answer `{ type: 'number', value: 'pi(2 - sqrt(2))/3' }`.
8. `scene` **final-vector** — *Chapter five, quickly.* Stage: four mini-pictures: walker on a path, potential contours, flux arrows through a dome,
   a closed sphere. Steps: (1) Line integrals: conservative? use the potential. (2) Closed curve: Green or Stokes. (3) Closed surface:
   divergence.
9. `try` **rf-ds** — "$\int_C (x + y)\,ds$ along the segment from $(1,0)$ to $(0,1)$:" answer `{ type: 'number', value: 'sqrt(2)' }`. Hint: on the
   segment $x + y = 1$; length $\sqrt2$.
10. `try` **rf-conservative** (multi) — "For $\vec F = \langle 2xy + 3, x^2 + 4y\rangle$ select ALL true." answer `{ type: 'multi', value: ['a', 'b', 'd'] }`.
    Choices: `a` "F is conservative" ✓; `b` "$\oint_C\vec F\cdot d\vec r = 0$ for every closed C" ✓; `c` "the work from $(0,0)$ to $(1,2)$ depends on the
    path" (why: "Path independent: 13 always."); `d` "a potential is $x^2y + 3x + 2y^2$" ✓.
11. `try` **rf-green** — "$\oint_C -y^3\,dx + x^3\,dy$ around the unit circle counterclockwise:" answer `{ type: 'number', value: '3pi/2' }`.
12. `try` **rf-flux** — "Outward flux of $\langle x, y, z\rangle$ through the cylinder side $x^2 + y^2 = 4$, $0\le z\le3$:" answer `{ type: 'number',
    value: '24pi' }`.
13. `try` **rf-surface-area** — "Area of $z = x^2 + y^2$ below $z = 2$:" answer `{ type: 'number', value: '13pi/3' }`.
14. `workout` **rf-written-stokes** (written problem) — "Verify Stokes' theorem for $\vec F = \langle -y, x, x + y\rangle$ on the disk $z = 1$, $x^2 + y^2\le1$, upward:
    compute both sides." answer `{ type: 'number', value: '2pi' }`. Solution: curl $\langle 1,-1,2\rangle$, flux $2\pi$; boundary
    $\langle\cos t, \sin t, 1\rangle$, integrand 1, $2\pi$. Rubric: curl (2), surface side (3), orientation stated (1), line side (3), agreement (1).
15. `workout` **rf-written-divergence** (written problem) — "Let E be the solid cylinder $x^2 + y^2\le1$, $0\le z\le2$, $\vec F = \langle x, y, z^2\rangle$. Compute
    the outward flux through $\partial E$ (a) with the divergence theorem, (b) directly, face by face." answer `{ type: 'number', value: '8pi' }`.
    Solution from `divergence-theorem` beat 5.
16. `explain` **cp-final** — "Given a vector field and a closed curve in space, how do you decide how to compute the circulation?" Points: test
    curl = 0 on a simply connected domain → circulation 0; otherwise if the curve bounds a simple surface, Stokes (choose the easiest
    surface, orient by the right hand); otherwise parametrize directly; in the plane, Green.
17. `scene` **summary-final** — *Good luck.* Stage: the one-line theorem returns over the course montage. Steps: (1) Redo what's in your
    bank. (2) Draw the picture first; the integral follows.
