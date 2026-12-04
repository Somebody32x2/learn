/**
 * Lecture 4 · Processes (Unit 1). Design: os/PLAN.md § processes.
 * The task_struct, process states, fork/exec/wait lifecycle, the process tree,
 * copy-on-write, and zombies.  References: LKD 3, LPI 24–26; kernel 6.12.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- layout helpers

/** Left-anchored text defaults. */
const L = { anchor: [0, 0.5] };
/** Right-anchored text defaults. */
const R = { anchor: [1, 0.5] };

/** A state node for the process-state diagram: circle, letter, and a sub-label above or below. */
function stateNode(s, { id, label, x, y, color, subAbove = false }) {
  const c = s.circle(x, y, 56, { color, fill: `color-mix(in srgb, ${color} 18%, transparent)`, visible: false });
  const lbl = s.text(id, { font: 'mono', x, y, size: 36, color, visible: false });
  const sub = s.text(label, { x, y: subAbove ? y - 80 : y + 80, size: 24, color: C.muted, visible: false });
  return { c, lbl, sub, x, y, show: () => s.all(c.draw(), lbl.fadeIn(), sub.fadeIn()) };
}

/** A transition arrow between two state circles (radius 56), shifted sideways by `off` px. */
function stateArrow(s, a, b, off = 0) {
  const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.hypot(dx, dy);
  const ux = dx / len; const uy = dy / len; const nx = -uy * off; const ny = ux * off;
  return s.arrow(a.x + ux * 62 + nx, a.y + uy * 62 + ny, b.x - ux * 62 + nx, b.y - uy * 62 + ny, { color: C.muted, width: 3, visible: false });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'processes',
  title: 'Processes',
  goals: [
    'Know what a process is: a task_struct plus an address space',
    'Trace the fork/exec/wait lifecycle',
    'Read a process tree and identify parent-child relationships',
    'Understand process states: running, sleeping, stopped, zombie',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'what-is-process',
      title: 'What is a process?',
      scene(s) {
        const bx = 330; const by = 40; const bw = 340; const bh = 480;
        const box = s.rect(bx, by, bw, bh, { color: C.blue, radius: 14, fill: FILL.blue, visible: false });
        const title = s.text('Process', { font: 'mono', x: bx + bw / 2, y: by + 34, size: 40, color: C.blue, visible: false });

        const fields = [
          ['PID: 4217', C.ink],
          ['State: running', C.green],
          ['Memory map', C.purple],
          ['Open files (fd table)', C.teal],
          ['Credentials (uid, gid)', C.orange],
        ];
        const items = fields.map(([text, color], i) => {
          const iy = by + 90 + i * 78;
          const r = s.rect(bx + 20, iy, bw - 40, 60, { color, radius: 8, fill: `color-mix(in srgb, ${color} 12%, transparent)`, visible: false });
          const t = s.text(text, { x: bx + bw / 2, y: iy + 30, size: 28, color, visible: false });
          return { r, t };
        });

        const aside = s.text('A process is a running program: code + data + kernel bookkeeping.', { x: 50, y: 280, size: 28, width: 270, color: C.muted, ...L, visible: false });
        return { box, title, items, aside };
      },
      steps: [
        {
          say: 'What is a process? It is a running program. Not just the code — the kernel wraps every running program in a box of bookkeeping.',
          do: async (s, o) => {
            await s.all(o.box.draw(), o.title.write());
            await o.aside.fadeIn();
          },
        },
        {
          say: 'First, a PID — the process ID, a unique number. Then its current state: is it running, sleeping, or stopped?',
          do: async (s, o) => {
            await s.all(o.items[0].r.draw(), o.items[0].t.fadeIn());
            await s.all(o.items[1].r.draw(), o.items[1].t.fadeIn());
          },
        },
        {
          say: 'It has a memory map — the virtual address space with code, heap, and stack. An open-file table so it knows which files it is using. And credentials that say who owns it.',
          do: async (s, o) => {
            for (let i = 2; i < 5; i++) {
              await s.all(o.items[i].r.draw(), o.items[i].t.fadeIn());
            }
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'task-struct',
      title: 'The task_struct',
      scene(s) {
        const hdr = s.text('struct task_struct', { font: 'mono', x: 480, y: 60, size: 40, color: C.red, visible: false });
        const fieldData = [
          ['pid_t pid', 'Process ID'],
          ['unsigned int __state', 'Run state: R, S, D, T…'],
          ['struct mm_struct *mm', 'Address space: VMAs, page tables'],
          ['struct task_struct *parent', 'Parent process'],
          ['struct list_head children', 'Child process list'],
          ['struct files_struct *files', 'Open file descriptors'],
        ];
        const rows = fieldData.map(([field, desc], i) => {
          const iy = 100 + i * 68;
          const r = s.rect(50, iy, 860, 54, { color: C.red, radius: 8, fill: FILL.red, visible: false });
          const f = s.text(field, { font: 'mono', x: 74, y: iy + 27, size: 28, color: C.red, ...L, visible: false });
          const d = s.text(desc, { x: 886, y: iy + 27, size: 26, color: C.muted, ...R, visible: false });
          return { r, f, d };
        });
        const note = s.text('All of it lives in kernel memory; user code can\'t touch it.', { x: 480, y: 540, size: 26, color: C.muted, visible: false });
        return { hdr, rows, note };
      },
      steps: [
        {
          say: 'Inside the kernel, every process is a `task_struct`{task struct}: one big C structure, several kilobytes in size. Here are the fields that matter most, starting with the PID and the state.',
          do: async (s, o) => {
            await o.hdr.write();
            await s.all(o.rows[0].r.draw(), o.rows[0].f.write(), o.rows[0].d.fadeIn());
            await s.all(o.rows[1].r.draw(), o.rows[1].f.write(), o.rows[1].d.fadeIn());
          },
        },
        {
          say: 'The `mm`{mm} pointer leads to the address space — its memory areas and page tables. And every process knows its parent and keeps a list of its children.',
          do: async (s, o) => {
            for (let i = 2; i <= 4; i++) {
              await s.all(o.rows[i].r.draw(), o.rows[i].f.write(), o.rows[i].d.fadeIn());
            }
          },
        },
        {
          say: 'Finally, the open file table. All of this lives in kernel memory — user code never touches it directly.',
          do: async (s, o) => {
            await s.all(o.rows[5].r.draw(), o.rows[5].f.write(), o.rows[5].d.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'process-states',
      title: 'Process state diagram',
      scene(s) {
        const st = {
          R: stateNode(s, { id: 'R', label: 'running / runnable', x: 480, y: 240, color: C.green, subAbove: true }),
          S: stateNode(s, { id: 'S', label: 'interruptible sleep', x: 150, y: 240, color: C.blue }),
          D: stateNode(s, { id: 'D', label: 'uninterruptible sleep', x: 480, y: 460, color: C.purple }),
          T: stateNode(s, { id: 'T', label: 'stopped', x: 790, y: 240, color: C.yellow }),
          Z: stateNode(s, { id: 'Z', label: 'zombie', x: 790, y: 460, color: C.red }),
        };
        const lab = (str, x, y, a = {}) => s.text(str, { font: 'mono', x, y, size: 24, color: C.muted, ...a, visible: false });

        // Paired arrows run side by side (offset ±9 px); each label sits on its arrow's outer side.
        const sleep = { a: stateArrow(s, st.R, st.S, 9), t: lab('sleep', 315, 206) };
        const wake = { a: stateArrow(s, st.S, st.R, 9), t: lab('wake / signal', 315, 274) };
        const ioWait = { a: stateArrow(s, st.R, st.D, 10), t: lab('I/O wait', 458, 350, R) };
        const ioDone = { a: stateArrow(s, st.D, st.R, 10), t: lab('I/O done', 502, 350, L) };
        const stop = { a: stateArrow(s, st.R, st.T, -9), t: lab('SIGSTOP', 635, 206) };
        const cont = { a: stateArrow(s, st.T, st.R, -9), t: lab('SIGCONT', 635, 274) };
        const exit = { a: stateArrow(s, st.R, st.Z), t: lab('exit()', 664, 309) };

        return { st, sleep, wake, ioWait, ioDone, stop, cont, exit };
      },
      steps: [
        {
          say: 'Every process is in exactly one state. R, in green, means running: on a CPU right now, or ready and waiting for one.',
          do: (s, o) => o.st.R.show(),
        },
        {
          say: 'A process waiting for an event, like a keypress or a timer, goes to S: interruptible sleep. The event wakes it, and so does a signal.',
          do: async (s, o) => {
            await o.st.S.show();
            await s.all(o.sleep.a.draw(), o.sleep.t.fadeIn(), o.wake.a.draw(), o.wake.t.fadeIn());
          },
        },
        {
          say: 'Some waits can\'t be cut short, like a read waiting for the disk. That is D: uninterruptible sleep. Ordinary signals stay pending until the I/O is done.',
          do: async (s, o) => {
            await o.st.D.show();
            await s.all(o.ioWait.a.draw(), o.ioWait.t.fadeIn(), o.ioDone.a.draw(), o.ioDone.t.fadeIn());
          },
        },
        {
          say: '`SIGSTOP`{SIGSTOP} freezes a process: T, stopped. `SIGCONT`{SIGCONT} lets it run again.',
          do: async (s, o) => {
            await o.st.T.show();
            await s.all(o.stop.a.draw(), o.stop.t.fadeIn(), o.cont.a.draw(), o.cont.t.fadeIn());
          },
        },
        {
          say: 'And when a process calls `exit()`{exit}, it becomes Z, a zombie: dead, but not yet reaped by its parent.',
          do: async (s, o) => {
            await o.st.Z.show();
            await s.all(o.exit.a.draw(), o.exit.t.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'try-states',
      kind: 'try',
      title: 'Which state?',
      say: 'Your turn.',
      prompt: 'A process called `read()` on a file that isn\'t cached, so the kernel has to wait for a slow disk. What state is the process in while it waits?',
      answer: { type: 'choice', value: 'D' },
      choices: [
        { id: 'R', label: 'TASK_RUNNING', why: 'Running means on a CPU or ready for one. This process can\'t do anything until the disk delivers the data.' },
        { id: 'S', label: 'TASK_INTERRUPTIBLE', why: 'Interruptible sleep is for waits a signal may break, like a keypress or a pipe. The kernel\'s disk-read path isn\'t written to back out halfway, so it doesn\'t sleep this way.' },
        { id: 'D', label: 'TASK_UNINTERRUPTIBLE', why: 'Correct. A read waiting on the disk sleeps uninterruptibly (D in ps): ordinary signals stay pending until the I/O completes.' },
        { id: 'T', label: 'TASK_STOPPED', why: 'Stopped is caused by SIGSTOP or a debugger, not by I/O.' },
      ],
      hint: 'Should a signal be able to pull the process out of the middle of a disk read?',
      solution: [
        'While a `read()` waits for the disk, the process sleeps in **TASK_UNINTERRUPTIBLE**, shown as **D** in `ps`.',
        'The kernel\'s I/O path isn\'t written to abandon a half-finished read, so ordinary signals stay pending until the data arrives. (Many of these waits are TASK_KILLABLE, a D-state variant that still lets SIGKILL through.)',
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'fork-animation',
      title: 'fork(): one becomes two',
      scene(s) {
        // Parent box
        const px = 120; const py = 70; const pw = 280; const ph = 230;
        const parentBox = s.rect(px, py, pw, ph, { color: C.blue, radius: 12, fill: FILL.blue, visible: false });
        const parentLbl = s.text('parent', { font: 'mono', x: px + pw / 2, y: py + 30, size: 32, color: C.blue, visible: false });
        const parentPid = s.text('PID 100', { x: px + pw / 2, y: py + 68, size: 26, color: C.blue, visible: false });
        const parentMem = s.text('memory map', { x: px + pw / 2, y: py + 106, size: 24, color: C.muted, visible: false });
        const parentFd = s.text('fd table', { x: px + pw / 2, y: py + 140, size: 24, color: C.muted, visible: false });
        const parentCode = s.text('pid_t p = fork();', { font: 'mono', x: px + pw / 2, y: py + 190, size: 24, color: C.blue, visible: false });

        // Child box (starts hidden, appears as copy)
        const cx = 560; const cy = 70; const cw = 280; const ch = 230;
        const childBox = s.rect(cx, cy, cw, ch, { color: C.red, radius: 12, fill: FILL.red, visible: false });
        const childLbl = s.text('child', { font: 'mono', x: cx + cw / 2, y: cy + 30, size: 32, color: C.red, visible: false });
        const childPid = s.text('PID 101', { x: cx + cw / 2, y: cy + 68, size: 26, color: C.red, visible: false });
        const childMem = s.text('memory (COW copy)', { x: cx + cw / 2, y: cy + 106, size: 24, color: C.muted, visible: false });
        const childFd = s.text('fd table (copy)', { x: cx + cw / 2, y: cy + 140, size: 24, color: C.muted, visible: false });
        const childCode = s.text('pid_t p = fork();', { font: 'mono', x: cx + cw / 2, y: cy + 190, size: 24, color: C.red, visible: false });

        const forkArrow = s.arrow(px + pw + 10, py + ph / 2, cx - 10, cy + ch / 2, { color: C.yellow, width: 5, visible: false });
        const forkLabel = s.text('fork()', { font: 'mono', x: 480, y: py + ph / 2 - 30, size: 30, color: C.yellow, visible: false });

        // Return values
        const retParent = s.tex('\\text{returns } \\col{red}{101} \\text{ to parent}', { x: px + pw / 2, y: py + ph + 46, size: 28, color: C.blue, visible: false });
        const retChild = s.tex('\\text{returns } \\col{green}{0} \\text{ to child}', { x: cx + cw / 2, y: cy + ch + 46, size: 28, color: C.red, visible: false });

        const note = s.text('The child has its own PID; its memory and fd table start as copies.', { x: 480, y: 450, size: 26, color: C.muted, visible: false });

        return { parentBox, parentLbl, parentPid, parentMem, parentFd, parentCode,
          childBox, childLbl, childPid, childMem, childFd, childCode,
          forkArrow, forkLabel, retParent, retChild, note };
      },
      steps: [
        {
          say: 'A process creates a new process by calling `fork()`{fork}. Here is our parent with PID 100, its memory map, and its open files.',
          do: async (s, o) => {
            await s.all(o.parentBox.draw(), o.parentLbl.write());
            await s.all(o.parentPid.fadeIn(), o.parentMem.fadeIn(), o.parentFd.fadeIn());
            await o.parentCode.fadeIn();
          },
        },
        {
          say: '`fork()`{fork} duplicates the process. The child gets a brand-new PID — 101 — but its memory is a copy-on-write clone of the parent, and its file descriptors point at the same open files.',
          do: async (s, o) => {
            await s.all(o.forkArrow.draw(), o.forkLabel.write());
            await s.all(o.childBox.draw(), o.childLbl.write());
            await s.all(o.childPid.fadeIn(), o.childMem.fadeIn(), o.childFd.fadeIn(), o.childCode.fadeIn());
            await o.note.fadeIn();
          },
        },
        {
          say: 'Here is the trick: `fork()`{fork} returns twice. The child gets zero. The parent gets the child\'s PID. That is how each side knows who it is.',
          do: async (s, o) => {
            await o.retChild.write();
            await o.retParent.write();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'exec-animation',
      title: 'exec(): a new program',
      scene(s) {
        const bx = 450; const by = 60; const bw = 300; const bh = 270;
        const cxm = bx + bw / 2;
        const box = s.rect(bx, by, bw, bh, { color: C.red, radius: 12, fill: FILL.red, visible: false });
        const lbl = s.text('child', { font: 'mono', x: cxm, y: by + 30, size: 32, color: C.red, visible: false });
        const pid = s.text('PID 101', { x: cxm, y: by + 68, size: 26, color: C.red, visible: false });

        const rowsY = [112, 148, 184, 220].map((d) => by + d);
        const oldRows = ['old text (parent\'s code)', 'old data', 'old heap', 'old stack']
          .map((t, i) => s.text(t, { x: cxm, y: rowsY[i], size: 24, color: C.muted, visible: false }));
        const newRows = ['new .text (ls)', 'new .data', 'new heap', 'new stack']
          .map((t, i) => s.text(t, { x: cxm, y: rowsY[i], size: 24, color: C.green, visible: false }));

        const execLbl = s.text('execve("/bin/ls", …)', { font: 'mono', x: cxm, y: by + bh + 40, size: 26, color: C.yellow, visible: false });
        const pidNote = s.tex('\\text{PID stays the same!}', { x: cxm, y: by + bh + 105, size: 30, color: C.yellow, visible: false });

        const aside = s.text('exec replaces the address space but keeps the PID, the parent, and open file descriptors (except close-on-exec ones).', { x: 50, y: 195, size: 26, width: 340, color: C.muted, ...L, visible: false });

        return { box, lbl, pid, oldRows, newRows, execLbl, pidNote, aside };
      },
      steps: [
        {
          say: 'Right after fork, the child is a clone of the parent. It is still running the parent\'s code. But the child usually calls `exec()`{exec} right away.',
          do: async (s, o) => {
            await s.all(o.box.draw(), o.lbl.write(), o.pid.fadeIn());
            await s.all(o.oldRows.map((r) => r.fadeIn()));
          },
        },
        {
          say: '`exec()`{exec} throws away the entire address space — text, data, heap, stack — and loads a new program. Here the child becomes `/bin/ls`{slash bin slash ls}.',
          do: async (s, o) => {
            await o.execLbl.write();
            await s.all(o.oldRows.map((r) => r.fadeOut()));
            await s.all(o.newRows.map((r) => r.fadeIn()));
          },
        },
        {
          say: 'But the PID stays 101. The kernel\'s `task_struct`{task struct} is the same object — only the memory map changed. That is the key insight of `exec`{exec}.',
          do: async (s, o) => {
            await o.pid.indicate();
            await o.pidNote.write();
            await o.aside.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'blanks-fork',
      kind: 'blanks',
      title: 'fork() return values',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the return values of `fork()`.',
      lines: [
        [{ tex: '\\text{fork()} \\text{ returns } \\blank{child_ret} \\text{ to the child,}', blanks: { child_ret: { answer: { type: 'number', value: '0' }, width: 2, hint: 'The child needs a way to know it is the child.' } } }],
        [{ tex: '\\blank{parent_ret} \\text{ to the parent.}', blanks: { parent_ret: { answer: { type: 'text', accept: ["child's PID", 'child PID', 'the child\'s PID', 'the child PID', 'PID of child', 'PID of the child', "child's process ID", 'child process ID'] }, width: 4, hint: 'The parent needs to know which process is its new child.' } } }],
        [{ tex: '\\text{If } \\text{fork()} \\text{ fails, it returns } \\blank{fail_ret}.', blanks: { fail_ret: { answer: { type: 'number', value: '-1' }, width: 2, hint: 'The standard Unix error return.' } } }],
      ],
      solution: [
        '`fork()` returns **0** to the child process.',
        'It returns the **child\'s PID** (a positive integer) to the parent.',
        'On failure, it returns **-1** to the (only) calling process and sets `errno` — no child is created.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'process-tree',
      title: 'The process tree',
      scene(s) {
        // Nodes: [label, center x, top y, width, color]
        const nodes = [
          ['systemd (PID 1)', 480, 40, 230, C.green],
          ['systemd-logind', 190, 140, 220, C.red],
          ['sshd', 480, 140, 160, C.red],
          ['cron', 770, 140, 160, C.red],
          ['sshd-session', 480, 240, 200, C.red],
          ['bash', 480, 340, 160, C.blue],
          ['ls', 390, 440, 140, C.blue],
          ['grep', 570, 440, 140, C.blue],
        ];
        const h = 48;
        const boxes = nodes.map(([label, x, y, w, color]) => {
          const r = s.rect(x - w / 2, y, w, h, { color, radius: 8, fill: `color-mix(in srgb, ${color} 15%, transparent)`, visible: false });
          const t = s.text(label, { x, y: y + h / 2, size: 26, color, visible: false });
          return { r, t, x, top: y, bottom: y + h };
        });

        // Edges: parent index → child index
        const edges = [[0, 1], [0, 2], [0, 3], [2, 4], [4, 5], [5, 6], [5, 7]];
        const arrows = edges.map(([pi, ci]) => {
          const p = boxes[pi]; const c = boxes[ci];
          return s.arrow(p.x, p.bottom, c.x, c.top, { color: C.muted, width: 2.5, visible: false });
        });

        const note = s.text('Every process has a parent. PID 1 is started by the kernel itself: ps shows its parent as PID\u00a00.', { x: 50, y: 330, size: 26, width: 290, color: C.muted, ...L, visible: false });
        return { boxes, arrows, note };
      },
      steps: [
        {
          say: 'Every process has a parent, and together they form a tree. At the root is init, PID 1, the first user-space process, which the kernel starts at boot. On Raspberry Pi OS, as on most Linux systems, init is systemd.',
          do: async (s, o) => {
            await s.all(o.boxes[0].r.draw(), o.boxes[0].t.fadeIn());
          },
        },
        {
          say: 'Init starts the services: a login manager, the SSH daemon, cron. Each is a child of init.',
          do: async (s, o) => {
            for (let i = 1; i <= 3; i++) {
              await s.all(o.arrows[i - 1].draw(), o.boxes[i].r.draw(), o.boxes[i].t.fadeIn());
            }
          },
        },
        {
          say: 'When you log in over SSH, sshd forks a session process for your connection, and that forks your shell. The shell forks once per command, like `ls`{ls} and `grep`{grep}. Every arrow is a fork.',
          do: async (s, o) => {
            for (let i = 3; i < o.arrows.length; i++) {
              await s.all(o.arrows[i].draw(), o.boxes[i + 1].r.draw(), o.boxes[i + 1].t.fadeIn());
            }
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'wait-exit',
      title: 'exit() and wait(): the reaping dance',
      scene(s) {
        // Time runs downward: parent timeline on the left, child on the right.
        const parentX = 200; const childX = 540;
        const reapY = 300;

        const parentHdr = s.text('parent', { font: 'mono', x: parentX, y: 60, size: 32, color: C.blue, visible: false });
        const childHdr = s.text('child', { font: 'mono', x: childX, y: 60, size: 32, color: C.red, visible: false });
        const parentLine = s.line(parentX, 92, parentX, 380, { color: C.blue, dash: true, visible: false });
        const childLine = s.line(childX, 92, childX, reapY, { color: C.red, dash: true, visible: false });

        // Child side
        const exitDot = s.dot(childX, 140, { color: C.red, visible: false });
        const childExit = s.text('exit(0)', { font: 'mono', x: childX + 22, y: 140, size: 26, color: C.red, ...L, visible: false });
        const zombieDot = s.dot(childX, 190, { color: C.muted, visible: false });
        const zombieLbl = s.tex('\\col{red}{Z}\\text{ (zombie)}', { x: childX + 22, y: 190, size: 28, color: C.red, anchor: [0, 0.5], visible: false });
        const zombieNote = s.text('dead, but its task_struct stays to hold the exit status', { x: childX + 22, y: 244, size: 24, width: 340, color: C.muted, align: 'left', ...L, visible: false });

        // The reap: the parent's wait() collects the zombie
        const waitDot = s.dot(parentX, reapY, { color: C.blue, visible: false });
        const reapArrow = s.arrow(parentX + 12, reapY, childX - 12, reapY, { color: C.yellow, width: 3, visible: false });
        const parentWait = s.text('wait(&status)', { font: 'mono', x: (parentX + childX) / 2, y: reapY - 28, size: 26, color: C.blue, visible: false });
        const reapLbl = s.text('reads the exit status, frees the task_struct', { x: (parentX + childX) / 2, y: reapY + 50, size: 24, width: 290, color: C.yellow, visible: false });
        const reaped = s.tex('\\col{green}{\\text{child fully gone}}', { x: childX + 22, y: reapY, size: 28, anchor: [0, 0.5], visible: false });

        // Edge cases
        const orphanNote = s.text('Parent exits first → init adopts the child and reaps it.', { x: 480, y: 460, size: 26, color: C.muted, visible: false });
        const neverNote = s.text('Parent never calls wait() → zombies pile up, each holding a PID.', { x: 480, y: 510, size: 26, color: C.muted, visible: false });

        return { parentHdr, childHdr, parentLine, childLine,
          exitDot, childExit, zombieDot, zombieLbl, zombieNote,
          waitDot, reapArrow, parentWait, reapLbl, reaped, orphanNote, neverNote };
      },
      steps: [
        {
          say: 'When a child finishes, it calls `exit()`{exit}. The kernel frees most of its resources but keeps the `task_struct`{task struct}, which holds the exit status — the child is now a zombie.',
          do: async (s, o) => {
            await s.all(o.parentHdr.write(), o.childHdr.write());
            await s.all(o.parentLine.draw(), o.childLine.draw());
            await s.all(o.exitDot.draw(), o.childExit.write());
            await s.all(o.zombieDot.draw(), o.zombieLbl.write(), o.zombieNote.fadeIn());
          },
        },
        {
          say: 'The parent calls `wait()`{wait} to read the exit status. That reaps the zombie: the kernel frees the last of its `task_struct`{task struct} and the child is truly gone.',
          do: async (s, o) => {
            await s.all(o.waitDot.draw(), o.parentWait.write());
            await s.all(o.reapArrow.draw(), o.reapLbl.fadeIn());
            await o.reaped.fadeIn();
          },
        },
        {
          say: 'Two edge cases. If the parent exits first, init adopts the orphan and reaps it when it dies. And if a living parent never calls wait, zombies pile up, each one holding a PID.',
          do: async (s, o) => {
            await o.orphanNote.fadeIn();
            await o.neverNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'try-zombie',
      kind: 'try',
      title: 'What creates a zombie?',
      say: 'Your turn.',
      prompt: 'What creates a zombie process?',
      answer: { type: 'choice', value: 'no-wait' },
      choices: [
        { id: 'no-wait', label: 'Child exits but parent hasn\'t called wait()', why: 'Correct. A zombie exists between exit() and wait(): the child is dead, but the parent hasn\'t read its status yet.' },
        { id: 'kill-9', label: 'Sending SIGKILL to a process', why: 'SIGKILL is just another way to die. The killed child is a zombie only until its parent waits, exactly as after exit(); the missing wait() is what keeps it around.' },
        { id: 'parent-dies', label: 'The parent process dies first', why: 'When the parent dies, init adopts the child and reaps it when it exits. So orphans do not stay zombies.' },
        { id: 'fork-fail', label: 'fork() fails', why: 'If fork() fails, no child is created at all — there is nothing to become a zombie.' },
      ],
      hint: 'Think about which two system calls form a pair: one ends the child, the other cleans it up.',
      solution: [
        'A zombie is created when a child calls `exit()` (or is killed) but the parent has not yet called `wait()`.',
        'The kernel keeps the child\'s `task_struct` so the parent can read its exit status. Until `wait()` is called, the process stays in the Z state.',
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'fork-exec-wait',
      title: 'The full pattern: fork → exec → wait',
      scene(s) {
        const py = 170; const cy = 380;
        const forkX = 240; const execX = 380; const exitX = 580;
        const waitX = 300; const resumeX = 650;

        // Timelines
        const parentLbl = s.text('parent', { font: 'mono', x: 60, y: py, size: 28, color: C.blue, ...L, visible: false });
        const parentLine = s.line(180, py, 880, py, { color: C.blue, width: 4, visible: false });
        const childLbl = s.text('child', { font: 'mono', x: 60, y: cy, size: 28, color: C.red, ...L, visible: false });
        const childLine = s.line(forkX, cy, exitX, cy, { color: C.red, width: 4, visible: false });

        // fork
        const forkDotP = s.dot(forkX, py, { color: C.yellow, visible: false });
        const forkDotC = s.dot(forkX, cy, { color: C.yellow, visible: false });
        const forkArrow = s.arrow(forkX, py + 15, forkX, cy - 15, { color: C.yellow, width: 3, visible: false });
        const forkLbl = s.text('fork()', { font: 'mono', x: forkX + 14, y: (py + cy) / 2, size: 24, color: C.yellow, ...L, visible: false });

        // exec and exit on the child
        const execDot = s.dot(execX, cy, { color: C.green, visible: false });
        const execLbl = s.text('exec()', { font: 'mono', x: execX, y: cy + 34, size: 24, color: C.green, visible: false });
        const exitDot = s.dot(exitX, cy, { color: C.red, visible: false });
        const exitLbl = s.text('exit()', { font: 'mono', x: exitX, y: cy + 34, size: 24, color: C.red, visible: false });

        // wait on the parent
        const waitDotStart = s.dot(waitX, py, { color: C.muted, visible: false });
        const waitLbl = s.text('wait()', { font: 'mono', x: waitX, y: py + 32, size: 24, color: C.muted, visible: false });
        const waitBrace = s.brace(waitX, py - 16, resumeX, py - 16, { label: '\\text{blocked}', side: 'above', size: 30, color: C.muted, visible: false });
        const waitDotEnd = s.dot(resumeX, py, { color: C.green, visible: false });
        const resumeLbl = s.text('wait() returns', { font: 'mono', x: resumeX + 14, y: py + 32, size: 24, color: C.green, ...L, visible: false });

        const reapArrow = s.arrow(exitX, cy - 15, resumeX, py + 15, { color: C.yellow, width: 3, visible: false });

        const pattern = s.text('fork → child exec()s → parent wait()s → child exits → wait returns', { x: 480, y: 520, size: 26, color: C.muted, visible: false });

        return { parentLbl, parentLine, childLbl, childLine,
          forkDotP, forkDotC, forkArrow, forkLbl,
          execDot, execLbl, exitDot, exitLbl,
          waitDotStart, waitLbl, waitBrace, waitDotEnd, resumeLbl,
          reapArrow, pattern };
      },
      steps: [
        {
          say: 'Here is the standard Unix pattern. The parent forks — now there are two processes.',
          do: async (s, o) => {
            await s.all(o.parentLbl.write(), o.parentLine.draw());
            await s.all(o.forkDotP.draw(), o.forkArrow.draw(), o.forkDotC.draw(), o.forkLbl.fadeIn());
            await s.all(o.childLbl.write(), o.childLine.draw());
          },
        },
        {
          say: 'The child calls exec to load a new program. Meanwhile, the parent calls wait and blocks — it has nothing to do until the child finishes.',
          do: async (s, o) => {
            await s.all(o.execDot.draw(), o.execLbl.fadeIn());
            await s.all(o.waitDotStart.draw(), o.waitLbl.fadeIn(), o.waitBrace.draw());
          },
        },
        {
          say: 'The child runs, then exits. The exit wakes the parent — wait returns, the parent reads the status, and continues. That is the whole lifecycle.',
          do: async (s, o) => {
            await s.all(o.exitDot.draw(), o.exitLbl.fadeIn());
            await s.all(o.reapArrow.draw(), o.waitDotEnd.draw(), o.resumeLbl.fadeIn());
            await o.pattern.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 12
    {
      id: 'workout-tree',
      kind: 'workout',
      title: 'Work it out: process tree',
      say: 'Work it out.',
      prompt: 'A process P runs this code:\n```\nfork();                    // fork A\nif (fork() == 0) exit(0);  // fork B: its child exits at once\nfork();                    // fork C\nwait(NULL);                // wait for one child to exit\npause();                   // then sleep forever\n```\nOnce every process that is still alive is blocked in `pause()`, how many processes exist (including P), and how many of them are zombies?',
      answer: { type: 'text', accept: ['4 processes, 0 zombies', '4 processes, no zombies', '4 alive, 0 zombies', '4 alive, no zombies', '4, 0', '4 and 0', '4 processes 0 zombies', '4 alive 0 zombies', '4 processes and 0 zombies', '4 alive and 0 zombies', '4, 0 zombies', '4, no zombies'] },
      hints: [
        'A child runs every line after the fork that created it. Fork A gives P and C1, and both of them reach fork B.',
        'Fork B\'s children exit at once. Who is each one\'s parent, and does that parent reach `wait(NULL)` too?',
        '`wait(NULL)` blocks until some child exits and reaps it. A process with no children gets -1 back right away.',
      ],
      solution: [
        'Fork A: P creates C1. From here on, P and C1 both run the rest of the code.',
        'Fork B: P creates C2 and C1 creates C3. Both call `exit(0)` at once and become zombies.',
        'Fork C: P creates C4 and C1 creates C5. That makes 6 processes in all: P and C1–C5.',
        '`wait(NULL)`: P\'s only child that ever exits is C2, so P reaps C2. C1 likewise reaps C3. C4 and C5 have no children, so their `wait` returns -1 (`ECHILD`) immediately.',
        'Everyone then sleeps in `pause()`: **4 processes (P, C1, C4, C5), 0 zombies**. The trap is forgetting that C1 runs the `wait(NULL)` too.',
      ],
      rubric: [
        { points: 2, test: 'Counts 4 living processes: P, C1, C4, C5' },
        { points: 2, test: 'Concludes that no zombie remains' },
        { points: 1, test: 'Explains that P reaps C2 and C1 reaps C3' },
      ],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'copy-on-write',
      title: 'Copy-on-write in detail',
      scene(s) {
        // Page tables: parent and child entries point to the same physical pages
        const parentX = 80; const physX = 390; const childX = 700; const w = 180; const h = 56;
        const rowY = (i) => 100 + i * 80;

        const parentHdr = s.text('parent PTEs', { font: 'mono', x: parentX + w / 2, y: 56, size: 28, color: C.blue, visible: false });
        const physHdr = s.tex('\\text{physical pages}', { x: physX + w / 2, y: 56, size: 28, color: C.green, visible: false });
        const childHdr = s.text('child PTEs', { font: 'mono', x: childX + w / 2, y: 56, size: 28, color: C.red, visible: false });

        const pages = [0, 1, 2].map((i) => ({
          r: s.rect(physX, rowY(i), w, h, { color: C.green, radius: 8, fill: FILL.green, visible: false }),
          t: s.text(`page ${i}`, { x: physX + w / 2, y: rowY(i) + h / 2, size: 26, color: C.green, visible: false }),
        }));
        const parentPtes = [0, 1, 2].map((i) => ({
          r: s.rect(parentX, rowY(i), w, h, { color: C.blue, radius: 8, fill: FILL.blue, visible: false }),
          t: s.text('R/O', { x: parentX + w / 2, y: rowY(i) + h / 2, size: 26, color: C.blue, visible: false }),
          a: s.arrow(parentX + w, rowY(i) + h / 2, physX, rowY(i) + h / 2, { color: C.muted, width: 2, visible: false }),
        }));
        const childPtes = [0, 1, 2].map((i) => ({
          r: s.rect(childX, rowY(i), w, h, { color: C.red, radius: 8, fill: FILL.red, visible: false }),
          t: s.text('R/O', { x: childX + w / 2, y: rowY(i) + h / 2, size: 26, color: C.red, visible: false }),
          a: s.arrow(childX, rowY(i) + h / 2, physX + w, rowY(i) + h / 2, { color: C.muted, width: 2, visible: false }),
        }));

        // The write and the fault
        const writeLbl = s.text('child writes page 2', { font: 'mono', x: 480, y: 440, size: 26, color: C.yellow, visible: false });
        const trapLbl = s.tex('\\text{R/O entry} \\rightarrow \\text{page fault}', { x: 480, y: 486, size: 28, color: C.yellow, visible: false });

        // The kernel's fix: a private copy of page 2, mapped read-write for the child
        const copyY = rowY(3);
        const newPage = s.rect(physX, copyY, w, h, { color: C.yellow, radius: 8, fill: FILL.yellow, visible: false });
        const newPageLbl = s.text('page 2 copy', { x: physX + w / 2, y: copyY + h / 2, size: 26, color: C.yellow, visible: false });
        const newArrow = s.arrow(childX, rowY(2) + h / 2, physX + w, copyY + h / 2, { color: C.yellow, width: 2.5, visible: false });
        const rw = s.text('R/W', { x: childX + w / 2, y: rowY(2) + h / 2, size: 26, color: C.yellow, visible: false });

        const note = s.text('fork() copies the page tables; pages are copied on first write.', { x: 480, y: 540, size: 26, color: C.muted, visible: false });

        return { parentHdr, childHdr, physHdr, pages, parentPtes, childPtes,
          writeLbl, trapLbl, newPage, newPageLbl, newArrow, rw, note };
      },
      steps: [
        {
          say: 'Here is the parent\'s page table: each entry points at a physical page. At fork, the kernel marks the writable private pages read-only.',
          do: async (s, o) => {
            await s.all(o.parentHdr.write(), o.physHdr.write());
            for (let i = 0; i < 3; i++) {
              await s.all(o.pages[i].r.draw(), o.pages[i].t.fadeIn(),
                o.parentPtes[i].r.draw(), o.parentPtes[i].t.fadeIn(), o.parentPtes[i].a.draw());
            }
          },
        },
        {
          say: 'The child gets its own page table, but its entries point at the very same pages, also read-only. No page was copied. This is copy-on-write.',
          do: async (s, o) => {
            await o.childHdr.write();
            for (let i = 0; i < 3; i++) {
              await s.all(o.childPtes[i].r.draw(), o.childPtes[i].t.fadeIn(), o.childPtes[i].a.draw());
            }
          },
        },
        {
          say: 'Now the child writes to page two. Its entry says read-only, so the CPU raises a page fault and the kernel takes over.',
          do: async (s, o) => {
            await s.all(o.writeLbl.write(), o.childPtes[2].r.flash());
            await o.trapLbl.write();
          },
        },
        {
          say: 'The kernel copies just that one page, points the child\'s entry at the copy, and makes it writable. The parent keeps the original, and every other page stays shared.',
          do: async (s, o) => {
            await s.all(o.newPage.draw(), o.newPageLbl.fadeIn());
            await s.all(o.childPtes[2].a.fadeOut(), o.newArrow.draw());
            await s.all(o.childPtes[2].t.fadeOut(), o.rw.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 14
    {
      id: 'explain-fork',
      kind: 'explain',
      title: 'Explain: why fork + exec?',
      say: 'Explain it back.',
      prompt: 'Why does Unix use a two-step fork + exec to create processes, instead of a single "create process with this program" call? What advantage does copy-on-write give?',
      points: [
        'fork() duplicates the calling process; exec() replaces the address space with a new program. The two-step design lets the child set up file descriptors, signals, and environment between fork and exec.',
        'For example, a shell redirects stdout by opening a file in the child between fork and exec — the new program inherits the redirect without knowing about it.',
        'Without COW, fork would copy every page of the parent\'s memory, only for exec to throw it all away immediately. COW makes fork nearly free: only the page tables are copied, and pages are shared until someone writes to them.',
        'An alternative (like Windows CreateProcess) bundles creation and program loading into one call, so every inherited attribute must be specified up front through a long list of parameters and structures.',
      ],
    },
  ],
};
