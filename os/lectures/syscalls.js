/**
 * Lecture 2 · System calls (os/PLAN.md § 2). LKD 5, LPI 3.
 * The user–kernel boundary, the AArch64 syscall ABI, the system call table,
 * tracing with strace, and the cost of crossing.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- constants

// A few entries of the AArch64 (asm-generic) syscall table: number → handler.
const SYSCALL_TABLE = [
  { nr: 56, name: 'openat' },
  { nr: 57, name: 'close' },
  { nr: 63, name: 'read' },
  { nr: 64, name: 'write' },
  { nr: 93, name: 'exit' },
  { nr: 220, name: 'clone' },
];
const WRITE_ROW = SYSCALL_TABLE.findIndex((e) => e.name === 'write');

// JetBrains Mono advances every glyph by 0.6 em, so character columns map to stage x.
const MONO_ADVANCE = 0.6;

// The two strace lines of the hello program, padded the way strace aligns its return column.
const STRACE_COL = 24;
const STRACE_CALLS = [
  { name: 'write', args: '(1, "hello\\n", 6)', ret: '6' },
  { name: 'exit_group', args: '(0)', ret: '?' },
];
const straceLine = ({ name, args, ret }) => `${(name + args).padEnd(STRACE_COL)}= ${ret}`;

// ---------------------------------------------------------------- helpers

const recapItem = (s, str, y, color = C.ink) =>
  s.text(str, { x: 80, y, size: 28, anchor: [0, 0], width: 800, align: 'left', color, visible: false });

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
        const colX = (i) => 70 + i * 210;
        const userRect = s.rect(50, 40, 860, 220, { color: C.blue, fill: FILL.blue, radius: 12, visible: false });
        const kernRect = s.rect(50, 330, 860, 220, { color: C.red, fill: FILL.red, radius: 12, visible: false });
        const boundary = s.line(50, 295, 910, 295, { color: C.muted, dash: [10, 6], width: 3, visible: false });
        const userLabel = s.text('User space', { x: 480, y: 76, size: 32, color: C.blue, visible: false });
        const kernLabel = s.text('Kernel space', { x: 480, y: 506, size: 32, color: C.red, visible: false });
        const apps = ['shell', 'gcc', 'firefox', 'your program'].map((name, i) =>
          s.rect(colX(i), 115, 190, 60, { color: C.blue, fill: FILL.blue, radius: 8, visible: false }),
        );
        const appLabels = ['shell', 'gcc', 'firefox', 'your program'].map((name, i) =>
          s.text(name, { x: colX(i) + 95, y: 145, size: 26, color: C.blue, visible: false }),
        );
        const services = ['scheduler', 'VFS', 'net stack', 'drivers'].map((name, i) =>
          s.rect(colX(i), 375, 190, 60, { color: C.red, fill: FILL.red, radius: 8, visible: false }),
        );
        const serviceLabels = ['scheduler', 'VFS', 'net stack', 'drivers'].map((name, i) =>
          s.text(name, { x: colX(i) + 95, y: 405, size: 26, color: C.red, visible: false }),
        );
        const arrows = [0, 1, 2, 3].map((i) =>
          s.arrow(colX(i) + 95, 180, colX(i) + 95, 370, { color: C.yellow, visible: false }),
        );
        return { userRect, kernRect, boundary, userLabel, kernLabel, apps, appLabels, services, serviceLabels, arrows };
      },
      steps: [
        {
          say: 'Every Linux system is split into two halves. The top half is user space — that is where your programs live.',
          do: async (s, o) => {
            await s.all(o.userRect.fadeIn(), o.userLabel.fadeIn());
            await s.all(...o.apps.map((a) => a.fadeIn()), ...o.appLabels.map((a) => a.fadeIn()));
          },
        },
        {
          say: 'The bottom half is kernel space. The scheduler, file systems, networking, and device drivers all live here, running with full hardware access.',
          do: async (s, o) => {
            await s.all(o.kernRect.fadeIn(), o.kernLabel.fadeIn());
            await s.all(...o.services.map((a) => a.fadeIn()), ...o.serviceLabels.map((a) => a.fadeIn()));
          },
        },
        {
          say: 'A dashed line separates the two. Programs above the line cannot touch anything below it — except through system calls, the yellow arrows that cross the boundary.',
          do: async (s, o) => {
            await o.boundary.draw();
            await s.all(...o.arrows.map((a) => a.draw()));
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'privilege-rings',
      title: 'Privilege rings and exception levels',
      scene(s) {
        const outerRing = s.circle(360, 300, 215, { color: C.blue, fill: FILL.blue, width: 3, visible: false });
        const innerRing = s.circle(360, 300, 125, { color: C.red, fill: FILL.red, width: 3, visible: false });
        const ring3Label = s.text('Ring 3 — user', { x: 360, y: 130, size: 28, color: C.blue, visible: false });
        const ring0Label = s.text('Ring 0 — kernel', { x: 360, y: 300, size: 28, color: C.red, visible: false });
        const armTitle = s.text('ARM exception levels', { x: 750, y: 150, size: 30, color: C.purple, visible: false });
        const el0 = s.text('EL0  →  user applications', { x: 750, y: 215, size: 26, color: C.blue, visible: false });
        const el1 = s.text('EL1  →  OS kernel', { x: 750, y: 265, size: 26, color: C.red, visible: false });
        const el2 = s.text('EL2  →  hypervisor', { x: 750, y: 315, size: 26, color: C.muted, visible: false });
        const el3 = s.text('EL3  →  secure monitor', { x: 750, y: 365, size: 26, color: C.muted, visible: false });
        const note = s.text('syscalls cross EL0 → EL1', { x: 750, y: 445, size: 28, color: C.yellow, visible: false });
        return { outerRing, innerRing, ring3Label, ring0Label, armTitle, el0, el1, el2, el3, note };
      },
      steps: [
        {
          say: 'The CPU enforces privilege levels. On x86, they are called rings: ring three for user mode, ring zero for the kernel.',
          do: async (s, o) => {
            await s.all(o.outerRing.fadeIn(), o.ring3Label.fadeIn());
            await s.wait(300);
            await s.all(o.innerRing.fadeIn(), o.ring0Label.fadeIn());
          },
        },
        {
          say: 'On ARM, they are called exception levels. EL0 is user space and EL1 is the kernel. EL2 is for hypervisors and EL3 for secure firmware — a Pi 5 actually runs Linux at EL2, but the user-kernel boundary works the same, so we\'ll call the kernel\'s level EL1.',
          do: async (s, o) => {
            await o.armTitle.fadeIn();
            await s.all(o.el0.fadeIn(), o.el1.fadeIn());
            await s.wait(300);
            await s.all(o.el2.fadeIn(), o.el3.fadeIn());
          },
        },
        {
          say: 'A system call is the controlled crossing from EL0 to EL1 and back. It is the only way your code can ask the kernel to do something for it.',
          do: (s, o) => o.note.fadeIn({ shift: [0, 10] }),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'write-example',
      title: 'The write() system call',
      scene(s) {
        const cCode = s.code('#include <unistd.h>\nint main() {\n  write(1, "hello\\n", 6);\n  return 0;\n}', {
          lang: 'c',
          x: 60, y: 110, size: 26,
          anchor: [0, 0],
          visible: false,
        });
        const libcBox = s.rect(485, 110, 410, 110, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const libcTitle = s.text('libc wrapper', { x: 690, y: 143, size: 26, color: C.blue, visible: false });
        const libcDetail = s.text('set w8, x0–x2 → svc #0', { x: 690, y: 188, size: 26, visible: false });
        const kernBox = s.rect(485, 270, 410, 110, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const kernTitle = s.text('kernel: sys_write', { x: 690, y: 303, size: 26, color: C.red, visible: false });
        const kernDetail = s.text('look up fd → copy the bytes', { x: 690, y: 348, size: 26, visible: false });
        const arrowDown = s.arrow(690, 222, 690, 268, { color: C.yellow, visible: false });
        const arrowUp = s.arrow(690, 382, 690, 428, { color: C.green, visible: false });
        const retLabel = s.text('returns 6 = bytes written', { x: 690, y: 458, size: 26, color: C.green, visible: false });
        return { cCode, libcBox, libcTitle, libcDetail, kernBox, kernTitle, kernDetail, arrowDown, arrowUp, retLabel };
      },
      steps: [
        {
          say: 'Let\'s trace a concrete call. Here\'s a tiny C program. It calls `write`{write} with file descriptor one — that\'s standard output — the string hello newline, and the length six.',
          do: async (s, o) => {
            await o.cCode.write();
            o.cCode.highlightLines([3]);
          },
        },
        {
          say: 'You never call the kernel directly. The C library wraps it: libc\'s `write`{write} loads the syscall number into `w8`{w eight} and the arguments into `x0`{x zero} to `x2`{x two}, then executes the trap instruction, `svc #0`{svc zero}.',
          do: async (s, o) => {
            await s.all(o.libcBox.fadeIn(), o.libcTitle.fadeIn());
            await o.libcDetail.fadeIn();
          },
        },
        {
          say: 'The CPU switches to EL1, the kernel runs `sys_write`{sys write}, looks up the file descriptor, copies the bytes out, and returns the count — six — back to your program.',
          do: async (s, o) => {
            await o.arrowDown.draw();
            await s.all(o.kernBox.fadeIn(), o.kernTitle.fadeIn());
            await o.kernDetail.fadeIn();
            await s.wait(300);
            await o.arrowUp.draw();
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
        const stepDescs = [
          { label: '① app calls write()', desc: 'your C code', color: C.blue },
          { label: '② libc: w8 ← 64', desc: 'syscall number', color: C.blue },
          { label: '③ x0←1, x1←buf, x2←6', desc: 'args in registers', color: C.blue },
          { label: '④ svc #0', desc: 'trap to EL1', color: C.yellow },
          { label: '⑤ sys_call_table[64]', desc: 'kernel lookup', color: C.red },
          { label: '⑥ sys_write runs', desc: 'kernel work', color: C.red },
          { label: '⑦ return to EL0', desc: 'result in x0', color: C.green },
        ];
        const baseY = 40;
        const gap = 74;
        const h = 52;
        const fills = { [C.blue]: FILL.blue, [C.yellow]: FILL.yellow, [C.red]: FILL.red, [C.green]: FILL.green };
        const rowY = (i) => baseY + i * gap;
        const stepBoxes = stepDescs.map((d, i) =>
          s.rect(160, rowY(i), 440, h, { color: d.color, fill: fills[d.color], radius: 8, visible: false }),
        );
        const stepLabels = stepDescs.map((d, i) =>
          s.text(d.label, { x: 180, y: rowY(i) + h / 2, size: 26, anchor: [0, 0.5], color: d.color, visible: false }),
        );
        const descLabels = stepDescs.map((d, i) =>
          s.text(d.desc, { x: 640, y: rowY(i) + h / 2, size: 26, anchor: [0, 0.5], color: C.muted, visible: false }),
        );
        const arrows = stepDescs.slice(1).map((d, i) =>
          s.arrow(380, rowY(i) + h + 1, 380, rowY(i + 1) - 1, { color: C.muted, width: 3, visible: false }),
        );
        const lineY = rowY(3) - (gap - h) / 2;
        const boundaryLine = s.line(40, lineY, 900, lineY, { color: C.yellow, dash: [8, 4], width: 2, visible: false });
        const el0Label = s.text('EL0', { x: 100, y: rowY(1) + h / 2, size: 30, color: C.blue, visible: false });
        const el1Label = s.text('EL1', { x: 100, y: rowY(4) + h / 2, size: 30, color: C.red, visible: false });
        return { stepBoxes, stepLabels, descLabels, arrows, boundaryLine, el0Label, el1Label };
      },
      steps: [
        {
          say: 'Here is the full path, step by step. Your app calls `write`{write}. The libc wrapper loads sixty-four — that\'s the syscall number for write on AArch64 — into register `w8`{w eight}.',
          do: async (s, o) => {
            await s.all(o.stepBoxes[0].fadeIn(), o.stepLabels[0].fadeIn(), o.descLabels[0].fadeIn(), o.el0Label.fadeIn());
            await o.arrows[0].draw();
            await s.all(o.stepBoxes[1].fadeIn(), o.stepLabels[1].fadeIn(), o.descLabels[1].fadeIn());
          },
        },
        {
          say: 'Arguments go in `x0`{x zero} through `x5`{x five}. For write: `x0`{x zero} is the file descriptor, `x1`{x one} is the buffer pointer, `x2`{x two} is the count. Then `svc #0`{svc zero} fires. That\'s a supervisor call — the ARM trap instruction that crosses the yellow line.',
          do: async (s, o) => {
            await o.arrows[1].draw();
            await s.all(o.stepBoxes[2].fadeIn(), o.stepLabels[2].fadeIn(), o.descLabels[2].fadeIn());
            await s.all(o.boundaryLine.draw(), o.el1Label.fadeIn());
            await o.arrows[2].draw();
            await s.all(o.stepBoxes[3].fadeIn(), o.stepLabels[3].fadeIn(), o.descLabels[3].fadeIn());
          },
        },
        {
          say: 'The CPU is now in EL1. The kernel indexes into `sys_call_table`{the sys call table} with the number from `w8`{w eight}, finds `sys_write`{sys write}, and runs it.',
          do: async (s, o) => {
            await o.arrows[3].draw();
            await s.all(o.stepBoxes[4].fadeIn(), o.stepLabels[4].fadeIn(), o.descLabels[4].fadeIn());
            await o.arrows[4].draw();
            await s.all(o.stepBoxes[5].fadeIn(), o.stepLabels[5].fadeIn(), o.descLabels[5].fadeIn());
          },
        },
        {
          say: 'When it\'s done, the kernel puts the return value — bytes written or a negative error — in `x0`{x zero} and returns to EL0. Your program resumes, none the wiser.',
          do: async (s, o) => {
            await o.arrows[5].draw();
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
        const rowY = (i) => 100 + i * 68;
        const title = s.code('sys_call_table[]', { lang: 'plain', x: 480, y: 62, size: 30, color: C.red, visible: false });
        const rows = SYSCALL_TABLE.map((entry, i) => {
          const y = rowY(i);
          const box = s.rect(220, y, 520, 52, { color: C.muted, fill: FILL.ink, radius: 6, visible: false });
          const nr = s.text(String(entry.nr), { x: 260, y: y + 26, size: 28, anchor: [0, 0.5], color: C.purple, visible: false });
          const name = s.code(`sys_${entry.name}`, { lang: 'plain', x: 380, y: y + 26, size: 28, anchor: [0, 0.5], visible: false });
          return { box, nr, name };
        });
        const hy = rowY(WRITE_ROW);
        const highlight = s.rect(220, hy, 520, 52, { color: C.yellow, fill: FILL.yellow, radius: 6, visible: false });
        const lookupArrow = s.arrow(176, hy + 26, 216, hy + 26, { color: C.yellow, visible: false });
        const lookupLabel = s.text(`w8 = ${SYSCALL_TABLE[WRITE_ROW].nr}`, { x: 120, y: hy + 26, size: 26, color: C.yellow, visible: false });
        const note = s.text('On x86-64 the same write is number 1, not 64', { x: 480, y: 535, size: 26, color: C.muted, visible: false });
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
          say: 'When the trap arrives, the kernel reads `w8`{w eight}. For `write`{write}, that\'s sixty-four. It indexes into the table and jumps to `sys_write`{sys write}.',
          do: async (s, o) => {
            await s.all(o.lookupLabel.fadeIn(), o.lookupArrow.draw());
            await o.highlight.fadeIn();
            await o.rows[WRITE_ROW].name.indicate({ color: C.yellow });
          },
        },
        {
          say: 'Each architecture has its own table with its own numbering. On x86-64, `write`{write} is number one, not sixty-four — so a syscall number from one architecture means nothing on another.',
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
        ['\\text{The syscall number goes in register }', { id: 'nr', chips: ['\\texttt{w8}', '\\texttt{x0}', '\\texttt{x7}'], answer: '\\texttt{w8}', hint: 'It is a 32-bit register in the w-series.' }, '.'],
        ['\\text{The first argument goes in }', { id: 'arg', chips: ['\\texttt{x0}', '\\texttt{x1}', '\\texttt{w8}'], answer: '\\texttt{x0}', hint: 'Arguments start from register zero.' }, '.'],
        ['\\text{The trap instruction is }', { id: 'trap', chips: ['\\texttt{svc \\#0}', '\\texttt{int 0x80}', '\\texttt{syscall}'], answer: '\\texttt{svc \\#0}', hint: 'SVC stands for supervisor call — the ARM way.' }, '.'],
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
        const size = 28;
        const cw = size * MONO_ADVANCE;
        const lineX = 480 - (straceLine(STRACE_CALLS[0]).length * cw) / 2;
        const lineY = [185, 235];
        const header = s.code('$ strace ./hello', { lang: 'sh', x: 480, y: 60, size: 26, color: C.muted, visible: false });
        const straceLines = STRACE_CALLS.map((call, i) =>
          s.code(straceLine(call), { lang: 'plain', x: lineX, y: lineY[i], size, anchor: [0, 0.5], visible: false }),
        );
        // Annotation boxes over character columns of the first line.
        const w = STRACE_CALLS[0];
        const span = (from, to, color, fill, padL = 4, padR = 4) =>
          s.rect(lineX + from * cw - padL, lineY[0] - 22, (to - from) * cw + padL + padR, 44, { color, fill, width: 2, radius: 4, visible: false });
        const nameEnd = w.name.length;
        const argsEnd = nameEnd + w.args.length;
        const retAt = STRACE_COL + 2;
        const nameHL = span(0, nameEnd, C.green, FILL.green, 4, -2);
        const argsHL = span(nameEnd, argsEnd, C.blue, FILL.blue, -2, 4);
        const retHL = span(retAt, retAt + w.ret.length, C.yellow, FILL.yellow);
        const labelAt = (from, to) => lineX + ((from + to) / 2) * cw;
        const nameLabel = s.text('syscall name', { x: labelAt(0, nameEnd), y: 128, size: 24, color: C.green, visible: false });
        const argsLabel = s.text('arguments', { x: labelAt(nameEnd, argsEnd), y: 128, size: 24, color: C.blue, visible: false });
        const retLabel = s.text('return value', { x: labelAt(retAt, retAt + w.ret.length), y: 128, size: 24, color: C.yellow, visible: false });
        const detail = s.text('fd 1 = stdout · count 6 · returned 6 = all bytes written', { x: 480, y: 320, size: 26, color: C.ink, visible: false });
        const tip = s.code('strace -e trace=write ./hello', { lang: 'sh', x: 120, y: 410, size: 24, anchor: [0, 0.5], visible: false });
        const tipNote = s.text('only write calls', { x: 840, y: 410, size: 26, anchor: [1, 0.5], color: C.teal, visible: false });
        const flagTip = s.code('strace -c ./hello', { lang: 'sh', x: 120, y: 470, size: 24, anchor: [0, 0.5], visible: false });
        const flagNote = s.text('count and time per syscall', { x: 840, y: 470, size: 26, anchor: [1, 0.5], color: C.teal, visible: false });
        return { header, straceLines, nameHL, nameLabel, argsHL, argsLabel, retHL, retLabel, detail, tip, tipNote, flagTip, flagNote };
      },
      steps: [
        {
          say: 'The tool `strace`{strace} intercepts every system call your program makes and prints it. Here are the last two system calls it shows for our hello program.',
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
            await s.all(o.tip.fadeIn({ shift: [0, 10] }), o.tipNote.fadeIn({ shift: [0, 10] }));
            await s.all(o.flagTip.fadeIn({ shift: [0, 10] }), o.flagNote.fadeIn({ shift: [0, 10] }));
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'error-path',
      title: 'When a syscall fails',
      scene(s) {
        const failLine = s.code('openat(AT_FDCWD, "/no/such/file", O_RDONLY) = -1 ENOENT', { lang: 'plain', x: 480, y: 70, size: 24, visible: false });
        const box = (x, color, fill) => s.rect(x, 120, 250, 96, { color, fill, radius: 8, visible: false });
        const label = (x, str, color) => s.text(str, { x: x + 125, y: 168, size: 24, width: 222, color, visible: false });
        const negBox = box(60, C.red, FILL.red);
        const negLabel = label(60, 'kernel returns −ENOENT (−2)', C.red);
        const errnoBox = box(355, C.yellow, FILL.yellow);
        const errnoLabel = label(355, 'libc sets errno = 2, returns −1', C.yellow);
        const perrorBox = box(650, C.green, FILL.green);
        const perrorLabel = label(650, 'perror() prints the message', C.green);
        const arrow1 = s.arrow(312, 168, 353, 168, { color: C.muted, width: 3, visible: false });
        const arrow2 = s.arrow(607, 168, 648, 168, { color: C.muted, width: 3, visible: false });
        const code = s.code('int fd = open("/no/such/file", O_RDONLY);\nif (fd < 0) {\n    perror("open failed");\n    // prints: open failed: No such file or directory\n}', {
          lang: 'c',
          x: 100, y: 260, size: 24,
          anchor: [0, 0],
          visible: false,
        });
        return { failLine, negBox, negLabel, errnoBox, errnoLabel, perrorBox, perrorLabel, arrow1, arrow2, code };
      },
      steps: [
        {
          say: 'What if a syscall fails? Your program opened a file that isn\'t there. On AArch64, libc issues `open`{open} as `openat`{open at}, and strace shows the result: minus one and the error name `ENOENT`{E-NO-ENT} — no such file or directory.',
          do: async (s, o) => {
            await o.failLine.fadeIn();
          },
        },
        {
          say: 'Inside the kernel, the handler returns a negative error code: minus two. Libc\'s wrapper stores the positive code in `errno`{errno} and returns minus one to your code.',
          do: async (s, o) => {
            await s.all(o.negBox.fadeIn(), o.negLabel.fadeIn());
            await o.arrow1.draw();
            await s.all(o.errnoBox.fadeIn(), o.errnoLabel.fadeIn());
          },
        },
        {
          say: 'You check the return value, then call `perror`{perror} to print a human-readable message. Always check return values — silent failures are the worst kind of bug.',
          do: async (s, o) => {
            await o.arrow2.draw();
            await s.all(o.perrorBox.fadeIn(), o.perrorLabel.fadeIn());
            await s.wait(300);
            await o.code.write();
            o.code.highlightLines([2, 3]);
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
      prompt: 'Given this strace output:\n\n`read(3, "\\177ELF\\2\\1\\1\\3\\0\\0\\0\\0\\0\\0\\0\\0\\3\\0\\267\\0"..., 832) = 832`\n\nWhat happened?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Wrote 832 bytes to file descriptor 3', why: 'The syscall is read, not write. The name is the first thing on the line.' },
        { id: 'b', label: 'Read from stdin until 832 bytes arrived', why: 'File descriptor 3 is not stdin (which is 0). It read from fd 3.' },
        { id: 'c', label: 'Read 832 bytes from file descriptor 3', why: 'Correct. read(3, buf, 832) asked for 832 bytes from fd 3, and the kernel delivered all 832.' },
        { id: 'd', label: 'Failed to read because ELF is not text', why: 'The return value is 832, not -1. The read succeeded — the content just happens to be a binary ELF header.' },
      ],
      hint: 'The format is: name(args) = return_value. The return value here is positive.',
      solution: [
        'The syscall is `read`. Its first argument, 3, is the file descriptor. The second is the buffer: strace prints its first bytes, `\\177ELF`, the magic number that starts every ELF file. The third is the count: 832.',
        'The return value is 832, meaning all 832 bytes were read. This is the dynamic loader reading the ELF header of a shared library (such as libc) that it just opened as fd 3.',
      ],
    },

    // 11 ------------------------------------------------------------------------------------------------
    {
      id: 'cost-of-syscall',
      title: 'The cost of a system call',
      scene(s) {
        // Timeline of one crossing, in the order the CPU does it.
        const timelineY = 110;
        const tLine = s.arrow(60, timelineY + 44, 900, timelineY + 44, { color: C.muted, width: 2, visible: false });
        const phases = [
          { label: 'svc → EL1', w: 140, color: C.yellow, fill: FILL.yellow },
          { label: 'save regs', w: 140, color: C.blue, fill: FILL.blue },
          { label: 'kernel work', w: 170, color: C.red, fill: FILL.red },
          { label: 'restore regs', w: 175, color: C.blue, fill: FILL.blue },
          { label: 'eret → EL0', w: 150, color: C.yellow, fill: FILL.yellow },
        ];
        const gap = 10;
        let x = 480 - (phases.reduce((a, p) => a + p.w, 0) + gap * (phases.length - 1)) / 2;
        const phaseBoxes = [];
        const phaseLabels = [];
        for (const p of phases) {
          phaseBoxes.push(s.rect(x, timelineY - 28, p.w, 56, { color: p.color, fill: p.fill, radius: 4, visible: false }));
          phaseLabels.push(s.text(p.label, { x: x + p.w / 2, y: timelineY, size: 24, color: p.color, visible: false }));
          x += p.w + gap;
        }
        const costItems = [
          '• Entry and exit: save and restore 31 general registers',
          '• Mode switch: svc and eret drain the pipeline',
          '• Cache and TLB pollution: kernel code evicts your entries',
          '• Spectre mitigations: extra work on every kernel entry',
        ];
        const costs = costItems.map((item, i) =>
          s.text(item, { x: 100, y: 220 + i * 58, size: 26, anchor: [0, 0.5], color: C.ink, visible: false }),
        );
        const punchline = s.text('≈ 100–1000 ns per crossing — avoid unnecessary ones', { x: 480, y: 490, size: 28, color: C.green, visible: false });
        return { tLine, phaseBoxes, phaseLabels, costs, punchline };
      },
      steps: [
        {
          say: 'System calls are not free. Here is one crossing as a timeline: `svc`{svc} traps into EL1, the kernel saves your registers, does the work, restores them, and `eret`{e-ret} drops back to EL0.',
          do: async (s, o) => {
            await o.tLine.draw();
            for (let i = 0; i < o.phaseBoxes.length; i++) {
              await s.all(o.phaseBoxes[i].fadeIn(), o.phaseLabels[i].fadeIn());
            }
          },
        },
        {
          say: 'Saving and restoring registers is the direct cost, and the mode switch stalls the pipeline. The indirect costs are bigger: kernel code and data push your entries out of the caches and TLB, and Spectre mitigations add extra work on every entry.',
          do: async (s, o) => {
            for (const cost of o.costs) await cost.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'All told, each crossing adds roughly one hundred to one thousand nanoseconds of overhead. That is why high-performance code batches work — one `writev`{writev} instead of ten `write`{write} calls.',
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
      answer: { type: 'proof', noun: 'answer' },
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
          recapItem(s, '• User and kernel space are split by hardware privilege levels: EL0 and EL1 on ARM.', 50),
          recapItem(s, '• A syscall: number in `w8`, args in `x0`–`x5`, `svc #0` traps to EL1, the result comes back in `x0`.', 150),
          recapItem(s, '• `strace` prints name(args) = return. A failure returns −1 and sets `errno`: check it, `perror()` it.', 250),
          recapItem(s, '• Each crossing costs ≈ 100–1000 ns of overhead: batch work into fewer calls.', 350),
          recapItem(s, 'Next: kernel modules and /proc.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'User space and kernel space are separated by hardware privilege levels. On ARM, that is EL0 and EL1.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A system call is the controlled crossing. Libc loads the number into `w8`{w eight}, the arguments into `x0`{x zero} through `x5`{x five}, executes `svc #0`{svc zero}, and the kernel returns the result in `x0`{x zero}.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: '`strace`{strace} shows every syscall your program makes: name, arguments, return value. A failing call returns minus one and sets `errno`{errno} — check it, and use `perror`{perror} to report it.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Each crossing costs one hundred to a thousand nanoseconds: register saves, the mode switch, cache and TLB pollution, Spectre mitigations. Batch when you can. Next time: kernel modules and `/proc`{slash proc}.',
          do: async (s, o) => {
            await o.items[3].fadeIn({ shift: [-16, 0] });
            await o.items[4].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },
  ],
};
