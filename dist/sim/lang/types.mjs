// Types of the sketch language and the conversions between them.
//
// Values while the sketch runs:
//   int, bool, char   JS number that already fits the type (an Uno int is always -32768..32767)
//   float, double     JS number; on the Uno rounded to 32 bits with Math.fround, because double is 4 bytes there
//   String            JS string
//   cstr (char *)     JS string (text in quotes), the array of a char buffer, or a CharPtr into one; null = NULL
//   array             JS array; two dimensions = array of arrays
//   struct            plain object {field: value}
//   class             whatever libs.mjs createObject() returned

export class CodeError extends Error {
  constructor(message, line = 0, col = 0) {
    super(message);
    this.line = line;
    this.col = col;
  }
}

const ty = (kind, bits, signed, name, extra = {}) => ({ kind, bits, signed, name, ...extra });

export const TYPES = {
  void: ty('void', 0, true, 'void'),
  bool: ty('bool', 8, false, 'bool'),
  char: ty('int', 8, true, 'char', { char: true }),
  i8: ty('int', 8, true, 'int8_t'),
  u8: ty('int', 8, false, 'byte'),
  i16: ty('int', 16, true, 'short'),
  u16: ty('int', 16, false, 'unsigned short'),
  i32: ty('int', 32, true, 'int'),
  u32: ty('int', 32, false, 'unsigned long'),
  i64: ty('int', 64, true, 'long long'),
  u64: ty('int', 64, false, 'unsigned long long'),
  float: ty('float', 64, true, 'float', { bytes: 4 }),
  double: ty('float', 64, true, 'double', { bytes: 8 }),
  string: ty('string', 0, true, 'String'),
  cstr: ty('cstr', 0, true, 'const char*')
};

const shared = {
  void: TYPES.void, bool: TYPES.bool, char: TYPES.char, i8: TYPES.i8, u8: TYPES.u8,
  llong: TYPES.i64, ullong: TYPES.u64, string: TYPES.string, cstr: TYPES.cstr
};
const ESP32 = {
  ...shared, short: TYPES.i16, ushort: TYPES.u16, int: TYPES.i32, uint: TYPES.u32, long: TYPES.i32, ulong: TYPES.u32,
  i16: TYPES.i16, u16: TYPES.u16, i32: TYPES.i32, u32: TYPES.u32,
  float: TYPES.float, double: TYPES.double, pointerBytes: 4, stringBytes: 16, aligned: true
};
const avrInt = ty('int', 16, true, 'int', { avr: true });
const avrUint = ty('int', 16, false, 'unsigned int', { avr: true });
const avrLong = ty('int', 32, true, 'long', { avr: true });
const avrUlong = ty('int', 32, false, 'unsigned long', { avr: true });
const AVR = {
  ...shared, short: avrInt, ushort: avrUint, int: avrInt, uint: avrUint, long: avrLong, ulong: avrUlong,
  i16: avrInt, u16: avrUint, i32: avrLong, u32: avrUlong,
  float: ty('float', 32, true, 'float', { bytes: 4 }), double: ty('float', 32, true, 'double', { bytes: 4 }),
  pointerBytes: 2, stringBytes: 6, aligned: false
};
export const typesFor = board => (board === 'uno' || board === 'nano' ? AVR : ESP32);

export const arrayOf = (elem, n) => ({ kind: 'array', elem, n, name: `${elem.name}[${n ?? ''}]` });
export const isNumber = t => t.kind === 'int' || t.kind === 'float' || t.kind === 'bool';
export const isCharArray = t => t.kind === 'array' && t.elem.char === true;
export const isText = t => t.kind === 'string' || t.kind === 'cstr' || isCharArray(t);

// Integer promotion: everything smaller than int is calculated as int.
export function promote(T, t) {
  if (t.kind === 'bool') return T.int;
  if (t.kind !== 'int') return t;
  if (t.bits < T.int.bits || (t.bits === T.int.bits && t.signed)) return T.int;
  return t;
}

// The type C uses for a calculation with these two operands ("usual arithmetic conversions").
export function commonType(T, a, b) {
  if (a.kind === 'float' || b.kind === 'float') {
    return a.name === 'double' || b.name === 'double' ? T.double : T.float;
  }
  a = promote(T, a);
  b = promote(T, b);
  if (a.bits !== b.bits) return a.bits > b.bits ? a : b;
  return a.signed ? b : a;
}

