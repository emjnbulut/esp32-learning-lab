// Sensor modules and input modules on small boards. Analog outputs are voltage dividers between the supply pins,
// digital outputs are comparators that pull a line to ground, as on the real boards.
import { W } from '../warnings.mjs';
import { Device, Output, SOLVE } from './base.mjs';
import { hash } from './basic.mjs';

const CONTACT = 1 / 0.05;
const clamp01 = v => Math.min(1, Math.max(0, Number(v) || 0));

class Module extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.on = false;
  }
  react() {
    const on = this.powered();
    if (on === this.on) return 0;
    this.on = on;
    return this.update() | this.powerChanged(on);
  }
  powerChanged() { return 0; }
  // Brings the elements in line with the inputs and the supply; returns SOLVE if one of them changed
  update() { return 0; }
  set(key, value, t) {
    this.in[key] = this.clean(key, value);
    if (this.update(t)) this.sim.touch(t);
  }
  clean(key, value) { return value; }

  // An analog output: `ratio` of the supply voltage, from a divider of 10 kΩ
  divider(pin, ohms = 10000) {
    const parts = { up: this.R(this.vcc, pin, ohms / 2), down: this.R(pin, this.gnd, ohms / 2), ohms };
    return parts;
  }
  setRatio(divider, ratio) {
    const r = Math.min(0.995, Math.max(0.005, ratio));
    return this.setG(divider.up, 1 / (divider.ohms * (1 - r))) | this.setG(divider.down, 1 / (divider.ohms * r));
  }
  // A comparator output (LM393): 10 kΩ up to the supply, a transistor down to ground
  comparator(pin) {
    this.R(this.vcc, pin, 10000);
    return this.R(pin, this.gnd, null);
  }
  pull(comparator, low) { return this.setG(comparator, low && this.on ? 1 / 50 : 0); }
}

// ---------- modules of the first version ----------
export class LdrModule extends Device {
  static inputs(attrs) { return { light: attrs.light ?? 0.5 }; }
  static ohms = light => Math.round(50000 * Math.pow(0.04, light));
  constructor(sim, part) {
    super(sim, part);
    this.track = this.R('VCC', 'SIG', LdrModule.ohms(this.in.light), { plain: true, meter: true });
    this.R('SIG', 'GND', 10000, { plain: true });
  }
  set(key, value) {
    this.in.light = clamp01(value);
    this.track.g = 1 / LdrModule.ohms(this.in.light);
    this.sim.touch();
  }
  state() { return { light: this.in.light }; }
}
export class Dht11 extends Device {
  static inputs(attrs) { return { temp: attrs.temp ?? 24, hum: attrs.hum ?? 50 }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2.5, 1);
    this.R('VCC', 'DATA', 10000, { plain: true });
  }
  set(key, value) {
    this.in[key] = key === 'temp' ? Math.max(-40, Math.min(125, Number(value))) : Math.max(0, Math.min(100, Number(value)));
  }
  state() { return { temp: this.in.temp, hum: this.in.hum }; }
}
export class Pir extends Module {
  static inputs(attrs) { return { motion: !!attrs.motion }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2.5, 0.1);
    this.out = this.V('OUT', 'GND', 0, null);
  }
  clean(key, value) { return !!value; }
  update() {
    const v = this.in.motion ? 3.3 : 0; // the module has its own 3.3 V regulator
    const changed = this.setG(this.out, this.on ? 1 / 20 : 0) || this.out.v !== v;
    this.out.v = v;
    return changed ? SOLVE : 0;
  }
  state() { return { motion: this.in.motion }; }
}
export class Relay extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2.5, 2);
    this.R('VCC', 'IN', 1000, { plain: true });
    this.on = false;
  }
  react() {
    const vcc = this.supplyVolts(), input = this.volts('IN') - this.volts('GND');
    const on = vcc > 2.5 && this.connected('IN') && (this.attrs.activeLow !== false ? input < 1.2 : input > 2.0);
    if (on === this.on) return 0;
    this.on = on;
    return this.setLoad(on ? 72 : 2); // the coil
  }
  settled(t) {
    if (Boolean(this.sim.relays[this.id]) !== this.on) this.sim.logRelay(this.id, this.on, t);
  }
  state() { return { on: this.on }; }
}

