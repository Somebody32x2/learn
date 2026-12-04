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
  { name: 'A', color: C.blue, fill: FILL.blue },
  { name: 'B', color: C.red, fill: FILL.red },
  { name: 'C', color: C.teal, fill: FILL.teal },
  { name: 'D', color: C.orange, fill: FILL.orange },
];

/** Nice-to-weight mapping (kernel sched_prio_to_weight[] excerpt). */
const NICE_WEIGHTS = [
  { nice: -5, weight: 3121 },
  { nice: 0, weight: 1024 },
  { nice: 5, weight: 335 },
  { nice: 10, weight: 110 },
];
const NICE_0 = 1024;

// Scheduler tunables scale by 1 + ilog2(min(CPUs, 8)) (SCHED_TUNABLESCALING_LOG); the Pi 5 has 4 cores.
const CPUS = 4;
const SCALE = 1 + Math.floor(Math.log2(Math.min(CPUS, 8)));
const SCHED_LATENCY = 6 * SCALE; // ms, CFS sched_latency (removed with EEVDF in 6.6)
const MIN_GRAN = 0.75 * SCALE;   // ms, CFS min_granularity (renamed base_slice in 6.6)
const BASE_SLICE = 0.75 * SCALE; // ms, EEVDF base_slice_ns default

const fmt = (x) => String(+x.toFixed(2));
const vrDelta = (dt, weight) => dt * NICE_0 / weight;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

/** CFS: one period split by weight; each slice clamped up to min_granularity. */
function cfsShares(weights, period) {
  const total = sum(weights);
  return weights.map((w) => {
    const raw = period * w / total;
    return { raw, slice: Math.max(MIN_GRAN, raw) };
  });
}

// Sleeper fairness (CFS place_entity with GENTLE_FAIR_SLEEPERS: credit = sched_latency / 2).
const SLEEP_MIN_VR = 50;
const SLEEP_B_OLD = 12;
const SLEEP_CREDIT = SCHED_LATENCY / 2;
const SLEEP_B_NEW = Math.max(SLEEP_B_OLD, SLEEP_MIN_VR - SLEEP_CREDIT);

// CFS vs EEVDF: three tasks, simulated for the first HORIZON ms.
const EV_TASKS = [
  { name: 'A', color: C.blue, fill: FILL.blue, vr: 10, slice: 2, weight: 1024 },
  { name: 'B', color: C.red, fill: FILL.red, vr: 10, slice: 8, weight: 1024 },
  { name: 'C', color: C.teal, fill: FILL.teal, vr: 12, slice: 4, weight: 512 },
];
const QUEUED = ['B', 'A', 'C']; // order the tasks were queued; CFS breaks vruntime ties by it
const HORIZON = 10;
const avgVruntime = (ts) => sum(ts.map((t) => t.weight * t.vr)) / sum(ts.map((t) => t.weight));
const deadlineOf = (t) => t.vr + vrDelta(t.slice, t.weight);
const EV_V = avgVruntime(EV_TASKS);

function simulate(pick, runFor) {
  const ts = EV_TASKS.map((t) => ({ ...t }));
  const segs = [];
  let now = 0;
  while (now < HORIZON - 1e-9) {
    const t = pick(ts);
    const dt = Math.min(runFor(t, ts), HORIZON - now);
    const last = segs.at(-1);
    if (last && last.name === t.name) last.end += dt;
    else segs.push({ name: t.name, color: t.color, fill: t.fill, start: now, end: now + dt });
    t.vr += vrDelta(dt, t.weight);
    now += dt;
  }
  return segs;
}
const CFS_RUN = simulate(
  (ts) => ts.reduce((best, t) => (t.vr < best.vr || (t.vr === best.vr && QUEUED.indexOf(t.name) < QUEUED.indexOf(best.name)) ? t : best)),
  (t, ts) => Math.max(MIN_GRAN, SCHED_LATENCY * t.weight / sum(ts.map((u) => u.weight))),
);
const EEVDF_RUN = simulate(
  (ts) => {
    const V = avgVruntime(ts);
    return ts.filter((t) => t.vr <= V + 1e-9).reduce((best, t) => (deadlineOf(t) < deadlineOf(best) ? t : best));
  },
  (t) => t.slice,
);
const firstRun = (segs, name) => segs.find((g) => g.name === name).start;

