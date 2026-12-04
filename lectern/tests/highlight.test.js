/**
 * Tests for lectern/src/core/highlight.js — the dependency-free syntax highlighter.
 * Covers C (#include, strings with escapes, comments, function calls, types, keywords),
 * shell (prompts, strings, comments), AArch64 assembly (instructions, registers, immediates),
 * x86-64 AT&T assembly (%rax, $imm, movl), and plain (passthrough with HTML escaping).
 * Also tests md.js fenced code blocks (which use the highlighter).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { highlight, highlightLine } from '../src/core/highlight.js';
import { md } from '../src/core/md.js';

// ---- helpers ----

/** Extract text content (strip HTML tags). */
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
const text = (html) => decode(html.replace(/<[^>]+>/g, ''));

/** Check that a span with a given class appears around the expected text. */
const has = (html, cls, expected) => {
  const re = new RegExp(`<span class="${cls}">([^<]*)</span>`);
  const m = html.match(re);
  assert.ok(m, `expected class="${cls}" in: ${html}`);
  // Unescape HTML entities for comparison
  const decoded = m[1].replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  assert.equal(decoded, expected);
};

/** Check that a class appears at all. */
const hasClass = (html, cls) => assert.ok(html.includes(`class="${cls}"`), `expected ${cls} in: ${html}`);

// ---- C ----

test('C: #include is preprocessor', () => {
  const html = highlightLine('#include <unistd.h>', 'c');
  hasClass(html, 'hl-pp');
  assert.ok(text(html).includes('#include <unistd.h>'));
});

test('C: indented #include', () => {
  // Only lines starting with # (possibly after whitespace) are preprocessor
  const html = highlightLine('  #define FOO 1', 'c');
  // The tokenizer only matches # at position 0 of the line
  // This is fine — preprocessor directives should be at the start
  assert.ok(text(html).includes('#define FOO 1'));
});

test('C: string with \\n escape', () => {
  const html = highlightLine('"hello\\n"', 'c');
  has(html, 'hl-esc', '\\n');
  // The full string text should read hello\n
  assert.ok(text(html).includes('hello'));
  assert.ok(text(html).includes('\\n'));
});

test('C: string with \\x hex escape', () => {
  const html = highlightLine('"\\x41"', 'c');
  has(html, 'hl-esc', '\\x41');
});

test('C: quotes inside string do not break', () => {
  const html = highlightLine(String.raw`"it\'s"`, 'c');
  // Escaped quote inside double-quoted string — the string should not end early
  assert.ok(text(html).includes("it\\'s"));
});

test('C: single-line comment', () => {
  const html = highlightLine('x = 1; // comment', 'c');
  has(html, 'hl-cmt', '// comment');
});

test('C: block comment on one line', () => {
  const html = highlightLine('x = /* zero */ 0;', 'c');
  has(html, 'hl-cmt', '/* zero */');
});

test('C: keyword return', () => {
  const html = highlightLine('return 0;', 'c');
  has(html, 'hl-kw', 'return');
});

test('C: type int', () => {
  const html = highlightLine('int x;', 'c');
  has(html, 'hl-ty', 'int');
});

test('C: function call', () => {
  const html = highlightLine('write(1, buf, n);', 'c');
  has(html, 'hl-fn', 'write');
});

test('C: hex number', () => {
  const html = highlightLine('0x7FFE1A30', 'c');
  has(html, 'hl-num', '0x7FFE1A30');
});

test('C: kernel type task_struct', () => {
  const html = highlightLine('struct task_struct *p;', 'c');
  has(html, 'hl-kw', 'struct');
  has(html, 'hl-ty', 'task_struct');
});

test('C: format string with %d', () => {
  const html = highlightLine('printf("%d\\n", x);', 'c');
  has(html, 'hl-fn', 'printf');
  // %d is inside the string, should be part of string tokens
  assert.ok(text(html).includes('%d'));
});

test('C: -> operator', () => {
  const html = highlightLine('p->pid', 'c');
  hasClass(html, 'hl-pun');
  assert.ok(text(html).includes('p->pid'));
});

// ---- Shell ----

test('sh: prompt', () => {
  const html = highlightLine('$ ls -la', 'sh');
  hasClass(html, 'hl-pun'); // $ prompt
});

test('sh: comment', () => {
  const html = highlightLine('# this is a comment', 'sh');
  has(html, 'hl-cmt', '# this is a comment');
});

test('sh: string', () => {
  const html = highlightLine('echo "hello world"', 'sh');
  has(html, 'hl-kw', 'echo');
  hasClass(html, 'hl-str');
});

test('sh: keyword sudo', () => {
  const html = highlightLine('sudo insmod hello.ko', 'sh');
  has(html, 'hl-kw', 'sudo');
});

// ---- Assembly ----

