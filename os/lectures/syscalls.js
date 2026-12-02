/**
 * Lecture 2 · System calls (os/PLAN.md § 2). LKD 5, LPI 3.
 * The user–kernel boundary, the AArch64 syscall ABI, the system call table,
 * tracing with strace, and the cost of crossing.
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- constants

const STAGE_W = 960;
const STAGE_H = 600;

const SYSCALL_TABLE = [
  { nr: 56, name: 'openat' },
  { nr: 57, name: 'close' },
  { nr: 63, name: 'read' },
  { nr: 64, name: 'write' },
  { nr: 93, name: 'exit' },
  { nr: 220, name: 'clone' },
];

// ---------------------------------------------------------------- helpers

const recapItem = (s, str, y, color = C.ink) =>
  s.text(str, { x: 80, y, size: 30, anchor: [0, 0.5], width: 820, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'syscalls',
  title: 'System calls',
  goals: [
    'Understand the user-kernel boundary and privilege levels',
    'Trace the path of a system call from userspace into the kernel and back',
    'Read strace output and identify syscall arguments and return values',
    'Know the AArch64 syscall ABI: number in w8, args in x0-x5, svc #0, return in x0',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'user-kernel-split',
      title: 'User space and kernel space',
      scene(s) {
        const userRect = s.rect(80, 40, 800, 220, { fill: C.blue, opacity: 0.15, radius: 12, visible: false });
        const kernRect = s.rect(80, 320, 800, 220, { fill: C.red, opacity: 0.15, radius: 12, visible: false });
        const boundary = s.line(80, 290, 880, 290, { stroke: C.muted, dash: [10, 6], strokeWidth: 3, visible: false });
        const userLabel = s.text('User space', { x: 480, y: 60, size: 32, color: C.blue, visible: false });
        const kernLabel = s.text('Kernel space', { x: 480, y: 340, size: 32, color: C.red, visible: false });
        const apps = ['shell', 'gcc', 'firefox', 'your program'].map((name, i) =>
          s.rect(130 + i * 190, 100, 150, 60, { fill: C.blue, opacity: 0.25, radius: 8, visible: false }),
        );
        const appLabels = ['shell', 'gcc', 'firefox', 'your program'].map((name, i) =>
          s.text(name, { x: 205 + i * 190, y: 130, size: 22, color: C.blue, visible: false }),
        );
        const services = ['scheduler', 'VFS', 'net stack', 'drivers'].map((name, i) =>
          s.rect(130 + i * 190, 390, 150, 60, { fill: C.red, opacity: 0.25, radius: 8, visible: false }),
        );
        const serviceLabels = ['scheduler', 'VFS', 'net stack', 'drivers'].map((name, i) =>
          s.text(name, { x: 205 + i * 190, y: 420, size: 22, color: C.red, visible: false }),
        );
        const arrows = [0, 1, 2, 3].map(i =>
          s.arrow(205 + i * 190, 170, 205 + i * 190, 380, { stroke: C.yellow, visible: false }),
        );
        return { userRect, kernRect, boundary, userLabel, kernLabel, apps, appLabels, services, serviceLabels, arrows };
      },
      steps: [
        {
          say: 'Every Linux system is split into two halves. The top half is user space — that is where your programs live.',
          do: async (s, o) => {
            await o.userRect.fadeIn();
            await o.userLabel.fadeIn();
            await s.all(...o.apps.map(a => a.fadeIn()), ...o.appLabels.map(a => a.fadeIn()));
          },
        },
        {
          say: 'The bottom half is kernel space. The scheduler, file systems, networking, and device drivers all live here, running with full hardware access.',
          do: async (s, o) => {
            await o.kernRect.fadeIn();
            await o.kernLabel.fadeIn();
            await s.all(...o.services.map(a => a.fadeIn()), ...o.serviceLabels.map(a => a.fadeIn()));
          },
        },
        {
          say: 'A dashed line separates the two. Programs above the line cannot touch anything below it — except through system calls, the arrows that cross the boundary.',
          do: async (s, o) => {
            await o.boundary.draw();
            await s.all(...o.arrows.map(a => a.fadeIn()));
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'privilege-rings',
      title: 'Privilege rings and exception levels',
      scene(s) {
        const outerRing = s.circle(360, 300, 180, { fill: C.blue, opacity: 0.12, stroke: C.blue, strokeWidth: 2, visible: false });
        const innerRing = s.circle(360, 300, 90, { fill: C.red, opacity: 0.18, stroke: C.red, strokeWidth: 2, visible: false });
        const ring3Label = s.text('Ring 3 — user', { x: 360, y: 165, size: 26, color: C.blue, visible: false });
        const ring0Label = s.text('Ring 0 — kernel', { x: 360, y: 300, size: 26, color: C.red, visible: false });
        const armTitle = s.text('ARM exception levels', { x: 740, y: 160, size: 28, color: C.purple, visible: false });
        const el0 = s.text('EL0  →  user applications', { x: 740, y: 220, size: 24, color: C.blue, visible: false });
        const el1 = s.text('EL1  →  OS kernel', { x: 740, y: 270, size: 24, color: C.red, visible: false });
        const el2 = s.text('EL2  →  hypervisor', { x: 740, y: 320, size: 24, color: C.muted, visible: false });
        const el3 = s.text('EL3  →  secure monitor', { x: 740, y: 370, size: 24, color: C.muted, visible: false });
        const note = s.text('syscalls cross EL0 → EL1', { x: 740, y: 440, size: 26, color: C.yellow, visible: false });
        return { outerRing, innerRing, ring3Label, ring0Label, armTitle, el0, el1, el2, el3, note };
      },
      steps: [
        {
          say: 'The CPU enforces privilege levels. On x86, they are called rings: ring three for user mode, ring zero for the kernel.',
          do: async (s, o) => {
            await o.outerRing.fadeIn();
            await o.ring3Label.fadeIn();
            await s.wait(400);
            await o.innerRing.fadeIn();
            await o.ring0Label.fadeIn();
          },
        },
        {
          say: 'On ARM, they are called exception levels. EL0 is user space. EL1 is the kernel. Higher levels are for hypervisors and secure firmware — we won\'t touch those.',
          do: async (s, o) => {
            await o.armTitle.fadeIn();
            await s.all(o.el0.fadeIn(), o.el1.fadeIn());
            await s.wait(300);
            await s.all(o.el2.fadeIn(), o.el3.fadeIn());
          },
        },
        {
          say: 'A system call is the controlled crossing from EL0 to EL1 and back. That is the only legal way for your code to reach the kernel.',
          do: (s, o) => o.note.fadeIn({ shift: [0, 10] }),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'write-example',
      title: 'The write() system call',
      scene(s) {
        const title = s.text('write(1, "hello\\n", 6)', { x: 480, y: 50, size: 34, color: C.green, visible: false });
        const cCode = s.code('#include <unistd.h>\nint main() {\n  write(1, "hello\\n", 6);\n  return 0;\n}', {
          lang: 'c',
          x: 120, y: 120, size: 26,
          anchor: [0, 0.5],
          visible: false,
        });
        const libcBox = s.rect(500, 100, 380, 100, { fill: C.blue, opacity: 0.1, radius: 8, visible: false });
        const libcTitle = s.text('libc wrapper', { x: 690, y: 120, size: 24, color: C.blue, visible: false });
        const libcDetail = s.text('write() → set registers → svc #0', { x: 690, y: 170, size: 24, visible: false });
        const kernBox = s.rect(500, 240, 380, 100, { fill: C.red, opacity: 0.1, radius: 8, visible: false });
        const kernTitle = s.text('kernel: sys_write', { x: 690, y: 260, size: 24, color: C.red, visible: false });
        const kernDetail = s.text('validate fd → find file → copy bytes → return count', { x: 690, y: 310, size: 20, color: C.muted, visible: false });
        const arrowDown = s.arrow(690, 200, 690, 240, { stroke: C.yellow, visible: false });
        const arrowUp = s.arrow(690, 340, 690, 380, { stroke: C.green, visible: false });
        const retLabel = s.text('returns 6 (bytes written)', { x: 690, y: 400, size: 24, color: C.green, visible: false });
        return { title, cCode, libcBox, libcTitle, libcDetail, kernBox, kernTitle, kernDetail, arrowDown, arrowUp, retLabel };
      },
      steps: [
        {
          say: 'Let\'s trace a concrete call. Here\'s a tiny C program. It calls `write`{write} with file descriptor one — that\'s standard output — the string hello newline, and the length six.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.cCode.write();
          },
        },
        {
          say: 'You never call the kernel directly. The C library wraps it: libc\'s `write`{write} function loads the syscall number and arguments into registers, then executes the trap instruction.',
          do: async (s, o) => {
            await s.all(o.libcBox.fadeIn(), o.libcTitle.fadeIn());
            await o.libcDetail.fadeIn();
          },
        },
        {
          say: 'The CPU switches to EL1, the kernel runs `sys_write`{sys write}, validates the file descriptor, copies the bytes out, and returns the count — six — back to your program.',
          do: async (s, o) => {
            await o.arrowDown.fadeIn();
            await s.all(o.kernBox.fadeIn(), o.kernTitle.fadeIn());
            await o.kernDetail.fadeIn();
            await s.wait(300);
            await o.arrowUp.fadeIn();
            await o.retLabel.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-boundary',
      kind: 'try',
      title: 'Which runs in kernel mode?',
      say: 'Think about what actually crosses the boundary. Library functions stay in user space unless they need the kernel.',
      prompt: 'Which of these runs in kernel mode?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '`printf()`', why: 'printf is a libc function. It formats in user space, then calls write() — only the write crosses into the kernel.' },
        { id: 'b', label: '`read()`', why: 'Correct. read() is a system call: it must enter the kernel to access the file descriptor and copy data.' },
        { id: 'c', label: '`malloc()`', why: 'malloc manages a user-space heap. It may call brk() or mmap() internally, but most calls stay in user space.' },
        { id: 'd', label: '`strlen()`', why: 'strlen just scans memory in user space. No kernel involvement at all.' },
      ],
      hint: 'Only actual system calls cross into the kernel. Library functions may or may not invoke one internally.',
      solution: [
        '`read()` is a system call: the kernel must look up the file descriptor in the process\'s fd table and copy data from a kernel buffer into your user-space buffer.',
        '`printf` formats text in user space, then calls `write()`. `malloc` usually returns memory from an existing heap without calling the kernel. `strlen` never leaves user space.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'syscall-path',
      title: 'Anatomy of a syscall (AArch64)',
      scene(s) {
        const stepBoxes = [];
        const stepLabels = [];
        const stepDescs = [
          { label: '① app calls write()', desc: 'your C code', color: C.blue },
          { label: '② libc: w8 ← 64', desc: 'syscall number', color: C.blue },
          { label: '③ x0←1, x1←buf, x2←6', desc: 'args in registers', color: C.blue },
          { label: '④ svc #0', desc: 'trap to EL1', color: C.yellow },
          { label: '⑤ sys_call_table[64]', desc: 'kernel lookup', color: C.red },
          { label: '⑥ sys_write runs', desc: 'kernel work', color: C.red },
          { label: '⑦ return to EL0', desc: 'result in x0', color: C.green },
        ];
        const baseY = 55;
        const gap = 72;
        for (let i = 0; i < stepDescs.length; i++) {
          const y = baseY + i * gap;
          stepBoxes.push(s.rect(100, y, 500, 56, { fill: stepDescs[i].color, opacity: 0.12, radius: 8, visible: false }));
          stepLabels.push(s.text(stepDescs[i].label, { x: 120, y: y + 16, size: 24, anchor: [0, 0.5], color: stepDescs[i].color, visible: false }));
        }
        const descLabels = stepDescs.map((d, i) =>
          s.text(d.desc, { x: 650, y: baseY + i * gap + 16, size: 22, anchor: [0, 0.5], color: C.muted, visible: false }),
        );
        const arrows = [];
        for (let i = 0; i < stepDescs.length - 1; i++) {
          const y1 = baseY + i * gap + 50;
          const y2 = baseY + (i + 1) * gap + 6;
          arrows.push(s.arrow(350, y1, 350, y2, { stroke: C.muted, visible: false }));
        }
        const boundaryLine = s.line(80, baseY + 3 * gap - 8, 620, baseY + 3 * gap - 8, { stroke: C.yellow, dash: [8, 4], strokeWidth: 2, visible: false });
        const elLabel = s.text('EL0 → EL1', { x: 660, y: baseY + 3 * gap - 8, size: 22, color: C.yellow, visible: false });
        return { stepBoxes, stepLabels, descLabels, arrows, boundaryLine, elLabel };
      },
      steps: [
        {
          say: 'Here is the full path, step by step. Your app calls `write`{write}. The libc wrapper loads sixty-four — that\'s the syscall number for write on AArch64 — into register `w8`{w8}.',
          do: async (s, o) => {
            for (let i = 0; i < 2; i++) {
              await s.all(o.stepBoxes[i].fadeIn(), o.stepLabels[i].fadeIn(), o.descLabels[i].fadeIn());
              if (i < 1) await o.arrows[i].fadeIn();
            }
            await o.arrows[1].fadeIn();
          },
        },
        {
          say: 'Arguments go in `x0`{x0} through `x5`{x5}. For write: `x0`{x0} is the file descriptor, `x1`{x1} is the buffer pointer, `x2`{x2} is the count. Then `svc #0`{svc zero} fires. That\'s a supervisor call — the ARM trap instruction.',
          do: async (s, o) => {
            await s.all(o.stepBoxes[2].fadeIn(), o.stepLabels[2].fadeIn(), o.descLabels[2].fadeIn());
            await o.arrows[2].fadeIn();
            await s.all(o.stepBoxes[3].fadeIn(), o.stepLabels[3].fadeIn(), o.descLabels[3].fadeIn());
            await o.boundaryLine.draw();
            await o.elLabel.fadeIn();
          },
        },
        {
          say: 'The CPU jumps to EL1. The kernel indexes into `sys_call_table`{the sys call table} with the number in `w8`{w8}, finds `sys_write`{sys write}, and runs it.',
          do: async (s, o) => {
            await o.arrows[3].fadeIn();
            await s.all(o.stepBoxes[4].fadeIn(), o.stepLabels[4].fadeIn(), o.descLabels[4].fadeIn());
            await o.arrows[4].fadeIn();
            await s.all(o.stepBoxes[5].fadeIn(), o.stepLabels[5].fadeIn(), o.descLabels[5].fadeIn());
          },
        },
        {
          say: 'When it\'s done, the kernel puts the return value — bytes written or a negative error — in `x0`{x0} and returns to EL0. Your program resumes, none the wiser.',
          do: async (s, o) => {
            await o.arrows[5].fadeIn();
            await s.all(o.stepBoxes[6].fadeIn(), o.stepLabels[6].fadeIn(), o.descLabels[6].fadeIn());
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'call-table',
      title: 'The system call table',
      scene(s) {
        const title = s.text('sys_call_table[]', { x: 480, y: 40, size: 32, color: C.red, visible: false });
        const rows = SYSCALL_TABLE.map((entry, i) => {
          const y = 100 + i * 68;
          const box = s.rect(220, y, 520, 52, { fill: C.muted, opacity: 0.08, radius: 6, visible: false });
          const nr = s.text(String(entry.nr), { x: 260, y: y + 16, size: 28, anchor: [0, 0.5], color: C.purple, visible: false });
          const name = s.text(`sys_${entry.name}`, { x: 380, y: y + 16, size: 28, anchor: [0, 0.5], visible: false });
          return { box, nr, name, y };
        });
        const highlight = s.rect(220, 100 + 3 * 68, 520, 52, { fill: C.yellow, opacity: 0.2, radius: 6, visible: false });
        const lookupArrow = s.arrow(180, 100 + 3 * 68 + 26, 220, 100 + 3 * 68 + 26, { stroke: C.yellow, visible: false });
        const lookupLabel = s.text('w8 = 64', { x: 130, y: 100 + 3 * 68 + 26, size: 24, color: C.yellow, visible: false });
        const note = s.text('Each architecture defines its own table and numbering', { x: 480, y: 530, size: 24, color: C.muted, visible: false });
        return { title, rows, highlight, lookupArrow, lookupLabel, note };
      },
      steps: [
        {
          say: 'The kernel keeps a table: an array of function pointers indexed by syscall number. Here are a few entries from the AArch64 table.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const row of o.rows) {
              await s.all(row.box.fadeIn(), row.nr.fadeIn(), row.name.fadeIn());
            }
          },
        },
        {
          say: 'When the trap arrives, the kernel reads `w8`{w8}. For `write`{write}, that\'s sixty-four. It indexes into the table and jumps to `sys_write`{sys write}.',
          do: async (s, o) => {
            await s.all(o.lookupLabel.fadeIn(), o.lookupArrow.fadeIn());
            await o.highlight.fadeIn();
            await o.rows[3].name.indicate({ color: C.yellow });
          },
        },
        {
          say: 'Each architecture has its own table with its own numbering. That is why you cannot take a syscall number from x86 and use it on ARM — they are different tables.',
          do: (s, o) => o.note.fadeIn({ shift: [0, 10] }),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-abi',
      kind: 'blanks',
      title: 'AArch64 syscall ABI',
      say: 'Fill in the blanks for the AArch64 calling convention. These three facts are the whole ABI for making a syscall.',
      prompt: 'Complete the AArch64 syscall ABI.',
      lines: [
        ['\\text{The syscall number goes in register }', { id: 'nr', chips: ['`w8`', '`x0`', '`x7`'], answer: '`w8`', hint: 'It is a 32-bit register in the w-series.' }, '.'],
        ['\\text{The first argument goes in }', { id: 'arg', chips: ['`x0`', '`x1`', '`w8`'], answer: '`x0`', hint: 'Arguments start from register zero.' }, '.'],
        ['\\text{The trap instruction is }', { id: 'trap', chips: ['`svc #0`', '`int 0x80`', '`syscall`'], answer: '`svc #0`', hint: 'SVC stands for supervisor call — the ARM way.' }, '.'],
      ],
      solution: [
        'On AArch64, the syscall number is placed in `w8` (the lower 32 bits of `x8`).',
        'Arguments go in `x0` through `x5`, in order.',
        'The trap instruction is `svc #0`, which triggers a synchronous exception to EL1. On x86-64, the equivalent is `syscall`; the older 32-bit interface used `int 0x80`.',
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'strace-demo',
      title: 'Reading strace output',
      scene(s) {
        const header = s.text('$ strace ./hello', { x: 480, y: 40, size: 28, color: C.muted, visible: false });
        const lines = [
          'write(1, "hello\\n", 6)             = 6',
          'exit_group(0)                       = ?',
        ];
        const straceLines = lines.map((line, i) =>
          s.text(line, { x: 480, y: 120 + i * 50, size: 26, color: C.ink, visible: false }),
        );
        // Annotation highlights
        const nameHL = s.rect(255, 100, 85, 40, { fill: C.green, opacity: 0.2, radius: 4, visible: false });
        const nameLabel = s.text('syscall name', { x: 297, y: 160, size: 20, color: C.green, visible: false });
        const argsHL = s.rect(342, 100, 215, 40, { fill: C.blue, opacity: 0.2, radius: 4, visible: false });
        const argsLabel = s.text('arguments', { x: 450, y: 160, size: 20, color: C.blue, visible: false });
        const retHL = s.rect(640, 100, 55, 40, { fill: C.yellow, opacity: 0.2, radius: 4, visible: false });
        const retLabel = s.text('return value', { x: 667, y: 160, size: 20, color: C.yellow, visible: false });
        const detail = s.text('fd=1 (stdout)   buffer="hello\\n"   count=6   → wrote 6 bytes', { x: 480, y: 250, size: 24, color: C.muted, visible: false });
        const tip = s.text('strace -e trace=write ./hello   — filter to just write calls', { x: 480, y: 340, size: 24, color: C.teal, visible: false });
        const flagTip = s.text('strace -c ./hello   — summarize syscall counts and times', { x: 480, y: 390, size: 24, color: C.teal, visible: false });
        return { header, straceLines, nameHL, nameLabel, argsHL, argsLabel, retHL, retLabel, detail, tip, flagTip };
      },
      steps: [
        {
          say: 'The tool `strace`{strace} intercepts every system call your program makes and prints it. Here is what it shows for our hello program.',
          do: async (s, o) => {
            await o.header.fadeIn();
            for (const line of o.straceLines) await line.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Every line has the same shape: the syscall name in green, the arguments in blue, and after the equals sign, the return value in yellow.',
          do: async (s, o) => {
            await s.all(o.nameHL.fadeIn(), o.nameLabel.fadeIn());
            await s.all(o.argsHL.fadeIn(), o.argsLabel.fadeIn());
            await s.all(o.retHL.fadeIn(), o.retLabel.fadeIn());
          },
        },
        {
          say: 'For this `write`{write}: file descriptor one is stdout, the buffer is the string hello newline, six bytes, and the kernel returned six — all bytes written. You can filter with `-e trace`{dash e trace} or summarize with `-c`{dash c}.',
          do: async (s, o) => {
            await o.detail.fadeIn({ shift: [0, 10] });
            await s.wait(400);
            await o.tip.fadeIn({ shift: [0, 10] });
            await o.flagTip.fadeIn({ shift: [0, 10] });
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'error-path',
      title: 'When a syscall fails',
      scene(s) {
        const straceLine = s.text('open("/no/such/file", O_RDONLY)  = -1 ENOENT (No such file or directory)', { x: 480, y: 60, size: 22, color: C.ink, visible: false });
        const negBox = s.rect(140, 120, 260, 80, { fill: C.red, opacity: 0.1, radius: 8, visible: false });
        const negLabel = s.text('kernel returns\nnegative value', { x: 270, y: 150, size: 22, color: C.red, visible: false });
        const errnoBox = s.rect(440, 120, 260, 80, { fill: C.yellow, opacity: 0.1, radius: 8, visible: false });
        const errnoLabel = s.text('libc sets errno\n(e.g. ENOENT = 2)', { x: 570, y: 150, size: 22, color: C.yellow, visible: false });
        const perrorBox = s.rect(290, 240, 260, 80, { fill: C.green, opacity: 0.1, radius: 8, visible: false });
        const perrorLabel = s.text('perror() prints\nhuman message', { x: 420, y: 270, size: 22, color: C.green, visible: false });
        const arrow1 = s.arrow(400, 160, 440, 160, { stroke: C.muted, visible: false });
        const arrow2 = s.arrow(570, 200, 420, 240, { stroke: C.muted, visible: false });
        const code = s.code('int fd = open("/no/such/file", O_RDONLY);\nif (fd < 0) {\n    perror("open failed");\n    // prints: open failed: No such file or directory\n}', {
          lang: 'c',
          x: 140, y: 370, size: 26,
          anchor: [0, 0.5],
          visible: false,
        });
        return { straceLine, negBox, negLabel, errnoBox, errnoLabel, perrorBox, perrorLabel, arrow1, arrow2, code };
      },
      steps: [
        {
          say: 'What if a syscall fails? Here, `open`{open} can\'t find the file. The strace line shows negative one and the error name `ENOENT`{E-NO-ENT} — no such entry.',
          do: async (s, o) => {
            await o.straceLine.fadeIn();
          },
        },
        {
          say: 'Inside the kernel, the return value is a negative error code. Libc catches that, stores the positive code in a global variable called `errno`{errno}, and returns negative one to your code.',
          do: async (s, o) => {
            await s.all(o.negBox.fadeIn(), o.negLabel.fadeIn());
            await o.arrow1.fadeIn();
            await s.all(o.errnoBox.fadeIn(), o.errnoLabel.fadeIn());
          },
        },
        {
          say: 'You check the return value, then call `perror`{perror} to print a human-readable message. Always check return values — silent failures are the worst kind of bug.',
          do: async (s, o) => {
            await o.arrow2.fadeIn();
            await s.all(o.perrorBox.fadeIn(), o.perrorLabel.fadeIn());
            await s.wait(300);
            await o.code.write();
          },
        },
      ],
    },

    // 10 ------------------------------------------------------------------------------------------------
    {
      id: 'try-strace',
      kind: 'try',
      title: 'Read the strace line',
      say: 'Read this strace line carefully. What operation did the program perform?',
      prompt: 'Given this strace output:\n\n`read(3, "ELF\\x01\\x01\\x01\\x00...", 512) = 512`\n\nWhat happened?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Wrote 512 bytes to file descriptor 3', why: 'The syscall is read, not write. The name is the first thing on the line.' },
        { id: 'b', label: 'Read from stdin until 512 bytes arrived', why: 'File descriptor 3 is not stdin (which is 0). It read from fd 3.' },
        { id: 'c', label: 'Read 512 bytes from file descriptor 3', why: 'Correct. read(3, buf, 512) asked for 512 bytes from fd 3, and the kernel delivered all 512.' },
        { id: 'd', label: 'Failed to read because ELF is not text', why: 'The return value is 512, not -1. The read succeeded — the content just happens to be a binary ELF header.' },
      ],
      hint: 'The format is: name(args) = return_value. The return value here is positive.',
      solution: [
        'The syscall is `read`. Its first argument, 3, is the file descriptor. The second is the buffer (strace shows the first few bytes: an ELF magic number). The third is the count: 512.',
        'The return value is 512, meaning all 512 bytes were successfully read. The process is probably loading a shared library.',
      ],
    },

    // 11 ------------------------------------------------------------------------------------------------
    {
      id: 'cost-of-syscall',
      title: 'The cost of a system call',
      scene(s) {
        const title = s.text('What a syscall costs', { x: 480, y: 40, size: 30, color: C.yellow, visible: false });
        // Timeline
        const timelineY = 150;
        const tLine = s.line(100, timelineY, 860, timelineY, { stroke: C.muted, strokeWidth: 2, visible: false });
        const phases = [
          { label: 'save regs', x: 150, w: 130, color: C.blue },
          { label: 'switch to EL1', x: 290, w: 100, color: C.yellow },
          { label: 'kernel work', x: 400, w: 200, color: C.red },
          { label: 'switch to EL0', x: 610, w: 100, color: C.yellow },
          { label: 'restore regs', x: 720, w: 130, color: C.blue },
        ];
        const phaseBoxes = phases.map(p =>
          s.rect(p.x, timelineY - 25, p.w, 50, { fill: p.color, opacity: 0.2, radius: 4, visible: false }),
        );
        const phaseLabels = phases.map(p =>
          s.text(p.label, { x: p.x + p.w / 2, y: timelineY, size: 18, color: p.color, visible: false }),
        );
        const costItems = [
          '• Register save/restore: ~tens of nanoseconds',
          '• TLB flush (partial): cached translations lost',
          '• Cache pollution: kernel code evicts your data',
          '• Spectre mitigations: extra barriers on modern CPUs',
        ];
        const costs = costItems.map((item, i) =>
          s.text(item, { x: 120, y: 260 + i * 50, size: 24, anchor: [0, 0.5], color: C.ink, visible: false }),
        );
        const punchline = s.text('~100–1000 ns per syscall — avoid unnecessary crossings', { x: 480, y: 500, size: 26, color: C.green, visible: false });
        return { title, tLine, phaseBoxes, phaseLabels, costs, punchline };
      },
      steps: [
        {
          say: 'System calls are not free. Every crossing has overhead. Here is a timeline: first the CPU saves registers, then switches to EL1, does the kernel work, switches back, and restores registers.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.tLine.draw();
            for (let i = 0; i < o.phaseBoxes.length; i++) {
              await s.all(o.phaseBoxes[i].fadeIn(), o.phaseLabels[i].fadeIn());
            }
          },
        },
        {
          say: 'The register save and restore alone take tens of nanoseconds. But the real costs are indirect: the TLB loses some translations, kernel code pollutes your cache, and modern CPUs add Spectre mitigations — extra barriers on every crossing.',
          do: async (s, o) => {
            for (const cost of o.costs) await cost.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'All told, a syscall costs roughly one hundred to one thousand nanoseconds. That is why high-performance code batches work — one `writev`{writev} instead of ten `write`{write} calls.',
          do: (s, o) => o.punchline.fadeIn({ shift: [0, 10] }),
        },
      ],
    },

    // 12 ------------------------------------------------------------------------------------------------
    {
      id: 'workout-trace',
      kind: 'workout',
      title: 'Work it out',
      say: 'Here is a real strace line. Pull out the three key numbers.',
      prompt: 'Given this strace output:\n\n`write(4, "HTTP/1.1 200 OK\\r\\n...", 238) = 238`\n\nIdentify: (1) the file descriptor, (2) how many bytes were requested, and (3) how many bytes the kernel actually wrote.',
      answer: { type: 'proof' },
      hints: [
        'The first argument to write is the file descriptor.',
        'The second argument is the buffer (the string), the third is the byte count requested.',
        'The number after the equals sign is what the kernel returned.',
      ],
      solution: [
        '(1) The file descriptor is **4** — the first argument.',
        '(2) The program asked to write **238** bytes — the third argument.',
        '(3) The kernel returned **238**, meaning all 238 bytes were written successfully.',
        'If the return value were less than 238, it would be a *short write* and the program would need to retry the remaining bytes.',
      ],
      rubric: ['Check your answer against the solution.'],
      rubric: [
        'Correctly identifies fd = 4.',
        'Correctly identifies 238 as the requested count.',
        'Correctly identifies 238 as the return value (bytes actually written).',
        'Bonus: mentions short writes if return < requested.',
      ],
    },

    // 13 ------------------------------------------------------------------------------------------------
    {
      id: 'explain-boundary',
      kind: 'explain',
      title: 'Why the boundary exists',
      say: 'Before the recap: explain in your own words why we need the user-kernel boundary at all.',
      prompt: 'Why does the user-kernel boundary exist? What would go wrong without it?',
      points: [
        'Isolation: a buggy or malicious program cannot corrupt kernel data structures or other processes\' memory.',
        'Hardware protection: only the kernel can program the MMU, talk to devices, and manage interrupts.',
        'Stability: one crashed program does not bring down the whole system.',
        'Security: the kernel can enforce permissions — file access, network rules, resource limits — that user code cannot bypass.',
      ],
    },

    // 14 ------------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• User space and kernel space are separated by hardware privilege levels (EL0 / EL1 on ARM).', 100),
          recapItem(s, '• A syscall is the controlled crossing: libc sets w8 (number) and x0–x5 (args), svc #0 traps, kernel runs the handler, returns in x0.', 200),
          recapItem(s, '• strace shows every syscall: name(args) = return. Negative return → errno → perror().', 300),
          recapItem(s, '• Syscalls cost ~100–1000 ns: register save, TLB, cache, Spectre. Batch when you can.', 400),
          recapItem(s, 'Next: kernel modules and /proc.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'User space and kernel space are separated by hardware privilege levels. On ARM, that is EL0 and EL1.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A system call is the controlled crossing. Libc loads the number into `w8`{w8}, the arguments into `x0`{x0} through `x5`{x5}, executes `svc #0`{svc zero}, and the kernel returns the result in `x0`{x0}.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`strace`{strace} shows every syscall your program makes: name, arguments, return value. Negative returns mean failure — check `errno`{errno} and use `perror`{perror}.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Each crossing costs one hundred to a thousand nanoseconds. Register saves, TLB flushes, cache pollution, Spectre mitigations — it adds up. Batch when you can. Next time: kernel modules and `/proc`{slash proc}.',
          do: async (s, o) => {
            await o.items[3].fadeIn({ shift: [-16, 0] });
            await o.items[4].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },
  ],
};
