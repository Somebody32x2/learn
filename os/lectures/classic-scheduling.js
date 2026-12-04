/**
 * Supplementary lecture · Classic Scheduling Policies (OSTEP 7).
 * FIFO, SJF, STCF, Round Robin; turnaround and response time metrics;
 * convoy effect; Gantt chart visualization.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- layout helpers

const L = { anchor: [0, 0.5] };
const AXIS_Y = 420;  // y for Gantt chart time axis
const BAR_H = 60;    // Gantt bar height
const BAR_Y = 340;   // Gantt bar top y

/** Draw a Gantt bar: colored rect + centered label. */
function ganttBar(s, x, w, label, color) {
  const r = s.rect(x, BAR_Y, w, BAR_H, { color, radius: 4, fill: `color-mix(in srgb, ${color} 22%, transparent)`, visible: false });
  const t = s.text(label, { x: x + w / 2, y: BAR_Y + BAR_H / 2, size: 24, color, weight: 'bold', visible: false });
  return { r, t };
}

/** Draw tick marks along a time axis. ticks = [[x, label], ...] */
function axisTicks(s, ticks) {
  return ticks.map(([x, label]) => {
    const mark = s.rect(x, AXIS_Y, 2, 10, { color: C.muted, visible: false });
    const lbl = s.text(String(label), { x, y: AXIS_Y + 22, size: 18, color: C.muted, visible: false });
    return { mark, lbl };
  });
}

/** Fade in an array of {r,t} Gantt bar objects. */
async function showBars(s, bars) {
  for (const b of bars) await s.all(b.r.draw(), b.t.fadeIn());
}

/** Fade in axis ticks. */
async function showAxis(s, ticks) {
  await s.all(...ticks.flatMap(t => [t.mark.fadeIn(), t.lbl.fadeIn()]));
}

const JOB_COLORS = { A: C.blue, B: C.red, C: C.teal, D: C.orange };

// ---------------------------------------------------------------- the lecture

