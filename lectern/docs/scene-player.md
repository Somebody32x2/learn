# Scene player (`src/scene-player.js`)

The learn tutor draws step-through figures beside a lesson with `show_scene`. On Matrix Algebra, Foundations and
Calculus III pages it loads `lectern/src/scene-player.js` and calls

```js
const p = new Player(host, { frames, view: { height } });
p.frames; p.i;            // the frames (normalized) and the current frame, 0-based
p.next(); p.prev(); p.go(k);
p.stop();                 // stops animations and observers; the figure stays
```

The figure uses the lessons' own stage (960 × 600 logical px, scaled to the width) and components, with a caption
under it and ‹ i / n › buttons. ← / → (and Home / End) step when the figure has focus. `view.height` caps the stage
height in CSS px. The root `<figure class="lx-sp">` has `.player = this`, the overlay's convention for lesson figures.

The tutor learns the format from the module's header comment; this page says the same thing at more length, with
two complete examples.

## Frames

A scene is a JSON array of frames. Each frame is the **complete** picture at that step:

```json
{ "caption": "One or two sentences, $math$ allowed", "objects": [ { "id": "M", "kind": "matrix", "rows": [[1, 2], [3, 4]] } ] }
```

- **Next animates the difference.** An object whose `id` is in both frames changes in place: it moves, recolors,
  morphs, and its contents animate (matrix entries, plane vectors, Venn shading, truth-table columns, proof lines).
  An `id` that is gone fades out; a new `id` comes in (math is written, shapes are drawn, the rest fades in).
- **Back jumps.** Going back, or stepping with the keyboard, rebuilds the frame without animation. A rebuild replays
  frames 0…k instantly, so it always shows exactly what stepping forward showed.
- **Ids.** Give every object a stable `id`. Without one, the n-th object of a kind matches the n-th object of that
  kind in the next frame.
- **Shorthand.** An object with an `id` from the previous frame and no `kind` repeats that object, replacing only the
  props it gives: `{ "id": "M", "rows": [[1, 2], [0, -2]] }`. `null` removes a prop (`{ "id": "M", "note": null }`).
  A list prop that is given (`surfaces`, `vectors`, `functions`…) replaces the whole list, so repeat every item that
  stays, with the same `id`. An object not listed in a frame, in full or by shorthand, disappears.
- **Coordinates** are stage px: x from 0 to 960 to the right, y from 0 to 600 down. `(x, y)` is an object's center
  (default 480, 300), except `proof`, which hangs from its top center. Text sizes are at least 30 (smaller sizes are
  raised). The caption is below the stage, not on it.
- **Colors** are names: `ink` (default), `muted`, `blue`, `red`, `green`, `yellow`, `purple`, `teal`, `orange`.
- **Math.** TeX props are KaTeX; in JSON every backslash is doubled (`"\\frac{1}{2}"`). `caption`, `text` and proof
  text use `$…$` for inline math (and `**bold**`).
- **Bad input never breaks the figure.** Unknown kinds, unknown props and invalid values are skipped, and a short
  warning (⚠) appears under the caption of that frame (all of them are also logged to the console).
- **Formulas are strings**, read by `core/expr.js` (`compile`), never `eval`: `"x^2 - y^2"`, `"sin(2x)"`,
  `"sqrt(4 - x^2)"`, `"e^(-x^2 - y^2)"`, `"1 + cos theta"`. Implicit products (`2x`, `x y`), `pi`, `e`, and the
  usual functions (sin cos tan sec csc cot, arcsin arccos arctan, sinh cosh tanh, exp ln log, sqrt cbrt abs). Each
  prop has its own variables (listed below); an unknown name is a warning, and the item is skipped. Where a formula is
  undefined (sqrt of a negative, ln of 0) the value is NaN: a graph simply has a gap there, but a surface gets a
  ragged edge, so give surfaces a domain where they are defined (`{ "disk": 1 }` for `"sqrt(1 - x^2 - y^2)"`, not
  the box). Numbers in ranges and positions may be constants: `"2pi"`, `"pi/2"`, `"sqrt(2)"`.

## Kinds

Defaults after `=`.

