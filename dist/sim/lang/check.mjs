// The "compiler": finds every name, works out the type of every expression and reports mistakes the way a friendly
// compiler would. The result is the tree of parser.mjs with extra fields (n.t = type, n.v = variable, n.c = value of
// a constant …) that machine.mjs turns into fast functions.
import * as LIBS from '../libs.mjs';
import { BOARDS } from '../boards.mjs';
import { parse } from './parser.mjs';
import { suggest } from './suggest.mjs';
import { arithmetic } from './arithmetic.mjs';
import { BOARD_CONSTANTS, BUILTINS, CONSTANTS, SERIAL_METHODS, STRING_METHODS } from './builtins.mjs';
import {
  CodeError, arrayOf, commonType, convertConstant, converter, isCharArray, isNumber, isText, promote, sizeOf, typesFor
} from './types.mjs';

const MAX_ARRAY = 10000;
const AVR_RAM = 2048;
const COMPARE = new Set(['==', '!=', '<', '>', '<=', '>=']);
const WHOLE_ONLY = new Set(['%', '&', '|', '^', '<<', '>>']);
const BIT_MACROS = { bitSet: 2, bitClear: 2, bitToggle: 2, bitWrite: 3 };
const PROGMEM_READS = { pgm_read_byte: 'u8', pgm_read_word: 'uint', pgm_read_dword: 'ulong', pgm_read_float: 'float', pgm_read_ptr: 'cstr' };
const TRANSPARENT = new Set(['F', 'PSTR', 'FPSTR', 'makeKeymap']); // f(x) is x here
const ONLY_ESP32 = new Set(['WiFi.h', 'WebServer.h', 'Preferences.h', 'ESP32Servo.h', 'BluetoothSerial.h']);
const CORE_HEADERS = new Set(['Arduino.h', 'Wire.h', 'SPI.h', 'EEPROM.h', 'math.h', 'string.h', 'stdlib.h', 'stdio.h', 'stdint.h', 'stdbool.h',
  'limits.h', 'ctype.h', 'avr/pgmspace.h', 'avr/io.h', 'avr/interrupt.h', 'pgmspace.h', 'Adafruit_GFX.h', 'Adafruit_Sensor.h', 'pitches.h']);

