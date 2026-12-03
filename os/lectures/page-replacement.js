/**
 * Supplementary lecture · Page replacement policies (OSTEP 22).
 *
 * Reference string used throughout: 1,2,3,4,1,2,5,1,2,3,4,5
 * Verified fault counts:
 *   FIFO 3 frames  → 9 faults
 *   FIFO 4 frames  → 10 faults  (Bélády's anomaly!)
 *   OPT  3 frames  → 7 faults
 *   LRU  3 frames  → 10 faults
 *
 * Clock example: ref 1,2,3,4,2,5,3,2,6,2 with 4 frames → 6 faults.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const R = { anchor: [0.5, 0.5] };

const REF = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];

/**
 * Draw a table of frames across time steps.
 * `data` is an array of { page, frames: [...], fault, evicted }.
 * Returns { group, cells } where cells[step][row] is the cell text mob.
 */
function frameTable(s, data, { x, y, cellW = 52, cellH = 34, nframes, visible = false } = {}) {
  const mobs = [];
  const cells = [];
  const hdrSize = 18;
  const cellSize = 20;

  // Column headers (the reference)
  for (let col = 0; col < data.length; col++) {
    const cx = x + (col + 1) * cellW + cellW / 2;
    mobs.push(s.text(String(data[col].page), {
      x: cx, y: y + cellH / 2, size: hdrSize, color: C.ink, ...R, visible,
    }));
  }

  // Row headers (Frame 0, 1, 2 …)
  for (let row = 0; row < nframes; row++) {
    const ry = y + (row + 1) * cellH + cellH / 2;
    mobs.push(s.text(`F${row}`, {
      x: x + cellW / 2, y: ry, size: hdrSize, color: C.muted, ...R, visible,
    }));
  }

  // Cells
  for (let col = 0; col < data.length; col++) {
    cells[col] = [];
    const d = data[col];
    for (let row = 0; row < nframes; row++) {
      const cx = x + (col + 1) * cellW;
      const ry = y + (row + 1) * cellH;
      const val = d.frames[row] != null ? String(d.frames[row]) : '';
      const isEvicted = d.evicted === d.frames[row] && d.frames[row] != null;
      const isFault = d.fault;
      let bgFill = 'none';
      if (val && isFault && !isEvicted) bgFill = FILL.yellow;
      const bg = s.rect(cx, ry, cellW, cellH, { color: C.muted, fill: bgFill, width: 1, visible });
      const txt = s.text(val, { x: cx + cellW / 2, y: ry + cellH / 2, size: cellSize, color: C.ink, ...R, visible });
      mobs.push(bg, txt);
      cells[col][row] = txt;
    }
  }

  // Fault row
  for (let col = 0; col < data.length; col++) {
    const cx = x + (col + 1) * cellW + cellW / 2;
    const ry = y + (nframes + 1) * cellH + cellH / 2;
    mobs.push(s.text(data[col].fault ? '✗' : '', {
      x: cx, y: ry, size: hdrSize, color: C.red, ...R, visible,
    }));
  }
  mobs.push(s.text('Fault?', {
    x: x + cellW / 2, y: y + (nframes + 1) * cellH + cellH / 2,
    size: hdrSize, color: C.muted, ...R, visible,
  }));

  return { group: s.group(...mobs), cells };
}

// ----------------------------------------------------------------
// Pre-compute FIFO / OPT / LRU step data for the standard ref string
// ----------------------------------------------------------------

function computeFIFO(ref, nframes) {
  const frames = [];
  const result = [];
  for (let i = 0; i < ref.length; i++) {
    const p = ref[i];
    const fault = !frames.includes(p);
    let evicted = null;
    if (fault) {
      if (frames.length >= nframes) evicted = frames.shift();
      frames.push(p);
    }
    // pad to nframes
    const snap = [];
    for (let f = 0; f < nframes; f++) snap[f] = frames[f] ?? null;
    result.push({ page: p, frames: snap, fault, evicted });
  }
  return result;
}

