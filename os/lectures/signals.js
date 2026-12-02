import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'signals',
  title: 'Signals',
  goals: [
    'Name the most common POSIX signals and their default actions',
    'Install a handler with sigaction and understand the sa struct',
    'Explain signal masks and per-thread blocking with sigprocmask',
    'Identify async-signal-safe functions and avoid reentrant traps',
  ],
  beats: [
    /* ── 1. signal-concept ── */
    { id: 'signal-concept', title: 'Software interrupts',
      scene(s) {
        const kernelBox = s.rect(330, 80, 300, 80, { fill: FILL.blue, radius: 10 });
        const kernelLabel = s.text('Kernel', { x: 480, y: 115, size: 24, color: C.blue });
        const procBox = s.rect(330, 320, 300, 100, { fill: FILL.green, radius: 10, visible: false });
        const procLabel = s.text('Process', { x: 480, y: 360, size: 24, color: C.green, visible: false });
        const sigArrow = s.arrow(480, 160, 480, 320, { color: C.orange, visible: false });
        const sigLabel = s.text('signal', { x: 530, y: 240, size: 22, color: C.orange, visible: false });
        const note = s.text('Asynchronous notification — delivered at next return to user space', {
          x: 480, y: 500, size: 20, color: C.muted, visible: false });
        return { kernelBox, kernelLabel, procBox, procLabel, sigArrow, sigLabel, note };
      },
      steps: [
        { say: 'A signal is a software interrupt that the kernel delivers to a process.',
          do: (s, o) => s.all(o.kernelBox.fadeIn(), o.kernelLabel.fadeIn()) },
        { say: 'The process is running its own code — it did not ask for this notification. The kernel forces the interruption.',
          do: (s, o) => s.all(o.procBox.fadeIn(), o.procLabel.fadeIn()) },
        { say: 'Signals are asynchronous: the kernel sends one, and it arrives the next time the process returns to user space.',
          do: (s, o) => s.all(o.sigArrow.fadeIn(), o.sigLabel.fadeIn(), o.note.fadeIn()) },
      ],
    },

    /* ── 2. common-signals ── */
    { id: 'common-signals', title: 'Common signals',
      scene(s) {
        const header = s.text('Signal          Default       Source', {
          x: 480, y: 80, size: 20, color: C.muted, font: 'mono' });
        const rows = [
          ['SIGINT   (2)', 'Terminate', 'Ctrl-C'],
          ['SIGTERM (15)', 'Terminate', 'kill command'],
          ['SIGKILL  (9)', 'Terminate', 'uncatchable'],
          ['SIGSEGV (11)', 'Core dump', 'bad memory'],
          ['SIGCHLD (17)', 'Ignore',    'child exits'],
          ['SIGSTOP (19)', 'Stop',      'uncatchable'],
        ];
        const rowTexts = rows.map((r, i) =>
          s.text(`${r[0]}    ${r[1].padEnd(12)} ${r[2]}`, {
            x: 480, y: 130 + i * 46, size: 19, color: i === 2 || i === 5 ? C.red : C.blue,
            font: 'mono', visible: false,
          })
        );
        const killNote = s.text('SIGKILL and SIGSTOP cannot be caught, blocked, or ignored', {
          x: 480, y: 430, size: 20, color: C.red, visible: false });
        return { header, rowTexts, killNote };
      },
      steps: [
        { say: 'Here are the six signals you will encounter most often. Each has a number, a default action, and a typical source.',
          do: (s, o) => s.all(...o.rowTexts.slice(0, 3).map(t => t.fadeIn())) },
        { say: '`SIGSEGV`{sig segv} dumps core on a bad memory access. `SIGCHLD`{sig child} notifies a parent when a child exits — its default is to do nothing.',
          do: (s, o) => s.all(...o.rowTexts.slice(3, 5).map(t => t.fadeIn())) },
        { say: '`SIGSTOP`{sig stop} freezes a process just like `SIGKILL`{sig kill} terminates it — neither can be caught, blocked, or ignored.',
          do: (s, o) => s.all(o.rowTexts[5].fadeIn(), o.killNote.fadeIn()) },
      ],
    },

    /* ── 3. sigaction ── */
    { id: 'sigaction', title: 'Installing a handler with sigaction',
      scene(s) {
        const code = s.code(
          'struct sigaction sa;\n' +
          'sa.sa_handler = my_handler;\n' +
          'sigemptyset(&sa.sa_mask);\n' +
          'sa.sa_flags = SA_RESTART;\n' +
          'sigaction(SIGINT, &sa, NULL);',
          { lang: 'c', x: 480, y: 160, size: 20, anchor: [0.5, 0.5] });
        const handlerBox = s.rect(60, 320, 260, 80, { fill: FILL.green, radius: 8, visible: false });
        const handlerLabel = s.text('sa_handler', { x: 190, y: 350, size: 20, color: C.green, visible: false });
        const maskBox = s.rect(350, 320, 260, 80, { fill: FILL.purple, radius: 8, visible: false });
        const maskLabel = s.text('sa_mask', { x: 480, y: 350, size: 20, color: C.purple, visible: false });
        const flagsBox = s.rect(640, 320, 260, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const flagsLabel = s.text('sa_flags', { x: 770, y: 350, size: 20, color: C.yellow, visible: false });
        const restartNote = s.text('SA_RESTART: auto-retry interrupted syscalls (read, write, …)', {
          x: 480, y: 470, size: 18, color: C.muted, visible: false });
        const sigNote = s.text('Prefer sigaction over signal() — portable, explicit, no races', {
          x: 480, y: 520, size: 18, color: C.orange, visible: false });
        return { code, handlerBox, handlerLabel, maskBox, maskLabel, flagsBox, flagsLabel, restartNote, sigNote };
      },
      steps: [
        { say: 'To install a signal handler you fill a `sigaction`{sig action} struct and pass it to the `sigaction`{sig action} syscall.',
          do: (s, o) => o.code.write() },
        { say: 'The struct has three key fields. `sa_handler`{s a handler} is the function to call. `sa_mask`{s a mask} lists extra signals to block while the handler runs. `sa_flags`{s a flags} controls behavior.',
          do: (s, o) => s.all(o.handlerBox.fadeIn(), o.handlerLabel.fadeIn(), o.maskBox.fadeIn(), o.maskLabel.fadeIn(), o.flagsBox.fadeIn(), o.flagsLabel.fadeIn()) },
        { say: '`SA_RESTART`{s a restart} is the most common flag — it tells the kernel to automatically retry interrupted system calls like `read`{read} and `write`{write}.',
          do: (s, o) => o.restartNote.fadeIn() },
        { say: 'Always use `sigaction`{sig action} instead of the old `signal`{signal} function. It is portable, explicit, and avoids race conditions.',
          do: (s, o) => o.sigNote.fadeIn() },
      ],
    },

    /* ── 4. try-signal ── */
    { id: 'try-signal', kind: 'try', title: 'Can\'t catch SIGKILL',
      say: 'Your turn.',
      prompt: 'A programmer installs a handler for `SIGKILL`{sig kill} with `sigaction`{sig action}. The process then receives `SIGKILL`{sig kill}. What happens?',
      answer: { type: 'choice', value: 'terminated' },
      choices: [
        { id: 'terminated', label: 'The process is terminated — handler never runs', why: 'Correct — the kernel enforces SIGKILL; sigaction returns EINVAL for it.' },
        { id: 'handler', label: 'The handler runs normally', why: 'No — SIGKILL cannot be caught. The kernel ignores the sigaction call.' },
        { id: 'blocked', label: 'The signal is blocked and queued', why: 'No — SIGKILL cannot be blocked either. It is always delivered immediately.' },
      ],
      hint: 'SIGKILL is special — the kernel enforces it unconditionally.',
      solution: ['`SIGKILL`{sig kill} and `SIGSTOP`{sig stop} cannot be caught, blocked, or ignored. The `sigaction`{sig action} call itself fails with `EINVAL`{E I N VAL}. The process is terminated immediately.'],
    },

    /* ── 5. delivery-mechanism ── */
    { id: 'delivery-mechanism', title: 'Signal delivery in four steps',
      scene(s) {
        const steps = [
          { label: '1. Generate', desc: 'Set bit in target\'s pending mask', color: C.blue },
          { label: '2. Check', desc: 'On return to user space, kernel checks pending & ~blocked', color: C.green },
          { label: '3. Handler', desc: 'Push sigframe, divert to handler', color: C.orange },
          { label: '4. sigreturn', desc: 'Handler returns → sigreturn restores context', color: C.purple },
        ];
        const boxes = steps.map((st, i) =>
          s.rect(100 + i * 200, 200, 175, 100, { fill: FILL[['blue', 'green', 'orange', 'purple'][i]], radius: 8, visible: false })
        );
        const labels = steps.map((st, i) =>
          s.text(st.label, { x: 187 + i * 200, y: 230, size: 18, color: st.color, visible: false })
        );
        const descs = steps.map((st, i) =>
          s.text(st.desc, { x: 187 + i * 200, y: 265, size: 13, color: C.muted, visible: false })
        );
        const arrows = [0, 1, 2].map(i =>
          s.arrow(275 + i * 200, 250, 300 + i * 200, 250, { color: C.muted, visible: false })
        );
        const frameNote = s.text('The kernel saves registers on the user stack in a sigframe', {
          x: 480, y: 400, size: 20, color: C.yellow, visible: false });
        const retNote = s.text('sigreturn() is a syscall — the handler\'s return address points to it', {
          x: 480, y: 460, size: 18, color: C.purple, visible: false });
        return { boxes, labels, descs, arrows, frameNote, retNote };
      },
      steps: [
        { say: 'Signal delivery is a four-step pipeline. First, the kernel generates the signal by setting a bit in the target process\'s pending bitmask.',
          do: (s, o) => s.all(o.boxes[0].fadeIn(), o.labels[0].fadeIn(), o.descs[0].fadeIn()) },
        { say: 'When the process returns to user space, the kernel checks pending signals against the blocked mask. Any unblocked pending signal is delivered.',
          do: (s, o) => s.all(o.boxes[1].fadeIn(), o.labels[1].fadeIn(), o.descs[1].fadeIn(), o.arrows[0].fadeIn()) },
        { say: 'To deliver, the kernel pushes a sigframe onto the user stack — saving all registers — then diverts execution to the handler.',
          do: (s, o) => s.all(o.boxes[2].fadeIn(), o.labels[2].fadeIn(), o.descs[2].fadeIn(), o.arrows[1].fadeIn(), o.frameNote.fadeIn()) },
        { say: 'When the handler returns, it actually calls `sigreturn`{sig return}, a syscall that restores the saved context. Execution resumes where it was interrupted.',
          do: (s, o) => s.all(o.boxes[3].fadeIn(), o.labels[3].fadeIn(), o.descs[3].fadeIn(), o.arrows[2].fadeIn(), o.retNote.fadeIn()) },
      ],
    },

    /* ── 6. signal-mask ── */
    { id: 'signal-mask', title: 'Signal masks and sigprocmask',
      scene(s) {
        const bits = [];
        for (let i = 0; i < 16; i++) {
          bits.push(s.rect(80 + i * 52, 180, 44, 44, {
            fill: i < 3 ? FILL.red : FILL.muted, radius: 6, visible: false,
          }));
        }
        const bitLabels = [];
        for (let i = 0; i < 16; i++) {
          bitLabels.push(s.text(i < 3 ? '1' : '0', {
            x: 102 + i * 52, y: 198, size: 18,
            color: i < 3 ? C.red : C.muted, font: 'mono', visible: false,
          }));
        }
        const title = s.text('Per-thread signal mask (blocked set)', {
          x: 480, y: 100, size: 24, color: C.blue });
        const code = s.code(
          'sigset_t set;\n' +
          'sigemptyset(&set);\n' +
          'sigaddset(&set, SIGINT);\n' +
          'sigprocmask(SIG_BLOCK, &set, NULL);',
          { lang: 'c', x: 480, y: 380, size: 18, anchor: [0.5, 0.5], visible: false });
        const threadNote = s.text('Each thread has its own mask — use pthread_sigmask in threaded code', {
          x: 480, y: 510, size: 18, color: C.purple, visible: false });
        return { bits, bitLabels, title, code, threadNote };
      },
      steps: [
        { say: 'Every thread has a signal mask — a bitmask where each bit corresponds to a signal number. A set bit means that signal is blocked.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.bits.map(b => b.fadeIn()), ...o.bitLabels.map(l => l.fadeIn())) },
        { say: 'Blocked signals stay pending until unblocked — they are not lost, just deferred.',
          do: (s, o) => {} },
        { say: '`sigprocmask`{sig proc mask} modifies the mask. You build a signal set, then pass `SIG_BLOCK`{sig block} to add signals or `SIG_UNBLOCK`{sig unblock} to remove them.',
          do: (s, o) => o.code.write() },
        { say: 'In multi-threaded programs, use `pthread_sigmask`{p thread sig mask} instead — each thread controls its own blocked set independently.',
          do: (s, o) => o.threadNote.fadeIn() },
      ],
    },

    /* ── 7. blanks-signal ── */
    { id: 'blanks-signal', kind: 'blanks', title: 'Signal fundamentals',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about signals.',
      lines: [
      ["SIGKILL is signal number ", { id: "b1", answer: { type: "text", value: "9", accept: ["9"] }, width: 2 }, "."],
      ["The signal mask ", { id: "b2", answer: { type: "text", value: "blocks", accept: ["blocks","prevents"] }, width: 4 }, " signals from being delivered."],
      ["sigaction replaces the older ", { id: "b3", answer: { type: "text", value: "signal", accept: ["signal"] }, width: 4 }, " function."],
    ],
      solution: [
        'Signal number **9** (`SIGKILL`{sig kill}) cannot be caught, blocked, or ignored — the kernel enforces termination.',
        'A signal that arrives while **blocked** stays pending — it is not lost, just deferred until `sigprocmask`{sig proc mask} unblocks it.',
        'The **sigaction** syscall installs a handler with explicit mask and flags, replacing the older, non-portable `signal`{signal} function.',
      ],
    },

    /* ── 8. async-safety ── */
    { id: 'async-safety', title: 'Async-signal safety',
      scene(s) {
        const title = s.text('Async-signal-safe functions', { x: 480, y: 70, size: 24, color: C.blue });
        const safeBox = s.rect(100, 130, 340, 180, { fill: FILL.green, radius: 10 });
        const safeLabel = s.text('Safe in handlers', { x: 270, y: 160, size: 20, color: C.green });
        const safeList = s.code('write()\n_exit()\nsig_atomic_t\nsignal()\nread()', {
          lang: 'c', x: 270, y: 245, size: 17, anchor: [0.5, 0.5], visible: false });
        const unsafeBox = s.rect(520, 130, 340, 180, { fill: FILL.red, radius: 10, visible: false });
        const unsafeLabel = s.text('UNSAFE in handlers', { x: 690, y: 160, size: 20, color: C.red, visible: false });
        const unsafeList = s.code('printf()\nmalloc()\nfree()\nfopen()\nsyslog()', {
          lang: 'c', x: 690, y: 245, size: 17, anchor: [0.5, 0.5], visible: false });
        const whyNote = s.text('Unsafe functions hold locks — a signal mid-lock causes deadlock', {
          x: 480, y: 400, size: 20, color: C.orange, visible: false });
        const ruleNote = s.text('Rule: in a signal handler, only call async-signal-safe functions', {
          x: 480, y: 460, size: 20, color: C.yellow, visible: false });
        const sigatomic = s.text('sig_atomic_t: a type the compiler reads/writes in one instruction', {
          x: 480, y: 520, size: 18, color: C.muted, visible: false });
        return { title, safeBox, safeLabel, safeList, unsafeBox, unsafeLabel, unsafeList, whyNote, ruleNote, sigatomic };
      },
      steps: [
        { say: 'A signal can arrive at any point in your code — even in the middle of a library function. That means your handler must only call functions that are safe to interrupt.',
          do: (s, o) => s.all(o.title.fadeIn(), o.safeBox.fadeIn(), o.safeLabel.fadeIn(), o.safeList.write()) },
        { say: 'Most standard library functions are unsafe. `printf`{print f}, `malloc`{malloc}, `free`{free}, and `fopen`{f open} all hold internal locks.',
          do: (s, o) => s.all(o.unsafeBox.fadeIn(), o.unsafeLabel.fadeIn(), o.unsafeList.write()) },
        { say: 'If a signal interrupts `printf`{print f} mid-lock and the handler also calls `printf`{print f}, the same lock is acquired twice — deadlock.',
          do: (s, o) => o.whyNote.fadeIn() },
        { say: 'The rule is simple: in a signal handler, only call async-signal-safe functions. Use `sig_atomic_t`{sig atomic t} for shared flags — it guarantees atomic reads and writes.',
          do: (s, o) => s.all(o.ruleNote.fadeIn(), o.sigatomic.fadeIn()) },
      ],
    },

    /* ── 9. reentrant-trap ── */
    { id: 'reentrant-trap', title: 'The reentrant trap',
      scene(s) {
        const mainBox = s.rect(80, 150, 360, 80, { fill: FILL.blue, radius: 8 });
        const mainLabel = s.text('main: printf("Hello")', { x: 260, y: 180, size: 18, color: C.blue, font: 'mono' });
        const lockIcon = s.text('🔒 stdout lock held', { x: 260, y: 220, size: 16, color: C.orange, visible: false });
        const sigArrow = s.arrow(440, 190, 520, 190, { color: C.red, visible: false });
        const sigLabel = s.text('SIGINT', { x: 480, y: 170, size: 16, color: C.red, visible: false });
        const handlerBox = s.rect(520, 150, 360, 80, { fill: FILL.red, radius: 8, visible: false });
        const handlerLabel = s.text('handler: printf("caught")', { x: 700, y: 180, size: 18, color: C.red, font: 'mono', visible: false });
        const deadlockBox = s.rect(300, 340, 360, 80, { fill: FILL.red, radius: 10, visible: false });
        const deadlockLabel = s.text('DEADLOCK', { x: 480, y: 370, size: 28, color: C.red, visible: false });
        const fixCode = s.code(
          'volatile sig_atomic_t got_int = 0;\n' +
          'void handler(int sig) {\n' +
          '    got_int = 1; // safe!\n' +
          '}',
          { lang: 'c', x: 480, y: 500, size: 17, anchor: [0.5, 0.5], visible: false });
        return { mainBox, mainLabel, lockIcon, sigArrow, sigLabel, handlerBox, handlerLabel, deadlockBox, deadlockLabel, fixCode };
      },
      steps: [
        { say: 'Here is the classic trap. `main`{main} is in the middle of `printf`{print f}, which holds the stdout lock.',
          do: (s, o) => s.all(o.mainBox.fadeIn(), o.mainLabel.fadeIn(), o.lockIcon.fadeIn()) },
        { say: 'A signal arrives. The kernel diverts execution to the handler, which also calls `printf`{print f}.',
          do: (s, o) => s.all(o.sigArrow.fadeIn(), o.sigLabel.fadeIn(), o.handlerBox.fadeIn(), o.handlerLabel.fadeIn()) },
        { say: '`printf`{print f} tries to acquire the same stdout lock — but the interrupted `main`{main} still holds it. Deadlock. The process hangs forever.',
          do: (s, o) => s.all(o.deadlockBox.fadeIn(), o.deadlockLabel.fadeIn()) },
        { say: 'The fix: set a flag in the handler and check it in the main loop. Use `volatile sig_atomic_t`{volatile sig atomic t} for the flag.',
          do: (s, o) => o.fixCode.write() },
      ],
    },

    /* ── 10. workout-signal ── */
    { id: 'workout-signal', kind: 'workout', title: 'Find the unsafe calls',
    say: 'Work it out.',
      prompt: 'A signal handler contains the following code. Identify every async-signal-unsafe call and explain why each is dangerous.\n\n```c\nvoid handler(int sig) {\n    char *msg = malloc(64);\n    sprintf(msg, "Signal %d\\n", sig);\n    fprintf(stderr, "%s", msg);\n    free(msg);\n    exit(0);\n}\n```',
      answer: { type: 'proof' },
      hints: [
        'Check each function against the POSIX async-signal-safe list.',
        'malloc, sprintf, fprintf, and free all use internal locks or global state.',
        'exit runs atexit handlers — _exit does not.',
      ],
      solution: [
        '`malloc`{malloc} and `free`{free} manipulate the heap with internal locks — if the signal interrupted a heap operation, deadlock.',
        '`sprintf`{s print f} and `fprintf`{f print f} use stdio buffering with locks — same deadlock risk as `printf`{print f}.',
        '`exit`{exit} calls `atexit`{at exit} handlers and flushes stdio — both unsafe. Use `_exit`{underscore exit} instead.',
        'A safe version: `write(STDERR_FILENO, "Signal\\n", 7); _exit(0);`{write to standard error then underscore exit}',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 11. explain-signals ── */
    { id: 'explain-signals', kind: 'explain', title: 'Signals vs hardware interrupts',
    say: 'Explain it back.',
      prompt: 'How do signals differ from hardware interrupts? Compare delivery, handling, and who is involved.',
      points: [
        'Hardware interrupts are electrical signals from devices (disk, NIC, timer) to the CPU. Signals are software notifications from the kernel to a user-space process.',
        'Hardware interrupts are handled by kernel interrupt handlers that run immediately in interrupt context — no process involved. Signals are delivered when a process returns to user space and run in the process\'s own context.',
        'Hardware interrupt handlers cannot sleep, allocate memory, or call most kernel functions. Signal handlers have similar restrictions — only async-signal-safe functions are allowed.',
        'Hardware interrupts are numbered by IRQ lines and routed by the interrupt controller. Signals are numbered 1–64 and routed by the kernel\'s signal delivery mechanism to a specific process or thread.',
      ],
    },
  ],
};
