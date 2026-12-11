import { C, FILL } from '../../lectern/src/core/stage.js';

// A labelled box: rect centered on (cx, cy) with a centered label. Returns a group plus its parts.
function node(s, cx, cy, w, h, label, { color, fill, font = 'mono', size = 26, visible = false } = {}) {
  const rect = s.rect(cx - w / 2, cy - h / 2, w, h, { fill, radius: 8, visible });
  const text = s.text(label, { x: cx, y: cy, size, color, font, visible });
  return { rect, text, group: s.group(rect, text) };
}

export default {
  id: 'vfs',
  title: 'The virtual filesystem',
  goals: [
    'Understand why Linux uses a virtual filesystem layer',
    'Know the four VFS objects: superblock, inode, dentry, file',
    'Trace a path lookup through the dentry tree',
    'Understand mount points, file_operations, and the fd table',
  ],
  beats: [
    /* ── 1. vfs-why ── */
    { id: 'vfs-why', title: 'Dozens of filesystems, one interface',
      scene(s) {
        const app = node(s, 480, 82, 300, 64, 'User application', { color: C.blue, fill: FILL.blue, font: 'sans' });
        const vfs = node(s, 480, 205, 400, 70, 'VFS', { color: C.green, fill: FILL.green, font: 'sans', size: 30 });
        const arrTop = s.arrow(480, 114, 480, 170, { color: C.muted, visible: false });
        const calls = s.text('open() read() write()', {
          x: 500, y: 142, size: 24, color: C.yellow, font: 'mono', anchor: [0, 0.5], visible: false });
        const fsList = ['ext4', 'btrfs', 'XFS', 'NFS', 'FAT32', 'procfs'];
        const fsX = (i) => 130 + i * 140;
        const fsNodes = fsList.map((name, i) =>
          s.text(name, { x: fsX(i), y: 345, size: 26, color: C.orange, font: 'mono', visible: false }));
        const fsArrows = fsList.map((_, i) => s.arrow(480, 240, fsX(i), 325, { color: C.muted, visible: false }));
        const kinds = [
          s.line(fsX(0) - 40, 372, fsX(2) + 40, 372, { color: C.muted, visible: false }),
          s.text('on disk', { x: fsX(1), y: 395, size: 24, color: C.muted, visible: false }),
          s.text('network', { x: fsX(3), y: 395, size: 24, color: C.muted, visible: false }),
          s.text('USB stick', { x: fsX(4), y: 395, size: 24, color: C.muted, visible: false }),
          s.text('in RAM', { x: fsX(5), y: 395, size: 24, color: C.muted, visible: false }),
        ];
        const note = s.text('VFS picks the filesystem; the app never knows which',
          { x: 480, y: 480, size: 24, color: C.yellow, visible: false });
        return { app, vfs, arrTop, calls, fsNodes, fsArrows, kinds, note };
      },
      steps: [
        { say: 'Linux supports dozens of filesystem types: ext4, btrfs and XFS on disk, NFS over the network, FAT32 on a USB stick, and `procfs`{proc F S}, which lives only in memory.',
          do: (s, o) => s.all(...o.fsNodes.map((n) => n.fadeIn()), ...o.kinds.map((k) => k.fadeIn())) },
        { say: 'So does every program need code for each one? No. The virtual filesystem layer, VFS, sits between applications and all of them and offers one interface.',
          do: (s, o) => s.all(o.app.group.fadeIn(), o.vfs.group.fadeIn(), o.arrTop.fadeIn(), ...o.fsArrows.map((a) => a.fadeIn())) },
        { say: 'An application calls `open`{open}, `read`{read} and `write`{write}, and VFS hands each call to the right filesystem\'s code. The app never knows which filesystem it is talking to.',
          do: (s, o) => s.all(o.calls.fadeIn(), o.note.fadeIn()) },
      ],
    },

    /* ── 2. four-objects ── */
    { id: 'four-objects', title: 'The four VFS objects',
      scene(s) {
        // pointer chain: file → dentry → inode → superblock
        const sb = node(s, 780, 130, 220, 72, 'superblock', { color: C.red, fill: FILL.red });
        const ino = node(s, 480, 130, 220, 72, 'inode', { color: C.purple, fill: FILL.purple });
        const de = node(s, 480, 360, 220, 72, 'dentry', { color: C.blue, fill: FILL.blue });
        const fi = node(s, 150, 360, 180, 72, 'file', { color: C.teal, fill: FILL.teal });
        const desc = (str, x, y) => s.text(str, { x, y, size: 24, color: C.muted, visible: false });
        const sbDesc = desc('one per filesystem', 780, 196);
        const inDesc = desc('one per file, in RAM', 480, 196);
        const deDesc = desc('one per path component', 480, 426);
        const fiDesc = desc('one per open()', 150, 426);
        const arrIS = s.arrow(590, 130, 670, 130, { color: C.muted, visible: false });
        const lblIS = s.text('i_sb', { x: 630, y: 104, size: 24, color: C.muted, font: 'mono', visible: false });
        const arrDI = s.arrow(480, 324, 480, 214, { color: C.muted, visible: false });
        const lblDI = s.text('d_inode', { x: 494, y: 268, size: 24, color: C.muted, font: 'mono', anchor: [0, 0.5], visible: false });
        const arrFD = s.arrow(240, 360, 370, 360, { color: C.muted, visible: false });
        const lblFD = s.text('f_path', { x: 305, y: 334, size: 24, color: C.muted, font: 'mono', visible: false });
        const summary = s.text('Every filesystem fills in these same four objects',
          { x: 480, y: 510, size: 24, color: C.yellow, visible: false });
        return { sb, ino, de, fi, sbDesc, inDesc, deDesc, fiDesc, arrIS, lblIS, arrDI, lblDI, arrFD, lblFD, summary };
      },
      steps: [
        { say: 'VFS has four core objects. The superblock describes one mounted filesystem: its block size, its root directory, and the operations for reading and writing its inodes.',
          do: (s, o) => s.all(o.sb.group.fadeIn(), o.sbDesc.fadeIn()) },
        { say: 'An inode describes one file or directory: type, permissions, owner, size and link count. Each inode points back to its superblock through `i_sb`{i s b}.',
          do: (s, o) => s.all(o.ino.group.fadeIn(), o.inDesc.fadeIn(), o.arrIS.fadeIn(), o.lblIS.fadeIn()) },
        { say: 'A dentry is one path component, like `usr`{user} or `bin`{bin}. It links that name to an inode through `d_inode`{d inode}.',
          do: (s, o) => s.all(o.de.group.fadeIn(), o.deDesc.fadeIn(), o.arrDI.fadeIn(), o.lblDI.fadeIn()) },
        { say: 'A file object is created by each `open`{open} call. It holds the current offset and reaches its dentry through `f_path`{f path}. Every filesystem fills in these same four objects.',
          do: (s, o) => s.all(o.fi.group.fadeIn(), o.fiDesc.fadeIn(), o.arrFD.fadeIn(), o.lblFD.fadeIn(), o.summary.fadeIn()) },
      ],
    },

    /* ── 3. inode-detail ── */
    { id: 'inode-detail', title: 'Inside an inode',
      scene(s) {
        const code = s.code(
`struct inode {
    umode_t             i_mode;   // type + permissions
    kuid_t              i_uid;    // owner
    const struct inode_operations *i_op;
    struct super_block  *i_sb;
    unsigned long       i_ino;    // inode number
    unsigned int        i_nlink;  // hard-link count
    loff_t              i_size;   // bytes
    time64_t            i_mtime_sec;
    const struct file_operations  *i_fop;
    /* ... dozens more fields ... */
};`,
          { lang: 'c', x: 480, y: 255, size: 22, anchor: [0.5, 0.5], visible: false });
        const noteLink = s.text('i_nlink = how many names point to this inode', {
          x: 480, y: 515, size: 24, color: C.yellow, visible: false });
        const noteOps = s.text('i_op, i_fop: tables each filesystem fills in', {
          x: 480, y: 515, size: 24, color: C.yellow, visible: false });
        return { code, noteLink, noteOps };
      },
      steps: [
        { say: 'Here is an excerpt of the kernel\'s `struct inode`{struct inode}. The real one has dozens more fields.',
          do: (s, o) => o.code.write() },
        { say: '`i_mode`{i mode} encodes the file type and permissions. `i_nlink`{i n link} counts how many directory entries, or hard links, name this inode.',
          do: (s, o) => { o.code.highlightLines([2, 7]); return o.noteLink.fadeIn(); } },
        { say: 'The pointers `i_op`{i op} and `i_fop`{i fop} lead to tables of function pointers. Each filesystem plugs in its own implementations.',
          do: (s, o) => { o.code.highlightLines([4, 10]); return s.all(o.noteLink.fadeOut(), o.noteOps.fadeIn()); } },
      ],
    },

    /* ── interlude ── */

    /* ── 4. try-inode ── */
    { id: 'try-inode', kind: 'try', title: 'Hard links: count the inodes',
    say: 'Your turn.',
      prompt: 'You run `ln report.txt summary.txt`, creating a hard link. How many inodes and how many directory entries now refer to this data?',
      answer: { type: 'choice', value: 'one-inode' },
      choices: [
        { id: 'one-inode', label: 'One inode, two directory entries', why: 'Right: a hard link adds a second name that points to the same inode, and that inode\'s `i_nlink` becomes 2.' },
        { id: 'two-inodes', label: 'Two inodes, two directory entries', why: 'That would be a copy (`cp`). A hard link reuses the existing inode; no new inode and no new data blocks.' },
        { id: 'one-dentry', label: 'One inode, one directory entry', why: '`ln` does add something: a second directory entry, `summary.txt`, in the directory.' },
      ],
      hint: 'Hard links share one inode number: compare `ls -i report.txt summary.txt`.',
      solution: [
        '`ln` adds a new directory entry, `summary.txt`, that points to the **same inode** as `report.txt`. The inode\'s `i_nlink` goes from 1 to 2.',
        'Both names lead to the same data blocks. Removing one name only decrements `i_nlink`; the data is freed when `i_nlink` reaches 0 and no process still has the file open.',
      ],
    },

    /* ── 5. path-lookup ── */
    { id: 'path-lookup', title: 'Path lookup: /usr/bin/ls',
      scene(s) {
        const path = s.text('/usr/bin/ls', { x: 480, y: 62, size: 28, color: C.blue, font: 'mono', visible: false });
        const comps = [
          { name: '/', ino: 'inode 2 · dir', step: '1. start at root dentry' },
          { name: 'usr', ino: 'inode 1310 · dir', step: '2. find "usr" in /' },
          { name: 'bin', ino: 'inode 1347 · dir', step: '3. find "bin" in usr' },
          { name: 'ls', ino: 'inode 2961 · file', step: '4. find "ls" in bin' },
        ];
        const rows = comps.map((c, i) => {
          const y = 150 + i * 100;
          const last = i === comps.length - 1;
          const color = last ? C.green : C.blue;
          return {
            n: node(s, 200, y, 120, 52, c.name, { color, fill: last ? FILL.green : FILL.blue }),
            ino: s.text(c.ino, { x: 285, y, size: 24, color: last ? C.green : C.muted, anchor: [0, 0.5], visible: false }),
            step: s.text(c.step, { x: 600, y, size: 24, color: C.yellow, anchor: [0, 0.5], visible: false }),
            arrow: i ? s.arrow(200, y - 74, 200, y - 26, { color: C.muted, visible: false }) : null,
          };
        });
        return { path, rows };
      },
      steps: [
        { say: 'How does the kernel resolve `/usr/bin/ls`{slash user slash bin slash l s}? The path starts with a slash, so the walk begins at the process\'s root dentry, inode 2 on ext4.',
          do: (s, o) => { const r = o.rows[0]; return s.all(o.path.fadeIn(), r.n.group.fadeIn(), r.ino.fadeIn(), r.step.fadeIn()); } },
        { say: 'Next it looks up `usr`{user} inside slash. It checks the dentry cache first; on a miss, ext4 reads the root directory. Either way it gets inode 1310, a directory.',
          do: (s, o) => { const r = o.rows[1]; return s.all(o.rows[0].step.recolor(C.muted), r.n.group.fadeIn(), r.arrow.fadeIn(), r.ino.fadeIn(), r.step.fadeIn()); } },
        { say: 'Then `bin`{bin} inside usr: inode 1347, another directory. At each directory the kernel also checks that you may search it.',
          do: (s, o) => { const r = o.rows[2]; return s.all(o.rows[1].step.recolor(C.muted), r.n.group.fadeIn(), r.arrow.fadeIn(), r.ino.fadeIn(), r.step.fadeIn()); } },
        { say: 'Finally `ls`{l s} inside bin: inode 2961, a regular file. That is the last component, so the lookup is done.',
          do: (s, o) => { const r = o.rows[3]; return s.all(o.rows[2].step.recolor(C.muted), r.n.group.fadeIn(), r.arrow.fadeIn(), r.ino.fadeIn(), r.step.fadeIn()); } },
      ],
    },

    /* ── 6. mount-points ── */
    { id: 'mount-points', title: 'Mount points',
      scene(s) {
        const root = node(s, 480, 80, 120, 48, '/', { color: C.blue, fill: FILL.blue });
        const rootFs = s.text('ext4 on the SD card', { x: 565, y: 80, size: 24, color: C.green, anchor: [0, 0.5], visible: false });
        const kids = [['home/', 220], ['mnt/', 480], ['proc/', 740]].map(([name, x]) => ({
          n: node(s, x, 200, 130, 48, name, { color: C.blue, fill: FILL.blue }),
          arrow: s.arrow(480, 104, x, 176, { color: C.muted, visible: false }),
        }));
        const homeFs = s.text('still the root ext4', { x: 220, y: 290, size: 24, color: C.green, visible: false });
        const usb = node(s, 480, 290, 200, 56, 'FAT32 (USB)', { color: C.orange, fill: FILL.orange, font: 'sans', size: 24 });
        const usbArr = s.arrow(480, 224, 480, 262, { color: C.muted, visible: false });
        const proc = node(s, 740, 290, 200, 56, 'procfs (RAM)', { color: C.purple, fill: FILL.purple, font: 'sans', size: 24 });
        const procArr = s.arrow(740, 224, 740, 262, { color: C.muted, visible: false });
        const cmd = s.code('mount -t vfat /dev/sda1 /mnt', { lang: 'sh', x: 480, y: 395, size: 22, anchor: [0.5, 0.5], visible: false });
        const note1 = s.text('The /mnt dentry is now a mount point:', { x: 480, y: 465, size: 24, color: C.yellow, visible: false });
        const note2 = s.text('lookup continues in the USB stick\'s root directory', { x: 480, y: 505, size: 24, color: C.yellow, visible: false });
        return { root, rootFs, kids, homeFs, usb, usbArr, proc, procArr, cmd, note1, note2 };
      },
      steps: [
        { say: 'The root filesystem, ext4 on the Pi\'s SD card, is mounted at slash. Home, mnt and proc start out as ordinary directories in it.',
          do: (s, o) => s.all(o.root.group.fadeIn(), o.rootFs.fadeIn(), ...o.kids.flatMap((k) => [k.n.group.fadeIn(), k.arrow.fadeIn()])) },
        { say: 'Mount another filesystem on a directory and it takes over that subtree: a FAT32 USB stick on `/mnt`{slash mnt}, `procfs`{proc F S} on `/proc`{slash proc}. Home stays part of the root ext4.',
          do: (s, o) => s.all(o.homeFs.fadeIn(), o.usb.group.fadeIn(), o.usbArr.fadeIn(), o.proc.group.fadeIn(), o.procArr.fadeIn()) },
        { say: 'This `mount`{mount} command marks the `/mnt`{slash mnt} dentry as a mount point. When a lookup reaches it, the walk continues in the USB stick\'s root directory, and the application never notices the boundary.',
          do: (s, o) => s.all(o.cmd.write(), o.note1.fadeIn(), o.note2.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 7. blanks-vfs ── */
    { id: 'blanks-vfs', kind: 'blanks', title: 'VFS objects',
    say: 'Fill in the blanks.',
      prompt: 'Name the VFS object each sentence describes.',
      lines: [
        ['\\text{A file\'s metadata (type, permissions, size) lives in its }', { id: 'b1', answer: { type: 'text', accept: ['inode', 'struct inode', 'inode object'] }, width: 5 }, '\\text{.}'],
        ['\\text{The object that links one path component\'s name to an inode is a }', { id: 'b2', answer: { type: 'text', accept: ['dentry', 'struct dentry', 'dentry object', 'directory entry'] }, width: 5 }, '\\text{.}'],
        ['\\text{Each open() call creates a new }', { id: 'b3', answer: { type: 'text', accept: ['file', 'struct file', 'file object'] }, width: 5 }, '\\text{ object, which holds the file offset.}'],
        ['\\text{A mounted filesystem is described by its }', { id: 'b4', answer: { type: 'text', accept: ['superblock', 'super block', 'struct super_block', 'superblock object'] }, width: 6 }, '\\text{.}'],
      ],
      solution: [
        'An **inode** stores per-file metadata (mode, owner, size, link count) and is identified by its inode number.',
        'A **dentry** (directory entry) links one path component\'s name to an inode.',
        'A **file** object is created by each `open()` call. It holds the file offset and a path to the dentry.',
        'A **superblock** describes one mounted filesystem: block size, root dentry, and its operations.',
      ],
    },

    /* ── 8. file-operations ── */
    { id: 'file-operations', title: 'file_operations: function pointers',
      scene(s) {
        const code = s.code(
`const struct file_operations ext4_file_operations = {
    .llseek     = ext4_llseek,
    .read_iter  = ext4_file_read_iter,
    .write_iter = ext4_file_write_iter,
    .mmap       = ext4_file_mmap,
    .open       = ext4_file_open,
    .release    = ext4_release_file,
    .fsync      = ext4_sync_file,
    /* ... */
};`,
          { lang: 'c', x: 480, y: 215, size: 22, anchor: [0.5, 0.5], visible: false });
        const note1 = s.text('read() → vfs_read() → f_op->read_iter()', {
          x: 480, y: 440, size: 24, color: C.yellow, font: 'mono', visible: false });
        const note2 = s.text('Same slots, different functions in every filesystem', {
          x: 480, y: 505, size: 24, color: C.green, visible: false });
        return { code, note1, note2 };
      },
      steps: [
        { say: 'Here is ext4\'s real `file_operations`{file operations} table, an excerpt from `fs/ext4/file.c`{fs ext4 file dot c}. Each field is a function pointer.',
          do: (s, o) => o.code.write() },
        { say: 'When you call `read`{read} on an ext4 file, `vfs_read`{vfs read} follows the file\'s `f_op`{f op} pointer to this table and calls `ext4_file_read_iter`{ext4 file read iter}.',
          do: (s, o) => { o.code.highlightLines([3]); return o.note1.fadeIn(); } },
        { say: 'FAT32 and `procfs`{proc F S} fill the same slots with their own functions. One struct of function pointers, many implementations: that\'s polymorphism in C.',
          do: (s, o) => { o.code.clearHighlights(); return s.all(o.note1.recolor(C.muted), o.note2.fadeIn()); } },
      ],
    },

    /* ── 9. fd-table ── */
    { id: 'fd-table', title: 'The file descriptor table',
      scene(s) {
        const hFd = s.text('fd', { x: 170, y: 70, size: 24, color: C.muted, font: 'mono', visible: false });
        const hFile = s.text('struct file for', { x: 330, y: 70, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const fds = [
          { label: 'terminal (stdin)', color: C.muted },
          { label: 'terminal (stdout)', color: C.muted },
          { label: 'terminal (stderr)', color: C.muted },
          { label: '/home/alice/data.txt', color: C.teal },
          { label: '/var/log/app.log', color: C.teal },
        ];
        const rows = fds.map((f, i) => {
          const y = 120 + i * 55;
          return {
            fd: node(s, 170, y, 80, 44, String(i), { fill: FILL.ink, size: 24 }),
            arrow: s.arrow(210, y, 320, y, { color: C.muted, visible: false }),
            file: s.text(f.label, { x: 330, y, size: 24, color: f.color, font: f.color === C.teal ? 'mono' : 'sans', anchor: [0, 0.5], visible: false }),
          };
        });
        const openNote = s.text('open() takes the lowest free fd: 3, then 4', {
          x: 480, y: 420, size: 24, color: C.yellow, visible: false });
        // fd 3 → struct file → dentry → inode → disk
        const chainSpec = [
          ['fd 3', C.yellow], ['struct file', C.teal], ['dentry', C.blue], ['inode', C.purple], ['disk', C.muted],
        ];
        const CH = 14.4; // mono advance at 24 px
        const GAP = 78;  // room for one connector arrow
        const total = chainSpec.reduce((a, [t]) => a + t.length * CH, 0) + GAP * (chainSpec.length - 1);
        let cx = 480 - total / 2;
        const chain = []; const links = [];
        chainSpec.forEach(([t, color], i) => {
          const w = t.length * CH;
          if (i) { links.push(s.arrow(cx - GAP + 14, 420, cx - 14, 420, { color: C.muted, visible: false })); }
          chain.push(s.text(t, { x: cx + w / 2, y: 420, size: 24, color, font: 'mono', visible: false }));
          cx += w + GAP;
        });
        const indexNote = s.text('An fd is just an index into this array', {
          x: 480, y: 495, size: 24, color: C.muted, visible: false });
        return { hFd, hFile, rows, openNote, chain, links, indexNote };
      },
      steps: [
        { say: 'Every process has a file descriptor table: an array of pointers to file objects. Descriptors 0, 1 and 2 are standard input, output and error, usually your terminal.',
          do: (s, o) => s.all(o.hFd.fadeIn(), o.hFile.fadeIn(), ...o.rows.slice(0, 3).flatMap((r) => [r.fd.group.fadeIn(), r.arrow.fadeIn(), r.file.fadeIn()])) },
        { say: 'When the process calls `open`{open}, the kernel creates a new file object and stores it at the lowest free index. The first `open`{open} returns 3, the next one 4.',
          do: (s, o) => s.all(o.openNote.fadeIn(), ...o.rows.slice(3).flatMap((r) => [r.fd.group.fadeIn(), r.arrow.fadeIn(), r.file.fadeIn()])) },
        { say: 'So a file descriptor is just an integer index. The kernel follows it to the `struct file`{struct file}, then to the dentry, the inode, and finally the blocks on disk.',
          do: (s, o) => s.all(o.openNote.fadeOut(), ...o.chain.map((t, i) => t.fadeIn({ delay: 300 + i * 250 })),
                              ...o.links.map((a, i) => a.fadeIn({ delay: 425 + i * 250 })), o.indexNote.fadeIn({ delay: 1500 })) },
      ],
    },

    /* ── interlude ── */

    /* ── 10. dentry-cache ── */
    { id: 'dentry-cache', title: 'The dentry cache',
      scene(s) {
        const key = s.text('bucket = hash(parent dentry, name)', { x: 480, y: 60, size: 24, color: C.muted, visible: false });
        const rowY = (i) => 130 + i * 60;
        const buckets = [0, 1, 2, 3, 4].map((i) => node(s, 140, rowY(i), 60, 44, String(i), { color: C.blue, fill: FILL.blue, size: 24 }));
        const chains = [
          [0, ['(/, usr)', '(bin, bash)']],
          [2, ['(usr, bin)']],
          [3, ['(bin, ls)']],
          [4, ['(/, home)']],
        ];
        const entryX = (j) => 325 + j * 260;
        const entries = []; const arrows = [];
        let hit = null;
        for (const [b, names] of chains) {
          names.forEach((name, j) => {
            const e = node(s, entryX(j), rowY(b), 190, 44, name, { color: C.purple, fill: FILL.purple, size: 24 });
            entries.push(e);
            arrows.push(j === 0
              ? s.arrow(170, rowY(b), entryX(0) - 95, rowY(b), { color: C.muted, visible: false })
              : s.arrow(entryX(j - 1) + 95, rowY(b), entryX(j) - 95, rowY(b), { color: C.muted, visible: false }));
            if (name === '(bin, ls)') hit = { x: entryX(j) - 95, y: rowY(b) - 22, w: 190, h: 44 };
          });
        }
        const hitNote = s.text('hit: (bin, ls) found in RAM, no disk read', {
          x: 480, y: 455, size: 24, color: C.green, visible: false });
        const missNote = s.text('miss: the filesystem\'s lookup() reads the directory', {
          x: 480, y: 510, size: 24, color: C.yellow, visible: false });
        return { key, buckets, entries, arrows, hit, hitNote, missNote };
      },
      steps: [
        { say: 'Reading directories from disk on every lookup would be slow, so the kernel keeps recently used dentries in a hash table: the dentry cache, or dcache. The bucket comes from hashing the parent dentry together with the name.',
          do: (s, o) => s.all(o.key.fadeIn(), ...o.buckets.map((b) => b.group.fadeIn())) },
        { say: 'Each bucket chains the dentries that hash to it. Bucket 0 holds usr under slash and bash under bin: different names, same slot.',
          do: (s, o) => s.all(...o.entries.map((e) => e.group.fadeIn()), ...o.arrows.map((a) => a.fadeIn())) },
        { say: 'Looking up `ls`{l s} in bin hashes to bucket 3 and hits, with no disk access. Only on a miss does the kernel call the filesystem\'s `lookup`{lookup} to read the directory.',
          do: (s, o) => s.all(s.ring(o.hit, { color: C.green, shape: 'box' }), o.hitNote.fadeIn(), o.missNote.fadeIn({ delay: 600 })) },
      ],
    },

    /* ── 11. workout-path ── */
    { id: 'workout-path', kind: 'workout', title: 'Trace a path lookup',
    say: 'Work it out.',
      prompt: 'Trace the kernel\'s path lookup for `/etc/passwd`. List every dentry and inode the VFS visits, starting from the root dentry, and say what it checks at each one.',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'The path is absolute, so the walk starts at the process\'s root dentry. After the leading slash there are two components: `etc` and `passwd`.',
        'For each component: find the dentry in the parent directory (dcache first), follow it to the inode, and for every directory you search in, the root included, check that you may search it.',
      ],
      solution: [
        '**1.** The path starts with `/`, so the walk begins at the process\'s root dentry, which points to the root directory\'s inode (inode 2 on ext4), and checks that the process may search it (execute permission on /).',
        '**2.** Look up `etc` in the root directory: find its dentry, follow it to its inode, and confirm it is a directory the process may search.',
        '**3.** Look up `passwd` in `etc`: find its dentry and follow it to its inode, a regular file. It is the last component, so the lookup is done; `open()` then creates a `struct file` for it.',
        'At each lookup the kernel checks the dcache first, hashing (parent dentry, name). On a miss it calls the parent directory\'s `lookup` inode operation, which reads the directory from disk and adds the new dentry to the dcache.',
      ],
      rubric: [
        'Starts at the root dentry because the path is absolute.',
        'Looks up `etc`, then `passwd`, each in its parent directory.',
        'Checks search (execute) permission on each directory searched: / and then `etc`.',
        'Mentions the dcache and the filesystem\'s `lookup` on a miss.',
      ],
    },

    /* ── 12. explain-vfs ── */
    { id: 'explain-vfs', kind: 'explain', title: 'Why a virtual filesystem?',
    say: 'Explain it back.',
      prompt: 'Why does Linux use a VFS layer rather than having applications call filesystem-specific code directly?',
      points: [
        'VFS provides a uniform API (open, read, write, close), so applications work with any filesystem without modification.',
        'A new filesystem only implements the VFS operation tables (super, inode, file operations); every existing tool and application works with it immediately.',
        'The dentry cache and inode cache live in VFS, shared by all filesystems, so no filesystem needs its own path-caching logic.',
        'Mount points are transparent: a path can cross filesystem boundaries without the application knowing.',
      ],
    },
  ],
};
