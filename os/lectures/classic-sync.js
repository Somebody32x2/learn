/**
 * Lecture · Classic synchronization problems (supplementary).
 * Producer-consumer, readers-writers, dining philosophers, monitors.
 * References: OSTEP 31; Silberschatz ch. 7.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5] };

const semBox = (s, label, val, x, y, color) => {
  const r = s.rect(x, y, 120, 50, { color, radius: 8, fill: `color-mix(in srgb, ${color} 14%, transparent)`, visible: false });
  const lbl = s.text(label, { x: x + 60, y: y + 16, size: 18, color, visible: false });
  const v = s.text(String(val), { x: x + 60, y: y + 38, size: 22, color, font: 'mono', visible: false });
  return { r, lbl, v };
};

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
        const title = s.text('Semaphore primitives', { x: 480, y: 30, size: 34, color: C.ink, visible: false });

        const waitCode = s.code(
          'sem_wait(sem *s) {\n  s->value--;\n  if (s->value < 0)\n    block(); // sleep on queue\n}',
          { lang: 'c', x: 240, y: 90, size: 18, anchor: [0.5, 0], visible: false },
        );

        const postCode = s.code(
          'sem_post(sem *s) {\n  s->value++;\n  if (s->value <= 0)\n    wake_one(); // from queue\n}',
          { lang: 'c', x: 720, y: 90, size: 18, anchor: [0.5, 0], visible: false },
        );

        const binaryLbl = s.text('Binary semaphore (init 1) = mutex', { x: 480, y: 340, size: 26, color: C.blue, visible: false });
        const countLbl = s.text('Counting semaphore (init N) = resource pool of N', { x: 480, y: 400, size: 26, color: C.green, visible: false });

        const sem = semBox(s, 'value', 3, 420, 450, C.purple);

        return { title, waitCode, postCode, binaryLbl, countLbl, sem };
      },
      steps: [
        {
          say: 'This is a supplementary lecture on classic synchronization problems — not part of CSE 4202, but essential background for anyone working with concurrent systems. Let us start with a quick semaphore recap.',
          do: (s, o) => o.title.fadeIn(),
        },
        {
          say: '`sem_wait`{sem wait} decrements the value. If the value goes negative, the calling thread blocks — it sleeps on a queue until someone wakes it. `sem_post`{sem post} increments the value and wakes one blocked thread if any are waiting.',
          do: async (s, o) => {
            await s.all(o.waitCode.fadeIn(), o.postCode.fadeIn());
          },
        },
        {
          say: 'A binary semaphore, initialised to 1, acts like a mutex — only one thread can pass `sem_wait`{sem wait} at a time. A counting semaphore, initialised to N, lets up to N threads proceed — perfect for a pool of N resources.',
          do: async (s, o) => {
            await o.binaryLbl.fadeIn();
            await o.countLbl.fadeIn();
            await s.all(o.sem.r.draw(), o.sem.lbl.fadeIn(), o.sem.v.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'prodcons-sem',
      title: 'Producer-consumer with semaphores',
      scene(s) {
        const prodCode = s.code(
          'sem_t empty = N; // N slots free\n' +
          'sem_t full  = 0; // 0 items ready\n' +
          'sem_t mutex = 1; // buffer lock\n' +
          '\n' +
          'void producer() {\n' +
          '  while (1) {\n' +
          '    item = produce();\n' +
          '    sem_wait(&empty);  // ① wait for slot\n' +
          '    sem_wait(&mutex);  // ② lock buffer\n' +
          '    buffer_add(item);\n' +
          '    sem_post(&mutex);  // ③ unlock\n' +
          '    sem_post(&full);   // ④ signal item\n' +
          '  }\n' +
          '}',
          { lang: 'c', x: 240, y: 30, size: 16, anchor: [0.5, 0], visible: false },
        );

        const consCode = s.code(
          'void consumer() {\n' +
          '  while (1) {\n' +
          '    sem_wait(&full);   // ① wait for item\n' +
          '    sem_wait(&mutex);  // ② lock buffer\n' +
          '    item = buffer_take();\n' +
          '    sem_post(&mutex);  // ③ unlock\n' +
          '    sem_post(&empty);  // ④ signal slot\n' +
          '    consume(item);\n' +
          '  }\n' +
          '}',
          { lang: 'c', x: 720, y: 30, size: 16, anchor: [0.5, 0], visible: false },
        );

        const empty = semBox(s, 'empty', 'N', 100, 480, C.green);
        const full  = semBox(s, 'full',  '0', 420, 480, C.orange);
        const mutex = semBox(s, 'mutex', '1', 740, 480, C.blue);

        return { prodCode, consCode, empty, full, mutex };
      },
      steps: [
        {
          say: 'The classic producer-consumer problem: a producer creates items and places them in a bounded buffer of N slots, while a consumer removes them. We need three semaphores — `empty`{empty} initialised to N, `full`{full} initialised to zero, and `mutex`{mutex} initialised to one.',
          do: async (s, o) => {
            await o.prodCode.fadeIn();
            await s.all(o.empty.r.draw(), o.empty.lbl.fadeIn(), o.empty.v.fadeIn());
            await s.all(o.full.r.draw(), o.full.lbl.fadeIn(), o.full.v.fadeIn());
            await s.all(o.mutex.r.draw(), o.mutex.lbl.fadeIn(), o.mutex.v.fadeIn());
          },
        },
        {
          say: 'The producer first waits on `empty`{empty} — this blocks if the buffer is full. Then it locks `mutex`{mutex}, adds the item, unlocks, and posts `full`{full} to tell the consumer an item is ready. The order matters: resource semaphore first, then mutex.',
          do: (s, o) => o.prodCode.highlightLines([7, 8, 10, 11]),
        },
        {
          say: 'The consumer mirrors the pattern. It waits on `full`{full}, locks `mutex`{mutex}, takes an item, unlocks, and posts `empty`{empty}. The semaphores keep the counts perfectly synchronised — `empty`{empty} plus `full`{full} always equals N.',
          do: async (s, o) => {
            o.prodCode.clearHighlights();
            await o.consCode.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'prodcons-anim',
      title: 'Buffer animation',
      scene(s) {
        const slotW = 120; const slotH = 80; const baseX = 240; const baseY = 100;
        const slots = [0, 1, 2].map(i => {
          const x = baseX + i * (slotW + 30);
          const r = s.rect(x, baseY, slotW, slotH, { color: C.muted, radius: 8, fill: `color-mix(in srgb, ${C.muted} 10%, transparent)`, visible: false });
          const lbl = s.text('', { x: x + slotW / 2, y: baseY + slotH / 2, size: 24, color: C.ink, visible: false });
          return { r, lbl };
        });

        const prodLbl = s.text('Producer →', { x: baseX - 30, y: baseY + slotH / 2, size: 22, color: C.green, anchor: [1, 0.5], visible: false });
        const consLbl = s.text('→ Consumer', { x: baseX + 3 * (slotW + 30), y: baseY + slotH / 2, size: 22, color: C.orange, anchor: [0, 0.5], visible: false });

        const emptySem = semBox(s, 'empty', '3', 150, 300, C.green);
        const fullSem  = semBox(s, 'full',  '0', 420, 300, C.orange);

        const blocked = s.text('BLOCKED — buffer full!', { x: 480, y: 450, size: 28, color: C.red, visible: false });
        const blockedEmpty = s.text('BLOCKED — buffer empty!', { x: 480, y: 510, size: 28, color: C.red, visible: false });

        return { slots, prodLbl, consLbl, emptySem, fullSem, blocked, blockedEmpty };
      },
      steps: [
        {
          say: 'Here is a three-slot buffer. Watch the semaphore counts as the producer fills it. Empty starts at 3, full at 0.',
          do: async (s, o) => {
            for (const sl of o.slots) { await sl.r.draw(); }
            await s.all(o.prodLbl.fadeIn(), o.consLbl.fadeIn());
            await s.all(o.emptySem.r.draw(), o.emptySem.lbl.fadeIn(), o.emptySem.v.fadeIn());
            await s.all(o.fullSem.r.draw(), o.fullSem.lbl.fadeIn(), o.fullSem.v.fadeIn());
          },
        },
        {
          say: 'The producer adds item A. Empty drops to 2, full rises to 1. Then item B — empty 1, full 2. Then item C — empty 0, full 3. The buffer is now full.',
          do: async (s, o) => {
            const items = ['A', 'B', 'C'];
            for (let i = 0; i < 3; i++) {
              o.slots[i].lbl.text = items[i];
              o.slots[i].r.color = C.green;
              o.slots[i].r.fill = `color-mix(in srgb, ${C.green} 14%, transparent)`;
              await s.all(o.slots[i].lbl.fadeIn());
              o.emptySem.v.text = String(2 - i);
              o.fullSem.v.text = String(i + 1);
            }
          },
        },
        {
          say: 'If the producer tries again, `sem_wait`{sem wait} on `empty`{empty} sees zero — the producer blocks. Only when a consumer takes an item and posts `empty`{empty} can the producer continue.',
          do: async (s, o) => {
            await o.blocked.fadeIn();
          },
        },
        {
          say: 'Now the consumer takes item A. Full drops to 2, empty rises to 1 — and the producer wakes up. If the consumer kept consuming until full reached zero, it would block waiting for the producer. The semaphores enforce both bounds automatically.',
          do: async (s, o) => {
            await o.blocked.fadeOut();
            o.slots[0].lbl.text = '';
            o.slots[0].r.color = C.muted;
            o.slots[0].r.fill = `color-mix(in srgb, ${C.muted} 10%, transparent)`;
            o.emptySem.v.text = '1';
            o.fullSem.v.text = '2';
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
        const title = s.text('Readers-writers', { x: 480, y: 20, size: 34, color: C.ink, visible: false });
        const rule1 = s.text('Multiple readers may read simultaneously', { x: 480, y: 80, size: 24, color: C.green, visible: false });
        const rule2 = s.text('A writer needs exclusive access', { x: 480, y: 120, size: 24, color: C.red, visible: false });

        // Timeline
        const tlY = 200; const tlW = 760;
        const tlLine = s.line(80, tlY, 80 + tlW, tlY, { color: C.muted, width: 2, visible: false });
        const tlLbl = s.text('time →', { x: 80 + tlW + 10, y: tlY, size: 18, color: C.muted, ...L, visible: false });

        // R1, R2 concurrent, then W1 waits, then R3 arrives
        const r1 = s.rect(100, tlY - 50, 200, 30, { color: C.green, radius: 4, fill: FILL.green, visible: false });
        const r1l = s.text('R1 reading', { x: 200, y: tlY - 35, size: 18, color: C.green, visible: false });
        const r2 = s.rect(150, tlY - 15, 180, 30, { color: C.teal, radius: 4, fill: `color-mix(in srgb, ${C.teal} 14%, transparent)`, visible: false });
        const r2l = s.text('R2 reading', { x: 240, y: tlY, size: 18, color: C.teal, visible: false });

        const w1 = s.rect(340, tlY - 50, 150, 65, { color: C.red, radius: 4, fill: `color-mix(in srgb, ${C.red} 14%, transparent)`, visible: false });
        const w1l = s.text('W1 writing', { x: 415, y: tlY - 18, size: 18, color: C.red, visible: false });

        const r3 = s.rect(500, tlY - 50, 160, 30, { color: C.green, radius: 4, fill: FILL.green, visible: false });
        const r3l = s.text('R3 reading', { x: 580, y: tlY - 35, size: 18, color: C.green, visible: false });

        const starve = s.text('⚠ If readers keep arriving, the writer starves!', { x: 480, y: 320, size: 24, color: C.yellow, visible: false });

        return { title, rule1, rule2, tlLine, tlLbl, r1, r1l, r2, r2l, w1, w1l, r3, r3l, starve };
      },
      steps: [
        {
          say: 'The readers-writers problem: a shared data structure can be read by multiple readers at the same time, but a writer needs exclusive access — no other readers or writers.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.rule1.fadeIn();
            await o.rule2.fadeIn();
          },
        },
        {
          say: 'Here is a timeline. Reader 1 and Reader 2 overlap — that is fine. Then Writer 1 gets exclusive access. While the writer holds the lock, no one else can enter. After it finishes, Reader 3 proceeds.',
          do: async (s, o) => {
            await s.all(o.tlLine.draw(), o.tlLbl.fadeIn());
            await s.all(o.r1.draw(), o.r1l.fadeIn());
            await s.all(o.r2.draw(), o.r2l.fadeIn());
            await s.all(o.w1.draw(), o.w1l.fadeIn());
            await s.all(o.r3.draw(), o.r3l.fadeIn());
          },
        },
        {
          say: 'The first readers-writers solution favours readers: as long as any reader is active, new readers can enter. But this means a steady stream of readers can starve the writer indefinitely.',
          do: (s, o) => o.starve.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'rw-solution',
      title: 'Readers-writers solution',
      scene(s) {
        const code = s.code(
          'int readcount = 0;\n' +
          'sem_t mutex = 1; // protects readcount\n' +
          'sem_t wrt   = 1; // writer/reader exclusion\n' +
          '\n' +
          'void reader() {\n' +
          '  sem_wait(&mutex);\n' +
          '  readcount++;\n' +
          '  if (readcount == 1) // first reader\n' +
          '    sem_wait(&wrt);   // lock out writers\n' +
          '  sem_post(&mutex);\n' +
          '\n' +
          '  /* read data */\n' +
          '\n' +
          '  sem_wait(&mutex);\n' +
          '  readcount--;\n' +
          '  if (readcount == 0) // last reader\n' +
          '    sem_post(&wrt);   // let writers in\n' +
          '  sem_post(&mutex);\n' +
          '}\n' +
          '\n' +
          'void writer() {\n' +
          '  sem_wait(&wrt);\n' +
          '  /* write data */\n' +
          '  sem_post(&wrt);\n' +
          '}',
          { lang: 'c', x: 480, y: 20, size: 16, anchor: [0.5, 0], visible: false },
        );

        const note1 = s.text('First reader grabs wrt → blocks writers', { x: 480, y: 530, size: 22, color: C.green, visible: false });
        const note2 = s.text('Last reader releases wrt → writers unblocked', { x: 480, y: 565, size: 22, color: C.orange, visible: false });

        return { code, note1, note2 };
      },
      steps: [
        {
          say: 'Here is the first readers-writers solution. We use `readcount`{read count} to track active readers, a `mutex`{mutex} to protect `readcount`{read count}, and a semaphore `wrt`{wrt} for writer exclusion. The writer simply waits on `wrt`{wrt} and posts when done.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: 'The key insight: the first reader to arrive grabs `wrt`{wrt}, locking out writers. Subsequent readers just increment the count. When the last reader leaves — `readcount`{read count} hits zero — it releases `wrt`{wrt}, allowing a waiting writer to proceed.',
          do: async (s, o) => {
            o.code.highlightLines([7, 8, 15, 16]);
            await o.note1.fadeIn();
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
      prompt: 'Complete the semaphore operations for producer-consumer.',
      lines: [
        [{ tex: '\\text{Producer: }\\texttt{sem\\_wait(\\&}\\blank{pw1}\\texttt{);}\\quad\\texttt{sem\\_wait(\\&}\\blank{pw2}\\texttt{);}',
          blanks: {
            pw1: { answer: { type: 'text', accept: ['empty'] }, width: 4, hint: 'Which semaphore tracks free slots?' },
            pw2: { answer: { type: 'text', accept: ['mutex'] }, width: 4, hint: 'What protects the buffer?' },
          } }],
        [{ tex: '\\text{Producer: }\\texttt{sem\\_post(\\&}\\blank{pp1}\\texttt{);}\\quad\\texttt{sem\\_post(\\&}\\blank{pp2}\\texttt{);}',
          blanks: {
            pp1: { answer: { type: 'text', accept: ['mutex'] }, width: 4, hint: 'Unlock the buffer first.' },
            pp2: { answer: { type: 'text', accept: ['full'] }, width: 4, hint: 'Signal that an item is ready.' },
          } }],
        [{ tex: '\\text{Consumer: }\\texttt{sem\\_wait(\\&}\\blank{cw1}\\texttt{);}\\quad\\texttt{sem\\_wait(\\&}\\blank{cw2}\\texttt{);}',
          blanks: {
            cw1: { answer: { type: 'text', accept: ['full'] }, width: 4, hint: 'Wait for an available item.' },
            cw2: { answer: { type: 'text', accept: ['mutex'] }, width: 4, hint: 'Lock the buffer.' },
          } }],
      ],
      solution: [
        'Producer waits on **empty** then **mutex**; posts **mutex** then **full**.',
        'Consumer waits on **full** then **mutex**; posts **mutex** then **empty**.',
        'Resource semaphore always before mutex — this prevents deadlock.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'dining',
      title: 'Dining philosophers',
      scene(s) {
        const title = s.text('Dining Philosophers', { x: 480, y: 20, size: 34, color: C.ink, visible: false });
        // 5 philosophers around a circle
        const cx = 480; const cy = 310; const R = 160;
        const colors = [C.blue, C.green, C.orange, C.red, C.purple];
        const philos = [0, 1, 2, 3, 4].map(i => {
          const angle = -Math.PI / 2 + i * 2 * Math.PI / 5;
          const x = cx + R * Math.cos(angle);
          const y = cy + R * Math.sin(angle);
          const c = s.circle(x, y, 28, { color: colors[i], fill: `color-mix(in srgb, ${colors[i]} 20%, transparent)`, visible: false });
          const l = s.text(`P${i}`, { x, y, size: 20, color: colors[i], visible: false });
          return { c, l, x, y };
        });

        // 5 forks between philosophers
        const forks = [0, 1, 2, 3, 4].map(i => {
          const a1 = -Math.PI / 2 + i * 2 * Math.PI / 5;
          const a2 = -Math.PI / 2 + ((i + 1) % 5) * 2 * Math.PI / 5;
          const angle = (a1 + a2) / 2;
          const fR = R * 0.65;
          const x = cx + fR * Math.cos(angle);
          const y = cy + fR * Math.sin(angle);
          const t = s.text(`🍴`, { x, y, size: 24, visible: false });
          return { t, x, y };
        });

        const deadlock = s.text('Everyone holds left fork, waits for right → DEADLOCK', { x: 480, y: 540, size: 24, color: C.red, visible: false });

        return { title, philos, forks, deadlock };
      },
      steps: [
        {
          say: 'Five philosophers sit around a table. Between each pair is a fork — five forks total. To eat, a philosopher needs both the fork on the left and the fork on the right.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const p of o.philos) { await s.all(p.c.draw(), p.l.fadeIn()); }
            for (const f of o.forks) { await f.t.fadeIn(); }
          },
        },
        {
          say: 'The naive algorithm: each philosopher picks up the left fork, then the right. But if all five pick up their left fork simultaneously, every right fork is taken. Everyone blocks waiting for a fork that will never be released.',
          do: (s, o) => o.deadlock.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'dining-fix',
      title: 'Fixing the philosophers',
      scene(s) {
        const fixes = [
          { label: '(a) Pick up lower-numbered fork first', color: C.green, y: 60 },
          { label: '(b) Allow at most 4 philosophers at the table', color: C.blue, y: 140 },
          { label: '(c) One philosopher picks up right fork first', color: C.orange, y: 220 },
        ];

        const boxes = fixes.map(f => {
          const r = s.rect(120, f.y, 720, 60, { color: f.color, radius: 8, fill: `color-mix(in srgb, ${f.color} 14%, transparent)`, visible: false });
          const t = s.text(f.label, { x: 480, y: f.y + 30, size: 24, color: f.color, visible: false });
          return { r, t };
        });

        const explain = s.text('Fix (a): P0 grabs fork 0 then 1; P4 grabs fork 0 then 4', { x: 480, y: 340, size: 22, color: C.green, visible: false });
        const explain2 = s.text('→ P4 blocks on fork 0 instead of holding fork 4', { x: 480, y: 380, size: 22, color: C.green, visible: false });
        const explain3 = s.text('→ The circular wait is broken — no deadlock!', { x: 480, y: 420, size: 26, color: C.ink, visible: false });

        return { boxes, explain, explain2, explain3 };
      },
      steps: [
        {
          say: 'Three classic fixes. First: always pick up the lower-numbered fork first. Second: use a semaphore initialised to 4, so at most four philosophers sit down at once. Third: make one philosopher — say philosopher 4 — pick up the right fork before the left.',
          do: async (s, o) => {
            for (const b of o.boxes) { await s.all(b.r.draw(), b.t.fadeIn()); }
          },
        },
        {
          say: 'Let us trace fix A. Philosophers 0 through 3 each pick up their left fork — the lower-numbered one — then the right. But philosopher 4 also wants fork 0 first, since 0 is less than 4. So P4 blocks on fork 0 instead of grabbing fork 4. That breaks the circular wait.',
          do: async (s, o) => {
            await o.explain.fadeIn();
            await o.explain2.fadeIn();
          },
        },
        {
          say: 'All three fixes work by violating one of the four conditions for deadlock: fix A and C break circular wait, fix B breaks hold-and-wait by limiting concurrency. The key insight is that symmetric code for all philosophers invites deadlock — asymmetry prevents it.',
          do: (s, o) => o.explain3.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 10 — interlude
    {
      id: 'try-dining',
      kind: 'try',
      title: 'Which dining fix?',
      say: 'Your turn.',
      prompt: 'In the "at most 4 at the table" fix, which deadlock condition does the semaphore (initialised to 4) break?',
      answer: { type: 'choice', value: 'H' },
      choices: [
        { id: 'H', label: 'Hold-and-wait', why: 'Correct. With only 4 philosophers seated, at least one can get both forks, so no one holds a fork while waiting forever.' },
        { id: 'C', label: 'Circular wait', why: 'The ordering fix breaks circular wait. Limiting to 4 works differently: it prevents the state where all 5 hold one fork.' },
        { id: 'M', label: 'Mutual exclusion', why: 'We cannot remove mutual exclusion — forks are inherently exclusive resources.' },
        { id: 'P', label: 'No preemption', why: 'No preemption means we cannot force a philosopher to release a fork. The semaphore does not change that — it limits entry.' },
      ],
      hint: 'With 5 forks and only 4 seated, at least one philosopher can always pick up both forks.',
      solution: [
        'With 5 forks and 4 philosophers, by the pigeonhole principle at least one philosopher can acquire both forks.',
        'That philosopher eats, releases both forks, and others can proceed.',
        'The semaphore prevents the specific configuration (all 5 holding one fork each) that enables the circular wait — but more precisely, it breaks **hold-and-wait**: no philosopher ever waits forever holding a resource because someone always finishes.',
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'monitors',
      title: 'Monitors and condition variables',
      scene(s) {
        const title = s.text('Monitors', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        const monBox = s.rect(180, 70, 600, 280, { color: C.blue, radius: 12, fill: `color-mix(in srgb, ${C.blue} 8%, transparent)`, visible: false });
        const monLbl = s.text('Monitor', { x: 480, y: 95, size: 28, color: C.blue, visible: false });
        const lockLbl = s.text('🔒 implicit lock — only 1 thread inside at a time', { x: 480, y: 135, size: 20, color: C.muted, visible: false });

        const dataBox = s.rect(220, 165, 200, 55, { color: C.purple, radius: 8, fill: `color-mix(in srgb, ${C.purple} 14%, transparent)`, visible: false });
        const dataLbl = s.text('shared data', { x: 320, y: 192, size: 20, color: C.purple, visible: false });

        const procBox = s.rect(500, 165, 240, 55, { color: C.green, radius: 8, fill: `color-mix(in srgb, ${C.green} 14%, transparent)`, visible: false });
        const procLbl = s.text('procedures', { x: 620, y: 192, size: 20, color: C.green, visible: false });

        const condBox = s.rect(220, 240, 520, 90, { color: C.orange, radius: 8, fill: `color-mix(in srgb, ${C.orange} 14%, transparent)`, visible: false });
        const condLbl = s.text('condition variables: wait() / signal()', { x: 480, y: 270, size: 22, color: C.orange, visible: false });
        const condNote = s.text('wait() releases lock + sleeps · signal() wakes one waiter', { x: 480, y: 305, size: 18, color: C.muted, visible: false });

        const mesaLbl = s.text('Mesa semantics: signalled thread re-checks condition (while loop)', { x: 480, y: 400, size: 22, color: C.teal, visible: false });
        const hoareLbl = s.text('Hoare semantics: signalled thread runs immediately (rare in practice)', { x: 480, y: 445, size: 22, color: C.red, visible: false });

        const pthreadNote = s.text('pthread_cond_wait / pthread_cond_signal = Mesa semantics', { x: 480, y: 520, size: 20, color: C.muted, visible: false });

        return { title, monBox, monLbl, lockLbl, dataBox, dataLbl, procBox, procLbl, condBox, condLbl, condNote, mesaLbl, hoareLbl, pthreadNote };
      },
      steps: [
        {
          say: 'A monitor bundles shared data, the procedures that operate on it, and an implicit lock — only one thread can be inside the monitor at a time. This is a higher-level abstraction than raw semaphores.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.monBox.draw();
            await s.all(o.monLbl.fadeIn(), o.lockLbl.fadeIn());
            await s.all(o.dataBox.draw(), o.dataLbl.fadeIn());
            await s.all(o.procBox.draw(), o.procLbl.fadeIn());
          },
        },
        {
          say: 'Monitors use condition variables for waiting. Calling `wait`{wait} atomically releases the lock and puts the thread to sleep. Calling `signal`{signal} wakes one sleeping thread. The critical question: when does the woken thread actually run?',
          do: async (s, o) => {
            await o.condBox.draw();
            await s.all(o.condLbl.fadeIn(), o.condNote.fadeIn());
          },
        },
        {
          say: 'Mesa semantics — used by pthreads and Java — say the signalled thread is merely made runnable. It must re-check the condition in a while loop because another thread might have changed the state. Hoare semantics give the woken thread immediate control, but this is much harder to implement and rarely used.',
          do: async (s, o) => {
            await o.mesaLbl.fadeIn();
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
      prompt: 'Three readers (R1, R2, R3) and two writers (W1, W2) arrive in this order: R1, W1, R2, R3, W2. Using the first readers-writers solution (readers have priority), trace who is running, who is waiting, and the values of `readcount` and `wrt` at each step.\n\nWhat order do they finish in? Does any writer starve?',
      answer: { type: 'proof' },
      hints: [
        'R1 arrives first: readcount goes to 1, R1 grabs wrt.',
        'W1 arrives and calls sem_wait(&wrt) — but R1 holds wrt. W1 blocks.',
        'R2 arrives: readcount goes to 2. R2 does NOT need to wait on wrt — R1 already holds it.',
        'R3 arrives: readcount goes to 3. Same — no wait on wrt.',
        'R1 finishes: readcount → 2. Last reader? No. R2 finishes: readcount → 1. R3 finishes: readcount → 0 → releases wrt.',
      ],
      solution: [
        '**R1 arrives**: readcount = 1 (first reader), grabs `wrt`. R1 reads.',
        '**W1 arrives**: `sem_wait(&wrt)` blocks — R1 holds it. W1 waits.',
        '**R2 arrives**: readcount = 2. Since readcount > 1, skips `sem_wait(&wrt)`. R2 reads alongside R1.',
        '**R3 arrives**: readcount = 3. R3 reads alongside R1 and R2.',
        '**W2 arrives**: `sem_wait(&wrt)` blocks — still held. W2 waits behind W1.',
        '**R1, R2, R3 finish** (in any order). Last one out sets readcount = 0 and calls `sem_post(&wrt)`.',
        '**W1 runs**: acquires `wrt`, writes, releases. Then **W2 runs**: acquires `wrt`, writes, releases.',
        'Finish order: R1, R2, R3 (concurrent), then W1, then W2.',
        'W1 waited while all three readers ran. If more readers kept arriving before the last reader left, W1 would starve. This is the **writer starvation** problem in the first readers-writers solution.',
      ],
      rubric: ['Correctly traces readcount values and wrt ownership at each step', 'Shows W1 and W2 blocked until all readers finish', 'Identifies the writer starvation risk'],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'explain-sync',
      kind: 'explain',
      title: 'Why classic problems matter',
      say: 'Explain it back.',
      prompt: 'Why do these classic synchronization problems — producer-consumer, readers-writers, dining philosophers — keep showing up in real systems? Give a concrete example for each.',
      points: [
        '**Producer-consumer** appears everywhere there is a bounded queue: network packet buffers between NIC driver and protocol stack, `pipe()` between shell commands, thread pool work queues, logging frameworks that buffer entries before flushing to disk.',
        '**Readers-writers** arises whenever read-heavy workloads share mutable data: database row locks (shared reads, exclusive writes), `rwlock` on the Linux `mmap_lock` protecting VMAs, DNS caches read by thousands of threads but updated rarely.',
        '**Dining philosophers** models any situation where multiple processes need multiple shared resources: database transactions acquiring multiple row locks, multi-resource allocation in embedded systems, even network routing where links are shared.',
        'These problems distill the core patterns of concurrent access: bounded buffers, asymmetric access modes, and multi-resource acquisition. Every concurrency bug you will encounter in practice is a variation of one of these three.',
      ],
    },
  ],
};
