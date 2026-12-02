import { C, FILL } from '../../lectern/src/core/stage.js';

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
        const user = s.rect(80, 40, 200, 70, { fill: FILL.blue, radius: 8 });
        const userL = s.text('Userspace', { x: 180, y: 75, size: 22, color: C.blue });
        const vfs = s.rect(80, 160, 200, 70, { fill: FILL.purple, radius: 8, visible: false });
        const vfsL = s.text('VFS', { x: 180, y: 195, size: 22, color: C.purple, visible: false });
        const cache = s.rect(80, 280, 200, 70, { fill: FILL.green, radius: 8, visible: false });
        const cacheL = s.text('Page Cache', { x: 180, y: 315, size: 22, color: C.green, visible: false });
        const disk = s.rect(80, 400, 200, 70, { fill: FILL.orange, radius: 8, visible: false });
        const diskL = s.text('Block Device', { x: 180, y: 435, size: 22, color: C.orange, visible: false });

        const arrow1 = s.text('→ read(fd, buf, n)', { x: 340, y: 115, size: 18, color: C.muted, visible: false });
        const arrow2 = s.text('→ file_operations.read_iter', { x: 340, y: 230, size: 18, color: C.muted, visible: false });
        const hitL = s.text('Cache hit → copy to user', { x: 340, y: 315, size: 18, color: C.green, visible: false });
        const missL = s.text('Cache miss → submit block I/O', { x: 340, y: 435, size: 18, color: C.orange, visible: false });
        return { user, userL, vfs, vfsL, cache, cacheL, disk, diskL, arrow1, arrow2, hitL, missL };
      },
      steps: [
        { say: 'A `read`{read} system call starts in userspace. The kernel copies the file descriptor and buffer pointer from user code.',
          do: (s, o) => s.all(o.user.fadeIn(), o.userL.fadeIn(), o.arrow1.fadeIn()) },
        { say: 'The VFS layer looks up the inode and calls the filesystem\'s `read_iter`{read iter} method.',
          do: (s, o) => s.all(o.vfs.fadeIn(), o.vfsL.fadeIn(), o.arrow2.fadeIn()) },
        { say: 'The filesystem checks the page cache first. If the page is already resident, the data is copied straight to user memory — no disk I/O at all.',
          do: (s, o) => s.all(o.cache.fadeIn(), o.cacheL.fadeIn(), o.hitL.fadeIn()) },
        { say: 'On a cache miss, the kernel submits a block I/O request and the process sleeps until the page arrives from disk.',
          do: (s, o) => s.all(o.disk.fadeIn(), o.diskL.fadeIn(), o.missL.fadeIn()) },
      ],
    },

    /* ── 2. page-cache ── */
    { id: 'page-cache', title: 'The page cache',
      scene(s) {
        const inode = s.rect(60, 60, 180, 60, { fill: FILL.purple, radius: 8 });
        const inodeL = s.text('inode (file X)', { x: 150, y: 90, size: 20, color: C.purple });
        const pages = [];
        for (let i = 0; i < 6; i++) {
          const px = 100 + i * 130;
          pages.push(s.rect(px, 180, 110, 60, { fill: FILL.green, radius: 6, visible: false }));
        }
        const pageLabels = pages.map((_, i) =>
          s.text(`pg ${i}`, { x: 155 + i * 130, y: 210, size: 16, color: C.green, visible: false })
        );
        const xaL = s.text('XArray (radix tree) keyed by page offset', {
          x: 480, y: 290, size: 20, color: C.muted, visible: false });
        const lruL = s.text('LRU lists: active → inactive → reclaim', {
          x: 480, y: 340, size: 20, color: C.yellow, visible: false });
        const sizeL = s.text('Can grow to fill free RAM', {
          x: 480, y: 390, size: 20, color: C.teal, visible: false });
        return { inode, inodeL, pages, pageLabels, xaL, lruL, sizeL };
      },
      steps: [
        { say: 'Every open file\'s inode owns a collection of cached pages called an address space.',
          do: (s, o) => s.all(o.inode.fadeIn(), o.inodeL.fadeIn()) },
        { say: 'Pages are stored in an XArray — a radix tree keyed by file offset. Looking up page 4 is $O(1)${order one} in practice.',
          do: (s, o) => s.all(...o.pages.map(p => p.fadeIn()), ...o.pageLabels.map(l => l.fadeIn()), o.xaL.fadeIn()) },
        { say: 'The kernel maintains LRU lists — active and inactive. Pages that have not been touched recently migrate from active to inactive, and eventually get reclaimed under memory pressure.',
          do: (s, o) => o.lruL.fadeIn() },
        { say: 'The page cache is opportunistic — it grows to fill all free RAM and shrinks only when memory is needed elsewhere.',
          do: (s, o) => o.sizeL.fadeIn() },
      ],
    },

    /* ── 3. write-path ── */
    { id: 'write-path', title: 'The write path',
      scene(s) {
        const code = s.code(
`write(fd, buf, 4096);
// 1. copy buf → page cache page
// 2. mark page DIRTY
// 3. return to userspace immediately
// 4. kernel writeback thread flushes
//    dirty pages later (default ~30 s)`,
          { lang: 'c', x: 480, y: 200, size: 18, anchor: [0.5, 0.5], visible: false });

        const timeline = s.rect(100, 400, 760, 50, { fill: FILL.muted, radius: 8, visible: false });
        const writeL = s.text('write() returns', { x: 200, y: 425, size: 16, color: C.green, visible: false });
        const dirtyL = s.text('page dirty', { x: 420, y: 425, size: 16, color: C.yellow, visible: false });
        const flushL = s.text('writeback → disk', { x: 680, y: 425, size: 16, color: C.orange, visible: false });
        return { code, timeline, writeL, dirtyL, flushL };
      },
      steps: [
        { say: 'When you call `write`{write}, the kernel copies your data into the page cache and marks the page dirty. It does not wait for disk.',
          do: (s, o) => o.code.write() },
        { say: '`write`{write} returns almost instantly because the data only moved to RAM.',
          do: (s, o) => s.all(o.timeline.fadeIn(), o.writeL.fadeIn(), o.dirtyL.fadeIn()) },
        { say: 'A background kernel thread called `writeback`{writeback} flushes dirty pages to disk roughly every 30 seconds, or sooner if memory runs low.',
          do: (s, o) => o.flushL.fadeIn() },
      ],
    },

    /* ── 4. try-cache ── */
    { id: 'try-cache', kind: 'try', title: 'write() doesn\'t mean on disk',
      say: 'Your turn.',
      prompt: 'Your program calls `write(fd, data, len)`{write} and it returns successfully. The power goes out one second later. Is the data on disk?',
      answer: { type: 'choice', value: 'probably-not' },
      choices: [
        { id: 'probably-not', label: 'Probably not — write() only copied to the page cache', why: 'Correct — without fsync(), the data sits in RAM and may be lost on power failure.' },
        { id: 'yes-always', label: 'Yes — write() guarantees data reaches disk', why: 'No — write() is buffered by default; it returns as soon as data is in the page cache.' },
        { id: 'depends-fs', label: 'Only if the filesystem is ext4', why: 'All major Linux filesystems use the page cache. Without fsync(), none guarantee durability on write() return.' },
      ],
      hint: 'Think about what `fsync`{f sync} is for.',
      solution: ['`write`{write} only copies data to the page cache in RAM. To guarantee the data reaches disk, you must call `fsync`{f sync} or `fdatasync`{f data sync}, which block until the writeback is complete.'],
    },

    /* ── 5. readahead ── */
    { id: 'readahead', title: 'Readahead and prefetch',
      scene(s) {
        const blocks = [];
        for (let i = 0; i < 12; i++) {
          blocks.push(s.rect(60 + i * 72, 120, 64, 50, {
            fill: i < 4 ? FILL.green : FILL.muted, radius: 4, visible: false,
          }));
        }
        const blockLabels = blocks.map((_, i) =>
          s.text(`${i}`, { x: 92 + i * 72, y: 145, size: 14, color: i < 4 ? C.green : C.muted, visible: false })
        );
        const reqL = s.text('app reads pages 0–3', { x: 250, y: 90, size: 20, color: C.blue, visible: false });
        const raL = s.text('kernel prefetches 4–11 in background', { x: 550, y: 90, size: 20, color: C.yellow, visible: false });
        const adaptL = s.text('Adaptive: window grows from 128 KB up to 2 MB on sustained sequential reads', {
          x: 480, y: 240, size: 18, color: C.teal, visible: false });
        const randL = s.text('Random access → readahead disabled (thrashing waste)', {
          x: 480, y: 290, size: 18, color: C.red, visible: false });
        return { blocks, blockLabels, reqL, raL, adaptL, randL };
      },
      steps: [
        { say: 'When the kernel detects a sequential read pattern, it starts reading ahead — fetching pages the app hasn\'t asked for yet.',
          do: (s, o) => s.all(o.reqL.fadeIn(), ...o.blocks.slice(0, 4).map(b => b.fadeIn()), ...o.blockLabels.slice(0, 4).map(l => l.fadeIn())) },
        { say: 'While the app processes pages zero through three, the kernel issues I/O for pages four through eleven in the background.',
          do: (s, o) => s.all(o.raL.fadeIn(), ...o.blocks.slice(4).map(b => b.fadeIn()), ...o.blockLabels.slice(4).map(l => l.fadeIn())) },
        { say: 'The readahead window is adaptive. It starts small and doubles on sustained sequential access, up to about two megabytes.',
          do: (s, o) => o.adaptL.fadeIn() },
        { say: 'If the access pattern turns random, the kernel disables readahead to avoid wasting I/O bandwidth.',
          do: (s, o) => o.randL.fadeIn() },
      ],
    },

    /* ── interlude ── */

    /* ── 6. direct-io ── */
    { id: 'direct-io', title: 'Direct I/O with O_DIRECT',
      scene(s) {
        const buffered = s.rect(80, 80, 360, 200, { fill: FILL.blue, radius: 10 });
        const bufL = s.text('Buffered I/O', { x: 260, y: 110, size: 24, color: C.blue });
        const bufPath = s.text('app → page cache → disk', { x: 260, y: 160, size: 18, color: C.muted });
        const bufPro = s.text('✓ readahead, caching, coalescing', { x: 260, y: 200, size: 16, color: C.green });

        const direct = s.rect(520, 80, 360, 200, { fill: FILL.orange, radius: 10, visible: false });
        const dirL = s.text('Direct I/O', { x: 700, y: 110, size: 24, color: C.orange, visible: false });
        const dirPath = s.text('app → disk (bypass cache)', { x: 700, y: 160, size: 18, color: C.muted, visible: false });
        const dirPro = s.text('✓ no double-buffering, DMA to user buf', { x: 700, y: 200, size: 16, color: C.green, visible: false });

        const code = s.code(
`int fd = open("data", O_RDWR | O_DIRECT);
// buffer must be aligned to 512 or 4096
posix_memalign(&buf, 4096, size);
read(fd, buf, size);`,
          { lang: 'c', x: 480, y: 420, size: 17, anchor: [0.5, 0.5], visible: false });

        const whyL = s.text('Databases prefer O_DIRECT — they manage their own cache', {
          x: 480, y: 540, size: 18, color: C.yellow, visible: false });
        return { buffered, bufL, bufPath, bufPro, direct, dirL, dirPath, dirPro, code, whyL };
      },
      steps: [
        { say: 'Normal buffered I/O routes everything through the page cache. This gives you readahead, write coalescing, and sharing between processes.',
          do: (s, o) => s.all(o.buffered.fadeIn(), o.bufL.fadeIn(), o.bufPath.fadeIn(), o.bufPro.fadeIn()) },
        { say: 'Opening a file with `O_DIRECT`{O DIRECT} bypasses the page cache entirely. Data moves straight between user memory and the disk via DMA.',
          do: (s, o) => s.all(o.direct.fadeIn(), o.dirL.fadeIn(), o.dirPath.fadeIn(), o.dirPro.fadeIn()) },
        { say: 'The catch: your buffer must be memory-aligned, typically to 4096 bytes. And you lose readahead.',
          do: (s, o) => o.code.write() },
        { say: 'Databases like PostgreSQL and MySQL use `O_DIRECT`{O DIRECT} because they already maintain their own buffer pool — the page cache would just waste RAM with a duplicate copy.',
          do: (s, o) => o.whyL.fadeIn() },
      ],
    },

    /* ── 7. blanks-io ── */
    { id: 'blanks-io', kind: 'blanks', title: 'Page cache and writeback',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about Linux I/O.',
      lines: [
      ["The ", { id: "b1", answer: { type: "text", value: "page cache", accept: ["page cache"] }, width: 6 }, " caches file data in memory."],
      ["Dirty pages are written to disk by the ", { id: "b2", answer: { type: "text", value: "writeback", accept: ["writeback","pdflush","kworker"] }, width: 6 }, " daemon."],
      ["O_DIRECT bypasses the ", { id: "b3", answer: { type: "text", value: "page cache", accept: ["page cache"] }, width: 6 }, "."],
    ],
      solution: [
        'The **page cache** caches file data in RAM, keyed by inode and page offset.',
        'A modified page is called a **dirty** page and will be flushed by the **writeback** (or `kworker`{k worker}) thread.',
        'To guarantee data is on disk, call `fsync`{f sync} (or `fdatasync`{f data sync}) after `write`{write}.',
      ],
    },

    /* ── 8. stdio-buffering ── */
    { id: 'stdio-buffering', title: 'Stdio buffering levels',
      scene(s) {
        const header = s.text('C stdio buffering (setvbuf)', { x: 480, y: 50, size: 26, color: C.blue });

        const full = s.rect(60, 100, 270, 140, { fill: FILL.green, radius: 8, visible: false });
        const fullL = s.text('_IOFBF', { x: 195, y: 130, size: 22, color: C.green, visible: false });
        const fullD = s.text('Flush when buffer full\nDefault for files', { x: 195, y: 175, size: 15, color: C.muted, visible: false });

        const line = s.rect(345, 100, 270, 140, { fill: FILL.yellow, radius: 8, visible: false });
        const lineL = s.text('_IOLBF', { x: 480, y: 130, size: 22, color: C.yellow, visible: false });
        const lineD = s.text('Flush on newline\nDefault for terminals', { x: 480, y: 175, size: 15, color: C.muted, visible: false });

        const none = s.rect(630, 100, 270, 140, { fill: FILL.red, radius: 8, visible: false });
        const noneL = s.text('_IONBF', { x: 765, y: 130, size: 22, color: C.red, visible: false });
        const noneD = s.text('Every write → syscall\nDefault for stderr', { x: 765, y: 175, size: 15, color: C.muted, visible: false });

        const code = s.code(
`// Redirect stdout to a file?
// Buffering switches from line to full.
// That's why piped output looks "delayed".
setvbuf(stdout, NULL, _IOLBF, 0);`,
          { lang: 'c', x: 480, y: 380, size: 18, anchor: [0.5, 0.5], visible: false });

        const note = s.text('Stdio buffers are in userspace — separate from the kernel page cache', {
          x: 480, y: 510, size: 18, color: C.teal, visible: false });

        return { header, full, fullL, fullD, line, lineL, lineD, none, noneL, noneD, code, note };
      },
      steps: [
        { say: 'C stdio has three buffering modes, controlled by `setvbuf`{set v buf}.',
          do: (s, o) => o.header.fadeIn() },
        { say: 'Full buffering flushes when the internal buffer fills. This is the default when stdout writes to a file.',
          do: (s, o) => s.all(o.full.fadeIn(), o.fullL.fadeIn(), o.fullD.fadeIn()) },
        { say: 'Line buffering flushes on each newline. This is the default when stdout is connected to a terminal.',
          do: (s, o) => s.all(o.line.fadeIn(), o.lineL.fadeIn(), o.lineD.fadeIn()) },
        { say: 'Unbuffered means every `fprintf`{f print f} or `fwrite`{f write} immediately invokes a `write`{write} syscall. `stderr`{standard error} uses this by default.',
          do: (s, o) => s.all(o.none.fadeIn(), o.noneL.fadeIn(), o.noneD.fadeIn()) },
        { say: 'A common surprise: when you pipe a program, stdout switches from line-buffered to fully-buffered. Output appears delayed. You can force line buffering with `setvbuf`{set v buf}.',
          do: (s, o) => o.code.write() },
        { say: 'Remember: stdio buffers live in userspace. They are a separate layer on top of the kernel\'s page cache.',
          do: (s, o) => o.note.fadeIn() },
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

p[42] = 'X';   // writes to page cache
// no read() or write() needed
msync(p, len, MS_SYNC); // flush to disk
munmap(p, len);`,
          { lang: 'c', x: 320, y: 300, size: 17, anchor: [0.5, 0.5], visible: false });

        const diag = s.rect(640, 100, 280, 140, { fill: FILL.purple, radius: 8, visible: false });
        const diagL = s.text('Virtual address\n→ page cache page\n→ file on disk', {
          x: 780, y: 170, size: 17, color: C.purple, visible: false });

        const proL = s.text('✓ No copy: access file data like memory', {
          x: 780, y: 310, size: 16, color: C.green, visible: false });
        const conL = s.text('✗ SIGBUS on truncation; tricky error handling', {
          x: 780, y: 350, size: 16, color: C.red, visible: false });

        return { code, diag, diagL, proL, conL };
      },
      steps: [
        { say: '`mmap`{m map} maps a file directly into your address space. File data becomes memory you can read and write with ordinary pointer operations.',
          do: (s, o) => o.code.write() },
        { say: 'Under the hood, your virtual address maps straight to a page cache page. There is no extra copy — load and store instructions go directly to the cached data.',
          do: (s, o) => s.all(o.diag.fadeIn(), o.diagL.fadeIn()) },
        { say: 'The advantage: zero-copy access is fast, especially for random reads in large files. Databases and search engines use this heavily.',
          do: (s, o) => o.proL.fadeIn() },
        { say: 'The downside: if another process truncates the file, you get a `SIGBUS`{sig bus}. And error handling is harder — there is no return value to check on each access.',
          do: (s, o) => o.conL.fadeIn() },
      ],
    },

    /* ── 10. workout-io ── */
    { id: 'workout-io', kind: 'workout', title: 'Trace page cache state',
    say: 'Work it out.',
      prompt: 'Create a 10 MB file with `dd if=/dev/urandom of=testfile bs=1M count=10`. Then run:\n```\nfincore testfile\n```\nDrop the cache with `echo 3 | sudo tee /proc/sys/vm/drop_caches`, then run `fincore` again. Read the file with `cat testfile > /dev/null` and check `fincore` a third time. What changed each time?',
      answer: { type: 'proof' },
      hints: [
        '`fincore`{fin core} shows how many pages of a file are resident in the page cache.',
        'After drop_caches, the resident count should be zero.',
        'After cat reads the file, all pages should be back in the cache.',
      ],
      solution: [
        'After `dd`, `fincore` shows all 10 MB resident — the pages are still warm from writing.',
        'After `drop_caches`, resident pages drop to zero — the kernel evicted everything.',
        'After `cat`, all pages are resident again — the sequential read brought them back through readahead.',
        'This demonstrates that the page cache is transparent: the same file data lives in RAM or not, depending on recent access patterns.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 11. explain-cache ── */
    { id: 'explain-cache', kind: 'explain', title: 'Page cache tradeoffs',
    say: 'Explain it back.',
      prompt: 'Why does Linux buffer writes in the page cache instead of writing directly to disk? What are the risks?',
      points: [
        'Buffering lets write() return immediately, so the application is not blocked waiting for slow disk I/O.',
        'The kernel can coalesce many small writes into fewer large sequential disk writes, dramatically improving throughput.',
        'Multiple reads of the same data are served from RAM without touching the disk at all.',
        'The risk: data sitting in dirty pages is lost on power failure. Applications needing durability must call fsync() explicitly.',
        'Under heavy write loads, dirty pages can accumulate faster than writeback can flush them, causing latency spikes when the kernel throttles writers.',
      ],
    },
  ],
};
