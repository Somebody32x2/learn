/**
 * Supplementary lecture · File system implementation.
 * On-disk layout, contiguous / linked / FAT / indexed allocation, the Unix multi-level inode,
 * and Berkeley FFS cylinder groups.
 * References: OSTEP 40–41.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data

const BLOCK = 4096; // bytes per block (ext4's default, also on the Pi 5)
const PTR = 4; // bytes per block pointer
const PER_BLOCK = BLOCK / PTR; // 1024 pointers per pointer block
const FAT_CHAIN = [2, 7, 4, 13]; // the file traced through the FAT (and the linked-allocation picture)

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5], align: 'left' };

/** On-disk regions of a simple file system, laid out left to right across x 40–920. */
const REGIONS = [
  { label: 'Superblock', color: 'red', w: 150 },
  { label: 'Inode\nbitmap', color: 'orange', w: 150 },
  { label: 'Data\nbitmap', color: 'yellow', w: 150 },
  { label: 'Inode\ntable', color: 'purple', w: 170 },
  { label: 'Data blocks', color: 'blue', w: 220 },
];
const REGION_GAP = 10;
const REGION_X = REGIONS.map((_, i) => 40 + REGIONS.slice(0, i).reduce((a, r) => a + r.w + REGION_GAP, 0));

/** One row of region boxes at y..y+h; `labels` overrides the region names (cylinder-group view). */
function regionRow(s, y, h, { labels = REGIONS.map((r) => r.label), visible = false } = {}) {
  const boxes = REGIONS.map((r, i) => s.rect(REGION_X[i], y, r.w, h, { fill: FILL[r.color], color: C[r.color], radius: 6, visible }));
  const texts = REGIONS.map((r, i) =>
    s.text(labels[i], { x: REGION_X[i] + r.w / 2, y: y + h / 2, size: 24, color: C[r.color], visible }));
  return { boxes, texts };
}

// Inode diagram: the inode box spans x 40–240; pointer chains start at x 300, one column every 154 px.
const INODE_RIGHT = 240;
const COL = (i) => 300 + i * 154;
const BOX_W = 124;
const BOX_H = 56;

