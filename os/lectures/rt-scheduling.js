/**
 * Lecture · Real-time scheduling (os/PLAN.md). Unit 3: Scheduling.
 * Covers SCHED_FIFO, SCHED_RR, SCHED_DEADLINE; static priorities vs dynamic;
 * earliest-deadline-first (EDF); priority inversion and priority inheritance;
 * RT throttling. Refs: LKD 4, man sched(7); kernel 6.12.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const fillOf = (color) => FILL[Object.keys(C).find((k) => C[k] === color)];

// ---------------------------------------------------------------- data

/** SCHED_DEADLINE example parameters (ms), shown in the period picture and the sched_setattr listing. */
const DL = { runtime: 5, deadline: 10, period: 20 };

/** Two EDF tasks with deadline = period (ms). */
const EDF_TASKS = [
  { name: 'A', runtime: 2, period: 5, color: C.blue },
  { name: 'B', runtime: 3, period: 8, color: C.red },
];
const EDF_END = 16;

/**
 * Preemptive EDF on one CPU in 1 ms ticks. Returns merged run slices { task, t0, t1, preempts }
 * (preempts: this slice took the CPU from a job that still had work) and every job's deadline.
 */
function edfSchedule(tasks, end) {
  const jobs = tasks.map(() => null);
  const slices = [];
  const deadlines = [];
  let prev = -1;
  for (let t = 0; t < end; t++) {
    tasks.forEach((tk, i) => {
      if (t % tk.period === 0) {
        jobs[i] = { left: tk.runtime, deadline: t + tk.period };
        deadlines.push({ task: i, release: t, at: t + tk.period });
      }
    });
    let pick = -1;
    jobs.forEach((j, i) => {
      if (j && j.left > 0 && (pick < 0 || j.deadline < jobs[pick].deadline)) pick = i;
    });
    if (pick < 0) { prev = -1; continue; }
    const last = slices.at(-1);
    if (last && last.task === pick && last.t1 === t) last.t1 = t + 1;
    else slices.push({ task: pick, t0: t, t1: t + 1, preempts: prev >= 0 && prev !== pick && jobs[prev].left > 0 });
    jobs[pick].left -= 1;
    prev = pick;
  }
  return { slices, deadlines: deadlines.filter((d) => d.at <= end) };
}

const EDF = edfSchedule(EDF_TASKS, EDF_END);
const EDF_UTIL = EDF_TASKS.reduce((u, t) => u + t.runtime / t.period, 0);
const EDF_UTIL_TEX = `U = ${EDF_TASKS.map((t) => `\\frac{${t.runtime}}{${t.period}}`).join(' + ')} = ${+EDF_UTIL.toFixed(3)} \\le 1`;
/** Narration windows (ms) for the EDF steps: each step adds the slices and deadlines that start in its window. */
const EDF_WINDOWS = [0, 2, 8, 13, EDF_END];
const EDF_PREEMPT = EDF.slices.find((sl) => sl.preempts);

/** Priority inversion scenario: one CPU, one mutex, fixed priorities (time in units). */
const LOCK_TASKS = [
  { name: 'H', prio: 90, arrive: 2, prog: [['run', 1], ['lock'], ['run', 2], ['unlock']], color: C.red },
  { name: 'M', prio: 50, arrive: 2, prog: [['run', 4]], color: C.orange },
  { name: 'L', prio: 10, arrive: 0, prog: [['lock'], ['run', 4], ['unlock']], color: C.blue },
];
const LOCK_END = 12;

/**
 * Fixed-priority preemptive scheduling with one mutex, in unit ticks; `inherit` turns on priority inheritance
 * (the lock owner runs at the highest priority of its waiters). Returns merged slices
 * { task, t0, t1, prio, boosted, lock } and each task's finish time (end of its last slice).
 */
function lockSchedule(tasks, { inherit, end }) {
  const st = tasks.map(() => ({ pc: 0, left: null, blocked: false, done: false }));
  let owner = -1;
  const waiters = [];
  const eff = (k) => (inherit && owner === k && waiters.length
    ? Math.max(tasks[k].prio, ...waiters.map((w) => tasks[w].prio)) : tasks[k].prio);
  const slices = [];
  for (let t = 0; t < end; t++) {
    for (;;) {
      const ready = tasks.map((_, k) => k).filter((k) => tasks[k].arrive <= t && !st[k].done && !st[k].blocked);
      if (!ready.length) break;
      const k = ready.reduce((a, b) => (eff(b) > eff(a) ? b : a));
      const op = tasks[k].prog[st[k].pc];
      if (op[0] === 'lock') {
        if (owner < 0) { owner = k; st[k].pc++; } else { st[k].blocked = true; waiters.push(k); }
        continue;
      }
      if (op[0] === 'unlock') {
        owner = -1;
        st[k].pc++;
        if (st[k].pc === tasks[k].prog.length) st[k].done = true;
        if (waiters.length) {
          waiters.sort((a, b) => tasks[b].prio - tasks[a].prio);
          const w = waiters.shift();
          st[w].blocked = false;
          owner = w;
          st[w].pc++;
        }
        continue;
      }
      const prio = eff(k);
      const seg = { task: k, t0: t, t1: t + 1, prio, boosted: prio > tasks[k].prio, lock: owner === k };
      const last = slices.at(-1);
      if (last && last.task === k && last.t1 === t && last.boosted === seg.boosted) last.t1 = t + 1;
      else slices.push(seg);
      st[k].left = (st[k].left ?? op[1]) - 1;
      if (st[k].left === 0) {
        st[k].left = null;
        st[k].pc++;
        if (st[k].pc === tasks[k].prog.length) st[k].done = true;
      }
      break;
    }
  }
  const finish = tasks.map((_, k) => slices.filter((sl) => sl.task === k).at(-1)?.t1 ?? null);
  return { slices, finish };
}

