import { C, FILL } from '../../lectern/src/core/stage.js';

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
        const hw   = s.rect(200, 400, 560, 80, { fill: FILL.muted, radius: 8, visible: false });
        const hwL  = s.text('Hardware', { x: 480, y: 440, size: 28, color: C.muted, visible: false });
        const os   = s.rect(200, 280, 560, 80, { fill: FILL.purple, radius: 8, visible: false });
        const osL  = s.text('Operating System', { x: 480, y: 320, size: 28, color: C.purple, visible: false });
        const apps = s.rect(200, 160, 560, 80, { fill: FILL.blue, radius: 8, visible: false });
        const appL = s.text('Applications', { x: 480, y: 200, size: 28, color: C.blue, visible: false });
        return { hw, hwL, os, osL, apps, appL };
      },
      steps: [
        { say: 'At the bottom sits the hardware — CPU, memory, disks, network cards.',
          do: (s, o) => s.all(o.hw.fadeIn(), o.hwL.fadeIn()) },
        { say: 'The operating system sits on top. It talks to the hardware so applications don\'t have to.',
          do: (s, o) => s.all(o.os.fadeIn(), o.osL.fadeIn()) },
        { say: 'Applications live at the top. They ask the OS for everything they need.',
          do: (s, o) => s.all(o.apps.fadeIn(), o.appL.fadeIn()) },
      ],
    },

    // ── 2. Monolithic vs Micro ────────────────────────────────────
    {
      id: 'monolithic-vs-micro',
      title: 'Monolithic vs microkernel',
      scene(s) {
        // Monolithic side
        const monoTitle = s.text('Monolithic', { x: 240, y: 60, size: 26, color: C.purple, visible: false });
        const monoBox   = s.rect(80, 100, 320, 320, { fill: FILL.purple, radius: 8, visible: false });
        const monoFS    = s.text('File systems', { x: 240, y: 170, size: 20, color: C.purple, font: 'mono', visible: false });
        const monoNet   = s.text('Networking', { x: 240, y: 220, size: 20, color: C.purple, font: 'mono', visible: false });
        const monoDrv   = s.text('Drivers', { x: 240, y: 270, size: 20, color: C.purple, font: 'mono', visible: false });
        const monoSched = s.text('Scheduler', { x: 240, y: 320, size: 20, color: C.purple, font: 'mono', visible: false });
        const monoLbl   = s.text('all in kernel space', { x: 240, y: 380, size: 16, color: C.muted, visible: false });

        // Micro side
        const microTitle = s.text('Microkernel', { x: 720, y: 60, size: 26, color: C.teal, visible: false });
        const microCore  = s.rect(600, 300, 240, 120, { fill: FILL.teal, radius: 8, visible: false });
        const microCorL  = s.text('IPC + scheduling', { x: 720, y: 360, size: 18, color: C.teal, font: 'mono', visible: false });
        const microSrv1  = s.rect(560, 140, 140, 60, { fill: FILL.blue, radius: 6, visible: false });
        const microS1L   = s.text('FS server', { x: 630, y: 170, size: 16, color: C.blue, visible: false });
        const microSrv2  = s.rect(740, 140, 140, 60, { fill: FILL.blue, radius: 6, visible: false });
        const microS2L   = s.text('Net server', { x: 810, y: 170, size: 16, color: C.blue, visible: false });
        const microLbl   = s.text('services in user space', { x: 720, y: 240, size: 16, color: C.muted, visible: false });

        return { monoTitle, monoBox, monoFS, monoNet, monoDrv, monoSched, monoLbl,
                 microTitle, microCore, microCorL, microSrv1, microS1L, microSrv2, microS2L, microLbl };
      },
      steps: [
        { say: 'A monolithic kernel puts everything — file systems, networking, drivers — into one big privileged binary.',
          do: (s, o) => s.all(o.monoTitle.fadeIn(), o.monoBox.fadeIn(), o.monoFS.fadeIn(), o.monoNet.fadeIn(), o.monoDrv.fadeIn(), o.monoSched.fadeIn(), o.monoLbl.fadeIn()) },
        { say: 'A microkernel keeps the privileged core tiny — just IPC and scheduling. Everything else runs as user-space servers.',
          do: (s, o) => s.all(o.microTitle.fadeIn(), o.microCore.fadeIn(), o.microCorL.fadeIn(), o.microSrv1.fadeIn(), o.microS1L.fadeIn(), o.microSrv2.fadeIn(), o.microS2L.fadeIn(), o.microLbl.fadeIn()) },
        { say: 'Linux is monolithic. That means a bug in any driver can crash the whole kernel.',
          do: (s, o) => o.monoBox.indicate() },
      ],
    },

    // ── 3. Source tree ────────────────────────────────────────────
    {
      id: 'source-tree',
      title: 'The Linux source tree',
      scene(s) {
        const root = s.text('linux/', { x: 480, y: 60, size: 28, color: C.purple, font: 'mono', visible: false });

        const dirs = [
          { name: 'arch/',    desc: 'CPU-specific code',  x: 100, color: C.red },
          { name: 'kernel/',  desc: 'core subsystems',    x: 260, color: C.purple },
          { name: 'mm/',      desc: 'memory management',  x: 420, color: C.teal },
          { name: 'fs/',      desc: 'file systems',       x: 560, color: C.green },
          { name: 'drivers/', desc: 'device drivers',     x: 700, color: C.orange },
          { name: 'net/',     desc: 'networking',         x: 840, color: C.blue },
        ];

        const labels = [];
        const descs = [];
        const arrows = [];
        for (const d of dirs) {
          arrows.push(s.arrow(480, 80, d.x, 150, { color: C.muted }));
          labels.push(s.text(d.name, { x: d.x, y: 180, size: 22, color: d.color, font: 'mono', visible: false }));
          descs.push(s.text(d.desc, { x: d.x, y: 210, size: 14, color: C.muted, visible: false }));
        }

        return { root, labels, descs, arrows };
      },
      steps: [
        { say: 'The Linux source tree starts at a single root directory.',
          do: (s, o) => o.root.fadeIn() },
        { say: 'Six key subdirectories hold most of the code you will touch in this course.',
          do: async (s, o) => {
            for (let i = 0; i < o.arrows.length; i++) {
              await s.all(o.arrows[i].draw(), o.labels[i].fadeIn(), o.descs[i].fadeIn());
            }
          }},
        { say: '`drivers/`{drivers} is by far the largest — over half the lines of code in Linux.',
          do: (s, o) => o.labels[4].indicate() },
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
        { id: 'ext4-tcp',       label: 'ext4 and TCP/IP stack',   why: 'Correct — both are compiled into the kernel or loaded as modules.' },
        { id: 'bash-firefox',   label: 'bash and Firefox',        why: 'Both are user-space applications that talk to the kernel via system calls.' },
        { id: 'ext4-firefox',   label: 'ext4 and Firefox',        why: 'ext4 is in the kernel, but Firefox is a user-space application.' },
        { id: 'bash-tcp',       label: 'bash and TCP/IP stack',   why: 'TCP/IP is in the kernel, but bash is a user-space program.' },
      ],
      hint: 'Think about which components live in `drivers/` or `net/` versus which you launch from a terminal.',
      solution: [
        '`ext4`{e x t four} is a file system compiled into the kernel (under `fs/`).',
        'The TCP/IP stack lives under `net/`.',
        '`bash`{bash} and Firefox are ordinary user-space programs.',
      ],
    },

    // ── 5. Privilege levels ───────────────────────────────────────
    {
      id: 'privilege-levels',
      title: 'Privilege levels: EL0 and EL1',
      scene(s) {
        const el0  = s.rect(100, 80, 760, 180, { fill: FILL.blue, radius: 8, visible: false });
        const el0L = s.text('EL0 — User mode', { x: 480, y: 140, size: 30, color: C.blue, visible: false });
        const el0D = s.text('applications run here', { x: 480, y: 185, size: 18, color: C.muted, visible: false });

        const sep  = s.line(100, 300, 860, 300, { color: C.yellow, dash: true });

        const el1  = s.rect(100, 340, 760, 180, { fill: FILL.red, radius: 8, visible: false });
        const el1L = s.text('EL1 — Kernel mode', { x: 480, y: 400, size: 30, color: C.red, visible: false });
        const el1D = s.text('full hardware access', { x: 480, y: 445, size: 18, color: C.muted, visible: false });

        return { el0, el0L, el0D, sep, el1, el1L, el1D };
      },
      steps: [
        { say: 'On ARM64, the CPU has exception levels. User programs run at E L zero.',
          do: (s, o) => s.all(o.el0.fadeIn(), o.el0L.fadeIn(), o.el0D.fadeIn()) },
        { say: 'A dashed line marks the privilege boundary. Crossing it requires a special instruction.',
          do: (s, o) => o.sep.draw() },
        { say: 'The kernel runs at E L one. It can touch any register and any address.',
          do: (s, o) => s.all(o.el1.fadeIn(), o.el1L.fadeIn(), o.el1D.fadeIn()) },
      ],
    },

    // ── 6. Why isolation ──────────────────────────────────────────
    {
      id: 'why-isolation',
      title: 'Why isolation matters',
      scene(s) {
        const p1    = s.rect(120, 80, 280, 160, { fill: FILL.blue, radius: 8, visible: false });
        const p1L   = s.text('Process A', { x: 260, y: 130, size: 24, color: C.blue, visible: false });
        const p1Mem = s.text('own address space', { x: 260, y: 175, size: 16, color: C.muted, visible: false });

        const p2    = s.rect(560, 80, 280, 160, { fill: FILL.teal, radius: 8, visible: false });
        const p2L   = s.text('Process B', { x: 700, y: 130, size: 24, color: C.teal, visible: false });
        const p2Mem = s.text('own address space', { x: 700, y: 175, size: 16, color: C.muted, visible: false });

        const wall  = s.line(480, 80, 480, 240, { color: C.yellow, dash: true });

        const kern  = s.rect(120, 340, 720, 140, { fill: FILL.red, radius: 8, visible: false });
        const kernL = s.text('Kernel', { x: 480, y: 410, size: 28, color: C.red, visible: false });

        const aDown = s.arrow(260, 240, 300, 340, { color: C.blue });
        const bDown = s.arrow(700, 240, 660, 340, { color: C.teal });

        return { p1, p1L, p1Mem, p2, p2L, p2Mem, wall, kern, kernL, aDown, bDown };
      },
      steps: [
        { say: 'Each process gets its own private address space. Process A cannot see Process B\'s memory.',
          do: (s, o) => s.all(o.p1.fadeIn(), o.p1L.fadeIn(), o.p1Mem.fadeIn(), o.p2.fadeIn(), o.p2L.fadeIn(), o.p2Mem.fadeIn(), o.wall.draw()) },
        { say: 'The kernel sits below both and enforces the boundary.',
          do: (s, o) => s.all(o.kern.fadeIn(), o.kernL.fadeIn()) },
        { say: 'When a process needs a resource, it asks the kernel through a system call. The kernel decides whether to allow it.',
          do: (s, o) => s.all(o.aDown.draw(), o.bDown.draw()) },
      ],
    },

    // ── 7. Workout ────────────────────────────────────────────────
    {
      id: 'workout-layers',
      kind: 'workout',
      title: 'What does the kernel manage?',
    say: 'Work it out.',
      prompt: 'Name three things the kernel manages on behalf of user programs.',
      answer: { type: 'proof' },
      hints: [
        'Think about what a program needs to run: CPU time, storage, communication.',
        'Consider the subdirectories we saw in the Linux source tree.',
      ],
      solution: [
        'Any three of: **memory**, **CPU scheduling**, **file systems / storage**, **networking**, **devices / drivers**, **process creation**, **security / permissions**.',
        'The kernel mediates every interaction between a program and the hardware.',
      ],
      rubric: ['Check your answer against the solution.'],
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
        'It enforces security: only authorised operations cross the privilege boundary.',
      ],
    },
  ],
};
