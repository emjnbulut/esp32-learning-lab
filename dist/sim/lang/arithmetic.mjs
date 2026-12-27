// The operators of C on numbers that already have the type t of the calculation.
import { CodeError, converter } from './types.mjs';

const OVERFLOW = 'Line {line}: the result {value} does not fit into an int. An int of the Uno holds only -32768 to 32767, so it becomes {result}. Use long, or write L after one of the numbers (1000L * 60).';

const big = (op, signed) => (a, b) => {
  const x = BigInt(Math.trunc(a)), y = BigInt(Math.trunc(b));
  const v = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? x / y : op === '%' ? x % y
    : op === '&' ? x & y : op === '|' ? x | y : op === '^' ? x ^ y : op === '<<' ? x << (y & 63n) : x >> (y & 63n);
  return Number(signed ? BigInt.asIntN(64, v) : BigInt.asUintN(64, v));
};

// How often the shift loop of each chip runs. The Uno counts in one signed byte (a count of -5 shifts nothing), the ESP32
// looks only at the lowest five bits.
const avrCount = b => ((b & 255) > 128 ? 0 : b & 255);
function shift(op, t) {
  const left = op === '<<', to = converter(t);
  if (!t.avr) return left ? (a, b) => to(a << b) : t.signed ? (a, b) => a >> b : (a, b) => a >>> b;
  if (left) return (a, b) => { b = avrCount(b); return b > 31 ? 0 : to(a << b); };
  return t.signed ? (a, b) => a >> Math.min(avrCount(b), 31) : (a, b) => { b = avrCount(b); return b > 31 ? 0 : a >>> b; };
}

// n: the node (for its line), warn(key, template, vars): what to do when a 16-bit int overflows.
export function arithmetic(op, t, n, warn) {
  if (t.kind === 'float') {
    const f = t.bits === 32 ? Math.fround : v => v;
    switch (op) {
      case '+': return (a, b) => f(a + b);
      case '-': return (a, b) => f(a - b);
      case '*': return (a, b) => f(a * b);
      case '/': return (a, b) => f(a / b);
    }
  }
  if (op === '/' || op === '%') {
    const divide = t.bits === 64 ? big(op, t.signed) : op === '/' ? (a, b) => Math.trunc(a / b) : (a, b) => a % b;
    const to = converter(t);
    return (a, b) => {
      if (b === 0) return divisionByZero(op, a, t, n, warn);
      const v = divide(a, b);
      return t.bits === 16 && v > 32767 ? to(v) : v + 0; // -32768 / -1; + 0 turns -0 into 0
    };
  }
  if (t.bits === 64) {
    const exact = big(op, t.signed);
    if (op === '+' || op === '-' || op === '*') {
      const quick = op === '+' ? (a, b) => a + b : op === '-' ? (a, b) => a - b : (a, b) => a * b;
      return (a, b) => {
        const v = quick(a, b);
        return Number.isSafeInteger(v) && (t.signed || v >= 0) ? v : exact(a, b);
      };
    }
    return exact;
  }
  if (op === '<<' || op === '>>') return shift(op, t);
  if (t.bits === 16 && t.signed) {
    // every other int result is quietly cut; an overflow of + - * is nearly always a bug, so it is explained once
    const overflow = v => {
      const result = (v << 16) >> 16;
      warn('ovf' + n.line, OVERFLOW, { line: n.line, value: v, result });
      return result;
    };
    switch (op) {
      case '+': return (a, b) => { const v = a + b; return v > 32767 || v < -32768 ? overflow(v) : v; };
      case '-': return (a, b) => { const v = a - b; return v > 32767 || v < -32768 ? overflow(v) : v; };
      case '*': return (a, b) => { const v = a * b; return v > 32767 || v < -32768 ? overflow(v) : v + 0; };
    }
  }
  const signed = t.signed;
  switch (op) {
    case '&': return signed ? (a, b) => a & b : (a, b) => (a & b) >>> 0;
    case '|': return signed ? (a, b) => a | b : (a, b) => (a | b) >>> 0;
    case '^': return signed ? (a, b) => a ^ b : (a, b) => (a ^ b) >>> 0;
  }
  if (t.bits === 16) {
    switch (op) {
      case '+': return (a, b) => (a + b) & 65535;
      case '-': return (a, b) => (a - b) & 65535;
      case '*': return (a, b) => (a * b) & 65535;
    }
  }
  switch (op) {
    case '+': return signed ? (a, b) => (a + b) | 0 : (a, b) => (a + b) >>> 0;
    case '-': return signed ? (a, b) => (a - b) | 0 : (a, b) => (a - b) >>> 0;
    case '*': return signed ? (a, b) => Math.imul(a, b) : (a, b) => Math.imul(a, b) >>> 0;
  }
  throw new CodeError('Unknown operator ' + op, n.line, n.col);
}

// The Uno goes on after a division by zero: its division routine leaves these numbers in the registers.
function divisionByZero(op, a, t, n, warn) {
  if (!t.avr) {
    throw new CodeError(op === '/' ? 'Division by zero: the ESP32 would crash here' : 'Division by zero (% 0): the ESP32 would crash here', n.line, n.col);
  }
  warn('div0' + n.line, 'Line {line}: division by zero. The Uno does not stop here, it goes on with a useless number.', { line: n.line });
  if (op === '%') return a;
  return t.signed ? (a < 0 ? 1 : -1) : 2 ** t.bits - 1;
}
