import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

/** Draw a matrix table: headers across the top, row labels on the left, data cells. */
function matrixTable(s, { x, y, headers, rowLabels, data, cellW = 60, cellH = 36, labelW = 60, headerColor = C.purple, rowColors, visible = false }) {
  const objs = [];
  // Column headers
  for (let c = 0; c < headers.length; c++) {
    objs.push(s.text(headers[c], { x: x + labelW + c * cellW + cellW / 2, y: y + cellH / 2, size: 18, font: 'mono', color: headerColor, visible }));
  }
  // Rows
  for (let r = 0; r < rowLabels.length; r++) {
    const ry = y + (r + 1) * cellH;
    const rc = rowColors ? rowColors[r] : C.ink;
    objs.push(s.text(rowLabels[r], { x: x + labelW / 2, y: ry + cellH / 2, size: 18, font: 'mono', color: rc, visible }));
    for (let c = 0; c < data[r].length; c++) {
      const cx = x + labelW + c * cellW;
      objs.push(s.rect(cx, ry, cellW, cellH, { color: rc, radius: 4, fill: `color-mix(in srgb, ${rc} 10%, transparent)`, visible }));
      objs.push(s.text(String(data[r][c]), { x: cx + cellW / 2, y: ry + cellH / 2, size: 18, font: 'mono', color: rc, visible }));
    }
  }
  return objs;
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
        const intro = s.text('Supplementary lecture — Deadlock (OSTEP 32)', { x: 480, y: 30, size: 22, color: C.muted, visible: false });

        const t1Box = s.rect(60, 80, 380, 50, { fill: FILL.blue, radius: 8, visible: false });
        const t1L = s.text('Thread 1: lock(A) → lock(B)', { x: 250, y: 105, size: 20, font: 'mono', color: C.blue, visible: false });

        const t2Box = s.rect(520, 80, 380, 50, { fill: FILL.red, radius: 8, visible: false });
        const t2L = s.text('Thread 2: lock(B) → lock(A)', { x: 710, y: 105, size: 20, font: 'mono', color: C.red, visible: false });

        // Timeline
        const timeLabels = ['T1: lock(A) ✓', 'T2: lock(B) ✓', 'T1: lock(B) — blocked', 'T2: lock(A) — blocked'];
        const timeColors = [C.blue, C.red, C.blue, C.red];
        const tRows = timeLabels.map((label, i) => {
          const ry = 180 + i * 60;
          const dot = s.rect(100, ry, 20, 20, { fill: timeColors[i] === C.blue ? FILL.blue : FILL.red, radius: 10, visible: false });
          const txt = s.text(label, { x: 140, y: ry + 10, size: 20, font: 'mono', color: timeColors[i], anchor: [0, 0.5], visible: false });
          return { dot, txt };
        });

        const deadLabel = s.text('DEADLOCK — neither thread can proceed', { x: 480, y: 440, size: 26, color: C.red, visible: false });

        const timeline = s.line(110, 175, 110, 420, { color: C.muted, dash: true });

        return { intro, t1Box, t1L, t2Box, t2L, tRows, timeline, deadLabel };
      },
      steps: [
        { say: 'Welcome to this supplementary lecture on deadlock. This is not part of CSE 4202 but provides useful background from OSTEP chapter 32. Consider two threads, each needing two locks.', do: (s, o) => s.all(o.intro.fadeIn(), o.t1Box.fadeIn(), o.t1L.fadeIn(), o.t2Box.fadeIn(), o.t2L.fadeIn()) },
        { say: 'Thread 1 acquires lock A. The lock is free, so it succeeds.', do: async (s, o) => { await o.timeline.draw(); await s.all(o.tRows[0].dot.fadeIn(), o.tRows[0].txt.fadeIn()); } },
        { say: 'Now the scheduler switches. Thread 2 acquires lock B. Also succeeds.', do: (s, o) => s.all(o.tRows[1].dot.fadeIn(), o.tRows[1].txt.fadeIn()) },
        { say: 'Thread 1 tries to acquire lock B — but Thread 2 holds it. Blocked. Thread 2 tries to acquire lock A — but Thread 1 holds it. Also blocked.', do: async (s, o) => { await s.all(o.tRows[2].dot.fadeIn(), o.tRows[2].txt.fadeIn()); await s.all(o.tRows[3].dot.fadeIn(), o.tRows[3].txt.fadeIn()); } },
        { say: 'Neither thread can ever make progress. This is a deadlock: a permanent circular wait on resources.', do: (s, o) => o.deadLabel.fadeIn() },
      ],
    },

    /* ── 2. four-conditions ── */
    {
      id: 'four-conditions',
      title: 'Coffman\'s four conditions',
      scene(s) {
        const title = s.text('Four Necessary Conditions for Deadlock', { x: 480, y: 40, size: 26, color: C.purple, visible: false });

        const conditions = [
          { label: '1. Mutual Exclusion', desc: 'Resources are non-sharable — only one thread holds at a time', color: C.blue },
          { label: '2. Hold and Wait', desc: 'A thread holds one resource while waiting for another', color: C.teal },
          { label: '3. No Preemption', desc: 'Resources cannot be forcibly taken away', color: C.orange },
          { label: '4. Circular Wait', desc: 'A cycle of threads, each waiting on the next', color: C.red },
        ];
        const cards = conditions.map((c, i) => {
          const cy = 100 + i * 120;
          const box = s.rect(80, cy, 800, 95, { fill: `color-mix(in srgb, ${c.color} 12%, transparent)`, color: c.color, radius: 10, visible: false });
          const lbl = s.text(c.label, { x: 110, y: cy + 30, size: 22, color: c.color, anchor: [0, 0.5], visible: false });
          const dsc = s.text(c.desc, { x: 110, y: cy + 65, size: 18, color: C.muted, anchor: [0, 0.5], visible: false });
          return { box, lbl, dsc };
        });

        const allFour = s.text('ALL four must hold simultaneously for deadlock to occur', { x: 480, y: 570, size: 22, color: C.green, visible: false });

        return { title, cards, allFour };
      },
      steps: [
        { say: 'Coffman and colleagues identified four conditions that must all hold simultaneously for a deadlock.', do: (s, o) => o.title.fadeIn() },
        { say: 'First, mutual exclusion: the resources involved are non-sharable. Only one thread can use each at a time.', do: (s, o) => s.all(o.cards[0].box.fadeIn(), o.cards[0].lbl.fadeIn(), o.cards[0].dsc.fadeIn()) },
        { say: 'Second, hold and wait: a thread already holds at least one resource while requesting another.', do: (s, o) => s.all(o.cards[1].box.fadeIn(), o.cards[1].lbl.fadeIn(), o.cards[1].dsc.fadeIn()) },
        { say: 'Third, no preemption: you cannot forcibly take a resource away from a thread that holds it.', do: (s, o) => s.all(o.cards[2].box.fadeIn(), o.cards[2].lbl.fadeIn(), o.cards[2].dsc.fadeIn()) },
        { say: 'Fourth, circular wait: there is a cycle of threads, each waiting for a resource the next one holds. If even one of these conditions is broken, deadlock cannot occur.', do: async (s, o) => { await s.all(o.cards[3].box.fadeIn(), o.cards[3].lbl.fadeIn(), o.cards[3].dsc.fadeIn()); await o.allFour.fadeIn(); } },
      ],
    },

    /* ── 3. rag ── */
    {
      id: 'rag',
      title: 'Resource-allocation graph',
      scene(s) {
        const title = s.text('Resource-Allocation Graph (RAG)', { x: 480, y: 30, size: 24, color: C.purple, visible: false });

        // Processes as circles (using rects with high radius)
        const p1 = s.rect(130, 180, 80, 80, { fill: FILL.blue, radius: 40, visible: false });
        const p1L = s.text('P1', { x: 170, y: 220, size: 24, color: C.blue, visible: false });
        const p2 = s.rect(730, 180, 80, 80, { fill: FILL.red, radius: 40, visible: false });
        const p2L = s.text('P2', { x: 770, y: 220, size: 24, color: C.red, visible: false });

        // Resources as squares with dot (instance)
        const r1 = s.rect(400, 100, 80, 80, { color: C.purple, radius: 4, fill: FILL.purple, visible: false });
        const r1L = s.text('R1', { x: 440, y: 125, size: 20, color: C.purple, visible: false });
        const r1Dot = s.rect(425, 150, 10, 10, { fill: C.purple, radius: 5, visible: false });

        const r2 = s.rect(400, 320, 80, 80, { color: C.orange, radius: 4, fill: FILL.orange, visible: false });
        const r2L = s.text('R2', { x: 440, y: 345, size: 20, color: C.orange, visible: false });
        const r2Dot = s.rect(425, 370, 10, 10, { fill: C.orange, radius: 5, visible: false });

        // Legend
        const legReq = s.text('P → R  =  request edge', { x: 100, y: 450, size: 18, color: C.muted, anchor: [0, 0.5], visible: false });
        const legAssign = s.text('R → P  =  assignment edge', { x: 100, y: 480, size: 18, color: C.muted, anchor: [0, 0.5], visible: false });

        // Edges: P1 holds R1, requests R2; P2 holds R2, requests R1
        const assignR1P1 = s.arrow(400, 215, 210, 215, { color: C.purple }); // R1 → P1
        const reqP1R2 = s.arrow(190, 260, 400, 350, { color: C.blue });     // P1 → R2
        const assignR2P2 = s.arrow(480, 355, 730, 230, { color: C.orange }); // R2 → P2
        const reqP2R1 = s.arrow(750, 180, 480, 140, { color: C.red });      // P2 → R1

        const cycleLabel = s.text('Cycle detected → DEADLOCK', { x: 480, y: 530, size: 26, color: C.red, visible: false });

        return { title, p1, p1L, p2, p2L, r1, r1L, r1Dot, r2, r2L, r2Dot, legReq, legAssign, assignR1P1, reqP1R2, assignR2P2, reqP2R1, cycleLabel };
      },
      steps: [
        { say: 'A resource-allocation graph, or RAG, visualises the relationship between processes and resources. Processes are circles. Resources are squares, with a dot for each instance.', do: (s, o) => s.all(o.title.fadeIn(), o.p1.fadeIn(), o.p1L.fadeIn(), o.p2.fadeIn(), o.p2L.fadeIn(), o.r1.fadeIn(), o.r1L.fadeIn(), o.r1Dot.fadeIn(), o.r2.fadeIn(), o.r2L.fadeIn(), o.r2Dot.fadeIn()) },
        { say: 'An arrow from a resource to a process is an assignment edge: the process holds that resource. R1 is assigned to P1.', do: async (s, o) => { await o.assignR1P1.draw(); await o.legAssign.fadeIn(); } },
        { say: 'An arrow from a process to a resource is a request edge: the process is waiting for it. P1 requests R2.', do: async (s, o) => { await o.reqP1R2.draw(); await o.legReq.fadeIn(); } },
        { say: 'Now P2 holds R2 and requests R1. Follow the edges: P1 → R2 → P2 → R1 → P1. That is a cycle.', do: async (s, o) => { await o.assignR2P2.draw(); await o.reqP2R1.draw(); } },
        { say: 'When every resource has a single instance, a cycle in the RAG means deadlock.', do: (s, o) => o.cycleLabel.fadeIn() },
      ],
    },

    /* ── 4. try-rag ── */
    {
      id: 'try-rag',
      kind: 'try',
      title: 'Is there a deadlock?',
      say: 'Your turn.',
      prompt: 'Three processes P1, P2, P3 and three single-instance resources R1, R2, R3.\n\n• P1 holds R1, requests R2\n• P2 holds R2, requests R3\n• P3 holds R3, requests R1\n\nIs there a deadlock?',
      answer: { type: 'choice', value: 'yes' },
      choices: [
        { id: 'yes', label: 'Yes — cycle P1→R2→P2→R3→P3→R1→P1', why: 'Correct. Following the edges traces a cycle through all three processes. With single-instance resources, a cycle means deadlock.' },
        { id: 'no', label: 'No — P3 can release R3 first', why: 'P3 is waiting for R1 which P1 holds. P3 cannot release anything until its request is granted.' },
        { id: 'maybe', label: 'Need more information', why: 'With single instances, a cycle is both necessary and sufficient for deadlock. We have enough information.' },
      ],
      hint: 'Trace the edges: does following request and assignment edges lead back to where you started?',
      solution: ['P1 → R2 → P2 → R3 → P3 → R1 → P1 forms a **cycle**. Each resource has one instance, so the cycle proves deadlock.'],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 5. rag-multi ── */
    {
      id: 'rag-multi',
      title: 'Multi-instance resources',
      scene(s) {
        const title = s.text('Multi-Instance: Cycle ≠ Deadlock', { x: 480, y: 30, size: 24, color: C.purple, visible: false });

        // Resource with 2 instances
        const r1 = s.rect(370, 110, 120, 70, { color: C.purple, radius: 4, fill: FILL.purple, visible: false });
        const r1L = s.text('R1 (2 instances)', { x: 430, y: 130, size: 18, color: C.purple, visible: false });
        const dot1 = s.rect(400, 155, 10, 10, { fill: C.purple, radius: 5, visible: false });
        const dot2 = s.rect(445, 155, 10, 10, { fill: C.purple, radius: 5, visible: false });

        // 3 processes
        const p1 = s.rect(60, 250, 70, 70, { fill: FILL.blue, radius: 35, visible: false });
        const p1L = s.text('P1', { x: 95, y: 285, size: 20, color: C.blue, visible: false });
        const p2 = s.rect(430, 300, 70, 70, { fill: FILL.red, radius: 35, visible: false });
        const p2L = s.text('P2', { x: 465, y: 335, size: 20, color: C.red, visible: false });
        const p3 = s.rect(790, 250, 70, 70, { fill: FILL.teal, radius: 35, visible: false });
        const p3L = s.text('P3', { x: 825, y: 285, size: 20, color: C.teal, visible: false });

        // Edges
        const assignR1P1 = s.arrow(370, 155, 130, 270, { color: C.purple });
        const assignR1P3 = s.arrow(490, 155, 790, 270, { color: C.purple });
        const reqP2R1 = s.arrow(465, 300, 430, 180, { color: C.red });

        const note1 = s.text('P1 holds one instance. P3 holds the other. P2 requests R1.', { x: 480, y: 430, size: 20, color: C.muted, visible: false });
        const note2 = s.text('There is a cycle, but when P1 or P3 finishes, P2 gets the resource.', { x: 480, y: 470, size: 20, color: C.green, visible: false });
        const note3 = s.text('Multi-instance: use the full reduction algorithm to detect deadlock', { x: 480, y: 530, size: 20, color: C.orange, visible: false });

        return { title, r1, r1L, dot1, dot2, p1, p1L, p2, p2L, p3, p3L, assignR1P1, assignR1P3, reqP2R1, note1, note2, note3 };
      },
      steps: [
        { say: 'What if a resource has multiple instances? Here R1 has two instances, shown by two dots.', do: (s, o) => s.all(o.title.fadeIn(), o.r1.fadeIn(), o.r1L.fadeIn(), o.dot1.fadeIn(), o.dot2.fadeIn()) },
        { say: 'P1 holds one instance and P3 holds the other. P2 requests R1.', do: (s, o) => s.all(o.p1.fadeIn(), o.p1L.fadeIn(), o.p2.fadeIn(), o.p2L.fadeIn(), o.p3.fadeIn(), o.p3L.fadeIn(), o.assignR1P1.draw(), o.assignR1P3.draw(), o.reqP2R1.draw(), o.note1.fadeIn()) },
        { say: 'There are cycles in the graph, but no deadlock. When P1 or P3 finishes and releases its instance, P2 can proceed.', do: (s, o) => o.note2.fadeIn() },
        { say: 'For multi-instance resources, a cycle is necessary but not sufficient. You need the full reduction algorithm, or the Banker\'s algorithm, to detect true deadlock.', do: (s, o) => o.note3.fadeIn() },
      ],
    },

    /* ── 6. prevention ── */
    {
      id: 'prevention',
      title: 'Deadlock prevention',
      scene(s) {
        const title = s.text('Prevention: Break One Condition', { x: 480, y: 30, size: 24, color: C.purple, visible: false });

        const strategies = [
          { cond: '1. Mutual Exclusion', fix: 'Use lock-free data structures (often impractical)', color: C.blue },
          { cond: '2. Hold and Wait', fix: 'Request ALL resources at once before starting', color: C.teal },
          { cond: '3. No Preemption', fix: 'Allow rollback: if request fails, release what you hold', color: C.orange },
          { cond: '4. Circular Wait', fix: 'Total ordering: always acquire locks in a fixed order', color: C.red },
        ];
        const rows = strategies.map((st, i) => {
          const ry = 90 + i * 120;
          const condBox = s.rect(40, ry, 300, 90, { fill: `color-mix(in srgb, ${st.color} 12%, transparent)`, color: st.color, radius: 8, visible: false });
          const condL = s.text(st.cond, { x: 55, y: ry + 30, size: 20, color: st.color, anchor: [0, 0.5], visible: false });
          const arrow = s.text('→', { x: 360, y: ry + 45, size: 28, color: C.muted, visible: false });
          const fixBox = s.rect(400, ry, 520, 90, { fill: FILL.green, radius: 8, visible: false });
          const fixL = s.text(st.fix, { x: 415, y: ry + 45, size: 18, color: C.green, anchor: [0, 0.5], width: 490, visible: false });
          return { condBox, condL, arrow, fixBox, fixL };
        });

        const practical = s.text('Most practical: total ordering (Linux lockdep enforces it)', { x: 480, y: 570, size: 20, color: C.green, visible: false });

        return { title, rows, practical };
      },
      steps: [
        { say: 'Deadlock prevention means designing your system so that at least one of the four conditions can never hold.', do: (s, o) => o.title.fadeIn() },
        { say: 'To break mutual exclusion, use lock-free structures. That eliminates the problem but is often impractical for complex operations.', do: (s, o) => s.all(o.rows[0].condBox.fadeIn(), o.rows[0].condL.fadeIn(), o.rows[0].arrow.fadeIn(), o.rows[0].fixBox.fadeIn(), o.rows[0].fixL.fadeIn()) },
        { say: 'To break hold and wait, request all resources atomically before starting. No partial holding means no deadlock, but it wastes resources.', do: (s, o) => s.all(o.rows[1].condBox.fadeIn(), o.rows[1].condL.fadeIn(), o.rows[1].arrow.fadeIn(), o.rows[1].fixBox.fadeIn(), o.rows[1].fixL.fadeIn()) },
        { say: 'To break no-preemption, allow rollback: if you cannot get a resource, release everything and retry. Databases use this approach.', do: (s, o) => s.all(o.rows[2].condBox.fadeIn(), o.rows[2].condL.fadeIn(), o.rows[2].arrow.fadeIn(), o.rows[2].fixBox.fadeIn(), o.rows[2].fixL.fadeIn()) },
        { say: 'To break circular wait, impose a total ordering on locks. Always acquire them in that order. This is the most practical strategy — Linux\'s `lockdep`{lockdep} tool enforces it.', do: async (s, o) => { await s.all(o.rows[3].condBox.fadeIn(), o.rows[3].condL.fadeIn(), o.rows[3].arrow.fadeIn(), o.rows[3].fixBox.fadeIn(), o.rows[3].fixL.fadeIn()); await o.practical.fadeIn(); } },
      ],
    },

    /* ── 7. blanks-dl ── */
    {
      id: 'blanks-dl',
      kind: 'blanks',
      title: 'The four conditions',
      say: 'Fill in the blanks.',
      prompt: 'Name Coffman\'s four necessary conditions for deadlock.',
      lines: [
        ["1. ", { id: "b1", answer: { type: "text", value: "mutual exclusion", accept: ["mutual exclusion", "mutex"] }, width: 12 }],
        ["2. ", { id: "b2", answer: { type: "text", value: "hold and wait", accept: ["hold and wait", "hold & wait"] }, width: 10 }],
        ["3. ", { id: "b3", answer: { type: "text", value: "no preemption", accept: ["no preemption"] }, width: 10 }],
        ["4. ", { id: "b4", answer: { type: "text", value: "circular wait", accept: ["circular wait"] }, width: 10 }],
      ],
      solution: [
        '**Mutual exclusion** — resources are non-sharable.',
        '**Hold and wait** — a thread holds one resource while requesting another.',
        '**No preemption** — resources cannot be forcibly taken.',
        '**Circular wait** — a cycle of threads each waiting on the next.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 8. banker-setup ── */
    {
      id: 'banker-setup',
      title: 'Banker\'s algorithm: the idea',
      scene(s) {
        const title = s.text('Banker\'s Algorithm (Dijkstra, 1965)', { x: 480, y: 30, size: 24, color: C.purple, visible: false });

        const analogy = s.rect(80, 80, 800, 100, { fill: FILL.purple, radius: 10, visible: false });
        const aL1 = s.text('Analogy: a banker who never lends so much that they', { x: 100, y: 110, size: 20, color: C.purple, anchor: [0, 0.5], visible: false });
        const aL2 = s.text('cannot satisfy any customer\'s maximum demand.', { x: 100, y: 145, size: 20, color: C.purple, anchor: [0, 0.5], visible: false });

        const step1 = s.rect(60, 220, 260, 80, { fill: FILL.blue, radius: 8, visible: false });
        const s1L = s.text('Each process declares\nits MAX need up front', { x: 190, y: 260, size: 18, color: C.blue, width: 220, align: 'center', visible: false });

        const step2 = s.rect(350, 220, 260, 80, { fill: FILL.teal, radius: 8, visible: false });
        const s2L = s.text('On each request, check:\nis the new state safe?', { x: 480, y: 260, size: 18, color: C.teal, width: 220, align: 'center', visible: false });

        const step3 = s.rect(640, 220, 260, 80, { fill: FILL.green, radius: 8, visible: false });
        const s3L = s.text('Safe = at least one\nsequence can finish', { x: 770, y: 260, size: 18, color: C.green, width: 220, align: 'center', visible: false });

        const defn = s.text('Safe state: ∃ a sequence ⟨P₁, P₂, …, Pₙ⟩ where each Pᵢ can finish\nwith currently available + resources held by earlier Pⱼ', { x: 480, y: 390, size: 20, color: C.ink, width: 800, align: 'center', visible: false });

        const key = s.text('Key: safe → no deadlock. Unsafe ≠ deadlock, but no guarantee.', { x: 480, y: 480, size: 20, color: C.orange, visible: false });

        return { title, analogy, aL1, aL2, step1, s1L, step2, s2L, step3, s3L, defn, key };
      },
      steps: [
        { say: 'The Banker\'s algorithm is a deadlock avoidance strategy invented by Dijkstra. The analogy: a banker never lends so much cash that they cannot satisfy any customer\'s maximum demand.', do: (s, o) => s.all(o.title.fadeIn(), o.analogy.fadeIn(), o.aL1.fadeIn(), o.aL2.fadeIn()) },
        { say: 'Each process declares its maximum resource need when it starts. On every request, the OS asks: if I grant this, is the resulting state safe?', do: (s, o) => s.all(o.step1.fadeIn(), o.s1L.fadeIn(), o.step2.fadeIn(), o.s2L.fadeIn()) },
        { say: 'A state is safe if there exists at least one sequence in which every process can finish — each one eventually gets its maximum need and releases its resources.', do: (s, o) => s.all(o.step3.fadeIn(), o.s3L.fadeIn(), o.defn.fadeIn()) },
        { say: 'Important: a safe state guarantees no deadlock. An unsafe state does not mean deadlock will happen, but the OS can no longer guarantee it won\'t.', do: (s, o) => o.key.fadeIn() },
      ],
    },

    /* ── 9. banker-example ── */
    {
      id: 'banker-example',
      title: 'Banker\'s worked example',
      scene(s) {
        const title = s.text('3 processes, 3 resource types — Available = [2, 3, 0]', { x: 480, y: 25, size: 20, color: C.purple, visible: false });

        // Allocation matrix
        const allocLabel = s.text('Allocation', { x: 170, y: 65, size: 20, color: C.blue, visible: false });
        const allocObjs = matrixTable(s, {
          x: 40, y: 80,
          headers: ['A', 'B', 'C'],
          rowLabels: ['P0', 'P1', 'P2'],
          data: [[0, 1, 0], [3, 0, 2], [2, 1, 1]],
          headerColor: C.purple,
          rowColors: [C.ink, C.ink, C.ink],
        });

        // Max matrix
        const maxLabel = s.text('Max', { x: 480, y: 65, size: 20, color: C.orange, visible: false });
        const maxObjs = matrixTable(s, {
          x: 350, y: 80,
          headers: ['A', 'B', 'C'],
          rowLabels: ['P0', 'P1', 'P2'],
          data: [[6, 4, 2], [4, 2, 2], [5, 3, 3]],
          headerColor: C.purple,
          rowColors: [C.ink, C.ink, C.ink],
        });

        // Need = Max - Allocation
        const needLabel = s.text('Need = Max − Alloc', { x: 790, y: 65, size: 20, color: C.teal, visible: false });
        const needObjs = matrixTable(s, {
          x: 650, y: 80,
          headers: ['A', 'B', 'C'],
          rowLabels: ['P0', 'P1', 'P2'],
          data: [[6, 3, 2], [1, 2, 0], [3, 2, 2]],
          headerColor: C.purple,
          rowColors: [C.ink, C.ink, C.ink],
        });

        // Work through safe sequence
        const avail0 = s.text('Available = [2, 3, 0]', { x: 100, y: 280, size: 20, font: 'mono', color: C.purple, anchor: [0, 0.5], visible: false });

        const step1Box = s.rect(40, 310, 880, 50, { fill: FILL.green, radius: 8, visible: false });
        const step1L = s.text('P1 need [1,2,0] ≤ [2,3,0] ✓ → finish, release [3,0,2] → Avail = [5, 3, 2]', { x: 60, y: 335, size: 18, font: 'mono', color: C.green, anchor: [0, 0.5], visible: false });

        const step2Box = s.rect(40, 370, 880, 50, { fill: FILL.green, radius: 8, visible: false });
        const step2L = s.text('P2 need [3,2,2] ≤ [5,3,2] ✓ → finish, release [2,1,1] → Avail = [7, 4, 3]', { x: 60, y: 395, size: 18, font: 'mono', color: C.green, anchor: [0, 0.5], visible: false });

        const step3Box = s.rect(40, 430, 880, 50, { fill: FILL.green, radius: 8, visible: false });
        const step3L = s.text('P0 need [6,3,2] ≤ [7,4,3] ✓ → finish. All done!', { x: 60, y: 455, size: 18, font: 'mono', color: C.green, anchor: [0, 0.5], visible: false });

        const result = s.text('Safe sequence: ⟨P1, P2, P0⟩', { x: 480, y: 530, size: 24, color: C.green, visible: false });

        return { title, allocLabel, allocObjs, maxLabel, maxObjs, needLabel, needObjs, avail0, step1Box, step1L, step2Box, step2L, step3Box, step3L, result };
      },
      steps: [
        { say: 'Let\'s work a concrete example. Three processes, three resource types A, B, C. Currently available: two, three, zero.', do: (s, o) => s.all(o.title.fadeIn(), o.avail0.fadeIn()) },
        { say: 'Here are the Allocation matrix showing what each process currently holds, the Max matrix showing the maximum each will ever need, and the Need matrix which is Max minus Allocation.', do: (s, o) => s.all(o.allocLabel.fadeIn(), ...o.allocObjs.map(x => x.fadeIn()), o.maxLabel.fadeIn(), ...o.maxObjs.map(x => x.fadeIn()), o.needLabel.fadeIn(), ...o.needObjs.map(x => x.fadeIn())) },
        { say: 'We simulate: find any process whose Need fits in Available. P0 needs six, three, two — too much. P1 needs one, two, zero which fits in two, three, zero. P1 runs to completion and releases its allocation. Available becomes five, three, two.', do: (s, o) => s.all(o.step1Box.fadeIn(), o.step1L.fadeIn()) },
        { say: 'Now P2 needs three, two, two which fits in five, three, two. P2 finishes and releases its resources. Available becomes seven, four, three.', do: (s, o) => s.all(o.step2Box.fadeIn(), o.step2L.fadeIn()) },
        { say: 'Finally P0 needs six, three, two which fits in seven, four, three. P0 finishes. Everyone completed — the safe sequence is P1, P2, P0.', do: (s, o) => s.all(o.step3Box.fadeIn(), o.step3L.fadeIn(), o.result.fadeIn()) },
      ],
    },

    /* ── 10. banker-unsafe ── */
    {
      id: 'banker-unsafe',
      title: 'Unsafe state',
      scene(s) {
        const title = s.text('Granting a Request → Unsafe State', { x: 480, y: 30, size: 24, color: C.orange, visible: false });

        const before = s.text('From the previous safe state: Available = [2, 3, 0]', { x: 480, y: 80, size: 20, color: C.green, visible: false });
        const after = s.text('P2 requests [2, 0, 0]. If granted:', { x: 480, y: 120, size: 20, color: C.orange, visible: false });

        const newAlloc = s.text('P2 Alloc → [4, 1, 1]   P2 Need → [1, 2, 2]', { x: 480, y: 170, size: 20, font: 'mono', color: C.orange, visible: false });
        const newAvail = s.text('Available → [0, 3, 0]', { x: 480, y: 210, size: 22, font: 'mono', color: C.orange, visible: false });

        const checkRows = [
          { proc: 'P0', need: '[6, 3, 2]', fits: '> [0,3,0]  ✗', color: C.red },
          { proc: 'P1', need: '[1, 2, 0]', fits: '> [0,3,0]  ✗  (1 > 0)', color: C.red },
          { proc: 'P2', need: '[1, 2, 2]', fits: '> [0,3,0]  ✗  (1 > 0)', color: C.red },
        ];
        const checks = checkRows.map((cr, i) => {
          const ry = 260 + i * 60;
          const bg = s.rect(100, ry, 760, 50, { fill: FILL.red, radius: 8, visible: false });
          const txt = s.text(`${cr.proc}: need ${cr.need}  ${cr.fits}`, { x: 130, y: ry + 25, size: 20, font: 'mono', color: cr.color, anchor: [0, 0.5], visible: false });
          return { bg, txt };
        });

        const stuck = s.text('No process can proceed — zero A resources available, everyone needs at least 1', { x: 480, y: 460, size: 20, color: C.red, visible: false });
        const deny = s.text('UNSAFE → Banker denies P2\'s request', { x: 480, y: 520, size: 26, color: C.red, visible: false });

        return { title, before, after, newAlloc, newAvail, checks, stuck, deny };
      },
      steps: [
        { say: 'Using the same system, suppose P2 requests two more units of resource A. If we tentatively grant it, P2\'s allocation becomes four, one, one and Available drops to zero, three, zero.', do: (s, o) => s.all(o.title.fadeIn(), o.before.fadeIn(), o.after.fadeIn(), o.newAlloc.fadeIn(), o.newAvail.fadeIn()) },
        { say: 'Now we run the safety check. P0 needs six, three, two — far more than zero, three, zero. P1 needs one, two, zero — but one is more than zero A. P2 needs one, two, two — also needs at least one A.', do: (s, o) => s.all(...o.checks.map(c => s.all(c.bg.fadeIn(), c.txt.fadeIn()))) },
        { say: 'No process can run because there are zero units of resource A available and every process needs at least one. We are stuck.', do: (s, o) => o.stuck.fadeIn() },
        { say: 'The state is unsafe — no safe sequence exists. The Banker\'s algorithm denies P2\'s request. P2 must wait until more resources are freed.', do: (s, o) => o.deny.fadeIn() },
      ],
    },

    /* ── 11. try-safe ── */
    {
      id: 'try-safe',
      kind: 'try',
      title: 'Is P1\'s request safe?',
      say: 'Your turn.',
      prompt: 'Two processes, two resource types.\n\n• Available = [1, 1]\n• P0: Allocation = [1, 0], Need = [1, 1]\n• P1: Allocation = [0, 1], Need = [0, 1]\n\nP1 requests [0, 1]. If granted, Available becomes [1, 0]. Is the resulting state safe?',
      answer: { type: 'choice', value: 'safe' },
      choices: [
        { id: 'safe', label: 'Yes — safe (sequence ⟨P0, P1⟩)', why: 'Correct. P1 now has its max so its Need becomes [0,0] ≤ [1,0]. P1 finishes → Available=[1,1]. Then P0 needs [1,1] ≤ [1,1]. Both complete.' },
        { id: 'unsafe', label: 'No — unsafe', why: 'After granting, P1\'s Need becomes [0,0]. P1 can finish immediately, releasing [0,2]. Then P0 can finish. The state is safe.' },
      ],
      hint: 'After granting, P1\'s allocation is [0,2] and its Need drops to [0,0]. It can finish immediately.',
      solution: [
        'Grant the request: P1 allocation → [0, 2], P1 need → [0, 0], Available → [1, 0].',
        'P1 need [0, 0] ≤ [1, 0] ✓ — P1 finishes, releases [0, 2] → Available = [1, 2].',
        'P0 need [1, 1] ≤ [1, 2] ✓ — P0 finishes. Safe sequence: ⟨P1, P0⟩.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 12. workout-banker ── */
    {
      id: 'workout-banker',
      kind: 'workout',
      title: 'Banker\'s algorithm: full workout',
      say: 'Work it out.',
      prompt: 'Four processes, three resource types. Available = [2, 1, 0].\n\n| Process | Allocation | Max    | Need   |\n|---------|-----------|--------|--------|\n| P0      | [0,0,1]   | [0,0,1]| [0,0,0]|\n| P1      | [1,0,0]   | [1,7,5]| [0,7,5]|\n| P2      | [1,3,5]   | [2,3,5]| [1,0,0]|\n| P3      | [0,6,3]   | [0,6,5]| [0,0,2]|\n\nIs this state safe? If so, give a safe sequence. If not, explain why.',
      answer: { type: 'proof' },
      hints: [
        'First find any process whose Need ≤ Available.',
        'P0 needs [0,0,0] — can it run with Available = [2,1,0]?',
        'After each process finishes, add its Allocation back to Available.',
      ],
      solution: [
        'Available = [2, 1, 0].',
        'P0: Need [0,0,0] ≤ [2,1,0] ✓ → finishes, releases [0,0,1] → Available = [2, 1, 1].',
        'P3: Need [0,0,2] ≤ [2,1,1]? No (2 > 1). P2: Need [1,0,0] ≤ [2,1,1] ✓ → finishes, releases [1,3,5] → Available = [3, 4, 6].',
        'P3: Need [0,0,2] ≤ [3,4,6] ✓ → finishes, releases [0,6,3] → Available = [3, 10, 9].',
        'P1: Need [0,7,5] ≤ [3,10,9] ✓ → finishes.',
        '**Safe sequence: ⟨P0, P2, P3, P1⟩.**',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 13. detection ── */
    {
      id: 'detection',
      title: 'Deadlock detection & recovery',
      scene(s) {
        const title = s.text('Detection: Let Deadlock Happen, Then Fix It', { x: 480, y: 30, size: 24, color: C.purple, visible: false });

        const phase1 = s.rect(60, 90, 260, 100, { fill: FILL.blue, radius: 10, visible: false });
        const p1L = s.text('1. Allow deadlock', { x: 190, y: 120, size: 20, color: C.blue, visible: false });
        const p1D = s.text('No prevention overhead', { x: 190, y: 155, size: 16, color: C.muted, visible: false });

        const phase2 = s.rect(350, 90, 260, 100, { fill: FILL.orange, radius: 10, visible: false });
        const p2L = s.text('2. Detect cycles', { x: 480, y: 120, size: 20, color: C.orange, visible: false });
        const p2D = s.text('Run periodically or\non resource timeout', { x: 480, y: 155, size: 16, color: C.muted, width: 220, align: 'center', visible: false });

        const phase3 = s.rect(640, 90, 260, 100, { fill: FILL.red, radius: 10, visible: false });
        const p3L = s.text('3. Recover', { x: 770, y: 120, size: 20, color: C.red, visible: false });
        const p3D = s.text('Kill a process or\npreempt a resource', { x: 770, y: 155, size: 16, color: C.muted, width: 220, align: 'center', visible: false });

        const algo = s.text('Detection algorithm ≈ Banker\'s safety check,\nbut run on the current state (no hypothetical grants)', { x: 480, y: 260, size: 20, color: C.teal, width: 700, align: 'center', visible: false });

        const recovList = [
          'Kill one deadlocked process (lose its work)',
          'Kill all deadlocked processes (drastic)',
          'Preempt a resource and roll back the holder',
          'Pick victim with lowest cost (priority, runtime, resources held)',
        ];
        const recovItems = recovList.map((txt, i) => {
          const ry = 330 + i * 45;
          return s.text('• ' + txt, { x: 100, y: ry, size: 18, color: C.ink, anchor: [0, 0.5], visible: false });
        });

        const dbNote = s.text('Databases use this: deadlock detection + transaction rollback', { x: 480, y: 540, size: 20, color: C.green, visible: false });

        return { title, phase1, p1L, p1D, phase2, p2L, p2D, phase3, p3L, p3D, algo, recovItems, dbNote };
      },
      steps: [
        { say: 'The third approach is detection: let deadlocks happen, then find and fix them.', do: (s, o) => o.title.fadeIn() },
        { say: 'First, allow deadlocks — no expensive prevention. Second, run a detection algorithm periodically or when a process has waited too long.', do: (s, o) => s.all(o.phase1.fadeIn(), o.p1L.fadeIn(), o.p1D.fadeIn(), o.phase2.fadeIn(), o.p2L.fadeIn(), o.p2D.fadeIn()) },
        { say: 'The detection algorithm is similar to the Banker\'s safety check, but it examines the current state rather than a hypothetical future.', do: (s, o) => s.all(o.phase3.fadeIn(), o.p3L.fadeIn(), o.p3D.fadeIn(), o.algo.fadeIn()) },
        { say: 'Recovery options include killing one deadlocked process, killing all of them, or preempting a resource and rolling back the victim. The victim is chosen by cost — lowest priority, least work lost.', do: (s, o) => s.all(...o.recovItems.map(it => it.fadeIn())) },
        { say: 'Databases are the classic example. They detect deadlocked transactions by finding cycles in the wait-for graph, then abort the cheapest transaction to break the cycle.', do: (s, o) => o.dbNote.fadeIn() },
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
        '**Prevention** breaks a necessary condition at design time. Advantage: deadlocks are impossible. Disadvantage: restrictive — total ordering limits flexibility, requesting all resources up front wastes them.',
        '**Avoidance** (Banker\'s algorithm) checks every request against the safe-state criterion. Advantage: more flexible than prevention — requests succeed as long as safety is maintained. Disadvantage: requires advance knowledge of maximum needs and is O(m × n²) per request.',
        '**Detection** allows deadlocks and periodically scans for cycles. Advantage: no overhead on the normal path and no advance knowledge needed. Disadvantage: recovery (killing a process or rolling back) loses work and may cause starvation if the same process is always picked as victim.',
      ],
    },
  ],
};
