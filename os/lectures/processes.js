/**
 * Lecture 4 · Processes (Unit 1). Design: os/PLAN.md § processes.
 * The task_struct, process states, fork/exec/wait lifecycle, the process tree,
 * copy-on-write, and zombies.  References: LKD 3, LPI 24–26; kernel 6.12.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- layout helpers

/** Left-anchored text defaults. */
const L = { anchor: [0, 0.5] };
/** Shorthand for a process box (rect + label group). */
function procBox(s, x, y, w, h, label, color, opts = {}) {
  const r = s.rect(x, y, w, h, { color, radius: 10, fill: opts.fill ?? `color-mix(in srgb, ${color} 14%, transparent)`, visible: false });
  const t = s.text(label, { x: x + w / 2, y: y + 16, size: 28, color, weight: 'bold', visible: false });
  return { r, t, async fadeIn(o) { await s.all(r.fadeIn(o), t.fadeIn(o)); }, async fadeOut(o) { await s.all(r.fadeOut(o), t.fadeOut(o)); }, show() { r.show(); t.show(); }, hide() { r.hide(); t.hide(); } };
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
        const bx = 330; const by = 40; const bw = 300; const bh = 480;
        const box = s.rect(bx, by, bw, bh, { color: C.blue, radius: 14, fill: FILL.blue, visible: false });
        const title = s.text('Process', { font: 'mono',  x: bx + bw / 2, y: by + 30, size: 40, color: C.blue, visible: false });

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
          const t = s.text(text, { x: bx + bw / 2, y: iy + 30, size: 26, color, visible: false });
          return { r, t };
        });

        const aside = s.text('A process is a running program:\ncode + data + kernel bookkeeping.', { x: 50, y: 300, size: 28, width: 260, color: C.muted, ...L, visible: false });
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
        const hdr = s.text('struct task_struct', { font: 'mono',  x: 480, y: 40, size: 40, color: C.red, visible: false });
        const fieldData = [
          ['pid',       'pid_t pid',          'Process ID'],
          ['state',     'unsigned int __state', 'Current state flags'],
          ['mm',        'struct mm_struct *mm',   'Address space (page tables)'],
          ['parent',    'struct task_struct *parent', 'Parent process'],
          ['children',  'struct list_head children',  'Child process list'],
          ['files',     'struct files_struct *files',  'Open file descriptors'],
        ];
        const rows = fieldData.map(([, field, desc], i) => {
          const iy = 100 + i * 78;
          const r = s.rect(130, iy, 700, 62, { color: C.red, radius: 8, fill: FILL.red, visible: false });
          const f = s.text(field, { font: 'mono',  x: 160, y: iy + 31, size: 28, color: C.red, anchor: [0, 0.5], visible: false });
          const d = s.text(desc, { x: 850, y: iy + 31, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });
          return { r, f, d };
        });
        const note = s.text('This is the kernel\'s view of your process.\nEvery field lives in kernel memory.', { x: 480, y: 560, size: 26, color: C.muted, visible: false });
        return { hdr, rows, note };
      },
      steps: [
        {
          say: 'Inside the kernel, every process is a `task_struct`{task struct}. It is a big C structure — over 700 bytes — but here are the fields that matter most.',
          do: async (s, o) => {
            await o.hdr.write();
            await s.all(o.rows[0].r.draw(), o.rows[0].f.write(), o.rows[0].d.fadeIn());
            await s.all(o.rows[1].r.draw(), o.rows[1].f.write(), o.rows[1].d.fadeIn());
          },
        },
        {
          say: 'The `mm`{mm} pointer leads to the address space — page tables and all. And every process knows its parent and keeps a list of its children.',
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
        // State circles
        const states = [
          { id: 'R', label: 'RUNNING',         x: 480, y: 120, color: C.green  },
          { id: 'S', label: 'INTERRUPTIBLE',    x: 180, y: 300, color: C.blue   },
          { id: 'D', label: 'UNINTERRUPTIBLE',  x: 480, y: 300, color: C.purple },
          { id: 'T', label: 'STOPPED',          x: 780, y: 300, color: C.yellow },
          { id: 'Z', label: 'ZOMBIE',           x: 480, y: 490, color: C.red    },
        ];
        const circles = states.map((st) => {
          const c = s.circle(st.x, st.y, 56, { color: st.color, fill: `color-mix(in srgb, ${st.color} 18%, transparent)`, visible: false });
          const lbl = s.text(st.id, { font: 'mono',  x: st.x, y: st.y, size: 36, color: st.color, visible: false });
          const sub = s.text(st.label, { x: st.x, y: st.y + 68, size: 20, color: C.muted, visible: false });
          return { c, lbl, sub, ...st };
        });

        // Transitions: [fromIdx, toIdx, label, curveOpts]
        const transitions = [
          [0, 1, 'sleep',          {}],
          [1, 0, 'wake_up / signal', {}],
          [0, 2, 'I/O wait',       {}],
          [2, 0, 'I/O done',       {}],
          [0, 3, 'SIGSTOP',        {}],
          [3, 0, 'SIGCONT',        {}],
          [0, 4, 'exit()',         {}],
        ];
        const arrows = transitions.map(([fi, ti, label]) => {
          const from = states[fi]; const to = states[ti];
          // Offset endpoints to avoid overlap on the circle edge
          const dx = to.x - from.x; const dy = to.y - from.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const ox = (dx / len) * 62; const oy = (dy / len) * 62;
          const a = s.arrow(from.x + ox, from.y + oy, to.x - ox, to.y - oy, { color: C.muted, width: 3, visible: false });
          // Label at midpoint, offset perpendicular
          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2;
          const nx = -dy / len * 18; const ny = dx / len * 18;
          const t = s.text(label, { font: 'mono',  x: mx + nx, y: my + ny, size: 20, color: C.muted, visible: false });
          return { a, t };
        });

        return { circles, arrows };
      },
      steps: [
        {
          say: 'Every process is in exactly one state. Green is running — it is on the CPU or ready to be scheduled.',
          do: async (s, o) => {
            await s.all(o.circles[0].c.draw(), o.circles[0].lbl.fadeIn(), o.circles[0].sub.fadeIn());
          },
        },
        {
          say: 'When a process sleeps waiting for something — a keypress, a timer — it enters interruptible sleep. A signal can wake it. But if it is waiting on disk I/O, it goes to uninterruptible sleep — not even a signal stops it.',
          do: async (s, o) => {
            await s.all(o.circles[1].c.draw(), o.circles[1].lbl.fadeIn(), o.circles[1].sub.fadeIn());
            await s.all(o.arrows[0].a.draw(), o.arrows[0].t.fadeIn(), o.arrows[1].a.draw(), o.arrows[1].t.fadeIn());
            await s.all(o.circles[2].c.draw(), o.circles[2].lbl.fadeIn(), o.circles[2].sub.fadeIn());
            await s.all(o.arrows[2].a.draw(), o.arrows[2].t.fadeIn(), o.arrows[3].a.draw(), o.arrows[3].t.fadeIn());
          },
        },
        {
          say: 'A `SIGSTOP`{SIGSTOP} freezes the process — stopped — and `SIGCONT`{SIGCONT} resumes it. When a process calls `exit()`{exit}, it becomes a zombie: dead but not yet reaped by its parent.',
          do: async (s, o) => {
            await s.all(o.circles[3].c.draw(), o.circles[3].lbl.fadeIn(), o.circles[3].sub.fadeIn());
            await s.all(o.arrows[4].a.draw(), o.arrows[4].t.fadeIn(), o.arrows[5].a.draw(), o.arrows[5].t.fadeIn());
            await s.all(o.circles[4].c.draw(), o.circles[4].lbl.fadeIn(), o.circles[4].sub.fadeIn());
            await s.all(o.arrows[6].a.draw(), o.arrows[6].t.fadeIn());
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
      prompt: 'A process called `read()` on a slow disk. What state is it in?',
      answer: { type: 'choice', value: 'D' },
      choices: [
        { id: 'R', label: 'TASK_RUNNING',         why: 'It cannot run while it waits for the disk controller to finish.' },
        { id: 'S', label: 'TASK_INTERRUPTIBLE',    why: 'Interruptible sleep is for waits that a signal should break — like waiting for a keypress. Disk I/O must not be interrupted mid-transfer.' },
        { id: 'D', label: 'TASK_UNINTERRUPTIBLE',  why: 'Correct. Disk I/O puts the process in uninterruptible sleep so the transfer completes atomically.' },
        { id: 'T', label: 'TASK_STOPPED',           why: 'Stopped is caused by SIGSTOP or a debugger, not by I/O.' },
      ],
      hint: 'Disk I/O must finish before the process can continue. Can a signal safely interrupt a DMA transfer?',
      solution: [
        '`read()` on a block device puts the process in **TASK_UNINTERRUPTIBLE** (D state).',
        'The kernel cannot let a signal break into a half-finished disk transfer — the data would be corrupt. So the process sleeps in an uninterruptible state until the I/O completes.',
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'fork-animation',
      title: 'fork(): one becomes two',
      scene(s) {
        // Parent box
        const px = 160; const py = 60; const pw = 240; const ph = 220;
        const parentBox = s.rect(px, py, pw, ph, { color: C.blue, radius: 12, fill: FILL.blue, visible: false });
        const parentLbl = s.text('parent', { font: 'mono',  x: px + pw / 2, y: py + 24, size: 32, color: C.blue, visible: false });
        const parentPid = s.text('PID 100', { x: px + pw / 2, y: py + 60, size: 24, color: C.blue, visible: false });
        const parentMem = s.text('memory map', { x: px + pw / 2, y: py + 95, size: 22, color: C.muted, visible: false });
        const parentFd = s.text('fd table', { x: px + pw / 2, y: py + 125, size: 22, color: C.muted, visible: false });
        const parentCode = s.text('pid_t p = fork();', { font: 'mono',  x: px + pw / 2, y: py + 170, size: 22, color: C.blue, visible: false });

        // Child box (starts hidden, appears as copy)
        const cx = 560; const cy = 60; const cw = 240; const ch = 220;
        const childBox = s.rect(cx, cy, cw, ch, { color: C.red, radius: 12, fill: FILL.red, visible: false });
        const childLbl = s.text('child', { font: 'mono',  x: cx + cw / 2, y: cy + 24, size: 32, color: C.red, visible: false });
        const childPid = s.text('PID 101', { x: cx + cw / 2, y: cy + 60, size: 24, color: C.red, visible: false });
        const childMem = s.text('memory (COW copy)', { x: cx + cw / 2, y: cy + 95, size: 22, color: C.muted, visible: false });
        const childFd = s.text('fd table (shared)', { x: cx + cw / 2, y: cy + 125, size: 22, color: C.muted, visible: false });
        const childCode = s.text('pid_t p = fork();', { font: 'mono',  x: cx + cw / 2, y: cy + 170, size: 22, color: C.red, visible: false });

        const forkArrow = s.arrow(px + pw + 10, py + ph / 2, cx - 10, cy + ch / 2, { color: C.yellow, width: 5, visible: false });
        const forkLabel = s.text('fork()', { font: 'mono',  x: 480, y: py + ph / 2 - 30, size: 34, color: C.yellow, visible: false });

        // Return values
        const retParent = s.tex('\\text{returns } \\col{red}{101} \\text{ to parent}', { x: px + pw / 2, y: py + ph + 40, size: 28, color: C.blue, visible: false });
        const retChild = s.tex('\\text{returns } \\col{green}{0} \\text{ to child}', { x: cx + cw / 2, y: cy + ch + 40, size: 28, color: C.red, visible: false });

        const note = s.text('Child gets a new PID but copies of\nparent\'s memory and file descriptors.', { x: 480, y: 430, size: 26, color: C.muted, visible: false });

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
          say: '`fork()`{fork} duplicates the entire process. The child gets a brand-new PID — 101 — but its memory is a copy-on-write clone of the parent, and it shares the same open files.',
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
        const bx = 360; const by = 40; const bw = 240; const bh = 280;
        const box = s.rect(bx, by, bw, bh, { color: C.red, radius: 12, fill: FILL.red, visible: false });
        const lbl = s.text('child', { font: 'mono',  x: bx + bw / 2, y: by + 24, size: 32, color: C.red, visible: false });
        const pid = s.text('PID 101', { x: bx + bw / 2, y: by + 60, size: 24, color: C.red, visible: false });

        // Old program contents
        const oldText = s.text('old text (parent\'s code)', { x: bx + bw / 2, y: by + 105, size: 22, color: C.muted, visible: false });
        const oldData = s.text('old data', { x: bx + bw / 2, y: by + 135, size: 22, color: C.muted, visible: false });
        const oldHeap = s.text('old heap', { x: bx + bw / 2, y: by + 165, size: 22, color: C.muted, visible: false });
        const oldStack = s.text('old stack', { x: bx + bw / 2, y: by + 195, size: 22, color: C.muted, visible: false });

        // New program contents
        const newText = s.text('new .text (ls)', { x: bx + bw / 2, y: by + 105, size: 22, color: C.green, visible: false });
        const newData = s.text('new .data', { x: bx + bw / 2, y: by + 135, size: 22, color: C.green, visible: false });
        const newHeap = s.text('new heap', { x: bx + bw / 2, y: by + 165, size: 22, color: C.green, visible: false });
        const newStack = s.text('new stack', { x: bx + bw / 2, y: by + 195, size: 22, color: C.green, visible: false });

        const execLbl = s.text('execve("/bin/ls", ...)', { font: 'mono',  x: bx + bw / 2, y: by + 245, size: 22, color: C.yellow, visible: false });

        const pidNote = s.tex('\\text{PID stays the same!}', { x: bx + bw / 2, y: by + bh + 50, size: 30, color: C.yellow, visible: false });

        const aside = s.text('exec replaces the address space\nbut keeps the PID, the parent\npointer, and most file descriptors.', { x: 50, y: 300, size: 26, width: 280, color: C.muted, ...L, visible: false });

        return { box, lbl, pid, oldText, oldData, oldHeap, oldStack,
          newText, newData, newHeap, newStack, execLbl, pidNote, aside };
      },
      steps: [
        {
          say: 'Right after fork, the child is a clone of the parent. It is still running the parent\'s code. But the child usually calls `exec()`{exec} right away.',
          do: async (s, o) => {
            await s.all(o.box.draw(), o.lbl.write(), o.pid.fadeIn());
            await s.all(o.oldText.fadeIn(), o.oldData.fadeIn(), o.oldHeap.fadeIn(), o.oldStack.fadeIn());
          },
        },
        {
          say: '`exec()`{exec} throws away the entire address space — text, data, heap, stack — and loads a new program. Here the child becomes `/bin/ls`{slash bin slash ls}.',
          do: async (s, o) => {
            await o.execLbl.write();
            await s.all(o.oldText.fadeOut(), o.oldData.fadeOut(), o.oldHeap.fadeOut(), o.oldStack.fadeOut());
            await s.all(o.newText.fadeIn(), o.newData.fadeIn(), o.newHeap.fadeIn(), o.newStack.fadeIn());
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
        [{ tex: '\\blank{parent_ret} \\text{ to the parent.}', blanks: { parent_ret: { answer: { type: 'text', accept: ["child's PID", 'child PID', "child's pid", 'child pid', 'PID of child', 'pid of child'] }, width: 4, hint: 'The parent needs to know which process is its new child.' } } }],
        [{ tex: '\\text{If } \\text{fork()} \\text{ fails, it returns } \\blank{fail_ret}.', blanks: { fail_ret: { answer: { type: 'number', value: '-1' }, width: 2, hint: 'The standard Unix error return.' } } }],
      ],
      solution: [
        '`fork()` returns **0** to the child process.',
        'It returns the **child\'s PID** (a positive integer) to the parent.',
        'On failure, it returns **-1** to the (only) calling process — no child is created.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'process-tree',
      title: 'The process tree',
      scene(s) {
        // Nodes: [label, x, y, color]
        const nodes = [
          ['init (PID 1)',   480, 50,  C.green],
          ['systemd-logind', 200, 170, C.red],
          ['sshd',           480, 170, C.red],
          ['cron',           760, 170, C.red],
          ['bash',           380, 290, C.blue],
          ['sshd (session)', 580, 290, C.red],
          ['ls',             300, 410, C.blue],
          ['grep',           460, 410, C.blue],
        ];
        const boxes = nodes.map(([label, x, y, color]) => {
          const w = 160; const h = 44;
          const r = s.rect(x - w / 2, y, w, h, { color, radius: 8, fill: `color-mix(in srgb, ${color} 15%, transparent)`, visible: false });
          const t = s.text(label, { x, y: y + 22, size: 22, color, visible: false });
          return { r, t, x, y: y + h / 2, bx: x - w / 2, by: y, bw: w, bh: h };
        });

        // Edges: parent index → child index
        const edges = [[0, 1], [0, 2], [0, 3], [2, 4], [2, 5], [4, 6], [4, 7]];
        const arrows = edges.map(([pi, ci]) => {
          const p = boxes[pi]; const c = boxes[ci];
          return s.arrow(p.x, p.by + p.bh, c.x, c.by, { color: C.muted, width: 2.5, visible: false });
        });

        const note = s.text('Every process has a parent.\nOnly init (PID 1) is its own ancestor.', { x: 50, y: 480, size: 24, width: 260, color: C.muted, ...L, visible: false });
        return { boxes, arrows, note };
      },
      steps: [
        {
          say: 'Every process has a parent, and they form a tree. At the root is init — PID 1 — the first user-space process. On modern Linux that is usually systemd.',
          do: async (s, o) => {
            await s.all(o.boxes[0].r.draw(), o.boxes[0].t.fadeIn());
          },
        },
        {
          say: 'Init spawns services: a login manager, an SSH daemon, cron. Each is a child of init.',
          do: async (s, o) => {
            for (let i = 1; i <= 3; i++) {
              await s.all(o.arrows[i - 1].draw(), o.boxes[i].r.draw(), o.boxes[i].t.fadeIn());
            }
          },
        },
        {
          say: 'When you SSH in, sshd forks a session, which forks a shell. The shell forks to run commands like `ls`{ls} and `grep`{grep}. Every arrow is a fork.',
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
        // Timeline: parent on left, child on right
        const parentX = 260; const childX = 700;
        const topY = 50;

        const parentHdr = s.text('parent', { font: 'mono',  x: parentX, y: topY, size: 32, color: C.blue, visible: false });
        const childHdr = s.text('child', { font: 'mono',  x: childX, y: topY, size: 32, color: C.red, visible: false });

        // Vertical timelines
        const parentLine = s.line(parentX, topY + 40, parentX, 540, { color: C.blue, dash: true, visible: false });
        const childLine = s.line(childX, topY + 40, childX, 540, { color: C.red, dash: true, visible: false });

        // Events along the timeline
        const childExit = s.text('exit(0)', { font: 'mono',  x: childX, y: 200, size: 26, color: C.red, visible: false });
        const zombieLbl = s.tex('\\col{red}{Z}\\text{ (zombie)}', { x: childX, y: 270, size: 28, color: C.red, visible: false });
        const zombieNote = s.text('Child is dead but its\ntask_struct remains.', { x: childX + 10, y: 320, size: 22, color: C.muted, ...L, visible: false });

        const parentWait = s.text('wait(&status)', { font: 'mono',  x: parentX, y: 380, size: 26, color: C.blue, visible: false });
        const reapArrow = s.arrow(childX - 30, 275, parentX + 30, 385, { color: C.yellow, width: 3, visible: false });
        const reapLbl = s.text('reap: read exit status,\nfree task_struct', { x: 480, y: 310, size: 22, color: C.yellow, visible: false });

        const reaped = s.tex('\\col{green}{\\text{child fully gone}}', { x: childX, y: 440, size: 26, visible: false });

        // Orphan scenario
        const orphanNote = s.text('If parent dies first → child is\nreparented to init (PID 1).\nIf parent never waits → zombies\naccumulate in the process table.', { x: 50, y: 420, size: 22, width: 260, color: C.muted, ...L, visible: false });

        return { parentHdr, childHdr, parentLine, childLine,
          childExit, zombieLbl, zombieNote,
          parentWait, reapArrow, reapLbl, reaped, orphanNote };
      },
      steps: [
        {
          say: 'When a child finishes, it calls `exit()`{exit}. The kernel frees most of its resources but keeps the `task_struct`{task struct} — it is now a zombie.',
          do: async (s, o) => {
            await s.all(o.parentHdr.write(), o.childHdr.write());
            await s.all(o.parentLine.draw(), o.childLine.draw());
            await o.childExit.write();
            await s.all(o.zombieLbl.write(), o.zombieNote.fadeIn());
          },
        },
        {
          say: 'The parent calls `wait()`{wait} to read the exit status. That reaps the zombie: the kernel frees the last `task_struct`{task struct} and the child is truly gone.',
          do: async (s, o) => {
            await o.parentWait.write();
            await s.all(o.reapArrow.draw(), o.reapLbl.fadeIn());
            await o.reaped.fadeIn();
          },
        },
        {
          say: 'Two edge cases. If the parent dies first, the child is reparented to init. And if the parent never calls wait, zombies pile up — they waste slots in the process table.',
          do: async (s, o) => {
            await o.orphanNote.fadeIn();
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
        { id: 'no-wait',    label: 'Child exits but parent hasn\'t called wait()', why: 'Correct. A zombie exists between exit() and wait(): the child is dead, but the parent hasn\'t read its status yet.' },
        { id: 'kill-9',     label: 'Sending SIGKILL to a process',                 why: 'SIGKILL terminates the process, but it only becomes a zombie until its parent waits — the kill itself doesn\'t create a permanent zombie.' },
        { id: 'parent-dies', label: 'The parent process dies first',               why: 'When the parent dies, the child is reparented to init, which always calls wait(). So orphans do not become permanent zombies.' },
        { id: 'fork-fail',  label: 'fork() fails',                                  why: 'If fork() fails, no child is created at all — there is nothing to become a zombie.' },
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
        const py = 60; const cy = 340;
        const startX = 80; const endX = 880;

        // Parent timeline
        const parentLbl = s.text('parent', { font: 'mono',  x: startX, y: py - 10, size: 28, color: C.blue, anchor: [0, 0.5], visible: false });
        const parentLine = s.line(startX + 100, py, endX, py, { color: C.blue, width: 4, visible: false });

        // Child timeline
        const childLbl = s.text('child', { font: 'mono',  x: startX, y: cy - 10, size: 28, color: C.red, anchor: [0, 0.5], visible: false });
        const childLine = s.line(260, cy, 680, cy, { color: C.red, width: 4, visible: false });

        // Events
        const forkDotP = s.dot(260, py, { color: C.yellow, visible: false });
        const forkDotC = s.dot(260, cy, { color: C.yellow, visible: false });
        const forkArrow = s.arrow(260, py + 15, 260, cy - 15, { color: C.yellow, width: 3, visible: false });
        const forkLbl = s.text('fork()', { font: 'mono',  x: 260, y: (py + cy) / 2, size: 24, color: C.yellow, visible: false });

        const execDot = s.dot(400, cy, { color: C.green, visible: false });
        const execLbl = s.text('exec()', { font: 'mono',  x: 400, y: cy + 30, size: 24, color: C.green, visible: false });

        const exitDot = s.dot(600, cy, { color: C.red, visible: false });
        const exitLbl = s.text('exit()', { font: 'mono',  x: 600, y: cy + 30, size: 24, color: C.red, visible: false });

        const waitDotStart = s.dot(300, py, { color: C.muted, visible: false });
        const waitDotEnd = s.dot(680, py, { color: C.green, visible: false });
        const waitLbl = s.text('wait()', { font: 'mono',  x: 490, y: py - 35, size: 24, color: C.muted, visible: false });
        const waitBrace = s.brace(300, py - 10, 680, py - 10, { label: '\\text{blocked}', side: 'above', color: C.muted, visible: false });

        const reapArrow = s.arrow(600, cy - 15, 680, py + 15, { color: C.yellow, width: 3, visible: false });

        const pattern = s.text('fork() → child exec()s → parent wait()s → child exit()s → parent resumes', { x: 480, y: 530, size: 24, color: C.muted, visible: false });

        return { parentLbl, parentLine, childLbl, childLine,
          forkDotP, forkDotC, forkArrow, forkLbl,
          execDot, execLbl, exitDot, exitLbl,
          waitDotStart, waitDotEnd, waitLbl, waitBrace,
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
            await s.all(o.reapArrow.draw(), o.waitDotEnd.draw());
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
      prompt: 'A process P (PID 10) runs this code:\n```\nfork();          // first fork\nif (fork() == 0) exit(0);  // second fork: child exits immediately\nfork();          // third fork\nwait(NULL);      // reap one child\n```\nAfter the wait returns, how many processes are still alive (including P)? Which, if any, are zombies?',
      answer: { type: 'text', accept: ['6 alive, 1 zombie', '6, 1 zombie', '6 alive 1 zombie', '6 processes alive, 1 zombie'] },
      hints: [
        'Trace each fork in order. The first fork creates one child. That child also executes the second and third forks.',
        'The second fork\'s child calls exit(0) immediately — but does anyone wait for it?',
        'Draw the tree. P forks three times; P\'s first child also forks twice more. Count carefully.',
      ],
      solution: [
        'After the first `fork()`, there are 2 processes: P and C1.',
        'Both P and C1 execute the second `fork()`. P creates C2 (exits immediately → zombie). C1 creates C3 (also exits → zombie of C1).',
        'Both P and C1 execute the third `fork()`. P creates C4. C1 creates C5. Total: 6 alive (P, C1, C4, C5, and the two zombies C2 and C3).',
        'P\'s `wait(NULL)` reaps one zombie (C2 or C4, whichever finished). After wait returns: **6 processes alive, 1 zombie** remains (C3 is a zombie of C1, which never called wait).',
      ],
      rubric: [
        { points: 2, test: 'Correctly identifies 6 living processes' },
        { points: 2, test: 'Identifies that 1 zombie remains after the wait' },
        { points: 1, test: 'Explains which process is the zombie\'s parent' },
      ],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'copy-on-write',
      title: 'Copy-on-write in detail',
      scene(s) {
        // Page tables: parent and child point to same physical pages
        const parentX = 100; const childX = 600; const physX = 350;
        const topY = 60;

        const parentHdr = s.text('parent PTE', { font: 'mono',  x: parentX + 70, y: topY, size: 28, color: C.blue, visible: false });
        const childHdr = s.text('child PTE', { font: 'mono',  x: childX + 70, y: topY, size: 28, color: C.red, visible: false });
        const physHdr = s.tex('\\text{physical pages}', { x: physX + 70, y: topY, size: 28, color: C.green, visible: false });

        // Physical pages
        const pages = [0, 1, 2].map((i) => {
          const py = 110 + i * 90;
          const r = s.rect(physX, py, 140, 60, { color: C.green, radius: 8, fill: FILL.green, visible: false });
          const t = s.text(`page ${i}`, { x: physX + 70, y: py + 30, size: 22, color: C.green, visible: false });
          return { r, t, cy: py + 30 };
        });

        // Parent PTEs
        const parentPtes = [0, 1, 2].map((i) => {
          const py = 110 + i * 90;
          const r = s.rect(parentX, py, 140, 60, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
          const t = s.text('R/O', { x: parentX + 70, y: py + 30, size: 22, color: C.blue, visible: false });
          const a = s.arrow(parentX + 140, py + 30, physX, py + 30, { color: C.muted, width: 2, visible: false });
          return { r, t, a, cy: py + 30 };
        });

        // Child PTEs
        const childPtes = [0, 1, 2].map((i) => {
          const py = 110 + i * 90;
          const r = s.rect(childX, py, 140, 60, { color: C.red, radius: 8, fill: FILL.red, visible: false });
          const t = s.text('R/O', { x: childX + 70, y: py + 30, size: 22, color: C.red, visible: false });
          const a = s.arrow(childX, py + 30, physX + 140, py + 30, { color: C.muted, width: 2, visible: false });
          return { r, t, a, cy: py + 30 };
        });

        // The write-trap scenario
        const writeLbl = s.text('child writes page 1', { font: 'mono',  x: 480, y: 410, size: 26, color: C.yellow, visible: false });
        const trapLbl = s.tex('\\text{page fault} \\rightarrow \\text{kernel copies page}', { x: 480, y: 455, size: 24, color: C.yellow, visible: false });

        // New physical page (copy of page 1)
        const newPage = s.rect(childX, 200, 140, 60, { color: C.yellow, radius: 8, fill: FILL.yellow, visible: false });
        const newPageLbl = s.text('page 1 (copy)', { x: childX + 70, y: 230, size: 22, color: C.yellow, visible: false });

        const note = s.text('No actual memory is copied at fork() time.\nPages are shared until someone writes.', { x: 480, y: 540, size: 24, color: C.muted, visible: false });

        return { parentHdr, childHdr, physHdr, pages, parentPtes, childPtes,
          writeLbl, trapLbl, newPage, newPageLbl, note };
      },
      steps: [
        {
          say: 'Right after fork, both page tables point to the same physical pages. But every page is marked read-only.',
          do: async (s, o) => {
            await s.all(o.parentHdr.write(), o.physHdr.write());
            for (let i = 0; i < 3; i++) {
              await s.all(o.pages[i].r.draw(), o.pages[i].t.fadeIn(),
                o.parentPtes[i].r.draw(), o.parentPtes[i].t.fadeIn(), o.parentPtes[i].a.draw());
            }
          },
        },
        {
          say: 'The child\'s page table is a copy — same arrows, same read-only flags. No memory was actually duplicated. This is copy-on-write.',
          do: async (s, o) => {
            await o.childHdr.write();
            for (let i = 0; i < 3; i++) {
              await s.all(o.childPtes[i].r.draw(), o.childPtes[i].t.fadeIn(), o.childPtes[i].a.draw());
            }
          },
        },
        {
          say: 'Now the child writes to page one. That triggers a page fault. The kernel copies just that one page, updates the child\'s PTE to point to the copy, and marks it read-write. Everyone else keeps sharing the original.',
          do: async (s, o) => {
            await o.writeLbl.write();
            await o.trapLbl.write();
            // Show the copy: child PTE 1 now points to a new page
            await s.all(o.newPage.draw(), o.newPageLbl.fadeIn());
            await o.childPtes[1].a.fadeOut();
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
        'Without COW, fork would copy every page of the parent\'s memory, only for exec to throw it all away immediately. COW makes fork nearly free: pages are shared until actually modified.',
        'An alternative (like Windows CreateProcess) bundles creation and program loading into one call, requiring a large parameter struct to specify every inherited attribute up front.',
      ],
    },
  ],
};
