# Hub scenes

The hub's hero is a chalkboard that tours the classes: one scene from each class in turn, then round again
with each class's next scene. A scene is a small, true drawing of one real idea from the class, written in
the class's chalk, with its line of maths beside it and a caption naming the lecture or topic it comes from.

This folder holds one file per class, `hub/scenes/<slug>.js`. This guide is for whoever adds a course: how
scenes are loaded, the API they draw with, how to choose them, and how to check one before it ships.

## How the hub finds scenes

- The hub lists the classes in `subjects.js`. For each one it imports `hub/scenes/<slug>.js` (a dynamic
  import, by slug). No registry: adding the file is enough.
- A class without a scene file still shows: the hub draws its `art` mark (the 160 × 72 SVG in its
  `subjects.js` entry) as a single default scene. The browser logs a 404 for the missing file until you add
  one.
- The class's chalk is the `color` field of its `subjects.js` entry (and of its lectern `course.js`). Scenes
  never name a colour: they draw in "the class's chalk" and white chalk, and the board fills in the pigment.
- A private class (one served by its own site in front of the public hub) ships its scene file on that site
  at the same path, `hub/scenes/<slug>.js`. It imports `../board.js` and `../kit.js` like any other and
  resolves them to the public hub's copies.

## The file

A scene file default-exports an array of 3 or 4 scene objects:

```js
import { prog, stations, lerp, clamp } from '../board.js';
import { mark, line, circ, arrow, fmt } from '../kit.js';

const heap = {
  id: 'heap',                       // unique within the class
  name: 'A heap as a tree and as an array', // the caption: "<name>, from <source>"; sentence case, no period
  tex: '\\text{parent}(i) = \\lfloor (i-1)/2 \\rfloor', // the line of maths (KaTeX), one line
  src: { topic: 'Heaps' },          // or { lecture: '<lecture id in course.js>' }
  dur: 10.5,                        // seconds on the board before the tour moves on
  still: 8.0,                       // the frame shown paused and with reduced motion
  box: [180, 110],                  // flat scenes: the logical drawing box (default 180 × 110)
  draw(g, t) { /* ... */ },         // flat scenes: draw the frame at time t
  mark: mark(/* ... */),            // the 60 × 36 line-art mark shown in the class's row
};

export default [heap /* , ... */];
```

A scene is either **flat** (`box` + `draw`) or a **mesh** (`mesh: { ... }`), never both.

### Where a scene comes from: `src`

- `{ lecture: '<id>' }` for a lectern course: the id of a lecture in `<slug>/course.js`. The caption shows that
  lecture's title and links to it. The hub only loads `course.js` when such a scene comes up.
- `{ topic: '<title>' }` for any class: the exact `title` of one of the class's `topics` in `subjects.js`. The
  caption links to that topic.
