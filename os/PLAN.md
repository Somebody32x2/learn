# Operating Systems: lecture plan

The design for every lecture in `course.js` (WashU CSE 4202, Operating Systems Organization). Authors turn
each entry below into `lectures/<id>.js` following `lectern/CONTRACT.md`. Beat ids here are final (they become
progress keys). Textbooks: Love's *Linux Kernel Development* (LKD, 2010, kernel 2.6.34 for concepts) and
Kerrisk's *The Linux Programming Interface* (LPI, 2010). All kernel-specific details target Linux 6.12 on
AArch64 (the Raspberry Pi 5 platform used in the course).

## Style guide for authors

**Voice.** A warm, precise professor sitting next to one student. Second person ("you"), contractions fine,
short sentences, one idea per `say` (1–3 sentences). Never "In this video", "welcome back", "smash", or filler
praise. Ask a question, then answer it ("So what does the kernel do? It…"). Name the picture before the
symbol: draw the diagram first, then state the definition or mechanism, then work a full example, then the
common mistake ("Here's the trap…"), then practice.

**Narration: math vs. code.** Use `$tex${spoken words}` ONLY for real math formulas (like
`$\text{vruntime} += \Delta t \times \frac{1024}{\text{weight}}${vruntime increases by delta t times
1024 over the weight}`). **Never put code through KaTeX** — `\texttt{}` breaks on `#`, `\n`, `%`, `&`.

For code identifiers, function names, register names, hex addresses, file paths, and commands in narration,
use the inline code syntax: `` `code`{spoken words} ``. The caption shows the code in a mono pill; the voice
reads the spoken words. Examples:
- `` `write`{write} `` — function name
- `` `sys_write`{sys write} `` — kernel function (underscores spoken as spaces)
- `` `x0`{x zero} ``, `` `w8`{w eight} `` — registers
- `` `svc #0`{svc zero} `` — instruction
- `` `0x7FFE_1A30`{hex 7 F F E 1 A 30} `` — hex address
- `` `/proc/self/maps`{proc self maps} `` — file path
- A bare `` `fork()` `` without `{…}` reads the identifier as-is.

**Code on stage.** Use `s.code(source, { lang, x, y, size })` for multi-line code listings. Languages:
`'c'`, `'sh'`, `'asm'`, `'plain'`, `'strace'`. Source is auto-escaped and syntax-highlighted (JetBrains Mono).
Methods: `c.highlightLines([3])` to emphasize a line, `c.clearHighlights()`. Never build code with `s.tex`
and `\texttt` — it cannot render `#include`, string escapes, or format specifiers.

**Notation.** Bit fields: `$\text{VPN}[38{:}30]${V P N bits 38 to 30}` (conceptual names stay as TeX
`\text{}`). Sizes: `$4\,\text{KB}${4 kilobytes}`, `$512${512}` entries. Kernel config:
`` `CONFIG_PREEMPT`{config preempt} ``. Process states: `` `TASK_RUNNING`{task running} ``.

**Colors** (`C` from `core/stage.js`, always semantic, never decorative):
- `C.blue` — user space, given data, the first object, parent process.
- `C.red` — kernel space, the second object, child process.
- `C.green` — the result, success, the answer, running state.
- `C.yellow` — attention: the entry/field being examined now, the trap, the current action.
- `C.purple` — privileged mode, special mechanisms (RCU, io_uring rings, interrupt context).
- `C.teal` / `C.orange` — third and fourth objects when blue/red are taken.
- `C.muted` — ghosts, labels, completed/done items, zombie state.

**Components.** This course uses basic stage primitives (no viz/matrix.js or viz/plane.js). Build diagrams
with `s.rect`, `s.arrow`, `s.line`, `s.text`, `s.tex`, `s.code`, `s.dot`, `s.circle`, `s.brace`,
`s.surround`, `s.defCard`, `s.stamp`. Use helper functions at module top level to build recurring diagram types:
- **Code listings:** `s.code(source, { lang: 'c', x, y, size: 24 })` with `highlightLines([n])`. Never `s.tex`
  with `\texttt`. Source is a plain JS string — `\n` for newlines, escapes work naturally.
- **Bit fields:** a row of colored `s.rect` segments with `s.text` labels (font: 'mono' for hex addresses).
- **Memory layouts:** stacked `s.rect` regions (text, data, heap, stack) with addresses on the left.
- **Process boxes:** `s.rect` with `s.text` labels for PID, state, name.
- **Timelines:** horizontal `s.rect` segments colored per-process for Gantt charts.
- **State diagrams:** `s.circle` nodes with `s.arrow` transitions, labels on the arrows.
- **Trees:** `s.rect` or `s.circle` nodes connected by `s.arrow`/`s.line` for process trees, page tables.
- **Shell/strace output:** `s.code(output, { lang: 'strace', x, y, size: 22 })`.

**Pacing.** 12–20 beats per lecture; an interlude after every 3–5 scene beats; scene beats 2–5 steps.
One new object per step. Every lecture: intuition → mechanism → worked example → mistake/trap → summary.
Exactly one `explain` per lecture; one or two `workout`s; the rest `try`/`blanks`.

---

## Visual components

Shared diagram patterns used across OS lectures. Each is built from basic stage primitives — no custom
viz module is needed.

**Code listings** (`s.code`). Multi-line source code with syntax highlighting. Languages: `c`, `sh`, `asm`,
`asm-att` (x86-64 AT&T), `plain`, `strace`. Font: JetBrains Mono via `--code`. Line highlighting:
`c.highlightLines([3])`.

```js
const c = s.code('#include <unistd.h>\nint main() {\n  write(1, "hello\\n", 6);\n  return 0;\n}', {
  lang: 'c', x: 480, y: 300, size: 24, anchor: [0.5, 0.5], visible: false,
});
await c.write();              // reveal left → right
c.highlightLines([3]);        // emphasize the write() line
```

**Bit fields** (row of `s.rect`). Used for virtual addresses, page table entries, ELF headers.
Each field is a colored `s.rect` with an `s.text` label above and a hex/bin value below.

**Memory layouts** (stacked `s.rect`). Vertical column of regions: stack at top (high addresses), heap growing
up, text at bottom. Address labels on the left in mono font.

**Process boxes** (`s.rect` + `s.text`). Colored rectangles for processes: blue = parent, red = child.
PID label inside. Used for fork/exec animations and process trees.

**Timelines / Gantt charts** (horizontal `s.rect` segments). Each process gets a color. Width = time slice.
Used in scheduling lectures (CFS, EEVDF, FIFO, RR, EDF).

**State diagrams** (`s.circle` + `s.arrow`). Circular nodes for states (RUNNING, SLEEPING, etc.),
arrows for transitions. Labels on the arrows (schedule, sleep, wake_up, signal, exit).

**Trees** (`s.rect`/`s.circle` + `s.line`/`s.arrow`). Used for process trees (init → systemd → shell),
page table walks (L1 → L2 → L3 → PFN), and directory trees (/proc, /sys, VFS).

**Shell / strace output** (`s.code` with `lang: 'strace'` or `'plain'`). No syntax highlighting but
rendered in JetBrains Mono. Used for strace demos, /proc/self/maps, perf stat output.

---


# Unit 1 · The Linux kernel

## 1. `linux-intro` — What is an operating system? (LKD 1–2 · 14 min)

**Goals**
- Understand the OS role: abstraction, resource management, isolation, security
- Compare monolithic and microkernel architectures
- Navigate the Linux source tree
- Distinguish privilege levels EL0 and EL1

**Misconceptions:** Students confuse "kernel" with "operating system." They assume user programs talk directly to hardware. They think microkernels are strictly better because "smaller = safer."

**Beats**
1. `scene` **os-layers** — *Three layers of a computer.*
   Stage: three stacked rounded rects — Hardware (muted, y 400), Operating System (purple, y 280), Applications (blue, y 160) — each 560 × 80, centered labels.
   Steps: (1) "At the bottom sits the hardware — CPU, memory, disks, network cards." → fade in hw rect + label.
   (2) "The OS sits on top. It talks to hardware so apps don't have to." → fade in OS rect + label.
   (3) "Applications live at the top. They ask the OS for everything." → fade in apps rect + label.

2. `scene` **monolithic-vs-micro** — *Monolithic vs microkernel.*
   Stage: left — large purple "Monolithic" rect with File systems, Networking, Drivers, Scheduler labels + "all in kernel space"; right — small teal "Microkernel" core (IPC + scheduling) with two blue user-space server boxes (FS server, Net server) + "services in user space".
   Steps: (1) "Monolithic puts everything into one big privileged binary." → fade in left side.
   (2) "Microkernel keeps the core tiny. Everything else runs as user-space servers." → fade in right side.
   (3) "Linux is monolithic. A bug in any driver can crash the whole kernel." → indicate monoBox.

3. `scene` **source-tree** — *The Linux source tree.*
   Stage: "linux/" root at top; 6 branches with arrows to arch/ (red), kernel/ (purple), mm/ (teal), fs/ (green), drivers/ (orange), net/ (blue), each with description.
   Steps: (1) "Starts at a single root directory." → fade root. (2) "Six key subdirectories." → sequentially draw arrows + labels. (3) "drivers/ is the largest — over half the lines." → indicate drivers label.

4. `try` **try-kernel** — "Two of these run inside the Linux kernel. Which pair?"
   answer `{ type: 'choice', value: 'ext4-tcp' }`. Choices: `ext4-tcp` ✓ ("Both compiled into kernel or loaded as modules."), `bash-firefox` ("Both user-space."), `ext4-firefox` ("ext4 kernel, Firefox user-space."), `bash-tcp` ("TCP/IP kernel, bash user-space.").
   Hint: Which live in `drivers/` or `net/` vs which you launch from a terminal? Solution: ext4 under fs/, TCP/IP under net/; bash and Firefox are user-space.

5. `scene` **privilege-levels** — *Privilege levels: EL0 and EL1.*
   Stage: blue "EL0 — User mode" rect (top, "applications run here"), dashed yellow separator, red "EL1 — Kernel mode" rect (bottom, "full hardware access").
   Steps: (1) "On ARM64, user programs run at EL0." → fade EL0. (2) "Dashed line marks the privilege boundary." → draw separator. (3) "Kernel runs at EL1 with full hardware access." → fade EL1.

6. `scene` **why-isolation** — *Why isolation matters.*
   Stage: Process A (blue) and Process B (teal) rects at top, each labeled "own address space", separated by dashed yellow wall; large red Kernel rect below; blue and teal arrows descending from each process into the kernel.
   Steps: (1) "Each process gets its own private address space. Process A cannot see Process B's memory." → fade processes + wall.
   (2) "The kernel sits below both and enforces the boundary." → fade kernel.
   (3) "When a process needs a resource, it asks the kernel through a system call." → draw arrows.

7. `workout` **workout-layers** — "Name three things the kernel manages on behalf of user programs."
   answer `{ type: 'proof' }`. Hints: "Think about CPU time, storage, communication." / "Consider the source tree subdirectories."
   Solution: Any three of memory, CPU scheduling, file systems, networking, devices/drivers, process creation, security/permissions.

8. `explain` **explain-os-role** — "In your own words, explain what an operating system does and why we need one."
   Points: (1) Abstracts hardware so every program doesn't need its own disk or network driver.
   (2) Manages resources — sharing CPU, memory, and devices among many processes.
   (3) Isolates processes so a bug in one can't corrupt another.
   (4) Enforces security: only authorised operations cross the privilege boundary.

---

## 2. `syscalls` — System calls (LKD 5, LPI 3 · 15 min)

**Goals**
- Understand the user-kernel boundary and privilege levels
- Trace the path of a system call from userspace into the kernel and back
- Read strace output and identify syscall arguments and return values
- Know the AArch64 syscall ABI: number in w8, args in x0–x5, svc #0, return in x0

**Misconceptions:** Students think `printf` is a syscall. They confuse x86 and ARM syscall numbers. They assume syscalls are free.

**Beats**
1. `scene` **user-kernel-split** — *User space and kernel space.*
   Stage: blue user rect (top) with 4 app boxes (shell, gcc, firefox, your program); red kernel rect (bottom) with 4 services (scheduler, VFS, net stack, drivers); dashed boundary; yellow crossing arrows.
   Steps: (1) "Top half is user space — your programs." → fade user rect + apps. (2) "Bottom half is kernel space — scheduler, FS, net, drivers." → fade kernel rect + services. (3) "Dashed line separates them. Only system calls cross." → draw boundary + arrows.

2. `scene` **privilege-rings** — *Privilege rings and exception levels.*
   Stage: left — concentric circles (outer Ring 3/blue, inner Ring 0/red); right — ARM EL0–EL3 list; yellow note "syscalls cross EL0 → EL1".
   Steps: (1) "x86: ring 3 user, ring 0 kernel." → fade rings. (2) "ARM: EL0 user, EL1 kernel; higher for hypervisors." → fade ARM labels. (3) "Syscall = controlled crossing EL0→EL1." → fade note.

3. `scene` **write-example** — *The write() system call.*
   Stage: title "write(1, \"hello\\n\", 6)"; C code (5 lines) left; libc wrapper box → kernel sys_write box → return label right, with arrows.
   Steps: (1) "Tiny C program calls write with fd 1, hello newline, length 6." → fade title + code. (2) "libc wraps it: loads registers, executes svc #0." → fade libc box. (3) "Kernel runs sys_write, validates fd, copies bytes, returns 6." → animate kernel + return.

4. `try` **try-boundary** — "Which runs in kernel mode?"
   answer `{ type: 'choice', value: 'b' }`. Choices: `a` printf() ("libc, formats in user space then calls write"), `b` read() ✓ ("syscall, enters kernel for fd + data copy"), `c` malloc() ("user-space heap, may call brk internally"), `d` strlen() ("pure user-space memory scan").
   Hint: Only actual syscalls cross. Solution: read() must enter kernel to access fd table and copy data.

5. `scene` **syscall-path** — *Anatomy of a syscall (AArch64).*
   Stage: 7 stacked step boxes — ① app calls write (blue), ② libc w8←64 (blue), ③ x0–x2 args (blue), ④ svc #0 (yellow), ⑤ sys_call_table[64] (red), ⑥ sys_write runs (red), ⑦ return to EL0 (green); arrows between; dashed boundary line between ③–④.
   Steps: (1) "App calls write; libc loads 64 into w8." → steps 1–2. (2) "Args in x0–x5; svc #0 traps." → steps 3–4 + boundary. (3) "Kernel indexes table, runs sys_write." → steps 5–6. (4) "Return value in x0, back to EL0." → step 7.

6. `scene` **call-table** — *The system call table.*
   Stage: "sys_call_table[]" title; 6 rows (56 openat, 57 close, 63 read, 64 write, 93 exit, 220 clone); yellow highlight on write row; "w8 = 64" label; note "Each architecture has its own table."
   Steps: (1) "Array of function pointers indexed by syscall number." → fade rows. (2) "w8=64 → sys_write." → highlight + lookup. (3) "Each arch has its own numbering." → note.

