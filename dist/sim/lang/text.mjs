// Text: char buffers, number formatting as Print and String do it, and printf.
import { CodeError } from './types.mjs';

// A pointer into a char buffer, for example the result of strtok() or buf + 3.
export class CharPtr {
  constructor(array, offset) {
    this.array = array;
    this.offset = offset;
  }
}

// One character takes one element. Codes 128..255 are stored as a signed char, like on the chip; characters above
// 255 (for example the Turkish letter for "sh") keep their code: the real chip needs two bytes for them.
const toElement = code => (code < 256 ? (code << 24) >> 24 : code);
const toCode = element => (element < 0 ? element + 256 : element);
export const codesOf = text => Array.from({ length: text.length }, (_, i) => toElement(text.charCodeAt(i)));

export function textOf(array, from = 0, max = Infinity) {
  let text = '';
  const end = Math.min(array.length, from + max);
  for (let i = from; i < end && array[i] !== 0; i++) text += String.fromCharCode(toCode(array[i]));
  return text;
}

// Any value of a text type -> JS string
export function asText(v) {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined || v === 0) return '';
  if (v instanceof CharPtr) return textOf(v.array, v.offset);
  return Array.isArray(v) ? textOf(v) : String(v);
}

export function movePointer(v, by) {
  if (v instanceof CharPtr) return new CharPtr(v.array, v.offset + by);
  if (Array.isArray(v)) return new CharPtr(v, by);
  return new CharPtr([...codesOf(asText(v)), 0], by);
}
export function pointerDistance(a, b) {
  const at = v => (v instanceof CharPtr ? v.offset : 0);
  return at(a) - at(b);
}
export function charAt(v, i) {
  if (typeof v === 'string') return i >= 0 && i < v.length ? toElement(v.charCodeAt(i)) : 0;
  if (v instanceof CharPtr) return v.array[v.offset + i] ?? 0;
  return v?.[i] ?? 0;
}

// Copies text into a char buffer. `size` limits it (snprintf, strncpy); without it a text that is too long is an
// error here, because on the real chip it silently overwrites other variables.
export function writeText(target, text, node, { size = Infinity, terminate = true } = {}) {
  const array = target instanceof CharPtr ? target.array : target;
  const start = target instanceof CharPtr ? target.offset : 0;
  if (!Array.isArray(array)) {
    throw new CodeError('This text is not a char array, so nothing can be written into it', node.line, node.col);
  }
  const length = Math.min(text.length, size - (terminate ? 1 : 0));
  const room = array.length - start;
  if (length + (terminate ? 1 : 0) > room) {
    const name = node.args?.[0]?.name || node.name || 'buffer';
    throw new CodeError(`The text needs ${length + 1} places (with the closing zero), but "${name}" has ${Math.max(0, room)}`,
      node.line, node.col);
  }
  for (let i = 0; i < length; i++) array[start + i] = toElement(text.charCodeAt(i));
  if (terminate) array[start + length] = 0;
}

// ---------- numbers as text ----------

// Print::printFloat() of the AVR core, step by step in 32-bit floats, so the last digits match the real Uno.
function printFloat32(v, digits) {
  if (Number.isNaN(v)) return 'nan';
  if (!Number.isFinite(v)) return 'inf';
  if (Math.abs(v) > 4294967040) return 'ovf';
  const f = Math.fround;
  const sign = v < 0 ? '-' : '';
  let number = Math.abs(v), rounding = 0.5;
  for (let i = 0; i < digits; i++) rounding = f(rounding / 10);
  number = f(number + rounding);
  const whole = Math.floor(number);
  let rest = f(number - f(whole)), text = sign + whole + (digits > 0 ? '.' : '');
  for (let i = 0; i < digits; i++) {
    rest = f(rest * 10);
    const digit = Math.trunc(rest);
    text += digit;
    rest = f(rest - digit);
  }
  return text;
}

