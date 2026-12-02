import { C, FILL } from '../../lectern/src/core/stage.js';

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
        const rtcBox   = s.rect(80, 120, 200, 80, { fill: FILL.blue, radius: 8, visible: false });
        const rtcLabel = s.text('RTC', { x: 180, y: 150, size: 28, color: C.blue, visible: false });
        const rtcDesc  = s.text('battery-backed\nwall-clock time', { x: 180, y: 180, size: 16, color: C.muted, visible: false, align: 'center' });

        const pitBox   = s.rect(380, 120, 200, 80, { fill: FILL.red, radius: 8, visible: false });
        const pitLabel = s.text('System Timer', { x: 480, y: 150, size: 28, color: C.red, visible: false });
        const pitDesc  = s.text('periodic interrupt\n(PIT / APIC / ARM timer)', { x: 480, y: 180, size: 16, color: C.muted, visible: false, align: 'center' });

        const tscBox   = s.rect(680, 120, 200, 80, { fill: FILL.green, radius: 8, visible: false });
        const tscLabel = s.text('Perf Counter', { x: 780, y: 150, size: 28, color: C.green, visible: false });
        const tscDesc  = s.text('cycle-accurate\n(TSC / CNTVCT)', { x: 780, y: 180, size: 16, color: C.muted, visible: false, align: 'center' });

        const timeline = s.line(80, 300, 880, 300, { color: C.muted, dash: true });
        const bootNote = s.text('boot → RTC seeds system clock → timers take over', { x: 480, y: 330, size: 20, color: C.muted, anchor: [0.5, 0], visible: false });

        return { rtcBox, rtcLabel, rtcDesc, pitBox, pitLabel, pitDesc, tscBox, tscLabel, tscDesc, timeline, bootNote };
      },
      steps: [
        { say: 'Linux depends on three kinds of hardware clock.', do: (s, o) => s.all(o.rtcBox.fadeIn(), o.rtcLabel.fadeIn(), o.rtcDesc.fadeIn()) },
        { say: 'The RTC keeps wall-clock time even when the machine is off.', do: (s, o) => o.rtcBox.indicate() },
        { say: 'A system timer fires periodic interrupts — the heartbeat of the kernel.', do: (s, o) => s.all(o.pitBox.fadeIn(), o.pitLabel.fadeIn(), o.pitDesc.fadeIn()) },
        { say: 'And a performance counter register counts individual CPU cycles.', do: (s, o) => s.all(o.tscBox.fadeIn(), o.tscLabel.fadeIn(), o.tscDesc.fadeIn()) },
        { say: 'At boot the RTC seeds the system clock, then the timers take over.', do: (s, o) => s.all(o.timeline.fadeIn(), o.bootNote.fadeIn()) },
      ],
    },

    /* ── 2. jiffies-hz ── */
    { id: 'jiffies-hz', title: 'Jiffies and HZ',
      scene(s) {
        const title = s.text('jiffies', { x: 480, y: 60, size: 36, color: C.blue, font: 'mono', visible: false });

        const counter = s.text('0', { x: 480, y: 160, size: 60, color: C.blue, font: 'mono', visible: false });

        const tickArrow = s.arrow(480, 200, 480, 260, { color: C.yellow });
        const tickLabel = s.text('every tick', { x: 540, y: 230, size: 20, color: C.yellow, visible: false });

        const hzCode = s.code('#define HZ 250   /* ticks per second */\n/* tick period = 1/250 = 4 ms */\nunsigned long volatile jiffies;', {
          lang: 'c', x: 480, y: 340, size: 22, anchor: [0.5, 0], visible: false,
        });

        const mathNote = s.text('1 tick = 1/HZ = 4 ms', { x: 480, y: 500, size: 24, color: C.green, visible: false, anchor: [0.5, 0] });

        return { title, counter, tickArrow, tickLabel, hzCode, mathNote };
      },
      steps: [
        { say: 'The kernel maintains a global counter called `jiffies`{jiffies}.', do: (s, o) => s.all(o.title.fadeIn(), o.counter.fadeIn()) },
        { say: 'Every timer interrupt — called a tick — increments it by one.', do: (s, o) => s.all(o.tickArrow.draw(), o.tickLabel.fadeIn()) },
        { say: 'The constant `HZ`{H Z} sets how many ticks happen per second.', do: (s, o) => o.hzCode.write() },
        { say: 'With `HZ`{H Z} equal to 250, each tick is four milliseconds — the finest resolution jiffies can offer.', do: (s, o) => o.mathNote.fadeIn() },
      ],
    },

    /* ── 3. timer-wheel ── */
    { id: 'timer-wheel', title: 'The timer wheel',
      scene(s) {
        const buckets = [];
        const labels = [];
        for (let i = 0; i < 8; i++) {
          const bx = 120 + i * 95;
          buckets.push(s.rect(bx, 160, 80, 220, { fill: i < 4 ? FILL.blue : FILL.red, radius: 6, visible: false }));
          labels.push(s.text(`${i * 4}–${(i + 1) * 4 - 1} ms`, { x: bx + 40, y: 400, size: 14, color: C.muted, visible: false, anchor: [0.5, 0] }));
        }

        const wheelTitle = s.text('Timer Wheel — coarse buckets by expiry', { x: 480, y: 80, size: 26, color: C.blue, visible: false, anchor: [0.5, 0] });

        const timer1 = s.dot(160, 200, { color: C.yellow, r: 8 });
        const timer2 = s.dot(160, 230, { color: C.yellow, r: 8 });
        const timer3 = s.dot(540, 200, { color: C.orange, r: 8 });

        const expNote = s.text('Timers cascade from coarse → fine as expiry nears', { x: 480, y: 480, size: 20, color: C.muted, visible: false, anchor: [0.5, 0] });

        return { buckets, labels, wheelTitle, timer1, timer2, timer3, expNote };
      },
      steps: [
        { say: 'The kernel organises pending timers into a timer wheel — an array of buckets sorted by expiry.', do: (s, o) => s.all(o.wheelTitle.fadeIn(), ...o.buckets.map(b => b.fadeIn())) },
        { say: 'Each bucket covers a range of ticks.', do: (s, o) => s.all(...o.labels.map(l => l.fadeIn())) },
        { say: 'Timers that expire soon land in fine-grained near buckets.', do: (s, o) => s.all(o.timer1.fadeIn(), o.timer2.fadeIn()) },
        { say: 'Far-off timers go in coarser outer buckets and cascade inward as their deadline approaches.', do: (s, o) => s.all(o.timer3.fadeIn(), o.expNote.fadeIn()) },
      ],
    },

    /* ── 4. try-resolution ── */
    { id: 'try-resolution', kind: 'try', title: 'Timer resolution',
    say: 'Your turn.',
      prompt: 'If `HZ`{H Z} is 250, what is the finest timer resolution the jiffies counter can express?',
      answer: { type: 'choice', value: '4ms' },
      choices: [
        { id: '1ms',  label: '1 ms',  why: '1 ms would require HZ = 1000.' },
        { id: '4ms',  label: '4 ms',  why: 'Correct — 1/250 s = 4 ms per tick.' },
        { id: '10ms', label: '10 ms', why: '10 ms would correspond to HZ = 100.' },
        { id: '1us',  label: '1 µs',  why: 'Microsecond precision needs hrtimers, not jiffies.' },
      ],
      hint: 'Divide one second by HZ.',
      solution: ['1 s ÷ 250 = 0.004 s = **4 ms**. Any event shorter than one tick is invisible to the jiffies counter.'],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 5. hrtimers ── */
    { id: 'hrtimers', title: 'High-resolution timers',
      scene(s) {
        const tickLine = s.line(60, 180, 900, 180, { color: C.muted, dash: true });
        const tickDots = [];
        for (let i = 0; i < 8; i++) {
          tickDots.push(s.dot(120 + i * 100, 180, { color: C.blue, r: 6 }));
        }
        const tickLabel = s.text('jiffies ticks (4 ms apart)', { x: 480, y: 210, size: 18, color: C.muted, visible: false, anchor: [0.5, 0] });

        const hrLine = s.line(60, 340, 900, 340, { color: C.green });
        const hrDot1 = s.dot(195, 340, { color: C.green, r: 6 });
        const hrDot2 = s.dot(347, 340, { color: C.green, r: 6 });
        const hrLabel = s.text('hrtimer — fires between ticks, nanosecond precision', { x: 480, y: 370, size: 18, color: C.green, visible: false, anchor: [0.5, 0] });

        const code = s.code('struct hrtimer timer;\nhrtimer_init(&timer, CLOCK_MONOTONIC,\n             HRTIMER_MODE_REL);\nhrtimer_start(&timer, ns_to_ktime(500000),\n              HRTIMER_MODE_REL);', {
          lang: 'c', x: 480, y: 440, size: 20, anchor: [0.5, 0], visible: false,
        });

        return { tickLine, tickDots, tickLabel, hrLine, hrDot1, hrDot2, hrLabel, code };
      },
      steps: [
        { say: 'Jiffies-based timers can only fire on tick boundaries.', do: (s, o) => s.all(o.tickLine.fadeIn(), ...o.tickDots.map(d => d.fadeIn()), o.tickLabel.fadeIn()) },
        { say: 'High-resolution timers bypass the tick entirely and program the hardware directly.', do: (s, o) => s.all(o.hrLine.draw(), o.hrDot1.fadeIn(), o.hrDot2.fadeIn(), o.hrLabel.fadeIn()) },
        { say: 'They can fire at arbitrary points between ticks — with nanosecond resolution.', do: (s, o) => s.all(o.hrDot1.indicate(), o.hrDot2.indicate()) },
        { say: 'Here is the kernel API — initialise, then start with a duration in nanoseconds.', do: (s, o) => o.code.write() },
      ],
    },

    /* ── 6. clock-gettime ── */
    { id: 'clock-gettime', title: 'clock_gettime and the vDSO',
      scene(s) {
        const userBox   = s.rect(100, 60, 340, 200, { fill: FILL.blue, radius: 8, visible: false });
        const userLabel = s.text('User Space', { x: 270, y: 90, size: 24, color: C.blue, visible: false });

        const kernBox   = s.rect(100, 340, 340, 200, { fill: FILL.red, radius: 8, visible: false });
        const kernLabel = s.text('Kernel', { x: 270, y: 370, size: 24, color: C.red, visible: false });

        const syscall   = s.arrow(270, 260, 270, 340, { color: C.red });
        const syscallLbl = s.text('syscall (slow)', { x: 290, y: 300, size: 18, color: C.red, visible: false });

        const vdsoBox   = s.rect(540, 60, 340, 200, { fill: FILL.green, radius: 8, visible: false });
        const vdsoLabel = s.text('vDSO page', { x: 710, y: 90, size: 24, color: C.green, visible: false });
        const vdsoDesc  = s.text('kernel maps time data\ninto user address space', { x: 710, y: 140, size: 18, color: C.muted, visible: false, align: 'center' });

        const fastArrow = s.arrow(710, 160, 710, 220, { color: C.green });
        const fastLbl   = s.text('pure read — no syscall!', { x: 710, y: 240, size: 18, color: C.green, visible: false });

        const code = s.code('struct timespec ts;\nclock_gettime(CLOCK_MONOTONIC, &ts);\n/* resolved via vDSO — ~20 ns */', {
          lang: 'c', x: 710, y: 420, size: 20, anchor: [0.5, 0], visible: false,
        });

        return { userBox, userLabel, kernBox, kernLabel, syscall, syscallLbl, vdsoBox, vdsoLabel, vdsoDesc, fastArrow, fastLbl, code };
      },
      steps: [
        { say: 'Normally reading the clock means a system call from user space into the kernel.', do: (s, o) => s.all(o.userBox.fadeIn(), o.userLabel.fadeIn(), o.kernBox.fadeIn(), o.kernLabel.fadeIn(), o.syscall.draw(), o.syscallLbl.fadeIn()) },
        { say: 'Linux avoids that overhead with the vDSO — a kernel page mapped into every process.', do: (s, o) => s.all(o.vdsoBox.fadeIn(), o.vdsoLabel.fadeIn(), o.vdsoDesc.fadeIn()) },
        { say: 'The kernel updates the time data on each tick. User code just reads memory — no mode switch needed.', do: (s, o) => s.all(o.fastArrow.draw(), o.fastLbl.fadeIn()) },
        { say: '`clock_gettime`{clock get time} with `CLOCK_MONOTONIC`{clock monotonic} resolves through the vDSO in about twenty nanoseconds.', do: (s, o) => o.code.write() },
      ],
    },

    /* ── 7. blanks-timing ── */
    { id: 'blanks-timing', kind: 'blanks', title: 'Fill in the timing',
    say: 'Fill in the blanks.',
      prompt: 'Complete the sentences about Linux timing.',
      lines: [
      ["The kernel tick counter is called ", { id: "b1", answer: { type: "text", value: "jiffies", accept: ["jiffies"] }, width: 5 }, "."],
      ["With HZ=250, each tick is ", { id: "b2", answer: { type: "text", value: "4", accept: ["4"] }, width: 2 }, " ms."],
      ["High-resolution timers use the ", { id: "b3", answer: { type: "text", value: "hrtimer", accept: ["hrtimer"] }, width: 5 }, " subsystem."],
    ],
      solution: [
        '`jiffies`{jiffies}',
        '**4** (1000 ÷ 250)',
        '`hrtimer`{h r timer} — they program the hardware directly for sub-tick precision.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 8. perf-counters ── */
    { id: 'perf-counters', title: 'Hardware performance counters',
      scene(s) {
        const cpuBox   = s.rect(300, 60, 360, 120, { fill: FILL.blue, radius: 8, visible: false });
        const cpuLabel = s.text('CPU core', { x: 480, y: 100, size: 28, color: C.blue, visible: false });

        const regs = [];
        const regNames = ['cycles', 'instructions', 'cache-misses', 'branch-misses'];
        const regColors = [C.green, C.teal, C.orange, C.yellow];
        for (let i = 0; i < 4; i++) {
          const ry = 230 + i * 60;
          regs.push({
            box: s.rect(300, ry, 360, 45, { fill: FILL.blue, radius: 4, visible: false }),
            label: s.text(regNames[i], { x: 380, y: ry + 22, size: 20, color: regColors[i], font: 'mono', visible: false }),
            val: s.text('0', { x: 600, y: ry + 22, size: 20, color: regColors[i], font: 'mono', visible: false }),
          });
        }

        const perfCmd = s.code('perf stat -e cycles,instructions,\\\n  cache-misses,branch-misses ./prog', {
          lang: 'sh', x: 480, y: 520, size: 20, anchor: [0.5, 0], visible: false,
        });

        return { cpuBox, cpuLabel, regs, perfCmd };
      },
      steps: [
        { say: 'Modern CPUs have dedicated hardware registers that count micro-architectural events.', do: (s, o) => s.all(o.cpuBox.fadeIn(), o.cpuLabel.fadeIn()) },
        { say: 'Each register tallies a specific event — cycles, instructions retired, cache misses, branch mispredictions.', do: (s, o) => s.all(...o.regs.map(r => s.all(r.box.fadeIn(), r.label.fadeIn(), r.val.fadeIn()))) },
        { say: 'The `perf`{perf} tool reads these counters with minimal overhead.', do: (s, o) => o.perfCmd.write() },
      ],
    },

    /* ── 9. benchmarking ── */
    { id: 'benchmarking', title: 'Benchmarking pitfalls',
      scene(s) {
        const title = s.text('Pitfalls', { x: 480, y: 60, size: 36, color: C.red, visible: false, anchor: [0.5, 0] });

        const items = [
          { label: '1. Timer overhead', desc: 'clock_gettime itself takes ~20 ns — dominates short measurements' },
          { label: '2. Frequency scaling', desc: 'Turbo boost changes MHz mid-run → unstable cycle counts' },
          { label: '3. Core migration', desc: 'Thread moves to another core → TSC may jump' },
          { label: '4. Cold caches', desc: 'First run fills caches — subsequent runs are faster' },
        ];
        const itemObjs = items.map((it, i) => {
          const iy = 130 + i * 110;
          return {
            lbl: s.text(it.label, { x: 100, y: iy, size: 24, color: C.yellow, visible: false }),
            desc: s.text(it.desc, { x: 100, y: iy + 32, size: 18, color: C.muted, visible: false, width: 760 }),
          };
        });

        return { title, itemObjs };
      },
      steps: [
        { say: 'Benchmarking on modern hardware is full of traps.', do: (s, o) => o.title.fadeIn() },
        { say: 'First, the timer call itself takes about twenty nanoseconds — if you are measuring something that short, the overhead dominates.', do: (s, o) => s.all(o.itemObjs[0].lbl.fadeIn(), o.itemObjs[0].desc.fadeIn()) },
        { say: 'Second, frequency scaling means the CPU may turbo-boost mid-benchmark, changing your cycle counts.', do: (s, o) => s.all(o.itemObjs[1].lbl.fadeIn(), o.itemObjs[1].desc.fadeIn()) },
        { say: 'Third, the OS might migrate your thread to a different core, causing the cycle counter to jump.', do: (s, o) => s.all(o.itemObjs[2].lbl.fadeIn(), o.itemObjs[2].desc.fadeIn()) },
        { say: 'And fourth, cold caches on the first run make it slower than all subsequent runs.', do: (s, o) => s.all(o.itemObjs[3].lbl.fadeIn(), o.itemObjs[3].desc.fadeIn()) },
      ],
    },

    /* ── 10. workout-timing ── */
    { id: 'workout-timing', kind: 'workout', title: 'CPI and cache miss rate',
    say: 'Work it out.',
      prompt: 'A `perf stat`{perf stat} run reports:\n- 2,400,000,000 cycles\n- 1,200,000,000 instructions\n- 50,000,000 cache references\n- 5,000,000 cache misses\n\nCalculate the **CPI** (cycles per instruction) and the **cache miss rate** (%).',
      answer: { type: 'proof' },
      hints: [
        'CPI = cycles ÷ instructions',
        'Cache miss rate = cache misses ÷ cache references × 100',
      ],
      solution: [
        '**CPI** = 2,400,000,000 ÷ 1,200,000,000 = **2.0**',
        '**Cache miss rate** = 5,000,000 ÷ 50,000,000 × 100 = **10 %**',
        'A CPI of 2 means the pipeline stalls frequently — the 10 % cache miss rate is a likely cause.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 11. explain-time ── */
    { id: 'explain-time', kind: 'explain', title: 'Why both resolutions?',
    say: 'Explain it back.',
      prompt: 'Linux keeps both a coarse jiffies counter and high-resolution timers. Why not use only hrtimers?',
      points: [
        'Jiffies are cheap — a single global counter updated by the tick interrupt with no per-timer hardware programming.',
        'Most kernel timeouts (TCP retransmit, scheduling slices) only need millisecond precision; jiffies are fine.',
        'hrtimers must program a hardware comparator for each event, costing more per timer.',
        'The timer wheel batches coarse-grained work efficiently; hrtimers are reserved for latency-critical paths like POSIX interval timers and multimedia deadlines.',
        'Using jiffies where precision is not needed saves power — the CPU can stay in deep sleep longer between ticks.',
      ],
    },

  ],
};
