import { C, FILL } from '../../lectern/src/core/stage.js';

// ---- workout data: one item() builds the fixed problem and every "New numbers" variant
const n = (v) => v.toLocaleString('en-US');
const fmt = (v) => String(Number(v.toFixed(2)));

function item({ ins, cpi, refs, pct }) {
  const cyc = Math.round(ins * cpi);
  const miss = Math.round((refs * pct) / 100);
  const stalled = cpi >= 1.5
    ? `The Pi 5's Cortex-A76 can decode up to 4 instructions per cycle (CPI 0.25), so a CPI of ${fmt(cpi)} means the core runs far below its peak, stalled much of the time.`
    : `A CPI of ${fmt(cpi)} is within 2–4× of the Cortex-A76's 0.25 peak (4 instructions per cycle), typical for real code.`;
  const cause = pct >= 10
    ? ` The ${pct} % cache miss rate is a likely cause of the stalls.`
    : ` With only ${pct} % misses, look elsewhere for stalls (branch mispredictions, dependency chains).`;
  const verdict = stalled + cause;
  return {
    prompt: `A \`perf stat\` run reports:\n- ${n(cyc)} cycles\n- ${n(ins)} instructions\n- ${n(refs)} cache references\n- ${n(miss)} cache misses\n\nCalculate the **CPI** (cycles per instruction) and the **cache miss rate** (%).`,
    hints: [
      'CPI = cycles ÷ instructions.',
      'Cache miss rate = cache misses ÷ cache references × 100.',
    ],
    solution: [
      `**CPI** = ${n(cyc)} ÷ ${n(ins)} = **${fmt(cpi)}**`,
      `**Cache miss rate** = ${n(miss)} ÷ ${n(refs)} × 100 = **${pct} %**`,
      verdict,
    ],
    rubric: [
      `CPI = cycles ÷ instructions = ${fmt(cpi)}.`,
      `Miss rate = misses ÷ references × 100 = ${pct} %.`,
    ],
    answer: { type: 'proof', noun: 'calculation' },
  };
}
const WORKOUT = item({ ins: 1_200_000_000, cpi: 2, refs: 50_000_000, pct: 10 });

// ---- timer-wheel rows (Linux ≥ 4.8, HZ = 250: 64 buckets per level, each level 8× coarser; kernel/time/timer.c)
const LEVELS = [
  { name: 'level 0', gran: '4 ms each', range: '0–255 ms', fill: FILL.blue, color: C.blue },
  { name: 'level 1', gran: '32 ms each', range: '256 ms–2 s', fill: FILL.teal, color: C.teal },
  { name: 'level 2', gran: '256 ms each', range: '2–16 s', fill: FILL.red, color: C.red },
];
const ROW_Y = [80, 210, 340];          // bucket tops
const BUCKET_X = (j) => 210 + j * 68;  // 7 drawn buckets, then "…"

