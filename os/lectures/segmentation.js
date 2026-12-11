/**
 * Supplementary lecture · Segmentation and address translation.
 * Base-and-bounds, segment tables, external fragmentation.
 * References: OSTEP chapters 15–16.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const L = { anchor: [0, 0.5] };
const tint = (color, pct) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

// ---- data: the 14-bit segmented address space used by beats 5, 6 and 8
const KB = 1024;
const OFF_BITS = 12;
const MAX_SEG = 1 << OFF_BITS; // 4096: the largest offset a 12-bit field can hold
const SEGS = [
  { num: '00', name: 'code', base: 32 * KB, bounds: 4 * KB, up: true, color: C.blue },
  { num: '01', name: 'heap', base: 36 * KB, bounds: 4 * KB, up: true, color: C.green },
  { num: '10', name: 'stack', base: 28 * KB, bounds: 4 * KB, up: false, color: C.red },
];
const bits = (n, w) => n.toString(2).padStart(w, '0');
const nibbles = (s) => s.replace(/(?=(?:\d{4})+$)/g, ' ').trim();
const hex = (n, w = 4) => `0x${n.toString(16).toUpperCase().padStart(w, '0')}`;
const num = (n) => (n < 0 ? `−${-n}` : `${n}`); // typographic minus

/** Decodes a VA with a segment table: segment, offset, PA (grows-down segments use offset − MAX_SEG). */
function translate(va, table = SEGS) {
  const seg = va >> OFF_BITS;
  const off = va & (MAX_SEG - 1);
  const s = table[seg];
  const eff = s.up ? off : off - MAX_SEG;
  const ok = s.up ? off < s.bounds : -eff <= s.bounds;
  return { va, seg, s, off, eff, ok, pa: s.base + eff, segBits: bits(seg, 2), offBits: nibbles(bits(off, OFF_BITS)) };
}
const EX1 = translate(0x0240);
const EX2 = translate(0x1240);
const EX3 = translate(0x2c00);

// ---- external fragmentation strip (beat 9): 32 KB of physical memory, 25 px per KB
const FRAG_X = 80;
const FRAG_PX = 25;
const FRAG = [
  { proc: 'A', label: 'code', kb: 4, color: C.blue },
  { kb: 2 },
  { proc: 'B', label: 'heap', kb: 6, color: C.green },
  { kb: 3 },
  { proc: 'A', label: 'stack', kb: 4, color: C.blue },
  { kb: 1 },
  { proc: 'C', label: 'code', kb: 8, color: C.purple },
  { kb: 4 },
];
{
  let x = FRAG_X; let freeBefore = 0;
  for (const b of FRAG) {
    b.x = x; b.w = b.kb * FRAG_PX; x += b.w;
    if (b.label) b.shift = -freeBefore * FRAG_PX; else freeBefore += b.kb;
  }
}
const FRAG_FREE = FRAG.filter((b) => !b.label);
const FRAG_TOTAL_FREE = FRAG_FREE.reduce((a, b) => a + b.kb, 0);
const FRAG_END = FRAG_X + FRAG.reduce((a, b) => a + b.w, 0);
const REQ_KB = 5;

// ---- workout table (beat 12)
const WK = [
  { base: 0x8000, bounds: 0x0800, up: true },
  { base: 0xa000, bounds: 0x0600, up: true },
  { base: 0x7000, bounds: 0x0400, up: false },
];
const WK_VAS = [0x0100, 0x1500, 0x0900, 0x2e00];
const WK_SOL = WK_VAS.map((va) => {
  const t = translate(va, WK);
  const head = `**VA = ${hex(va)}**: top 2 bits = ${bits(t.seg, 2)} → segment ${t.seg}`;
  if (t.s.up) {
    const chk = `${t.off} ${t.ok ? '<' : '≥'} ${hex(t.s.bounds)} (${t.s.bounds}) ${t.ok ? '✓' : '✗'}`;
    return t.ok
      ? `${head}. Offset = ${hex(t.off, 3)} = ${t.off}. ${chk}. PA = ${hex(t.s.base)} + ${hex(t.off, 3)} = **${hex(t.pa)}** (${t.pa}).`
      : `${head}. Offset = ${hex(t.off, 3)} = ${t.off}. ${chk}: the offset is past the end of the segment, so the access **faults** (no PA).`;
  }
  return `${head} (grows down). Raw offset = ${hex(t.off, 3)} = ${t.off}. Negative offset = ${t.off} − ${MAX_SEG} = ${num(t.eff)}. |${num(t.eff)}| = ${-t.eff} ≤ ${hex(t.s.bounds)} (${t.s.bounds}) ✓. PA = ${hex(t.s.base)} − ${hex(-t.eff, 3)} = **${hex(t.pa)}** (${t.pa}).`;
});
const WK_PROMPT = [
  'A system uses 14-bit virtual addresses. The top 2 bits select the segment (three are in use); the low 12 bits are the offset.',
  WK.map((g, i) => `- Segment ${bits(i, 2)}: base \`${hex(g.base)}\`, bounds \`${hex(g.bounds)}\`, grows ${g.up ? 'up' : 'down'}`).join('\n'),
  'Translate each virtual address to a physical address, or say that it faults:',
  WK_VAS.map((va, i) => `${i + 1}. VA = \`${hex(va)}\``).join('\n'),
].join('\n\n');