// dtostrf() of the AVR library: at most 8 significant digits, zeros after them.
export function dtostrf(v, width, digits, float32) {
  let text;
  if (Number.isNaN(v)) text = 'nan';
  else if (!Number.isFinite(v)) text = v > 0 ? 'inf' : '-inf';
  else {
    digits = Math.max(0, Math.min(60, digits));
    const before = v === 0 ? 1 : Math.floor(Math.log10(Math.abs(v))) + 1;
    text = float32 && before + digits > 8
      ? Number(v.toPrecision(8)).toFixed(Math.max(0, Math.min(digits, 8 - before))).padEnd(0)
      : v.toFixed(digits);
    const shown = text.includes('.') ? text.length - text.indexOf('.') - 1 : 0;
    if (shown < digits) text += (shown ? '' : '.') + '0'.repeat(digits - shown);
  }
  return width < 0 ? text.padEnd(-width) : text.padStart(width);
}

// How Serial.print() and every other Print object (LCD, OLED) shows a value; arg = base or number of decimals.
export function fmtValue(v, t, arg) {
  if (t.kind === 'string' || t.kind === 'cstr') return asText(v);
  if (t.kind === 'float') {
    const digits = arg === undefined ? 2 : Math.max(0, Math.min(100, Number(arg)));
    if (t.bits === 32) return printFloat32(v, digits);
    if (!Number.isFinite(v)) return Number.isNaN(v) ? 'nan' : v > 0 ? 'inf' : '-inf';
    return v.toFixed(digits);
  }
  if (t.char && arg === undefined) return String.fromCharCode(v & 255);
  if (arg !== undefined && arg !== 10 && arg >= 2 && arg <= 36) {
    // Print turns every number into unsigned long first: -1 in HEX is FFFFFFFF, also for a 16-bit int
    const n = Number(v);
    return (n < 0 ? n >>> 0 : n).toString(arg).toUpperCase();
  }
  return String(typeof v === 'boolean' ? Number(v) : v);
}

// How String(value, arg) and text + value show a number. Two real differences to print(): letters of HEX are small,
// and on the Uno a float is padded to (decimals + 2) characters.
export function fmtString(v, t, arg) {
  if (t.kind === 'float' && t.bits === 32) return dtostrf(v, (arg ?? 2) + 2, arg ?? 2, true);
  if (t.kind === 'int' && !t.char && arg !== undefined && arg !== 10 && arg >= 2 && arg <= 36) {
    const n = Number(v);
    return (n < 0 ? (t.bits <= 16 ? n & 65535 : n >>> 0) : n).toString(arg);
  }
  return fmtValue(v, t, arg);
}

