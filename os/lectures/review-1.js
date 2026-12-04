/**
 * Exam 1 review — mixed practice covering Units 1-3.
 * Syscall ABI, process states/fork, modules, timing, tracing,
 * kernel sync, CFS vruntime, RT priority, and the user-kernel boundary.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

/** One recap line: 28 px, left-aligned, kept to a single line (≤ ~58 characters). */
const recapItem = (s, str, y, color = C.ink) =>
  s.text(str, { x: 60, y, size: 28, anchor: [0, 0.5], color, visible: false });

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
        const title = s.text('Exam 1 Review — Units 1–3', { x: 480, y: 70, size: 36, color: C.purple, weight: 700, visible: false });
        const topics = [
          { label: 'Syscalls & ABI', color: 'blue' },
          { label: 'Processes & fork', color: 'red' },
          { label: 'Modules & /proc', color: 'teal' },
          { label: 'Timing & tracing', color: 'orange' },
          { label: 'Kernel sync', color: 'yellow' },
          { label: 'CFS & RT scheduling', color: 'green' },
        ];
        const items = topics.map((t, i) => {
          const x = 290 + (i % 2) * 380;
          const y = 175 + Math.floor(i / 2) * 100;
          const box = s.rect(x - 170, y - 38, 340, 76, { color: C[t.color], fill: FILL[t.color], radius: 10, visible: false });
          const lbl = s.text(t.label, { x, y, size: 28, color: C[t.color], weight: 600, visible: false });
          return { box, lbl };
        });
        const tip = s.text('15 problems and 1 explanation: answer before you peek.', { x: 480, y: 490, size: 26, color: C.muted, visible: false });
        return { title, items, tip };
      },
      steps: [
        {
          say: 'This is the Exam 1 review. These six boxes are the topics from Units 1 through 3: syscalls, processes, modules, timing and tracing, kernel sync, and scheduling.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const item of o.items) {
              await s.all(item.box.fadeIn(), item.lbl.fadeIn());
            }
          },
        },
        {
          say: 'Ahead are fifteen practice problems and one explain-it-yourself question. Answer each one before you look at the solution, as you would on the exam.',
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
        ['\\text{The syscall number goes in register }', { id: 'nr', chips: ['\\texttt{x0}', '\\texttt{w8}', '\\texttt{x7}', '\\texttt{x16}'], answer: '\\texttt{w8}', hint: 'The low 32 bits of a register that no argument uses.' }, '.'],
        ['\\text{The arguments go in registers }', { id: 'args', chips: ['\\texttt{x1}\\text{–}\\texttt{x6}', '\\texttt{x0}\\text{–}\\texttt{x5}', '\\texttt{w0}\\text{–}\\texttt{w5}'], answer: '\\texttt{x0}\\text{–}\\texttt{x5}', hint: 'Six 64-bit registers, counting from zero.' }, '.'],
        ['\\text{The instruction that traps to the kernel is }', { id: 'trap', chips: ['\\texttt{syscall}', '\\texttt{svc \\#0}', '\\texttt{int 0x80}', '\\texttt{ecall}'], answer: '\\texttt{svc \\#0}', hint: 'SVC means supervisor call, the ARM way.' }, '.'],
        ['\\text{The kernel returns the result in }', { id: 'ret', chips: ['\\texttt{w8}', '\\texttt{x1}', '\\texttt{x0}'], answer: '\\texttt{x0}', hint: 'The same register as the first argument.' }, '.'],
      ],
      solution: [
        'The syscall number goes in `w8`, the low 32 bits of `x8`; the kernel reads it from `x8`.',
        'Arguments go in `x0` through `x5`: up to six 64-bit values.',
        '`svc #0` raises a synchronous exception that enters the kernel at EL1.',
        'The kernel writes the result into `x0`. A value from −4095 to −1 is a negated errno, which the libc wrapper turns into −1 and sets `errno`.',
      ],
    },

    // ===== 3 — Process states try =====================================================================
    {
      id: 'review-process-states',
      kind: 'try',
      title: 'Process state transitions',
      say: 'A process calls `read()`{read} on an empty pipe. Which state does it sleep in?',
      prompt: 'A running process calls `read()` on a pipe that is empty while the writer still has it open. Which state does the kernel put the reader in while it waits?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '`TASK_RUNNING`', why: 'It cannot keep running: there is no data to return, so the kernel takes it off the run queue and puts it to sleep.' },
        { id: 'b', label: '`TASK_INTERRUPTIBLE`', why: 'Correct. `pipe_read()` sleeps with `wait_event_interruptible`, so a signal can wake it early and `read()` returns `EINTR` (or restarts under `SA_RESTART`).' },
        { id: 'c', label: '`TASK_UNINTERRUPTIBLE`', why: 'That is state D, for waits that must not be cut short, such as a disk read already issued. A pipe can stay empty forever, so a signal must be able to end the wait.' },
        { id: 'd', label: '`TASK_STOPPED`', why: 'Stopped means a signal such as `SIGSTOP` paused the process. Waiting for data is sleeping, not stopped.' },
      ],
      hint: 'A pipe may stay empty forever. Should Ctrl-C be able to end the wait?',
      solution: [
        '`pipe_read()` puts the reader on the pipe\'s wait queue in `TASK_INTERRUPTIBLE` (state `S` in `ps`).',
        'When a writer calls `write()`, the kernel wakes the queue and the reader returns to `TASK_RUNNING`. A signal also wakes it; then `read()` fails with `EINTR` or is restarted.',
        'Contrast: waiting for a file page to come in from disk uses `TASK_KILLABLE`, an uninterruptible sleep (state `D`) that only a fatal signal can end.',
      ],
    },

    // ===== 4 — Fork workout ===========================================================================
    {
      id: 'review-fork-tree',
      kind: 'workout',
      title: 'Fork tree counting',
      say: 'Every process alive at a `fork`{fork} call runs it. Draw the tree on paper before you answer.',
      prompt: 'How many processes exist after this code runs, counting the original?\n```c\nfork();   // A\nfork();   // B\nfork();   // C\n```\nHow many of them are leaves (processes that created no children)?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'After fork A there are 2 processes, and both run fork B.',
        'Each fork doubles the count, so three forks give $2^3 = 8$.',
        'A leaf never runs a fork after it is born. Which processes are born at the last fork?',
      ],
      solution: [
        'Every process alive at a `fork()` call runs it, so each call doubles the count: $2 \\to 4 \\to 8$. **8 processes** in total.',
        'Tree: the original P creates C1 at A. P and C1 run B and create C2 and C3. All four run C and create four more.',
        'The 4 processes created at C have no fork left to run, so they are the leaves: **8 total, 4 leaves**.',
      ],
      rubric: [
        'Counts 8 processes, including the original.',
        'Counts 4 leaves: the processes created by the last fork.',
        'Explains that every process alive at a fork runs it.',
      ],
    },

    // ===== 5 — Module lifecycle try ===================================================================
    {
      id: 'review-module-lifecycle',
      kind: 'try',
      title: 'Module lifecycle',
      say: 'A mounted filesystem is using its module. What does `rmmod`{rmmod} do then?',
      prompt: 'XFS is built as a module (`xfs.ko`) and an XFS volume is mounted. You run `rmmod xfs`. What happens?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'The module unloads and the filesystem is forcibly unmounted.', why: 'The kernel never unmounts a filesystem because you asked to remove its module.' },
        { id: 'b', label: 'The module unloads once the last open file closes.', why: 'Open files do not pin it: the mount holds the reference, and it stays until you unmount.' },
        { id: 'c', label: '`rmmod` fails: "Module xfs is in use".', why: 'Correct. The mount holds a reference on the module, so its reference count is above zero and the kernel refuses to unload it.' },
        { id: 'd', label: 'The exit function runs, but the code stays in memory.', why: 'The kernel checks the reference count before it calls the exit function; `module_exit` runs only when the count is zero.' },
      ],
      hint: 'A mounted filesystem holds a reference on its module. What does the kernel do with a module whose reference count is above zero?',
      solution: [
        'Mounting takes a reference on the filesystem\'s module. While the count is above zero, `rmmod` fails with `rmmod: ERROR: Module xfs is in use`.',
        'Run `umount` first. That drops the reference, and then `rmmod xfs` succeeds.',
        '`lsmod` shows the count in its "Used by" column.',
      ],
    },

    // ===== 6 — Timing resolution blanks ===============================================================
    {
      id: 'review-timing-resolution',
      kind: 'blanks',
      title: 'Timing resolution',
      say: 'Fill in the timing facts: how coarse the tick is, and where precise time comes from.',
      prompt: 'Complete these statements about Linux timing on the Raspberry Pi 5.',
      lines: [
        ['\\text{At HZ=250, the jiffies counter increments every }', { id: 'jiffy', chips: ['\\text{1 ms}', '\\text{10 ms}', '\\text{4 ms}', '1\\,\\mu\\text{s}'], answer: '\\text{4 ms}', hint: 'One tick lasts 1/HZ of a second.' }, '.'],
        ['\\text{For nanosecond timestamps, call }', { id: 'ns', chips: ['\\texttt{gettimeofday}', '\\texttt{time}', '\\texttt{clock\\_gettime}', '\\texttt{rdtsc}'], answer: '\\texttt{clock\\_gettime}', hint: 'The POSIX call that takes a clock id and fills a timespec (seconds and nanoseconds).' }, '.'],
        ['\\text{User space reads the generic timer\'s counter from }', { id: 'cyc', chips: ['\\texttt{pmccntr\\_el0}', '\\texttt{cntvct\\_el0}', '\\texttt{rdtsc}'], answer: '\\texttt{cntvct\\_el0}', hint: 'The virtual count register, readable at EL0.' }, '.'],
      ],
      solution: [
        'At HZ=250, one jiffy is 1000/250 = **4 ms**: the period of the timer tick.',
        '`clock_gettime(CLOCK_MONOTONIC, &ts)` returns nanosecond timestamps. The vDSO serves it in user space, without a syscall.',
        '`cntvct_el0` is the generic timer\'s virtual count. On the Raspberry Pi 5 it ticks at a fixed 54 MHz, whatever the CPU frequency. `pmccntr_el0` counts CPU cycles, but user-space access to it is off by default; `rdtsc` is x86.',
      ],
    },

    // ===== 7 — Strace try =============================================================================
    {
      id: 'review-strace-read',
      kind: 'try',
      title: 'Interpret strace output',
      say: 'Here are three lines of strace output. Which number is the byte count the program asked for?',
      prompt: '```strace\nopenat(AT_FDCWD, "/etc/passwd", O_RDONLY) = 3\nread(3, "root:x:0:0:root:/root:/bin/bash\\n"..., 4096) = 1241\nclose(3)                                = 0\n```\nHow many bytes did the program ask the kernel to read?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: '1241', why: '1241 is the return value: the bytes the kernel actually delivered. The request was larger.' },
        { id: 'b', label: '3', why: '3 is the file descriptor that `openat` returned, not a byte count.' },
        { id: 'c', label: '4096', why: 'Correct. The third argument of `read()` is the count: the program asked for 4096 bytes. The kernel returned 1241 because the file holds only 1241 bytes.' },
        { id: 'd', label: 'Cannot tell from strace', why: 'strace prints every argument, and the count is the third one: 4096.' },
      ],
      hint: 'The signature is `read(fd, buf, count)`. Which argument is the byte count?',
      solution: [
        'The third argument of `read()` is the requested byte count: **4096**.',
        'The return value 1241 is what the kernel delivered: all of `/etc/passwd`, which is smaller than the 4096-byte buffer.',
        'A return smaller than the count is not an error. Here it means the read reached the end of the file.',
      ],
    },

    // ===== 8 — Tracing tools try ======================================================================
    {
      id: 'review-tracing-tool',
      kind: 'try',
      title: 'Pick the right tracing tool',
      say: 'Each tracing tool has a sweet spot. Which one finds where the kernel spends its CPU time?',
      prompt: 'You need to find which kernel function is consuming the most CPU time during a workload. Which tool is best?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '`strace`', why: 'strace sees only the syscall boundary, not the kernel functions behind it.' },
        { id: 'b', label: '`perf top` / `perf record`', why: 'Correct. perf samples the program counter from a PMU interrupt many times a second and ranks functions, kernel ones included, by how often they were running.' },
        { id: 'c', label: '`ftrace` function_graph', why: 'function_graph records every function entry and exit: exact call trees, but heavy overhead and no ranking by CPU time. Sampling is the way to find a hotspot.' },
        { id: 'd', label: '`ltrace`', why: 'ltrace traces user-space library calls, not kernel functions.' },
      ],
      hint: 'You want a statistical profile of the kernel: sampling, not tracing every call.',
      solution: [
        '`perf record -g` samples the program counter (and call stack) at a fixed rate; `perf report` then ranks the functions that used the most CPU. `perf top` shows the same ranking live.',
        '`strace` sees only syscalls, `ftrace` function_graph costs too much to profile with, and `ltrace` never looks inside the kernel.',
        'For CPU hotspots, `perf` is the standard tool.',
      ],
    },

    // ===== 9 — Lock selection workout =================================================================
    {
      id: 'review-lock-selection',
      kind: 'workout',
      title: 'Choose the right lock',
      say: 'For each scenario, ask two questions. Can the code sleep? And can an interrupt handler touch the same data?',
      prompt: 'For each scenario, name the best kernel synchronization primitive and say why.\n\n1. A driver\'s request list (a linked list) is changed from process context and from the device\'s interrupt handler.\n2. A driver\'s linked list is used only from process context, and the critical section may sleep (it calls `kmalloc(GFP_KERNEL)`).\n3. A per-CPU statistics counter that is updated often and read rarely.',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'An interrupt handler cannot sleep, so a sleeping lock is out for scenario 1.',
        'Scenario 2 says the critical section may sleep. Which lock allows that?',
        'If each CPU has its own copy, no other CPU touches it. What still has to be prevented?',
      ],
      solution: [
        '**1.** A spinlock taken with `spin_lock_irqsave()` / `spin_unlock_irqrestore()` in process context (the handler itself takes plain `spin_lock()`). The handler cannot sleep, so the lock must spin; and if the interrupt arrived on the same CPU while process context held the lock, the handler would spin forever. Disabling local interrupts prevents that deadlock.',
        '**2.** A `mutex`. `kmalloc(GFP_KERNEL)` can block, and sleeping while holding a spinlock is a bug. A mutex holder may sleep.',
        '**3.** A `per_cpu` variable updated with `this_cpu_inc()` (or `get_cpu_var()` / `put_cpu_var()`). Each CPU writes only its own copy, so no lock is needed; disabling preemption keeps the task from migrating mid-update. To read the total, sum the copies over all CPUs.',
      ],
      rubric: [
        'Scenario 1: names `spin_lock_irqsave` and explains the same-CPU interrupt deadlock.',
        'Scenario 2: names a mutex because the critical section may sleep.',
        'Scenario 3: uses per-CPU data with preemption disabled instead of a lock.',
      ],
    },

    // ===== 10 — CFS vruntime workout ==================================================================
    {
      id: 'review-cfs-vruntime',
      kind: 'workout',
      title: 'CFS vruntime calculation',
      say: 'Use the vruntime formula: vruntime grows by the time run, times 1024 over the weight. Grab a calculator if you need one.',
      prompt: 'Two tasks:\n- **A**: nice 0 (weight 1024), vruntime = 50\n- **B**: nice −5 (weight 3121), vruntime = 50\n\nBoth are runnable. The scheduler picks A first (the vruntimes tie). A runs for 6 ms.\n\n1. What is A\'s new vruntime?\n2. B then runs for 6 ms. What is B\'s new vruntime?\n3. After both have run, who runs next?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        '$\\Delta\\text{vruntime} = \\Delta t \\times 1024 / \\text{weight}$.',
        'For A (weight 1024): $\\Delta\\text{vruntime} = 6 \\times 1024 / 1024$.',
        'For B (weight 3121): $\\Delta\\text{vruntime} = 6 \\times 1024 / 3121$.',
      ],
      solution: [
        '**1.** A: $\\Delta\\text{vruntime} = 6 \\times 1024/1024 = 6$. New vruntime $= 50 + 6 = 56$.',
        '**2.** B: $\\Delta\\text{vruntime} = 6 \\times 1024/3121 \\approx 1.97$. New vruntime $\\approx 51.97$.',
        '**3.** **B runs next**: its vruntime (≈ 51.97) is below A\'s (56). B\'s larger weight makes its vruntime grow about 3× slower, so it gets about 3× the CPU time; that is what nice −5 means.',
        'Linux 6.12 picks with EEVDF, and the answer is the same: the weighted average vruntime is $\\frac{1024 \\times 56 + 3121 \\times 51.97}{4145} \\approx 52.97$. B is below it (eligible) and A is above it (not eligible), so B runs.',
      ],
      rubric: [
        'Applies the formula for weight 1024: A reaches 56.',
        'Applies the formula for weight 3121: B reaches about 51.97.',
        'Picks B to run next.',
        'Explains that a larger weight means slower vruntime growth and more CPU time.',
      ],
    },

    // ===== 11 — RT priority try =======================================================================
    {
      id: 'review-rt-priority',
      kind: 'try',
      title: 'RT scheduling priority',
      say: 'Real-time tasks always preempt normal tasks. But what happens between two real-time tasks?',
      prompt: 'Two `SCHED_FIFO` tasks: X (priority 50) and Y (priority 80). X is running. Y wakes up. What happens?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'X continues until it blocks or yields.', why: 'That holds only against tasks of equal or lower priority. Y at 80 outranks X at 50 and preempts it.' },
        { id: 'b', label: 'Y preempts X immediately.', why: 'Correct. The kernel always runs the highest-priority runnable RT task. 80 > 50, so Y takes the CPU at once.' },
        { id: 'c', label: 'They share the CPU with time slicing.', why: '`SCHED_FIFO` has no time slices. `SCHED_RR` does, but only among tasks of the same priority.' },
        { id: 'd', label: 'The scheduler compares their vruntimes.', why: 'RT tasks have no vruntime; that is the fair class (`SCHED_OTHER`).' },
      ],
      hint: '`SCHED_FIFO` is simple: the highest priority wins. No time slices, no vruntime.',
      solution: [
        'Y (priority 80) preempts X (priority 50) immediately. The kernel always runs the highest-priority runnable RT task.',
        'X stays at the head of the priority-50 queue and resumes when no higher-priority task is runnable.',
        '`SCHED_RR` adds time slices (100 ms by default), but only among tasks of the *same* priority.',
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
        ['\\text{A zombie exists because its parent has not called }', { id: 'wait', chips: ['\\texttt{kill()}', '\\texttt{wait()}', '\\texttt{exit()}', '\\texttt{fork()}'], answer: '\\texttt{wait()}', hint: 'The call that collects a child\'s exit status.' }, '.'],
        ['\\text{A zombie keeps its PID and its }', { id: 'what', chips: ['\\text{address space}', '\\text{open files}', '\\text{exit status}', '\\text{user stack}'], answer: '\\text{exit status}', hint: 'Everything else is freed at exit. What small piece of information is left for the parent?' }, '\\text{ until it is reaped.}'],
        ['\\text{When a parent exits first, its children are re-parented to }', { id: 'reparent', chips: ['\\text{the shell}', '\\texttt{init}\\text{ (PID 1)}', '\\text{the grandparent}', '\\texttt{kthreadd}'], answer: '\\texttt{init}\\text{ (PID 1)}', hint: 'The process that reaps all orphans.' }, '.'],
      ],
      solution: [
        'A zombie exists because its parent has not called `wait()` (or `waitpid()`). The child has exited, and its exit status waits to be collected.',
        'The zombie keeps its `task_struct` with the PID, exit status and resource usage. Its address space, open files and stack were freed at `exit()`.',
        'Orphans are re-parented to `init` (PID 1), or to the nearest ancestor marked as a child subreaper (such as `systemd --user`), which reaps them when they exit.',
      ],
    },

    // ===== 13 — Proc filesystem try ===================================================================
    {
      id: 'review-proc',
      kind: 'try',
      title: '/proc layout',
      say: 'The `/proc`{slash proc} filesystem exposes kernel data as files. Which file lists a process\'s memory regions?',
      prompt: 'Which `/proc` file shows the memory map (virtual address ranges) of the current process?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '`/proc/self/maps`', why: 'Correct. `/proc/self/maps` lists every VMA: address range, permissions, offset, device, inode and pathname.' },
        { id: 'b', label: '`/proc/self/status`', why: '`/proc/self/status` shows overall process info (name, state, PID, memory totals), not individual memory regions.' },
        { id: 'c', label: '`/proc/meminfo`', why: '`/proc/meminfo` shows system-wide memory statistics, not one process\'s mappings.' },
        { id: 'd', label: '`/proc/self/mem`', why: '`/proc/self/mem` gives raw access to the bytes of the address space; it does not list the regions.' },
      ],
      hint: 'You want a readable list of memory regions, not raw memory or system-wide statistics.',
      solution: [
        '`/proc/self/maps` lists every virtual memory area (VMA) of the process.',
        'Each line reads `start-end perms offset dev inode pathname`, for example `aaaab2c40000-aaaab2c48000 r-xp 00000000 b3:02 12345 /usr/bin/cat`.',
        '`/proc/self/status` has summary statistics, `/proc/meminfo` is system-wide, and `/proc/self/mem` is the raw memory, read with `lseek()` and `read()`.',
      ],
    },

    // ===== 14 — Priority inversion workout ============================================================
    {
      id: 'review-priority-inversion',
      kind: 'workout',
      title: 'Priority inversion',
      say: 'Three real-time tasks and one lock. Walk through the timeline step by step.',
      prompt: 'Three `SCHED_FIFO` tasks on one CPU: L (priority 10), M (priority 50) and H (priority 90). L holds lock Q.\n\n1. H wakes and needs lock Q. What happens?\n2. While H waits for Q, task M becomes runnable. Who runs?\n3. What is this problem called, and how does Linux fix it?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'H preempts L at once, then finds Q taken.',
        'Can M (priority 50) preempt L (priority 10)?',
        'The fix temporarily raises L\'s priority.',
      ],
      solution: [
        '**1.** H preempts L, tries to take Q, and blocks. L runs again so it can finish and release Q.',
        '**2.** M preempts L, because 50 > 10. H still waits for Q, and L cannot release it while M runs. A medium-priority task is delaying the highest-priority one, for as long as M likes: **priority inversion**.',
        '**3.** The fix is **priority inheritance**: while H waits for Q, L runs at H\'s priority, 90. M can no longer preempt L, so L finishes its critical section, releases Q, drops back to 10, and H runs.',
        'In Linux, `rt_mutex` implements inheritance; user space gets it with a `PTHREAD_PRIO_INHERIT` mutex (a PI futex). A plain kernel `mutex` does not inherit priority.',
      ],
      rubric: [
        'Says H preempts L and then blocks on Q.',
        'Explains that M preempts L, which delays H indirectly.',
        'Names priority inversion.',
        'Describes priority inheritance as the fix.',
      ],
    },

    // ===== 15 — Kernel sync blanks ====================================================================
    {
      id: 'review-sync-rules',
      kind: 'blanks',
      title: 'Synchronization rules',
      say: 'Three rules of kernel synchronization. Break them and you get a deadlock, a "scheduling while atomic" bug, or CPUs wasting time spinning.',
      prompt: 'Complete the kernel synchronization rules.',
      lines: [
        ['\\text{In interrupt context you must NOT }', { id: 'irq', chips: ['\\text{spin}', '\\text{sleep}', '\\text{read memory}', '\\text{call }\\texttt{printk}'], answer: '\\text{sleep}', hint: 'An interrupt handler is not a task the scheduler can put to sleep and wake later.' }, '.'],
        ['\\text{A spinlock should protect critical sections that are }', { id: 'spin', chips: ['\\text{long}', '\\text{short}', '\\text{recursive}', '\\text{sleeping}'], answer: '\\text{short}', hint: 'Other CPUs busy-wait while one holds the lock.' }, '.'],
        ['\\text{Data shared with an interrupt handler: lock it with }', { id: 'lock', chips: ['\\texttt{mutex\\_lock}', '\\texttt{spin\\_lock\\_irqsave}', '\\texttt{rcu\\_read\\_lock}', '\\texttt{down}'], answer: '\\texttt{spin\\_lock\\_irqsave}', hint: 'Disable interrupts on this CPU while you hold the lock.' }, '.'],
      ],
      solution: [
        'Interrupt handlers must not sleep: there is no task to put to sleep and wake later. That rules out mutexes, semaphores and `kmalloc(GFP_KERNEL)` in interrupt context.',
        'Spinlocks busy-wait, so critical sections must be short. A long one wastes the time of every CPU spinning on it.',
        '`spin_lock_irqsave` disables local interrupts, then takes the lock. Otherwise the handler could fire on the same CPU while the lock is held, spin on it forever, and deadlock.',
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
        'Hardware exception levels enforce it: EL0 (user) and EL1 (kernel) on AArch64. Page-table permissions stop EL0 code from touching kernel memory, and privileged instructions fault at EL0.',
        'It exists for isolation (a buggy app cannot corrupt the kernel), security (the kernel checks every permission) and stability (one crashing process does not take down the system).',
        'To get a kernel service, user code makes a system call: number in `w8`, arguments in `x0`–`x5`, then `svc #0`. The CPU switches to EL1, the kernel runs the handler, and the result comes back in `x0`.',
        'Crossing costs time: exception entry and exit, saving and restoring registers, and Spectre mitigations. A trivial syscall takes on the order of 100 ns to 1 µs.',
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
        { id: 'a', label: '`insmod hello.ko`', why: '`insmod` loads a module from an exact file path. It is real.' },
        { id: 'b', label: '`modprobe hello`', why: '`modprobe` loads a module by name and loads its dependencies first. It is real.' },
        { id: 'c', label: '`lsmod`', why: '`lsmod` lists the loaded modules. It is real.' },
        { id: 'd', label: '`modload hello.ko`', why: 'Correct: Linux has no `modload`. The tools are `insmod`, `rmmod`, `modprobe`, `lsmod` and `modinfo`.' },
      ],
      hint: 'List the real tools: insmod, rmmod, modprobe, lsmod, modinfo.',
      solution: [
        '`modload` does not exist. The standard module tools are:',
        '`insmod` / `rmmod`: load or unload by path, with no dependency handling.',
        '`modprobe` / `modprobe -r`: load or unload by name, with dependencies.',
        '`lsmod` lists the loaded modules; `modinfo` shows a module\'s metadata.',
      ],
    },

    // ===== 18 — Recap scene beat ======================================================================
    {
      id: 'recap',
      title: 'Review complete',
      scene(s) {
        const items = [
          recapItem(s, 'Syscall: `w8` number, `x0`–`x5` args, `svc #0`, `x0` result', 70, C.blue),
          recapItem(s, 'States: running, sleeping (S or D), stopped, zombie', 128, C.red),
          recapItem(s, '`fork()` copies, `wait()` reaps, orphans go to `init`', 186, C.red),
          recapItem(s, '`insmod`, `rmmod`, `modprobe`; `/proc` exposes the kernel', 244, C.teal),
          recapItem(s, 'Time: jiffy = 4 ms at HZ=250; `clock_gettime` gives ns', 302, C.orange),
          recapItem(s, 'Locks: mutex may sleep; IRQ data: `spin_lock_irqsave`', 360, C.yellow),
          recapItem(s, 'EEVDF: earliest eligible deadline runs; weight slows vruntime', 418, C.green),
          recapItem(s, 'RT: strict priority; inheritance fixes inversion', 476, C.green),
        ];
        const luck = s.text('Good luck on the exam!', { x: 480, y: 535, size: 30, color: C.purple, weight: 600, visible: false });
        return { items, luck };
      },
      steps: [
        {
          say: 'The syscall ABI: number in `w8`{w eight}, arguments in `x0`{x zero} through `x5`{x five}, trap with `svc #0`{svc zero}, result in `x0`{x zero}.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Process states: running, sleeping, stopped, and zombie. Sleep comes in two kinds: interruptible, S, like a read on an empty pipe, and uninterruptible, D, like a disk read.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`fork`{fork} copies the process, `wait`{wait} reaps the child. A zombie stays until it is reaped, and orphans are adopted by `init`{init}.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Module tools: `insmod`{insmod}, `rmmod`{rmmod}, `modprobe`{modprobe}; a module in use cannot be removed. `/proc`{slash proc} exposes kernel data as files.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Timing: at HZ 250 a jiffy is four milliseconds. `clock_gettime`{clock get time} gives nanoseconds, read from the 54 megahertz `cntvct_el0`{C N T V C T E L zero} counter.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Locks: a mutex when the critical section may sleep, a spinlock when it is short and must not, and `spin_lock_irqsave`{spin lock IRQ save} when an interrupt handler shares the data.',
          do: (s, o) => o.items[5].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The fair scheduler, EEVDF since Linux 6.6, runs the eligible task with the earliest virtual deadline. A heavier task\'s vruntime grows more slowly, so it gets more CPU time.',
          do: (s, o) => o.items[6].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Real-time scheduling, FIFO and round-robin, follows strict priority, and priority inheritance fixes priority inversion. Good luck on the exam!',
          do: async (s, o) => {
            await o.items[7].fadeIn({ shift: [-16, 0] });
            await o.luck.fadeIn();
          },
        },
      ],
    },
  ],
};
