/**
 * Dependency-free syntax highlighter for lectern code blocks and inline code.
 *
 * Languages: 'c' (C/C++), 'sh' (shell commands/prompts), 'asm' (AArch64 assembly), 'plain' / 'strace' (no highlighting).
 *
 *   highlight(source, lang)  → HTML string with <span class="hl-*"> tokens
 *   highlightLine(source, lang) → same, for a single line (no trailing newline handling)
 *
 * Token classes: hl-kw (keyword), hl-ty (type), hl-str (string), hl-esc (escape inside string),
 * hl-num (number), hl-cmt (comment), hl-pp (preprocessor), hl-fn (function call), hl-pun (punctuation).
 * Colors are CSS variables in lectern/css/tokens.css (light + dark).
 *
 * This module is pure (no DOM) and runs in Node for tests and in the browser for rendering.
 */

const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const span = (cls, text) => `<span class="${cls}">${esc(text)}</span>`;

// ---- C / C++ ----

const C_KEYWORDS = new Set([
  'auto', 'break', 'case', 'const', 'continue', 'default', 'do', 'else', 'enum', 'extern',
  'for', 'goto', 'if', 'inline', 'register', 'restrict', 'return', 'sizeof', 'static',
  'struct', 'switch', 'typedef', 'union', 'volatile', 'while',
  // C11+
  '_Atomic', '_Bool', '_Noreturn', '_Static_assert', '_Thread_local',
  // common extensions / Linux kernel
  'NULL', 'true', 'false', 'module_init', 'module_exit',
  'MODULE_LICENSE', 'EXPORT_SYMBOL', 'EXPORT_SYMBOL_GPL',
]);

const C_TYPES = new Set([
  'void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned',
  'size_t', 'ssize_t', 'pid_t', 'off_t', 'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t',
  'int8_t', 'int16_t', 'int32_t', 'int64_t', 'uintptr_t', 'intptr_t', 'ptrdiff_t',
  'bool', 'FILE', 'DIR',
  // kernel types
  'atomic_t', 'spinlock_t', 'mutex', 'rwlock_t', 'seqlock_t',
  'task_struct', 'mm_struct', 'vm_area_struct', 'page', 'folio',
  'inode', 'dentry', 'super_block', 'file', 'file_operations',
  'kobject', 'kset', 'sk_buff', 'bio',
  'GFP_KERNEL', 'GFP_ATOMIC', 'GFP_DMA',
  'TASK_RUNNING', 'TASK_INTERRUPTIBLE', 'TASK_UNINTERRUPTIBLE', 'TASK_STOPPED',
  'EXIT_ZOMBIE', 'EXIT_DEAD',
  'IRQF_SHARED', 'IRQ_NONE', 'IRQ_HANDLED',
  'SCHED_FIFO', 'SCHED_RR', 'SCHED_DEADLINE', 'SCHED_NORMAL',
  'MAP_SHARED', 'MAP_PRIVATE', 'MAP_ANONYMOUS',
  'PROT_READ', 'PROT_WRITE', 'PROT_EXEC', 'PROT_NONE',
  'O_RDONLY', 'O_WRONLY', 'O_RDWR', 'O_CREAT', 'O_TRUNC', 'O_APPEND', 'O_DIRECT',
  'SOCK_STREAM', 'SOCK_DGRAM', 'AF_UNIX', 'AF_INET', 'AF_INET6',
  'SIGINT', 'SIGTERM', 'SIGKILL', 'SIGSEGV', 'SIGCHLD', 'SIGSTOP', 'SIGUSR1', 'SIGUSR2',
  'EPOLL_CTL_ADD', 'EPOLL_CTL_MOD', 'EPOLL_CTL_DEL', 'EPOLLIN', 'EPOLLOUT', 'EPOLLET',
  'FUTEX_WAIT', 'FUTEX_WAKE',
  'SIG_BLOCK', 'SIG_UNBLOCK', 'SIG_SETMASK',
]);