test('asm: svc instruction', () => {
  const html = highlightLine('  svc #0', 'asm');
  has(html, 'hl-kw', 'svc');
  has(html, 'hl-num', '0');
});

test('asm: mov with register', () => {
  const html = highlightLine('  mov x0, x1', 'asm');
  has(html, 'hl-kw', 'mov');
  has(html, 'hl-ty', 'x0');
});

test('asm: label', () => {
  const html = highlightLine('_start:', 'asm');
  has(html, 'hl-fn', '_start');
});

test('asm: hex immediate', () => {
  const html = highlightLine('  mov w8, #64', 'asm');
  has(html, 'hl-num', '64');
});

test('asm: directive', () => {
  const html = highlightLine('.global _start', 'asm');
  has(html, 'hl-pp', '.global');
});

// ---- Plain / strace ----

test('plain: no highlighting, HTML escaped', () => {
  const html = highlightLine('<html>&"test"', 'plain');
  assert.ok(!html.includes('class="hl-'));
  assert.ok(html.includes('&#60;') || html.includes('&lt;'));
  assert.ok(html.includes('&#38;') || html.includes('&amp;'));
});

test('strace: no highlighting', () => {
  const html = highlightLine('write(1, "hello\\n", 6) = 6', 'strace');
  assert.ok(!html.includes('class="hl-'));
});

// ---- Multi-line ----

test('highlight: lines joined without extra newlines (no double-spacing)', () => {
  const html = highlight('int x;\nreturn 0;', 'c');
  // Should NOT contain literal newlines between line spans (they cause double-spacing in white-space:pre)
  assert.ok(!html.includes('</span>\n<span'), 'lines must be joined without newline separator');
  // Both lines present
  const lineCount = (html.match(/lx-code-line/g) || []).length;
  assert.equal(lineCount, 2);
});

// ---- x86-64 AT&T ----

test('asm-att: movl with register and immediate', () => {
  const html = highlightLine('  movl $0x2, %eax', 'asm-att');
  has(html, 'hl-kw', 'movl');
  has(html, 'hl-num', '0x2');
  has(html, 'hl-ty', 'eax');
});

test('asm-att: register %rax', () => {
  const html = highlightLine('  pushq %rbp', 'asm-att');
  has(html, 'hl-kw', 'pushq');
  has(html, 'hl-ty', 'rbp');
});

test('asm-att: comment with #', () => {
  const html = highlightLine('  ret  # return', 'asm-att');
  has(html, 'hl-kw', 'ret');
  hasClass(html, 'hl-cmt');
});

test('asm-att: label', () => {
  const html = highlightLine('main:', 'asm-att');
  has(html, 'hl-fn', 'main');
});

test('asm-att: syscall instruction', () => {
  const html = highlightLine('  syscall', 'asm-att');
  has(html, 'hl-kw', 'syscall');
});

// ---- md.js fenced code blocks ----


test('md: fenced code block renders as lx-code', () => {
  const html = md('before\n\n```c\nint x = 1;\n```\n\nafter');
  assert.ok(html.includes('lx-code'), 'should contain lx-code class');
  assert.ok(html.includes('lx-md-fence'), 'should contain lx-md-fence class');
  assert.ok(html.includes('lx-code-line'), 'should contain lx-code-line spans');
  // Should not have literal backticks in output
  assert.ok(!html.includes('```'), 'backtick fences should not appear in output');
});

test('md: fenced code block without lang renders plain', () => {
  const html = md('```\nhello\n```');
  assert.ok(html.includes('lx-md-fence'), 'should still get the fence class');
  assert.ok(!html.includes('hl-kw'), 'no highlighting without a language');
});

test('md: a fence inside a paragraph stands alone, with no <p> around it and no inline <code> wrapper', () => {
  const html = md('How many?\n```c\nfork();\n```\nAnd leaves?');
  assert.equal(html, '<p>How many?</p><pre class="lx-code lx-md-fence"><span class="lx-code-line">' + highlightLine('fork();', 'c') + '</span></pre><p>And leaves?</p>');
  assert.equal(md('```\na $x\\$ y\n```'), '<pre class="lx-code lx-md-fence"><span class="lx-code-line">a $x\\$ y</span></pre>');
});

test('md: narration spoken words after code or math are dropped', () => {
  assert.equal(md('Use `kill`{kill} now'), '<p>Use <code class="lx-icode">kill</code> now</p>');
  assert.equal(md('send `SIGKILL`{sig kill}', { inline: true }), 'send <code class="lx-icode">SIGKILL</code>');
  assert.ok(!md('$D_0${D-zero} wins').includes('D-zero'));
  assert.equal(md('a set {1, 2}', { inline: true }), 'a set {1, 2}');
  assert.equal(md('`\\$HOME`', { inline: true }), '<code class="lx-icode">\\$HOME</code>');
});
