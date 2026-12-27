// Constants and functions every sketch can use without a library.
//
// BUILTINS: name -> {n:[min,max], r:type key | 'arith' | function, run(host, args, machine, node)}
//   p:      parameter kinds: 'cstr' text, 'buf' char array that is written, 'mem' any array, default = a number
//   fnArg:  this argument is the name of one of the sketch's functions
//   wait:   microseconds the function takes, from its arguments
//   gen:    run() returns a generator, or a value
//   board:  'esp32' or 'avr' when the function exists only there
import { asText, charAt, codesOf, CharPtr, dtostrf, movePointer, printf, printfAvr, textOf, writeText } from './text.mjs';
import { conv } from './types.mjs';

const I = 'int';
export const CONSTANTS = {
  HIGH: [1, I], LOW: [0, I], INPUT: [1, I], OUTPUT: [3, I], INPUT_PULLUP: [5, I], CHANGE: [3, I], RISING: [1, I], FALLING: [2, I],
  LSBFIRST: [0, I], MSBFIRST: [1, I], DEC: [10, I], HEX: [16, I], OCT: [8, I], BIN: [2, I],
  PI: [Math.PI, 'double'], HALF_PI: [Math.PI / 2, 'double'], TWO_PI: [Math.PI * 2, 'double'], M_PI: [Math.PI, 'double'],
  DEG_TO_RAD: [Math.PI / 180, 'double'], RAD_TO_DEG: [180 / Math.PI, 'double'], EULER: [Math.E, 'double'],
  NAN: [NaN, 'float'], INFINITY: [Infinity, 'float'],
  INT8_MAX: [127, I], INT8_MIN: [-128, I], UINT8_MAX: [255, I], INT16_MAX: [32767, I], INT16_MIN: [-32768, I], UINT16_MAX: [65535, 'uint'],
  INT32_MAX: [2147483647, 'long'], INT32_MIN: [-2147483648, 'long'], UINT32_MAX: [4294967295, 'ulong'],
  LONG_MAX: [2147483647, 'long'], LONG_MIN: [-2147483648, 'long'], ULONG_MAX: [4294967295, 'ulong'], UCHAR_MAX: [255, I], CHAR_BIT: [8, I]
};
export const BOARD_CONSTANTS = {
  avr: { INT_MAX: [32767, I], INT_MIN: [-32768, I], UINT_MAX: [65535, 'uint'], F_CPU: [16000000, 'long'], DEFAULT: [1, I], INTERNAL: [3, I], EXTERNAL: [0, I], NOT_AN_INTERRUPT: [-1, I] },
  esp32: { INT_MAX: [2147483647, I], INT_MIN: [-2147483648, I], UINT_MAX: [4294967295, 'uint'], F_CPU: [240000000, 'long'], INPUT_PULLDOWN: [9, I],
    // kept from the first version of the lab for sketches without the include line
    WL_CONNECTED: [3, I], WL_IDLE_STATUS: [0, I], WL_DISCONNECTED: [6, I], WIFI_STA: [1, I], WIFI_AP: [2, I] }
};

const isInRange = (c, a, b) => c >= a.charCodeAt(0) && c <= b.charCodeAt(0);
const isDigit = c => isInRange(c, '0', '9');
const isUpper = c => isInRange(c, 'A', 'Z');
const isLower = c => isInRange(c, 'a', 'z');
const isAlpha = c => isUpper(c) || isLower(c);
const isSpace = c => c === 32 || (c >= 9 && c <= 13);
const isPrintable = c => c >= 32 && c < 127;
const kind = test => ({ n: [1, 1], r: 'bool', run: (h, a) => (test(a[0]) ? 1 : 0) });
const math = (fn, count = 1) => ({ n: [count, count], r: 'double', run: (h, a) => fn(a[0], a[1]) });

