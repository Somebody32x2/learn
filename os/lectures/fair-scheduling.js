/**
 * Lecture 9 · Fair scheduling: CFS and EEVDF (os/PLAN.md § 9). Unit 3: Scheduling.
 * Covers virtual runtime as a fairness currency, the CFS red-black tree, nice values
 * and weights, scheduler period, sleeper fairness, the EEVDF redesign (Linux 6.6+),
 * eligible virtual deadlines, lag-based placement, and preemption triggers.
 * Refs: LKD 4, LPI 35; kernel 6.12.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data

const PROCS = [
  { name: 'A', color: C.blue },
  { name: 'B', color: C.red },
  { name: 'C', color: C.teal },
  { name: 'D', color: C.orange },
];

/** Nice-to-weight mapping (kernel prio_to_weight[] excerpt). */
const NICE_WEIGHTS = [
  { nice: -5, weight: 3121 },
  { nice: 0, weight: 1024 },
  { nice: 5, weight: 335 },
  { nice: 10, weight: 110 },
];

const SCHED_LATENCY = 24; // ms, CFS default (removed in EEVDF / Linux 6.6+)
const MIN_GRAN = 3;       // ms, CFS min_granularity (replaced by base_slice_ns in EEVDF)

/** Compute proportional slices for a set of weights within a period. */
function slices(weights, period) {
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => Math.max(MIN_GRAN, Math.round(period * w / total)));
}

// ---------------------------------------------------------------- helpers

/** Build a small process box: colored rect with name + optional vruntime label. */
function procBox(s, name, color, x, y, w, h, opts = {}) {
  const r = s.rect(x - w / 2, y - h / 2, w, h, { color, fill: color, opacity: 0.18, radius: 8, ...opts });
  const lbl = s.text(name, { x, y: y - 6, size: 22, color, weight: 700, ...opts });
  return s.group(r, lbl);
}

