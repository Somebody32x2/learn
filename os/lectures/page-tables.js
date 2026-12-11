/**
 * Lecture 13 · Virtual memory and page tables (Unit 4, lecture 1).
 * Design: os/PLAN.md § page-tables.
 *
 * AArch64 numbers throughout: 4 KB pages (12-bit offset), 39-bit VA (3-level, levels 1–3 in Arm's naming),
 * 8-byte descriptors, 512 entries per table. Kernel 6.12 terminology.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const R = { anchor: [0.5, 0.5] };

/** Hex string from an integer, zero-padded to `digits`. */
const hex = (n, digits = 4) => '0x' + n.toString(16).toUpperCase().padStart(digits, '0');

/**
 * A row of bit-field segments [{ label, bits, hi, lo, color, fill, w? }]: boxes, names inside, bit ranges below.
 * Widths are proportional to `bits` unless a segment gives its own `w` (px). Returns a Group with `.segs`
 * ([{ rect, lbl, bits }]) so a step can point at one field.
 */
function bitField(s, segments, { x, y, height = 44, totalWidth = 540, labelSize = 24, bitSize = 24, brackets = true, visible = true } = {}) {
  const totalBits = segments.reduce((n, seg) => n + seg.bits, 0);
  const pxPerBit = totalWidth / totalBits;
  const segs = [];
  let cx = x;
  for (const seg of segments) {
    const w = seg.w ?? seg.bits * pxPerBit;
    const color = seg.color || C.ink;
    const rect = s.rect(cx, y, w, height, { color, fill: seg.fill || 'none', width: 2, visible });
    const lbl = seg.label ? s.text(seg.label, { x: cx + w / 2, y: y + height / 2, size: labelSize, color, ...R, visible }) : null;
    const span = seg.hi === seg.lo ? `${seg.lo}` : `${seg.hi}:${seg.lo}`;
    const bits = s.text(brackets ? `[${span}]` : span, { x: cx + w / 2, y: y + height + 20, size: bitSize, color: C.muted, ...R, visible });
    segs.push({ rect, lbl, bits });
    cx += w;
  }
  const group = s.group(...segs.flatMap((p) => [p.rect, p.lbl, p.bits].filter(Boolean)));
  group.segs = segs;
  return group;
}

/** Index into the level-`level` table (1, 2, 3) of a 39-bit VA, and its page offset. */
const PAGE_BITS = 12;
const PAGE_SIZE = 2 ** PAGE_BITS; // 4096
const IDX_BITS = 9; // 4096 / 8-byte entries = 512 = 2^9
const ENTRIES = 2 ** IDX_BITS;
const LEVELS = 3;
const indexAt = (va, level) => Math.floor(va / 2 ** (PAGE_BITS + IDX_BITS * (LEVELS - level))) % ENTRIES;
const offsetOf = (va) => va % PAGE_SIZE;
const vaOf = (i1, i2, i3, off) => ((i1 * ENTRIES + i2) * ENTRIES + i3) * PAGE_SIZE + off;

// ---------------------------------------------------------------- walk example data

// VA 0x7FFE1A30 (the page-concept example): L1 index 1, L2 index 511, L3 index 481, offset 0xA30.
const WALK_VA = 0x7FFE1A30;
const WALK_VPN = Math.floor(WALK_VA / PAGE_SIZE); // 0x7FFE1
const WALK_L1 = indexAt(WALK_VA, 1);
const WALK_L2 = indexAt(WALK_VA, 2);
const WALK_L3 = indexAt(WALK_VA, 3);
const WALK_OFF = offsetOf(WALK_VA);

// Physical addresses of the tables and the final frame (made-up but page-aligned)
const L1_BASE = 0x8_0000; // TTBR0 points here
const L2_BASE = 0xA_2000; // L1[1] → this table
const L3_BASE = 0xB_7000; // L2[511] → this table
const WALK_FRAME = 0xD_E000; // L3[481] → this frame
const WALK_PFN = WALK_FRAME / PAGE_SIZE; // 0xDE
const WALK_PA = WALK_FRAME + WALK_OFF; // 0xDEA30

// ---------------------------------------------------------------- workout data

