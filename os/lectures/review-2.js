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
    'Map VMA operations to mmap/mprotect calls',
    'Trace a VFS path lookup through dentries and inodes',
    'Explain page cache hits, misses, and readahead',
    'Describe pipe buffer capacity and blocking behaviour',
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
        const title = s.text('Exam 2 Review — Units 4–6', { x: 480, y: 50, size: 36, color: C.purple, weight: 700, visible: false });
        const topics = [
          { label: 'Page tables & buddy', color: C.blue, fill: FILL.blue },
          { label: 'VMAs & mmap', color: C.red, fill: FILL.red },
          { label: 'VFS & page cache', color: C.teal, fill: FILL.teal },
          { label: 'Pipes & I/O mux', color: C.orange, fill: FILL.orange },
          { label: 'Signals & safety', color: C.yellow, fill: FILL.yellow },
          { label: 'Interrupts & halves', color: C.green, fill: FILL.green },
        ];
        const items = topics.map((t, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 300 + col * 360;
          const y = 185 + row * 110;
          const box = s.rect(x - 160, y - 35, 320, 70, { color: t.color, fill: t.fill, radius: 10, visible: false });
          const lbl = s.text(t.label, { x, y, size: 28, color: t.color, weight: 600, visible: false });
          return { box, lbl };
        });
        const tip = s.text('15 practice problems — work each one before peeking at the answer.', { x: 480, y: 510, size: 28, color: C.muted, visible: false });
        return { title, items, tip };
      },
      steps: [
        {
          say: 'This is the Exam 2 review: fifteen practice problems across Units 4 through 6. Here are the six topics — page tables and the buddy allocator, VMAs, the VFS and page cache, pipes and I/O multiplexing, signals, and interrupts.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const item of o.items) {
              await s.all(item.box.fadeIn(), item.lbl.fadeIn());
            }
          },
        },
        {
          say: 'Treat every problem like an exam question: work it yourself before you peek at the answer.',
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
      prompt: 'Assume a 4 KiB granule with a 48-bit VA: 4 levels (L0–L3), 9 bits each. (The 39-bit setup from the page-tables lecture starts at L1; the Pi 5 itself uses 16 KiB pages and a 47-bit VA.)\n\nGiven virtual address `0x0000_7F40_0021_B000`:\n\n1. What are the 9-bit indices for levels L0, L1, L2, and L3?\n2. The L3 entry (the page descriptor) holds PFN `0x1A3F0`. What is the final physical address?\n3. If that L3 entry has its Access Flag (AF) clear, what happens on the first access?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Bits [47:39] = L0, [38:30] = L1, [29:21] = L2, [20:12] = L3. The bottom 12 bits are the page offset.',
        'Shift the VA right by 12 to get the 36-bit page number `0x7F400021B`, write it in binary, and cut it into four 9-bit groups from the top.',
        'Without hardware AF management, touching a page whose AF is clear raises an Access Flag fault, and the kernel sets the flag.',
      ],
      solution: [
        'VA = `0x0000_7F40_0021_B000`. Bits [47:12] = `0x7F400021B`, offset (bits [11:0]) = `0x000`.',
        'In binary the page number is `011111110 100000000 000000001 000011011`, so **L0** [47:39] = `0x0FE` (254), **L1** [38:30] = `0x100` (256), **L2** [29:21] = `0x001` (1), **L3** [20:12] = `0x01B` (27).',
        '**Physical address** = (PFN `0x1A3F0` << 12) + offset = `0x1A3F_0000` + `0x000` = `0x0000_1A3F_0000`.',
        '**Access Flag** clear → without hardware AF management the MMU raises an Access Flag fault. The kernel\'s fault handler sets AF in the PTE (marks the page young) and returns, and the faulting instruction retries transparently. The kernel clears AF during reclaim to learn which pages are still in use. Cores with FEAT_HAFDBS, like the Pi 5\'s Cortex-A76, let Linux turn on hardware AF updates: the MMU sets the flag itself and no fault is taken.',
      ],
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
        ['\\text{The buddy allocator manages memory in blocks of }', { id: 'unit', chips: ['2^n\\text{ pages}', '\\text{bytes}', '\\text{slabs}', '\\text{cache lines}'], answer: '2^n\\text{ pages}', hint: 'Each free list holds blocks of a specific power-of-two page count.' }, '.'],
        ['\\text{To satisfy a 3-page request, the allocator rounds up to }', { id: 'round', chips: ['\\text{4 pages (order 2)}', '\\text{2 pages (order 1)}', '\\text{8 pages (order 3)}'], answer: '\\text{4 pages (order 2)}', hint: 'The smallest power of two ≥ 3 is 4.' }, '.'],
        ['\\text{When two adjacent order-}n\\text{ buddies are both free, they }', { id: 'merge', chips: ['\\text{merge into order }n{+}1', '\\text{stay separate}', '\\text{move to the slab cache}'], answer: '\\text{merge into order }n{+}1', hint: 'Coalescing reduces external fragmentation.' }, '.'],
        ['\\text{With 4 KiB pages, the highest order in Linux 6.12 is }', { id: 'max', chips: ['\\text{10 (4 MiB)}', '\\text{20 (4 GiB)}', '\\text{5 (128 KiB)}'], answer: '\\text{10 (4 MiB)}', hint: 'MAX_PAGE_ORDER is 10 and is inclusive: 1024 pages × 4 KiB = 4 MiB.' }, '.'],
      ],
      solution: [
        'Each zone keeps one free list per order: order 0 (1 page), order 1 (2 pages), … order 10 (1024 pages = 4 MiB). Allocation takes the smallest order that fits, splitting a larger block in halves if that list is empty.',
        'A 3-page request rounds up to order 2 (4 pages). The extra page is internal fragmentation.',
        'When freed, a block checks whether its buddy (the adjacent block at the same order) is also free. If so, they merge into a single order-$(n{+}1)$ block. This continues recursively.',
        'In Linux 6.12 the constant is `MAX_PAGE_ORDER` = 10, and it is inclusive (orders 0 through 10, `NR_PAGE_ORDERS` = 11; before 6.4 the old `MAX_ORDER` was 11 and exclusive). The largest buddy block is $2^{10}$ = 1024 pages = 4 MiB.',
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
        { id: 'b', label: 'The kernel writes zeros to the returned address range.', why: 'The kernel doesn\'t touch the range: no frames are mapped yet. A first read maps the shared zero page; a first write allocates a fresh zeroed page.' },
        { id: 'c', label: 'The mm_struct gains a VMA covering the range, but no physical pages are allocated yet.', why: 'Correct. mmap only creates the VMA (virtual memory area) describing the mapping. Physical frames are allocated on demand when the process first reads or writes the pages.' },
        { id: 'd', label: 'The pages are added to the page cache.', why: 'Anonymous mappings are not backed by a file, so they are not in the page cache. Only file-backed mappings go through the page cache.' },
      ],
      hint: 'Linux uses demand paging. mmap sets up the virtual mapping but defers physical allocation until the first page fault.',
      solution: [
        '`mmap` records a VMA — a range entry in the process\'s `mm_struct` (since Linux 6.1 kept in a maple tree), possibly merged with an adjacent compatible VMA. No physical frames are allocated.',
        'On first access the MMU faults because there is no PTE. For an anonymous mapping the fault handler maps the shared zero page on a read, or allocates a zeroed page on a write, and fills in the PTE.',
        'MAP_ANONYMOUS mappings are not in the page cache. File-backed mappings (`MAP_SHARED` or `MAP_PRIVATE` with an fd) go through the page cache.',
      ],
    },

    // ===== 5 — VFS path lookup workout ================================================================
    {
      id: 'review-vfs-lookup',
      kind: 'workout',
      title: 'VFS path lookup',
      say: 'Trace the kernel\'s path through the VFS layer. Think about dentries and inodes at each step.',
      prompt: 'A process calls `open("/home/alice/notes.txt", O_RDONLY)`. Walk through the VFS path lookup:\n\n1. Where does the lookup start, and how does the kernel resolve each component?\n2. What happens at the dentry cache (dcache) for each component?\n3. What structures tie the open file to the process?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'The path starts with "/", so the lookup begins at the process\'s root directory, `current->fs->root` (what `chroot` changes).',
        'For each component (home, alice, notes.txt), the kernel checks the dcache first. A miss calls the filesystem\'s lookup method.',
        'An open file results in a struct file, linked to the dentry and inode.',
      ],
      solution: [
        '**1.** The leading "/" means the lookup starts at `current->fs->root`, the process\'s root (a mount + dentry pair). The kernel resolves the components "home", "alice", "notes.txt" left to right, checking search (execute) permission on each directory and crossing into any filesystem mounted there.',
        '**2.** For each component the kernel first searches the dcache (`lookup_fast`, lock-free under RCU). On a **hit** it has the child dentry immediately. On a **miss** it calls the parent inode\'s `i_op->lookup()`, which reads the directory (through the page cache) and adds a new dentry to the dcache — a negative one if the name doesn\'t exist.',
        '**3.** Before the walk the kernel reserves a free fd and allocates an empty `struct file`; once "notes.txt" resolves it fills in `f_path`, `f_inode`, `f_op` (`f_pos` = 0), calls the filesystem\'s `open` method, then `fd_install` publishes it in the fd table and the fd is returned.',
      ],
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
        'On a page cache miss, the kernel: (1) allocates a locked page (folio), (2) inserts it into the file\'s page cache (`address_space`, indexed by file offset), (3) asks the filesystem to read it, which submits a bio to the block layer, (4) sleeps (a killable wait) until the folio is unlocked.',
        'When the I/O completes, the page is marked uptodate and unlocked, which wakes the process. The kernel then copies from the page cache page into the user buffer (`copy_to_user`).',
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
        ['\\text{With 4 KiB pages, the default pipe capacity on Linux is }', { id: 'cap', chips: ['\\text{64 KiB}', '\\text{4 KiB}', '\\text{1 MiB}', '\\text{16 KiB}'], answer: '\\text{64 KiB}', hint: 'It is 16 pages of 4 KiB each.' }, '.'],
        ['\\text{A write to a full pipe }', { id: 'full', chips: ['\\text{blocks the writer}', '\\text{fails with ENOSPC}', '\\text{overwrites old data}', '\\text{drops the data}'], answer: '\\text{blocks the writer}', hint: 'The kernel puts the writer to sleep until a reader drains some data.' }, '.'],
        ['\\text{A read from an empty pipe blocks unless }', { id: 'empty', chips: ['\\text{all write ends are closed}', '\\text{the reader uses poll}', '\\text{the buffer is resized}'], answer: '\\text{all write ends are closed}', hint: 'When no writer can send more data, the read returns 0 (EOF).' }, '.'],
        ['\\text{The SIGPIPE signal is sent when a process writes to a pipe whose }', { id: 'sig', chips: ['\\text{read ends are all closed}', '\\text{write end is closed}', '\\text{buffer is full}'], answer: '\\text{read ends are all closed}', hint: 'No reader means the data has nowhere to go.' }, '.'],
      ],
      solution: [
        'The default pipe capacity is 16 pages, which is 64 KiB with 4 KiB pages (a 16 KiB-page kernel gets 256 KiB). It can be changed with `fcntl(F_SETPIPE_SZ)`.',
        'A blocking write to a full pipe puts the writer to sleep until a reader consumes data and frees buffer space. With `O_NONBLOCK` it fails with `EAGAIN` instead.',
        'A read from an empty pipe blocks unless all write-end file descriptors are closed. When the last write end closes, `read()` returns 0 (EOF).',
        'Writing to a pipe with no readers sends SIGPIPE to the writer (default action: terminate). If SIGPIPE is ignored or caught, `write()` fails with `errno` = `EPIPE`.',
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
        { id: 'a', label: 'epoll returns only the ready fds, so the server processes O(active) instead of scanning O(total).', why: 'Correct. select/poll hand back the whole set, so the app must scan all 10,000 entries each time. epoll_wait returns only the ~20 ready fds directly.' },
        { id: 'b', label: 'epoll uses less kernel memory per fd.', why: 'epoll actually uses more memory per fd (it maintains an rbtree and a ready list). The advantage is in the per-call overhead, not memory.' },
        { id: 'c', label: 'epoll avoids system calls entirely using shared memory.', why: 'epoll_wait is a system call. io_uring uses shared memory rings, not epoll.' },
        { id: 'd', label: 'select is limited to 1024 fds and cannot handle 10,000.', why: 'glibc\'s fd_set is fixed at 1024 bits (FD_SETSIZE), so select really can\'t take these fds, but that\'s a capacity limit, not a speed one: poll has no such limit and still scales O(total).' },
      ],
      hint: 'Consider what the kernel copies to userspace on each call and what the application must scan.',
      solution: [
        '`select` and `poll` copy the entire fd set into the kernel on each call, the kernel scans all of them, and the application must scan the returned set. Cost: O(total) per call.',
        '`epoll` registers fds once (`epoll_ctl`). The kernel keeps a ready list that each fd\'s wakeup callback (`ep_poll_callback`) appends to. `epoll_wait` returns only the ready entries. Cost: O(active) per call.',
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
        ['\\text{The application places requests on the }', { id: 'sq', chips: ['\\text{submission queue (SQ)}', '\\text{completion queue (CQ)}', '\\text{ready queue}'], answer: '\\text{submission queue (SQ)}', hint: 'SQ = what you ask the kernel to do.' }, '.'],
        ['\\text{The kernel posts results on the }', { id: 'cq', chips: ['\\text{completion queue (CQ)}', '\\text{submission queue (SQ)}', '\\text{wait queue}'], answer: '\\text{completion queue (CQ)}', hint: 'CQ = what the kernel finished.' }, '.'],
        ['\\text{Both rings live in memory shared by user and kernel, avoiding }', { id: 'avoid', chips: ['\\text{a syscall for every I/O}', '\\text{all data copying}', '\\text{page faults}'], answer: '\\text{a syscall for every I/O}', hint: 'Many SQEs can be queued and then submitted, and many CQEs reaped, with one io_uring_enter call.' }, '.'],
        ['\\text{To submit without a syscall, the application uses }', { id: 'poll', chips: ['\\texttt{IORING\\_SETUP\\_SQPOLL}', '\\texttt{IORING\\_SETUP\\_IOPOLL}', '\\texttt{O\\_DIRECT}'], answer: '\\texttt{IORING\\_SETUP\\_SQPOLL}', hint: 'A kernel thread polls the SQ, so the app never needs io_uring_enter for submission.' }, '.'],
      ],
      solution: [
        'The app writes SQEs (submission queue entries) describing I/O operations into the submission ring, then calls `io_uring_enter()` (or relies on SQPOLL).',
        'The kernel processes SQEs, performs the I/O, and writes CQEs (completion queue entries) with the result into the completion ring.',
        'Both rings are in shared memory (`mmap`\'d at setup), so requests and results pass without being copied through syscall arguments. The app can queue many SQEs and submit them all, and reap many CQEs, with a single `io_uring_enter()` — instead of one `read`/`write` syscall per I/O.',
        'With `IORING_SETUP_SQPOLL`, a kernel thread polls the SQ, so the app submits I/O just by writing to shared memory — zero syscalls in the fast path. After `sq_thread_idle` with no work the thread sleeps, and the app must wake it with `io_uring_enter(IORING_ENTER_SQ_WAKEUP)`.',
      ],
    },

    // ===== 10 — Signal safety workout =================================================================
    {
      id: 'review-signal-safety',
      kind: 'workout',
      title: 'Signal safety',
      say: 'Signal handlers interrupt normal execution at arbitrary points. Think about what can go wrong.',
      prompt: 'A program installs a signal handler for SIGUSR1 that calls `printf("got signal\\n")`. The main thread is in the middle of its own `printf` call when SIGUSR1 arrives.\n\n1. What can go wrong?\n2. Name three functions that ARE async-signal-safe and can be used in signal handlers.\n3. What is the recommended pattern for a signal handler that needs to communicate with the main program?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        '`printf` updates a shared `FILE` buffer under a lock and may call `malloc`. What if the handler re-enters that code halfway through?',
        'Look up the POSIX async-signal-safe function list. `write()` is on it; `printf()` is not.',
        'The classic pattern involves a volatile sig_atomic_t flag or writing a byte to a pipe / self-pipe.',
      ],
      solution: [
        '**1.** `printf` is not reentrant. The handler runs on the same thread, in the middle of the main `printf`: glibc\'s stdio lock is recursive, so the handler gets in and scribbles on a half-updated `FILE` buffer (garbled or lost output). If `printf` was inside `malloc`, whose lock is not recursive, the handler\'s `printf` can **deadlock** on it.',
        '**2.** POSIX lists the async-signal-safe functions; examples: `write()`, `read()`, `_exit()`, `open()`, `close()`, `signal()`, `sigaction()`, `execve()`. They are thin system-call wrappers with no hidden locks or shared buffers. (Save and restore `errno` in the handler, since they can change it.)',
        '**3.** The recommended pattern: the handler only sets a `volatile sig_atomic_t` flag, and the main loop checks it. To wake a `poll`/`epoll` loop, use the **self-pipe trick**: the handler writes one byte to a non-blocking pipe and the loop watches the read end. Linux also offers `signalfd()`, which turns signals into a readable fd.',
      ],
      rubric: [
        'Identifies deadlock or buffer corruption from non-reentrant printf.',
        'Names at least three async-signal-safe functions (e.g. write, read, _exit).',
        'Describes sig_atomic_t flag or self-pipe as the communication pattern.',
      ],
    },

    // ===== 11 — Interrupt handler constraints try =====================================================
    {
      id: 'review-irq-constraints',
      kind: 'try',
      title: 'Interrupt handler constraints',
      say: 'Interrupt handlers run in a special context where they must never sleep. Which of these is still allowed?',
      prompt: 'Which of the following is ALLOWED inside a hardware interrupt handler (top half)?',
      answer: { type: 'choice', value: 'd' },
      choices: [
        { id: 'a', label: 'Call `kmalloc(GFP_KERNEL)`', why: 'GFP_KERNEL allows sleeping to reclaim memory. Sleeping is forbidden in interrupt context. Use GFP_ATOMIC instead.' },
        { id: 'b', label: 'Acquire a mutex', why: 'Mutexes may sleep when contended. Interrupt handlers cannot sleep.' },
        { id: 'c', label: 'Call `copy_to_user()`', why: 'copy_to_user accesses user-space memory, which may fault and sleep. Interrupt handlers have no user process context.' },
        { id: 'd', label: 'Call `spin_lock()` on a lock not held by this CPU', why: 'Correct. Spinlocks busy-wait and never sleep, so they are safe in interrupt context — provided the lock is not already held on this CPU (which would deadlock). Local interrupts are already off inside the handler, so plain spin_lock is enough there; process-context code that shares the lock must use spin_lock_irqsave.' },
      ],
      hint: 'The key constraint: interrupt handlers CANNOT sleep. Which of these operations might sleep?',
      solution: [
        'Interrupt handlers run with local interrupts disabled and no process context of their own. They must not sleep, block, or access user memory.',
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
      prompt: 'A network card raises an interrupt: packets have been DMA\'d into its receive ring. The kernel needs to: (A) acknowledge the interrupt and mask further NIC interrupts, and (B) pull the packets off the ring and run the TCP/IP stack to deliver them to sockets. Which work goes where?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Both A and B in the top half.', why: 'Running the full TCP/IP stack in the top half would keep interrupts disabled too long, causing latency spikes and missed interrupts.' },
        { id: 'b', label: 'A in the top half; B in the bottom half (softirq/NAPI).', why: 'Correct. The top half does the minimum: ack the device, mask its interrupt, schedule NAPI. The packet work is deferred to the NAPI poll in NET_RX_SOFTIRQ, which runs with interrupts enabled.' },
        { id: 'c', label: 'Both A and B in the bottom half.', why: 'The interrupt must be acknowledged and masked in the top half. Until then the device keeps asserting its line, so the CPU would be interrupted again and again before any bottom half could run.' },
        { id: 'd', label: 'A in the bottom half; B in the top half.', why: 'This is backwards. Hardware acknowledgment must come first (top half); protocol processing is the deferrable part.' },
      ],
      hint: 'The top half should be as short as possible. Only time-critical work (acknowledging and quieting the device) belongs there.',
      solution: [
        '**Top half** (hardirq): acknowledge the interrupt, mask further NIC receive interrupts, and schedule NAPI (`napi_schedule`). The packet data is already in memory — the NIC DMA\'d it. Runs with interrupts disabled on this CPU, so it must be fast.',
        '**Bottom half** (NAPI poll in NET_RX_SOFTIRQ): take a batch of packets off the receive ring, run the protocol stack (IP, TCP), queue data on socket buffers, wake waiting processes. Runs with interrupts enabled, so other devices are not held off.',
        'When the ring is empty, the poll calls `napi_complete_done` and unmasks the NIC interrupt. Under heavy load it keeps polling instead, so one interrupt covers many packets.',
      ],
    },

    // ===== 13 — Recap scene beat (midpoint) ===========================================================
    {
      id: 'midpoint-recap',
      title: 'Quick check — eleven down',
      scene(s) {
        const title = s.text('Eleven down, four to go', { x: 480, y: 60, size: 36, color: C.purple, weight: 700, visible: false });
        const lines = [
          ['• Page walk: four 9-bit indices, then PFN + offset.', C.blue],
          ['• Buddy: 2ⁿ-page blocks, split to allocate, merged on free.', C.blue],
          ['• mmap only adds a VMA; frames arrive on first touch.', C.red],
          ['• VFS: dcache per component → inode → struct file → fd.', C.teal],
          ['• Page cache miss: block I/O, sleep, then copy to user.', C.teal],
          ['• Pipes: 16-page buffer (64 KiB at 4 KiB); no reader → SIGPIPE.', C.orange],
          ['• epoll returns only ready fds; io_uring shares SQ/CQ rings.', C.orange],
          ['• Signal handlers call only async-signal-safe functions.', C.yellow],
          ['• Top halves never sleep; bottom halves do the heavy work.', C.green],
        ];
        const items = lines.map(([str, color], i) => recapItem(s, str, 125 + i * 46, color));
        const tip = s.text('Still ahead: epoll edge mode, VM isolation, self-pipe, mprotect.', { x: 480, y: 540, size: 28, color: C.muted, visible: false });
        return { title, items, tip };
      },
      steps: [
        {
          say: 'Eleven problems down. Memory first: walk the page table, round up to a buddy order, and remember that `mmap`{mmap} is lazy.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const item of o.items.slice(0, 3)) await item.fadeIn({ shift: [-16, 0] });
          },
        },
        {
          say: 'Files: the VFS walks the dcache one component at a time, a page cache miss sleeps on block I/O, and a pipe holds sixteen pages, 64 kilobytes with 4 KiB pages.',
          do: async (s, o) => {
            for (const item of o.items.slice(3, 6)) await item.fadeIn({ shift: [-16, 0] });
          },
        },
        {
          say: '`epoll`{epoll} hands back only the ready descriptors and `io_uring`{io uring} talks through shared rings. Signal handlers stay async-signal-safe, and interrupt handlers never sleep.',
          do: async (s, o) => {
            for (const item of o.items.slice(6)) await item.fadeIn({ shift: [-16, 0] });
          },
        },
        {
          say: 'Four problems to go: edge-triggered `epoll`{epoll}, virtual memory isolation, the self-pipe trick, and `mprotect`{m protect}.',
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
        'Each process has its own page table (pointed to by TTBR0_EL1 on AArch64, CR3 on x86). The MMU translates virtual addresses using that process\'s page table, so the same VA in two processes can map to different frames, and private frames appear only in their owner\'s tables.',
        'The kernel switches page tables whenever it switches to a task with a different `mm` (on AArch64 by loading TTBR0_EL1, tagged with an ASID so the TLB need not be flushed). After the switch, its private frames are not mapped in the new process\'s user (TTBR0) tables; the kernel\'s linear map covers them but is EL1-only (see the next point).',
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
        'The race: (1) the program checks `got_signal` — it is false. (2) A signal arrives, the handler sets `got_signal = 1`. (3) The program calls `select()` and blocks: the signal has already come and gone, so nothing will wake it.',
        'The self-pipe trick: create a pipe, make both ends non-blocking. The signal handler writes one byte. The read end is added to the select/poll/epoll set.',
        'Now, if the signal lands between the flag check and `select()`, the pipe is already readable, so `select()` returns immediately. `pselect`/`ppoll` (which unblock the signal atomically while waiting) and Linux\'s `signalfd` are cleaner alternatives.',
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
        { id: 'b', label: 'The MMU raises a permission fault; the kernel sends SIGSEGV to the process.', why: 'Correct. mprotect updated the PTE to remove write permission. The MMU detects the write violation and traps to the kernel. The kernel sees the VMA no longer allows writes and sends SIGSEGV (segmentation fault).' },
        { id: 'c', label: 'The write is silently dropped.', why: 'Hardware does not silently drop writes. It traps to the kernel, which must handle the fault.' },
        { id: 'd', label: 'The kernel copies the page (copy-on-write) and allows the write.', why: 'COW applies to fork\'d pages marked read-only where the VMA still permits writing. Here, the VMA itself was changed to read-only via mprotect, so COW does not apply.' },
      ],
      hint: 'mprotect changes both the VMA permissions and the PTEs. The MMU checks the PTE on every memory access.',
      solution: [
        '`mprotect` updates the VMA\'s flags (splitting the VMA if only part of it changes), rewrites the PTEs to read-only, and flushes the stale TLB entries.',
        'When the process writes, the MMU checks the PTE, finds no write permission, and raises a data abort (permission fault).',
        'The kernel\'s page fault handler checks the VMA: it lacks `VM_WRITE`, so this is a genuine violation, not copy-on-write. The kernel sends SIGSEGV with `si_code = SEGV_ACCERR` (access error, as opposed to `SEGV_MAPERR` for an address with no VMA).',
      ],
    },

    // ===== 18 — Final recap scene beat ================================================================
    {
      id: 'recap',
      title: 'Review complete',
      scene(s) {
        const lines = [
          ['• Page walk: four 9-bit indices, then PFN + offset.', C.blue],
          ['• Buddy: 2ⁿ-page blocks, split to allocate, merged on free.', C.blue],
          ['• mmap adds a VMA; demand paging fills it on first touch.', C.red],
          ['• VFS: dcache per component → inode → struct file → fd.', C.teal],
          ['• Page cache: a miss sleeps on block I/O; readahead helps.', C.teal],
          ['• Pipes: 16-page buffer (64 KiB at 4 KiB); no reader → SIGPIPE.', C.orange],
          ['• epoll: O(ready) per call; edge mode drains to EAGAIN.', C.orange],
          ['• io_uring: shared SQ/CQ rings; SQPOLL skips syscalls.', C.orange],
          ['• Signal handlers: async-signal-safe functions only.', C.yellow],
          ['• Interrupts: top half acks, bottom half does the work.', C.green],
          ['• Isolation: per-process page tables + PTE permissions.', C.red],
        ];
        const items = lines.map(([str, color], i) => recapItem(s, str, 56 + i * 43, color));
        const luck = s.text('Good luck on Exam 2!', { x: 480, y: 538, size: 32, color: C.purple, weight: 700, visible: false });
        return { items, luck };
      },
      steps: [
        {
          say: 'Page table walks: split the virtual address into four 9-bit indices, walk L0 through L3, then add the page offset to the frame address.',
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
          say: 'Pipes: a sixteen-page buffer, 64 kilobytes with 4 KiB pages. Writers block when full. `SIGPIPE`{sig pipe} fires if no reader exists.',
          do: (s, o) => o.items[5].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`epoll`{epoll} costs work proportional to the ready descriptors, not all of them. Edge-triggered mode means reading until `EAGAIN`{E again}.',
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
          say: 'Interrupts: the top half acknowledges the hardware quickly; the bottom half does the heavy processing with interrupts enabled.',
          do: (s, o) => o.items[9].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And isolation: every process gets its own page tables, and PTE permission bits turn a bad access into `SIGSEGV`{sig seg v}. Good luck on Exam 2!',
          do: async (s, o) => {
            await o.items[10].fadeIn({ shift: [-16, 0] });
            await o.luck.fadeIn();
          },
        },
      ],
    },
  ],
};
