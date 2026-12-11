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
        const hid = { visible: false };
        const tA = s.rect(60, 60, 200, 60, { fill: FILL.blue, radius: 8, ...hid });
        const tAL = s.text('Thread A', { x: 160, y: 90, size: 28, color: C.blue, ...hid });
        const tB = s.rect(700, 60, 200, 60, { fill: FILL.red, radius: 8, ...hid });
        const tBL = s.text('Thread B', { x: 800, y: 90, size: 28, color: C.red, ...hid });

        const bal = s.rect(360, 60, 240, 60, { fill: FILL.muted, radius: 8, ...hid });
        const balL = s.text('balance = 100', { x: 480, y: 90, size: 26, font: 'mono', ...hid });
        const wA = s.arrow(266, 90, 352, 90, { color: C.blue, ...hid });
        const wB = s.arrow(694, 90, 608, 90, { color: C.red, ...hid });
        const race = s.text('Both read, add, write back: one update can be lost', { x: 480, y: 165, size: 26, color: C.yellow, ...hid });

        const mtxT = s.text('mutex', { x: 480, y: 222, size: 26, color: C.purple, visible: false });
        const mtx = s.rect(330, 245, 300, 60, { fill: FILL.purple, radius: 8, visible: false });
        const mtxL = s.text('unlocked', { x: 480, y: 275, size: 26, font: 'mono', color: C.purple, visible: false });

        const code = s.code(
          'pthread_mutex_lock(&mtx);\n' +
          'balance += amount;\n' +
          'pthread_mutex_unlock(&mtx);',
          { lang: 'c', x: 480, y: 410, size: 24, anchor: [0.5, 0.5], visible: false },
        );

        const holdA = s.arrow(170, 128, 322, 262, { color: C.blue, visible: false });
        const tryB = s.arrow(790, 128, 638, 262, { color: C.red, dash: true, visible: false });
        const holdB = s.arrow(790, 128, 638, 262, { color: C.red, visible: false });
        const blocked = s.text('B blocks in lock()', { x: 780, y: 300, size: 26, color: C.red, visible: false });
        const ok = s.text('✓ Both updates kept: 200', { x: 480, y: 520, size: 28, color: C.green, visible: false });

        return { tA, tAL, tB, tBL, bal, balL, wA, wB, race, mtxT, mtx, mtxL, code, holdA, tryB, holdB, blocked, ok };
      },
      steps: [
        { say: 'Two threads update one shared bank balance. Each reads it, adds, and writes it back, so without protection one update can overwrite the other. That is a data race.', do: async (s, o) => { await s.all(o.tA.fadeIn(), o.tAL.fadeIn(), o.tB.fadeIn(), o.tBL.fadeIn(), o.bal.fadeIn(), o.balL.fadeIn()); await s.all(o.wA.fadeIn(), o.wB.fadeIn(), o.race.fadeIn()); } },
        { say: 'A POSIX mutex guards the critical section, the code that touches the balance. Only one thread can hold the mutex at a time.', do: (s, o) => s.all(o.race.fadeOut(), o.mtxT.fadeIn(), o.mtx.fadeIn(), o.mtxL.fadeIn(), o.code.fadeIn()) },
        { say: 'Thread A calls `pthread_mutex_lock`{pthread mutex lock} and gets the mutex. Thread B tries too, finds it locked, and blocks. A adds 50, so the balance is now 150.', do: async (s, o) => { o.mtxL.setText('locked by A'); o.code.highlightLines([2]); o.balL.setText('balance = 150'); await s.all(o.holdA.fadeIn(), o.tryB.fadeIn(), o.blocked.fadeIn()); } },
        { say: 'When Thread A unlocks, the kernel wakes Thread B, which takes the mutex and adds its own 50. The balance is 200: no update is lost.', do: async (s, o) => { o.mtxL.setText('locked by B'); o.balL.setText('balance = 200'); await s.all(o.holdA.fadeOut(), o.tryB.fadeOut(), o.blocked.fadeOut(), o.holdB.fadeIn(), o.ok.fadeIn()); } },
      ],
    },

    /* ── 2. condvar ── */
    {
      id: 'condvar',
      title: 'Condition variables',
      scene(s) {
        const prod = s.rect(50, 50, 200, 56, { fill: FILL.blue, radius: 8, visible: false });
        const prodL = s.text('Producer', { x: 150, y: 78, size: 28, color: C.blue, visible: false });
        const cons = s.rect(460, 50, 200, 56, { fill: FILL.red, radius: 8, visible: false });
        const consL = s.text('Consumer', { x: 560, y: 78, size: 28, color: C.red, visible: false });

        const prodCode = s.code(
          'pthread_mutex_lock(&mtx);\n' +
          'count++;\n' +
          'pthread_cond_signal(&cond);\n' +
          'pthread_mutex_unlock(&mtx);',
          { lang: 'c', x: 50, y: 140, size: 22, anchor: [0, 0], visible: false },
        );
        const waitCode = s.code(
          'pthread_mutex_lock(&mtx);\n' +
          'while (count == 0)\n' +
          '  pthread_cond_wait(&cond, &mtx);\n' +
          '// consume item\n' +
          'pthread_mutex_unlock(&mtx);',
          { lang: 'c', x: 460, y: 140, size: 22, anchor: [0, 0], visible: false },
        );

        const buf = s.rect(330, 380, 300, 64, { fill: FILL.yellow, radius: 8, visible: false });
        const bufL = s.text('count = 0', { x: 480, y: 412, size: 28, font: 'mono', color: C.yellow, visible: false });

        const sleeping = s.text('💤 asleep', { x: 690, y: 78, size: 26, color: C.muted, anchor: [0, 0.5], visible: false });
        const woken = s.text('⏰ woken', { x: 690, y: 78, size: 26, color: C.green, anchor: [0, 0.5], visible: false });
        const trap = s.text('Woken is not ready: re-check count after every wakeup', { x: 480, y: 510, size: 26, color: C.yellow, visible: false });

        return { prod, prodL, cons, consL, prodCode, waitCode, buf, bufL, sleeping, woken, trap };
      },
      steps: [
        { say: 'A condition variable lets a thread sleep until a condition on shared data becomes true. Here a consumer needs `count`{count}, the number of items, to be above zero.', do: (s, o) => s.all(o.prod.fadeIn(), o.prodL.fadeIn(), o.cons.fadeIn(), o.consL.fadeIn(), o.buf.fadeIn(), o.bufL.fadeIn()) },
        { say: 'The consumer locks the mutex, sees that `count`{count} is zero, and calls `pthread_cond_wait`{pthread cond wait}. That call atomically releases the mutex and puts the consumer to sleep.', do: async (s, o) => { await o.waitCode.fadeIn(); o.waitCode.highlightLines([3]); await o.sleeping.fadeIn(); } },
        { say: 'The producer locks the mutex, increments `count`{count}, and calls `pthread_cond_signal`{pthread cond signal}. The consumer wakes, but its wait returns only after it has re-acquired the mutex.', do: async (s, o) => { await o.prodCode.fadeIn(); o.prodCode.highlightLines([3]); o.bufL.setText('count = 1'); await s.all(o.sleeping.fadeOut(), o.woken.fadeIn()); } },
        { say: 'Why a `while`{while} loop and not an `if`{if}? The wait can return spuriously, or another consumer may take the item first, so always re-check the condition after waking.', do: async (s, o) => { o.prodCode.clearHighlights(); o.waitCode.highlightLines([2]); await o.trap.fadeIn(); } },
      ],
    },

    /* ── 3. producer-consumer ── */
    {
      id: 'producer-consumer',
      title: 'Producer–consumer pattern',
      scene(s) {
        const prodBox = s.rect(40, 70, 200, 60, { fill: FILL.blue, radius: 8, visible: false });
        const prodL = s.text('Producer', { x: 140, y: 100, size: 28, color: C.blue, visible: false });
        const consBox = s.rect(720, 70, 200, 60, { fill: FILL.red, radius: 8, visible: false });
        const consL = s.text('Consumer', { x: 820, y: 100, size: 28, color: C.red, visible: false });

        const slots = [];
        const items = [];
        const nums = [];
        for (let i = 0; i < 5; i++) {
          const x = 256 + (4 - i) * 92;
          slots.push(s.rect(x, 200, 80, 70, { fill: FILL.muted, radius: 6, visible: false }));
          items.push(s.rect(x, 200, 80, 70, { fill: FILL.blue, radius: 6, visible: false }));
          nums.push(s.text(String(i + 1), { x: x + 40, y: 235, size: 28, font: 'mono', color: C.blue, visible: false }));
        }
        const inArrow = s.arrow(180, 138, 246, 222, { color: C.blue, visible: false });
        const outArrow = s.arrow(714, 222, 780, 138, { color: C.red, visible: false });

        const notFull = s.text('cond `not_full`', { x: 200, y: 330, size: 26, color: C.blue, visible: false });
        const mtxL = s.text('mutex `mtx`', { x: 480, y: 330, size: 26, color: C.purple, visible: false });
        const notEmpty = s.text('cond `not_empty`', { x: 760, y: 330, size: 26, color: C.red, visible: false });

        const full = s.text('Full: the producer sleeps on `not_full`', { x: 480, y: 430, size: 26, color: C.yellow, visible: false });
        const resume = s.text('Consumer took 1, signalled `not_full`: producer wakes', { x: 480, y: 430, size: 26, color: C.green, visible: false });

        return { prodBox, prodL, consBox, consL, slots, items, nums, inArrow, outArrow, notFull, notEmpty, mtxL, full, resume };
      },
      steps: [
        { say: 'A bounded buffer connects a producer and a consumer. The producer must wait when the buffer is full; the consumer must wait when it is empty.', do: (s, o) => s.all(o.prodBox.fadeIn(), o.prodL.fadeIn(), o.consBox.fadeIn(), o.consL.fadeIn()) },
        { say: 'Five slots, one mutex guarding them, and two condition variables: `not_full`{not full}, where the producer waits, and `not_empty`{not empty}, where the consumer waits.', do: async (s, o) => { await s.all(...o.slots.map((r) => r.fadeIn()), o.inArrow.fadeIn(), o.outArrow.fadeIn()); await s.all(o.notFull.fadeIn(), o.mtxL.fadeIn(), o.notEmpty.fadeIn()); } },
        { say: 'The producer fills all five slots. Now the buffer is full, so it calls `pthread_cond_wait`{pthread cond wait} on `not_full`{not full} and sleeps.', do: async (s, o) => { await s.stagger(o.items.map((r, i) => () => s.all(r.fadeIn(), o.nums[i].fadeIn())), 250); await o.full.fadeIn(); } },
        { say: 'The consumer takes item one and signals `not_full`{not full}. The producer wakes, re-checks under the mutex, finds a free slot, and carries on.', do: (s, o) => s.all(o.items[0].fadeOut(), o.nums[0].fadeOut(), o.full.fadeOut(), o.resume.fadeIn()) },
      ],
    },

    /* ── 4. try-condvar ── */
    {
      id: 'try-condvar',
      kind: 'try',
      title: 'The lost-wakeup bug',
      say: 'Your turn.',
      prompt: 'The producer calls `pthread_cond_signal` while no thread is waiting. **Afterwards** the consumer calls `pthread_cond_wait` without checking any condition first. What happens?',
      answer: { type: 'choice', value: 'lost' },
      choices: [
        { id: 'lost', label: 'The signal is lost; the consumer sleeps until some later signal, maybe forever', why: 'Correct: condition-variable signals are not queued. With no waiter, the signal wakes nobody and leaves no trace.' },
        { id: 'queued', label: 'The signal is queued, so the wait returns at once', why: 'Unlike a semaphore post, a condvar signal is not remembered. A later wait does not see it.' },
        { id: 'error', label: '`pthread_cond_signal` returns an error', why: 'No: signalling with no waiters is legal. It returns 0 and does nothing.' },
      ],
      hint: 'Compare condvar signals with semaphore posts. Is a signal remembered when nobody is waiting?',
      solution: [
        'Condition-variable signals are **not saved**. If no thread is blocked in `pthread_cond_wait`, the signal vanishes, and a thread that waits later sleeps until the next signal.',
        'That is why the condition (`while (count == 0)`) and the mutex are essential: the producer changes `count` under the mutex before signalling, and the consumer checks `count` under the same mutex before waiting. If the item is already there, the consumer never waits, so no signal is needed.',
      ],
    },

    /* ── interlude ── */

    /* ── 5. futex-mechanism ── */
    {
      id: 'futex-mechanism',
      title: 'The futex: fast userspace mutex',
      scene(s) {
        const user = s.rect(40, 40, 880, 210, { fill: FILL.blue, radius: 10, visible: false });
        const userL = s.text('User space', { x: 896, y: 76, size: 28, color: C.blue, anchor: [1, 0.5], visible: false });
        const kern = s.rect(40, 330, 880, 200, { fill: FILL.purple, radius: 10, visible: false });
        const kernL = s.text('Kernel', { x: 896, y: 366, size: 28, color: C.purple, anchor: [1, 0.5], visible: false });

        const cas = s.code('CAS(&lock, 0, 1)', { lang: 'c', x: 64, y: 140, size: 24, anchor: [0, 0.5], visible: false });
        const fast = s.text('✓ was 0: taken, no syscall', { x: 64, y: 200, size: 26, color: C.green, anchor: [0, 0.5], visible: false });

        const waitArrow = s.arrow(430, 150, 430, 404, { color: C.yellow, visible: false });
        const waitWhy = s.text('held: mark it 2, sleep', { x: 415, y: 290, size: 26, color: C.yellow, anchor: [1, 0.5], visible: false });
        const futexWait = s.code('futex(&lock, FUTEX_WAIT, 2)', { lang: 'c', x: 64, y: 430, size: 24, anchor: [0, 0.5], visible: false });
        const queue = s.text('queued on `&lock`, asleep', { x: 64, y: 495, size: 26, color: C.purple, anchor: [0, 0.5], visible: false });

        const xchg = s.code('atomic_exchange(&lock, 0)', { lang: 'c', x: 500, y: 140, size: 24, anchor: [0, 0.5], visible: false });
        const fastUnlock = s.text('✓ was 1: no waiters, done', { x: 500, y: 200, size: 26, color: C.green, anchor: [0, 0.5], visible: false });

        const wakeArrow = s.arrow(860, 150, 860, 404, { color: C.yellow, visible: false });
        const wakeWhy = s.text('was 2: wake one', { x: 845, y: 290, size: 26, color: C.yellow, anchor: [1, 0.5], visible: false });
        const futexWake = s.code('futex(&lock, FUTEX_WAKE, 1)', { lang: 'c', x: 500, y: 430, size: 24, anchor: [0, 0.5], visible: false });
        const wake = s.text('one sleeper wakes, retries', { x: 500, y: 495, size: 26, color: C.green, anchor: [0, 0.5], visible: false });

        return { user, userL, kern, kernL, cas, fast, waitArrow, waitWhy, futexWait, queue, xchg, fastUnlock, wakeArrow, wakeWhy, futexWake, wake };
      },
      steps: [
        { say: 'On Linux, glibc builds pthread mutexes on the `futex`{futex}, the fast userspace mutex. The lock is one integer in user memory, and the goal is to skip the kernel whenever nobody else wants the lock.', do: (s, o) => s.all(o.user.fadeIn(), o.userL.fadeIn(), o.kern.fadeIn(), o.kernL.fadeIn()) },
        { say: 'To lock, a thread runs one atomic compare-and-swap on that integer, from zero to one. If the lock was free, the thread now holds it, with no system call at all.', do: (s, o) => s.all(o.cas.fadeIn(), o.fast.fadeIn()) },
        { say: 'If the CAS fails, the lock is held. The thread marks it two, meaning locked with waiters, and calls `FUTEX_WAIT`{futex wait}. The kernel checks that the lock still reads two and, in the same atomic step, queues the thread on a wait queue keyed by the lock address.', do: async (s, o) => { await s.all(o.waitArrow.fadeIn(), o.waitWhy.fadeIn()); await s.all(o.futexWait.fadeIn(), o.queue.fadeIn()); } },
        { say: 'To unlock, the holder atomically swaps zero into the lock. If the old value was one, nobody is waiting, and the unlock never leaves user space.', do: (s, o) => s.all(o.xchg.fadeIn(), o.fastUnlock.fadeIn()) },
        { say: 'Only if the old value was two does it call `FUTEX_WAKE`{futex wake}, and the kernel wakes one sleeper, which retries the lock. So the fast path is pure user space, and only contention costs a system call.', do: async (s, o) => { await s.all(o.wakeArrow.fadeIn(), o.wakeWhy.fadeIn()); await s.all(o.futexWake.fadeIn(), o.wake.fadeIn()); } },
      ],
    },

    /* ── 6. build-spinlock ── */
    {
      id: 'build-spinlock',
      title: 'Building a spinlock with atomics',
      scene(s) {
        const word = s.rect(60, 110, 180, 70, { fill: FILL.muted, radius: 8, visible: false });
        const wordL = s.text('lock = 0', { x: 150, y: 145, size: 28, font: 'mono', visible: false });
        const free = s.text('0 = free', { x: 150, y: 222, size: 26, color: C.muted, visible: false });
        const held = s.text('1 = held', { x: 150, y: 260, size: 26, color: C.muted, visible: false });

        const code = s.code(
          'void spin_lock(atomic_int *lock) {\n' +
          '    int expected = 0;\n' +
          '    while (!atomic_compare_exchange_weak(\n' +
          '                lock, &expected, 1))\n' +
          '        expected = 0;  // CAS wrote 1 here\n' +
          '}\n' +
          '\n' +
          'void spin_unlock(atomic_int *lock) {\n' +
          '    atomic_store(lock, 0);\n' +
          '}',
          { lang: 'c', x: 290, y: 50, size: 22, anchor: [0, 0], visible: false },
        );

        const casNote = s.text('CAS: if `*lock == expected`, store 1 and return true', { x: 480, y: 438, size: 26, color: C.green, visible: false });
        const trapNote = s.text('else copy `*lock` into `expected` and return false', { x: 480, y: 484, size: 26, color: C.yellow, visible: false });
        const warn = s.text('⚠ A waiter burns its CPU: only for very short holds', { x: 480, y: 532, size: 26, color: C.red, visible: false });

        return { word, wordL, free, held, code, casNote, trapNote, warn };
      },
      steps: [
        { say: 'A spinlock is one shared integer: zero means free, one means held. Taking it means changing zero to one atomically, so two threads can never both see zero and both win.', do: (s, o) => s.all(o.word.fadeIn(), o.wordL.fadeIn(), o.free.fadeIn(), o.held.fadeIn()) },
        { say: '`spin_lock`{spin lock} loops on `atomic_compare_exchange_weak`{atomic compare exchange weak}, the C11 compare-and-swap, trying to swap the lock from zero to one. Once it succeeds, this thread holds the lock.', do: async (s, o) => { await o.code.fadeIn(); o.code.highlightLines([3, 4]); o.wordL.setText('lock = 1'); await o.wordL.indicate(); } },
        { say: 'Here is the trap. A failed CAS writes the value it saw, a one, into `expected`{expected}, so the loop must reset it to zero before trying again. The weak form may also fail spuriously, and the loop absorbs that too.', do: async (s, o) => { o.code.highlightLines([5]); await s.all(o.casNote.fadeIn(), o.trapNote.fadeIn()); } },
        { say: 'Unlocking is an atomic store of zero. A waiting thread burns its CPU, and if the holder is preempted it can spin for a whole time slice, so spinlocks suit only very short critical sections.', do: async (s, o) => { o.code.highlightLines([9]); o.wordL.setText('lock = 0'); await s.all(o.wordL.indicate(), o.warn.fadeIn()); } },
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
        ['\\text{An uncontended lock takes one atomic }', { id: 'b1', chips: ['\\text{compare-and-swap}', '\\text{system call}', '\\text{spin loop}'], answer: '\\text{compare-and-swap}', hint: 'The fast path never enters the kernel.' }, '\\text{.}'],
        ['\\text{A thread that finds the lock held calls }\\texttt{futex}\\text{ with }', { id: 'b2', chips: ['\\texttt{FUTEX\\_WAIT}', '\\texttt{FUTEX\\_WAKE}'], answer: '\\texttt{FUTEX\\_WAIT}', hint: 'It needs to sleep until the lock is released.' }, '\\text{.}'],
        ['\\text{An unlock that finds waiters calls }\\texttt{futex}\\text{ with }', { id: 'b3', chips: ['\\texttt{FUTEX\\_WAIT}', '\\texttt{FUTEX\\_WAKE}'], answer: '\\texttt{FUTEX\\_WAKE}', hint: 'Someone is asleep on the lock address.' }, '\\text{.}'],
      ],
      solution: [
        '**compare-and-swap (CAS)**: a single atomic instruction in user space, with no system call.',
        '**`FUTEX_WAIT`**: the kernel checks that the lock word still holds the expected value and, atomically with that check, puts the thread on a wait queue keyed by the lock\'s address.',
        '**`FUTEX_WAKE`**: the kernel wakes up to the requested number of threads (one, for a mutex) sleeping on that address.',
      ],
    },

    /* ── 8. lock-comparison ── */
    {
      id: 'lock-comparison',
      title: 'Spinlock vs. kernel lock vs. futex',
      scene(s) {
        const q = s.text('What does each lock cost, and what does a waiter do?', { x: 480, y: 60, size: 28, color: C.yellow, visible: false });

        const col = (x, color, fill, title, lines) => {
          const cx = x + 140;
          return {
            box: s.rect(x, 105, 280, 260, { fill, radius: 10, visible: false }),
            title: s.text(title, { x: cx, y: 142, size: 28, color, visible: false }),
            lines: lines.map((t, i) => s.text(t, { x: cx, y: 200 + i * 45, size: 26, color: i === 3 ? undefined : C.muted, visible: false })),
          };
        };
        const spin = col(40, C.orange, FILL.orange, 'Spinlock', ['waiter spins on CPU', 'never syscalls', 'very short holds', 'cost: 1 atomic op']);
        const kern = col(340, C.purple, FILL.purple, 'Kernel-only lock', ['waiter sleeps', 'syscall every time', 'e.g. `semop()`', 'cost: 1 syscall']);
        const fut = col(640, C.green, FILL.green, 'Futex-based', ['CAS fast path', 'sleeps if contended', 'best of both', 'cost: 1 atomic op']);

        const verdict = s.text('`pthread_mutex_lock` is futex-based: use it by default', { x: 480, y: 430, size: 26, color: C.green, visible: false });

        return { q, spin, kern, fut, verdict };
      },
      steps: [
        { say: 'Three ways to build a lock in user space. For each, ask what an uncontended lock costs, and what a waiter does when the lock is taken.', do: (s, o) => o.q.fadeIn() },
        { say: 'A pure spinlock never enters the kernel, so an uncontended lock is one atomic instruction. But a waiter spins and burns its CPU, so it suits only very short critical sections.', do: (s, o) => s.all(o.spin.box.fadeIn(), o.spin.title.fadeIn(), ...o.spin.lines.map((t) => t.fadeIn())) },
        { say: 'A kernel-only lock, like a System V semaphore, makes a system call on every lock and unlock. Waiters sleep instead of spinning, but even an uncontended lock pays for the trip into the kernel.', do: (s, o) => s.all(o.kern.box.fadeIn(), o.kern.title.fadeIn(), ...o.kern.lines.map((t) => t.fadeIn())) },
        { say: 'A futex-based mutex takes the best of both: one CAS in user space when uncontended, and a kernel sleep only under contention. That is what glibc\'s `pthread_mutex_lock`{pthread mutex lock} does, so it is the default choice.', do: (s, o) => s.all(o.fut.box.fadeIn(), o.fut.title.fadeIn(), ...o.fut.lines.map((t) => t.fadeIn()), o.verdict.fadeIn()) },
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
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Keep a flag `full` next to the buffer. The producer waits on `not_full` while the slot is occupied.',
        'The consumer waits on `not_empty` while the slot is empty. Each side signals the other after changing `full`.',
        'Consider spurious wakeups: what if `cond_wait` returns without any signal?',
      ],
      solution: [
        '**Producer:** `lock(mtx); while (full) cond_wait(not_full, mtx); buffer = item; full = true; cond_signal(not_empty); unlock(mtx);`',
        '**Consumer:** `lock(mtx); while (!full) cond_wait(not_empty, mtx); item = buffer; full = false; cond_signal(not_full); unlock(mtx);`',
        'The `while` loop is needed because POSIX allows **spurious wakeups**: `pthread_cond_wait` may return without a signal, so the condition must be rechecked. With more than one consumer, another thread could also empty the slot between the signal and the wakeup.',
      ],
      rubric: [
        'Each thread tests its condition in a `while` loop while holding the mutex.',
        'The producer signals `not_empty` after filling; the consumer signals `not_full` after emptying.',
        'The answer names spurious wakeups as the reason for `while`.',
      ],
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
