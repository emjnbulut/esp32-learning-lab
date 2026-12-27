// Tap a line of code and read what it does.
//
//   explainLine(line, code, lineNumber?, board?)   → {en, tr}, or null if the line is not understood
//
// `code` is the whole sketch: constants, variables, functions and library objects are looked up there. `lineNumber`
// (1-based, in `code`) tells equal lines apart, for example the many lines that are only "}". `board` is 'uno', 'nano'
// or 'esp32'; without it the sketch itself is searched for signs of an ESP32.
//
// How it works, top to bottom in this file:
//   1. tokens      the sketch is cut into words, numbers and signs
//   2. parser      … these become a tree of statements and expressions
//   3. Sketch      names are looked up: what is a constant, what holds a time, which pin has a pull-up
//   4. phrases     nouns ("pin 13 (`LED_PIN`)"), measures ("2000 milliseconds (2 seconds)"), conditions
//   5. tables      what every function, method and library does
//   6. sentences   statements and whole lines
// Whatever the tables do not know throws Unknown and the answer is null: no explanation is better than a wrong one.
import {BOARDS} from '../sim/boards.mjs';
import {inflect, withSuffix} from './wording.mjs';

class Unknown extends Error {}
const unknown = why => { throw new Unknown(why); };
const words = text => new Set(text.split(/\s+/));

// ------------------------------------------------------------------------------------------------
// 1. Tokens
// ------------------------------------------------------------------------------------------------
const TOKEN = new RegExp([
  /(?<skip>\s+|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))/, /(?<pp>#(?:[^\n\\]|\\\r?\n|\\)*)/, /(?<str>R"(?<mark>[^\s()\\"]*)\([\s\S]*?\)\k<mark>"|"(?:[^"\\\n]|\\.)*")/, /(?<chr>'(?:[^'\\\n]|\\.)*')/,
  /(?<num>(?:0[xX][\da-fA-F]+|0[bB][01]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)[uUlLfF]*)/, /(?<id>[A-Za-z_]\w*)/,
  /(?<op><<=|>>=|\.\.\.|->|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||[-+*/%&|^]=|::|[\s\S])/
].map(r => r.source).join('|'), 'gy');

const KINDS = ['skip', 'pp', 'str', 'chr', 'num', 'id', 'op'];
function tokenize(code) {
  const list = [];
  let line = 1;
  for (const m of code.matchAll(TOKEN)) {
    const t = KINDS.find(k => m.groups[k] !== undefined);
    if (t !== 'skip') list.push({t, v: t === 'pp' ? m[0].replace(/\s*(\/\/|\/\*).*$/s, '').trim() : m[0], at: m.index, end: m.index + m[0].length, line});
    line += m[0].split('\n').length - 1;
  }
  return list;
}

// ------------------------------------------------------------------------------------------------
// 2. Parser: tokens → tree. Every node knows its first and last token (a, b).
// ------------------------------------------------------------------------------------------------
const TYPE_WORDS = words('void bool boolean byte char int long short float double unsigned signed word String size_t int8_t uint8_t int16_t uint16_t int32_t uint32_t int64_t uint64_t');
const QUALIFIERS = words('const static volatile constexpr extern inline register PROGMEM IRAM_ATTR ICACHE_RAM_ATTR');
const KEYWORDS = words('if else for while do switch case default return break continue struct enum typedef class union goto new delete sizeof template using namespace');
const LEVELS = ['||', '&&', '|', '^', '&', '== !=', '< > <= >=', '<< >>', '+ -', '* / %'].map(s => s.split(' '));
const ASSIGN = words('= += -= *= /= %= &= |= ^= <<= >>=');

class Parser {
  constructor(code) { this.code = code; this.tokens = tokenize(code); this.i = 0; }
  get tok() { return this.tokens[this.i] || {t: 'end', v: '', line: Infinity}; }
  peek(n = 1) { return this.tokens[this.i + n] || {t: 'end', v: ''}; }
  is(v) { const k = this.tok; return k.v === v && k.t !== 'str' && k.t !== 'chr'; }
  take(v) { if (!this.is(v)) return false; this.i++; return true; }
  need(v) { if (!this.take(v)) unknown(`"${v}" expected`); }
  name() { if (this.tok.t !== 'id' || KEYWORDS.has(this.tok.v)) unknown('name expected'); return this.tokens[this.i++].v; }
  node(k, a, more) { return {k, a, b: this.i - 1, parser: this, ...more}; }
  // half-typed code: a statement may also end where the next line starts
  endStatement() { if (this.take(';') || this.is('}') || this.tok.t === 'end' || this.tok.line > this.tokens[this.i - 1].line) return; unknown('";" expected'); }

  program() {
    const list = [];
    while (this.i < this.tokens.length) list.push(this.is('}') ? (this.i++, this.node('stray', this.i - 1)) : this.statement(true));
    return this.node('program', 0, {list});
  }
  block() {
    const a = this.i, list = [];
    this.need('{');
    while (!this.is('}') && this.tok.t !== 'end') list.push(this.statement(false));
    const closed = this.take('}');
    return this.node('block', a, {list, closed});
  }
  // A statement that cannot be read becomes 'bad'; the lines inside its braces are still read.
  statement(global) {
    const a = this.i;
    try { return this.readStatement(global); } catch (e) {
      if (!(e instanceof Unknown)) throw e;
      this.i = a;
      while (this.tok.t !== 'end' && !this.is(';') && !this.is('{') && !this.is('}')) this.i++;
      let body = null;
      if (this.is('{')) body = this.block(); else this.take(';');
      if (this.i === a) this.i++;
      return this.node('bad', a, {body});
    }
  }
  readStatement(global) {
    const a = this.i, k = this.tok;
    if (k.t === 'pp') { this.i++; return this.node('pp', a, {text: k.v}); }
    if (this.is('{')) return this.block();
    if (this.take(';')) return this.node('empty', a);
    if (k.t === 'id') {
      switch (k.v) {
        case 'if': return this.readIf();
        case 'for': return this.readFor();
        case 'while': {
          this.i++; this.need('('); const cond = this.expression(); this.need(')');
          const body = this.statement(false);
          return this.node('while', a, {cond, body});
        }
        case 'do': {
          this.i++; const body = this.statement(false), again = this.i; this.need('while'); this.need('('); const cond = this.expression(); this.need(')'); this.endStatement();
          return this.node('do', a, {body, cond, again});
        }
        case 'switch': {
          this.i++; this.need('('); const value = this.expression(); this.need(')');
          const body = this.block();
          return this.node('switch', a, {value, body});
        }
        case 'case': { this.i++; const value = this.expression(); this.need(':'); return this.node('case', a, {value}); }
        case 'default': this.i++; this.need(':'); return this.node('default', a);
        case 'return': {
          this.i++; const value = this.is(';') || this.is('}') || this.tok.line > k.line ? null : this.is('{') ? this.initList() : this.expression(); this.endStatement();
          return this.node('return', a, {value});
        }
        case 'break': case 'continue': this.i++; this.endStatement(); return this.node(k.v, a);
        case 'struct': case 'enum': if (this.peek().v === '{' || this.peek(2).v === '{' || this.peek(2).v === ':' || this.peek().v === 'class') return this.readType(k.v); break;
      }
    }
    const start = this.i, type = this.type();
    if (type) return this.declaration(type, a, global);
    this.i = start;
    const e = this.expression();
    this.endStatement();
    return this.node('expr', a, {e});
  }
  readIf() {
    const a = this.i++;
    this.need('('); const cond = this.expression(); this.need(')');
    const then = this.statement(false), elseAt = this.i, other = this.take('else') ? this.statement(false) : null;
    return this.node('if', a, {cond, then, elseAt: other && elseAt, other});
  }
  readFor() {
    const a = this.i++;
    this.need('(');
    const type = this.type();
    if (type && this.tok.t === 'id' && this.peek().v === ':') {
      const name = this.name(); this.need(':'); const list = this.expression(); this.need(')');
      const item = {name, type, dims: []}, body = this.statement(false);
      return this.node('each', a, {items: [item], type, list, body});
    }
    let init = null;
    if (type) init = this.node('decl', this.i, {type, items: this.items(type)});
    else if (!this.is(';')) init = this.expression();
    this.need(';'); const cond = this.is(';') ? null : this.expression();
    this.need(';'); const step = this.is(')') ? null : this.expression();
    this.need(')');
    const body = this.statement(false);
    return this.node('for', a, {init, cond, step, body});
  }
  readType(kind) {
    const a = this.i++;
    this.take('class');
    const name = this.tok.t === 'id' ? this.name() : '';
    if (kind === 'struct') {
      const body = this.block(), items = this.is(';') ? [] : this.items({name}); this.endStatement();
      return this.node('struct', a, {name, body, items, type: {name}});
    }
    if (this.take(':')) this.type();
    const open = this.i, names = [];
    this.need('{');
    while (!this.is('}')) { const at = this.i, n = this.name(), value = this.take('=') ? this.ternary() : null; names.push({name: n, value, at}); if (!this.take(',')) break; }
    this.need('}'); const items = this.is(';') ? [] : this.items({name}); this.endStatement();
    return this.node('enum', a, {name, names, open, items, type: {name}});
  }

  // Type in front of a name, or null. "Servo gate": two names in a row are a type and a name.
  type() {
    const start = this.i, t = this.readTypeName();
    if (!t) this.i = start;
    return t;
  }
  readTypeName() {
    const t = {name: '', q: new Set(), ptr: 0, ref: false};
    if (this.is('struct') || this.is('enum')) this.i++;
    for (;;) {
      const {t: kind, v} = this.tok;
      if (kind !== 'id' || KEYWORDS.has(v)) break;
      if (QUALIFIERS.has(v)) { t.q.add(v); this.i++; continue; }
      // `word` is an old Arduino type, but far more often the name of a variable: word.trim()
      if (v === 'word' && !t.name && this.peek().t === 'op' && this.peek().v !== ')') return null;
      if (TYPE_WORDS.has(v)) { if (t.name && !/^(unsigned|signed|long|short)/.test(t.name)) break; if (this.peek().v === '(') return null; t.name += (t.name ? ' ' : '') + v; this.i++; continue; }
      if (t.name) break;
      let n = 1, name = v;
      while (this.peek(n).v === '::' && this.peek(n + 1).t === 'id') { name += '::' + this.peek(n + 1).v; n += 2; }
      let k = n;
      while (this.peek(k).v === '*' || this.peek(k).v === '&' || this.peek(k).v === 'const') k++;
      const next = this.peek(k);
      if (next.t !== 'id' || KEYWORDS.has(next.v)) { if (t.q.size && next.v === '=') t.name = 'int'; break; }
      t.name = name; this.i += n;
    }
    if (!t.name) return null;
    this.pointer(t);
    return t;
  }
  pointer(t) { for (;;) { if (this.take('*')) t.ptr++; else if (this.take('&')) t.ref = true; else if (this.is('const') || this.is('IRAM_ATTR') || this.is('ICACHE_RAM_ATTR')) t.q.add(this.tokens[this.i++].v); else return; } }

  declaration(type, a, global) {
    const at = this.i;
    if (global && this.tok.t === 'id' && this.peek().v === '(') {
      const name = this.name();
      if (this.looksLikeParameters()) {
        const params = this.parameters();
        this.take('const');
        const body = this.is('{') ? this.block() : (this.endStatement(), null);
        return this.node('func', a, {name, type, params, body});
      }
      this.i = at;
    }
    const items = this.items(type);
    this.endStatement();
    return this.node('decl', a, {type, items});
  }
  looksLikeParameters() {
    const at = this.i;
    this.need('(');
    let ok = this.is(')') || (this.is('void') && this.peek().v === ')');
    if (!ok) { const t = this.type(); ok = !!t && (this.tok.t === 'id' || this.is(',') || this.is(')')); }
    this.i = at;
    return ok;
  }
  parameters() {
    const list = [];
    this.need('(');
    if (this.is('void') && this.peek().v === ')') this.i++;
    while (!this.is(')')) {
      const type = this.type() || unknown('parameter type'), name = this.tok.t === 'id' ? this.name() : '';
      list.push({name, type, dims: this.dims(), init: this.take('=') ? this.ternary() : null, param: true});
      if (!this.take(',')) break;
    }
    this.need(')');
    return list;
  }
  dims() { const dims = []; while (this.take('[')) { dims.push(this.is(']') ? null : this.expression()); this.need(']'); } return dims; }
  items(type) {
    const list = [];
    do {
      const own = {...type, q: type.q || new Set()};
      if (list.length) { own.ptr = 0; this.pointer(own); }
      const item = {type: own, name: this.name(), dims: this.dims(), init: null, args: null};
      if (this.take('PROGMEM')) own.q = new Set([...own.q, 'PROGMEM']);
      if (this.take('=')) item.init = this.is('{') ? this.initList() : this.ternary();
      else if (this.is('{')) item.init = this.initList();
      else if (this.take('(')) item.args = this.args();
      list.push(item);
    } while (this.take(','));
    return list;
  }

  // ---- expressions ----
  expression() {
    const a = this.i, l = this.ternary();
    if (!ASSIGN.has(this.tok.v) || this.tok.t !== 'op') return l;
    const op = this.tokens[this.i++].v, r = this.is('{') ? this.initList() : this.expression();
    return this.node('assign', a, {op, l, r});
  }
  ternary() {
    const a = this.i, c = this.binary(0);
    if (!this.take('?')) return c;
    const x = this.ternary(); this.need(':');
    const y = this.ternary();
    return this.node('tern', a, {c, x, y});
  }
  binary(level) {
    if (level === LEVELS.length) return this.unary();
    const a = this.i;
    let l = this.binary(level + 1);
    while (this.tok.t === 'op' && LEVELS[level].includes(this.tok.v)) { const op = this.tokens[this.i++].v, r = this.binary(level + 1); l = this.node('bin', a, {op, l, r}); }
    return l;
  }
  unary() {
    const a = this.i, {t, v} = this.tok;
    if (t === 'op' && ['!', '-', '+', '~', '*', '&', '++', '--'].includes(v)) { this.i++; const x = this.unary(); return this.node('un', a, {op: v, x}); }
    if (v === 'sizeof') {
      this.i++; this.need('('); const type = TYPE_WORDS.has(this.tok.v) ? this.type() : null, x = type ? null : this.expression(); this.need(')');
      return this.node('sizeof', a, {type, x});
    }
    if (v === '(' && this.peek().t === 'id' && (TYPE_WORDS.has(this.peek().v) || this.peek().v === 'const')) {
      this.i++; const type = this.type();
      if (type && this.take(')')) { const x = this.unary(); return this.node('cast', a, {type, x}); }
      this.i = a;
    }
    return this.postfix();
  }
  postfix() {
    const a = this.i;
    let x = this.primary();
    for (;;) {
      if (this.take('(')) { const args = this.args(); x = this.node('call', a, {f: x, args}); }
      else if (this.take('[')) { const i = this.expression(); this.need(']'); x = this.node('index', a, {x, i}); }
      else if (this.take('.') || this.take('->')) { const name = this.name(); x = this.node('member', a, {x, name}); }
      else if (this.is('++') || this.is('--')) { const op = this.tokens[this.i++].v; x = this.node('post', a, {op, x}); }
      else return x;
    }
  }
  args() {
    const list = [];
    while (!this.is(')')) { list.push(this.is('{') ? this.initList() : this.expression()); if (!this.take(',')) break; }
    this.need(')');
    return list;
  }
  initList() {
    const a = this.i, items = [];
    this.need('{');
    while (!this.is('}')) { items.push(this.is('{') ? this.initList() : this.ternary()); if (!this.take(',')) break; }
    this.need('}');
    return this.node('init', a, {items});
  }
  primary() {
    const a = this.i, {t, v} = this.tok;
    if (t === 'num' || t === 'chr') { this.i++; return this.node(t, a, {v}); }
    if (t === 'str' && v[0] === 'R') { this.i++; return this.node('str', a, {v: '', raw: v.slice(v.lastIndexOf(')'))}); }
    if (t === 'str') { let text = ''; while (this.tok.t === 'str') text += this.tokens[this.i++].v.slice(1, -1); return this.node('str', a, {v: text}); }
    if (v === '(') { this.i++; const x = this.expression(); this.need(')'); return this.node('paren', a, {x}); }
    if (t !== 'id' || KEYWORDS.has(v)) unknown('expression expected');
    this.i++;
    let name = v;
    while (this.is('::')) { this.i++; name += '::' + this.name(); }
    return this.node('id', a, {name});
  }
}

// ------------------------------------------------------------------------------------------------
// 3. The sketch: what the names in it stand for
// ------------------------------------------------------------------------------------------------
const bare = node => (node?.k === 'paren' ? bare(node.x) : node);
const idName = node => (bare(node)?.k === 'id' ? bare(node).name : null);
/** Name of the array or object an expression starts with: LEDS[i] → LEDS */
const rootName = node => { const n = bare(node); return !n ? null : n.k === 'id' ? n.name : n.k === 'index' || n.k === 'member' ? rootName(n.x) : null; };
/** One key per kind of storage: x, x[], .field */
const storeKey = node => { const n = bare(node); return !n ? null : n.k === 'id' ? n.name : n.k === 'index' ? (storeKey(n.x) || '?') + '[]' : n.k === 'member' ? '.' + n.name : null; };

function kids(node) {
  const list = [], add = v => {
    if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === 'object') { if (v.k) list.push(v); else for (const key of ['dims', 'init', 'args', 'value']) add(v[key]); }
  };
  for (const [key, v] of Object.entries(node)) if (key !== 'parser' && key !== 'up' && key !== 'type') add(v);
  return list;
}
function link(node, up, visit) { node.up = up; visit?.(node); for (const kid of kids(node)) link(kid, node, visit); }

const FLOATS = words('float double'), TEXTS = words('String');
const LONGS = words('long int32_t uint32_t int64_t uint64_t');
const isLong = name => LONGS.has(name) || /\blong\b/.test(name);

// Which arguments are pin numbers
const PIN_ARGS = {
  pinMode: [0], digitalWrite: [0], digitalRead: [0], analogRead: [0], analogWrite: [0], tone: [0], noTone: [0], pulseIn: [0],
  digitalPinToInterrupt: [0], touchRead: [0], analogReadMilliVolts: [0], ledcAttach: [0], ledcWrite: [0], shiftOut: [0, 1], shiftIn: [0, 1], 'Servo.attach': [0], 'IRrecv.begin': [0],
  DHT: [0], MFRC522: [0, 1], Stepper: [1, 2, 3, 4], TM1637Display: [0, 1], LedControl: [0, 1, 2], Adafruit_NeoPixel: [1], IRrecv: [0], Keypad: [1, 2]
};
// Which arguments carry a unit
const UNIT_ARGS = {delay: ['ms'], delayMicroseconds: ['us'], tone: [null, 'hz', 'ms'], pulseIn: [null, null, 'us'], 'Servo.write': ['deg'], 'Servo.writeMicroseconds': ['us']};
const UNIT_NAMES = [[/(_|^)MS$|[a-z]Ms$|Millis$/, 'ms'], [/_US$|[a-z]Us$|Micros$/, 'us'], [/_HZ$|[a-z]Hz$/, 'hz'], [/_DEG$|[a-z]Deg$/, 'deg']];
const GLOBAL_OBJECTS = {Serial: 'Serial', Wire: 'Wire', SPI: 'SPI', EEPROM: 'EEPROM', WiFi: 'WiFi', IrReceiver: 'IRrecv'};
// Things that exist only on an ESP32
const ESP_SIGNS = /#\s*include\s*<(WiFi|WebServer|Preferences|ESP32Servo|BluetoothSerial|HTTPClient|ESPmDNS|esp_)|\b(IRAM_ATTR|ledcAttach|ledcWrite|ledcSetup|INPUT_PULLDOWN|analogReadResolution|touchRead|4095|4096)\b|\bSerial\.printf\b/;

class Sketch {
  constructor(code, board) {
    this.parser = new Parser(code);
    this.tree = this.parser.program();
    this.lines = code.split('\n');
    this.vars = new Map(); this.funcs = new Map(); this.structs = new Map(); this.enums = new Map(); this.macros = new Map();
    this.values = new Map();                 // storage key → everything that is written there: {op, value}
    this.calls = []; this.compares = []; this.nodes = [];
    link(this.tree, null, n => this.collect(n));
    this.pins = new Set(); this.modes = new Map(); this.units = new Map(); this.time = new Map(); this.span = new Map(); this.busy = new Set();
    this.findPins();
    this.type = board || (this.looksLikeEsp(code) ? 'esp32' : 'uno');
    this.board = BOARDS[this.type] || BOARDS.uno;
    this.findTimes();
  }

  // ---- first walk: collect the names ----
  collect(n) {
    this.nodes.push(n);
    const home = up => { let h = up; while (h && !['program', 'block', 'for', 'each', 'func'].includes(h.k)) h = h.up; return h; };
    const declare = (item, node, scope) => { item.node = node; item.home = scope; if (item.name) this.vars.set(item.name, [...(this.vars.get(item.name) || []), item]); if (item.init) this.write(item.name + (item.dims.length ? '[]' : ''), '=', item.init); };
    switch (n.k) {
      case 'pp': {
        const m = n.text.match(/^#\s*define\s+(\w+)(?:\s+([\s\S]+))?$/);
        if (m) this.macros.set(m[1], !m[2] || this.macros.has(m[1]) ? null : readExpression(m[2]));
        break;
      }
      case 'func': if (n.body || !this.funcs.has(n.name)) this.funcs.set(n.name, n); for (const p of n.params) declare(p, n, n); break;
      case 'decl': {
        const inStruct = n.up?.k === 'block' && n.up.up?.k === 'struct';
        if (inStruct) this.structs.get(n.up.up.name)?.push(...n.items); else for (const item of n.items) declare(item, n, home(n.up));
        break;
      }
      case 'each': declare(n.items[0], n, n); break;
      case 'struct': this.structs.set(n.name, []); for (const item of n.items) declare(item, n, home(n.up)); break;
      case 'enum': {
        let next = 0;
        for (const e of n.names) { const v = e.value ? numberOf(e.value) : next; e.number = v; next = v === null ? null : v + 1; this.enums.set(e.name, e); }
        for (const item of n.items) declare(item, n, home(n.up));
        break;
      }
      case 'assign': this.write(storeKey(n.l), n.op, n.r); break;
      case 'post': this.write(storeKey(n.x), n.op, null); break;
      case 'un': if (['++', '--', '&'].includes(n.op)) this.write(storeKey(n.x), n.op, null); break;
      case 'call': this.calls.push(n); break;
      case 'bin': if (['<', '>', '<=', '>=', '==', '!='].includes(n.op)) this.compares.push(n); break;
    }
  }
  write(key, op, value) { if (key) this.values.set(key, [...(this.values.get(key) || []), {op, value}]); }

  // ---- pins ----
  /** 'digitalWrite' for a function, 'Servo.write' for a method */
  callKey(call) {
    if (call.f.k === 'id') return call.f.name;
    if (call.f.k !== 'member') return null;
    const cls = this.classOf(call.f.x);
    return cls ? cls + '.' + call.f.name : null;
  }
  findPins() {
    const mark = node => { const name = rootName(node); if (name) this.pins.add(name); };
    const check = (key, args) => { for (const i of PIN_ARGS[key] || []) if (args[i]) mark(args[i]); };
    for (const n of this.nodes) for (const item of n.k === 'decl' ? n.items : []) check(item.type.name, constructorArgs(item) || []);
    for (const name of [...this.vars.keys(), ...this.macros.keys()]) if (/_PIN$|[a-z]Pin$/.test(name)) this.pins.add(name);
    // a second and third round: a pin can reach digitalWrite() through a parameter or a loop variable
    for (let round = 0; round < 3; round++) {
      for (const call of this.calls) {
        check(this.callKey(call), call.args);
        const own = this.funcs.get(idName(call.f));
        own?.params.forEach((p, i) => { if (this.pins.has(p.name) && call.args[i]) mark(call.args[i]); });
        if (round === 0 && this.callKey(call) === 'pinMode') { const name = rootName(call.args[0]), mode = idName(call.args[1]); if (name) this.modes.set(name, [...(this.modes.get(name) || []), mode]); }
      }
      for (const n of this.nodes) if (n.k === 'each' && this.pins.has(n.items[0].name)) mark(n.list);
    }
    for (const [name, list] of this.modes) for (const p of this.vars.get(name) || []) if (p.home.k === 'each') { const from = rootName(p.home.list); if (from) this.modes.set(from, list); }
  }
  looksLikeEsp(code) {
    if (ESP_SIGNS.test(code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''))) return true;
    // An Uno has pins 0 to 13 and A0 to A5; a bare number above that belongs to an ESP32
    const high = node => (this.calc(node)?.v ?? 0) > 13;
    return this.calls.some(call => (PIN_ARGS[this.callKey(call)] || []).some(i => call.args[i] && high(call.args[i])))
      || [...this.pins].some(name => (this.vars.get(name) || []).some(d => (d.init?.k === 'init' ? d.init.items : [d.init]).some(v => v && v.k !== 'init' && high(v))));
  }
  /** A pin with the pull-up switched on whose name says that a button is there */
  isPullupButton(node) {
    const name = rootName(node);
    return !!name && this.modes.get(name)?.every(m => m === 'INPUT_PULLUP') && /b[u]?tton|btn|buton|switch|key|_SW\b|^SW/i.test(name);
  }
  /** `state` in "int state = digitalRead(BUTTON_PIN);" */
  isButtonState(node) {
    const list = this.values.get(storeKey(node));
    const reads = v => { const c = bare(v); return c?.k === 'call' && idName(c.f) === 'digitalRead' && this.isPullupButton(c.args[0]); };
    const plain = v => ['HIGH', 'LOW'].includes(idName(v));
    return !!list && list.some(w => reads(w.value)) && list.every(w => w.op === '=' && (reads(w.value) || plain(w.value)));
  }
  /** Is everything that is stored in this place the result of one of these calls? */
  comesFrom(node, ...keys) {
    const list = this.values.get(storeKey(node)), from = v => { const c = bare(v); return c?.k === 'call' && keys.includes(this.callKey(c)); };
    return !!list && list.some(w => from(w.value)) && list.every(w => w.value && (from(w.value) || this.calc(w.value) || idName(w.value) === 'NO_KEY'));
  }

