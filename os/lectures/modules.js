import { C, FILL } from '../../lectern/src/core/stage.js';

/** Vertical center of line n (1-based) of a code block placed with anchor [0, 0] at y = top.
 *  `.lx-code` lines are 1.55 × size tall; empty lines collapse to their 1em min-height. */
const lineMid = (src, size, top, n) => {
  const h = (line) => (line ? 1.55 * size : size);
  const lines = src.split('\n');
  let y = top;
  for (let i = 0; i < n - 1; i++) y += h(lines[i]);
  return y + h(lines[n - 1]) / 2;
};

const SKELETON =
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
MODULE_LICENSE("GPL");`;

const PROC_SRC =
`static int my_show(struct seq_file *m, void *v) {
    seq_printf(m, "Hello from /proc\\n");
    return 0;
}
static int my_open(struct inode *i, struct file *f) {
    return single_open(f, my_show, NULL);
}
static const struct proc_ops my_ops = {
    .proc_open    = my_open,
    .proc_read    = seq_read,
    .proc_lseek   = seq_lseek,
    .proc_release = single_release,
};
proc_create("myfile", 0444, NULL, &my_ops);`;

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
        const kernel = s.rect(120, 100, 720, 340, { fill: FILL.red, color: C.red, radius: 12, visible: false });
        const kLabel = s.text('Monolithic kernel', { x: 480, y: 145, size: 32, color: C.red, visible: false });
        const names = [
          'USB', 'NVMe', 'GPU', 'Bluetooth',
          'Wi-Fi', 'Audio', 'ext4', 'btrfs',
          'Crypto', 'Firewall', 'Virtio', 'I²C',
        ];
        const drivers = names.map((t, i) => s.text(t, {
          x: 240 + (i % 4) * 160, y: 225 + Math.floor(i / 4) * 70, size: 28, color: C.ink, visible: false }));
        const problem = s.text('Everything built in → huge kernel image, slow boot', {
          x: 480, y: 505, size: 28, color: C.yellow, visible: false,
        });
        return { kernel, kLabel, drivers, problem };
      },
      steps: [
        { say: 'Linux is a monolithic kernel: every subsystem runs in one privileged address space.',
          do: (s, o) => s.all(o.kernel.fadeIn(), o.kLabel.fadeIn()) },
        { say: 'That kernel needs a driver for every piece of hardware it might meet, and code for every filesystem.',
          do: (s, o) => s.stagger(o.drivers.map((d) => () => d.fadeIn()), 90) },
        { say: 'Build all of it in, and every machine carries code for hardware it doesn\'t have: a huge kernel image, wasted memory, a slower boot.',
          do: (s, o) => o.problem.fadeIn() },
      ],
    },

    /* ── 2. module-skeleton ── */
    { id: 'module-skeleton', title: 'Minimal kernel module',
      scene(s) {
        const size = 22, top = 62;
        const code = s.code(SKELETON, { lang: 'c', x: 60, y: top, size, anchor: [0, 0], visible: false });
        const y = (n) => lineMid(SKELETON, size, top, n);
        const initHL = s.text('← runs at insmod', {
          x: 580, y: y(4), size: 26, color: C.green, anchor: [0, 0.5], visible: false });
        const exitHL = s.text('← runs at rmmod', {
          x: 580, y: y(9), size: 26, color: C.yellow, anchor: [0, 0.5], visible: false });
        const licHL = s.text('← required; non-GPL taints', {
          x: 580, y: y(15), size: 26, color: C.purple, anchor: [0, 0.5], visible: false });
        return { code, initHL, exitHL, licHL };
      },
      steps: [
        { say: 'Here is the simplest possible kernel module: two functions and three macros.',
          do: (s, o) => o.code.write() },
        { say: '`module_init`{module init} names the function the kernel calls when the module is loaded.',
          do: (s, o) => { o.code.highlightLines([4, 5, 6, 13]); return o.initHL.fadeIn(); } },
        { say: '`module_exit`{module exit} names the cleanup function the kernel calls just before the module is removed.',
          do: (s, o) => { o.code.highlightLines([9, 10, 11, 14]); return o.exitHL.fadeIn(); } },
        { say: '`MODULE_LICENSE`{module license} is required: the build fails without it. A license that isn\'t GPL-compatible still loads, but it taints the kernel and loses access to GPL-only symbols.',
          do: (s, o) => { o.code.highlightLines([15]); return o.licHL.fadeIn(); } },
      ],
    },

    /* ── 3. load-unload ── */
    { id: 'load-unload', title: 'Loading and unloading',
      scene(s) {
        const kernel = s.rect(230, 200, 500, 220, { fill: FILL.red, color: C.red, radius: 12, visible: false });
        const kLabel = s.text('Kernel', { x: 480, y: 240, size: 30, color: C.red, visible: false });
        const mod = s.rect(50, 290, 150, 60, { fill: FILL.blue, color: C.blue, radius: 8, visible: false });
        const modLabel = s.text('hello.ko', { x: 125, y: 320, size: 24, color: C.blue, font: 'mono', visible: false });
        const insCmd = s.text('insmod hello.ko', { x: 480, y: 145, size: 28, color: C.green, font: 'mono', visible: false });
        const rmCmd = s.text('rmmod hello', { x: 480, y: 145, size: 28, color: C.yellow, font: 'mono', visible: false });
        const lsCmd = s.text('lsmod', { x: 480, y: 480, size: 28, color: C.ink, font: 'mono', visible: false });
        const lsNote = s.text('lists loaded modules, read from /proc/modules', { x: 480, y: 525, size: 26, color: C.muted, visible: false });
        return { kernel, kLabel, mod, modLabel, insCmd, rmCmd, lsCmd, lsNote };
      },
      steps: [
        { say: 'Here is the running kernel. The compiled module, `hello.ko`{hello dot k o}, is still just a file on disk.',
          do: (s, o) => s.all(o.kernel.fadeIn(), o.kLabel.fadeIn(), o.mod.fadeIn(), o.modLabel.fadeIn()) },
        { say: '`insmod`{insmod} copies the module into kernel memory, links it against the kernel, and runs its init function.',
          do: async (s, o) => {
            await o.insCmd.fadeIn();
            await s.all(o.mod.shift(355, 0, { duration: 900 }), o.modLabel.shift(355, 0, { duration: 900 }));
          } },
        { say: '`rmmod`{rmmod} runs the exit function and frees the module, as long as nothing is still using it.',
          do: async (s, o) => {
            await s.all(o.insCmd.fadeOut(), o.rmCmd.fadeIn());
            await s.all(o.mod.shift(-355, 0, { duration: 900 }), o.modLabel.shift(-355, 0, { duration: 900 }));
            await s.all(o.mod.fadeOut(), o.modLabel.fadeOut());
          } },
        { say: '`lsmod`{lsmod} lists every module currently loaded, with its size and which modules use it. It reads `/proc/modules`{proc modules}.',
          do: (s, o) => s.all(o.rmCmd.fadeOut(), o.lsCmd.fadeIn(), o.lsNote.fadeIn()) },
      ],
    },

    /* ── 4. try-module ── */
    { id: 'try-module', kind: 'try', title: 'Missing module_exit',
    say: 'Your turn.',
      prompt: 'You build a module that has `module_init` but no `module_exit`. What happens?',
      answer: { type: 'choice', value: 'cant-remove' },
      choices: [
        { id: 'cant-remove', label: 'The module loads, but `rmmod` refuses to remove it', why: 'Right: with an init function and no exit function, the kernel has no safe way to undo the init, so it treats the module as permanent.' },
        { id: 'wont-load', label: 'The module fails to load', why: 'No: loading only needs the init function. `module_exit` matters only at removal time.' },
        { id: 'crash', label: 'The kernel panics when you run `rmmod`', why: 'No: the kernel checks for an exit function before unloading and refuses with an error; nothing crashes.' },
      ],
      hint: 'Think about what `rmmod` asks the kernel to run.',
      solution: [
        'Loading only calls the init function, so `insmod` succeeds.',
        'Removal has to call the exit function to undo what init set up. With none, the kernel marks the module **permanent**: `lsmod` shows `[permanent]`, and `rmmod` fails with "Device or resource busy" (`EBUSY`). Only a kernel built with `CONFIG_MODULE_FORCE_UNLOAD` lets `rmmod -f` force it out. Otherwise it stays until reboot.',
      ],
    },

    /* ── 5. exported-symbols ── */
    { id: 'exported-symbols', title: 'Exported symbols',
      scene(s) {
        const kernel = s.rect(180, 50, 600, 180, { fill: FILL.red, color: C.red, radius: 12, visible: false });
        const kLabel = s.text('Kernel core', { x: 480, y: 95, size: 30, color: C.red, visible: false });
        const syms = [
          s.text('kfree', { x: 290, y: 170, size: 26, color: C.purple, font: 'mono', visible: false }),
          s.text('msleep', { x: 440, y: 170, size: 26, color: C.purple, font: 'mono', visible: false }),
          s.text('proc_create', { x: 630, y: 170, size: 26, color: C.purple, font: 'mono', visible: false }),
        ];
        const modA = s.rect(130, 310, 220, 70, { fill: FILL.blue, color: C.blue, radius: 8, visible: false });
        const modAL = s.text('Module A', { x: 240, y: 345, size: 28, color: C.blue, visible: false });
        const modB = s.rect(610, 310, 220, 70, { fill: FILL.teal, color: C.teal, radius: 8, visible: false });
        const modBL = s.text('Module B', { x: 720, y: 345, size: 28, color: C.teal, visible: false });
        const arr1 = s.arrow(260, 308, 380, 236, { color: C.blue, visible: false });
        const arr2 = s.arrow(700, 308, 580, 236, { color: C.teal, visible: false });
        const exp1 = s.code('EXPORT_SYMBOL(kfree);                /* any module */',
          { lang: 'c', x: 105, y: 450, size: 24, anchor: [0, 0.5], visible: false });
        const exp2 = s.code('EXPORT_SYMBOL_GPL(register_kprobe);  /* GPL only */',
          { lang: 'c', x: 105, y: 505, size: 24, anchor: [0, 0.5], visible: false });
        return { kernel, kLabel, syms, modA, modAL, modB, modBL, arr1, arr2, exp1, exp2 };
      },
      steps: [
        { say: 'Inside the kernel core sit functions a module may call, like `kfree`{k free}, `msleep`{m sleep} and `proc_create`{proc create}.',
          do: async (s, o) => {
            await s.all(o.kernel.fadeIn(), o.kLabel.fadeIn());
            await s.stagger(o.syms.map((m) => () => m.fadeIn()), 250);
          } },
        { say: 'When a module loads, the kernel resolves every function it calls against this table of exported symbols. One missing symbol, and the load fails.',
          do: (s, o) => s.all(o.modA.fadeIn(), o.modAL.fadeIn(), o.modB.fadeIn(), o.modBL.fadeIn(), o.arr1.draw(), o.arr2.draw()) },
        { say: '`EXPORT_SYMBOL`{export symbol} in the kernel source is what puts a function in that table, for any module to use.',
          do: (s, o) => o.exp1.write() },
        { say: '`EXPORT_SYMBOL_GPL`{export symbol GPL} exports to GPL-compatible modules only. A proprietary module can\'t link against `register_kprobe`{register k probe}.',
          do: (s, o) => o.exp2.write() },
      ],
    },

    /* ── 6. proc-interface ── */
    { id: 'proc-interface', title: 'The /proc filesystem',
      scene(s) {
        const root = s.text('/proc', { x: 480, y: 70, size: 34, color: C.green, font: 'mono', visible: false });
        const entries = [
          { label: 'cpuinfo', x: 160 },
          { label: 'meminfo', x: 320 },
          { label: 'self/', x: 480 },
          { label: 'modules', x: 640 },
          { label: '1/', x: 800 },
        ];
        const nodes = entries.map((e) =>
          s.text(e.label, { x: e.x, y: 180, size: 26, color: C.blue, font: 'mono', visible: false }));
        const arrows = entries.map((e) =>
          s.arrow(480, 94, e.x, 160, { color: C.muted, visible: false }));
        const selfKids = [
          { label: 'maps', x: 370 },
          { label: 'status', x: 480 },
          { label: 'fd/', x: 590 },
        ];
        const selfNodes = selfKids.map((e) =>
          s.text(e.label, { x: e.x, y: 305, size: 26, color: C.teal, font: 'mono', visible: false }));
        const selfArrows = selfKids.map((e) =>
          s.arrow(480, 200, e.x, 284, { color: C.muted, visible: false }));
        const note = s.text('No disk behind these files: each read runs kernel code',
          { x: 480, y: 430, size: 28, color: C.yellow, visible: false });
        return { root, nodes, arrows, selfNodes, selfArrows, note };
      },
      steps: [
        { say: '`/proc`{proc} is a virtual filesystem that exposes kernel and process data as files.',
          do: (s, o) => o.root.fadeIn() },
        { say: 'At the top sit `cpuinfo`{cpu info}, `meminfo`{mem info}, `modules`, and one numbered directory per process, like `1`{one} for init.',
          do: (s, o) => s.all(...o.nodes.map((n) => n.fadeIn()), ...o.arrows.map((a) => a.draw())) },
        { say: '`/proc/self`{proc self} is a symlink to the directory of whichever process opens it. Inside are its memory `maps`, its `status`, its open file descriptors, and more.',
          do: (s, o) => s.all(...o.selfNodes.map((n) => n.fadeIn()), ...o.selfArrows.map((a) => a.draw())) },
        { say: 'None of these files live on disk. Each read calls a kernel function that generates the content on the fly.',
          do: (s, o) => o.note.fadeIn() },
      ],
    },

    /* ── 7. blanks-module ── */
    { id: 'blanks-module', kind: 'blanks', title: 'Module commands',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks for kernel module management.',
      lines: [
        ['\\text{To load a module from a .ko file, run }', { id: 'b1', answer: { type: 'text', accept: ['insmod'] }, width: 5, hint: 'It inserts a module.' }, '.'],
        ['\\text{To list all loaded modules, run }', { id: 'b2', answer: { type: 'text', accept: ['lsmod'] }, width: 5, hint: 'Like ls, for modules.' }, '.'],
        ['\\text{The macro }', { id: 'b3', answer: { type: 'text', accept: ['module\\_init', 'module_init'] }, width: 7, hint: 'Its partner at removal time is module_exit.' }, '\\text{ registers the init function.}'],
      ],
      solution: [
        '`insmod` loads a compiled `.ko` file into the running kernel and runs its init function.',
        '`lsmod` reads `/proc/modules` and prints it as a table.',
        '`module_init` tells the kernel which function to call at load time.',
      ],
    },

    /* ── 8. sysfs-kobjects ── */
    { id: 'sysfs-kobjects', title: '/sys and kobjects',
      scene(s) {
        const root = s.text('/sys', { x: 480, y: 70, size: 34, color: C.purple, font: 'mono', visible: false });
        const dirs = [
          { label: 'bus/', x: 170 },
          { label: 'class/', x: 330 },
          { label: 'devices/', x: 490 },
          { label: 'module/', x: 650 },
          { label: 'kernel/', x: 805 },
        ];
        const nodes = dirs.map((d) =>
          s.text(d.label, { x: d.x, y: 180, size: 26, color: C.orange, font: 'mono', visible: false }));
        const arrows = dirs.map((d) =>
          s.arrow(480, 94, d.x, 160, { color: C.muted, visible: false }));
        const note1 = s.text('Each directory = one kobject in the kernel', {
          x: 480, y: 275, size: 28, color: C.ink, visible: false });
        const note2 = s.text('Each file = one attribute, one value', {
          x: 480, y: 330, size: 28, color: C.ink, visible: false });
        const example = s.code('$ cat /sys/module/hello/refcnt\n0', {
          lang: 'sh', x: 480, y: 450, size: 26, anchor: [0.5, 0.5], visible: false });
        return { root, nodes, arrows, note1, note2, example };
      },
      steps: [
        { say: '`/sys`{sys} is a second virtual filesystem, sysfs. It mirrors the kernel\'s object model: buses, device classes, devices, modules.',
          do: (s, o) => s.all(o.root.fadeIn(), ...o.nodes.map((n) => n.fadeIn()), ...o.arrows.map((a) => a.draw())) },
        { say: 'Every directory is a kobject inside the kernel. And unlike the free-form text files in `/proc`{proc}, every sysfs file holds exactly one value.',
          do: (s, o) => s.all(o.note1.fadeIn(), o.note2.fadeIn({ delay: 400 })) },
        { say: 'So a loaded module\'s reference count is one small file. Zero means nothing is using `hello`{hello}, and `rmmod`{rmmod} may remove it.',
          do: (s, o) => o.example.write() },
      ],
    },

    /* ── 9. proc-module ── */
    { id: 'proc-module', title: 'Creating a /proc entry',
      scene(s) {
        const size = 22, top = 61;
        const code = s.code(PROC_SRC, { lang: 'c', x: 60, y: top, size, anchor: [0, 0], visible: false });
        const y = (n) => lineMid(PROC_SRC, size, top, n);
        const noteCreate = s.text('← in init', {
          x: 772, y: y(14), size: 26, color: C.green, anchor: [0, 0.5], visible: false });
        const noteCallback = s.text('← each read runs my_show', {
          x: 470, y: y(10), size: 26, color: C.yellow, anchor: [0, 0.5], visible: false });
        return { code, noteCreate, noteCallback };
      },
      steps: [
        { say: 'Here is how a module adds its own file under `/proc`{proc}: a show function, an open function, a table of file operations, and one call to `proc_create`{proc create}.',
          do: (s, o) => o.code.write() },
        { say: '`proc_create`{proc create} makes `/proc/myfile`{proc my file}, read-only, wired to `my_ops`{my ops}. Call it from your init function, and remove the file with `proc_remove`{proc remove} in exit.',
          do: (s, o) => { o.code.highlightLines([14]); return o.noteCreate.fadeIn(); } },
        { say: 'When a program reads the file, the kernel follows `my_ops`{my ops}: `seq_read`{seq read} calls your `my_show`{my show}, and `seq_printf`{seq printf} writes the text the reader gets.',
          do: (s, o) => { o.code.highlightLines([1, 2]); return o.noteCallback.fadeIn(); } },
      ],
    },

    /* ── 10. workout-proc ── */
    { id: 'workout-proc', kind: 'workout', title: 'Read /proc/self/maps',
    say: 'Work it out.',
      prompt: 'Run `cat /proc/self/maps` in a terminal. Find the line for the **stack**. What address range does it occupy, and how can you tell it is the stack?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Look for the line that ends with `[stack]`.',
        'The address range is the two hex numbers joined by a dash at the start of that line.',
      ],
      solution: [
        '`/proc/self` is the process doing the reading, so you are looking at `cat`\'s own memory map. One line ends with `[stack]`, for example:',
        '```\n7fffd2a8c000-7fffd2ab0000 rw-p 00000000 00:00 0    [stack]\n```',
        'The range is start–end (end exclusive); your numbers differ on every run because ASLR moves the stack. It sits near the top of the user address space, above the heap and the shared libraries.',
        'Two things identify it: the kernel labels the main thread\'s stack `[stack]`, and its permissions `rw-p` say readable, writable, not executable, private. It has no file behind it (inode `0`): it is anonymous memory.',
      ],
      rubric: [
        'Gives the range as the two hex addresses at the start of the `[stack]` line.',
        'Identifies it by the `[stack]` label.',
        'Reads `rw-p`: readable, writable, not executable, private.',
      ],
    },

    /* ── 11. explain-modules ── */
    { id: 'explain-modules', kind: 'explain', title: 'Module tradeoffs',
    say: 'Explain it back.',
      prompt: 'Why does Linux use loadable modules instead of compiling everything into the kernel, or using a microkernel?',
      points: [
        'Modules keep the base kernel image small: only the drivers for hardware that is actually present get loaded, saving memory and boot time.',
        'Modules load and unload at runtime, so drivers and features can be added without rebuilding the kernel or rebooting.',
        'Unlike microkernel servers, modules run in kernel space and call kernel functions directly, with no message-passing overhead.',
        'The tradeoff: there is no isolation between a module and the core kernel, so a buggy module can crash or corrupt the whole system.',
      ],
    },
  ],
};