export default {
  id: 'timing',
  title: 'Time sources and timing',
  goals: [
    'Identify the hardware clocks Linux relies on',
    'Explain jiffies, HZ, and the timer wheel',
    'Contrast hrtimers with tick-based timers',
    'Use clock_gettime and perf counters for measurement',
  ],
  beats: [

    /* ── 1. hardware-clocks ── */
    { id: 'hardware-clocks', title: 'Hardware clocks',
      scene(s) {
        const box = (cx, fill, color, label, d1, d2) => ({
          box: s.rect(cx - 120, 110, 240, 150, { fill, color, radius: 8, visible: false }),
          label: s.text(label, { x: cx, y: 148, size: 30, color, visible: false }),
          desc: s.group(
            s.text(d1, { x: cx, y: 200, size: 24, color: C.muted, visible: false }),
            s.text(d2, { x: cx, y: 230, size: 24, color: C.muted, visible: false }),
          ),
        });
        const rtc = box(175, FILL.blue, C.blue, 'RTC', 'battery-backed', 'wall-clock time');
        const tmr = box(480, FILL.red, C.red, 'System timer', '54 MHz counter', '+ tick interrupt');
        const pmu = box(785, FILL.green, C.green, 'Perf counter', 'counts cycles', 'PMCCNTR_EL0');

        const timeline = s.arrow(80, 380, 880, 380, { color: C.muted, visible: false });
        const bootLbl = s.text('boot', { x: 80, y: 350, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const readDot = s.dot(200, 380, { color: C.blue, r: 7, visible: false });
        const readLbl = s.text('kernel reads RTC once', { x: 200, y: 412, size: 24, color: C.blue, anchor: [0.5, 0], visible: false });
        const keepLbl = s.text('timer counter keeps time from here on', { x: 620, y: 412, size: 24, color: C.red, anchor: [0.5, 0], visible: false });

        return { rtc, tmr, pmu, timeline, bootLbl, readDot, readLbl, keepLbl };
      },
      steps: [
        { say: 'Linux depends on three kinds of hardware clock. The first is the real-time clock, or RTC.', do: (s, o) => s.all(o.rtc.box.fadeIn(), o.rtc.label.fadeIn(), o.rtc.desc.fadeIn()) },
        { say: 'If a backup battery is fitted, the RTC keeps wall-clock time even while the machine is off.', do: (s, o) => s.all(o.rtc.box.indicate(), o.rtc.desc.indicate()) },
        { say: 'The system timer — on the Pi 5, the ARM generic timer — counts at 54 megahertz and fires the periodic tick interrupt, the kernel\'s heartbeat.', do: (s, o) => s.all(o.tmr.box.fadeIn(), o.tmr.label.fadeIn(), o.tmr.desc.fadeIn()) },
        { say: 'And the CPU\'s performance monitor has a register, `PMCCNTR_EL0`{P M C C N T R E L zero}, that counts individual clock cycles.', do: (s, o) => s.all(o.pmu.box.fadeIn(), o.pmu.label.fadeIn(), o.pmu.desc.fadeIn()) },
        { say: 'At boot the kernel reads the RTC once to set the wall clock. From then on, the timer\'s counter keeps time.', do: async (s, o) => {
          await s.all(o.timeline.draw(), o.bootLbl.fadeIn());
          await s.all(o.readDot.draw(), o.readLbl.fadeIn());
          await o.keepLbl.fadeIn();
        } },
      ],
    },

    /* ── 2. jiffies-hz ── */
    { id: 'jiffies-hz', title: 'Jiffies and HZ',
      scene(s) {
        const title = s.text('jiffies', { x: 480, y: 70, size: 36, color: C.blue, font: 'mono', visible: false });
        const counter = s.text('0', { x: 480, y: 160, size: 60, color: C.blue, font: 'mono', visible: false });

        const tickLabel = s.text('timer tick', { x: 230, y: 160, size: 28, color: C.yellow, visible: false });
        const tickArrow = s.arrow(310, 160, 430, 160, { color: C.yellow, visible: false });

        const hzCode = s.code('#define HZ CONFIG_HZ   /* 250 ticks per second */\nextern unsigned long volatile jiffies;', {
          lang: 'c', x: 480, y: 260, size: 24, anchor: [0.5, 0], visible: false,
        });

        const mathNote = s.text('1 tick = 1/HZ = 1/250 s = 4 ms', { x: 480, y: 420, size: 32, color: C.green, visible: false, anchor: [0.5, 0] });

        return { title, counter, tickLabel, tickArrow, hzCode, mathNote };
      },
      steps: [
        { say: 'The kernel keeps a global counter called `jiffies`{jiffies}.', do: (s, o) => s.all(o.title.fadeIn(), o.counter.fadeIn()) },
        { say: 'Every timer interrupt — called a tick — adds one to it.', do: async (s, o) => {
          await s.all(o.tickLabel.fadeIn(), o.tickArrow.draw());
          for (const k of ['1', '2', '3']) {
            o.counter.setText(k);
            await o.counter.indicate({ duration: 450 });
          }
        } },
        { say: 'The constant `HZ`{H Z} sets how many ticks happen per second. On arm64 kernels it defaults to 250.', do: (s, o) => o.hzCode.write() },
        { say: 'With `HZ`{H Z} equal to 250, each tick is four milliseconds — the finest resolution jiffies can offer.', do: (s, o) => o.mathNote.fadeIn() },
      ],
    },

    /* ── 3. timer-wheel ── */
    { id: 'timer-wheel', title: 'The timer wheel',
      scene(s) {
        const rows = LEVELS.map((lv, i) => {
          const y = ROW_Y[i];
          const buckets = [];
          for (let j = 0; j < 7; j++) buckets.push(s.rect(BUCKET_X(j), y, 60, 60, { fill: lv.fill, color: lv.color, radius: 6, visible: false }));
          return {
            name: s.text(lv.name, { x: 50, y: y + 16, size: 28, color: lv.color, anchor: [0, 0.5], visible: false }),
            gran: s.text(lv.gran, { x: 50, y: y + 48, size: 24, color: C.muted, anchor: [0, 0.5], visible: false }),
            buckets,
            more: s.text('…', { x: BUCKET_X(7) + 30, y: y + 30, size: 32, color: lv.color, visible: false }),
            range: s.text(lv.range, { x: 900, y: y + 30, size: 24, color: C.muted, anchor: [1, 0.5], visible: false }),
          };
        });
        const show = (r) => [r.name.fadeIn(), r.gran.fadeIn(), ...r.buckets.map((b) => b.fadeIn()), r.more.fadeIn(), r.range.fadeIn()];

        const near = s.dot(BUCKET_X(2) + 30, ROW_Y[0] + 30, { color: C.yellow, r: 10, visible: false });
        const nearLbl = s.text('due in 9 ms: fires on the next tick, at 12 ms', { x: BUCKET_X(2), y: ROW_Y[0] + 76, size: 24, color: C.yellow, anchor: [0, 0.5], visible: false });

        const far = s.dot(BUCKET_X(4) + 30, ROW_Y[2] + 30, { color: C.orange, r: 10, visible: false });
        const farLbl = s.text('due in 10 s: may fire up to 256 ms late', { x: 210, y: ROW_Y[2] + 76, size: 24, color: C.orange, anchor: [0, 0.5], visible: false });

        const note = s.text('No cascading: each timer stays in its bucket until it fires', { x: 480, y: 500, size: 24, color: C.muted, visible: false });

        return { rows, show, near, nearLbl, far, farLbl, note };
      },
      steps: [
        { say: 'The kernel keeps pending timers in a timer wheel: rows of buckets, where a timer\'s expiry time picks its bucket.', do: (s, o) => s.all(...o.show(o.rows[0])) },
        { say: 'Each level has 64 buckets. Level zero\'s are one tick, four milliseconds, wide, and each level up is eight times coarser.', do: (s, o) => s.stagger([() => s.all(...o.show(o.rows[1])), () => s.all(...o.show(o.rows[2]))], 700) },
        { say: 'A timer due in nine milliseconds lands in a fine level-zero bucket, so it fires on the very next tick, at twelve milliseconds.', do: (s, o) => s.all(o.near.draw(), o.nearLbl.fadeIn()) },
        { say: 'A timer due in ten seconds lands in a coarse level-two bucket and stays there; since Linux 4.8 nothing cascades. It may fire up to 256 milliseconds late, which is fine for a timeout.', do: async (s, o) => {
          await s.all(o.far.draw(), o.farLbl.fadeIn());
          await o.note.fadeIn();
        } },
      ],
    },

    /* ── 4. try-resolution ── */
    { id: 'try-resolution', kind: 'try', title: 'Timer resolution',
    say: 'Your turn.',
      prompt: 'If `HZ` is 250, what is the finest timer resolution the jiffies counter can express?',
      answer: { type: 'choice', value: '4ms' },
      choices: [
        { id: '1ms',  label: '1 ms',  why: '1 ms per tick would need HZ = 1000.' },
        { id: '4ms',  label: '4 ms',  why: 'Correct: 1/250 s = 4 ms per tick.' },
        { id: '10ms', label: '10 ms', why: '10 ms per tick is HZ = 100.' },
        { id: '1us',  label: '1 µs',  why: 'Microsecond precision needs hrtimers; jiffies only count whole ticks.' },
      ],
      hint: 'Divide one second by HZ.',
      solution: ['1 s ÷ 250 = 0.004 s = **4 ms**. Jiffies count whole ticks, so a jiffies-based timer can never be finer than one 4 ms tick.'],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 5. hrtimers ── */
    { id: 'hrtimers', title: 'High-resolution timers',
      scene(s) {
        const tickLine = s.line(60, 120, 900, 120, { color: C.muted, dash: true, visible: false });
        const tickDots = [];
        for (let i = 0; i < 8; i++) tickDots.push(s.dot(120 + i * 100, 120, { color: C.blue, r: 7, visible: false }));
        const tickLabel = s.text('jiffies ticks, 4 ms apart', { x: 480, y: 150, size: 24, color: C.blue, visible: false, anchor: [0.5, 0] });

        // ticks sit at x = 120 + 100·k for t = 4k ms, so x = 195 is 3.0 ms and x = 347 is 9.08 ms
        const hrLine = s.line(60, 270, 900, 270, { color: C.green, visible: false });
        const hrDot1 = s.dot(195, 270, { color: C.green, r: 7, visible: false });
        const hrDot2 = s.dot(347, 270, { color: C.green, r: 7, visible: false });
        const hrT1 = s.text('3.0 ms', { x: 195, y: 240, size: 24, color: C.green, visible: false });
        const hrT2 = s.text('9.08 ms', { x: 347, y: 240, size: 24, color: C.green, visible: false });
        const hrLabel = s.text('hrtimers: expire anywhere between ticks', { x: 480, y: 292, size: 24, color: C.green, visible: false, anchor: [0.5, 0] });

        const code = s.code('struct hrtimer t;\nhrtimer_init(&t, CLOCK_MONOTONIC, HRTIMER_MODE_REL);\nt.function = my_callback;\n/* 500000 ns = 0.5 ms from now */\nhrtimer_start(&t, ns_to_ktime(500000), HRTIMER_MODE_REL);', {
          lang: 'c', x: 480, y: 360, size: 22, anchor: [0.5, 0], visible: false,
        });

        return { tickLine, tickDots, tickLabel, hrLine, hrDot1, hrDot2, hrT1, hrT2, hrLabel, code };
      },
      steps: [
        { say: 'Timers on the jiffies wheel can only fire on tick boundaries, four milliseconds apart.', do: (s, o) => s.all(o.tickLine.fadeIn(), ...o.tickDots.map((d) => d.fadeIn()), o.tickLabel.fadeIn()) },
        { say: 'High-resolution timers skip the tick: the kernel programs the timer hardware to interrupt exactly when the next one is due.', do: (s, o) => s.all(o.hrLine.draw(), o.hrDot1.draw(), o.hrDot2.draw(), o.hrLabel.fadeIn()) },
        { say: 'So they can fire anywhere between ticks — at 3 milliseconds, or 9.08 — and their times are set in nanoseconds.', do: (s, o) => s.all(o.hrDot1.indicate(), o.hrDot2.indicate(), o.hrT1.fadeIn(), o.hrT2.fadeIn()) },
        { say: 'Here\'s the kernel API: initialise the timer on a clock, give it a callback, then start it with a duration in nanoseconds — here, half a millisecond.', do: (s, o) => o.code.write() },
      ],
    },

    /* ── 6. clock-gettime ── */
    { id: 'clock-gettime', title: 'clock_gettime and the vDSO',
      scene(s) {
        const userBox   = s.rect(60, 40, 840, 210, { fill: FILL.blue, color: C.blue, radius: 8, visible: false });
        const userLabel = s.text('User space', { x: 80, y: 70, size: 26, color: C.blue, anchor: [0, 0.5], visible: false });
        const appBox    = s.rect(100, 110, 260, 110, { color: C.blue, radius: 8, visible: false });
        const appLabel  = s.text('your program', { x: 230, y: 165, size: 26, color: C.ink, visible: false });

        const kernBox   = s.rect(60, 330, 840, 90, { fill: FILL.red, color: C.red, radius: 8, visible: false });
        const kernLabel = s.text('Kernel', { x: 80, y: 375, size: 26, color: C.red, anchor: [0, 0.5], visible: false });

        const syscall    = s.arrow(230, 220, 230, 330, { color: C.red, visible: false });
        const syscallLbl = s.text('syscall (slow)', { x: 250, y: 275, size: 24, color: C.red, anchor: [0, 0.5], visible: false });

        const vdsoBox   = s.rect(580, 110, 280, 110, { fill: FILL.green, color: C.green, radius: 8, visible: false });
        const vdsoLabel = s.text('vDSO page', { x: 720, y: 145, size: 26, color: C.green, visible: false });
        const vdsoDesc  = s.text('shared time data', { x: 720, y: 188, size: 24, color: C.muted, visible: false });

        const fastArrow = s.arrow(360, 165, 580, 165, { color: C.green, visible: false });
        const fastLbl   = s.text('plain read', { x: 470, y: 140, size: 24, color: C.green, visible: false });
        const updArrow  = s.arrow(720, 330, 720, 220, { color: C.muted, dash: true, visible: false });
        const updLbl    = s.text('updated every tick', { x: 705, y: 275, size: 24, color: C.muted, anchor: [1, 0.5], visible: false });

        const code = s.code('struct timespec ts;\n/* via the vDSO: no syscall, ~20 ns */\nclock_gettime(CLOCK_MONOTONIC, &ts);', {
          lang: 'c', x: 480, y: 445, size: 22, anchor: [0.5, 0], visible: false,
        });

        return { userBox, userLabel, appBox, appLabel, kernBox, kernLabel, syscall, syscallLbl, vdsoBox, vdsoLabel, vdsoDesc, fastArrow, fastLbl, updArrow, updLbl, code };
      },
      steps: [
        { say: 'Normally, reading the clock would mean a system call: a switch from user space into the kernel and back.', do: async (s, o) => {
          await s.all(o.userBox.fadeIn(), o.userLabel.fadeIn(), o.appBox.fadeIn(), o.appLabel.fadeIn(), o.kernBox.fadeIn(), o.kernLabel.fadeIn());
          await s.all(o.syscall.draw(), o.syscallLbl.fadeIn());
        } },
        { say: 'Linux avoids that cost with the vDSO, a page the kernel maps into every process.', do: (s, o) => s.all(o.vdsoBox.fadeIn(), o.vdsoLabel.fadeIn(), o.vdsoDesc.fadeIn()) },
        { say: 'The kernel refreshes the time data in that page on every tick. Your program reads it, adds the hardware counter, and never leaves user mode.', do: async (s, o) => {
          await s.all(o.updArrow.draw(), o.updLbl.fadeIn());
          await s.all(o.fastArrow.draw(), o.fastLbl.fadeIn(), o.syscall.animate({ opacity: 0.3 }), o.syscallLbl.animate({ opacity: 0.3 }));
        } },
        { say: '`clock_gettime`{clock get time} with `CLOCK_MONOTONIC`{clock monotonic} goes through the vDSO and takes about twenty nanoseconds.', do: (s, o) => o.code.write() },
      ],
    },

    /* ── 7. blanks-timing ── */
    { id: 'blanks-timing', kind: 'blanks', title: 'Fill in the timing',
    say: 'Fill in the blanks.',
      prompt: 'Complete the sentences about Linux timing.',
      lines: [
        ['\\text{The kernel\'s tick counter is called }', { id: 'b1', answer: { type: 'text', value: 'jiffies', accept: ['jiffies'] }, width: 5 }, '\\text{.}'],
        ['\\text{With HZ = 250, each tick is }', { id: 'b2', answer: { type: 'number', value: '4' }, width: 2.2 }, '\\text{ ms.}'],
        ['\\text{High-resolution timers use the }', { id: 'b3', answer: { type: 'text', value: 'hrtimer', accept: ['hrtimer', 'hrtimers'] }, width: 5 }, '\\text{ subsystem.}'],
      ],
      solution: [
        '`jiffies`',
        '**4** (1000 ms ÷ 250)',
        '`hrtimer`: it programs the timer hardware directly for sub-tick precision.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 8. perf-counters ── */
    { id: 'perf-counters', title: 'Hardware performance counters',
      scene(s) {
        const cpuBox   = s.rect(160, 40, 640, 330, { fill: FILL.blue, color: C.blue, radius: 8, visible: false });
        const cpuLabel = s.text('CPU core: PMU counters', { x: 480, y: 78, size: 28, color: C.blue, visible: false });

        const regNames = ['cycles', 'instructions', 'cache-misses', 'branch-misses'];
        const regColors = [C.green, C.teal, C.orange, C.yellow];
        const after = ['1,873,402,115', '2,610,553,904', '9,841,276', '3,120,449'];
        const regs = regNames.map((name, i) => {
          const ry = 112 + i * 62;
          return {
            box: s.rect(200, ry, 560, 48, { color: regColors[i], radius: 4, visible: false }),
            label: s.text(name, { x: 220, y: ry + 24, size: 24, color: regColors[i], font: 'mono', anchor: [0, 0.5], visible: false }),
            val: s.text('0', { x: 740, y: ry + 24, size: 24, color: regColors[i], font: 'mono', anchor: [1, 0.5], visible: false }),
            end: s.text(after[i], { x: 740, y: ry + 24, size: 24, color: regColors[i], font: 'mono', anchor: [1, 0.5], visible: false }),
          };
        });

        const perfCmd = s.code('perf stat -e cycles,instructions,\\\n  cache-misses,branch-misses ./prog', {
          lang: 'sh', x: 480, y: 410, size: 24, anchor: [0.5, 0], visible: false,
        });

        return { cpuBox, cpuLabel, regs, perfCmd };
      },
      steps: [
        { say: 'Modern CPUs have a performance monitoring unit: hardware registers that count micro-architectural events.', do: (s, o) => s.all(o.cpuBox.fadeIn(), o.cpuLabel.fadeIn()) },
        { say: 'Each register tallies one event — cycles, instructions retired, cache misses, branch mispredictions.', do: (s, o) => s.stagger(o.regs.map((r) => () => s.all(r.box.fadeIn(), r.label.fadeIn(), r.val.fadeIn())), 300) },
        { say: 'The `perf`{perf} tool programs these counters, runs your program, and reads them back, with almost no overhead.', do: async (s, o) => {
          await o.perfCmd.write();
          await s.all(...o.regs.flatMap((r) => [r.val.fadeOut(), r.end.fadeIn()]));
        } },
      ],
    },

    /* ── 9. benchmarking ── */
    { id: 'benchmarking', title: 'Benchmarking pitfalls',
      scene(s) {
        const title = s.text('Pitfalls', { x: 480, y: 50, size: 36, color: C.red, visible: false, anchor: [0.5, 0] });

        const items = [
          { label: '1. Timer overhead', desc: 'Each clock_gettime costs ~20 ns → time many iterations, not one' },
          { label: '2. Frequency scaling', desc: '1.5–2.4 GHz with load and heat → use the performance governor' },
          { label: '3. Core migration', desc: 'Your thread moves cores → cold caches there; pin it with taskset' },
          { label: '4. Cold caches', desc: 'The first run fills caches and TLBs → discard warm-up runs' },
        ];
        const itemObjs = items.map((it, i) => {
          const iy = 120 + i * 112;
          return {
            lbl: s.text(it.label, { x: 80, y: iy, size: 30, color: C.yellow, anchor: [0, 0], visible: false }),
            desc: s.text(it.desc, { x: 80, y: iy + 42, size: 24, color: C.muted, anchor: [0, 0], visible: false, width: 800, align: 'left' }),
          };
        });

        return { title, itemObjs };
      },
      steps: [
        { say: 'Benchmarking on modern hardware is full of traps.', do: (s, o) => o.title.fadeIn() },
        { say: 'First, the timer call itself costs about twenty nanoseconds. Time something that short and you mostly measure the timer, so time many iterations.', do: (s, o) => s.all(o.itemObjs[0].lbl.fadeIn(), o.itemObjs[0].desc.fadeIn()) },
        { say: 'Second, frequency scaling: the Pi 5 runs anywhere from 1.5 to 2.4 gigahertz depending on load and temperature, so the same code takes different times. Fix the clock with the performance governor.', do: (s, o) => s.all(o.itemObjs[0].lbl.recolor(C.muted), o.itemObjs[1].lbl.fadeIn(), o.itemObjs[1].desc.fadeIn()) },
        { say: 'Third, the scheduler may migrate your thread to another core, where its caches are cold. Pin it to one core with `taskset`{task set}.', do: (s, o) => s.all(o.itemObjs[1].lbl.recolor(C.muted), o.itemObjs[2].lbl.fadeIn(), o.itemObjs[2].desc.fadeIn()) },
        { say: 'And fourth, the first run pays to fill the caches and TLBs, so it is slower than the rest. Throw away warm-up runs.', do: (s, o) => s.all(o.itemObjs[2].lbl.recolor(C.muted), o.itemObjs[3].lbl.fadeIn(), o.itemObjs[3].desc.fadeIn()) },
      ],
    },

    /* ── 10. workout-timing ── */
    { id: 'workout-timing', kind: 'workout', title: 'CPI and cache miss rate',
    say: 'Work it out.',
      ...WORKOUT,
      generate(rand) {
        return item({
          ins: rand.int(4, 16) * 100_000_000,
          cpi: rand.pick([0.5, 1, 1.5, 2, 2.5, 3]),
          refs: rand.int(2, 8) * 10_000_000,
          pct: rand.pick([2, 5, 10, 20, 25]),
        });
      },
    },

    /* ── 11. explain-time ── */
    { id: 'explain-time', kind: 'explain', title: 'Why both resolutions?',
    say: 'Explain it back.',
      prompt: 'Linux keeps both a coarse jiffies-based timer wheel and high-resolution timers. Why not use only hrtimers?',
      points: [
        'Timer-wheel timers are cheap: adding or cancelling one is O(1) bucket work, while an hrtimer goes into a per-CPU red-black tree (O(log n)) and may reprogram the timer hardware.',
        'Most kernel timeouts (network retransmits, device and I/O timeouts) only need millisecond precision, and most are cancelled before they ever fire.',
        'Coarse buckets let many timers expire in one wakeup, so an idle CPU wakes less often and saves power.',
        'hrtimers are kept for work that needs precise deadlines: nanosleep, POSIX interval timers, and the scheduler\'s high-resolution tick.',
      ],
    },

  ],
};
