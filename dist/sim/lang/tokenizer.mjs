// Text of the sketch -> tokens. The preprocessor (#define, #if, #include) is handled here too.
// Token: {type: 'num'|'str'|'char'|'id'|'p'|'eof', value, line, col, macro?}
import { CodeError } from './types.mjs';

const PUNCTUATION = ['<<=', '>>=', '...', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '<=', '>=', '==',
  '!=', '&&', '||', '->', '::', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}', '+', '-', '*', '/', '%', '&', '|', '^', '!',
  '~', '<', '>', '='];
const NUMBER = /(0[xX][0-9a-fA-F]+|0[bB][01]+|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?)([uUlLfF]*)/y;
const WORD = /[A-Za-z_]\w*/y;
const ESCAPES = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', e: '\x1b' };

// Names the real tools define, so that #ifdef ESP32 … #else … #endif picks the right half
const PREDEFINED = {
  esp32: ['ESP32', 'ARDUINO_ARCH_ESP32', 'ESP_PLATFORM', 'ARDUINO_ESP32_DEV'],
  uno: ['ARDUINO_ARCH_AVR', '__AVR__', '__AVR_ATmega328P__', 'ARDUINO_AVR_UNO'],
  nano: ['ARDUINO_ARCH_AVR', '__AVR__', '__AVR_ATmega328P__', 'ARDUINO_AVR_NANO']
};

// __DATE__ and __TIME__ are the moment of the upload, written like "Dec  6 2026" and "09:05:00". Clock sketches set the RTC with them.
function uploadMoment(now = new Date()) {
  const two = n => String(n).padStart(2, '0');
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getMonth()];
  return {
    __DATE__: `${month} ${String(now.getDate()).padStart(2)} ${now.getFullYear()}`,
    __TIME__: `${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`
  };
}

function parseNumber(match, line, col) {
  const [all, text, suffix] = match;
  const token = { type: 'num', value: 0, float: false, base: 10, line, col, text: all };
  if (/^0[xX]/.test(text)) { token.base = 16; token.value = parseInt(text.slice(2), 16); }
  else if (/^0[bB]/.test(text)) { token.base = 2; token.value = parseInt(text.slice(2), 2); }
  else if (/[.eE]/.test(text) || /[fF]/.test(suffix)) { token.float = true; token.value = Number(text); }
  else if (/^0\d/.test(text)) {
    // C++ reads 010 as eight; 08 and 09 do not exist at all (typical: DateTime(2026, 08, 09))
    if (/[89]/.test(text)) {
      throw new CodeError(`A number that starts with 0 is read in base 8: write ${text.replace(/^0+(?=\d)/, '')}, not ${text}`, line, col);
    }
    token.base = 8;
    token.value = parseInt(text, 8);
  } else token.value = Number(text);
  token.unsigned = /[uU]/.test(suffix);
  token.long = (suffix.match(/[lL]/g) || []).length;
  return token;
}

