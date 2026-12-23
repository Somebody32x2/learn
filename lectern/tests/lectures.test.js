/**
 * Structure of every lecture of every subject (matrix/, foundations/), loaded the way the player and tts/gen.mjs
 * load them (course.js → entry.load()), without a DOM: lecture modules only touch the stage at runtime.
 *
 * Checks: course shape and unique lecture ids that match the lecture files; unique beat ids; scene beats (title,
 * scene(), ≥ 1 step, non-empty `say`, `do` a function or absent); interlude kinds and required fields (CONTRACT.md);
 * no `$…$` in narration without `{spoken words}` right after it; choice answers name existing choices; chips contain
 * their answer; every checkable answer spec accepts its own value; generate(rng(seed)) variants are well-formed and
 * self-check. The #/kit `lab` samples get the same interlude checks. A course's `review` (the final review page):
 * unique section ids, each module's id and title, unique item ids, and every item checked like a lecture interlude
 * (try, blanks, workout, explain), except that it carries no `say` (nothing on the review page is narrated). Units'
 * and lectures' `practice` links must name a topic (a unit's: or section) of the review that has questions. Also
 * unit tests for tts/speech.mjs (narration → spoken words). Subjects without course.js are skipped.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { check, exprRevealText } from '../src/core/answer.js';
import { rng } from '../src/core/hash.js';
import { texNum } from '../src/core/calc.js';
import { spoken } from '../tts/speech.mjs';
import { loadCourseBank } from '../src/practice/beats.js';
import { validateItem, generateItem } from '../src/practice/bank.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SUBJECTS = ['matrix', 'foundations', 'calc3', 'os', 'systems-lectures', 'ldm', 'physics2'];
const KINDS = ['try', 'blanks', 'workout', 'explain', 'lab'];
const SPEC_TYPES = ['number', 'vector', 'matrix', 'basis', 'span', 'solution', 'text', 'choice', 'multi', 'set', 'proof', 'expr', 'point', 'points', 'equation', 'line'];

const nonEmpty = (x) => typeof x === 'string' && x.trim().length > 0;
const strs = (xs) => xs.map(String);

/** Every `$…$` in narration must be followed by `{spoken words}`. Returns the offending pieces. */
function unspokenMath(say) {
  const bad = [];
  const re = /\$((?:[^$\\]|\\.)+)\$(\{[^}]*\})?/g;
  for (let m; (m = re.exec(say)); ) if (!m[2] || !m[2].slice(1, -1).trim()) bad.push(m[0]);
  if (say.replace(re, '').includes('$')) bad.push('unpaired $');
  return bad;
}

/** The spec's own value in the form the inputs produce, or undefined when it is not auto-checkable. */
function selfResponse(spec) {
  switch (spec.type) {
    case 'number':
      // a computed key (a float no fraction string matches) is typed the way a learner must: its exact form (texNum)
      return typeof spec.value === 'number' && Math.abs(spec.value * 1e9 - Math.round(spec.value * 1e9)) >= 1e-6 && !spec.approx && spec.tol === undefined ? texNum(spec.value) : String(spec.value);
    case 'vector':
      return strs(spec.value);
    case 'matrix':
      return spec.value.map(strs);
    case 'basis':
    case 'span':
      return spec.value.map(strs);
    case 'solution':
      return { particular: strs(spec.particular), basis: (spec.basis ?? []).map(strs) };
    case 'choice':
      return spec.value;
    case 'multi':
      return spec.value.slice();
    case 'text':
      return spec.accept[0];
    case 'set':
      return spec.value.join(', ');
    case 'expr':
    case 'equation':
    case 'point':
    case 'points':
    case 'line':
      return exprRevealText(spec);
    default:
      return undefined;
  }
}

