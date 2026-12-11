/**
 * Lecture · Classic synchronization problems (supplementary).
 * Producer-consumer, readers-writers, dining philosophers, monitors.
 * References: OSTEP 31; Silberschatz ch. 7.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5] };
const TL = { anchor: [0, 0] };

/** A semaphore as a labelled box: name on top, value (mono) below. 160 × 92. */
const semBox = (s, label, val, x, y, color) => {
  const r = s.rect(x, y, 160, 92, { color, radius: 8, fill: `color-mix(in srgb, ${color} 14%, transparent)`, visible: false });
  const lbl = s.text(label, { x: x + 80, y: y + 27, size: 24, color, visible: false });
  const v = s.text(String(val), { x: x + 80, y: y + 64, size: 30, color, font: 'mono', visible: false });
  return { r, lbl, v };
};
const showSem = (s, b) => s.all(b.r.draw(), b.lbl.fadeIn(), b.v.fadeIn());

// ---------------------------------------------------------------- lecture

export default {
  id: 'classic-sync',
  title: 'Classic synchronization problems',
  goals: [
    'Implement producer-consumer with counting semaphores and a mutex',
    'Describe the readers-writers problem and a semaphore-based solution',
    'Explain the dining philosophers problem and three deadlock-prevention strategies',
    'Distinguish monitors with Mesa vs. Hoare semantics',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'sem-recap',
      title: 'Semaphore recap',
      scene(s) {
        const sem = semBox(s, 'value', 1, 230, 50, C.purple);
        const q = s.rect(430, 50, 300, 92, { color: C.muted, radius: 8, dash: true, visible: false });
        const qLbl = s.text('wait queue', { x: 580, y: 77, size: 24, color: C.muted, visible: false });
        const qVal = s.text('(no sleepers)', { x: 580, y: 114, size: 24, color: C.muted, visible: false });

        const waitCode = s.code(
          'sem_wait(sem_t *s) {\n  s->value--;\n  if (s->value < 0)\n    sleep_on(s->queue);\n}',
          { lang: 'c', x: 100, y: 185, size: 22, ...TL, visible: false },
        );
        const postCode = s.code(
          'sem_post(sem_t *s) {\n  s->value++;\n  if (s->value <= 0)\n    wake_one(s->queue);\n}',
          { lang: 'c', x: 556, y: 185, size: 22, ...TL, visible: false },
        );

        const binaryLbl = s.text('Binary semaphore (init 1) = a mutex', { x: 480, y: 420, size: 26, color: C.blue, visible: false });
        const countLbl = s.text('Counting semaphore (init N) = a pool of N resources', { x: 480, y: 470, size: 26, color: C.green, visible: false });

        return { sem, q, qLbl, qVal, waitCode, postCode, binaryLbl, countLbl };
      },
      steps: [
        {
          say: 'This supplementary lecture covers the classic synchronization problems: background for anyone writing concurrent code, though not part of CSE 4202. First, a recap. A semaphore is two things: an integer value and a queue of sleeping threads.',
          do: async (s, o) => {
            await showSem(s, o.sem);
            await s.all(o.q.draw(), o.qLbl.fadeIn(), o.qVal.fadeIn());
          },
        },
        {
          say: '`sem_wait`{sem wait} decrements the value; if it goes negative, the caller sleeps on the queue. `sem_post`{sem post} increments the value and wakes one sleeper if any are waiting. Both run atomically, and in this textbook version a negative value counts the sleepers.',
          do: (s, o) => s.all(o.waitCode.fadeIn(), o.postCode.fadeIn()),
        },
        {
          say: 'A binary semaphore, initialised to 1, acts like a mutex: only one thread gets past `sem_wait`{sem wait} at a time. A counting semaphore, initialised to N, lets up to N threads through, one per resource in a pool of N.',
          do: async (s, o) => {
            await o.binaryLbl.fadeIn();
            await o.countLbl.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'prodcons-sem',
      title: 'Producer-consumer with semaphores',
      scene(s) {
        const empty = semBox(s, 'empty', 'N', 160, 40, C.green);
        const full  = semBox(s, 'full',  '0', 400, 40, C.orange);
        const mutex = semBox(s, 'mutex', '1', 640, 40, C.blue);

        const prodCode = s.code(
          'void producer() {\n' +
          '  while (1) {\n' +
          '    item = produce();\n' +
          '    sem_wait(&empty);\n' +
          '    sem_wait(&mutex);\n' +
          '    buffer_add(item);\n' +
          '    sem_post(&mutex);\n' +
          '    sem_post(&full);\n' +
          '  }\n' +
          '}',
          { lang: 'c', x: 110, y: 170, size: 22, ...TL, visible: false },
        );

        const consCode = s.code(
          'void consumer() {\n' +
          '  while (1) {\n' +
          '    sem_wait(&full);\n' +
          '    sem_wait(&mutex);\n' +
          '    item = buffer_take();\n' +
          '    sem_post(&mutex);\n' +
          '    sem_post(&empty);\n' +
          '    consume(item);\n' +
          '  }\n' +
          '}',
          { lang: 'c', x: 530, y: 170, size: 22, ...TL, visible: false },
        );

        return { prodCode, consCode, empty, full, mutex };
      },
      steps: [
        {
          say: 'The producer-consumer problem: a producer puts items into a bounded buffer of N slots, and a consumer takes them out. Three semaphores do the job: `empty`{empty} starts at N free slots, `full`{full} at zero ready items, and `mutex`{mutex} at one.',
          do: async (s, o) => {
            await showSem(s, o.empty);
            await showSem(s, o.full);
            await showSem(s, o.mutex);
          },
        },
        {
          say: 'The producer waits on `empty`{empty}, which blocks while the buffer is full. Then it locks `mutex`{mutex}, adds the item, unlocks, and posts `full`{full} to announce the item. Notice the order: the counting semaphore first, then the mutex.',
          do: async (s, o) => {
            await o.prodCode.fadeIn();
            o.prodCode.highlightLines([4, 5, 7, 8]);
          },
        },
        {
          say: 'The consumer mirrors it: wait on `full`{full}, lock, take an item, unlock, post `empty`{empty}. Whenever no item is mid-transfer, `empty`{empty} plus `full`{full} equals N.',
          do: async (s, o) => {
            o.prodCode.clearHighlights();
            await o.consCode.fadeIn();
            o.consCode.highlightLines([3, 4, 6, 7]);
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'prodcons-anim',
      title: 'Buffer animation',
      scene(s) {
        const slotW = 120; const slotH = 80; const baseX = 240; const baseY = 130;
        const slotCx = (i) => baseX + i * (slotW + 30) + slotW / 2;
        const slots = [0, 1, 2].map(i => {
          const x = baseX + i * (slotW + 30);
          const free = s.rect(x, baseY, slotW, slotH, { color: C.muted, radius: 8, fill: FILL.muted, visible: false });
          const used = s.rect(x, baseY, slotW, slotH, { color: C.green, radius: 8, fill: FILL.green, visible: false });
          const lbl = s.text('', { x: x + slotW / 2, y: baseY + slotH / 2, size: 30, color: C.ink, font: 'mono', visible: false });
          return { free, used, lbl };
        });

        // Where each side works next: the producer's slot (above), the consumer's slot (below).
        // Anchored so the ▼/▲ glyph (not the whole label) sits over the slot centre: ±12 px from the glyph's middle.
        const prodPtr = s.text('producer ▼', { x: slotCx(0) + 12, y: baseY - 26, size: 24, color: C.green, anchor: [1, 0.5], visible: false });
        const consPtr = s.text('▲ consumer', { x: slotCx(0) - 12, y: baseY + slotH + 26, size: 24, color: C.orange, anchor: [0, 0.5], visible: false });

        const emptySem = semBox(s, 'empty', '3', 290, 290, C.green);
        const fullSem  = semBox(s, 'full',  '0', 510, 290, C.orange);

        const blocked = s.text('Producer asleep on empty’s queue', { x: 480, y: 450, size: 28, color: C.red, visible: false });

        return { slots, slotCx, prodPtr, consPtr, emptySem, fullSem, blocked };
      },
      steps: [
        {
          say: 'Here is a three-slot buffer. The producer fills slots in order, and the consumer empties them in the same order. Watch the two counts: `empty`{empty} starts at 3, `full`{full} at zero.',
          do: async (s, o) => {
            await s.all(o.slots.map((sl) => sl.free.draw()));
            await s.all(o.prodPtr.fadeIn(), o.consPtr.fadeIn());
            await showSem(s, o.emptySem);
            await showSem(s, o.fullSem);
          },
        },
        {
          say: 'The producer adds item A: empty drops to 2, full rises to 1. Item B: empty 1, full 2. Item C: empty 0, full 3. The buffer is full, and the producer’s next slot wraps around to the first.',
          do: async (s, o) => {
            const items = ['A', 'B', 'C'];
            for (let i = 0; i < 3; i++) {
              o.slots[i].lbl.setText(items[i]);
              await s.all(o.slots[i].used.fadeIn(), o.slots[i].lbl.fadeIn());
              o.emptySem.v.setText(String(2 - i));
              o.fullSem.v.setText(String(i + 1));
              await o.prodPtr.moveTo(o.slotCx((i + 1) % 3) + 12, o.prodPtr.y, { duration: 500 });
            }
          },
        },
        {
          say: 'The producer tries a fourth item. `sem_wait`{sem wait} takes `empty`{empty} to minus one, which is negative, so the producer sleeps on the queue. Minus one means one thread waiting for a slot.',
          do: async (s, o) => {
            o.emptySem.v.setText('-1');
            await s.all(o.emptySem.v.indicate({ color: C.red }), o.blocked.fadeIn());
          },
        },
        {
          say: 'Now the consumer takes item A: its wait takes `full`{full} from 3 to 2. Then its `sem_post`{sem post} raises `empty`{empty} from minus one to zero, and that post is what wakes the sleeping producer.',
          do: async (s, o) => {
            await s.all(o.slots[0].used.fadeOut(), o.slots[0].lbl.fadeOut());
            o.fullSem.v.setText('2');
            await o.consPtr.moveTo(o.slotCx(1) - 12, o.consPtr.y, { duration: 500 });
            o.emptySem.v.setText('0');
            await s.all(o.emptySem.v.indicate({ color: C.green }), o.blocked.fadeOut());
          },
        },
        {
          say: 'The producer already did its decrement, so it goes straight on and puts item D in the freed slot; the buffer is a ring. The mirror case: a consumer that takes `full`{full} below zero sleeps until the producer posts it.',
          do: async (s, o) => {
            o.slots[0].lbl.setText('D');
            await s.all(o.slots[0].used.fadeIn(), o.slots[0].lbl.fadeIn());
            o.fullSem.v.setText('3');
            await s.all(o.fullSem.v.indicate({ color: C.green }), o.prodPtr.moveTo(o.slotCx(1) + 12, o.prodPtr.y, { duration: 500 }));
          },
        },
      ],
    },

    // ------------------------------------------------------------ 4 — interlude
    {
      id: 'try-order',
      kind: 'try',
      title: 'Semaphore ordering',
      say: 'Your turn.',
      prompt: 'What happens if the producer calls `sem_wait(&mutex)` before `sem_wait(&empty)`?',
      answer: { type: 'choice', value: 'D' },
      choices: [
        { id: 'D', label: 'Deadlock is possible', why: 'Correct. The producer holds mutex and blocks on empty. The consumer needs mutex to post empty — neither can proceed.' },
        { id: 'S', label: 'It still works, just slower', why: 'No. If the buffer is full, the producer blocks holding mutex, so the consumer can never acquire mutex to remove an item.' },
        { id: 'R', label: 'A race condition on the buffer', why: 'The mutex still protects the buffer, but the producer can block while holding it, causing deadlock.' },
        { id: 'N', label: 'No difference', why: 'Order matters. Swapping these calls introduces a deadlock scenario when the buffer is full.' },
      ],
      hint: 'Think about what happens when the buffer is full and the producer holds the mutex.',
      solution: [
        'If the producer does `wait(mutex)` then `wait(empty)` and the buffer is full, `empty` is 0.',
        'The producer blocks on `wait(empty)` while **holding** `mutex`.',
        'The consumer calls `wait(full)` (succeeds) then `wait(mutex)` — but mutex is held by the blocked producer.',
        'Both threads are waiting on each other: **deadlock**. Always acquire the resource semaphore before the mutex.',
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'readers-writers',
      title: 'The readers-writers problem',
      scene(s) {
        const rule1 = s.text('Many readers may read at the same time', { x: 480, y: 60, size: 26, color: C.green, visible: false });
        const rule2 = s.text('A writer needs the data to itself', { x: 480, y: 102, size: 26, color: C.red, visible: false });

        // One lane per thread; R3 reuses R1's lane. Bars are 50 tall, labels 24 px.
        const bar = (x, y, w, label, color, opts = {}) => {
          const r = s.rect(x, y, w, 50, { color, radius: 6, fill: opts.dash ? 'none' : `color-mix(in srgb, ${color} 14%, transparent)`, dash: opts.dash, visible: false });
          const t = s.text(label, { x: x + w / 2, y: y + 25, size: 24, color, visible: false });
          return { r, t, show: () => s.all(r.draw(), t.fadeIn()) };
        };
        const r1 = bar(100, 150, 260, 'R1 reads', C.green);
        const r2 = bar(170, 215, 230, 'R2 reads', C.teal);
        const w1wait = bar(250, 280, 160, 'W1 waits', C.muted, { dash: true });
        const w1 = bar(410, 280, 200, 'W1 writes', C.red);
        const r3 = bar(620, 150, 220, 'R3 reads', C.green);

        const tlLine = s.arrow(80, 370, 860, 370, { color: C.muted, width: 2, visible: false });
        const tlLbl = s.text('time', { x: 860, y: 398, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });

        const starve = s.text('⚠ If readers keep arriving, the writer starves', { x: 480, y: 470, size: 26, color: C.yellow, visible: false });

        return { rule1, rule2, r1, r2, w1wait, w1, r3, tlLine, tlLbl, starve };
      },
      steps: [
        {
          say: 'The readers-writers problem: many readers may read a shared data structure at the same time, but a writer needs it to itself, with no readers and no other writers.',
          do: async (s, o) => {
            await o.rule1.fadeIn();
            await o.rule2.fadeIn();
          },
        },
        {
          say: 'Here is a timeline of the threads. Readers 1 and 2 overlap, and that is fine. Writer 1 arrives while they read, so it waits until both are done. Then it writes alone, and only after it finishes does Reader 3 get in.',
          do: async (s, o) => {
            await s.all(o.tlLine.draw(), o.tlLbl.fadeIn());
            await o.r1.show();
            await o.r2.show();
            await o.w1wait.show();
            await o.w1.show();
            await o.r3.show();
          },
        },
        {
          say: 'The first readers-writers solution favours readers: while any reader is active, new readers walk right in. So what happens if readers keep arriving? The waiting writer never gets a turn: it starves.',
          do: (s, o) => o.starve.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'rw-solution',
      title: 'Readers-writers solution',
      scene(s) {
        const readerCode = s.code(
          'void reader() {\n' +
          '  sem_wait(&mutex);\n' +
          '  readcount++;\n' +
          '  if (readcount == 1)\n' +
          '    sem_wait(&wrt);\n' +
          '  sem_post(&mutex);\n' +
          '  /* read data */\n' +
          '  sem_wait(&mutex);\n' +
          '  readcount--;\n' +
          '  if (readcount == 0)\n' +
          '    sem_post(&wrt);\n' +
          '  sem_post(&mutex);\n' +
          '}',
          { lang: 'c', x: 70, y: 40, size: 22, ...TL, visible: false },
        );

        const writerCode = s.code(
          'int readcount = 0;\n' +
          'sem_t mutex = 1;\n' +
          'sem_t wrt   = 1;\n' +
          '\n' +
          'void writer() {\n' +
          '  sem_wait(&wrt);\n' +
          '  /* write data */\n' +
          '  sem_post(&wrt);\n' +
          '}',
          { lang: 'c', x: 420, y: 40, size: 22, ...TL, visible: false },
        );

        const note1 = s.text('First reader takes wrt: writers locked out', { x: 420, y: 412, size: 24, color: C.red, width: 490, align: 'left', ...L, visible: false });
        const note2 = s.text('Last reader out posts wrt: a waiting writer may enter', { x: 420, y: 494, size: 24, color: C.green, width: 470, align: 'left', ...L, visible: false });

        return { readerCode, writerCode, note1, note2 };
      },
      steps: [
        {
          say: 'Here is the first readers-writers solution. `readcount`{read count} counts active readers, `mutex`{mutex} protects that count, and `wrt`{w r t} keeps writers out. The writer is simple: wait on `wrt`{w r t}, write, post.',
          do: (s, o) => s.all(o.readerCode.fadeIn(), o.writerCode.fadeIn()),
        },
        {
          say: 'The key move: the first reader to arrive, the one that takes `readcount`{read count} to 1, also takes `wrt`{w r t}, locking writers out. Later readers only bump the count.',
          do: async (s, o) => {
            o.readerCode.highlightLines([4, 5]);
            await o.note1.fadeIn();
          },
        },
        {
          say: 'On the way out, the last reader, the one that takes `readcount`{read count} back to zero, posts `wrt`{w r t}, so a waiting writer can finally proceed.',
          do: async (s, o) => {
            o.readerCode.highlightLines([10, 11]);
            await o.note2.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7 — interlude
    {
      id: 'blanks-sync',
      kind: 'blanks',
      title: 'Producer-consumer fill-in',
      say: 'Fill in the blanks.',
      prompt: 'Complete the semaphore operations for producer-consumer (semaphores `empty`, `full`, `mutex`).',
      lines: [
        [{ tex: '\\text{Producer: }\\texttt{sem\\_wait(\\&}\\blank{pw1}\\texttt{);}\\quad\\texttt{sem\\_wait(\\&}\\blank{pw2}\\texttt{);}',
          blanks: {
            pw1: { answer: { type: 'text', accept: ['empty'] }, width: 4, hint: 'Which semaphore counts free slots?' },
            pw2: { answer: { type: 'text', accept: ['mutex'] }, width: 4, hint: 'What protects the buffer?' },
          } }],
        [{ tex: '\\text{Producer: }\\texttt{sem\\_post(\\&mutex);}\\quad\\texttt{sem\\_post(\\&}\\blank{pp2}\\texttt{);}',
          blanks: {
            pp2: { answer: { type: 'text', accept: ['full'] }, width: 4, hint: 'Announce that an item is ready.' },
          } }],
        [{ tex: '\\text{Consumer: }\\texttt{sem\\_wait(\\&}\\blank{cw1}\\texttt{);}\\quad\\texttt{sem\\_wait(\\&}\\blank{cw2}\\texttt{);}',
          blanks: {
            cw1: { answer: { type: 'text', accept: ['full'] }, width: 4, hint: 'Wait for an available item.' },
            cw2: { answer: { type: 'text', accept: ['mutex'] }, width: 4, hint: 'Lock the buffer.' },
          } }],
        [{ tex: '\\text{Consumer: }\\texttt{sem\\_post(\\&mutex);}\\quad\\texttt{sem\\_post(\\&}\\blank{cp2}\\texttt{);}',
          blanks: {
            cp2: { answer: { type: 'text', accept: ['empty'] }, width: 4, hint: 'Announce that a slot is free.' },
          } }],
      ],
      solution: [
        'Producer waits on **empty** then **mutex**; posts **mutex** then **full**.',
        'Consumer waits on **full** then **mutex**; posts **mutex** then **empty**.',
        'The order of the two **waits** is what matters: wait on the counting semaphore before taking the mutex, or a thread can sleep while holding the mutex and deadlock the other side. The order of the two posts does not affect correctness; releasing the mutex first just keeps the critical section short.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'dining',
      title: 'Dining philosophers',
      scene(s) {
        // 5 philosophers around a table; fork i lies between P_i and P_(i+1): P_i's left fork is F_i, its right F_(i+1).
        const cx = 480; const cy = 300; const R = 170;
        const ang = (k) => -Math.PI / 2 + k * 2 * Math.PI / 5;
        const colors = [C.blue, C.green, C.orange, C.red, C.purple];
        const philos = [0, 1, 2, 3, 4].map(i => {
          const x = cx + R * Math.cos(ang(i));
          const y = cy + R * Math.sin(ang(i));
          const c = s.circle(x, y, 34, { color: colors[i], fill: `color-mix(in srgb, ${colors[i]} 20%, transparent)`, visible: false });
          const l = s.text(`P${i}`, { x, y, size: 26, color: colors[i], visible: false });
          return { c, l };
        });

        const forks = [0, 1, 2, 3, 4].map(i => {
          const a = ang(i + 0.5);
          const t = s.text(`F${i}`, { x: cx + 95 * Math.cos(a), y: cy + 95 * Math.sin(a), size: 26, color: C.ink, font: 'mono', visible: false });
          // where P_i holds its left fork: beside P_i, toward the table centre
          const held = ang(i) + 16 * Math.PI / 180;
          return { t, hx: cx + 110 * Math.cos(held), hy: cy + 110 * Math.sin(held) };
        });

        const rule = s.text('$P_i$ needs $F_i$ (left) and $F_{(i+1) \\bmod 5}$ (right)', { x: 480, y: 530, size: 26, color: C.ink, visible: false });
        const deadlock = s.text('All hold their left fork and wait for the right: deadlock', { x: 480, y: 530, size: 26, color: C.red, visible: false });

        return { philos, forks, colors, rule, deadlock };
      },
      steps: [
        {
          say: 'Five philosophers sit around a table, with one fork between each pair: five forks in all. To eat, a philosopher needs both the fork on the left and the fork on the right.',
          do: async (s, o) => {
            for (const p of o.philos) { await s.all(p.c.draw(), p.l.fadeIn()); }
            await s.all(o.forks.map((f) => f.t.fadeIn()));
            await o.rule.fadeIn();
          },
        },
        {
          say: 'The naive algorithm: pick up the left fork, then the right. What if all five grab their left fork at the same moment? Every right fork is now in a neighbour’s hand, so everyone waits for a fork that is never released.',
          do: async (s, o) => {
            await o.rule.fadeOut();
            await s.all(o.forks.map((f, i) => [f.t.moveTo(f.hx, f.hy), f.t.recolor(o.colors[i])]));
            await o.deadlock.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'dining-fix',
      title: 'Fixing the philosophers',
      scene(s) {
        const fixes = [
          { label: '(a) Pick up the lower-numbered fork first', color: C.green, y: 50 },
          { label: '(b) Seat at most 4 philosophers at a time', color: C.blue, y: 125 },
          { label: '(c) Take both forks at once, or neither', color: C.orange, y: 200 },
        ];

        const boxes = fixes.map(f => {
          const r = s.rect(120, f.y, 720, 60, { color: f.color, radius: 8, fill: `color-mix(in srgb, ${f.color} 14%, transparent)`, visible: false });
          const t = s.text(f.label, { x: 480, y: f.y + 30, size: 26, color: f.color, visible: false });
          return { r, t };
        });

        const explain = s.text('P0–P3 take their left fork first; P4 takes F0, its right', { x: 480, y: 320, size: 24, color: C.green, visible: false });
        const explain2 = s.text('P4 waits for F0 holding nothing, so P3 gets F4 and eats', { x: 480, y: 370, size: 24, color: C.green, visible: false });
        const explain3 = s.text('(a) and (b) break circular wait · (c) breaks hold-and-wait', { x: 480, y: 460, size: 26, color: C.ink, visible: false });

        return { boxes, explain, explain2, explain3 };
      },
      steps: [
        {
          say: 'Three classic fixes. First, always pick up the lower-numbered fork first. Second, a semaphore initialised to 4 lets at most four philosophers sit down at once. Third, a philosopher takes both forks in one atomic step, or waits holding none.',
          do: async (s, o) => {
            for (const b of o.boxes) { await s.all(b.r.draw(), b.t.fadeIn()); }
          },
        },
        {
          say: 'Let us trace fix A. Philosophers 0 through 3 pick up their left fork first, since it is the lower-numbered one. But philosopher 4 sits between forks 4 and 0, so it reaches for fork 0 first. It waits on fork 0 holding nothing, which leaves fork 4 free for philosopher 3.',
          do: async (s, o) => {
            await s.all(o.boxes.slice(1).map((b) => [b.r.animate({ opacity: 0.3 }), b.t.animate({ opacity: 0.3 })]));
            await o.explain.fadeIn();
            await o.explain2.fadeIn();
          },
        },
        {
          say: 'Each fix breaks one of the four conditions for deadlock. Fixes A and B break circular wait: an ordering, or a cap on who can join, means the waits can never close into a ring. Fix C breaks hold-and-wait, because nobody holds one fork while waiting for the other.',
          do: async (s, o) => {
            await s.all(o.boxes.slice(1).map((b) => [b.r.animate({ opacity: 1 }), b.t.animate({ opacity: 1 })]));
            await o.explain3.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10 — interlude
    {
      id: 'try-dining',
      kind: 'try',
      title: 'Which condition breaks?',
      say: 'Your turn.',
      prompt: 'In the "at most 4 at the table" fix, which deadlock condition does the semaphore (initialised to 4) break?',
      answer: { type: 'choice', value: 'C' },
      choices: [
        { id: 'C', label: 'Circular wait', why: 'Correct. With 5 forks and at most 4 seated philosophers, the chain of waits can never close into a ring of all five: someone always gets both forks, eats and releases them.' },
        { id: 'H', label: 'Hold-and-wait', why: 'Still there: a seated philosopher holds one fork while waiting for the other. The cap only stops those waits from forming a cycle.' },
        { id: 'M', label: 'Mutual exclusion', why: 'Forks stay exclusive: one philosopher per fork. The semaphore does not let two share one.' },
        { id: 'P', label: 'No preemption', why: 'Nobody is forced to give up a fork. The semaphore limits who may sit down; it never takes a fork away.' },
      ],
      hint: 'Can a seated philosopher still hold one fork while waiting for another? If so, ask instead whether the waits can form a ring.',
      solution: [
        'Hold-and-wait still happens: a seated philosopher can pick up one fork and wait for the other.',
        'A deadlock among the philosophers would need a ring of waits through all five of them, each holding one fork. With at most 4 seated, 4 philosophers share 5 forks, so by the pigeonhole principle at least one of them can get both forks.',
        'That philosopher eats and puts both forks down, and the others follow. The cap makes a closed cycle of waits impossible: it breaks **circular wait**.',
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'monitors',
      title: 'Monitors and condition variables',
      scene(s) {
        const monBox = s.rect(140, 40, 680, 300, { color: C.blue, radius: 12, fill: `color-mix(in srgb, ${C.blue} 8%, transparent)`, visible: false });
        const monLbl = s.text('Monitor', { x: 480, y: 76, size: 30, color: C.blue, visible: false });
        const lockLbl = s.text('implicit lock: one thread inside at a time', { x: 480, y: 116, size: 24, color: C.muted, visible: false });

        const dataBox = s.rect(180, 145, 280, 60, { color: C.purple, radius: 8, fill: `color-mix(in srgb, ${C.purple} 14%, transparent)`, visible: false });
        const dataLbl = s.text('shared data', { x: 320, y: 175, size: 24, color: C.purple, visible: false });

        const procBox = s.rect(500, 145, 280, 60, { color: C.green, radius: 8, fill: `color-mix(in srgb, ${C.green} 14%, transparent)`, visible: false });
        const procLbl = s.text('procedures', { x: 640, y: 175, size: 24, color: C.green, visible: false });

        const condBox = s.rect(180, 222, 600, 100, { color: C.orange, radius: 8, fill: `color-mix(in srgb, ${C.orange} 14%, transparent)`, visible: false });
        const condLbl = s.text('condition variables: wait() / signal()', { x: 480, y: 254, size: 24, color: C.orange, visible: false });
        const condNote = s.text('wait(): drop lock, sleep · signal(): wake one', { x: 480, y: 292, size: 24, color: C.muted, visible: false });

        const mesaLbl = s.text('Mesa: the woken thread re-checks its condition (while loop)', { x: 480, y: 400, size: 24, color: C.teal, visible: false });
        const hoareLbl = s.text('Hoare: the signaller hands the lock straight to the woken thread', { x: 480, y: 450, size: 24, color: C.red, visible: false });
        const pthreadNote = s.text('pthread_cond_wait / pthread_cond_signal use Mesa semantics', { x: 480, y: 510, size: 24, color: C.muted, visible: false });

        return { monBox, monLbl, lockLbl, dataBox, dataLbl, procBox, procLbl, condBox, condLbl, condNote, mesaLbl, hoareLbl, pthreadNote };
      },
      steps: [
        {
          say: 'A monitor bundles shared data, the procedures that operate on it, and an implicit lock: only one thread can be inside the monitor at a time. It is a higher-level tool than raw semaphores.',
          do: async (s, o) => {
            await o.monBox.draw();
            await s.all(o.monLbl.fadeIn(), o.lockLbl.fadeIn());
            await s.all(o.dataBox.draw(), o.dataLbl.fadeIn());
            await s.all(o.procBox.draw(), o.procLbl.fadeIn());
          },
        },
        {
          say: 'To wait inside a monitor you use a condition variable. `wait`{wait} atomically releases the lock and puts the thread to sleep, and re-takes the lock before it returns. `signal`{signal} wakes one sleeper. The critical question: when does the woken thread actually run?',
          do: async (s, o) => {
            await o.condBox.draw();
            await s.all(o.condLbl.fadeIn(), o.condNote.fadeIn());
          },
        },
        {
          say: 'Under Mesa semantics, the woken thread merely becomes runnable. By the time it gets the lock, another thread may have changed the state, so it must re-check its condition in a while loop.',
          do: (s, o) => o.mesaLbl.fadeIn(),
        },
        {
          say: 'Under Hoare semantics, the signaller hands the lock straight to the woken thread, which runs at once. That is harder to implement and rare in practice. Pthreads and Java use Mesa semantics, and pthreads even allows spurious wakeups: one more reason for the while loop.',
          do: async (s, o) => {
            await o.hoareLbl.fadeIn();
            await o.pthreadNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 12 — workout
    {
      id: 'workout-rw',
      kind: 'workout',
      title: 'Readers-writers trace',
      say: 'Work it out.',
      prompt: 'Three readers (R1, R2, R3) and two writers (W1, W2) arrive in this order: R1, W1, R2, R3, W2, all before R1 finishes reading. Using the first readers-writers solution (readers have priority), trace who is running, who is waiting, and the values of `readcount` and `wrt` at each step. Use the recap\'s semaphore, where a negative value counts the sleepers.\n\nIn what order do they finish? Could a writer starve?',
      answer: { type: 'proof', noun: 'trace' },
      hints: [
        'R1 arrives first: readcount goes to 1, so R1 also waits on wrt, taking it from 1 to 0.',
        'W1 calls sem_wait(&wrt): wrt goes to −1, negative, so W1 sleeps.',
        'R2 arrives: readcount goes to 2. R2 does not touch wrt; only the first reader does.',
        'R3 is the same: readcount 3. W2 then sleeps on wrt too, taking it to −2.',
        'Only the reader that takes readcount back to 0 posts wrt.',
      ],
      solution: [
        '**R1 arrives**: readcount = 1 (first reader), so it waits on `wrt`: 1 → 0. R1 reads.',
        '**W1 arrives**: `sem_wait(&wrt)` takes `wrt` to −1, so W1 sleeps.',
        '**R2 arrives**: readcount = 2. Not the first reader, so it skips `wrt` and reads alongside R1.',
        '**R3 arrives**: readcount = 3. It reads alongside R1 and R2.',
        '**W2 arrives**: `sem_wait(&wrt)` takes `wrt` to −2, so W2 sleeps too.',
        '**The readers finish** in whatever order their reads end; readcount falls 2, 1, 0. The reader that takes it to 0 posts `wrt`: −2 → −1, which wakes one writer.',
        '**W1 writes** (assuming the semaphore wakes sleepers in arrival order, which POSIX does not promise). Its `sem_post(&wrt)` takes `wrt` to 0 and wakes **W2**, which writes and posts: `wrt` = 1.',
        'Finish order: the three readers (overlapping), then W1, then W2.',
        'W1 waited through all three reads. If new readers kept arriving before readcount reached 0, it would wait forever: **writer starvation**, the weakness of the first readers-writers solution.',
      ],
      rubric: ['Traces readcount and wrt at every arrival and departure', 'Shows W1 and W2 asleep on wrt until the last reader leaves', 'Identifies the writer-starvation risk'],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'explain-sync',
      kind: 'explain',
      title: 'Why classic problems matter',
      say: 'Explain it back.',
      prompt: 'Why do these classic synchronization problems — producer-consumer, readers-writers, dining philosophers — keep showing up in real systems? Give a concrete example for each.',
      points: [
        '**Producer-consumer** appears wherever there is a bounded queue: a NIC\'s receive ring between the hardware and the driver, a `pipe()` between two shell commands (a writer blocks when the buffer, 16 pages = 256 KiB on the Pi 5\'s 16 KiB pages, is full, a reader when it is empty), thread-pool work queues, log buffers flushed to disk.',
        '**Readers-writers** arises whenever read-heavy work shares mutable data: database shared and exclusive locks, the kernel\'s `rw_semaphore`s such as `mmap_lock` (reading `/proc/PID/maps` takes it shared, `mmap()` takes it exclusive), caches read constantly but updated rarely.',
        '**Dining philosophers** models any task that needs several locks at once: database transactions locking several rows, kernel code that must take two locks (Linux fixes a lock order, and lockdep warns when code breaks it).',
        'These problems distill the core patterns of concurrent access: bounded buffers, shared versus exclusive access, and acquiring several resources. Many real bugs (lost wakeups, starvation, lock-order deadlocks) are variations on them.',
      ],
    },
  ],
};
