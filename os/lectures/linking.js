import { C, FILL } from '../../lectern/src/core/stage.js';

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
        const file = s.rect(180, 60, 600, 480, { fill: FILL.blue, radius: 12 });
        const fileLabel = s.text('ELF Binary', { x: 480, y: 40, size: 28, color: C.blue });
        const hdr = s.rect(200, 80, 560, 80, { fill: FILL.purple, radius: 8, visible: false });
        const hdrLabel = s.text('ELF Header', { x: 480, y: 110, size: 22, color: C.purple, visible: false });
        const hdrDetail = s.text('magic · class · entry point · ph offset · sh offset', {
          x: 480, y: 140, size: 16, color: C.muted, visible: false,
        });
        const phdr = s.rect(200, 180, 560, 100, { fill: FILL.green, radius: 8, visible: false });
        const phdrLabel = s.text('Program Headers', { x: 480, y: 210, size: 22, color: C.green, visible: false });
        const phdrDetail = s.text('tell the kernel how to load segments into memory', {
          x: 480, y: 250, size: 16, color: C.muted, visible: false,
        });
        const shdr = s.rect(200, 300, 560, 100, { fill: FILL.yellow, radius: 8, visible: false });
        const shdrLabel = s.text('Section Headers', { x: 480, y: 330, size: 22, color: C.yellow, visible: false });
        const shdrDetail = s.text('metadata for the linker: symbols, relocations, debug info', {
          x: 480, y: 370, size: 16, color: C.muted, visible: false,
        });
        const summary = s.text('Loader reads program headers · Linker reads section headers', {
          x: 480, y: 500, size: 20, color: C.teal, visible: false,
        });
        return { file, fileLabel, hdr, hdrLabel, hdrDetail, phdr, phdrLabel, phdrDetail, shdr, shdrLabel, shdrDetail, summary };
      },
      steps: [
        { say: 'Every Linux executable and shared library uses the E-L-F format — Executable and Linkable Format.',
          do: (s, o) => s.all(o.file.fadeIn(), o.fileLabel.fadeIn()) },
        { say: 'At the top sits the ELF header. It holds the magic bytes, the architecture, the entry point address, and offsets to the two header tables.',
          do: (s, o) => s.all(o.hdr.fadeIn(), o.hdrLabel.fadeIn(), o.hdrDetail.fadeIn()) },
        { say: 'Program headers describe segments — contiguous chunks the kernel maps into memory at load time.',
          do: (s, o) => s.all(o.phdr.fadeIn(), o.phdrLabel.fadeIn(), o.phdrDetail.fadeIn()) },
        { say: 'Section headers describe sections — fine-grained units the linker uses to combine object files, resolve symbols, and emit debug info.',
          do: (s, o) => s.all(o.shdr.fadeIn(), o.shdrLabel.fadeIn(), o.shdrDetail.fadeIn()) },
        { say: 'The kernel only needs program headers to run a binary. Section headers are optional at runtime — `strip`{strip} can remove them entirely.',
          do: (s, o) => o.summary.fadeIn() },
      ],
    },

    /* ── 2. segments ── */
    { id: 'segments', title: 'Segments and sections',
      scene(s) {
        const mem = s.rect(130, 60, 700, 480, { fill: FILL.muted, radius: 12 });
        const memLabel = s.text('Virtual Memory', { x: 480, y: 40, size: 28, color: C.muted });
        const textSeg = s.rect(150, 80, 320, 100, { fill: FILL.blue, radius: 8, visible: false });
        const textLabel = s.text('.text', { x: 310, y: 110, size: 24, color: C.blue, font: 'mono', visible: false });
        const textPerm = s.text('r-x  (read + execute)', { x: 310, y: 150, size: 16, color: C.muted, visible: false });
        const rodataSeg = s.rect(490, 80, 320, 100, { fill: FILL.green, radius: 8, visible: false });
        const rodataLabel = s.text('.rodata', { x: 650, y: 110, size: 24, color: C.green, font: 'mono', visible: false });
        const rodataPerm = s.text('r--  (read only)', { x: 650, y: 150, size: 16, color: C.muted, visible: false });
        const dataSeg = s.rect(150, 210, 320, 100, { fill: FILL.yellow, radius: 8, visible: false });
        const dataLabel = s.text('.data', { x: 310, y: 240, size: 24, color: C.yellow, font: 'mono', visible: false });
        const dataPerm = s.text('rw-  (initialized globals)', { x: 310, y: 280, size: 16, color: C.muted, visible: false });
        const bssSeg = s.rect(490, 210, 320, 100, { fill: FILL.orange, radius: 8, visible: false });
        const bssLabel = s.text('.bss', { x: 650, y: 240, size: 24, color: C.orange, font: 'mono', visible: false });
        const bssPerm = s.text('rw-  (zero-initialized)', { x: 650, y: 280, size: 16, color: C.muted, visible: false });
        const note = s.text('.bss takes zero bytes on disk — the kernel just maps anonymous zeroed pages', {
          x: 480, y: 380, size: 18, color: C.teal, visible: false,
        });
        return { mem, memLabel, textSeg, textLabel, textPerm, rodataSeg, rodataLabel, rodataPerm, dataSeg, dataLabel, dataPerm, bssSeg, bssLabel, bssPerm, note };
      },
      steps: [
        { say: 'The linker groups sections into segments with matching permissions. Let\'s see the four you encounter most.',
          do: (s, o) => s.all(o.mem.fadeIn(), o.memLabel.fadeIn()) },
        { say: '`.text`{dot text} holds machine code. It\'s mapped read-plus-execute — the CPU fetches instructions from here.',
          do: (s, o) => s.all(o.textSeg.fadeIn(), o.textLabel.fadeIn(), o.textPerm.fadeIn()) },
        { say: '`.rodata`{dot ro-data} holds read-only data: string literals, jump tables, constants. No write, no execute.',
          do: (s, o) => s.all(o.rodataSeg.fadeIn(), o.rodataLabel.fadeIn(), o.rodataPerm.fadeIn()) },
        { say: '`.data`{dot data} stores initialized global variables — things like `int count = 42`{int count equals 42}. Readable and writable.',
          do: (s, o) => s.all(o.dataSeg.fadeIn(), o.dataLabel.fadeIn(), o.dataPerm.fadeIn()) },
        { say: '`.bss`{dot B-S-S} is for zero-initialized or uninitialized globals. It takes zero bytes on disk — the kernel just maps anonymous zeroed pages.',
          do: (s, o) => s.all(o.bssSeg.fadeIn(), o.bssLabel.fadeIn(), o.bssPerm.fadeIn(), o.note.fadeIn()) },
      ],
    },

    /* ── interlude after beat 2 ── */

    /* ── 3. static-linking ── */
    { id: 'static-linking', title: 'Static linking',
      scene(s) {
        const objA = s.rect(60, 100, 200, 120, { fill: FILL.blue, radius: 8 });
        const objALabel = s.text('main.o', { x: 160, y: 140, size: 22, color: C.blue, font: 'mono' });
        const objARef = s.text('calls printf', { x: 160, y: 180, size: 16, color: C.muted });
        const objB = s.rect(60, 280, 200, 120, { fill: FILL.blue, radius: 8 });
        const objBLabel = s.text('utils.o', { x: 160, y: 320, size: 22, color: C.blue, font: 'mono' });
        const libC = s.rect(60, 460, 200, 80, { fill: FILL.purple, radius: 8, visible: false });
        const libCLabel = s.text('libc.a', { x: 160, y: 490, size: 22, color: C.purple, font: 'mono', visible: false });
        const arrow1 = s.arrow(260, 160, 420, 280, { color: C.muted, visible: false });
        const arrow2 = s.arrow(260, 340, 420, 300, { color: C.muted, visible: false });
        const arrow3 = s.arrow(260, 500, 420, 340, { color: C.muted, visible: false });
        const linker = s.rect(420, 230, 140, 140, { fill: FILL.yellow, radius: 8, visible: false });
        const linkerLabel = s.text('ld', { x: 490, y: 290, size: 28, color: C.yellow, font: 'mono', visible: false });
        const output = s.rect(650, 150, 240, 300, { fill: FILL.green, radius: 8, visible: false });
        const outLabel = s.text('a.out', { x: 770, y: 200, size: 24, color: C.green, font: 'mono', visible: false });
        const outDetail = s.text('all code embedded\nno runtime deps\nlarger file size', {
          x: 770, y: 300, size: 16, color: C.muted, visible: false,
        });
        const arrowOut = s.arrow(560, 300, 650, 300, { color: C.green, visible: false });
        return { objA, objALabel, objARef, objB, objBLabel, libC, libCLabel, arrow1, arrow2, arrow3, linker, linkerLabel, output, outLabel, outDetail, arrowOut };
      },
      steps: [
        { say: 'Static linking resolves every symbol at build time. The linker copies all needed code into one self-contained binary.',
          do: (s, o) => s.all(o.objA.fadeIn(), o.objALabel.fadeIn(), o.objARef.fadeIn(), o.objB.fadeIn(), o.objBLabel.fadeIn()) },
        { say: 'Even library code like `printf`{printf} gets pulled in from a static archive — `libc.a`{lib-c dot a}.',
          do: (s, o) => s.all(o.libC.fadeIn(), o.libCLabel.fadeIn()) },
        { say: 'The static linker `ld`{L-D} combines all object files and archive members, resolves relocations, and writes the final executable.',
          do: (s, o) => s.all(o.arrow1.fadeIn(), o.arrow2.fadeIn(), o.arrow3.fadeIn(), o.linker.fadeIn(), o.linkerLabel.fadeIn()) },
        { say: 'The result is a standalone binary. No shared libraries needed at runtime — but the file is larger because every byte of library code is duplicated.',
          do: (s, o) => s.all(o.arrowOut.fadeIn(), o.output.fadeIn(), o.outLabel.fadeIn(), o.outDetail.fadeIn()) },
      ],
    },

    /* ── 4. try-linking ── */
    { id: 'try-linking', kind: 'try', title: 'Static binary without libc',
    say: 'Your turn.',
      prompt: 'You compile with `gcc -static -nostdlib -o tiny tiny.c`{G-C-C static no-std-lib}. The program has a `_start`{underscore start} function that calls the `exit`{exit} syscall directly. Will it link?',
      answer: { type: 'choice', value: 'yes-links' },
      choices: [
        { id: 'yes-links', label: 'Yes — _start replaces the C runtime entry, and the syscall needs no library', why: 'Correct — with _start defined and syscalls made inline, no libc symbols are referenced, so linking succeeds.' },
        { id: 'no-printf', label: 'No — printf is missing', why: 'The program doesn\'t call printf. It makes a raw syscall.' },
        { id: 'no-main', label: 'No — main() is required', why: 'main() is a C convention called by _start in crt0. With -nostdlib and your own _start, main is not needed.' },
      ],
      hint: 'Think about which symbols the program actually references.',
      solution: ['With `-nostdlib`{no-std-lib}, the linker skips `crt0.o`{C-R-T zero} and `libc`{lib-c}. As long as `_start`{underscore start} is defined and all syscalls are inline assembly, no external symbols remain unresolved.'],
    },

    /* ── 5. dynamic-linking ── */
    { id: 'dynamic-linking', title: 'Dynamic linking',
      scene(s) {
        const prog = s.rect(60, 120, 200, 100, { fill: FILL.blue, radius: 8 });
        const progLabel = s.text('a.out', { x: 160, y: 155, size: 22, color: C.blue, font: 'mono' });
        const progRef = s.text('needs printf', { x: 160, y: 190, size: 16, color: C.muted });
        const interp = s.rect(340, 60, 280, 80, { fill: FILL.yellow, radius: 8, visible: false });
        const interpLabel = s.text('ld-linux-x86-64.so.2', { x: 480, y: 90, size: 20, color: C.yellow, font: 'mono', visible: false });
        const interpRole = s.text('dynamic linker / interpreter', { x: 480, y: 120, size: 16, color: C.muted, visible: false });
        const libcSo = s.rect(340, 200, 280, 80, { fill: FILL.green, radius: 8, visible: false });
        const libcLabel = s.text('libc.so.6', { x: 480, y: 230, size: 22, color: C.green, font: 'mono', visible: false });
        const libcNote = s.text('shared — one copy for all processes', { x: 480, y: 260, size: 16, color: C.muted, visible: false });
        const arrow1 = s.arrow(260, 150, 340, 100, { color: C.yellow, visible: false });
        const arrow2 = s.arrow(480, 140, 480, 200, { color: C.green, visible: false });
        const benefits = s.text('smaller binaries · shared pages · security updates in one place', {
          x: 480, y: 360, size: 18, color: C.teal, visible: false,
        });
        const ldd = s.code('$ ldd /bin/ls\n  linux-vdso.so.1\n  libcap.so.2  => /lib/libcap.so.2\n  libc.so.6    => /lib/libc.so.6\n  /lib/ld-linux-x86-64.so.2', {
          lang: 'bash', x: 480, y: 480, size: 15, visible: false,
        });
        return { prog, progLabel, progRef, interp, interpLabel, interpRole, libcSo, libcLabel, libcNote, arrow1, arrow2, benefits, ldd };
      },
      steps: [
        { say: 'Most binaries are dynamically linked. They record which shared libraries they need, but don\'t embed the code.',
          do: (s, o) => s.all(o.prog.fadeIn(), o.progLabel.fadeIn(), o.progRef.fadeIn()) },
        { say: 'The ELF header names an interpreter — `ld-linux`{L-D linux}. The kernel loads this dynamic linker first, and it handles the rest.',
          do: (s, o) => s.all(o.arrow1.fadeIn(), o.interp.fadeIn(), o.interpLabel.fadeIn(), o.interpRole.fadeIn()) },
        { say: '`ld-linux`{L-D linux} maps the needed shared objects into the process. `libc.so`{lib-c dot so} is shared across every process — only one physical copy in RAM.',
          do: (s, o) => s.all(o.arrow2.fadeIn(), o.libcSo.fadeIn(), o.libcLabel.fadeIn(), o.libcNote.fadeIn()) },
        { say: 'Dynamic linking gives smaller binaries, shared memory pages, and the ability to patch a library without recompiling every program.',
          do: (s, o) => o.benefits.fadeIn() },
        { say: '`ldd`{L-D-D} lists the shared libraries a binary depends on. Here\'s what it shows for `/bin/ls`{slash bin slash L-S}.',
          do: (s, o) => o.ldd.fadeIn() },
      ],
    },

    /* ── interlude after beat 5 ── */

    /* ── 6. exec-path ── */
    { id: 'exec-path', title: 'The exec path',
      scene(s) {
        const steps = [
          { label: '1. execve()', detail: 'userspace calls the syscall', color: C.blue },
          { label: '2. load ELF header', detail: 'kernel reads magic, checks arch', color: C.purple },
          { label: '3. map segments', detail: 'kernel creates VMAs from program headers', color: C.green },
          { label: '4. load interpreter', detail: 'kernel maps ld-linux if PT_INTERP present', color: C.yellow },
          { label: '5. jump to entry', detail: 'kernel sets rip → ld-linux _start (or e_entry)', color: C.red },
        ];
        const boxes = [];
        const labels = [];
        const details = [];
        const arrows = [];
        for (let i = 0; i < steps.length; i++) {
          const y = 70 + i * 100;
          boxes.push(s.rect(180, y, 600, 70, { fill: FILL[steps[i].color === C.blue ? 'blue' : steps[i].color === C.purple ? 'purple' : steps[i].color === C.green ? 'green' : steps[i].color === C.yellow ? 'yellow' : 'red'], radius: 8, visible: false }));
          labels.push(s.text(steps[i].label, { x: 340, y: y + 25, size: 22, color: steps[i].color, font: 'mono', visible: false }));
          details.push(s.text(steps[i].detail, { x: 620, y: y + 25, size: 17, color: C.muted, visible: false }));
          if (i > 0) {
            arrows.push(s.arrow(480, 70 + (i - 1) * 100 + 70, 480, y, { color: C.muted, visible: false }));
          }
        }
        return { boxes, labels, details, arrows };
      },
      steps: [
        { say: 'Let\'s trace what happens when you run a program — the five steps from `execve`{exec-V} to execution.',
          do: (s, o) => s.all(o.boxes[0].fadeIn(), o.labels[0].fadeIn(), o.details[0].fadeIn()) },
        { say: 'First, the kernel reads the ELF header. It checks the magic bytes, the architecture, and finds the program header table.',
          do: (s, o) => s.all(o.arrows[0].fadeIn(), o.boxes[1].fadeIn(), o.labels[1].fadeIn(), o.details[1].fadeIn()) },
        { say: 'Next, it walks the program headers and maps each LOAD segment into the new process\'s address space as a VMA.',
          do: (s, o) => s.all(o.arrows[1].fadeIn(), o.boxes[2].fadeIn(), o.labels[2].fadeIn(), o.details[2].fadeIn()) },
        { say: 'If the ELF has a `PT_INTERP`{P-T interp} entry — and dynamically-linked binaries always do — the kernel also maps the dynamic linker.',
          do: (s, o) => s.all(o.arrows[2].fadeIn(), o.boxes[3].fadeIn(), o.labels[3].fadeIn(), o.details[3].fadeIn()) },
        { say: 'Finally, the kernel sets the instruction pointer and returns to userspace. For dynamic binaries, execution starts in `ld-linux`{L-D linux}, which resolves libraries before jumping to your code.',
          do: (s, o) => s.all(o.arrows[3].fadeIn(), o.boxes[4].fadeIn(), o.labels[4].fadeIn(), o.details[4].fadeIn()) },
      ],
    },

    /* ── 7. blanks-elf ── */
    { id: 'blanks-elf', kind: 'blanks', title: 'ELF and linking essentials',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about ELF and dynamic linking.',
      lines: [
      ["The ELF entry point field is ", { id: "b1", answer: { type: "text", value: "e_entry", accept: ["e_entry"] }, width: 5 }, "."],
      ["The dynamic linker is ", { id: "b2", answer: { type: "text", value: "ld-linux", accept: ["ld-linux","ld-linux-aarch64.so.1","ld-linux.so"] }, width: 6 }, "."],
      ["ldd lists ", { id: "b3", answer: { type: "text", value: "shared library dependencies", accept: ["shared library dependencies","shared libraries","dependencies"] }, width: 10 }, "."],
    ],
      solution: [
        '`e_entry`{E entry} is the ELF header field containing the entry-point address.',
        '`ld-linux-x86-64.so.2`{L-D linux x86-64 dot so dot 2} is the dynamic linker, specified in the `PT_INTERP`{P-T interp} program header.',
        '`ldd`{L-D-D} prints the shared library dependencies of an ELF binary.',
      ],
    },

    /* ── 8. plt-got ── */
    { id: 'plt-got', title: 'PLT and GOT: lazy binding',
      scene(s) {
        const code = s.rect(40, 80, 220, 100, { fill: FILL.blue, radius: 8 });
        const codeLabel = s.text('.text', { x: 150, y: 100, size: 22, color: C.blue, font: 'mono' });
        const callSite = s.text('call printf@plt', { x: 150, y: 150, size: 17, color: C.muted, font: 'mono' });
        const plt = s.rect(340, 80, 260, 100, { fill: FILL.yellow, radius: 8, visible: false });
        const pltLabel = s.text('.plt  (trampoline)', { x: 470, y: 100, size: 20, color: C.yellow, font: 'mono', visible: false });
        const pltDetail = s.text('jmp *GOT[printf]', { x: 470, y: 150, size: 17, color: C.muted, font: 'mono', visible: false });
        const got = s.rect(700, 80, 220, 100, { fill: FILL.green, radius: 8, visible: false });
        const gotLabel = s.text('.got.plt', { x: 810, y: 100, size: 20, color: C.green, font: 'mono', visible: false });
        const gotSlot = s.text('→ resolver stub', { x: 810, y: 150, size: 17, color: C.muted, visible: false });
        const arrowPlt = s.arrow(260, 130, 340, 130, { color: C.yellow, visible: false });
        const arrowGot = s.arrow(600, 130, 700, 130, { color: C.green, visible: false });
        const resolver = s.rect(420, 260, 300, 90, { fill: FILL.purple, radius: 8, visible: false });
        const resolverLabel = s.text('_dl_runtime_resolve', { x: 570, y: 285, size: 18, color: C.purple, font: 'mono', visible: false });
        const resolverNote = s.text('looks up printf in libc.so, patches GOT', { x: 570, y: 320, size: 15, color: C.muted, visible: false });
        const arrowResolve = s.arrow(810, 180, 720, 260, { color: C.purple, visible: false });
        const after = s.text('Second call: GOT already patched → jumps directly to printf in libc', {
          x: 480, y: 420, size: 18, color: C.teal, visible: false,
        });
        const benefit = s.text('Lazy binding: only resolve symbols that are actually called', {
          x: 480, y: 470, size: 18, color: C.orange, visible: false,
        });
        return { code, codeLabel, callSite, plt, pltLabel, pltDetail, got, gotLabel, gotSlot, arrowPlt, arrowGot, resolver, resolverLabel, resolverNote, arrowResolve, after, benefit };
      },
      steps: [
        { say: 'When your code calls a library function, it doesn\'t jump straight to `libc`{lib-c}. Instead it goes through two indirection tables: the PLT and the GOT.',
          do: (s, o) => s.all(o.code.fadeIn(), o.codeLabel.fadeIn(), o.callSite.fadeIn()) },
        { say: 'The call lands in the PLT — the Procedure Linkage Table. Each PLT entry is a small trampoline that reads a pointer from the GOT.',
          do: (s, o) => s.all(o.arrowPlt.fadeIn(), o.plt.fadeIn(), o.pltLabel.fadeIn(), o.pltDetail.fadeIn()) },
        { say: 'The GOT — Global Offset Table — initially points back to a resolver stub, not to the real function.',
          do: (s, o) => s.all(o.arrowGot.fadeIn(), o.got.fadeIn(), o.gotLabel.fadeIn(), o.gotSlot.fadeIn()) },
        { say: 'On first call, the stub invokes `_dl_runtime_resolve`{D-L runtime resolve} in `ld-linux`{L-D linux}. It looks up the symbol, finds `printf`{printf} in `libc.so`{lib-c dot so}, and patches the GOT entry.',
          do: (s, o) => s.all(o.arrowResolve.fadeIn(), o.resolver.fadeIn(), o.resolverLabel.fadeIn(), o.resolverNote.fadeIn()) },
        { say: 'From the second call onward, the GOT entry points directly to `printf`{printf}. No resolver overhead — just one indirect jump. This is lazy binding.',
          do: (s, o) => s.all(o.after.fadeIn(), o.benefit.fadeIn()) },
      ],
    },

    /* ── interlude after beat 8 ── */

    /* ── 9. pmap-demo ── */
    { id: 'pmap-demo', title: 'Inspecting memory with pmap',
      scene(s) {
        const title = s.text('$ pmap -x $(pidof myapp)', { x: 480, y: 40, size: 22, color: C.blue, font: 'mono' });
        const output = s.code(
          'Address        Kbytes  Mode  Mapping\n' +
          '00400000          16   r-x  myapp        ← .text\n' +
          '00404000           4   r--  myapp        ← .rodata\n' +
          '00405000           4   rw-  myapp        ← .data/.bss\n' +
          '7f1a00000000     1804   r-x  libc.so.6\n' +
          '7f1a001c3000       16   r--  libc.so.6\n' +
          '7f1a001c7000        8   rw-  libc.so.6\n' +
          '7f1a00200000      156   r-x  ld-linux-x86-64.so.2\n' +
          '7ffc8e000000      132   rw-  [stack]\n' +
          '7ffc8e1ff000        8   r-x  [vdso]',
          { lang: 'text', x: 480, y: 290, size: 14, visible: false },
        );
        const note1 = s.text('Each line is a VMA — the kernel\'s view of your address space', {
          x: 480, y: 530, size: 18, color: C.teal, visible: false,
        });
        return { title, output, note1 };
      },
      steps: [
        { say: '`pmap`{P-map} shows the memory map of a running process — essentially a parsed version of `/proc/pid/maps`{slash proc pid maps}.',
          do: (s, o) => o.title.fadeIn() },
        { say: 'Each line is a virtual memory area. You can see the program\'s own `.text`{dot text}, `.rodata`{dot ro-data}, and `.data`{dot data} segments, plus mapped shared libraries, the stack, and the vDSO.',
          do: (s, o) => o.output.fadeIn() },
        { say: 'Notice the permissions: `r-x`{R dash X} for code, `r--`{R dash dash} for read-only data, `rw-`{R-W dash} for writable data and stack. Every VMA in the kernel has exactly these attributes.',
          do: (s, o) => o.note1.fadeIn() },
      ],
    },

    /* ── 10. workout-elf ── */
    { id: 'workout-elf', kind: 'workout', title: 'Explore readelf output',
    say: 'Work it out.',
      prompt: 'Run `readelf -l /bin/ls` and find the `INTERP` program header. What path does it contain? Then find all `LOAD` segments and note their permissions. How many LOAD segments are there?',
      answer: { type: 'proof' },
      hints: [
        'Look for the line starting with INTERP — the path to the dynamic linker is printed right below it.',
        'LOAD segments have columns for Flags: R, E, W. Count every row whose Type is LOAD.',
      ],
      solution: [
        'The `INTERP` segment contains `/lib64/ld-linux-x86-64.so.2` (or a similar path). This is the dynamic linker the kernel loads first.',
        'Typical binaries have 4–5 `LOAD` segments: one `R E` for `.text`, one `R` for `.rodata`, one `RW` for `.data`/`.bss`, and sometimes a separate `R` for the ELF headers mapped at the start.',
        'The Flags column tells you exactly how each page will be mapped: `R E` means read-execute, `RW` means read-write.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 11. explain-dynamic ── */
    { id: 'explain-dynamic', kind: 'explain', title: 'Dynamic linking tradeoffs',
    say: 'Explain it back.',
      prompt: 'Compare static and dynamic linking. When would you choose each, and what are the security implications of shared libraries?',
      points: [
        'Static linking produces a self-contained binary — no runtime dependencies. It\'s ideal for minimal containers, embedded systems, or when deployment must work on any Linux version.',
        'Dynamic linking saves disk and memory: hundreds of programs share one copy of libc in physical RAM. Updates to a shared library fix every program at once.',
        'The PLT/GOT indirection in dynamic linking adds a small overhead on the first call to each function, but lazy binding amortizes this across the program\'s lifetime.',
        'Shared libraries are a security double edge: a patched libc protects all programs instantly, but a compromised library (or LD_PRELOAD injection) can hijack any dynamically-linked binary.',
      ],
    },
  ],
};
