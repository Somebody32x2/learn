/**
 * Lecture · Crash consistency and journaling (supplementary).
 * The crash-consistency problem, fsck, write-ahead journaling, LFS, RAID.
 * References: OSTEP 38, 42–43.
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data

// RAID 5 worked example: four 4-bit data blocks, parity = XOR of all of them.
const RAID_DATA = [0b1011, 0b0110, 0b1101, 0b0010];
const RAID_P = RAID_DATA.reduce((a, b) => a ^ b, 0);
const FAILED = 1; // the disk that fails in the example
const RAID_REBUILT = RAID_DATA.filter((_, i) => i !== FAILED).reduce((a, b) => a ^ b, RAID_P);
const bits = (v) => v.toString(2).padStart(4, '0');
const spaced = (v) => bits(v).split('').join(' ');

// ---------------------------------------------------------------- helpers

const L = { anchor: [0, 0.5], align: 'left' };
const soft = (color) => `color-mix(in srgb, ${color} 14%, transparent)`;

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
        const title = s.text('Appending one block: 3 writes', { x: 480, y: 70, size: 32, color: C.ink, visible: false });

        const bx = 140; const gap = 260;
        const makeBlock = (label, color, x, y) => {
          const r = s.rect(x, y, 200, 76, { color, radius: 8, fill: soft(color), visible: false });
          const t = s.text(label, { x: x + 100, y: y + 38, size: 26, color, visible: false });
          return { r, t };
        };

        const inode  = makeBlock('Inode (I)', C.blue, bx, 140);
        const bitmap = makeBlock('Bitmap (B)', C.green, bx + gap, 140);
        const data   = makeBlock('Data (D)', C.orange, bx + 2 * gap, 140);

        const note1 = s.text('A crash can strike after 1 or 2 of them reach disk,', { x: 480, y: 300, size: 26, color: C.red, visible: false });
        const note2 = s.text('in any order: 6 partial outcomes.', { x: 480, y: 340, size: 26, color: C.red, visible: false });

        const disk = s.text('The disk only promises that one sector write is atomic.', {
          x: 480, y: 440, size: 26, color: C.yellow, visible: false,
        });

        return { title, inode, bitmap, data, note1, note2, disk };
      },
      steps: [
        {
          say: 'Appending one block to a file takes three separate writes to disk: the inode, so it points to the new block; the bitmap, so the block is marked allocated; and the data block itself.',
          do: async (s, o) => {
            await o.title.fadeIn();
            await s.all(o.inode.r.draw(), o.inode.t.fadeIn());
            await s.all(o.bitmap.r.draw(), o.bitmap.t.fadeIn());
            await s.all(o.data.r.draw(), o.data.t.fadeIn());
          },
        },
        {
          say: 'A power failure or kernel crash can strike after one or two of them have reached disk. The disk may also reorder them, so any subset can survive: six partial outcomes in all.',
          do: async (s, o) => {
            await o.note1.fadeIn();
            await o.note2.fadeIn();
          },
        },
        {
          say: 'So why not write all three at once? Because the disk only promises that a single sector write is atomic. We need a multi-block update to be all-or-nothing, and the hardware gives us one sector at a time: that gap is the crash-consistency problem.',
          do: (s, o) => o.disk.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 2
    {
      id: 'crash-scenarios',
      title: 'Six crash scenarios',
      scene(s) {
        const scenarios = [
          { wrote: 'D only', result: 'Harmless to the FS: no inode points to the block and the bitmap says free. The write is simply lost.', color: C.green },
          { wrote: 'B only', result: 'Space leak: the bitmap marks the block used, but no inode points to it.', color: C.orange },
          { wrote: 'I only', result: 'The inode points at a block of old garbage, and the bitmap says that block is free.', color: C.red },
          { wrote: 'D + B', result: 'Space leak again: the block is allocated and written, but no inode points to it.', color: C.orange },
          { wrote: 'D + I', result: 'The bitmap says the block is free, so another file can be given it and overwrite it.', color: C.red },
          { wrote: 'B + I', result: 'The metadata agrees, but the data never arrived: reading the file returns garbage.', color: C.red },
        ];

        const rows = scenarios.map((sc, i) => {
          const y = 75 + i * 88;
          const lbl = s.text(sc.wrote, { x: 60, y, size: 26, color: sc.color, ...L, font: 'mono', visible: false });
          const desc = s.text(sc.result, { x: 200, y, size: 24, color: C.muted, ...L, width: 700, visible: false });
          return { lbl, desc };
        });

        return { rows };
      },
      steps: [
        {
          say: 'Let us enumerate. With three writes — data D, bitmap B, inode I — there are six crash scenarios where only a subset survives. If only the data block reaches disk, it is harmless: nothing references it. If only the bitmap reaches disk, we get a space leak. If only the inode reaches disk, it points to garbage.',
          do: async (s, o) => {
            for (let i = 0; i < 3; i++) {
              await s.all(o.rows[i].lbl.fadeIn(), o.rows[i].desc.fadeIn());
            }
          },
        },
        {
          say: 'Now the two-write cases. Data plus bitmap but no inode: space leak again. Data plus inode but no bitmap: the bitmap thinks the block is free, so another file could overwrite it — data corruption. Bitmap plus inode but no data: the inode points to a block full of garbage. Every partial outcome except "data only" leaves the file system broken in some way.',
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
        { id: 'B', label: 'The bitmap shows the block as free', why: 'The bitmap was written successfully. It correctly shows the block as used.' },
        { id: 'Z', label: 'The inode doesn\'t point to the new block; space is leaked', why: 'Correct. The bitmap says the block is used, the data is there, but the inode never got updated — the block is allocated but orphaned.' },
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
        const title = s.text('fsck — file system check', { x: 480, y: 60, size: 32, color: C.ink, visible: false });

        const bx = 200; const bw = 560; const bh = 50;
        const steps = [
          { label: 'Check the superblock', color: C.yellow },
          { label: 'Scan every inode', color: C.blue },
          { label: 'Rebuild the bitmaps from the inodes', color: C.green },
          { label: 'Walk the directory tree', color: C.purple },
          { label: 'Fix orphans, duplicates, bad pointers', color: C.red },
        ].map((st, i) => ({ ...st, y: 105 + i * 80 }));

        const boxes = steps.map((st) => {
          const r = s.rect(bx, st.y, bw, bh, { color: st.color, radius: 8, fill: soft(st.color), visible: false });
          const t = s.text(st.label, { x: bx + bw / 2, y: st.y + bh / 2, size: 24, color: st.color, visible: false });
          return { r, t };
        });

        const arrows = steps.slice(0, -1).map((st, i) => s.arrow(480, st.y + bh, 480, steps[i + 1].y, { color: C.muted, width: 2, visible: false }));

        const slow = s.text('Reads all the metadata on the disk to repair a 3-block update', { x: 480, y: 520, size: 26, color: C.red, visible: false });

        return { title, boxes, arrows, slow };
      },
      steps: [
        {
          say: 'Before journaling, the solution was `fsck`{F-S-C-K} — a tool that runs at boot when the file system was not cleanly unmounted, and scans the entire file system. It checks the superblock for sanity, then walks every inode on the disk.',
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
          say: 'The fatal flaw: `fsck`{F-S-C-K} reads every inode, directory and bitmap on the disk, even though only three blocks were being written. Its running time grows with the disk: minutes on a big drive, hours on a large array. We need something better.',
          do: (s, o) => o.slow.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 6
    {
      id: 'journal-idea',
      title: 'Journaling: write-ahead logging',
      scene(s) {
        const idea1 = s.text('Idea: first write every change to a separate journal,', { x: 480, y: 70, size: 26, color: C.blue, visible: false });
        const idea2 = s.text('then write the blocks to their real locations.', { x: 480, y: 108, size: 26, color: C.blue, visible: false });

        const diskLbl = s.text('Disk', { x: 80, y: 185, size: 24, color: C.muted, ...L, visible: false });
        const diskBox = s.rect(80, 210, 800, 150, { color: C.muted, radius: 10, fill: soft(C.muted), visible: false });

        const journalBox = s.rect(110, 245, 260, 76, { color: C.green, radius: 8, fill: FILL.green, visible: false });
        const journalLbl = s.text('Journal (log)', { x: 240, y: 283, size: 26, color: C.green, visible: false });

        const fsBox = s.rect(590, 245, 260, 76, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });
        const fsLbl = s.text('FS structures', { x: 720, y: 283, size: 26, color: C.blue, visible: false });

        const arr = s.arrow(370, 283, 590, 283, { color: C.muted, width: 3, visible: false });
        const arrLbl = s.text('checkpoint', { x: 480, y: 332, size: 24, color: C.muted, visible: false });

        const recover = s.text('After a crash: replay complete entries, drop incomplete ones.', { x: 480, y: 420, size: 26, color: C.yellow, visible: false });
        const ext = s.text('ext4 (the Pi’s root file system), XFS and NTFS all journal.', { x: 480, y: 480, size: 24, color: C.muted, visible: false });

        return { idea1, idea2, diskLbl, diskBox, journalBox, journalLbl, fsBox, fsLbl, arr, arrLbl, recover, ext };
      },
      steps: [
        {
          say: 'The idea behind journaling is borrowed from databases: write-ahead logging. Before modifying the inode, bitmap, or data at their final disk locations, we first write all the changes to a dedicated journal area on disk.',
          do: async (s, o) => {
            await o.idea1.fadeIn();
            await o.idea2.fadeIn();
          },
        },
        {
          say: 'The journal is a small reserved region of the same disk. Changes land there first. Only once the journal entry is complete do we copy them to the real file system structures; that copy is called a checkpoint.',
          do: async (s, o) => {
            await s.all(o.diskBox.draw(), o.diskLbl.fadeIn());
            await s.all(o.journalBox.draw(), o.journalLbl.fadeIn());
            await s.all(o.fsBox.draw(), o.fsLbl.fadeIn());
            await s.all(o.arr.draw(), o.arrLbl.fadeIn());
          },
        },
        {
          say: 'If we crash before the journal entry is complete, we throw it away: the real structures were never touched. If we crash after it is complete but before the checkpoint finishes, we replay the journal on recovery.',
          do: (s, o) => o.recover.fadeIn(),
        },
        {
          say: 'This is how ext4, the root file system on the Raspberry Pi, protects itself. XFS and NTFS journal too.',
          do: (s, o) => o.ext.fadeIn(),
        },
      ],
    },

    // ------------------------------------------------------------ 7
    {
      id: 'journal-flow',
      title: 'Journal protocol: 4 steps',
      scene(s) {
        const bx = 100; const bw = 760; const bh = 64;
        const steps = [
          { label: '1. Journal write', desc: 'TxBegin + I, B, D into the journal', color: C.blue },
          { label: '2. Journal commit', desc: 'Then write TxEnd, the commit block', color: C.green },
          { label: '3. Checkpoint', desc: 'Write I, B, D to their real homes', color: C.purple },
          { label: '4. Free', desc: 'Mark the journal space reusable', color: C.muted },
        ].map((st, i) => ({ ...st, y: 50 + i * 95 }));

        const boxes = steps.map((st) => {
          const r = s.rect(bx, st.y, bw, bh, { color: st.color, radius: 8, fill: soft(st.color), visible: false });
          const lbl = s.text(st.label, { x: bx + 24, y: st.y + bh / 2, size: 26, color: st.color, ...L, visible: false });
          const desc = s.text(st.desc, { x: bx + 280, y: st.y + bh / 2, size: 24, color: C.muted, ...L, visible: false });
          return { r, lbl, desc };
        });

        const arrows = steps.slice(0, -1).map((st, i) => s.arrow(480, st.y + bh, 480, steps[i + 1].y, { color: C.muted, width: 2, visible: false }));

        const crash1 = s.text('Crash before TxEnd is on disk → discard the transaction', { x: 480, y: 450, size: 26, color: C.red, visible: false });
        const crash2 = s.text('Crash after it → replay the transaction from the journal', { x: 480, y: 495, size: 26, color: C.green, visible: false });

        return { boxes, arrows, crash1, crash2 };
      },
      steps: [
        {
          say: 'The journal protocol has four steps. First, journal write: we write a transaction begin marker followed by the inode, bitmap, and data block into the journal area.',
          do: async (s, o) => {
            await s.all(o.boxes[0].r.draw(), o.boxes[0].lbl.fadeIn(), o.boxes[0].desc.fadeIn());
          },
        },
        {
          say: 'Second, journal commit: once the journal write is safely on disk, we write the commit block, the transaction end marker. TxEnd fits in a single 512-byte sector, so the disk writes all of it or none of it: this is the atomic point. (ext4 also checksums the transaction.)',
          do: async (s, o) => {
            await o.arrows[0].draw();
            await s.all(o.boxes[1].r.draw(), o.boxes[1].lbl.fadeIn(), o.boxes[1].desc.fadeIn());
          },
        },
        {
          say: 'Third, checkpoint: now we write the inode, bitmap, and data block to their real locations in the file system.',
          do: async (s, o) => {
            await o.arrows[1].draw();
            await s.all(o.boxes[2].r.draw(), o.boxes[2].lbl.fadeIn(), o.boxes[2].desc.fadeIn());
          },
        },
        {
          say: 'Finally, free: once the checkpoint is on disk, we mark the transaction in the journal as free so its space can be reused.',
          do: async (s, o) => {
            await o.arrows[2].draw();
            await s.all(o.boxes[3].r.draw(), o.boxes[3].lbl.fadeIn(), o.boxes[3].desc.fadeIn());
          },
        },
        {
          say: 'The key insight: a crash before the commit block is written means the transaction is incomplete — we simply discard it on recovery. A crash after the commit block means we have a complete record in the journal and can replay it to the final locations.',
          do: async (s, o) => {
            await o.crash1.fadeIn();
            await o.crash2.fadeIn();
          },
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
        [{ tex: '\\text{After a crash, recovery replays the }\\blank{what}\\text{.}',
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
        const modes = [
          { name: 'Data journaling  `data=journal`', lines: ['Journal data and metadata: file contents are recoverable too.', 'Slowest: every data block is written twice.'], color: C.blue },
          { name: 'Ordered (ext4 default)  `data=ordered`', lines: ['Journal metadata only; data goes to its home location first.', 'Metadata never points at a block that holds garbage.'], color: C.green },
          { name: 'Writeback  `data=writeback`', lines: ['Journal metadata only; data may be written in any order.', 'Fastest, but after a crash a file can show stale old data.'], color: C.red },
        ];

        const cards = modes.map((m, i) => {
          const y = 50 + i * 150;
          const r = s.rect(80, y, 800, 130, { color: m.color, radius: 10, fill: soft(m.color), visible: false });
          const nm = s.text(m.name, { x: 104, y: y + 30, size: 26, color: m.color, ...L, visible: false });
          const ds = m.lines.map((ln, k) => s.text(ln, { x: 104, y: y + 70 + k * 32, size: 24, color: C.muted, ...L, visible: false }));
          return { r, nm, ds };
        });

        return { cards };
      },
      steps: [
        {
          say: 'There are three journaling modes. Data journaling writes both data and metadata to the journal. It is the safest: even file contents are recoverable. But every byte is written to disk twice — once to the journal, once to the final location.',
          do: async (s, o) => {
            await s.all(o.cards[0].r.draw(), o.cards[0].nm.fadeIn(), ...o.cards[0].ds.map((d) => d.fadeIn()));
          },
        },
        {
          say: 'Ordered journaling, the default in ext4, journals only metadata. But it forces the data blocks to be written to their final locations before the metadata journal entry is committed. This guarantees you never read garbage — if the metadata points to a block, that block has valid data.',
          do: async (s, o) => {
            await s.all(o.cards[1].r.draw(), o.cards[1].nm.fadeIn(), ...o.cards[1].ds.map((d) => d.fadeIn()));
          },
        },
        {
          say: 'Writeback mode is the fastest: it journals metadata and writes data whenever it likes. The risk is that after a crash, an inode could point to a block that has not been written yet — exposing stale data from a deleted file. This is a security concern in multi-user systems.',
          do: async (s, o) => {
            await s.all(o.cards[2].r.draw(), o.cards[2].nm.fadeIn(), ...o.cards[2].ds.map((d) => d.fadeIn()));
          },
        },
      ],
    },

    // ------------------------------------------------------------ 11
    {
      id: 'lfs-idea',
      title: 'Log-structured file systems',
      scene(s) {
        const idea = s.text('Never overwrite: append every write to the end of a log.', { x: 480, y: 75, size: 26, color: C.ink, visible: false });

        const logLbl = s.text('The whole disk is one log', { x: 80, y: 150, size: 24, color: C.muted, ...L, visible: false });
        const logBox = s.rect(80, 180, 800, 84, { color: C.blue, radius: 8, fill: FILL.blue, visible: false });

        const segments = ['D₁', 'I₁', 'D₂', 'I₂', 'D₃', 'I₃'].map((lbl, i) => {
          const sx = 96 + i * 112;
          const r = s.rect(sx, 194, 100, 56, { color: C.orange, radius: 6, fill: soft(C.orange), visible: false });
          const t = s.text(lbl, { x: sx + 50, y: 222, size: 24, color: C.orange, visible: false });
          return { r, t };
        });

        const headArr = s.arrow(818, 330, 818, 270, { color: C.yellow, width: 3, visible: false });
        const headLbl = s.text('head', { x: 818, y: 350, size: 24, color: C.yellow, visible: false });

        const pros = [
          s.text('✓ Every write is sequential → great write throughput', { x: 160, y: 420, size: 24, color: C.green, ...L, visible: false }),
          s.text('✗ Reads must find the latest copy, wherever it landed', { x: 160, y: 460, size: 24, color: C.red, ...L, visible: false }),
          s.text('✗ Old versions become dead space → needs a cleaner', { x: 160, y: 500, size: 24, color: C.red, ...L, visible: false }),
        ];

        return { idea, logLbl, logBox, segments, headArr, headLbl, pros };
      },
      steps: [
        {
          say: 'An entirely different approach: the log-structured file system, or LFS. The idea is radical — never overwrite anything. Every write, whether data or metadata, is appended sequentially to the end of a log that spans the whole disk.',
          do: async (s, o) => {
            await o.idea.fadeIn();
            await s.all(o.logBox.draw(), o.logLbl.fadeIn());
          },
        },
        {
          say: 'Data blocks and inodes are interleaved in the log. Each new version of an inode simply lands at the head. Because all writes are sequential, write throughput is excellent — the disk barely has to seek.',
          do: async (s, o) => {
            for (const seg of o.segments) {
              await s.all(seg.r.draw(), seg.t.fadeIn());
            }
            await s.all(o.headArr.draw(), o.headLbl.fadeIn());
          },
        },
        {
          say: 'The tradeoff: reads may need to chase pointers scattered across the log. And when blocks are deleted or overwritten, the old versions become dead space. LFS needs a garbage collector to reclaim it.',
          do: (s, o) => s.stagger(o.pros.map((p) => () => p.fadeIn()), 500),
        },
      ],
    },

    // ------------------------------------------------------------ 12
    {
      id: 'lfs-gc',
      title: 'LFS garbage collection',
      scene(s) {
        const segLbl = s.text('Old segment', { x: 80, y: 75, size: 24, color: C.muted, ...L, visible: false });
        const kinds = ['live', 'dead', 'live', 'dead', 'dead', 'live'];
        const blockAt = (label, color, x, y) => {
          const r = s.rect(x, y, 110, 56, { color, radius: 6, fill: soft(color), visible: false });
          const t = s.text(label, { x: x + 55, y: y + 28, size: 24, color, visible: false });
          return { r, t };
        };
        const blocks = kinds.map((k, i) => blockAt(k, k === 'live' ? C.green : C.red, 80 + i * 125, 100));

        // Copies of the live blocks, created on top of them and moved to the log head by the cleaner.
        const liveIdx = kinds.flatMap((k, i) => (k === 'live' ? [i] : []));
        const copies = liveIdx.map((i, k) => ({ ...blockAt('live', C.green, 80 + i * 125, 100), dx: (k - i) * 125 }));
        const newLbl = s.text('Log head (new segment)', { x: 80, y: 210, size: 24, color: C.muted, ...L, visible: false });

        const freeBox = s.rect(80, 100, 735, 56, { color: C.muted, radius: 6, dash: true, width: 2, visible: false });
        const freeTxt = s.text('free: reusable as one empty segment', { x: 447, y: 128, size: 24, color: C.muted, visible: false });

        const step1 = s.text('1. Find the live blocks (segment summary + inode map)', { x: 80, y: 345, size: 24, color: C.ink, ...L, visible: false });
        const step2 = s.text('2. Copy the live blocks to the log head', { x: 80, y: 385, size: 24, color: C.ink, ...L, visible: false });
        const step3 = s.text('3. Free the whole old segment', { x: 80, y: 425, size: 24, color: C.ink, ...L, visible: false });

        const cost1 = s.text('Cleaning cost grows with the live fraction:', { x: 480, y: 490, size: 24, color: C.yellow, visible: false });
        const cost2 = s.text('mostly dead → nearly free; mostly live → copy almost everything', { x: 480, y: 528, size: 24, color: C.yellow, visible: false });

        return { segLbl, blocks, liveIdx, copies, newLbl, freeBox, freeTxt, step1, step2, step3, cost1, cost2 };
      },
      steps: [
        {
          say: 'The disk is divided into large segments. Over time, each segment becomes a mix of live blocks and dead blocks — old versions that have been superseded by newer writes.',
          do: async (s, o) => {
            await o.segLbl.fadeIn();
            for (const b of o.blocks) {
              await s.all(b.r.draw(), b.t.fadeIn());
            }
          },
        },
        {
          say: 'How does the cleaner tell them apart? Each segment has a summary block naming the inode and offset of every block in it. The cleaner looks that inode up through the inode map: if the inode still points here, the block is live.',
          do: async (s, o) => {
            await o.step1.fadeIn();
            await s.all(...o.liveIdx.map((i) => o.blocks[i].t.indicate({ color: C.green })));
          },
        },
        {
          say: 'It copies the live blocks to the head of the log, as fresh writes.',
          do: async (s, o) => {
            await s.all(o.newLbl.fadeIn(), o.step2.fadeIn());
            await s.all(...o.copies.flatMap((c) => [c.r.fadeIn({ shift: [0, 0], duration: 200 }), c.t.fadeIn({ shift: [0, 0], duration: 200 })]));
            await s.all(...o.copies.flatMap((c) => [c.r.shift(c.dx, 140), c.t.shift(c.dx, 140)]));
            for (const i of o.liveIdx) o.blocks[i].t.setText('copied');
          },
        },
        {
          say: 'Now nothing in the old segment is live, so the cleaner frees the whole segment in one piece, ready for new sequential writes.',
          do: async (s, o) => {
            await s.all(...o.blocks.flatMap((b) => [b.r.fadeOut(), b.t.fadeOut()]));
            await s.all(o.freeBox.draw(), o.freeTxt.fadeIn(), o.step3.fadeIn());
          },
        },
        {
          say: 'The cost of cleaning depends on how much live data remains in the segment. If a segment is mostly dead, cleaning is cheap — almost free. If a segment is mostly live, the cleaner has to copy nearly everything, which is expensive. That is why cleaners prefer segments that are mostly dead.',
          do: async (s, o) => {
            await o.cost1.fadeIn();
            await o.cost2.fadeIn();
          },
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
        { id: 'B', label: 'LFS caches small writes in RAM forever', why: 'LFS buffers writes in a segment buffer, but they still go to disk. The win is sequential layout.' },
        { id: 'C', label: 'LFS uses smaller block sizes', why: 'Block sizes are configurable in both designs. The advantage is about write ordering.' },
        { id: 'Z', label: 'All writes are sequential — no seeking', why: 'Correct. A traditional FS scatters small writes across inodes, bitmaps, and data blocks. LFS appends everything to the log head — pure sequential I/O.' },
      ],
      hint: 'Think about what a disk head does during many scattered small updates vs. one long sequential append.',
      solution: [
        'A traditional FS performing many small writes scatters I/O across inodes, bitmaps, and data blocks — each requiring a disk seek.',
        'LFS batches all writes into a segment buffer and writes them in one large sequential burst to the log head.',
        '**Sequential I/O** is orders of magnitude faster than small random I/O on spinning disks, because each random write pays a seek and rotational delay.',
      ],
    },

    // ------------------------------------------------------------ 14
    {
      id: 'raid-levels',
      title: 'RAID levels',
      scene(s) {
        const cellX = (i) => 540 + i * 92;
        const cell = (label, x, y) => {
          const color = label.startsWith('P') ? C.red : C.blue;
          const r = s.rect(x, y, 76, 56, { color, radius: 6, fill: soft(color), visible: false });
          const t = s.text(label, { x: x + 38, y: y + 28, size: 24, color, visible: false });
          return { r, t };
        };
        const makeRaid = (label, desc, stripes, y) => {
          const lbl = s.text(label, { x: 60, y, size: 26, color: C.ink, ...L, font: 'mono', visible: false });
          const ds = desc.map((ln, k) => s.text(ln, { x: 60, y: y + 34 + k * 30, size: 24, color: C.muted, ...L, visible: false }));
          const top = stripes.length === 1 ? y + 4 : y - 16;
          const rects = stripes.flatMap((row, j) => row.map((d, i) => cell(d, cellX(i), top + j * 64)));
          return { lbl, ds, rects };
        };

        const raid0 = makeRaid('RAID 0', ['Striping across all disks.', 'No redundancy. Capacity: N.'], [['A1', 'A2', 'A3', 'A4']], 60);
        const raid1 = makeRaid('RAID 1', ['Mirroring: each block on 2 disks.', 'Capacity: N/2.'], [['A1', 'A1′', 'A2', 'A2′']], 180);
        const raid4 = makeRaid('RAID 4', ['Parity disk: P = XOR of the data.', 'Capacity: N − 1. P is a bottleneck.'], [['D0', 'D1', 'D2', 'P']], 300);
        const raid5 = makeRaid('RAID 5', ['Parity rotates across the disks.', 'Capacity: N − 1, no hot disk.'], [['D0', 'D1', 'D2', 'P'], ['D3', 'D4', 'P', 'D5']], 420);

        return { raid0, raid1, raid4, raid5 };
      },
      steps: [
        {
          say: 'RAID — Redundant Array of Inexpensive Disks — combines multiple disks for performance, capacity, or fault tolerance. RAID 0 stripes data across all disks with no redundancy. If any disk fails, all data is lost. Capacity equals the sum of all disks.',
          do: async (s, o) => {
            await s.all(o.raid0.lbl.fadeIn(), ...o.raid0.ds.map((d) => d.fadeIn()));
            for (const r of o.raid0.rects) await s.all(r.r.draw(), r.t.fadeIn());
          },
        },
        {
          say: 'RAID 1 mirrors every block: each write goes to two disks. You can lose any one disk and recover. But usable capacity is only half the total. Read performance is excellent — you can read from either copy.',
          do: async (s, o) => {
            await s.all(o.raid1.lbl.fadeIn(), ...o.raid1.ds.map((d) => d.fadeIn()));
            for (const r of o.raid1.rects) await s.all(r.r.draw(), r.t.fadeIn());
          },
        },
        {
          say: 'RAID 4 adds a dedicated parity disk. The parity block is the XOR of the data blocks in its stripe, so any one lost disk can be rebuilt from the others, and you give up just one disk of capacity. But every write must also update the parity disk, so it becomes a bottleneck.',
          do: async (s, o) => {
            await s.all(o.raid4.lbl.fadeIn(), ...o.raid4.ds.map((d) => d.fadeIn()));
            for (const r of o.raid4.rects) await s.all(r.r.draw(), r.t.fadeIn());
          },
        },
        {
          say: 'RAID 5 removes the bottleneck by rotating parity across all disks: each stripe puts its parity block on a different disk. It has the same capacity and redundancy as RAID 4, but no single disk takes every parity write.',
          do: async (s, o) => {
            await s.all(o.raid5.lbl.fadeIn(), ...o.raid5.ds.map((d) => d.fadeIn()));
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
        const formula = s.text('$P = D_0 \\oplus D_1 \\oplus D_2 \\oplus D_3$', {
          x: 480, y: 70, size: 30, color: C.blue, visible: false,
        });

        const example = s.text('Worked example, 4-bit blocks:', { x: 100, y: 135, size: 24, color: C.ink, ...L, visible: false });

        const colors = [C.blue, C.green, C.orange, C.purple];
        const rows = RAID_DATA.map((v, i) => {
          const y = 180 + i * 44;
          const lbl = s.text(`$D_${i}$`, { x: 200, y, size: 26, color: colors[i], anchor: [1, 0.5], visible: false });
          const val = s.text(spaced(v), { x: 230, y, size: 26, color: colors[i], font: 'mono', ...L, visible: false });
          return { lbl, val };
        });

        const line = s.rect(160, 340, 200, 2, { color: C.muted, visible: false });
        const pLbl = s.text('$P$', { x: 200, y: 370, size: 26, color: C.red, anchor: [1, 0.5], visible: false });
        const pVal = s.text(spaced(RAID_P), { x: 230, y: 370, size: 26, color: C.red, font: 'mono', ...L, visible: false });

        const recTitle = s.text(`Disk ${FAILED} fails:`, { x: 520, y: 180, size: 24, color: C.yellow, ...L, visible: false });
        const others = RAID_DATA.map((_, i) => i).filter((i) => i !== FAILED);
        const recEq = s.text(`$D_${FAILED} = ${others.map((i) => `D_${i}`).join(' \\oplus ')} \\oplus P$`, { x: 520, y: 225, size: 26, color: C.yellow, ...L, visible: false });
        const recBits = s.text(`${others.map((i) => bits(RAID_DATA[i])).join(' ⊕ ')} ⊕ ${bits(RAID_P)}`, { x: 520, y: 270, size: 24, color: C.muted, font: 'mono', ...L, visible: false });
        const recRes = s.text(`= ${bits(RAID_REBUILT)} = $D_${FAILED}$ ✓`, { x: 520, y: 312, size: 26, color: C.green, ...L, visible: false });

        const inverse = s.text('$x \\oplus x = 0$: each surviving block cancels out of $P$', { x: 480, y: 470, size: 26, color: C.muted, visible: false });

        return { formula, example, rows, line, pLbl, pVal, recTitle, recEq, recBits, recRes, inverse };
      },
      steps: [
        {
          say: 'RAID 5 parity is computed with XOR. For four data disks, the parity block P is simply D-zero XOR D-one XOR D-two XOR D-three.',
          do: (s, o) => o.formula.fadeIn(),
        },
        {
          say: 'Let us work a concrete example with four-bit blocks. D-zero is 1011, D-one is 0110, D-two is 1101, D-three is 0010. XOR each bit position: 1 XOR 0 XOR 1 XOR 0 is 0, 0 XOR 1 XOR 1 XOR 0 is 0, 1 XOR 1 XOR 0 XOR 1 is 1, 1 XOR 0 XOR 1 XOR 0 is 0. Parity is 0010.',
          do: async (s, o) => {
            await o.example.fadeIn();
            for (const r of o.rows) await s.all(r.lbl.fadeIn(), r.val.fadeIn());
            await o.line.fadeIn();
            await s.all(o.pLbl.fadeIn(), o.pVal.fadeIn());
          },
        },
        {
          say: 'Now disk one fails, and D-one is gone. We rebuild it by XOR-ing everything that survived: D-zero XOR D-two XOR D-three XOR P.',
          do: async (s, o) => {
            await s.strike(o.rows[FAILED].val, { color: 'red' });
            await s.all(o.recTitle.fadeIn(), o.recEq.fadeIn());
          },
        },
        {
          say: 'Plug in the bits: 1011 XOR 1101 XOR 0010 XOR 0010 gives 0110, exactly the lost D-one. It works because XOR is its own inverse: every surviving block cancels out of the parity, leaving only the missing one.',
          do: async (s, o) => {
            await o.recBits.fadeIn();
            await o.recRes.fadeIn();
            await o.inverse.fadeIn();
          },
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
        { id: 'B', label: '2.5 TB', why: 'That is half the raw space, what mirroring (RAID 1) gives. RAID 5 gives up only one disk.' },
        { id: 'Z', label: '4 TB (80%)', why: 'Correct. RAID 5 uses one disk worth of parity across the array. 5 − 1 = 4 TB usable.' },
        { id: 'C', label: '3 TB', why: 'RAID 5 loses exactly one disk worth to parity, not two (that would be RAID 6).' },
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
      answer: { type: 'proof', noun: 'trace' },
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
        'Log-structured file systems avoid the problem entirely by never overwriting, but they trade it for garbage collection complexity and degraded read performance when data is scattered across the log. Log-structured designs survive in flash-oriented file systems such as F2FS and in copy-on-write file systems like btrfs, but cleaning cost and scattered reads kept classic LFS from replacing update-in-place file systems on disks.',
        'Journaling wins because it offers a good balance: fast recovery, reasonable write overhead (especially in ordered mode), and compatibility with traditional FS layouts that are well understood and optimised for reads.',
      ],
    },
  ],
};
