# Physics II (PHYS 1742): lecture plan and status

The lecture version of the hub's `physics2/` chapter site (`~/Coding/learn/physics2/`, read-only source): one
lecture per chapter (two where a chapter is long), in the site's order and unit grouping (`src/lessons/index.js`).
Numbers come from `model/` (ported verbatim from the site's `src/model/`, tests in `tests/`); every carried-over
quiz keeps its id (beat id = the site's question id without the chapter prefix) so saved progress stays compatible.
Private until reviewed (`private` in `lectern/tts/voices.mjs`; never copied to the public repo: the hub's own
`physics2/` is the chapter site). Narration: Gemini, one voice per lecture, reusing the site's recordings where a
line's words match (`lectern/tts/README.md`, "Reusing physics2's recordings").

## Status

All 21 chapters are converted (one lecture each, in the site's order and units) and the final review page has 6
sections. Every lecture passes the structural tests (`lectern/tests/lectures.test.js`), its own key tests
(`tests/<id>.test.js`), the layout audit (`#/audit/<id>`, every step) and a phone-width run with no console errors;
a visual pass looked at the end of every scene. Narration: every lecture plays local Kokoro (`kokoro-michael`,
recorded on the desktop with `gen.mjs physics2 --kokoro`) until Gemini has all of its lines; Gemini is queued in
`lectern/tts/voices.mjs`, each lecture in the voice whose old physics2 recordings it reuses most (`gen.mjs
--reuse-report`), and the nightly `daily.sh` records it after os and matrix.

**Published 2026-12-17**, replacing the hub's chapter site (its last commit is the hub tag `physics2-chapters`; saved
progress carries over, since carried questions keep their ids).

**Polish pass (2026-12-17):** every try, blanks, workout, explain and review item has progressive hints and a
step-by-step solution (what is asked, the law and why, substitution with units, result, a check); physics errors
fixed (potential `like-midpoint` spacing, field `half-speed` hitting the plate, the Compton $m_e$, the grating's
highest order when $d/\lambda$ is whole, induction's `lenz-away` magnet, current's drift-number typo, and more); an
equation sheet completed (`sheet-circuits`, `sheet-light-quantum`: equations has 13 scenes).

**Practice problems (Ch. 1–8):** the review sections `electric` and `circuits` are split into one topic per chapter
(`charge`, `field`, `gauss`, `potential`, `capacitance`, `current`, `dc-circuits`, `rc`; 45 + 49 fixed items, 13 + 23
generators, multi-part `written` problems with checkable parts), linked from those lectures (`practice` in
`course.js`), their end cards and the two units. `#/audit/review` audits every review figure (fixed items and 12
seeds of each generator): clean.

### Checks per lecture: the site's checkpoints vs the lectures

| Lecture | Old: quiz questions + labs | New: scenes | carried + new questions (try) | blanks | workouts (derivations, New numbers) | explain | labs | checks total (old → new) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| overview | 3 + 0 | 10 | 3 + 5 | 1 | 3 (0, 2) | 1 | 0 | 3 → 13 |
| charge | 3 + 1 | 7 | 3 + 4 | 1 | 3 (1, 2) | 1 | 1 | 4 → 13 |
| field | 4 + 1 | 9 | 4 + 4 | 1 | 3 (1, 2) | 1 | 1 | 5 → 14 |
| gauss | 4 + 0 | 8 | 4 + 5 | 1 | 3 (1, 2) | 1 | 0 | 4 → 14 |
| potential | 4 + 1 | 12 | 4 + 4 | 1 | 3 (1, 2) | 1 | 1 | 5 → 14 |
| capacitance | 4 + 0 | 15 | 4 + 5 | 1 | 3 (1, 2) | 1 | 0 | 4 → 14 |
| current | 4 + 0 | 14 | 4 + 4 | 1 | 3 (1, 2) | 1 | 0 | 4 → 13 |
| dc-circuits | 4 + 0 | 12 | 4 + 5 | 1 | 3 (1, 2) | 1 | 0 | 4 → 14 |
| rc | 4 + 1 | 11 | 4 + 4 | 1 | 3 (1, 1) | 1 | 1 | 5 → 14 |
| magnetic-force | 4 + 0 | 13 | 4 + 6 | 1 | 5 (1, 4) | 1 | 0 | 4 → 17 |
| magnetic-sources | 4 + 0 | 17 | 4 + 5 | 1 | 3 (1, 1) | 1 | 0 | 4 → 14 |
| induction | 4 + 0 | 16 | 4 + 5 | 1 | 3 (1, 1) | 1 | 0 | 4 → 14 |
| inductance | 4 + 2 | 14 | 4 + 5 | 1 | 4 (1, 1) | 1 | 2 | 6 → 17 |
| em-waves | 4 + 0 | 11 | 4 + 4 | 1 | 3 (1, 2) | 1 | 0 | 4 → 13 |
| rays | 4 + 2 | 13 | 4 + 4 | 1 | 4 (1, 2) | 1 | 2 | 6 → 16 |
| interference | 4 + 0 | 15 | 4 + 5 | 1 | 4 (1, 2) | 1 | 0 | 4 → 15 |
| diffraction | 4 + 1 | 14 | 4 + 4 | 1 | 4 (1, 3) | 1 | 1 | 5 → 15 |
| photons | 4 + 0 | 13 | 4 + 5 | 1 | 4 (1, 1) | 1 | 0 | 4 → 15 |
| atoms | 4 + 0 | 11 | 4 + 5 | 1 | 4 (1, 3) | 1 | 0 | 4 → 15 |
| nuclear | 4 + 0 | 15 | 4 + 4 | 1 | 4 (1, 3) | 1 | 0 | 4 → 14 |
| equations | 4 + 0 | 11 | 4 + 5 | 1 | 2 (0, 2) | 1 | 0 | 4 → 13 |
| **total** | | | | | | | | **91 → 301** |


Every site question is carried with its id (an explanation on every option now), every site lab is a lab beat, and
each lecture adds new questions, a blanks derivation, numeric workouts (most with New numbers), a written
derivation (except overview and equations) and one explain-back. The final review adds 84 quick questions, 45
written problems and 6 explain-backs across electric fields, circuits, magnetism, optics, quantum and cumulative
problems.

## Shared helpers (`lib/`)

`circuits.js` (schematics), `magnetism.js` (B fields, movers, wires), `quantum.js` (levels, photons, spectra),
`waves.js` (waves, slits, fringes, films), `optics.js` (lenses, mirrors, rays), `phys.js` (charges, field vectors
and lines, equipotentials, plates). Each file's header lists its exports.