export default {
  id: 'classic-scheduling',
  title: 'Classic scheduling policies',
  goals: [
    'Understand FIFO, SJF, STCF, and Round Robin scheduling policies',
    'Compute turnaround time and response time for each policy',
    'Identify the convoy effect and explain when it hurts',
    'Read and construct Gantt chart visualizations of schedules',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'metrics',
      title: 'Turnaround and response time',
      scene(s) {
        const title = s.text('Scheduling Metrics', { x: 480, y: 40, size: 40, color: C.blue, visible: false });
        const note = s.text('This is supplementary material,\nnot part of the CSE 4202 schedule.', { x: 480, y: 90, size: 20, color: C.muted, visible: false });

        // Turnaround
        const ttLabel = s.tex('T_{\\text{turnaround}} = T_{\\text{completion}} - T_{\\text{arrival}}', { x: 480, y: 180, size: 32, color: C.blue, visible: false });
        const ttDesc = s.text('How long from arrival to finish.', { x: 480, y: 220, size: 24, color: C.muted, visible: false });

        // Response
        const rtLabel = s.tex('T_{\\text{response}} = T_{\\text{first\\_run}} - T_{\\text{arrival}}', { x: 480, y: 310, size: 32, color: C.red, visible: false });
        const rtDesc = s.text('How long from arrival to first time on CPU.', { x: 480, y: 350, size: 24, color: C.muted, visible: false });

        // Timeline illustration
        const axisLine = s.arrow(80, 480, 880, 480, { color: C.muted, width: 2, visible: false });
        const arrMark = s.rect(150, 460, 3, 40, { color: C.green, visible: false });
        const arrLbl = s.text('arrival', { x: 150, y: 520, size: 18, color: C.green, visible: false });
        const firstMark = s.rect(380, 460, 3, 40, { color: C.yellow, visible: false });
        const firstLbl = s.text('first run', { x: 380, y: 520, size: 18, color: C.yellow, visible: false });
        const compMark = s.rect(750, 460, 3, 40, { color: C.red, visible: false });
        const compLbl = s.text('completion', { x: 750, y: 520, size: 18, color: C.red, visible: false });

        const respBrace = s.text('← response →', { x: 265, y: 445, size: 18, color: C.yellow, visible: false });
        const turnBrace = s.text('← turnaround →', { x: 450, y: 435, size: 18, color: C.blue, visible: false });

        return { title, note, ttLabel, ttDesc, rtLabel, rtDesc, axisLine,
          arrMark, arrLbl, firstMark, firstLbl, compMark, compLbl,
          respBrace, turnBrace };
      },
      steps: [
        {
          say: 'This is supplementary material on classic scheduling, not part of the CSE 4202 schedule. We will study four classic CPU-scheduling policies using two key metrics.',
          do: async (s, o) => {
            await s.all(o.title.write(), o.note.fadeIn());
          },
        },
        {
          say: 'Turnaround time is how long a job takes from arrival to completion. $T_{\\text{turnaround}} = T_{\\text{completion}} - T_{\\text{arrival}}${turnaround time equals completion minus arrival}.',
          do: async (s, o) => {
            await s.all(o.ttLabel.fadeIn(), o.ttDesc.fadeIn());
          },
        },
        {
          say: 'Response time is how long a job waits before the CPU first touches it. $T_{\\text{response}} = T_{\\text{first run}} - T_{\\text{arrival}}${response time equals first run minus arrival}. Let me show both on a timeline.',
          do: async (s, o) => {
            await s.all(o.rtLabel.fadeIn(), o.rtDesc.fadeIn());
            await o.axisLine.draw();
            await s.all(o.arrMark.fadeIn(), o.arrLbl.fadeIn());
            await s.all(o.firstMark.fadeIn(), o.firstLbl.fadeIn());
            await s.all(o.compMark.fadeIn(), o.compLbl.fadeIn());
            await s.all(o.respBrace.fadeIn(), o.turnBrace.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'fifo',
      title: 'FIFO scheduling',
      scene(s) {
        const title = s.text('FIFO (First In, First Out)', { x: 480, y: 30, size: 36, color: C.blue, visible: false });

        // Job table
        const hdr = s.text('Job    Arrival   Burst', { font: 'mono', x: 480, y: 80, size: 24, color: C.muted, visible: false });
        const jobA = s.text(' A        0        10', { font: 'mono', x: 480, y: 110, size: 24, color: C.blue, visible: false });
        const jobB = s.text(' B        0         5', { font: 'mono', x: 480, y: 140, size: 24, color: C.red, visible: false });
        const jobC = s.text(' C        0         3', { font: 'mono', x: 480, y: 170, size: 24, color: C.teal, visible: false });

        // Gantt bars: scale = 40px per unit, origin at x=100
        const sc = 40; const ox = 100;
        const barA = ganttBar(s, ox, 10 * sc, 'A', C.blue);         // 0–10
        const barB = ganttBar(s, ox + 10 * sc, 5 * sc, 'B', C.red); // 10–15
        const barC = ganttBar(s, ox + 15 * sc, 3 * sc, 'C', C.teal);// 15–18
        const ticks = axisTicks(s, [[ox, 0], [ox + 10 * sc, 10], [ox + 15 * sc, 15], [ox + 18 * sc, 18]]);
        const axisLine = s.arrow(ox - 10, AXIS_Y, ox + 19 * sc, AXIS_Y, { color: C.muted, width: 2, visible: false });

        // Computation
        const calc = s.tex('\\text{Avg } T_{\\text{turn}} = \\frac{10 + 15 + 18}{3} = 14.3', { x: 480, y: 510, size: 28, color: C.blue, visible: false });

        return { title, hdr, jobA, jobB, jobC, barA, barB, barC, ticks, axisLine, calc };
      },
      steps: [
        {
          say: 'First In First Out — the simplest policy. Jobs run in arrival order, no preemption. Here are three jobs, all arriving at time zero.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.hdr.fadeIn(), o.jobA.fadeIn(), o.jobB.fadeIn(), o.jobC.fadeIn());
          },
        },
        {
          say: 'A runs first for 10 units, then B for 5, then C for 3. Here is the Gantt chart.',
          do: async (s, o) => {
            await o.axisLine.draw();
            await showBars(s, [o.barA, o.barB, o.barC]);
            await showAxis(s, o.ticks);
          },
        },
        {
          say: 'A finishes at 10, B at 15, C at 18. All arrived at zero, so the average turnaround is 10 plus 15 plus 18 over 3, which is 14.3. That is not great — B and C waited a long time behind A.',
          do: async (s, o) => {
            await o.calc.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'convoy',
      title: 'The convoy effect',
      scene(s) {
        const title = s.text('Convoy Effect', { x: 480, y: 30, size: 36, color: C.red, visible: false });

        const hdr = s.text('Job    Arrival   Burst', { font: 'mono', x: 480, y: 80, size: 24, color: C.muted, visible: false });
        const jobA = s.text(' A        0       100', { font: 'mono', x: 480, y: 110, size: 24, color: C.blue, visible: false });
        const jobB = s.text(' B        0         1', { font: 'mono', x: 480, y: 140, size: 24, color: C.red, visible: false });
        const jobC = s.text(' C        0         1', { font: 'mono', x: 480, y: 170, size: 24, color: C.teal, visible: false });

        // Gantt: scale down — 7px per unit, origin x=80
        const sc = 7; const ox = 80;
        const barA = ganttBar(s, ox, 100 * sc, 'A', C.blue);
        const barB = ganttBar(s, ox + 100 * sc, 1 * sc, 'B', C.red);
        const barC = ganttBar(s, ox + 101 * sc, 1 * sc, 'C', C.teal);
        const ticks = axisTicks(s, [[ox, 0], [ox + 100 * sc, 100], [ox + 101 * sc, 101], [ox + 102 * sc, 102]]);
        const axisLine = s.arrow(ox - 10, AXIS_Y, ox + 104 * sc, AXIS_Y, { color: C.muted, width: 2, visible: false });

        const calc = s.tex('\\text{Avg } T_{\\text{turn}} = \\frac{100 + 101 + 102}{3} \\approx 101', { x: 480, y: 490, size: 28, color: C.red, visible: false });

        const aside = s.text('Short jobs are stuck behind\nthe long one — a convoy.\nThis is the fundamental\nproblem with FIFO.', { x: 50, y: 240, size: 24, width: 240, color: C.muted, ...L, visible: false });

        return { title, hdr, jobA, jobB, jobC, barA, barB, barC, ticks, axisLine, calc, aside };
      },
      steps: [
        {
          say: 'Now consider a worst case. A has burst 100, while B and C each need just 1 unit. All arrive at time zero.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.hdr.fadeIn(), o.jobA.fadeIn(), o.jobB.fadeIn(), o.jobC.fadeIn());
          },
        },
        {
          say: 'Under FIFO, A hogs the CPU for 100 units. B and C sit in the queue the entire time.',
          do: async (s, o) => {
            await o.axisLine.draw();
            await showBars(s, [o.barA, o.barB, o.barC]);
            await showAxis(s, o.ticks);
          },
        },
        {
          say: 'Average turnaround is about 101. B and C finish almost instantly once they run, but they waited 100 units for A. This is the convoy effect — short jobs stuck behind a long one.',
          do: async (s, o) => {
            await s.all(o.calc.fadeIn(), o.aside.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'try-fifo',
      kind: 'try',
      title: 'Compute FIFO turnaround',
      say: 'Your turn.',
      prompt: 'Three jobs arrive at time 0 under FIFO scheduling:\n- P (burst = 8)\n- Q (burst = 4)\n- R (burst = 2)\n\nThey run in order P → Q → R. What is the average turnaround time?',
      answer: { type: 'choice', value: 'B' },
      choices: [
        { id: 'A', label: '4.67',  why: 'That would be the average burst time, not turnaround. Each job must wait for all previous jobs to finish.' },
        { id: 'B', label: '10.67', why: 'Correct. P finishes at 8, Q at 12, R at 14. Average = (8 + 12 + 14) / 3 = 34 / 3 ≈ 10.67.' },
        { id: 'C', label: '8.00',  why: 'That is only P\'s turnaround. You need to include Q and R as well.' },
        { id: 'D', label: '14.00', why: 'That is R\'s turnaround (the last job). The average is lower.' },
      ],
      hint: 'P runs 0–8, Q runs 8–12, R runs 12–14. Average those completion times (all arrived at 0).',
      solution: [
        'Under FIFO, P runs first (0–8), then Q (8–12), then R (12–14).',
        'Turnaround = completion − arrival. Since all arrive at 0: P = 8, Q = 12, R = 14.',
        'Average = (8 + 12 + 14) / 3 = **10.67**.',
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'sjf',
      title: 'Shortest Job First (SJF)',
      scene(s) {
        const title = s.text('SJF — Shortest Job First', { x: 480, y: 30, size: 36, color: C.green, visible: false });

        const hdr = s.text('Job    Arrival   Burst', { font: 'mono', x: 480, y: 80, size: 24, color: C.muted, visible: false });
        const jobA = s.text(' A        0        10', { font: 'mono', x: 480, y: 110, size: 24, color: C.blue, visible: false });
        const jobB = s.text(' B        0         5', { font: 'mono', x: 480, y: 140, size: 24, color: C.red, visible: false });
        const jobC = s.text(' C        0         3', { font: 'mono', x: 480, y: 170, size: 24, color: C.teal, visible: false });

        // SJF order: C(3) | B(5) | A(10)
        const sc = 40; const ox = 100;
        const barC = ganttBar(s, ox, 3 * sc, 'C', C.teal);
        const barB = ganttBar(s, ox + 3 * sc, 5 * sc, 'B', C.red);
        const barA = ganttBar(s, ox + 8 * sc, 10 * sc, 'A', C.blue);
        const ticks = axisTicks(s, [[ox, 0], [ox + 3 * sc, 3], [ox + 8 * sc, 8], [ox + 18 * sc, 18]]);
        const axisLine = s.arrow(ox - 10, AXIS_Y, ox + 19 * sc, AXIS_Y, { color: C.muted, width: 2, visible: false });

        const calc = s.tex('\\text{Avg } T_{\\text{turn}} = \\frac{3 + 8 + 18}{3} = 9.67', { x: 480, y: 510, size: 28, color: C.green, visible: false });

        const vs = s.text('FIFO was 14.3 — SJF saves 33%!', { x: 480, y: 555, size: 22, color: C.muted, visible: false });

        return { title, hdr, jobA, jobB, jobC, barC, barB, barA, ticks, axisLine, calc, vs };
      },
      steps: [
        {
          say: 'SJF runs the shortest job first. Same three jobs as before, but now we reorder: C first with burst 3, then B with 5, then A with 10.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.hdr.fadeIn(), o.jobA.fadeIn(), o.jobB.fadeIn(), o.jobC.fadeIn());
          },
        },
        {
          say: 'The Gantt chart: C runs 0 to 3, B runs 3 to 8, A runs 8 to 18.',
          do: async (s, o) => {
            await o.axisLine.draw();
            await showBars(s, [o.barC, o.barB, o.barA]);
            await showAxis(s, o.ticks);
          },
        },
        {
          say: 'C finishes at 3, B at 8, A at 18. Average turnaround is 3 plus 8 plus 18 over 3, which is 9.67. Down from 14.3 under FIFO — a 33 percent improvement. SJF is provably optimal for non-preemptive scheduling when all jobs arrive together.',
          do: async (s, o) => {
            await s.all(o.calc.fadeIn(), o.vs.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'stcf',
      title: 'STCF — preemptive SJF',
      scene(s) {
        const title = s.text('STCF (Shortest Time-to-Completion First)', { x: 480, y: 30, size: 32, color: C.purple, visible: false });

        const hdr = s.text('Job   Arrival   Burst', { font: 'mono', x: 480, y: 76, size: 22, color: C.muted, visible: false });
        const jobA = s.text(' A       0       10', { font: 'mono', x: 480, y: 102, size: 22, color: C.blue, visible: false });
        const jobB = s.text(' B       2        4', { font: 'mono', x: 480, y: 128, size: 22, color: C.red, visible: false });
        const jobC = s.text(' C       4        2', { font: 'mono', x: 480, y: 154, size: 22, color: C.teal, visible: false });

        // STCF order: A(0-2) | B(2-6) | C(6-8) | A(8-18)
        const sc = 38; const ox = 80;
        const barA1 = ganttBar(s, ox, 2 * sc, 'A', C.blue);                // 0–2
        const barB  = ganttBar(s, ox + 2 * sc, 4 * sc, 'B', C.red);        // 2–6
        const barC  = ganttBar(s, ox + 6 * sc, 2 * sc, 'C', C.teal);       // 6–8
        const barA2 = ganttBar(s, ox + 8 * sc, 10 * sc, 'A', C.blue);      // 8–18
        const ticks = axisTicks(s, [
          [ox, 0], [ox + 2 * sc, 2], [ox + 6 * sc, 6],
          [ox + 8 * sc, 8], [ox + 18 * sc, 18],
        ]);
        const axisLine = s.arrow(ox - 10, AXIS_Y, ox + 19 * sc, AXIS_Y, { color: C.muted, width: 2, visible: false });

        // preempt annotation
        const preempt = s.text('preempt!', { x: ox + 2 * sc, y: BAR_Y - 20, size: 18, color: C.yellow, visible: false });

        // A: 18-0=18, B: 6-2=4, C: 8-4=4  → avg = 26/3 ≈ 8.67
        const calc = s.tex('\\text{Avg } T_{\\text{turn}} = \\frac{(18{-}0)+(6{-}2)+(8{-}4)}{3} = \\frac{26}{3} \\approx 8.67', { x: 480, y: 510, size: 26, color: C.purple, visible: false });

        return { title, hdr, jobA, jobB, jobC, barA1, barB, barC, barA2, ticks, axisLine, preempt, calc };
      },
      steps: [
        {
          say: 'What if jobs arrive at different times? SJF cannot preempt, so a long early job blocks everything. STCF — Shortest Time-to-Completion First — adds preemption. Here A arrives at 0 with burst 10, B at time 2 with burst 4, and C at time 4 with burst 2.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.hdr.fadeIn(), o.jobA.fadeIn(), o.jobB.fadeIn(), o.jobC.fadeIn());
          },
        },
        {
          say: 'A starts at 0. At time 2, B arrives with 4 units remaining — less than A\'s 8. STCF preempts A and runs B. At time 4, C arrives with 2 units — less than B\'s 2 remaining. It is a tie, so B keeps running. C runs at 6, then A resumes at 8.',
          do: async (s, o) => {
            await o.axisLine.draw();
            await showBars(s, [o.barA1]);
            await o.preempt.fadeIn();
            await showBars(s, [o.barB, o.barC, o.barA2]);
            await showAxis(s, o.ticks);
          },
        },
        {
          say: 'Turnaround for A is 18 minus 0, that is 18. B is 6 minus 2, which is 4. C is 8 minus 4, which is 4. Average: 26 over 3 is about 8.67 — better than non-preemptive SJF on staggered arrivals.',
          do: async (s, o) => {
            await o.calc.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'blanks-policies',
      kind: 'blanks',
      title: 'Fill in: scheduling policies',
      say: 'Fill in the blanks.',
      prompt: 'Complete these sentences about scheduling policies.',
      lines: [
        [{ tex: '\\text{FIFO suffers from the } \\blank{effect} \\text{ effect.}', blanks: { effect: { answer: { type: 'text', accept: ['convoy', 'Convoy', 'convoy effect'] }, width: 4, hint: 'Short jobs stuck behind a long one...' } } }],
        [{ tex: '\\text{SJF is optimal for } \\blank{opt} \\text{ scheduling.}', blanks: { opt: { answer: { type: 'text', accept: ['non-preemptive', 'nonpreemptive', 'non preemptive'] }, width: 5, hint: 'SJF never interrupts a running job.' } } }],
        [{ tex: '\\text{STCF is the } \\blank{version} \\text{ version of SJF.}', blanks: { version: { answer: { type: 'text', accept: ['preemptive', 'Preemptive'] }, width: 5, hint: 'STCF can interrupt the running job when a shorter one arrives.' } } }],
      ],
      solution: [
        'FIFO suffers from the **convoy** effect: short jobs queue behind long ones.',
        'SJF is optimal for **non-preemptive** scheduling (all jobs present at start).',
        'STCF is the **preemptive** version of SJF — it can interrupt the CPU-holder when a shorter job arrives.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'round-robin',
      title: 'Round Robin',
      scene(s) {
        const title = s.text('Round Robin (quantum = 2)', { x: 480, y: 30, size: 36, color: C.green, visible: false });

        const hdr = s.text('Job    Arrival   Burst', { font: 'mono', x: 480, y: 76, size: 22, color: C.muted, visible: false });
        const jobA = s.text(' A        0         6', { font: 'mono', x: 480, y: 102, size: 22, color: C.blue, visible: false });
        const jobB = s.text(' B        0         4', { font: 'mono', x: 480, y: 128, size: 22, color: C.red, visible: false });
        const jobC = s.text(' C        0         2', { font: 'mono', x: 480, y: 154, size: 22, color: C.teal, visible: false });

        // RR q=2: A(0-2)|B(2-4)|C(4-6)|A(6-8)|B(8-10)|A(10-12)
        const sc = 60; const ox = 80;
        const bars = [
          ganttBar(s, ox,          2 * sc, 'A', C.blue),  // 0–2
          ganttBar(s, ox + 2 * sc, 2 * sc, 'B', C.red),   // 2–4
          ganttBar(s, ox + 4 * sc, 2 * sc, 'C', C.teal),  // 4–6
          ganttBar(s, ox + 6 * sc, 2 * sc, 'A', C.blue),  // 6–8
          ganttBar(s, ox + 8 * sc, 2 * sc, 'B', C.red),   // 8–10
          ganttBar(s, ox + 10 * sc, 2 * sc, 'A', C.blue), // 10–12
        ];
        const ticks = axisTicks(s, [
          [ox, 0], [ox + 2 * sc, 2], [ox + 4 * sc, 4], [ox + 6 * sc, 6],
          [ox + 8 * sc, 8], [ox + 10 * sc, 10], [ox + 12 * sc, 12],
        ]);
        const axisLine = s.arrow(ox - 10, AXIS_Y, ox + 13 * sc, AXIS_Y, { color: C.muted, width: 2, visible: false });

        // Turnaround: A finishes 12 → 12, B finishes 10 → 10, C finishes 6 → 6. Avg = 28/3 ≈ 9.33
        const turnCalc = s.tex('\\text{Avg } T_{\\text{turn}} = \\frac{12 + 10 + 6}{3} \\approx 9.33', { x: 300, y: 510, size: 26, color: C.blue, visible: false });

        // Response: A first run 0 → 0, B first run 2 → 2, C first run 4 → 4. Avg = 6/3 = 2
        const respCalc = s.tex('\\text{Avg } T_{\\text{resp}} = \\frac{0 + 2 + 4}{3} = 2.0', { x: 700, y: 510, size: 26, color: C.red, visible: false });

        return { title, hdr, jobA, jobB, jobC, bars, ticks, axisLine, turnCalc, respCalc };
      },
      steps: [
        {
          say: 'Round Robin gives every job a fixed time slice — the quantum. Here the quantum is 2. Three jobs arrive at time zero: A with burst 6, B with 4, C with 2.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.hdr.fadeIn(), o.jobA.fadeIn(), o.jobB.fadeIn(), o.jobC.fadeIn());
          },
        },
        {
          say: 'We cycle through: A gets 2, then B gets 2, then C gets 2 — C finishes. Back to A for 2 more, B for 2 more — B finishes. A gets its last 2.',
          do: async (s, o) => {
            await o.axisLine.draw();
            await showBars(s, o.bars);
            await showAxis(s, o.ticks);
          },
        },
        {
          say: 'Turnaround: A finishes at 12, B at 10, C at 6. Average is about 9.33 — worse than SJF. But response time: A waits 0, B waits 2, C waits 4. Average response is just 2. Round Robin is great for responsiveness, not for turnaround.',
          do: async (s, o) => {
            await s.all(o.turnCalc.fadeIn(), o.respCalc.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'rr-tradeoff',
      title: 'The quantum tradeoff',
      scene(s) {
        const title = s.text('RR Quantum Tradeoff', { x: 480, y: 30, size: 36, color: C.yellow, visible: false });

        // Left side: small quantum
        const smallHdr = s.text('Small quantum', { x: 240, y: 100, size: 28, color: C.green, weight: 'bold', visible: false });
        const smallPro = s.text('✓ Good response time', { x: 240, y: 145, size: 24, color: C.green, visible: false });
        const smallCon = s.text('✗ High context-switch\n   overhead', { x: 240, y: 185, size: 24, color: C.red, visible: false });

        // Right side: large quantum
        const largeHdr = s.text('Large quantum', { x: 720, y: 100, size: 28, color: C.green, weight: 'bold', visible: false });
        const largePro = s.text('✓ Low overhead', { x: 720, y: 145, size: 24, color: C.green, visible: false });
        const largeCon = s.text('✗ Poor response time\n   → approaches FIFO', { x: 720, y: 185, size: 24, color: C.red, visible: false });

        // Spectrum arrow
        const specArrow = s.arrow(100, 300, 860, 300, { color: C.muted, width: 3, visible: false });
        const specLeft = s.text('q → 0', { font: 'mono', x: 100, y: 330, size: 22, color: C.green, visible: false });
        const specRight = s.text('q → ∞', { font: 'mono', x: 860, y: 330, size: 22, color: C.red, visible: false });
        const specMid = s.text('sweet spot', { x: 480, y: 330, size: 22, color: C.yellow, visible: false });

        const note = s.text('Context-switch cost (save/restore registers,\nflush TLB/cache) makes tiny quanta impractical.\nTypical Linux default: 4 ms (CFS granularity).', { x: 480, y: 430, size: 22, width: 500, color: C.muted, visible: false });

        return { title, smallHdr, smallPro, smallCon, largeHdr, largePro, largeCon,
          specArrow, specLeft, specRight, specMid, note };
      },
      steps: [
        {
          say: 'The quantum size is the central tradeoff in Round Robin. A small quantum means every job gets the CPU quickly — great response time.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.smallHdr.fadeIn(), o.smallPro.fadeIn());
          },
        },
        {
          say: 'But each context switch costs time — saving registers, flushing caches. Too small a quantum and the CPU spends more time switching than computing.',
          do: async (s, o) => {
            await o.smallCon.fadeIn();
            await s.all(o.largeHdr.fadeIn(), o.largePro.fadeIn());
          },
        },
        {
          say: 'A large quantum reduces overhead but hurts response. In the extreme, an infinite quantum is just FIFO. The sweet spot depends on workload. Linux CFS uses roughly 4 milliseconds as its default granularity.',
          do: async (s, o) => {
            await o.largeCon.fadeIn();
            await o.specArrow.draw();
            await s.all(o.specLeft.fadeIn(), o.specRight.fadeIn(), o.specMid.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'try-rr',
      kind: 'try',
      title: 'Compute RR response time',
      say: 'Your turn.',
      prompt: 'Three jobs arrive at time 0 under Round Robin with quantum = 3:\n- X (burst = 9)\n- Y (burst = 6)\n- Z (burst = 3)\n\nSchedule: X(0–3), Y(3–6), Z(6–9), X(9–12), Y(12–15), X(15–18).\nWhat is the average **response** time?',
      answer: { type: 'choice', value: 'C' },
      choices: [
        { id: 'A', label: '6.0',  why: 'That would be the average turnaround of the first slices, not the response time.' },
        { id: 'B', label: '0.0',  why: 'Only X has response 0. Y and Z must wait for their first slice.' },
        { id: 'C', label: '3.0',  why: 'Correct. X first runs at 0 (resp = 0), Y at 3 (resp = 3), Z at 6 (resp = 6). Average = (0 + 3 + 6) / 3 = 3.0.' },
        { id: 'D', label: '9.0',  why: 'That is too high — check when each job first gets the CPU, not when it finishes.' },
      ],
      hint: 'Response = first-run − arrival. When does each job first touch the CPU?',
      solution: [
        'X first runs at time 0 → response = 0.',
        'Y first runs at time 3 → response = 3.',
        'Z first runs at time 6 → response = 6.',
        'Average response = (0 + 3 + 6) / 3 = **3.0**.',
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'workout-gantt',
      kind: 'workout',
      title: 'Work it out: SJF with arrivals',
      say: 'Work it out.',
      prompt: 'Four jobs under **non-preemptive SJF**:\n\n| Job | Arrival | Burst |\n|-----|---------|-------|\n| A   | 0       | 7     |\n| B   | 2       | 4     |\n| C   | 4       | 1     |\n| D   | 5       | 3     |\n\nDraw the SJF Gantt chart and compute the average turnaround time. (Remember: SJF is non-preemptive, so the running job finishes before the scheduler picks the next shortest.)',
      answer: { type: 'text', accept: ['7.5', '30/4', '7.5 time units'] },
      hints: [
        'A starts at 0 and runs to 7 (no preemption). At time 7, B, C, and D have all arrived.',
        'At time 7, pick the shortest remaining job: C (burst 1). Then D (burst 3). Then B (burst 4).',
        'Gantt: A(0–7) | C(7–8) | D(8–11) | B(11–15). Compute each turnaround from arrival.',
      ],
      solution: [
        'A is the only job at time 0, so it runs first: **A(0–7)**.',
        'At time 7, jobs B (burst 4), C (burst 1), and D (burst 3) are all waiting. Shortest first: **C(7–8)**, then **D(8–11)**, then **B(11–15)**.',
        'Turnaround: A = 7 − 0 = 7, C = 8 − 4 = 4, D = 11 − 5 = 6, B = 15 − 2 = 13.',
        'Average = (7 + 4 + 6 + 13) / 4 = 30 / 4 = **7.5**.',
      ],
      rubric: [
        { points: 2, test: 'Correct Gantt chart order: A(0–7), C(7–8), D(8–11), B(11–15)' },
        { points: 2, test: 'Correct individual turnaround times accounting for arrival' },
        { points: 1, test: 'Correct average turnaround of 7.5' },
      ],
    },

    // ------------------------------------------------------------ 12
    {
      id: 'comparison',
      title: 'Policy comparison',
      scene(s) {
        const title = s.text('Policy Comparison', { x: 480, y: 30, size: 36, color: C.purple, visible: false });

        // Table header
        const colX = [120, 310, 500, 680, 850];
        const headerY = 100;
        const headers = ['Policy', 'Preemptive?', 'Turnaround', 'Response', 'Problem'].map((h, i) =>
          s.text(h, { x: colX[i], y: headerY, size: 22, color: C.muted, weight: 'bold', visible: false })
        );
        const headerLine = s.rect(60, headerY + 18, 840, 2, { color: C.muted, visible: false });

        // Data rows
        const rowData = [
          ['FIFO',  'No',  'Poor',      'Poor',    'Convoy effect',  C.blue],
          ['SJF',   'No',  'Optimal*',  'Poor',    'Needs burst info', C.green],
          ['STCF',  'Yes', 'Optimal',   'Poor',    'Needs burst info', C.purple],
          ['RR',    'Yes', 'Poor',      'Good',    'High overhead',  C.red],
        ];
        const rows = rowData.map(([pol, pre, turn, resp, prob, color], ri) => {
          const ry = 150 + ri * 50;
          const cells = [pol, pre, turn, resp, prob].map((val, ci) =>
            s.text(val, { x: colX[ci], y: ry, size: 22, color: ci === 0 ? color : C.ink, visible: false })
          );
          return cells;
        });

        const footnote = s.text('*Optimal among non-preemptive when all jobs arrive together.', { x: 480, y: 380, size: 18, color: C.muted, visible: false });

        const insight = s.text('No single policy wins on\nboth turnaround and response.\nThis tension drives every\nreal scheduler design.', { x: 480, y: 480, size: 24, width: 400, color: C.yellow, visible: false });

        return { title, headers, headerLine, rows, footnote, insight };
      },
      steps: [
        {
          say: 'Let us compare all four policies side by side.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(...o.headers.map(h => h.fadeIn()), o.headerLine.fadeIn());
          },
        },
        {
          say: 'FIFO is simple but suffers from the convoy effect — poor turnaround and response. SJF is optimal for non-preemptive turnaround when all jobs arrive together, but response is still bad. STCF adds preemption for even better turnaround, but still poor response.',
          do: async (s, o) => {
            for (let i = 0; i < 3; i++) {
              await s.all(...o.rows[i].map(c => c.fadeIn()));
            }
          },
        },
        {
          say: 'Round Robin wins on response time but sacrifices turnaround. And it incurs context-switch overhead. The key insight: no single policy is best on every metric. This fundamental tradeoff motivates more sophisticated schedulers like MLFQ.',
          do: async (s, o) => {
            await s.all(...o.rows[3].map(c => c.fadeIn()));
            await o.footnote.fadeIn();
            await o.insight.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'explain-tradeoff',
      kind: 'explain',
      title: 'Explain: why no single best policy?',
      say: 'Explain it back.',
      prompt: 'Why is there no single best CPU-scheduling policy? What fundamental tradeoff prevents one algorithm from optimizing both turnaround time and response time simultaneously?',
      points: [
        'Turnaround time is minimized by running short jobs first (SJF/STCF), which means long jobs wait — good aggregate completion but poor individual responsiveness.',
        'Response time is minimized by giving every job frequent short slices (Round Robin), but the constant switching adds overhead and delays each job\'s total completion.',
        'Optimizing turnaround favors running jobs to completion without interruption (non-preemptive, batch-oriented). Optimizing response requires preemption and fair sharing.',
        'Real workloads mix interactive tasks (need low response) and batch tasks (need low turnaround). A scheduler must balance these competing demands — typically with priority levels or feedback (as in MLFQ).',
      ],
    },
  ],
};
