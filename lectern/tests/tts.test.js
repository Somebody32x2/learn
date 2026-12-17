/**
 * Which recording a lecture plays (lectern/tts/voices.mjs pickVoice): the order gen.mjs writes into index.json; how
 * Gemini recordings are cut (cues.mjs); which lines can be cut from physics2's old recordings (reuse.mjs).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, VOICES, keptVoices, pickVoice, recordsVoice, upgradeOf } from '../tts/voices.mjs';
import { cues, spokenTags } from '../tts/cues.mjs';
import { PAUSES, pieces, spoken } from '../tts/speech.mjs';
import { cutTexts, findRun, matchLine, reusableCounts, sectionsOf, words } from '../tts/reuse.mjs';

const order = ['gemini', 'fish', 'kokoro']; // upgrade, voice, previous
const counts = (c) => (v) => c[v] ?? 0;

test('a complete upgrade replaces the lecture; one still in progress does not', () => {
  assert.equal(pickVoice(order, counts({ gemini: 30, fish: 30, kokoro: 30 }), 30), 'gemini');
  assert.equal(pickVoice(order, counts({ gemini: 12, fish: 30, kokoro: 30 }), 30), 'fish');
  assert.equal(pickVoice(order, counts({ gemini: 12, fish: 20, kokoro: 30 }), 30), 'kokoro');
});

test('an edited line keeps the lecture in the voice with the most clips until it is recorded again', () => {
  // gemini lost one clip to an edit, fish clips were deleted when gemini took over
  assert.equal(pickVoice(order, counts({ gemini: 29 }), 30), 'gemini');
  assert.equal(pickVoice(order, counts({}), 30), null);
  assert.equal(pickVoice([null, 'fish', null], counts({ fish: 3 }), 30), 'fish');
});

// ---------- the course's `voice` in Kokoro (physics2) ----------

const kokoroCourse = { voice: 'kokoro-michael', upgrade: { '*': 'gemini-achird', charge: 'gemini-charon-2' } };
const fishCourse = { voice: 'fish-ethan', upgrade: 'gemini-achird' };

test('a Kokoro course plays Kokoro until Gemini has every line, then Gemini', () => {
  const kokoroFirst = (c) => pickVoice([upgradeOf(kokoroCourse, 'field'), kokoroCourse.voice, null], counts(c), 30);
  assert.equal(kokoroFirst({ 'gemini-achird': 12, 'kokoro-michael': 30 }), 'kokoro-michael');
  assert.equal(kokoroFirst({ 'gemini-achird': 30, 'kokoro-michael': 30 }), 'gemini-achird');
  // before Kokoro is complete the most clips win (here Gemini's, cut from physics2's old recordings)
  assert.equal(kokoroFirst({ 'gemini-achird': 12, 'kokoro-michael': 4 }), 'gemini-achird');
});

test('Kokoro fills every lecture Gemini has not finished; Fish skips a lecture already playing Gemini', () => {
  const rec = (cfg, id, c) => recordsVoice(cfg, id, pickVoice([upgradeOf(cfg, id), cfg.voice], counts(c), 30), counts(c), 30);
  assert.equal(rec(kokoroCourse, 'field', { 'gemini-achird': 12 }), true); // plays Gemini's partial clips meanwhile
  assert.equal(rec(kokoroCourse, 'field', { 'gemini-achird': 29, 'kokoro-michael': 30 }), true); // an edited line
  assert.equal(rec(kokoroCourse, 'field', { 'gemini-achird': 30 }), false);
  assert.equal(rec(kokoroCourse, 'charge', { 'gemini-achird': 30 }), true); // charge's upgrade is Charon
  assert.equal(rec(fishCourse, 'x', { 'gemini-achird': 29 }), false); // Gemini records the edited line
  assert.equal(rec(fishCourse, 'x', { 'gemini-achird': 12, 'fish-ethan': 30 }), true);
  assert.equal(rec({ upgrade: 'gemini-achird' }, 'x', {}), false); // no course voice
});

test('pruning keeps the voice candidates of a lecture, whether or not this machine can record them', () => {
  const kept = (cfg, id, c) => keptVoices(cfg, id, pickVoice([upgradeOf(cfg, id), cfg.voice], counts(c), 30), counts(c), 30).sort();
  // the Pi cannot record Kokoro: its clips stay while Gemini is in progress, even if Gemini plays meanwhile
  assert.deepEqual(kept(kokoroCourse, 'field', { 'gemini-achird': 12, 'kokoro-michael': 3 }), ['gemini-achird', 'kokoro-michael']);
  assert.deepEqual(kept(kokoroCourse, 'field', { 'gemini-achird': 12 }), ['gemini-achird', 'kokoro-michael']);
  assert.deepEqual(kept(kokoroCourse, 'charge', { 'gemini-charon-2': 30, 'kokoro-michael': 30 }), ['gemini-charon-2']);
  // Gemini in progress after an edit: the Fish clips stay too
  assert.deepEqual(kept(fishCourse, 'x', { 'gemini-achird': 29, 'fish-ethan': 30 }), ['fish-ethan', 'gemini-achird']);
  assert.deepEqual(kept({ upgrade: 'gemini-achird' }, 'x', { 'gemini-achird': 5 }), ['gemini-achird']);
});

test('Kokoro pieces: pause tags become silences, math its words, long text chunks at sentence ends', () => {
  assert.deepEqual(pieces('The field is $E = 3.5${E equals 3.5} newtons per coulomb. <short pause> Double it. <long pause>'), [
    { text: 'The field is E equals 3.5 newtons per coulomb.', pause: PAUSES['short pause'] },
    { text: 'Double it.', pause: 0 }, // a clip ends on its last word
  ]);
  assert.deepEqual(pieces('<pause> One. <pause> <short pause> Two.'), [
    { text: 'One.', pause: PAUSES.pause + PAUSES['short pause'] },
    { text: 'Two.', pause: 0 },
  ]);
  const long = pieces('First sentence here. Second one is 2.5 m long. Third!', { max: 30 });
  assert.deepEqual(long.map((p) => p.text), ['First sentence here.', 'Second one is 2.5 m long.', 'Third!']);
  assert.ok(pieces('word '.repeat(200)).every((p) => p.text.length <= 400));
  assert.deepEqual(pieces(''), []);
});

test('Gemini is sent no pause tags, and a recording that reads one aloud is caught', () => {
  const say = 'First the trap. <short pause> Then the handler <pause> runs. <long pause> Done.';
  assert.doesNotMatch(spoken(say), /pause|<|>|\[/i);
  const w = (words) => words.split(' ').map((x, i) => ({ w: x, s: i, e: i + 0.5 }));
  assert.deepEqual(spokenTags(w('first the trap short pause then'), spoken(say)).map((x) => x.w), ['pause']);
  assert.deepEqual(spokenTags(w('first the trap then the handler runs'), spoken(say)), []);
  // a line that really says "pause" is not flagged
  assert.deepEqual(spokenTags(w('press pause to stop'), 'Press pause to stop.'), []);
});

/** Heard words for a script, one word every 0.4 s and a 0.6 s pause between lines; `swap` replaces heard words. */
function hear(lines, swap = {}) {
  const out = [];
  let t = 0;
  for (const line of lines) {
    for (const w of line.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean)) {
      for (const h of (swap[w] ?? w).split(' ')) out.push({ w: h, s: +t.toFixed(2), e: +(t += 0.3).toFixed(2) }), (t += 0.1);
    }
    t += 0.6;
  }
  return { heard: out, dur: t };
}

