/**
 * Lecture · Kernel memory allocation (os/PLAN.md § kernel-memory).
 * Buddy system, SLUB slab allocator, kmalloc vs vmalloc, folios, OOM killer.
 * Linux 6.12 on AArch64 with 4 KB pages (order 0 = one 4 KB page, MAX_PAGE_ORDER = 10).
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const R = { anchor: [0.5, 0.5] };
const L = { anchor: [0, 0.5], align: 'left' };
const TOP_LEFT = { anchor: [0, 0] };

const X0 = 64;          // left edge of the page strips
const U = 52;           // width of one page in the strips (16 pages = 832 px, x 64–896)

/** One row of power-of-2 blocks for the buddy picture: rects + labels, laid out left to right from X0. */
function buddyRow(s, blocks, y, { h = 52 } = {}) {
  const rects = [];
  const labels = [];
  let x = X0;
  for (const b of blocks) {
    const w = b.pages * U;
    rects.push(s.rect(x, y, w, h, { color: b.color, fill: b.fill, radius: 4, visible: false }));
    labels.push(s.text(b.label, { x: x + w / 2, y: y + h / 2, size: 24, color: b.color, ...R, visible: false }));
    x += w;
  }
  return { rects, labels, group: s.group(...rects, ...labels) };
}

const free = (pages, label) => ({ pages, label, color: C.muted, fill: 'none' });
const split = (pages, label) => ({ pages, label, color: C.blue, fill: FILL.blue });

/** Left edge of page i in the 16-page strips. */
const px = (i) => X0 + i * U;

// ---------------------------------------------------------------- lecture

