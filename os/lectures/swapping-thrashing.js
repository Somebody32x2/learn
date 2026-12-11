/**
 * Supplementary lecture · Swapping and thrashing (OSTEP 21–23).
 * Swap space, page-fault handling, effective access time, working sets, thrashing, resident sets, kswapd.
 */
import { C } from '../../lectern/src/core/stage.js';

const L = { anchor: [0, 0.5] };
const soft = (c, pct) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;

// ---- data: every number on stage and in the answers is computed here

// Effective access time, worked example (beat `eat`): times in ns.
const EAT_TM = 100;
const EAT_FAULT = 10e6;
const EAT_P = 0.001;
const EAT_HIT = (1 - EAT_P) * EAT_TM; // 99.9 ns
const EAT_MISS = EAT_P * EAT_FAULT; // 10,000 ns
const EAT = EAT_HIT + EAT_MISS; // 10,099.9 ns
const SLOWDOWN = Math.round(EAT / EAT_TM); // ≈ 101×

// Working set example (beat `working-set`).
const REFS = [1, 2, 3, 2, 1, 4, 5, 4, 5, 3];
const DELTA = 4;
const WIN_FROM = REFS.length - DELTA; // the last Δ references
const WS = [...new Set(REFS.slice(WIN_FROM))].sort((a, b) => a - b);

// Resident sets (beat `resident-set`): 100 frames shared by three processes.
const FRAMES = 100;
const PROCS = [
  { name: 'P1', ws: 25, rss: 20 },
  { name: 'P2', ws: 40, rss: 45 },
  { name: 'P3', ws: 20, rss: 35 },
];
const WS_SUM = PROCS.reduce((a, p) => a + p.ws, 0); // 85
const SHORT = PROCS[0].ws - PROCS[0].rss; // P1 is 5 frames short
const AFTER = PROCS.map((p, i) => (i === 0 ? p.rss + SHORT : i === 2 ? p.rss - SHORT : p.rss));
const statusOf = (ws, rss) => (rss < ws ? { text: `short ${ws - rss} → faults`, color: C.red } : rss > ws ? { text: `fits, ${rss - ws} spare`, color: C.green } : { text: 'fits', color: C.green });

