import { C, FILL } from '../../lectern/src/core/stage.js';

const LEFT = [0, 0.5]; // anchor: left edge, vertically centered

export default {
  id: 'linux-intro',
  title: 'What is an operating system?',
  goals: [
    'Understand the OS role: abstraction, resource management, isolation, security',
    'Compare monolithic and microkernel architectures',
    'Navigate the Linux source tree',
    'Distinguish privilege levels EL0 and EL1',
  ],
  beats: [
    // ── 1. OS Layers ──────────────────────────────────────────────
    {
      id: 'os-layers',
      title: 'Three layers of a computer',
      scene(s) {
        const layer = (y, color, fill, name, desc) => ({
          box: s.rect(160, y, 640, 110, { color, fill, radius: 8, visible: false }),
          name: s.text(name, { x: 480, y: y + 38, size: 32, color, visible: false }),
          desc: s.text(desc, { x: 480, y: y + 78, size: 24, color: C.muted, visible: false }),
        });
        const hw   = layer(390, C.muted, FILL.muted, 'Hardware', 'CPU · memory · disks · network cards');
        const os   = layer(245, C.purple, FILL.purple, 'Operating System', 'the kernel, plus system libraries and tools');
        const apps = layer(100, C.blue, FILL.blue, 'Applications', 'shell, browser, your programs');
        return { hw, os, apps };
      },
      steps: [
        { say: 'At the bottom sits the hardware — CPU, memory, disks, network cards.',
          do: (s, o) => s.all(o.hw.box.fadeIn(), o.hw.name.fadeIn(), o.hw.desc.fadeIn()) },
        { say: 'The operating system sits on top. Its core is the kernel, which drives the hardware so applications don\'t have to.',
          do: (s, o) => s.all(o.os.box.fadeIn(), o.os.name.fadeIn(), o.os.desc.fadeIn()) },
        { say: 'Applications live at the top. They never touch the hardware directly: they ask the OS for everything they need.',
          do: (s, o) => s.all(o.apps.box.fadeIn(), o.apps.name.fadeIn(), o.apps.desc.fadeIn()) },
      ],
    },

    // ── 2. Monolithic vs Micro ────────────────────────────────────
    {
      id: 'monolithic-vs-micro',
      title: 'Monolithic vs microkernel',
      scene(s) {
        // Monolithic side: one privileged box holding every service
        const monoTitle = s.text('Monolithic', { x: 240, y: 70, size: 30, color: C.purple, visible: false });
        const monoBox   = s.rect(80, 110, 320, 360, { color: C.purple, fill: FILL.purple, radius: 8, visible: false });
        const monoItems = ['File systems', 'Networking', 'Drivers', 'Scheduler'].map((t, i) =>
          s.text(t, { x: 240, y: 170 + 60 * i, size: 28, color: C.purple, visible: false }));
        const monoLbl   = s.text('all in kernel space', { x: 240, y: 425, size: 24, color: C.muted, visible: false });

        // Microkernel side: user-space servers above the boundary, a small core below it
        const microTitle = s.text('Microkernel', { x: 710, y: 70, size: 30, color: C.teal, visible: false });
        const microSrv1  = s.rect(540, 110, 160, 70, { color: C.blue, fill: FILL.blue, radius: 6, visible: false });
        const microS1L   = s.text('FS server', { x: 620, y: 145, size: 26, color: C.blue, visible: false });
        const microSrv2  = s.rect(720, 110, 160, 70, { color: C.blue, fill: FILL.blue, radius: 6, visible: false });
        const microS2L   = s.text('Net server', { x: 800, y: 145, size: 26, color: C.blue, visible: false });
        const microSep   = s.line(540, 255, 880, 255, { color: C.muted, width: 2, dash: true, visible: false });
        const microUser  = s.text('user space', { x: 710, y: 225, size: 24, color: C.muted, visible: false });
        const microKern  = s.text('kernel space', { x: 710, y: 285, size: 24, color: C.muted, visible: false });
        const microCore  = s.rect(550, 320, 320, 140, { color: C.teal, fill: FILL.teal, radius: 8, visible: false });
        const microCorL1 = s.text('IPC · scheduling', { x: 710, y: 368, size: 28, color: C.teal, visible: false });
        const microCorL2 = s.text('address spaces', { x: 710, y: 412, size: 28, color: C.teal, visible: false });

        // IPC: every service request is a message through the core
        const ipc1 = s.arrow(600, 180, 600, 320, { color: C.yellow, width: 3, visible: false });
        const ipc1b = s.arrow(640, 320, 640, 180, { color: C.yellow, width: 3, visible: false });
        const ipc2 = s.arrow(780, 180, 780, 320, { color: C.yellow, width: 3, visible: false });
        const ipc2b = s.arrow(820, 320, 820, 180, { color: C.yellow, width: 3, visible: false });

        return { monoTitle, monoBox, monoItems, monoLbl,
                 microTitle, microSrv1, microS1L, microSrv2, microS2L, microSep, microUser, microKern,
                 microCore, microCorL1, microCorL2, ipc1, ipc1b, ipc2, ipc2b };
      },
      steps: [
        { say: 'A monolithic kernel puts everything — file systems, networking, drivers, the scheduler — into one privileged program sharing one address space.',
          do: (s, o) => s.all(o.monoTitle.fadeIn(), o.monoBox.fadeIn(), ...o.monoItems.map((m) => m.fadeIn()), o.monoLbl.fadeIn()) },
        { say: 'A microkernel keeps the privileged core tiny: message passing, called IPC, plus scheduling and address spaces. File systems and networking run as user-space servers.',
          do: (s, o) => s.all(o.microTitle.fadeIn(), o.microSrv1.fadeIn(), o.microS1L.fadeIn(), o.microSrv2.fadeIn(), o.microS2L.fadeIn(),
            o.microSep.draw(), o.microUser.fadeIn(), o.microKern.fadeIn(), o.microCore.fadeIn(), o.microCorL1.fadeIn(), o.microCorL2.fadeIn()) },
        { say: 'Is smaller simply better? Not strictly. A crashed server can be restarted without taking the system down, but every request to a server becomes messages through the core, and each crossing costs time.',
          do: (s, o) => s.all(o.ipc1.draw(), o.ipc1b.draw(), o.ipc2.draw(), o.ipc2b.draw()) },
        { say: 'Linux is monolithic. Even loadable modules run inside the kernel, so a bug in any driver can crash the whole system.',
          do: (s, o) => s.all(o.ipc1.fadeOut(), o.ipc1b.fadeOut(), o.ipc2.fadeOut(), o.ipc2b.fadeOut(), o.monoBox.indicate()) },
      ],
    },

    // ── 3. Source tree ────────────────────────────────────────────
    {
      id: 'source-tree',
      title: 'The Linux source tree',
      scene(s) {
        const root = s.text('linux/', { x: 80, y: 70, size: 32, color: C.purple, font: 'mono', anchor: LEFT, visible: false });

        const dirs = [
          { name: 'arch/',    desc: 'CPU-specific code (arm64, x86, …)', color: C.red },
          { name: 'kernel/',  desc: 'core: scheduler, fork, signals',    color: C.purple },
          { name: 'mm/',      desc: 'memory management',                 color: C.teal },
          { name: 'fs/',      desc: 'the VFS and file systems',          color: C.green },
          { name: 'drivers/', desc: 'device drivers',                    color: C.orange },
          { name: 'net/',     desc: 'networking (TCP/IP)',               color: C.blue },
        ];
        const rowY = (i) => 140 + 70 * i;

        const trunk = s.line(100, 92, 100, rowY(dirs.length - 1), { color: C.muted, width: 3, visible: false });
        const arrows = [];
        const labels = [];
        const descs = [];
        dirs.forEach((d, i) => {
          const y = rowY(i);
          arrows.push(s.arrow(100, y, 168, y, { color: C.muted, width: 3, visible: false }));
          labels.push(s.text(d.name, { x: 182, y, size: 30, color: d.color, font: 'mono', anchor: LEFT, visible: false }));
          descs.push(s.text(d.desc, { x: 370, y, size: 26, color: C.muted, anchor: LEFT, visible: false }));
        });
        const big = s.text('over half of all code', { x: 585, y: rowY(4), size: 26, color: C.yellow, anchor: LEFT, visible: false });

        return { root, trunk, arrows, labels, descs, big };
      },
      steps: [
        { say: 'The Linux source tree starts at a single root directory.',
          do: (s, o) => o.root.fadeIn() },
        { say: 'Six top-level directories hold most of the code you will touch in this course.',
          do: async (s, o) => {
            await o.trunk.draw({ duration: 500 });
            for (let i = 0; i < o.arrows.length; i++) {
              await s.all(o.arrows[i].draw({ duration: 400 }), o.labels[i].fadeIn(), o.descs[i].fadeIn());
            }
          }},
        { say: '`drivers/`{drivers} is by far the largest: over half of all the lines of code in Linux.',
          do: (s, o) => s.all(o.labels[4].indicate(), o.big.fadeIn()) },
      ],
    },

    // ── 4. Try: kernel components ─────────────────────────────────
    {
      id: 'try-kernel',
      kind: 'try',
      title: 'Which lives inside the kernel?',
      say: 'Your turn.',
      prompt: 'Two of these run inside the Linux kernel. Which pair?',
      answer: { type: 'choice', value: 'ext4-tcp' },
      choices: [
        { id: 'ext4-tcp',     label: 'ext4 and TCP/IP stack', why: 'Correct — both are kernel code, built in or loaded as modules, and run at EL1.' },
        { id: 'bash-firefox', label: 'bash and Firefox',      why: 'Both are user-space applications that reach the kernel only through system calls.' },
        { id: 'ext4-firefox', label: 'ext4 and Firefox',      why: 'ext4 is in the kernel, but Firefox is a user-space application.' },
        { id: 'bash-tcp',     label: 'bash and TCP/IP stack', why: 'TCP/IP is in the kernel, but bash is a user-space program.' },
      ],
      hint: 'Which ones have source under `fs/` or `net/`, and which ones do you launch from a terminal?',
      solution: [
        '`ext4` is a file system: kernel code under `fs/ext4/`, built in or loaded as a module.',
        'The TCP/IP stack is kernel code under `net/ipv4/` and `net/ipv6/`.',
        '`bash` and Firefox are ordinary user-space programs running at EL0.',
      ],
    },

    // ── 5. Privilege levels ───────────────────────────────────────
    {
      id: 'privilege-levels',
      title: 'Privilege levels: EL0 and EL1',
      scene(s) {
        const el0  = s.rect(100, 50, 760, 180, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const el0L = s.text('EL0 — User mode', { x: 480, y: 115, size: 34, color: C.blue, visible: false });
        const el0D = s.text('applications run here', { x: 480, y: 168, size: 26, color: C.muted, visible: false });

        const sep  = s.line(100, 300, 860, 300, { color: C.yellow, dash: true, visible: false });

        const el1  = s.rect(100, 370, 760, 180, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const el1L = s.text('EL1 — Kernel mode', { x: 480, y: 435, size: 34, color: C.red, visible: false });
        const el1D = s.text('page tables, interrupts, devices', { x: 480, y: 488, size: 26, color: C.muted, visible: false });

        const down  = s.arrow(300, 240, 300, 360, { color: C.yellow, width: 3, visible: false });
        const downL = s.text('svc', { x: 342, y: 266, size: 28, color: C.yellow, font: 'mono', visible: false });
        const up    = s.arrow(660, 360, 660, 240, { color: C.green, width: 3, visible: false });
        const upL   = s.text('eret', { x: 708, y: 334, size: 28, color: C.green, font: 'mono', visible: false });

        return { el0, el0L, el0D, sep, el1, el1L, el1D, down, downL, up, upL };
      },
      steps: [
        { say: 'On ARM64, the CPU runs at one of several exception levels. User programs run at EL0.',
          do: (s, o) => s.all(o.el0.fadeIn(), o.el0L.fadeIn(), o.el0D.fadeIn()) },
        { say: 'A dashed line marks the privilege boundary. Code above it cannot change page tables, mask interrupts or touch devices.',
          do: (s, o) => o.sep.draw() },
        { say: 'The kernel runs below it, at EL1, with full control over memory mapping, interrupts and devices.',
          do: (s, o) => s.all(o.el1.fadeIn(), o.el1L.fadeIn(), o.el1D.fadeIn()) },
        { say: 'How does a program cross? Only through an exception: a system call executes `svc`{s v c}, and the kernel returns with `eret`{e ret}. Interrupts and faults cross the same way.',
          do: (s, o) => s.all(o.down.draw(), o.downL.fadeIn(), o.up.draw({ delay: 400 }), o.upL.fadeIn({ delay: 400 })) },
      ],
    },

    // ── 6. Why isolation ──────────────────────────────────────────
    {
      id: 'why-isolation',
      title: 'Why isolation matters',
      scene(s) {
        const p1    = s.rect(120, 70, 280, 160, { color: C.blue, fill: FILL.blue, radius: 8, visible: false });
        const p1L   = s.text('Process A', { x: 260, y: 125, size: 30, color: C.blue, visible: false });
        const p1Mem = s.text('own address space', { x: 260, y: 175, size: 26, color: C.muted, visible: false });

        const p2    = s.rect(560, 70, 280, 160, { color: C.teal, fill: FILL.teal, radius: 8, visible: false });
        const p2L   = s.text('Process B', { x: 700, y: 125, size: 30, color: C.teal, visible: false });
        const p2Mem = s.text('own address space', { x: 700, y: 175, size: 26, color: C.muted, visible: false });

        const wall  = s.line(480, 70, 480, 230, { color: C.yellow, dash: true, visible: false });

        const kern  = s.rect(120, 360, 720, 150, { color: C.red, fill: FILL.red, radius: 8, visible: false });
        const kernL = s.text('Kernel', { x: 480, y: 435, size: 32, color: C.red, visible: false });
        const kernD = s.text('checks every request', { x: 480, y: 460, size: 26, color: C.muted, visible: false });

        const aDown = s.arrow(260, 240, 260, 350, { color: C.blue, visible: false });
        const aL    = s.text('system call', { x: 345, y: 295, size: 24, color: C.blue, visible: false });
        const bDown = s.arrow(700, 240, 700, 350, { color: C.teal, visible: false });
        const bL    = s.text('system call', { x: 615, y: 295, size: 24, color: C.teal, visible: false });

        return { p1, p1L, p1Mem, p2, p2L, p2Mem, wall, kern, kernL, kernD, aDown, aL, bDown, bL };
      },
      steps: [
        { say: 'Each process gets its own private address space. Process A cannot see Process B\'s memory.',
          do: (s, o) => s.all(o.p1.fadeIn(), o.p1L.fadeIn(), o.p1Mem.fadeIn(), o.p2.fadeIn(), o.p2L.fadeIn(), o.p2Mem.fadeIn(), o.wall.draw()) },
        { say: 'The kernel sits below both and enforces the boundary: it builds each process\'s page tables.',
          do: (s, o) => s.all(o.kern.fadeIn(), o.kernL.fadeIn()) },
        { say: 'When a process needs a resource, it asks the kernel through a system call. The kernel checks the request and decides whether to allow it.',
          do: (s, o) => s.all(o.aDown.draw(), o.aL.fadeIn(), o.bDown.draw(), o.bL.fadeIn(), o.kernL.moveTo(480, 410), o.kernD.fadeIn()) },
      ],
    },

    // ── 7. Workout ────────────────────────────────────────────────
    {
      id: 'workout-layers',
      kind: 'workout',
      title: 'What does the kernel manage?',
      say: 'Work it out.',
      prompt: 'Name three things the kernel manages on behalf of user programs.',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Think about what a program needs to run: CPU time, memory, storage, communication.',
        'Look back at the top-level directories of the Linux source tree.',
      ],
      solution: [
        'Any three of: **memory**, **CPU scheduling**, **file systems / storage**, **networking**, **devices / drivers**, **process creation**, **security / permissions**.',
        'Each is shared by every program, so the kernel hands it out and keeps programs from interfering with each other.',
      ],
      rubric: [
        'You named three different resources or services, not three examples of one (ext4 and FAT are both "file systems").',
        'Each one is something the kernel provides to every program, not a feature of a particular application.',
      ],
    },

    // ── 8. Explain ────────────────────────────────────────────────
    {
      id: 'explain-os-role',
      kind: 'explain',
      title: 'The role of an operating system',
      say: 'Explain it back.',
      prompt: 'In your own words, explain what an operating system does and why we need one.',
      points: [
        'It abstracts hardware so every program doesn\'t need its own disk or network driver.',
        'It manages resources — sharing CPU, memory, and devices among many processes.',
        'It isolates processes so a bug in one can\'t corrupt another.',
        'It enforces security: only authorized operations cross the privilege boundary.',
      ],
    },
  ],
};