  // ---- times: lastBlink holds a moment, now - lastBlink is a span ----
  timeUnit(node) {
    const n = bare(node);
    if (!n) return null;
    if (n.k === 'call') return {millis: 'ms', micros: 'us'}[idName(n.f)] || null;
    if (n.k === 'bin' && n.op === '+') return this.timeUnit(n.r) ? null : this.timeUnit(n.l);
    if (n.k === 'bin' && n.op === '-') return this.calc(n.r) ? this.timeUnit(n.l) : null;
    return this.time.get(storeKey(n)) || null;
  }
  spanUnit(node) {
    const n = bare(node);
    if (!n) return null;
    if (n.k === 'call') return idName(n.f) === 'pulseIn' ? 'us' : null;
    if (n.k === 'bin' && n.op === '-') { const l = this.timeUnit(n.l); return l && this.timeUnit(n.r) === l ? l : null; }
    return this.span.get(storeKey(n)) || null;
  }
  findTimes() {
    const settle = (map, unitOf) => {
      for (const [key, list] of this.values) {
        if (map.has(key)) continue;
        const units = new Set(); let ok = true;
        for (const {op, value} of list) {
          if (op === '+=' && value) continue;
          if (op !== '=' || !value) { ok = false; break; }
          const unit = unitOf(value);
          if (unit) units.add(unit); else if (!this.calc(value) && value.k !== 'init') { ok = false; break; }
        }
        if (ok && units.size === 1) map.set(key, [...units][0]);
      }
    };
    for (let i = 0; i < 4; i++) settle(this.time, v => this.timeUnit(v));
    for (let i = 0; i < 3; i++) settle(this.span, v => this.spanUnit(v));
    const unit = (node, u) => { const name = idName(node); if (name && u) this.units.set(name, this.units.has(name) && this.units.get(name) !== u ? null : u); };
    for (const call of this.calls) (UNIT_ARGS[this.callKey(call)] || []).forEach((u, i) => call.args[i] && unit(call.args[i], u));
    for (const {l, r} of this.compares) { unit(r, this.spanUnit(l)); unit(l, this.spanUnit(r)); }
  }
  /** Unit of a constant, from the way it is used or from its name */
  unitOf(name) { return /_PER_|Per[A-Z]/.test(name) ? null : this.units.has(name) ? this.units.get(name) : (UNIT_NAMES.find(([re]) => re.test(name)) || [])[1] || null; }

  // ---- names ----
  find(name, at) {
    const list = this.vars.get(name) || [];
    let root = null;
    for (let n = at; n; n = n.up) { const hit = list.filter(d => d.home === n).pop(); if (hit) return hit; root = n; }
    if (root === this.tree) return null;
    return list.find(d => d.home === this.tree) || (list.length === 1 ? list[0] : null);
  }
  classOf(node) {
    const n = bare(node);
    if (!n) return null;
    if (n.k === 'id') return this.find(n.name, n)?.type.name || GLOBAL_OBJECTS[n.name] || null;
    if (n.k === 'call') return this.callKey(n)?.endsWith('.now') ? 'DateTime' : ['String', 'DateTime'].includes(idName(n.f)) ? idName(n.f) : null;
    if (n.k === 'index') return this.classOf(n.x);
    return null;
  }
  /** Type name of an expression, or null */
  typeOf(node) {
    const n = bare(node);
    if (!n) return null;
    switch (n.k) {
      case 'num': return this.calc(n)?.t || null;
      case 'str': return 'String';
      case 'chr': return 'char';
      case 'cast': return n.type.name;
      case 'id': {
        if (n.name === 'true' || n.name === 'false') return 'bool';
        const d = this.find(n.name, n);
        if (!d) { const m = this.macros.get(n.name); return m ? this.typeOf(m) : this.enums.has(n.name) ? 'int' : null; }
        return d.type.ptr || d.dims.length ? (d.type.name === 'char' ? 'String' : null) : d.type.name;
      }
      case 'index': {
        let x = bare(n.x), depth = 1;
        while (x?.k === 'index') { x = bare(x.x); depth++; }
        const d = x?.k === 'id' && this.find(x.name, n);
        if (!d) return null;
        const left = d.dims.length + (d.type.ptr ? 1 : 0) - depth;      // how many [ ] are still missing
        if (left < 0) return d.type.name === 'String' ? 'char' : null;
        return left === 0 ? d.type.name : left === 1 && d.type.name === 'char' ? 'String' : null;
      }
      case 'member': { const types = new Set([...this.structs.values()].flat().filter(f => f.name === n.name).map(f => (f.type.ptr || f.dims.length ? '' : f.type.name))); return types.size === 1 ? [...types][0] || null : FIELD_TYPES[n.name] || null; }
      case 'un': return n.op === '!' ? 'bool' : this.typeOf(n.x);
      case 'bin': {
        if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(n.op)) return 'bool';
        const l = this.typeOf(n.l), r = this.typeOf(n.r);
        return l === 'String' || r === 'String' ? 'String' : FLOATS.has(l) || FLOATS.has(r) ? 'float' : l && r ? (isLong(l) || isLong(r) ? 'long' : 'int') : null;
      }
      case 'tern': { const x = this.typeOf(n.x); return x === this.typeOf(n.y) ? x : null; }
      case 'call': {
        const name = idName(n.f), own = this.funcs.get(name);
        if (own) return !own.type.ptr ? own.type.name : own.type.name === 'char' ? 'String' : null;
        if (TYPE_WORDS.has(name)) return name;
        const key = this.callKey(n);
        return Object.keys(RETURNS).find(t => RETURNS[t].has(key)) || null;
      }
      default: return null;
    }
  }
  /** Number of elements of an array, or null */
  lengthOf(name, at) {
    const d = this.find(name, at);
    if (!d?.dims.length) return null;
    if (d.dims[0]) return this.calc(d.dims[0])?.v ?? null;
    return d.init?.k === 'init' ? d.init.items.length : null;
  }
  /** 'HIGH' or 'LOW' for these words and for constants that stand for them, otherwise null */
  levelOf(node) {
    const name = idName(node), from = name && (this.macros.get(name) || this.fixed(name, bare(node))?.init);
    return name === 'HIGH' || name === 'LOW' ? name : from ? this.levelOf(from) : null;
  }
  /** A variable that never changes: declared const, or never written again */
  fixed(name, at) {
    const d = this.find(name, at);
    if (!d?.init || d.param || d.dims.length || d.type.ptr || this.vars.get(name).some(o => o !== d && o.home === d.home)) return null;
    return d.type.q.has('const') || d.type.q.has('constexpr') || this.values.get(name)?.length === 1 ? d : null;
  }

  // ---- numbers: {v, t: 'int' | 'long' | 'float'} or null ----
  calc(node) {
    const n = bare(node);
    if (!n) return null;
    const avr = this.board ? !!this.board.avr : true;
    const make = (v, t) => (!Number.isFinite(v) || (t === 'int' && avr && Math.abs(v) > 32767) ? null : {v, t});
    switch (n.k) {
      case 'num': return literal(n.v);
      case 'cast': { const x = this.calc(n.x); return x && convert(x, n.type.name); }
      case 'call': { const name = idName(n.f), x = TYPE_WORDS.has(name) && n.args.length === 1 && this.calc(n.args[0]); return x ? convert(x, name) : null; }
      case 'un': { const x = '-+~'.includes(n.op) && this.calc(n.x); return x ? make(n.op === '-' ? -x.v : n.op === '~' ? ~x.v : x.v, x.t) : null; }
      case 'id': {
        if (this.probe?.name === n.name) return {v: this.probe.v, t: 'float'};
        if (this.enums.has(n.name)) { const v = this.enums.get(n.name).number; return v === null ? null : {v, t: 'int'}; }
        const source = this.macros.get(n.name) || this.fixed(n.name, n);
        if (!source || this.busy.has(n.name)) return null;
        this.busy.add(n.name);
        try { const x = this.calc(source.k ? source : source.init); return x && !source.k ? convert(x, source.type.name) : x; } finally { this.busy.delete(n.name); }
      }
      case 'index': {
        const name = idName(n.x), d = name && this.find(name, n), i = this.calc(n.i);
        return d?.init?.k === 'init' && d.dims.length === 1 && i && this.values.get(name + '[]')?.length === 1 ? this.calc(d.init.items[i.v]) : null;
      }
      case 'bin': {
        const l = bare(n.l), r = bare(n.r);
        if (n.op === '/' && l.k === 'sizeof' && r.k === 'sizeof') { const name = idName(l.x), count = name && this.lengthOf(name, n); return count ? {v: count, t: 'int'} : null; }
        const x = this.calc(l), y = x && this.calc(r);
        if (!y) return null;
        const t = x.t === 'float' || y.t === 'float' ? 'float' : x.t === 'long' || y.t === 'long' ? 'long' : 'int';
        switch (n.op) {
          case '+': return make(x.v + y.v, t);
          case '-': return make(x.v - y.v, t);
          case '*': return make(x.v * y.v, t);
          case '/': return y.v === 0 ? null : make(t === 'float' ? x.v / y.v : Math.trunc(x.v / y.v), t);
          case '%': return y.v === 0 || t === 'float' ? null : make(x.v % y.v, t);
          case '<<': return make(x.v * 2 ** y.v, t);
          default: return null;
        }
      }
      default: return null;
    }
  }
  /** Source text of a node (or of the tokens a to b), without comments and line breaks */
  src(node, a = node.a, b = node.b) {
    const list = node.parser.tokens.slice(a, b + 1);
    return list.map((t, i) => (i && t.at > list[i - 1].end ? ' ' : '') + t.v).join('');
  }
}

function literal(text) {
  const s = text.toLowerCase().replace(/[ul]+$/, ''), long = s.length < text.length;
  if (/^0[xb]/.test(s)) { const v = Number(s); return {v, t: long || v > 32767 ? 'long' : 'int'}; }
  if (/[.ef]/.test(s)) return {v: parseFloat(s), t: 'float'};
  const v = /^0\d/.test(s) ? parseInt(s, 8) : Number(s);
  return {v, t: long || v > 32767 ? 'long' : 'int'};
}
const numberOf = node => { const n = bare(node); return n.k === 'num' ? literal(n.v).v : n.k === 'un' && n.op === '-' && n.x.k === 'num' ? -literal(n.x.v).v : null; };
function convert(x, type) {
  if (FLOATS.has(type)) return {v: x.v, t: 'float'};
  if (['bool', 'boolean', 'char', 'String'].includes(type)) return null;
  const v = Math.trunc(x.v);
  if (['byte', 'uint8_t'].includes(type) && (v < 0 || v > 255)) return null;
  return {v, t: isLong(type) ? 'long' : 'int'};
}
function readExpression(text) {
  try {
    const p = new Parser(text), e = p.expression();
    if (p.i < p.tokens.length) return null;
    link(e, null);
    return e;
  } catch (e) { if (e instanceof Unknown) return null; throw e; }
}
/** "Keypad pad(…)" and "Keypad pad = Keypad(…)" are the same thing */
function constructorArgs(item) {
  if (item.args) return item.args;
  const init = bare(item.init);
  return init?.k === 'call' && idName(init.f) === item.type.name ? init.args : null;
}

// ------------------------------------------------------------------------------------------------
// 4. Phrases
// ------------------------------------------------------------------------------------------------
// A noun is {en, tr(kind)}; `kind` is a Turkish case ('to', 'from', 'obj' …) of wording.mjs. Names from the code carry
// their case on a Turkish word next to them ("`x` değerinden"), because nobody can say how `lastState` ends.
const code = text => '`' + text + '`';
const listOf = (items, lang) => (items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + (lang === 'tr' ? ' ve ' : ' and ') + items[items.length - 1]);
const digits = v => String(Number(v.toPrecision(7)));
const digitsTr = v => digits(v).replace('.', ',');
const word = (en, tr, own = false) => ({en, tr: kind => inflect(tr, kind, own)});
const coded = (text, tr = 'değeri', en = code(text)) => ({en, tr: kind => (kind ? code(text) + ' ' + inflect(tr, kind, true) : code(text))});
const numeral = (v, tag = '') => ({en: digits(v) + tag, tr: kind => withSuffix(digitsTr(v), kind) + tag, plain: true});
const cap = (text, lang) => (/^\p{Ll}/u.test(text) ? text[0].toLocaleUpperCase(lang) + text.slice(1) : text);
// "Puts" → "puts" in the middle of a sentence, but "PWM", "A0" and "I2C" stay
const low = (text, lang) => (/^\p{Lu}\p{Ll}/u.test(text) ? text[0].toLocaleLowerCase(lang) + text.slice(1) : text);

// English, Turkish; then the bigger unit that is added in brackets from `from` on
const UNITS = {
  ms: ['millisecond', 'milisaniye', {from: 1000, by: 1000, en: 'second', tr: 'saniye'}],
  us: ['microsecond', 'mikrosaniye', {from: 1000, by: 1000, en: 'millisecond', tr: 'milisaniye'}],
  deg: ['degree', 'derece'], hz: ['hertz', 'hertz'], step: ['step', 'adım'], turn: ['turn', 'tur'], px: ['pixel', 'piksel']
};
const plural = (v, en) => (v === 1 || en === 'hertz' ? en : en + 's');

// How the end of a Turkish condition is built: "50’den küçük" + se
const IF_FORM = {küçük: 'küçükse', büyük: 'büyükse', farklı: 'farklıysa', eşit: 'eşitse', kadar: 'kadarsa', değil: 'değilse'};
/** A condition: {en, ise: "x 5 ise", ol: "x 5 olduğu"} (the second form goes before "sürece") */
const claim = (en, tr, end) => ({
  en, ise: tr + ' ' + (end ? IF_FORM[end] : 'ise'), ol: end === 'değil' ? tr + ' olmadığı' : tr + ' ' + (end ? end + ' ' : '') + 'olduğu'
});
const OPPOSITE = {'==': '!=', '!=': '==', '<': '>=', '>=': '<', '>': '<=', '<=': '>'};
const MIRROR = {'==': '==', '!=': '!=', '<': '>', '>': '<', '<=': '>=', '>=': '<='};

const CONTROL = {"'\\n'": ['a line break', 'satır sonu karakteri'], "'\\t'": ['a tab', 'sekme karakteri'], "' '": ['a space', 'boşluk karakteri'], "'\\0'": ['the mark that ends a text', 'metin sonu işareti']};
class Teller {
  constructor(sketch) { this.s = sketch; this.b = sketch.board; this.volt = this.b.vcc === 5 ? {en: '5 V', tr: '5 V', to: '5 V’a'} : {en: '3.3 V', tr: '3,3 V', to: '3,3 V’a'}; }
  src(node) { return this.s.src(node); }
  /** The name behind a value, in brackets: 1500 → " (`DARK_LIMIT`)" */
  tag(node) { const n = bare(node); return n.k === 'num' || (n.k === 'un' && bare(n.x).k === 'num') ? '' : ` (${code(this.src(n))})`; }
  /** Values of the constants in an expression: " (`LIMIT` = 1500)" */
  constants(node) {
    const found = new Map();
    link(node, node.up, n => { if (n.k === 'id' && !this.s.enums.has(n.name) && !this.b.constants[n.name]) { const v = this.s.calc(n); if (v) found.set(n.name, v.v); } });
    const list = [...found].slice(0, 3);
    const write = f => (list.length ? ' (' + list.map(([name, v]) => code(`${name} = ${f(v)}`)).join(', ') + ')' : '');
    return {en: write(digits), tr: write(digits)};
  }

  // ---- values ----
  noun(node, {long = false} = {}) {
    const n = bare(node), s = this.s;
    if (!n || n.k === 'init' || n.k === 'assign') unknown('no noun');
    if (n.k === 'num' && /^0[xb]/i.test(n.v)) return {...coded(n.v), plain: true};
    if (long && n.k === 'str' && n.v === '') return {en: 'an empty text (`""`)', tr: kind => (kind === 'obj' ? 'boş bir metin (`""`)' : coded('""', 'metni').tr(kind)), plain: true};
    if (long && n.k === 'chr' && CONTROL[n.v]) { const [en, tr] = CONTROL[n.v]; return {en: `${en} (${code(n.v)})`, tr: kind => `${inflect(tr, kind)} (${code(n.v)})`, plain: true}; }
    if (n.k === 'chr') return {...coded(n.v, 'karakteri', long ? 'the character ' + code(n.v) : code(n.v)), plain: true};
    if (n.k === 'str' && n.raw) return word(`the text that goes on until ${code(n.raw)}`, `${code(n.raw)} işaretine kadar süren metin`);
    if (n.k === 'str') return {...coded(`"${n.v}"`, 'metni', long ? `the text ${code(`"${n.v}"`)}` : code(`"${n.v}"`)), plain: true};
    if (n.k === 'id' && s.enums.has(n.name)) return {...coded(n.name), plain: true};
    const v = s.calc(n);
    if (v) return numeral(v.v, this.tag(n));
    switch (n.k) {
      case 'id': {
        const d = s.find(n.name, n), type = s.typeOf(n);
        if (!d && !s.macros.has(n.name)) return {...coded(n.name), plain: this.isConstantName(n.name)};
        if (d?.dims.length && type !== 'String') return coded(n.name, 'dizisi', 'the array ' + code(n.name));
        if (type === 'String') return coded(n.name, 'metni', long ? 'the text in ' + code(n.name) : code(n.name));
        if (type === 'char') return coded(n.name, 'karakteri', long ? 'the character in ' + code(n.name) : code(n.name));
        return coded(n.name, 'değeri', long ? 'the value of ' + code(n.name) : code(n.name));
      }
      case 'index': case 'member': {
        const field = n.k === 'member' && this.field(n);
        const [en, tr] = {String: ['the text in ', 'metni'], char: ['the character in ', 'karakteri']}[s.typeOf(n)] || ['the value of ', 'değeri'];
        return field || coded(this.src(n), tr, (long ? en : '') + code(this.src(n)));
      }
      case 'cast': return coded(this.src(n), 'değeri');
      case 'call': return this.callNoun(n, long);
      case 'un': if (n.op === '!') return coded(this.src(n), 'sonucu'); break;
      case 'tern': {
        const c = this.cond(n.c), x = this.noun(n.x, {long}), y = this.noun(n.y, {long});
        return {en: `${x.en} if ${c.en}, otherwise ${y.en}`, tr: kind => `${c.ise} ${x.tr(kind)}, değilse ${y.tr(kind)}`};
      }
    }
    if (s.typeOf(n) === 'String') return coded(this.src(n), 'metni', (long ? 'the text ' : '') + code(this.src(n)));
    const consts = this.constants(n), text = code(this.src(n));
    return {en: (long ? 'the result of ' : '') + text + consts.en, tr: kind => text + (kind ? ' ' + inflect('sonucu', kind, true) : '') + consts.tr};
  }
  // names nobody declared in the sketch but that exist: HIGH, WHITE, DHT11 …
  isConstantName(name) { return /^[A-Z][A-Z0-9_]+$|^(true|false|nullptr)$/.test(name); }
  field(n) {
    const path = this.src(n), key = Object.keys(FIELDS).find(k => path.endsWith('.' + k));
    const cls = key && this.s.classOf(rootNode(n));
    if (!key || !(cls in {sensors_event_t: 1, IRrecv: 1, decode_results: 1, MFRC522: 1})) return null;
    const [en, tr, own] = FIELDS[key];
    return word(en, tr, own);
  }
  /** A value with its unit: "2000 milliseconds (2 seconds, `WAIT_MS`)" */
  measure(node, unit) {
    const n = bare(node), [en, tr, big] = UNITS[unit] || unknown('unit'), v = this.s.calc(n)?.v;
    if (v === undefined) {
      if (n.k === 'call' || n.k === 'tern') { const text = code(this.src(n)); return {en: `${text} ${plural(2, en)}`, tr: kind => `${text} ${inflect(tr, kind)}`}; }
      const consts = this.constants(n), text = code(this.src(n));
      return {en: `${text} ${plural(2, en)}${consts.en}`, tr: kind => `${text} ${inflect(tr, kind)}${consts.tr}`};
    }
    const name = this.tag(n).slice(2, -1), more = big && Math.abs(v) >= big.from ? v / big.by : null;
    const extra = (f, w) => { const list = [more === null ? '' : `${f(more)} ${w}`, name].filter(Boolean); return list.length ? ` (${list.join(', ')})` : ''; };
    return {en: `${digits(v)} ${plural(v, en)}${extra(digits, big && plural(more, big.en))}`, tr: kind => `${digitsTr(v)} ${inflect(tr, kind)}${extra(digitsTr, big?.tr)}`, plain: true};
  }
  /** Number or printed name of a pin: 13, 'A0', or null if only the running program knows it */
  pinLabel(node, analog) {
    const n = bare(node), s = this.s;
    if (n.k === 'id' && !s.find(n.name, n) && !s.macros.has(n.name) && n.name in this.b.constants) return n.name === 'LED_BUILTIN' ? this.b.constants.LED_BUILTIN : n.name;
    if (n.k === 'id' && !s.calc(n)) { const from = s.macros.get(n.name) || s.fixed(n.name, n)?.init; return from ? this.pinLabel(from, analog) : null; }
    if (n.k === 'index' && !s.calc(n)) { const d = s.find(idName(n.x), n), i = s.calc(n.i), item = i && s.values.get(idName(n.x) + '[]')?.length === 1 && d?.init?.items?.[i.v]; return item ? this.pinLabel(item, analog) : null; }
    const v = s.calc(n)?.v;
    if (v === undefined || v < 0) return null;
    return analog && this.b.avr && v < 8 ? 'A' + v : v;
  }
  pin(node, analog = false) {
    const n = bare(node) || unknown('no pin');
    if (n.k === 'call' && idName(n.f) === 'digitalPinToInterrupt') return this.pin(n.args[0]);
    const label = this.pinLabel(n, analog), text = this.src(n), tag = String(label) === text || n.k === 'num' ? '' : ` (${code(text)})`;
    if (label === null) return {en: 'the pin with the number ' + code(text), tr: kind => `numarası ${code(text)} olan ${inflect('pin', kind)}`};
    if (typeof label === 'number') return {en: `pin ${label}${tag}`, tr: kind => `${label} numaralı ${inflect('pin', kind)}${tag}`, label};
    return {en: `pin ${label}${tag}`, tr: kind => `${label} ${inflect('pini', kind, true)}${tag}`, label};
  }

