import { C, FILL } from '../../lectern/src/core/stage.js';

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
        const pipeRect = s.rect(280, 230, 400, 100, { fill: FILL.blue, radius: 12 });
        const pipeLabel = s.text('Pipe (kernel buffer)', { x: 480, y: 265, size: 22, color: C.blue });
        const writerBox = s.rect(60, 240, 140, 80, { fill: FILL.green, radius: 8, visible: false });
        const writerLabel = s.text('Writer', { x: 130, y: 270, size: 20, color: C.green, visible: false });
        const readerBox = s.rect(760, 240, 140, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const readerLabel = s.text('Reader', { x: 830, y: 270, size: 20, color: C.yellow, visible: false });
        const arrW = s.arrow(200, 280, 280, 280, { color: C.green, visible: false });
        const arrR = s.arrow(680, 280, 760, 280, { color: C.yellow, visible: false });
        const fdNote = s.text('pipe(fds)  →  fds[0] = read end,  fds[1] = write end', {
          x: 480, y: 420, size: 20, color: C.muted, font: 'mono', visible: false });
        const uniNote = s.text('Unidirectional: data flows write → read only', {
          x: 480, y: 480, size: 20, color: C.purple, visible: false });
        return { pipeRect, pipeLabel, writerBox, writerLabel, readerBox, readerLabel, arrW, arrR, fdNote, uniNote };
      },
      steps: [
        { say: 'A pipe is a kernel buffer that connects two file descriptors.',
          do: (s, o) => s.all(o.pipeRect.fadeIn(), o.pipeLabel.fadeIn()) },
        { say: 'One process writes into the pipe; another reads from it.',
          do: (s, o) => s.all(o.writerBox.fadeIn(), o.writerLabel.fadeIn(), o.readerBox.fadeIn(), o.readerLabel.fadeIn(), o.arrW.fadeIn(), o.arrR.fadeIn()) },
        { say: '`pipe`{pipe} returns two file descriptors: index zero is the read end, index one is the write end.',
          do: (s, o) => o.fdNote.fadeIn() },
        { say: 'The flow is strictly one-way — data moves from the write end to the read end, never backwards.',
          do: (s, o) => o.uniNote.fadeIn() },
      ],
    },

    /* ── 2. shell-pipe ── */
    { id: 'shell-pipe', title: 'Shell pipes: fork + dup2',
      scene(s) {
        const cmd = s.code('ls -l | grep ".c"', { lang: 'sh', x: 480, y: 60, size: 24, anchor: [0.5, 0.5], visible: false });
        const shellBox = s.rect(300, 120, 360, 60, { fill: FILL.muted, radius: 8, visible: false });
        const shellLabel = s.text('Shell (parent)', { x: 480, y: 145, size: 20, color: C.muted, visible: false });
        const lsBox = s.rect(100, 280, 180, 80, { fill: FILL.green, radius: 8, visible: false });
        const lsLabel = s.text('ls -l', { x: 190, y: 310, size: 20, color: C.green, font: 'mono', visible: false });
        const grepBox = s.rect(680, 280, 180, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const grepLabel = s.text('grep .c', { x: 770, y: 310, size: 20, color: C.yellow, font: 'mono', visible: false });
        const pipeRect = s.rect(340, 290, 280, 60, { fill: FILL.blue, radius: 8, visible: false });
        const pipeLabel = s.text('pipe', { x: 480, y: 315, size: 20, color: C.blue, visible: false });
        const arrL = s.arrow(280, 320, 340, 320, { color: C.green, visible: false });
        const arrR = s.arrow(620, 320, 680, 320, { color: C.yellow, visible: false });
        const step1 = s.text('1. pipe(fds)', { x: 480, y: 430, size: 18, color: C.blue, font: 'mono', visible: false });
        const step2 = s.text('2. fork() twice', { x: 480, y: 460, size: 18, color: C.muted, font: 'mono', visible: false });
        const step3 = s.text('3. dup2(fds[1], STDOUT) in ls', { x: 480, y: 490, size: 18, color: C.green, font: 'mono', visible: false });
        const step4 = s.text('4. dup2(fds[0], STDIN) in grep', { x: 480, y: 520, size: 18, color: C.yellow, font: 'mono', visible: false });
        return { cmd, shellBox, shellLabel, lsBox, lsLabel, grepBox, grepLabel, pipeRect, pipeLabel, arrL, arrR, step1, step2, step3, step4 };
      },
      steps: [
        { say: 'When you type `ls | grep`{l s pipe grep} in a shell, the shell does all the plumbing.',
          do: (s, o) => s.all(o.cmd.write(), o.shellBox.fadeIn(), o.shellLabel.fadeIn()) },
        { say: 'First it calls `pipe`{pipe} to create the kernel buffer.',
          do: (s, o) => s.all(o.pipeRect.fadeIn(), o.pipeLabel.fadeIn(), o.step1.fadeIn()) },
        { say: 'Then it forks two children — one for each command.',
          do: (s, o) => s.all(o.lsBox.fadeIn(), o.lsLabel.fadeIn(), o.grepBox.fadeIn(), o.grepLabel.fadeIn(), o.step2.fadeIn()) },
        { say: 'In the `ls`{l s} child, `dup2`{dup 2} replaces stdout with the pipe write end. In the `grep`{grep} child, `dup2`{dup 2} replaces stdin with the pipe read end.',
          do: (s, o) => s.all(o.arrL.fadeIn(), o.arrR.fadeIn(), o.step3.fadeIn(), o.step4.fadeIn()) },
      ],
    },

    /* ── 3. pipe-buffer ── */
    { id: 'pipe-buffer', title: 'Pipe buffer ring',
      scene(s) {
        const pages = [];
        const cols = 8;
        const rows = 2;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            pages.push(s.rect(140 + c * 88, 180 + r * 90, 76, 70, {
              fill: FILL.blue, radius: 6, visible: false,
            }));
          }
        }
        const title = s.text('Pipe buffer: ring of 16 pages', { x: 480, y: 100, size: 26, color: C.blue });
        const sizeNote = s.text('16 × 4 KB = 64 KB default capacity', {
          x: 480, y: 430, size: 22, color: C.yellow, visible: false });
        const writeHead = s.text('W →', { x: 108, y: 207, size: 18, color: C.green, visible: false });
        const readHead = s.text('R →', { x: 108, y: 207, size: 18, color: C.orange, visible: false });
        const blockNote = s.text('Writer blocks when ring is full; reader blocks when empty', {
          x: 480, y: 490, size: 20, color: C.muted, visible: false });
        return { pages, title, sizeNote, writeHead, readHead, blockNote };
      },
      steps: [
        { say: 'Inside the kernel, a pipe is backed by a ring of page buffers.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.pages.map(p => p.fadeIn())) },
        { say: 'The default is 16 pages — at 4 K B each, that gives 64 K B of capacity.',
          do: (s, o) => o.sizeNote.fadeIn() },
        { say: 'A write head advances as data arrives; a read head chases it.',
          do: async (s, o) => { await s.all(o.writeHead.fadeIn(), o.readHead.fadeIn()); await o.writeHead.moveTo(548, 207); } },
        { say: 'When the ring is full the writer blocks. When it is empty the reader blocks. This is the natural flow control of pipes.',
          do: (s, o) => o.blockNote.fadeIn() },
      ],
    },

    /* ── 4. try-pipe ── */
    { id: 'try-pipe', kind: 'try', title: 'Close write end → EOF',
    say: 'Your turn.',
      prompt: 'A parent creates a pipe, forks a child, and the child closes its copy of the write end. The parent then closes its write end too. What does the child see when it calls `read`{read} on the pipe?',
      answer: { type: 'choice', value: 'eof' },
      choices: [
        { id: 'eof', label: 'read returns 0 (EOF)', why: 'Correct — when all write-end fds are closed, the kernel signals EOF to readers.' },
        { id: 'block', label: 'read blocks forever', why: 'No — read only blocks while at least one write end is open and the buffer is empty.' },
        { id: 'error', label: 'read returns EPIPE', why: 'No — EPIPE is delivered to writers when no reader exists, not to readers.' },
      ],
      hint: 'Think about what condition triggers EOF on a pipe.',
      solution: ['When every file descriptor referencing the write end of a pipe is closed, subsequent `read`{read} calls on the read end return 0, signaling end-of-file.'],
    },

    /* ── 5. fifo ── */
    { id: 'fifo', title: 'FIFOs — named pipes',
      scene(s) {
        const cmd = s.code('mkfifo /tmp/myfifo', { lang: 'sh', x: 480, y: 70, size: 22, anchor: [0.5, 0.5], visible: false });
        const fsBox = s.rect(330, 150, 300, 60, { fill: FILL.purple, radius: 8, visible: false });
        const fsLabel = s.text('/tmp/myfifo', { x: 480, y: 175, size: 20, color: C.purple, font: 'mono', visible: false });
        const procA = s.rect(80, 320, 180, 80, { fill: FILL.green, radius: 8, visible: false });
        const procAL = s.text('Process A', { x: 170, y: 350, size: 20, color: C.green, visible: false });
        const procB = s.rect(700, 320, 180, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const procBL = s.text('Process B', { x: 790, y: 350, size: 20, color: C.yellow, visible: false });
        const arrA = s.arrow(260, 360, 420, 210, { color: C.green, visible: false });
        const arrB = s.arrow(540, 210, 700, 360, { color: C.yellow, visible: false });
        const note = s.text('Unlike pipe(), unrelated processes can open the same path', {
          x: 480, y: 480, size: 20, color: C.muted, visible: false });
        const openNote = s.text('open() blocks until both a reader and a writer exist', {
          x: 480, y: 530, size: 18, color: C.orange, visible: false });
        return { cmd, fsBox, fsLabel, procA, procAL, procB, procBL, arrA, arrB, note, openNote };
      },
      steps: [
        { say: '`mkfifo`{make fifo} creates a named pipe — a special file on the filesystem.',
          do: (s, o) => s.all(o.cmd.write(), o.fsBox.fadeIn(), o.fsLabel.fadeIn()) },
        { say: 'Any two unrelated processes can open the same path — one for writing, one for reading.',
          do: (s, o) => s.all(o.procA.fadeIn(), o.procAL.fadeIn(), o.procB.fadeIn(), o.procBL.fadeIn(), o.arrA.fadeIn(), o.arrB.fadeIn(), o.note.fadeIn()) },
        { say: 'The `open`{open} call blocks until both a reader and a writer have arrived. After that, it behaves exactly like an anonymous pipe.',
          do: (s, o) => o.openNote.fadeIn() },
      ],
    },

    /* ── 6. splice-tee ── */
    { id: 'splice-tee', title: 'splice and tee: zero-copy',
      scene(s) {
        const pipeA = s.rect(80, 250, 200, 60, { fill: FILL.blue, radius: 8 });
        const pipeAL = s.text('pipe A', { x: 180, y: 275, size: 18, color: C.blue });
        const pipeB = s.rect(680, 250, 200, 60, { fill: FILL.teal, radius: 8, visible: false });
        const pipeBL = s.text('pipe B', { x: 780, y: 275, size: 18, color: C.teal, visible: false });
        const fileBox = s.rect(380, 100, 200, 60, { fill: FILL.orange, radius: 8, visible: false });
        const fileLabel = s.text('file / socket', { x: 480, y: 125, size: 18, color: C.orange, visible: false });
        const spliceArr = s.arrow(280, 260, 380, 130, { color: C.green, visible: false });
        const spliceLabel = s.text('splice()', { x: 310, y: 180, size: 20, color: C.green, font: 'mono', visible: false });
        const teeArr = s.arrow(280, 280, 680, 280, { color: C.purple, visible: false });
        const teeLabel = s.text('tee()', { x: 480, y: 265, size: 20, color: C.purple, font: 'mono', visible: false });
        const note1 = s.text('splice: move data between pipe and fd without user-space copy', {
          x: 480, y: 420, size: 18, color: C.green, visible: false });
        const note2 = s.text('tee: duplicate pipe data into a second pipe — also zero-copy', {
          x: 480, y: 460, size: 18, color: C.purple, visible: false });
        const note3 = s.text('Both manipulate page references, not bytes', {
          x: 480, y: 510, size: 20, color: C.yellow, visible: false });
        return { pipeA, pipeAL, pipeB, pipeBL, fileBox, fileLabel, spliceArr, spliceLabel, teeArr, teeLabel, note1, note2, note3 };
      },
      steps: [
        { say: 'Normally, moving data through a pipe means copying bytes into user space and back. `splice`{splice} avoids that.',
          do: (s, o) => s.all(o.pipeA.fadeIn(), o.pipeAL.fadeIn(), o.fileBox.fadeIn(), o.fileLabel.fadeIn(), o.spliceArr.fadeIn(), o.spliceLabel.fadeIn()) },
        { say: '`splice`{splice} moves data between a pipe and a file descriptor — a file or socket — entirely in the kernel. No user-space buffer needed.',
          do: (s, o) => o.note1.fadeIn() },
        { say: '`tee`{tee} duplicates pipe data into a second pipe, also without copying — it just adds a reference to the same pages.',
          do: (s, o) => s.all(o.pipeB.fadeIn(), o.pipeBL.fadeIn(), o.teeArr.fadeIn(), o.teeLabel.fadeIn(), o.note2.fadeIn()) },
        { say: 'Both syscalls work by manipulating page references in the pipe buffer ring, not by moving bytes.',
          do: (s, o) => o.note3.fadeIn() },
      ],
    },

    /* ── 7. blanks-pipe ── */
    { id: 'blanks-pipe', kind: 'blanks', title: 'Pipe fundamentals',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about pipes.',
      lines: [
      ["pipe() returns ", { id: "b1", answer: { type: "text", value: "2", accept: ["2","two"] }, width: 2 }, " file descriptors."],
      ["The default pipe capacity is ", { id: "b2", answer: { type: "text", value: "64", accept: ["64"] }, width: 3 }, " KB."],
      ["splice avoids copying through ", { id: "b3", answer: { type: "text", value: "user space", accept: ["user space","userspace"] }, width: 6 }, "."],
    ],
      solution: [
        '`pipe`{pipe} returns **2** file descriptors — index 0 for reading, index 1 for writing.',
        'The default pipe buffer is **64** KB — 16 pages of 4 KB each.',
        '`splice`{splice} transfers data without copying to **user space** — the kernel moves page references directly.',
      ],
    },

    /* ── 8. workout-pipe ── */
    { id: 'workout-pipe', kind: 'workout', title: 'fd table after fork',
    say: 'Work it out.',
      prompt: 'A process calls `pipe(fds)`{pipe}, then `fork()`{fork}. Draw the fd table for both parent and child, showing which fds point to the pipe read end and which to the write end. Then the parent closes `fds[0]`{f d s zero} and the child closes `fds[1]`{f d s one}. Redraw. Why is this the standard pattern?',
      answer: { type: 'proof' },
      hints: [
        'After fork, both processes have fds[0] and fds[1] open.',
        'Each fd independently references the same pipe object in the kernel.',
        'The standard pattern ensures only one writer and one reader remain.',
      ],
      solution: [
        'After `pipe`{pipe} + `fork`{fork}, both parent and child have `fds[0]`{f d s zero} (read) and `fds[1]`{f d s one} (write) open.',
        'The parent closes `fds[0]`{f d s zero} — it only writes. The child closes `fds[1]`{f d s one} — it only reads.',
        'This is essential: the child\'s `read`{read} will only see EOF when **all** write ends are closed. If the child kept `fds[1]`{f d s one} open, it would never get EOF — it would block forever.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 9. explain-pipe ── */
    { id: 'explain-pipe', kind: 'explain', title: 'Pipes vs shared memory',
    say: 'Explain it back.',
      prompt: 'Compare pipes with shared memory for IPC. When would you choose each, and what are the tradeoffs?',
      points: [
        'Pipes provide a simple byte-stream interface with built-in flow control — the writer blocks when the buffer is full, the reader blocks when it is empty.',
        'Shared memory gives direct access to mapped pages with no copying, but requires explicit synchronization (mutexes, semaphores) to avoid races.',
        'Pipes are ideal for producer-consumer streams and shell-style command chaining. Shared memory suits high-throughput, low-latency scenarios like databases or multimedia.',
        'Pipes enforce unidirectional flow and automatic cleanup on close. Shared memory segments can outlive the creating process and must be explicitly removed.',
      ],
    },
  ],
};