- No `src` (or one that doesn't match) captions the scene with the class itself. Treat that as a bug to fix:
  every scene should point at the place in the class where its idea is taught.

### Time

`t` is the scene's own clock in seconds. It starts at 0 when the scene comes on, stops while the figure is
paused or off screen, and the tour moves on at `t = dur`. During the last 0.7 s the board wipes itself left to
right, so finish the idea by `dur - 0.8`. Plan 9 to 12 seconds.

Helpers from `board.js`:

| helper | what it gives |
|---|---|
| `prog(t, a, b)` | eased 0 → 1 as `t` goes from `a` to `b`; the usual way to reveal an element (`p: prog(t, 1.2, 2.0)`) |
| `stations(t, n, { start, hold, glide, loop })` | a value that rests at `n` stops and glides between them: `{ k, next, s }` (stop reached, next stop, eased glide 0 → 1). Numbers written at a stop always match the figure |
| `lerp(a, b, s)`, `clamp(v, a, b)`, `easeInOut(p)`, `easeOut(p)` | the obvious |

`still` is the time of the frame a visitor with reduced motion sees, and of the frame shown when someone steps
to the scene while the board is paused. It must be a complete, true picture of the idea on its own: everything
drawn, labels in place, the result visible. Choose it by previewing frames (`&t=`, below), not by guessing.

### Flat scenes: the chalk API

`draw(g, t)` draws in the logical units of `box` (180 × 110 unless you set it); the board scales the box to fit
the figure at any size. Every primitive takes an options object `o`:

| option | meaning |
|---|---|
| `c` | ink: `'c'` the class's chalk (default for strokes), `'w'` white chalk (default for text), `'d'` white pressed lightly (axes, guides, secondary labels), `'f'` the class's chalk, faint, `'b'` the board itself (to cut a shape out) |
| `w` | weight: default is the full chalk stroke, `2` is the thin stroke |
| `p` | how much is drawn, 0 → 1: strokes draw along their length, circles round their arc, text and fills fade in |
| `a` | extra opacity |
| `dash` | dash pattern in screen pixels, e.g. `[3, 4]` |
| `fill`, `fc`, `noStroke` | fill opacity (0 → 1), fill ink if different from `c`, skip the outline |
| `head` | arrowhead size in screen pixels |

| primitive | draws |
|---|---|
| `g.line(x1, y1, x2, y2, o)` | a segment |
| `g.path(pts, o)` | a polyline through `[[x, y], ...]` (`o.close` closes it once fully drawn) |
| `g.arrow(x1, y1, x2, y2, o)`, `g.arrowPath(pts, o)` | the same with an arrowhead on the drawn end |
| `g.curve(fn, a, b, o)` | the curve `u ↦ fn(u) = [x, y]` for `u` in `[a, b]` (`o.n` samples, default 64); returns its points |
| `g.circle(x, y, r, o)` | a circle (`o.a0` start angle) |
| `g.node(x, y, r, o)` | a tree or graph vertex: a ring filled with the board (or with chalk if `o.fill`) |
| `g.rect(x, y, w, h, o)` | a rectangle |
| `g.text(str, x, y, o)` | a label: `o.size` in logical units (default 5), `o.font` `'mono'` (default), `'sans'` or `'serif'`, `o.align`, `o.base`, `o.weight`; never smaller than 11 px on screen (10.5 px on a phone) |
| `g.measure(str, o)` | a label's width in logical units |
| `g.clip(pts)` … `g.unclip()` | keep what is drawn in between inside a polygon |
| `g.svg(markup, x, y, w, h, o)` | an SVG line drawing fitted into a box; `o.p` chalks its shapes on one after another |
| `g.small` | true on a phone-sized figure: drop a secondary label or thin out a grid |
| `g.px(n)` | `n` screen pixels in logical units |

### Mesh scenes: a surface you can turn

A mesh scene draws a height field `z = f(x, y, t)` over `[-1, 1]²`, turned in 3D. Visitors can drag it or turn it
with the arrow keys; it also sways slowly on its own.

```js
mesh: {
  f: (x, y, t) => 0.4 * (x * x - y * y), // the surface; keep z within about ±0.8
  yaw: -0.62, pitch: 0.58,              // the starting view (radians)
  zoom: 1, lift: 0, sway: 0.38,         // scale, vertical shift (fraction of height), sway amplitude
  floor: -0.82,                         // height of the faint floor grid, or false for none
  meshAlpha: 0.7,                       // opacity of the surface's chalk lines
  overlay(o, t) { /* curves, patches, points and labels in the same 3D space */ },
}
```

Everything an overlay adds is depth-sorted with the surface, so the near side of the surface hides what is
behind it:

| overlay call | draws |
|---|---|
| `o.curve(pts, opts)` | a 3D polyline `[[x, y, z], ...]`; `opts.p` draws part of it, `opts.arrow` adds a head, `opts.floor` lays it on the floor (not scaled by the surface's rise), `opts.bias` pulls it toward the eye when it sits on the surface |
| `o.patch(r, nu, nv, opts)` | a patch `r(u, v) = [x, y, z]` on `[0, 1]²` (a tangent plane, a region): filled with the board, ruled in `opts.c` (`opts.wash`, `opts.alpha`) |
| `o.point(v, opts)` | a chalk dot (`opts.r` radius in pixels) |
| `o.label(v, str, opts)` | a mono label beside a point (`opts.dx`, `opts.dy` in pixels) |
| `o.floorZ`, `o.t`, `o.proj(x, y, z)` | the floor's height, the clock, a point's screen position |

### The mark: `kit.js`

Each scene has a mark: a small line drawing in a 60 × 36 box, shown in the class's row (at 80 × 48, or 60 × 44 on a
phone) and redrawn stroke by stroke when the scene comes on. Build it from the scene's own numbers with the
helpers in `kit.js`, so a tangent in the mark really is tangent:

- `mark(...parts)` wraps the parts in the 60 × 36 SVG.
- `line(pts, cls)`, `poly(pts, cls)`, `path(d, cls)` with `d(pts, close)`, `circ(x, y, r, cls)`,
  `ell(x, y, rx, ry, cls)`, `box(x, y, w, h, cls, rx)`, `plot(fn, a, b, n, cls)`, `arrow(x1, y1, x2, y2, cls, h)`,
  `link(a, b, r, cls)` (an edge between two nodes of radius `r`, stopping at their rims).
- Classes: none = the class's chalk at full weight, `t` thin, `w` white chalk, `dot` filled with the class's
  chalk, `wdot` filled white, `soft` a translucent chalk fill, `dash` dashed. Combine them: `'t w'`.
- Keep it to 3–8 shapes. It must read at 60 px wide: one idea, no text.

`kit.js` also has `fmt(x, d)` (a number with a real minus sign and no `-0`), `hex(n, w)`, `sub(n)`
(subscript digits) and `contours(f, levels, n)` (level curves of `f` over `[-1, 1]²` as segments, for a mesh's
contour lines).

## Choosing the scenes

Three or four per class. For each, ask what a student would most want to *see move* in that part of the course.

1. **One per unit, the most striking real idea in it.** Go through the course's units and pick, from each, the
   one picture the lectures build up to: the rotation that rebalances the tree, the gradient crossing the level
   curves, the page walk. Spread the scenes over the course; don't take two from one unit while another has
   none.
2. **Cite it.** Every scene has a `src` pointing at the lecture or topic where the idea is taught, and its
   `name` says what the picture shows in that lecture's own terms (check the lecture's titles and wording:
   the same register names, the same notation, the same example if it has a memorable one).