| kind | props | how it changes between frames |
| --- | --- | --- |
| `tex` | `tex` (required), `x`, `y`, `size=44`, `color`, `align=center\|left\|right` (which end of the formula is at `x`) | new tex in place crossfades; moved or resized glides; moved with new tex morphs from the old box |
| `text` | `text` (required, `$math$`), `x`, `y`, `size=34`, `color`, `align`, `width` (wraps), `weight=normal\|bold`, `italic`, `font=sans\|serif` | as `tex` |
| `matrix` | `rows` (required: numbers, fraction strings `"-3/4"`, or TeX strings `"a_{11}"`), `x`, `y`, `size=40`, `augment` (bar before this 0-based column), `brackets="[]"\|"()"\|"\|\|"\|"none"`, `color`, `highlight { rows, cols, cells: [[i, j]], color=yellow }`, `pivots [[i, j]]`, `pivotColor=blue`, `note { row, tex, color=muted }`, `rowop=true` | one row operation (swap, scale, replacement) is detected and played as that operation, named beside the row ($R_2 \to R_2 - 2R_1$) unless the frame has a `note`; otherwise changed entries slide in; a new shape crossfades. Highlights, rings and the note change only when their props change |
| `plane` | `x`, `y`, `width=520`, `height` (square units), `range=[-5, 5, -4, 4]`, `step=1`, `grid`, `axes`, `labels`, `names ["x_1", "x_2"]`, `basis` (î, ĵ), `matrix [[a, b], [c, d]]`, `vectors [{ id, v, tail, color=blue, label, fixed }]`, `points [{ id, p, color, label, fixed }]`, `lines [{ id, through, dir } \| { id, a, b, c }, color, dash, fixed]`, `span` (`[a, b]` or `[{ id, v, color=yellow }]`), `polygons [{ id, points, color }]` | vectors and points move, lines and polygons morph, a new `matrix` animates the grid (and every non-fixed object) from the old map to the new one; the original grid stays faint |
| `space` | `x`, `y`, `size=440`, `range=3`, `yaw=-35`, `pitch=20`, `axes`, `names`, `vectors [{ id, v: [a, b, c], tail, color, label }]`, `points [{ id, p, color, label }]`, `lines [{ id, through, dir, color, dash }]`, `planes [{ id, u, v } \| { id, normal, d }, color]` | the camera turns, vectors and points move; changed lines and planes are replaced |
| `space3d` | the Calculus III space (canvas, depth-sorted; the learner can drag it to turn while nothing animates): `x`, `y`, `size=440`, `range=3 \| [[x0, x1], [y0, y1], [z0, z1]]`, `aspect=equal\|cube`, `yaw=-35`, `pitch=20`, `perspective=0` (4–6 looks natural), `ticks=1`, `tickLabels`, `floor`, `box`, `axes`, `names`; objects below | `yaw`/`pitch` turn the camera; any other change of the space's own props redraws it |
| `arrow` | `from [x, y]`, `to [x, y]` (stage px), `color`, `width=4`, `dash`, `label` (TeX beside its middle) | ends glide, the label follows |
| `box` | `x`, `y`, `w`, `h` (center and size), or `around: "id" \| ["id", …]` (for a matrix also `row`, `col` or `cell: [i, j]`); `pad=10`, `color=yellow`, `radius=12`, `width=3`, `dash` | a box `around` objects waits for them to settle, then resizes onto them |
| `truthTable` | `vars ["P", "Q"]`, `cols [{ tex, values, hidden }]` (one value per row, `true`/`false` or `"T"`/`"F"`; rows in standard order: P = T T F F, Q = T F T F), `x`, `y`, `size=32`, `T`, `F`, `highlightRows [i]`, `highlightCol` (index over all columns, or a var/tex), `highlightColor=yellow`, `marks ["✓", null, "✗", …]` | a column whose `hidden` turns false fills in top to bottom; highlights and marks are redone when they change |
| `venn` | `sets ["A", "B"]` (1–3 names) or a count, `labels`, `x`, `y`, `r` (140; 122 for three), `universe=true`, `size=36`, `shade ["A&B", { region, color }]`, `elements [{ id, region, label, color }]`, `outline ["A", { set, color }]` | each atomic region shades or unshades (later `shade` entries paint over earlier ones), elements pop in and out, outlines draw |
| `mapDiagram` | `domain`, `codomain`, `arrows [[i, j]]`, `labels ["A", "B"]`, `name`, `x`, `y`, `gap=360`, `spacing=72`, `size=32`, `highlight [{ side: "dom"\|"cod", i, color }]`, `show ["collision", "missed"]`, `inverted` | arrows draw and fade, `inverted` sends the heads to the other end, highlights and marks are redone |
| `numberLine` | `x`, `y`, `width=800`, `range=[-5, 5]`, `ticks=1`, `labels` (true, false, k = every k-th), `size=30`, `arrows=true`, `points [{ id, v, label, color, open }]`, `intervals [{ id, a, b, openA, openB, color }]` (null or missing end = ray), `band { center, eps, color=yellow, label="\\varepsilon" }` | points slide, the band grows or shrinks, changed intervals are redrawn |
| `proof` | `x=480`, `y=70` (top center), `width=820`, `height`, `size=30`, `numbered=true`, `lines [{ text, why, kind: step\|assume\|conclude\|contradiction, indent, note }]`, `highlight [i]`, `strike [i]`, `qed` | lines added at the end are written one by one; notes, highlights, strikes and ∎ animate in; any other change rewrites the proof |

