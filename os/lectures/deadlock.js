import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data: every Banker's state and step computed here

const sub = (a, b) => a.map((row, i) => row.map((v, j) => v - b[i][j]));
const fits = (need, work) => need.every((v, j) => v <= work[j]);
/** Compact vector for stage text and prompts: [1,2,0]. */
const vec = (v) => `[${v.join(',')}]`;

/**
 * The Banker's safety check: repeatedly run the lowest-numbered unfinished process whose Need fits in Work,
 * then add its Allocation back. Each step records the processes it had to skip first.
 */
function safety(avail, alloc, need) {
  let work = [...avail];
  const done = alloc.map(() => false);
  const steps = [];
  for (;;) {
    const skipped = [];
    let pick = -1;
    for (let i = 0; i < need.length; i++) {
      if (done[i]) continue;
      if (fits(need[i], work)) { pick = i; break; }
      skipped.push(i);
    }
    if (pick < 0) return { steps, safe: false, stuck: skipped, work };
    const before = work;
    work = work.map((w, j) => w + alloc[pick][j]);
    done[pick] = true;
    steps.push({ p: pick, need: need[pick], before, release: alloc[pick], after: work, skipped });
    if (done.every(Boolean)) return { steps, safe: true, stuck: [], work };
  }
}

// banker-example / banker-unsafe: one system, then one request on it
const EX = { avail: [2, 3, 0], alloc: [[0, 1, 0], [3, 0, 2], [2, 1, 1]], max: [[6, 4, 2], [4, 2, 2], [5, 3, 3]] };
EX.need = sub(EX.max, EX.alloc);
const EX_RUN = safety(EX.avail, EX.alloc, EX.need);

const REQ = { p: 2, req: [2, 0, 0] };
const UN = {
  alloc: EX.alloc.map((r, i) => (i === REQ.p ? r.map((v, j) => v + REQ.req[j]) : r)),
  need: EX.need.map((r, i) => (i === REQ.p ? r.map((v, j) => v - REQ.req[j]) : r)),
  avail: EX.avail.map((v, j) => v - REQ.req[j]),
};
const UN_RUN = safety(UN.avail, UN.alloc, UN.need);

// try-safe
const TS = { avail: [1, 1], alloc: [[1, 0], [0, 1]], need: [[1, 1], [0, 1]], p: 1, req: [0, 1] };
const TS_AFTER = {
  avail: TS.avail.map((v, j) => v - TS.req[j]),
  alloc: TS.alloc.map((r, i) => (i === TS.p ? r.map((v, j) => v + TS.req[j]) : r)),
  need: TS.need.map((r, i) => (i === TS.p ? r.map((v, j) => v - TS.req[j]) : r)),
};
const TS_RUN = safety(TS_AFTER.avail, TS_AFTER.alloc, TS_AFTER.need);
const TS_SEQ = TS_RUN.steps.map((st) => `P${st.p}`).join(', ');

// workout-banker
const WK = { avail: [2, 1, 0], alloc: [[0, 0, 1], [1, 0, 0], [1, 3, 5], [0, 6, 3]], max: [[0, 0, 1], [1, 7, 5], [2, 3, 5], [0, 6, 5]] };
WK.need = sub(WK.max, WK.alloc);
const WK_RUN = safety(WK.avail, WK.alloc, WK.need);
const WK_SEQ = WK_RUN.steps.map((st) => `P${st.p}`).join(', ');

// ---------------------------------------------------------------- helpers

/**
 * A labelled matrix: column headers on top, row labels on the left, one bordered cell per entry.
 * Returns { all, rows }: `rows[r]` is a group of that row's label and cells (recolor it to mark a process).
 */
function matrixTable(s, { x, y, data, headers = ['A', 'B', 'C'], cellW = 64, cellH = 44, labelW = 56 }) {
  const all = [];
  headers.forEach((h, c) => all.push(s.text(h, { x: x + labelW + c * cellW + cellW / 2, y: y + cellH / 2, size: 24, font: 'mono', color: C.muted, visible: false })));
  const rows = data.map((row, r) => {
    const ry = y + (r + 1) * cellH;
    const mobs = [s.text(`P${r}`, { x: x + labelW / 2, y: ry + cellH / 2, size: 24, font: 'mono', color: C.ink, visible: false })];
    row.forEach((v, c) => {
      const cx = x + labelW + c * cellW;
      mobs.push(s.rect(cx, ry, cellW, cellH, { color: C.ink, radius: 4, fill: FILL.ink, width: 2, visible: false }));
      mobs.push(s.text(String(v), { x: cx + cellW / 2, y: ry + cellH / 2, size: 24, font: 'mono', color: C.ink, visible: false }));
    });
    all.push(...mobs);
    return s.group(mobs);
  });
  return { all: s.group(all), rows };
}

/** A process node: a filled circle with its name. `geo` is kept for edges. */
function procNode(s, x, y, r, label, color, fill) {
  const g = s.group(
    s.circle(x, y, r, { color, fill, visible: false }),
    s.text(label, { x, y, size: 28, color, visible: false }),
  );
  g.geo = { x, y, r };
  return g;
}

