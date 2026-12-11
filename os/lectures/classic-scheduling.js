/**
 * Supplementary lecture · Classic Scheduling Policies (OSTEP 7).
 * FIFO, SJF, STCF, Round Robin; turnaround and response time metrics;
 * convoy effect; Gantt chart visualization.
 *
 * Every schedule, Gantt bar, average and answer key comes from `run()` below (a unit-step simulator).
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- the model

/**
 * Runs `jobs` ([{ id, arrival, burst }], listed in queue order) under a policy, one time unit at a time.
 * fifo: arrival order, no preemption · sjf: shortest burst among arrived jobs, no preemption ·
 * stcf: shortest remaining time, preempts only for a strictly shorter job · rr: FIFO queue, `quantum` units
 * per turn; a job that arrives during a slice queues ahead of the job that slice preempts.
 * Ties go to the job that has waited in the queue longest.
 * → { segs: [{ id, start, end }], done: { id: completion }, first: { id: first run }, turn, resp, end }
 */
function run(jobs, policy, quantum = Infinity) {
  const arrivals = [...jobs].sort((a, b) => a.arrival - b.arrival);
  const rem = new Map(jobs.map((j) => [j.id, j.burst]));
  const ready = [];
  const segs = [];
  const done = {};
  const first = {};
  const takeShortest = () => {
    let k = 0;
    for (let i = 1; i < ready.length; i++) if (rem.get(ready[i]) < rem.get(ready[k])) k = i;
    return ready.splice(k, 1)[0];
  };
  let cur = null;
  let slice = 0;
  let next = 0;
  for (let t = 0; rem.size; t++) {
    while (next < arrivals.length && arrivals[next].arrival <= t) ready.push(arrivals[next++].id);
    if (cur && policy === 'rr' && slice === quantum) { ready.push(cur); cur = null; }
    if (cur && policy === 'stcf' && ready.some((id) => rem.get(id) < rem.get(cur))) { ready.push(cur); cur = null; }
    if (!cur && ready.length) {
      cur = policy === 'sjf' || policy === 'stcf' ? takeShortest() : ready.shift();
      slice = 0;
    }
    if (!cur) continue;
    first[cur] ??= t;
    const last = segs.at(-1);
    if (last && last.id === cur && last.end === t) last.end = t + 1;
    else segs.push({ id: cur, start: t, end: t + 1 });
    rem.set(cur, rem.get(cur) - 1);
    slice++;
    if (rem.get(cur) === 0) { rem.delete(cur); done[cur] = t + 1; cur = null; }
  }
  const turn = jobs.map((j) => done[j.id] - j.arrival);
  const resp = jobs.map((j) => first[j.id] - j.arrival);
  return { segs, done, first, turn, resp, end: segs.at(-1).end };
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
/** A value rounded to 2 decimals for display ("14.33", "7.5", "16"). */
const dec = (v) => String(Number(v.toFixed(2)));
/** "= 16", "= 7.5" or "\approx 14.33" */
const eqTex = (v) => `${Number(v.toFixed(2)) === v ? '=' : '\\approx'} ${dec(v)}`;
/** "avg turnaround = (10 + 15 + 18)/3 ≈ 14.33" as TeX; `terms` are the TeX of each job's value. */
const avgTex = (what, terms, values) =>
  `\\text{avg ${what}} = \\frac{${terms.join(' + ')}}{${values.length}} ${eqTex(mean(values))}`;
/** Same average on one line: "avg response = (0 + 2 + 4)/3 = 2". */
const avgInlineTex = (what, terms, values) =>
  `\\text{avg ${what}} = (${terms.join(' + ')})/${values.length} ${eqTex(mean(values))}`;
/** Each job's turnaround written as completion − arrival (just the completion when it arrived at 0). */
const turnTerms = (jobs, r) => jobs.map((j) => (j.arrival ? `(${r.done[j.id]} - ${j.arrival})` : String(r.done[j.id])));
const job = (id, arrival, burst) => ({ id, arrival, burst });

const FIFO_JOBS = [job('A', 0, 10), job('B', 0, 5), job('C', 0, 3)];
const FIFO = run(FIFO_JOBS, 'fifo');
const SJF = run(FIFO_JOBS, 'sjf');
const CONVOY_JOBS = [job('A', 0, 100), job('B', 0, 1), job('C', 0, 1)];
const CONVOY = run(CONVOY_JOBS, 'fifo');
const STCF_JOBS = [job('A', 0, 10), job('B', 2, 4), job('C', 4, 2)];
const STCF = run(STCF_JOBS, 'stcf');
const STCF_AS_SJF = run(STCF_JOBS, 'sjf');
const RR_JOBS = [job('A', 0, 6), job('B', 0, 6), job('C', 0, 6)];
const RR_Q = 2;
const RR = run(RR_JOBS, 'rr', RR_Q);
const RR_AS_FIFO = run(RR_JOBS, 'fifo');

// try-fifo
const TF_JOBS = [job('P', 0, 8), job('Q', 0, 4), job('R', 0, 2)];
const TF = run(TF_JOBS, 'fifo');
const TF_SJF = run(TF_JOBS, 'sjf');
// try-rr
const TR_JOBS = [job('X', 0, 9), job('Y', 0, 6), job('Z', 0, 3)];
const TR = run(TR_JOBS, 'rr', 3);
const TR_SLICE_END = TR_JOBS.map((j) => TR.segs.find((g) => g.id === j.id).end);

// ---------------------------------------------------------------- workout (fixed problem + New numbers)

const WORKOUT_JOBS = [job('A', 0, 7), job('B', 2, 4), job('C', 4, 1), job('D', 5, 3)];

const segText = (segs) => segs.map((g) => `${g.id} (${g.start}–${g.end})`).join(', ');

function sjfItem(jobs) {
  const r = run(jobs, 'sjf');
  const [a, ...rest] = r.segs;
  const later = rest.map((g) => jobs.find((j) => j.id === g.id));
  const total = sum(r.turn);
  return {
    prompt: [
      'Four jobs run under **non-preemptive SJF**:',
      ...jobs.map((j) => `- ${j.id}: arrives at ${j.arrival}, burst = ${j.burst}`),
      '',
      'Sketch the Gantt chart, then enter the **average turnaround time**. (Non-preemptive: a running job keeps the CPU until it finishes; only then does the scheduler pick the shortest waiting job.)',
    ].join('\n'),
    answer: { type: 'number', value: `${total}/${jobs.length}` },
    hints: [
      `Only ${a.id} has arrived at time 0, and SJF never preempts, so ${a.id} runs 0–${a.end}. Which jobs are waiting at time ${a.end}?`,
      `By time ${a.end}, ${jobs.slice(1).map((j) => j.id).join(', ')} have all arrived. Each time the CPU frees up, run the waiting job with the shortest burst.`,
      `Gantt: ${segText(r.segs)}. Turnaround = completion − arrival for each job.`,
    ],
    solution: [
      `${a.id} is the only job at time 0, so it runs first: **${a.id} (0–${a.end})**.`,
      `At time ${a.end}, ${later.map((j) => `${j.id} (burst ${j.burst})`).join(', ')} are all waiting. Shortest first: ${rest.map((g) => `**${g.id} (${g.start}–${g.end})**`).join(', then ')}.`,
      `Turnaround: ${r.segs.map((g) => { const j = jobs.find((x) => x.id === g.id); return `${j.id} = ${g.end} − ${j.arrival} = ${g.end - j.arrival}`; }).join(', ')}.`,
      `Average = (${r.segs.map((g) => r.turn[jobs.findIndex((j) => j.id === g.id)]).join(' + ')}) / ${jobs.length} = ${total}/${jobs.length} = **${dec(total / jobs.length)}**.`,
    ],
  };
}

/** A variant where B, C, D all arrive while A runs, with distinct bursts in a non-arrival order. */
function sjfVariant(rand) {
  for (;;) {
    const a = rand.int(5, 9);
    const arr = [rand.int(1, 2), rand.int(3, 4), rand.int(4, a - 1)].sort((x, y) => x - y);
    const bursts = [rand.int(1, 6), rand.int(1, 6), rand.int(1, 6)];
    if (new Set(bursts).size < 3) continue;
    if (bursts[0] < bursts[1] && bursts[1] < bursts[2]) continue; // SJF order would equal FIFO order
    return [job('A', 0, a), job('B', arr[0], bursts[0]), job('C', arr[1], bursts[1]), job('D', arr[2], bursts[2])];
  }
}

const WORKOUT = sjfItem(WORKOUT_JOBS);

// ---------------------------------------------------------------- layout helpers

const L = { anchor: [0, 0.5] };
const R = { anchor: [1, 0.5] };
const JOB_COLORS = { A: C.blue, B: C.red, C: C.teal, D: C.orange };
const BAR_Y = 250;   // Gantt bar top
const BAR_H = 56;    // Gantt bar height
const AXIS_Y = 318;  // time axis

/** Job table (Job · Arrival · Burst) centered at the top of the stage; each row in its job's color. */
function jobTable(s, jobs) {
  const cols = [350, 480, 610];
  const cell = (str, x, y, color, extra = {}) => s.text(str, { x, y, size: 26, color, visible: false, ...extra });
  const head = ['Job', 'Arrival', 'Burst'].map((h, i) => cell(h, cols[i], 60, C.muted, { weight: 'bold' }));
  const rows = jobs.flatMap((j, r) => [j.id, j.arrival, j.burst].map((v, i) => cell(String(v), cols[i], 98 + r * 34, JOB_COLORS[j.id], { weight: i ? undefined : 'bold' })));
  const mobs = [...head, ...rows];
  return { mobs, show: () => Promise.all(mobs.map((m) => m.fadeIn())) };
}

/** One Gantt bar: tinted rect + centered label (no label when `label` is null). */
function ganttBar(s, x, w, label, color) {
  const r = s.rect(x, BAR_Y, w, BAR_H, { color, radius: 4, width: 2, fill: `color-mix(in srgb, ${color} 22%, transparent)`, visible: false });
  const t = label ? s.text(label, { x: x + w / 2, y: BAR_Y + BAR_H / 2, size: 26, color, weight: 'bold', visible: false }) : null;
  return { r, t };
}

/** Gantt bars of a schedule, `sc` px per time unit from x = `ox`. */
const ganttBars = (s, segs, sc, ox, labels = true) =>
  segs.map((g) => ganttBar(s, ox + g.start * sc, (g.end - g.start) * sc, labels ? g.id : null, JOB_COLORS[g.id]));

/** Time axis: arrow plus tick marks and labels at `ticks` = [[x, label], …]. */
function timeAxis(s, x1, x2, ticks) {
  const line = s.arrow(x1, AXIS_Y, x2, AXIS_Y, { color: C.muted, width: 2, visible: false });
  const marks = ticks.map(([x, label]) => ({
    mark: s.line(x, AXIS_Y, x, AXIS_Y + 10, { color: C.muted, width: 2, visible: false }),
    lbl: s.text(String(label), { x, y: AXIS_Y + 30, size: 24, color: C.muted, visible: false }),
  }));
  return { line, marks };
}

/** Ticks at every segment boundary of a schedule. */
const boundaryTicks = (segs, sc, ox) =>
  [...new Set(segs.flatMap((g) => [g.start, g.end]))].sort((a, b) => a - b).map((t) => [ox + t * sc, t]);

async function showBars(s, bars) {
  for (const b of bars) await s.all(b.r.draw(), b.t?.fadeIn());
}

const showTicks = (s, axis, a = 0, b = axis.marks.length) =>
  s.all(...axis.marks.slice(a, b).flatMap((t) => [t.mark.fadeIn(), t.lbl.fadeIn()]));

/** Table + Gantt chart (bars, axis) for a schedule at `sc` px/unit from `ox`. */
function ganttScene(s, jobs, r, { sc = 40, ox = 120, ticks } = {}) {
  const table = jobTable(s, jobs);
  const bars = ganttBars(s, r.segs, sc, ox);
  const axis = timeAxis(s, ox - 10, ox + (r.end + 1) * sc, ticks ?? boundaryTicks(r.segs, sc, ox));
  return { table, bars, axis };
}

/** Draws the axis, the bars in time order, then the tick labels. */
async function drawGantt(s, o, bars = o.bars) {
  await o.axis.line.draw();
  await showBars(s, bars);
  await showTicks(s, o.axis);
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'classic-scheduling',
  title: 'Classic scheduling policies',
  goals: [
    'Understand FIFO, SJF, STCF, and Round Robin scheduling policies',
    'Compute turnaround time and response time for each policy',
    'Identify the convoy effect and explain when it hurts',
    'Read and construct Gantt chart visualizations of schedules',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'metrics',
      title: 'Turnaround and response time',
      scene(s) {
        const ttLabel = s.tex('T_{\\text{turnaround}} = T_{\\text{completion}} - T_{\\text{arrival}}', { x: 480, y: 70, size: 36, color: C.blue, visible: false });
        const ttDesc = s.text('From arrival to completion.', { x: 480, y: 118, size: 26, color: C.muted, visible: false });
        const rtLabel = s.tex('T_{\\text{response}} = T_{\\text{first run}} - T_{\\text{arrival}}', { x: 480, y: 180, size: 36, color: C.red, visible: false });
        const rtDesc = s.text('From arrival to the first time on the CPU.', { x: 480, y: 228, size: 26, color: C.muted, visible: false });

        // one job on a timeline
        const ax = { arrival: 160, first: 400, done: 760 };
        const axisLine = s.arrow(80, 450, 880, 450, { color: C.muted, width: 2, visible: false });
        const mark = (x, label, color) => ({
          m: s.line(x, 430, x, 470, { color, width: 3, visible: false }),
          t: s.text(label, { x, y: 494, size: 26, color, visible: false }),
        });
        const marks = [mark(ax.arrival, 'arrival', C.ink), mark(ax.first, 'first run', C.red), mark(ax.done, 'completion', C.blue)];
        const respBrace = s.brace(ax.arrival, 420, ax.first, 420, { side: 'above', label: '\\text{response}', size: 28, color: C.red, visible: false });
        const turnBrace = s.brace(ax.arrival, 345, ax.done, 345, { side: 'above', label: '\\text{turnaround}', size: 28, color: C.blue, visible: false });
        return { ttLabel, ttDesc, rtLabel, rtDesc, axisLine, marks, respBrace, turnBrace };
      },
      steps: [
        {
          say: 'This is supplementary material, not part of the CSE 4202 schedule. How do you judge a scheduler? With two numbers. Turnaround time is how long a job takes from arrival to completion: $T_{\\text{turnaround}} = T_{\\text{completion}} - T_{\\text{arrival}}${turnaround time equals completion minus arrival}.',
          do: (s, o) => s.all(o.ttLabel.fadeIn(), o.ttDesc.fadeIn()),
        },
        {
          say: 'Response time is how long a job waits before it first gets the CPU: $T_{\\text{response}} = T_{\\text{first run}} - T_{\\text{arrival}}${response time equals first run minus arrival}.',
          do: (s, o) => s.all(o.rtLabel.fadeIn(), o.rtDesc.fadeIn()),
        },
        {
          say: 'Picture one job on a timeline. It arrives, waits in the queue, runs for the first time, and some time later completes.',
          do: async (s, o) => {
            await o.axisLine.draw();
            for (const k of o.marks) await s.all(k.m.fadeIn(), k.t.fadeIn());
          },
        },
        {
          say: 'Response time is the gap up to the first run. Turnaround stretches all the way to completion. Batch jobs care about turnaround; interactive jobs care about response.',
          do: async (s, o) => {
            await o.respBrace.draw();
            await o.turnBrace.draw();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'fifo',
      title: 'FIFO scheduling',
      scene(s) {
        const g = ganttScene(s, FIFO_JOBS, FIFO);
        const calc = s.tex(avgTex('turnaround', turnTerms(FIFO_JOBS, FIFO), FIFO.turn), { x: 480, y: 420, size: 34, color: C.blue, visible: false });
        return { ...g, calc };
      },
      steps: [
        {
          say: 'First In, First Out is the simplest policy: jobs run in arrival order, and a running job keeps the CPU until it finishes. Here are three jobs, all arriving at time zero.',
          do: (s, o) => o.table.show(),
        },
        {
          say: 'Job A runs first for 10 units, then B for 5, then C for 3. This picture is a Gantt chart: time runs left to right, one bar per stretch on the CPU.',
          do: (s, o) => drawGantt(s, o),
        },
        {
          say: 'Job A finishes at 10, B at 15, C at 18. All arrived at zero, so the average turnaround is 10 plus 15 plus 18 over 3, about 14.33. Not great: B and C spent most of that time waiting behind A.',
          do: (s, o) => o.calc.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'convoy',
      title: 'The convoy effect',
      scene(s) {
        // 7 px per unit: A is 700 px wide, B and C are 7 px slivers at its right end
        const sc = 7; const ox = 90;
        const table = jobTable(s, CONVOY_JOBS);
        const bars = CONVOY.segs.map((g, i) => ganttBar(s, ox + g.start * sc, (g.end - g.start) * sc, i ? null : g.id, JOB_COLORS[g.id]));
        const axis = timeAxis(s, ox - 10, ox + 108 * sc, [[ox, 0], [ox + 50 * sc, 50], [ox + 100 * sc, 100]]);
        const bcX = ox + 101 * sc;
        const bcLbl = s.text('B and C: 1 unit each', { x: bcX, y: 206, size: 24, color: C.red, ...R, visible: false });
        const bcArrow = s.arrow(bcX - 4, 222, bcX, BAR_Y - 6, { color: C.red, width: 2, visible: false });
        const calc = s.tex(avgTex('turnaround', turnTerms(CONVOY_JOBS, CONVOY), CONVOY.turn), { x: 480, y: 420, size: 34, color: C.blue, visible: false });
        const aside = s.text('Two 1-unit jobs wait 100 units behind job A: a convoy.', { x: 480, y: 486, size: 28, color: C.yellow, visible: false });
        return { table, bars, axis, bcLbl, bcArrow, calc, aside };
      },
      steps: [
        {
          say: 'Now a worse case. Job A needs 100 units, while B and C each need just 1. All three arrive at time zero, with A first in line.',
          do: (s, o) => o.table.show(),
        },
        {
          say: 'Under FIFO, A holds the CPU for 100 units. B and C sit in the queue the entire time, then run in two tiny slivers at the very end.',
          do: async (s, o) => {
            await drawGantt(s, o);
            await s.all(o.bcLbl.fadeIn(), o.bcArrow.draw());
          },
        },
        {
          say: 'Average turnaround: 100 plus 101 plus 102 over 3, which is 101. B and C need one unit of work each, yet wait 100 and 101 units. That is the convoy effect: short jobs stuck behind a long one.',
          do: async (s, o) => {
            await o.calc.fadeIn();
            await o.aside.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'try-fifo',
      kind: 'try',
      title: 'Compute FIFO turnaround',
      say: 'Your turn.',
      prompt: `Three jobs arrive at time 0 and run under FIFO in the order ${TF_JOBS.map((j) => j.id).join(' → ')}:\n${TF_JOBS.map((j) => `- ${j.id} (burst = ${j.burst})`).join('\n')}\n\nWhat is the average turnaround time?`,
      answer: { type: 'choice', value: 'C' },
      choices: [
        { id: 'A', label: dec(mean(TF_JOBS.map((j) => j.burst))), why: 'That is the average burst, the time each job spends running. Turnaround also counts the time a job waits for the jobs ahead of it.' },
        { id: 'B', label: dec(mean(TF_SJF.turn)), why: `That is the shortest-first order (${TF_SJF.segs.map((g) => g.id).join(' → ')}). FIFO keeps the order the jobs came in.` },
        { id: 'C', label: dec(mean(TF.turn)), why: `Correct. ${TF_JOBS.map((j) => `${j.id} finishes at ${TF.done[j.id]}`).join(', ')}, so the average is (${TF.turn.join(' + ')}) / 3 = ${sum(TF.turn)}/3 ≈ ${dec(mean(TF.turn))}.` },
        { id: 'D', label: dec(TF.end), why: `That is when the last job finishes, ${TF_JOBS.at(-1).id}'s turnaround alone. The average includes the earlier, shorter turnarounds.` },
      ],
      hint: `${TF.segs.map((g) => `${g.id} runs ${g.start}–${g.end}`).join(', ')}. Every job arrived at 0, so each turnaround is just its completion time.`,
      solution: [
        `Under FIFO the jobs run in order: ${TF.segs.map((g) => `${g.id} (${g.start}–${g.end})`).join(', ')}.`,
        `Turnaround = completion − arrival. All arrive at 0: ${TF_JOBS.map((j) => `${j.id} = ${TF.done[j.id]}`).join(', ')}.`,
        `Average = (${TF.turn.join(' + ')}) / 3 = ${sum(TF.turn)}/3 ≈ **${dec(mean(TF.turn))}**.`,
      ],
    },

    // ------------------------------------------------------------ 5
    {
      id: 'sjf',
      title: 'Shortest Job First (SJF)',
      scene(s) {
        const g = ganttScene(s, FIFO_JOBS, SJF);
        const calc = s.tex(avgTex('turnaround', turnTerms(FIFO_JOBS, SJF).reverse(), SJF.turn), { x: 480, y: 420, size: 34, color: C.green, visible: false });
        const vs = s.text(`FIFO on the same jobs: ${dec(mean(FIFO.turn))}. Shortest first cuts it by a third.`, { x: 480, y: 486, size: 28, color: C.muted, visible: false });
        return { ...g, calc, vs };
      },
      steps: [
        {
          say: 'Shortest Job First runs the shortest waiting job next. Same three jobs as before, but now the order is C with burst 3, then B with 5, then A with 10.',
          do: (s, o) => o.table.show(),
        },
        {
          say: 'The Gantt chart: C runs 0 to 3, B runs 3 to 8, A runs 8 to 18.',
          do: (s, o) => drawGantt(s, o),
        },
        {
          say: 'C finishes at 3, B at 8, A at 18. Average turnaround is 3 plus 8 plus 18 over 3, about 9.67, down from 14.33 under FIFO. When all jobs arrive together, SJF gives the lowest possible average turnaround.',
          do: async (s, o) => {
            await o.calc.fadeIn();
            await o.vs.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'stcf',
      title: 'STCF — preemptive SJF',
      scene(s) {
        const g = ganttScene(s, STCF_JOBS, STCF);
        const px = 120 + STCF.segs[1].start * 40;
        const preempt = s.text('preempt A', { x: px, y: 212, size: 24, color: C.yellow, visible: false });
        const preArrow = s.arrow(px, 226, px, BAR_Y - 4, { color: C.yellow, width: 2, visible: false });
        const calc = s.tex(avgTex('turnaround', turnTerms(STCF_JOBS, STCF), STCF.turn), { x: 480, y: 420, size: 34, color: C.green, visible: false });
        const vs = s.text(`Non-preemptive SJF here: A runs 0–${STCF_AS_SJF.done.A}, average ${dec(mean(STCF_AS_SJF.turn))}.`, { x: 480, y: 486, size: 28, color: C.muted, visible: false });
        return { ...g, preempt, preArrow, calc, vs };
      },
      steps: [
        {
          say: 'What if jobs arrive at different times? SJF cannot preempt, so a long job that starts first blocks everyone. Shortest Time-to-Completion First adds preemption. Here A arrives at 0 needing 10, B at time 2 needing 4, and C at time 4 needing 2.',
          do: (s, o) => o.table.show(),
        },
        {
          say: 'Job A starts at 0. At time 2, B arrives needing 4 units, less than the 8 that A still needs, so STCF preempts A and runs B.',
          do: async (s, o) => {
            await o.axis.line.draw();
            await showTicks(s, o.axis, 0, 2);
            await showBars(s, o.bars.slice(0, 1));
            await s.all(o.preempt.fadeIn(), o.preArrow.draw());
            await showBars(s, o.bars.slice(1, 2));
          },
        },
        {
          say: 'At time 4, C arrives needing 2, but B also has just 2 left. A tie does not preempt, so B finishes at 6. Then C runs to 8, and A resumes for its remaining 8 units, finishing at 16.',
          do: async (s, o) => {
            await showBars(s, o.bars.slice(2));
            await showTicks(s, o.axis, 2);
          },
        },
        {
          say: 'Turnaround: A is 16 minus 0, B is 6 minus 2, C is 8 minus 4. That is 24 over 3, exactly 8. Non-preemptive SJF would let A run to 10 first and average about 10.67.',
          do: async (s, o) => {
            await o.calc.fadeIn();
            await o.vs.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'blanks-policies',
      kind: 'blanks',
      title: 'Fill in: scheduling policies',
      say: 'Fill in the blanks.',
      prompt: 'Complete these sentences about scheduling policies.',
      lines: [
        ['\\text{Short jobs stuck behind a long one under FIFO: the }', { id: 'effect', answer: { type: 'text', accept: ['convoy', 'convoy effect'] }, hint: 'Think of slow traffic behind a truck.' }, '\\text{ effect.}'],
        [{ id: 'pre', chips: ['\\text{FIFO}', '\\text{STCF}', '\\text{RR}'], answer: '\\text{STCF}', hint: 'Which policy interrupts the running job when a shorter one arrives?' }, '\\text{ is SJF with preemption.}'],
        ['\\text{SJF minimizes average turnaround when all jobs }', { id: 'opt', chips: ['\\text{arrive together}', '\\text{have equal bursts}', '\\text{are interactive}'], answer: '\\text{arrive together}', hint: 'With staggered arrivals, a long early job can block a short later one.' }, '.'],
      ],
      solution: [
        'Under FIFO, short jobs queue behind a long one: the **convoy** effect.',
        '**STCF** is SJF with preemption: when a job arrives needing less time than the running job has left, it takes the CPU.',
        'SJF minimizes average turnaround when all jobs **arrive together**. With staggered arrivals a long job that started first holds the CPU, and STCF does better.',
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'round-robin',
      title: 'Round Robin',
      scene(s) {
        const g = ganttScene(s, RR_JOBS, RR);
        const turnCalc = s.tex(avgInlineTex('turnaround', RR.turn.map(String), RR.turn), { x: 480, y: 420, size: 30, color: C.blue, visible: false });
        const respCalc = s.tex(avgInlineTex('response', RR.resp.map(String), RR.resp), { x: 480, y: 466, size: 30, color: C.red, visible: false });
        const vs = s.text(`Back to back (FIFO): turnaround ${dec(mean(RR_AS_FIFO.turn))}, response ${dec(mean(RR_AS_FIFO.resp))}.`, { x: 480, y: 516, size: 28, color: C.muted, visible: false });
        return { ...g, turnCalc, respCalc, vs };
      },
      steps: [
        {
          say: 'Round Robin runs each job for a fixed time slice, the quantum, then moves it to the back of the queue. Here the quantum is 2, and three jobs arrive at time zero, each needing 6 units.',
          do: (s, o) => o.table.show(),
        },
        {
          say: 'We cycle: A, B, C, two units each, three times around. C finishes last, at 18.',
          do: (s, o) => drawGantt(s, o),
        },
        {
          say: 'Each job finishes in its last round: A at 14, B at 16, C at 18, an average turnaround of 16. But every job gets the CPU within 4 units: response times 0, 2 and 4, average 2.',
          do: (s, o) => s.all(o.turnCalc.fadeIn(), o.respCalc.fadeIn()),
        },
        {
          say: 'Run the same jobs back to back instead, and turnaround drops to 12 while average response jumps to 6. Round Robin buys response time with turnaround.',
          do: (s, o) => o.vs.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'rr-tradeoff',
      title: 'The quantum tradeoff',
      scene(s) {
        const col = (x, head, pro, con) => ({
          head: s.text(head, { x, y: 70, size: 30, color: C.ink, weight: 'bold', visible: false }),
          pro: s.text(pro, { x, y: 114, size: 26, color: C.green, visible: false }),
          con: s.text(con, { x, y: 152, size: 26, color: C.yellow, visible: false }),
        });
        const small = col(240, 'Small quantum', '✓ Quick response', '✗ Many context switches');
        const large = col(720, 'Large quantum', '✓ Few context switches', '✗ Slow response');

        // the same 8 units of work (A and B, 4 each) at the same scale, with switch overhead drawn muted
        const unit = 34; const sw = 0.35; const sy = 196; const sh = 34;
        const strip = (x0, pieces) => {
          const mobs = [];
          let x = x0;
          pieces.forEach((id, i) => {
            if (i) {
              mobs.push(s.rect(x, sy, sw * unit, sh, { color: C.muted, width: 0, fill: `color-mix(in srgb, ${C.muted} 45%, transparent)`, visible: false }));
              x += sw * unit;
            }
            const n = pieces.length === 2 ? 4 : 1;
            mobs.push(s.rect(x, sy, n * unit, sh, { color: JOB_COLORS[id], radius: 3, width: 2, fill: `color-mix(in srgb, ${JOB_COLORS[id]} 22%, transparent)`, visible: false }));
            x += n * unit;
          });
          return mobs;
        };
        const smallStrip = strip(62, ['A', 'B', 'A', 'B', 'A', 'B', 'A', 'B']);
        const largeStrip = strip(578, ['A', 'B']);
        const smallCap = s.text('quantum 1: 7 switches', { x: 240, y: 256, size: 24, color: C.muted, visible: false });
        const largeCap = s.text('quantum 4: 1 switch', { x: 720, y: 256, size: 24, color: C.muted, visible: false });

        const specArrow = s.arrow(100, 330, 860, 330, { color: C.muted, width: 3, visible: false });
        const specLeft = s.text('tiny quantum: all switching', { x: 100, y: 364, size: 24, color: C.muted, ...L, visible: false });
        const specRight = s.text('infinite quantum = FIFO', { x: 860, y: 364, size: 24, color: C.muted, ...R, visible: false });
        const specMid = s.text('sweet spot', { x: 480, y: 302, size: 26, color: C.yellow, weight: 'bold', visible: false });

        const note = s.text('A switch saves registers, changes address space, and leaves the caches and TLB cold.\nLinux 6.12: 0.75 ms × (1 + log₂ CPUs) = 2.25 ms on the 4-core Pi 5.', { x: 480, y: 470, size: 26, width: 840, color: C.muted, visible: false });

        return { small, large, smallStrip, largeStrip, smallCap, largeCap, specArrow, specLeft, specRight, specMid, note };
      },
      steps: [
        {
          say: 'The quantum size is the central tradeoff in Round Robin. A small quantum means every job gets the CPU quickly: great response time.',
          do: (s, o) => s.all(o.small.head.fadeIn(), o.small.pro.fadeIn()),
        },
        {
          say: 'But each context switch costs time: saving and restoring registers, switching address spaces, and refilling caches the other job evicted. With a tiny quantum, the gray switching time eats into real work.',
          do: async (s, o) => {
            await s.all(...o.smallStrip.map((m) => m.fadeIn()), o.smallCap.fadeIn());
            await o.small.con.fadeIn();
          },
        },
        {
          say: 'A large quantum switches rarely, so the same work finishes sooner. But a job that arrives now may wait a whole quantum per job ahead of it before it first runs.',
          do: async (s, o) => {
            await s.all(o.large.head.fadeIn(), o.large.pro.fadeIn());
            await s.all(...o.largeStrip.map((m) => m.fadeIn()), o.largeCap.fadeIn());
            await o.large.con.fadeIn();
          },
        },
        {
          say: 'Push it to the extremes: a tiny quantum is all switching, an infinite one is just FIFO. The sweet spot is a slice long enough to amortize the switch. Linux 6.12 uses a base slice of 0.75 milliseconds, scaled up with the CPU count: 2.25 milliseconds on the four-core Pi 5.',
          do: async (s, o) => {
            await o.specArrow.draw();
            await s.all(o.specLeft.fadeIn(), o.specRight.fadeIn(), o.specMid.fadeIn());
            await o.note.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 10
    {
      id: 'try-rr',
      kind: 'try',
      title: 'Compute RR response time',
      say: 'Your turn.',
      prompt: `Three jobs arrive at time 0 and wait in the order ${TR_JOBS.map((j) => j.id).join(', ')}. They run under Round Robin with quantum = 3:\n${TR_JOBS.map((j) => `- ${j.id} (burst = ${j.burst})`).join('\n')}\n\nWhat is the average **response** time?`,
      answer: { type: 'choice', value: 'C' },
      choices: [
        { id: 'A', label: dec(mean(TR_SLICE_END)), why: 'That averages when each first slice *ends*. Response time is measured to when the first slice *starts*.' },
        { id: 'B', label: '0', why: `Only ${TR_JOBS[0].id} starts at 0. The others wait for the slices ahead of them.` },
        { id: 'C', label: dec(mean(TR.resp)), why: `Correct. ${TR_JOBS.map((j) => `${j.id} first runs at ${TR.first[j.id]}`).join(', ')}, so the average is (${TR.resp.join(' + ')}) / 3 = ${dec(mean(TR.resp))}.` },
        { id: 'D', label: dec(mean(TR.turn)), why: `That is the average turnaround (${TR.turn.join(', ')}): when each job finishes, not when it first runs.` },
      ],
      hint: 'Response = first run − arrival. In the first round, each job gets one 3-unit slice in queue order: when does each one start?',
      solution: [
        `Schedule: ${segText(TR.segs)}.`,
        ...TR_JOBS.map((j) => `${j.id} first runs at time ${TR.first[j.id]} → response = ${TR.resp[TR_JOBS.indexOf(j)]}.`),
        `Average response = (${TR.resp.join(' + ')}) / 3 = **${dec(mean(TR.resp))}**.`,
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'workout-gantt',
      kind: 'workout',
      title: 'Work it out: SJF with arrivals',
      say: 'Work it out.',
      ...WORKOUT,
      generate: (rand) => sjfItem(sjfVariant(rand)),
    },

    // ------------------------------------------------------------ 12
    {
      id: 'comparison',
      title: 'Policy comparison',
      scene(s) {
        const colX = [95, 245, 410, 560, 770];
        const headerY = 70;
        const headers = ['Policy', 'Preemptive?', 'Turnaround', 'Response', 'Catch'].map((h, i) =>
          s.text(h, { x: colX[i], y: headerY, size: 26, color: C.muted, weight: 'bold', visible: false }));
        const headerLine = s.line(50, headerY + 24, 910, headerY + 24, { color: C.muted, width: 2, visible: false });

        const good = new Set(['Best*', 'Best', 'Good']);
        const rowData = [
          ['FIFO', 'No', 'Poor', 'Poor', 'Convoy effect'],
          ['SJF', 'No', 'Best*', 'Poor', 'Needs burst lengths'],
          ['STCF', 'Yes', 'Best', 'Poor', 'Needs burst lengths'],
          ['RR', 'Yes', 'Poor', 'Good', 'Switch overhead'],
        ];
        const rows = rowData.map((cells, ri) => cells.map((val, ci) =>
          s.text(val, { x: colX[ci], y: 132 + ri * 50, size: 26, color: good.has(val) ? C.green : C.ink, weight: ci ? undefined : 'bold', visible: false })));

        const footnote = s.text('* when all jobs arrive together', { x: 410, y: 334, size: 24, color: C.muted, visible: false });
        const insight = s.text('No single policy wins on both turnaround and response. That tension drives every real scheduler design.', { x: 480, y: 450, size: 30, width: 640, color: C.yellow, visible: false });
        return { headers, headerLine, rows, footnote, insight };
      },
      steps: [
        {
          say: 'Let us put all four policies side by side.',
          do: (s, o) => s.all(...o.headers.map((h) => h.fadeIn()), o.headerLine.fadeIn()),
        },
        {
          say: 'FIFO is simple but suffers from the convoy effect. SJF gives the best average turnaround when all jobs arrive together, and STCF keeps that crown with staggered arrivals. Both need to know burst lengths in advance, and both make long jobs wait.',
          do: async (s, o) => {
            for (const row of o.rows.slice(0, 3)) await s.all(...row.map((c) => c.fadeIn()));
            await o.footnote.fadeIn();
          },
        },
        {
          say: 'Round Robin wins on response time but gives up turnaround, and pays for a context switch every quantum. No single policy is best on every metric, and that tension motivates smarter schedulers like MLFQ.',
          do: async (s, o) => {
            await s.all(...o.rows[3].map((c) => c.fadeIn()));
            await o.insight.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'explain-tradeoff',
      kind: 'explain',
      title: 'Explain: why no single best policy?',
      say: 'Explain it back.',
      prompt: 'Why is there no single best CPU-scheduling policy? What fundamental tradeoff prevents one algorithm from optimizing both turnaround time and response time simultaneously?',
      points: [
        'Average turnaround is minimized by running the shortest remaining work first (SJF, STCF), so long jobs wait, and a job queued behind others gets a slow first response.',
        'Response time is minimized by time-slicing every ready job (Round Robin), which spreads each job\'s work out so that nearly every job finishes late: turnaround suffers.',
        'SJF and STCF need burst lengths the OS cannot know in advance; Round Robin needs no knowledge but pays a context switch every quantum.',
        'Real workloads mix interactive jobs (need low response) with batch jobs (need low turnaround), so a real scheduler balances the two, for example MLFQ, which learns from each job\'s behavior.',
      ],
    },
  ],
};
