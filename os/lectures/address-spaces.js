/**
 * Lecture · Address spaces and shared memory (os/PLAN.md).
 * Process address space layout, VMAs, mmap, COW, shared memory.
 * References: LKD 15, LPI 49, 54; kernel 6.12 on AArch64 (teaching convention: 4 KB pages; the Pi 5 kernel uses 16 KB pages, 47-bit VA).
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5] };
const R = { anchor: [1, 0.5] };
const soft = (color, pct = 14) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

// Address-space layout, high addresses at the top (index 0) down to text at the bottom.
const LAYOUT = [
  { label: 'stack ↓',        color: C.red,    note: 'rw-, main thread' },
  { label: 'free',           color: C.muted,  note: '' },
  { label: 'mmap region ↓',  color: C.purple, note: 'libs, files, anon' },
  { label: 'free',           color: C.muted,  note: '' },
  { label: 'heap ↑',         color: C.green,  note: 'rw-, brk / malloc' },
  { label: 'BSS',            color: C.orange, note: 'rw-, zero-filled' },
  { label: 'data',           color: C.teal,   note: 'rw-, initialized' },
  { label: 'text (code)',    color: C.blue,   note: 'r-x, machine code' },
];

// Five lines of a bash process's /proc/<pid>/maps on a Pi (39-bit VA: PIE binaries near 0x55…, mmap and stack near 0x7f…).
const MAPS = [
  { addr: '5581f40000-5582070000', perm: 'r-xp', path: '/usr/bin/bash',                        color: C.blue,   chip: 'text' },
  { addr: '5582084000-558208e000', perm: 'rw-p', path: '/usr/bin/bash',                        color: C.teal,   chip: 'data' },
  { addr: '55a3a1e000-55a3b62000', perm: 'rw-p', path: '[heap]',                               color: C.green,  chip: 'heap' },
  { addr: '7f9e540000-7f9e6c8000', perm: 'r-xp', path: '/usr/lib/aarch64-linux-gnu/libc.so.6', color: C.purple, chip: 'libc' },
  { addr: '7fe5c3d000-7fe5c5e000', perm: 'rw-p', path: '[stack]',                              color: C.red,    chip: 'stack' },
];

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
        const bx = 300; const bw = 300;
        const rowH = 64; const topY = 40; const h = 58;
        const rows = LAYOUT.map((r, i) => {
          const ry = topY + i * rowH;
          const cy = ry + h / 2;
          const spacer = r.label === 'free';
          const rect = spacer ? null : s.rect(bx, ry, bw, h, { color: r.color, radius: 6, fill: soft(r.color, 16), visible: false });
          const lbl = s.text(spacer ? '· · ·  free  · · ·' : r.label, { x: bx + bw / 2, y: cy, size: 26, color: r.color, visible: false });
          const note = r.note ? s.text(r.note, { x: bx + bw + 24, y: cy, size: 26, color: C.muted, ...L, visible: false }) : null;
          return { rect, lbl, note };
        });

        const addrHigh = s.text('high addresses', { x: 180, y: topY + h / 2, size: 26, color: C.muted, visible: false });
        const addrLow = s.text('low addresses', { x: 180, y: topY + 7 * rowH + h / 2, size: 26, color: C.muted, visible: false });
        const axis = s.arrow(180, topY + 7 * rowH, 180, topY + h + 14, { color: C.muted, width: 2.5, visible: false });

        return { rows, addrLow, addrHigh, axis };
      },
      steps: [
        {
          say: 'Every process gets its own private virtual address space. Low addresses sit at the bottom of this picture, high addresses at the top. Let\'s fill it in from the bottom up.',
          do: async (s, o) => {
            await o.addrLow.fadeIn();
            await o.axis.draw();
            await o.addrHigh.fadeIn();
          },
        },
        {
          say: 'At the bottom sits the `text`{text} segment: the machine code, mapped read-only and executable. Above it, `data`{data} holds initialized globals, and `BSS`{B S S} holds globals that start at zero.',
          do: async (s, o) => {
            for (const i of [7, 6, 5]) {
              const r = o.rows[i];
              await s.all(r.rect.draw(), r.lbl.fadeIn());
              await r.note.fadeIn();
            }
          },
        },
        {
          say: 'The heap starts above BSS, at a random offset under ASLR, and grows up as `malloc`{malloc} calls `brk`{break}. Much higher, the `mmap`{m map} region grows down: shared libraries, mapped files and large anonymous allocations land here.',
          do: async (s, o) => {
            const heap = o.rows[4];
            await s.all(heap.rect.draw(), heap.lbl.fadeIn());
            await heap.note.fadeIn();
            await o.rows[3].lbl.fadeIn();
            const mm = o.rows[2];
            await s.all(mm.rect.draw(), mm.lbl.fadeIn());
            await mm.note.fadeIn();
          },
        },
        {
          say: 'At the top is the main thread\'s stack, growing down. Other threads get their stacks from the mmap region. The free gaps in between are unmapped: touching them is a segfault, but they leave room for new mappings.',
          do: async (s, o) => {
            const st = o.rows[0];
            await s.all(st.rect.draw(), st.lbl.fadeIn());
            await st.note.fadeIn();
            await o.rows[1].lbl.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'vma-list',
      title: 'VMAs and /proc/self/maps',
      scene(s) {
        const colX = { addr: 50, perm: 345, path: 440 };
        const heads = [
          s.text('start–end address', { x: colX.addr, y: 60, size: 26, color: C.muted, ...L, visible: false }),
          s.text('perms', { x: colX.perm, y: 60, size: 26, color: C.muted, ...L, visible: false }),
          s.text('backed by', { x: colX.path, y: 60, size: 26, color: C.muted, ...L, visible: false }),
        ];
        const rows = MAPS.map((m, i) => {
          const y = 106 + i * 44;
          const opts = { font: 'mono', y, size: 22, color: m.color, ...L, visible: false };
          return s.group(
            s.text(m.addr, { ...opts, x: colX.addr }),
            s.text(m.perm, { ...opts, x: colX.perm }),
            s.text(m.path, { ...opts, x: colX.path }),
          );
        });

        const def = s.text('A **VMA** is one contiguous range of pages with the same permissions and the same backing.', {
          x: 480, y: 350, size: 26, width: 820, color: C.ink, visible: false,
        });
        const flags = s.text('r w x = read, write, execute  ·  p = private (copy-on-write)  ·  s = shared', {
          x: 480, y: 440, size: 26, width: 860, color: C.muted, visible: false,
        });

        // Maple tree sketch: one node over two leaves that hold the VMAs above.
        const root = s.rect(210, 340, 240, 60, { color: C.ink, radius: 8, visible: false });
        const rootLbl = s.text('maple tree node', { x: 330, y: 370, size: 26, color: C.ink, visible: false });
        const leafL = s.rect(50, 455, 320, 80, { color: C.muted, radius: 8, visible: false });
        const leafR = s.rect(390, 455, 220, 80, { color: C.muted, radius: 8, visible: false });
        const chips = MAPS.map((m, i) => {
          const x = i < 3 ? 65 + i * 100 : 405 + (i - 3) * 100;
          return s.group(
            s.rect(x, 467, 90, 56, { color: m.color, radius: 6, fill: soft(m.color, 16), width: 2, visible: false }),
            s.text(m.chip, { x: x + 45, y: 495, size: 26, color: m.color, visible: false }),
          );
        });
        const edgeL = s.line(330, 400, 210, 455, { color: C.muted, width: 2, visible: false });
        const edgeR = s.line(330, 400, 500, 455, { color: C.muted, width: 2, visible: false });
        const mapleNote = s.text('Finds the VMA for an address in $O(\\log n)$. Replaced the red-black tree in Linux 6.1.', {
          x: 640, y: 470, size: 26, width: 270, align: 'left', color: C.muted, ...L, visible: false,
        });

        return { heads, rows, def, flags, root, rootLbl, leafL, leafR, chips, edgeL, edgeR, mapleNote };
      },
      steps: [
        {
          say: 'The kernel doesn\'t track a process\'s memory page by page. It groups contiguous pages with the same permissions and the same backing into a Virtual Memory Area, a VMA. Here are five of them, from a bash process\'s `/proc/<pid>/maps`{proc P I D maps}.',
          do: async (s, o) => {
            for (const row of o.rows) await row.fadeIn({ shift: [-10, 0] });
            await o.def.fadeIn();
          },
        },
        {
          say: 'Read each line left to right: the start and end address, the permissions, and what backs the mapping. The fourth letter says private, `p`{P}, which means copy-on-write, or shared, `s`{S}. The backing is a file, or a label like heap or stack.',
          do: async (s, o) => {
            await s.all(...o.heads.map((h) => h.fadeIn()));
            o.ring = await s.ring({ x: 339, y: 86, w: 66, h: 216 }, { shape: 'box', color: C.yellow });
            await o.flags.fadeIn();
          },
        },
        {
          say: 'Where do the VMAs live? Since Linux 6.1, in a maple tree: an RCU-safe B-tree for address ranges that replaced the old red-black tree. Finding the VMA for an address takes $O(\\log n)${O of log n} steps.',
          do: async (s, o) => {
            await s.all(o.def.fadeOut(), o.flags.fadeOut(), o.ring.fadeOut());
            await s.all(o.root.draw(), o.rootLbl.fadeIn());
            await s.all(o.edgeL.fadeIn({ shift: [0, 0] }), o.edgeR.fadeIn({ shift: [0, 0] }));
            await s.all(o.leafL.draw(), o.leafR.draw());
            await s.stagger(o.chips.map((c) => () => c.fadeIn()), 150);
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
          { lang: 'c', x: 480, y: 40, size: 22, anchor: [0.5, 0], visible: false },
        );

        // Diagram: VMA → page cache → disk
        const by = 270; const bh = 70; const cy = by + bh / 2;
        const vmaBox = s.rect(80, by, 200, bh, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const vmaLbl = s.text('VMA', { x: 180, y: cy, size: 26, color: C.blue, visible: false });

        const cacheBox = s.rect(380, by, 200, bh, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const cacheLbl = s.text('page cache', { x: 480, y: cy, size: 26, color: C.green, visible: false });

        const diskBox = s.rect(680, by, 200, bh, { color: C.muted, radius: 8, fill: soft(C.muted, 12), visible: false });
        const diskLbl = s.text('disk', { x: 780, y: cy, size: 26, color: C.muted, visible: false });

        const arr1 = s.arrow(280, cy, 380, cy, { color: C.blue, width: 2.5, visible: false });
        const arr2 = s.arrow(580, cy, 680, cy, { color: C.muted, width: 2.5, visible: false });
        const lazy = s.text('nothing loaded yet', { x: 480, y: by + bh + 34, size: 26, color: C.muted, visible: false });

        const faultNote = s.text('First touch of a page → page fault → the kernel maps the page from the page cache, reading it from disk if needed.', {
          x: 480, y: 470, size: 26, width: 760, color: C.ink, visible: false,
        });

        return { code, vmaBox, vmaLbl, cacheBox, cacheLbl, diskBox, diskLbl, arr1, arr2, lazy, faultNote };
      },
      steps: [
        {
          say: '`mmap`{m map} maps a file straight into your address space. No `read`{read} call: you just dereference the pointer it returns.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: 'The call itself only creates a VMA that points at the file. Nothing is loaded yet. The file\'s pages come through the page cache, which may already hold them from an earlier `read`{read}.',
          do: async (s, o) => {
            o.code.highlightLines([2, 3]);
            await s.all(o.vmaBox.draw(), o.vmaLbl.fadeIn());
            await o.arr1.draw();
            await s.all(o.cacheBox.draw(), o.cacheLbl.fadeIn());
            await o.arr2.draw();
            await s.all(o.diskBox.draw(), o.diskLbl.fadeIn());
            await o.lazy.fadeIn();
          },
        },
        {
          say: 'The first dereference touches the page, and a page fault fires. The kernel finds the VMA, sees it is file-backed, takes the page from the page cache, reading it from disk if it isn\'t there, and maps it. Your read then completes as if nothing happened.',
          do: async (s, o) => {
            o.code.highlightLines([4]);
            await o.lazy.fadeOut();
            await s.all(o.arr2.flash({ color: C.yellow }), o.faultNote.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'try-mmap',
      kind: 'try',
      title: 'How many page faults?',
      say: 'Your turn.',
      prompt: 'You call `mmap()` on a 1 MB file (no `MAP_POPULATE`), with 4 KB pages, but never touch the memory. How many page faults occur?',
      answer: { type: 'choice', value: 'Z' },
      choices: [
        { id: 'A', label: '256 (one per 4 KB page)', why: '256 is the most you could get by touching every page. Pages are faulted in only when accessed, so no access means no faults.' },
        { id: 'Z', label: '0', why: 'Right. `mmap` only creates the VMA; no page is loaded and no PTE is filled until the first access.' },
        { id: 'O', label: '1 (for creating the VMA)', why: 'Creating a VMA is bookkeeping inside the `mmap` system call, not a page fault. Faults happen only on access.' },
        { id: 'F', label: '256 if the file is not cached, 0 if it is', why: 'Whether the page cache holds the file changes how expensive a fault is, not whether one happens. With no access there is no fault either way.' },
      ],
      hint: '`mmap` is lazy. What actually makes the CPU raise a page fault?',
      solution: [
        '`mmap()` creates a VMA, a bookkeeping entry, but fills in no page table entries.',
        'A page fault happens only when the CPU accesses an address whose PTE is missing or forbids the access.',
        'No access, no faults: the answer is **0**. (Passing `MAP_POPULATE` would prefault the pages during the call instead.)',
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'anon-mmap',
      title: 'Anonymous mappings',
      scene(s) {
        const code = s.code(
          'void *p = mmap(NULL, 4096,\n    PROT_READ | PROT_WRITE,\n    MAP_PRIVATE | MAP_ANONYMOUS,\n    -1, 0);\nmemset(p, 0x42, 4096);',
          { lang: 'c', x: 480, y: 40, size: 22, anchor: [0.5, 0], visible: false },
        );

        const by = 290; const bh = 70; const cy = by + bh / 2;
        const zeroPage = s.rect(100, by, 260, bh, { color: C.muted, radius: 8, fill: soft(C.muted, 12), visible: false });
        const zeroLbl = s.text('zero page (R/O)', { x: 230, y: cy, size: 26, color: C.muted, visible: false });
        const readLbl = s.text('on first read', { x: 230, y: by - 30, size: 26, color: C.muted, visible: false });

        const cowArrow = s.arrow(360, cy, 590, cy, { color: C.yellow, width: 2.5, dash: true, visible: false });
        const writeLbl = s.text('first write', { x: 475, y: cy - 28, size: 26, color: C.yellow, visible: false });

        const realPage = s.rect(590, by, 280, bh, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const realLbl = s.text('private page (R/W)', { x: 730, y: cy, size: 26, color: C.green, visible: false });

        const note = s.text('glibc `malloc`: blocks of 128 KB or more (the default threshold) get their own anonymous mmap; smaller ones come from the heap.', {
          x: 480, y: 475, size: 26, width: 800, color: C.ink, visible: false,
        });

        return { code, zeroPage, zeroLbl, readLbl, cowArrow, writeLbl, realPage, realLbl, note };
      },
      steps: [
        {
          say: 'An anonymous mapping has no file behind it, just memory that starts out zero-filled. You ask for one with `MAP_ANONYMOUS`{map anonymous} and an `fd`{F D} of minus one.',
          do: (s, o) => {
            o.code.highlightLines([3, 4]);
            return o.code.fadeIn();
          },
        },
        {
          say: 'Until you touch a page, it has no PTE at all. Read it first, and the kernel maps one shared zero page, read-only. The first write faults, and the kernel gives you a private zeroed page of your own: copy-on-write from the zero page.',
          do: async (s, o) => {
            o.code.clearHighlights();
            await s.all(o.zeroPage.draw(), o.zeroLbl.fadeIn(), o.readLbl.fadeIn());
            await s.all(o.cowArrow.draw(), o.writeLbl.fadeIn());
            await s.all(o.realPage.draw(), o.realLbl.fadeIn());
          },
        },
        {
          say: '`glibc`{glib C} uses anonymous `mmap`{m map} for large blocks: 128 kilobytes or more with the default threshold. Smaller blocks come from the heap.',
          do: (s, o) => o.note.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'cow-detail',
      title: 'Copy-on-write in detail',
      scene(s) {
        const boxW = 250; const boxH = 100; const boxY = 50;
        const ax = 70; const bx = 640;
        const aBox = s.rect(ax, boxY, boxW, boxH, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const aName = s.text('Process A', { x: ax + boxW / 2, y: boxY + 32, size: 28, color: C.blue, visible: false });
        const aPte = s.text('PTE: read-only', { x: ax + boxW / 2, y: boxY + 70, size: 26, color: C.ink, visible: false });
        const bBox = s.rect(bx, boxY, boxW, boxH, { color: C.red, radius: 8, fill: soft(C.red), visible: false });
        const bName = s.text('Process B', { x: bx + boxW / 2, y: boxY + 32, size: 28, color: C.red, visible: false });
        const bPte = s.text('PTE: read-only', { x: bx + boxW / 2, y: boxY + 70, size: 26, color: C.ink, visible: false });
        const bPteRw = s.text('PTE: read-write', { x: bx + boxW / 2, y: boxY + 70, size: 26, color: C.green, visible: false });

        // The shared physical page
        const sharedPage = s.rect(370, 210, 220, 70, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const sharedLbl = s.text('physical page', { x: 480, y: 245, size: 26, color: C.green, visible: false });
        const refCount = s.text('refcount = 2', { x: 480, y: 310, size: 26, color: C.ink, visible: false });
        const refCount1 = s.text('refcount = 1', { x: 480, y: 310, size: 26, color: C.ink, visible: false });

        const arrA = s.arrow(230, 150, 370, 235, { color: C.blue, width: 2.5, visible: false });
        const arrB = s.arrow(680, 150, 590, 235, { color: C.red, width: 2.5, visible: false });

        const fault = s.stamp('write fault!', { x: 785, y: 215, color: 'yellow', size: 28 });

        // After COW: B gets its own copy; A keeps the original
        const copyPage = s.rect(655, 400, 220, 70, { color: C.red, radius: 8, fill: soft(C.red), visible: false });
        const copyLbl = s.text('B\'s copy', { x: 765, y: 435, size: 26, color: C.red, visible: false });
        const arrB2 = s.arrow(765, 150, 765, 400, { color: C.red, width: 2.5, visible: false });
        const copyArr = s.arrow(560, 280, 655, 425, { color: C.muted, width: 2.5, dash: true, visible: false });
        const copyTxt = s.text('copy 4 KB', { x: 595, y: 385, size: 26, color: C.muted, ...R, visible: false });
        const pageNote = s.text('This course uses 4 KB pages (the Pi 5 kernel defaults to 16 KB)', { x: 480, y: 540, size: 24, color: C.muted, visible: false });

        return { pageNote, aBox, aName, aPte, bBox, bName, bPte, bPteRw, sharedPage, sharedLbl, refCount, refCount1, arrA, arrB, fault, copyPage, copyLbl, arrB2, copyArr, copyTxt };
      },
      steps: [
        {
          say: 'After `fork`{fork}, parent and child share every physical page. For private writable memory, the kernel marks both processes\' PTEs read-only, so the page has two users: refcount two.',
          do: async (s, o) => {
            await s.all(o.aBox.draw(), o.aName.fadeIn(), o.bBox.draw(), o.bName.fadeIn());
            await s.all(o.sharedPage.draw(), o.sharedLbl.fadeIn());
            await s.all(o.arrA.draw(), o.arrB.draw());
            await s.all(o.aPte.fadeIn(), o.bPte.fadeIn(), o.refCount.fadeIn());
          },
        },
        {
          say: 'Now process B writes. Its PTE says read-only, so the CPU raises a page fault. The VMA says the memory is writable, and that mismatch tells the kernel this is copy-on-write. The page has two users, so the kernel can\'t simply hand it to B.',
          do: async (s, o) => {
            await o.fault.slam();
            await o.bPte.flash({ color: C.yellow });
          },
        },
        {
          say: 'So it allocates a new page, copies the four kilobytes (we use 4 KB pages; the Pi 5 kernel uses 16 KB), and points B\'s PTE at the copy, now read-write. A keeps the original, whose refcount drops to one. If A writes later, the kernel sees A is the only user and just makes A\'s PTE writable, with no copy.',
          do: async (s, o) => {
            await s.all(o.fault.fadeOut(), o.arrB.fadeOut());
            await s.all(o.copyPage.draw(), o.copyLbl.fadeIn(), o.copyArr.draw(), o.copyTxt.fadeIn(), o.pageNote.fadeIn());
            await o.arrB2.draw();
            await s.all(o.bPte.fadeOut(), o.bPteRw.fadeIn(), o.refCount.fadeOut(), o.refCount1.fadeIn());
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
      prompt: 'Fill in the blanks about the `mmap` flags.',
      lines: [
        [{ tex: '\\texttt{MAP\\_PRIVATE}\\text{ gives you a }\\blank{priv}\\text{ copy (writes are }\\blank{vis}\\text{).}',
          blanks: {
            priv: { answer: { type: 'text', accept: ['COW', 'copy-on-write', 'copy on write', 'private'] }, width: 4, hint: 'Which mechanism delays the copy until a write?' },
            vis: { answer: { type: 'text', accept: ['not shared', 'unshared', 'private', 'invisible to others', 'not visible', 'not visible to others'] }, width: 5, hint: 'Can other processes, or the file, see your writes?' },
          } }],
        [{ tex: '\\texttt{MAP\\_SHARED}\\text{ makes writes visible to }\\blank{who}\\text{.}',
          blanks: {
            who: { answer: { type: 'text', accept: ['other processes', 'others', 'all mappers', 'everyone', 'other mappers', 'other processes mapping it', 'other processes mapping the same file', 'other processes mapping the same object'] }, width: 6, hint: 'Who else maps the same object?' },
          } }],
        [{ tex: '\\texttt{MAP\\_ANONYMOUS}\\text{ maps memory not backed by any }\\blank{back}\\text{.}',
          blanks: {
            back: { answer: { type: 'text', accept: ['file', 'file on disk', 'backing file'] }, width: 3, hint: 'What does a normal `mmap` take an `fd` for?' },
          } }],
      ],
      solution: [
        '`MAP_PRIVATE` gives a **copy-on-write** copy. Your writes stay private: other processes and the file never see them.',
        '`MAP_SHARED` makes writes visible to **other processes** that map the same object (and, for a file, they reach the file).',
        '`MAP_ANONYMOUS` maps memory not backed by any **file**. It starts zero-filled, and `fd` is passed as −1.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'shared-mem',
      title: 'Shared memory: shm_open + mmap',
      scene(s) {
        const aHdr = s.text('Process A', { x: 240, y: 52, size: 26, color: C.blue, visible: false });
        const code = s.code(
          'int fd = shm_open("/myshm",\n    O_CREAT | O_RDWR, 0600);\nftruncate(fd, 4096);\nvoid *p = mmap(NULL, 4096,\n    PROT_READ | PROT_WRITE,\n    MAP_SHARED, fd, 0);\nstrcpy(p, "hello from A");',
          { lang: 'c', x: 240, y: 78, size: 22, anchor: [0.5, 0], visible: false },
        );

        const bHdr = s.text('Process B', { x: 725, y: 52, size: 26, color: C.red, visible: false });
        const code2 = s.code(
          'int fd = shm_open("/myshm",\n    O_RDWR, 0);\nvoid *p = mmap(NULL, 4096,\n    PROT_READ | PROT_WRITE,\n    MAP_SHARED, fd, 0);\nprintf("%s\\n", (char *)p);\n// prints: hello from A',
          { lang: 'c', x: 725, y: 78, size: 22, anchor: [0.5, 0], visible: false },
        );

        // The shared page below both listings
        const sharedBox = s.rect(300, 396, 360, 94, { color: C.green, radius: 10, fill: FILL.green, visible: false });
        const sharedLbl = s.text('shared physical page', { x: 480, y: 426, size: 26, color: C.green, visible: false });
        const shmPath = s.text('/dev/shm/myshm', { font: 'mono', x: 480, y: 462, size: 24, color: C.ink, visible: false });

        const arrA = s.arrow(240, 330, 360, 396, { color: C.blue, width: 2.5, visible: false });
        const arrB = s.arrow(725, 330, 600, 396, { color: C.red, width: 2.5, visible: false });

        const note = s.text('One page, two writers: you add the locking (semaphores, atomics).', {
          x: 480, y: 535, size: 26, color: C.ink, visible: false,
        });

        return { aHdr, code, bHdr, code2, sharedBox, sharedLbl, shmPath, arrA, arrB, note };
      },
      steps: [
        {
          say: '`shm_open`{S H M open} creates a named shared memory object, a file in `/dev/shm`{dev S H M}. Process A creates it, sets its size with `ftruncate`{F truncate}, and maps it with `MAP_SHARED`{map shared}.',
          do: async (s, o) => {
            await s.all(o.aHdr.fadeIn(), o.code.fadeIn());
            await s.all(o.sharedBox.draw(), o.sharedLbl.fadeIn(), o.shmPath.fadeIn());
            await o.arrA.draw();
          },
        },
        {
          say: 'Process B opens the same name and maps it the same way. Now both processes\' PTEs point at the same physical page, so what A writes, B reads immediately, with no copying.',
          do: async (s, o) => {
            await s.all(o.bHdr.fadeIn(), o.code2.fadeIn());
            await o.arrB.draw();
            o.code.highlightLines([7]);
            o.code2.highlightLines([6]);
          },
        },
        {
          say: 'Under the hood it\'s the same `mmap`{m map} you already know, with `MAP_SHARED`{map shared}: both VMAs map the same pages of that file. The kernel adds no locking, so you synchronize with semaphores or atomics yourself.',
          do: async (s, o) => {
            o.code.clearHighlights();
            o.code2.clearHighlights();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'page-fault-path',
      title: 'The page fault path',
      scene(s) {
        const bx = 150; const bw = 400; const bh = 60;
        const steps = [
          { label: 'CPU raises data abort',     color: C.blue },
          { label: 'do_page_fault()',           color: C.red, mono: true },
          { label: 'find VMA (maple tree)',     color: C.red },
          { label: 'check permissions',         color: C.red },
          { label: 'allocate page / read file', color: C.red },
          { label: 'install PTE, return',       color: C.green },
        ].map((st, i) => ({ ...st, y: 40 + i * 84 }));

        const boxes = steps.map((st) => {
          const r = s.rect(bx, st.y, bw, bh, { color: st.color, radius: 8, fill: soft(st.color), visible: false });
          const t = s.text(st.label, { x: bx + bw / 2, y: st.y + bh / 2, size: 26, color: st.color, font: st.mono ? 'mono' : 'sans', visible: false });
          return { r, t };
        });

        const arrows = steps.slice(0, -1).map((st, i) => s.arrow(bx + bw / 2, st.y + bh, bx + bw / 2, steps[i + 1].y, { color: C.muted, width: 2, visible: false }));

        const side = (i, str) => {
          const y = steps[i].y + bh / 2;
          return {
            arrow: s.arrow(bx + bw, y, bx + bw + 56, y, { color: C.yellow, width: 2, visible: false }),
            text: s.text(str, { x: bx + bw + 68, y, size: 26, color: C.yellow, ...L, visible: false }),
          };
        };
        const noVma = side(2, 'no VMA → SIGSEGV');
        const badPerm = side(3, 'bad perms → SIGSEGV');

        return { boxes, arrows, noVma, badPerm };
      },
      steps: [
        {
          say: 'When a translation fails, or the access breaks the PTE\'s permissions, the CPU raises a fault. On AArch64 that\'s a data abort, or an instruction abort for a code fetch. The kernel routes it to `do_page_fault`{do page fault}.',
          do: async (s, o) => {
            await s.all(o.boxes[0].r.draw(), o.boxes[0].t.fadeIn());
            await o.arrows[0].draw();
            await s.all(o.boxes[1].r.draw(), o.boxes[1].t.fadeIn());
          },
        },
        {
          say: 'First the kernel looks up the faulting address in the maple tree. No VMA covers it? That\'s a segfault, `SIGSEGV`{sig seg V}. If a VMA exists, the kernel checks its permissions: a write to a read-only mapping is also `SIGSEGV`{sig seg V}.',
          do: async (s, o) => {
            await o.arrows[1].draw();
            await s.all(o.boxes[2].r.draw(), o.boxes[2].t.fadeIn());
            await s.all(o.noVma.arrow.draw(), o.noVma.text.fadeIn());
            await o.arrows[2].draw();
            await s.all(o.boxes[3].r.draw(), o.boxes[3].t.fadeIn());
            await s.all(o.badPerm.arrow.draw(), o.badPerm.text.fadeIn());
          },
        },
        {
          say: 'If the access is allowed, the kernel gets the page: a fresh zeroed page for anonymous memory, a page from the page cache for a file, or a copy for copy-on-write. It installs the PTE and returns to user space, where the faulting instruction runs again and succeeds.',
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
      prompt: 'A process runs:\n```\nvoid *a = mmap(NULL, 8192, PROT_READ, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);\nvoid *b = mmap(NULL, 4096, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0);\n```\nPages are 4 KB. In your work, describe the two new VMAs you expect in `/proc/<pid>/maps`: their size in pages, their permission string, and what the last letter means. Then the process forks and the child writes to `b`. Does the parent see the change? Answer **yes** or **no**.',
      answer: { type: 'text', accept: ['yes', 'yes, the parent sees it', 'yes, parent sees the write', 'parent sees the change'] },
      hints: [
        'The permission string has four letters: r, w, x, then `p` for MAP_PRIVATE or `s` for MAP_SHARED.',
        '8192 bytes is 2 pages; 4096 bytes is 1 page.',
        'A MAP_SHARED mapping stays shared across `fork`: parent and child map the same physical page.',
      ],
      solution: [
        'VMA for `a`: 2 pages, permissions `r--p` (read-only, private), no path since it is anonymous.',
        'VMA for `b`: 1 page, permissions `rw-s` (read-write, shared). A shared anonymous mapping is backed by an internal shmem file, so its path shows as `/dev/zero (deleted)`.',
        'After `fork`, `b` is still MAP_SHARED, so parent and child map the same physical page with no copy-on-write. The child\'s write is **visible to the parent**: the answer is **yes**.',
        'A write to `a` would not trigger copy-on-write at all: the VMA is read-only, so it raises `SIGSEGV`.',
      ],
      rubric: [
        { points: 2, test: 'Gives both VMAs: 2 pages `r--p` and 1 page `rw-s`' },
        { points: 2, test: 'Explains that MAP_SHARED stays shared after fork, so the parent sees the write' },
        { points: 1, test: 'Notes that writing to the PROT_READ mapping raises SIGSEGV' },
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'explain-cow',
      kind: 'explain',
      title: 'Explain: why copy-on-write?',
      say: 'Explain it back.',
      prompt: 'Why does Linux use copy-on-write for `fork()` instead of copying every page immediately? What would go wrong without it?',
      points: [
        'Without COW, `fork()` would have to allocate and copy every private page of the parent. For a process using 500 MB with 4 KB pages, that is about 128,000 pages: tens to hundreds of milliseconds, and twice the memory.',
        'Most of the time `fork()` is followed by `exec()`, which throws the whole address space away, so the copy would be wasted work.',
        'COW makes `fork()` cheap: the kernel copies the page tables, marks private writable pages read-only in both processes, and shares the physical pages until one side writes.',
        'The tradeoff is one page fault and one 4 KB copy per page that actually gets written. Most pages (code, shared libraries, read-only data) are never written, so they stay shared.',
      ],
    },
  ],
};