/** Vertical bar representing vruntime, growing upward from baseline. */
function vrBar(s, x, baseline, height, color, label, opts = {}) {
  const bar = s.rect(x - 20, baseline - height, 40, height, { color, fill: color, opacity: 0.35, radius: 4, ...opts });
  const val = s.text(label, { x, y: baseline - height - 18, size: 20, color, ...opts });
  const nm = s.text('', { x, y: baseline + 22, size: 20, color: C.muted, ...opts });
  return { bar, val, nm, group: s.group(bar, val, nm) };
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'fair-scheduling',
  title: 'Fair scheduling: CFS and EEVDF',
  goals: [
    'Understand virtual runtime as the currency of CPU fairness',
    'Know how CFS picks the next task: leftmost node in the vruntime red-black tree',
    'Understand nice values and their weight mapping',
    'Know the EEVDF improvement: eligible virtual deadline, lag-based placement',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'the-problem',
      title: 'The scheduling problem',
      scene(s) {
        const cpu = s.rect(380, 260, 200, 80, { color: C.green, fill: C.green, opacity: 0.15, radius: 12, visible: false });
        const cpuLbl = s.text('CPU', { x: 480, y: 290, size: 28, color: C.green, weight: 700, visible: false });
        const boxes = PROCS.map((p, i) => {
          const x = 140 + i * 200;
          const r = s.rect(x - 60, 70, 120, 60, { color: p.color, fill: p.color, opacity: 0.18, radius: 8, visible: false });
          const lbl = s.text(p.name, { x, y: 90, size: 24, color: p.color, weight: 700, visible: false });
          return s.group(r, lbl);
        });
        const arrows = PROCS.map((p, i) => {
          const x = 140 + i * 200;
          return s.arrow(x, 135, 480, 258, { color: p.color, width: 2, visible: false });
        });
        const q = s.text('Who runs next? For how long?', { y: 420, size: 32, color: C.yellow, weight: 600, visible: false });
        const def = s.text('The **scheduler** answers both questions, thousands of times per second.', { y: 480, size: 28, color: C.muted, visible: false });
        return { cpu, cpuLbl, boxes, arrows, q, def };
      },
      steps: [
        {
          say: 'Here is the fundamental tension. Four processes — A, B, C, D — each want to run. But there is one CPU.',
          do: async (s, o) => {
            await s.all(o.cpu.fadeIn(), o.cpuLbl.fadeIn());
            await s.all(o.boxes.map((b, i) => b.fadeIn({ shift: [0, -20], delay: i * 120 })));
          },
        },
        {
          say: 'Every one of them wants the processor right now. Someone has to decide who goes next and for how long.',
          do: async (s, o) => {
            await s.all(o.arrows.map((a, i) => a.draw({ delay: i * 100 })));
            await o.q.fadeIn();
          },
        },
        {
          say: 'That someone is the scheduler. It runs thousands of times per second, every time a task blocks, wakes, or its slice expires.',
          do: async (s, o) => {
            await o.def.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'round-robin',
      title: 'Naive round robin',
      scene(s) {
        const title = s.text('Round Robin: equal time slices', { x: 480, y: 40, size: 28, color: C.muted, visible: false });
        const baseline = 160;
        const sliceW = 90;
        const tlHeight = 50;
        // 2 rounds of A B C D
        const segs = [];
        for (let round = 0; round < 2; round++) {
          for (let i = 0; i < 4; i++) {
            const idx = round * 4 + i;
            const x = 60 + idx * sliceW;
            const r = s.rect(x, baseline, sliceW - 4, tlHeight, {
              color: PROCS[i].color, fill: PROCS[i].color, opacity: 0.5, radius: 4, visible: false,
            });
            const lbl = s.text(PROCS[i].name, { x: x + sliceW / 2 - 2, y: baseline + tlHeight / 2 - 4, size: 18, color: C.ink, visible: false });
            segs.push(s.group(r, lbl));
          }
        }
        const timeArrow = s.arrow(55, baseline + tlHeight + 30, 790, baseline + tlHeight + 30, { color: C.muted, width: 2, visible: false });
        const timeLbl = s.text('time →', { x: 820, y: baseline + tlHeight + 26, size: 20, color: C.muted, anchor: [0, 0.5], visible: false });
        const prob = s.text('Problem: what if A is more important than D?', { y: 340, size: 30, color: C.yellow, weight: 600, visible: false });
        const prob2 = s.text('Equal slices = equal priority. We need a way to give A more CPU time.', { y: 400, size: 26, color: C.muted, visible: false });
        return { title, segs, timeArrow, timeLbl, prob, prob2 };
      },
      steps: [
        {
          say: 'The simplest approach: round robin. Give every process the same time slice and rotate. A runs, then B, then C, then D, and back to A.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.timeArrow.draw(), o.timeLbl.fadeIn());
            await s.all(o.segs.map((seg, i) => seg.fadeIn({ shift: [0, -10], delay: i * 100 })));
          },
        },
        {
          say: 'It is perfectly fair in one sense: everyone gets exactly the same amount of CPU. But what if process A is an interactive editor and process D is a background batch job? We want A to get more.',
          do: async (s, o) => {
            await o.prob.fadeIn();
            await o.prob2.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'vruntime-idea',
      title: 'Virtual runtime',
      scene(s) {
        const heading = s.text('CFS: Completely Fair Scheduler', { x: 480, y: 36, size: 28, color: C.purple, weight: 700, visible: false });
        const idea = s.text('Track virtual runtime — the process with the smallest vruntime runs next.', { y: 85, size: 26, color: C.muted, visible: false });
        const baseline = 450;
        const barX = [160, 320, 480, 640];
        const initH = [80, 120, 50, 160]; // initial vruntime heights
        const initV = [8, 12, 5, 16];
        const bars = PROCS.map((p, i) => {
          const h = initH[i];
          const bar = s.rect(barX[i] - 24, baseline - h, 48, h, { color: p.color, fill: p.color, opacity: 0.4, radius: 4, visible: false });
          const val = s.text(`${initV[i]}`, { x: barX[i], y: baseline - h - 18, size: 22, color: p.color, visible: false });
          const nm = s.text(p.name, { x: barX[i], y: baseline + 22, size: 22, color: p.color, weight: 600, visible: false });
          return { bar, val, nm };
        });
        const baseLine = s.line(100, baseline, 700, baseline, { color: C.muted, width: 1, dash: [4, 4], visible: false });
        const vrLabel = s.text('vruntime', { x: 60, y: baseline - 90, size: 20, color: C.muted, rotation: -90, visible: false });
        const pick = s.surround(bars[2].bar, { color: C.yellow, pad: 6, radius: 8, visible: false });
        const pickLbl = s.text('smallest → runs next', { x: 480, y: baseline - initH[2] - 50, size: 22, color: C.yellow, weight: 600, visible: false });

        // grown bars after C runs for a bit
        const grownH = [80, 120, 110, 160];
        const grownV = [8, 12, 11, 16];
        const grownBars = PROCS.map((p, i) => {
          const h = grownH[i];
          return s.rect(barX[i] - 24, baseline - h, 48, h, { color: p.color, fill: p.color, opacity: 0.4, radius: 4, visible: false });
        });
        const grownVals = PROCS.map((p, i) =>
          s.text(`${grownV[i]}`, { x: barX[i], y: baseline - grownH[i] - 18, size: 22, color: p.color, visible: false }));
        const grow = s.text('As C runs, its vruntime grows. Eventually another process has the smallest.', { y: 530, size: 24, color: C.muted, visible: false });
        return { heading, idea, bars, baseLine, vrLabel, pick, pickLbl, grownBars, grownVals, grow };
      },
      steps: [
        {
          say: 'Here is the key insight behind CFS, the Completely Fair Scheduler. Every process keeps a counter called virtual runtime. The process with the smallest vruntime runs next.',
          do: async (s, o) => {
            await o.heading.write({ duration: 700 });
            await o.idea.fadeIn();
            await o.baseLine.fadeIn();
            await o.vrLabel.fadeIn();
            await s.all(o.bars.flatMap((b) => [b.bar.fadeIn({ shift: [0, 20] }), b.val.fadeIn(), b.nm.fadeIn()]));
          },
        },
        {
          say: 'Right now, C has vruntime five — the smallest. So C gets the CPU.',
          do: async (s, o) => {
            await s.all(o.pick.fadeIn(), o.pickLbl.fadeIn());
          },
        },
        {
          say: 'As C runs, its vruntime grows. Eventually some other process will have the smallest vruntime, and the scheduler switches to it. That is the whole idea: vruntime always goes up, and the most behind process runs next.',
          do: async (s, o) => {
            await s.all(o.pick.fadeOut(), o.pickLbl.fadeOut());
            // morph C's bar to the grown version
            await s.all(o.bars[2].bar.morphTo(o.grownBars[2]), o.bars[2].val.morphTo(o.grownVals[2]));
            await o.grow.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-pick',
      kind: 'try',
      title: 'Pick the next task',
      say: 'Your turn. Look at the vruntimes and pick the winner.',
      prompt: 'Four processes have these vruntimes: A = 10, B = 7, C = 15, D = 3. Which runs next?',
      answer: { type: 'choice', value: 'd' },
      choices: [
        { id: 'a', label: 'A (vruntime 10)', why: 'Not the smallest. D has vruntime 3.' },
        { id: 'b', label: 'B (vruntime 7)', why: 'B is second-smallest, but D still wins.' },
        { id: 'c', label: 'C (vruntime 15)', why: 'C has the largest vruntime — it ran the most recently.' },
        { id: 'd', label: 'D (vruntime 3)', why: 'Correct. D has the smallest vruntime, so it is furthest behind and runs next.' },
      ],
      hint: 'CFS always picks the process that is most behind — the one with the smallest virtual runtime.',
      solution: [
        'D has vruntime 3, the smallest of the four. CFS always picks the task with the smallest vruntime, so D runs next.',
        'After D runs for a while its vruntime will grow, and eventually B (vruntime 7) will become the smallest and get picked.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'nice-weights',
      title: 'Nice values and weights',
      scene(s) {
        const heading = s.text('Nice values control priority', { x: 480, y: 36, size: 28, color: C.purple, weight: 700, visible: false });
        const range = s.tex('\\text{nice} \\in [-20, 19]', { y: 85, size: 32, visible: false });
        const formula = s.tex(
          '\\text{vruntime} \\mathrel{+}= \\Delta t \\times \\frac{1024}{\\text{weight}}',
          { y: 160, size: 38, visible: false },
        );
        const table = s.group(
          // header
          s.text('nice', { x: 220, y: 250, size: 22, color: C.muted, weight: 600 }),
          s.text('weight', { x: 380, y: 250, size: 22, color: C.muted, weight: 600 }),
          s.text('×1024/w', { x: 560, y: 250, size: 22, color: C.muted, weight: 600 }),
          s.text('effect', { x: 720, y: 250, size: 22, color: C.muted, weight: 600 }),
          // rows
          ...NICE_WEIGHTS.flatMap((nw, i) => {
            const y = 290 + i * 42;
            const mult = (1024 / nw.weight).toFixed(2);
            const eff = nw.nice < 0 ? 'slower → more CPU' : nw.nice === 0 ? 'baseline' : 'faster → less CPU';
            const col = nw.nice < 0 ? C.green : nw.nice === 0 ? C.blue : C.red;
            return [
              s.text(`${nw.nice}`, { x: 220, y, size: 22, color: col }),
              s.text(`${nw.weight}`, { x: 380, y, size: 22, color: col }),
              s.text(mult, { x: 560, y, size: 22, color: col }),
              s.text(eff, { x: 720, y, size: 20, color: C.muted }),
            ];
          }),
        );
        table.set({ visible: false });
        const insight = s.text('Lower nice = higher weight = vruntime grows slower = more CPU time.', { y: 510, size: 26, color: C.yellow, weight: 600, visible: false });
        return { heading, range, formula, table, insight };
      },
      steps: [
        {
          say: 'Not every process is equally important. Linux uses nice values, from $-20${minus twenty} to $19${nineteen}. Nice zero is the default. Lower nice means higher priority.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            await o.range.write({ duration: 500 });
          },
        },
        {
          say: 'Nice values map to weights in the kernel\'s `prio_to_weight`{prio to weight} table. The formula is: $\\text{vruntime} \\mathrel{+}= \\Delta t \\times \\frac{1024}{\\text{weight}}${vruntime increases by delta t times 1024 over the weight}. A higher weight makes the fraction smaller, so vruntime grows slower.',
          do: async (s, o) => {
            await o.formula.write({ duration: 800 });
          },
        },
        {
          say: 'Here are some concrete numbers. Nice minus five gives weight 3121. The multiplier is about 0.33, so vruntime grows at a third of the base rate — this process gets roughly three times more CPU. Nice five gives weight 335 and a multiplier over three, so it gets about a third of the CPU.',
          do: async (s, o) => {
            await o.table.fadeIn();
            await o.insight.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'rb-tree',
      title: 'The red-black tree',
      scene(s) {
        const heading = s.text('Tasks in a vruntime-ordered red-black tree', { x: 480, y: 30, size: 26, color: C.muted, visible: false });
        // Simple tree: 6 nodes arranged as a balanced-ish BST
        // vruntime values: 3, 7, 10, 14, 18, 22
        const nodes = [
          { v: 14, x: 480, y: 140 },   // root
          { v: 7, x: 280, y: 240 },    // left child
          { v: 18, x: 680, y: 240 },   // right child
          { v: 3, x: 160, y: 350 },    // left-left (leftmost!)
          { v: 10, x: 400, y: 350 },   // left-right
          { v: 22, x: 760, y: 350 },   // right-right
        ];
        const edges = [
          [0, 1], [0, 2], [1, 3], [1, 4], [2, 5],
        ];
        const lines = edges.map(([a, b]) =>
          s.line(nodes[a].x, nodes[a].y, nodes[b].x, nodes[b].y, { color: C.muted, width: 2, visible: false }),
        );
        const circles = nodes.map((n, i) => {
          const isLeftmost = i === 3;
          const col = isLeftmost ? C.yellow : C.muted;
          return s.circle(n.x, n.y, 28, { color: col, fill: col, opacity: isLeftmost ? 0.25 : 0.1, visible: false });
        });
        const labels = nodes.map((n, i) => {
          const isLeftmost = i === 3;
          return s.text(`${n.v}`, { x: n.x, y: n.y - 4, size: 22, color: isLeftmost ? C.yellow : C.ink, weight: isLeftmost ? 700 : 400, visible: false });
        });
        const leftArrow = s.arrow(100, 390, 130, 360, { color: C.yellow, width: 3, visible: false });
        const leftLbl = s.text('leftmost → O(1)', { x: 90, y: 420, size: 22, color: C.yellow, weight: 600, anchor: [0, 0.5], visible: false });
        const note = s.text('Insert/remove: $O(\\log n)$ — the tree stays balanced.', { y: 470, size: 24, color: C.muted, visible: false });
        const cache = s.text('Linux caches the leftmost pointer: `rb_leftmost()`{r b leftmost} is $O(1)${O of one}.', { y: 520, size: 24, color: C.green, visible: false });
        return { heading, lines, circles, labels, leftArrow, leftLbl, note, cache };
      },
      steps: [
        {
          say: 'CFS keeps all runnable tasks in a red-black tree, ordered by vruntime. Here is an example with six tasks. The root has vruntime fourteen, and the tree is balanced.',
          do: async (s, o) => {
            await o.heading.fadeIn();
            await s.all(o.lines.map((l) => l.draw()));
            await s.all(o.circles.map((c, i) => c.fadeIn({ delay: i * 80 })));
            await s.all(o.labels.map((l, i) => l.fadeIn({ delay: i * 80 })));
          },
        },
        {
          say: 'The leftmost node — vruntime three — is the next to run. Linux caches this pointer, so picking the next task is $O(1)${O of one}. Insertions and removals are $O(\\log n)${O of log n}.',
          do: async (s, o) => {
            await s.all(o.leftArrow.draw(), o.leftLbl.fadeIn());
            await o.circles[3].indicate();
            await o.note.fadeIn();
            await o.cache.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-nice',
      kind: 'blanks',
      title: 'Nice and weight',
      say: 'Fill in the blanks. Think about the direction: does higher weight speed up or slow down vruntime?',
      prompt: 'Complete the sentences about nice values and weights.',
      lines: [
        ['\\text{Nice } 0 \\text{ has weight } 1024.\\text{ Nice } {-5} \\text{ maps to a ___ weight (higher/lower).}', { id: 'a', answer: { type: 'text', value: 'higher', accept: ['higher'] }, hint: 'Lower nice = more priority = ?' }],
        ['\\text{With a higher weight, vruntime grows ___ (faster/slower).}', { id: 'b', answer: { type: 'text', value: 'slower', accept: ['slower'] }, hint: 'The weight is in the denominator of the vruntime formula.' }],
      ],
      solution: [
        'Nice $-5$ maps to weight 3121, which is higher than the default 1024. Because weight is in the denominator of $\\Delta t \\times 1024 / \\text{weight}$, a higher weight makes vruntime grow slower.',
        'Slower vruntime growth means the process stays near the leftmost position in the tree longer, so it gets more CPU time.',
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'time-slice',
      title: 'The scheduler period',
      scene(s) {
        const heading = s.text('Dividing the period by weight', { x: 480, y: 36, size: 28, color: C.purple, weight: 700, visible: false });
        const periodLbl = s.text(`sched_latency = ${SCHED_LATENCY} ms`, {
          x: 480, y: 85, size: 30, color: C.ink, font: 'mono', visible: false,
        });
        const weights = [3121, 1024, 335, 110]; // nice -5, 0, 5, 10
        const totalW = weights.reduce((a, b) => a + b, 0);
        const barY = 180;
        const barH = 50;
        const totalWidth = 700;
        const startX = 130;
        let cx = startX;
        const segs = weights.map((w, i) => {
          const segW = Math.round(totalWidth * w / totalW);
          const ms = (SCHED_LATENCY * w / totalW).toFixed(1);
          const r = s.rect(cx, barY, segW, barH, { color: PROCS[i].color, fill: PROCS[i].color, opacity: 0.5, radius: 4, visible: false });
          const lbl = s.text(`${PROCS[i].name}\n${ms} ms`, { x: cx + segW / 2, y: barY + barH / 2 - 4, size: 16, color: C.ink, visible: false });
          cx += segW;
          return s.group(r, lbl);
        });
        const brace = s.brace(startX, barY + barH + 10, startX + totalWidth, barY + barH + 10, { color: C.muted, visible: false });
        const braceLbl = s.text(`${SCHED_LATENCY} ms period`, { y: barY + barH + 50, size: 22, color: C.muted, visible: false });

        const formula = s.tex(
          '\\text{slice}_i = \\text{sched\\_latency} \\times \\frac{w_i}{\\sum w}',
          { y: 360, size: 34, visible: false },
        );
        const minGran = s.text(`Minimum slice: min_granularity = ${MIN_GRAN} ms (no preemption before that).`, { y: 430, size: 24, color: C.muted, font: 'mono', visible: false });
        const note = s.text('Every runnable task gets at least one turn within each period.', { y: 480, size: 24, color: C.green, visible: false });
        return { heading, periodLbl, segs, brace, braceLbl, formula, minGran, note };
      },
      steps: [
        {
          say: 'Once CFS picks a task, how long does it run? The scheduler has a period called `sched_latency`{sched latency}, 24 milliseconds in Linux 6.12. Each task gets a slice of that period proportional to its weight.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            await o.periodLbl.write({ duration: 500 });
          },
        },
        {
          say: 'Here are four tasks with nice values minus five, zero, five, and ten. Task A with weight 3121 gets the lion\'s share — about 16.3 milliseconds — while task D with weight 110 gets just 0.6 ms, clamped up to the minimum granularity of 3 ms.',
          do: async (s, o) => {
            await s.all(o.segs.map((seg, i) => seg.fadeIn({ shift: [0, -10], delay: i * 120 })));
            await s.all(o.brace.fadeIn(), o.braceLbl.fadeIn());
          },
        },
        {
          say: 'The formula: each task\'s slice equals the period times its weight over the total weight. And there is a floor: `min_granularity`{min granularity} is 3 ms, so no task runs for less than that. Note: in Linux 6.6 and later, EEVDF replaced these two tunables with a single `base_slice_ns`{base slice} parameter — 3 ms by default — that sets each task\'s time slice directly.',
          do: async (s, o) => {
            await o.formula.write({ duration: 700 });
            await o.minGran.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'sleeper-fairness',
      title: 'Sleeper fairness',
      scene(s) {
        const heading = s.text('What happens when a task sleeps?', { x: 480, y: 36, size: 28, color: C.purple, weight: 700, visible: false });
        // Timeline: A runs, B sleeps, C/D run, B wakes up
        const tlY = 150;
        const tlH = 44;
        const segData = [
          { name: 'A', color: C.blue, x: 80, w: 120 },
          { name: 'B', color: C.red, x: 200, w: 60 },
          { name: 'C', color: C.teal, x: 260, w: 100 },
          { name: 'D', color: C.orange, x: 360, w: 100 },
          { name: 'A', color: C.blue, x: 460, w: 100 },
          { name: 'C', color: C.teal, x: 560, w: 80 },
        ];
        const segs = segData.map((d) => {
          const r = s.rect(d.x, tlY, d.w, tlH, { color: d.color, fill: d.color, opacity: 0.4, radius: 3, visible: false });
          const lbl = s.text(d.name, { x: d.x + d.w / 2, y: tlY + tlH / 2 - 4, size: 18, color: C.ink, visible: false });
          return s.group(r, lbl);
        });
        const sleepLbl = s.text('B sleeps here…', { x: 400, y: tlY - 25, size: 20, color: C.red, visible: false });
        const sleepArrow = s.arrow(400, tlY - 15, 400, tlY, { color: C.red, width: 2, visible: false });
        // B wakes
        const wakeX = 660;
        const wakeLbl = s.text('B wakes!', { x: wakeX, y: tlY - 25, size: 22, color: C.red, weight: 600, visible: false });
        const wakeArrow = s.arrow(wakeX, tlY - 15, wakeX, tlY, { color: C.red, width: 2, visible: false });

        // vruntime comparison
        const vrY = 310;
        const minVr = s.text('min_vruntime of all tasks: 50', { x: 480, y: vrY, size: 24, color: C.muted, font: 'mono', visible: false });
        const bOld = s.text('B\'s old vruntime: 12  (way behind!)', { x: 480, y: vrY + 40, size: 24, color: C.red, visible: false });
        const danger = s.text('Danger: B would monopolize the CPU until it catches up.', { x: 480, y: vrY + 90, size: 24, color: C.yellow, weight: 600, visible: false });
        const fix = s.tex(
          '\\text{vruntime}_B = \\max(\\text{old}, \\;\\text{min\\_vruntime} - \\text{sched\\_latency})',
          { y: vrY + 150, size: 30, visible: false },
        );
        const fixVal = s.text('B gets: max(12, 50 − 24) = max(12, 26) = 26.  A small boost, not a monopoly.', { y: vrY + 210, size: 24, color: C.green, visible: false });
        return { heading, segs, sleepLbl, sleepArrow, wakeLbl, wakeArrow, minVr, bOld, danger, fix, fixVal };
      },
      steps: [
        {
          say: 'What happens when a process sleeps for a long time? While it sleeps, other tasks run and their vruntimes grow. When B wakes, its vruntime is way behind everyone else.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            await s.all(o.segs.map((seg, i) => seg.fadeIn({ delay: i * 100 })));
            await s.all(o.sleepLbl.fadeIn(), o.sleepArrow.draw());
            await s.all(o.wakeLbl.fadeIn(), o.wakeArrow.draw());
          },
        },
        {
          say: 'If the min vruntime is now 50 and B\'s is still 12, CFS would pick B every single time until it catches up. That would starve everyone else.',
          do: async (s, o) => {
            await o.minVr.fadeIn();
            await o.bOld.fadeIn();
            await o.danger.fadeIn();
          },
        },
        {
          say: 'The fix: when a task wakes, CFS sets its vruntime to the max of its old value and `min_vruntime`{min vruntime} minus `sched_latency`{sched latency}. So B gets a small boost — it runs soon — but it cannot monopolize the CPU for seconds.',
          do: async (s, o) => {
            await o.fix.write({ duration: 800 });
            await o.fixVal.fadeIn();
          },
        },
      ],
    },

    // 10 ------------------------------------------------------------------------------------------------
    {
      id: 'try-sleeper',
      kind: 'try',
      title: 'Sleeper vruntime',
      say: 'Think about what would happen without the cap.',
      prompt: 'Process B slept for 10 seconds. When it wakes, should CFS set its vruntime to 0?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Yes — it missed CPU time, so reset to 0.', why: 'That would give B a massive advantage, starving other tasks for seconds.' },
        { id: 'b', label: 'No — cap it near min_vruntime.', why: 'Correct. CFS places it at max(old_vruntime, min_vruntime − sched_latency), giving a small boost without starvation.' },
        { id: 'c', label: 'Yes — set it equal to min_vruntime exactly.', why: 'Close, but CFS actually subtracts sched_latency to give the sleeper a slight advantage. Setting it exactly equal would be less than fair.' },
      ],
      hint: 'If vruntime were reset to 0, B would run exclusively until its vruntime caught up with the others. That could take seconds.',
      solution: [
        'No. CFS caps the waking task\'s vruntime at $\\max(\\text{old vruntime},\\; \\text{min\\_vruntime} - \\text{sched\\_latency})$.',
        'This gives the sleeper a small latency advantage (it runs sooner than tasks that never slept), but prevents it from monopolizing the CPU.',
      ],
    },

    // 11 ------------------------------------------------------------------------------------------------
    {
      id: 'eevdf-motivation',
      title: 'The CFS latency problem',
      scene(s) {
        const heading = s.text('EEVDF: Earliest Eligible Virtual Deadline First', { x: 480, y: 36, size: 26, color: C.purple, weight: 700, visible: false });
        const prob = s.text('CFS problem: a low-nice interactive task waits just as long as a CPU hog.', { y: 90, size: 26, color: C.yellow, visible: false });
        const scenario = s.text('Tasks A (nice 0, interactive) and B (nice 0, batch). Same weight, same latency.', { y: 140, size: 24, color: C.muted, visible: false });

        const idea = s.text('EEVDF idea: each task gets a virtual deadline.', { y: 220, size: 28, color: C.green, weight: 600, visible: false });
        const formula = s.tex(
          '\\text{deadline} = \\text{vruntime} + \\frac{\\text{slice}}{\\text{weight}}',
          { y: 300, size: 36, visible: false },
        );
        const rule = s.text('Pick the eligible task with the earliest deadline.', { y: 380, size: 28, color: C.yellow, weight: 600, visible: false });
        const eligible = s.text('Eligible = the task has not run ahead of its fair share (vruntime ≤ fair vruntime).', { y: 430, size: 24, color: C.muted, visible: false });
        const result = s.text('Short-slice interactive tasks get earlier deadlines → lower latency.', { y: 500, size: 26, color: C.green, visible: false });
        return { heading, prob, scenario, idea, formula, rule, eligible, result };
      },
      steps: [
        {
          say: 'CFS has a latency problem. If two tasks have the same nice value, they get the same latency — even if one is an interactive editor making tiny requests and the other is a batch job burning CPU. The interactive task deserves to jump in quickly.',
          do: async (s, o) => {
            await o.heading.write({ duration: 700 });
            await o.prob.fadeIn();
            await o.scenario.fadeIn();
          },
        },
        {
          say: 'EEVDF fixes this. Each task gets a virtual deadline: its vruntime plus the slice divided by the weight. A task that asks for a short slice gets an earlier deadline. The scheduler picks the eligible task whose deadline comes first.',
          do: async (s, o) => {
            await o.idea.fadeIn();
            await o.formula.write({ duration: 700 });
            await o.rule.fadeIn();
          },
        },
        {
          say: 'Eligible means the task has not run ahead of its fair share. This prevents a task from gaming the system by requesting tiny slices over and over. The result: interactive tasks get lower latency without unfairness.',
          do: async (s, o) => {
            await o.eligible.fadeIn();
            await o.result.fadeIn();
          },
        },
      ],
    },

    // 12 ------------------------------------------------------------------------------------------------
    {
      id: 'eevdf-timeline',
      title: 'EEVDF in action',
      scene(s) {
        const heading = s.text('Comparing CFS vs EEVDF scheduling order', { x: 480, y: 30, size: 24, color: C.muted, visible: false });
        // Three tasks with different characteristics
        const tasks = [
          { name: 'A', color: C.blue, vr: 10, slice: 2, weight: 1024, desc: 'interactive' },
          { name: 'B', color: C.red, vr: 10, slice: 8, weight: 1024, desc: 'batch' },
          { name: 'C', color: C.teal, vr: 12, slice: 4, weight: 512, desc: 'normal' },
        ];

        // CFS timeline: pure vruntime order → A and B tied, C last
        const cfsY = 130;
        const cfsLabel = s.text('CFS (by vruntime):', { x: 70, y: cfsY + 15, size: 20, color: C.muted, anchor: [0, 0.5], visible: false });
        const cfsSegs = [
          { name: 'A', color: C.blue, x: 240, w: 80 },
          { name: 'B', color: C.red, x: 320, w: 240 },
          { name: 'C', color: C.teal, x: 560, w: 160 },
        ].map((d) => {
          const r = s.rect(d.x, cfsY, d.w, 36, { color: d.color, fill: d.color, opacity: 0.5, radius: 3, visible: false });
          const lbl = s.text(d.name, { x: d.x + d.w / 2, y: cfsY + 14, size: 16, color: C.ink, visible: false });
          return s.group(r, lbl);
        });

        // EEVDF timeline: by deadline (A: 10+2/1024≈10.002, B: 10+8/1024≈10.008, C: 12+4/512≈12.008)
        const evY = 230;
        const evLabel = s.text('EEVDF (by deadline):', { x: 70, y: evY + 15, size: 20, color: C.muted, anchor: [0, 0.5], visible: false });
        const evSegs = [
          { name: 'A', color: C.blue, x: 240, w: 80 },
          { name: 'B', color: C.red, x: 320, w: 240 },
          { name: 'C', color: C.teal, x: 560, w: 160 },
        ].map((d) => {
          const r = s.rect(d.x, evY, d.w, 36, { color: d.color, fill: d.color, opacity: 0.5, radius: 3, visible: false });
          const lbl = s.text(d.name, { x: d.x + d.w / 2, y: evY + 14, size: 16, color: C.ink, visible: false });
          return s.group(r, lbl);
        });

        // deadline table
        const tblY = 320;
        const tblHdr = s.group(
          s.text('Task', { x: 180, y: tblY, size: 20, color: C.muted, weight: 600 }),
          s.text('vruntime', { x: 310, y: tblY, size: 20, color: C.muted, weight: 600 }),
          s.text('slice', { x: 430, y: tblY, size: 20, color: C.muted, weight: 600 }),
          s.text('weight', { x: 540, y: tblY, size: 20, color: C.muted, weight: 600 }),
          s.text('deadline', { x: 680, y: tblY, size: 20, color: C.muted, weight: 600 }),
        );
        tblHdr.set({ visible: false });
        const tblRows = tasks.map((t, i) => {
          const y = tblY + 36 + i * 34;
          const dl = (t.vr + t.slice / t.weight).toFixed(3);
          return s.group(
            s.text(t.name, { x: 180, y, size: 20, color: t.color, weight: 600 }),
            s.text(`${t.vr}`, { x: 310, y, size: 20, color: t.color }),
            s.text(`${t.slice} ms`, { x: 430, y, size: 20, color: t.color }),
            s.text(`${t.weight}`, { x: 540, y, size: 20, color: t.color }),
            s.text(dl, { x: 680, y, size: 20, color: t.color, weight: 600 }),
          );
        });
        tblRows.forEach((r) => r.set({ visible: false }));

        const note = s.text('Same order here — but A\'s earlier deadline guarantees it goes first even if B happened to be picked by CFS.', { y: 530, size: 22, color: C.green, width: 800, visible: false });
        return { heading, cfsLabel, cfsSegs, evLabel, evSegs, tblHdr, tblRows, note };
      },
      steps: [
        {
          say: 'Let\'s see both schedulers side by side. Three tasks: A is interactive with a 2 ms slice, B is a batch job wanting 8 ms, and C is normal at 4 ms.',
          do: async (s, o) => {
            await o.heading.fadeIn();
            await o.tblHdr.fadeIn();
            await s.all(o.tblRows.map((r, i) => r.fadeIn({ delay: i * 100 })));
          },
        },
        {
          say: 'Under CFS, A and B both have vruntime 10. It is a coin flip which runs first. Under EEVDF, A\'s deadline is 10.002 and B\'s is 10.008. A wins because its shorter slice gives it an earlier deadline.',
          do: async (s, o) => {
            await s.all(o.cfsLabel.fadeIn(), ...o.cfsSegs.map((seg, i) => seg.fadeIn({ delay: i * 100 })));
            await s.all(o.evLabel.fadeIn(), ...o.evSegs.map((seg, i) => seg.fadeIn({ delay: i * 100 })));
          },
        },
        {
          say: 'The result is the same schedule in this case, but EEVDF guarantees that the interactive task A always gets picked first. Under CFS it would be arbitrary.',
          do: async (s, o) => {
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 13 ------------------------------------------------------------------------------------------------
    {
      id: 'lag-concept',
      title: 'Lag-based placement',
      scene(s) {
        const heading = s.text('EEVDF lag: who is owed CPU time?', { x: 480, y: 36, size: 28, color: C.purple, weight: 700, visible: false });
        const def = s.tex(
          '\\text{lag}(t) = \\text{fair\\_vruntime} - \\text{actual\\_vruntime}(t)',
          { y: 110, size: 34, visible: false },
        );
        const posLag = s.text('Positive lag → owed CPU time (ran less than fair share).', { x: 480, y: 180, size: 24, color: C.green, visible: false });
        const negLag = s.text('Negative lag → got more than fair share.', { x: 480, y: 220, size: 24, color: C.red, visible: false });

        // Visual: three tasks on a number line of lag
        const nlY = 330;
        const nlLine = s.line(100, nlY, 860, nlY, { color: C.muted, width: 2, visible: false });
        const nlZero = s.text('0', { x: 480, y: nlY + 24, size: 20, color: C.muted, visible: false });
        const nlZeroTick = s.line(480, nlY - 8, 480, nlY + 8, { color: C.muted, width: 2, visible: false });
        const lagDots = [
          { name: 'A', lag: 5, x: 630, color: C.blue },
          { name: 'B', lag: -3, x: 390, color: C.red },
          { name: 'C', lag: 0, x: 480, color: C.teal },
        ];
        const dots = lagDots.map((d) =>
          s.circle(d.x, nlY, 14, { color: d.color, fill: d.color, opacity: 0.6, visible: false }),
        );
        const dotLabels = lagDots.map((d) =>
          s.text(`${d.name} (lag ${d.lag > 0 ? '+' : ''}${d.lag})`, { x: d.x, y: nlY - 28, size: 18, color: d.color, visible: false }),
        );
        const placement = s.text('Linux 6.12: when a task wakes, place it in the tree based on its lag.', { y: 420, size: 26, color: C.yellow, weight: 600, visible: false });
        const detail = s.text('Positive lag → placed further left (runs sooner). Negative lag → placed right (waits).', { y: 470, size: 24, color: C.muted, visible: false });
        const benefit = s.text('No gaming: a task that slept cannot jump ahead of tasks that have been waiting.', { y: 520, size: 24, color: C.green, visible: false });
        return { heading, def, posLag, negLag, nlLine, nlZero, nlZeroTick, dots, dotLabels, placement, detail, benefit };
      },
      steps: [
        {
          say: 'EEVDF also tracks lag: how far ahead or behind each task is from its fair share. Lag equals the fair vruntime minus the task\'s actual vruntime. Positive lag means the task is owed CPU time. Negative lag means it got more than its share.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            await o.def.write({ duration: 700 });
            await s.all(o.posLag.fadeIn(), o.negLag.fadeIn());
          },
        },
        {
          say: 'Here, A has lag plus five — it is owed time. B has lag minus three — it ran ahead. C is exactly at zero.',
          do: async (s, o) => {
            await s.all(o.nlLine.draw(), o.nlZero.fadeIn(), o.nlZeroTick.fadeIn());
            await s.all(o.dots.map((d, i) => d.fadeIn({ delay: i * 120 })));
            await s.all(o.dotLabels.map((l, i) => l.fadeIn({ delay: i * 120 })));
          },
        },
        {
          say: 'In Linux 6.12, when a task wakes up, the kernel places it in the tree based on its lag. Positive lag goes further left, so it runs sooner. Negative lag goes right. This prevents gaming: a task cannot sleep and then hog the CPU.',
          do: async (s, o) => {
            await o.placement.fadeIn();
            await o.detail.fadeIn();
            await o.benefit.fadeIn();
          },
        },
      ],
    },

    // 14 ------------------------------------------------------------------------------------------------
    {
      id: 'workout-vruntime',
      kind: 'workout',
      title: 'Compute the next vruntime',
      say: 'Grab paper. Use the vruntime formula to figure out who runs and what happens after.',
      prompt: 'Three processes: A (weight 1024, vruntime 20), B (weight 3121, vruntime 18), C (weight 335, vruntime 22). Which runs next? After a 4 ms time slice, what is its new vruntime?',
      answer: { type: 'proof' },
      hints: [
        'The smallest vruntime runs next.',
        '$\\text{vruntime} \\mathrel{+}= \\Delta t \\times 1024 / \\text{weight}$.',
      ],
      solution: [
        'B has vruntime 18, the smallest, so B runs next.',
        '$\\Delta\\text{vruntime} = 4 \\times 1024 / 3121 \\approx 1.31$.',
        'B\'s new vruntime $= 18 + 1.31 \\approx 19.31$.',
        'B still has the smallest vruntime (19.31 < 20 < 22), so it would run again.',
      ],
      rubric: [
        'Correctly identified B as having the smallest vruntime (18).',
        'Applied the formula: $4 \\times 1024 / 3121 \\approx 1.31$.',
        'Computed the new vruntime: $18 + 1.31 \\approx 19.31$.',
        'Noted that B still has the smallest vruntime and would continue running.',
      ],
    },

    // 15 ------------------------------------------------------------------------------------------------
    {
      id: 'preemption',
      title: 'When does the current task stop?',
      scene(s) {
        const heading = s.text('Three reasons to preempt', { x: 480, y: 36, size: 28, color: C.purple, weight: 700, visible: false });
        const reasons = [
          { num: '1', text: 'Its time slice expires (vruntime crossed the threshold).', color: C.blue },
          { num: '2', text: 'A higher-priority task wakes → need_resched flag set.', color: C.red },
          { num: '3', text: 'It voluntarily yields (calls sched_yield or blocks on I/O).', color: C.teal },
        ];
        const items = reasons.map((r, i) => {
          const y = 120 + i * 80;
          const num = s.text(r.num, { x: 120, y, size: 36, color: r.color, weight: 700, visible: false });
          const txt = s.text(r.text, { x: 160, y, size: 24, color: C.ink, anchor: [0, 0.5], width: 680, visible: false });
          return { num, txt };
        });

        const checkTitle = s.text('When is need_resched checked?', { x: 480, y: 380, size: 26, color: C.yellow, weight: 600, visible: false });
        const checks = [
          'On every timer tick (the tick handler calls scheduler_tick).',
          'On return from a system call.',
          'On return from an interrupt handler.',
        ];
        const checkItems = checks.map((c, i) => {
          const y = 430 + i * 36;
          return s.text(`• ${c}`, { x: 140, y, size: 22, color: C.muted, anchor: [0, 0.5], width: 700, visible: false });
        });
        const note = s.text('The kernel never preempts mid-instruction — only at safe points.', { y: 560, size: 22, color: C.green, visible: false });
        return { heading, items, checkTitle, checkItems, note };
      },
      steps: [
        {
          say: 'Three things stop the running task. One: its time slice expires. Two: a higher-priority task wakes up and the kernel sets the `need_resched`{need resched} flag. Three: the task voluntarily yields or blocks on I/O.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            for (const item of o.items) {
              await s.all(item.num.fadeIn(), item.txt.fadeIn());
            }
          },
        },
        {
          say: 'The kernel checks `need_resched`{need resched} at three safe points: on every timer tick, on return from a system call, and on return from an interrupt. It never preempts the CPU mid-instruction.',
          do: async (s, o) => {
            await o.checkTitle.fadeIn();
            await s.all(o.checkItems.map((c, i) => c.fadeIn({ delay: i * 120 })));
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 16 ------------------------------------------------------------------------------------------------
    {
      id: 'explain-fairness',
      kind: 'explain',
      title: 'Explain virtual runtime fairness',
      say: 'Before we wrap up, explain the core mechanism in your own words.',
      prompt: 'Explain how virtual runtime ensures that every process gets its proportional share of the CPU.',
      points: [
        'Each process accumulates vruntime as it runs, but the rate depends on its weight (nice value).',
        'The scheduler always picks the process with the smallest vruntime — the one most behind its fair share.',
        'Higher-weight processes accumulate vruntime more slowly, so they stay at the leftmost position longer and get more CPU.',
        'Over time, all processes converge to roughly equal vruntime, which means each received CPU proportional to its weight.',
      ],
    },
  ],
};