function assertSpec(spec, where) {
  assert.ok(spec && typeof spec === 'object', `${where}: answer spec missing`);
  assert.ok(SPEC_TYPES.includes(spec.type), `${where}: unknown answer type ${spec.type}`);
  if (spec.type === 'text') assert.ok(Array.isArray(spec.accept) && spec.accept.length && spec.accept.every(nonEmpty), `${where}: text needs accept[]`);
  if (spec.type === 'solution') assert.ok(Array.isArray(spec.particular), `${where}: solution needs particular`);
  else if (spec.type === 'line') assert.ok(Array.isArray(spec.point) && Array.isArray(spec.dir ?? spec.direction), `${where}: line needs point and dir`);
  else if (!['text', 'proof'].includes(spec.type)) assert.ok(spec.value !== undefined && spec.value !== null, `${where}: spec needs value`);
  if (['multi', 'set', 'vector', 'matrix', 'basis', 'span', 'point', 'points'].includes(spec.type)) assert.ok(Array.isArray(spec.value), `${where}: value must be an array`);
  const response = selfResponse(spec);
  if (response === undefined) return;
  const r = check(spec, response);
  const computed = spec.type === 'number' && typeof spec.value === 'number' ? '; a computed key needs a value texNum recognizes (p/q, p/q·π, p/q·√k), a symbolic value, or approx: true' : '';
  assert.equal(r.ok, true, `${where}: the spec does not accept its own value ${JSON.stringify(response)} (${r.why ?? 'no reason'}${computed})`);
}

function assertChoices(beat, where) {
  const { answer } = beat;
  if (!['choice', 'multi'].includes(answer?.type)) return;
  assert.ok(Array.isArray(beat.choices) && beat.choices.length >= 2, `${where}: choice questions need choices[]`);
  const ids = beat.choices.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, `${where}: duplicate choice ids`);
  for (const c of beat.choices) {
    assert.ok(nonEmpty(c.id), `${where}: choice without id`);
    assert.ok(nonEmpty(c.label), `${where}: choice ${c.id} without label`);
  }
  for (const v of [answer.value].flat()) assert.ok(ids.includes(v), `${where}: answer ${v} is not a choice id`);
}

const assertParas = (xs, where, what = 'solution') =>
  assert.ok(Array.isArray(xs) && xs.length > 0 && xs.every(nonEmpty), `${where}: ${what} must be a non-empty array of markdown strings`);

function assertSay(say, where) {
  assert.ok(nonEmpty(say), `${where}: empty say`);
  assert.deepEqual(unspokenMath(say), [], `${where}: math without {spoken words} in "${say}"`);
  const warnings = [];
  const text = spoken(say, { pauses: 'fish', warn: (m) => warnings.push(m) });
  assert.deepEqual(warnings, [], `${where}: speech warnings`);
  assert.ok(/[a-z]/i.test(text), `${where}: nothing to speak`);
  assert.ok(!/[$<>{}]/.test(text), `${where}: markup left in the spoken text "${text}"`);
  // Gemini reads any tag aloud ("short pause"), so its text carries none at all
  const gemini = spoken(say, { warn: () => {} });
  assert.ok(!/[$<>{}[\]]/.test(gemini), `${where}: markup left in the Gemini text "${gemini}"`);
}

function checkGenerate(beat, where) {
  if (beat.generate === undefined) return;
  assert.equal(typeof beat.generate, 'function', `${where}: generate must be a function`);
  for (const seed of [1, 2, 3]) {
    const v = beat.generate(rng(seed));
    const w = `${where} generate(rng(${seed}))`;
    assert.ok(v && nonEmpty(v.prompt), `${w}: no prompt`);
    assert.ok(Array.isArray(v.solution) ? v.solution.length && v.solution.every(nonEmpty) : nonEmpty(v.solution), `${w}: no solution`);
    assertSpec(v.answer, w);
    if (['choice', 'multi'].includes(v.answer.type)) assertChoices({ answer: v.answer, choices: v.choices ?? beat.choices }, w);
    const again = beat.generate(rng(seed));
    assert.deepEqual(JSON.parse(JSON.stringify(again.answer)), JSON.parse(JSON.stringify(v.answer)), `${w}: not deterministic`);
  }
}

const REVIEW_KINDS = ['try', 'blanks', 'workout', 'explain'];