test('Gemini cuts: a misheard opening is placed by the words around it, not taken by a look-alike line', () => {
  const lines = [
    'Here is the simplest possible kernel module: two functions and three macros.',
    'module init names the function the kernel calls when the module is loaded.',
    'module exit names the cleanup function the kernel calls just before it is removed.',
  ];
  // as Vosk heard the real recording: "module and knit names", "to potions", "colonel"
  const { heard, dur } = hear(lines, { init: 'and knit', two: 'to', functions: 'potions', kernel: 'colonel' });
  const t = cues(dur, lines, heard);
  const at = (w, from = 0) => heard.findIndex((h, i) => i >= from && h.w === w);
  assert.ok(t, 'cut');
  assert.ok(Math.abs(t[1][0] - heard[at('module', at('macros'))].s) < 0.31, `line 2 starts at its own "module": ${t[1][0]}`);
  assert.ok(Math.abs(t[2][0] - heard[at('exit') - 1].s) < 0.31, `line 3 starts at "module exit": ${t[2][0]}`);
});

test('Gemini cuts: a word the recognizer splits across the boundary stays with its line', () => {
  const lines = ['rmmod runs the exit function, as long as nothing is still using it.', 'lsmod lists every module that is loaded.'];
  // heard "using an ls | mod lists": the alignment pairs "lsmod" with "mod"; the pause is before "ls"
  const { heard, dur } = hear(lines, { it: 'an', lsmod: 'ls mod' });
  const ls = heard.findIndex((h) => h.w === 'ls');
  heard[ls].s += 0.6; // the pause between the lines sits before "ls", none between "ls" and "mod"
  heard[ls].e += 0.6;
  for (const h of heard.slice(ls + 1)) (h.s += 0.6), (h.e += 0.6);
  const t = cues(dur + 0.6, lines, heard);
  assert.ok(t && t[1][0] < heard[ls].s, `line 2 starts before "ls": ${t?.[1][0]}`);
});