  // ---- conditions ----
  cond(node, yes = true) {
    const n = bare(node);
    if (n.k === 'un' && n.op === '!') return this.cond(n.x, !yes);
    if (n.k === 'bin' && (n.op === '&&' || n.op === '||')) return this.combined(n, yes);
    if (n.k === 'bin' && n.op in OPPOSITE) return this.comparison(yes ? n.op : OPPOSITE[n.op], n.l, n.r);
    return this.truth(n, yes);
  }
  combined(n, yes) {
    const range = yes && n.op === '&&' && this.range(n);
    if (range) return range;
    const and = (n.op === '&&') === yes;
    const part = side => {
      const x = bare(side), c = this.cond(x, yes);
      const mixed = x.k === 'bin' && (x.op === '&&' || x.op === '||') && x.op !== n.op;
      return mixed ? {en: `(${c.en})`, ise: `(${c.ise})`, ol: `(${c.ol})`} : c;
    };
    const l = part(n.l), r = part(n.r);
    return {en: `${l.en} ${and ? 'and' : 'or'} ${r.en}`, ise: `${l.ise} ${and ? 've' : 'ya da'} ${r.ise}`, ol: `${l.ol} ${and ? 've' : 'ya da'} ${r.ol}`};
  }
  // x >= 3 && x <= 9
  range(n) {
    const l = bare(n.l), r = bare(n.r);
    if (l.k !== 'bin' || r.k !== 'bin' || l.op !== '>=' || r.op !== '<=' || this.src(l.l) !== this.src(r.l)) return null;
    const from = this.noun(l.r), to = this.noun(r.r), x = this.noun(l.l);
    if (!from.plain && !this.s.calc(l.r) && bare(l.r).k === 'call') return null;
    const tr = `${x.tr()} en az ${from.tr()}, en fazla ${to.tr()}`;
    return claim(`${x.en} is between ${from.en} and ${to.en} (both included)`, tr);
  }
  comparison(op, l, r) {
    const s = this.s;
    const fixed = n => !!s.calc(n) || ['str', 'chr'].includes(bare(n).k) || (bare(n).k === 'id' && this.isConstantName(bare(n).name) && !s.find(bare(n).name, bare(n)));
    if (fixed(l) && !fixed(r)) { [l, r] = [r, l]; op = MIRROR[op]; }
    const right = idName(r), zero = s.calc(r)?.v;
    if ((right === 'true' || right === 'false') && (op === '==' || op === '!=')) return this.truth(bare(l), (right === 'true') === (op === '=='));
    if (right === 'NO_KEY' && (op === '==' || op === '!=')) return this.pressedKey(op === '!=');
    // digitalRead(BUTTON) == LOW
    const read = bare(l);
    if (read.k === 'call' && idName(read.f) === 'digitalRead' && (right === 'HIGH' || right === 'LOW')) {
      const pin = this.pin(read.args[0]);
      return op === '==' ? claim(`${pin.en} is ${code(right)}`, `${pin.tr()} ${code(right)}`) : op === '!=' ? claim(`${pin.en} is not ${code(right)}`, `${pin.tr()} ${code(right)}`, 'değil') : unknown('odd comparison');
    }
    // Serial.available() > 0
    if (read.k === 'call' && this.entry(read)?.when && ((zero === 0 && ['>', '!=', '=='].includes(op)) || (zero === 1 && op === '>='))) return this.truth(read, op !== '==');
    // WiFi.status() == WL_CONNECTED
    if (read.k === 'call' && s.callKey(read) === 'WiFi.status' && right === 'WL_CONNECTED') return op === '==' ? sentenceClaim(CONNECTED) : sentenceClaim(CONNECTED, false);
    if (read.k === 'bin' && read.op === '%' && zero === 0 && (op === '==' || op === '!=')) return this.divisible(read, op === '==');
    const moment = this.elapsed(op, l, r);
    if (moment) return moment;
    const unit = s.spanUnit(l), a = this.noun(l), b = unit && zero !== 0 ? this.measure(r, unit) : this.noun(r);
    if (a.plain && !s.calc(l)) unknown('odd comparison');
    const at = a.tr(), exact = b.plain || !!unit || !!s.calc(r);
    if (zero === 0 && op === '<=') return {en: `${a.en} is 0 or below`, ise: `${at} 0 ya da daha küçükse`, ol: `${at} 0 ya da daha küçük olduğu`};
    if (zero === 0 && op === '>=') return {en: `${a.en} is 0 or above`, ise: `${at} 0 ya da daha büyükse`, ol: `${at} 0 ya da daha büyük olduğu`};
    switch (op) {
      case '==': return exact ? claim(`${a.en} is ${b.en}`, `${at} ${b.tr()}`) : claim(`${a.en} is equal to ${b.en}`, `${at} ${b.tr('to')}`, 'eşit');
      case '!=': return exact ? claim(`${a.en} is not ${b.en}`, `${at} ${b.tr()}`, 'değil') : claim(`${a.en} is different from ${b.en}`, `${at} ${b.tr('from')}`, 'farklı');
      case '<': return claim(`${a.en} is below ${b.en}`, `${at} ${b.tr('from')}`, 'küçük');
      case '>': return claim(`${a.en} is above ${b.en}`, `${at} ${b.tr('from')}`, 'büyük');
      case '>=': return claim(`${a.en} is at least ${b.en}`, `${at} en az ${b.tr()}`, exact ? null : 'kadar');
      default: return claim(`${a.en} is at most ${b.en}`, `${at} en fazla ${b.tr()}`, exact ? null : 'kadar');
    }
  }
  // now - lastBlink >= 500: has enough time passed?
  elapsed(op, l, r) {
    const s = this.s, n = bare(l), unit = n.k === 'bin' && n.op === '-' && s.spanUnit(n);
    if (unit) {
      const from = code(this.src(n.r)), t = this.measure(r, unit), since = `since ${from}`, beri = `${from} anından beri`;
      switch (op) {
        case '>=': return {en: `at least ${t.en} have passed ${since}`, ise: `${beri} en az ${t.tr()} geçtiyse`, ol: `${beri} en az ${t.tr()} geçtiği`};
        case '>': return {en: `more than ${t.en} have passed ${since}`, ise: `${beri} ${t.tr('from')} fazla geçtiyse`, ol: `${beri} ${t.tr('from')} fazla geçtiği`};
        case '<': return {en: `less than ${t.en} have passed ${since}`, ise: `${beri} henüz ${t.tr()} geçmediyse`, ol: `${beri} henüz ${t.tr()} geçmediği`};
        case '<=': return {en: `at most ${t.en} have passed ${since}`, ise: `${beri} en fazla ${t.tr()} geçtiyse`, ol: `${beri} en fazla ${t.tr()} geçtiği`};
        default: return null;
      }
    }
    // millis() >= nextStep
    if (s.timeUnit(l) && (s.timeUnit(r) || s.calc(r)) && (op === '>=' || op === '>' || op === '<')) {
      const clock = code(this.src(n));
      if (s.calc(r)) {
        const t = this.measure(r, s.timeUnit(l));
        if (s.calc(r).v === 0) return null;
        // `now` may be older than this moment, so it is named; millis() is always this moment
        const at = n.k === 'call' ? '' : `${clock} anında `, claimOf = (en, tr, end) => ({en: n.k === 'call' ? `the program has been running for ${en}` : `at the moment ${clock} the program had been running for ${en}`, ise: `${at}program başlayalı ${tr} ${end[0]}`, ol: `${at}program başlayalı ${tr} ${end[1]}`});
        return op === '<' ? claimOf('less than ' + t.en, 'henüz ' + t.tr(), ['olmadıysa', 'olmadığı']) : op === '>' ? claimOf('more than ' + t.en, t.tr('from') + ' fazla', ['olduysa', 'olduğu']) : claimOf('at least ' + t.en, 'en az ' + t.tr(), ['olduysa', 'olduğu']);
      }
      const goal = code(this.src(r));
      return op === '<' ? {en: `the clock ${clock} has not reached ${goal} yet`, ise: `${clock} henüz ${goal} anına ulaşmadıysa`, ol: `${clock} henüz ${goal} anına ulaşmadığı`}
        : {en: `the clock ${clock} has reached ${goal}`, ise: `${clock} artık ${goal} anına ulaştıysa`, ol: `${clock} artık ${goal} anına ulaştığı`};
    }
    return null;
  }
  divisible(n, yes) {
    const x = this.noun(n.l), by = this.s.calc(n.r);
    if (by?.v === 2) {
      return yes ? {en: `${x.en} is even`, ise: `${x.tr()} çift sayıysa`, ol: `${x.tr()} çift sayı olduğu`} : {en: `${x.en} is odd`, ise: `${x.tr()} tek sayıysa`, ol: `${x.tr()} tek sayı olduğu`};
    }
    const b = this.noun(n.r);
    return yes ? {en: `${x.en} can be divided by ${b.en} without a rest`, ise: `${x.tr()} ${b.tr()} ile tam bölünüyorsa`, ol: `${x.tr()} ${b.tr()} ile tam bölündüğü`}
      : {en: `${x.en} cannot be divided by ${b.en} without a rest`, ise: `${x.tr()} ${b.tr()} ile tam bölünmüyorsa`, ol: `${x.tr()} ${b.tr()} ile tam bölünmediği`};
  }
  pressedKey(yes) {
    return yes ? {en: 'a key was pressed', ise: 'bir tuşa basıldıysa', ol: 'bir tuşa basıldığı'} : {en: 'no key was pressed', ise: 'hiçbir tuşa basılmadıysa', ol: 'hiçbir tuşa basılmadığı'};
  }
  /** A value used as a condition by itself: if (ledOn), if (Serial.available()) */
  truth(n, yes) {
    const s = this.s, name = n.k === 'id' ? n.name : null;
    if (name === 'true' || name === 'false' || (n.k === 'num' && s.calc(n))) return unknown('always the same');
    if (n.k === 'call') {
      const entry = this.entry(n), key = s.callKey(n);
      if (key === 'digitalRead') return this.comparisonOfPin(n, yes);
      if (entry?.when) return this.filledClaim(entry.when, n, yes);
      if (key === 'Keypad.getKey') return this.pressedKey(yes);
      const own = s.funcs.get(idName(n.f));
      if (!own) unknown('unknown call in a condition');
      const text = code(this.src(n));
      if (['bool', 'boolean'].includes(own.type.name)) { const v = code(String(yes)); return {en: `${text} returns ${v}`, ise: `${text} ${v} döndürürse`, ol: `${text} ${v} döndürdüğü`}; }
      return yes ? {en: `${text} does not return 0`, ise: `${text} 0 döndürmezse`, ol: `${text} 0 döndürmediği`} : {en: `${text} returns 0`, ise: `${text} 0 döndürürse`, ol: `${text} 0 döndürdüğü`};
    }
    if (name === 'Serial') return yes ? {en: 'the serial connection is ready', ise: 'seri bağlantı hazırsa', ol: 'seri bağlantı hazır olduğu'} : {en: 'the serial connection is not ready', ise: 'seri bağlantı hazır değilse', ol: 'seri bağlantı hazır olmadığı'};
    if (n.k === 'bin' && n.op === '%') return this.divisible(n, !yes);
    if (s.comesFrom(n, 'Keypad.getKey')) return this.pressedKey(yes);
    const type = s.typeOf(n), x = this.noun(n);
    if (type === 'bool' || type === 'boolean') { const v = code(String(yes)); return claim(`${x.en} is ${v}`, `${x.tr()} ${v}`); }
    if (!type || type === 'String') unknown('not a condition');
    return yes ? claim(`${x.en} is not 0`, `${x.tr()} 0`, 'değil') : claim(`${x.en} is 0`, `${x.tr()} 0`);
  }
  comparisonOfPin(n, yes) { const pin = this.pin(n.args[0]), v = code(yes ? 'HIGH' : 'LOW'); return claim(`${pin.en} is ${v}`, `${pin.tr()} ${v}`); }
  filledClaim(when, call, yes) { const A = this.accessor(call); return sentenceClaim(when.map((t, i) => this.fill(t, A, i < 2 ? 'en' : 'tr')), yes); }
  /** What a condition means for a button with a pull-up or for a failed measurement, as a second sentence */
  notesFor(cond) {
    let hit = null, failed = false;
    link(cond, cond.up, n => {
      if (n.k === 'call' && idName(n.f) === 'isnan') failed = true;
      const x = bare(n);
      if (x === n && n.k === 'call' && idName(n.f) === 'digitalRead' && this.s.isPullupButton(n.args[0])) {
        // a bare digitalRead(BUTTON) is a condition only below !, && and ||
        let up = n.up, level = 'HIGH';
        while (up && (up.k === 'paren' || (up.k === 'un' && up.op === '!') || (up.k === 'bin' && ['&&', '||'].includes(up.op)))) { if (up.k === 'un') level = level === 'HIGH' ? 'LOW' : 'HIGH'; if (up === bare(cond)) break; up = up.up; }
        if (n === bare(cond) || up === bare(cond)) hit ||= level;
      }
      if (n.k !== 'bin' || !['==', '!='].includes(n.op)) return;
      const l = bare(n.l), level = idName(n.r);
      const button = (l.k === 'call' && idName(l.f) === 'digitalRead' && this.s.isPullupButton(l.args[0])) || (l.k !== 'call' && this.s.isButtonState(l));
      if (button && (level === 'LOW' || level === 'HIGH')) hit ||= level;
    });
    if (failed) return [{en: 'A sensor that does not answer gives `NaN`, which means “not a number”', tr: 'Cevap vermeyen bir sensörden `NaN`, yani “sayı değil” sonucu gelir'}];
    return hit === 'LOW' ? [{en: '`LOW` means the button is pressed: it connects the pin to GND', tr: '`LOW`, butonun basılı olduğunu gösterir: basılan buton pini GND’ye bağlar'}]
      : hit ? [{en: '`HIGH` means the button is released: the pull-up holds the pin at ' + this.volt.en, tr: '`HIGH`, butonun basılı olmadığını gösterir: pull-up direnci pini ' + this.volt.tr + ' seviyesinde tutar'}] : [];
  }

  // ---- the tables ----
  /** Row of a call in FUNCTIONS or METHODS: {do, is, when} or null */
  entry(call) {
    const key = this.s.callKey(call);
    if (!key || this.s.funcs.has(key)) return null;
    const [cls, name] = key.split('.'), row = name ? METHODS[cls]?.[name] : FUNCTIONS[key];
    return !row ? null : Array.isArray(row) || typeof row === 'function' ? {do: row} : row;
  }
  accessor(call, args = call.args) {
    const s = this.s, at = i => args[i] || unknown('missing argument');
    return {
      args, n: args.length, call, at, o: call.f?.k === 'member' ? this.src(call.f.x) : call.name || '',
      v: i => (args[i] ? s.calc(args[i])?.v ?? null : null), id: i => idName(args[i]), src: i => this.src(at(i)), is: (i, ...names) => names.includes(idName(args[i])),
      type: i => s.typeOf(at(i)), t: this
    };
  }
  /** Fills {o} object, {0:to} noun, {p0:at} pin, {s0} source text, {0 ms} value with a unit, {v} volts of the board */
  fill(template, A, lang) {
    return template.replace(/\{([^{}]+)\}/g, (all, spec) => {
      if (spec === 'o') return code(A.o);
      if (spec === 'v' || spec === 'v:to') return spec === 'v' ? this.volt[lang] : lang === 'tr' ? this.volt.to : this.volt.en;
      const m = spec.match(/^([ps]?)(\d)(?: (\w+))?(?::(\w+))?$/) || unknown('template ' + all), node = A.at(Number(m[2]));
      if (m[1] === 's') return code(this.src(node));
      const thing = m[1] === 'p' ? this.pin(node, A.analog) : m[3] ? this.measure(node, m[3]) : this.noun(node);
      return lang === 'tr' ? thing.tr(m[4]) : thing.en;
    });
  }
  /** Table row → action {en, tr, notes}. "|" separates further sentences. */
  action(row, A) {
    const r = (typeof row === 'function' ? row(A) : row) || unknown('row without a text');
    const en = r[0].split('|'), tr = r[1].split('|');
    const [first, ...notes] = en.map((t, i) => ({en: reveal(this.fill(t, A, 'en')), tr: reveal(this.fill(tr[i], A, 'tr'))}));
    return {...first, notes};
  }
  callNoun(n, long = false) {
    const s = this.s, name = idName(n.f), text = this.src(n);
    if (name === 'F' && n.args.length === 1) return this.noun(n.args[0], {long});
    if (name === 'String' && n.args.length === 1 && s.typeOf(n.args[0]) !== 'String') return coded(text, 'metni', (long ? 'the text ' : '') + code(text));
    const entry = this.entry(n);
    if (entry?.is) {
      const A = this.accessor(n); A.analog = name === 'analogRead';
      const row = typeof entry.is === 'function' ? entry.is(A) : entry.is;
      if (row) { const tr = this.fill(row[1], A, 'tr'); return word(this.fill(row[0], A, 'en'), tr, row[2]); }
    }
    return coded(text, 'sonucu', (long ? 'the result of ' : '') + code(text));
  }
}
const rootNode = node => { const n = bare(node); return n.k === 'member' || n.k === 'index' ? rootNode(n.x) : n; };
const sentenceClaim = ([en, enNot, ise, ol, iseNot, olNot], yes = true) => (yes ? {en, ise, ol} : {en: enNot, ise: iseNot, ol: olNot});
const CONNECTED = ['the board is connected to the Wi-Fi network', 'the board is not connected to the Wi-Fi network yet', 'kart Wi-Fi ağına bağlandıysa', 'kart Wi-Fi ağına bağlı olduğu', 'kart henüz Wi-Fi ağına bağlanmadıysa', 'kart Wi-Fi ağına bağlanmadığı'];

// ------------------------------------------------------------------------------------------------
// 5. Tables: what functions, methods and libraries do
// ------------------------------------------------------------------------------------------------
// A row is [English, Turkish] or a function of the arguments that returns such a pair (null: not understood).
//   do     what the call does; "|" starts a further sentence
//   is     its result as a noun; a third value true marks a Turkish noun that already has its own ending
//   when   its result as a condition: true, not true (English); ise, olduğu, the same two for "not true" (Turkish)
const RETURNS = {
  float: words('DHT.readTemperature DHT.readHumidity DHT.computeHeatIndex RTC_DS3231.getTemperature Serial.parseFloat Preferences.getFloat String.toFloat sqrt pow sin cos tan atan atan2 log log10 exp fabs radians degrees fmod'),
  int: words('touchRead analogReadMilliVolts analogRead digitalRead Serial.available Serial.read Serial.parseInt Wire.read Wire.available EEPROM.read Preferences.getInt Servo.read String.toInt String.length String.indexOf WiFi.RSSI Adafruit_NeoPixel.numPixels Adafruit_SSD1306.width Adafruit_SSD1306.height DateTime.hour DateTime.minute DateTime.second DateTime.day DateTime.month DateTime.year DateTime.dayOfTheWeek bitRead lowByte highByte shiftIn floor ceil round strlen atoi digitalPinToInterrupt'),
  long: words('millis micros pulseIn map random Preferences.getULong Preferences.getLong Preferences.getUInt DateTime.unixtime'),
  bool: words('isnan DHT.read IRrecv.decode MFRC522.PICC_IsNewCardPresent MFRC522.PICC_ReadCardSerial RTC_DS3231.begin RTC_DS3231.lostPower Adafruit_MPU6050.begin Adafruit_SSD1306.begin WebServer.hasArg Preferences.isKey Preferences.getBool WiFi.isConnected String.startsWith String.endsWith String.equals isDigit isAlpha'),
  char: words('Keypad.getKey Keypad.waitForKey String.charAt'),
  String: words('Serial.readString Serial.readStringUntil WiFi.localIP WiFi.SSID WiFi.macAddress WebServer.arg WebServer.uri Preferences.getString String.substring')
};
const FIELD_TYPES = {x: 'float', y: 'float', z: 'float', temperature: 'float', command: 'int', address: 'int', value: 'long', size: 'int'};
const FIELDS = {
  'acceleration.x': ['the acceleration along x (in m/s²)', 'sensörün x yönünde m/s² olarak ölçtüğü ivme'], 'acceleration.y': ['the acceleration along y (in m/s²)', 'sensörün y yönünde m/s² olarak ölçtüğü ivme'],
  'acceleration.z': ['the acceleration along z (in m/s²)', 'sensörün z yönünde m/s² olarak ölçtüğü ivme'],
  'gyro.x': ['the speed of rotation around x', 'x ekseni etrafındaki dönüş hızı', true], 'gyro.y': ['the speed of rotation around y', 'y ekseni etrafındaki dönüş hızı', true],
  'gyro.z': ['the speed of rotation around z', 'z ekseni etrafındaki dönüş hızı', true],
  'decodedIRData.command': ['the code of the pressed remote button', 'kumandada basılan tuşun kodu', true],
  'uid.size': ['the length of the card number in bytes', 'kart numarasının bayt sayısı', true]
};

const SECOND = {en: ['first', 'second', 'third', 'fourth'], tr: ['ilk', 'ikinci', 'üçüncü', 'dördüncü']};
const colour = (A, i) => (A.is(i, 'WHITE', 'SSD1306_WHITE') || A.v(i) === 1 ? 'on' : A.is(i, 'BLACK', 'SSD1306_BLACK') || A.v(i) === 0 ? 'off' : null);
/** OLED drawing: the colour decides between drawing and erasing */
const draw = (colourAt, en, tr) => A => {
  const c = colour(A, colourAt);
  if (!c) return null;
  const show = '|It becomes visible with the next `display()`', showTr = '|Bir sonraki `display()` ile ekranda görünür';
  return c === 'on' ? [`Draws ${en}${show}`, `${tr} çizer${showTr}`] : [`Erases ${en}${show}`, `${tr} siler${showTr}`];
};
const COORDS = ['x = {0}, y = {1}', 'x = {0}, y = {1}'];
const PWM = {en: '(PWM, pulse width modulation)', tr: '(PWM, darbe genişlik modülasyonu)'};

