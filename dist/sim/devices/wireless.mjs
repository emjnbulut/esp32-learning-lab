// Things that talk to the module through the air: the infrared remote control and the RFID cards.
import { CATALOG } from '../catalog.mjs';
import { W } from '../warnings.mjs';
import { Device } from './base.mjs';

// The 21-key remote of the starter kits. It speaks NEC with address 0x00; these are the command bytes.
export const IR_KEYS = {
  POWER: 0x45, 'VOL+': 0x46, FUNC: 0x47, PREV: 0x44, PLAY: 0x40, NEXT: 0x43, DOWN: 0x07, 'VOL-': 0x15, UP: 0x09,
  0: 0x16, EQ: 0x19, REPT: 0x0d, 1: 0x0c, 2: 0x18, 3: 0x5e, 4: 0x08, 5: 0x1c, 6: 0x5a, 7: 0x42, 8: 0x52, 9: 0x4a
};
// The same remote with other names printed on it
const IR_ALIAS = {
  'ST/REPT': 0x0d, OK: 0x1c, 'CH-': 0x45, CH: 0x46, 'CH+': 0x47, '100+': 0x19, '200+': 0x0d, '-': 0x07, '+': 0x15, 'PLAY/PAUSE': 0x40, 'FUNC/STOP': 0x47
};
export const irCode = name => IR_KEYS[name] ?? IR_ALIAS[name] ?? (Number.isInteger(name) ? name & 255 : null);

// The four bytes of a message as one number: the first bit sent is bit 0
export const necRaw = code => (((255 - code) << 24) | (code << 16) | 0xff00) >>> 0;

export class IrReceiver extends Device {
  static inputs() { return { ir: null }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2.7, 1);
    this.R('VCC', 'OUT', 30000);
    this.line = this.R('OUT', 'GND', null);
    this.last = null;
    this.message = null;  // {code, start, end} for the library
    this.busyUntil = -1;
  }
  set(key, value, t) {
    if (key !== 'ir' || value === null || value === undefined || value === false) return;
    const code = irCode(value);
    if (code === null || t < this.busyUntil || !this.sim.powered || !this.needPower()) return;
    this.in.ir = value;
    // mark and pause lengths in µs: the start, 32 bits with the lowest bit first, one last mark
    const times = [9000, 4500], raw = necRaw(code);
    for (let i = 0; i < 32; i++) times.push(560, (raw >>> i) & 1 ? 1690 : 560);
    times.push(560);
    const start = t;
    this.busyUntil = t + times.reduce((a, b) => a + b, 0);
    const edge = i => now => {
      const mark = i < times.length && i % 2 === 0;
      if (this.setG(this.line, mark && this.powered() ? 1 / 100 : 0)) this.sim.touch(now); // the output is LOW during a mark
      if (i < times.length) this.sim.schedule(now + times[i], edge(i + 1));
      else if (this.powered()) {
        this.last = { name: String(value), code };
        this.message = { code, start, end: now };
      }
    };
    edge(0)(t);
  }
  state(t) { return { last: this.last, blink: t < this.busyUntil }; }
}

// RC522. The library talks to this object; the radio protocol between reader and card is reduced to the states
// a card can be in: idle -> ready (it answered) -> active (its number was read) -> halt (silent until it leaves).
export const CARDS = Object.fromEntries(CATALOG.rfid.controls.card.cards.map(c => [c.id, c.uid.split(' ').map(x => parseInt(x, 16))]));
export class Rc522 extends Device {
  static inputs() { return { card: null }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('3V3', 'GND', 2.5, 15);
    this.card = 'idle';
    this.ready = false; // PCD_Init() was here
  }
  get rail() { return '3V3'; }
  react() {
    if (!this.powered()) this.ready = false;
    return 0;
  }
  settled() {
    const volts = this.supplyVolts();
    if (volts > 3.8) this.warn('supply-high', W.supplyHigh, { v: volts.toFixed(1), max: 3.3 });
  }
  set(key, value) {
    if (key !== 'card') return;
    this.in.card = value && value in CARDS ? value : null;
    this.card = 'idle';
  }
  // The reader calls: is there a new card?
  request() {
    if (!this.ready || !this.in.card || this.card === 'halt') return false;
    if (this.card === 'idle') {
      this.card = 'ready';
      return true;
    }
    this.card = 'idle'; // a card that is already in use is confused by the call and starts again
    return false;
  }
  select() {
    if (!this.ready || !this.in.card || this.card !== 'ready') return null;
    this.card = 'active';
    return CARDS[this.in.card];
  }
  halt() { if (this.in.card && this.card !== 'idle') this.card = 'halt'; }
  state() { return { card: this.in.card }; }
}
