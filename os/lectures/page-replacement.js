/**
 * Supplementary lecture · Page replacement policies (OSTEP 22).
 *
 * Reference string used throughout: 1,2,3,4,1,2,5,1,2,3,4,5. Every frame table comes from `simulate()` (pages stay
 * in the frame they were loaded into):
 *   FIFO 3 frames → 9 faults, FIFO 4 frames → 10 faults (Bélády's anomaly), OPT 3 frames → 7, LRU 3 frames → 10.
 * Clock example (`clockRun()`): 1,2,3,4,2,5,3,2,6,2 with 4 frames → 6 faults; try-clock continues it with page 7.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- models

const R = { anchor: [0.5, 0.5] };
const LEFT = { anchor: [0, 0.5], align: 'left' };

const REF = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

/** Index of the next reference to `page` after position `i` (Infinity: never used again). */
const nextUse = (ref, page, i) => {
  const j = ref.indexOf(page, i + 1);
  return j === -1 ? Infinity : j;
};

/**
 * Runs `policy` ('fifo' | 'lru' | 'opt') on `ref` with `n` frames. A page stays in the frame it was loaded into; a free
 * frame is used first, ties go to the lowest frame. One entry per reference:
 * { page, frames (by frame, null = free), fault, slot (frame loaded or hit), evicted }.
 */
function simulate(ref, n, policy) {
  const frames = Array(n).fill(null);
  const loaded = Array(n).fill(-1);
  const used = Array(n).fill(-1);
  return ref.map((page, i) => {
    let slot = frames.indexOf(page);
    const fault = slot === -1;
    let evicted = null;
    if (fault) {
      slot = frames.indexOf(null);
      if (slot === -1) {
        const rank = (f) => (policy === 'fifo' ? loaded[f] : policy === 'lru' ? used[f] : -nextUse(ref, frames[f], i));
        slot = 0;
        for (let f = 1; f < n; f++) if (rank(f) < rank(slot)) slot = f;
        evicted = frames[slot];
      }
      frames[slot] = page;
      loaded[slot] = i;
    }
    used[slot] = i;
    return { page, frames: [...frames], fault, slot, evicted };
  });
}

const faults = (trace) => trace.filter((t) => t.fault).length;

const FIFO_3 = simulate(REF, 3, 'fifo');
const FIFO_4 = simulate(REF, 4, 'fifo');
const OPT_3 = simulate(REF, 3, 'opt');
const LRU_3 = simulate(REF, 3, 'lru');

/**
 * The clock algorithm on `ref` with `n` frames, from `start` (default: empty frames, hand at frame 0). A free frame
 * counts as bit 0. Each entry: { page, frames, bits, hand (after), fault, slot, evicted, sweep: [{ frame, page, bit }] }.
 */
function clockRun(ref, n, start = { frames: Array(n).fill(null), bits: Array(n).fill(0), hand: 0 }) {
  const frames = [...start.frames];
  const bits = [...start.bits];
  let hand = start.hand;
  const steps = ref.map((page) => {
    let slot = frames.indexOf(page);
    const fault = slot === -1;
    let evicted = null;
    const sweep = [];
    if (fault) {
      while (frames[hand] !== null && bits[hand] === 1) {
        sweep.push({ frame: hand, page: frames[hand], bit: 1 });
        bits[hand] = 0;
        hand = (hand + 1) % n;
      }
      sweep.push({ frame: hand, page: frames[hand], bit: 0 });
      slot = hand;
      evicted = frames[slot];
      frames[slot] = page;
      hand = (hand + 1) % n;
    }
    bits[slot] = 1;
    return { page, frames: [...frames], bits: [...bits], hand, fault, slot, evicted, sweep };
  });
  return { steps, state: { frames, bits, hand } };
}

const CLOCK_REF = [1, 2, 3, 4, 2, 5, 3, 2, 6, 2];
const CLOCK = clockRun(CLOCK_REF, 4);
const CLOCK_START = CLOCK.steps[4]; // pages 1–4 resident, every bit 1: the state page 5 meets
const CLOCK_FAULT5 = CLOCK.steps[5];

// try-clock: the example's final state, then page 7
const NEXT_PAGE = 7;
const CLOCK_NEXT = clockRun([NEXT_PAGE], 4, CLOCK.state).steps[0];

// try-opt: the reference to page 5 (reference 7)
const OPT_AT = REF.indexOf(5);

// Aging: an 8-bit counter, used at these ticks
const AGING_USED = [0, 2, 3];
const AGING = [0, 1, 2, 3].reduce((acc, t) => {
  const prev = acc.length ? acc[acc.length - 1].c : 0;
  const used = AGING_USED.includes(t);
  return [...acc, { t, used, c: (prev >> 1) | (used ? 0x80 : 0) }];
}, []);
const AGING_SRC = AGING.map(({ t, used, c }, i) =>
  `tick ${t}  ${used ? 'used' : 'idle'}  ${c.toString(2).padStart(8, '0')}${i === AGING.length - 1 ? ` = ${c}` : ''}`).join('\n');

// ---------------------------------------------------------------- scene helpers

/**
 * A frame table: an 'access' header row (the reference string), one row per frame, then `extra` rows ('faults': running
 * fault count, 'out': evicted page, 'hand': where the clock hand rests). The frame a reference lands in is filled
 * yellow on a fault and green on a hit. `bits`: each frame cell also shows the clock reference bit (orange).
 * The grid and headers are `skel`; each column's contents are `cols[c]` (all hidden).
 */
