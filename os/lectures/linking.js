import { C, FILL } from '../../lectern/src/core/stage.js';

/** A labelled row: a rounded box, its name on the left and a detail on the right (both vertically centered). */
function row(s, { x, y, w, h = 64, color, fill = color, name, detail, mono = false, nameSize = 26, visible = false }) {
  const box = s.rect(x, y, w, h, { fill: FILL[fill], radius: 8, visible });
  const label = s.text(name, { x: x + 20, y: y + h / 2, size: nameSize, color: C[color], font: mono ? 'mono' : 'sans', anchor: [0, 0.5], visible });
  const info = detail === undefined ? null
    : s.text(detail, { x: x + w - 20, y: y + h / 2, size: 24, color: C.muted, anchor: [1, 0.5], visible });
  const fade = (to) => [box.fadeIn({ to }), label.fadeIn({ to }), info?.fadeIn({ to })];
  return { box, label, info, show: () => fade(1), all: [box, label, info].filter(Boolean) };
}

export default {
  id: 'linking',
  title: 'Program execution and linking',
  goals: [
    'Understand the ELF binary format: header, program headers, section headers',
    'Compare static and dynamic linking tradeoffs',
    'Trace the exec path from execve to _start',
    'Use readelf, ldd, and pmap to inspect running binaries',
  ],
  beats: [
    /* ── 1. elf-overview ── */
    { id: 'elf-overview', title: 'The ELF format',
      scene(s) {
        const file = s.rect(100, 40, 760, 520, { fill: FILL.blue, radius: 12 });
        const fileLabel = s.text('ELF file', { x: 480, y: 72, size: 28, color: C.blue });
        const hdr = row(s, { x: 130, y: 100, w: 700, color: 'purple', name: 'ELF Header', detail: 'magic, arch, entry point, table offsets' });
        const phdr = row(s, { x: 130, y: 180, w: 700, color: 'green', name: 'Program Headers', detail: 'how the kernel maps segments' });
        const body = row(s, { x: 130, y: 260, w: 700, color: 'muted', fill: 'ink', name: 'Section contents', detail: '.text  .rodata  .data  …' });
        const shdr = row(s, { x: 130, y: 340, w: 700, color: 'yellow', name: 'Section Headers', detail: 'for the linker: symbols, relocations' });
        const summary = s.text('The kernel needs only the program headers', { x: 480, y: 450, size: 26, color: C.green, visible: false });
        const stripNote = s.text('`strip` deletes symbols and debug info; the program still runs', {
          x: 480, y: 505, size: 24, color: C.muted, visible: false,
        });
        return { file, fileLabel, hdr, phdr, body, shdr, summary, stripNote };
      },
      steps: [
        { say: 'Every Linux executable and shared library is an E-L-F file: Executable and Linkable Format.',
          do: (s, o) => s.all(o.file.fadeIn(), o.fileLabel.fadeIn()) },
        { say: 'At the very start sits the ELF header. It holds the magic bytes, the architecture, the entry point address, and the offsets of the two header tables.',
          do: (s, o) => s.all(o.hdr.show()) },
        { say: 'Program headers describe segments: which byte ranges of the file the kernel maps into memory at load time, and with what permissions. The section contents themselves, the code and data, follow.',
          do: (s, o) => s.all(o.phdr.show(), o.body.show()) },
        { say: 'Section headers, usually at the end of the file, describe sections: the finer units the linker uses to combine object files, resolve symbols, and keep debug info.',
          do: (s, o) => s.all(o.shdr.show()) },
        { say: 'So which table does the kernel read? Only the program headers. That\'s why `strip`{strip} can delete the symbol table and debug info and the program still runs.',
          do: (s, o) => s.all(o.shdr.all.map((m) => m.animate({ opacity: 0.4 })), o.summary.fadeIn(), o.stripNote.fadeIn({ delay: 400 })) },
      ],
    },

    /* ── 2. segments ── */
    { id: 'segments', title: 'Segments and sections',
      scene(s) {
        const text = row(s, { x: 140, y: 60, w: 460, color: 'blue', name: '.text', detail: 'machine code', mono: true });
        const rodata = row(s, { x: 140, y: 140, w: 460, color: 'green', name: '.rodata', detail: 'string literals, constants', mono: true });
        const data = row(s, { x: 140, y: 260, w: 460, color: 'yellow', name: '.data', detail: 'initialized globals', mono: true });
        const bss = row(s, { x: 140, y: 340, w: 460, color: 'orange', name: '.bss', detail: 'zero-filled globals', mono: true });
        const bssNote = s.text('The file stores only the size of `.bss`; the kernel zero-fills it', {
          x: 480, y: 465, size: 24, color: C.orange, visible: false,
        });
        const segRX = s.rect(120, 45, 500, 174, { color: C.muted, dash: true, radius: 12, visible: false });
        const segRW = s.rect(120, 245, 500, 174, { color: C.muted, dash: true, radius: 12, visible: false });
        const arrowRX = s.arrow(630, 132, 690, 132, { color: C.muted, visible: false });
        const arrowRW = s.arrow(630, 332, 690, 332, { color: C.muted, visible: false });
        const loadRX = s.text('LOAD  R E', { x: 700, y: 115, size: 26, font: 'mono', anchor: [0, 0.5], visible: false });
        const loadRXp = s.text('read + execute', { x: 700, y: 152, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const loadRW = s.text('LOAD  RW', { x: 700, y: 315, size: 26, font: 'mono', anchor: [0, 0.5], visible: false });
        const loadRWp = s.text('read + write', { x: 700, y: 352, size: 24, color: C.muted, anchor: [0, 0.5], visible: false });
        const x86Note = s.text('On x86-64, `.rodata` gets its own read-only segment', {
          x: 480, y: 515, size: 24, color: C.muted, visible: false,
        });
        return { text, rodata, data, bss, bssNote, segRX, segRW, arrowRX, arrowRW, loadRX, loadRXp, loadRW, loadRWp, x86Note };
      },
      steps: [
        { say: 'Inside the file, bytes are grouped into named sections. `.text`{dot text} holds machine code: the instructions the CPU fetches and runs.',
          do: (s, o) => s.all(o.text.show()) },
        { say: '`.rodata`{dot ro-data} holds read-only data: string literals and constants. The program reads them but never writes them.',
          do: (s, o) => s.all(o.rodata.show()) },
        { say: '`.data`{dot data} holds initialized globals, like `int count = 42`{int count equals 42}. Their starting values are stored in the file, and the program can change them.',
          do: (s, o) => s.all(o.data.show()) },
        { say: '`.bss`{dot B-S-S} holds globals that start at zero. The file records only its size, and at load time the kernel hands the program zero-filled memory.',
          do: (s, o) => s.all(o.bss.show(), o.bssNote.fadeIn()) },
        { say: 'The linker packs sections into segments by permission. On AArch64, `.text`{dot text} and `.rodata`{dot ro-data} share one read-execute LOAD segment, and `.data`{dot data} and `.bss`{dot B-S-S} share one read-write segment.',
          do: (s, o) => s.all(
            o.segRX.fadeIn(), o.arrowRX.fadeIn(), o.loadRX.fadeIn(), o.loadRXp.fadeIn(),
            o.segRW.fadeIn({ delay: 500 }), o.arrowRW.fadeIn({ delay: 500 }), o.loadRW.fadeIn({ delay: 500 }), o.loadRWp.fadeIn({ delay: 500 }),
            o.x86Note.fadeIn({ delay: 1000 }),
          ) },
      ],
    },

    /* ── interlude after beat 2 ── */

    /* ── 3. static-linking ── */
    { id: 'static-linking', title: 'Static linking',
      scene(s) {
        const objA = s.rect(60, 100, 200, 120, { fill: FILL.blue, radius: 8 });
        const objALabel = s.text('main.o', { x: 160, y: 140, size: 26, color: C.blue, font: 'mono' });
        const objARef = s.text('calls printf', { x: 160, y: 182, size: 24, color: C.muted });
        const objB = s.rect(60, 260, 200, 120, { fill: FILL.blue, radius: 8 });
        const objBLabel = s.text('utils.o', { x: 160, y: 320, size: 26, color: C.blue, font: 'mono' });
        const libC = s.rect(60, 420, 200, 120, { fill: FILL.purple, radius: 8, visible: false });
        const libCLabel = s.text('libc.a', { x: 160, y: 460, size: 26, color: C.purple, font: 'mono', visible: false });
        const libCNote = s.text('many .o files', { x: 160, y: 502, size: 24, color: C.muted, visible: false });
        const arrow1 = s.arrow(260, 160, 420, 270, { color: C.muted, visible: false });
        const arrow2 = s.arrow(260, 320, 420, 300, { color: C.muted, visible: false });
        const arrow3 = s.arrow(260, 480, 420, 335, { color: C.muted, visible: false });
        const linker = s.rect(420, 230, 140, 140, { fill: FILL.yellow, radius: 8, visible: false });
        const linkerLabel = s.text('ld', { x: 490, y: 300, size: 30, color: C.yellow, font: 'mono', visible: false });
        const output = s.rect(620, 150, 280, 300, { fill: FILL.green, radius: 8, visible: false });
        const outLabel = s.text('a.out', { x: 760, y: 195, size: 26, color: C.green, font: 'mono', visible: false });
        const outLines = ['printf copied in', 'no runtime deps', 'bigger file'].map((t, i) =>
          s.text(t, { x: 760, y: 265 + i * 50, size: 24, color: C.muted, visible: false }));
        const arrowOut = s.arrow(560, 300, 620, 300, { color: C.green, visible: false });
        return { objA, objALabel, objARef, objB, objBLabel, libC, libCLabel, libCNote, arrow1, arrow2, arrow3, linker, linkerLabel, output, outLabel, outLines, arrowOut };
      },
      steps: [
        { say: 'Static linking resolves every symbol at build time. Here are two object files; `main.o`{main dot o} calls `printf`{printf}, but doesn\'t contain it.',
          do: (s, o) => s.all(o.objA.fadeIn(), o.objALabel.fadeIn(), o.objARef.fadeIn(), o.objB.fadeIn(), o.objBLabel.fadeIn()) },
        { say: 'So where does `printf`{printf} come from? From the static archive `libc.a`{lib-c dot a}: a bundle of object files, one per group of library functions.',
          do: (s, o) => s.all(o.libC.fadeIn(), o.libCLabel.fadeIn(), o.libCNote.fadeIn()) },
        { say: 'The linker, `ld`{L-D}, combines the object files with just the archive members they need, resolves the relocations, and writes the executable.',
          do: (s, o) => s.all(o.arrow1.fadeIn(), o.arrow2.fadeIn(), o.arrow3.fadeIn(), o.linker.fadeIn(), o.linkerLabel.fadeIn()) },
        { say: 'The result is a standalone binary: no shared libraries needed at runtime. It\'s larger, because every library function it uses is copied into it.',
          do: (s, o) => s.all(o.arrowOut.fadeIn(), o.output.fadeIn(), o.outLabel.fadeIn(), o.outLines.map((t, i) => t.fadeIn({ delay: 300 + i * 250 }))) },
      ],
    },

    /* ── 4. try-linking ── */
    { id: 'try-linking', kind: 'try', title: 'Static binary without libc',
      say: 'Your turn: no C library at all. Will it link?',
      prompt: 'You compile `tiny.c` with `gcc -static -nostdlib -o tiny tiny.c`. The program defines its own `_start` function, which makes the `exit` system call directly with inline assembly. It calls no library functions. Will it link?',
      answer: { type: 'choice', value: 'yes-links' },
      choices: [
        { id: 'yes-links', label: 'Yes: _start is the entry point, and the inline syscall needs no library', why: 'Right. `_start` is defined, the system call is an inline `svc #0`, so no symbol is left undefined and linking succeeds.' },
        { id: 'no-printf', label: 'No: printf is missing', why: 'The program never calls `printf`. It makes a raw system call, so nothing from libc is referenced.' },
        { id: 'no-main', label: 'No: main() is required', why: '`main` is only required by the C runtime: glibc\'s `_start` in `crt1.o` calls it. With `-nostdlib` that file isn\'t linked, and your own `_start` is the entry point, so no `main` is needed.' },
      ],
      hint: 'List the symbols the program references but doesn\'t define.',
      solution: [
        'With `-nostdlib`, gcc links neither the startup files (`crt1.o`, `crti.o`, `crtn.o`) nor `libc`. The linker only sees `tiny.o`.',
        '`tiny.o` defines `_start`, the default entry point, and makes the `exit` system call with an inline `svc #0`. It references no symbol it doesn\'t define, so nothing is unresolved and `tiny` links: a static binary of a few kilobytes.',
      ],
    },

    /* ── 5. dynamic-linking ── */
    { id: 'dynamic-linking', title: 'Dynamic linking',
      scene(s) {
        const prog = s.rect(60, 90, 220, 110, { fill: FILL.blue, radius: 8 });
        const progLabel = s.text('a.out', { x: 170, y: 127, size: 26, color: C.blue, font: 'mono' });
        const progRef = s.text('needs printf', { x: 170, y: 167, size: 24, color: C.muted });
        const interp = s.rect(360, 50, 540, 100, { fill: FILL.yellow, radius: 8, visible: false });
        const interpLabel = s.text('ld-linux-aarch64.so.1', { x: 630, y: 82, size: 24, color: C.yellow, font: 'mono', visible: false });
        const interpRole = s.text('dynamic linker, named by PT_INTERP', { x: 630, y: 120, size: 24, color: C.muted, visible: false });
        const libcSo = s.rect(360, 210, 540, 100, { fill: FILL.green, radius: 8, visible: false });
        const libcLabel = s.text('libc.so.6', { x: 630, y: 242, size: 24, color: C.green, font: 'mono', visible: false });
        const libcNote = s.text('one copy in RAM, shared by every process', { x: 630, y: 280, size: 24, color: C.muted, visible: false });
        const arrow1 = s.arrow(280, 135, 360, 105, { color: C.yellow, visible: false });
        const arrow2 = s.arrow(630, 150, 630, 210, { color: C.green, visible: false });
        const benefits = s.text('smaller binaries · shared pages · patch the library once', {
          x: 480, y: 390, size: 24, color: C.green, visible: false,
        });
        const ldd = s.code(
          '$ ldd ./a.out\n' +
          '  linux-vdso.so.1 (0x…)\n' +
          '  libc.so.6 => /lib/aarch64-linux-gnu/libc.so.6 (0x…)\n' +
          '  /lib/ld-linux-aarch64.so.1 (0x…)',
          { lang: 'sh', x: 480, y: 455, size: 22, visible: false },
        );
        return { prog, progLabel, progRef, interp, interpLabel, interpRole, libcSo, libcLabel, libcNote, arrow1, arrow2, benefits, ldd };
      },
      steps: [
        { say: 'Most binaries are dynamically linked. They record which shared libraries they need, but don\'t contain the library code.',
          do: (s, o) => s.all(o.prog.fadeIn(), o.progLabel.fadeIn(), o.progRef.fadeIn()) },
        { say: 'So who supplies `printf`{printf}? A program header called `PT_INTERP`{P-T interp} names an interpreter: the dynamic linker, `ld-linux`{L-D linux}. The kernel loads it along with the program, and it does the rest.',
          do: (s, o) => s.all(o.arrow1.fadeIn(), o.interp.fadeIn(), o.interpLabel.fadeIn(), o.interpRole.fadeIn()) },
        { say: '`ld-linux`{L-D linux} maps each shared library the program needs, here `libc.so.6`{lib-c dot so dot 6}. Its code pages are shared: one physical copy in RAM serves every process.',
          do: (s, o) => s.all(o.arrow2.fadeIn(), o.libcSo.fadeIn(), o.libcLabel.fadeIn(), o.libcNote.fadeIn()) },
        { say: 'That buys smaller binaries, shared memory pages, and one place to patch: fix the library, and every program that uses it gets the fix without recompiling.',
          do: (s, o) => o.benefits.fadeIn() },
        { say: '`ldd`{L-D-D} lists a binary\'s shared-library dependencies. For our program: the vDSO the kernel provides, `libc`{lib-c}, and the dynamic linker itself.',
          do: (s, o) => s.all(o.benefits.fadeOut(), o.ldd.fadeIn({ delay: 300 })) },
      ],
    },

    /* ── interlude after beat 5 ── */

    /* ── 6. exec-path ── */
    { id: 'exec-path', title: 'The exec path',
      scene(s) {
        const steps = [
          { name: '1. execve()', detail: 'the process traps into the kernel', color: 'blue' },
          { name: '2. read ELF header', detail: 'check magic bytes and architecture', color: 'purple' },
          { name: '3. map segments', detail: 'each LOAD segment becomes a VMA', color: 'green' },
          { name: '4. load interpreter', detail: 'map ld-linux named by PT_INTERP', color: 'yellow' },
          { name: '5. jump to entry', detail: 'pc = ld-linux entry (or e_entry)', color: 'red' },
        ];
        const rows = steps.map((st, i) => row(s, { x: 100, y: 70 + i * 100, w: 760, h: 70, color: st.color, name: st.name, detail: st.detail, mono: true, nameSize: 24 }));
        const arrows = steps.slice(1).map((_, i) => s.arrow(480, 140 + i * 100, 480, 170 + i * 100, { color: C.muted, visible: false }));
        return { rows, arrows };
      },
      steps: [
        { say: 'What happens when you run a program? It starts with the `execve`{exec-V} system call: the process asks the kernel to replace its program with a new one.',
          do: (s, o) => s.all(o.rows[0].show()) },
        { say: 'First, the kernel reads the ELF header. It checks the magic bytes and the architecture, and finds the program header table.',
          do: (s, o) => s.all(o.arrows[0].fadeIn(), o.rows[1].show()) },
        { say: 'Next, it throws away the old address space, walks the program headers, and maps each LOAD segment into the new one as a VMA.',
          do: (s, o) => s.all(o.arrows[1].fadeIn(), o.rows[2].show()) },
        { say: 'If the ELF has a `PT_INTERP`{P-T interp} entry, as every dynamically linked executable does, the kernel also maps the dynamic linker it names.',
          do: (s, o) => s.all(o.arrows[2].fadeIn(), o.rows[3].show()) },
        { say: 'Finally, the kernel builds the new stack with the arguments and environment, sets the program counter, and returns to user space. A dynamic binary starts in `ld-linux`{L-D linux}, which loads the libraries and then jumps to your program\'s entry point.',
          do: (s, o) => s.all(o.arrows[3].fadeIn(), o.rows[4].show()) },
      ],
    },

    /* ── 7. blanks-elf ── */
    { id: 'blanks-elf', kind: 'blanks', title: 'ELF and linking essentials',
      say: 'Fill in the blanks: three names from this lecture.',
      prompt: 'Fill in the blanks about ELF and dynamic linking on the Raspberry Pi 5.',
      lines: [
        [{ tex: '\\text{The ELF header field that holds the entry-point address is }\\blank{entry}\\text{.}',
          blanks: { entry: { answer: { type: 'text', accept: ['e_entry'] }, width: 5, hint: 'ELF header fields all start with e_.' } } }],
        [{ tex: '\\text{The dynamic linker the kernel loads for Pi binaries is }\\blank{ld}\\text{.}',
          blanks: { ld: { answer: { type: 'text', accept: ['ld-linux-aarch64.so.1', 'ld-linux', '/lib/ld-linux-aarch64.so.1', 'ld-linux-aarch64', 'ld.so'] }, width: 9, hint: 'It is the path named in the PT_INTERP program header.' } } }],
        [{ tex: '\\text{The command ldd lists a binary\'s }\\blank{deps}\\text{.}',
          blanks: { deps: { answer: { type: 'text', accept: ['shared library dependencies', 'shared libraries', 'shared library dependency', 'dependencies', 'shared objects', 'dynamic dependencies', 'libraries'] }, width: 10, hint: 'What does a dynamically linked program need at runtime?' } } }],
      ],
      solution: [
        '`e_entry` is the ELF header field that holds the entry-point address.',
        '`ld-linux-aarch64.so.1` (at `/lib/ld-linux-aarch64.so.1`) is the dynamic linker on AArch64; the `PT_INTERP` program header names it.',
        '`ldd` prints the shared library dependencies of an ELF binary.',
      ],
    },

    /* ── 8. plt-got ── */
    { id: 'plt-got', title: 'PLT and GOT: lazy binding',
      scene(s) {
        const code = s.rect(40, 60, 230, 110, { fill: FILL.blue, radius: 8 });
        const codeLabel = s.text('.text', { x: 155, y: 92, size: 26, color: C.blue, font: 'mono' });
        const callSite = s.text('bl printf@plt', { x: 155, y: 138, size: 24, color: C.muted, font: 'mono' });
        const plt = s.rect(330, 60, 260, 110, { fill: FILL.yellow, radius: 8, visible: false });
        const pltLabel = s.text('.plt', { x: 460, y: 92, size: 26, color: C.yellow, font: 'mono', visible: false });
        const pltDetail = s.text('jumps via GOT slot', { x: 460, y: 138, size: 24, color: C.muted, visible: false });
        const got = s.rect(650, 60, 250, 110, { fill: FILL.green, radius: 8, visible: false });
        const gotLabel = s.text('.got.plt', { x: 775, y: 92, size: 26, color: C.green, font: 'mono', visible: false });
        const gotSlot = s.text('→ resolver stub', { x: 775, y: 138, size: 24, color: C.muted, visible: false });
        const gotPatched = s.text('→ printf in libc', { x: 775, y: 138, size: 24, color: C.green, visible: false });
        const arrowPlt = s.arrow(270, 115, 330, 115, { color: C.yellow, visible: false });
        const arrowGot = s.arrow(590, 115, 650, 115, { color: C.green, visible: false });
        const resolver = s.rect(240, 270, 400, 100, { fill: FILL.purple, radius: 8, visible: false });
        const resolverLabel = s.text('_dl_runtime_resolve', { x: 440, y: 302, size: 24, color: C.purple, font: 'mono', visible: false });
        const resolverNote = s.text('finds printf, patches the slot', { x: 440, y: 342, size: 24, color: C.muted, visible: false });
        const arrowResolve = s.arrow(700, 170, 620, 270, { color: C.purple, visible: false });
        const libc = s.rect(700, 270, 200, 100, { fill: FILL.green, radius: 8, visible: false });
        const libcLabel = s.text('libc.so.6', { x: 800, y: 302, size: 24, color: C.green, font: 'mono', visible: false });
        const libcFn = s.text('printf', { x: 800, y: 342, size: 24, color: C.muted, font: 'mono', visible: false });
        const arrowDirect = s.arrow(840, 170, 840, 270, { color: C.green, visible: false });
        const after = s.text('Second call: the slot already holds printf\'s address', {
          x: 480, y: 445, size: 24, color: C.green, visible: false,
        });
        const lazy = s.text('Lazy binding: each symbol is resolved on its first call', {
          x: 480, y: 500, size: 24, color: C.muted, visible: false,
        });
        return { code, codeLabel, callSite, plt, pltLabel, pltDetail, got, gotLabel, gotSlot, gotPatched, arrowPlt, arrowGot, resolver, resolverLabel, resolverNote, arrowResolve, libc, libcLabel, libcFn, arrowDirect, after, lazy };
      },
      steps: [
        { say: 'When your code calls a library function, it doesn\'t branch straight into `libc`{lib-c}. It branches to `printf@plt`{printf at P-L-T}, and goes through two tables: the PLT and the GOT.',
          do: (s, o) => s.all(o.code.fadeIn(), o.codeLabel.fadeIn(), o.callSite.fadeIn()) },
        { say: 'The call lands in the PLT, the Procedure Linkage Table. Each entry is a tiny trampoline: it loads an address from the GOT and jumps there.',
          do: (s, o) => s.all(o.arrowPlt.fadeIn(), o.plt.fadeIn(), o.pltLabel.fadeIn(), o.pltDetail.fadeIn()) },
        { say: 'The GOT, the Global Offset Table, holds those addresses. Before the first call, the slot for `printf`{printf} points back at a resolver stub, not at `printf`{printf}.',
          do: (s, o) => s.all(o.arrowGot.fadeIn(), o.got.fadeIn(), o.gotLabel.fadeIn(), o.gotSlot.fadeIn()) },
        { say: 'On the first call, the stub enters `_dl_runtime_resolve`{D-L runtime resolve} in `ld-linux`{L-D linux}. It finds `printf`{printf} in `libc.so.6`{lib-c dot so dot 6} and writes its address into the GOT slot.',
          do: async (s, o) => {
            await s.all(o.arrowResolve.fadeIn(), o.resolver.fadeIn(), o.resolverLabel.fadeIn(), o.resolverNote.fadeIn());
            await s.all(o.gotSlot.fadeOut(), o.gotPatched.fadeIn({ shift: [0, 0] }));
          } },
        { say: 'From the second call on, the PLT jumps straight to `printf`{printf}: one extra indirect jump, no lookup. Resolving each symbol only when it is first called is lazy binding.',
          do: (s, o) => s.all(
            [o.arrowResolve, o.resolver, o.resolverLabel, o.resolverNote].map((m) => m.animate({ opacity: 0.35 })),
            o.arrowDirect.fadeIn(), o.libc.fadeIn(), o.libcLabel.fadeIn(), o.libcFn.fadeIn(),
            o.after.fadeIn({ delay: 400 }), o.lazy.fadeIn({ delay: 800 }),
          ) },
      ],
    },

    /* ── interlude after beat 8 ── */

    /* ── 9. pmap-demo ── */
    { id: 'pmap-demo', title: 'Inspecting memory with pmap',
      scene(s) {
        const cmd = s.code('$ pmap $(pidof myapp)', { lang: 'sh', x: 90, y: 50, size: 24, anchor: [0, 0.5], visible: false });
        const output = s.code(
          '00005555b5e40000     64K r-x-- myapp       ← .text, .rodata\n' +
          '00005555b5e5c000     16K r---- myapp       ← RELRO (GOT)\n' +
          '00005555b5e60000     16K rw--- myapp       ← .data, .bss\n' +
          '00005555d1f20000    192K rw---   [ anon ]  ← heap\n' +
          '00007fff9a7b0000   1632K r-x-- libc.so.6\n' +
          '00007fff9a960000     32K r---- libc.so.6\n' +
          '00007fff9a968000     16K rw--- libc.so.6\n' +
          '00007fff9a9a0000    176K r-x-- ld-linux-aarch64.so.1\n' +
          '00007fff9a9d4000     16K r---- ld-linux-aarch64.so.1\n' +
          '00007fff9a9d8000     16K rw--- ld-linux-aarch64.so.1\n' +
          '00007fff9a9e0000     16K r-x--   [ anon ]  ← vDSO\n' +
          '00007fffd5b40000    128K rw---   [ stack ]',
          { lang: 'plain', x: 90, y: 290, size: 22, anchor: [0, 0.5], visible: false },
        );
        const note = s.text('Each line is one VMA: an address range with one set of permissions', {
          x: 480, y: 520, size: 24, color: C.green, visible: false,
        });
        return { cmd, output, note };
      },
      steps: [
        { say: '`pmap`{P-map} prints the memory map of a running process: a tidied-up `/proc/pid/maps`{slash proc, P-I-D, slash maps}.',
          do: (s, o) => o.cmd.fadeIn() },
        { say: 'Each line is a virtual memory area. The lowest addresses, the first lines, belong to `myapp`{my app} itself: code and read-only data, then the GOT made read-only after relocation, then writable data.',
          do: (s, o) => s.all(o.output.fadeIn(), o.output.highlightLines([1, 2, 3])) },
        { say: 'Higher up come the heap, then `libc`{lib-c}, the dynamic linker, and the vDSO, which `pmap`{P-map} shows as anonymous, and at the highest address, the last line, the stack.',
          do: (s, o) => o.output.highlightLines([4, 5, 6, 7, 8, 9, 10, 11, 12]) },
        { say: 'Now read the permissions: `r-x`{R dash X} for code, `r--`{R dash dash} for read-only data, `rw-`{R W dash} for data, heap and stack. Nothing is both writable and executable.',
          do: (s, o) => { o.output.clearHighlights(); return o.note.fadeIn(); } },
      ],
    },

    /* ── 10. workout-elf ── */
    { id: 'workout-elf', kind: 'workout', title: 'Explore readelf output',
      say: 'Work it out on your Pi with readelf.',
      prompt: 'On the Pi, run `readelf -l /bin/ls`. Find the `INTERP` program header: what path does it name? Then find every `LOAD` segment. How many are there, and what are their flags?',
      answer: { type: 'proof', noun: 'answer' },
      hints: [
        'Look for the line whose Type is INTERP: the path is printed right below it, after "Requesting program interpreter".',
        'Count the rows whose Type is LOAD, and read the Flags column of each: R, W and E.',
      ],
      solution: [
        '`INTERP` names `/lib/ld-linux-aarch64.so.1`, the dynamic linker the kernel loads alongside the program.',
        'There are two `LOAD` segments, both aligned to `0x10000`. The first is `R E`: the ELF header, program headers, `.text` and `.rodata`. The second is `RW`: `.data`, `.bss`, and the GOT, which the `GNU_RELRO` header marks to be made read-only after relocation.',
        'The flags say how the pages are mapped: `R E` is read-execute, `RW` is read-write. On x86-64 you would typically see four `LOAD` segments, because `.rodata` and the headers get their own read-only segments there.',
      ],
      rubric: [
        'You named `/lib/ld-linux-aarch64.so.1` as the interpreter.',
        'You counted two `LOAD` segments.',
        'You gave `R E` for the code segment and `RW` for the data segment.',
      ],
    },

    /* ── 11. explain-dynamic ── */
    { id: 'explain-dynamic', kind: 'explain', title: 'Dynamic linking tradeoffs',
      say: 'Explain it back: static or dynamic, and what it means for security.',
      prompt: 'Compare static and dynamic linking. When would you choose each, and what are the security implications of shared libraries?',
      points: [
        'Static linking produces a self-contained binary with no runtime dependencies: good for minimal containers, rescue tools and embedded systems, at the cost of larger files and a rebuild to pick up a library fix.',
        'Dynamic linking saves disk and memory: many processes share one copy of libc\'s code in physical RAM, and updating the shared library fixes every program that uses it.',
        'Each library call goes through the PLT and GOT: one extra indirect jump on every call, and with lazy binding a one-time symbol lookup on the first call (linking with `-z now` does all lookups at startup instead).',
        'Shared libraries cut both ways for security: one patched libc protects every program, but a malicious library or an `LD_PRELOAD` injection can hijack any dynamically linked program.',
      ],
    },
  ],
};