/** Arrow from the inode, `levels` pointer blocks, then a data block, all centered on row y. */
function ptrChain(s, y, levels, color) {
  const mobs = [s.arrow(INODE_RIGHT, y, COL(0), y, { color: C[color], visible: false })];
  for (let i = 0; i <= levels; i++) {
    const data = i === levels;
    const c = data ? 'blue' : color;
    mobs.push(s.rect(COL(i), y - BOX_H / 2, BOX_W, BOX_H, { fill: FILL[c], color: C[c], radius: 6, visible: false }));
    mobs.push(s.text(data ? 'data' : 'pointers', { x: COL(i) + BOX_W / 2, y, size: 24, color: C[c], visible: false }));
    if (!data) mobs.push(s.arrow(COL(i) + BOX_W, y, COL(i + 1), y, { color: C.muted, visible: false }));
  }
  return mobs;
}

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
        const row = regionRow(s, 90, 100);
        const blkNote = s.text('Block size: 4 KB (ext4\'s default, also on the Pi 5)', { x: 480, y: 250, size: 26, color: C.yellow, visible: false });
        const sbNote = s.text('Superblock: block size, inode count, free counts, magic number',
          { x: 480, y: 320, size: 26, color: C.muted, visible: false });
        const bitmapNote = s.text('Bitmaps: one bit per inode or data block (0 = free, 1 = used)',
          { x: 480, y: 390, size: 26, color: C.muted, visible: false });
        const tableNote = s.text('Inode table: fixed-size inodes; data blocks: file contents',
          { x: 480, y: 460, size: 26, color: C.muted, visible: false });
        return { ...row, blkNote, sbNote, bitmapNote, tableNote };
      },
      steps: [
        { say: 'How does a file system actually lay its data out on disk? It divides the disk into fixed-size blocks, usually 4 kilobytes: ext4\'s default, and the block size of the Pi 5\'s root file system too.',
          do: (s, o) => o.blkNote.fadeIn() },
        { say: 'In this simple layout, the first block is the superblock. It records the file system\'s metadata: block size, inode count, free counts, and a magic number that identifies the file system type.',
          do: (s, o) => s.all(o.boxes[0].fadeIn(), o.texts[0].fadeIn(), o.sbNote.fadeIn()) },
        { say: 'Next come two bitmaps. The inode bitmap tracks which inode slots are free, and the data bitmap tracks which data blocks are free. One bit per entry: zero means free, one means used.',
          do: (s, o) => s.all(o.boxes[1].fadeIn(), o.texts[1].fadeIn(),
                              o.boxes[2].fadeIn(), o.texts[2].fadeIn(), o.bitmapNote.fadeIn()) },
        { say: 'The inode table holds the fixed-size inode structures, and the remaining blocks are data blocks, where the actual file contents live.',
          do: (s, o) => s.all(o.boxes[3].fadeIn(), o.texts[3].fadeIn(),
                              o.boxes[4].fadeIn(), o.texts[4].fadeIn(), o.tableNote.fadeIn()) },
      ],
    },

    /* ── 2. contiguous ── */
    { id: 'contiguous', title: 'Contiguous allocation',
      scene(s) {
        // 16 blocks across x 40–915: block i at x 40 + 55i, 52 wide.
        const bx = (i) => 40 + i * 55;
        const mid = (a, b) => (bx(a) + bx(b) + 52) / 2;
        const blocks = Array.from({ length: 16 }, (_, i) =>
          s.rect(bx(i), 90, 52, 60, { fill: FILL.muted, color: C.muted, radius: 4, visible: false }));
        const fileA = [3, 4, 5, 6].map((i) =>
          s.rect(bx(i), 90, 52, 60, { fill: FILL.blue, color: C.blue, radius: 4, visible: false }));
        const fileB = [10, 11].map((i) =>
          s.rect(bx(i), 90, 52, 60, { fill: FILL.orange, color: C.orange, radius: 4, visible: false }));
        const blockNums = Array.from({ length: 16 }, (_, i) =>
          s.text(`${i}`, { x: bx(i) + 26, y: 120, size: 24, color: C.muted, visible: false }));
        const fileALabel = s.text('File A: start 3, length 4', { x: mid(3, 6), y: 185, size: 24, color: C.blue, visible: false });
        const fileBLabel = s.text('File B: start 10, length 2', { x: mid(10, 11), y: 185, size: 24, color: C.orange, visible: false });
        const fileC = s.rect(bx(12), 90, 52, 60, { fill: FILL.green, color: C.green, radius: 4, visible: false });
        const fileCLabel = s.text('File C', { x: bx(12) + 26, y: 218, size: 24, color: C.green, visible: false });
        const hole = s.text('hole: 4 free blocks', { x: mid(3, 6), y: 185, size: 24, color: C.yellow, visible: false });
        const pro = s.text('✓ Block k is at start + k: fast sequential and random reads',
          { x: 480, y: 270, size: 26, color: C.green, visible: false });
        const con1 = s.text('✗ Deleted files leave holes: external fragmentation',
          { x: 480, y: 340, size: 26, color: C.red, visible: false });
        const con2 = s.text('✗ A file cannot grow if the next block is taken',
          { x: 480, y: 410, size: 26, color: C.red, visible: false });
        return { blocks, blockNums, fileA, fileALabel, fileB, fileBLabel, fileC, fileCLabel, hole, pro, con1, con2 };
      },
      steps: [
        { say: 'The simplest approach is contiguous allocation: each file occupies one run of consecutive blocks on disk.',
          do: (s, o) => s.all(...o.blocks.map((b) => b.fadeIn()), ...o.blockNums.map((n) => n.fadeIn())) },
        { say: 'File A starts at block 3 and is 4 blocks long. File B starts at block 10 and is 2 blocks long. The directory entry only records the start and the length.',
          do: (s, o) => s.all(...o.fileA.map((b) => b.fadeIn()), o.fileALabel.fadeIn(),
                              ...o.fileB.map((b) => b.fadeIn()), o.fileBLabel.fadeIn()) },
        { say: 'Sequential reads are fast, because the blocks are physically adjacent. Random access is one addition: block k of the file sits at start plus k.',
          do: (s, o) => o.pro.fadeIn() },
        { say: 'Now delete File A. It leaves a 4-block hole, and holes like this pile up: external fragmentation. And once File C takes block 12, File B cannot grow.',
          do: (s, o) => s.all(...o.fileA.map((b) => b.fadeOut()), o.fileALabel.fadeOut(), o.hole.fadeIn(),
                              o.fileC.fadeIn(), o.fileCLabel.fadeIn(), o.con1.fadeIn(), o.con2.fadeIn()) },
      ],
    },

    /* ── 3. linked ── */
    { id: 'linked', title: 'Linked allocation',
      scene(s) {
        // The same file as in the FAT beat: blocks 2 → 7 → 4 → 13.
        const bx = (i) => 66 + i * 226;
        const blkBoxes = FAT_CHAIN.map((_, i) =>
          s.rect(bx(i), 90, 150, 90, { fill: FILL.blue, color: C.blue, radius: 6, visible: false }));
        const blkLabels = FAT_CHAIN.map((blk, i) =>
          s.text(`block ${blk}`, { x: bx(i) + 75, y: 117, size: 26, color: C.blue, visible: false }));
        const nextLabels = FAT_CHAIN.map((_, i) => {
          const last = i === FAT_CHAIN.length - 1;
          return s.text(`next: ${last ? 'EOF' : FAT_CHAIN[i + 1]}`, { x: bx(i) + 75, y: 155, size: 24, color: last ? C.red : C.muted, visible: false });
        });
        const arrows = FAT_CHAIN.slice(0, -1).map((_, i) =>
          s.arrow(bx(i) + 150, 155, bx(i + 1), 155, { color: C.muted, visible: false }));
        const pro = s.text('✓ No external fragmentation: any free block will do',
          { x: 480, y: 250, size: 26, color: C.green, visible: false });
        const con1 = s.text('✗ Random access is O(n): you must walk the chain',
          { x: 480, y: 320, size: 26, color: C.red, visible: false });
        const con2 = s.text('✗ One bad pointer loses the rest of the file',
          { x: 480, y: 390, size: 26, color: C.red, visible: false });
        const con3 = s.text('✗ Every block gives up a few bytes to its pointer',
          { x: 480, y: 460, size: 26, color: C.red, visible: false });
        return { blkBoxes, blkLabels, nextLabels, arrows, pro, con1, con2, con3 };
      },
      steps: [
        { say: 'Linked allocation stores, at the end of each block, a pointer to the file\'s next block. The directory entry only needs the first block: here 2, then 7, then 4, then 13, which ends the file.',
          do: (s, o) => s.all(...o.blkBoxes.map((b) => b.fadeIn()), ...o.blkLabels.map((l) => l.fadeIn()),
                              ...o.nextLabels.map((l) => l.fadeIn()), ...o.arrows.map((a) => a.fadeIn())) },
        { say: 'So there is no external fragmentation: a file can use any free blocks, scattered anywhere on the disk.',
          do: (s, o) => o.pro.fadeIn() },
        { say: 'But to reach the fourth block, block 13, you must first read blocks 2, 7 and 4 just to find the pointers. Random access is O of n. One corrupted pointer loses every block after it, and every block gives up a few bytes to its pointer.',
          do: (s, o) => s.all(s.stagger(o.blkLabels.slice(0, 3).map((l) => () => l.indicate()), 300),
                              o.con1.fadeIn(), o.con2.fadeIn(), o.con3.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 4. try-alloc ── */
    { id: 'try-alloc', kind: 'try', title: 'Random access with blocks anywhere on disk',
      say: 'Your turn.',
      prompt: 'Which allocation method reaches any block of a file without reading earlier blocks, **and** still lets the file\'s blocks sit anywhere on the disk?',
      answer: { type: 'choice', value: 'indexed' },
      choices: [
        { id: 'contiguous', label: 'Contiguous', why: 'Contiguous allocation does give fast random access (start + k), but the file\'s blocks must be one consecutive run, so they cannot sit anywhere on the disk.' },
        { id: 'linked', label: 'Linked', why: 'No: the blocks can sit anywhere, but you must walk the pointers from the first block, so random access is O(n).' },
        { id: 'indexed', label: 'Indexed: one block holds all of the file\'s block pointers', why: 'Correct: to reach block k, read the k-th entry of the index block, then the data block. No scanning, and the data blocks can be anywhere.' },
      ],
      hint: 'Where are the block pointers stored? If all of them sit in one index block, how many reads does it take to reach any block?',
      solution: [
        'Indexed allocation stores all of a file\'s block pointers in a dedicated index block. To reach the k-th block, read the k-th entry of the index: constant time, and the data blocks can be anywhere on the disk.',
        'Contiguous allocation also gives random access, but only because the file is one consecutive run, which causes fragmentation and blocks growth. Linked allocation lets blocks sit anywhere but is O(n) for random access.',
      ],
    },

    /* ── 5. fat ── */
    { id: 'fat', title: 'FAT: File Allocation Table',
      scene(s) {
        // Entries 0–13 in two columns of 7; entry i says which block follows block i.
        const next = { 2: '7', 7: '4', 4: '13', 13: 'EOF' };
        const ex = (i) => (i < 7 ? 40 : 230);
        const ey = (i) => 110 + (i % 7) * 52;
        const tableHeader = s.text('FAT (cached in RAM)', { x: 220, y: 72, size: 26, color: C.orange, visible: false });
        const fatBoxes = Array.from({ length: 14 }, (_, i) =>
          s.rect(ex(i), ey(i), 170, 44, { fill: FILL.orange, color: C.orange, radius: 4, visible: false }));
        const fatLabels = Array.from({ length: 14 }, (_, i) =>
          s.text(`[${i}] → ${next[i] ?? '—'}`, { x: ex(i) + 85, y: ey(i) + 22, size: 24, color: C.muted, font: 'mono', visible: false }));
        const fileChain = s.text('File starts at block 2:', { x: 680, y: 130, size: 26, color: C.blue, visible: false });
        const chain = s.text(`${FAT_CHAIN.join(' → ')} → EOF`, { x: 680, y: 180, size: 26, color: C.blue, font: 'mono', visible: false });
        const pro1 = s.text('✓ Data blocks hold only data', { x: 680, y: 270, size: 26, color: C.green, visible: false });
        const pro2 = s.text('✓ Hops happen in RAM, not on disk', { x: 680, y: 330, size: 26, color: C.green, visible: false });
        const con = s.text('✗ One entry per block: a 1 TB disk of 4 KB blocks needs a 1 GB FAT',
          { x: 480, y: 530, size: 24, color: C.red, visible: false });
        return { tableHeader, fatBoxes, fatLabels, fileChain, chain, pro1, pro2, con };
      },
      steps: [
        { say: 'The File Allocation Table, FAT, keeps the linked-list idea but pulls the pointers out of the blocks into one separate table, with one entry per disk block. A dash marks a free block.',
          do: (s, o) => s.all(o.tableHeader.fadeIn(),
                              ...o.fatBoxes.map((b) => b.fadeIn()), ...o.fatLabels.map((l) => l.fadeIn())) },
        { say: 'Entry i tells you which block comes after block i. Trace a file that starts at block 2: entry 2 says 7, entry 7 says 4, entry 4 says 13, and entry 13 says end of file.',
          do: (s, o) => s.all(...FAT_CHAIN.map((b) => o.fatLabels[b].recolor(C.blue)), o.fileChain.fadeIn(), o.chain.fadeIn()) },
        { say: 'Data blocks now hold only data, and with the FAT cached in RAM each hop is a memory lookup, not a disk read. The catch: one entry per block. A one terabyte disk with 4 KB blocks has about 268 million entries; at 4 bytes each, that is a gigabyte of FAT.',
          do: (s, o) => s.all(o.pro1.fadeIn(), o.pro2.fadeIn(), o.con.fadeIn()) },
      ],
    },

    /* ── 6. inode ── */
    { id: 'inode', title: 'Unix inode: multi-level index',
      scene(s) {
        const row = { direct: 210, ind: 340, dbl: 420, tpl: 500 };
        const inodeBox = s.rect(40, 70, INODE_RIGHT - 40, 470, { fill: FILL.purple, color: C.purple, radius: 8, visible: false });
        const inodeLabel = s.text('inode', { x: 140, y: 102, size: 26, color: C.purple, visible: false });
        const mono = (str, y, color) => s.text(str, { x: 140, y, size: 24, color, font: 'mono', visible: false });
        const directLabels = [mono('direct 0', 150, C.blue), mono('direct 1', 185, C.blue),
          mono('...', 222, C.blue), mono('direct 11', 260, C.blue)];
        const indLabel = mono('indirect', row.ind, C.orange);
        const dindLabel = mono('double ind.', row.dbl, C.red);
        const tindLabel = mono('triple ind.', row.tpl, C.yellow);
        // 12 direct pointers → data blocks (one wide box spanning two columns)
        const arrDirect = s.arrow(INODE_RIGHT, row.direct, COL(0), row.direct, { color: C.blue, visible: false });
        const directBlk = s.rect(COL(0), row.direct - BOX_H / 2, COL(1) + BOX_W - COL(0), BOX_H, { fill: FILL.blue, color: C.blue, radius: 6, visible: false });
        const directBlkLabel = s.text('12 data blocks', { x: (COL(0) + COL(1) + BOX_W) / 2, y: row.direct, size: 24, color: C.blue, visible: false });
        const ind = ptrChain(s, row.ind, 1, 'orange');
        const dind = ptrChain(s, row.dbl, 2, 'red');
        const tind = ptrChain(s, row.tpl, 3, 'yellow');
        return { inodeBox, inodeLabel, directLabels, indLabel, dindLabel, tindLabel,
                 arrDirect, directBlk, directBlkLabel, ind, dind, tind };
      },
      steps: [
        { say: 'Classic Unix file systems, like ext2, ext3 and F F S, use an indexed approach: each file\'s inode holds its block pointers. The first 12 are direct pointers that point straight at data blocks, with no indirection.',
          do: (s, o) => s.all(o.inodeBox.fadeIn(), o.inodeLabel.fadeIn(), ...o.directLabels.map((l) => l.fadeIn()),
                              o.arrDirect.fadeIn(), o.directBlk.fadeIn(), o.directBlkLabel.fadeIn()) },
        { say: 'For larger files there is one indirect pointer. It points to a block full of pointers, each pointing to a data block. With 4 KB blocks and 4-byte pointers, that is 1024 more blocks.',
          do: (s, o) => s.all(o.indLabel.fadeIn(), ...o.ind.map((m) => m.fadeIn())) },
        { say: 'The double indirect pointer adds a level: a block of pointers to pointer blocks, which point to data. That is $1024^2${1024 squared} more blocks.',
          do: (s, o) => s.all(o.dindLabel.fadeIn(), ...o.dind.map((m) => m.fadeIn())) },
        { say: 'And the triple indirect adds one more level: $1024^3${1024 cubed} more blocks. Small files use only the cheap direct pointers; the tree grows only as the file does.',
          do: (s, o) => s.all(o.tindLabel.fadeIn(), ...o.tind.map((m) => m.fadeIn())) },
      ],
    },

    /* ── 7. inode-math ── */
    { id: 'inode-math', title: 'Inode math: maximum file size',
      scene(s) {
        const ptrNote = s.text(`4 KB blocks, 4-byte pointers → ${BLOCK} / ${PTR} = ${PER_BLOCK} pointers per block`,
          { x: 480, y: 65, size: 24, color: C.muted, visible: false });
        const rows = [
          { label: 'Direct', calc: '12 × 4 KB', result: '= 48 KB', color: C.blue },
          { label: 'Indirect', calc: '1024 × 4 KB', result: '= 4 MB', color: C.orange },
          { label: 'Double indirect', calc: '1024² × 4 KB', result: '= 4 GB', color: C.red },
          { label: 'Triple indirect', calc: '1024³ × 4 KB', result: '= 4 TB', color: C.yellow },
        ];
        const y = (i) => 145 + i * 70;
        const labels = rows.map((r, i) => s.text(r.label, { x: 80, y: y(i), size: 26, color: r.color, ...L, visible: false }));
        const calcs = rows.map((r, i) => s.text(r.calc, { x: 470, y: y(i), size: 26, color: C.muted, font: 'mono', visible: false }));
        const results = rows.map((r, i) => s.text(r.result, { x: 640, y: y(i), size: 26, color: r.color, font: 'mono', ...L, visible: false }));
        const total = s.text('Total ≈ 4 TB + 4 GB + 4 MB + 48 KB ≈ 4 TB',
          { x: 480, y: 445, size: 26, color: C.green, visible: false });
        const takeaway = s.text('Most files are small: direct pointers only, no extra reads',
          { x: 480, y: 500, size: 26, color: C.muted, visible: false });
        const ext4Note = s.text('Classic ext2/3 model; Pi 5\'s ext4 uses extents (max 16 TB)',
          { x: 480, y: 550, size: 24, color: C.muted, visible: false });
        return { ptrNote, labels, calcs, results, total, takeaway, ext4Note };
      },
      steps: [
        { say: 'Let\'s do the math. With 4 KB blocks and 4-byte pointers, each pointer block holds 4096 divided by 4, which is 1024 pointers.',
          do: (s, o) => o.ptrNote.fadeIn() },
        { say: 'The 12 direct pointers give 12 times 4 KB, which is 48 kilobytes. The single indirect adds 1024 times 4 KB, which is 4 megabytes.',
          do: (s, o) => s.all(o.labels[0].fadeIn(), o.calcs[0].fadeIn(), o.results[0].fadeIn(),
                              o.labels[1].fadeIn(), o.calcs[1].fadeIn(), o.results[1].fadeIn()) },
        { say: 'The double indirect gives 1024 squared times 4 KB, which is 4 gigabytes. The triple indirect: 1024 cubed times 4 KB, 4 terabytes.',
          do: (s, o) => s.all(o.labels[2].fadeIn(), o.calcs[2].fadeIn(), o.results[2].fadeIn(),
                              o.labels[3].fadeIn(), o.calcs[3].fadeIn(), o.results[3].fadeIn()) },
        { say: 'So in this classic ext2 and ext3 layout, the maximum file size is about 4 terabytes. But most files are small: they use only the direct pointers, so finding a block takes no extra reads beyond the inode. ext4, the default on the Pi 5, replaces this tree with extents, runs of contiguous blocks, and allows files up to 16 terabytes.',
          do: (s, o) => s.all(o.total.fadeIn(), o.takeaway.fadeIn(), o.ext4Note.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 8. blanks-inode ── */
    { id: 'blanks-inode', kind: 'blanks', title: 'Inode pointer math',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about inode addressing with 4 KB blocks and 4-byte pointers.',
      lines: [
        [{ tex: '\\text{12 direct pointers to 4 KB blocks address }\\blank{b1}\\text{ KB directly.}',
          blanks: {
            b1: { answer: { type: 'text', accept: ['48', '48 KB', '48KB'] }, width: 3, hint: '12 blocks of 4 KB each.' },
          } }],
        [{ tex: '\\text{One indirect block holds }\\blank{b2}\\text{ pointers.}',
          blanks: {
            b2: { answer: { type: 'text', accept: ['1024', '1,024', '2^10'] }, width: 4, hint: 'Block size divided by pointer size.' },
          } }],
        [{ tex: '\\text{The double indirect level addresses up to }\\blank{b3}\\text{ GB.}',
          blanks: {
            b3: { answer: { type: 'text', accept: ['4', '4 GB', '4GB'] }, width: 2, hint: '1024 × 1024 blocks of 4 KB each.' },
          } }],
      ],
      solution: [
        '12 direct pointers × 4 KB per block = 48 KB of directly addressable data.',
        'Each pointer is 4 bytes, so a 4 KB block holds 4096 ÷ 4 = 1024 pointers.',
        'Double indirect = $1024^2${1024 squared} blocks × 4 KB = $2^{20} \\times 2^{12} = 2^{32}${2 to the 20 times 2 to the 12 equals 2 to the 32} bytes = 4 GB.',
      ],
    },

    /* ── 9. ffs-problem ── */
    { id: 'ffs-problem', title: 'The old Unix FS problem',
      scene(s) {
        const diskLabel = s.text('disk', { x: 60, y: 75, size: 24, color: C.muted, ...L, visible: false });
        const disk = s.rect(60, 100, 840, 70, { fill: FILL.muted, color: C.muted, radius: 6, visible: false });
        const inodeZone = s.rect(60, 100, 140, 70, { fill: FILL.purple, color: C.purple, radius: 6, visible: false });
        const inodeZLabel = s.text('inodes', { x: 130, y: 135, size: 24, color: C.purple, visible: false });
        // One file's blocks 1–5, scattered across the data region.
        const dataPositions = [300, 440, 560, 730, 840];
        const dataBlks = dataPositions.map((x) =>
          s.rect(x, 100, 44, 70, { fill: FILL.blue, color: C.blue, radius: 4, visible: false }));
        const dataNums = dataPositions.map((x, i) =>
          s.text(`${i + 1}`, { x: x + 22, y: 135, size: 24, color: C.blue, visible: false }));
        const hopFrom = [200, ...dataPositions.slice(0, -1).map((x) => x + 44)];
        const seekArrows = dataPositions.map((x, i) => s.arrow(hopFrom[i], 195, x, 195, { color: C.red, visible: false }));
        const seekLabel = s.text('Long seeks: inode → block 1 → block 2 → …',
          { x: 480, y: 240, size: 26, color: C.red, visible: false });
        const problem = s.text('Inodes at one end, data scattered: seeks dominate',
          { x: 480, y: 330, size: 26, color: C.yellow, visible: false });
        const perf = s.text('Throughput fell to about 2% of the disk\'s bandwidth',
          { x: 480, y: 400, size: 26, color: C.red, visible: false });
        return { diskLabel, disk, inodeZone, inodeZLabel, dataBlks, dataNums, seekArrows, seekLabel, problem, perf };
      },
      steps: [
        { say: 'The original Unix file system from the 1970s kept all the inodes in one region at the start of the disk, with the data blocks after them.',
          do: (s, o) => s.all(o.diskLabel.fadeIn(), o.disk.fadeIn(), o.inodeZone.fadeIn(), o.inodeZLabel.fadeIn()) },
        { say: 'As the disk aged, free blocks were handed out from wherever they happened to be, so one file\'s blocks ended up spread across the platter. Reading the file meant a long seek before every block.',
          do: (s, o) => s.all(...o.dataBlks.map((b) => b.fadeIn()), ...o.dataNums.map((n) => n.fadeIn()),
                              ...o.seekArrows.map((a) => a.fadeIn()), o.seekLabel.fadeIn()) },
        { say: 'And the inode was always far from the data it pointed to. With seeks dominating, the file system delivered only about 2 percent of the disk\'s raw bandwidth.',
          do: (s, o) => s.all(o.problem.fadeIn(), o.perf.fadeIn()) },
      ],
    },

    /* ── 10. ffs-solution ── */
    { id: 'ffs-solution', title: 'FFS: cylinder groups',
      scene(s) {
        const gx = (i) => 40 + i * 225;
        const groups = [0, 1, 2, 3].map((i) =>
          s.rect(gx(i), 80, 205, 70, { fill: FILL.muted, color: i === 1 ? C.yellow : C.muted, radius: 8, visible: false }));
        const groupLabels = [0, 1, 2, 3].map((i) =>
          s.text(`group ${i}`, { x: gx(i) + 102.5, y: 115, size: 26, color: i === 1 ? C.yellow : C.muted, visible: false }));
        // Zoom into group 1: the same regions as the simple layout, one set per group.
        const zoom = [s.line(gx(1), 150, 40, 200, { color: C.muted, dash: true, visible: false }),
          s.line(gx(1) + 205, 150, 920, 200, { color: C.muted, dash: true, visible: false })];
        const parts = regionRow(s, 200, 90, { labels: ['Superblock\ncopy', ...REGIONS.slice(1).map((r) => r.label)] });
        const inodeMid = REGION_X[3] + REGIONS[3].w / 2;
        const dataMid = REGION_X[4] + REGIONS[4].w / 2;
        const seek = s.arrow(inodeMid, 315, dataMid, 315, { color: C.yellow, visible: false });
        const seekLabel = s.text('short seek', { x: (inodeMid + dataMid) / 2, y: 345, size: 24, color: C.yellow, visible: false });
        const principle = s.text('Keep a file\'s inode and its data in the same group',
          { x: 480, y: 410, size: 26, color: C.yellow, visible: false });
        const dirRule = s.text('Spread new directories across the groups',
          { x: 480, y: 470, size: 24, color: C.muted, visible: false });
        const reserved = s.text('Keep ~10% of blocks free so each group can still place data well',
          { x: 480, y: 525, size: 24, color: C.muted, visible: false });
        return { groups, groupLabels, zoom, parts, seek, seekLabel, principle, dirRule, reserved };
      },
      steps: [
        { say: 'Berkeley\'s Fast File System, F F S, divides the disk into cylinder groups. Zoom into one: each group has its own superblock copy, bitmaps, inode table, and data blocks.',
          do: (s, o) => s.all(...o.groups.map((g) => g.fadeIn()), ...o.groupLabels.map((l) => l.fadeIn()),
                              ...o.zoom.map((z) => z.fadeIn()), ...o.parts.boxes.map((b) => b.fadeIn()),
                              ...o.parts.texts.map((t) => t.fadeIn())) },
        { say: 'The key idea: put a file\'s inode in the same cylinder group as its data blocks. Going from the inode to the data is then a short seek within the group.',
          do: (s, o) => s.all(o.seek.fadeIn(), o.seekLabel.fadeIn(), o.principle.fadeIn()) },
        { say: 'New directories are spread across the groups for balance, and about 10 percent of the blocks are held in reserve, so a nearly full disk still has free blocks in good places.',
          do: (s, o) => s.all(o.dirRule.fadeIn(), o.reserved.fadeIn()) },
      ],
    },

    /* ── 11. ffs-details ── */
    { id: 'ffs-details', title: 'FFS optimizations',
      scene(s) {
        const opt1Title = s.text('Large blocks + fragments', { x: 240, y: 80, size: 26, color: C.orange, visible: false });
        const bigBlk = s.rect(80, 125, 320, 60, { fill: FILL.orange, color: C.orange, radius: 6, visible: false });
        const bigBlkLabel = s.text('4 KB block', { x: 240, y: 155, size: 24, color: C.orange, visible: false });
        const frags = [0, 1, 2, 3].map((i) =>
          s.rect(80 + i * 81, 200, 77, 56, { fill: FILL.yellow, color: C.yellow, radius: 4, visible: false }));
        const fragLabels = [0, 1, 2, 3].map((i) =>
          s.text('1 KB', { x: 80 + i * 81 + 38.5, y: 228, size: 24, color: C.yellow, visible: false }));
        const fragNote = s.text('A small file takes one 1 KB fragment instead of a whole 4 KB block',
          { x: 480, y: 330, size: 24, color: C.muted, visible: false });
        const opt2Title = s.text('Rotational layout', { x: 700, y: 80, size: 26, color: C.teal, visible: false });
        const rotNote = s.text('Skip sectors between logical blocks, so the next block arrives under the head just as the controller is ready for it',
          { x: 700, y: 200, size: 24, color: C.teal, width: 380, visible: false });
        const result = s.text('FFS: up to 47% of disk bandwidth, up from about 2%',
          { x: 480, y: 420, size: 26, color: C.green, visible: false });
        return { opt1Title, bigBlk, bigBlkLabel, frags, fragLabels, fragNote, opt2Title, rotNote, result };
      },
      steps: [
        { say: 'F F S moved to larger blocks, 4 KB instead of 512 bytes, which multiplied throughput. But a large block wastes space when the file is small.',
          do: (s, o) => s.all(o.opt1Title.fadeIn(), o.bigBlk.fadeIn(), o.bigBlkLabel.fadeIn()) },
        { say: 'The fix is fragments: a block can be split, say into four one-kilobyte fragments. A tiny file uses one fragment instead of wasting a whole 4 KB block.',
          do: (s, o) => s.all(...o.frags.map((f) => f.fadeIn()), ...o.fragLabels.map((l) => l.fadeIn()), o.fragNote.fadeIn()) },
        { say: 'F F S also laid blocks out with the disk\'s rotation in mind. It skipped sectors between logical blocks, so the next block arrived under the head just as the controller finished with the previous one.',
          do: (s, o) => s.all(o.opt2Title.fadeIn(), o.rotNote.fadeIn()) },
        { say: 'The result was dramatic: F F S reached up to 47 percent of the raw disk bandwidth, up from about 2 percent for the original Unix file system.',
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
        { id: 'seek', label: 'Reduce seek time between inode and data', why: 'Correct: the inode and data blocks are physically close on disk, so the head moves only a short distance when it reads the metadata and then the data.' },
        { id: 'cache', label: 'Improve RAM cache hit rate', why: 'Locality can help caching too, but cylinder groups exist to cut mechanical seek time on the disk.' },
        { id: 'size', label: 'Reduce inode size', why: 'No: cylinder groups do not change the inode structure or its size.' },
      ],
      hint: 'What does a spinning disk do physically when it reads an inode and then its data blocks? Which motion costs time?',
      solution: [
        'On a spinning disk, moving the read/write head between tracks (a seek) is the most expensive part of an access.',
        'With the inode and its data blocks in the same cylinder group, the head moves only a short distance, so seek times stay low.',
      ],
    },

    /* ── 13. workout-inode ── */
    { id: 'workout-inode', kind: 'workout', title: 'Compute block access for byte offset',
      say: 'Work it out.',
      prompt: 'A file uses 4 KB blocks and an inode with 12 direct pointers, single indirect, and double indirect (4-byte pointers). To read the byte at offset 5,000,000, which block number within the file is needed? Is that block reached via direct, single indirect, or double indirect? How many disk reads are required to reach it (not counting the inode itself)?',
      answer: { type: 'proof', noun: 'calculation' },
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
    { id: 'explain-fs', kind: 'explain', title: 'Why inodes scale better than FAT',
      say: 'Explain it back.',
      prompt: 'Why does a per-file multi-level index (the Unix inode) scale to large disks and large files better than a FAT-style file allocation table?',
      points: [
        'The inode is per-file: only the inodes of files in use need to be in memory, not a table covering the entire disk.',
        'FAT scales poorly: it has one entry per disk block, so a large disk needs a large table that must be cached in RAM or read from disk again and again.',
        'Reaching block k through FAT means following k links of the chain; an inode reaches it through at most a few pointer blocks.',
        'Multi-level indexing gives small files fast access through direct pointers while still supporting very large files through indirect levels.',
      ],
    },
  ],
};
