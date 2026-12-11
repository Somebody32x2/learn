/**
 * Supplementary lecture · MLFQ and lottery scheduling (OSTEP 8–9).
 * Not part of the CSE 4202 schedule.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const R = { anchor: [0.5, 0.5] };
const L = { anchor: [0, 0.5] };

// ---- helpers ----

/** A horizontal queue row (neutral: the jobs inside carry the colors). Returns { rect, label }. */
function queueRow(s, { x, y, w, label, visible = false }) {
  const rect = s.rect(x, y, w, 44, { color: C.muted, fill: FILL.ink, radius: 6, visible });
  const lbl = s.text(label, { x: x - 14, y: y + 22, size: 24, color: C.muted, anchor: [1, 0.5], visible });
  return { rect, label: lbl };
}

/** A job chip on a lane: a rounded box with the job's letter. Returns { rect, label }. */
function chip(s, { x, cy, name, color, fill }) {
  const rect = s.rect(x, cy - 27, 80, 54, { color, fill, radius: 4, visible: false });
  const label = s.text(name, { x: x + 40, y: cy, size: 24, color, font: 'mono', ...R, visible: false });
  return { rect, label };
}

// ---- lottery example: ten pre-rolled draws ----
const TICKETS = { A: [0, 74], B: [75, 99] };
const DRAWS = [32, 88, 7, 91, 55, 63, 77, 12, 49, 80];
const WINNERS = DRAWS.map((d) => (d <= TICKETS.A[1] ? 'A' : 'B'));
const WINS_A = WINNERS.filter((w) => w === 'A').length;
const WINS_B = DRAWS.length - WINS_A;
const SHARE_A = (TICKETS.A[1] - TICKETS.A[0] + 1) / 100; // ideal share for A

// ---- stride example ----
const LARGE = 10000;
const TICKETS_A = 100, TICKETS_B = 50;
const STRIDE_A = LARGE / TICKETS_A; // 100
const STRIDE_B = LARGE / TICKETS_B; // 200

/** Stride scheduling with ties going to A: one entry per decision, passes after it runs. */
function strideTrace(n) {
  const out = [];
  let a = 0, b = 0;
  for (let i = 0; i < n; i++) {
    const before = { a, b };
    const who = a <= b ? 'A' : 'B';
    if (who === 'A') a += STRIDE_A; else b += STRIDE_B;
    out.push({ before, who, a, b });
  }
  return out;
}
const STRIDE = strideTrace(4);
const strideReason = ({ before: { a, b } }) =>
  a === b ? `tie (both ${a}) → A` : a < b ? `A lower (${a} < ${b}) → A` : `B lower (${b} < ${a}) → B`;
const strideLine = (d, i) => `- Decision ${i + 1}: ${strideReason(d)} runs. A.pass = ${d.a}, B.pass = ${d.b}.`;

// ---- MLFQ workout: 1 ms tick simulation ----
const WORK = { levels: 3, quantum: 10, allot: 10, at: 20 };
const WORK_JOBS = [
  { name: 'A', arrive: 0, burst: Infinity, io: 0 }, // CPU-bound, first in line
  { name: 'B', arrive: 0, burst: 3, io: 7 },        // interactive
  { name: 'C', arrive: 15, burst: Infinity, io: 0 }, // CPU-bound
];

/** Queue of each job at time T (before any boost): higher level preempts, same level waits for the quantum. */
function mlfqLevelsAt(T) {
  const jobs = WORK_JOBS.map((j) => ({ ...j, level: WORK.levels - 1, used: 0, left: j.burst, wake: j.arrive, ready: false, seq: 0 }));
  let seq = 0, run = null, slice = 0;
  const best = () => jobs.filter((j) => j.ready && j !== run).sort((p, q) => q.level - p.level || p.seq - q.seq)[0];
  for (let t = 0; t < T; t++) {
    for (const j of jobs) if (!j.ready && j.wake === t) { j.ready = true; j.seq = seq++; j.left = j.burst; }
    if (run) { const b = best(); if (b && b.level > run.level) { run.seq = seq++; run = null; } }
    if (!run) { run = best() ?? null; slice = 0; }
    if (!run) continue;
    run.used++; run.left--; slice++;
    let done = slice >= WORK.quantum;
    if (run.used >= WORK.allot) { run.level = Math.max(0, run.level - 1); run.used = 0; done = true; }
    if (run.left === 0) { run.ready = false; run.wake = t + 1 + run.io; done = true; }
    if (done) { if (run.ready) run.seq = seq++; run = null; }
  }
  return Object.fromEntries(jobs.map((j) => [j.name, `Q${j.level}`]));
}
const WORK_AT = mlfqLevelsAt(WORK.at);
const WORK_ACCEPT = [', ', ' ', '; ', ','].flatMap((sep) =>
  [': ', ':', ' = ', '=', ' '].map((j) => ['A', 'B', 'C'].map((n) => `${n}${j}${WORK_AT[n]}`).join(sep)));