const WO = { l1: 2, l2: 7, l3: 0x1A, off: 0x100, l1Base: 0x1000, l2Base: 0x5000, l3Base: 0x9000, frame: 0xAB000 };
const WO_VA = vaOf(WO.l1, WO.l2, WO.l3, WO.off); // 0x80E1A100
const WO_PA = WO.frame + WO.off; // 0xAB100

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
        // Process A (left), physical RAM (middle), process B (right)
        const vaA = s.rect(55, 110, 150, 360, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const vaALbl = s.text('Process A', { x: 130, y: 82, size: 28, color: C.blue, ...R, visible: false });
        const vaAAddr = s.text('0x400000', { x: 130, y: 200, size: 24, font: 'mono', color: C.blue, ...R, visible: false });

        const vaB = s.rect(755, 110, 150, 360, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const vaBLbl = s.text('Process B', { x: 830, y: 82, size: 28, color: C.red, ...R, visible: false });
        const vaBAddr = s.text('0x400000', { x: 830, y: 200, size: 24, font: 'mono', color: C.red, ...R, visible: false });

        const phys = s.rect(395, 110, 170, 360, { color: C.green, fill: FILL.green, radius: 8, visible: false });
        const physLbl = s.text('Physical RAM', { x: 480, y: 82, size: 28, color: C.green, ...R, visible: false });
        const physA = s.rect(410, 160, 140, 56, { color: C.blue, fill: FILL.blue, radius: 4, visible: false });
        const physALbl = s.text('A\'s frame', { x: 480, y: 188, size: 24, color: C.blue, ...R, visible: false });
        const physB = s.rect(410, 360, 140, 56, { color: C.red, fill: FILL.red, radius: 4, visible: false });
        const physBLbl = s.text('B\'s frame', { x: 480, y: 388, size: 24, color: C.red, ...R, visible: false });

        const arrA = s.arrow(205, 200, 410, 188, { color: C.blue, width: 2.5, visible: false });
        const arrB = s.arrow(755, 200, 550, 388, { color: C.red, width: 2.5, visible: false });

        const note = s.text('Same virtual address, different physical frames', { x: 480, y: 530, size: 28, color: C.yellow, ...R, visible: false });
        const why = s.text('isolation · abstraction · overcommit', { x: 480, y: 530, size: 30, color: C.green, ...R, visible: false });

        return { vaA, vaALbl, vaAAddr, vaB, vaBLbl, vaBAddr, phys, physLbl, physA, physALbl, physB, physBLbl, arrA, arrB, note, why };
      },
      steps: [
        {
          say: 'Every process believes it owns a huge, private address space. Process A keeps its code at `0x400000`{hex four hundred thousand}. Process B uses the very same address.',
          do: async (s, o) => {
            await s.all(o.vaA.fadeIn({ shift: [0, 20] }), o.vaALbl.fadeIn(), o.vaAAddr.fadeIn());
            await s.all(o.vaB.fadeIn({ shift: [0, 20] }), o.vaBLbl.fadeIn(), o.vaBAddr.fadeIn());
          },
        },
        {
          say: 'But there is only one physical RAM. The hardware maps each process\'s addresses to different physical frames, so A writes to its frame, B writes to its own, and neither can see the other.',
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
            await s.all(o.note.fadeOut(), o.why.fadeIn());
            await s.all(o.arrA.indicate(), o.arrB.indicate());
          },
        },
      ],
    },

    // ---- 2 ----
    {
      id: 'page-concept',
      title: 'Pages and offsets',
      scene(s) {
        const explain = s.text('A 39-bit virtual address = page number + 12-bit offset', { x: 480, y: 60, size: 28, color: C.muted, ...R, visible: false });

        const bf = bitField(s, [
          { label: 'Virtual page number (VPN)', bits: 27, color: C.blue, fill: FILL.blue, hi: 38, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 140, y: 140, totalWidth: 680, height: 52, labelSize: 28, visible: false });

        const vpnNote = s.tex('2^{27} \\approx 134 \\text{ million pages}', { x: 375, y: 275, size: 30, color: C.blue, ...R, visible: false });
        const offNote = s.tex('2^{12} = 4096 \\text{ bytes}', { x: 715, y: 275, size: 30, color: C.green, ...R, visible: false });

        // Example VA, split where the VPN ends
        const vaHi = s.text(hex(WALK_VPN, 5), { x: 528, y: 370, size: 40, font: 'mono', color: C.blue, anchor: [1, 0.5], visible: false });
        const vaLo = s.text(WALK_OFF.toString(16).toUpperCase(), { x: 528, y: 370, size: 40, font: 'mono', color: C.green, anchor: [0, 0.5], visible: false });
        const exVPN = s.text(`VPN = ${hex(WALK_VPN, 5)}`, { x: 330, y: 445, size: 28, font: 'mono', color: C.blue, ...R, visible: false });
        const exOff = s.text(`offset = ${hex(WALK_OFF, 3)}`, { x: 650, y: 445, size: 28, font: 'mono', color: C.green, ...R, visible: false });
        const exCalc = [
          s.text('VA >> 12', { x: 330, y: 495, size: 24, font: 'mono', color: C.muted, ...R, visible: false }),
          s.text('VA & 0xFFF', { x: 650, y: 495, size: 24, font: 'mono', color: C.muted, ...R, visible: false }),
        ];
        const pageNote = s.text('Pi 5 uses 16 KB pages, 47-bit VA; we use 4 KB, 39-bit', { x: 480, y: 550, size: 24, color: C.muted, ...R, visible: false });

        return { explain, bf, vpnNote, offNote, vaHi, vaLo, exVPN, exOff, exCalc, pageNote };
      },
      steps: [
        {
          say: 'Virtual memory is divided into fixed-size pages. Linux on AArch64 can use four, sixteen or sixty-four kilobyte pages; we\'ll use four kilobytes, the generic arm64 default. The Pi 5\'s kernel actually uses sixteen, which only changes the bit counts. Four kilobytes is two to the twelve bytes, so the bottom twelve bits of an address are the offset within its page.',
          do: async (s, o) => {
            await o.explain.fadeIn();
            await o.bf.fadeIn({ shift: [0, 20] });
            await o.pageNote.fadeIn();
          },
        },
        {
          say: 'The upper twenty-seven bits are the virtual page number, the VPN. Two to the twenty-seven is about a hundred thirty-four million pages; the offset picks one of 4096 bytes inside the page.',
          do: async (s, o) => {
            await s.all(o.vpnNote.write(), o.offNote.write());
          },
        },
        {
          say: 'Take the address `0x7FFE1A30`{hex 7 F F E 1 A 3 0}. Shift it right by twelve and the VPN is `0x7FFE1`{hex 7 F F E 1}. The bottom twelve bits, the last three hex digits, are the offset, `0xA30`{hex A 3 0}.',
          do: async (s, o) => {
            await s.all(o.vaHi.write(), o.vaLo.write());
            await s.all(o.exVPN.fadeIn(), o.exOff.fadeIn());
            await s.all(...o.exCalc.map((t) => t.fadeIn()));
          },
        },
      ],
    },

    // ---- 3 ----
    {
      id: 'single-level',
      title: 'A single-level page table',
      scene(s) {
        const vaBF = bitField(s, [
          { label: 'VPN', bits: 27, color: C.blue, fill: FILL.blue, hi: 38, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 60, y: 60, totalWidth: 420, height: 44, labelSize: 26, visible: false });

        // The page table: one entry per VPN
        const ptX = 580, ptY = 110, ptW = 200, rowH = 40;
        const ptLabel = s.text('Page table', { x: ptX + ptW / 2, y: ptY - 24, size: 24, color: C.muted, ...R, visible: false });
        const labels = ['VPN 0', 'VPN 1', 'VPN 2', 'VPN 3', 'VPN 4', 'VPN 5', '…'];
        const pfns = ['PFN 0x3A', 'PFN 0x7C', 'invalid', 'PFN 0x12', 'PFN 0x55', 'PFN 0x91', ''];
        const entries = labels.map((lab, i) => {
          const yy = ptY + i * rowH;
          return {
            rect: s.rect(ptX, yy, ptW, rowH, { color: C.muted, fill: i === 2 ? FILL.red : 'none', width: 1.5, visible: false }),
            idx: s.text(lab, { x: ptX - 12, y: yy + rowH / 2, size: 24, color: C.muted, anchor: [1, 0.5], visible: false }),
            val: pfns[i] ? s.text(pfns[i], { x: ptX + ptW / 2, y: yy + rowH / 2, size: 24, color: i === 2 ? C.red : C.ink, ...R, visible: false }) : null,
          };
        });
        const hl = s.rect(ptX, ptY + 5 * rowH, ptW, rowH, { color: C.yellow, fill: FILL.yellow, width: 2.5, visible: false });

        const lookupArrow = s.arrow(205, 145, 490, ptY + 5 * rowH + rowH / 2, { color: C.yellow, width: 2.5, dash: true, visible: false });

        const paLabel = s.tex('\\text{PA} = \\col{red}{\\text{PFN}} \\,\\|\\, \\col{green}{\\text{offset}}', { x: 480, y: 440, size: 32, ...R, visible: false });
        const paBF = bitField(s, [
          { label: 'PFN 0x91', bits: 36, color: C.red, fill: FILL.red, hi: 47, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 200, y: 475, totalWidth: 560, height: 44, labelSize: 26, visible: false });

        return { vaBF, ptLabel, entries, hl, lookupArrow, paLabel, paBF };
      },
      steps: [
        {
          say: 'The simplest design: one big array of page table entries, one per virtual page, with the VPN as the index. An entry marked invalid, like VPN two, means that page isn\'t mapped.',
          do: async (s, o) => {
            await o.vaBF.fadeIn({ shift: [0, 10] });
            await o.ptLabel.fadeIn();
            await s.stagger(o.entries.map((e) => () => s.all(e.rect.fadeIn(), e.idx.fadeIn(), e.val?.fadeIn())), 100);
          },
        },
        {
          say: 'Want to translate VPN five? Index the table at position five and read the entry. It says the physical frame number is `0x91`{hex 9 1}.',
          do: async (s, o) => {
            await o.lookupArrow.draw();
            await o.hl.fadeIn();
            await o.entries[5].val.indicate();
          },
        },
        {
          say: 'Glue that frame number onto the original offset, and you have the physical address. The VPN is replaced by the PFN; the offset passes through unchanged.',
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
      prompt: 'Pages are 4 KB. A process accesses virtual address `0x5A30`, and its page table maps VPN 5 to PFN `0x91`. What is the physical address?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '`0x91A30`', why: 'Right. VPN = `0x5A30` >> 12 = 5 and offset = `0xA30`; the PFN replaces the VPN: (`0x91` << 12) | `0xA30` = `0x91A30`.' },
        { id: 'b', label: '`0x91000`', why: 'That is the start of the physical frame. The offset `0xA30` still has to be added.' },
        { id: 'c', label: '`0x5A30`', why: 'That is the virtual address itself. Translation replaces the VPN with the PFN.' },
        { id: 'd', label: '`0x96A30`', why: 'That adds the VPN to the PFN (`0x91` + 5 = `0x96`). The PFN replaces the VPN; it is not added to it.' },
      ],
      hint: 'Split the VA into VPN (everything above the low 12 bits) and offset (the low 12 bits = last 3 hex digits), then put the PFN where the VPN was.',
      solution: [
        'With 4 KB pages the offset is the low 12 bits, the last three hex digits: `0x5A30` → VPN = `0x5`, offset = `0xA30`.',
        'The page table maps VPN 5 to PFN `0x91`, so PA = (`0x91` << 12) | `0xA30` = `0x91000` + `0xA30` = `0x91A30`.',
      ],
    },

    // ---- 5 ----
    {
      id: 'pte-bits',
      title: 'Inside a page table entry',
      scene(s) {
        const subtitle = s.text('AArch64 level-3 page descriptor: 64 bits, 4 KB pages', { x: 480, y: 52, size: 26, color: C.muted, ...R, visible: false });

        // Field widths are not to scale, so every name fits (bit numbers under each field)
        const pte = bitField(s, [
          { label: '', bits: 5, w: 76, color: C.muted, hi: 63, lo: 59 },
          { label: 'SW', bits: 4, w: 76, color: C.muted, hi: 58, lo: 55 },
          { label: 'XN', bits: 2, w: 76, color: C.teal, fill: FILL.teal, hi: 54, lo: 53 },
          { label: '', bits: 1, w: 40, color: C.muted, hi: 52, lo: 52 },
          { label: 'DBM', bits: 1, w: 80, color: C.yellow, fill: FILL.yellow, hi: 51, lo: 51 },
          { label: '', bits: 3, w: 70, color: C.muted, hi: 50, lo: 48 },
          { label: 'PFN', bits: 36, w: 94, color: C.purple, fill: FILL.purple, hi: 47, lo: 12 },
          { label: 'nG', bits: 1, w: 54, color: C.muted, hi: 11, lo: 11 },
          { label: 'AF', bits: 1, w: 54, color: C.orange, fill: FILL.orange, hi: 10, lo: 10 },
          { label: 'SH', bits: 2, w: 54, color: C.muted, hi: 9, lo: 8 },
          { label: 'AP', bits: 2, w: 54, color: C.teal, fill: FILL.teal, hi: 7, lo: 6 },
          { label: 'Attr', bits: 4, w: 60, color: C.muted, hi: 5, lo: 2 },
          { label: 'T', bits: 1, w: 40, color: C.muted, hi: 1, lo: 1 },
          { label: 'V', bits: 1, w: 44, color: C.green, fill: FILL.green, hi: 0, lo: 0 },
        ], { x: 44, y: 90, height: 56, brackets: false, visible: false });

        // One row per field the narration names
        const rows = [
          { label: 'V', desc: 'valid: 0 means unmapped, so any access faults', color: C.green },
          { label: 'PFN', desc: 'physical frame number: where the page is in RAM', color: C.purple },
          { label: 'AP', desc: 'permissions: read-only or read/write, user or kernel', color: C.teal },
          { label: 'AF', desc: 'access flag: set on the first access to the page', color: C.orange },
          { label: 'DBM', desc: 'dirty tracking: a write clears the read-only bit', color: C.yellow },
          { label: 'XN', desc: 'execute-never: UXN for user code, PXN for kernel', color: C.teal },
        ].map((c, i) => {
          const y = 235 + i * 52;
          return {
            dot: s.rect(60, y - 8, 16, 16, { color: c.color, fill: c.color, radius: 3, visible: false }),
            label: s.text(c.label, { x: 90, y, size: 26, color: c.color, anchor: [0, 0.5], visible: false }),
            desc: s.text(c.desc, { x: 190, y, size: 26, color: C.muted, anchor: [0, 0.5], visible: false }),
          };
        });

        return { subtitle, pte, rows };
      },
      steps: [
        {
          say: 'Each page table entry is sixty-four bits. The wide purple field is the physical frame number. Bit zero is the valid bit: when it is zero, the page isn\'t mapped and any access to it faults.',
          do: async (s, o) => {
            await o.subtitle.fadeIn();
            await o.pte.fadeIn({ shift: [0, 10] });
            for (const r of o.rows.slice(0, 2)) await s.all(r.dot.fadeIn(), r.label.fadeIn(), r.desc.fadeIn());
          },
        },
        {
          say: 'The AP bits set the permissions: read-only or read-write, and whether user code may touch the page at all. The access flag records that the page has been used. And with DBM set, the first write clears the read-only bit, so the kernel can tell the page is dirty.',
          do: async (s, o) => {
            for (const r of o.rows.slice(2, 5)) await s.all(r.dot.fadeIn(), r.label.fadeIn(), r.desc.fadeIn());
          },
        },
        {
          say: 'Bits fifty-three and fifty-four are execute-never: one for user mode, one for the kernel, so data can\'t run as code. Together these bits are your memory protection: a user process can\'t touch kernel pages.',
          do: async (s, o) => {
            const r = o.rows[5];
            await s.all(r.dot.fadeIn(), r.label.fadeIn(), r.desc.fadeIn());
            await o.pte.segs[2].rect.indicate();
          },
        },
      ],
    },

    // ---- 6 ----
    {
      id: 'problem-size',
      title: 'The scaling problem',
      scene(s) {
        const calc1 = s.tex('\\text{48-bit VA: } 2^{48 - 12} = 2^{36} \\text{ entries}', { x: 480, y: 80, size: 34, ...R, visible: false });
        const calc2 = s.tex('2^{36} \\times 8 \\text{ bytes} = 2^{39} \\text{ bytes} = 512\\text{ GB}', { x: 480, y: 150, size: 34, color: C.red, ...R, visible: false });
        const stamp = s.stamp('per process!', { x: 780, y: 220, size: 28, color: 'red', rotate: -6 });

        const calc3 = s.tex('\\text{39-bit VA: } 2^{27} \\times 8 \\text{ bytes} = 2^{30} \\text{ bytes} = 1\\text{ GB}', { x: 480, y: 290, size: 34, ...R, visible: false });
        const still = s.text('Still too much, and nearly all of it "invalid" entries', { x: 480, y: 350, size: 28, color: C.yellow, ...R, visible: false });

        const idea = s.tex('\\text{Idea: only allocate the table pages you need}', { x: 480, y: 430, size: 32, color: C.green, ...R, visible: false });
        const arrow = s.arrow(480, 455, 480, 490, { color: C.green, width: 3, visible: false });
        const next = s.text('Multi-level page tables', { x: 480, y: 520, size: 30, color: C.green, ...R, visible: false });

        return { calc1, calc2, stamp, calc3, still, idea, arrow, next };
      },
      steps: [
        {
          say: 'Here is the problem. With a 48-bit virtual address and four kilobyte pages, a flat table needs two to the thirty-six entries, at eight bytes each. That is 512 gigabytes of page table, per process. Absurd.',
          do: async (s, o) => {
            await o.calc1.write();
            await o.calc2.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'Even a 39-bit address space needs one gigabyte per process. And almost all of those entries would be invalid, covering addresses the process never uses.',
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
        const vaBF = bitField(s, [
          { label: 'L1 idx', bits: 9, color: C.red, fill: FILL.red, hi: 38, lo: 30 },
          { label: 'L2 idx', bits: 9, color: C.orange, fill: FILL.orange, hi: 29, lo: 21 },
          { label: 'L3 idx', bits: 9, color: C.teal, fill: FILL.teal, hi: 20, lo: 12 },
          { label: 'Offset', bits: 12, color: C.green, fill: FILL.green, hi: 11, lo: 0 },
        ], { x: 120, y: 40, totalWidth: 720, height: 48, labelSize: 26, visible: false });

        const sizeNote = s.tex('\\text{Each table: } 512 \\times 8 \\text{ bytes} = 4096 \\text{ bytes} = 1 \\text{ page}', { x: 480, y: 165, size: 28, color: C.muted, ...R, visible: false });

        // TTBR0 → L1 → L2 → L3 → frame
        const topY = 230, boxW = 110, boxH = 150, rowY = topY + 55, midY = rowY + 15;
        const ttbr = s.rect(50, midY - 25, 100, 50, { color: C.purple, fill: FILL.purple, radius: 6, visible: false });
        const ttbrLbl = s.text('TTBR0', { x: 100, y: midY, size: 24, color: C.purple, ...R, visible: false });
        const ttbrCap = s.tex('\\text{L1 base}', { x: 100, y: 350, size: 24, color: C.purple, ...R, visible: false });

        const caps = ['\\text{L1}[i_1] \\to \\text{L2 base}', '\\text{L2}[i_2] \\to \\text{L3 base}', '\\text{L3}[i_3] \\to \\text{PFN}'];
        const levels = [
          { label: 'L1 table', color: C.red, fill: FILL.red },
          { label: 'L2 table', color: C.orange, fill: FILL.orange },
          { label: 'L3 table', color: C.teal, fill: FILL.teal },
        ].map((lv, i) => {
          const lx = 200 + i * 210;
          return {
            rect: s.rect(lx, topY, boxW, boxH, { color: lv.color, fill: lv.fill, radius: 6, visible: false }),
            label: s.text(lv.label, { x: lx + boxW / 2, y: topY - 20, size: 24, color: lv.color, ...R, visible: false }),
            highlight: s.rect(lx + 8, rowY, boxW - 16, 30, { color: C.yellow, fill: FILL.yellow, radius: 3, visible: false }),
            cap: s.tex(caps[i], { x: lx + boxW / 2, y: i === 1 ? 445 : 410, size: 24, color: lv.color, ...R, visible: false }),
          };
        });

        const frame = s.rect(790, midY - 30, 120, 60, { color: C.green, fill: FILL.green, radius: 6, visible: false });
        const frameLbl = s.text('Frame', { x: 850, y: midY, size: 24, color: C.green, ...R, visible: false });

        const arrows = [
          s.arrow(150, midY, 208, midY, { color: C.purple, width: 2.5, visible: false }),
          s.arrow(302, midY, 418, midY, { color: C.red, width: 2.5, visible: false }),
          s.arrow(512, midY, 628, midY, { color: C.orange, width: 2.5, visible: false }),
          s.arrow(722, midY, 790, midY, { color: C.teal, width: 2.5, visible: false }),
        ];

        const pa = s.tex('\\text{PA} = \\text{PFN} \\,\\|\\, \\text{offset}', { x: 480, y: 495, size: 32, color: C.green, ...R, visible: false });

        return { vaBF, sizeNote, ttbr, ttbrLbl, ttbrCap, levels, frame, frameLbl, arrows, pa };
      },
      steps: [
        {
          say: 'Split the thirty-nine-bit address into three nine-bit indexes and a twelve-bit offset. Nine bits pick one of 512 entries, and 512 entries of eight bytes fill exactly one four-kilobyte page.',
          do: async (s, o) => {
            await o.vaBF.fadeIn({ shift: [0, 10] });
            await o.sizeNote.fadeIn();
          },
        },
        {
          say: 'The walk starts at the `TTBR0`{T T B R zero} register, which holds the physical address of the L1 table. The first nine bits index into L1, and that entry gives the base of an L2 table.',
          do: async (s, o) => {
            await s.all(o.ttbr.fadeIn(), o.ttbrLbl.fadeIn(), o.ttbrCap.fadeIn());
            await s.all(o.levels[0].rect.fadeIn(), o.levels[0].label.fadeIn());
            await o.arrows[0].draw();
            await s.all(o.vaBF.segs[0].rect.indicate(), o.levels[0].highlight.fadeIn());
            await o.levels[0].cap.fadeIn();
          },
        },
        {
          say: 'The next nine bits index into L2, which gives the base of an L3 table. The last nine bits index into L3.',
          do: async (s, o) => {
            for (const i of [1, 2]) {
              await s.all(o.levels[i].rect.fadeIn(), o.levels[i].label.fadeIn());
              await o.arrows[i].draw();
              await s.all(o.vaBF.segs[i].rect.indicate(), o.levels[i].highlight.fadeIn());
              await o.levels[i].cap.fadeIn();
            }
          },
        },
        {
          say: 'That last entry holds the physical frame number. Glue the offset back on, and you have the physical address.',
          do: async (s, o) => {
            await o.arrows[3].draw();
            await s.all(o.frame.fadeIn(), o.frameLbl.fadeIn());
            await o.pa.write();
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
        [{ tex: '\\text{Bits [38:30] select the } \\blank{f1} \\text{ table entry}', blanks: { f1: { answer: { type: 'text', value: 'L1', accept: ['L1', 'level 1'] }, width: 2, hint: 'The highest index bits go to the first level.' } } }],
        [{ tex: '\\text{Bits [29:21] select the } \\blank{f2} \\text{ table entry}', blanks: { f2: { answer: { type: 'text', value: 'L2', accept: ['L2', 'level 2'] }, width: 2, hint: 'The middle index bits go to the second level.' } } }],
        [{ tex: '\\text{Bits [20:12] select the } \\blank{f3} \\text{ table entry}', blanks: { f3: { answer: { type: 'text', value: 'L3', accept: ['L3', 'level 3'] }, width: 2, hint: 'The lowest index bits go to the last level.' } } }],
        [{ tex: '\\text{Bits [11:0] are the } \\blank{f4}', blanks: { f4: { answer: { type: 'text', value: 'page offset', accept: ['page offset', 'offset'] }, width: 4, hint: '12 bits = 4 KB page, so these locate a byte within the page.' } } }],
      ],
      solution: [
        'Bits [38:30] → **L1** (first-level table index: 9 bits → 512 entries).',
        'Bits [29:21] → **L2** (second-level table index).',
        'Bits [20:12] → **L3** (third-level table index; its entry holds the PFN).',
        'Bits [11:0] → **page offset** (byte within the 4 KB page).',
      ],
    },

    // ---- 9 ----
    {
      id: 'walk-example',
      title: 'A concrete page table walk',
      scene(s) {
        const decomp = s.tex(
          `\\text{${hex(WALK_VA, 8)}} = \\col{red}{${WALK_L1}}\\,:\\,\\col{orange}{${WALK_L2}}\\,:\\,\\col{teal}{${WALK_L3}}\\,:\\,\\col{green}{\\text{${hex(WALK_OFF, 3)}}}`,
          { x: 480, y: 56, size: 32, ...R, visible: false },
        );
        const decompKey = s.text('L1 index : L2 index : L3 index : offset', { x: 480, y: 100, size: 24, color: C.muted, ...R, visible: false });

        // Three mini tables: "…", the entry used, "…"
        const tblW = 220, rowH = 40, tblY = 200;
        const makeTable = (label, color, fill, x, idx, result) => {
          const hdr = s.text(label, { x: x + tblW / 2, y: tblY - 20, size: 24, color, ...R, visible: false });
          const rows = ['…', `[${idx}] → ${result}`, '…'].map((text, i) => {
            const ry = tblY + i * rowH;
            return [
              s.rect(x, ry, tblW, rowH, { color: C.muted, fill: i === 1 ? fill : 'none', width: 1, visible: false }),
              s.text(text, { x: x + tblW / 2, y: ry + rowH / 2, size: 24, color: i === 1 ? color : C.muted, ...R, visible: false }),
            ];
          });
          return s.group(hdr, ...rows.flat());
        };
        const l1Tbl = makeTable('L1 table', C.red, FILL.red, 50, WALK_L1, hex(L2_BASE, 5));
        const l2Tbl = makeTable('L2 table', C.orange, FILL.orange, 370, WALK_L2, hex(L3_BASE, 5));
        const l3Tbl = makeTable('L3 table', C.teal, FILL.teal, 690, WALK_L3, hex(WALK_FRAME, 5));

        const arr1 = s.arrow(270, tblY + 60, 370, tblY + 60, { color: C.red, width: 2.5, visible: false });
        const arr2 = s.arrow(590, tblY + 60, 690, tblY + 60, { color: C.orange, width: 2.5, visible: false });

        const ttbr = s.text(`TTBR0 = ${hex(L1_BASE, 5)}`, { x: 50, y: 140, size: 24, font: 'mono', color: C.purple, anchor: [0, 0.5], visible: false });
        const ttbrArr = s.arrow(80, 158, 80, tblY - 2, { color: C.purple, width: 2, visible: false });

        const result1 = s.tex(
          `\\text{frame } \\col{teal}{\\text{${hex(WALK_FRAME, 5)}}} \\quad (\\text{PFN } \\col{teal}{\\text{${hex(WALK_PFN, 2)}}})`,
          { x: 480, y: 385, size: 30, ...R, visible: false },
        );
        const result2 = s.tex(
          `\\text{PA} = \\col{teal}{\\text{${hex(WALK_FRAME, 5)}}} + \\col{green}{\\text{${hex(WALK_OFF, 3)}}} = \\col{green}{\\text{${hex(WALK_PA, 5)}}}`,
          { x: 480, y: 445, size: 30, ...R, visible: false },
        );
        const reads = s.text('Three table reads (L1, L2, L3) before the data access itself', { x: 480, y: 515, size: 26, color: C.muted, ...R, visible: false });

        return { decomp, decompKey, l1Tbl, l2Tbl, l3Tbl, arr1, arr2, ttbr, ttbrArr, result1, result2, reads };
      },
      steps: [
        {
          say: 'Let\'s walk a real address, `0x7FFE1A30`{hex 7 F F E 1 A 3 0}. Cut it into nine, nine, nine and twelve bits: L1 index 1, L2 index 511, L3 index 481, and offset `0xA30`{hex A 3 0}.',
          do: async (s, o) => {
            await o.decomp.write();
            await o.decompKey.fadeIn();
          },
        },
        {
          say: '`TTBR0`{T T B R zero} points to the L1 table. Its entry 1 gives the base of an L2 table, and entry 511 there gives the base of an L3 table.',
          do: async (s, o) => {
            await s.all(o.ttbr.fadeIn(), o.ttbrArr.draw());
            await o.l1Tbl.fadeIn();
            await o.arr1.draw();
            await o.l2Tbl.fadeIn();
          },
        },
        {
          say: 'Entry 481 in L3 gives the frame at `0xDE000`{hex D E 0 0 0}, frame number `0xDE`{hex D E}. Add the offset, and the physical address is `0xDEA30`{hex D E A 3 0}. That took three memory reads before the data access itself.',
          do: async (s, o) => {
            await o.arr2.draw();
            await o.l3Tbl.fadeIn();
            await o.result1.write();
            await o.result2.write();
            await o.reads.fadeIn();
          },
        },
      ],
    },

    // ---- 10 ----
    {
      id: 'sparse-benefit',
      title: 'Sparse address spaces save memory',
      scene(s) {
        const l1X = 120, l1Y = 100, l1W = 200, rowH = 40, rowStep = 48;
        const l1Lbl = s.text('L1 table (512 entries)', { x: l1X + l1W / 2, y: 70, size: 24, color: C.red, ...R, visible: false });

        const l1Rows = [
          { idx: '0', label: 'program + heap', valid: true },
          { idx: '1', label: 'invalid', valid: false },
          { idx: '2', label: 'invalid', valid: false },
          { idx: '…', label: '', valid: false },
          { idx: '510', label: 'libraries', valid: true },
          { idx: '511', label: 'stack', valid: true },
        ].map((row, i) => {
          const ry = l1Y + i * rowStep;
          const color = row.valid ? C.blue : C.muted;
          return {
            y: ry + rowH / 2,
            valid: row.valid,
            rect: s.rect(l1X, ry, l1W, rowH, { color, fill: row.valid ? FILL.blue : 'none', width: 1.5, radius: 3, visible: false }),
            idx: s.text(row.idx, { x: l1X - 12, y: ry + rowH / 2, size: 24, color: C.muted, anchor: [1, 0.5], visible: false }),
            label: row.label ? s.text(row.label, { x: l1X + l1W / 2, y: ry + rowH / 2, size: 24, color, ...R, visible: false }) : null,
          };
        });

        // A subtree (one L2 table + its L3 tables) only behind the valid entries
        const subX = 420, subW = 240;
        const subs = l1Rows.filter((r) => r.valid).map((r) => ({
          box: s.rect(subX, r.y - rowH / 2, subW, rowH, { color: C.blue, fill: FILL.blue, radius: 6, visible: false }),
          lbl: s.text('L2 + L3 tables', { x: subX + subW / 2, y: r.y, size: 24, color: C.blue, ...R, visible: false }),
          arr: s.arrow(l1X + l1W, r.y, subX, r.y, { color: C.blue, width: 2, visible: false }),
        }));

        const noTrees = s.text('no lower tables at all', { x: subX, y: l1Rows[2].y, size: 24, color: C.yellow, anchor: [0, 0.5], visible: false });

        const used = s.tex('\\text{This process: } 1 \\text{ L1} + 3 \\text{ L2} + \\text{a few L3} \\approx 10 \\text{ pages}', { x: 480, y: 435, size: 28, color: C.green, ...R, visible: false });
        const full = s.tex('\\text{Fully populated: } 1 + 512 + 512^2 \\approx 263{,}000 \\text{ pages} = 1 \\text{ GB}', { x: 480, y: 490, size: 28, color: C.red, ...R, visible: false });
        const savings = s.text('Empty address ranges cost no table memory', { x: 480, y: 545, size: 26, color: C.green, ...R, visible: false });

        return { l1Lbl, l1Rows, subs, noTrees, used, full, savings };
      },
      steps: [
        {
          say: 'A typical process uses a sliver of its 512 gigabytes: the program and heap low down, libraries and the stack near the top. Each L1 entry covers one gigabyte, so only three of the 512 are valid.',
          do: async (s, o) => {
            await o.l1Lbl.fadeIn();
            await s.stagger(o.l1Rows.map((row) => () => s.all(row.rect.fadeIn(), row.idx.fadeIn(), row.label?.fadeIn())), 150);
          },
        },
        {
          say: 'Only those three valid entries point to lower-level tables. Behind an invalid entry there is no L2 table and no L3 table: that part of the tree simply doesn\'t exist.',
          do: async (s, o) => {
            for (const sub of o.subs) await s.all(sub.arr.draw(), sub.box.fadeIn(), sub.lbl.fadeIn());
            await o.noTrees.fadeIn();
          },
        },
        {
          say: 'So this process needs about ten table pages, forty kilobytes, instead of the quarter million pages, a gigabyte, of a fully populated tree. Empty address ranges cost nothing.',
          do: async (s, o) => {
            await o.used.write();
            await o.full.write();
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
      prompt: 'With no TLB help, how many **memory accesses** does a 3-level page table walk make, not counting the final data access?',
      answer: { type: 'choice', value: '3' },
      choices: [
        { id: '1', label: '1', why: 'That would be a single-level table. Each level of the tree is its own memory read.' },
        { id: '2', label: '2', why: 'There are three levels, L1, L2 and L3, and each one is a memory read.' },
        { id: '3', label: '3', why: 'Right. One read per level: L1, L2, L3. The L1 base comes from TTBR0, a register, so it costs no memory access.' },
        { id: '4', label: '4', why: 'Four counts either the final data access (excluded here) or the TTBR0 read, which is a register, not memory.' },
      ],
      hint: 'TTBR0 is a CPU register, so reading it is not a memory access. Each table lookup is one memory read.',
      solution: [
        'TTBR0 is a register: it gives the L1 base without touching memory.',
        'Then **1** read in L1, **1** read in L2, **1** read in L3 = **3** memory accesses.',
        'The data access itself would be a fourth, but the question excludes it.',
      ],
    },

    // ---- 12 ----
    {
      id: 'tlb-concept',
      title: 'The TLB: a translation cache',
      scene(s) {
        const cpu = s.rect(50, 160, 120, 80, { color: C.purple, fill: FILL.purple, radius: 8, visible: false });
        const cpuLbl = s.text('CPU', { x: 110, y: 200, size: 28, color: C.purple, ...R, visible: false });

        const tlb = s.rect(250, 115, 280, 175, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false });
        const tlbLbl = s.text('TLB', { x: 390, y: 142, size: 26, color: C.yellow, ...R, visible: false });
        const tlbEntries = [
          [WALK_VPN, WALK_PFN],
          [0x400, 0x3A],
          [0x7FFF0, 0x55],
        ].map(([vpn, pfn], i) => s.text(`${hex(vpn, 5)} → ${hex(pfn, 2)}`, { x: 390, y: 185 + i * 35, size: 24, color: C.ink, ...R, visible: false }));

        const ram = s.rect(770, 160, 130, 80, { color: C.green, fill: FILL.green, radius: 8, visible: false });
        const ramLbl = s.text('RAM', { x: 835, y: 200, size: 26, color: C.green, ...R, visible: false });

        const cpuToTlb = s.arrow(170, 200, 250, 200, { color: C.ink, width: 2.5, visible: false });
        const vaLabel = s.text('VA', { x: 210, y: 178, size: 24, color: C.muted, ...R, visible: false });

        const hitArrow = s.arrow(530, 200, 770, 200, { color: C.green, width: 3, visible: false });
        const hitLabel = s.text('hit: ~1 cycle', { x: 650, y: 176, size: 24, color: C.green, ...R, visible: false });

        const pt = s.rect(550, 370, 240, 70, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const ptLbl = s.text('Page tables in RAM', { x: 670, y: 405, size: 24, color: C.red, ...R, visible: false });
        const missArrow = s.arrow(420, 290, 550, 395, { color: C.red, width: 2.5, dash: true, visible: false });
        const missLabel = s.text('miss: walk', { x: 465, y: 355, size: 24, color: C.red, anchor: [1, 0.5], visible: false });
        const ptToRam = s.arrow(730, 370, 815, 240, { color: C.red, width: 2.5, dash: true, visible: false });

        const keyPoint = s.text('Locality: hit rates are typically above 99%', { x: 480, y: 495, size: 26, color: C.yellow, ...R, visible: false });
        const detail = s.text('Pi 5 (Cortex-A76): 48-entry L1 data TLB, 1280-entry L2 TLB', { x: 480, y: 540, size: 24, color: C.muted, ...R, visible: false });

        return { cpu, cpuLbl, tlb, tlbLbl, tlbEntries, ram, ramLbl, cpuToTlb, vaLabel, hitArrow, hitLabel, pt, ptLbl, missArrow, missLabel, ptToRam, keyPoint, detail };
      },
      steps: [
        {
          say: 'Three extra memory reads on every access would be far too slow. The fix is a small, fast cache inside the CPU, the Translation Lookaside Buffer, or TLB. It remembers recent VPN-to-PFN translations.',
          do: async (s, o) => {
            await s.all(o.cpu.fadeIn(), o.cpuLbl.fadeIn());
            await s.all(o.tlb.fadeIn(), o.tlbLbl.fadeIn());
            await s.stagger(o.tlbEntries.map((e) => () => e.fadeIn()), 120);
            await s.all(o.cpuToTlb.draw(), o.vaLabel.fadeIn());
          },
        },
        {
          say: 'If the page number is in the TLB, that is a hit: the frame number comes back in about a cycle, and the access goes straight to memory. No walk at all.',
          do: async (s, o) => {
            await s.all(o.ram.fadeIn(), o.ramLbl.fadeIn());
            await s.all(o.hitArrow.draw(), o.hitLabel.fadeIn());
          },
        },
        {
          say: 'On a miss, the hardware walks the page tables in RAM, puts the translation into the TLB, and finishes the access. Misses are costly, but programs touch the same pages again and again, so hit rates are typically above ninety-nine percent.',
          do: async (s, o) => {
            await s.all(o.pt.fadeIn(), o.ptLbl.fadeIn());
            await s.all(o.missArrow.draw(), o.missLabel.fadeIn());
            await o.ptToRam.draw();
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
        const steps = [
          { label: 'TLB?', color: C.yellow, fill: FILL.yellow },
          { label: 'miss', color: C.red, fill: FILL.red },
          { label: 'read L1', color: C.red, fill: FILL.red },
          { label: 'read L2', color: C.red, fill: FILL.red },
          { label: 'read L3', color: C.red, fill: FILL.red },
          { label: 'fill TLB', color: C.green, fill: FILL.green },
        ];
        const timeY = 70, boxW = 120, step = 150, x0 = 45;
        const stepMobs = steps.map((st, i) => ({
          box: s.rect(x0 + i * step, timeY, boxW, 50, { color: st.color, fill: st.fill, radius: 6, visible: false }),
          label: s.text(st.label, { x: x0 + i * step + boxW / 2, y: timeY + 25, size: 24, color: st.color, ...R, visible: false }),
        }));
        const stepArrows = steps.slice(1).map((_, i) => s.arrow(x0 + i * step + boxW, timeY + 25, x0 + (i + 1) * step, timeY + 25, { color: C.muted, width: 2, visible: false }));

        const L = { x: 80, anchor: [0, 0.5] };
        const costs = [
          s.text('TLB hit: about 1 cycle', { ...L, y: 190, size: 28, color: C.yellow, visible: false }),
          s.text('Miss: 3 dependent memory reads, one per level', { ...L, y: 245, size: 28, color: C.red, visible: false }),
          s.text('Entry in a cache: a few to tens of cycles per read', { ...L, y: 300, size: 28, color: C.muted, visible: false }),
          s.text('Entry in DRAM: ~100 ns per read, ~240 cycles at 2.4 GHz', { ...L, y: 355, size: 28, color: C.red, visible: false }),
        ];
        const costTotal = s.text('One miss can cost hundreds of cycles', { ...L, y: 420, size: 30, color: C.yellow, visible: false });

        const retry = s.text('Then the access completes, and the next one to this page hits', { x: 480, y: 500, size: 28, color: C.green, ...R, visible: false });

        return { stepMobs, stepArrows, costs, costTotal, retry };
      },
      steps: [
        {
          say: 'Here is the full sequence. The CPU checks the TLB. Miss. Now the hardware walks the tables: read L1, read L2, read L3. Then it fills the TLB.',
          do: async (s, o) => {
            for (let i = 0; i < o.stepMobs.length; i++) {
              if (i > 0) await o.stepArrows[i - 1].draw();
              await s.all(o.stepMobs[i].box.fadeIn(), o.stepMobs[i].label.fadeIn());
            }
          },
        },
        {
          say: 'What does that cost? Each read needs the one before it, so they can\'t overlap. If the entry is in a cache, a read takes a few to tens of cycles; from DRAM, about a hundred nanoseconds, roughly 240 cycles on the Pi\'s 2.4 gigahertz cores. One miss can cost hundreds of cycles.',
          do: async (s, o) => {
            for (const c of o.costs) await c.fadeIn();
            await o.costTotal.fadeIn();
          },
        },
        {
          say: 'With the translation in the TLB, the access completes, and every later access to the same page hits.',
          do: async (s, o) => {
            await o.retry.fadeIn();
            await o.stepMobs[5].box.indicate();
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
      prompt: `A system uses 3-level page tables with 39-bit VAs and 4 KB pages. TTBR0 points to the L1 table at physical address \`${hex(WO.l1Base)}\`. The tables contain:\n\n` +
        `- L1 table: entry 1 = \`0x4000\`, entry ${WO.l1} = \`${hex(WO.l2Base)}\` (bases of L2 tables)\n` +
        `- L2 table at \`${hex(WO.l2Base)}\`: entry 6 = \`0x8000\`, entry ${WO.l2} = \`${hex(WO.l3Base)}\` (bases of L3 tables)\n` +
        `- L3 table at \`${hex(WO.l3Base)}\`: entry \`0x1B\` = frame \`0xAC000\`, entry \`${hex(WO.l3, 2)}\` = frame \`${hex(WO.frame, 5)}\`\n\n` +
        `Translate the virtual address \`${hex(WO_VA, 8)}\`. What is the physical address? (Enter it in hex.)`,
      answer: { type: 'text', accept: [hex(WO_PA, 5), WO_PA.toString(16), hex(WO_PA, 8)] },
      hints: [
        'Split the VA: bits [38:30] index L1, [29:21] index L2, [20:12] index L3, and [11:0] are the offset.',
        `\`${hex(WO_VA, 8)}\` → L1 index ${WO.l1}, L2 index ${WO.l2}, L3 index \`${hex(WO.l3, 2)}\`, offset \`${hex(WO.off, 3)}\`.`,
        `L3 entry \`${hex(WO.l3, 2)}\` holds frame \`${hex(WO.frame, 5)}\`; add the offset \`${hex(WO.off, 3)}\`.`,
      ],
      solution: [
        `**Split the VA.** \`${hex(WO_VA, 8)}\` >> 30 = ${WO.l1}; (\`${hex(WO_VA, 8)}\` >> 21) & \`0x1FF\` = ${WO.l2}; (\`${hex(WO_VA, 8)}\` >> 12) & \`0x1FF\` = \`${hex(WO.l3, 2)}\`; \`${hex(WO_VA, 8)}\` & \`0xFFF\` = \`${hex(WO.off, 3)}\`.`,
        `**L1:** TTBR0 = \`${hex(WO.l1Base)}\`; entry ${WO.l1} = \`${hex(WO.l2Base)}\`, the L2 base.`,
        `**L2:** entry ${WO.l2} = \`${hex(WO.l3Base)}\`, the L3 base.`,
        `**L3:** entry \`${hex(WO.l3, 2)}\` = frame \`${hex(WO.frame, 5)}\` (PFN \`${hex(WO.frame / PAGE_SIZE, 2)}\`).`,
        `**PA** = \`${hex(WO.frame, 5)}\` + \`${hex(WO.off, 3)}\` = \`${hex(WO_PA, 5)}\`. The other entries listed (L1 entry 1, L2 entry 6, L3 entry \`0x1B\`) belong to neighbouring addresses.`,
      ],
      rubric: [
        'Split the VA into the three 9-bit indexes and the 12-bit offset correctly.',
        'Followed L1 → L2 → L3 using the right entry at each level.',
        'Combined the frame and the offset into the final PA.',
      ],
    },

    // ---- 15 ----
    {
      id: 'flush-shootdown',
      title: 'Context switches and TLB shootdowns',
      scene(s) {
        const procA = s.rect(50, 100, 250, 56, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const procALbl = s.text('Process A', { x: 175, y: 128, size: 24, color: C.blue, ...R, visible: false });
        const procALbl2 = s.text('Process A · ASID 1', { x: 175, y: 128, size: 24, color: C.blue, ...R, visible: false });
        const procB = s.rect(50, 190, 250, 56, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const procBLbl = s.text('Process B', { x: 175, y: 218, size: 24, color: C.red, ...R, visible: false });
        const procBLbl2 = s.text('Process B · ASID 2', { x: 175, y: 218, size: 24, color: C.red, ...R, visible: false });

        const tlb = s.rect(410, 85, 420, 180, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false });
        const tlbLbl = s.text('TLB', { x: 620, y: 112, size: 24, color: C.yellow, ...R, visible: false });
        const untagged = s.text('0x00400 → 0x3A', { x: 620, y: 155, size: 24, color: C.blue, ...R, visible: false });
        const tlbRows = [
          { asid: 1, vpn: 0x400, pfn: 0x3A, color: C.blue },
          { asid: 2, vpn: 0x400, pfn: 0x7C, color: C.red },
          { asid: 1, vpn: WALK_VPN, pfn: WALK_PFN, color: C.blue },
        ].map((e, i) => s.text(`ASID ${e.asid} · ${hex(e.vpn, 5)} → ${hex(e.pfn, 2)}`, { x: 620, y: 155 + i * 36, size: 24, color: e.color, ...R, visible: false }));

        const arrA = s.arrow(300, 128, 410, 150, { color: C.blue, width: 2, visible: false });
        const arrB = s.arrow(300, 218, 410, 195, { color: C.red, width: 2, visible: false });

        const explain1 = s.text('Without ASIDs: flush the whole TLB on every switch', { x: 480, y: 320, size: 26, color: C.red, ...R, visible: false });
        const explain2 = s.text('With ASIDs: entries coexist; flush only when ASIDs run out', { x: 480, y: 365, size: 26, color: C.green, ...R, visible: false });

        const shootTitle = s.tex('\\text{Multicore: TLB shootdown}', { x: 480, y: 330, size: 30, ...R, visible: false });
        const shoot = [
          s.text('CPU 0 unmaps a page; CPU 1\'s TLB may still hold it', { x: 480, y: 385, size: 26, color: C.muted, ...R, visible: false }),
          s.text('x86: the kernel sends IPIs so every core flushes it', { x: 480, y: 430, size: 26, color: C.red, ...R, visible: false }),
          s.text('AArch64: one broadcast TLBI instruction reaches every core', { x: 480, y: 475, size: 26, color: C.green, ...R, visible: false }),
        ];

        return { procA, procALbl, procALbl2, procB, procBLbl, procBLbl2, tlb, tlbLbl, untagged, tlbRows, arrA, arrB, explain1, explain2, shootTitle, shoot };
      },
      steps: [
        {
          say: 'When the kernel switches from process A to process B, it points the CPU at B\'s page tables. But the TLB still holds A\'s translations. If B used them, it would reach A\'s frames.',
          do: async (s, o) => {
            await s.all(o.procA.fadeIn(), o.procALbl.fadeIn());
            await s.all(o.tlb.fadeIn(), o.tlbLbl.fadeIn(), o.untagged.fadeIn(), o.arrA.draw());
            await s.all(o.procB.fadeIn(), o.procBLbl.fadeIn());
            await o.explain1.fadeIn();
          },
        },
        {
          say: 'One fix is to flush the whole TLB on every switch, which is expensive. AArch64 does better: each entry is tagged with an address space ID, an ASID, so A\'s and B\'s entries coexist. Linux flushes only when it runs out of ASIDs.',
          do: async (s, o) => {
            await s.all(o.untagged.fadeOut(), o.procALbl.fadeOut(), o.procBLbl.fadeOut(), o.procALbl2.fadeIn(), o.procBLbl2.fadeIn());
            await s.stagger(o.tlbRows.map((e) => () => e.fadeIn()), 150);
            await o.arrB.draw();
            await o.explain2.fadeIn();
          },
        },
        {
          say: 'Multicore chips add one more problem. If CPU zero unmaps a page, CPU one\'s TLB may still hold the old translation. On x86 the kernel interrupts the other cores with IPIs to flush it: a TLB shootdown. AArch64 broadcasts it in hardware: one `TLBI`{T L B I} instruction invalidates the entry on every core.',
          do: async (s, o) => {
            await s.all(o.explain1.fadeOut(), o.explain2.fadeOut());
            await o.shootTitle.write();
            for (const t of o.shoot) await t.fadeIn();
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
        'On every context switch the kernel points TTBR0 at the next process\'s page table (with its ASID).',
        'A process can only reach physical frames its page table maps: it has no way to name another process\'s frames.',
        'Permission bits in the entries (AP, XN) stop user-mode code from reading, writing or running kernel memory.',
        'The hardware checks these on every memory access, so a buggy or malicious process cannot bypass them.',
      ],
    },
  ],
};
