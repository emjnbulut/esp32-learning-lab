// The code editor: a real <textarea> for typing (keyboard, screen readers, phones) with a coloured copy behind it.
import { esc, T } from './ui.mjs';

const WORDS = /^(void|int|long|short|char|float|double|bool|boolean|byte|word|unsigned|signed|const|static|volatile|String|struct|enum|uint8_t|int8_t|uint16_t|int16_t|uint32_t|int32_t|size_t|if|else|for|while|do|return|break|continue|switch|case|default|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|INPUT_PULLDOWN|LED_BUILTIN|A[0-7])$/;
const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)|(^[ \t]*#[^\n]*)|(\b\d[\w.]*\b)|([A-Za-z_]\w*)(\s*\()?|([^\w\s]|\s+)/gm;

export function highlight(code) {
  return code.replace(TOKEN, (all, comment, string, pre, number, name, call, rest) => {
    if (comment) return `<i class="c">${esc(comment)}</i>`;
    if (string) return `<i class="s">${esc(string)}</i>`;
    if (pre) return `<i class="p">${esc(pre)}</i>`;
    if (number) return `<i class="n">${number}</i>`;
    if (name) return (WORDS.test(name) ? `<i class="k">${name}</i>` : call ? `<i class="f">${name}</i>` : name) + (call || '');
    return esc(rest ?? all);
  });
}

export class Editor {
  constructor(root, { value = '', readOnly = false, label = 'Arduino code', onChange, onLine } = {}) {
    this.root = root; root.classList.add('ed'); this.onChange = onChange; this.marks = null; this.run = null; this.error = null;
    root.innerHTML = `<div class="ed-scroll"><div class="ed-gutter" aria-hidden="true"></div><div class="ed-area"><div class="ed-lines" aria-hidden="true"></div><pre class="ed-back" aria-hidden="true"></pre><textarea class="ed-text" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="${esc(label)}"></textarea></div></div>`;
    [this.scroll, this.gutter, this.linesEl, this.back, this.text] = ['.ed-scroll', '.ed-gutter', '.ed-lines', '.ed-back', '.ed-text'].map(s => root.querySelector(s));
    this.text.addEventListener('input', () => { this.error = null; this.paint(); this.onChange?.(this.text.value); });
    this.text.addEventListener('keydown', e => this.key(e));
    // a click on a line number (or on a read-only line) explains that line
    if (onLine) { root.classList.add('ask'); root.addEventListener('click', e => { if (!readOnly && !e.target.closest('.ed-gutter')) return; const n = this.lineAt(e.clientY); if (n) onLine(n); }); }
    this.readOnly(readOnly); this.set(value);
  }
  readOnly(on) { this.text.readOnly = on; this.root.classList.toggle('ro', on); }
  get value() { return this.text.value; }
  set(value) { this.text.value = value; this.paint(); }
  lineAt(y) { const box = this.back.getBoundingClientRect(), style = getComputedStyle(this.back), h = parseFloat(style.lineHeight), n = Math.floor((y - box.top - parseFloat(style.paddingTop)) / h) + 1; return n >= 1 && n <= this.count ? n : 0; }
  key(e) {
    const t = this.text; if (t.readOnly) return;
    if (e.key === 'Escape') { this.leave = true; return; }            // Esc, then Tab leaves the editor with the keyboard
    if (e.key === 'Tab' && !this.leave) {
      e.preventDefault(); if (e.shiftKey) { const s = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1; if (t.value.startsWith('  ', s)) { t.setSelectionRange(s, s + 2); insert(''); } } else insert('  ');
    } else if (e.key === 'Enter') {
      const s = t.selectionStart, start = t.value.lastIndexOf('\n', s - 1) + 1, indent = /^ */.exec(t.value.slice(start))[0].slice(0, s - start), open = t.value[s - 1] === '{';
      e.preventDefault(); insert('\n' + indent + (open ? '  ' : ''));
    } else if (e.key === '}') { const s = t.selectionStart, start = t.value.lastIndexOf('\n', s - 1) + 1; if (/^ {2,}$/.test(t.value.slice(start, s))) { t.setSelectionRange(s - 2, s); } }
    if (e.key !== 'Tab') this.leave = false;
    // execCommand keeps the browser's own undo history
    function insert(text) { if (!document.execCommand('insertText', false, text)) { t.setRangeText(text, t.selectionStart, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); } }
  }
  paint() {
    const v = this.text.value; this.count = v.split('\n').length;
    this.back.innerHTML = highlight(v) + '\n';
    this.gutter.innerHTML = Array.from({ length: this.count }, (_, i) => `<span class="${this.error === i + 1 ? 'err' : ''}">${i + 1}</span>`).join('');
    this.paintLines();
  }
  paintLines() {
    const bar = (from, to, cls) => `<b class="${cls}" style="top:calc(${from - 1} * var(--lh));height:calc(${to - from + 1} * var(--lh))"></b>`;
    this.linesEl.innerHTML = (this.marks ? bar(this.marks[0], this.marks[1], 'mk') : '') + (this.asked ? bar(this.asked, this.asked, 'ak') : '') + (this.run ? bar(this.run, this.run, 'rn') : '') + (this.error ? bar(this.error, this.error, 'er') : '');
  }
  mark(from, to) { this.marks = from ? [from, to] : null; this.paintLines(); if (from) this.show(from, to); }
  ask(n) { this.asked = n || null; this.paintLines(); }
  running(n) { if (this.run === n) return; this.run = n || null; this.paintLines(); if (n) this.show(n, n); }
  fail(n) { this.error = n || null; this.paint(); if (n) this.show(n, n); }
  show(from, to) {
    const h = parseFloat(getComputedStyle(this.back).lineHeight), top = (from - 1) * h, bottom = to * h + 24, s = this.scroll;
    if (top < s.scrollTop + h || bottom > s.scrollTop + s.clientHeight) s.scrollTop = Math.max(0, top - Math.max(h, (s.clientHeight - (bottom - top)) / 2));
  }
}

// Compare what a person typed with the wanted code, ignoring spaces and comments. Returns null when equal,
// else {line, want, got} for the first difference.
const lex = code => { const out = []; code.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).split('\n').forEach((text, i) => { for (const m of text.matchAll(/\/\/.*$|"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|[A-Za-z_]\w*|\d[\w.]*|\+\+|--|&&|\|\||[=!<>+\-*/%]=|\S/g)) if (!m[0].startsWith('//')) out.push({ t: m[0], line: i + 1 }); }); return out; };
export function compareCode(typed, wanted) {
  const a = lex(typed), b = lex(wanted);
  for (let i = 0; i < b.length; i++) if (a[i]?.t !== b[i].t) return { line: a[i]?.line ?? a[a.length - 1]?.line ?? 1, want: b[i].t, got: a[i]?.t ?? '', after: b[i - 1]?.t ?? '', done: i, total: b.length };
  return a.length > b.length ? { line: a[b.length].line, want: '', got: a[b.length].t, after: b[b.length - 1]?.t ?? '', done: b.length, total: b.length } : null;
}
export function differenceText(d) {
  if (!d.got) return d.after ? T(`Next comes \`${d.want}\`, right after \`${d.after}\`.`, `Sırada \`${d.after}\` ifadesinden sonra gelen \`${d.want}\` var.`) : T(`Start with \`${d.want}\`.`, `\`${d.want}\` ile başla.`);
  if (!d.want) return T(`Line ${d.line}: \`${d.got}\` is one piece too many.`, `Satır ${d.line}: \`${d.got}\` fazladan yazılmış.`);
  if (d.got.toLowerCase() === d.want.toLowerCase()) return T(`Line ${d.line}: capital letters matter. Write \`${d.want}\`, not \`${d.got}\`.`, `Satır ${d.line}: büyük ve küçük harf farklıdır. \`${d.got}\` değil, \`${d.want}\` yaz.`);
  return T(`Line ${d.line}: here is \`${d.got}\`, but \`${d.want}\` is needed.`, `Satır ${d.line}: burada \`${d.got}\` yazıyor, \`${d.want}\` olmalı.`);
}