function frameTable(s, trace, { x = 60, y, n, cellW = 62, cellH = 38, headH = 38, labelW = 96, extra = ['faults'], bits = false }) {
  const skel = [];
  const cols = trace.map(() => []);
  const colX = (c) => x + labelW + c * cellW;
  const mid = (c) => colX(c) + cellW / 2;
  const top = y + headH;
  const extraY = (k) => top + n * cellH + k * headH + headH / 2;
  const lx = x + labelW / 2;
  const T = (str, cx, cy, color, more) => s.text(str, { x: cx, y: cy, size: 24, color, ...R, visible: false, ...more });

  skel.push(T('access', lx, y + headH / 2, C.muted));
  for (let f = 0; f < n; f++) {
    const cy = top + f * cellH + cellH / 2;
    if (bits) skel.push(T(`F${f}`, lx, cy - 15, C.muted), T('bit', lx, cy + 15, C.orange));
    else skel.push(T(`F${f}`, lx, cy, C.muted));
  }
  extra.forEach((k, i) => skel.push(T(k, lx, extraY(i), C.muted)));

  let count = 0;
  trace.forEach((t, c) => {
    skel.push(T(String(t.page), mid(c), y + headH / 2, C.ink, { weight: 700 }));
    if (t.fault) count++;
    for (let f = 0; f < n; f++) {
      const ry = top + f * cellH;
      const cy = ry + cellH / 2;
      skel.push(s.rect(colX(c), ry, cellW, cellH, { color: C.muted, width: 1, visible: false }));
      if (f === t.slot) {
        cols[c].push(s.rect(colX(c), ry, cellW, cellH, { color: C.muted, width: 1, fill: t.fault ? FILL.yellow : FILL.green, visible: false }));
      }
      if (t.frames[f] == null) continue;
      if (bits) cols[c].push(T(String(t.frames[f]), mid(c), cy - 15, C.ink), T(String(t.bits[f]), mid(c), cy + 15, C.orange));
      else cols[c].push(T(String(t.frames[f]), mid(c), cy, C.ink));
    }
    extra.forEach((k, i) => {
      const v = k === 'faults' ? (t.fault ? String(count) : '') : k === 'out' ? String(t.evicted ?? '') : `F${t.hand}`;
      if (v) cols[c].push(T(v, mid(c), extraY(i), k === 'faults' ? C.red : k === 'hand' ? C.yellow : C.muted));
    });
  });

  const h = headH + n * cellH + extra.length * headH;
  return {
    skel: s.group(...skel),
    cols: cols.map((m) => s.group(...m)),
    colBox: (a, b = a) => ({ x: colX(a), y, w: (b - a + 1) * cellW, h }),
    headBox: (c) => ({ x: colX(c), y, w: cellW, h: headH }),
  };
}

/** Fills columns a … b−1 of a frame table one after another. */
const showCols = (s, tbl, a, b, gap = 320) =>
  s.stagger(tbl.cols.slice(a, b).map((g) => () => g.fadeIn({ shift: [0, 0], duration: 350 })), gap);

/** The opening of a policy beat: rule line, sub line, empty table. */
async function openPolicy(s, o) {
  await o.rule.write();
  await s.all(o.sub.fadeIn(), o.tbl.skel.fadeIn({ shift: [0, 0] }));
}

// clock circle: frame f sits at angle −90° + f·90° on an ellipse around the hand's pivot
const CK = { x: 290, y: 330, rx: 160, ry: 140, hand: 72 };
const ckAngle = (f) => -Math.PI / 2 + (f * Math.PI) / 2;
const ckPos = (f) => [CK.x + Math.cos(ckAngle(f)) * CK.rx, CK.y + Math.sin(ckAngle(f)) * CK.ry];

/** Turns the clock hand (clockwise) to angle `to`. */
function turnHand(o, to, duration = 450) {
  const from = o.handA;
  o.handA = to;
  return o.hand.clock.tween({
    duration,
    update: (t) => {
      const a = from + (to - from) * t;
      o.hand.setEndsNow(CK.x, CK.y, CK.x + Math.cos(a) * CK.hand, CK.y + Math.sin(a) * CK.hand);
    },
  });
}

/** TeX for "label {p, q, …}" with `odd` marked as \part{odd}. */
const setTex = (label, pages, odd) =>
  `\\text{${label} } \\{${[...pages].sort((a, b) => a - b).map((p) => (p === odd ? `\\part{odd}{${p}}` : String(p))).join(',\\ ')}\\}`;

// Bélády: right after reference 7, the 3-frame set holds a page the 4-frame set does not
const BEL_AT = 6;
const BEL_3 = FIFO_3[BEL_AT].frames.filter((p) => p != null);
const BEL_4 = FIFO_4[BEL_AT].frames.filter((p) => p != null);
const BEL_ODD = BEL_3.find((p) => !BEL_4.includes(p));

// ---------------------------------------------------------------- interlude data