test('Gemini cuts: a recording missing a line is not cut', () => {
  const lines = ['The first line says one thing.', 'The second line says another thing entirely.', 'And the third line ends it.'];
  const { heard, dur } = hear([lines[0], lines[2]]);
  assert.equal(cues(dur, lines, heard), null);
});

// ---------- reusing physics2's recordings (reuse.mjs, voices.mjs upgradeOf) ----------

test('a per-lecture Gemini voice: a slug for the course, or an object with a default and overrides', () => {
  assert.equal(upgradeOf({ upgrade: 'gemini-achird' }, 'any'), 'gemini-achird');
  assert.equal(upgradeOf({ voice: 'fish-ethan' }, 'any'), null);
  const cfg = { upgrade: { '*': 'gemini-achird', field: 'gemini-charon-2' } };
  assert.equal(upgradeOf(cfg, 'field'), 'gemini-charon-2');
  assert.equal(upgradeOf(cfg, 'charge'), 'gemini-achird');
  assert.equal(upgradeOf({ upgrade: { field: 'gemini-charon-2' } }, 'charge'), null);
});

test('physics2 is Kokoro until Gemini, published, reuses the old site recordings, and comes last for the daily quota', () => {
  const p = COURSES.physics2;
  assert.equal(Object.keys(COURSES).at(-1), 'physics2');
  assert.equal(VOICES[p.voice]?.engine, 'kokoro');
  assert.equal(p.private, undefined);
  assert.equal(p.reuse, 'physics2');
  for (const v of Object.values(p.upgrade)) assert.equal(VOICES[v]?.engine, 'gemini');
});

test('findRun: a line at the start, the end, the middle, or nowhere in a section', () => {
  const sec = words('Charge comes in two kinds. Like charges repel; unlike charges attract.');
  assert.equal(findRun(words('Charge comes in two kinds.'), sec), 0);
  assert.equal(findRun(words('unlike charges attract'), sec), sec.length - 3);
  assert.equal(findRun(words('two kinds, like charges'), sec), 3);
  assert.equal(findRun(words('like charges attract'), sec), -1); // the words occur, but not in a row
  assert.equal(findRun([], sec), -1);
  assert.equal(findRun(sec.concat('more'), sec), -1);
});

test('matching compares spoken words: math by its words, pause tags, punctuation and case ignored', () => {
  assert.deepEqual(words('$F = k\\frac{|q_1||q_2|}{r^2}${F equals k, times q one} <short pause> NOW, uranium-238.'), [
    'f', 'equals', 'k', 'times', 'q', 'one', 'now', 'uranium', '238',
  ]);
  assert.deepEqual(words('It’s here.'), words("it's here"));
});

