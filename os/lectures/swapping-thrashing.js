/**
 * Supplementary lecture · Swapping and thrashing (OSTEP 21–23).
 * Swap space, page-fault handling, working sets, thrashing, resident set model.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

const L = { anchor: [0, 0.5] };

export default {
  id: 'swapping-thrashing',
  title: 'Swapping and thrashing',
  goals: [
    'Understand swap space as an overflow area on disk for physical memory',
    'Trace the full page-fault handling path (6 steps)',
    'Compute effective access time given a page-fault rate',
    'Define the working set model and the parameter Δ',
    'Explain thrashing and the resident set model that prevents it',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'swap-concept',
      title: 'Swap space',
      scene(s) {
        const ramBox = s.rect(100, 100, 300, 200, { color: C.blue, radius: 8, fill: `color-mix(in srgb, ${C.blue} 12%, transparent)`, visible: false });
        const ramLbl = s.text('Physical RAM', { x: 250, y: 130, size: 28, color: C.blue, visible: false });
        const frames = [];
        for (let i = 0; i < 4; i++) {
          const fx = 120 + i * 65;
          const rect = s.rect(fx, 180, 55, 50, { color: C.blue, radius: 4, fill: `color-mix(in srgb, ${C.blue} 30%, transparent)`, visible: false });
          const lbl = s.text(`P${i}`, { x: fx + 27, y: 205, size: 20, color: C.blue, visible: false });
          frames.push({ rect, lbl });
        }

        const diskBox = s.rect(540, 100, 320, 200, { color: C.orange, radius: 8, fill: `color-mix(in srgb, ${C.orange} 12%, transparent)`, visible: false });
        const diskLbl = s.text('Swap partition (disk)', { x: 700, y: 130, size: 28, color: C.orange, visible: false });
        const slots = [];
        for (let i = 0; i < 4; i++) {
          const sx = 560 + i * 70;
          const rect = s.rect(sx, 180, 55, 50, { color: C.orange, radius: 4, fill: `color-mix(in srgb, ${C.orange} 30%, transparent)`, visible: false });
          const lbl = s.text(`P${i + 4}`, { x: sx + 27, y: 205, size: 20, color: C.orange, visible: false });
          slots.push({ rect, lbl });
        }

        const arrow = s.arrow(410, 200, 530, 200, { color: C.muted, visible: false });
        const arrowLbl = s.text('evict / swap in', { x: 470, y: 260, size: 18, color: C.muted, visible: false });

        const title = s.text('Swap space', { x: 480, y: 30, size: 36, color: C.ink, visible: false });
        const note = s.text('Pages not in RAM can reside on the swap partition', { x: 480, y: 560, size: 22, color: C.muted, visible: false });

        return { ramBox, ramLbl, frames, diskBox, diskLbl, slots, arrow, arrowLbl, title, note };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule. Today we look at swapping and thrashing — what happens when physical memory runs out.',
          do: async (s, o) => { await o.title.fadeIn(); },
        },
        {
          say: 'Physical RAM has a fixed number of frames. When every frame is occupied, the OS needs somewhere else to put pages that are not actively in use.',
          do: async (s, o) => {
            await o.ramBox.draw();
            await o.ramLbl.fadeIn();
            for (const f of o.frames) { await f.rect.draw(); await f.lbl.fadeIn(); }
          },
        },
        {
          say: 'That somewhere is the swap partition — a dedicated area on disk. Pages evicted from RAM are written to swap; they can be read back when needed.',
          do: async (s, o) => {
            await o.diskBox.draw();
            await o.diskLbl.fadeIn();
            for (const sl of o.slots) { await sl.rect.draw(); await sl.lbl.fadeIn(); }
            await o.arrow.draw();
            await o.arrowLbl.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'page-fault-flow',
      title: 'Page-fault handling path',
      scene(s) {
        const title = s.text('Page-fault handling (6 steps)', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        const steps = [
          { n: '①', desc: 'CPU accesses a virtual address', color: C.red },
          { n: '②', desc: 'Page table: present bit = 0 → fault', color: C.red },
          { n: '③', desc: 'OS finds a free frame (evict if needed)', color: C.blue },
          { n: '④', desc: 'Read page from disk into frame', color: C.orange },
          { n: '⑤', desc: 'Update page table entry (present = 1)', color: C.green },
          { n: '⑥', desc: 'Restart the faulting instruction', color: C.green },
        ];

        const rows = steps.map((st, i) => {
          const y = 80 + i * 80;
          const num = s.text(st.n, { x: 60, y: y + 20, size: 32, color: st.color, visible: false });
          const desc = s.text(st.desc, { x: 110, y: y + 20, size: 26, color: C.ink, ...L, visible: false });
          const line = i < 5 ? s.arrow(60, y + 48, 60, y + 72, { color: C.muted, visible: false }) : null;
          return { num, desc, line };
        });

        return { title, rows };
      },
      steps: [
        {
          say: 'When a process touches a page that is not in RAM, the hardware raises a page fault. Let us trace the six steps the OS takes to handle it.',
          do: async (s, o) => { await o.title.fadeIn(); },
        },
        {
          say: 'First, the CPU accesses a virtual address. The MMU checks the page table and finds present bit equals zero — the page is on disk, not in a frame. This triggers a page fault trap.',
          do: async (s, o) => {
            for (let i = 0; i < 2; i++) {
              await o.rows[i].num.fadeIn();
              await o.rows[i].desc.fadeIn();
              if (o.rows[i].line) await o.rows[i].line.draw();
            }
          },
        },
        {
          say: 'The OS fault handler finds a free frame. If none is available, it must evict a page using the replacement algorithm — writing it to swap if dirty. Then it issues a disk read to bring the faulted page into the free frame.',
          do: async (s, o) => {
            for (let i = 2; i < 4; i++) {
              await o.rows[i].num.fadeIn();
              await o.rows[i].desc.fadeIn();
              if (o.rows[i].line) await o.rows[i].line.draw();
            }
          },
        },
        {
          say: 'Once the page is loaded, the OS updates the page table entry — sets the present bit to 1 and records the frame number. Finally, the CPU restarts the faulting instruction. This time the access succeeds.',
          do: async (s, o) => {
            for (let i = 4; i < 6; i++) {
              await o.rows[i].num.fadeIn();
              await o.rows[i].desc.fadeIn();
              if (o.rows[i].line) await o.rows[i].line.draw();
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
        const title = s.text('Effective access time (EAT)', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        const formula = s.text('$EAT = (1 - p) \\times t_m + p \\times (t_{\\text{fault}} + t_{\\text{disk}} + t_{\\text{restart}})$', { x: 480, y: 100, size: 28, color: C.blue, visible: false });

        const params = s.text(
          '$t_m = 100\\,\\text{ns},\\quad t_{\\text{fault}} = 0.5\\,\\text{ms},\\quad t_{\\text{disk}} = 9\\,\\text{ms},\\quad t_{\\text{restart}} = 0.5\\,\\text{ms}$',
          { x: 480, y: 170, size: 22, color: C.muted, visible: false },
        );

        const pVal = s.text('$p = 0.001$  (one fault per 1000 accesses)', { x: 480, y: 220, size: 24, color: C.orange, visible: false });

        const calc1 = s.text('$EAT = 0.999 \\times 100\\,\\text{ns} + 0.001 \\times 10\\,\\text{ms}$', { x: 480, y: 310, size: 26, color: C.ink, visible: false });
        const calc2 = s.text('$= 99.9\\,\\text{ns} + 10{,}000\\,\\text{ns}$', { x: 480, y: 360, size: 26, color: C.ink, visible: false });
        const calc3 = s.text('$= 10{,}099.9\\,\\text{ns} \\approx 10.1\\,\\mu\\text{s}$', { x: 480, y: 410, size: 28, color: C.red, visible: false });

        const note = s.text('A tiny fault rate slows access by 100×!', { x: 480, y: 490, size: 24, color: C.red, visible: false });

        return { title, formula, params, pVal, calc1, calc2, calc3, note };
      },
      steps: [
        {
          say: 'How much does paging cost on average? We define the effective access time, or EAT. With page-fault rate p, each access costs memory time most of the time, but with probability p we pay the full fault penalty.',
          do: async (s, o) => { await o.title.fadeIn(); await o.formula.fadeIn(); },
        },
        {
          say: 'Let us plug in realistic numbers. Memory access is 100 nanoseconds. The fault overhead — trap, finding a frame, restart — adds about 1 millisecond total. The disk read is 9 milliseconds. So the total fault cost is 10 milliseconds.',
          do: async (s, o) => { await o.params.fadeIn(); await o.pVal.fadeIn(); },
        },
        {
          say: 'With p equals 0.001 — one fault per thousand accesses — we get 0.999 times 100 nanoseconds plus 0.001 times 10 milliseconds. That is 99.9 nanoseconds plus 10,000 nanoseconds, giving roughly 10.1 microseconds. A tiny fault rate already slows things down by a factor of 100.',
          do: async (s, o) => {
            await o.calc1.fadeIn();
            await o.calc2.fadeIn();
            await o.calc3.fadeIn();
            await o.note.fadeIn();
          },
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
        { id: 'A', label: '200.004 μs', why: 'Check your arithmetic — the no-fault term is about 200 ns, not 200 μs.' },
        { id: 'B', label: '4.2 μs', why: 'Correct. EAT = 0.9995 × 200 ns + 0.0005 × 8 ms = 199.9 ns + 4000 ns = 4199.9 ns ≈ 4.2 μs.' },
        { id: 'C', label: '8.2 μs', why: 'You may have used p = 0.001 instead of 0.0005.' },
        { id: 'D', label: '200 ns', why: 'That ignores the fault penalty entirely.' },
      ],
      hint: 'EAT = (1 − p) × memory_time + p × fault_time. Convert 8 ms to nanoseconds before adding.',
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
        const title = s.text('Working set model', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        const def = s.text('$W(t, \\Delta)$ = pages referenced in the interval $[t - \\Delta,\\; t]$', { x: 480, y: 90, size: 26, color: C.blue, visible: false });

        // Timeline with page references
        const timeline = s.arrow(60, 200, 900, 200, { color: C.muted, visible: false });
        const tLbl = s.text('time →', { x: 910, y: 200, size: 18, color: C.muted, ...L, visible: false });

        const refs = [1, 2, 3, 2, 1, 4, 5, 4, 5, 3];
        const refNodes = refs.map((p, i) => {
          const x = 100 + i * 80;
          return s.text(`${p}`, { x, y: 180, size: 22, color: C.ink, visible: false });
        });

        // Window bracket
        const winStart = 100 + 6 * 80;
        const winEnd = 100 + 9 * 80;
        const bracket = s.rect(winStart - 10, 165, winEnd - winStart + 20, 50, { color: C.green, radius: 6, fill: `color-mix(in srgb, ${C.green} 15%, transparent)`, visible: false });
        const deltaLbl = s.text('Δ = 4', { x: (winStart + winEnd) / 2, y: 240, size: 22, color: C.green, visible: false });
        const wsResult = s.text('$W = \\{3, 4, 5\\}$  — 3 pages', { x: 480, y: 310, size: 28, color: C.green, visible: false });

        const insight = s.text('If we give this process ≥ 3 frames, its working set fits → few faults', { x: 480, y: 400, size: 24, color: C.purple, visible: false });

        return { title, def, timeline, tLbl, refNodes, bracket, deltaLbl, wsResult, insight };
      },
      steps: [
        {
          say: 'The working set model gives us a way to decide how many frames a process actually needs. The working set W of t comma delta is the set of distinct pages referenced in the last delta time units.',
          do: async (s, o) => { await o.title.fadeIn(); await o.def.fadeIn(); },
        },
        {
          say: 'Here is a reference string. Each number is a page the process accessed over time.',
          do: async (s, o) => {
            await o.timeline.draw();
            await o.tLbl.fadeIn();
            for (const n of o.refNodes) await n.fadeIn();
          },
        },
        {
          say: 'If we set delta to 4 and look at the last four references — pages 4, 5, 4, 5, 3 — the distinct pages are 3, 4, and 5. The working set size is 3. If the process has at least 3 frames, its working set fits and page faults stay low.',
          do: async (s, o) => {
            await o.bracket.draw();
            await o.deltaLbl.fadeIn();
            await o.wsResult.fadeIn();
            await o.insight.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'thrashing',
      title: 'Thrashing',
      scene(s) {
        const title = s.text('Thrashing', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        // CPU utilization vs degree of multiprogramming graph
        const axisX = s.arrow(80, 480, 880, 480, { color: C.muted, visible: false });
        const axisY = s.arrow(80, 480, 80, 60, { color: C.muted, visible: false });
        const lblX = s.text('Degree of multiprogramming →', { x: 480, y: 520, size: 20, color: C.muted, visible: false });
        const lblY = s.text('CPU utilization', { x: 30, y: 270, size: 20, color: C.muted, anchor: [0.5, 0.5], visible: false });

        // Rising part of curve
        const rise = s.path('M 100 460 C 200 400, 350 180, 480 140', { color: C.blue, width: 4, visible: false });
        // Cliff
        const cliff = s.path('M 480 140 C 530 150, 600 300, 700 440 L 850 470', { color: C.red, width: 4, visible: false });

        const peakLbl = s.text('optimal', { x: 480, y: 115, size: 20, color: C.green, visible: false });
        const thrashLbl = s.text('thrashing!', { x: 720, y: 380, size: 28, color: C.red, visible: false });

        const explanation = s.text('Too many processes → each has too few frames → constant page faults → disk saturated', { x: 480, y: 560, size: 20, color: C.red, visible: false });

        return { title, axisX, axisY, lblX, lblY, rise, cliff, peakLbl, thrashLbl, explanation };
      },
      steps: [
        {
          say: 'Thrashing is the nightmare scenario. It happens when the system admits too many processes relative to available memory. Let us draw the classic utilization curve.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.axisX.draw();
            await o.axisY.draw();
            await o.lblX.fadeIn();
            await o.lblY.fadeIn();
          },
        },
        {
          say: 'As we add more processes, CPU utilization rises — there is always something ready to run. At the optimal point, most working sets fit in memory and utilization is high.',
          do: async (s, o) => {
            await o.rise.draw();
            await o.peakLbl.fadeIn();
          },
        },
        {
          say: 'But past the peak, each process gets too few frames. Every process starts faulting heavily, waiting on disk I/O. The CPU sits idle while the disk is saturated. Utilization drops sharply — this is thrashing.',
          do: async (s, o) => {
            await o.cliff.draw();
            await o.thrashLbl.fadeIn();
            await o.explanation.fadeIn();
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
            where: { answer: { type: 'text', accept: ['disk', 'a disk partition', 'the disk', 'secondary storage', 'swap partition'] }, width: 5, hint: 'Where is swap space physically located?' },
          } }],
        [{ tex: '\\text{If a page\'s present bit is 0, it may be on }\\blank{loc}\\text{.}',
          blanks: {
            loc: { answer: { type: 'text', accept: ['disk', 'swap', 'swap space', 'the swap partition', 'secondary storage'] }, width: 5, hint: 'Where do evicted pages go?' },
          } }],
        [{ tex: '\\text{The working set is the pages accessed in the last }\\blank{window}\\text{ time units.}',
          blanks: {
            window: { answer: { type: 'text', accept: ['Δ', 'delta', 'Δ (delta)', 'Delta'] }, width: 3, hint: 'What Greek letter names the window size?' },
          } }],
      ],
      solution: [
        'Swap space resides on **disk** (typically a dedicated partition or swap file).',
        'If a page\'s present bit is 0, it may be on **swap** (disk).',
        'The working set is the pages accessed in the last **Δ** (delta) time units.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'resident-set',
      title: 'Resident set size',
      scene(s) {
        const title = s.text('Resident set size', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        const procNames = ['P1', 'P2', 'P3'];
        const wsizes = [25, 40, 20];
        const allocated = [20, 45, 35];
        const totalFrames = 100;

        const hdr = s.text(`Total frames: ${totalFrames}`, { x: 480, y: 80, size: 24, color: C.muted, visible: false });

        const rows = procNames.map((name, i) => {
          const y = 150 + i * 100;
          const lbl = s.text(name, { x: 80, y: y + 20, size: 28, color: C.blue, ...L, visible: false });
          const ws = s.text(`WS = ${wsizes[i]}`, { x: 240, y: y + 20, size: 24, color: C.green, ...L, visible: false });
          const alloc = s.text(`Frames = ${allocated[i]}`, { x: 460, y: y + 20, size: 24, color: allocated[i] < wsizes[i] ? C.red : C.blue, ...L, visible: false });
          const status = allocated[i] < wsizes[i]
            ? s.text('too few → faults!', { x: 700, y: y + 20, size: 22, color: C.red, ...L, visible: false })
            : s.text('OK', { x: 700, y: y + 20, size: 22, color: C.green, ...L, visible: false });
          return { lbl, ws, alloc, status };
        });

        const insight = s.text('The OS must balance frame allocation so each process can hold its working set', { x: 480, y: 500, size: 22, color: C.purple, visible: false });

        return { title, hdr, rows, insight };
      },
      steps: [
        {
          say: 'The resident set is the set of pages a process currently has in physical memory. The OS decides how many frames to allocate to each process — this is the resident set size.',
          do: async (s, o) => { await o.title.fadeIn(); await o.hdr.fadeIn(); },
        },
        {
          say: 'Here, P1 needs a working set of 25 pages but has only 20 frames — it will fault frequently. P2 has 45 frames for a working set of 40, so it is comfortable. P3 has 35 frames for a working set of 20 — that is generous.',
          do: async (s, o) => {
            for (const r of o.rows) {
              await r.lbl.fadeIn();
              await r.ws.fadeIn();
              await r.alloc.fadeIn();
              await r.status.fadeIn();
            }
          },
        },
        {
          say: 'The OS must balance allocations across all processes. Give too few frames to a process and it thrashes. Give too many, and other processes starve. The goal is to give each process at least its working set size.',
          do: async (s, o) => { await o.insight.fadeIn(); },
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'page-daemon',
      title: 'The page daemon (kswapd)',
      scene(s) {
        const title = s.text('Page daemon: kswapd', { x: 480, y: 20, size: 34, color: C.ink, visible: false });

        // Memory bar
        const barW = 700;
        const barX = 130;
        const barY = 140;
        const bar = s.rect(barX, barY, barW, 60, { color: C.muted, radius: 8, fill: `color-mix(in srgb, ${C.muted} 10%, transparent)`, visible: false });
        const barLbl = s.text('Physical memory', { x: 480, y: barY + 30, size: 22, color: C.muted, visible: false });

        // Watermark lines
        const lowPct = 0.15;
        const highPct = 0.30;
        const lowX = barX + barW * (1 - lowPct);
        const highX = barX + barW * (1 - highPct);

        const lowLine = s.line(lowX, barY - 10, lowX, barY + 70, { color: C.red, width: 3, visible: false });
        const lowLbl = s.text('low watermark', { x: lowX, y: barY + 90, size: 18, color: C.red, visible: false });
        const highLine = s.line(highX, barY - 10, highX, barY + 70, { color: C.green, width: 3, visible: false });
        const highLbl = s.text('high watermark', { x: highX, y: barY - 25, size: 18, color: C.green, visible: false });

        // Used portion
        const usedW = barW * 0.9;
        const usedBar = s.rect(barX, barY, usedW, 60, { color: C.orange, radius: 8, fill: `color-mix(in srgb, ${C.orange} 35%, transparent)`, visible: false });
        const usedLbl = s.text('used', { x: barX + usedW / 2, y: barY + 30, size: 20, color: C.orange, visible: false });

        // kswapd box
        const ksBox = s.rect(300, 320, 360, 80, { color: C.blue, radius: 10, fill: `color-mix(in srgb, ${C.blue} 12%, transparent)`, visible: false });
        const ksLbl = s.text('kswapd wakes up!', { x: 480, y: 345, size: 26, color: C.blue, visible: false });
        const ksDesc = s.text('Evicts pages until free memory ≥ high watermark', { x: 480, y: 375, size: 20, color: C.blue, visible: false });

        const flow = s.text('Free drops below low → kswapd runs → reclaims until free ≥ high → sleeps', { x: 480, y: 470, size: 22, color: C.purple, visible: false });

        return { title, bar, barLbl, lowLine, lowLbl, highLine, highLbl, usedBar, usedLbl, ksBox, ksLbl, ksDesc, flow };
      },
      steps: [
        {
          say: 'Linux does not wait until memory is completely exhausted. A kernel thread called `kswapd`{k-swap-d} runs in the background to keep a pool of free frames available.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.bar.draw();
            await o.barLbl.fadeIn();
          },
        },
        {
          say: 'The kernel defines two watermarks. When free memory drops below the low watermark, `kswapd`{k-swap-d} wakes up and starts evicting pages. It keeps going until free memory rises above the high watermark, then goes back to sleep.',
          do: async (s, o) => {
            await o.lowLine.draw();
            await o.lowLbl.fadeIn();
            await o.highLine.draw();
            await o.highLbl.fadeIn();
          },
        },
        {
          say: 'Here, 90 percent of memory is used. Free memory has fallen below the low watermark, so `kswapd`{k-swap-d} wakes. It scans for pages to evict — using the replacement policy — until free memory reaches the high watermark again.',
          do: async (s, o) => {
            await o.usedBar.draw();
            await o.usedLbl.fadeIn();
            await o.ksBox.draw();
            await o.ksLbl.fadeIn();
            await o.ksDesc.fadeIn();
            await o.flow.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'try-thrashing',
      kind: 'try',
      title: 'Thrashing scenario',
      say: 'Your turn.',
      prompt: '4 processes each have a working set of 30 pages. The system has 100 physical frames total. What happens?',
      answer: { type: 'choice', value: 'T' },
      choices: [
        { id: 'F', label: 'Everything is fine — 100 frames is plenty', why: 'The total working set demand is 4 × 30 = 120, which exceeds 100 frames.' },
        { id: 'T', label: 'Thrashing — total demand (120) exceeds supply (100)', why: 'Correct. 4 × 30 = 120 > 100. At least one process cannot hold its working set, causing heavy faulting.' },
        { id: 'S', label: 'Only one process thrashes', why: 'The deficit is 20 frames. With equal allocation (25 each), every process is 5 frames short — all four thrash.' },
        { id: 'W', label: 'The OS suspends all 4 processes', why: 'The OS might suspend one or two to free frames, not all four. The key point is thrashing occurs.' },
      ],
      hint: 'Add up the working set sizes. Compare to available frames.',
      solution: [
        'Total working set demand = 4 × 30 = 120 pages.',
        'Available frames = 100.',
        'Demand exceeds supply by 20 frames. No allocation can satisfy all working sets simultaneously.',
        'The system **thrashes**: processes constantly fault, swapping pages in and out, and CPU utilization drops.',
        'The OS could mitigate by suspending one process, freeing 25 frames so the remaining three can each have ≈33.',
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'workout-eat',
      kind: 'workout',
      title: 'Work it out: fault rate bound',
      say: 'Work it out.',
      prompt: 'Memory access time is 100 ns and the full page-fault service time is 10 ms. How low must the page-fault rate $p$ be to keep the effective access time under 200 ns?',
      answer: { type: 'text', accept: ['p < 0.00001', '0.00001', '10^-5', '1e-5', '1/100000', 'less than 0.00001'] },
      hints: [
        'Write the EAT formula: EAT = (1 − p) × 100 + p × 10,000,000 (all in ns).',
        'Set EAT < 200 and solve for p.',
        'The fault term dominates, so 100 ns of budget headroom must cover p × 10 ms.',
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
        'Thrashing happens when the total working set demand of all running processes exceeds available physical memory. Each process gets too few frames to hold its working set, so every process faults constantly.',
        'The CPU sits idle waiting for disk I/O, so utilization drops even as the degree of multiprogramming increases. The scheduler may admit even more processes (seeing low CPU use), making things worse.',
        'Prevention strategy 1: **working set monitoring**. Track each process\'s working set size. If the sum exceeds available frames, suspend (swap out) one or more processes — reducing the degree of multiprogramming until working sets fit.',
        'Prevention strategy 2: **page fault frequency (PFF)**. Monitor each process\'s fault rate. If it exceeds a threshold, give it more frames. If another process\'s rate is very low, reclaim some of its frames. If no frames can be freed, suspend a process.',
        'Linux uses `kswapd` with watermarks for proactive reclamation and the OOM killer as a last resort when no pages can be freed.',
      ],
    },
  ],
};