7. `blanks` **blanks-abi** — "Complete the AArch64 syscall ABI."
   Lines: "Syscall number in register [blank: `w8`]" (chips: w8, x0, x7) / "First argument in [blank: `x0`]" (chips: x0, x1, w8) / "Trap instruction is [blank: `svc #0`]" (chips: svc #0, int 0x80, syscall).
   Solution: w8 = number; x0–x5 = args; svc #0 traps to EL1.

8. `scene` **strace-demo** — *Reading strace output.*
   Stage: "$ strace ./hello" header; two output lines (write, exit_group); colored highlights — green (name), blue (args), yellow (return); detail text; tip lines for -e trace and -c.
   Steps: (1) "strace intercepts every syscall." → fade header + lines. (2) "Name, arguments, return value." → show highlights. (3) "fd 1=stdout, 6 bytes. Filter with -e trace, summarize with -c." → detail + tips.

9. `scene` **error-path** — *When a syscall fails.*
   Stage: strace line `open(...) = -1 ENOENT`; three boxes: "kernel returns negative" (red) → "libc sets errno" (yellow) → "perror() prints message" (green); C code with error check.
   Steps: (1) "open can't find file: -1 ENOENT." → strace line. (2) "Kernel returns negative; libc sets errno." → boxes + arrows. (3) "Check returns, use perror." → code.

10. `try` **try-strace** — "Given `read(3, \"ELF...\" , 512) = 512` — what happened?"
    answer `{ type: 'choice', value: 'c' }`. Choices: `a` Wrote 512 to fd 3 ("syscall is read"), `b` Read from stdin ("fd 3 ≠ stdin"), `c` Read 512 bytes from fd 3 ✓ ("read(3,buf,512)=512"), `d` Failed because ELF ("return 512 = success").
    Hint: Return value is positive. Solution: read from fd 3, 512 bytes; likely loading a shared library.

11. `scene` **cost-of-syscall** — *The cost of a system call.*
    Stage: title; timeline with 5 phase boxes (save regs, switch EL1, kernel work, switch EL0, restore regs); 4 cost bullets (register save ~tens ns, TLB flush, cache pollution, Spectre mitigations); punchline "~100–1000 ns per syscall."
    Steps: (1) "Every crossing has overhead." → timeline + phases. (2) "TLB, cache, Spectre mitigations." → cost items. (3) "100–1000 ns. Batch: one writev > ten writes." → punchline.

12. `workout` **workout-trace** — "Given `write(4, \"HTTP/1.1 200 OK...\" , 238) = 238` — identify fd, bytes requested, bytes written."
    answer `{ type: 'proof' }`. Hints: first arg=fd; third arg=count; after `=`=return.
    Solution: fd=4, requested=238, returned=238. If return < 238 → short write, retry needed.

13. `explain` **explain-boundary** — "Why does the user-kernel boundary exist?"
    Points: isolation (buggy programs can't corrupt kernel); hardware protection (only kernel programs MMU); stability (one crash ≠ system down); security (kernel enforces permissions user code can't bypass).

14. `scene` **recap** — *Recap.* Stage: 5 sequential bullet-point texts.
    Steps: (1) "User/kernel split by EL0/EL1." (2) "Syscall path: w8, x0–x5, svc #0, handler, return in x0." (3) "strace: name(args)=return; negative → errno → perror." (4) "100–1000 ns per crossing; batch when you can. Next: kernel modules and /proc."

---

## 3. `modules` — Kernel modules and /proc (LKD 6, 17 · 14 min)

**Goals**
- Understand loadable kernel modules and why they exist
- Write a minimal module with init, exit, and MODULE_LICENSE
- Navigate /proc and sysfs to inspect kernel state
- Use lsmod, insmod, and rmmod to manage modules at runtime

**Misconceptions:** Modules run in kernel space, not user space. Removing a module can be blocked by dependents. /proc ≠ /sys.

**Beats**
1. `scene` **why-modules** — *Why loadable modules?*
   Stage: large red "Monolithic Kernel" rect with 12 driver labels (USB, NVMe, GPU, Bluetooth, WiFi, Audio, ext4, btrfs, Crypto, Firewall, Virtio, I²C); yellow "Every driver compiled in → huge binary, slow boot" at bottom.
   Steps: (1) "Linux is monolithic — all subsystems share one address space." → fade kernel. (2) "Needs drivers for every piece of hardware." → fade driver labels. (3) "Compiling everything in → huge binary, slow boot." → fade problem text.

2. `scene` **module-skeleton** — *Minimal kernel module.*
   Stage: C code (15 lines: includes, hello_init with pr_info, hello_exit with pr_info, module_init, module_exit, MODULE_LICENSE); three annotations on right (green "← entry point", yellow "← cleanup", purple "← required or taints").
   Steps: (1) "Simplest possible kernel module." → write code. (2) "module_init registers load-time entry." → highlight + annotate. (3) "module_exit registers cleanup." → highlight + annotate. (4) "MODULE_LICENSE mandatory; without it kernel taints." → highlight + annotate.

3. `scene` **load-unload** — *Loading and unloading.*
   Stage: red Kernel rect; blue hello.ko rect outside; insmod/rmmod/lsmod command labels.
   Steps: (1) "Kernel running." → fade kernel. (2) "insmod loads .ko into kernel memory." → animate module in + label. (3) "rmmod calls exit, removes module." → animate out. (4) "lsmod lists loaded modules." → show lsmod.

4. `try` **try-module** — "Module has module_init but no module_exit. What happens?"
   answer `{ type: 'choice', value: 'cant-remove' }`. Choices: `cant-remove` ✓ ("No exit function, refuses removal."), `wont-load` ("module_exit optional for loading."), `crash` ("Kernel marks permanent; no crash.").
   Hint: What does rmmod need to call? Solution: Kernel marks module permanent; rmmod refuses.

5. `scene` **exported-symbols** — *Exported symbols.*
   Stage: red "Kernel core" with printk/kmalloc/register_chrdev symbols; Module A (blue) and Module B (teal) below with arrows up; note "EXPORT_SYMBOL(fn) makes fn available."
   Steps: (1) "Kernel exports symbols modules can call." → fade kernel + symbols. (2) "Modules link against them at load time." → fade modules + arrows. (3) "EXPORT_SYMBOL makes a function visible." → note.

6. `scene` **proc-interface** — *The /proc filesystem.*
   Stage: "/proc" root; children cpuinfo, meminfo, self/, modules, 1/ with arrows; under self/: maps, status, fd/; note "Virtual FS — kernel callbacks, not disk."
   Steps: (1) "/proc exposes kernel and process data." → root. (2) "cpuinfo, meminfo, modules, per-process dirs." → children. (3) "/proc/self links to calling process." → self children. (4) "No files on disk — reads trigger callbacks." → note.

7. `blanks` **blanks-module** — "Fill in the blanks for module management."
   Lines: "Load .ko with [blank: insmod]." / "List modules with [blank: lsmod]." / "Macro [blank: module_init] registers init."
   Solution: insmod loads .ko; lsmod reads /proc/modules; module_init tells kernel which function to call.

8. `scene` **sysfs-kobjects** — */sys and kobjects.*
   Stage: "/sys" root; children bus/, class/, devices/, module/, kernel/; notes "dir = kobject" / "file = one attribute"; example `cat /sys/module/hello/refcnt → 0`.
   Steps: (1) "/sys mirrors kernel object model." → root + dirs. (2) "Dir = kobject; file = attribute." → notes. (3) "Read a module's refcount from sysfs." → example.

9. `scene` **proc-module** — *Creating a /proc entry.*
   Stage: C code (20 lines) with proc_ops struct, my_show callback, proc_create call; annotations "Called in module_init" and "Kernel calls my_show on each read."
   Steps: (1) "proc_create adds your file under /proc." → write code. (2) "Called in module_init." → highlight + annotate. (3) "On read, kernel invokes proc_ops → my_show → seq_printf." → highlight + annotate.

10. `workout` **workout-proc** — "Run `cat /proc/self/maps`. Find the stack segment — address range and how to identify it."
    answer `{ type: 'proof' }`. Hints: "Look for [stack]." / "Address range = two hex values at start."
    Solution: Line ends `[stack]`; `rw-p` permissions; kernel adds label for main thread's stack.

11. `explain` **explain-modules** — "Why modules instead of compiling everything in, or using a microkernel?"
    Points: keeps base kernel small (saves memory/boot); load/unload at runtime without reboot; no message-passing overhead (unlike microkernel); tradeoff: buggy module crashes whole kernel.

---

## 4. `processes` — Processes (LKD 3, LPI 24–26 · 16 min)

**Goals**
- Know what a process is: a task_struct plus an address space
- Trace the fork/exec/wait lifecycle
- Read a process tree and identify parent-child relationships
- Understand process states: running, sleeping, stopped, zombie

**Misconceptions:** Processes ≠ programs (program = file, process = running instance). fork uses COW, not eager copy. Zombies are normal; only unreaped ones are a problem.

**Beats**
1. `scene` **what-is-process** — *What is a process?*
   Stage: blue "Process" box (300 × 480) with 5 field rows — PID 4217 (ink), State: running (green), Memory map (purple), Open files (teal), Credentials (orange); aside "A process is a running program: code + data + kernel bookkeeping."
   Steps: (1) "A process is a running program wrapped in bookkeeping." → draw box + aside. (2) "PID and current state." → draw first 2 rows. (3) "Memory map, file table, credentials." → remaining rows.

2. `scene` **task-struct** — *The task_struct.*
   Stage: "struct task_struct" header; 6 field rows (pid_t pid, __state, mm_struct *mm, task_struct *parent, list_head children, files_struct *files) with descriptions; note "Every field lives in kernel memory."
   Steps: (1) "Every process is a task_struct — over 700 bytes. Key: pid, state." → header + first 2 rows. (2) "mm → address space; parent + children list." → rows 3–5. (3) "Open file table. All in kernel memory." → row 6 + note.

3. `scene` **process-states** — *Process state diagram.*
   Stage: 5 circles — R/RUNNING (green, top), S/INTERRUPTIBLE (blue, left), D/UNINTERRUPTIBLE (purple, center), T/STOPPED (yellow, right), Z/ZOMBIE (red, bottom); 7 labeled arrows (sleep, wake_up/signal, I/O wait, I/O done, SIGSTOP, SIGCONT, exit()).
   Steps: (1) "Every process in exactly one state. Green = running/ready." → R circle. (2) "Interruptible sleep (signal wakes); uninterruptible (I/O must finish)." → S + D + 4 arrows. (3) "SIGSTOP freezes; SIGCONT resumes. exit() → zombie: dead, not reaped." → T + Z + arrows.

4. `try` **try-states** — "Process called read() on slow disk. What state?"
   answer `{ type: 'choice', value: 'D' }`. Choices: `R` ("Can't run while waiting."), `S` ("Disk I/O must not be interrupted."), `D` ✓ ("Disk I/O completes atomically."), `T` ("SIGSTOP, not I/O.").
   Hint: Can a signal safely interrupt a DMA transfer? Solution: TASK_UNINTERRUPTIBLE — kernel can't let signal break half-finished transfer.

5. `scene` **fork-animation** — *fork(): one becomes two.*
   Stage: parent box (blue, PID 100, memory map, fd table, `pid_t p = fork()`) left; child box (red, PID 101, COW memory, shared fd, same code) right; yellow fork arrow; return annotations (101 to parent, 0 to child); note.
   Steps: (1) "Parent PID 100 calls fork()." → draw parent. (2) "fork() duplicates: child PID 101, COW memory, shared files." → arrow + child + note. (3) "Returns twice: 0 to child, child's PID to parent." → annotations.

6. `scene` **exec-animation** — *exec(): a new program.*
   Stage: child box (PID 101) with old contents (old text/data/heap/stack) replaced by new (new .text ls/data/heap/stack); "execve(\"/bin/ls\", ...)" label; "PID stays the same!" note; aside about keeping PID/parent/fds.
   Steps: (1) "After fork, child is a clone running parent's code." → child + old contents. (2) "exec() throws away address space, loads /bin/ls." → fade old, show new + exec label. (3) "PID stays 101. Same task_struct, new memory map." → indicate PID + notes.

7. `blanks` **blanks-fork** — "Fill in fork() return values."
   Lines: "fork() returns [blank: 0] to child" / "[blank: child's PID] to parent" / "On failure, returns [blank: -1]."
   Solution: 0 to child; child's PID to parent; -1 on failure.

8. `scene` **process-tree** — *The process tree.*
   Stage: tree — init (PID 1, green) → systemd-logind, sshd, cron (red); sshd → bash (blue), sshd-session (red); bash → ls, grep (blue); note "Every process has a parent. Only init is its own ancestor."
   Steps: (1) "Tree rooted at init — PID 1." → init. (2) "Init spawns services." → level 2. (3) "SSH → session → shell → ls, grep. Every arrow = fork." → remaining + note.

9. `scene` **wait-exit** — *exit() and wait(): the reaping dance.*
   Stage: parent/child vertical timelines; child: exit(0) → Z (zombie) + "task_struct remains"; parent: wait(&status) → reap arrow → "child fully gone"; orphan note.
   Steps: (1) "Child exits → zombie (task_struct kept)." → timelines + exit + zombie. (2) "Parent wait() reaps zombie — child truly gone." → wait + reap. (3) "Parent dies first → reparent to init. Never wait → zombies pile up." → orphan note.

10. `try` **try-zombie** — "What creates a zombie?"
    answer `{ type: 'choice', value: 'no-wait' }`. Choices: `no-wait` ✓ ("Exists between exit() and wait()."), `kill-9` ("Becomes zombie only until parent waits."), `parent-dies` ("Reparented to init which always waits."), `fork-fail` ("No child created.").
    Hint: Which two syscalls form a pair? Solution: Child exit() + parent hasn't wait()ed; kernel keeps task_struct for exit status.

11. `scene` **fork-exec-wait** — *The full pattern: fork → exec → wait.*
    Stage: parent timeline (blue, full) + child timeline (red, partial); fork dot+arrow; exec dot on child; wait brace on parent (blocked); exit dot on child; reap arrow; summary text.
    Steps: (1) "Parent forks — two processes." → timelines + fork. (2) "Child exec()s; parent wait()s and blocks." → exec + wait. (3) "Child exits, wait returns. The whole lifecycle." → exit + reap + summary.

12. `workout` **workout-tree** — "P runs `fork(); if(fork()==0) exit(0); fork(); wait(NULL);` — after wait, how many alive? Zombies?"
    answer `{ type: 'text' }`. Hints: "First fork creates C1 which also runs remaining forks." / "Second fork's child exits — does anyone wait?" / "Draw the tree carefully."
    Solution: 6 alive, 1 zombie (C3, child of C1 which never called wait).

13. `scene` **copy-on-write** — *Copy-on-write in detail.*
    Stage: parent PTE (blue, R/O), physical pages (green, 3 pages), child PTE (red, R/O) — all arrows to same pages; "child writes page 1" → page fault → new yellow copy page; note "No memory copied at fork(). Shared until someone writes."
    Steps: (1) "After fork, both page tables → same physical pages, all R/O." → parent PTEs + pages. (2) "Child's table is a copy — same arrows. No duplication. COW." → child PTEs. (3) "Child writes page 1 → fault → kernel copies just that page." → write label + new page + note.

14. `explain` **explain-fork** — "Why fork+exec instead of single 'create process'? What does COW give?"
    Points: two-step lets child set up fds/signals between fork and exec; shell redirects stdout between fork and exec transparently; COW makes fork nearly free (pages shared until modified); alternative (CreateProcess) needs large parameter struct up front.

---

# Unit 2 · Time, tracing & synchronization

## 5. `timing` — Time sources and timing (LKD 11, LPI 23 · 14 min)

**Goals**
- Identify the hardware clocks Linux relies on
- Explain jiffies, HZ, and the timer wheel
- Contrast hrtimers with tick-based timers
- Use clock_gettime and perf counters for measurement

**Misconceptions:** Students confuse wall-clock time (RTC) with monotonic counters; assume all timers have nanosecond precision; forget that benchmarking overhead can dominate short measurements.

**Beats**
1. `scene` **hardware-clocks** — *Hardware clocks.*
   Stage: three boxes — blue RTC ("battery-backed wall-clock"), red System Timer ("periodic interrupt PIT/APIC/ARM"), green Perf Counter ("cycle-accurate TSC/CNTVCT"); dashed timeline + boot note below.
   (1) "Linux depends on three kinds of hardware clock." → fade in RTC. (2) "RTC keeps wall-clock time even when off." → indicate RTC. (3) "System timer fires periodic interrupts — the heartbeat." → fade in System Timer. (4) "Performance counter counts CPU cycles." → fade in Perf Counter. (5) "At boot RTC seeds system clock, then timers take over." → timeline + note.

2. `scene` **jiffies-hz** — *Jiffies and HZ.*
   Stage: mono "jiffies" title, counter "0", tick arrow, C code `#define HZ 250`, green math note "1 tick = 1/HZ = 4 ms".
   (1) "The kernel maintains a global counter called jiffies." → fade in title + counter.
   (2) "Every timer interrupt — called a tick — increments it by one." → draw tick arrow + label.
   (3) "The constant HZ sets how many ticks happen per second." → write C code.
   (4) "With HZ equal to 250, each tick is four milliseconds." → fade in math note.

3. `scene` **timer-wheel** — *The timer wheel.*
   Stage: 8 coloured buckets (4 blue near, 4 red far) with ms-range labels, yellow/orange timer dots, cascade note.
   (1) "The kernel organises pending timers into a timer wheel — an array of buckets sorted by expiry." → fade in title + buckets.
   (2) "Each bucket covers a range of ticks." → fade in ms-range labels.
   (3) "Timers that expire soon land in fine-grained near buckets." → fade in near timer dots.
   (4) "Far-off timers go in coarser outer buckets and cascade inward as their deadline approaches." → fade in far dot + cascade note.

4. `try` **try-resolution** — "If HZ is 250, what is the finest timer resolution the jiffies counter can express?"
   answer `{ type: 'choice', value: '4ms' }`.
   Choices: `1ms` (why: "1 ms would require HZ = 1000"), `4ms` ✓ (why: "1/250 s = 4 ms per tick"), `10ms` (why: "10 ms corresponds to HZ = 100"), `1us` (why: "microsecond precision needs hrtimers, not jiffies").
   Hint: Divide one second by HZ.
   Solution: 1 s ÷ 250 = 4 ms. Any event shorter than one tick is invisible to jiffies.

5. `scene` **hrtimers** — *High-resolution timers.*
   Stage: dashed tick line with 8 blue dots (4 ms apart); green hrtimer line with two dots between ticks; hrtimer C API code.
   (1) "Jiffies-based timers can only fire on tick boundaries." → fade in tick line + dots + label.
   (2) "High-resolution timers bypass the tick entirely and program the hardware directly." → draw green line + dots + label.
   (3) "They can fire at arbitrary points between ticks — with nanosecond resolution." → indicate green dots.
   (4) "Here is the kernel API — initialise, then start with a duration in nanoseconds." → write hrtimer C code.

6. `scene` **clock-gettime** — *clock_gettime and the vDSO.*
   Stage: left — user-space box over kernel box with red syscall arrow ("slow"); right — green vDSO page box with fast-read arrow ("no syscall!"); C code.
   (1) "Normally reading the clock means a system call from user space into the kernel." → fade in user/kernel + syscall arrow.
   (2) "Linux avoids that overhead with the vDSO — a kernel page mapped into every process." → fade in vDSO box.
   (3) "The kernel updates the time data on each tick. User code just reads memory — no mode switch." → draw fast arrow.
   (4) "clock_gettime with CLOCK_MONOTONIC resolves through the vDSO in about twenty nanoseconds." → write C code.

7. `blanks` **blanks-timing** — *Fill in the timing.*
   "The kernel tick counter is called [blank: jiffies]."
   "With HZ=250, each tick is [blank: 4] ms."
   "High-resolution timers use the [blank: hrtimer] subsystem."
   Solution: jiffies; 4 (1000 ÷ 250); hrtimer — programs hardware directly for sub-tick precision.

8. `scene` **perf-counters** — *Hardware performance counters.*
   Stage: blue CPU-core box; four register rows (green cycles, teal instructions, orange cache-misses, yellow branch-misses) each with value "0"; `perf stat` shell command.
   (1) "Modern CPUs have dedicated hardware registers that count micro-architectural events." → fade in CPU box.
   (2) "Each register tallies a specific event — cycles, instructions retired, cache misses, branch mispredictions." → fade in register rows.
   (3) "The perf tool reads these counters with minimal overhead." → write perf command.

9. `scene` **benchmarking** — *Benchmarking pitfalls.*
   Stage: red "Pitfalls" title; four numbered items with yellow heading + muted description each.
   (1) "Benchmarking on modern hardware is full of traps." → fade in title.
   (2) "Timer overhead: clock_gettime ~20 ns dominates short measurements." → item 1.
   (3) "Frequency scaling: turbo boost changes MHz mid-run → unstable cycle counts." → item 2.
   (4) "Core migration: thread moves to another core → TSC may jump." → item 3.
   (5) "Cold caches: first run fills caches — subsequent runs are faster." → item 4.

10. `workout` **workout-timing** — *CPI and cache miss rate.*
    "perf stat reports: 2.4B cycles, 1.2B instructions, 50M cache refs, 5M cache misses. Calculate CPI and cache miss rate (%)."
    answer `{ type: 'proof' }`.
    Hints: CPI = cycles ÷ instructions; miss rate = misses ÷ refs × 100.
    Solution: CPI = 2.0; cache miss rate = 10%. CPI of 2 suggests pipeline stalls; 10% miss rate is a likely cause.

11. `explain` **explain-time** — *Why both resolutions?*
    "Linux keeps both coarse jiffies and high-resolution timers. Why not use only hrtimers?"
    Points: jiffies cheap (single global counter, no per-timer hardware programming); most kernel timeouts only need ms precision; hrtimers cost more (hardware comparator per event); timer wheel batches coarse work efficiently; jiffies save power (CPU stays in deep sleep longer).

---

## 6. `tracing` — Kernel tracing: ftrace and eBPF (LKD 18 · 15 min)

**Goals**
- ftrace function and event tracing
- Tracepoints, kprobes, and uprobes
- bpftrace one-liners for live inspection
- Static vs dynamic instrumentation tradeoffs

**Misconceptions:** Students think kernel debugging requires recompilation; confuse tracepoints (static, stable ABI) with kprobes (dynamic, fragile); assume eBPF is only for networking.

**Beats**
1. `scene` **why-trace** — *You can't printf the kernel.*
   Stage: red kernel rect (bottom), blue user-space rect (top), dashed privilege boundary, yellow question text.
   (1) "Kernel runs in privileged mode — normal debug tools can't reach it." → kernel + boundary. (2) "User-space programs live above." → user-space box. (3) "How do we observe inside the kernel without modifying source?" → question.

2. `scene` **ftrace-basics** — *ftrace: the kernel's built-in tracer.*
   Stage: two shell code blocks — tracefs path listing; function tracer output showing do_sys_open and vfs_read; "zero install" note.
   (1) "ftrace lives in a special filesystem already mounted on every modern Linux box." → write tracefs path code.
   (2) "Set the tracer to function and read the trace file — you see every kernel function call." → write enable/output code.
   (3) "No packages to install. ftrace is compiled right into the kernel." → fade in note.

3. `scene` **tracepoints** — *Tracepoints: static instrumentation.*
   Stage: blue "Kernel source" rect with two C tracepoint calls inside; green description "Stable ABI — safe for tools to rely on"; count note "~2000+".
   (1) "Tracepoints are hooks that kernel developers place at important locations in the source." → fade in source box.
   (2) "trace_sched_switch fires every time the scheduler picks a new task." → write first tracepoint.
   (3) "trace_net_dev_xmit fires when a packet leaves a network device." → write second tracepoint.
   (4) "Because developers maintain them, tracepoints are stable — tools can depend on their arguments." → fade in description.
   (5) "A typical kernel has over two thousand of them." → fade in count.

4. `try` **try-tracepoint** — "Which of these is a real kernel tracepoint category?"
   answer `{ type: 'choice', value: 'sched' }`.
   Choices: `sched` ✓ (why: "sched_switch, sched_wakeup among most-used"), `userprintf` (why: "no such category — user-space printing doesn't go through kernel tracepoints"), `malloc` (why: "malloc is user-space libc, not a kernel event").
   Hint: Think about which subsystem lives entirely inside the kernel.
   Solution: The sched category contains tracepoints like sched_switch and sched_wakeup.

5. `scene` **kprobes** — *Kprobes: dynamic probes.*
   Stage: wide red function box `do_sys_openat2()`, purple BRK/INT3 instruction rect, purple arrow down to green "your handler" box, muted note.
   (1) "No tracepoint where you need one? Kprobes let you attach dynamically to any kernel function." → fade in function box.
   (2) "The kernel replaces the first instruction with a breakpoint — BRK on ARM64, INT3 on x86." → fade in instruction rect.
   (3) "When the CPU hits it, control jumps to your handler, then resumes the original code." → draw arrow + handler.
   (4) "No recompile, no reboot — just attach at runtime." → fade in note.

6. `scene` **ebpf-overview** — *eBPF: safe programs inside the kernel.*
   Stage: pipeline of three boxes — blue "BPF program (bytecode)" → yellow "Verifier" → green "JIT compile → native"; arrows between; teal hooks list; muted safety text.
   (1) "eBPF lets you load small programs into the kernel — without writing a module." → fade in program box.
   (2) "First the verifier checks your program: does it terminate? Does it access only safe memory?" → draw arrow + verifier.
   (3) "If it passes, the JIT compiles the bytecode to native machine code for near-zero overhead." → draw arrow + JIT.
   (4) "eBPF programs can attach to tracepoints, kprobes, network sockets, XDP, cgroups, and more." → fade in hooks.
   (5) "The verifier guarantees safety — no infinite loops, no wild pointers, no kernel panics." → fade in safety text.

7. `blanks` **blanks-tracing** — *Fill in the tracing concepts.*
   "Static instrumentation uses [blank: tracepoints]."
   "Dynamic instrumentation uses [blank: kprobes]."
   "eBPF programs are checked by the [blank: verifier]."
   Solution: tracepoints; kprobes; verifier.

8. `scene` **bpftrace-demo** — *bpftrace one-liners.*
   Stage: bpftrace command hooking sys_enter_openat printing comm + filename; output block showing process/file pairs; green note.
   (1) "bpftrace gives you awk-like one-liners backed by eBPF." → write command.
   (2) "This one-liner hooks the openat syscall tracepoint and prints the process name and file path." → highlight lines 1–2.
   (3) "Run it and you see every file being opened, live." → write output.
   (4) "One line of bpftrace gives you live visibility into any kernel event." → fade in note.

9. `scene` **perf-trace** — *perf trace: a modern strace.*
   Stage: left — strace output with red label "ptrace — slow"; right — perf trace output with green label "tracepoints — fast"; teal comparison note below.
   (1) "You know strace — it intercepts syscalls via ptrace, but adds serious overhead." → write strace + label.
   (2) "perf trace gives you the same output, but it hooks kernel tracepoints instead." → write perf trace + label.
   (3) "No two-context-switch penalty per syscall — much lower overhead in production." → fade in comparison note.

10. `workout` **workout-bpftrace** — *Write a bpftrace one-liner.*
    "Write a bpftrace one-liner that counts how many times each process calls the read syscall, printing a summary on Ctrl-C."
    answer `{ type: 'proof' }`.
    Hints: tracepoint is `tracepoint:syscalls:sys_enter_read`; `@[comm] = count()` aggregates by process name.
    Solution: `bpftrace -e 'tracepoint:syscalls:sys_enter_read { @[comm] = count(); }'` — map keys on process name, count() increments, Ctrl-C prints sorted map.

11. `explain` **explain-observability** — *Static vs dynamic tracing.*
    "When would you choose tracepoints (static) over kprobes (dynamic), and vice versa?"
    Points: tracepoints have stable ABI (production tools can rely on them); kprobes attach to any function but may break across kernel updates; tracepoints near-zero cost when disabled (nop); kprobes always involve a breakpoint trap; tracepoints for long-lived monitoring, kprobes for ad-hoc debugging.

---

## 7. `kernel-sync` — Kernel synchronization (LKD 9–10 · 16 min)

**Goals**
- Understand race conditions from concurrent access
- Compare spinlocks, mutexes, and semaphores
- Explain atomic operations and when to use them
- Describe how RCU achieves lock-free reads

**Misconceptions:** Students think disabling interrupts prevents all races (only single-CPU); confuse sleeping-while-holding-spinlock danger; assume RCU is just "deferred free" without understanding grace periods.

**Beats**
1. `scene` **race-condition** — *Race condition: lost update.*
   Stage: blue CPU 0 (left), red CPU 1 (right), yellow shared "count = 0", per-CPU register texts, red "Lost update!" label.
   (1) "Two CPUs share count = 0." → CPUs + var. (2) "CPU 0 reads zero into register." → reg=0. (3) "CPU 1 also reads zero." → reg=0. (4) "Both store 1. Final value 1 not 2 — lost update." → update + label.

2. `scene` **atomic-ops** — *Atomic operations.*
   Stage: CPU 0/1, green shared "count = 0", C code `atomic_inc(&count)`, bus-lock text, result "count = 2 ✓".
   (1) "Fix: atomic operation." → CPUs. (2) "atomic_inc = single locked read-modify-write." → shared + code. (3) "Hardware locks memory bus." → bus text. (4) "Result correctly 2." → update + result.

3. `scene` **spinlock** — *Spinlocks.*
   Stage: purple spin_lock box, CPU 0 "holds lock", CPU 1 "spinning", CS rect, C spin loop, done note.
   (1) "Spinlock: only one CPU holds it." → lock. (2) "CPU 0 acquires, enters CS." → CPU 0 + CS. (3) "CPU 1 spins burning cycles." → CPU 1 + code. (4) "CPU 0 releases → CPU 1 enters. Fast but wastes CPU." → note.

4. `try` **try-spin** — "A spinlock disables preemption and busy-waits. Which situation makes a spinlock dangerous?"
   answer `{ type: 'choice', value: 'sleep' }`.
   Choices: `sleep` ✓ (why: "sleeping while holding deadlocks the CPU"), `short` (why: "short sections are ideal for spinlocks"), `multi` (why: "spinlocks work fine on SMP").
   Hint: What happens if the holder cannot run?
   Solution: Sleeping holder is descheduled; spinning CPU waits forever — deadlock.

5. `scene` **mutex** — *Mutexes: sleep instead of spin.*
   Stage: purple mutex, Process A "holds", Process B "sleeps" + 💤, wake text, note.
   (1) "Mutex: waiter sleeps instead of spinning." → mutex. (2) "A holds; B sleeps." → A + B + 💤. (3) "A releases → kernel wakes B. No wasted CPU." → wake + note.

6. `scene` **semaphore** — *Semaphores: counting access.*
   Stage: purple "semaphore (count=3)", three slots P1–P3, red P4 "sleeps at count=0", note.
   (1) "Semaphore allows up to N concurrent accessors." → semaphore. (2) "P1–P3 enter; count → 0." → slots. (3) "P4 sleeps until one calls up." → P4. (4) "Mutex = semaphore with count 1." → note.

7. `blanks` **blanks-locks** — *Lock types fill-in.*
   "Use a [blank: spinlock] for short critical sections in interrupt context."
   "Use a [blank: mutex] for longer critical sections that might sleep."
   "A [blank: semaphore] allows multiple concurrent accessors."
   Solution: spinlock (busy-waits, disables preemption); mutex (sleeps waiter); semaphore (count > 1).

8. `scene` **rcu-idea** — *RCU: read-copy-update idea.*
   Stage: purple title, blue readers box "no locks at all", red writer box "copy → update → swap", yellow old-data and green new-data rects with pointer arrows, grace-period note.
   (1) "RCU stands for Read-Copy-Update — the kernel's most scalable synchronisation." → title.
   (2) "Readers enter with no locks, no atomics — just preemption disable." → readers box.
   (3) "Writer copies data, modifies copy, atomically swaps pointer." → writer + data rects + arrows.
   (4) "Old data freed after grace period." → note.

9. `scene` **rcu-timeline** — *RCU grace period.*
   Stage: time arrow, reader bars A/B (before swap), reader C (after swap), dashed swap line, yellow GP rect, green "free old data" label.
   (1) "Animate the grace period." → timeline. (2) "A and B in RCU sections when writer swaps." → readers + swap. (3) "Grace period waits for pre-existing readers." → GP rect. (4) "Reader C after swap — sees new data, no delay." → C. (5) "Pre-existing readers done → old data freed." → free label.

10. `scene` **deadlock** — *Deadlock: lock ordering.*
    Stage: Lock A/B (purple), CPU 0 "holds A, wants B", CPU 1 "holds B, wants A", crossing arrows, DEADLOCK text, fix note.
    (1) "Deadlocks: same locks, different order." → locks. (2) "CPU 0 holds A, wants B." → CPU 0 + arrow. (3) "CPU 1 holds B, wants A — neither proceeds." → CPU 1 + DEADLOCK. (4) "Fix: always same global order. lockdep detects violations." → fix.

11. `try` **try-deadlock** — "Path 1: `spin_lock(&A); spin_lock(&B);` Path 2: `spin_lock(&B); spin_lock(&A);` Which fix?"
    answer `{ type: 'choice', value: 'order' }`.
    Choices: `order` ✓ (why: "consistent global ordering breaks the cycle"), `trylock` (why: "avoids blocking but can livelock"), `disable` (why: "doesn't prevent two CPUs running concurrently").
    Hint: If both paths lock A first, can the cycle form?
    Solution: Global lock ordering (always A before B) makes the circular dependency impossible.

12. `workout` **workout-sync** — *Choosing the right lock.*
    "A device driver updates a shared counter from both interrupt context (IRQ handler) and process context (syscall path). What locking primitive? Why not plain mutex?"
    answer `{ type: 'proof' }`.
    Hints: Interrupt handlers cannot sleep. What does spin_lock_irqsave add beyond spin_lock?
    Solution: Use `spin_lock_irqsave`. Mutex → crash (IRQ can't sleep). Plain spin_lock → single-CPU deadlock if interrupt fires while held. irqsave disables local interrupts while lock is held.

13. `explain` **explain-rcu** — *How does RCU achieve lock-free reads?*
    "Explain the three key ideas that let RCU readers proceed without locks or atomics."
    Points: rcu_read_lock only disables preemption (local per-CPU op, no cache-line bouncing); writers copy + update + rcu_assign_pointer to publish atomically; old data freed after grace period (synchronize_rcu waits until every CPU has context-switched).

---

## 8. `userspace-sync` — Userspace synchronization (LPI 30–31 · 14 min)

**Goals**
- Use POSIX mutexes and condition variables correctly
- Understand the futex mechanism that underpins them
- Build a spinlock from atomic compare-and-swap
- Solve the classic producer-consumer problem

**Misconceptions:** Students forget the while-loop around cond_wait (spurious wakeups); think condvar signals are queued like semaphore posts; assume userspace mutexes always enter the kernel.

**Beats**
1. `scene` **pthread-mutex** — *POSIX mutexes.*
   Stage: Thread A (blue), Thread B (red), purple mutex rect (toggles locked/unlocked), C code lock/balance/unlock, blocked text, green "✓ No race".
   (1) "Two threads share a bank balance. Without protection this is a data race." → fade in threads.
   (2) "A POSIX mutex guards the critical section. Only one thread holds it at a time." → fade in mutex + code.
   (3) "Thread A acquires; Thread B tries and blocks." → mutex → "locked by A" + blocked text.
   (4) "A unlocks → kernel wakes B → no lost update." → mutex → "unlocked" + ✓.

2. `scene` **condvar** — *Condition variables.*
   Stage: Producer (blue), Consumer (red), yellow buffer (toggles empty/item), C while-loop cond_wait code (5 lines), sleeping/woken indicators.
   (1) "A condition variable lets a thread sleep until some predicate becomes true." → fade in endpoints.
   (2) "Consumer locks mutex, checks buffer, calls cond_wait — atomically releases mutex and sleeps." → buffer + code + 💤.
   (3) "Producer adds item, calls cond_signal — consumer wakes with mutex re-acquired." → buffer "1 item" + ⏰.
   (4) "The while loop is essential — spurious wakeups can occur, so always re-check." → highlight code line 2.

3. `scene` **producer-consumer** — *Producer–consumer pattern.*
   Stage: Producer/Consumer boxes, 5 buffer slot rects, condvar labels (not_full, not_empty), mutex label, full/resume notes.
   (1) "Bounded buffer: producer waits when full, consumer waits when empty." → fade in endpoints.
   (2) "Mutex + two condvars: not_full and not_empty." → fade in slots + labels.
   (3) "Producer fills all 5 slots — buffer full, waits on not_full." → fill slots + full note.
   (4) "Consumer takes item, signals not_full → producer resumes." → clear slot + resume note.

4. `try` **try-condvar** — "cond_signal sent before consumer reaches cond_wait. What happens?"
   answer `{ type: 'choice', value: 'lost' }`.
   Choices: `lost` ✓ (why: "signals not queued — no waiter, signal disappears"), `queued` (why: "unlike semaphore posts, not remembered"), `error` (why: "signalling with no waiters is legal and silent").
   Hint: Compare condvar signals with semaphore posts — are they "remembered"?
   Solution: Signals not saved. Predicate + mutex essential: mutex serialises state so producer updates count before signalling; consumer always rechecks under lock.

5. `scene` **futex-mechanism** — *The futex: fast userspace mutex.*
   Stage: blue userspace region with CAS code + "✓ no syscall"; purple kernel region with futex WAIT code + "wait queue" text; yellow "CAS fails →" connector; green wake text + summary.
   (1) "Real POSIX mutexes built on futex — avoid the kernel when no contention." → fade in regions.
   (2) "Fast path: atomic CAS in userspace. Lock free → grab it, no syscall." → CAS + ✓.
   (3) "CAS fails → fall back to kernel futex WAIT → thread on wait queue." → connector + futex code.
   (4) "Holder calls futex WAKE. Fast path pure userspace; slow path kernel sleep." → wake + summary.

6. `scene` **build-spinlock** — *Building a spinlock with atomics.*
   Stage: yellow title, C code (spin_lock with atomic_compare_exchange_weak loop; spin_unlock with atomic_store), green CAS explanation, red warning.
   (1) "Build a simple spinlock using C11 compare-and-swap." → title.
   (2) "Lock function loops CAS 0→1; on success we hold the lock, on failure we spin." → code.
   (3) "CAS: if *lock == 0, set it to 1, return true." → explanation.
   (4) "Unlock is atomic_store(0). Burns CPU — very short holds only." → warning.

7. `blanks` **blanks-futex** — *Futex fill-in.*
   "A futex fast path uses [blank: CAS] in user space."
   "The slow path calls the [blank: futex] system call."
   Solution: CAS (single atomic instruction, no syscall); FUTEX_WAIT (kernel wait queue keyed by lock address); FUTEX_WAKE (wakes sleeping threads).

8. `scene` **lock-comparison** — *Spinlock vs. mutex vs. futex.*
   Stage: three side-by-side boxes — orange Spinlock (busy-waits, no syscall, short holds), purple Mutex-kernel (sleeps waiter, always syscall, long holds), green Futex-based (CAS fast path, kernel sleep on contention). Verdict: "pthread_mutex = futex-based → default for userspace".
   (1) "Compare three userspace locking strategies." → title.
   (2) "Spinlock: burns CPU, zero syscall overhead — nanosecond holds only." → spinlock box.
   (3) "Kernel mutex: always enters kernel — expensive even uncontended." → mutex box.
   (4) "Futex-based: CAS fast path + kernel sleep on contention. What pthread_mutex actually uses." → futex box + verdict.

9. `workout` **workout-prodcons** — *Producer–consumer design.*
    "Single-slot buffer, one producer, one consumer. Pseudocode with one mutex + two condvars (not_full, not_empty). Why is while loop needed around cond_wait?"
    answer `{ type: 'proof' }`.
    Hints: producer waits on not_full when occupied; consumer waits on not_empty when empty; consider spurious wakeups.
    Solution: Producer: lock, while(full) wait(not_full), write buffer, signal(not_empty), unlock. Consumer: lock, while(!full) wait(not_empty), read buffer, signal(not_full), unlock. while needed because POSIX allows spurious wakeups.

10. `explain` **explain-futex** — *Why does the futex need a kernel component at all?*
    "If the fast path is pure userspace, explain why the futex still needs kernel involvement."
    Points: pure userspace can only busy-wait (scheduling is kernel-only); kernel provides wait queues keyed by futex address; FUTEX_WAIT atomically checks value and sleeps — prevents the race where value changes between check and sleep (lost wakeup).

---

# Unit 3 · Scheduling

## 9. `fair-scheduling` — Fair scheduling: CFS and EEVDF (LKD 4, LPI 35 · 16 min)

**Goals**
- Understand virtual runtime as the currency of CPU fairness
- Know how CFS picks the next task: leftmost node in the vruntime red-black tree
- Understand nice values and their weight mapping
- Know the EEVDF improvement: eligible virtual deadline, lag-based placement

**Misconceptions:** Students confuse nice values with vruntime direction (lower nice = higher weight = *slower* vruntime growth, not faster). Students think round-robin is fair enough.

**Beats**
1. `scene` **the-problem** — *The scheduling problem.* Stage: CPU rect (green), four process boxes A/B/C/D (blue/red/teal/orange) with arrows pointing to CPU, question text. Steps: (1) "Four processes want to run, one CPU." — fade in CPU, stagger process boxes. (2) "Someone has to decide who goes next." — draw arrows, show question. (3) "That someone is the scheduler." — fade in definition text.
2. `scene` **round-robin** — *Naive round robin.* Stage: timeline of 8 equal-width colored segments (2 rounds of ABCD), time arrow, problem text. Steps: (1) "Simplest approach: equal time slices, rotate." — show title, axis, stagger segments. (2) "What if A is interactive and D is batch?" — show problem text.
3. `scene` **vruntime-idea** — *Virtual runtime.* Stage: CFS heading, four vertical bars at different heights showing vruntime (A=8, B=12, C=5, D=16), baseline, yellow highlight on C (smallest). Steps: (1) "CFS: process with smallest vruntime runs next." — heading, bars, labels. (2) "C has vruntime 5 — runs next." — highlight C. (3) "As C runs, vruntime grows; eventually another is smallest." — morph C's bar taller, show explanation.
4. `try` **try-pick** — "Four processes: A=10, B=7, C=15, D=3. Which runs next?" answer `{ type: 'choice', value: 'd' }`. Choices: `a` (why: "Not smallest"), `b` (why: "Second-smallest"), `c` (why: "Largest"), `d` ✓ (why: "Smallest vruntime, runs next"). Hint: CFS picks the smallest vruntime. Solution: D has 3, the smallest.
5. `scene` **nice-weights** — *Nice values and weights.* Stage: heading, nice range [-20,19], vruntime formula (TeX), weight table (nice→weight→multiplier→effect), insight text. Steps: (1) Nice values explained. (2) Formula: vruntime += Δt × 1024/weight. (3) Table with concrete numbers; lower nice = slower vruntime = more CPU.
6. `scene` **rb-tree** — *The red-black tree.* Stage: 6-node BST (vruntimes 3,7,10,14,18,22), leftmost node highlighted yellow, O(1) pointer note. Steps: (1) "CFS keeps tasks in a vruntime-ordered RB tree." — draw tree. (2) "Leftmost node (vruntime 3) runs next; O(1) cached pointer." — highlight, show notes.
7. `blanks` **blanks-nice** — Lines: "Nice −5 maps to a [blank: higher] weight." "With a higher weight, vruntime grows [blank: slower]." Solution: Higher weight in denominator → slower vruntime → more CPU.
8. `scene` **time-slice** — *The scheduler period.* Stage: sched_latency=24ms label, proportional bar segments (A=16.3ms, B=5.3ms, C=1.7ms, D=0.6ms→3ms min), formula, min_granularity note. Steps: (1) Period intro. (2) Weighted slices visualized. (3) Formula + min_granularity + EEVDF base_slice_ns note.
9. `scene` **sleeper-fairness** — *Sleeper fairness.* Stage: timeline showing B sleeps then wakes, min_vruntime vs B's old vruntime, cap formula. Steps: (1) B sleeps, others' vruntimes grow. (2) B's vruntime 12 vs min 50 — would monopolize. (3) Fix: cap at max(old, min_vruntime − sched_latency).
10. `try` **try-sleeper** — "Process B slept 10s. Should CFS set vruntime to 0?" answer `{ type: 'choice', value: 'b' }`. Choices: `a` (reset to 0, why: "starvation"), `b` ✓ (cap near min_vruntime), `c` (set exactly to min, why: "close but CFS subtracts sched_latency"). Hint: Reset to 0 would monopolize.
11. `scene` **eevdf-motivation** — *The CFS latency problem.* Stage: EEVDF heading, problem text, deadline formula, eligible rule, result. Steps: (1) Same nice → same latency even for interactive vs batch. (2) EEVDF: virtual deadline = vruntime + slice/weight; pick earliest eligible. (3) Eligible = not ahead of fair share; interactive tasks get lower latency.
12. `scene` **eevdf-timeline** — *EEVDF in action.* Stage: CFS vs EEVDF timelines, deadline table (A: 10.002, B: 10.008, C: 12.008). Steps: (1) Three tasks with different slices. (2) CFS: coin flip for tied vruntimes; EEVDF: A's shorter slice → earlier deadline → guaranteed first. (3) Summary.
13. `scene` **lag-concept** — *Lag-based placement.* Stage: lag formula, number line with dots (A: lag +5, B: lag −3, C: 0), placement rules. Steps: (1) Lag = fair_vruntime − actual_vruntime; positive = owed CPU. (2) Visual: dots on number line. (3) Linux 6.12: waking tasks placed by lag; prevents gaming.
14. `workout` **workout-vruntime** — "Three processes: A(w=1024, vr=20), B(w=3121, vr=18), C(w=335, vr=22). Which runs next? After 4ms, new vruntime?" answer type proof. Hints: smallest vruntime, formula. Solution: B runs (vr 18); Δvr = 4×1024/3121 ≈ 1.31; new = 19.31; B still smallest.
15. `scene` **preemption** — *When does the current task stop?* Stage: three numbered reasons (slice expires, higher-prio wakes, voluntary yield), need_resched check points, safe-point note. Steps: (1) Three reasons listed. (2) Checked at: timer tick, syscall return, interrupt return.
16. `explain` **explain-fairness** — "Explain how virtual runtime ensures proportional CPU share." Points: vruntime accumulates per weight; scheduler picks smallest; higher weight = slower growth = more CPU; convergence over time.

---

## 10. `rt-scheduling` — Real-time scheduling (LKD 4 (RT), LPI 35 · 14 min)

**Goals**
- Know the three Linux RT policies: SCHED_FIFO, SCHED_RR, SCHED_DEADLINE
- Understand static priorities and how RT tasks preempt CFS
- Understand earliest-deadline-first scheduling
- Recognise priority inversion and how priority inheritance solves it

**Misconceptions:** Students confuse FIFO priority direction (higher number = higher priority in RT, opposite of nice). Students think RT means guaranteed hard deadlines (Linux is soft RT without PREEMPT_RT).

**Beats**
1. `scene` **rt-need** — *Why real-time scheduling?* Stage: three example bullets (audio buffer underrun, industrial valve, flight controller), CFS limitation note. Steps: (1) Deadline-critical workloads. (2) CFS optimizes fairness not latency; Linux provides three RT policies.
2. `scene` **sched-classes** — *The scheduling class hierarchy.* Stage: five horizontal bars (stop → dl → rt → fair → idle) with names and descriptions. Steps: (1) Walk chain top to bottom. (2) Kernel checks top-down: DL beats RT beats CFS.
3. `scene` **fifo-rr** — *SCHED_FIFO and SCHED_RR.* Stage: FIFO timeline (H runs till done, then M, then L), RR timeline (A/B round-robin at same prio), sched_setscheduler code. Steps: (1) FIFO: highest prio runs until blocks/yields. (2) RR: adds 100ms time quantum for same-prio tasks. (3) Set with sched_setscheduler; prio 1–99.
4. `try` **try-preempt** — "Three RT tasks: A(FIFO,80), B(RR,80), C(FIFO,50). Which runs first?" answer `{ type: 'choice', value: 'ab' }`. Choices: `a-fifo` (why: "FIFO doesn't outrank RR at same prio"), `ab` ✓ (why: "Same priority, share queue"), `c-first` (why: "Priority wins, C at 50 waits"). Hint: FIFO and RR share the same priority queue.
5. `scene` **deadline-sched** — *SCHED_DEADLINE.* Stage: three parameters (runtime/deadline/period), period bar diagram, sched_setattr code. Steps: (1) Three parameters explained. (2) Visual: green runtime bar within blue period, red deadline marker. (3) CBS + EDF; beats everything except stop.
6. `scene` **edf-example** — *Earliest deadline first in action.* Stage: two tasks (A: rt=2/dl=5/per=5, B: rt=3/dl=8/per=8), timeline with colored segments, deadline markers, utilization formula. Steps: (1) At t=0, A's deadline earlier → A first. (2) A done at 2, B runs 2–5; period 2 starts. (3) Utilization ≤ 1 → schedulable.
7. `blanks` **blanks-rt** — Lines: "SCHED_FIFO has [blank: static] priorities (1–99)." "SCHED_DEADLINE uses the [blank: EDF] algorithm." "If total utilization exceeds [blank: 1], admission is denied."
8. `scene` **priority-inversion** — *Priority inversion.* Stage: three tasks H(90)/M(50)/L(10), timeline (L holds lock → H wakes, blocked → M preempts L → L finishes → H finally runs), Mars Pathfinder anecdote. Steps: (1) L grabs mutex. (2) H wakes needing lock; M preempts L. (3) H stuck behind M — priority inversion. (4) Mars Pathfinder 1997.
9. `scene` **priority-inheritance** — *Priority inheritance.* Stage: without-PI timeline vs with-PI timeline side by side, code for PTHREAD_PRIO_INHERIT. Steps: (1) Without PI: H waits while M runs. (2) With PI: kernel boosts L to 90; M can't preempt; L finishes fast, H runs. (3) rt_mutex implements PI; user-space via PTHREAD_PRIO_INHERIT.
10. `scene` **rt-throttling** — *RT throttling.* Stage: problem text, two proc parameters (rt_period_us=1s, rt_runtime_us=950ms), bar showing 950ms RT + 50ms reserved, disable note. Steps: (1) Runaway SCHED_FIFO starves everything. (2) Default: 950/1000ms for RT, 50ms reserved. (3) Disable with -1 (dangerous); DEADLINE not affected.
11. `workout` **workout-rt** — "Three tasks: A(FIFO,80), B(FIFO,60), C(RR,60). Draw timeline t=0–12; A blocks at t=5, wakes at t=8." answer type proof. Solution: 0–5 A; 5–8 B (FIFO, queued before C); 8–12 A (preempts on wake); C never runs.
12. `explain` **explain-rt** — "Compare FIFO, RR, DEADLINE. When choose each? Risks?" Points: FIFO simplest/starvation risk; RR adds quantum; DEADLINE best isolation with CBS; PI for FIFO/RR; RT throttling protects system.

---

## 11. `review-1` — Exam 1 review (LKD 1–11 · 18 min)

**Goals**
- Reinforce AArch64 syscall ABI and strace interpretation
- Trace fork/wait process trees and identify zombies
- Recall module lifecycle commands and /proc layout
- Apply CFS vruntime calculations and nice-to-weight mapping
- Distinguish RT scheduling classes and priority inversion
- Choose the right kernel synchronisation primitive for a scenario
- Interpret timing sources and tracing tool output

**Misconceptions:** Review session — surfaces all prior misconceptions in rapid-fire format.

**Beats**
1. `scene` **orientation** — *What this review covers.* Stage: title "Exam 1 Review — Units 1–3", six topic boxes in 2×3 grid (Syscalls & ABI, Processes & fork, Modules & /proc, Timing & tracing, Kernel sync, CFS & RT scheduling), tip text. Steps: (1) Title + topic boxes. (2) "15 practice problems — treat each one like an exam question."
2. `blanks` **review-syscall-abi** — *AArch64 syscall ABI.* Lines: "Syscall number in register [blank: `w8`]." "Arguments in [blank: `x0`–`x5`]." "Trap instruction is [blank: `svc #0`]." "Return value in [blank: `x0`]."
3. `try` **review-process-states** — "A running process calls read() on uncached file. What state?" answer `{ type: 'choice', value: 'b' }`. Choices: `a` TASK_RUNNING, `b` ✓ TASK_INTERRUPTIBLE, `c` TASK_UNINTERRUPTIBLE, `d` TASK_STOPPED. Hint: I/O blocks into interruptible sleep.
4. `workout` **review-fork-tree** — "How many processes after 3 consecutive forks? How many leaves?" answer type proof. Solution: 2³ = 8 total, 4 leaves.
5. `try` **review-module-lifecycle** — "rmmod ext4 while mounted. What happens?" answer `{ type: 'choice', value: 'c' }`. Choices: `a` forcibly unmounted, `b` unloaded after last close, `c` ✓ fails "Module is in use", `d` exit runs but code stays. Hint: mounted FS holds a reference.
6. `blanks` **review-timing-resolution** — Lines: "Jiffies increments every [blank: 4 ms] (at HZ=250)." "Nanosecond timestamps: [blank: `clock_gettime`]." "AArch64 cycle counter: [blank: `cntvct_el0`]."
7. `try` **review-strace-read** — "strace shows read(3, ..., 4096) = 1241. How many bytes requested?" answer `{ type: 'choice', value: 'c' }`. Choices: `a` 1241 (returned), `b` 3 (fd), `c` ✓ 4096 (count arg), `d` cannot tell.
8. `try` **review-tracing-tool** — "Find hottest kernel function. Best tool?" answer `{ type: 'choice', value: 'b' }`. Choices: `a` strace, `b` ✓ perf top/record, `c` ftrace function_graph, `d` ltrace.
9. `workout` **review-lock-selection** — "For each scenario, name the best lock: (1) counter shared with IRQ handler; (2) linked list that may sleep; (3) per-CPU stats." answer type proof. Solution: (1) spin_lock_irqsave, (2) mutex, (3) per_cpu with get_cpu/put_cpu.
10. `workout` **review-cfs-vruntime** — "A(nice 0, w=1024, vr=50), B(nice −5, w=3121, vr=50). A runs 6ms, then B runs 6ms. New vruntimes? Who next?" answer type proof. Solution: A: 56; B: ≈51.97; B runs next (slower vruntime growth).
11. `try` **review-rt-priority** — "X(FIFO,50) running, Y(FIFO,80) wakes. What happens?" answer `{ type: 'choice', value: 'b' }`. Choices: `a` X continues, `b` ✓ Y preempts immediately, `c` time slicing, `d` compare vruntimes.
12. `blanks` **review-zombies** — Lines: "Zombie exists because parent hasn't called [blank: `wait()`]." "Zombie keeps PID and [blank: exit status]." "Orphaned children re-parented to [blank: `init` (PID 1)]."
13. `try` **review-proc** — "Which /proc file shows memory map of current process?" answer `{ type: 'choice', value: 'a' }`. Choices: `a` ✓ `/proc/self/maps`, `b` `/proc/self/status`, `c` `/proc/meminfo`, `d` `/proc/self/mem`.
14. `workout` **review-priority-inversion** — "L(10) holds mutex, M(50), H(90). Walk the timeline; name the problem; how does kernel fix it?" answer type proof. Solution: H blocks on L's mutex; M preempts L → priority inversion; fix: priority inheritance boosts L to 90.
15. `blanks` **review-sync-rules** — Lines: "In interrupt context you must NOT [blank: sleep]." "Spinlock protects [blank: short] critical sections." "Process + interrupt shared data: use [blank: `spin_lock_irqsave`]."
16. `explain` **review-explain-boundary** — "Explain the user-kernel boundary." Points: EL0/EL1 enforcement; isolation/security/stability; syscall path (w8, x0–x5, svc #0, return in x0); crossing overhead (100–1000ns).
17. `try` **review-module-commands** — "Which is NOT a valid module command?" answer `{ type: 'choice', value: 'd' }`. Choices: `a` insmod, `b` modprobe, `c` lsmod, `d` ✓ modload.
18. `scene` **recap** — *Review complete.* Stage: 9 recap bullet items fading in sequentially. Steps: (1) Syscall ABI. (2) Process states. (3) fork/wait/zombies. (4) Modules/proc. (5) Timing. (6) Locks. (7) CFS vruntime. (8) RT scheduling + good luck.

---

# Unit 4 · Memory management

## 12. `page-tables` — Virtual memory and page tables (LKD 12, 15 · 17 min)

**Goals**
- Understand why virtual memory exists: isolation, abstraction, overcommit
- Walk a multi-level page table to translate a virtual address
- Read a page table entry: PFN, valid, permissions, dirty, accessed bits
- Know the TLB and what a TLB miss costs

**Misconceptions:** Students confuse virtual and physical addresses after translation. Students think every translation walks the page table (TLB caches >99% of lookups).

**Beats**
1. `scene` **why-vm** — *The illusion of a private address space.* Stage: two VA space rects (Process A blue, Process B red) both showing 0x400000, physical RAM (green) with separate frames, mapping arrows. Steps: (1) "Every process thinks it owns 0x400000." — show both VA spaces. (2) "Hardware maps to different physical frames." — show RAM + arrows. (3) "Isolation, abstraction, overcommit." — indicate arrows.
2. `scene` **page-concept** — *Pages and offsets.* Stage: bit-field diagram (VPN[38:12] blue, Offset[11:0] green), size annotations (2²⁷ pages, 4096 bytes), example VA 0x7FFE1A30 decomposition. Steps: (1) 4KB pages, 12-bit offset. (2) 27-bit VPN = 128M pages. (3) Example: VPN = 0x7FFE1, Offset = 0xA30.
3. `scene` **single-level** — *A single-level page table.* Stage: VA bit-field, page table array (7 rows with VPN→PFN mappings), lookup arrow to entry 5, PA construction. Steps: (1) One big array, VPN = index. (2) Index 5 → PFN 0x91. (3) Concatenate PFN + offset → PA.
4. `try` **try-translate** — "VA 0x5A30, VPN 5 → PFN 0x91. Physical address?" answer `{ type: 'text', value: '0x91A30' }`. Choices: `a` ✓ 0x91A30, `b` 0x91000, `c` 0x5A30, `d` 0x96A30. Hint: PFN << 12 | offset.
5. `scene` **pte-bits** — *Inside a page table entry.* Stage: 64-bit PTE bit-field (Reserved, PFN, nG, AF, SH, AP, Idx, V, T), explanation cards for V/PFN/AP/AF/DBM. Steps: (1) PFN in middle, valid bit at bottom. (2) AP (read/write), AF (accessed), DBM (dirty). (3) XN execute-never bit.
6. `scene` **problem-size** — *The scaling problem.* Stage: calculations (48-bit: 512GB per process; 39-bit: 1GB), "per process!" stamp, idea → multi-level. Steps: (1) 2³⁶ × 8 = 512GB — absurd. (2) Even 39-bit = 1GB, mostly invalid. (3) Only allocate needed table pages → multi-level.
7. `scene` **multi-level** — *Multi-level page tables.* Stage: VA bit-field split (L1[9]:L2[9]:L3[9]:Offset[12]), TTBR → L1 → L2 → L3 → PFN chain with boxes and arrows, walk equations. Steps: (1) Three 9-bit indexes + offset; each table = 1 page. (2) TTBR → L1; L1[i₁] → L2 base. (3) L2 → L3 → PFN; concatenate offset.
8. `blanks` **blanks-va-split** — Lines: "Bits [38:30] select the [blank: L1] table entry." "Bits [29:21] → [blank: L2]." "Bits [20:12] → [blank: L3]." "Bits [11:0] are the [blank: page offset]."
9. `scene` **walk-example** — *A concrete page table walk.* Stage: VA 0x7FFE1A30 decomposition, three mini-tables (L1[511]→0xA2000, L2[504]→0xB7000, L3[134]→0xDE000), arrows, TTBR=0x80000, final PA=0xDEA30. Steps: (1) Decompose VA. (2) TTBR → L1[511] → L2[504]. (3) L3[134] → PFN; PA = 0xDEA30.
10. `scene` **sparse-benefit** — *Sparse address spaces save memory.* Stage: L1 table with entries 0,1 (text/data) and 511 (stack) valid, rest invalid; subtree boxes for valid entries only; savings formula. Steps: (1) Typical process: most L1 entries invalid. (2) Only valid entries have subtrees. (3) Handful of table pages instead of thousands.
11. `try` **try-levels** — "How many memory accesses for a 3-level walk (excluding data access)?" answer `{ type: 'choice', value: '3' }`. Choices: `1`, `2`, `3` ✓, `4`. Hint: TTBR is a register (free); one read per level.
12. `scene` **tlb-concept** — *The TLB: a translation cache.* Stage: CPU → TLB (with VPN→PFN entries) → RAM; hit arrow (green, 1 cycle); miss arrow (red, dashed) to page tables. Steps: (1) TLB caches recent VPN→PFN mappings. (2) Hit: 1 cycle, skip page walk. (3) Miss: walk page table, fill TLB; >99% hit rate.
13. `scene` **tlb-miss** — *Anatomy of a TLB miss.* Stage: 6-step horizontal pipeline (Check TLB → Miss → Walk L1 → L2 → L3 → Fill TLB), cost breakdown (~300 cycles), retry note. Steps: (1) Full sequence: check, miss, three reads. (2) ~300 cycles total; fill TLB; retry hits; future same-page accesses fast.
14. `workout` **workout-walk** — "TTBR=0x1000, L1[2]=0x5000, L2[7]=0x9000, L3[0x1A]→PFN 0xAB, offset=0x100. Physical address?" answer `{ type: 'text', value: '0xAB100' }`. Solution: (0xAB << 12) + 0x100 = 0xAB100.
15. `scene` **flush-shootdown** — *Context switches and TLB shootdowns.* Stage: two processes with ASID-tagged TLB entries, without-ASID (flush all) vs with-ASID (coexist), multicore shootdown explanation. Steps: (1) Context switch: old TLB entries wrong for new process. (2) ASIDs tag entries → no flush needed. (3) Multicore: unmap → IPI to invalidate remote TLBs = shootdown.
16. `explain` **explain-vm** — "Explain how page tables provide memory isolation." Points: per-process page table; TTBR loaded on switch; can only access mapped frames; permission bits block kernel access from EL0; hardware enforces on every access.

---

## 13. `kernel-memory` — Kernel memory allocation (LKD 12 · 14 min)

**Goals**
- Understand the buddy system: splitting and merging power-of-2 blocks
- Know how SLUB slab allocation avoids internal fragmentation for small objects
- Distinguish kmalloc (physically contiguous) from vmalloc (virtually contiguous)
- Understand folios as the modern multi-page unit
- Know when and why the OOM killer fires

**Misconceptions:** Students think kmalloc and vmalloc are interchangeable. Students forget that buddy only gives power-of-2 pages (3 pages → 4 allocated).

**Beats**
1. `scene` **buddy-system** — *The buddy allocator.* Stage: title, subtitle, four levels of blocks showing order-4 (16 pages) splitting down to order-1 (2 pages), split arrows, merge note. Steps: (1) Power-of-2 blocks, order n = 2ⁿ pages. (2) Split order 4 → two order 3. (3) Split order 3 → two order 2. (4) Split order 2 → two order 1; hand one out; free → merge with buddy.
2. `scene` **buddy-example** — *Buddy example: allocate and free.* Stage: 16-page strip, overlays for A(4 pages blue), B(2 pages red), C(8 pages teal), free-list state labels, merged block after freeing B, fragmentation note. Steps: (1) Allocate A, B, C. (2) Free B → buddy merge → order-2 block. (3) 3 pages request → round up to 4 → internal fragmentation.
3. `try` **try-buddy** — "Need 3 contiguous pages. What order?" answer `{ type: 'text', value: '2' }`. Choices: `a` Order 1 (too small), `b` ✓ Order 2 (4 pages), `c` Order 3 (wastes 5), `d` Order 0 × 3 (not how buddy works). Hint: smallest n where 2ⁿ ≥ 3.
4. `scene` **slab-motivation** — *Why slabs?* Stage: page divided into 8 object slots, comparison (buddy 98% waste vs slab ~0%), kmem_cache_create/alloc code. Steps: (1) Pre-slice pages into fixed-size slots. (2) 64-byte struct: buddy wastes almost 4K; slab wastes nothing.
5. `scene` **slub-allocator** — *SLUB: the modern slab allocator.* Stage: per-CPU active slab with freelist, partial slabs node list, arrow between them, three key properties, /proc/slabinfo code. Steps: (1) Per-CPU freelist; allocation = cmpxchg, no lock. (2) Full slab → grab partial; no partials → buddy. (3) No separate metadata struct; auto-merges same-size caches; /proc/slabinfo.
6. `blanks` **blanks-kmalloc** — Lines: "Buddy manages blocks of [blank: 2^n] pages." "kmalloc() uses the [blank: slab] allocator." "SLUB uses per-[blank: CPU] freelists."
7. `scene` **kmalloc-vmalloc** — *kmalloc vs vmalloc.* Stage: kmalloc (contiguous blue pages in RAM), vmalloc (scattered red pages mapped contiguously), comparison table (max size, speed, use case). Steps: (1) kmalloc: physically contiguous, fast, ≤4MB, DMA. (2) vmalloc: virtually contiguous, page-table setup cost, large buffers. (3) Trade-off table.
8. `scene` **gfp-flags** — *GFP flags.* Stage: five flags (GFP_KERNEL, GFP_ATOMIC, GFP_NOIO, GFP_DMA, GFP_HIGHUSER) with descriptions, rule-of-thumb note. Steps: (1) GFP_KERNEL can sleep; GFP_ATOMIC cannot. (2) GFP_NOIO prevents deadlock in block layer; GFP_DMA for low addresses; rule of thumb.
9. `scene` **folios** — *Folios.* Stage: old struct page confusion (4 rects, "head or tail?"), new struct folio (single green rect), three benefits, folio API code. Steps: (1) struct page ambiguity; folio = always the head. (2) Type safety, large folio support, reduced metadata bloat.
10. `scene` **oom-killer** — *The OOM killer.* Stage: memory gauge (92% used red), four-step escalation (reclaim cache → swap → writeback → OOM kill), oom_score explanation, dmesg output. Steps: (1) Reclaim attempts; if all fail → OOM killer fires. (2) oom_score proportional to RSS; oom_score_adj to bias; -1000 = never kill.
11. `workout` **workout-buddy** — "Order-5 block (32 pages), need 5 contiguous. Order given? Splits needed? Free list after?" answer type proof. Solution: Order 3 (8 pages); 2 splits (5→4+4, 4→3+3); free: order 4 + order 3; 3 pages internal waste.
12. `explain` **explain-slab** — "Why does the kernel need slab on top of buddy?" Points: buddy minimum is 4KB page; slab carves fixed-size slots; eliminates internal fragmentation; constructor reuse; per-CPU lock-free fast path.

---

## 14. `address-spaces` — Address spaces and shared memory (LKD 15, LPI 49, 54 · 15 min)

**Goals**
- Know the layout of a Linux process address space: text, data, BSS, heap, mmap region, stack
- Understand VMAs and the maple tree that organises them
- Use mmap for file-backed and anonymous mappings
- Explain copy-on-write at the page level
- Use POSIX shared memory to share pages between processes

**Misconceptions:** Students confuse MAP_PRIVATE (COW) and MAP_SHARED (true sharing). Students think mmap loads all pages immediately (it's lazy — demand paging).

**Beats**
1. `scene` **address-layout** — *Address space layout.* Stage: vertical stack of regions (text r-x, data rw-, BSS rw- zeroed, heap↓, …, mmap region↑, …, stack↓), low/high address labels. Steps: (1) Private contiguous range, low to high. (2) text (code, r-x), data (rw-), BSS (rw- zeroed). (3) Heap grows up (brk/malloc); mmap region grows down (libs, files). (4) Stack at top, grows down.
2. `scene` **vma-list** — *VMAs and /proc/self/maps.* Stage: five /proc/self/maps lines (bash text, bash data, heap, libc, stack), VMA explanation, maple tree label + note. Steps: (1) VMAs = contiguous regions with same permissions. (2) Each line: addr, perms, path. (3) Since 6.1: maple tree replaces RB tree; O(log n) lookup.
3. `scene` **mmap-file** — *mmap: mapping a file.* Stage: mmap code, VMA → page cache → disk diagram with arrows, page-fault note. Steps: (1) mmap maps file to address space — just dereference pointer. (2) VMA points to page cache; may already be cached. (3) First touch triggers page fault → kernel loads from disk.
4. `try` **try-mmap** — "mmap 1MB file, never touch it. How many page faults?" answer `{ type: 'choice', value: 'Z' }`. Choices: `A` 256, `Z` ✓ 0, `O` 1, `F` 1MB/PAGE_SIZE. Hint: mmap is lazy; faults only on access.
5. `scene` **anon-mmap** — *Anonymous mappings.* Stage: MAP_ANONYMOUS code, zero page → COW → private copy diagram, glibc note. Steps: (1) No file, fd = -1, zero-filled. (2) All pages point to shared zero page; first write → COW allocates real page. (3) glibc uses anon mmap for allocations ≥ 128KB.
6. `scene` **cow-detail** — *Copy-on-write in detail.* Stage: two PTE headers (A blue, B red) pointing to same shared R/O page (refcount=2), "write fault!" text, then two separate R/W pages. Steps: (1) After fork: shared pages, all PTEs read-only. (2) Write → page fault; kernel checks refcount = 2 → COW. (3) Allocate new page, copy, give writer private R/W copy; other keeps original.
7. `blanks` **blanks-mmap** — Lines: "MAP_PRIVATE gives a [blank: COW] copy (writes are [blank: not shared])." "MAP_SHARED makes writes visible to [blank: other processes]." "MAP_ANONYMOUS maps memory not backed by any [blank: file]."
8. `scene` **shared-mem** — *Shared memory: shm_open + mmap.* Stage: Process A code (shm_open/ftruncate/mmap), Process B code (shm_open/mmap), shared physical page in middle with arrows. Steps: (1) shm_open creates named object in /dev/shm; A maps MAP_SHARED. (2) B opens same name; both PTEs → same pages. (3) Same mmap mechanism; need your own synchronization.
9. `scene` **page-fault-path** — *The page fault path.* Stage: six step boxes (CPU raises fault → do_page_fault → find VMA → check perms → allocate/read page → install PTE), arrows, SIGSEGV side notes. Steps: (1) CPU raises fault (data abort on ARM). (2) Find VMA in maple tree; no VMA → SIGSEGV; bad perms → SIGSEGV. (3) Allocate page or read from disk; install PTE; instruction retries.
10. `workout` **workout-maps** — "mmap(8192, PROT_READ, MAP_PRIVATE|MAP_ANONYMOUS) and mmap(4096, PROT_READ|PROT_WRITE, MAP_SHARED|MAP_ANONYMOUS). Describe VMAs. After fork, child writes to b — does parent see it?" answer type text. Solution: a: 2 pages r--p; b: 1 page rw-s; parent sees child's write (MAP_SHARED survives fork).
11. `explain` **explain-cow** — "Why COW for fork() instead of copying every page?" Points: immediate copy of 500MB = hundreds of ms; most forks exec() immediately; COW makes fork instant (just duplicate PTEs + mark R/O); tradeoff: one fault per written page; most pages (code, libs) never written.

---

## 15. `linking` — Program execution and linking (LPI 6, 24, 27, 41 · 15 min)

**Goals**
- Understand the ELF binary format: header, program headers, section headers
- Compare static and dynamic linking tradeoffs
- Trace the exec path from execve to _start
- Use readelf, ldd, and pmap to inspect running binaries

**Misconceptions:** Students confuse program headers (loader) with section headers (linker). Students think PLT/GOT overhead applies to every call (only the first; lazy binding patches the GOT).

**Beats**
1. `scene` **elf-overview** — *The ELF format.* Stage: ELF Binary file rect, three nested rects (ELF Header purple, Program Headers green, Section Headers yellow), summary text. Steps: (1) ELF = Executable and Linkable Format. (2) ELF header: magic, arch, entry point, offsets. (3) Program headers: segments for kernel loader. (4) Section headers: symbols/relocations/debug for linker. (5) Kernel only needs program headers; strip removes sections.
2. `scene` **segments** — *Segments and sections.* Stage: Virtual Memory rect, four section boxes (.text r-x blue, .rodata r-- green, .data rw- yellow, .bss rw- orange), BSS note. Steps: (1) Linker groups sections into segments. (2) .text: machine code, r-x. (3) .rodata: constants, r--. (4) .data: initialized globals, rw-. (5) .bss: zeroed globals, rw-, zero bytes on disk.
3. `scene` **static-linking** — *Static linking.* Stage: main.o and utils.o boxes, libc.a archive, ld linker box, a.out output with "all code embedded". Steps: (1) Resolves every symbol at build time. (2) libc.a pulled in from static archive. (3) ld combines objects + resolves relocations. (4) Standalone binary; no runtime deps; larger file.
4. `try` **try-linking** — "gcc -static -nostdlib, _start calls exit syscall directly. Will it link?" answer `{ type: 'choice', value: 'yes-links' }`. Choices: `yes-links` ✓ (why: "_start defined, syscall inline, no unresolved symbols"), `no-printf` (why: "no printf called"), `no-main` (why: "main not required with -nostdlib"). Hint: Which symbols are actually referenced?
5. `scene` **dynamic-linking** — *Dynamic linking.* Stage: a.out box, ld-linux interpreter box, libc.so shared object, arrows, benefits text, ldd output. Steps: (1) Most binaries don't embed library code. (2) ELF names interpreter ld-linux. (3) ld-linux maps shared objects; one physical copy of libc. (4) Smaller binaries, shared pages, patchable. (5) ldd lists dependencies.
6. `scene` **exec-path** — *The exec path.* Stage: five vertical step boxes (execve → load ELF header → map segments → load interpreter → jump to entry), arrows. Steps: (1) execve syscall. (2) Kernel reads ELF header, checks arch. (3) Map LOAD segments as VMAs. (4) Map ld-linux if PT_INTERP present. (5) Set instruction pointer; for dynamic → ld-linux _start.
7. `blanks` **blanks-elf** — Lines: "ELF entry point field is [blank: e_entry]." "Dynamic linker is [blank: ld-linux]." "ldd lists [blank: shared library dependencies]."
8. `scene` **plt-got** — *PLT and GOT: lazy binding.* Stage: .text box with "call printf@plt", PLT trampoline box, GOT box (initially → resolver), _dl_runtime_resolve box, arrows. Steps: (1) Library calls go through PLT+GOT indirection. (2) PLT entry reads pointer from GOT. (3) GOT initially → resolver stub. (4) First call: resolver looks up symbol, patches GOT. (5) Second call: GOT → printf directly. Lazy binding.
9. `scene` **pmap-demo** — *Inspecting memory with pmap.* Stage: pmap command, output showing VMAs (myapp .text/.rodata/.data, libc.so, ld-linux, stack, vdso), note. Steps: (1) pmap = parsed /proc/pid/maps. (2) See program segments + shared libraries + stack + vDSO. (3) Permissions: r-x code, r-- rodata, rw- data/stack.
10. `workout` **workout-elf** — "Run readelf -l /bin/ls. Find INTERP path. Count LOAD segments and their permissions." answer type proof. Solution: INTERP = /lib64/ld-linux-x86-64.so.2; typically 4–5 LOAD segments (R E for .text, R for .rodata, RW for .data/.bss).
11. `explain` **explain-dynamic** — "Compare static vs dynamic linking. Security implications?" Points: static = self-contained, no deps, ideal for containers; dynamic = shared pages, smaller binaries, patchable; PLT/GOT overhead on first call; shared libs = security double edge (patch once vs LD_PRELOAD hijack).

---

# Unit 5 · File systems & I/O

## 16. `vfs` — The virtual filesystem (LKD 13 · 16 min)

**Goals**
- Understand why Linux uses a virtual filesystem layer
- Know the four VFS objects: superblock, inode, dentry, file
- Trace a path lookup through the dentry tree
- Understand mount points, file_operations, and the fd table

**Misconceptions:** Students think each filesystem exposes its own API; they conflate dentries with inodes; they assume a hard link creates a copy of the data.

**Beats**
1. `scene` **vfs-why** — *Dozens of filesystems, one interface.*
   Stage: blue app box top-center; green VFS box center; six orange mono FS labels (ext4, btrfs, XFS, NFS, FAT32, procfs) with fan arrows; yellow note.
   Steps: (1) "Linux supports dozens of filesystem types" — fade app + VFS boxes. (2) "VFS provides a single API" — fade arrows + FS labels. (3) "open/read/write work the same regardless" — fade note.

2. `scene` **four-objects** — *The four VFS objects.*
   Stage: title "VFS Object Model"; 2×2 grid — superblock (red, "One per mounted FS"), inode (purple, "One per file on disk"), dentry (blue, "One per path component"), file (teal, "One per open()"). Arrows: sb→inode, dentry→inode, file→dentry.
   Steps: (1) superblock — mounted FS, block size, root inode. (2) inode — permissions, size, block pointers. (3) dentry — links name to inode. (4) file — per open(), tracks offset.

3. `scene` **inode-detail** — *Inside an inode.*
   Stage: C struct `inode` code (i_mode, i_uid, i_gid, i_size, i_mtime, i_ino, i_nlink, i_op, i_fop); yellow note below.
   Steps: (1) show struct. (2) highlight i_mode + i_nlink — type/perms and link count. (3) highlight i_op + i_fop — function pointer tables per FS.

4. `try` **try-inode** — "Hard link `ln report.txt summary.txt` — how many inodes?"
   answer `{ type: 'choice', value: 'one-inode' }`. Choices: `one-inode` ✓ (why: "second dentry, same inode, i_nlink=2"), `two-inodes` (why: "reuses existing inode"), `one-dentry` (why: "ln creates a second dentry").
   Hint: hard links share inode number. Solution: new dentry → same inode; i_nlink increments; data stays until i_nlink=0.

5. `scene` **path-lookup** — *Path lookup: /usr/bin/ls.*
   Stage: path text top; tree "/" → "usr" → "bin" → "ls" with arrows; inode annotations (2→dir, 47→dir, 1203→file); numbered steps right.
   Steps: (1) start at root dentry. (2) lookup "usr" → inode 2 (dir). (3) lookup "bin" → inode 47 (dir). (4) lookup "ls" → inode 1203 (file), done.

6. `scene` **mount-points** — *Mount points.*
   Stage: "/" tree → home/, mnt/, proc/; below each: ext4 (green), FAT32 (orange), procfs (purple). Code: `mount /dev/sdb1 /mnt -t vfat`.
   Steps: (1) root FS mounted at /. (2) each mount point holds different FS. (3) mount attaches superblock at dentry — lookup crosses transparently.

7. `blanks` **blanks-vfs** — *VFS objects.*
   Lines: "File metadata is stored in the [blank: inode].", "A directory entry is a [blank: dentry].", "An open file is represented by a [blank: file].".
   Solution: inode stores per-file metadata; dentry links path component to inode; file object per open(), holds position + dentry pointer.

8. `scene` **file-operations** — *file_operations: function pointers.*
   Stage: C code `ext4_file_ops` struct with .open, .read, .write, .llseek, .mmap, .release; two yellow notes.
   Steps: (1) real ext4 ops table — function pointers. (2) highlight .read — kernel dispatches through it. (3) classic C polymorphism — one struct, many implementations.

9. `scene` **fd-table** — *The file descriptor table.*
   Stage: "Per-process fd table" with rows: fd 0–2 (stdin/out/err), fd 3 (/home/user/data.txt), fd 4 (/var/log/app.log). Notes below.
   Steps: (1) fds 0–2 are standard I/O. (2) open() allocates file object, returns lowest free index. (3) fd is just an index → struct file → dentry → inode → disk.

10. `scene` **dentry-cache** — *The dentry cache.*
    Stage: "dcache — dentry hash table" with 5 buckets; chained entries ("usr", "home", "bin", "ls", "bash"). Notes about hit rate.
    Steps: (1) dcache hash table avoids disk reads. (2) each bucket chains dentries; cache checked before disk. (3) >99% hit rate on typical running system.

11. `workout` **workout-path** — "Trace the kernel's path lookup for `/etc/passwd`." answer `{ type: 'proof' }`.
    Hints: two components; each needs dentry lookup + inode check. Solution: root dentry → lookup "etc" (confirm dir) → lookup "passwd" (file). Dcache checked each step; miss → filesystem's lookup op.

12. `explain` **explain-vfs** — "Why a VFS layer rather than filesystem-specific code?"
    Points: uniform API (open/read/write/close); new FS just implements ops; shared dcache/inode cache across all FS; transparent mount-point crossing.

---

## 17. `file-io` — Buffer and file I/O (LKD 16, LPI 4–5, 13 · 15 min)

**Goals**
- Trace the read and write paths through VFS and the page cache
- Understand dirty pages, writeback, and why write() does not mean on-disk
- Compare buffered I/O, direct I/O, stdio buffering, and mmap
- Know how readahead and adaptive prefetch improve sequential reads

**Misconceptions:** Students think write() guarantees data on disk; they conflate stdio buffering with the kernel page cache; they assume O_DIRECT is always faster.

**Beats**
1. `scene` **read-path** — *The read path.*
   Stage: vertical stack — Userspace (blue), VFS (purple), Page Cache (green), Block Device (orange) with right-side annotations for each layer.
   Steps: (1) "read() starts in userspace" — fade user box + "→ read(fd, buf, n)". (2) "VFS calls filesystem's read_iter" — fade VFS box. (3) "Cache hit → copy to user, no disk" — fade cache box. (4) "Cache miss → submit block I/O, process sleeps" — fade disk box.

2. `scene` **page-cache** — *The page cache.*
   Stage: inode box (purple, "file X") linked to 6 green page rects (pg 0–5). Notes: XArray keyed by offset; LRU active→inactive→reclaim; grows to fill free RAM.
   Steps: (1) each inode owns cached pages (address space). (2) XArray (radix tree) keyed by offset, O(1) lookup. (3) LRU lists: untouched pages migrate active→inactive→reclaim. (4) cache fills free RAM, shrinks under pressure.

3. `scene` **write-path** — *The write path.*
   Stage: C code `write(fd, buf, 4096)` with comments (copy → dirty → return → writeback ~30s). Timeline bar: "write() returns" → "page dirty" → "writeback → disk".
   Steps: (1) write() copies to page cache, marks page dirty. (2) returns instantly — data only in RAM. (3) background writeback thread flushes ~30s later.

4. `try` **try-cache** — "write() returns. Power fails 1s later. Is data on disk?"
   answer `{ type: 'choice', value: 'probably-not' }`. Choices: `probably-not` ✓ (why: "without fsync, data in page cache lost"), `yes-always` (why: "write is buffered"), `depends-fs` (why: "all major FS use page cache").
   Hint: think about fsync. Solution: write() only copies to page cache; fsync()/fdatasync() needed for durability.

5. `scene` **readahead** — *Readahead and prefetch.*
   Stage: 12 blocks in row; 0–3 green (app reads), 4–11 muted (prefetched). Notes: adaptive window 128 KB→2 MB; random access disables readahead.
   Steps: (1) kernel detects sequential pattern. (2) while app reads 0–3, kernel fetches 4–11. (3) adaptive: window doubles up to ~2 MB. (4) random access → readahead disabled.

6. `scene` **direct-io** — *Direct I/O with O_DIRECT.*
   Stage: side-by-side — Buffered (blue, app→cache→disk, ✓ readahead) vs Direct (orange, app→disk, ✓ no double-buffer). C code: open O_DIRECT, posix_memalign, read. Yellow database note.
   Steps: (1) buffered gives readahead/caching. (2) O_DIRECT bypasses cache, DMA to user buf. (3) buffer must be aligned to 4096. (4) databases prefer O_DIRECT — own buffer pool.

7. `blanks` **blanks-io** — *Page cache and writeback.*
   Lines: "The [blank: page cache] caches file data.", "Dirty pages flushed by [blank: writeback] daemon.", "O_DIRECT bypasses the [blank: page cache].".
   Solution: page cache keyed by inode+offset; dirty pages flushed by writeback/kworker; fsync for durability.

8. `scene` **stdio-buffering** — *Stdio buffering levels.*
   Stage: header "C stdio buffering (setvbuf)". Three boxes: _IOFBF (green, full, files), _IOLBF (yellow, line, terminals), _IONBF (red, unbuffered, stderr). Code: setvbuf example. Teal note: stdio buffers are userspace.
   Steps: (1) three modes via setvbuf. (2) full buffering — flush when buffer fills. (3) line buffering — flush on newline. (4) unbuffered — every write → syscall (stderr). (5) pipe switches stdout full→delayed output. (6) stdio buffers separate from kernel page cache.

9. `scene` **mmap-io** — *Memory-mapped I/O.*
   Stage: C code (open, mmap MAP_SHARED, pointer write, msync, munmap). Diagram: "virtual addr → page cache → disk". Pro: ✓ no copy. Con: ✗ SIGBUS on truncation.
   Steps: (1) mmap maps file into address space. (2) virtual address → page cache page, no copy. (3) zero-copy fast for random reads. (4) SIGBUS on truncation; harder error handling.

10. `workout` **workout-io** — "Create 10 MB file, run fincore, drop caches, fincore, cat file, fincore. What changed?"
    answer `{ type: 'proof' }`. Hints: fincore shows resident pages; drop_caches evicts; cat re-populates.
    Solution: after dd → all resident; after drop_caches → zero; after cat → all back via readahead.

11. `explain` **explain-cache** — "Why buffer writes in page cache? What are the risks?"
    Points: write() returns immediately; kernel coalesces writes; reads from RAM; risk: dirty pages lost on power failure (need fsync); heavy writes → writeback latency spikes.

---

## 18. `pipes-fifos` — Pipes and FIFOs (LPI 44 · 13 min)

**Goals**
- Understand pipe() and its two file descriptors
- Know how the shell wires pipes with fork and dup2
- Describe the pipe buffer ring: 16 pages, 64 KB
- Use FIFOs (named pipes) for unrelated processes
- Explain splice and tee for zero-copy pipe I/O

**Misconceptions:** Students think pipes are bidirectional; they forget to close unused pipe ends after fork (EOF never arrives); they think splice copies through userspace.

**Beats**
1. `scene` **pipe-concept** — *Two fds, one direction.*
   Stage: blue pipe rect center "Pipe (kernel buffer)"; writer box (green) left; reader box (yellow) right; one-way arrows. Notes: `pipe(fds) → fds[0]=read, fds[1]=write`; "Unidirectional."
   Steps: (1) pipe is a kernel buffer connecting two fds. (2) one writes, another reads. (3) pipe() returns fds[0]=read end, fds[1]=write end. (4) strictly one-way.

2. `scene` **shell-pipe** — *Shell pipes: fork + dup2.*
   Stage: code `ls -l | grep ".c"`; shell (parent) box; ls (green) + grep (yellow) children with pipe between. Four steps: pipe(fds), fork() twice, dup2 stdout→write in ls, dup2 stdin→read in grep.
   Steps: (1) shell does the plumbing. (2) pipe() creates buffer. (3) fork() twice. (4) dup2 replaces stdout in ls, stdin in grep.

3. `scene` **pipe-buffer** — *Pipe buffer ring.*
   Stage: 16 blue pages in 8×2 grid; title "ring of 16 pages"; "16 × 4 KB = 64 KB"; write/read head labels.
   Steps: (1) pipe backed by ring of page buffers. (2) 16 × 4 KB = 64 KB default. (3) write head advances, read head chases. (4) full → writer blocks; empty → reader blocks.

4. `try` **try-pipe** — "All write-end fds closed. What does child's read() return?"
   answer `{ type: 'choice', value: 'eof' }`. Choices: `eof` ✓ (why: "all write ends closed → EOF"), `block` (why: "blocks only while a write end is open"), `error` (why: "EPIPE is for writers").
   Hint: what triggers EOF? Solution: when every write-end fd is closed, read() returns 0 (EOF).

5. `scene` **fifo** — *FIFOs — named pipes.*
   Stage: code `mkfifo /tmp/myfifo`; purple box with path; two unrelated processes (A green, B yellow) with arrows. Notes about open() blocking.
   Steps: (1) mkfifo creates special file. (2) unrelated processes open same path. (3) open() blocks until both reader and writer exist; then behaves like anonymous pipe.

6. `scene` **splice-tee** — *splice and tee: zero-copy.*
   Stage: pipe A (blue), file/socket (orange), pipe B (teal). splice arrow pipe→file; tee arrow pipe→pipe. Three notes.
   Steps: (1) splice avoids userspace copy. (2) splice moves data pipe↔fd in kernel. (3) tee duplicates pipe data to second pipe, zero-copy. (4) both manipulate page references, not bytes.

7. `blanks` **blanks-pipe** — *Pipe fundamentals.*
   Lines: "pipe() returns [blank: 2] fds.", "Default capacity is [blank: 64] KB.", "splice avoids copying through [blank: user space].".
   Solution: 2 fds (0=read, 1=write); 64 KB (16×4 KB); splice moves page references in kernel.


   *Note: splice is used internally by `sendfile()` and powers efficient network file serving.*
8. `workout` **workout-pipe** — "pipe(fds) + fork(). Draw fd tables. Parent closes fds[0], child closes fds[1]. Why?"
   answer `{ type: 'proof' }`. Hints: both have fds[0]+fds[1] after fork; standard pattern ensures one writer/one reader.
   Solution: parent keeps write end, child keeps read end. Child must close write end or its read() never sees EOF.

9. `explain` **explain-pipe** — "Pipes vs shared memory for IPC?"
   Points: pipes — byte-stream + flow control; shared memory — zero-copy but needs explicit sync; pipes for producer-consumer; shared memory for high-throughput; pipes auto-cleanup; shm can outlive process.

---

## 19. `sockets` — Sockets (LPI 56–59 · 15 min)

**Goals**
- Understand the socket API as a file-descriptor endpoint for communication
- Distinguish Unix-domain sockets from TCP/IP sockets
- Trace the TCP three-way handshake: SYN, SYN-ACK, ACK
- Know what sk_buff is and why the kernel uses it

**Misconceptions:** Students think sockets are only for networking; they confuse which call blocks (accept vs listen); they don't realize Unix-domain sockets bypass TCP/IP entirely.

**Beats**
1. `scene` **socket-concept** — *What is a socket?*
   Stage: two process boxes (A blue, B green) with bidirectional purple arrow "bidirectional byte stream"; fd labels; notes about AF_UNIX/AF_INET.
   Steps: (1) socket is a communication endpoint. (2) each end is an fd — read/write/close work. (3) two families: AF_UNIX local, AF_INET network.

2. `scene` **tcp-flow** — *Server and client call flow.*
   Stage: Server column (socket→bind→listen→accept, blue); Client column (socket→connect, green); yellow arrow connect→accept; data note.
   Steps: (1) server: socket, bind, listen, accept. (2) client: socket, connect. (3) connect meets accept → new fd. (4) both sides send/recv on connected fd.

3. `scene` **three-way** — *TCP three-way handshake.*
   Stage: client/server vertical bars; diagonal arrows: SYN seq=x (yellow), SYN-ACK seq=y ack=x+1 (purple), ACK ack=y+1 (green). "ESTABLISHED" at bottom.
   Steps: (1) client sends SYN. (2) server replies SYN-ACK. (3) client sends ACK — connection established.

4. `try` **try-socket** — "socket, bind, listen, accept — which blocks?"
   answer `{ type: 'choice', value: 'accept' }`. Choices: `bind` (why: "assigns address"), `listen` (why: "sets backlog"), `accept` ✓ (why: "sleeps until handshake completes"), `socket` (why: "creates fd").
   Hint: three configure, one waits. Solution: accept blocks until fully-connected client on backlog.

5. `scene` **unix-domain** — *Unix-domain sockets.*
   Stage: kernel rect (red); /tmp/my.sock path (orange); two process boxes (A blue, B green) with arrows into kernel. Notes about no TCP/IP stack, ~2× faster.
   Steps: (1) use filesystem path, not IP:port. (2) data stays in kernel buffers — ~2× faster than loopback TCP.

6. `scene` **sk-buff** — *sk_buff: the packet buffer.*
   Stage: large purple rect "struct sk_buff"; four pointer labels: head, data, tail, end with descriptions. Notes about zero-copy layer traversal.
   Steps: (1) sk_buff holds every in-flight packet. (2) four pointers delimit region and payload. (3) layers adjust data/tail — zero-copy header manipulation.

7. `blanks` **blanks-socket** — *Socket concepts.*
   Lines: "Server calls [blank: accept] to wait.", "Unix-domain sockets use [blank: file paths].", "Kernel packet buffer is [blank: sk_buff].".
   Solution: accept blocks; file paths as address; sk_buff with head/data/tail/end for zero-copy.

8. `scene` **send-recv** — *Send and receive queues.*
   Stage: Sender (blue) + Receiver (green); two socket boxes (orange) each with send/recv queue labels; data arrow between.
   Steps: (1) every socket has send + receive queues. (2) send() → send queue → kernel transmits → recv queue. (3) recv() blocks if queue empty.

9. `workout` **workout-socket** — "TCP echo server pseudocode: accept, echo until disconnect."
   answer `{ type: 'proof' }`. Hints: socket→bind→listen→accept; loop recv/send; stop on recv=0.
   Solution: `socket; bind; listen; client=accept; loop recv→send; close`. Key: accept returns new fd.

10. `explain` **explain-sockets** — "Unix-domain vs TCP sockets?"
    Points: Unix-domain bypasses TCP/IP (~2× faster local); TCP works across machines; Unix-domain supports fd passing/credentials; choose Unix-domain for same-host, TCP for cross-host.

---

## 20. `io-mux` — I/O multiplexing and io_uring (LPI 63, LKD 14 · 16 min)

**Goals**
- Understand why one-thread-per-connection fails at scale
- Compare select, poll, and epoll scalability
- Know how epoll uses a red-black tree and ready list for O(1) dispatch
- Understand io_uring's submission and completion ring architecture

**Misconceptions:** Students think select/poll are O(1); they confuse edge-triggered with level-triggered; they think io_uring replaces epoll for all use cases.

**Beats**
1. `scene` **problem** — *The C10K problem.*
   Stage: server box (blue); 5 thread rects (purple) linked to client labels; "… 10,000 threads" (red); cost note: "~8 KB kernel stack + scheduling overhead."
   Steps: (1) one thread per connection — fine for 5. (2) 10K threads × 8 KB stack + scheduling → doesn't scale.

2. `scene` **select-poll** — *select() and poll().*
   Stage: title "select() / poll()"; purple fd set bar; red scan arrow "O(n) per call". Notes: select limited 1024; poll no limit but O(n); both copy fd set each call.
   Steps: (1) one thread hands kernel fd set. (2) kernel scans every fd — O(n). (3) select 1024 limit; poll removes it; both copy every call.

3. `scene` **epoll** — *epoll: O(1) per ready fd.*
   Stage: three C code blocks (epoll_create1, epoll_ctl, epoll_wait) with step annotations. Green "O(1) per ready fd" note.
   Steps: (1) epoll_create1 → epoll instance fd. (2) epoll_ctl registers fds once. (3) epoll_wait returns only ready fds — O(1) per ready.

4. `try` **try-epoll** — "10K fds registered, 3 ready. How many events returned?"
   answer `{ type: 'choice', value: '3' }`. Choices: `10000` (why: "that's select/poll"), `3` ✓ (why: "only ready fds"), `1024` (why: "select limit"), `0` (why: "3 are ready").
   Hint: epoll reports only ready fds. Solution: returns exactly 3; never scans the other 9,997.

5. `scene` **epoll-internals** — *epoll internals: rbtree + ready list.*
   Stage: left "Red-black tree" (blue) with 5 nodes; right "Ready list" (green) with linked entries (fd 42 EPOLLIN, fd 87 EPOLLIN, fd 315 EPOLLOUT). Callback + wait notes.
   Steps: (1) all registered fds in rbtree — O(log n) add/remove. (2) kernel callback moves ready fd to linked list. (3) epoll_wait drains ready list — O(ready) not O(total).

6. `scene` **et-lt** — *Edge-triggered vs level-triggered.*
   Stage: side-by-side — LT (blue, default, "fires every time still readable") vs ET (orange, EPOLLET, "fires once on transition"). Rule + nginx note.
   Steps: (1) level-triggered: fires every wait while readable — simpler. (2) edge-triggered: fires once, must drain. (3) rule: loop until EAGAIN; nginx uses ET.

7. `blanks` **blanks-epoll** — *epoll concepts.*
   Lines: "epoll_ctl with [blank: EPOLL_CTL_ADD] adds a fd.", "epoll_wait returns only [blank: ready] fds.", "Edge-triggered requires reading until [blank: EAGAIN].".
   Solution: EPOLL_CTL_ADD (MOD/DEL to change/remove); only ready fds returned; must drain until EAGAIN.

8. `scene` **io-uring-overview** — *io_uring: shared-memory rings.*
   Stage: Userspace (blue) top; Kernel (red) bottom; SQ (orange) + CQ (green) boxes; purple shared-memory bar between. SQPOLL note.
   Steps: (1) io_uring (kernel 5.1) — two shared ring buffers. (2) SQ holds requests, CQ holds results, both mmap'd. (3) SQPOLL: kernel polls SQ — zero syscalls steady state.

9. `scene` **io-uring-flow** — *io_uring: SQE → CQE flow.*
   Stage: 5 step boxes in cycle: app prepares SQE (blue) → write SQ tail (blue) → kernel reads SQ head (red) → kernel performs I/O (red) → CQE in CQ (green). Arrow back to app. Batch note.
   Steps: (1) app prepares SQE. (2) advances SQ tail — visible to kernel. (3) kernel reads head, performs I/O. (4) kernel writes CQE; app reads it; many ops batched.

10. `scene` **comparison** — *select vs poll vs epoll vs io_uring.*
    Stage: table — Max fds (1024/∞/∞/∞), Per-call cost (O(n)/O(n)/O(ready)/O(1) amort), fd copy (every/every/once/shared), Kernel (1983+/1986+/2.5.44+/5.1+). Takeaway text.
    Steps: (1) show headers. (2) select/poll: O(n) + copy every call. (3) epoll register once; io_uring shared mem + zero syscalls.

11. `workout` **workout-epoll** — "Pseudocode for single-threaded epoll echo server, multiple clients."
    answer `{ type: 'proof' }`. Hints: listen fd in epoll; distinguish listen (accept) vs client (recv/send); ET: drain until EAGAIN.
    Solution: epoll_create1; add listen_fd; loop epoll_wait → accept new clients (nonblocking, EPOLLIN|EPOLLET) or recv/send in drain loop. Listen fd LT; clients ET.

12. `explain` **explain-mux** — "When to use each multiplexer?"
    Points: select — portable, small fd counts, 1024 limit; poll — no limit, portable; epoll — Linux, O(ready), standard for high-perf (nginx); io_uring — zero syscalls, max throughput on 5.1+.

---

# Unit 6 · Signals & interrupts

## 21. `signals` — Signals (LPI 20–22, 24 · 14 min)

**Goals**
- Name the most common POSIX signals and their default actions
- Install a handler with sigaction and understand the sa struct
- Explain signal masks and per-thread blocking with sigprocmask
- Identify async-signal-safe functions and avoid reentrant traps

**Misconceptions:** Students think `signal()` is fine (it's non-portable and racy). They assume all libc functions are safe inside handlers. They forget SIGKILL/SIGSTOP cannot be caught.

**Beats**
1. `scene` **signal-concept** — *Software interrupts.* Stage: kernel box (blue, top), process box (green, below), orange arrow between, muted note at bottom. Steps: (1) "A signal is a software interrupt that the kernel delivers to a process." — kernel box fades in. (2) "The process is running its own code — it did not ask for this notification." — process box fades in. (3) "Signals are asynchronous: delivered the next time the process returns to user space." — arrow, label, and note fade in.
2. `scene` **common-signals** — *Common signals.* Stage: monospace table header, 6 signal rows (SIGINT, SIGTERM, SIGKILL, SIGSEGV, SIGCHLD, SIGSTOP), SIGKILL/SIGSTOP in red, kill-note at bottom. Steps: (1) "Here are the six signals you will encounter most often." — first three rows fade in. (2) "SIGSEGV dumps core; SIGCHLD notifies a parent." — rows 4–5 fade in. (3) "SIGSTOP freezes a process; neither SIGKILL nor SIGSTOP can be caught." — row 6 and kill-note fade in.
3. `scene` **sigaction** — *Installing a handler with sigaction.* Stage: C code block showing sigaction struct setup; three labelled boxes (sa_handler green, sa_mask purple, sa_flags yellow); SA_RESTART note; "prefer sigaction" note. Steps: (1) code writes. (2) Three field boxes fade in. (3) SA_RESTART note fades in. (4) "prefer sigaction" note fades in.
4. `try` **try-signal** — "A programmer installs a handler for SIGKILL with sigaction. The process then receives SIGKILL. What happens?" answer `{ type: 'choice', value: 'terminated' }`. Choices: `terminated` ✓ (why: "Correct — the kernel enforces SIGKILL; sigaction returns EINVAL for it."), `handler` (why: "No — SIGKILL cannot be caught."), `blocked` (why: "No — SIGKILL cannot be blocked either."). Hint: SIGKILL is special — the kernel enforces it unconditionally. Solution: SIGKILL and SIGSTOP cannot be caught, blocked, or ignored. The sigaction call itself fails with EINVAL.
5. `scene` **delivery-mechanism** — *Signal delivery in four steps.* Stage: four coloured boxes in a row (Generate blue, Check green, Handler orange, sigreturn purple) with arrows between, plus sigframe note and sigreturn note. Steps: (1) "Generate: set bit in pending mask." — box 1 fades in. (2) "Check pending & ~blocked on return to user space." — box 2 + arrow. (3) "Push sigframe, divert to handler." — box 3 + arrow + frame note. (4) "sigreturn restores context." — box 4 + arrow + ret note.
6. `scene` **signal-mask** — *Signal masks and sigprocmask.* Stage: 16-cell bitmask row (first 3 red=blocked), title "Per-thread signal mask", C code block for sigprocmask, pthread_sigmask note. Steps: (1) "Every thread has a signal mask bitmask." — bits and labels fade in. (2) "Blocked signals stay pending." (3) "sigprocmask modifies the mask." — code writes. (4) "In threaded code, use pthread_sigmask." — note fades in.
7. `blanks` **blanks-signal** — Lines: "SIGKILL is signal number [blank: 9].", "The signal mask [blank: blocks] signals from being delivered.", "sigaction replaces the older [blank: signal] function." Solution: 9 is SIGKILL, blocked signals are deferred, sigaction replaces the non-portable signal() function.
8. `scene` **async-safety** — *Async-signal safety.* Stage: safe box (green) listing write/_exit/sig_atomic_t/signal/read; unsafe box (red) listing printf/malloc/free/fopen/syslog; orange "unsafe hold locks → deadlock" note; yellow rule note; sig_atomic_t note. Steps: (1) "Handler must only call safe functions." — safe box + list. (2) "Most stdlib functions are unsafe." — unsafe box + list. (3) "printf mid-lock + handler printf = deadlock." — why note. (4) "Rule: only async-signal-safe; use sig_atomic_t for flags." — rule + sigatomic notes.
9. `scene` **reentrant-trap** — *The reentrant trap.* Stage: main box with "printf(Hello)" and lock icon; SIGINT arrow to handler box with "printf(caught)"; DEADLOCK box; fix code (volatile sig_atomic_t). Steps: (1) main holds stdout lock. (2) Signal diverts to handler calling printf. (3) Handler tries same lock → DEADLOCK. (4) Fix: set a flag, check in main loop.
10. `workout` **workout-signal** — "Identify every async-signal-unsafe call in this handler: malloc, sprintf, fprintf, free, exit." answer type proof. Hints: check POSIX safe list; malloc/sprintf/fprintf/free use locks; exit runs atexit. Solution: malloc/free hold heap locks; sprintf/fprintf use stdio locks; exit calls atexit → use _exit instead.
11. `explain` **explain-signals** — "How do signals differ from hardware interrupts?" Points: signals are software kernel-to-process vs hardware device-to-CPU; signals delivered at return to user space vs immediate in interrupt context; both have restricted callable functions; signals numbered 1–64, IRQs by hardware lines.

---

## 22. `interrupts` — Interrupts and interrupt handlers (LKD 7 · 15 min)

**Goals**
- Understand how hardware IRQs transfer control from a device to a handler
- Trace the six steps from interrupt signal to return-from-interrupt
- Know what code can and cannot run in interrupt context
- Register and share IRQ lines with request_irq

**Misconceptions:** Students think interrupt handlers can sleep or call kmalloc(GFP_KERNEL). They confuse CPU exceptions (divide-by-zero) with device IRQs. They assume each device gets its own IRQ line.

**Beats**
1. `scene` **interrupt-concept** — *Device raises an IRQ.* Stage: CPU box (blue, top), three device boxes (Disk, NIC, Keyboard green, bottom row), yellow IRQ arrow from disk to CPU, red "→ CPU jumps to interrupt handler" text. Steps: (1) "CPU executing user program." — CPU fades in. (2) "Devices sit on the bus." — disk, NIC, keyboard fade in. (3) "Disk finished a read — raises an IRQ." — arrow + label. (4) "CPU stops and jumps to interrupt handler." — program fades out, handler text fades in.
2. `scene` **vector-table** — *The interrupt vector table.* Stage: grey table rect, title "Interrupt Vector Table", rows (0→divide_error, 1→debug, …, 14→page_fault, …, 32→timer, 33→keyboard, 34→disk), note "0–31 exceptions, 32+ device IRQs", ARM note. Steps: (1) "CPU consults the IVT." — table + title. (2) "First 32: CPU exceptions." — rows 0–4. (3) "32+: device IRQs." — rows 5–7 + note. (4) "ARM: exception vectors at 0xFFFF0000." — ARM note.
3. `scene` **handler-flow** — *Six steps of interrupt handling.* Stage: six stacked boxes (save registers, switch to interrupt stack, look up handler, call handler (yellow), ack IRQ, restore + iret). Steps: one box per step, narrating each of the six phases.
4. `try` **try-interrupt** — "Your interrupt handler calls kmalloc(GFP_KERNEL). What happens?" answer `{ type: 'choice', value: 'bug-sleep' }`. Choices: `bug-sleep` ✓ (why: "GFP_KERNEL can sleep; interrupt context cannot."), `works` (why: "No — GFP_KERNEL may sleep."), `returns-null` (why: "No — kernel detects scheduling attempt and raises BUG."). Hint: what does GFP_KERNEL allow that interrupt context forbids? Solution: use GFP_ATOMIC instead.
5. `scene` **request-irq** — *Registering a handler with request_irq.* Stage: C code for request_irq call, handler signature, return values note (IRQ_HANDLED/IRQ_NONE), free_irq code. Steps: (1) "request_irq passes IRQ number, handler, flags, name, device ID." — code fades in. (2) "Handler returns IRQ_HANDLED or IRQ_NONE." — sig + retvals. (3) "free_irq to unregister." — free code.
6. `scene` **shared-irq** — *Shared IRQ lines.* Stage: yellow IRQ 11 vertical bar; NIC driver box (green) + arrow; sound card driver box (purple) + arrow; "each handler checks device status" note. Steps: (1) "PCI devices often share the same IRQ." — bar. (2) "NIC registers with IRQF_SHARED." — NIC box. (3) "Sound card also registers." — sound box. (4) "Kernel calls both; each checks its device." — note.
7. `blanks` **blanks-irq** — Lines: "Interrupt handlers run in [blank: interrupt] context.", "They must not [blank: sleep].", "Drivers register handlers with [blank: request_irq]." Solution: interrupt context, cannot sleep, request_irq with IRQ number/handler/flags/name/dev_id.
8. `scene` **interrupt-stack** — *Per-CPU interrupt stacks.* Stage: four CPU columns each with an IRQ stack box (16 KB), note "no locking needed for the stack itself." Steps: (1) "Each CPU gets a 16 KB interrupt stack." — all CPU stacks fade in. (2) "Separate stacks = no stack contention." — note.
9. `scene` **nesting** — *Nesting and disabling IRQs.* Stage: timeline bar, IRQ 5 handler block (blue), nested IRQ 10 block (red, above), code for local_irq_disable/enable, warning "keep disabled tiny." Steps: (1) "Higher-priority can preempt lower-priority handler." — IRQ 5 block. (2) "IRQ 10 nests on top." — IRQ 10 block. (3) "local_irq_disable for exclusive access." — code. (4) "Every µs with interrupts off adds latency." — warning.
10. `workout` **workout-handler** — "Write pseudocode for a keyboard interrupt handler: read scancode, convert to char, wake waiting process." answer type proof. Hints: inb(KBD_DATA_PORT), lookup table, wake_up on wait queue. Solution: read scancode, enqueue char, wake_up(&kbd_wait_queue), return IRQ_HANDLED.
11. `explain` **explain-latency** — "Why must interrupt handlers finish quickly?" Points: interrupted code is frozen on that CPU; slow handlers queue up other IRQs; missed deadlines and dropped data; Linux splits into top/bottom half to keep handlers short.

---

## 23. `bottom-halves` — Bottom-half processing (LKD 8 · 15 min)

**Goals**
- Explain the top-half / bottom-half split and why interrupt handlers must be fast
- Distinguish softirqs, tasklets, and workqueues
- Describe threaded IRQs and request_threaded_irq
- Understand how PREEMPT_RT converts bottom halves into schedulable threads

**Misconceptions:** Students think softirqs can sleep. They confuse tasklets with kernel tasks/threads. They don't realize PREEMPT_RT converts spinlocks to sleeping mutexes.

**Beats**
1. `scene` **split-motivation** — *The top/bottom half split.* Stage: NIC device box (orange), CPU box (blue), red IRQ arrow; top-half box (red: ACK hardware, grab data, schedule bottom half); bottom-half box (green: process data, update state, can sleep maybe); yellow danger note. Steps: (1) "Device fires IRQ, CPU jumps to handler." — arrow. (2) "Top half runs with interrupts disabled — ACK and get out." — top box. (3) "Heavy work deferred to bottom half, interrupts re-enabled." — bottom box. (4) "Every µs in top half blocks all other interrupts." — danger note.
2. `scene` **softirq** — *Softirqs.* Stage: title "Softirqs — fixed kernel bottom halves"; 8 entries (HI_SOFTIRQ, TIMER, NET_TX, NET_RX, BLOCK, TASKLET, SCHED, RCU) with names and descriptions; note "fixed at compile time, ~10 entries." Steps: (1) "Softirqs are the lowest-level bottom-half mechanism." — title. (2) "Each has a number and handler: NET_TX, NET_RX, timers, block, scheduler, RCU." — entries animate in sequence. (3) "Cannot add from modules; handler must be reentrant." — note.
3. `scene` **tasklets** — *Tasklets (deprecated).* Stage: title "Tasklets — built on softirqs"; C code (DECLARE_TASKLET + tasklet_schedule); three property lines (serialised, softirq context no sleep, deprecated). Steps: (1) "Dynamically allocatable, scheduled from top half." — title + code. (2) "Serialised per-tasklet, cannot sleep." — props 1–2. (3) "Deprecated — use workqueues or threaded IRQs." — prop 3.
4. `try` **try-bottom** — "A network packet arrives. NIC fires IRQ. What does the top half do, and which softirq processes the packet?" answer `{ type: 'choice', value: 'ack-netrx' }`. Choices: `ack-netrx` ✓ (why: "Top half ACKs NIC and raises NET_RX_SOFTIRQ; softirq runs NAPI."), `top-processes` (why: "Processing full packet in top half blocks interrupts too long."), `workqueue` (why: "Network stack uses softirqs, not workqueues."). Hint: which softirq numbers are for networking? Solution: top half ACKs NIC → NET_RX_SOFTIRQ → NAPI polling loop.
5. `scene` **workqueue** — *Workqueues.* Stage: title "Workqueues — kernel threads"; C code (DECLARE_WORK + schedule_work); purple kworker thread box with work items; green "can sleep" note; "process context" note. Steps: (1) "Declare a work item, schedule_work to enqueue." — title + code. (2) "kworker threads pull from queue." — thread box + items. (3) "Process context: can sleep, allocate, take mutexes." — sleep + sched notes.
6. `scene` **threaded-irq** — *Threaded IRQs.* Stage: title "request_threaded_irq()"; C code with quick_check and thread_fn; top-half box (red, quick_check → IRQ_WAKE_THREAD); arrow; bottom-half box (teal, thread_fn: heavy work, can sleep); note "irq/<N>-<name> thread"; benefit "preferred for new drivers." Steps: (1) "Combines top and bottom in one API." — title + code. (2) "Quick-check verifies device, returns IRQ_WAKE_THREAD." — top box. (3) "Thread function runs in its own kernel thread, can sleep." — arrow + bottom box + note. (4) "Preferred for new drivers — clean, sleepable, RT-friendly." — benefit.
7. `blanks` **blanks-bh** — Lines: "Softirqs run in [blank: softirq] context.", "Workqueues run in [blank: process] context.", "Threaded IRQ handlers run in [blank: process] context." Solution: softirqs in interrupt context, workqueues and threaded IRQs in process context.
8. `scene` **preempt-rt** — *PREEMPT_RT.* Stage: title "PREEMPT_RT — fully preemptible kernel"; standard kernel box (blue) with 3 items; PREEMPT_RT box (red) with 3 converted items (softirqs→ksoftirqd, IRQs→threaded, spinlocks→rt_mutex); goal note; "merged Linux 6.12" note. Steps: (1) "Standard kernel: softirqs/hardirqs non-preemptible." — std box. (2) "PREEMPT_RT converts all to schedulable threads." — RT box. (3) "Bounded worst-case latency; merged in Linux 6.12." — goal + merged notes.
9. `scene` **comparison** — *Bottom-half comparison.* Stage: header "Bottom-half comparison"; 4-column table (Mechanism, Context, Can sleep?, Concurrency); 4 rows: Softirq (Interrupt/No/Per-CPU parallel), Tasklet (Interrupt/No/Serialised), Workqueue (Process/Yes/Kernel threads), Threaded IRQ (Process/Yes/Dedicated thread); takeaway note. Steps: (1) "Compare all four side by side." — header + columns. (2) "Softirqs and tasklets: interrupt context, no sleep." — rows 1–2. (3) "Workqueues and threaded IRQs: process context, can sleep. Modern drivers should use these." — rows 3–4 + takeaway.
10. `workout` **workout-bh** — "Design a top/bottom split for a temperature sensor on I²C (I²C requires sleeping)." answer type proof. Hints: I²C sleeps — which mechanisms allow it? Consider threaded IRQs. Softirqs/tasklets cannot sleep. Solution: request_threaded_irq; quick_check verifies sensor interrupt → IRQ_WAKE_THREAD; thread_fn reads I²C register (sleeps) and updates sysfs.
11. `explain` **explain-split** — "Why does Linux split interrupt handling into top and bottom halves?" Points: top half runs with interrupts disabled — too long causes missed interrupts and data loss; bottom half runs with interrupts re-enabled; different mechanisms offer different tradeoffs; PREEMPT_RT extends this by threading all bottom halves.

---

## 24. `review-2` — Exam 2 review (LKD 7–8, 12–16 · 18 min)

**Goals**
- Walk a virtual address through a multi-level page table by hand
- Apply the buddy allocator split/merge algorithm
- Map VMA operations to mmap/munmap/mprotect calls
- Trace a VFS path lookup through dentries and inodes
- Explain page cache hits, misses, and writeback
- Diagram pipe buffer states and blocking behaviour
- Compare epoll, select, and poll scalability
- Describe io_uring submission and completion ring flow
- Identify async-signal-safe functions and signal handler constraints
- Distinguish interrupt top-half and bottom-half processing
- Explain how virtual memory provides process isolation

**Misconceptions:** Broad review — students mix up which contexts allow sleeping, confuse edge-triggered with level-triggered epoll, forget demand paging, and conflate page cache with buffer cache.

**Beats**
1. `scene` **orientation** — *What this review covers.* Stage: title "Exam 2 Review — Units 4-6" (purple); 6 topic boxes in 2×3 grid (Page tables & buddy, VMAs & mmap, VFS & page cache, Pipes & I/O mux, Signals & safety, Interrupts & halves); tip "15 practice problems." Steps: (1) "Welcome to Exam 2 review — 15 problems covering Units 4–6." — title + topic boxes animate in. (2) "Treat every problem like an exam question." — tip.
2. `workout` **review-page-walk** — "AArch64 4-level page table: given VA 0x0000_7F40_0021_B000, find L0–L3 indices, compute physical address from PFN 0x1A3F0, explain Access Flag fault." answer type proof. Hints: bits [47:39]=L0, [38:30]=L1, [29:21]=L2, [20:12]=L3; bottom 12 = offset; clear AF triggers page fault. Solution: L0=254, L1=256, L2=1, L3=27; PA=0x0001_A3F0_0000; AF fault → kernel sets flag, retries.
3. `blanks` **review-buddy-alloc** — Lines: "Buddy allocator manages memory in blocks of [blank: 2^n pages].", "3-page request rounds up to [blank: 4 pages (order 2)].", "Two free buddies [blank: merge into order n+1].", "Maximum order is [blank: 10 (4 MiB)]." Solution: power-of-two page blocks, order 2 for 3 pages, merge recursively, MAX_ORDER=11 → highest order 10.
4. `try` **review-vma-mmap** — "After mmap(NULL, 8192, PROT_READ|PROT_WRITE, MAP_PRIVATE|MAP_ANONYMOUS, -1, 0), which is TRUE?" answer `{ type: 'choice', value: 'c' }`. Choices: `a` (why: "Pages not allocated until touched — demand paging."), `b` (why: "No physical memory mapped yet."), `c` ✓ (why: "mmap only creates the VMA; physical frames allocated on demand."), `d` (why: "Anonymous mappings not in page cache."). Hint: Linux uses demand paging. Solution: VMA created, no physical pages until first fault.
5. `workout` **review-vfs-lookup** — "Trace open('/home/alice/notes.txt', O_RDONLY) through VFS." answer type proof. Hints: starts at root dentry; dcache check per component; struct file + fd result. Solution: root dentry → d_lookup each component → dcache hit or filesystem lookup → allocate struct file → assign fd.
6. `try` **review-page-cache** — "read(fd, buf, 4096) on a page not in cache. What happens?" answer `{ type: 'choice', value: 'b' }`. Choices: `a` (why: "read blocks, not EAGAIN."), `b` ✓ (why: "Allocate page, submit block I/O, sleep, copy to user on completion."), `c` (why: "Direct mapping is mmap, not read."), `d` (why: "Only O_DIRECT bypasses page cache."). Solution: allocate page → add to cache → block I/O → sleep → wake → copy_to_user.
7. `blanks` **review-pipe-buffer** — Lines: "Default pipe capacity is [blank: 64 KiB].", "Write to full pipe [blank: blocks the writer].", "Read from empty pipe blocks unless [blank: all write ends are closed].", "SIGPIPE sent when writing to pipe whose [blank: read end is closed]." Solution: 64 KiB (16 pages), writer blocks, EOF when no writers, SIGPIPE when no readers.
8. `try` **review-epoll-select** — "10,000 connections, ~20 active. Why does epoll outperform select?" answer `{ type: 'choice', value: 'a' }`. Choices: `a` ✓ (why: "epoll returns only ready fds — O(active) vs O(total)."), `b` (why: "epoll uses more memory per fd."), `c` (why: "epoll_wait is a syscall; io_uring uses shared memory."), `d` (why: "FD_SETSIZE limit is practical, not the core reason."). Solution: select scans all fds each call; epoll returns only ready ones.
9. `blanks` **review-io-uring** — Lines: "App places requests on the [blank: submission queue (SQ)].", "Kernel posts results on the [blank: completion queue (CQ)].", "Rings avoid [blank: copy overhead per I/O].", "Syscall-free submission uses [blank: IORING_SETUP_SQPOLL]." Solution: SQ for requests, CQ for results, shared-memory rings avoid copy, SQPOLL kernel thread polls SQ.
10. `workout` **review-signal-safety** — "Handler calls printf while main is in printf. (1) What goes wrong? (2) Name 3 safe functions. (3) Recommended handler pattern." answer type proof. Hints: printf holds lock; write() is safe; volatile sig_atomic_t flag or self-pipe. Solution: deadlock on stdio lock; safe: write/_exit/signal/read; set flag in handler, check in main loop or use self-pipe trick.
11. `try` **review-irq-constraints** — "Which is ALLOWED in a hardware interrupt handler?" answer `{ type: 'choice', value: 'd' }`. Choices: `a` (why: "GFP_KERNEL sleeps → forbidden."), `b` (why: "Mutexes sleep → forbidden."), `c` (why: "copy_to_user may fault → forbidden."), `d` ✓ (why: "spin_lock busy-waits, never sleeps — safe if lock not held on this CPU."). Solution: no sleeping in interrupt context; use GFP_ATOMIC, spinlocks, kernel buffers.
12. `try` **review-top-bottom-half** — "NIC interrupt: (A) ack + copy packet, (B) TCP/IP stack. Which goes where?" answer `{ type: 'choice', value: 'b' }`. Choices: `a` (why: "Full TCP in top half = too slow."), `b` ✓ (why: "A in top half; B in bottom half via NET_RX_SOFTIRQ/NAPI."), `c` (why: "Must ack hardware promptly in top half."), `d` (why: "Backwards."). Solution: top half acks + grabs packet; bottom half runs protocol stack with interrupts re-enabled.
13. `scene` **midpoint-recap** — *Quick check — halfway there.* Stage: title "Halfway there" (purple); 6 recap items (page walk, buddy, mmap, VFS, page cache, pipes); tip "Six more to go." Steps: (1) "Quick recap of first six problems." — title + items animate in sequence. (2) "Six more covering I/O mux, io_uring, signals, interrupts, VM isolation." — tip.
14. `try` **review-epoll-edge** — "100 bytes arrive on edge-triggered epoll socket. App reads 60 bytes, calls epoll_wait. What happens?" answer `{ type: 'choice', value: 'c' }`. Choices: `a` (why: "That's level-triggered."), `b` (why: "No error — just blocks."), `c` ✓ (why: "Edge-triggered fires only on new data; 40 unread bytes don't re-trigger."), `d` (why: "Kernel never discards data."). Solution: must drain fully with read loop until EAGAIN; edge = one notification per state transition.
15. `explain` **review-explain-vm-isolation** — "How does virtual memory provide process isolation?" Points: each process has own page table (TTBR0/CR3); kernel switches tables on context switch; PTE permission bits enforce access; kernel mediates sharing via shmget/mmap MAP_SHARED; attacker needs kernel vuln or side-channel to bypass.
16. `try` **review-self-pipe** — "Why is the self-pipe trick necessary?" answer `{ type: 'choice', value: 'a' }`. Choices: `a` ✓ (why: "Signal between flag check and select → program blocks forever."), `b` (why: "Signals can interrupt select (EINTR)."), `c` (why: "Handlers can set volatile sig_atomic_t."), `d` (why: "SIGPIPE is unrelated."). Solution: TOCTOU race between checking flag and entering select; self-pipe makes signal visible as readable fd.
17. `try` **review-mprotect** — "mprotect sets page PROT_READ, then process writes. What happens?" answer `{ type: 'choice', value: 'b' }`. Choices: `a` (why: "PTE now read-only; MMU enforces."), `b` ✓ (why: "MMU raises permission fault; kernel sends SIGSEGV."), `c` (why: "Hardware traps, doesn't silently drop."), `d` (why: "VMA says read-only, so no COW."). Solution: mprotect updates PTE → write triggers data abort → SIGSEGV with SEGV_ACCERR.
18. `scene` **recap** — *Review complete.* Stage: 11 recap items covering all topics (page tables, buddy, mmap, VFS, page cache, pipes, epoll, io_uring, signals, interrupts) plus "Good luck on Exam 2!" Steps: one item per step, narrating the key takeaway for each topic area, ending with good luck message.

---

## Lecture index

| # | id | Title | Beats | Minutes |
|---|---|---|---|---|
| 1 | linux-intro | What is an operating system? | 8 | 14 |
| 2 | syscalls | System calls | 8 | 15 |
| 3 | modules | Kernel modules and /proc | 8 | 14 |
| 4 | processes | Processes | 8 | 16 |
| 5 | timing | Time sources and timing | 8 | 14 |
| 6 | tracing | Kernel tracing: ftrace and eBPF | 8 | 15 |
| 7 | kernel-sync | Kernel synchronization | 8 | 16 |
| 8 | userspace-sync | Userspace synchronization | 8 | 14 |
| 9 | fair-scheduling | Fair scheduling: CFS and EEVDF | 8 | 16 |
| 10 | rt-scheduling | Real-time scheduling | 8 | 14 |
| 11 | review-1 | Exam 1 review | 8 | 18 |
| 12 | page-tables | Virtual memory and page tables | 8 | 17 |
| 13 | kernel-memory | Kernel memory allocation | 8 | 14 |
| 14 | address-spaces | Address spaces and shared memory | 8 | 15 |
| 15 | linking | Program execution and linking | 8 | 15 |
| 16 | vfs | The virtual filesystem | 8 | 16 |
| 17 | file-io | Buffer and file I/O | 8 | 15 |
| 18 | pipes-fifos | Pipes and FIFOs | 8 | 13 |
| 19 | sockets | Sockets | 8 | 15 |
| 20 | io-mux | I/O multiplexing and io_uring | 8 | 16 |
| 21 | signals | Signals | 11 | 14 |
| 22 | interrupts | Interrupts and interrupt handlers | 11 | 15 |
| 23 | bottom-halves | Bottom-half processing | 11 | 15 |
| 24 | review-2 | Exam 2 review | 18 | 18 |

---

# Supplementary: Beyond CSE 4202

The following lectures cover classic OS concepts from OSTEP and Silberschatz that the Linux-kernel-focused
CSE 4202 schedule does not cover in depth. They are marked as supplementary on the course home page.

**Gap analysis.** The existing 24 lectures follow the CSE 4202 syllabus faithfully (Linux kernel internals:
syscalls, processes, scheduling with EEVDF, virtual memory with AArch64 page tables, VFS, synchronization,
interrupts). Compared against OSTEP (Arpaci-Dusseau, v1.10) and a typical Silberschatz-based syllabus, the
following topics were missing or only touched on:

| Topic | OSTEP chapters | Why missing from 4202 |
|---|---|---|
| Classic scheduling policies (FIFO, SJF, RR, MLFQ) | 7–9 | 4202 teaches Linux's EEVDF directly |
| Segmentation, base-and-bounds | 15–16 | 4202 jumps to paging (AArch64 has no segmentation) |
| Page replacement (FIFO, OPT, LRU, clock) | 22 | 4202 covers Linux's page cache but not policy theory |
| Swapping and thrashing | 21–23 | 4202 recommends OSTEP 21–22 as supplemental |
| Classic sync problems (dining philosophers, etc.) | 31 | 4202 covers Linux locks/RCU, not textbook problems |
| Deadlock theory (Banker's algorithm) | 32 | 4202 mentions lockdep but not formal deadlock theory |
| HDD/SSD models, disk scheduling | 37, 44 | 4202 recommends OSTEP 38, 44 as supplemental |
| FS implementation (inodes, FAT, FFS) | 40–41 | 4202 covers VFS layer, not on-disk structures |
| Crash consistency, journaling, RAID | 38, 42–43 | 4202 recommends OSTEP 38, 42 as supplemental |

**Not included:** distributed systems (NFS, AFS — OSTEP 48–50), security/protection (OSTEP 52–57), and
virtualization/VMMs (OSTEP appendix) are omitted as they go beyond what most single-semester OS courses cover.

## Unit 7 · Beyond 4202: CPU & memory concepts

## 25. `classic-scheduling` — Classic scheduling policies (OSTEP 7 · 16 min)
## 26. `mlfq` — MLFQ and lottery scheduling (OSTEP 8–9 · 15 min)
## 27. `segmentation` — Segmentation and address translation (OSTEP 15–16 · 15 min)
## 28. `page-replacement` — Page replacement policies (OSTEP 22 · 16 min)
## 29. `swapping-thrashing` — Swapping and thrashing (OSTEP 21–23 · 14 min)

## Unit 8 · Beyond 4202: concurrency & persistence

## 30. `classic-sync` — Classic synchronization problems (OSTEP 31 · 15 min)
## 31. `deadlock` — Deadlock (OSTEP 32 · 16 min)
## 32. `storage-hw` — HDDs, SSDs, and disk scheduling (OSTEP 37, 44 · 15 min)
## 33. `fs-impl` — File system implementation (OSTEP 40–41 · 16 min)
## 34. `crash-consistency` — Crash consistency and journaling (OSTEP 38, 42–43 · 15 min)

---

## Sources

- **CSE 4202: Operating Systems Organization** (https://classes.engineering.wustl.edu/cse422/). Spring 2027,
  instructor James Orr. Materials originally developed by David Ferry (2016), revised and extended by Chris
  Gill, Brian Kocoloski, James Orr, and Marion Sudvarg. Used: lecture schedule, topic order, per-lecture
  LKD/LPI reading assignments, kernel version (6.12.1), and the Raspberry Pi / AArch64 platform.
- **Linux Kernel Development**, Robert Love, 3rd ed., 2010 (Addison-Wesley). Referenced as LKD in Units 1–6.
- **The Linux Programming Interface**, Michael Kerrisk, 2010 (No Starch Press). Referenced as LPI in Units 1–6.
- **Operating Systems: Three Easy Pieces** (https://pages.cs.wisc.edu/~remzi/OSTEP/), Remzi H. Arpaci-Dusseau
  and Andrea C. Arpaci-Dusseau, v1.10, 2023. Primary source for the supplementary units (scheduling policies,
  deadlock, page replacement, file system internals). CSE 4202 also recommends OSTEP ch. 21–22, 38, 42, and 44.

This is an independent study companion. It is not affiliated with or endorsed by Washington University in
St. Louis or the CSE 4202 instructors.
