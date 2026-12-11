/**
 * Lecture · Bottom-half processing (os/PLAN.md § bottom-halves).
 * Top/bottom half split, softirqs, tasklets, workqueues, threaded IRQs, PREEMPT_RT.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const L = { anchor: [0, 0.5] };

// Linux 6.12 include/linux/interrupt.h: the softirq vector, in index order (NR_SOFTIRQS = 10).
const SOFTIRQS = [
  ['HI_SOFTIRQ', 'High-priority tasklets'],
  ['TIMER_SOFTIRQ', 'Timer-wheel timers'],
  ['NET_TX_SOFTIRQ', 'Network transmit'],
  ['NET_RX_SOFTIRQ', 'Network receive'],
  ['BLOCK_SOFTIRQ', 'Block I/O completion'],
  ['IRQ_POLL_SOFTIRQ', 'Block-driver IRQ polling'],
  ['TASKLET_SOFTIRQ', 'Normal tasklets'],
  ['SCHED_SOFTIRQ', 'Scheduler load balancing'],
  ['HRTIMER_SOFTIRQ', 'High-resolution timers'],
  ['RCU_SOFTIRQ', 'RCU callbacks'],
];

/** A box with a heading and bullet lines, all left-aligned 24 px inside it. */
function panel(s, x, y, w, h, color, heading, lines) {
  return {
    rect: s.rect(x, y, w, h, { color, fill: FILL[colorName(color)], radius: 10, visible: false }),
    head: s.text(heading, { x: x + 24, y: y + 34, size: 28, color, weight: 600, ...L, visible: false }),
    lines: lines.map((t, i) => s.text(t, { x: x + 24, y: y + 76 + i * 32, size: 24, color: C.ink, ...L, visible: false })),
  };
}
const colorName = (c) => Object.keys(C).find((k) => C[k] === c);
const showPanel = (s, p) => s.all(p.rect.fadeIn(), p.head.fadeIn(), ...p.lines.map((l) => l.fadeIn()));

