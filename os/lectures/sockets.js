import { C, FILL } from '../../lectern/src/core/stage.js';

export default {
  id: 'sockets',
  title: 'Sockets',
  goals: [
    'Understand the socket API as a file-descriptor endpoint for communication',
    'Distinguish Unix-domain sockets from TCP/IP sockets',
    'Trace the TCP three-way handshake: SYN, SYN-ACK, ACK',
    'Know what sk_buff is and why the kernel uses it',
  ],
  beats: [
    /* ── 1. socket-concept ── */
    { id: 'socket-concept', title: 'What is a socket?',
      scene(s) {
        const procA = s.rect(60, 170, 200, 120, { color: C.blue, fill: FILL.blue, radius: 10 });
        const procAL = s.text('Process A', { x: 160, y: 205, size: 28, color: C.blue });
        const procB = s.rect(700, 170, 200, 120, { color: C.green, fill: FILL.green, radius: 10 });
        const procBL = s.text('Process B', { x: 800, y: 205, size: 28, color: C.green });
        const fdA = s.text('fd 3', { x: 160, y: 252, size: 28, color: C.muted, font: 'mono', visible: false });
        const fdB = s.text('fd 4', { x: 800, y: 252, size: 28, color: C.muted, font: 'mono', visible: false });
        const toB = s.arrow(262, 215, 698, 215, { color: C.purple, visible: false });
        const toA = s.arrow(698, 250, 262, 250, { color: C.purple, visible: false });
        const linkLabel = s.text('bidirectional byte stream', { x: 480, y: 172, size: 28, color: C.purple, visible: false });
        const fdNote = s.text('Each end is a file descriptor: read, write, close work', {
          x: 480, y: 350, size: 28, color: C.ink, visible: false });
        const unix = s.text('AF_UNIX: two processes on the same machine', { x: 480, y: 440, size: 28, color: C.teal, visible: false });
        const inet = s.text('AF_INET / AF_INET6: TCP/IP across a network', { x: 480, y: 500, size: 28, color: C.orange, visible: false });
        return { procA, procAL, procB, procBL, fdA, fdB, toB, toA, linkLabel, fdNote, unix, inet };
      },
      steps: [
        { say: 'A socket is one endpoint of a communication channel. Process A holds one end, process B the other, and bytes flow both ways.',
          do: (s, o) => s.all(o.toB.fadeIn(), o.toA.fadeIn(), o.linkLabel.fadeIn()) },
        { say: 'To each process, its end is just a file descriptor, so `read`{read}, `write`{write}, and `close`{close} work on it like on any file.',
          do: (s, o) => s.all(o.fdA.fadeIn(), o.fdB.fadeIn(), o.fdNote.fadeIn()) },
        { say: 'The address family says where the other end can be. `AF_UNIX`{A F unix} connects processes on the same machine; `AF_INET`{A F inet} and `AF_INET6`{A F inet six} carry TCP/IP across a network.',
          do: (s, o) => s.all(o.unix.fadeIn(), o.inet.fadeIn({ delay: 300 })) },
      ],
    },

    /* ── 2. tcp-flow ── */
    { id: 'tcp-flow', title: 'Server and client call flow',
      scene(s) {
        const serverTitle = s.text('Server', { x: 240, y: 60, size: 30, color: C.blue, visible: false });
        const clientTitle = s.text('Client', { x: 720, y: 60, size: 30, color: C.green, visible: false });
        const sCalls = [
          { label: 'socket()', y: 125 },
          { label: 'bind()', y: 200 },
          { label: 'listen()', y: 275 },
          { label: 'accept()', y: 350 },
        ];
        const cCalls = [
          { label: 'socket()', y: 125 },
          { label: 'connect()', y: 350 },
        ];
        const sNodes = sCalls.map(c =>
          s.text(c.label, { x: 240, y: c.y, size: 28, color: C.blue, font: 'mono', visible: false }));
        const sArrows = [];
        for (let i = 0; i < sCalls.length - 1; i++)
          sArrows.push(s.arrow(240, sCalls[i].y + 22, 240, sCalls[i + 1].y - 22, { color: C.muted, visible: false }));
        const cNodes = cCalls.map(c =>
          s.text(c.label, { x: 720, y: c.y, size: 28, color: C.green, font: 'mono', visible: false }));
        const cArrow = s.arrow(720, cCalls[0].y + 22, 720, cCalls[1].y - 22, { color: C.muted, visible: false });
        const portNote = s.text('kernel picks a port', { x: 720, y: 400, size: 28, color: C.muted, visible: false });
        const meetArrow = s.arrow(632, 350, 318, 350, { color: C.yellow, visible: false });
        const meetLabel = s.text('handshake (kernels)', { x: 475, y: 316, size: 28, color: C.yellow, visible: false });
        const newFd = s.text('returns new fd 4', { x: 240, y: 400, size: 28, color: C.yellow, visible: false });
        const dataNote = s.text('Both sides now send/recv on the connected fd', {
          x: 480, y: 490, size: 28, color: C.ink, visible: false });
        return { serverTitle, clientTitle, sNodes, sArrows, cNodes, cArrow, portNote, meetArrow, meetLabel, newFd, dataNote };
      },
      steps: [
        { say: 'The server calls `socket`{socket}, `bind`{bind} to claim an address and port, `listen`{listen} to start queueing connections, and then `accept`{accept}.',
          do: (s, o) => s.all(o.serverTitle.fadeIn(), ...o.sNodes.map(n => n.fadeIn()), ...o.sArrows.map(a => a.fadeIn())) },
        { say: 'The client only needs `socket`{socket} then `connect`{connect}. It doesn\'t need to call `bind`{bind}: at `connect`{connect} the kernel picks a free ephemeral port for it.',
          do: (s, o) => s.all(o.clientTitle.fadeIn(), ...o.cNodes.map(n => n.fadeIn()), o.cArrow.fadeIn(), o.portNote.fadeIn()) },
        { say: '`connect`{connect} runs the TCP handshake with the server\'s kernel. Then `accept`{accept} returns a brand-new file descriptor for that one connection.',
          do: (s, o) => s.all(o.meetArrow.fadeIn(), o.meetLabel.fadeIn(), o.newFd.fadeIn({ delay: 400 })) },
        { say: 'Both sides now use `send`{send} and `recv`{recv}, or plain `read`{read} and `write`{write}, on the connected descriptor.',
          do: (s, o) => o.dataNote.fadeIn() },
      ],
    },

    /* ── 3. three-way ── */
    { id: 'three-way', title: 'TCP three-way handshake',
      scene(s) {
        const clientBar = s.rect(140, 85, 6, 395, { color: C.green, fill: FILL.green, radius: 2 });
        const serverBar = s.rect(814, 85, 6, 395, { color: C.blue, fill: FILL.blue, radius: 2 });
        const cLabel = s.text('Client', { x: 143, y: 58, size: 28, color: C.green });
        const sLabel = s.text('Server', { x: 817, y: 58, size: 28, color: C.blue });
        const syn = s.arrow(155, 130, 805, 200, { color: C.yellow, visible: false });
        const synL = s.text('SYN  seq=x', { x: 480, y: 125, size: 28, color: C.yellow, visible: false });
        const synAck = s.arrow(805, 250, 155, 320, { color: C.purple, visible: false });
        const synAckL = s.text('SYN-ACK  seq=y, ack=x+1', { x: 480, y: 245, size: 28, color: C.purple, visible: false });
        const ack = s.arrow(155, 370, 805, 440, { color: C.green, visible: false });
        const ackL = s.text('ACK  ack=y+1', { x: 480, y: 365, size: 28, color: C.green, visible: false });
        const done = s.text('Both sides: ESTABLISHED', { x: 480, y: 530, size: 28, color: C.green, visible: false });
        return { clientBar, serverBar, cLabel, sLabel, syn, synL, synAck, synAckL, ack, ackL, done };
      },
      steps: [
        { say: 'Time runs down these two lines. The client opens with a SYN segment carrying its initial sequence number; call it x.',
          do: (s, o) => s.all(o.syn.draw(), o.synL.fadeIn()) },
        { say: 'The server answers with SYN-ACK: its own initial sequence number y, and an acknowledgment of x plus one, the next byte it expects.',
          do: (s, o) => s.all(o.synAck.draw(), o.synAckL.fadeIn()) },
        { say: 'The client acknowledges y plus one. Three segments in all, hence three-way, and both sides are now established.',
          do: (s, o) => s.all(o.ack.draw(), o.ackL.fadeIn(), o.done.fadeIn({ delay: 500 })) },
      ],
    },

    /* ── 4. try-socket ── */
    { id: 'try-socket', kind: 'try', title: 'Which call blocks?',
    say: 'Your turn.',
      prompt: 'A TCP server calls `socket`, `bind`, `listen`, `accept` in that order. Which of these calls blocks until a client connects?',
      answer: { type: 'choice', value: 'accept' },
      choices: [
        { id: 'bind', label: 'bind()', why: 'No: bind only attaches an address and port to the socket, then returns.' },
        { id: 'listen', label: 'listen()', why: 'No: listen marks the socket passive and sizes its queue. From then on the kernel answers handshakes by itself, but listen returns at once.' },
        { id: 'accept', label: 'accept()', why: 'Right: accept sleeps until a client has completed the three-way handshake, then returns a new descriptor for that connection.' },
        { id: 'socket', label: 'socket()', why: 'No: socket only creates the descriptor, then returns.' },
      ],
      hint: 'Three of these calls configure the socket. Only one waits for an external event.',
      solution: [
        '`accept` puts the server to sleep until the kernel has a fully established connection waiting in the listening socket\'s accept queue; then it returns a new descriptor for that connection. If a client finished the handshake earlier, `accept` returns at once.',
        'The other three calls only set things up and return immediately: `socket` creates the descriptor, `bind` assigns the address, `listen` marks the socket passive and sizes its queue. The kernel runs the handshake by itself once `listen` has been called.',
      ],
    },

    /* ── 5. unix-domain ── */
    { id: 'unix-domain', title: 'Unix-domain sockets',
      scene(s) {
        const kernel = s.rect(180, 50, 600, 260, { color: C.red, fill: FILL.red, radius: 12 });
        const kLabel = s.text('Kernel', { x: 480, y: 85, size: 28, color: C.red });
        const procA = s.rect(60, 370, 180, 80, { color: C.blue, fill: FILL.blue, radius: 8 });
        const procAL = s.text('Process A', { x: 150, y: 410, size: 28, color: C.blue });
        const procB = s.rect(720, 370, 180, 80, { color: C.green, fill: FILL.green, radius: 8 });
        const procBL = s.text('Process B', { x: 810, y: 410, size: 28, color: C.green });
        const sockFile = s.text('/tmp/my.sock', { x: 480, y: 150, size: 28, color: C.orange, font: 'mono', visible: false });
        const arrA = s.arrow(180, 368, 372, 174, { color: C.blue, visible: false });
        const arrB = s.arrow(780, 368, 588, 174, { color: C.green, visible: false });
        const queue = s.rect(320, 215, 320, 60, { color: C.yellow, fill: FILL.yellow, radius: 8, visible: false });
        const queueL = s.text('B\'s receive queue', { x: 480, y: 245, size: 28, color: C.yellow, visible: false });
        const dataA = s.arrow(200, 368, 336, 280, { color: C.yellow, visible: false });
        const dataB = s.arrow(624, 280, 760, 368, { color: C.yellow, visible: false });
        const noNet = s.text('No TCP/IP: no headers, checksums, or routing', {
          x: 480, y: 495, size: 28, color: C.yellow, visible: false });
        const perf = s.text('Often about 2× faster than loopback TCP', {
          x: 480, y: 545, size: 28, color: C.muted, visible: false });
        return { kernel, kLabel, procA, procAL, procB, procBL, sockFile, arrA, arrB, queue, queueL, dataA, dataB, noNet, perf };
      },
      steps: [
        { say: 'A Unix-domain socket is addressed by a filesystem path, not an IP address and port. Both processes name the same path. The file holds no data; it is only a name to meet at.',
          do: (s, o) => s.all(o.sockFile.fadeIn(), o.arrA.draw(), o.arrB.draw()) },
        { say: 'When A sends, the kernel copies the bytes straight onto B\'s receive queue. No TCP or IP headers, no checksums, no routing.',
          do: (s, o) => s.all(o.arrA.fadeOut(), o.arrB.fadeOut(), o.queue.fadeIn(), o.queueL.fadeIn(), o.dataA.draw({ delay: 300 }), o.dataB.draw({ delay: 900 }), o.noNet.fadeIn({ delay: 900 })) },
        { say: 'Skipping the network stack makes local traffic cheaper: often about twice the throughput of TCP over loopback.',
          do: (s, o) => o.perf.fadeIn() },
      ],
    },

    /* ── 6. sk-buff ── */
    { id: 'sk-buff', title: 'sk_buff: the packet buffer',
      scene(s) {
        const sbox = s.rect(300, 50, 360, 64, { color: C.purple, fill: FILL.purple, radius: 10, visible: false });
        const title = s.text('struct sk_buff', { x: 480, y: 82, size: 28, color: C.purple, font: 'mono', visible: false });
        const headroom = s.rect(120, 230, 240, 70, { color: C.muted, dash: true, visible: false });
        const headroomL = s.text('headroom', { x: 240, y: 265, size: 28, color: C.muted, visible: false });
        const payload = s.rect(360, 230, 260, 70, { color: C.purple, fill: FILL.purple, visible: false });
        const payloadL = s.text('payload', { x: 490, y: 265, size: 28, color: C.purple, visible: false });
        const tailroom = s.rect(620, 230, 220, 70, { color: C.muted, dash: true, visible: false });
        const tailroomL = s.text('tailroom', { x: 730, y: 265, size: 28, color: C.muted, visible: false });
        const ptrs = [
          { label: 'head', x: 120 },
          { label: 'data', x: 360 },
          { label: 'tail', x: 620 },
          { label: 'end', x: 840 },
        ];
        const pArrows = ptrs.map(p => s.arrow(p.x, 350, p.x, 306, { color: C.yellow, visible: false }));
        const pLabels = ptrs.map(p => s.text(p.label, { x: p.x, y: 378, size: 28, color: C.yellow, font: 'mono', visible: false }));
        const hdr = s.rect(280, 230, 80, 70, { color: C.teal, fill: FILL.teal, visible: false });
        const hdrL = s.text('TCP', { x: 320, y: 265, size: 28, color: C.teal, font: 'mono', visible: false });
        const layerNote = s.text('New header: move data back. The payload is never copied.', {
          x: 480, y: 460, size: 28, color: C.teal, visible: false });
        const metaNote = s.text('Also stores: protocol, device, timestamp, checksum', {
          x: 480, y: 520, size: 28, color: C.muted, visible: false });
        const fieldsNote = s.text('fields of struct sk_buff, pointing into its data buffer', {
          x: 480, y: 418, size: 24, color: C.yellow, visible: false });
        return { sbox, title, headroom, headroomL, payload, payloadL, tailroom, tailroomL, pArrows, pLabels, fieldsNote, hdr, hdrL, layerNote, metaNote };
      },
      steps: [
        { say: 'Every packet in flight lives in an `sk_buff`{S K buff}. The struct describes the packet; its bytes sit in one data buffer, with spare room before and after the payload.',
          do: (s, o) => s.all(o.sbox.fadeIn(), o.title.fadeIn(), o.headroom.fadeIn({ delay: 300 }), o.headroomL.fadeIn({ delay: 300 }), o.payload.fadeIn({ delay: 300 }), o.payloadL.fadeIn({ delay: 300 }), o.tailroom.fadeIn({ delay: 300 }), o.tailroomL.fadeIn({ delay: 300 })) },
        { say: 'Four fields of the struct mark that buffer. `head`{head} and `end`{end} bound the whole allocation; `data`{data} and `tail`{tail} bound the bytes in use right now. On 64-bit kernels `tail`{tail} and `end`{end} are stored as offsets from `head`{head}.',
          do: (s, o) => s.all(o.fieldsNote.fadeIn(), s.stagger(o.pArrows.map((a, i) => () => s.all(a.fadeIn(), o.pLabels[i].fadeIn())), 250)) },
        { say: 'On the way down the stack, each layer adds its header by moving `data`{data} back into the headroom, with `skb_push`{S K B push}. On the way up, `skb_pull`{S K B pull} moves it forward. The payload is never copied.',
          do: (s, o) => s.all(
            o.headroom.resize(120, 230, 160, 70), o.headroomL.moveTo(200, 265),
            o.pArrows[1].setEnds(280, 350, 280, 306), o.pLabels[1].moveTo(280, 378),
            o.hdr.fadeIn({ delay: 400 }), o.hdrL.fadeIn({ delay: 400 }), o.layerNote.fadeIn({ delay: 600 })) },
        { say: 'The struct also carries what the stack needs to know about the packet: its protocol, the network device, a timestamp, and checksum state.',
          do: (s, o) => o.metaNote.fadeIn() },
      ],
    },

    /* ── 7. blanks-socket ── */
    { id: 'blanks-socket', kind: 'blanks', title: 'Socket concepts',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about sockets.',
      lines: [
      ['\\text{The server calls }', { id: 'b1', answer: { type: 'text', value: 'accept', accept: ['accept', 'accept()'] }, width: 4 }, '\\text{ to wait for a connection.}'],
      ['\\text{Unix-domain sockets are addressed by }', { id: 'b2', answer: { type: 'text', value: 'file paths', accept: ['file paths', 'file path', 'paths', 'path', 'pathnames', 'pathname', 'filesystem paths', 'filesystem path'] }, width: 6 }, '\\text{, not IP addresses.}'],
      ['\\text{The kernel keeps each packet in a struct named }', { id: 'b3', answer: { type: 'text', value: 'sk_buff', accept: ['sk_buff', 'struct sk_buff', 'skb'] }, width: 5 }, '\\text{.}'],
    ],
      solution: [
        '`accept` sleeps until a client has completed the three-way handshake, then takes that connection off the accept queue and returns a new descriptor for it.',
        'Unix-domain sockets are addressed by **file paths** such as `/tmp/my.sock`. The path is only a meeting point; no data is stored in the file.',
        '`sk_buff` describes one packet. Its `head`, `data`, `tail` and `end` fields let each layer add or strip headers by moving them instead of copying the payload. (On 64-bit kernels `tail` and `end` are stored as offsets from `head`.)',
      ],
    },

    /* ── 8. send-recv ── */
    { id: 'send-recv', title: 'TCP send and receive queues',
      scene(s) {
        const procA = s.rect(40, 195, 140, 80, { color: C.blue, fill: FILL.blue, radius: 8 });
        const procAL = s.text('Sender', { x: 110, y: 235, size: 28, color: C.blue });
        const procB = s.rect(775, 295, 145, 80, { color: C.green, fill: FILL.green, radius: 8 });
        const procBL = s.text('Receiver', { x: 847, y: 335, size: 28, color: C.green });
        const sock = (x, name) => [
          s.rect(x, 130, 200, 270, { color: C.orange, fill: FILL.orange, radius: 10, visible: false }),
          s.text(name, { x: x + 100, y: 165, size: 28, color: C.orange, visible: false }),
          s.rect(x + 15, 200, 170, 70, { color: C.muted, radius: 6, visible: false }),
          s.text('send queue', { x: x + 100, y: 235, size: 28, color: C.muted, visible: false }),
          s.rect(x + 15, 300, 170, 70, { color: C.muted, radius: 6, visible: false }),
          s.text('recv queue', { x: x + 100, y: 335, size: 28, color: C.muted, visible: false }),
        ];
        const A = sock(230, 'TCP socket A');
        const B = sock(530, 'TCP socket B');
        const sendArr = s.arrow(182, 235, 243, 235, { color: C.blue, visible: false });
        const dataArr = s.arrow(417, 240, 543, 330, { color: C.yellow, visible: false });
        const recvArr = s.arrow(717, 335, 773, 335, { color: C.green, visible: false });
        const note = s.text('TCP send() returns once the bytes are in the send queue', {
          x: 480, y: 460, size: 28, color: C.yellow, visible: false });
        const blockNote = s.text('recv() sleeps while the receive queue is empty', {
          x: 480, y: 520, size: 28, color: C.green, visible: false });
        return { procA, procAL, procB, procBL, A, B, sendArr, dataArr, recvArr, note, blockNote };
      },
      steps: [
        { say: 'Every TCP socket has two kernel-managed queues: a send queue for outgoing bytes and a receive queue for incoming ones. A Unix-domain send skips its own send queue and goes straight to the peer\'s receive queue.',
          do: (s, o) => s.all(...o.A.map(m => m.fadeIn()), ...o.B.map(m => m.fadeIn({ delay: 200 }))) },
        { say: 'On a TCP socket, `send`{send} copies your bytes into socket A\'s send queue and returns. The kernel transmits them later, and they land in socket B\'s receive queue.',
          do: (s, o) => s.all(o.A[2].recolor(C.yellow), o.A[3].recolor(C.yellow), o.B[4].recolor(C.yellow), o.B[5].recolor(C.yellow),
            o.sendArr.draw(), o.dataArr.draw({ delay: 500 }), o.note.fadeIn({ delay: 300 })) },
        { say: '`recv`{recv} takes bytes from that receive queue. If it is empty, the receiver sleeps until data arrives.',
          do: (s, o) => s.all(o.recvArr.draw(), o.blockNote.fadeIn()) },
      ],
    },

    /* ── 9. workout-socket ── */
    { id: 'workout-socket', kind: 'workout', title: 'Echo server pseudocode',
    say: 'Work it out.',
      prompt: 'Write pseudocode for a TCP echo server: it accepts one connection and echoes back whatever the client sends, until the client disconnects. Use the socket API calls we covered.',
      answer: { type: 'proof', noun: 'pseudocode' },
      hints: [
        'Set up the listening socket first: `socket`, `bind`, `listen`, then `accept`.',
        'After `accept`, loop on the descriptor it returned: `recv` some bytes, then `send` the same bytes back.',
        'Stop the loop when `recv` returns 0: the client closed its end.',
      ],
      solution: [
        '```\nlfd = socket(AF_INET, SOCK_STREAM, 0)\nbind(lfd, addr)          // address and port\nlisten(lfd, backlog)\ncfd = accept(lfd)         // sleeps until a client connects\nloop:\n  n = recv(cfd, buf, size)\n  if n == 0: break        // client closed (n < 0: error)\n  send(cfd, buf, n)       // real code loops until all n bytes are sent\nclose(cfd)\nclose(lfd)\n```',
        'The key point: `accept` returns a **new** descriptor for this one connection. All the data moves on `cfd`; the listening descriptor `lfd` never carries data and could accept more clients.',
      ],
      rubric: [
        'create, bind and listen on one socket before calling accept?',
        'recv and send on the descriptor accept returned, not on the listening one?',
        'stop when recv returns 0?',
        'close both descriptors at the end?',
      ],
    },

    /* ── 10. explain-sockets ── */
    { id: 'explain-sockets', kind: 'explain', title: 'Unix-domain vs TCP sockets',
    say: 'Explain it back.',
      prompt: 'Compare Unix-domain sockets and TCP sockets. When would you choose each?',
      points: [
        'Unix-domain sockets skip the TCP/IP stack: no headers, checksums, routing or retransmission. The kernel moves bytes straight to the peer\'s receive queue, so local traffic is cheaper, often about twice loopback TCP\'s throughput.',
        'TCP sockets reach other machines over a network; Unix-domain sockets only connect processes on the same host.',
        'Unix-domain sockets are addressed by filesystem paths, so file permissions can guard them, and they can pass open file descriptors (`SCM_RIGHTS`) and sender credentials between processes, which TCP cannot.',
        'Choose Unix-domain for same-host services (a local PostgreSQL connection, the Wayland display server). Choose TCP when the peer may be on another host.',
      ],
    },
  ],
};