const TRY_OPT = (() => {
  const resident = OPT_3[OPT_AT - 1].frames.filter((p) => p != null).sort((a, b) => a - b);
  const next = (p) => nextUse(REF, p, OPT_AT) + 1; // 1-based reference number
  const victim = OPT_3[OPT_AT].evicted;
  const ids = ['a', 'b', 'c', 'd'];
  const choices = resident.map((p, i) => ({
    id: ids[i],
    label: `Page ${p}`,
    why: p === victim
      ? `Correct. Page ${p} is next used at reference ${next(p)}, the farthest away of the three, so OPT evicts it.`
      : `Page ${p} is next used at reference ${next(p)}, sooner than page ${victim} (reference ${next(victim)}). OPT keeps it.`,
  }));
  const refMd = REF.map((p, i) => (i === OPT_AT ? `**${p}**` : String(p))).join(', ');
  return {
    prompt: `Reference string: ${refMd}, with 3 frames. When page ${REF[OPT_AT]} arrives (reference ${OPT_AT + 1}), the frames hold {${resident.join(', ')}}. Which page does OPT evict?`,
    answer: { type: 'choice', value: choices.find((c) => c.label === `Page ${victim}`).id },
    choices,
    hint: `Look ahead from reference ${OPT_AT + 1}: when is each of pages ${resident.join(', ')} next used?`,
    solution: [
      `At reference ${OPT_AT + 1} the frames hold {${resident.join(', ')}}. Looking ahead: ${resident.map((p) => `page ${p} is next used at reference ${next(p)}`).join(', ')}.`,
      `Page ${victim} is needed farthest in the future, so OPT evicts page ${victim} and loads page ${REF[OPT_AT]} in its frame.`,
    ],
  };
})();

const TRY_CLOCK = (() => {
  const st = CLOCK.state;
  const step = CLOCK_NEXT;
  const n = st.frames.length;
  const ids = ['a', 'b', 'c', 'd'];
  const seen = new Map(step.sweep.map((v) => [v.frame, v]));
  const lines = step.sweep.map((v) => (v.bit
    ? `Frame ${v.frame}: page ${v.page}, ref = 1 → clear it to 0 and move the hand to frame ${(v.frame + 1) % n}.`
    : `Frame ${v.frame}: page ${v.page}, ref = 0 → evict page ${v.page}, load page ${NEXT_PAGE} there with ref = 1, and move the hand to frame ${(v.frame + 1) % n}.`));
  const choices = st.frames.map((p, f) => ({
    id: ids[f],
    label: `Page ${p}`,
    why: p === step.evicted
      ? `Correct. ${lines.join(' ')}`
      : seen.has(f)
        ? `Page ${p} has ref = 1 when the hand reaches frame ${f}, so it gets a second chance: its bit is cleared and the hand moves on.`
        : `The hand finds its victim at frame ${step.slot} before it reaches frame ${f}, so page ${p} is never even looked at.`,
  }));
  return {
    prompt: `The worked example ends with frames 0–3 holding [${st.frames.join(', ')}], ref bits [${st.bits.join(', ')}], and the hand at frame ${st.hand}. Page ${NEXT_PAGE} arrives and faults. Which page does the clock evict?`,
    answer: { type: 'choice', value: ids[step.slot] },
    choices,
    hint: `Start at frame ${st.hand}, where the hand points, and go around: clear every ref = 1 bit you pass, and evict the first page whose bit is 0.`,
    solution: [...lines, `So the clock evicts page ${step.evicted}. The bits are now [${step.bits.join(', ')}] and the hand rests at frame ${step.hand}.`],
  };
})();

