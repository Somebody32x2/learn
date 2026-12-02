/**
 * Lecture 13 · Virtual memory and page tables (Unit 4, lecture 1).
 * Design: os/PLAN.md § page-tables.
 *
 * AArch64 numbers throughout: 4 KB pages (12-bit offset), 39-bit VA (3-level),
 * 8-byte PTEs, 512 entries per table.  Kernel 6.12 terminology.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const L = { x: 50, anchor: [0, 0.5] };
const R = { anchor: [0.5, 0.5] };

/** Hex string from an integer, zero-padded to `digits`. */
const hex = (n, digits = 4) => '0x' + n.toString(16).toUpperCase().padStart(digits, '0');

/** Draw a row of bit-field segments: [{label, bits, color, fill}]. Returns group-like object. */
function bitField(s, segments, { x, y, height = 38, totalWidth = 540, labelSize = 24, bitSize = 20, visible = true } = {}) {
  const totalBits = segments.reduce((s, seg) => s + seg.bits, 0);
  const pxPerBit = totalWidth / totalBits;
  const mobs = [];
  let cx = x;
  for (const seg of segments) {
    const w = seg.bits * pxPerBit;
    const r = s.rect(cx, y, w, height, { color: seg.color || C.ink, fill: seg.fill || 'none', width: 2, visible });
    const lbl = s.text(seg.label, { x: cx + w / 2, y: y + height / 2, size: labelSize, color: seg.color || C.ink, ...R, visible });
    const range = seg.bits > 1
      ? `[${seg.hi}:${seg.lo}]`
      : `[${seg.lo}]`;
    const bits = s.text(range, { x: cx + w / 2, y: y + height + 18, size: bitSize, color: C.muted, ...R, visible });
    mobs.push(r, lbl, bits);
    cx += w;
  }
  return s.group(...mobs);
}

// ---------------------------------------------------------------- constants

const PAGE_BITS = 12;
const PAGE_SIZE = 4096;
const PTE_SIZE = 8;
const ENTRIES = 512; // 4096 / 8
const VA_BITS = 39;
const LEVELS = 3;
const IDX_BITS = 9; // log2(512)

// ---------------------------------------------------------------- walk example data

// VA = 0x7FFE_1A30 (39-bit, so top bit 0 → user space)
// Binary: 0_111111111_111111000_010000110_000110000
// L1 idx = 0b111111111 = 511, L2 idx = 0b111111000 = 504, L3 idx = 0b010000110 = 134, offset = 0xA30 = 2608
const WALK_VA = 0x7FFE1A30;
const WALK_L1 = 0x1FF; // bits [38:30] = 511
const WALK_L2 = 0x1F8; // bits [29:21] = 504
const WALK_L3 = 0x086; // bits [20:12] = 134
const WALK_OFF = 0xA30; // bits [11:0] = 2608

// Physical frame numbers at each level (made-up but realistic)
const L1_BASE = 0x8_0000; // TTBR points here (page frame)
const L2_BASE = 0xA_2000; // L1[511] → this frame
const L3_BASE = 0xB_7000; // L2[504] → this frame
const WALK_PFN = 0xD_E000; // L3[134] → final frame
const WALK_PA = WALK_PFN + WALK_OFF; // 0xDE000 + 0xA30 = 0xDEA30

// ---------------------------------------------------------------- the lecture

