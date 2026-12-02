/**
 * Lecture · Bottom-half processing (os/PLAN.md § bottom-halves).
 * Top/bottom half split, softirqs, tasklets, workqueues, threaded IRQs, PREEMPT_RT.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const R = { anchor: [0.5, 0.5] };
const L = { anchor: [0, 0.5] };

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
        const device = s.rect(100, 400, 160, 80, { fill: FILL.orange, radius: 8 });
        const devLbl = s.text('NIC', { x: 180, y: 440, size: 24, color: C.orange });

        const cpu = s.rect(400, 100, 200, 100, { fill: FILL.blue, radius: 8 });
        const cpuLbl = s.text('CPU', { x: 500, y: 150, size: 26, color: C.blue });

        const irqArrow = s.arrow([180, 400], [460, 200], { color: C.red, visible: false });
        const irqLbl = s.text('IRQ!', { x: 300, y: 280, size: 22, color: C.red, visible: false });

        const topBox = s.rect(650, 80, 260, 100, { fill: FILL.red, radius: 8, visible: false });
        const topLbl = s.text('Top half\n• ACK hardware\n• Grab data\n• Schedule bottom half', {
          x: 780, y: 130, size: 16, color: C.red, ...R, visible: false,
        });

        const bottomBox = s.rect(650, 220, 260, 120, { fill: FILL.green, radius: 8, visible: false });
        const bottomLbl = s.text('Bottom half\n• Process data\n• Update state\n• Can sleep (maybe)', {
          x: 780, y: 280, size: 16, color: C.green, ...R, visible: false,
        });

        const danger = s.text('IRQs disabled in top half — every µs blocks all other interrupts', {
          x: 480, y: 520, size: 20, color: C.yellow, visible: false,
        });

        return { device, devLbl, cpu, cpuLbl, irqArrow, irqLbl, topBox, topLbl, bottomBox, bottomLbl, danger };
      },
      steps: [
        { say: 'When a device needs attention it fires an interrupt. The CPU drops what it is doing and jumps to the handler.',
          do: (s, o) => s.all(o.irqArrow.fadeIn(), o.irqLbl.fadeIn()) },
        { say: 'The interrupt handler — the top half — runs with interrupts disabled. It must acknowledge the hardware and get out fast.',
          do: (s, o) => s.all(o.topBox.fadeIn(), o.topLbl.fadeIn()) },
        { say: 'The heavy work is deferred to a bottom half that runs later, with interrupts re-enabled. This is the top/bottom half split.',
          do: (s, o) => s.all(o.bottomBox.fadeIn(), o.bottomLbl.fadeIn()) },
        { say: 'Every microsecond spent in the top half blocks all other interrupts on that CPU. That is why we defer.',
          do: (s, o) => o.danger.fadeIn() },
      ],
    },

    /* ── 2. softirq ── */
    { id: 'softirq', title: 'Softirqs',
      scene(s) {
        const title = s.text('Softirqs — fixed kernel bottom halves', { x: 480, y: 40, size: 26, color: C.yellow });

        const entries = [
          { name: 'HI_SOFTIRQ', desc: 'High-priority tasklets', color: C.orange },
          { name: 'TIMER_SOFTIRQ', desc: 'Timer callbacks', color: C.blue },
          { name: 'NET_TX_SOFTIRQ', desc: 'Network transmit', color: C.green },
          { name: 'NET_RX_SOFTIRQ', desc: 'Network receive', color: C.green },
          { name: 'BLOCK_SOFTIRQ', desc: 'Block device completion', color: C.purple },
          { name: 'TASKLET_SOFTIRQ', desc: 'Normal-priority tasklets', color: C.orange },
          { name: 'SCHED_SOFTIRQ', desc: 'Scheduler balancing', color: C.teal },
          { name: 'RCU_SOFTIRQ', desc: 'Read-copy-update callbacks', color: C.red },
        ].map((e, i) => {
          const ry = 90 + i * 56;
          return {
            name: s.text(e.name, { x: 60, y: ry, size: 18, color: e.color, ...L, visible: false }),
            desc: s.text(e.desc, { x: 420, y: ry, size: 18, color: C.muted, ...L, visible: false }),
          };
        });

        const note = s.text('Fixed at compile time — only ~10 entries. Cannot add from modules.', {
          x: 480, y: 550, size: 20, color: C.muted, visible: false,
        });

        return { title, entries, note };
      },
      steps: [
        { say: 'Softirqs are the lowest-level bottom-half mechanism. The kernel defines a fixed set at compile time — roughly ten entries.',
          do: (s, o) => o.title.fadeIn() },
        { say: 'Each softirq has a number and a handler. The network stack uses `NET_TX`{net T-X} and `NET_RX`{net R-X}. Timers, the block layer, the scheduler, and RCU all have their own.',
          do: async (s, o) => {
            for (const e of o.entries) {
              e.name.fadeIn();
              await e.desc.fadeIn();
            }
          },
        },
        { say: 'You cannot add new softirqs from a module — the set is fixed. Softirqs on different CPUs can run the same handler simultaneously, so the handler must be reentrant.',
          do: (s, o) => o.note.fadeIn() },
      ],
    },

    /* ── 3. tasklets ── */
    { id: 'tasklets', title: 'Tasklets (deprecated)',
      scene(s) {
        const title = s.text('Tasklets — built on softirqs', { x: 480, y: 50, size: 26, color: C.orange });

        const code = s.code(
          'DECLARE_TASKLET(my_tasklet, my_handler);\n\n' +
          '/* in top half */\n' +
          'tasklet_schedule(&my_tasklet);',
          { lang: 'c', x: 480, y: 220, size: 20 },
        );

        const props = [
          '• Same tasklet never runs on two CPUs simultaneously',
          '• Runs in softirq context — cannot sleep',
          '• ⚠ Deprecated — new code should use workqueues or threaded IRQs',
        ].map((t, i) => s.text(t, {
          x: 60, y: 380 + i * 45, size: 20,
          color: i === 2 ? C.red : C.muted, ...L, visible: false,
        }));

        return { title, code, props };
      },
      steps: [
        { say: 'Tasklets are built on top of softirqs but are dynamically allocatable. You declare one and schedule it from your top half.',
          do: (s, o) => s.all(o.title.fadeIn(), o.code.fadeIn()) },
        { say: 'The key guarantee: a given tasklet is serialised — it never runs on two CPUs at the same time. But it still runs in softirq context, so it cannot sleep.',
          do: (s, o) => s.all(o.props[0].fadeIn(), o.props[1].fadeIn()) },
        { say: 'Tasklets are deprecated in modern kernels. New drivers should use workqueues or threaded IRQs instead.',
          do: (s, o) => o.props[2].fadeIn() },
      ],
    },

    /* ── interlude ── */

    /* ── 4. try-bottom ── */
    { id: 'try-bottom', kind: 'try', title: 'NIC packet path',
    say: 'Your turn.',
      prompt: 'A network packet arrives. The NIC fires an IRQ. What does the **top half** do, and which softirq processes the packet?',
      answer: { type: 'choice', value: 'ack-netrx' },
      choices: [
        { id: 'ack-netrx', label: 'Top half ACKs the NIC and raises NET_RX_SOFTIRQ; the softirq runs NAPI to process the packet', why: 'Correct — the top half does minimal work and schedules NET_RX_SOFTIRQ, which calls into the NAPI polling loop.' },
        { id: 'top-processes', label: 'The top half processes the full packet with interrupts disabled', why: 'No — processing the full packet in the top half would block interrupts for far too long.' },
        { id: 'workqueue', label: 'Top half schedules a workqueue to process the packet', why: 'No — the network stack uses softirqs (NET_RX), not workqueues, for packet processing. Workqueues would add too much latency.' },
      ],
      hint: 'Think about which softirq numbers are dedicated to networking.',
      solution: [
        'The top half acknowledges the NIC and raises `NET_RX_SOFTIRQ`{net R-X softirq}.',
        'When softirqs run, the `NET_RX`{net R-X} handler invokes the NAPI polling loop, which pulls packets off the ring buffer and pushes them up the network stack.',
        'This two-phase design keeps the interrupt handler under a few microseconds while still processing packets at high throughput.',
      ],
    },

    /* ── 5. workqueue ── */
    { id: 'workqueue', title: 'Workqueues',
      scene(s) {
        const title = s.text('Workqueues — kernel threads', { x: 480, y: 40, size: 26, color: C.purple });

        const code = s.code(
          'static DECLARE_WORK(my_work, my_handler);\n\n' +
          '/* in top half or softirq */\n' +
          'schedule_work(&my_work);',
          { lang: 'c', x: 480, y: 180, size: 20 },
        );

        const threadBox = s.rect(80, 320, 800, 80, { fill: FILL.purple, radius: 8, visible: false });
        const threadLbl = s.text('kworker/0:1', { x: 140, y: 340, size: 18, color: C.purple, ...L, visible: false });
        const workItems = ['my_work', 'flush_io', 'fw_load'].map((w, i) =>
          s.text(w, { x: 350 + i * 180, y: 340, size: 18, color: C.muted, visible: false }),
        );

        const sleepOk = s.text('✓ Can sleep — allocate memory, take mutexes, do I/O', {
          x: 480, y: 440, size: 22, color: C.green, visible: false,
        });
        const sched = s.text('Runs in process context — fully schedulable', {
          x: 480, y: 490, size: 20, color: C.muted, visible: false,
        });

        return { title, code, threadBox, threadLbl, workItems, sleepOk, sched };
      },
      steps: [
        { say: 'Workqueues push deferred work onto kernel threads. You declare a work item and call `schedule_work`{schedule work} to enqueue it.',
          do: (s, o) => s.all(o.title.fadeIn(), o.code.fadeIn()) },
        { say: 'The kernel maintains a pool of `kworker`{k-worker} threads. Each one pulls work items from a queue and runs their handlers.',
          do: (s, o) => s.all(o.threadBox.fadeIn(), o.threadLbl.fadeIn(), ...o.workItems.map(w => w.fadeIn())) },
        { say: 'The big advantage: workqueue handlers run in process context. They can sleep, allocate memory, and take mutexes — things softirqs cannot do.',
          do: (s, o) => s.all(o.sleepOk.fadeIn(), o.sched.fadeIn()) },
      ],
    },

    /* ── 6. threaded-irq ── */
    { id: 'threaded-irq', title: 'Threaded IRQs',
      scene(s) {
        const title = s.text('request_threaded_irq()', { x: 480, y: 40, size: 26, color: C.teal });

        const code = s.code(
          'request_threaded_irq(irq,\n' +
          '    quick_check,   /* hardirq — return IRQ_WAKE_THREAD */\n' +
          '    thread_fn,     /* runs in kernel thread */\n' +
          '    flags, name, dev);',
          { lang: 'c', x: 480, y: 180, size: 18 },
        );

        const topHalf = s.rect(100, 330, 340, 70, { fill: FILL.red, radius: 8, visible: false });
        const topLbl = s.text('quick_check: is this my IRQ? → IRQ_WAKE_THREAD', {
          x: 270, y: 365, size: 15, color: C.red, ...R, visible: false,
        });

        const arrow = s.arrow([440, 365], [510, 365], { color: C.muted, visible: false });

        const botHalf = s.rect(520, 330, 380, 70, { fill: FILL.teal, radius: 8, visible: false });
        const botLbl = s.text('thread_fn: heavy processing, can sleep', {
          x: 710, y: 365, size: 15, color: C.teal, ...R, visible: false,
        });

        const note = s.text('Each threaded IRQ gets its own kernel thread: irq/<N>-<name>', {
          x: 480, y: 460, size: 20, color: C.muted, visible: false,
        });

        const benefit = s.text('Preferred for new drivers — clean, sleepable, RT-friendly', {
          x: 480, y: 520, size: 20, color: C.green, visible: false,
        });

        return { title, code, topHalf, topLbl, arrow, botHalf, botLbl, note, benefit };
      },
      steps: [
        { say: '`request_threaded_irq`{request threaded i-r-q} combines the top and bottom half into one API call. You supply a quick-check function and a thread function.',
          do: (s, o) => s.all(o.title.fadeIn(), o.code.fadeIn()) },
        { say: 'The quick-check runs in hard IRQ context. It verifies the interrupt is for this device and returns `IRQ_WAKE_THREAD`{i-r-q wake thread} to schedule the thread.',
          do: (s, o) => s.all(o.topHalf.fadeIn(), o.topLbl.fadeIn()) },
        { say: 'The thread function runs in its own kernel thread and can sleep, take mutexes, and do real work.',
          do: (s, o) => s.all(o.arrow.fadeIn(), o.botHalf.fadeIn(), o.botLbl.fadeIn(), o.note.fadeIn()) },
        { say: 'Threaded IRQs are the preferred approach for new drivers — clean, sleepable, and compatible with real-time kernels.',
          do: (s, o) => o.benefit.fadeIn() },
      ],
    },

    /* ── 7. blanks-bh ── */
    { id: 'blanks-bh', kind: 'blanks', title: 'Bottom-half mechanisms',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about bottom-half processing.',
      lines: [
      ["Softirqs run in ", { id: "b1", answer: { type: "text", value: "softirq", accept: ["softirq","interrupt"] }, width: 5 }, " context."],
      ["Workqueues run in ", { id: "b2", answer: { type: "text", value: "process", accept: ["process"] }, width: 5 }, " context."],
      ["Threaded IRQ handlers run in ", { id: "b3", answer: { type: "text", value: "process", accept: ["process","kernel thread"] }, width: 5 }, " context."],
    ],
      solution: [
        '`softirqs`{soft i-r-qs} are the fixed compile-time bottom halves, limited to about ten entries like NET_RX and TIMER.',
        '`process`{process} context — workqueue handlers run as kernel threads and can sleep, allocate memory, and take mutexes.',
        'A dedicated `kernel`{kernel} thread named `irq/<N>-<name>` runs the thread function, allowing it to sleep and be scheduled normally.',
      ],
    },

    /* ── interlude ── */

    /* ── 8. preempt-rt ── */
    { id: 'preempt-rt', title: 'PREEMPT_RT',
      scene(s) {
        const title = s.text('PREEMPT_RT — fully preemptible kernel', { x: 480, y: 40, size: 26, color: C.red });

        const stdBox = s.rect(60, 100, 400, 200, { fill: FILL.blue, radius: 10, visible: false });
        const stdLbl = s.text('Standard kernel', { x: 260, y: 130, size: 22, color: C.blue, visible: false });
        const stdItems = [
          'Softirqs run in interrupt context',
          'Hardirq handlers run with IRQs off',
          'Spinlocks disable preemption',
        ].map((t, i) => s.text('• ' + t, {
          x: 80, y: 170 + i * 40, size: 16, color: C.muted, ...L, visible: false,
        }));

        const rtBox = s.rect(500, 100, 420, 200, { fill: FILL.red, radius: 10, visible: false });
        const rtLbl = s.text('PREEMPT_RT', { x: 710, y: 130, size: 22, color: C.red, visible: false });
        const rtItems = [
          'Softirqs → ksoftirqd threads',
          'IRQ handlers → threaded IRQs',
          'Spinlocks → sleeping locks (rt_mutex)',
        ].map((t, i) => s.text('• ' + t, {
          x: 520, y: 170 + i * 40, size: 16, color: C.muted, ...L, visible: false,
        }));

        const goal = s.text('Goal: bounded worst-case latency — every code path is preemptible', {
          x: 480, y: 380, size: 20, color: C.yellow, visible: false,
        });
        const merged = s.text('Merged into mainline Linux 6.12 (2024)', {
          x: 480, y: 430, size: 18, color: C.green, visible: false,
        });

        return { title, stdBox, stdLbl, stdItems, rtBox, rtLbl, rtItems, goal, merged };
      },
      steps: [
        { say: 'The standard kernel runs softirqs and hardirq handlers in contexts that cannot be preempted. This creates unpredictable latency spikes.',
          do: (s, o) => s.all(o.title.fadeIn(), o.stdBox.fadeIn(), o.stdLbl.fadeIn(), ...o.stdItems.map(i => i.fadeIn())) },
        { say: '`PREEMPT_RT`{preempt R-T} converts all of these into schedulable threads. Softirqs become `ksoftirqd`{k-soft-i-r-q-d} threads. IRQ handlers become threaded IRQs. Spinlocks become sleeping `rt_mutex`{R-T mutex} locks.',
          do: (s, o) => s.all(o.rtBox.fadeIn(), o.rtLbl.fadeIn(), ...o.rtItems.map(i => i.fadeIn())) },
        { say: 'The goal is bounded worst-case latency: every code path can be preempted by a higher-priority task. `PREEMPT_RT`{preempt R-T} was merged into mainline Linux in version 6.12.',
          do: (s, o) => s.all(o.goal.fadeIn(), o.merged.fadeIn()) },
      ],
    },

    /* ── 9. comparison ── */
    { id: 'comparison', title: 'Bottom-half comparison',
      scene(s) {
        const hdr = s.text('Bottom-half comparison', { x: 480, y: 40, size: 26, color: C.yellow });

        const cols = ['Mechanism', 'Context', 'Can sleep?', 'Concurrency'].map((c, i) =>
          s.text(c, { x: 60 + i * 230, y: 90, size: 18, color: C.yellow, ...L }),
        );

        const data = [
          { mech: 'Softirq',      ctx: 'Interrupt', sleep: 'No',  conc: 'Per-CPU parallel', color: C.blue },
          { mech: 'Tasklet',      ctx: 'Interrupt', sleep: 'No',  conc: 'Serialised per-tasklet', color: C.orange },
          { mech: 'Workqueue',    ctx: 'Process',   sleep: 'Yes', conc: 'Kernel threads', color: C.purple },
          { mech: 'Threaded IRQ', ctx: 'Process',   sleep: 'Yes', conc: 'Dedicated thread', color: C.teal },
        ];

        const rows = data.map((r, i) => {
          const ry = 140 + i * 50;
          return {
            cells: [
              s.text(r.mech, { x: 60, y: ry, size: 18, color: r.color, ...L, visible: false }),
              s.text(r.ctx, { x: 290, y: ry, size: 18, color: C.muted, ...L, visible: false }),
              s.text(r.sleep, { x: 520, y: ry, size: 18, color: r.sleep === 'Yes' ? C.green : C.red, ...L, visible: false }),
              s.text(r.conc, { x: 750, y: ry, size: 18, color: C.muted, ...L, visible: false }),
            ],
          };
        });

        const takeaway = s.text('Modern drivers → workqueues or threaded IRQs. Softirqs reserved for core subsystems.', {
          x: 480, y: 380, size: 20, color: C.green, visible: false,
        });

        return { hdr, cols, rows, takeaway };
      },
      steps: [
        { say: 'Let us compare all four bottom-half mechanisms side by side.',
          do: (s, o) => s.all(o.hdr.fadeIn(), ...o.cols.map(c => c.fadeIn())) },
        { say: 'Softirqs and tasklets run in interrupt context — they cannot sleep. Softirqs run in parallel across CPUs; tasklets are serialised per instance.',
          do: (s, o) => s.all(...o.rows[0].cells.map(c => c.fadeIn()), ...o.rows[1].cells.map(c => c.fadeIn())) },
        { say: 'Workqueues and threaded IRQs run in process context. They can sleep, take mutexes, and do blocking I/O. These are what modern drivers should use.',
          do: (s, o) => s.all(...o.rows[2].cells.map(c => c.fadeIn()), ...o.rows[3].cells.map(c => c.fadeIn()), o.takeaway.fadeIn()) },
      ],
    },

    /* ── 10. workout-bh ── */
    { id: 'workout-bh', kind: 'workout', title: 'Design a top/bottom split',
    say: 'Work it out.',
      prompt: 'You are writing a driver for a temperature sensor connected via I²C. When the sensor fires an interrupt, your driver must read the temperature over I²C (which requires sleeping) and update a sysfs attribute. Design the top-half and bottom-half split. Which mechanism do you choose and why?',
      answer: { type: 'proof' },
      hints: [
        'I²C bus transactions can sleep — which bottom halves allow sleeping?',
        'Consider threaded IRQs: what would quick_check and thread_fn do?',
        'Think about why softirqs or tasklets would not work here.',
      ],
      solution: [
        'Use `request_threaded_irq`{request threaded i-r-q}. The top half (`quick_check`{quick check}) verifies the interrupt is from the temperature sensor and returns `IRQ_WAKE_THREAD`{i-r-q wake thread}.',
        'The bottom half (`thread_fn`{thread function}) reads the temperature register over I²C — a sleeping operation — and updates the sysfs attribute.',
        'Softirqs and tasklets cannot work because they run in interrupt context and cannot sleep. A workqueue would also work, but `request_threaded_irq`{request threaded i-r-q} is cleaner since it ties the top and bottom halves together in one API call.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 11. explain-split ── */
    { id: 'explain-split', kind: 'explain', title: 'Why split interrupt handling?',
    say: 'Explain it back.',
      prompt: 'Why does the Linux kernel split interrupt handling into top and bottom halves? What would go wrong with a single monolithic handler?',
      points: [
        'The top half runs with interrupts disabled on the local CPU. If it takes too long, other interrupts are missed or delayed, causing device timeouts and data loss.',
        'The bottom half runs with interrupts re-enabled, so the system stays responsive while processing the deferred work.',
        'Different bottom-half mechanisms offer different tradeoffs: softirqs are fast but limited; workqueues can sleep; threaded IRQs combine a clean API with full sleeping support.',
        'PREEMPT_RT takes the split further by converting all bottom halves into schedulable threads, achieving bounded worst-case latency for real-time workloads.',
      ],
    },
  ],
};