const NO_PI = lockSchedule(LOCK_TASKS, { inherit: false, end: LOCK_END });
const WITH_PI = lockSchedule(LOCK_TASKS, { inherit: true, end: LOCK_END });
const H = LOCK_TASKS.findIndex((t) => t.name === 'H');
const H_RUNS = NO_PI.slices.filter((sl) => sl.task === H);
const H_BLOCKED = { t0: H_RUNS[0].t1, t1: H_RUNS[1].t0 };
const H_DONE = { noPi: NO_PI.finish[H], withPi: WITH_PI.finish[H] };
/** The boosted run of the lock owner under PI: who, at what priority, until when. */
const BOOST = WITH_PI.slices.find((sl) => sl.boosted);
/** Narration windows for the inversion steps (L locks / H blocks / M runs / L unlocks, H runs). */
const INV_WINDOWS = [0, 2, 3, 7, LOCK_END];

/** RT throttling defaults (/proc/sys/kernel). */
const RT_PERIOD_US = 1000000;
const RT_RUNTIME_US = 950000;

// ---------------------------------------------------------------- helpers

/** A horizontal timeline bar segment with its label centered inside. */
function tlSeg(s, x, y, w, h, color, label, opts = {}) {
  const r = s.rect(x, y - h / 2, w, h, { color, fill: fillOf(color), radius: 4, ...opts });
  const lbl = s.text(label, { x: x + w / 2, y, size: 24, color: C.ink, weight: 700, ...opts });
  return s.group(r, lbl);
}

/** Time axis: a line from t = 0 to `end` and a number under every `every` units. */
function timeAxis(s, { x0, unit, y, end, every = 1 }) {
  const line = s.line(x0, y, x0 + end * unit, y, { color: C.muted, width: 1, visible: false });
  const ticks = [];
  for (let t = 0; t <= end; t += every) {
    ticks.push(s.text(String(t), { x: x0 + t * unit, y: y + 22, size: 24, color: C.muted, visible: false }));
  }
  return { line, ticks, all: [line, ...ticks] };
}

/** Bars for lock-scenario slices on one row (y) or one row per task (rowY[task]). */
function lockBars(s, slices, { x0, unit, y, rowY, h = 44 }) {
  return slices.map((sl) => {
    const t = LOCK_TASKS[sl.task];
    const label = sl.boosted ? `${t.name}↑${sl.prio}` : sl.lock ? `${t.name} 🔒` : t.name;
    return tlSeg(s, x0 + sl.t0 * unit, rowY ? rowY[sl.task] : y, (sl.t1 - sl.t0) * unit, h,
      sl.boosted ? C.purple : t.color, label, { visible: false });
  });
}

const inWindow = (t, windows, k) => t >= windows[k] && t < windows[k + 1];

// ---------------------------------------------------------------- lecture

