/**
 * Exam 1 review — mixed practice covering Units 1-3.
 * Syscall ABI, process states/fork, modules, timing, tracing,
 * kernel sync, CFS vruntime, RT priority, and the user-kernel boundary.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const recapItem = (s, str, y, color = C.ink) =>
  s.text(str, { x: 80, y, size: 28, anchor: [0, 0.5], width: 820, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'review-1',
  title: 'Exam 1 review',
  goals: [
    'Reinforce the AArch64 syscall ABI and strace interpretation',
    'Trace fork/wait process trees and identify zombies',
    'Recall module lifecycle commands and /proc layout',
    'Apply CFS vruntime calculations and nice-to-weight mapping',
    'Distinguish RT scheduling classes and priority inversion',
    'Choose the right kernel synchronisation primitive for a scenario',
    'Interpret timing sources and tracing tool output',
  ],
  beats: [
    // ===== 1 — Orientation scene beat =================================================================
    {
      id: 'orientation',
      title: 'What this review covers',
      scene(s) {
        const title = s.text('Exam 1 Review — Units 1-3', { x: 480, y: 50, size: 36, color: C.purple, weight: 700, visible: false });
        const topics = [
          { label: 'Syscalls & ABI', color: C.blue },
          { label: 'Processes & fork', color: C.red },
          { label: 'Modules & /proc', color: C.teal },
          { label: 'Timing & tracing', color: C.orange },
          { label: 'Kernel sync', color: C.yellow },
          { label: 'CFS & RT scheduling', color: C.green },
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
        const tip = s.text('15 practice problems — treat each one like an exam question.', { x: 480, y: 530, size: 22, color: C.muted, visible: false });
        return { title, items, tip };
      },
      steps: [
        {
          say: 'Welcome to the Exam 1 review. We will work through fifteen practice problems spanning every topic from Units 1 through 3.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const item of o.items) {
              await s.all(item.box.fadeIn(), item.lbl.fadeIn());
            }
          },
        },
        {
          say: 'Treat every problem like an exam question. Try to answer before you peek at the solution. Let\'s go.',
          do: (s, o) => o.tip.fadeIn(),
        },
      ],
    },

    // ===== 2 — Syscall ABI blanks =====================================================================
    {
      id: 'review-syscall-abi',
      kind: 'blanks',
      title: 'AArch64 syscall ABI',
      say: 'Start with the basics. Fill in the AArch64 syscall calling convention from memory.',
      prompt: 'Complete the AArch64 syscall ABI.',
      lines: [
        ['\\text{Syscall number is placed in register }', { id: 'nr', chips: ['`w8`', '`x0`', '`x7`', '`x16`'], answer: '`w8`', hint: 'A 32-bit register in the w-series, not used for arguments.' }, '.'],
        ['\\text{Arguments go in registers }', { id: 'args', chips: ['`x0`–`x5`', '`x1`–`x6`', '`w0`–`w5`'], answer: '`x0`–`x5`', hint: 'Six 64-bit registers starting from zero.' }, '.'],
        ['\\text{The instruction that traps to the kernel is }', { id: 'trap', chips: ['`svc #0`', '`syscall`', '`int 0x80`', '`ecall`'], answer: '`svc #0`', hint: 'SVC = supervisor call, the ARM way.' }, '.'],
        ['\\text{The kernel returns the result in }', { id: 'ret', chips: ['`x0`', '`w8`', '`x1`'], answer: '`x0`', hint: 'Same register as the first argument.' }, '.'],
      ],
      solution: [
        'The syscall number goes in `w8` (the lower 32 bits of `x8`).',
        'Arguments occupy `x0` through `x5` — up to six 64-bit values.',
        'The trap instruction is `svc #0`, generating a synchronous exception to EL1.',
        'The kernel writes the return value into `x0`. A negative value signals an error (negated errno).',
      ],
    },

    // ===== 3 — Process states try =====================================================================
    {
      id: 'review-process-states',
      kind: 'try',
      title: 'Process state transitions',
      say: 'A process calls `read()`{read} on a slow disk. What state does it enter?',
      prompt: 'A running process calls `read()` on a file and the data is not cached. What state does the process transition to?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'TASK_RUNNING (ready)', why: 'The process cannot keep running — it is waiting for I/O data that has not arrived yet.' },
        { id: 'b', label: 'TASK_INTERRUPTIBLE (sleeping)', why: 'Correct. Disk I/O puts the process into interruptible sleep. A signal can wake it early.' },
        { id: 'c', label: 'TASK_UNINTERRUPTIBLE', why: 'Uninterruptible sleep is used for very short critical kernel paths. Normal disk reads use interruptible sleep.' },
        { id: 'd', label: 'TASK_STOPPED', why: 'STOPPED means a signal like SIGSTOP paused the process — not I/O.' },
      ],
      hint: 'When a process blocks on I/O, it sleeps in a wait queue. Think about whether signals should be able to interrupt it.',
      solution: [
        'The process enters `TASK_INTERRUPTIBLE` sleep. The kernel adds it to a wait queue associated with the disk request.',
        'When the DMA transfer completes and the interrupt fires, the kernel wakes the process and moves it back to `TASK_RUNNING` (ready queue).',
        '`TASK_UNINTERRUPTIBLE` is reserved for very short critical sections where waking early could corrupt state.',
      ],
    },

    // ===== 4 — Fork workout ===========================================================================
    {
      id: 'review-fork-tree',
      kind: 'workout',
      title: 'Fork tree counting',
      say: 'Trace through these forks carefully. Draw the tree on paper before answering.',
      prompt: 'How many total processes exist after this code completes (including the original)?\n```\nfork();   // A\nfork();   // B\nfork();   // C\n```\nAlso: how many of them are leaf processes (they created no children)?',
      answer: { type: 'proof' },
      hints: [
        'After the first fork there are 2 processes. Both execute the second fork.',
        'After 3 consecutive forks, the total is $2^3 = 8$.',
        'A leaf process is one that never called a successful fork after its creation.',
      ],
      solution: [
        'Three consecutive `fork()` calls create $2^3 = 8$ total processes.',
        'Draw the tree: the original P forks child C1 at A. Both P and C1 fork at B → 4 processes (P, C1, C2, C3). All four fork at C → 8 processes.',
        'The 4 processes created at the last fork (C) are leaves — they never fork again. So **8 total, 4 leaves**.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Correctly counts 8 total processes.',
        'Identifies 4 leaf processes.',
        'Shows understanding that every existing process executes the next fork.',
      ],
    },

    // ===== 5 — Module lifecycle try ===================================================================
    {
      id: 'review-module-lifecycle',
      kind: 'try',
      title: 'Module lifecycle',
      say: 'What happens when you `rmmod`{rmmod} a module that another loaded module depends on?',
      prompt: 'You run `rmmod ext4` but `ext4` is currently mounted. What happens?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'The module is unloaded; the filesystem is forcibly unmounted.', why: 'The kernel never forcibly unmounts a filesystem just because you asked to remove its module.' },
        { id: 'b', label: 'The module is unloaded after the last file is closed.', why: 'The reference count stays positive as long as the filesystem is mounted, not just while files are open.' },
        { id: 'c', label: 'rmmod fails with "Module is in use".', why: 'Correct. The module\'s reference count is positive because the filesystem is mounted, so the kernel refuses to unload it.' },
        { id: 'd', label: 'The module\'s exit function runs but the code stays in memory.', why: 'The kernel will not call module_exit at all while the reference count is positive.' },
      ],
      hint: 'Each mounted filesystem holds a reference on its module. What does that mean for the reference count?',
      solution: [
        'A mounted filesystem increments the module\'s reference count. While the count is positive, `rmmod` refuses with "ERROR: Module ext4 is in use".',
        'You must `umount` the filesystem first, which drops the reference, and then `rmmod ext4` will succeed.',
        'You can check the count with `lsmod` — the "Used by" column shows the reference count.',
      ],
    },

    // ===== 6 — Timing resolution blanks ===============================================================
    {
      id: 'review-timing-resolution',
      kind: 'blanks',
      title: 'Timing resolution',
      say: 'Fill in the timing facts. Think about which clock source gives which precision.',
      prompt: 'Complete these statements about Linux timing.',
      lines: [
        ['\\text{The jiffies counter increments every }', { id: 'jiffy', chips: ['1 ms', '4 ms', '10 ms', '1 µs'], answer: '4 ms', hint: 'The default HZ on ARM is 250, so one tick = 1000/250.' }, '\\text{ (at HZ=250).}'],
        ['\\text{For nanosecond-precision timestamps, use }', { id: 'ns', chips: ['`gettimeofday`', '`clock_gettime`', '`time`', '`rdtsc`'], answer: '`clock_gettime`', hint: 'The POSIX call that takes a clockid and fills a timespec (seconds + nanoseconds).' }, '.'],
        ['\\text{The cycle counter on AArch64 is read via }', { id: 'cyc', chips: ['`cntvct_el0`', '`rdtsc`', '`pmccntr_el0`'], answer: '`cntvct_el0`', hint: 'The virtual count register, readable from EL0.' }, '.'],
      ],
      solution: [
        'At HZ=250, one jiffy = 1000/250 = **4 ms**. This is the granularity of the timer interrupt.',
        '`clock_gettime(CLOCK_MONOTONIC, &ts)` gives nanosecond-resolution timestamps backed by the hardware counter.',
        'On AArch64, `cntvct_el0` is the virtual count register. It runs at a fixed frequency (typically 54 MHz on Raspberry Pi 4), independent of CPU frequency scaling.',
      ],
    },

    // ===== 7 — Strace try =============================================================================
    {
      id: 'review-strace-read',
      kind: 'try',
      title: 'Interpret strace output',
      say: 'Read this strace line carefully and pick the correct interpretation.',
      prompt: '```\nopenat(AT_FDCWD, "/etc/passwd", O_RDONLY) = 3\nread(3, "root:x:0:0:root:/root:/bin/bash\\n...", 4096) = 1241\nclose(3)                                = 0\n```\nHow many bytes did the program ask the kernel to read?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: '1241', why: '1241 is the return value — how many bytes the kernel actually delivered. The request was larger.' },
        { id: 'b', label: '3', why: '3 is the file descriptor, not a byte count.' },
        { id: 'c', label: '4096', why: 'Correct. The third argument to read() is the count — the program asked for 4096 bytes. The kernel returned 1241 because that was the full file size.' },
        { id: 'd', label: 'Cannot tell from strace', why: 'The count argument is right there: the third argument to read().' },
      ],
      hint: 'The read syscall signature is `read(fd, buf, count)`. Which argument is the byte count?',
      solution: [
        'The third argument to `read()` is the requested byte count: **4096**.',
        'The return value 1241 means the kernel delivered 1241 bytes — the full contents of `/etc/passwd`, which is smaller than the 4096-byte buffer.',
        'This is not a short read error. It simply means the file was 1241 bytes long.',
      ],
    },

    // ===== 8 — Tracing tools try ======================================================================
    {
      id: 'review-tracing-tool',
      kind: 'try',
      title: 'Pick the right tracing tool',
      say: 'Each tracing tool has a sweet spot. Match the scenario to the tool.',
      prompt: 'You need to find which kernel function is consuming the most CPU time during a workload. Which tool is best?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '`strace`', why: 'strace traces syscalls only — it cannot see internal kernel functions.' },
        { id: 'b', label: '`perf top` / `perf record`', why: 'Correct. perf uses hardware performance counters to sample the instruction pointer, building a profile of where CPU time is spent — including inside the kernel.' },
        { id: 'c', label: '`ftrace` function_graph', why: 'ftrace can show call graphs, but it traces every call with high overhead. perf sampling is better for finding hotspots.' },
        { id: 'd', label: '`ltrace`', why: 'ltrace traces user-space library calls, not kernel functions.' },
      ],
      hint: 'You want statistical profiling of kernel code — sampling, not full tracing.',
      solution: [
        '`perf record -g` samples the instruction pointer at regular intervals, then `perf report` shows which functions consumed the most CPU.',
        '`strace` only sees the syscall boundary. `ftrace function_graph` has too much overhead for profiling. `ltrace` never enters the kernel.',
        'For CPU hotspot analysis, `perf` is the standard tool.',
      ],
    },

    // ===== 9 — Lock selection workout =================================================================
    {
      id: 'review-lock-selection',
      kind: 'workout',
      title: 'Choose the right lock',
      say: 'Think about the context each scenario runs in. Can you sleep? How long is the critical section?',
      prompt: 'For each scenario, name the best kernel synchronization primitive and briefly explain why.\n\n1. Updating a global counter incremented from both process context and a hardware interrupt handler.\n2. Protecting a linked list in a device driver that is only accessed from process context and the critical section may sleep (e.g., calls `kmalloc(GFP_KERNEL)`).\n3. A per-CPU statistics counter that is updated frequently and read rarely.',
      answer: { type: 'proof' },
      hints: [
        'Interrupt handlers cannot sleep, so sleeping locks are out for scenario 1.',
        'Scenario 2 explicitly says the critical section may sleep — which locks allow that?',
        'Per-CPU data eliminates cross-CPU contention. What lightweight primitive protects per-CPU access?',
      ],
      solution: [
        '**1.** `spin_lock_irqsave` / `spin_unlock_irqrestore` — the interrupt handler cannot sleep, and you must disable interrupts on the local CPU to prevent deadlock between the process context holder and the interrupt.',
        '**2.** A `mutex` — the critical section may sleep (`kmalloc(GFP_KERNEL)` can block), so spinlocks are not allowed. A mutex allows the holder to sleep.',
        '**3.** `per_cpu` variables with `get_cpu()` / `put_cpu()` (which disable preemption). No lock at all for the common update path. For the rare read of the global sum, iterate over all CPUs.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Scenario 1: names spin_lock_irqsave and explains interrupt-context constraint.',
        'Scenario 2: names mutex and explains why sleeping is needed.',
        'Scenario 3: identifies per-CPU data or preempt_disable as the mechanism.',
      ],
    },

    // ===== 10 — CFS vruntime workout ==================================================================
    {
      id: 'review-cfs-vruntime',
      kind: 'workout',
      title: 'CFS vruntime calculation',
      say: 'Use the CFS vruntime formula. Grab a calculator if you need one.',
      prompt: 'Two processes:\n- **A**: nice 0 (weight 1024), vruntime = 50\n- **B**: nice −5 (weight 3121), vruntime = 50\n\nBoth are runnable. CFS picks A first (tied vruntimes, A is leftmost). A runs for 6 ms.\n\n1. What is A\'s new vruntime?\n2. What is B\'s new vruntime if B then runs for 6 ms?\n3. After both run, who runs next?',
      answer: { type: 'proof' },
      hints: [
        '$\\text{Δvruntime} = \\Delta t \\times 1024 \\;/\\; \\text{weight}$.',
        'For A (weight 1024): Δvruntime = 6 × 1024/1024.',
        'For B (weight 3121): Δvruntime = 6 × 1024/3121.',
      ],
      solution: [
        '**1.** A\'s Δvruntime = $6 \\times 1024/1024 = 6.0$. New vruntime = $50 + 6 = 56$.',
        '**2.** B runs next (vruntime 50 < 56). B\'s Δvruntime = $6 \\times 1024/3121 \\approx 1.97$. New vruntime ≈ $51.97$.',
        '**3.** B (vruntime ≈ 51.97) < A (vruntime 56), so **B runs next**. B\'s higher weight means its vruntime grows slower — it gets more CPU time, which is exactly what nice −5 means.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Applies the formula correctly for weight 1024.',
        'Applies the formula correctly for weight 3121.',
        'Correctly identifies B as the next to run after both have had a turn.',
        'Explains that higher weight → slower vruntime growth → more CPU time.',
      ],
    },

    // ===== 11 — RT priority try =======================================================================
    {
      id: 'review-rt-priority',
      kind: 'try',
      title: 'RT scheduling priority',
      say: 'Real-time tasks always preempt CFS tasks. But what happens between two RT tasks?',
      prompt: 'Two SCHED_FIFO tasks: X (priority 50) and Y (priority 80). X is running. Y wakes up. What happens?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'X continues until it blocks or yields.', why: 'Under SCHED_FIFO, a higher-priority task preempts immediately. Y at priority 80 beats X at 50.' },
        { id: 'b', label: 'Y preempts X immediately.', why: 'Correct. SCHED_FIFO is strictly priority-ordered. Priority 80 > 50, so Y runs at once.' },
        { id: 'c', label: 'They share the CPU with time slicing.', why: 'SCHED_FIFO does not use time slices. SCHED_RR does, but only among tasks at the same priority.' },
        { id: 'd', label: 'The scheduler compares their vruntimes.', why: 'RT tasks do not have vruntimes. That is CFS only.' },
      ],
      hint: 'SCHED_FIFO is simple: highest priority wins. No time slicing, no vruntime.',
      solution: [
        'Y (priority 80) preempts X (priority 50) immediately. SCHED_FIFO always gives the CPU to the highest-priority runnable task.',
        'X goes back to the head of the priority-50 run queue and resumes only when no higher-priority task is runnable.',
        'SCHED_RR adds round-robin time slicing, but only among tasks at the *same* priority level.',
      ],
    },

    // ===== 12 — Zombie blanks =========================================================================
    {
      id: 'review-zombies',
      kind: 'blanks',
      title: 'Zombies and orphans',
      say: 'Fill in the blanks about process cleanup. Think about who is responsible for reaping.',
      prompt: 'Complete the statements about zombie and orphan processes.',
      lines: [
        ['\\text{A zombie exists because the parent has not called }', { id: 'wait', chips: ['`wait()`', '`exit()`', '`kill()`', '`fork()`'], answer: '`wait()`', hint: 'The syscall that reads the child\'s exit status.' }, '.'],
        ['\\text{A zombie\'s PID slot and }', { id: 'what', chips: ['exit status', 'address space', 'open files', 'stack'], answer: 'exit status', hint: 'Everything else is freed. What tiny piece of info remains?' }, '\\text{ are kept until reaped.}'],
        ['\\text{If a parent exits first, children are re-parented to }', { id: 'reparent', chips: ['`init` (PID 1)', 'the shell', 'the grandparent', '`kthreadd`'], answer: '`init` (PID 1)', hint: 'The process that reaps all orphans.' }, '.'],
      ],
      solution: [
        'A zombie exists because the parent has not called `wait()` (or `waitpid()`). The child has exited but its exit status is waiting to be read.',
        'Only the PID, exit status, and resource usage statistics survive in the zombie `task_struct`. The address space, open files, and stack are all freed at `exit()`.',
        'Orphaned children are re-parented to `init` (PID 1), which periodically calls `wait()` to reap them.',
      ],
    },

    // ===== 13 — Proc filesystem try ===================================================================
    {
      id: 'review-proc',
      kind: 'try',
      title: '/proc layout',
      say: 'The `/proc`{slash proc} filesystem exposes kernel data as files. Know the key paths.',
      prompt: 'Which `/proc` file shows the memory map (virtual address ranges) of the current process?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '`/proc/self/maps`', why: 'Correct. `/proc/self/maps` lists every VMA: address range, permissions, offset, device, inode, and pathname.' },
        { id: 'b', label: '`/proc/self/status`', why: '/proc/self/status shows overall process info (name, state, PID, memory totals) but not individual memory regions.' },
        { id: 'c', label: '`/proc/meminfo`', why: '/proc/meminfo shows system-wide memory stats, not per-process mappings.' },
        { id: 'd', label: '`/proc/self/mem`', why: '/proc/self/mem gives raw access to the process address space, but it does not list the mapped regions.' },
      ],
      hint: 'You want a human-readable listing of memory regions, not raw memory or system-wide stats.',
      solution: [
        '`/proc/self/maps` lists every virtual memory area (VMA) in the process.',
        'Each line shows: `start-end perms offset dev inode pathname`. For example: `00400000-00401000 r-xp 00000000 08:01 12345 /usr/bin/hello`.',
        '`/proc/self/status` has summary stats. `/proc/meminfo` is system-wide. `/proc/self/mem` is for raw access via `read()`/`lseek()`.',
      ],
    },

    // ===== 14 — Priority inversion workout ============================================================
    {
      id: 'review-priority-inversion',
      kind: 'workout',
      title: 'Priority inversion',
      say: 'This is a classic real-time systems problem. Walk through the timeline.',
      prompt: 'Three SCHED_FIFO tasks: L (priority 10, holds mutex M), M (priority 50), and H (priority 90).\n\n1. H wakes and needs mutex M, which L holds. What happens?\n2. While H is blocked on M, task M (priority 50) becomes runnable. Who runs?\n3. What is this problem called, and how does the kernel fix it?',
      answer: { type: 'proof' },
      hints: [
        'H has the highest priority but is blocked on a mutex held by L.',
        'Think about whether M (priority 50) can preempt L (priority 10).',
        'The fix involves temporarily changing L\'s effective priority.',
      ],
      solution: [
        '**1.** H blocks because L holds mutex M. Without any fix, H must wait for L to release M.',
        '**2.** Task M (priority 50) preempts L (priority 10) and runs. Meanwhile, H (priority 90) is stuck waiting for L, which cannot run because M is ahead of it. The highest-priority task is blocked by a medium-priority task — this is **priority inversion**.',
        '**3.** The kernel uses **priority inheritance**: when H blocks on mutex M, L\'s effective priority is temporarily boosted to 90 (H\'s priority). Now L cannot be preempted by M, finishes its critical section quickly, releases the mutex, drops back to priority 10, and H runs.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Identifies that H blocks on the mutex.',
        'Explains that M preempts L, starving H indirectly.',
        'Names priority inversion.',
        'Describes priority inheritance as the fix.',
      ],
    },

    // ===== 15 — Kernel sync blanks ====================================================================
    {
      id: 'review-sync-rules',
      kind: 'blanks',
      title: 'Synchronization rules',
      say: 'These are the cardinal rules for kernel synchronization. Get them right and you will not deadlock.',
      prompt: 'Complete the kernel synchronization rules.',
      lines: [
        ['\\text{In interrupt context you must NOT }', { id: 'irq', chips: ['sleep', 'spin', 'read memory', 'call printk'], answer: 'sleep', hint: 'Interrupt handlers have no process context to schedule away from.' }, '.'],
        ['\\text{A spinlock should protect critical sections that are }', { id: 'spin', chips: ['short', 'long', 'recursive', 'sleeping'], answer: 'short', hint: 'The CPU busy-waits while another holder is in the section.' }, '.'],
        ['\\text{To protect data accessed from both process and interrupt context, use }', { id: 'lock', chips: ['`spin_lock_irqsave`', '`mutex_lock`', '`rcu_read_lock`', '`down`'], answer: '`spin_lock_irqsave`', hint: 'You need to disable interrupts on the local CPU to prevent deadlock.' }, '.'],
      ],
      solution: [
        'Interrupt handlers cannot sleep — there is no process context to put to sleep and resume later. This rules out mutexes, semaphores, and `kmalloc(GFP_KERNEL)` in interrupt context.',
        'Spinlocks busy-wait, so the critical section must be short. Long critical sections waste CPU time on other cores spinning.',
        '`spin_lock_irqsave` disables local interrupts and acquires the spinlock. Without disabling interrupts, the interrupt handler could fire on the same CPU and try to acquire the same lock → deadlock.',
      ],
    },

    // ===== 16 — Explain user-kernel boundary ==========================================================
    {
      id: 'review-explain-boundary',
      kind: 'explain',
      title: 'The user-kernel boundary',
      say: 'Explain the user-kernel boundary as if someone asked you on an exam. Hit all the key points.',
      prompt: 'Explain the user-kernel boundary: what enforces it, why it exists, and what happens when user code needs kernel services.',
      points: [
        'Hardware privilege levels enforce the boundary: EL0 (user) and EL1 (kernel) on AArch64. The MMU prevents EL0 code from accessing kernel memory.',
        'The boundary exists for isolation (buggy apps cannot corrupt the kernel), security (the kernel enforces permissions), and stability (one crash does not bring down the system).',
        'When user code needs kernel services, it makes a system call: sets up registers (w8 = number, x0–x5 = args), executes `svc #0`, the CPU traps to EL1, the kernel runs the handler, and returns the result in x0.',
        'The crossing has overhead: register save/restore, TLB/cache effects, Spectre mitigations — typically 100–1000 ns.',
      ],
    },

    // ===== 17 — Module commands try ===================================================================
    {
      id: 'review-module-commands',
      kind: 'try',
      title: 'Module commands',
      say: 'One of these commands does NOT exist. Spot the fake.',
      prompt: 'Which of these is NOT a valid Linux module command?',
      answer: { type: 'choice', value: 'd' },
      choices: [
        { id: 'a', label: '`insmod hello.ko`', why: 'insmod loads a module by exact path. It is real.' },
        { id: 'b', label: '`modprobe hello`', why: 'modprobe loads a module by name, handling dependencies automatically. It is real.' },
        { id: 'c', label: '`lsmod`', why: 'lsmod lists currently loaded modules. It is real.' },
        { id: 'd', label: '`modload hello.ko`', why: 'Correct — there is no `modload` command in Linux. The commands are insmod, modprobe, rmmod, lsmod, and modinfo.' },
      ],
      hint: 'Think about the actual command names: insmod, rmmod, modprobe, lsmod, modinfo.',
      solution: [
        '`modload` does not exist. The standard module tools are:',
        '`insmod` / `rmmod` — load/unload by path, no dependency handling.',
        '`modprobe` / `modprobe -r` — load/unload by name with automatic dependencies.',
        '`lsmod` — list loaded modules. `modinfo` — show module metadata.',
      ],
    },

    // ===== 18 — Recap scene beat ======================================================================
    {
      id: 'recap',
      title: 'Review complete',
      scene(s) {
        const items = [
          recapItem(s, '• Syscall ABI: w8 = number, x0–x5 = args, svc #0, return in x0.', 80, C.blue),
          recapItem(s, '• Process states: RUNNING, INTERRUPTIBLE, UNINTERRUPTIBLE, STOPPED, ZOMBIE.', 140, C.red),
          recapItem(s, '• fork() duplicates; wait() reaps. Zombies linger until reaped; orphans go to init.', 200, C.red),
          recapItem(s, '• Modules: insmod/rmmod/modprobe. /proc exposes kernel data.', 260, C.teal),
          recapItem(s, '• Timing: jiffies (ms), clock_gettime (ns), cntvct_el0 (cycles).', 320, C.orange),
          recapItem(s, '• Locks: spinlock (short, no sleep), mutex (may sleep), spin_lock_irqsave (IRQ).', 380, C.yellow),
          recapItem(s, '• CFS: smallest vruntime runs. Higher weight → slower vruntime growth.', 440, C.green),
          recapItem(s, '• RT: FIFO/RR, strict priority. Priority inheritance prevents inversion.', 500, C.green),
          recapItem(s, 'Good luck on the exam!', 560, C.purple),
        ];
        return { items };
      },
      steps: [
        {
          say: 'The syscall ABI: number in `w8`{w8}, arguments in `x0`{x0} through `x5`{x5}, trap with `svc #0`{svc zero}, result in `x0`{x0}.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Process states: running, interruptible sleep, uninterruptible sleep, stopped, and zombie. Know the transitions.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`fork`{fork} duplicates, `wait`{wait} reaps. Zombies stay until reaped. Orphans are adopted by `init`{init}.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Module tools: `insmod`{insmod}, `rmmod`{rmmod}, `modprobe`{modprobe}. `/proc`{slash proc} exposes kernel internals as files.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Timing: jiffies for millisecond ticks, `clock_gettime`{clock get time} for nanosecond precision, and the hardware cycle counter for sub-microsecond measurements.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Spinlocks for short critical sections that cannot sleep. Mutexes when you might sleep. `spin_lock_irqsave`{spin lock IRQ save} when interrupt handlers share the data.',
          do: (s, o) => o.items[5].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'CFS picks the smallest vruntime. Higher weight means slower vruntime growth, which means more CPU time.',
          do: (s, o) => o.items[6].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Real-time scheduling: FIFO and round-robin, strict priority ordering. Priority inheritance solves priority inversion. Good luck on the exam!',
          do: async (s, o) => {
            await o.items[7].fadeIn({ shift: [-16, 0] });
            await o.items[8].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },
  ],
};
