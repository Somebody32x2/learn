import { C, FILL } from '../../lectern/src/core/stage.js';

// ---- pipe-buffer geometry: 16 slots in an 8 × 2 grid, slot i at column i % 8, row ⌊i / 8⌋
const SLOT = { x0: 134, y0: 170, dx: 88, dy: 90, w: 76, h: 70 };
const slotX = (i) => SLOT.x0 + (i % 8) * SLOT.dx;
const slotY = (i) => SLOT.y0 + Math.floor(i / 8) * SLOT.dy;
const slotCx = (i) => slotX(i) + SLOT.w / 2;

/** A pointer above a top-row slot: a label and a short down arrow, moved together. */
function marker(s, label, slot, color) {
  const x = slotCx(slot);
  return s.group(
    s.text(label, { x, y: 114, size: 24, color, visible: false }),
    s.arrow(x, 130, x, 166, { color, visible: false }),
  );
}

export default {
  id: 'pipes-fifos',
  title: 'Pipes and FIFOs',
  goals: [
    'Understand pipe() and its two file descriptors',
    'Know how the shell wires pipes with fork and dup2',
    'Describe the pipe buffer ring: 16 pages, 64 KB',
    'Use FIFOs (named pipes) for unrelated processes',
    'Explain splice and tee for zero-copy pipe I/O',
  ],
  beats: [
    /* ── 1. pipe-concept ── */
    { id: 'pipe-concept', title: 'Two fds, one direction',
      scene(s) {
        const pipeRect = s.rect(280, 200, 400, 130, { fill: FILL.blue, radius: 12, visible: false });
        const pipeLabel = s.text('Pipe (kernel buffer)', { x: 480, y: 238, size: 28, color: C.blue, visible: false });
        const writerBox = s.rect(50, 225, 150, 80, { fill: FILL.green, radius: 8, visible: false });
        const writerLabel = s.text('Writer', { x: 125, y: 265, size: 28, color: C.green, visible: false });
        const readerBox = s.rect(760, 225, 150, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const readerLabel = s.text('Reader', { x: 835, y: 265, size: 28, color: C.yellow, visible: false });
        const arrW = s.arrow(200, 265, 280, 265, { color: C.green, visible: false });
        const arrR = s.arrow(680, 265, 760, 265, { color: C.yellow, visible: false });
        const wEnd = s.text('fds[1]', { x: 345, y: 295, size: 24, color: C.green, font: 'mono', visible: false });
        const rEnd = s.text('fds[0]', { x: 615, y: 295, size: 24, color: C.yellow, font: 'mono', visible: false });
        const flow = s.arrow(405, 295, 555, 295, { color: C.ink, visible: false });
        const fdNote = s.text('pipe(fds)  →  fds[0] = read end,  fds[1] = write end', {
          x: 480, y: 410, size: 24, color: C.muted, font: 'mono', visible: false });
        const uniNote = s.text('One-way only: write end → read end', {
          x: 480, y: 475, size: 28, color: C.ink, visible: false });
        return { pipeRect, pipeLabel, writerBox, writerLabel, readerBox, readerLabel, arrW, arrR, wEnd, rEnd, flow, fdNote, uniNote };
      },
      steps: [
        { say: 'A pipe is a buffer inside the kernel that connects two file descriptors.',
          do: (s, o) => s.all(o.pipeRect.fadeIn(), o.pipeLabel.fadeIn()) },
        { say: 'One process writes bytes into the pipe; another reads them out the other side.',
          do: (s, o) => s.all(o.writerBox.fadeIn(), o.writerLabel.fadeIn(), o.readerBox.fadeIn(), o.readerLabel.fadeIn(), o.arrW.fadeIn(), o.arrR.fadeIn()) },
        { say: '`pipe`{pipe} fills an array with two file descriptors: `fds[0]`{f d s zero} is the read end, `fds[1]`{f d s one} is the write end.',
          do: (s, o) => s.all(o.wEnd.fadeIn(), o.rEnd.fadeIn(), o.fdNote.fadeIn()) },
        { say: 'And the flow is strictly one-way: bytes go in at the write end and come out at the read end. To talk in both directions, you need two pipes.',
          do: (s, o) => s.all(o.flow.draw(), o.uniNote.fadeIn()) },
      ],
    },

    /* ── 2. shell-pipe ── */
    { id: 'shell-pipe', title: 'Shell pipes: fork + dup2',
      scene(s) {
        const cmd = s.code('ls -l | grep ".c"', { lang: 'sh', x: 480, y: 55, size: 24, anchor: [0.5, 0.5], visible: false });
        const shellBox = s.rect(330, 100, 300, 60, { fill: FILL.ink, radius: 8, visible: false });
        const shellLabel = s.text('Shell (parent)', { x: 480, y: 130, size: 26, color: C.ink, visible: false });
        const pipeRect = s.rect(360, 270, 240, 60, { fill: FILL.blue, radius: 8, visible: false });
        const pipeLabel = s.text('pipe', { x: 480, y: 300, size: 26, color: C.blue, visible: false });
        const forkL = s.line(420, 160, 200, 260, { color: C.muted, dash: true, width: 2.5, visible: false });
        const forkR = s.line(540, 160, 760, 260, { color: C.muted, dash: true, width: 2.5, visible: false });
        const lsBox = s.rect(100, 260, 180, 80, { fill: FILL.green, radius: 8, visible: false });
        const lsLabel = s.text('ls -l', { x: 190, y: 300, size: 26, color: C.green, font: 'mono', visible: false });
        const grepBox = s.rect(680, 260, 180, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const grepLabel = s.text('grep ".c"', { x: 770, y: 300, size: 26, color: C.yellow, font: 'mono', visible: false });
        const arrL = s.arrow(280, 300, 360, 300, { color: C.green, visible: false });
        const arrR = s.arrow(600, 300, 680, 300, { color: C.yellow, visible: false });
        const L = { x: 220, size: 24, font: 'mono', anchor: [0, 0.5], visible: false };
        const step1 = s.text('1. pipe(fds)', { ...L, y: 395, color: C.blue });
        const step2 = s.text('2. fork() twice', { ...L, y: 430, color: C.ink });
        const step3 = s.text('3. ls:   dup2(fds[1], STDOUT_FILENO)', { ...L, y: 465, color: C.green });
        const step4 = s.text('4. grep: dup2(fds[0], STDIN_FILENO)', { ...L, y: 500, color: C.yellow });
        const step5 = s.text('5. close unused ends, then exec', { ...L, y: 535, color: C.muted });
        return { cmd, shellBox, shellLabel, pipeRect, pipeLabel, forkL, forkR, lsBox, lsLabel, grepBox, grepLabel, arrL, arrR, step1, step2, step3, step4, step5 };
      },
      steps: [
        { say: 'You type `ls -l | grep ".c"`{l s dash l, piped into grep dot c}. Who connects the two programs? The shell does all the plumbing.',
          do: (s, o) => s.all(o.cmd.write(), o.shellBox.fadeIn(), o.shellLabel.fadeIn()) },
        { say: 'First it calls `pipe`{pipe}, which creates the kernel buffer and gives the shell both ends.',
          do: (s, o) => s.all(o.pipeRect.fadeIn(), o.pipeLabel.fadeIn(), o.step1.fadeIn()) },
        { say: 'Then it forks twice, one child per command. Each child inherits copies of both pipe ends.',
          do: (s, o) => s.all(o.forkL.fadeIn(), o.forkR.fadeIn(), o.lsBox.fadeIn(), o.lsLabel.fadeIn(), o.grepBox.fadeIn(), o.grepLabel.fadeIn(), o.step2.fadeIn()) },
        { say: 'In the `ls`{l s} child, `dup2`{dup 2} copies the write end onto file descriptor one, standard output. In the `grep`{grep} child, it copies the read end onto file descriptor zero, standard input.',
          do: (s, o) => s.all(o.arrL.draw(), o.arrR.draw(), o.step3.fadeIn(), o.step4.fadeIn()) },
        { say: 'Each child then closes its original pipe descriptors and calls `exec`{exec}. The shell closes both ends too, so when `ls`{l s} exits, `grep`{grep} sees end of file.',
          do: (s, o) => o.step5.fadeIn() },
      ],
    },

    /* ── 3. pipe-buffer ── */
    { id: 'pipe-buffer', title: 'Pipe buffer ring',
      scene(s) {
        const slots = [];
        const nums = [];
        const data = [];
        for (let i = 0; i < 16; i++) {
          slots.push(s.rect(slotX(i), slotY(i), SLOT.w, SLOT.h, { fill: FILL.blue, radius: 6, visible: false }));
          data.push(s.rect(slotX(i) + 7, slotY(i) + 7, SLOT.w - 14, SLOT.h - 14, { fill: FILL.green, color: C.green, width: 2, radius: 4, visible: false }));
          nums.push(s.text(String(i), { x: slotCx(i), y: slotY(i) + SLOT.h / 2, size: 24, color: C.muted, visible: false }));
        }
        const title = s.text('Pipe ring: 16 slots, one page each', { x: 480, y: 62, size: 28, color: C.blue, visible: false });
        const wrapNote = s.text('After slot 15 the ring wraps back to slot 0', { x: 480, y: 365, size: 24, color: C.muted, visible: false });
        const sizeNote = s.text('16 slots × 4 KB pages = 64 KB by default', { x: 480, y: 415, size: 28, color: C.yellow, visible: false });
        const resizeNote = s.text('fcntl(F_SETPIPE_SZ) resizes it, up to 1 MB unprivileged', {
          x: 480, y: 452, size: 24, color: C.muted, visible: false });
        const piNote = s.text('(16 KB pages, Pi 5 default: 256 KB)', { x: 480, y: 489, size: 24, color: C.muted, visible: false });
        const head = marker(s, 'head · writer', 5, C.green);
        const tail = marker(s, 'tail · reader', 0, C.yellow);
        const blockNote = s.text('Full → writer sleeps\u00a0\u00a0\u00a0·\u00a0\u00a0\u00a0Empty → reader sleeps', { x: 480, y: 535, size: 28, color: C.ink, visible: false });
        return { slots, nums, data, title, wrapNote, sizeNote, resizeNote, piNote, head, tail, blockNote };
      },
      steps: [
        { say: 'Inside the kernel, a pipe is a ring of slots. Each slot points to one page of data, and after the last slot the ring wraps back to the first.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.slots.map((p) => p.fadeIn()), ...o.nums.map((n) => n.fadeIn()), o.wrapNote.fadeIn()) },
        { say: 'By default there are 16 slots. With 4 K B pages that gives 64 K B; on a 16 K B page kernel, like the Pi 5 default, the same 16 slots hold 256 K B. `fcntl`{f control} can resize a pipe.',
          do: (s, o) => s.all(o.sizeNote.fadeIn(), o.resizeNote.fadeIn(), o.piNote.fadeIn()) },
        { say: 'The writer fills slots in order. The index of the next free slot is called the head.',
          do: (s, o) => s.all(s.stagger(o.data.slice(0, 5).map((d) => () => d.fadeIn({ shift: [0, 0] })), 180), o.head.fadeIn()) },
        { say: 'The reader takes data from the tail, the oldest full slot, and the tail chases the head. Whatever lies from tail up to head is what the pipe holds.',
          do: async (s, o) => {
            await o.tail.fadeIn();
            await s.all(o.data[0].fadeOut(), o.data[1].fadeOut(), o.tail.shift(2 * SLOT.dx, 0, { duration: 900 }));
          } },
        { say: 'When all 16 slots are full, the writer sleeps until the reader frees one. When head meets tail and the ring is empty, the reader sleeps. That is the built-in flow control of a pipe.',
          do: (s, o) => o.blockNote.fadeIn() },
      ],
    },

    /* ── 4. try-pipe ── */
    { id: 'try-pipe', kind: 'try', title: 'Reading after the last close',
      say: 'Your turn.',
      prompt: 'A parent creates a pipe and forks a child. The child closes its copy of the write end. The parent writes nothing and then closes its write end too, so the pipe is empty. What does the child\'s next `read` on the read end do?',
      answer: { type: 'choice', value: 'eof' },
      choices: [
        { id: 'eof', label: 'It returns 0 (end of file)', why: 'Right: the pipe is empty and no write end is open anywhere, so the kernel reports end of file.' },
        { id: 'block', label: 'It blocks forever', why: 'No: `read` blocks only while the pipe is empty and at least one write end is still open. Here none is.' },
        { id: 'error', label: 'It fails with `EPIPE`', why: 'No: `EPIPE` (with `SIGPIPE`) goes to a writer when no read end is open. A reader never sees it.' },
      ],
      hint: 'A reader gets end of file once nobody can ever write again. Count the open write ends.',
      solution: [
        'Count the write-end descriptors: after `fork()` there were two, the parent\'s and the child\'s. The child closed its copy and the parent closed its copy, so none is left.',
        'With the buffer empty and no writer left, `read` returns 0, which means end of file. Had there been unread data, `read` would first return that data, and 0 only once it was drained.',
        'This is why the child had to close its own write end: an open copy in the reader itself would keep `read` blocked forever.',
      ],
    },

    /* ── 5. fifo ── */
    { id: 'fifo', title: 'FIFOs — named pipes',
      scene(s) {
        const cmd = s.code('mkfifo /tmp/myfifo', { lang: 'sh', x: 480, y: 55, size: 24, anchor: [0.5, 0.5], visible: false });
        const fsBox = s.rect(320, 100, 320, 100, { fill: FILL.purple, radius: 8, visible: false });
        const fsLabel = s.text('/tmp/myfifo', { x: 480, y: 135, size: 26, color: C.purple, font: 'mono', visible: false });
        const fsSub = s.text('file type p, size 0', { x: 480, y: 172, size: 24, color: C.muted, visible: false });
        const procA = s.rect(80, 300, 200, 80, { fill: FILL.green, radius: 8, visible: false });
        const procAL = s.text('Process A', { x: 180, y: 340, size: 26, color: C.green, visible: false });
        const procB = s.rect(680, 300, 200, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const procBL = s.text('Process B', { x: 780, y: 340, size: 26, color: C.yellow, visible: false });
        const arrA = s.arrow(280, 320, 420, 205, { color: C.green, visible: false });
        const arrB = s.arrow(540, 205, 680, 320, { color: C.yellow, visible: false });
        const arrAL = s.text('writes', { x: 300, y: 245, size: 24, color: C.green, visible: false });
        const arrBL = s.text('reads', { x: 660, y: 245, size: 24, color: C.yellow, visible: false });
        const note = s.text('Unrelated processes meet by path, not by an inherited fd', {
          x: 480, y: 435, size: 26, color: C.muted, visible: false });
        const openNote = s.text('open() blocks until both ends are open', {
          x: 480, y: 485, size: 26, color: C.ink, visible: false });
        const diskNote = s.text('Bytes pass through a kernel buffer, never the disk', {
          x: 480, y: 535, size: 26, color: C.muted, visible: false });
        return { cmd, fsBox, fsLabel, fsSub, procA, procAL, procB, procBL, arrA, arrB, arrAL, arrBL, note, openNote, diskNote };
      },
      steps: [
        { say: '`mkfifo`{make fifo} creates a named pipe: a special file in the filesystem. `ls -l`{l s dash l} shows its type as p, and its size is always zero.',
          do: (s, o) => s.all(o.cmd.write(), o.fsBox.fadeIn(), o.fsLabel.fadeIn(), o.fsSub.fadeIn()) },
        { say: 'Two unrelated processes, with no common parent to hand down an fd, can both open that path: one for writing, one for reading.',
          do: (s, o) => s.all(o.procA.fadeIn(), o.procAL.fadeIn(), o.procB.fadeIn(), o.procBL.fadeIn(), o.arrA.draw(), o.arrB.draw(), o.arrAL.fadeIn(), o.arrBL.fadeIn(), o.note.fadeIn()) },
        { say: 'What if only the writer shows up? Its `open`{open} blocks until a reader opens the FIFO too, and the same holds the other way round.',
          do: (s, o) => o.openNote.fadeIn() },
        { say: 'Once both ends are open it behaves exactly like an anonymous pipe. The file is only a name: the bytes go through a kernel buffer and never touch the disk.',
          do: (s, o) => o.diskNote.fadeIn() },
      ],
    },

    /* ── 6. splice-tee ── */
    { id: 'splice-tee', title: 'splice and tee: zero-copy',
      scene(s) {
        const userBox = s.rect(540, 55, 240, 70, { color: C.muted, dash: true, radius: 8, visible: false });
        const userLabel = s.text('user-space buffer', { x: 660, y: 90, size: 24, color: C.muted, visible: false });
        const pipeA = s.rect(170, 220, 200, 60, { fill: FILL.blue, radius: 8, visible: false });
        const pipeAL = s.text('pipe A', { x: 270, y: 250, size: 26, color: C.blue, visible: false });
        const fileBox = s.rect(560, 220, 200, 60, { fill: FILL.orange, radius: 8, visible: false });
        const fileLabel = s.text('file / socket', { x: 660, y: 250, size: 26, color: C.orange, visible: false });
        const readArr = s.arrow(300, 220, 540, 100, { color: C.muted, dash: true, width: 2.5, visible: false });
        const readLbl = s.text('read()', { x: 345, y: 140, size: 24, color: C.muted, font: 'mono', visible: false });
        const writeArr = s.arrow(660, 125, 660, 220, { color: C.muted, dash: true, width: 2.5, visible: false });
        const writeLbl = s.text('write()', { x: 740, y: 172, size: 24, color: C.muted, font: 'mono', visible: false });
        const spliceArr = s.arrow(370, 250, 560, 250, { color: C.green, visible: false });
        const spliceLabel = s.text('splice()', { x: 465, y: 225, size: 24, color: C.green, font: 'mono', visible: false });
        const pipeB = s.rect(170, 370, 200, 60, { fill: FILL.teal, radius: 8, visible: false });
        const pipeBL = s.text('pipe B', { x: 270, y: 400, size: 26, color: C.teal, visible: false });
        const teeArr = s.arrow(270, 280, 270, 370, { color: C.purple, visible: false });
        const teeLabel = s.text('tee()', { x: 290, y: 325, size: 24, color: C.purple, font: 'mono', anchor: [0, 0.5], visible: false });
        const note1 = s.text('splice(): pipe ↔ file or socket, without leaving the kernel', {
          x: 480, y: 465, size: 24, color: C.green, visible: false });
        const note2 = s.text('tee(): duplicates pipe A\'s data into pipe B without consuming it', {
          x: 480, y: 503, size: 24, color: C.purple, visible: false });
        const note3 = s.text('Nothing crosses into user space; tee only adds page references', {
          x: 480, y: 541, size: 24, color: C.yellow, visible: false });
        return { userBox, userLabel, pipeA, pipeAL, fileBox, fileLabel, readArr, readLbl, writeArr, writeLbl, spliceArr, spliceLabel, pipeB, pipeBL, teeArr, teeLabel, note1, note2, note3 };
      },
      steps: [
        { say: 'Moving data from a pipe to a file the ordinary way costs two copies: `read`{read} copies it up into a user buffer, and `write`{write} copies it back down. Why make the round trip?',
          do: (s, o) => s.all(o.pipeA.fadeIn(), o.pipeAL.fadeIn(), o.fileBox.fadeIn(), o.fileLabel.fadeIn(), o.userBox.fadeIn(), o.userLabel.fadeIn(),
            o.readArr.fadeIn(), o.readLbl.fadeIn(), o.writeArr.fadeIn(), o.writeLbl.fadeIn()) },
        { say: '`splice`{splice} skips it. It moves data between a pipe and another file descriptor, a file or a socket, entirely inside the kernel. One of the two must be a pipe.',
          do: async (s, o) => {
            await s.all(o.readArr.animate({ opacity: 0.3 }), o.readLbl.animate({ opacity: 0.3 }), o.writeArr.animate({ opacity: 0.3 }),
              o.writeLbl.animate({ opacity: 0.3 }), o.userBox.animate({ opacity: 0.3 }), o.userLabel.animate({ opacity: 0.3 }));
            await s.all(o.spliceArr.draw(), o.spliceLabel.fadeIn(), o.note1.fadeIn());
          } },
        { say: '`tee`{tee} duplicates what is in pipe A into pipe B without consuming it, so pipe A can still be read or spliced on.',
          do: (s, o) => s.all(o.pipeB.fadeIn(), o.pipeBL.fadeIn(), o.teeArr.draw(), o.teeLabel.fadeIn(), o.note2.fadeIn()) },
        { say: 'Neither call touches user memory. `tee`{tee} copies nothing at all: pipe B just gets extra references to the same pages. `splice`{splice} also passes page references wherever it can, for example from a file into a pipe.',
          do: (s, o) => o.note3.fadeIn() },
      ],
    },

    /* ── 7. blanks-pipe ── */
    { id: 'blanks-pipe', kind: 'blanks', title: 'Pipe fundamentals',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about pipes.',
      lines: [
        ['\\text{pipe() fills in }', { id: 'b1', answer: { type: 'text', value: '2', accept: ['2', 'two'] }, width: 2 }, '\\text{ file descriptors.}'],
        ['\\text{With 4 KB pages, the default pipe capacity is }', { id: 'b2', answer: { type: 'text', value: '64', accept: ['64'] }, width: 3 }, '\\text{ KB.}'],
        ['\\text{splice() moves data without copying it through }', { id: 'b3', answer: { type: 'text', value: 'user space', accept: ['user space', 'userspace', 'user-space', 'user memory'] }, width: 6 }, '\\text{.}'],
      ],
      solution: [
        '`pipe()` fills in **2** file descriptors: `fds[0]` is the read end, `fds[1]` the write end.',
        'The default pipe holds 16 pages, which is **64** KB with 4 KB pages. (On a 16 KB-page kernel, such as the Pi 5 default, the same 16 slots hold 256 KB.)',
        '`splice()` moves data between a pipe and another fd inside the kernel, never copying it through **user space**; where it can, it just passes page references.',
      ],
    },

    /* ── 8. workout-pipe ── */
    { id: 'workout-pipe', kind: 'workout', title: 'fd table after fork',
      say: 'Work it out.',
      prompt: 'A process with only fds 0, 1 and 2 open calls `pipe(fds)`, then `fork()`. Draw the fd table of the parent and of the child, marking which fds point to the pipe\'s read end and which to its write end. Then the parent closes `fds[0]` and the child closes `fds[1]`. Redraw both tables. Why is this the standard pattern?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        '`pipe()` takes the lowest free numbers, so `fds[0]` = 3 and `fds[1]` = 4. `fork()` copies the whole fd table.',
        'Right after `fork()` the pipe has two read-end fds and two write-end fds, one of each in each process.',
        'A reader gets end of file only when every write-end fd is closed, including any in the reader itself.',
      ],
      solution: [
        '`pipe(fds)` returns the lowest free descriptors: `fds[0]` = 3 (read end) and `fds[1]` = 4 (write end).',
        'After `fork()` both tables are identical: fd 3 → read end, fd 4 → write end, in the parent and in the child. The pipe now has two readers and two writers.',
        'After the closes: the parent keeps only fd 4 (write end), the child keeps only fd 3 (read end). One writer, one reader.',
        'Why: `read` returns 0 (end of file) only once every write-end fd is closed. If the child kept fd 4, it would itself be a writer, so after the parent finishes and closes its end the child would block in `read` forever. The parent closes fd 3 so that if the child dies, the parent\'s next `write` fails with `EPIPE` (and `SIGPIPE`) instead of blocking once the buffer fills.',
      ],
      rubric: [
        'show both processes holding fd 3 (read end) and fd 4 (write end) right after `fork()`?',
        'leave the parent with only the write end and the child with only the read end?',
        'explain that end of file needs every write-end fd closed, including the child\'s own copy?',
        'say why the parent drops the read end (a dead reader then shows up as `EPIPE` / `SIGPIPE`)?',
      ],
    },

    /* ── 9. explain-pipe ── */
    { id: 'explain-pipe', kind: 'explain', title: 'Pipes vs shared memory',
      say: 'Explain it back.',
      prompt: 'Compare pipes with shared memory for IPC. When would you choose each, and what are the tradeoffs?',
      points: [
        'Pipes are a simple byte stream with built-in flow control: the writer blocks when the buffer is full, the reader blocks when it is empty.',
        'Every byte through a pipe is copied into and out of the kernel buffer. Shared memory maps the same pages into both processes, so there is no copy, but the processes must synchronize themselves (mutexes, semaphores, futexes) to avoid races.',
        'Pipes fit producer-consumer streams and shell-style command chains; shared memory fits high-throughput, low-latency data exchange such as databases or video frames.',
        'A pipe is one-way and disappears when its last fd is closed. A POSIX shared memory object (`shm_open`) outlives its creator until it is removed with `shm_unlink` (or the system reboots).',
      ],
    },
  ],
};
