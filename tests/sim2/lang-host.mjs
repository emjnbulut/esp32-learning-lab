// A small board for the tests of the sketch language: pins that remember what happened, scripted inputs, a serial port
// and library objects that only write down what the sketch asks of them.
import { compile, fmtValue, Machine, printf } from '../../dist/sim/arduino.mjs';
import * as LIBS from '../../dist/sim/libs.mjs';

export class TestHost {
  // options: {board, analog: (pin, ms) => number, digital: (pin, ms) => 0|1, pulse: (pin, ms) => µs, objects: {Class: fn}, typed: [[ms, text]]}
  constructor(options = {}) {
    this.options = options;
    this.clock = 0;
    this.deadline = 0;
    this.out = '';
    this.warnings = [];
    this.edges = []; // [ms, pin, level] of every change
    this.levels = {};
    this.calls = []; // [object, method, ...arguments]
    this.modes = {};
    this.irqs = {};
    this.typed = [...(options.typed || [])];
    this.input = '';
    this.seed = 1;
  }
  get ms() { return this.clock / 1000; }
  pinMode(pin, mode) { this.modes[pin] = mode; }
  digitalWrite(pin, level) {
    level = level ? 1 : 0;
    if ((this.levels[pin] ?? 0) !== level) this.edges.push([Math.round(this.ms), pin, level]);
    this.levels[pin] = level;
  }
  digitalRead(pin) { return this.options.digital?.(pin, this.ms) ?? (this.modes[pin] === 5 ? 1 : this.levels[pin] ?? 0); }
  analogRead(pin) { return this.options.analog?.(pin, this.ms) ?? 0; }
  analogWrite(pin, value) { this.calls.push(['pin', 'analogWrite', pin, value]); }
  tone(pin, hz, ms) { this.calls.push(['pin', 'tone', pin, hz, ms]); }
  noTone(pin) { this.calls.push(['pin', 'noTone', pin]); }
  attachInterrupt(pin, fn, mode) { this.irqs[pin] = { fn, mode }; }
  detachInterrupt(pin) { delete this.irqs[pin]; }
  random() { return (this.seed = (this.seed * 48271) % 2147483647) / 2147483647; }
  *pulseIn(pin, state, timeout) {
    const us = this.options.pulse?.(pin, this.ms) ?? 0;
    const until = this.clock + (us || timeout);
    while (this.clock < until) {
      this.clock = Math.min(until, Math.max(this.deadline, this.clock + 1));
      if (this.clock >= this.deadline) yield;
    }
    return us;
  }
  warn(key, template, vars = {}) {
    if (this.warnings.some(w => w.key === key)) return;
    this.warnings.push({ key, text: template.replace(/\{(\w+)\}/g, (all, name) => vars[name] ?? all) });
  }
  serial(method, args, types) {
    while (this.typed.length && this.typed[0][0] <= this.ms) this.input += this.typed.shift()[1];
    const before = this.out.length;
    switch (method) {
      case 'print': case 'println':
        this.out += (args.length ? fmtValue(args[0], types[0], args[1]) : '') + (method === 'println' ? '\r\n' : '');
        break;
      case 'printf': this.out += printf(args[0], args.slice(1).map((v, i) => ({ v, t: types[i + 1] }))); break;
      case 'write': this.out += String.fromCharCode(args[0] & 255); break;
      case 'available': return this.input.length;
      case 'read': case 'peek': {
        const byte = this.input ? this.input.charCodeAt(0) : -1;
        if (method === 'read') this.input = this.input.slice(1);
        return byte;
      }
      case 'readStringUntil': {
        const end = this.input.indexOf(String.fromCharCode(args[0]));
        const text = end < 0 ? this.input : this.input.slice(0, end);
        this.input = end < 0 ? '' : this.input.slice(end + 1);
        return text;
      }
    }
    return this.out.length - before;
  }
}

// Library objects: every call lands in host.calls. objects[Class] = (host, name, args) => {method: function or value}
const RETURNS = { bool: 1, String: '', cstr: '' };
function fakeLibraries(objects) {
  return {
    ...LIBS,
    createObject(host, cls, name, args) {
      host.calls.push([name, 'new ' + cls, ...args]);
      const own = objects?.[cls]?.(host, name, args) || {};
      const spec = LIBS.LIB_CLASSES[cls];
      const object = {};
      for (const [method, { r }] of Object.entries(spec.methods)) {
        object[method] = (values, ctx) => {
          host.calls.push([name, method, ...values.map(v => (Array.isArray(v) ? [...v] : v))]);
          const answer = own[method];
          return typeof answer === 'function' ? answer(values, ctx) : answer ?? RETURNS[r] ?? 0;
        };
      }
      for (const field of Object.keys(spec.fields)) if (field in own) object[field] = own[field];
      return object;
    }
  };
}

export function start(source, options = {}) {
  const host = new TestHost(options);
  const program = compile(source, { board: options.board || 'uno', libs: fakeLibraries(options.objects) });
  host.machine = new Machine(program, host);
  host.gen = host.machine.run();
  // options.edges: [[ms, pin]] call the interrupt function of that pin
  const events = [...(options.edges || [])].sort((a, b) => a[0] - b[0]);
  host.runTo = ms => {
    for (;;) {
      const next = events.length && events[0][0] <= ms ? events[0][0] : ms;
      host.deadline = next * 1000;
      while (host.clock < host.deadline) host.gen.next();
      if (next === ms && !(events.length && events[0][0] <= ms)) return host;
      const [, pin] = events.shift();
      if (host.irqs[pin]) host.pendingIsr.push(host.irqs[pin].fn);
    }
  };
  return host;
}
export const run = (source, ms = 50, options = {}) => start(source, options).runTo(ms);
// Output of the statements in `body`, one entry per line
export const lines = (body, options = {}) => {
  const { top = '', ms = 50 } = options;
  return run(`${top}\nvoid setup() {\nSerial.begin(9600);\n${body}\n}\nvoid loop() { delay(10); }`, ms, options).out.split('\r\n').slice(0, -1);
};
// The mistake that compile() or the first run finds, as "line:col message"
export function problem(source, options = {}) {
  try {
    run(source, options.ms || 20, options);
  } catch (e) {
    if (e.constructor.name !== 'CodeError') throw e;
    return `${e.line}:${e.col} ${e.message}`;
  }
  return 'no error';
}
export const problemIn = (body, top = '', options = {}) => problem(`${top}\nvoid setup() {\n${body}\n}\nvoid loop() {}`, options);
export const warningsOf = (source, options = {}) => run(source, options.ms || 20, options).warnings.map(w => w.text);
