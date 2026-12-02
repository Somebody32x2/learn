/**
 * Lecture · Real-time scheduling (os/PLAN.md). Unit 3: Scheduling.
 * Covers SCHED_FIFO, SCHED_RR, SCHED_DEADLINE; static priorities vs dynamic;
 * earliest-deadline-first (EDF); priority inversion and priority inheritance;
 * RT throttling. Refs: LKD 4, man sched(7); kernel 6.12.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data

const RT_CLASSES = [
  { name: 'SCHED_FIFO', prio: '1–99', rule: 'Runs until it yields or a higher prio wakes', color: C.red },
  { name: 'SCHED_RR', prio: '1–99', rule: 'Like FIFO but with a time quantum (default 100 ms)', color: C.blue },
  { name: 'SCHED_DEADLINE', prio: '-1 (EDF)', rule: 'Earliest deadline first; above FIFO/RR', color: C.green },
];

const TASKS = [
  { name: 'H', prio: 90, color: C.red },
  { name: 'M', prio: 50, color: C.orange },
  { name: 'L', prio: 10, color: C.blue },
];

// ---------------------------------------------------------------- helpers

/** Draw a horizontal timeline bar segment. */
function tlSeg(s, x, y, w, h, color, label, opts = {}) {
  const r = s.rect(x, y - h / 2, w, h, { color, fill: color, opacity: 0.6, radius: 4, ...opts });
  const lbl = s.text(label, { x: x + w / 2, y, size: 16, color: FILL, weight: 700, ...opts });
  return s.group(r, lbl);
}

