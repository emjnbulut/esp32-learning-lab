// Helpers for the library objects
import { fmtValue, printf } from '../arduino.mjs';
import { W } from '../warnings.mjs';

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const int = v => Math.trunc(Number(v)) || 0;

// What print(), println() and printf() send, as text
export function printed(method, args, ctx) {
  const types = ctx.types || [];
  if (method === 'printf') return printf(String(args[0]), args.slice(1).map((v, i) => ({ v, t: types[i + 1] })));
  const text = args.length ? fmtValue(args[0], types[0], args[1]) : '';
  return method === 'println' ? text + '\r\n' : text;
}
// write(65), write("text") or write(buffer, length) -> byte codes
export function bytesOf(args) {
  const [v, count] = args;
  if (typeof v === 'string') return Array.from(v.slice(0, count ?? v.length), c => c.charCodeAt(0) & 255);
  return Array.isArray(v) ? v.slice(0, count ?? v.length).map(c => c & 255) : [int(v) & 255];
}
// A class whose print functions all end in write_(text)
export const Printing = Base => class extends Base {
  print(args, ctx) { return this.text(printed('print', args, ctx)); }
  println(args, ctx) { return this.text(printed('println', args, ctx)); }
  printf(args, ctx) { return this.text(printed('printf', args, ctx)); }
};

// The part of this type whose leg is joined with a pin of the board
export function partOn(host, type, leg, pin) {
  host.ensure();
  const io = host.io[int(pin)];
  return (io && host.devices.find(d => d.type === type && d.node[leg] === io.node)) || null;
}
// Finds the part a library object works with: legs = {CLK: 4, DIO: 5}, the pins the sketch gave.
// Returns it when everything is right; otherwise warns about the first thing that is wrong and returns null.
export function partFor(host, type, what, legs, { quiet = false } = {}) {
  host.ensure();
  const wanted = Object.entries(legs), parts = host.devices.filter(d => d.type === type);
  const right = (d, [leg, pin]) => d.node[leg] === host.io[pin]?.node;
  let best = null, bestScore = -1;
  for (const d of parts) {
    const score = wanted.filter(w => right(d, w)).length;
    if (score > bestScore) best = d, bestScore = score;
  }
  if (best && bestScore === wanted.length) return best.powered() || quiet ? (best.powered() ? best : null) : (best.needPower(), null);
  if (quiet) return null;
  if (!best) {
    host.warn('missing:' + type, W.noSuchPart, { what });
    return null;
  }
  const [leg, pin] = wanted.find(w => !right(best, w));
  const real = (host.pinsAt[best.node[leg]] || [])[0];
  if (real === undefined || best.node[leg] === host.floating) best.warn('leg', W.legOpen, { leg, pin: host.pinName(pin) ?? pin });
  else best.warn('leg', W.wrongPin, { leg, pin: host.pinName(pin) ?? pin, real: host.pinName(real) });
  return null;
}
