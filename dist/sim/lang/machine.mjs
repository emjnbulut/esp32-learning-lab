// Runs a checked sketch. Time is virtual: every statement costs STMT_US microseconds, delay() moves the clock
// forward, and the machine yields to the host whenever host.clock reaches host.deadline.
//
// Every expression and statement is turned into a function once, when the Machine is created ("linking"), so nothing
// has to be looked up in the tree while the sketch runs. A piece of code has up to two versions:
//   s  a plain function. Used for everything that cannot pause: calculations, assignments, digitalWrite, short
//      functions of the sketch without loops. Fast.
//   g  a generator function, for code that may pause in the middle: delay(), loops, library calls that take time.
// s === null means the code can only run as g. g === null means it never pauses, so s is always right.
//
// What the host (runtime.mjs) sees:
//   host.line       source line of the statement that is about to run (1-based). While delay() waits, the line of the delay().
//   host.lineStop   null, or a function (line) => boolean. It is called when execution reaches another line; when it
//                   returns true the machine yields BEFORE that statement, with host.clock usually still below host.deadline.
//                   stepLine() of the host: set lineStop = () => true, set a deadline, call gen.next() once, then look
//                   at host.line and set lineStop = null again. Every pass of loop() counts as a new line, but
//                   `while (true);` stays on one line for ever: the deadline ends the step in that case.
//   host.pendingIsr functions registered with attachInterrupt() that are waiting to run; they run between statements.
import { arithmetic } from './arithmetic.mjs';
import { SERIAL_INSTANT } from './builtins.mjs';
import { CharPtr, asText, charAt, codesOf, fmtString, movePointer, pointerDistance, textOf, writeText } from './text.mjs';
import { CodeError, conv, convertConstant, converter, isCharArray, isNumber, needsConversion, sizeOf } from './types.mjs';

export const STMT_US = 5;
const MAX_DEPTH = 200;
// What a statement returns when it does not simply end
const BREAK = { signal: 'break' }, CONTINUE = { signal: 'continue' }, RETURN = { signal: 'return' };

export class Machine {
  constructor(program, host) {
    this.p = program;
    this.h = host;
    this.g = new Array(program.nGlobals).fill(0);
    this.depth = 0;
    this.inIsr = false;
    this.token = null; // where strtok() goes on
    this.seed = 1;
    host.line = 0;
    host.lineStop ??= null;
    host.pendingIsr ??= [];
    this.code = link(this);
  }
  *run() {
    try {
      yield* this.code.start();
    } catch (e) {
      if (e instanceof CodeError && !e.line) e.line = this.h.line; // errors thrown by the host or by a library
      throw e;
    }
  }
  // Calls a function of the sketch from outside: interrupts, web server handlers, keypad listeners
  *callFn(fn, args = []) {
    return yield* this.code.callFn(fn, args);
  }
  warn(key, tpl, vars) {
    this.h.warn?.(key, tpl, vars);
  }
  // The Uno always starts with the same "random" numbers, so this follows the generator of the AVR library exactly
  random(low, high) {
    if (high <= low) return this.p.avr && low === 0 && high < 0 ? this.next() % high : low;
    return low + (this.p.avr ? this.next() % (high - low) : Math.floor(this.h.random() * (high - low)));
  }
  next() {
    let x = this.seed === 0 ? 123459876 : this.seed;
    x = 16807 * (x % 127773) - 2836 * Math.floor(x / 127773);
    if (x < 0) x += 0x7fffffff;
    return (this.seed = x);
  }
  randomSeed(value) {
    const seed = Math.trunc(value) >>> 0;
    if (this.p.avr && seed !== 0) this.seed = seed;
    this.h.randomSeed?.(value);
  }
}

// Shows a value for the variables panel of the UI
export function showValue(v, t) {
  if (t.kind === 'array') {
    if (t.elem.char) return JSON.stringify(textOf(v));
    return '[' + v.slice(0, 6).map(x => showValue(x, t.elem)).join(', ') + (v.length > 6 ? '…' : '') + ']';
  }
  if (t.kind === 'struct') return '{' + t.fields.map(f => `${f.name}: ${showValue(v[f.name], f.type)}`).join(', ') + '}';
  if (t.kind === 'string' || t.kind === 'cstr') return JSON.stringify(asText(v));
  if (t.kind === 'bool') return v ? 'true' : 'false';
  if (t.kind === 'float') return String(Number(Number(v).toPrecision(7)));
  if (t.char) return v >= 32 && v < 127 ? `'${String.fromCharCode(v)}'` : String(v);
  if (t.kind === 'class') return t.name;
  return String(v);
}

