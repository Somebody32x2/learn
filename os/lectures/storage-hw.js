/**
 * Supplementary lecture · HDDs, SSDs, and disk scheduling.
 * HDD geometry and performance, disk scheduling algorithms,
 * SSD/flash internals, wear leveling.
 * References: OSTEP 37, 44.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5] };

// ---------------------------------------------------------------- lecture

export default {
  id: 'storage-hw',
  title: 'HDDs, SSDs, and disk scheduling',
  goals: [
    'Know HDD geometry: platters, tracks, sectors, cylinders, and the read/write arm',
    'Break down HDD access time into seek, rotational latency, and transfer',
    'Compare disk scheduling algorithms: FCFS, SSTF, SCAN, C-SCAN',
    'Understand SSD/flash internals: pages, blocks, erase-before-write',
    'Explain wear leveling, write amplification, and TRIM',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'hdd-geometry',
      title: 'HDD geometry',
      scene(s) {
        const title = s.text('Hard disk geometry', { x: 480, y: 30, size: 34, color: C.ink, visible: false });

        // Concentric tracks
        const cx = 340; const cy = 320;
        const tracks = [200, 160, 120, 80].map((r, i) =>
          s.circle(cx, cy, r, {
            color: C.blue, fill: 'none', width: 2,
            dash: i === 0 ? false : true, visible: false,
          }),
        );

        const trackLabels = [
          s.text('track 0', { x: cx + 210, y: cy - 10, size: 18, color: C.blue, ...L, visible: false }),
          s.text('track 3', { x: cx + 90, y: cy - 60, size: 18, color: C.blue, ...L, visible: false }),
        ];

        // Sector highlight on outermost track
        const sectorArc = s.rect(cx + 150, cy - 30, 50, 24, {
          color: C.green, radius: 4, fill: FILL.green, visible: false,
        });
        const sectorLbl = s.text('sector', { x: cx + 175, y: cy - 18, size: 16, color: C.green, visible: false });

        // Spindle
        const spindle = s.circle(cx, cy, 10, { color: C.muted, fill: C.muted, visible: false });

        // Arm
        const arm = s.arrow(cx + 10, cy, cx + 195, cy, { color: C.red, width: 3, visible: false });
        const armLbl = s.text('read/write arm', { x: cx + 220, y: cy + 20, size: 20, color: C.red, ...L, visible: false });

        // Cylinder note
        const cylNote = s.text('cylinder = same track\nacross all platters', {
          x: 700, y: 160, size: 22, color: C.muted, width: 240, ...L, visible: false,
        });

        return { title, tracks, trackLabels, sectorArc, sectorLbl, spindle, arm, armLbl, cylNote };
      },
      steps: [
        {
          say: 'This is a supplementary lecture on storage hardware — hard disk drives and solid state drives. Let us start with how an HDD is built. A disk has one or more circular platters that spin at a constant speed. Data lives on concentric rings called tracks.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.spindle.fadeIn();
            for (const t of o.tracks) await t.draw();
            await s.all(...o.trackLabels.map(l => l.fadeIn()));
          },
        },
        {
          say: 'Each track is divided into sectors — the smallest unit the disk can read or write, traditionally 512 bytes. A read/write arm swings in and out to position its head over the correct track. This movement is called a seek.',
          do: async (s, o) => {
            await s.all(o.sectorArc.draw(), o.sectorLbl.fadeIn());
            await s.all(o.arm.draw(), o.armLbl.fadeIn());
          },
        },
        {
          say: 'A cylinder is the set of tracks at the same radius across all platters — the head can read any track in that cylinder without seeking. Understanding this geometry is key to understanding disk performance.',
          do: (s, o) => o.cylNote.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'hdd-time',
      title: 'HDD access time',
      scene(s) {
        const title = s.text('Access time breakdown', { x: 480, y: 30, size: 30, color: C.ink, visible: false });

        const formula = s.text('$T_{access} = T_{seek} + T_{rotation} + T_{transfer}${access time equals seek plus rotation plus transfer}', {
          x: 480, y: 90, size: 26, color: C.blue, visible: false,
        });

        const seekLine = s.text('Seek time  =  8 ms (move arm to track)', {
          x: 100, y: 170, size: 24, color: C.ink, ...L, visible: false,
        });

        const rotLine1 = s.text('Rotation: 7200 RPM → one revolution = 60/7200 = 8.33 ms', {
          x: 100, y: 220, size: 22, color: C.ink, ...L, visible: false,
        });
        const rotLine2 = s.text('Average rotational latency = half a revolution ≈ 4.17 ms', {
          x: 100, y: 255, size: 22, color: C.teal, ...L, visible: false,
        });

        const xferLine = s.text('Transfer: 512 B at 100 MB/s = 0.005 ms', {
          x: 100, y: 310, size: 22, color: C.ink, ...L, visible: false,
        });

        const divider = s.rect(100, 360, 700, 2, { color: C.muted, visible: false });

        const total = s.text('$T_{access} \\approx 8 + 4.17 + 0.005 \\approx 12.2 \\text{ ms}${total access time is approximately 12.2 milliseconds}', {
          x: 480, y: 400, size: 28, color: C.green, visible: false,
        });

        const takeaway = s.text('Seek and rotation dominate — the actual data transfer is negligible!', {
          x: 480, y: 470, size: 24, color: C.red, visible: false,
        });

        return { title, formula, seekLine, rotLine1, rotLine2, xferLine, divider, total, takeaway };
      },
      steps: [
        {
          say: 'Every disk read requires three phases. The arm seeks to the correct track, the platter rotates until the right sector is under the head, and then the data transfers. Let us plug in real numbers.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.formula.fadeIn();
          },
        },
        {
          say: 'Suppose the average seek is 8 milliseconds. The disk spins at 7200 RPM, so one full revolution is 60 divided by 7200, which is 8.33 milliseconds. On average we wait half a revolution — about 4.17 milliseconds.',
          do: async (s, o) => {
            await o.seekLine.fadeIn();
            await o.rotLine1.fadeIn();
            await o.rotLine2.fadeIn();
          },
        },
        {
          say: 'Transferring a single 512-byte sector at 100 megabytes per second takes just 0.005 milliseconds — essentially nothing. Add them up: 8 plus 4.17 plus 0.005 gives about 12.2 milliseconds total.',
          do: async (s, o) => {
            await o.xferLine.fadeIn();
            await o.divider.fadeIn();
            await o.total.fadeIn();
          },
        },
        {
          say: 'The key insight: seek and rotation dominate access time. Transfer time is negligible. This is why sequential I/O is so much faster than random I/O on a hard drive — it avoids repeated seeks.',
          do: (s, o) => o.takeaway.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'disk-scheduling',
      title: 'Disk scheduling',
      scene(s) {
        const title = s.text('Disk scheduling — minimise seek distance', { x: 480, y: 30, size: 28, color: C.ink, visible: false });

        const queueLbl = s.text('Request queue:', { x: 60, y: 90, size: 24, color: C.muted, ...L, visible: false });
        const queue = s.text('98  183  37  122  14  124  65  67', {
          x: 60, y: 125, size: 26, font: 'mono', color: C.blue, ...L, visible: false,
        });
        const headLbl = s.text('Head starts at track 53', { x: 60, y: 170, size: 24, color: C.red, ...L, visible: false });

        // Number line
        const baseline = s.rect(60, 240, 840, 2, { color: C.muted, visible: false });
        const ticks = [0, 50, 100, 150, 199].map(v =>
          s.text(String(v), { x: 60 + (v / 199) * 840, y: 260, size: 16, color: C.muted, visible: false }),
        );

        // Request dots on the number line
        const reqs = [98, 183, 37, 122, 14, 124, 65, 67];
        const dots = reqs.map(v =>
          s.circle(60 + (v / 199) * 840, 240, 6, { color: C.blue, fill: C.blue, visible: false }),
        );
        const headDot = s.circle(60 + (53 / 199) * 840, 240, 8, { color: C.red, fill: C.red, visible: false });

        const note = s.text('Goal: order the requests to minimise\ntotal head movement (seek distance).', {
          x: 480, y: 360, size: 26, color: C.ink, visible: false,
        });

        return { title, queueLbl, queue, headLbl, baseline, ticks, dots, headDot, note };
      },
      steps: [
        {
          say: 'The OS can reorder disk requests to reduce total seek distance. Here is our test queue: eight requests at tracks 98, 183, 37, 122, 14, 124, 65, and 67. The head starts at track 53.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.queueLbl.fadeIn(), o.queue.fadeIn());
            await o.headLbl.fadeIn();
          },
        },
        {
          say: 'Visualise the requests on a number line from track 0 to 199. The red dot is the current head position. Each blue dot is a pending request. How we order the visits determines total seek distance.',
          do: async (s, o) => {
            await o.baseline.fadeIn();
            await s.all(...o.ticks.map(t => t.fadeIn()));
            await s.all(...o.dots.map(d => d.fadeIn()));
            await o.headDot.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'try-seek',
      kind: 'try',
      title: 'FCFS total seek distance',
    say: 'Your turn.',
      prompt: 'Using FCFS (first-come, first-served) scheduling with the queue **98, 183, 37, 122, 14, 124, 65, 67** and the head starting at track **53**, what is the total seek distance?\n\nCompute: |53−98| + |98−183| + |183−37| + |37−122| + |122−14| + |14−124| + |124−65| + |65−67|.',
      answer: { type: 'choice', value: '640' },
      choices: [
        { id: '640', label: '640 tracks', why: 'Correct. 45 + 85 + 146 + 85 + 108 + 110 + 59 + 2 = 640.' },
        { id: '236', label: '236 tracks', why: 'That is the SSTF total, not FCFS. FCFS services requests in arrival order.' },
        { id: '332', label: '332 tracks', why: 'Double-check the arithmetic. Walk through each |from − to| carefully.' },
        { id: '510', label: '510 tracks', why: 'You may have skipped a request or miscounted a difference.' },
      ],
      hint: 'FCFS services requests in the order they arrived. Walk through: |53−98| = 45, |98−183| = 85, …',
      solution: [
        'FCFS visits: 53 → 98 → 183 → 37 → 122 → 14 → 124 → 65 → 67.',
        '|53−98| = 45, |98−183| = 85, |183−37| = 146, |37−122| = 85, |122−14| = 108, |14−124| = 110, |124−65| = 59, |65−67| = 2.',
        'Total = 45 + 85 + 146 + 85 + 108 + 110 + 59 + 2 = **640 tracks**.',
      ],
    },

    /* ── interlude ── */

    // ------------------------------------------------------------ 5
    {
      id: 'sstf',
      title: 'Shortest seek time first',
      scene(s) {
        const title = s.text('SSTF — shortest seek time first', { x: 480, y: 30, size: 28, color: C.ink, visible: false });

        const order = s.text('Visit order: 53 → 65 → 67 → 37 → 14 → 98 → 122 → 124 → 183', {
          x: 480, y: 100, size: 22, font: 'mono', color: C.blue, visible: false,
        });

        const work = s.code(
          '|53-65|  = 12\n|65-67|  =  2\n|67-37|  = 30\n|37-14|  = 23\n|14-98|  = 84\n|98-122| = 24\n|122-124|=  2\n|124-183|= 59\n─────────────\n Total  = 236',
          { lang: 'text', x: 480, y: 310, size: 18, anchor: [0.5, 0.5], visible: false },
        );

        const warn = s.text('⚠ SSTF can starve far-away requests!', {
          x: 480, y: 500, size: 26, color: C.red, visible: false,
        });

        return { title, order, work, warn };
      },
      steps: [
        {
          say: 'SSTF always moves to the closest pending request. Starting at 53, the nearest request is 65, then 67, then 37, then 14, then we jump to 98, 122, 124, and finally 183.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.order.fadeIn();
          },
        },
        {
          say: 'The total seek distance is just 236 tracks — much better than FCFS at 640. But there is a problem: if new requests keep arriving near the head, far-away requests may wait forever. SSTF can starve.',
          do: async (s, o) => {
            await o.work.fadeIn();
            await o.warn.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'scan',
      title: 'SCAN and C-SCAN',
      scene(s) {
        const title = s.text('SCAN (elevator) and C-SCAN', { x: 480, y: 30, size: 28, color: C.ink, visible: false });

        const scanDesc = s.text('SCAN: move toward 0, service requests,\nreverse at the end, then sweep back up.', {
          x: 60, y: 100, size: 22, color: C.ink, ...L, width: 500, visible: false,
        });

        const scanOrder = s.text('53 → 37 → 14 → 0 → 65 → 67 → 98 → 122 → 124 → 183', {
          x: 60, y: 180, size: 20, font: 'mono', color: C.teal, ...L, visible: false,
        });
        const scanTotal = s.text('Total = 53 + 183 = 236 tracks', {
          x: 60, y: 215, size: 22, color: C.teal, ...L, visible: false,
        });

        const cscanDesc = s.text('C-SCAN: service only while moving up.\nJump back to 0 without servicing, then sweep up again.', {
          x: 60, y: 300, size: 22, color: C.purple, ...L, width: 600, visible: false,
        });

        const cscanNote = s.text('C-SCAN gives more uniform wait times\nthan SCAN — no "just missed" penalty.', {
          x: 60, y: 400, size: 22, color: C.muted, ...L, width: 600, visible: false,
        });

        return { title, scanDesc, scanOrder, scanTotal, cscanDesc, cscanNote };
      },
      steps: [
        {
          say: 'SCAN works like an elevator. The head moves in one direction, servicing every request it passes. When it reaches the end, it reverses. If the head starts at 53 moving toward 0, it services 37, then 14, reaches 0, then sweeps back through 65, 67, 98, 122, 124, and 183.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.scanDesc.fadeIn();
            await o.scanOrder.fadeIn();
          },
        },
        {
          say: 'The total seek distance is 53 to get down to 0, then 183 to get up to track 183 — a total of 236 tracks. Same as SSTF for this queue, but SCAN guarantees no starvation.',
          do: (s, o) => o.scanTotal.fadeIn(),
        },
        {
          say: 'C-SCAN is a variant that only services requests in one direction. When it reaches the end, it jumps back to the beginning without servicing, then sweeps again. This gives more uniform wait times — no request suffers the "just missed" penalty.',
          do: async (s, o) => {
            await o.cscanDesc.fadeIn();
            await o.cscanNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'blanks-disk',
      kind: 'blanks',
      title: 'Disk scheduling terms',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about disk scheduling.',
      lines: [
        [{ tex: '\\text{SSTF stands for }\\blank{sstf}\\text{.}',
          blanks: {
            sstf: { answer: { type: 'text', accept: ['shortest seek time first', 'Shortest Seek Time First'] }, width: 10, hint: 'The algorithm that always picks the nearest request.' },
          } }],
        [{ tex: '\\text{SCAN is also called the }\\blank{elev}\\text{ algorithm.}',
          blanks: {
            elev: { answer: { type: 'text', accept: ['elevator', 'Elevator'] }, width: 5, hint: 'Think about how an elevator moves up and down a building.' },
          } }],
        [{ tex: '\\text{C-SCAN services requests in }\\blank{dir}\\text{ direction.}',
          blanks: {
            dir: { answer: { type: 'text', accept: ['one', '1', 'a single'] }, width: 3, hint: 'Unlike SCAN which services in both directions.' },
          } }],
      ],
      solution: [
        'SSTF stands for **Shortest Seek Time First**.',
        'SCAN is also called the **elevator** algorithm — it sweeps back and forth like an elevator.',
        'C-SCAN services requests in **one** direction only, then jumps back to the start.',
      ],
    },

    /* ── interlude ── */

    // ------------------------------------------------------------ 8
    {
      id: 'ssd-basics',
      title: 'SSD and flash basics',
      scene(s) {
        const title = s.text('Flash storage: pages and blocks', { x: 480, y: 30, size: 30, color: C.ink, visible: false });

        // Block = big rectangle with pages inside
        const blockRect = s.rect(130, 100, 700, 200, { color: C.purple, radius: 10, fill: `color-mix(in srgb, ${C.purple} 8%, transparent)`, visible: false });
        const blockLbl = s.text('Block (256 KB)', { x: 480, y: 120, size: 24, color: C.purple, visible: false });

        // Pages inside the block
        const pages = [];
        for (let i = 0; i < 8; i++) {
          const px = 155 + i * 82;
          pages.push({
            rect: s.rect(px, 155, 72, 50, { color: C.blue, radius: 4, fill: FILL.blue, visible: false }),
            lbl: s.text(`pg ${i}`, { x: px + 36, y: 180, size: 16, color: C.blue, visible: false }),
          });
        }
        const pageSizeLbl = s.text('each page = 4 KB', { x: 480, y: 230, size: 20, color: C.muted, visible: false });

        const readSpeed = s.text('Read:  ~25 μs  ⚡', { x: 100, y: 360, size: 26, color: C.green, ...L, visible: false });
        const writeSpeed = s.text('Write: ~250 μs (if page is clean)', { x: 100, y: 400, size: 26, color: C.teal, ...L, visible: false });
        const eraseSpeed = s.text('Erase: ~1–2 ms (entire block!)', { x: 100, y: 440, size: 26, color: C.red, ...L, visible: false });

        const rule = s.text('⚠ You cannot overwrite a page — you must erase the whole block first.', {
          x: 480, y: 530, size: 24, color: C.red, visible: false,
        });

        return { title, blockRect, blockLbl, pages, pageSizeLbl, readSpeed, writeSpeed, eraseSpeed, rule };
      },
      steps: [
        {
          say: 'Now let us look at solid state drives. Flash memory is organised into pages and blocks. A page — typically 4 kilobytes — is the smallest unit you can read or write. Pages are grouped into blocks of around 256 kilobytes.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.blockRect.draw();
            await o.blockLbl.fadeIn();
            for (const p of o.pages) {
              await p.rect.draw();
              await p.lbl.fadeIn();
            }
            await o.pageSizeLbl.fadeIn();
          },
        },
        {
          say: 'Reads are blazing fast — about 25 microseconds per page. Writes are fast too if the page is clean. But erasing is slow: 1 to 2 milliseconds, and you must erase an entire block at once.',
          do: async (s, o) => {
            await o.readSpeed.fadeIn();
            await o.writeSpeed.fadeIn();
            await o.eraseSpeed.fadeIn();
          },
        },
        {
          say: 'Here is the critical constraint: you cannot overwrite a flash page in place. To rewrite data, you must erase the entire block first. This erase-before-write rule shapes everything about SSD firmware.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'ftl',
      title: 'Flash Translation Layer',
      scene(s) {
        const title = s.text('FTL — Flash Translation Layer', { x: 480, y: 30, size: 28, color: C.ink, visible: false });

        // Logical → Physical mapping
        const logHdr = s.text('Logical pages', { x: 170, y: 90, size: 24, color: C.blue, visible: false });
        const physHdr = s.text('Physical pages', { x: 700, y: 90, size: 24, color: C.green, visible: false });

        const logPages = [0, 1, 2, 3].map(i =>
          s.rect(100, 130 + i * 55, 140, 40, { color: C.blue, radius: 6, fill: FILL.blue, visible: false }),
        );
        const logLabels = [0, 1, 2, 3].map(i =>
          s.text(`LPN ${i}`, { x: 170, y: 150 + i * 55, size: 18, color: C.blue, visible: false }),
        );

        const physPages = [0, 1, 2, 3].map(i =>
          s.rect(630, 130 + i * 55, 140, 40, { color: C.green, radius: 6, fill: FILL.green, visible: false }),
        );
        const physLabels = ['PPN 5', 'PPN 1', 'PPN 7', 'PPN 3'].map((lbl, i) =>
          s.text(lbl, { x: 700, y: 150 + i * 55, size: 18, color: C.green, visible: false }),
        );

        const arrows = [0, 1, 2, 3].map(i =>
          s.arrow(240, 150 + i * 55, 630, 150 + i * 55, { color: C.muted, width: 2, dash: true, visible: false }),
        );

        const ftlBox = s.rect(360, 160, 120, 60, { color: C.purple, radius: 8, fill: FILL.purple, visible: false });
        const ftlLbl = s.text('FTL', { x: 420, y: 190, size: 24, color: C.purple, visible: false });

        const waNote = s.text('Write amplification: writing 4 KB of data\nmay require reading + erasing + rewriting 256 KB.', {
          x: 100, y: 400, size: 24, color: C.red, ...L, width: 700, visible: false,
        });

        return { title, logHdr, physHdr, logPages, logLabels, physPages, physLabels, arrows, ftlBox, ftlLbl, waNote };
      },
      steps: [
        {
          say: 'The Flash Translation Layer, or FTL, is firmware inside the SSD that maps logical page numbers to physical page numbers — just like a page table in virtual memory. The OS thinks it is writing to logical page 0, but the FTL redirects that write to any free physical page.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.logHdr.fadeIn(), o.physHdr.fadeIn());
            for (let i = 0; i < 4; i++) {
              await s.all(o.logPages[i].draw(), o.logLabels[i].fadeIn());
              await s.all(o.physPages[i].draw(), o.physLabels[i].fadeIn());
            }
          },
        },
        {
          say: 'The FTL sits between the logical and physical layers, translating every I/O request. Notice the logical and physical page numbers do not match — the FTL remaps freely to avoid erasing.',
          do: async (s, o) => {
            await s.all(o.ftlBox.draw(), o.ftlLbl.fadeIn());
            for (const a of o.arrows) await a.draw();
          },
        },
        {
          say: 'This remapping causes write amplification. If the FTL needs to update one 4-kilobyte page in a block that has other valid data, it must read the whole block, erase it, and rewrite everything. That 4 KB logical write can become 256 KB of physical I/O.',
          do: (s, o) => o.waNote.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'wear-leveling',
      title: 'Wear leveling and TRIM',
      scene(s) {
        const title = s.text('Wear leveling and TRIM', { x: 480, y: 30, size: 30, color: C.ink, visible: false });

        // Blocks with erase counts
        const blockData = [
          { label: 'Block 0', erases: '9 800', color: C.red },
          { label: 'Block 1', erases: '2 100', color: C.green },
          { label: 'Block 2', erases: '9 500', color: C.red },
          { label: 'Block 3', erases: '1 800', color: C.green },
          { label: 'Block 4', erases: '5 000', color: C.yellow },
        ];

        const blocks = blockData.map((b, i) => ({
          rect: s.rect(80 + i * 170, 110, 150, 70, { color: b.color, radius: 8, fill: `color-mix(in srgb, ${b.color} 14%, transparent)`, visible: false }),
          lbl: s.text(b.label, { x: 155 + i * 170, y: 130, size: 18, color: b.color, visible: false }),
          cnt: s.text(b.erases, { x: 155 + i * 170, y: 158, size: 16, font: 'mono', color: C.muted, visible: false }),
        }));

        const lifeNote = s.text('Flash cells wear out: ~10K–100K erases per cell', {
          x: 480, y: 220, size: 24, color: C.red, visible: false,
        });

        const wlDesc = s.text('Wear leveling spreads erases evenly across all blocks,\npreventing hot blocks from dying prematurely.', {
          x: 100, y: 290, size: 24, color: C.teal, ...L, width: 750, visible: false,
        });

        const trimHdr = s.text('TRIM', { x: 100, y: 390, size: 28, color: C.purple, ...L, visible: false });
        const trimDesc = s.text('OS tells the SSD which logical blocks are free (deleted).\nThe FTL can then erase those physical blocks proactively,\nso clean pages are ready for future writes.', {
          x: 100, y: 440, size: 22, color: C.muted, ...L, width: 750, visible: false,
        });

        return { title, blocks, lifeNote, wlDesc, trimHdr, trimDesc };
      },
      steps: [
        {
          say: 'Flash cells have a limited lifespan — each cell can only endure about 10 thousand to 100 thousand erase cycles before it fails. If the FTL always erases the same blocks, those blocks die first.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (const b of o.blocks) {
              await b.rect.draw();
              await s.all(b.lbl.fadeIn(), b.cnt.fadeIn());
            }
            await o.lifeNote.fadeIn();
          },
        },
        {
          say: 'Wear leveling solves this by spreading erases evenly. The FTL moves cold data out of lightly-used blocks so those blocks take some erase cycles too. This keeps all blocks aging at roughly the same rate.',
          do: (s, o) => o.wlDesc.fadeIn(),
        },
        {
          say: 'TRIM is a command the OS sends to tell the SSD which logical blocks are free — for example, after a file is deleted. Without TRIM, the SSD does not know the data is garbage and wastes time copying it during garbage collection.',
          do: async (s, o) => {
            await o.trimHdr.fadeIn();
            await o.trimDesc.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'try-ssd',
      kind: 'try',
      title: 'Why no in-place overwrite?',
    say: 'Your turn.',
      prompt: 'Why can\'t you overwrite a flash page in place? What must happen instead?',
      answer: { type: 'choice', value: 'erase' },
      choices: [
        { id: 'erase', label: 'Flash can only flip bits one way (1→0). To write new data, you must erase the entire block first (all bits back to 1), then write.', why: 'Correct. Flash writes can only clear bits; erasing resets the whole block.' },
        { id: 'slow', label: 'In-place overwrites are possible but too slow', why: 'No — the hardware physically cannot overwrite without erasing. It is not a performance choice.' },
        { id: 'wear', label: 'In-place overwriting would cause too much wear', why: 'Wear is a concern, but the real reason is a physical limitation: you cannot change a 0 bit back to 1 without erasing the block.' },
        { id: 'ftl', label: 'The FTL forbids it for mapping consistency', why: 'The FTL works around the limitation, but the root cause is the physics of flash cells.' },
      ],
      hint: 'Think about how flash memory programs bits: writing sets bits to 0. How do you get them back to 1?',
      solution: [
        'Flash memory can only change bits from 1 to 0 during a write (programming).',
        'To change any 0 back to 1, you must **erase the entire block**, which resets all bits to 1.',
        'So to overwrite a page, the SSD must: (1) copy valid pages elsewhere, (2) erase the block, (3) write the new data. The FTL hides this complexity.',
      ],
    },

    /* ── interlude ── */

    // ------------------------------------------------------------ 12
    { id: 'workout-disk', kind: 'workout', title: 'Compute SSTF and SCAN seek distances',
    say: 'Work it out.',
      prompt: 'A disk has 200 tracks (0–199). The request queue is **176, 79, 34, 60, 92, 11, 41, 114** and the head starts at track **50**, initially moving toward 0.\n\n1. Compute the total seek distance under **SSTF**.\n2. Compute the total seek distance under **SCAN** (the head moves toward 0, reverses at 0, then sweeps to 199).',
      answer: { type: 'proof' },
      hints: [
        'For SSTF, always pick the closest unvisited request to the current head position.',
        'For SCAN moving toward 0: service 41, 34, 11, reach 0, reverse, then service 60, 79, 92, 114, 176.',
        'SCAN total = distance to 0 from 50, plus distance from 0 to 176.',
      ],
      solution: [
        '**SSTF**: 50 → 41 (9) → 34 (7) → 11 (23) → 60 (49) → 79 (19) → 92 (13) → 114 (22) → 176 (62) = **204 tracks**.',
        '**SCAN** (toward 0 first): 50 → 41 → 34 → 11 → 0 (reverse) → 60 → 79 → 92 → 114 → 176.',
        'Total = 50 (down to 0) + 176 (up to 176) = **226 tracks**.',
      ],
      rubric: ['Correctly computes SSTF order and total seek distance (204)', 'Correctly computes SCAN order and total seek distance (226)', 'Shows step-by-step calculation, not just the final number'],
    },

    // ------------------------------------------------------------ 13
    { id: 'explain-storage', kind: 'explain', title: 'HDD vs SSD tradeoffs',
    say: 'Explain it back.',
      prompt: 'Compare HDDs and SSDs across four dimensions: capacity per dollar, random I/O speed, sequential throughput, and durability. When would you choose each?',
      points: [
        '**Capacity per dollar**: HDDs win. A 4 TB HDD costs roughly the same as a 1 TB SSD. For bulk storage and backups, HDDs are still dominant.',
        '**Random I/O**: SSDs are orders of magnitude faster. An SSD random read takes ~25 μs vs ~12 ms for an HDD — a 500× difference. This is why databases and OS boot drives use SSDs.',
        '**Sequential throughput**: SSDs are faster (500 MB/s SATA, 7+ GB/s NVMe) vs HDDs (~200 MB/s), but the gap is smaller than for random I/O.',
        '**Durability**: HDDs have moving parts that can fail from shock or vibration. SSDs have no moving parts but flash cells wear out with writes. For write-heavy workloads, enterprise SSDs with higher endurance ratings are needed.',
        'In practice: SSDs for OS, databases, and working sets; HDDs for cold storage, backups, and archives.',
      ],
    },
  ],
};