export default {
  id: 'kernel-memory',
  title: 'Kernel memory allocation',
  goals: [
    'Understand the buddy system: splitting and merging power-of-2 blocks',
    'Know how SLUB slab allocation avoids internal fragmentation for small objects',
    'Distinguish kmalloc (physically contiguous) from vmalloc (virtually contiguous)',
    'Understand folios as the modern multi-page unit',
    'Know when and why the OOM killer fires',
  ],
  beats: [
    // ---- 1: buddy-system ----
    {
      id: 'buddy-system',
      title: 'The buddy allocator',
      scene(s) {
        const subtitle = s.text('Power-of-2 blocks: split on demand, merge on free', {
          x: 480, y: 50, size: 26, color: C.muted, ...R, visible: false,
        });

        const ROWS = [100, 190, 280, 370];
        const lvl0 = buddyRow(s, [split(16, 'order 4 (16 pages)')], ROWS[0]);
        const lvl1 = buddyRow(s, [split(8, 'order 3'), free(8, 'order 3')], ROWS[1]);
        const lvl2 = buddyRow(s, [split(4, 'order 2'), free(4, 'order 2'), free(8, 'order 3')], ROWS[2]);
        const lvl3 = buddyRow(s, [
          { pages: 2, label: 'order 1', color: C.green, fill: FILL.green },
          free(2, 'order 1'), free(4, 'order 2'), free(8, 'order 3'),
        ], ROWS[3]);

        // A yellow arrow from the middle of the block being split down to the next row, "split" beside it.
        const splitMark = (cx, row) => {
          const y1 = ROWS[row] + 54, y2 = ROWS[row + 1] - 2;
          return s.group(
            s.arrow(cx, y1, cx, y2, { color: C.yellow, width: 2.5, visible: false }),
            s.text('split', { x: cx + 12, y: (y1 + y2) / 2, size: 24, color: C.yellow, ...L, visible: false }),
          );
        };
        const split1 = splitMark(px(8), 0);
        const split2 = splitMark(px(4), 1);
        const split3 = splitMark(px(2), 2);

        const allocated = s.text('allocated', { x: px(1), y: ROWS[3] + 80, size: 24, color: C.green, ...R, visible: false });

        const note = s.text('Freed block + free buddy → one block of the next order', {
          x: 480, y: 500, size: 26, color: C.yellow, ...R, visible: false,
        });
        const orderNote = s.text('order n = 2ⁿ pages · we use 4 KB pages (Pi 5 kernel: 16 KB)', {
          x: 480, y: 548, size: 24, color: C.muted, ...R, visible: false,
        });

        return { subtitle, lvl0, lvl1, lvl2, lvl3, split1, split2, split3, allocated, note, orderNote };
      },
      steps: [
        {
          say: 'The kernel hands out physical memory in power-of-two blocks. A block of order $n${n} is $2^n${two to the n} contiguous pages, so this order-4 block is 16 pages. We use 4-kilobyte pages; the Pi 5 kernel uses 16-kilobyte pages.',
          do: async (s, o) => {
            await o.subtitle.fadeIn();
            await o.lvl0.group.fadeIn({ shift: [0, 10] });
            await o.orderNote.fadeIn();
          },
        },
        {
          say: 'Someone asks for 2 pages, but the only free block is order 4. So the allocator splits it into two order-3 halves. The two halves of a split are called buddies.',
          do: async (s, o) => {
            await o.split1.fadeIn();
            await o.lvl1.group.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Still too big. Split the left order-3 block into two order-2 buddies.',
          do: async (s, o) => {
            await o.split2.fadeIn();
            await o.lvl2.group.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'One more split gives two order-1 blocks of 2 pages each. One goes to the caller. Its buddy, and every other half left over, waits on the free list for its order.',
          do: async (s, o) => {
            await o.split3.fadeIn();
            await o.lvl3.group.fadeIn({ shift: [0, 10] });
            await o.allocated.fadeIn();
          },
        },
        {
          say: 'Later the caller frees its block. The allocator checks its buddy: if the buddy is free too, the two merge into one block of the next order, and the same check repeats one level up.',
          do: async (s, o) => {
            await o.allocated.fadeOut();
            await s.ring({ x: px(0), y: 370, w: 4 * U, h: 52 }, { color: C.yellow, shape: 'box', pad: 6 });
            await o.note.fadeIn({ shift: [0, 10] });
          },
        },
      ],
    },

    // ---- 2: buddy-example ----
    {
      id: 'buddy-example',
      title: 'Buddy example: allocate and free',
      scene(s) {
        const Y = 100, H = 56;

        // 16 page frames, numbered underneath
        const cells = Array.from({ length: 16 }, (_, i) =>
          s.rect(px(i), Y, U, H, { color: C.muted, fill: 'none', width: 1.5, visible: false }));
        const nums = Array.from({ length: 16 }, (_, i) =>
          s.text(`${i}`, { x: px(i) + U / 2, y: Y + H + 22, size: 24, color: C.muted, ...R, visible: false }));

        const block = (from, pages, color, fill, label) => ({
          rect: s.rect(px(from), Y, pages * U, H, { color, fill, radius: 4, visible: false }),
          label: s.text(label, { x: px(from) + (pages * U) / 2, y: Y + H / 2, size: 24, color, ...R, visible: false }),
        });
        const A = block(0, 4, C.blue, FILL.blue, 'A · 4 pages');
        const B = block(4, 2, C.red, FILL.red, 'B');
        const Cc = block(8, 8, C.teal, FILL.teal, 'C · 8 pages');
        const merged = block(4, 4, C.green, FILL.green, 'free · order 2');
        const D = block(4, 3, C.orange, FILL.orange, 'D · 3 used');
        const waste = s.rect(px(7), Y, U, H, { color: C.yellow, fill: FILL.yellow, radius: 4, visible: false });
        const wasteLbl = s.text('wasted', { x: px(7) + U / 2, y: Y + H + 58, size: 24, color: C.yellow, ...R, visible: false });

        const freeList = [
          'Free list: order 1 → pages 6–7',
          'Free list: order 2 → pages 4–7',
          'Free list: empty',
        ].map((t) => s.text(t, { x: 480, y: 270, size: 26, color: C.green, ...R, visible: false }));

        const mergeWhy = [
          s.text('B (4–5) and its buddy 6–7 are both free → merge into 4–7', { x: 480, y: 340, size: 24, color: C.yellow, ...R, visible: false }),
          s.text('The buddy of 4–7 is 0–3, still held by A → stop', { x: 480, y: 385, size: 24, color: C.muted, ...R, visible: false }),
        ];
        const fragWhy = [
          s.text('D asks for 3 pages → rounded up to order 2 = 4 pages', { x: 480, y: 340, size: 24, color: C.orange, ...R, visible: false }),
          s.text('Page 7 is allocated but unused: internal fragmentation', { x: 480, y: 385, size: 24, color: C.yellow, ...R, visible: false }),
        ];

        return { cells, nums, A, B, Cc, merged, D, waste, wasteLbl, freeList, mergeWhy, fragWhy };
      },
      steps: [
        {
          say: 'Here are 16 free physical pages, one order-4 block. A asks for 4 pages and gets an order-2 block, pages 0 to 3. B takes an order-1 block, pages 4 and 5. C takes order 3, pages 8 to 15. Only pages 6 and 7 are still free.',
          do: async (s, o) => {
            await s.all(...o.cells.map((c) => c.fadeIn()), ...o.nums.map((n) => n.fadeIn()));
            const take = (blk, from, pages) => s.all(
              blk.rect.fadeIn({ shift: [0, 10] }), blk.label.fadeIn(),
              ...o.cells.slice(from, from + pages).map((c) => c.fadeOut()),
            );
            await take(o.A, 0, 4);
            await take(o.B, 4, 2);
            await take(o.Cc, 8, 8);
            await o.freeList[0].fadeIn();
          },
        },
        {
          say: 'Now free B. Its buddy, pages 6 and 7, is free too, so the two merge into one order-2 block, pages 4 to 7. That block\'s buddy is pages 0 to 3, still held by A, so merging stops there.',
          do: async (s, o) => {
            await s.all(o.B.rect.fadeOut(), o.B.label.fadeOut());
            await o.mergeWhy[0].fadeIn();
            await s.all(o.merged.rect.fadeIn(), o.merged.label.fadeIn(), o.cells[6].fadeOut(), o.cells[7].fadeOut(),
              o.freeList[0].fadeOut(), o.freeList[1].fadeIn());
            await o.mergeWhy[1].fadeIn();
          },
        },
        {
          say: 'Now D asks for 3 pages. The buddy allocator only has power-of-two sizes, so D gets the whole order-2 block, and page 7 sits allocated but unused. That is internal fragmentation, and for a 64-byte object it is far worse: a whole 4-kilobyte page for 64 bytes.',
          do: async (s, o) => {
            await s.all(...o.mergeWhy.map((m) => m.fadeOut()), o.merged.rect.fadeOut(), o.merged.label.fadeOut());
            await s.all(o.D.rect.fadeIn(), o.D.label.fadeIn(), o.freeList[1].fadeOut(), o.freeList[2].fadeIn());
            await o.fragWhy[0].fadeIn();
            await s.all(o.waste.fadeIn(), o.wasteLbl.fadeIn());
            await o.fragWhy[1].fadeIn();
          },
        },
      ],
    },

    // ---- 3: try-buddy ----
    {
      id: 'try-buddy',
      kind: 'try',
      title: 'Buddy order for 3 pages',
      say: 'Think about how the buddy allocator rounds up.',
      prompt: 'You need 3 contiguous physical pages from the buddy allocator. What order block will it give you?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: 'Order 1 (2 pages)', why: 'Too small: an order-1 block is only 2 pages, and you need 3.' },
        { id: 'b', label: 'Order 2 (4 pages)', why: 'Right. The allocator rounds up to the next power of two: 3 pages → order 2 = 4 pages, with 1 page wasted.' },
        { id: 'c', label: 'Order 3 (8 pages)', why: 'It would fit, but it wastes 5 pages. The allocator gives the smallest order that fits.' },
        { id: 'd', label: 'Three separate order-0 pages', why: 'Three single pages need not be next to each other. You asked for contiguous pages, which means one block.' },
      ],
      hint: 'The buddy allocator only hands out blocks of $2^n$ pages. What is the smallest $n$ with $2^n \\ge 3$?',
      solution: [
        '$2^1 = 2 < 3$, so order 1 is too small.',
        '$2^2 = 4 \\ge 3$, so the allocator hands out an order-2 block of 4 pages.',
        'The fourth page is allocated but unused: one page of internal fragmentation.',
      ],
    },

    // ---- 4: slab-motivation ----
    {
      id: 'slab-motivation',
      title: 'Why slabs?',
      scene(s) {
        const pageLbl = s.text('One 4 KB page, cut into 64 slots of 64 bytes', { x: 480, y: 60, size: 26, color: C.blue, ...R, visible: false });
        const pageRect = s.rect(X0, 90, 832, 80, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });

        // The first 8 slots, then "…" for the other 56
        const SW = 88, GAP = 6;
        const slots = Array.from({ length: 8 }, (_, i) => {
          const sx = X0 + 12 + i * (SW + GAP);
          const used = i < 5;
          return s.group(
            s.rect(sx, 100, SW, 60, { color: used ? C.red : C.muted, fill: used ? FILL.red : 'none', radius: 4, visible: false }),
            s.text(used ? 'obj' : 'free', { x: sx + SW / 2, y: 130, size: 24, color: used ? C.red : C.muted, ...R, visible: false }),
          );
        });
        const more = s.text('…', { x: 854, y: 130, size: 30, color: C.blue, ...R, visible: false });

        const idea = s.text('Idea: pre-slice pages into fixed-size object slots', {
          x: 480, y: 215, size: 26, color: C.green, ...R, visible: false,
        });

        const buddyCost = s.text('Buddy: 64-byte object → a whole 4096-byte page → 98% wasted', {
          x: 480, y: 280, size: 26, color: C.red, ...R, visible: false,
        });
        const slabCost = s.text('Slab: 64-byte object → one 64-byte slot → almost nothing wasted', {
          x: 480, y: 325, size: 26, color: C.green, ...R, visible: false,
        });

        const code = s.code(
          'struct kmem_cache *c;\n' +
          'c = kmem_cache_create("my_obj", 64, 0, 0, NULL);\n' +
          'struct my_obj *p = kmem_cache_alloc(c, GFP_KERNEL);\n' +
          'kmem_cache_free(c, p);',
          { lang: 'c', x: X0, y: 380, size: 22, ...TOP_LEFT, visible: false },
        );

        return { pageLbl, pageRect, slots, more, idea, buddyCost, slabCost, code };
      },
      steps: [
        {
          say: 'The kernel creates thousands of small objects: inodes, dentries, network buffers. The buddy allocator\'s smallest unit is a whole 4-kilobyte page. The slab allocator pre-slices pages into fixed-size slots, here 64 slots of 64 bytes.',
          do: async (s, o) => {
            await s.all(o.pageRect.fadeIn({ shift: [0, 10] }), o.pageLbl.fadeIn());
            await s.stagger(o.slots.map((sl) => () => sl.fadeIn()), 120);
            await o.more.fadeIn();
            await o.idea.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Compare. From the buddy allocator, a 64-byte object costs a whole page: 98 percent waste. From a slab cache it costs one 64-byte slot.',
          do: async (s, o) => {
            await o.buddyCost.fadeIn({ shift: [-10, 0] });
            await o.slabCost.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'In code, you create a named cache once with `kmem_cache_create`{kmem cache create}, then take objects with `kmem_cache_alloc`{kmem cache alloc} and give them back with `kmem_cache_free`{kmem cache free}.',
          do: (s, o) => o.code.fadeIn(),
        },
      ],
    },

    // ---- 5: slub-allocator ----
    {
      id: 'slub-allocator',
      title: 'SLUB: the modern slab allocator',
      scene(s) {
        const subtitle = s.text('The only slab allocator in Linux 6.12 (SLAB was removed in 6.8)', {
          x: 480, y: 50, size: 24, color: C.muted, ...R, visible: false,
        });

        // Per-CPU active slab
        const cpu = s.group(
          s.rect(X0, 95, 370, 140, { color: C.blue, fill: FILL.blue, radius: 8, visible: false }),
          s.text('CPU 0: active slab', { x: X0 + 185, y: 130, size: 26, color: C.blue, ...R, visible: false }),
          s.text('freelist → • → • → NULL', { x: X0 + 185, y: 190, size: 24, color: C.blue, font: 'mono', ...R, visible: false }),
        );

        // Partial slabs
        const partial = s.group(
          s.rect(566, 95, 330, 140, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false }),
          s.text('Partial slabs', { x: 731, y: 125, size: 26, color: C.yellow, ...R, visible: false }),
          s.text('some slots still free', { x: 731, y: 165, size: 24, color: C.yellow, ...R, visible: false }),
          s.text('none left? → buddy', { x: 731, y: 203, size: 24, color: C.yellow, ...R, visible: false }),
        );
        const refill = s.group(
          s.arrow(560, 165, 440, 165, { color: C.muted, width: 2.5, visible: false }),
          s.text('refill', { x: 500, y: 140, size: 24, color: C.muted, ...R, visible: false }),
        );

        const props = [
          '• Slab metadata lives in the page descriptor (struct slab): no header',
          '• Caches with the same object size and flags are merged',
        ].map((text, i) => s.text(text, { x: X0, y: 285 + i * 45, size: 24, color: C.green, ...L, visible: false }));

        const slabinfo = s.code(
          '$ sudo cat /proc/slabinfo\n' +
          '# name       <active_objs> <num_objs> <objsize> ...\n' +
          'dentry            81234      82110       192 ...\n' +
          'kmalloc-64        25344      25600        64 ...',
          { lang: 'plain', x: X0, y: 380, size: 22, ...TOP_LEFT, visible: false },
        );

        return { subtitle, cpu, partial, refill, props, slabinfo };
      },
      steps: [
        {
          say: 'Linux uses SLUB, the unqueued slab allocator. Each CPU has an active slab with a freelist: a linked list of free slots, with each next pointer stored inside the free slot itself. Taking an object is one `cmpxchg`{compare and exchange} on the freelist head, with no lock.',
          do: async (s, o) => {
            await o.subtitle.fadeIn();
            await o.cpu.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'When the active slab runs out of free slots, SLUB refills from a partial slab, one that still has free slots: first from the CPU\'s own partial list, then from the memory node\'s. Only when there are no partial slabs left does it ask the buddy allocator for fresh pages.',
          do: async (s, o) => {
            await o.partial.fadeIn({ shift: [0, 10] });
            await o.refill.fadeIn();
          },
        },
        {
          say: 'SLUB is simpler than the old SLAB allocator. There is no separate slab header: the metadata lives in the page\'s own descriptor. Caches with the same object size and flags get merged. And `/proc/slabinfo`{slash proc slash slab info} lists every cache.',
          do: async (s, o) => {
            for (const p of o.props) await p.fadeIn({ shift: [-10, 0] });
            await o.slabinfo.fadeIn();
          },
        },
      ],
    },

    // ---- 6: blanks-kmalloc ----
    {
      id: 'blanks-kmalloc',
      kind: 'blanks',
      title: 'Fill in the blanks: kmalloc',
      say: 'Recall how kernel memory allocation layers work.',
      prompt: 'Complete each statement about kernel memory allocation.',
      lines: [
        [{ tex: '\\text{The buddy allocator manages physical pages in blocks of } \\blank{f1} \\text{ pages}', blanks: { f1: { answer: { type: 'text', value: '2^n', accept: ['2^n', '2ⁿ', '2^{n}', '2**n', 'power of 2', 'power of two', 'powers of 2', 'powers of two', '2 ^ n', 'power-of-2', 'power-of-two', 'powers-of-two'] }, width: 3, hint: 'The blocks are power-of-two sized.' } } }],
        [{ tex: '\\text{Small } \\texttt{kmalloc()} \\text{ requests come from the } \\blank{f2} \\text{ allocator}', blanks: { f2: { answer: { type: 'text', value: 'slab', accept: ['slab', 'SLUB', 'slab (SLUB)'] }, width: 3, hint: 'It allocates from pre-sliced caches, not directly from the buddy allocator.' } } }],
        [{ tex: '\\text{SLUB avoids locking on the fast path using per-}\\blank{f3} \\text{ freelists}', blanks: { f3: { answer: { type: 'text', value: 'CPU', accept: ['CPU', 'processor', 'core'] }, width: 2, hint: 'Each processor core has its own active slab.' } } }],
      ],
      solution: [
        'The buddy allocator uses blocks of **2ⁿ** pages (powers of two).',
        'Small `kmalloc()` requests come from the **slab** allocator (SLUB), which carves pages into fixed-size slots; requests above two pages go straight to the buddy allocator.',
        'SLUB uses per-**CPU** freelists, so the fast path needs only a lock-free `cmpxchg`.',
      ],
    },

    // ---- 7: kmalloc-vmalloc ----
    {
      id: 'kmalloc-vmalloc',
      title: 'kmalloc vs vmalloc',
      scene(s) {
        const VY = 150, RY = 300, H = 52;
        const OTHER = [0, 5, 7, 9, 10, 11, 13, 14];     // frames already used by someone else
        const K_PHYS = [1, 2, 3, 4];                    // kmalloc: one contiguous run
        const V_VIRT = [10, 11, 12, 13];                // vmalloc: contiguous virtual pages …
        const V_PHYS = [6, 8, 12, 15];                  // … backed by scattered frames

        const kHead = s.text('kmalloc: physically contiguous', { x: 230, y: 115, size: 24, color: C.blue, ...R, visible: false });
        const vHead = s.text('vmalloc: only virtually contiguous', { x: 688, y: 115, size: 24, color: C.red, ...R, visible: false });
        const virtLbl = s.text('virtual pages', { x: 454, y: VY + H / 2, size: 24, color: C.muted, ...R, visible: false });

        const ram = s.group(
          ...Array.from({ length: 16 }, (_, i) => s.rect(px(i), RY, U, H, {
            color: C.muted, fill: OTHER.includes(i) ? FILL.ink : 'none', width: 1.5, visible: false,
          })),
          s.text('Physical RAM (shaded frames: already in use)', { x: 480, y: RY + H + 28, size: 24, color: C.muted, ...R, visible: false }),
        );

        const mapping = (virt, phys, color, fill) => s.group(
          ...virt.map((v, i) => s.line(px(v) + U / 2, VY + H, px(phys[i]) + U / 2, RY, { color, width: 2, visible: false })),
          ...virt.map((v) => s.rect(px(v), VY, U, H, { color, fill, radius: 4, visible: false })),
          ...phys.map((p) => s.rect(px(p), RY, U, H, { color, fill, radius: 4, visible: false })),
        );
        const kMap = mapping(K_PHYS, K_PHYS, C.blue, FILL.blue);
        const vMap = mapping(V_VIRT, V_PHYS, C.red, FILL.red);

        // Comparison table
        const rows = [
          ['Max size', '4 MB (order 10, 4 KB pages)', 'limited by free memory'],
          ['Speed', 'fast: no page-table work', 'slower: maps every page'],
          ['Use for', 'small objects, DMA buffers', 'big buffers, module code'],
        ].map(([k, km, vm], i) => {
          const ry = 430 + i * 45;
          return s.group(
            s.text(k, { x: X0, y: ry, size: 24, color: C.muted, ...L, visible: false }),
            s.text(km, { x: 200, y: ry, size: 24, color: C.blue, ...L, visible: false }),
            s.text(vm, { x: 560, y: ry, size: 24, color: C.red, ...L, visible: false }),
          );
        });

        return { kHead, vHead, virtLbl, ram, kMap, vMap, rows };
      },
      steps: [
        {
          say: '`kmalloc`{k malloc} returns memory that is physically contiguous: these four virtual pages sit on four neighboring frames in RAM. It is fast, and a device can use it for DMA directly, but the buddy allocator caps it at order 10, 4 megabytes; with the Pi 5 and its 16-kilobyte pages it is order 11, 32 megabytes.',
          do: async (s, o) => {
            await o.ram.fadeIn();
            await s.all(o.kHead.fadeIn(), o.virtLbl.fadeIn());
            await o.kMap.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: '`vmalloc`{v malloc} takes whatever free frames it finds and maps them into one contiguous virtual range with page tables. That costs page-table setup and TLB entries, but it can build buffers far larger than any free contiguous run. Kernel modules are loaded into memory like this.',
          do: async (s, o) => {
            await o.vHead.fadeIn();
            await o.vMap.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Here is the trade-off at a glance. `kmalloc`{k malloc} is fast and physically contiguous but limited in size. `vmalloc`{v malloc} handles large allocations but pays for the page-table work.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => r.fadeIn({ shift: [-10, 0] })), 500),
        },
      ],
    },

    // ---- 8: gfp-flags ----
    {
      id: 'gfp-flags',
      title: 'GFP flags',
      scene(s) {
        const subtitle = s.text('Get Free Pages: what the allocator may do to find memory', {
          x: 480, y: 50, size: 24, color: C.muted, ...R, visible: false,
        });

        const flags = [
          ['GFP_KERNEL', 'Normal case: may sleep, reclaim, start I/O'],
          ['GFP_ATOMIC', 'Never sleeps (IRQ handlers, spinlocks). May fail.'],
          ['GFP_NOIO', 'May sleep and reclaim, but starts no I/O'],
          ['GFP_DMA', 'Only from ZONE_DMA, memory that old devices reach'],
          ['GFP_HIGHUSER', 'User-space pages (highmem only exists on 32-bit)'],
        ].map(([name, desc], i) => {
          const fy = 115 + i * 70;
          return s.group(
            s.code(name, { lang: 'plain', x: X0, y: fy, size: 24, anchor: [0, 0.5], visible: false }),
            s.text(desc, { x: 290, y: fy, size: 24, ...L, visible: false }),
          );
        });

        const rule = s.text('Rule of thumb: GFP_KERNEL, unless you cannot sleep → GFP_ATOMIC', {
          x: 480, y: 500, size: 26, color: C.yellow, ...R, visible: false,
        });

        return { subtitle, flags, rule };
      },
      steps: [
        {
          say: 'Every kernel allocation takes GFP flags, short for Get Free Pages. They tell the allocator what it may do to find memory. With `GFP_KERNEL`{GFP kernel}, the normal flag, it may sleep, reclaim pages and start I/O. `GFP_ATOMIC`{GFP atomic} is for code that cannot sleep, like interrupt handlers or code holding a spinlock: it can dip into emergency reserves, but it may fail.',
          do: async (s, o) => {
            await o.subtitle.fadeIn();
            await o.flags[0].fadeIn({ shift: [-10, 0] });
            await o.flags[1].fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: '`GFP_NOIO`{GFP no I O} may sleep but starts no I/O during reclaim, which the block layer needs to avoid deadlocking on itself. `GFP_DMA`{GFP DMA} takes memory from the low zone that old DMA devices can reach. `GFP_HIGHUSER`{GFP high user} is for pages mapped into user space.',
          do: async (s, o) => {
            await o.flags[2].fadeIn({ shift: [-10, 0] });
            await o.flags[3].fadeIn({ shift: [-10, 0] });
            await o.flags[4].fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Rule of thumb: use `GFP_KERNEL`{GFP kernel}, unless you are in a context that cannot sleep. Then use `GFP_ATOMIC`{GFP atomic}.',
          do: (s, o) => o.rule.fadeIn({ shift: [0, 10] }),
        },
      ],
    },

    // ---- 9: folios ----
    {
      id: 'folios',
      title: 'Folios',
      scene(s) {
        const subtitle = s.text('One type for a block of 2ⁿ contiguous pages (Linux 5.16+)', {
          x: 480, y: 50, size: 24, color: C.muted, ...R, visible: false,
        });

        // Old way: a struct page pointer could be any of these
        const old = s.group(
          s.text('Old: struct page *', { x: 240, y: 105, size: 26, color: C.red, ...R, visible: false }),
          ...Array.from({ length: 4 }, (_, i) => s.group(
            s.rect(80 + i * 82, 135, 76, 56, { color: C.red, fill: FILL.red, radius: 4, visible: false }),
            s.text('?', { x: 118 + i * 82, y: 163, size: 26, color: C.red, ...R, visible: false }),
          )),
          s.text('head, tail, or a single page?', { x: 240, y: 222, size: 24, color: C.red, ...R, visible: false }),
        );

        // New way: one folio covering the block
        const folio = s.group(
          s.text('New: struct folio *', { x: 720, y: 105, size: 26, color: C.green, ...R, visible: false }),
          s.rect(560, 135, 320, 56, { color: C.green, fill: FILL.green, radius: 8, visible: false }),
          s.text('one folio, 4 pages', { x: 720, y: 163, size: 24, color: C.green, ...R, visible: false }),
          s.text('never a tail page', { x: 720, y: 222, size: 24, color: C.green, ...R, visible: false }),
        );

        const benefits = [
          '• Type safety: a function taking a folio can never get a tail page',
          '• Large folios (16 KB up to 2 MB) for THP and the page cache',
          '• Less per-page work: one refcount and one LRU entry per folio',
        ].map((text, i) => s.text(text, { x: X0, y: 290 + i * 48, size: 24, color: C.green, ...L, visible: false }));

        const code = s.code(
          'struct folio *folio = filemap_get_folio(mapping, index);\n' +
          'if (IS_ERR(folio))\n' +
          '    return PTR_ERR(folio);\n' +
          'void *addr = kmap_local_folio(folio, offset);\n' +
          '/* ... read or write the data ... */\n' +
          'kunmap_local(addr);\n' +
          'folio_put(folio);',
          { lang: 'c', x: X0, y: 270, size: 22, ...TOP_LEFT, visible: false },
        );

        return { subtitle, old, folio, benefits, code };
      },
      steps: [
        {
          say: 'For decades, `struct page`{struct page} was the kernel\'s handle for memory. But a multi-page block is a compound page, and a page pointer could be its head, one of its tails, or a single page. Every function had to check.',
          do: async (s, o) => {
            await o.subtitle.fadeIn();
            await o.old.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Linux 5.16 introduced the folio: one handle for a whole block of contiguous pages, which by its type is never a tail page.',
          do: (s, o) => o.folio.fadeIn({ shift: [0, 10] }),
        },
        {
          say: 'Folios bring three wins. Type safety: a function that takes a folio cannot be handed a tail page. Large folios, from 16 kilobytes up to 2 megabytes, for transparent huge pages and the page cache. And less per-page work: one reference count and one LRU entry cover the whole folio.',
          do: async (s, o) => {
            for (const b of o.benefits) await b.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'By Linux 6.12 the page cache works in folios. You look one up with `filemap_get_folio`{file map get folio}, map it with `kmap_local_folio`{k map local folio}, and drop your reference with `folio_put`{folio put}.',
          do: async (s, o) => {
            await s.all(...o.benefits.map((b) => b.fadeOut()));
            await o.code.fadeIn();
          },
        },
      ],
    },

    // ---- 10: oom-killer ----
    {
      id: 'oom-killer',
      title: 'The OOM killer',
      scene(s) {
        const subtitle = s.text('Out Of Memory: what happens when reclaim cannot keep up', {
          x: 480, y: 50, size: 24, color: C.muted, ...R, visible: false,
        });

        // Memory gauge
        const gauge = s.group(
          s.rect(X0, 82, 832, 44, { color: C.muted, fill: 'none', radius: 8, visible: false }),
          s.rect(X0, 82, 800, 44, { color: C.red, fill: FILL.red, radius: 8, visible: false }),
          s.text('RAM 96% used', { x: 464, y: 104, size: 24, color: C.red, ...R, visible: false }),
        );

        // Escalation
        const ladder = [
          ['1. Drop clean page cache', C.green],
          ['2. Write back dirty pages, then drop them', C.yellow],
          ['3. Swap out anonymous pages', C.orange],
          ['4. Still not enough? OOM killer: SIGKILL one victim', C.red],
        ].map(([text, color], i) => s.text(text, { x: X0, y: 168 + i * 42, size: 26, color, ...L, visible: false }));

        const scoreLbl = s.text('Victim: the process with the highest oom_score', { x: X0, y: 352, size: 26, ...L, visible: false });
        const scoreItems = [
          '• Score ≈ memory used (RSS + swap + page tables), as a share of RAM',
          '• Bias it with /proc/<pid>/oom_score_adj, from -1000 to +1000',
          '• oom_score_adj = -1000: never killed',
        ].map((text, i) => s.text(text, { x: X0, y: 388 + i * 36, size: 24, color: C.muted, ...L, visible: false }));

        const dmesg = s.code(
          '[  432.118] Out of memory: Killed process 1234 (hungry)\n' +
          'total-vm:4096000kB, anon-rss:3800000kB, oom_score_adj:0',
          { lang: 'plain', x: 480, y: 515, size: 22, ...R, visible: false },
        );

        return { subtitle, gauge, ladder, scoreLbl, scoreItems, dmesg };
      },
      steps: [
        {
          say: 'When memory runs low, the kernel first reclaims: it drops clean page cache, writes back dirty pages so they can be dropped too, and swaps out anonymous pages. If none of that frees enough, the OOM killer fires.',
          do: async (s, o) => {
            await o.subtitle.fadeIn();
            await o.gauge.fadeIn();
            for (const st of o.ladder) await st.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'It kills the process with the highest `oom_score`{oom score}, which is roughly the share of memory the process holds. You bias the score with `oom_score_adj`{oom score adj} in `/proc`{slash proc}: minus 1000 means "never kill this process."',
          do: async (s, o) => {
            await o.scoreLbl.fadeIn();
            for (const item of o.scoreItems) await item.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Each kill is logged, so `dmesg`{d mesg} shows which process died and how much memory it held.',
          do: (s, o) => o.dmesg.fadeIn(),
        },
      ],
    },

    // ---- 11: workout-buddy ----
    {
      id: 'workout-buddy',
      kind: 'workout',
      title: 'Work it out: buddy splits',
      say: 'Trace the buddy allocator step by step.',
      prompt: 'You have one free order-5 block (32 pages). You need to allocate 5 contiguous pages.\n\n' +
        '1. What order block does the allocator give you?\n' +
        '2. How many splits are needed?\n' +
        '3. After the allocation, list the free blocks (by order) on the free lists.',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Round 5 pages up to the next power of 2.',
        '$2^3 = 8 \\ge 5$, so you need an order-3 block.',
        'Split: order 5 → two order 4. Split one order 4 → two order 3. Hand out one order 3.',
      ],
      solution: [
        '**Order needed:** $2^2 = 4 < 5$, so order 2 is too small. $2^3 = 8 \\ge 5$, so order 3.',
        '**Split 1:** order 5 (32 pages) → order 4 (16) + order 4 (16).',
        '**Split 2:** order 4 (16) → order 3 (8) + order 3 (8).',
        '**Hand out** one order-3 block (8 pages): 3 of its pages are wasted (internal fragmentation).',
        '**Free lists:** one order-4 block (16 pages) + one order-3 block (8 pages) = 24 pages free.',
      ],
      rubric: [
        'Identifies order 3 (8 pages) as the block handed out.',
        'Shows 2 splits: order 5 → 4, then order 4 → 3.',
        'Lists both remaining free blocks: one order 4 and one order 3.',
      ],
    },

    // ---- 12: explain-slab ----
    {
      id: 'explain-slab',
      kind: 'explain',
      title: 'Explain it back: slab allocation',
      say: 'In your own words, explain why the kernel uses a slab allocator on top of the buddy system.',
      prompt: 'Why does the kernel need the slab allocator? Why not just use the buddy system for everything?',
      points: [
        'The buddy system allocates whole pages (minimum 4 KB), so small objects waste most of the page.',
        'The slab allocator carves pages into fixed-size slots matching common kernel object sizes.',
        'This virtually eliminates internal fragmentation for small, frequently allocated objects.',
        'Slab caches can run a constructor once per object and keep freed objects in that state, so reallocation is cheap.',
        'Per-CPU freelists (SLUB) make the common allocation path lock-free.',
      ],
    },
  ],
};