const roundAway = v => (v < 0 ? -Math.floor(-v + 0.5) : Math.floor(v + 0.5));
const parseLeadingInt = (text, base = 10) => {
  const v = parseInt(text.trim(), base);
  return Number.isNaN(v) ? 0 : v;
};
const compareText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// itoa(value, buffer, base): only base 10 shows a minus sign
const numberToText = bits => ({
  n: [3, 3], r: 'cstr', p: [null, 'buf', null],
  run(h, a, machine, node) {
    const v = a[0] < 0 && a[2] !== 10 ? (bits(machine) === 16 ? a[0] & 65535 : a[0] >>> 0) : a[0];
    writeText(a[1], v.toString(a[2]), { ...node, args: [node.args[1]] });
    return a[1];
  }
});
const intBits = machine => machine.p.T.int.bits;

function format(host, args, machine, node, first) {
  const values = args.slice(first + 1).map((v, i) => ({ v, t: node.args[first + 1 + i].t }));
  return machine.p.avr
    ? printfAvr(asText(args[first]), values, (key, template, vars) => host.warn?.(key, template, vars))
    : printf(asText(args[first]), values);
}

// Where the interrupts of an ATmega328P are: attachInterrupt(0, …) means pin 2
const AVR_INTERRUPT_PIN = { 0: 2, 1: 3 };
function interruptPin(host, value, machine) {
  if (!machine.p.avr) return value;
  if (value in AVR_INTERRUPT_PIN) return AVR_INTERRUPT_PIN[value];
  host.warn?.('irq-pin', 'attachInterrupt() works only on pins 2 and 3 of the {board}. This call does nothing.', { board: machine.p.label });
  return null;
}

// Reads a pulse by looking at the pin again and again, for hosts without their own pulseIn()
function* measurePulse(host, pin, state, timeout) {
  const start = host.clock;
  const step = function* () {
    host.clock += 4;
    if (host.clock >= host.deadline) yield;
    return host.clock - start < timeout;
  };
  const isState = () => (host.digitalRead(pin) ? 1 : 0) === (state ? 1 : 0);
  while (isState()) if (!(yield* step())) return 0;
  while (!isState()) if (!(yield* step())) return 0;
  const from = host.clock;
  while (isState()) if (!(yield* step())) return 0;
  return host.clock - from;
}

// Every bit goes through digitalWrite(), so a chip on the breadboard sees the same edges as on the desk
const EDGE_US = 4;
function shiftOut(host, data, clock, order, value) {
  for (let i = 0; i < 8; i++) {
    host.digitalWrite(data, (value >> (order === 0 ? i : 7 - i)) & 1);
    host.clock += EDGE_US;
    host.digitalWrite(clock, 1);
    host.clock += EDGE_US;
    host.digitalWrite(clock, 0);
    host.clock += EDGE_US;
  }
}
function shiftIn(host, data, clock, order) {
  let value = 0;
  for (let i = 0; i < 8; i++) {
    host.digitalWrite(clock, 1);
    host.clock += EDGE_US;
    if (host.digitalRead(data)) value |= 1 << (order === 0 ? i : 7 - i);
    host.digitalWrite(clock, 0);
    host.clock += EDGE_US;
  }
  return value;
}

const unsigned = v => (v < 0 ? v >>> 0 : v);

