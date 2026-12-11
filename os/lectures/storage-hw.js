/**
 * Supplementary lecture · HDDs, SSDs, and disk scheduling.
 * HDD geometry and performance, disk scheduling algorithms,
 * SSD/flash internals, wear leveling.
 * References: OSTEP 37, 44.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data

const QUEUE = [98, 183, 37, 122, 14, 124, 65, 67]; // pending requests, in arrival order
const HEAD = 53; // starting head position
const MAX_TRACK = 199; // tracks 0–199

/** SSTF: always the nearest pending request next (ties: the earlier arrival). */
function sstfOrder(head, reqs) {
  const left = [...reqs];
  const out = [];
  let h = head;
  while (left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (Math.abs(left[i] - h) < Math.abs(left[best] - h)) best = i;
    h = left.splice(best, 1)[0];
    out.push(h);
  }
  return out;
}

/** SCAN heading toward 0: everything below the head (descending), the end at 0, then everything above. */
const scanDownOrder = (head, reqs) => [
  ...reqs.filter((r) => r <= head).sort((a, b) => b - a),
  0,
  ...reqs.filter((r) => r > head).sort((a, b) => a - b),
];

/** C-SCAN heading up: everything above the head, the top end, a jump back to 0, then everything below. */
const cscanUpOrder = (head, reqs, max) => [
  ...reqs.filter((r) => r >= head).sort((a, b) => a - b),
  max,
  0,
  ...reqs.filter((r) => r < head).sort((a, b) => a - b),
];

const hops = (head, order) => order.map((t, i) => Math.abs(t - (i ? order[i - 1] : head)));
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

const SSTF = sstfOrder(HEAD, QUEUE);
const SCAN = scanDownOrder(HEAD, QUEUE);
const CSCAN = cscanUpOrder(HEAD, QUEUE, MAX_TRACK);
const SSTF_HOPS = hops(HEAD, SSTF);
const SCAN_TOTAL = sum(hops(HEAD, SCAN));
const CSCAN_HOPS = hops(HEAD, CSCAN);
const CSCAN_TOP = CSCAN.indexOf(MAX_TRACK); // the jump goes from CSCAN[CSCAN_TOP] to CSCAN[CSCAN_TOP + 1]
const CSCAN_UP1 = sum(CSCAN_HOPS.slice(0, CSCAN_TOP + 1));
const CSCAN_BACK = CSCAN_HOPS[CSCAN_TOP + 1];
const CSCAN_UP2 = sum(CSCAN_HOPS.slice(CSCAN_TOP + 2));

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5] };
const R = { anchor: [1, 0.5] };

// Track number line shared by the scheduling beats: tracks 0–199 across x 80–880.
const AXIS_Y = 130;
const X = (t) => 80 + (t / MAX_TRACK) * 800;

function diskAxis(s, visible) {
  return {
    axis: s.line(X(0), AXIS_Y, X(MAX_TRACK), AXIS_Y, { color: C.muted, width: 2, visible }),
    ticks: [0, 50, 100, 150, MAX_TRACK].map((v) => s.text(String(v), { x: X(v), y: AXIS_Y - 32, size: 28, color: C.muted, visible })),
    dots: QUEUE.map((v) => s.circle(X(v), AXIS_Y, 7, { color: C.blue, fill: C.blue, visible })),
    head: s.circle(X(HEAD), AXIS_Y, 9, { color: C.red, fill: C.red, visible }),
  };
}

const ROW0 = AXIS_Y + 35; // first row of a route chart (the head's start)

/** A route chart: stop k sits at (X(track), ROW0 + (first + k) * dy); one path, drawn along its length. */
function route(s, stops, { first = 0, dy, color, dash }) {
  const d = stops.map((t, k) => `${k ? 'L' : 'M'} ${X(t)} ${ROW0 + (first + k) * dy}`).join(' ');
  return s.path(d, { color, width: 3, dash, visible: false });
}

/** Small dots on the stops that service a request. */
const stopDots = (s, stops, { first = 0, dy, color }) =>
  stops.flatMap((t, k) => (QUEUE.includes(t) ? [s.dot(X(t), ROW0 + (first + k) * dy, { r: 6, color, visible: false })] : []));

const orderText = (stops) => stops.join(' → ');

// Flash translation layer picture: 4 logical pages, 6 physical pages in two erase blocks of 3.
const FTL_MAP = [3, 0, 4, 1]; // LPN i → PPN FTL_MAP[i]
const FTL_FREE = [2, 5];
const PHYS_Y = (j) => 112 + j * 62 + (j >= 3 ? 20 : 0);
const LOG_Y = (i) => 140 + i * 100;
const PAGE_H = 56;