### Calculus on a plane

A `plane` also takes these lists (each prop accepts one object or a list; coordinates are plane coordinates):

| prop | items | between frames |
| --- | --- | --- |
| `functions` | `{ id, f: "sin x"` (y = f(x), variable x), `domain: [a, b]`, `color`, `width`, `dash`, `label` (TeX), `area: [a, b]` (shaded between f and the axis), `areaColor`, `tangent: x0` `}` | a new `f` morphs the graph (the area and tangent are rebuilt on it when it lands); `tangent` slides; the area grows when only its right end moves |
| `parametric` | `{ id, r: ["cos t", "sin t"], t: [a, b], color, width, dash, arrows: n, label }` | redrawn when changed |
| `polar` | `{ id, r: "1 + cos theta", theta=[0, 2pi], color, width, ray` (draw it with the sweeping ray)`, label }` | redrawn when changed |
| `contours` | `{ id, f: "x^2/4 + y^2"` (x, y)`, levels: [c, …]` or a count, `labels`, `fill`, `color` (one colour; default: coloured by level), `width`, `highlight: c }` | `highlight` moves; anything else redraws |
| `gradient` | `{ id, f, step=1, normalize, maxLen, color }` (arrows of ∇f; default coloured by size) | a new `f` blends the arrows |
| `vectorField` | `{ id, P: "-y", Q: "x", step=1, normalize, maxLen, color, center }` | new `P`/`Q` blend the arrows |
| `streamlines` | `{ id, P, Q, n, length, seeds: [[x, y], …], color }` | redrawn |
| `critical` | `{ id, at: [x, y], kind: min\|max\|saddle, label, color }` | redrawn |
| `region` | `{ id, x: [a, b], y: ["x^2", "x"] }` (type I: numbers for x, bounds in x) · `{ y: [c, d], x: ["y", "sqrt(y)"] }` (type II: bounds in y) · `{ theta: [α, β], r: [r1, "2cos theta"] }` (polar; `r: [r2]` means from 0) · `{ pieces: [ … ] }` (a union); plus `tex { a, b, lo, hi }` (TeX limit labels for the strip), `color`, `open` (dashed boundary), `strip: s` (the representative strip at x = s, y = s or θ = s) | `strip` slides; new bounds redraw the region's edges in place, and redescribing it in the other order (type I → type II) switches the strip over to the new direction |
| `riemann` | `{ id, region: { …as region }, n: 4 \| [nx, ny], f: "x y"` (cells coloured by f)`, rule: mid\|ll\|ur, color, readout: { x, y }` (stage px for "Σ f ΔA ≈ …") `}` | a new `n` refines the grid (the readout updates) |

### Objects in a `space3d`

