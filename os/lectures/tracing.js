import { C, FILL } from '../../lectern/src/core/stage.js';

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
        const kern = s.rect(180, 320, 600, 200, { fill: FILL.red, radius: 8 });
        const kernLbl = s.text('Kernel', { x: 480, y: 420, size: 36, color: C.red, anchor: [0.5, 0.5] });
        const wall = s.line(180, 320, 780, 320, { color: C.muted, dash: true });
        const wallLbl = s.text('privilege boundary', { x: 480, y: 300, size: 18, color: C.muted, anchor: [0.5, 1] });
        const user = s.rect(180, 80, 600, 200, { fill: FILL.blue, radius: 8, visible: false });
        const userLbl = s.text('User Space', { x: 480, y: 180, size: 36, color: C.blue, anchor: [0.5, 0.5], visible: false });
        const question = s.text('How do we see what happens in here?', {
          x: 480, y: 460, size: 22, color: C.yellow, anchor: [0.5, 0.5], visible: false,
        });
        return { kern, kernLbl, wall, wallLbl, user, userLbl, question };
      },
      steps: [
        { say: 'The kernel runs in privileged mode — your normal debugging tools can\'t reach it.', do: (s, o) => s.all(o.kern.fadeIn(), o.kernLbl.fadeIn(), o.wall.fadeIn(), o.wallLbl.fadeIn()) },
        { say: 'User-space programs live above the boundary.', do: (s, o) => s.all(o.user.fadeIn(), o.userLbl.fadeIn()) },
        { say: 'So how do we observe what\'s happening inside the kernel without modifying its source?', do: (s, o) => o.question.fadeIn() },
      ],
    },

    // ── 2. ftrace-basics ──────────────────────────────────────────
    {
      id: 'ftrace-basics',
      title: 'ftrace: the kernel\'s built-in tracer',
      scene(s) {
        const path = s.code('$ cd /sys/kernel/tracing\n$ cat available_tracers\nfunction function_graph nop', {
          lang: 'sh', x: 480, y: 140, size: 22, anchor: [0.5, 0], visible: false,
        });
        const enable = s.code('$ echo function > current_tracer\n$ cat trace\n  bash-1234  =>  do_sys_open\n  bash-1234  =>  vfs_read', {
          lang: 'sh', x: 480, y: 340, size: 22, anchor: [0.5, 0], visible: false,
        });
        const note = s.text('Zero install — it\'s compiled into the kernel', {
          x: 480, y: 560, size: 18, color: C.muted, anchor: [0.5, 0.5], visible: false,
        });
        return { path, enable, note };
      },
      steps: [
        { say: '`ftrace`{f trace} lives in a special filesystem already mounted on every modern Linux box.', do: (s, o) => o.path.write() },
        { say: 'Set the tracer to `function`{function} and read the trace file — you see every kernel function call.', do: (s, o) => o.enable.write() },
        { say: 'No packages to install. ftrace is compiled right into the kernel.', do: (s, o) => o.note.fadeIn() },
      ],
    },

    // ── 3. tracepoints ───────────────────────────────────────────
    {
      id: 'tracepoints',
      title: 'Tracepoints: static instrumentation',
      scene(s) {
        const srcBox = s.rect(60, 80, 400, 300, { fill: FILL.blue, radius: 8, visible: false });
        const srcLbl = s.text('Kernel source', { x: 260, y: 110, size: 22, color: C.blue, anchor: [0.5, 0.5], visible: false });
        const tp1 = s.code('trace_sched_switch(prev, next);', {
          lang: 'c', x: 260, y: 180, size: 20, anchor: [0.5, 0], visible: false,
        });
        const tp2 = s.code('trace_net_dev_xmit(skb, rc);', {
          lang: 'c', x: 260, y: 260, size: 20, anchor: [0.5, 0], visible: false,
        });
        const desc = s.text('Developers place hooks at key events.\nStable ABI — safe for tools to rely on.', {
          x: 700, y: 200, size: 20, color: C.green, anchor: [0.5, 0.5], width: 300, visible: false,
        });
        const count = s.text('~2 000+ tracepoints in a typical kernel', {
          x: 480, y: 480, size: 20, color: C.muted, anchor: [0.5, 0.5], visible: false,
        });
        return { srcBox, srcLbl, tp1, tp2, desc, count };
      },
      steps: [
        { say: 'Tracepoints are hooks that kernel developers place at important locations in the source.', do: (s, o) => s.all(o.srcBox.fadeIn(), o.srcLbl.fadeIn()) },
        { say: 'For example, `trace_sched_switch`{trace sched switch} fires every time the scheduler picks a new task.', do: (s, o) => o.tp1.write() },
        { say: 'And `trace_net_dev_xmit`{trace net dev transmit} fires when a packet leaves a network device.', do: (s, o) => o.tp2.write() },
        { say: 'Because developers maintain them, tracepoints are stable — tools can depend on their arguments.', do: (s, o) => o.desc.fadeIn() },
        { say: 'A typical kernel has over two thousand of them.', do: (s, o) => o.count.fadeIn() },
      ],
    },

    // ── 4. try-tracepoint ─────────────────────────────────────────
    {
      id: 'try-tracepoint',
      kind: 'try',
      title: 'Spot the tracepoint',
    say: 'Your turn.',
      prompt: 'Which of these is a real kernel tracepoint category?',
      answer: { type: 'choice', value: 'sched' },
      choices: [
        { id: 'sched', label: 'sched (scheduler events)', why: 'Correct — sched:sched_switch, sched:sched_wakeup and others are among the most-used tracepoints.' },
        { id: 'userprintf', label: 'userprintf (user-space prints)', why: 'There\'s no such tracepoint category. User-space printing doesn\'t go through kernel tracepoints.' },
        { id: 'malloc', label: 'malloc (heap allocations)', why: 'malloc is a user-space libc function, not a kernel event.' },
      ],
      hint: 'Think about which subsystem lives entirely inside the kernel.',
      solution: ['The `sched` category contains tracepoints like `sched_switch` and `sched_wakeup` that fire on scheduler decisions.'],
      rubric: ['Check your answer against the solution.'],
    },

    // ── 5. kprobes ────────────────────────────────────────────────
    {
      id: 'kprobes',
      title: 'Kprobes: dynamic probes',
      scene(s) {
        const funcBox = s.rect(100, 100, 760, 80, { fill: FILL.red, radius: 8 });
        const funcLbl = s.text('do_sys_openat2()', { x: 480, y: 140, size: 24, color: C.red, font: 'mono', anchor: [0.5, 0.5] });
        const instr = s.rect(200, 240, 160, 50, { fill: FILL.purple, radius: 4, visible: false });
        const instrLbl = s.text('BRK / INT3', { x: 280, y: 265, size: 18, color: C.purple, font: 'mono', anchor: [0.5, 0.5], visible: false });
        const arrow = s.arrow(280, 290, 280, 380, { color: C.purple, visible: false });
        const handler = s.rect(180, 380, 200, 60, { fill: FILL.green, radius: 4, visible: false });
        const handlerLbl = s.text('your handler', { x: 280, y: 410, size: 18, color: C.green, anchor: [0.5, 0.5], visible: false });
        const note = s.text('No recompile needed — attach at runtime to any function', {
          x: 480, y: 520, size: 18, color: C.muted, anchor: [0.5, 0.5], visible: false,
        });
        return { funcBox, funcLbl, instr, instrLbl, arrow, handler, handlerLbl, note };
      },
      steps: [
        { say: 'What if there\'s no tracepoint where you need one? Kprobes let you attach dynamically to any kernel function.', do: (s, o) => s.all(o.funcBox.fadeIn(), o.funcLbl.fadeIn()) },
        { say: 'The kernel replaces the first instruction with a breakpoint — `BRK`{break} on ARM64, `INT3`{int three} on x86.', do: (s, o) => s.all(o.instr.fadeIn(), o.instrLbl.fadeIn()) },
        { say: 'When the CPU hits it, control jumps to your handler, then resumes the original code.', do: (s, o) => s.all(o.arrow.draw(), o.handler.fadeIn(), o.handlerLbl.fadeIn()) },
        { say: 'No recompile, no reboot — just attach at runtime.', do: (s, o) => o.note.fadeIn() },
      ],
    },

    // ── 6. ebpf-overview ──────────────────────────────────────────
    {
      id: 'ebpf-overview',
      title: 'eBPF: safe programs inside the kernel',
      scene(s) {
        const prog = s.rect(80, 80, 240, 100, { fill: FILL.blue, radius: 8 });
        const progLbl = s.text('BPF program\n(bytecode)', { x: 200, y: 130, size: 20, color: C.blue, anchor: [0.5, 0.5], width: 200 });
        const verifier = s.rect(380, 80, 200, 100, { fill: FILL.yellow, radius: 8, visible: false });
        const verLbl = s.text('Verifier', { x: 480, y: 130, size: 24, color: C.yellow, anchor: [0.5, 0.5], visible: false });
        const arrowV = s.arrow(320, 130, 380, 130, { color: C.muted, visible: false });
        const jit = s.rect(640, 80, 200, 100, { fill: FILL.green, radius: 8, visible: false });
        const jitLbl = s.text('JIT compile\n→ native', { x: 740, y: 130, size: 20, color: C.green, anchor: [0.5, 0.5], width: 180, visible: false });
        const arrowJ = s.arrow(580, 130, 640, 130, { color: C.muted, visible: false });
        const hooks = s.text('Attach to: tracepoints · kprobes · sockets · XDP · cgroups …', {
          x: 480, y: 280, size: 20, color: C.teal, anchor: [0.5, 0.5], visible: false,
        });
        const safe = s.text('Guaranteed to terminate · no arbitrary memory access · no panics', {
          x: 480, y: 340, size: 18, color: C.muted, anchor: [0.5, 0.5], visible: false,
        });
        return { prog, progLbl, verifier, verLbl, arrowV, jit, jitLbl, arrowJ, hooks, safe };
      },
      steps: [
        { say: 'eBPF lets you load small programs into the kernel — without writing a module.', do: (s, o) => s.all(o.prog.fadeIn(), o.progLbl.fadeIn()) },
        { say: 'First the verifier checks your program: does it terminate? Does it access only safe memory?', do: (s, o) => s.all(o.arrowV.draw(), o.verifier.fadeIn(), o.verLbl.fadeIn()) },
        { say: 'If it passes, the JIT compiles the bytecode to native machine code for near-zero overhead.', do: (s, o) => s.all(o.arrowJ.draw(), o.jit.fadeIn(), o.jitLbl.fadeIn()) },
        { say: 'eBPF programs can attach to tracepoints, kprobes, network sockets, XDP, cgroups, and more.', do: (s, o) => o.hooks.fadeIn() },
        { say: 'The verifier guarantees safety — no infinite loops, no wild pointers, no kernel panics.', do: (s, o) => o.safe.fadeIn() },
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
      ["Static instrumentation uses ", { id: "b1", answer: { type: "text", value: "tracepoints", accept: ["tracepoints"] }, width: 6 }, "."],
      ["Dynamic instrumentation uses ", { id: "b2", answer: { type: "text", value: "kprobes", accept: ["kprobes"] }, width: 5 }, "."],
      ["eBPF programs are checked by the ", { id: "b3", answer: { type: "text", value: "verifier", accept: ["verifier"] }, width: 5 }, "."],
    ],
      solution: [
        'Tracepoints',
        'breakpoint',
        'verifier',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    // ── 8. bpftrace-demo ──────────────────────────────────────────
    {
      id: 'bpftrace-demo',
      title: 'bpftrace one-liners',
      scene(s) {
        const cmd = s.code("$ bpftrace -e 'tracepoint:syscalls:sys_enter_openat\n  { printf(\"%s %s\\n\", comm, str(args->filename)); }'", {
          lang: 'sh', x: 480, y: 120, size: 20, anchor: [0.5, 0], visible: false,
        });
        const output = s.code('Attaching 1 probe...\nbash   /etc/passwd\nvim    /home/user/.vimrc\ncat    /proc/self/status', {
          lang: 'plain', x: 480, y: 310, size: 20, anchor: [0.5, 0], visible: false,
        });
        const note = s.text('One line → live visibility into any kernel event', {
          x: 480, y: 540, size: 18, color: C.green, anchor: [0.5, 0.5], visible: false,
        });
        return { cmd, output, note };
      },
      steps: [
        { say: '`bpftrace`{b p f trace} gives you awk-like one-liners backed by eBPF.', do: (s, o) => o.cmd.write() },
        { say: 'This one-liner hooks the `openat`{open at} syscall tracepoint and prints the process name and file path.', do: (s, o) => o.cmd.highlightLines([1, 2]) },
        { say: 'Run it and you see every file being opened, live.', do: (s, o) => o.output.write() },
        { say: 'One line of bpftrace gives you live visibility into any kernel event.', do: (s, o) => o.note.fadeIn() },
      ],
    },

    // ── 9. perf-trace ─────────────────────────────────────────────
    {
      id: 'perf-trace',
      title: 'perf trace: a modern strace',
      scene(s) {
        const strace = s.code('$ strace ls\nopenat(AT_FDCWD, ".", O_RDONLY) = 3\nfstat(3, {st_mode=S_IFDIR}) = 0', {
          lang: 'strace', x: 240, y: 130, size: 19, anchor: [0.5, 0], visible: false,
        });
        const straceLbl = s.text('strace (ptrace — slow)', { x: 240, y: 100, size: 18, color: C.red, anchor: [0.5, 1], visible: false });
        const perf = s.code('$ perf trace ls\n0.000 openat(AT_FDCWD, ".") = 3\n0.012 fstat(3) = 0', {
          lang: 'strace', x: 720, y: 130, size: 19, anchor: [0.5, 0], visible: false,
        });
        const perfLbl = s.text('perf trace (tracepoints — fast)', { x: 720, y: 100, size: 18, color: C.green, anchor: [0.5, 1], visible: false });
        const diff = s.text('perf trace uses kernel tracepoints instead of ptrace,\navoiding two context switches per syscall.', {
          x: 480, y: 420, size: 20, color: C.teal, anchor: [0.5, 0.5], width: 600, visible: false,
        });
        return { strace, straceLbl, perf, perfLbl, diff };
      },
      steps: [
        { say: 'You know `strace`{s trace} — it intercepts syscalls via `ptrace`{p trace}, but adds serious overhead.', do: (s, o) => s.all(o.strace.write(), o.straceLbl.fadeIn()) },
        { say: '`perf trace`{perf trace} gives you the same output, but it hooks kernel tracepoints instead.', do: (s, o) => s.all(o.perf.write(), o.perfLbl.fadeIn()) },
        { say: 'That means no two-context-switch penalty per syscall — much lower overhead in production.', do: (s, o) => o.diff.fadeIn() },
      ],
    },

    // ── 10. workout-bpftrace ──────────────────────────────────────
    {
      id: 'workout-bpftrace',
      kind: 'workout',
      title: 'Write a bpftrace one-liner',
    say: 'Work it out.',
      prompt: 'Write a bpftrace one-liner that counts how many times each process calls the `read` syscall, printing a summary on Ctrl-C.',
      answer: { type: 'proof' },
      hints: [
        'The tracepoint is `tracepoint:syscalls:sys_enter_read`.',
        '`@[comm] = count();` aggregates by process name.',
      ],
      solution: [
        "```\nbpftrace -e 'tracepoint:syscalls:sys_enter_read { @[comm] = count(); }'\n```",
        'The `@[comm]` map keys on the process name and `count()` increments each hit. When you press Ctrl-C, bpftrace prints the sorted map automatically.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    // ── 11. explain-observability ─────────────────────────────────
    {
      id: 'explain-observability',
      kind: 'explain',
      title: 'Static vs dynamic tracing',
    say: 'Explain it back.',
      prompt: 'When would you choose tracepoints (static) over kprobes (dynamic), and vice versa?',
      points: [
        'Tracepoints have a stable ABI — arguments won\'t change between kernel versions, so production tools can rely on them.',
        'Kprobes can attach to any function, giving you visibility where no tracepoint exists, but they may break across kernel updates.',
        'Tracepoints have near-zero cost when disabled (a nop); kprobes always involve a breakpoint trap.',
        'Use tracepoints for long-lived monitoring; use kprobes for ad-hoc debugging of specific functions.',
      ],
    },
  ],
};
