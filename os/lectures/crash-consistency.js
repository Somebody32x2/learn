/**
 * Lecture · Crash consistency and journaling (supplementary).
 * The crash-consistency problem, fsck, write-ahead journaling, LFS, RAID.
 * References: OSTEP 38, 42–43.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5] };

// ---------------------------------------------------------------- lecture

export default {
  id: 'crash-consistency',
  title: 'Crash consistency and journaling',
  goals: [
    'Identify the crash-consistency problem: multiple writes to update a file, any subset may survive',
    'Enumerate crash scenarios for a 3-write file append',
    'Explain how fsck recovers consistency and why it is slow',
    'Trace write-ahead journaling: journal write, commit, checkpoint, free',
    'Compare data, ordered, and writeback journaling modes',
    'Describe the log-structured file system and its garbage collection',
    'Calculate RAID 0/1/4/5 capacity, redundancy, and parity via XOR',
  ],
  beats: [
    // ------------------------------------------------------------ 1
    {
      id: 'crash-problem',
      title: 'The crash-consistency problem',
      scene(s) {
        const title = s.text('Appending to a file: 3 writes', { x: 480, y: 30, size: 34, color: C.ink, visible: false });

        const bx = 140; const gap = 260;
        const makeBlock = (label, color, x, y) => {
          const r = s.rect(x, y, 200, 70, { color, radius: 8, fill: `color-mix(in srgb, ${color} 14%, transparent)`, visible: false });
          const t = s.text(label, { x: x + 100, y: y + 35, size: 24, color, visible: false });
          return { r, t };
        };

        const inode  = makeBlock('Inode (I)', C.blue, bx, 100);
        const bitmap = makeBlock('Bitmap (B)', C.green, bx + gap, 100);
        const data   = makeBlock('Data (D)', C.orange, bx + 2 * gap, 100);

        const arrows = [
          s.arrow(bx + 200, 135, bx + gap, 135, { color: C.muted, width: 2, visible: false }),
          s.arrow(bx + gap + 200, 135, bx + 2 * gap, 135, { color: C.muted, width: 2, visible: false }),
        ];

        const note = s.text('A crash can happen after any 1 or 2\nof these writes — 6 possible crash points.', {
          x: 480, y: 240, size: 24, width: 700, color: C.red, visible: false,
        });

        const disk = s.text('All three must reach disk for consistency.', {
          x: 480, y: 310, size: 22, color: C.muted, visible: false,
        });

        return { title, inode, bitmap, data, arrows, note, disk };
      },
      steps: [
        {
          say: 'This is a supplementary lecture on crash consistency and journaling — material from OSTEP chapters 38, 42, and 43. Appending a block to a file requires three separate writes to disk: updating the inode to point to the new block, marking the bitmap to allocate it, and writing the data block itself.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.inode.r.draw(), o.inode.t.fadeIn());
            await s.all(o.arrows[0].draw());
            await s.all(o.bitmap.r.draw(), o.bitmap.t.fadeIn());
            await s.all(o.arrows[1].draw());
            await s.all(o.data.r.draw(), o.data.t.fadeIn());
          },
        },
        {
          say: 'The problem is simple and brutal: a power failure or kernel crash can happen between any of these writes. If only one or two reach disk, the file system is left in an inconsistent state.',
          do: async (s, o) => {
            await o.note.fadeIn();
          },
        },
        {
          say: 'All three writes must reach disk atomically — but disk hardware can only write one sector at a time. This gap between "need atomic multi-block update" and "get one block at a time" is the crash-consistency problem.',
          do: (s, o) => o.disk.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'crash-scenarios',
      title: 'Six crash scenarios',
      scene(s) {
        const title = s.text('Crash after 1 or 2 writes', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        const scenarios = [
          { wrote: 'D only',   result: 'Harmless: data on disk but nothing points to it. Block is "lost" but FS is consistent.', color: C.green },
          { wrote: 'B only',   result: 'Space leak: bitmap says block is used, but no inode points to it. Block is permanently lost.', color: C.orange },
          { wrote: 'I only',   result: 'Inode points to garbage. Reading the file returns random old data — dangerous!', color: C.red },
          { wrote: 'D + B',    result: 'Block allocated and written, but inode not updated. Inode is stale — space leak.', color: C.orange },
          { wrote: 'D + I',    result: 'Inode points to new block, data is there, but bitmap says block is free — could be re-allocated!', color: C.red },
          { wrote: 'B + I',    result: 'Inode points to block, bitmap marks it used, but data is garbage — read returns junk.', color: C.red },
        ];

        const rows = scenarios.map((sc, i) => {
          const y = 70 + i * 85;
          const lbl = s.text(sc.wrote, { x: 50, y: y + 20, size: 22, color: sc.color, ...L, font: 'mono', visible: false });
          const desc = s.text(sc.result, { x: 200, y: y + 20, size: 19, color: C.muted, ...L, width: 720, visible: false });
          return { lbl, desc };
        });

        return { title, rows };
      },
      steps: [
        {
          say: 'Let us enumerate. With three writes — data D, bitmap B, inode I — there are six crash scenarios where only a subset survives. If only the data block reaches disk, it is harmless: nothing references it. If only the bitmap reaches disk, we get a space leak. If only the inode reaches disk, it points to garbage.',
          do: async (s, o) => {
            await o.title.fadeIn();
            for (let i = 0; i < 3; i++) {
              await s.all(o.rows[i].lbl.fadeIn(), o.rows[i].desc.fadeIn());
            }
          },
        },
        {
          say: 'Now the two-write cases. Data plus bitmap but no inode: space leak again. Data plus inode but no bitmap: the bitmap thinks the block is free, so another file could overwrite it — data corruption. Bitmap plus inode but no data: the inode points to a block full of garbage. Every partial outcome except "data only" is some form of inconsistency.',
          do: async (s, o) => {
            for (let i = 3; i < 6; i++) {
              await s.all(o.rows[i].lbl.fadeIn(), o.rows[i].desc.fadeIn());
            }
          },
        },
      ],
    },

    // ------------------------------------------------------------ 3
    {
      id: 'try-crash',
      kind: 'try',
      title: 'Crash after B + D',
      say: 'Your turn.',
      prompt: 'A crash occurs after the bitmap and data block are written to disk, but before the inode is updated. What is wrong with the file system?',
      answer: { type: 'choice', value: 'Z' },
      choices: [
        { id: 'A', label: 'The file contains garbage data', why: 'The data block was successfully written — the data is correct, just unreachable.' },
        { id: 'Z', label: 'The inode doesn\'t point to the new block; space is leaked', why: 'Correct. The bitmap says the block is used, the data is there, but the inode never got updated — the block is allocated but orphaned.' },
        { id: 'B', label: 'The bitmap shows the block as free', why: 'The bitmap was written successfully. It correctly shows the block as used.' },
        { id: 'C', label: 'No problem — the FS is consistent', why: 'The bitmap says the block is used but no inode references it. That is an inconsistency (space leak).' },
      ],
      hint: 'The inode never got updated. What does the bitmap say? What does the inode say? Do they agree?',
      solution: [
        'The bitmap marks the block as allocated, and the data block contains correct data.',
        'But the inode was never updated to point to that block.',
        'Result: a **space leak**. The block is used according to the bitmap but no file references it. It will never be freed unless fsck detects the mismatch.',
      ],
    },

    // ------------------------------------------------------------ 4
    {
      id: 'fsck',
      title: 'fsck: the brute-force fix',
      scene(s) {
        const title = s.text('fsck — file system check', { x: 480, y: 30, size: 34, color: C.ink, visible: false });

        const steps = [
          { label: 'Check superblock',         color: C.yellow, y: 90 },
          { label: 'Scan all inodes',           color: C.blue,   y: 160 },
          { label: 'Rebuild bitmaps from inodes', color: C.green,  y: 230 },
          { label: 'Walk directory tree',       color: C.purple, y: 300 },
          { label: 'Fix orphans, duplicates, bad pointers', color: C.red, y: 370 },
        ];

        const boxes = steps.map((st) => {
          const bx = 200; const bw = 560; const bh = 50;
          const r = s.rect(bx, st.y, bw, bh, { color: st.color, radius: 8, fill: `color-mix(in srgb, ${st.color} 14%, transparent)`, visible: false });
          const t = s.text(st.label, { x: bx + bw / 2, y: st.y + bh / 2, size: 24, color: st.color, visible: false });
          return { r, t };
        });

        const arrows = steps.slice(0, -1).map((st, i) => {
          const next = steps[i + 1];
          return s.arrow(480, st.y + 50, 480, next.y, { color: C.muted, width: 2, visible: false });
        });

        const slow = s.text('Scans every block → minutes on large disks', { x: 480, y: 450, size: 24, color: C.red, visible: false });

        return { title, boxes, arrows, slow };
      },
      steps: [
        {
          say: 'Before journaling, the solution was `fsck`{F-S-C-K} — a tool that runs at boot after a crash and scans the entire file system. It checks the superblock for sanity, then walks every inode on the disk.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.boxes[0].r.draw(), o.boxes[0].t.fadeIn());
            await o.arrows[0].draw();
            await s.all(o.boxes[1].r.draw(), o.boxes[1].t.fadeIn());
          },
        },
        {
          say: 'From the inodes, `fsck`{F-S-C-K} reconstructs what the bitmaps should look like, then compares. It walks the directory tree to find orphan inodes, duplicate block pointers, and bad references. Any inconsistency is repaired.',
          do: async (s, o) => {
            for (let i = 1; i < 4; i++) {
              await o.arrows[i].draw();
              await s.all(o.boxes[i + 1].r.draw(), o.boxes[i + 1].t.fadeIn());
            }
          },
        },
        {
          say: 'The fatal flaw: `fsck`{F-S-C-K} must read every block on the disk. On a terabyte drive, that takes minutes. On a petabyte storage array, it could take hours. We need something better.',
          do: (s, o) => o.slow.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'journal-idea',
      title: 'Journaling: write-ahead logging',
      scene(s) {
        const title = s.text('Journaling (write-ahead logging)', { x: 480, y: 30, size: 34, color: C.ink, visible: false });

        const idea = s.text('Idea: before writing to the final location,\nwrite all changes to a separate journal first.', {
          x: 480, y: 100, size: 24, width: 700, color: C.blue, visible: false,
        });

        const diskBox = s.rect(80, 220, 800, 100, { color: C.muted, radius: 10, fill: `color-mix(in srgb, ${C.muted} 8%, transparent)`, visible: false });
        const diskLbl = s.text('Disk', { x: 480, y: 210, size: 18, color: C.muted, visible: false });

        const journalBox = s.rect(100, 240, 300, 60, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const journalLbl = s.text('Journal (log)', { x: 250, y: 270, size: 24, color: C.green, visible: false });

        const fsBox = s.rect(560, 240, 300, 60, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const fsLbl = s.text('FS structures', { x: 710, y: 270, size: 24, color: C.blue, visible: false });

        const arr = s.arrow(400, 270, 560, 270, { color: C.yellow, width: 3, visible: false });
        const arrLbl = s.text('replay if crash', { x: 480, y: 250, size: 18, color: C.yellow, visible: false });

        const ext = s.text('ext3, ext4, NTFS, XFS all use journaling.', { x: 480, y: 370, size: 22, color: C.muted, visible: false });

        return { title, idea, diskBox, diskLbl, journalBox, journalLbl, fsBox, fsLbl, arr, arrLbl, ext };
      },
      steps: [
        {
          say: 'The idea behind journaling is borrowed from databases: write-ahead logging. Before modifying the inode, bitmap, or data at their final disk locations, we first write all the changes to a dedicated journal area on disk.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.idea.fadeIn();
          },
        },
        {
          say: 'The journal is a small reserved region of the disk. We write our intended changes there first. Only after the journal entry is complete do we update the actual file system structures.',
          do: async (s, o) => {
            await o.diskBox.draw();
            await o.diskLbl.fadeIn();
            await s.all(o.journalBox.draw(), o.journalLbl.fadeIn());
            await s.all(o.fsBox.draw(), o.fsLbl.fadeIn());
          },
        },
        {
          say: 'If we crash before the journal entry is complete, we discard it — no harm done. If we crash after the journal entry is complete but before the final writes, we replay the journal. ext3, ext4, NTFS, and XFS all use this approach.',
          do: async (s, o) => {
            await s.all(o.arr.draw(), o.arrLbl.fadeIn());
            await o.ext.fadeIn();
          },
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'journal-flow',
      title: 'Journal protocol: 4 steps',
      scene(s) {
        const title = s.text('Journal protocol', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        const steps = [
          { label: '1  Journal write',   desc: 'Write TxBegin, I, B, D to journal', color: C.blue,   y: 80 },
          { label: '2  Journal commit',   desc: 'Write TxEnd (commit block)',       color: C.green,  y: 180 },
          { label: '3  Checkpoint',       desc: 'Write I, B, D to final locations', color: C.purple, y: 280 },
          { label: '4  Free',             desc: 'Mark journal transaction as free',  color: C.muted,  y: 380 },
        ];

        const boxes = steps.map((st) => {
          const bx = 100; const bw = 760;
          const r = s.rect(bx, st.y, bw, 70, { color: st.color, radius: 8, fill: `color-mix(in srgb, ${st.color} 14%, transparent)`, visible: false });
          const lbl = s.text(st.label, { x: bx + 20, y: st.y + 25, size: 26, color: st.color, ...L, visible: false });
          const desc = s.text(st.desc, { x: bx + 20, y: st.y + 52, size: 20, color: C.muted, ...L, visible: false });
          return { r, lbl, desc };
        });

        const arrows = steps.slice(0, -1).map((st, i) => {
          const next = steps[i + 1];
          return s.arrow(480, st.y + 70, 480, next.y, { color: C.muted, width: 2, visible: false });
        });

        const crashNote = s.text('Crash before step 2 → discard\nCrash after step 2 → replay from journal', {
          x: 480, y: 480, size: 22, width: 600, color: C.red, visible: false,
        });

        return { title, boxes, arrows, crashNote };
      },
      steps: [
        {
          say: 'The journal protocol has four steps. First, journal write: we write a transaction begin marker followed by the inode, bitmap, and data block into the journal area.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.boxes[0].r.draw(), o.boxes[0].lbl.fadeIn(), o.boxes[0].desc.fadeIn());
          },
        },
        {
          say: 'Second, journal commit: we write a commit block — the transaction end marker. This single block write is the atomic point. Until this block is on disk, the transaction is not committed.',
          do: async (s, o) => {
            await o.arrows[0].draw();
            await s.all(o.boxes[1].r.draw(), o.boxes[1].lbl.fadeIn(), o.boxes[1].desc.fadeIn());
          },
        },
        {
          say: 'Third, checkpoint: now we write the inode, bitmap, and data to their real locations in the file system. Finally, we mark the journal transaction as free so the space can be reused.',
          do: async (s, o) => {
            await o.arrows[1].draw();
            await s.all(o.boxes[2].r.draw(), o.boxes[2].lbl.fadeIn(), o.boxes[2].desc.fadeIn());
            await o.arrows[2].draw();
            await s.all(o.boxes[3].r.draw(), o.boxes[3].lbl.fadeIn(), o.boxes[3].desc.fadeIn());
          },
        },
        {
          say: 'The key insight: a crash before the commit block is written means the transaction is incomplete — we simply discard it on recovery. A crash after the commit block means we have a complete record in the journal and can replay it to the final locations.',
          do: (s, o) => o.crashNote.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 8
    {
      id: 'blanks-journal',
      kind: 'blanks',
      title: 'Journal fundamentals',
      say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about journaling.',
      lines: [
        [{ tex: '\\text{Before checkpointing, the journal must have a }\\blank{blk}\\text{ block.}',
          blanks: {
            blk: { answer: { type: 'text', accept: ['commit', 'TxEnd', 'transaction end'] }, width: 5, hint: 'What marks a transaction as complete?' },
          } }],
        [{ tex: '\\text{fsck replays the }\\blank{what}\\text{ after a crash.}',
          blanks: {
            what: { answer: { type: 'text', accept: ['journal', 'log', 'journal transactions'] }, width: 5, hint: 'Where are the committed but uncheckpointed writes?' },
          } }],
        [{ tex: '\\text{ext3/ext4 use }\\blank{mode}\\text{ journaling by default.}',
          blanks: {
            mode: { answer: { type: 'text', accept: ['ordered', 'ordered mode'] }, width: 5, hint: 'Not data mode, not writeback — the middle ground.' },
          } }],
      ],
      solution: [
        'Before checkpointing, the journal must have a **commit** block — that is the atomic point of the protocol.',
        'After a crash, recovery replays the **journal** — any committed but uncheckpointed transactions are written to their final locations.',
        'ext3/ext4 default to **ordered** journaling: metadata is journaled, data is written first but not journaled.',
      ],
    },

    // ------------------------------------------------------------ 9
    {
      id: 'journal-modes',
      title: 'Journaling modes',
      scene(s) {
        const title = s.text('Journaling modes', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        const modes = [
          { name: 'Data journaling',    desc: 'Journal data + metadata. Safest, slowest: every byte written twice.', color: C.blue, y: 80 },
          { name: 'Ordered (default)',   desc: 'Journal metadata only. Data written to final location first.\nGuarantees data is on disk before metadata points to it.', color: C.green, y: 210 },
          { name: 'Writeback',          desc: 'Journal metadata only. Data written in any order.\nFastest, but crash can expose stale data.', color: C.red, y: 360 },
        ];

        const cards = modes.map((m) => {
          const r = s.rect(80, m.y, 800, 100, { color: m.color, radius: 10, fill: `color-mix(in srgb, ${m.color} 14%, transparent)`, visible: false });
          const nm = s.text(m.name, { x: 100, y: m.y + 25, size: 26, color: m.color, ...L, visible: false });
          const ds = s.text(m.desc, { x: 100, y: m.y + 60, size: 19, color: C.muted, ...L, width: 740, visible: false });
          return { r, nm, ds };
        });

        return { title, cards };
      },
      steps: [
        {
          say: 'There are three journaling modes. Data journaling writes both data and metadata to the journal. It is the safest: even file contents are recoverable. But every byte is written to disk twice — once to the journal, once to the final location.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.cards[0].r.draw(), o.cards[0].nm.fadeIn(), o.cards[0].ds.fadeIn());
          },
        },
        {
          say: 'Ordered journaling, the default in ext4, journals only metadata. But it forces the data blocks to be written to their final locations before the metadata journal entry is committed. This guarantees you never read garbage — if the metadata points to a block, that block has valid data.',
          do: async (s, o) => {
            await s.all(o.cards[1].r.draw(), o.cards[1].nm.fadeIn(), o.cards[1].ds.fadeIn());
          },
        },
        {
          say: 'Writeback mode is the fastest: it journals metadata and writes data whenever it likes. The risk is that after a crash, an inode could point to a block that has not been written yet — exposing stale data from a deleted file. This is a security concern in multi-user systems.',
          do: async (s, o) => {
            await s.all(o.cards[2].r.draw(), o.cards[2].nm.fadeIn(), o.cards[2].ds.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'lfs-idea',
      title: 'Log-structured file systems',
      scene(s) {
        const title = s.text('Log-Structured File System (LFS)', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        const idea = s.text('Never overwrite — append everything\nsequentially to the end of a log.', {
          x: 480, y: 85, size: 24, width: 700, color: C.green, visible: false,
        });

        // Log as horizontal strip
        const logBox = s.rect(60, 160, 840, 60, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const logLbl = s.text('Log (disk)', { x: 480, y: 190, size: 24, color: C.blue, visible: false });

        const segments = ['D₁', 'I₁', 'D₂', 'I₂', 'D₃', 'I₃'].map((lbl, i) => {
          const sx = 80 + i * 130;
          const r = s.rect(sx, 250, 110, 50, { color: C.orange, radius: 6, fill: `color-mix(in srgb, ${C.orange} 14%, transparent)`, visible: false });
          const t = s.text(lbl, { x: sx + 55, y: 275, size: 22, color: C.orange, visible: false });
          return { r, t };
        });

        const headArr = s.arrow(860, 275, 920, 275, { color: C.yellow, width: 3, visible: false });
        const headLbl = s.text('head', { x: 930, y: 275, size: 20, color: C.yellow, ...L, visible: false });

        const pros = s.text('✓ All writes sequential → great throughput\n✗ Reads may scatter\n✗ Freed space needs garbage collection', {
          x: 480, y: 360, size: 22, width: 700, color: C.muted, visible: false,
        });

        return { title, idea, logBox, logLbl, segments, headArr, headLbl, pros };
      },
      steps: [
        {
          say: 'An entirely different approach: the log-structured file system, or LFS. The idea is radical — never overwrite anything. Every write, whether data or metadata, is appended sequentially to the end of a log that spans the whole disk.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.idea.fadeIn();
            await s.all(o.logBox.draw(), o.logLbl.fadeIn());
          },
        },
        {
          say: 'Data blocks and inodes are interleaved in the log. Each new version of an inode simply lands at the head. Because all writes are sequential, write throughput is excellent — the disk head never seeks.',
          do: async (s, o) => {
            for (const seg of o.segments) {
              await s.all(seg.r.draw(), seg.t.fadeIn());
            }
            await s.all(o.headArr.draw(), o.headLbl.fadeIn());
          },
        },
        {
          say: 'The tradeoff: reads may need to chase pointers scattered across the log. And when blocks are deleted or overwritten, the old versions become dead space. LFS needs a garbage collector to reclaim it.',
          do: (s, o) => o.pros.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 12
    {
      id: 'lfs-gc',
      title: 'LFS garbage collection',
      scene(s) {
        const title = s.text('LFS cleaning (GC)', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        // Segment with live/dead blocks
        const segLbl = s.text('Segment', { x: 480, y: 60, size: 22, color: C.muted, visible: false });
        const blocks = [
          { label: 'live', color: C.green },
          { label: 'dead', color: C.red },
          { label: 'live', color: C.green },
          { label: 'dead', color: C.red },
          { label: 'dead', color: C.red },
          { label: 'live', color: C.green },
        ].map((b, i) => {
          const bx = 100 + i * 125;
          const r = s.rect(bx, 90, 110, 50, { color: b.color, radius: 6, fill: `color-mix(in srgb, ${b.color} 14%, transparent)`, visible: false });
          const t = s.text(b.label, { x: bx + 55, y: 115, size: 20, color: b.color, visible: false });
          return { r, t };
        });

        const step1 = s.text('1. Cleaner reads a segment', { x: 100, y: 180, size: 22, color: C.blue, ...L, visible: false });
        const step2 = s.text('2. Copies live blocks to the log head', { x: 100, y: 220, size: 22, color: C.green, ...L, visible: false });
        const step3 = s.text('3. Frees the entire segment', { x: 100, y: 260, size: 22, color: C.orange, ...L, visible: false });

        const cost = s.text('Cost depends on % live data in a segment.\nAll live → cleaning is pointless (copy everything).\nAll dead → free immediately.', {
          x: 480, y: 340, size: 22, width: 700, color: C.muted, visible: false,
        });

        return { title, segLbl, blocks, step1, step2, step3, cost };
      },
      steps: [
        {
          say: 'The disk is divided into large segments. Over time, each segment becomes a mix of live blocks and dead blocks — old versions that have been superseded by newer writes.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.segLbl.fadeIn();
            for (const b of o.blocks) {
              await s.all(b.r.draw(), b.t.fadeIn());
            }
          },
        },
        {
          say: 'The cleaner picks a segment, identifies which blocks are still live by checking an inode map, copies the live blocks to the head of the log, and then frees the entire segment for reuse.',
          do: async (s, o) => {
            await o.step1.fadeIn();
            await o.step2.fadeIn();
            await o.step3.fadeIn();
          },
        },
        {
          say: 'The cost of cleaning depends on how much live data remains in the segment. If a segment is mostly dead, cleaning is cheap — almost free. If a segment is mostly live, the cleaner has to copy nearly everything, which is expensive. This is why LFS works best when data is frequently overwritten or deleted.',
          do: (s, o) => o.cost.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 13
    {
      id: 'try-lfs',
      kind: 'try',
      title: 'Why LFS loves small writes',
      say: 'Your turn.',
      prompt: 'Why is a log-structured file system especially good for many small writes, compared to a traditional FS?',
      answer: { type: 'choice', value: 'Z' },
      choices: [
        { id: 'A', label: 'LFS compresses small writes', why: 'LFS does not compress. The advantage is about write patterns, not encoding.' },
        { id: 'Z', label: 'All writes are sequential — no seeking', why: 'Correct. A traditional FS scatters small writes across inodes, bitmaps, and data blocks. LFS appends everything to the log head — pure sequential I/O.' },
        { id: 'B', label: 'LFS caches small writes in RAM forever', why: 'LFS buffers writes in a segment buffer, but they still go to disk. The win is sequential layout.' },
        { id: 'C', label: 'LFS uses smaller block sizes', why: 'Block sizes are configurable in both designs. The advantage is about write ordering.' },
      ],
      hint: 'Think about what a disk head does during many scattered small updates vs. one long sequential append.',
      solution: [
        'A traditional FS performing many small writes scatters I/O across inodes, bitmaps, and data blocks — each requiring a disk seek.',
        'LFS batches all writes into a segment buffer and writes them in one large sequential burst to the log head.',
        '**Sequential I/O** is an order of magnitude faster than random I/O on spinning disks.',
      ],
    },

    // ------------------------------------------------------------ 14
    {
      id: 'raid-levels',
      title: 'RAID levels',
      scene(s) {
        const title = s.text('RAID overview', { x: 480, y: 15, size: 32, color: C.ink, visible: false });

        const makeRaid = (label, desc, disks, y, color) => {
          const lbl = s.text(label, { x: 60, y: y + 10, size: 24, color, ...L, font: 'mono', visible: false });
          const ds = s.text(desc, { x: 60, y: y + 40, size: 18, color: C.muted, ...L, width: 350, visible: false });
          const rects = disks.map((d, i) => {
            const dx = 460 + i * 100;
            const r = s.rect(dx, y, 80, 55, { color: d.color, radius: 6, fill: `color-mix(in srgb, ${d.color} 14%, transparent)`, visible: false });
            const t = s.text(d.label, { x: dx + 40, y: y + 28, size: 16, color: d.color, visible: false });
            return { r, t };
          });
          return { lbl, ds, rects };
        };

        const raid0 = makeRaid('RAID 0', 'Striping. No redundancy.\nCapacity = N disks.', [
          { label: 'A1', color: C.blue }, { label: 'A2', color: C.green },
          { label: 'A3', color: C.orange }, { label: 'A4', color: C.purple },
        ], 55, C.blue);

        const raid1 = makeRaid('RAID 1', 'Mirroring. Every block\nwritten to 2 disks.\nCapacity = N/2.', [
          { label: 'A1', color: C.blue }, { label: 'A1\'', color: C.blue },
          { label: 'A2', color: C.green }, { label: 'A2\'', color: C.green },
        ], 180, C.green);

        const raid4 = makeRaid('RAID 4', 'Dedicated parity disk.\nParity = XOR of data.\nBottleneck on parity disk.', [
          { label: 'D0', color: C.blue }, { label: 'D1', color: C.green },
          { label: 'D2', color: C.orange }, { label: 'P', color: C.red },
        ], 310, C.orange);

        const raid5 = makeRaid('RAID 5', 'Distributed parity.\nParity rotates among disks.\nNo bottleneck.', [
          { label: 'D0', color: C.blue }, { label: 'D1', color: C.green },
          { label: 'P', color: C.red }, { label: 'D2', color: C.orange },
        ], 440, C.purple);

        return { title, raid0, raid1, raid4, raid5 };
      },
      steps: [
        {
          say: 'RAID — Redundant Array of Inexpensive Disks — combines multiple disks for performance, capacity, or fault tolerance. RAID 0 stripes data across all disks with no redundancy. If any disk fails, all data is lost. Capacity equals the sum of all disks.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.raid0.lbl.fadeIn();
            await o.raid0.ds.fadeIn();
            for (const r of o.raid0.rects) await s.all(r.r.draw(), r.t.fadeIn());
          },
        },
        {
          say: 'RAID 1 mirrors every block: each write goes to two disks. You can lose any one disk and recover. But usable capacity is only half the total. Read performance is excellent — you can read from either copy.',
          do: async (s, o) => {
            await o.raid1.lbl.fadeIn();
            await o.raid1.ds.fadeIn();
            for (const r of o.raid1.rects) await s.all(r.r.draw(), r.t.fadeIn());
          },
        },
        {
          say: 'RAID 4 uses a dedicated parity disk. The parity block is the XOR of all data blocks. Any one disk can be reconstructed from the others. But every write must update the parity disk — it becomes a bottleneck.',
          do: async (s, o) => {
            await o.raid4.lbl.fadeIn();
            await o.raid4.ds.fadeIn();
            for (const r of o.raid4.rects) await s.all(r.r.draw(), r.t.fadeIn());
          },
        },
        {
          say: 'RAID 5 solves the bottleneck by distributing parity across all disks. Each stripe places its parity block on a different disk. Same redundancy as RAID 4, but no single disk is overloaded. This is the most common choice for servers.',
          do: async (s, o) => {
            await o.raid5.lbl.fadeIn();
            await o.raid5.ds.fadeIn();
            for (const r of o.raid5.rects) await s.all(r.r.draw(), r.t.fadeIn());
          },
        },
      ],
    },

    // ------------------------------------------------------------ 15
    {
      id: 'raid-math',
      title: 'RAID 5 parity math',
      scene(s) {
        const title = s.text('RAID 5 parity: XOR', { x: 480, y: 20, size: 32, color: C.ink, visible: false });

        const formula = s.text('$P = D_0 \\oplus D_1 \\oplus D_2 \\oplus D_3${P equals D-zero XOR D-one XOR D-two XOR D-three}', {
          x: 480, y: 80, size: 28, color: C.blue, visible: false,
        });

        const example = s.text('Worked example (1-byte blocks):', { x: 100, y: 140, size: 22, color: C.ink, ...L, visible: false });

        const data = [
          { label: '$D_0${D-zero}',    val: '1 0 1 1', color: C.blue },
          { label: '$D_1${D-one}',     val: '0 1 1 0', color: C.green },
          { label: '$D_2${D-two}',     val: '1 1 0 1', color: C.orange },
          { label: '$D_3${D-three}',   val: '0 0 1 0', color: C.purple },
        ];

        const rows = data.map((d, i) => {
          const y = 180 + i * 45;
          const lbl = s.text(d.label, { x: 200, y, size: 24, color: d.color, anchor: [1, 0.5], visible: false });
          const v = s.text(d.val, { x: 260, y, size: 24, color: d.color, font: 'mono', ...L, visible: false });
          return { lbl, v };
        });

        const line = s.rect(200, 360, 300, 2, { color: C.muted, visible: false });
        const pLbl = s.text('$P${P}', { x: 200, y: 380, size: 24, color: C.red, anchor: [1, 0.5], visible: false });
        const pVal = s.text('0 0 1 0', { x: 260, y: 380, size: 24, color: C.red, font: 'mono', ...L, visible: false });

        const recover = s.text('If $D_1${D-one} fails: $D_1 = D_0 \\oplus D_2 \\oplus D_3 \\oplus P${D-one equals D-zero XOR D-two XOR D-three XOR P}', {
          x: 480, y: 450, size: 24, color: C.yellow, visible: false,
        });

        return { title, formula, example, rows, line, pLbl, pVal, recover };
      },
      steps: [
        {
          say: 'RAID 5 parity is computed with XOR. For four data disks, the parity block P is simply D-zero XOR D-one XOR D-two XOR D-three.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await o.formula.fadeIn();
          },
        },
        {
          say: 'Let us work a concrete example with one-byte blocks. D-zero is 1011, D-one is 0110, D-two is 1101, D-three is 0010. XOR each bit position: 1 XOR 0 XOR 1 XOR 0 is 0, 0 XOR 1 XOR 1 XOR 0 is 0, 1 XOR 1 XOR 0 XOR 1 is 1, 1 XOR 0 XOR 1 XOR 0 is 0. Parity is 0010.',
          do: async (s, o) => {
            await o.example.fadeIn();
            for (const r of o.rows) await s.all(r.lbl.fadeIn(), r.v.fadeIn());
            await o.line.fadeIn();
            await s.all(o.pLbl.fadeIn(), o.pVal.fadeIn());
          },
        },
        {
          say: 'If any one disk fails, we recover it by XOR-ing the remaining disks and the parity. If D-one fails, we compute D-one equals D-zero XOR D-two XOR D-three XOR P. XOR is its own inverse — the math just works.',
          do: (s, o) => o.recover.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 16
    {
      id: 'try-raid',
      kind: 'try',
      title: 'RAID 5 capacity',
      say: 'Your turn.',
      prompt: 'You have a RAID 5 array with 5 disks, each 1 TB. What is the usable capacity?',
      answer: { type: 'choice', value: 'Z' },
      choices: [
        { id: 'A', label: '5 TB', why: 'That would be RAID 0 — no parity overhead at all.' },
        { id: 'B', label: '2.5 TB', why: 'That would be RAID 1 (mirroring). RAID 5 is more efficient.' },
        { id: 'Z', label: '4 TB (80%)', why: 'Correct. RAID 5 uses one disk worth of parity across the array. 5 − 1 = 4 TB usable.' },
        { id: 'C', label: '3 TB', why: 'RAID 5 loses exactly one disk worth to parity, not two.' },
      ],
      hint: 'RAID 5 with N disks dedicates the equivalent of 1 disk to parity (distributed). How much is left?',
      solution: [
        'RAID 5 with $N${N} disks provides $N - 1${N minus one} disks of usable capacity.',
        'With 5 × 1 TB disks: $5 - 1 = 4${five minus one equals four} TB usable, or **80%** efficiency.',
        'The parity is distributed across all disks, so no single disk is the bottleneck.',
      ],
    },

    // ------------------------------------------------------------ 17
    {
      id: 'workout-journal',
      kind: 'workout',
      title: 'Trace a journaling crash',
      say: 'Work it out.',
      prompt: 'An ext4 file system in ordered journaling mode appends a block to a file. The system crashes after the data block is written to its final location and the journal write (TxBegin + metadata) is written, but before the journal commit block reaches disk.\n\n1. Is the data block on disk at its final location?\n2. Is the journal transaction committed?\n3. What does recovery do?\n4. Is the file consistent after recovery?',
      answer: { type: 'proof' },
      hints: [
        'In ordered mode, data is written to its final location before the journal is committed.',
        'A journal transaction is committed only when the commit block is on disk.',
        'If the commit block is missing, the transaction is discarded during recovery.',
      ],
      solution: [
        '1. **Yes** — ordered mode writes data to its final location before committing the journal.',
        '2. **No** — the commit block never reached disk, so the transaction is incomplete.',
        '3. Recovery scans the journal, finds a transaction without a commit block, and **discards it**. The metadata update (inode, bitmap) is not replayed.',
        '4. The file appears as it was **before the append**. The data block is on disk but unreferenced — equivalent to the "data only" crash scenario. The file system is consistent, but the append is lost. No garbage, no corruption.',
      ],
      rubric: ['Correctly identifies that the commit block is missing so the transaction is discarded', 'Explains that in ordered mode, data is on disk but metadata is not replayed', 'Concludes the FS is consistent but the append is lost'],
    },

    // ------------------------------------------------------------ 18
    {
      id: 'explain-consistency',
      kind: 'explain',
      title: 'Why crash consistency is hard',
      say: 'Explain it back.',
      prompt: 'Why is crash consistency fundamentally hard, and why has journaling become the dominant solution over alternatives like fsck or log-structured file systems?',
      points: [
        'Crash consistency is hard because file system operations require multiple writes to separate on-disk structures (inodes, bitmaps, data blocks), but hardware can only guarantee atomicity for a single sector write. A crash at any point between writes leaves a partial update.',
        'fsck solves this by scanning the entire disk after a crash to find and repair inconsistencies. It is correct but its cost scales with disk size — minutes to hours on modern drives — making it impractical for production systems that need fast recovery.',
        'Journaling reduces recovery to replaying a small log. The commit block provides a single atomic point: either the whole transaction is committed or none of it is. Recovery time depends on the journal size, not the disk size — typically seconds.',
        'Log-structured file systems avoid the problem entirely by never overwriting, but they trade it for garbage collection complexity and degraded read performance when data is scattered across the log. They are excellent for write-heavy workloads but not general-purpose enough for most use cases.',
        'Journaling wins because it offers a good balance: fast recovery, reasonable write overhead (especially in ordered mode), and compatibility with traditional FS layouts that are well understood and optimised for reads.',
      ],
    },
  ],
};
