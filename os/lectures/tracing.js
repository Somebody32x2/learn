import { C, FILL } from '../../lectern/src/core/stage.js';

// kprobes beat: the probed function's first four instructions, as a row of cells.
const CELL_X = [100, 297, 494, 691];
const CELL_W = 169;
const CELL_Y = 160;
const CELL_H = 56;
const MUTED_FILL = `color-mix(in srgb, ${C.muted} 12%, transparent)`;

export default {
  id: 'tracing',
  title: 'Kernel tracing: ftrace and eBPF',
  goals: [
    'ftrace function and event tracing',
    'Tracepoints, kprobes, and uprobes',
    'bpftrace one-liners for live inspection',
    'Static vs dynamic instrumentation tradeoffs',
  ],
  beats: [
    // ── 1. why-trace ──────────────────────────────────────────────
    {
      id: 'why-trace',
      title: 'You can\'t printf the kernel',
      scene(s) {
        const kern = s.rect(180, 340, 600, 200, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const kernLbl = s.text('Kernel (EL1)', { x: 480, y: 400, size: 36, color: C.red, anchor: [0.5, 0.5], visible: false });
        const wall = s.line(180, 290, 540, 290, { color: C.muted, dash: true, visible: false });
        const wallLbl = s.text('privilege boundary', { x: 560, y: 290, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const user = s.rect(180, 50, 600, 190, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const userLbl = s.text('User space (EL0)', { x: 480, y: 145, size: 36, color: C.blue, anchor: [0.5, 0.5], visible: false });
        const question = s.text('How do we see what happens in here?', {
          x: 480, y: 475, size: 28, color: C.yellow, anchor: [0.5, 0.5], visible: false,
        });
        return { kern, kernLbl, wall, wallLbl, user, userLbl, question };
      },
      steps: [
        { say: 'The kernel runs at `EL1`{E L one}, the privileged level, below a hard boundary — a normal debugger can\'t step inside it.', do: (s, o) => s.all(o.kern.fadeIn(), o.kernLbl.fadeIn(), o.wall.fadeIn(), o.wallLbl.fadeIn()) },
        { say: 'Your programs live above it, at `EL0`{E L zero}, where tools like gdb work fine.', do: (s, o) => s.all(o.user.fadeIn(), o.userLbl.fadeIn()) },
        { say: 'You could sprinkle `printk`{print k} calls into the kernel, but that means rebuilding and rebooting. So how do we watch the kernel without touching its source?', do: (s, o) => o.question.fadeIn() },
      ],
    },

    // ── 2. ftrace-basics ──────────────────────────────────────────
    {
      id: 'ftrace-basics',
      title: 'ftrace: the kernel\'s built-in tracer',
      scene(s) {
        const path = s.code('$ cd /sys/kernel/tracing\n$ cat available_tracers\nblk function_graph wakeup_dl wakeup_rt wakeup function nop', {
          lang: 'sh', x: 80, y: 60, size: 22, anchor: [0, 0], visible: false,
        });
        const enable = s.code('$ echo function > current_tracer\n$ cat trace\ncat-4211 [002] ..... 812.403101: ksys_read <-__arm64_sys_read\ncat-4211 [002] ..... 812.403102: vfs_read <-ksys_read\ncat-4211 [002] ..... 812.403102: rw_verify_area <-vfs_read', {
          lang: 'sh', x: 80, y: 215, size: 22, anchor: [0, 0], visible: false,
        });
        const note = s.text('Built into most distro kernels: nothing to install', {
          x: 480, y: 480, size: 26, color: C.muted, anchor: [0.5, 0.5], visible: false,
        });
        return { path, enable, note };
      },
      steps: [
        { say: '`ftrace`{f trace} lives in tracefs, a special filesystem mounted at `/sys/kernel/tracing`{sys kernel tracing}. As root, list the tracers it offers.', do: (s, o) => o.path.write() },
        { say: 'Write `function`{function} into `current_tracer`{current tracer}, then read `trace`{trace}: every kernel function call, with the task, the CPU, a timestamp and the caller.', do: (s, o) => o.enable.write() },
        { say: 'There\'s nothing to install: most distribution kernels build ftrace in, and while it\'s off it costs almost nothing.', do: (s, o) => o.note.fadeIn() },
      ],
    },

    // ── 3. tracepoints ───────────────────────────────────────────
    {
      id: 'tracepoints',
      title: 'Tracepoints: static instrumentation',
      scene(s) {
        const srcBox = s.rect(70, 50, 820, 250, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const srcLbl = s.text('Kernel source', { x: 480, y: 82, size: 26, color: C.blue, anchor: [0.5, 0.5], visible: false });
        const tp1 = s.code('// kernel/sched/core.c, in __schedule()\ntrace_sched_switch(preempt, prev, next, prev_state);', {
          lang: 'c', x: 110, y: 112, size: 22, anchor: [0, 0], visible: false,
        });
        const tp2 = s.code('// net/core/dev.c, in xmit_one()\ntrace_net_dev_xmit(skb, rc, dev, len);', {
          lang: 'c', x: 110, y: 200, size: 22, anchor: [0, 0], visible: false,
        });
        const desc = s.text('Maintained with the code and rarely changed, so tools can rely on them', {
          x: 480, y: 370, size: 26, color: C.green, anchor: [0.5, 0.5], width: 760, visible: false,
        });
        const count = s.text('A distro kernel has well over a thousand of them', {
          x: 480, y: 455, size: 26, color: C.muted, anchor: [0.5, 0.5], visible: false,
        });
        const countCmd = s.code('$ ls /sys/kernel/tracing/events', {
          lang: 'sh', x: 480, y: 485, size: 22, anchor: [0.5, 0], visible: false,
        });
        return { srcBox, srcLbl, tp1, tp2, desc, count, countCmd };
      },
      steps: [
        { say: 'Tracepoints are hooks that kernel developers place at important spots in the source. Switched off, each one is just a no-op instruction.', do: (s, o) => s.all(o.srcBox.fadeIn(), o.srcLbl.fadeIn()) },
        { say: 'For example, `trace_sched_switch`{trace sched switch} fires every time the scheduler switches from one task to another.', do: (s, o) => o.tp1.write() },
        { say: 'And `trace_net_dev_xmit`{trace net dev transmit} fires each time the kernel hands a packet to a network driver to send.', do: (s, o) => o.tp2.write() },
        { say: 'Because developers maintain them alongside the code, tracepoints rarely change — tools can depend on their fields.', do: (s, o) => o.desc.fadeIn() },
        { say: 'A distribution kernel has well over a thousand of them, one folder per subsystem under `/sys/kernel/tracing/events`{sys kernel tracing events}.', do: (s, o) => s.all(o.count.fadeIn(), o.countCmd.fadeIn()) },
      ],
    },

    // ── 4. try-tracepoint ─────────────────────────────────────────
    {
      id: 'try-tracepoint',
      kind: 'try',
      title: 'Spot the tracepoint',
      say: 'Your turn.',
      prompt: 'Which of these is a real kernel tracepoint category (a folder under `/sys/kernel/tracing/events`)?',
      answer: { type: 'choice', value: 'sched' },
      choices: [
        { id: 'sched', label: 'sched (scheduler events)', why: 'Correct: `sched:sched_switch` and `sched:sched_wakeup` are among the most-used tracepoints.' },
        { id: 'userprintf', label: 'userprintf (user-space prints)', why: 'There\'s no such category. A program\'s `printf` runs in user space; only the `write` syscall it ends in reaches the kernel.' },
        { id: 'malloc', label: 'malloc (heap allocations)', why: '`malloc` is a user-space libc function, not a kernel event. Tracing it takes a uprobe on libc.' },
      ],
      hint: 'Which of these happens entirely inside the kernel?',
      solution: ['The `sched` category holds tracepoints such as `sched_switch` and `sched_wakeup`, which fire on scheduler decisions. `printf` and `malloc` run in user space, so the kernel has no tracepoints for them.'],
    },

    // ── 5. kprobes ────────────────────────────────────────────────
    {
      id: 'kprobes',
      title: 'Kprobes: dynamic probes',
      scene(s) {
        const funcBox = s.rect(100, 60, 760, 70, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const funcLbl = s.text('do_sys_openat2()', { x: 480, y: 95, size: 26, color: C.red, font: 'mono', anchor: [0.5, 0.5], visible: false });
        const cells = CELL_X.map((x) => s.rect(x, CELL_Y, CELL_W, CELL_H, { color: C.muted, fill: MUTED_FILL, radius: 4, visible: false }));
        const cellLbls = CELL_X.map((x, i) => s.text(`insn ${i + 1}`, {
          x: x + CELL_W / 2, y: CELL_Y + CELL_H / 2, size: 24, color: C.muted, font: 'mono', anchor: [0.5, 0.5], visible: false,
        }));
        const brk = s.rect(CELL_X[0], CELL_Y, CELL_W, CELL_H, { color: C.purple, fill: FILL.purple, radius: 4, visible: false });
        const brkLbl = s.text('BRK', { x: CELL_X[0] + CELL_W / 2, y: CELL_Y + CELL_H / 2, size: 24, color: C.purple, font: 'mono', anchor: [0.5, 0.5], visible: false });
        const arrow = s.arrow(CELL_X[0] + CELL_W / 2, CELL_Y + CELL_H, CELL_X[0] + CELL_W / 2, 318, { color: C.purple, visible: false });
        const handler = s.rect(100, 320, 320, 96, { color: C.green, fill: FILL.green, radius: 4, visible: false });
        const handlerLbl = s.text('your handler', { x: 260, y: 350, size: 26, color: C.green, anchor: [0.5, 0.5], visible: false });
        const handlerSub = s.text('then the saved insn 1', { x: 260, y: 389, size: 24, color: C.muted, anchor: [0.5, 0.5], visible: false });
        const back = s.arrow(360, 318, CELL_X[1] + CELL_W / 2, CELL_Y + CELL_H + 4, { color: C.green, visible: false });
        const backLbl = s.text('resume', { x: 404, y: 268, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const note = s.text('Attach at runtime: no recompile, no reboot', {
          x: 480, y: 480, size: 26, color: C.muted, anchor: [0.5, 0.5], visible: false,
        });
        const uprobe = s.text('uprobes: the same trick on user-space code', {
          x: 480, y: 527, size: 26, color: C.blue, anchor: [0.5, 0.5], visible: false,
        });
        return { funcBox, funcLbl, cells, cellLbls, brk, brkLbl, arrow, handler, handlerLbl, handlerSub, back, backLbl, note, uprobe };
      },
      steps: [
        { say: 'What if there\'s no tracepoint where you need one? A kprobe attaches at run time to almost any kernel function, like this one and its first few instructions.', do: (s, o) => s.all(o.funcBox.fadeIn(), o.funcLbl.fadeIn(), ...o.cells.map((c) => c.fadeIn()), ...o.cellLbls.map((l) => l.fadeIn())) },
        { say: 'The kernel saves the probed instruction and overwrites it with a breakpoint — `BRK`{break} on ARM64, `INT3`{int three} on x86.', do: (s, o) => s.all(o.cells[0].fadeOut(), o.cellLbls[0].fadeOut(), o.brk.fadeIn(), o.brkLbl.fadeIn()) },
        { say: 'When the CPU hits it, the trap runs your handler, then the saved instruction, and execution resumes right after the probe.', do: async (s, o) => {
          await s.all(o.arrow.draw(), o.handler.fadeIn(), o.handlerLbl.fadeIn(), o.handlerSub.fadeIn());
          await s.all(o.back.draw(), o.backLbl.fadeIn());
        } },
        { say: 'No recompile, no reboot — you attach at run time. And uprobes play the same trick on functions in user-space programs.', do: async (s, o) => {
          await o.note.fadeIn();
          await o.uprobe.fadeIn();
        } },
      ],
    },

    // ── 6. ebpf-overview ──────────────────────────────────────────
    {
      id: 'ebpf-overview',
      title: 'eBPF: safe programs inside the kernel',
      scene(s) {
        const prog = s.rect(60, 110, 240, 120, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const progLbl = s.text('BPF program', { x: 180, y: 152, size: 26, color: C.blue, anchor: [0.5, 0.5], visible: false });
        const progSub = s.text('(bytecode)', { x: 180, y: 190, size: 24, color: C.blue, anchor: [0.5, 0.5], visible: false });
        const verifier = s.rect(360, 110, 240, 120, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false });
        const verLbl = s.text('Verifier', { x: 480, y: 170, size: 28, color: C.yellow, anchor: [0.5, 0.5], visible: false });
        const arrowV = s.arrow(300, 170, 360, 170, { color: C.muted, visible: false });
        const jit = s.rect(660, 110, 240, 120, { color: C.green, fill: FILL.green, radius: 8, visible: false });
        const jitLbl = s.text('JIT compiler', { x: 780, y: 152, size: 26, color: C.green, anchor: [0.5, 0.5], visible: false });
        const jitSub = s.text('→ native code', { x: 780, y: 190, size: 24, color: C.green, anchor: [0.5, 0.5], visible: false });
        const arrowJ = s.arrow(600, 170, 660, 170, { color: C.muted, visible: false });
        const hooks = s.text('Attach to: tracepoints · kprobes · uprobes · sockets · XDP · cgroups', {
          x: 480, y: 320, size: 24, color: C.teal, anchor: [0.5, 0.5], visible: false,
        });
        const safe = s.text('Bounded loops · every memory access checked · unsafe programs rejected at load', {
          x: 480, y: 420, size: 26, color: C.muted, anchor: [0.5, 0.5], width: 760, visible: false,
        });
        return { prog, progLbl, progSub, verifier, verLbl, arrowV, jit, jitLbl, jitSub, arrowJ, hooks, safe };
      },
      steps: [
        { say: 'eBPF lets you load small programs into the running kernel — without writing a kernel module.', do: (s, o) => s.all(o.prog.fadeIn(), o.progLbl.fadeIn(), o.progSub.fadeIn()) },
        { say: 'First the verifier checks your program: is every loop bounded? Does it touch only memory it\'s allowed to?', do: (s, o) => s.all(o.arrowV.draw(), o.verifier.fadeIn(), o.verLbl.fadeIn()) },
        { say: 'If it passes, the JIT compiles the bytecode to native ARM64 code, so it runs at full speed.', do: (s, o) => s.all(o.arrowJ.draw(), o.jit.fadeIn(), o.jitLbl.fadeIn(), o.jitSub.fadeIn()) },
        { say: 'eBPF isn\'t just for networking: programs attach to tracepoints, kprobes, uprobes, sockets, XDP, cgroups, and more.', do: (s, o) => o.hooks.fadeIn() },
        { say: 'That\'s why it\'s safe to run in production: a program that could loop forever or read wild memory is rejected at load time, before it ever runs.', do: (s, o) => o.safe.fadeIn() },
      ],
    },

    // ── 7. blanks-tracing ─────────────────────────────────────────
    {
      id: 'blanks-tracing',
      kind: 'blanks',
      title: 'Fill in the tracing concepts',
      say: 'Fill in the blanks.',
      prompt: 'Complete each statement about kernel tracing.',
      lines: [
        [{ tex: '\\text{Static instrumentation uses }\\blank{b1}\\text{.}', blanks: { b1: { answer: { type: 'text', accept: ['tracepoints', 'tracepoint'] }, width: 6, hint: 'Hooks developers write into the kernel source.' } } }],
        [{ tex: '\\text{Dynamic instrumentation uses }\\blank{b2}\\text{.}', blanks: { b2: { answer: { type: 'text', accept: ['kprobes', 'kprobe', 'kprobes and uprobes'] }, width: 6, hint: 'Probes the kernel plants at run time with a breakpoint.' } } }],
        [{ tex: '\\text{eBPF programs are checked by the }\\blank{b3}\\text{.}', blanks: { b3: { answer: { type: 'text', accept: ['verifier', 'eBPF verifier', 'BPF verifier'] }, width: 5, hint: 'It runs at load time, before the JIT.' } } }],
      ],
      solution: [
        'Static instrumentation uses **tracepoints**: hooks compiled into the kernel source.',
        'Dynamic instrumentation uses **kprobes** (and uprobes for user space): breakpoints planted at run time.',
        'eBPF programs are checked by the **verifier** at load time, before the JIT compiles them.',
      ],
    },

    // ── 8. bpftrace-demo ──────────────────────────────────────────
    {
      id: 'bpftrace-demo',
      title: 'bpftrace one-liners',
      scene(s) {
        const cmd = s.code("$ sudo bpftrace -e 'tracepoint:syscalls:sys_enter_openat\n    { printf(\"%s %s\\n\", comm, str(args.filename)); }'", {
          lang: 'sh', x: 480, y: 80, size: 22, anchor: [0.5, 0], visible: false,
        });
        const output = s.code('Attaching 1 probe...\ncat /etc/hostname\nvim /home/pi/.vimrc\nsshd /etc/passwd', {
          lang: 'plain', x: 110, y: 220, size: 22, anchor: [0, 0], visible: false,
        });
        const note = s.text('One line → a live view of a kernel event', {
          x: 480, y: 470, size: 26, color: C.green, anchor: [0.5, 0.5], visible: false,
        });
        return { cmd, output, note };
      },
      steps: [
        { say: '`bpftrace`{b p f trace} gives you awk-like one-liners, compiled to eBPF behind the scenes.', do: (s, o) => o.cmd.write() },
        { say: 'The first part picks the probe: the tracepoint that fires on entry to the `openat`{open at} syscall.', do: (s, o) => o.cmd.highlightLines([1]) },
        { say: 'The braces hold the action: print `comm`{comm}, the process name, and the file name argument.', do: (s, o) => { o.cmd.highlightLines([2]); } },
        { say: 'Run it and you see every file being opened on the system, live, until you press Ctrl-C.', do: async (s, o) => { o.cmd.clearHighlights(); await o.output.write(); } },
        { say: 'One line of bpftrace, and you\'re watching a kernel event as it happens.', do: (s, o) => o.note.fadeIn() },
      ],
    },

    // ── 9. perf-trace ─────────────────────────────────────────────
    {
      id: 'perf-trace',
      title: 'perf trace: a modern strace',
      scene(s) {
        const straceLbl = s.text('strace: ptrace stops the process at every syscall', { x: 80, y: 70, size: 26, color: C.red, anchor: [0, 0.5], visible: false });
        const strace = s.code('$ strace cat x\nclose(3)                                = 0', {
          lang: 'strace', x: 80, y: 100, size: 22, anchor: [0, 0], visible: false,
        });
        const perfLbl = s.text('perf trace: tracepoints log to a buffer', { x: 80, y: 230, size: 26, color: C.green, anchor: [0, 0.5], visible: false });
        const perf = s.code('$ perf trace cat x\n0.058 ( 0.001 ms): cat/4211 close(fd: 3) = 0', {
          lang: 'strace', x: 80, y: 260, size: 22, anchor: [0, 0], visible: false,
        });
        const diff = s.text('Under strace the process pauses at each syscall\'s entry and exit; under perf trace it never stops.', {
          x: 480, y: 440, size: 26, color: C.teal, anchor: [0.5, 0.5], width: 760, visible: false,
        });
        return { strace, straceLbl, perf, perfLbl, diff };
      },
      steps: [
        { say: 'You know `strace`{s trace}: it intercepts syscalls with `ptrace`{p trace}, but it adds serious overhead.', do: (s, o) => s.all(o.straceLbl.fadeIn(), o.strace.write()) },
        { say: '`perf trace`{perf trace} shows you the same calls, but it reads them from the kernel\'s syscall tracepoints instead.', do: (s, o) => s.all(o.perfLbl.fadeIn(), o.perf.write()) },
        { say: 'Under strace, the process stops at every syscall\'s entry and exit while strace reads it. Under perf trace, the kernel logs each event to a buffer and the process never stops — far cheaper in production.', do: (s, o) => o.diff.fadeIn() },
      ],
    },

    // ── 10. workout-bpftrace ──────────────────────────────────────
    {
      id: 'workout-bpftrace',
      kind: 'workout',
      title: 'Write a bpftrace one-liner',
      say: 'Work it out.',
      prompt: 'Write a bpftrace one-liner that counts how many times each process calls the `read` syscall, printing a summary on Ctrl-C.',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'The probe is the tracepoint `tracepoint:syscalls:sys_enter_read`.',
        '`@[comm] = count();` keeps one counter per process name.',
      ],
      solution: [
        "```\nsudo bpftrace -e 'tracepoint:syscalls:sys_enter_read { @[comm] = count(); }'\n```",
        'The probe fires on every entry to `read`. The map `@` is keyed by `comm`, the process name, and `count()` adds one per hit. bpftrace prints every map when it exits, so Ctrl-C shows each process with its count, sorted by value.',
      ],
      rubric: [
        'Probes the `read` syscall entry (`tracepoint:syscalls:sys_enter_read`).',
        'Keys a map by the process name (`@[comm]`).',
        'Counts with `count()`, letting bpftrace print the map on Ctrl-C.',
      ],
    },

    // ── 11. explain-observability ─────────────────────────────────
    {
      id: 'explain-observability',
      kind: 'explain',
      title: 'Static vs dynamic tracing',
      say: 'Explain it back.',
      prompt: 'When would you choose tracepoints (static) over kprobes (dynamic), and vice versa?',
      points: [
        'Tracepoints are maintained with the kernel source and rarely change, and each describes its fields in a `format` file, so long-lived tools can rely on them.',
        'Kprobes can attach to almost any kernel function, giving you visibility where no tracepoint exists, but function names and arguments can change between kernel versions and break the probe.',
        'A disabled tracepoint costs almost nothing (a no-op instruction the kernel patches into a jump when you enable it); every kprobe hit takes a breakpoint trap, which costs more per event.',
        'Use tracepoints for long-lived monitoring; use kprobes for ad-hoc debugging of a specific function.',
      ],
    },
  ],
};
