import { C, FILL } from '../../lectern/src/core/stage.js';

/** The two CPU boxes shared by the race and atomic beats (same place, so the beats feel continuous). */
function cpus(s, { visible = true } = {}) {
  return {
    cpu0: s.rect(80, 60, 220, 60, { fill: FILL.blue, radius: 8, visible }),
    cpu0L: s.text('CPU 0', { x: 190, y: 90, size: 26, color: C.blue, visible }),
    cpu1: s.rect(660, 60, 220, 60, { fill: FILL.red, radius: 8, visible }),
    cpu1L: s.text('CPU 1', { x: 770, y: 90, size: 26, color: C.red, visible }),
  };
}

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
        const c = cpus(s, { visible: false });
        const code = s.code('count++;', { lang: 'c', x: 480, y: 90, size: 24, anchor: [0.5, 0.5], visible: false });

        const shared = s.rect(360, 250, 240, 70, { fill: FILL.yellow, radius: 8, visible: false });
        const sharedL = s.text('count = 0', { x: 480, y: 285, size: 28, font: 'mono', color: C.yellow, visible: false });

        // per-CPU register, under each CPU box
        const t0 = s.text('reg = 0', { x: 190, y: 165, size: 24, font: 'mono', color: C.blue, visible: false });
        const t1 = s.text('reg = 0', { x: 770, y: 165, size: 24, font: 'mono', color: C.red, visible: false });

        // loads (memory → register), then stores (register → memory)
        const load0 = s.arrow(385, 248, 255, 190, { color: C.blue, visible: false });
        const load1 = s.arrow(575, 248, 705, 190, { color: C.red, visible: false });
        const store0 = s.arrow(255, 190, 385, 248, { color: C.blue, visible: false });
        const store1 = s.arrow(705, 190, 575, 248, { color: C.red, visible: false });

        const lost = s.text('Lost update: 1, not 2', { x: 480, y: 400, size: 30, color: C.red, visible: false });

        return { ...c, code, shared, sharedL, t0, t1, load0, load1, store0, store1, lost };
      },
      steps: [
        {
          say: 'Two CPUs both run `count++`{count plus plus} on a shared variable that starts at zero. That one line is really three steps: load, add, store.',
          do: (s, o) => s.all(o.cpu0.fadeIn(), o.cpu0L.fadeIn(), o.cpu1.fadeIn(), o.cpu1L.fadeIn(), o.code.fadeIn(), o.shared.fadeIn(), o.sharedL.fadeIn()),
        },
        {
          say: 'CPU 0 loads count into a register. It reads zero.',
          do: async (s, o) => {
            await o.load0.draw();
            await o.t0.fadeIn();
          },
        },
        {
          say: 'Before CPU 0 stores its result, CPU 1 loads count too. It also reads zero.',
          do: async (s, o) => {
            await o.load1.draw();
            await o.t1.fadeIn();
          },
        },
        {
          say: "Each adds one and stores it back. Both write one, so count ends at one instead of two: one CPU's update is lost.",
          do: async (s, o) => {
            await s.all(o.load0.fadeOut(), o.load1.fadeOut());
            o.t0.setText('reg = 1');
            o.t1.setText('reg = 1');
            await s.all(o.t0.indicate(), o.t1.indicate());
            await s.all(o.store0.draw(), o.store1.draw());
            o.sharedL.setText('count = 1');
            await s.all(o.sharedL.indicate({ color: C.red }), o.lost.fadeIn());
          },
        },
      ],
    },

    /* ── 2. atomic-ops ── */
    {
      id: 'atomic-ops',
      title: 'Atomic operations',
      scene(s) {
        const c = cpus(s);
        const code = s.code('atomic_inc(&count);', { lang: 'c', x: 480, y: 90, size: 24, anchor: [0.5, 0.5], visible: false });
        const asm = s.code('stadd w1, [x0]', { lang: 'asm', x: 480, y: 165, size: 24, anchor: [0.5, 0.5], visible: false });

        const shared = s.rect(360, 250, 240, 70, { fill: FILL.green, radius: 8 });
        const sharedL = s.text('count = 0', { x: 480, y: 285, size: 28, font: 'mono', color: C.green });

        const op0 = s.arrow(200, 122, 385, 248, { color: C.blue, visible: false });
        const op1 = s.arrow(760, 122, 575, 248, { color: C.red, visible: false });

        const excl = s.text('read-modify-write is indivisible', { x: 480, y: 370, size: 24, color: C.purple, visible: false });
        const result = s.text('count = 2 ✓', { x: 480, y: 445, size: 30, font: 'mono', color: C.green, visible: false });

        return { ...c, code, asm, shared, sharedL, op0, op1, excl, result };
      },
      steps: [
        {
          say: 'The fix for a simple counter: declare it `atomic_t`{atomic t} and increment it with `atomic_inc`{atomic inc}.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: "On the Pi 5's Cortex-A76 that call becomes one instruction, `stadd`{store add}: an atomic add straight to memory. The load, the add and the store can't be pulled apart.",
          do: (s, o) => o.asm.fadeIn(),
        },
        {
          say: "Say CPU 0's add lands first. The hardware does the whole read-modify-write as one indivisible step, so CPU 1 can't read the old value halfway through.",
          do: async (s, o) => {
            await o.op0.draw();
            o.sharedL.setText('count = 1');
            await s.all(o.sharedL.indicate(), o.excl.fadeIn());
          },
        },
        {
          say: "Then CPU 1's add runs on the new value. Count ends at two, as it should.",
          do: async (s, o) => {
            await o.op1.draw();
            o.sharedL.setText('count = 2');
            await s.all(o.sharedL.indicate(), o.result.fadeIn());
          },
        },
      ],
    },

    /* ── 3. spinlock ── */
    {
      id: 'spinlock',
      title: 'Spinlocks',
      scene(s) {
        const lock = s.rect(340, 40, 280, 56, { fill: FILL.purple, radius: 8, visible: false });
        const lockL = s.text('spinlock_t lock', { x: 480, y: 68, size: 24, font: 'mono', color: C.purple, visible: false });

        const cpu0 = s.rect(60, 170, 260, 60, { fill: FILL.blue, radius: 8, visible: false });
        const cpu0L = s.text('CPU 0: holds lock', { x: 190, y: 200, size: 24, color: C.blue, visible: false });
        const cpu1 = s.rect(640, 170, 260, 60, { fill: FILL.red, radius: 8, visible: false });
        const cpu1L = s.text('CPU 1: spinning', { x: 770, y: 200, size: 24, color: C.red, visible: false });

        const arrow0 = s.arrow(230, 166, 360, 100, { color: C.blue, visible: false });
        const arrow1 = s.arrow(730, 166, 600, 100, { color: C.red, visible: false });

        const cs = s.rect(60, 290, 260, 110, { fill: FILL.blue, radius: 8, visible: false });
        const csL = s.text('critical section (short work)', { x: 190, y: 345, size: 24, color: C.blue, width: 220, visible: false });
        const spin = s.code('while (locked)\n  cpu_relax();', { lang: 'c', x: 770, y: 345, size: 24, anchor: [0.5, 0.5], visible: false });
        const cs1 = s.rect(640, 290, 260, 110, { fill: FILL.red, radius: 8, visible: false });
        const cs1L = s.text('critical section (short work)', { x: 770, y: 345, size: 24, color: C.red, width: 220, visible: false });

        const done = s.text('Fast hand-off, but CPU 1 did no useful work while it spun', { x: 480, y: 470, size: 24, color: C.muted, visible: false });

        return { lock, lockL, cpu0, cpu0L, cpu1, cpu1L, arrow0, arrow1, cs, csL, spin, cs1, cs1L, done };
      },
      steps: [
        {
          say: 'A spinlock lets only one CPU at a time into a critical section.',
          do: (s, o) => s.all(o.lock.fadeIn(), o.lockL.fadeIn()),
        },
        {
          say: 'CPU 0 calls `spin_lock`{spin lock}, gets the lock, and enters the critical section. Preemption stays off on CPU 0 until it unlocks.',
          do: async (s, o) => {
            await s.all(o.cpu0.fadeIn(), o.cpu0L.fadeIn());
            await o.arrow0.draw();
            await s.all(o.cs.fadeIn(), o.csL.fadeIn());
          },
        },
        {
          say: "CPU 1 wants the same lock, but it's taken. So CPU 1 spins: it checks the lock again and again, burning cycles.",
          do: async (s, o) => {
            await s.all(o.cpu1.fadeIn(), o.cpu1L.fadeIn());
            await o.arrow1.draw();
            await o.spin.fadeIn();
          },
        },
        {
          say: "When CPU 0 calls `spin_unlock`{spin unlock}, CPU 1's next check succeeds and it enters. The hand-off is fast, but every cycle CPU 1 spent waiting was wasted, so keep spinlock sections short.",
          do: async (s, o) => {
            await s.all(o.spin.fadeOut(), o.arrow0.fadeOut(), o.cs.fadeOut(), o.csL.fadeOut());
            o.cpu0L.setText('CPU 0: released');
            o.cpu1L.setText('CPU 1: holds lock');
            await s.all(o.cpu0L.recolor(C.muted), o.cs1.fadeIn(), o.cs1L.fadeIn());
            await o.done.fadeIn();
          },
        },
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
        { id: 'sleep', label: 'Calling code that may sleep, like `kmalloc(size, GFP_KERNEL)`', why: "Right. A spinlock holder must never sleep: preemption is off, so sleeping there is a kernel bug, and while the holder sleeps every CPU that wants the lock spins uselessly. If a spinner occupies the CPU the holder needs, the holder never runs again: deadlock." },
        { id: 'short', label: 'A three-line critical section', why: 'Short sections that never sleep are exactly what spinlocks are for: a brief spin costs less than putting a task to sleep and waking it.' },
        { id: 'multi', label: 'A system with many CPUs', why: "Spinlocks are built for SMP: they're how CPUs keep each other out of a critical section. More CPUs means more contention, not danger." },
      ],
      hint: 'What happens to a spinning CPU if the lock holder is asleep and cannot run to release the lock?',
      solution: [
        'A task that sleeps while holding a spinlock is **descheduled with the lock still held**. Preemption was disabled by `spin_lock`, so the kernel reports this as a bug ("scheduling while atomic").',
        'Meanwhile every CPU that tries to take the lock spins with preemption off. If a spinner sits on the CPU the sleeping holder needs, the holder never runs to call `spin_unlock`: a **deadlock**. Use `GFP_ATOMIC` allocations under a spinlock, or a mutex if the section must sleep.',
      ],
    },

    /* ── 5. mutex ── */
    {
      id: 'mutex',
      title: 'Mutexes: sleep instead of spin',
      scene(s) {
        const lock = s.rect(350, 40, 260, 56, { fill: FILL.purple, radius: 8, visible: false });
        const lockL = s.text('struct mutex', { x: 480, y: 68, size: 24, font: 'mono', color: C.purple, visible: false });

        const p0 = s.rect(60, 170, 300, 60, { fill: FILL.blue, radius: 8, visible: false });
        const p0L = s.text('Process A: holds', { x: 210, y: 200, size: 24, color: C.blue, visible: false });
        const p1 = s.rect(600, 170, 300, 60, { fill: FILL.red, radius: 8, visible: false });
        const p1L = s.text('Process B: asleep', { x: 750, y: 200, size: 24, color: C.red, visible: false });

        const arrow0 = s.arrow(250, 166, 370, 100, { color: C.blue, visible: false });
        const wait1 = s.arrow(710, 166, 590, 100, { color: C.red, dash: true, visible: false });
        const hold1 = s.arrow(710, 166, 590, 100, { color: C.red, visible: false });

        const queue = s.text('💤 on the wait queue', { x: 750, y: 270, size: 24, color: C.red, visible: false });

        const wake = s.text('`mutex_unlock` wakes B', { x: 480, y: 370, size: 26, color: C.green, visible: false });
        const note = s.text('Almost no cycles burned: the CPU ran other tasks meanwhile', { x: 480, y: 440, size: 24, color: C.muted, visible: false });

        return { lock, lockL, p0, p0L, p1, p1L, arrow0, wait1, hold1, queue, wake, note };
      },
      steps: [
        {
          say: "A mutex is a sleeping lock: when it's taken, the waiter blocks and the scheduler runs something else instead.",
          do: (s, o) => s.all(o.lock.fadeIn(), o.lockL.fadeIn()),
        },
        {
          say: 'Process A holds the mutex. Process B calls `mutex_lock`{mutex lock}, finds it taken, and, after at most a short spin while A is running, goes to sleep on the wait queue.',
          do: async (s, o) => {
            await s.all(o.p0.fadeIn(), o.p0L.fadeIn(), o.arrow0.draw());
            await s.all(o.p1.fadeIn(), o.p1L.fadeIn(), o.wait1.draw());
            await o.queue.fadeIn();
          },
        },
        {
          say: "When A calls `mutex_unlock`{mutex unlock}, the kernel wakes B, which takes the mutex. While B slept, its CPU ran other work. The price: sleeping and waking cost far more than a short spin, and only process context may sleep.",
          do: async (s, o) => {
            await s.all(o.arrow0.fadeOut(), o.wait1.fadeOut(), o.queue.fadeOut());
            o.p0L.setText('Process A: done');
            o.p1L.setText('Process B: holds');
            await s.all(o.p0L.recolor(C.muted), o.hold1.draw(), o.wake.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    /* ── 6. semaphore ── */
    {
      id: 'semaphore',
      title: 'Semaphores: counting access',
      scene(s) {
        const sem = s.rect(310, 40, 340, 56, { fill: FILL.purple, radius: 8, visible: false });
        const semL = s.text('semaphore count = 3', { x: 480, y: 68, size: 24, font: 'mono', color: C.purple, visible: false });

        const names = ['P1', 'P2', 'P3'];
        const colors = [C.blue, C.teal, C.orange];
        const fills = [FILL.blue, FILL.teal, FILL.orange];
        const slots = names.map((_, i) => s.rect(60 + i * 300, 170, 240, 60, { fill: fills[i], radius: 8, visible: false }));
        const slotLabels = names.map((n, i) => s.text(`${n}: inside`, { x: 180 + i * 300, y: 200, size: 24, color: colors[i], visible: false }));

        const p4 = s.rect(310, 300, 340, 60, { fill: FILL.red, radius: 8, visible: false });
        const p4L = s.text('P4: count is 0, sleeps', { x: 480, y: 330, size: 24, color: C.red, visible: false });

        const note = s.text('Count 1 acts like a mutex,', { x: 480, y: 440, size: 26, color: C.ink, visible: false });
        const note2 = s.text('but only a real mutex has an owner who must unlock it', { x: 480, y: 490, size: 24, color: C.muted, visible: false });

        return { sem, semL, slots, slotLabels, p4, p4L, note, note2 };
      },
      steps: [
        {
          say: 'A semaphore is a sleeping lock with a count. This one lets up to three tasks in at once.',
          do: (s, o) => s.all(o.sem.fadeIn(), o.semL.fadeIn()),
        },
        {
          say: 'P1, P2 and P3 each call `down`{down}, which takes one from the count. After three entries the count is zero.',
          do: async (s, o) => {
            await s.stagger(o.slots.map((sl, i) => () => s.all(sl.fadeIn(), o.slotLabels[i].fadeIn())), 300);
            o.semL.setText('semaphore count = 0');
            await o.semL.indicate();
          },
        },
        {
          say: 'P4 calls `down`{down} and finds the count at zero, so it sleeps until one of the three calls `up`{up}.',
          do: (s, o) => s.all(o.p4.fadeIn(), o.p4L.fadeIn()),
        },
        {
          say: 'With a count of one, a semaphore behaves like a mutex. The kernel still prefers `struct mutex`{struct mutex}: it records an owner, and only that owner may unlock it.',
          do: async (s, o) => {
            await o.note.fadeIn();
            await o.note2.fadeIn();
          },
        },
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
        ['\\text{Use a }', { id: 'b1', answer: { type: 'text', accept: ['spinlock', 'spin lock', 'spinlock_t'] }, width: 5, hint: 'It busy-waits and never sleeps, so even an interrupt handler may take it.' }, '\\text{ for short critical sections, even in interrupt context.}'],
        ['\\text{Use a }', { id: 'b2', answer: { type: 'text', accept: ['mutex', 'struct mutex'] }, width: 5, hint: 'The waiter sleeps instead of spinning; one owner at a time.' }, '\\text{ for longer critical sections that might sleep.}'],
        ['\\text{A }', { id: 'b3', answer: { type: 'text', accept: ['semaphore', 'counting semaphore', 'struct semaphore'] }, width: 6, hint: 'It keeps a count of how many tasks may still enter.' }, '\\text{ lets up to N tasks in at once.}'],
      ],
      solution: [
        '**spinlock**: busy-waits with preemption off; the holder must not sleep, so the section must be short. Interrupt handlers can use it because it never sleeps.',
        '**mutex**: the waiter sleeps, so the holder may sleep too; process context only.',
        '**semaphore**: a sleeping lock with a counter; `down` takes one, `up` gives one back, so up to N holders at once.',
      ],
    },

    /* ── 8. rcu-idea ── */
    {
      id: 'rcu-idea',
      title: 'RCU: read-copy-update idea',
      scene(s) {
        const rBox = s.rect(60, 80, 300, 60, { fill: FILL.blue, radius: 8, visible: false });
        const rL = s.text('Readers: lock-free', { x: 210, y: 110, size: 24, color: C.blue, visible: false });
        const rArrow = s.arrow(260, 144, 412, 226, { color: C.blue, visible: false });

        const wBox = s.rect(580, 80, 320, 60, { fill: FILL.red, radius: 8, visible: false });
        const wL = s.text('Writer: copy, then swap', { x: 740, y: 110, size: 24, color: C.red, visible: false });
        const wArrow = s.arrow(700, 144, 548, 226, { color: C.red, visible: false });

        const ptr = s.rect(420, 210, 120, 56, { fill: FILL.purple, radius: 8, visible: false });
        const ptrL = s.text('gp', { x: 480, y: 238, size: 26, font: 'mono', color: C.purple, visible: false });

        const oldData = s.rect(100, 380, 260, 70, { fill: FILL.yellow, radius: 8, visible: false });
        const oldL = s.text('current version', { x: 230, y: 415, size: 24, color: C.yellow, visible: false });
        const newData = s.rect(600, 380, 260, 70, { fill: FILL.green, radius: 8, visible: false });
        const newL = s.text('new copy', { x: 730, y: 415, size: 24, color: C.green, visible: false });

        const arrowOld = s.arrow(455, 270, 275, 376, { color: C.yellow, visible: false });
        const arrowNew = s.arrow(505, 270, 685, 376, { color: C.green, visible: false });
        const copy = s.arrow(366, 435, 594, 435, { color: C.muted, dash: true, visible: false });
        const copyL = s.text('copy + edit', { x: 480, y: 470, size: 24, color: C.muted, visible: false });

        const free = s.text('old version freed after a grace period', { x: 480, y: 530, size: 24, color: C.muted, visible: false });

        return { rBox, rL, rArrow, wBox, wL, wArrow, ptr, ptrL, oldData, oldL, newData, newL, arrowOld, arrowNew, copy, copyL, free };
      },
      steps: [
        {
          say: 'RCU, read-copy-update, protects data that is reached through a pointer. Here a shared pointer, `gp`{G P}, points at the current version.',
          do: async (s, o) => {
            await s.all(o.ptr.fadeIn(), o.ptrL.fadeIn(), o.oldData.fadeIn(), o.oldL.fadeIn());
            await o.arrowOld.draw();
          },
        },
        {
          say: 'Readers just follow the pointer. `rcu_read_lock`{R C U read lock} takes no lock and writes no shared memory, so readers on different CPUs never slow each other down.',
          do: async (s, o) => {
            await s.all(o.rBox.fadeIn(), o.rL.fadeIn());
            await o.rArrow.draw();
          },
        },
        {
          say: 'A writer copies the data, edits the copy, then publishes it with `rcu_assign_pointer`{R C U assign pointer}: a single pointer store. New readers now find the new copy.',
          do: async (s, o) => {
            await s.all(o.wBox.fadeIn(), o.wL.fadeIn());
            await s.all(o.copy.draw(), o.copyL.fadeIn(), o.newData.fadeIn(), o.newL.fadeIn());
            await o.wArrow.draw();
            o.oldL.setText('old version');
            await s.all(o.arrowOld.fadeOut(), o.arrowNew.draw());
          },
        },
        {
          say: "Readers that started before the swap may still be using the old version, so the writer can't free it yet. It waits for a grace period, then frees it.",
          do: async (s, o) => {
            await o.oldData.flash();
            await o.free.fadeIn();
          },
        },
      ],
    },

    /* ── 9. rcu-timeline ── */
    {
      id: 'rcu-timeline',
      title: 'RCU grace period',
      scene(s) {
        const timeY = 450;
        const timeline = s.arrow(60, timeY, 900, timeY, { color: C.muted, visible: false });
        const timeL = s.text('time', { x: 900, y: timeY - 12, size: 24, color: C.muted, anchor: [1, 1], visible: false });

        // The writer publishes the new pointer at swapX.
        const swapX = 480;
        const swapLine = s.line(swapX, 92, swapX, timeY, { color: C.red, dash: true, visible: false });
        const swapL = s.text('pointer swap', { x: swapX, y: 70, size: 24, color: C.red, visible: false });

        // Read-side sections: A and B straddle the swap, C starts after it.
        const bar = (x, y, w, fill, color, label) => [
          s.rect(x, y, w, 44, { fill, radius: 6, visible: false }),
          s.text(label, { x: x + 14, y: y + 22, size: 24, color, anchor: [0, 0.5], visible: false }),
        ];
        const [r1, r1L] = bar(90, 110, 510, FILL.blue, C.blue, 'Reader A');
        const [r2, r2L] = bar(240, 175, 520, FILL.teal, C.teal, 'Reader B');
        const [r3, r3L] = bar(560, 240, 320, FILL.orange, C.orange, 'Reader C: new data');

        // Grace period: from the swap until after B, the last pre-existing reader, ends (x = 760).
        const gpEnd = 780;
        const gp = s.rect(swapX, 330, gpEnd - swapX, 44, { fill: FILL.yellow, radius: 6, visible: false });
        const gpL = s.text('grace period', { x: (swapX + gpEnd) / 2, y: 352, size: 24, color: C.yellow, visible: false });

        const freeLine = s.line(gpEnd, 378, gpEnd, timeY, { color: C.green, dash: true, visible: false });
        const freeL = s.text('free old data', { x: gpEnd, y: timeY + 16, size: 24, color: C.green, anchor: [0.5, 0], visible: false });

        return { timeline, timeL, swapLine, swapL, r1, r1L, r2, r2L, r3, r3L, gp, gpL, freeLine, freeL };
      },
      steps: [
        {
          say: 'Time runs left to right. The dashed red line marks the moment the writer publishes the new pointer.',
          do: async (s, o) => {
            await s.all(o.timeline.draw(), o.timeL.fadeIn());
            await s.all(o.swapLine.draw(), o.swapL.fadeIn());
          },
        },
        {
          say: 'Readers A and B entered their read-side sections before the swap. They may still hold the old pointer.',
          do: (s, o) => s.stagger([() => s.all(o.r1.fadeIn(), o.r1L.fadeIn()), () => s.all(o.r2.fadeIn(), o.r2L.fadeIn())], 400),
        },
        {
          say: 'So the grace period starts at the swap and lasts until every reader that was already running has finished.',
          do: (s, o) => s.all(o.gp.fadeIn(), o.gpL.fadeIn()),
        },
        {
          say: "Reader C starts after the swap. It can only see the new data, so the grace period doesn't wait for it.",
          do: (s, o) => s.all(o.r3.fadeIn(), o.r3L.fadeIn()),
        },
        {
          say: 'Once Reader B, the last of the earlier readers, finishes, the grace period can end, and only then is the old data freed.',
          do: async (s, o) => {
            await o.r2.flash();
            await s.all(o.freeLine.draw(), o.freeL.fadeIn());
          },
        },
      ],
    },

    /* ── 10. deadlock ── */
    {
      id: 'deadlock',
      title: 'Deadlock: lock ordering',
      scene(s) {
        const lockA = s.rect(140, 60, 180, 60, { fill: FILL.purple, radius: 8, visible: false });
        const lockAL = s.text('lock A', { x: 230, y: 90, size: 26, font: 'mono', color: C.purple, visible: false });
        const lockB = s.rect(640, 60, 180, 60, { fill: FILL.purple, radius: 8, visible: false });
        const lockBL = s.text('lock B', { x: 730, y: 90, size: 26, font: 'mono', color: C.purple, visible: false });

        const cpu0 = s.rect(140, 270, 180, 60, { fill: FILL.blue, radius: 8, visible: false });
        const cpu0L = s.text('CPU 0', { x: 230, y: 300, size: 26, color: C.blue, visible: false });
        const cpu1 = s.rect(640, 270, 180, 60, { fill: FILL.red, radius: 8, visible: false });
        const cpu1L = s.text('CPU 1', { x: 730, y: 300, size: 26, color: C.red, visible: false });

        // "holds": solid line lock → CPU; "wants": dashed arrow CPU → the other lock (they cross on purpose)
        const hold0 = s.line(230, 124, 230, 266, { color: C.blue, visible: false });
        const hold0L = s.text('holds', { x: 244, y: 195, size: 24, color: C.blue, anchor: [0, 0.5], visible: false });
        const want0 = s.arrow(325, 285, 632, 126, { color: C.blue, dash: true, visible: false });
        const want0L = s.text('wants B', { x: 400, y: 312, size: 24, color: C.blue, visible: false });

        const hold1 = s.line(730, 124, 730, 266, { color: C.red, visible: false });
        const hold1L = s.text('holds', { x: 716, y: 195, size: 24, color: C.red, anchor: [1, 0.5], visible: false });
        const want1 = s.arrow(635, 285, 328, 126, { color: C.red, dash: true, visible: false });
        const want1L = s.text('wants A', { x: 560, y: 312, size: 24, color: C.red, visible: false });

        const dead = s.text('DEADLOCK: each waits for the other', { x: 480, y: 400, size: 28, color: C.red, visible: false });
        const fix = s.text('Fix: every path takes A before B', { x: 480, y: 470, size: 26, color: C.green, visible: false });

        return { lockA, lockAL, lockB, lockBL, cpu0, cpu0L, cpu1, cpu1L, hold0, hold0L, want0, want0L, hold1, hold1L, want1, want1L, dead, fix };
      },
      steps: [
        {
          say: 'Here are two spinlocks, A and B. Trouble starts when two code paths take them in opposite orders.',
          do: (s, o) => s.all(o.lockA.fadeIn(), o.lockAL.fadeIn(), o.lockB.fadeIn(), o.lockBL.fadeIn()),
        },
        {
          say: 'CPU 0 has taken lock A, and now spins waiting for lock B.',
          do: async (s, o) => {
            await s.all(o.cpu0.fadeIn(), o.cpu0L.fadeIn());
            await s.all(o.hold0.draw(), o.hold0L.fadeIn());
            await s.all(o.want0.draw(), o.want0L.fadeIn());
          },
        },
        {
          say: 'At the same moment CPU 1 holds lock B and spins waiting for lock A. Each waits for the other forever: a deadlock.',
          do: async (s, o) => {
            await s.all(o.cpu1.fadeIn(), o.cpu1L.fadeIn());
            await s.all(o.hold1.draw(), o.hold1L.fadeIn());
            await s.all(o.want1.draw(), o.want1L.fadeIn());
            await o.dead.fadeIn();
          },
        },
        {
          say: 'The fix: pick one global order, say A before B, and make every path follow it. Kernels built with lockdep, a debugging option, warn the first time two paths take locks in conflicting orders, even before a deadlock happens.',
          do: (s, o) => o.fix.fadeIn(),
        },
      ],
    },

    /* ── 11. try-deadlock ── */
    {
      id: 'try-deadlock',
      kind: 'try',
      title: 'Spot the deadlock',
      say: 'Your turn.',
      prompt: 'Two kernel functions run at the same time on different CPUs:\n\n**Path 1:** `spin_lock(&A); spin_lock(&B);`\n\n**Path 2:** `spin_lock(&B); spin_lock(&A);`\n\nWhich fix prevents the deadlock?',
      answer: { type: 'choice', value: 'order' },
      choices: [
        { id: 'order', label: 'Both paths acquire A before B', why: 'Right. With one global order, no CPU can hold B while waiting for A, so the cycle cannot form.' },
        { id: 'trylock', label: 'Replace every `spin_lock` with `spin_trylock`', why: "`spin_trylock` never waits, so this can't deadlock, but every path then needs back-off-and-retry code and can livelock. A fixed lock order is simpler and is the kernel's standard rule." },
        { id: 'disable', label: 'Disable interrupts on both CPUs', why: 'Disabling interrupts only affects the local CPU. The two paths still run on two CPUs and still take the locks in opposite orders.' },
      ],
      hint: 'If both paths lock A first, can the cycle form?',
      solution: ['Enforce a **global lock ordering**: always A before B. Then whoever gets A first also gets B, and the other path waits on A while holding nothing, so the circular wait is impossible.'],
    },

    /* ── 12. workout-sync ── */
    {
      id: 'workout-sync',
      kind: 'workout',
      title: 'Choosing the right lock',
      say: 'Work it out.',
      prompt: 'A device driver keeps a shared list of pending requests. Its **interrupt handler** adds to the list, and a **syscall path** (process context) removes from it. Which locking primitive should protect the list, and how should each side take it? What would go wrong with a `mutex`, or with plain `spin_lock` everywhere?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Interrupt handlers cannot sleep.',
        'Imagine the interrupt arriving on the CPU whose syscall path already holds the lock. What does `spin_lock_irqsave` add beyond `spin_lock`?',
      ],
      solution: [
        'Use a **spinlock**. The syscall path takes it with **`spin_lock_irqsave`** (or `spin_lock_irq`); the interrupt handler can use plain `spin_lock`, because Linux runs interrupt handlers with local interrupts already disabled.',
        'A **mutex** is impossible: when it is taken, the waiter must sleep, and an interrupt handler cannot sleep. The kernel flags it as a bug ("sleeping function called from invalid context").',
        'Plain **`spin_lock`** in the syscall path is wrong too: if the interrupt arrives on the same CPU while the syscall path holds the lock, the handler spins on a lock whose holder cannot run until the handler returns: a **deadlock on one CPU**.',
        '`spin_lock_irqsave` disables interrupts on the local CPU (saving their previous state) while the lock is held, so the handler cannot interrupt the holder there. On another CPU the handler just spins briefly until the lock is released.',
      ],
      rubric: [
        'Names a spinlock, taken with interrupts disabled (`spin_lock_irqsave` or `spin_lock_irq`) in process context.',
        'Explains why a mutex cannot work: an interrupt handler cannot sleep.',
        'Explains the same-CPU deadlock that plain `spin_lock` allows.',
      ],
    },

    /* ── 13. explain-rcu ── */
    {
      id: 'explain-rcu',
      kind: 'explain',
      title: 'How does RCU achieve lock-free reads?',
      say: 'Explain it back.',
      prompt: 'Explain the three key ideas that let RCU readers run without locks or atomic instructions, yet never touch freed memory.',
      points: [
        '`rcu_read_lock` writes no shared memory: on a non-preemptible kernel it only disables preemption, on a preemptible one it bumps a counter in the current task. No lock, no atomic instruction, no cache line bouncing between cores.',
        'Writers never change the data in place. They copy it, edit the copy, and publish it with `rcu_assign_pointer`, a single ordered pointer store; readers load it with `rcu_dereference`, so each sees either the whole old version or the whole new one.',
        'The old version is freed only after a grace period (`synchronize_rcu` waits for it; `call_rcu` frees later from a callback): every CPU has passed a quiescent state such as a context switch, idle or user mode, so no reader that could hold the old pointer is still running.',
      ],
    },
  ],
};
