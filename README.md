# Learn

Interactive lessons: figures you can step through, a checkpoint after every idea, and practice that shows
exactly where an answer went wrong. This repo is the hub page plus one folder per subject.

| Path | What it is |
|---|---|
| `/` | the hub: a chalkboard that tours one scene from each class (`hub/`, scenes in `hub/scenes/`), then the class list (`subjects.js`); installable as one app (`manifest.webmanifest`, `sw.js`) |
| [`dsa/`](dsa/) | Data Structures & Algorithms: analysis and recursion, trees and AVL rotations, the master theorem, priority queues and heaps, maps and hash tables, graphs, disjoint partitions and union-find, Dijkstra's algorithm, Huffman coding, dominance; extras beyond the syllabus |
| [`physics2/`](physics2/) | Physics II: narrated, animated lectures on fields, circuits, magnetism, light and optics, photons, atoms and nuclei, with practice problem sets (step-by-step solutions) for the electric-field and circuit units and a final review |
| [`matrix/`](matrix/) | Matrix Algebra: narrated, animated lectures following Lay, chapters 1–7, then block matrices and the Jordan canonical form, with practice after every idea |
| [`foundations/`](foundations/) | Foundations of Higher Math: logic, proofs, sets, functions, relations, induction, counting, cardinality, narrated |
| [`calc3/`](calc3/) | Calculus III: narrated lectures with live 3D surfaces, solids and vector fields, following the workbook chapters 1–5 |
| [`os/`](os/) | Operating Systems: narrated lectures on the Linux kernel (system calls to interrupts) with syntax-highlighted code, following the WashU CSE 4202 schedule, plus supplementary classic OS topics from OSTEP |
| [`ldm/`](ldm/) | Logic and Discrete Mathematics: narrated lectures following the WashU CSE 2400 schedule (logic, proofs, sets, functions, induction, counting, relations, graphs, finite automata and regular languages), plus supplementary units from recurrences to computability |
| [`lectern/`](lectern/) | the lecture engine behind `matrix/`, `foundations/`, `calc3/`, `os/`, `ldm/` and `physics2/` (see `lectern/CONTRACT.md`) |
| [`lab/`](lab/) | the lab: calculators and explorers for every class (flux, integrals, surfaces, row reduction, truth tables…), built on `lectern/` |

## Run locally

Static files, no build step, no dependencies (Node 22+ for the dev server and tests).

```sh
npm start     # http://localhost:5173 (the hub; subjects at /dsa/, /physics2/, …)
npm test      # every subject's model tests (node:test)
```

## Serving

`Dockerfile` serves the repo with nginx (`nginx.conf`), minus tests, narration tooling and docs
(`.dockerignore`). Every URL in the site is relative, so it works at a domain root or under a path prefix
that a reverse proxy strips. Each `index.html` adds the trailing slash it needs, and `nginx.conf` serves
folder indexes itself instead of redirecting (a redirect would lose the stripped prefix).

The service worker's scope is the hub's folder, so it covers every subject: installing the hub installs
them all, and any page you have opened works offline afterwards. Pages are network-first, with the cache as the
fallback: with the device offline a saved page opens at once, and when the network hangs a saved page opens after
1.2 s (4 s for a page with no copy, then the "You're offline" page); after a failed or timed-out request, copies
answer at once until the network answers again. Scripts, styles, fonts and images come from the cache while their
top-level folder is unchanged: the worker checks each folder's `offline-files.txt` (its ETag) once per page load,
waiting at most 0.7 s for it, so a deploy shows on the next load. On `localhost` they stay network-first, since
`npm start` writes the lists only once.

A class's details sheet on the hub (its size on the row) can also save the whole class for offline use,
narration included (`hub/offline.js`): it downloads the hub, `lectern/`, `lab/`, the class's folder and any
folders its `subjects.js` entry lists in `offline` (e.g. `offline: ['extra-folder/']`) into a cache of their own
that new service-worker versions keep. It reads what to download from `offline-files.txt`
lists (`<bytes> <version> <path>`) that `offline-files.mjs` writes at the root and in each top-level folder;
`npm start` and the Docker build run it, and the lists are not committed. The private tutor generates the same
lists. Saved classes stay current by themselves: every page tells the service worker a few seconds after it has
loaded online, or when the device comes back online (`resume.js`), and at most every 15 minutes the worker fetches
the lists again and downloads only the files whose version changed, and deletes those no longer listed, in the
background while no page is loading (`hub/offline-sync.js`, shared by the hub and the worker). The Downloads sheet
turns that off for the device ("Keep saved classes up to date automatically"). A saved class says how much Update
would download, or that it is up to date.

`resume.js` (a classic script every page includes early in `<head>`: `resume.js` on the hub, `../resume.js` or
`../../resume.js` below it) remembers the last lesson page and its scroll position in `localStorage`
(`learn.resume.v1`, device-local). The hub shows a "Continue where you left off" card for it, and the installed
app reopens there on launch. A class's row on the hub opens it; its size opens a sheet with its lectures (lectern
courses, read from `<slug>/course.js`) or its topics, with the checkpoints solved in each.

`resume.js` also counts study time on lesson pages: time with the page visible and in use (input, scrolling or
narration within the last two minutes), per subject and day, practice apart. A practice view calls
`window.learnStudy.kind('practice')` while it is open and `kind('lesson')` when it closes. The hub shows today's
and this week's time under the "Continue" card, and each class's in its sheet (`hub/study.js`).

## Adding a subject

1. Create `<slug>/` with its own `index.html` (copy the head of `dsa/index.html`: the trailing-slash
   script, `../resume.js`, the hub's `../manifest.webmanifest`, and the `../sw.js` registration with scope `../`).
2. Give it a `package.json` with `"type": "module"` and its tests under `<slug>/tests/`, then add those
   tests to the root `package.json` `test` script.
3. Add an entry to `subjects.js` with relative links (`<slug>/`): `title`, `course` (code first), `short`, `line`
   and `size` for its row, `blurb` and `topics` for its sheet, `art` (a 160 × 72 line-art SVG), and `color`, its
   chalk on the hub's board: a new pigment with at least 4.5:1 contrast on `#1e1f20`, not violet. A lectern course
   carries the same `color` in its `course.js`, and lists an "All lectures" topic linking to `<slug>/` itself:
   that topic is how the hub knows to read its lectures from `<slug>/course.js`.
4. Give it scenes for the hub's board: `hub/scenes/<slug>.js`, 3–4 drawings of real ideas from the class (the
   guide is [`hub/scenes/README.md`](hub/scenes/README.md); preview with `?class=<slug>&scene=<i>`). Until it has
   them, the board draws its `art`. Add the file to `SHELL` in `sw.js` and bump `VERSION`.

## License

MIT
