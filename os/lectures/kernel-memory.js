/**
 * Lecture · Kernel memory allocation (os/PLAN.md § kernel-memory).
 * Buddy system, SLUB slab allocator, kmalloc vs vmalloc, folios, OOM killer.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const R = { anchor: [0.5, 0.5] };
const L = { x: 50, anchor: [0, 0.5] };

/** Draw a row of power-of-2 blocks for buddy visualisation. */
function buddyBlocks(s, blocks, { x, y, unitW = 48, h = 50, visible = false } = {}) {
  const mobs = [];
  let cx = x;
  for (const b of blocks) {
    const w = b.pages * unitW;
    const rect = s.rect(cx, y, w, h, { color: b.color, fill: b.fill, radius: 4, visible });
    const lbl = s.text(b.label, { x: cx + w / 2, y: y + h / 2, size: b.pages >= 2 ? 20 : 16, color: b.color, ...R, visible });
    mobs.push(rect, lbl);
    cx += w;
  }
  return s.group(...mobs);
}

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
        const title = s.tex('\\text{Buddy system}', { x: 480, y: 36, size: 42, ...R, visible: false });
        const subtitle = s.text('Power-of-2 blocks, split on demand, merge on free', {
          x: 480, y: 78, size: 24, color: C.muted, ...R, visible: false,
        });

        // Show a 16-page block being split
        // Level 0: one 16-page block
        const lvl0 = buddyBlocks(s, [
          { pages: 16, label: 'order 4 (16 pages)', color: C.blue, fill: FILL.blue },
        ], { x: 96, y: 130, visible: false });

        // Level 1: split into 2×8
        const lvl1 = buddyBlocks(s, [
          { pages: 8, label: 'order 3', color: C.blue, fill: FILL.blue },
          { pages: 8, label: 'order 3', color: C.muted, fill: 'none' },
        ], { x: 96, y: 210, visible: false });

        // Level 2: split left 8 into 2×4
        const lvl2 = buddyBlocks(s, [
          { pages: 4, label: 'order 2', color: C.blue, fill: FILL.blue },
          { pages: 4, label: 'order 2', color: C.muted, fill: 'none' },
          { pages: 8, label: 'order 3', color: C.muted, fill: 'none' },
        ], { x: 96, y: 290, visible: false });

        // Level 3: split left 4 into 2×2
        const lvl3 = buddyBlocks(s, [
          { pages: 2, label: 'ord 1', color: C.blue, fill: FILL.blue },
          { pages: 2, label: 'ord 1', color: C.muted, fill: 'none' },
          { pages: 4, label: 'order 2', color: C.muted, fill: 'none' },
          { pages: 8, label: 'order 3', color: C.muted, fill: 'none' },
        ], { x: 96, y: 370, visible: false });

        // Arrows between levels
        const arr1 = s.arrow(480, 180, 480, 205, { color: C.yellow, width: 2, visible: false });
        const arr2 = s.arrow(288, 260, 288, 285, { color: C.yellow, width: 2, visible: false });
        const arr3 = s.arrow(192, 340, 192, 365, { color: C.yellow, width: 2, visible: false });

        const splitLabel = s.text('split', { x: 500, y: 192, size: 18, color: C.yellow, ...L, visible: false });
        const splitLabel2 = s.text('split', { x: 308, y: 272, size: 18, color: C.yellow, ...L, visible: false });
        const splitLabel3 = s.text('split', { x: 212, y: 352, size: 18, color: C.yellow, ...L, visible: false });

        const note = s.text('Each split produces two buddies. Free a block → merge with its buddy if also free.', {
          x: 480, y: 460, size: 24, color: C.green, ...R, visible: false,
        });

        const orderNote = s.text('order n = 2ⁿ contiguous pages   (order 0 = 1 page = 4 KB)', {
          x: 480, y: 510, size: 22, color: C.muted, ...R, visible: false,
        });

        return { title, subtitle, lvl0, lvl1, lvl2, lvl3, arr1, arr2, arr3, splitLabel, splitLabel2, splitLabel3, note, orderNote };
      },
      steps: [
        {
          say: 'The kernel manages physical memory in power-of-two blocks called orders. Order $n${n} means $2^n${two to the n} contiguous pages. The buddy allocator starts with large blocks and splits them on demand.',
          do: async (s, o) => {
            await o.title.write();
            await o.subtitle.fadeIn();
            await o.lvl0.fadeIn({ shift: [0, 10] });
            await o.orderNote.fadeIn();
          },
        },
        {
          say: 'Need 2 pages? Start from the smallest block that fits. Split the order-4 block into two order-3 buddies.',
          do: async (s, o) => {
            await o.arr1.fadeIn();
            await o.splitLabel.fadeIn();
            await o.lvl1.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Still too big. Split the left order-3 into two order-2 blocks.',
          do: async (s, o) => {
            await o.arr2.fadeIn();
            await o.splitLabel2.fadeIn();
            await o.lvl2.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'One more split gives us two order-1 blocks — each is 2 pages. Hand one to the caller, keep the other on the free list. When a block is freed, the allocator checks whether its buddy is also free. If so, they merge back into the larger order. This is the buddy system.',
          do: async (s, o) => {
            await o.arr3.fadeIn();
            await o.splitLabel3.fadeIn();
            await o.lvl3.fadeIn({ shift: [0, 10] });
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
        const title = s.tex('\\text{Allocate and free}', { x: 480, y: 36, size: 38, ...R, visible: false });

        // 16-page memory strip
        const unitW = 48;
        const baseX = 96, baseY = 120;
        const pages = Array.from({ length: 16 }, (_, i) => {
          const rect = s.rect(baseX + i * unitW, baseY, unitW, 50, {
            color: C.muted, fill: 'none', width: 1, visible: false,
          });
          const lbl = s.text(`${i}`, { x: baseX + i * unitW + unitW / 2, y: baseY + 55 + 10, size: 16, color: C.muted, ...R, visible: false });
          return { rect, lbl };
        });

        // Overlay rects for allocations
        const allocA = s.rect(baseX, baseY, 4 * unitW, 50, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const lblA = s.text('A (4 pages)', { x: baseX + 2 * unitW, y: baseY + 25, size: 20, color: C.blue, ...R, visible: false });

        const allocB = s.rect(baseX + 4 * unitW, baseY, 2 * unitW, 50, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const lblB = s.text('B (2)', { x: baseX + 5 * unitW, y: baseY + 25, size: 20, color: C.red, ...R, visible: false });

        const allocC = s.rect(baseX + 8 * unitW, baseY, 8 * unitW, 50, { color: C.teal, fill: FILL.teal, radius: 4, visible: false });
        const lblC = s.text('C (8 pages)', { x: baseX + 12 * unitW, y: baseY + 25, size: 20, color: C.teal, ...R, visible: false });

        // Free list state labels
        const state1 = s.text('Free: [6–7] order 1, [8–15] order 3', {
          x: 480, y: 230, size: 22, color: C.green, ...R, visible: false,
        });
        const state2 = s.text('Free B → [4–5] free, buddy [6–7] free → merge → [4–7] order 2', {
          x: 480, y: 280, size: 22, color: C.yellow, ...R, visible: false,
        });

        // After freeing B — show merged block
        const merged = s.rect(baseX + 4 * unitW, baseY + 90, 4 * unitW, 50, {
          color: C.green, fill: FILL.green, radius: 4, visible: false,
        });
        const mergedLbl = s.text('merged order 2', { x: baseX + 6 * unitW, y: baseY + 115, size: 20, color: C.green, ...R, visible: false });

        const frag = s.text('Problem: request for 3 pages? Must round up to order 2 (4 pages). Internal fragmentation.', {
          x: 480, y: 430, size: 22, color: C.red, ...R, visible: false,
        });

        return { title, pages, allocA, lblA, allocB, lblB, allocC, lblC, state1, state2, merged, mergedLbl, frag };
      },
      steps: [
        {
          say: 'Here are 16 physical pages. We allocate A as 4 pages, that is order 2. Then B as 2 pages, order 1. Then C grabs 8 pages, order 3.',
          do: async (s, o) => {
            await o.title.write();
            for (const p of o.pages) { p.rect.fadeIn(); p.lbl.fadeIn(); }
            await o.allocA.fadeIn({ shift: [0, 10] });
            await o.lblA.fadeIn();
            await o.allocB.fadeIn({ shift: [0, 10] });
            await o.lblB.fadeIn();
            await o.allocC.fadeIn({ shift: [0, 10] });
            await o.lblC.fadeIn();
            await o.state1.fadeIn();
          },
        },
        {
          say: 'Now free B. Pages 4 and 5 go back. Their buddy, pages 6 and 7, is also free — so the allocator merges them into one order-2 block. That is the beauty of the buddy system: automatic coalescing.',
          do: async (s, o) => {
            await o.allocB.fadeOut();
            await o.lblB.fadeOut();
            await o.state2.fadeIn({ shift: [0, 10] });
            await o.merged.fadeIn({ shift: [0, 10] });
            await o.mergedLbl.fadeIn();
          },
        },
        {
          say: 'But notice the problem. If you need 3 pages, you must round up to 4 — a whole order-2 block. That wasted page is internal fragmentation. For small objects like a 64-byte `struct task_struct`{task struct}, the buddy system wastes almost an entire page. We need something better for small allocations.',
          do: (s, o) => o.frag.fadeIn({ shift: [0, 10] }),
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
      answer: { type: 'text', value: '2', accept: ['2'] },
      choices: [
        { id: 'a', label: 'Order 1 (2 pages)', why: 'Too small — 2 pages cannot hold 3 pages of data.' },
        { id: 'b', label: 'Order 2 (4 pages)', why: 'Correct! The buddy allocator rounds up to the next power of 2. 3 pages → order 2 = 4 pages (1 page wasted).' },
        { id: 'c', label: 'Order 3 (8 pages)', why: 'That would work but wastes 5 pages. The allocator picks the smallest fitting order.' },
        { id: 'd', label: 'Order 0 (1 page) × 3', why: 'The buddy allocator deals in single contiguous blocks, not lists of individual pages.' },
      ],
      hint: 'The buddy allocator only hands out blocks of $2^n$ pages. What is the smallest $n$ where $2^n \\ge 3$?',
      solution: [
        '$2^1 = 2 < 3$, so order 1 is too small.',
        '$2^2 = 4 \\ge 3$, so order 2 is the answer.',
        'One page of internal fragmentation — unavoidable with the buddy system.',
      ],
    },

    // ---- 4: slab-motivation ----
    {
      id: 'slab-motivation',
      title: 'Why slabs?',
      scene(s) {
        const title = s.tex('\\text{Slab allocation}', { x: 480, y: 36, size: 42, ...R, visible: false });

        // A page divided into tiny objects
        const pageRect = s.rect(100, 110, 760, 80, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const pageLbl = s.text('One 4 KB page', { x: 480, y: 100, size: 22, color: C.blue, ...R, visible: false });

        // 8 object slots inside the page
        const slotW = 90;
        const slots = Array.from({ length: 8 }, (_, i) => {
          const sx = 110 + i * slotW + i * 5;
          const rect = s.rect(sx, 120, slotW, 60, {
            color: i < 5 ? C.red : C.muted,
            fill: i < 5 ? FILL.red : 'none',
            radius: 4, visible: false,
          });
          const lbl = s.text(i < 5 ? `obj ${i}` : 'free', {
            x: sx + slotW / 2, y: 150, size: 16,
            color: i < 5 ? C.red : C.muted, ...R, visible: false,
          });
          return { rect, lbl };
        });

        const idea = s.text('Idea: pre-slice pages into fixed-size object slots', {
          x: 480, y: 230, size: 26, color: C.green, ...R, visible: false,
        });

        // Comparison
        const buddyCost = s.text('Buddy: 64-byte struct → 4096-byte page → 98% waste', {
          x: 480, y: 300, size: 24, color: C.red, ...R, visible: false,
        });
        const slabCost = s.text('Slab: 64-byte struct → 64-byte slot → ~0% waste', {
          x: 480, y: 345, size: 24, color: C.green, ...R, visible: false,
        });

        const caches = s.code(
          'struct kmem_cache *task_cache;\n' +
          'task_cache = kmem_cache_create("task_struct",\n' +
          '    sizeof(struct task_struct), 0, 0, NULL);\n' +
          'struct task_struct *p = kmem_cache_alloc(task_cache, GFP_KERNEL);',
          { lang: 'c', x: 100, y: 390, size: 20, visible: false },
        );

        return { title, pageRect, pageLbl, slots, idea, buddyCost, slabCost, caches };
      },
      steps: [
        {
          say: 'The kernel creates thousands of small objects: task structs, inodes, dentries. Using the buddy allocator for a 64-byte object wastes almost an entire 4 K page. The slab allocator solves this by pre-slicing pages into fixed-size slots.',
          do: async (s, o) => {
            await o.title.write();
            await o.pageRect.fadeIn({ shift: [0, 10] });
            await o.pageLbl.fadeIn();
            for (const sl of o.slots) { sl.rect.fadeIn(); sl.lbl.fadeIn(); }
            await o.idea.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'Compare: the buddy allocator gives a 64-byte object a whole 4 K page — 98 percent waste. A slab cache gives it a 64-byte slot. Almost zero waste. The kernel creates named caches with `kmem_cache_create`{kmem cache create} and allocates from them with `kmem_cache_alloc`{kmem cache alloc}.',
          do: async (s, o) => {
            await o.buddyCost.fadeIn({ shift: [-10, 0] });
            await o.slabCost.fadeIn({ shift: [-10, 0] });
            await o.caches.fadeIn();
          },
        },
      ],
    },

    // ---- 5: slub-allocator ----
    {
      id: 'slub-allocator',
      title: 'SLUB: the modern slab allocator',
      scene(s) {
        const title = s.tex('\\text{SLUB}', { x: 480, y: 36, size: 42, ...R, visible: false });
        const subtitle = s.text('The unqueued slab allocator (default since Linux 2.6.23)', {
          x: 480, y: 78, size: 22, color: C.muted, ...R, visible: false,
        });

        // Per-CPU slab
        const cpuRect = s.rect(80, 130, 380, 120, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const cpuLbl = s.text('CPU 0 active slab', { x: 270, y: 150, size: 22, color: C.blue, ...R, visible: false });
        const freelist = s.text('freelist → slot → slot → slot → NULL', {
          x: 270, y: 200, size: 18, color: C.blue, font: 'mono', ...R, visible: false,
        });

        // Partial list
        const partialRect = s.rect(500, 130, 380, 120, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false });
        const partialLbl = s.text('Partial slabs (node list)', { x: 690, y: 150, size: 22, color: C.yellow, ...R, visible: false });
        const partialDetail = s.text('some slots used, some free', {
          x: 690, y: 200, size: 18, color: C.yellow, ...R, visible: false,
        });

        const arrow = s.arrow(460, 190, 500, 190, { color: C.muted, width: 2, visible: false });
        const arrowLbl = s.text('slab full → grab partial', { x: 480, y: 170, size: 16, color: C.muted, ...R, visible: false });

        // Key properties
        const props = [
          'No per-slab metadata struct — metadata stored in the struct page itself',
          'Per-CPU freelists avoid locking on the fast path (cmpxchg)',
          'Merges caches with the same object size automatically',
        ].map((text, i) =>
          s.text('• ' + text, { x: 80, y: 300 + i * 45, size: 22, color: C.green, ...L, width: 820, visible: false }),
        );

        const slabinfo = s.code(
          '$ cat /proc/slabinfo\n' +
          '# name    <active_objs> <num_objs> <objsize> ...\n' +
          'task_struct      320      384      7616 ...\n' +
          'dentry          8192     8448       192 ...',
          { lang: 'text', x: 80, y: 450, size: 18, visible: false },
        );

        return { title, subtitle, cpuRect, cpuLbl, freelist, partialRect, partialLbl, partialDetail, arrow, arrowLbl, props, slabinfo };
      },
      steps: [
        {
          say: 'Linux uses SLUB — the unqueued slab allocator. Each CPU has an active slab with a freelist: a linked list of available slots embedded in the objects themselves. Allocation is just a `cmpxchg`{compare and exchange} on the freelist pointer — no lock needed.',
          do: async (s, o) => {
            await o.title.write();
            await o.subtitle.fadeIn();
            await o.cpuRect.fadeIn({ shift: [0, 10] });
            await o.cpuLbl.fadeIn();
            await o.freelist.fadeIn();
          },
        },
        {
          say: 'When the active slab is full, SLUB grabs a partial slab from the node list — one that still has free slots. Only when no partials remain does it ask the buddy allocator for new pages.',
          do: async (s, o) => {
            await o.partialRect.fadeIn({ shift: [0, 10] });
            await o.partialLbl.fadeIn();
            await o.partialDetail.fadeIn();
            await o.arrow.fadeIn();
            await o.arrowLbl.fadeIn();
          },
        },
        {
          say: 'SLUB is simpler than the old SLAB allocator. No separate metadata structs — it stores everything in `struct page`{struct page} itself. It automatically merges caches with the same object size. You can inspect slab statistics in `/proc/slabinfo`{slash proc slash slabinfo}.',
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
        [{ tex: '\\text{The buddy allocator manages physical pages in blocks of } \\blank{f1} \\text{ pages}', blanks: { f1: { answer: { type: 'text', value: '2^n', accept: ['2^n'] }, width: 3, hint: 'The blocks are power-of-two sized.' } } }],
        [{ tex: '\\texttt{kmalloc()} \\text{ uses the } \\blank{f2} \\text{ allocator under the hood}', blanks: { f2: { answer: { type: 'text', value: 'slab', accept: ['slab'] }, width: 3, hint: 'It allocates from pre-sliced caches, not directly from the buddy allocator.' } } }],
        [{ tex: '\\text{SLUB avoids locking on the fast path using per-}\\blank{f3} \\text{ freelists}', blanks: { f3: { answer: { type: 'text', value: 'CPU', accept: ['CPU'] }, width: 2, hint: 'Each processor core has its own active slab.' } } }],
      ],
      solution: [
        'The buddy allocator uses blocks of **2ⁿ** pages (powers of two).',
        '`kmalloc()` uses the **slab** allocator (specifically SLUB) which carves pages into fixed-size slots.',
        'SLUB uses per-**CPU** freelists so the fast path needs only a lock-free `cmpxchg`.',
      ],
    },

    // ---- 7: kmalloc-vmalloc ----
    {
      id: 'kmalloc-vmalloc',
      title: 'kmalloc vs vmalloc',
      scene(s) {
        const title = s.tex('\\texttt{kmalloc} \\text{ vs } \\texttt{vmalloc}', { x: 480, y: 36, size: 38, ...R, visible: false });

        // Physical memory layout for kmalloc
        const kmallocLbl = s.text('kmalloc — physically contiguous', {
          x: 240, y: 100, size: 22, color: C.blue, ...R, visible: false,
        });
        const kPages = Array.from({ length: 4 }, (_, i) =>
          s.rect(100 + i * 80, 120, 75, 55, { color: C.blue, fill: FILL.blue, radius: 4, visible: false }),
        );
        const kArrow = s.line(100, 155, 420, 155, { stroke: C.blue, strokeWidth: 3, visible: false });

        // Physical memory for vmalloc — scattered
        const vmallocLbl = s.text('vmalloc — virtually contiguous, physically scattered', {
          x: 680, y: 100, size: 22, color: C.red, ...R, visible: false,
        });
        const vPagePositions = [520, 620, 720, 820];
        const vPages = vPagePositions.map((px, i) =>
          s.rect(px, 120, 75, 55, { color: C.red, fill: FILL.red, radius: 4, visible: false }),
        );

        // Physical RAM strip
        const ramLbl = s.text('Physical RAM', { x: 480, y: 230, size: 22, color: C.muted, ...R, visible: false });
        const ramRect = s.rect(60, 250, 840, 50, { color: C.muted, fill: 'none', radius: 4, visible: false });

        // kmalloc frames contiguous in RAM
        const kInRam = s.rect(160, 255, 200, 40, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const kInRamLbl = s.text('kmalloc', { x: 260, y: 275, size: 18, color: C.blue, ...R, visible: false });

        // vmalloc frames scattered in RAM
        const vInRam = [120, 400, 580, 780].map(px =>
          s.rect(px, 255, 40, 40, { color: C.red, fill: FILL.red, radius: 4, visible: false }),
        );

        // Comparison table
        const rows = [
          { k: 'Max size', km: '~4 MB (order 10)', vm: 'Limited by address space' },
          { k: 'Speed', km: 'Fast (no page table setup)', vm: 'Slower (must map pages)' },
          { k: 'Use for', km: 'Small buffers, DMA', vm: 'Large buffers, module code' },
        ].map((row, i) => {
          const ry = 350 + i * 40;
          return {
            label: s.text(row.k, { x: 60, y: ry, size: 20, color: C.muted, ...L, visible: false }),
            km: s.text(row.km, { x: 280, y: ry, size: 20, color: C.blue, ...L, visible: false }),
            vm: s.text(row.vm, { x: 580, y: ry, size: 20, color: C.red, ...L, visible: false }),
          };
        });

        return { title, kmallocLbl, kPages, kArrow, vmallocLbl, vPages, ramLbl, ramRect, kInRam, kInRamLbl, vInRam, rows };
      },
      steps: [
        {
          say: '`kmalloc`{k malloc} returns physically contiguous memory. The pages sit next to each other in RAM. This is fast and essential for DMA, but the buddy system limits it to about 4 megabytes.',
          do: async (s, o) => {
            await o.title.write();
            await o.kmallocLbl.fadeIn();
            for (const p of o.kPages) p.fadeIn();
            await o.kArrow.fadeIn();
            await o.ramLbl.fadeIn();
            await o.ramRect.fadeIn();
            await o.kInRam.fadeIn({ shift: [0, 10] });
            await o.kInRamLbl.fadeIn();
          },
        },
        {
          say: '`vmalloc`{v malloc} maps scattered physical pages into a contiguous virtual range using page tables. Slower to set up, but can allocate much larger buffers. Module code and large kernel buffers use `vmalloc`{v malloc}.',
          do: async (s, o) => {
            await o.vmallocLbl.fadeIn();
            for (const p of o.vPages) p.fadeIn();
            for (const p of o.vInRam) p.fadeIn();
          },
        },
        {
          say: 'Here is the trade-off at a glance. `kmalloc`{k malloc} is fast and contiguous but limited in size. `vmalloc`{v malloc} handles large allocations but pays for page table manipulation.',
          do: async (s, o) => {
            for (const row of o.rows) {
              row.label.fadeIn();
              row.km.fadeIn();
              await row.vm.fadeIn();
            }
          },
        },
      ],
    },

    // ---- 8: gfp-flags ----
    {
      id: 'gfp-flags',
      title: 'GFP flags',
      scene(s) {
        const title = s.tex('\\text{GFP flags}', { x: 480, y: 36, size: 42, ...R, visible: false });
        const subtitle = s.text('Get Free Pages — telling the allocator what you can tolerate', {
          x: 480, y: 78, size: 22, color: C.muted, ...R, visible: false,
        });

        const flags = [
          { name: 'GFP_KERNEL', desc: 'Normal allocation. Can sleep, can reclaim.', color: C.blue },
          { name: 'GFP_ATOMIC', desc: 'Cannot sleep — for interrupt handlers. May fail.', color: C.red },
          { name: 'GFP_NOIO', desc: 'No I/O during reclaim (avoids deadlock in block layer).', color: C.orange },
          { name: 'GFP_DMA', desc: 'Must come from DMA-capable zone (low physical addresses).', color: C.teal },
          { name: 'GFP_HIGHUSER', desc: 'User page, may come from high memory (32-bit legacy).', color: C.muted },
        ].map((f, i) => {
          const fy = 130 + i * 70;
          return {
            name: s.code(f.name, { lang: 'c', x: 80, y: fy, size: 24, visible: false }),
            desc: s.text(f.desc, { x: 320, y: fy + 8, size: 20, color: f.color, ...L, width: 600, visible: false }),
          };
        });

        const rule = s.text('Rule of thumb: use GFP_KERNEL unless in atomic context, then GFP_ATOMIC.', {
          x: 480, y: 510, size: 24, color: C.yellow, ...R, visible: false,
        });

        return { title, subtitle, flags, rule };
      },
      steps: [
        {
          say: 'Every kernel allocation takes a GFP flag — Get Free Pages. It tells the allocator what the caller can tolerate. `GFP_KERNEL`{GFP kernel} is the normal flag: the allocator may sleep, reclaim pages, even swap. `GFP_ATOMIC`{GFP atomic} is for interrupt handlers that cannot sleep — it may fail if memory is tight.',
          do: async (s, o) => {
            await o.title.write();
            await o.subtitle.fadeIn();
            await o.flags[0].name.fadeIn();
            await o.flags[0].desc.fadeIn();
            await o.flags[1].name.fadeIn();
            await o.flags[1].desc.fadeIn();
          },
        },
        {
          say: '`GFP_NOIO`{GFP no I O} prevents I/O during reclaim — essential in the block layer to avoid deadlock. `GFP_DMA`{GFP DMA} restricts allocation to low physical addresses that legacy DMA controllers can reach. Rule of thumb: use `GFP_KERNEL`{GFP kernel} unless you are in atomic context.',
          do: async (s, o) => {
            await o.flags[2].name.fadeIn();
            await o.flags[2].desc.fadeIn();
            await o.flags[3].name.fadeIn();
            await o.flags[3].desc.fadeIn();
            await o.flags[4].name.fadeIn();
            await o.flags[4].desc.fadeIn();
            await o.rule.fadeIn({ shift: [0, 10] });
          },
        },
      ],
    },

    // ---- 9: folios ----
    {
      id: 'folios',
      title: 'Folios',
      scene(s) {
        const title = s.tex('\\text{Folios}', { x: 480, y: 36, size: 42, ...R, visible: false });
        const subtitle = s.text('The modern replacement for compound pages (Linux 5.16+)', {
          x: 480, y: 78, size: 22, color: C.muted, ...R, visible: false,
        });

        // Old way: struct page confusion
        const oldLbl = s.text('Old: struct page', { x: 240, y: 130, size: 24, color: C.red, ...R, visible: false });
        const oldPages = Array.from({ length: 4 }, (_, i) =>
          s.rect(100 + i * 80, 155, 75, 50, { color: C.red, fill: FILL.red, radius: 4, visible: false }),
        );
        const oldQ = s.text('Is this the head page? A tail page? A base page?', {
          x: 240, y: 225, size: 18, color: C.red, ...R, visible: false,
        });

        // New way: folio
        const newLbl = s.text('New: struct folio', { x: 700, y: 130, size: 24, color: C.green, ...R, visible: false });
        const folioRect = s.rect(540, 155, 320, 50, { color: C.green, fill: FILL.green, radius: 8, visible: false });
        const folioInner = s.text('folio (1+ pages, always the head)', {
          x: 700, y: 180, size: 18, color: C.green, ...R, visible: false,
        });

        const benefits = [
          '• Type safety: a folio is always a head page — no ambiguity',
          '• Works with large folios (16 KB, 64 KB) for THP and file cache',
          '• Reduces struct page bloat — tail pages need less metadata',
        ].map((text, i) =>
          s.text(text, { x: 80, y: 290 + i * 45, size: 22, color: C.green, ...L, width: 820, visible: false }),
        );

        const code = s.code(
          'struct folio *folio = filemap_get_folio(mapping, index);\n' +
          'void *addr = kmap_local_folio(folio, offset);\n' +
          '/* use addr */\n' +
          'kunmap_local(addr);\n' +
          'folio_put(folio);',
          { lang: 'c', x: 80, y: 440, size: 18, visible: false },
        );

        return { title, subtitle, oldLbl, oldPages, oldQ, newLbl, folioRect, folioInner, benefits, code };
      },
      steps: [
        {
          say: 'For decades, `struct page`{struct page} was the kernel\'s unit of memory. But compound pages made it confusing: is this the head page? A tail? The folio API, introduced in Linux 5.16, wraps one or more contiguous pages under a single type-safe handle that is always the head.',
          do: async (s, o) => {
            await o.title.write();
            await o.subtitle.fadeIn();
            await o.oldLbl.fadeIn();
            for (const p of o.oldPages) p.fadeIn();
            await o.oldQ.fadeIn();
            await o.newLbl.fadeIn();
            await o.folioRect.fadeIn({ shift: [0, 10] });
            await o.folioInner.fadeIn();
          },
        },
        {
          say: 'Folios bring three wins. Type safety — a folio is always a head, so functions cannot accidentally operate on a tail page. Large folio support for transparent huge pages and the file cache. And reduced metadata bloat in tail pages. The page cache is being rewritten around folios right now.',
          do: async (s, o) => {
            for (const b of o.benefits) await b.fadeIn({ shift: [-10, 0] });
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
        const title = s.tex('\\text{OOM killer}', { x: 480, y: 36, size: 42, ...R, visible: false });
        const subtitle = s.text('Out-Of-Memory — when reclaim is not enough', {
          x: 480, y: 78, size: 22, color: C.muted, ...R, visible: false,
        });

        // Memory pressure gauge
        const gauge = s.rect(100, 130, 760, 40, { color: C.muted, fill: 'none', radius: 8, visible: false });
        const used = s.rect(100, 130, 700, 40, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const usedLbl = s.text('Used: 92%', { x: 450, y: 150, size: 20, color: C.red, ...R, visible: false });

        // Timeline
        const steps_list = [
          { text: '1. Reclaim clean page cache', color: C.green, y: 210 },
          { text: '2. Swap out anonymous pages', color: C.yellow, y: 250 },
          { text: '3. Write back dirty pages', color: C.orange, y: 290 },
          { text: '4. OOM killer: pick a victim, send SIGKILL', color: C.red, y: 330 },
        ].map(item =>
          s.text(item.text, { x: 100, y: item.y, size: 24, color: item.color, ...L, visible: false }),
        );

        // oom_score
        const scoreLbl = s.tex('\\text{Victim selection: }\\texttt{oom\\_score}', {
          x: 480, y: 395, size: 28, ...R, visible: false,
        });
        const scoreItems = [
          '• Proportional to RSS (resident set size)',
          '• Adjusted by /proc/<pid>/oom_score_adj (-1000 to +1000)',
          '• oom_score_adj = -1000 → never killed (e.g., systemd)',
        ].map((text, i) =>
          s.text(text, { x: 100, y: 435 + i * 38, size: 20, color: C.muted, ...L, width: 780, visible: false }),
        );

        const dmesg = s.code(
          '[  432.1] Out of memory: Killed process 1234 (hungry)\n' +
          '          total-vm:4096000kB, anon-rss:3800000kB',
          { lang: 'text', x: 100, y: 555, size: 17, visible: false },
        );

        return { title, subtitle, gauge, used, usedLbl, steps: steps_list, scoreLbl, scoreItems, dmesg };
      },
      steps: [
        {
          say: 'When memory runs critically low, the kernel first tries to reclaim: evict clean page cache, swap anonymous pages, write back dirty pages. If none of that frees enough, the OOM killer fires.',
          do: async (s, o) => {
            await o.title.write();
            await o.subtitle.fadeIn();
            await o.gauge.fadeIn();
            await o.used.fadeIn();
            await o.usedLbl.fadeIn();
            for (const st of o.steps) await st.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'The OOM killer picks a victim using `oom_score`{oom score} — roughly proportional to how much physical memory the process uses. You can bias the score with `oom_score_adj`{oom score adj} in `/proc`{slash proc}. Setting it to minus 1000 means "never kill this process." You will see the kill in `dmesg`{d mesg}.',
          do: async (s, o) => {
            await o.scoreLbl.fadeIn();
            for (const item of o.scoreItems) await item.fadeIn({ shift: [-10, 0] });
            await o.dmesg.fadeIn();
          },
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
        '3. After the allocation, list the free blocks (by order) on the free list.',
      answer: { type: 'text', value: 'Order 3 (8 pages); 2 splits; free: order 4, order 3', accept: ['Order 3 (8 pages); 2 splits; free: order 4, order 3'] },
      hints: [
        'Round 5 pages up to the next power of 2.',
        '$2^3 = 8 \\ge 5$, so you need an order-3 block.',
        'Split: order 5 → two order 4. Split one order 4 → two order 3. Hand out one order 3.',
      ],
      solution: [
        '**Order needed:** $2^2 = 4 < 5$, so order 2 is too small. $2^3 = 8 \\ge 5$, so order 3.',
        '**Split 1:** order 5 (32 pages) → order 4 (16) + order 4 (16).',
        '**Split 2:** order 4 (16) → order 3 (8) + order 3 (8).',
        '**Hand out** one order-3 block (8 pages). 3 pages wasted internally.',
        '**Free list:** order 4 (16 pages) + order 3 (8 pages) = 24 pages free.',
      ],
      rubric: [
        { score: 1, test: 'Correctly identified order 3 as the allocation size.' },
        { score: 1, test: 'Showed 2 splits from order 5 to order 3.' },
        { score: 1, test: 'Listed both remaining free blocks (order 4 and order 3).' },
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
        'Slab caches keep recently freed objects initialized, speeding up reallocation (constructor reuse).',
        'Per-CPU freelists (SLUB) make the common allocation path lock-free.',
      ],
    },
  ],
};
