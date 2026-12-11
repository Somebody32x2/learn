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
        const kernelBox = s.rect(310, 60, 340, 100, { fill: FILL.red, radius: 10, visible: false });
        const kernelLabel = s.text('Kernel', { x: 480, y: 110, size: 30, color: C.red, visible: false });
        const procBox = s.rect(310, 320, 340, 120, { fill: FILL.blue, radius: 10, visible: false });
        const procLabel = s.text('Process', { x: 480, y: 358, size: 30, color: C.blue, visible: false });
        const procCode = s.text('running its own code', { x: 480, y: 402, size: 28, color: C.muted, visible: false });
        const sigArrow = s.arrow(480, 168, 480, 312, { color: C.yellow, visible: false });
        const sigLabel = s.text('signal', { x: 500, y: 240, size: 28, color: C.yellow, anchor: [0, 0.5], visible: false });
        const note = s.text('Delivered the next time the process returns to user space', {
          x: 480, y: 510, size: 28, color: C.muted, visible: false });
        return { kernelBox, kernelLabel, procBox, procLabel, procCode, sigArrow, sigLabel, note };
      },
      steps: [
        { say: 'A signal is a software interrupt: a notification the kernel delivers to a process.',
          do: (s, o) => s.all(o.kernelBox.fadeIn(), o.kernelLabel.fadeIn()) },
        { say: 'The process is busy running its own code. It did not ask for this notification, and it cannot predict when one will come.',
          do: (s, o) => s.all(o.procBox.fadeIn(), o.procLabel.fadeIn(), o.procCode.fadeIn()) },
        { say: 'So when does it land? The kernel marks the signal, and the process sees it the next time it returns from the kernel to user space.',
          do: (s, o) => s.all(o.sigArrow.fadeIn(), o.sigLabel.fadeIn(), o.note.fadeIn()) },
      ],
    },

    /* ── 2. common-signals ── */
    { id: 'common-signals', title: 'Common signals',
      scene(s) {
        const COLS = [100, 290, 390, 600];
        const cell = (str, col, y, opts) => s.text(str, { x: COLS[col], y, size: 28, anchor: [0, 0.5], ...opts });
        const header = s.group(
          ...['Signal', 'No.', 'Default', 'Typical source'].map((h, j) => cell(h, j, 80, { color: C.muted })),
          s.line(90, 110, 870, 110, { color: C.muted, width: 2 }),
        );
        // Signal numbers: Linux asm-generic/signal.h, the table arm64 uses.
        const rows = [
          ['SIGINT', '2', 'Terminate', 'Ctrl-C'],
          ['SIGTERM', '15', 'Terminate', 'kill <pid>'],
          ['SIGKILL', '9', 'Terminate', 'kill -9 <pid>'],
          ['SIGSEGV', '11', 'Core dump', 'bad memory access'],
          ['SIGCHLD', '17', 'Ignore', 'a child exits'],
          ['SIGSTOP', '19', 'Stop', 'kill -STOP <pid>'],
        ];
        const rowMobs = rows.map((r, i) => {
          const color = r[0] === 'SIGKILL' || r[0] === 'SIGSTOP' ? C.red : C.blue;
          const y = 150 + i * 52;
          return s.group(
            cell(r[0], 0, y, { color, font: 'mono', visible: false }),
            cell(r[1], 1, y, { color, font: 'mono', visible: false }),
            cell(r[2], 2, y, { visible: false }),
            cell(r[3], 3, y, { color: C.muted, visible: false }),
          );
        });
        const killNote = s.text('SIGKILL and SIGSTOP cannot be caught, blocked, or ignored', {
          x: 480, y: 505, size: 28, color: C.red, visible: false });
        return { header, rowMobs, killNote };
      },
      steps: [
        { say: 'Here are the signals you will meet most often, each with a number, a default action, and a typical source. `SIGINT`{sig int} comes from Ctrl-C, `SIGTERM`{sig term} is what plain `kill`{kill} sends, and `SIGKILL`{sig kill} is `kill -9`{kill minus nine}.',
          do: (s, o) => s.all(...o.rowMobs.slice(0, 3).map((r) => r.fadeIn())) },
        { say: '`SIGSEGV`{sig segv} terminates with a core dump after a bad memory access. `SIGCHLD`{sig child} tells a parent that a child exited; by default it is ignored.',
          do: (s, o) => s.all(...o.rowMobs.slice(3, 5).map((r) => r.fadeIn())) },
        { say: '`SIGSTOP`{sig stop} freezes a process until it gets `SIGCONT`{sig cont}. It and `SIGKILL`{sig kill} are the two signals that can never be caught, blocked, or ignored.',
          do: (s, o) => s.all(o.rowMobs[5].fadeIn(), o.killNote.fadeIn()) },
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
          { lang: 'c', x: 480, y: 150, size: 24, anchor: [0.5, 0.5], visible: false });
        const field = (x, color, fill, name, desc) => [
          s.rect(x, 278, 260, 152, { fill, radius: 8, visible: false }),
          s.text(name, { x: x + 130, y: 310, size: 28, color, font: 'mono', visible: false }),
          s.text(desc, { x: x + 130, y: 380, size: 28, width: 236, visible: false }),
        ];
        const fields = s.group(
          ...field(60, C.green, FILL.green, 'sa_handler', 'function to run'),
          ...field(350, C.purple, FILL.purple, 'sa_mask', 'signals blocked while it runs'),
          ...field(640, C.yellow, FILL.yellow, 'sa_flags', 'options, such as `SA_RESTART`'),
        );
        const restartNote = s.text('`SA_RESTART`: an interrupted call restarts, no `EINTR`', {
          x: 480, y: 475, size: 28, color: C.yellow, visible: false });
        const sigNote = s.text('Prefer `sigaction()` to `signal()`: same behavior everywhere', {
          x: 480, y: 530, size: 28, color: C.green, visible: false });
        return { code, fields, restartNote, sigNote };
      },
      steps: [
        { say: 'To install a handler, you fill in a `struct sigaction`{struct sig action} and pass it to the `sigaction`{sig action} call, here for `SIGINT`{sig int}.',
          do: (s, o) => o.code.write() },
        { say: 'Three fields matter. `sa_handler`{s a handler} is the function to run, `sa_mask`{s a mask} lists extra signals to block while it runs, and `sa_flags`{s a flags} sets options.',
          do: (s, o) => { o.code.highlightLines([2, 3, 4]); return o.fields.fadeIn(); } },
        { say: 'The most common flag is `SA_RESTART`{s a restart}. A slow call like `read`{read} that the handler interrupted is restarted, instead of failing with `EINTR`{E intr}.',
          do: (s, o) => { o.code.highlightLines([4]); return o.restartNote.fadeIn(); } },
        { say: 'Why not the older `signal`{signal} function? Its semantics differ between systems: on some, the handler resets to the default after each delivery, which opens a race. `sigaction`{sig action} spells everything out.',
          do: (s, o) => { o.code.highlightLines([5]); return o.sigNote.fadeIn(); } },
      ],
    },

    /* ── 4. try-signal ── */
    { id: 'try-signal', kind: 'try', title: 'A handler for SIGKILL',
      say: 'Your turn.',
      prompt: 'A programmer installs a handler for `SIGKILL` with `sigaction`. The process then receives `SIGKILL`. What happens?',
      answer: { type: 'choice', value: 'terminated' },
      choices: [
        { id: 'terminated', label: 'The process is terminated; the handler never runs', why: 'Correct: sigaction() refuses SIGKILL with EINVAL, so no handler was ever installed, and the kernel kills the process.' },
        { id: 'handler', label: 'The handler runs normally', why: 'No: SIGKILL cannot be caught. The sigaction() call itself failed with EINVAL, so there is no handler to run.' },
        { id: 'blocked', label: 'The signal is blocked and queued', why: 'No: SIGKILL cannot be blocked either. sigprocmask() silently leaves it out of the mask, so it is always delivered.' },
      ],
      hint: 'Two signals are special: the kernel never lets a process catch, block, or ignore them.',
      solution: [
        '`SIGKILL` and `SIGSTOP` cannot be caught, blocked, or ignored.',
        'The `sigaction` call fails with `EINVAL`, so no handler is installed. When `SIGKILL` arrives, the kernel terminates the process without running any user code.',
      ],
    },

    /* ── 5. delivery-mechanism ── */
    { id: 'delivery-mechanism', title: 'Signal delivery in four steps',
      scene(s) {
        const steps = [
          { label: '1 · Generate', color: 'blue',
            desc: '`kill()`, a fault or the terminal sets a bit in the target’s pending set' },
          { label: '2 · Check', color: 'green',
            desc: 'On each return to user space, the kernel looks for unblocked pending signals' },
          { label: '3 · Handle', color: 'orange',
            desc: 'It saves the registers in a frame on the user stack, then runs the handler' },
          { label: '4 · Return', color: 'purple',
            desc: 'The handler returns via `rt_sigreturn`, which restores the saved registers' },
        ];
        const top = (i) => 50 + i * 130;
        const stages = steps.map((st, i) => s.group(
          s.rect(60, top(i), 230, 90, { fill: FILL[st.color], radius: 8, visible: false }),
          s.text(st.label, { x: 175, y: top(i) + 45, size: 28, color: C[st.color], visible: false }),
          s.text(st.desc, { x: 315, y: top(i) + 45, size: 28, width: 590, align: 'left', anchor: [0, 0.5], visible: false }),
        ));
        const arrows = [0, 1, 2].map((i) =>
          s.arrow(175, top(i) + 94, 175, top(i + 1) - 4, { color: C.muted, visible: false }));
        return { stages, arrows };
      },
      steps: [
        { say: 'Delivery happens in four steps. First the signal is generated: `kill`{kill}, a hardware fault, or the terminal makes the kernel set the signal’s bit in the target’s pending set.',
          do: (s, o) => o.stages[0].fadeIn() },
        { say: 'Nothing runs yet. On every return to user space, the kernel checks for a pending signal that the thread has not blocked.',
          do: (s, o) => s.all(o.arrows[0].fadeIn(), o.stages[1].fadeIn()) },
        { say: 'If one is found and it has a handler, the kernel saves the interrupted registers in a signal frame on the user stack and points the program counter at the handler. Without a handler, the default action happens here instead.',
          do: (s, o) => s.all(o.arrows[1].fadeIn(), o.stages[2].fadeIn()) },
        { say: 'When the handler returns, it lands in a small trampoline that calls `rt_sigreturn`{r t sig return}. That system call restores the saved registers and mask, and the program resumes exactly where it was interrupted.',
          do: (s, o) => s.all(o.arrows[2].fadeIn(), o.stages[3].fadeIn()) },
      ],
    },

    /* ── 6. signal-mask ── */
    { id: 'signal-mask', title: 'Signal masks and sigprocmask',
      scene(s) {
        const N = 12;                         // signals 1–12
        const SIGINT = 2;
        const cx = (i) => 264 + i * 56;       // cell centers, cells 48 wide
        const rowLabel = (str, y, color) => s.text(str, { x: 60, y, size: 28, color, anchor: [0, 0.5], visible: false });
        const row = (y, color) => Array.from({ length: N }, (_, i) => s.group(
          s.rect(cx(i) - 24, y - 24, 48, 48, { fill: FILL.ink, radius: 6, visible: false }),
          s.text('0', { x: cx(i), y, size: 28, color: C.muted, font: 'mono', visible: false }),
        ));
        const setBit = (y, color, fill) => s.group(
          s.rect(cx(SIGINT - 1) - 24, y - 24, 48, 48, { fill, color, radius: 6, visible: false }),
          s.text('1', { x: cx(SIGINT - 1), y, size: 28, color, font: 'mono', visible: false }),
        );
        const numbers = s.group(rowLabel('signal', 70, C.muted),
          ...Array.from({ length: N }, (_, i) => s.text(String(i + 1), { x: cx(i), y: 70, size: 28, color: C.muted, font: 'mono', visible: false })));
        const blockedRow = row(128);
        const blocked = s.group(rowLabel('blocked', 128, C.red), ...blockedRow);
        const blockBit = setBit(128, C.red, FILL.red);
        const pendingRow = row(208);
        const pending = s.group(rowLabel('pending', 208, C.yellow), ...pendingRow);
        const pendBit = setBit(208, C.yellow, FILL.yellow);
        const waitNote = s.text('`SIGINT` waits here until it is unblocked', {
          x: 480, y: 268, size: 28, color: C.yellow, visible: false });
        const code = s.code(
          'sigset_t set;\n' +
          'sigemptyset(&set);\n' +
          'sigaddset(&set, SIGINT);\n' +
          'sigprocmask(SIG_BLOCK, &set, NULL);',
          { lang: 'c', x: 480, y: 385, size: 24, anchor: [0.5, 0.5], visible: false });
        const threadNote = s.text('Each thread has its own mask: `pthread_sigmask()`', {
          x: 480, y: 525, size: 28, color: C.purple, visible: false });
        return { numbers, blocked, blockedRow, blockBit, pending, pendingRow, pendBit, waitNote, code, threadNote };
      },
      steps: [
        { say: 'Every thread has a signal mask: one bit per signal number. A set bit means that signal is blocked. Right now nothing is.',
          do: (s, o) => s.all(o.numbers.fadeIn(), o.blocked.fadeIn()) },
        { say: '`sigprocmask`{sig proc mask} changes the mask. Build a set holding `SIGINT`{sig int}, pass `SIG_BLOCK`{sig block}, and bit two turns on. `SIG_UNBLOCK`{sig unblock} would turn it off again.',
          do: async (s, o) => {
            await o.code.write();
            o.code.highlightLines([4]);
            await s.all(o.blockedRow[1].mobs[1].fadeOut(), o.blockBit.fadeIn());
          } },
        { say: 'Now `SIGINT`{sig int} arrives. It is not lost: it stays pending until the thread unblocks it, and is delivered then. A second `SIGINT`{sig int} meanwhile is merged with the first, because standard signals do not queue.',
          do: async (s, o) => {
            o.code.clearHighlights();
            await o.pending.fadeIn();
            await s.all(o.pendingRow[1].mobs[1].fadeOut(), o.pendBit.fadeIn(), o.waitNote.fadeIn());
          } },
        { say: 'The mask belongs to each thread, not the whole process. In multithreaded programs, use `pthread_sigmask`{p thread sig mask}, which sets the calling thread’s mask.',
          do: (s, o) => o.threadNote.fadeIn() },
      ],
    },

    /* ── 7. blanks-signal ── */
    { id: 'blanks-signal', kind: 'blanks', title: 'Signal fundamentals',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about signals.',
      lines: [
        ['\\text{SIGKILL is signal number }', { id: 'b1', answer: { type: 'text', value: '9', accept: ['9'] }, width: 2 }, '.'],
        ['\\text{The signal mask }', { id: 'b2', answer: { type: 'text', value: 'blocks', accept: ['blocks', 'prevents', 'stops', 'defers'] }, width: 4 }, '\\text{ signals from being delivered.}'],
        ['\\text{sigaction replaces the older }', { id: 'b3', answer: { type: 'text', value: 'signal', accept: ['signal', 'signal()'] }, width: 4 }, '\\text{ function.}'],
      ],
      solution: [
        '`SIGKILL` is signal number **9**. It cannot be caught, blocked, or ignored.',
        'The mask **blocks** delivery: a blocked signal stays pending, not lost, until `sigprocmask` unblocks it.',
        '`sigaction` installs a handler with an explicit mask and flags, replacing the older **signal** function, whose behavior differs between systems.',
      ],
    },

    /* ── 8. async-safety ── */
    { id: 'async-safety', title: 'Async-signal safety',
      scene(s) {
        const safeBox = s.rect(80, 45, 360, 290, { fill: FILL.green, radius: 10, visible: false });
        const safeLabel = s.text('Safe in a handler', { x: 260, y: 80, size: 28, color: C.green, visible: false });
        const safeList = s.code('write()\nread()\n_exit()\nkill()\nsigprocmask()', {
          lang: 'c', x: 260, y: 212, size: 24, anchor: [0.5, 0.5], visible: false });
        const unsafeBox = s.rect(520, 45, 360, 290, { fill: FILL.red, radius: 10, visible: false });
        const unsafeLabel = s.text('Unsafe in a handler', { x: 700, y: 80, size: 28, color: C.red, visible: false });
        const unsafeList = s.code('printf()\nmalloc()\nfree()\nfopen()\nexit()', {
          lang: 'c', x: 700, y: 212, size: 24, anchor: [0.5, 0.5], visible: false });
        const whyNote = s.text('Re-entered mid-call, they deadlock or corrupt state', {
          x: 480, y: 395, size: 28, color: C.orange, visible: false });
        const ruleNote = s.text('Rule: a handler calls only async-signal-safe functions', {
          x: 480, y: 450, size: 28, color: C.yellow, visible: false });
        const sigatomic = s.text('Share flags as `volatile sig_atomic_t`', {
          x: 480, y: 505, size: 28, color: C.muted, visible: false });
        return { safeBox, safeLabel, safeList, unsafeBox, unsafeLabel, unsafeList, whyNote, ruleNote, sigatomic };
      },
      steps: [
        { say: 'A signal can arrive anywhere, even in the middle of a library call. So a handler may only call functions that still work when they interrupt themselves. POSIX calls them async-signal-safe: `write`{write}, `read`{read}, `_exit`{underscore exit}, and a few dozen more.',
          do: (s, o) => s.all(o.safeBox.fadeIn(), o.safeLabel.fadeIn(), o.safeList.write()) },
        { say: 'Most of the C library is not on that list. `printf`{print f}, `malloc`{malloc}, `free`{free}, `fopen`{f open} and even `exit`{exit} take internal locks or update shared buffers.',
          do: (s, o) => s.all(o.unsafeBox.fadeIn(), o.unsafeLabel.fadeIn(), o.unsafeList.write()) },
        { say: 'What goes wrong? If the signal lands while `malloc`{malloc} holds the heap lock and the handler calls `malloc`{malloc}, it waits for a lock its own thread holds: deadlock. With `printf`{print f}, the shared buffer gets corrupted.',
          do: (s, o) => o.whyNote.fadeIn() },
        { say: 'So the rule: in a handler, call only async-signal-safe functions. To tell the rest of the program something happened, set a flag of type `volatile sig_atomic_t`{volatile sig atomic t}, which is read and written in one indivisible step.',
          do: (s, o) => s.all(o.ruleNote.fadeIn(), o.sigatomic.fadeIn()) },
      ],
    },

    /* ── 9. reentrant-trap ── */
    { id: 'reentrant-trap', title: 'The reentrant trap',
      scene(s) {
        const mainBox = s.group(
          s.rect(60, 110, 340, 120, { fill: FILL.blue, radius: 8, visible: false }),
          s.text('main', { x: 230, y: 145, size: 28, color: C.blue, visible: false }),
          s.text('p = malloc(64);', { x: 230, y: 192, size: 28, font: 'mono', visible: false }),
        );
        const lockLabel = s.text('holds the heap lock', { x: 230, y: 262, size: 28, color: C.orange, visible: false });
        const sigArrow = s.arrow(408, 170, 552, 170, { color: C.yellow, visible: false });
        const sigLabel = s.text('SIGINT', { x: 480, y: 138, size: 28, color: C.yellow, font: 'mono', visible: false });
        const handlerBox = s.group(
          s.rect(560, 110, 340, 120, { fill: FILL.red, radius: 8, visible: false }),
          s.text('handler', { x: 730, y: 145, size: 28, color: C.red, visible: false }),
        );
        const handlerCall = s.text('q = malloc(32);', { x: 730, y: 192, size: 28, font: 'mono', visible: false });
        const handlerFix = s.text('got_int = 1;', { x: 730, y: 192, size: 28, color: C.green, font: 'mono', visible: false });
        const waitLabel = s.text('waits for the same lock', { x: 730, y: 262, size: 28, color: C.red, visible: false });
        const deadlock = s.group(
          s.rect(100, 300, 760, 110, { fill: FILL.red, radius: 10, visible: false }),
          s.text('DEADLOCK', { x: 480, y: 334, size: 30, color: C.red, weight: 700, visible: false }),
          s.text('main can’t free the lock until the handler returns', { x: 480, y: 376, size: 28, visible: false }),
        );
        const fixCode = s.code(
          'volatile sig_atomic_t got_int = 0;\n' +
          'void handler(int sig) { got_int = 1; }\n' +
          '/* in the main loop */\n' +
          'if (got_int) { got_int = 0; puts("caught"); }',
          { lang: 'c', x: 480, y: 420, size: 24, anchor: [0.5, 0.5], visible: false });
        return { mainBox, lockLabel, sigArrow, sigLabel, handlerBox, handlerCall, handlerFix, waitLabel, deadlock, fixCode };
      },
      steps: [
        { say: 'Here is the classic trap. `main`{main} is in the middle of `malloc`{malloc}, which holds the heap lock while it updates its lists.',
          do: (s, o) => s.all(o.mainBox.fadeIn(), o.lockLabel.fadeIn()) },
        { say: 'A `SIGINT`{sig int} arrives. The kernel diverts the same thread into the handler, and the handler also calls `malloc`{malloc}.',
          do: (s, o) => s.all(o.sigArrow.fadeIn(), o.sigLabel.fadeIn(), o.handlerBox.fadeIn(), o.handlerCall.fadeIn()) },
        { say: 'That `malloc`{malloc} waits for the heap lock. But the lock’s owner is the interrupted `main`{main}, which cannot continue until the handler returns. Deadlock: the process hangs forever.',
          do: (s, o) => s.all(o.waitLabel.fadeIn(), o.deadlock.fadeIn()) },
        { say: 'The fix: the handler only sets a `volatile sig_atomic_t`{volatile sig atomic t} flag, and the main loop checks it and does the real work outside the handler.',
          do: (s, o) => s.all(
            o.deadlock.fadeOut(), o.waitLabel.fadeOut(), o.lockLabel.fadeOut(),
            o.handlerCall.fadeOut(), o.handlerFix.fadeIn(), o.fixCode.write()) },
      ],
    },

    /* ── 10. workout-signal ── */
    { id: 'workout-signal', kind: 'workout', title: 'Find the unsafe calls',
      say: 'Work it out.',
      prompt: 'A signal handler contains the following code. Identify every async-signal-unsafe call and explain why each is dangerous.\n\n```c\nvoid handler(int sig) {\n    char *msg = malloc(64);\n    sprintf(msg, "Signal %d\\n", sig);\n    fprintf(stderr, "%s", msg);\n    free(msg);\n    exit(0);\n}\n```',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Check each call against the POSIX list of async-signal-safe functions.',
        '`malloc`, `free`, `sprintf` and `fprintf` all touch locks or state the interrupted code may be in the middle of using.',
        '`exit` runs `atexit` handlers and flushes stdio; `_exit` does neither.',
      ],
      solution: [
        'All five calls are unsafe.',
        '`malloc` and `free` update the heap under a lock: if the signal interrupted a heap operation, the handler deadlocks or corrupts the heap.',
        '`sprintf` and `fprintf` are not async-signal-safe: `fprintf` locks and fills `stderr`’s shared buffer, and the printf family may allocate memory and reads locale state.',
        '`exit` runs `atexit` handlers and flushes stdio buffers, both unsafe. Use `_exit` instead.',
        'A safe version: `write(STDERR_FILENO, "Signal\\n", 7); _exit(0);`',
      ],
      rubric: [
        'Names `malloc` and `free` as unsafe because of the heap lock.',
        'Names `sprintf` and `fprintf` as unsafe because of shared stdio state.',
        'Names `exit` as unsafe and suggests `_exit`.',
      ],
    },

    /* ── 11. explain-signals ── */
    { id: 'explain-signals', kind: 'explain', title: 'Signals vs hardware interrupts',
      say: 'Explain it back.',
      prompt: 'How do signals differ from hardware interrupts? Compare delivery, handling, and who is involved.',
      points: [
        'Hardware interrupts come from devices (disk, NIC, timer) to the CPU. Signals are software notifications from the kernel to a user-space process or thread.',
        'A hardware interrupt runs a kernel handler right away, in interrupt context, on behalf of no process. A signal is only acted on when the target thread next returns to user space, and its handler runs in user mode in that process.',
        'Both handlers are restricted: an interrupt handler cannot sleep, so no blocking locks or sleeping allocations; a signal handler may only call async-signal-safe functions.',
        'Interrupts are identified by IRQ numbers and routed by the interrupt controller (the GIC on the Pi 5). Signals are numbered 1–64 (1–31 standard, the rest real-time) and routed by the kernel to a process or thread.',
      ],
    },
  ],
};