const FUNCTIONS = {
  // ---- pins ----
  pinMode: A => {
    if (A.is(1, 'OUTPUT')) return ['Makes {p0} an output: the program can put {v} or 0 V on it', '{p0:obj} çıkış yapar: program bu pine {v} ya da 0 V verebilir'];
    if (A.is(1, 'INPUT')) return ['Makes {p0} an input: the program can read the voltage that arrives there', '{p0:obj} giriş yapar: program bu pine gelen gerilimi okuyabilir'];
    if (A.is(1, 'INPUT_PULLUP')) {
      return ['Makes {p0} an input and switches on a resistor inside the chip that pulls the pin to {v}|Without contact it reads `HIGH`; a pressed button connects it to GND (0 V), so pressed reads `LOW`',
        '{p0:obj} giriş yapar ve çipin içindeki, pini {v:to} çeken direnci (pull-up) açar|Bağlantı yokken pin `HIGH` okunur; basılan buton pini GND’ye (0 V) bağladığı için basılıyken `LOW` okunur'];
    }
    if (A.is(1, 'INPUT_PULLDOWN')) return ['Makes {p0} an input and switches on a resistor inside the chip that pulls the pin to 0 V|Without contact it reads `LOW`', '{p0:obj} giriş yapar ve çipin içindeki, pini 0 V’a çeken direnci (pull-down) açar|Bağlantı yokken pin `LOW` okunur'];
    return null;
  },
  digitalWrite: A => {
    const s = A.t.s, value = bare(A.at(1)), name = idName(value), v = A.v(1);
    if (s.modes.get(rootName(A.at(0)))?.every(m => m !== 'OUTPUT')) return null;      // on an input this switches the pull-up
    const level = value.k === 'id' && !['HIGH', 'LOW'].includes(name) ? s.levelOf(value) : null;
    if (level) return [`Puts ${level === 'HIGH' ? '{v}' : '0 V'} on {p0}, because {s1} is \`${level}\``, `{s1} \`${level}\` olduğu için {p0:to} ${level === 'HIGH' ? '{v}' : '0 V'} verir`];
    if (name === 'HIGH' || name === 'true' || v === 1) return ['Puts {v} on {p0}', '{p0:to} {v} verir'];
    if (name === 'LOW' || name === 'false' || v === 0) return ['Puts 0 V on {p0}', '{p0:to} 0 V verir'];
    if (value.k === 'un' && value.op === '!' && s.callKey(bare(value.x)) === 'digitalRead' && A.t.src(bare(value.x).args[0]) === A.src(0)) {
      return ['Flips {p0}: if it gives {v} now, it goes to 0 V, and the other way round', '{p0:obj} tersine çevirir: şu an {v} ise 0 V, 0 V ise {v} olur'];
    }
    if (value.k === 'tern') {
      const level = n => ({HIGH: 1, LOW: 0, true: 1, false: 0}[s.levelOf(n) || idName(n)] ?? s.calc(n)?.v), x = level(value.x), y = level(value.y);
      if (!((x === 1 && y === 0) || (x === 0 && y === 1))) return null;
      const c = A.t.cond(value.c), [a, b] = x ? ['{v}', '0 V'] : ['0 V', '{v}'];
      return [`Puts ${a} on {p0} if ${raw(c.en)}, otherwise ${b}`, `${raw(c.ise)} {p0:to} ${a}, değilse ${b} verir`];
    }
    const type = s.typeOf(value);
    if (value.k === 'id' && type && type !== 'bool' && type !== 'boolean') return ['Puts {v} on {p0} if {s1} is `HIGH`, and 0 V if it is `LOW`', '{s1} `HIGH` ise {p0:to} {v}, `LOW` ise 0 V verir'];
    if (type !== 'bool' && type !== 'boolean') return ['Puts {v} or 0 V on {p0}, depending on {s1}: `HIGH` (1) gives {v}, `LOW` (0) gives 0 V', '{s1} değerine göre {p0:to} {v} ya da 0 V verir: `HIGH` (1) {v}, `LOW` (0) 0 V demektir'];
    const c = A.t.cond(value);
    return [`Puts {v} on {p0} if ${raw(c.en)}, otherwise 0 V`, `${raw(c.ise)} {p0:to} {v}, değilse 0 V verir`];
  },
  digitalRead: {
    do: A => (A.t.s.isPullupButton(A.at(0)) ? ['Reads {p0}|Because of `INPUT_PULLUP`, `LOW` means pressed and `HIGH` means released', '{p0:obj} okur|`INPUT_PULLUP` nedeniyle `LOW` basılı, `HIGH` basılı değil demektir']
      : ['Reads {p0}|`HIGH` stands for about {v}, `LOW` for about 0 V', '{p0:obj} okur|`HIGH` yaklaşık {v}, `LOW` yaklaşık 0 V demektir']),
    is: ['the state of {p0}', '{p0:of} durumu', true]
  },
  analogRead: {
    do: A => { A.analog = true; const max = A.t.b.adcMax; return [`Measures the voltage on {p0}|0 V gives 0, ${A.t.b.avr ? '{v}' : 'about {v}'} gives ${max}`, `{p0:atki} gerilimi ölçer|0 V için 0, ${A.t.b.avr ? '' : 'yaklaşık '}{v} için ${max} okunur`]; },
    is: ['the value read on {p0}', '{p0:at} okunan değer']
  },
  analogWrite: A => {
    const v = A.v(1), pin = A.t.pinLabel(A.at(0)), max = 255;
    if (v !== null && (v < 0 || v > max)) return null;
    if (A.t.b.avr && typeof pin === 'number' && !A.t.b.pwm.has(pin)) return [`{p0} has no PWM on this board: values from 128 on give {v}, smaller ones 0 V`, `Bu kartta {p0:at} PWM yoktur: 128 ve üstü değerler {v}, daha küçükler 0 V verir`];
    if (v === 0) return ['Switches {p0} off: with the value 0 it is never on', '{p0:obj} kapatır: 0 değerinde pin hiç açılmaz'];
    if (v === max) return ['Switches {p0} on all the time: 255 is the largest value', '{p0:obj} sürekli açık tutar: 255 en büyük değerdir'];
    const fast = [`Switches {p0} on and off very fast ${PWM.en}`, `{p0:obj} çok hızlı açıp kapatır ${PWM.tr}`];
    if (v !== null) { const part = Math.round(v / max * 100) || 'less than 1'; return [`${fast[0]}: it is on ${part} % of the time (${v} of 255${nameIn(A, 1)})`, `${fast[1]}: açık kalma oranı %${part === 'less than 1' ? '1’in altında' : part} (255 üzerinden ${v}${nameIn(A, 1)})`]; }
    return [`${fast[0]}|{s1} sets how much of the time it is on: 0 is never, 255 is always`, `${fast[1]}|Açık kalma oranını {s1} belirler: 0 hiç, 255 sürekli açık demektir`];
  },
  tone: A => {
    const main = ['Plays a tone of {1 hz} on {p0}', '{p0:from} {1 hz} frekansında ses verir'], v = A.v(1);
    const what = v === null ? ['', ''] : [`, ${digits(v)} vibrations per second`, `, yani saniyede ${digitsTr(v)} titreşim`];
    if (A.n === 3) return [`Plays a tone of {1 hz} on {p0} for {2 ms}|The program does not wait for the end of the tone`, `{p0:from} {2 ms} boyunca {1 hz} frekansında ses verir|Program sesin bitmesini beklemez`];
    return [`${main[0]}${what[0]}|It sounds until \`noTone()\` or the next \`tone()\``, `${main[1]}${what[1]}|Ses, \`noTone()\` ya da bir sonraki \`tone()\` satırına kadar sürer`];
  },
  noTone: ['Stops the tone on {p0}', '{p0:atki} sesi keser'],
  pulseIn: {
    do: A => {
      const level = idName(A.at(1));
      if (level !== 'HIGH' && level !== 'LOW') return null;
      const out = A.n > 2 ? ['|If nothing comes within {2 us}, the result is 0', '|{2 us} içinde darbe gelmezse sonuç 0 olur'] : ['|If no pulse comes within 1 second, the result is 0', '|1 saniye içinde darbe gelmezse sonuç 0 olur'];
      return [`Waits for a pulse on {p0} and measures how long the pin stays \`${level}\`, in microseconds (millionths of a second),${out[0]}`, `{p0:at} bir darbe bekler, pinin kaç mikrosaniye (saniyenin milyonda biri) \`${level}\` kaldığını ölçer${out[1]}`];
    }
  },
  shiftOut: A => (A.is(2, 'MSBFIRST', 'LSBFIRST') ? [`Sends the 8 bits of {s3} one after the other on {p0}; each pulse on {p1} hands over one bit|\`${idName(A.at(2))}\` starts with the ${A.is(2, 'MSBFIRST') ? 'highest' : 'lowest'} bit`,
    `{s3} değerinin 8 bitini {p0:from} art arda gönderir; {p1:atki} her darbe bir biti aktarır|\`${idName(A.at(2))}\`, ${A.is(2, 'MSBFIRST') ? 'en yüksek' : 'en düşük'} bitle başlar`] : null),
  shiftIn: ['Reads 8 bits one after the other on {p0}; each pulse on {p1} fetches one bit', '{p0:from} art arda 8 bit okur; {p1:atki} her darbe bir bit getirir'],
  analogReadResolution: ['Sets the resolution of `analogRead()` to {0} bits', '`analogRead()` çözünürlüğünü {0} bit yapar'],
  analogReference: A => (A.is(0, 'INTERNAL') ? ['Makes `analogRead()` measure against 1.1 V: 1023 now stands for 1.1 V', '`analogRead()` ölçümünü 1,1 V’a göre yapar: 1023 artık 1,1 V demektir'] : null),
  ledcAttach: ['Prepares {p0} for PWM (pulse width modulation) with {1 hz} and {2} bits of resolution', '{p0:obj} PWM (darbe genişlik modülasyonu) için hazırlar: {1 hz}, {2} bit çözünürlük'],
  ledcWrite: A => {
    const s = A.t.s, ready = s.calls.find(c => s.callKey(c) === 'ledcAttach' && c.args.length === 3 && A.t.src(c.args[0]) === A.src(0)), bits = ready ? s.calc(ready.args[2])?.v : null, v = A.v(1);
    if (!bits) return ['Sets how much of the time {p0} is on (PWM, pulse width modulation) to {1}|The larger the number, the longer it is on', '{p0:of} açık kaldığı süreyi (PWM, darbe genişlik modülasyonu) {1} yapar|Sayı büyüdükçe pin daha uzun süre açık kalır'];
    const top = 2 ** bits - 1;
    if (v !== null) return v < 0 || v > top + 1 ? null : [`Keeps {p0} on for ${Math.round(v / top * 100)} % of the time (PWM, pulse width modulation): {1} of ${top}`, `{p0:obj} zamanın %${Math.round(v / top * 100)} kadarında açık tutar (PWM, darbe genişlik modülasyonu): ${top} üzerinden {1}`];
    return [`Switches {p0} on and off very fast (PWM, pulse width modulation)|{1} sets how much of the time it is on: 0 is never, ${top} is the longest`, `{p0:obj} çok hızlı açıp kapatır (PWM, darbe genişlik modülasyonu)|Açık kaldığı süreyi {1} belirler: 0 hiç, ${top} en uzun süre demektir`];
  },
  touchRead: ['Measures the touch sensor on {p0}|On the ESP32 the number gets smaller when a finger touches the pin', '{p0:atki} dokunma sensörünü ölçer|ESP32’de pine parmakla dokununca sayı küçülür'],
  analogReadMilliVolts: ['Measures the voltage on {p0} in millivolts (1000 millivolts are 1 volt)', '{p0:atki} gerilimi milivolt olarak ölçer (1000 milivolt 1 volttur)'],

  // ---- time ----
  delay: ['Waits {0 ms}|The program does nothing else during this time', '{0 ms} bekler|Program bu sürede başka bir şey yapmaz'],
  delayMicroseconds: A => (A.v(0) !== null && A.v(0) < 1000 ? ['Waits {0 us} (millionths of a second)', '{0 us} (saniyenin milyonda biri) bekler'] : ['Waits {0 us}', '{0 us} bekler']),
  millis: {is: ['the milliseconds since the program started', 'program başladığından beri geçen milisaniye']},
  micros: {is: ['the microseconds since the program started', 'program başladığından beri geçen mikrosaniye']},

  // ---- numbers ----
  map: A => {
    const n = [1, 2, 3, 4].map(A.v), turned = n.every(v => v !== null) && (n[1] - n[0]) * (n[3] - n[2]) < 0;
    return [`Converts {0} from the range {1} to {2} into the range {3} to {4}${turned ? '|The larger the input, the smaller the result' : ''}`, `{0:obj} {1}–{2} aralığından {3}–{4} aralığına çevirir${turned ? '|Giriş büyüdükçe sonuç küçülür' : ''}`];
  },
  constrain: ['Limits {0} to the range {1} to {2}|Smaller values become {1}, larger ones {2}', '{0:obj} {1} ile {2} arasında tutar|Daha küçük değerler {1}, daha büyükler {2} olur'],
  min: ['Takes the smaller one of {0} and {1}', '{0} ve {1} arasından küçük olanı seçer'],
  max: ['Takes the larger one of {0} and {1}', '{0} ve {1} arasından büyük olanı seçer'],
  abs: ['Takes {0} without its minus sign', '{0:obj} eksi işareti olmadan alır'],
  sq: ['Multiplies {0} by itself', '{0:obj} kendisiyle çarpar'],
  sqrt: ['Calculates the square root of {0}', '{0:of} karekökünü hesaplar'],
  pow: ['Calculates {0} to the power of {1}', '{0} üssü {1} değerini hesaplar'],
  sin: ['Calculates the sine of {0}, an angle in radians', 'Radyan cinsinden verilen {0:of} sinüsünü hesaplar'],
  cos: ['Calculates the cosine of {0}, an angle in radians', 'Radyan cinsinden verilen {0:of} kosinüsünü hesaplar'],
  round: ['Rounds {0} to the nearest whole number', '{0:obj} en yakın tam sayıya yuvarlar'],
  floor: ['Rounds {0} down to a whole number', '{0:obj} aşağıya, tam sayıya yuvarlar'],
  ceil: ['Rounds {0} up to a whole number', '{0:obj} yukarıya, tam sayıya yuvarlar'],
  random: A => {
    const from = A.n > 1 ? A.v(0) : 0, to = A.v(A.n - 1), top = A.n - 1;
    if (from !== null && to !== null) return to > from ? [`Picks a random number from ${digits(from)} to ${digits(to - 1)}|The upper limit {${top}} itself never comes up`, `${digits(from)} ile ${digits(to - 1)} arasında rastgele bir sayı seçer|Üst sınır olan {${top}} hiç gelmez`] : null;
    return A.n > 1 ? ['Picks a random number: at least {0}, but smaller than {1}', 'Rastgele bir sayı seçer: en az {0}, ama {1:from} küçük'] : ['Picks a random number: at least 0, but smaller than {0}', 'Rastgele bir sayı seçer: en az 0, ama {0:from} küçük'];
  },
  randomSeed: A => {
    const from = bare(A.at(0)), read = from.k === 'call' && idName(from.f) === 'analogRead';
    if (!A.t.b.avr) return ['Gives the random numbers a new start value|The ESP32 does not need this line: its `random()` gives other numbers after every start anyway', 'Rastgele sayılar için yeni bir başlangıç değeri verir|ESP32’de bu satıra gerek yoktur: `random()` zaten her açılışta başka sayılar üretir'];
    return [`Gives the random numbers a new start value${read ? '; the voltage on an unconnected pin varies a little each time' : ''}|Without it, \`random()\` gives the same sequence after every start`,
      `Rastgele sayılar için yeni bir başlangıç değeri verir${read ? '; boştaki bir pinin gerilimi her seferinde biraz farklıdır' : ''}|Bu satır olmasa \`random()\` her açılışta aynı sırayı üretir`];
  },
  isnan: {when: ['{0} is not a valid number', '{0} is a valid number', '{0} geçerli bir sayı değilse', '{0} geçerli bir sayı olmadığı', '{0} geçerli bir sayıysa', '{0} geçerli bir sayı olduğu']},
  bitRead: {do: ['Reads bit {1} of {0}|Bits are counted from 0, starting at the right', '{0:of} {1} numaralı bitini okur|Bitler sağdan, 0’dan başlayarak sayılır']},
  bitWrite: ['Writes {2} into bit {1} of {s0}|Bits are counted from 0, starting at the right', '{s0} değerinin {1} numaralı bitine {2} yazar|Bitler sağdan, 0’dan başlayarak sayılır'],
  bitSet: ['Sets bit {1} of {s0} to 1', '{s0} değerinin {1} numaralı bitini 1 yapar'],
  bitClear: ['Sets bit {1} of {s0} to 0', '{s0} değerinin {1} numaralı bitini 0 yapar'],
  lowByte: ['Takes the lower 8 bits of {0}', '{0:of} alt 8 bitini alır'],
  highByte: ['Takes the upper 8 bits of {0}', '{0:of} üst 8 bitini alır'],

  // ---- interrupts ----
  attachInterrupt: A => {
    const fn = idName(A.at(1)), mode = idName(A.at(2)), pin = bare(A.at(0));
    const change = {
      RISING: ['goes from `LOW` to `HIGH`', '`LOW` seviyesinden `HIGH` seviyesine geçtiği'], FALLING: ['goes from `HIGH` to `LOW`', '`HIGH` seviyesinden `LOW` seviyesine geçtiği'],
      CHANGE: ['changes between `HIGH` and `LOW`', '`HIGH` ile `LOW` arasında değiştiği']
    }[mode];
    if (!fn || !change || pin.k !== 'call' || idName(pin.f) !== 'digitalPinToInterrupt') return null;
    return [`From now on the board runs \`${fn}()\` the moment {p0} ${change[0]} (\`${mode}\`), no matter what the program is doing|This is called an interrupt`,
      `Bundan sonra {p0} ${change[1]} anda (\`${mode}\`) kart, program ne yapıyor olursa olsun \`${fn}()\` fonksiyonunu çalıştırır|Buna kesme (interrupt) denir`];
  },
  detachInterrupt: ['Switches the interrupt on {p0} off again', '{p0:atki} kesmeyi (interrupt) yeniden kapatır'],
  noInterrupts: ['Holds back all interrupts, so that nothing can change a value while the next lines read it', 'Bütün kesmeleri bekletir; böylece sonraki satırlar bir değeri okurken o değer değişemez'],
  interrupts: ['Allows interrupts again', 'Kesmelere yeniden izin verir'],

  // ---- text ----
  sprintf: A => format(A, 1), snprintf: A => format(A, 2),
  strcpy: ['Copies {1} into {s0}', '{1:obj} {s0} dizisine kopyalar'],
  strlen: {is: ['the number of characters in {s0}', '{s0} metnindeki karakter sayısı', true]},
  dtostrf: ['Writes the number {0} as text into {s3}, with {2} decimal places', '{0:obj} virgülden sonra {2} basamakla metne çevirip {s3} dizisine yazar'],
  isDigit: {when: ['{0} is a digit', '{0} is not a digit', '{0} bir rakamsa', '{0} bir rakam olduğu', '{0} bir rakam değilse', '{0} bir rakam olmadığı']}
};
/** ", `NAME`" for a constant that hides behind a number */
const nameIn = (A, i) => raw(A.t.tag(A.at(i))).replace(' (', ', ').replace(')', '');