/** A resource node: a square (or wider box) with its name on top and one dot per instance below. */
function resNode(s, x, y, w, h, label, n, color, fill) {
  const dots = Array.from({ length: n }, (_, i) => s.circle(x + (i - (n - 1) / 2) * 40, y + h / 2 - 26, 8, { color, fill: color, visible: false }));
  const g = s.group(
    s.rect(x - w / 2, y - h / 2, w, h, { color, fill, radius: 6, visible: false }),
    s.text(label, { x, y: y - h / 2 + 30, size: 28, color, visible: false }),
    ...dots,
  );
  g.geo = { x, y, hw: w / 2, hh: h / 2 };
  return g;
}

/** Distance from a node's center to its outline along the unit direction (ux, uy). */
function reach(geo, ux, uy) {
  if (geo.r) return geo.r;
  return Math.min(Math.abs(ux) > 1e-9 ? geo.hw / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-9 ? geo.hh / Math.abs(uy) : Infinity);
}

/** An arrow between two nodes' outlines (hidden; `draw()` grows it). */
function edge(s, from, to, color) {
  const a = from.geo, b = to.geo;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  const ra = reach(a, ux, uy) + 6, rb = reach(b, -ux, -uy) + 6;
  return s.arrow(a.x + ux * ra, a.y + uy * ra, b.x - ux * rb, b.y - uy * rb, { color, visible: false });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'deadlock',
  title: 'Deadlock',
  section: 'OSTEP 32',
  goals: [
    'State Coffman\'s four necessary conditions for deadlock',
    'Read resource-allocation graphs and detect cycles',
    'Run the Banker\'s algorithm to decide safe vs unsafe states',
    'Compare prevention, avoidance, and detection strategies',
  ],
  beats: [
    /* ── 1. dl-example ── */
    {
      id: 'dl-example',
      title: 'Deadlock by example',
      scene(s) {
        const thread = (x, name, code, color, fill) => s.group(
          s.rect(x, 45, 380, 100, { color, fill, radius: 8, visible: false }),
          s.text(name, { x: x + 190, y: 75, size: 26, color, visible: false }),
          s.text(code, { x: x + 190, y: 115, size: 26, font: 'mono', color, visible: false }),
        );
        const t1 = thread(60, 'Thread 1', 'lock(A); lock(B);', C.blue, FILL.blue);
        const t2 = thread(520, 'Thread 2', 'lock(B); lock(A);', C.red, FILL.red);

        // Timeline of one unlucky interleaving
        const timeline = s.line(110, 180, 110, 385, { color: C.muted, dash: true, visible: false });
        const rows = [
          ['T1: lock(A) ✓', C.blue, FILL.blue],
          ['T2: lock(B) ✓', C.red, FILL.red],
          ['T1: lock(B) → waits', C.blue, FILL.blue],
          ['T2: lock(A) → waits', C.red, FILL.red],
        ].map(([label, color, fill], i) => {
          const ry = 200 + i * 55;
          return s.group(
            s.circle(110, ry, 10, { color, fill: color, visible: false }),
            s.text(label, { x: 140, y: ry, size: 24, font: 'mono', color, anchor: [0, 0.5], visible: false }),
          );
        });

        // Wait-for picture: each thread waits for the other
        const w1 = procNode(s, 640, 290, 45, 'T1', C.blue, FILL.blue);
        const w2 = procNode(s, 840, 290, 45, 'T2', C.red, FILL.red);
        const wTop = s.arrow(682, 272, 798, 272, { color: C.blue, visible: false });
        const wBot = s.arrow(798, 308, 682, 308, { color: C.red, visible: false });
        const wTopL = s.text('wants B', { x: 740, y: 220, size: 24, color: C.blue, visible: false });
        const wBotL = s.text('wants A', { x: 740, y: 360, size: 24, color: C.red, visible: false });

        const dead = s.text('Deadlock: each waits for the other, forever', { x: 480, y: 470, size: 30, color: C.red, visible: false });

        return { t1, t2, timeline, rows, w1, w2, wTop, wBot, wTopL, wBotL, dead };
      },
      steps: [
        { say: 'Two threads each need the same two locks, A and B. Thread 1 takes A, then B. Thread 2 takes them in the opposite order: B, then A.', do: (s, o) => s.all(o.t1.fadeIn(), o.t2.fadeIn({ delay: 300 })) },
        { say: 'Thread 1 acquires lock A. The lock is free, so it succeeds.', do: async (s, o) => { await o.timeline.draw({ duration: 500 }); await o.rows[0].fadeIn(); } },
        { say: 'Now the scheduler switches. Thread 2 acquires lock B. That succeeds too.', do: (s, o) => o.rows[1].fadeIn() },
        { say: 'Thread 1 now asks for lock B, but Thread 2 holds it, so Thread 1 waits. Thread 2 asks for lock A, but Thread 1 holds it, so Thread 2 waits too.', do: async (s, o) => {
          await s.all(o.rows[2].fadeIn(), o.w1.fadeIn(), o.w2.fadeIn());
          await s.all(o.wTop.draw(), o.wTopL.fadeIn());
          await s.all(o.rows[3].fadeIn(), o.wBot.draw(), o.wBotL.fadeIn());
        } },
        { say: 'Follow the arrows: each thread waits for the other, in a circle. Neither can ever move. That\'s a deadlock: a set of threads, each waiting for something only another member of the set can give.', do: (s, o) => s.all(o.wTop.flash(), o.wBot.flash(), o.dead.fadeIn()) },
      ],
    },

    /* ── 2. four-conditions ── */
    {
      id: 'four-conditions',
      title: 'Coffman\'s four conditions',
      scene(s) {
        const conditions = [
          { label: '1. Mutual exclusion', desc: 'Only one thread can hold the resource at a time', color: C.blue },
          { label: '2. Hold and wait', desc: 'A thread holds one resource while waiting for another', color: C.teal },
          { label: '3. No preemption', desc: 'Only the holder can release it; nobody takes it away', color: C.orange },
          { label: '4. Circular wait', desc: 'T1 waits for T2, T2 for T3, …, and the last one for T1', color: C.red },
        ];
        const cards = conditions.map((c, i) => {
          const cy = 40 + i * 118;
          const head = s.group(
            s.rect(80, cy, 800, 100, { fill: `color-mix(in srgb, ${c.color} 12%, transparent)`, color: c.color, radius: 10, visible: false }),
            s.text(c.label, { x: 110, y: cy + 32, size: 28, color: c.color, anchor: [0, 0.5], visible: false }),
          );
          const desc = s.text(c.desc, { x: 110, y: cy + 72, size: 24, color: C.ink, anchor: [0, 0.5], visible: false });
          return { head, desc };
        });

        const allFour = s.text('All four must hold at once. Break any one: no deadlock.', { x: 480, y: 535, size: 28, color: C.green, visible: false });

        return { cards, allFour };
      },
      steps: [
        { say: 'Coffman and colleagues showed that deadlock needs four conditions, all at the same time. Here they are, one card each.', do: (s, o) => s.stagger(o.cards.map((c) => () => c.head.fadeIn({ to: 0.35 })), 200) },
        { say: 'First, mutual exclusion: only one thread can hold the resource at a time. A lock is exactly that.', do: (s, o) => s.all(o.cards[0].head.each((m) => m.animate({ opacity: 1 })), o.cards[0].desc.fadeIn()) },
        { say: 'Second, hold and wait: a thread keeps what it already holds while it waits for more.', do: (s, o) => s.all(o.cards[1].head.each((m) => m.animate({ opacity: 1 })), o.cards[1].desc.fadeIn()) },
        { say: 'Third, no preemption: nobody can take a resource away from its holder. Only the holder can release it.', do: (s, o) => s.all(o.cards[2].head.each((m) => m.animate({ opacity: 1 })), o.cards[2].desc.fadeIn()) },
        { say: 'Fourth, circular wait: there\'s a cycle of threads, each waiting for a resource the next one holds.', do: (s, o) => s.all(o.cards[3].head.each((m) => m.animate({ opacity: 1 })), o.cards[3].desc.fadeIn()) },
        { say: 'These are necessary conditions. Make any one of them impossible, and deadlock can\'t happen.', do: (s, o) => o.allFour.fadeIn() },
      ],
    },

    /* ── 3. rag ── */
    {
      id: 'rag',
      title: 'Resource-allocation graph',
      scene(s) {
        const p1 = procNode(s, 200, 290, 50, 'P1', C.blue, FILL.blue);
        const p2 = procNode(s, 760, 290, 50, 'P2', C.red, FILL.red);
        const r1 = resNode(s, 480, 130, 100, 100, 'R1', 1, C.purple, FILL.purple);
        const r2 = resNode(s, 480, 450, 100, 100, 'R2', 1, C.orange, FILL.orange);

        const legAssign = s.text('R → P:  assignment (P holds R)', { x: 40, y: 55, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const legReq = s.text('P → R:  request (P waits for R)', { x: 40, y: 95, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });

        // P1 holds R1 and requests R2; P2 holds R2 and requests R1
        const r1p1 = edge(s, r1, p1, C.purple);
        const p1r2 = edge(s, p1, r2, C.blue);
        const r2p2 = edge(s, r2, p2, C.orange);
        const p2r1 = edge(s, p2, r1, C.red);

        const cycle = s.text('Cycle, one instance each → deadlock', { x: 480, y: 545, size: 28, color: C.red, visible: false });

        return { p1, p2, r1, r2, legAssign, legReq, r1p1, p1r2, r2p2, p2r1, cycle };
      },
      steps: [
        { say: 'A resource-allocation graph draws who holds what and who waits for what. Processes are circles. Resources are squares, with one dot for each instance.', do: (s, o) => s.all(o.p1.fadeIn(), o.p2.fadeIn(), o.r1.fadeIn({ delay: 300 }), o.r2.fadeIn({ delay: 300 })) },
        { say: 'An arrow from a resource to a process is an assignment edge: the process holds that resource. Here R1 is assigned to P1.', do: async (s, o) => { await o.r1p1.draw(); await o.legAssign.fadeIn(); } },
        { say: 'An arrow from a process to a resource is a request edge: the process is waiting for it. P1 requests R2.', do: async (s, o) => { await o.p1r2.draw(); await o.legReq.fadeIn(); } },
        { say: 'Now P2 holds R2 and requests R1. Follow the arrows: P1 to R2, R2 to P2, P2 to R1, and R1 back to P1. That\'s a cycle.', do: async (s, o) => { await o.r2p2.draw(); await o.p2r1.draw(); } },
        { say: 'When every resource has a single instance, a cycle in the graph means deadlock, and no cycle means no deadlock.', do: (s, o) => s.all(o.r1p1.flash(), o.p1r2.flash(), o.r2p2.flash(), o.p2r1.flash(), o.cycle.fadeIn()) },
      ],
    },

    /* ── 4. try-rag ── */
    {
      id: 'try-rag',
      kind: 'try',
      title: 'Is there a deadlock?',
      say: 'Your turn.',
      prompt: 'Three processes P1, P2, P3 and three single-instance resources R1, R2, R3.\n\n- P1 holds R1, requests R2\n- P2 holds R2, requests R3\n- P3 holds R3, requests R1\n\nIs there a deadlock?',
      answer: { type: 'choice', value: 'yes' },
      choices: [
        { id: 'yes', label: 'Yes — cycle P1→R2→P2→R3→P3→R1→P1', why: 'Correct. Following the edges traces a cycle through all three processes. With single-instance resources, a cycle means deadlock.' },
        { id: 'no', label: 'No — P3 can release R3 first', why: 'P3 is blocked waiting for R1, which P1 holds. A blocked process releases nothing, so nobody in the cycle ever lets go.' },
        { id: 'maybe', label: 'Need more information', why: 'With single-instance resources, a cycle is both necessary and sufficient for deadlock, so the graph already decides it.' },
      ],
      hint: 'Trace the edges: does following request and assignment edges lead back to where you started?',
      solution: ['P1 → R2 → P2 → R3 → P3 → R1 → P1 forms a **cycle**. Each resource has one instance, so every process in the cycle waits for a resource that only the next one can release: deadlock.'],
    },

    /* ── 5. rag-multi ── */
    {
      id: 'rag-multi',
      title: 'Multi-instance resources',
      scene(s) {
        const r1 = resNode(s, 480, 110, 160, 90, 'R1', 2, C.purple, FILL.purple);
        const r2 = resNode(s, 480, 360, 100, 90, 'R2', 1, C.orange, FILL.orange);
        const p1 = procNode(s, 230, 300, 42, 'P1', C.blue, FILL.blue);
        const p2 = procNode(s, 200, 110, 42, 'P2', C.red, FILL.red);
        const p3 = procNode(s, 730, 300, 42, 'P3', C.teal, FILL.teal);

        // R1's two instances go to P2 and P3; R2's one to P1. P1 requests R1, P3 requests R2.
        const r1p2 = edge(s, r1, p2, C.purple);
        const r1p3 = edge(s, r1, p3, C.purple);
        const r2p1 = edge(s, r2, p1, C.orange);
        const p1r1 = edge(s, p1, r1, C.blue);
        const p3r2 = edge(s, p3, r2, C.teal);

        const cycle = s.text('Cycle: P1 → R1 → P3 → R2 → P1', { x: 480, y: 455, size: 26, color: C.yellow, visible: false });
        const free = s.text('P2 finishes → its R1 goes to P1 → P1 finishes → R2 goes to P3', { x: 480, y: 500, size: 24, color: C.green, visible: false });
        const rule = s.text('Several instances: a cycle is necessary, not sufficient', { x: 480, y: 545, size: 26, color: C.ink, visible: false });

        return { r1, r2, p1, p2, p3, r1p2, r1p3, r2p1, p1r1, p3r2, cycle, free, rule };
      },
      steps: [
        { say: 'What if a resource has several instances? R1 here has two, shown as two dots. R2 has one.', do: (s, o) => s.all(o.r1.fadeIn(), o.r2.fadeIn({ delay: 200 })) },
        { say: 'P2 and P3 each hold one instance of R1. P1 holds R2.', do: async (s, o) => { await s.all(o.p1.fadeIn(), o.p2.fadeIn(), o.p3.fadeIn()); await s.all(o.r1p2.draw(), o.r1p3.draw(), o.r2p1.draw()); } },
        { say: 'Now P1 requests R1, and P3 requests R2. Follow the arrows: P1 to R1, R1 to P3, P3 to R2, and R2 back to P1. There\'s a cycle.', do: async (s, o) => { await s.all(o.p1r1.draw(), o.p3r2.draw()); await s.all(o.p1r1.flash(), o.r1p3.flash(), o.p3r2.flash(), o.r2p1.flash(), o.cycle.fadeIn()); } },
        { say: 'But there\'s no deadlock. P2 isn\'t waiting for anything, so it finishes and frees its R1. That instance goes to P1, P1 finishes and frees R2, and then P3 can run.', do: async (s, o) => { await s.all(o.r1p2.fadeOut(), o.p2.each((m) => m.animate({ opacity: 0.3 }))); await o.free.fadeIn(); } },
        { say: 'So with several instances, a cycle is necessary but not sufficient. To decide, you run a detection algorithm: a safety check like the Banker\'s algorithm, coming up shortly.', do: (s, o) => o.rule.fadeIn() },
      ],
    },

    /* ── 6. prevention ── */
    {
      id: 'prevention',
      title: 'Deadlock prevention',
      scene(s) {
        const strategies = [
          { cond: 'Mutual exclusion', fix: 'Lock-free structures built on atomic compare-and-swap. Rarely practical.', color: C.blue },
          { cond: 'Hold and wait', fix: 'Take every lock you need at once, up front, before doing any work.', color: C.teal },
          { cond: 'No preemption', fix: 'trylock the next lock; if it\'s busy, release what you hold and retry.', color: C.orange },
          { cond: 'Circular wait', fix: 'Total order: every thread acquires locks in the same fixed order.', color: C.red },
        ];
        const rows = strategies.map((st, i) => {
          const ry = 45 + i * 113;
          const cond = s.group(
            s.rect(40, ry, 280, 95, { fill: `color-mix(in srgb, ${st.color} 12%, transparent)`, color: st.color, radius: 8, visible: false }),
            s.text(st.cond, { x: 180, y: ry + 47, size: 26, color: st.color, visible: false }),
          );
          const fix = s.group(
            s.text('→', { x: 350, y: ry + 47, size: 30, color: C.muted, visible: false }),
            s.rect(380, ry, 530, 95, { color: C.green, fill: FILL.green, radius: 8, visible: false }),
            s.text(st.fix, { x: 400, y: ry + 47, size: 24, color: C.green, anchor: [0, 0.5], width: 490, align: 'left', visible: false }),
          );
          return { cond, fix };
        });

        const practical = s.text('In practice: lock ordering, checked by lockdep in debug kernels', { x: 480, y: 535, size: 24, color: C.green, visible: false });

        return { rows, practical };
      },
      steps: [
        { say: 'Prevention means designing the system so that one of the four conditions can never hold. Here are the four on the left.', do: (s, o) => s.stagger(o.rows.map((r) => () => r.cond.fadeIn()), 200) },
        { say: 'To break mutual exclusion, use lock-free data structures built on atomic instructions like compare-and-swap. That works for a counter or a list, but rarely for anything complex.', do: (s, o) => o.rows[0].fix.fadeIn() },
        { say: 'To break hold and wait, take every lock you need at once, before doing any work. That avoids partial holding, but you must know all your locks up front, and you hold them longer than needed.', do: (s, o) => o.rows[1].fix.fadeIn() },
        { say: 'To break no preemption, let a thread give its locks back. It tries the next lock with `trylock`{try lock}; if that fails, it releases everything it holds and starts over. Watch out for livelock, where threads keep retrying in step.', do: (s, o) => o.rows[2].fix.fadeIn() },
        { say: 'To break circular wait, put a total order on the locks and always acquire them in that order. A cycle can\'t form, because every thread climbs the same ladder.', do: (s, o) => o.rows[3].fix.fadeIn() },
        { say: 'Lock ordering is what real systems use. The Linux kernel documents its lock order, and its `lockdep`{lock dep} validator, turned on in debug kernels, warns at run time whenever two lock classes are ever taken in conflicting orders.', do: (s, o) => o.practical.fadeIn() },
      ],
    },

    /* ── 7. blanks-dl ── */
    {
      id: 'blanks-dl',
      kind: 'blanks',
      title: 'The four conditions',
      say: 'Fill in the blanks.',
      prompt: 'Name Coffman\'s four necessary conditions for deadlock, in the order this lecture listed them.',
      lines: [
        [{ tex: '1.\\;\\blank{b1}', blanks: { b1: { answer: { type: 'text', accept: ['mutual exclusion', 'mutual-exclusion', 'mutex'] }, width: 9 } } }],
        [{ tex: '2.\\;\\blank{b2}', blanks: { b2: { answer: { type: 'text', accept: ['hold and wait', 'hold & wait', 'hold-and-wait'] }, width: 9 } } }],
        [{ tex: '3.\\;\\blank{b3}', blanks: { b3: { answer: { type: 'text', accept: ['no preemption', 'no-preemption', 'non-preemption', 'nonpreemption', 'no pre-emption', 'no-pre-emption', 'non-pre-emption'] }, width: 9 } } }],
        [{ tex: '4.\\;\\blank{b4}', blanks: { b4: { answer: { type: 'text', accept: ['circular wait', 'circular-wait'] }, width: 9 } } }],
      ],
      solution: [
        '**Mutual exclusion**: only one thread can hold the resource at a time.',
        '**Hold and wait**: a thread holds one resource while requesting another.',
        '**No preemption**: resources cannot be forcibly taken; only the holder releases them.',
        '**Circular wait**: a cycle of threads, each waiting for a resource the next one holds.',
      ],
    },

    /* ── 8. banker-setup ── */
    {
      id: 'banker-setup',
      title: 'Banker\'s algorithm: the idea',
      scene(s) {
        const analogy = s.group(
          s.rect(80, 40, 800, 110, { color: C.purple, fill: FILL.purple, radius: 10, visible: false }),
          s.text('A banker grants a loan only if, afterwards, it could still meet every customer\'s maximum demand in some order.', { x: 480, y: 95, size: 26, color: C.purple, width: 760, align: 'center', visible: false }),
        );

        const card = (x, text, color, fill) => s.group(
          s.rect(x, 185, 260, 130, { color, fill, radius: 8, visible: false }),
          s.text(text, { x: x + 130, y: 250, size: 24, color, width: 230, align: 'center', visible: false }),
        );
        const step1 = card(60, 'Each process declares its max need up front', C.blue, FILL.blue);
        const step2 = card(350, 'On each request: would granting it leave a safe state?', C.teal, FILL.teal);
        const step3 = card(640, 'Safe → grant now. Unsafe → make the process wait.', C.green, FILL.green);

        const defn = s.tex('\\text{Safe: } \\exists\\, \\langle P_1, \\dots, P_n \\rangle\\ \\forall i:\\; \\text{Need}_i \\le \\text{Avail} + \\textstyle\\sum_{j<i} \\text{Alloc}_j', { x: 480, y: 385, size: 28, color: C.ink, visible: false });

        const key = s.text('Safe ⇒ no deadlock. Unsafe ⇒ deadlock possible.', { x: 480, y: 470, size: 26, color: C.orange, visible: false });

        return { analogy, step1, step2, step3, defn, key };
      },
      steps: [
        { say: 'The Banker\'s algorithm, due to Dijkstra, avoids deadlock instead of preventing it. Picture a banker who grants a loan only if it could still meet every customer\'s maximum demand, in some order.', do: (s, o) => o.analogy.fadeIn() },
        { say: 'Each process declares its maximum need when it starts. On every request, the OS asks: if I grant this, is the resulting state safe? If yes, it grants it. If not, the process waits.', do: (s, o) => s.all(o.step1.fadeIn(), o.step2.fadeIn({ delay: 300 }), o.step3.fadeIn({ delay: 600 })) },
        { say: 'A state is safe if some order lets every process finish: each process\'s remaining need fits in what\'s free now, plus what the processes before it will release.', do: (s, o) => o.defn.write() },
        { say: 'Here\'s the trap: a safe state guarantees no deadlock, but an unsafe state isn\'t necessarily a deadlock. It only means the OS can no longer guarantee one won\'t happen.', do: (s, o) => o.key.fadeIn() },
      ],
    },

    /* ── 9. banker-example ── */
    {
      id: 'banker-example',
      title: 'Banker\'s worked example',
      scene(s) {
        const allocL = s.text('Allocation', { x: 170, y: 50, size: 24, color: C.blue, visible: false });
        const alloc = matrixTable(s, { x: 46, y: 72, data: EX.alloc });
        const maxL = s.text('Max', { x: 480, y: 50, size: 24, color: C.orange, visible: false });
        const max = matrixTable(s, { x: 356, y: 72, data: EX.max });
        const needL = s.text('Need = Max − Alloc', { x: 790, y: 50, size: 24, color: C.teal, visible: false });
        const need = matrixTable(s, { x: 666, y: 72, data: EX.need });

        const avail0 = s.text(`Available = ${vec(EX.avail)}`, { x: 480, y: 282, size: 24, font: 'mono', color: C.purple, visible: false });

        const runRows = EX_RUN.steps.map((st, i) => {
          const ry = 310 + i * 60;
          return s.group(
            s.rect(60, ry, 840, 50, { color: C.green, fill: FILL.green, radius: 8, visible: false }),
            s.text(`P${st.p}: need ${vec(st.need)} ≤ ${vec(st.before)} ✓  release ${vec(st.release)} → ${vec(st.after)}`, { x: 80, y: ry + 25, size: 24, font: 'mono', color: C.green, anchor: [0, 0.5], visible: false }),
          );
        });

        const result = s.text(`Safe sequence: ⟨${EX_RUN.steps.map((st) => `P${st.p}`).join(', ')}⟩`, { x: 480, y: 525, size: 28, color: C.green, visible: false });

        return { allocL, alloc, maxL, max, needL, need, avail0, runRows, result };
      },
      steps: [
        { say: 'A concrete example: three processes and three resource types, A, B and C. Allocation is what each process holds now. Max is the most it will ever hold. Available is what\'s free: two, three, zero.', do: (s, o) => s.all(o.allocL.fadeIn(), o.alloc.all.fadeIn(), o.maxL.fadeIn({ delay: 300 }), o.max.all.fadeIn({ delay: 300 }), o.avail0.fadeIn({ delay: 600 })) },
        { say: 'Subtract to get Need, Max minus Allocation: how much more each process may still ask for.', do: (s, o) => s.all(o.needL.fadeIn(), o.need.all.fadeIn()) },
        { say: 'Now simulate. Find a process whose Need fits in Available. P0 needs six, three, two: too much. P1 needs one, two, zero, which fits. P1 runs to completion and releases its allocation, so Available becomes five, three, two.', do: async (s, o) => {
          await o.need.rows[0].indicate({ color: C.red, scale: 1.04 });
          await o.need.rows[1].recolor(C.green);
          await o.runRows[0].fadeIn();
        } },
        { say: 'P2 needs three, two, two, which fits in five, three, two. P2 finishes and releases its resources. Available becomes seven, four, three.', do: async (s, o) => { await o.need.rows[2].recolor(C.green); await o.runRows[1].fadeIn(); } },
        { say: 'Finally P0 needs six, three, two, which fits in seven, four, three. Everyone finishes, so the state is safe, with safe sequence P1, P2, P0.', do: async (s, o) => { await o.need.rows[0].recolor(C.green); await o.runRows[2].fadeIn(); await o.result.fadeIn(); } },
      ],
    },

    /* ── 10. banker-unsafe ── */
    {
      id: 'banker-unsafe',
      title: 'Unsafe state',
      scene(s) {
        const before = s.text(`Start from the safe state: Available = ${vec(EX.avail)}`, { x: 480, y: 55, size: 26, color: C.muted, visible: false });
        const request = s.text(`P${REQ.p} requests ${vec(REQ.req)}:  ≤ Need ${vec(EX.need[REQ.p])} ✓,  ≤ Available ${vec(EX.avail)} ✓`, { x: 480, y: 100, size: 24, color: C.yellow, visible: false });
        const pretend = s.text(`Grant: P${REQ.p} alloc ${vec(UN.alloc[REQ.p])}, need ${vec(UN.need[REQ.p])}; Avail ${vec(UN.avail)}`, { x: 480, y: 150, size: 24, font: 'mono', color: C.orange, visible: false });

        const checks = UN.need.map((n, i) => {
          const ry = 190 + i * 56;
          return s.group(
            s.rect(140, ry, 680, 46, { color: C.red, fill: FILL.red, radius: 8, visible: false }),
            s.text(`P${i}: need ${vec(n)} ≤ ${vec(UN.avail)}?  ✗`, { x: 165, y: ry + 23, size: 24, font: 'mono', color: C.red, anchor: [0, 0.5], visible: false }),
          );
        });

        const stuck = s.text('Available has 0 of A, and every process needs at least 1 A', { x: 480, y: 395, size: 26, color: C.red, visible: false });
        const deny = s.stamp(`unsafe: P${REQ.p} must wait`, { x: 480, y: 475, size: 32, color: 'red', rotate: -4 });

        return { before, request, pretend, checks, stuck, deny };
      },
      steps: [
        { say: 'Start again from the safe state, with two, three, zero available. P2 now requests two more units of A. The request is within P2\'s declared Need, and there\'s enough free, so the only question is safety.', do: async (s, o) => { await o.before.fadeIn(); await o.request.fadeIn(); } },
        { say: 'Pretend to grant it. P2\'s allocation becomes four, one, one, its Need drops to one, two, two, and Available falls to zero, three, zero.', do: (s, o) => o.pretend.fadeIn() },
        { say: 'Now run the safety check. P0 needs six, three, two: no. P1 needs one, two, zero: but there\'s no A left. P2 needs one, two, two: also needs an A.', do: (s, o) => s.stagger(o.checks.map((c) => () => c.fadeIn()), 400) },
        { say: 'No process can finish, because zero units of A are free and every process still needs at least one.', do: (s, o) => o.stuck.fadeIn() },
        { say: 'No safe sequence exists, so the state is unsafe. The Banker\'s algorithm refuses the request, and P2 waits until enough resources are released.', do: (s, o) => o.deny.slam() },
      ],
    },

    /* ── 11. try-safe ── */
    {
      id: 'try-safe',
      kind: 'try',
      title: 'Is P1\'s request safe?',
      say: 'Your turn.',
      prompt: `Two processes, two resource types.\n\n- Available = ${vec(TS.avail)}\n- P0: Allocation = ${vec(TS.alloc[0])}, Need = ${vec(TS.need[0])}\n- P1: Allocation = ${vec(TS.alloc[1])}, Need = ${vec(TS.need[1])}\n\nP1 requests ${vec(TS.req)}. If granted, Available becomes ${vec(TS_AFTER.avail)}. Is the resulting state safe?`,
      answer: { type: 'choice', value: TS_RUN.safe ? 'safe' : 'unsafe' },
      choices: [
        { id: 'p0first', label: 'Yes — safe, sequence ⟨P0, P1⟩', why: `Safe is right, but P0 can't go first: its Need ${vec(TS_AFTER.need[0])} doesn't fit in ${vec(TS_AFTER.avail)}. P1 has to finish first.` },
        { id: 'safe', label: `Yes — safe, sequence ⟨${TS_SEQ}⟩`, why: `Correct. After the grant P1's Need is ${vec(TS_AFTER.need[1])}, which fits in ${vec(TS_AFTER.avail)}. P1 finishes and releases ${vec(TS_AFTER.alloc[1])}, so Available = ${vec(TS_RUN.steps[0].after)}. Then P0's Need ${vec(TS_AFTER.need[0])} fits.` },
        { id: 'unsafe', label: `No — unsafe, P0's Need ${vec(TS_AFTER.need[0])} doesn't fit in ${vec(TS_AFTER.avail)}`, why: 'A safe sequence can start with any process. P1\'s Need drops to [0,0] after the grant, so P1 finishes first and its release makes room for P0.' },
      ],
      hint: 'After the grant, how much more does P1 still need? Could P1 go first?',
      solution: [
        `Grant the request: P1 allocation → ${vec(TS_AFTER.alloc[1])}, P1 Need → ${vec(TS_AFTER.need[1])}, Available → ${vec(TS_AFTER.avail)}.`,
        ...TS_RUN.steps.map((st) => `P${st.p}: Need ${vec(st.need)} ≤ ${vec(st.before)} ✓ → finishes, releases ${vec(st.release)} → Available = ${vec(st.after)}.`),
        `Everyone finishes, so the state is **safe**, with safe sequence ⟨${TS_SEQ}⟩. P0 could not have gone first: its Need ${vec(TS_AFTER.need[0])} does not fit in ${vec(TS_AFTER.avail)}.`,
      ],
    },

    /* ── 12. workout-banker ── */
    {
      id: 'workout-banker',
      kind: 'workout',
      title: 'Banker\'s algorithm: full workout',
      say: 'Work it out.',
      prompt: `Four processes, three resource types. Available = ${vec(WK.avail)}.\n\n${WK.alloc.map((a, i) => `- P${i}: Allocation = ${vec(a)}, Max = ${vec(WK.max[i])}, Need = ${vec(WK.need[i])}`).join('\n')}\n\nIs this state safe? If so, give a safe sequence. If not, explain why.`,
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Find any process whose Need ≤ Available, component by component.',
        `P0 needs ${vec(WK.need[0])}: can it run with Available = ${vec(WK.avail)}?`,
        'After each process finishes, add its Allocation back to Available, then look again.',
      ],
      solution: [
        `Available = ${vec(WK.avail)}.`,
        ...WK_RUN.steps.map((st) => {
          const skip = st.skipped.map((i) => `P${i}: Need ${vec(WK.need[i])} ≤ ${vec(st.before)}? No. `).join('');
          return `${skip}P${st.p}: Need ${vec(st.need)} ≤ ${vec(st.before)} ✓ → finishes, releases ${vec(st.release)} → Available = ${vec(st.after)}.`;
        }),
        `**Safe sequence: ⟨${WK_SEQ}⟩.** Other orders work too (for example P2 could go first, since ${vec(WK.need[2])} ≤ ${vec(WK.avail)}); one sequence is enough to prove the state safe.`,
      ],
      rubric: ['Did you check each Need against the current Available, add back each finished process\'s Allocation, and give a full sequence that lets every process finish?'],
    },

    /* ── 13. detection ── */
    {
      id: 'detection',
      title: 'Deadlock detection & recovery',
      scene(s) {
        const phase = (x, title, desc, color, fill) => s.group(
          s.rect(x, 40, 270, 140, { color, fill, radius: 10, visible: false }),
          s.text(title, { x: x + 135, y: 74, size: 26, color, visible: false }),
          s.text(desc, { x: x + 135, y: 132, size: 24, color: C.ink, width: 240, align: 'center', visible: false }),
        );
        const phase1 = phase(50, '1. Allow it', 'No prevention, no overhead', C.blue, FILL.blue);
        const phase2 = phase(345, '2. Detect it', 'Periodically, or after a long wait', C.orange, FILL.orange);
        const phase3 = phase(640, '3. Recover', 'Kill a process or preempt a resource', C.red, FILL.red);

        const algo = s.text('Detection = the Banker\'s safety check on the current state, with each process\'s current Request in place of Need', { x: 480, y: 228, size: 24, color: C.teal, width: 820, align: 'center', visible: false });

        const recovItems = [
          'Kill one deadlocked process (its work is lost)',
          'Kill every deadlocked process (drastic, but quick)',
          'Preempt a resource and roll its holder back',
          'Pick the victim by cost: priority, work done, resources held',
        ].map((txt, i) => s.text('• ' + txt, { x: 80, y: 305 + i * 45, size: 24, color: C.ink, anchor: [0, 0.5], visible: false }));

        const dbNote = s.text('Databases: find a wait-for cycle, abort one transaction', { x: 480, y: 515, size: 26, color: C.green, visible: false });

        return { phase1, phase2, phase3, algo, recovItems, dbNote };
      },
      steps: [
        { say: 'The third approach is detection: don\'t prevent anything, and let deadlocks happen. The normal path pays no extra cost.', do: (s, o) => o.phase1.fadeIn() },
        { say: 'Then look for them: run a detection algorithm periodically, or when some request has waited suspiciously long.', do: (s, o) => o.phase2.fadeIn() },
        { say: 'The algorithm is the Banker\'s safety check, run on the current state, with each process\'s actual pending request in place of its Need. Any process the simulation can\'t finish is deadlocked.', do: (s, o) => o.algo.fadeIn() },
        { say: 'Then recover. Kill one deadlocked process, kill all of them, or preempt a resource and roll its holder back. The victim is chosen by cost: low priority, little work lost, many resources freed.', do: async (s, o) => { await o.phase3.fadeIn(); await s.stagger(o.recovItems.map((it) => () => it.fadeIn()), 250); } },
        { say: 'Databases are the classic example. They find cycles in the wait-for graph of transactions, abort one victim to break the cycle, and let the application retry it.', do: (s, o) => o.dbNote.fadeIn() },
      ],
    },

    /* ── 14. explain-deadlock ── */
    {
      id: 'explain-deadlock',
      kind: 'explain',
      title: 'Prevention vs avoidance vs detection',
      say: 'Explain it back.',
      prompt: 'Compare the three deadlock strategies: prevention, avoidance (Banker\'s), and detection. For each, give one advantage and one disadvantage.',
      points: [
        '**Prevention** makes one necessary condition impossible by design (most often a global lock order). Advantage: deadlock cannot happen. Disadvantage: restrictive; lock ordering must be followed everywhere, and grabbing every lock up front holds resources longer than needed.',
        '**Avoidance** (Banker\'s algorithm) grants a request only if the resulting state is safe. Advantage: more permissive than prevention, since any request that keeps the state safe goes through. Disadvantage: every process must declare its maximum need in advance, and the safety check costs O(m × n²) per request (n processes, m resource types).',
        '**Detection** lets deadlocks happen and periodically searches for them. Advantage: no cost on the normal path and no advance knowledge needed. Disadvantage: recovery (killing a process or rolling back) loses work, and a process that is always picked as victim can starve.',
      ],
    },
  ],
};