/** narrated: false for review items, which have no narration and must not carry a `say`. */
function checkBeat(beat, where, { narrated = true } = {}) {
  if (!beat.kind) {
    assert.ok(nonEmpty(beat.title), `${where}: scene beat needs a title`);
    assert.equal(typeof beat.scene, 'function', `${where}: scene beat needs scene(s)`);
    assert.ok(Array.isArray(beat.steps) && beat.steps.length >= 1, `${where}: scene beat needs at least one step`);
    beat.steps.forEach((step, i) => {
      assertSay(step.say, `${where} step ${i + 1}`);
      assert.ok(step.do === undefined || typeof step.do === 'function', `${where} step ${i + 1}: do must be a function`);
      // a pause in ms after the step (CONTRACT.md); seconds by mistake (3) or a stray string would silently do nothing useful
      assert.ok(step.hold === undefined || (Number.isFinite(step.hold) && (step.hold === 0 || (step.hold >= 300 && step.hold <= 8000))), `${where} step ${i + 1}: hold must be 0 or 300–8000 ms`);
      if (step.more !== undefined) {
        assert.ok(isObj(step.more) && nonEmpty(step.more.title), `${where} step ${i + 1}: more needs a title`);
        assertParas(step.more.body, `${where} step ${i + 1} more`, 'body');
        assert.ok(step.more.figure === undefined || typeof step.more.figure === 'function', `${where} step ${i + 1}: more.figure must be a function`);
      }
    });
    return;
  }
  assert.ok(KINDS.includes(beat.kind), `${where}: unknown kind ${beat.kind}`);
  assert.ok(nonEmpty(beat.title), `${where}: interlude needs a title`);
  if (narrated) assertSay(beat.say, where);
  else assert.equal(beat.say, undefined, `${where}: review items are not narrated (no say)`);
  if (beat.figure !== undefined) assert.equal(typeof beat.figure, 'function', `${where}: figure must be a function`);
  switch (beat.kind) {
    case 'try':
      assert.ok(nonEmpty(beat.prompt), `${where}: try needs a prompt`);
      assertSpec(beat.answer, where);
      assertChoices(beat, where);
      assertParas(beat.solution, where);
      if (beat.hint !== undefined) assert.ok(nonEmpty(beat.hint), `${where}: empty hint`);
      checkGenerate(beat, where);
      break;
    case 'blanks': {
      assert.ok(Array.isArray(beat.lines) && beat.lines.length > 0, `${where}: blanks needs lines`);
      const ids = [];
      const checkBlank = (part) => {
        assert.ok(part && nonEmpty(part.id), `${where}: blank without id`);
        ids.push(part.id);
        const w = `${where} blank ${part.id}`;
        if (part.chips) {
          assert.ok(Array.isArray(part.chips) && part.chips.length >= 2, `${w}: chips need at least two options`);
          assert.ok(typeof part.answer === 'string' && part.chips.includes(part.answer), `${w}: chips must contain the answer`);
        } else {
          assertSpec(part.answer, w);
        }
      };
      for (const line of beat.lines) {
        assert.ok(Array.isArray(line), `${where}: each line is an array`);
        for (const part of line) {
          if (typeof part === 'string') continue;
          if (part && Array.isArray(part.matrix)) {
            // a matrix piece: rows of cells, each a TeX string or a blank
            const rows = part.matrix;
            assert.ok(rows.length > 0 && rows.every((r) => Array.isArray(r) && r.length === rows[0].length && r.length > 0), `${where}: matrix piece rows must be non-empty and equally long`);
            if (part.augment !== undefined) assert.ok(Number.isInteger(part.augment) && part.augment > 0 && part.augment < rows[0].length, `${where}: matrix augment must split the columns`);
            for (const cell of rows.flat()) if (typeof cell !== 'string' && typeof cell !== 'number') checkBlank(cell);
            continue;
          }
          if (part && typeof part.tex === 'string') {
            // blanks inside TeX: every \blank{id} has a definition and every definition is used exactly once
            const used = [...part.tex.matchAll(/\\blank\{([^}]*)\}/g)].map((m) => m[1]);
            const defs = part.blanks ?? {};
            assert.ok(used.length > 0, `${where}: tex piece without \\blank{…}`);
            assert.equal(new Set(used).size, used.length, `${where}: a \\blank id appears twice in one tex piece`);
            for (const id of used) assert.ok(defs[id], `${where}: \\blank{${id}} has no entry in blanks`);
            for (const id of Object.keys(defs)) assert.ok(used.includes(id), `${where}: blanks.${id} is never used in the tex`);
            for (const id of used) checkBlank({ ...defs[id], id });
            continue;
          }
          checkBlank(part);
        }
      }
      assert.ok(ids.length > 0, `${where}: no blanks`);
      assert.equal(new Set(ids).size, ids.length, `${where}: duplicate blank ids`);
      if (beat.solution !== undefined) assertParas(beat.solution, where);
      break;
    }
    case 'workout':
      assert.ok(nonEmpty(beat.prompt), `${where}: workout needs a prompt`);
      assertSpec(beat.answer, where);
      assertChoices(beat, where);
      assertParas(beat.solution, where);
      if (beat.hints !== undefined) assert.ok(Array.isArray(beat.hints) && beat.hints.every(nonEmpty), `${where}: hints must be strings`);
      if (beat.answer.type === 'proof') assertParas(beat.rubric, where, 'rubric');
      checkGenerate(beat, where);
      break;
    case 'explain':
      assert.ok(nonEmpty(beat.prompt), `${where}: explain needs a prompt`);
      assertParas(beat.points, where, 'points');
      break;
    case 'lab':
      checkLab(beat, where);
      break;
  }
}

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** A `lab` interlude (CONTRACT.md): a lab tool id, an example to load, and optionally a task with a live check. */
function checkLab(beat, where) {
  assert.ok(nonEmpty(beat.prompt), `${where}: lab needs a prompt`);
  assert.ok(nonEmpty(beat.tool), `${where}: lab needs a tool id (a string)`);
  if (beat.hide !== undefined) assert.ok(Array.isArray(beat.hide) && beat.hide.every(nonEmpty), `${where}: hide must be field names`);
  assert.ok(isObj(beat.example) && isObj(beat.example.values), `${where}: lab needs example.values (an object)`);
  if (beat.example.params !== undefined) assert.ok(isObj(beat.example.params), `${where}: example.params must be an object`);
  if (beat.example.steps !== undefined) {
    assert.ok(Array.isArray(beat.example.steps) && beat.example.steps.length > 0, `${where}: example.steps must be a non-empty array`);
    beat.example.steps.forEach((st, i) => {
      assert.ok(isObj(st) && nonEmpty(st.note), `${where} example step ${i + 1}: needs a note`);
      if (st.values !== undefined) assert.ok(isObj(st.values), `${where} example step ${i + 1}: values must be an object`);
      if (st.params !== undefined) assert.ok(isObj(st.params), `${where} example step ${i + 1}: params must be an object`);
    });
  }
  const task = beat.task;
  if (task === undefined) return;
  assert.ok(isObj(task), `${where}: task must be an object`);
  assert.ok(nonEmpty(task.prompt), `${where}: task needs a prompt`);
  assert.equal(typeof task.check, 'function', `${where}: task.check must be a function`);
  if (task.start !== undefined) assert.ok(isObj(task.start) && (task.start.values === undefined || isObj(task.start.values)), `${where}: task.start must be { values, params }`);
  for (const k of ['hint', 'success']) if (task[k] !== undefined) assert.ok(nonEmpty(task[k]), `${where}: empty task.${k}`);
  if (task.solution !== undefined) {
    assert.ok(isObj(task.solution) && isObj(task.solution.values ?? {}) && nonEmpty(task.solution.note), `${where}: task.solution needs values and a note`);
  }
}