3. **Compute every number.** Every label, value and coordinate the scene shows comes out of code in the file: run
   the algorithm, solve the system, evaluate the function. Never type in a result. If the scene states that a
   sum approaches 2π, the code computes the partial sums and 2π.
4. **One colour.** Draw in the class's chalk (`'c'`), white chalk (`'w'`) and light white (`'d'`); `'f'` for faint
   chalk. No other colours, no gradients, no fills beyond chalk washes.
5. **Legible at 390 px.** On a phone the figure is about 360 × 200 px. Use `g.small` to drop secondary labels,
   keep text at the default sizes (the board enforces 11 px), and don't put more than about a dozen labels on
   the board.
6. **A still frame that stands alone** (see Time).
7. **The line of maths.** `tex` is the one relation the picture is about, short enough to fit on one line at
   390 px (the hub shrinks a long line rather than wrap it, so long ones become tiny).

### Performance budget

The board redraws every frame while the hero is on screen, so a scene's `draw` (or mesh `f` and `overlay`) runs
60 times a second.

- Precompute at module load: run the algorithm, build the states, trace the contours once (see how the
  scenes here build their `const` tables at the top). Per frame, only look things up and interpolate.
- No allocation-heavy work per frame: no sorting large arrays, no new `Path2D`s for unchanging shapes in a
  loop, no DOM access.
- Mesh resolution is fixed by the board (38 × 38 on a desktop, 26 × 26 on a phone); keep `f` to plain
  arithmetic and overlays to a few hundred segments.
- Flat scenes: keep to roughly 300 primitives per frame. A frame should take well under 4 ms on a laptop.
- A scene file is imported for every visit to the hub: keep it under about 15 KB.

## Checklist

- [ ] `hub/scenes/<slug>.js` default-exports 3–4 scenes, each with `id`, `name`, `tex`, `src`, `dur`, `still`,
      `mark`, and either `box` + `draw` or `mesh`.
- [ ] Every `src` resolves: the caption shows "<name>, from <lecture or topic title>", and the link opens it.
- [ ] Every number on the board is computed in the file.
- [ ] Only the class's chalk and white chalk; the class has a `color` in `subjects.js` (and in its lectern
      `course.js`): a new pigment, at least 4.5:1 contrast on the board `#1e1f20`, not violet.
- [ ] Each scene previewed at 1440 × 900, 1024 × 768, 390 × 844 and 320 × 640, playing and with reduced motion;
      the still frame is complete; nothing overflows the figure; labels readable.
- [ ] The scene finishes its idea before the wipe; the tour moves on cleanly.
- [ ] Marks read at row size and match their scenes.
- [ ] No errors in the console.
- [ ] Public classes: add the file to `SHELL` in `sw.js` and bump `VERSION`.

## Previewing one scene

Open the hub with:

- `?class=<slug>` to start the tour on that class and hold it there,
- `&scene=<i>` to start on its `i`-th scene (from 0),
- `&t=<seconds>` to pause on one frame of it, e.g. `?class=calc3&scene=2&t=8.8`.

Turn on reduced motion in the browser (or the OS) to see the still frames: the board then shows each
scene's `still` frame, paused. Use the scene stepper under the figure to go through a class's scenes, and drag
a mesh scene to check it from other angles.