/** A workout problem: FIFO and LRU fault counts on `ref` with 3 frames, solution traced by simulate(). */
function faultsItem(ref) {
  const trace = (policy) => simulate(ref, 3, policy)
    .map((t) => `${t.page} → [${t.frames.map((p) => p ?? '–').join(', ')}]${t.fault ? (t.evicted != null ? ` evict ${t.evicted}` : '') : ' hit'}`)
    .join(', ');
  const f = faults(simulate(ref, 3, 'fifo'));
  const l = faults(simulate(ref, 3, 'lru'));
  return {
    prompt: `Reference string: **${ref.join(', ')}** with **3 frames**.\n\n` +
      '1. How many page faults does **FIFO** produce?\n' +
      '2. How many page faults does **LRU** produce?\n\n' +
      'Show the frame contents after each reference.',
    answer: { type: 'proof', noun: 'trace' },
    solution: [
      'Frames are listed F0, F1, F2; a page stays in the frame it was loaded into.',
      `**FIFO:** ${trace('fifo')}. **${f} faults.**`,
      `**LRU:** ${trace('lru')}. **${l} faults.**`,
    ],
    rubric: [
      'Traced FIFO correctly: the victim is always the page loaded earliest.',
      `Got the right FIFO fault count (${f}).`,
      'Traced LRU correctly, updating recency on every hit, not just on loads.',
      `Got the right LRU fault count (${l}).`,
    ],
  };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'page-replacement',
  title: 'Page replacement policies',
  goals: [
    'Walk through FIFO, OPT, and LRU page replacement on a reference string',
    'Count page faults for each policy and compare',
    'Understand Bélády\'s anomaly: more frames can mean more faults under FIFO',
    'Trace the clock (second-chance) algorithm with reference bits',
  ],
  beats: [
    // ---- 1  why-replace ----
    {
      id: 'why-replace',
      title: 'Why we need page replacement',
      scene(s) {
        const sub = s.text('Supplementary: not part of the CSE 4202 schedule', { x: 480, y: 50, size: 24, color: C.muted, ...R, visible: false });

        // Physical memory: 4 frames, all full
        const memX = 560, memY = 150, fW = 160, fH = 70;
        const frameLbls = ['Page A', 'Page B', 'Page C', 'Page D'];
        const fColors = [C.blue, C.red, C.green, C.teal];
        const fFills = [FILL.blue, FILL.red, FILL.green, FILL.teal];
        const frameRects = frameLbls.map((_, i) =>
          s.rect(memX, memY + i * fH, fW, fH, { color: fColors[i], fill: fFills[i], width: 2, visible: false }),
        );
        const frameTxts = frameLbls.map((lbl, i) =>
          s.text(lbl, { x: memX + fW / 2, y: memY + i * fH + fH / 2, size: 26, color: fColors[i], ...R, visible: false }),
        );
        const memTitle = s.text('Physical memory: every frame in use', { x: memX + fW / 2, y: memY - 26, size: 24, color: C.muted, ...R, visible: false });

        // The faulting page
        const faultTag = s.text('page fault', { x: 190, y: 246, size: 24, color: C.yellow, ...R, visible: false });
        const faultBox = s.rect(100, 270, 180, 70, { color: C.yellow, fill: FILL.yellow, radius: 8, width: 2, visible: false });
        const faultLbl = s.text('Page E', { x: 190, y: 305, size: 28, color: C.yellow, ...R, visible: false });
        const arrow = s.arrow(290, 305, memX - 12, 305, { color: C.yellow, width: 2.5, dash: true, visible: false });

        const question = s.text('Which page do we evict to make room?', { x: 480, y: 486, size: 28, color: C.yellow, weight: 600, ...R, visible: false });
        const answer = s.text('The page replacement policy decides.', { x: 480, y: 534, size: 26, color: C.ink, ...R, visible: false });

        return { sub, frameRects, frameTxts, memTitle, faultTag, faultBox, faultLbl, arrow, question, answer };
      },
      steps: [
        {
          say: 'This lecture is supplementary: it is not part of the CSE 4202 schedule. Physical memory is finite. Here are four frames, and every one already holds a page.',
          do: async (s, o) => {
            await o.sub.fadeIn();
            await o.memTitle.fadeIn();
            await s.stagger(o.frameRects.map((r, i) => () => s.all(r.fadeIn(), o.frameTxts[i].fadeIn())), 120);
          },
        },
        {
          say: 'Now the program touches page E, which is not in memory: a page fault. The kernel must bring E in, but there is no free frame, so some page has to go.',
          do: async (s, o) => {
            await s.all(o.faultBox.fadeIn({ shift: [-20, 0] }), o.faultLbl.fadeIn(), o.faultTag.fadeIn());
            await o.arrow.draw();
          },
        },
        {
          say: 'Which page should be evicted? The rule that answers that is the page replacement policy, and a bad choice means more faults later. We will compare three, FIFO, OPT and LRU, and then the clock algorithm that real kernels build on.',
          do: async (s, o) => {
            await o.question.write();
            await o.answer.fadeIn();
          },
        },
      ],
    },

    // ---- 2  fifo-replace ----
    {
      id: 'fifo-replace',
      title: 'FIFO page replacement',
      scene(s) {
        const rule = s.text('FIFO: evict the page that has been in memory longest', { x: 480, y: 52, size: 28, color: C.blue, weight: 700, ...R, visible: false });
        const sub = s.text('12 references, 3 frames', { x: 480, y: 92, size: 24, color: C.muted, ...R, visible: false });
        const tbl = frameTable(s, FIFO_3, { y: 120, n: 3, extra: ['faults', 'out'] });
        const count = s.text(`${faults(FIFO_3)} faults in ${REF.length} references`, { x: 480, y: 404, size: 30, color: C.red, weight: 600, ...R, visible: false });
        const note = s.text('FIFO looks only at arrival time, never at use.', { x: 480, y: 452, size: 24, color: C.muted, ...R, visible: false });
        return { rule, sub, tbl, count, note };
      },
      steps: [
        {
          say: 'FIFO, first in, first out, evicts the page that has been in memory the longest. Across the top is our reference string, twelve page accesses; below it are three physical frames, F zero to F two.',
          do: openPolicy,
        },
        {
          say: 'Pages 1, 2 and 3 fill the empty frames: three cold-start faults, marked in yellow. Page 4 faults too. Page 1 arrived first, so page 1 is evicted, and page 4 takes its frame.',
          do: (s, o) => showCols(s, o.tbl, 0, 4, 450),
        },
        {
          say: 'Now page 1 comes right back and faults, evicting page 2, the very next page the string needs. FIFO keeps throwing out pages that are about to be used. Only three references hit, shown in green.',
          do: (s, o) => showCols(s, o.tbl, 4, REF.length),
        },
        {
          say: 'Nine faults in twelve references. FIFO never asks how a page is used, only when it arrived.',
          do: async (s, o) => {
            await o.count.write();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ---- 3  opt-replace ----
    {
      id: 'opt-replace',
      title: 'OPT (Bélády\'s) replacement',
      scene(s) {
        const rule = s.text('OPT: evict the page whose next use is farthest away', { x: 480, y: 52, size: 28, color: C.green, weight: 700, ...R, visible: false });
        const sub = s.text('Same 12 references, 3 frames', { x: 480, y: 92, size: 24, color: C.muted, ...R, visible: false });
        const tbl = frameTable(s, OPT_3, { y: 120, n: 3, extra: ['faults', 'out'] });
        const count = s.text(`${faults(OPT_3)} faults in ${REF.length} references`, { x: 480, y: 404, size: 30, color: C.green, weight: 600, ...R, visible: false });
        const vs = s.text(`FIFO ${faults(FIFO_3)}  ·  OPT ${faults(OPT_3)}`, { x: 480, y: 450, size: 26, color: C.muted, ...R, visible: false });
        const note = s.text('Optimal, but it needs the future reference string.', { x: 480, y: 496, size: 24, color: C.yellow, ...R, visible: false });
        return { rule, sub, tbl, count, vs, note };
      },
      steps: [
        {
          say: 'OPT, also called Bélády\'s algorithm, looks into the future: it evicts the page whose next use is farthest away. Same reference string, same three frames.',
          do: openPolicy,
        },
        {
          say: 'Pages 1, 2 and 3 fault in. When page 4 arrives, OPT looks ahead: page 1 is next used at reference 5, page 2 at reference 6, and page 3 not until reference 10. Page 3 is needed farthest away, so it goes.',
          do: async (s, o) => {
            await showCols(s, o.tbl, 0, 3, 450);
            o.rings = await s.all([4, 5, 9].map((c) => s.ring(o.tbl.headBox(c), { shape: 'box', color: 'yellow', pad: 2 })));
            await showCols(s, o.tbl, 3, 4);
          },
        },
        {
          say: 'Pages 1 and 2 hit, then page 5 faults; hold that thought. At reference 10, pages 1 and 2 are never used again, so either is a perfect victim; OPT takes page 1.',
          do: async (s, o) => {
            await s.all(o.rings.map((r) => r.fadeOut()));
            await showCols(s, o.tbl, 4, REF.length);
          },
        },
        {
          say: 'Seven faults, two fewer than FIFO, and no policy can do better on this string. But OPT needs the whole future reference string, which a real kernel never has. It is the yardstick we measure real policies against.',
          do: async (s, o) => {
            await o.count.write();
            await o.vs.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ---- 4  try-opt ----
    {
      id: 'try-opt',
      kind: 'try',
      title: 'Which page does OPT evict?',
      say: 'Your turn.',
      ...TRY_OPT,
    },

    // ---- 5  lru-replace ----
    {
      id: 'lru-replace',
      title: 'LRU page replacement',
      scene(s) {
        const rule = s.text('LRU: evict the page unused for the longest time', { x: 480, y: 52, size: 28, color: C.red, weight: 700, ...R, visible: false });
        const sub = s.text('Same 12 references, 3 frames', { x: 480, y: 92, size: 24, color: C.muted, ...R, visible: false });
        const tbl = frameTable(s, LRU_3, { y: 120, n: 3, extra: ['faults', 'out'] });
        const count = s.text(`${faults(LRU_3)} faults in ${REF.length} references`, { x: 480, y: 404, size: 30, color: C.red, weight: 600, ...R, visible: false });
        const compare = s.text(`OPT ${faults(OPT_3)}  ·  FIFO ${faults(FIFO_3)}  ·  LRU ${faults(LRU_3)}`, { x: 480, y: 450, size: 26, color: C.muted, ...R, visible: false });
        const note = s.text('LRU predicts the near future from the recent past.', { x: 480, y: 496, size: 24, color: C.green, ...R, visible: false });
        return { rule, sub, tbl, count, compare, note };
      },
      steps: [
        {
          say: 'LRU, least recently used, evicts the page that has gone the longest without an access. It is OPT\'s mirror image: OPT looks forward, LRU looks backward.',
          do: openPolicy,
        },
        {
          say: 'Page 4 evicts page 1, the least recently used. Then page 1 comes back and evicts page 2, page 2 evicts page 3, and page 5 evicts page 4. Every one of these is a fault.',
          do: (s, o) => showCols(s, o.tbl, 0, 7, 400),
        },
        {
          say: 'Pages 1 and 2 hit, in green, and become the most recently used. Then page 3 evicts page 5, page 4 evicts page 1, and page 5 evicts page 2: three more faults.',
          do: (s, o) => showCols(s, o.tbl, 7, REF.length, 400),
        },
        {
          say: 'Ten faults: one more than FIFO on this string, which keeps cycling through five pages that never fit in three frames. Real programs have locality, and there LRU usually lands close to OPT. And unlike OPT, it needs only the past.',
          do: async (s, o) => {
            await o.count.write();
            await o.compare.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ---- 6  belady ----
    {
      id: 'belady',
      title: 'Bélády\'s anomaly',
      scene(s) {
        const lbl3 = s.text(`FIFO, 3 frames → ${faults(FIFO_3)} faults`, { x: 480, y: 46, size: 26, color: C.blue, weight: 600, ...R, visible: false });
        const tbl3 = frameTable(s, FIFO_3, { y: 66, n: 3, cellH: 34, headH: 34 });
        const lbl4 = s.text(`FIFO, 4 frames → ${faults(FIFO_4)} faults`, { x: 480, y: 268, size: 26, color: C.red, weight: 600, ...R, visible: false });
        const tbl4 = frameTable(s, FIFO_4, { y: 288, n: 4, cellH: 34, headH: 34 });
        const highlight = s.text('One more frame, one more fault', { x: 480, y: 538, size: 26, color: C.yellow, weight: 600, ...R, visible: false });

        // why: the two sets right after reference 7
        const when = s.text(`Right after reference ${BEL_AT + 1} (page ${REF[BEL_AT]}):`, { x: 480, y: 110, size: 28, color: C.ink, ...R, visible: false });
        const set3 = s.tex(setTex('3 frames hold', BEL_3, BEL_ODD), { x: 480, y: 180, size: 40, color: C.blue, ...R, visible: false });
        const set4 = s.tex(setTex('4 frames hold', BEL_4, null), { x: 480, y: 245, size: 40, color: C.red, ...R, visible: false });
        const because = s.text(`Page ${BEL_ODD} is still in 3 frames but gone from 4. With 4 frames, reference ${BEL_AT + 2} faults, loading page ${BEL_ODD} evicts page ${REF[BEL_AT + 2]}, so reference ${BEL_AT + 3} faults too.`, { x: 480, y: 335, size: 26, width: 820, color: C.yellow, ...R, visible: false });
        const stack = s.text('LRU and OPT are stack algorithms: k frames always hold a subset of what k + 1 frames hold, so an extra frame never adds a fault.', { x: 480, y: 450, size: 26, width: 820, color: C.green, ...R, visible: false });

        return { lbl3, tbl3, lbl4, tbl4, highlight, when, set3, set4, because, stack };
      },
      steps: [
        {
          say: 'Here is a famous surprise. Run FIFO on the same string with three frames: nine faults, as before.',
          do: async (s, o) => {
            await s.all(o.lbl3.fadeIn(), o.tbl3.skel.fadeIn({ shift: [0, 0] }));
            await showCols(s, o.tbl3, 0, REF.length, 100);
          },
        },
        {
          say: 'Now give FIFO four frames, more memory. You would expect fewer faults. You get ten. More memory, more faults: this is Bélády\'s anomaly.',
          do: async (s, o) => {
            await s.all(o.lbl4.fadeIn(), o.tbl4.skel.fadeIn({ shift: [0, 0] }));
            await showCols(s, o.tbl4, 0, REF.length, 100);
            await o.highlight.write();
          },
        },
        {
          say: 'Look at references 8 and 9. With three frames, pages 1 and 2 hit. With four frames, both fault.',
          do: async (s, o) => {
            o.rings = await s.all(
              s.ring(o.tbl3.colBox(BEL_AT + 1, BEL_AT + 2), { shape: 'box', color: 'yellow', pad: 4 }),
              s.ring(o.tbl4.colBox(BEL_AT + 1, BEL_AT + 2), { shape: 'box', color: 'yellow', pad: 4 }),
            );
          },
        },
        {
          say: 'Why? Right after reference 7, three frames hold pages 1, 2 and 5, but four frames hold 2, 3, 4 and 5. Page 1 is in the smaller memory and missing from the bigger one: with four frames, FIFO evicted it at reference 7.',
          do: async (s, o) => {
            await s.all(
              o.lbl3.fadeOut(), o.tbl3.skel.fadeOut(), o.tbl3.cols.map((g) => g.fadeOut()),
              o.lbl4.fadeOut(), o.tbl4.skel.fadeOut(), o.tbl4.cols.map((g) => g.fadeOut()),
              o.highlight.fadeOut(), o.rings.map((r) => r.fadeOut()),
            );
            await o.when.fadeIn();
            await o.set3.write();
            await o.set4.write();
            await s.all(o.set3.color('odd', C.yellow), s.ring([o.set3, 'odd'], { color: 'yellow' }));
            await o.because.fadeIn();
          },
        },
        {
          say: 'LRU and OPT can\'t do this. They are stack algorithms: whatever k frames hold, k plus one frames also hold, so an extra frame never adds a fault. With LRU, for example, k frames always hold the k most recently used pages.',
          do: (s, o) => o.stack.fadeIn(),
        },
      ],
    },

    // ---- 7  blanks-replace ----
    {
      id: 'blanks-replace',
      kind: 'blanks',
      title: 'Replacement vocabulary',
      say: 'Your turn.',
      prompt: 'Complete each sentence about page replacement policies.',
      lines: [
        ['\\text{OPT evicts the page used }', { id: 'b1', answer: { type: 'text', value: 'farthest', accept: ['farthest', 'furthest', 'latest'] }, hint: 'OPT looks forward to the most distant next use.' }, '\\text{ in the future.}'],
        ['\\text{LRU evicts the page used }', { id: 'b2', answer: { type: 'text', value: 'least recently', accept: ['least recently', 'least-recently', 'longest ago', 'earliest', 'farthest'] }, hint: 'LRU looks backward — which page has gone the longest without use?' }, '\\text{ in the past.}'],
        ['\\text{FIFO evicts the }', { id: 'b3', answer: { type: 'text', value: 'oldest', accept: ['oldest', 'first', 'earliest'] }, hint: 'FIFO = first in, first out.' }, '\\text{ page.}'],
      ],
      solution: [
        'OPT evicts the page used **farthest** in the future (the one not needed for the longest).',
        'LRU evicts the page used **least recently** in the past (the one idle the longest).',
        'FIFO evicts the **oldest** page — the one that has been in memory the longest, regardless of use.',
      ],
    },

    // ---- 8  clock-algo ----
    {
      id: 'clock-algo',
      title: 'The clock (second-chance) algorithm',
      scene(s) {
        const st = CLOCK_START;
        const boxes = [], pageTxt = [], bitTxt = [], frameLbl = [];
        for (let f = 0; f < 4; f++) {
          const [px, py] = ckPos(f);
          boxes.push(s.rect(px - 65, py - 44, 130, 88, { color: C.blue, fill: FILL.blue, radius: 6, width: 2, visible: false }));
          pageTxt.push(s.text(`page ${st.frames[f]}`, { x: px, y: py - 15, size: 26, color: C.blue, ...R, visible: false }));
          bitTxt.push(s.text(`ref = ${st.bits[f]}`, { x: px, y: py + 16, size: 24, color: C.orange, ...R, visible: false }));
          frameLbl.push(s.text(`F${f}`, { x: px, y: f === 2 ? py + 66 : py - 66, size: 24, color: C.muted, ...R, visible: false }));
        }
        const handA = ckAngle(st.hand);
        const hand = s.arrow(CK.x, CK.y, CK.x + Math.cos(handA) * CK.hand, CK.y + Math.sin(handA) * CK.hand, { color: C.yellow, width: 3, visible: false });
        const pivot = s.dot(CK.x, CK.y, { color: C.yellow, visible: false });

        const rx = 560, rw = 340;
        const r1 = s.text('On a fault, look at the frame under the hand:', { x: rx, y: 150, size: 24, width: rw, color: C.ink, weight: 600, ...LEFT, visible: false });
        const r2 = s.text('ref = 1: clear it to 0, move the hand on', { x: rx, y: 232, size: 24, width: rw, color: C.orange, ...LEFT, visible: false });
        const r3 = s.text('ref = 0: evict that page, load the new page with ref = 1, move the hand on', { x: rx, y: 322, size: 24, width: rw, color: C.red, ...LEFT, visible: false });
        const r4 = s.text('On a hit: set ref = 1; the hand stays put.', { x: rx, y: 425, size: 24, width: rw, color: C.green, ...LEFT, visible: false });
        const incoming = s.text(`Page ${CLOCK_FAULT5.page} faults`, { x: rx, y: 520, size: 28, color: C.yellow, weight: 600, ...LEFT, visible: false });

        return { boxes, pageTxt, bitTxt, frameLbl, hand, handA, pivot, r1, r2, r3, r4, incoming };
      },
      steps: [
        {
          say: 'The clock algorithm puts the frames on a circle, with a hand pointing at one of them. Each page has a reference bit that the hardware sets on every access; on the Pi 5 it is the access flag in the page table entry. Pages 1 to 4 were all just used, so every bit is 1.',
          do: async (s, o) => {
            await s.stagger(o.boxes.map((b, i) => () => s.all(b.fadeIn(), o.pageTxt[i].fadeIn(), o.bitTxt[i].fadeIn(), o.frameLbl[i].fadeIn())), 160);
            await s.all(o.pivot.fadeIn({ shift: [0, 0] }), o.hand.draw());
          },
        },
        {
          say: 'On a page fault, look at the frame under the hand. If its bit is 1, the page gets a second chance: clear the bit to 0 and move the hand on. If the bit is 0, evict that page, load the new one there with its bit set, and move the hand on.',
          do: (s, o) => s.stagger([o.r1, o.r2, o.r3].map((r) => () => r.fadeIn()), 900),
        },
        {
          say: 'On a hit, the hardware just sets the page\'s bit to 1. The hand does not move; it only turns on a fault.',
          do: (s, o) => o.r4.fadeIn(),
        },
        {
          say: 'Now page 5 faults. Every bit is 1, so the hand clears all four and comes back around to frame zero. This time page 1\'s bit is 0: page 1 is evicted, page 5 loads with its bit set, and the hand moves to frame 1.',
          do: async (s, o) => {
            await o.incoming.fadeIn();
            for (const v of CLOCK_FAULT5.sweep) {
              const f = v.frame;
              if (v.bit) {
                await o.bitTxt[f].indicate({ color: C.orange });
                o.bitTxt[f].setText('ref = 0');
              } else {
                await o.boxes[f].flash({ color: C.red });
                o.pageTxt[f].setText(`page ${CLOCK_FAULT5.page}`);
                o.bitTxt[f].setText(`ref = ${CLOCK_FAULT5.bits[f]}`);
                await o.pageTxt[f].indicate({ color: C.yellow });
              }
              await turnHand(o, o.handA + Math.PI / 2);
            }
          },
        },
      ],
    },

    // ---- 9  clock-example ----
    {
      id: 'clock-example',
      title: 'Clock algorithm worked example',
      scene(s) {
        const tbl = frameTable(s, CLOCK.steps, { x: 60, y: 40, n: 4, cellW: 74, labelW: 100, cellH: 70, headH: 36, extra: ['hand', 'faults'], bits: true });
        const faultCount = s.text(`${faults(CLOCK.steps)} faults in ${CLOCK_REF.length} references`, { x: 480, y: 462, size: 30, color: C.red, weight: 600, ...R, visible: false });
        const note = s.text('Pages 2 and 3 were used again after the sweep; page 4 was not.', { x: 480, y: 510, size: 24, color: C.green, ...R, visible: false });
        return { tbl, faultCount, note };
      },
      steps: [
        {
          say: 'Let\'s run the clock on ten references with four frames. Each column is one reference. Every frame shows its page on top and its reference bit below, in orange; the bottom rows show where the hand rests and the running fault count.',
          do: (s, o) => o.tbl.skel.fadeIn({ shift: [0, 0] }),
        },
        {
          say: 'Pages 1 to 4 fill the empty frames, each with its bit set, and the hand comes back around to frame zero. Then page 2 hits, shown in green: its bit was already 1.',
          do: (s, o) => showCols(s, o.tbl, 0, 5, 450),
        },
        {
          say: 'Page 5 faults with every bit at 1. The hand clears all four bits, comes back to frame zero, and evicts page 1. Page 5 loads with its bit set, and the hand rests at frame 1.',
          do: async (s, o) => {
            await showCols(s, o.tbl, 5, 6);
            o.ring = await s.ring(o.tbl.colBox(5), { shape: 'box', color: 'yellow', pad: 4 });
          },
        },
        {
          say: 'Pages 3 and 2 hit, so their bits go back to 1. Page 6 faults: the hand clears frames 1 and 2, then evicts page 4 at frame 3, the one page not used since the sweep. Page 2 hits once more.',
          do: async (s, o) => {
            await o.ring.fadeOut();
            await showCols(s, o.tbl, 6, CLOCK_REF.length, 450);
          },
        },
        {
          say: 'Six faults in ten references. Pages 2 and 3 survived because they were used again after the hand cleared their bits; page 4 was not, so it went.',
          do: async (s, o) => {
            await o.faultCount.write();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ---- 10  try-clock ----
    {
      id: 'try-clock',
      kind: 'try',
      title: 'Clock hand eviction',
      say: 'Your turn.',
      ...TRY_CLOCK,
    },

    // ---- 11  lru-approx ----
    {
      id: 'lru-approx',
      title: 'Approximating LRU',
      scene(s) {
        const problem = s.text('Exact LRU must record the time of every load and store.', { x: 480, y: 64, size: 26, color: C.ink, ...R, visible: false });
        const cost = s.text('Hardware can\'t afford that, so real systems approximate it.', { x: 480, y: 106, size: 24, color: C.muted, ...R, visible: false });

        const clockTitle = s.text('Clock', { x: 250, y: 186, size: 28, color: C.purple, weight: 700, ...R, visible: false });
        const clockDesc = s.text('One reference bit per page: used since the hand last passed, or not. Coarse, but nearly free.', { x: 250, y: 282, size: 24, width: 360, color: C.muted, ...R, visible: false });

        const agingTitle = s.text('Aging', { x: 690, y: 186, size: 28, color: C.orange, weight: 700, ...R, visible: false });
        const agingDesc = s.text('An 8-bit counter per page. Each tick: shift right, then copy the ref bit into the top bit.', { x: 690, y: 262, size: 24, width: 400, color: C.muted, ...R, visible: false });
        const agingCode = s.code(AGING_SRC, { lang: 'plain', x: 690, y: 326, size: 22, anchor: [0.5, 0], visible: false });

        const linux = s.text('Linux 6.12: active/inactive LRU lists, or the multi-gen LRU', { x: 480, y: 532, size: 24, color: C.teal, ...R, visible: false });

        return { problem, cost, clockTitle, clockDesc, agingTitle, agingDesc, agingCode, linux };
      },
      steps: [
        {
          say: 'Exact LRU would have to record the time of every single load and store, or reorder a list on each one. No hardware does that at full speed, so real systems approximate LRU.',
          do: async (s, o) => {
            await o.problem.write();
            await o.cost.fadeIn();
          },
        },
        {
          say: 'Clock is one approximation: a single reference bit per page. It can only tell "used since the hand last passed" from "not used", which is coarse but nearly free.',
          do: async (s, o) => {
            await o.clockTitle.fadeIn();
            await o.clockDesc.fadeIn();
          },
        },
        {
          say: 'Aging is finer. Each page gets an 8-bit counter. On every timer tick, shift it right by one and copy the reference bit into the top bit, then clear the reference bit. A page used at ticks 0, 2 and 3 ends at 208; the page with the smallest counter is the one to evict.',
          do: async (s, o) => {
            await o.agingTitle.fadeIn();
            await o.agingDesc.fadeIn();
            await o.agingCode.write();
          },
        },
        {
          say: 'Linux 6.12 reclaims memory with active and inactive LRU lists that work like a clock: a page whose accessed bit is set gets promoted or a second chance. Since version 6.1 it can use the multi-generational LRU instead, which sorts pages into several age generations.',
          do: (s, o) => o.linux.fadeIn(),
        },
      ],
    },

    // ---- 12  workout-faults ----
    {
      id: 'workout-faults',
      kind: 'workout',
      title: 'Count FIFO and LRU faults',
      say: 'Your turn.',
      ...faultsItem([3, 2, 1, 0, 3, 2, 4, 3, 2, 1, 0, 4]),
      hints: [
        'For FIFO, track which page entered first — that is the eviction victim.',
        'For LRU, track when each page was last used — a hit counts as a use, and the least recent one is evicted.',
        'Every page\'s first reference is a cold-start fault under both policies.',
      ],
      generate(rand) {
        for (;;) {
          const ref = Array.from({ length: 12 }, () => rand.int(0, 4));
          const f = faults(simulate(ref, 3, 'fifo'));
          const l = faults(simulate(ref, 3, 'lru'));
          if (f !== l && Math.min(f, l) >= 6 && ref.slice(1).every((p, i) => p !== ref[i])) return faultsItem(ref);
        }
      },
    },

    // ---- 13  explain-belady ----
    {
      id: 'explain-belady',
      kind: 'explain',
      title: 'Explain Bélády\'s anomaly',
      say: 'Your turn.',
      prompt: 'Why does Bélády\'s anomaly happen with FIFO but not with LRU? Explain the underlying reason.',
      points: [
        'FIFO evicts based on arrival order, not on actual usage. The eviction victim might be a heavily-used page.',
        'With more frames, FIFO\'s eviction order shifts, and previously lucky hit patterns can turn into faults.',
        'The set of pages held in k FIFO frames is not necessarily a subset of the pages in k+1 frames at the same point in the reference string.',
        'LRU is a "stack algorithm": at every step the k pages held with k frames are always a subset of the k+1 pages held with k+1 frames.',
        'Stack algorithms have the inclusion property — more frames can never increase faults.',
      ],
    },
  ],
};
