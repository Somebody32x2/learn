import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'fs-impl',
  title: 'File system implementation',
  goals: [
    'Compare contiguous, linked, and indexed allocation strategies',
    'Understand FAT as an in-memory linked list of block pointers',
    'Compute maximum file sizes with Unix multi-level inode pointers',
    'Explain how FFS cylinder groups reduce seek times',
  ],
  beats: [
    /* ── 1. disk-layout ── */
    { id: 'disk-layout', title: 'Disk layout: blocks and regions',
      scene(s) {
        const title = s.text('Disk Layout', { x: 480, y: 30, size: 28, color: C.green });
        const regions = [
          { label: 'S', desc: 'Superblock', fill: FILL.red, color: C.red, x: 60, w: 70 },
          { label: 'ib', desc: 'Inode bitmap', fill: FILL.orange, color: C.orange, x: 140, w: 90 },
          { label: 'db', desc: 'Data bitmap', fill: FILL.yellow, color: C.yellow, x: 240, w: 90 },
          { label: 'Inodes', desc: 'Inode table', fill: FILL.purple, color: C.purple, x: 340, w: 140 },
          { label: 'Data', desc: 'Data blocks', fill: FILL.blue, color: C.blue, x: 490, w: 420 },
        ];
        const boxes = regions.map(r =>
          s.rect(r.x, 120, r.w, 70, { fill: r.fill, radius: 6, visible: false }));
        const labels = regions.map(r =>
          s.text(r.label, { x: r.x + r.w / 2, y: 148, size: 16, color: r.color, visible: false }));
        const descs = regions.map(r =>
          s.text(r.desc, { x: r.x + r.w / 2, y: 215, size: 14, color: C.muted, visible: false }));
        const blkNote = s.text('Each block is typically 4 KB', { x: 480, y: 280, size: 22, color: C.yellow, visible: false });
        const sbNote = s.text('Superblock: block size, inode count, magic number, free counts',
          { x: 480, y: 340, size: 18, color: C.muted, visible: false });
        const bitmapNote = s.text('Bitmaps: one bit per inode or data block — 0 = free, 1 = used',
          { x: 480, y: 390, size: 18, color: C.muted, visible: false });
        return { title, boxes, labels, descs, blkNote, sbNote, bitmapNote };
      },
      steps: [
        { say: 'This is a supplementary lecture on file system implementation — how data is actually laid out on disk. A disk is divided into fixed-size blocks, typically 4 kilobytes each.',
          do: (s, o) => s.all(o.title.fadeIn(), o.blkNote.fadeIn()) },
        { say: 'The first block is the superblock. It records the filesystem\'s metadata — block size, total inode count, free block count, and a magic number to identify the filesystem type.',
          do: (s, o) => s.all(o.boxes[0].fadeIn(), o.labels[0].fadeIn(), o.descs[0].fadeIn(), o.sbNote.fadeIn()) },
        { say: 'Next come two bitmaps. The inode bitmap tracks which inode slots are free. The data bitmap tracks which data blocks are free. One bit per entry — zero means free, one means used.',
          do: (s, o) => s.all(o.boxes[1].fadeIn(), o.labels[1].fadeIn(), o.descs[1].fadeIn(),
                              o.boxes[2].fadeIn(), o.labels[2].fadeIn(), o.descs[2].fadeIn(), o.bitmapNote.fadeIn()) },
        { say: 'The inode table holds the fixed-size inode structures, and the remaining blocks are data blocks where actual file contents live.',
          do: (s, o) => s.all(o.boxes[3].fadeIn(), o.labels[3].fadeIn(), o.descs[3].fadeIn(),
                              o.boxes[4].fadeIn(), o.labels[4].fadeIn(), o.descs[4].fadeIn()) },
      ],
    },

    /* ── 2. contiguous ── */
    { id: 'contiguous', title: 'Contiguous allocation',
      scene(s) {
        const title = s.text('Contiguous Allocation', { x: 480, y: 30, size: 26, color: C.green });
        const blocks = Array.from({ length: 16 }, (_, i) => {
          const x = 60 + i * 55;
          return s.rect(x, 100, 50, 50, { fill: FILL.muted, radius: 4, visible: false });
        });
        const blockNums = Array.from({ length: 16 }, (_, i) => {
          const x = 85 + i * 55;
          return s.text(`${i}`, { x, y: 120, size: 14, color: C.muted, visible: false });
        });
        const fileA = [3, 4, 5, 6].map(i =>
          s.rect(60 + i * 55, 100, 50, 50, { fill: FILL.blue, radius: 4, visible: false }));
        const fileALabel = s.text('File A: start=3, len=4', { x: 300, y: 200, size: 20, color: C.blue, visible: false });
        const fileB = [10, 11].map(i =>
          s.rect(60 + i * 55, 100, 50, 50, { fill: FILL.orange, radius: 4, visible: false }));
        const fileBLabel = s.text('File B: start=10, len=2', { x: 650, y: 200, size: 20, color: C.orange, visible: false });
        const pro = s.text('✓ Fast sequential & random access — just start + offset',
          { x: 480, y: 290, size: 20, color: C.green, visible: false });
        const con1 = s.text('✗ External fragmentation — gaps appear as files are deleted',
          { x: 480, y: 340, size: 20, color: C.red, visible: false });
        const con2 = s.text('✗ Cannot grow a file without moving it',
          { x: 480, y: 390, size: 20, color: C.red, visible: false });
        return { title, blocks, blockNums, fileA, fileALabel, fileB, fileBLabel, pro, con1, con2 };
      },
      steps: [
        { say: 'The simplest approach: contiguous allocation. Each file occupies a run of consecutive blocks on disk.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.blocks.map(b => b.fadeIn()), ...o.blockNums.map(n => n.fadeIn())) },
        { say: 'File A starts at block 3 and is 4 blocks long. File B starts at block 10, length 2. The directory entry just records start and length.',
          do: (s, o) => s.all(...o.fileA.map(b => b.fadeIn()), o.fileALabel.fadeIn(),
                              ...o.fileB.map(b => b.fadeIn()), o.fileBLabel.fadeIn()) },
        { say: 'Sequential reads are fast — the blocks are physically adjacent, so the disk head barely moves. Random access is instant: block equals start plus offset.',
          do: (s, o) => o.pro.fadeIn() },
        { say: 'But when files are deleted, gaps appear — external fragmentation. And you cannot grow a file if the adjacent blocks are taken.',
          do: (s, o) => s.all(o.con1.fadeIn(), o.con2.fadeIn()) },
      ],
    },

    /* ── 3. linked ── */
    { id: 'linked', title: 'Linked allocation',
      scene(s) {
        const title = s.text('Linked Allocation', { x: 480, y: 30, size: 26, color: C.green });
        const positions = [2, 7, 4, 13, 9];
        const blkBoxes = positions.map((blk, i) => {
          const x = 80 + i * 170;
          return s.rect(x, 110, 120, 60, { fill: FILL.blue, radius: 6, visible: false });
        });
        const blkLabels = positions.map((blk, i) => {
          const x = 140 + i * 170;
          return s.text(`blk ${blk}`, { x, y: 132, size: 18, color: C.blue, visible: false });
        });
        const arrows = positions.slice(0, -1).map((_, i) => {
          const x1 = 200 + i * 170;
          const x2 = 80 + (i + 1) * 170;
          return s.arrow(x1, 140, x2, 140, { color: C.muted, visible: false });
        });
        const eofLabel = s.text('EOF', { x: 140 + 4 * 170, y: 155, size: 14, color: C.red, visible: false });
        const pro = s.text('✓ No external fragmentation — any free block works',
          { x: 480, y: 260, size: 20, color: C.green, visible: false });
        const con1 = s.text('✗ Random access is O(n) — must walk the chain',
          { x: 480, y: 310, size: 20, color: C.red, visible: false });
        const con2 = s.text('✗ One bad pointer loses the rest of the file',
          { x: 480, y: 360, size: 20, color: C.red, visible: false });
        const con3 = s.text('✗ Each block wastes space on the pointer',
          { x: 480, y: 410, size: 20, color: C.red, visible: false });
        return { title, blkBoxes, blkLabels, arrows, eofLabel, pro, con1, con2, con3 };
      },
      steps: [
        { say: 'Linked allocation fixes fragmentation. Each block contains a pointer to the next block. The directory entry stores the first block.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.blkBoxes.map(b => b.fadeIn()), ...o.blkLabels.map(l => l.fadeIn()),
                              ...o.arrows.map(a => a.fadeIn()), o.eofLabel.fadeIn()) },
        { say: 'No external fragmentation — a file can use any free blocks scattered across the disk.',
          do: (s, o) => o.pro.fadeIn() },
        { say: 'But to read the fifth block, you must walk through blocks one through four. Random access is O of n. And if a single pointer is corrupted, every block after it is lost.',
          do: (s, o) => s.all(o.con1.fadeIn(), o.con2.fadeIn(), o.con3.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 4. try-alloc ── */
    { id: 'try-alloc', kind: 'try', title: 'Which allocation supports fast random access?',
      say: 'Your turn.',
      prompt: 'Which allocation method supports fast random access to any block of a file without scanning earlier blocks?',
      answer: { type: 'choice', value: 'indexed' },
      choices: [
        { id: 'contiguous', label: 'Contiguous', why: 'Contiguous gives fast random access too — start + offset — but it suffers from fragmentation. The question is about an allocation method that avoids fragmentation while still supporting random access.' },
        { id: 'linked', label: 'Linked', why: 'No — linked allocation requires walking through pointers from the first block, making random access O(n).' },
        { id: 'indexed', label: 'Indexed', why: 'Correct — an index block stores all the block pointers in one place. To access block k, just read the k-th entry. No scanning needed.' },
      ],
      hint: 'Think about where block pointers are stored. If all pointers sit in one index block, how many reads to reach any block?',
      solution: [
        'Indexed allocation stores all block pointers in a dedicated index block. To reach the k-th block, read the k-th entry in the index — constant time.',
        'Contiguous also supports random access, but cannot grow files or avoid fragmentation. Linked allocation is O(n) for random access.',
      ],
    },

    /* ── 5. fat ── */
    { id: 'fat', title: 'FAT: File Allocation Table',
      scene(s) {
        const title = s.text('File Allocation Table (FAT)', { x: 480, y: 30, size: 26, color: C.green });
        const tableHeader = s.text('FAT table (in RAM)', { x: 160, y: 80, size: 18, color: C.orange, visible: false });
        const entries = [
          { idx: 0, val: '—' },
          { idx: 1, val: '—' },
          { idx: 2, val: '7' },
          { idx: 3, val: '—' },
          { idx: 4, val: '13' },
          { idx: 5, val: '—' },
          { idx: 6, val: '—' },
          { idx: 7, val: '4' },
          { idx: 8, val: '—' },
        ];
        const fatBoxes = entries.map((e, i) => {
          const y = 110 + i * 42;
          return s.rect(80, y, 160, 36, { fill: FILL.orange, radius: 4, visible: false });
        });
        const fatLabels = entries.map((e, i) => {
          const y = 122 + i * 42;
          return s.text(`[${e.idx}] → ${e.val}`, { x: 160, y, size: 15, color: C.orange, font: 'mono', visible: false });
        });
        const fileChain = s.text('File starts at block 2:', { x: 530, y: 100, size: 20, color: C.blue, visible: false });
        const chain = s.text('2 → 7 → 4 → 13 → EOF', { x: 580, y: 140, size: 22, color: C.blue, font: 'mono', visible: false });
        const eofNote = s.text('[13] → EOF', { x: 580, y: 180, size: 18, color: C.red, font: 'mono', visible: false });
        const pro1 = s.text('✓ No per-block pointer overhead on disk',
          { x: 580, y: 260, size: 18, color: C.green, visible: false });
        const pro2 = s.text('✓ Cached in RAM — random access via table scan',
          { x: 580, y: 300, size: 18, color: C.green, visible: false });
        const con = s.text('✗ Table grows with disk size — large disks need a large FAT',
          { x: 580, y: 340, size: 18, color: C.red, visible: false });
        return { title, tableHeader, fatBoxes, fatLabels, fileChain, chain, eofNote, pro1, pro2, con };
      },
      steps: [
        { say: 'The File Allocation Table — FAT — takes the linked list idea but pulls the pointers out of each block into a separate table.',
          do: (s, o) => s.all(o.title.fadeIn(), o.tableHeader.fadeIn(),
                              ...o.fatBoxes.map(b => b.fadeIn()), ...o.fatLabels.map(l => l.fadeIn())) },
        { say: 'Entry i in the FAT tells you the next block after block i. To trace a file starting at block 2: FAT of 2 is 7, FAT of 7 is 4, FAT of 4 is 13, FAT of 13 is E O F.',
          do: (s, o) => s.all(o.fileChain.fadeIn(), o.chain.fadeIn(), o.eofNote.fadeIn()) },
        { say: 'The whole FAT is cached in RAM, so following the chain is fast — no disk I/O for each hop. But the table must have one entry per block on the disk, so large disks need a large FAT.',
          do: (s, o) => s.all(o.pro1.fadeIn(), o.pro2.fadeIn(), o.con.fadeIn()) },
      ],
    },

    /* ── 6. inode ── */
    { id: 'inode', title: 'Unix inode: multi-level index',
      scene(s) {
        const title = s.text('Unix Inode Structure', { x: 480, y: 25, size: 26, color: C.green });
        const inodeBox = s.rect(30, 70, 160, 480, { fill: FILL.purple, radius: 8, visible: false });
        const inodeLabel = s.text('inode', { x: 110, y: 90, size: 20, color: C.purple, visible: false });
        const directLabels = Array.from({ length: 4 }, (_, i) => {
          const y = 125 + i * 28;
          const label = i < 3 ? `direct ${i}` : '...';
          return s.text(label, { x: 110, y, size: 14, color: C.blue, font: 'mono', visible: false });
        });
        const d11 = s.text('direct 11', { x: 110, y: 125 + 4 * 28, size: 14, color: C.blue, font: 'mono', visible: false });
        const indLabel = s.text('indirect', { x: 110, y: 125 + 5 * 28 + 10, size: 14, color: C.orange, font: 'mono', visible: false });
        const dindLabel = s.text('dbl indirect', { x: 110, y: 125 + 6 * 28 + 10, size: 14, color: C.red, font: 'mono', visible: false });
        const tindLabel = s.text('tpl indirect', { x: 110, y: 125 + 7 * 28 + 10, size: 14, color: C.yellow, font: 'mono', visible: false });
        // Direct block targets
        const directBlk = s.rect(280, 100, 100, 50, { fill: FILL.blue, radius: 6, visible: false });
        const directBlkLabel = s.text('data blocks', { x: 330, y: 120, size: 14, color: C.blue, visible: false });
        const arrDirect = s.arrow(190, 135, 280, 125, { color: C.blue, visible: false });
        // Indirect
        const indBlk = s.rect(280, 200, 100, 50, { fill: FILL.orange, radius: 6, visible: false });
        const indBlkLabel = s.text('ptr block', { x: 330, y: 218, size: 14, color: C.orange, visible: false });
        const arrInd = s.arrow(190, 290, 280, 225, { color: C.orange, visible: false });
        const indData = s.rect(450, 200, 100, 50, { fill: FILL.blue, radius: 6, visible: false });
        const indDataLabel = s.text('data', { x: 500, y: 220, size: 14, color: C.blue, visible: false });
        const arrIndData = s.arrow(380, 225, 450, 225, { color: C.muted, visible: false });
        // Double indirect
        const dindBlk = s.rect(280, 310, 100, 50, { fill: FILL.red, radius: 6, visible: false });
        const dindBlkLabel = s.text('ptr block', { x: 330, y: 328, size: 14, color: C.red, visible: false });
        const arrDind = s.arrow(190, 320, 280, 335, { color: C.red, visible: false });
        const dindMid = s.rect(450, 310, 100, 50, { fill: FILL.orange, radius: 6, visible: false });
        const dindMidLabel = s.text('ptr block', { x: 500, y: 328, size: 14, color: C.orange, visible: false });
        const arrDindMid = s.arrow(380, 335, 450, 335, { color: C.muted, visible: false });
        const dindData = s.rect(620, 310, 100, 50, { fill: FILL.blue, radius: 6, visible: false });
        const dindDataLabel = s.text('data', { x: 670, y: 330, size: 14, color: C.blue, visible: false });
        const arrDindData = s.arrow(550, 335, 620, 335, { color: C.muted, visible: false });
        // Triple indirect label
        const tripleNote = s.text('Triple indirect: 3 levels of pointer blocks → data',
          { x: 530, y: 440, size: 18, color: C.yellow, visible: false });
        return { title, inodeBox, inodeLabel, directLabels, d11, indLabel, dindLabel, tindLabel,
                 directBlk, directBlkLabel, arrDirect,
                 indBlk, indBlkLabel, arrInd, indData, indDataLabel, arrIndData,
                 dindBlk, dindBlkLabel, arrDind, dindMid, dindMidLabel, arrDindMid,
                 dindData, dindDataLabel, arrDindData, tripleNote };
      },
      steps: [
        { say: 'Unix uses an indexed approach called the multi-level inode. Each inode has 12 direct pointers that point straight to data blocks — no indirection needed.',
          do: (s, o) => s.all(o.title.fadeIn(), o.inodeBox.fadeIn(), o.inodeLabel.fadeIn(),
                              ...o.directLabels.map(l => l.fadeIn()), o.d11.fadeIn(),
                              o.directBlk.fadeIn(), o.directBlkLabel.fadeIn(), o.arrDirect.fadeIn()) },
        { say: 'For larger files, there is one indirect pointer. It points to a block full of pointers, each of which points to a data block. With 4 K B blocks and 4-byte pointers, that is 1024 more blocks.',
          do: (s, o) => s.all(o.indLabel.fadeIn(), o.indBlk.fadeIn(), o.indBlkLabel.fadeIn(), o.arrInd.fadeIn(),
                              o.indData.fadeIn(), o.indDataLabel.fadeIn(), o.arrIndData.fadeIn()) },
        { say: 'The double indirect pointer adds another level: it points to a block of pointers, each of which points to another pointer block, then to data. That is $1024^2${1024 squared} more blocks.',
          do: (s, o) => s.all(o.dindLabel.fadeIn(), o.dindBlk.fadeIn(), o.dindBlkLabel.fadeIn(), o.arrDind.fadeIn(),
                              o.dindMid.fadeIn(), o.dindMidLabel.fadeIn(), o.arrDindMid.fadeIn(),
                              o.dindData.fadeIn(), o.dindDataLabel.fadeIn(), o.arrDindData.fadeIn()) },
        { say: 'And the triple indirect adds yet another level — $1024^3${1024 cubed} more blocks. Small files only use the cheap direct pointers; the tree grows only as needed.',
          do: (s, o) => s.all(o.tindLabel.fadeIn(), o.tripleNote.fadeIn()) },
      ],
    },

    /* ── 7. inode-math ── */
    { id: 'inode-math', title: 'Inode math: maximum file size',
      scene(s) {
        const title = s.text('Max File Size (4 KB blocks, 4-byte ptrs)', { x: 480, y: 30, size: 24, color: C.green });
        const ptrNote = s.text('Pointers per block = 4096 / 4 = 1024', { x: 480, y: 75, size: 20, color: C.muted, visible: false });
        const rows = [
          { label: 'Direct', calc: '12 × 4 KB', result: '= 48 KB', color: C.blue },
          { label: 'Indirect', calc: '1024 × 4 KB', result: '= 4 MB', color: C.orange },
          { label: 'Double indirect', calc: '1024² × 4 KB', result: '= 4 GB', color: C.red },
          { label: 'Triple indirect', calc: '1024³ × 4 KB', result: '= 4 TB', color: C.yellow },
        ];
        const labels = rows.map((r, i) => {
          const y = 140 + i * 70;
          return s.text(r.label, { x: 140, y, size: 22, color: r.color, visible: false });
        });
        const calcs = rows.map((r, i) => {
          const y = 140 + i * 70;
          return s.text(r.calc, { x: 400, y, size: 22, color: C.muted, font: 'mono', visible: false });
        });
        const results = rows.map((r, i) => {
          const y = 140 + i * 70;
          return s.text(r.result, { x: 620, y, size: 22, color: r.color, font: 'mono', visible: false });
        });
        const total = s.text('Total max ≈ 4 TB + 4 GB + 4 MB + 48 KB ≈ 4 TB',
          { x: 480, y: 450, size: 22, color: C.green, visible: false });
        const takeaway = s.text('Most files are small → only direct pointers used → fast',
          { x: 480, y: 510, size: 18, color: C.muted, visible: false });
        return { title, ptrNote, labels, calcs, results, total, takeaway };
      },
      steps: [
        { say: 'Let us do the math. With 4 K B blocks and 4-byte pointers, each pointer block holds 4096 divided by 4, which is 1024 pointers.',
          do: (s, o) => s.all(o.title.fadeIn(), o.ptrNote.fadeIn()) },
        { say: 'The 12 direct pointers give us 12 times 4 K B, which is 48 kilobytes. The single indirect adds 1024 times 4 K B, which is 4 megabytes.',
          do: (s, o) => s.all(o.labels[0].fadeIn(), o.calcs[0].fadeIn(), o.results[0].fadeIn(),
                              o.labels[1].fadeIn(), o.calcs[1].fadeIn(), o.results[1].fadeIn()) },
        { say: 'The double indirect gives us 1024 squared times 4 K B — that is 4 gigabytes. The triple indirect: 1024 cubed times 4 K B — 4 terabytes.',
          do: (s, o) => s.all(o.labels[2].fadeIn(), o.calcs[2].fadeIn(), o.results[2].fadeIn(),
                              o.labels[3].fadeIn(), o.calcs[3].fadeIn(), o.results[3].fadeIn()) },
        { say: 'The total maximum is about 4 terabytes. But most files are small — they use only the direct pointers, which means zero extra reads for block lookup.',
          do: (s, o) => s.all(o.total.fadeIn(), o.takeaway.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 8. blanks-inode ── */
    { id: 'blanks-inode', kind: 'blanks', title: 'Inode pointer math',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about inode addressing with 4 KB blocks and 4-byte pointers.',
      lines: [
        ['An inode with 12 direct pointers and 4 KB blocks can address ', { id: 'b1', answer: { type: 'text', value: '48', accept: ['48'] }, width: 3 }, ' KB directly.'],
        ['One indirect block holds ', { id: 'b2', answer: { type: 'text', value: '1024', accept: ['1024'] }, width: 4 }, ' pointers.'],
        ['The double indirect level addresses up to ', { id: 'b3', answer: { type: 'text', value: '4', accept: ['4'] }, width: 2 }, ' GB.'],
      ],
      solution: [
        '12 direct pointers × 4 KB per block = 48 KB of directly addressable data.',
        'Each pointer is 4 bytes. A 4 KB block holds 4096 ÷ 4 = 1024 pointers.',
        'Double indirect = $1024^2${1024 squared} blocks × 4 KB = $1024^2 \\times 4096${1024 squared times 4096} bytes = 4 GB.',
      ],
    },

    /* ── 9. ffs-problem ── */
    { id: 'ffs-problem', title: 'The old Unix FS problem',
      scene(s) {
        const title = s.text('Original Unix File System', { x: 480, y: 30, size: 26, color: C.green });
        const disk = s.rect(60, 110, 840, 60, { fill: FILL.muted, radius: 6, visible: false });
        const diskLabel = s.text('Disk', { x: 480, y: 133, size: 20, color: C.muted, visible: false });
        const inodeZone = s.rect(60, 110, 100, 60, { fill: FILL.purple, radius: 6, visible: false });
        const inodeZLabel = s.text('inodes', { x: 110, y: 133, size: 16, color: C.purple, visible: false });
        // Scatter data blocks across the disk
        const dataPositions = [220, 380, 500, 720, 830];
        const dataBlks = dataPositions.map(x =>
          s.rect(x, 110, 40, 60, { fill: FILL.blue, radius: 4, visible: false }));
        const seekArrows = dataPositions.slice(0, -1).map((x, i) =>
          s.arrow(x + 40, 195, dataPositions[i + 1], 195, { color: C.red, visible: false }));
        const seekLabel = s.text('Long seeks between blocks of the same file',
          { x: 480, y: 230, size: 20, color: C.red, visible: false });
        const problem = s.text('Inodes all at one end, data scattered — seek time dominates',
          { x: 480, y: 310, size: 20, color: C.yellow, visible: false });
        const perf = s.text('Performance dropped to 2% of disk bandwidth as disk filled!',
          { x: 480, y: 370, size: 18, color: C.red, visible: false });
        return { title, disk, diskLabel, inodeZone, inodeZLabel, dataBlks, seekArrows, seekLabel, problem, perf };
      },
      steps: [
        { say: 'The original Unix filesystem from the 1970s had a single inode table at the start of the disk, and data blocks scattered everywhere.',
          do: (s, o) => s.all(o.title.fadeIn(), o.disk.fadeIn(), o.diskLabel.fadeIn(),
                              o.inodeZone.fadeIn(), o.inodeZLabel.fadeIn()) },
        { say: 'As the disk filled, a file\'s data blocks ended up spread across the platter. Reading a file required long seeks between each block.',
          do: (s, o) => s.all(...o.dataBlks.map(b => b.fadeIn()),
                              ...o.seekArrows.map(a => a.fadeIn()), o.seekLabel.fadeIn()) },
        { say: 'The inode was always far from the data it pointed to. As fragmentation grew, the filesystem achieved only about 2 percent of the disk\'s raw bandwidth.',
          do: (s, o) => s.all(o.problem.fadeIn(), o.perf.fadeIn()) },
      ],
    },

    /* ── 10. ffs-solution ── */
    { id: 'ffs-solution', title: 'FFS: cylinder groups',
      scene(s) {
        const title = s.text('Berkeley FFS — Cylinder Groups', { x: 480, y: 25, size: 26, color: C.green });
        const groups = [0, 1, 2, 3].map(i => {
          const x = 50 + i * 225;
          return s.rect(x, 90, 210, 160, { fill: FILL.blue, radius: 8, visible: false });
        });
        const groupLabels = [0, 1, 2, 3].map(i => {
          const x = 155 + i * 225;
          return s.text(`CG ${i}`, { x, y: 110, size: 18, color: C.blue, visible: false });
        });
        const subParts = [0, 1, 2, 3].map(i => {
          const x = 60 + i * 225;
          const sb = s.text('SB', { x: x + 10, y: 145, size: 12, color: C.red, font: 'mono', visible: false });
          const ib = s.text('ib', { x: x + 40, y: 145, size: 12, color: C.orange, font: 'mono', visible: false });
          const db = s.text('db', { x: x + 65, y: 145, size: 12, color: C.yellow, font: 'mono', visible: false });
          const ino = s.text('inodes', { x: x + 110, y: 145, size: 12, color: C.purple, font: 'mono', visible: false });
          const data = s.text('data', { x: x + 160, y: 145, size: 12, color: C.blue, font: 'mono', visible: false });
          return { sb, ib, db, ino, data };
        });
        const principle = s.text('Keep a file\'s inode and data in the same cylinder group',
          { x: 480, y: 310, size: 20, color: C.yellow, visible: false });
        const dirRule = s.text('New directories spread across groups for balance',
          { x: 480, y: 360, size: 18, color: C.muted, visible: false });
        const reserved = s.text('~10% of blocks reserved to prevent fragmentation',
          { x: 480, y: 410, size: 18, color: C.muted, visible: false });
        return { title, groups, groupLabels, subParts, principle, dirRule, reserved };
      },
      steps: [
        { say: 'Berkeley\'s Fast File System — F F S — divides the disk into cylinder groups. Each group has its own superblock copy, bitmaps, inode table, and data blocks.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.groups.map(g => g.fadeIn()), ...o.groupLabels.map(l => l.fadeIn()),
                              ...o.subParts.flatMap(p => [p.sb.fadeIn(), p.ib.fadeIn(), p.db.fadeIn(), p.ino.fadeIn(), p.data.fadeIn()])) },
        { say: 'The key idea: keep a file\'s inode in the same cylinder group as its data blocks. The disk head moves only short distances within the group.',
          do: (s, o) => o.principle.fadeIn() },
        { say: 'New directories are spread across different groups for balance, and about 10 percent of blocks are reserved to prevent each group from filling up and forcing fragmentation.',
          do: (s, o) => s.all(o.dirRule.fadeIn(), o.reserved.fadeIn()) },
      ],
    },

    /* ── 11. ffs-details ── */
    { id: 'ffs-details', title: 'FFS optimizations',
      scene(s) {
        const title = s.text('FFS Optimizations', { x: 480, y: 30, size: 26, color: C.green });
        const opt1Title = s.text('Large blocks with fragments', { x: 300, y: 100, size: 22, color: C.orange, visible: false });
        const bigBlk = s.rect(100, 140, 200, 50, { fill: FILL.orange, radius: 6, visible: false });
        const bigBlkLabel = s.text('4 KB block', { x: 200, y: 158, size: 16, color: C.orange, visible: false });
        const frags = [0, 1, 2, 3].map(i => {
          const x = 100 + i * 50;
          return s.rect(x, 200, 48, 40, { fill: FILL.yellow, radius: 4, visible: false });
        });
        const fragLabel = s.text('4 × 1 KB fragments', { x: 200, y: 255, size: 14, color: C.yellow, visible: false });
        const fragNote = s.text('Small files use fragments, not full blocks → less waste',
          { x: 480, y: 310, size: 18, color: C.muted, visible: false });
        const opt2Title = s.text('Rotational layout', { x: 680, y: 100, size: 22, color: C.teal, visible: false });
        const rotNote = s.text('Skip sectors so next block arrives under the head after processing',
          { x: 680, y: 150, size: 16, color: C.teal, visible: false, maxWidth: 250 });
        const result = s.text('FFS achieved up to 47% of disk bandwidth — a 10× improvement',
          { x: 480, y: 420, size: 22, color: C.green, visible: false });
        return { title, opt1Title, bigBlk, bigBlkLabel, frags, fragLabel, fragNote, opt2Title, rotNote, result };
      },
      steps: [
        { say: 'F F S introduced larger blocks — 4 K B instead of 512 bytes — dramatically improving throughput. But large blocks waste space for small files.',
          do: (s, o) => s.all(o.title.fadeIn(), o.opt1Title.fadeIn(), o.bigBlk.fadeIn(), o.bigBlkLabel.fadeIn()) },
        { say: 'The solution: fragments. A block can be subdivided — say into four 1 K B fragments. A tiny file uses one fragment instead of wasting a full 4 K B block.',
          do: (s, o) => s.all(...o.frags.map(f => f.fadeIn()), o.fragLabel.fadeIn(), o.fragNote.fadeIn()) },
        { say: 'F F S also parameterized disk layout to account for rotational delay. It skipped sectors so the next logical block arrived under the head after the controller finished processing the previous read.',
          do: (s, o) => s.all(o.opt2Title.fadeIn(), o.rotNote.fadeIn()) },
        { say: 'The result was dramatic — F F S achieved up to 47 percent of raw disk bandwidth, roughly a 10 times improvement over the original Unix filesystem.',
          do: (s, o) => o.result.fadeIn() },
      ],
    },

    /* ── interlude ── */

    /* ── 12. try-ffs ── */
    { id: 'try-ffs', kind: 'try', title: 'Why inode near data?',
      say: 'Your turn.',
      prompt: 'Why does FFS keep a file\'s inode in the same cylinder group as its data blocks?',
      answer: { type: 'choice', value: 'seek' },
      choices: [
        { id: 'seek', label: 'Reduce seek time between inode and data', why: 'Correct — the inode and data blocks are physically close on disk, so the head moves a short distance when reading metadata followed by data.' },
        { id: 'cache', label: 'Improve RAM cache hit rate', why: 'Locality helps caching too, but the primary motivation for cylinder groups is reducing mechanical seek time on disk.' },
        { id: 'size', label: 'Reduce inode size', why: 'No — cylinder groups do not change the inode structure or its size.' },
      ],
      hint: 'Think about what a spinning disk does when it reads an inode and then its data blocks. What physical motion costs time?',
      solution: [
        'On a spinning disk, moving the read/write head between tracks — a seek — is the most expensive operation.',
        'By placing the inode and its data blocks in the same cylinder group, FFS ensures the head moves only a short distance, keeping seek times low.',
      ],
    },

    /* ── 13. workout-inode ── */
    { id: 'workout-inode', kind: 'workout', title: 'Compute block access for byte offset',
      say: 'Work it out.',
      prompt: 'A file uses 4 KB blocks and an inode with 12 direct pointers, single indirect, and double indirect (4-byte pointers). To read the byte at offset 5,000,000, which block number within the file is needed? Is that block reached via direct, single indirect, or double indirect? How many disk reads are required to reach it (not counting the inode itself)?',
      answer: { type: 'proof' },
      hints: [
        'Block number within the file = floor(5,000,000 / 4096).',
        'Direct pointers cover blocks 0–11. Single indirect covers blocks 12–1035. Double indirect covers blocks 1036 and beyond.',
        'Count the pointer blocks you must read before reaching the data block.',
      ],
      solution: [
        'Block index = $\\lfloor 5{,}000{,}000 \\div 4096 \\rfloor = 1220${floor of 5 million divided by 4096 equals 1220}.',
        'Direct pointers cover blocks 0–11 (12 blocks). Single indirect covers blocks 12–1035 (1024 blocks). Block 1220 falls in the double indirect range (blocks 1036+).',
        'Offset within double indirect: $1220 - 1036 = 184${1220 minus 1036 equals 184}. First-level index: $\\lfloor 184 \\div 1024 \\rfloor = 0${floor of 184 over 1024 equals 0}. Second-level index: $184 \\bmod 1024 = 184${184 mod 1024 equals 184}.',
        'Disk reads: 1 (double indirect block) + 1 (first pointer block, entry 0) + 1 (data block) = **3 reads** beyond the inode.',
      ],
      rubric: ['Check that the block index, indirection level, and read count match the solution.'],
    },

    /* ── 14. explain-fs ── */
    { id: 'explain-fs', kind: 'explain', title: 'Why inodes won over FAT for Unix',
      say: 'Explain it back.',
      prompt: 'Why did Unix adopt the inode-based multi-level index rather than a FAT-style file allocation table?',
      points: [
        'The inode is per-file — only the metadata for the file you are accessing needs to be in memory, not a table covering the entire disk.',
        'Multi-level indexing gives small files fast access through direct pointers, while still supporting very large files through indirect levels.',
        'FAT scales poorly: a large disk requires a proportionally large table that must be cached or repeatedly read, consuming RAM.',
        'Inodes integrate naturally with Unix permissions, ownership, and hard links — all stored in the inode structure.',
      ],
    },
  ],
};