// "%d %s" and the values that take their places
function format(A, at) {
  const text = bare(A.at(at)), string = text.k === 'call' && idName(text.f) === 'F' ? bare(text.args[0]) : text;
  if (string.k !== 'str') return null;
  const marks = string.v.match(/%[-+ 0#]*\d*(\.\d+)?(l{0,2}|h{0,2}|z)[diuoxXfFeEgGcsp]/g) || [], values = A.args.slice(at + 1).map(v => code(A.t.src(v)));
  if (marks.length !== values.length || marks.length > 6) return null;
  const [en, tr] = at ? ['Builds a text in {s0}', '{s0} içinde bir metin oluşturur'] : ['Sends a text to the serial monitor', 'Seri monitöre bir metin gönderir'];
  if (!marks.length) return at ? null : ['Sends the text ' + raw(code(`"${string.v}"`)) + ' to the serial monitor', raw(code(`"${string.v}"`)) + ' metnini seri monitöre gönderir'];
  if (marks.length === 1) return [`${en}: ${raw(values[0])} takes the place of ${code(raw(marks[0]))}`, `${tr}: ${code(raw(marks[0]))} yerine ${raw(values[0])} yazılır`];
  return [`${en}|The markers that start with \`%\` are replaced in this order by ${raw(listOf(values, 'en'))}`, `${tr}|\`%\` ile başlayan işaretlerin yerine sırayla ${raw(listOf(values, 'tr'))} yazılır`];
}

// Text from the sketch inside a row: its own {, } and | must not be read as marks of the table
const HIDE = {'{': '\u0001', '}': '\u0002', '|': '\u0003'}, SHOW = {'\u0001': '{', '\u0002': '}', '\u0003': '|'};
const raw = text => text.replace(/[{}|]/g, c => HIDE[c]);
const reveal = text => text.replace(/[\u0001-\u0003]/g, c => SHOW[c]);

// ---- print and println of the serial monitor and of the displays ----
const PLACES = {
  Serial: {en: ['Sends ', ' to the serial monitor', ' and ends the line'], tr: ['', ' seri monitöre gönderir', ' ve satırı bitirir'], after: [' a new line begins', ' yeni satıra geçilir'], empty: ['Ends the line in the serial monitor', 'Seri monitörde satırı bitirir']},
  Adafruit_SSD1306: {en: ['Writes ', ' into the picture of {o}', ' and moves the cursor to the next line'], tr: ['', ' {o} görüntüsüne yazar', ' ve imleci alt satıra alır'], after: [' the cursor moves to the next line', ' imleç alt satıra geçer'], empty: ['Moves the cursor of {o} to the next line', '{o} imlecini alt satıra alır']},
  LiquidCrystal_I2C: {en: ['Writes ', ' on the display {o}, starting at the cursor', null], tr: ['', ' {o} ekranına, imlecin bulunduğu yerden başlayarak yazar', null]}
};
const BASES = {HEX: ['as a hexadecimal number (base 16)', 'onaltılık sayı olarak'], BIN: ['as a binary number (base 2)', 'ikilik sayı olarak'], DEC: ['as a decimal number', 'onluk sayı olarak'], OCT: ['as an octal number (base 8)', 'sekizlik sayı olarak']};
const print = (place, line) => A => {
  const p = PLACES[place], t = A.t, end = line ? 2 : 1;
  if (line && !p.en[2]) return null;
  if (!A.n || (bare(A.at(0)).k === 'str' && bare(A.at(0)).v === '')) return line ? p.empty : null;
  const x = bare(A.at(0)), type = t.s.typeOf(x);
  let how = ['', ''];
  if (A.n > 1) {
    const base = BASES[idName(A.at(1))], places = A.v(1);
    if (base) how = [' ' + base[0], ' ' + base[1]];
    else if (places !== null && FLOATS.has(type)) how = places === 0 ? [' without decimal places', ' virgülden sonrası olmadan'] : [` with ${places} decimal ${places === 1 ? 'place' : 'places'}`, ` virgülden sonra ${places} basamakla`];
    else return null;
  }
  const last = i => (end === 2 ? i[2] : '');
  let en, tr;
  if (x.k === 'tern' || ((type === 'bool') && x.k !== 'id' && x.k !== 'call' && x.k !== 'index' && x.k !== 'member')) {
    const c = t.cond(x.k === 'tern' ? x.c : x), [a, b] = x.k === 'tern' ? [t.noun(x.x, {long: true}), t.noun(x.y, {long: true})] : [numeral(1), numeral(0)];
    en = `${p.en[0]}${raw(a.en)}${how[0]}${p.en[1]} if ${raw(c.en)}, otherwise ${raw(b.en)}`;
    tr = `${raw(c.ise)} ${raw(a.tr('obj'))}, değilse ${raw(b.tr('obj'))}${how[1]}${p.tr[1]}`;
    if (line) { en += '|After that' + p.after[0]; tr += '|Ardından' + p.after[1]; }
  } else {
    const n = t.noun(x, {long: true});
    en = `${p.en[0]}${raw(n.en)}${how[0]}${p.en[1]}${last(p.en)}`; tr = `${raw(n.tr('obj'))}${how[1]}${p.tr[1]}${last(p.tr)}`;
  }
  const flash = bare(A.at(0)).k === 'call' && idName(bare(A.at(0)).f) === 'F';
  return [en + (flash ? '|`F()` leaves the text in the program memory, so it takes no working memory (RAM)' : ''), tr + (flash ? '|`F()` metni program belleğinde bırakır; çalışma belleğinde (RAM) yer kaplamaz' : '')];
};
const METHODS = {
  Serial: {
    begin: ['Opens the serial connection to the computer at {0} baud (bits per second)|The serial monitor has to be set to the same number', 'Bilgisayarla seri bağlantıyı {0} baud (saniyede bit) hızında açar|Seri monitör de aynı sayıya ayarlı olmalı'],
    print: print('Serial'), println: print('Serial', true), printf: A => format(A, 0),
    write: ['Sends {0} as a single byte to the computer', '{0:obj} tek bir bayt olarak bilgisayara gönderir'],
    available: {
      is: ['the number of characters that are waiting', 'okunmayı bekleyen karakter sayısı', true],
      when: ['a character from the computer is waiting', 'no character from the computer is waiting', 'bilgisayardan bir karakter geldiyse', 'bilgisayardan gelen karakter olduğu', 'bilgisayardan karakter gelmediyse', 'bilgisayardan karakter gelmediği']
    },
    read: {do: ['Takes the next character that came from the computer', 'Bilgisayardan gelen sıradaki karakteri alır']},
    readStringUntil: {do: A => (bare(A.at(0)).v === "'\\n'" ? ['Reads the text from the computer up to the end of the line', 'Bilgisayardan gelen metni satır sonuna kadar okur'] : ['Reads the text from the computer up to {0}', 'Bilgisayardan gelen metni {0:to} kadar okur'])},
    readString: {do: ['Reads all the text that came from the computer', 'Bilgisayardan gelen bütün metni okur']},
    parseInt: {do: ['Looks for the next whole number in the text from the computer', 'Bilgisayardan gelen metindeki sıradaki tam sayıyı okur']},
    parseFloat: {do: ['Looks for the next number in the text from the computer', 'Bilgisayardan gelen metindeki sıradaki sayıyı okur']},
    setTimeout: ['Sets how long reading from the computer waits for more text: {0 ms}', 'Bilgisayardan okurken yeni karakterlerin en fazla ne kadar bekleneceğini ayarlar: {0 ms}'],
    flush: ['Waits until everything has been sent to the computer', 'Her şey bilgisayara gönderilene kadar bekler']
  },
  Servo: {
    attach: A => (A.n === 1 ? ['Connects {o} to {p0}|From now on this pin sends the servo 50 pulses per second; their length sets the angle', '{o} servosunu {p0:to} bağlar|Bu pin bundan sonra servoya saniyede 50 darbe gönderir; açıyı darbenin uzunluğu belirler']
      : A.n === 3 ? ['Connects {o} to {p0}|A pulse of {1 us} stands for 0 degrees, one of {2 us} for 180', '{o} servosunu {p0:to} bağlar|{1 us} uzunluğundaki darbe 0 derece, {2 us} uzunluğundaki darbe 180 derece demektir'] : null),
    detach: ['Stops the pulses to {o}|The servo no longer holds its angle by force', '{o} servosuna giden darbeleri keser|Servo artık açısını zorla korumaz'],
    write: ['Turns {o} to {0 deg}|The program does not wait until the servo has arrived', '{o} servosunu {0 deg:to} döndürür|Program servonun oraya varmasını beklemez'],
    writeMicroseconds: ['Sends {o} pulses of {0 us}|Their length sets the angle, about 1500 is the middle', '{o} servosuna {0 us} uzunluğunda darbeler gönderir|Açıyı darbenin uzunluğu belirler, orta konum yaklaşık 1500’dür'],
    read: {is: ['the angle {o} was last sent to', '{o} servosuna en son verilen açı']},
    setPeriodHertz: ['Sets the number of pulses per second for {o} to {0}', '{o} servosuna saniyede gönderilen darbe sayısını {0} yapar']
  },
  Stepper: {
    setSpeed: ['Sets the speed of {o} to {0 turn} per minute', '{o} hızını dakikada {0 turn:to} ayarlar'],
    step: A => {
      const v = A.v(0), wait = ['|The program waits here until the motor is done', '|Program motor durana kadar burada bekler'];
      if (v === null) return [`Turns {o} by {0 step}; a negative number turns the other way${wait[0]}`, `{o} motorunu {0 step} döndürür; eksi sayı ters yöne döndürür${wait[1]}`];
      if (v < 0) return [`Turns {o} by ${digits(-v)} steps in the other direction${wait[0]}`, `{o} motorunu ters yönde ${digits(-v)} adım döndürür${wait[1]}`];
      return [`Turns {o} by {0 step}${wait[0]}`, `{o} motorunu {0 step} döndürür${wait[1]}`];
    }
  },
  LiquidCrystal_I2C: {
    init: ['Starts the display {o}', '{o} ekranını başlatır'], begin: ['Starts the display {o}', '{o} ekranını başlatır'],
    backlight: ['Switches the light behind the characters on', 'Ekranın arka ışığını açar'], noBacklight: ['Switches the light behind the characters off', 'Ekranın arka ışığını kapatır'],
    clear: ['Clears the display and moves the cursor to the top left corner', 'Ekranı temizler ve imleci sol üst köşeye alır'],
    home: ['Moves the cursor to the top left corner', 'İmleci sol üst köşeye alır'],
    setCursor: A => {
      const row = A.v(1), known = row !== null && SECOND.en[row];
      return known ? [`Moves the cursor to column {0} of the ${SECOND.en[row]} row|Columns and rows are counted from 0`, `İmleci ${SECOND.tr[row]} satırın {0} numaralı sütununa götürür|Satırlar ve sütunlar 0’dan sayılır`]
        : ['Moves the cursor to column {0} of row {1}|Columns and rows are counted from 0', 'İmleci {1} numaralı satırın {0} numaralı sütununa götürür|Satırlar ve sütunlar 0’dan sayılır'];
    },
    print: print('LiquidCrystal_I2C'), println: print('LiquidCrystal_I2C', true),
    createChar: ['Stores a character of your own in the display under the number {0}; {s1} holds its dots', 'Kendi çizdiğin karakteri ekrana {0} numarasıyla kaydeder; noktaları {s1} dizisindedir'],
    write: A => (A.v(0) !== null && A.v(0) < 8 ? ['Shows the character that you stored under the number {0} at the cursor', '{0} numarasıyla kaydettiğin karakteri imlecin olduğu yerde gösterir'] : null),
    cursor: ['Shows the cursor as a line', 'İmleci çizgi olarak gösterir'], noCursor: ['Hides the cursor', 'İmleci gizler'],
    blink: ['Makes the place of the cursor blink', 'İmlecin olduğu yeri yanıp söndürür'], noBlink: ['Stops the blinking of the cursor', 'İmlecin yanıp sönmesini durdurur'],
    display: ['Shows the characters again', 'Karakterleri yeniden gösterir'], noDisplay: ['Hides the characters without deleting them', 'Karakterleri silmeden gizler'],
    scrollDisplayLeft: ['Moves everything on the display one place to the left', 'Ekrandaki her şeyi bir hane sola kaydırır'], scrollDisplayRight: ['Moves everything on the display one place to the right', 'Ekrandaki her şeyi bir hane sağa kaydırır']
  },
  Adafruit_SSD1306: {
    begin: {
      do: A => (A.n > 1 ? ['Starts the display {o} at the address {s1}', '{s1} adresindeki {o} ekranını başlatır'] : null),
      when: ['{o} was started', '{o} could not be started', '{o} ekranı başlatılabildiyse', '{o} ekranı başlatılabildiği', '{o} ekranı başlatılamadıysa', '{o} ekranı başlatılamadığı']
    },
    clearDisplay: ['Empties the picture in the memory of the board|The screen itself changes with the next `display()`', 'Kartın belleğindeki görüntüyü boşaltır|Ekranın kendisi bir sonraki `display()` ile değişir'],
    display: ['Sends the finished picture to the screen|Everything written and drawn before becomes visible now', 'Hazırlanan görüntüyü ekrana gönderir|Daha önce yazılan ve çizilen her şey şimdi görünür'],
    setTextSize: A => (A.n === 1 && A.v(0) !== null ? [`Sets the text size to {0}: one character takes ${6 * A.v(0)} × ${8 * A.v(0)} pixels`, `Yazı boyunu {0} yapar: bir karakter ${6 * A.v(0)} × ${8 * A.v(0)} piksel yer kaplar`] : A.n === 1 ? ['Sets the text size to {0}', 'Yazı boyunu {0} yapar'] : null),
    setTextColor: A => {
      const c = colour(A, 0), back = A.n > 1 ? colour(A, 1) : null;
      if (!c || (A.n > 1 && !back)) return null;
      const say = {on: ['lit', 'yanan'], off: ['dark', 'sönük']};
      return back ? [`Writes text with ${say[c][0]} pixels on a background of ${say[back][0]} ones`, `Yazıyı ${say[back][1]} piksellerden oluşan zemine ${say[c][1]} piksellerle yazar`] : [`Writes text with ${say[c][0]} pixels from now on`, `Yazıyı bundan sonra ${say[c][1]} piksellerle yazar`];
    },
    setTextWrap: A => (A.is(0, 'false') ? ['Long text runs out of the picture instead of moving to the next line', 'Uzun yazı alt satıra geçmez, görüntünün dışına taşar'] : A.is(0, 'true') ? ['Long text continues in the next line', 'Uzun yazı alt satırdan devam eder'] : null),
    setCursor: [`The next text starts at ${COORDS[0]} (pixels, counted from the top left corner)`, `Sonraki yazı ${COORDS[1]} noktasından başlar (piksel, sol üst köşeden sayılır)`],
    print: print('Adafruit_SSD1306'), println: print('Adafruit_SSD1306', true),
    drawPixel: draw(2, `one pixel at ${COORDS[0]}`, `Ekranın ${COORDS[1]} noktasındaki pikseli`),
    drawLine: draw(4, 'a line from ({0}, {1}) to ({2}, {3})', '({0}, {1}) noktasından ({2}, {3}) noktasına bir çizgi'),
    drawFastHLine: draw(3, `a horizontal line of {2} pixels, starting at ${COORDS[0]}`, `${COORDS[1]} noktasından başlayan {2} piksellik yatay bir çizgi`),
    drawFastVLine: draw(3, `a vertical line of {2} pixels, starting at ${COORDS[0]}`, `${COORDS[1]} noktasından başlayan {2} piksellik dikey bir çizgi`),
    drawRect: draw(4, `the outline of a rectangle, {2} wide and {3} high, with its top left corner at ${COORDS[0]}`, `sol üst köşesi ${COORDS[1]} olan, {2} piksel genişlik ve {3} piksel yükseklikte bir dikdörtgen çerçeve`),
    fillRect: draw(4, `a filled rectangle, {2} wide and {3} high, with its top left corner at ${COORDS[0]}`, `sol üst köşesi ${COORDS[1]} olan, {2} piksel genişlik ve {3} piksel yükseklikte dolu bir dikdörtgen`),
    drawCircle: draw(3, `a circle with a radius of {2} pixels around ${COORDS[0]}`, `merkezi ${COORDS[1]} olan, {2} piksel yarıçaplı bir çember`),
    fillCircle: draw(3, `a filled circle with a radius of {2} pixels around ${COORDS[0]}`, `merkezi ${COORDS[1]} olan, {2} piksel yarıçaplı dolu bir daire`),
    drawTriangle: draw(6, 'a triangle with the corners ({0}, {1}), ({2}, {3}) and ({4}, {5})', 'köşeleri ({0}, {1}), ({2}, {3}) ve ({4}, {5}) olan bir üçgen'),
    fillTriangle: draw(6, 'a filled triangle with the corners ({0}, {1}), ({2}, {3}) and ({4}, {5})', 'köşeleri ({0}, {1}), ({2}, {3}) ve ({4}, {5}) olan dolu bir üçgen'),
    drawRoundRect: draw(5, `a rectangle with round corners, {2} wide and {3} high, starting at ${COORDS[0]}`, `${COORDS[1]} noktasından başlayan, {2} piksel genişlik ve {3} piksel yükseklikte, köşeleri yuvarlak bir çerçeve`),
    fillRoundRect: draw(5, `a filled rectangle with round corners, {2} wide and {3} high, starting at ${COORDS[0]}`, `${COORDS[1]} noktasından başlayan, {2} piksel genişlik ve {3} piksel yükseklikte, köşeleri yuvarlak dolu bir dikdörtgen`),
    drawBitmap: draw(5, `the picture {s2}, {3} × {4} pixels, with its top left corner at ${COORDS[0]}`, `sol üst köşesi ${COORDS[1]} olan {3} × {4} piksellik {s2} resmini`),
    fillScreen: A => ({on: ['Lights up all pixels of the picture', 'Görüntünün bütün piksellerini yakar'], off: ['Darkens all pixels of the picture', 'Görüntünün bütün piksellerini söndürür']}[colour(A, 0)]),
    invertDisplay: A => (A.is(0, 'true') ? ['Swaps lit and dark pixels on the screen', 'Ekranda yanan ve sönük pikselleri birbiriyle değiştirir'] : A.is(0, 'false') ? ['Shows the screen in its normal colours again', 'Ekranı yeniden normal renkleriyle gösterir'] : null),
    width: {is: ['the width of the screen in pixels', 'ekranın piksel olarak genişliği', true]}, height: {is: ['the height of the screen in pixels', 'ekranın piksel olarak yüksekliği', true]}
  },
  TM1637Display: {
    setBrightness: A => (A.n === 1 ? ['Sets the brightness of {o} to {0} (0 is the darkest, 7 the brightest)', '{o} parlaklığını {0} yapar (0 en sönük, 7 en parlak)'] : null),
    clear: ['Switches all segments of {o} off', '{o} göstergesinin bütün parçalarını söndürür'],
    showNumberDec: A => (A.n === 1 ? ['Shows the number {0} on {o}', '{o} göstergesinde {0} sayısını gösterir'] : A.n === 2 && A.is(1, 'true') ? ['Shows the number {0} on {o} and fills empty places with 0', '{o} göstergesinde {0} sayısını gösterir, boş haneleri 0 ile doldurur'] : A.n === 2 && A.is(1, 'false') ? ['Shows the number {0} on {o}', '{o} göstergesinde {0} sayısını gösterir'] : null),
    showNumberDecEx: A => {
      const dots = A.n > 1 ? A.v(1) : null, zeros = A.n > 2 && A.is(2, 'true');
      if (dots === null && !(A.n > 1 && bare(A.at(1)).k === 'tern')) return null;
      const colon = dots === null ? ['; {s1} decides about the colon', '; iki noktayı {s1} belirler'] : dots & 0x40 ? [' with the colon in the middle lit', ', ortadaki iki nokta yanar'] : dots === 0 ? [' without the colon', ', iki nokta sönüktür'] : null;
      return colon && [`Shows the number {0} on {o}${colon[0]}${zeros ? '|Empty places are filled with 0' : ''}`, `{o} göstergesinde {0} sayısını gösterir${colon[1]}${zeros ? '|Boş haneler 0 ile doldurulur' : ''}`];
    },
    setSegments: ['Switches the segments of {o} on and off one by one; each byte in {s0} describes one digit', '{o} göstergesinin parçalarını tek tek açıp kapatır; {s0} içindeki her bayt bir haneyi anlatır']
  },
  LedControl: {
    shutdown: A => (A.is(1, 'false') ? ['Wakes the display chip up; it starts in power-saving mode', 'Gösterge çipini uyandırır; çip güç tasarrufunda başlar'] : A.is(1, 'true') ? ['Puts the display chip into power-saving mode: all LEDs go dark', 'Gösterge çipini güç tasarrufuna alır: bütün LED’ler söner'] : null),
    setIntensity: ['Sets the brightness to {1} (0 is the darkest, 15 the brightest)', 'Parlaklığı {1} yapar (0 en sönük, 15 en parlak)'],
    clearDisplay: ['Switches all LEDs of the display off', 'Göstergenin bütün LED’lerini söndürür'],
    setLed: A => {
      const at = ['in row {1}, column {2}', '{1} numaralı satır, {2} numaralı sütundaki LED’i'];
      if (A.is(3, 'true') || A.v(3) === 1) return [`Switches the LED ${at[0]} on|Rows and columns are counted from 0`, `${at[1]} yakar|Satırlar ve sütunlar 0’dan sayılır`];
      if (A.is(3, 'false') || A.v(3) === 0) return [`Switches the LED ${at[0]} off|Rows and columns are counted from 0`, `${at[1]} söndürür|Satırlar ve sütunlar 0’dan sayılır`];
      return [`Switches the LED ${at[0]} on or off, depending on {s3}`, `${at[1]} {s3} değerine göre yakar ya da söndürür`];
    },
    setRow: ['Sets the 8 LEDs of row {1} at once: every 1 bit in {s2} is a lit LED', '{1} numaralı satırdaki 8 LED’i birden ayarlar: {s2} içindeki her 1 biti yanan bir LED demektir'],
    setColumn: ['Sets the 8 LEDs of column {1} at once: every 1 bit in {s2} is a lit LED', '{1} numaralı sütundaki 8 LED’i birden ayarlar: {s2} içindeki her 1 biti yanan bir LED demektir'],
    setDigit: ['Shows {2} in place {1} of the display', 'Göstergenin {1} numaralı hanesinde {2:obj} gösterir']
  },
  Adafruit_NeoPixel: {
    begin: ['Prepares the pin of {o} for sending', '{o} şeridinin pinini veri göndermeye hazırlar'],
    show: ['Sends the colours to the LEDs|Only now do the changes become visible', 'Renkleri LED’lere gönderir|Değişiklikler ancak şimdi görünür'],
    clear: ['Sets all LEDs of {o} to dark|It becomes visible with the next `show()`', '{o} şeridindeki bütün LED’leri sönük olarak ayarlar|Bir sonraki `show()` ile görünür'],
    setBrightness: ['Sets the brightness of {o} to {0} of 255', '{o} parlaklığını 255 üzerinden {0} yapar'],
    setPixelColor: A => (A.n === 4 ? ['Sets LED number {0} to red {1}, green {2}, blue {3}|It becomes visible with the next `show()`', '{0} numaralı LED’in rengini kırmızı {1}, yeşil {2}, mavi {3} yapar|Bir sonraki `show()` ile görünür']
      : A.n === 2 ? ['Gives LED number {0} the colour {1}|It becomes visible with the next `show()`', '{0} numaralı LED’e {1:obj} verir|Bir sonraki `show()` ile görünür'] : null),
    fill: A => (A.n === 1 ? ['Gives all LEDs of {o} the colour {0}|It becomes visible with the next `show()`', '{o} şeridindeki bütün LED’lere {0:obj} verir|Bir sonraki `show()` ile görünür'] : null),
    numPixels: {is: ['the number of LEDs on {o}', '{o} üzerindeki LED sayısı', true]},
    Color: {is: ['red {0}, green {1}, blue {2}', 'kırmızı {0}, yeşil {1}, mavi {2} rengi', true]}
  },
  DHT: {
    begin: ['Starts the sensor {o}', '{o} sensörünü başlatır'],
    readTemperature: {do: A => (A.n === 0 ? ['Reads the temperature in °C from {o}', '{o} sensöründen sıcaklığı °C olarak okur'] : A.is(0, 'true') ? ['Reads the temperature in °F from {o}', '{o} sensöründen sıcaklığı °F olarak okur'] : null), is: ['the temperature from {o}', '{o} sensöründen okunan sıcaklık']},
    readHumidity: {do: ['Reads the humidity of the air in percent from {o}', '{o} sensöründen havanın nemini yüzde olarak okur'], is: ['the humidity from {o}', '{o} sensöründen okunan nem']}
  },
  Keypad: {
    getKey: {do: ['Asks {o} whether a key has just been pressed|Without a key the result is empty (`NO_KEY`)', '{o} üzerinde yeni bir tuşa basılıp basılmadığına bakar|Basılmadıysa sonuç boştur (`NO_KEY`)']},
    waitForKey: {do: ['Waits until a key on {o} is pressed', '{o} üzerinde bir tuşa basılana kadar bekler']},
    setDebounceTime: ['Ignores the bouncing of the key contacts for {0 ms}', 'Tuş kontaklarının sıçramasını {0 ms} boyunca yok sayar']
  },
  IRrecv: {
    begin: A => ['Starts the infrared receiver on {p0}' + (A.is(1, 'ENABLE_LED_FEEDBACK') ? '|The LED on the board blinks when a signal comes in' : ''), '{p0:atki} kızılötesi alıcıyı başlatır' + (A.is(1, 'ENABLE_LED_FEEDBACK') ? '|Sinyal geldiğinde kart üzerindeki LED yanıp söner' : '')],
    enableIRIn: ['Starts the infrared receiver', 'Kızılötesi alıcıyı başlatır'],
    decode: {when: ['a signal from a remote control has arrived', 'no signal from a remote control has arrived', 'bir kumandadan sinyal geldiyse', 'bir kumandadan sinyal geldiği', 'kumandadan sinyal gelmediyse', 'kumandadan sinyal gelmediği']},
    resume: ['Makes the receiver ready for the next signal', 'Alıcıyı bir sonraki sinyale hazırlar']
  },
  MFRC522: {
    PCD_Init: ['Starts the card reader {o}', '{o} kart okuyucusunu başlatır'],
    PICC_IsNewCardPresent: {when: ['a new card is in front of the reader', 'no new card is in front of the reader', 'okuyucunun önüne yeni bir kart geldiyse', 'okuyucunun önünde yeni bir kart olduğu', 'okuyucunun önünde yeni bir kart yoksa', 'okuyucunun önünde yeni bir kart olmadığı']},
    PICC_ReadCardSerial: {when: ['the number of the card could be read', 'the number of the card could not be read', 'kartın numarası okunabildiyse', 'kartın numarası okunabildiği', 'kartın numarası okunamadıysa', 'kartın numarası okunamadığı']},
    PICC_HaltA: ['Tells the card to stop answering until it is taken away and held up again', 'Karta, uzaklaştırılıp yeniden yaklaştırılana kadar cevap vermemesini söyler'],
    PCD_StopCrypto1: ['Ends the encrypted connection to the card', 'Kartla kurulan şifreli bağlantıyı bitirir']
  },
  RTC_DS3231: {
    begin: {do: ['Starts the clock module {o}', '{o} saat modülünü başlatır'], when: ['the clock module {o} answers', 'the clock module {o} does not answer', '{o} saat modülü cevap veriyorsa', '{o} saat modülü cevap verdiği', '{o} saat modülü cevap vermiyorsa', '{o} saat modülü cevap vermediği']},
    lostPower: {when: ['the clock has lost its power and its time', 'the clock has kept its time', 'saat modülü güçsüz kalıp zamanı kaybettiyse', 'saat modülünün zamanı kaybettiği', 'saat modülü zamanı koruduysa', 'saat modülünün zamanı koruduğu']},
    adjust: A => (/__DATE__/.test(A.src(0)) && /__TIME__/.test(A.src(0)) ? ['Sets the clock to the date and time at which this program was compiled', 'Saati, bu programın derlendiği tarih ve saate ayarlar'] : /^DateTime\(/.test(A.src(0)) ? ['Sets the clock to the date and time in the brackets: year, month, day, hour, minute, second', 'Saati parantez içindeki tarih ve saate ayarlar: yıl, ay, gün, saat, dakika, saniye'] : null),
    now: {do: ['Reads the date and the time from {o}', '{o} modülünden tarih ve saati okur']},
    getTemperature: {do: ['Reads the temperature inside the clock module in °C', 'Saat modülünün içindeki sıcaklığı °C olarak okur'], is: ['the temperature inside the clock module', 'saat modülünün içindeki sıcaklık']}
  },
  DateTime: {
    hour: {is: ['the hour (0 to 23)', '0–23 arası saat değeri', true]}, minute: {is: ['the minute', 'dakika değeri', true]}, second: {is: ['the second', 'saniye değeri', true]}, day: {is: ['the day of the month', 'ayın günü', true]},
    month: {is: ['the month', 'ay numarası', true]}, year: {is: ['the year', 'yıl değeri', true]}, dayOfTheWeek: {is: ['the day of the week (0 is Sunday)', 'haftanın gün numarası', true]}, unixtime: {is: ['the number of seconds since 1 January 1970', '1 Ocak 1970’ten beri geçen saniye sayısı', true]}
  },
  Adafruit_MPU6050: {
    begin: {do: ['Starts the motion sensor {o}', '{o} hareket sensörünü başlatır'], when: ['the motion sensor {o} answers', 'the motion sensor {o} does not answer', '{o} hareket sensörü cevap veriyorsa', '{o} hareket sensörü cevap verdiği', '{o} hareket sensörü cevap vermiyorsa', '{o} hareket sensörü cevap vermediği']},
    getEvent: A => (A.n === 3 ? ['Measures once and fills the three variables: {s0} acceleration, {s1} rotation, {s2} temperature', 'Bir ölçüm yapar ve üç değişkeni doldurur: {s0} ivme, {s1} dönüş, {s2} sıcaklık'].map(t => t.replace(/\{s(\d)\}/g, (m, i) => code(raw(A.src(Number(i)).replace(/^&/, ''))))) : null),
    setAccelerometerRange: A => rangeRow(A, /MPU6050_RANGE_(\d+)_G$/, g => [`The sensor now measures accelerations up to ${g} times gravity (${g} g)`, `Sensör artık yer çekiminin ${g} katına (${g} g) kadar olan ivmeleri ölçer`]),
    setGyroRange: A => rangeRow(A, /MPU6050_RANGE_(\d+)_DEG$/, d => [`The sensor now measures rotation up to ${d} degrees per second`, `Sensör artık saniyede ${d} dereceye kadar olan dönüşleri ölçer`]),
    setFilterBandwidth: A => rangeRow(A, /MPU6050_BAND_(\d+)_HZ$/, h => [`The sensor smooths out vibrations faster than ${h} hertz`, `Sensör ${h} hertz üzerindeki hızlı titreşimleri yumuşatır`])
  },
  EEPROM: {
    begin: ['Reserves {0} bytes of permanent memory', 'Kalıcı bellekte {0} baytlık yer ayırır'], commit: ['Writes the changes into the permanent memory', 'Değişiklikleri kalıcı belleğe yazar'],
    read: {do: ['Reads the byte at address {0} of the EEPROM, the memory that keeps its content without power,', 'Elektrik kesilince silinmeyen bellek olan EEPROM’un {0} numaralı adresindeki baytı okur'], is: ['the byte at address {0} of the EEPROM', 'EEPROM’un {0} numaralı adresindeki bayt']},
    write: ['Writes {1} to address {0} of the EEPROM|The value stays there without power', 'EEPROM’un {0} numaralı adresine {1:obj} yazar|Değer elektrik kesilince de silinmez'],
    update: ['Writes {1} to address {0} of the EEPROM, but only if something else is stored there|Each address can only be written about 100000 times', 'EEPROM’un {0} numaralı adresine {1:obj} yazar, ama yalnızca orada başka bir değer varsa|Her adrese yaklaşık 100000 kez yazılabilir'],
    get: ['Reads the value that starts at address {0} of the EEPROM into {s1}', 'EEPROM’da {0} numaralı adresten başlayan değeri {s1} değişkenine okur'],
    put: ['Stores {1} in the EEPROM from address {0} on|The value stays there without power', '{1:obj} EEPROM’a, {0} numaralı adresten başlayarak kaydeder|Değer elektrik kesilince de silinmez']
  },
  Preferences: {
    begin: A => {
      const mode = A.is(1, 'true') ? [' for reading only', ' yalnızca okumak için'] : A.is(1, 'false') ? [' for reading and writing', ' okumak ve yazmak için'] : ['', ''];
      return [`Opens the section {0} in the permanent memory of the ESP32${mode[0]}`, `ESP32’nin kalıcı belleğindeki {0} adlı bölümü${mode[1]} açar`];
    },
    end: ['Closes the section in the permanent memory', 'Kalıcı bellekteki bölümü kapatır'], clear: ['Deletes everything in this section of the permanent memory', 'Kalıcı belleğin bu bölümündeki her şeyi siler'],
    remove: ['Deletes the entry {0} from the permanent memory', 'Kalıcı bellekten {0} kaydını siler'],
    isKey: {when: ['there is an entry {0} in the permanent memory', 'there is no entry {0} in the permanent memory', 'kalıcı bellekte {0} kaydı varsa', 'kalıcı bellekte {0} kaydı olduğu', 'kalıcı bellekte {0} kaydı yoksa', 'kalıcı bellekte {0} kaydı olmadığı']}
  },
  WiFi: {
    mode: A => (A.is(0, 'WIFI_STA') ? ['Sets the ESP32 up to join an existing Wi-Fi network', 'ESP32’yi var olan bir Wi-Fi ağına katılacak şekilde ayarlar'] : A.is(0, 'WIFI_AP') ? ['Sets the ESP32 up to open its own Wi-Fi network', 'ESP32’yi kendi Wi-Fi ağını açacak şekilde ayarlar'] : null),
    begin: A => {
      if (A.n !== 2) return null;
      const typed = bare(A.at(0)).k === 'str', wait = ['|This takes a few seconds; the program goes on meanwhile', '|Bu birkaç saniye sürer; program bu sırada devam eder'];
      return typed ? [`Starts connecting to the Wi-Fi network {s0}${wait[0]}`, `{s0} adlı Wi-Fi ağına bağlanmaya başlar${wait[1]}`]
        : [`Starts connecting to the Wi-Fi network whose name is in {s0}, with the password in {s1}${wait[0]}`, `Adı {s0}, şifresi {s1} içinde duran Wi-Fi ağına bağlanmaya başlar${wait[1]}`];
    },
    softAP: A => (A.n === 2 ? ['Opens a Wi-Fi network with the name {s0} and the password {s1}', '{s0} adında, {s1} şifreli bir Wi-Fi ağı açar'] : A.n === 1 ? ['Opens a Wi-Fi network with the name {s0}', '{s0} adında bir Wi-Fi ağı açar'] : null),
    localIP: {is: ['the IP address of the board (its number in the network)', 'kartın IP adresi', true]}, softAPIP: {is: ['the IP address of the board (its number in the network)', 'kartın IP adresi', true]},
    RSSI: {is: ['the signal strength in dBm', 'dBm olarak sinyal gücü', true]}, isConnected: {when: CONNECTED}, disconnect: ['Leaves the Wi-Fi network', 'Wi-Fi ağından ayrılır']
  },
  WebServer: {
    on: A => (A.n === 2 && idName(A.at(1)) && bare(A.at(0)).k === 'str' ? [`When a browser opens the address {0}, the server runs \`${idName(A.at(1))}()\``, `Bir tarayıcı {0} adresini açtığında sunucu \`${idName(A.at(1))}()\` fonksiyonunu çalıştırır`] : null),
    onNotFound: A => (idName(A.at(0)) ? [`For every address the server does not know, it runs \`${idName(A.at(0))}()\``, `Sunucu, bilmediği her adres için \`${idName(A.at(0))}()\` fonksiyonunu çalıştırır`] : null),
    begin: ['Starts the web server', 'Web sunucusunu başlatır'],
    handleClient: ['Checks whether a browser has asked for something and answers it|This has to happen again and again in `loop()`', 'Bir tarayıcının istek gönderip göndermediğine bakar ve cevap verir|Bunun `loop()` içinde sürekli yapılması gerekir'],
    send: A => {
      const status = A.v(0), type = A.n > 1 ? bare(A.at(1)).v : '';
      const answer = {303: ['go to another address', 'başka bir adrese git'], 204: ['done, there is nothing to show', 'tamam, gösterilecek bir şey yok']}[status];
      if (A.n === 1 && answer) return [`Answers the browser without a page|The code ${status} means: ${answer[0]}`, `Tarayıcıya sayfa göndermeden cevap verir|${status} kodu “${answer[1]}” demektir`];
      if (A.n !== 3 || status === null) return null;
      const what = type === 'text/html' ? ['a web page', 'bir web sayfası'] : type === 'text/plain' ? ['plain text', 'düz metin'] : type === 'application/json' ? ['data in the JSON format', 'JSON biçiminde veri'] : null;
      const known = {200: ['everything is fine', 'her şey yolunda'], 404: ['not found', 'bulunamadı'], 400: ['the request was wrong', 'istek hatalı'], 500: ['something went wrong on the board', 'kartta bir hata oluştu'], 303: answer}[status];
      return what && known ? [`Sends ${what[0]} to the browser|The code ${status} means: ${known[0]}`, `Tarayıcıya ${what[1]} gönderir|${status} kodu “${known[1]}” demektir`] : null;
    },
    arg: {is: ['the value of {0} from the address', 'adresteki {0} değeri', true]}, uri: {is: ['the address that was asked for', 'istenen adres']},
    hasArg: {when: ['the address contains {0}', 'the address does not contain {0}', 'adreste {0} varsa', 'adreste {0} olduğu', 'adreste {0} yoksa', 'adreste {0} olmadığı']},
    sendHeader: A => (bare(A.at(0)).v === 'Location' ? ['Tells the browser to go on to the address {1}', 'Tarayıcıya {1} adresine geçmesini söyler'] : null)
  },
  Wire: {
    begin: A => (A.n === 0 ? ['Starts the I2C bus, on which several modules share the two wires SDA (data) and SCL (clock)', 'Birden fazla modülün SDA (veri) ve SCL (saat) adlı iki kabloyu paylaştığı I2C hattını başlatır']
      : A.n === 2 ? ['Starts the I2C bus with the data wire SDA on {p0} and the clock wire SCL on {p1}', 'I2C hattını başlatır: veri kablosu SDA {p0:at}, saat kablosu SCL {p1:at}'] : null),
    setClock: ['Sets the speed of the I2C bus to {0} bits per second', 'I2C hattının hızını saniyede {0} bit yapar'],
    beginTransmission: ['Starts a message to the module with the I2C address {s0}', 'I2C adresi {s0} olan modüle bir mesaj başlatır'],
    write: A => (A.n === 1 ? ['Adds {0} to the message', '{0:obj} mesaja ekler'] : null),
    endTransmission: {do: A => (A.is(0, 'false') ? ['Sends the message but keeps the I2C bus occupied for the answer', 'Mesajı gönderir ama cevap için I2C hattını bırakmaz'] : ['Sends the message|The result is 0 if the module has answered', 'Mesajı gönderir|Modül cevap verdiyse sonuç 0 olur'])},
    requestFrom: A => (A.n >= 2 ? ['Asks the module with the address {s0} for {1} bytes', 'Adresi {s0} olan modülden {1} bayt ister'] : null),
    available: {is: ['the number of bytes that have arrived', 'gelen bayt sayısı', true], when: ['bytes from the module are waiting', 'no bytes from the module are waiting', 'modülden bayt geldiyse', 'modülden gelen bayt olduğu', 'modülden bayt gelmediyse', 'modülden bayt gelmediği']},
    read: {do: ['Takes the next byte that the module has sent', 'Modülün gönderdiği sıradaki baytı alır']}
  },
  SPI: {begin: ['Starts the SPI bus, a fast connection with a clock wire and one data wire for each direction', 'Bir saat kablosu ve her yön için bir veri kablosu kullanan hızlı bağlantıyı, SPI hattını başlatır'], transfer: {do: ['Sends {0} over the SPI bus and receives a byte at the same time', 'SPI hattından {0:obj} gönderir ve aynı anda bir bayt alır']}},
  String: {
    toInt: {do: ['Turns the text {o} into a whole number', '{o} metnini tam sayıya çevirir']}, toFloat: {do: ['Turns the text {o} into a number with decimals', '{o} metnini ondalıklı sayıya çevirir']},
    trim: ['Removes spaces and line breaks at the start and the end of {o}', '{o} metninin başındaki ve sonundaki boşlukları ve satır sonlarını siler'],
    length: {is: ['the number of characters in {o}', '{o} metnindeki karakter sayısı', true]}, toUpperCase: ['Turns all letters of {o} into capitals', '{o} metnindeki bütün harfleri büyük harfe çevirir'], toLowerCase: ['Turns all letters of {o} into small letters', '{o} metnindeki bütün harfleri küçük harfe çevirir'],
    replace: ['Replaces {0} with {1} everywhere in {o}', '{o} metninde geçen her {0} yerine {1} yazar'],
    startsWith: {when: ['{o} starts with {0}', '{o} does not start with {0}', '{o} {0} ile başlıyorsa', '{o} {0} ile başladığı', '{o} {0} ile başlamıyorsa', '{o} {0} ile başlamadığı']},
    endsWith: {when: ['{o} ends with {0}', '{o} does not end with {0}', '{o} {0} ile bitiyorsa', '{o} {0} ile bittiği', '{o} {0} ile bitmiyorsa', '{o} {0} ile bitmediği']},
    equals: {when: ['{o} is the same text as {0}', '{o} is not the same text as {0}', '{o} ile {0} aynı metinse', '{o} ile {0} aynı metin olduğu', '{o} ile {0} aynı metin değilse', '{o} ile {0} aynı metin olmadığı']}
  }
};
METHODS.RTC_DS1307 = {begin: METHODS.RTC_DS3231.begin, adjust: METHODS.RTC_DS3231.adjust, now: METHODS.RTC_DS3231.now};
for (const [type, en, tr] of [['Int', 'whole number', 'tam sayıyı'], ['UInt', 'whole number', 'tam sayıyı'], ['Long', 'whole number', 'tam sayıyı'], ['ULong', 'whole number', 'tam sayıyı'], ['UChar', 'small whole number', 'küçük tam sayıyı'], ['Float', 'number', 'sayıyı'], ['Bool', '`true` or `false`', '`true` ya da `false` değerini'], ['String', 'text', 'metni']]) {
  const article = type === 'Bool' ? '' : 'the ';
  METHODS.Preferences['get' + type] = {do: A => [`Reads ${article}${en} saved under the name {0}${A.n > 1 ? ' ({1} if there is none)' : ''}`, `Kalıcı bellekte {0} adıyla kayıtlı ${tr}${A.n > 1 ? ' (kayıt yoksa {1})' : ''} okur`]};
  METHODS.Preferences['put' + type] = ['Saves {1} permanently under the name {0}|It is still there after the power was off', '{1:obj} {0} adıyla kalıcı belleğe kaydeder|Elektrik kesilse de silinmez'];
}
function rangeRow(A, pattern, make) { const m = (idName(A.at(0)) || '').match(pattern); return m && make(m[1]); }

// ---- libraries ----
const INCLUDES = {
  Servo: ['It makes the pulses that hold a servo motor at an angle', 'Servo motoru bir açıda tutan darbeleri üretir'],
  ESP32Servo: ['It makes the pulses that hold a servo motor at an angle, on an ESP32', 'ESP32 üzerinde servo motoru bir açıda tutan darbeleri üretir'],
  Wire: ['It handles I2C (Inter-Integrated Circuit), a bus on which several modules share two wires', 'I2C (entegre devreler arası hat) bağlantısını yönetir: birden fazla modül aynı iki kabloyu paylaşır'],
  SPI: ['It handles SPI (Serial Peripheral Interface), a fast bus used by card readers and displays', 'SPI (seri çevre birimi arayüzü) bağlantısını yönetir; kart okuyucular ve ekranlar bu hızlı hattı kullanır'],
  LiquidCrystal_I2C: ['It writes characters on an LCD (liquid crystal display) over two wires', 'LCD (sıvı kristal ekran) üzerine iki kabloyla yazı yazar'],
  Adafruit_GFX: ['It contains the letters and shapes that the display library draws', 'Ekran kütüphanesinin çizdiği harfleri ve şekilleri içerir'],
  Adafruit_SSD1306: ['It draws text and shapes on a small OLED display (organic light-emitting diodes) with an SSD1306 chip', 'SSD1306 çipli küçük OLED (organik ışık yayan diyot) ekrana yazı ve şekil çizer'],
  DHT: ['It reads temperature and humidity from DHT11 and DHT22 sensors', 'DHT11 ve DHT22 sensörlerinden sıcaklık ve nem okur'],
  Keypad: ['It finds out which key of a keypad is pressed', 'Tuş takımında hangi tuşa basıldığını bulur'],
  Stepper: ['It switches the coils of a stepper motor in the right order', 'Step motorun bobinlerini doğru sırayla açıp kapatır'],
  Adafruit_NeoPixel: ['It sends a colour to every single LED of a strip', 'Şeritteki her LED’e ayrı ayrı renk gönderir'],
  TM1637Display: ['It shows numbers on a 4-digit display with a TM1637 chip', 'TM1637 çipli 4 haneli göstergede sayı gösterir'],
  LedControl: ['It controls LED matrices and digit displays with a MAX7219 chip', 'MAX7219 çipli LED matrisleri ve rakam göstergelerini yönetir'],
  IRremote: ['It decodes the infrared signals of remote controls', 'Kumandaların kızılötesi sinyallerini çözer'],
  MFRC522: ['It reads RFID cards (radio-frequency identification) with an RC522 reader', 'RC522 okuyucuyla RFID kartlarını (radyo dalgasıyla tanıma) okur'],
  RTClib: ['It reads and sets clock modules such as the DS3231', 'DS3231 gibi saat modüllerini okur ve ayarlar'],
  Adafruit_MPU6050: ['It reads acceleration and rotation from the MPU-6050 motion sensor', 'MPU-6050 hareket sensöründen ivme ve dönüş okur'],
  MPU6050: ['It reads acceleration and rotation from the MPU-6050 motion sensor', 'MPU-6050 hareket sensöründen ivme ve dönüş okur'],
  Adafruit_Sensor: ['Adafruit’s sensor libraries use it to hand over their measurements in one common form', 'Adafruit’in sensör kütüphaneleri ölçümleri ortak bir biçimde vermek için bunu kullanır'],
  EEPROM: ['It stores values that survive a power cut', 'Elektrik kesilince silinmeyen değerler saklar'],
  Preferences: ['It stores values in the ESP32 that survive a power cut', 'ESP32’de elektrik kesilince silinmeyen değerler saklar'],
  WiFi: ['It connects the ESP32 to a Wi-Fi network', 'ESP32’yi bir Wi-Fi ağına bağlar'],
  WebServer: ['It lets the board answer browsers with web pages', 'Kartın tarayıcılara web sayfasıyla cevap vermesini sağlar'],
  Arduino: ['It contains the basic functions such as `digitalWrite()`; the Arduino IDE adds it by itself', '`digitalWrite()` gibi temel fonksiyonları içerir; Arduino IDE bunu kendisi ekler']
};

// ---- objects: what a line such as "Servo gate;" creates ----
const OBJECTS = {
  Servo: ['Creates the object {o}, which stands for one servo motor|`attach()` tells it later on which pin', 'Bir servo motoru temsil eden {o} nesnesini oluşturur|Hangi pini kullanacağı sonra `attach()` ile belirtilir'],
  Stepper: A => (A.n === 5 ? ['Creates the object {o} for a stepper motor with {0 step} per turn|Its driver is connected to the pins {1}, {2}, {3} and {4}', 'Bir turu {0} adım olan step motor için {o} nesnesini oluşturur|Sürücüsü {1}, {2}, {3} ve {4} numaralı pinlere bağlıdır'] : null),
  LiquidCrystal_I2C: A => (A.n === 3 ? ['Creates the object {o} for a display with {1} columns and {2} rows|{s0} is its address on the I2C bus, where modules share two wires', '{1} sütunlu ve {2} satırlı bir ekran için {o} nesnesini oluşturur|{s0}, ekranın iki kablolu I2C hattındaki adresidir'] : null),
  Adafruit_SSD1306: A => {
    if (A.n < 3 || A.src(2) !== '&Wire') return null;
    const reset = A.n > 3 && A.v(3) === -1 ? ['|The last value is -1 because the display has no reset wire of its own', '|Ekranın ayrı bir reset kablosu olmadığı için son değer -1 olur'] : ['', ''];
    return [`Creates the object {o} for a display with {0} × {1} pixels on the I2C bus${reset[0]}`, `I2C hattındaki {0} × {1} piksellik ekran için {o} nesnesini oluşturur${reset[1]}`];
  },
  DHT: A => (A.is(1, 'DHT11', 'DHT22', 'DHT21') || ['DHT11', 'DHT22', 'DHT21'].includes(idName(macroOf(A, 1))) ? [`Creates the object {o} for a ${idName(macroOf(A, 1)) || idName(A.at(1))} sensor on {p0}`, `{p0:atki} ${idName(macroOf(A, 1)) || idName(A.at(1))} sensörü için {o} nesnesini oluşturur`] : null),
  Keypad: A => (A.n === 5 ? ['Creates the object {o} for a keypad with {3} rows and {4} columns|{s1} and {s2} hold the pins of the rows and columns', '{3} satırlı ve {4} sütunlu bir tuş takımı için {o} nesnesini oluşturur|{s1} ve {s2}, satırların ve sütunların pinlerini tutar'] : null),
  Adafruit_NeoPixel: A => (A.n >= 2 ? ['Creates the object {o} for {0} LEDs whose data wire is connected to {p1}' + (A.n > 2 ? '|{s2} gives the order of the colours and the speed' : ''), 'Veri kablosu {p1:to} bağlı {0} LED için {o} nesnesini oluşturur' + (A.n > 2 ? '|{s2}, renk sırasını ve hızı belirtir' : '')] : null),
  TM1637Display: ['Creates the object {o} for a 4-digit display|Its clock wire (CLK) is on {p0}, its data wire (DIO) on {p1}', '4 haneli gösterge için {o} nesnesini oluşturur|Saat kablosu (CLK) {p0:at}, veri kablosu (DIO) {p1:at} durur'],
  LedControl: A => (A.n >= 3 ? ['Creates the object {o} for a display with a MAX7219 chip|DIN is on {p0}, CLK on {p1} and CS on {p2}', 'MAX7219 çipli gösterge için {o} nesnesini oluşturur|DIN {p0:at}, CLK {p1:at}, CS {p2:at} durur'] : null),
  IRrecv: A => (A.n === 1 ? ['Creates the object {o} for an infrared receiver on {p0}', '{p0:atki} kızılötesi alıcı için {o} nesnesini oluşturur'] : null),
  MFRC522: A => (A.n === 2 ? ['Creates the object {o} for the card reader|SDA (SS) is on {p0}, RST on {p1}', 'Kart okuyucu için {o} nesnesini oluşturur|SDA (SS) {p0:at}, RST {p1:at} durur'] : null),
  RTC_DS3231: ['Creates the object {o} for the clock module DS3231', 'DS3231 saat modülü için {o} nesnesini oluşturur'], RTC_DS1307: ['Creates the object {o} for the clock module DS1307', 'DS1307 saat modülü için {o} nesnesini oluşturur'],
  Adafruit_MPU6050: ['Creates the object {o} for the MPU-6050 motion sensor', 'MPU-6050 hareket sensörü için {o} nesnesini oluşturur'],
  Preferences: ['Creates the object {o}, which reads and writes the permanent memory of the ESP32', 'ESP32’nin kalıcı belleğini okuyup yazan {o} nesnesini oluşturur'],
  WebServer: A => (A.n === 1 ? ['Creates the object {o}, a web server on port {0}' + (A.v(0) === 80 ? '|80 is the port that browsers use by default' : ''), '{0} numaralı portta çalışan web sunucusu için {o} nesnesini oluşturur' + (A.v(0) === 80 ? '|Tarayıcılar kendiliğinden 80 numaralı portu kullanır' : '')] : null)
};
const macroOf = (A, i) => A.t.s.macros.get(idName(A.at(i))) || A.t.s.fixed(idName(A.at(i)), A.at(i))?.init || null;

// ------------------------------------------------------------------------------------------------
// 6. Sentences
// ------------------------------------------------------------------------------------------------
// An action is {en: "Puts 5 V on pin 13", tr: "13 numaralı pine 5 V verir", notes: [further sentences], clause}: without
// the full stop, so that "If …, the program puts …" can be built from it. `clause` marks one that starts with its own "if".
const action = (en, tr, ...notes) => ({en, tr, notes});
const VALUE_TYPES = {
  int: ['whole numbers', 'tam sayılar', 'tam sayı'], long: ['large whole numbers', 'büyük tam sayılar', 'büyük tam sayı'], short: ['whole numbers', 'tam sayılar', 'tam sayı'],
  'unsigned int': ['whole numbers without a minus sign', 'eksi olmayan tam sayılar', 'tam sayı'], 'unsigned long': ['whole numbers from 0 to about 4.29 billion', '0’dan yaklaşık 4,29 milyara kadar olan tam sayılar', 'büyük tam sayı'],
  byte: ['numbers from 0 to 255', '0 ile 255 arasındaki sayılar', '0–255 arası {n} sayı'], char: ['a single character', 'tek bir karakter', 'karakter', 'characters'],
  float: ['numbers with decimals', 'ondalıklı sayılar', 'ondalıklı sayı'], bool: ['`true` or `false`', '`true` ya da `false` değeri', '`true`/`false` değeri', '`true`/`false` values'], String: ['text', 'metin', 'metin', 'texts']
};
const SAME_TYPE = {
  uint8_t: 'byte', 'unsigned char': 'byte', boolean: 'bool', double: 'float', uint16_t: 'unsigned int', word: 'unsigned int', size_t: 'unsigned int', int16_t: 'int', int8_t: 'int', int32_t: 'long',
  uint32_t: 'unsigned long', 'long int': 'long', 'unsigned long int': 'unsigned long', unsigned: 'unsigned int'
};
const RETURN_TYPES = {int: ['a whole number', 'bir tam sayı'], float: ['a number with decimals', 'ondalıklı bir sayı'], bool: ['`true` or `false`', '`true` ya da `false`'], String: ['a text', 'bir metin'], char: ['a character', 'bir karakter']};
const SIZE_WORD = {ms: 'süreyi', us: 'süreyi', deg: 'açıyı', hz: 'frekansı'};
const COUNT_WORDS = {en: ['', 'one value', 'two values', 'three values', 'four values', 'five values', 'six values'], tr: ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı']};
const NEVER_CHANGES = {en: 'The value never changes while the program runs', tr: 'Bu değer program çalışırken değişmez'};
/** Turkish puts the number in front, except where the noun says where it goes: {n} */
const counted = (noun, n) => (noun || '').includes('{n}') ? noun.replace('{n}', n) : `${n} ${noun}`;
const NEVER_CHANGE = {en: 'These values never change while the program runs', tr: 'Bu değerler program çalışırken değişmez'};
const COMPOUND = words('+ - * / << >>');

class Writer extends Teller {
  // ---- what one expression does ----
  act(node) {
    const n = bare(node);
    if (n.k === 'assign') {
      const a = n.op === '=' ? this.store(this.place(n.l), n.r, n.l) : this.compound(n.l, n.op.slice(0, -1), n.r);
      const step = bare(n.l).k === 'index' && bare(bare(n.l).i);
      if (step?.k !== 'post' || step.op !== '++') return a;
      const all = code(this.src(step)), x = code(this.src(step.x));
      return {...a, notes: [...a.notes, {en: `${all} uses ${x} as the position and then adds 1 to it`, tr: `${all}, ${x} değerini sıra numarası olarak kullanır ve ardından onu 1 artırır`}]};
    }
    if (n.k === 'post' || (n.k === 'un' && (n.op === '++' || n.op === '--'))) {
      const x = this.place(n.x);
      return n.op === '++' ? action(`Adds 1 to ${x.en}`, `${x.tr('obj')} 1 artırır`) : action(`Subtracts 1 from ${x.en}`, `${x.tr('obj')} 1 azaltır`);
    }
    return n.k === 'call' ? this.callAct(n) : unknown('no action');
  }
  /** Where something is stored: "`x`", "`x` değişkenine" */
  place(node, fresh = false) {
    const n = bare(node), noun = {id: 'değişkeni', index: 'elemanı', member: 'alanı'}[n.k] || unknown('place'), text = code(this.src(n));
    return {en: (fresh ? 'the new variable ' : '') + text, tr: kind => `${fresh ? 'yeni ' : ''}${text} ${inflect(noun, kind, true)}`};
  }
  callAct(n, args = n.args) {
    const s = this.s, key = s.callKey(n) || '';
    // one argument is "a ? b : c": say both cases, except where the table has shorter words for it
    const own = /(^|\.)(print|println|printf|sprintf|snprintf|showNumberDecEx)$/.test(key) ? args.map(() => 1) : key === 'digitalWrite' ? [0, 1] : [];
    const i = s.funcs.has(key) ? -1 : args.findIndex((a, k) => bare(a).k === 'tern' && !own[k]);
    if (i >= 0) {
      const t = bare(args[i]), c = this.cond(t.c), [x, y] = [t.x, t.y].map(v => this.callAct(n, args.map((a, k) => (k === i ? v : a))));
      return {en: `If ${c.en}, the program ${low(x.en, 'en')}, otherwise it ${low(y.en, 'en')}`, tr: `${c.ise} ${low(x.tr, 'tr')}, değilse ${low(y.tr, 'tr')}`, notes: [], clause: true};
    }
    if (s.funcs.has(key)) return this.ownCall(n, s.funcs.get(key));
    const entry = this.entry(n);
    return entry?.do ? this.action(entry.do, this.accessor(n, args)) : unknown('unknown call ' + key);
  }
  ownCall(n, own) {
    const pairs = n.args.map((a, i) => { const p = own.params[i]?.name || unknown('argument count'), text = this.src(a); return code(p === text ? text : `${p} = ${text}`); }), name = code(own.name + '()');
    return pairs.length ? action(`Runs ${name}, a function of this sketch, with ${listOf(pairs, 'en')}`, `Bu kodda tanımlanan ${name} fonksiyonunu ${listOf(pairs, 'tr')} ${pairs.length > 1 ? 'değerleriyle' : 'değeriyle'} çalıştırır`)
      : action(`Runs ${name}, a function of this sketch`, `Bu kodda tanımlanan ${name} fonksiyonunu çalıştırır`, {en: 'When it is done, the program goes on here', tr: 'O bitince program buradan devam eder'});
  }
  /** target = value. `at` is the node of the target (null for a new variable). */
  store(target, value, at, type = at && this.s.typeOf(at)) {
    const s = this.s, v = bare(value), key = at && storeKey(at), same = n => !!at && this.src(bare(n)) === this.src(bare(at));
    const into = a => ({...a, en: `${a.en} and stores the result in ${target.en}`, tr: `${a.tr} ve sonucu ${target.tr('to')} yazar`});
    const counted = !!key && s.nodes.some(n => n.k === 'bin' && n.op === '-' && storeKey(n.r) === key) ? [{en: 'The next waiting time is counted from here', tr: 'Sonraki bekleme süresi bu andan başlayarak sayılır'}] : [];
    if (v.k === 'init' || v.k === 'assign') unknown('list or chain');

    // times
    if (v.k === 'call' && s.timeUnit(v)) return action(`Stores the current time in ${target.en}: ${this.noun(v).en}`, `Şu anki zamanı ${target.tr('to')} yazar: ${this.noun(v).tr()}`, ...counted);
    if (v.k === 'id' && s.timeUnit(v)) return action(`Stores the time ${code(v.name)} in ${target.en}`, `${code(v.name)} içindeki zamanı ${target.tr('to')} yazar`, ...counted);
    if (v.k === 'bin' && v.op === '+' && s.timeUnit(v.l)) { const t = this.measure(v.r, s.timeUnit(v.l)); return action(`Sets ${target.en} to the moment ${t.en} after ${code(this.src(v.l))}`, `${target.tr('obj')} ${code(this.src(v.l))} anından ${t.tr()} sonrasına ayarlar`); }
    if (v.k === 'bin' && s.spanUnit(v)) {
      const unit = UNITS[s.spanUnit(v)];
      return action(`Calculates how many ${unit[0]}s have passed since ${code(this.src(v.r))} and stores the result in ${target.en}`, `${code(this.src(v.r))} anından beri kaç ${unit[1]} geçtiğini hesaplar ve sonucu ${target.tr('to')} yazar`);
    }

    // x = !x
    if (v.k === 'un' && v.op === '!' && same(v.x)) {
      return type === 'bool' || type === 'boolean' ? action(`Flips ${target.en}: \`true\` becomes \`false\`, \`false\` becomes \`true\``, `${target.tr('obj')} tersine çevirir: \`true\` ise \`false\`, \`false\` ise \`true\` olur`)
        : action(`Flips ${target.en}: 1 (\`HIGH\`) becomes 0 (\`LOW\`) and the other way round`, `${target.tr('obj')} tersine çevirir: 1 (\`HIGH\`) ise 0 (\`LOW\`), 0 ise 1 olur`);
    }
    const either = (c, a, b) => ({...action(`Sets ${target.en} to ${a.en} if ${c.en}, otherwise to ${b.en}`, `${c.ise} ${target.tr('obj')} ${a.tr()}, değilse ${b.tr()} yapar`)});
    if (v.k === 'tern') {
      const x = this.noun(v.x), y = this.noun(v.y);
      if (same(v.x) !== same(v.y)) { const c = this.cond(v.c, same(v.y)), z = same(v.y) ? x : y; return action(`Sets ${target.en} to ${z.en} if ${c.en}; otherwise it stays as it is`, `${c.ise} ${target.tr('obj')} ${z.tr()} yapar, değilse olduğu gibi bırakır`); }
      return either(this.cond(v.c), x, y);
    }
    const truth = type === 'bool' || type === 'boolean' || !type ? [coded('true'), coded('false')] : [numeral(1), numeral(0)];
    if (s.typeOf(v) === 'bool' && (v.k === 'bin' || v.k === 'un')) return either(this.cond(v), ...truth);

    if (v.k === 'call') {
      const entry = this.entry(v), name = idName(v.f), own = s.funcs.get(name);
      if (entry?.do) return into(this.callAct(v));
      if (entry?.is) { const x = this.noun(v); return action(`Stores ${x.en} in ${target.en}`, `${cap(x.tr('obj'), 'tr')} ${target.tr('to')} yazar`); }
      if (entry?.when) return either(this.cond(v), ...truth);
      if (own) { const run = this.ownCall(v, own); return action(`${run.en}${v.args.length ? '' : ','} and stores what it returns in ${target.en}`, `${run.tr} ve döndürdüğü değeri ${target.tr('to')} yazar`); }
      if (!TYPE_WORDS.has(name) && name !== 'F') unknown('unknown call');
    }
    // one plain value
    const plain = this.simple(v);
    if (plain) return plain.text ? action(`Stores ${plain.en} in ${target.en}`, `${cap(target.tr('to'), 'tr')} ${plain.tr('obj')} yazar`) : action(`Sets ${target.en} to ${plain.en}`, `${target.tr('obj')} ${plain.tr()} yapar`);
    if (v.k === 'bin' && COMPOUND.has(v.op) && same(v.l) && s.typeOf(v) !== 'String') return this.compound(at, v.op, v.r);
    if (v.k === 'bin' && v.op === '%') {
      const sum = bare(v.l);
      if (sum.k === 'bin' && sum.op === '+' && same(sum.l) && s.calc(sum.r)?.v === 1) { const end = this.noun(v.r); return action(`Adds 1 to ${target.en}; when it reaches ${end.en}, it starts again at 0`, `${target.tr('obj')} 1 artırır; ${end.tr()} olunca yeniden 0’dan başlar`); }
    }
    const formula = this.formula(v);
    if (formula) return into(formula);
    if (v.k === 'index' && s.typeOf(v.x) !== 'String') {
      const i = s.calc(v.i) ? this.noun(v.i) : coded(this.src(v.i));
      return action(`Takes element number ${i.en} of the array ${code(this.src(v.x))} and stores it in ${target.en}`, `${code(this.src(v.x))} dizisinin ${i.tr()} numaralı elemanını ${target.tr('to')} yazar`);
    }
    if (v.k === 'id' || v.k === 'member' || v.k === 'index') {
      const x = this.noun(v), pair = [key, storeKey(v)];
      const watched = key && s.compares.some(c => ['==', '!='].includes(c.op) && pair.includes(storeKey(c.l)) && pair.includes(storeKey(c.r)) && storeKey(c.l) !== storeKey(c.r));
      return action(`Copies ${x.en} into ${target.en}`, `${cap(x.tr('obj'), 'tr')} ${target.tr('to')} kopyalar`, ...(watched ? [{en: 'So the next comparison notices whether something has changed', tr: 'Böylece bir sonraki karşılaştırmada değişiklik olup olmadığı anlaşılır'}] : []));
    }
    if (s.typeOf(v) === 'String' && this.src(v).length > 120) return action(`Joins several pieces of text up to the \`;\` and stores the result in ${target.en}`, `\`;\` işaretine kadar olan metin parçalarını birleştirir ve sonucu ${target.tr('to')} yazar`);
    if (s.typeOf(v) === 'String') return action(`Builds the text ${code(this.src(v))} and stores it in ${target.en}`, `${code(this.src(v))} metnini oluşturur ve ${target.tr('to')} yazar`);
    return into(this.calculation(v));
  }
  calculation(v) {
    const consts = this.constants(v), n = bare(v), notes = [], whole = x => x && x !== 'bool' && !FLOATS.has(x);
    if (n.k === 'bin' && n.op === '/' && whole(this.s.typeOf(n))) notes.push({en: 'Both sides are whole numbers, so everything after the decimal point is dropped', tr: 'İki taraf da tam sayı olduğu için sonucun ondalık kısmı atılır'});
    if (n.k === 'bin' && n.op === '%') notes.push({en: '`%` gives what is left over after a division', tr: '`%`, bölme işleminden kalanı verir'});
    return action(`Calculates ${code(this.src(v))}${consts.en}`, `${code(this.src(v))} işlemini${consts.tr} yapar`, ...notes);
  }
  /** A number, a word like HIGH, a text or a character: nothing to calculate. Null for everything else. */
  simple(node) {
    const n = bare(node), s = this.s;
    if (n.k === 'str' || (n.k === 'call' && idName(n.f) === 'F')) return {...this.noun(n, {long: true}), text: true};
    if (n.k === 'chr') return {...this.noun(n, {long: true}), text: true};
    if (s.calc(n) || (n.k === 'id' && (s.enums.has(n.name) || (!s.find(n.name, n) && !s.macros.has(n.name) && this.isConstantName(n.name))))) return this.noun(n);
    return null;
  }
  compound(targetNode, op, value) {
    const s = this.s, x = this.place(targetNode), fixed = !!s.calc(value);
    if (s.typeOf(targetNode) === 'String') {
      if (op !== '+') unknown('text operator');
      const v = this.noun(value, {long: true});
      return action(`Appends ${v.en} to the end of ${x.en}`, `${code(this.src(targetNode))} metninin sonuna ${v.tr('obj')} ekler`);
    }
    if (op === '<<' || op === '>>') { const v = this.noun(value); return action(`Moves the bits of ${x.en} by ${v.en} to the ${op === '<<' ? 'left' : 'right'}`, `${x.tr('of')} bitlerini ${v.tr()} basamak ${op === '<<' ? 'sola' : 'sağa'} kaydırır`); }
    const v = this.noun(value);
    switch (op) {
      case '+': return fixed ? action(`Adds ${v.en} to ${x.en}`, `${x.tr('obj')} ${v.tr()} artırır`) : action(`Adds ${v.en} to ${x.en}`, `${cap(v.tr('obj'), 'tr')} ${x.tr('to')} ekler`);
      case '-': return fixed ? action(`Subtracts ${v.en} from ${x.en}`, `${x.tr('obj')} ${v.tr()} azaltır`) : action(`Subtracts ${v.en} from ${x.en}`, `${cap(v.tr('obj'), 'tr')} ${x.tr('from')} çıkarır`);
      case '*': return action(`Multiplies ${x.en} by ${v.en}`, `${x.tr('obj')} ${v.tr()} ile çarpar`);
      case '/': return action(`Divides ${x.en} by ${v.en}`, `${x.tr('obj')} ${v.tr('to')} böler`);
      default: return unknown('operator ' + op);
    }
  }
  /** Known formulas: found by calculating them with sample values, so every way of writing them counts. */
  formula(node) {
    const s = this.s, names = new Map();
    link(node, node.up, n => { if (n.k === 'call') names.set('()', n); if (n.k === 'id' && !s.calc(n)) names.set(n.name, n); });
    const [name, first] = [...names][0] || [];
    if (names.size !== 1 || first.k !== 'id' || bare(node).k !== 'bin') return null;
    const at = v => { s.probe = {name, v}; try { return s.calc(node)?.v ?? NaN; } finally { s.probe = null; } };
    const near = (v, goal) => Math.abs(v - goal) <= Math.abs(goal) * 0.03, x = code(name), max = s.board.adcMax, volts = this.volt;
    if (Math.abs(at(0)) > 1e-9) return null;
    if (s.comesFrom(first, 'pulseIn') && near(at(1e6), 17150)) {
      return action(`Turns the travel time of the sound (${x}) into centimetres`, `Sesin yolda geçirdiği süreyi (${x}) santimetreye çevirir`, {en: 'Sound travels 0.0343 cm per microsecond, and it covers the distance twice, there and back', tr: 'Ses mikrosaniyede 0,0343 cm yol alır ve mesafeyi gidiş dönüş olarak iki kez geçer'});
    }
    if (s.comesFrom(first, 'analogRead')) {
      if (near(at(max), s.board.vcc)) return action(`Turns the reading ${x} into volts`, `${x} okumasını volta çevirir`, {en: `0 stays 0 V, ${max} becomes ${s.board.avr ? '' : 'about '}${volts.en}`, tr: `0 değeri 0 V, ${max} değeri ${s.board.avr ? '' : 'yaklaşık '}${volts.tr} olur`});
      if (near(at(max), 100)) return action(`Turns the reading ${x} into percent`, `${x} okumasını yüzdeye çevirir`, {en: `0 stays 0 %, ${max} becomes 100 %`, tr: `0 değeri %0, ${max} değeri %100 olur`});
      if (near(at(max), 255)) return action(`Calculates ${code(this.src(node))}`, `${code(this.src(node))} işlemini yapar`, {en: `So 0 to ${max} becomes 0 to 255, the range of \`analogWrite()\``, tr: `Böylece 0–${max} aralığı, \`analogWrite()\` için uygun olan 0–255 aralığına iner`});
    }
    return null;
  }

  // ---- declarations ----
  kind(type) { return VALUE_TYPES[SAME_TYPE[type.name] || type.name] || null; }
  typePhrase(type) {
    const k = type.ptr ? (type.name === 'char' ? VALUE_TYPES.String : null) : this.kind(type);
    if (k) return {en: `for ${k[0]}`, tr: `${k[1]} için`};
    if (this.s.structs.has(type.name) || [...this.s.nodes].some(n => n.k === 'enum' && n.name === type.name)) return {en: `of the type ${code(type.name)}`, tr: `${code(type.name)} türünde`};
    return unknown('type ' + type.name);
  }
  labelOf(item) {
    const s = this.s;
    if (!s.pins.has(item.name) || !item.init || item.init.k === 'init') return null;
    const analog = s.calls.some(c => s.callKey(c) === 'analogRead' && rootName(c.args[0]) === item.name);
    return this.pinLabel(item.init, analog);
  }
  declaration(n) {
    const items = n.items, item = items[0], type = item.type, s = this.s;
    if (n.up?.k === 'block' && n.up.up?.k === 'struct') return this.structField(n.up.up, items);
    if (items.length > 1) return this.manyItems(items);
    if (item.dims.length) return this.array(item);
    const name = code(item.name), args = constructorArgs(item);
    if (type.name in OBJECTS && !type.ptr) return this.action(OBJECTS[type.name], this.accessor({name: item.name}, args || []));
    if (type.name === 'sensors_event_t') return this.manyItems(items);
    if (args || item.init?.k === 'init') return s.structs.has(type.name) && !args ? action(`Creates ${name}, a variable of the type ${code(type.name)}, with the values ${listOf(item.init.items.map(v => code(this.src(v))), 'en')}`, `${code(type.name)} türünde ${name} değişkenini ${listOf(item.init.items.map(v => code(this.src(v))), 'tr')} değerleriyle oluşturur`) : unknown('constructor');
    const constant = type.q.has('const') || type.q.has('constexpr'), label = this.labelOf(item);
    if (label !== null && (constant || s.values.get(item.name)?.length === 1)) return this.namedPin(name, label);
    if (constant && item.init) { const c = this.constant(item.name, item.init); if (c) return c; }
    const extra = [];
    if (type.q.has('volatile')) extra.push({en: '`volatile` says that an interrupt can change it at any moment, so the program reads it anew every time', tr: '`volatile`, bu değişkeni bir kesmenin (interrupt) her an değiştirebileceğini belirtir; program onu her seferinde yeniden okur'});
    if (type.q.has('static')) extra.push({en: '`static` keeps the value from one call to the next; the start value is stored only once', tr: '`static` değeri bir çağrıdan diğerine korur; başlangıç değeri yalnızca bir kez yazılır'});
    const plain = item.init && this.simple(item.init);
    if (item.init && !plain) { const a = this.store(this.place({k: 'id', name: item.name, ...this.pseudo(item)}, true), item.init, null, type.name); return {...a, notes: [...a.notes, ...extra]}; }
    const phrase = this.typePhrase(type), intro = {en: `Creates the variable ${name} ${phrase.en}`, tr: `${cap(phrase.tr, 'tr')} ${name} değişkenini oluşturur`};
    if (!item.init) {
      const global = n.up?.k === 'program' || type.q.has('static'), k = SAME_TYPE[type.name] || type.name;
      const start = !(k in VALUE_TYPES) || type.ptr || (n.up !== s.tree && n.up?.k === 'program') ? null : k === 'String' ? ['It is empty at first', 'Başlangıçta boştur'] : !global ? ['Until something is stored in it, its value is undefined', 'İçine bir şey yazılana kadar değeri belirsizdir'] : k === 'bool' ? ['It starts as `false`', 'Başlangıç değeri `false` olur'] : k === 'char' ? null : ['It starts at 0', 'Başlangıç değeri 0 olur'];
      return action(intro.en, intro.tr, ...(start ? [{en: start[0], tr: start[1]}] : []), ...extra);
    }
    if (s.time.has(item.name)) extra.unshift({en: 'It is going to hold a moment: a value of `millis()`'.replace('millis', s.time.get(item.name) === 'us' ? 'micros' : 'millis'), tr: 'İçinde bir an, yani bir `millis()` değeri tutulacak'.replace('millis', s.time.get(item.name) === 'us' ? 'micros' : 'millis')});
    return action(`${intro.en} and stores ${plain.en} in it`, `${intro.tr} ve içine ${plain.text ? plain.tr('obj') : plain.tr()} yazar`, ...extra);
  }
  // A new name has no node of its own in the tree; src() needs its text only
  pseudo(item) { const p = new Parser(item.name); return {parser: p, a: 0, b: 0}; }
  namedPin(name, label) {
    const once = {en: 'If you use another pin, you change only this line', tr: 'Başka bir pin kullanırsan yalnızca bu satırı değiştirirsin'};
    return typeof label === 'number' ? action(`Gives pin ${label} the name ${name}`, `${label} numaralı pine ${name} adını verir`, once) : action(`Gives pin ${label} the name ${name}`, `${label} pinine ${name} adını verir`, once);
  }
  /** const and #define: a value with a name */
  constant(plainName, init) {
    const name = code(plainName), v = this.s.calc(init), unit = this.s.unitOf(plainName);
    if (v && unit) {
      const m = this.measure(init, unit), [size, ...rest] = m.tr('size').split(' (');
      return action(`Stores ${m.en} under the name ${name}`, `${size}${rest.length ? ' (' + rest.join(' (') : ''} ${SIZE_WORD[unit]} ${name} adıyla saklar`, NEVER_CHANGES);
    }
    if (v) return action(`Stores the number ${digits(v.v)}${this.tag(init)} under the name ${name}`, `${digitsTr(v.v)} sayısını${this.tag(init)} ${name} adıyla saklar`, NEVER_CHANGES);
    const plain = this.simple(init);
    return plain && action(`Stores ${plain.en} under the name ${name}`, `${plain.tr('obj')} ${name} adıyla saklar`, NEVER_CHANGES);
  }
  manyItems(items) {
    const names = items.map(i => code(i.name)), type = items[0].type, s = this.s, both = lang => listOf(names, lang);
    if (type.name === 'sensors_event_t') return action(`Creates ${both('en')}, which take in the measurements of the sensor`, `Sensörün ölçümlerini alacak ${both('tr')} ${names.length > 1 ? 'değişkenlerini' : 'değişkenini'} oluşturur`);
    if (type.name in OBJECTS) return type.name === 'Servo' && items.every(i => !i.args && !i.init && !i.dims.length) ? action(`Creates the objects ${both('en')}, one for each servo motor`, `Her biri bir servo motoru temsil eden ${both('tr')} nesnelerini oluşturur`) : unknown('objects');
    if (items.some(i => i.dims.length || i.args || i.init?.k === 'init' || i.type.ptr)) unknown('mixed list');
    const labels = items.map(i => this.labelOf(i)), constant = type.q.has('const');
    if (labels.every(l => l !== null)) {
      const numbers = labels.every(l => typeof l === 'number');
      return action(`Gives the pins ${listOf(labels, 'en')} the names ${both('en')}`, `${listOf(labels, 'tr')} ${numbers ? 'numaralı pinlere' : 'pinlerine'} sırasıyla ${both('tr')} adlarını verir`);
    }
    const inits = items.map(i => (i.init ? this.simple(i.init) || unknown('calculated value') : null)), pairs = items.map(i => code(i.init ? `${i.name} = ${this.src(i.init)}` : i.name));
    if (constant) return action(`Stores fixed values under names: ${listOf(pairs, 'en')}`, `Sabit değerleri adlarıyla saklar: ${listOf(pairs, 'tr')}`, NEVER_CHANGE);
    const phrase = this.typePhrase(type), en = `Creates the variables ${both('en')} ${phrase.en}`, tr = `${cap(phrase.tr, 'tr')} ${both('tr')} değişkenlerini oluşturur`;
    if (inits.every(i => !i)) return action(en, tr);
    if (inits.every(i => i && i.en === inits[0].en)) return action(`${en} and stores ${inits[0].en} in each of them`, `${tr} ve her birine ${inits[0].tr()} yazar`);
    return action(`${en}`, `${tr}`, {en: `Start values: ${listOf(pairs.filter((p, i) => inits[i]), 'en')}`, tr: `Başlangıç değerleri: ${listOf(pairs.filter((p, i) => inits[i]), 'tr')}`});
  }
  array(item) {
    const s = this.s, name = code(item.name), type = item.type, init = item.init, count = s.lengthOf(item.name, item.node) ?? (item.dims[0] ? s.calc(item.dims[0])?.v : init?.k === 'init' ? init.items.length : null);
    const first = {en: `Counting starts at 0, so the first one is ${code(item.name + '[0]')}`, tr: `Numaralar 0’dan başlar: ilk eleman ${code(item.name + '[0]')}`};
    const flash = type.q.has('PROGMEM') ? [{en: '`PROGMEM` keeps it in the program memory, so it takes no working memory (RAM)', tr: '`PROGMEM` diziyi program belleğinde tutar; çalışma belleğinde (RAM) yer kaplamaz'}] : [];
    if (type.name in OBJECTS) return type.name === 'Servo' && count ? action(`Creates the array ${name} with ${count} servo objects`, `${count} servo nesnesi içeren ${name} dizisini oluşturur`, first) : unknown('array of objects');
    if (type.name === 'char' && !type.ptr && item.dims.length === 1 && init?.k !== 'init') {
      if (init?.k === 'str' && init.raw) return action(`Stores the long text that starts here in the character array ${name}; it goes on until ${code(init.raw)}`, `Burada başlayan uzun metni ${name} karakter dizisine yazar; metin ${code(init.raw)} işaretine kadar sürer`, ...flash);
      if (init?.k === 'str') return action(`Stores the text ${code(`"${init.v}"`)} in the character array ${name}`, `${code(`"${init.v}"`)} metnini ${name} karakter dizisine yazar`);
      return count > 1 && !init ? action(`Creates ${name}, room for ${count - 1} characters and the mark that ends a text`, `${name} dizisini oluşturur: ${count - 1} karakter ve metnin sonunu gösteren işaret için yer ayırır`) : unknown('text array');
    }
    if (init && init.k !== 'init') unknown('array value');
    if (item.dims.length === 2) {
      const cols = s.calc(item.dims[1])?.v ?? init?.items[0]?.items?.length;
      return count && cols ? action(`Creates the table ${name} with ${count} rows and ${cols} columns`, `${count} satırlı ve ${cols} sütunlu ${name} tablosunu oluşturur`, {en: `Counting starts at 0: ${code(item.name + '[0][0]')} is the first row, first column`, tr: `Numaralar 0’dan başlar: ${code(item.name + '[0][0]')} ilk satırın ilk sütunudur`}, ...flash) : unknown('table size');
    }
    if (!count || item.dims.length !== 1) unknown('array size');
    const labels = init && s.pins.has(item.name) ? init.items.map(i => this.pinLabel(i)) : [null];
    if (labels.length <= 12 && labels.every(l => l !== null)) return action(`Creates the array (list) ${name} with ${labels.length} pins: ${listOf(labels, 'en')}`, `${labels.length} pinlik ${name} dizisini (listesini) oluşturur: ${listOf(labels, 'tr')}`, first);
    const own = s.structs.has(type.name), k = type.ptr ? VALUE_TYPES.String : this.kind(type), en = own ? `entries of the type ${code(type.name)}` : k?.[3] || k?.[0], tr = counted(own ? `${code(type.name)} türünde {n} eleman` : k?.[2], count);
    if (!en) unknown('element type');
    const zeros = init && init.items.length < count ? [{en: 'Places without a value start at 0', tr: 'Değer verilmeyen yerler 0 ile başlar'}] : [];
    const words = en === VALUE_TYPES.byte[0] ? 'small numbers (0 to 255)' : en.replace(/ from 0 to .*| without .*/, '');
    return init && !zeros.length ? action(`Creates the array (list) ${name} with ${count} ${words}`, `${tr} içeren ${name} dizisini (listesini) oluşturur`, first, ...flash) : action(`Creates the array (list) ${name} with room for ${count} ${words}`, `${tr} için yeri olan ${name} dizisini (listesini) oluşturur`, ...(zeros.length ? zeros : [first]), ...flash);
  }

  // ---- functions and types ----
  func(n) {
    const s = this.s, name = code(n.name + '()');
    if (n.name === 'setup' && !n.params.length) return action('`setup()` runs once, right after the board gets power or is reset', '`setup()` kart güç aldığında ya da sıfırlandığında bir kez çalışır');
    if (n.name === 'loop' && !n.params.length) return action('`loop()` starts after `setup()` and runs again and again for as long as the board has power', '`loop()`, `setup()` bittikten sonra başlar ve kartta güç olduğu sürece tekrar tekrar çalışır');
    if (!n.body) return action(`Announces the function ${name}; its lines come further down`, `${name} fonksiyonunu önceden bildirir; satırları daha aşağıdadır`);
    const irq = s.calls.find(c => s.callKey(c) === 'attachInterrupt' && idName(c.args[1]) === n.name);
    if (irq) { const pin = this.pin(irq.args[0]); return action(`Defines the function ${name}, which the board runs by itself when ${pin.en} changes (an interrupt)`, `Kartın ${pin.tr()} değiştiğinde kendiliğinden çalıştırdığı (kesme, interrupt) ${name} fonksiyonunu tanımlar`, {en: 'It interrupts the rest of the program, so it has to be short', tr: 'Programın geri kalanını böldüğü için kısa olmalıdır'}); }
    const page = s.calls.find(c => s.callKey(c) === 'WebServer.on' && idName(c.args[1]) === n.name && bare(c.args[0]).k === 'str');
    if (page) return action(`Defines the function ${name}, which the web server runs when a browser opens the address ${code(this.src(page.args[0]))}`, `Bir tarayıcı ${code(this.src(page.args[0]))} adresini açtığında web sunucusunun çalıştırdığı ${name} fonksiyonunu tanımlar`);
    const base = n.type.ptr ? 'String' : SAME_TYPE[n.type.name] || n.type.name, back = base === 'void' ? null : RETURN_TYPES[/int|long|byte|short/.test(base) ? 'int' : base] || (n.type.name in OBJECTS || s.structs.has(base) || base === 'DateTime' ? ['a ' + code(base), code(base) + ' türünde bir değer'] : [`a value of the type ${code(base)}`, `${code(base)} türünde bir değer`]);
    const count = n.params.length, list = n.params.map(p => code(p.name)), notes = [];
    if (count) notes.push({en: `It gets ${COUNT_WORDS.en[count] || count + ' values'}: ${listOf(list, 'en')}`, tr: `${cap(COUNT_WORDS.tr[count] || String(count), 'tr')} değer alır: ${listOf(list, 'tr')}`});
    if (back) notes.push({en: `At the end it gives back ${back[0]}`, tr: `Sonunda ${back[1]} döndürür`});
    return action(`Defines the function ${name}; it runs only when another line calls it`, `${name} fonksiyonunu tanımlar; yalnızca başka bir satır onu çağırdığında çalışır`, ...notes);
  }
  structType(n) {
    const names = (this.s.structs.get(n.name) || []).map(f => code(f.name));
    if (!names.length || !n.name) unknown('empty struct');
    return action(`Defines the new type ${code(n.name)}`, `Yeni ${code(n.name)} türünü tanımlar`, {en: `Every ${code(n.name)} holds these values together: ${listOf(names, 'en')}`, tr: `Her ${code(n.name)} şu değerleri bir arada tutar: ${listOf(names, 'tr')}`});
  }
  structField(struct, items) {
    const k = items[0].type.ptr ? (items[0].type.name === 'char' ? VALUE_TYPES.String : null) : this.kind(items[0].type), names = items.map(i => code(i.name));
    if (!k || items.some(i => i.dims.length)) unknown('field type');
    return items.length === 1 ? action(`Every ${code(struct.name)} has a field ${names[0]} for ${k[0]}`, `Her ${code(struct.name)} içinde ${k[1]} için ${names[0]} adlı bir alan bulunur`) : action(`Every ${code(struct.name)} has the fields ${listOf(names, 'en')} for ${k[0]}`, `Her ${code(struct.name)} içinde ${k[1]} için ${listOf(names, 'tr')} adlı alanlar bulunur`);
  }
  enumType(n) {
    const list = n.names.slice(0, 6), more = n.names.length > 6;
    if (list.some(e => e.number === null)) unknown('enum value');
    const en = list.map(e => `${code(e.name)} is ${e.number}`).join(', ') + (more ? ' and so on' : ''), tr = list.map(e => `${code(e.name)} ${e.number}`).join(', ') + (more ? ' diye devam eder' : ' demektir');
    return n.name ? action(`Creates the type ${code(n.name)}, which uses names instead of numbers: ${en}`, `Sayılar yerine isim kullanan ${code(n.name)} türünü oluşturur: ${tr}`) : action(`Gives numbers a name: ${en}`, `Sayılara isim verir: ${tr}`);
  }
  /** The #ifdef, #else and #endif that belong together with this line */
  conditional(n) {
    const all = n.parser.tokens.map((t, i) => ({i, v: t.v, t: t.t})).filter(t => t.t === 'pp' && /^#\s*(if|else|endif)/.test(t.v)), stack = [];
    for (const {i, v} of all) {
      if (/^#\s*if/.test(v)) stack.push({open: v, rows: [i], other: null, close: null});
      else {
        const top = stack[stack.length - 1];
        if (!top) return {};
        top.rows.push(i);
        if (/^#\s*else/.test(v)) { top.other = v; continue; }
        top.close = v; stack.pop();
        if (top.rows.includes(n.a)) return top;
      }
    }
    return {};
  }
  directive(n) {
    const test = n.text.match(/^#\s*(ifdef|ifndef)\s+(\w+)$/);
    const words = (from, to, yes) => action(`Uses the lines up to \`#${to}\` only if ${code(from[2])} is ${yes ? '' : 'not '}defined`, `\`#${to}\` satırına kadar olan bölümü yalnızca ${code(from[2])} ${yes ? 'tanımlıysa' : 'tanımlı değilse'} kullanır`);
    if (test || /^#\s*(else|endif)$/.test(n.text)) {
      const {open, other, close} = this.conditional(n), from = open?.match(/^#\s*(ifdef|ifndef)\s+(\w+)$/);
      if (!from || !close) unknown('#if with a calculation');
      if (test) return words(from, other ? 'else' : 'endif', from[1] === 'ifdef');
      return /else/.test(n.text) ? words(from, 'endif', from[1] === 'ifndef') : action(`Ends the part that started with ${code(from[0])}`, `${code(from[0])} ile başlayan bölüm burada biter`);
    }
    const inc = n.text.match(/^#\s*include\s*[<"]([\w./]+?)(?:\.hpp|\.h)[>"]$/), def = n.text.match(/^#\s*define\s+(\w+)\s+\S/);
    if (inc) {
      const lib = inc[1].split('/').pop(), known = INCLUDES[lib];
      return action(`Adds the library ${code(lib)}`, `${code(lib)} kütüphanesini ekler`, ...(known ? [{en: known[0], tr: known[1]}] : [{en: 'From here on, the sketch can use its functions', tr: 'Kod bundan sonra onun fonksiyonlarını kullanabilir'}]));
    }
    const value = def && readExpression(n.text.slice(def[0].length - 1));
    if (!value) return unknown('directive');
    const analog = this.s.calls.some(c => this.s.callKey(c) === 'analogRead' && rootName(c.args[0]) === def[1]), label = this.s.pins.has(def[1]) ? this.pinLabel(value, analog) : null;
    return label !== null ? this.namedPin(code(def[1]), label) : this.constant(def[1], value) || unknown('macro');
  }

  // ---- leaving ----
  loopAround(node) { for (let n = node.up; n && n.k !== 'func'; n = n.up) if (['for', 'while', 'do', 'each', 'switch'].includes(n.k)) return n; return null; }
  funcAround(node) { let n = node.up; while (n && n.k !== 'func') n = n.up; return n || null; }
  leave(n) {
    const fn = this.funcAround(n), around = this.loopAround(n);
    if (n.k === 'break') {
      if (!around) unknown('break without a loop');
      return around.k === 'switch' ? action('Leaves the `switch` block, so the next `case` does not run', '`switch` bloğundan çıkar; böylece sonraki `case` çalışmaz')
        : action('Leaves the loop right away; the program goes on after its closing `}`', 'Döngüden hemen çıkar; program döngünün kapanış `}` işaretinden sonra devam eder');
    }
    if (n.k === 'continue') return action('Skips the rest of this round and starts the next one', 'Bu turun kalanını atlar ve bir sonraki tura geçer');
    if (!fn) unknown('return outside a function');
    const name = code(fn.name + '()');
    if (!n.value) return fn.name === 'loop' ? action('Ends this round of `loop()` here; the board starts it again from the top', '`loop()` fonksiyonunun bu turunu burada bitirir; kart onu baştan başlatır') : action(`Ends ${name} here; the lines below it do not run`, `${name} fonksiyonunu burada bitirir; alttaki satırlar çalışmaz`);
    const v = bare(n.value), to = {en: `to the line that called ${name}`, tr: `${name} fonksiyonunu çağıran satıra`}, bool = ['bool', 'boolean'].includes(fn.type.name);
    if (v.k === 'init') unknown('list');
    const back = (en, tr, ...notes) => action(`Gives ${en} back ${to.en} and ends the function`, `${cap(to.tr, 'tr')} ${tr} döndürür ve fonksiyonu bitirir`, ...notes);
    const either = (c, x, y) => action(`Ends the function and gives back ${x.en} if ${c.en}, otherwise ${y.en}`, `Fonksiyonu bitirir; ${c.ise} ${x.tr()}, değilse ${y.tr()} döndürür`);
    if (v.k === 'tern') return either(this.cond(v.c), this.noun(v.x), this.noun(v.y));
    const entry = v.k === 'call' ? this.entry(v) : null;
    if (this.s.typeOf(v) === 'bool' && (v.k === 'bin' || v.k === 'un' || (entry?.when && !entry.is))) return either(this.cond(v), ...(bool ? [coded('true'), coded('false')] : [numeral(1), numeral(0)]));
    const formula = this.formula(v);
    if (formula) return action(`${formula.en} and gives the result back ${to.en}`, `${formula.tr} ve sonucu ${to.tr} döndürür`, ...formula.notes);
    if (entry?.do && !entry.is) { const a = this.callAct(v); return action(`${a.en} and gives the result back ${to.en}`, `${a.tr} ve sonucu ${to.tr} döndürür`, ...a.notes); }
    const x = this.noun(v, {long: true});
    return back(x.en, x.tr('obj'));
  }
}

// ---- whole lines ----
const LOOPS = words('for while do each');
const nested = (node, test, stop = () => false) => kids(node).some(k => test(k) || (!stop(k) && nested(k, test, stop)));

// What an if or a loop without { } acts on
const BELOW = {line: ['the next line', 'sonraki satır', 'sonraki satırı'], loop: ['the loop below', 'alttaki döngü', 'alttaki döngüyü'], if: ['the `if` below', 'alttaki `if`', 'alttaki `if` satırını']};
class Lines extends Writer {
  constructor(sketch) { super(sketch); this.events = eventsOf(sketch.tree); this.tokens = sketch.parser.tokens; this.known = new Map(); }

  /** Explanation of line n of the sketch */
  line(n) {
    if (!this.known.has(n)) {
      const first = this.tokens.findIndex(t => t.line === n);
      let last = first;
      while (this.tokens[last + 1]?.line === n) last++;
      this.known.set(n, first < 0 ? null : orNull(() => this.sentences(this.events, first, last)));
    }
    return this.known.get(n);
  }
  /** A line that is not in the sketch, or that is there several times with different meanings */
  alone(line) {
    const text = line.trim(), other = text.match(/^(?:\}\s*)?else\b\s*(.*)$/s);
    if (other) return orNull(() => this.elseAlone(other[1].replace(/^(\/\/|\/\*).*$/s, '')));
    if (/^[})]/.test(text)) return null;
    const parser = new Parser(line), tree = parser.program();
    link(tree, null);
    return parser.tokens.length ? orNull(() => this.sentences(eventsOf(tree), 0, parser.tokens.length - 1)) : null;
  }
  elseAlone(rest) {
    const parser = new Parser(rest || ';'), tree = parser.program(), node = tree.list[0], last = parser.tokens.length - 1;
    link(tree, null);
    const body = !rest ? {mode: 'next'} : this.body(node.k === 'if' ? node.then : node, last);
    return this.compose([node.k === 'if' ? this.elseIf(node.cond, body, false) : this.otherwise(body, null)]);
  }
  sentences(events, first, last) {
    const on = events.filter(e => e.at >= first && e.at <= last);
    if (!on.length || on[0].at !== first) return this.continued(first, last);
    const acts = [];
    let next = first;
    on.forEach((e, i) => {
      if (e.at < next) return;
      const joined = e.kind === 'close' && ['else', 'again'].includes(on[i + 1]?.kind) && on[i + 1].at === e.at + 1;
      if (joined || e.node.k === 'empty' || (e.kind === 'open' && e.at !== first)) return;
      const r = this.event(e, last);
      acts.push(r.act); next = r.next;
    });
    return acts.length ? this.compose(acts) : unknown('nothing to say');
  }
  /** Actions → sentences, three at most */
  compose(acts) {
    if (acts.length > 6) unknown('too much for one line');
    const text = (a, lang) => cap(a[lang], lang) + '.';
    if (acts.length > 3) return {en: cap(acts.map((a, i) => (i ? low(a.en, 'en') : a.en)).join(', then '), 'en') + '.', tr: cap(acts.map((a, i) => (i ? low(a.tr, 'tr') : a.tr)).join(', sonra '), 'tr') + '.'};
    let room = 3 - acts.length;
    const list = acts.flatMap(a => { const notes = a.notes.slice(0, room); room -= notes.length; return [a, ...notes]; });
    return {en: list.map(a => text(a, 'en')).join(' '), tr: list.map(a => text(a, 'tr')).join(' ')};
  }

  // One thing that starts on the line: {act, next: the first token after it}
  event({kind, node}, last) {
    const after = body => ({next: body.next});
    switch (kind) {
      case 'if': { const body = this.body(node.then, last); return {act: this.ifAct(node, body), ...after(body)}; }
      case 'else': {
        const inner = node.other;
        if (inner.k === 'if') { const body = this.body(inner.then, last); return {act: this.elseIf(inner.cond, body, node.up.k === 'if' && node.up.other === node), ...after(body)}; }
        const body = this.body(inner, last), chain = node.up.k === 'if' && node.up.other === node;
        return {act: this.otherwise(body, chain ? 'chain' : node.cond), ...after(body)};
      }
      case 'for': case 'while': case 'each': { const body = this.body(node.body, last); return {act: kind === 'for' ? this.forAct(node, body) : kind === 'each' ? this.eachAct(node, body) : this.whileAct(node, body), ...after(body)}; }
      case 'do': return {act: action('Runs the block once, and then again as long as the condition after `while` at its end is true', 'Bloğu bir kez çalıştırır; sondaki `while` koşulu sağlandıkça yeniden çalıştırır'), next: node.body.a + 1};
      case 'again': { const c = this.cond(node.cond); return {act: action(`Goes back to \`do\` as long as ${c.en}`, `${c.ol} sürece \`do\` satırına geri döner`), next: node.b + 1}; }
      case 'switch': { const x = this.noun(node.value); return {act: action(`Looks at ${x.en} and jumps to the \`case\` with the same value`, `${x.tr('to')} bakar ve aynı değere sahip \`case\` satırına atlar`), next: node.body.a + 1}; }
      case 'case': {
        const around = this.loopAround(node);
        if (around?.k !== 'switch') unknown('case without a switch');
        const x = this.noun(around.value), v = this.noun(node.value);
        return {act: action(`When ${x.en} is ${v.en}, the program goes on here`, `${x.tr()} ${v.tr()} ise program buradan devam eder`), next: node.b + 1};
      }
      case 'default': return {act: action('When no `case` fits, the program goes on here', 'Hiçbir `case` uymuyorsa program buradan devam eder'), next: node.b + 1};
      case 'func': {
        const act = this.func(node);
        if (!node.body || node.body.a > last) return {act, next: (node.body ? node.body.a : node.b + 1)};
        const body = this.body(node.body, last);
        if (body.mode === 'empty') act.notes = [{en: 'It is empty, so nothing happens here', tr: 'İçi boş olduğu için burada bir şey yapılmaz'}];
        if (body.mode !== 'inline') return {act, next: body.next};
        if (body.acts.length > 6) unknown('too much for one line');
        const flat = body.acts.every(a => !a.clause);
        return {act: {...act, notes: flat ? [{en: 'It ' + this.inline(body.acts, 'en'), tr: 'Bu fonksiyon ' + this.inline(body.acts, 'tr')}] : body.acts.length < 3 ? body.acts : unknown('too much for one line')}, next: body.next};
      }
      case 'struct': return {act: this.structType(node), next: node.body.b <= last ? node.b + 1 : node.body.a + 1};
      case 'open': return {act: this.opens(node), next: node.a + 1};
      case 'close': return {act: this.closes(node), next: node.b + 1};
      default: return {act: this.statement(node), next: node.b + 1};
    }
  }
  statement(n) {
    switch (n.k) {
      case 'expr': return this.act(n.e);
      case 'decl': return this.declaration(n);
      case 'return': case 'break': case 'continue': return this.leave(n);
      case 'enum': return this.enumType(n);
      case 'pp': return this.directive(n);
      default: return unknown('statement ' + n.k);
    }
  }
  // How the body of an if or a loop is written: block below, next line, on the same line …
  body(b, last) {
    if (b.k === 'empty') return {mode: 'semicolon', next: b.b + 1};
    if (b.k === 'block') {
      if (!b.closed || b.b > last) return {mode: 'block', next: Math.min(b.a, last) + 1};
      return b.list.length ? {mode: 'inline', acts: b.list.map(x => this.inBlock(x, last)), next: b.b + 1} : {mode: 'empty', next: b.b + 1};
    }
    if (b.a > last) return {mode: 'next', next: last + 1, what: LOOPS.has(b.k) ? 'loop' : b.k === 'if' ? 'if' : 'line'};
    if (b.k === 'if' || LOOPS.has(b.k)) { const r = this.event({kind: b.k, node: b}, last); return {mode: 'inline', acts: [{...r.act, clause: true}], next: r.next}; }
    return {mode: 'inline', acts: [this.statement(b)], next: b.b + 1};
  }
  /** A statement of a block that is written on one line; an if or a loop there makes its own sentence */
  inBlock(x, last) {
    if (x.k !== 'if' && !LOOPS.has(x.k)) return this.statement(x);
    return x.other ? unknown('else in a block on one line') : {...this.event({kind: x.k, node: x}, last).act, clause: true};
  }
  inline(acts, lang) { return acts.map(a => low(a[lang], lang)).join(lang === 'tr' ? ', sonra ' : ', then '); }

  // ---- if ----
  runs(start, body, notes = []) {
    switch (body.mode) {
      case 'block': return action(`${start.en}, the block below runs`, `${start.tr} alttaki blok çalışır`, ...notes);
      case 'next': { const what = BELOW[body.what || 'line']; return action(`${start.en}, ${what[0]} runs`, `${start.tr} ${what[1]} çalışır`, ...notes); }
      case 'inline': {
        const clause = body.acts.some(a => a.clause);
        return {...action(`${start.en}${clause ? ', the program does this: ' : ', the program '}${this.inline(body.acts, 'en')}`, `${start.tr} ${clause ? 'program şunu yapar: ' : ''}${this.inline(body.acts, 'tr')}`, ...(body.acts.length === 1 && !clause ? body.acts[0].notes : []), ...notes), clause: true};
      }
      default: return unknown('empty body');
    }
  }
  ifAct(node, body) {
    const c = bare(node.cond);
    if (c.k === 'assign' && c.op === '=' && this.simple(c.r)) {
      const x = this.place(c.l), v = this.noun(c.r);
      return action(`Careful: a single \`=\` stores ${v.en} in ${x.en} instead of comparing; to compare, write \`==\``, `Dikkat: tek \`=\` karşılaştırma yapmaz, ${x.tr('to')} ${v.tr()} yazar; karşılaştırmak için \`==\` yazılır`);
    }
    if (body.mode === 'semicolon') return action('The `;` right after the condition ends the `if` here, so what follows always runs', 'Koşulun hemen ardındaki `;`, `if` satırını burada bitirir; bu yüzden sonraki kod her durumda çalışır');
    const cond = this.cond(node.cond), notes = this.notesFor(node.cond);
    if (body.mode === 'block' && !notes.length && this.waits(node.cond)) notes.push({en: 'Before that, the program skips the block and goes on with its other work', tr: 'Süre dolmadıysa program bloğu atlar ve diğer işlerine devam eder'});
    return this.runs({en: `If ${cond.en}`, tr: cond.ise}, body, notes);
  }
  waits(cond) { let hit = false; link(cond, cond.up, n => { if (n.k === 'bin' && (n.op === '>=' || n.op === '>') && bare(n.l).k === 'bin' && this.s.spanUnit(n.l)) hit = true; }); return hit; }
  elseIf(cond, body, chain) {
    const c = this.cond(cond);
    return this.runs(chain ? {en: `If none of the conditions above was true and ${c.en}`, tr: `Yukarıdaki koşulların hiçbiri sağlanmadıysa ve ${c.ise}`} : {en: `If the condition above was not true and ${c.en}`, tr: `Yukarıdaki koşul sağlanmadıysa ve ${c.ise}`}, body);
  }
  /** `before`: the condition of the if, 'chain' after several of them, null if it is not known */
  otherwise(body, before) {
    if (before === 'chain') return this.runs({en: 'If none of the conditions above was true', tr: 'Yukarıdaki koşulların hiçbiri sağlanmadıysa'}, body);
    let c = null;
    if (before) try { c = this.cond(before, false); } catch (e) { if (!(e instanceof Unknown)) throw e; }
    return this.runs(c ? {en: `Otherwise, that is if ${c.en}`, tr: `Değilse, yani ${c.ise}`} : {en: 'If the condition above was not true', tr: 'Yukarıdaki koşul sağlanmadıysa'}, body);
  }

  // ---- loops ----
  repeats(body) {
    return {block: ['the block', 'bloğu'], next: [BELOW[body.what || 'line'][0], BELOW[body.what || 'line'][2]], inline: ['this', 'şunu']}[body.mode] || unknown('empty loop');
  }
  // "Repeats …: puts 5 V on pin 13"
  doing(en, tr, body, ...notes) {
    if (body.mode !== 'inline') return action(en, tr, ...notes);
    return {...action(`${en}: ${this.inline(body.acts, 'en')}`, `${tr}: ${this.inline(body.acts, 'tr')}`, ...notes), clause: true};
  }
  forever(node, body) {
    if (body.mode === 'semicolon' || body.mode === 'empty') return action('The program stops here: this loop never ends. Only a reset starts it again'.replace('. Only', ', and only'), 'Program burada durur: bu döngü hiç bitmez, programı yalnızca reset yeniden başlatır');
    const [en, tr] = this.repeats(body), out = nested(node.body, k => k.k === 'return') || nested(node.body, k => k.k === 'break', k => LOOPS.has(k.k) || k.k === 'switch');
    return this.doing(`Repeats ${en} ${out ? 'again and again until a `break` or `return` leaves it' : 'forever'}`, out ? `${tr}, bir \`break\` ya da \`return\` satırıyla çıkılana kadar tekrarlar` : `${tr} sonsuza kadar tekrarlar`, body);
  }
  whileAct(node, body) {
    const c = bare(node.cond);
    if (idName(c) === 'true' || (c.k === 'num' && this.s.calc(c).v !== 0)) return this.forever(node, body);
    const cond = this.cond(c);
    if (body.mode === 'semicolon' || body.mode === 'empty') return action(`Waits here as long as ${cond.en}`, `${cond.ol} sürece burada bekler`);
    const [en, tr] = this.repeats(body);
    return this.doing(`Repeats ${en} as long as ${cond.en}`, `${cond.ol} sürece ${tr} tekrarlar`, body, ...this.notesFor(node.cond));
  }
  eachAct(node, body) {
    const [en, tr] = this.repeats(body), list = code(this.src(node.list)), name = code(node.items[0].name);
    return this.doing(`Repeats ${en} for every element of ${list}; ${name} holds one after the other`, `${list} dizisinin her elemanı için ${tr} tekrarlar; ${name} sırayla her elemanı alır`, body);
  }
  forAct(node, body) {
    if (!node.cond) return node.init || node.step ? unknown('loop without a condition') : this.forever(node, body);
    if (body.mode === 'semicolon' || body.mode === 'empty') unknown('empty loop');
    const [en, tr] = this.repeats(body), run = this.counting(node), s = this.s;
    if (!run) { const c = this.cond(node.cond); return this.doing(`Repeats ${en} as long as ${c.en}`, `${c.ol} sürece ${tr} tekrarlar`, body); }
    const {start, step, op, limit, name} = run, x = code(name), from = s.calc(start), to = s.calc(limit), by = Math.abs(step);
    const early = nested(node.body, k => k.k === 'return') || nested(node.body, k => k.k === 'break', k => LOOPS.has(k.k) || k.k === 'switch') || node.body.k === 'break' || node.body.k === 'return';
    const each = by === 1 ? [] : [{en: `Each round ${step > 0 ? 'adds' : 'subtracts'} ${digits(by)}`, tr: `Her turda ${x} ${digitsTr(by)} ${step > 0 ? 'artar' : 'azalır'}`}];
    const always = this.alwaysTrue(run, to);
    if (always) return early ? unknown('loop that only a break leaves') : always;
    if (from && to) {
      const open = op === '<' || op === '>' || op === '!=', way = step > 0 ? to.v - from.v : from.v - to.v, count = open ? Math.ceil(way / by) : Math.floor(way / by) + 1;
      if (count < 1 || !Number.isInteger(from.v) || (op === '!=' && way % by)) unknown('loop that does not run');
      const final = from.v + (count - 1) * step, plainLimit = bare(limit).k === 'num';
      const times = open && from.v === 0 && step === 1 && !plainLimit ? this.tag(limit) : '';
      const a = numeral(from.v, this.tag(start)), b = numeral(final, !open && final === to.v ? this.tag(limit) : '');
      const [most, enFazla] = early ? ['at most ', 'en fazla '] : ['', ''];
      if (count === 1) return this.doing(`Runs ${en} once${times}, with ${x} at ${a.en}`, `${tr} bir kez${times} çalıştırır, ${x} ${a.tr()} olur`, body);
      return this.doing(`Repeats ${en} ${most}${count} times${times}, ${x} runs from ${a.en} to ${b.en}`, `${tr} ${enFazla}${count} kez${times} tekrarlar, ${x} ${a.tr('from')} ${b.tr('to')} kadar ${step > 0 ? 'gider' : 'iner'}`, body, ...each);
    }
    const c = this.cond(node.cond), a = this.noun(start);
    if (from?.v === 0 && step === 1 && op === '<' && !early) { const n = coded(this.src(bare(limit))); return this.doing(`Repeats ${en} ${n.en} times, ${x} counts up from 0`, `${tr} ${n.tr()} kez tekrarlar, ${x} 0’dan başlayarak artar`, body); }
    return this.doing(`Repeats ${en} as long as ${c.en}`, `${c.ol} sürece ${tr} tekrarlar`, body, {en: `${x} starts at ${a.en} and ${step > 0 ? 'grows' : 'shrinks'} by ${digits(by)} each round`, tr: `${x} ${a.tr('from')} başlar ve her turda ${digitsTr(by)} ${step > 0 ? 'artar' : 'azalır'}`});
  }
  /** for (byte v = 0; v <= 255; v++): the variable cannot hold a number that would end the loop */
  alwaysTrue({name, type, op, step, limit}, to) {
    const kind = SAME_TYPE[type] || type, x = code(name), test = code(`${name} ${op} ${this.src(limit)}`);
    if (!to || !['byte', 'unsigned int', 'unsigned long'].includes(kind)) return null;
    if (step > 0 && kind === 'byte' && (to.v > 255 || (op === '<=' && to.v === 255))) return action(`This loop never ends: ${x} is a ${code(type)} and holds at most 255, so ${test} is always true`, `Bu döngü hiç bitmez: ${x} bir ${code(type)} olduğu için en fazla 255 olabilir, ${test} koşulu hep sağlanır`);
    if (step < 0 && op === '>=' && to.v <= 0) return action(`This loop never ends: ${x} is ${/^[aeou]/.test(type) && !/^uni/.test(type) ? 'an' : 'a'} ${code(type)} and holds no number below 0, so ${test} is always true`, `Bu döngü hiç bitmez: ${x} bir ${code(type)} olduğu için 0’ın altına inemez, ${test} koşulu hep sağlanır`);
    return null;
  }
  /** for (int i = 0; i < 8; i++): the parts of a loop that counts, or null */
  counting(node) {
    const s = this.s, init = node.init, step = bare(node.step), cond = bare(node.cond);
    const item = init?.k === 'decl' && init.items.length === 1 ? {name: init.items[0].name, start: init.items[0].init} : init?.k === 'assign' && init.op === '=' ? {name: idName(init.l), start: init.r} : null;
    if (!item?.name || !item.start || !step || cond.k !== 'bin' || !(cond.op in MIRROR) || cond.op === '==') return null;
    const [op, limit] = idName(cond.l) === item.name ? [cond.op, cond.r] : idName(cond.r) === item.name ? [MIRROR[cond.op], cond.l] : [];
    if (!op) return null;
    let by = null;
    if ((step.k === 'post' || step.k === 'un') && idName(step.x) === item.name) by = {'++': 1, '--': -1}[step.op] ?? null;
    if (step.k === 'assign' && idName(step.l) === item.name) {
      const r = bare(step.r), plus = {'+=': 1, '-=': -1}[step.op], amount = plus ? s.calc(r)?.v : step.op === '=' && r.k === 'bin' && '+-'.includes(r.op) && idName(r.l) === item.name ? s.calc(r.r)?.v : undefined;
      if (amount !== undefined) by = amount * (plus || (r.op === '+' ? 1 : -1));
    }
    const right = by > 0 ? ['<', '<=', '!='] : ['>', '>=', '!='];
    const changed = nested(node.body, k => (k.k === 'assign' && idName(k.l) === item.name) || ((k.k === 'post' || (k.k === 'un' && ['++', '--', '&'].includes(k.op))) && idName(k.x) === item.name));
    return by && right.includes(op) && !changed ? {...item, type: init.k === 'decl' ? init.items[0].type.name : s.find(item.name, init.l)?.type.name || '', op, limit, step: by} : null;
  }

  // ---- braces ----
  header(node, block) { return code(this.s.src(node, node.a, block.a - 1)); }
  opens(b) { const up = b.up; return up && !['program', 'block'].includes(up.k) && !(up.k === 'if' && up.other === b) ? action(`Opens the block of ${this.header(up, b)}`, `${this.header(up, b)} bloğunu açar`) : unknown('plain block'); }
  closes(b) {
    const up = b.up;
    switch (up?.k) {
      case 'func': {
        const name = code(up.name + '()');
        if (up.name === 'setup') return action('Ends `setup()`; now `loop()` starts', '`setup()` burada biter; şimdi `loop()` başlar');
        if (up.name === 'loop') return action('Ends `loop()`; the board starts it again from the top right away', '`loop()` burada biter; kart onu hemen baştan başlatır');
        return this.s.calls.some(c => this.s.callKey(c) === 'attachInterrupt' && idName(c.args[1]) === up.name) ? action(`Ends ${name}; the program goes on where it was interrupted`, `${name} burada biter; program kesildiği yerden devam eder`)
          : action(`Ends the function ${name}; the program goes back to the line that called it`, `${name} fonksiyonu burada biter; program onu çağıran satıra geri döner`);
      }
      case 'if': {
        if (up.other !== b) return action(`Closes the block of ${this.header(up, b)}`, `${this.header(up, b)} bloğunu kapatır`);
        const head = code(this.s.src(up, up.a, up.then.a - 1));
        return up.then.k === 'block' ? action(`Closes the \`else\` block of ${head}`, `${head} satırına ait \`else\` bloğunu kapatır`) : action('Closes the `else` block', '`else` bloğunu kapatır');
      }
      case 'for': case 'while':
        if (!up.cond || idName(up.cond) === 'true' || bare(up.cond).k === 'num') return action(`Closes the loop ${this.header(up, b)}; the next round starts at its top`, `${this.header(up, b)} döngüsünü kapatır; yeni tur baştan başlar`);
        return action(`Closes the loop ${this.header(up, b)}; it starts another round if the condition still holds`, `${this.header(up, b)} döngüsünü kapatır; koşul hâlâ sağlanıyorsa yeni bir tur başlar`);
      case 'each': return action(`Closes the loop ${this.header(up, b)}; the next element follows`, `${this.header(up, b)} döngüsünü kapatır; sıra bir sonraki elemana gelir`);
      case 'switch': return action(`Closes the block of ${this.header(up, b)}`, `${this.header(up, b)} bloğunu kapatır`);
      case 'struct': return action(`Ends the definition of ${code(up.name)}`, `${code(up.name)} tanımı burada biter`);
      case 'block': return action('Closes the block', 'Bloğu kapatır');
      default: return unknown('stray brace');
    }
  }

  // ---- lines in the middle of a list ----
  continued(first, last) {
    const s = this.s, covers = n => n.a < first && n.b >= first;
    const en = s.nodes.find(n => n.k === 'enum' && covers(n));
    if (en) {
      const list = en.names.filter(e => e.at >= first && e.at <= last);
      if (!list.length) return this.tokens[first].v === '}' ? this.compose([action(`Ends the list of names${en.name ? ' of ' + code(en.name) : ''}`, `${en.name ? code(en.name) + ' için ' : ''}isim listesi burada biter`)]) : unknown('enum');
      if (list.some(e => e.number === null)) unknown('enum value');
      return this.compose([action(`Names instead of numbers: ${list.map(e => `${code(e.name)} is ${e.number}`).join(', ')}`, `Sayılar yerine isimler: ${list.map(e => `${code(e.name)} ${e.number}`).join(', ')} demektir`)]);
    }
    const decl = s.nodes.filter(n => n.k === 'decl' && covers(n)).pop(), item = decl?.items.find(i => i.init?.k === 'init' && covers(i.init));
    if (!item) unknown('middle of a statement');
    const init = item.init, name = code(item.name), here = init.items.map((x, i) => ({x, i})).filter(({x}) => x.a >= first && x.a <= last);
    if (!here.length) return this.tokens[first].v === '}' && first === init.b ? this.compose([action(`Ends the values of ${name}`, `${name} değerleri burada biter`)]) : unknown('list');
    if (!item.dims.length) unknown('values of a struct');
    const from = here[0].i, to = here[here.length - 1].i, fields = s.structs.get(item.type.name), one = here[0].x;
    if (here.length === 1 && one.k === 'init' && fields?.length === one.items.length) {
      const pairs = one.items.map((v, i) => code(`${fields[i].name} = ${this.src(v)}`));
      return this.compose([action(`Element number ${from} of ${name}: ${listOf(pairs, 'en')}`, `${name} dizisinin ${from} numaralı elemanı: ${listOf(pairs, 'tr')}`)]);
    }
    if (one.k === 'init') return item.dims.length !== 2 ? unknown('nested list') : this.compose([from === to ? action(`Row number ${from} of the table ${name}; counting starts at 0`, `${name} tablosunun ${from} numaralı satırı; numaralar 0’dan başlar`) : action(`Rows number ${from} to ${to} of the table ${name}`, `${name} tablosunun ${from}–${to} numaralı satırları`)]);
    if (here.length === 1 && /^0b|^B[01]+$/i.test(this.src(one)) && s.calls.some(c => /createChar|setRow|setColumn|drawBitmap/.test(s.callKey(c) || '') && c.args.some(a => rootName(a) === item.name))) return this.compose([action(`Row number ${from} of the picture ${name}: every 1 is a lit dot`, `${name} resminin ${from} numaralı satırı: her 1, yanan bir nokta demektir`)]);
    return this.compose([from === to ? action(`Element number ${from} of ${name}; counting starts at 0`, `${name} dizisinin ${from} numaralı elemanı; numaralar 0’dan başlar`) : action(`Elements number ${from} to ${to} of ${name}; counting starts at 0`, `${name} dizisinin ${from}–${to} numaralı elemanları; numaralar 0’dan başlar`)]);
  }
}

/** Everything that starts somewhere in the sketch, in the order of the text */
function eventsOf(tree) {
  const list = [], add = (at, kind, node) => list.push({at, kind, node});
  const visitIf = (n, chained) => {
    if (!chained) add(n.a, 'if', n);
    visit(n.then);
    if (!n.other) return;
    add(n.elseAt, 'else', n);
    if (n.other.k === 'if') visitIf(n.other, true); else visit(n.other);
  };
  const visit = n => {
    if (!n) return;
    switch (n.k) {
      case 'program': n.list.forEach(visit); break;
      case 'block': add(n.a, 'open', n); n.list.forEach(visit); if (n.closed) add(n.b, 'close', n); break;
      case 'if': visitIf(n, false); break;
      case 'do': add(n.a, 'do', n); visit(n.body); add(n.again, 'again', n); break;
      case 'for': case 'while': case 'each': case 'switch': case 'func': case 'struct': case 'bad': add(n.a, n.k, n); visit(n.body); break;
      default: add(n.a, n.k, n);
    }
  };
  visit(tree);
  return list;
}
function orNull(make) { try { return make(); } catch (e) { if (e instanceof Unknown) return null; throw e; } }

// ------------------------------------------------------------------------------------------------
// The answer
// ------------------------------------------------------------------------------------------------
const recent = new Map();                        // the sketch is read once, not once per line
function linesOf(text, board) {
  const key = (board || '') + '\n' + text;
  let lines = recent.get(key);
  if (!lines) {
    lines = new Lines(new Sketch(text, board));
    if (recent.size >= 4) recent.delete(recent.keys().next().value);
    recent.set(key, lines);
  }
  return lines;
}

/** Like explainLine(), but a mistake in this file is thrown instead of hidden (for the tests). */
export function describeLine(line, code, lineNumber, board) {
  const text = String(line ?? '').trim();
  if (!text || text.includes('`')) return null;
  const lines = linesOf(String(code ?? ''), board), all = lines.s.lines;
  let hits = all[lineNumber - 1]?.trim() === text ? [lineNumber] : [];
  for (const same of [l => l.trimEnd() === String(line).trimEnd(), l => l.trim() === text]) if (!hits.length) hits = all.flatMap((l, i) => (same(l) ? [i + 1] : []));
  // inside a /* comment */ or a long text no code starts on the line
  if (hits.length && !hits.some(n => lines.tokens.some(t => t.line === n))) return null;
  const answers = hits.map(n => lines.line(n));
  // equal lines with different meanings ("}"): only a line number could tell them apart
  if (answers.length && answers.every(a => a?.en === answers[0]?.en && a?.tr === answers[0]?.tr)) return answers[0];
  return lines.alone(text);
}

/** What does this line do? {en, tr}, one to three short sentences with `code` marks, or null. */
export function explainLine(line, code, lineNumber, board) {
  try { return describeLine(line, code, lineNumber, board); } catch { return null; }
}