// ---------- analog sensors ----------
export class Tmp36 extends Module {
  static inputs(attrs) { return { temp: attrs.temp ?? 24 }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2.5, 0.1);
    this.out = this.V('OUT', 'GND', 0, null);
  }
  clean(key, value) { return Math.max(-40, Math.min(125, Number(value) || 0)); }
  update() {
    const v = 0.5 + this.in.temp * 0.01; // 10 mV per degree, 0.5 V at 0 °C
    const changed = this.setG(this.out, this.on ? 1 / 200 : 0) || this.out.v !== v;
    this.out.v = v;
    return changed ? SOLVE : 0;
  }
  settled() {
    // turned round, the chip gets its supply backwards and becomes very hot
    if (this.connected('VCC') && this.connected('GND') && this.volts('GND') - this.volts('VCC') > 1) this.warn('power', W.swappedPower, { vcc: 'VCC', gnd: 'GND' });
  }
  state() { return { temp: this.in.temp }; }
}
class AnalogSensor extends Module {
  static key = 'level';
  static start = 0;
  static supply = ['VCC', 'GND', 2.5, 4];
  static analog = 'AO';
  static digital = null;
  static inputs(attrs) { return { [this.key]: attrs[this.key] ?? this.start }; }
  constructor(sim, part) {
    super(sim, part);
    const { supply, analog, digital, digitalOhms } = new.target;
    this.supply(...supply);
    this.line = this.divider(analog, digitalOhms);
    if (digital) this.trigger = this.comparator(digital);
    this.update();
  }
  clean(key, value) { return clamp01(value); }
  get value() { return this.in[this.constructor.key]; }
  update() {
    return this.setRatio(this.line, this.ratio(this.value)) | (this.trigger ? this.pull(this.trigger, this.low(this.value)) : 0);
  }
  state() { return { [this.constructor.key]: this.value }; }
}
export class Water extends AnalogSensor {
  static supply = ['+', '-', 2.5, 2];
  static analog = 'S';
  ratio(level) { return 0.62 * Math.sqrt(level); } // rises quickly with the first centimetre of water
}
export class Soil extends AnalogSensor {
  static key = 'moist';
  static start = 0.6;
  static digital = 'DO';
  ratio(moist) { return 1 - 0.75 * moist; }
  low(moist) { return moist > 0.5; }
}
export class Flame extends AnalogSensor {
  static key = 'flame';
  static digital = 'DO';
  ratio(flame) { return 0.98 - 0.93 * flame; }
  low(flame) { return flame > 0.3; }
}
export class Gas extends AnalogSensor {
  static key = 'ppm';
  static start = 0.1;
  static supply = ['VCC', 'GND', 4.5, 150]; // the heater needs 5 V and 150 mA
  static digital = 'DO';
  ratio(ppm) { return 0.08 + 0.75 * ppm; }
  low(ppm) { return ppm > 0.5; }
}
// A microphone: the analog output swings around the middle, wider for louder sound
export class Sound extends Module {
  static inputs(attrs) { return { level: attrs.level ?? 0.1, clap: false }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2.5, 4);
    this.line = this.divider('AO');
    this.quiet = this.comparator('DO');
    this.quiet.g = 0;
    this.samplePin = 'AO';
    this.clapAt = -Infinity;
    this.loudUntil = -Infinity;
  }
  loudness(t) {
    const since = t - this.clapAt;
    return Math.max(this.in.level, since >= 0 && since < 300000 ? Math.exp(-since / 60000) : 0);
  }
  // called for every analogRead() of the output
  sample(t) {
    const wave = hash(Math.floor(t / 60), 7) * 2 - 1;
    if (this.setRatio(this.line, 0.5 + 0.46 * wave * this.loudness(t))) this.sim.touch(t);
  }
  set(key, value, t) {
    if (key === 'level') this.in.level = clamp01(value);
    if (key === 'clap') {
      this.in.clap = !!value;
      if (value) {
        this.clapAt = t;
        this.sim.schedule(t + 90000, now => this.move(now));
      }
    }
    this.move(t);
  }
  // DO goes HIGH while the sound is above the threshold of the small screw on the board
  update(t = this.sim.t) { return this.pull(this.quiet, this.loudness(t) < 0.4); }
  move(t) { if (this.update(t)) this.sim.touch(t); }
  state(t) { return { level: this.loudness(t) }; }
}