export default {
  id: 'swapping-thrashing',
  title: 'Swapping and thrashing',
  goals: [
    'Understand swap space as the disk area that holds anonymous pages evicted from RAM',
    'Trace the full page-fault handling path (6 steps)',
    'Compute effective access time given a page-fault rate',
    'Define the working set model and the window Δ',
    'Explain thrashing, resident sets, and how load control and kswapd fight memory pressure',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'swap-concept',
      title: 'Swap space',
      scene(s) {
        const ramBox = s.rect(60, 140, 330, 200, { color: C.blue, radius: 8, fill: soft(C.blue, 12), visible: false });
        const ramLbl = s.text('Physical RAM', { x: 225, y: 178, size: 28, color: C.blue, visible: false });
        const frames = [0, 1, 2, 3].map((i) => s.rect(75 + i * 78, 228, 66, 74, { color: C.blue, radius: 4, fill: soft(C.blue, 25), visible: false }));

        const swapBox = s.rect(570, 140, 330, 200, { color: C.orange, radius: 8, fill: soft(C.orange, 12), visible: false });
        const swapLbl = s.text('Swap area (disk)', { x: 735, y: 178, size: 28, color: C.orange, visible: false });
        const slots = [0, 1, 2, 3].map((i) => s.rect(585 + i * 78, 228, 66, 74, { color: C.orange, radius: 4, fill: soft(C.orange, 25), visible: false }));

        const frameC = (i) => 75 + i * 78 + 33;
        const slotC = (i) => 585 + i * 78 + 33;
        // Pages A–D fill RAM; E–G sit in swap; the fourth swap slot is free.
        const pages = {};
        ['A', 'B', 'C', 'D'].forEach((p, i) => { pages[p] = s.text(p, { x: frameC(i), y: 265, size: 30, color: C.ink, visible: false }); });
        ['E', 'F', 'G'].forEach((p, i) => { pages[p] = s.text(p, { x: slotC(i), y: 265, size: 30, color: C.ink, visible: false }); });

        const outArrow = s.arrow(400, 250, 560, 250, { color: C.muted, visible: false });
        const outLbl = s.text('swap out', { x: 480, y: 220, size: 24, color: C.muted, visible: false });
        const inArrow = s.arrow(560, 290, 400, 290, { color: C.muted, visible: false });
        const inLbl = s.text('swap in', { x: 480, y: 320, size: 24, color: C.muted, visible: false });

        const note1 = s.text('Swap holds anonymous pages: heap, stack, private data.', { x: 480, y: 420, size: 26, color: C.ink, visible: false });
        const note2 = s.text('Clean file pages are just dropped and re-read from their file.', { x: 480, y: 465, size: 26, color: C.muted, visible: false });

        return { ramBox, ramLbl, frames, swapBox, swapLbl, slots, pages, outArrow, outLbl, inArrow, inLbl, note1, note2, frameC, slotC };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule: what happens when physical memory runs out. Here is RAM with four page frames, and every one of them holds a page.',
          do: async (s, o) => {
            await o.ramBox.draw();
            await o.ramLbl.fadeIn();
            await s.stagger(o.frames.map((f, i) => () => s.all(f.draw(), o.pages['ABCD'[i]].fadeIn())), 200);
          },
        },
        {
          say: 'Now the process needs a page that is not in RAM, and every frame is taken. The kernel makes room with the swap area, a partition or file on disk: it swaps out a page that has not been used lately, so page D moves to a free swap slot.',
          do: async (s, o) => {
            await o.swapBox.draw();
            await o.swapLbl.fadeIn();
            await s.all(o.slots.map((sl) => sl.draw()), ['E', 'F', 'G'].map((p) => o.pages[p].fadeIn()));
            await s.all(o.outArrow.draw(), o.outLbl.fadeIn());
            await o.pages.D.moveTo(o.slotC(3), 265, { duration: 900 });
          },
        },
        {
          say: 'The page the process needs is E, waiting in swap. The kernel swaps it in: it reads E from disk into the frame D just freed.',
          do: async (s, o) => {
            await s.all(o.inArrow.draw(), o.inLbl.fadeIn());
            await o.pages.E.moveTo(o.frameC(3), 265, { duration: 900 });
          },
        },
        {
          say: 'What goes to swap? Anonymous pages, the ones with no file behind them, like the heap and the stack, plus shared-memory and tmpfs pages. A clean page of a file is simply dropped, because it can be read back from the file itself.',
          do: async (s, o) => { await o.note1.fadeIn(); await o.note2.fadeIn(); },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'page-fault-flow',
      title: 'Page-fault handling path',
      scene(s) {
        const steps = [
          { n: '①', desc: 'CPU loads from a virtual address', color: C.blue },
          { n: '②', desc: 'MMU: PTE valid bit = 0 → page fault', color: C.purple },
          { n: '③', desc: 'Kernel gets a free frame (evicts a page if none)', color: C.red },
          { n: '④', desc: 'Reads the page from swap; the process sleeps', color: C.orange },
          { n: '⑤', desc: 'Kernel updates the PTE: frame number, valid = 1', color: C.red },
          { n: '⑥', desc: 'Return from the exception; the load runs again', color: C.green },
        ];

        const rows = steps.map((st, i) => {
          const y = 105 + i * 78;
          const num = s.text(st.n, { x: 110, y, size: 32, color: st.color, visible: false });
          const desc = s.text(st.desc, { x: 160, y, size: 28, color: C.ink, ...L, visible: false });
          const line = i < steps.length - 1 ? s.arrow(110, y + 24, 110, y + 54, { color: C.muted, visible: false }) : null;
          return { num, desc, line };
        });

        return { rows };
      },
      steps: [
        {
          say: 'What happens, step by step, when a process touches a page that is not in RAM? It starts innocently: the CPU executes a load from a virtual address.',
          do: async (s, o) => {
            await o.rows[0].num.fadeIn();
            await o.rows[0].desc.fadeIn();
          },
        },
        {
          say: 'The MMU walks the page table and finds the page-table entry, the PTE, marked invalid: the page is out on swap, not in a frame. The hardware raises a page fault, an exception into the kernel.',
          do: async (s, o) => {
            await o.rows[0].line.draw();
            await o.rows[1].num.fadeIn();
            await o.rows[1].desc.fadeIn();
          },
        },
        {
          say: 'The fault handler needs a frame. If none is free, it evicts a page first, writing it to swap if it is dirty. Then it starts the disk read, and the process sleeps until the read completes, while the CPU runs someone else.',
          do: async (s, o) => {
            for (let i = 2; i < 4; i++) {
              await o.rows[i - 1].line.draw();
              await o.rows[i].num.fadeIn();
              await o.rows[i].desc.fadeIn();
            }
          },
        },
        {
          say: 'When the data arrives, the kernel writes the frame number into the PTE and marks it valid. It returns from the exception to the same instruction, and this time the load succeeds.',
          do: async (s, o) => {
            for (let i = 4; i < 6; i++) {
              await o.rows[i - 1].line.draw();
              await o.rows[i].num.fadeIn();
              await o.rows[i].desc.fadeIn();
            }
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'eat',
      title: 'Effective access time',
      scene(s) {
        const formula = s.text('$EAT = (1 - p) \\cdot t_m + p \\cdot t_{\\text{fault}}$', { x: 480, y: 95, size: 36, color: C.blue, visible: false });
        const params = s.text('$t_m = 100\\,\\text{ns}$ (one DRAM access);  $t_{\\text{fault}} = 10\\,\\text{ms}$ (a hard-disk read)', { x: 480, y: 165, size: 26, color: C.muted, visible: false });
        const pVal = s.text('$p = 0.001$: one fault per 1,000 accesses', { x: 480, y: 215, size: 28, color: C.orange, visible: false });

        const calc1 = s.text('$EAT = 0.999 \\times 100\\,\\text{ns} + 0.001 \\times 10\\,\\text{ms}$', { x: 480, y: 295, size: 30, color: C.ink, visible: false });
        const calc2 = s.text('$= 99.9\\,\\text{ns} + 10{,}000\\,\\text{ns}$', { x: 480, y: 350, size: 30, color: C.ink, visible: false });
        const calc3 = s.text('$= 10{,}099.9\\,\\text{ns} \\approx 10.1\\,\\mu\\text{s}$', { x: 480, y: 405, size: 32, color: C.green, visible: false });

        const note = s.text(`One fault in 1,000 accesses: about ${SLOWDOWN}× slower`, { x: 480, y: 490, size: 30, color: C.yellow, visible: false });

        return { formula, params, pVal, calc1, calc2, calc3, note };
      },
      steps: [
        {
          say: 'How much does paging cost on average? With page-fault rate p, an access costs one memory access with probability one minus p, and a whole fault with probability p. That average is the effective access time.',
          do: async (s, o) => { await o.formula.fadeIn(); },
        },
        {
          say: 'Now realistic numbers. A DRAM access takes about 100 nanoseconds. Servicing a fault from a hard disk takes about 10 milliseconds; the trap and the handler add only microseconds, so the disk read is the whole cost. Say one access in a thousand faults.',
          do: async (s, o) => { await o.params.fadeIn(); await o.pVal.fadeIn(); },
        },
        {
          say: 'Plug in: 0.999 times 100 nanoseconds, plus 0.001 times 10 milliseconds. That is 99.9 nanoseconds plus 10,000 nanoseconds, about 10.1 microseconds.',
          do: async (s, o) => {
            await o.calc1.fadeIn();
            await o.calc2.fadeIn();
            await o.calc3.fadeIn();
          },
        },
        {
          say: 'Here is the shock: one fault in a thousand accesses makes memory about a hundred times slower. The fault term swamps everything else.',
          do: async (s, o) => { await o.note.fadeIn(); },
        },
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'try-eat',
      kind: 'try',
      title: 'Compute EAT',
      say: 'Your turn.',
      prompt: 'Memory access time is 200 ns, page-fault service time is 8 ms, and the fault rate is $p = 0.0005$. What is the effective access time?',
      answer: { type: 'choice', value: 'B' },
      choices: [
        { id: 'A', label: '203.9 ns', why: 'You converted 8 ms to 8,000 ns. One millisecond is 1,000,000 ns, so 8 ms = 8,000,000 ns.' },
        { id: 'B', label: '4.2 μs', why: 'Correct. EAT = 0.9995 × 200 ns + 0.0005 × 8,000,000 ns = 199.9 ns + 4,000 ns = 4,199.9 ns ≈ 4.2 μs.' },
        { id: 'C', label: '8.2 μs', why: 'You may have used p = 0.001 instead of 0.0005.' },
        { id: 'D', label: '200 ns', why: 'That ignores the fault penalty entirely.' },
      ],
      hint: '$EAT = (1 - p) \\cdot t_m + p \\cdot t_{\\text{fault}}$. Convert 8 ms to nanoseconds before adding.',
      solution: [
        '$EAT = (1 - 0.0005) \\times 200\\,\\text{ns} + 0.0005 \\times 8{,}000{,}000\\,\\text{ns}$',
        '$= 199.9\\,\\text{ns} + 4{,}000\\,\\text{ns} = 4{,}199.9\\,\\text{ns} \\approx 4.2\\,\\mu\\text{s}$',
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'working-set',
      title: 'Working set model',
      scene(s) {
        const def = s.text('$W(t, \\Delta)$ = distinct pages in the last $\\Delta$ references up to $t$', { x: 480, y: 85, size: 28, color: C.blue, visible: false });

        const refX = (i) => 120 + i * 74;
        const timeline = s.arrow(80, 255, 880, 255, { color: C.muted, visible: false });
        const tLbl = s.text('time', { x: 880, y: 285, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });
        const refNodes = REFS.map((p, i) => s.text(`${p}`, { x: refX(i), y: 215, size: 32, color: C.ink, visible: false }));
        const tMark = s.text('$t$', { x: refX(REFS.length - 1), y: 285, size: 28, color: C.ink, visible: false });

        const x0 = refX(WIN_FROM) - 30;
        const x1 = refX(REFS.length - 1) + 30;
        const bracket = s.rect(x0, 183, x1 - x0, 64, { color: C.green, radius: 6, fill: soft(C.green, 15), visible: false });
        const deltaLbl = s.text(`$\\Delta = ${DELTA}$ references`, { x: (x0 + x1) / 2, y: 155, size: 26, color: C.green, visible: false });

        const wsResult = s.text(`$W = \\{${WS.join(', ')}\\}$: ${WS.length} pages`, { x: 480, y: 360, size: 32, color: C.green, visible: false });
        const insight = s.text(`Give the process ≥ ${WS.length} frames and this phase runs with few faults.`, { x: 480, y: 440, size: 26, color: C.ink, visible: false });

        return { def, timeline, tLbl, refNodes, tMark, bracket, deltaLbl, wsResult, insight };
      },
      steps: [
        {
          say: 'How many frames does a process really need? The working set model answers: W of t and delta is the set of distinct pages the process touched in its last delta references.',
          do: async (s, o) => { await o.def.fadeIn(); },
        },
        {
          say: 'Here is a reference string along a time line. Each number is the page the process touched next, and t is now.',
          do: async (s, o) => {
            await o.timeline.draw();
            await o.tLbl.fadeIn();
            await s.stagger(o.refNodes.map((n) => () => n.fadeIn()), 120);
            await o.tMark.fadeIn();
          },
        },
        {
          say: 'Set delta to 4 and look at the last four references: pages 5, 4, 5, 3. The distinct pages are 3, 4 and 5, so the working set has 3 pages.',
          do: async (s, o) => {
            await s.all(o.bracket.draw(), o.deltaLbl.fadeIn());
            await o.wsResult.fadeIn();
          },
        },
        {
          say: 'So what does that buy us? If the process holds at least 3 frames, everything it is using right now stays in RAM, and page faults stay rare.',
          do: async (s, o) => { await o.insight.fadeIn(); },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'thrashing',
      title: 'Thrashing',
      scene(s) {
        // CPU utilization vs degree of multiprogramming
        const axisX = s.arrow(120, 470, 630, 470, { color: C.muted, visible: false });
        const axisY = s.arrow(120, 470, 120, 80, { color: C.muted, visible: false });
        const lblX = s.text('degree of multiprogramming →', { x: 375, y: 505, size: 24, color: C.muted, visible: false });
        const lblY = s.text('CPU utilization', { x: 138, y: 90, size: 24, color: C.muted, ...L, visible: false });

        const rise = s.path('M 135 455 C 200 400, 290 200, 370 165', { color: C.blue, width: 4, visible: false });
        const cliff = s.path('M 370 165 C 420 170, 470 330, 520 410 C 540 442, 580 452, 610 452', { color: C.red, width: 4, visible: false });

        const peakLbl = s.text('optimal', { x: 370, y: 135, size: 26, color: C.green, visible: false });
        const thrashLbl = s.text('thrashing', { x: 560, y: 260, size: 28, color: C.red, visible: false });

        const chainTxt = ['too many processes', 'too few frames each', 'constant page faults', 'disk busy, CPU idle'];
        const chain = chainTxt.map((t, i) => {
          const y = 150 + i * 90;
          const txt = s.text(t, { x: 770, y, size: 26, color: i === chainTxt.length - 1 ? C.red : C.ink, visible: false });
          const arr = i < chainTxt.length - 1 ? s.arrow(770, y + 22, 770, y + 66, { color: C.muted, visible: false }) : null;
          return { txt, arr };
        });

        return { axisX, axisY, lblX, lblY, rise, cliff, peakLbl, thrashLbl, chain };
      },
      steps: [
        {
          say: 'Thrashing is the nightmare case: the system runs more processes than its memory can hold. Picture CPU utilization against the number of processes sharing memory.',
          do: async (s, o) => {
            await s.all(o.axisX.draw(), o.axisY.draw());
            await s.all(o.lblX.fadeIn(), o.lblY.fadeIn());
          },
        },
        {
          say: 'At first, adding processes raises utilization: while one waits for I/O, another is ready to run. At the peak, every working set still fits in memory.',
          do: async (s, o) => {
            await o.rise.draw();
            await o.peakLbl.fadeIn();
          },
        },
        {
          say: 'Past the peak, utilization falls off a cliff. That collapse is thrashing.',
          do: async (s, o) => {
            await o.cliff.draw();
            await o.thrashLbl.fadeIn();
          },
        },
        {
          say: 'Why does it collapse? Too many processes means too few frames each. Every process faults constantly, so they all wait on the disk, and the CPU sits idle with nothing ready to run.',
          do: async (s, o) => {
            for (const c of o.chain) {
              await c.txt.fadeIn();
              if (c.arr) await c.arr.draw();
            }
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'blanks-swap',
      kind: 'blanks',
      title: 'Swap and working set blanks',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about swapping and working sets.',
      lines: [
        [{ tex: '\\text{Swap space resides on }\\blank{where}\\text{.}',
          blanks: {
            where: { answer: { type: 'text', accept: ['disk', 'a disk', 'the disk', 'storage', 'a storage device', 'secondary storage', 'a disk partition', 'a swap partition', 'a swap file', 'SSD', 'an SSD', 'flash', 'the SD card', 'an SD card'] }, width: 5, hint: 'Where is swap space physically located?' },
          } }],
        [{ tex: '\\text{If an anonymous page\'s PTE is invalid, the page may be in }\\blank{loc}\\text{.}',
          blanks: {
            loc: { answer: { type: 'text', accept: ['swap', 'swap space', 'the swap', 'the swap area', 'the swap partition', 'the swap file', 'swap on disk', 'disk', 'the disk', 'on disk', 'secondary storage'] }, width: 5, hint: 'Where do evicted heap and stack pages go?' },
          } }],
        [{ tex: '\\text{The working set is the distinct pages touched in the last }\\blank{window}\\text{ references.}',
          blanks: {
            window: { answer: { type: 'text', accept: ['Δ', 'delta', 'Δ (delta)', 'Delta'] }, width: 3, hint: 'What Greek letter names the window size?' },
          } }],
      ],
      solution: [
        'Swap space resides on **disk**: a dedicated swap partition or a swap file.',
        'If an anonymous page\'s PTE is invalid, the page may be in **swap**; the PTE then records where in swap it lives.',
        'The working set is the distinct pages touched in the last **Δ** (delta) references.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'resident-set',
      title: 'Resident set size',
      scene(s) {
        const hdr = s.text(`${FRAMES} frames shared by three processes`, { x: 480, y: 80, size: 28, color: C.muted, visible: false });

        const cols = [150, 330, 540, 770];
        const heads = ['process', 'working set', 'resident (RSS)', 'status'].map((t, j) => s.text(t, { x: cols[j], y: 150, size: 24, color: C.muted, visible: false }));
        const rule = s.line(80, 175, 900, 175, { color: C.muted, width: 1.5, visible: false });

        const rows = PROCS.map((p, i) => {
          const y = 220 + i * 70;
          const st = statusOf(p.ws, p.rss);
          const st2 = statusOf(p.ws, AFTER[i]);
          const changed = AFTER[i] !== p.rss;
          return {
            lbl: s.text(p.name, { x: cols[0], y, size: 30, color: C.blue, visible: false }),
            ws: s.text(`${p.ws}`, { x: cols[1], y, size: 30, color: C.ink, visible: false }),
            rss: s.text(`${p.rss}`, { x: cols[2], y, size: 30, color: p.rss < p.ws ? C.red : C.ink, visible: false }),
            status: s.text(st.text, { x: cols[3], y, size: 26, color: st.color, visible: false }),
            rss2: changed ? s.text(`${AFTER[i]}`, { x: cols[2], y, size: 30, color: C.yellow, visible: false }) : null,
            status2: changed ? s.text(st2.text, { x: cols[3], y, size: 26, color: st2.color, visible: false }) : null,
          };
        });

        const sum = s.text(`Working sets need ${PROCS.map((p) => p.ws).join(' + ')} = ${WS_SUM} ≤ ${FRAMES} frames`, { x: 480, y: 450, size: 28, color: C.ink, visible: false });
        const move = s.text(`Move ${SHORT} frames from P3 to P1: every working set fits.`, { x: 480, y: 500, size: 26, color: C.green, visible: false });

        return { hdr, heads, rule, rows, sum, move };
      },
      steps: [
        {
          say: 'A process\'s resident set is the set of its pages that are in RAM right now. Its size, the RSS, is what tools like `ps`{p s} and `top` report. Here three processes share 100 frames.',
          do: async (s, o) => {
            await o.hdr.fadeIn();
            await s.all(o.heads.map((h) => h.fadeIn()), o.rule.draw());
          },
        },
        {
          say: 'Compare each resident set with its working set. P1 needs 25 pages but holds only 20, so it faults constantly. P2 holds 45 for a working set of 40, and P3 holds 35 for 20: both fit, with frames to spare.',
          do: async (s, o) => {
            for (const r of o.rows) {
              await s.all(r.lbl.fadeIn(), r.ws.fadeIn());
              await s.all(r.rss.fadeIn(), r.status.fadeIn());
            }
          },
        },
        {
          say: 'Is memory really too small? No: the working sets add up to 85 frames, and there are 100. The frames are just in the wrong place.',
          do: async (s, o) => { await o.sum.fadeIn(); },
        },
        {
          say: 'Take 5 of P3\'s spare frames and give them to P1, and every working set fits. Linux does this without fixed quotas: its reclaim evicts whichever pages went cold, so P3\'s unused pages lose their frames to P1.',
          do: async (s, o) => {
            const changed = o.rows.filter((r) => r.rss2);
            await s.all(changed.map((r) => [r.rss.fadeOut(), r.status.fadeOut()]));
            await s.all(changed.map((r) => [r.rss2.fadeIn(), r.status2.fadeIn()]));
            await o.move.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'page-daemon',
      title: 'The page daemon (kswapd)',
      scene(s) {
        // Physical memory bar: used from the left, free on the right. Watermarks drawn far wider than real ones.
        const barW = 700;
        const barX = 130;
        const barY = 150;
        const bar = s.rect(barX, barY, barW, 60, { color: C.muted, radius: 8, fill: soft(C.muted, 10), visible: false });
        const barLbl = s.text('Physical memory', { x: barX, y: barY - 45, size: 26, color: C.muted, ...L, visible: false });

        const lowPct = 0.15;
        const highPct = 0.30;
        const lowX = barX + barW * (1 - lowPct);
        const highX = barX + barW * (1 - highPct);

        const lowLine = s.line(lowX, barY - 10, lowX, barY + 70, { color: C.red, width: 3, visible: false });
        const lowLbl = s.text('low watermark', { x: lowX, y: barY + 95, size: 24, color: C.red, visible: false });
        const highLine = s.line(highX, barY - 10, highX, barY + 70, { color: C.green, width: 3, visible: false });
        const highLbl = s.text('high watermark', { x: highX, y: barY - 35, size: 24, color: C.green, visible: false });

        const usedW = barW * 0.9;
        const usedAfter = barW * (1 - highPct);
        const usedBar = s.rect(barX, barY, usedW, 60, { color: C.orange, radius: 8, fill: soft(C.orange, 35), visible: false });
        const usedLbl = s.text('used', { x: barX + usedW / 2, y: barY + 30, size: 26, color: C.orange, visible: false });
        const freeLbl = s.text('free', { x: barX + (usedW + barW) / 2, y: barY + 30, size: 24, color: C.muted, visible: false });

        const ksBox = s.rect(220, 330, 520, 120, { color: C.blue, radius: 10, fill: soft(C.blue, 12), visible: false });
        const ksWake = s.text('`kswapd` wakes up', { x: 480, y: 368, size: 30, color: C.blue, visible: false });
        const ksSleep = s.text('`kswapd` goes back to sleep', { x: 480, y: 368, size: 30, color: C.muted, visible: false });
        const ksDesc = s.text('reclaims pages until free ≥ high watermark', { x: 480, y: 412, size: 24, color: C.blue, visible: false });
        const ksDone = s.text('free memory ≥ high watermark again', { x: 480, y: 412, size: 24, color: C.muted, visible: false });
        const freeAfterX = barX + barW * (1 - lowPct / 2); // right of the low watermark, clear of both lines

        return { bar, barLbl, lowLine, lowLbl, highLine, highLbl, usedBar, usedLbl, freeLbl, ksBox, ksWake, ksSleep, ksDesc, ksDone, barX, barY, usedAfter, freeAfterX };
      },
      steps: [
        {
          say: 'Linux does not wait until memory is completely full. A kernel thread called `kswapd`{k-swap-d} works in the background to keep a pool of frames free.',
          do: async (s, o) => {
            await o.bar.draw();
            await o.barLbl.fadeIn();
          },
        },
        {
          say: 'It is driven by two watermarks on free memory, drawn here much wider than real ones. Below the low watermark, `kswapd`{k-swap-d} wakes up; above the high watermark, it goes back to sleep.',
          do: async (s, o) => {
            await s.all(o.lowLine.draw(), o.lowLbl.fadeIn());
            await s.all(o.highLine.draw(), o.highLbl.fadeIn());
          },
        },
        {
          say: 'Now memory is 90 percent used. The free part on the right has shrunk past the low watermark.',
          do: async (s, o) => {
            await o.usedBar.draw();
            await s.all(o.usedLbl.fadeIn(), o.freeLbl.fadeIn());
          },
        },
        {
          say: 'So `kswapd`{k-swap-d} wakes up and reclaims cold pages: it drops clean file pages, writes back dirty ones, and swaps anonymous ones out. Once free memory reaches the high watermark, it sleeps again.',
          do: async (s, o) => {
            await o.ksBox.draw();
            await s.all(o.ksWake.fadeIn(), o.ksDesc.fadeIn());
            const { barX, barY, usedAfter } = o;
            await s.all(
              o.usedBar.resize(barX, barY, usedAfter, 60, { duration: 1400 }),
              o.usedLbl.moveTo(barX + usedAfter / 2, barY + 30, { duration: 1400 }),
              o.freeLbl.moveTo(o.freeAfterX, barY + 30, { duration: 1400 }),
            );
            await s.all(o.ksWake.fadeOut(), o.ksDesc.fadeOut(), o.ksSleep.fadeIn(), o.ksDone.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'try-thrashing',
      kind: 'try',
      title: 'Four processes, 100 frames',
      say: 'Your turn.',
      prompt: 'Four processes each have a working set of 30 pages. The system has 100 physical frames, and page replacement is global. What happens?',
      answer: { type: 'choice', value: 'T' },
      choices: [
        { id: 'F', label: 'Everything runs fine: 100 frames is plenty', why: 'The working sets need 4 × 30 = 120 frames, which is more than 100.' },
        { id: 'T', label: 'All four fault heavily: the system thrashes', why: 'Correct. 4 × 30 = 120 > 100, so the processes cannot all hold their working sets. Global replacement spreads the shortage: each process keeps stealing the others\' frames, so all of them fault.' },
        { id: 'S', label: 'Only one process thrashes; the other three run fine', why: 'That needs a split like 30, 30, 30, 10, which global replacement does not keep. The shortage spreads, about 25 frames each, so all four are short.' },
        { id: 'W', label: 'The OS must suspend all four processes', why: 'Suspending all four would leave the CPU with nothing to run. Load control suspends just enough processes, here one, for the rest to fit.' },
      ],
      hint: 'Add up the working set sizes and compare with the frames available.',
      solution: [
        'Total working set demand = 4 × 30 = 120 pages; available frames = 100.',
        'Demand exceeds supply by 20 frames, so no allocation lets every process hold its working set.',
        'The system **thrashes**: the processes keep faulting, swapping pages in and out, and CPU utilization collapses.',
        'Suspending one process fixes it: the other three need 3 × 30 = 90 ≤ 100 frames.',
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'workout-eat',
      kind: 'workout',
      title: 'Work it out: fault rate bound',
      say: 'Work it out.',
      prompt: 'Memory access time is 100 ns and the full page-fault service time is 10 ms. How low must the page-fault rate $p$ be to keep the effective access time under 200 ns?',
      answer: { type: 'text', accept: ['p < 0.00001', 'p<0.00001', '< 0.00001', '<0.00001', 'p <= 0.00001', '0.00001', 'p < 1e-5', 'p<1e-5', '1e-5', '1.00001e-5', '10^-5', '10^(-5)', '10^{-5}', 'p < 10^-5', 'p<10^-5', 'p < 10^{-5}', '1x10^-5', '1×10^-5', '1 × 10^-5', '1/100000', '1/100,000', '1 in 100000', '1 in 100,000', 'less than 0.00001', 'p < 1/100000'] },
      hints: [
        'Write the EAT formula in nanoseconds: $EAT = (1 - p) \\cdot 100 + p \\cdot 10{,}000{,}000$.',
        'Set $EAT < 200$ and solve for $p$.',
        'The fault term dominates, so the 100 ns of headroom must cover about $p \\times 10\\,\\text{ms}$.',
      ],
      solution: [
        '$EAT = (1 - p) \\times 100 + p \\times 10{,}000{,}000$ ns',
        '$= 100 + p \\times 9{,}999{,}900$',
        'Set $EAT < 200$:',
        '$100 + p \\times 9{,}999{,}900 < 200$',
        '$p < \\dfrac{100}{9{,}999{,}900} \\approx 1.0 \\times 10^{-5}$',
        'We need fewer than **1 fault per 100,000 accesses** to keep EAT under 200 ns.',
      ],
      rubric: [
        { points: 2, test: 'Sets up the EAT inequality correctly' },
        { points: 2, test: 'Solves for p ≈ 10⁻⁵ (or equivalent)' },
        { points: 1, test: 'Interprets the result: fewer than 1 fault per 100,000 accesses' },
      ],
    },

    // ------------------------------------------------------------ 12
    {
      id: 'explain-thrashing',
      kind: 'explain',
      title: 'Explain: thrashing',
      say: 'Explain it back.',
      prompt: 'What causes thrashing and how does the OS prevent it?',
      points: [
        'Thrashing happens when the working sets of the running processes add up to more than physical memory. Each process holds too few frames for its working set, so every process faults constantly.',
        'The processes all wait on disk I/O, so CPU utilization collapses even as the degree of multiprogramming grows. A classic long-term scheduler that sees the idle CPU and admits more processes makes it worse.',
        'Prevention 1: **working set load control**. Track each process\'s working set; if the sum exceeds the frames available, suspend (swap out) whole processes until the rest fit.',
        'Prevention 2: **page-fault frequency (PFF)**. Give a process more frames when its fault rate is above a threshold and take frames from one whose rate is very low; if no frames can be freed, suspend a process.',
        'Linux has no admission control: `kswapd` reclaims cold pages between its low and high watermarks, an allocation that would push free memory below the min watermark reclaims pages itself (direct reclaim), and when nothing can be freed the OOM killer kills a process.',
      ],
    },
  ],
};