function wrap64(v, signed) {
  if (Number.isSafeInteger(v) && (signed || v >= 0)) return v;
  if (!Number.isFinite(v)) return 0;
  const big = BigInt(Math.trunc(v));
  return Number(signed ? BigInt.asIntN(64, big) : BigInt.asUintN(64, big));
}

// A function that brings any number into the range of type t the way the chip does (cutting the high bits).
export function converter(t) {
  if (t.kind === 'bool') return v => (v !== 0 ? 1 : 0);
  if (t.kind === 'float') return t.bits === 32 ? Math.fround : v => v;
  if (t.kind !== 'int') return v => v;
  switch (t.bits) {
    case 8: return t.signed ? v => (v << 24) >> 24 : v => v & 255;
    case 16: return t.signed ? v => (v << 16) >> 16 : v => v & 65535;
    case 32: return t.signed ? v => v | 0 : v => v >>> 0;
    default: return t.signed ? v => wrap64(v, true) : v => wrap64(v, false);
  }
}

// Does a value of type `from` need converter(to), or does it always fit?
export function needsConversion(from, to) {
  if (to.kind === 'bool') return from.kind !== 'bool';
  if (from.kind === 'bool') return false;
  if (to.kind === 'float') return to.bits === 32 && !(from.kind === 'float' ? from.bits === 32 : from.bits <= 16);
  if (from.kind !== 'int') return true;
  if (from.signed && !to.signed) return true;
  return !from.signed && to.signed ? to.bits <= from.bits : to.bits < from.bits;
}

// Conversion of a value the compiler knows already. A float that is too large stops at the largest number of the type
// there, while the chip cuts bits when it converts at run time.
export function convertConstant(v, from, to) {
  if (from.kind === 'float' && to.kind === 'int') {
    const low = to.signed ? -(2 ** (to.bits - 1)) : 0, high = 2 ** (to.signed ? to.bits - 1 : to.bits) - 1;
    // a division by 0.0 is left to the chip, and its conversion routine gives the lowest long for infinity
    if (to.avr && to.signed && Math.abs(v) === Infinity) return converter(to)(-2147483648);
    v = Number.isNaN(v) ? 0 : Math.max(low, Math.min(high, Math.trunc(v)));
  }
  return converter(to)(v);
}

// General conversion for values that come from outside (library objects, the host): accepts text and booleans too.
export function conv(v, t) {
  switch (t.kind) {
    case 'int': {
      if (typeof v === 'string') v = parseInt(v, 10) || 0;
      const n = Math.trunc(Number(v));
      return converter(t)(Number.isFinite(n) ? n : 0);
    }
    case 'bool': return (typeof v === 'string' ? v.length > 0 : Number(v) !== 0) ? 1 : 0;
    case 'float': {
      const n = typeof v === 'string' ? parseFloat(v) || 0 : Number(v);
      return t.bits === 32 ? Math.fround(n) : n;
    }
    case 'string': return typeof v === 'string' ? v : String(v);
    default: return v;
  }
}

export function sizeOf(T, t) {
  switch (t.kind) {
    case 'array': return (t.n || 0) * sizeOf(T, t.elem);
    case 'struct': {
      let bytes = 0, widest = 1;
      for (const field of t.fields) {
        const size = sizeOf(T, field.type), align = T.aligned ? alignOf(T, field.type) : 1;
        bytes = Math.ceil(bytes / align) * align + size;
        widest = Math.max(widest, align);
      }
      return Math.max(1, Math.ceil(bytes / widest) * widest);
    }
    case 'string': return T.stringBytes;
    case 'cstr': return T.pointerBytes;
    case 'class': return 1;
    default: return Math.max(1, t.bytes ?? t.bits / 8);
  }
}
function alignOf(T, t) {
  if (t.kind === 'array') return alignOf(T, t.elem);
  if (t.kind === 'struct') return Math.max(1, ...t.fields.map(f => alignOf(T, f.type)));
  return Math.min(8, t.kind === 'string' ? 4 : sizeOf(T, t));
}