// ---------- digital sensors ----------
export class Touch extends Module {
  static inputs(attrs) { return { down: !!attrs.down }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2, 0.1);
    this.out = new Output(this, 'SIG', { high: 100, low: 100 });
  }
  update() { return this.out.set(this.on ? (this.in.down ? 1 : 0) : null); }
  set(key, value, t) {
    this.in.down = !!value;
    this.sim.outputsChanged(this.update(), t);
  }
  state() { return { down: this.in.down }; }
}
export class IrObstacle extends Module {
  static inputs(attrs) { return { near: !!attrs.near }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2.8, 25);
    this.out = this.comparator('OUT');
  }
  clean(key, value) { return !!value; }
  update() { return this.pull(this.out, this.in.near); }
  state() { return { near: this.in.near }; }
}

// HC-SR04: a pulse of 10 µs on TRIG starts a measurement; ECHO stays HIGH for the time the sound travels
export class Hcsr04 extends Module {
  static watch = ['TRIG'];
  static edges = true;
  static inputs(attrs) { return { cm: attrs.cm ?? 60 }; }
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 4, 15);
    this.echo = new Output(this, 'ECHO', { high: 400, low: 400 });
    this.pings = 0;
    this.busyUntil = 0;
    this.trigAt = null;
  }
  clean(key, value) { return Math.max(0, Number(value) || 0); }
  update() { return 0; }
  powerChanged(on) {
    this.busyUntil = 0;
    return this.echo.set(on ? 0 : null);
  }
  react(commit) {
    const result = super.react();
    if (!commit) return result;
    const edge = this.edge('TRIG'), t = this.sim.t;
    if (edge === 'rise') this.trigAt = t;
    if (edge === 'fall' && this.trigAt !== null && this.on && t - this.trigAt >= 4 && t >= this.busyUntil) this.ping(t);
    return result;
  }
  ping(t) {
    this.pings++;
    const { cm } = this.in;
    const start = t + 460;                    // eight pulses of 40 kHz go out first
    const travel = cm > 0 && cm <= 400 ? cm * 58 : 38000; // no echo at all: the module gives up after 38 ms
    this.busyUntil = start + travel;
    this.sim.schedule(start, now => this.answer(1, now));
    this.sim.schedule(start + travel, now => this.answer(0, now));
  }
  answer(level, t) {
    if (!this.on) return;
    this.sim.outputsChanged(this.echo.set(level), t);
  }
  // pulseIn() on pin p got no answer: say why, if this sensor has something to do with it
  explainSilence(p) {
    const { sim } = this, node = sim.io[p].node, name = sim.pinName(p);
    const touches = ['TRIG', 'ECHO'].some(pin => (sim.pinsAt[this.node[pin]] || []).length);
    if (!touches && node !== this.node.ECHO) return;
    if (!this.needPower()) return;
    if (node === this.node.TRIG) this.warn('swapped', W.echoSwapped, { pin: name });
    else if (node !== this.node.ECHO) this.warn('no-echo', W.echoPin, { pin: name });
    else if (!this.pings) this.warn('no-trig', W.noTrigger);
  }
  state() { return { cm: this.in.cm, pings: this.pings }; }
}

