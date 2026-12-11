import { C, FILL } from '../../lectern/src/core/stage.js';

/** A line between two circles (centers a, b, radius r), trimmed to their rims. */
function rimLine(s, a, b, r, opts) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L;
  return s.line(a.x + ux * r, a.y + uy * r, b.x - ux * r, b.y - uy * r, opts);
}

// epoll-internals: the registered fds as a binary search tree (keys in order: 7 < 42 < 50 < 87 < 315).
const TREE = [
  { fd: 87, x: 250, y: 175 },
  { fd: 42, x: 160, y: 265 },
  { fd: 315, x: 340, y: 265 },
  { fd: 7, x: 110, y: 355 },
  { fd: 50, x: 210, y: 355 },
];
const TREE_EDGES = [[0, 1], [0, 2], [1, 3], [1, 4]];
const READY = [
  { fd: 42, ev: 'EPOLLIN' },
  { fd: 87, ev: 'EPOLLIN' },
  { fd: 315, ev: 'EPOLLOUT' },
];
const NODE_R = 34;

// select-poll: the fd set the thread hands over; fds 5 and 998 are the ready ones.
const FD_CELLS = ['fd 3', 'fd 4', 'fd 5', 'fd 6', '…', 'fd 998', 'fd 999'];
const FD_READY = [2, 6];

// io-uring-flow: one request around the loop.
const FLOW = [
  { label: '1. Fill an SQE', x: 200, y: 110, color: C.blue, fill: FILL.blue },
  { label: '2. Advance SQ tail', x: 200, y: 240, color: C.blue, fill: FILL.blue },
  { label: '3. Kernel takes SQE', x: 480, y: 370, color: C.red, fill: FILL.red },
  { label: '4. Kernel does I/O', x: 760, y: 240, color: C.red, fill: FILL.red },
  { label: '5. Kernel posts CQE', x: 760, y: 110, color: C.green, fill: FILL.green },
];

