import { C, FILL } from '../../lectern/src/core/stage.js';

// ---- readahead model: window sizes from Linux mm/readahead.c (6.12), in 4 KB pages
const RA_MAX = 32;                         // read_ahead_kb = 128 KB by default → 32 pages
const pow2 = (n) => 2 ** Math.ceil(Math.log2(n));
const initRa = (req, max) => {             // get_init_ra_size()
  const n = pow2(req);
  return n <= max / 32 ? 4 * n : n <= max / 4 ? 2 * n : max;
};
const nextRa = (cur, max) => (cur < max / 16 ? 4 * cur : cur <= max / 2 ? 2 * cur : max);   // get_next_ra_size()
const RA_REQ = 4;                          // read(fd, buf, 16384) at offset 0: pages 0–3
const RA_W0 = initRa(RA_REQ, RA_MAX);      // first window, requested pages included
const RA_MARK = RA_W0 - (RA_W0 - RA_REQ);  // PG_readahead goes on the first page of the async part
const RA_W1 = nextRa(RA_W0, RA_MAX);       // the window started when the app reaches the marker
const RA_SIZES = [RA_W0];
while (RA_SIZES.at(-1) < RA_MAX) RA_SIZES.push(nextRa(RA_SIZES.at(-1), RA_MAX));
const RA_N = 12;                           // pages drawn
const RA_X0 = 64, RA_BW = 62, RA_STEP = 70, RA_Y = 200, RA_H = 60;
const raCx = (i) => RA_X0 + i * RA_STEP + RA_BW / 2;

/** A layer box with a centered label (read path, mmap diagram). */
function layer(s, x, y, w, h, label, color, visible = false) {
  return {
    box: s.rect(x, y, w, h, { fill: FILL[color], color: C[color], radius: 8, visible }),
    label: s.text(label, { x: x + w / 2, y: y + h / 2, size: 26, color: C[color], visible }),
  };
}