export default {
  id: 'rt-scheduling',
  title: 'Real-time scheduling',
  goals: [
    'Know the three Linux RT policies: SCHED_FIFO, SCHED_RR, SCHED_DEADLINE',
    'Understand static priorities and how RT tasks preempt the fair (EEVDF) class',
    'Understand earliest-deadline-first scheduling',
    'Recognise priority inversion and how priority inheritance solves it',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'rt-need',
      title: 'Why real-time scheduling?',
      scene(s) {
        const examples = [
          { text: 'Audio: refill the sound buffer every few ms, or you hear a click', color: C.blue },
          { text: 'Industrial control: close the valve before its deadline', color: C.red },
          { text: 'Flight control: run the sensor loop every 1 ms, without fail', color: C.teal },
        ];
        const items = examples.map((e, i) => s.text(`• ${e.text}`, {
          x: 80, y: 80 + i * 70, size: 26, color: e.color, anchor: [0, 0.5], width: 800, align: 'left', visible: false,
        }));
        const point = s.text('The fair class (EEVDF in Linux 6.12) shares the CPU fairly. It makes no latency promise.', {
          y: 330, size: 26, color: C.yellow, weight: 600, width: 840, visible: false,
        });
        const solution = s.text('Linux adds three real-time policies: `SCHED_FIFO`, `SCHED_RR`, `SCHED_DEADLINE`.', {
          y: 420, size: 26, color: C.ink, width: 840, visible: false,
        });
        const soft = s.text('Even with `PREEMPT_RT` (mainline since 6.12): low latency in practice, not a proven hard deadline.', {
          y: 505, size: 24, color: C.muted, width: 840, visible: false,
        });
        return { items, point, solution, soft };
      },
      steps: [
        {
          say: 'Some work has deadlines. An audio buffer must be refilled every few milliseconds, a valve must close on time, a flight loop must run every millisecond. If the scheduler is late, something breaks.',
          do: async (s, o) => {
            await s.all(o.items.map((it, i) => it.fadeIn({ delay: i * 400 })));
          },
        },
        {
          say: 'The fair class, EEVDF in Linux 6.12, shares the CPU fairly but promises nothing about latency. For deadline work, Linux offers three real-time policies: `SCHED_FIFO`{sched fifo}, `SCHED_RR`{sched R R} and `SCHED_DEADLINE`{sched deadline}.',
          do: async (s, o) => {
            await o.point.fadeIn();
            await o.solution.fadeIn();
          },
        },
        {
          say: 'One caution: real-time here names a scheduling policy, not a guarantee. Even with `PREEMPT_RT`{preempt R T}, merged in 6.12, Linux gives very low latency in practice, not mathematically proven hard deadlines.',
          do: (s, o) => o.soft.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'sched-classes',
      title: 'The scheduling class hierarchy',
      scene(s) {
        const classes = [
          { name: 'stop_sched_class', desc: 'stopper thread: migration, stop_machine', color: C.purple },
          { name: 'dl_sched_class', desc: 'SCHED_DEADLINE', color: C.green },
          { name: 'rt_sched_class', desc: 'SCHED_FIFO, SCHED_RR', color: C.red },
          { name: 'fair_sched_class', desc: 'SCHED_NORMAL / BATCH / IDLE', color: C.blue },
          { name: 'ext_sched_class', desc: 'sched_ext: BPF schedulers (optional)', color: C.teal },
          { name: 'idle_sched_class', desc: 'the per-CPU idle task', color: C.muted },
        ];
        const rows = classes.map((c, i) => {
          const y = 72 + i * 70;
          const bar = s.rect(84, y - 26, 796, 52, { color: c.color, fill: fillOf(c.color), radius: 8, visible: false });
          const nm = s.text(c.name, { x: 104, y, size: 26, color: c.color, weight: 700, anchor: [0, 0.5], visible: false });
          const desc = s.text(c.desc, { x: 860, y, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });
          return s.group(bar, nm, desc);
        });
        const walk = s.arrow(58, 50, 58, 440, { color: C.yellow, width: 3, visible: false });
        const note = s.text('`pick_next_task()` asks each class in this order. The first class with a runnable task wins.', {
          y: 515, size: 24, color: C.ink, width: 840, visible: false,
        });
        return { rows, walk, note };
      },
      steps: [
        {
          say: 'The kernel stacks its schedulers as classes in a strict order. On top, the stop class runs the stopper thread used for task migration. Then deadline, then real-time, then the fair class. In 6.12, an optional class for BPF schedulers sits below fair, and the idle task comes last.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((row) => () => row.fadeIn({ shift: [0, 8] })), 450);
          },
        },
        {
          say: 'When the CPU needs a task, `pick_next_task`{pick next task} walks down this list. The first class with a runnable task wins: any runnable deadline task beats every real-time task, and any real-time task beats every fair one.',
          do: async (s, o) => {
            await o.walk.draw({ duration: 1200 });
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
        const x0 = 220;
        const fifoLbl = s.text('FIFO', { x: 60, y: 80, size: 26, color: C.muted, weight: 600, anchor: [0, 0.5], visible: false });
        const fifoSegs = [
          tlSeg(s, x0, 80, 280, 44, C.red, 'H · prio 90', { visible: false }),
          tlSeg(s, x0 + 280, 80, 220, 44, C.orange, 'M · prio 50', { visible: false }),
          tlSeg(s, x0 + 500, 80, 160, 44, C.blue, 'L · prio 10', { visible: false }),
        ];
        const fifoNote = s.text('FIFO: the highest priority runs until it blocks, yields or exits, or a higher priority wakes.', {
          y: 160, size: 24, color: C.red, width: 840, visible: false,
        });

        const rrY = 280;
        const rrLbl = s.text('RR', { x: 60, y: rrY, size: 26, color: C.muted, weight: 600, anchor: [0, 0.5], visible: false });
        const gap = 8;
        const segW = (660 - 5 * gap) / 6;
        const rrSegs = ['A', 'B', 'A', 'B', 'A', 'B'].map((n, i) => tlSeg(s, x0 + i * (segW + gap), rrY, segW, 44,
          n === 'A' ? C.blue : C.teal, n, { visible: false }));
        const quantum = s.text('100 ms', { x: x0 + segW / 2, y: rrY - 42, size: 24, color: C.muted, visible: false });
        const rrNote = s.text('RR: like FIFO, but tasks of equal priority (A and B, both 50) take turns, one quantum each.', {
          y: 360, size: 24, color: C.blue, width: 840, visible: false,
        });
        const code = s.code('struct sched_param sp = { .sched_priority = 90 };\nsched_setscheduler(pid, SCHED_FIFO, &sp);', {
          lang: 'c', x: 480, y: 480, size: 22, visible: false,
        });
        return { fifoLbl, fifoSegs, fifoNote, rrLbl, rrSegs, quantum, rrNote, code };
      },
      steps: [
        {
          say: '`SCHED_FIFO`{sched fifo}: the highest static priority runs. H at 90 keeps the CPU until it blocks or exits; only then does M at 50 run, then L at 10. There is no time slice, so if H never blocks, nothing below it runs.',
          do: async (s, o) => {
            await o.fifoLbl.fadeIn();
            for (const seg of o.fifoSegs) await seg.fadeIn({ shift: [-20, 0] });
            await o.fifoNote.fadeIn();
          },
        },
        {
          say: '`SCHED_RR`{sched R R} is FIFO plus a time quantum, 100 milliseconds by default. A and B share priority 50, so they take turns, one quantum each. A higher priority still preempts them at once.',
          do: async (s, o) => {
            await o.rrLbl.fadeIn();
            await s.all(o.rrSegs.map((seg, i) => seg.fadeIn({ shift: [-10, 0], delay: i * 150 })), o.quantum.fadeIn({ delay: 200 }));
            await o.rrNote.fadeIn();
          },
        },
        {
          say: 'You choose the policy with `sched_setscheduler`{sched set scheduler}. Real-time priorities run from 1 to 99, and the bigger number wins, the opposite of nice. You need `CAP_SYS_NICE`{cap sys nice}, or a nonzero real-time priority limit, to use them.',
          do: (s, o) => o.code.fadeIn(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-preempt',
      kind: 'try',
      title: 'Which task runs?',
      say: 'Your turn. Three real-time tasks are runnable. Which one gets the CPU?',
      prompt: 'Three RT tasks on one CPU, all runnable: A (`SCHED_FIFO`, priority 80), B (`SCHED_RR`, priority 80), C (`SCHED_FIFO`, priority 50). Which runs first?',
      answer: { type: 'choice', value: 'ab' },
      choices: [
        { id: 'a-fifo', label: 'A, because FIFO outranks RR', why: 'The policy does not rank tasks: FIFO and RR tasks at priority 80 sit in the same priority-80 queue.' },
        { id: 'ab', label: 'A or B: same priority, so the queue order decides', why: 'Right. Both have priority 80, the highest; whichever was queued first in the priority-80 list runs. C waits.' },
        { id: 'c-first', label: 'C, because it was queued first', why: 'Priority comes first. C at 50 cannot run while any priority-80 task is runnable, however long it has waited.' },
      ],
      hint: 'Compare priorities first. FIFO and RR tasks of the same priority share one queue.',
      solution: [
        'The real-time class keeps one queue per priority. A and B are both in the priority-80 queue, the highest non-empty one, so one of them runs: whichever is at the head of that queue.',
        'C at priority 50 waits until no priority-80 task is runnable.',
        'The policies differ only in what happens next: A (FIFO) keeps the CPU until it blocks or yields; B (RR) goes to the back of the priority-80 queue after its 100 ms quantum.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'deadline-sched',
      title: 'SCHED_DEADLINE',
      scene(s) {
        const params = [
          { label: 'runtime', desc: 'CPU time the task needs each period', color: C.green },
          { label: 'deadline', desc: 'finish by this time after the period starts', color: C.red },
          { label: 'period', desc: 'how often the task repeats', color: C.blue },
        ];
        const pItems = params.map((p, i) => {
          const y = 70 + i * 56;
          const lbl = s.text(p.label, { x: 100, y, size: 26, color: p.color, weight: 700, anchor: [0, 0.5], visible: false });
          const desc = s.text(p.desc, { x: 260, y, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
          return s.group(lbl, desc);
        });

        // one period, to scale: x0 = 100, 760 px for the whole period
        const x0 = 100;
        const ms = 760 / DL.period;
        const y = 300;
        const periodBar = s.rect(x0, y - 25, DL.period * ms, 50, { color: C.blue, fill: FILL.blue, radius: 6, visible: false });
        const perLbl = s.text(`period ${DL.period} ms`, { x: x0 + DL.period * ms, y: y - 50, size: 24, color: C.blue, anchor: [1, 0.5], visible: false });
        const runtimeBar = tlSeg(s, x0, y, DL.runtime * ms, 50, C.green, `runtime ${DL.runtime} ms`, { visible: false });
        const dlX = x0 + DL.deadline * ms;
        const dlMark = s.line(dlX, y - 40, dlX, y + 40, { color: C.red, width: 3, visible: false });
        const dlLbl = s.text(`deadline ${DL.deadline} ms`, { x: dlX, y: y + 60, size: 24, color: C.red, visible: false });
        const diagram = s.group(periodBar, perLbl, runtimeBar, dlMark, dlLbl);

        const code = s.code([
          'struct sched_attr attr = {',
          '  .size           = sizeof(attr),',
          '  .sched_policy   = SCHED_DEADLINE,',
          `  .sched_runtime  = ${String(DL.runtime * 1e6).padStart(8)},  /* ${DL.runtime} ms, in ns */`,
          `  .sched_deadline = ${String(DL.deadline * 1e6).padStart(8)},  /* ${DL.deadline} ms */`,
          `  .sched_period   = ${String(DL.period * 1e6).padStart(8)},  /* ${DL.period} ms */`,
          '};',
          'sched_setattr(0, &attr, 0);',
        ].join('\n'), { lang: 'c', x: 480, y: 355, size: 22, visible: false });
        const note = s.text('No priority number: the earliest deadline wins, ahead of every FIFO and RR task.', {
          y: 530, size: 24, color: C.ink, width: 840, visible: false,
        });
        return { pItems, periodBar, perLbl, runtimeBar, dlMark, dlLbl, diagram, code, note };
      },
      steps: [
        {
          say: '`SCHED_DEADLINE`{sched deadline} works differently. Instead of a priority, each task declares three numbers: its runtime, its deadline and its period.',
          do: async (s, o) => {
            await s.all(o.pItems.map((p, i) => p.fadeIn({ delay: i * 400 })));
          },
        },
        {
          say: 'Here is one 20 millisecond period. The green bar is the runtime, 5 milliseconds of CPU. The red line is the deadline: those 5 milliseconds must be done by 10. Then the period repeats.',
          do: async (s, o) => {
            await s.all(o.periodBar.fadeIn(), o.perLbl.fadeIn());
            await o.runtimeBar.fadeIn();
            await s.all(o.dlMark.draw(), o.dlLbl.fadeIn());
          },
        },
        {
          say: 'You set it with `sched_setattr`{sched set attr}. The kernel admits the task only if the CPU has room, runs the earliest deadline first, and its constant bandwidth server stops a task from using more than its runtime. A deadline task outranks every FIFO and RR task.',
          do: async (s, o) => {
            await o.diagram.fadeOut();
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
        const x0 = 100;
        const unit = 50;
        const rowY = [160, 245];
        const params = EDF_TASKS.map((t, i) => s.text(`${t.name}: runtime ${t.runtime} ms, period ${t.period} ms`, {
          x: i === 0 ? 260 : 700, y: 62, size: 26, color: t.color, visible: false,
        }));
        const rowLbls = EDF_TASKS.map((t, i) => s.text(t.name, { x: 66, y: rowY[i], size: 26, color: t.color, weight: 700, visible: false }));
        const axis = timeAxis(s, { x0, unit, y: 292, end: EDF_END });
        const bars = EDF.slices.map((sl) => tlSeg(s, x0 + sl.t0 * unit, rowY[sl.task], (sl.t1 - sl.t0) * unit, 44,
          EDF_TASKS[sl.task].color, EDF_TASKS[sl.task].name, { visible: false }));
        const marks = EDF.deadlines.map((d) => s.line(x0 + d.at * unit, rowY[d.task] - 34, x0 + d.at * unit, rowY[d.task] + 34, {
          color: EDF_TASKS[d.task].color, width: 3, dash: true, visible: false,
        }));
        const legend = s.text('Dashed line: that job\'s deadline (deadline = period).', { y: 368, size: 24, color: C.muted, visible: false });
        const pre = EDF_PREEMPT;
        const preBox = s.rect(x0 + pre.t0 * unit - 6, rowY[pre.task] - 28, (pre.t1 - pre.t0) * unit + 12, 56, {
          color: C.yellow, width: 3, radius: 6, visible: false,
        });
        const jobDl = (task, t) => EDF.deadlines.filter((d) => d.task === task && d.release <= t).at(-1).at;
        const other = 1 - pre.task;
        const [pName, oName] = [EDF_TASKS[pre.task].name, EDF_TASKS[other].name];
        const preNote = s.text(`t = ${pre.t0}: ${pName}'s deadline ${jobDl(pre.task, pre.t0)} is before ${oName}'s ${jobDl(other, pre.t0)}, so ${pName} preempts ${oName}.`, {
          y: 425, size: 26, color: C.yellow, visible: false,
        });
        const util = s.tex(EDF_UTIL_TEX, { x: 480, y: 505, size: 36, color: C.green, visible: false });
        // which slices / deadline marks each step adds
        const byStep = (k) => ({
          bars: bars.filter((_, i) => inWindow(EDF.slices[i].t0, EDF_WINDOWS, k)),
          marks: marks.filter((_, i) => inWindow(EDF.deadlines[i].release, EDF_WINDOWS, k)),
        });
        return { params, rowLbls, axis, legend, preBox, preNote, util, byStep };
      },
      steps: [
        {
          say: 'Two deadline tasks, each with its deadline equal to its period. A needs 2 milliseconds every 5, B needs 3 every 8. At time 0, A\'s deadline is 5 and B\'s is 8. A\'s is earlier, so A runs first.',
          do: async (s, o) => {
            const st = o.byStep(0);
            await s.all(o.params.map((p, i) => p.fadeIn({ delay: i * 300 })));
            await s.all(...o.rowLbls.map((l) => l.fadeIn()), ...o.axis.all.map((m) => m.fadeIn()));
            await s.all(st.marks.map((m) => m.fadeIn()), o.legend.fadeIn());
            await s.all(st.bars.map((b) => b.fadeIn({ shift: [-10, 0] })));
          },
        },
        {
          say: 'A is done at 2, so B runs and finishes at 5. At 5, A\'s second job arrives with deadline 10 and runs to 7. From 7 to 8 nothing is ready, so the CPU idles.',
          do: async (s, o) => {
            const st = o.byStep(1);
            await s.all(st.marks.map((m) => m.fadeIn()));
            await s.stagger(st.bars.map((b) => () => b.fadeIn({ shift: [-10, 0] })), 700);
          },
        },
        {
          say: 'At 8, B\'s next job starts, deadline 16. At 10, A\'s new job arrives with deadline 15. That is earlier, so A preempts B. In EDF the priority comes from the deadline, not from the task.',
          do: async (s, o) => {
            const st = o.byStep(2);
            await s.all(st.marks.map((m) => m.fadeIn()));
            await s.stagger(st.bars.map((b) => () => b.fadeIn({ shift: [-10, 0] })), 700);
            await s.all(o.preBox.fadeIn(), o.preNote.fadeIn());
          },
        },
        {
          say: 'Does it always work? Add up runtime over period: two fifths plus three eighths is 0.775. With deadlines equal to periods, EDF on one CPU meets every deadline exactly when that sum is at most 1.',
          do: async (s, o) => {
            const st = o.byStep(3);
            await s.all(st.bars.map((b) => b.fadeIn({ shift: [-10, 0] })));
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
        ['\\text{SCHED\\_FIFO and SCHED\\_RR use }', { id: 'b1', answer: { type: 'text', value: 'static', accept: ['static', 'fixed'] }, width: 4, hint: 'Does the kernel ever change an RT task\'s priority on its own?' }, '\\text{ priorities, 1 to 99.}'],
        ['\\text{SCHED\\_DEADLINE picks tasks with the }', { id: 'b2', answer: { type: 'text', value: 'EDF', accept: ['EDF', 'earliest deadline first'] }, width: 3, hint: 'The task whose deadline comes first runs: the name of that rule.' }, '\\text{ algorithm.}'],
        ['\\text{With deadline = period, EDF meets every deadline exactly when } U \\le {}', { id: 'b3', answer: { type: 'number', value: '1' }, width: 2, hint: 'U is the sum of runtime/period: the share of one CPU the tasks need.' }],
      ],
      solution: [
        '**static**: an RT task keeps the priority you set (1 to 99); the scheduler never raises or lowers it by how the task behaves. Only priority inheritance lends a temporary boost while the task holds a contended lock.',
        '**EDF**, earliest deadline first: the job whose absolute deadline is nearest runs, with a constant bandwidth server holding each task to its runtime.',
        '**1**: on one CPU, with deadline equal to period, EDF meets every deadline exactly when $U = \\sum_i \\text{runtime}_i / \\text{period}_i \\le 1$. Linux admits deadline tasks more cautiously: by default their total bandwidth may use at most 95% of the CPUs\' capacity (the same `sched_rt_runtime_us` / `sched_rt_period_us` ratio as RT throttling).',
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'priority-inversion',
      title: 'Priority inversion',
      scene(s) {
        const x0 = 220;
        const unit = 55;
        const rowY = [100, 172, 244];
        const tLbls = LOCK_TASKS.map((t, i) => s.text(`${t.name} · prio ${t.prio}`, {
          x: 50, y: rowY[i], size: 24, color: t.color, weight: 600, anchor: [0, 0.5], visible: false,
        }));
        const axis = timeAxis(s, { x0, unit, y: 284, end: LOCK_END, every: 2 });
        const bars = lockBars(s, NO_PI.slices, { x0, unit, rowY });
        const blockedBox = s.rect(x0 + H_BLOCKED.t0 * unit, rowY[H] - 22, (H_BLOCKED.t1 - H_BLOCKED.t0) * unit, 44, {
          color: C.yellow, width: 2, dash: true, radius: 4, visible: false,
        });
        const blockedLbl = s.text('blocked on the mutex', {
          x: x0 + ((H_BLOCKED.t0 + H_BLOCKED.t1) / 2) * unit, y: rowY[H], size: 24, color: C.yellow, visible: false,
        });
        const problem = s.text('H, the highest priority, waits while M runs: M never touches the mutex, yet it delays H. That is priority inversion.', {
          y: 385, size: 26, color: C.yellow, width: 840, visible: false,
        });
        const mars = s.text('Mars Pathfinder, 1997: a low-priority task held a mutex the high-priority bus task needed, medium-priority work ran, and the computer kept resetting. JPL fixed it from Earth by turning on priority inheritance.', {
          y: 495, size: 24, color: C.muted, width: 840, visible: false,
        });
        const byStep = (k) => bars.filter((_, i) => inWindow(NO_PI.slices[i].t0, INV_WINDOWS, k));
        return { tLbls, axis, blockedBox, blockedLbl, problem, mars, byStep };
      },
      steps: [
        {
          say: 'Here is the nightmare scenario for real-time systems. Three tasks share one CPU: H at priority 90, M at 50, L at 10. L runs first and locks a mutex.',
          do: async (s, o) => {
            await s.all(o.tLbls.map((l, i) => l.fadeIn({ delay: i * 200 })));
            await s.all(o.axis.all.map((m) => m.fadeIn()));
            await s.all(o.byStep(0).map((b) => b.fadeIn({ shift: [-10, 0] })));
          },
        },
        {
          say: 'At time 2, H wakes up and preempts L. It runs briefly, then asks for the same mutex. L still holds it, so H blocks.',
          do: async (s, o) => {
            await s.all(o.byStep(1).map((b) => b.fadeIn({ shift: [-10, 0] })));
            await s.all(o.blockedBox.fadeIn(), o.blockedLbl.fadeIn());
          },
        },
        {
          say: 'M woke up too. M doesn\'t need the lock, and 50 beats L\'s 10, so M takes the CPU from 3 to 7. L, holding the lock H needs, cannot run.',
          do: async (s, o) => {
            await s.all(o.byStep(2).map((b) => b.fadeIn({ shift: [-10, 0] })));
          },
        },
        {
          say: 'Only after M is done does L finish and release the lock, and H finally runs at 9. H, the most important task, waited behind M, a lower-priority task that never touched the lock. That is priority inversion.',
          do: async (s, o) => {
            await s.stagger(o.byStep(3).map((b) => () => b.fadeIn({ shift: [-10, 0] })), 700);
            await o.problem.fadeIn();
          },
        },
        {
          say: 'This is not theoretical. In 1997, NASA\'s Mars Pathfinder kept resetting because of exactly this pattern. JPL engineers fixed it from Earth by turning on priority inheritance for that mutex in the VxWorks operating system.',
          do: (s, o) => o.mars.fadeIn(),
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'priority-inheritance',
      title: 'Priority inheritance',
      scene(s) {
        const x0 = 220;
        const unit = 55;
        const woLbl = s.text('Without PI', { x: 50, y: 110, size: 24, color: C.muted, weight: 600, anchor: [0, 0.5], visible: false });
        const wLbl = s.text('With PI', { x: 50, y: 200, size: 24, color: C.green, weight: 600, anchor: [0, 0.5], visible: false });
        const woSegs = lockBars(s, NO_PI.slices, { x0, unit, y: 110 });
        const wSegs = lockBars(s, WITH_PI.slices, { x0, unit, y: 200 });
        const axis = timeAxis(s, { x0, unit, y: 248, end: LOCK_END, every: 2 });
        const lName = LOCK_TASKS[BOOST.task].name;
        const explanation = s.text(`H blocks on ${lName}'s mutex, so ${lName} inherits priority ${BOOST.prio} and M can't preempt it. ${lName} unlocks at ${BOOST.t1}, drops back to ${LOCK_TASKS[BOOST.task].prio}, and H is done at ${H_DONE.withPi} instead of ${H_DONE.noPi}.`, {
          y: 370, size: 26, color: C.ink, width: 840, visible: false,
        });
        const code = s.code('pthread_mutexattr_t attr;\npthread_mutexattr_init(&attr);\npthread_mutexattr_setprotocol(&attr, PTHREAD_PRIO_INHERIT);\npthread_mutex_init(&lock, &attr);', {
          lang: 'c', x: 480, y: 375, size: 22, visible: false,
        });
        const note = s.text('Kernel: `rt_mutex` boosts the lock owner. User space: a PI mutex becomes a PI futex, built on `rt_mutex`.', {
          y: 505, size: 24, color: C.green, width: 840, visible: false,
        });
        return { woLbl, wLbl, woSegs, wSegs, axis, explanation, code, note };
      },
      steps: [
        {
          say: 'The same three tasks, now on one CPU timeline. Top row, without priority inheritance: H blocks at 3, M runs, and H finishes only at 11.',
          do: async (s, o) => {
            await s.all(o.woLbl.fadeIn(), ...o.axis.all.map((m) => m.fadeIn()));
            await s.all(o.woSegs.map((seg, i) => seg.fadeIn({ shift: [-10, 0], delay: i * 300 })));
          },
        },
        {
          say: 'Bottom row, with priority inheritance. When H blocks on L\'s mutex, the kernel lends L priority 90, so M can\'t preempt it. L releases the lock at 5, drops back to 10, and H is done at 7.',
          do: async (s, o) => {
            await o.wLbl.fadeIn();
            await s.all(o.wSegs.map((seg, i) => seg.fadeIn({ shift: [-10, 0], delay: i * 300 })));
            await o.explanation.fadeIn();
          },
        },
        {
          say: 'In the kernel, `rt_mutex`{R T mutex} does this boosting. In user space you ask for it with `PTHREAD_PRIO_INHERIT`{pthread prio inherit}; the mutex then becomes a PI futex, which the kernel backs with an R T mutex.',
          do: async (s, o) => {
            await o.explanation.fadeOut();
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
        const problem = s.text('A runaway `SCHED_FIFO` task starves everything else on its CPU, including your shell.', {
          y: 76, size: 26, color: C.red, width: 840, visible: false,
        });
        const code = s.code(`$ cat /proc/sys/kernel/sched_rt_period_us\n${RT_PERIOD_US}\n$ cat /proc/sys/kernel/sched_rt_runtime_us\n${RT_RUNTIME_US}`, {
          lang: 'sh', x: 480, y: 185, size: 22, visible: false,
        });
        const x0 = 100;
        const w = 760;
        const y = 330;
        const rtW = w * RT_RUNTIME_US / RT_PERIOD_US;
        const perLbl = s.text(`one period: ${RT_PERIOD_US / 1e6} s`, { x: 480, y: y - 46, size: 24, color: C.muted, visible: false });
        const rtBar = s.rect(x0, y - 24, rtW, 48, { color: C.red, fill: FILL.red, radius: 6, visible: false });
        const nrtBar = s.rect(x0 + rtW, y - 24, w - rtW, 48, { color: C.green, fill: FILL.green, radius: 6, visible: false });
        const rtLbl = s.text(`RT tasks: up to ${RT_RUNTIME_US / 1000} ms`, { x: x0, y: y + 50, size: 24, color: C.red, anchor: [0, 0.5], visible: false });
        const nrtLbl = s.text(`${(RT_PERIOD_US - RT_RUNTIME_US) / 1000} ms: normal tasks`, { x: x0 + w, y: y + 50, size: 24, color: C.green, anchor: [1, 0.5], visible: false });
        const bar = s.group(perLbl, rtBar, nrtBar, rtLbl, nrtLbl);
        const note = s.text('Writing -1 to `sched_rt_runtime_us` turns throttling off: a runaway RT task can then hang its CPU.', {
          y: 440, size: 24, color: C.yellow, width: 840, visible: false,
        });
        const dl = s.text('SCHED_DEADLINE is held to its own runtime by CBS instead. Since 6.12 a fair server keeps 50 ms/s per CPU for normal tasks.', {
          y: 532, size: 24, color: C.green, width: 840, visible: false,
        });
        return { problem, code, bar, note, dl };
      },
      steps: [
        {
          say: 'A buggy `SCHED_FIFO`{sched fifo} task at priority 99 that never blocks would shut out everything else on its CPU, including your shell. The machine is alive but won\'t answer.',
          do: (s, o) => o.problem.fadeIn(),
        },
        {
          say: 'Linux limits this with RT throttling, set by two files. In every 1 second period, real-time tasks may use at most 950 milliseconds of a CPU. The last 50 milliseconds go to normal tasks.',
          do: async (s, o) => {
            await o.code.fadeIn();
            await o.bar.fadeIn();
          },
        },
        {
          say: 'You can tune these, or write minus one to the runtime file to switch throttling off. Then a runaway real-time task can hang its CPU, so do that only on a system you have tested.',
          do: (s, o) => o.note.fadeIn(),
        },
        {
          say: 'Deadline tasks don\'t depend on this knob: the constant bandwidth server already holds each one to its own runtime. And since Linux 6.12, a fair deadline server keeps 50 milliseconds of every second on each CPU for normal tasks.',
          do: (s, o) => o.dl.fadeIn(),
        },
      ],
    },

    // 11 ------------------------------------------------------------------------------------------------
    {
      id: 'workout-rt',
      kind: 'workout',
      title: 'RT scheduling scenario',
      say: 'Work through this scheduling scenario by hand.',
      prompt: 'Three tasks on one CPU: A (`SCHED_FIFO`, priority 80), B (`SCHED_FIFO`, priority 60), C (`SCHED_RR`, priority 60). At t = 0 all are runnable, and B is ahead of C in the priority-60 queue. At t = 5 ms, A blocks on I/O; at t = 8 ms, A wakes and never blocks again before t = 12. Draw the timeline from t = 0 to t = 12 ms: when does each task run?',
      answer: { type: 'proof', noun: 'timeline' },
      hints: [
        'The highest static priority always runs first.',
        'When A blocks, B and C compete at priority 60. B is at the head of that queue, and as a FIFO task it has no quantum to run out.',
        'When A wakes at t = 8, it preempts at once (80 > 60). Where does the preempted B go in its queue?',
      ],
      solution: [
        't = 0–5: A runs (priority 80, the highest).',
        't = 5: A blocks. B and C are both at priority 60; B is at the head of the queue.',
        't = 5–8: B runs. It is FIFO, so it keeps the CPU: C\'s 100 ms quantum only limits C, it never forces B off.',
        't = 8: A wakes and preempts B immediately (80 > 60). A preempted FIFO task stays at the head of its priority queue.',
        't = 8–12: A runs.',
        'C never runs in this window: it waits behind B, which will resume first the next time A blocks.',
      ],
      rubric: [
        'A runs t = 0–5 as the highest priority.',
        'B (not C) runs t = 5–8: it is ahead in the queue and FIFO has no quantum.',
        'A preempts B at t = 8 when it wakes, and runs to t = 12.',
        'C does not run in this interval.',
      ],
    },

    // 12 ------------------------------------------------------------------------------------------------
    {
      id: 'explain-rt',
      kind: 'explain',
      title: 'Explain real-time scheduling trade-offs',
      say: 'Sum up what you have learned about real-time scheduling on Linux.',
      prompt: 'Compare `SCHED_FIFO`, `SCHED_RR` and `SCHED_DEADLINE`. When would you choose each, and what risks does each carry?',
      points: [
        '`SCHED_FIFO`: static priority 1–99, no time slice; a task runs until it blocks, yields or a higher priority wakes. Good for short, well-behaved latency-critical work. Risk: a runaway task starves everything below it on its CPU.',
        '`SCHED_RR`: FIFO plus a quantum (100 ms by default) shared among tasks of equal priority. Use it when several RT tasks share a priority. Lower priorities can still starve.',
        '`SCHED_DEADLINE`: each task declares runtime, deadline and period; the kernel admits it only if the bandwidth fits, schedules by EDF, and CBS throttles a task that overruns, so one bad task cannot hurt the others. Best for periodic work with known worst-case runtime; harder to configure, and it outranks FIFO/RR.',
        'Locks shared across priorities invite priority inversion; use priority inheritance (`rt_mutex` in the kernel, `PTHREAD_PRIO_INHERIT` in user space). `rt_mutex` can also lend a deadline task\'s deadline to the lock owner.',
        'Safety nets: RT throttling (950 ms of every 1 s by default) and, since 6.12, the fair deadline server keep runaway RT tasks from locking normal tasks out completely.',
      ],
    },
  ],
};