| prop | items | between frames |
| --- | --- | --- |
| `surfaces` | graph `{ id, z: "x^2 - y^2"` (x, y)`, domain }` with `domain` = `[x0, x1, y0, y1]` (default: the box) · `{ disk: r, center }` · `{ annulus: [r0, r1] }` · `{ theta: [a, b], r: [r0, "1 + cos theta"] }` · `{ x: [a, b], y: ["-sqrt(1 - x^2)", "sqrt(1 - x^2)"] }` (type I) · `{ y: [c, d], x: [h1, h2] }` (type II); or parametric `{ id, r: ["cos u sin v", "sin u sin v", "cos v"], u: [a, b], v: [c, d] }`. Style: `color`, `colorBy: "height"`, `opacity`, `mesh` (lines per direction or `false`), `res` (≤ 40), `outline`. On the surface: `slice { axis: x\|y\|z, value }`, `contours { levels: [c, …], dropped, labels }`, `tangentPlane { at: [a, b], extent=1, normal }`, `point: [a, b]`, `normal: [a, b]`, `gradient: [a, b]` (∇f in the floor, graphs only) | a new formula on the same domain (or u, v) morphs the surface; slices and contours ride along; tangent planes, points, normals and gradients are rebuilt on the new surface when it lands. Slice values, tangent-plane, point, normal and gradient positions slide; `dropped` lowers or raises the contours. A new domain, `res`, `mesh` or `colorBy` redraws it |
| `curves` | `{ id, r: ["cos t", "sin t", "t/4"], t: [a, b], color, width, arrows: n, dash, marker: t0` (a dot on the curve)`, velocity, acceleration, tangent` (r′, r″, T at the dot)`, shadow: "xy"\|"xz"\|"yz" }` | a new `r` on the same `t` morphs; `marker` moves along the curve |
| `vectors`, `points`, `lines` | as in `space` (`v`, `p`, `through`/`dir`; numbers or constants) | move |
| `planes` | `{ id, normal: [a, b, c], d }` (ax + by + cz = d) or `{ id, u, v }`; `center`, `color`, `opacity`, `extent` | redrawn |
| `labels` | `{ id, p: [x, y, z], tex, color, size }` (with a backing, legible over a surface) | move |
| `field` | `{ id, P, Q, R` (x, y, z)`, grid=4, normalize, color }` | new P/Q/R blend |
| `solids` | `{ id, top: "4 - x^2 - y^2", bottom=0` (number or formula)`, domain, color, opacity }` | redrawn |
| `columns` | `{ id, f, domain, n: 4 \| [nx, ny], color, colorBy: "height" }` (Riemann boxes under z = f) | a new `n` refines |

Region codes (Venn): `&` or `∩` and, `|` or `∪` or, `-` or `∖` minus, `!` not (prefix), `'` complement (postfix),
`^` symmetric difference, parentheses, `U` the universe. Examples: `"!(A|B)"`, `"A'&B'"`, `"(A-B)|(B-A)"`.

Layout guide: a matrix takes about 1.8·size px per column and 1.75·size px per row (4 × 5 fits at size 40); a
two-set Venn diagram is about 550 × 385 px, a three-set one about 500 × 510; a plane is `width` wide and as tall as
its range makes it.

## Example 1: row reduction in three frames

```json
[
  {
    "caption": "The augmented matrix of $x + 2y = 5,\\ 2x + 3y = 8$. The first pivot is the $1$ in the corner.",
    "objects": [
      { "id": "M", "kind": "matrix", "rows": [[1, 2, 5], [2, 3, 8]], "augment": 2, "x": 420, "pivots": [[0, 0]] },
      { "id": "goal", "kind": "text", "text": "Goal: zeros below each pivot", "y": 470, "color": "muted" }
    ]
  },
  {
    "caption": "Replace $R_2$ by $R_2 - 2R_1$: the entry under the pivot becomes $0$.",
    "objects": [
      { "id": "M", "rows": [[1, 2, 5], [0, -1, -2]] },
      { "id": "goal" }
    ]
  },
  {
    "caption": "Row 2 now has a pivot in column 2. Two pivots, no free variable: exactly one solution.",
    "objects": [
      { "id": "M", "pivots": [[0, 0], [1, 1]] },
      { "id": "row2", "kind": "box", "around": "M", "row": 1, "color": "blue" },
      { "id": "goal", "text": "Echelon form: back substitution gives $y = 2,\\ x = 1$", "color": "green" }
    ]
  }
]
```

Frame 2 is detected as the replacement $R_2 \to R_2 - 2R_1$: a ghost of row 1 scaled by −2 slides onto row 2 and the
operation is written beside it. In frame 3 the note clears (no operation produced that frame), the second pivot ring
draws, the box traces row 2, and the goal text crossfades to its new wording.

## Example 2: a Venn-diagram identity in three frames