/** Process box with label. */
function procBox(s, name, color, x, y, w, h, opts = {}) {
  const r = s.rect(x - w / 2, y - h / 2, w, h, { color, fill: color, opacity: 0.18, radius: 8, ...opts });
  const lbl = s.text(name, { x, y: y - 4, size: 22, color, weight: 700, ...opts });
  return s.group(r, lbl);
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'rt-scheduling',
  title: 'Real-time scheduling',
  goals: [
    'Know the three Linux RT policies: SCHED_FIFO, SCHED_RR, SCHED_DEADLINE',
    'Understand static priorities and how RT tasks preempt CFS',
    'Understand earliest-deadline-first scheduling',
    'Recognise priority inversion and how priority inheritance solves it',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'rt-need',
      title: 'Why real-time scheduling?',
      scene(s) {
        const heading = s.text('Why real-time?', { x: 480, y: 40, size: 30, color: C.purple, weight: 700, visible: false });
        const examples = [
          { text: 'Audio playback — buffer underrun in 10 ms = audible glitch', color: C.blue },
          { text: 'Industrial control — valve must close within a hard deadline', color: C.red },
          { text: 'Flight controller — sensor loop every 1 ms, no exceptions', color: C.green },
        ];
        const items = examples.map((e, i) => {
          const y = 130 + i * 70;
          return s.text(`• ${e.text}`, { x: 120, y, size: 24, color: e.color, anchor: [0, 0.5], width: 720, visible: false });
        });
        const point = s.text('CFS optimises throughput and fairness — not latency guarantees.', {
          y: 380, size: 26, color: C.yellow, weight: 600, visible: false,
        });
        const solution = s.text('Linux provides three real-time scheduling policies.', {
          y: 440, size: 26, color: C.muted, visible: false,
        });
        return { heading, items, point, solution };
      },
      steps: [
        {
          say: 'Some workloads have deadlines measured in microseconds. Audio playback, industrial control, flight computers — if the scheduler is even a little late, something breaks.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            await s.all(o.items.map((it, i) => it.fadeIn({ delay: i * 150 })));
          },
        },
        {
          say: 'CFS and EEVDF are designed for fairness and throughput. They make no latency promises. For deadline-critical work, Linux offers three real-time scheduling policies.',
          do: async (s, o) => {
            await o.point.fadeIn();
            await o.solution.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'sched-classes',
      title: 'The scheduling class hierarchy',
      scene(s) {
        const heading = s.text('Scheduling class priority (highest → lowest)', { x: 480, y: 36, size: 26, color: C.muted, weight: 600, visible: false });
        const classes = [
          { name: 'stop_sched_class', desc: 'CPU hotplug / migration', color: C.purple },
          { name: 'dl_sched_class', desc: 'SCHED_DEADLINE (EDF)', color: C.green },
          { name: 'rt_sched_class', desc: 'SCHED_FIFO / SCHED_RR', color: C.red },
          { name: 'fair_sched_class', desc: 'SCHED_NORMAL (CFS/EEVDF)', color: C.blue },
          { name: 'idle_sched_class', desc: 'SCHED_IDLE', color: C.muted },
        ];
        const rows = classes.map((c, i) => {
          const y = 100 + i * 80;
          const bar = s.rect(120, y - 20, 720, 48, { color: c.color, fill: c.color, opacity: 0.12, radius: 8, visible: false });
          const nm = s.text(c.name, { x: 200, y, size: 22, color: c.color, weight: 700, anchor: [0, 0.5], visible: false });
          const desc = s.text(c.desc, { x: 580, y, size: 20, color: C.muted, anchor: [0, 0.5], visible: false });
          return { bar, nm, desc };
        });
        const note = s.text('Each class has its own pick_next_task(). The kernel walks top-down: a runnable DL task always beats RT, RT always beats CFS.', {
          y: 540, size: 22, color: C.muted, width: 720, visible: false,
        });
        return { heading, rows, note };
      },
      steps: [
        {
          say: 'The kernel organises schedulers into a strict class hierarchy. At the top, the stop class handles CPU hotplug. Below it, the deadline class. Then real-time. Then the fair class we studied — CFS. At the bottom, idle.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            for (const row of o.rows) {
              await s.all(row.bar.fadeIn(), row.nm.fadeIn(), row.desc.fadeIn());
            }
          },
        },
        {
          say: 'The kernel walks the chain from top to bottom. If the deadline class has a runnable task, it wins. Otherwise, check real-time. Only if nothing is runnable in either does CFS get to pick.',
          do: async (s, o) => {
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'fifo-rr',
      title: 'SCHED_FIFO and SCHED_RR',
      scene(s) {
        const heading = s.text('SCHED_FIFO vs SCHED_RR', { x: 480, y: 30, size: 28, color: C.red, weight: 700, visible: false });

        // Timeline: FIFO — H runs until done, then M, then L
        const fifoLbl = s.text('FIFO', { x: 60, y: 120, size: 22, color: C.muted, weight: 600, visible: false });
        const fifoAxis = s.line(100, 140, 900, 140, { color: C.muted, width: 1, visible: false });
        const fifoH = tlSeg(s, 100, 120, 320, 30, C.red, 'H (prio 90)', { visible: false });
        const fifoM = tlSeg(s, 420, 120, 240, 30, C.orange, 'M (prio 50)', { visible: false });
        const fifoL = tlSeg(s, 660, 120, 180, 30, C.blue, 'L (prio 10)', { visible: false });

        // Timeline: RR — two prio-50 tasks round-robin
        const rrLbl = s.text('RR', { x: 60, y: 240, size: 22, color: C.muted, weight: 600, visible: false });
        const rrAxis = s.line(100, 260, 900, 260, { color: C.muted, width: 1, visible: false });
        const rrSegs = [];
        const rrNames = ['A', 'B', 'A', 'B', 'A', 'B'];
        const rrColors = [C.blue, C.teal, C.blue, C.teal, C.blue, C.teal];
        const segW = 120;
        for (let i = 0; i < 6; i++) {
          rrSegs.push(tlSeg(s, 100 + i * segW + i * 8, 240, segW, 30, rrColors[i], rrNames[i], { visible: false }));
        }

        const fifoNote = s.text('FIFO: highest priority runs until it blocks, yields, or is preempted by an even higher priority.', {
          x: 480, y: 340, size: 22, color: C.red, width: 720, visible: false,
        });
        const rrNote = s.text('RR: same as FIFO, but equal-priority tasks share a time quantum (default 100 ms).', {
          x: 480, y: 400, size: 22, color: C.blue, width: 720, visible: false,
        });
        const code = s.code('struct sched_param sp = { .sched_priority = 90 };\nsched_setscheduler(pid, SCHED_FIFO, &sp);', {
          lang: 'c', x: 480, y: 500, size: 18, visible: false,
        });
        return { heading, fifoLbl, fifoAxis, fifoH, fifoM, fifoL, rrLbl, rrAxis, rrSegs, fifoNote, rrNote, code };
      },
      steps: [
        {
          say: '`SCHED_FIFO`{sched fifo}. The highest static priority wins. Here, H at priority 90 runs until it finishes. Only then does M at 50 run. Then L at 10. No time-slicing — if H never yields, nothing lower ever runs.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            await s.all(o.fifoLbl.fadeIn(), o.fifoAxis.fadeIn());
            await o.fifoH.fadeIn({ shift: [-20, 0] });
            await o.fifoM.fadeIn({ shift: [-20, 0] });
            await o.fifoL.fadeIn({ shift: [-20, 0] });
            await o.fifoNote.fadeIn();
          },
        },
        {
          say: '`SCHED_RR`{sched round-robin} adds a time quantum, defaulting to 100 milliseconds. Tasks at the same priority take turns. But a higher priority still preempts instantly.',
          do: async (s, o) => {
            await s.all(o.rrLbl.fadeIn(), o.rrAxis.fadeIn());
            await s.all(o.rrSegs.map((seg, i) => seg.fadeIn({ shift: [-10, 0], delay: i * 100 })));
            await o.rrNote.fadeIn();
          },
        },
        {
          say: 'You set the policy with `sched_setscheduler`{sched set scheduler}. The priority range is 1 to 99 — higher number means higher priority. Only privileged processes can use these policies.',
          do: async (s, o) => {
            await o.code.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-preempt',
      kind: 'try',
      title: 'Which task runs?',
      say: 'Your turn.',
      prompt: 'Three RT tasks: A (SCHED_FIFO, prio 80), B (SCHED_RR, prio 80), C (SCHED_FIFO, prio 50). All runnable. Which runs first?',
      answer: { type: 'choice', value: 'ab' },
      choices: [
        { id: 'a-fifo', label: 'A, because FIFO beats RR', why: 'FIFO and RR at the same priority share the same queue — FIFO does not outrank RR.' },
        { id: 'ab', label: 'A or B — same priority, FIFO and RR share the top', why: 'Correct. Both have priority 80; which runs first depends on queue order. C must wait.' },
        { id: 'c-first', label: 'C, because it was queued first', why: 'Priority always wins. C at 50 cannot run while 80-priority tasks are runnable.' },
      ],
      hint: 'Priority is the first tie-breaker. SCHED_FIFO and SCHED_RR at the same priority share the same run queue.',
      solution: [
        'Both A and B have priority 80, the highest. SCHED_FIFO and SCHED_RR coexist in the same priority queue.',
        'Which of A or B runs first depends on queue order. C at priority 50 must wait.',
        'Once A (FIFO) runs, it keeps the CPU until it blocks or yields. When B gets the CPU, its 100 ms quantum applies.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'deadline-sched',
      title: 'SCHED_DEADLINE',
      scene(s) {
        const heading = s.text('SCHED_DEADLINE: CBS + EDF', { x: 480, y: 36, size: 28, color: C.green, weight: 700, visible: false });

        const params = [
          { label: 'runtime', desc: 'max CPU time per period', color: C.green },
          { label: 'deadline', desc: 'must finish by this offset from period start', color: C.red },
          { label: 'period', desc: 'recurrence interval', color: C.blue },
        ];
        const pItems = params.map((p, i) => {
          const y = 110 + i * 60;
          const lbl = s.text(p.label, { x: 160, y, size: 24, color: p.color, weight: 700, anchor: [0, 0.5], visible: false });
          const desc = s.text(p.desc, { x: 320, y, size: 22, color: C.muted, anchor: [0, 0.5], visible: false });
          return s.group(lbl, desc);
        });

        // Visual: period bar with runtime shaded and deadline marker
        const periodBar = s.rect(140, 310, 680, 40, { color: C.blue, fill: C.blue, opacity: 0.1, radius: 6, visible: false });
        const runtimeBar = s.rect(140, 310, 200, 40, { color: C.green, fill: C.green, opacity: 0.5, radius: 6, visible: false });
        const dlMark = s.line(500, 300, 500, 360, { color: C.red, width: 3, visible: false });
        const dlLbl = s.text('deadline', { x: 500, y: 375, size: 18, color: C.red, visible: false });
        const perLbl = s.text('period', { x: 480, y: 290, size: 18, color: C.blue, visible: false });
        const rtLbl = s.text('runtime', { x: 240, y: 325, size: 18, color: FILL, weight: 600, visible: false });

        const code = s.code('struct sched_attr attr = {\n  .sched_policy   = SCHED_DEADLINE,\n  .sched_runtime  =  5000000,  // 5 ms\n  .sched_deadline = 10000000,  // 10 ms\n  .sched_period   = 20000000,  // 20 ms\n};\nsched_setattr(0, &attr, 0);', {
          lang: 'c', x: 480, y: 490, size: 16, visible: false,
        });
        const note = s.text('SCHED_DEADLINE beats everything except stop. No priority number — the earliest deadline wins.', {
          y: 560, size: 20, color: C.muted, width: 720, visible: false,
        });
        return { heading, pItems, periodBar, runtimeBar, dlMark, dlLbl, perLbl, rtLbl, code, note };
      },
      steps: [
        {
          say: '`SCHED_DEADLINE`{sched deadline} uses a completely different model. Instead of a static priority, each task declares three parameters: runtime, deadline, and period.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            await s.all(o.pItems.map((p, i) => p.fadeIn({ delay: i * 150 })));
          },
        },
        {
          say: 'Here is one period. The green bar is the runtime — how much CPU the task needs. The red line is the deadline — when it must finish. The blue box is the full period before the cycle repeats.',
          do: async (s, o) => {
            await s.all(o.periodBar.fadeIn(), o.perLbl.fadeIn());
            await s.all(o.runtimeBar.fadeIn(), o.rtLbl.fadeIn());
            await s.all(o.dlMark.draw(), o.dlLbl.fadeIn());
          },
        },
        {
          say: 'You set it with `sched_setattr`{sched set attr}. The kernel uses Constant Bandwidth Server plus Earliest Deadline First. No priority numbers — the task whose deadline is soonest runs first. And it beats every FIFO and RR task.',
          do: async (s, o) => {
            await o.code.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'edf-example',
      title: 'Earliest deadline first in action',
      scene(s) {
        const heading = s.text('EDF: two deadline tasks', { x: 480, y: 30, size: 28, color: C.green, weight: 700, visible: false });

        // Task A: runtime 2, deadline 5, period 5
        // Task B: runtime 3, deadline 8, period 8
        const aLbl = s.text('A: rt=2 dl=5 per=5', { x: 160, y: 70, size: 20, color: C.blue, anchor: [0, 0.5], visible: false });
        const bLbl = s.text('B: rt=3 dl=8 per=8', { x: 160, y: 95, size: 20, color: C.red, anchor: [0, 0.5], visible: false });

        const axis = s.line(80, 200, 900, 200, { color: C.muted, width: 1, visible: false });
        // Time ticks
        const ticks = [];
        for (let t = 0; t <= 16; t++) {
          const x = 80 + t * 50;
          ticks.push(s.text(String(t), { x, y: 215, size: 14, color: C.muted, visible: false }));
        }

        // Schedule: 0-2 A, 2-5 B, 5-7 A, 7-8 B(remaining), ...
        // Period 1: A deadline=5, B deadline=8 → A first
        // A runs 0-2 (done), B runs 2-5 (3ms done)
        // Period 2: A deadline=10, B still has dl=8 for first period... 
        // Simplified: A@0-2, B@2-5, A@5-7, B@7-8
        const segs = [
          { x: 80, w: 100, y: 170, color: C.blue, label: 'A' },   // 0-2
          { x: 180, w: 150, y: 170, color: C.red, label: 'B' },   // 2-5
          { x: 330, w: 100, y: 170, color: C.blue, label: 'A' },  // 5-7
          { x: 430, w: 50, y: 170, color: C.red, label: 'B' },    // 7-8
          { x: 530, w: 100, y: 170, color: C.blue, label: 'A' },  // 10-12
          { x: 630, w: 100, y: 170, color: C.red, label: 'B' },   // 12-14 (partial)
        ];
        const bars = segs.map((sg) =>
          tlSeg(s, sg.x, sg.y, sg.w, 30, sg.color, sg.label, { visible: false }),
        );

        // Deadline markers
        const dlMarkers = [
          { x: 80 + 5 * 50, label: 'A dl', color: C.blue },   // t=5
          { x: 80 + 8 * 50, label: 'B dl', color: C.red },    // t=8
          { x: 80 + 10 * 50, label: 'A dl', color: C.blue },  // t=10
        ];
        const dls = dlMarkers.map((m) => {
          const mark = s.line(m.x, 150, m.x, 210, { color: m.color, width: 2, dash: [4, 4], visible: false });
          const lbl = s.text(m.label, { x: m.x, y: 230, size: 14, color: m.color, visible: false });
          return s.group(mark, lbl);
        });

        const note = s.text('At every scheduling point, the task with the earliest absolute deadline runs next.', {
          y: 300, size: 22, color: C.muted, width: 720, visible: false,
        });
        const util = s.text('$U = 2/5 + 3/8 = 0.775 \\leq 1${utilization is 0.775, under 1}  — schedulable!', {
          y: 360, size: 24, color: C.green, visible: false,
        });
        return { heading, aLbl, bLbl, axis, ticks, bars, dls, note, util };
      },
      steps: [
        {
          say: 'Two deadline tasks. A needs 2 milliseconds every 5. B needs 3 every 8. At time zero, A\'s deadline is 5, B\'s is 8. A is earlier, so A runs first.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            await s.all(o.aLbl.fadeIn(), o.bLbl.fadeIn());
            await s.all(o.axis.fadeIn(), ...o.ticks.map((t, i) => t.fadeIn({ delay: i * 30 })));
            await o.bars[0].fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'A finishes at time 2. Now B runs and uses its 3 milliseconds. At time 5, A\'s next period starts with deadline 10. B\'s first deadline is still 8 — so B keeps priority.',
          do: async (s, o) => {
            await o.bars[1].fadeIn({ shift: [-10, 0] });
            await s.all(o.dls[0].fadeIn(), o.dls[1].fadeIn());
            await o.bars[2].fadeIn({ shift: [-10, 0] });
            await o.bars[3].fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'The pattern repeats. As long as the total utilization — runtime over period summed across tasks — stays at or below one, EDF guarantees every deadline is met.',
          do: async (s, o) => {
            await s.all(o.bars.slice(4).map((b, i) => b.fadeIn({ shift: [-10, 0], delay: i * 100 })));
            await s.all(o.dls[2].fadeIn());
            await o.note.fadeIn();
            await o.util.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-rt',
      kind: 'blanks',
      title: 'Fill in the RT blanks',
    say: 'Fill in the blanks.',
      prompt: 'Complete these sentences about Linux real-time scheduling.',
      lines: [
      ["SCHED_FIFO has ", { id: "b1", answer: { type: "text", value: "static", accept: ["static"] }, width: 4 }, " priorities (1–99)."],
      ["SCHED_DEADLINE uses the ", { id: "b2", answer: { type: "text", value: "EDF", accept: ["EDF","earliest deadline first"] }, width: 3 }, " algorithm."],
      ["If total utilization exceeds ", { id: "b3", answer: { type: "text", value: "1", accept: ["1","100%"] }, width: 2 }, ", admission is denied."],
    ],
      solution: [
        '1 to 99',
        'time quantum',
        'earliest deadline',
        'FIFO (or RR)',
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'priority-inversion',
      title: 'Priority inversion',
      scene(s) {
        const heading = s.text('Priority Inversion', { x: 480, y: 30, size: 28, color: C.yellow, weight: 700, visible: false });

        // Three tasks: H (high), M (medium), L (low)
        const tLbls = TASKS.map((t, i) => {
          const y = 90 + i * 36;
          return s.text(`${t.name}  (prio ${t.prio})`, { x: 100, y, size: 20, color: t.color, anchor: [0, 0.5], visible: false });
        });

        const axis = s.line(80, 250, 900, 250, { color: C.muted, width: 1, visible: false });

        // Timeline showing the inversion:
        // L grabs lock, runs 0-2
        // H wakes at t=2, needs lock, blocks
        // M runs 2-7 (preempts L since M>L and M doesn't need lock)
        // L resumes 7-9, releases lock
        // H finally runs 9-...
        const segs = [
          { x: 80, w: 100, color: C.blue, label: 'L 🔒' },     // 0-2 L holds lock
          { x: 180, w: 250, color: C.orange, label: 'M' },       // 2-7 M preempts L
          { x: 430, w: 100, color: C.blue, label: 'L 🔓' },     // 7-9 L finishes, releases
          { x: 530, w: 160, color: C.red, label: 'H' },          // 9-... H finally runs
        ];
        const bars = segs.map((sg) =>
          tlSeg(s, sg.x, 225, sg.w, 30, sg.color, sg.label, { visible: false }),
        );

        const hWake = s.line(180, 210, 180, 260, { color: C.red, width: 2, dash: [4, 4], visible: false });
        const hWakeLbl = s.text('H wakes, needs lock', { x: 180, y: 198, size: 16, color: C.red, visible: false });

        const problem = s.text('H is the highest priority but waits for L. M — which has nothing to do with the lock — delays H even further!', {
          y: 320, size: 22, color: C.yellow, width: 720, visible: false,
        });

        const mars = s.text('Mars Pathfinder (1997): priority inversion caused the spacecraft\'s computer to reset repeatedly. Fixed by enabling priority inheritance in VxWorks.', {
          y: 410, size: 20, color: C.muted, width: 720, visible: false,
        });
        return { heading, tLbls, axis, bars, hWake, hWakeLbl, problem, mars };
      },
      steps: [
        {
          say: 'Here is the nightmare scenario for real-time systems. Three tasks: H at priority 90, M at 50, L at 10. L grabs a mutex and starts running.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            await s.all(o.tLbls.map((l, i) => l.fadeIn({ delay: i * 100 })));
            await o.axis.fadeIn();
            await o.bars[0].fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Now H wakes up. It needs the same lock. It cannot proceed, so it blocks. Meanwhile, M wakes up. M does not need the lock and has higher priority than L — so M preempts L and runs for ages.',
          do: async (s, o) => {
            await s.all(o.hWake.draw(), o.hWakeLbl.fadeIn());
            await o.bars[1].fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'The result: H — the highest priority task — is stuck waiting while M runs. M has nothing to do with the lock, yet it blocks H indirectly. This is priority inversion.',
          do: async (s, o) => {
            await o.bars[2].fadeIn({ shift: [-10, 0] });
            await o.bars[3].fadeIn({ shift: [-10, 0] });
            await o.problem.fadeIn();
          },
        },
        {
          say: 'This is not theoretical. In 1997, the Mars Pathfinder spacecraft kept resetting because of exactly this bug. NASA engineers patched it by enabling priority inheritance in the VxWorks operating system — remotely, from Earth.',
          do: async (s, o) => {
            await o.mars.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'priority-inheritance',
      title: 'Priority inheritance',
      scene(s) {
        const heading = s.text('Priority Inheritance Protocol', { x: 480, y: 30, size: 28, color: C.green, weight: 700, visible: false });

        const axis = s.line(80, 200, 900, 200, { color: C.muted, width: 1, visible: false });

        // Without PI (top row)
        const woLbl = s.text('Without PI:', { x: 60, y: 140, size: 18, color: C.muted, weight: 600, anchor: [0, 0.5], visible: false });
        const woSegs = [
          tlSeg(s, 100, 140, 80, 24, C.blue, 'L🔒', { visible: false }),
          tlSeg(s, 180, 140, 240, 24, C.orange, 'M', { visible: false }),
          tlSeg(s, 420, 140, 80, 24, C.blue, 'L🔓', { visible: false }),
          tlSeg(s, 500, 140, 140, 24, C.red, 'H', { visible: false }),
        ];

        // With PI (bottom row)
        const wLbl = s.text('With PI:', { x: 60, y: 260, size: 18, color: C.green, weight: 600, anchor: [0, 0.5], visible: false });
        const wSegs = [
          tlSeg(s, 100, 260, 80, 24, C.blue, 'L🔒', { visible: false }),
          tlSeg(s, 180, 260, 80, 24, C.purple, 'L↑90', { visible: false }),  // boosted
          tlSeg(s, 260, 260, 140, 24, C.red, 'H', { visible: false }),
          tlSeg(s, 400, 260, 160, 24, C.orange, 'M', { visible: false }),
          tlSeg(s, 560, 260, 80, 24, C.blue, 'L', { visible: false }),
        ];

        const hWake = s.line(180, 125, 180, 275, { color: C.red, width: 2, dash: [4, 4], visible: false });
        const hLbl = s.text('H wakes', { x: 180, y: 115, size: 16, color: C.red, visible: false });

        const explanation = s.text('When H blocks on L\'s mutex, the kernel temporarily boosts L to H\'s priority. M can no longer preempt L. L finishes quickly, releases the lock, and H runs.', {
          y: 340, size: 22, color: C.muted, width: 720, visible: false,
        });
        const code = s.code('pthread_mutexattr_setprotocol(&attr,\n    PTHREAD_PRIO_INHERIT);', {
          lang: 'c', x: 480, y: 450, size: 18, visible: false,
        });
        const note = s.text('Linux RT mutexes (rt_mutex) implement PI by default. User-space: set PTHREAD_PRIO_INHERIT on the mutex.', {
          y: 530, size: 20, color: C.green, width: 720, visible: false,
        });
        return { heading, axis, woLbl, woSegs, wLbl, wSegs, hWake, hLbl, explanation, code, note };
      },
      steps: [
        {
          say: 'Here is the same scenario side by side. Without priority inheritance on top: H wakes, L gets preempted by M, H waits a long time.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            await s.all(o.axis.fadeIn(), o.hWake.draw(), o.hLbl.fadeIn());
            await o.woLbl.fadeIn();
            await s.all(o.woSegs.map((seg, i) => seg.fadeIn({ shift: [-10, 0], delay: i * 120 })));
          },
        },
        {
          say: 'With priority inheritance on the bottom: when H blocks on L\'s mutex, the kernel boosts L to priority 90. Now M cannot preempt L. L finishes quickly, releases the lock, and H runs almost immediately.',
          do: async (s, o) => {
            await o.wLbl.fadeIn();
            await s.all(o.wSegs.map((seg, i) => seg.fadeIn({ shift: [-10, 0], delay: i * 120 })));
            await o.explanation.fadeIn();
          },
        },
        {
          say: 'In the kernel, `rt_mutex`{R T mutex} implements priority inheritance automatically. In user space, you set `PTHREAD_PRIO_INHERIT`{pthread prio inherit} on the mutex attributes.',
          do: async (s, o) => {
            await o.code.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 10 ------------------------------------------------------------------------------------------------
    {
      id: 'rt-throttling',
      title: 'RT throttling',
      scene(s) {
        const heading = s.text('RT Throttling: protecting the system', { x: 480, y: 36, size: 28, color: C.purple, weight: 700, visible: false });

        const problem = s.text('Problem: a runaway SCHED_FIFO task starves everything — including your shell.', {
          y: 100, size: 24, color: C.red, width: 720, visible: false,
        });

        const params = [
          { file: '/proc/sys/kernel/sched_rt_period_us', val: '1000000 (1 s)', color: C.blue },
          { file: '/proc/sys/kernel/sched_rt_runtime_us', val: '950000 (950 ms)', color: C.green },
        ];
        const pItems = params.map((p, i) => {
          const y = 190 + i * 60;
          const f = s.text(p.file, { x: 140, y, size: 18, color: p.color, anchor: [0, 0.5], weight: 600, visible: false });
          const v = s.text(`= ${p.val}`, { x: 640, y, size: 18, color: C.muted, anchor: [0, 0.5], visible: false });
          return s.group(f, v);
        });

        // Visual: 1-second bar, 950ms RT, 50ms reserved
        const bar = s.rect(120, 340, 720, 50, { color: C.blue, fill: C.blue, opacity: 0.1, radius: 8, visible: false });
        const rtBar = s.rect(120, 340, 684, 50, { color: C.red, fill: C.red, opacity: 0.4, radius: 8, visible: false });
        const nrtBar = s.rect(804, 340, 36, 50, { color: C.green, fill: C.green, opacity: 0.5, radius: 8, visible: false });
        const rtLbl = s.text('RT: 950 ms', { x: 460, y: 360, size: 18, color: FILL, weight: 600, visible: false });
        const nrtLbl = s.text('50 ms', { x: 822, y: 360, size: 14, color: FILL, weight: 600, visible: false });
        const resLbl = s.text('Reserved for non-RT tasks', { x: 822, y: 410, size: 16, color: C.green, visible: false });

        const note = s.text('Set sched_rt_runtime_us to -1 to disable throttling (dangerous!).', {
          y: 480, size: 20, color: C.muted, visible: false,
        });
        const dl = s.text('SCHED_DEADLINE tasks are not throttled this way — CBS already limits their bandwidth.', {
          y: 530, size: 20, color: C.green, visible: false,
        });
        return { heading, problem, pItems, bar, rtBar, nrtBar, rtLbl, nrtLbl, resLbl, note, dl };
      },
      steps: [
        {
          say: 'A buggy `SCHED_FIFO`{sched fifo} task at priority 99 that never yields will lock out every other task — including your terminal. The system is alive but unreachable.',
          do: async (s, o) => {
            await o.heading.write({ duration: 500 });
            await o.problem.fadeIn();
          },
        },
        {
          say: 'Linux defends against this with RT throttling. By default, real-time tasks get at most 950 milliseconds out of every second. The remaining 50 milliseconds are reserved for normal tasks.',
          do: async (s, o) => {
            await s.all(o.pItems.map((p, i) => p.fadeIn({ delay: i * 150 })));
            await s.all(o.bar.fadeIn(), o.rtBar.fadeIn(), o.nrtBar.fadeIn());
            await s.all(o.rtLbl.fadeIn(), o.nrtLbl.fadeIn(), o.resLbl.fadeIn());
          },
        },
        {
          say: 'You can tune these values or set runtime to minus one to disable throttling — but that is dangerous. Deadline tasks are not affected by this knob; they already have bandwidth control built in through CBS.',
          do: async (s, o) => {
            await o.note.fadeIn();
            await o.dl.fadeIn();
          },
        },
      ],
    },

    // 11 ------------------------------------------------------------------------------------------------
    {
      id: 'workout-rt',
      kind: 'workout',
      title: 'RT scheduling scenario',
      say: 'Work through this scheduling scenario by hand.',
      prompt: 'Three tasks on one CPU: A (SCHED_FIFO, prio 80), B (SCHED_FIFO, prio 60), C (SCHED_RR, prio 60). At t=0 all are runnable. At t=5, A blocks on I/O. At t=8, A wakes. Draw the timeline from t=0 to t=12. When does each task run?',
      answer: { type: 'proof' },
      hints: [
        'Highest static priority always runs first.',
        'When A blocks, the two prio-60 tasks compete. B is FIFO and was queued first.',
        'When A wakes at t=8, it preempts immediately (prio 80 > 60).',
      ],
      solution: [
        't=0–5: A runs (prio 80, highest).',
        't=5: A blocks on I/O. B and C both at prio 60.',
        't=5–8: B runs (FIFO, queued before C, no quantum limit).',
        't=8: A wakes, preempts B immediately (80 > 60).',
        't=8–12: A runs.',
        'C never ran in this window — it is at the back of the prio-60 queue behind B.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'A runs t=0–5 as highest priority.',
        'B runs t=5–8 (not C, since B was queued first as FIFO).',
        'A preempts at t=8 when it wakes.',
        'C does not run in this interval.',
      ],
    },

    // 12 ------------------------------------------------------------------------------------------------
    {
      id: 'explain-rt',
      kind: 'explain',
      title: 'Explain real-time scheduling trade-offs',
      say: 'Sum up what you have learned about real-time scheduling on Linux.',
      prompt: 'Compare SCHED_FIFO, SCHED_RR, and SCHED_DEADLINE. When would you choose each, and what risks does each carry?',
      points: [
        'SCHED_FIFO: simplest RT policy. Use for tasks that must not be interrupted by equal-priority peers. Risk: a runaway task starves everything below it.',
        'SCHED_RR: adds a time quantum so equal-priority tasks share the CPU. Use when multiple RT tasks at the same priority need fair access. Same starvation risk for lower priorities.',
        'SCHED_DEADLINE: best isolation — each task declares its bandwidth. The kernel guarantees deadlines if total utilization ≤ 1. Use for periodic tasks with known timing. Harder to configure.',
        'Priority inversion is a danger for FIFO/RR; mitigate with priority inheritance mutexes. DEADLINE avoids the problem by design since it has no static priorities.',
        'RT throttling protects the system from runaway FIFO/RR tasks but adds latency jitter at the throttle boundary.',
      ],
    },
  ],
};