// Lag number line.
const LAGS = [
  { name: 'A', lag: 5, color: C.blue, fill: FILL.blue },
  { name: 'B', lag: -3, color: C.red, fill: FILL.red },
  { name: 'C', lag: 0, color: C.teal, fill: FILL.teal },
];
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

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
        const cpu = s.rect(380, 260, 200, 80, { color: C.green, fill: FILL.green, radius: 12, visible: false });
        const cpuLbl = s.text('CPU', { x: 480, y: 298, size: 30, color: C.green, weight: 700, visible: false });
        const boxes = PROCS.map((p, i) => {
          const x = 180 + i * 200;
          const r = s.rect(x - 60, 70, 120, 60, { color: p.color, fill: p.fill, radius: 8, visible: false });
          const lbl = s.text(p.name, { x, y: 98, size: 28, color: p.color, weight: 700, visible: false });
          return s.group(r, lbl);
        });
        const arrows = PROCS.map((p, i) => {
          const x = 180 + i * 200;
          return s.arrow(x, 135, 480 + (i - 1.5) * 40, 256, { color: p.color, width: 2, visible: false });
        });
        const q = s.text('Who runs next? For how long?', { y: 420, size: 32, color: C.yellow, weight: 600, visible: false });
        const def = s.text('The **scheduler** answers both, every time a task blocks, wakes, or uses up its slice.', { y: 485, size: 26, color: C.muted, width: 820, visible: false });
        return { cpu, cpuLbl, boxes, arrows, q, def };
      },
      steps: [
        {
          say: 'Here is the fundamental tension. Four processes, A, B, C and D, each want to run. But there is one CPU.',
          do: async (s, o) => {
            await s.all(o.cpu.fadeIn(), o.cpuLbl.fadeIn());
            await s.all(o.boxes.map((b, i) => b.fadeIn({ shift: [0, -20], delay: i * 120 })));
          },
        },
        {
          say: 'Every one of them wants the processor right now. Someone has to decide who goes next, and for how long.',
          do: async (s, o) => {
            await s.all(o.arrows.map((a, i) => a.draw({ delay: i * 100 })));
            await o.q.fadeIn();
          },
        },
        {
          say: 'That someone is the scheduler. It runs every time a task blocks, wakes up, or uses up its time slice: thousands of times per second on a busy machine.',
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
        const title = s.text('Round robin: equal time slices', { x: 480, y: 60, size: 28, color: C.muted, visible: false });
        const baseline = 160;
        const sliceW = 90;
        const tlHeight = 50;
        // 2 rounds of A B C D
        const segs = [];
        for (let round = 0; round < 2; round++) {
          for (let i = 0; i < 4; i++) {
            const idx = round * 4 + i;
            const x = 80 + idx * sliceW;
            const r = s.rect(x, baseline, sliceW - 4, tlHeight, {
              color: PROCS[i].color, fill: PROCS[i].fill, radius: 4, visible: false,
            });
            const lbl = s.text(PROCS[i].name, { x: x + sliceW / 2 - 2, y: baseline + tlHeight / 2 - 2, size: 24, color: PROCS[i].color, weight: 700, visible: false });
            segs.push(s.group(r, lbl));
          }
        }
        const timeArrow = s.arrow(75, baseline + tlHeight + 30, 800, baseline + tlHeight + 30, { color: C.muted, width: 2, visible: false });
        const timeLbl = s.text('time', { x: 815, y: baseline + tlHeight + 30, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const prob = s.text('Problem: what if A matters more than D?', { y: 340, size: 30, color: C.yellow, weight: 600, visible: false });
        const prob2 = s.text('Equal slices treat every process alike. We need a way to give A more CPU time.', { y: 410, size: 26, color: C.muted, width: 760, visible: false });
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
        const heading = s.text('CFS: Completely Fair Scheduler', { x: 480, y: 56, size: 28, color: C.purple, weight: 700, visible: false });
        const idea = s.text('The task with the smallest virtual runtime runs next.', { y: 108, size: 26, color: C.muted, visible: false });
        const baseline = 450;
        const barX = [260, 420, 580, 740];
        const initH = [80, 120, 50, 160]; // initial vruntime heights
        const initV = [8, 12, 5, 16];
        const bars = PROCS.map((p, i) => {
          const h = initH[i];
          const bar = s.rect(barX[i] - 24, baseline - h, 48, h, { color: p.color, fill: p.fill, radius: 4, visible: false });
          const val = s.text(`${initV[i]}`, { x: barX[i], y: baseline - h - 20, size: 24, color: p.color, visible: false });
          const nm = s.text(p.name, { x: barX[i], y: baseline + 24, size: 24, color: p.color, weight: 600, visible: false });
          return { bar, val, nm };
        });
        const baseLine = s.line(200, baseline, 800, baseline, { color: C.muted, width: 1, dash: [4, 4], visible: false });
        const vrLabel = s.text('vruntime', { x: 160, y: baseline - 80, size: 24, color: C.muted, rotate: -90, visible: false });
        const pick = s.surround(bars[2].bar, { color: C.yellow, pad: 6, radius: 8, visible: false });
        const pickLbl = s.text('runs next', { x: barX[2], y: baseline - initH[2] - 54, size: 24, color: C.yellow, weight: 600, visible: false });

        // grown bars after C runs for a bit
        const grownH = [80, 120, 110, 160];
        const grownV = [8, 12, 11, 16];
        const grownBars = PROCS.map((p, i) => {
          const h = grownH[i];
          return s.rect(barX[i] - 24, baseline - h, 48, h, { color: p.color, fill: p.fill, radius: 4, visible: false });
        });
        const grownVals = PROCS.map((p, i) =>
          s.text(`${grownV[i]}`, { x: barX[i], y: baseline - grownH[i] - 20, size: 24, color: p.color, visible: false }));
        const pickA = s.surround(grownBars[0], { color: C.yellow, pad: 6, radius: 8, visible: false });
        const pickALbl = s.text('runs next', { x: barX[0], y: baseline - grownH[0] - 54, size: 24, color: C.yellow, weight: 600, visible: false });
        const grow = s.text('C ran, so its vruntime grew from 5 to 11. Now A, at 8, is the furthest behind.', { y: 535, size: 24, color: C.muted, width: 820, visible: false });
        return { heading, idea, bars, baseLine, vrLabel, pick, pickLbl, grownBars, grownVals, pickA, pickALbl, grow };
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
          say: 'Right now, C has vruntime five, the smallest. So C gets the CPU.',
          do: async (s, o) => {
            await s.all(o.pick.fadeIn(), o.pickLbl.fadeIn());
          },
        },
        {
          say: 'As C runs, its vruntime grows, here from five to eleven. Now A, at eight, is the smallest, so the scheduler switches to A. That is the whole idea: vruntime only goes up, and the process furthest behind runs next.',
          do: async (s, o) => {
            await s.all(o.pick.fadeOut(), o.pickLbl.fadeOut());
            // morph C's bar to the grown version
            await s.all(o.bars[2].bar.morphTo(o.grownBars[2]), o.bars[2].val.morphTo(o.grownVals[2]));
            await s.all(o.pickA.fadeIn(), o.pickALbl.fadeIn());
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
        { id: 'c', label: 'C (vruntime 15)', why: 'C has the largest vruntime: it has had the most weighted CPU time, so it runs last.' },
        { id: 'd', label: 'D (vruntime 3)', why: 'Correct. D has the smallest vruntime, so it is furthest behind and runs next.' },
      ],
      hint: 'CFS always picks the process that is most behind: the one with the smallest virtual runtime.',
      solution: [
        'D has vruntime 3, the smallest of the four. CFS always picks the task with the smallest vruntime, so D runs next.',
        'After D runs for a while its vruntime grows past 7, and then B (vruntime 7) becomes the smallest and gets picked.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'nice-weights',
      title: 'Nice values and weights',
      scene(s) {
        const heading = s.text('Nice values control priority', { x: 480, y: 56, size: 28, color: C.purple, weight: 700, visible: false });
        const range = s.tex('\\text{nice} \\in [-20, 19]', { y: 110, size: 32, visible: false });
        const formula = s.tex(
          '\\text{vruntime} \\mathrel{+}= \\Delta t \\times \\frac{1024}{\\text{weight}}',
          { y: 195, size: 38, visible: false },
        );
        const cols = [200, 340, 490, 700];
        const table = s.group(
          // header
          s.text('nice', { x: cols[0], y: 280, size: 24, color: C.muted, weight: 600 }),
          s.text('weight', { x: cols[1], y: 280, size: 24, color: C.muted, weight: 600 }),
          s.text('×1024/w', { x: cols[2], y: 280, size: 24, color: C.muted, weight: 600 }),
          s.text('effect', { x: cols[3], y: 280, size: 24, color: C.muted, weight: 600 }),
          // rows
          ...NICE_WEIGHTS.flatMap((nw, i) => {
            const y = 320 + i * 40;
            const mult = (NICE_0 / nw.weight).toFixed(2);
            const eff = nw.nice < 0 ? 'slower → more CPU' : nw.nice === 0 ? 'baseline' : 'faster → less CPU';
            const col = nw.nice < 0 ? C.green : nw.nice === 0 ? C.blue : C.red;
            return [
              s.text(nw.nice < 0 ? `−${-nw.nice}` : `${nw.nice}`, { x: cols[0], y, size: 24, color: col }),
              s.text(`${nw.weight}`, { x: cols[1], y, size: 24, color: col }),
              s.text(mult, { x: cols[2], y, size: 24, color: col }),
              s.text(eff, { x: cols[3], y, size: 24, color: C.muted }),
            ];
          }),
        );
        table.hide();
        const insight = s.text('Lower nice = higher weight = vruntime grows slower = more CPU time.', { y: 510, size: 26, color: C.yellow, weight: 600, width: 840, visible: false });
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
          say: 'Nice values map to weights in the kernel\'s `sched_prio_to_weight`{sched prio to weight} table. The formula is: $\\text{vruntime} \\mathrel{+}= \\Delta t \\times \\frac{1024}{\\text{weight}}${vruntime increases by delta t times 1024 over the weight}. A higher weight makes the fraction smaller, so vruntime grows slower.',
          do: async (s, o) => {
            await o.formula.write({ duration: 800 });
          },
        },
        {
          say: 'Here are some concrete numbers. Nice minus five gives weight 3121, a multiplier of about 0.33: its vruntime grows at a third of the base rate, so it gets about three times the CPU of a nice zero task. Nice five gives weight 335 and a multiplier over three, so it gets about a third as much.',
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
        const heading = s.text('Tasks in a vruntime-ordered red-black tree', { x: 480, y: 56, size: 26, color: C.muted, visible: false });
        // Simple tree: 6 nodes arranged as a balanced BST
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
        const lines = edges.map(([a, b]) => {
          const A = nodes[a], B = nodes[b], L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L * 30, uy = (B.y - A.y) / L * 30;
          return s.line(A.x + ux, A.y + uy, B.x - ux, B.y - uy, { color: C.muted, width: 2, visible: false });
        }
        );
        const circles = nodes.map((n, i) => {
          const isLeftmost = i === 3;
          return s.circle(n.x, n.y, 30, { color: isLeftmost ? C.yellow : C.muted, fill: isLeftmost ? FILL.yellow : FILL.ink, width: 2, visible: false });
        });
        const labels = nodes.map((n, i) => {
          const isLeftmost = i === 3;
          return s.text(`${n.v}`, { x: n.x, y: n.y - 2, size: 24, color: isLeftmost ? C.yellow : C.ink, weight: isLeftmost ? 700 : 400, visible: false });
        });
        const leftArrow = s.arrow(100, 400, 134, 370, { color: C.yellow, width: 3, visible: false });
        const leftLbl = s.text('leftmost = next to run', { x: 70, y: 425, size: 24, color: C.yellow, weight: 600, anchor: [0, 0.5], visible: false });
        const note = s.text('Insert and remove: $O(\\log n)$, and the tree stays balanced.', { y: 480, size: 24, color: C.muted, visible: false });
        const cache = s.text('The kernel caches the leftmost node (`rb_first_cached()`), so picking is $O(1)$.', { y: 525, size: 24, color: C.green, visible: false });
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
          say: 'The leftmost node, vruntime three, is the next to run. The kernel caches a pointer to it, so picking the next task is $O(1)${O of one}. Insertions and removals are $O(\\log n)${O of log n}.',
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
        ['\\text{Nice } 0 \\text{ has weight } 1024.\\text{ Nice } {-5} \\text{ maps to a }', { id: 'a', answer: { type: 'text', value: 'higher', accept: ['higher'] }, hint: 'Lower nice = more priority = ?' }, '\\text{ weight (higher/lower).}'],
        ['\\text{With a higher weight, vruntime grows }', { id: 'b', answer: { type: 'text', value: 'slower', accept: ['slower'] }, hint: 'The weight is in the denominator of the vruntime formula.' }, '\\text{ (faster/slower).}'],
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
        const heading = s.text('Dividing the period by weight', { x: 480, y: 56, size: 28, color: C.purple, weight: 700, visible: false });
        const periodLbl = s.text(`sched_latency = ${fmt(SCHED_LATENCY)} ms`, {
          x: 480, y: 104, size: 30, color: C.ink, font: 'mono', visible: false,
        });
        const weights = NICE_WEIGHTS.map((nw) => nw.weight); // nice -5, 0, 5, 10
        const shares = cfsShares(weights, SCHED_LATENCY);
        const totalW = sum(weights);
        const barY = 185;
        const barH = 50;
        const totalWidth = 680;
        const startX = 100;
        let cx = startX;
        const segs = [];
        const rects = [];
        weights.forEach((w, i) => {
          const segW = Math.round(totalWidth * w / totalW);
          const mid = cx + segW / 2;
          const text = `${PROCS[i].name} ${shares[i].raw.toFixed(1)} ms`;
          const r = s.rect(cx, barY, segW, barH, { color: PROCS[i].color, fill: PROCS[i].fill, radius: 4, visible: false });
          rects.push(r);
          if (segW >= 120) {
            const lbl = s.text(text, { x: mid, y: barY + barH / 2 - 2, size: 24, color: PROCS[i].color, weight: 600, visible: false });
            segs.push(s.group(r, lbl));
          } else {
            // too thin to hold its label: label above, with a leader line (C to the left, D to the right)
            const lx = i === 2 ? mid - 60 : mid + 44;
            const lbl = s.text(text, { x: lx, y: barY - 36, size: 24, color: PROCS[i].color, weight: 600, visible: false });
            const lead = s.line(lx, barY - 22, mid, barY - 2, { color: PROCS[i].color, width: 1.5, visible: false });
            segs.push(s.group(r, lbl, lead));
          }
          cx += segW;
        });
        const brace = s.brace(startX, barY + barH + 10, startX + totalWidth, barY + barH + 10, { color: C.muted, visible: false });
        const braceLbl = s.text(`${fmt(SCHED_LATENCY)} ms period`, { x: startX + totalWidth / 2, y: barY + barH + 52, size: 24, color: C.muted, visible: false });

        const formula = s.tex(
          '\\text{slice}_i = \\text{sched\\_latency} \\times \\frac{w_i}{\\sum w}',
          { y: 365, size: 34, visible: false },
        );
        const floored = shares.flatMap((sh, i) => (sh.slice > sh.raw ? [PROCS[i].name] : []));
        const minGran = s.text(`Floor: \`min_granularity\` = ${fmt(MIN_GRAN)} ms, so ${floored.join(' and ')} each run ${fmt(MIN_GRAN)} ms.`, { y: 440, size: 24, color: C.muted, visible: false });
        const lo = rects[NICE_WEIGHTS.length - floored.length].box();
        const hi = rects.at(-1).box();
        const dMark = s.surround({ x: lo.x, y: lo.y, w: hi.x + hi.w - lo.x, h: lo.h }, { color: C.yellow, pad: 4, radius: 4, visible: false });
        const eevdf1 = s.text('Linux 6.6+ (EEVDF): no period and no `min_granularity`.', { y: 495, size: 24, color: C.yellow, visible: false });
        const eevdf2 = s.text(`Every task gets a slice of \`base_slice_ns\` = ${fmt(BASE_SLICE)} ms on the Pi 5.`, { y: 535, size: 24, color: C.green, visible: false });
        return { heading, periodLbl, segs, brace, braceLbl, formula, minGran, dMark, eevdf1, eevdf2 };
      },
      steps: [
        {
          say: 'Once CFS picks a task, how long does it run? CFS has a period called `sched_latency`{sched latency}: 6 milliseconds times one plus log two of the CPU count, so 18 milliseconds on the Pi 5\'s four cores. Each task gets a slice of that period proportional to its weight.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            await o.periodLbl.write({ duration: 500 });
          },
        },
        {
          say: 'Here are four tasks with nice values minus five, zero, five, and ten. Task A, with weight 3121, gets the lion\'s share, about 12.2 milliseconds. Task D, with weight 110, gets just 0.4 milliseconds.',
          do: async (s, o) => {
            await s.all(o.segs.map((seg, i) => seg.fadeIn({ shift: [0, -10], delay: i * 120 })));
            await s.all(o.brace.fadeIn(), o.braceLbl.fadeIn());
          },
        },
        {
          say: 'The formula: each task\'s slice is the period times its weight over the total weight. And there is a floor: `min_granularity`{min granularity}, 2.25 milliseconds on the Pi 5. So C and D each run 2.25 milliseconds, not 1.3 and 0.4.',
          do: async (s, o) => {
            await o.formula.write({ duration: 700 });
            await s.all(o.minGran.fadeIn(), o.dMark.fadeIn());
          },
        },
        {
          say: 'That is how CFS worked up to Linux 6.5. Since 6.6, EEVDF has no period and no minimum granularity: every task simply gets a slice of `base_slice_ns`{base slice}, 0.75 milliseconds times the same CPU factor, which is 2.25 milliseconds on the Pi 5.',
          do: async (s, o) => {
            await o.eevdf1.fadeIn();
            await o.eevdf2.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'sleeper-fairness',
      title: 'Sleeper fairness',
      scene(s) {
        const heading = s.text('What happens when a task sleeps?', { x: 480, y: 56, size: 28, color: C.purple, weight: 700, visible: false });
        // Timeline: A runs, B runs then sleeps, C/D/A/C run, B wakes up
        const tlY = 140;
        const tlH = 44;
        const segData = [
          { p: 0, x: 200, w: 120 },
          { p: 1, x: 320, w: 60 },
          { p: 2, x: 380, w: 100 },
          { p: 3, x: 480, w: 100 },
          { p: 0, x: 580, w: 100 },
          { p: 2, x: 680, w: 80 },
        ];
        const segs = segData.map((d) => {
          const p = PROCS[d.p];
          const r = s.rect(d.x, tlY, d.w, tlH, { color: p.color, fill: p.fill, radius: 3, visible: false });
          const lbl = s.text(p.name, { x: d.x + d.w / 2, y: tlY + tlH / 2 - 2, size: 24, color: p.color, weight: 600, visible: false });
          return s.group(r, lbl);
        });
        const sleepX = 380;
        const wakeX = 760;
        const sleepLbl = s.text('B sleeps', { x: sleepX, y: tlY - 34, size: 24, color: C.red, visible: false });
        const sleepArrow = s.arrow(sleepX, tlY - 20, sleepX, tlY - 2, { color: C.red, width: 2, visible: false });
        const wakeLbl = s.text('B wakes', { x: wakeX, y: tlY - 34, size: 24, color: C.red, weight: 600, visible: false });
        const wakeArrow = s.arrow(wakeX, tlY - 20, wakeX, tlY - 2, { color: C.red, width: 2, visible: false });
        const asleep = s.line(sleepX, tlY + tlH + 16, wakeX, tlY + tlH + 16, { color: C.red, width: 2, dash: [6, 5], visible: false });
        const asleepLbl = s.text('B asleep: everyone else\'s vruntime grows', { x: (sleepX + wakeX) / 2, y: tlY + tlH + 42, size: 24, color: C.red, visible: false });

        // vruntime comparison
        const vrY = 310;
        const minVr = s.text(`min_vruntime of the queue: ${SLEEP_MIN_VR}`, { x: 480, y: vrY, size: 24, color: C.muted, font: 'mono', visible: false });
        const bOld = s.text(`B's old vruntime: ${SLEEP_B_OLD}  (way behind!)`, { x: 480, y: vrY + 40, size: 24, color: C.red, visible: false });
        const danger = s.text('Danger: B would monopolize the CPU until it catches up.', { x: 480, y: vrY + 88, size: 24, color: C.yellow, weight: 600, visible: false });
        const fix = s.tex(
          '\\text{vruntime}_B = \\max\\!\\left(\\text{old},\\; \\text{min\\_vruntime} - \\tfrac{\\text{sched\\_latency}}{2}\\right)',
          { y: vrY + 150, size: 30, visible: false },
        );
        const fixVal = s.text(`B gets max(${SLEEP_B_OLD}, ${SLEEP_MIN_VR} − ${fmt(SLEEP_CREDIT)}) = ${fmt(SLEEP_B_NEW)}: a small head start, not a monopoly.`, { y: vrY + 215, size: 24, color: C.green, visible: false });
        return { heading, segs, sleepLbl, sleepArrow, wakeLbl, wakeArrow, asleep, asleepLbl, minVr, bOld, danger, fix, fixVal };
      },
      steps: [
        {
          say: 'What happens when a process sleeps for a long time? While B sleeps, the other tasks run and their vruntimes grow. When B wakes, its vruntime is way behind everyone else\'s.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            await s.all(o.segs.map((seg, i) => seg.fadeIn({ delay: i * 100 })));
            await s.all(o.sleepLbl.fadeIn(), o.sleepArrow.draw());
            await s.all(o.asleep.draw(), o.asleepLbl.fadeIn());
            await s.all(o.wakeLbl.fadeIn(), o.wakeArrow.draw());
          },
        },
        {
          say: 'If the smallest vruntime in the queue is now 50 and B\'s is still 12, CFS would pick B every single time until it caught up. That would starve everyone else.',
          do: async (s, o) => {
            await o.minVr.fadeIn();
            await o.bOld.fadeIn();
            await o.danger.fadeIn();
          },
        },
        {
          say: 'The fix: when a task wakes, CFS sets its vruntime to the larger of its old value and `min_vruntime`{min vruntime} minus half of `sched_latency`{sched latency}. Here that is 50 minus 9, so 41: B runs soon, but it cannot monopolize the CPU.',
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
        { id: 'a', label: 'Yes: it missed CPU time, so reset it to 0.', why: 'That would put B far behind everyone, so it would run nonstop until its vruntime caught up, starving the other tasks.' },
        { id: 'b', label: 'No: place it just below `min_vruntime`.', why: 'Correct. CFS uses max(old vruntime, min_vruntime − sched_latency / 2): a small head start without starvation.' },
        { id: 'c', label: 'No: set it exactly to `min_vruntime`.', why: 'Close, but CFS places it up to half a sched_latency below min_vruntime, so a sleeper gets a small head start and runs soon after waking.' },
      ],
      hint: 'If vruntime were reset to 0, B would run exclusively until its vruntime caught up with the others. That could take seconds.',
      solution: [
        'No. CFS sets the waking task\'s vruntime to $\\max(\\text{old vruntime},\\; \\text{min\\_vruntime} - \\text{sched\\_latency}/2)$.',
        'This gives the sleeper a small latency advantage (it runs sooner than tasks that never slept), but prevents it from monopolizing the CPU.',
      ],
    },

    // 11 ------------------------------------------------------------------------------------------------
    {
      id: 'eevdf-motivation',
      title: 'The CFS latency problem',
      scene(s) {
        const heading = s.text('EEVDF: Earliest Eligible Virtual Deadline First', { x: 480, y: 56, size: 26, color: C.purple, weight: 700, visible: false });
        const prob = s.text('CFS: same weight means the same wait, whatever the task needs.', { y: 106, size: 26, color: C.yellow, visible: false });
        const scenario = s.text('A (nice 0, interactive) and B (nice 0, batch) are treated identically.', { y: 150, size: 24, color: C.muted, visible: false });

        const idea = s.text('EEVDF idea: each task gets a virtual deadline.', { y: 212, size: 28, color: C.green, weight: 600, visible: false });
        const formula = s.tex(
          '\\text{deadline} = \\text{vruntime} + \\text{slice} \\times \\frac{1024}{\\text{weight}}',
          { y: 292, size: 36, visible: false },
        );
        const rule = s.text('Pick the eligible task with the earliest deadline.', { y: 380, size: 28, color: C.yellow, weight: 600, visible: false });
        const eligible = s.text('Eligible: vruntime ≤ V, the weighted-average vruntime of the queue.', { y: 432, size: 24, color: C.muted, visible: false });
        const result = s.text('A shorter slice gives an earlier deadline: lower latency, not more CPU.', { y: 500, size: 26, color: C.green, width: 820, visible: false });
        return { heading, prob, scenario, idea, formula, rule, eligible, result };
      },
      steps: [
        {
          say: 'CFS has a latency problem. If two tasks have the same nice value, they wait the same — even if one is an interactive editor making tiny requests and the other is a batch job burning CPU. The interactive task deserves to jump in quickly.',
          do: async (s, o) => {
            await o.heading.write({ duration: 700 });
            await o.prob.fadeIn();
            await o.scenario.fadeIn();
          },
        },
        {
          say: 'Linux 6.6 replaced CFS with EEVDF, and that is what the Pi 5 runs. Each task gets a virtual deadline: its vruntime plus its slice, scaled by $\\frac{1024}{\\text{weight}}${1024 over its weight}. The scheduler picks the eligible task whose deadline comes first.',
          do: async (s, o) => {
            await o.idea.fadeIn();
            await o.formula.write({ duration: 700 });
            await o.rule.fadeIn();
          },
        },
        {
          say: 'Eligible means the task has not run ahead of its fair share: its vruntime is at most V, the weighted average of the queue. Since 6.12 a task can ask for a shorter slice with `sched_setattr`{sched set attr}; that buys an earlier deadline, so lower latency, but never more CPU.',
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
        // deadline table
        const cols = [150, 280, 410, 540, 670, 800];
        const tblY = 80;
        const tblHdr = s.group(
          ...['task', 'vruntime', 'slice', 'weight', 'deadline', 'eligible'].map((h, j) =>
            s.text(h, { x: cols[j], y: tblY, size: 24, color: C.muted, weight: 600 })),
        );
        tblHdr.hide();
        const tblRows = EV_TASKS.map((t, i) => {
          const y = tblY + 40 + i * 36;
          const ok = t.vr <= EV_V;
          return s.group(
            s.text(t.name, { x: cols[0], y, size: 24, color: t.color, weight: 600 }),
            s.text(`${t.vr}`, { x: cols[1], y, size: 24, color: t.color }),
            s.text(`${t.slice} ms`, { x: cols[2], y, size: 24, color: t.color }),
            s.text(`${t.weight}`, { x: cols[3], y, size: 24, color: t.color }),
            s.text(fmt(deadlineOf(t)), { x: cols[4], y, size: 24, color: t.color, weight: 600 }),
            s.text(ok ? 'yes' : 'no', { x: cols[5], y, size: 24, color: ok ? C.green : C.muted }),
          );
        });
        tblRows.forEach((r) => r.hide());
        const vNote = s.text(`V = ${fmt(EV_V)}, so C (vruntime 12) is not eligible yet.`, { y: 240, size: 24, color: C.muted, visible: false });

        // timelines, computed by simulate() above
        const X0 = 240;
        const PX = 56; // px per ms
        const row = (segs, y) => segs.map((g) => {
          const r = s.rect(X0 + g.start * PX, y, (g.end - g.start) * PX, 40, { color: g.color, fill: g.fill, radius: 3, visible: false });
          const lbl = s.text(g.name, { x: X0 + (g.start + g.end) / 2 * PX, y: y + 18, size: 24, color: g.color, weight: 700, visible: false });
          return s.group(r, lbl);
        });
        const cfsY = 295;
        const evY = 355;
        const cfsLabel = s.text('CFS', { x: 70, y: cfsY + 20, size: 24, color: C.muted, weight: 600, anchor: [0, 0.5], visible: false });
        const cfsSegs = row(CFS_RUN, cfsY);
        const evLabel = s.text('EEVDF', { x: 70, y: evY + 20, size: 24, color: C.muted, weight: 600, anchor: [0, 0.5], visible: false });
        const evSegs = row(EEVDF_RUN, evY);
        const axisY = 415;
        const axis = s.group(
          s.line(X0, axisY, X0 + HORIZON * PX, axisY, { color: C.muted, width: 1.5 }),
          ...[0, 2, 4, 6, 8, 10].flatMap((t) => [
            s.line(X0 + t * PX, axisY - 5, X0 + t * PX, axisY + 5, { color: C.muted, width: 1.5 }),
            s.text(t === HORIZON ? `${t} ms` : `${t}`, { x: X0 + t * PX, y: axisY + 24, size: 24, color: C.muted }),
          ]),
        );
        axis.hide();

        const note = s.text(`A first runs at ${fmt(firstRun(CFS_RUN, 'A'))} ms under CFS, at ${fmt(firstRun(EEVDF_RUN, 'A'))} ms under EEVDF.`, { y: 510, size: 26, color: C.green, width: 800, visible: false });
        return { tblHdr, tblRows, vNote, cfsLabel, cfsSegs, evLabel, evSegs, axis, note };
      },
      steps: [
        {
          say: 'Three tasks, three slice requests: A is interactive and asks for 2 milliseconds, B is a batch job asking for 8, and C, at half the weight, asks for 4. Their deadlines are 12, 18 and 20. The weighted average V is 10.4, so C, at 12, is not eligible yet.',
          do: async (s, o) => {
            await o.tblHdr.fadeIn();
            await s.all(o.tblRows.map((r, i) => r.fadeIn({ delay: i * 100 })));
            await o.vNote.fadeIn();
          },
        },
        {
          say: 'Under CFS, A and B tie at vruntime 10, and the tree keeps whichever was queued first; say that is B. CFS has no slice requests, so B runs its whole 7.2 millisecond share while A waits. EEVDF picks A at once: it is eligible, and its deadline, 12, is the earliest.',
          do: async (s, o) => {
            await o.axis.fadeIn();
            await s.all(o.cfsLabel.fadeIn(), ...o.cfsSegs.map((seg, i) => seg.fadeIn({ delay: i * 100 })));
            await s.all(o.evLabel.fadeIn(), ...o.evSegs.map((seg, i) => seg.fadeIn({ delay: i * 100 })));
          },
        },
        {
          say: 'So the interactive task waits 7.2 milliseconds under CFS, and not at all under EEVDF. Over time both give each task its weighted share; EEVDF just lets the task that asked for short slices go first.',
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
        const heading = s.text('EEVDF lag: who is owed CPU time?', { x: 480, y: 56, size: 28, color: C.purple, weight: 700, visible: false });
        const def = s.tex(
          '\\text{lag}_i = V - \\text{vruntime}_i',
          { y: 112, size: 34, visible: false },
        );
        const posLag = s.text('Positive lag → owed CPU time (ran less than its fair share).', { x: 480, y: 168, size: 24, color: C.green, visible: false });
        const negLag = s.text('Negative lag → got more than its fair share.', { x: 480, y: 206, size: 24, color: C.red, visible: false });

        // Visual: three tasks on a number line of lag
        const nlY = 300;
        const PX = 50; // px per unit of lag
        const nlLine = s.line(100, nlY, 860, nlY, { color: C.muted, width: 2, visible: false });
        const nlZero = s.text('0', { x: 480, y: nlY + 34, size: 24, color: C.muted, visible: false });
        const nlZeroTick = s.line(480, nlY + 16, 480, nlY + 24, { color: C.muted, width: 2, visible: false });
        const nlLeft = s.text('← ran ahead', { x: 100, y: nlY + 34, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const nlRight = s.text('owed CPU →', { x: 860, y: nlY + 34, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });
        const dots = LAGS.map((d) =>
          s.circle(480 + d.lag * PX, nlY, 14, { color: d.color, fill: d.fill, width: 2, visible: false }),
        );
        const dotLabels = LAGS.map((d) =>
          s.text(`${d.name} (lag ${signed(d.lag)})`, { x: 480 + d.lag * PX, y: nlY - 34, size: 24, color: d.color, visible: false }),
        );
        const placement = s.text('Lag survives a sleep: on wake-up, vruntime = V − lag.', { y: 410, size: 26, color: C.yellow, weight: 600, visible: false });
        const detail = s.text('Positive lag → eligible at once. Negative lag → waits until V catches up.', { y: 462, size: 24, color: C.muted, visible: false });
        const benefit = s.text('No gaming: sleeping does not erase a debt.', { y: 512, size: 24, color: C.green, visible: false });
        return { heading, def, posLag, negLag, nlLine, nlZero, nlZeroTick, nlLeft, nlRight, dots, dotLabels, placement, detail, benefit };
      },
      steps: [
        {
          say: 'EEVDF measures fairness with lag. A task\'s lag is V, the weighted-average vruntime, minus its own vruntime. Positive lag means the task is owed CPU time. Negative lag means it got more than its share.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            await o.def.write({ duration: 700 });
            await s.all(o.posLag.fadeIn(), o.negLag.fadeIn());
          },
        },
        {
          say: 'Here, A has lag plus five: it is owed time. B has lag minus three: it ran ahead. C is exactly at zero.',
          do: async (s, o) => {
            await s.all(o.nlLine.draw(), o.nlZero.fadeIn(), o.nlZeroTick.fadeIn(), o.nlLeft.fadeIn(), o.nlRight.fadeIn());
            await s.all(o.dots.map((d, i) => d.fadeIn({ delay: i * 120 })));
            await s.all(o.dotLabels.map((l, i) => l.fadeIn({ delay: i * 120 })));
          },
        },
        {
          say: 'In Linux 6.12, a task keeps its lag while it sleeps, and when it wakes the kernel places it at V minus that lag. Positive lag makes it eligible at once; negative lag makes it wait until V catches up. So a task cannot sleep off a debt and then hog the CPU.',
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
      prompt: 'Under CFS, three processes have these weights and vruntimes (in ms): A (weight 1024, vruntime 20), B (weight 3121, vruntime 18), C (weight 335, vruntime 22). Which runs next? After it runs for 4 ms, what is its new vruntime?',
      answer: { type: 'proof', noun: 'calculation' },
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
        const heading = s.text('Three ways the running task stops', { x: 480, y: 56, size: 28, color: C.purple, weight: 700, visible: false });
        const reasons = [
          { num: '1', text: 'Its slice is used up: vruntime reaches its deadline (checked on each timer tick).', color: C.blue },
          { num: '2', text: 'A task that should run first wakes up: the kernel sets `need_resched`.', color: C.red },
          { num: '3', text: 'It gives up the CPU: blocks on I/O or a lock, sleeps, or calls `sched_yield()`.', color: C.teal },
        ];
        const items = reasons.map((r, i) => {
          const y = 125 + i * 68;
          const num = s.text(r.num, { x: 110, y, size: 34, color: r.color, weight: 700, visible: false });
          const txt = s.text(r.text, { x: 150, y, size: 24, color: C.ink, anchor: [0, 0.5], width: 720, align: 'left', visible: false });
          return { num, txt };
        });

        const checkTitle = s.text('Where `need_resched` is acted on: safe points only', { x: 480, y: 340, size: 26, color: C.yellow, weight: 600, visible: false });
        const checks = [
          'Return to user space after a syscall, interrupt or exception.',
          'Return from an interrupt to kernel code (preemptible kernel).',
          'Kernel code re-enabling preemption (`preempt_enable()`).',
        ];
        const checkItems = checks.map((c, i) => {
          const y = 388 + i * 40;
          return s.text(`• ${c}`, { x: 110, y, size: 24, color: C.muted, anchor: [0, 0.5], width: 780, align: 'left', visible: false });
        });
        const note = s.text('Never while `preempt_count` > 0, for example while holding a spinlock.', { y: 528, size: 24, color: C.green, visible: false });
        return { heading, items, checkTitle, checkItems, note };
      },
      steps: [
        {
          say: 'Three things stop the running task. One: it uses up its slice, which the timer tick checks. Two: a task wakes up that should run first, and the kernel sets the `need_resched`{need resched} flag. Three: the task gives up the CPU itself, by blocking, sleeping, or calling `sched_yield`{sched yield}.',
          do: async (s, o) => {
            await o.heading.write({ duration: 600 });
            for (const item of o.items) {
              await s.all(item.num.fadeIn(), item.txt.fadeIn());
            }
          },
        },
        {
          say: 'The flag only marks that a switch is due. The kernel acts on it at safe points: on the way back to user space, and, in a preemptible kernel, on return from an interrupt or when preemption is re-enabled. Never while `preempt_count`{preempt count} is above zero, for example while holding a spinlock.',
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
        'The scheduler always picks the process with the smallest vruntime: the one most behind its fair share.',
        'Higher-weight processes accumulate vruntime more slowly, so they stay at the leftmost position longer and get more CPU.',
        'Over time, all processes converge to roughly equal vruntime, which means each received CPU proportional to its weight.',
      ],
    },
  ],
};
