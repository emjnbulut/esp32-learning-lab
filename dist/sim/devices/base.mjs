// What every part model is built from. A device adds its elements to the solver when it is created,
// reacts to the solved voltages, takes inputs from the person and tells the 3D bench its state.
import { pinsOf } from '../circuit.mjs';
import { W } from '../warnings.mjs';

// Results of react(): a chip output on a plain signal net changed / the solver has to run again.
export const SIGNAL = 1, SOLVE = 2;

// Brightness as the eye sees it. A lamp that switches many times inside 40 ms (multiplexing, software PWM)
// has an average brightness; a lamp that blinks slowly shows its present state.
const WINDOW = 20000;
export class Persistence {
  constructor() {
    this.value = 0;
    this.last = 0;     // time of the last change
    this.start = 0;    // start of the present window
    this.sum = 0;      // brightness * time inside this window
    this.changes = 0;
    this.average = 0;  // of the window before
    this.changesBefore = 0;
  }
  roll(t) {
    if (t < this.start + WINDOW) return;
    if (t >= this.start + 3 * WINDOW) { // nothing happened for a while
      this.average = this.value;
      this.start = this.last = Math.floor(t / WINDOW) * WINDOW;
      this.sum = this.changes = this.changesBefore = 0;
      return;
    }
    while (t >= this.start + WINDOW) {
      const end = this.start + WINDOW;
      this.average = (this.sum + this.value * (end - this.last)) / WINDOW;
      this.changesBefore = this.changes;
      this.sum = this.changes = 0;
      this.start = this.last = end;
    }
  }
  set(value, t) {
    if (value === this.value) return;
    this.roll(t);
    this.sum += this.value * Math.max(0, t - this.last);
    this.last = Math.max(t, this.last);
    this.value = value;
    this.changes++;
  }
  read(t) {
    this.roll(t);
    if (this.changes + this.changesBefore < 3) return this.value;
    const sum = this.average * WINDOW + this.sum + this.value * Math.max(0, t - this.last);
    return sum / (WINDOW + Math.max(0, t - this.start));
  }
}

// A digital output of a chip or module: pulled to the chip's own supply, to its ground, or released.
// When nothing but inputs hang on its net, the solver is not needed: the net just takes the level.
export class Output {
  constructor(device, pin, { vcc = 'VCC', gnd = 'GND', high = 50, low = 50, drop = 0, rise = 0 } = {}) {
    this.device = device;
    this.key = device.key(pin);
    this.level = null;
    this.vccKey = device.key(vcc);
    this.gndKey = device.key(gnd);
    this.gHigh = 1 / high;
    this.gLow = 1 / low;
    this.hi = device.V(pin, vcc, -drop, null); // drop: what the driver keeps for itself (L293D)
    this.lo = device.V(pin, gnd, rise, null);
    this.hi.driver = this.lo.driver = this;
    this.node = -1;       // set by the simulator
    this.signal = false;  // set by the simulator: true = no solver needed
    device.sim.outputs.push(this);
  }
  // returns 0, SIGNAL or SOLVE
  set(level) {
    if (level === this.level) return 0;
    this.level = level;
    this.hi.g = level === 1 ? this.gHigh : 0;
    this.lo.g = level === 0 ? this.gLow : 0;
    if (!this.signal) return SOLVE;
    this.device.sim.pending.push(this);
    return SIGNAL;
  }
  // called for signal nets after all chips have seen the present levels
  apply() {
    const { V, driven } = this.device.sim.engine;
    V[this.node] = this.level === 1 ? V[this.vccNode] + this.hi.v : this.level === 0 ? V[this.gndNode] + this.lo.v : 0;
    driven[this.node] = this.level === null ? 0 : 1;
  }
}

export class Device {
  // Digital inputs of a chip: react() is called when one of them changes, even if nothing had to be solved
  static watch = [];
  // true if the chip must see every single edge, however short
  static edges = false;
  // First values of the controls; they live in sim.inputs[id], where the 2D lab reads them too
  static inputs() { return null; }

  constructor(sim, part) {
    this.sim = sim;
    this.part = part;
    this.id = part.id;
    this.type = part.type;
    this.attrs = part.attrs || {};
    this.in = sim.inputs[part.id] || {};
    this.node = {};
    this.lastLevel = {};
  }
  key(pin) { return this.id + ':' + pin; }