export function tokenize(source, options = {}) {
  const out = options.out || [];
  const defines = options.defines || new Map();
  const includes = options.includes || [];
  if (!options.defines) {
    for (const name of PREDEFINED[options.board] || []) defines.set(name, { tokens: [{ type: 'num', value: 1, base: 10, line: 0, col: 0 }], builtin: true });
    for (const [name, value] of Object.entries(uploadMoment())) defines.set(name, { tokens: [{ type: 'str', value, line: 0, col: 0 }], builtin: true });
  }
  const at = options.at; // tokens of a #define body report the place where the name is used
  let i = 0, line = 1, col = 1;
  // #if stack: {on: this branch is compiled, done: a branch was already taken, outer: the code around it is compiled}
  const conditions = [];
  const active = () => conditions.length === 0 || conditions[conditions.length - 1].on;

  const advance = n => {
    for (let k = 0; k < n; k++) {
      if (source[i] === '\n') { line++; col = 1; } else col++;
      i++;
    }
  };
  const push = token => {
    const previous = out[out.length - 1];
    // "abc" "def" is one text
    if (token.type === 'str' && previous?.type === 'str') previous.value += token.value;
    else out.push(token);
  };

  function expand(name, l, c, hidden) {
    const macro = defines.get(name);
    for (const token of macro.tokens) {
      if (token.type === 'id' && defines.has(token.value) && !hidden.has(token.value)) {
        expand(token.value, l, c, new Set([...hidden, token.value]));
      } else push({ ...token, line: l, col: c, macro: name, macroLine: macro.line });
    }
  }

  function readText(quote, l, c) {
    let j = i + 1, text = '';
    while (j < source.length && source[j] !== quote) {
      if (source[j] === '\n') throw new CodeError('Text is not closed with ' + quote, l, c);
      if (source[j] !== '\\') { text += source[j++]; continue; }
      const letter = source[j + 1];
      j += 2;
      if (letter === 'x') {
        const digits = source.slice(j, j + 2).match(/^[0-9a-fA-F]{1,2}/)?.[0] || '0';
        text += String.fromCharCode(parseInt(digits, 16));
        j += digits.length;
      } else if (/[0-7]/.test(letter)) {
        const digits = source.slice(j - 1, j + 2).match(/^[0-7]{1,3}/)[0];
        text += String.fromCharCode(parseInt(digits, 8) & 255);
        j += digits.length - 1;
      } else text += ESCAPES[letter] ?? letter;
    }
    if (j >= source.length) throw new CodeError('Text is not closed with ' + quote, l, c);
    advance(j + 1 - i);
    return text;
  }

  // ---------- # lines ----------
  function condition(text, l, c) {
    const tokens = tokenize(text.replace(/\bdefined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (all, a, b) => (defines.has(a || b) ? '1' : '0')),
      { defines, at: { line: l, col: c } });
    let p = 0;
    const PRECEDENCE = { '||': 1, '&&': 2, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
    const APPLY = {
      '||': (a, b) => (a || b ? 1 : 0), '&&': (a, b) => (a && b ? 1 : 0), '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b),
      '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b),
      '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b), '%': (a, b) => a % b
    };
    const unary = () => {
      const t = tokens[p++];
      if (t.value === '!' && t.type === 'p') return unary() ? 0 : 1;
      if (t.value === '-' && t.type === 'p') return -unary();
      if (t.value === '(' && t.type === 'p') { const v = binary(1); p++; return v; }
      return t.type === 'num' ? t.value : 0; // an unknown name counts as 0 in #if
    };
    const binary = min => {
      let a = unary();
      while (tokens[p]?.type === 'p' && PRECEDENCE[tokens[p].value] >= min) {
        const op = tokens[p++].value;
        a = APPLY[op](a, binary(PRECEDENCE[op] + 1));
      }
      return a;
    };
    return binary(1) !== 0;
  }

  function directive() {
    const l = line, c = col;
    let end = i;
    while (end < source.length && source[end] !== '\n') {
      end += source[end] === '\\' && /^\\\r?\n/.test(source.slice(end, end + 3)) ? source.indexOf('\n', end) - end + 1 : 1;
    }
    const raw = source.slice(i, end);
    const text = raw.replace(/\\\r?\n/g, ' ').trim();
    advance(end - i);
    const word = text.match(/^#\s*([a-z]*)/)[1];
    const rest = text.replace(/^#\s*[a-z]*\s*/, '').replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, ' ').trim();
    const top = conditions[conditions.length - 1];
    switch (word) {
      case 'if': case 'ifdef': case 'ifndef': {
        const outer = active();
        const on = outer && (word === 'if' ? condition(rest, l, c) : defines.has(rest.split(/\s/)[0]) === (word === 'ifdef'));
        conditions.push({ on, done: on, outer });
        return;
      }
      case 'elif': case 'else':
        if (!top) throw new CodeError(`#${word} without a matching #if`, l, c);
        top.on = top.outer && !top.done && (word === 'else' || condition(rest, l, c));
        top.done ||= top.on;
        return;
      case 'endif':
        if (!conditions.pop()) throw new CodeError('#endif without a matching #if', l, c);
        return;
    }
    if (!active()) return;
    switch (word) {
      case 'define': {
        const match = text.match(/^#\s*define\s+([A-Za-z_]\w*)(\(?)\s*([\s\S]*)$/);
        if (!match) break;
        if (match[2]) throw new CodeError('Macros with parameters are not supported; use a function instead', l, c);
        // a // comment ends the value, but not inside quotes ("http://…")
        const body = match[3].replace(/("(?:\\.|[^"\\])*")|\/\/.*$/g, (all, quoted) => quoted || '');
        const tokens = tokenize(body, { defines: new Map(), at: { line: l, col: c } }).filter(t => t.type !== 'eof');
        defines.set(match[1], { tokens, line: l });
        return;
      }
      case 'undef': defines.delete(rest); return;
      case 'include': {
        const name = rest.match(/^[<"]([^>"]+)[>"]/);
        if (!name) throw new CodeError('Write the library between < and >, for example #include <Servo.h>', l, c);
        includes.push({ name: name[1].trim(), line: l, col: c });
        return;
      }
      case 'pragma': case 'line': case 'warning': return;
      case 'error': throw new CodeError('#error ' + rest, l, c);
    }
    throw new CodeError('Unknown preprocessor line: ' + text, l, c);
  }

  // ---------- main loop ----------
  while (i < source.length) {
    const ch = source[i], l = at ? at.line : line, c = at ? at.col : col;
    if (ch === '\n' || ch === ' ' || ch === '\t' || ch === '\r' || ch === '\ufeff') { advance(1); continue; }
    if (ch === '/' && source[i + 1] === '/') {
      while (i < source.length && source[i] !== '\n') advance(1);
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) throw new CodeError('Comment /* is never closed with */', l, c);
      advance(end + 2 - i);
      continue;
    }
    if (ch === '#') { directive(); continue; }
    if (!active()) { // skipped half of an #if: go to the end of the line
      while (i < source.length && source[i] !== '\n') advance(1);
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(source[i + 1] || ''))) {
      NUMBER.lastIndex = i;
      const match = NUMBER.exec(source);
      push(parseNumber(match, l, c));
      advance(match[0].length);
      continue;
    }
    if (ch === '"') { push({ type: 'str', value: readText('"', l, c), line: l, col: c }); continue; }
    if (ch === "'") {
      const text = readText("'", l, c);
      if (text.length !== 1) throw new CodeError('A char literal holds one character: use double quotes for text', l, c);
      push({ type: 'char', value: text.charCodeAt(0), line: l, col: c });
      continue;
    }
    WORD.lastIndex = i;
    const word = WORD.exec(source)?.[0];
    if (word) {
      if (word === 'R' && source[i + 1] === '"') { // raw text: R"NAME( … )NAME"
        const open = source.slice(i, i + 24).match(/^R"([^(\s]*)\(/);
        const end = open ? source.indexOf(')' + open[1] + '"', i) : -1;
        if (end < 0) throw new CodeError('Text is not closed with "', l, c);
        push({ type: 'str', value: source.slice(i + open[0].length, end).replace(/\r\n/g, '\n'), line: l, col: c });
        advance(end + open[1].length + 2 - i);
        continue;
      }
      advance(word.length);
      if (defines.has(word)) expand(word, l, c, new Set([word]));
      else push({ type: 'id', value: word, line: l, col: c });
      continue;
    }
    if (/[\u201c\u201d\u2018\u2019\u201e]/.test(ch)) {
      throw new CodeError('Curly quotes from a web page do not work in code: type the straight quotes " or \' yourself', l, c);
    }
    const mark = PUNCTUATION.find(q => source.startsWith(q, i));
    if (!mark) throw new CodeError(`Unexpected character "${ch}"`, l, c);
    push({ type: 'p', value: mark, line: l, col: c });
    advance(mark.length);
  }
  if (conditions.length && !at) throw new CodeError('An #if is never closed with #endif', line, col);
  if (!options.at) out.push({ type: 'eof', value: 'end of code', line, col });
  else out.push({ type: 'eof', value: 'end of line', line: at.line, col: at.col });
  return out;
}