// ---------- printf ----------
const SPEC = /%([-+ 0#]*)(\*|\d*)(?:\.(\*|\d+))?(hh|h|ll|l|z)?([a-zA-Z%])/g;
function layout(text, flags, width, isNumber) {
  if (text.length >= width) return text;
  if (flags.includes('-')) return text.padEnd(width);
  if (flags.includes('0') && isNumber) {
    const sign = /^[-+]/.test(text) ? text[0] : '';
    return sign + text.slice(sign.length).padStart(width - sign.length, '0');
  }
  return text.padStart(width);
}
// Decimals like the C library: a value exactly in the middle (7.25 with one decimal) goes to the even digit, 7.2.
// toFixed() would always go up. Only a value that ends exactly there in binary counts as the middle, 2.675 does not.
function fixed(v, digits) {
  const scaled = Math.abs(v) * 10 ** digits, low = Math.floor(scaled);
  const isMiddle = scaled - low === 0.5 && Number.isInteger(v * 2 ** (digits + 1));
  if (!isMiddle || low % 2) return v.toFixed(digits);
  return (v < 0 ? '-' : '') + (low / 10 ** digits).toFixed(digits);
}
// %.2d means at least two digits
const digitsOf = (text, precision) => (precision === undefined ? text : text.replace(/[\da-f]+$/i, digits => digits.padStart(precision, '0')));
function render(conversion, flags, width, precision, value) {
  let text, isNumber = true;
  switch (conversion) {
    case 'd': case 'i': case 'u': text = digitsOf(String(value), precision); break;
    case 'o': text = digitsOf(value.toString(8), precision); break;
    case 'x': text = (flags.includes('#') && value ? '0x' : '') + digitsOf(value.toString(16), precision); break;
    case 'X': text = (flags.includes('#') && value ? '0X' : '') + digitsOf(value.toString(16).toUpperCase(), precision); break;
    case 'c': text = String.fromCharCode(value & 255); isNumber = false; break;
    case 's': text = precision === undefined ? value : value.slice(0, precision); isNumber = false; break;
    case 'e': case 'E': text = value.toExponential(precision ?? 6).replace(/e([+-])(\d)$/, 'e$10$2'); break;
    case 'g': text = String(Number(value.toPrecision(precision ?? 6))); break;
    default: text = Number.isFinite(value) ? fixed(value, precision ?? 6) : String(value).toLowerCase();
  }
  if (flags.includes('+') && 'dif'.includes(conversion) && value >= 0) text = '+' + text;
  else if (flags.includes(' ') && 'dif'.includes(conversion) && value >= 0) text = ' ' + text;
  // a precision switches the 0 flag off for whole numbers
  return layout(text, precision !== undefined && 'diuoxX'.includes(conversion) ? flags.replace('0', '') : flags, Number(width || 0), isNumber);
}

// printf for the 32-bit boards. args: [{v, t}]
export function printf(format, args) {
  let i = 0;
  return asText(format).replace(SPEC, (all, flags, width, precision, length, conversion) => {
    if (conversion === '%') return '%';
    if (width === '*') width = args[i++]?.v;
    if (precision === '*') precision = args[i++]?.v;
    if (precision !== undefined) precision = Number(precision);
    const v = args[i++]?.v ?? (conversion === 's' ? '' : 0);
    if (conversion === 's') return render('s', flags, width, precision, asText(v));
    if ('diuoxXc'.includes(conversion)) {
      const n = Math.trunc(Number(v)) || 0;
      const unsigned = conversion !== 'd' && conversion !== 'i' && conversion !== 'c' && n < 0;
      return render(conversion, flags, width, precision, unsigned ? n >>> 0 : n);
    }
    return render(conversion, flags, width, precision, Number(v));
  });
}

// sprintf on the Uno. The arguments are a row of 16-bit pieces there: %d takes one piece, %ld takes two. A long shown
// with %d therefore gives its low half and shifts everything after it, exactly like on the chip. %f prints "?".
export function printfAvr(format, args, warn) {
  const pieces = [];
  for (const { v, t } of args) {
    if (t.kind === 'float') {
      const bits = new Uint32Array(new Float32Array([v]).buffer)[0];
      pieces.push(bits & 65535, bits >>> 16);
    } else if (t.kind === 'int' && t.bits > 16) {
      const n = Number(v) >>> 0;
      pieces.push(n & 65535, n >>> 16);
      if (t.bits === 64) pieces.push(Math.floor(Number(v) / 2 ** 32) & 65535, Math.floor(Number(v) / 2 ** 48) & 65535);
    } else if (t.kind === 'int' || t.kind === 'bool') pieces.push(Number(v) & 65535);
    else pieces.push(asText(v));
  }
  const word = () => {
    const piece = pieces.shift();
    return typeof piece === 'number' ? piece : 0;
  };
  return asText(format).replace(SPEC, (all, flags, width, precision, length, conversion) => {
    if (conversion === '%') return '%';
    if (width === '*') width = word();
    if (precision === '*') precision = word();
    if (precision !== undefined) precision = Number(precision);
    if (conversion === 's') {
      const piece = pieces.shift();
      if (typeof piece === 'string') return render('s', flags, width, precision, piece);
      warn?.('printf-s', '%s in sprintf() needs text: a number there prints random characters.', {});
      return '';
    }
    if ('diuoxXc'.includes(conversion)) {
      let n = word();
      if (length === 'l' || length === 'll') n += word() * 65536;
      if (length === 'll') n += word() * 2 ** 32 + word() * 2 ** 48;
      const bits = length === 'l' ? 32 : length === 'll' ? 64 : 16;
      if ((conversion === 'd' || conversion === 'i') && n >= 2 ** (bits - 1)) n -= 2 ** bits;
      return render(conversion, flags, width, precision, n);
    }
    word();
    word();
    warn?.('printf-f', 'sprintf() on the Uno cannot print float: %f gives only "?". Use dtostrf(value, width, decimals, buffer) or Serial.print(value, decimals).', {});
    return layout('?', flags, Number(width || 0), false);
  });
}