export default {
  id: 'file-io',
  title: 'Buffer and file I/O',
  goals: [
    'Trace the read and write paths through VFS and the page cache',
    'Understand dirty pages, writeback, and why write() does not mean on-disk',
    'Compare buffered I/O, direct I/O, stdio buffering, and mmap',
    'Know how readahead and adaptive prefetch improve sequential reads',
  ],
  beats: [
    /* ── 1. read-path ── */
    { id: 'read-path', title: 'The read path',
      scene(s) {
        const ys = [40, 170, 300, 430];
        const names = [['User space', 'blue'], ['VFS', 'purple'], ['Page cache', 'green'], ['Block device', 'orange']];
        const layers = names.map(([n, c], i) => layer(s, 60, ys[i], 240, 80, n, c));
        const arrows = [1, 2, 3].map((i) => s.arrow(180, ys[i - 1] + 86, 180, ys[i] - 6, { color: C.muted, width: 3, visible: false }));
        const notes = [
          ['`read(fd, buf, n)` traps into the kernel', C.blue],
          ['fd → `struct file` → `f_op->read_iter`', C.purple],
          ['hit: copy to your buffer, no disk I/O', C.green],
          ['miss: read from disk, process sleeps', C.orange],
        ].map(([t, color], i) => s.text(t, { x: 340, y: ys[i] + 40, size: 24, color, anchor: [0, 0.5], visible: false }));
        return { layers, arrows, notes };
      },
      steps: [
        { say: 'Your program calls `read`{read} with a file descriptor, a buffer and a byte count. The `svc`{s v c} instruction traps into the kernel.',
          do: (s, o) => s.all(o.layers[0].box.fadeIn(), o.layers[0].label.fadeIn(), o.notes[0].fadeIn()) },
        { say: 'The VFS turns the descriptor into an open `struct file`{struct file} and calls that filesystem\'s `read_iter`{read iter} method.',
          do: (s, o) => s.all(o.arrows[0].fadeIn(), o.layers[1].box.fadeIn(), o.layers[1].label.fadeIn(), o.notes[1].fadeIn()) },
        { say: 'First it checks the page cache. If the page is already there, the kernel copies it straight into your buffer, with no disk I/O at all.',
          do: (s, o) => s.all(o.arrows[1].fadeIn(), o.layers[2].box.fadeIn(), o.layers[2].label.fadeIn(), o.notes[2].fadeIn()) },
        { say: 'On a miss, the kernel adds an empty page to the cache, submits a block I/O request, and puts the process to sleep. When the disk has filled the page, the copy to your buffer happens just as on a hit.',
          do: (s, o) => s.all(o.arrows[2].fadeIn(), o.layers[3].box.fadeIn(), o.layers[3].label.fadeIn(), o.notes[3].fadeIn()) },
      ],
    },

    /* ── 2. page-cache ── */
    { id: 'page-cache', title: 'The page cache',
      scene(s) {
        const inode = s.rect(60, 50, 260, 70, { fill: FILL.purple, color: C.purple, radius: 8 });
        const inodeL = s.text('inode (file X)', { x: 190, y: 85, size: 26, color: C.purple });
        const mapL = s.text('`i_mapping` → its `address_space`', { x: 360, y: 85, size: 24, color: C.purple, anchor: [0, 0.5] });
        const links = [], pages = [], pageLabels = [];
        for (let i = 0; i < 6; i++) {
          const px = 75 + i * 140;
          links.push(s.line(190, 124, px + 55, 196, { color: C.muted, width: 2, visible: false }));
          pages.push(s.rect(px, 200, 110, 70, { fill: FILL.green, color: C.green, radius: 6, visible: false }));
          pageLabels.push(s.text(`pg ${i}`, { x: px + 55, y: 235, size: 24, color: C.green, visible: false }));
        }
        const xaL = s.text('XArray keyed by page index: a few levels to any page', { x: 480, y: 330, size: 26, visible: false });
        const lruL = s.text('LRU lists: active → inactive → reclaimed', { x: 480, y: 400, size: 26, color: C.yellow, visible: false });
        const sizeL = s.text('Grows into free RAM, shrinks under memory pressure', { x: 480, y: 470, size: 26, color: C.teal, visible: false });
        return { inode, inodeL, mapL, links, pages, pageLabels, xaL, lruL, sizeL };
      },
      steps: [
        { say: 'Each file\'s inode points to an address space: the set of that file\'s pages currently held in RAM.',
          do: (s, o) => s.all(...o.links.map((l) => l.fadeIn()), ...o.pages.map((p) => p.fadeIn()), ...o.pageLabels.map((l) => l.fadeIn())) },
        { say: 'Those pages live in an XArray, a radix tree indexed by page offset in the file. Finding page four walks only a few tree levels, so lookups stay fast even for huge files.',
          do: async (s, o) => {
            await o.xaL.fadeIn();
            o.ring = s.ring(o.pages[4], { color: C.yellow });
            await o.ring;
          } },
        { say: 'Cached pages also sit on LRU lists. Pages that haven\'t been touched recently move from the active list to the inactive one, and inactive pages are reclaimed first.',
          do: (s, o) => s.all(o.ring?.fadeOut(), o.lruL.fadeIn()) },
        { say: 'The page cache is opportunistic. It grows into whatever RAM is free and shrinks only when memory is needed elsewhere.',
          do: (s, o) => o.sizeL.fadeIn() },
      ],
    },

    /* ── 3. write-path ── */
    { id: 'write-path', title: 'The write path',
      scene(s) {
        const code = s.code(
`write(fd, buf, 4096);
// 1. copy buf into a page-cache page
// 2. mark the page dirty
// 3. return to the caller
// 4. later: flusher threads write back
//    pages dirty for more than 30 s`,
          { lang: 'c', x: 480, y: 150, size: 22, anchor: [0.5, 0.5], visible: false });

        const axis = s.arrow(80, 430, 880, 430, { color: C.muted, width: 3, visible: false });
        const marks = [
          [200, 'page dirty in RAM', 't = 0', C.yellow],
          [460, '`write()` returns', 'microseconds', C.green],
          [740, 'written back to disk', 'about 30 s', C.orange],
        ].map(([x, top, bottom, color]) => ({
          dot: s.dot(x, 430, { color, visible: false }),
          top: s.text(top, { x, y: 390, size: 24, color, visible: false }),
          bottom: s.text(bottom, { x, y: 472, size: 24, color: C.muted, visible: false }),
        }));
        return { code, axis, marks };
      },
      steps: [
        { say: 'When you call `write`{write}, the kernel copies your data into a page in the page cache and marks that page dirty. It does not wait for the disk.',
          do: async (s, o) => {
            await o.code.write();
            o.code.highlightLines([2, 3]);
            const m = o.marks[0];
            await s.all(o.axis.fadeIn(), m.dot.fadeIn(), m.top.fadeIn(), m.bottom.fadeIn());
          } },
        { say: 'So `write`{write} returns within microseconds: the data has only moved from one place in RAM to another.',
          do: (s, o) => {
            o.code.highlightLines([4]);
            const m = o.marks[1];
            return s.all(m.dot.fadeIn(), m.top.fadeIn(), m.bottom.fadeIn());
          } },
        { say: 'Kernel flusher threads wake every five seconds and write back pages that have been dirty for more than thirty seconds, or sooner when too much memory is dirty.',
          do: (s, o) => {
            o.code.highlightLines([5, 6]);
            const m = o.marks[2];
            return s.all(m.dot.fadeIn(), m.top.fadeIn(), m.bottom.fadeIn());
          } },
      ],
    },

    /* ── 4. try-cache ── */
    { id: 'try-cache', kind: 'try', title: 'write() doesn\'t mean on disk',
      say: 'Your turn.',
      prompt: 'Your program calls `write(fd, data, len)` and it returns successfully. The power goes out one second later. Is the data on disk?',
      answer: { type: 'choice', value: 'probably-not' },
      choices: [
        { id: 'probably-not', label: 'Probably not: write() only copied it into the page cache', why: 'Right. Without fsync(), the data sits in dirty pages in RAM, and writeback normally starts about 30 seconds later. A power cut loses it.' },
        { id: 'yes-always', label: 'Yes: a successful write() means the data reached the disk', why: 'No. Buffered write() returns as soon as the data is in the page cache; reaching the disk happens later, during writeback.' },
        { id: 'depends-fs', label: 'Only if the filesystem is ext4', why: 'ext4, XFS and Btrfs all buffer writes in the page cache. None of them makes write() durable on return without fsync() or O_SYNC.' },
      ],
      hint: 'Think about what `fsync` is for.',
      solution: [
        '`write` only copies the data into the page cache and marks those pages dirty.',
        'To make it durable, call `fsync` (or `fdatasync`, which skips metadata such as timestamps). It blocks until the dirty pages are written and the drive has flushed its own cache.',
      ],
    },

    /* ── 5. readahead ── */
    { id: 'readahead', title: 'Readahead and prefetch',
      scene(s) {
        const fillOf = (i) => (i < RA_REQ ? 'blue' : i < RA_W0 ? 'yellow' : 'teal');
        const outlines = [], fills = [], nums = [];
        for (let i = 0; i < RA_N; i++) {
          const x = RA_X0 + i * RA_STEP;
          outlines.push(s.rect(x, RA_Y, RA_BW, RA_H, { color: C.muted, width: 2, dash: true, radius: 4 }));
          fills.push(s.rect(x, RA_Y, RA_BW, RA_H, { fill: FILL[fillOf(i)], color: C[fillOf(i)], radius: 4, visible: false }));
          nums.push(s.text(String(i), { x: raCx(i), y: RA_Y + RA_H / 2, size: 24, color: C.muted }));
        }
        const spanX = (a, b) => (raCx(a) + raCx(b)) / 2;
        const reqL = s.text(`read() pages 0–${RA_REQ - 1}`, { x: spanX(0, RA_REQ - 1), y: 165, size: 24, color: C.blue, visible: false });
        const raL = s.text(`readahead ${RA_REQ}–${RA_W0 - 1}`, { x: spanX(RA_REQ, RA_W0 - 1), y: 165, size: 24, color: C.yellow, visible: false });
        const nextL = s.text(`next window ${RA_W0}–${RA_W0 + RA_W1 - 1} →`, { x: spanX(RA_W0, RA_N - 1), y: 165, size: 24, color: C.teal, visible: false });
        const markL = s.text('↑ `PG_readahead`', { x: raCx(RA_MARK) - 8, y: 300, size: 24, color: C.yellow, anchor: [0, 0.5], visible: false });
        s.text('Pages drawn as 4 KB (Pi 5: 16 KB pages, so 128 KB = 8 pages)', { x: 480, y: 110, size: 24, color: C.muted });
        const growL = s.text(`Window ${RA_SIZES.join(' → ')} pages, up to \`read_ahead_kb\` (${RA_MAX * 4} KB)`, {
          x: 480, y: 390, size: 26, color: C.teal, visible: false });
        const randL = s.text('Random reads: only the requested pages, no readahead', {
          x: 480, y: 460, size: 26, color: C.red, visible: false });
        return { outlines, fills, nums, reqL, raL, nextL, markL, growL, randL };
      },
      steps: [
        { say: 'The app reads the first four pages of a file. Starting at offset zero looks like the beginning of a sequential read.',
          do: (s, o) => s.all(o.reqL.fadeIn(), ...o.fills.slice(0, RA_REQ).map((b) => b.fadeIn())) },
        { say: 'So the kernel reads ahead: one I/O fetches pages four through seven too, before anyone asks. It tags page four with a readahead marker.',
          do: (s, o) => s.all(o.raL.fadeIn(), o.markL.fadeIn(), ...o.fills.slice(RA_REQ, RA_W0).map((b) => b.fadeIn())) },
        { say: 'When the app reaches the marked page, it is still reading sequentially. The kernel starts the next window in the background, twice as big: pages eight through twenty-three.',
          do: (s, o) => s.all(o.nextL.fadeIn(), ...o.fills.slice(RA_W0).map((b) => b.fadeIn())) },
        { say: 'Each window grows like this, with 4 kilobyte pages, from eight pages to sixteen to thirty-two, until it reaches the device\'s readahead limit, a hundred twenty-eight kilobytes by default.',
          do: (s, o) => o.growL.fadeIn() },
        { say: 'If the reads jump around instead, the kernel fetches only the pages that were asked for, so it never wastes I/O on data nobody will read.',
          do: (s, o) => o.randL.fadeIn() },
      ],
    },

    /* ── interlude ── */

    /* ── 6. direct-io ── */
    { id: 'direct-io', title: 'Direct I/O with O_DIRECT',
      scene(s) {
        const panel = (x, title, path, pro, con, color, visible) => ({
          box: s.rect(x, 40, 390, 200, { fill: FILL[color], color: C[color], radius: 10, visible }),
          title: s.text(title, { x: x + 195, y: 75, size: 28, color: C[color], visible }),
          path: s.text(path, { x: x + 195, y: 122, size: 24, color: C.muted, visible }),
          pro: s.text(pro, { x: x + 195, y: 165, size: 24, color: C.green, visible }),
          con: s.text(con, { x: x + 195, y: 208, size: 24, color: C.red, visible: false }),
        });
        const buf = panel(60, 'Buffered I/O', 'app → page cache → disk', '✓ readahead, shared cache', '✗ copies through the cache', 'blue', false);
        const dir = panel(510, 'Direct I/O', 'app ⇄ disk by DMA', '✓ no second copy in RAM', '✗ aligned I/O, no readahead', 'orange', false);

        const code = s.code(
`void *buf;
posix_memalign(&buf, 4096, 1 << 20);  // aligned
int fd = open("db.dat", O_RDONLY | O_DIRECT);
read(fd, buf, 1 << 20);  // DMA: disk → buf`,
          { lang: 'c', x: 480, y: 330, size: 22, anchor: [0.5, 0.5], visible: false });

        const whyL = s.text('Databases with their own buffer pool use O_DIRECT', { x: 480, y: 455, size: 26, color: C.yellow, visible: false });
        const trapL = s.text('No cache: rereads and small reads go to disk every time', { x: 480, y: 515, size: 26, color: C.red, visible: false });
        return { buf, dir, code, whyL, trapL };
      },
      steps: [
        { say: 'Normal buffered I/O goes through the page cache. You get readahead, write coalescing, and one cached copy shared by every process. The cost is an extra copy between the cache and your buffer.',
          do: (s, o) => s.all(o.buf.box.fadeIn(), o.buf.title.fadeIn(), o.buf.path.fadeIn(), o.buf.pro.fadeIn(), o.buf.con.fadeIn()) },
        { say: 'Opening a file with `O_DIRECT`{O direct} skips the page cache. The device moves the data by DMA straight between the disk and your buffer.',
          do: (s, o) => s.all(o.dir.box.fadeIn(), o.dir.title.fadeIn(), o.dir.path.fadeIn(), o.dir.pro.fadeIn()) },
        { say: 'The catch: the buffer address, the file offset and the length must all be multiples of the device\'s logical block size, often 512 bytes. Aligning to 4096 is the safe choice. And there is no readahead.',
          do: (s, o) => s.all(o.code.write(), o.dir.con.fadeIn()) },
        { say: 'Databases such as MySQL\'s InnoDB and Oracle use `O_DIRECT`{O direct}: they keep their own buffer pool, so the page cache would only hold a second copy of the same data.',
          do: (s, o) => o.whyL.fadeIn() },
        { say: 'Here\'s the trap: `O_DIRECT`{O direct} is not a speedup by default. With no cache, every reread and every small read goes to the disk, so most programs get slower.',
          do: (s, o) => o.trapL.fadeIn() },
      ],
    },

    /* ── 7. blanks-io ── */
    { id: 'blanks-io', kind: 'blanks', title: 'Page cache and writeback',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about Linux I/O.',
      lines: [
        ['\\text{The }', { id: 'b1', answer: { type: 'text', accept: ['page cache', 'pagecache', 'page-cache'] }, width: 6, hint: 'It holds file pages in RAM, keyed by inode and offset.' }, '\\text{ caches file data in memory.}'],
        ['\\text{Dirty pages are written to disk by the kernel\'s }', { id: 'b2', answer: { type: 'text', accept: ['writeback', 'flusher', 'flush', 'kworker'] }, width: 6, hint: 'The name of the process of writing dirty pages back.' }, '\\text{ threads.}'],
        ['\\text{O\\_DIRECT bypasses the }', { id: 'b3', answer: { type: 'text', accept: ['page cache', 'pagecache', 'page-cache'] }, width: 6, hint: 'The same layer as the first blank.' }, '\\text{.}'],
      ],
      solution: [
        'The **page cache** keeps file data in RAM, keyed by inode and page offset.',
        'A modified page is **dirty**; the kernel\'s **writeback** (flusher) threads, which show up as `kworker` threads, write it to disk later.',
        '`O_DIRECT` bypasses the **page cache**. To guarantee data is on disk, call `fsync` (or `fdatasync`) after `write`.',
      ],
    },

    /* ── 8. stdio-buffering ── */
    { id: 'stdio-buffering', title: 'Stdio buffering levels',
      scene(s) {
        const header = s.text('C stdio buffering modes (`setvbuf`)', { x: 480, y: 50, size: 28, color: C.blue });
        const mode = (x, name, rule, def, color) => ({
          box: s.rect(x, 90, 270, 160, { fill: FILL[color], color: C[color], radius: 8, visible: false }),
          name: s.text(name, { x: x + 135, y: 125, size: 28, color: C[color], visible: false }),
          rule: s.text(rule, { x: x + 135, y: 180, size: 24, color: C.ink, visible: false }),
          def: s.text(def, { x: x + 135, y: 220, size: 24, color: C.muted, visible: false }),
        });
        const modes = [
          mode(60, '_IOFBF', 'flush when full', 'default: files, pipes', 'green'),
          mode(345, '_IOLBF', 'flush on newline', 'default: terminals', 'yellow'),
          mode(630, '_IONBF', 'write() per call', 'default: stderr', 'red'),
        ];
        const code = s.code(
`// stdout redirected to a file or a pipe?
// Now it is fully buffered: output shows up late.
setvbuf(stdout, NULL, _IOLBF, 0);  // before any output`,
          { lang: 'c', x: 480, y: 340, size: 22, anchor: [0.5, 0.5], visible: false });
        const note = s.text('stdio buffers live in your process\'s memory', { x: 480, y: 450, size: 26, color: C.teal, visible: false });
        const note2 = s.text('`fflush()` → `write()` → page cache → disk, later', { x: 480, y: 500, size: 26, color: C.muted, visible: false });
        return { header, modes, code, note, note2 };
      },
      steps: [
        { say: 'The C library buffers `FILE`{file} streams itself, in one of three modes that you can pick with `setvbuf`{set v buf}.',
          do: (s, o) => s.all(...o.modes.flatMap((m) => [m.box.fadeIn(), m.name.fadeIn()])) },
        { say: 'Full buffering calls `write`{write} only when the buffer fills. It is the default when stdout goes to a file.',
          do: (s, o) => s.all(o.modes[0].rule.fadeIn(), o.modes[0].def.fadeIn()) },
        { say: 'Line buffering flushes at every newline. It is the default when stdout is a terminal.',
          do: (s, o) => s.all(o.modes[1].rule.fadeIn(), o.modes[1].def.fadeIn()) },
        { say: 'Unbuffered means every `fprintf`{f print f} or `fwrite`{f write} becomes a `write`{write} system call right away. `stderr`{standard error} works this way, so error messages are never stuck in a buffer.',
          do: (s, o) => s.all(o.modes[2].rule.fadeIn(), o.modes[2].def.fadeIn()) },
        { say: 'Here\'s the trap: pipe a program\'s output, and stdout switches from line buffering to full buffering, so output appears late, in big chunks. Calling `setvbuf`{set v buf} before the first output, or `fflush`{f flush}, fixes it.',
          do: (s, o) => o.code.write() },
        { say: 'Keep the two layers apart: stdio buffers live in your process\'s memory. Only a flush hands the bytes to the kernel, where they land in the page cache.',
          do: (s, o) => s.all(o.note.fadeIn(), o.note2.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 9. mmap-io ── */
    { id: 'mmap-io', title: 'Memory-mapped I/O',
      scene(s) {
        const code = s.code(
`int fd = open("data.bin", O_RDWR);
char *p = mmap(NULL, len,
    PROT_READ | PROT_WRITE,
    MAP_SHARED, fd, 0);
p[42] = 'X';  // a store into
              // the cached page
msync(p, len, MS_SYNC);
munmap(p, len);`,
          { lang: 'c', x: 60, y: 270, size: 22, anchor: [0, 0.5], visible: false });

        const stack = [
          layer(s, 580, 60, 320, 60, 'virtual address p', 'blue'),
          layer(s, 580, 170, 320, 60, 'page-cache page', 'green'),
          layer(s, 580, 280, 320, 60, 'file on disk', 'orange'),
        ];
        const arrows = [s.arrow(740, 126, 740, 164, { color: C.muted, width: 3, visible: false }),
          s.arrow(740, 236, 740, 274, { color: C.muted, width: 3, visible: false })];

        const proL = s.text('✓ No read()/write() copy: loads and stores hit the cache', { x: 480, y: 465, size: 26, color: C.green, visible: false });
        const conL = s.text('✗ Touching a page past a truncated end raises SIGBUS', { x: 480, y: 520, size: 26, color: C.red, visible: false });
        return { code, stack, arrows, proL, conL };
      },
      steps: [
        { say: '`mmap`{m map} maps a file into your address space. With `MAP_SHARED`{map shared}, file data becomes memory you read and write with ordinary pointers.',
          do: (s, o) => o.code.write() },
        { say: 'Your virtual address is mapped onto the page-cache page itself. A store like this one changes the cached page directly, and writeback, or `msync`{m sync}, carries it to the file.',
          do: (s, o) => {
            o.code.highlightLines([5, 6]);
            return s.all(...o.stack.flatMap((l) => [l.box.fadeIn(), l.label.fadeIn()]), ...o.arrows.map((a) => a.fadeIn()));
          } },
        { say: 'The advantage: no copy between the cache and a buffer, which pays off for random access in large files. LMDB and Lucene read their data this way.',
          do: (s, o) => { o.code.clearHighlights(); return o.proL.fadeIn(); } },
        { say: 'The downside: errors arrive as signals. If the file is truncated under you, touching a page past the new end raises `SIGBUS`{sig bus}, and there is no return value to check.',
          do: (s, o) => o.conL.fadeIn() },
      ],
    },

    /* ── 10. workout-io ── */
    { id: 'workout-io', kind: 'workout', title: 'Trace page cache state',
      say: 'Work it out.',
      prompt: 'Run these commands in order and predict what `fincore testfile` reports each time (resident size and pages, with 4 KB pages):\n\n1. `dd if=/dev/urandom of=testfile bs=1M count=10`, then `fincore testfile`\n2. `sync`, then `echo 3 | sudo tee /proc/sys/vm/drop_caches`, then `fincore testfile`\n3. `cat testfile > /dev/null`, then `fincore testfile`\n\nWhat changed each time, and why?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        '`fincore` reports how much of a file is resident in the page cache.',
        '`drop_caches` evicts only clean pages. That is what the `sync` before it is for.',
        'A sequential `cat` goes through the page cache, with readahead.',
      ],
      solution: [
        'After `dd`: all 10 MB resident, 2560 pages. The writes went into the page cache, and those pages stay cached. On a Pi 5 with 16 KB pages, fincore shows 640 pages for the same 10 MB.',
        'After `sync` and `drop_caches`: 0 pages. `sync` wrote the dirty pages back, so they were clean, and `drop_caches` evicted every clean page.',
        'After `cat`: all 2560 pages resident again. The sequential read pulled the file back into the cache, mostly through readahead.',
        'The page cache is transparent: the same file is in RAM or not depending on recent access, and programs see the same data either way.',
      ],
      rubric: [
        'Gives the resident amount after each step: all of it, none, all of it.',
        'Explains why `sync` must come before `drop_caches`.',
        'Says that `cat` refills the cache through normal buffered reads with readahead.',
      ],
    },

    /* ── 11. explain-cache ── */
    { id: 'explain-cache', kind: 'explain', title: 'Page cache tradeoffs',
      say: 'Explain it back.',
      prompt: 'Why does Linux buffer writes in the page cache instead of writing directly to disk? What are the risks?',
      points: [
        'Buffering lets write() return immediately, so the application is not blocked waiting for slow disk I/O.',
        'The kernel can coalesce many small writes into fewer, larger disk writes, which raises throughput.',
        'Later reads of the same data are served from RAM without touching the disk.',
        'The risk: data in dirty pages is lost on power failure. Applications that need durability must call fsync() or fdatasync().',
        'Under heavy writes, dirty pages pile up faster than writeback can flush them; the kernel then throttles the writers, causing latency spikes.',
      ],
    },
  ],
};
