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
        const procA = s.rect(60, 180, 180, 100, { fill: FILL.blue, radius: 10 });
        const procAL = s.text('Process A', { x: 150, y: 215, size: 22, color: C.blue });
        const procB = s.rect(720, 180, 180, 100, { fill: FILL.green, radius: 10 });
        const procBL = s.text('Process B', { x: 810, y: 215, size: 22, color: C.green });
        const sockA = s.text('fd 3', { x: 150, y: 265, size: 18, color: C.muted, font: 'mono', visible: false });
        const sockB = s.text('fd 4', { x: 810, y: 265, size: 18, color: C.muted, font: 'mono', visible: false });
        const link = s.arrow(240, 230, 720, 230, { color: C.purple, visible: false });
        const linkLabel = s.text('bidirectional byte stream', { x: 480, y: 210, size: 18, color: C.purple, visible: false });
        const types = s.text('Two families: AF_UNIX (local) and AF_INET (network)', {
          x: 480, y: 400, size: 22, color: C.yellow, visible: false });
        const note = s.text('A socket is just a file descriptor — read/write/close all work', {
          x: 480, y: 480, size: 20, color: C.muted, visible: false });
        return { procA, procAL, procB, procBL, sockA, sockB, link, linkLabel, types, note };
      },
      steps: [
        { say: 'A socket is a communication endpoint. Two processes each get one end.',
          do: (s, o) => s.all(o.procA.fadeIn(), o.procAL.fadeIn(), o.procB.fadeIn(), o.procBL.fadeIn()) },
        { say: 'Each end is just a file descriptor — you can `read`{read}, `write`{write}, and `close`{close} it like any file.',
          do: (s, o) => s.all(o.sockA.fadeIn(), o.sockB.fadeIn(), o.link.fadeIn(), o.linkLabel.fadeIn()) },
        { say: 'Linux supports two main families: `AF_UNIX`{A F unix} for local communication, and `AF_INET`{A F inet} for TCP/IP networking.',
          do: (s, o) => s.all(o.types.fadeIn(), o.note.fadeIn()) },
      ],
    },

    /* ── 2. tcp-flow ── */
    { id: 'tcp-flow', title: 'Server and client call flow',
      scene(s) {
        const serverTitle = s.text('Server', { x: 240, y: 50, size: 26, color: C.blue });
        const clientTitle = s.text('Client', { x: 720, y: 50, size: 26, color: C.green });
        const sCalls = [
          { label: 'socket()', y: 120 },
          { label: 'bind()', y: 190 },
          { label: 'listen()', y: 260 },
          { label: 'accept()', y: 330 },
        ];
        const cCalls = [
          { label: 'socket()', y: 120 },
          { label: 'connect()', y: 330 },
        ];
        const sNodes = sCalls.map(c =>
          s.text(c.label, { x: 240, y: c.y, size: 22, color: C.blue, font: 'mono', visible: false }));
        const sArrows = [];
        for (let i = 0; i < sCalls.length - 1; i++)
          sArrows.push(s.arrow(240, sCalls[i].y + 20, 240, sCalls[i + 1].y - 10, { color: C.muted, visible: false }));
        const cNodes = cCalls.map(c =>
          s.text(c.label, { x: 720, y: c.y, size: 22, color: C.green, font: 'mono', visible: false }));
        const cArrow = s.arrow(720, cCalls[0].y + 20, 720, cCalls[1].y - 10, { color: C.muted, visible: false });
        const meetArrow = s.arrow(680, 330, 290, 330, { color: C.yellow, visible: false });
        const meetLabel = s.text('connection established', { x: 480, y: 370, size: 18, color: C.yellow, visible: false });
        const dataNote = s.text('Both sides now send/recv on the connected fd', {
          x: 480, y: 450, size: 20, color: C.muted, visible: false });
        return { serverTitle, clientTitle, sNodes, sArrows, cNodes, cArrow, meetArrow, meetLabel, dataNote };
      },
      steps: [
        { say: 'The server calls `socket`{socket}, `bind`{bind}, `listen`{listen}, and then `accept`{accept} — four steps to be ready.',
          do: (s, o) => s.all(o.serverTitle.fadeIn(), ...o.sNodes.map(n => n.fadeIn()), ...o.sArrows.map(a => a.fadeIn())) },
        { say: 'The client only needs `socket`{socket} then `connect`{connect}. The kernel picks an ephemeral port.',
          do: (s, o) => s.all(o.clientTitle.fadeIn(), ...o.cNodes.map(n => n.fadeIn()), o.cArrow.fadeIn()) },
        { say: 'When `connect`{connect} reaches the server, `accept`{accept} returns a brand-new file descriptor for that connection.',
          do: (s, o) => s.all(o.meetArrow.fadeIn(), o.meetLabel.fadeIn()) },
        { say: 'Both sides now use `send`{send} and `recv`{recv} — or plain `read`{read} and `write`{write} — on the connected descriptor.',
          do: (s, o) => o.dataNote.fadeIn() },
      ],
    },

    /* ── 3. three-way ── */
    { id: 'three-way', title: 'TCP three-way handshake',
      scene(s) {
        const clientBar = s.rect(140, 60, 6, 460, { fill: FILL.green, radius: 2 });
        const serverBar = s.rect(814, 60, 6, 460, { fill: FILL.blue, radius: 2 });
        const cLabel = s.text('Client', { x: 143, y: 40, size: 22, color: C.green });
        const sLabel = s.text('Server', { x: 817, y: 40, size: 22, color: C.blue });
        const syn = s.arrow(155, 140, 805, 210, { color: C.yellow, visible: false });
        const synL = s.text('SYN  seq=x', { x: 480, y: 150, size: 20, color: C.yellow, visible: false });
        const synAck = s.arrow(805, 270, 155, 340, { color: C.purple, visible: false });
        const synAckL = s.text('SYN-ACK  seq=y, ack=x+1', { x: 480, y: 280, size: 20, color: C.purple, visible: false });
        const ack = s.arrow(155, 400, 805, 470, { color: C.green, visible: false });
        const ackL = s.text('ACK  ack=y+1', { x: 480, y: 410, size: 20, color: C.green, visible: false });
        const done = s.text('Connection ESTABLISHED', { x: 480, y: 550, size: 24, color: C.teal, visible: false });
        return { clientBar, serverBar, cLabel, sLabel, syn, synL, synAck, synAckL, ack, ackL, done };
      },
      steps: [
        { say: 'The TCP handshake starts when the client sends a SYN segment with its initial sequence number.',
          do: (s, o) => s.all(o.clientBar.fadeIn(), o.serverBar.fadeIn(), o.cLabel.fadeIn(), o.sLabel.fadeIn(), o.syn.fadeIn(), o.synL.fadeIn()) },
        { say: 'The server replies with SYN-ACK — its own sequence number plus an acknowledgment of the client\'s.',
          do: (s, o) => s.all(o.synAck.fadeIn(), o.synAckL.fadeIn()) },
        { say: 'The client sends the final ACK. Three packets, three ways — the connection is now established.',
          do: (s, o) => s.all(o.ack.fadeIn(), o.ackL.fadeIn(), o.done.fadeIn()) },
      ],
    },

    /* ── 4. try-socket ── */
    { id: 'try-socket', kind: 'try', title: 'Which call blocks?',
    say: 'Your turn.',
      prompt: 'A TCP server calls `socket`{socket}, `bind`{bind}, `listen`{listen}, `accept`{accept} in order. Which of these calls blocks until a client connects?',
      answer: { type: 'choice', value: 'accept' },
      choices: [
        { id: 'bind', label: 'bind()', why: 'No — bind just assigns an address. It returns immediately.' },
        { id: 'listen', label: 'listen()', why: 'No — listen marks the socket passive and sets the backlog. It returns immediately.' },
        { id: 'accept', label: 'accept()', why: 'Correct — accept sleeps until a client completes the three-way handshake.' },
        { id: 'socket', label: 'socket()', why: 'No — socket just creates the file descriptor. It returns immediately.' },
      ],
      hint: 'Three of these calls configure the socket. Only one waits for an external event.',
      solution: ['`accept`{accept} blocks the server in a wait queue until a fully-connected client appears on the backlog. The other three calls — `socket`{socket}, `bind`{bind}, `listen`{listen} — return immediately.'],
    },

    /* ── 5. unix-domain ── */
    { id: 'unix-domain', title: 'Unix-domain sockets',
      scene(s) {
        const kernel = s.rect(200, 100, 560, 200, { fill: FILL.red, radius: 12 });
        const kLabel = s.text('Kernel', { x: 480, y: 130, size: 24, color: C.red });
        const procA = s.rect(60, 400, 160, 80, { fill: FILL.blue, radius: 8 });
        const procAL = s.text('Process A', { x: 140, y: 430, size: 20, color: C.blue });
        const procB = s.rect(740, 400, 160, 80, { fill: FILL.green, radius: 8 });
        const procBL = s.text('Process B', { x: 820, y: 430, size: 20, color: C.green });
        const sockFile = s.text('/tmp/my.sock', { x: 480, y: 220, size: 22, color: C.orange, font: 'mono', visible: false });
        const arrA = s.arrow(140, 400, 380, 240, { color: C.blue, visible: false });
        const arrB = s.arrow(820, 400, 580, 240, { color: C.green, visible: false });
        const noNet = s.text('No TCP/IP stack — data stays in kernel buffers', {
          x: 480, y: 530, size: 22, color: C.yellow, visible: false });
        const perf = s.text('~2× faster than loopback TCP for local IPC', {
          x: 480, y: 575, size: 18, color: C.muted, visible: false });
        return { kernel, kLabel, procA, procAL, procB, procBL, sockFile, arrA, arrB, noNet, perf };
      },
      steps: [
        { say: 'Unix-domain sockets use a filesystem path instead of an IP address and port.',
          do: (s, o) => s.all(o.kernel.fadeIn(), o.kLabel.fadeIn(), o.procA.fadeIn(), o.procAL.fadeIn(), o.procB.fadeIn(), o.procBL.fadeIn(), o.sockFile.fadeIn(), o.arrA.fadeIn(), o.arrB.fadeIn()) },
        { say: 'Data never touches the network stack — it is copied directly between kernel buffers. That makes them roughly twice as fast as loopback TCP.',
          do: (s, o) => s.all(o.noNet.fadeIn(), o.perf.fadeIn()) },
      ],
    },

    /* ── 6. sk-buff ── */
    { id: 'sk-buff', title: 'sk_buff: the packet buffer',
      scene(s) {
        const buf = s.rect(180, 100, 600, 300, { fill: FILL.purple, radius: 12 });
        const title = s.text('struct sk_buff', { x: 480, y: 80, size: 26, color: C.purple, font: 'mono' });
        const fields = [
          { label: 'head', y: 150, desc: 'start of allocated buffer' },
          { label: 'data', y: 200, desc: 'start of current payload' },
          { label: 'tail', y: 250, desc: 'end of current payload' },
          { label: 'end',  y: 300, desc: 'end of allocated buffer' },
        ];
        const fLabels = fields.map(f =>
          s.text(f.label, { x: 280, y: f.y, size: 20, color: C.yellow, font: 'mono', visible: false }));
        const fDescs = fields.map(f =>
          s.text(f.desc, { x: 540, y: f.y, size: 18, color: C.muted, visible: false }));
        const layerNote = s.text('Each network layer adjusts data/tail pointers — zero copy between layers', {
          x: 480, y: 460, size: 20, color: C.teal, visible: false });
        const metaNote = s.text('Also carries: protocol, device, timestamp, checksum', {
          x: 480, y: 510, size: 18, color: C.muted, visible: false });
        return { buf, title, fLabels, fDescs, layerNote, metaNote };
      },
      steps: [
        { say: '`sk_buff`{S K buff} is the kernel\'s packet buffer structure — every packet in flight lives inside one.',
          do: (s, o) => s.all(o.buf.fadeIn(), o.title.fadeIn()) },
        { say: 'Four pointers — `head`{head}, `data`{data}, `tail`{tail}, `end`{end} — delimit the allocated region and the current payload.',
          do: (s, o) => s.all(...o.fLabels.map(l => l.fadeIn()), ...o.fDescs.map(d => d.fadeIn())) },
        { say: 'As a packet moves between network layers, the kernel adjusts `data`{data} and `tail`{tail} instead of copying. This means zero-copy header manipulation.',
          do: (s, o) => s.all(o.layerNote.fadeIn(), o.metaNote.fadeIn()) },
      ],
    },

    /* ── 7. blanks-socket ── */
    { id: 'blanks-socket', kind: 'blanks', title: 'Socket concepts',
    say: 'Fill in the blanks.',
      prompt: 'Fill in the blanks about sockets.',
      lines: [
      ["The server calls ", { id: "b1", answer: { type: "text", value: "accept", accept: ["accept"] }, width: 4 }, " to wait for connections."],
      ["Unix-domain sockets use ", { id: "b2", answer: { type: "text", value: "file paths", accept: ["file paths","pathnames","paths"] }, width: 6 }, " instead of IP addresses."],
      ["The kernel packet buffer is ", { id: "b3", answer: { type: "text", value: "sk_buff", accept: ["sk_buff","skb"] }, width: 5 }, "."],
    ],
      solution: [
        '`accept`{accept} blocks until a client completes the three-way handshake and a connection is dequeued from the backlog.',
        'Unix-domain sockets use **file paths** (e.g. `/tmp/my.sock`) as their address.',
        '`sk_buff`{S K buff} holds every in-flight packet, with head/data/tail/end pointers for zero-copy layer traversal.',
      ],
    },

    /* ── 8. send-recv ── */
    { id: 'send-recv', title: 'Send and receive queues',
      scene(s) {
        const procA = s.rect(40, 200, 150, 80, { fill: FILL.blue, radius: 8 });
        const procAL = s.text('Sender', { x: 115, y: 230, size: 20, color: C.blue });
        const procB = s.rect(770, 200, 150, 80, { fill: FILL.green, radius: 8 });
        const procBL = s.text('Receiver', { x: 845, y: 230, size: 20, color: C.green });
        const sockA = s.rect(220, 150, 220, 180, { fill: FILL.orange, radius: 8, visible: false });
        const sockAL = s.text('Socket A', { x: 330, y: 170, size: 18, color: C.orange, visible: false });
        const sqA = s.text('send queue', { x: 330, y: 210, size: 16, color: C.muted, font: 'mono', visible: false });
        const rqA = s.text('recv queue', { x: 330, y: 250, size: 16, color: C.muted, font: 'mono', visible: false });
        const sockB = s.rect(520, 150, 220, 180, { fill: FILL.orange, radius: 8, visible: false });
        const sockBL = s.text('Socket B', { x: 630, y: 170, size: 18, color: C.orange, visible: false });
        const sqB = s.text('send queue', { x: 630, y: 210, size: 16, color: C.muted, font: 'mono', visible: false });
        const rqB = s.text('recv queue', { x: 630, y: 250, size: 16, color: C.muted, font: 'mono', visible: false });
        const dataArr = s.arrow(330, 290, 630, 290, { color: C.yellow, visible: false });
        const note = s.text('send() copies to send queue → kernel transmits → arrives in recv queue', {
          x: 480, y: 420, size: 18, color: C.yellow, visible: false });
        const blockNote = s.text('recv() blocks if the receive queue is empty', {
          x: 480, y: 470, size: 18, color: C.muted, visible: false });
        return { procA, procAL, procB, procBL, sockA, sockAL, sqA, rqA, sockB, sockBL, sqB, rqB, dataArr, note, blockNote };
      },
      steps: [
        { say: 'Every socket has two kernel-managed queues: a send queue and a receive queue.',
          do: (s, o) => s.all(o.procA.fadeIn(), o.procAL.fadeIn(), o.procB.fadeIn(), o.procBL.fadeIn(), o.sockA.fadeIn(), o.sockAL.fadeIn(), o.sqA.fadeIn(), o.rqA.fadeIn(), o.sockB.fadeIn(), o.sockBL.fadeIn(), o.sqB.fadeIn(), o.rqB.fadeIn()) },
        { say: '`send`{send} copies data into the sender\'s send queue. The kernel transmits it and it appears in the receiver\'s receive queue.',
          do: (s, o) => s.all(o.dataArr.fadeIn(), o.note.fadeIn()) },
        { say: '`recv`{recv} blocks if the receive queue is empty — the process sleeps until data arrives.',
          do: (s, o) => o.blockNote.fadeIn() },
      ],
    },

    /* ── 9. workout-socket ── */
    { id: 'workout-socket', kind: 'workout', title: 'Echo server pseudocode',
    say: 'Work it out.',
      prompt: 'Write pseudocode for a TCP echo server: it accepts one connection and echoes back whatever the client sends, until the client disconnects. Use the socket API calls we covered.',
      answer: { type: 'proof' },
      hints: [
        'Start with socket(), bind(), listen(), accept().',
        'After accept(), loop: recv() data, then send() it back.',
        'Stop the loop when recv() returns 0 (client closed).',
      ],
      solution: [
        '```\nfd = socket(AF_INET, SOCK_STREAM, 0)\nbind(fd, addr)\nlisten(fd, backlog)\nclient = accept(fd)\nloop:\n  n = recv(client, buf, size)\n  if n == 0: break\n  send(client, buf, n)\nclose(client)\nclose(fd)\n```',
        'The key insight: `accept`{accept} returns a **new** file descriptor for the connection. The original `fd`{fd} keeps listening for more clients.',
      ],
      rubric: ['Check your answer against the solution.'],
    },

    /* ── 10. explain-sockets ── */
    { id: 'explain-sockets', kind: 'explain', title: 'Unix-domain vs TCP sockets',
    say: 'Explain it back.',
      prompt: 'Compare Unix-domain sockets and TCP sockets. When would you choose each?',
      points: [
        'Unix-domain sockets bypass the TCP/IP stack entirely — no routing, checksumming, or segmentation — making them roughly twice as fast for local IPC.',
        'TCP sockets work across machines over a network, which Unix-domain sockets cannot do.',
        'Unix-domain sockets use filesystem paths for addresses and support passing file descriptors and credentials between processes — features TCP lacks.',
        'Choose Unix-domain for same-host services (databases, display servers like Wayland). Choose TCP when processes may be on different hosts or when you need standard network protocols.',
      ],
    },
  ],
};
