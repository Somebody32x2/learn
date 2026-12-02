/**
 * Exam 2 review — mixed practice covering Units 4-6.
 * Page table walks, buddy allocation, VMA/mmap, VFS path lookup,
 * page cache, pipe buffers, epoll vs select, io_uring, signal safety,
 * interrupt handler constraints, top-half vs bottom-half, and
 * virtual memory isolation.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const recapItem = (s, str, y, color = C.ink) =>
  s.text(str, { x: 80, y, size: 28, anchor: [0, 0.5], width: 820, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'review-2',
  title: 'Exam 2 review',
  goals: [
    'Walk a virtual address through a multi-level page table by hand',
    'Apply the buddy allocator split/merge algorithm',
    'Map VMA operations to mmap/munmap/mprotect calls',
    'Trace a VFS path lookup through dentries and inodes',
    'Explain page cache hits, misses, and writeback',
    'Diagram pipe buffer states and blocking behaviour',
    'Compare epoll, select, and poll scalability',
    'Describe io_uring submission and completion ring flow',
    'Identify async-signal-safe functions and signal handler constraints',
    'Distinguish interrupt top-half and bottom-half processing',
    'Explain how virtual memory provides process isolation',
  ],
  beats: [
    // ===== 1 — Orientation scene beat =================================================================
    {
      id: 'orientation',
      title: 'What this review covers',
      scene(s) {
        const title = s.text('Exam 2 Review — Units 4-6', { x: 480, y: 50, size: 36, color: C.purple, weight: 700, visible: false });
        const topics = [
          { label: 'Page tables & buddy', color: C.blue },
          { label: 'VMAs & mmap', color: C.red },
          { label: 'VFS & page cache', color: C.teal },
          { label: 'Pipes & I/O mux', color: C.orange },
          { label: 'Signals & safety', color: C.yellow },
          { label: 'Interrupts & halves', color: C.green },
        ];
        const items = topics.map((t, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 200 + col * 320;
          const y = 160 + row * 110;
          const box = s.rect(x - 130, y - 35, 260, 70, { fill: t.color, opacity: 0.15, radius: 10, visible: false });
          const lbl = s.text(t.label, { x, y, size: 26, color: t.color, weight: 600, visible: false });
          return { box, lbl };
        });
        const tip = s.text('15 practice problems — work each one before peeking at the answer.', { x: 480, y: 530, size: 22, color: C.muted, visible: false });
        return { title, items, tip };
      },
      steps: [
        {
          say: 'Welcome to the Exam 2 review. We have fifteen practice problems covering Units 4 through 6 — memory management, filesystems and I/O, signals, and interrupts.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const item of o.items) {
              await s.all(item.box.fadeIn(), item.lbl.fadeIn());
            }
          },
        },
        {
          say: 'Same rules as before: treat every problem like an exam question. Try it yourself before you check the solution. Let\'s go.',
          do: (s, o) => o.tip.fadeIn(),
        },
      ],
    },

    // ===== 2 — Page table walk workout ================================================================
    {
      id: 'review-page-walk',
      kind: 'workout',
      title: 'Page table walk',
      say: 'Walk this virtual address through a four-level AArch64 page table. Show each index.',
      prompt: 'AArch64 uses 4 KiB pages and a 48-bit virtual address space with 4 levels (L0–L3). Each level indexes 9 bits.\n\nGiven virtual address `0x0000_7F40_0021_B000`:\n\n1. What are the 9-bit indices for levels L0, L1, L2, and L3?\n2. The L3 entry contains PFN `0x1A3F0`. What is the final physical address?\n3. If the L2 entry has the Access Flag clear, what happens on the first access?',
      answer: { type: 'proof' },
      hints: [
        'Bits [47:39] = L0, [38:30] = L1, [29:21] = L2, [20:12] = L3. The bottom 12 bits are the page offset.',
        'Convert 0x7F4000_21B000 to binary and slice out each 9-bit field.',
        'A clear Access Flag triggers a page fault so the kernel can set it and update usage statistics.',
      ],
      solution: [
        'VA = `0x0000_7F40_0021_B000`. Bits [47:12] = `0x7F400021B`, offset = `0x000`.',
        '**L0** [47:39] = `0x0FE` (254). **L1** [38:30] = `0x100` (256). **L2** [29:21] = `0x001` (1). **L3** [20:12] = `0x01B` (27).',
        '**Physical address** = PFN `0x1A3F0` shifted left by 12 + offset = `0x1A3F0_000` + `0x000` = `0x0001_A3F0_0000`.',
        '**Access Flag** clear → the hardware raises an Access Flag fault. The kernel\'s fault handler sets the flag in the PTE and returns. The original instruction retries transparently.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Correctly extracts all four 9-bit indices from the VA.',
        'Computes the physical address from PFN + offset.',
        'Explains the access flag fault mechanism.',
      ],
    },

    // ===== 3 — Buddy allocation blanks ================================================================
    {
      id: 'review-buddy-alloc',
      kind: 'blanks',
      title: 'Buddy allocator',
      say: 'Fill in the blanks about the buddy allocator. Think about powers of two.',
      prompt: 'Complete the statements about the Linux buddy allocator.',
      lines: [
        ['\\text{The buddy allocator manages memory in blocks of }', { id: 'unit', chips: ['$2^n$ pages', 'bytes', 'slabs', 'cache lines'], answer: '$2^n$ pages', hint: 'Each free list holds blocks of a specific power-of-two page count.' }, '.'],
        ['\\text{To satisfy a 3-page request, the allocator rounds up to }', { id: 'round', chips: ['4 pages (order 2)', '3 pages (order 1.58)', '8 pages (order 3)'], answer: '4 pages (order 2)', hint: 'The smallest power of two ≥ 3 is 4.' }, '.'],
        ['\\text{When two adjacent order-}n\\text{ buddies are both free, they }', { id: 'merge', chips: ['merge into order $n{+}1$', 'stay separate', 'get moved to the slab cache'], answer: 'merge into order $n{+}1$', hint: 'Coalescing reduces external fragmentation.' }, '.'],
        ['\\text{The maximum order on most Linux systems is }', { id: 'max', chips: ['10 (4 MiB)', '20 (4 GiB)', '5 (128 KiB)'], answer: '10 (4 MiB)', hint: 'MAX_ORDER is typically 11, so the highest order is 10, meaning 1024 pages = 4 MiB.' }, '.'],
      ],
      solution: [
        'The buddy allocator tracks free blocks on per-order free lists: order 0 (1 page), order 1 (2 pages), … order 10 (1024 pages = 4 MiB).',
        'A 3-page request rounds up to order 2 (4 pages). The extra page is internal fragmentation.',
        'When freed, a block checks whether its buddy (the adjacent block at the same order) is also free. If so, they merge into a single order-$(n{+}1)$ block. This continues recursively.',
        'MAX_ORDER is 11 by default, meaning order 0 through 10. The largest single allocation is $2^{10}$ = 1024 pages = 4 MiB.',
      ],
    },

    // ===== 4 — VMA/mmap try ===========================================================================
    {
      id: 'review-vma-mmap',
      kind: 'try',
      title: 'VMA and mmap',
      say: 'Think about what `mmap`{mmap} does to the process\'s virtual memory area list.',
      prompt: 'A process calls:\n```\nmmap(NULL, 8192, PROT_READ | PROT_WRITE,\n     MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);\n```\nWhich statement is TRUE immediately after the call returns?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Two physical pages are allocated and zeroed.', why: 'Physical pages are not allocated until the process actually touches the memory. This is demand paging.' },
        { id: 'b', label: 'The kernel writes zeros to the returned address range.', why: 'No physical memory is mapped yet. Zeros appear on first access via the zero-page copy-on-write mechanism.' },
        { id: 'c', label: 'A new VMA is inserted into the mm_struct, but no physical pages are allocated yet.', why: 'Correct. mmap only creates the VMA (virtual memory area) describing the mapping. Physical frames are allocated on demand when the process first reads or writes the pages.' },
        { id: 'd', label: 'The pages are added to the page cache.', why: 'Anonymous mappings are not backed by a file, so they are not in the page cache. Only file-backed mappings go through the page cache.' },
      ],
      hint: 'Linux uses demand paging. mmap sets up the virtual mapping but defers physical allocation until the first page fault.',
      solution: [
        '`mmap` creates a VMA — a range entry in the process\'s `mm_struct` red-black tree and linked list. No physical frames are allocated.',
        'On first access, the CPU faults because the PTE is empty. The kernel\'s fault handler allocates a zeroed page (for anonymous mappings) and fills in the PTE.',
        'MAP_ANONYMOUS mappings are not in the page cache. File-backed mappings (`MAP_SHARED` or `MAP_PRIVATE` with an fd) go through the page cache.',
      ],
    },

    // ===== 5 — VFS path lookup workout ================================================================
    {
      id: 'review-vfs-lookup',
      kind: 'workout',
      title: 'VFS path lookup',
      say: 'Trace the kernel\'s path through the VFS layer. Think about dentries and inodes at each step.',
      prompt: 'A process calls `open("/home/alice/notes.txt", O_RDONLY)`. Walk through the VFS path lookup:\n\n1. Where does the lookup start, and how does the kernel resolve each component?\n2. What happens at the dentry cache (dcache) for each component?\n3. After the last component is resolved, what structures are allocated for the open file?',
      answer: { type: 'proof' },
      hints: [
        'The path starts with "/" so the lookup begins at the root dentry of the process\'s mount namespace.',
        'For each component (home, alice, notes.txt), the kernel checks the dcache first. A miss calls the filesystem\'s lookup method.',
        'An open file results in a struct file, linked to the dentry and inode.',
      ],
      solution: [
        '**1.** The leading "/" means the lookup starts at `current->fs->root` — the root dentry. The kernel splits the path into components: "home", "alice", "notes.txt" and resolves each one left to right.',
        '**2.** For each component, the kernel calls `d_lookup()` to check the dcache. On a **hit**, it gets the child dentry immediately. On a **miss**, it calls the parent inode\'s `i_op->lookup()` method, which reads the directory from disk, allocates a new dentry, and inserts it into the dcache.',
        '**3.** After resolving "notes.txt" to its dentry and inode, the kernel allocates a `struct file`, sets `f_dentry` and `f_inode`, assigns a file descriptor in the process\'s `fdtable`, and calls the filesystem\'s `open` method (if any). The fd is returned to userspace.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Identifies the root dentry as the starting point for an absolute path.',
        'Describes the dcache lookup and fallback to the filesystem\'s lookup method.',
        'Names struct file, dentry, inode, and fd table as the resulting structures.',
      ],
    },

    // ===== 6 — Page cache try =========================================================================
    {
      id: 'review-page-cache',
      kind: 'try',
      title: 'Page cache',
      say: 'The page cache sits between the VFS and the block layer. Think about what happens on a read.',
      prompt: 'A process calls `read(fd, buf, 4096)` on a file. The page containing the requested offset is NOT in the page cache. What sequence of events occurs?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'The kernel returns -EAGAIN and the process must retry.', why: 'read() on a regular file blocks, not returns EAGAIN. EAGAIN is for non-blocking I/O on sockets and pipes.' },
        { id: 'b', label: 'The kernel allocates a page, submits a block I/O request, sleeps the process, and copies data to userspace when I/O completes.', why: 'Correct. The kernel allocates a page frame, adds it to the page cache for that file+offset, submits a read to the block layer, and puts the process to sleep. When the I/O completes, the process wakes, and the kernel copies from the page cache page into the userspace buffer.' },
        { id: 'c', label: 'The kernel maps the disk block directly into the process\'s address space.', why: 'Regular read() copies data into the user buffer via the page cache. Direct mapping happens with mmap, not read.' },
        { id: 'd', label: 'The kernel bypasses the page cache and reads directly from disk into the user buffer.', why: 'Only O_DIRECT bypasses the page cache. Normal reads always go through it.' },
      ],
      hint: 'The page cache is a read-through cache. On a miss, the kernel must fetch the data from disk and populate the cache.',
      solution: [
        'On a page cache miss, the kernel: (1) allocates a free page frame, (2) adds it to the page cache indexed by (inode, offset), (3) submits a bio request to the block layer, (4) puts the process in `TASK_INTERRUPTIBLE` sleep.',
        'When the block layer completes the I/O, it marks the page uptodate and wakes the process. The kernel then `copy_to_user()`s from the page cache page into the user buffer.',
        'The page stays in the cache for future reads. The kernel uses readahead to pre-fetch subsequent pages and avoid future misses.',
      ],
    },

    // ===== 7 — Pipe buffer state blanks ===============================================================
    {
      id: 'review-pipe-buffer',
      kind: 'blanks',
      title: 'Pipe buffer state',
      say: 'Think about what happens at each end of a pipe when the buffer fills or empties.',
      prompt: 'Complete the statements about pipe buffer behaviour.',
      lines: [
        ['\\text{The default pipe buffer capacity on Linux is }', { id: 'cap', chips: ['64 KiB', '4 KiB', '1 MiB', '16 KiB'], answer: '64 KiB', hint: 'It is 16 pages of 4 KiB each.' }, '.'],
        ['\\text{A write to a full pipe }', { id: 'full', chips: ['blocks the writer', 'returns -ENOSPC', 'overwrites old data', 'drops the data'], answer: 'blocks the writer', hint: 'The kernel puts the writer to sleep until a reader drains some data.' }, '.'],
        ['\\text{A read from an empty pipe blocks unless }', { id: 'empty', chips: ['all write ends are closed', 'the reader uses poll', 'the buffer is resized'], answer: 'all write ends are closed', hint: 'When no writer can send more data, the read returns 0 (EOF).' }, '.'],
        ['\\text{The SIGPIPE signal is sent when a process writes to a pipe whose }', { id: 'sig', chips: ['read end is closed', 'write end is closed', 'buffer is full'], answer: 'read end is closed', hint: 'No reader means the data has nowhere to go.' }, '.'],
      ],
      solution: [
        'The default pipe capacity is 64 KiB (16 × 4 KiB pages). It can be changed with `fcntl(F_SETPIPE_SZ)`.',
        'A write to a full pipe blocks the writer in `TASK_INTERRUPTIBLE` sleep until the reader consumes data, freeing buffer space.',
        'A read from an empty pipe blocks unless all write-end file descriptors are closed. When the last write end closes, `read()` returns 0 (EOF).',
        'Writing to a pipe with no readers sends SIGPIPE to the writer (default action: terminate). The write also returns -EPIPE if SIGPIPE is ignored.',
      ],
    },

    // ===== 8 — epoll vs select try ====================================================================
    {
      id: 'review-epoll-select',
      kind: 'try',
      title: 'epoll vs select',
      say: 'Think about how each API scales as the number of file descriptors grows.',
      prompt: 'A server monitors 10,000 TCP connections but only ~20 are active at any moment. Which statement best explains why `epoll` outperforms `select` here?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: 'epoll returns only the ready fds, so the server processes O(active) instead of scanning O(total).', why: 'Correct. select returns a modified bitmask of all fds — the application must scan all 10,000 bits each time. epoll_wait returns only the ~20 ready fds directly.' },
        { id: 'b', label: 'epoll uses less kernel memory per fd.', why: 'epoll actually uses more memory per fd (it maintains an rbtree and a ready list). The advantage is in the per-call overhead, not memory.' },
        { id: 'c', label: 'epoll avoids system calls entirely using shared memory.', why: 'epoll_wait is a system call. io_uring uses shared memory rings, not epoll.' },
        { id: 'd', label: 'select is limited to 1024 fds and cannot handle 10,000.', why: 'FD_SETSIZE defaults to 1024, but that is a practical limitation, not the core reason epoll is faster. poll removes that limit and still scales poorly.' },
      ],
      hint: 'Consider what the kernel copies to userspace on each call and what the application must scan.',
      solution: [
        '`select` and `poll` copy the entire fd set into the kernel on each call, the kernel scans all of them, and the application must scan the returned set. Cost: O(total) per call.',
        '`epoll` registers fds once (`epoll_ctl`). The kernel maintains a ready list updated by I/O completion callbacks. `epoll_wait` returns only the ready entries. Cost: O(active) per call.',
        'With 10,000 connections but only 20 active, epoll does ~20 units of work while select does ~10,000. The difference is dramatic.',
      ],
    },

    // ===== 9 — io_uring flow blanks ===================================================================
    {
      id: 'review-io-uring',
      kind: 'blanks',
      title: 'io_uring flow',
      say: 'Fill in the io_uring submission and completion flow. Think about the two shared-memory rings.',
      prompt: 'Complete the io_uring operation flow.',
      lines: [
        ['\\text{The application places requests on the }', { id: 'sq', chips: ['submission queue (SQ)', 'completion queue (CQ)', 'ready queue'], answer: 'submission queue (SQ)', hint: 'SQ = what you ask the kernel to do.' }, '.'],
        ['\\text{The kernel posts results on the }', { id: 'cq', chips: ['completion queue (CQ)', 'submission queue (SQ)', 'wait queue'], answer: 'completion queue (CQ)', hint: 'CQ = what the kernel finished.' }, '.'],
        ['\\text{Both rings live in memory shared between user and kernel, avoiding }', { id: 'avoid', chips: ['copy overhead per I/O', 'page faults', 'context switches entirely'], answer: 'copy overhead per I/O', hint: 'The rings are mmap\'d, so no copy_from_user/copy_to_user per operation.' }, '.'],
        ['\\text{To submit without a syscall, the application uses }', { id: 'poll', chips: ['`IORING_SETUP_SQPOLL`', '`IORING_SETUP_IOPOLL`', '`O_DIRECT`'], answer: '`IORING_SETUP_SQPOLL`', hint: 'A kernel thread polls the SQ, so the app never needs io_uring_enter for submission.' }, '.'],
      ],
      solution: [
        'The app writes SQEs (submission queue entries) describing I/O operations into the submission ring, then calls `io_uring_enter()` (or relies on SQPOLL).',
        'The kernel processes SQEs, performs the I/O, and writes CQEs (completion queue entries) with the result into the completion ring.',
        'Both rings are in shared memory (`mmap`\'d at setup). This avoids `copy_from_user` / `copy_to_user` on every I/O, unlike `read`/`write` syscalls.',
        'With `IORING_SETUP_SQPOLL`, a kernel thread continuously polls the SQ. The app can submit I/O by just writing to shared memory — zero syscalls in the fast path.',
      ],
    },

    // ===== 10 — Signal safety workout =================================================================
    {
      id: 'review-signal-safety',
      kind: 'workout',
      title: 'Signal safety',
      say: 'Signal handlers interrupt normal execution at arbitrary points. Think about what can go wrong.',
      prompt: 'A program installs a signal handler for SIGUSR1 that calls `printf("got signal\\n")`. The main thread is in the middle of its own `printf` call when SIGUSR1 arrives.\n\n1. What can go wrong?\n2. Name three functions that ARE async-signal-safe and can be used in signal handlers.\n3. What is the recommended pattern for a signal handler that needs to communicate with the main program?',
      answer: { type: 'proof' },
      hints: [
        '`printf` uses an internal buffer with a lock. What happens if the handler calls printf while the lock is held?',
        'Look up the POSIX async-signal-safe function list. `write()` is on it; `printf()` is not.',
        'The classic pattern involves a volatile sig_atomic_t flag or writing a byte to a pipe / self-pipe.',
      ],
      solution: [
        '**1.** `printf` holds an internal lock on the stdio buffer. If the handler calls `printf` while the main thread already holds that lock, it **deadlocks** (self-deadlock on a non-recursive mutex) or corrupts the buffer.',
        '**2.** Async-signal-safe functions include: `write()`, `_exit()`, `signal()`, `read()`, `open()`, `close()`, `fork()`, `execve()`. These are guaranteed safe because they do not use global mutable state with locks.',
        '**3.** The recommended pattern: the handler sets a `volatile sig_atomic_t` flag, and the main loop checks it. For integration with `poll`/`epoll`, use the **self-pipe trick**: the handler writes one byte to a pipe; the main loop monitors the read end. Linux also offers `signalfd()` and `epoll` with `EPOLLET` for the same purpose.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Identifies deadlock or buffer corruption from non-reentrant printf.',
        'Names at least two async-signal-safe functions.',
        'Describes sig_atomic_t flag or self-pipe as the communication pattern.',
      ],
    },

    // ===== 11 — Interrupt handler constraints try =====================================================
    {
      id: 'review-irq-constraints',
      kind: 'try',
      title: 'Interrupt handler constraints',
      say: 'Interrupt handlers run in a special context with tight restrictions. What can they NOT do?',
      prompt: 'Which of the following is ALLOWED inside a hardware interrupt handler (top half)?',
      answer: { type: 'choice', value: 'd' },
      choices: [
        { id: 'a', label: 'Call `kmalloc(GFP_KERNEL)`', why: 'GFP_KERNEL allows sleeping to reclaim memory. Sleeping is forbidden in interrupt context. Use GFP_ATOMIC instead.' },
        { id: 'b', label: 'Acquire a mutex', why: 'Mutexes may sleep when contended. Interrupt handlers cannot sleep.' },
        { id: 'c', label: 'Call `copy_to_user()`', why: 'copy_to_user accesses user-space memory, which may fault and sleep. Interrupt handlers have no user process context.' },
        { id: 'd', label: 'Call `spin_lock()` on a lock not held by this CPU', why: 'Correct. Spinlocks busy-wait and never sleep, so they are safe in interrupt context — provided the lock is not already held on this CPU (which would deadlock). Use spin_lock, not spin_lock_irqsave, only if no other interrupt handler uses the same lock.' },
      ],
      hint: 'The key constraint: interrupt handlers CANNOT sleep. Which of these operations might sleep?',
      solution: [
        'Interrupt handlers run with preemption disabled and no process context. They must not sleep, block, or access user memory.',
        '`kmalloc(GFP_KERNEL)` can sleep → forbidden. Use `GFP_ATOMIC`.',
        'Mutex acquisition can sleep → forbidden. Use spinlocks.',
        '`copy_to_user` can page-fault → forbidden. Buffer data in kernel memory.',
        '`spin_lock()` busy-waits and never sleeps → **allowed**, as long as the lock is not already held on this CPU.',
      ],
    },

    // ===== 12 — Top-half vs bottom-half try ===========================================================
    {
      id: 'review-top-bottom-half',
      kind: 'try',
      title: 'Top-half vs bottom-half',
      say: 'The kernel splits interrupt processing into two parts. Think about why.',
      prompt: 'A network card raises an interrupt. The kernel needs to: (A) acknowledge the hardware and copy the packet from the NIC ring buffer, and (B) run the TCP/IP protocol stack to deliver data to a socket. Which work goes where?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Both A and B in the top half.', why: 'Running the full TCP/IP stack in the top half would keep interrupts disabled too long, causing latency spikes and missed interrupts.' },
        { id: 'b', label: 'A in the top half; B in the bottom half (softirq/NAPI).', why: 'Correct. The top half does the minimum: ack the hardware and grab the packet. The heavy protocol processing is deferred to a softirq (NET_RX_SOFTIRQ) or NAPI poll, which runs with interrupts re-enabled.' },
        { id: 'c', label: 'Both A and B in the bottom half.', why: 'You must acknowledge the hardware promptly in the top half. Deferring everything could cause the NIC to overflow its ring buffer.' },
        { id: 'd', label: 'A in the bottom half; B in the top half.', why: 'This is backwards. Hardware acknowledgment must come first (top half); protocol processing is the deferrable part.' },
      ],
      hint: 'The top half should be as short as possible. Only time-critical work (hardware ack, data grab) belongs there.',
      solution: [
        '**Top half** (hardirq): acknowledge the interrupt, copy/DMA the packet from the NIC, schedule the bottom half. Runs with interrupts disabled on this CPU — must be fast.',
        '**Bottom half** (softirq / NAPI poll): run the protocol stack (IP, TCP), deliver data to socket buffers, wake processes. Runs with interrupts enabled, so it does not block other devices.',
        'Linux networking uses NAPI: the top half disables further NIC interrupts and schedules a poll. The softirq polls the NIC for packets in a batch, re-enabling interrupts when done.',
      ],
    },

    // ===== 13 — Recap scene beat (midpoint) ===========================================================
    {
      id: 'midpoint-recap',
      title: 'Quick check — halfway there',
      scene(s) {
        const title = s.text('Halfway there', { x: 480, y: 50, size: 36, color: C.purple, weight: 700, visible: false });
        const items = [
          recapItem(s, '• Page walk: split the VA into 9-bit indices, walk L0→L3, add offset.', 140, C.blue),
          recapItem(s, '• Buddy: power-of-two pages, split on alloc, merge buddies on free.', 200, C.blue),
          recapItem(s, '• mmap creates a VMA; physical pages come later via demand paging.', 260, C.red),
          recapItem(s, '• VFS: dcache lookup per component → inode → struct file → fd.', 320, C.teal),
          recapItem(s, '• Page cache: read-through cache; miss → block I/O → sleep → wake.', 380, C.teal),
          recapItem(s, '• Pipes: 64 KiB buffer, writer blocks if full, SIGPIPE if no reader.', 440, C.orange),
        ];
        const tip = s.text('Six more to go. Keep it up.', { x: 480, y: 530, size: 22, color: C.muted, visible: false });
        return { title, items, tip };
      },
      steps: [
        {
          say: 'Halfway through. Let\'s do a quick recap of the first six problems before we continue.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const item of o.items) {
              await item.fadeIn({ shift: [-16, 0] });
            }
          },
        },
        {
          say: 'Six more problems to go, covering I/O multiplexing, io_uring, signals, interrupts, and virtual memory isolation. Let\'s keep going.',
          do: (s, o) => o.tip.fadeIn(),
        },
      ],
    },

    // ===== 14 — epoll edge-trigger try ================================================================
    {
      id: 'review-epoll-edge',
      kind: 'try',
      title: 'epoll edge vs level trigger',
      say: 'Edge-triggered and level-triggered behave very differently when you don\'t drain the buffer.',
      prompt: '100 bytes arrive on a socket monitored by `epoll` in **edge-triggered** mode (`EPOLLET`). The application reads 60 bytes and calls `epoll_wait` again. What happens?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'epoll_wait returns immediately because 40 bytes remain.', why: 'That would be level-triggered behaviour. Edge-triggered only fires on new events.' },
        { id: 'b', label: 'epoll_wait returns an error because the buffer was not fully drained.', why: 'There is no error — epoll_wait simply blocks. The data is still there, waiting to be read.' },
        { id: 'c', label: 'epoll_wait blocks until new data arrives, even though 40 bytes remain unread.', why: 'Correct. Edge-triggered mode fires only when the state changes (new data arrives). Since no new data arrived, the remaining 40 bytes do not trigger another event. The app must drain the buffer completely in edge-triggered mode.' },
        { id: 'd', label: 'The kernel discards the remaining 40 bytes.', why: 'The kernel never discards data. The bytes remain in the socket buffer, ready to be read.' },
      ],
      hint: 'Edge-triggered means "fire once per state transition." If you don\'t read everything, you won\'t get another notification until the next transition.',
      solution: [
        'Edge-triggered (`EPOLLET`) fires once per state transition — when new data arrives. The remaining 40 bytes do not cause a new transition.',
        'The application must read in a loop until `read()` returns `EAGAIN` to fully drain the buffer. Otherwise, data sits unprocessed.',
        'Level-triggered (default) would return immediately because the fd is still readable. Edge-triggered requires careful non-blocking drain loops.',
      ],
    },

    // ===== 15 — Explain virtual memory isolation ======================================================
    {
      id: 'review-explain-vm-isolation',
      kind: 'explain',
      title: 'Virtual memory isolation',
      say: 'Explain how virtual memory isolates processes from each other. Hit every layer of the mechanism.',
      prompt: 'Explain how virtual memory provides process isolation: what hardware and software mechanisms work together, and what an attacker in one process would need to bypass to read another process\'s memory.',
      points: [
        'Each process has its own page table (pointed to by TTBR0_EL1 on AArch64, CR3 on x86). The MMU translates virtual addresses using that process\'s page table, so the same VA in two processes maps to different physical frames.',
        'The kernel switches page tables on every context switch. After the switch, the old process\'s physical pages are simply not mapped — there are no PTEs pointing to them.',
        'Permission bits in each PTE enforce read/write/execute and user/kernel access. EL0 code cannot access pages marked kernel-only, and cannot write to read-only pages.',
        'The kernel mediates all sharing explicitly: shared memory segments (shmget/mmap MAP_SHARED) create controlled mappings. Without the kernel\'s cooperation, one process cannot name or reach another\'s physical frames.',
        'An attacker would need to: (a) find a kernel vulnerability to modify page tables or read physical memory directly (e.g., /dev/mem, which is restricted), or (b) exploit a side-channel like Spectre to leak data across the isolation boundary.',
      ],
    },

    // ===== 16 — Self-pipe trick try ===================================================================
    {
      id: 'review-self-pipe',
      kind: 'try',
      title: 'Self-pipe trick',
      say: 'The self-pipe trick solves a race condition. Think about what can go wrong between checking a flag and calling `select`{select}.',
      prompt: 'Why is the self-pipe trick necessary? What race condition does it solve?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: 'A signal can arrive between checking a flag and entering select/poll, causing the program to block and miss the signal.', why: 'Correct. If the signal arrives after the flag check but before select(), the program sleeps indefinitely because select won\'t be interrupted (the signal was already delivered). The self-pipe makes the signal visible as a readable fd.' },
        { id: 'b', label: 'Signals cannot interrupt select() at all, so a pipe is the only way.', why: 'Signals can interrupt select() (it returns EINTR). The problem is the window between checking the flag and calling select.' },
        { id: 'c', label: 'The pipe is needed because signal handlers cannot set global variables.', why: 'Signal handlers can set volatile sig_atomic_t variables. The pipe solves a timing issue, not a data-access issue.' },
        { id: 'd', label: 'It prevents SIGPIPE from killing the process.', why: 'SIGPIPE is unrelated. The self-pipe trick is about integrating signal delivery with an event loop.' },
      ],
      hint: 'Consider the TOCTOU gap: check flag → (signal arrives here) → select blocks forever.',
      solution: [
        'The race: (1) the program checks `got_signal` — it is false. (2) A signal arrives, the handler sets `got_signal = 1`. (3) The program calls `select()`, which blocks because it already checked the flag.',
        'The self-pipe trick: create a pipe, make both ends non-blocking. The signal handler writes one byte. The read end is added to the select/poll/epoll set.',
        'Now, if a signal arrives during step (2), the pipe becomes readable, and `select()` returns immediately. Linux also provides `pselect` and `signalfd` as cleaner alternatives.',
      ],
    },

    // ===== 17 — mprotect try =========================================================================
    {
      id: 'review-mprotect',
      kind: 'try',
      title: 'mprotect and page faults',
      say: 'Think about what happens at the hardware level when you change page permissions.',
      prompt: 'A process calls `mprotect(addr, 4096, PROT_READ)` on a page that was previously `PROT_READ | PROT_WRITE`. Then it writes to that page. What happens?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'The write succeeds because the physical page still exists.', why: 'The physical page exists, but the PTE now marks it read-only. The MMU enforces this on every access.' },
        { id: 'b', label: 'The MMU raises a permission fault; the kernel sends SIGSEGV to the process.', why: 'Correct. mprotect updated the PTE to remove write permission. The MMU detects the write violation and traps to the kernel. The kernel sees the VMA says read-only and sends SIGSEGV (segmentation fault).' },
        { id: 'c', label: 'The write is silently dropped.', why: 'Hardware does not silently drop writes. It traps to the kernel, which must handle the fault.' },
        { id: 'd', label: 'The kernel copies the page (copy-on-write) and allows the write.', why: 'COW applies to fork\'d pages marked read-only where the VMA still permits writing. Here, the VMA itself was changed to read-only via mprotect, so COW does not apply.' },
      ],
      hint: 'mprotect changes both the VMA permissions and the PTEs. The MMU checks the PTE on every memory access.',
      solution: [
        '`mprotect` updates the VMA\'s protection flags and flushes the corresponding PTEs (or updates them to remove the write bit + TLB flush).',
        'When the process writes, the MMU checks the PTE, finds no write permission, and raises a data abort (permission fault).',
        'The kernel\'s page fault handler checks the VMA: since the VMA says `PROT_READ` only, this is a genuine violation. The kernel sends SIGSEGV with `si_code = SEGV_ACCERR` (access error, as opposed to SEGV_MAPERR for unmapped pages).',
      ],
    },

    // ===== 18 — Final recap scene beat ================================================================
    {
      id: 'recap',
      title: 'Review complete',
      scene(s) {
        const items = [
          recapItem(s, '• Page tables: 9-bit indices per level, PFN + offset → physical address.', 70, C.blue),
          recapItem(s, '• Buddy allocator: 2ⁿ-page blocks, split on alloc, merge on free.', 120, C.blue),
          recapItem(s, '• mmap creates VMAs; demand paging allocates frames on first touch.', 170, C.red),
          recapItem(s, '• VFS: dcache → inode → struct file → fd. Each component looked up in turn.', 220, C.teal),
          recapItem(s, '• Page cache: read-through, block I/O on miss, readahead for sequential.', 270, C.teal),
          recapItem(s, '• Pipes: 64 KiB, writer blocks if full, SIGPIPE if read end closed.', 320, C.orange),
          recapItem(s, '• epoll: O(active) per call; edge-triggered needs full drain loops.', 370, C.orange),
          recapItem(s, '• io_uring: SQ/CQ shared-memory rings, SQPOLL for zero-syscall I/O.', 420, C.orange),
          recapItem(s, '• Signal handlers: async-signal-safe only; self-pipe for event loops.', 470, C.yellow),
          recapItem(s, '• Interrupts: top-half acks hardware, bottom-half does heavy work.', 520, C.green),
          recapItem(s, 'Good luck on Exam 2!', 570, C.purple),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Page table walks: split the virtual address into four 9-bit indices, walk through L0 to L3, combine the PFN with the page offset.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Buddy allocator: power-of-two page blocks. Split larger blocks on allocation, merge adjacent buddies on free.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`mmap`{mmap} creates a VMA in the process\'s address space. Physical pages arrive on demand through page faults.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'VFS path lookup: check the dcache for each component, fall back to the filesystem, then allocate a struct file and assign a file descriptor.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The page cache is a read-through cache. Misses trigger block I/O and sleep. Readahead prefetches sequential pages.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Pipes: 64 kilobyte buffer. Writers block when full. `SIGPIPE`{sig pipe} fires if no reader exists.',
          do: (s, o) => o.items[5].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`epoll`{epoll} scales as O of active, not O of total. Edge-triggered mode requires draining the buffer completely.',
          do: (s, o) => o.items[6].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`io_uring`{io uring}: submission and completion queues in shared memory. SQPOLL mode eliminates syscalls on the fast path.',
          do: (s, o) => o.items[7].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Signal handlers must only call async-signal-safe functions. Use the self-pipe trick or `signalfd`{signal fd} to integrate with event loops.',
          do: (s, o) => o.items[8].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Interrupts: the top half acknowledges hardware quickly, the bottom half handles the heavy processing with interrupts re-enabled. Good luck on Exam 2!',
          do: async (s, o) => {
            await o.items[9].fadeIn({ shift: [-16, 0] });
            await o.items[10].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },
  ],
};