function computeOPT(ref, nframes) {
  const frames = [];
  const result = [];
  for (let i = 0; i < ref.length; i++) {
    const p = ref[i];
    const fault = !frames.includes(p);
    let evicted = null;
    if (fault) {
      if (frames.length >= nframes) {
        let best = -1, bestIdx = -1;
        for (let f = 0; f < frames.length; f++) {
          const next = ref.indexOf(frames[f], i + 1);
          const dist = next === -1 ? Infinity : next;
          if (dist > best) { best = dist; bestIdx = f; }
        }
        evicted = frames[bestIdx];
        frames.splice(bestIdx, 1);
      }
      frames.push(p);
    }
    const snap = [];
    for (let f = 0; f < nframes; f++) snap[f] = frames[f] ?? null;
    result.push({ page: p, frames: snap, fault, evicted });
  }
  return result;
}

function computeLRU(ref, nframes) {
  const frames = []; // ordered oldest→newest by use
  const result = [];
  for (let i = 0; i < ref.length; i++) {
    const p = ref[i];
    const idx = frames.indexOf(p);
    const fault = idx === -1;
    let evicted = null;
    if (fault) {
      if (frames.length >= nframes) {
        evicted = frames.shift(); // oldest used
      }
      frames.push(p);
    } else {
      // move to end (most recently used)
      frames.splice(idx, 1);
      frames.push(p);
    }
    const snap = [];
    for (let f = 0; f < nframes; f++) snap[f] = frames[f] ?? null;
    result.push({ page: p, frames: snap, fault, evicted });
  }
  return result;
}

const FIFO_3 = computeFIFO(REF, 3);
const FIFO_4 = computeFIFO(REF, 4);
const OPT_3 = computeOPT(REF, 3);
const LRU_3 = computeLRU(REF, 3);

