import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'userspace-sync',
  title: 'Userspace synchronization',
  goals: [
    'Use POSIX mutexes and condition variables correctly',
    'Understand the futex mechanism that underpins them',
    'Build a spinlock from atomic compare-and-swap',
    'Solve the classic producer-consumer problem',
  ],
  beats: [
    /* ── 1. pthread-mutex ── */
    {
      id: 'pthread-mutex',
      title: 'POSIX mutexes',
      scene(s) {
        const tA = s.rect(80, 80, 180, 50, { fill: FILL.blue, radius: 8 });
        const tAL = s.text('Thread A', { x: 170, y: 105, size: 24, color: C.blue });
        const tB = s.rect(700, 80, 180, 50, { fill: FILL.red, radius: 8 });
        const tBL = s.text('Thread B', { x: 790, y: 105, size: 24, color: C.red });

        const mtx = s.rect(360, 250, 240, 60, { fill: FILL.purple, radius: 8, visible: false });
        const mtxL = s.text('mutex (unlocked)', { x: 480, y: 280, size: 22, font: 'mono', color: C.purple, visible: false });

        const code = s.code(
          'pthread_mutex_lock(&mtx);\n' +
          'balance += amount;\n' +
          'pthread_mutex_unlock(&mtx);',
          { lang: 'c', x: 480, y: 420, size: 20, anchor: [0.5, 0.5], visible: false },
        );

        const blocked = s.text('Thread B blocks…', { x: 790, y: 200, size: 20, color: C.red, visible: false });
        const ok = s.text('✓ No race', { x: 480, y: 540, size: 26, color: C.green, visible: false });

        return { tA, tAL, tB, tBL, mtx, mtxL, code, blocked, ok };
      },
      steps: [
        { say: 'Two threads share a bank balance. Without protection this is a data race.', do: (s, o) => s.all(o.tA.fadeIn(), o.tAL.fadeIn(), o.tB.fadeIn(), o.tBL.fadeIn()) },
        { say: 'A POSIX mutex guards the critical section. Only one thread holds it at a time.', do: (s, o) => s.all(o.mtx.fadeIn(), o.mtxL.fadeIn(), o.code.fadeIn()) },
        { say: 'Thread A calls `pthread_mutex_lock`{pthread mutex lock} and acquires the mutex. Thread B tries and blocks.', do: async (s, o) => { o.mtxL.text = 'mutex (locked by A)'; await o.blocked.fadeIn(); } },
        { say: 'When Thread A unlocks, the kernel wakes Thread B, which then enters the critical section. No lost update.', do: async (s, o) => { o.mtxL.text = 'mutex (unlocked)'; o.blocked.visible = false; await o.ok.fadeIn(); } },
      ],
    },

    /* ── 2. condvar ── */
    {
      id: 'condvar',
      title: 'Condition variables',
      scene(s) {
        const prod = s.rect(60, 80, 180, 50, { fill: FILL.blue, radius: 8 });
        const prodL = s.text('Producer', { x: 150, y: 105, size: 24, color: C.blue });
        const cons = s.rect(720, 80, 180, 50, { fill: FILL.red, radius: 8 });
        const consL = s.text('Consumer', { x: 810, y: 105, size: 24, color: C.red });

        const buf = s.rect(340, 230, 280, 60, { fill: FILL.yellow, radius: 8, visible: false });
        const bufL = s.text('buffer (empty)', { x: 480, y: 260, size: 22, font: 'mono', color: C.yellow, visible: false });

        const waitCode = s.code(
          'pthread_mutex_lock(&mtx);\n' +
          'while (count == 0)\n' +
          '    pthread_cond_wait(&cond, &mtx);\n' +
          '// consume item\n' +
          'pthread_mutex_unlock(&mtx);',
          { lang: 'c', x: 480, y: 420, size: 18, anchor: [0.5, 0.5], visible: false },
        );

        const sleeping = s.text('💤 sleeping', { x: 810, y: 190, size: 20, color: C.muted, visible: false });
        const woken = s.text('⏰ woken!', { x: 810, y: 190, size: 20, color: C.green, visible: false });

        return { prod, prodL, cons, consL, buf, bufL, waitCode, sleeping, woken };
      },
      steps: [
        { say: 'A condition variable lets a thread sleep until some predicate becomes true.', do: (s, o) => s.all(o.prod.fadeIn(), o.prodL.fadeIn(), o.cons.fadeIn(), o.consL.fadeIn()) },
        { say: 'The consumer locks the mutex, checks the buffer, and calls `pthread_cond_wait`{pthread cond wait}. This atomically releases the mutex and puts the consumer to sleep.', do: async (s, o) => { await s.all(o.buf.fadeIn(), o.bufL.fadeIn(), o.waitCode.fadeIn()); await o.sleeping.fadeIn(); } },
        { say: 'The producer adds an item and calls `pthread_cond_signal`{pthread cond signal}. The consumer wakes up with the mutex re-acquired.', do: async (s, o) => { o.bufL.text = 'buffer (1 item)'; o.sleeping.visible = false; await o.woken.fadeIn(); } },
        { say: 'The `while`{while} loop is essential — a spurious wakeup could happen, so always re-check the predicate.', do: (s, o) => s.all(o.waitCode.highlightLines([2])) },
      ],
    },

    /* ── 3. producer-consumer ── */
    {
      id: 'producer-consumer',
      title: 'Producer–consumer pattern',
      scene(s) {
        const prodBox = s.rect(40, 100, 160, 50, { fill: FILL.blue, radius: 8 });
        const prodL = s.text('Producer', { x: 120, y: 125, size: 22, color: C.blue });

        const slots = [];
        const slotLabels = [];
        for (let i = 0; i < 5; i++) {
          slots.push(s.rect(260 + i * 90, 220, 80, 60, { fill: FILL.muted, radius: 6, visible: false }));
          slotLabels.push(s.text('', { x: 300 + i * 90, y: 250, size: 18, font: 'mono', color: C.muted, visible: false }));
        }

        const consBox = s.rect(760, 100, 160, 50, { fill: FILL.red, radius: 8 });
        const consL = s.text('Consumer', { x: 840, y: 125, size: 22, color: C.red });

        const notFull = s.text('cond: not_full', { x: 120, y: 350, size: 20, color: C.blue, visible: false });
        const notEmpty = s.text('cond: not_empty', { x: 840, y: 350, size: 20, color: C.red, visible: false });
        const mtxL = s.text('mutex', { x: 480, y: 350, size: 22, color: C.purple, visible: false });

        const full = s.text('Buffer full — producer waits on not_full', { x: 480, y: 450, size: 20, color: C.yellow, visible: false });
        const resume = s.text('Consumer signals not_full → producer resumes', { x: 480, y: 500, size: 20, color: C.green, visible: false });

        return { prodBox, prodL, consBox, consL, slots, slotLabels, notFull, notEmpty, mtxL, full, resume };
      },
      steps: [
        { say: 'A bounded buffer connects a producer and a consumer. The producer must wait when the buffer is full; the consumer waits when it is empty.', do: (s, o) => s.all(o.prodBox.fadeIn(), o.prodL.fadeIn(), o.consBox.fadeIn(), o.consL.fadeIn()) },
        { say: 'We use a mutex and two condition variables: `not_full`{not full} and `not_empty`{not empty}.', do: async (s, o) => { await s.all(...o.slots.map(r => r.fadeIn()), ...o.slotLabels.map(l => l.fadeIn())); await s.all(o.notFull.fadeIn(), o.notEmpty.fadeIn(), o.mtxL.fadeIn()); } },
        { say: 'The producer fills all five slots. Now the buffer is full — it calls `pthread_cond_wait`{pthread cond wait} on `not_full`{not full}.', do: async (s, o) => { for (let i = 0; i < 5; i++) { o.slots[i].fill = FILL.blue; o.slotLabels[i].text = `item`; } await o.full.fadeIn(); } },
        { say: 'The consumer takes an item and signals `not_full`{not full}. The producer wakes and continues. This handshake keeps both threads in sync.', do: async (s, o) => { o.slots[0].fill = FILL.muted; o.slotLabels[0].text = ''; await o.resume.fadeIn(); } },
      ],
    },

    /* ── 4. try-condvar ── */
    {
      id: 'try-condvar',
      kind: 'try',
      title: 'The lost-wakeup bug',
    say: 'Your turn.',
      prompt: 'A thread calls `pthread_cond_signal` **before** the consumer reaches `pthread_cond_wait`. What happens?',
      answer: { type: 'choice', value: 'lost' },
      choices: [
        { id: 'lost', label: 'The signal is lost and the consumer sleeps forever', why: 'Correct — condition-variable signals are not queued. If no one is waiting, the signal disappears.' },
        { id: 'queued', label: 'The signal is queued for the next wait', why: 'Signals are not queued. Unlike semaphore posts, a cond signal with no waiter is simply dropped.' },
        { id: 'error', label: 'pthread_cond_signal returns an error', why: 'No — signalling with no waiters is legal and silent.' },
      ],
      hint: 'Compare condvar signals with semaphore posts. Are they "remembered"?',
      solution: [
        'Condition-variable signals are **not saved**. If no thread is blocked in `pthread_cond_wait`, the signal vanishes.',
        'This is why the predicate (`while (count == 0)`) and the mutex are essential: the mutex serialises access to the shared state so the producer updates `count` before signalling, and the consumer always rechecks under the lock.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── interlude ── */

    /* ── 5. futex-mechanism ── */
    {
      id: 'futex-mechanism',
      title: 'The futex: fast userspace mutex',
      scene(s) {
        const user = s.rect(60, 60, 380, 200, { fill: FILL.blue, radius: 10, opacity: 0.15 });
        const userL = s.text('Userspace', { x: 250, y: 90, size: 24, color: C.blue });
        const kern = s.rect(520, 60, 380, 200, { fill: FILL.purple, radius: 10, opacity: 0.15 });
        const kernL = s.text('Kernel', { x: 710, y: 90, size: 24, color: C.purple });

        const cas = s.code('atomic CAS(&lock, 0, 1)', { lang: 'c', x: 250, y: 160, size: 18, anchor: [0.5, 0.5], visible: false });
        const fast = s.text('✓ Lock acquired — no syscall', { x: 250, y: 220, size: 18, color: C.green, visible: false });

        const futexWait = s.code('futex(FUTEX_WAIT, &lock, 1)', { lang: 'c', x: 710, y: 160, size: 18, anchor: [0.5, 0.5], visible: false });
        const queue = s.text('Thread placed on wait queue', { x: 710, y: 220, size: 18, color: C.purple, visible: false });

        const arrow = s.text('CAS fails →', { x: 440, y: 155, size: 18, color: C.yellow, visible: false });

        const wake = s.text('futex(FUTEX_WAKE) wakes one waiter', { x: 480, y: 360, size: 20, color: C.green, visible: false });
        const summary = s.text('Fast path = userspace only; slow path = kernel sleep', { x: 480, y: 430, size: 20, color: C.muted, visible: false });

        return { user, userL, kern, kernL, cas, fast, futexWait, queue, arrow, wake, summary };
      },
      steps: [
        { say: 'Real POSIX mutexes are built on `futex`{futex} — fast userspace mutex. The key idea: avoid the kernel when there is no contention.', do: (s, o) => s.all(o.user.fadeIn(), o.userL.fadeIn(), o.kern.fadeIn(), o.kernL.fadeIn()) },
        { say: 'The fast path uses an atomic compare-and-swap in userspace. If the lock is free, we grab it without any system call.', do: (s, o) => s.all(o.cas.fadeIn(), o.fast.fadeIn()) },
        { say: 'If the CAS fails — the lock is held — we fall back to the kernel with `futex`{futex} WAIT. The kernel puts us on a wait queue keyed by the lock address.', do: (s, o) => s.all(o.arrow.fadeIn(), o.futexWait.fadeIn(), o.queue.fadeIn()) },
        { say: 'The lock holder calls `futex`{futex} WAKE to wake one sleeping thread. Fast path is pure userspace; slow path sleeps efficiently in the kernel.', do: (s, o) => s.all(o.wake.fadeIn(), o.summary.fadeIn()) },
      ],
    },

    /* ── 6. build-spinlock ── */
    {
      id: 'build-spinlock',
      title: 'Building a spinlock with atomics',
      scene(s) {
        const title = s.text('Userspace spinlock via CAS', { x: 480, y: 50, size: 26, color: C.yellow });

        const code = s.code(
          'void spin_lock(atomic_int *lock) {\n' +
          '    while (atomic_compare_exchange_weak(\n' +
          '               lock, &(int){0}, 1)\n' +
          '           == false)\n' +
          '        ; // busy-wait\n' +
          '}\n' +
          '\n' +
          'void spin_unlock(atomic_int *lock) {\n' +
          '    atomic_store(lock, 0);\n' +
          '}',
          { lang: 'c', x: 480, y: 280, size: 18, anchor: [0.5, 0.5], visible: false },
        );

        const tryNote = s.text('CAS: "if *lock == 0, set it to 1, return true"', { x: 480, y: 470, size: 20, color: C.green, visible: false });
        const warn = s.text('⚠ Burns CPU — only suitable for very short holds', { x: 480, y: 520, size: 20, color: C.red, visible: false });

        return { title, code, tryNote, warn };
      },
      steps: [
        { say: 'We can build a simple spinlock using `atomic_compare_exchange_weak`{atomic compare exchange weak}, the C11 compare-and-swap.', do: (s, o) => o.title.fadeIn() },
        { say: 'The lock function loops, trying to swap the lock from zero to one. If it succeeds, we hold the lock. If not, we spin.', do: (s, o) => o.code.fadeIn() },
        { say: 'Compare-and-swap is the building block: "if the lock is zero, set it to one atomically and return true."', do: (s, o) => o.tryNote.fadeIn() },
        { say: 'Unlocking is a simple atomic store of zero. This spinlock burns CPU while waiting, so it is only suitable for very short critical sections.', do: (s, o) => o.warn.fadeIn() },
      ],
    },

    /* ── 7. blanks-futex ── */
    {
      id: 'blanks-futex',
      kind: 'blanks',
      title: 'Futex fill-in',
    say: 'Fill in the blanks.',
      prompt: 'Complete each statement about the futex mechanism.',
      lines: [
      ["A futex fast path uses ", { id: "b1", answer: { type: "text", value: "CAS", accept: ["CAS","compare-and-swap","atomic"] }, width: 3 }, " in user space."],
      ["The slow path calls the ", { id: "b2", answer: { type: "text", value: "futex", accept: ["futex"] }, width: 4 }, " system call."],
    ],
      solution: [
        '**compare-and-swap (CAS)** — a single atomic instruction, no syscall needed.',
        '**FUTEX_WAIT** — the kernel adds the thread to a wait queue keyed by the lock\'s address.',
        '**FUTEX_WAKE** — the kernel wakes one or more threads sleeping on that address.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 8. lock-comparison ── */
    {
      id: 'lock-comparison',
      title: 'Spinlock vs. mutex vs. futex',
      scene(s) {
        const hdr = s.text('Lock comparison', { x: 480, y: 50, size: 28, color: C.yellow });

        const spinBox = s.rect(40, 110, 270, 180, { fill: FILL.orange, radius: 10, visible: false });
        const spinT = s.text('Spinlock', { x: 175, y: 140, size: 24, color: C.orange, visible: false });
        const spinD = s.text('• Busy-waits (burns CPU)\n• No syscall overhead\n• Best: very short holds', { x: 175, y: 210, size: 16, color: C.muted, anchor: [0.5, 0.5], visible: false });

        const mtxBox = s.rect(345, 110, 270, 180, { fill: FILL.purple, radius: 10, visible: false });
        const mtxT = s.text('Mutex (kernel)', { x: 480, y: 140, size: 24, color: C.purple, visible: false });
        const mtxD = s.text('• Sleeps the waiter\n• Always syscall\n• Best: long holds', { x: 480, y: 210, size: 16, color: C.muted, anchor: [0.5, 0.5], visible: false });

        const futBox = s.rect(650, 110, 270, 180, { fill: FILL.green, radius: 10, visible: false });
        const futT = s.text('Futex-based', { x: 785, y: 140, size: 24, color: C.green, visible: false });
        const futD = s.text('• CAS fast path (no syscall)\n• Kernel sleep on contention\n• Best of both worlds', { x: 785, y: 210, size: 16, color: C.muted, anchor: [0.5, 0.5], visible: false });

        const verdict = s.text('pthread_mutex = futex-based → default choice for userspace', { x: 480, y: 380, size: 22, color: C.green, visible: false });

        return { hdr, spinBox, spinT, spinD, mtxBox, mtxT, mtxD, futBox, futT, futD, verdict };
      },
      steps: [
        { say: 'Let us compare three userspace locking strategies.', do: (s, o) => o.hdr.fadeIn() },
        { say: 'A pure spinlock burns CPU but has zero syscall overhead. Good for nanosecond-scale holds only.', do: (s, o) => s.all(o.spinBox.fadeIn(), o.spinT.fadeIn(), o.spinD.fadeIn()) },
        { say: 'A pure kernel mutex always enters the kernel — expensive even when uncontended.', do: (s, o) => s.all(o.mtxBox.fadeIn(), o.mtxT.fadeIn(), o.mtxD.fadeIn()) },
        { say: 'A futex-based mutex combines both: fast CAS in userspace, kernel sleep only when contended. This is what `pthread_mutex`{pthread mutex} actually uses.', do: (s, o) => s.all(o.futBox.fadeIn(), o.futT.fadeIn(), o.futD.fadeIn(), o.verdict.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 9. workout-prodcons ── */
    {
      id: 'workout-prodcons',
      kind: 'workout',
      title: 'Producer–consumer design',
    say: 'Work it out.',
      prompt: 'You have a single-slot buffer shared by one producer and one consumer thread. Write pseudocode using one mutex and two condition variables (`not_full`, `not_empty`) so that neither thread busy-waits. Why is a `while` loop needed around each `cond_wait`?',
      answer: { type: 'proof' },
      hints: [
        'The producer waits on not_full when the slot is occupied.',
        'The consumer waits on not_empty when the slot is empty.',
        'Consider spurious wakeups — what if wait returns without a signal?',
      ],
      solution: [
        '**Producer:** `lock(mtx); while (full) cond_wait(not_full, mtx); buffer = item; full = true; cond_signal(not_empty); unlock(mtx);`',
        '**Consumer:** `lock(mtx); while (!full) cond_wait(not_empty, mtx); item = buffer; full = false; cond_signal(not_full); unlock(mtx);`',
        'The `while` loop is needed because **spurious wakeups** can occur: the POSIX spec allows `pthread_cond_wait` to return even without a signal, so the predicate must always be rechecked.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 10. explain-futex ── */
    {
      id: 'explain-futex',
      kind: 'explain',
      title: 'Why does the futex need a kernel component at all?',
    say: 'Explain it back.',
      prompt: 'If the fast path is pure userspace, explain why the futex still needs kernel involvement. What would go wrong with a pure userspace solution?',
      points: [
        'A pure userspace solution can only busy-wait (spinlock). There is no way to voluntarily sleep and be woken without kernel help, because scheduling is a kernel operation.',
        'The kernel provides **wait queues** keyed by the futex address. `FUTEX_WAIT` atomically checks the value and sleeps — avoiding the race where the value changes between the check and the sleep.',
        'The atomicity guarantee is critical: without it, a thread could see "lock is held", then the holder releases and calls `FUTEX_WAKE`, and *then* the waiter sleeps — missing the wake and sleeping forever (a lost wakeup, just like a bare condvar signal).',
      ],
    },
  ],
};