export default {
  id: 'segmentation',
  title: 'Segmentation and address translation',
  goals: [
    'Understand base-and-bounds dynamic relocation',
    'Translate virtual addresses to physical addresses with a segment table',
    'Identify external fragmentation and explain why it occurs',
    'Perform full segment-table address translation exercises',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'dynamic-reloc',
      title: 'Base-and-bounds',
      scene(s) {
        // Virtual address space [0, 16 KB)
        const vHdr = s.text('Virtual', { x: 280, y: 58, size: 26, color: C.blue, visible: false });
        const vBox = s.rect(200, 90, 160, 240, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const vTop = s.text('0', { x: 186, y: 90, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });
        const vBot = s.text('16 KB', { x: 186, y: 330, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });

        // Physical memory [0, 64 KB): 460 px, so 32 KB sits at y 320 and 48 KB at y 435
        const pHdr = s.text('Physical', { x: 620, y: 58, size: 26, color: C.muted, visible: false });
        const pBox = s.rect(540, 90, 160, 460, { color: C.muted, radius: 8, fill: tint(C.muted, 8), visible: false });
        const pAddr = [['0', 90], ['32 KB', 320], ['48 KB', 435], ['64 KB', 550]].map(([t, y]) =>
          s.text(t, { x: 714, y, size: 24, color: C.muted, ...L, visible: false }));
        const mBox = s.rect(546, 322, 148, 111, { color: C.green, radius: 6, fill: FILL.green, visible: false });
        const mLbl = s.text('process', { x: 620, y: 377, size: 24, color: C.green, visible: false });
        const map1 = s.line(360, 90, 546, 322, { color: C.yellow, width: 2.5, dash: true, visible: false });
        const map2 = s.line(360, 330, 546, 433, { color: C.yellow, width: 2.5, dash: true, visible: false });

        // Registers and the rule
        const baseReg = s.text('base = 32 KB', { x: 80, y: 400, size: 28, color: C.green, ...L, visible: false });
        const boundsReg = s.text('bounds = 16 KB', { x: 80, y: 445, size: 28, color: C.red, ...L, visible: false });
        const formula = s.text('$\\text{PA} = \\text{VA} + \\text{base}$', { x: 80, y: 545, size: 30, color: C.yellow, ...L, visible: false });
        const checkNote = s.text('VA ≥ bounds → fault', { x: 80, y: 500, size: 26, color: C.red, ...L, visible: false });

        return { vHdr, vBox, vTop, vBot, pHdr, pBox, pAddr, mBox, mLbl, map1, map2, baseReg, boundsReg, formula, checkNote };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule: segmentation, an older approach to virtual memory that explains why paging won. We start with the simplest scheme, base-and-bounds. A process sees an address space that starts at zero; this one runs from 0 to 16 kilobytes.',
          do: async (s, o) => {
            await s.all(o.vHdr.fadeIn(), o.vBox.draw(), o.vTop.fadeIn(), o.vBot.fadeIn());
          },
        },
        {
          say: 'Physical memory is bigger, 64 kilobytes here. The OS picks one free spot and loads the whole address space there: virtual 0 to 16 KB lands on physical 32 KB through 48 KB.',
          do: async (s, o) => {
            await s.all(o.pHdr.fadeIn(), o.pBox.draw(), ...o.pAddr.map((t) => t.fadeIn()));
            await s.all(o.mBox.draw(), o.mLbl.fadeIn());
            await s.all(o.map1.draw(), o.map2.draw());
          },
        },
        {
          say: 'The MMU holds two registers, loaded by the OS on every context switch. The `base`{base} register holds where the region starts, 32 KB. The `bounds`{bounds} register holds its size, 16 KB.',
          do: async (s, o) => {
            await o.baseReg.fadeIn();
            await o.boundsReg.fadeIn();
          },
        },
        {
          say: 'On every memory access, the hardware first checks that the virtual address is less than bounds, and faults if it is not. Then it adds the base: physical address equals virtual address plus base.',
          do: async (s, o) => {
            await o.checkNote.fadeIn();
            await o.formula.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'translate-example',
      title: 'Worked translation',
      scene(s) {
        const params = s.text('base = 32768 (32 KB)    ·    bounds = 16384 (16 KB)', { x: 480, y: 70, size: 26, color: C.muted, visible: false });

        // A valid access (left)
        const hdrOk = s.text('VA = 4096', { x: 100, y: 160, size: 30, color: C.blue, ...L, visible: false });
        const chkOk = s.text('4096 < 16384  ✓', { x: 100, y: 215, size: 26, color: C.green, ...L, visible: false });
        const calcOk = s.text('PA = 32768 + 4096 = 36864', { x: 100, y: 265, size: 26, color: C.green, ...L, visible: false });

        // An access past the bounds (right)
        const hdrBad = s.text('VA = 20000', { x: 540, y: 160, size: 30, color: C.blue, ...L, visible: false });
        const chkBad = s.text('20000 ≥ 16384  ✗', { x: 540, y: 215, size: 26, color: C.red, ...L, visible: false });
        const faultLbl = s.text('→ fault, access blocked', { x: 540, y: 265, size: 26, color: C.red, ...L, visible: false });

        // Takeaway
        const sumBox = s.rect(120, 360, 720, 130, { color: C.yellow, radius: 10, fill: tint(C.yellow, 12), visible: false });
        const sumTxt = s.text('Every access outside the process’s own region is stopped by the hardware before it reaches memory.', {
          x: 480, y: 425, width: 660, size: 26, color: C.ink, visible: false,
        });

        return { params, hdrOk, chkOk, calcOk, hdrBad, chkBad, faultLbl, sumBox, sumTxt };
      },
      steps: [
        {
          say: 'Let us walk through two translations. Our base is 32768 and our bounds is 16384.',
          do: (s, o) => o.params.fadeIn(),
        },
        {
          say: 'First, virtual address 4096. Is 4096 less than the bounds of 16384? Yes. So the physical address is 32768 plus 4096, which equals 36864.',
          do: async (s, o) => {
            await o.hdrOk.fadeIn();
            await o.chkOk.fadeIn();
            await o.calcOk.fadeIn();
          },
        },
        {
          say: 'Now virtual address 20000. Is 20000 less than 16384? No, it is past the bounds. The hardware raises an exception before any memory is touched, and the kernel usually kills the process. That is where the name segmentation fault comes from.',
          do: async (s, o) => {
            await o.hdrBad.fadeIn();
            await o.chkBad.fadeIn();
            await o.faultLbl.fadeIn();
          },
        },
        {
          say: 'That one comparison is the whole protection mechanism. Without it, a buggy program could reach any physical address above its base, including other processes\' memory. With it, every stray access is caught by hardware.',
          do: async (s, o) => {
            await s.all(o.sumBox.draw(), o.sumTxt.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'try-translate',
      kind: 'try',
      title: 'Translate a virtual address',
      say: 'Your turn.',
      prompt: 'base = 24576 (24 KB), bounds = 8192 (8 KB). What is the physical address for VA = 3000?',
      answer: { type: 'choice', value: 'C' },
      choices: [
        { id: 'A', label: '3000', why: 'That is the virtual address unchanged. You need to add the base register.' },
        { id: 'B', label: '24576', why: 'That is the base itself. You still need to add the virtual address.' },
        { id: 'C', label: '27576', why: 'Correct. 3000 < 8192, so the access is valid. PA = 24576 + 3000 = 27576.' },
        { id: 'D', label: 'Fault', why: '3000 is less than the bounds of 8192, so this access is valid: no fault.' },
      ],
      hint: 'First check: is VA < bounds? Then compute PA = VA + base.',
      solution: [
        'Check: 3000 < 8192 ✓, so the access is within bounds.',
        'PA = base + VA = 24576 + 3000 = **27576**.',
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'seg-motivation',
      title: 'The problem with one base-and-bounds pair',
      scene(s) {
        // Three columns: the virtual layout, one pair (copies the whole range), per-segment pairs
        const piece = (x, y, w, h, color, label, opts = {}) => ({
          r: s.rect(x, y, w, h, { color, radius: 6, fill: tint(color, 16), visible: false, ...opts }),
          t: s.text(label, { x: x + w / 2, y: y + h / 2, size: 24, color, visible: false }),
        });
        const show = (p) => [p.r.draw(), p.t.fadeIn()];

        const vHdr = s.text('Virtual', { x: 170, y: 58, size: 26, color: C.ink, visible: false });
        const virt = [
          piece(80, 90, 180, 80, C.blue, 'code'),
          piece(80, 170, 180, 60, C.green, 'heap'),
          piece(80, 230, 180, 200, C.muted, 'unused', { dash: true, fill: tint(C.muted, 6) }),
          piece(80, 430, 180, 80, C.red, 'stack'),
        ];

        const p1Hdr = s.text('One base/bounds', { x: 480, y: 58, size: 26, color: C.ink, visible: false });
        const phys1 = [
          piece(390, 90, 180, 80, C.blue, 'code'),
          piece(390, 170, 180, 60, C.green, 'heap'),
          piece(390, 230, 180, 200, C.yellow, 'wasted'),
          piece(390, 430, 180, 80, C.red, 'stack'),
        ];

        const p2Hdr = s.text('Per segment', { x: 790, y: 58, size: 26, color: C.ink, visible: false });
        const bar = s.rect(700, 90, 180, 420, { color: C.muted, radius: 8, fill: tint(C.muted, 6), visible: false });
        const phys2 = [
          piece(710, 110, 160, 80, C.red, 'stack'),
          piece(710, 250, 160, 80, C.blue, 'code'),
          piece(710, 400, 160, 60, C.green, 'heap'),
        ];
        const free = [220, 365].map((y) => s.text('free', { x: 790, y, size: 24, color: C.muted, visible: false }));

        const solution = s.text('Segmentation: one base/bounds pair per segment', { x: 480, y: 548, size: 26, color: C.green, visible: false });

        return { show, vHdr, virt, p1Hdr, phys1, p2Hdr, bar, phys2, free, solution };
      },
      steps: [
        {
          say: 'Base-and-bounds works, but it has a serious flaw. Here is a typical address space, address zero at the top: code, then the heap, then a large unused gap, and the stack at the far end.',
          do: async (s, o) => {
            await o.vHdr.fadeIn();
            for (const p of o.virt) await s.all(o.show(p));
          },
        },
        {
          say: 'With a single base-and-bounds pair, the OS must reserve one contiguous physical block for the entire range, gap included. That gap takes up real RAM that nothing ever uses.',
          do: async (s, o) => {
            await s.all(o.p1Hdr.fadeIn(), ...o.phys1.flatMap(o.show));
            await o.phys1[2].r.flash();
          },
        },
        {
          say: 'The fix: give each logical segment, code, heap and stack, its own base and bounds. Each piece goes wherever it fits, and the gap needs no physical memory at all. That is segmentation.',
          do: async (s, o) => {
            await s.all(o.p2Hdr.fadeIn(), o.bar.draw());
            await s.stagger(o.phys2.map((p) => () => s.all(o.show(p))), 250);
            await s.all(...o.free.map((t) => t.fadeIn()), o.solution.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'seg-table',
      title: 'Segment table',
      scene(s) {
        const cols = [170, 380, 560, 760];
        const heads = ['Seg #', 'Base', 'Bounds', 'Direction'].map((t, j) =>
          s.text(t, { x: cols[j], y: 72, size: 24, color: C.muted, visible: false }));
        const rule = s.line(80, 96, 880, 96, { color: C.muted, width: 1.5, visible: false });

        const rowEls = SEGS.map((g, i) => {
          const y = 130 + i * 52;
          const cells = [`${g.num} (${g.name})`, `${g.base / KB} K`, `${g.bounds / KB} K`, g.up ? 'grows up' : 'grows down'];
          return cells.map((t, j) => s.text(t, { x: cols[j], y, size: 26, color: g.color, visible: false }));
        });

        // 14-bit VA: 2 segment bits + 12 offset bits
        const vaTitle = s.text('14-bit virtual address', { x: 480, y: 320, size: 26, color: C.ink, visible: false });
        const segBits = s.rect(160, 350, 160, 64, { color: C.purple, radius: 6, fill: tint(C.purple, 16), visible: false });
        const segLbl = s.text('segment', { x: 240, y: 382, size: 26, color: C.purple, visible: false });
        const segSub = s.text('bits 13–12', { x: 240, y: 442, size: 24, color: C.purple, visible: false });
        const offBits = s.rect(330, 350, 470, 64, { color: C.orange, radius: 6, fill: tint(C.orange, 16), visible: false });
        const offLbl = s.text('offset', { x: 565, y: 382, size: 26, color: C.orange, visible: false });
        const offSub = s.text('bits 11–0: 0 to 4095', { x: 565, y: 442, size: 24, color: C.orange, visible: false });

        const note = s.text('Top bits pick the segment; the rest is the offset inside it.', { x: 480, y: 510, size: 26, color: C.muted, visible: false });

        return { heads, rule, rowEls, vaTitle, segBits, segLbl, segSub, offBits, offLbl, offSub, note };
      },
      steps: [
        {
          say: 'The MMU holds a small segment table, filled in by the OS: one entry per segment. Each entry stores a base, a bounds, which is the segment\'s size, and which way the segment grows.',
          do: async (s, o) => {
            await s.all(...o.heads.map((h) => h.fadeIn()), o.rule.draw());
          },
        },
        {
          say: 'Here is a three-segment table. Code starts at physical 32 K, the heap at 36 K, and the stack at 28 K. Each is 4 K long. The stack grows down, so its entry carries a direction flag.',
          do: async (s, o) => {
            for (const row of o.rowEls) await s.all(...row.map((t) => t.fadeIn()));
          },
        },
        {
          say: 'How does the hardware know which segment an address belongs to? With 14-bit addresses, the top 2 bits, 13 and 12, are the segment number.',
          do: async (s, o) => {
            await o.vaTitle.fadeIn();
            await s.all(o.segBits.draw(), o.segLbl.fadeIn(), o.segSub.fadeIn());
          },
        },
        {
          say: 'Bits 11 through 0 are the offset inside that segment, so a segment can be at most 4096 bytes long.',
          do: async (s, o) => {
            await s.all(o.offBits.draw(), o.offLbl.fadeIn(), o.offSub.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'seg-translate',
      title: 'Worked segment translation',
      scene(s) {
        const setup = s.text('14-bit VA: top 2 bits = segment, low 12 bits = offset', { x: 480, y: 56, size: 26, color: C.muted, visible: false });
        const table = s.text(`code: base ${SEGS[0].base}  ·  heap: base ${SEGS[1].base}  ·  bounds ${SEGS[0].bounds} each`, { x: 480, y: 96, size: 24, color: C.muted, visible: false });
        const divider = s.line(480, 140, 480, 420, { color: C.muted, width: 1.5, visible: false });

        const column = (ex, x) => {
          const segX = x + 2 * 15.6 + 16; // mono 26: two segment bits, then a gap
          return {
            va: s.text(`VA = ${hex(ex.va)}`, { font: 'mono', x, y: 160, size: 28, color: C.ink, ...L, visible: false }),
            segBits: s.text(ex.segBits, { font: 'mono', x, y: 205, size: 26, color: C.purple, ...L, visible: false }),
            offBits: s.text(ex.offBits, { font: 'mono', x: segX, y: 205, size: 26, color: C.orange, ...L, visible: false }),
            seg: s.text(`segment ${ex.seg} (${ex.s.name})`, { x, y: 255, size: 26, color: C.purple, ...L, visible: false }),
            off: s.text(`offset ${hex(ex.off, 3)} = ${ex.off}`, { x, y: 300, size: 26, color: C.orange, ...L, visible: false }),
            chk: s.text(`${ex.off} < ${ex.s.bounds}  ✓`, { x, y: 350, size: 26, color: C.green, ...L, visible: false }),
            pa: s.text(`PA = ${ex.s.base} + ${ex.off} = ${ex.pa}`, { x, y: 400, size: 28, color: C.green, ...L, visible: false }),
          };
        };
        const left = column(EX1, 70);
        const right = column(EX2, 520);

        const note = s.text('Same offset, different segment → different physical address', { x: 480, y: 485, size: 26, color: C.yellow, visible: false });

        return { setup, table, divider, left, right, note };
      },
      steps: [
        {
          say: 'Let us translate concrete addresses with that table. Code has base 32768, the heap has base 36864, and both have bounds 4096.',
          do: async (s, o) => {
            await o.setup.fadeIn();
            await s.all(o.table.fadeIn(), o.divider.draw());
          },
        },
        {
          say: 'Take virtual address `0x0240`{hex 0 2 4 0}. In binary, the top two bits are 00, so this is segment 0, the code. The low 12 bits are the offset, `0x240`{hex 2 4 0}, which is 576.',
          do: async (s, o) => {
            await o.left.va.fadeIn();
            await s.all(o.left.segBits.fadeIn(), o.left.offBits.fadeIn());
            await o.left.seg.fadeIn();
            await o.left.off.fadeIn();
          },
        },
        {
          say: '576 is less than the bounds of 4096, so the access is valid. Physical address equals base plus offset: 32768 plus 576 is 33344.',
          do: async (s, o) => {
            await o.left.chk.fadeIn();
            await o.left.pa.fadeIn();
          },
        },
        {
          say: 'Now take `0x1240`{hex 1 2 4 0}. The top two bits are 01, so this is segment 1, the heap. The offset is again 576.',
          do: async (s, o) => {
            await o.right.va.fadeIn();
            await s.all(o.right.segBits.fadeIn(), o.right.offBits.fadeIn());
            await o.right.seg.fadeIn();
            await o.right.off.fadeIn();
          },
        },
        {
          say: '576 is within the heap\'s 4096 bytes, so the physical address is 36864 plus 576, which is 37440. Same offset, different segment, a completely different physical location.',
          do: async (s, o) => {
            await o.right.chk.fadeIn();
            await o.right.pa.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'blanks-seg',
      kind: 'blanks',
      title: 'Segment number extraction',
      say: 'Fill in the blanks.',
      prompt: 'How are segment number and offset extracted from a virtual address?',
      lines: [
        [{ tex: '\\text{The segment number comes from the }\\blank{which}\\text{ bits of the VA.}',
          blanks: {
            which: { answer: { type: 'text', accept: ['top', 'upper', 'high', 'highest', 'most significant', 'high-order'] }, width: 4, hint: 'High bits or low bits?' },
          } }],
        [{ tex: '\\text{The offset comes from the }\\blank{rest}\\text{ bits.}',
          blanks: {
            rest: { answer: { type: 'text', accept: ['remaining', 'lower', 'bottom', 'low', 'least significant', 'low-order'] }, width: 5, hint: 'What is left after extracting the segment number?' },
          } }],
      ],
      solution: [
        'The **top** (most significant) bits of the virtual address select the segment number.',
        'The **remaining** (lower) bits give the offset within that segment.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'stack-seg',
      title: 'Stack segment (grows down)',
      scene(s) {
        const seg = SEGS[2];
        const ex = EX3;
        const head = s.text('Segment 2 (stack)', { x: 60, y: 70, size: 26, color: C.red, ...L, visible: false });
        const params = s.text(`base ${seg.base}  ·  bounds ${seg.bounds}  ·  grows down`, { x: 60, y: 108, size: 24, color: C.red, ...L, visible: false });

        const va = s.text(`VA = ${hex(ex.va)}`, { font: 'mono', x: 60, y: 165, size: 26, color: C.ink, ...L, visible: false });
        const segBits = s.text(ex.segBits, { font: 'mono', x: 60, y: 205, size: 26, color: C.purple, ...L, visible: false });
        const offBits = s.text(ex.offBits, { font: 'mono', x: 60 + 2 * 15.6 + 16, y: 205, size: 26, color: C.orange, ...L, visible: false });
        const raw = s.text(`segment 2, raw offset ${hex(ex.off, 3)} = ${ex.off}`, { x: 60, y: 250, size: 26, color: C.orange, ...L, visible: false });

        const negCalc = s.text(`${ex.off} − ${MAX_SEG} = ${num(ex.eff)}`, { x: 60, y: 315, size: 28, color: C.yellow, ...L, visible: false });
        const negNote = s.text(`raw offset − max segment size (${MAX_SEG})`, { x: 60, y: 355, size: 24, color: C.muted, ...L, visible: false });
        const chk = s.text(`|${num(ex.eff)}| = ${-ex.eff} ≤ ${seg.bounds}  ✓`, { x: 60, y: 410, size: 26, color: C.green, ...L, visible: false });
        const calc = s.text(`PA = ${seg.base} − ${-ex.eff} = ${ex.pa}`, { x: 60, y: 470, size: 28, color: C.green, ...L, visible: false });

        // Physical picture: high addresses at the top; the segment is [base − 4096, base)
        const top = 150; const h = 320; const px = h / seg.bounds;
        const region = s.rect(660, top, 140, h, { color: C.red, radius: 6, fill: tint(C.red, 16), visible: false });
        const baseLbl = s.text(`${seg.base} (base)`, { x: 730, y: 120, size: 24, color: C.red, visible: false });
        const lowLbl = s.text(`${seg.base - seg.bounds}`, { x: 730, y: 498, size: 24, color: C.muted, visible: false });
        const grows = s.text('grows ↓', { x: 730, y: 430, size: 24, color: C.red, visible: false });
        const paY = top + -ex.eff * px;
        const step = s.arrow(640, top, 640, paY, { color: C.yellow, width: 2.5, visible: false });
        const stepLbl = s.text(num(ex.eff), { x: 628, y: (top + paY) / 2, size: 24, color: C.yellow, anchor: [1, 0.5], visible: false });
        const paLine = s.line(656, paY, 804, paY, { color: C.green, width: 3, visible: false });
        const paLbl = s.text(`${ex.pa}`, { x: 816, y: paY, size: 24, color: C.green, ...L, visible: false });

        return { head, params, va, segBits, offBits, raw, negCalc, negNote, chk, calc, region, baseLbl, lowLbl, grows, step, stepLbl, paLine, paLbl };
      },
      steps: [
        {
          say: 'The stack grows downward, so its translation is a little different. Segment 2 is our stack: base 28672, bounds 4096. For a grows-down segment the base is the top end, so the segment covers the 4096 bytes just below 28672.',
          do: async (s, o) => {
            await s.all(o.head.fadeIn(), o.params.fadeIn());
            await s.all(o.region.draw(), o.baseLbl.fadeIn(), o.lowLbl.fadeIn(), o.grows.fadeIn());
          },
        },
        {
          say: 'Take virtual address `0x2C00`{hex 2 C 0 0}. The top two bits are 10, so this is segment 2. The raw offset is `0xC00`{hex C 0 0}, which is 3072.',
          do: async (s, o) => {
            await o.va.fadeIn();
            await s.all(o.segBits.fadeIn(), o.offBits.fadeIn());
            await o.raw.fadeIn();
          },
        },
        {
          say: 'For a grows-down segment, subtract the maximum segment size, 4096, from the raw offset to get a negative offset: 3072 minus 4096 is negative 1024. Its size, 1024, is within the bounds of 4096, so the access is valid.',
          do: async (s, o) => {
            await o.negCalc.fadeIn();
            await o.negNote.fadeIn();
            await o.chk.fadeIn();
          },
        },
        {
          say: 'The physical address is base plus the negative offset: 28672 minus 1024 is 27648, which sits 1024 bytes below the base. As the stack grows, its addresses move further down.',
          do: async (s, o) => {
            await o.calc.fadeIn();
            await s.all(o.step.draw(), o.stepLbl.fadeIn());
            await s.all(o.paLine.draw(), o.paLbl.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'ext-frag',
      title: 'External fragmentation',
      scene(s) {
        const y0 = 150; const h = 100;
        const strip = s.rect(FRAG_X, y0, FRAG_END - FRAG_X, h, { color: C.muted, radius: 4, fill: tint(C.muted, 6), visible: false });
        const used = FRAG.filter((b) => b.label).map((b) => ({
          b,
          r: s.rect(b.x, y0, b.w, h, { color: b.color, radius: 4, fill: tint(b.color, 18), visible: false }),
          t1: s.text(`Proc ${b.proc}`, { x: b.x + b.w / 2, y: y0 + 34, size: 24, color: b.color, visible: false }),
          t2: s.text(b.label, { x: b.x + b.w / 2, y: y0 + 68, size: 24, color: b.color, visible: false }),
        }));
        const holes = FRAG_FREE.map((b) => s.rect(b.x + 3, y0 + 3, b.w - 6, h - 6, { color: C.yellow, radius: 3, dash: true, fill: tint(C.yellow, 10), visible: false }));
        const holeLbls = FRAG_FREE.map((b) => s.text(`${b.kb} K`, { x: b.x + b.w / 2, y: y0 + h + 26, size: 24, color: C.yellow, visible: false }));

        const totalFree = s.text(`Free: ${FRAG_FREE.map((b) => b.kb).join(' + ')} = ${FRAG_TOTAL_FREE} KB`, { x: 480, y: 340, size: 28, color: C.muted, visible: false });

        const reqW = REQ_KB * FRAG_PX;
        const req = s.rect(330, 60, reqW, 50, { color: C.yellow, radius: 4, fill: tint(C.yellow, 22), visible: false });
        const reqLbl = s.text(`new ${REQ_KB} KB segment`, { x: 330 + reqW + 16, y: 85, size: 26, color: C.yellow, ...L, visible: false });
        const problem = s.text(`No single hole is ≥ ${REQ_KB} KB, so it does not fit`, { x: 480, y: 395, size: 28, color: C.red, visible: false });

        const merged = FRAG_END - FRAG_TOTAL_FREE * FRAG_PX;
        const mergedLbl = s.text(`${FRAG_TOTAL_FREE} K free`, { x: (merged + FRAG_END) / 2, y: y0 + h + 26, size: 24, color: C.muted, visible: false });
        // After the request moves in: label the new segment and what is left of the merged hole.
        const newLbl = s.text(`new ${REQ_KB} K`, { x: merged + 3 + reqW / 2, y: y0 + h / 2, size: 24, color: C.yellow, visible: false });
        const restLbl = s.text(`${FRAG_TOTAL_FREE - REQ_KB} K free`, { x: (merged + reqW + FRAG_END) / 2, y: y0 + h + 26, size: 24, color: C.muted, visible: false });
        const compactNote = s.text('Compaction: copy every segment down, then update every base', { x: 480, y: 360, size: 26, color: C.yellow, visible: false });
        const costNote = s.text('Copying is slow, so compaction can only run rarely', { x: 480, y: 410, size: 26, color: C.muted, visible: false });

        return { y0, h, strip, used, holes, holeLbls, totalFree, req, reqLbl, problem, merged, mergedLbl, newLbl, restLbl, compactNote, costNote };
      },
      steps: [
        {
          say: 'As processes come and go, segments are allocated and freed at different times. Physical memory ends up a patchwork of used blocks and free holes between them.',
          do: async (s, o) => {
            await o.strip.draw();
            await s.stagger(o.used.map((u) => () => s.all(u.r.draw(), u.t1.fadeIn(), u.t2.fadeIn())), 200);
          },
        },
        {
          say: 'Count the free space: 2 K plus 3 K plus 1 K plus 4 K, 10 kilobytes in total. That sounds like plenty.',
          do: async (s, o) => {
            await s.all(...o.holes.map((r) => r.draw()), ...o.holeLbls.map((t) => t.fadeIn()));
            await o.totalFree.fadeIn();
          },
        },
        {
          say: 'Now a new process needs a 5 KB segment. None of the holes is big enough, even though 10 KB is free overall. This is external fragmentation: free memory split into small, separate pieces.',
          do: async (s, o) => {
            await s.all(o.req.draw(), o.reqLbl.fadeIn());
            await o.problem.fadeIn();
          },
        },
        {
          say: 'The OS can compact memory: slide every segment down so the holes merge into one. Now the 5 KB segment fits.',
          do: async (s, o) => {
            await s.all(o.totalFree.fadeOut(), o.problem.fadeOut(), o.reqLbl.fadeOut(),
              ...o.holes.map((r) => r.fadeOut()), ...o.holeLbls.map((t) => t.fadeOut()));
            await s.all(...o.used.map((u) => s.all(u.r.shift(u.b.shift, 0), u.t1.shift(u.b.shift, 0), u.t2.shift(u.b.shift, 0))));
            await o.mergedLbl.fadeIn();
            await o.req.resize(o.merged + 3, o.y0 + 3, REQ_KB * FRAG_PX, o.h - 6);
            await s.all(o.mergedLbl.fadeOut(), o.newLbl.fadeIn(), o.restLbl.fadeIn());
          },
        },
        {
          say: 'But compaction means copying every live segment, possibly megabytes, while those processes wait, then rewriting their base registers. It is far too expensive to do often, and that is the fundamental weakness of segmentation.',
          do: async (s, o) => {
            await o.compactNote.fadeIn();
            await o.costNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'try-frag',
      kind: 'try',
      title: 'Can the segment fit?',
      say: 'Your turn.',
      prompt: 'Physical memory has three separate (non-adjacent) free holes: 3 KB, 2 KB, and 4 KB. A process wants to allocate a 5 KB segment. Can it be placed without moving anything?',
      answer: { type: 'choice', value: 'N' },
      choices: [
        { id: 'Y', label: 'Yes, there is 9 KB free in total', why: 'Total free space is 9 KB, but a segment must be contiguous. No single hole is ≥ 5 KB.' },
        { id: 'N', label: 'No, no single hole is large enough', why: 'Correct. A segment must occupy contiguous physical memory. The largest hole is 4 KB, which is too small.' },
        { id: 'M', label: 'Yes, by joining the 3 KB and 2 KB holes', why: 'The holes are not adjacent, so a segment cannot span them. Joining them means compaction: moving the segments in between.' },
      ],
      hint: 'A segment must occupy contiguous physical addresses. Check the largest single hole.',
      solution: [
        'The holes are 3 KB, 2 KB, and 4 KB. Total = 9 KB.',
        'But a segment needs **contiguous** space. The largest hole is 4 KB < 5 KB.',
        'The allocation fails unless the OS compacts memory first.',
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'comparison',
      title: 'Segmentation vs. paging',
      scene(s) {
        const colSeg = 260;
        const colPag = 700;

        const segHdr = s.text('Segmentation', { x: colSeg, y: 72, size: 30, color: C.blue, visible: false });
        const pagHdr = s.text('Paging', { x: colPag, y: 72, size: 30, color: C.green, visible: false });
        const divider = s.line(480, 110, 480, 400, { color: C.muted, width: 1.5, visible: false });

        const rows = [
          ['Variable-size segments', 'Fixed-size pages (4 or 16 KB)'],
          ['External fragmentation', 'No external fragmentation'],
          ['No internal fragmentation', 'Internal fragmentation'],
          ['Needs compaction', 'Any free frame fits'],
          ['Small segment table', 'Large page tables'],
          ['Shares whole segments', 'Shares single pages'],
        ];
        const rowEls = rows.map(([a, b], i) => {
          const y = 130 + i * 50;
          return {
            seg: s.text(a, { x: colSeg, y, size: 26, color: C.blue, visible: false }),
            pag: s.text(b, { x: colPag, y, size: 26, color: C.green, visible: false }),
          };
        });

        const verdict = s.text('Paging won: simple allocation, no compaction', { x: 480, y: 465, size: 28, color: C.yellow, visible: false });
        const arm = s.text('AArch64 (our Pi 5) has no segmentation at all', { x: 480, y: 525, size: 26, color: C.muted, visible: false });

        return { segHdr, pagHdr, divider, rowEls, verdict, arm };
      },
      steps: [
        {
          say: 'Let us compare the two main approaches to virtual memory. Segmentation uses variable-size segments; paging uses fixed-size pages.',
          do: async (s, o) => {
            await s.all(o.segHdr.fadeIn(), o.pagHdr.fadeIn(), o.divider.draw());
            await s.all(o.rowEls[0].seg.fadeIn(), o.rowEls[0].pag.fadeIn());
          },
        },
        {
          say: 'Segmentation suffers from external fragmentation: free memory is chopped into unusable pieces. Paging avoids it because every page is the same size, so any free frame can hold any page. In exchange, paging wastes the unused tail of a region\'s last page: internal fragmentation.',
          do: async (s, o) => {
            for (let i = 1; i < 3; i++) await s.all(o.rowEls[i].seg.fadeIn(), o.rowEls[i].pag.fadeIn());
          },
        },
        {
          say: 'Segmentation needs compaction to reclaim scattered free space; paging never needs it for ordinary page-sized allocations. Segment tables are tiny, while page tables can be large. Both allow sharing, at different granularity.',
          do: async (s, o) => {
            for (let i = 3; i < 6; i++) await s.all(o.rowEls[i].seg.fadeIn(), o.rowEls[i].pag.fadeIn());
          },
        },
        {
          say: 'In the end, paging won: fixed-size allocation and no compaction outweighed the cost of bigger tables. 32-bit x86 layered segmentation on top of paging for years; 64-bit x86 makes its segments flat, and AArch64, which our Raspberry Pi runs, has no segmentation at all.',
          do: async (s, o) => {
            await o.verdict.fadeIn();
            await o.arm.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 12
    {
      id: 'workout-seg',
      kind: 'workout',
      title: 'Full segment translation',
      say: 'Work it out.',
      prompt: WK_PROMPT,
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Extract the top 2 bits to find the segment number, then mask the lower 12 bits for the offset.',
        'For grows-up segments: check offset < bounds (else fault), then PA = base + offset.',
        'For grows-down: compute negative offset = raw offset − 4096 (max segment size). Check |negative offset| ≤ bounds. PA = base + negative offset.',
      ],
      solution: WK_SOL,
      rubric: ['Correctly extracts segment number and offset from each VA', 'Performs the bounds check correctly for all four and identifies the fault', 'Computes correct PA for grows-up segments', 'Computes correct PA for the grows-down stack segment', 'Shows clear working for each step'],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'explain-seg',
      kind: 'explain',
      title: 'Why did paging win?',
      say: 'Explain it back.',
      prompt: 'Why did paging largely replace segmentation as the primary virtual memory mechanism? What fundamental problem does segmentation have that paging avoids?',
      points: [
        'Segmentation creates **external fragmentation**: as segments of different sizes are allocated and freed, physical memory becomes a patchwork of small free holes. Even when total free memory is sufficient, no single contiguous region may be large enough for a new segment.',
        'The only fix for external fragmentation is **compaction**: copying segments to consolidate free space. This is expensive: the affected processes must be paused, potentially megabytes of data copied, and their base registers updated.',
        'Paging uses **fixed-size pages** (4 KB on x86-64, 16 KB on our Pi 5). Any free physical frame can hold any page, regardless of which process or virtual address it belongs to. Free-frame allocation is trivial: take any frame from a free list.',
        'The tradeoff is **internal fragmentation**: the last page of each mapped region may be partly unused. Wasting less than one page per region is far cheaper than compaction.',
        'Modern x86-64 effectively disables segmentation (flat segments covering all of memory) and relies on paging; only the `fs`/`gs` bases survive: `fs` for user thread-local storage, `gs` for the kernel\'s per-CPU data. AArch64 has no segmentation at all (it keeps the thread pointer in the `TPIDR_EL0` register). Segmentation\'s main legacy is the name "segfault".',
      ],
    },
  ],
};