export default {
  id: 'mlfq',
  title: 'MLFQ and lottery scheduling',
  goals: [
    'Know the five MLFQ rules and how priority changes over time',
    'Understand priority boost and gaming prevention',
    'Explain lottery scheduling and ticket-based proportional share',
    'Trace stride scheduling decisions step by step',
  ],
  beats: [

    // ---- 1 ----
    {
      id: 'mlfq-idea',
      title: 'The MLFQ idea',
      scene(s) {
        const title = s.tex('\\text{Multi-Level Feedback Queue}', { x: 480, y: 62, size: 40, ...R, visible: false });

        // 3 queues, highest priority on top
        const q2 = queueRow(s, { x: 230, y: 110, w: 400, label: 'Q2 (high)' });
        const q1 = queueRow(s, { x: 230, y: 190, w: 400, label: 'Q1 (mid)' });
        const q0 = queueRow(s, { x: 230, y: 270, w: 400, label: 'Q0 (low)' });

        const newJob = s.text('★ new job', { x: 340, y: 132, size: 24, color: C.yellow, ...R, visible: false });
        const dropArrow = s.arrow(430, 158, 430, 186, { color: C.yellow, width: 2.5, visible: false });
        const dropLabel = s.text('full quantum used → drops one level', { x: 652, y: 172, size: 24, width: 250, align: 'left', color: C.yellow, ...L, visible: false });

        const interactive = s.text('Interactive: short bursts → stays high', { x: 480, y: 380, size: 26, color: C.blue, ...R, visible: false });
        const cpuBound = s.text('CPU-bound: burns its quantum → sinks', { x: 480, y: 425, size: 26, color: C.red, ...R, visible: false });

        const note = s.text('Supplementary: not part of the CSE 4202 schedule.', { x: 480, y: 520, size: 24, color: C.muted, ...R, visible: false });

        return { title, q2, q1, q0, newJob, dropArrow, dropLabel, interactive, cpuBound, note };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule. Today: multi-level feedback queues and lottery scheduling. Instead of one ready queue, an MLFQ scheduler keeps several queues, one per priority level.',
          do: async (s, o) => {
            await o.title.write();
            await o.note.fadeIn();
            await s.all(o.q2.rect.fadeIn(), o.q2.label.fadeIn());
            await s.all(o.q1.rect.fadeIn(), o.q1.label.fadeIn());
            await s.all(o.q0.rect.fadeIn(), o.q0.label.fadeIn());
          },
        },
        {
          say: 'Every new job enters the top queue. If it uses its entire time quantum without blocking for I/O, it drops down a level. The scheduler learns how a job behaves by watching it.',
          do: async (s, o) => {
            await o.newJob.fadeIn();
            await s.all(o.dropArrow.draw(), o.dropLabel.fadeIn());
            await o.newJob.moveTo(340, 212);
            o.newJob.setText('★ job');
          },
        },
        {
          say: 'Interactive jobs run short bursts and then wait for I/O, so they give up the CPU before the quantum expires and stay at the top. CPU-bound jobs burn through their quanta and sink. So MLFQ approximates shortest-job-first without knowing any runtimes in advance.',
          do: async (s, o) => {
            await o.interactive.fadeIn();
            await o.cpuBound.fadeIn();
          },
        },
      ],
    },

    // ---- 2 ----
    {
      id: 'mlfq-rules',
      title: 'The five MLFQ rules',
      scene(s) {
        const title = s.tex('\\text{Five MLFQ rules}', { x: 480, y: 62, size: 40, ...R, visible: false });

        const rules = [
          { num: '1', text: 'If Priority(A) > Priority(B), A runs.', color: C.blue },
          { num: '2', text: 'If Priority(A) = Priority(B), they run round-robin.', color: C.blue },
          { num: '3', text: 'A new job starts in the top queue.', color: C.green },
          { num: '4', text: 'Allotment at a level used up → drop one level.', color: C.orange },
          { num: '5', text: 'After every period S, move all jobs to the top.', color: C.purple },
        ].map((r, i) => {
          const ey = 128 + i * 66;
          const num = s.text(`Rule ${r.num}`, { x: 80, y: ey, size: 26, color: r.color, font: 'mono', ...L, visible: false });
          const desc = s.text(r.text, { x: 210, y: ey, size: 24, color: C.ink, ...L, visible: false });
          return { num, desc };
        });

        const note = s.text('Rule 4 stops gaming; rule 5 stops starvation.', { x: 480, y: 480, size: 26, color: C.yellow, ...R, visible: false });

        return { title, rules, note };
      },
      steps: [
        {
          say: 'Here are the five rules that define MLFQ. Rule one: if job A has higher priority than job B, A runs. Rule two: if they are at the same level, they take turns round-robin.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.rules[0].num.fadeIn(), o.rules[0].desc.fadeIn());
            await s.all(o.rules[1].num.fadeIn(), o.rules[1].desc.fadeIn());
          },
        },
        {
          say: 'Rule three: a new job starts in the top queue, which gives it a chance to prove it is interactive. Rule four: each level has an allotment, a budget of CPU time that can span several quanta. Once a job has used up that budget, it drops a level, no matter how many times it gave up the CPU early.',
          do: async (s, o) => {
            await s.all(o.rules[2].num.fadeIn(), o.rules[2].desc.fadeIn());
            await s.all(o.rules[3].num.fadeIn(), o.rules[3].desc.fadeIn());
          },
        },
        {
          say: 'Rule five: after every period S, the scheduler moves every job back to the top queue. This is the priority boost. Rule four stops jobs from gaming the scheduler, and rule five stops long-running jobs from starving.',
          do: async (s, o) => {
            await s.all(o.rules[4].num.fadeIn(), o.rules[4].desc.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ---- 3 ----
    {
      id: 'mlfq-example',
      title: 'MLFQ in action',
      scene(s) {
        const title = s.tex('\\text{MLFQ example: interactive vs. CPU-bound}', { x: 480, y: 58, size: 32, ...R, visible: false });

        // 3-queue diagram (rows centered at y = 125, 215, 305)
        const rows = [['Q2', 100], ['Q1', 190], ['Q0', 280]].map(([name, y]) => ({
          rect: s.rect(60, y, 250, 50, { color: C.muted, fill: FILL.ink, radius: 6, visible: false }),
          label: s.text(name, { x: 76, y: y + 25, size: 24, color: C.muted, ...L, visible: false }),
        }));

        const jobA = s.text('A', { x: 160, y: 125, size: 28, color: C.blue, font: 'mono', ...R, visible: false });
        const jobB = s.text('B', { x: 240, y: 125, size: 28, color: C.red, font: 'mono', ...R, visible: false });
        const bDrop1 = s.arrow(240, 154, 240, 186, { color: C.yellow, width: 2.5, visible: false });
        const bDrop2 = s.arrow(240, 244, 240, 276, { color: C.yellow, width: 2.5, visible: false });

        const jobANote = s.text('A: short burst, then I/O → stays in Q2', { x: 350, y: 125, size: 24, color: C.blue, ...L, visible: false });
        const jobBNote = s.text('B: burns full quanta → sinks to Q0', { x: 350, y: 305, size: 24, color: C.red, ...L, visible: false });

        // Timeline: A runs short bursts at Q2; B burns a quantum at each level
        const blocks = [
          { x: 150, w: 110, text: 'A · Q2', color: C.blue, fill: FILL.blue },
          { x: 270, w: 200, text: 'B · Q2→Q1', color: C.red, fill: FILL.red },
          { x: 480, w: 110, text: 'A · Q2', color: C.blue, fill: FILL.blue },
          { x: 600, w: 200, text: 'B · Q1→Q0', color: C.red, fill: FILL.red },
        ].map((b) => ({
          rect: s.rect(b.x, 380, b.w, 50, { color: b.color, fill: b.fill, radius: 4, visible: false }),
          label: s.text(b.text, { x: b.x + b.w / 2, y: 405, size: 24, color: b.color, ...R, visible: false }),
        }));
        const axis = s.rect(140, 444, 670, 2, { color: C.muted, fill: C.muted, visible: false });
        const tLabel = s.text('time →', { x: 822, y: 445, size: 24, color: C.muted, ...L, visible: false });

        const summary = s.text('B sinks to Q0; A keeps getting quick service at Q2.', { x: 480, y: 505, size: 26, color: C.yellow, ...R, visible: false });

        return { title, rows, jobA, jobB, bDrop1, bDrop2, jobANote, jobBNote, blocks, axis, tLabel, summary };
      },
      steps: [
        {
          say: 'Let\'s trace two jobs. Job A is interactive: short CPU bursts, then I/O. Job B is CPU-bound: it burns entire quanta. Both start in Q2.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(...o.rows.flatMap((r) => [r.rect.fadeIn(), r.label.fadeIn()]));
            await s.all(o.jobA.fadeIn(), o.jobB.fadeIn());
          },
        },
        {
          say: 'A runs briefly, then blocks for I/O before its quantum runs out. So A stays in Q2.',
          do: async (s, o) => {
            await o.jobA.indicate();
            await o.jobANote.fadeIn();
          },
        },
        {
          say: 'B uses its full quantum, so the scheduler drops it to Q1. At Q1 it uses the full quantum again and drops to Q0.',
          do: async (s, o) => {
            await o.bDrop1.draw();
            await o.jobB.moveTo(240, 215);
            await o.bDrop2.draw();
            await o.jobB.moveTo(240, 305);
            await o.jobBNote.fadeIn();
          },
        },
        {
          say: 'Here is the timeline. A runs a short burst; B burns a quantum and drops; A is back from I/O and runs right away, ahead of B. MLFQ has sorted them without any hints.',
          do: async (s, o) => {
            await s.all(o.axis.fadeIn(), o.tLabel.fadeIn());
            for (const b of o.blocks) await s.all(b.rect.fadeIn(), b.label.fadeIn());
            await o.summary.fadeIn();
          },
        },
      ],
    },

    // ---- 4 ----
    {
      id: 'try-mlfq',
      kind: 'try',
      title: 'What happens to CPU-bound jobs?',
      say: 'Your turn.',
      prompt: 'In an MLFQ with three queues (Q2 high, Q1, Q0 low), the allotment at each level is one quantum. A CPU-bound job starts at Q2 and always uses its full time quantum. After running at each level once, which queue is it in?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Q2 — it stays at the top', why: 'A job stays at a level only while its total CPU time there is under the allotment. This job uses its whole allotment (one quantum) on its first run.' },
        { id: 'b', label: 'Q1 — it drops one level', why: 'It drops one level after Q2, but it also uses its full quantum at Q1, so it drops again.' },
        { id: 'c', label: 'Q0 — it sinks to the bottom', why: 'Correct! Each time it uses up its allotment it drops one level: Q2 → Q1 → Q0. Q0 is the bottom, so it stays there.' },
        { id: 'd', label: 'It is killed', why: 'MLFQ never kills a job. It only lowers its priority.' },
      ],
      hint: 'A job drops one level each time it uses up its allotment, and there is no level below Q0.',
      solution: [
        'The job starts at Q2 (rule 3).',
        'It uses its full quantum at Q2 → drops to Q1 (rule 4).',
        'It uses its full quantum at Q1 → drops to Q0.',
        'Q0 is the lowest level, so it stays there until the next priority boost (rule 5).',
      ],
    },

    // ---- 5 ----
    {
      id: 'gaming',
      title: 'Starvation and gaming',
      scene(s) {
        const title = s.tex('\\text{Gaming the scheduler}', { x: 480, y: 58, size: 40, ...R, visible: false });

        // A gaming job: runs 99% of the quantum, then a tiny I/O
        const segs = [
          { x: 100, w: 190, text: 'CPU 99%', color: C.red, fill: FILL.red },
          { x: 294, w: 66, text: 'I/O', color: C.green, fill: FILL.green },
          { x: 364, w: 190, text: 'CPU 99%', color: C.red, fill: FILL.red },
          { x: 558, w: 66, text: 'I/O', color: C.green, fill: FILL.green },
          { x: 628, w: 190, text: 'CPU 99%', color: C.red, fill: FILL.red },
        ].map((g) => ({
          rect: s.rect(g.x, 105, g.w, 50, { color: g.color, fill: g.fill, radius: 4, visible: false }),
          label: s.text(g.text, { x: g.x + g.w / 2, y: 130, size: 24, color: g.color, ...R, visible: false }),
        }));
        const axis = s.rect(100, 168, 718, 2, { color: C.muted, fill: C.muted, visible: false });
        const tl = s.text('time →', { x: 828, y: 169, size: 24, color: C.muted, ...L, visible: false });

        const trick = s.text('Trick: I/O just before the quantum expires → stays at Q2!', { x: 480, y: 218, size: 24, color: C.yellow, ...R, visible: false });

        // Fix
        const fixTitle = s.tex('\\text{Fix: rule 4 counts total time at a level}', { x: 480, y: 290, size: 30, color: C.green, ...R, visible: false });
        const fix1 = s.text('Track the total CPU time a job has used at each level.', { x: 480, y: 340, size: 24, color: C.ink, ...R, visible: false });
        const fix2 = s.text('Once the allotment is used up — even across many bursts — drop.', { x: 480, y: 378, size: 24, color: C.ink, ...R, visible: false });

        // Starvation
        const starve = s.text('Without boosts, jobs stuck at Q0 may never run again.', { x: 480, y: 455, size: 24, color: C.red, ...R, visible: false });
        const boostFix = s.text('Rule 5 (priority boost) fixes starvation.', { x: 480, y: 497, size: 24, color: C.purple, ...R, visible: false });

        return { title, segs, axis, tl, trick, fixTitle, fix1, fix2, starve, boostFix };
      },
      steps: [
        {
          say: 'MLFQ has two problems. First, gaming. Suppose a job drops only when it uses a whole quantum in one go. Then a clever program can issue a tiny I/O request just before its quantum expires and stay in the top queue forever, hogging the CPU while pretending to be interactive.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.axis.fadeIn(), o.tl.fadeIn());
            for (const g of o.segs) await s.all(g.rect.fadeIn(), g.label.fadeIn());
            await o.trick.fadeIn();
          },
        },
        {
          say: 'The fix is rule four as you saw it: don\'t reset a job\'s clock each time it yields. Count the total CPU time it has used at its level. Once the allotment is used up, even across many small bursts, the job drops. Gaming no longer pays.',
          do: async (s, o) => {
            await o.fixTitle.write();
            await o.fix1.fadeIn();
            await o.fix2.fadeIn();
          },
        },
        {
          say: 'The second problem is starvation. If interactive jobs keep arriving, the CPU-bound jobs at Q0 may never run. Rule five, the periodic priority boost, solves this by moving everyone back to the top.',
          do: async (s, o) => {
            await o.starve.fadeIn();
            await o.boostFix.fadeIn();
          },
        },
      ],
    },

    // ---- 6 ----
    {
      id: 'priority-boost',
      title: 'Priority boost',
      scene(s) {
        const title = s.tex('\\text{Priority boost in action}', { x: 480, y: 58, size: 36, ...R, visible: false });

        // Three lanes, one per queue (job chips centered on the lane, a baseline under each)
        const laneY = [150, 240, 330];
        const lanes = ['Q2', 'Q1', 'Q0'].map((q, i) => ({
          label: s.text(q, { x: 60, y: laneY[i], size: 24, color: C.muted, ...L, visible: false }),
          line: s.rect(110, laneY[i] + 34, 790, 2, { color: C.muted, fill: C.muted, visible: false }),
        }));

        // Before the boost: A at Q2, C at Q1, B at Q0
        const beforeA = chip(s, { x: 140, cy: laneY[0], name: 'A', color: C.blue, fill: FILL.blue });
        const beforeC = chip(s, { x: 140, cy: laneY[1], name: 'C', color: C.teal, fill: FILL.teal });
        const beforeB = chip(s, { x: 140, cy: laneY[2], name: 'B', color: C.red, fill: FILL.red });

        // Boost event
        const boostLine = s.rect(400, 112, 3, 256, { color: C.purple, fill: C.purple, visible: false });
        const boostLabel = s.text('BOOST', { x: 401, y: 392, size: 24, color: C.purple, ...R, visible: false });

        // After the boost: all three at Q2
        const afterA = chip(s, { x: 440, cy: laneY[0], name: 'A', color: C.blue, fill: FILL.blue });
        const afterB = chip(s, { x: 530, cy: laneY[0], name: 'B', color: C.red, fill: FILL.red });
        const afterC = chip(s, { x: 620, cy: laneY[0], name: 'C', color: C.teal, fill: FILL.teal });

        const summary = s.text('All jobs restart at Q2 — round-robin until they differentiate again.', { x: 480, y: 450, size: 24, color: C.yellow, ...R, visible: false });

        const period = s.tex('S = \\text{boost period (tunable, e.g. } 1\\,\\text{s)}', { x: 480, y: 505, size: 28, color: C.ink, ...R, visible: false });

        return { title, lanes, beforeA, beforeB, beforeC, boostLine, boostLabel, afterA, afterB, afterC, summary, period };
      },
      steps: [
        {
          say: 'Here is a timeline with one lane per queue. Before the boost, job A is at Q2, C is at Q1, and B has sunk all the way to Q0. B barely gets any CPU.',
          do: async (s, o) => {
            await o.title.write();
            for (const lane of o.lanes) await s.all(lane.label.fadeIn(), lane.line.fadeIn());
            for (const c of [o.beforeA, o.beforeC, o.beforeB]) await s.all(c.rect.fadeIn(), c.label.fadeIn());
          },
        },
        {
          say: 'At the boost, every job moves to Q2. Now A, B and C all run round-robin at the highest priority, so B finally gets its turns. Over the next few quanta they separate again: interactive jobs stay high, CPU-bound jobs drift down.',
          do: async (s, o) => {
            await s.all(o.boostLine.fadeIn(), o.boostLabel.fadeIn());
            for (const c of [o.afterA, o.afterB, o.afterC]) await s.all(c.rect.fadeIn(), c.label.fadeIn());
            await o.summary.fadeIn();
          },
        },
        {
          say: 'The boost period S is a tunable knob. Set it too long and CPU-bound jobs starve between boosts. Set it too short and they keep crowding the top queue, taking CPU time away from interactive jobs.',
          do: async (s, o) => {
            await o.period.fadeIn();
          },
        },
      ],
    },

    // ---- 7 ----
    {
      id: 'blanks-mlfq',
      kind: 'blanks',
      title: 'Fill in the MLFQ rules',
      say: 'Your turn.',
      lines: [
        [{ tex: '\\text{Rule 1: the job with higher } \\blank{r1} \\text{ runs first}', blanks: { r1: { answer: { type: 'text', value: 'priority', accept: ['priority', 'a higher priority'] }, width: 4, hint: 'What does each queue level stand for?' } } }],
        [{ tex: '\\text{Rule 2: same priority} \\to \\blank{r2}', blanks: { r2: { answer: { type: 'text', value: 'round-robin', accept: ['round-robin', 'round robin', 'rr', 'RR'] }, width: 5, hint: 'Jobs on the same level take turns, one quantum each.' } } }],
        [{ tex: '\\text{Rule 3: new jobs start in the } \\blank{r3} \\text{ queue}', blanks: { r3: { answer: { type: 'text', value: 'top', accept: ['top', 'highest', 'highest-priority', 'highest priority', 'top-priority'] }, width: 4, hint: 'MLFQ assumes a new job might be short.' } } }],
        [{ tex: '\\text{Rule 4: } \\blank{r4} \\text{ used up} \\to \\text{drop a level}', blanks: { r4: { answer: { type: 'text', value: 'allotment', accept: ['allotment', 'its allotment', 'time allotment', 'the allotment'] }, width: 4, hint: 'The total CPU time a job may use at one level.' } } }],
        [{ tex: '\\text{Rule 5: every period } S \\text{, } \\blank{r5} \\text{ all jobs to the top}', blanks: { r5: { answer: { type: 'text', value: 'boost', accept: ['boost', 'move', 'raise', 'promote', 'reset'] }, width: 4, hint: 'This is what stops starvation.' } } }],
      ],
    },

    // ---- 8 ----
    {
      id: 'lottery-idea',
      title: 'Lottery scheduling',
      scene(s) {
        const title = s.tex('\\text{Lottery scheduling}', { x: 480, y: 62, size: 40, ...R, visible: false });

        const idea = s.text('Each job gets some number of lottery tickets.', { x: 480, y: 120, size: 26, color: C.ink, ...R, visible: false });
        const idea2 = s.text('The scheduler draws a random ticket → that job runs.', { x: 480, y: 160, size: 26, color: C.ink, ...R, visible: false });
        const idea3 = s.text('More tickets = more CPU share. Simple proportional share.', { x: 480, y: 200, size: 26, color: C.yellow, ...R, visible: false });

        // Ticket pool: 100 tickets across 704 px (7.04 px per ticket)
        const PX = 704 / 100, X0 = 128;
        const pool = s.rect(120, 275, 720, 80, { color: C.muted, fill: FILL.ink, radius: 8, visible: false });
        const poolLabel = s.text('Ticket pool: 100 tickets', { x: 480, y: 250, size: 24, color: C.muted, ...R, visible: false });

        const ticketsA = s.rect(X0, 283, 75 * PX - 4, 64, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const ticketsAl = s.text('A: tickets 0–74', { x: X0 + (75 * PX - 4) / 2, y: 315, size: 24, color: C.blue, ...R, visible: false });
        const ticketsB = s.rect(X0 + 75 * PX, 283, 25 * PX, 64, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const ticketsBl = s.text('B: 75–99', { x: X0 + 87.5 * PX, y: 315, size: 24, color: C.red, ...R, visible: false });

        const pick = 42;
        const pickX = X0 + (pick + 0.5) * PX;
        const pickArrow = s.arrow(pickX, 392, pickX, 352, { color: C.green, width: 2.5, visible: false });
        const draw = s.text(`Draw ticket #${pick} → A runs!`, { x: 480, y: 418, size: 28, color: C.green, ...R, visible: false });
        const fair = s.text('Over many draws, A gets ~75% of the CPU, B ~25%.', { x: 480, y: 470, size: 24, color: C.yellow, ...R, visible: false });

        return { title, idea, idea2, idea3, pool, poolLabel, ticketsA, ticketsAl, ticketsB, ticketsBl, pickArrow, draw, fair };
      },
      steps: [
        {
          say: 'Now a completely different approach: lottery scheduling. Give each job some number of lottery tickets. When the scheduler needs to pick a job, it draws a random ticket, and the job holding that ticket runs.',
          do: async (s, o) => {
            await o.title.write();
            await o.idea.fadeIn();
            await o.idea2.fadeIn();
            await o.idea3.fadeIn();
          },
        },
        {
          say: 'Here is a pool of 100 tickets. A holds 75 of them, B holds 25. So each draw picks A with a seventy-five percent chance and B with twenty-five.',
          do: async (s, o) => {
            await s.all(o.pool.fadeIn(), o.poolLabel.fadeIn());
            await s.all(o.ticketsA.fadeIn(), o.ticketsAl.fadeIn());
            await s.all(o.ticketsB.fadeIn(), o.ticketsBl.fadeIn());
          },
        },
        {
          say: 'Draw ticket 42. It belongs to A, so A runs. Over many scheduling decisions, A gets about seventy-five percent of the CPU and B about twenty-five. No priority levels, no queues: just tickets and randomness.',
          do: async (s, o) => {
            await s.all(o.pickArrow.draw(), o.draw.fadeIn());
            await o.fair.fadeIn();
          },
        },
      ],
    },

    // ---- 9 ----
    {
      id: 'lottery-example',
      title: 'Lottery: worked example',
      scene(s) {
        const title = s.tex(`\\text{Lottery: ${DRAWS.length} scheduling decisions}`, { x: 480, y: 58, size: 32, ...R, visible: false });

        const setup = s.text(`A: tickets ${TICKETS.A[0]}–${TICKETS.A[1]}  ·  B: tickets ${TICKETS.B[0]}–${TICKETS.B[1]}`.replace(/ {2}/g, '\u00a0\u00a0'), { x: 480, y: 108, size: 24, color: C.muted, ...R, visible: false });

        // One chip per draw: draw number above, ticket and winner inside
        const chips = DRAWS.map((d, i) => {
          const x = 85 + i * 80, w = WINNERS[i];
          const color = w === 'A' ? C.blue : C.red, fill = w === 'A' ? FILL.blue : FILL.red;
          return [
            s.text(String(i + 1), { x: x + 35, y: 158, size: 24, color: C.muted, ...R, visible: false }),
            s.rect(x, 180, 70, 84, { color, fill, radius: 6, visible: false }),
            s.text(String(d), { x: x + 35, y: 206, size: 28, color, font: 'mono', ...R, visible: false }),
            s.text(w, { x: x + 35, y: 240, size: 24, color, ...R, visible: false }),
          ];
        });

        const pctA = Math.round((100 * WINS_A) / DRAWS.length), pctB = 100 - pctA;
        const tally = s.text(`A ran ${WINS_A}/${DRAWS.length} (${pctA}%)  ·  B ran ${WINS_B}/${DRAWS.length} (${pctB}%)`.replace(/ {2}/g, '\u00a0\u00a0'), { x: 480, y: 318, size: 28, color: C.yellow, ...R, visible: false });

        // Share bar: actual split vs. the ideal 75% mark
        const BX = 180, BW = 600, splitX = BX + (BW * WINS_A) / DRAWS.length, idealX = BX + BW * SHARE_A;
        const barA = s.rect(BX, 365, splitX - BX, 50, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const barAl = s.text(`A ${pctA}%`, { x: (BX + splitX) / 2, y: 390, size: 24, color: C.blue, ...R, visible: false });
        const barB = s.rect(splitX, 365, BX + BW - splitX, 50, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const barBl = s.text(`B ${pctB}%`, { x: (idealX + BX + BW) / 2, y: 390, size: 24, color: C.red, ...R, visible: false });
        const ideal = s.line(idealX, 352, idealX, 428, { color: C.yellow, width: 3, dash: true, visible: false });
        const idealL = s.text(`ideal ${Math.round(SHARE_A * 100)}%`, { x: idealX, y: 448, size: 24, color: C.yellow, ...R, visible: false });

        const note = s.text(`Off from ${Math.round(SHARE_A * 100)}/${Math.round((1 - SHARE_A) * 100)} — with more draws it converges.`, { x: 480, y: 510, size: 24, color: C.muted, ...R, visible: false });

        return { title, setup, chips, tally, barA, barAl, barB, barBl, ideal, idealL, note };
      },
      steps: [
        {
          say: 'Let\'s run ten lottery draws. A holds tickets zero through 74, B holds 75 through 99. I have pre-rolled ten random numbers.',
          do: async (s, o) => {
            await o.title.write();
            await o.setup.fadeIn();
          },
        },
        {
          say: 'Draw one: ticket 32, that is A. Draw two: ticket 88, that is B. And so on through all ten. Blue boxes went to A, red ones to B.',
          do: async (s, o) => {
            await s.stagger(o.chips.map((parts) => () => s.all(...parts.map((p) => p.fadeIn()))), 200);
          },
        },
        {
          say: 'A ran six times out of ten, sixty percent. B ran four times, forty percent. That is off from the ideal seventy-five, twenty-five split, but with more draws the law of large numbers pulls it in.',
          do: async (s, o) => {
            await o.tally.fadeIn();
            await s.all(o.barA.fadeIn(), o.barAl.fadeIn(), o.barB.fadeIn(), o.barBl.fadeIn());
            await s.all(o.ideal.fadeIn(), o.idealL.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ---- 10 ----
    {
      id: 'stride',
      title: 'Stride scheduling',
      scene(s) {
        const title = s.tex('\\text{Stride scheduling}', { x: 480, y: 58, size: 36, ...R, visible: false });

        const idea = s.text('Deterministic proportional share — no randomness.', { x: 480, y: 108, size: 26, color: C.yellow, ...R, visible: false });

        const formula = s.tex('\\text{stride} = \\frac{\\text{large number}}{\\text{tickets}}', { x: 480, y: 172, size: 26, ...R, visible: false });

        const mechTitle = s.text('Mechanism:', { x: 80, y: 228, size: 24, color: C.muted, ...L, visible: false });
        const mech = [
          '1. Each job has a pass counter, starting at 0.',
          '2. Pick the job with the lowest pass.',
          '3. Run it for one quantum.',
          '4. Add its stride to its pass.',
        ].map((t, i) => s.text(t, { x: 100, y: 263 + i * 34, size: 24, color: C.ink, ...L, visible: false }));

        // Example setup
        const exTitle = s.tex(`\\text{Example: large number} = ${LARGE}`, { x: 480, y: 420, size: 26, color: C.muted, ...R, visible: false });
        const exA = s.text(`A: ${TICKETS_A} tickets → stride = ${STRIDE_A}`, { x: 300, y: 458, size: 24, color: C.blue, ...L, visible: false });
        const exB = s.text(`B: ${TICKETS_B} tickets → stride = ${STRIDE_B}`, { x: 300, y: 494, size: 24, color: C.red, ...L, visible: false });
        const exNote = s.text(`A runs twice as often as B — exactly ${STRIDE_B / STRIDE_A}:1.`, { x: 480, y: 540, size: 24, color: C.green, ...R, visible: false });

        return { title, idea, formula, mechTitle, mech, exTitle, exA, exB, exNote };
      },
      steps: [
        {
          say: 'Lottery scheduling is simple but noisy. Stride scheduling is the deterministic version. Each job\'s stride is a large number divided by its ticket count, so fewer tickets means a larger stride.',
          do: async (s, o) => {
            await o.title.write();
            await o.idea.fadeIn();
            await o.formula.fadeIn();
          },
        },
        {
          say: 'The mechanism: each job has a pass counter starting at zero. The scheduler always picks the job with the lowest pass, runs it for a quantum, and adds its stride to its pass. Ties can be broken any way you like.',
          do: async (s, o) => {
            await o.mechTitle.fadeIn();
            for (const m of o.mech) await m.fadeIn();
          },
        },
        {
          say: 'Example: with a large number of ten thousand, A has 100 tickets, so stride 100, and B has 50 tickets, so stride 200. A\'s pass grows slowly and B\'s grows fast, so A runs twice as often. Every time their passes meet, the ratio is exactly two to one, with no randomness.',
          do: async (s, o) => {
            await o.exTitle.fadeIn();
            await o.exA.fadeIn();
            await o.exB.fadeIn();
            await o.exNote.fadeIn();
          },
        },
      ],
    },

    // ---- 11 ----
    {
      id: 'try-stride',
      kind: 'try',
      title: 'Stride scheduling: decision 4',
      say: 'Your turn.',
      prompt: `A has stride ${STRIDE_A}, B has stride ${STRIDE_B}. Both start with pass = 0. Each step runs the job with the lower pass (ties go to A) and adds its stride.\n\n` +
        STRIDE.slice(0, 1).map(strideLine).join('\n') + '\n\n' +
        'What is A\'s pass after decision 4?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: String(STRIDE[2].a), why: `That was A's pass after decision 3. Decision 4 runs A and adds its stride of ${STRIDE_A}.` },
        { id: 'b', label: String(STRIDE[3].a), why: `Correct! A runs in decision 4, so A.pass = ${STRIDE[2].a} + ${STRIDE_A} = ${STRIDE[3].a}. B.pass stays at ${STRIDE[3].b}.` },
        { id: 'c', label: String(STRIDE[3].a + STRIDE_A), why: `That adds ${STRIDE_A + STRIDE_A}, as if A's stride were ${STRIDE_B}. A's stride is ${STRIDE_A}.` },
        { id: 'd', label: String(STRIDE_A), why: `The pass never resets; it accumulates: ${STRIDE[2].a} + ${STRIDE_A} = ${STRIDE[3].a}.` },
      ],
      hint: 'Each step, run the job with the lower pass (ties → A) and add its stride.',
      solution: [
        STRIDE.slice(0, 4).map(strideLine).join('\n'),
        `A.pass = ${STRIDE[2].a} + ${STRIDE_A} = ${STRIDE[3].a}; B.pass stays ${STRIDE[3].b}.`,
        `After decision 3 both passes were equal and A had run exactly twice as often as B (2:1), matching its ${TICKETS_A} vs ${TICKETS_B} tickets. Decision 4 starts the next round; after decision 6 the passes meet again and the ratio is exactly 2:1 again.`,
      ],
    },

    // ---- 12 ----
    {
      id: 'workout-mlfq',
      kind: 'workout',
      title: 'Work it out: MLFQ trace',
      say: 'Trace the queues step by step.',
      prompt: `An MLFQ has 3 queues (Q2 high, Q1, Q0 low). The quantum is ${WORK.quantum} ms and the allotment is ${WORK.allot} ms per level (rule 4 counts total time at a level).\n\n` +
        '- t=0: Job A arrives (CPU-bound, never does I/O); it is first in line.\n' +
        '- t=0: Job B arrives (interactive: runs 3 ms, then does I/O for 7 ms, repeats).\n' +
        '- t=15: Job C arrives (CPU-bound).\n' +
        '- Priority boost at t=30.\n\n' +
        'A job that arrives or wakes at a higher level than the running job preempts it at once; at the same level it waits for the current quantum to end.\n\n' +
        `Which queue is each job in at t=${WORK.at}? Answer as \`A: Q?, B: Q?, C: Q?\`.`,
      answer: { type: 'text', accept: WORK_ACCEPT },
      hints: [
        'To reach Q0, A needs 10 ms of CPU at Q2 plus another 10 ms at Q1. Does A get 20 ms of CPU in the first 20 ms, with B and C around?',
        'B runs 3 ms bursts. Rule 4 counts its total at Q2: how many milliseconds has it used by t=20?',
        'C arrives at t=15 in Q2, which outranks whatever is running in Q1.',
      ],
      solution: [
        '**t=0–10:** A runs a full 10 ms quantum at Q2 while B waits its turn. A has used its Q2 allotment → drops to Q1.',
        '**t=10–13:** B is the only job in Q2. It runs its 3 ms burst and blocks for I/O until t=20. B has used 3 of its 10 ms at Q2.',
        '**t=13–15:** Q2 is empty, so A runs at Q1 and uses 2 ms of its Q1 allotment.',
        '**t=15–20:** C arrives in Q2 and preempts A. By t=20 C has used 5 ms at Q2; B wakes at t=20 and waits for C\'s quantum to end.',
        `**At t=20:** A is in ${WORK_AT.A}, B in ${WORK_AT.B}, C in ${WORK_AT.C}. The trap is to drop A twice: reaching Q0 takes 20 ms of CPU, and A has had only 12.`,
        'B is not immune: rule 4 counts its total, so during its fourth 3 ms burst at Q2 (when its total reaches 10 ms) it would drop too. By the boost at t=30 it has used only 6 ms.',
      ],
      rubric: [
        { score: 1, test: 'Placed A in Q1: it used its Q2 allotment by t=10, but B and C outrank it at Q1, so it has had only about 2 ms of its Q1 allotment.' },
        { score: 1, test: 'Placed B in Q2: its bursts total only 3 ms at Q2 by t=20, under the 10 ms allotment (rule 4 counts the total, not single bursts).' },
        { score: 1, test: 'Placed C in Q2: it arrived at t=15 and has used 5 ms of its 10 ms allotment.' },
      ],
    },

    // ---- 13 ----
    {
      id: 'explain-mlfq',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why is MLFQ so widely used?',
      prompt: 'Many operating systems (BSD Unix derivatives, Solaris, Windows) base their schedulers on MLFQ. Explain why it beats simpler policies such as FIFO or plain round-robin.',
      points: [
        'MLFQ adapts to job behavior without advance knowledge of runtimes — it learns by observing CPU usage.',
        'Interactive jobs naturally stay at high priority, getting low response times, while CPU-bound jobs sink and get throughput.',
        'The priority boost prevents starvation of long-running jobs.',
        'Counting total time at each level (rule 4) prevents gaming.',
        'It approximates SJF/STCF for response time while still being fair to CPU-bound workloads, making it a practical general-purpose scheduler.',
      ],
    },
  ],
};