export default {
  id: 'bottom-halves',
  title: 'Bottom-half processing',
  goals: [
    'Explain the top-half / bottom-half split and why interrupt handlers must be fast',
    'Distinguish softirqs, tasklets, and workqueues',
    'Describe threaded IRQs and request_threaded_irq',
    'Understand how PREEMPT_RT converts bottom halves into schedulable threads',
  ],
  beats: [
    /* ── 1. split-motivation ── */
    { id: 'split-motivation', title: 'The top/bottom half split',
      scene(s) {
        const cpu = s.rect(60, 110, 200, 90, { color: C.blue, fill: FILL.blue, radius: 10 });
        const cpuLbl = s.text('CPU', { x: 160, y: 155, size: 30, color: C.blue });
        const nic = s.rect(60, 400, 200, 90, { color: C.orange, fill: FILL.orange, radius: 10 });
        const nicLbl = s.text('NIC', { x: 160, y: 445, size: 30, color: C.orange });

        const irqArrow = s.arrow(160, 398, 160, 206, { color: C.red, visible: false });
        const irqLbl = s.text('IRQ', { x: 180, y: 302, size: 28, color: C.red, ...L, visible: false });
        const jump = s.arrow(262, 155, 336, 155, { color: C.red, visible: false });

        const top = panel(s, 340, 70, 560, 170, C.red, 'Top half · interrupts off',
          ['• Acknowledge the device', '• Copy out the urgent data', '• Schedule the bottom half']);
        const later = s.arrow(620, 242, 620, 296, { color: C.muted, visible: false });
        const laterLbl = s.text('later', { x: 640, y: 269, size: 24, color: C.muted, ...L, visible: false });
        const bottom = panel(s, 340, 300, 560, 170, C.green, 'Bottom half · interrupts on',
          ['• Process the data', '• Update kernel state', '• May sleep, in some mechanisms']);

        const danger = s.text('Each µs in the top half delays other IRQs on this CPU', {
          x: 480, y: 535, size: 26, color: C.yellow, visible: false,
        });

        return { cpu, cpuLbl, nic, nicLbl, irqArrow, irqLbl, jump, top, later, laterLbl, bottom, danger };
      },
      steps: [
        { say: 'When a device like this network card needs attention, it raises an interrupt request. The CPU drops what it is doing and jumps to the handler.',
          do: (s, o) => s.all(o.irqArrow.draw(), o.irqLbl.fadeIn()) },
        { say: 'That handler is the top half. It runs with interrupts off on this CPU, so it only acknowledges the device, grabs what can\'t wait, and gets out.',
          do: (s, o) => s.all(o.jump.draw(), showPanel(s, o.top)) },
        { say: 'Everything else is deferred to a bottom half, which runs a little later with interrupts back on. That is the top/bottom half split.',
          do: (s, o) => s.all(o.later.draw(), o.laterLbl.fadeIn(), showPanel(s, o.bottom)) },
        { say: 'Why bother? Every microsecond spent in the top half delays every other interrupt on that CPU. So the top half stays tiny.',
          do: (s, o) => o.danger.fadeIn() },
      ],
    },

    /* ── 2. softirq ── */
    { id: 'softirq', title: 'Softirqs',
      scene(s) {
        const title = s.text('Softirqs: the kernel\'s fixed bottom halves', { x: 480, y: 50, size: 28, color: C.purple, visible: false });
        const rows = SOFTIRQS.map(([name, desc], i) => {
          const y = 100 + i * 40;
          return {
            idx: s.text(String(i), { x: 70, y, size: 24, color: C.muted, font: 'mono', ...L, visible: false }),
            name: s.text(name, { x: 110, y, size: 24, color: C.purple, font: 'mono', ...L, visible: false }),
            desc: s.text(desc, { x: 400, y, size: 24, color: C.muted, ...L, visible: false }),
          };
        });
        const fixed = s.text('Fixed at compile time: a module cannot add one', {
          x: 480, y: 505, size: 24, color: C.muted, visible: false,
        });
        const reentrant = s.text('Can run on several CPUs at once: handlers must be reentrant', {
          x: 480, y: 545, size: 24, color: C.yellow, visible: false,
        });
        return { title, rows, fixed, reentrant };
      },
      steps: [
        { say: 'Softirqs are the lowest-level bottom-half mechanism: a fixed table of slots, numbered zero to nine in Linux 6.12.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.rows.map((r) => r.idx.fadeIn())) },
        { say: 'Each slot has a handler. The network stack owns `NET_TX`{net T-X} and `NET_RX`{net R-X}; timers, the block layer, the scheduler and RCU have their own.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((r) => () => s.all(r.name.fadeIn(), r.desc.fadeIn())), 180);
            await s.all(o.rows[2].name.recolor(C.yellow), o.rows[3].name.recolor(C.yellow));
          },
        },
        { say: 'The table is fixed when the kernel is compiled, so a module cannot add a softirq. And one softirq can run on several CPUs at the same time, so its handler must be reentrant.',
          do: (s, o) => s.all(o.fixed.fadeIn(), o.reentrant.fadeIn()) },
      ],
    },

    /* ── 3. tasklets ── */
    { id: 'tasklets', title: 'Tasklets (deprecated)',
      scene(s) {
        const title = s.text('Tasklets: built on softirqs', { x: 480, y: 50, size: 28, color: C.orange, visible: false });
        const code = s.code(
          'void my_handler(struct tasklet_struct *t);\n' +
          'DECLARE_TASKLET(my_tasklet, my_handler);\n\n' +
          '/* in the top half */\n' +
          'tasklet_schedule(&my_tasklet);',
          { lang: 'c', x: 480, y: 200, size: 24, visible: false },
        );
        const props = [
          ['• One tasklet never runs on two CPUs at once', C.ink],
          ['• It runs in softirq context, so it cannot sleep', C.ink],
          ['• Deprecated: use BH workqueues or threaded IRQs', C.yellow],
        ].map(([t, color], i) => s.text(t, { x: 60, y: 375 + i * 52, size: 26, color, ...L, visible: false }));
        return { title, code, props };
      },
      steps: [
        { say: 'Tasklets are built on two softirq slots, but unlike softirqs, a driver can create as many as it needs. You declare one, then schedule it from your top half.',
          do: async (s, o) => {
            await s.all(o.title.fadeIn(), o.code.write());
            o.code.highlightLines([5]);
          } },
        { say: 'The key guarantee: one tasklet never runs on two CPUs at once. But it still runs in softirq context, so it cannot sleep.',
          do: (s, o) => { o.code.clearHighlights(); return s.all(o.props[0].fadeIn(), o.props[1].fadeIn()); } },
        { say: 'Tasklets are deprecated. Since Linux 6.9 their replacement is the BH workqueue, which runs in the same softirq context; work that must sleep goes to a threaded IRQ or an ordinary workqueue.',
          do: (s, o) => o.props[2].fadeIn() },
      ],
    },

    /* ── interlude ── */

    /* ── 4. try-bottom ── */
    { id: 'try-bottom', kind: 'try', title: 'NIC packet path',
      say: 'Your turn.',
      prompt: 'A network packet arrives and the NIC raises an IRQ. What does the **top half** do, and which softirq processes the packet?',
      answer: { type: 'choice', value: 'ack-netrx' },
      choices: [
        { id: 'ack-netrx', label: 'It quiets the NIC\'s interrupt and calls napi_schedule(), which raises NET_RX_SOFTIRQ; that softirq polls the packets off the ring', why: 'Right: the top half does almost nothing. NET_RX_SOFTIRQ runs the driver\'s NAPI poll function, which pulls packets off the receive ring and hands them to the network stack.' },
        { id: 'top-processes', label: 'It processes the whole packet itself, with interrupts off', why: 'No: running the network stack in the top half keeps interrupts off on that CPU for far too long.' },
        { id: 'net-tx', label: 'It raises NET_TX_SOFTIRQ to process the packet', why: 'No: NET_TX_SOFTIRQ is for transmit. A received packet is handled by NET_RX_SOFTIRQ.' },
        { id: 'workqueue', label: 'It schedules a workqueue item to process the packet', why: 'No: the receive path runs in NET_RX_SOFTIRQ. A workqueue would wait for a kworker thread to be scheduled, adding latency to every packet.' },
      ],
      hint: 'Two softirq slots belong to networking, one per direction.',
      solution: [
        'The top half quiets the NIC\'s receive interrupt and calls `napi_schedule()`, which raises `NET_RX_SOFTIRQ`.',
        'When softirqs run, `NET_RX_SOFTIRQ` calls the driver\'s NAPI poll function. It pulls packets off the receive ring and passes them up the network stack; under heavy load it keeps polling with the interrupt still off, so the NIC does not interrupt once per packet.',
        'The hard-IRQ part stays a few microseconds long, and the packet work happens with interrupts back on.',
      ],
    },

    /* ── 5. workqueue ── */
    { id: 'workqueue', title: 'Workqueues',
      scene(s) {
        const title = s.text('Workqueues: work run by kernel threads', { x: 480, y: 50, size: 28, color: C.purple, visible: false });
        const code = s.code(
          'static DECLARE_WORK(my_work, my_handler);\n\n' +
          '/* in the top half, or anywhere */\n' +
          'schedule_work(&my_work);',
          { lang: 'c', x: 480, y: 170, size: 24, visible: false },
        );

        const queueLbl = s.text('queue (system_wq)', { x: 50, y: 280, size: 24, color: C.muted, ...L, visible: false });
        const items = [
          ['my_work', 50, 130, C.yellow],
          ['vmstat_update', 190, 215, C.muted],
          ['flush_to_ldisc', 415, 230, C.muted],
        ].map(([name, x, w, color]) => ({
          rect: s.rect(x, 310, w, 60, { color, radius: 8, visible: false }),
          lbl: s.text(name, { x: x + w / 2, y: 340, size: 24, color: color === C.yellow ? C.yellow : C.ink, font: 'mono', visible: false }),
        }));
        const pull = s.arrow(653, 340, 707, 340, { color: C.purple, visible: false });
        const worker = s.rect(713, 310, 192, 60, { color: C.purple, fill: FILL.purple, radius: 8, visible: false });
        const workerLbl = s.text('kworker/0:1', { x: 809, y: 340, size: 24, color: C.purple, font: 'mono', visible: false });
        const workerCap = s.text('kernel thread', { x: 809, y: 280, size: 24, color: C.muted, visible: false });

        const sleepOk = s.text('Can sleep: allocate memory, take mutexes, do I/O', {
          x: 480, y: 440, size: 28, color: C.green, visible: false,
        });
        const sched = s.text('Process context: scheduled like any other thread', {
          x: 480, y: 495, size: 24, color: C.muted, visible: false,
        });

        return { title, code, queueLbl, items, pull, worker, workerLbl, workerCap, sleepOk, sched };
      },
      steps: [
        { say: 'Workqueues hand deferred work to kernel threads. You declare a work item, then call `schedule_work`{schedule work} to put it on a queue.',
          do: async (s, o) => {
            await s.all(o.title.fadeIn(), o.code.write());
            o.code.highlightLines([4]);
          } },
        { say: 'Here is the queue, with your item at the back. A pool of `kworker`{k-worker} threads takes items from the front and runs their handlers.',
          do: async (s, o) => {
            o.code.clearHighlights();
            await s.all(o.queueLbl.fadeIn(), ...o.items.flatMap((it) => [it.rect.fadeIn(), it.lbl.fadeIn()]));
            await s.all(o.pull.draw(), o.worker.fadeIn(), o.workerLbl.fadeIn(), o.workerCap.fadeIn());
          } },
        { say: 'The big advantage: a work handler runs in process context. It can sleep, allocate memory, and take mutexes, all things a softirq cannot do.',
          do: (s, o) => s.all(o.sleepOk.fadeIn(), o.sched.fadeIn()) },
      ],
    },

    /* ── 6. threaded-irq ── */
    { id: 'threaded-irq', title: 'Threaded IRQs',
      scene(s) {
        const title = s.text('`request_threaded_irq()`: both halves in one call', { x: 480, y: 50, size: 28, color: C.teal, visible: false });
        const code = s.code(
          'request_threaded_irq(irq,\n' +
          '    quick_check,  /* hardirq: is it ours? */\n' +
          '    thread_fn,    /* irq thread: may sleep */\n' +
          '    IRQF_ONESHOT, "mydev", dev);',
          { lang: 'c', x: 480, y: 170, size: 24, visible: false },
        );

        const topRect = s.rect(50, 290, 370, 100, { color: C.red, fill: FILL.red, radius: 10, visible: false });
        const topHead = s.text('`quick_check()`', { x: 235, y: 322, size: 26, color: C.red, visible: false });
        const topBody = s.text('returns `IRQ_WAKE_THREAD`', { x: 235, y: 360, size: 24, color: C.ink, visible: false });

        const arrow = s.arrow(424, 340, 494, 340, { color: C.muted, visible: false });

        const botRect = s.rect(500, 290, 410, 100, { color: C.teal, fill: FILL.teal, radius: 10, visible: false });
        const botHead = s.text('`thread_fn()`', { x: 705, y: 322, size: 26, color: C.teal, visible: false });
        const botBody = s.text('heavy work, may sleep', { x: 705, y: 360, size: 24, color: C.ink, visible: false });

        const note = s.text('Runs as kernel thread `irq/<N>-<name>` (SCHED_FIFO 50)', {
          x: 480, y: 445, size: 24, color: C.muted, visible: false,
        });
        const benefit = s.text('Preferred for new drivers: sleepable and RT-friendly', {
          x: 480, y: 505, size: 26, color: C.green, visible: false,
        });

        return { title, code, topRect, topHead, topBody, arrow, botRect, botHead, botBody, note, benefit };
      },
      steps: [
        { say: '`request_threaded_irq`{request threaded I-R-Q} registers both halves in one call: a quick-check function and a thread function.',
          do: (s, o) => s.all(o.title.fadeIn(), o.code.write()) },
        { say: 'The quick check runs in hard IRQ context. It checks that the interrupt came from this device, silences it, and returns `IRQ_WAKE_THREAD`{I-R-Q wake thread}.',
          do: (s, o) => {
            o.code.highlightLines([2]);
            return s.all(o.topRect.fadeIn(), o.topHead.fadeIn(), o.topBody.fadeIn());
          } },
        { say: 'That wakes the thread function. It runs in its own kernel thread, so it can sleep, take mutexes, and do the real work.',
          do: (s, o) => {
            o.code.highlightLines([3]);
            return s.all(o.arrow.draw(), o.botRect.fadeIn(), o.botHead.fadeIn(), o.botBody.fadeIn(), o.note.fadeIn());
          } },
        { say: 'Threaded IRQs are the preferred choice for new drivers: simple, sleepable, and a natural fit for real-time kernels.',
          do: (s, o) => { o.code.clearHighlights(); return o.benefit.fadeIn(); } },
      ],
    },

    /* ── 7. blanks-bh ── */
    { id: 'blanks-bh', kind: 'blanks', title: 'Bottom-half mechanisms',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about bottom-half processing.',
      lines: [
        ['\\text{Softirqs run in }', { id: 'b1', answer: { type: 'text', accept: ['softirq', 'interrupt', 'atomic'] }, width: 5 }, '\\text{ context.}'],
        ['\\text{Workqueues run in }', { id: 'b2', answer: { type: 'text', accept: ['process'] }, width: 5 }, '\\text{ context.}'],
        ['\\text{Threaded IRQ handlers run in }', { id: 'b3', answer: { type: 'text', accept: ['process', 'kernel thread', 'thread'] }, width: 5 }, '\\text{ context.}'],
      ],
      solution: [
        '**Softirq** (interrupt) context: no process behind it, so softirq handlers and the tasklets built on them cannot sleep.',
        '**Process** context: a `kworker` kernel thread runs each work item, so the handler can sleep, allocate memory, and take mutexes.',
        '**Process** context too: the thread function runs in a dedicated kernel thread named `irq/<N>-<name>`, scheduled like any other thread.',
      ],
    },

    /* ── interlude ── */

    /* ── 8. preempt-rt ── */
    { id: 'preempt-rt', title: 'PREEMPT_RT',
      scene(s) {
        const title = s.text('PREEMPT_RT: a fully preemptible kernel', { x: 480, y: 50, size: 28, color: C.red, visible: false });
        const ROWS = [185, 245, 305];
        const rowLbls = ['Hardirq handler', 'Softirq', '`spinlock_t`'].map((t, i) =>
          s.text(t, { x: 60, y: ROWS[i], size: 24, color: C.muted, ...L, visible: false }));

        const stdRect = s.rect(280, 90, 290, 250, { color: C.blue, fill: FILL.blue, radius: 10, visible: false });
        const stdHead = s.text('Standard', { x: 425, y: 122, size: 28, color: C.blue, weight: 600, visible: false });
        const stdCells = ['IRQs off', 'not preemptible', 'preemption off'].map((t, i) =>
          s.text(t, { x: 300, y: ROWS[i], size: 24, color: C.ink, ...L, visible: false }));

        const rtRect = s.rect(590, 90, 320, 250, { color: C.red, fill: FILL.red, radius: 10, visible: false });
        const rtHead = s.text('PREEMPT_RT', { x: 750, y: 122, size: 28, color: C.red, weight: 600, visible: false });
        const rtCells = ['irq/N kernel thread', 'preemptible thread', 'sleeping rt_mutex'].map((t, i) =>
          s.text(t, { x: 610, y: ROWS[i], size: 24, color: C.ink, ...L, visible: false }));
        const raw = s.text('`raw_spinlock_t` still spins (code that must never sleep)', {
          x: 480, y: 380, size: 24, color: C.muted, visible: false,
        });

        const goal = s.text('Goal: bounded worst-case latency', { x: 480, y: 450, size: 28, color: C.yellow, visible: false });
        const merged = s.text('In mainline since Linux 6.12 (2024), arm64 included', {
          x: 480, y: 505, size: 24, color: C.green, visible: false,
        });

        return { title, rowLbls, stdRect, stdHead, stdCells, rtRect, rtHead, rtCells, raw, goal, merged };
      },
      steps: [
        { say: 'In a standard kernel, hardirq handlers run with interrupts off, softirqs can\'t be preempted, and a held spinlock disables preemption. Each one can make an urgent task wait.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.rowLbls.map((t) => t.fadeIn()), o.stdRect.fadeIn(), o.stdHead.fadeIn(), ...o.stdCells.map((t) => t.fadeIn())) },
        { say: '`PREEMPT_RT`{preempt R-T} turns all three into things the scheduler controls. Hardirq handlers are forced into threads, softirqs run in preemptible threads, and spinlocks become sleeping `rt_mutex`{R-T mutex} locks. Only raw spinlocks still spin.',
          do: (s, o) => s.all(o.rtRect.fadeIn(), o.rtHead.fadeIn(), ...o.rtCells.map((t) => t.fadeIn()), o.raw.fadeIn()) },
        { say: 'The goal is bounded worst-case latency: a high-priority task can preempt almost any kernel code. `PREEMPT_RT`{preempt R-T} was merged into mainline in Linux 6.12, with arm64 support.',
          do: (s, o) => s.all(o.goal.fadeIn(), o.merged.fadeIn()) },
      ],
    },

    /* ── 9. comparison ── */
    { id: 'comparison', title: 'Bottom-half comparison',
      scene(s) {
        const COLS = [60, 280, 440, 600];
        const cols = ['Mechanism', 'Context', 'Can sleep?', 'Concurrency'].map((c, i) =>
          s.text(c, { x: COLS[i], y: 105, size: 24, color: C.muted, weight: 600, ...L, visible: false }));
        const rule = s.line(50, 135, 910, 135, { color: C.muted, width: 1.5, visible: false });

        const data = [
          ['Softirq', 'Softirq', 'No', 'Same one, many CPUs', C.purple],
          ['Tasklet', 'Softirq', 'No', 'One CPU at a time', C.orange],
          ['Workqueue', 'Process', 'Yes', 'Pool of kworkers', C.blue],
          ['Threaded IRQ', 'Process', 'Yes', 'Own irq/N thread', C.teal],
        ];
        const rows = data.map(([mech, ctx, sleep, conc, color], i) => {
          const y = 180 + i * 58;
          return [
            s.text(mech, { x: COLS[0], y, size: 26, color, ...L, visible: false }),
            s.text(ctx, { x: COLS[1], y, size: 26, color: C.ink, ...L, visible: false }),
            s.text(sleep, { x: COLS[2], y, size: 26, color: sleep === 'Yes' ? C.green : C.red, ...L, visible: false }),
            s.text(conc, { x: COLS[3], y, size: 26, color: C.ink, ...L, visible: false }),
          ];
        });

        const takeaway = s.text('New drivers: workqueues or threaded IRQs', { x: 480, y: 450, size: 28, color: C.green, visible: false });
        const core = s.text('Softirqs stay with core subsystems: networking, block, timers', {
          x: 480, y: 500, size: 24, color: C.muted, visible: false,
        });

        return { cols, rule, rows, takeaway, core };
      },
      steps: [
        { say: 'Let\'s put all four mechanisms side by side: where each runs, whether it can sleep, and how it runs in parallel.',
          do: (s, o) => s.all(...o.cols.map((c) => c.fadeIn()), o.rule.fadeIn()) },
        { say: 'Softirqs and tasklets run in softirq context, so neither can sleep. One softirq can run on many CPUs at once; one tasklet runs on only one CPU at a time.',
          do: (s, o) => s.all(...o.rows[0].map((c) => c.fadeIn()), ...o.rows[1].map((c) => c.fadeIn())) },
        { say: 'Workqueues and threaded IRQs run in process context, so they can sleep, take mutexes, and do blocking I/O. That is what new drivers should use; softirqs stay with core subsystems.',
          do: (s, o) => s.all(...o.rows[2].map((c) => c.fadeIn()), ...o.rows[3].map((c) => c.fadeIn()), o.takeaway.fadeIn(), o.core.fadeIn()) },
      ],
    },

    /* ── 10. workout-bh ── */
    { id: 'workout-bh', kind: 'workout', title: 'Design a top/bottom split',
      say: 'Work it out.',
      prompt: 'You are writing a driver for a temperature sensor on an I²C bus. When the sensor raises its interrupt, the driver must read the temperature over I²C (an I²C transfer sleeps) and update a sysfs attribute. Design the top-half / bottom-half split. Which mechanism do you choose, and why?',
      answer: { type: 'proof', noun: 'design' },
      hints: [
        'I²C transfers sleep. Which bottom halves are allowed to sleep?',
        'Can the hard-IRQ half even ask the sensor whether it fired? Asking means an I²C read.',
        'Look at `request_threaded_irq()` with no primary handler: what keeps the interrupt line quiet until the thread is done?',
      ],
      solution: [
        'Use `request_threaded_irq(irq, NULL, thread_fn, IRQF_ONESHOT, "tempsensor", dev)`. The hard-IRQ half cannot talk to the sensor at all, since every I²C transfer sleeps, so pass `NULL`: the kernel\'s default primary handler just returns `IRQ_WAKE_THREAD`. `IRQF_ONESHOT` keeps the line masked until the thread finishes, so the still-asserted interrupt does not fire again.',
        '`thread_fn` runs in the `irq/<N>-tempsensor` kernel thread. It reads the sensor\'s status and temperature registers over I²C (sleeping is fine here), returns `IRQ_NONE` if the sensor did not fire, otherwise stores the new value, calls `sysfs_notify()` and returns `IRQ_HANDLED`.',
        'Softirqs and tasklets fail because they run in softirq context and cannot sleep. A workqueue would also work, but then you must mask the interrupt yourself until the work runs; a threaded IRQ does that and ties both halves to one registration.',
      ],
      rubric: [
        'The I²C read happens in a context that can sleep (threaded IRQ thread or workqueue).',
        'The hard-IRQ part does no I²C transfer.',
        'The interrupt stays masked until the bottom half has handled it (`IRQF_ONESHOT` or equivalent).',
        'It explains why a softirq or tasklet cannot do the read.',
      ],
    },

    /* ── 11. explain-split ── */
    { id: 'explain-split', kind: 'explain', title: 'Why split interrupt handling?',
      say: 'Explain it back.',
      prompt: 'Why does the Linux kernel split interrupt handling into top and bottom halves? What would go wrong with a single monolithic handler?',
      points: [
        'The top half runs with interrupts disabled on the local CPU. If it takes too long, other interrupts wait, which raises latency and can overflow device buffers and lose data.',
        'The bottom half runs with interrupts re-enabled, so the system stays responsive while the deferred work is processed.',
        'The mechanisms trade off differently: softirqs and tasklets are fast but cannot sleep; workqueues and threaded IRQs run in process context and can sleep.',
        'PREEMPT_RT takes the split further: hardirq handlers and softirqs run in schedulable threads, giving bounded worst-case latency for real-time work.',
      ],
    },
  ],
};