export const BUILTINS = {
  // ---------- pins ----------
  pinMode: { n: [2, 2], r: 'void', run: (h, a) => h.pinMode(a[0], a[1]) },
  digitalWrite: { n: [2, 2], r: 'void', run: (h, a) => h.digitalWrite(a[0], a[1]) },
  digitalRead: { n: [1, 1], r: I, run: (h, a) => h.digitalRead(a[0]) },
  analogWrite: { n: [2, 2], r: 'void', run: (h, a) => h.analogWrite(a[0], a[1]) },
  analogRead: { n: [1, 1], r: I, run: (h, a) => h.analogRead(a[0]) },
  analogReference: { n: [1, 1], r: 'void', board: 'avr', run: (h, a) => h.analogReference?.(a[0]) },
  analogReadResolution: { n: [1, 1], r: 'void', board: 'esp32', run: (h, a) => h.analogReadResolution?.(a[0]) },
  analogWriteResolution: { n: [1, 2], r: 'void', board: 'esp32', run: (h, a) => h.analogWriteResolution?.(a[0], a[1]) },
  ledcAttach: { n: [3, 3], r: 'bool', board: 'esp32', run: (h, a) => h.ledcAttach(a[0], a[1], a[2]) },
  ledcWrite: { n: [2, 2], r: 'bool', board: 'esp32', run: (h, a) => h.ledcWrite(a[0], a[1]) },
  tone: { n: [2, 3], r: 'void', run: (h, a) => h.tone(a[0], a[1], a[2]) },
  noTone: { n: [1, 1], r: 'void', run: (h, a) => h.noTone(a[0]) },
  pulseIn: {
    n: [2, 3], r: 'ulong', gen: true,
    run: (h, a) => (h.pulseIn ? h.pulseIn(a[0], a[1] ? 1 : 0, unsigned(a[2] ?? 1000000)) : measurePulse(h, a[0], a[1], unsigned(a[2] ?? 1000000)))
  },
  shiftOut: { n: [4, 4], r: 'void', run: (h, a) => shiftOut(h, a[0], a[1], a[2], a[3]) },
  shiftIn: { n: [3, 3], r: 'u8', run: (h, a) => shiftIn(h, a[0], a[1], a[2]) },
  attachInterrupt: {
    n: [3, 3], r: 'void', fnArg: 1,
    run(h, a, machine) {
      const pin = interruptPin(h, a[0], machine);
      if (pin !== null) h.attachInterrupt(pin, a[1], a[2]);
    }
  },
  detachInterrupt: {
    n: [1, 1], r: 'void',
    run(h, a, machine) {
      const pin = interruptPin(h, a[0], machine);
      if (pin !== null) h.detachInterrupt(pin);
    }
  },
  digitalPinToInterrupt: { n: [1, 1], r: I, run: (h, a, machine) => (machine.p.avr ? (a[0] === 2 ? 0 : a[0] === 3 ? 1 : -1) : a[0]) },
  interrupts: { n: [0, 0], r: 'void', run: h => { h.interruptsEnabled = true; } },
  noInterrupts: { n: [0, 0], r: 'void', run: h => { h.interruptsEnabled = false; } },
  sei: { n: [0, 0], r: 'void', board: 'avr', run: h => { h.interruptsEnabled = true; } },
  cli: { n: [0, 0], r: 'void', board: 'avr', run: h => { h.interruptsEnabled = false; } },

  // ---------- time ----------
  delay: { n: [1, 1], r: 'void', wait: a => unsigned(Math.trunc(a[0])) * 1000 },
  delayMicroseconds: { n: [1, 1], r: 'void', wait: a => unsigned(Math.trunc(a[0])) },
  millis: { n: [0, 0], r: 'ulong', run: h => Math.floor(h.clock / 1000) >>> 0 },
  micros: { n: [0, 0], r: 'ulong', run: h => Math.floor(h.clock) >>> 0 },
  yield: { n: [0, 0], r: 'void', run: () => {} },

  // ---------- numbers ----------
  map: {
    n: [5, 5], r: 'long',
    run(h, a) {
      const [x, inLow, inHigh, outLow, outHigh] = a.map(Math.trunc);
      // the product is a 32-bit number on the chip, too large values wrap around there as well
      return inHigh === inLow ? outLow : Math.trunc(Math.imul(x - inLow, outHigh - outLow) / (inHigh - inLow)) + outLow;
    }
  },
  constrain: { n: [3, 3], r: 'arith', run: (h, a) => (a[0] < a[1] ? a[1] : a[0] > a[2] ? a[2] : a[0]) },
  min: { n: [2, 2], r: 'arith', run: (h, a) => (a[0] < a[1] ? a[0] : a[1]) },
  max: { n: [2, 2], r: 'arith', run: (h, a) => (a[0] > a[1] ? a[0] : a[1]) },
  abs: { n: [1, 1], r: 'arith', run: (h, a) => Math.abs(a[0]) },
  sq: { n: [1, 1], r: 'arith', run: (h, a) => a[0] * a[0] },
  random: { n: [1, 2], r: 'long', run: (h, a, machine) => machine.random(a.length > 1 ? Math.trunc(a[0]) : 0, Math.trunc(a.length > 1 ? a[1] : a[0])) },
  randomSeed: { n: [1, 1], r: 'void', run: (h, a, machine) => machine.randomSeed(a[0]) },
  // round() of the Uno is a macro that gives a long, on the ESP32 it is the function of the C library
  round: { n: [1, 1], r: T => (T.int.bits === 16 ? T.long : T.double), run: (h, a) => roundAway(a[0]) },
  lround: { n: [1, 1], r: 'long', run: (h, a) => roundAway(a[0]) },
  sqrt: math(Math.sqrt), pow: math(Math.pow, 2), sin: math(Math.sin), cos: math(Math.cos), tan: math(Math.tan),
  asin: math(Math.asin), acos: math(Math.acos), atan: math(Math.atan), atan2: math(Math.atan2, 2), exp: math(Math.exp),
  log: math(Math.log), log10: math(Math.log10), log2: math(Math.log2), floor: math(Math.floor), ceil: math(Math.ceil), trunc: math(Math.trunc),
  fabs: math(Math.abs), fmod: math((a, b) => a % b, 2), hypot: math(Math.hypot, 2), cbrt: math(Math.cbrt),
  fmin: math(Math.min, 2), fmax: math(Math.max, 2), square: math(a => a * a),
  radians: math(a => a * Math.PI / 180), degrees: math(a => a * 180 / Math.PI),
  isnan: { n: [1, 1], r: 'bool', run: (h, a) => (Number.isNaN(a[0]) ? 1 : 0) },
  isinf: { n: [1, 1], r: 'bool', run: (h, a) => (Math.abs(a[0]) === Infinity ? 1 : 0) },
  isfinite: { n: [1, 1], r: 'bool', run: (h, a) => (Number.isFinite(a[0]) ? 1 : 0) },

  // ---------- bits (bitSet, bitClear, bitWrite and bitToggle change a variable: check.mjs rewrites them) ----------
  bitRead: { n: [2, 2], r: 'arith1', run: (h, a) => (a[1] > 31 ? 0 : (a[0] >> a[1]) & 1) },
  bit: { n: [1, 1], r: 'ulong', run: (h, a) => (1 << a[0]) >>> 0 },
  _BV: { n: [1, 1], r: 'int', run: (h, a) => 1 << a[0] },
  lowByte: { n: [1, 1], r: 'u8', run: (h, a) => a[0] & 255 },
  highByte: { n: [1, 1], r: 'u8', run: (h, a) => (a[0] >> 8) & 255 },
  makeWord: { n: [1, 2], r: 'u16', run: (h, a) => (a.length === 1 ? a[0] & 65535 : ((a[0] & 255) << 8) | (a[1] & 255)) },

  // ---------- characters ----------
  isDigit: kind(isDigit), isdigit: kind(isDigit), isAlpha: kind(isAlpha), isalpha: kind(isAlpha),
  isAlphaNumeric: kind(c => isAlpha(c) || isDigit(c)), isalnum: kind(c => isAlpha(c) || isDigit(c)),
  isSpace: kind(isSpace), isspace: kind(isSpace), isWhitespace: kind(c => c === 32 || c === 9), isAscii: kind(c => c >= 0 && c < 128),
  isUpperCase: kind(isUpper), isupper: kind(isUpper), isLowerCase: kind(isLower), islower: kind(isLower),
  isControl: kind(c => c < 32 || c === 127), isPrintable: kind(isPrintable), isGraph: kind(c => isPrintable(c) && c !== 32),
  isPunct: kind(c => isPrintable(c) && c !== 32 && !isAlpha(c) && !isDigit(c)), ispunct: kind(c => isPrintable(c) && c !== 32 && !isAlpha(c) && !isDigit(c)),
  isHexadecimalDigit: kind(c => isDigit(c) || isInRange(c, 'a', 'f') || isInRange(c, 'A', 'F')),
  toupper: { n: [1, 1], r: I, run: (h, a) => (isLower(a[0]) ? a[0] - 32 : a[0]) }, tolower: { n: [1, 1], r: I, run: (h, a) => (isUpper(a[0]) ? a[0] + 32 : a[0]) },
  toUpperCase: { n: [1, 1], r: I, run: (h, a) => (isLower(a[0]) ? a[0] - 32 : a[0]) }, toLowerCase: { n: [1, 1], r: I, run: (h, a) => (isUpper(a[0]) ? a[0] + 32 : a[0]) },

  // ---------- text in char arrays ----------
  strlen: { n: [1, 1], r: 'uint', p: ['cstr'], run: (h, a) => asText(a[0]).length },
  strcmp: { n: [2, 2], r: I, p: ['cstr', 'cstr'], run: (h, a) => compareText(asText(a[0]), asText(a[1])) },
  strcasecmp: { n: [2, 2], r: I, p: ['cstr', 'cstr'], run: (h, a) => compareText(asText(a[0]).toLowerCase(), asText(a[1]).toLowerCase()) },
  strncmp: { n: [3, 3], r: I, p: ['cstr', 'cstr'], run: (h, a) => compareText(asText(a[0]).slice(0, a[2]), asText(a[1]).slice(0, a[2])) },
  strcpy: { n: [2, 2], r: 'cstr', p: ['buf', 'cstr'], run(h, a, m, node) { writeText(a[0], asText(a[1]), node); return a[0]; } },
  strncpy: {
    n: [3, 3], r: 'cstr', p: ['buf', 'cstr'],
    run(h, a, m, node) {
      const text = asText(a[1]).slice(0, a[2]);
      writeText(a[0], text, node, { terminate: text.length < a[2] }); // like the real one: no closing zero when it is full
      return a[0];
    }
  },
  strcat: { n: [2, 2], r: 'cstr', p: ['buf', 'cstr'], run(h, a, m, node) { writeText(a[0], asText(a[0]) + asText(a[1]), node); return a[0]; } },
  strncat: { n: [3, 3], r: 'cstr', p: ['buf', 'cstr'], run(h, a, m, node) { writeText(a[0], asText(a[0]) + asText(a[1]).slice(0, a[2]), node); return a[0]; } },
  strchr: { n: [2, 2], r: 'cstr', p: ['cstr'], run(h, a) { const i = asText(a[0]).indexOf(String.fromCharCode(a[1] & 255)); return i < 0 ? null : movePointer(a[0], i); } },
  strstr: { n: [2, 2], r: 'cstr', p: ['cstr', 'cstr'], run(h, a) { const i = asText(a[0]).indexOf(asText(a[1])); return i < 0 ? null : movePointer(a[0], i); } },
  strtok: {
    n: [2, 2], r: 'cstr', p: ['cstr', 'cstr'],
    // cuts the buffer at the separators, like the C function: the zero it writes stays in the buffer
    run(h, a, machine) {
      if (a[0] !== null && a[0] !== 0) machine.token = movePointer(a[0], 0);
      const at = machine.token, separators = new Set(codesOf(asText(a[1])));
      if (!at) return null;
      let i = at.offset;
      while (i < at.array.length && at.array[i] !== 0 && separators.has(at.array[i])) i++;
      if (i >= at.array.length || at.array[i] === 0) { machine.token = null; return null; }
      const start = i;
      while (i < at.array.length && at.array[i] !== 0 && !separators.has(at.array[i])) i++;
      if (i < at.array.length && at.array[i] !== 0) { at.array[i] = 0; machine.token = new CharPtr(at.array, i + 1); } else machine.token = null;
      return new CharPtr(at.array, start);
    }
  },
  atoi: { n: [1, 1], r: I, p: ['cstr'], run: (h, a) => parseLeadingInt(asText(a[0])) },
  atol: { n: [1, 1], r: 'long', p: ['cstr'], run: (h, a) => parseLeadingInt(asText(a[0])) },
  atof: { n: [1, 1], r: 'double', p: ['cstr'], run: (h, a) => parseFloat(asText(a[0])) || 0 },
  strtol: { n: [3, 3], r: 'long', p: ['cstr'], run: (h, a) => parseLeadingInt(asText(a[0]), a[2] || 10) },
  itoa: numberToText(intBits), ltoa: numberToText(() => 32), utoa: numberToText(intBits), ultoa: numberToText(() => 32),
  dtostrf: {
    n: [4, 4], r: 'cstr', p: [null, null, null, 'buf'],
    run(h, a, machine, node) {
      writeText(a[3], dtostrf(a[0], a[1], a[2], machine.p.avr), { ...node, args: [node.args[3]] });
      return a[3];
    }
  },
  sprintf: {
    n: [2, 20], r: I, p: ['buf', 'cstr'], format: 1,
    run(h, a, machine, node) { const text = format(h, a, machine, node, 1); writeText(a[0], text, node); return text.length; }
  },
  snprintf: {
    n: [3, 20], r: I, p: ['buf', null, 'cstr'], format: 2,
    run(h, a, machine, node) { const text = format(h, a, machine, node, 2); writeText(a[0], text, node, { size: a[1] }); return text.length; }
  },
  memset: { n: [3, 3], r: 'void', p: ['mem'], run(h, a, m, node) { fillMemory(a[0], a[1], a[2], node.args[0].t, m.p.T); } },
  memcpy: { n: [3, 3], r: 'void', p: ['mem', 'mem'], run(h, a, m, node) { copyMemory(a[0], a[1], a[2], node.args[0].t); } }
};
// The versions for text in flash memory do the same here
for (const name of ['strlen', 'strcmp', 'strcpy', 'strncpy', 'strcat', 'sprintf', 'snprintf', 'memcpy']) BUILTINS[name + '_P'] = BUILTINS[name];
for (const name of ['sqrt', 'sin', 'cos', 'tan', 'pow', 'floor', 'ceil', 'fabs', 'fmod', 'round']) BUILTINS[name + 'f'] ||= BUILTINS[name];

