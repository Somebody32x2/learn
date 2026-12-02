import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'interrupts',
  title: 'Interrupts and interrupt handlers',
  goals: [
    'Understand how hardware IRQs transfer control from a device to a handler',
    'Trace the six steps from interrupt signal to return-from-interrupt',
    'Know what code can and cannot run in interrupt context',
    'Register and share IRQ lines with request_irq',
  ],
  beats: [
    /* ── 1. interrupt-concept ── */
    { id: 'interrupt-concept', title: 'Device raises an IRQ',
      scene(s) {
        const cpu = s.rect(380, 80, 200, 100, { fill: FILL.blue, radius: 10 });
        const cpuLbl = s.text('CPU', { x: 480, y: 120, size: 28, color: C.blue });
        const prog = s.text('Running user program…', { x: 480, y: 160, size: 18, color: C.muted });

        const disk = s.rect(100, 350, 160, 100, { fill: FILL.green, radius: 10, visible: false });
        const diskLbl = s.text('Disk', { x: 180, y: 400, size: 22, color: C.green, visible: false });

        const nic = s.rect(400, 350, 160, 100, { fill: FILL.green, radius: 10, visible: false });
        const nicLbl = s.text('NIC', { x: 480, y: 400, size: 22, color: C.green, visible: false });

        const kbd = s.rect(700, 350, 160, 100, { fill: FILL.green, radius: 10, visible: false });
        const kbdLbl = s.text('Keyboard', { x: 780, y: 400, size: 22, color: C.green, visible: false });

        const irqLine = s.arrow(180, 350, 420, 180, { color: C.yellow, visible: false });
        const irqLbl = s.text('IRQ!', { x: 300, y: 250, size: 24, color: C.yellow, visible: false });

        const handler = s.text('→ CPU jumps to interrupt handler', {
          x: 480, y: 530, size: 22, color: C.red, visible: false,
        });
        return { cpu, cpuLbl, prog, disk, diskLbl, nic, nicLbl, kbd, kbdLbl, irqLine, irqLbl, handler };
      },
      steps: [
        { say: 'The CPU is happily executing a user program — maybe your editor or a game.',
          do: (s, o) => s.all(o.cpu.fadeIn(), o.cpuLbl.fadeIn(), o.prog.fadeIn()) },
        { say: 'Meanwhile, hardware devices sit on the bus: a disk, a network card, a keyboard.',
          do: (s, o) => s.all(o.disk.fadeIn(), o.diskLbl.fadeIn(), o.nic.fadeIn(), o.nicLbl.fadeIn(), o.kbd.fadeIn(), o.kbdLbl.fadeIn()) },
        { say: 'When a device needs attention — say the disk finished a read — it raises an interrupt request, an IRQ.',
          do: (s, o) => s.all(o.irqLine.fadeIn(), o.irqLbl.fadeIn()) },
        { say: 'The CPU stops what it was doing and jumps to a kernel function called the interrupt handler.',
          do: (s, o) => s.all(o.prog.fadeOut(), o.handler.fadeIn()) },
      ],
    },

    /* ── 2. vector-table ── */
    { id: 'vector-table', title: 'The interrupt vector table',
      scene(s) {
        const tbl = s.rect(300, 60, 360, 320, { fill: FILL.muted, radius: 10 });
        const title = s.text('Interrupt Vector Table', { x: 480, y: 90, size: 24, color: C.blue });
        const rows = [
          s.text('0  →  divide_error_handler', { x: 480, y: 140, size: 18, color: C.muted, visible: false }),
          s.text('1  →  debug_handler', { x: 480, y: 170, size: 18, color: C.muted, visible: false }),
          s.text('…', { x: 480, y: 200, size: 18, color: C.muted, visible: false }),
          s.text('14 →  page_fault_handler', { x: 480, y: 230, size: 18, color: C.muted, visible: false }),
          s.text('…', { x: 480, y: 260, size: 18, color: C.muted, visible: false }),
          s.text('32 →  timer_interrupt', { x: 480, y: 290, size: 18, color: C.yellow, visible: false }),
          s.text('33 →  keyboard_interrupt', { x: 480, y: 320, size: 18, color: C.yellow, visible: false }),
          s.text('34 →  disk_interrupt', { x: 480, y: 350, size: 18, color: C.yellow, visible: false }),
        ];
        const note = s.text('Entries 0–31: CPU exceptions    32+: device IRQs', {
          x: 480, y: 430, size: 20, color: C.green, visible: false,
        });
        const arm = s.text('ARM: exception vectors at 0xFFFF0000 (Reset, IRQ, FIQ, …)', {
          x: 480, y: 480, size: 18, color: C.purple, visible: false,
        });
        return { tbl, title, rows, note, arm };
      },
      steps: [
        { say: 'The CPU needs to know where to jump. It consults an array of handler addresses called the interrupt vector table, or I-V-T.',
          do: (s, o) => s.all(o.tbl.fadeIn(), o.title.fadeIn()) },
        { say: 'The first 32 entries on x86 are CPU exceptions — divide-by-zero, page faults, and so on.',
          do: (s, o) => s.all(...o.rows.slice(0, 5).map(r => r.fadeIn())) },
        { say: 'Entries 32 and above belong to device IRQs: the timer, keyboard, disk, network card.',
          do: (s, o) => s.all(...o.rows.slice(5).map(r => r.fadeIn()), o.note.fadeIn()) },
        { say: 'On ARM, the exception vector table lives at a fixed address and includes Reset, IRQ, and FIQ entries.',
          do: (s, o) => o.arm.fadeIn() },
      ],
    },


    /* ── 3. handler-flow ── */
    { id: 'handler-flow', title: 'Six steps of interrupt handling',
      scene(s) {
        const steps = [
          { n: '1', t: 'Save registers (CPU pushes state)' },
          { n: '2', t: 'Switch to kernel/interrupt stack' },
          { n: '3', t: 'Look up handler in vector table' },
          { n: '4', t: 'Call the handler function' },
          { n: '5', t: 'Acknowledge IRQ to hardware' },
          { n: '6', t: 'Restore state & return (iret)' },
        ];
        const boxes = steps.map((st, i) => {
          const y = 90 + i * 78;
          return {
            box: s.rect(200, y, 560, 60, { fill: i === 3 ? FILL.yellow : FILL.blue, radius: 8, visible: false }),
            num: s.text(st.n, { x: 240, y: y + 30, size: 24, color: C.red, visible: false }),
            lbl: s.text(st.t, { x: 510, y: y + 30, size: 20, color: i === 3 ? C.yellow : C.blue, visible: false }),
          };
        });
        return { boxes };
      },
      steps: [
        { say: 'An interrupt triggers a precise six-step sequence. First, the CPU saves the current registers onto the stack.',
          do: (s, o) => { const b = o.boxes[0]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Second, it switches to a dedicated kernel or interrupt stack — user-space stacks are too small.',
          do: (s, o) => { const b = o.boxes[1]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Third, the CPU reads the vector table to find the right handler address.',
          do: (s, o) => { const b = o.boxes[2]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Fourth, it calls the handler — this is your driver code doing the real work.',
          do: (s, o) => { const b = o.boxes[3]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Fifth, the handler acknowledges the interrupt to the hardware so it can fire again.',
          do: (s, o) => { const b = o.boxes[4]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Sixth, the CPU restores the saved registers and executes `iret`{eye-ret} to return to the interrupted code.',
          do: (s, o) => { const b = o.boxes[5]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
      ],
    },

    /* ── 4. try-interrupt ── */
    { id: 'try-interrupt', kind: 'try', title: 'Sleeping in interrupt context',
    say: 'Your turn.',
      prompt: 'Your interrupt handler calls `kmalloc(GFP_KERNEL)`{k-malloc GFP kernel}. What happens?',
      answer: { type: 'choice', value: 'bug-sleep' },
      choices: [
        { id: 'bug-sleep', label: 'BUG: scheduling while atomic — the kernel warns or crashes', why: 'Correct — GFP_KERNEL can sleep, but interrupt context cannot be scheduled away.' },
        { id: 'works', label: 'It works fine — kmalloc always succeeds', why: 'No — GFP_KERNEL may sleep waiting for memory, which is illegal in interrupt context.' },
        { id: 'returns-null', label: 'kmalloc returns NULL silently', why: 'No — the kernel detects the scheduling attempt and raises a BUG, not a quiet NULL.' },
      ],
      hint: 'Think about what `GFP_KERNEL`{GFP kernel} allows that interrupt context forbids.',
      solution: [
        'Interrupt handlers run with preemption disabled — they cannot sleep or be scheduled away.',
        '`kmalloc(GFP_KERNEL)`{k-malloc GFP kernel} is allowed to sleep while waiting for free pages.',
        'In interrupt context, use `GFP_ATOMIC`{GFP atomic} instead — it never sleeps, but may fail if memory is tight.',
      ],
    },

    /* ── 5. request-irq ── */
    { id: 'request-irq', title: 'Registering a handler with request_irq',
      scene(s) {
        const code = s.code([
          'int ret = request_irq(',
          '    irq_num,         /* IRQ line number  */',
          '    my_handler,      /* handler function  */',
          '    IRQF_SHARED,     /* flags             */',
          '    "my_device",     /* device name       */',
          '    dev_id           /* cookie for shared */',
          ');',
        ].join('\n'), { lang: 'c', x: 100, y: 80, size: 20 });

        const sig = s.code(
          'irqreturn_t my_handler(int irq, void *dev_id)',
          { lang: 'c', x: 100, y: 370, size: 20, visible: false },
        );

        const retvals = s.text('Returns IRQ_HANDLED or IRQ_NONE', {
          x: 480, y: 440, size: 20, color: C.green, visible: false,
        });

        const free = s.code('free_irq(irq_num, dev_id);', {
          lang: 'c', x: 100, y: 500, size: 20, visible: false,
        });
        return { code, sig, retvals, free };
      },
      steps: [
        { say: 'A driver registers its interrupt handler by calling `request_irq`{request IRQ}. It passes the IRQ number, a handler function pointer, flags, a name, and a device ID cookie.',
          do: (s, o) => o.code.fadeIn() },
        { say: 'The handler signature takes the IRQ number and the device ID pointer. It must return `IRQ_HANDLED`{IRQ handled} if it serviced the interrupt, or `IRQ_NONE`{IRQ none} if the interrupt was not for this device.',
          do: (s, o) => s.all(o.sig.fadeIn(), o.retvals.fadeIn()) },
        { say: 'When the driver unloads, it calls `free_irq`{free IRQ} with the same IRQ number and device ID to unregister.',
          do: (s, o) => o.free.fadeIn() },
      ],
    },


    /* ── 6. shared-irq ── */
    { id: 'shared-irq', title: 'Shared IRQ lines',
      scene(s) {
        const irqLine = s.rect(430, 60, 100, 480, { fill: FILL.yellow, radius: 6 });
        const irqLbl = s.text('IRQ 11', { x: 480, y: 90, size: 24, color: C.yellow });

        const devA = s.rect(100, 150, 250, 80, { fill: FILL.green, radius: 8, visible: false });
        const devALbl = s.text('NIC driver', { x: 225, y: 180, size: 20, color: C.green, visible: false });
        const arrowA = s.arrow(350, 190, 430, 190, { color: C.green, visible: false });

        const devB = s.rect(100, 300, 250, 80, { fill: FILL.purple, radius: 8, visible: false });
        const devBLbl = s.text('Sound card driver', { x: 225, y: 330, size: 20, color: C.purple, visible: false });
        const arrowB = s.arrow(350, 340, 430, 340, { color: C.purple, visible: false });

        const check = s.text('Each handler checks its own device status register', {
          x: 480, y: 570, size: 20, color: C.red, visible: false,
        });
        return { irqLine, irqLbl, devA, devALbl, arrowA, devB, devBLbl, arrowB, check };
      },
      steps: [
        { say: 'PCI devices often share the same physical IRQ line. Here, IRQ 11 is shared.',
          do: (s, o) => s.all(o.irqLine.fadeIn(), o.irqLbl.fadeIn()) },
        { say: 'The NIC driver registers on IRQ 11 with the `IRQF_SHARED`{IRQ F shared} flag.',
          do: (s, o) => s.all(o.devA.fadeIn(), o.devALbl.fadeIn(), o.arrowA.fadeIn()) },
        { say: 'The sound card driver also registers on IRQ 11. The kernel chains both handlers.',
          do: (s, o) => s.all(o.devB.fadeIn(), o.devBLbl.fadeIn(), o.arrowB.fadeIn()) },
        { say: 'When IRQ 11 fires, the kernel calls both handlers. Each one reads its device status register — if the device did not interrupt, it returns `IRQ_NONE`{IRQ none}.',
          do: (s, o) => o.check.fadeIn() },
      ],
    },

    /* ── 7. blanks-irq ── */
    { id: 'blanks-irq', kind: 'blanks', title: 'Interrupt vocabulary',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about interrupt handling.',
      lines: [
      ["Interrupt handlers run in ", { id: "b1", answer: { type: "text", value: "interrupt", accept: ["interrupt","IRQ","hardirq"] }, width: 5 }, " context."],
      ["They must not ", { id: "b2", answer: { type: "text", value: "sleep", accept: ["sleep","block"] }, width: 4 }, "."],
      ["Drivers register handlers with ", { id: "b3", answer: { type: "text", value: "request_irq", accept: ["request_irq"] }, width: 7 }, "."],
    ],
      solution: [
        'A device raises an **interrupt request** (`IRQ`{IRQ}).',
        'You must not **sleep** — functions like `mutex_lock`{mutex lock} or `kmalloc(GFP_KERNEL)`{k-malloc GFP kernel} are forbidden.',
        'A driver calls `request_irq`{request IRQ}, passing the IRQ number, handler, flags, name, and device ID.',
      ],
    },

    /* ── 8. interrupt-stack ── */
    { id: 'interrupt-stack', title: 'Per-CPU interrupt stacks',
      scene(s) {
        const cpus = [0, 1, 2, 3].map(i => {
          const x = 140 + i * 200;
          return {
            box: s.rect(x - 60, 200, 120, 240, { fill: FILL.blue, radius: 8 }),
            lbl: s.text(`CPU ${i}`, { x, y: 170, size: 20, color: C.blue }),
            stack: s.text('IRQ\nstack\n(16 KB)', { x, y: 320, size: 16, color: C.muted }),
          };
        });
        const note = s.text('Each CPU has its own interrupt stack — no locking needed for the stack itself', {
          x: 480, y: 510, size: 20, color: C.green, visible: false,
        });
        return { cpus, note };
      },
      steps: [
        { say: 'Linux gives each CPU its own dedicated interrupt stack, typically 16 kilobytes.',
          do: (s, o) => s.all(...o.cpus.flatMap(c => [c.box.fadeIn(), c.lbl.fadeIn(), c.stack.fadeIn()])) },
        { say: 'Because each CPU has a separate stack, interrupt handlers on different CPUs never contend for stack space.',
          do: (s, o) => o.note.fadeIn() },
      ],
    },


    /* ── 9. nesting ── */
    { id: 'nesting', title: 'Nesting and disabling IRQs',
      scene(s) {
        const timeline = s.rect(100, 280, 760, 6, { fill: FILL.muted, radius: 3 });
        const timeLbl = s.text('time →', { x: 890, y: 284, size: 16, color: C.muted });

        const irq1 = s.rect(160, 200, 300, 60, { fill: FILL.blue, radius: 6, visible: false });
        const irq1Lbl = s.text('IRQ 5 handler', { x: 310, y: 230, size: 18, color: C.blue, visible: false });

        const irq2 = s.rect(260, 120, 140, 60, { fill: FILL.red, radius: 6, visible: false });
        const irq2Lbl = s.text('IRQ 10', { x: 330, y: 150, size: 18, color: C.red, visible: false });

        const disable = s.code('local_irq_disable();\n/* critical section */\nlocal_irq_enable();', {
          lang: 'c', x: 520, y: 100, size: 18, visible: false,
        });

        const warn = s.text('Keep disabled regions tiny — every µs adds latency', {
          x: 480, y: 530, size: 20, color: C.yellow, visible: false,
        });
        return { timeline, timeLbl, irq1, irq1Lbl, irq2, irq2Lbl, disable, warn };
      },
      steps: [
        { say: 'On some architectures, a higher-priority interrupt can preempt a lower-priority handler.',
          do: (s, o) => s.all(o.timeline.fadeIn(), o.timeLbl.fadeIn(), o.irq1.fadeIn(), o.irq1Lbl.fadeIn()) },
        { say: 'Here, IRQ 10 arrives while IRQ 5 is being handled. The CPU nests the new handler on top.',
          do: (s, o) => s.all(o.irq2.fadeIn(), o.irq2Lbl.fadeIn()) },
        { say: 'If a handler needs exclusive access, it can call `local_irq_disable`{local IRQ disable} to mask interrupts on its CPU.',
          do: (s, o) => o.disable.fadeIn() },
        { say: 'But keep disabled regions tiny — every microsecond with interrupts off adds latency to every device.',
          do: (s, o) => o.warn.fadeIn() },
      ],
    },

    /* ── 10. workout-handler ── */
    { id: 'workout-handler', kind: 'workout', title: 'Write a pseudocode handler',
    say: 'Work it out.',
      prompt: 'Write pseudocode for a keyboard interrupt handler. It should read the scancode from the device register, convert it to a character, and wake up any process waiting for input.',
      answer: { type: 'proof' },
      hints: [
        'Read the scancode with something like `inb(KBD_DATA_PORT)`{in-b KBD data port}.',
        'Use a lookup table to convert the scancode to a character.',
        'Wake the waiting process with `wake_up`{wake up} on a wait queue.',
      ],
      solution: [
        'A minimal keyboard handler:',
        '```\nirqreturn_t kbd_handler(int irq, void *dev_id) {\n    u8 scancode = inb(KBD_DATA_PORT);\n    char ch = scancode_to_char[scancode];\n    buffer_enqueue(ch);\n    wake_up(&kbd_wait_queue);\n    return IRQ_HANDLED;\n}\n```',
        'The handler reads hardware, stashes data in a buffer, and wakes any blocked reader. No sleeping, no heavy work.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 11. explain-latency ── */
    { id: 'explain-latency', kind: 'explain', title: 'Why handlers must be fast',
    say: 'Explain it back.',
      prompt: 'Why must interrupt handlers finish as quickly as possible? What happens to the rest of the system while a handler runs?',
      points: [
        'While an interrupt handler runs, the interrupted code — user process or even another kernel path — is frozen on that CPU.',
        'If the handler is slow, other interrupts queue up, increasing latency for every device: network packets, disk completions, timer ticks.',
        'Long handlers can cause missed deadlines in real-time tasks and dropped data on devices without large buffers.',
        'Linux splits work into a fast "top half" (the handler) and a deferred "bottom half" (softirq, tasklet, or workqueue) to keep handlers short.',
      ],
    },
  ],
};