export function compile(source, { board = 'esp32', libs = LIBS } = {}) {
  const profile = BOARDS[board] || BOARDS.esp32;
  const T = typesFor(board), avr = T.int.bits === 16;
  const errAt = (n, message) => new CodeError(message, n.line, n.col);
  const warnings = [];
  const warn = (n, key, tpl, vars = {}) => warnings.push({ key: key + n.line, tpl, vars: { line: n.line, ...vars } });

  // ---------- libraries ----------
  const typeNames = {
    void: T.void, bool: T.bool, char: T.char, byte: T.u8, int8: T.i8, int: T.int, uint: T.uint, long: T.long, ulong: T.ulong,
    float: T.float, double: T.double, String: T.string, cstr: T.cstr
  };
  const types = new Map(), includes = [];
  for (const [name, spec] of Object.entries(libs.LIB_CLASSES)) types.set(name, { kind: 'class', name, spec });
  const libraryType = name => typeNames[name] || types.get(name) || T.void;
  const knownHeaders = new Set([...CORE_HEADERS, ...Object.values(libs.LIB_CLASSES).flatMap(c => c.headers || [])]);
  const libraryGlobals = { ...libs.LIB_GLOBALS };

  const program = parse(source, {
    T, types, board, includes,
    checkIncludes,
    unknownLibrary: () => includes.find(i => !knownHeaders.has(i.name))?.name
  });
  const functions = program.functions;
  const included = new Set(includes.map(i => i.name));
  function checkIncludes() {
    for (const header of includes) {
      if (avr && ONLY_ESP32.has(header.name)) throw errAt(header, `<${header.name}> works only on the ESP32, not on the ${profile.label}`);
      if (!avr && header.name === 'Servo.h') warn(header, 'servo-lib', 'The real ESP32 needs <ESP32Servo.h>: <Servo.h> is only for boards like the Uno.');
      if (knownHeaders.has(header.name)) continue;
      const guess = suggest(header.name, knownHeaders);
      if (guess) throw errAt(header, `There is no library <${header.name}>. Did you mean <${guess}>?`);
      warn(header, 'no-lib', 'The simulator does not have the library <{name}>. The parts of the sketch that need it will not work here.', { name: header.name });
    }
  }
  function needInclude(type, n, name = type.name) {
    const headers = type.spec.headers || [];
    if (!headers.length || headers.some(h => included.has(h) || included.has(h.split('/').pop()))) return;
    const header = (avr ? headers.find(h => !ONLY_ESP32.has(h)) : headers.find(h => ONLY_ESP32.has(h))) || headers[0];
    throw errAt(n, `Write #include <${header}> at the top of the sketch: it brings "${name}"`);
  }

  // ---------- constants ----------
  const constants = new Map();
  const addConstants = (table, convertType) => {
    for (const [name, entry] of Object.entries(table)) constants.set(name, { v: entry[0], t: convertType(entry[1]) });
  };
  addConstants(CONSTANTS, k => T[k]);
  addConstants(BOARD_CONSTANTS[avr ? 'avr' : 'esp32'], k => T[k]);
  addConstants(Object.fromEntries(Object.entries(profile.constants).map(([k, v]) => [k, [v, 'int']])), k => T[k]);
  addConstants(libs.LIB_CONSTANTS, k => libraryType(k));

  // ---------- names ----------
  const globalSlots = [], globalScope = new Map(), usedGlobals = new Map();
  let frame = null; // {slots} of the function that is being checked

  function declare(scope, v) {
    if (scope.has(v.name)) throw errAt(v, `"${v.name}" is declared twice in the same place`);
    if (v.where === 'g' || v.where === 's') { v.slot = globalSlots.length; globalSlots.push(v); }
    else if (v.where === 'l') v.slot = frame.slots++;
    scope.set(v.name, v);
    return v;
  }
  function find(scopes, name) {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const v = scopes[i].get(name);
      if (v) return v;
    }
    return globalScope.get(name);
  }
  function guess(name, scopes, wantFunction) {
    const names = [...functions.keys(), ...Object.keys(BUILTINS)];
    if (!wantFunction) names.push(...globalScope.keys(), ...scopes.flatMap(s => [...s.keys()]), ...constants.keys(), 'Serial', 'true', 'false', ...Object.keys(libraryGlobals));
    else names.push(...Object.keys(BIT_MACROS), 'if', 'while', 'for', 'switch');
    return suggest(name, names.filter(x => !x.endsWith(' ')));
  }
  // Serial, Wire, IrReceiver …: objects that exist without a declaration
  function libraryGlobal(n) {
    const { name } = n;
    if (name === 'Serial' || name === 'Serial2') return { serial: true, t: { kind: 'class', name, spec: { methods: SERIAL_METHODS } } };
    const cls = libraryGlobals[name];
    if (!cls) return null;
    if (!usedGlobals.has(name)) {
      const type = types.get(cls);
      if (avr && (type.spec.headers || []).every(h => ONLY_ESP32.has(h)) && type.spec.headers?.length) {
        throw errAt(n, `"${name}" exists only on the ESP32, not on the ${profile.label}`);
      }
      if (!includes.length) needInclude(type, n, name); // any library may bring Wire or SPI along, so only complain without all
      const v = { name, t: type, where: 'g', slot: globalSlots.length, library: true };
      globalSlots.push(v);
      usedGlobals.set(name, v);
    }
    return usedGlobals.get(name);
  }

  // ---------- types of values ----------
  const describe = t => (isText(t) ? 'text' : t.kind === 'array' ? 'an array' : t.kind === 'struct' || t.kind === 'class' ? t.name : t.kind === 'void' ? 'nothing' : 'a number');
  // `const` array elements and fields cannot be changed either
  function isConstant(n) {
    if (n.k === 'id') return !!n.v?.isConst;
    if (n.k === 'index') return n.a.t.kind === 'cstr' ? !!n.a.v?.readOnlyText : isConstant(n.a);
    if (n.k === 'member') return isConstant(n.obj);
    return false;
  }
  const rootName = n => (n.k === 'id' ? n.name : n.k === 'index' ? rootName(n.a) : n.k === 'member' ? n.prop : n.k === 'deref' || n.k === 'addr' ? rootName(n.a) : '');

  // Can a value of type `from` go into a variable of type `to`? Throws a friendly error if not.
  function fits(to, from, n, target) {
    if (from.kind === 'void') throw errAt(n, 'This function returns nothing, so there is no value to use');
    if (isNumber(to)) {
      if (isText(from)) {
        const single = n.k === 'str' && n.v.length === 1 && to.char;
        throw errAt(n, single ? `Use single quotes for one character: '${n.v}'` : `Text cannot be stored in the number variable "${target}"`);
      }
      if (!isNumber(from)) throw errAt(n, `"${target}" is a number, it cannot hold ${describe(from)}`);
      if (to === T.u8 && from.kind === 'int' && n.c > 255) {
        warn(n, 'byte', 'Line {line}: {value} does not fit into a byte. A byte holds 0 to 255, so {result} is stored.', { value: n.c, result: n.c & 255 });
      }
      if (to.isEnum && from.name !== to.name) throw errAt(n, `"${target}" can only be one of the ${to.name} names, for example ${to.first || to.name}`);
      return;
    }
    if (to.kind === 'string') {
      if (isText(from)) return;
      if (isNumber(from)) throw errAt(n, `A number does not become text by itself: write String(…) around it`);
    } else if (to.kind === 'cstr') {
      if (from.kind === 'cstr' || isCharArray(from) || (n.k === 'num' && n.v === 0)) return;
      if (from.kind === 'string') throw errAt(n, `"${target}" is a const char*: add .c_str() to the String`);
    } else if (to.kind === from.kind && to.name === from.name) return;
    else if (to.kind === 'class' && to.spec.from?.includes(from.name)) return;
    throw errAt(n, `"${target}" is ${to.kind === 'array' ? 'an array' : to.name}, it cannot hold ${describe(from)}`);
  }

  function literalType(n) {
    if (n.k === 'str') return T.cstr;
    if (n.k === 'char') return T.char;
    if (n.bool) return T.bool;
    if (n.float) return T.double;
    const chain = n.unsigned ? [T.uint, T.ulong, T.ullong]
      : n.base === 10 ? [T.int, T.long, T.llong]
        : [T.int, T.uint, T.long, T.ulong, T.llong, T.ullong];
    const maximum = t => 2 ** (t.signed ? t.bits - 1 : t.bits) - 1;
    const from = n.long >= 2 ? T.llong : n.long === 1 ? T.long : null;
    return chain.find(t => (!from || t.bits >= from.bits) && n.v <= maximum(t)) || chain[chain.length - 1];
  }

  // ---------- expressions ----------
  const zeroAt = n => ({ k: 'num', v: 0, base: 10, line: n.line, col: n.col });
  const setConstant = (n, value) => { if (typeof value === 'number') n.c = converter(n.t)(value); };

  function ex(n, sc) {
    // some nodes are looked at twice (list items, for example), and checking rewrites them: do it once
    if (!n.checked) {
      n.t = expression(n, sc);
      n.checked = true;
    }
    return n.t;
  }
  function value(n, sc) { // an expression whose value is used: a whole array or struct is fine, nothing is not
    const t = ex(n, sc);
    if (t.kind === 'void') throw errAt(n, 'This function returns nothing, so there is no value to use');
    return t;
  }
  function condition(n, sc) {
    const t = value(n, sc);
    if (t.kind === 'struct') throw errAt(n, 'A condition needs a number or a comparison');
    if (n.k === 'assign' && n.op === '=' && !n.parens) {
      warn(n, 'assign', 'Line {line}: "=" inside the condition stores a value, it does not compare. Write == to compare.');
    }
  }

  function expression(n, sc) {
    switch (n.k) {
      case 'num': case 'char': {
        const t = literalType(n);
        n.c = t.kind === 'float' ? converter(t)(n.v) : n.v < 256 && n.k === 'char' ? converter(t)(n.v) : n.v;
        return t;
      }
      case 'str': return T.cstr;
      case 'id': return name(n, sc);
      case 'sizeof': return sizeOfNode(n, sc);
      case 'cast': return cast(n, sc);
      case 'compound': return compound(n, sc);
      case 'un': {
        const t = value(n.a, sc);
        if (n.op === '!') {
          if (t.kind === 'struct' || t.kind === 'array') throw errAt(n, '"!" needs a number or a comparison');
          n.t = T.bool;
          if (n.a.c !== undefined) setConstant(n, n.a.c ? 0 : 1);
          return T.bool;
        }
        if (!isNumber(t)) throw errAt(n, `"${n.op}" needs a number`);
        if (n.op === '~' && t.kind === 'float') throw errAt(n, '"~" needs whole numbers, not float');
        n.t = promote(T, t);
        if (n.a.c !== undefined) setConstant(n, n.op === '-' ? -n.a.c : n.op === '~' ? ~n.a.c : n.a.c);
        return n.t;
      }
      case 'pre': case 'post': {
        const t = ex(n.a, sc);
        changeable(n.a, n);
        if (t.kind === 'cstr') return t;
        if (!isNumber(t)) throw errAt(n, `"${n.op}" needs a number variable`);
        if (t.isEnum) throw errAt(n, `"${n.op}" does not work with ${t.name}: write ${rootName(n.a)} = (${t.name})(${rootName(n.a)} + 1)`);
        return t;
      }
      case 'log':
        condition(n.a, sc);
        condition(n.b, sc);
        n.t = T.bool;
        if (n.a.c !== undefined && n.b.c !== undefined) setConstant(n, n.op === '&&' ? (n.a.c && n.b.c ? 1 : 0) : (n.a.c || n.b.c ? 1 : 0));
        return T.bool;
      case 'bin': return binary(n, sc);
      case 'cond': {
        condition(n.c0 ||= n.c, sc); // n.c is the constant value from here on
        n.c = undefined;
        const a = value(n.a, sc), b = value(n.b, sc);
        if (isNumber(a) && isNumber(b)) return a.name === b.name ? a : commonType(T, a, b);
        if (a.kind === 'string' || b.kind === 'string') {
          if (!isText(a) || !isText(b)) throw errAt(n, 'Both values after "?" must be of the same kind: text or number');
          return T.string;
        }
        if (isText(a) && (isText(b) || n.b.isNull)) return T.cstr;
        if (isText(b) && n.a.isNull) return T.cstr;
        if (a.kind === b.kind && a.name === b.name) return a;
        throw errAt(n, 'Both values after "?" must be of the same kind: text or number');
      }
      case 'assign': return assign(n, sc);
      case 'index': return index(n, sc);
      case 'member': return member(n, sc);
      case 'comma': ex(n.a, sc); return ex(n.b, sc);
      case 'list': throw errAt(n, 'A {…} list can only fill an array when it is declared');
      case 'call': return call(n, sc);
      case 'deref': {
        const t = ex(n.a, sc);
        if (t.kind === 'cstr' || isCharArray(t) || (t.kind === 'array' && n.a.k === 'id')) {
          // *p is p[0]
          Object.assign(n, { k: 'index', i: zeroAt(n) });
          return t.kind === 'array' ? t.elem : T.char;
        }
        if (n.a.v?.pointer) return t;
        throw errAt(n, 'Pointers and addresses (& and *) are not supported in this simulator');
      }
      case 'addr': throw errAt(n, 'Pointers and addresses (& and *) are not supported in this simulator');
    }
    throw errAt(n, 'Unsupported expression');
  }

  function name(n, sc) {
    let v = find(sc, n.name);
    if (!v && n.name.includes('::')) { // Color::RED also works for a plain enum; MFRC522::X is a constant of the library
      const [scope, member] = n.name.split('::');
      const c = constants.get(n.name) || constants.get(member);
      const inner = find(sc, member);
      if (inner?.where === 'c' && inner.t.name === scope) v = inner;
      else if (types.get(scope)?.kind === 'class' && c) { n.c = c.v; return c.t; }
      else if (types.has(scope)) throw errAt(n, `"${scope}" has no name "${member}"`);
      else throw errAt(n, '"::" is not supported in this simulator');
    }
    if (v) {
      if (v.where === 'g' && v.order !== undefined && frame && v.order > frame.order) {
        throw errAt(n, `"${n.name}" is declared further down, in line ${v.line}. Move that line above this function.`);
      }
      n.v = v;
      if (v.c !== undefined) n.c = v.c;
      return v.t;
    }
    const constant = constants.get(n.name);
    if (constant) { n.c = constant.v; n.t = constant.t; return constant.t; }
    if (/^B[01]{1,8}$/.test(n.name)) { n.c = parseInt(n.name.slice(1), 2); return T.int; }
    if (functions.has(n.name) || BUILTINS[n.name]) throw errAt(n, `"${n.name}" is a function: call it with ( )`);
    const object = libraryGlobal(n);
    if (object) { n.v = object; n.serial = object.serial; return object.t; }
    if (types.has(n.name)) throw errAt(n, `"${n.name}" is a type: give a variable of this type a name first`);
    const other = guess(n.name, sc);
    if (other) throw errAt(n, `"${n.name}" was not declared. Did you mean "${other}"?`);
    throw errAt(n, `"${n.name}" was not declared. Check the spelling (upper/lower case matters) or declare it first.`);
  }

  function sizeOfNode(n, sc) {
    const t = n.type || ex(n.e, sc);
    let bytes = n.type === undefined && n.e.k === 'str' ? n.e.v.length + 1 : sizeOf(T, t);
    if (n.e?.v?.isParameter && (n.e.v.wasArray || t.kind === 'array')) {
      bytes = T.pointerBytes;
      warn(n, 'sizeof', 'Line {line}: sizeof({name}) gives the size of an address here ({bytes} bytes), not of the array. Pass the number of elements as another parameter.', { name: n.e.name, bytes });
    }
    if (t.kind === 'array' && t.n === undefined) { n.runtimeElement = sizeOf(T, t.elem); return T.uint; }
    n.k = 'num';
    n.c = bytes;
    return T.uint;
  }

  function cast(n, sc) {
    const args = n.args || [n.a], to = n.type;
    if (to.kind === 'class') { // DateTime(2026, 12, 26)
      construct(n, to, args, sc);
      return to;
    }
    if (n.args && to === T.u16 && args.length === 2) { // word(high, low)
      Object.assign(n, { k: 'call', f: { k: 'id', name: 'makeWord', line: n.line, col: n.col }, args });
      return call(n, sc);
    }
    for (const a of args) value(a, sc);
    if (to.kind === 'string') {
      if (args.length === 0) { Object.assign(n, { k: 'str', v: '' }); return T.string; }
      if (args.length > 2) throw errAt(n, `String() takes 0–2 arguments, not ${args.length}`);
      if (!isText(args[0].t) && !isNumber(args[0].t)) throw errAt(n, `String() cannot turn ${describe(args[0].t)} into text`);
      return T.string;
    }
    if (args.length !== 1) {
      if (!args.length && isNumber(to)) { Object.assign(n, { k: 'num', v: 0, c: 0 }); return to; }
      throw errAt(n, `${to.name}() takes 1 argument, not ${args.length}`);
    }
    const from = args[0].t;
    if (to.kind === 'void') return to;
    if (to.kind === 'cstr') {
      if (from.kind === 'cstr' || isCharArray(from) || args[0].c === 0) { n.a = args[0]; return to; }
      if (from.kind === 'string') throw errAt(n, 'A String does not turn into const char* with a cast: use .c_str()');
      throw errAt(n, 'A number does not become text by itself: write String(…) around it');
    }
    if (isNumber(to)) {
      if (isText(from)) throw errAt(n, 'Text does not become a number with a cast: use .toInt() of a String, or atoi() for a char array');
      if (from.kind === 'class' && to.kind === 'bool') return to;
      if (!isNumber(from)) throw errAt(n, `${describe(from)} cannot become a number`);
      n.t = to;
      if (typeof args[0].c === 'number') n.c = convertConstant(args[0].c, from, to);
      return to;
    }
    if (to.kind === from.kind && to.name === from.name) return to;
    throw errAt(n, `${describe(from)} cannot become ${to.name}`);
  }
  function compound(n, sc) { // Point{1, 2}
    if (n.type.kind === 'class') {
      construct(n, n.type, n.list.items, sc);
      return n.type;
    }
    n.plan = plan(n.type, n.list, sc, n.type.name);
    return n.type;
  }
  function construct(n, type, args, sc) {
    needInclude(type, n);
    const spec = { n: type.spec.ctor || [0, 20], fnArg: type.spec.ctorFnArg };
    n.k = 'new';
    n.type = type;
    n.args = args;
    checkCount(n, spec, type.name);
    args.forEach((a, i) => argument(a, sc, spec, i));
  }

  function binary(n, sc) {
    const a = value(n.a, sc), b = value(n.b, sc), { op } = n;
    if (a.kind === 'class' || b.kind === 'class') {
      const result = a.spec?.ops?.[op] || b.spec?.ops?.[op]; // for example DateTime + TimeSpan
      if (!result) throw errAt(n, `"${op}" does not work with ${a.kind === 'class' ? a.name : b.name}`);
      n.k = 'operator';
      return libraryType(result);
    }
    for (const t of [a, b]) {
      if (t.kind === 'struct') throw errAt(n, `"${op}" does not work with ${t.name}: use its fields, for example ${rootName(t === a ? n.a : n.b) || 'name'}.${t.fields[0]?.name || 'field'}`);
      if (t.kind === 'array' && !t.elem.char) throw errAt(n, `"${op}" does not work with a whole array: use one element, name[i]`);
    }
    if (COMPARE.has(op)) {
      const textA = isText(a), textB = isText(b);
      if (textA && textB) {
        if (a.kind !== 'string' && b.kind !== 'string') {
          throw errAt(n, n.a.k === 'str' && n.b.k === 'str' ? 'Two text literals cannot be compared; use String'
            : 'A char array cannot be compared with ==: write strcmp(a, b) == 0, or use String');
        }
        n.how = 'text';
      } else if (textA || textB) {
        const other = textA ? n.b : n.a, text = textA ? n.a : n.b;
        if (text.t.kind !== 'string' && other.c === 0) n.how = 'null';
        else if (text.k === 'str' && text.v.length === 1) throw errAt(text, `Use single quotes for one character: '${text.v}'`);
        else throw errAt(n, 'Text and a number cannot be compared: turn the text into a number with .toInt(), or the number into String(…)');
      } else {
        n.ct = commonType(T, a, b);
        n.t = T.bool;
        if (n.a.c !== undefined && n.b.c !== undefined) {
          const to = converter(n.ct);
          setConstant(n, compareNumbers(op, to(n.a.c), to(n.b.c)) ? 1 : 0);
        }
      }
      return T.bool;
    }
    if (op === '+' && (a.kind === 'string' || b.kind === 'string')) { n.how = 'join'; return T.string; }
    if (isText(a) || isText(b)) {
      // text + number moves a pointer in C++; only allow it where it is meant that way: a char buffer or a pointer
      const pointer = isText(a) && n.a.k !== 'str' && a.kind !== 'string';
      if (pointer && (op === '+' || op === '-') && isNumber(b)) { n.how = 'move'; return T.cstr; }
      if (pointer && op === '-' && isText(b) && b.kind !== 'string') { n.how = 'distance'; return T.int; }
      if (a.kind === 'string' || b.kind === 'string') throw errAt(n, `"${op}" does not work with String`);
      throw errAt(n, op === '+' ? 'Text in quotes cannot be joined with "+" here. Print the parts one after another, or start with String("…") + value.'
        : `"${op}" does not work with text`);
    }
    if (WHOLE_ONLY.has(op) && (a.kind === 'float' || b.kind === 'float')) throw errAt(n, `"${op}" needs whole numbers, not float`);
    n.t = n.ct = op === '<<' || op === '>>' ? promote(T, a) : commonType(T, a, b);
    if (n.a.c !== undefined && n.b.c !== undefined) foldConstant(n);
    return n.t;
  }
  const compareNumbers = (op, a, b) => (op === '==' ? a === b : op === '!=' ? a !== b : op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b);
  function foldConstant(n) {
    if ((n.op === '/' || n.op === '%') && n.b.c === 0 && n.ct.kind !== 'float') return; // reported when the line runs
    const to = converter(n.ct), shift = n.op === '<<' || n.op === '>>';
    n.c = arithmetic(n.op, n.ct, n, (key, tpl, vars) => warnings.push({ key, tpl, vars }))(to(n.a.c), shift ? n.b.c : to(n.b.c));
  }

  // ---------- variables that get a new value ----------
  function changeable(n, at) {
    if (n.k === 'id') {
      if (!n.v || n.v.where === 'c' || n.v.library || n.v.serial) throw errAt(at, 'Only variables can be changed');
      if (n.v.t.kind === 'array') throw errAt(at, 'A whole array cannot be assigned; assign one element: name[i] = …');
    } else if (n.k === 'member') {
      if (n.readOnly) throw errAt(at, `"${n.prop}" can only be read, not changed`);
      if (n.t.kind === 'array') throw errAt(at, 'A whole array cannot be assigned; assign one element: name[i] = …');
    } else if (n.k === 'index') {
      if (n.t.kind === 'array') throw errAt(at, 'A whole array cannot be assigned; assign one element: name[i] = …');
    } else if (n.k !== 'libindex') throw errAt(at, 'Only variables can be changed'); // EEPROM[5] = 1 is fine
    if (isConstant(n)) throw errAt(at, `"${rootName(n)}" is const and cannot be changed`);
  }

  function assign(n, sc) {
    const t = ex(n.target, sc);
    if (n.target.k === 'id' && !n.target.v) throw errAt(n, 'Only variables can be assigned');
    if (n.value.k === 'list') {
      if (t.kind !== 'struct' || n.op !== '=') throw errAt(n, 'A {…} list can only fill an array when it is declared');
      Object.assign(n.value, { k: 'compound', type: t, list: { ...n.value } });
    }
    const from = value(n.value, sc);
    changeable(n.target, n);
    const target = rootName(n.target);
    if (n.op === '=') { fits(t, from, { ...n.value, line: n.line, col: n.col }, target); return t; }
    if (t.kind === 'string') {
      if (n.op !== '+=') throw errAt(n, `"${n.op}" does not work with String`);
      if (!isText(from) && !isNumber(from)) throw errAt(n, `"${n.op}" cannot add ${describe(from)} to a String`);
      return t;
    }
    if (t.kind === 'cstr' && (n.op === '+=' || n.op === '-=') && isNumber(from)) return t;
    if (!isNumber(t)) throw errAt(n, `"${n.op}" does not work with ${describe(t)}`);
    fits({ ...t, isEnum: false }, from, { ...n.value, line: n.line, col: n.col }, target);
    if (t.isEnum) throw errAt(n, `"${target}" can only be one of the ${t.name} names, for example ${t.first || t.name}`);
    const op = n.op.slice(0, -1);
    if (WHOLE_ONLY.has(op) && (t.kind === 'float' || from.kind === 'float')) throw errAt(n, `"${op}" needs whole numbers, not float`);
    n.ct = op === '<<' || op === '>>' ? promote(T, t) : commonType(T, t, from);
    return t;
  }

  function index(n, sc) {
    const t = ex(n.a, sc), i = value(n.i, sc);
    if (t.kind === 'class' && t.spec.index) { // EEPROM[5]
      n.k = 'libindex';
      return libraryType(t.spec.index.type);
    }
    if (t.kind === 'string' || t.kind === 'cstr') { wholeIndex(n, i); return T.char; }
    if (t.kind !== 'array') throw errAt(n, 'Only arrays can be indexed with [ ]');
    wholeIndex(n, i);
    if (n.i.c !== undefined && t.n !== undefined && (n.i.c < 0 || n.i.c >= t.n)) n.outside = true; // reported when the line runs
    return t.elem;
  }
  function wholeIndex(n, t) {
    if (!isNumber(t) || t.kind === 'float') throw errAt(n, 'The number in [ ] must be a whole number');
  }

  function member(n, sc) {
    const t = ex(n.obj, sc);
    if (n.arrow && !n.obj.v?.pointer) throw errAt(n, 'Use "." here, not "->"');
    if (t.kind === 'struct') {
      const field = t.fields.find(f => f.name === n.prop);
      if (!field) {
        const other = suggest(n.prop, t.fields.map(f => f.name));
        throw errAt(n, other ? `${t.name || 'This struct'} has no field "${n.prop}". Did you mean "${other}"?` : `${t.name || 'This struct'} has no field "${n.prop}"`);
      }
      if (field.isConst || t.readOnly) n.readOnly = true;
      return field.type;
    }
    if (t.kind === 'class') {
      const field = t.spec.fields?.[n.prop];
      if (!field) {
        if (n.obj.serial || t.spec.methods?.[n.prop]) throw errAt(n, `${rootName(n.obj)}.${n.prop} is a function: call it with ( )`);
        throw errAt(n, `${t.name} has nothing named "${n.prop}"`);
      }
      n.fromLibrary = true;
      if (!field.rw) n.readOnly = true;
      return fieldType(field, !field.rw);
    }
    if (t.kind === 'string') throw errAt(n, 'Use a member with a call, for example Serial.println()');
    throw errAt(n, `"." does not work here: "${rootName(n.obj)}" is ${describe(t)}`);
  }
  // The type of a field that a library declares: 'byte' or {type, array, fields, rw}
  function fieldType(field, readOnly) {
    const spec = typeof field === 'string' ? { type: field } : field;
    let t;
    if (spec.type === 'struct') {
      t = spec.cached ||= { kind: 'struct', name: 'struct', library: true, fields: null };
      t = { ...t, readOnly, fields: Object.entries(spec.fields).map(([key, inner]) => ({ name: key, type: fieldType(inner, readOnly) })) };
    } else t = libraryType(spec.type);
    return spec.array ? arrayOf(t, spec.array) : t;
  }

  // ---------- calls ----------
  function checkCount(n, spec, title) {
    const count = n.args.length, [min, max] = spec.n;
    if (count >= min && count <= max) return;
    throw errAt(n, `${title}() takes ${min === max ? min : min + '–' + max} argument${max === 1 ? '' : 's'}, not ${count}`);
  }
  // One argument for a library function or a built-in one
  function argument(a, sc, spec, i) {
    if (spec.fnArg === i) {
      if (a.k === 'addr') Object.assign(a, a.a); // &onPress is the same as onPress
      if (a.k !== 'id' || !functions.has(a.name)) throw errAt(a, 'Pass the name of one of your functions here');
      a.k = 'fnref';
      a.fn = functions.get(a.name);
      a.t = T.void;
      return a.t;
    }
    const out = spec.out?.includes(i);
    if (a.k === 'addr') {
      // &x for a library: objects, structs and arrays travel by reference anyway, a number only if it is filled
      const inner = a.a, t = ex(inner, sc);
      a.out = out;
      if (out && isNumber(t)) changeable(inner, a);
      if (t.char && inner.k === 'index') { // &buffer[3]
        Object.assign(a, { k: 'bin', op: '+', how: 'move', a: inner.a, b: inner.i });
        return (a.t = T.cstr);
      }
      a.k = 'byref';
      return (a.t = t);
    }
    const t = value(a, sc);
    if (out) { changeableOut(a); const inner = { ...a }; Object.assign(a, { k: 'byref', a: inner, out: true }); }
    return t;
  }
  function changeableOut(a) {
    if (!['id', 'index', 'member'].includes(a.k)) throw errAt(a, 'Write the name of a variable here: the function puts a value into it');
    if (a.t.kind !== 'array') changeable(a, a);
  }

  function call(n, sc) {
    if (n.f.k === 'member') return methodCall(n, sc);
    const called = n.f.name;
    const user = functions.get(called);
    if (user) return userCall(n, sc, user);
    const local = find(sc, called);
    if (local) throw errAt(n, `"${called}" is a variable, not a function`);
    if (called.includes('::')) { // Adafruit_NeoPixel::Color(…)
      const [cls, method] = called.split('::'), type = types.get(cls), spec = type?.spec?.methods?.[method];
      if (!spec) throw errAt(n, type ? `${cls} has no function "${method}"` : '"::" is not supported in this simulator');
      needInclude(type, n);
      const object = { k: 'new', type, args: [], t: type, line: n.line, col: n.col };
      return objectCall(n, sc, type, spec, `${cls}::${method}`, object, method);
    }
    if (TRANSPARENT.has(called)) {
      checkCount(n, { n: [1, 1] }, called);
      const inner = n.args[0], t = value(inner, sc);
      n.k = 'group';
      n.e = inner;
      return t;
    }
    const flash = PROGMEM_READS[called.replace(/_(near|far)$/, '')];
    if (flash) return progmemRead(n, sc, flash);
    if (BIT_MACROS[called]) return bitMacro(n, sc);
    const b = Object.hasOwn(BUILTINS, called) ? BUILTINS[called] : null;
    if (!b) {
      if (constants.has(called)) throw errAt(n, `"${called}" is a number, not a function`);
      const other = guess(called, sc, true);
      if (other && ['if', 'while', 'for', 'switch'].includes(other)) throw errAt(n, `Write "${other}" in small letters, not "${called}"`);
      if (other) throw errAt(n, `"${called}" was not declared. Did you mean "${other}"?`);
      throw errAt(n, `"${called}" was not declared. Check the spelling, or write the function first.`);
    }
    if (b.board && b.board !== (avr ? 'avr' : 'esp32')) {
      throw errAt(n, b.board === 'esp32' ? `"${called}" exists only on the ESP32, not on the ${profile.label}` : `"${called}" does not exist on the ESP32`);
    }
    checkCount(n, b, called);
    n.args.forEach((a, i) => builtinArgument(a, sc, b, i, called));
    n.kind = 'builtin';
    n.b = b;
    if (b.r === 'arith') return n.args.slice(1).reduce((t, a) => commonType(T, t, a.t), n.args[0].t.kind === 'float' ? n.args[0].t : promote(T, n.args[0].t));
    if (b.r === 'arith1') return promote(T, n.args[0].t);
    return typeof b.r === 'function' ? b.r(T) : T[b.r];
  }
  function builtinArgument(a, sc, b, i, called) {
    const t = argument(a, sc, b, i), wanted = b.p?.[i];
    if (b.fnArg === i) return;
    const free = b.format !== undefined && i > b.format; // the values of sprintf()
    if (free) {
      if (t.kind === 'string') throw errAt(a, `${called}() cannot use a String here: add .c_str()`);
      if (t.kind === 'array' && !t.elem.char || t.kind === 'struct' || t.kind === 'class') throw errAt(a, `${called}() cannot print ${describe(t)}`);
      return;
    }
    if (wanted === 'cstr') {
      if (t.kind === 'cstr' || isCharArray(t) || a.c === 0) return;
      if (t.kind === 'string') throw errAt(a, `${called}() needs a char array: add .c_str() to the String`);
      throw errAt(a, `${called}() needs text here, not ${describe(t)}`);
    }
    if (wanted === 'buf') {
      if (isCharArray(t) || (t.kind === 'cstr' && a.k !== 'str')) { if (isConstant(a) || a.v?.readOnlyText) throw errAt(a, `"${rootName(a)}" is const and cannot be changed`); return; }
      throw errAt(a, `${called}() needs a char array here, for example char text[17];`);
    }
    if (wanted === 'mem') {
      if (t.kind === 'array' || t.kind === 'cstr') return;
      throw errAt(a, `${called}() needs an array here`);
    }
    if (!isNumber(t)) throw errAt(a, `${called}() needs a number here, not ${describe(t)}`);
  }

  function progmemRead(n, sc, result) {
    checkCount(n, { n: [1, 1] }, n.f.name);
    // pgm_read_byte(&table[i]) and pgm_read_byte(table + i) both read table[i]
    let a = n.args[0];
    while (a.k === 'addr' || (a.k === 'cast' && a.prefix)) a = a.a;
    if (a.k === 'bin' && a.op === '+') a = { k: 'index', a: a.a, i: a.b, line: a.line, col: a.col };
    let t = ex(a, sc);
    while (t.kind === 'array') {
      a = { k: 'index', a, i: zeroAt(n), line: n.line, col: n.col };
      t = ex(a, sc);
    }
    if (t.kind === 'cstr' && a.k !== 'index') { a = { k: 'index', a, i: zeroAt(n), line: n.line, col: n.col }; t = ex(a, sc); }
    if (isText(t)) { n.k = 'group'; n.e = a; return t; }
    if (!isNumber(t)) throw errAt(n, `${n.f.name}() needs one element of an array, for example &table[i]`);
    Object.assign(n, { k: 'cast', type: T[result], a, args: [a] });
    return T[result];
  }
  // bitSet(x, n) is written as x |= (1UL << n), exactly like the macro of the Arduino core
  function bitMacro(n, sc) {
    const macro = n.f.name, at = { line: n.line, col: n.col };
    checkCount(n, { n: [BIT_MACROS[macro], BIT_MACROS[macro]] }, macro);
    const [x, bit, on] = n.args;
    const mask = () => ({ k: 'bin', op: '<<', a: { k: 'num', v: 1, base: 10, unsigned: true, long: 1, ...at }, b: structuredClone(bit), ...at });
    const change = clear => ({
      k: 'assign', op: clear ? '&=' : macro === 'bitToggle' ? '^=' : '|=', target: structuredClone(x),
      value: clear ? { k: 'un', op: '~', a: mask(), ...at } : mask(), ...at
    });
    const result = macro === 'bitWrite' ? { k: 'cond', c: on, a: change(false), b: change(true), ...at } : change(macro === 'bitClear');
    delete n.f;
    delete n.args;
    Object.assign(n, result);
    return expression(n, sc);
  }

  function userCall(n, sc, fn) {
    n.kind = 'user';
    n.fn = fn;
    const min = fn.params.findIndex(prm => prm.init);
    checkCount(n, { n: [min < 0 ? fn.params.length : min, fn.params.length] }, fn.name);
    fn.params.forEach((prm, i) => {
      if (i >= n.args.length) return;
      const a = n.args[i];
      if (a.k === 'addr') {
        const t = ex(a.a, sc);
        if (prm.pointer || (prm.t.kind === 'cstr' && a.a.k === 'index')) { argument(a, sc, {}, i); }
        else if (prm.wasArray && t.kind === 'array') { Object.assign(a, { ...a.a }); }
        else throw errAt(a, `Pointers are not supported: declare the parameter as a reference (${prm.t.name} &${prm.name}) and pass the variable without "&"`);
      } else value(a, sc);
      if (prm.t.kind === 'array') return arrayArgument(prm, a, fn);
      if (prm.ref && isNumber(prm.t) && !prm.isConst) {
        if (!['id', 'index', 'member'].includes(a.k)) throw errAt(a, `"${prm.name}" is a reference (&): pass a variable, not a value`);
        changeable(a, a);
        if (a.t.name !== prm.t.name) throw errAt(a, `"${prm.name}" is a reference to ${prm.t.name}: the variable you pass is ${a.t.name}, it must have the same type`);
      } else if (prm.ref && prm.t.kind === 'string' && !prm.isConst) {
        if (!['id', 'index', 'member'].includes(a.k) || a.t.kind !== 'string') throw errAt(a, `"${prm.name}" is a reference (&): pass a String variable, not a value`);
        changeable(a, a);
      } else fits(prm.t, a.t, a, prm.name);
    });
    return fn.type;
  }
  function arrayArgument(prm, a, fn) {
    if (a.t.kind !== 'array') throw errAt(a, `"${prm.name}" of ${fn.name}() is an array: pass the whole array, without [ ]`);
    const shape = t => (t.kind === 'array' ? '[]' + shape(t.elem) : t.name);
    if (shape(a.t) !== shape(prm.t)) throw errAt(a, `"${prm.name}" of ${fn.name}() is an array of another type or size`);
    if (!prm.isConst && isConstant(a)) throw errAt(a, `"${rootName(a)}" is const: write const before the array parameter "${prm.name}" too`);
  }

  function methodCall(n, sc) {
    const { obj, prop } = n.f;
    const t = ex(obj, sc);
    if (n.f.arrow && !obj.v?.pointer) throw errAt(n.f, 'Use "." here, not "->"');
    if (t.kind === 'string') return stringCall(n, sc, obj);
    if (t.kind !== 'class') {
      if (t.kind === 'struct') throw errAt(n.f, `${t.name} has no function "${prop}"`);
      throw errAt(n.f, `"${prop}" can only be used on a String`);
    }
    const spec = Object.hasOwn(t.spec.methods, prop) ? t.spec.methods[prop] : null;
    const title = `${rootName(obj) || t.name}.${prop}`;
    if (!spec) {
      const other = suggest(prop, Object.keys(t.spec.methods));
      throw new CodeError(other ? `${title}() does not exist. Did you mean ${rootName(obj) || t.name}.${other}()?` : `${title}() does not exist`, n.f.line, n.f.col);
    }
    if (spec.board && (spec.board === 'esp32') === avr) {
      throw errAt(n.f, `${title}() does not exist on the ${profile.label}. Print the parts one after another with Serial.print().`);
    }
    if (obj.serial) return serialCall(n, sc, spec, title);
    return objectCall(n, sc, t, spec, title, obj, prop);
  }
  function objectCall(n, sc, type, spec, title, object, method) {
    checkCount(n, spec, title);
    n.args.forEach((a, i) => argument(a, sc, spec, i));
    printable(n, method);
    n.kind = 'object';
    n.object = object;
    n.method = method;
    n.spec = spec;
    return libraryType(spec.r);
  }
  // print() of anything: a whole array or struct is a usual beginner mistake
  function printable(n, method) {
    if (method !== 'print' && method !== 'println') return;
    const a = n.args[0];
    if (!a) return;
    if (a.t.kind === 'array' && !a.t.elem.char) throw errAt(a, 'A whole array cannot be printed: print its elements one by one in a for loop');
    if (a.t.kind === 'struct') throw errAt(a, `A ${a.t.name} cannot be printed as a whole: print its fields`);
  }
  function serialCall(n, sc, spec, title) {
    checkCount(n, spec, title);
    const { prop } = n.f;
    if (prop === 'printf') n.args.forEach((a, i) => builtinArgument(a, sc, { n: [1, 20], p: ['cstr'], format: 0 }, i, title));
    else if (prop === 'readBytes' || prop === 'readBytesUntil') {
      n.args.forEach((a, i) => argument(a, sc, {}, i));
      const buffer = n.args[n.args.length - 2];
      if (buffer.t.kind !== 'array' && buffer.t.kind !== 'cstr') throw errAt(buffer, `${title}() needs a char array here, for example char text[17];`);
    } else n.args.forEach((a, i) => argument(a, sc, {}, i));
    printable(n, prop);
    n.kind = 'serial';
    n.port = n.f.obj.name;
    n.method = prop;
    return T[spec.r];
  }
  function stringCall(n, sc, obj) {
    const { prop } = n.f, spec = Object.hasOwn(STRING_METHODS, prop) ? STRING_METHODS[prop] : null;
    if (!spec) {
      const other = suggest(prop, Object.keys(STRING_METHODS));
      throw errAt(n.f, other ? `String has no function "${prop}". Did you mean "${other}"?` : `String has no function "${prop}"`);
    }
    checkCount(n, spec, prop);
    if (spec.change) changeable(obj, n);
    n.args.forEach((a, i) => {
      const t = argument(a, sc, {}, i);
      if (spec.p?.[i]) { if (t.kind !== 'array' && t.kind !== 'cstr') throw errAt(a, `${prop}() needs a char array here, for example char text[17];`); }
      else if (!isText(t) && !isNumber(t)) throw errAt(a, `${prop}() cannot use ${describe(t)}`);
    });
    n.kind = 'string';
    n.object = obj;
    n.spec = spec;
    return T[spec.r];
  }

  // ---------- declarations ----------
  // {…} -> a flat list of {path, e, t}: which place gets which value
  function plan(type, node, sc, target) {
    const leaves = [];
    const put = (t, item, path) => {
      if (item.k === 'list') { fill(t, item, path); return; }
      if (t.kind === 'array') {
        if (t.elem.char && item.k === 'str') {
          if (item.v.length + 1 > t.n) throw errAt(item, `The text needs ${item.v.length + 1} places (with the closing zero), but "${target}" has ${t.n}`);
          leaves.push({ path, text: item.v });
          return;
        }
        throw errAt(item, 'Fill an array with a {…} list');
      }
      const from = value(item, sc);
      fits(t, from, item, target);
      leaves.push({ path, e: item, t });
    };
    const fill = (t, list, path) => {
      if (t.kind === 'array') {
        const used = takeElements(t.elem, t.n, list.items, path, 0);
        if (used < list.items.length) throw errAt(list, `Too many values for "${target}[${t.n}]"`);
      } else if (t.kind === 'struct') {
        const used = takeFields(t, list.items, path, 0);
        if (used < list.items.length) throw errAt(list, `Too many values for ${t.name}: it has ${t.fields.length} fields`);
      } else {
        if (list.items.length > 1) throw errAt(list, `Add [ ] after "${target}" to make it an array`);
        if (list.items.length) put(t, list.items[0], path);
      }
    };
    // C++ allows leaving out inner braces: int a[2][3] = {1, 2, 3, 4, 5, 6}
    const isWhole = (t, item) => {
      if (item.k === 'list') return true;
      if (t.kind === 'array') return t.elem.char && item.k === 'str';
      if (t.kind !== 'struct') return true;
      if (item.k === 'num' || item.k === 'str' || item.k === 'char') return false;
      return ex(item, sc).kind === 'struct';
    };
    const takeOne = (t, items, path, i) => {
      if (isWhole(t, items[i])) { put(t, items[i], path); return i + 1; }
      return t.kind === 'array' ? takeElements(t.elem, t.n, items, path, i) : takeFields(t, items, path, i);
    };
    const takeElements = (elem, count, items, path, i) => {
      for (let k = 0; k < count && i < items.length; k++) i = takeOne(elem, items, [...path, k], i);
      return i;
    };
    const takeFields = (t, items, path, i) => {
      for (const field of t.fields) {
        if (i >= items.length) break;
        i = takeOne(field.type, items, [...path, field.name], i);
      }
      return i;
    };
    fill(type, node, []);
    return leaves;
  }

  // Sizes of an array: numbers when they are known now, otherwise d.sizes is worked out when the line runs
  function arrayType(d, base, sc) {
    let type = base;
    for (let i = d.dims.length - 1; i >= 0; i--) {
      const size = d.dims[i];
      let count;
      if (size) {
        const t = value(size, sc);
        if (!isNumber(t) || t.kind === 'float') throw errAt(size, 'The array size must be a whole number');
        count = size.c;
        if (count === undefined || count <= 0 || count > MAX_ARRAY) {
          if (d.dims.length > 1) throw errAt(d, `The sizes of the array "${d.name}" must be fixed numbers between 1 and ${MAX_ARRAY}`);
          d.runtimeSize = size;
          count = undefined;
        }
      } else if (i > 0) throw errAt(d, `Only the first size of the array "${d.name}" may be left out`);
      else if (isCharArray({ kind: 'array', elem: type }) && d.init?.k === 'str') count = d.init.v.length + 1;
      else if (d.init?.k === 'list') count = Math.max(1, countElements(type, d.init.items));
      else throw errAt(d, `The array "${d.name}" needs a size or a {…} list`);
      type = arrayOf(type, count);
    }
    return type;
  }
  function countElements(elem, items) {
    if (elem.kind !== 'array' && elem.kind !== 'struct') return items.length;
    if (items.some(item => item.k !== 'num' && item.k !== 'char')) return items.length;
    const leavesOf = t => (t.kind === 'array' ? t.n * leavesOf(t.elem) : t.kind === 'struct' ? t.fields.reduce((sum, f) => sum + leavesOf(f.type), 0) : 1);
    return Math.ceil(items.length / leavesOf(elem));
  }

  function declareVariable(d, sc, scope, where) {
    let t = d.type;
    if (t.kind === 'void') throw errAt(d, 'A variable cannot be void');
    if (t.kind === 'class') needInclude(t, d);
    if (d.isAuto) {
      if (!d.init) throw errAt(d, `"auto ${d.name}" needs a value, so that the type is known`);
      t = value(d.init, sc);
      if (isCharArray(t)) t = T.cstr;
    }
    if (d.dims) t = arrayType(d, t, sc);

    if (d.ref) {
      if (!d.init) throw errAt(d, `The reference "${d.name}" needs a variable: ${d.type.name} &${d.name} = …`);
      const from = value(d.init, sc);
      if (!d.isAuto) fits(t, from, d.init, d.name);
      if (isNumber(t) || t.kind === 'string') {
        if (['id', 'index', 'member'].includes(d.init.k) && from.name === t.name) d.refTo = d.init;
        else if (!d.isConst) throw errAt(d.init, `"${d.name}" is a reference (&): it needs a variable of the same type`);
      }
    } else if (d.args || (t.kind === 'class' && !d.init)) {
      construct(d, t, d.args || [], sc);
      delete d.k;
    } else if (t.kind === 'array' && t.elem.kind === 'class' && !d.init) {
      const spec = t.elem.spec.ctor || [0, 20];
      if (spec[0] > 0) throw errAt(d, `Each ${t.elem.name} needs its values: write ${t.elem.name} ${d.name}[] = {${t.elem.name}(…), …}`);
    } else if (d.init) {
      if (d.init.k === 'list') {
        if (d.runtimeSize) throw errAt(d, `The array "${d.name}" needs a fixed size to be filled with a {…} list`);
        if (t.kind === 'class') { construct(d, t, d.init.items, sc); delete d.k; d.init = null; }
        else if (t.kind !== 'array' && t.kind !== 'struct' && d.init.items.length !== 1 && d.init.items.length) throw errAt(d, `Add [ ] after "${d.name}" to make it an array`);
        else d.plan = plan(t, d.init, sc, d.name);
      } else if (t.kind === 'array') {
        if (!(t.elem.char && d.init.k === 'str')) throw errAt(d, 'Fill an array with a {…} list');
        d.plan = [{ path: [], text: d.init.v }];
        if (t.n !== undefined && d.init.v.length + 1 > t.n) throw errAt(d, `The text needs ${d.init.v.length + 1} places (with the closing zero), but "${d.name}" has ${t.n}`);
      } else {
        const from = value(d.init, sc);
        fits(t, from, d.init, d.name);
      }
    }
    // a const number with a known value is as fast as writing the number itself
    const fixed = d.isConst && !d.ref && isNumber(t) && d.init?.c !== undefined ? convertConstant(d.init.c, d.init.t, t) : undefined;
    const v = declare(scope, {
      name: d.name, t, where: d.isStatic && where === 'l' ? 's' : where, isConst: d.isConst, ref: !!d.refTo, c: fixed,
      readOnlyText: d.readOnlyText, progmem: d.progmem, line: d.line, col: d.col
    });
    d.v = v;
    d.t = t;
    return v;
  }

  // enum values and struct fields
  function define(item, sc, scope) {
    if (item.k === 'enum') {
      let next = 0;
      item.type.first = (item.scoped ? item.type.name + '::' : '') + (item.values[0]?.name || '');
      for (const entry of item.values) {
        if (entry.value) {
          ex(entry.value, sc);
          if (entry.value.c === undefined) throw errAt(entry, `The value of "${entry.name}" must be a fixed number`);
          next = entry.value.c;
        }
        const full = item.scoped ? `${item.type.name}::${entry.name}` : entry.name;
        declare(scope, { name: full, t: item.type, where: 'c', c: next, isConst: true, line: entry.line, col: entry.col });
        next++;
      }
      return;
    }
    const seen = new Set();
    for (const field of item.type.fields) {
      if (seen.has(field.name)) throw errAt(field, `"${field.name}" is declared twice in the same place`);
      seen.add(field.name);
      if (field.type === item.type) throw errAt(field, `"${item.type.name}" cannot contain itself`);
      if (field.type.kind === 'void') throw errAt(field, 'A variable cannot be void');
      if (field.type.kind === 'class') needInclude(field.type, field);
      field.type = field.dims ? arrayType(field, field.type, sc) : field.type;
      if (field.runtimeSize) throw errAt(field, `The array "${field.name}" needs a fixed size`);
      if (field.init) field.plan = plan(field.type, field.init.k === 'list' ? field.init : { k: 'list', items: [field.init], line: field.line, col: field.col }, sc, field.name);
    }
  }

  // ---------- statements ----------
  // loop: true inside a loop, 'switch' inside a switch only
  function statement(s, sc, loop, fn) {
    const inner = (body, inLoop = loop) => statement(body, [...sc, new Map()], inLoop, fn);
    switch (s.k) {
      case 'block': {
        const scopes = [...sc, new Map()];
        for (const x of s.body) statement(x, scopes, loop, fn);
        return;
      }
      case 'group': for (const x of s.body) statement(x, sc, loop, fn); return; // a local struct or enum
      case 'struct': case 'enum': define(s, sc, sc[sc.length - 1]); return;
      case 'decl': for (const d of s.items) declareVariable(d, sc, sc[sc.length - 1], 'l'); return;
      case 'expr':
        ex(s.e, sc);
        if (s.e.k === 'bin' && s.e.op === '==') warn(s, 'compare', 'Line {line}: this line only compares and changes nothing. To store a value write one =.');
        return;
      case 'if':
        condition(s.c, sc);
        if (s.a.k === 'empty') warn(s, 'empty-if', 'Line {line}: the ";" right after if (…) ends it: the lines below always run. Remove that ";".');
        inner(s.a);
        if (s.b) inner(s.b);
        return;
      case 'while': case 'dowhile': condition(s.c, sc); inner(s.body, true); return;
      case 'for': {
        const scopes = [...sc, new Map()];
        if (s.init) statement(s.init, scopes, loop, fn);
        if (s.c) condition(s.c, scopes);
        if (s.step) ex(s.step, scopes);
        if (s.body.k === 'empty') warn(s, 'empty-for', 'Line {line}: the ";" right after for (…) ends the loop: the lines below run only once. Remove that ";".');
        statement(s.body, [...scopes, new Map()], true, fn);
        return;
      }
      case 'range': {
        const t = value(s.e, sc);
        if (t.kind !== 'array' && t.kind !== 'string') throw errAt(s, 'for ( … : … ) needs an array after the colon');
        if (s.e.v?.isParameter && t.kind === 'array') throw errAt(s, 'for ( … : … ) does not work with an array parameter: its size is not known. Use for (int i = 0; i < count; i++)');
        const elem = t.kind === 'array' ? t.elem : T.char;
        const scopes = [...sc, new Map()], { d } = s;
        const type = d.isAuto ? elem : d.type;
        if (!d.isAuto) fits(type, elem, { ...s.e, line: d.line, col: d.col }, d.name);
        const scalar = isNumber(type) || type.kind === 'string' || type.kind === 'cstr';
        const v = declare(scopes[scopes.length - 1], {
          name: d.name, t: type, where: 'l', isConst: d.isConst, ref: d.ref && !d.isConst && scalar, line: d.line, col: d.col
        });
        if (v.ref && isConstant(s.e)) throw errAt(d, `"${rootName(s.e)}" is const and cannot be changed`);
        s.v = v;
        s.byValue = !d.ref;
        s.elem = elem;
        statement(s.body, [...scopes, new Map()], true, fn);
        return;
      }
      case 'ret':
        if (!s.e) return;
        if (s.e.k === 'list') Object.assign(s.e, { k: 'compound', type: fn.type, list: { ...s.e } });
        if (fn.type.kind === 'void') {
          if (ex(s.e, sc).kind === 'void') return;
          throw errAt(s, `${fn.name.trim()}() is void and cannot return a value`);
        }
        value(s.e, sc);
        fits(fn.type, s.e.t, s.e, fn.name);
        return;
      case 'brk': if (!loop) throw errAt(s, '"break" can only be used inside a loop or switch'); return;
      case 'cont': if (!loop || loop === 'switch') throw errAt(s, '"continue" can only be used inside a loop'); return;
      case 'switch': {
        const t = value(s.e, sc), seen = new Map();
        if (!isNumber(t) || t.kind === 'float') throw errAt(s, 'switch works with whole numbers and characters, not with text or float');
        const scopes = [...sc, new Map()];
        for (const c of s.cases) {
          if (c.test) {
            const from = value(c.test, sc);
            if (isText(from)) throw errAt(c.test, 'switch works with whole numbers and characters, not with text or float');
            if (c.test.c === undefined) throw errAt(c.test, 'After "case" stands a fixed number, a character or a const');
            if (seen.has(c.test.c)) throw errAt(c, `Two "case" lines have the same value (see line ${seen.get(c.test.c)})`);
            seen.set(c.test.c, c.line);
          }
          for (const x of c.body) statement(x, scopes, loop || 'switch', fn);
        }
        return;
      }
      case 'empty': return;
    }
  }

  // ---------- the whole program ----------
  // Order matters in C++: a function may only use the globals above it
  const order = item => item.line * 1000 + (item.col || 0);
  frame = null;
  for (const item of program.items) {
    if (item.k !== 'decl') { define(item, [], globalScope); continue; }
    for (const d of item.items) {
      const v = declareVariable(d, [], globalScope, 'g');
      v.order = order(d);
      if (functions.has(d.name)) throw errAt(d, `"${d.name}" is used for a variable and a function`);
    }
  }
  for (const fn of functions.values()) {
    frame = { slots: 0, order: order(fn) };
    const scope = new Map();
    for (const prm of fn.params) {
      let t = prm.type;
      if (t.kind === 'void') throw errAt(prm, 'A variable cannot be void');
      if (t.kind === 'class') needInclude(t, prm);
      const wasArray = !!prm.dims;
      if (prm.dims) {
        const inner = prm.dims.slice(1);
        if (inner.length) t = arrayType({ ...prm, dims: inner }, t, []);
        // char text[] and char *text are the same thing
        if (t.char) t = prm.isConst ? T.cstr : { ...T.cstr, name: 'char*' };
        else t = arrayOf(t, undefined);
      }
      prm.t = t;
      prm.wasArray = wasArray;
      const readOnlyText = prm.readOnlyText || (wasArray && prm.isConst && t.kind === 'cstr');
      const byReference = prm.ref && !prm.isConst && (isNumber(t) || t.kind === 'string' || t.kind === 'cstr');
      if (prm.init) { value(prm.init, []); fits(t, prm.init.t, prm.init, prm.name); }
      const v = declare(scope, {
        name: prm.name, t, where: 'l', isConst: prm.isConst && !(wasArray && t.kind === 'cstr'), ref: byReference, pointer: prm.pointer,
        readOnlyText, isParameter: true, wasArray, line: prm.line, col: prm.col
      });
      prm.v = v;
      prm.byReference = byReference;
    }
    statement(fn.body, [scope], false, fn);
    fn.slots = frame.slots;
  }
  for (const needed of ['setup', 'loop']) {
    const fn = functions.get(needed);
    if (!fn) {
      const other = [...functions.values()].find(f => f.name.toLowerCase() === needed);
      if (other) throw errAt(other, `Write "${needed}" in small letters, not "${other.name}"`);
      throw new CodeError(`Every sketch needs a "void ${needed}() { }" function`, 1, 1);
    }
    if (fn.type.kind !== 'void' || fn.params.length) throw errAt(fn, `Write "void ${needed}() {": ${needed}() takes nothing and returns nothing`);
  }

  if (avr) {
    const bytes = globalSlots.reduce((sum, v) => sum + (v.progmem || v.c !== undefined || v.library || v.t.n === undefined && v.t.kind === 'array' ? 0 : sizeOf(T, v.t)), 0);
    if (bytes > AVR_RAM) {
      warnings.push({ key: 'ram', tpl: 'The variables need {bytes} bytes, but the {board} has only {ram} bytes of RAM: this sketch does not fit on the real board.', vars: { bytes, board: profile.label, ram: AVR_RAM } });
    }
  }
  return {
    board, label: profile.label, avr, T, libs, warnings,
    items: program.items.filter(item => item.k === 'decl'), libraryGlobals: [...usedGlobals.values()],
    funcs: functions, nGlobals: globalSlots.length, statics: globalSlots.filter(v => v.where === 's').map(v => v.slot),
    globalVars: globalSlots.filter(v => v.where === 'g' && !v.library)
      .map(v => ({ name: v.name, slot: v.slot, type: v.t.name, array: v.t.kind === 'array', isConst: v.isConst, t: v.t }))
  };
}
