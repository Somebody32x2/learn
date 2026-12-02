import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'io-mux',
  title: 'I/O multiplexing and io_uring',
  goals: [
    'Understand why one-thread-per-connection fails at scale',
    'Compare select, poll, and epoll scalability',
    'Know how epoll uses a red-black tree and ready list for O(1) dispatch',
    'Understand io_uring\'s submission and completion ring architecture',
  ],
  beats: [
    /* ── 1. problem ── */
    { id: 'problem', title: 'The C10K problem',
      scene(s) {
        const server = s.rect(380, 80, 200, 100, { fill: FILL.blue, radius: 10 });
        const serverL = s.text('Server', { x: 480, y: 120, size: 24, color: C.blue });
        const threads = [];
        const clients = [];
        for (let i = 0; i < 5; i++) {
          const y = 260 + i * 60;
          threads.push(s.rect(380, y, 200, 40, { fill: FILL.purple, radius: 6, visible: false }));
          clients.push(s.text(`Client ${i + 1}`, { x: 780, y: y + 15, size: 16, color: C.green, visible: false }));
        }
        const threadLabel = s.text('1 thread per connection', { x: 480, y: 230, size: 20, color: C.purple, visible: false });
        const dots = s.text('… 10,000 threads', { x: 480, y: 570, size: 22, color: C.red, visible: false });
        const cost = s.text('Each thread: ~8 KB kernel stack + scheduling overhead', {
          x: 480, y: 530, size: 18, color: C.muted, visible: false });
        return { server, serverL, threads, clients, threadLabel, dots, cost };
      },
      steps: [
        { say: 'A naive server spawns one thread per connection. For five clients, that is fine.',
          do: (s, o) => s.all(o.server.fadeIn(), o.serverL.fadeIn(), o.threadLabel.fadeIn(), ...o.threads.map(t => t.fadeIn()), ...o.clients.map(c => c.fadeIn())) },
        { say: 'But ten thousand clients means ten thousand threads. Each costs about 8 kilobytes of kernel stack plus constant scheduling overhead. This does not scale.',
          do: (s, o) => s.all(o.dots.fadeIn(), o.cost.fadeIn()) },
      ],
    },

    /* ── 2. select-poll ── */
    { id: 'select-poll', title: 'select() and poll()',
      scene(s) {
        const title = s.text('select() / poll()', { x: 480, y: 60, size: 28, color: C.orange, font: 'mono' });
        const idea = s.text('One thread monitors many file descriptors', {
          x: 480, y: 120, size: 20, color: C.muted, visible: false });
        const fds = s.rect(130, 200, 700, 60, { fill: FILL.purple, radius: 8, visible: false });
        const fdsL = s.text('fd set:  fd0  fd1  fd2  …  fd9999', {
          x: 480, y: 225, size: 20, color: C.purple, font: 'mono', visible: false });
        const scanArrow = s.arrow(130, 290, 830, 290, { color: C.red, visible: false });
        const scanL = s.text('Kernel scans every fd → O(n) per call', {
          x: 480, y: 330, size: 22, color: C.red, visible: false });
        const selectLimit = s.text('select: limited to FD_SETSIZE (1024)', {
          x: 480, y: 400, size: 18, color: C.yellow, visible: false });
        const pollNote = s.text('poll: no limit, but still O(n) scan on every call', {
          x: 480, y: 445, size: 18, color: C.yellow, visible: false });
        const copy = s.text('Both copy the entire fd set user ↔ kernel each call', {
          x: 480, y: 510, size: 18, color: C.muted, visible: false });
        return { title, idea, fds, fdsL, scanArrow, scanL, selectLimit, pollNote, copy };
      },
      steps: [
        { say: 'The first multiplexing solution: one thread hands the kernel a set of file descriptors and says "wake me when any are ready."',
          do: (s, o) => s.all(o.title.fadeIn(), o.idea.fadeIn()) },
        { say: 'The problem is cost. The kernel scans every descriptor on every call — that is O of n.',
          do: (s, o) => s.all(o.fds.fadeIn(), o.fdsL.fadeIn(), o.scanArrow.fadeIn(), o.scanL.fadeIn()) },
        { say: '`select`{select} is also limited to 1024 descriptors. `poll`{poll} removes that limit but still scans the whole array. Both copy the entire set between user and kernel space every time.',
          do: (s, o) => s.all(o.selectLimit.fadeIn(), o.pollNote.fadeIn(), o.copy.fadeIn()) },
      ],
    },

    /* ── 3. epoll ── */
    { id: 'epoll', title: 'epoll: O(1) per ready fd',
      scene(s) {
        const create = s.code('int epfd = epoll_create1(0);', { lang: 'c', x: 480, y: 80, size: 20 });
        const ctl = s.code('epoll_ctl(epfd, EPOLL_CTL_ADD, fd, &ev);', { lang: 'c', x: 480, y: 160, size: 20, visible: false });
        const wait = s.code('int n = epoll_wait(epfd, events, max, timeout);', { lang: 'c', x: 480, y: 240, size: 20, visible: false });
        const step1 = s.text('1. Create an epoll instance (kernel object)', {
          x: 480, y: 120, size: 18, color: C.muted });
        const step2 = s.text('2. Register fds once — not on every wait', {
          x: 480, y: 200, size: 18, color: C.muted, visible: false });
        const step3 = s.text('3. Wait — returns ONLY ready fds', {
          x: 480, y: 280, size: 18, color: C.muted, visible: false });
        const bigO = s.text('O(1) per ready fd — not per registered fd', {
          x: 480, y: 380, size: 24, color: C.green, visible: false });
        const noCopy = s.text('No fd-set copy on each call — fds live in the kernel', {
          x: 480, y: 430, size: 18, color: C.muted, visible: false });
        return { create, ctl, wait, step1, step2, step3, bigO, noCopy };
      },
      steps: [
        { say: '`epoll_create1`{epoll create one} returns a file descriptor that represents the epoll instance itself.',
          do: (s, o) => s.all(o.create.fadeIn(), o.step1.fadeIn()) },
        { say: 'You register descriptors with `epoll_ctl`{epoll control} using `EPOLL_CTL_ADD`{epoll control add}. This is done once, not on every wait.',
          do: (s, o) => s.all(o.ctl.fadeIn(), o.step2.fadeIn()) },
        { say: '`epoll_wait`{epoll wait} blocks until descriptors become ready and returns only those that are ready. The cost is O of one per ready descriptor, not per total descriptor.',
          do: (s, o) => s.all(o.wait.fadeIn(), o.step3.fadeIn(), o.bigO.fadeIn(), o.noCopy.fadeIn()) },
      ],
    },

    /* ── 4. try-epoll ── */
    { id: 'try-epoll', kind: 'try', title: '10K fds, 3 ready',
    say: 'Your turn.',
      prompt: 'You register 10,000 file descriptors with `epoll`{epoll}. On one `epoll_wait`{epoll wait} call, 3 descriptors are ready. How many events does `epoll_wait`{epoll wait} return?',
      answer: { type: 'choice', value: '3' },
      choices: [
        { id: '10000', label: '10,000', why: 'No — that is what select/poll do: report on every fd. epoll returns only ready fds.' },
        { id: '3', label: '3', why: 'Correct — epoll_wait returns only the ready descriptors, regardless of how many are registered.' },
        { id: '1024', label: '1,024', why: 'No — 1,024 is the select() FD_SETSIZE limit, not an epoll concept.' },
        { id: '0', label: '0', why: 'No — there are 3 ready descriptors, so epoll_wait returns 3.' },
      ],
      hint: 'epoll\'s key advantage is that it reports only ready descriptors.',
      solution: ['`epoll_wait`{epoll wait} returns exactly the number of ready file descriptors — in this case 3. It never scans the other 9,997. This is why epoll scales to hundreds of thousands of connections.'],
    },

    /* ── 5. epoll-internals ── */
    { id: 'epoll-internals', title: 'epoll internals: rbtree + ready list',
      scene(s) {
        const tree = s.rect(80, 80, 360, 320, { fill: FILL.blue, radius: 12 });
        const treeL = s.text('Red-black tree', { x: 260, y: 110, size: 22, color: C.blue });
        const treeDesc = s.text('All registered fds', { x: 260, y: 145, size: 16, color: C.muted });
        const nodes = [
          { x: 260, y: 200 }, { x: 160, y: 270 }, { x: 360, y: 270 },
          { x: 110, y: 340 }, { x: 210, y: 340 },
        ];
        const treeNodes = nodes.map(n =>
          s.circle(n.x, n.y, 18, { fill: FILL.purple, visible: false }));
        const treeEdges = [
          s.line(260, 218, 160, 252, { color: C.muted, visible: false }),
          s.line(260, 218, 360, 252, { color: C.muted, visible: false }),
          s.line(160, 288, 110, 322, { color: C.muted, visible: false }),
          s.line(160, 288, 210, 322, { color: C.muted, visible: false }),
        ];
        const readyBox = s.rect(520, 80, 360, 320, { fill: FILL.green, radius: 12, visible: false });
        const readyL = s.text('Ready list', { x: 700, y: 110, size: 22, color: C.green, visible: false });
        const readyDesc = s.text('Linked list of fds with events', { x: 700, y: 145, size: 16, color: C.muted, visible: false });
        const readyItems = [
          s.text('→ fd 42  (EPOLLIN)', { x: 700, y: 210, size: 18, color: C.yellow, font: 'mono', visible: false }),
          s.text('→ fd 87  (EPOLLIN)', { x: 700, y: 260, size: 18, color: C.yellow, font: 'mono', visible: false }),
          s.text('→ fd 315 (EPOLLOUT)', { x: 700, y: 310, size: 18, color: C.yellow, font: 'mono', visible: false }),
        ];
        const callback = s.text('When data arrives, the kernel callback adds the fd to the ready list', {
          x: 480, y: 460, size: 18, color: C.teal, visible: false });
        const waitNote = s.text('epoll_wait just drains the ready list — O(ready), not O(total)', {
          x: 480, y: 510, size: 18, color: C.muted, visible: false });
        return { tree, treeL, treeDesc, treeNodes, treeEdges, readyBox, readyL, readyDesc, readyItems, callback, waitNote };
      },
      steps: [
        { say: 'Inside the kernel, epoll stores all registered descriptors in a red-black tree. Adding or removing a descriptor costs O of log n.',
          do: (s, o) => s.all(o.tree.fadeIn(), o.treeL.fadeIn(), o.treeDesc.fadeIn(), ...o.treeNodes.map(n => n.fadeIn()), ...o.treeEdges.map(e => e.fadeIn())) },
        { say: 'When a descriptor becomes ready — data arrives, a connection completes — a kernel callback moves it to a linked ready list.',
          do: (s, o) => s.all(o.readyBox.fadeIn(), o.readyL.fadeIn(), o.readyDesc.fadeIn(), ...o.readyItems.map(i => i.fadeIn()), o.callback.fadeIn()) },
        { say: '`epoll_wait`{epoll wait} simply drains that ready list. It never touches the other descriptors. That is why the cost is O of the number ready, not the number registered.',
          do: (s, o) => o.waitNote.fadeIn() },
      ],
    },

    /* ── 6. et-lt ── */
    { id: 'et-lt', title: 'Edge-triggered vs level-triggered',
      scene(s) {
        const ltBox = s.rect(60, 100, 400, 200, { fill: FILL.blue, radius: 12 });
        const ltTitle = s.text('Level-triggered (default)', { x: 260, y: 130, size: 22, color: C.blue });
        const ltDesc = s.text('epoll_wait fires every time\nthe fd is still readable', {
          x: 260, y: 200, size: 18, color: C.muted });
        const ltPros = s.text('Simpler — hard to miss events', {
          x: 260, y: 270, size: 16, color: C.green, visible: false });
        const etBox = s.rect(500, 100, 400, 200, { fill: FILL.orange, radius: 12, visible: false });
        const etTitle = s.text('Edge-triggered (EPOLLET)', { x: 700, y: 130, size: 22, color: C.orange, font: 'mono', visible: false });
        const etDesc = s.text('Fires once when the fd\ntransitions to readable', {
          x: 700, y: 200, size: 18, color: C.muted, visible: false });
        const etPros = s.text('Fewer wakeups — must drain with EAGAIN', {
          x: 700, y: 270, size: 16, color: C.yellow, visible: false });
        const rule = s.text('Edge-triggered rule: read/write in a loop until EAGAIN', {
          x: 480, y: 400, size: 22, color: C.red, visible: false });
        const nginx = s.text('nginx and most high-perf servers use edge-triggered epoll', {
          x: 480, y: 460, size: 18, color: C.muted, visible: false });
        return { ltBox, ltTitle, ltDesc, ltPros, etBox, etTitle, etDesc, etPros, rule, nginx };
      },
      steps: [
        { say: 'By default, epoll is level-triggered. `epoll_wait`{epoll wait} fires every time a descriptor is still readable. This is simpler — you cannot miss events.',
          do: (s, o) => s.all(o.ltBox.fadeIn(), o.ltTitle.fadeIn(), o.ltDesc.fadeIn(), o.ltPros.fadeIn()) },
        { say: 'Edge-triggered mode fires only once, when the descriptor transitions to readable. Fewer wakeups, but you must drain the descriptor completely.',
          do: (s, o) => s.all(o.etBox.fadeIn(), o.etTitle.fadeIn(), o.etDesc.fadeIn(), o.etPros.fadeIn()) },
        { say: 'The edge-triggered rule: always read or write in a non-blocking loop until you get `EAGAIN`{E again}. Miss this and you stall. Nginx and most high-performance servers use edge-triggered epoll.',
          do: (s, o) => s.all(o.rule.fadeIn(), o.nginx.fadeIn()) },
      ],
    },

    /* ── 7. blanks-epoll ── */
    { id: 'blanks-epoll', kind: 'blanks', title: 'epoll concepts',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about epoll.',
      lines: [
      ["epoll_ctl with ", { id: "b1", answer: { type: "text", value: "EPOLL_CTL_ADD", accept: ["EPOLL_CTL_ADD"] }, width: 8 }, " adds a fd."],
      ["epoll_wait returns only ", { id: "b2", answer: { type: "text", value: "ready", accept: ["ready"] }, width: 4 }, " fds."],
      ["Edge-triggered mode requires reading until ", { id: "b3", answer: { type: "text", value: "EAGAIN", accept: ["EAGAIN"] }, width: 5 }, "."],
    ],
      solution: [
        '`EPOLL_CTL_ADD`{epoll control add} registers a new descriptor with the epoll instance. Use `EPOLL_CTL_MOD`{epoll control mod} to change events and `EPOLL_CTL_DEL`{epoll control del} to remove.',
        '`epoll_wait`{epoll wait} returns only **ready** file descriptors — those with pending events. It never reports on idle descriptors.',
        'In edge-triggered mode you must read or write in a loop until the system call returns `EAGAIN`{E again}, indicating the buffer is fully drained. Otherwise you may never be notified again.',
      ],
    },

    /* ── 8. io-uring-overview ── */
    { id: 'io-uring-overview', title: 'io_uring: shared-memory rings',
      scene(s) {
        const user = s.rect(60, 60, 840, 180, { fill: FILL.blue, radius: 12 });
        const userL = s.text('Userspace', { x: 480, y: 90, size: 24, color: C.blue });
        const kernel = s.rect(60, 340, 840, 180, { fill: FILL.red, radius: 12 });
        const kernelL = s.text('Kernel', { x: 480, y: 370, size: 24, color: C.red });
        const sqBox = s.rect(100, 130, 350, 80, { fill: FILL.orange, radius: 8, visible: false });
        const sqL = s.text('Submission Queue (SQ)', { x: 275, y: 165, size: 20, color: C.orange, visible: false });
        const cqBox = s.rect(510, 130, 350, 80, { fill: FILL.green, radius: 8, visible: false });
        const cqL = s.text('Completion Queue (CQ)', { x: 685, y: 165, size: 20, color: C.green, visible: false });
        const shared = s.rect(180, 240, 600, 70, { fill: FILL.purple, radius: 8, visible: false });
        const sharedL = s.text('Shared memory — no syscall to submit or reap', {
          x: 480, y: 270, size: 18, color: C.purple, visible: false });
        const noSyscall = s.text('With SQPOLL, the kernel polls the SQ — zero syscalls in steady state', {
          x: 480, y: 550, size: 18, color: C.muted, visible: false });
        return { user, userL, kernel, kernelL, sqBox, sqL, cqBox, cqL, shared, sharedL, noSyscall };
      },
      steps: [
        { say: '`io_uring`{I O u ring} is Linux\'s newest I/O interface, added in kernel 5.1. It uses two ring buffers shared between userspace and the kernel.',
          do: (s, o) => s.all(o.user.fadeIn(), o.userL.fadeIn(), o.kernel.fadeIn(), o.kernelL.fadeIn()) },
        { say: 'The Submission Queue holds requests you want the kernel to perform. The Completion Queue holds the results. Both sit in memory mapped into both address spaces.',
          do: (s, o) => s.all(o.sqBox.fadeIn(), o.sqL.fadeIn(), o.cqBox.fadeIn(), o.cqL.fadeIn(), o.shared.fadeIn(), o.sharedL.fadeIn()) },
        { say: 'With `SQPOLL`{S Q poll} mode, a kernel thread continuously polls the submission queue. In steady state, that means zero system calls for I/O — just memory writes.',
          do: (s, o) => o.noSyscall.fadeIn() },
      ],
    },

    /* ── 9. io-uring-flow ── */
    { id: 'io-uring-flow', title: 'io_uring: SQE → CQE flow',
      scene(s) {
        const steps = [
          { label: '1. App prepares SQE', x: 160, y: 100, color: C.blue },
          { label: '2. Write SQ tail', x: 160, y: 220, color: C.blue },
          { label: '3. Kernel reads SQ head', x: 480, y: 340, color: C.red },
          { label: '4. Kernel performs I/O', x: 800, y: 220, color: C.red },
          { label: '5. CQE appears in CQ', x: 800, y: 100, color: C.green },
        ];
        const boxes = steps.map(st =>
          s.rect(st.x - 130, st.y - 25, 260, 50, {
            fill: st.color === C.blue ? FILL.blue : st.color === C.red ? FILL.red : FILL.green,
            radius: 8, visible: false }));
        const labels = steps.map(st =>
          s.text(st.label, { x: st.x, y: st.y, size: 18, color: st.color, visible: false }));
        const arrows = [
          s.arrow(160, 130, 160, 195, { color: C.muted, visible: false }),
          s.arrow(220, 240, 410, 320, { color: C.muted, visible: false }),
          s.arrow(550, 320, 740, 240, { color: C.muted, visible: false }),
          s.arrow(800, 195, 800, 130, { color: C.muted, visible: false }),
        ];
        const readArrow = s.arrow(740, 100, 290, 100, { color: C.yellow, visible: false });
        const readL = s.text('App reads CQE — done!', { x: 480, y: 80, size: 18, color: C.yellow, visible: false });
        const batch = s.text('Batching: many SQEs submitted and reaped together', {
          x: 480, y: 460, size: 18, color: C.muted, visible: false });
        return { boxes, labels, arrows, readArrow, readL, batch };
      },
      steps: [
        { say: 'Step one: the application prepares a Submission Queue Entry — an S Q E — describing the I/O operation it wants.',
          do: (s, o) => s.all(o.boxes[0].fadeIn(), o.labels[0].fadeIn()) },
        { say: 'Step two: the app advances the submission queue tail pointer, making the entry visible to the kernel.',
          do: (s, o) => s.all(o.boxes[1].fadeIn(), o.labels[1].fadeIn(), o.arrows[0].fadeIn()) },
        { say: 'Step three: the kernel reads the entry from the submission queue head. Step four: it performs the actual I/O — a read, write, accept, or whatever was requested.',
          do: (s, o) => s.all(o.boxes[2].fadeIn(), o.labels[2].fadeIn(), o.arrows[1].fadeIn(), o.boxes[3].fadeIn(), o.labels[3].fadeIn(), o.arrows[2].fadeIn()) },
        { say: 'Step five: the kernel writes a Completion Queue Entry — a C Q E — containing the result. The app reads it from the completion queue. The whole cycle can batch many operations at once.',
          do: (s, o) => s.all(o.boxes[4].fadeIn(), o.labels[4].fadeIn(), o.arrows[3].fadeIn(), o.readArrow.fadeIn(), o.readL.fadeIn(), o.batch.fadeIn()) },
      ],
    },

    /* ── 10. comparison ── */
    { id: 'comparison', title: 'select vs poll vs epoll vs io_uring',
      scene(s) {
        const headers = ['', 'select', 'poll', 'epoll', 'io_uring'];
        const rows = [
          ['Max fds',      '1024',  'unlimited', 'unlimited',  'unlimited'],
          ['Per-call cost', 'O(n)',  'O(n)',      'O(ready)',   'O(1) amort.'],
          ['fd copy',      'every call', 'every call', 'once at add', 'shared mem'],
          ['Kernel',       '1983+', '1986+',     '2.5.44+',    '5.1+'],
        ];
        const hTexts = headers.map((h, i) =>
          s.text(h, { x: 100 + i * 180, y: 60, size: 18, color: C.yellow, font: i ? 'mono' : 'default' }));
        const sep = s.line(100, 85, 860, 85, { color: C.muted });
        const rTexts = rows.map((row, ri) =>
          row.map((cell, ci) =>
            s.text(cell, { x: 100 + ci * 180, y: 120 + ri * 60, size: 16,
              color: ci === 0 ? C.muted : ci === 4 ? C.green : ci === 3 ? C.teal : C.orange,
              font: ci ? 'mono' : 'default', visible: false })));
        const takeaway = s.text('Each generation fixes the previous one\'s bottleneck', {
          x: 480, y: 400, size: 22, color: C.purple, visible: false });
        return { hTexts, sep, rTexts, takeaway };
      },
      steps: [
        { say: 'Let\'s compare all four interfaces side by side.',
          do: (s, o) => s.all(...o.hTexts.map(h => h.fadeIn()), o.sep.fadeIn()) },
        { say: '`select`{select} is capped at 1024 descriptors and copies the entire set every call. `poll`{poll} removes the limit but keeps the O of n scan.',
          do: (s, o) => s.all(...o.rTexts[0].map(t => t.fadeIn()), ...o.rTexts[1].map(t => t.fadeIn())) },
        { say: '`epoll`{epoll} registers descriptors once and pays only for ready ones. `io_uring`{I O u ring} goes further — shared memory means amortized O of one cost with zero syscalls in the fast path.',
          do: (s, o) => s.all(...o.rTexts[2].map(t => t.fadeIn()), ...o.rTexts[3].map(t => t.fadeIn()), o.takeaway.fadeIn()) },
      ],
    },

    /* ── 11. workout-epoll ── */
    { id: 'workout-epoll', kind: 'workout', title: 'epoll echo server pseudocode',
    say: 'Work it out.',
      prompt: 'Write pseudocode for a TCP echo server using `epoll`{epoll}. It should accept multiple clients concurrently using a single thread and echo data back to each sender.',
      answer: { type: 'proof' },
      hints: [
        'Create a listening socket and add it to epoll.',
        'In the event loop, distinguish the listen fd (accept) from client fds (recv/send).',
        'Use edge-triggered mode: read in a loop until EAGAIN.',
      ],
      solution: [
        '```\nlisten_fd = socket(); bind(); listen()\nepfd = epoll_create1(0)\nepoll_ctl(epfd, ADD, listen_fd, EPOLLIN)\nloop:\n  events = epoll_wait(epfd, ...)\n  for ev in events:\n    if ev.fd == listen_fd:\n      client = accept(listen_fd)\n      set_nonblocking(client)\n      epoll_ctl(epfd, ADD, client, EPOLLIN|EPOLLET)\n    else:\n      loop:\n        n = recv(ev.fd, buf)\n        if n == 0: close(ev.fd); break\n        if n == -1 && errno == EAGAIN: break\n        send(ev.fd, buf, n)\n```',
        'The single thread handles thousands of connections. The listen fd uses level-triggered mode so we never miss an accept. Client fds use edge-triggered mode and drain fully on each notification.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 12. explain-mux ── */
    { id: 'explain-mux', kind: 'explain', title: 'When to use each multiplexer',
    say: 'Explain it back.',
      prompt: 'Compare select, poll, epoll, and io_uring. When would you choose each?',
      points: [
        '`select`{select} is portable across all Unix systems and adequate for a small, fixed number of file descriptors (under a few hundred). Its 1024-fd limit and O(n) scan make it unsuitable at scale.',
        '`poll`{poll} removes the fd limit and is still highly portable. Use it for moderate connection counts where portability matters more than peak performance.',
        '`epoll`{epoll} is Linux-specific but scales to hundreds of thousands of connections. Its O(ready) cost and register-once model make it the standard for high-performance Linux servers like nginx.',
        '`io_uring`{I O u ring} eliminates system-call overhead entirely for I/O-heavy workloads. Choose it for maximum throughput on Linux 5.1 or later — databases, storage engines, and next-generation network servers.',
      ],
    },
  ],
};
