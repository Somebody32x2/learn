import { C, FILL } from '../../lectern/src/core/stage.js';

const fadeAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeIn()));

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
        const cpu = s.rect(320, 50, 320, 110, { fill: FILL.blue, radius: 10 });
        const cpuLbl = s.text('CPU', { x: 480, y: 88, size: 28, color: C.blue });
        const prog = s.text('Running your program', { x: 480, y: 130, size: 24, color: C.muted });
        const handler = s.text('Running IRQ handler', { x: 480, y: 130, size: 24, color: C.purple, visible: false });

        const gic = s.rect(290, 230, 380, 80, { fill: FILL.purple, radius: 10, visible: false });
        const gicLbl = s.text('Interrupt controller (GIC)', { x: 480, y: 270, size: 24, color: C.purple, visible: false });

        const devs = [['Disk', 80], ['NIC', 380], ['Keyboard', 680]].map(([name, x]) => ({
          box: s.rect(x, 410, 200, 90, { fill: FILL.green, radius: 10, visible: false }),
          lbl: s.text(name, { x: x + 100, y: 455, size: 24, color: C.green, visible: false }),
        }));
        // every device's interrupt line ends at the GIC
        const wires = [
          s.line(180, 410, 370, 310, { color: C.muted, width: 3, visible: false }),
          s.line(480, 410, 480, 310, { color: C.muted, width: 3, visible: false }),
          s.line(780, 410, 590, 310, { color: C.muted, width: 3, visible: false }),
        ];

        const irqIn = s.arrow(180, 410, 370, 310, { color: C.yellow, visible: false });
        const irqLbl = s.text('IRQ', { x: 222, y: 348, size: 24, color: C.yellow, visible: false });
        const irqUp = s.arrow(480, 230, 480, 162, { color: C.yellow, visible: false });
        return { cpu, cpuLbl, prog, handler, gic, gicLbl, devs, wires, irqIn, irqLbl, irqUp };
      },
      steps: [
        { say: 'The CPU is running your program: an editor, a game, anything.',
          do: (s, o) => s.all(o.cpu.fadeIn(), o.cpuLbl.fadeIn(), o.prog.fadeIn()) },
        { say: 'Meanwhile, devices work on their own: a disk, a network card, a keyboard.',
          do: (s, o) => fadeAll(s, o.devs.flatMap((d) => [d.box, d.lbl])) },
        { say: 'Their interrupt lines don\'t go straight to the CPU. On the Pi 5 they all end at one interrupt controller, Arm\'s GIC.',
          do: (s, o) => fadeAll(s, [o.gic, o.gicLbl, ...o.wires]) },
        { say: 'When the disk finishes a read, it raises an interrupt request, an IRQ, on its line.',
          do: (s, o) => s.all(o.irqIn.draw(), o.irqLbl.fadeIn()) },
        { say: 'The GIC forwards it to a CPU. The CPU stops between two instructions and jumps into the kernel, to the interrupt handler.',
          do: async (s, o) => {
            await o.irqUp.draw({ duration: 500 });
            await s.all(o.prog.fadeOut(), o.handler.fadeIn());
          } },
      ],
    },

    /* ── 2. vector-table ── */
    { id: 'vector-table', title: 'The interrupt vector table',
      scene(s) {
        const tbl = s.rect(60, 50, 500, 270, { fill: FILL.muted, radius: 10 });
        const title = s.text('Vector table at VBAR_EL1', { x: 310, y: 85, size: 24, color: C.blue });
        const rows = [
          ['+0x400', 'Synchronous', 'el0t_64_sync'],
          ['+0x480', 'IRQ', 'el0t_64_irq'],
          ['+0x500', 'FIQ', 'el0t_64_fiq'],
          ['+0x580', 'SError', 'el0t_64_error'],
        ].map(([off, kind, fn], i) => {
          const y = 140 + i * 45;
          return [
            s.text(off, { x: 84, y, size: 22, font: 'mono', color: C.muted, anchor: [0, 0.5], visible: false }),
            s.text(kind, { x: 180, y, size: 24, color: C.ink, anchor: [0, 0.5], visible: false }),
            s.text(fn, { x: 335, y, size: 22, font: 'mono', color: C.muted, anchor: [0, 0.5], visible: false }),
          ];
        });

        const gic = s.rect(600, 50, 300, 270, { fill: FILL.purple, radius: 10, visible: false });
        const gicTitle = s.text('GIC interrupt IDs', { x: 750, y: 85, size: 24, color: C.purple, visible: false });
        const ids = [['0–15', 'SGI (IPIs)'], ['16–31', 'PPI (per-CPU)'], ['32+', 'SPI (devices)']].map(([r, what], i) => {
          const y = 140 + i * 45;
          return [
            s.text(r, { x: 620, y, size: 22, font: 'mono', color: C.purple, anchor: [0, 0.5], visible: false }),
            s.text(what, { x: 712, y, size: 24, color: C.ink, anchor: [0, 0.5], visible: false }),
          ];
        });
        const ask = s.arrow(560, 185, 598, 185, { color: C.yellow, visible: false });

        const x86Box = s.rect(60, 370, 840, 120, { fill: FILL.muted, radius: 10, visible: false });
        const x86 = s.text('x86 is different: one 256-entry table, the IDT. Vectors 0–31 are CPU exceptions; 32 and up are device IRQs.', {
          x: 480, y: 430, size: 24, width: 800, color: C.ink, visible: false,
        });
        return { tbl, title, rows, gic, gicTitle, ids, ask, x86Box, x86 };
      },
      steps: [
        { say: 'Where does the CPU jump? On AArch64, the register `VBAR_EL1`{V-bar E L one} points at the exception vector table: 16 slots, four kinds of exception for each of four sources. Here is the block for exceptions from a 64-bit user program.',
          do: (s, o) => s.all(o.tbl.fadeIn(), o.title.fadeIn()) },
        { say: 'Each slot handles one kind. Synchronous exceptions come from the instruction itself, like a system call or a page fault; IRQ is a device asking for attention. FIQ and SError are the rare fast-interrupt and system-error cases.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => fadeAll(s, r)), 250) },
        { say: 'So every device IRQ lands in the same slot. The kernel then asks the GIC for the interrupt ID: 0 to 15 are interrupts between CPUs, 16 to 31 are private to one CPU, like its timer, and 32 and up are device interrupts.',
          do: (s, o) => s.all(...o.rows[1].map((t) => t.recolor(C.yellow)), o.ask.draw(), o.gic.fadeIn(), o.gicTitle.fadeIn(), ...o.ids.flat().map((t) => t.fadeIn())) },
        { say: 'Here\'s the trap if you learned x86 first. There, one 256-entry table mixes both: vectors 0 to 31 are CPU exceptions, 32 and up are device IRQs. On Arm, the vector table only sorts by kind, and the GIC numbers the devices.',
          do: (s, o) => s.all(o.x86Box.fadeIn(), o.x86.fadeIn()) },
      ],
    },


    /* ── 3. handler-flow ── */
    { id: 'handler-flow', title: 'Six steps of interrupt handling',
      scene(s) {
        const steps = [
          'CPU saves PC and PSTATE, masks IRQs, enters EL1',
          'Jumps to the IRQ slot: VBAR_EL1 + 0x480',
          'Entry code saves x0–x30, switches to IRQ stack',
          'Reads interrupt ID from GIC, calls driver handler',
          'Signals end of interrupt (EOI) to the GIC',
          'Restores registers, eret to interrupted code',
        ];
        const boxes = steps.map((t, i) => {
          const y = 50 + i * 84;
          const hot = i === 3;
          return {
            box: s.rect(100, y, 760, 64, { fill: hot ? FILL.yellow : FILL.blue, radius: 8, visible: false }),
            num: s.text(String(i + 1), { x: 140, y: y + 32, size: 24, color: C.red, visible: false }),
            lbl: s.text(t, { x: 180, y: y + 32, size: 24, color: hot ? C.yellow : C.blue, anchor: [0, 0.5], visible: false }),
          };
        });
        return { boxes };
      },
      steps: [
        { say: 'An IRQ starts a fixed sequence. First, the hardware: the CPU finishes its current instruction, saves the program counter in `ELR_EL1`{E L R E L one} and the processor state in `SPSR_EL1`{S P S R E L one}, masks further IRQs, and switches to the kernel\'s exception level, EL1.',
          do: (s, o) => { const b = o.boxes[0]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Second, it jumps into the vector table, to the IRQ slot: `VBAR_EL1`{V-bar E L one} plus `0x480`{hex 4 80} for an interrupt that hit a user program.',
          do: (s, o) => { const b = o.boxes[1]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Third, Linux\'s entry code saves all the general registers on the task\'s kernel stack, then switches to this CPU\'s own IRQ stack.',
          do: (s, o) => { const b = o.boxes[2]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Fourth, the kernel reads the GIC\'s acknowledge register to learn which interrupt it is, finds the IRQ\'s descriptor, and calls the driver\'s handler. That handler is the only part a driver writes.',
          do: (s, o) => { const b = o.boxes[3]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Fifth, the kernel\'s interrupt code tells the GIC the interrupt is finished, so that line can be delivered again.',
          do: (s, o) => { const b = o.boxes[4]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
        { say: 'Sixth, it restores the registers and executes `eret`{E-ret}, which reloads the program counter and processor state. Unless the kernel reschedules first, the interrupted code picks up exactly where it was.',
          do: (s, o) => { const b = o.boxes[5]; return s.all(b.box.fadeIn(), b.num.fadeIn(), b.lbl.fadeIn()); } },
      ],
    },

    /* ── 4. try-interrupt ── */
    { id: 'try-interrupt', kind: 'try', title: 'Sleeping in interrupt context',
    say: 'Your turn.',
      prompt: 'Your interrupt handler calls `kmalloc(size, GFP_KERNEL)`. What happens?',
      answer: { type: 'choice', value: 'bug-sleep' },
      choices: [
        { id: 'bug-sleep', label: 'A bug: the allocation may sleep, and interrupt context cannot sleep', why: 'Correct. `GFP_KERNEL` lets the allocator sleep to reclaim memory, but a handler is not a task the scheduler can put to sleep. A debug kernel reports "BUG: sleeping function called from invalid context"; a real sleep gives "scheduling while atomic" and can hang the CPU.' },
        { id: 'works', label: 'It works fine: kmalloc always succeeds', why: 'It can look fine while free memory is plentiful, because the allocator never has to wait. Under memory pressure `GFP_KERNEL` sleeps to reclaim pages, and that is illegal in interrupt context.' },
        { id: 'returns-null', label: 'kmalloc notices the context and returns NULL', why: 'No: kmalloc does not fail because of where it is called. `NULL` only means no memory; the danger here is sleeping, which the kernel reports as a BUG.' },
      ],
      hint: 'Think about what `GFP_KERNEL` allows the allocator to do that interrupt context forbids.',
      solution: [
        'A handler runs in interrupt (atomic) context: it borrowed the CPU from whatever was running, so there is no task of its own to put to sleep.',
        '`GFP_KERNEL` allows the allocator to sleep while it reclaims or writes back pages. Calling it from a handler is a bug even on the runs where it happens not to sleep.',
        'In interrupt context use `GFP_ATOMIC`: it never sleeps, dips into emergency reserves, and may return `NULL`, so check the result.',
      ],
    },

    /* ── 5. request-irq ── */
    { id: 'request-irq', title: 'Registering a handler with request_irq',
      scene(s) {
        const code = s.code([
          'int ret = request_irq(',
          '    irq,             /* Linux IRQ number  */',
          '    my_handler,      /* handler function  */',
          '    IRQF_SHARED,     /* flags             */',
          '    "my_device",     /* name in /proc     */',
          '    dev);            /* dev_id cookie     */',
          'if (ret)             /* 0 or -errno       */',
          '    return ret;',
        ].join('\n'), { lang: 'c', x: 80, y: 50, size: 22, anchor: [0, 0], visible: false });

        const sig = s.code(
          'irqreturn_t my_handler(int irq, void *dev_id);',
          { lang: 'c', x: 80, y: 345, size: 22, anchor: [0, 0], visible: false },
        );

        const retvals = s.text('Returns IRQ_HANDLED (mine) or IRQ_NONE (not mine)', {
          x: 80, y: 410, size: 24, color: C.green, anchor: [0, 0.5], visible: false,
        });

        const free = s.code('free_irq(irq, dev);', {
          lang: 'c', x: 80, y: 460, size: 22, anchor: [0, 0], visible: false,
        });
        return { code, sig, retvals, free };
      },
      steps: [
        { say: 'A driver registers its handler with `request_irq`{request IRQ}: the IRQ number, the handler function, flags, a name, and a device cookie. On the Pi, that number comes from the device tree, through `platform_get_irq`{platform get IRQ}.',
          do: (s, o) => o.code.fadeIn() },
        { say: 'The handler gets the IRQ number and the cookie back. It returns `IRQ_HANDLED`{IRQ handled} if its device raised the interrupt, or `IRQ_NONE`{IRQ none} if it did not.',
          do: (s, o) => s.all(o.sig.fadeIn(), o.retvals.fadeIn()) },
        { say: 'When the driver is removed, it calls `free_irq`{free IRQ} with the same IRQ number and cookie; the cookie says which handler to remove.',
          do: (s, o) => o.free.fadeIn() },
      ],
    },


    /* ── 6. shared-irq ── */
    { id: 'shared-irq', title: 'Shared IRQ lines',
      scene(s) {
        const irqLine = s.rect(430, 50, 100, 380, { fill: FILL.yellow, radius: 6, visible: false });
        const irqLbl = s.text('IRQ 11', { x: 480, y: 85, size: 24, color: C.yellow, visible: false });

        const devA = s.rect(90, 140, 260, 80, { fill: FILL.green, radius: 8, visible: false });
        const devALbl = s.text('NIC driver', { x: 220, y: 180, size: 24, color: C.green, visible: false });
        const arrowA = s.arrow(350, 180, 430, 180, { color: C.green, visible: false });

        const devB = s.rect(90, 290, 260, 80, { fill: FILL.purple, radius: 8, visible: false });
        const devBLbl = s.text('Sound card driver', { x: 220, y: 330, size: 24, color: C.purple, visible: false });
        const arrowB = s.arrow(350, 330, 430, 330, { color: C.purple, visible: false });

        const callA = s.arrow(530, 180, 580, 180, { color: C.muted, width: 3, visible: false });
        const retA = s.text('nic_irq → IRQ_HANDLED', { x: 590, y: 180, size: 22, font: 'mono', color: C.green, anchor: [0, 0.5], visible: false });
        const callB = s.arrow(530, 330, 580, 330, { color: C.muted, width: 3, visible: false });
        const retB = s.text('snd_irq → IRQ_NONE', { x: 590, y: 330, size: 22, font: 'mono', color: C.muted, anchor: [0, 0.5], visible: false });

        const check = s.text('Each handler checks its own device\'s status register', {
          x: 480, y: 495, size: 24, color: C.red, visible: false,
        });
        return { irqLine, irqLbl, devA, devALbl, arrowA, devB, devBLbl, arrowB, callA, retA, callB, retB, check };
      },
      steps: [
        { say: 'Legacy PCI interrupt lines are often shared by several devices. Here, two devices sit on Linux IRQ 11.',
          do: (s, o) => s.all(o.irqLine.fadeIn(), o.irqLbl.fadeIn()) },
        { say: 'The NIC driver registers on IRQ 11 with the `IRQF_SHARED`{IRQ F shared} flag and a cookie unique to its device.',
          do: (s, o) => s.all(o.devA.fadeIn(), o.devALbl.fadeIn(), o.arrowA.draw()) },
        { say: 'The sound card driver registers too, also with `IRQF_SHARED`{IRQ F shared}, and the kernel keeps both handlers in a list for the line. If either one left the flag off, the second `request_irq`{request IRQ} would fail with `EBUSY`{E busy}.',
          do: (s, o) => s.all(o.devB.fadeIn(), o.devBLbl.fadeIn(), o.arrowB.draw()) },
        { say: 'Say the NIC fires. The kernel calls every handler on the list, and each reads its own device\'s status register: the NIC\'s handler finds work and returns `IRQ_HANDLED`{IRQ handled}; the sound card\'s finds none and returns `IRQ_NONE`{IRQ none}.',
          do: (s, o) => s.all(o.callA.draw(), o.retA.fadeIn(), o.callB.draw(), o.retB.fadeIn(), o.check.fadeIn()) },
      ],
    },

    /* ── 7. blanks-irq ── */
    { id: 'blanks-irq', kind: 'blanks', title: 'Interrupt vocabulary',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about interrupt handling.',
      lines: [
        ['\\text{Interrupt handlers run in }', { id: 'b1', answer: { type: 'text', value: 'interrupt', accept: ['interrupt', 'atomic', 'IRQ', 'hardirq', 'hard IRQ'] }, width: 5 }, '\\text{ context.}'],
        ['\\text{So they must never }', { id: 'b2', answer: { type: 'text', value: 'sleep', accept: ['sleep', 'block'] }, width: 4 }, '\\text{.}'],
        ['\\text{Drivers register handlers with }', { id: 'b3', answer: { type: 'text', value: 'request_irq', accept: ['request\\_irq', 'request_irq', 'request_irq()'] }, width: 7 }, '\\text{.}'],
      ],
      solution: [
        'Interrupt handlers run in **interrupt** (atomic) context: they borrowed the CPU from whatever was running, so there is no task of their own.',
        'So they must never **sleep**: no `mutex_lock`, no `msleep`, no `kmalloc(GFP_KERNEL)`. Use spinlocks and `GFP_ATOMIC` instead.',
        'Drivers register handlers with **request_irq**, passing the IRQ number, the handler, flags, a name and the `dev_id` cookie.',
      ],
    },

    /* ── 8. interrupt-stack ── */
    { id: 'interrupt-stack', title: 'Per-CPU interrupt stacks',
      scene(s) {
        const cpus = [0, 1, 2, 3].map((i) => {
          const x = 180 + i * 200;
          return {
            box: s.rect(x - 90, 110, 180, 310, { fill: FILL.blue, radius: 8, visible: false }),
            lbl: s.text(`CPU ${i}`, { x, y: 150, size: 24, color: C.blue, visible: false }),
            stack: s.rect(x - 75, 200, 150, 190, { fill: FILL.purple, radius: 6, visible: false }),
            name: s.text('IRQ stack', { x, y: 275, size: 24, color: C.purple, visible: false }),
            size: s.text('16 KB', { x, y: 315, size: 24, color: C.muted, visible: false }),
          };
        });
        const note = s.text('One stack per CPU: nothing shared, so nothing to lock', {
          x: 480, y: 490, size: 24, color: C.green, visible: false,
        });
        return { cpus, note };
      },
      steps: [
        { say: 'Where does a handler\'s stack come from? On arm64, Linux gives each of the Pi 5\'s four cores its own 16 kilobyte IRQ stack, and the entry code switches onto it.',
          do: (s, o) => fadeAll(s, o.cpus.flatMap((c) => [c.box, c.lbl, c.stack, c.name, c.size])) },
        { say: 'Only its own CPU uses each stack, and handlers on one CPU never overlap, so no lock is needed. And a deep handler can\'t overflow the kernel stack of the task it interrupted.',
          do: (s, o) => o.note.fadeIn() },
      ],
    },


    /* ── 9. nesting ── */
    { id: 'nesting', title: 'Nesting and disabling IRQs',
      scene(s) {
        const timeline = s.rect(80, 240, 720, 6, { fill: FILL.muted, radius: 3, visible: false });
        const timeLbl = s.text('time →', { x: 850, y: 243, size: 24, color: C.muted, visible: false });

        const irq1 = s.rect(140, 160, 300, 64, { fill: FILL.blue, radius: 6, visible: false });
        const irq1Lbl = s.text('IRQ 5 handler', { x: 290, y: 192, size: 24, color: C.blue, visible: false });
        const masked = s.text('IRQs masked while a handler runs', { x: 375, y: 272, size: 24, color: C.muted, visible: false });

        const arrive = s.arrow(260, 88, 260, 156, { color: C.yellow, visible: false });
        const arriveLbl = s.text('IRQ 10 raised → pending', { x: 260, y: 66, size: 24, color: C.yellow, visible: false });

        const wait = s.arrow(264, 140, 448, 140, { color: C.yellow, width: 3, dash: true, visible: false });
        const waitLbl = s.text('waits', { x: 356, y: 118, size: 24, color: C.yellow, visible: false });
        const irq2 = s.rect(450, 160, 160, 64, { fill: FILL.red, radius: 6, visible: false });
        const irq2Lbl = s.text('IRQ 10', { x: 530, y: 192, size: 24, color: C.red, visible: false });

        const save = s.code('unsigned long flags;\nlocal_irq_save(flags);    /* mask, remember */\n/* short critical section */\nlocal_irq_restore(flags); /* as it was */', {
          lang: 'c', x: 80, y: 315, size: 22, anchor: [0, 0], visible: false,
        });

        const warn = s.text('Keep masked regions tiny: every µs adds latency', {
          x: 480, y: 510, size: 24, color: C.yellow, visible: false,
        });
        return { timeline, timeLbl, irq1, irq1Lbl, masked, arrive, arriveLbl, wait, waitLbl, irq2, irq2Lbl, save, warn };
      },
      steps: [
        { say: 'Can an interrupt interrupt a handler? The GIC has priorities, so the hardware could nest them, but Linux doesn\'t: every handler runs with interrupts masked on its CPU.',
          do: (s, o) => fadeAll(s, [o.timeline, o.timeLbl, o.irq1, o.irq1Lbl, o.masked]) },
        { say: 'Here, IRQ 10 is raised for this CPU while IRQ 5\'s handler runs. It does not nest: the GIC holds it pending.',
          do: (s, o) => s.all(o.arrive.draw(), o.arriveLbl.fadeIn()) },
        { say: 'When IRQ 5\'s handler returns and interrupts are unmasked, the GIC delivers IRQ 10 and its handler runs. The time it waited is interrupt latency.',
          do: (s, o) => s.all(o.wait.draw(), o.waitLbl.fadeIn(), o.irq2.fadeIn(), o.irq2Lbl.fadeIn()) },
        { say: 'Ordinary kernel code can mask interrupts too. `local_irq_save`{local IRQ save} masks them on this CPU and remembers the old state; `local_irq_restore`{local IRQ restore} puts it back, which is safer than a plain `local_irq_disable`{local IRQ disable} and enable pair.',
          do: (s, o) => o.save.fadeIn() },
        { say: 'But keep masked regions tiny: while they last, every interrupt routed to this CPU waits, just like IRQ 10 did.',
          do: (s, o) => o.warn.fadeIn() },
      ],
    },

    /* ── 10. workout-handler ── */
    { id: 'workout-handler', kind: 'workout', title: 'Write a pseudocode handler',
    say: 'Work it out.',
      prompt: 'Write pseudocode for a keyboard interrupt handler on a shared line. It should check that its device raised the interrupt, read the scancode from the device\'s data register, convert it to a character, and wake up any process waiting for input.',
      answer: { type: 'proof', noun: 'handler' },
      hints: [
        'The `dev_id` cookie is your device struct. On AArch64 device registers are memory-mapped, so read them with `readl(base + offset)`; there is no x86-style `inb`.',
        'If the status register says no data is ready, return `IRQ_NONE`: the interrupt belongs to another device on the line.',
        'Index a lookup table with the scancode, push the character into a buffer, and call `wake_up_interruptible` on the wait queue the reader sleeps on.',
      ],
      solution: [
        'A minimal keyboard handler:',
        '```c\nirqreturn_t kbd_irq(int irq, void *dev_id)\n{\n    struct kbd *kbd = dev_id;\n\n    if (!(readl(kbd->regs + KBD_STATUS) & KBD_RX_READY))\n        return IRQ_NONE;            /* not ours */\n\n    u8 sc = readl(kbd->regs + KBD_DATA) & 0xff;\n    kfifo_put(&kbd->buf, keymap[sc]);\n    wake_up_interruptible(&kbd->wait);\n    return IRQ_HANDLED;\n}\n```',
        'Reading the data register also clears the device\'s interrupt. The handler only touches hardware, stashes the character and wakes the reader: no sleeping, no heavy work.',
      ],
      rubric: [
        'Returns `IRQ_NONE` when its device did not raise the interrupt.',
        'Reads the scancode from the device register and converts it with a table.',
        'Buffers the character and wakes the waiting reader with `wake_up` (or `wake_up_interruptible`).',
        'Never sleeps: no `mutex_lock`, `msleep` or `GFP_KERNEL` allocation; returns `IRQ_HANDLED`.',
      ],
    },

    /* ── 11. explain-latency ── */
    { id: 'explain-latency', kind: 'explain', title: 'Why handlers must be fast',
    say: 'Explain it back.',
      prompt: 'Why must interrupt handlers finish as quickly as possible? What happens to the rest of the system while a handler runs?',
      points: [
        'While a handler runs, the code it interrupted (a user process or another kernel path) is frozen on that CPU.',
        'Interrupts are masked on that CPU, so every other interrupt routed there waits: network packets, disk completions and timer ticks all see more latency.',
        'Long handlers can make real-time tasks miss deadlines and drop data on devices with small buffers.',
        'Linux splits the work: a short top half (the handler) acknowledges the device, and a bottom half (softirq, tasklet, workqueue or threaded IRQ) does the rest later with interrupts on.',
      ],
    },
  ],
};