// ---------- things to turn and press ----------
export class Joystick extends Device {
  static inputs(attrs) { return { x: attrs.x ?? 0.5, y: attrs.y ?? 0.5, down: !!attrs.down }; }
  constructor(sim, part) {
    super(sim, part);
    this.vcc = '5V';
    this.gnd = 'GND';
    this.minVolts = 2.5;
    this.axes = {};
    for (const [key, pin] of [['x', 'VRX'], ['y', 'VRY']]) {
      this.axes[key] = { low: this.R('GND', pin, 1, { plain: true }), high: this.R(pin, '5V', 1, { plain: true, meter: true }) };
      this.turn(key);
    }
    this.button = this.R('SW', 'GND', this.in.down ? 0.05 : null);
  }
  turn(key) {
    this.axes[key].low.g = 1 / Math.max(5, 10000 * this.in[key]);
    this.axes[key].high.g = 1 / Math.max(5, 10000 * (1 - this.in[key]));
  }
  set(key, value, t) {
    if (key === 'down') {
      this.in.down = !!value;
      this.button.g = value ? CONTACT : 0;
    } else if (this.axes[key]) {
      this.in[key] = clamp01(value);
      this.turn(key);
    }
    this.sim.touch(t);
  }
  state() { return { x: this.in.x, y: this.in.y, down: this.in.down }; }
}
export class KeypadPart extends Device {
  static KEYS = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
  static inputs() { return { key: null }; }
  constructor(sim, part) {
    super(sim, part);
    // every key joins one row wire with one column wire
    this.contacts = KeypadPart.KEYS.map((key, i) => this.R('R' + (Math.floor(i / 4) + 1), 'C' + (i % 4 + 1), null));
  }
  set(key, value, t) {
    this.in.key = value === null || value === undefined || value === false ? null : String(value);
    this.contacts.forEach((contact, i) => { contact.g = KeypadPart.KEYS[i] === this.in.key ? 1 / 100 : 0; });
    this.sim.touch(t);
  }
  state() { return { key: this.in.key }; }
}
// KY-040: two contacts to ground, one a quarter turn later than the other. In every click position both are open.
export class Encoder extends Device {
  static QUARTER = 1500;
  static inputs(attrs) { return { steps: Number(attrs.steps) || 0, down: !!attrs.down }; }
  constructor(sim, part) {
    super(sim, part);
    for (const pin of ['CLK', 'DT']) this.R('+', pin, 10000);
    this.contacts = { CLK: this.R('CLK', 'GND', null), DT: this.R('DT', 'GND', null), SW: this.R('SW', 'GND', this.in.down ? 0.05 : null) };
    this.busyUntil = 0;
  }
  move(pin, closed, t) { if (this.setG(this.contacts[pin], closed ? CONTACT : 0)) this.sim.touch(t); }
  // steps: how many clicks to turn now, positive = clockwise
  set(key, value, t) {
    if (key === 'down') {
      this.in.down = !!value;
      this.move('SW', this.in.down, t);
      return;
    }
    if (key !== 'steps') return;
    const clicks = Math.max(-50, Math.min(50, Math.trunc(Number(value) || 0)));
    this.in.steps += clicks;
    const [first, second] = clicks > 0 ? ['CLK', 'DT'] : ['DT', 'CLK']; // clockwise: CLK goes LOW first
    let at = Math.max(t, this.busyUntil);
    for (let i = 0; i < Math.abs(clicks); i++) {
      for (const [pin, closed] of [[first, true], [second, true], [first, false], [second, false]]) {
        this.sim.schedule(at, now => this.move(pin, closed, now));
        at += Encoder.QUARTER;
      }
      at += Encoder.QUARTER;
    }
    this.busyUntil = at;
  }
  state() { return { steps: this.in.steps, down: this.in.down }; }
}