function link(M) {
  const h = M.h, g = M.g, { p } = M, { T, libs } = p;
  const warn = (key, tpl, vars) => h.warn?.(key, tpl, vars);
  const errAt = (n, message) => new CodeError(message, n.line, n.col);
  let returned; // value of the last `return`
  let currentFunction = null; // the function that is being linked

  // ---------- helpers for the two versions ----------
  const isGenerator = r => r !== null && typeof r === 'object' && typeof r.next === 'function' && typeof r[Symbol.iterator] === 'function';
  const constant = v => ({ s: () => v, g: null, c: v });
  const plain = s => ({ s, g: null });
  // An expression made of others: fn gets their values
  function combine(parts, fn) {
    let s = null, gen = null;
    if (parts.every(e => e.s !== null)) {
      const [a, b, c] = parts.map(e => e.s);
      s = parts.length === 0 ? () => fn() : parts.length === 1 ? f => fn(a(f)) : parts.length === 2 ? f => fn(a(f), b(f))
        : parts.length === 3 ? f => fn(a(f), b(f), c(f)) : f => fn(...parts.map(e => e.s(f)));
    }
    if (parts.some(e => e.g !== null)) {
      gen = function* (f) {
        const values = [];
        for (const e of parts) values.push(e.g === null ? e.s(f) : yield* e.g(f));
        return fn(...values);
      };
    }
    return { s, g: gen };
  }
  const mapped = (e, fn) => (e.c !== undefined ? constant(fn(e.c)) : combine([e], fn));
  function* run(e, f) { return e.g === null ? e.s(f) : yield* e.g(f); }

  // A float that is too large for a long becomes the lowest long on the Uno, before any bits are cut
  function converterFrom(from, to) {
    const cut = converter(to);
    if (!p.avr || from.kind !== 'float' || to.kind !== 'int' || !to.signed) return cut;
    return v => cut(Math.abs(v) < 2147483648 ? v : -2147483648);
  }
  function converted(e, from, to) {
    if (!isNumber(to) || !needsConversion(from, to)) return e;
    if (e.c !== undefined) return constant(convertConstant(e.c, from, to));
    if (e.g === null && !(p.avr && from.kind === 'float')) {
      const { s } = e;
      if (to.kind === 'int') {
        if (to.bits === 32) return plain(to.signed ? f => s(f) | 0 : f => s(f) >>> 0);
        if (to.bits === 16) return plain(to.signed ? f => (s(f) << 16) >> 16 : f => s(f) & 65535);
        if (to.bits === 8) return plain(to.signed ? f => (s(f) << 24) >> 24 : f => s(f) & 255);
      }
      if (to.kind === 'float') return plain(f => Math.fround(s(f)));
    }
    return combine([e], converterFrom(from, to));
  }

  // ---------- new values ----------
  function zeroOf(t, name = '') {
    switch (t.kind) {
      case 'string': return '';
      case 'cstr': return null;
      case 'array': return Array.from({ length: t.n ?? 0 }, (_, i) => zeroOf(t.elem, `${name}[${i}]`));
      case 'struct': {
        const o = {};
        for (const field of t.fields) o[field.name] = zeroOf(field.type, `${name}.${field.name}`);
        return o;
      }
      case 'class': return libs.createObject(h, t.name, name, [], { types: [], machine: M, set() {} });
      default: return 0;
    }
  }
  // Returns a function that makes a fresh zero value; numbers and small arrays are made very often
  function maker(t, name) {
    if (isNumber(t)) return () => 0;
    if (t.kind === 'array' && isNumber(t.elem)) return () => new Array(t.n).fill(0);
    const defaults = structDefaults(t);
    return () => {
      const v = zeroOf(t, name);
      for (const [path, e, to] of defaults) place(v, path, e, to);
      return v;
    };
  }
  // struct fields with a value in the struct itself: int pin = 13;
  function structDefaults(t, path = []) {
    if (t.kind === 'array') {
      const inner = structDefaults(t.elem);
      return inner.length ? Array.from({ length: t.n ?? 0 }, (_, i) => inner.map(([q, e, to]) => [[...path, i, ...q], e, to])).flat() : [];
    }
    if (t.kind !== 'struct' || t.library) return [];
    return t.fields.flatMap(field => [
      ...structDefaults(field.type, [...path, field.name]),
      ...(field.plan || []).map(leaf => [[...path, field.name, ...leaf.path], leaf.text ?? expression(leaf.e).s([]), leaf.text === undefined ? leaf : null])
    ]);
  }
  function place(root, path, v, leaf) {
    if (typeof v === 'string' && leaf === null) { // text into a char array
      let target = root;
      for (const key of path) target = target[key];
      writeText(target, v, { name: 'text' });
      return;
    }
    let o = root;
    for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
    const to = leaf.t;
    o[path[path.length - 1]] = leaf.e && isNumber(to) ? (needsConversion(leaf.e.t, to) ? converter(to)(v) : v) : copy(v, to);
  }
  function copy(v, t) {
    if (t.kind === 'array') return Array.from(v, x => copy(x, t.elem));
    if (t.kind !== 'struct' || !v) return v;
    const o = {};
    for (const field of t.fields) o[field.name] = copy(v[field.name], field.type);
    return o;
  }
  function copyInto(target, v, t) {
    if (target === v) return;
    for (const field of t.fields) target[field.name] = copy(v[field.name], field.type);
  }
  // value of an expression as it is stored in a variable of type `to`
  function stored(n, to) {
    const e = expression(n);
    if (isNumber(to)) {
      if (n.t.kind === 'class') return truth(n);
      return narrowing(converted(e, n.t, to), e, n, to);
    }
    if (to.kind === 'string') return textOfNode(n);
    if (to.kind === 'cstr') return n.c === 0 || n.isNull ? constantNull : e;
    if (to.kind === 'struct') return mapped(e, v => copy(v, to));
    return e;
  }
  const constantNull = plain(() => null);
  // `int t = millis();` works for 32 seconds on the Uno and then goes wrong: say so when it happens
  function narrowing(result, e, n, to) {
    if (!p.avr || to.bits !== 16 || !to.signed || n.t.kind !== 'int' || n.t.bits <= 16 || n.k === 'cast') return result;
    return combine([e], v => {
      const cut = (v << 16) >> 16;
      if (cut !== v) {
        warn('ovf' + n.line, 'Line {line}: {value} does not fit into an int. An int of the Uno holds only -32768 to 32767, so {result} is stored. Declare the variable as long or unsigned long.', { line: n.line, value: v, result: cut });
      }
      return cut;
    });
  }

  // ---------- text ----------
  function textOfNode(n) {
    const e = expression(n), t = n.t;
    if (n.k === 'str') return constant(n.v);
    if (t.kind === 'string') return e;
    if (t.kind === 'cstr' || isCharArray(t)) return mapped(e, asText);
    return mapped(e, v => fmtString(v, t));
  }
  // Text for the host and the libraries is always a JS string, numbers and objects stay as they are
  function hostValue(n) {
    if (n.k === 'fnref') return constant(n.fn);
    const e = expression(n);
    if (n.k === 'str' || n.t.kind === 'string') return e;
    return n.t.kind === 'cstr' || isCharArray(n.t) ? combine([e], asText) : e;
  }
  const hostType = t => (isCharArray(t) ? T.cstr : t);

  // ---------- places: something that can be read and written ----------
  // {o, k}: expressions for the container and the key. Variables are places too: container = frame or globals.
  function placeOf(n) {
    if (n.k === 'id') {
      const { v } = n;
      if (v.ref) return { ref: f => f[v.slot] };
      return v.where === 'l' ? { local: v.slot } : { global: v.slot };
    }
    if (n.k === 'member') return { o: expression(n.obj), k: constant(n.prop), check: null };
    if (n.k === 'index') {
      const base = expression(n.a), i = expression(n.i);
      if (n.a.t.kind === 'string') return { string: n.a, i, node: n };
      if (n.a.t.kind === 'cstr') {
        return { o: combine([base], v => writableText(v, n)), k: i, check: (o, k) => { pointerRange(o, k, n); }, pointer: true };
      }
      return { o: base, k: i, check: (o, k) => { if (k < 0 || k >= o.length) throw outside(n, k, o.length); } };
    }
    throw errAt(n, 'Only variables can be changed');
  }
  const outside = (n, i, length) => {
    let base = n.a;
    while (base.k === 'index') base = base.a;
    return errAt(n, `Index ${i} is outside the array "${base.name || base.prop || 'text'}" (valid: 0 to ${length - 1})`);
  };
  function writableText(v, n) {
    if (v instanceof CharPtr) return v;
    if (Array.isArray(v)) return new CharPtr(v, 0);
    throw errAt(n, 'This text is not a char array, so nothing can be written into it');
  }
  function pointerRange(ptr, i, n) {
    const at = ptr.offset + i;
    if (at < 0 || at >= ptr.array.length) throw outside(n, i, ptr.array.length - ptr.offset);
  }
  // A reference to a place, for int &x parameters and library functions that fill a variable: {o: container, k: key}
  function reference(n) {
    const at = placeOf(n);
    if (at.ref) return plain(at.ref);
    if (at.local !== undefined) return plain(f => ({ o: f, k: at.local }));
    if (at.global !== undefined) return plain(() => ({ o: g, k: at.global }));
    if (at.string) {
      const target = reference(at.string);
      return combine([target, at.i], (r, i) => stringPlace(r, i));
    }
    return combine([at.o, at.k], (o, k) => {
      at.check?.(o, k);
      return at.pointer ? { o: o.array, k: o.offset + k } : { o, k };
    });
  }
  // one letter of a String, as something with a readable and writable element
  const stringPlace = (r, i) => ({
    o: { get letter() { return charAt(r.o[r.k], i); }, set letter(v) { const s = r.o[r.k]; if (i >= 0 && i < s.length) r.o[r.k] = s.slice(0, i) + String.fromCharCode(v & 255) + s.slice(i + 1); } },
    k: 'letter'
  });

  // place = value(e)
  function store(n, e) {
    const at = placeOf(n);
    if (at.local !== undefined) {
      const slot = at.local, { s } = e;
      const gen = e.g === null ? null : function* (f) { return (f[slot] = yield* e.g(f)); };
      return { s: s === null ? null : f => (f[slot] = s(f)), g: gen };
    }
    if (at.global !== undefined) return combine([e], v => (g[at.global] = v));
    if (at.ref || at.string) return combine([e, reference(n)], (v, r) => (r.o[r.k] = v));
    if (at.pointer) return combine([e, at.o, at.k], (v, o, k) => { at.check(o, k); return (o.array[o.offset + k] = v); });
    if (at.check === null) return combine([e, at.o], (v, o) => (o[n.prop] = v));
    return combine([e, at.o, at.k], (v, o, k) => { if (k < 0 || k >= o.length) at.check(o, k); return (o[k] = v); });
  }
  // place = change(place, value(e)); gives the new value, or the old one for x++
  function update(n, e, change, old = false) {
    const at = placeOf(n);
    if (at.local !== undefined || at.global !== undefined) {
      const slot = at.local ?? at.global, local = at.local !== undefined;
      if (e === null) {
        if (local) return plain(old ? f => { const v = f[slot]; f[slot] = change(v); return v; } : f => (f[slot] = change(f[slot])));
        return plain(old ? () => { const v = g[slot]; g[slot] = change(v); return v; } : () => (g[slot] = change(g[slot])));
      }
      const { s } = e, own = local ? null : g;
      return {
        s: s === null ? null : local ? f => { const v = s(f); return (f[slot] = change(f[slot], v)); } : f => { const v = s(f); return (g[slot] = change(g[slot], v)); },
        g: e.g === null ? null : function* (f) { const v = yield* e.g(f), o = own || f; return (o[slot] = change(o[slot], v)); }
      };
    }
    const r = reference(n);
    if (e === null) return combine([r], ({ o, k }) => { const v = o[k], next = change(v); o[k] = next; return old ? v : next; });
    return combine([e, r], (v, { o, k }) => (o[k] = change(o[k], v)));
  }

  // ---------- expressions ----------
  function expression(n) {
    if (n.c !== undefined && n.k !== 'assign') return constant(n.c);
    switch (n.k) {
      case 'num': case 'char': return constant(n.c ?? n.v);
      case 'str': return constant(n.v);
      case 'group': return expression(n.e);
      case 'id': return variable(n);
      case 'fnref': return constant(n.fn);
      case 'bin': return binary(n);
      case 'operator': return combine([hostValue(n.a), hostValue(n.b)], (a, b) => (typeof a === 'object' ? a[n.op](b) : b[n.op](a)));
      case 'log': {
        const a = truth(n.a), b = truth(n.b), and = n.op === '&&';
        return asNumber(logic(a, b, and));
      }
      case 'un': return unary(n);
      case 'cond': return choice(n);
      case 'assign': return assignment(n);
      case 'pre': case 'post': return step(n);
      case 'index': return element(n);
      case 'libindex': {
        const { get } = n.a.t.spec.index;
        return combine([expression(n.a), expression(n.i)], (o, i) => conv(o[get]([i], { types: [n.i.t], machine: M, set() {} }), n.t));
      }
      case 'member': {
        const e = expression(n.obj), { prop, t } = n;
        if (n.fromLibrary && t.kind !== 'struct' && t.kind !== 'array' && t.kind !== 'class') return combine([e], o => conv(o[prop], t));
        return combine([e], o => o[prop]);
      }
      case 'cast': return cast(n);
      case 'compound': return n.plan ? filled(n.type, n.plan, n.type.name) : create(n, '');
      case 'new': return create(n, '');
      case 'byref': return expression(n.a);
      case 'sizeof': return mapped(expression(n.e), v => v.length * n.runtimeElement);
      case 'comma': return combine([expression(n.a), expression(n.b)], (a, b) => b);
      case 'call': return call(n);
    }
    throw errAt(n, 'Unsupported expression');
  }
  function variable(n) {
    const { v } = n, { slot } = v;
    if (v.serial) return constant(1); // while (!Serial) waits for nothing here
    if (v.ref) return plain(f => { const r = f[slot]; return r.o[r.k]; });
    return plain(v.where === 'l' ? f => f[slot] : () => g[slot]);
  }
  const asNumber = e => mapped(e, v => (v ? 1 : 0));
  function logic(a, b, and) {
    let s = null, gen = null;
    if (a.s !== null && b.s !== null) s = and ? f => a.s(f) && b.s(f) : f => a.s(f) || b.s(f);
    if (a.g !== null || b.g !== null) {
      gen = function* (f) {
        const v = yield* run(a, f);
        return (and ? !v : v) ? v : yield* run(b, f);
      };
    }
    return { s, g: gen };
  }
  // An expression as a condition: gives a JS boolean
  function truth(n) {
    if (n.c !== undefined) return constant(!!n.c || Number.isNaN(n.c));
    if (n.k === 'bin' && n.t.kind === 'bool') return comparison(n);
    if (n.k === 'log') return logic(truth(n.a), truth(n.b), n.op === '&&');
    if (n.k === 'un' && n.op === '!') return mapped(truth(n.a), v => !v);
    if (n.k === 'group') return truth(n.e);
    const e = expression(n);
    if (isNumber(n.t)) return e.g === null ? plain(f => e.s(f) !== 0) : mapped(e, v => v !== 0);
    if (n.t.kind === 'string') return mapped(e, v => v.length > 0);
    if (n.t.kind === 'class') return mapped(e, v => (typeof v?.isReady === 'function' ? !!v.isReady() : !!v));
    return mapped(e, v => v !== null && v !== '');
  }
  function comparison(n) {
    const { op } = n;
    if (n.how === 'null') {
      const text = expression(n.a.t.kind === 'cstr' || isCharArray(n.a.t) ? n.a : n.b);
      return mapped(text, v => (v === null) === (op === '=='));
    }
    if (n.how === 'text') {
      const parts = [textOfNode(n.a), textOfNode(n.b)];
      return combine(parts, { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b }[op]);
    }
    const a = converted(expression(n.a), n.a.t, n.ct), b = converted(expression(n.b), n.b.t, n.ct);
    const x = a.s, y = b.s, c = b.c;
    if (a.g === null && b.g === null) {
      if (c !== undefined) {
        switch (op) {
          case '==': return plain(f => x(f) === c);
          case '!=': return plain(f => x(f) !== c);
          case '<': return plain(f => x(f) < c);
          case '>': return plain(f => x(f) > c);
          case '<=': return plain(f => x(f) <= c);
          case '>=': return plain(f => x(f) >= c);
        }
      }
      switch (op) {
        case '==': return plain(f => x(f) === y(f));
        case '!=': return plain(f => x(f) !== y(f));
        case '<': return plain(f => x(f) < y(f));
        case '>': return plain(f => x(f) > y(f));
        case '<=': return plain(f => x(f) <= y(f));
        case '>=': return plain(f => x(f) >= y(f));
      }
    }
    return combine([a, b], { '==': (p1, q) => p1 === q, '!=': (p1, q) => p1 !== q, '<': (p1, q) => p1 < q, '>': (p1, q) => p1 > q, '<=': (p1, q) => p1 <= q, '>=': (p1, q) => p1 >= q }[op]);
  }
  function binary(n) {
    if (n.t.kind === 'bool') return asNumber(comparison(n));
    if (n.how === 'join') return combine([textOfNode(n.a), textOfNode(n.b)], (a, b) => a + b);
    if (n.how === 'move') return combine([expression(n.a), expression(n.b)], n.op === '-' ? (v, by) => movePointer(v, -by) : movePointer);
    if (n.how === 'distance') return combine([expression(n.a), expression(n.b)], pointerDistance);
    const a = converted(expression(n.a), n.a.t, n.ct);
    const b = n.op === '<<' || n.op === '>>' ? expression(n.b) : converted(expression(n.b), n.b.t, n.ct);
    const { ct, op } = n;
    if (a.g === null && b.g === null) {
      const x = a.s, y = b.s;
      // the calculations nearly every loop has, without a second function call
      if (ct.bits === 32 && ct.kind === 'int') {
        if (op === '+') return plain(ct.signed ? f => (x(f) + y(f)) | 0 : f => (x(f) + y(f)) >>> 0);
        if (op === '-') return plain(ct.signed ? f => (x(f) - y(f)) | 0 : f => (x(f) - y(f)) >>> 0);
      }
      if (ct.bits === 64 && ct.kind === 'float') {
        if (op === '+') return plain(f => x(f) + y(f));
        if (op === '-') return plain(f => x(f) - y(f));
        if (op === '*') return plain(f => x(f) * y(f));
      }
    }
    return combine([a, b], arithmetic(op, ct, n, warn));
  }
  function unary(n) {
    if (n.op === '!') return asNumber(truth(n));
    const e = converted(expression(n.a), n.a.t, n.t);
    if (n.op === '+') return e;
    const to = converter(n.t);
    return mapped(e, n.op === '~' ? v => to(~v) : n.t.kind === 'float' ? v => -v : v => to(-v) + 0);
  }
  function choice(n) {
    const c = truth(n.c0);
    const branch = x => (n.t.kind === 'string' ? textOfNode(x) : n.t.kind === 'cstr' && (x.isNull || x.c === 0) ? constantNull : converted(expression(x), x.t, n.t));
    const a = branch(n.a), b = branch(n.b);
    return {
      s: c.s !== null && a.s !== null && b.s !== null ? f => (c.s(f) ? a.s(f) : b.s(f)) : null,
      g: c.g === null && a.g === null && b.g === null ? null : function* (f) { return (yield* run(c, f)) ? yield* run(a, f) : yield* run(b, f); }
    };
  }
  function assignment(n) {
    const { target, t } = n;
    if (n.op === '=') {
      if (target.k === 'libindex') {
        const { set } = target.a.t.spec.index;
        return combine([stored(n.value, t), expression(target.a), expression(target.i)], (v, o, i) => { o[set]([i, v], { types: [target.i.t, t], machine: M, set() {} }); return v; });
      }
      if (t.kind === 'struct') return combine([expression(n.value), expression(target)], (v, o) => { copyInto(o, v, t); return o; });
      return store(target, stored(n.value, t));
    }
    if (t.kind === 'string') return update(target, textOfNode(n.value), (s, v) => s + v);
    if (t.kind === 'cstr') return update(target, expression(n.value), n.op === '+=' ? movePointer : (v, by) => movePointer(v, -by));
    const op = n.op.slice(0, -1), shift = op === '<<' || op === '>>';
    const e = shift ? expression(n.value) : converted(expression(n.value), n.value.t, n.ct);
    const calculate = arithmetic(op, n.ct, n, warn);
    const up = needsConversion(t, n.ct) ? converter(n.ct) : null, down = needsConversion(n.ct, t) ? converterFrom(n.ct, t) : null;
    const change = up === null && down === null ? calculate : (cur, v) => {
      const result = calculate(up === null ? cur : up(cur), v);
      return down === null ? result : down(result);
    };
    return target.k === 'libindex' ? updateElement(target, e, change) : update(target, e, change);
  }
  // EEPROM[i] += 5 and EEPROM[i]++: read through the library, calculate, write through the library
  function updateElement(target, e, change, old = false) {
    const { get, set } = target.a.t.spec.index, { t } = target;
    return combine([e || constant(0), expression(target.a), expression(target.i)], (v, o, i) => {
      const ctx = { types: [target.i.t, t], machine: M, set() {} };
      const before = conv(o[get]([i], ctx), t), result = change(before, v);
      o[set]([i, result], ctx);
      return old ? before : result;
    });
  }
  function step(n) {
    const { t } = n, by = n.op === '++' ? 1 : -1;
    if (t.kind === 'cstr') return update(n.a, null, v => movePointer(v, by), n.k === 'post');
    let change;
    if (t.kind === 'int' && t.bits === 32) change = t.signed ? v => (v + by) | 0 : v => (v + by) >>> 0;
    else if (t.kind === 'int' && t.bits === 16 && t.signed) { const add = arithmetic('+', t, n, warn); change = v => add(v, by); }
    else { const to = converter(t); change = v => to(v + by); }
    return n.a.k === 'libindex' ? updateElement(n.a, null, change, n.k === 'post') : update(n.a, null, change, n.k === 'post');
  }
  function element(n) {
    const base = expression(n.a), i = expression(n.i);
    if (n.a.t.kind === 'string') return combine([base, i], charAt);
    if (n.a.t.kind === 'cstr') {
      return combine([base, i], (v, k) => {
        if (v instanceof CharPtr) pointerRange(v, k, n);
        else if (Array.isArray(v) && (k < 0 || k >= v.length)) throw outside(n, k, v.length);
        return charAt(v, k);
      });
    }
    if (base.g === null && i.g === null) {
      const a = base.s, x = i.s;
      return plain(f => {
        const array = a(f), k = x(f);
        if (k < 0 || k >= array.length) throw outside(n, k, array.length);
        return array[k];
      });
    }
    return combine([base, i], (array, k) => {
      if (k < 0 || k >= array.length) throw outside(n, k, array.length);
      return array[k];
    });
  }
  function cast(n) {
    const args = n.args || [n.a], to = n.type, from = args[0].t;
    if (to.kind === 'string') {
      if (args.length === 1) return textOfNode(args[0]);
      return combine([hostValue(args[0]), expression(args[1])], (v, arg) => fmtString(v, from, arg));
    }
    if (to.kind === 'cstr') return args[0].c === 0 ? constantNull : expression(args[0]);
    if (!isNumber(to)) return expression(args[0]);
    if (from.kind === 'class') return asNumber(truth(args[0]));
    return converted(expression(args[0]), from, to);
  }

  // ---------- library objects ----------
  // ctx.set(i, value) puts a value into the variable that was passed as argument i
  function setter(refs) {
    return (i, v) => {
      const r = refs[i];
      if (r) assignReference(r.ref, r.t, v);
    };
  }
  function assignReference(r, t, v) {
    const current = r.o[r.k];
    if (isNumber(t) || t.kind === 'string') r.o[r.k] = conv(v, t);
    else if (isCharArray(t) && typeof v === 'string') writeText(current, v, { name: 'text' }, { size: current.length });
    else if (t.kind === 'array') for (let i = 0; i < Math.min(current.length, v.length); i++) current[i] = v[i];
    else if (t.kind === 'struct') copyInto(current, v, t);
    else r.o[r.k] = v;
  }
  function create(n, name) {
    const args = n.args.map(hostValue), types = n.args.map(a => hostType(a.t)), cls = n.type.name;
    const ctx = { types, machine: M, set() {} };
    return combine(args, (...values) => libs.createObject(h, cls, name, values, ctx));
  }
  function objectCall(n) {
    const object = expression(n.object), { method, t } = n, types = n.args.map(a => hostType(a.t));
    const args = n.args.map(hostValue);
    const outs = n.args.map((a, i) => (a.k === 'byref' && a.out ? { i, ref: reference(a.a), t: a.t } : null)).filter(Boolean);
    const still = { types, machine: M, set() {} };
    const result = t.kind === 'void' ? () => undefined : t.kind === 'class' ? v => v : v => conv(v ?? 0, t);
    return {
      s: null,
      g: function* (f) {
        const o = object.g === null ? object.s(f) : yield* object.g(f), values = [];
        for (const e of args) values.push(e.g === null ? e.s(f) : yield* e.g(f));
        let ctx = still;
        if (outs.length) {
          const refs = {};
          for (const out of outs) refs[out.i] = { ref: yield* run(out.ref, f), t: out.t };
          ctx = { types, machine: M, set: setter(refs) };
        }
        const line = h.line;
        let v = o[method](values, ctx);
        if (isGenerator(v)) v = yield* v;
        h.line = line; // a handler of the sketch may have run in between
        return result(v);
      }
    };
  }

  // ---------- calls ----------
  function call(n) {
    switch (n.kind) {
      case 'user': return userCall(n);
      case 'builtin': return builtinCall(n);
      case 'object': return objectCall(n);
      case 'serial': return serialCall(n);
      case 'string': return stringCall(n);
    }
    throw errAt(n, 'Unsupported expression');
  }
  function builtinCall(n) {
    const { b, t } = n, args = n.args.map(a => (a.k === 'fnref' ? constant(a.fn) : expression(a)));
    if (b.wait) {
      const gen = function* (f) {
        const values = [];
        for (const e of args) values.push(e.g === null ? e.s(f) : yield* e.g(f));
        if (M.inIsr) warn('isr-delay', 'delay() inside an interrupt function does not work on the real board: only set a variable there and do the work in loop().', {});
        const until = h.clock + b.wait(values);
        while (h.clock < until) {
          h.clock = Math.max(h.clock, Math.min(until, h.deadline));
          if (h.clock >= h.deadline) yield;
          if (h.pendingIsr.length) yield* interrupts();
        }
      };
      return { s: null, g: gen };
    }
    const result = t.kind === 'void' ? () => undefined : v => (typeof v === 'number' ? toResult(v) : typeof v === 'boolean' ? Number(v) : v);
    const toResult = isNumber(t) ? converter(t) : v => v;
    if (b.gen) {
      return {
        s: null,
        g: function* (f) {
          const values = [];
          for (const e of args) values.push(e.g === null ? e.s(f) : yield* e.g(f));
          const v = b.run(h, values, M, n);
          return result(isGenerator(v) ? yield* v : v);
        }
      };
    }
    if (args.every(e => e.g === null)) {
      const [x, y] = args.map(e => e.s);
      if (args.length === 0) { const none = []; return plain(() => result(b.run(h, none, M, n))); }
      if (args.length === 1) return plain(f => result(b.run(h, [x(f)], M, n)));
      if (args.length === 2) return plain(f => result(b.run(h, [x(f), y(f)], M, n)));
    }
    return combine(args, (...values) => result(b.run(h, values, M, n)));
  }
  function stringCall(n) {
    const { spec, t } = n;
    const args = n.args.map(a => (spec.concat ? textOfNode(a) : expression(a)));
    if (!spec.change) {
      return combine([textOfNode(n.object), ...args], (text, ...values) => {
        const v = spec.run(text, values, M, n);
        return t.kind === 'string' || t.kind === 'cstr' ? v : conv(v ?? 0, t);
      });
    }
    return combine([reference(n.object), ...args], (r, ...values) => {
      const v = spec.run(r.o[r.k], values, M, n);
      if (!Array.isArray(v)) { r.o[r.k] = v; return undefined; }
      r.o[r.k] = v[0];
      return v[1];
    });
  }
  function serialCall(n) {
    const { port, t } = n;
    let { method } = n, args = n.args.map(hostValue), types = n.args.map(a => hostType(a.t));
    if (method === 'readBytes' || method === 'readBytesUntil') return readBytes(n);
    if (method === 'write' && (n.args.length === 2 || !isNumber(n.args[0].t))) {
      // write(text) and write(buffer, length) send several bytes
      const e = expression(n.args[0]);
      args = n.args.length === 1 ? args : [combine([e, expression(n.args[1])], (v, count) => bytesOf(v, count))];
      types = [T.cstr];
      method = 'print';
    }
    const result = t.kind === 'void' ? () => undefined : v => conv(v ?? 0, t);
    const send = (...values) => h.serial(method, values, types, M, port);
    if (SERIAL_INSTANT.has(method)) return combine(args, (...values) => result(send(...values)));
    return {
      s: null,
      g: function* (f) {
        const values = [];
        for (const e of args) values.push(yield* run(e, f));
        const v = send(...values);
        return result(isGenerator(v) ? yield* v : v);
      }
    };
  }
  function bytesOf(v, count) {
    if (typeof v === 'string') return v.slice(0, count);
    const { array, offset } = v instanceof CharPtr ? v : { array: v, offset: 0 };
    return array.slice(offset, offset + count).map(x => String.fromCharCode(x & 255)).join('');
  }
  // Serial.readBytes(buffer, length) and readBytesUntil(end, buffer, length): stop after the timeout, like the Stream class
  function readBytes(n) {
    const until = n.method === 'readBytesUntil';
    const args = n.args.map(a => expression(a.k === 'byref' ? a.a : a)), types = [];
    return {
      s: null,
      g: function* (f) {
        const values = [];
        for (const e of args) values.push(yield* run(e, f));
        const [end, buffer, length] = until ? values : [null, ...values];
        const { array, offset } = buffer instanceof CharPtr ? buffer : { array: buffer, offset: 0 };
        const timeout = (h.rx?.timeout ?? 1000) * 1000;
        let count = 0, waitUntil = h.clock + timeout;
        while (count < length && h.clock < waitUntil) {
          if (Number(h.serial('available', [], types, M, n.port)) > 0) {
            const byte = h.serial('read', [], types, M, n.port);
            if (until && byte === (end & 255)) break;
            if (offset + count >= array.length) throw outside({ ...n, a: n.args[until ? 1 : 0] }, count, array.length - offset);
            array[offset + count++] = isCharArray(n.args[until ? 1 : 0].t) || n.args[until ? 1 : 0].t.kind === 'cstr' ? (byte << 24) >> 24 : byte;
            waitUntil = h.clock + timeout;
          } else {
            h.clock = Math.max(h.clock + 1, Math.min(waitUntil, h.deadline));
            if (h.clock >= h.deadline) yield;
          }
        }
        return count;
      }
    };
  }

  // ---------- functions of the sketch ----------
  const linked = new Map();
  // {ready, sync: body without pauses or null, call: generator}
  function functionOf(fn) {
    let code = linked.get(fn);
    if (code) return code;
    code = { ready: false, sync: null, call: null };
    linked.set(fn, code); // a function that calls itself finds this unfinished entry and uses the generator
    const none = fn.type.kind === 'void' ? undefined : zeroOf(fn.type);
    const outer = currentFunction;
    currentFunction = fn; // `return` needs to know which function it belongs to
    const body = statement(fn.body);
    currentFunction = outer;
    code.call = function* (f) {
      if (++M.depth > MAX_DEPTH) throw errAt(fn, `Too many nested calls of ${fn.name.trim()}() (endless recursion?)`);
      const r = body.s !== null && (body.g === null || h.lineStop === null) ? body.s(f) : yield* body.g(f);
      M.depth--;
      return r === RETURN ? returned : none;
    };
    if (body.s !== null) code.sync = f => (body.s(f) === RETURN ? returned : none);
    code.ready = true;
    return code;
  }
  function parameter(prm, a) {
    if (!a) return prm.init ? stored(prm.init, prm.t) : constant(0);
    if (a.k === 'byref') a = a.a;
    if (prm.byReference) return reference(a);
    if (prm.t.kind === 'array') return expression(a);
    if (prm.t.kind === 'struct' && prm.ref) return expression(a);
    return stored(a, prm.t);
  }
  function userCall(n) {
    const { fn } = n, code = functionOf(fn);
    const args = fn.params.map((prm, i) => parameter(prm, n.args[i])), slots = fn.params.map(prm => prm.v.slot);
    const count = args.length, size = fn.slots;
    let s = null;
    if (code.ready && code.sync !== null && args.every(e => e.s !== null)) {
      const { sync } = code;
      s = f => {
        const frame = new Array(size).fill(0);
        for (let i = 0; i < count; i++) frame[slots[i]] = args[i].s(f);
        const line = h.line, v = sync(frame);
        h.line = line;
        return v;
      };
    }
    return {
      s,
      g: function* (f) {
        const frame = new Array(size).fill(0);
        for (let i = 0; i < count; i++) { const e = args[i]; frame[slots[i]] = e.g === null ? e.s(f) : yield* e.g(f); }
        const line = h.line, v = yield* code.call(frame);
        h.line = line;
        return v;
      }
    };
  }
  function* callFn(fn, values = []) {
    const frame = new Array(fn.slots).fill(0);
    fn.params.forEach((prm, i) => { frame[prm.v.slot] = conv(values[i] ?? 0, prm.t); });
    const line = h.line, v = yield* functionOf(fn).call(frame);
    h.line = line;
    return v;
  }
  function* interrupts() {
    if (M.inIsr || h.interruptsEnabled === false) return;
    M.inIsr = true;
    try {
      while (h.pendingIsr.length) yield* callFn(h.pendingIsr.shift());
    } finally {
      M.inIsr = false;
    }
  }

  // ---------- statements ----------
  // Code object: {line, s, g} as for expressions; line 0 = no line of its own (a block)
  function reached(line) { // true when the host wants to stop before this line
    if (h.line === line) return false;
    h.line = line;
    return h.lineStop !== null && h.lineStop(line) === true;
  }
  // Runs one statement with everything that happens between statements: interrupts, line stops, the deadline
  function* one(c, f) {
    if (h.pendingIsr.length) yield* interrupts();
    if (c.line !== 0 && reached(c.line)) yield;
    if (c.s !== null && (c.g === null || h.lineStop === null)) {
      const r = c.s(f);
      if (h.clock >= h.deadline) yield;
      return r;
    }
    return yield* c.g(f);
  }
  // A statement that runs one expression and costs STMT_US
  function simple(line, e, finish) {
    const { s } = e;
    return {
      line,
      s: s === null ? null : finish ? f => { h.line = line; finish(f, s(f)); h.clock += STMT_US; } : f => { h.line = line; s(f); h.clock += STMT_US; },
      g: e.g === null ? null : function* (f) {
        const v = yield* e.g(f);
        if (finish) finish(f, v);
        if ((h.clock += STMT_US) >= h.deadline) yield;
      }
    };
  }

  function statement(s) {
    switch (s.k) {
      case 'block': return sequence(s.body.map(statement));
      case 'group': return sequence(s.body.map(statement));
      case 'struct': case 'enum': case 'empty': return { line: 0, s: () => undefined, g: null };
      case 'expr': return simple(s.line, expression(s.e));
      case 'decl': return s.items.length === 1 ? declaration(s.items[0], s.line) : sequence(s.items.map(d => declaration(d, d.line)));
      case 'if': return ifStatement(s);
      case 'while': return whileLoop(s);
      case 'dowhile': return doLoop(s);
      case 'for': return forLoop(s);
      case 'range': return rangeLoop(s);
      case 'switch': return switchStatement(s);
      case 'brk': return { line: s.line, s: () => BREAK, g: null };
      case 'cont': return { line: s.line, s: () => CONTINUE, g: null };
      case 'ret': return returnStatement(s);
    }
    throw errAt(s, 'Unsupported expression');
  }
  function sequence(list) {
    const n = list.length;
    let s = null;
    if (list.every(c => c.s !== null)) {
      const steps = list.map(c => c.s);
      s = n === 0 ? () => undefined : n === 1 ? steps[0] : f => {
        for (let i = 0; i < n; i++) {
          const r = steps[i](f);
          if (r !== undefined) return r;
        }
        return undefined;
      };
    }
    return {
      line: 0, s,
      g: n === 0 ? null : function* (f) {
        for (let i = 0; i < n; i++) {
          const c = list[i];
          // the same as one(), written out because this is the busiest place of the interpreter
          if (h.pendingIsr.length) yield* interrupts();
          if (h.lineStop !== null && c.line !== 0 && reached(c.line)) yield;
          let r;
          if (c.s !== null && (c.g === null || h.lineStop === null)) {
            r = c.s(f);
            if (h.clock >= h.deadline) yield;
          } else {
            if (c.line !== 0) h.line = c.line;
            r = yield* c.g(f);
          }
          if (r !== undefined) return r;
        }
        return undefined;
      }
    };
  }

  function declaration(d, line) {
    const { v, t } = d, { slot } = v, isStatic = v.where === 's', container = v.where === 'l' ? null : g;
    if (isStatic) g[slot] = undefined; // "not initialised yet"
    const e = initial(d);
    const finish = container === null ? (f, value) => { f[slot] = value; } : (f, value) => { g[slot] = value; };
    if (!isStatic) return simple(line, e, finish);
    const once = simple(line, e, finish), skip = () => { h.line = line; h.clock += STMT_US; };
    return {
      line,
      s: once.s === null ? null : f => (g[slot] === undefined ? once.s(f) : skip()),
      g: once.g === null ? null : function* (f) { if (g[slot] === undefined) yield* once.g(f); else skip(); }
    };
  }
  function initial(d) {
    const { t, name } = d;
    if (d.refTo) return reference(d.refTo);
    if (d.ref) return expression(d.init);
    if (d.args) return create({ ...d, type: d.type }, name);
    if (d.runtimeSize) {
      return combine([expression(d.runtimeSize)], count => {
        if (count <= 0 || count > 10000) throw errAt(d, `The array size must be between 1 and 10000, not ${count}`);
        return Array.from({ length: count }, (_, i) => zeroOf(t.elem, `${name}[${i}]`));
      });
    }
    if (d.plan) return filled(t, d.plan, name);
    if (d.init) {
      let source = d.init;
      while (source.k === 'group') source = source.e;
      // LedControl m = LedControl(…): the object gets the name "m", messages use it
      return t.kind === 'class' && source.k === 'new' ? create(source, name) : stored(d.init, t);
    }
    const make = maker(t, name);
    return plain(() => make());
  }
  // {1, 2, {3}}: a zero value whose places are then filled one after another
  function filled(t, plan, name) {
    if (plan.length === 1 && plan[0].path.length === 0) { // int x{5}; char s[] = "abc";
      const { text } = plan[0];
      if (text === undefined) return stored(plan[0].e, plan[0].t);
      const letters = codesOf(text);
      return plain(() => { const array = new Array(t.n).fill(0); for (let i = 0; i < letters.length; i++) array[i] = letters[i]; return array; });
    }
    const make = maker(t, name);
    const parts = plan.map(leaf => (leaf.text !== undefined ? constant(leaf.text) : stored(leaf.e, leaf.t)));
    const put = (value, i, v) => {
      if (plan[i].text !== undefined) { place(value, plan[i].path, v, null); return; }
      const { path } = plan[i];
      let o = value;
      for (let k = 0; k < path.length - 1; k++) o = o[path[k]];
      o[path[path.length - 1]] = v;
    };
    return {
      s: parts.some(e => e.s === null) ? null : f => {
        const value = make();
        for (let i = 0; i < parts.length; i++) put(value, i, parts[i].s(f));
        return value;
      },
      g: parts.every(e => e.g === null) ? null : function* (f) {
        const value = make();
        for (let i = 0; i < parts.length; i++) put(value, i, yield* run(parts[i], f));
        return value;
      }
    };
  }

  function returnStatement(s) {
    const { line } = s;
    if (!s.e) return { line, s: () => { h.line = line; returned = undefined; return RETURN; }, g: null };
    const fn = currentFunction, e = fn.type.kind === 'void' ? expression(s.e) : stored(s.e, fn.type);
    return {
      line,
      s: e.s === null ? null : f => { h.line = line; returned = e.s(f); return RETURN; },
      g: e.g === null ? null : function* (f) { const v = yield* e.g(f); returned = v; return RETURN; }
    };
  }
  function ifStatement(s) {
    const { line } = s, c = truth(s.c), a = statement(s.a), b = s.b ? statement(s.b) : null;
    return {
      line,
      s: c.s === null || a.s === null || (b !== null && b.s === null) ? null : f => {
        h.line = line;
        const yes = c.s(f);
        h.clock += STMT_US;
        return yes ? a.s(f) : b !== null ? b.s(f) : undefined;
      },
      g: function* (f) {
        const yes = c.g === null ? c.s(f) : yield* c.g(f);
        if ((h.clock += STMT_US) >= h.deadline) yield;
        const branch = yes ? a : b;
        if (branch === null) return undefined;
        if (h.lineStop === null && h.pendingIsr.length === 0) {
          if (branch.s === null) { if (branch.line !== 0) h.line = branch.line; return yield* branch.g(f); }
          const r = branch.s(f);
          if (h.clock >= h.deadline) yield;
          return r;
        }
        return yield* one(branch, f);
      }
    };
  }
  // The body of a loop, one round. Same shortcut as in ifStatement().
  const quick = body => body.s !== null && h.lineStop === null && h.pendingIsr.length === 0;
  function whileLoop(s) {
    const { line } = s, c = truth(s.c), body = statement(s.body);
    return {
      line, s: null,
      g: function* (f) {
        for (;;) {
          if (reached(line)) yield;
          const yes = c.g === null ? c.s(f) : yield* c.g(f);
          if ((h.clock += STMT_US) >= h.deadline) yield;
          if (!yes) return undefined;
          let r;
          if (quick(body)) { r = body.s(f); if (h.clock >= h.deadline) yield; } else r = yield* one(body, f);
          if (r === BREAK) return undefined;
          if (r === RETURN) return r;
        }
      }
    };
  }
  function doLoop(s) {
    const { testLine } = s, c = truth(s.c), body = statement(s.body);
    return {
      line: s.line, s: null,
      g: function* (f) {
        for (;;) {
          const r = yield* one(body, f);
          if (r === BREAK) return undefined;
          if (r === RETURN) return r;
          if (reached(testLine)) yield;
          const yes = c.g === null ? c.s(f) : yield* c.g(f);
          if ((h.clock += STMT_US) >= h.deadline) yield;
          if (!yes) return undefined;
        }
      }
    };
  }
  function forLoop(s) {
    const { line } = s, init = s.init ? statement(s.init) : null, c = s.c ? truth(s.c) : null;
    const next = s.step ? expression(s.step) : null, body = statement(s.body);
    return {
      line, s: null,
      g: function* (f) {
        if (init !== null) yield* one(init, f);
        for (;;) {
          if (reached(line)) yield;
          if (c !== null && !(c.g === null ? c.s(f) : yield* c.g(f))) return undefined;
          if ((h.clock += STMT_US) >= h.deadline) yield;
          let r;
          if (quick(body)) { r = body.s(f); if (h.clock >= h.deadline) yield; } else r = yield* one(body, f);
          if (r === BREAK) return undefined;
          if (r === RETURN) return r;
          if (next !== null) { if (next.g === null) next.s(f); else yield* next.g(f); }
        }
      }
    };
  }
  function rangeLoop(s) { // for (int x : list)
    const { line, v, elem } = s, list = expression(s.e), body = statement(s.body), { slot } = v;
    const to = isNumber(v.t) && needsConversion(elem, v.t) ? converter(v.t) : null;
    return {
      line, s: null,
      g: function* (f) {
        const source = yield* run(list, f);
        const array = typeof source === 'string' ? codesOf(source) : source;
        for (let i = 0; i < array.length; i++) {
          if (reached(line)) yield;
          f[slot] = v.ref ? { o: array, k: i } : to !== null ? to(array[i]) : s.byValue ? copy(array[i], elem) : array[i];
          if ((h.clock += STMT_US) >= h.deadline) yield;
          const r = yield* one(body, f);
          if (r === BREAK) return undefined;
          if (r === RETURN) return r;
        }
        return undefined;
      }
    };
  }
  function switchStatement(s) {
    const { line } = s, e = expression(s.e);
    // every case label is a jump into one list of statements
    const list = [], start = new Map();
    let fallback = -1;
    for (const c of s.cases) {
      if (c.test) start.set(c.test.c, list.length);
      else fallback = list.length;
      list.push(...c.body.map(statement));
    }
    const target = v => start.get(v) ?? fallback;
    const all = list.every(c => c.s !== null);
    return {
      line,
      s: e.s === null || !all ? null : f => {
        h.line = line;
        const from = target(e.s(f));
        h.clock += STMT_US;
        if (from < 0) return undefined;
        for (let i = from; i < list.length; i++) {
          const r = list[i].s(f);
          if (r === BREAK) return undefined;
          if (r !== undefined) return r;
        }
        return undefined;
      },
      g: function* (f) {
        const from = target(yield* run(e, f));
        if ((h.clock += STMT_US) >= h.deadline) yield;
        if (from < 0) return undefined;
        for (let i = from; i < list.length; i++) {
          const r = yield* one(list[i], f);
          if (r === BREAK) return undefined;
          if (r !== undefined) return r;
        }
        return undefined;
      }
    };
  }

  // ---------- the whole program ----------
  const globals = p.items.map(statement);
  const setup = functionOf(p.funcs.get('setup')), loop = functionOf(p.funcs.get('loop'));
  const setupSlots = p.funcs.get('setup').slots, loopSlots = p.funcs.get('loop').slots;
  for (const fn of p.funcs.values()) functionOf(fn);

  function* start() {
    for (const { key, tpl, vars } of p.warnings) warn(key, tpl, vars);
    for (const v of p.libraryGlobals) g[v.slot] = libs.createObject(h, v.t.name, v.name, [], { types: [], machine: M, set() {} });
    for (const c of globals) yield* one(c, g);
    yield* setup.call(new Array(setupSlots).fill(0));
    for (;;) {
      if (h.pendingIsr.length) yield* interrupts();
      h.line = 0; // every pass of loop() starts a new line, also when it has only one statement
      if (loop.sync !== null && h.lineStop === null) loop.sync(new Array(loopSlots).fill(0));
      else yield* loop.call(new Array(loopSlots).fill(0));
      if ((h.clock += STMT_US) >= h.deadline) yield;
    }
  }
  return { start, callFn };
}