  // ---------- elements (resistances in ohms, null = switched off) ----------
  add(element) {
    element.part = this.id;
    this.sim.elements.push(element);
    return element;
  }
  R(a, b, ohms, extra) { return this.add({ t: 'R', a: this.key(a), b: this.key(b), g: ohms ? 1 / ohms : 0, i: 0, ...extra }); }
  V(a, b, v, ohms, extra) { return this.add({ t: 'V', a: this.key(a), b: this.key(b), v, g: ohms ? 1 / ohms : 0, i: 0, ...extra }); }
  D(a, k, vf, ohms, extra) { return this.add({ t: 'D', a: this.key(a), k: this.key(k), vf, g: 1 / ohms, i: 0, ...extra }); }
  // Supply pins of a module: it works from `min` volts on and draws `milliamps` at 5 V
  supply(vcc, gnd, min, milliamps) {
    this.vcc = vcc;
    this.gnd = gnd;
    this.minVolts = min;
    this.load = this.R(vcc, gnd, 5000 / milliamps, { meter: true, load: true });
  }
  setLoad(milliamps) {
    const g = milliamps / 5000;
    if (Math.abs(g - this.load.g) < 1e-7) return 0;
    this.load.g = g;
    return SOLVE;
  }
  // Switch a contact; returns SOLVE if it moved
  setG(element, g) {
    if (element.g === g) return 0;
    element.g = g;
    return SOLVE;
  }

  // ---------- after the simulator has numbered the nets ----------
  bind() {
    for (const [name] of pinsOf(this.part)) this.node[name] = this.sim.nodeIndex(this.key(name));
  }
  volts(pin) { return this.sim.engine.V[this.node[pin]]; }
  connected(pin) { return this.sim.engine.driven[this.node[pin]] === 1; }
  supplyVolts() {
    const { V, driven } = this.sim.engine, p = this.node[this.vcc], m = this.node[this.gnd];
    return driven[p] && driven[m] ? V[p] - V[m] : 0;
  }
  // parts without supply pins (a keypad, a lamp) are always ready
  powered() { return !this.vcc || this.supplyVolts() >= this.minVolts; }
  // logic level of an input pin: 1, 0, or null while nothing drives it
  level(pin) {
    const n = this.node[pin], { V, driven } = this.sim.engine;
    if (!driven[n]) return null;
    return V[n] - (this.gnd ? V[this.node[this.gnd]] : 0) > this.sim.vcc * 0.45 ? 1 : 0;
  }
  // Compares with the last call: 'rise', 'fall' or ''
  edge(pin) {
    const now = this.level(pin), before = this.lastLevel[pin];
    if (now === null) return '';
    this.lastLevel[pin] = now;
    return before === now || before === undefined ? '' : now ? 'rise' : 'fall';
  }
  // The board pin that suits this module
  get rail() { return this.sim.profile.avr ? '5V' : this.minVolts > 3.3 ? 'VIN' : '3V3'; }
  // true if the module has its supply, otherwise a warning says what is missing
  needPower() {
    if (this.powered()) return true;
    const volts = this.supplyVolts(), { sim, rail } = this;
    if (volts > 1) this.warn('power', W.lowPower, { have: volts.toFixed(1), need: this.minVolts, rail });
    else if (sim.profile.avr && sim.board && this.node[this.vcc] === sim.nodeIndex(sim.board.id + ':VIN')) this.warn('power', W.vinOutput);
    else if (volts < -1) this.warn('power', W.swappedPower, { vcc: this.vcc, gnd: this.gnd });
    else this.warn('power', W.noPower, { vcc: this.vcc, gnd: this.gnd, rail });
    return false;
  }
  warn(key, text, vars) { this.sim.warn(key + ':' + this.id, text, { part: this.id, ...vars }); }

  // ---------- behaviour, overridden by the parts ----------
  // The voltages changed. commit=false while the simulator only tries the HIGH part of a PWM signal:
  // then a chip may switch its outputs but must not count clock edges. Returns 0, SIGNAL or SOLVE.
  react() { return 0; }
  // One consistent solution is ready (once per change, at time t): lamps, meters, warnings
  settled() {}
  // A control was moved to `value` at time t
  set(key, value) { this.in[key] = value; this.sim.touch(); }
  // t = present time in µs
  state() { return {}; }
}
// react() and settled() of the base class do nothing; the simulator skips devices that keep them
export const reacts = device => device.react !== Device.prototype.react;
export const settles = device => device.settled !== Device.prototype.settled;
