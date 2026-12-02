/**
 * Operating Systems (WashU CSE 4202, Operating Systems Organization): the course manifest.
 * Default export in the shape fixed by lectern/CONTRACT.md: units → lectures, each lecture lazily loaded from
 * ./lectures/<id>.js. Units follow the CSE 4202 schedule: kernel fundamentals, synchronization, scheduling,
 * memory management, file systems & I/O, signals & interrupts.  Textbooks: Love's *Linux Kernel Development*
 * (LKD) and Kerrisk's *The Linux Programming Interface* (LPI); kernel version 6.12.
 * The lecture-by-lecture design (beats, problems, answers) lives in ./PLAN.md.
 */
export default {
  slug: 'os',
  title: 'Operating Systems',
  course: 'CSE 4202 · WashU',
  voice: 'am_adam',
  blurb:
    'The Linux kernel from the inside: system calls, processes, scheduling, virtual memory, file systems, synchronization and interrupts, animated step by step while a professor talks you through the mechanisms. ' +
    'Each lecture builds the picture first, states the design exactly, works a full example, and stops for you to try it yourself.',
  units: [
    {
      title: 'The Linux kernel',
      lectures: [
        { id: 'linux-intro', title: 'What is an operating system?', section: 'LKD 1–2', minutes: 14,
          summary: 'Monolithic vs. microkernel, the Linux source tree, kernel vs. user space, and the role of hardware privilege levels.',
          load: () => import('./lectures/linux-intro.js') },
        { id: 'syscalls', title: 'System calls', section: 'LKD 5, LPI 3', minutes: 15,
          summary: 'The user–kernel boundary, the syscall instruction, the system call table, and tracing calls with strace.',
          load: () => import('./lectures/syscalls.js') },
        { id: 'modules', title: 'Kernel modules and /proc', section: 'LKD 6, 17', minutes: 14,
          summary: 'Loadable modules, init/exit, exported symbols, /proc and sysfs as windows into the running kernel.',
          load: () => import('./lectures/modules.js') },
        { id: 'processes', title: 'Processes', section: 'LKD 3, LPI 24–26', minutes: 16,
          summary: 'The task_struct, process states, fork and exec, the process tree, and wait/exit.',
          load: () => import('./lectures/processes.js') },
      ],
    },
    {
      title: 'Time, tracing & synchronization',
      lectures: [
        { id: 'timing', title: 'Time sources and timing', section: 'LKD 11, LPI 23', minutes: 14,
          summary: 'Hardware clocks, jiffies, high-resolution timers, and measuring with perf counters.',
          load: () => import('./lectures/timing.js') },
        { id: 'tracing', title: 'Kernel tracing: ftrace and eBPF', section: 'LKD 18', minutes: 15,
          summary: 'Ftrace function and event tracing, tracepoints, kprobes, and writing bpftrace one-liners.',
          load: () => import('./lectures/tracing.js') },
        { id: 'kernel-sync', title: 'Kernel synchronization', section: 'LKD 9–10', minutes: 16,
          summary: 'Race conditions, atomic operations, spinlocks, semaphores, mutexes, and read-copy-update (RCU).',
          load: () => import('./lectures/kernel-sync.js') },
        { id: 'userspace-sync', title: 'Userspace synchronization', section: 'LPI 30–31', minutes: 14,
          summary: 'POSIX threads, mutexes and condition variables, futexes, and building your own spinlock.',
          load: () => import('./lectures/userspace-sync.js') },
      ],
    },
    {
      title: 'Scheduling',
      lectures: [
        { id: 'fair-scheduling', title: 'Fair scheduling: CFS and EEVDF', section: 'LKD 4, LPI 35', minutes: 16,
          summary: 'Virtual runtime, the red-black tree, nice values, time slices, and the EEVDF redesign in Linux 6.6.',
          load: () => import('./lectures/fair-scheduling.js') },
        { id: 'rt-scheduling', title: 'Real-time scheduling', section: 'LKD 4 (RT), LPI 35', minutes: 14,
          summary: 'SCHED_FIFO, SCHED_RR, SCHED_DEADLINE, earliest-deadline-first, and priority inversion.',
          load: () => import('./lectures/rt-scheduling.js') },
        { id: 'review-1', title: 'Exam 1 review', section: 'LKD 1–11', minutes: 18,
          summary: 'Mixed practice on the kernel, system calls, processes, synchronization, and scheduling.',
          load: () => import('./lectures/review-1.js') },
      ],
    },
    {
      title: 'Memory management',
      lectures: [
        { id: 'page-tables', title: 'Virtual memory and page tables', section: 'LKD 12, 15', minutes: 17,
          summary: 'Virtual addresses, page-table entries, multi-level page tables, the TLB, and address translation on AArch64.',
          load: () => import('./lectures/page-tables.js') },
        { id: 'kernel-memory', title: 'Kernel memory allocation', section: 'LKD 12', minutes: 14,
          summary: 'The buddy system, SLUB slab allocator, kmalloc, vmalloc, page folios, and the OOM killer.',
          load: () => import('./lectures/kernel-memory.js') },
        { id: 'address-spaces', title: 'Address spaces and shared memory', section: 'LKD 15, LPI 49, 54', minutes: 15,
          summary: 'VMAs and the maple tree, mmap, copy-on-write, and POSIX shared memory.',
          load: () => import('./lectures/address-spaces.js') },
        { id: 'linking', title: 'Program execution and linking', section: 'LPI 6, 24, 27, 41', minutes: 15,
          summary: 'ELF layout, static and dynamic linking, the exec path, ld-linux, and the process memory map.',
          load: () => import('./lectures/linking.js') },
      ],
    },
    {
      title: 'File systems & I/O',
      lectures: [
        { id: 'vfs', title: 'The virtual filesystem', section: 'LKD 13', minutes: 16,
          summary: 'The VFS object model: superblock, inode, dentry, and file; mount and path lookup.',
          load: () => import('./lectures/vfs.js') },
        { id: 'file-io', title: 'Buffer and file I/O', section: 'LKD 16, LPI 4–5, 13', minutes: 15,
          summary: 'The read/write path, the page cache, buffered vs. direct I/O, and readahead.',
          load: () => import('./lectures/file-io.js') },
        { id: 'pipes-fifos', title: 'Pipes and FIFOs', section: 'LPI 44', minutes: 13,
          summary: 'Anonymous pipes, named FIFOs, the pipe buffer ring, and splice/tee for zero-copy.',
          load: () => import('./lectures/pipes-fifos.js') },
        { id: 'sockets', title: 'Sockets', section: 'LPI 56–59', minutes: 15,
          summary: 'Unix-domain and TCP/IP sockets, bind/listen/accept, connect, and the socket buffer.',
          load: () => import('./lectures/sockets.js') },
        { id: 'io-mux', title: 'I/O multiplexing and io_uring', section: 'LPI 63, LKD 14', minutes: 16,
          summary: 'select, poll, epoll, the io_uring submission/completion rings, and event-driven server design.',
          load: () => import('./lectures/io-mux.js') },
      ],
    },
    {
      title: 'Signals & interrupts',
      lectures: [
        { id: 'signals', title: 'Signals', section: 'LPI 20–22, 24', minutes: 14,
          summary: 'Signal delivery, sigaction, signal masks, async-signal-safe functions, and real-time signals.',
          load: () => import('./lectures/signals.js') },
        { id: 'interrupts', title: 'Interrupts and interrupt handlers', section: 'LKD 7', minutes: 15,
          summary: 'Hardware IRQs, the interrupt descriptor table, top-half handlers, and shared interrupt lines.',
          load: () => import('./lectures/interrupts.js') },
        { id: 'bottom-halves', title: 'Bottom-half processing', section: 'LKD 8', minutes: 15,
          summary: 'Softirqs, tasklets (deprecated), workqueues, threaded IRQs, and the PREEMPT_RT path.',
          load: () => import('./lectures/bottom-halves.js') },
        { id: 'review-2', title: 'Exam 2 review', section: 'LKD 7–8, 12–16', minutes: 18,
          summary: 'Mixed practice on memory management, file systems, I/O, signals, and interrupts.',
          load: () => import('./lectures/review-2.js') },
      ],
    },
  ],
};