const view = v => (v instanceof CharPtr ? v : new CharPtr(v, 0));
const elementBytes = t => (t.kind === 'array' ? Math.max(1, (t.elem.bits || 8) / 8) : 1);
function fillMemory(target, value, bytes, t, T) {
  // memset works on bytes; with 0 (the only usual value) the element size does not matter
  const { array, offset } = view(target), byte = value & 255;
  const elem = t.kind === 'array' ? t.elem : T.char;
  const count = Math.min(array.length - offset, Math.floor(bytes / elementBytes(t)));
  let v = 0;
  for (let i = 0; i < elementBytes(t); i++) v = v * 256 + byte;
  for (let i = 0; i < count; i++) {
    if (Array.isArray(array[offset + i])) array[offset + i].fill(0);
    else array[offset + i] = conv(v, elem);
  }
}
function copyMemory(target, source, bytes, t) {
  const to = view(target), from = typeof source === 'string' ? new CharPtr([...codesOf(source), 0], 0) : view(source);
  const count = Math.min(to.array.length - to.offset, from.array.length - from.offset, Math.floor(bytes / elementBytes(t)));
  for (let i = 0; i < count; i++) to.array[to.offset + i] = from.array[from.offset + i];
}

// ---------- methods of Serial and String ----------
export const SERIAL_METHODS = {
  begin: { n: [1, 4], r: 'void' }, end: { n: [0, 0], r: 'void' }, flush: { n: [0, 0], r: 'void' }, setTimeout: { n: [1, 1], r: 'void' },
  print: { n: [1, 2], r: 'uint' }, println: { n: [0, 2], r: 'uint' }, printf: { n: [1, 20], r: 'uint', board: 'esp32', format: 0 }, write: { n: [1, 2], r: 'uint' },
  available: { n: [0, 0], r: 'int' }, read: { n: [0, 0], r: 'int' }, peek: { n: [0, 0], r: 'int' }, availableForWrite: { n: [0, 0], r: 'int' },
  readString: { n: [0, 0], r: 'string' }, readStringUntil: { n: [1, 1], r: 'string' }, parseInt: { n: [0, 0], r: 'long' }, parseFloat: { n: [0, 0], r: 'float' },
  readBytes: { n: [2, 2], r: 'uint' }, readBytesUntil: { n: [3, 3], r: 'uint' }
};
// These never wait, so the interpreter can call them without its slower "may pause here" path
export const SERIAL_INSTANT = new Set(['begin', 'end', 'flush', 'setTimeout', 'print', 'println', 'printf', 'write', 'available', 'read', 'peek', 'availableForWrite']);

