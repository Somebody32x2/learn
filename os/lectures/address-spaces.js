/**
 * Lecture · Address spaces and shared memory (os/PLAN.md).
 * Process address space layout, VMAs, mmap, COW, shared memory.
 * References: LKD 15, LPI 49–50; kernel 6.12.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5] };

const recapItem = (s, str, y, color = C.ink) =>
  s.text(str, { x: 80, y, size: 30, anchor: [0, 0.5], width: 820, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'address-spaces',
  title: 'Address spaces and shared memory',
  goals: [
    'Know the layout of a Linux process address space: text, data, BSS, heap, mmap region, stack',
    'Understand VMAs and the maple tree that organises them',
    'Use mmap for file-backed and anonymous mappings',
    'Explain copy-on-write at the page level',
    'Use POSIX shared memory to share pages between processes',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'address-layout',
      title: 'Address space layout',
      scene(s) {
        // Vertical stack: bottom-to-top address space shown top-to-bottom on screen
        const bx = 320; const bw = 320;
        const regions = [
          { label: 'text (code)',   color: C.blue,   note: 'r-x' },
          { label: 'data',         color: C.teal,   note: 'rw-' },
          { label: 'BSS',          color: C.orange,  note: 'rw- (zeroed)' },
          { label: 'heap ↓',       color: C.green,  note: 'brk / malloc' },
          { label: '…',            color: C.muted,  note: '' },
          { label: 'mmap region ↑', color: C.purple, note: 'libs, files' },
          { label: '…',            color: C.muted,  note: '' },
          { label: 'stack ↓',      color: C.red,    note: 'grows down' },
        ];
        const rowH = 56;
        const topY = 40;
        const rects = regions.map((r, i) => {
          const ry = topY + i * rowH;
          const isSpacer = r.label === '…';
          const rect = isSpacer
            ? null
            : s.rect(bx, ry, bw, rowH - 4, { color: r.color, radius: 6, fill: `color-mix(in srgb, ${r.color} 16%, transparent)`, visible: false });
          const lbl = s.text(r.label, { x: bx + bw / 2, y: ry + (rowH - 4) / 2, size: isSpacer ? 20 : 24, color: r.color, visible: false });
          const note = r.note ? s.text(r.note, { x: bx + bw + 20, y: ry + (rowH - 4) / 2, size: 20, color: C.muted, ...L, visible: false }) : null;
          return { rect, lbl, note };
        });

        const addrLow = s.text('0x0000…', { x: bx - 20, y: topY + 20, size: 18, color: C.muted, anchor: [1, 0.5], visible: false });
        const addrHigh = s.text('0x7fff…', { x: bx - 20, y: topY + 7 * rowH + 20, size: 18, color: C.muted, anchor: [1, 0.5], visible: false });
        const title = s.text('Virtual address space', { x: 480, y: 14, size: 34, color: C.ink, visible: false });

        return { rects, addrLow, addrHigh, title };
      },
      steps: [
        {
          say: 'Every process gets its own virtual address space — a private, contiguous range of addresses from zero up to a high limit. Let us walk through the layout from low addresses to high.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.addrLow.fadeIn();
            await o.addrHigh.fadeIn();
          },
        },
        {
          say: 'At the bottom sits the `text`{text} segment — the compiled machine code, mapped read-only and executable. Above it, the `data`{data} segment holds initialised global variables, and `BSS`{B-S-S} holds globals that start at zero.',
          do: async (s, o) => {
            for (let i = 0; i < 3; i++) {
              const r = o.rects[i];
              if (r.rect) await r.rect.draw();
              await r.lbl.fadeIn();
              if (r.note) await r.note.fadeIn();
            }
          },
        },
        {
          say: 'The heap grows upward from the end of BSS. `malloc`{malloc} and `brk`{brk} expand it. Much higher in the address space, the `mmap`{m-map} region grows downward — this is where shared libraries and memory-mapped files land.',
          do: async (s, o) => {
            for (const i of [3, 4, 5, 6]) {
              const r = o.rects[i];
              if (r.rect) await r.rect.draw();
              await r.lbl.fadeIn();
              if (r.note) await r.note.fadeIn();
            }
          },
        },
        {
          say: 'At the very top is the stack, growing downward. Each thread gets its own stack. Between the heap, the mmap region, and the stack lies free virtual space — the kernel can place new mappings anywhere in the gaps.',
          do: async (s, o) => {
            const r = o.rects[7];
            if (r.rect) await r.rect.draw();
            await r.lbl.fadeIn();
            if (r.note) await r.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'vma-list',
      title: 'VMAs and /proc/self/maps',
      scene(s) {
        const title = s.text('Virtual Memory Areas (VMAs)', { x: 480, y: 30, size: 34, color: C.ink, visible: false });

        const mapLines = [
          { addr: '00400000-00452000', perm: 'r-xp', path: '/usr/bin/bash',   color: C.blue },
          { addr: '00651000-00652000', perm: 'rw-p', path: '/usr/bin/bash',   color: C.teal },
          { addr: '01a00000-01b40000', perm: 'rw-p', path: '[heap]',          color: C.green },
          { addr: '7f8a0000-7f8c0000', perm: 'r-xp', path: '/lib/libc.so.6', color: C.purple },
          { addr: '7ffdf000-7fff0000', perm: 'rw-p', path: '[stack]',         color: C.red },
        ];
        const rows = mapLines.map((m, i) => {
          const y = 90 + i * 50;
          const t = s.text(`${m.addr} ${m.perm} ${m.path}`, { font: 'mono', x: 480, y, size: 20, color: m.color, visible: false });
          return t;
        });

        const note = s.text('Each VMA is a contiguous region\nwith the same permissions.\nThe kernel stores them in a\nmaple tree (since 6.1).', {
          x: 50, y: 400, size: 24, width: 300, color: C.muted, ...L, visible: false,
        });

        const mapleLabel = s.text('maple tree', { font: 'mono', x: 700, y: 420, size: 28, color: C.orange, visible: false });
        const mapleNote = s.text('O(log n) lookup by address\nreplaces the old red-black tree', {
          x: 580, y: 460, size: 20, width: 300, color: C.muted, ...L, visible: false,
        });

        return { title, rows, note, mapleLabel, mapleNote };
      },
      steps: [
        {
          say: 'The kernel does not track every page individually. Instead it groups contiguous pages with the same permissions into a Virtual Memory Area, or VMA. You can see them all in `/proc/self/maps`{slash proc self maps}.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const row of o.rows) await row.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Each line shows a start and end address, the permissions — read, write, execute, private or shared — and what backs the mapping: a file, the heap, or the stack.',
          do: (s, o) => o.note.fadeIn(),
        },
        {
          say: 'Since kernel 6.1, VMAs live in a maple tree — an RCU-safe B-tree variant that replaced the old red-black tree. It gives $O(\\log n)${O of log n} lookup by address and better cache behaviour.',
          do: async (s, o) => {
            await o.mapleLabel.fadeIn();
            await o.mapleNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'mmap-file',
      title: 'mmap: mapping a file',
      scene(s) {
        const code = s.code(
          'int fd = open("data.bin", O_RDONLY);\nvoid *p = mmap(NULL, 4096,\n    PROT_READ, MAP_PRIVATE, fd, 0);\nprintf("%d\\n", *(int *)p);\nmunmap(p, 4096);',
          { lang: 'c', x: 480, y: 100, size: 20, anchor: [0.5, 0], visible: false },
        );

        // Diagram: VMA → page cache → disk
        const vmaBox = s.rect(80, 320, 200, 70, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const vmaLbl = s.text('VMA', { x: 180, y: 355, size: 26, color: C.blue, visible: false });

        const cacheBox = s.rect(380, 320, 200, 70, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const cacheLbl = s.text('page cache', { x: 480, y: 355, size: 26, color: C.green, visible: false });

        const diskBox = s.rect(680, 320, 200, 70, { color: C.muted, radius: 8, fill: `color-mix(in srgb, ${C.muted} 12%, transparent)`, visible: false });
        const diskLbl = s.text('disk', { x: 780, y: 355, size: 26, color: C.muted, visible: false });

        const arr1 = s.arrow(280, 355, 380, 355, { color: C.yellow, width: 2.5, visible: false });
        const arr2 = s.arrow(580, 355, 680, 355, { color: C.muted, width: 2.5, visible: false });

        const faultNote = s.text('First access triggers a\npage fault → kernel loads\nthe page from disk into\nthe page cache.', {
          x: 200, y: 440, size: 22, width: 300, color: C.muted, ...L, visible: false,
        });

        return { code, vmaBox, vmaLbl, cacheBox, cacheLbl, diskBox, diskLbl, arr1, arr2, faultNote };
      },
      steps: [
        {
          say: '`mmap`{m-map} maps a file directly into your address space. No `read`{read} call needed — you just dereference a pointer.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: 'The kernel creates a VMA pointing at the file. It does not load anything yet. The pages are backed by the page cache, which may already hold them from a previous `read`{read}.',
          do: async (s, o) => {
            await s.all(o.vmaBox.draw(), o.vmaLbl.fadeIn());
            await s.all(o.cacheBox.draw(), o.cacheLbl.fadeIn());
            await s.all(o.diskBox.draw(), o.diskLbl.fadeIn());
            await s.all(o.arr1.draw(), o.arr2.draw());
          },
        },
        {
          say: 'The first time you touch a mapped page, a page fault fires. The kernel finds the VMA, sees it is file-backed, and loads the page from disk — or finds it already in cache. Then your read completes transparently.',
          do: (s, o) => o.faultNote.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'try-mmap',
      kind: 'try',
      title: 'Page fault on first read',
    say: 'Your turn.',
      prompt: 'You call `mmap()` on a 1 MB file but never touch the memory. How many page faults occur?',
      answer: { type: 'choice', value: 'Z' },
      choices: [
        { id: 'A', label: '256 (one per page)', why: 'The pages are only faulted in when accessed. No access means no faults.' },
        { id: 'Z', label: '0',                   why: 'Correct. mmap sets up the VMA but loads no pages until the first access.' },
        { id: 'O', label: '1 (for the VMA)',      why: 'Creating a VMA is not a page fault. Page faults happen on access.' },
        { id: 'F', label: '1 MB / PAGE_SIZE rounded up', why: 'That would be the count if you read every page, not if you read none.' },
      ],
      hint: '`mmap` is lazy. Think about what actually triggers a page fault.',
      solution: [
        '`mmap()` creates a VMA — a bookkeeping entry — but does not populate any page table entries.',
        'Page faults happen only when the CPU accesses an address whose PTE is absent or invalid.',
        'No access, no faults. The answer is **0**.',
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'anon-mmap',
      title: 'Anonymous mappings',
      scene(s) {
        const code = s.code(
          'void *p = mmap(NULL, 4096,\n    PROT_READ | PROT_WRITE,\n    MAP_PRIVATE | MAP_ANONYMOUS,\n    -1, 0);\nmemset(p, 0x42, 4096);',
          { lang: 'c', x: 480, y: 80, size: 20, anchor: [0.5, 0], visible: false },
        );

        const zeroPage = s.rect(140, 320, 180, 60, { color: C.muted, radius: 8, fill: `color-mix(in srgb, ${C.muted} 12%, transparent)`, visible: false });
        const zeroLbl = s.text('zero page (shared)', { x: 230, y: 350, size: 20, color: C.muted, visible: false });

        const cowArrow = s.arrow(320, 350, 460, 350, { color: C.yellow, width: 2.5, dash: true, visible: false });

        const realPage = s.rect(460, 320, 180, 60, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const realLbl = s.text('private copy', { x: 550, y: 350, size: 20, color: C.green, visible: false });

        const writeLabel = s.text('first write → COW', { x: 390, y: 300, size: 20, color: C.yellow, visible: false });

        const note = s.text('glibc malloc uses anonymous mmap\nfor allocations ≥ 128 KB (by default).', {
          x: 100, y: 450, size: 24, width: 400, color: C.muted, ...L, visible: false,
        });

        return { code, zeroPage, zeroLbl, cowArrow, realPage, realLbl, writeLabel, note };
      },
      steps: [
        {
          say: 'An anonymous mapping has no file behind it — just zero-filled memory. Pass `MAP_ANONYMOUS`{map anonymous} and `fd`{fd} of minus one.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: 'Initially, every page in the mapping points at a single shared zero page. Only when you write does the kernel allocate a real page and copy — classic copy-on-write.',
          do: async (s, o) => {
            await s.all(o.zeroPage.draw(), o.zeroLbl.fadeIn());
            await s.all(o.cowArrow.draw(), o.writeLabel.fadeIn());
            await s.all(o.realPage.draw(), o.realLbl.fadeIn());
          },
        },
        {
          say: '`glibc`{glibc} uses anonymous `mmap`{m-map} for large allocations — anything 128 kilobytes or above by default. Smaller allocations come from the heap via `brk`{brk}.',
          do: (s, o) => o.note.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 6 — interlude scene
    {
      id: 'cow-detail',
      title: 'Copy-on-write in detail',
      scene(s) {
        // Two PTEs pointing to same physical page, then diverge on write
        const px = 100; const cx = 620; const physX = 360;
        const topY = 60;

        const pHdr = s.text('Process A PTE', { font: 'mono', x: px + 80, y: topY, size: 26, color: C.blue, visible: false });
        const cHdr = s.text('Process B PTE', { font: 'mono', x: cx + 80, y: topY, size: 26, color: C.red, visible: false });

        // Shared physical page
        const sharedPage = s.rect(physX, 110, 160, 70, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const sharedLbl = s.text('page (R/O)', { x: physX + 80, y: 145, size: 22, color: C.green, visible: false });
        const refCount = s.text('refcount = 2', { x: physX + 80, y: 200, size: 20, color: C.muted, visible: false });

        const arrA = s.arrow(px + 160, 100, physX, 130, { color: C.blue, width: 2.5, visible: false });
        const arrB = s.arrow(cx, 100, physX + 160, 130, { color: C.red, width: 2.5, visible: false });

        // After COW: two separate pages
        const newPageA = s.rect(100, 350, 160, 70, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const newLblA = s.text('page (R/W)', { x: 180, y: 385, size: 22, color: C.blue, visible: false });

        const newPageB = s.rect(620, 350, 160, 70, { color: C.red, radius: 8, fill: `color-mix(in srgb, ${C.red} 14%, transparent)`, visible: false });
        const newLblB = s.text('page (R/W)', { x: 700, y: 385, size: 22, color: C.red, visible: false });

        const faultBang = s.text('write fault!', { x: 480, y: 290, size: 28, color: C.yellow, visible: false });

        const arrA2 = s.arrow(180, 300, 180, 350, { color: C.blue, width: 2.5, dash: true, visible: false });
        const arrB2 = s.arrow(700, 300, 700, 350, { color: C.red, width: 2.5, dash: true, visible: false });

        return { pHdr, cHdr, sharedPage, sharedLbl, refCount, arrA, arrB, newPageA, newLblA, newPageB, newLblB, faultBang, arrA2, arrB2 };
      },
      steps: [
        {
          say: 'After `fork`{fork}, both processes share every physical page. The kernel marks all PTEs read-only, even for pages that were writable.',
          do: async (s, o) => {
            await s.all(o.pHdr.fadeIn(), o.cHdr.fadeIn());
            await s.all(o.sharedPage.draw(), o.sharedLbl.fadeIn());
            await o.refCount.fadeIn();
            await s.all(o.arrA.draw(), o.arrB.draw());
          },
        },
        {
          say: 'When either process writes, the CPU raises a page fault because the PTE says read-only. The kernel checks the refcount — it is two, so this is a COW page.',
          do: (s, o) => o.faultBang.fadeIn(),
        },
        {
          say: 'The kernel allocates a new page, copies the contents, and gives the writer a private read-write copy. The other process keeps the original. The refcount drops to one, and that PTE becomes writable too.',
          do: async (s, o) => {
            await o.sharedPage.fadeOut();
            await o.sharedLbl.fadeOut();
            await o.refCount.fadeOut();
            await o.arrA.fadeOut();
            await o.arrB.fadeOut();
            await s.all(o.newPageA.draw(), o.newLblA.fadeIn(), o.arrA2.draw());
            await s.all(o.newPageB.draw(), o.newLblB.fadeIn(), o.arrB2.draw());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'blanks-mmap',
      kind: 'blanks',
      title: 'mmap flags',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about mmap.',
      lines: [
        [{ tex: '\\texttt{MAP\\_PRIVATE}\\text{ gives you a }\\blank{priv}\\text{ copy (writes are }\\blank{vis}\\text{).}',
          blanks: {
            priv: { answer: { type: 'text', accept: ['COW', 'copy-on-write', 'private'] }, width: 4, hint: 'What mechanism avoids immediate copying?' },
            vis:  { answer: { type: 'text', accept: ['not shared', 'private', 'invisible to others', 'not visible'] }, width: 5, hint: 'Can other processes see your writes?' },
          } }],
        [{ tex: '\\texttt{MAP\\_SHARED}\\text{ makes writes visible to }\\blank{who}\\text{.}',
          blanks: {
            who: { answer: { type: 'text', accept: ['other processes', 'all mappers', 'everyone', 'other processes mapping the same file'] }, width: 6, hint: 'Who else maps the same object?' },
          } }],
        [{ tex: '\\texttt{MAP\\_ANONYMOUS}\\text{ maps memory not backed by any }\\blank{back}\\text{.}',
          blanks: {
            back: { answer: { type: 'text', accept: ['file', 'file on disk', 'backing file'] }, width: 3, hint: 'What does a normal mmap need that this one skips?' },
          } }],
      ],
      solution: [
        '`MAP_PRIVATE` gives a **copy-on-write** copy. Writes are private — not visible to other processes.',
        '`MAP_SHARED` makes writes visible to **all processes** that map the same underlying object.',
        '`MAP_ANONYMOUS` maps memory not backed by any **file**. It starts zero-filled.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'shared-mem',
      title: 'Shared memory: shm_open + mmap',
      scene(s) {
        const code = s.code(
          '// Process A\nint fd = shm_open("/myshm",\n    O_CREAT | O_RDWR, 0600);\nftruncate(fd, 4096);\nvoid *p = mmap(NULL, 4096,\n    PROT_READ | PROT_WRITE,\n    MAP_SHARED, fd, 0);\nstrcpy(p, "hello from A");',
          { lang: 'c', x: 260, y: 60, size: 18, anchor: [0.5, 0], visible: false },
        );

        const code2 = s.code(
          '// Process B\nint fd = shm_open("/myshm",\n    O_RDWR, 0);\nvoid *p = mmap(NULL, 4096,\n    PROT_READ | PROT_WRITE,\n    MAP_SHARED, fd, 0);\nprintf("%s\\n", (char *)p);\n// prints: hello from A',
          { lang: 'c', x: 700, y: 60, size: 18, anchor: [0.5, 0], visible: false },
        );

        // Shared page in the middle
        const sharedBox = s.rect(360, 400, 240, 70, { color: C.green, radius: 10, fill: FILL.green, visible: false });
        const sharedLbl = s.text('shared physical page', { x: 480, y: 435, size: 24, color: C.green, visible: false });

        const arrA = s.arrow(260, 380, 400, 400, { color: C.blue, width: 2.5, visible: false });
        const arrB = s.arrow(700, 380, 560, 400, { color: C.red, width: 2.5, visible: false });

        const aLbl = s.text('Process A', { x: 260, y: 370, size: 22, color: C.blue, visible: false });
        const bLbl = s.text('Process B', { x: 700, y: 370, size: 22, color: C.red, visible: false });

        return { code, code2, sharedBox, sharedLbl, arrA, arrB, aLbl, bLbl };
      },
      steps: [
        {
          say: '`shm_open`{shm open} creates a named shared memory object in `/dev/shm`{dev shm}. Process A creates it, sets its size with `ftruncate`{f truncate}, and maps it with `MAP_SHARED`{map shared}.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: 'Process B opens the same name and maps the same object. Both processes\' PTEs now point to the same physical pages. A write from one side is immediately visible to the other — no copying.',
          do: async (s, o) => {
            await o.code2.fadeIn();
            await s.all(o.aLbl.fadeIn(), o.bLbl.fadeIn());
          },
        },
        {
          say: 'The underlying mechanism is the same `mmap`{m-map} we already know, just with `MAP_SHARED`{map shared}. The kernel ensures both VMAs point to the same page cache pages. You still need your own synchronisation — semaphores, atomics — to avoid races.',
          do: async (s, o) => {
            await s.all(o.sharedBox.draw(), o.sharedLbl.fadeIn());
            await s.all(o.arrA.draw(), o.arrB.draw());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'page-fault-path',
      title: 'The page fault path',
      scene(s) {
        const steps = [
          { label: 'CPU raises fault',      color: C.yellow, y: 50 },
          { label: 'do_page_fault()',        color: C.red,    y: 120 },
          { label: 'find VMA (maple tree)',  color: C.orange, y: 190 },
          { label: 'check permissions',      color: C.purple, y: 260 },
          { label: 'allocate page / read',   color: C.green,  y: 330 },
          { label: 'install PTE, return',    color: C.blue,   y: 400 },
        ];

        const boxes = steps.map((st) => {
          const bx = 280; const bw = 400; const bh = 50;
          const r = s.rect(bx, st.y, bw, bh, { color: st.color, radius: 8, fill: `color-mix(in srgb, ${st.color} 14%, transparent)`, visible: false });
          const t = s.text(st.label, { x: bx + bw / 2, y: st.y + bh / 2, size: 24, color: st.color, visible: false });
          return { r, t };
        });

        const arrows = steps.slice(0, -1).map((st, i) => {
          const next = steps[i + 1];
          return s.arrow(480, st.y + 50, 480, next.y, { color: C.muted, width: 2, visible: false });
        });

        const noVma = s.text('no VMA → SIGSEGV', { x: 750, y: 205, size: 20, color: C.red, ...L, visible: false });
        const badPerm = s.text('bad perms → SIGSEGV', { x: 750, y: 275, size: 20, color: C.red, ...L, visible: false });

        return { boxes, arrows, noVma, badPerm };
      },
      steps: [
        {
          say: 'When the CPU cannot translate an address, it raises a page fault. On ARM this is a data abort. The kernel\'s `do_page_fault`{do page fault} handler takes over.',
          do: async (s, o) => {
            await s.all(o.boxes[0].r.draw(), o.boxes[0].t.fadeIn());
            await o.arrows[0].draw();
            await s.all(o.boxes[1].r.draw(), o.boxes[1].t.fadeIn());
          },
        },
        {
          say: 'First, the kernel searches the maple tree for a VMA covering that address. No match? That is a segfault — `SIGSEGV`{sig-segv}. If a VMA exists, the kernel checks permissions. Writing to a read-only mapping? Also a segfault.',
          do: async (s, o) => {
            await o.arrows[1].draw();
            await s.all(o.boxes[2].r.draw(), o.boxes[2].t.fadeIn());
            await o.noVma.fadeIn();
            await o.arrows[2].draw();
            await s.all(o.boxes[3].r.draw(), o.boxes[3].t.fadeIn());
            await o.badPerm.fadeIn();
          },
        },
        {
          say: 'If everything checks out, the kernel allocates a physical page — or reads it from disk for a file mapping — installs the PTE, and returns to userspace. The faulting instruction reruns and succeeds.',
          do: async (s, o) => {
            await o.arrows[3].draw();
            await s.all(o.boxes[4].r.draw(), o.boxes[4].t.fadeIn());
            await o.arrows[4].draw();
            await s.all(o.boxes[5].r.draw(), o.boxes[5].t.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'workout-maps',
      kind: 'workout',
      title: 'Work it out: reading /proc/self/maps',
    say: 'Work it out.',
      prompt: 'A process runs:\n```\nvoid *a = mmap(NULL, 8192, PROT_READ, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);\nvoid *b = mmap(NULL, 4096, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0);\n```\nThen you check `/proc/<pid>/maps`. Describe the two new VMAs you expect to see: their size, permissions, and sharing flags. If the process forks and the child writes to `b`, does the parent see the change?',
      answer: { type: 'text', accept: ['yes, parent sees the write', 'yes', 'parent sees the change'] },
      hints: [
        'MAP_PRIVATE means a copy-on-write mapping (p flag). MAP_SHARED means an s flag.',
        '8192 bytes = 2 pages. 4096 = 1 page. Check the permission strings.',
        'MAP_SHARED means the physical pages are truly shared between parent and child after fork.',
      ],
      solution: [
        'VMA for `a`: 2 pages, permissions `r--p` (read-only, private). The `p` means MAP_PRIVATE.',
        'VMA for `b`: 1 page, permissions `rw-s` (read-write, shared). The `s` means MAP_SHARED.',
        'After fork, `b` is MAP_SHARED, so parent and child share the same physical page. The child\'s write to `b` is **visible to the parent**.',
        'If the child wrote to `a` instead, COW would kick in (but it would SIGSEGV first because `a` is PROT_READ only).',
      ],
      rubric: [
        { points: 2, test: 'Correctly identifies both VMA permission strings' },
        { points: 2, test: 'Explains that MAP_SHARED survives fork and writes are visible' },
        { points: 1, test: 'Notes that writing to the PROT_READ mapping would fault' },
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'explain-cow',
      kind: 'explain',
      title: 'Explain: why copy-on-write?',
    say: 'Explain it back.',
      prompt: 'Why does Linux use copy-on-write for fork() instead of copying every page immediately? What would go wrong without it?',
      points: [
        'Without COW, `fork()` would have to duplicate every physical page of the parent\'s address space. For a process using 500 MB of RAM, that is 500 MB of allocation and copying — hundreds of milliseconds.',
        'Most of the time, `fork()` is followed by `exec()`, which throws away the entire address space. Copying was wasted work.',
        'COW makes `fork()` nearly instant: the kernel just duplicates the page table entries and marks them read-only. Physical pages are shared until actually modified.',
        'The tradeoff is a small cost per subsequent write — one page fault to copy 4 KB. But in practice, most pages (code, shared libraries, read-only data) are never written, so they stay shared forever.',
      ],
    },
  ],
};
