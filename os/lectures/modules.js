import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'modules',
  title: 'Kernel modules and /proc',
  goals: [
    'Understand loadable kernel modules and why they exist',
    'Write a minimal module with init, exit, and MODULE_LICENSE',
    'Navigate /proc and sysfs to inspect kernel state',
    'Use lsmod, insmod, and rmmod to manage modules at runtime',
  ],
  beats: [
    /* ── 1. why-modules ── */
    { id: 'why-modules', title: 'Why loadable modules?',
      scene(s) {
        const kernel = s.rect(230, 180, 500, 280, { fill: FILL.red, radius: 12 });
        const kLabel = s.text('Monolithic Kernel', { x: 480, y: 210, size: 28, color: C.red });
        const drivers = [
          s.text('USB', { x: 280, y: 280, size: 20, color: C.muted, visible: false }),
          s.text('NVMe', { x: 380, y: 280, size: 20, color: C.muted, visible: false }),
          s.text('GPU', { x: 460, y: 280, size: 20, color: C.muted, visible: false }),
          s.text('Bluetooth', { x: 550, y: 280, size: 20, color: C.muted, visible: false }),
          s.text('WiFi', { x: 660, y: 280, size: 20, color: C.muted, visible: false }),
          s.text('Audio', { x: 280, y: 340, size: 20, color: C.muted, visible: false }),
          s.text('FS: ext4', { x: 380, y: 340, size: 20, color: C.muted, visible: false }),
          s.text('FS: btrfs', { x: 490, y: 340, size: 20, color: C.muted, visible: false }),
          s.text('Crypto', { x: 600, y: 340, size: 20, color: C.muted, visible: false }),
          s.text('Firewall', { x: 350, y: 400, size: 20, color: C.muted, visible: false }),
          s.text('Virtio', { x: 480, y: 400, size: 20, color: C.muted, visible: false }),
          s.text('I²C', { x: 590, y: 400, size: 20, color: C.muted, visible: false }),
        ];
        const problem = s.text('Every driver compiled in → huge binary, slow boot', {
          x: 480, y: 530, size: 22, color: C.yellow, visible: false,
        });
        return { kernel, kLabel, drivers, problem };
      },
      steps: [
        { say: 'Linux is a monolithic kernel — all subsystems share one address space.',
          do: (s, o) => s.all(o.kernel.fadeIn(), o.kLabel.fadeIn()) },
        { say: 'It needs drivers for every piece of hardware and every filesystem.',
          do: (s, o) => s.all(...o.drivers.map(d => d.fadeIn())) },
        { say: 'Compiling everything in produces a huge binary and a slow boot. We need a better approach.',
          do: (s, o) => o.problem.fadeIn() },
      ],
    },

    /* ── 2. module-skeleton ── */
    { id: 'module-skeleton', title: 'Minimal kernel module',
      scene(s) {
        const code = s.code(
`#include <linux/module.h>
#include <linux/init.h>

static int __init hello_init(void) {
    pr_info("hello loaded\\n");
    return 0;
}

static void __exit hello_exit(void) {
    pr_info("hello removed\\n");
}

module_init(hello_init);
module_exit(hello_exit);
MODULE_LICENSE("GPL");`,
          { lang: 'c', x: 480, y: 300, size: 18, anchor: [0.5, 0.5], visible: false });
        const initHL = s.text('← entry point on insmod', {
          x: 760, y: 195, size: 18, color: C.green, visible: false });
        const exitHL = s.text('← cleanup on rmmod', {
          x: 760, y: 315, size: 18, color: C.yellow, visible: false });
        const licHL = s.text('← required or kernel taints', {
          x: 760, y: 420, size: 18, color: C.purple, visible: false });
        return { code, initHL, exitHL, licHL };
      },
      steps: [
        { say: 'Here is the simplest possible kernel module.',
          do: (s, o) => o.code.write() },
        { say: '`module_init`{module init} registers the function the kernel calls when the module is loaded.',
          do: (s, o) => { o.code.highlightLines([4, 5, 6, 13]); return o.initHL.fadeIn(); } },
        { say: '`module_exit`{module exit} registers the cleanup function called on removal.',
          do: (s, o) => { o.code.highlightLines([9, 10, 14]); return o.exitHL.fadeIn(); } },
        { say: '`MODULE_LICENSE`{module license} is mandatory. Without it, the kernel marks itself tainted and some symbols become unavailable.',
          do: (s, o) => { o.code.highlightLines([15]); return o.licHL.fadeIn(); } },
      ],
    },

    /* ── 3. load-unload ── */
    { id: 'load-unload', title: 'Loading and unloading',
      scene(s) {
        const kernel = s.rect(230, 220, 500, 200, { fill: FILL.red, radius: 12 });
        const kLabel = s.text('Kernel', { x: 480, y: 250, size: 28, color: C.red });
        const mod = s.rect(60, 310, 140, 50, { fill: FILL.blue, radius: 8, visible: false });
        const modLabel = s.text('hello.ko', { x: 130, y: 335, size: 18, color: C.blue, visible: false });
        const insCmd = s.text('insmod hello.ko', { x: 480, y: 170, size: 22, color: C.green, font: 'mono', visible: false });
        const rmCmd = s.text('rmmod hello', { x: 480, y: 170, size: 22, color: C.yellow, font: 'mono', visible: false });
        const lsCmd = s.text('lsmod — list loaded modules', { x: 480, y: 500, size: 20, color: C.muted, visible: false });
        return { kernel, kLabel, mod, modLabel, insCmd, rmCmd, lsCmd };
      },
      steps: [
        { say: 'The kernel is running.',
          do: (s, o) => s.all(o.kernel.fadeIn(), o.kLabel.fadeIn()) },
        { say: '`insmod`{insmod} loads a compiled module file into kernel memory.',
          do: async (s, o) => { await s.all(o.mod.fadeIn(), o.modLabel.fadeIn(), o.insCmd.fadeIn()); await s.all(o.mod.moveTo(350, 310), o.modLabel.moveTo(420, 335)); } },
        { say: '`rmmod`{rmmod} calls the exit function and removes the module.',
          do: async (s, o) => { await s.all(o.insCmd.fadeOut(), o.rmCmd.fadeIn()); await s.all(o.mod.moveTo(60, 310), o.modLabel.moveTo(130, 335)); await s.all(o.mod.fadeOut(), o.modLabel.fadeOut()); } },
        { say: '`lsmod`{lsmod} lists every module currently loaded, with its size and dependents.',
          do: (s, o) => s.all(o.rmCmd.fadeOut(), o.lsCmd.fadeIn()) },
      ],
    },

    /* ── 4. try-module ── */
    { id: 'try-module', kind: 'try', title: 'Missing module_exit',
    say: 'Your turn.',
      prompt: 'You compile a module that has `module_init`{module init} but no `module_exit`{module exit}. What happens?',
      answer: { type: 'choice', value: 'cant-remove' },
      choices: [
        { id: 'cant-remove', label: 'The module loads but cannot be removed with rmmod', why: 'Correct — the kernel has no exit function to call, so it refuses removal.' },
        { id: 'wont-load', label: 'The module fails to load', why: 'No — module_exit is optional for loading; the module loads fine.' },
        { id: 'crash', label: 'The kernel panics', why: 'No — the kernel simply marks the module as permanent; no crash occurs.' },
      ],
      hint: 'Think about what rmmod needs to call.',
      solution: ['Without `module_exit`{module exit}, the kernel marks the module **permanent**. `rmmod`{rmmod} refuses to unload it because there is no cleanup path.'],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 5. exported-symbols ── */
    { id: 'exported-symbols', title: 'Exported symbols',
      scene(s) {
        const kernel = s.rect(280, 60, 400, 180, { fill: FILL.red, radius: 12 });
        const kLabel = s.text('Kernel core', { x: 480, y: 90, size: 24, color: C.red });
        const sym1 = s.text('printk', { x: 360, y: 150, size: 18, color: C.purple, font: 'mono', visible: false });
        const sym2 = s.text('kmalloc', { x: 480, y: 150, size: 18, color: C.purple, font: 'mono', visible: false });
        const sym3 = s.text('register_chrdev', { x: 620, y: 150, size: 18, color: C.purple, font: 'mono', visible: false });
        const modA = s.rect(140, 350, 200, 80, { fill: FILL.blue, radius: 8, visible: false });
        const modAL = s.text('Module A', { x: 240, y: 375, size: 20, color: C.blue, visible: false });
        const modB = s.rect(620, 350, 200, 80, { fill: FILL.teal, radius: 8, visible: false });
        const modBL = s.text('Module B', { x: 720, y: 375, size: 20, color: C.teal, visible: false });
        const arr1 = s.arrow(240, 350, 400, 240, { color: C.blue, visible: false });
        const arr2 = s.arrow(720, 350, 560, 240, { color: C.teal, visible: false });
        const expNote = s.text('EXPORT_SYMBOL(fn) makes fn available to modules', {
          x: 480, y: 510, size: 20, color: C.muted, visible: false });
        return { kernel, kLabel, sym1, sym2, sym3, modA, modAL, modB, modBL, arr1, arr2, expNote };
      },
      steps: [
        { say: 'The kernel core exports symbols that modules can call.',
          do: (s, o) => s.all(o.kernel.fadeIn(), o.kLabel.fadeIn(), o.sym1.fadeIn(), o.sym2.fadeIn(), o.sym3.fadeIn()) },
        { say: 'Loaded modules link against these exported symbols at load time.',
          do: (s, o) => s.all(o.modA.fadeIn(), o.modAL.fadeIn(), o.modB.fadeIn(), o.modBL.fadeIn(), o.arr1.fadeIn(), o.arr2.fadeIn()) },
        { say: '`EXPORT_SYMBOL`{export symbol} in kernel code is what makes a function visible to modules.',
          do: (s, o) => o.expNote.fadeIn() },
      ],
    },

    /* ── 6. proc-interface ── */
    { id: 'proc-interface', title: 'The /proc filesystem',
      scene(s) {
        const root = s.text('/proc', { x: 480, y: 60, size: 28, color: C.green, font: 'mono' });
        const entries = [
          { label: 'cpuinfo', x: 160, y: 160 },
          { label: 'meminfo', x: 320, y: 160 },
          { label: 'self/', x: 480, y: 160 },
          { label: 'modules', x: 640, y: 160 },
          { label: '1/', x: 800, y: 160 },
        ];
        const nodes = entries.map(e =>
          s.text(e.label, { x: e.x, y: e.y, size: 20, color: C.blue, font: 'mono', visible: false }));
        const arrows = entries.map(e =>
          s.arrow(480, 85, e.x, e.y - 15, { color: C.muted, visible: false }));
        const selfKids = [
          { label: 'maps', x: 380, y: 270 },
          { label: 'status', x: 480, y: 270 },
          { label: 'fd/', x: 580, y: 270 },
        ];
        const selfNodes = selfKids.map(e =>
          s.text(e.label, { x: e.x, y: e.y, size: 18, color: C.teal, font: 'mono', visible: false }));
        const selfArrows = selfKids.map(e =>
          s.arrow(480, 185, e.x, e.y - 15, { color: C.muted, visible: false }));
        const note = s.text('Virtual filesystem — files backed by kernel callbacks, not disk',
          { x: 480, y: 380, size: 20, color: C.yellow, visible: false });
        return { root, nodes, arrows, selfNodes, selfArrows, note };
      },
      steps: [
        { say: '`/proc`{proc} is a virtual filesystem that exposes kernel and process data.',
          do: (s, o) => o.root.fadeIn() },
        { say: 'Top-level entries include `cpuinfo`{cpu info}, `meminfo`{mem info}, `modules`, and per-process directories.',
          do: (s, o) => s.all(...o.nodes.map(n => n.fadeIn()), ...o.arrows.map(a => a.fadeIn())) },
        { say: '`/proc/self`{proc self} is a symlink to the calling process. Inside you find `maps`, `status`, open file descriptors, and more.',
          do: (s, o) => s.all(...o.selfNodes.map(n => n.fadeIn()), ...o.selfArrows.map(a => a.fadeIn())) },
        { say: 'None of these files live on disk — each read triggers a kernel callback that generates the content on the fly.',
          do: (s, o) => o.note.fadeIn() },
      ],
    },

    /* ── 7. blanks-module ── */
    { id: 'blanks-module', kind: 'blanks', title: 'Module commands',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks for kernel module management.',
      lines: [
      ["To load a module from a .ko file, run ", { id: "b1", answer: { type: "text", value: "insmod", accept: ["insmod"] }, width: 4 }, "."],
      ["To list all loaded modules, run ", { id: "b2", answer: { type: "text", value: "lsmod", accept: ["lsmod"] }, width: 4 }, "."],
      ["The macro ", { id: "b3", answer: { type: "text", value: "module_init", accept: ["module_init"] }, width: 6 }, " registers the init function."],
    ],
      solution: [
        '`insmod`{insmod} loads a compiled `.ko` file into the running kernel.',
        '`lsmod`{lsmod} reads `/proc/modules` and prints a formatted table.',
        '`module_init`{module init} tells the kernel which function to call at load time.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 8. sysfs-kobjects ── */
    { id: 'sysfs-kobjects', title: '/sys and kobjects',
      scene(s) {
        const root = s.text('/sys', { x: 480, y: 60, size: 28, color: C.purple, font: 'mono' });
        const dirs = [
          { label: 'bus/', x: 180, y: 160 },
          { label: 'class/', x: 340, y: 160 },
          { label: 'devices/', x: 500, y: 160 },
          { label: 'module/', x: 660, y: 160 },
          { label: 'kernel/', x: 810, y: 160 },
        ];
        const nodes = dirs.map(d =>
          s.text(d.label, { x: d.x, y: d.y, size: 20, color: C.orange, font: 'mono', visible: false }));
        const arrows = dirs.map(d =>
          s.arrow(480, 85, d.x, d.y - 15, { color: C.muted, visible: false }));
        const note1 = s.text('Each directory = a kobject in the kernel', {
          x: 480, y: 280, size: 20, color: C.muted, visible: false });
        const note2 = s.text('Each file = one attribute (read or write a single value)', {
          x: 480, y: 330, size: 20, color: C.muted, visible: false });
        const example = s.code('cat /sys/module/hello/refcnt\n0', {
          lang: 'sh', x: 480, y: 450, size: 20, anchor: [0.5, 0.5], visible: false });
        return { root, nodes, arrows, note1, note2, example };
      },
      steps: [
        { say: '`/sys`{sys} is a second virtual filesystem — sysfs — that mirrors the kernel object model.',
          do: (s, o) => s.all(o.root.fadeIn(), ...o.nodes.map(n => n.fadeIn()), ...o.arrows.map(a => a.fadeIn())) },
        { say: 'Every directory corresponds to a kobject inside the kernel. Every file exposes exactly one attribute.',
          do: (s, o) => s.all(o.note1.fadeIn(), o.note2.fadeIn()) },
        { say: 'For example, you can read a loaded module\'s reference count straight from sysfs.',
          do: (s, o) => o.example.write() },
      ],
    },

    /* ── 9. proc-module ── */
    { id: 'proc-module', title: 'Creating a /proc entry',
      scene(s) {
        const code = s.code(
`#include <linux/proc_fs.h>
#include <linux/seq_file.h>

static int my_show(struct seq_file *m, void *v) {
    seq_printf(m, "Hello from /proc\\n");
    return 0;
}

static int my_open(struct inode *i, struct file *f) {
    return single_open(f, my_show, NULL);
}

static const struct proc_ops my_ops = {
    .proc_open  = my_open,
    .proc_read  = seq_read,
    .proc_lseek = seq_lseek,
    .proc_release = single_release,
};

proc_create("myfile", 0444, NULL, &my_ops);`,
          { lang: 'c', x: 480, y: 300, size: 16, anchor: [0.5, 0.5], visible: false });
        const noteCreate = s.text('Called in module_init', {
          x: 140, y: 530, size: 18, color: C.green, visible: false });
        const noteCallback = s.text('Kernel calls my_show on each read', {
          x: 480, y: 60, size: 20, color: C.yellow, visible: false });
        return { code, noteCreate, noteCallback };
      },
      steps: [
        { say: 'To add your own file under `/proc`{proc}, you use `proc_create`{proc create}.',
          do: (s, o) => o.code.write() },
        { say: '`proc_create`{proc create} registers the file. You call it inside `module_init`{module init}.',
          do: (s, o) => { o.code.highlightLines([20]); return o.noteCreate.fadeIn(); } },
        { say: 'When userspace reads the file, the kernel invokes your `proc_ops`{proc ops} callbacks — here, `my_show`{my show} produces the content via `seq_printf`{seq printf}.',
          do: (s, o) => { o.code.highlightLines([4, 5, 13, 14]); return o.noteCallback.fadeIn(); } },
      ],
    },

    /* ── 10. workout-proc ── */
    { id: 'workout-proc', kind: 'workout', title: 'Read /proc/self/maps',
    say: 'Work it out.',
      prompt: 'Run `cat /proc/self/maps` in a terminal. Find the line for the **stack** segment. What address range does it occupy, and how can you tell it is the stack?',
      answer: { type: 'proof' },
      hints: [
        'Look for the line ending with `[stack]`.',
        'The address range is the two hex values separated by a dash at the start of that line.',
      ],
      solution: [
        'One line ends with `[stack]`. Its format is:',
        '```\n7ffc1234000-7ffc1255000 rw-p ... [stack]\n```',
        'The `rw-p` permissions mean readable, writable, not executable, private. The `[stack]` label is added by the kernel for the main thread\'s stack.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 11. explain-modules ── */
    { id: 'explain-modules', kind: 'explain', title: 'Module tradeoffs',
    say: 'Explain it back.',
      prompt: 'Why does Linux use loadable modules instead of compiling everything into the kernel, or using a microkernel?',
      points: [
        'Loadable modules keep the base kernel small — only code for booted hardware runs, saving memory and boot time.',
        'Modules can be loaded and unloaded at runtime, so drivers and features can be added without rebooting.',
        'Unlike a microkernel, modules still run in kernel space — no message-passing overhead for driver calls.',
        'The tradeoff: a buggy module can crash the whole kernel, since there is no hardware isolation between modules and core code.',
      ],
    },
  ],
};