// Clock example
const CLOCK_REF = [1, 2, 3, 4, 2, 5, 3, 2, 6, 2];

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
        const title = s.text('Page replacement', { x: 480, y: 36, size: 36, color: C.purple, weight: 700, ...R, visible: false });
        const sub = s.text('Supplementary material — not part of the CSE 4202 schedule', { x: 480, y: 72, size: 20, color: C.muted, ...R, visible: false });

        // Physical memory boxes — 4 frames, all full
        const memX = 560, memY = 140, fW = 160, fH = 70;
        const frameLbls = ['Page A', 'Page B', 'Page C', 'Page D'];
        const fColors = [C.blue, C.red, C.green, C.teal];
        const fFills = [FILL.blue, FILL.red, FILL.green, FILL.teal];
        const frameRects = frameLbls.map((_, i) =>
          s.rect(memX, memY + i * fH, fW, fH, { color: fColors[i], fill: fFills[i], width: 2, visible: false }),
        );
        const frameTxts = frameLbls.map((lbl, i) =>
          s.text(lbl, { x: memX + fW / 2, y: memY + i * fH + fH / 2, size: 22, color: fColors[i], ...R, visible: false }),
        );
        const memTitle = s.text('Physical frames (all full)', { x: memX + fW / 2, y: memY - 18, size: 20, color: C.muted, ...R, visible: false });

        // Incoming page fault
        const faultBox = s.rect(80, 220, 160, 60, { color: C.yellow, fill: FILL.yellow, radius: 8, width: 2, visible: false });
        const faultLbl = s.text('Page E (fault!)', { x: 160, y: 250, size: 22, color: C.yellow, ...R, visible: false });
        const arrow = s.arrow(240, 250, memX - 10, 250, { color: C.yellow, width: 2.5, dash: true, visible: false });

        const question = s.text('Which page do we evict to make room?', { x: 480, y: 500, size: 28, color: C.yellow, weight: 600, ...R, visible: false });
        const answer = s.text('That is the page replacement policy.', { x: 480, y: 548, size: 26, color: C.ink, ...R, visible: false });

        return { title, sub, frameRects, frameTxts, memTitle, faultBox, faultLbl, arrow, question, answer };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule. Today: page replacement. Physical memory is finite. When all frames are full and a page fault brings in a new page, the OS must evict something.',
          do: async (s, o) => {
            await o.title.write();
            await o.sub.fadeIn();
            await o.memTitle.fadeIn();
            await s.stagger(o.frameRects.map((r, i) => () => s.all(r.fadeIn(), o.frameTxts[i].fadeIn())), 120);
          },
        },
        {
          say: 'Here comes page E. It is not in memory, so we have a page fault. But every frame is occupied. We need to pick a victim.',
          do: async (s, o) => {
            await s.all(o.faultBox.fadeIn({ shift: [-20, 0] }), o.faultLbl.fadeIn());
            await o.arrow.draw();
          },
        },
        {
          say: 'Which page do we evict? That is the page replacement policy. Different policies make different choices, and those choices dramatically affect performance. Let us compare the big three: FIFO, OPT, and LRU.',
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
        const title = s.text('FIFO — evict the oldest page', { x: 480, y: 30, size: 30, color: C.blue, weight: 700, ...R, visible: false });
        const refStr = s.text('Reference string: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5', { x: 480, y: 66, size: 22, color: C.muted, ...R, visible: false });
        const framesLbl = s.text('3 frames', { x: 480, y: 92, size: 20, color: C.muted, ...R, visible: false });

        const tbl = frameTable(s, FIFO_3, { x: 60, y: 110, nframes: 3, cellW: 62 });

        const count = s.text('Total faults: 9 / 12', { x: 480, y: 380, size: 28, color: C.red, weight: 600, ...R, visible: false });
        const note = s.text('FIFO is simple but not smart — it ignores how recently a page was used.', { x: 480, y: 430, size: 22, color: C.muted, ...R, visible: false });

        return { title, refStr, framesLbl, tbl, count, note };
      },
      steps: [
        {
          say: 'FIFO: first in, first out. The oldest page in memory is the one evicted. Here is our reference string — twelve page accesses — and three physical frames.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.refStr.fadeIn(), o.framesLbl.fadeIn());
          },
        },
        {
          say: 'Pages 1, 2, 3 load into the three frames — three cold-start faults. When page 4 arrives, frame zero holds the oldest page, page 1, so we evict it. The yellow cells mark new pages loaded on a fault.',
          do: async (s, o) => {
            await o.tbl.group.fadeIn({ duration: 800 });
          },
        },
        {
          say: 'The pattern continues. Pages 1 and 2 were evicted, so they fault again when re-referenced. After all twelve accesses, FIFO gives us nine faults out of twelve — not great.',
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
        const title = s.text('OPT — evict the page used farthest in the future', { x: 480, y: 30, size: 26, color: C.green, weight: 700, ...R, visible: false });
        const refStr = s.text('Reference string: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5', { x: 480, y: 62, size: 22, color: C.muted, ...R, visible: false });

        const tbl = frameTable(s, OPT_3, { x: 60, y: 100, nframes: 3, cellW: 62 });

        const count = s.text('Total faults: 7 / 12', { x: 480, y: 370, size: 28, color: C.green, weight: 600, ...R, visible: false });
        const vs = s.text('FIFO: 9 faults  vs  OPT: 7 faults', { x: 480, y: 420, size: 24, color: C.muted, ...R, visible: false });
        const note = s.text('OPT is provably optimal — but it requires future knowledge.', { x: 480, y: 468, size: 22, color: C.yellow, ...R, visible: false });

        return { title, refStr, tbl, count, vs, note };
      },
      steps: [
        {
          say: 'OPT, also called Bélády\'s algorithm, looks into the future and evicts the page that will not be used for the longest time. Same reference string, same three frames.',
          do: async (s, o) => {
            await o.title.write();
            await o.refStr.fadeIn();
          },
        },
        {
          say: 'When page 4 arrives, OPT asks: which resident page is used farthest in the future? Page 1 is next used at step 5, page 2 at step 6, page 3 at step 10. So OPT evicts page 3. That saves faults later.',
          do: async (s, o) => {
            await o.tbl.group.fadeIn({ duration: 800 });
          },
        },
        {
          say: 'The result: only seven faults, two fewer than FIFO. OPT is provably the best any algorithm can do — but it requires knowing the entire future reference string. It is a theoretical benchmark, not a practical policy.',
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
      prompt: 'Reference string: 1, 2, 3, 4, 1, 2, **5**, 1, 2, 3, 4, 5. With 3 frames holding {1, 2, 4} when page 5 arrives (step 7), which page does OPT evict?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Page 1', why: 'Page 1 is next used at step 8 — that is very soon. OPT keeps it.' },
        { id: 'b', label: 'Page 2', why: 'Page 2 is next used at step 9 — close. OPT keeps it.' },
        { id: 'c', label: 'Page 4', why: 'Correct! Page 4 is next used at step 11, the farthest away. OPT evicts the page used farthest in the future.' },
      ],
      hint: 'Look ahead in the reference string from position 7: when is each of pages 1, 2, 4 next used?',
      solution: [
        'At step 7, frames hold {1, 2, 4}. Looking ahead: page 1 appears at step 8, page 2 at step 9, page 4 at step 11.',
        'Page 4 is used farthest in the future, so OPT evicts page 4.',
      ],
    },

    // ---- 5  lru-replace ----
    {
      id: 'lru-replace',
      title: 'LRU page replacement',
      scene(s) {
        const title = s.text('LRU — evict the least recently used page', { x: 480, y: 30, size: 26, color: C.red, weight: 700, ...R, visible: false });
        const refStr = s.text('Reference string: 1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5', { x: 480, y: 62, size: 22, color: C.muted, ...R, visible: false });

        const tbl = frameTable(s, LRU_3, { x: 60, y: 100, nframes: 3, cellW: 62 });

        const count = s.text('Total faults: 10 / 12', { x: 480, y: 370, size: 28, color: C.red, weight: 600, ...R, visible: false });
        const compare = s.text('OPT: 7     FIFO: 9     LRU: 10', { x: 480, y: 418, size: 24, color: C.muted, ...R, visible: false });
        const note = s.text('LRU uses the past as a predictor of the future — practical and usually good.', { x: 480, y: 466, size: 22, color: C.green, ...R, visible: false });

        return { title, refStr, tbl, count, compare, note };
      },
      steps: [
        {
          say: 'LRU, least recently used, evicts the page that has not been accessed for the longest time. It is the mirror image of OPT: OPT looks forward, LRU looks backward.',
          do: async (s, o) => {
            await o.title.write();
            await o.refStr.fadeIn();
          },
        },
        {
          say: 'When page 4 arrives at step 4, the least recently used page is page 1, used at step 1. So LRU evicts page 1. When page 1 comes back at step 5, the LRU page is now page 2, so it goes.',
          do: async (s, o) => {
            await o.tbl.group.fadeIn({ duration: 800 });
          },
        },
        {
          say: 'LRU gets ten faults on this string — worse than FIFO here. But on average across workloads, LRU tends to outperform FIFO. And unlike OPT, it is implementable: you only need the past, not the future.',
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
        const title = s.text('Bélády\'s anomaly', { x: 480, y: 30, size: 34, color: C.yellow, weight: 700, ...R, visible: false });
        const sub = s.text('More frames can cause MORE faults with FIFO', { x: 480, y: 68, size: 24, color: C.red, ...R, visible: false });

        // 3-frame table
        const lbl3 = s.text('FIFO — 3 frames → 9 faults', { x: 240, y: 110, size: 22, color: C.blue, weight: 600, ...R, visible: false });
        const tbl3 = frameTable(s, FIFO_3, { x: 10, y: 130, nframes: 3, cellW: 36, cellH: 30 });

        // 4-frame table
        const lbl4 = s.text('FIFO — 4 frames → 10 faults!', { x: 720, y: 110, size: 22, color: C.red, weight: 600, ...R, visible: false });
        const tbl4 = frameTable(s, FIFO_4, { x: 480, y: 130, nframes: 4, cellW: 36, cellH: 30 });

        const highlight = s.text('9 faults < 10 faults — adding a frame made it WORSE', { x: 480, y: 410, size: 26, color: C.red, weight: 600, ...R, visible: false });
        const safe = s.text('OPT and LRU are "stack algorithms" — they never exhibit this anomaly.', { x: 480, y: 462, size: 22, color: C.green, ...R, visible: false });
        const why = s.text('With FIFO, the set of pages in k frames is NOT always a subset of the set in k+1 frames.', { x: 480, y: 510, size: 20, color: C.muted, ...R, visible: false });

        return { title, sub, lbl3, tbl3, lbl4, tbl4, highlight, safe, why };
      },
      steps: [
        {
          say: 'Here is a famous counter-intuitive result. Take our same reference string with FIFO. Three frames give nine faults.',
          do: async (s, o) => {
            await o.title.write();
            await o.sub.fadeIn();
            await o.lbl3.fadeIn();
            await o.tbl3.group.fadeIn({ duration: 600 });
          },
        },
        {
          say: 'Now give FIFO four frames — more memory. You would expect fewer faults. But we get TEN faults. More memory, more faults! This is Bélády\'s anomaly.',
          do: async (s, o) => {
            await o.lbl4.fadeIn();
            await o.tbl4.group.fadeIn({ duration: 600 });
            await o.highlight.write();
          },
        },
        {
          say: 'Why? Because with FIFO, the set of pages in k frames is not necessarily a subset of the set in k plus one frames. OPT and LRU are stack algorithms, meaning the k-frame set is always a subset of the k-plus-one set, so they never suffer this anomaly.',
          do: async (s, o) => {
            await o.safe.fadeIn();
            await o.why.fadeIn();
          },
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
        ['\\text{OPT evicts the page used } \\blank{b1} \\text{ in the future.}', { id: 'b1', answer: { type: 'text', value: 'farthest', accept: ['farthest', 'furthest', 'latest'] }, hint: 'OPT looks forward to the most distant next use.' }],
        ['\\text{LRU evicts the page used } \\blank{b2} \\text{ in the past.}', { id: 'b2', answer: { type: 'text', value: 'least recently', accept: ['least recently', 'longest ago', 'farthest'] }, hint: 'LRU looks backward — which page has gone the longest without use?' }],
        ['\\text{FIFO evicts the } \\blank{b3} \\text{ page.}', { id: 'b3', answer: { type: 'text', value: 'oldest', accept: ['oldest', 'first', 'earliest'] }, hint: 'FIFO = first in, first out.' }],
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
        const title = s.text('Clock algorithm', { x: 480, y: 30, size: 32, color: C.purple, weight: 700, ...R, visible: false });
        const sub = s.text('A cheap approximation of LRU', { x: 480, y: 66, size: 22, color: C.muted, ...R, visible: false });

        // Draw a circular buffer of 4 frames
        const cx = 300, cy = 310, radius = 120;
        const angles = [0, 1, 2, 3].map(i => (i * Math.PI * 2) / 4 - Math.PI / 2);
        const frameBoxes = angles.map((a, i) => {
          const fx = cx + Math.cos(a) * radius - 50;
          const fy = cy + Math.sin(a) * radius - 22;
          return s.rect(fx, fy, 100, 44, { color: C.blue, fill: FILL.blue, radius: 6, visible: false });
        });
        const frameLbls = angles.map((a, i) => {
          const fx = cx + Math.cos(a) * radius;
          const fy = cy + Math.sin(a) * radius - 6;
          return s.text(`Page ?`, { x: fx, y: fy, size: 20, color: C.blue, ...R, visible: false });
        });
        const refBits = angles.map((a, i) => {
          const fx = cx + Math.cos(a) * radius;
          const fy = cy + Math.sin(a) * radius + 14;
          return s.text('ref = ?', { x: fx, y: fy, size: 16, color: C.orange, ...R, visible: false });
        });

        // Hand (arrow pointing at frame 0)
        const handLen = radius - 60;
        const handArrow = s.arrow(cx, cy, cx + Math.cos(angles[0]) * handLen, cy + Math.sin(angles[0]) * handLen, {
          color: C.yellow, width: 3, visible: false,
        });
        const handLbl = s.text('hand', { x: cx, y: cy + 18, size: 18, color: C.yellow, ...R, visible: false });

        // Rules on the right
        const rulesX = 560;
        const rule1 = s.text('On a page fault:', { x: rulesX, y: 160, size: 22, color: C.ink, weight: 600, anchor: [0, 0.5], visible: false });
        const rule2 = s.text('1. Check the page at the hand', { x: rulesX, y: 200, size: 20, color: C.muted, anchor: [0, 0.5], visible: false });
        const rule3 = s.text('2. If ref = 1 → clear to 0, advance hand', { x: rulesX, y: 236, size: 20, color: C.orange, anchor: [0, 0.5], visible: false });
        const rule4 = s.text('3. If ref = 0 → evict this page!', { x: rulesX, y: 272, size: 20, color: C.red, anchor: [0, 0.5], visible: false });
        const rule5 = s.text('4. Load new page, set ref = 1, advance', { x: rulesX, y: 308, size: 20, color: C.green, anchor: [0, 0.5], visible: false });

        const hitRule = s.text('On a hit: just set ref = 1 (no hand movement).', { x: rulesX, y: 370, size: 20, color: C.teal, anchor: [0, 0.5], visible: false });
        const insight = s.text('The ref bit is a "second chance": recently used pages survive one sweep.', { x: 480, y: 480, size: 22, color: C.yellow, ...R, visible: false });

        return { title, sub, frameBoxes, frameLbls, refBits, handArrow, handLbl, rule1, rule2, rule3, rule4, rule5, hitRule, insight };
      },
      steps: [
        {
          say: 'The clock algorithm arranges frames in a circular buffer with a hand that sweeps around. Each frame has a reference bit. When a page is accessed, the hardware sets its ref bit to one.',
          do: async (s, o) => {
            await o.title.write();
            await o.sub.fadeIn();
            await s.stagger(o.frameBoxes.map((b, i) => () => s.all(b.fadeIn(), o.frameLbls[i].fadeIn(), o.refBits[i].fadeIn())), 120);
            await s.all(o.handArrow.draw(), o.handLbl.fadeIn());
          },
        },
        {
          say: 'On a page fault, the hand checks the frame it points to. If the reference bit is one, the page gets a second chance: clear the bit to zero and advance the hand. If the bit is already zero, evict that page.',
          do: async (s, o) => {
            await o.rule1.fadeIn();
            await o.rule2.fadeIn();
            await o.rule3.fadeIn();
            await o.rule4.fadeIn();
            await o.rule5.fadeIn();
          },
        },
        {
          say: 'On a hit — the page is already in memory — we just set its ref bit to one. The hand does not move. The ref bit acts like a second chance: recently used pages survive one full sweep of the hand.',
          do: async (s, o) => {
            await o.hitRule.fadeIn();
            await o.insight.fadeIn();
          },
        },
      ],
    },

    // ---- 9  clock-example ----
    {
      id: 'clock-example',
      title: 'Clock algorithm worked example',
      scene(s) {
        const title = s.text('Clock example — 4 frames', { x: 480, y: 26, size: 28, color: C.purple, weight: 700, ...R, visible: false });
        const refStr = s.text('Reference: 1, 2, 3, 4, 2, 5, 3, 2, 6, 2', { x: 480, y: 58, size: 20, color: C.muted, ...R, visible: false });

        // Compact table: columns = steps, rows = Frame 0-3 + ref bits + hand
        const data = CLOCK_REF;
        const nframes = 4;
        const cellW = 68, cellH = 28;
        const tblX = 60, tblY = 90;

        const mobs = [];

        // Column headers
        for (let col = 0; col < data.length; col++) {
          mobs.push(s.text(String(data[col]), {
            x: tblX + (col + 1) * cellW + cellW / 2, y: tblY + cellH / 2,
            size: 16, color: C.ink, ...R, visible: false,
          }));
        }

        // Simulate clock inline
        const frames = [null, null, null, null];
        const refbits = [0, 0, 0, 0];
        let hand = 0;
        let count = 0;
        const steps = [];

        for (const p of data) {
          const idx = frames.indexOf(p);
          let fault = false;
          let evicted = null;
          if (idx !== -1) {
            refbits[idx] = 1;
          } else {
            fault = true;
            if (count < nframes) {
              frames[count] = p;
              refbits[count] = 1;
              count++;
            } else {
              while (refbits[hand] === 1) {
                refbits[hand] = 0;
                hand = (hand + 1) % nframes;
              }
              evicted = frames[hand];
              frames[hand] = p;
              refbits[hand] = 1;
              hand = (hand + 1) % nframes;
            }
          }
          steps.push({ page: p, frames: [...frames], refbits: [...refbits], hand, fault, evicted });
        }

        // Row labels
        const rowLabels = ['F0', 'F1', 'F2', 'F3', 'Ref bits', 'Hand →'];
        for (let row = 0; row < 6; row++) {
          mobs.push(s.text(rowLabels[row], {
            x: tblX + cellW / 2, y: tblY + (row + 1) * cellH + cellH / 2,
            size: 14, color: C.muted, ...R, visible: false,
          }));
        }

        // Cells
        for (let col = 0; col < steps.length; col++) {
          const st = steps[col];
          for (let row = 0; row < nframes; row++) {
            const cx = tblX + (col + 1) * cellW;
            const ry = tblY + (row + 1) * cellH;
            const val = st.frames[row] != null ? String(st.frames[row]) : '';
            const isFault = st.fault;
            const bgFill = val && isFault ? FILL.yellow : 'none';
            mobs.push(s.rect(cx, ry, cellW, cellH, { color: C.muted, fill: bgFill, width: 1, visible: false }));
            mobs.push(s.text(val, { x: cx + cellW / 2, y: ry + cellH / 2, size: 16, color: C.ink, ...R, visible: false }));
          }
          // Ref bits row
          const rbStr = st.refbits.map(b => String(b)).join(' ');
          mobs.push(s.text(rbStr, {
            x: tblX + (col + 1) * cellW + cellW / 2,
            y: tblY + (nframes + 1) * cellH + cellH / 2,
            size: 14, color: C.orange, ...R, visible: false,
          }));
          // Hand row
          mobs.push(s.text(String(st.hand), {
            x: tblX + (col + 1) * cellW + cellW / 2,
            y: tblY + (nframes + 2) * cellH + cellH / 2,
            size: 14, color: C.yellow, ...R, visible: false,
          }));
          // Fault marker
          if (st.fault) {
            mobs.push(s.text('✗', {
              x: tblX + (col + 1) * cellW + cellW / 2,
              y: tblY + (nframes + 3) * cellH + cellH / 2,
              size: 14, color: C.red, ...R, visible: false,
            }));
          }
        }

        const tbl = s.group(...mobs);

        const faultCount = s.text('6 faults out of 10 references', { x: 480, y: 460, size: 24, color: C.red, weight: 600, ...R, visible: false });
        const note = s.text('Second chances save pages 2 and 3 from eviction when ref = 1.', { x: 480, y: 504, size: 20, color: C.green, ...R, visible: false });

        return { title, refStr, tbl, faultCount, note };
      },
      steps: [
        {
          say: 'Here is a worked clock example with four frames. Reference string: 1, 2, 3, 4, 2, 5, 3, 2, 6, 2. The first four pages load in with cold-start faults.',
          do: async (s, o) => {
            await o.title.write();
            await o.refStr.fadeIn();
          },
        },
        {
          say: 'Page 2 hits and sets its ref bit. When page 5 faults, the hand sweeps: pages 1, 2, 3, 4 all have ref bit one. It clears each bit and loops back to page 1 at frame zero, now ref zero — evict page 1, load page 5.',
          do: async (s, o) => {
            await o.tbl.fadeIn({ duration: 800 });
          },
        },
        {
          say: 'Pages 3 and 2 hit, setting their ref bits. When page 6 arrives, the hand sweeps past pages with ref one, clearing them, and evicts page 4 at frame three with ref zero. Six faults total.',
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
      prompt: 'After references 1,2,3,4,2,5,3,2 with 4 frames, the frames hold [5, 2, 3, 4] with ref bits [1, 1, 1, 0] and the hand points at frame 1. Page 6 arrives (a fault). Which page does the clock evict?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Page 5', why: 'Page 5 has ref = 1, so the hand clears it and moves on. It gets a second chance.' },
        { id: 'b', label: 'Page 3', why: 'Page 3 has ref = 1, so the hand clears it and moves on.' },
        { id: 'c', label: 'Page 4', why: 'Correct! The hand sweeps: frame 1 (page 2, ref=1 → clear), frame 2 (page 3, ref=1 → clear), frame 3 (page 4, ref=0 → evict!).' },
        { id: 'd', label: 'Page 2', why: 'Page 2 has ref = 1, so it gets a second chance. The hand clears the bit and moves on.' },
      ],
      hint: 'Start at the hand position (frame 1) and sweep: clear ref=1 bits, evict the first ref=0.',
      solution: [
        'Hand at frame 1: page 2, ref=1 → clear to 0, advance to frame 2.',
        'Frame 2: page 3, ref=1 → clear to 0, advance to frame 3.',
        'Frame 3: page 4, ref=0 → evict page 4! Load page 6 here.',
      ],
    },

    // ---- 11  lru-approx ----
    {
      id: 'lru-approx',
      title: 'Approximating LRU',
      scene(s) {
        const title = s.text('Why approximate LRU?', { x: 480, y: 30, size: 30, color: C.teal, weight: 700, ...R, visible: false });

        const problem = s.text('Exact LRU needs a timestamp or stack update on every memory access.', { x: 480, y: 90, size: 22, color: C.red, ...R, visible: false });
        const cost = s.text('That is far too expensive in hardware for every load/store.', { x: 480, y: 124, size: 20, color: C.muted, ...R, visible: false });

        // Clock
        const clockTitle = s.text('1. Clock (second-chance)', { x: 240, y: 190, size: 24, color: C.purple, weight: 600, ...R, visible: false });
        const clockDesc = s.text('One ref bit per page.\nHand sweeps on fault.\nCheap — just one bit.', { x: 240, y: 260, size: 20, color: C.muted, ...R, visible: false });

        // Aging
        const agingTitle = s.text('2. Aging algorithm', { x: 700, y: 190, size: 24, color: C.orange, weight: 600, ...R, visible: false });
        const agingDesc = s.text('Each page has an 8-bit counter.\nEvery tick: shift right by 1,\nthen set high bit if ref = 1.', { x: 700, y: 260, size: 20, color: C.muted, ...R, visible: false });

        // Aging example
        const agingEx = s.text('Page accessed at ticks 0, 2, 3:', { x: 700, y: 340, size: 18, color: C.ink, ...R, visible: false });
        const agingBits = s.text('After tick 3: 10110000₂ = 176', { x: 700, y: 370, size: 18, font: 'mono', color: C.orange, ...R, visible: false });
        const agingNote = s.text('Higher counter → more recently used → less likely evicted.', { x: 700, y: 400, size: 18, color: C.muted, ...R, visible: false });

        const tradeoff = s.text('Both approximate recency using only hardware ref bits — no per-access timestamps.', { x: 480, y: 480, size: 22, color: C.green, ...R, visible: false });
        const linux = s.text('Linux uses a variant of clock called "two-list" (active/inactive) for page reclaim.', { x: 480, y: 524, size: 20, color: C.muted, ...R, visible: false });

        return { title, problem, cost, clockTitle, clockDesc, agingTitle, agingDesc, agingEx, agingBits, agingNote, tradeoff, linux };
      },
      steps: [
        {
          say: 'Exact LRU requires updating a timestamp or reordering a stack on every single memory access. That is impractical in hardware. So real systems approximate LRU.',
          do: async (s, o) => {
            await o.title.write();
            await o.problem.fadeIn();
            await o.cost.fadeIn();
          },
        },
        {
          say: 'The clock algorithm is one approximation: a single reference bit per page, cleared on sweep. It captures "used recently" versus "not used recently" — coarse but cheap.',
          do: async (s, o) => {
            await o.clockTitle.fadeIn();
            await o.clockDesc.fadeIn();
          },
        },
        {
          say: 'The aging algorithm is finer-grained. Each page has an 8-bit counter. Every timer tick, shift the counter right by one, then set the high bit if the reference bit is one. Pages accessed more recently have higher counters. Linux uses a two-list variant of clock for its page reclaim.',
          do: async (s, o) => {
            await o.agingTitle.fadeIn();
            await o.agingDesc.fadeIn();
            await s.all(o.agingEx.fadeIn(), o.agingBits.fadeIn(), o.agingNote.fadeIn());
            await o.tradeoff.fadeIn();
            await o.linux.fadeIn();
          },
        },
      ],
    },

    // ---- 12  workout-faults ----
    {
      id: 'workout-faults',
      kind: 'workout',
      title: 'Count FIFO and LRU faults',
      say: 'Your turn.',
      prompt: 'Reference string: **3, 2, 1, 0, 3, 2, 4, 3, 2, 1, 0, 4** with **3 frames**.\n\n' +
        '1. How many page faults does **FIFO** produce?\n' +
        '2. How many page faults does **LRU** produce?\n\n' +
        'Show the frame contents at each step.',
      answer: { type: 'proof' },
      hints: [
        'For FIFO, track which page entered first — that is the eviction victim.',
        'For LRU, track when each page was last used — the least recent one is evicted.',
        'The first three references always cause cold-start faults in both policies.',
      ],
      solution: [
        '**FIFO (3 frames):** 3→[3], 2→[3,2], 1→[3,2,1], 0→[2,1,0] evict 3, 3→[1,0,3] evict 2, 2→[0,3,2] evict 1, 4→[3,2,4] evict 0, 3→hit, 2→hit, 1→[2,4,1] evict 3, 0→[4,1,0] evict 2, 4→hit. **9 faults.**',
        '**LRU (3 frames):** 3→[3], 2→[3,2], 1→[3,2,1], 0→[2,1,0] evict 3, 3→[1,0,3] evict 2, 2→[0,3,2] evict 1, 4→[3,2,4] evict 0, 3→hit [2,4,3], 2→hit [4,3,2], 1→[3,2,1] evict 4, 0→[2,1,0] evict 3, 4→[1,0,4] evict 2. **10 faults.**',
      ],
      rubric: [
        'Correctly traced FIFO frame state at each step.',
        'Got the right FIFO fault count (9).',
        'Correctly traced LRU frame state, updating recency on hits.',
        'Got the right LRU fault count (10).',
      ],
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
