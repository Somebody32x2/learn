/**
 * Supplementary lecture · Segmentation and address translation.
 * Base-and-bounds, segment tables, external fragmentation.
 * References: OSTEP chapters 15–16.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const L = { anchor: [0, 0.5] };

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
        const title = s.text('Dynamic relocation', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        // Virtual address space [0, 16KB)
        const vBox = s.rect(60, 80, 160, 320, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const vLbl = s.text('Virtual\n[0, 16 KB)', { x: 140, y: 240, size: 22, color: C.blue, visible: false });
        const vTop = s.text('0', { x: 60, y: 72, size: 16, color: C.muted, anchor: [0, 1], visible: false });
        const vBot = s.text('16 KB', { x: 60, y: 404, size: 16, color: C.muted, anchor: [0, 0], visible: false });

        // Physical memory — full bar
        const pBox = s.rect(400, 80, 160, 480, { color: C.muted, radius: 8, fill: `color-mix(in srgb, ${C.muted} 8%, transparent)`, visible: false });
        const pLbl = s.text('Physical memory', { x: 480, y: 66, size: 22, color: C.muted, visible: false });
        const pTop = s.text('0', { x: 400, y: 72, size: 16, color: C.muted, anchor: [0, 1], visible: false });
        const pBot = s.text('64 KB', { x: 400, y: 564, size: 16, color: C.muted, anchor: [0, 0], visible: false });

        // Mapped region [32KB, 48KB) inside physical
        const mBox = s.rect(410, 320, 140, 160, { color: C.green, radius: 6, fill: FILL.green, visible: false });
        const mLbl = s.text('[32 KB,\n 48 KB)', { x: 480, y: 400, size: 20, color: C.green, visible: false });

        // Arrow from virtual to physical
        const arr = s.arrow(220, 240, 400, 400, { color: C.yellow, width: 2.5, visible: false });

        // Registers
        const baseReg = s.text('base = 32 KB', { x: 680, y: 340, size: 26, color: C.green, ...L, visible: false });
        const boundsReg = s.text('bounds = 16 KB', { x: 680, y: 390, size: 26, color: C.red, ...L, visible: false });

        // Formula
        const formula = s.text('$\\text{PA} = \\text{VA} + \\text{base}$', { x: 680, y: 460, size: 28, color: C.yellow, ...L, visible: false });
        const checkNote = s.text('if VA ≥ bounds → fault', { x: 680, y: 510, size: 22, color: C.red, ...L, visible: false });

        return { title, vBox, vLbl, vTop, vBot, pBox, pLbl, pTop, pBot, mBox, mLbl, arr, baseReg, boundsReg, formula, checkNote };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule. Today we look at segmentation — an older approach to virtual memory that helps explain why paging eventually won. Let us start with the simplest scheme: base-and-bounds.',
          do: (s, o) => o.title.fadeIn(),
        },
        {
          say: 'A process sees a virtual address space starting at zero. Here, it thinks it owns addresses from 0 to 16 kilobytes.',
          do: async (s, o) => {
            await s.all(o.vBox.draw(), o.vLbl.fadeIn(), o.vTop.fadeIn(), o.vBot.fadeIn());
          },
        },
        {
          say: 'Physical memory is larger. The OS picks a spot and loads the entire address space there. In this case, the 16 KB of virtual memory is mapped to physical addresses 32 KB through 48 KB.',
          do: async (s, o) => {
            await s.all(o.pBox.draw(), o.pLbl.fadeIn(), o.pTop.fadeIn(), o.pBot.fadeIn());
            await s.all(o.mBox.draw(), o.mLbl.fadeIn());
            await o.arr.draw();
          },
        },
        {
          say: 'The hardware keeps two registers. The `base`{base} register holds the start of the physical region — 32 KB. The `bounds`{bounds} register holds the size — 16 KB. On every memory access, the CPU checks that the virtual address is less than bounds, then adds the base. Physical address equals virtual address plus base.',
          do: async (s, o) => {
            await s.all(o.baseReg.fadeIn(), o.boundsReg.fadeIn());
            await o.formula.fadeIn();
            await o.checkNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'translate-example',
      title: 'Worked translation',
      scene(s) {
        const title = s.text('Base-and-bounds translation', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        const params = s.text('base = 32768 (32 KB)    bounds = 16384 (16 KB)', { x: 480, y: 70, size: 24, color: C.muted, visible: false });

        // Good translation
        const hdrOk = s.text('VA = 4096', { x: 120, y: 140, size: 28, color: C.blue, ...L, visible: false });
        const chkOk = s.text('4096 < 16384  ✓', { x: 120, y: 180, size: 24, color: C.green, ...L, visible: false });
        const calcOk = s.text('PA = 32768 + 4096 = 36864', { x: 120, y: 220, size: 24, color: C.green, ...L, visible: false });

        // Bad translation
        const hdrBad = s.text('VA = 20000', { x: 120, y: 320, size: 28, color: C.blue, ...L, visible: false });
        const chkBad = s.text('20000 ≥ 16384  ✗', { x: 120, y: 360, size: 24, color: C.red, ...L, visible: false });
        const faultLbl = s.text('→ segmentation fault!', { x: 120, y: 400, size: 24, color: C.red, ...L, visible: false });

        // Summary box
        const sumBox = s.rect(500, 320, 400, 100, { color: C.yellow, radius: 10, fill: `color-mix(in srgb, ${C.yellow} 12%, transparent)`, visible: false });
        const sumTxt = s.text('The bounds register protects\nother processes\' memory from\nwild pointers.', { x: 520, y: 340, size: 22, color: C.yellow, ...L, visible: false });

        return { title, params, hdrOk, chkOk, calcOk, hdrBad, chkBad, faultLbl, sumBox, sumTxt };
      },
      steps: [
        {
          say: 'Let us walk through two translations. Our base is 32768 and our bounds is 16384.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.params.fadeIn();
          },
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
          say: 'Now try virtual address 20000. Is 20000 less than 16384? No — it exceeds the bounds. The hardware raises a fault. This is a segmentation fault: the access is outside the process\'s allocated region.',
          do: async (s, o) => {
            await o.hdrBad.fadeIn();
            await o.chkBad.fadeIn();
            await o.faultLbl.fadeIn();
          },
        },
        {
          say: 'The bounds register is the entire protection mechanism. Without it, a buggy program could read or write any physical address. With it, every access outside the allocated region is caught by hardware before it reaches memory.',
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
        { id: 'B', label: '24576', why: 'That is the base itself. You still need to add the virtual address offset.' },
        { id: 'C', label: '27576', why: 'Correct. 3000 < 8192, so the access is valid. PA = 24576 + 3000 = 27576.' },
        { id: 'D', label: 'Fault', why: '3000 is less than the bounds of 8192, so this access is valid — no fault.' },
      ],
      hint: 'First check: is VA < bounds? Then compute PA = VA + base.',
      solution: [
        'Check: 3000 < 8192 ✓ — the access is within bounds.',
        'PA = base + VA = 24576 + 3000 = **27576**.',
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'seg-motivation',
      title: 'The problem with one base-and-bounds pair',
      scene(s) {
        const title = s.text('Wasted space in one-pair relocation', { x: 480, y: 20, size: 30, color: C.ink, visible: false });

        // Virtual address space with gap
        const codeBox = s.rect(100, 70, 180, 80, { color: C.blue, radius: 6, fill: FILL.blue, visible: false });
        const codeLbl = s.text('code', { x: 190, y: 110, size: 22, color: C.blue, visible: false });

        const heapBox = s.rect(100, 160, 180, 60, { color: C.green, radius: 6, fill: FILL.green, visible: false });
        const heapLbl = s.text('heap', { x: 190, y: 190, size: 22, color: C.green, visible: false });

        const gapBox = s.rect(100, 230, 180, 180, { color: C.muted, radius: 0, fill: `color-mix(in srgb, ${C.muted} 6%, transparent)`, visible: false });
        const gapLbl = s.text('unused gap', { x: 190, y: 320, size: 22, color: C.muted, visible: false });

        const stackBox = s.rect(100, 420, 180, 80, { color: C.red, radius: 6, fill: `color-mix(in srgb, ${C.red} 16%, transparent)`, visible: false });
        const stackLbl = s.text('stack', { x: 190, y: 460, size: 22, color: C.red, visible: false });

        // Physical — entire block mapped including gap
        const physAll = s.rect(500, 70, 180, 430, { color: C.yellow, radius: 8, fill: `color-mix(in srgb, ${C.yellow} 10%, transparent)`, visible: false });
        const physLbl = s.text('Physical\n(entire block)', { x: 590, y: 285, size: 22, color: C.yellow, visible: false });
        const wasteLbl = s.text('gap is\nphysically\nallocated!', { x: 740, y: 300, size: 24, color: C.red, ...L, visible: false });

        const solution = s.text('Solution: separate base/bounds per segment', { x: 480, y: 540, size: 26, color: C.green, visible: false });

        return { title, codeBox, codeLbl, heapBox, heapLbl, gapBox, gapLbl, stackBox, stackLbl, physAll, physLbl, wasteLbl, solution };
      },
      steps: [
        {
          say: 'Base-and-bounds works, but it has a serious flaw. Consider a typical address space: code at the bottom, heap above it, then a large unused gap, then the stack at the top.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.codeBox.draw(), o.codeLbl.fadeIn());
            await s.all(o.heapBox.draw(), o.heapLbl.fadeIn());
            await s.all(o.gapBox.draw(), o.gapLbl.fadeIn());
            await s.all(o.stackBox.draw(), o.stackLbl.fadeIn());
          },
        },
        {
          say: 'With a single base-and-bounds pair, the OS must allocate a contiguous physical block large enough for the entire virtual address space — including the gap. All that unused gap physically exists in RAM, wasted.',
          do: async (s, o) => {
            await s.all(o.physAll.draw(), o.physLbl.fadeIn());
            await o.wasteLbl.fadeIn();
          },
        },
        {
          say: 'The fix: give each logical segment — code, heap, stack — its own base and bounds registers. Now the gap does not need any physical memory at all. This is segmentation.',
          do: (s, o) => o.solution.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'seg-table',
      title: 'Segment table',
      scene(s) {
        const title = s.text('Segment table', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        // Table header
        const hSeg = s.text('Seg #', { x: 100, y: 80, size: 22, color: C.muted, visible: false });
        const hBase = s.text('Base', { x: 260, y: 80, size: 22, color: C.muted, visible: false });
        const hBounds = s.text('Bounds', { x: 420, y: 80, size: 22, color: C.muted, visible: false });
        const hDir = s.text('Direction', { x: 600, y: 80, size: 22, color: C.muted, visible: false });

        const rows = [
          { seg: '00 (code)', base: '32 K', bounds: '4 K', dir: 'grows up', color: C.blue },
          { seg: '01 (heap)', base: '36 K', bounds: '4 K', dir: 'grows up', color: C.green },
          { seg: '10 (stack)', base: '28 K', bounds: '4 K', dir: 'grows down', color: C.red },
        ];
        const rowEls = rows.map((r, i) => {
          const y = 130 + i * 55;
          return {
            seg:    s.text(r.seg,    { x: 100, y, size: 24, color: r.color, visible: false }),
            base:   s.text(r.base,   { x: 260, y, size: 24, color: r.color, visible: false }),
            bounds: s.text(r.bounds, { x: 420, y, size: 24, color: r.color, visible: false }),
            dir:    s.text(r.dir,    { x: 600, y, size: 24, color: r.color, visible: false }),
          };
        });

        // VA layout diagram
        const vaTitle = s.text('14-bit virtual address', { x: 480, y: 330, size: 26, color: C.ink, visible: false });
        const segBits = s.rect(180, 370, 200, 60, { color: C.purple, radius: 6, fill: `color-mix(in srgb, ${C.purple} 16%, transparent)`, visible: false });
        const segBitsLbl = s.text('bits 13–12\nsegment #', { x: 280, y: 400, size: 20, color: C.purple, visible: false });
        const offBits = s.rect(400, 370, 360, 60, { color: C.orange, radius: 6, fill: `color-mix(in srgb, ${C.orange} 16%, transparent)`, visible: false });
        const offBitsLbl = s.text('bits 11–0\noffset (0–4095)', { x: 580, y: 400, size: 20, color: C.orange, visible: false });

        const note = s.text('Top bits select the segment; remaining bits give the offset within it.', { x: 480, y: 470, size: 22, color: C.muted, visible: false });

        return { title, hSeg, hBase, hBounds, hDir, rowEls, vaTitle, segBits, segBitsLbl, offBits, offBitsLbl, note };
      },
      steps: [
        {
          say: 'The hardware maintains a segment table — one entry per segment. Each entry stores a base address, a bounds (size), and whether the segment grows up or down.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.hSeg.fadeIn(), o.hBase.fadeIn(), o.hBounds.fadeIn(), o.hDir.fadeIn());
          },
        },
        {
          say: 'Here is a three-segment table. Code starts at physical 32 K, heap at 36 K, and the stack at 28 K. Each is 4 K large. Notice the stack grows down — that gets its own flag.',
          do: async (s, o) => {
            for (const row of o.rowEls) {
              await s.all(row.seg.fadeIn(), row.base.fadeIn(), row.bounds.fadeIn(), row.dir.fadeIn());
            }
          },
        },
        {
          say: 'How does the hardware know which segment an address belongs to? It uses the top bits of the virtual address. With 14-bit addresses and 2 bits for the segment number, bits 13 and 12 select the segment, and bits 11 through 0 give the offset within that segment — up to 4096 bytes.',
          do: async (s, o) => {
            await o.vaTitle.fadeIn();
            await s.all(o.segBits.draw(), o.segBitsLbl.fadeIn());
            await s.all(o.offBits.draw(), o.offBitsLbl.fadeIn());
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
        const title = s.text('Segment translation example', { x: 480, y: 20, size: 30, color: C.ink, visible: false });

        const setup = s.text('14-bit VA, top 2 bits = segment, bottom 12 = offset', { x: 480, y: 60, size: 22, color: C.muted, visible: false });
        const tableNote = s.text('Seg 0: base = 32 K (32768), bounds = 4 K (4096)', { x: 480, y: 94, size: 22, color: C.blue, visible: false });

        // VA = 0x0240 breakdown
        const vaLbl = s.text('VA = 0x0240 = 0b 00 0010 0100 0000', { x: 100, y: 160, size: 26, color: C.ink, ...L, visible: false });
        const segLine = s.text('top 2 bits: 00 → segment 0', { x: 140, y: 200, size: 24, color: C.purple, ...L, visible: false });
        const offLine = s.text('bottom 12 bits: 0x240 = 576', { x: 140, y: 240, size: 24, color: C.orange, ...L, visible: false });

        // Bounds check
        const chk = s.text('576 < 4096  ✓  (within bounds)', { x: 140, y: 300, size: 24, color: C.green, ...L, visible: false });

        // PA calc
        const calc = s.text('PA = 32768 + 576 = 33344', { x: 140, y: 350, size: 28, color: C.green, ...L, visible: false });

        // Second example: VA = 0x1240 (seg 0, offset 0x240 — same) wait that's seg 1
        // VA 0x1240 = 0b 01 0010 0100 0000 → seg 1
        const va2Lbl = s.text('VA = 0x1240 = 0b 01 0010 0100 0000', { x: 100, y: 420, size: 26, color: C.ink, ...L, visible: false });
        const seg2Line = s.text('top 2 bits: 01 → segment 1 (heap)', { x: 140, y: 460, size: 24, color: C.purple, ...L, visible: false });
        const off2Line = s.text('offset: 0x240 = 576', { x: 140, y: 500, size: 24, color: C.orange, ...L, visible: false });
        const calc2 = s.text('PA = 36864 + 576 = 37440', { x: 140, y: 540, size: 28, color: C.green, ...L, visible: false });

        return { title, setup, tableNote, vaLbl, segLine, offLine, chk, calc, va2Lbl, seg2Line, off2Line, calc2 };
      },
      steps: [
        {
          say: 'Let us translate a concrete address. We have a 14-bit virtual address space. Segment 0 (code) has base 32768 and bounds 4096.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.setup.fadeIn();
            await o.tableNote.fadeIn();
          },
        },
        {
          say: 'Take virtual address `0x0240`{hex 0 2 4 0}. In binary, the top two bits are 00 — that is segment 0. The bottom 12 bits give offset `0x240`{hex 2 4 0}, which is 576 in decimal.',
          do: async (s, o) => {
            await o.vaLbl.fadeIn();
            await o.segLine.fadeIn();
            await o.offLine.fadeIn();
          },
        },
        {
          say: '576 is less than the bounds of 4096, so the access is valid. Physical address equals base plus offset: 32768 plus 576 is 33344.',
          do: async (s, o) => {
            await o.chk.fadeIn();
            await o.calc.fadeIn();
          },
        },
        {
          say: 'Now take `0x1240`{hex 1 2 4 0}. The top two bits are 01, so this is segment 1 — the heap with base 36864. The offset is again 576. Physical address: 36864 plus 576 equals 37440. Same offset, different segment, completely different physical location.',
          do: async (s, o) => {
            await o.va2Lbl.fadeIn();
            await o.seg2Line.fadeIn();
            await o.off2Line.fadeIn();
            await o.calc2.fadeIn();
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
            which: { answer: { type: 'text', accept: ['top', 'upper', 'high', 'most significant', 'high-order'] }, width: 4, hint: 'High bits or low bits?' },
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
        const title = s.text('Stack segment translation', { x: 480, y: 20, size: 30, color: C.ink, visible: false });

        const note = s.text('Stack grows downward — special rule for negative direction', { x: 480, y: 64, size: 22, color: C.muted, visible: false });

        // Setup
        const setup1 = s.text('Segment 2 (stack): base = 28 KB (28672)', { x: 100, y: 120, size: 24, color: C.red, ...L, visible: false });
        const setup2 = s.text('bounds = 4 KB (4096), grows down', { x: 100, y: 158, size: 24, color: C.red, ...L, visible: false });

        // Max offset for 12-bit offset field = 4096
        const vaLine = s.text('VA = 0x2C00 → seg bits: 10 → segment 2', { x: 100, y: 220, size: 24, color: C.purple, ...L, visible: false });
        const offRaw = s.text('raw offset = 0xC00 = 3072', { x: 100, y: 260, size: 24, color: C.orange, ...L, visible: false });

        // Negative offset calculation
        const negCalc = s.text('negative offset = 3072 − 4096 = −1024', { x: 100, y: 320, size: 24, color: C.yellow, ...L, visible: false });
        const negNote = s.text('(subtract max segment size to get the negative offset)', { x: 100, y: 356, size: 20, color: C.muted, ...L, visible: false });

        // Bounds check
        const chk = s.text('|−1024| = 1024 ≤ 4096  ✓', { x: 100, y: 410, size: 24, color: C.green, ...L, visible: false });

        // PA
        const calc = s.text('PA = 28672 + (−1024) = 27648', { x: 100, y: 460, size: 28, color: C.green, ...L, visible: false });

        // Visual: physical memory bar showing stack growing down from base
        const memBar = s.rect(700, 160, 120, 300, { color: C.muted, radius: 6, fill: `color-mix(in srgb, ${C.muted} 8%, transparent)`, visible: false });
        const baseMarker = s.text('28672 (base)', { x: 710, y: 310, size: 18, color: C.red, ...L, visible: false });
        const stackRegion = s.rect(710, 240, 100, 70, { color: C.red, radius: 4, fill: `color-mix(in srgb, ${C.red} 20%, transparent)`, visible: false });
        const stackLbl = s.text('stack\n↑ grows\ndown', { x: 760, y: 275, size: 16, color: C.red, visible: false });
        const paMarker = s.text('27648 →', { x: 700, y: 260, size: 16, color: C.green, anchor: [1, 0.5], visible: false });

        return { title, note, setup1, setup2, vaLine, offRaw, negCalc, negNote, chk, calc, memBar, baseMarker, stackRegion, stackLbl, paMarker };
      },
      steps: [
        {
          say: 'The stack grows downward, so its translation is slightly different. Segment 2 is our stack, with base 28672 and bounds 4096.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.note.fadeIn();
            await s.all(o.setup1.fadeIn(), o.setup2.fadeIn());
          },
        },
        {
          say: 'Take virtual address `0x2C00`{hex 2 C 0 0}. The top two bits are 10, so this is segment 2. The raw offset is `0xC00`{hex C 0 0}, which is 3072.',
          do: async (s, o) => {
            await o.vaLine.fadeIn();
            await o.offRaw.fadeIn();
          },
        },
        {
          say: 'For a grows-down segment, we subtract the maximum segment size from the raw offset to get a negative offset. 3072 minus 4096 gives negative 1024. The magnitude 1024 is within the bounds of 4096, so the access is valid.',
          do: async (s, o) => {
            await o.negCalc.fadeIn();
            await o.negNote.fadeIn();
            await o.chk.fadeIn();
          },
        },
        {
          say: 'The physical address is base plus the negative offset: 28672 minus 1024 equals 27648. The stack lives just below its base in physical memory and grows further downward as it expands.',
          do: async (s, o) => {
            await o.calc.fadeIn();
            await s.all(o.memBar.draw(), o.baseMarker.fadeIn());
            await s.all(o.stackRegion.draw(), o.stackLbl.fadeIn());
            await o.paMarker.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'ext-frag',
      title: 'External fragmentation',
      scene(s) {
        const title = s.text('External fragmentation', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        // Physical memory blocks (vertical)
        const bw = 500; const bx = 230;
        const blocks = [
          { label: 'Process A code (4 K)', h: 50, color: C.blue, free: false },
          { label: 'free (2 K)',           h: 25, color: C.muted, free: true },
          { label: 'Process B heap (6 K)', h: 75, color: C.green, free: false },
          { label: 'free (3 K)',           h: 38, color: C.muted, free: true },
          { label: 'Process A stack (4 K)', h: 50, color: C.blue, free: false },
          { label: 'free (1 K)',           h: 12, color: C.muted, free: true },
          { label: 'Process C code (8 K)', h: 100, color: C.purple, free: false },
          { label: 'free (4 K)',           h: 50, color: C.muted, free: true },
        ];

        let cy = 70;
        const blockEls = blocks.map((b) => {
          const r = s.rect(bx, cy, bw, b.h, {
            color: b.free ? C.muted : b.color,
            radius: 4,
            fill: b.free
              ? `color-mix(in srgb, ${C.muted} 6%, transparent)`
              : `color-mix(in srgb, ${b.color} 18%, transparent)`,
            visible: false,
          });
          const t = s.text(b.label, { x: bx + bw / 2, y: cy + b.h / 2, size: b.h > 20 ? 20 : 14, color: b.free ? C.muted : b.color, visible: false });
          cy += b.h + 2;
          return { r, t, free: b.free };
        });

        const totalFree = s.text('Total free: 2 + 3 + 1 + 4 = 10 KB', { x: 480, y: cy + 20, size: 24, color: C.muted, visible: false });
        const problem = s.text('But no single contiguous hole ≥ 5 KB!', { x: 480, y: cy + 60, size: 26, color: C.red, visible: false });
        const compactNote = s.text('Compaction: move segments to close gaps — expensive!', { x: 480, y: cy + 100, size: 22, color: C.yellow, visible: false });

        return { title, blockEls, totalFree, problem, compactNote };
      },
      steps: [
        {
          say: 'As processes come and go, segments are allocated and freed at different times. Physical memory ends up looking like this — a patchwork of used and free blocks.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const b of o.blockEls) {
              await s.all(b.r.draw(), b.t.fadeIn());
            }
          },
        },
        {
          say: 'Count the free space: 2 K plus 3 K plus 1 K plus 4 K — 10 kilobytes total. That sounds like plenty.',
          do: (s, o) => o.totalFree.fadeIn(),
        },
        {
          say: 'But what if a new process needs a 5 KB segment? None of the individual holes is big enough, even though 10 KB is free overall. This is external fragmentation — free memory is scattered into small, non-contiguous chunks.',
          do: (s, o) => o.problem.fadeIn(),
        },
        {
          say: 'The OS can compact memory by shuffling segments together, but that means copying megabytes of data and updating every base register — very expensive. This is a fundamental weakness of segmentation.',
          do: (s, o) => o.compactNote.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'try-frag',
      kind: 'try',
      title: 'Can the segment fit?',
      say: 'Your turn.',
      prompt: 'Physical memory has three free holes: 3 KB, 2 KB, and 4 KB. A process wants to allocate a 5 KB segment. Can it be placed?',
      answer: { type: 'choice', value: 'N' },
      choices: [
        { id: 'Y', label: 'Yes — there is 9 KB free total', why: 'Total free space is 9 KB, but a segment must be contiguous. No single hole is ≥ 5 KB.' },
        { id: 'N', label: 'No — no single hole is large enough', why: 'Correct. A segment must occupy contiguous physical memory. The largest hole is 4 KB, which is too small.' },
        { id: 'M', label: 'Yes — merge the 3 KB and 2 KB holes', why: 'The holes are not adjacent; merging them would require compaction, which is a separate expensive step.' },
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
        const title = s.text('Segmentation vs. paging', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        // Two-column comparison
        const colSeg = 240;
        const colPag = 700;
        const headerY = 80;

        const segHdr = s.text('Segmentation', { x: colSeg, y: headerY, size: 28, color: C.blue, visible: false });
        const pagHdr = s.text('Paging', { x: colPag, y: headerY, size: 28, color: C.green, visible: false });

        const rows = [
          { seg: 'Variable-size segments',  pag: 'Fixed-size pages (e.g. 4 KB)', y: 140 },
          { seg: 'External fragmentation',  pag: 'No external fragmentation',    y: 190 },
          { seg: 'No internal fragmentation', pag: 'Internal fragmentation (last page)', y: 240 },
          { seg: 'Needs compaction',        pag: 'Any free frame works',          y: 290 },
          { seg: 'Segment table (small)',    pag: 'Page table (can be large)',    y: 340 },
          { seg: 'Sharing at segment level', pag: 'Sharing at page level',        y: 390 },
        ];

        const rowEls = rows.map((r) => ({
          seg: s.text(r.seg, { x: colSeg, y: r.y, size: 22, color: C.blue, visible: false }),
          pag: s.text(r.pag, { x: colPag, y: r.y, size: 22, color: C.green, visible: false }),
        }));

        const divider = s.rect(468, 110, 4, 310, { color: C.muted, radius: 2, fill: C.muted, visible: false });

        const verdict = s.text('Paging won: simpler allocation, no compaction needed', { x: 480, y: 470, size: 26, color: C.yellow, visible: false });

        return { title, segHdr, pagHdr, rowEls, divider, verdict };
      },
      steps: [
        {
          say: 'Let us compare the two main approaches to virtual memory. Segmentation uses variable-size segments; paging uses fixed-size pages.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.segHdr.fadeIn(), o.pagHdr.fadeIn());
            await o.divider.draw();
          },
        },
        {
          say: 'Segmentation suffers from external fragmentation — free memory is chopped into unusable pieces. Paging avoids this entirely because every page is the same size; any free frame can hold any page. But paging wastes a little space at the end of the last page — that is internal fragmentation.',
          do: async (s, o) => {
            for (let i = 0; i < 3; i++) {
              await s.all(o.rowEls[i].seg.fadeIn(), o.rowEls[i].pag.fadeIn());
            }
          },
        },
        {
          say: 'Segmentation needs compaction to reclaim scattered free space. Paging never does — any free frame works. Segment tables are tiny but page tables can be enormous. Both allow sharing, but at different granularity.',
          do: async (s, o) => {
            for (let i = 3; i < 6; i++) {
              await s.all(o.rowEls[i].seg.fadeIn(), o.rowEls[i].pag.fadeIn());
            }
          },
        },
        {
          say: 'In the end, paging won. The simplicity of fixed-size allocation and the absence of compaction outweighed the cost of larger page tables. Modern systems use paging, sometimes with segmentation layered on top for protection — as x86 did for many years.',
          do: (s, o) => o.verdict.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 12
    {
      id: 'workout-seg',
      kind: 'workout',
      title: 'Full segment translation',
      say: 'Work it out.',
      prompt: 'A system uses 14-bit virtual addresses. The top 2 bits select one of 3 segments:\n\n| Seg | Base   | Bounds | Direction |\n|-----|--------|--------|-----------|\n| 00  | 0x8000 | 0x0800 | grows up  |\n| 01  | 0xA000 | 0x0600 | grows up  |\n| 10  | 0x7000 | 0x0400 | grows down|\n\nTranslate these virtual addresses to physical, or indicate a fault:\n1. VA = 0x0100\n2. VA = 0x1500\n3. VA = 0x2E00',
      answer: { type: 'proof' },
      hints: [
        'Extract the top 2 bits to find the segment number, then mask the lower 12 bits for the offset.',
        'For grows-up segments: check offset < bounds, then PA = base + offset.',
        'For grows-down: compute negative offset = raw_offset − 4096 (max segment size). Check |negative offset| ≤ bounds. PA = base + negative offset.',
      ],
      solution: [
        '**VA = 0x0100**: top 2 bits = 00 → segment 0. Offset = 0x100 = 256. 256 < 0x800 (2048) ✓. PA = 0x8000 + 0x100 = **0x8100** (33024).',
        '**VA = 0x1500**: top 2 bits = 01 → segment 1. Offset = 0x500 = 1280. 1280 < 0x600 (1536) ✓. PA = 0xA000 + 0x500 = **0xA500** (42240).',
        '**VA = 0x2E00**: top 2 bits = 10 → segment 2 (grows down). Raw offset = 0xE00 = 3584. Negative offset = 3584 − 4096 = −512. |−512| = 512 ≤ 0x400 (1024) ✓. PA = 0x7000 + (−512) = 0x7000 − 0x200 = **0x6E00** (28160).',
      ],
      rubric: ['Correctly extracts segment number and offset from each VA', 'Performs bounds check correctly for all three', 'Computes correct PA for grows-up segments', 'Computes correct PA for the grows-down stack segment', 'Shows clear working for each step'],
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
        'The only fix for external fragmentation is **compaction** — copying segments to consolidate free space. This is extremely expensive: it requires stopping processes, copying potentially megabytes of data, and updating all base registers.',
        'Paging uses **fixed-size pages** (typically 4 KB). Any free physical frame can hold any page, regardless of which process or virtual address it belongs to. Free-frame allocation is trivial — just grab any frame from a free list.',
        'The tradeoff is **internal fragmentation** — the last page of a segment may be partially unused. But wasting at most one page (4 KB) per segment is far cheaper than the compaction problem.',
        'Modern x86-64 effectively disables segmentation (flat segments covering all of memory) and relies entirely on paging. Segmentation\'s legacy survives mainly in the term "segfault" and in a few protection features like `fs`{F-S}/`gs`{G-S} segment registers for thread-local storage.',
      ],
    },
  ],
};