// comparison table: one column per interface.
const COLS = [
  { name: 'select', color: C.orange, cells: ['fd < 1024', 'O(n)', 'every call', '4.2BSD', 'readiness'] },
  { name: 'poll', color: C.orange, cells: ['no cap', 'O(n)', 'every call', 'SVR3', 'readiness'] },
  { name: 'epoll', color: C.teal, cells: ['no cap', 'O(ready)', 'once (ctl)', 'Linux 2.5.44', 'readiness'] },
  { name: 'io_uring', color: C.green, cells: ['no cap', 'O(completed)', 'none (rings)', 'Linux 5.1', 'completion'] },
];
const ROWS = ['max fds', 'cost per wait', 'fd-set copy', 'origin', 'model'];
const COL_X = [320, 490, 660, 830];
const ROW_Y = [150, 210, 270, 330, 390];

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
        const title = s.text('one thread per connection', { x: 480, y: 52, size: 28, color: C.purple, visible: false });
        const server = s.rect(60, 156, 190, 180, { fill: FILL.blue, color: C.blue, radius: 10, visible: false });
        const serverL = s.text('server', { x: 155, y: 246, size: 28, color: C.blue, visible: false });
        const threads = [];
        for (let i = 0; i < 5; i++) {
          const top = 82 + i * 68, cy = top + 28;
          threads.push(
            s.line(250, 246, 330, cy, { color: C.muted, width: 2, visible: false }),
            s.rect(330, top, 220, 56, { fill: FILL.purple, color: C.purple, radius: 8, visible: false }),
            s.text(`thread ${i + 1}`, { x: 440, y: cy, size: 26, color: C.purple, visible: false }),
            s.line(550, cy, 690, cy, { color: C.muted, width: 2, visible: false }),
            s.text(`client ${i + 1}`, { x: 765, y: cy, size: 26, color: C.teal, visible: false }),
          );
        }
        const scale = s.text('10,000 clients → 10,000 threads', { x: 480, y: 455, size: 30, color: C.red, visible: false });
        const mem = s.text('each: a 16 KB kernel stack + 8 MB of stack address space', {
          x: 480, y: 505, size: 26, color: C.muted, visible: false });
        const sched = s.text('plus a context switch every time one wakes up', {
          x: 480, y: 550, size: 26, color: C.yellow, visible: false });
        return { title, server, serverL, threads, scale, mem, sched };
      },
      steps: [
        { say: 'The simplest server gives every connection its own thread, and each thread blocks in `read`{read} until its client sends something. With five clients, that works fine.',
          do: (s, o) => s.all(o.title.fadeIn(), o.server.fadeIn(), o.serverL.fadeIn(), ...o.threads.map((t) => t.fadeIn())) },
        { say: 'Now ten thousand clients connect: ten thousand threads. On a Pi 5 each one pins a $16\\,\\text{KB}${16 kilobyte} kernel stack and reserves $8\\,\\text{MB}${8 megabytes} of address space for its user stack.',
          do: (s, o) => s.all(o.scale.fadeIn(), o.mem.fadeIn()) },
        { say: 'And as data trickles in, the scheduler keeps switching between thousands of mostly idle threads, losing its caches each time. That\'s the C ten K problem: thread per connection stops scaling.',
          do: (s, o) => o.sched.fadeIn() },
      ],
    },

    /* ── 2. select-poll ── */
    { id: 'select-poll', title: 'select() and poll()',
      scene(s) {
        const idea = s.text('one thread asks the kernel: which of these fds are ready?', {
          x: 480, y: 55, size: 26, color: C.ink, visible: false });
        const cells = FD_CELLS.map((label, i) => s.rect(80 + i * 116, 95, 104, 64, { fill: FILL.purple, color: C.purple, radius: 8, visible: false }));
        const ready = FD_READY.map((i) => s.rect(80 + i * 116, 95, 104, 64, { fill: FILL.green, color: C.green, radius: 8, visible: false }));
        const cellLs = FD_CELLS.map((label, i) => s.text(label, { x: 132 + i * 116, y: 127, size: 26, color: C.purple, visible: false }));
        const cursor = s.rect(74, 89, 116, 76, { color: C.yellow, width: 4, radius: 10, visible: false });
        const scanArrow = s.arrow(80, 195, 880, 195, { color: C.red, visible: false });
        const scanL = s.text('the kernel checks every fd: O(n) per call', {
          x: 480, y: 235, size: 28, color: C.red, visible: false });
        const selectLimit = s.text('select: a bitmask, so only fd numbers below 1024', {
          x: 480, y: 305, size: 26, color: C.yellow, visible: false });
        const pollNote = s.text('poll: an array of any length, still scanned in full', {
          x: 480, y: 355, size: 26, color: C.yellow, visible: false });
        const copy = s.text('every call: copy the set in, scan it, copy it back out', {
          x: 480, y: 430, size: 26, color: C.muted, visible: false });
        const rescan = s.text('then you loop over all n to find the ready ones', {
          x: 480, y: 480, size: 26, color: C.muted, visible: false });
        return { idea, cells, ready, cellLs, cursor, scanArrow, scanL, selectLimit, pollNote, copy, rescan };
      },
      steps: [
        { say: 'The first fix: one thread hands the kernel a whole set of descriptors and says, wake me when any of them is ready. That\'s `select`{select}, and its successor `poll`{poll}.',
          do: (s, o) => s.all(o.idea.fadeIn(), ...o.cells.map((c) => c.fadeIn()), ...o.cellLs.map((t) => t.fadeIn())) },
        { say: 'So what does the kernel do with that set? It checks every descriptor, one by one, even if only two are ready. That\'s $O(n)${O of n} work on every call.',
          do: async (s, o) => {
            await s.all(o.cursor.fadeIn({ duration: 200 }), o.scanArrow.draw({ duration: 1800 }), o.scanL.fadeIn({ delay: 1200 }),
              (async () => { for (let i = 1; i < FD_CELLS.length; i++) await o.cursor.shift(116, 0, { duration: 250 }); })());
            await s.all(o.cursor.fadeOut(), ...o.ready.map((r) => r.fadeIn()), ...FD_READY.map((i) => o.cellLs[i].recolor(C.green)));
          } },
        { say: '`select`{select} stores the set as a bitmask, so it can\'t watch descriptor numbers of 1024 or higher. `poll`{poll} takes an array of any length, but the kernel still walks all of it.',
          do: (s, o) => s.all(o.selectLimit.fadeIn(), o.pollNote.fadeIn({ delay: 400 })) },
        { say: 'And both copy the whole set into the kernel and back out on every call, then you loop over the result to find the ready ones. Ten thousand descriptors means ten thousand checks, every time.',
          do: (s, o) => s.all(o.copy.fadeIn(), o.rescan.fadeIn({ delay: 400 })) },
      ],
    },

    /* ── 3. epoll ── */
    { id: 'epoll', title: 'epoll: O(1) per ready fd',
      scene(s) {
        const code = (src, y) => s.code(src, { lang: 'c', x: 80, y, size: 24, anchor: [0, 0.5], visible: false });
        const note = (str, y) => s.text(str, { x: 80, y, size: 26, color: C.muted, anchor: [0, 0.5], visible: false });
        const create = code('int epfd = epoll_create1(0);', 70);
        const step1 = note('1. create an epoll instance: a kernel object with its own fd', 120);
        const ctl = code('epoll_ctl(epfd, EPOLL_CTL_ADD, fd, &ev);', 190);
        const step2 = note('2. register each fd once; the kernel keeps the set', 240);
        const wait = code('int n = epoll_wait(epfd, events, 64, -1);', 310);
        const step3 = note('3. block until ready; get back only the ready fds', 360);
        const bigO = s.text('cost per wait: O(ready), not O(registered)', {
          x: 480, y: 440, size: 30, color: C.green, visible: false });
        const noCopy = s.text('nothing copied in; only the ready events are copied out', {
          x: 480, y: 495, size: 26, color: C.muted, visible: false });
        return { create, ctl, wait, step1, step2, step3, bigO, noCopy };
      },
      steps: [
        { say: '`epoll`{e poll} splits the job into three calls. `epoll_create1`{epoll create one} makes an epoll instance inside the kernel and hands you a file descriptor for it.',
          do: (s, o) => s.all(o.create.fadeIn(), o.step1.fadeIn({ delay: 300 })) },
        { say: '`epoll_ctl`{epoll control} with `EPOLL_CTL_ADD`{epoll control add} registers a descriptor. You do this once per descriptor, not on every wait: the kernel remembers the set.',
          do: (s, o) => s.all(o.ctl.fadeIn(), o.step2.fadeIn({ delay: 300 })) },
        { say: '`epoll_wait`{epoll wait} blocks until something is ready, then fills your array with only the ready descriptors, here up to 64 at a time.',
          do: (s, o) => s.all(o.wait.fadeIn(), o.step3.fadeIn({ delay: 300 })) },
        { say: 'So what does one wait cost? Work proportional to the ready descriptors, not the registered ones, and nothing is copied in.',
          do: (s, o) => s.all(o.bigO.fadeIn(), o.noCopy.fadeIn({ delay: 400 })) },
      ],
    },

    /* ── 4. try-epoll ── */
    { id: 'try-epoll', kind: 'try', title: '10K fds, 3 ready',
    say: 'Your turn.',
      prompt: 'You register 10,000 file descriptors with one `epoll` instance. You call `epoll_wait(epfd, events, 64, -1)`, and at that moment 3 of the descriptors are ready. How many events does it return?',
      answer: { type: 'choice', value: '3' },
      choices: [
        { id: '10000', label: '10,000', why: 'No: reporting on every registered fd is what select/poll make you scan. epoll returns only ready fds.' },
        { id: '3', label: '3', why: 'Right: epoll_wait returns only the ready descriptors, however many are registered (up to the 64 slots you gave it).' },
        { id: '1024', label: '1,024', why: 'No: 1024 is select()\'s FD_SETSIZE limit on fd numbers; it has nothing to do with epoll.' },
        { id: '0', label: '0', why: 'No: 0 means the timeout expired with nothing ready. Here 3 are ready, and a timeout of -1 never expires.' },
      ],
      hint: 'epoll reports only the descriptors that are ready, never the idle ones.',
      solution: ['`epoll_wait` returns exactly the number of ready file descriptors, here 3 (there is room for up to 64). The kernel takes them from the ready list and never looks at the other 9,997, which is why epoll scales to hundreds of thousands of connections.'],
    },

    /* ── 5. epoll-internals ── */
    { id: 'epoll-internals', title: 'epoll internals: rbtree + ready list',
      scene(s) {
        const tree = s.rect(60, 40, 380, 370, { fill: FILL.blue, color: C.blue, radius: 12, visible: false });
        const treeL = s.text('red-black tree', { x: 250, y: 72, size: 28, color: C.blue, visible: false });
        const treeDesc = s.text('every registered fd', { x: 250, y: 112, size: 26, color: C.muted, visible: false });
        const treeEdges = TREE_EDGES.map(([a, b]) => rimLine(s, TREE[a], TREE[b], NODE_R, { color: C.muted, width: 3, visible: false }));
        const treeNodes = TREE.flatMap((n) => [
          s.circle(n.x, n.y, NODE_R, { fill: FILL.blue, color: C.blue, visible: false }),
          s.text(String(n.fd), { x: n.x, y: n.y, size: 26, color: C.blue, visible: false }),
        ]);
        const rings = READY.map(({ fd }) => {
          const n = TREE.find((t) => t.fd === fd);
          return s.circle(n.x, n.y, NODE_R + 8, { color: C.yellow, width: 4, visible: false });
        });
        const readyBox = s.rect(500, 40, 400, 370, { fill: FILL.green, color: C.green, radius: 12, visible: false });
        const readyL = s.text('ready list', { x: 700, y: 72, size: 28, color: C.green, visible: false });
        const readyDesc = s.text('only fds with pending events', { x: 700, y: 112, size: 26, color: C.muted, visible: false });
        const readyItems = READY.flatMap(({ fd, ev }, i) => [
          s.rect(550, 150 + i * 88, 300, 56, { fill: FILL.yellow, color: C.yellow, radius: 8, visible: false }),
          s.text(`fd ${fd} · ${ev}`, { x: 700, y: 178 + i * 88, size: 26, color: C.yellow, visible: false }),
          ...(i ? [s.arrow(700, 118 + i * 88, 700, 148 + i * 88, { color: C.muted, width: 3, visible: false })] : []),
        ]);
        const callback = s.text('data arrives → a callback links the fd onto the ready list', {
          x: 480, y: 460, size: 26, color: C.teal, visible: false });
        const waitNote = s.text('epoll_wait drains the ready list: O(ready), not O(registered)', {
          x: 480, y: 515, size: 26, color: C.green, visible: false });
        return { tree, treeL, treeDesc, treeEdges, treeNodes, rings, readyBox, readyL, readyDesc, readyItems, callback, waitNote };
      },
      steps: [
        { say: 'Inside the kernel, the epoll instance keeps every registered descriptor in a red-black tree, so adding, finding or removing one costs $O(\\log n)${O of log n}.',
          do: (s, o) => s.all(o.tree.fadeIn(), o.treeL.fadeIn(), o.treeDesc.fadeIn(), ...o.treeEdges.map((e) => e.fadeIn()), ...o.treeNodes.map((n) => n.fadeIn())) },
        { say: 'When you add a descriptor, epoll hooks a callback onto that file. When data arrives, the callback links the descriptor onto a ready list. It stays in the tree too.',
          do: async (s, o) => {
            await s.all(...o.rings.map((r) => r.fadeIn()), o.callback.fadeIn());
            await s.all(o.readyBox.fadeIn(), o.readyL.fadeIn(), o.readyDesc.fadeIn());
            await s.stagger(o.readyItems.map((m) => () => m.fadeIn()), 150);
          } },
        { say: '`epoll_wait`{epoll wait} only looks at the ready list and copies those entries out. The other descriptors are never touched, so the cost depends on how many are ready, not how many are registered.',
          do: (s, o) => o.waitNote.fadeIn() },
      ],
    },

    /* ── 6. et-lt ── */
    { id: 'et-lt', title: 'Edge-triggered vs level-triggered',
      scene(s) {
        const ltBox = s.rect(60, 40, 400, 270, { fill: FILL.blue, color: C.blue, radius: 12, visible: false });
        const ltTitle = s.text('level-triggered', { x: 260, y: 78, size: 28, color: C.blue, visible: false });
        const ltTag = s.text('the default', { x: 260, y: 118, size: 26, color: C.muted, visible: false });
        const ltDesc = s.text('reported on every epoll_wait while unread data remains', {
          x: 260, y: 182, size: 26, width: 360, color: C.ink, visible: false });
        const ltAns = s.text('next wait: reported again', { x: 260, y: 270, size: 26, color: C.green, visible: false });
        const etBox = s.rect(500, 40, 400, 270, { fill: FILL.orange, color: C.orange, radius: 12, visible: false });
        const etTitle = s.text('edge-triggered', { x: 700, y: 78, size: 28, color: C.orange, visible: false });
        const etTag = s.text('EPOLLET', { x: 700, y: 118, size: 26, color: C.muted, font: 'mono', visible: false });
        const etDesc = s.text('reported only when new data arrives', {
          x: 700, y: 182, size: 26, width: 360, color: C.ink, visible: false });
        const etAns = s.text('next wait: nothing reported', { x: 700, y: 270, size: 26, color: C.red, visible: false });
        const scenario = s.text('3 KB arrives, you read 1 KB: does the next wait report it?', {
          x: 480, y: 355, size: 26, color: C.yellow, visible: false });
        const rule = s.text('edge-triggered: non-blocking fd, read until EAGAIN', {
          x: 480, y: 435, size: 28, color: C.red, visible: false });
        const nginx = s.text('nginx registers its sockets with EPOLLET', {
          x: 480, y: 490, size: 26, color: C.muted, visible: false });
        return { ltBox, ltTitle, ltTag, ltDesc, ltAns, etBox, etTitle, etTag, etDesc, etAns, scenario, rule, nginx };
      },
      steps: [
        { say: 'By default, epoll is level-triggered: as long as a descriptor has unread data, every `epoll_wait`{epoll wait} reports it.',
          do: (s, o) => s.all(o.ltBox.fadeIn(), o.ltTitle.fadeIn(), o.ltTag.fadeIn(), o.ltDesc.fadeIn({ delay: 300 })) },
        { say: 'Add `EPOLLET`{E poll E T} and it becomes edge-triggered: the descriptor is reported only when new data arrives.',
          do: (s, o) => s.all(o.etBox.fadeIn(), o.etTitle.fadeIn(), o.etTag.fadeIn(), o.etDesc.fadeIn({ delay: 300 })) },
        { say: 'So suppose $3\\,\\text{KB}${3 kilobytes} arrive and you read just one. Does the next wait report it? Level-triggered: yes, again. Edge-triggered: no. Those $2\\,\\text{KB}${2 kilobytes} sit there until more data shows up.',
          do: async (s, o) => {
            await o.scenario.fadeIn();
            await s.all(o.ltAns.fadeIn({ delay: 900 }), o.etAns.fadeIn({ delay: 1800 }));
          } },
        { say: 'Here\'s the rule: with edge-triggered epoll, make the descriptor non-blocking and keep reading until you get `EAGAIN`{E again}. nginx works this way, trading that care for fewer wakeups.',
          do: (s, o) => s.all(o.rule.fadeIn(), o.nginx.fadeIn({ delay: 600 })) },
      ],
    },

    /* ── 7. blanks-epoll ── */
    { id: 'blanks-epoll', kind: 'blanks', title: 'epoll concepts',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about epoll.',
      lines: [
        [{ tex: '\\texttt{epoll\\_ctl}\\text{ with }\\blank{b1}\\text{ registers a new fd.}',
          blanks: { b1: { answer: { type: 'text', accept: ['EPOLL_CTL_ADD'] }, width: 8, hint: 'The three operations are ADD, MOD and DEL.' } } }],
        [{ tex: '\\texttt{epoll\\_wait}\\text{ returns only the }\\blank{b2}\\text{ fds.}',
          blanks: { b2: { answer: { type: 'text', accept: ['ready'] }, width: 4, hint: 'Which fds sit on the ready list?' } } }],
        [{ tex: '\\text{In edge-triggered mode you read until }\\texttt{read}\\text{ fails with }\\blank{b3}\\text{.}',
          blanks: { b3: { answer: { type: 'text', accept: ['EAGAIN', 'EWOULDBLOCK'] }, width: 5, hint: 'The errno a non-blocking read sets when the buffer is empty.' } } }],
      ],
      solution: [
        '`EPOLL_CTL_ADD` registers a new descriptor with the epoll instance; `EPOLL_CTL_MOD` changes its events and `EPOLL_CTL_DEL` removes it.',
        '`epoll_wait` returns only **ready** file descriptors, the ones on the ready list. Idle descriptors are never reported.',
        'In edge-triggered mode you read in a loop until the non-blocking `read` fails with `EAGAIN` (on Linux the same value as `EWOULDBLOCK`): the buffer is empty. Stop earlier and the leftover data is not reported again until new data arrives.',
      ],
    },

    /* ── 8. io-uring-overview ── */
    { id: 'io-uring-overview', title: 'io_uring: shared-memory rings',
      scene(s) {
        const user = s.rect(60, 40, 840, 80, { fill: FILL.blue, color: C.blue, radius: 12, visible: false });
        const userL = s.text('your program (user space)', { x: 480, y: 80, size: 28, color: C.blue, visible: false });
        const shared = s.rect(60, 145, 840, 215, { fill: FILL.purple, color: C.purple, radius: 12, visible: false });
        const sharedL = s.text('shared memory', { x: 480, y: 175, size: 26, color: C.purple, visible: false });
        const kernel = s.rect(60, 390, 840, 80, { fill: FILL.red, color: C.red, radius: 12, visible: false });
        const kernelL = s.text('kernel', { x: 480, y: 430, size: 28, color: C.red, visible: false });
        const sqBox = s.rect(110, 205, 340, 120, { fill: FILL.orange, color: C.orange, radius: 8, visible: false });
        const sqL = s.text('submission queue (SQ)', { x: 280, y: 245, size: 28, color: C.orange, visible: false });
        const sqSub = s.text('requests: SQEs', { x: 280, y: 290, size: 26, color: C.muted, visible: false });
        const cqBox = s.rect(510, 205, 340, 120, { fill: FILL.green, color: C.green, radius: 8, visible: false });
        const cqL = s.text('completion queue (CQ)', { x: 680, y: 245, size: 28, color: C.green, visible: false });
        const cqSub = s.text('results: CQEs', { x: 680, y: 290, size: 26, color: C.muted, visible: false });
        const arrows = [
          s.arrow(280, 122, 280, 200, { color: C.blue, visible: false }),
          s.arrow(280, 327, 280, 386, { color: C.red, visible: false }),
          s.arrow(680, 386, 680, 330, { color: C.red, visible: false }),
          s.arrow(680, 200, 680, 124, { color: C.green, visible: false }),
        ];
        const enterNote = s.text('one io_uring_enter() call can submit a whole batch', {
          x: 480, y: 505, size: 26, color: C.muted, visible: false });
        const sqpoll = s.text('SQPOLL: a kernel thread polls the SQ, so no syscall at all', {
          x: 480, y: 550, size: 26, color: C.purple, visible: false });
        return { user, userL, shared, sharedL, kernel, kernelL, sqBox, sqL, sqSub, cqBox, cqL, cqSub, arrows, enterNote, sqpoll };
      },
      steps: [
        { say: '`io_uring`{I O u ring}, added in Linux 5.1, takes a different route: your program and the kernel share a region of memory.',
          do: (s, o) => s.all(o.user.fadeIn(), o.userL.fadeIn(), o.kernel.fadeIn(), o.kernelL.fadeIn(), o.shared.fadeIn({ delay: 400 }), o.sharedL.fadeIn({ delay: 400 })) },
        { say: 'That memory holds two rings. You put requests, S Q Es, on the submission queue; the kernel puts results, C Q Es, on the completion queue. Nothing is copied back and forth.',
          do: async (s, o) => {
            await s.all(o.sqBox.fadeIn(), o.sqL.fadeIn(), o.sqSub.fadeIn(), o.arrows[0].draw(), o.arrows[1].draw({ delay: 500 }));
            await s.all(o.cqBox.fadeIn(), o.cqL.fadeIn(), o.cqSub.fadeIn(), o.arrows[2].draw(), o.arrows[3].draw({ delay: 500 }));
          } },
        { say: 'You still tell the kernel there\'s new work with `io_uring_enter`{I O u ring enter}, but one call can submit a whole batch of requests.',
          do: (s, o) => o.enterNote.fadeIn() },
        { say: 'With `SQPOLL`{S Q poll} mode, a kernel thread polls the submission queue itself, so while that thread is awake you submit with no system call at all.',
          do: (s, o) => o.sqpoll.fadeIn() },
      ],
    },

    /* ── 9. io-uring-flow ── */
    { id: 'io-uring-flow', title: 'io_uring: SQE → CQE flow',
      scene(s) {
        const boxes = FLOW.map((st) => s.rect(st.x - 140, st.y - 28, 280, 56, { fill: st.fill, color: st.color, radius: 8, visible: false }));
        const labels = FLOW.map((st) => s.text(st.label, { x: st.x, y: st.y, size: 26, color: st.color, visible: false }));
        const arrows = [
          s.arrow(200, 140, 200, 210, { color: C.muted, visible: false }),
          s.arrow(240, 270, 390, 340, { color: C.muted, visible: false }),
          s.arrow(570, 340, 720, 270, { color: C.muted, visible: false }),
          s.arrow(760, 210, 760, 140, { color: C.muted, visible: false }),
        ];
        const enterL = s.text('io_uring_enter()', { x: 175, y: 330, size: 26, color: C.muted, visible: false });
        const readArrow = s.arrow(615, 110, 345, 110, { color: C.green, visible: false });
        const readL = s.text('6. App reads CQE', { x: 480, y: 78, size: 26, color: C.green, visible: false });
        const batch = s.text('many SQEs per io_uring_enter(), many CQEs per check', {
          x: 480, y: 470, size: 26, color: C.muted, visible: false });
        return { boxes, labels, arrows, enterL, readArrow, readL, batch };
      },
      steps: [
        { say: 'Let\'s follow one request. Step one: the app fills a Submission Queue Entry, an S Q E: the operation, the descriptor, the buffer.',
          do: (s, o) => s.all(o.boxes[0].fadeIn(), o.labels[0].fadeIn()) },
        { say: 'Step two: it advances the submission queue\'s tail, which publishes the entry to the kernel. Then one `io_uring_enter`{I O u ring enter} call, or the S Q poll thread, gets the kernel looking.',
          do: (s, o) => s.all(o.arrows[0].draw(), o.boxes[1].fadeIn({ delay: 400 }), o.labels[1].fadeIn({ delay: 400 }), o.enterL.fadeIn({ delay: 1200 })) },
        { say: 'Step three: the kernel takes the entry from the queue\'s head. Step four: it performs the I/O, a read, a send, an accept, whatever the S Q E asked for.',
          do: (s, o) => s.all(o.arrows[1].draw(), o.boxes[2].fadeIn({ delay: 400 }), o.labels[2].fadeIn({ delay: 400 }),
            o.arrows[2].draw({ delay: 1600 }), o.boxes[3].fadeIn({ delay: 2000 }), o.labels[3].fadeIn({ delay: 2000 })) },
        { say: 'Step five: the kernel posts a Completion Queue Entry, a C Q E, with the result. Step six: the app reads it straight out of shared memory and advances the completion head. No system call needed.',
          do: (s, o) => s.all(o.arrows[3].draw(), o.boxes[4].fadeIn({ delay: 400 }), o.labels[4].fadeIn({ delay: 400 }),
            o.readArrow.draw({ delay: 1800 }), o.readL.fadeIn({ delay: 2200 })) },
        { say: 'And none of this happens one at a time: you can queue dozens of S Q Es per enter call and reap dozens of C Q Es per check.',
          do: (s, o) => o.batch.fadeIn() },
      ],
    },

    /* ── 10. comparison ── */
    { id: 'comparison', title: 'select vs poll vs epoll vs io_uring',
      scene(s) {
        const heads = COLS.map((c, i) => s.text(c.name, { x: COL_X[i], y: 70, size: 28, color: c.color, font: 'mono', visible: false }));
        const sep = s.line(50, 105, 910, 105, { color: C.muted, width: 2, visible: false });
        const rowLs = ROWS.map((r, i) => s.text(r, { x: 60, y: ROW_Y[i], size: 26, color: C.muted, anchor: [0, 0.5], visible: false }));
        const cols = COLS.map((c, ci) => c.cells.map((cell, ri) =>
          s.text(cell, { x: COL_X[ci], y: ROW_Y[ri], size: 26, color: c.color, visible: false })));
        const modelRing = s.surround({ x: 52, y: ROW_Y[4] - 22, w: 856, h: 44 }, { color: C.yellow, pad: 0, radius: 10, visible: false });
        const trap = s.text('io_uring reports completions; epoll reports readiness', {
          x: 480, y: 470, size: 26, color: C.yellow, visible: false });
        return { heads, sep, rowLs, cols, modelRing, trap };
      },
      steps: [
        { say: 'Let\'s line up all four. The rows: which descriptors each can watch, the work per wait, what gets copied, where it came from, and its model.',
          do: (s, o) => s.all(...o.heads.map((h) => h.fadeIn()), o.sep.fadeIn(), ...o.rowLs.map((r) => r.fadeIn())) },
        { say: '`select`{select} and `poll`{poll}: both scan all n descriptors and copy the set on every call, and `select`{select} also stops at descriptor number 1023.',
          do: (s, o) => s.all(...o.cols[0].map((t) => t.fadeIn()), ...o.cols[1].map((t) => t.fadeIn({ delay: 300 }))) },
        { say: '`epoll`{e poll} registers once and pays only for ready descriptors. `io_uring`{I O u ring} shares its rings with the kernel: one system call per batch, or none with S Q poll.',
          do: (s, o) => s.all(...o.cols[2].map((t) => t.fadeIn()), ...o.cols[3].map((t) => t.fadeIn({ delay: 600 }))) },
        { say: 'Here\'s the trap: `io_uring`{I O u ring} is completion-based. It tells you an operation finished, not that a socket is ready, so it doesn\'t replace `epoll`{e poll} everywhere.',
          do: (s, o) => s.all(o.modelRing.fadeIn(), o.trap.fadeIn({ delay: 300 })) },
      ],
    },

    /* ── 11. workout-epoll ── */
    { id: 'workout-epoll', kind: 'workout', title: 'epoll echo server pseudocode',
    say: 'Work it out.',
      prompt: 'Write pseudocode for a TCP echo server that uses `epoll`. One thread must serve many clients at once and echo each client\'s data back to it.',
      answer: { type: 'proof', noun: 'pseudocode' },
      hints: [
        'Create the listening socket and register it with epoll before the event loop.',
        'In the event loop, tell the listening fd (call `accept`) apart from client fds (call `recv`/`send`).',
        'Register clients edge-triggered and non-blocking, then read in a loop until `EAGAIN`.',
      ],
      solution: [
        '```\nlisten_fd = socket(); bind(listen_fd); listen(listen_fd)\nepfd = epoll_create1(0)\nepoll_ctl(epfd, ADD, listen_fd, EPOLLIN)            # level-triggered\nloop:\n  n = epoll_wait(epfd, events, 64, -1)\n  for ev in events[0 .. n-1]:\n    fd = ev.data.fd\n    if fd == listen_fd:\n      client = accept(listen_fd)\n      set_nonblocking(client)\n      epoll_ctl(epfd, ADD, client, EPOLLIN | EPOLLET)\n    else:\n      loop:                                       # drain: edge-triggered\n        r = recv(fd, buf)\n        if r > 0:  send_all(fd, buf, r)\n        elif r == 0: close(fd); break             # client hung up\n        elif errno == EAGAIN: break               # buffer empty\n        else: close(fd); break                    # real error\n```',
        'One thread serves every connection: `epoll_wait` hands back only the ready fds. The listening fd stays level-triggered, so a pending connection is reported again until it is accepted. Client fds are edge-triggered, so each notification must drain the socket until `EAGAIN`; stopping early would leave data that is never reported. Closing an fd also removes it from the epoll set.',
        'A production server also handles `send` returning `EAGAIN` (a full send buffer): it keeps the unsent bytes and waits for `EPOLLOUT`.',
      ],
      rubric: [
        'Does it create one epoll instance and register the listening socket before the loop?',
        'Does the loop tell the listening fd (accept, then register the client) apart from client fds (recv/send)?',
        'Are client fds non-blocking, and with edge-triggering, read in a loop until `EAGAIN`?',
        'Does it close the fd when `recv` returns 0 or fails?',
      ],
    },

    /* ── 12. explain-mux ── */
    { id: 'explain-mux', kind: 'explain', title: 'When to use each multiplexer',
    say: 'Explain it back.',
      prompt: 'Compare select, poll, epoll, and io_uring. When would you choose each?',
      points: [
        '`select` runs on every Unix and is fine for a handful of descriptors, but it can only watch fd numbers below 1024 (`FD_SETSIZE`), scans all of them, and copies the whole set on every call.',
        '`poll` drops the 1024 limit and is just as portable, but it still scans and copies all n descriptors per call: fine for moderate counts when portability matters.',
        '`epoll` is Linux-only: you register fds once with `epoll_ctl`, and `epoll_wait` costs O(ready), not O(registered). It is the standard for high-connection Linux servers such as nginx.',
        '`io_uring` (Linux 5.1+) is completion-based: requests and results travel through rings shared with the kernel, so many operations cost one `io_uring_enter`, or none with SQPOLL. Choose it for maximum I/O throughput (storage engines, databases); readiness-style event loops still use epoll.',
      ],
    },
  ],
};
