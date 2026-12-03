/**
 * Supplementary lecture · MLFQ and lottery scheduling (OSTEP 8–9).
 * Not part of the CSE 4202 schedule.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const R = { anchor: [0.5, 0.5] };
const L = { anchor: [0, 0.5] };

// ---- helpers ----

/** Draw a horizontal queue row. Returns { rect, label, jobs }. */
function queueRow(s, { x, y, w, label, color, fill, visible = false }) {
  const r = s.rect(x, y, w, 44, { color, fill, radius: 6, visible });
  const lbl = s.text(label, { x: x - 10, y: y + 22, size: 22, color, anchor: [1, 0.5], visible });
  return { rect: r, label: lbl };
}

// ---- constants for stride example ----
const LARGE = 10000;
const TICKETS_A = 100, TICKETS_B = 50;
const STRIDE_A = LARGE / TICKETS_A; // 100
const STRIDE_B = LARGE / TICKETS_B; // 200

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
        const title = s.tex('\\text{Multi-Level Feedback Queue}', { x: 480, y: 36, size: 40, ...R, visible: false });

        // 3 queues
        const q2 = queueRow(s, { x: 200, y: 120, w: 560, label: 'Q2 (high)', color: C.blue, fill: FILL.blue });
        const q1 = queueRow(s, { x: 200, y: 200, w: 560, label: 'Q1 (mid)', color: C.orange, fill: FILL.orange });
        const q0 = queueRow(s, { x: 200, y: 280, w: 560, label: 'Q0 (low)', color: C.red, fill: FILL.red });

        const newJob = s.text('★ New job', { x: 300, y: 142, size: 22, color: C.green, ...R, visible: false });
        const dropArrow = s.arrow(480, 164, 480, 200, { color: C.yellow, width: 2.5, visible: false });
        const dropLabel = s.text('used full quantum → drop', { x: 600, y: 182, size: 20, color: C.yellow, ...L, visible: false });

        const interactive = s.text('Interactive: short bursts → stays high', { x: 480, y: 370, size: 26, color: C.blue, ...R, visible: false });
        const cpuBound = s.text('CPU-bound: burns quantum → sinks', { x: 480, y: 410, size: 26, color: C.red, ...R, visible: false });

        const note = s.text('This is supplementary material, not part of the CSE 4202 schedule.', { x: 480, y: 560, size: 18, color: C.muted, ...R, visible: false });

        return { title, q2, q1, q0, newJob, dropArrow, dropLabel, interactive, cpuBound, note };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule. Today: multi-level feedback queues and lottery scheduling. The core idea of MLFQ is simple. Instead of one ready queue, the scheduler keeps several queues at different priority levels.',
          do: async (s, o) => {
            await o.title.write();
            await o.note.fadeIn();
            await s.all(o.q2.rect.fadeIn(), o.q2.label.fadeIn());
            await s.all(o.q1.rect.fadeIn(), o.q1.label.fadeIn());
            await s.all(o.q0.rect.fadeIn(), o.q0.label.fadeIn());
          },
        },
        {
          say: 'Every new job enters at the highest priority queue. If a job uses its entire time quantum without blocking for I/O, it drops down a level. The scheduler learns the job\'s behavior by watching it.',
          do: async (s, o) => {
            await o.newJob.fadeIn();
            await o.dropArrow.draw();
            await o.dropLabel.fadeIn();
          },
        },
        {
          say: 'Interactive jobs do short bursts of CPU and then wait for I/O, so they give up the CPU before the quantum expires and stay at the top. CPU-bound jobs burn through their quantum and sink to the bottom. MLFQ approximates shortest-job-first without knowing runtimes in advance.',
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
        const title = s.tex('\\text{Five MLFQ rules}', { x: 480, y: 36, size: 40, ...R, visible: false });

        const rules = [
          { num: '1', text: 'If Priority(A) > Priority(B), A runs.', color: C.blue },
          { num: '2', text: 'If Priority(A) = Priority(B), run in round-robin.', color: C.blue },
          { num: '3', text: 'New jobs start at the highest priority.', color: C.green },
          { num: '4', text: 'Once a job uses its time allotment at a level, drop it.', color: C.orange },
          { num: '5', text: 'Periodically boost all jobs to the top queue.', color: C.purple },
        ].map((r, i) => {
          const ey = 110 + i * 70;
          const num = s.text(`Rule ${r.num}`, { x: 80, y: ey, size: 26, color: r.color, font: 'mono', ...L, visible: false });
          const desc = s.text(r.text, { x: 180, y: ey + 32, size: 22, color: C.ink, ...L, visible: false });
          return { num, desc };
        });

        const note = s.text('Rules 4 & 5 fix starvation and gaming — we\'ll see why soon.', { x: 480, y: 520, size: 24, color: C.yellow, ...R, visible: false });

        return { title, rules, note };
      },
      steps: [
        {
          say: 'Here are the five rules that define MLFQ. Rule one: if job A has higher priority than job B, A runs. Rule two: if they are at the same level, run them round-robin.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.rules[0].num.fadeIn(), o.rules[0].desc.fadeIn());
            await s.all(o.rules[1].num.fadeIn(), o.rules[1].desc.fadeIn());
          },
        },
        {
          say: 'Rule three: new jobs always start at the top queue, giving them a chance to prove they are interactive. Rule four: once a job has used its entire time allotment at a level, it drops down. This is cumulative — it cannot reset by giving up the CPU early.',
          do: async (s, o) => {
            await s.all(o.rules[2].num.fadeIn(), o.rules[2].desc.fadeIn());
            await s.all(o.rules[3].num.fadeIn(), o.rules[3].desc.fadeIn());
          },
        },
        {
          say: 'Rule five: periodically, the scheduler moves every job back to the top queue. This is the priority boost. It prevents long-running CPU-bound jobs from starving forever. Rules four and five together close the loopholes.',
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
        const title = s.tex('\\text{MLFQ example: interactive vs. CPU-bound}', { x: 480, y: 30, size: 32, ...R, visible: false });

        // 3-queue diagram
        const q2 = s.rect(60, 90, 200, 50, { color: C.blue, fill: FILL.blue, radius: 6, visible: false });
        const q2l = s.text('Q2 (high)', { x: 160, y: 76, size: 20, color: C.blue, ...R, visible: false });
        const q1 = s.rect(60, 170, 200, 50, { color: C.orange, fill: FILL.orange, radius: 6, visible: false });
        const q1l = s.text('Q1 (mid)', { x: 160, y: 156, size: 20, color: C.orange, ...R, visible: false });
        const q0 = s.rect(60, 250, 200, 50, { color: C.red, fill: FILL.red, radius: 6, visible: false });
        const q0l = s.text('Q0 (low)', { x: 160, y: 236, size: 20, color: C.red, ...R, visible: false });

        // Job A (interactive) stays in Q2
        const jobA = s.text('A', { x: 100, y: 115, size: 28, color: C.green, font: 'mono', ...R, visible: false });
        const jobANote = s.text('A: short bursts, stays Q2', { x: 500, y: 115, size: 22, color: C.green, ...L, visible: false });

        // Job B (CPU-bound) drops
        const jobB2 = s.text('B', { x: 200, y: 115, size: 28, color: C.red, font: 'mono', ...R, visible: false });
        const jobB1 = s.text('B', { x: 200, y: 195, size: 28, color: C.red, font: 'mono', ...R, visible: false });
        const jobB0 = s.text('B', { x: 200, y: 275, size: 28, color: C.red, font: 'mono', ...R, visible: false });

        // Arrows for B dropping
        const bDrop1 = s.arrow(220, 130, 220, 170, { color: C.yellow, width: 2, visible: false });
        const bDrop2 = s.arrow(220, 210, 220, 250, { color: C.yellow, width: 2, visible: false });

        // Timeline
        const timeline = s.rect(340, 340, 580, 4, { color: C.muted, fill: C.muted, visible: false });
        const tLabel = s.text('time →', { x: 920, y: 356, size: 18, color: C.muted, ...R, visible: false });

        // Timeline blocks: A runs short, B runs full quantum, B drops, etc.
        const tb1 = s.rect(340, 370, 80, 30, { color: C.green, fill: FILL.green, radius: 4, visible: false });
        const tb1l = s.text('A (Q2)', { x: 380, y: 385, size: 16, color: C.green, ...R, visible: false });
        const tb2 = s.rect(430, 370, 120, 30, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const tb2l = s.text('B (Q2→Q1)', { x: 490, y: 385, size: 16, color: C.red, ...R, visible: false });
        const tb3 = s.rect(560, 370, 80, 30, { color: C.green, fill: FILL.green, radius: 4, visible: false });
        const tb3l = s.text('A (Q2)', { x: 600, y: 385, size: 16, color: C.green, ...R, visible: false });
        const tb4 = s.rect(650, 370, 120, 30, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const tb4l = s.text('B (Q1→Q0)', { x: 710, y: 385, size: 16, color: C.red, ...R, visible: false });

        const summary = s.text('B sinks to Q0; A keeps getting quick service at Q2.', { x: 480, y: 460, size: 24, color: C.yellow, ...R, visible: false });

        return { title, q2, q2l, q1, q1l, q0, q0l, jobA, jobANote, jobB2, jobB1, jobB0, bDrop1, bDrop2, timeline, tLabel, tb1, tb1l, tb2, tb2l, tb3, tb3l, tb4, tb4l, summary };
      },
      steps: [
        {
          say: 'Let\'s trace two jobs. Job A is interactive: short CPU bursts then I/O. Job B is CPU-bound: it burns entire quanta. Both start in Q2.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.q2.fadeIn(), o.q2l.fadeIn(), o.q1.fadeIn(), o.q1l.fadeIn(), o.q0.fadeIn(), o.q0l.fadeIn());
            await s.all(o.jobA.fadeIn(), o.jobB2.fadeIn());
          },
        },
        {
          say: 'A runs briefly then yields for I/O — it stays in Q2. B uses its full quantum, so the scheduler drops B to Q1. B uses its Q1 quantum, drops again to Q0.',
          do: async (s, o) => {
            await o.jobANote.fadeIn();
            await o.jobB2.fadeOut();
            await o.bDrop1.draw();
            await o.jobB1.fadeIn();
            await o.jobB1.fadeOut();
            await o.bDrop2.draw();
            await o.jobB0.fadeIn();
          },
        },
        {
          say: 'Here is the timeline. A gets quick service at Q2 whenever it needs CPU. B runs only when no higher-priority job is ready. MLFQ has learned their behavior without any hints.',
          do: async (s, o) => {
            await s.all(o.timeline.fadeIn(), o.tLabel.fadeIn());
            await s.all(o.tb1.fadeIn(), o.tb1l.fadeIn());
            await s.all(o.tb2.fadeIn(), o.tb2l.fadeIn());
            await s.all(o.tb3.fadeIn(), o.tb3l.fadeIn());
            await s.all(o.tb4.fadeIn(), o.tb4l.fadeIn());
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
      prompt: 'In an MLFQ with three queues (Q2, Q1, Q0), a CPU-bound job starts at Q2 and always uses its full time quantum. After running at each level once, which queue is it in?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Q2 — it stays at the top', why: 'Only jobs that yield before the quantum expires stay at the top. A CPU-bound job uses the full quantum.' },
        { id: 'b', label: 'Q1 — it drops one level', why: 'It drops one level after Q2, but it also uses its full quantum at Q1, so it drops again.' },
        { id: 'c', label: 'Q0 — it sinks to the bottom', why: 'Correct! Each time it uses the full quantum it drops one level: Q2 → Q1 → Q0.' },
        { id: 'd', label: 'It is killed', why: 'MLFQ never kills a job. It just reduces its priority.' },
      ],
      hint: 'A job drops one level each time it uses its full time quantum.',
      solution: [
        'The job starts at Q2 (rule 3).',
        'It uses its full quantum at Q2 → drops to Q1 (rule 4).',
        'It uses its full quantum at Q1 → drops to Q0.',
        'It runs at Q0, the lowest priority, until a boost.',
      ],
    },

    // ---- 5 ----
    {
      id: 'gaming',
      title: 'Starvation and gaming',
      scene(s) {
        const title = s.tex('\\text{Gaming the scheduler}', { x: 480, y: 36, size: 40, ...R, visible: false });

        // Timeline showing a gaming job
        const timeline = s.rect(60, 130, 840, 4, { color: C.muted, fill: C.muted, visible: false });
        const tl = s.text('time →', { x: 900, y: 146, size: 18, color: C.muted, ...L, visible: false });

        // Gaming job: runs 99% of quantum then does tiny I/O
        const seg1 = s.rect(60, 160, 180, 36, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const seg1l = s.text('CPU 99%', { x: 150, y: 178, size: 16, color: C.red, ...R, visible: false });
        const io1 = s.rect(240, 160, 20, 36, { color: C.green, fill: FILL.green, radius: 4, visible: false });
        const io1l = s.text('I/O', { x: 250, y: 178, size: 14, color: C.green, ...R, visible: false });
        const seg2 = s.rect(270, 160, 180, 36, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const seg2l = s.text('CPU 99%', { x: 360, y: 178, size: 16, color: C.red, ...R, visible: false });
        const io2 = s.rect(450, 160, 20, 36, { color: C.green, fill: FILL.green, radius: 4, visible: false });

        const trick = s.text('Trick: issue I/O just before quantum expires → stay at Q2!', { x: 480, y: 230, size: 24, color: C.red, ...R, visible: false });

        // Fix
        const fixTitle = s.tex('\\text{Fix: rule 4b — account total time}', { x: 480, y: 300, size: 32, color: C.yellow, ...R, visible: false });
        const fix1 = s.text('Track total CPU time used at each level.', { x: 480, y: 350, size: 24, color: C.ink, ...R, visible: false });
        const fix2 = s.text('Once the allotment is used up — even across multiple bursts — drop.', { x: 480, y: 390, size: 24, color: C.ink, ...R, visible: false });

        // Starvation note
        const starve = s.text('Without boosts, long-running jobs at Q0 may never run again.', { x: 480, y: 470, size: 24, color: C.orange, ...R, visible: false });
        const boostFix = s.text('Rule 5 (priority boost) fixes starvation.', { x: 480, y: 510, size: 24, color: C.purple, ...R, visible: false });

        return { title, timeline, tl, seg1, seg1l, io1, io1l, seg2, seg2l, io2, trick, fixTitle, fix1, fix2, starve, boostFix };
      },
      steps: [
        {
          say: 'MLFQ has two problems. First, gaming. A clever program can issue a tiny I/O request right before its quantum expires. It never finishes the quantum, so the old rule three would let it stay at the top queue. It hogs the CPU while pretending to be interactive.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.timeline.fadeIn(), o.tl.fadeIn());
            await s.all(o.seg1.fadeIn(), o.seg1l.fadeIn(), o.io1.fadeIn(), o.io1l.fadeIn());
            await s.all(o.seg2.fadeIn(), o.seg2l.fadeIn(), o.io2.fadeIn());
            await o.trick.fadeIn();
          },
        },
        {
          say: 'The fix is rule four b: instead of resetting a job\'s clock each time it yields, track the total CPU time it has used at each level. Once the allotment is used up, even if it took many small bursts, the job drops. Gaming is dead.',
          do: async (s, o) => {
            await o.fixTitle.write();
            await o.fix1.fadeIn();
            await o.fix2.fadeIn();
          },
        },
        {
          say: 'The second problem is starvation. If interactive jobs keep arriving, the CPU-bound jobs at Q0 may never run. Rule five — periodic priority boost — solves this by moving everyone back to the top.',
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
        const title = s.tex('\\text{Priority boost in action}', { x: 480, y: 30, size: 36, ...R, visible: false });

        // Timeline with 3 lanes for Q2, Q1, Q0
        const laneY = [120, 200, 280];
        const lanes = ['Q2', 'Q1', 'Q0'].map((q, i) => ({
          label: s.text(q, { x: 50, y: laneY[i] + 20, size: 22, color: [C.blue, C.orange, C.red][i], ...R, visible: false }),
          line: s.rect(80, laneY[i] + 20, 820, 2, { color: C.muted, fill: C.muted, visible: false }),
        }));

        // Before boost: jobs scattered
        const jobB_q0 = s.rect(100, laneY[2] + 6, 80, 28, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const jobBl = s.text('B', { x: 140, y: laneY[2] + 20, size: 18, color: C.red, font: 'mono', ...R, visible: false });
        const jobC_q1 = s.rect(100, laneY[1] + 6, 80, 28, { color: C.orange, fill: FILL.orange, radius: 4, visible: false });
        const jobCl = s.text('C', { x: 140, y: laneY[1] + 20, size: 18, color: C.orange, font: 'mono', ...R, visible: false });
        const jobA_q2 = s.rect(100, laneY[0] + 6, 80, 28, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const jobAl = s.text('A', { x: 140, y: laneY[0] + 20, size: 18, color: C.blue, font: 'mono', ...R, visible: false });

        // Boost event
        const boostLine = s.rect(400, 100, 3, 220, { color: C.purple, fill: C.purple, visible: false });
        const boostLabel = s.text('BOOST', { x: 401, y: 90, size: 22, color: C.purple, ...R, visible: false });

        // After boost: all in Q2
        const afterA = s.rect(430, laneY[0] + 6, 80, 28, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const afterAl = s.text('A', { x: 470, y: laneY[0] + 20, size: 18, color: C.blue, font: 'mono', ...R, visible: false });
        const afterB = s.rect(520, laneY[0] + 6, 80, 28, { color: C.green, fill: FILL.green, radius: 4, visible: false });
        const afterBl = s.text('B', { x: 560, y: laneY[0] + 20, size: 18, color: C.green, font: 'mono', ...R, visible: false });
        const afterC = s.rect(610, laneY[0] + 6, 80, 28, { color: C.teal, fill: FILL.teal, radius: 4, visible: false });
        const afterCl = s.text('C', { x: 650, y: laneY[0] + 20, size: 18, color: C.teal, font: 'mono', ...R, visible: false });

        const summary = s.text('All jobs restart at Q2 — round-robin until they differentiate again.', { x: 480, y: 380, size: 24, color: C.yellow, ...R, visible: false });

        const period = s.tex('S = \\text{boost period (tunable, e.g. 100 ms)}', { x: 480, y: 430, size: 24, color: C.muted, ...R, visible: false });

        return { title, lanes, jobB_q0, jobBl, jobC_q1, jobCl, jobA_q2, jobAl, boostLine, boostLabel, afterA, afterAl, afterB, afterBl, afterC, afterCl, summary, period };
      },
      steps: [
        {
          say: 'Here is a timeline with three queue lanes. Before the boost, job A is at Q2, C is at Q1, and B has sunk all the way to Q0. B barely gets any CPU.',
          do: async (s, o) => {
            await o.title.write();
            for (const lane of o.lanes) { await s.all(lane.label.fadeIn(), lane.line.fadeIn()); }
            await s.all(o.jobA_q2.fadeIn(), o.jobAl.fadeIn());
            await s.all(o.jobC_q1.fadeIn(), o.jobCl.fadeIn());
            await s.all(o.jobB_q0.fadeIn(), o.jobBl.fadeIn());
          },
        },
        {
          say: 'At the boost event, every job is moved to Q2. Now A, B, and C all run round-robin at the highest priority. B finally gets fair CPU time. Over the next few quanta they will differentiate again — interactive jobs stay high, CPU-bound jobs drift down.',
          do: async (s, o) => {
            await s.all(o.boostLine.fadeIn(), o.boostLabel.fadeIn());
            await s.all(o.afterA.fadeIn(), o.afterAl.fadeIn());
            await s.all(o.afterB.fadeIn(), o.afterBl.fadeIn());
            await s.all(o.afterC.fadeIn(), o.afterCl.fadeIn());
            await o.summary.fadeIn();
          },
        },
        {
          say: 'The boost period S is a tunable parameter — typically tens to hundreds of milliseconds. Too short and CPU-bound jobs get too much high-priority time. Too long and starvation returns.',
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
        [{ tex: '\\text{Rule } \\blank{r1} \\text{: higher priority runs first}', blanks: { r1: { answer: { type: 'text', value: '1', accept: ['1'] }, width: 1, hint: 'Which rule says higher priority runs first?' } } }],
        [{ tex: '\\text{Rule } \\blank{r2} \\text{: same priority → round-robin}', blanks: { r2: { answer: { type: 'text', value: '2', accept: ['2'] }, width: 1, hint: 'Which rule handles equal-priority jobs?' } } }],
        [{ tex: '\\text{Rule } \\blank{r3} \\text{: new jobs start at the top}', blanks: { r3: { answer: { type: 'text', value: '3', accept: ['3'] }, width: 1, hint: 'Which rule places new arrivals?' } } }],
        [{ tex: '\\text{Rule } \\blank{r4} \\text{: allotment used → drop a level}', blanks: { r4: { answer: { type: 'text', value: '4', accept: ['4'] }, width: 1, hint: 'Which rule demotes jobs that use their allotment?' } } }],
        [{ tex: '\\text{Rule } \\blank{r5} \\text{: periodic boost to top queue}', blanks: { r5: { answer: { type: 'text', value: '5', accept: ['5'] }, width: 1, hint: 'Which rule prevents starvation?' } } }],
      ],
    },

    // ---- 8 ----
    {
      id: 'lottery-idea',
      title: 'Lottery scheduling',
      scene(s) {
        const title = s.tex('\\text{Lottery scheduling}', { x: 480, y: 36, size: 40, ...R, visible: false });

        const idea = s.text('Each job gets some number of lottery tickets.', { x: 480, y: 110, size: 26, color: C.ink, ...R, visible: false });
        const idea2 = s.text('The scheduler draws a random ticket → that job runs.', { x: 480, y: 150, size: 26, color: C.ink, ...R, visible: false });
        const idea3 = s.text('More tickets = more CPU share. Simple proportional share.', { x: 480, y: 190, size: 26, color: C.yellow, ...R, visible: false });

        // Visual: ticket pool
        const pool = s.rect(120, 260, 720, 80, { color: C.muted, fill: FILL.muted, radius: 8, visible: false });
        const poolLabel = s.text('Ticket pool (100 tickets total)', { x: 480, y: 248, size: 22, color: C.muted, ...R, visible: false });

        // A's tickets (blue, 0-74)
        const ticketsA = s.rect(125, 270, 540, 60, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const ticketsAl = s.text('A: tickets 0–74 (75)', { x: 395, y: 300, size: 22, color: C.blue, ...R, visible: false });

        // B's tickets (red, 75-99)
        const ticketsB = s.rect(670, 270, 165, 60, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const ticketsBl = s.text('B: 75–99 (25)', { x: 752, y: 300, size: 20, color: C.red, ...R, visible: false });

        const draw = s.text('Draw ticket #42 → A runs!', { x: 480, y: 400, size: 28, color: C.green, ...R, visible: false });
        const fair = s.text('Over many draws, A gets ~75% of CPU, B gets ~25%.', { x: 480, y: 450, size: 24, color: C.yellow, ...R, visible: false });

        return { title, idea, idea2, idea3, pool, poolLabel, ticketsA, ticketsAl, ticketsB, ticketsBl, draw, fair };
      },
      steps: [
        {
          say: 'Now a completely different approach: lottery scheduling. The idea is elegant. Give each job some number of lottery tickets. When the scheduler needs to pick a job, it draws a random ticket. The job holding that ticket runs.',
          do: async (s, o) => {
            await o.title.write();
            await o.idea.fadeIn();
            await o.idea2.fadeIn();
            await o.idea3.fadeIn();
          },
        },
        {
          say: 'Here is a pool of 100 tickets. A has 75 tickets, B has 25. Each draw, there is a seventy-five percent chance A is chosen and a twenty-five percent chance for B.',
          do: async (s, o) => {
            await s.all(o.pool.fadeIn(), o.poolLabel.fadeIn());
            await s.all(o.ticketsA.fadeIn(), o.ticketsAl.fadeIn());
            await s.all(o.ticketsB.fadeIn(), o.ticketsBl.fadeIn());
          },
        },
        {
          say: 'Draw ticket 42 — it belongs to A, so A runs. Over many scheduling decisions, A gets approximately seventy-five percent of the CPU and B gets twenty-five. No priority levels, no queues. Just tickets and randomness.',
          do: async (s, o) => {
            await o.draw.fadeIn();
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
        const title = s.tex('\\text{Lottery: 10 scheduling decisions}', { x: 480, y: 30, size: 32, ...R, visible: false });

        const setup = s.text('A: 75 tickets (0–74)   B: 25 tickets (75–99)', { x: 480, y: 76, size: 24, color: C.muted, ...R, visible: false });

        // 10 random draws (pre-computed)
        // Draws: 32, 88, 7, 91, 55, 63, 77, 12, 49, 80
        const draws = [32, 88, 7, 91, 55, 63, 77, 12, 49, 80];
        const winners = draws.map(d => d < 75 ? 'A' : 'B');
        // A wins: 32,7,55,63,12,49 → 6 times; B wins: 88,91,77,80 → 4 times

        const header = s.text('Draw   Ticket   Winner', { x: 100, y: 120, size: 20, font: 'mono', color: C.ink, ...L, visible: false });

        const rows = draws.map((d, i) => {
          const w = winners[i];
          const color = w === 'A' ? C.blue : C.red;
          return s.text(`  ${(i + 1).toString().padStart(2)}      ${d.toString().padStart(2)}       ${w}`, { x: 100, y: 150 + i * 30, size: 20, font: 'mono', color, ...L, visible: false });
        });

        const tally = s.text('A ran 6/10 (60%)   B ran 4/10 (40%)', { x: 480, y: 470, size: 26, color: C.yellow, ...R, visible: false });
        const note = s.text('Close to 75/25 — with more draws it converges.', { x: 480, y: 510, size: 22, color: C.muted, ...R, visible: false });

        return { title, setup, header, rows, tally, note };
      },
      steps: [
        {
          say: 'Let\'s do ten lottery draws. A has tickets zero through 74, B has 75 through 99. I have pre-rolled ten random numbers.',
          do: async (s, o) => {
            await o.title.write();
            await o.setup.fadeIn();
            await o.header.fadeIn();
          },
        },
        {
          say: 'Draw one: ticket 32, that is A. Draw two: ticket 88, that is B. And so on through ten draws. Watch the colors: blue for A, red for B.',
          do: async (s, o) => {
            await s.stagger(o.rows.map(r => () => r.fadeIn()), 200);
          },
        },
        {
          say: 'A ran six out of ten times — sixty percent. B ran four out of ten — forty percent. That is a bit off from the ideal seventy-five/twenty-five split, but with more draws the law of large numbers kicks in and it converges.',
          do: async (s, o) => {
            await o.tally.fadeIn();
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
        const title = s.tex('\\text{Stride scheduling}', { x: 480, y: 30, size: 40, ...R, visible: false });

        const idea = s.text('Deterministic proportional share — no randomness.', { x: 480, y: 86, size: 26, color: C.yellow, ...R, visible: false });

        const formula = s.tex('\\text{stride} = \\frac{\\text{large\\_number}}{\\text{tickets}}', { x: 480, y: 140, size: 30, ...R, visible: false });

        const mechTitle = s.text('Mechanism:', { x: 80, y: 200, size: 24, color: C.ink, ...L, visible: false });
        const mech1 = s.text('1. Each job has a pass counter (starts at 0).', { x: 100, y: 240, size: 22, color: C.ink, ...L, visible: false });
        const mech2 = s.text('2. Pick the job with the lowest pass.', { x: 100, y: 275, size: 22, color: C.ink, ...L, visible: false });
        const mech3 = s.text('3. Run it for one quantum.', { x: 100, y: 310, size: 22, color: C.ink, ...L, visible: false });
        const mech4 = s.text('4. Increment its pass by its stride.', { x: 100, y: 345, size: 22, color: C.ink, ...L, visible: false });

        // Example setup
        const exTitle = s.tex('\\text{Example: large\\_number} = 10000', { x: 480, y: 410, size: 24, color: C.muted, ...R, visible: false });
        const exA = s.text('A: 100 tickets → stride = 100', { x: 300, y: 460, size: 22, color: C.blue, ...L, visible: false });
        const exB = s.text('B: 50 tickets → stride = 200', { x: 300, y: 495, size: 22, color: C.red, ...L, visible: false });
        const exNote = s.text('A runs twice as often as B — exactly 2:1.', { x: 480, y: 545, size: 24, color: C.green, ...R, visible: false });

        return { title, idea, formula, mechTitle, mech1, mech2, mech3, mech4, exTitle, exA, exB, exNote };
      },
      steps: [
        {
          say: 'Lottery scheduling is simple but noisy. Stride scheduling is the deterministic version. Each job\'s stride is a large number divided by its ticket count. Fewer tickets means a larger stride.',
          do: async (s, o) => {
            await o.title.write();
            await o.idea.fadeIn();
            await o.formula.fadeIn();
          },
        },
        {
          say: 'The mechanism: each job has a pass counter starting at zero. The scheduler always picks the job with the lowest pass value, runs it, and increments its pass by its stride. Ties can be broken arbitrarily.',
          do: async (s, o) => {
            await o.mechTitle.fadeIn();
            await o.mech1.fadeIn();
            await o.mech2.fadeIn();
            await o.mech3.fadeIn();
            await o.mech4.fadeIn();
          },
        },
        {
          say: 'Example: with a large number of ten thousand, A has 100 tickets so stride 100, and B has 50 tickets so stride 200. A\'s pass grows slowly, B\'s grows fast. So A runs twice as often — exactly a two to one ratio, no variance.',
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
      title: 'Stride scheduling: next 4 decisions',
      say: 'Your turn.',
      prompt: 'A has stride 100, B has stride 200. Both start with pass = 0. Ties go to A.\n\nAfter 4 scheduling decisions, what are the pass values?\n\n' +
        '- Decision 1: both pass = 0, tie → A runs. A.pass = 100, B.pass = 0.\n' +
        '- Decision 2: B has lower pass (0 < 100) → B runs. A.pass = 100, B.pass = 200.\n' +
        '- Decision 3: A lower (100 < 200) → A runs. A.pass = 200, B.pass = 200.\n' +
        '- Decision 4: tie → A runs. A.pass = ?, B.pass = ?\n\n' +
        'What is A\'s pass after decision 4?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '200', why: 'That was A\'s pass after decision 3. Decision 4 runs A and adds its stride of 100.' },
        { id: 'b', label: '300', why: 'Correct! A runs in decision 4, so A.pass = 200 + 100 = 300. B.pass stays at 200.' },
        { id: 'c', label: '400', why: 'That would mean A\'s stride is 200, but A has stride 100.' },
        { id: 'd', label: '100', why: 'You may have reset the pass. It accumulates: 200 + 100 = 300.' },
      ],
      hint: 'A\'s stride is 100. After decision 3, A.pass = 200. A runs again in decision 4.',
      solution: [
        'Decision 4: tie (both 200), A wins tie → A runs.',
        'A.pass = 200 + 100 = 300.',
        'B.pass = 200 (unchanged).',
        'After 4 decisions: A ran 3 times, B ran 1 time. Ratio 3:1 — A has twice the tickets (100 vs 50 = 2:1), so this will converge over more decisions.',
      ],
    },

    // ---- 12 ----
    {
      id: 'workout-mlfq',
      kind: 'workout',
      title: 'Work it out: MLFQ trace',
      say: 'Trace the queues step by step.',
      prompt: 'An MLFQ has 3 queues (Q2, Q1, Q0) with time allotments of 10 ms per level. The quantum at each level is 10 ms.\n\n' +
        '- t=0: Job A arrives (CPU-bound, never does I/O).\n' +
        '- t=0: Job B arrives (interactive, runs 3 ms then does I/O for 7 ms, repeats).\n' +
        '- t=15: Job C arrives (CPU-bound).\n' +
        '- Priority boost at t=30.\n\n' +
        'Which queue is each job in at t=20 (before the boost)?',
      answer: { type: 'text', value: 'A: Q0, B: Q2, C: Q2', accept: ['A: Q0, B: Q2, C: Q2', 'A:Q0, B:Q2, C:Q2', 'A=Q0 B=Q2 C=Q2'] },
      hints: [
        'A starts at Q2, uses its 10 ms allotment by t=10 → drops to Q1. Uses another 10 ms by t=20 → drops to Q0.',
        'Wait — A cannot use 10 ms at Q1 between t=10 and t=20 if B is at Q2. When B does I/O, A runs. Trace carefully.',
        'B never uses a full 10 ms allotment at Q2 (only 3 ms bursts), so B stays at Q2. A uses its allotment at Q2 (10 ms) and Q1 (10 ms) by about t=20. C arrived at t=15 at Q2.',
      ],
      solution: [
        '**t=0–10:** A and B both at Q2, round-robin. B uses 3 ms then yields for I/O; A runs during B\'s I/O. A accumulates 10 ms at Q2 → drops to Q1.',
        '**t=10–15:** A at Q1, B still at Q2. B runs first (higher priority); A runs when B does I/O. A accumulates CPU time at Q1.',
        '**t=15:** C arrives at Q2.',
        '**t=15–20:** B and C at Q2 (higher priority than A at Q1). A runs only when both B and C are idle. A accumulates ~10 ms at Q1 → drops to Q0. C has used ~5 ms at Q2 (still < 10 ms allotment).',
        '**At t=20:** A is at Q0, B is at Q2, C is at Q2.',
      ],
      rubric: [
        { score: 1, test: 'Correctly identified that A sinks through Q1 to Q0 by using its full allotment at each level.' },
        { score: 1, test: 'Correctly identified that B stays at Q2 because it never uses a full allotment (only 3 ms bursts).' },
        { score: 1, test: 'Correctly placed C at Q2 since it arrived at t=15 and has not yet used its Q2 allotment.' },
      ],
    },

    // ---- 13 ----
    {
      id: 'explain-mlfq',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why is MLFQ widely used?',
      prompt: 'Explain why MLFQ is used in real operating systems instead of simpler scheduling algorithms.',
      points: [
        'MLFQ adapts to job behavior without advance knowledge of runtimes — it learns by observing CPU usage.',
        'Interactive jobs naturally stay at high priority, getting low response times, while CPU-bound jobs sink and get throughput.',
        'The priority boost prevents starvation of long-running jobs.',
        'Accounting total time at each level (rule 4b) prevents gaming.',
        'It approximates SJF/STCF for response time while still being fair to CPU-bound workloads, making it a practical general-purpose scheduler.',
      ],
    },
  ],
};
