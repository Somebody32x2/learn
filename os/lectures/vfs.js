import { C, FILL } from '../../lectern/src/core/stage.js';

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
        const appBox = s.rect(330, 30, 300, 60, { fill: FILL.blue, radius: 8 });
        const appLabel = s.text('User application', { x: 480, y: 55, size: 22, color: C.blue });
        const vfsBox = s.rect(280, 150, 400, 70, { fill: FILL.green, radius: 10 });
        const vfsLabel = s.text('VFS layer', { x: 480, y: 180, size: 26, color: C.green });
        const arrTop = s.arrow(480, 90, 480, 150, { color: C.muted, visible: false });
        const fsList = ['ext4', 'btrfs', 'XFS', 'NFS', 'FAT32', 'procfs'];
        const fsNodes = fsList.map((name, i) => {
          const x = 130 + i * 140;
          return s.text(name, { x, y: 310, size: 18, color: C.orange, font: 'mono', visible: false });
        });
        const fsArrows = fsList.map((_, i) => {
          const x = 130 + i * 140;
          return s.arrow(480, 220, x, 295, { color: C.muted, visible: false });
        });
        const note = s.text('open(), read(), write() work the same regardless of filesystem',
          { x: 480, y: 400, size: 20, color: C.yellow, visible: false });
        return { appBox, appLabel, vfsBox, vfsLabel, arrTop, fsNodes, fsArrows, note };
      },
      steps: [
        { say: 'Linux supports dozens of filesystem types — from ext4 and btrfs on disk, to NFS over the network, to proc f s in memory.',
          do: (s, o) => s.all(o.appBox.fadeIn(), o.appLabel.fadeIn(), o.vfsBox.fadeIn(), o.vfsLabel.fadeIn()) },
        { say: 'The virtual filesystem layer sits between applications and concrete filesystems, providing a single API.',
          do: (s, o) => s.all(o.arrTop.fadeIn(), ...o.fsNodes.map(n => n.fadeIn()), ...o.fsArrows.map(a => a.fadeIn())) },
        { say: 'An application calls `open`{open}, `read`{read}, `write`{write} — and V F S dispatches to the right filesystem driver. The app never knows which one.',
          do: (s, o) => o.note.fadeIn() },
      ],
    },

    /* ── 2. four-objects ── */
    { id: 'four-objects', title: 'The four VFS objects',
      scene(s) {
        const sbBox = s.rect(80, 80, 180, 70, { fill: FILL.red, radius: 8, visible: false });
        const sbLabel = s.text('superblock', { x: 170, y: 108, size: 20, color: C.red, font: 'mono', visible: false });
        const inBox = s.rect(390, 80, 180, 70, { fill: FILL.purple, radius: 8, visible: false });
        const inLabel = s.text('inode', { x: 480, y: 108, size: 20, color: C.purple, font: 'mono', visible: false });
        const deBox = s.rect(80, 260, 180, 70, { fill: FILL.blue, radius: 8, visible: false });
        const deLabel = s.text('dentry', { x: 170, y: 288, size: 20, color: C.blue, font: 'mono', visible: false });
        const fiBox = s.rect(390, 260, 180, 70, { fill: FILL.teal, radius: 8, visible: false });
        const fiLabel = s.text('file', { x: 480, y: 288, size: 20, color: C.teal, font: 'mono', visible: false });
        const sbDesc = s.text('One per mounted filesystem', { x: 170, y: 165, size: 16, color: C.muted, visible: false });
        const inDesc = s.text('One per file on disk', { x: 480, y: 165, size: 16, color: C.muted, visible: false });
        const deDesc = s.text('One per path component', { x: 170, y: 345, size: 16, color: C.muted, visible: false });
        const fiDesc = s.text('One per open() call', { x: 480, y: 345, size: 16, color: C.muted, visible: false });
        const arrSI = s.arrow(260, 115, 390, 115, { color: C.muted, visible: false });
        const arrDI = s.arrow(260, 285, 390, 115, { color: C.muted, visible: false });
        const arrFD = s.arrow(480, 260, 260, 295, { color: C.muted, visible: false });
        const title = s.text('VFS Object Model', { x: 480, y: 30, size: 28, color: C.green });
        const summary = s.text('Every filesystem implements these four abstractions',
          { x: 480, y: 450, size: 20, color: C.yellow, visible: false });
        return { sbBox, sbLabel, inBox, inLabel, deBox, deLabel, fiBox, fiLabel,
                 sbDesc, inDesc, deDesc, fiDesc, arrSI, arrDI, arrFD, title, summary };
      },
      steps: [
        { say: 'V F S has four core objects. The superblock represents a mounted filesystem — block size, free space, root inode.',
          do: (s, o) => s.all(o.title.fadeIn(), o.sbBox.fadeIn(), o.sbLabel.fadeIn(), o.sbDesc.fadeIn()) },
        { say: 'The inode represents a single file or directory on disk — permissions, size, data block pointers.',
          do: (s, o) => s.all(o.inBox.fadeIn(), o.inLabel.fadeIn(), o.inDesc.fadeIn(), o.arrSI.fadeIn()) },
        { say: 'A dentry links a name to an inode. It is a directory entry — one component of a path like `usr`{user} or `bin`{bin}.',
          do: (s, o) => s.all(o.deBox.fadeIn(), o.deLabel.fadeIn(), o.deDesc.fadeIn(), o.arrDI.fadeIn()) },
        { say: 'The file object is created on each `open`{open} call. It tracks the current offset and points back to its dentry.',
          do: (s, o) => s.all(o.fiBox.fadeIn(), o.fiLabel.fadeIn(), o.fiDesc.fadeIn(), o.arrFD.fadeIn(), o.summary.fadeIn()) },
      ],
    },

    /* ── 3. inode-detail ── */
    { id: 'inode-detail', title: 'Inside an inode',
      scene(s) {
        const code = s.code(
`struct inode {
    umode_t       i_mode;    // type + perms
    kuid_t        i_uid;     // owner
    kgid_t        i_gid;     // group
    loff_t        i_size;    // bytes
    struct timespec64 i_mtime;
    unsigned long i_ino;     // inode number
    unsigned int  i_nlink;   // hard link count
    const struct inode_operations *i_op;
    const struct file_operations  *i_fop;
};`,
          { lang: 'c', x: 480, y: 280, size: 17, anchor: [0.5, 0.5], visible: false });
        const noteOps = s.text('Function pointers — each FS provides its own', {
          x: 480, y: 520, size: 20, color: C.yellow, visible: false });
        return { code, noteOps };
      },
      steps: [
        { say: 'Here are the key fields of the kernel\'s inode struct.',
          do: (s, o) => o.code.write() },
        { say: '`i_mode`{i mode} encodes the file type and permissions. `i_nlink`{i n link} counts how many directory entries point to this inode.',
          do: (s, o) => o.code.highlightLines([2, 8]) },
        { say: 'The pointers `i_op`{i op} and `i_fop`{i fop} are tables of function pointers — each filesystem plugs in its own implementations.',
          do: (s, o) => { o.code.highlightLines([9, 10]); return o.noteOps.fadeIn(); } },
      ],
    },

    /* ── interlude ── */

    /* ── 4. try-inode ── */
    { id: 'try-inode', kind: 'try', title: 'Hard links: two dentries, one inode',
    say: 'Your turn.',
      prompt: 'You create a hard link: `ln report.txt summary.txt`. How many inodes exist for this data?',
      answer: { type: 'choice', value: 'one-inode' },
      choices: [
        { id: 'one-inode', label: 'One inode, two dentries', why: 'Correct — a hard link creates a second dentry pointing to the same inode. The inode\'s i_nlink becomes 2.' },
        { id: 'two-inodes', label: 'Two inodes, two dentries', why: 'No — a hard link reuses the existing inode; it does not allocate a new one.' },
        { id: 'one-dentry', label: 'One inode, one dentry', why: 'No — the ln command creates a second directory entry. There are now two dentries.' },
      ],
      hint: 'Hard links share the same inode number. Check with `ls -i`.',
      solution: [
        'A hard link adds a new dentry that points to the **same inode**. `i_nlink`{i n link} increments to 2.',
        'Both names resolve to identical data blocks. Deleting one name decrements the link count; the data remains until `i_nlink`{i n link} reaches zero.',
      ],
    },

    /* ── 5. path-lookup ── */
    { id: 'path-lookup', title: 'Path lookup: /usr/bin/ls',
      scene(s) {
        const path = s.text('/usr/bin/ls', { x: 480, y: 40, size: 28, color: C.green, font: 'mono' });
        const slash = s.text('/', { x: 480, y: 120, size: 22, color: C.blue, font: 'mono' });
        const usr = s.text('usr', { x: 360, y: 200, size: 22, color: C.blue, font: 'mono', visible: false });
        const bin = s.text('bin', { x: 360, y: 280, size: 22, color: C.blue, font: 'mono', visible: false });
        const ls = s.text('ls', { x: 360, y: 360, size: 22, color: C.purple, font: 'mono', visible: false });
        const aSlashUsr = s.arrow(480, 140, 380, 190, { color: C.muted, visible: false });
        const aUsrBin = s.arrow(360, 220, 360, 270, { color: C.muted, visible: false });
        const aBinLs = s.arrow(360, 300, 360, 350, { color: C.muted, visible: false });
        const inUsr = s.text('inode 2 → dir', { x: 560, y: 200, size: 18, color: C.muted, visible: false });
        const inBin = s.text('inode 47 → dir', { x: 560, y: 280, size: 18, color: C.muted, visible: false });
        const inLs = s.text('inode 1203 → file', { x: 560, y: 360, size: 18, color: C.muted, visible: false });
        const step1 = s.text('1. Start at root dentry', { x: 750, y: 120, size: 18, color: C.yellow, visible: false });
        const step2 = s.text('2. Lookup "usr" in root dir', { x: 750, y: 200, size: 18, color: C.yellow, visible: false });
        const step3 = s.text('3. Lookup "bin" in usr dir', { x: 750, y: 280, size: 18, color: C.yellow, visible: false });
        const step4 = s.text('4. Lookup "ls" in bin dir', { x: 750, y: 360, size: 18, color: C.yellow, visible: false });
        return { path, slash, usr, bin, ls, aSlashUsr, aUsrBin, aBinLs,
                 inUsr, inBin, inLs, step1, step2, step3, step4 };
      },
      steps: [
        { say: 'Let us trace how the kernel resolves the path `/usr/bin/ls`{user bin l s}. It starts at the root dentry.',
          do: (s, o) => s.all(o.path.fadeIn(), o.slash.fadeIn(), o.step1.fadeIn()) },
        { say: 'The kernel looks up `usr`{user} in the root directory. It finds a dentry pointing to inode 2 — a directory.',
          do: (s, o) => s.all(o.usr.fadeIn(), o.aSlashUsr.fadeIn(), o.inUsr.fadeIn(), o.step2.fadeIn()) },
        { say: 'Next it looks up `bin`{bin} inside the usr directory. That gives inode 47 — another directory.',
          do: (s, o) => s.all(o.bin.fadeIn(), o.aUsrBin.fadeIn(), o.inBin.fadeIn(), o.step3.fadeIn()) },
        { say: 'Finally it looks up `ls`{l s} inside bin. Inode 1203 is a regular file — lookup is complete.',
          do: (s, o) => s.all(o.ls.fadeIn(), o.aBinLs.fadeIn(), o.inLs.fadeIn(), o.step4.fadeIn()) },
      ],
    },

    /* ── 6. mount-points ── */
    { id: 'mount-points', title: 'Mount points',
      scene(s) {
        const root = s.text('/', { x: 480, y: 60, size: 24, color: C.blue, font: 'mono' });
        const home = s.text('home/', { x: 300, y: 150, size: 20, color: C.blue, font: 'mono', visible: false });
        const mnt = s.text('mnt/', { x: 480, y: 150, size: 20, color: C.blue, font: 'mono', visible: false });
        const proc = s.text('proc/', { x: 660, y: 150, size: 20, color: C.blue, font: 'mono', visible: false });
        const aH = s.arrow(480, 80, 320, 140, { color: C.muted, visible: false });
        const aM = s.arrow(480, 80, 480, 140, { color: C.muted, visible: false });
        const aP = s.arrow(480, 80, 660, 140, { color: C.muted, visible: false });
        const ext4 = s.rect(220, 200, 160, 50, { fill: FILL.green, radius: 6, visible: false });
        const ext4L = s.text('ext4', { x: 300, y: 220, size: 18, color: C.green, visible: false });
        const usb = s.rect(400, 200, 160, 50, { fill: FILL.orange, radius: 6, visible: false });
        const usbL = s.text('FAT32 (USB)', { x: 480, y: 220, size: 18, color: C.orange, visible: false });
        const procFs = s.rect(580, 200, 160, 50, { fill: FILL.purple, radius: 6, visible: false });
        const procL = s.text('procfs', { x: 660, y: 220, size: 18, color: C.purple, visible: false });
        const note = s.text('mount() attaches a new superblock at a dentry — lookup crosses transparently',
          { x: 480, y: 340, size: 19, color: C.yellow, visible: false });
        const cmd = s.code('mount /dev/sdb1 /mnt -t vfat', { lang: 'sh', x: 480, y: 430, size: 20, anchor: [0.5, 0.5], visible: false });
        return { root, home, mnt, proc, aH, aM, aP, ext4, ext4L, usb, usbL, procFs, procL, note, cmd };
      },
      steps: [
        { say: 'The root filesystem is mounted at slash. Other directories serve as mount points.',
          do: (s, o) => s.all(o.root.fadeIn(), o.home.fadeIn(), o.mnt.fadeIn(), o.proc.fadeIn(),
                              o.aH.fadeIn(), o.aM.fadeIn(), o.aP.fadeIn()) },
        { say: 'Each mount point can hold a different filesystem — ext4 on the disk, FAT32 on a USB stick, proc f s in memory.',
          do: (s, o) => s.all(o.ext4.fadeIn(), o.ext4L.fadeIn(), o.usb.fadeIn(), o.usbL.fadeIn(),
                              o.procFs.fadeIn(), o.procL.fadeIn()) },
        { say: '`mount`{mount} attaches a new superblock at a dentry. Path lookup crosses the boundary transparently — the application never notices.',
          do: (s, o) => s.all(o.note.fadeIn(), o.cmd.write()) },
      ],
    },

    /* ── interlude ── */

    /* ── 7. blanks-vfs ── */
    { id: 'blanks-vfs', kind: 'blanks', title: 'VFS objects',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about VFS objects.',
      lines: [
      ["File metadata is stored in the ", { id: "b1", answer: { type: "text", value: "inode", accept: ["inode"] }, width: 4 }, "."],
      ["A directory entry is a ", { id: "b2", answer: { type: "text", value: "dentry", accept: ["dentry"] }, width: 4 }, "."],
      ["An open file is represented by a ", { id: "b3", answer: { type: "text", value: "file", accept: ["file","struct file"] }, width: 4 }, "."],
    ],
      solution: [
        'An `inode`{inode} stores per-file metadata — mode, uid, size, link count — and is identified by its inode number.',
        'A `dentry`{dentry} (directory entry) is the in-memory object linking a path component name to an inode.',
        'A `file`{file} object is allocated on each `open`{open} call. It holds the file position and a pointer to the dentry.',
      ],
    },

    /* ── 8. file-operations ── */
    { id: 'file-operations', title: 'file_operations: function pointers',
      scene(s) {
        const code = s.code(
`const struct file_operations ext4_file_ops = {
    .open    = ext4_file_open,
    .read    = ext4_file_read_iter,
    .write   = ext4_file_write_iter,
    .llseek  = ext4_llseek,
    .mmap    = ext4_file_mmap,
    .release = ext4_release_file,
};`,
          { lang: 'c', x: 480, y: 220, size: 18, anchor: [0.5, 0.5], visible: false });
        const note1 = s.text('Each filesystem fills in its own function pointers', {
          x: 480, y: 400, size: 20, color: C.yellow, visible: false });
        const note2 = s.text('VFS calls them through the generic sys_read / sys_write path', {
          x: 480, y: 450, size: 20, color: C.muted, visible: false });
        return { code, note1, note2 };
      },
      steps: [
        { say: 'Here is a real `file_operations`{file operations} table from ext4. Each field is a function pointer.',
          do: (s, o) => o.code.write() },
        { say: 'When you call `read`{read} on a file, the kernel looks up the `read`{read} pointer in the file\'s operations table and calls the filesystem-specific function.',
          do: (s, o) => { o.code.highlightLines([3]); return o.note1.fadeIn(); } },
        { say: 'This is classic polymorphism in C — one struct of function pointers, many implementations.',
          do: (s, o) => o.note2.fadeIn() },
      ],
    },

    /* ── 9. fd-table ── */
    { id: 'fd-table', title: 'The file descriptor table',
      scene(s) {
        const title = s.text('Per-process fd table', { x: 480, y: 40, size: 26, color: C.green });
        const fds = [
          { fd: '0', label: 'stdin', color: C.muted },
          { fd: '1', label: 'stdout', color: C.muted },
          { fd: '2', label: 'stderr', color: C.muted },
          { fd: '3', label: '/home/user/data.txt', color: C.blue },
          { fd: '4', label: '/var/log/app.log', color: C.teal },
        ];
        const rows = fds.map((f, i) => {
          const y = 100 + i * 55;
          return {
            fd: s.text(`fd ${f.fd}`, { x: 200, y, size: 20, color: C.yellow, font: 'mono', visible: false }),
            arrow: s.arrow(260, y, 370, y, { color: C.muted, visible: false }),
            file: s.text(f.label, { x: 540, y, size: 18, color: f.color, font: 'mono', visible: false }),
          };
        });
        const note = s.text('fd is just an index — the kernel follows it to a struct file',
          { x: 480, y: 420, size: 20, color: C.yellow, visible: false });
        const fileNote = s.text('struct file → dentry → inode → disk',
          { x: 480, y: 470, size: 18, color: C.muted, font: 'mono', visible: false });
        return { title, rows, note, fileNote };
      },
      steps: [
        { say: 'Every process has a file descriptor table — an array of pointers to file objects. Descriptors 0, 1, and 2 are standard in, out, and error.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.rows.slice(0, 3).flatMap(r => [r.fd.fadeIn(), r.arrow.fadeIn(), r.file.fadeIn()])) },
        { say: 'When a process calls `open`{open}, the kernel allocates a new file object and returns the lowest free index.',
          do: (s, o) => s.all(...o.rows.slice(3).flatMap(r => [r.fd.fadeIn(), r.arrow.fadeIn(), r.file.fadeIn()])) },
        { say: 'A file descriptor is just an integer index. The kernel follows it to a `struct file`{struct file}, which points to a dentry, then the inode, then disk blocks.',
          do: (s, o) => s.all(o.note.fadeIn(), o.fileNote.fadeIn()) },
      ],
    },

    /* ── interlude ── */

    /* ── 10. dentry-cache ── */
    { id: 'dentry-cache', title: 'The dentry cache',
      scene(s) {
        const title = s.text('dcache — dentry hash table', { x: 480, y: 40, size: 26, color: C.green });
        const buckets = [0, 1, 2, 3, 4].map(i => {
          const x = 120 + i * 170;
          return s.rect(x - 40, 100, 80, 40, { fill: FILL.blue, radius: 4, visible: false });
        });
        const bucketLabels = [0, 1, 2, 3, 4].map(i => {
          const x = 120 + i * 170;
          return s.text(`${i}`, { x, y: 115, size: 18, color: C.blue, visible: false });
        });
        const entries = [
          { bucket: 0, name: '"usr"', y: 190 },
          { bucket: 0, name: '"home"', y: 240 },
          { bucket: 2, name: '"bin"', y: 190 },
          { bucket: 3, name: '"ls"', y: 190 },
          { bucket: 4, name: '"bash"', y: 190 },
        ];
        const entryNodes = entries.map(e => {
          const x = 120 + e.bucket * 170;
          return s.text(e.name, { x, y: e.y, size: 16, color: C.purple, font: 'mono', visible: false });
        });
        const entryArrows = entries.map(e => {
          const x = 120 + e.bucket * 170;
          return s.arrow(x, 140, x, e.y - 12, { color: C.muted, visible: false });
        });
        const note = s.text('Avoids disk reads — recently used paths stay in memory', {
          x: 480, y: 350, size: 20, color: C.yellow, visible: false });
        const stat = s.text('Typically >99% hit rate on a running system', {
          x: 480, y: 400, size: 18, color: C.muted, visible: false });
        return { title, buckets, bucketLabels, entryNodes, entryArrows, note, stat };
      },
      steps: [
        { say: 'Looking up dentries from disk on every path resolution would be slow. The kernel maintains a hash table called the dcache.',
          do: (s, o) => s.all(o.title.fadeIn(), ...o.buckets.map(b => b.fadeIn()), ...o.bucketLabels.map(l => l.fadeIn())) },
        { say: 'Each bucket chains dentries that hash to the same slot. Lookups check the cache before going to disk.',
          do: (s, o) => s.all(...o.entryNodes.map(n => n.fadeIn()), ...o.entryArrows.map(a => a.fadeIn())) },
        { say: 'On a typical running system, the dcache achieves over 99% hit rate — path lookups almost never touch disk.',
          do: (s, o) => s.all(o.note.fadeIn(), o.stat.fadeIn()) },
      ],
    },

    /* ── 11. workout-path ── */
    { id: 'workout-path', kind: 'workout', title: 'Trace a path lookup',
    say: 'Work it out.',
      prompt: 'Trace the kernel\'s path lookup for `/etc/passwd`. List every dentry and inode lookup the VFS performs, starting from the root dentry.',
      answer: { type: 'proof' },
      hints: [
        'The path has two components after the leading slash: "etc" and "passwd".',
        'Each component requires looking up a dentry, then following it to an inode to check if it is a directory (for intermediate components).',
      ],
      solution: [
        '1. Start at the root dentry (/) which points to the root inode.',
        '2. Look up "etc" in the root directory → find dentry for `etc`{etc}, follow to its inode. Confirm it is a directory.',
        '3. Look up "passwd" in the etc directory → find dentry for `passwd`{passwd}, follow to its inode. It is a regular file — done.',
        'At each step, the kernel checks the dcache first. On a miss, it calls the filesystem\'s `lookup`{lookup} inode operation to read the directory from disk.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 12. explain-vfs ── */
    { id: 'explain-vfs', kind: 'explain', title: 'Why a virtual filesystem?',
    say: 'Explain it back.',
      prompt: 'Why does Linux use a VFS layer rather than having applications call filesystem-specific code directly?',
      points: [
        'VFS provides a uniform API — open, read, write, close — so applications work with any filesystem without modification.',
        'New filesystems only need to implement the VFS operations structs; all existing tools and applications work immediately.',
        'The dentry cache and inode cache live in VFS, shared across all filesystems, avoiding redundant caching logic.',
        'Mount points are transparent: a path can cross filesystem boundaries without the application knowing, enabling composable storage.',
      ],
    },
  ],
};