export default {
  id: 'page-tables',
  title: 'Virtual memory and page tables',
  goals: [
    'Understand why virtual memory exists: isolation, abstraction, overcommit',
    'Walk a multi-level page table to translate a virtual address',
    'Read a page table entry: PFN, valid, permissions, dirty, accessed bits',
    'Know the TLB and what a TLB miss costs',
  ],
  beats: [
    // ---- 1 ----
    {
      id: 'why-vm',
      title: 'The illusion of a private address space',
      scene(s) {
        // Two virtual address spaces (tall rects) on the left, physical memory on the right
        const title = s.tex('\\text{Why virtual memory?}', { x: 480, y: 42, size: 44, ...R, visible: false });

        // Process A virtual space
        const vaA = s.rect(60, 100, 120, 380, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const vaALbl = s.text('Process A', { x: 120, y: 85, size: 24, color: C.blue, ...R, visible: false });
        const vaAAddr = s.text('0x400000', { x: 120, y: 200, size: 22, font: 'mono', color: C.blue, ...R, visible: false });

        // Process B virtual space
        const vaB = s.rect(260, 100, 120, 380, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const vaBLbl = s.text('Process B', { x: 320, y: 85, size: 24, color: C.red, ...R, visible: false });
        const vaBAddr = s.text('0x400000', { x: 320, y: 200, size: 22, font: 'mono', color: C.red, ...R, visible: false });

        // Physical memory
        const phys = s.rect(620, 100, 160, 380, { color: C.green, fill: FILL.green, radius: 8, visible: false });
        const physLbl = s.text('Physical RAM', { x: 700, y: 85, size: 24, color: C.green, ...R, visible: false });
        const physA = s.rect(630, 150, 140, 60, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const physALbl = s.text('A\'s frame', { x: 700, y: 180, size: 20, color: C.blue, ...R, visible: false });
        const physB = s.rect(630, 320, 140, 60, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const physBLbl = s.text('B\'s frame', { x: 700, y: 350, size: 20, color: C.red, ...R, visible: false });

        // Mapping arrows
        const arrA = s.arrow(180, 200, 630, 180, { color: C.blue, width: 2.5, visible: false });
        const arrB = s.arrow(380, 200, 630, 350, { color: C.red, width: 2.5, visible: false });

        const note = s.text('Same virtual address, different physical frames', { x: 480, y: 530, size: 28, color: C.yellow, ...R, visible: false });

        return { title, vaA, vaALbl, vaAAddr, vaB, vaBLbl, vaBAddr, phys, physLbl, physA, physALbl, physB, physBLbl, arrA, arrB, note };
      },
      steps: [
        {
          say: 'Every process believes it owns a huge, private slab of memory starting at address zero. Process A thinks it owns `0x400000`{address zero x four zero zero zero zero zero}. Process B thinks the same.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.vaA.fadeIn({ shift: [0, 20] }), o.vaALbl.fadeIn(), o.vaAAddr.fadeIn());
            await s.all(o.vaB.fadeIn({ shift: [0, 20] }), o.vaBLbl.fadeIn(), o.vaBAddr.fadeIn());
          },
        },
        {
          say: 'But there is only one physical RAM. The hardware maps each process\'s virtual addresses to different physical frames. A writes to its own copy, B writes to its own copy. Neither can see the other.',
          do: async (s, o) => {
            await s.all(o.phys.fadeIn({ shift: [0, 20] }), o.physLbl.fadeIn());
            await s.all(o.physA.fadeIn(), o.physALbl.fadeIn(), o.physB.fadeIn(), o.physBLbl.fadeIn());
            await s.all(o.arrA.draw(), o.arrB.draw());
            await o.note.fadeIn();
          },
        },
        {
          say: 'That is virtual memory: isolation between processes, a clean abstraction for programmers, and the ability to overcommit, promising more memory than physically exists.',
          do: async (s, o) => {
            await o.arrA.indicate();
            await o.arrB.indicate();
          },
        },
      ],
    },

    // ---- 2 ----
    {
      id: 'page-concept',
      title: 'Pages and offsets',
      scene(s) {
        const title = s.tex('\\text{Virtual memory is paged}', { x: 480, y: 42, size: 40, ...R, visible: false });
        const explain = s.text('A 39-bit virtual address splits into a page number and a 12-bit offset.', { x: 480, y: 90, size: 26, color: C.muted, ...R, visible: false });

        // Bit field: VPN [38:12] and Offset [11:0]
        const bf = bitField(s, [
          { label: 'Virtual Page Number (VPN)', bits: 27, color: C.blue, fill: FILL.blue, hi: 38, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 140, y: 180, totalWidth: 680, height: 44, visible: false });

        const vpnNote = s.tex('2^{27} \\text{ pages} = 128\\text{M pages}', { x: 310, y: 290, size: 30, color: C.blue, ...R, visible: false });
        const offNote = s.tex('2^{12} = 4096 \\text{ bytes per page}', { x: 650, y: 290, size: 30, color: C.green, ...R, visible: false });

        // Example VA
        const exTitle = s.text('Example:', { x: 140, y: 370, size: 28, visible: false });
        const exVA = s.text('0x7FFE1A30', { x: 400, y: 370, size: 36, font: 'mono', color: C.yellow, ...R, visible: false });
        const exVPN = s.text('VPN = 0x7FFE1', { x: 300, y: 440, size: 30, font: 'mono', color: C.blue, ...R, visible: false });
        const exOff = s.text('Offset = 0xA30', { x: 600, y: 440, size: 30, font: 'mono', color: C.green, ...R, visible: false });
        const exCalc = s.text('0x7FFE1A30 >> 12 = 0x7FFE1', { x: 480, y: 510, size: 26, font: 'mono', color: C.muted, ...R, visible: false });

        return { title, explain, bf, vpnNote, offNote, exTitle, exVA, exVPN, exOff, exCalc };
      },
      steps: [
        {
          say: 'Virtual memory is divided into fixed-size pages. On AArch64, the standard page is four kilobytes: that is two to the twelve bytes, so the bottom twelve bits of any address are the offset within a page.',
          do: async (s, o) => {
            await o.title.write();
            await o.explain.fadeIn();
            await o.bf.fadeIn({ shift: [0, 20] });
          },
        },
        {
          say: 'The upper twenty-seven bits are the virtual page number, the VPN. With a 39-bit address space, that gives us one hundred twenty-eight million possible pages.',
          do: async (s, o) => {
            await s.all(o.vpnNote.write(), o.offNote.write());
          },
        },
        {
          say: 'Take the address `0x7FFE1A30`{zero x seven F F E one A three zero}. Shift right by twelve to get VPN `0x7FFE1`{zero x seven F F E one}. The bottom twelve bits, `0xA30`{zero x A three zero}, are the offset.',
          do: async (s, o) => {
            await s.all(o.exTitle.fadeIn(), o.exVA.write());
            await s.all(o.exVPN.write(), o.exOff.write());
            await o.exCalc.fadeIn();
          },
        },
      ],
    },

    // ---- 3 ----
    {
      id: 'single-level',
      title: 'A single-level page table',
      scene(s) {
        const title = s.tex('\\text{Single-level page table}', { x: 480, y: 36, size: 40, ...R, visible: false });

        // VA bit field
        const vaBF = bitField(s, [
          { label: 'VPN', bits: 27, color: C.blue, fill: FILL.blue, hi: 38, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 50, y: 80, totalWidth: 400, height: 32, labelSize: 20, bitSize: 16, visible: false });

        // Page table (small representation)
        const ptX = 500, ptY = 130, ptW = 160, rowH = 36;
        const ptLabel = s.text('Page Table', { x: ptX + ptW / 2, y: ptY - 15, size: 22, color: C.muted, ...R, visible: false });
        const entries = [];
        const labels = ['VPN 0', 'VPN 1', 'VPN 2', 'VPN 3', 'VPN 4', 'VPN 5', '…'];
        const pfns = ['PFN 0x3A', 'PFN 0x7C', '(invalid)', 'PFN 0x12', 'PFN 0x55', 'PFN 0x91', ''];
        for (let i = 0; i < 7; i++) {
          const yy = ptY + i * rowH;
          const bg = i === 5 ? FILL.yellow : (i === 2 ? FILL.red : 'none');
          const col = i === 2 ? C.red : C.ink;
          entries.push({
            rect: s.rect(ptX, yy, ptW, rowH, { color: C.muted, fill: bg, width: 1.5, visible: false }),
            idx: s.text(labels[i], { x: ptX - 10, y: yy + rowH / 2, size: 18, color: C.muted, anchor: [1, 0.5], visible: false }),
            val: s.text(pfns[i], { x: ptX + ptW / 2, y: yy + rowH / 2, size: 18, color: col, ...R, visible: false }),
          });
        }
        const ptGroup = s.group(...entries.flatMap(e => [e.rect, e.idx, e.val]));

        // Animated lookup arrow
        const lookupArrow = s.arrow(300, 96, ptX - 5, ptY + 5 * rowH + rowH / 2, { color: C.yellow, width: 2.5, dash: true, visible: false });

        // PA construction
        const paLabel = s.tex('\\text{PA} = \\col{red}{\\text{PFN}} \\,\\|\\, \\col{green}{\\text{Offset}}', { x: 480, y: 430, size: 32, ...R, visible: false });

        const paBF = bitField(s, [
          { label: 'PFN 0x91', bits: 27, color: C.red, fill: FILL.red, hi: 38, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 170, y: 480, totalWidth: 500, height: 36, labelSize: 20, bitSize: 16, visible: false });

        return { title, vaBF, ptLabel, entries, ptGroup, lookupArrow, paLabel, paBF };
      },
      steps: [
        {
          say: 'The simplest design: one big array of page table entries, one per virtual page. The VPN is the index into the table.',
          do: async (s, o) => {
            await o.title.write();
            await o.vaBF.fadeIn({ shift: [0, 10] });
            await o.ptLabel.fadeIn();
            await s.stagger(o.entries.map(e => () => s.all(e.rect.fadeIn(), e.idx.fadeIn(), e.val.fadeIn())), 100);
          },
        },
        {
          say: 'Want to translate VPN five? Index into the table at position five, read the page table entry. It says the physical frame number is `0x91`{zero x nine one}.',
          do: async (s, o) => {
            await o.lookupArrow.draw();
            await o.entries[5].rect.indicate();
          },
        },
        {
          say: 'Concatenate that physical frame number with the original offset, and you have the physical address. VPN maps to PFN, offset stays the same.',
          do: async (s, o) => {
            await o.paLabel.write();
            await o.paBF.fadeIn({ shift: [0, 10] });
          },
        },
      ],
    },

    // ---- 4 ----
    {
      id: 'try-translate',
      kind: 'try',
      title: 'Translate an address',
      say: 'Use the page table to find the physical address.',
      prompt: 'A process accesses virtual address `0x5A30` (VPN = 5, offset = `0xA30`). The page table says VPN 5 maps to PFN `0x91`. What is the physical address? (Enter as hex, e.g. `0x91A30`.)',
      answer: { type: 'text', value: '0x91A30', accept: ['0x91A30'] },
      choices: [
        { id: 'a', label: '`0x91A30`', why: 'Correct! PA = PFN concatenated with the offset: `0x91` << 12 | `0xA30` = `0x91A30`.' },
        { id: 'b', label: '`0x91000`', why: 'That is the base of the physical frame. You still need to add the offset `0xA30`.' },
        { id: 'c', label: '`0x5A30`', why: 'That is the original virtual address. You need to replace the VPN with the PFN.' },
        { id: 'd', label: '`0x96A30`', why: 'You added VPN + PFN. The VPN is replaced by the PFN, not added to it.' },
      ],
      hint: 'The physical address is PFN shifted left by 12 bits, OR-ed with the offset.',
      solution: [
        'VPN = 5 → page table entry gives PFN = `0x91`.',
        'PA = (`0x91` << 12) | `0xA30` = `0xAB100`.',
      ],
    },

    // ---- 5 ----
    {
      id: 'pte-bits',
      title: 'Inside a page table entry',
      scene(s) {
        const title = s.tex('\\text{Page table entry (PTE)}', { x: 480, y: 36, size: 40, ...R, visible: false });
        const subtitle = s.text('AArch64 stage-3 descriptor (8 bytes = 64 bits)', { x: 480, y: 76, size: 24, color: C.muted, ...R, visible: false });

        // PTE bit field — simplified AArch64 layout
        const pte = bitField(s, [
          { label: 'Reserved', bits: 12, color: C.muted, fill: 'none', hi: 63, lo: 52 },
          { label: 'PFN', bits: 36, color: C.purple, fill: FILL.purple, hi: 51, lo: 16 },
          { label: 'nG', bits: 1, color: C.muted, fill: 'none', hi: 11, lo: 11 },
          { label: 'AF', bits: 1, color: C.orange, fill: FILL.orange, hi: 10, lo: 10 },
          { label: 'SH', bits: 2, color: C.muted, fill: 'none', hi: 9, lo: 8 },
          { label: 'AP', bits: 2, color: C.teal, fill: FILL.teal, hi: 7, lo: 6 },
          { label: 'Idx', bits: 4, color: C.muted, fill: 'none', hi: 5, lo: 2 },
          { label: 'V', bits: 1, color: C.green, fill: FILL.green, hi: 1, lo: 1 },
          { label: 'T', bits: 1, color: C.muted, fill: 'none', hi: 0, lo: 0 },
        ], { x: 40, y: 140, totalWidth: 880, height: 48, labelSize: 20, bitSize: 16, visible: false });

        // Explanation cards for key fields
        const cards = [
          { label: 'Valid (V)', desc: 'Is this entry mapped?', color: C.green, y: 270 },
          { label: 'PFN', desc: 'Physical frame number — where in RAM', color: C.purple, y: 320 },
          { label: 'AP — Access Permission', desc: 'Read-only or read/write; EL0 or EL1 only', color: C.teal, y: 370 },
          { label: 'AF — Access Flag', desc: 'Hardware sets it on first access (like "accessed")', color: C.orange, y: 420 },
          { label: 'DBM — Dirty Bit', desc: 'Set on write (managed via AP bits on AArch64)', color: C.yellow, y: 470 },
        ];
        const cardMobs = cards.map(c => ({
          dot: s.rect(60, c.y - 10, 16, 16, { color: c.color, fill: c.color, radius: 3, visible: false }),
          label: s.text(c.label, { x: 90, y: c.y - 2, size: 26, color: c.color, anchor: [0, 0.5], visible: false }),
          desc: s.text(c.desc, { x: 340, y: c.y - 2, size: 24, color: C.muted, anchor: [0, 0.5], visible: false }),
        }));

        const note = s.text('Execute permission comes from a separate XN (execute-never) bit', { x: 480, y: 540, size: 22, color: C.muted, ...R, visible: false });

        return { title, subtitle, pte, cardMobs, note };
      },
      steps: [
        {
          say: 'Each page table entry is sixty-four bits. The big chunk in the middle is the physical frame number. At the bottom, bit one is the valid bit: is this page mapped at all?',
          do: async (s, o) => {
            await o.title.write();
            await o.subtitle.fadeIn();
            await o.pte.fadeIn({ shift: [0, 10] });
          },
        },
        {
          say: 'The access permission bits control read and write. The access flag is set by hardware on first touch. And writes are tracked too: the dirty bit modifier lets the kernel know which pages have been written.',
          do: async (s, o) => {
            for (const c of o.cardMobs) {
              await s.all(c.dot.fadeIn(), c.label.fadeIn(), c.desc.fadeIn());
            }
          },
        },
        {
          say: 'There is also an execute-never bit to prevent running data as code. These permission bits are what give you memory protection: a user process cannot write to kernel pages.',
          do: async (s, o) => {
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ---- 6 ----
    {
      id: 'problem-size',
      title: 'The scaling problem',
      scene(s) {
        const title = s.tex('\\text{One table per address space?}', { x: 480, y: 36, size: 40, ...R, visible: false });

        const calc1 = s.tex('\\text{48-bit VA: } 2^{48 - 12} = 2^{36} \\text{ entries}', { x: 480, y: 140, size: 34, ...R, visible: false });
        const calc2 = s.tex('2^{36} \\times 8 \\text{ bytes} = 2^{39} \\text{ bytes} = 512\\text{ GB}', { x: 480, y: 210, size: 34, color: C.red, ...R, visible: false });
        const stamp = s.stamp('per process!', { x: 760, y: 210, size: 28, color: 'red', rotate: -6 });

        const calc3 = s.tex('\\text{39-bit VA: } 2^{27} \\times 8 = 1\\text{ GB}', { x: 480, y: 310, size: 34, ...R, visible: false });
        const still = s.text('Still too much — most of it would be "invalid" entries.', { x: 480, y: 370, size: 28, color: C.yellow, ...R, visible: false });

        const idea = s.tex('\\text{Idea: only allocate table pages that are needed}', { x: 480, y: 470, size: 32, color: C.green, ...R, visible: false });
        const arrow = s.arrow(480, 500, 480, 550, { color: C.green, width: 3, visible: false });
        const next = s.text('Multi-level page tables', { x: 480, y: 570, size: 30, color: C.green, ...R, visible: false });

        return { title, calc1, calc2, stamp, calc3, still, idea, arrow, next };
      },
      steps: [
        {
          say: 'Here is the problem. With a 48-bit virtual address, you need two to the thirty-six entries, times eight bytes each. That is 512 gigabytes of page table, per process. Absurd.',
          do: async (s, o) => {
            await o.title.write();
            await o.calc1.write();
            await o.calc2.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'Even a 39-bit address space needs one gigabyte. Most of those entries would be invalid, covering virtual addresses the process never uses.',
          do: async (s, o) => {
            await o.calc3.write();
            await o.still.fadeIn();
          },
        },
        {
          say: 'The fix: only allocate table pages for regions that actually contain mappings. That is what multi-level page tables give us.',
          do: async (s, o) => {
            await o.idea.write();
            await s.all(o.arrow.draw(), o.next.fadeIn());
          },
        },
      ],
    },

    // ---- 7 ----
    {
      id: 'multi-level',
      title: 'Multi-level page tables',
      scene(s) {
        const title = s.tex('\\text{3-level walk (AArch64, 39-bit VA)}', { x: 480, y: 30, size: 36, ...R, visible: false });

        // VA bit field split into L1[9]:L2[9]:L3[9]:Offset[12]
        const vaBF = bitField(s, [
          { label: 'L1 idx', bits: 9, color: C.red, fill: FILL.red, hi: 38, lo: 30 },
          { label: 'L2 idx', bits: 9, color: C.orange, fill: FILL.orange, hi: 29, lo: 21 },
          { label: 'L3 idx', bits: 9, color: C.teal, fill: FILL.teal, hi: 20, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 100, y: 76, totalWidth: 720, height: 36, labelSize: 20, bitSize: 16, visible: false });

        const sizeNote = s.tex('\\text{Each table: } 512 \\times 8 = 4096 \\text{ bytes} = 1 \\text{ page}', { x: 480, y: 148, size: 24, color: C.muted, ...R, visible: false });

        // 4 level boxes: TTBR → L1 → L2 → L3 → PFN
        const boxW = 100, boxH = 180, gap = 90;
        const startX = 55;
        const topY = 200;

        // TTBR register
        const ttbr = s.rect(startX, topY + 60, 80, 40, { color: C.purple, fill: FILL.purple, radius: 6, visible: false });
        const ttbrLbl = s.text('TTBR', { x: startX + 40, y: topY + 50, size: 22, color: C.purple, ...R, visible: false });

        // Level tables
        const levels = [
          { label: 'L1 Table', color: C.red, fill: FILL.red },
          { label: 'L2 Table', color: C.orange, fill: FILL.orange },
          { label: 'L3 Table', color: C.teal, fill: FILL.teal },
        ].map((lv, i) => {
          const lx = startX + 110 + i * (boxW + gap);
          return {
            rect: s.rect(lx, topY, boxW, boxH, { color: lv.color, fill: lv.fill, radius: 6, visible: false }),
            label: s.text(lv.label, { x: lx + boxW / 2, y: topY - 12, size: 20, color: lv.color, ...R, visible: false }),
            entries: s.text('512 entries', { x: lx + boxW / 2, y: topY + boxH + 16, size: 18, color: C.muted, ...R, visible: false }),
            highlight: s.rect(lx + 5, topY + 80, boxW - 10, 24, { color: C.yellow, fill: FILL.yellow, radius: 3, visible: false }),
          };
        });

        // Result
        const pfnBox = s.rect(startX + 110 + 3 * (boxW + gap), topY + 50, 110, 50, { color: C.green, fill: FILL.green, radius: 6, visible: false });
        const pfnLbl = s.text('Physical\nFrame', { x: startX + 110 + 3 * (boxW + gap) + 55, y: topY + 75, size: 20, color: C.green, ...R, visible: false });

        // Arrows between levels
        const arrows = [];
        // TTBR → L1
        arrows.push(s.arrow(startX + 80, topY + 80, startX + 110, topY + 90, { color: C.purple, width: 2.5, visible: false }));
        for (let i = 0; i < 2; i++) {
          const x1 = startX + 110 + i * (boxW + gap) + boxW;
          const x2 = startX + 110 + (i + 1) * (boxW + gap);
          arrows.push(s.arrow(x1, topY + 92, x2, topY + 92, { color: levels[i].color, width: 2.5, visible: false }));
        }
        // L3 → PFN
        arrows.push(s.arrow(startX + 110 + 2 * (boxW + gap) + boxW, topY + 92, startX + 110 + 3 * (boxW + gap), topY + 75, { color: C.teal, width: 2.5, visible: false }));

        // Walk description steps
        const walkSteps = [
          s.tex('\\text{TTBR} \\rightarrow \\text{L1 base}', { x: 480, y: 430, size: 26, color: C.purple, ...R, visible: false }),
          s.tex('\\text{L1}[i_1] \\rightarrow \\text{L2 base}', { x: 480, y: 465, size: 26, color: C.red, ...R, visible: false }),
          s.tex('\\text{L2}[i_2] \\rightarrow \\text{L3 base}', { x: 480, y: 500, size: 26, color: C.orange, ...R, visible: false }),
          s.tex('\\text{L3}[i_3] \\rightarrow \\text{PFN}', { x: 480, y: 535, size: 26, color: C.teal, ...R, visible: false }),
          s.tex('\\text{PA} = \\text{PFN} \\| \\text{Offset}', { x: 480, y: 570, size: 26, color: C.green, ...R, visible: false }),
        ];

        return { title, vaBF, sizeNote, ttbr, ttbrLbl, levels, pfnBox, pfnLbl, arrows, walkSteps };
      },
      steps: [
        {
          say: 'Split the 39-bit VA into three nine-bit indexes and a twelve-bit offset. Each nine bits selects one of 512 entries. Each table is exactly one page: 512 entries times eight bytes equals four kilobytes.',
          do: async (s, o) => {
            await o.title.write();
            await o.vaBF.fadeIn({ shift: [0, 10] });
            await o.sizeNote.fadeIn();
          },
        },
        {
          say: 'The walk starts at the TTBR register, which holds the physical address of the L1 table. Use the first nine bits to index into L1. That entry gives you the base of an L2 table.',
          do: async (s, o) => {
            await s.all(o.ttbr.fadeIn(), o.ttbrLbl.fadeIn());
            await s.all(o.levels[0].rect.fadeIn(), o.levels[0].label.fadeIn(), o.levels[0].entries.fadeIn());
            await o.arrows[0].draw();
            await o.levels[0].highlight.fadeIn();
            await o.walkSteps[0].fadeIn();
            await o.walkSteps[1].fadeIn();
          },
        },
        {
          say: 'The next nine bits index into L2, giving the base of an L3 table. The last nine bits index into L3, giving the final physical frame number. Concatenate that with the offset: done.',
          do: async (s, o) => {
            await s.all(o.levels[1].rect.fadeIn(), o.levels[1].label.fadeIn(), o.levels[1].entries.fadeIn());
            await o.arrows[1].draw();
            await o.levels[1].highlight.fadeIn();
            await o.walkSteps[2].fadeIn();
            await s.all(o.levels[2].rect.fadeIn(), o.levels[2].label.fadeIn(), o.levels[2].entries.fadeIn());
            await o.arrows[2].draw();
            await o.levels[2].highlight.fadeIn();
            await o.walkSteps[3].fadeIn();
            await s.all(o.pfnBox.fadeIn(), o.pfnLbl.fadeIn());
            await o.arrows[3].draw();
            await o.walkSteps[4].fadeIn();
          },
        },
      ],
    },

    // ---- 8 ----
    {
      id: 'blanks-va-split',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Think about which bits go to which level.',
      prompt: 'For a 39-bit VA with 4 KB pages and 3-level page tables, fill in each field.',
      lines: [
        [{ tex: '\\text{Bits [38:30] select the } \\blank{f1} \\text{ table entry}', blanks: { f1: { answer: { type: 'text', value: 'L1', accept: ['L1'] }, width: 2, hint: 'The highest index bits go to the first level.' } } }],
        [{ tex: '\\text{Bits [29:21] select the } \\blank{f2} \\text{ table entry}', blanks: { f2: { answer: { type: 'text', value: 'L2', accept: ['L2'] }, width: 2, hint: 'The middle index bits go to the second level.' } } }],
        [{ tex: '\\text{Bits [20:12] select the } \\blank{f3} \\text{ table entry}', blanks: { f3: { answer: { type: 'text', value: 'L3', accept: ['L3'] }, width: 2, hint: 'The lowest index bits go to the last level.' } } }],
        [{ tex: '\\text{Bits [11:0] are the } \\blank{f4}', blanks: { f4: { answer: { type: 'text', value: 'page offset', accept: ['page offset'] }, width: 4, hint: '12 bits = 4 KB page, so these locate a byte within the page.' } } }],
      ],
      solution: [
        'Bits [38:30] → **L1** (first-level table index, 9 bits → 512 entries).',
        'Bits [29:21] → **L2** (second-level table index).',
        'Bits [20:12] → **L3** (third-level table index, gives the final PFN).',
        'Bits [11:0] → **page offset** (byte within the 4 KB page).',
      ],
    },

    // ---- 9 ----
    {
      id: 'walk-example',
      title: 'A concrete page table walk',
      scene(s) {
        const title = s.tex('\\text{Walk: 0x7FFE1A30}', { x: 480, y: 30, size: 36, color: C.yellow, ...R, visible: false });

        // VA decomposition
        const decomp = s.tex(
          `\\text{0x7FFE1A30} = \\col{red}{${WALK_L1}}\\,:\\,\\col{orange}{${WALK_L2}}\\,:\\,\\col{teal}{${WALK_L3}}\\,:\\,\\col{green}{\\text{0x${WALK_OFF.toString(16).toUpperCase()}}}`,
          { x: 480, y: 76, size: 26, ...R, visible: false },
        );

        // Three small tables side by side
        const tblW = 170, tblH = 32;
        const makeTable = (label, color, fill, x, y, idx, result) => {
          const hdr = s.text(label, { x: x + tblW / 2, y: y - 14, size: 20, color, ...R, visible: false });
          // Show 3 rows: "...", the entry, "..."
          const rows = [];
          const rowData = [
            { text: '…', highlight: false },
            { text: `[${idx}] → ${result}`, highlight: true },
            { text: '…', highlight: false },
          ];
          for (let i = 0; i < 3; i++) {
            const ry = y + i * tblH;
            const bg = rowData[i].highlight ? fill : 'none';
            rows.push({
              rect: s.rect(x, ry, tblW, tblH, { color: C.muted, fill: bg, width: 1, visible: false }),
              text: s.text(rowData[i].text, { x: x + tblW / 2, y: ry + tblH / 2, size: 18, color: rowData[i].highlight ? color : C.muted, ...R, visible: false }),
            });
          }
          return { hdr, rows };
        };

        const tblY = 140;
        const l1Tbl = makeTable('L1 Table', C.red, FILL.red, 60, tblY, WALK_L1, hex(L2_BASE, 5));
        const l2Tbl = makeTable('L2 Table', C.orange, FILL.orange, 310, tblY, WALK_L2, hex(L3_BASE, 5));
        const l3Tbl = makeTable('L3 Table', C.teal, FILL.teal, 560, tblY, WALK_L3, hex(WALK_PFN, 5));

        // Arrows between tables
        const arr1 = s.arrow(230, tblY + tblH + tblH / 2, 310, tblY + tblH + tblH / 2, { color: C.red, width: 2.5, visible: false });
        const arr2 = s.arrow(480, tblY + tblH + tblH / 2, 560, tblY + tblH + tblH / 2, { color: C.orange, width: 2.5, visible: false });

        // TTBR
        const ttbr = s.text(`TTBR = ${hex(L1_BASE, 5)}`, { x: 60, y: tblY - 50, size: 22, font: 'mono', color: C.purple, anchor: [0, 0.5], visible: false });
        const ttbrArr = s.arrow(60, tblY - 30, 60, tblY - 2, { color: C.purple, width: 2, visible: false });

        // Final result
        const result1 = s.tex(
          `\\text{PFN} = \\col{teal}{\\text{${hex(WALK_PFN, 5)}}}`,
          { x: 480, y: 360, size: 30, ...R, visible: false },
        );
        const result2 = s.tex(
          `\\text{PA} = \\col{teal}{\\text{${hex(WALK_PFN, 5)}}} + \\col{green}{\\text{0x${WALK_OFF.toString(16).toUpperCase()}}} = \\col{green}{\\text{${hex(WALK_PA, 5)}}}`,
          { x: 480, y: 420, size: 30, ...R, visible: false },
        );

        // Step-by-step walk annotations
        const step1 = s.tex(`\\text{1. TTBR} \\rightarrow \\text{L1 base ${hex(L1_BASE, 5)}}`, { x: 60, y: 490, size: 22, color: C.purple, anchor: [0, 0.5], visible: false });
        const step2 = s.tex(`\\text{2. L1}[\\col{red}{${WALK_L1}}] \\rightarrow \\text{${hex(L2_BASE, 5)}}`, { x: 60, y: 520, size: 22, color: C.red, anchor: [0, 0.5], visible: false });
        const step3 = s.tex(`\\text{3. L2}[\\col{orange}{${WALK_L2}}] \\rightarrow \\text{${hex(L3_BASE, 5)}}`, { x: 60, y: 550, size: 22, color: C.orange, anchor: [0, 0.5], visible: false });
        const step4 = s.tex(`\\text{4. L3}[\\col{teal}{${WALK_L3}}] \\rightarrow \\text{${hex(WALK_PFN, 5)}}`, { x: 60, y: 580, size: 22, color: C.teal, anchor: [0, 0.5], visible: false });

        return { title, decomp, l1Tbl, l2Tbl, l3Tbl, arr1, arr2, ttbr, ttbrArr, result1, result2, step1, step2, step3, step4 };
      },
      steps: [
        {
          say: 'Let\'s walk a real address. `0x7FFE1A30`{zero x seven F F E one A three zero}. Split it: L1 index 511, L2 index 504, L3 index 134, offset `0xA30`{A three zero}.',
          do: async (s, o) => {
            await o.title.write();
            await o.decomp.write();
          },
        },
        {
          say: 'Start at the TTBR register. It points to the L1 table. Entry 511 gives us the base of an L2 table. Entry 504 there gives us the base of an L3 table.',
          do: async (s, o) => {
            await s.all(o.ttbr.fadeIn(), o.ttbrArr.draw());
            await s.all(o.l1Tbl.hdr.fadeIn(), ...o.l1Tbl.rows.map(r => s.all(r.rect.fadeIn(), r.text.fadeIn())));
            await o.step1.fadeIn();
            await o.step2.fadeIn();
            await o.arr1.draw();
            await s.all(o.l2Tbl.hdr.fadeIn(), ...o.l2Tbl.rows.map(r => s.all(r.rect.fadeIn(), r.text.fadeIn())));
            await o.step3.fadeIn();
          },
        },
        {
          say: 'Entry 134 in L3 gives us the physical frame number. Paste the offset onto it, and the physical address is `0xDEA30`{zero x D E A three zero}. Three memory accesses to do it.',
          do: async (s, o) => {
            await o.arr2.draw();
            await s.all(o.l3Tbl.hdr.fadeIn(), ...o.l3Tbl.rows.map(r => s.all(r.rect.fadeIn(), r.text.fadeIn())));
            await o.step4.fadeIn();
            await o.result1.write();
            await o.result2.write();
          },
        },
      ],
    },

    // ---- 10 ----
    {
      id: 'sparse-benefit',
      title: 'Sparse address spaces save memory',
      scene(s) {
        const title = s.tex('\\text{Why multi-level saves memory}', { x: 480, y: 36, size: 38, ...R, visible: false });

        // L1 table on the left, with most entries invalid
        const l1X = 100, l1Y = 100, l1W = 140, rowH = 28;
        const l1Lbl = s.text('L1 Table (512 entries)', { x: l1X + l1W / 2, y: l1Y - 14, size: 20, color: C.red, ...R, visible: false });

        // Show entries 0, 1 (text+data), then gap, then 511 (stack)
        const l1Rows = [
          { idx: '0', label: 'text', valid: true, color: C.blue },
          { idx: '1', label: 'data', valid: true, color: C.blue },
          { idx: '2', label: 'invalid', valid: false, color: C.muted },
          { idx: '…', label: '', valid: false, color: C.muted },
          { idx: '510', label: 'invalid', valid: false, color: C.muted },
          { idx: '511', label: 'stack', valid: true, color: C.green },
        ].map((row, i) => {
          const ry = l1Y + i * (rowH + 4);
          const fill = row.valid ? (row.color === C.blue ? FILL.blue : FILL.green) : 'none';
          return {
            rect: s.rect(l1X, ry, l1W, rowH, { color: row.color, fill, width: 1.5, radius: 3, visible: false }),
            idx: s.text(row.idx, { x: l1X - 8, y: ry + rowH / 2, size: 16, color: C.muted, anchor: [1, 0.5], visible: false }),
            label: s.text(row.label, { x: l1X + l1W / 2, y: ry + rowH / 2, size: 18, color: row.valid ? row.color : C.muted, ...R, visible: false }),
          };
        });

        // Right side: subtrees
        const subX = 340;
        const sub0 = s.rect(subX, l1Y, 110, 60, { color: C.blue, fill: FILL.blue, radius: 6, visible: false });
        const sub0Lbl = s.text('L2+L3 for text', { x: subX + 55, y: l1Y + 30, size: 16, color: C.blue, ...R, visible: false });
        const sub1 = s.rect(subX, l1Y + 70, 110, 60, { color: C.blue, fill: FILL.blue, radius: 6, visible: false });
        const sub1Lbl = s.text('L2+L3 for data', { x: subX + 55, y: l1Y + 100, size: 16, color: C.blue, ...R, visible: false });
        const sub511 = s.rect(subX, l1Y + 160, 110, 60, { color: C.green, fill: FILL.green, radius: 6, visible: false });
        const sub511Lbl = s.text('L2+L3 for stack', { x: subX + 55, y: l1Y + 190, size: 16, color: C.green, ...R, visible: false });

        // Arrows from valid entries to subtrees
        const arrSub0 = s.arrow(l1X + l1W, l1Y + rowH / 2, subX, l1Y + 30, { color: C.blue, width: 2, visible: false });
        const arrSub1 = s.arrow(l1X + l1W, l1Y + (rowH + 4) + rowH / 2, subX, l1Y + 100, { color: C.blue, width: 2, visible: false });
        const arrSub5 = s.arrow(l1X + l1W, l1Y + 5 * (rowH + 4) + rowH / 2, subX, l1Y + 190, { color: C.green, width: 2, visible: false });

        // Red X marks on invalid entries
        const noTrees = s.text('No subtrees allocated', { x: l1X + l1W + 20, y: l1Y + 3 * (rowH + 4) + rowH / 2, size: 22, color: C.red, anchor: [0, 0.5], visible: false });

        // Summary
        const summary = s.tex('\\text{Only } 3 \\times 2 = 6 \\text{ lower tables instead of } 512 + 512^2', { x: 580, y: 420, size: 24, color: C.yellow, ...R, visible: false });
        const savings = s.text('Huge savings: empty virtual ranges cost nothing.', { x: 580, y: 470, size: 26, color: C.green, ...R, visible: false });

        return { title, l1Lbl, l1Rows, sub0, sub0Lbl, sub1, sub1Lbl, sub511, sub511Lbl, arrSub0, arrSub1, arrSub5, noTrees, summary, savings };
      },
      steps: [
        {
          say: 'A typical process uses only a tiny fraction of its address space: some text, some data, and a stack. In the L1 table, most entries are invalid.',
          do: async (s, o) => {
            await o.title.write();
            await o.l1Lbl.fadeIn();
            for (const row of o.l1Rows) {
              await s.all(row.rect.fadeIn(), row.idx.fadeIn(), row.label.fadeIn());
            }
          },
        },
        {
          say: 'Invalid entries have no subtree. Only the three valid entries point to lower-level tables. Everything else simply does not exist in memory.',
          do: async (s, o) => {
            await s.all(o.arrSub0.draw(), o.sub0.fadeIn(), o.sub0Lbl.fadeIn());
            await s.all(o.arrSub1.draw(), o.sub1.fadeIn(), o.sub1Lbl.fadeIn());
            await s.all(o.arrSub5.draw(), o.sub511.fadeIn(), o.sub511Lbl.fadeIn());
            await o.noTrees.fadeIn();
          },
        },
        {
          say: 'That means just a handful of table pages instead of hundreds of thousands. The sparse layout of a real address space makes multi-level tables very efficient.',
          do: async (s, o) => {
            await o.summary.write();
            await o.savings.fadeIn();
          },
        },
      ],
    },

    // ---- 11 ----
    {
      id: 'try-levels',
      kind: 'try',
      title: 'Count the accesses',
      say: 'Each level is one memory read.',
      prompt: 'How many **memory accesses** does a 3-level page table walk require, not counting the final data access?',
      answer: { type: 'choice', value: '3' },
      choices: [
        { id: '1', label: '1', why: 'That would be a single-level table. Each level requires a separate memory read.' },
        { id: '2', label: '2', why: 'Close, but there are three levels: L1, L2, and L3 — each is a memory access.' },
        { id: '3', label: '3', why: 'Correct. One read for each level: L1, L2, L3. The TTBR is a register, so it\'s free.' },
        { id: '4', label: '4', why: 'Three memory accesses for the three levels. Reading the TTBR register is not a memory access.' },
      ],
      hint: 'The TTBR is a CPU register — reading it costs nothing. Each table lookup is one memory read.',
      solution: [
        'The TTBR register gives the L1 base for free.',
        'Then: **1** read for L1, **1** read for L2, **1** read for L3 = **3** memory accesses.',
        'Plus one more for the actual data — but the question excludes that.',
      ],
    },

    // ---- 12 ----
    {
      id: 'tlb-concept',
      title: 'The TLB: a translation cache',
      scene(s) {
        const title = s.tex('\\text{Translation Lookaside Buffer (TLB)}', { x: 480, y: 36, size: 36, ...R, visible: false });

        // CPU box
        const cpu = s.rect(60, 160, 120, 80, { color: C.purple, fill: FILL.purple, radius: 8, visible: false });
        const cpuLbl = s.text('CPU', { x: 120, y: 200, size: 28, color: C.purple, ...R, visible: false });

        // TLB box
        const tlb = s.rect(280, 130, 180, 140, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false });
        const tlbLbl = s.text('TLB', { x: 370, y: 155, size: 26, color: C.yellow, ...R, visible: false });

        // TLB entries
        const tlbEntries = [
          { vpn: '0x7FFE1', pfn: '0xDE' },
          { vpn: '0x00400', pfn: '0x3A' },
          { vpn: '0x7FFF0', pfn: '0x55' },
        ].map((e, i) => {
          const ey = 180 + i * 26;
          return s.text(`${e.vpn} → ${e.pfn}`, { x: 370, y: ey, size: 18, color: C.ink, ...R, visible: false });
        });

        // Page table box
        const pt = s.rect(560, 130, 160, 140, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const ptLbl = s.text('Page Tables\n(in RAM)', { x: 640, y: 200, size: 22, color: C.red, ...R, visible: false });

        // Physical memory
        const ram = s.rect(760, 160, 140, 80, { color: C.green, fill: FILL.green, radius: 8, visible: false });
        const ramLbl = s.text('Data', { x: 830, y: 200, size: 24, color: C.green, ...R, visible: false });

        // Arrows
        const cpuToTlb = s.arrow(180, 200, 280, 200, { color: C.ink, width: 2.5, visible: false });
        const vaLabel = s.text('VA', { x: 230, y: 188, size: 20, color: C.muted, ...R, visible: false });

        const hitArrow = s.arrow(460, 200, 760, 200, { color: C.green, width: 3, visible: false });
        const hitLabel = s.text('TLB hit → 1 cycle', { x: 600, y: 188, size: 20, color: C.green, ...R, visible: false });

        const missArrow = s.arrow(370, 270, 640, 270, { color: C.red, width: 2.5, dash: true, visible: false });
        const missLabel = s.text('TLB miss → walk', { x: 505, y: 290, size: 20, color: C.red, ...R, visible: false });

        const ptToRam = s.arrow(720, 200, 760, 200, { color: C.red, width: 2, dash: true, visible: false });

        // Key point
        const keyPoint = s.text('Hit rate > 99% for most workloads — locality saves the day', { x: 480, y: 370, size: 26, color: C.yellow, ...R, visible: false });
        const detail = s.text('Typical TLB: 64–1024 entries, fully associative', { x: 480, y: 420, size: 22, color: C.muted, ...R, visible: false });

        return { title, cpu, cpuLbl, tlb, tlbLbl, tlbEntries, pt, ptLbl, ram, ramLbl, cpuToTlb, vaLabel, hitArrow, hitLabel, missArrow, missLabel, ptToRam, keyPoint, detail };
      },
      steps: [
        {
          say: 'Three memory accesses per translation is expensive. The fix: a small, fast cache in the CPU called the TLB, the Translation Lookaside Buffer. It stores recent VPN-to-PFN mappings.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.cpu.fadeIn(), o.cpuLbl.fadeIn());
            await s.all(o.tlb.fadeIn(), o.tlbLbl.fadeIn());
            await s.stagger(o.tlbEntries.map(e => () => e.fadeIn()), 120);
            await s.all(o.cpuToTlb.draw(), o.vaLabel.fadeIn());
          },
        },
        {
          say: 'If the VPN is in the TLB, that is a hit: you get the PFN in one cycle, and go straight to physical memory. No page table walk at all.',
          do: async (s, o) => {
            await s.all(o.ram.fadeIn(), o.ramLbl.fadeIn());
            await s.all(o.hitArrow.draw(), o.hitLabel.fadeIn());
          },
        },
        {
          say: 'On a miss, the hardware walks the page table, fetches the PFN, loads it into the TLB, and retries. Misses are costly, but locality keeps the hit rate above ninety-nine percent for most workloads.',
          do: async (s, o) => {
            await s.all(o.pt.fadeIn(), o.ptLbl.fadeIn());
            await s.all(o.missArrow.draw(), o.missLabel.fadeIn());
            await o.keyPoint.fadeIn();
            await o.detail.fadeIn();
          },
        },
      ],
    },

    // ---- 13 ----
    {
      id: 'tlb-miss',
      title: 'Anatomy of a TLB miss',
      scene(s) {
        const title = s.tex('\\text{TLB miss: the slow path}', { x: 480, y: 30, size: 36, ...R, visible: false });

        // Timeline: horizontal steps
        const steps = [
          { label: '1. Check TLB', color: C.yellow, x: 80 },
          { label: '2. Miss!', color: C.red, x: 230 },
          { label: '3. Walk L1', color: C.red, x: 370 },
          { label: '4. Walk L2', color: C.red, x: 510 },
          { label: '5. Walk L3', color: C.red, x: 650 },
          { label: '6. Fill TLB', color: C.green, x: 790 },
        ];
        const timeY = 110;
        const stepMobs = steps.map(st => ({
          box: s.rect(st.x, timeY, 120, 44, { color: st.color, fill: st.color === C.red ? FILL.red : (st.color === C.green ? FILL.green : FILL.yellow), radius: 6, visible: false }),
          label: s.text(st.label, { x: st.x + 60, y: timeY + 22, size: 18, color: st.color, ...R, visible: false }),
        }));

        // Arrows between steps
        const stepArrows = [];
        for (let i = 0; i < steps.length - 1; i++) {
          stepArrows.push(s.arrow(steps[i].x + 120, timeY + 22, steps[i + 1].x, timeY + 22, { color: C.muted, width: 2, visible: false }));
        }

        // Cost breakdown
        const costTitle = s.text('Cost:', { x: 80, y: 220, size: 28, anchor: [0, 0.5], visible: false });
        const costTLB = s.tex('\\text{TLB check: } \\sim 1 \\text{ cycle}', { x: 100, y: 270, size: 26, color: C.yellow, anchor: [0, 0.5], visible: false });
        const costWalk = s.tex('\\text{Page table walk: } 3 \\times \\sim 100 \\text{ cycles} = \\sim 300 \\text{ cycles}', { x: 100, y: 320, size: 26, color: C.red, anchor: [0, 0.5], visible: false });
        const costFill = s.tex('\\text{TLB fill + retry: } \\sim 1 \\text{ cycle}', { x: 100, y: 370, size: 26, color: C.green, anchor: [0, 0.5], visible: false });
        const costTotal = s.tex('\\text{Total: } \\sim 300 \\text{ cycles for one miss}', { x: 100, y: 430, size: 30, color: C.yellow, anchor: [0, 0.5], visible: false });

        // Retry
        const retry = s.text('7. Retry → TLB hit!', { x: 480, y: 510, size: 30, color: C.green, ...R, visible: false });
        const retryNote = s.text('Future accesses to the same page are fast', { x: 480, y: 555, size: 24, color: C.muted, ...R, visible: false });

        return { title, stepMobs, stepArrows, costTitle, costTLB, costWalk, costFill, costTotal, retry, retryNote };
      },
      steps: [
        {
          say: 'Here is the full sequence. The CPU checks the TLB. Miss. Now it has to walk the page table: read L1, read L2, read L3. Each read is a memory access, around a hundred cycles each.',
          do: async (s, o) => {
            await o.title.write();
            for (let i = 0; i < 6; i++) {
              await s.all(o.stepMobs[i].box.fadeIn(), o.stepMobs[i].label.fadeIn());
              if (i < 5) await o.stepArrows[i].draw();
            }
          },
        },
        {
          say: 'The walk costs about three hundred cycles. Then the hardware fills the TLB with the new mapping and retries. This time it hits, and every future access to the same page is fast.',
          do: async (s, o) => {
            await o.costTitle.fadeIn();
            await o.costTLB.fadeIn();
            await o.costWalk.fadeIn();
            await o.costFill.fadeIn();
            await o.costTotal.write();
            await o.retry.fadeIn();
            await o.retryNote.fadeIn();
          },
        },
      ],
    },

    // ---- 14 ----
    {
      id: 'workout-walk',
      kind: 'workout',
      title: 'Work it out: page table walk',
      say: 'Translate this virtual address step by step.',
      prompt: 'A system uses a 3-level page table with 39-bit VAs and 4 KB pages. The TTBR points to L1 at physical address `0x1000`.\n\n' +
        '- L1[2] contains `0x5000` (base of an L2 table)\n' +
        '- L2[7] contains `0x9000` (base of an L3 table)\n' +
        '- L3[0x1A] contains PFN `0xAB`\n\n' +
        'The virtual address has L1 index = 2, L2 index = 7, L3 index = `0x1A`, and offset = `0x100`.\n\n' +
        'What is the physical address? (Enter as hex.)',
      answer: { type: 'text', value: '0xAB100', accept: ['0xAB100'] },
      hints: [
        'Follow the walk: TTBR → L1[2] → L2[7] → L3[0x1A] → PFN.',
        'The physical address is PFN shifted left by 12 bits plus the offset.',
        'PFN = 0xAB, offset = 0x100, so PA = 0xAB000 + 0x100 = 0xAB100.',
      ],
      solution: [
        '**Step 1:** TTBR = `0x1000` → L1 base.',
        '**Step 2:** L1[2] = `0x5000` → L2 base.',
        '**Step 3:** L2[7] = `0x9000` → L3 base.',
        '**Step 4:** L3[`0x1A`] → PFN = `0xAB`.',
        '**Step 5:** PA = (`0xAB` << 12) + `0x100` = `0xAB100`.',
      ],
      rubric: [
        { score: 1, test: 'Correctly followed all three levels of the walk.' },
        { score: 1, test: 'Combined PFN and offset correctly to get the final PA.' },
      ],
    },

    // ---- 15 ----
    {
      id: 'flush-shootdown',
      title: 'Context switches and TLB shootdowns',
      scene(s) {
        const title = s.tex('\\text{TLB and context switches}', { x: 480, y: 36, size: 38, ...R, visible: false });

        // Two processes
        const procA = s.rect(80, 110, 160, 60, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const procALbl = s.text('Process A (ASID 1)', { x: 160, y: 140, size: 20, color: C.blue, ...R, visible: false });
        const procB = s.rect(80, 200, 160, 60, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const procBLbl = s.text('Process B (ASID 2)', { x: 160, y: 230, size: 20, color: C.red, ...R, visible: false });

        // TLB with ASID tagging
        const tlb = s.rect(360, 100, 240, 180, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false });
        const tlbLbl = s.text('TLB (ASID-tagged)', { x: 480, y: 120, size: 22, color: C.yellow, ...R, visible: false });
        const tlbRows = [
          { asid: '1', vpn: '0x400', pfn: '0x3A', color: C.blue },
          { asid: '2', vpn: '0x400', pfn: '0x7C', color: C.red },
          { asid: '1', vpn: '0x7FF', pfn: '0x55', color: C.blue },
        ].map((e, i) => {
          const ey = 150 + i * 36;
          return s.text(`ASID ${e.asid}  ${e.vpn} → ${e.pfn}`, { x: 480, y: ey, size: 18, color: e.color, ...R, visible: false });
        });

        // Arrows
        const arrA = s.arrow(240, 140, 360, 160, { color: C.blue, width: 2, visible: false });
        const arrB = s.arrow(240, 230, 360, 220, { color: C.red, width: 2, visible: false });

        // Explanation
        const explain1 = s.text('Without ASIDs: flush the entire TLB on every context switch.', { x: 480, y: 340, size: 24, color: C.red, ...R, visible: false });
        const explain2 = s.text('With ASIDs: TLB entries are tagged — no flush needed.', { x: 480, y: 385, size: 24, color: C.green, ...R, visible: false });

        // Multicore shootdown
        const shootTitle = s.tex('\\text{Multicore: TLB shootdown}', { x: 480, y: 445, size: 30, ...R, visible: false });
        const shoot1 = s.text('CPU 0 unmaps a page → its TLB is updated.', { x: 480, y: 490, size: 22, color: C.muted, ...R, visible: false });
        const shoot2 = s.text('But CPU 1 still has the old entry! Send an IPI to invalidate it.', { x: 480, y: 525, size: 22, color: C.red, ...R, visible: false });
        const shoot3 = s.text('That inter-processor interrupt is a TLB shootdown.', { x: 480, y: 560, size: 22, color: C.yellow, ...R, visible: false });

        return { title, procA, procALbl, procB, procBLbl, tlb, tlbLbl, tlbRows, arrA, arrB, explain1, explain2, shootTitle, shoot1, shoot2, shoot3 };
      },
      steps: [
        {
          say: 'When the kernel switches from process A to process B, the page tables change. But the TLB still holds A\'s translations. If B uses them, it gets the wrong physical frames. Disaster.',
          do: async (s, o) => {
            await o.title.write();
            await s.all(o.procA.fadeIn(), o.procALbl.fadeIn());
            await s.all(o.procB.fadeIn(), o.procBLbl.fadeIn());
            await o.explain1.fadeIn();
          },
        },
        {
          say: 'One fix: flush the whole TLB on every switch. Expensive. The better fix: tag each TLB entry with an address space ID, an ASID. Now A and B can coexist in the TLB.',
          do: async (s, o) => {
            await s.all(o.tlb.fadeIn(), o.tlbLbl.fadeIn());
            await s.stagger(o.tlbRows.map(e => () => e.fadeIn()), 150);
            await s.all(o.arrA.draw(), o.arrB.draw());
            await o.explain2.fadeIn();
          },
        },
        {
          say: 'On multicore machines there is another problem. If CPU zero unmaps a page, CPU one\'s TLB still has the old mapping. The kernel sends an inter-processor interrupt to invalidate it. That is a TLB shootdown, and it is one of the costs of shared address spaces across cores.',
          do: async (s, o) => {
            await o.shootTitle.write();
            await o.shoot1.fadeIn();
            await o.shoot2.fadeIn();
            await o.shoot3.fadeIn();
          },
        },
      ],
    },

    // ---- 16 ----
    {
      id: 'explain-vm',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: how do page tables provide isolation?',
      prompt: 'Explain how page tables provide memory isolation between processes.',
      points: [
        'Each process has its own page table (its own set of mappings from virtual to physical addresses).',
        'The kernel loads the correct page table base (TTBR) on every context switch.',
        'A process can only access physical frames its page table maps — it cannot name another process\'s frames.',
        'Permission bits in page table entries prevent user-mode code from accessing kernel memory.',
        'The hardware enforces these checks on every memory access, so a buggy or malicious process cannot bypass them.',
      ],
    },
  ],
};