const number = v => Number(v) || 0;
const part = v => (typeof v === 'number' ? String.fromCharCode(v & 255) : asText(v));
// change: the method changes the String itself; run gets (text, args, machine, node) and returns the new text (or [text, result])
export const STRING_METHODS = {
  length: { n: [0, 0], r: 'uint', run: s => s.length },
  isEmpty: { n: [0, 0], r: 'bool', run: s => (s.length ? 0 : 1) },
  toInt: { n: [0, 0], r: 'long', run: s => parseLeadingInt(s) },
  toFloat: { n: [0, 0], r: 'float', run: s => parseFloat(s) || 0 },
  toDouble: { n: [0, 0], r: 'double', run: s => parseFloat(s) || 0 },
  indexOf: { n: [1, 2], r: I, run: (s, a) => s.indexOf(part(a[0]), number(a[1])) },
  lastIndexOf: { n: [1, 2], r: I, run: (s, a) => s.lastIndexOf(part(a[0]), a[1] === undefined ? Infinity : a[1]) },
  substring: { n: [1, 2], r: 'string', run: (s, a) => s.substring(a[0], a[1]) },
  charAt: { n: [1, 1], r: 'char', run: (s, a) => charAt(s, a[0]) },
  equals: { n: [1, 1], r: 'bool', run: (s, a) => (s === part(a[0]) ? 1 : 0) },
  equalsIgnoreCase: { n: [1, 1], r: 'bool', run: (s, a) => (s.toLowerCase() === part(a[0]).toLowerCase() ? 1 : 0) },
  compareTo: { n: [1, 1], r: I, run: (s, a) => compareText(s, part(a[0])) },
  startsWith: { n: [1, 2], r: 'bool', run: (s, a) => (s.startsWith(part(a[0]), number(a[1])) ? 1 : 0) },
  endsWith: { n: [1, 1], r: 'bool', run: (s, a) => (s.endsWith(part(a[0])) ? 1 : 0) },
  c_str: { n: [0, 0], r: 'cstr', run: s => s },
  toCharArray: { n: [2, 3], r: 'void', p: ['buf'], run: (s, a, m, node) => writeText(a[0], s.slice(number(a[2])), node, { size: a[1] }) },
  getBytes: { n: [2, 3], r: 'void', p: ['mem'], run: (s, a, m, node) => writeText(a[0], s.slice(number(a[2])), node, { size: a[1] }) },
  reserve: { n: [1, 1], r: 'bool', run: () => 1 },
  concat: { n: [1, 1], r: 'bool', change: true, concat: true, run: (s, a) => [s + a[0], 1] },
  trim: { n: [0, 0], r: 'void', change: true, run: s => s.trim() },
  toUpperCase: { n: [0, 0], r: 'void', change: true, run: s => s.toUpperCase() },
  toLowerCase: { n: [0, 0], r: 'void', change: true, run: s => s.toLowerCase() },
  replace: { n: [2, 2], r: 'void', change: true, run: (s, a) => (part(a[0]) ? s.split(part(a[0])).join(part(a[1])) : s) },
  remove: { n: [1, 2], r: 'void', change: true, run: (s, a) => s.slice(0, a[0]) + (a[1] === undefined ? '' : s.slice(a[0] + a[1])) },
  setCharAt: { n: [2, 2], r: 'void', change: true, run: (s, a) => (a[0] >= 0 && a[0] < s.length ? s.slice(0, a[0]) + part(a[1]) + s.slice(a[0] + 1) : s) }
};
export { textOf };