```json
[
  {
    "caption": "De Morgan's law says $(A \\cup B)^c = A^c \\cap B^c$. Start with the left side: first $A \\cup B$.",
    "objects": [
      { "id": "V", "kind": "venn", "sets": ["A", "B"], "x": 330, "y": 300, "shade": ["A|B"] },
      { "id": "lhs", "kind": "tex", "tex": "A \\cup B", "x": 790, "y": 220, "color": "blue" }
    ]
  },
  {
    "caption": "Its complement $(A \\cup B)^c$ is everything outside both circles.",
    "objects": [
      { "id": "V", "shade": [{ "region": "!(A|B)", "color": "orange" }] },
      { "id": "lhs", "tex": "(A \\cup B)^c", "color": "orange" }
    ]
  },
  {
    "caption": "Now the right side: outside $A$ and outside $B$ is the same region, so the sets are equal.",
    "objects": [
      { "id": "V", "shade": [{ "region": "A'&B'", "color": "green" }], "outline": [{ "set": "A", "color": "purple" }, { "set": "B", "color": "purple" }], "elements": [{ "region": "A'&B'", "label": "x" }] },
      { "id": "lhs", "tex": "(A \\cup B)^c", "y": 200, "color": "orange" },
      { "id": "rhs", "kind": "tex", "tex": "= A^c \\cap B^c", "x": 790, "y": 290, "color": "green" },
      { "id": "eq", "kind": "box", "around": ["lhs", "rhs"], "color": "green" }
    ]
  }
]
```

Frame 2 unshades the circles and shades the outside, while the formula crossfades to its complement. In frame 3 the
outside region recolors to green (the same atoms, a new color), both circles get outlines, an element `x` pops into
the region, the left side glides up, the right side is written under it, and a box traces around both once they have
settled.

## Example 3: switching the order of integration (Calculus III, 2D)

```json
[
  {
    "caption": "The region between $y = x^2$ and $y = x$, sliced vertically: $\\int_0^1 \\int_{x^2}^{x} f\\,dy\\,dx$.",
    "objects": [
      { "id": "P", "kind": "plane", "x": 480, "width": 460, "range": [-0.3, 1.3, -0.3, 1.3], "step": 0.25, "labels": false, "names": ["x", "y"],
        "region": [ { "id": "R", "x": [0, 1], "y": ["x^2", "x"], "tex": { "a": "0", "b": "1", "lo": "y = x^2", "hi": "y = x" }, "strip": 0.5, "color": "teal" } ] }
    ]
  },
  {
    "caption": "Each vertical strip runs from $y = x^2$ up to $y = x$.",
    "objects": [
      { "id": "P", "region": [ { "id": "R", "x": [0, 1], "y": ["x^2", "x"], "tex": { "a": "0", "b": "1", "lo": "y = x^2", "hi": "y = x" }, "strip": 0.8, "color": "teal" } ] }
    ]
  },
  {
    "caption": "The same set sliced horizontally: $\\int_0^1 \\int_{y}^{\\sqrt{y}} f\\,dx\\,dy$.",
    "objects": [
      { "id": "P", "region": [ { "id": "R", "y": [0, 1], "x": ["y", "sqrt(y)"], "tex": { "a": "0", "b": "1", "lo": "x = y", "hi": "x = \\sqrt{y}" }, "strip": 0.4, "color": "teal" } ] }
    ]
  }
]
```

The vertical strip slides from x = 0.5 to 0.8; in frame 3 the region is redescribed as type II, its old edges fade,
the new bound curves draw in, and a horizontal strip replaces the vertical one and slides to y = 0.4.

## Example 4: a surface and its tangent plane (Calculus III, 3D)

```json
[
  {
    "caption": "The bowl $z = x^2 + y^2$ over the disk of radius $1.6$.",
    "objects": [
      { "id": "S", "kind": "space3d", "range": [[-2, 2], [-2, 2], [0, 3]],
        "surfaces": [ { "id": "f", "z": "x^2 + y^2", "domain": { "disk": 1.6 }, "colorBy": "height", "opacity": 0.7 } ] }
    ]
  },
  {
    "caption": "The tangent plane at $(1, 0.5)$: the red and green lines are the $x$- and $y$-direction tangents.",
    "objects": [
      { "id": "S", "surfaces": [ { "id": "f", "z": "x^2 + y^2", "domain": { "disk": 1.6 }, "colorBy": "height", "opacity": 0.7, "tangentPlane": { "at": [1, 0.5] } } ] }
    ]
  },
  {
    "caption": "Near the bottom, where $\\nabla f$ is small, the plane levels off.",
    "objects": [
      { "id": "S", "pitch": 35, "surfaces": [ { "id": "f", "z": "x^2 + y^2", "domain": { "disk": 1.6 }, "colorBy": "height", "opacity": 0.7, "tangentPlane": { "at": [0.4, 0.2] } } ] }
    ]
  }
]
```

The bowl sweeps in; the tangent plane draws (patch, then its two tangent lines and the point); in frame 3 it slides
along the surface to (0.4, 0.2) while the camera tilts down.