for (const slug of SUBJECTS) {
  const file = `${ROOT}${slug}/course.js`;
  if (!existsSync(file)) {
    test(`${slug}: lectures`, { skip: `${slug}/course.js does not exist yet` }, () => {});
    continue;
  }

  test(`${slug}: lectures`, async (t) => {
    const { default: course } = await import(pathToFileURL(file).href);
    assert.equal(course.slug, slug, 'course.slug must equal the folder name');
    for (const k of ['title', 'course']) assert.ok(nonEmpty(course[k]), `course.${k} missing`);
    assert.match(course.color ?? '', /^#[0-9a-f]{6}$/i, 'course.color must be a #rrggbb chalk color');
    assert.ok(Array.isArray(course.units) && course.units.length > 0, 'course.units missing');
    const entries = course.units.flatMap((u) => {
      assert.ok(nonEmpty(u.title), 'unit without title');
      assert.ok(Array.isArray(u.lectures), `unit ${u.title}: lectures missing`);
      return u.lectures;
    });
    const ids = entries.map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, `duplicate lecture ids: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
    // practice links (CONTRACT.md "Practice links"): a lecture's names a review topic, a unit's a topic or section
    const practice = [
      ...entries.filter((e) => e.practice !== undefined).map((e) => {
        assert.ok(nonEmpty(e.practice), `${e.id}: practice must be a review topic id`);
        return { where: `lecture ${e.id}`, id: e.practice, topicOnly: true };
      }),
      ...course.units.filter((u) => u.practice !== undefined).map((u) => {
        const p = u.practice;
        assert.ok(p && typeof p === 'object' && nonEmpty(p.review), `unit ${u.title}: practice must be { review, title?, summary? }`);
        for (const k of ['title', 'summary']) if (p[k] !== undefined) assert.ok(nonEmpty(p[k]), `unit ${u.title}: practice.${k} must be text`);
        return { where: `unit ${u.title}`, id: p.review, topicOnly: false };
      }),
    ];
    if (practice.length) assert.ok(course.review?.sections?.length, 'practice links need a course review');

    for (const entry of entries) {
      await t.test(entry.id, async () => {
        assert.ok(nonEmpty(entry.id) && /^[a-z0-9-]+$/.test(entry.id), `bad lecture id ${entry.id}`);
        assert.ok(nonEmpty(entry.title), `${entry.id}: entry title missing`);
        assert.equal(typeof entry.load, 'function', `${entry.id}: entry.load must be a function`);
        const { default: lecture } = await entry.load();
        assert.ok(lecture, `${entry.id}: no default export`);
        assert.equal(lecture.id, entry.id, 'lecture.id must match its course.js entry');
        assert.ok(nonEmpty(lecture.title), 'lecture title missing');
        assert.ok(Array.isArray(lecture.goals), 'lecture goals missing');
        assert.ok(Array.isArray(lecture.beats) && lecture.beats.length > 0, 'lecture has no beats');
        const beatIds = lecture.beats.map((b) => b.id);
        assert.ok(beatIds.every(nonEmpty), 'beat without id');
        assert.equal(new Set(beatIds).size, beatIds.length, `duplicate beat ids: ${beatIds.filter((x, i) => beatIds.indexOf(x) !== i)}`);
        for (const beat of lecture.beats) checkBeat(beat, `${slug}/${entry.id}/${beat.id}`);
      });
    }

    if (course.review === undefined) return;
    const sections = course.review.sections;
    assert.ok(Array.isArray(sections) && sections.length > 0, 'review.sections must be a non-empty array');
    const sectionIds = sections.map((s) => s.id);
    assert.equal(new Set(sectionIds).size, sectionIds.length, `duplicate review section ids: ${sectionIds}`);
    for (const entry of sections) {
      await t.test(`review/${entry.id}`, async () => {
        assert.ok(nonEmpty(entry.id) && /^[a-z0-9-]+$/.test(entry.id), `bad review section id ${entry.id}`);
        assert.ok(nonEmpty(entry.title), `review/${entry.id}: title missing`);
        assert.equal(typeof entry.load, 'function', `review/${entry.id}: load must be a function`);
        assert.ok(existsSync(`${ROOT}${slug}/review/${entry.id}.js`), `review/${entry.id}: the module must be ${slug}/review/${entry.id}.js (the tutor reads it there)`);
        const { default: mod } = await entry.load();
        assert.equal(mod?.id, entry.id, 'section module id must match its course.js entry');
        assert.ok(nonEmpty(mod.title), 'section module title missing');
        if (mod.guide !== undefined) assert.ok(nonEmpty(mod.guide) || (Array.isArray(mod.guide) && mod.guide.every(nonEmpty)), 'guide must be markdown (a string or paragraphs)');
        assert.ok(Array.isArray(mod.items) && mod.items.length > 0, 'section has no items');
        const itemIds = mod.items.map((b) => b.id);
        assert.ok(itemIds.every(nonEmpty), 'item without id');
        assert.equal(new Set(itemIds).size, itemIds.length, `duplicate item ids: ${itemIds.filter((x, i) => itemIds.indexOf(x) !== i)}`);
        for (const beat of mod.items) {
          const where = `${slug}/review/${entry.id}/${beat.id}`;
          assert.ok(REVIEW_KINDS.includes(beat.kind) || beat.kind === 'written', `${where}: review items are ${REVIEW_KINDS.join(', ')} or written (bank items)`);
          // written bank items are checked by validateItem in 'review as a practice bank' below
          if (beat.kind !== 'written') checkBeat(beat, where, { narrated: false });
        }
      });
    }
    // the practice view's bank: every item valid, every beat type a generator, every generator's items valid
    await t.test('review as a practice bank', async () => {
      const bank = await loadCourseBank(course);
      assert.ok(bank.items.length > 0, 'the bank has no items');
      for (const p of practice) {
        const known = bank.topicById.has(p.id) || (!p.topicOnly && bank.groups.some((g) => g.id === p.id));
        assert.ok(known, `${slug}: ${p.where}: practice ${p.id} is no ${p.topicOnly ? 'topic' : 'topic or section'} of the review`);
        assert.ok(bank.items.some((x) => x.topic === p.id || (!p.topicOnly && bank.topicById.get(x.topic)?.group === p.id)), `${slug}: ${p.where}: practice ${p.id} has no questions`);
      }
      for (const item of bank.items) {
        assert.deepEqual(validateItem(item, bank), [], `${slug}: ${item.id}`);
        if (item.type !== undefined) assert.ok(bank.genByType.has(item.type), `${slug}: ${item.id} names type ${item.type}, which no generator makes`);
      }
      for (const g of bank.generators) {
        for (let seed = 1; seed <= 150; seed++) {
          const item = generateItem(bank, g.type, seed);
          assert.deepEqual(validateItem(item, bank), [], `${slug}: generator ${g.type}, seed ${seed}`);
          assert.equal(item.topic, g.topic);
        }
      }
    });
  });
}

test('kit samples: lab beats', async () => {
  const { default: samples } = await import('../src/interlude/samples.js');
  const labs = samples.filter((b) => b.kind === 'lab');
  assert.ok(labs.length > 0, 'no lab sample in samples.js');
  for (const beat of labs) checkBeat(beat, `kit/${beat.id}`);
});

test('speech: math becomes words, pauses, pronunciation', () => {
  assert.equal(spoken('So $x_1 = 3${x one equals three}.'), 'So x one equals three.');
  const warned = [];
  assert.equal(spoken('Then $x$ is free.', { warn: (m) => warned.push(m) }), 'Then is free.');
  assert.equal(warned.length, 1);
  assert.equal(spoken('Row reduce to RREF, e.g. by hand.'), 'Row reduce to R-R-E-F, for example by hand.');
  assert.equal(spoken('A subspace of R^n, i.e. of Rⁿ.'), 'A subspace of R n, that is of R n.');
  assert.equal(spoken('p iff q; gcd vs. lcm'), 'p if and only if q; G C D versus L C M');
  assert.equal(spoken('The det is zero, so determinants vanish.'), 'The determinant is zero, so determinants vanish.');
  assert.equal(spoken('First <pause> then'), 'First. then');
  assert.equal(spoken('First, <short pause> then'), 'First, then');
  assert.equal(spoken('the jth column, arctan of x, AArch64'), 'the jayth column, arc tan of x, A arch sixty four');
  assert.deepEqual(unspokenMath('Fine $a${a} and $b$ and $c${ }'), ['$b$', '$c${ }']);
  assert.deepEqual(unspokenMath('costs 5 $'), ['unpaired $']);
});

test('speech: pause tags become Fish breaks, or sentence breaks for Gemini', () => {
  const say = 'One <pause> two, <short pause> three <long pause> four.';
  assert.equal(spoken(say, { pauses: 'fish' }), 'One [break] two, [break] three [long-break] four.');
  assert.equal(spoken(say), 'One. two, three. four.');
  assert.equal(spoken('<pause> Start.'), 'Start.');
});