// Wear leveling bars: erase counts per block, drawn up from a baseline.
const ERASES = [9800, 2100, 9500, 1800, 5000];
const ERASE_LIMIT = 10000;
const BAR_BASE = 360;
const BAR_H = (v) => (v / ERASE_LIMIT) * 220;
const BAR_X = (i) => 180 + i * 150;
const LEVELED = Math.round(ERASES.reduce((a, b) => a + b, 0) / ERASES.length);
const fmtCount = (v) => v.toLocaleString('en-US');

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
        // Top view of one platter
        const cx = 300; const cy = 315;
        const radii = [230, 190, 150, 110];
        const tracks = radii.map((r) => s.circle(cx, cy, r, { color: C.blue, width: 2, visible: false }));
        const trackLabels = [
          s.text('track 0', { x: cx, y: cy - radii[0] - 28, size: 28, color: C.blue, visible: false }),
          s.text('track 3', { x: cx, y: cy - 55, size: 28, color: C.blue, visible: false }),
        ];
        const spindle = s.circle(cx, cy, 14, { color: C.muted, fill: C.muted, visible: false });

        // One sector: an arc of track 0
        const pt = (r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
        const [ax, ay] = pt(radii[0], -50);
        const [bx, by] = pt(radii[0], -32);
        const sector = s.path(`M ${ax} ${ay} A ${radii[0]} ${radii[0]} 0 0 1 ${bx} ${by}`, { color: C.green, width: 14, visible: false });
        const [lx, ly] = pt(radii[0] + 28, -41);
        const sectorLbl = s.text('sector', { x: lx, y: ly, size: 28, color: C.green, ...L, visible: false });

        // Arm: pivots off the platter at (600, 520); its head sits over track 0, a seek swings it to track 2
        const pivot = s.circle(600, 520, 14, { color: C.red, fill: FILL.red, visible: false });
        const arm = s.line(600, 520, 515, 232, { color: C.red, width: 6, visible: false });
        const headDot = s.dot(515, 232, { r: 10, color: C.red, visible: false });
        const armLbl = s.text('arm', { x: 626, y: 520, size: 28, color: C.red, ...L, visible: false });

        // Side view: three platters on one spindle, one cylinder dashed
        const sideLbl = s.text('side view', { x: 770, y: 70, size: 28, color: C.muted, visible: false });
        const spindleSide = s.rect(764, 105, 12, 170, { color: C.muted, fill: C.muted, visible: false });
        const platters = [125, 185, 245].map((y) => s.rect(650, y, 240, 10, { color: C.blue, fill: FILL.blue, width: 2, visible: false }));
        const cylinder = [700, 840].map((x) => s.line(x, 100, x, 280, { color: C.yellow, width: 3, dash: true, visible: false }));
        const cylNote = s.text('cylinder: the same track on every surface', {
          x: 770, y: 345, size: 28, color: C.yellow, width: 290, visible: false,
        });

        return { tracks, trackLabels, spindle, sector, sectorLbl, pivot, arm, headDot, armLbl, sideLbl, spindleSide, platters, cylinder, cylNote };
      },
      steps: [
        {
          say: 'This supplementary lecture is about storage hardware: hard disk drives and solid state drives. Look at one platter of a hard disk from above. It spins at a constant speed, and data lives on concentric rings called tracks, numbered from the outside in.',
          do: async (s, o) => {
            await o.spindle.fadeIn();
            for (const t of o.tracks) await t.draw({ duration: 600 });
            await s.all(...o.trackLabels.map((l) => l.fadeIn()));
          },
        },
        {
          say: 'Each track is cut into sectors, the smallest unit the disk reads or writes: 512 bytes on older drives, 4 kilobytes on modern ones.',
          do: async (s, o) => {
            await s.all(o.sector.draw(), o.sectorLbl.fadeIn());
          },
        },
        {
          say: 'A head at the tip of an arm reads and writes the track beneath it. To reach another track, the arm swings in or out. That movement is a seek.',
          do: async (s, o) => {
            await s.all(o.pivot.fadeIn(), o.arm.draw(), o.armLbl.fadeIn());
            await o.headDot.draw();
            await s.all(o.arm.setEnds(600, 520, 442, 265, { duration: 1000 }), o.headDot.moveTo(442, 265, { duration: 1000 }));
          },
        },
        {
          say: 'A drive stacks several platters on one spindle, with one head per surface, all on the same arm assembly. The tracks at one radius across every surface form a cylinder, and the disk can switch between them without a seek.',
          do: async (s, o) => {
            await s.all(o.sideLbl.fadeIn(), o.spindleSide.fadeIn(), ...o.platters.map((p) => p.fadeIn()));
            await s.all(...o.cylinder.map((l) => l.draw()));
            await o.cylNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'hdd-time',
      title: 'HDD access time',
      scene(s) {
        const formula = s.tex('T_{\\text{access}} = \\col{blue}{T_{\\text{seek}}} + \\col{red}{T_{\\text{rotation}}} + \\col{teal}{T_{\\text{transfer}}}', {
          x: 480, y: 70, size: 40, visible: false,
        });

        const row = (y, label, value, color) => ({
          label: s.text(label, { x: 100, y, size: 30, color: C.ink, ...L, visible: false }),
          value: s.text(value, { x: 860, y, size: 30, color, ...R, visible: false }),
        });
        const seek = row(155, 'Seek: move the arm to the track', '8 ms', C.blue);
        const turn = row(210, '7200 RPM: one turn takes 60 s / 7200', '8.33 ms', C.muted);
        const rot = row(260, 'Rotation: wait half a turn on average', '4.17 ms', C.red);
        const xfer = row(315, 'Transfer: 512 B at 100 MB/s', '0.005 ms', C.teal);

        const divider = s.line(100, 360, 860, 360, { color: C.muted, width: 2, visible: false });

        const total = s.tex('T_{\\text{access}} \\approx \\col{blue}{8} + \\col{red}{4.17} + \\col{teal}{0.005} \\approx \\col{green}{12.2\\ \\text{ms}}', {
          x: 480, y: 415, size: 40, visible: false,
        });

        const takeaway = s.text('Seek and rotation are 99.96 % of that time. The transfer is almost free.', {
          x: 480, y: 505, size: 30, color: C.yellow, width: 760, visible: false,
        });

        return { formula, seek, turn, rot, xfer, divider, total, takeaway };
      },
      steps: [
        {
          say: 'Every disk access has three parts. The arm seeks to the track, the platter rotates until the sector arrives under the head, and then the data transfers. Let us plug in real numbers.',
          do: (s, o) => o.formula.write(),
        },
        {
          say: 'Moving the arm to the right track takes about 8 milliseconds on an average desktop drive.',
          do: (s, o) => s.all(o.seek.label.fadeIn(), o.seek.value.fadeIn()),
        },
        {
          say: 'At 7200 RPM, one full turn takes 60 seconds divided by 7200, which is 8.33 milliseconds. On average the sector we want is half a turn away, so we wait about 4.17 milliseconds.',
          do: async (s, o) => {
            await s.all(o.turn.label.fadeIn(), o.turn.value.fadeIn());
            await s.all(o.rot.label.fadeIn(), o.rot.value.fadeIn());
          },
        },
        {
          say: 'Transferring one 512-byte sector at 100 megabytes per second takes 0.005 milliseconds. Add the three: about 12.2 milliseconds per random access.',
          do: async (s, o) => {
            await s.all(o.xfer.label.fadeIn(), o.xfer.value.fadeIn());
            await o.divider.draw();
            await o.total.write();
          },
        },
        {
          say: 'So seek and rotation are almost all of it. That is why sequential I/O is so much faster than random I/O on a hard drive: after one seek, the following sectors just stream past the head.',
          do: (s, o) => o.takeaway.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'disk-scheduling',
      title: 'Disk scheduling',
      scene(s) {
        const queue = s.text(`queue: ${QUEUE.join(', ')}`, { x: 80, y: 52, size: 30, color: C.blue, ...L, visible: false });
        const headLbl = s.text(`head at ${HEAD}`, { x: 880, y: 52, size: 30, color: C.red, ...R, visible: false });
        const line = diskAxis(s, false);
        const note = s.text('Goal: choose the order of visits that minimises the total head movement.', {
          x: 480, y: 300, size: 30, color: C.ink, width: 720, visible: false,
        });
        return { queue, headLbl, ...line, note };
      },
      steps: [
        {
          say: 'The OS can reorder pending disk requests to cut the total seek distance. Here is our queue: eight requests, for tracks 98, 183, 37, 122, 14, 124, 65, and 67. The head starts at track 53.',
          do: async (s, o) => {
            await o.queue.fadeIn();
            await o.headLbl.fadeIn();
          },
        },
        {
          say: 'Put them on a line of tracks from 0 to 199. The red dot is the head; each blue dot is a pending request. The order in which we visit them decides how far the arm travels.',
          do: async (s, o) => {
            await o.axis.draw();
            await s.all(...o.ticks.map((t) => t.fadeIn()));
            await s.all(...o.dots.map((d) => d.fadeIn()));
            await o.head.fadeIn();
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
      prompt: 'Using FCFS (first-come, first-served) scheduling with the queue **98, 183, 37, 122, 14, 124, 65, 67** and the head starting at track **53**, what is the total seek distance?',
      answer: { type: 'choice', value: '640' },
      choices: [
        { id: '640', label: '640 tracks', why: 'Correct. 45 + 85 + 146 + 85 + 108 + 110 + 59 + 2 = 640.' },
        { id: '236', label: '236 tracks', why: 'That is the SSTF total. FCFS services requests in arrival order, however far apart they are.' },
        { id: '332', label: '332 tracks', why: 'Too small: the three long jumps alone (183 → 37, 122 → 14, 14 → 124) cover 364 tracks.' },
        { id: '595', label: '595 tracks', why: 'That leaves out the first move, from the head at 53 to the first request at 98 (45 tracks).' },
      ],
      hint: 'FCFS visits the requests in the order they arrived. Add up the distances: |53 − 98| = 45, |98 − 183| = 85, …',
      solution: [
        'FCFS visits: 53 → 98 → 183 → 37 → 122 → 14 → 124 → 65 → 67.',
        '|53 − 98| = 45, |98 − 183| = 85, |183 − 37| = 146, |37 − 122| = 85, |122 − 14| = 108, |14 − 124| = 110, |124 − 65| = 59, |65 − 67| = 2.',
        'Total = 45 + 85 + 146 + 85 + 108 + 110 + 59 + 2 = **640 tracks**.',
      ],
    },

    /* ── interlude ── */

    // ------------------------------------------------------------ 5
    {
      id: 'sstf',
      title: 'Shortest seek time first',
      scene(s) {
        const line = diskAxis(s, true);
        const dy = 38;
        const order = s.text(orderText([HEAD, ...SSTF]), { x: 480, y: 52, size: 28, color: C.teal, visible: false });
        const path = route(s, [HEAD, ...SSTF], { dy, color: C.teal });
        const dots = stopDots(s, [HEAD, ...SSTF], { dy, color: C.teal });
        const total = s.text(`${SSTF_HOPS.join(' + ')} = ${sum(SSTF_HOPS)} tracks`, {
          x: 480, y: 508, size: 30, color: C.green, visible: false,
        });
        const warn = s.text('Trap: nearby requests keep winning, so far ones can starve.', {
          x: 480, y: 550, size: 28, color: C.yellow, visible: false,
        });
        return { ...line, order, path, dots, total, warn };
      },
      steps: [
        {
          say: 'SSTF, shortest seek time first, always moves to the nearest pending request. Each row down the chart is the next visit. From 53 the nearest is 65, then 67, then 37 and 14; then it crosses to 98, 122, 124, and finally 183.',
          do: async (s, o) => {
            await o.order.fadeIn();
            await o.path.draw({ duration: 2600 });
            await s.all(...o.dots.map((d) => d.fadeIn()));
          },
        },
        {
          say: 'Add up the hops: 236 tracks, far less than FCFS at 640.',
          do: (s, o) => o.total.fadeIn(),
        },
        {
          say: 'Here is the trap. If new requests keep arriving near the head, SSTF keeps serving them, and a request far away, like 183, can wait forever. SSTF can starve.',
          do: async (s, o) => {
            await o.warn.fadeIn();
            await o.dots.at(-1).indicate();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'scan',
      title: 'SCAN and C-SCAN',
      scene(s) {
        const line = diskAxis(s, true);

        const scanDy = 34;
        const scanOrder = s.text(orderText([HEAD, ...SCAN]), { x: 480, y: 52, size: 28, color: C.teal, visible: false });
        const scanPath = route(s, [HEAD, ...SCAN], { dy: scanDy, color: C.teal });
        const scanDots = stopDots(s, [HEAD, ...SCAN], { dy: scanDy, color: C.teal });
        const scanTotal = s.text(`${HEAD} down + ${SCAN.at(-1)} up = ${SCAN_TOTAL} tracks`, {
          x: 480, y: 508, size: 30, color: C.green, visible: false,
        });
        const scanNote = s.text('Every request is reached within two sweeps: no starvation.', {
          x: 480, y: 550, size: 28, color: C.ink, visible: false,
        });

        const cDy = 30;
        const up = [HEAD, ...CSCAN.slice(0, CSCAN_TOP + 1)];
        const after = CSCAN.slice(CSCAN_TOP + 1);
        const cscanOrder = s.text(`${orderText(up)} ⇢ ${orderText(after)}`, { x: 480, y: 52, size: 28, color: C.orange, visible: false });
        const cscanPath = route(s, up, { dy: cDy, color: C.orange });
        const cscanJump = route(s, [MAX_TRACK, 0], { first: up.length - 1, dy: cDy, color: C.muted, dash: true });
        const cscanPath2 = route(s, after, { first: up.length, dy: cDy, color: C.orange });
        const cscanDots = [
          ...stopDots(s, up, { dy: cDy, color: C.orange }),
          ...stopDots(s, after, { first: up.length, dy: cDy, color: C.orange }),
        ];
        const cscanTotal = s.text(`${CSCAN_UP1} up + ${CSCAN_BACK} back + ${CSCAN_UP2} up = ${CSCAN_UP1 + CSCAN_BACK + CSCAN_UP2} tracks`, {
          x: 480, y: 508, size: 30, color: C.green, visible: false,
        });
        const cscanNote = s.text('Every track waits at most one full cycle: more uniform than SCAN.', {
          x: 480, y: 550, size: 28, color: C.ink, visible: false,
        });

        const linux = s.defCard({
          kind: 'note', title: 'On Linux 6.12', width: 820, x: 480, y: 340, size: 28,
          body: '**mq-deadline**, the default for single-queue disks such as SATA hard drives and SD cards, dispatches in rising sector order, a one-way sweep, and gives every request a deadline so none starves. **none**, the default for NVMe SSDs, does not reorder at all: an SSD has no seek.',
          visible: false,
        });

        return {
          ...line, scanOrder, scanPath, scanDots, scanTotal, scanNote,
          cscanOrder, cscanPath, cscanJump, cscanPath2, cscanDots, cscanTotal, cscanNote, linux,
        };
      },
      steps: [
        {
          say: 'SCAN works like an elevator. The head keeps moving in one direction, serving every request it passes, and reverses only at the end of the disk. Heading toward 0 from 53, it serves 37 and 14, reaches 0, then sweeps up through 65, 67, 98, 122, 124, and 183.',
          do: async (s, o) => {
            await o.scanOrder.fadeIn();
            await o.scanPath.draw({ duration: 2600 });
            await s.all(...o.scanDots.map((d) => d.fadeIn()));
          },
        },
        {
          say: 'The arm travels 53 tracks down to 0, then 183 back up: 236 tracks, the same as SSTF for this queue. But no request can starve, because the sweep always reaches it.',
          do: async (s, o) => {
            await o.scanTotal.fadeIn();
            await o.scanNote.fadeIn();
          },
        },
        {
          say: 'C-SCAN, circular SCAN, serves requests in only one direction. Heading up from 53, it serves 65 through 183 and runs on to the end at 199. Then it jumps straight back to 0 without serving anything, the dashed line, and sweeps up again to 14 and 37.',
          do: async (s, o) => {
            await s.all(o.scanOrder.fadeOut(), o.scanPath.fadeOut(), ...o.scanDots.map((d) => d.fadeOut()), o.scanTotal.fadeOut(), o.scanNote.fadeOut());
            await o.cscanOrder.fadeIn();
            await o.cscanPath.draw({ duration: 1800 });
            await o.cscanJump.draw({ duration: 500 });
            await o.cscanPath2.draw({ duration: 600 });
            await s.all(...o.cscanDots.map((d) => d.fadeIn()));
          },
        },
        {
          say: 'Counting the return jump, that is 382 tracks, more than SCAN. What it buys is fairness: every track waits at most one full cycle. With SCAN, a request that lands just behind the head near one end waits almost two full sweeps.',
          do: async (s, o) => {
            await o.cscanTotal.fadeIn();
            await o.cscanNote.fadeIn();
          },
        },
        {
          say: 'What does Linux use? For single-queue disks like a SATA hard drive or an SD card, the default is mq-deadline: one-way sorted sweeps, plus a deadline per request so nothing starves. For NVMe SSDs the default is none, because there is no arm to save time on.',
          do: async (s, o) => {
            await s.all(o.cscanOrder.fadeOut(), o.cscanPath.fadeOut(), o.cscanJump.fadeOut(), o.cscanPath2.fadeOut(),
              ...o.cscanDots.map((d) => d.fadeOut()), o.cscanTotal.fadeOut(), o.cscanNote.fadeOut());
            await o.linux.reveal();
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
            dir: { answer: { type: 'text', accept: ['one', '1', 'a single', 'only one'] }, width: 3, hint: 'Unlike SCAN, which serves requests on the way up and on the way down.' },
          } }],
      ],
      solution: [
        'SSTF stands for **Shortest Seek Time First**.',
        'SCAN is also called the **elevator** algorithm: it sweeps back and forth like an elevator.',
        'C-SCAN services requests in **one** direction only, then jumps back to the start.',
      ],
    },

    /* ── interlude ── */

    // ------------------------------------------------------------ 8
    {
      id: 'ssd-basics',
      title: 'SSD and flash basics',
      scene(s) {
        // One erase block: 64 pages of 4 KB; 7 drawn and an ellipsis
        const blockRect = s.rect(80, 50, 800, 200, { color: C.purple, radius: 10, fill: FILL.purple, visible: false });
        const blockLbl = s.text('block: 64 pages = 256 KB', { x: 480, y: 82, size: 28, color: C.purple, visible: false });

        const names = ['0', '1', '2', '3', '4', '5', '…', '63'];
        const pages = names.map((n, i) => {
          const px = 113 + i * 94;
          return {
            rect: n === '…' ? null : s.rect(px, 115, 76, 70, { color: C.blue, radius: 4, fill: FILL.blue, visible: false }),
            lbl: s.text(n, { x: px + 38, y: 150, size: 28, color: n === '…' ? C.muted : C.blue, visible: false }),
          };
        });
        const pageSizeLbl = s.text('page = 4 KB', { x: 480, y: 218, size: 28, color: C.muted, visible: false });

        const timingHdr = s.text('typical SLC flash timings', { x: 120, y: 290, size: 28, color: C.muted, ...L, visible: false });
        const row = (y, label, value, color) => ({
          label: s.text(label, { x: 120, y, size: 30, color: C.ink, ...L, visible: false }),
          value: s.text(value, { x: 840, y, size: 30, color, ...R, visible: false }),
        });
        const read = row(340, 'read a page', '≈ 25 µs', C.green);
        const program = row(385, 'program (write) an erased page', '≈ 250 µs', C.teal);
        const erase = row(430, 'erase a whole block', '≈ 1.5–2 ms', C.yellow);

        const rule = s.text('No overwrite in place: a written page can be written again only after its whole block is erased.', {
          x: 480, y: 510, size: 30, color: C.yellow, width: 800, visible: false,
        });

        return { blockRect, blockLbl, pages, pageSizeLbl, timingHdr, read, program, erase, rule };
      },
      steps: [
        {
          say: 'Now solid state drives. Flash memory is organised into pages and blocks. A page, here 4 kilobytes, is the unit you read or write. Pages are grouped into erase blocks, here 64 pages, or 256 kilobytes.',
          do: async (s, o) => {
            await o.blockRect.draw();
            await o.blockLbl.fadeIn();
            await s.stagger(o.pages.map((p) => () => s.all(p.rect?.draw({ duration: 400 }), p.lbl.fadeIn())), 120);
            await o.pageSizeLbl.fadeIn();
          },
        },
        {
          say: 'For SLC flash, reading a page takes about 25 microseconds. Writing, which flash calls programming, takes about 250 microseconds, and only works on an erased page. Erasing is slowest: 1.5 to 2 milliseconds, and it clears a whole block at once.',
          do: async (s, o) => {
            await o.timingHdr.fadeIn();
            for (const r of [o.read, o.program, o.erase]) await s.all(r.label.fadeIn(), r.value.fadeIn());
          },
        },
        {
          say: 'Here is the critical constraint: you cannot overwrite a flash page in place. Before a page can be written again, its entire block must be erased. This erase-before-write rule shapes everything SSD firmware does.',
          do: (s, o) => o.rule.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'ftl',
      title: 'Flash Translation Layer',
      scene(s) {
        const logHdr = s.text('logical', { x: 180, y: 48, size: 30, color: C.blue, visible: false });
        const ftlHdr = s.text('FTL map', { x: 440, y: 48, size: 30, color: C.purple, visible: false });
        const physHdr = s.text('physical', { x: 690, y: 48, size: 30, color: C.green, visible: false });

        const logPages = [0, 1, 2, 3].map((i) => ({
          rect: s.rect(100, LOG_Y(i) - PAGE_H / 2, 160, PAGE_H, { color: C.blue, radius: 6, fill: FILL.blue, visible: false }),
          lbl: s.text(`LPN ${i}`, { x: 180, y: LOG_Y(i), size: 28, color: C.blue, visible: false }),
        }));

        const physPages = [0, 1, 2, 3, 4, 5].map((j) => {
          const free = FTL_FREE.includes(j);
          const y = PHYS_Y(j) - PAGE_H / 2;
          return {
            rect: s.rect(610, y, 160, PAGE_H, { color: free ? C.muted : C.green, radius: 6, fill: free ? 'none' : FILL.green, dash: free, visible: false }),
            used: free ? s.rect(610, y, 160, PAGE_H, { color: C.green, radius: 6, fill: FILL.green, visible: false }) : null,
            lbl: s.text(`PPN ${j}`, { x: 690, y: PHYS_Y(j), size: 28, color: free ? C.muted : C.green, visible: false }),
          };
        });

        const blockBox = (j0, j1) => s.rect(600, PHYS_Y(j0) - PAGE_H / 2 - 8, 180, PHYS_Y(j1) - PHYS_Y(j0) + PAGE_H + 16, {
          color: C.purple, radius: 10, width: 2, visible: false,
        });
        const blocks = [blockBox(0, 2), blockBox(3, 5)];
        const blockLbls = [
          s.text('block 0', { x: 798, y: PHYS_Y(1), size: 28, color: C.purple, ...L, visible: false }),
          s.text('block 1', { x: 798, y: PHYS_Y(4), size: 28, color: C.purple, ...L, visible: false }),
        ];

        const arrows = FTL_MAP.map((j, i) => s.arrow(260, LOG_Y(i), 610, PHYS_Y(j), { color: C.purple, width: 3, visible: false }));

        const waNote = s.text('Before erasing block 0, the FTL must copy its live pages, PPN 1 and PPN 2, elsewhere. Those extra writes are write amplification.', {
          x: 480, y: 530, size: 28, color: C.yellow, width: 840, visible: false,
        });

        return { logHdr, ftlHdr, physHdr, logPages, physPages, blocks, blockLbls, arrows, waNote };
      },
      steps: [
        {
          say: 'The OS addresses logical pages, on the left. The flash chips hold physical pages, on the right, grouped into erase blocks. Dashed pages are erased and free.',
          do: async (s, o) => {
            await s.all(o.logHdr.fadeIn(), o.physHdr.fadeIn());
            await s.all(...o.logPages.map((p) => s.all(p.rect.draw(), p.lbl.fadeIn())));
            await s.all(...o.blocks.map((b) => b.draw()), ...o.blockLbls.map((l) => l.fadeIn()));
            await s.all(...o.physPages.map((p) => s.all(p.rect.draw(), p.lbl.fadeIn())));
          },
        },
        {
          say: 'The Flash Translation Layer, or FTL, is firmware inside the SSD that maps each logical page to whichever physical page holds it, much like a page table in virtual memory.',
          do: async (s, o) => {
            await o.ftlHdr.fadeIn();
            for (const a of o.arrows) await a.draw({ duration: 500 });
          },
        },
        {
          say: 'So what happens when the OS overwrites logical page 1? The FTL does not erase anything. It programs the new data into a free page, PPN 2, points logical page 1 there, and marks the old copy in PPN 0 invalid.',
          do: async (s, o) => {
            const [from, to] = [o.physPages[FTL_MAP[1]], o.physPages[2]];
            await s.all(to.used.fadeIn(), to.lbl.recolor(C.green));
            await o.arrows[1].setEnds(260, LOG_Y(1), 610, PHYS_Y(2), { duration: 800 });
            await s.all(from.rect.recolor(C.muted), from.rect.animate({ opacity: 0.5 }, { duration: 400 }), s.strike(from.lbl, { color: 'red' }));
          },
        },
        {
          say: 'Invalid pages pile up, and reclaiming them means erasing a block. Before the FTL erases block 0, its garbage collector must copy the live pages, PPN 1 and PPN 2, somewhere else. Those extra flash writes, beyond what the OS asked for, are called write amplification.',
          do: async (s, o) => {
            await s.all(o.blocks[0].recolor(C.yellow), o.blockLbls[0].recolor(C.yellow));
            await o.waNote.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'wear-leveling',
      title: 'Wear leveling and TRIM',
      scene(s) {
        const limit = s.line(100, BAR_BASE - BAR_H(ERASE_LIMIT), 860, BAR_BASE - BAR_H(ERASE_LIMIT), { color: C.yellow, width: 2, dash: true, visible: false });
        const limitLbl = s.text('rated erase limit', { x: 100, y: BAR_BASE - BAR_H(ERASE_LIMIT) - 22, size: 28, color: C.yellow, ...L, visible: false });

        const bars = ERASES.map((v, i) => ({
          rect: s.rect(BAR_X(i) - 50, BAR_BASE - BAR_H(v), 100, BAR_H(v), { color: C.blue, radius: 4, fill: FILL.blue, visible: false }),
          lbl: s.text(`block ${i}`, { x: BAR_X(i), y: BAR_BASE + 30, size: 28, color: C.blue, visible: false }),
          cnt: s.text(fmtCount(v), { x: BAR_X(i), y: BAR_BASE + 68, size: 28, color: C.muted, visible: false }),
        }));

        const lifeNote = s.text('Each block survives only so many erases: about 1,000 for QLC flash, up to about 100,000 for SLC.', {
          x: 480, y: 505, size: 28, color: C.ink, width: 820, visible: false,
        });
        const wlNote = s.text('Wear leveling: the FTL moves cold data off barely-worn blocks so that every block takes its share of erases.', {
          x: 480, y: 505, size: 28, color: C.green, width: 820, visible: false,
        });

        // TRIM picture
        const fsBox = s.rect(80, 150, 280, 110, { color: C.blue, radius: 10, fill: FILL.blue, visible: false });
        const fsLbl = s.text('file system', { x: 220, y: 205, size: 30, color: C.blue, visible: false });
        const ssdBox = s.rect(600, 150, 280, 110, { color: C.purple, radius: 10, fill: FILL.purple, visible: false });
        const ssdLbl = s.text('SSD (FTL)', { x: 740, y: 205, size: 30, color: C.purple, visible: false });
        const trimArrow = s.arrow(372, 205, 588, 205, { color: C.yellow, width: 4, visible: false });
        const trimLbl = s.text('TRIM', { x: 480, y: 170, size: 30, color: C.yellow, visible: false });
        const trimDesc = s.text('After a delete, the OS tells the SSD which logical blocks no longer hold data. The FTL marks those pages invalid, so garbage collection never copies them.', {
          x: 480, y: 360, size: 28, color: C.ink, width: 800, visible: false,
        });
        const trimLinux = s.text('ATA calls it TRIM, NVMe calls it Deallocate. Linux sends it via `fstrim` or the `discard` mount option.', {
          x: 480, y: 488, size: 32, color: C.muted, width: 840, visible: false,
        });

        return { limit, limitLbl, bars, lifeNote, wlNote, fsBox, fsLbl, ssdBox, ssdLbl, trimArrow, trimLbl, trimDesc, trimLinux };
      },
      steps: [
        {
          say: 'Flash wears out. Each block survives only a limited number of erase cycles: about a thousand for dense QLC flash, up to about a hundred thousand for SLC. If the FTL keeps erasing the same blocks, like blocks 0 and 2 here, they die first.',
          do: async (s, o) => {
            await s.all(o.limit.draw(), o.limitLbl.fadeIn());
            await s.stagger(o.bars.map((b) => () => s.all(b.rect.fadeIn(), b.lbl.fadeIn(), b.cnt.fadeIn())), 200);
            await o.lifeNote.fadeIn();
          },
        },
        {
          say: 'Wear leveling spreads the erases evenly. The FTL even moves cold data out of lightly used blocks, so those blocks take erase cycles too, and every block ages at about the same rate.',
          do: async (s, o) => {
            await o.lifeNote.fadeOut();
            await s.all(
              ...o.bars.map((b, i) => b.rect.resize(BAR_X(i) - 50, BAR_BASE - BAR_H(LEVELED), 100, BAR_H(LEVELED), { duration: 1200 })),
              o.wlNote.fadeIn(),
            );
            o.bars.forEach((b) => b.cnt.setText(fmtCount(LEVELED)));
            await s.all(...o.bars.map((b) => b.cnt.indicate()));
          },
        },
        {
          say: 'One more help comes from the OS. When a file is deleted, the file system knows its blocks are garbage, but the SSD does not. TRIM is the command that tells it, so garbage collection stops copying dead data.',
          do: async (s, o) => {
            await s.all(o.limit.fadeOut(), o.limitLbl.fadeOut(), o.wlNote.fadeOut(),
              ...o.bars.flatMap((b) => [b.rect.fadeOut(), b.lbl.fadeOut(), b.cnt.fadeOut()]));
            await s.all(o.fsBox.draw(), o.fsLbl.fadeIn(), o.ssdBox.draw(), o.ssdLbl.fadeIn());
            await s.all(o.trimArrow.draw(), o.trimLbl.fadeIn());
            await o.trimDesc.fadeIn();
          },
        },
        {
          say: 'ATA drives call this command TRIM, NVMe drives call it Deallocate. On Linux, `fstrim`{f s trim} sends it for a whole file system, often from a weekly timer, or the `discard`{discard} mount option sends it as files are deleted.',
          do: (s, o) => o.trimLinux.fadeIn(),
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
        { id: 'erase', label: 'Programming only turns 1 bits into 0; only an erase, of a whole block, turns them back to 1', why: 'Correct. Programming can only clear bits; only an erase sets them back to 1, and erase works on whole blocks.' },
        { id: 'slow', label: 'Overwriting in place works, but it is slower than writing to a fresh page', why: 'No: the hardware physically cannot overwrite without erasing. It is not a performance choice.' },
        { id: 'wear', label: 'Overwriting in place would wear the cells out faster than an erase does', why: 'Wear is a concern, but the real reason is a physical limitation: you cannot change a 0 bit back to 1 without erasing the block.' },
        { id: 'ftl', label: 'The FTL forbids it to keep its logical-to-physical map consistent', why: 'The FTL works around the limitation, but the root cause is the physics of flash cells.' },
      ],
      hint: 'Think about how flash memory programs bits: writing sets bits to 0. How do you get them back to 1?',
      solution: [
        'Programming (writing) a flash page can only change bits from 1 to 0.',
        'To change any 0 back to 1, you must **erase the entire block**, which resets all its bits to 1.',
        'So the SSD never rewrites a page in place. The FTL writes the new data to an already-erased page and remaps the logical page; the old copy becomes invalid, and garbage collection later copies the block\'s live pages out and erases it.',
      ],
    },

    /* ── interlude ── */

    // ------------------------------------------------------------ 12
    {
      id: 'workout-disk',
      kind: 'workout',
      title: 'Compute SSTF and SCAN seek distances',
      say: 'Work it out.',
      prompt: 'A disk has 200 tracks (0–199). The request queue is **176, 79, 34, 60, 92, 11, 41, 114** and the head starts at track **50**.\n\n1. Compute the total seek distance under **SSTF**.\n2. Compute the total seek distance under **SCAN**, with the head moving toward 0 first: it reverses at track 0, then sweeps up until the last request is served.',
      answer: { type: 'proof', noun: 'calculation' },
      hints: [
        'For SSTF, always pick the closest unvisited request to the current head position.',
        'For SCAN moving toward 0: serve 41, 34, 11, reach 0, reverse, then serve 60, 79, 92, 114, 176.',
        'SCAN total = the distance from 50 down to 0, plus the distance from 0 up to 176.',
      ],
      solution: [
        '**SSTF**: 50 → 41 (9) → 34 (7) → 11 (23) → 60 (49) → 79 (19) → 92 (13) → 114 (22) → 176 (62) = **204 tracks**.',
        '**SCAN** (toward 0 first): 50 → 41 → 34 → 11 → 0 (reverse) → 60 → 79 → 92 → 114 → 176.',
        'Total = 50 (down to 0) + 176 (up to 176) = **226 tracks**.',
      ],
      rubric: ['Correctly computes SSTF order and total seek distance (204)', 'Correctly computes SCAN order and total seek distance (226)', 'Shows step-by-step calculation, not just the final number'],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'explain-storage',
      kind: 'explain',
      title: 'HDD vs SSD tradeoffs',
      say: 'Explain it back.',
      prompt: 'Compare HDDs and SSDs across four dimensions: capacity per dollar, random I/O speed, sequential throughput, and durability. When would you choose each?',
      points: [
        '**Capacity per dollar**: HDDs win; a terabyte of hard disk costs several times less than a terabyte of SSD. For bulk storage and backups, HDDs are still dominant.',
        '**Random I/O**: SSDs are orders of magnitude faster. A random read takes tens of microseconds on an SSD and around 10 ms on an HDD (seek plus rotation), so 100× or more. This is why databases and boot drives use SSDs.',
        '**Sequential throughput**: SSDs are faster (about 550 MB/s over SATA, 7 GB/s and more over NVMe) than HDDs (about 200–280 MB/s), but the gap is much smaller than for random I/O.',
        '**Durability**: HDDs have moving parts that can fail from shock or vibration. SSDs have no moving parts, but flash blocks wear out after a limited number of erases; write-heavy workloads need SSDs rated for higher endurance.',
        'In practice: SSDs for the OS, databases, and working sets; HDDs for cold storage, backups, and archives.',
      ],
    },
  ],
};