/** Tokenize one line of C. Returns array of { cls, text } or plain strings. */
function tokenizeC(line) {
  const tokens = [];
  let i = 0;
  while (i < line.length) {
    // preprocessor directive
    if (i === 0 && line.trimStart().startsWith('#')) {
      tokens.push({ cls: 'hl-pp', text: line });
      return tokens;
    }
    // single-line comment
    if (line[i] === '/' && line[i + 1] === '/') {
      tokens.push({ cls: 'hl-cmt', text: line.slice(i) });
      return tokens;
    }
    // block comment (single-line portion)
    if (line[i] === '/' && line[i + 1] === '*') {
      const end = line.indexOf('*/', i + 2);
      if (end >= 0) {
        tokens.push({ cls: 'hl-cmt', text: line.slice(i, end + 2) });
        i = end + 2;
        continue;
      }
      tokens.push({ cls: 'hl-cmt', text: line.slice(i) });
      return tokens;
    }
    // string literal
    if (line[i] === '"' || line[i] === "'") {
      const q = line[i];
      let j = i + 1;
      let str = q;
      const parts = []; // collect escape sequences separately
      let plainStart = i + 1;
      while (j < line.length && line[j] !== q) {
        if (line[j] === '\\' && j + 1 < line.length) {
          // push plain part
          if (j > plainStart) parts.push({ cls: 'hl-str', text: line.slice(plainStart, j) });
          // the escape
          const escLen = line[j + 1] === 'x' ? 4 : (line[j + 1] >= '0' && line[j + 1] <= '7') ? 2 : 2;
          const escText = line.slice(j, j + escLen);
          parts.push({ cls: 'hl-esc', text: escText });
          j += escLen;
          plainStart = j;
        } else {
          j++;
        }
      }
      if (j > plainStart) parts.push({ cls: 'hl-str', text: line.slice(plainStart, j) });
      j++; // closing quote
      // Wrap: opening quote, parts, closing quote
      tokens.push({ cls: 'hl-str', text: q });
      tokens.push(...parts);
      if (j <= line.length) tokens.push({ cls: 'hl-str', text: q });
      i = j;
      continue;
    }
    // number (hex, decimal, float)
    if (/[0-9]/.test(line[i]) || (line[i] === '.' && i + 1 < line.length && /[0-9]/.test(line[i + 1]))) {
      const m = line.slice(i).match(/^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|[0-9][0-9_]*\.?[0-9_]*([eE][+-]?[0-9]+)?)[uUlLfF]*/);
      if (m) {
        tokens.push({ cls: 'hl-num', text: m[0] });
        i += m[0].length;
        continue;
      }
    }
    // identifier / keyword / type
    if (/[a-zA-Z_]/.test(line[i])) {
      const m = line.slice(i).match(/^[a-zA-Z_]\w*/);
      const word = m[0];
      const after = line[i + word.length];
      if (C_KEYWORDS.has(word)) {
        tokens.push({ cls: 'hl-kw', text: word });
      } else if (C_TYPES.has(word)) {
        tokens.push({ cls: 'hl-ty', text: word });
      } else if (after === '(') {
        tokens.push({ cls: 'hl-fn', text: word });
      } else {
        tokens.push(word);
      }
      i += word.length;
      continue;
    }
    // punctuation
    if (/[{}()\[\];,.<>:?!&|^~%*+\-=/]/.test(line[i])) {
      // collect consecutive punct
      let j = i + 1;
      while (j < line.length && /[{}()\[\];,.<>:?!&|^~%*+\-=/]/.test(line[j])) j++;
      tokens.push({ cls: 'hl-pun', text: line.slice(i, j) });
      i = j;
      continue;
    }
    // whitespace or other
    tokens.push(line[i]);
    i++;
  }
  return tokens;
}

// ---- Shell ----

