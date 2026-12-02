import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'kernel-sync',
  title: 'Kernel synchronization',
  goals: [
    'Understand race conditions from concurrent access',
    'Compare spinlocks, mutexes, and semaphores',
    'Explain atomic operations and when to use them',
    'Describe how RCU achieves lock-free reads',
  ],
  beats: [
    /* ── 1. race-condition ── */
    {
      id: 'race-condition',
      title: 'Race condition: lost update',
      scene(s) {
        const cpu0 = s.rect(80, 60, 180, 50, { fill: FILL.blue, radius: 8 });
        const cpu0L = s.text('CPU 0', { x: 170, y: 85, size: 24, color: C.blue });
        const cpu1 = s.rect(700, 60, 180, 50, { fill: FILL.red, radius: 8 });
        const cpu1L = s.text('CPU 1', { x: 790, y: 85, size: 24, color: C.red });

        const shared = s.rect(360, 250, 240, 60, { fill: FILL.yellow, radius: 8 });
        const sharedL = s.text('count = 0', { x: 480, y: 280, size: 26, font: 'mono', color: C.yellow });

        const t0 = s.text('', { x: 170, y: 170, size: 20, font: 'mono', color: C.blue, anchor: [0.5, 0], visible: false });
        const t1 = s.text('', { x: 790, y: 170, size: 20, font: 'mono', color: C.red, anchor: [0.5, 0], visible: false });

        const lost = s.text('Lost update!', { x: 480, y: 370, size: 30, color: C.red, visible: false });

        return { cpu0, cpu0L, cpu1, cpu1L, shared, sharedL, t0, t1, lost };
      },
      steps: [
        { say: 'Two CPUs share a variable `count`{count} initialised to zero.', do: (s, o) => s.all(o.cpu0.fadeIn(), o.cpu0L.fadeIn(), o.cpu1.fadeIn(), o.cpu1L.fadeIn(), o.shared.fadeIn(), o.sharedL.fadeIn()) },
        { say: 'CPU 0 reads count as zero into a register.', do: async (s, o) => { o.t0.text = 'reg = 0'; await o.t0.fadeIn(); } },
        { say: 'Before CPU 0 writes back, CPU 1 also reads zero.', do: async (s, o) => { o.t1.text = 'reg = 0'; await o.t1.fadeIn(); } },
        { say: 'Both increment their register to one and write it back. The final value is one instead of two — a lost update.', do: async (s, o) => { o.t0.text = 'reg = 1 → store'; o.t1.text = 'reg = 1 → store'; o.sharedL.text = 'count = 1'; await o.lost.fadeIn(); } },
      ],
    },

    /* ── 2. atomic-ops ── */
    {
      id: 'atomic-ops',
      title: 'Atomic operations',
      scene(s) {
        const cpu0 = s.rect(80, 80, 180, 50, { fill: FILL.blue, radius: 8 });
        const cpu0L = s.text('CPU 0', { x: 170, y: 105, size: 24, color: C.blue });
        const cpu1 = s.rect(700, 80, 180, 50, { fill: FILL.red, radius: 8 });
        const cpu1L = s.text('CPU 1', { x: 790, y: 105, size: 24, color: C.red });

        const shared = s.rect(360, 260, 240, 60, { fill: FILL.green, radius: 8, visible: false });
        const sharedL = s.text('count = 0', { x: 480, y: 290, size: 26, font: 'mono', color: C.green, visible: false });

        const code = s.code('atomic_inc(&count);', { lang: 'c', x: 480, y: 180, size: 22, anchor: [0.5, 0.5], visible: false });

        const bus = s.text('🔒 Bus locked — single instruction', { x: 480, y: 370, size: 22, color: C.purple, visible: false });
        const result = s.text('count = 2  ✓', { x: 480, y: 430, size: 28, font: 'mono', color: C.green, visible: false });

        return { cpu0, cpu0L, cpu1, cpu1L, shared, sharedL, code, bus, result };
      },
      steps: [
        { say: 'The fix for simple counters is an atomic operation.', do: (s, o) => s.all(o.cpu0.fadeIn(), o.cpu0L.fadeIn(), o.cpu1.fadeIn(), o.cpu1L.fadeIn()) },
        { say: '`atomic_inc`{atomic inc} compiles to a single locked read-modify-write instruction.', do: async (s, o) => { await s.all(o.shared.fadeIn(), o.sharedL.fadeIn()); await o.code.fadeIn(); } },
        { say: 'The hardware locks the memory bus so no other core can interleave.', do: (s, o) => o.bus.fadeIn() },
        { say: 'Both increments are serialised. The result is correctly two.', do: async (s, o) => { o.sharedL.text = 'count = 2'; await o.result.fadeIn(); } },
      ],
    },

    /* ── 3. spinlock ── */
    {
      id: 'spinlock',
      title: 'Spinlocks',
      scene(s) {
        const lock = s.rect(380, 40, 200, 50, { fill: FILL.purple, radius: 8, visible: false });
        const lockL = s.text('spin_lock', { x: 480, y: 65, size: 22, font: 'mono', color: C.purple, visible: false });

        const cpu0 = s.rect(100, 160, 200, 50, { fill: FILL.blue, radius: 8, visible: false });
        const cpu0L = s.text('CPU 0 — holds lock', { x: 200, y: 185, size: 20, color: C.blue, visible: false });

        const cpu1 = s.rect(660, 160, 200, 50, { fill: FILL.red, radius: 8, visible: false });
        const cpu1L = s.text('CPU 1 — spinning', { x: 760, y: 185, size: 20, color: C.red, visible: false });

        const arrow0 = s.arrow(200, 140, 420, 90, { color: C.blue });
        const arrow1 = s.arrow(760, 140, 540, 90, { color: C.red });

        const cs = s.rect(160, 280, 280, 120, { fill: FILL.blue, radius: 8, visible: false });
        const csL = s.text('Critical section\n(short work)', { x: 300, y: 340, size: 20, color: C.blue, width: 240, align: 'center', visible: false });

        const spin = s.code('while (locked)\n  cpu_relax();', { lang: 'c', x: 760, y: 320, size: 20, anchor: [0.5, 0.5], visible: false });

        const done = s.text('CPU 0 releases → CPU 1 enters', { x: 480, y: 470, size: 22, color: C.green, visible: false });

        return { lock, lockL, cpu0, cpu0L, cpu1, cpu1L, arrow0, arrow1, cs, csL, spin, done };
      },
      steps: [
        { say: 'A spinlock protects a critical section. Only one CPU can hold it.', do: (s, o) => s.all(o.lock.fadeIn(), o.lockL.fadeIn()) },
        { say: 'CPU 0 acquires the lock and enters the critical section.', do: (s, o) => s.all(o.cpu0.fadeIn(), o.cpu0L.fadeIn(), o.arrow0.draw(), o.cs.fadeIn(), o.csL.fadeIn()) },
        { say: 'CPU 1 tries to acquire the same lock but it is taken, so it spins in a tight loop, burning cycles.', do: (s, o) => s.all(o.cpu1.fadeIn(), o.cpu1L.fadeIn(), o.arrow1.draw(), o.spin.fadeIn()) },
        { say: 'When CPU 0 releases the lock, CPU 1 stops spinning and enters. Spinlocks are fast but waste CPU — use them only for very short critical sections.', do: (s, o) => o.done.fadeIn() },
      ],
    },

    /* ── 4. try-spin ── */
    {
      id: 'try-spin',
      kind: 'try',
      title: 'When NOT to use a spinlock?',
    say: 'Your turn.',
      prompt: 'A spinlock disables preemption and busy-waits. Which situation makes a spinlock dangerous?',
      answer: { type: 'choice', value: 'sleep' },
      choices: [
        { id: 'sleep', label: 'Code that might sleep (e.g. kmalloc with GFP_KERNEL)', why: 'Correct — sleeping while holding a spinlock deadlocks the CPU since no one can release it.' },
        { id: 'short', label: 'A three-line critical section', why: 'Short sections are exactly what spinlocks are for.' },
        { id: 'multi', label: 'A system with many CPUs', why: 'Spinlocks work fine on SMP. More CPUs just means more potential contention, but that is their purpose.' },
      ],
      hint: 'Think about what happens if the holder cannot run.',
      solution: ['Sleeping while holding a spinlock means the holder is **descheduled**. The spinning CPU waits forever because the holder cannot wake up to release the lock — a **deadlock**.'],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 5. mutex ── */
    {
      id: 'mutex',
      title: 'Mutexes: sleep instead of spin',
      scene(s) {
        const lock = s.rect(380, 40, 200, 50, { fill: FILL.purple, radius: 8, visible: false });
        const lockL = s.text('mutex', { x: 480, y: 65, size: 22, font: 'mono', color: C.purple, visible: false });

        const p0 = s.rect(100, 150, 220, 50, { fill: FILL.blue, radius: 8, visible: false });
        const p0L = s.text('Process A — holds', { x: 210, y: 175, size: 20, color: C.blue, visible: false });

        const p1 = s.rect(640, 150, 220, 50, { fill: FILL.red, radius: 8, visible: false });
        const p1L = s.text('Process B — sleeps', { x: 750, y: 175, size: 20, color: C.red, visible: false });

        const zzz = s.text('💤', { x: 750, y: 240, size: 36, visible: false });

        const wake = s.text('A releases → B woken up', { x: 480, y: 350, size: 24, color: C.green, visible: false });

        const note = s.text('No wasted CPU cycles while waiting', { x: 480, y: 420, size: 20, color: C.muted, visible: false });

        return { lock, lockL, p0, p0L, p1, p1L, zzz, wake, note };
      },
      steps: [
        { say: 'A mutex is like a spinlock but instead of spinning, the waiter sleeps.', do: (s, o) => s.all(o.lock.fadeIn(), o.lockL.fadeIn()) },
        { say: 'Process A holds the mutex. Process B calls `mutex_lock`{mutex lock} and is put to sleep by the scheduler.', do: (s, o) => s.all(o.p0.fadeIn(), o.p0L.fadeIn(), o.p1.fadeIn(), o.p1L.fadeIn(), o.zzz.fadeIn()) },
        { say: 'When A releases, the kernel wakes B. No CPU cycles are wasted spinning.', do: (s, o) => s.all(o.wake.fadeIn(), o.note.fadeIn()) },
      ],
    },

    /* ── 6. semaphore ── */
    {
      id: 'semaphore',
      title: 'Semaphores: counting access',
      scene(s) {
        const sem = s.rect(340, 40, 280, 50, { fill: FILL.purple, radius: 8, visible: false });
        const semL = s.text('semaphore (count = 3)', { x: 480, y: 65, size: 22, font: 'mono', color: C.purple, visible: false });

        const slots = [];
        const slotLabels = [];
        const names = ['P1', 'P2', 'P3'];
        const colors = [C.blue, C.teal, C.orange];
        for (let i = 0; i < 3; i++) {
          slots.push(s.rect(120 + i * 280, 160, 200, 50, { fill: FILL.blue, radius: 8, visible: false }));
          slotLabels.push(s.text(names[i] + ' — inside', { x: 220 + i * 280, y: 185, size: 18, color: colors[i], visible: false }));
        }

        const p4 = s.rect(340, 290, 280, 50, { fill: FILL.red, radius: 8, visible: false });
        const p4L = s.text('P4 — count=0, sleeps', { x: 480, y: 315, size: 20, color: C.red, visible: false });

        const note = s.text('Semaphores generalise mutexes to N concurrent holders', { x: 480, y: 420, size: 20, color: C.muted, visible: false });

        return { sem, semL, slots, slotLabels, p4, p4L, note };
      },
      steps: [
        { say: 'A semaphore has a count. Here it allows up to three concurrent accessors.', do: (s, o) => s.all(o.sem.fadeIn(), o.semL.fadeIn()) },
        { say: 'Processes P1, P2, and P3 each call `down`{down} and enter. The count drops to zero.', do: (s, o) => s.all(...o.slots.map(sl => sl.fadeIn()), ...o.slotLabels.map(sl => sl.fadeIn())) },
        { say: 'When P4 arrives, the count is zero so it sleeps until one process calls `up`{up}.', do: (s, o) => s.all(o.p4.fadeIn(), o.p4L.fadeIn()) },
        { say: 'A mutex is simply a semaphore with count one. Semaphores generalise to N holders.', do: (s, o) => o.note.fadeIn() },
      ],
    },

    /* ── 7. blanks-locks ── */
    {
      id: 'blanks-locks',
      kind: 'blanks',
      title: 'Lock types fill-in',
    say: 'Fill in the blanks.',
      prompt: 'Complete each statement about kernel locking primitives.',
      lines: [
      ["Use a ", { id: "b1", answer: { type: "text", value: "spinlock", accept: ["spinlock"] }, width: 5 }, " for short critical sections in interrupt context."],
      ["Use a ", { id: "b2", answer: { type: "text", value: "mutex", accept: ["mutex"] }, width: 4 }, " for longer critical sections that might sleep."],
      ["A ", { id: "b3", answer: { type: "text", value: "semaphore", accept: ["semaphore"] }, width: 6 }, " allows multiple concurrent accessors."],
    ],
      solution: ['**spinlock** — busy-waits, disables preemption, must be short.', '**mutex** — sleeps the waiter, allows sleeping inside the critical section.', '**semaphore** — generalises a mutex with a counter > 1.'],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 8. rcu-idea ── */
    {
      id: 'rcu-idea',
      title: 'RCU: read-copy-update idea',
      scene(s) {
        const title = s.text('Read-Copy-Update', { x: 480, y: 50, size: 30, color: C.purple, visible: false });

        const rBox = s.rect(60, 130, 260, 60, { fill: FILL.blue, radius: 8, visible: false });
        const rL = s.text('Readers: no locks at all', { x: 190, y: 160, size: 20, color: C.blue, visible: false });

        const wBox = s.rect(640, 130, 260, 60, { fill: FILL.red, radius: 8, visible: false });
        const wL = s.text('Writer: copy → update → swap', { x: 770, y: 160, size: 20, color: C.red, visible: false });

        const oldData = s.rect(140, 280, 200, 50, { fill: FILL.yellow, radius: 8, visible: false });
        const oldL = s.text('old data', { x: 240, y: 305, size: 20, color: C.yellow, visible: false });

        const newData = s.rect(620, 280, 200, 50, { fill: FILL.green, radius: 8, visible: false });
        const newL = s.text('new copy', { x: 720, y: 305, size: 20, color: C.green, visible: false });

        const ptr = s.text('ptr', { x: 480, y: 295, size: 22, font: 'mono', color: C.purple, visible: false });
        const arrowOld = s.arrow(460, 295, 345, 295, { color: C.yellow });
        const arrowNew = s.arrow(500, 295, 615, 295, { color: C.green });

        const free = s.text('Old freed after grace period', { x: 480, y: 420, size: 22, color: C.muted, visible: false });

        return { title, rBox, rL, wBox, wL, oldData, oldL, newData, newL, ptr, arrowOld, arrowNew, free };
      },
      steps: [
        { say: 'RCU stands for Read-Copy-Update. It is the kernel\'s most scalable synchronisation technique.', do: (s, o) => o.title.fadeIn() },
        { say: 'Readers enter an RCU read-side section with no locks and no atomic operations — just a preemption disable.', do: (s, o) => s.all(o.rBox.fadeIn(), o.rL.fadeIn()) },
        { say: 'A writer makes a copy of the data, modifies the copy, and atomically swaps the pointer.', do: async (s, o) => { await s.all(o.wBox.fadeIn(), o.wL.fadeIn()); await s.all(o.oldData.fadeIn(), o.oldL.fadeIn(), o.newData.fadeIn(), o.newL.fadeIn(), o.ptr.fadeIn()); await o.arrowOld.draw(); await o.arrowNew.draw(); } },
        { say: 'Existing readers still see the old data safely. New readers see the new copy. The old data is freed after a grace period.', do: (s, o) => o.free.fadeIn() },
      ],
    },

    /* ── 9. rcu-timeline ── */
    {
      id: 'rcu-timeline',
      title: 'RCU grace period',
      scene(s) {
        const baseline = 160;
        const timeY = 500;
        const timeline = s.arrow(60, timeY, 900, timeY, { color: C.muted });
        const timeL = s.text('time →', { x: 910, y: timeY, size: 18, color: C.muted, anchor: [0, 0.5], visible: false });

        // Reader bars
        const r1 = s.rect(100, baseline, 300, 35, { fill: FILL.blue, radius: 6, visible: false });
        const r1L = s.text('Reader A', { x: 110, y: baseline + 17, size: 16, color: C.blue, anchor: [0, 0.5], visible: false });

        const r2 = s.rect(250, baseline + 60, 200, 35, { fill: FILL.teal, radius: 6, visible: false });
        const r2L = s.text('Reader B', { x: 260, y: baseline + 77, size: 16, color: C.teal, anchor: [0, 0.5], visible: false });

        const r3 = s.rect(550, baseline + 120, 250, 35, { fill: FILL.blue, radius: 6, visible: false });
        const r3L = s.text('Reader C (new)', { x: 560, y: baseline + 137, size: 16, color: C.blue, anchor: [0, 0.5], visible: false });

        // Writer swap point
        const swapX = 480;
        const swapLine = s.line(swapX, baseline - 20, swapX, timeY, { color: C.red, dash: true });
        const swapL = s.text('pointer swap', { x: swapX, y: baseline - 30, size: 18, color: C.red, visible: false });

        // Grace period
        const gpX = 480;
        const gpW = 310;
        const gp = s.rect(gpX, timeY - 55, gpW, 35, { fill: FILL.yellow, radius: 6, visible: false });
        const gpL = s.text('grace period', { x: gpX + gpW / 2, y: timeY - 38, size: 18, color: C.yellow, visible: false });

        // Free point
        const freeX = gpX + gpW;
        const freeL = s.text('free old data', { x: freeX + 10, y: timeY - 38, size: 18, color: C.green, anchor: [0, 0.5], visible: false });

        return { timeline, timeL, r1, r1L, r2, r2L, r3, r3L, swapLine, swapL, gp, gpL, freeL };
      },
      steps: [
        { say: 'Let\'s animate the RCU grace period on a timeline.', do: async (s, o) => { await o.timeline.draw(); await o.timeL.fadeIn(); } },
        { say: 'Readers A and B are inside RCU read-side sections when the writer swaps the pointer.', do: (s, o) => s.all(o.r1.fadeIn(), o.r1L.fadeIn(), o.r2.fadeIn(), o.r2L.fadeIn(), o.swapLine.draw(), o.swapL.fadeIn()) },
        { say: 'The grace period begins. It waits for every pre-existing reader to finish.', do: (s, o) => s.all(o.gp.fadeIn(), o.gpL.fadeIn()) },
        { say: 'Reader C starts after the swap — it already sees the new data and does not delay the grace period.', do: (s, o) => s.all(o.r3.fadeIn(), o.r3L.fadeIn()) },
        { say: 'Once all pre-existing readers finish, the grace period ends and the old data is safely freed.', do: (s, o) => o.freeL.fadeIn() },
      ],
    },

    /* ── 10. deadlock ── */
    {
      id: 'deadlock',
      title: 'Deadlock: lock ordering',
      scene(s) {
        const lockA = s.rect(140, 60, 180, 50, { fill: FILL.purple, radius: 8, visible: false });
        const lockAL = s.text('Lock A', { x: 230, y: 85, size: 22, font: 'mono', color: C.purple, visible: false });

        const lockB = s.rect(640, 60, 180, 50, { fill: FILL.purple, radius: 8, visible: false });
        const lockBL = s.text('Lock B', { x: 730, y: 85, size: 22, font: 'mono', color: C.purple, visible: false });

        const cpu0 = s.rect(80, 220, 280, 50, { fill: FILL.blue, radius: 8, visible: false });
        const cpu0L = s.text('CPU 0: holds A, wants B', { x: 220, y: 245, size: 18, color: C.blue, visible: false });

        const cpu1 = s.rect(600, 220, 280, 50, { fill: FILL.red, radius: 8, visible: false });
        const cpu1L = s.text('CPU 1: holds B, wants A', { x: 740, y: 245, size: 18, color: C.red, visible: false });

        const arr0 = s.arrow(360, 245, 600, 85, { color: C.blue });
        const arr1 = s.arrow(600, 245, 320, 85, { color: C.red });

        const dead = s.text('DEADLOCK — circular dependency', { x: 480, y: 370, size: 26, color: C.red, visible: false });

        const fix = s.text('Fix: always acquire locks in the same global order', { x: 480, y: 440, size: 20, color: C.green, visible: false });

        return { lockA, lockAL, lockB, lockBL, cpu0, cpu0L, cpu1, cpu1L, arr0, arr1, dead, fix };
      },
      steps: [
        { say: 'Deadlocks occur when two code paths acquire the same locks in different orders.', do: (s, o) => s.all(o.lockA.fadeIn(), o.lockAL.fadeIn(), o.lockB.fadeIn(), o.lockBL.fadeIn()) },
        { say: 'CPU 0 holds Lock A and tries to acquire Lock B.', do: (s, o) => s.all(o.cpu0.fadeIn(), o.cpu0L.fadeIn(), o.arr0.draw()) },
        { say: 'Meanwhile CPU 1 holds Lock B and tries to acquire Lock A. Neither can proceed.', do: (s, o) => s.all(o.cpu1.fadeIn(), o.cpu1L.fadeIn(), o.arr1.draw(), o.dead.fadeIn()) },
        { say: 'The fix is simple: always acquire locks in the same global order. The kernel uses lockdep to detect violations.', do: (s, o) => o.fix.fadeIn() },
      ],
    },

    /* ── 11. try-deadlock ── */
    {
      id: 'try-deadlock',
      kind: 'try',
      title: 'Spot the deadlock',
    say: 'Your turn.',
      prompt: 'Two kernel functions run concurrently:\n\n**Path 1:** `spin_lock(&A); spin_lock(&B);`\n**Path 2:** `spin_lock(&B); spin_lock(&A);`\n\nWhich fix prevents the deadlock?',
      answer: { type: 'choice', value: 'order' },
      choices: [
        { id: 'order', label: 'Both paths acquire A before B', why: 'Correct — a consistent global lock ordering breaks the cycle.' },
        { id: 'trylock', label: 'Replace all spin_lock with spin_trylock', why: 'trylock avoids blocking but requires retry logic and can livelock. Ordering is the standard fix.' },
        { id: 'disable', label: 'Disable interrupts on both CPUs', why: 'Disabling interrupts does not prevent two CPUs from running these paths concurrently.' },
      ],
      hint: 'If both paths lock A first, can the cycle form?',
      solution: ['Enforcing a **global lock ordering** (always A before B) means no CPU ever holds B while waiting for A, so the circular dependency is impossible.'],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 12. workout-sync ── */
    {
      id: 'workout-sync',
      kind: 'workout',
      title: 'Choosing the right lock',
    say: 'Work it out.',
      prompt: 'A device driver updates a shared counter from both **interrupt context** (top-half IRQ handler) and **process context** (a syscall path). What locking primitive should it use and why? What would go wrong with a plain `mutex`?',
      answer: { type: 'proof' },
      hints: [
        'Interrupt handlers cannot sleep.',
        'What does `spin_lock_irqsave` add beyond `spin_lock`?',
      ],
      solution: [
        'Use **`spin_lock_irqsave`** / **`spin_lock_irq`**.',
        'A mutex sleeps the caller, but interrupt handlers **cannot sleep** — calling `mutex_lock` in an IRQ handler would crash the kernel.',
        'Plain `spin_lock` is also wrong: if the process-context code holds the spinlock and the same CPU takes the interrupt, the IRQ handler spins forever waiting for a lock the interrupted code holds — a **single-CPU deadlock**.',
        '`spin_lock_irqsave` disables interrupts on the local CPU while the lock is held, preventing this scenario.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 13. explain-rcu ── */
    {
      id: 'explain-rcu',
      kind: 'explain',
      title: 'How does RCU achieve lock-free reads?',
    say: 'Explain it back.',
      prompt: 'Explain the three key ideas that let RCU readers proceed without any locks or atomic instructions.',
      points: [
        'Readers only disable preemption (via `rcu_read_lock`), which is a local per-CPU operation — no cache-line bouncing between cores.',
        'Writers never modify data in place. They copy the structure, update the copy, and use `rcu_assign_pointer` to atomically publish the new version.',
        'Old data is not freed immediately. `synchronize_rcu` or `call_rcu` waits for a grace period — until every CPU has context-switched at least once — guaranteeing no reader still references the old copy.',
      ],
    },
  ],
};