/** Two physics2 recordings: a Charon one with Vosk words, an Achird one without. */
const manifests = [
  {
    chapter: 'charge',
    blocks: [
      { section: 0, voice: 'Charon', src: 'audio/aaa.mp3', start: 0, end: 4, text: 'Physics One was about forces in general.' },
      { section: 0, voice: 'Charon', src: 'audio/aaa.mp3', start: 4, end: 9, text: 'And it all starts with charge. Charge comes in two kinds.' },
      { section: 1, voice: 'Achird', src: 'audio/bbb.mp3', start: 0, end: 3, text: 'Back to r naught, and the force returns.' },
      { section: 1, voice: 'Achird', src: 'audio/bbb.mp3', start: 3, end: 6, text: 'Now triple the left charge.' },
      { section: 2, voice: 'Achird', src: null, text: 'A block never recorded is never reused.' },
    ],
  },
  // the same recording listed by another chapter (identical request) adds no blocks
  { chapter: 'field', blocks: [{ section: 4, voice: 'Charon', src: 'audio/aaa.mp3', text: 'Physics One was about forces in general.' }] },
];
const sections = sectionsOf(manifests, (src) => src === 'audio/aaa.mp3');

test('sections: one per recording, its blocks as word ranges', () => {
  assert.equal(sections.length, 2);
  const [a, b] = sections;
  assert.deepEqual([a.voice, a.timed, b.voice, b.timed], ['Charon', true, 'Achird', false]);
  assert.deepEqual(a.blocks.map((x) => [x.from, x.to]), [[0, 7], [7, 18]]);
});

test('matchLine: a line spanning two blocks, at the start, a voice mismatch, untimed whole blocks only', () => {
  const span = matchLine(sections, 'Charon', words('in general. And it all starts with charge.'));
  assert.equal(span.section.src, 'audio/aaa.mp3');
  assert.equal(span.at, 5);
  assert.equal(span.block, null);
  assert.equal(matchLine(sections, 'Charon', words('Physics One was about forces')).at, 0);
  assert.equal(matchLine(sections, 'Achird', words('Physics One was about forces')), null); // recorded by Charon only
  assert.equal(matchLine(sections, 'Charon', words('Now triple the left charge.')), null);
  // no Vosk words: only a whole block, cut at its start and end
  const whole = matchLine(sections, 'Achird', words('Now triple the left charge.'));
  assert.deepEqual([whole.block.start, whole.block.end], [3, 6]);
  assert.equal(matchLine(sections, 'Achird', words('triple the left charge')), null);
  assert.equal(matchLine(sections, 'Achird', words('A block never recorded is never reused.')), null);
  assert.equal(matchLine(sections, 'Charon', words('in general')), null); // too short to place
  assert.equal(matchLine(sections, 'Charon', words('Charge comes in three kinds.')), null);
});

test('cutTexts: the words around the line become the lines before and after it', () => {
  const [a] = sections;
  assert.deepEqual(cutTexts(a, 0, 7, 'Physics One was about forces in general.'), {
    texts: ['Physics One was about forces in general.', 'and it all starts with charge charge comes in two kinds'],
    index: 0,
  });
  const end = cutTexts(a, 13, 5, 'Charge comes in two kinds.');
  assert.deepEqual([end.texts.length, end.index, end.texts[1]], [2, 1, 'Charge comes in two kinds.']);
  const mid = cutTexts(a, 5, 8, 'in general. And it all starts with charge.');
  assert.deepEqual([mid.texts.length, mid.index], [3, 1]);
});

test('a line cut out of the middle of a recording starts and ends at its own words', () => {
  const sec = ['Physics One was about forces in general.', 'And it all starts with charge. Charge comes in two kinds.'];
  // heard with a pause after every sentence, as Gemini reads
  const { heard, dur } = hear(sec.flatMap((t) => t.match(/[^.]+\./g)));
  const [s] = sectionsOf([{ chapter: 'c', blocks: sec.map((text) => ({ section: 0, voice: 'Charon', src: 'audio/x.mp3', text })) }], () => true);
  const say = 'And it all starts with charge.';
  const m = matchLine([s], 'Charon', words(say));
  const { texts, index } = cutTexts(s, m.at, words(say).length, spoken(say));
  const [from, to] = cues(dur, texts, heard)[index];
  assert.deepEqual(heard.filter((h) => h.s >= from && h.e <= to).map((h) => h.w), words(say));
});

test('reusableCounts: lines each voice could reuse', () => {
  const lines = ['Physics One was about forces in general.', 'Now triple the left charge.', 'Something never said before.'].map(words);
  assert.deepEqual(reusableCounts(sections, lines, ['Achird', 'Charon']), { Achird: 1, Charon: 1 });
});