const SH_KEYWORDS = new Set([
  'if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'do', 'done', 'case', 'esac',
  'in', 'function', 'return', 'export', 'local', 'readonly', 'unset', 'set',
  'echo', 'sudo', 'cd', 'cat', 'grep', 'awk', 'sed', 'man', 'make', 'git',
]);

function tokenizeSh(line) {
  const tokens = [];
  let i = 0;
  // prompt
  if (/^\s*\$\s/.test(line)) {
    const m = line.match(/^(\s*\$\s)/);
    tokens.push({ cls: 'hl-pun', text: m[1] });
    i = m[1].length;
  }
  while (i < line.length) {
    // comment
    if (line[i] === '#' && (i === 0 || line[i - 1] === ' ')) {
      tokens.push({ cls: 'hl-cmt', text: line.slice(i) });
      return tokens;
    }
    // string
    if (line[i] === '"' || line[i] === "'") {
      const q = line[i];
      let j = i + 1;
      while (j < line.length && line[j] !== q) {
        if (line[j] === '\\' && q === '"') j++;
        j++;
      }
      j++;
      tokens.push({ cls: 'hl-str', text: line.slice(i, j) });
      i = j;
      continue;
    }
    // number
    if (/[0-9]/.test(line[i]) && (i === 0 || /[\s=<>(]/.test(line[i - 1]))) {
      const m = line.slice(i).match(/^[0-9][0-9.]*/);
      if (m) {
        tokens.push({ cls: 'hl-num', text: m[0] });
        i += m[0].length;
        continue;
      }
    }
    // word
    if (/[a-zA-Z_]/.test(line[i])) {
      const m = line.slice(i).match(/^[a-zA-Z_][\w-]*/);
      const word = m[0];
      if (SH_KEYWORDS.has(word)) {
        tokens.push({ cls: 'hl-kw', text: word });
      } else {
        tokens.push(word);
      }
      i += word.length;
      continue;
    }
    // flags
    if (line[i] === '-' && i + 1 < line.length && /[a-zA-Z]/.test(line[i + 1])) {
      const m = line.slice(i).match(/^--?[\w-]+/);
      if (m) {
        tokens.push({ cls: 'hl-pun', text: m[0] });
        i += m[0].length;
        continue;
      }
    }
    // operators / pipe
    if (/[|;&<>()=]/.test(line[i])) {
      tokens.push({ cls: 'hl-pun', text: line[i] });
      i++;
      continue;
    }
    tokens.push(line[i]);
    i++;
  }
  return tokens;
}

// ---- AArch64 Assembly ----

const ASM_DIRECTIVES = new Set(['.text', '.data', '.bss', '.global', '.globl', '.section', '.align', '.byte', '.word', '.long', '.quad', '.ascii', '.asciz', '.equ', '.macro', '.endm', '.include', '.type', '.size']);
const ASM_REGS = new Set([
  ...Array.from({ length: 31 }, (_, i) => `x${i}`),
  ...Array.from({ length: 31 }, (_, i) => `w${i}`),
  'sp', 'xzr', 'wzr', 'lr', 'fp', 'pc', 'nzcv',
]);
const ASM_INSNS = new Set([
  'mov', 'movz', 'movk', 'movn', 'ldr', 'str', 'ldp', 'stp', 'ldrb', 'strb', 'ldrh', 'strh',
  'add', 'sub', 'mul', 'udiv', 'sdiv', 'and', 'orr', 'eor', 'lsl', 'lsr', 'asr',
  'cmp', 'cmn', 'tst', 'b', 'bl', 'br', 'blr', 'ret', 'cbz', 'cbnz', 'tbz', 'tbnz',
  'b.eq', 'b.ne', 'b.lt', 'b.le', 'b.gt', 'b.ge', 'b.lo', 'b.hi', 'b.ls', 'b.hs',
  'svc', 'nop', 'wfe', 'wfi', 'sev', 'dsb', 'dmb', 'isb',
  'adrp', 'adr', 'mrs', 'msr', 'cas', 'casa', 'casal', 'ldxr', 'stxr', 'ldaxr', 'stlxr',
  'prfm', 'dc', 'ic', 'at',
]);

function tokenizeAsm(line) {
  const tokens = [];
  let i = 0;
  // labels
  const labelMatch = line.match(/^(\s*)(\w+)(:)/);
  if (labelMatch) {
    tokens.push(labelMatch[1]);
    tokens.push({ cls: 'hl-fn', text: labelMatch[2] });
    tokens.push({ cls: 'hl-pun', text: ':' });
    i = labelMatch[0].length;
  }
  while (i < line.length) {
    // comment
    if (line[i] === '/' && line[i + 1] === '/') {
      tokens.push({ cls: 'hl-cmt', text: line.slice(i) });
      return tokens;
    }
    if (line[i] === ';') {
      tokens.push({ cls: 'hl-cmt', text: line.slice(i) });
      return tokens;
    }
    // directive
    if (line[i] === '.') {
      const m = line.slice(i).match(/^\.\w+/);
      if (m && ASM_DIRECTIVES.has(m[0])) {
        tokens.push({ cls: 'hl-pp', text: m[0] });
        i += m[0].length;
        continue;
      }
    }
    // number (hex, decimal, binary)
    if (line[i] === '#' || (/[0-9]/.test(line[i]) && (i === 0 || /[\s,[]/.test(line[i - 1])))) {
      const start = line[i] === '#' ? i + 1 : i;
      const prefix = line[i] === '#' ? '#' : '';
      const m = line.slice(start).match(/^(0[xX][0-9a-fA-F]+|0[bB][01]+|[0-9]+)/);
      if (m) {
        if (prefix) tokens.push({ cls: 'hl-pun', text: '#' });
        tokens.push({ cls: 'hl-num', text: m[0] });
        i = start + m[0].length;
        continue;
      }
    }
    // string
    if (line[i] === '"') {
      let j = i + 1;
      while (j < line.length && line[j] !== '"') {
        if (line[j] === '\\') j++;
        j++;
      }
      j++;
      tokens.push({ cls: 'hl-str', text: line.slice(i, j) });
      i = j;
      continue;
    }
    // word (instruction, register, identifier)
    if (/[a-zA-Z_]/.test(line[i])) {
      const m = line.slice(i).match(/^[a-zA-Z_][\w.]*/);
      const word = m[0];
      const lower = word.toLowerCase();
      if (ASM_INSNS.has(lower)) {
        tokens.push({ cls: 'hl-kw', text: word });
      } else if (ASM_REGS.has(lower)) {
        tokens.push({ cls: 'hl-ty', text: word });
      } else {
        tokens.push(word);
      }
      i += word.length;
      continue;
    }
    // punctuation
    if (/[,\[\]{}!+\-*]/.test(line[i])) {
      tokens.push({ cls: 'hl-pun', text: line[i] });
      i++;
      continue;
    }
    tokens.push(line[i]);
    i++;
  }
  return tokens;
}

// ---- Public API ----

function renderTokens(tokens) {
  return tokens.map((t) => (typeof t === 'string' ? esc(t) : span(t.cls, t.text))).join('');
}

const TOKENIZERS = { c: tokenizeC, sh: tokenizeSh, asm: tokenizeAsm };

/**
 * Highlight one line of source code. Returns an HTML string.
 * lang: 'c', 'sh', 'asm', 'plain', 'strace', or falsy (plain).
 */
export function highlightLine(source, lang) {
  const tokenize = TOKENIZERS[lang];
  if (!tokenize) return esc(source);
  return renderTokens(tokenize(source));
}

/**
 * Highlight a multi-line source string. Returns an HTML string with <span class="lx-code-line"> per line.
 * Each line is independently tokenized (no multi-line state for block comments — keep code short).
 */
export function highlight(source, lang) {
  return source.split('\n').map((line) => `<span class="lx-code-line">${highlightLine(line, lang)}</span>`).join('\n');
}
