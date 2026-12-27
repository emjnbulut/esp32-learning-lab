// The board itself and the simple parts: lamps, resistors, switches, transistors, motors on two wires.
import { LED_COLORS } from '../circuit.mjs';
import { BOARDS } from '../boards.mjs';
import { W } from '../warnings.mjs';
import { Device, Persistence, SOLVE } from './base.mjs';

const CONTACT = 1 / 0.05; // a closed contact
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const LED_FULL = 0.010;   // 10 mA counts as full brightness
const RGB_VF = { R: 1.9, G: 2.4, B: 2.6 };

export function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------- boards ----------
export class Board extends Device {
  constructor(sim, part) {
    super(sim, part);
    const board = this.board = BOARDS[part.type];
    this.active = sim.board === part; // a second board has power but runs no sketch
    if (this.active) this.rails = board.rails.map(r => this.V(r.pin, board.gnd[0], r.v, 0.5, { src: r.pin }));
    this.lamp = new Persistence();
  }
  state(t) {
    const { sim } = this, running = sim.powered && this.active;
    const lamp = running ? sim.builtinLed(t) : 0;
    if (this.type === 'esp32') return { power: running, led2: lamp };
    return { power: running, led13: lamp, tx: running && t < sim.txUntil ? 1 : 0, rx: running && t < sim.rxUntil ? 1 : 0 };
  }
}

// ---------- lamps ----------
// Every LED chip is a diode with a lamp: key is what the old log and the state use ('led1', 'rgb:R')
class Lamp {
  constructor(device, key, element) {
    this.key = key;
    this.element = element;
    this.glow = new Persistence();
    device.sim.lamps.push(this);
  }
}
export class Led extends Device {
  constructor(sim, part) {
    super(sim, part);
    const { vf } = LED_COLORS[part.attrs.color] || LED_COLORS.red;
    this.lamp = new Lamp(this, this.id, this.D('A', 'C', vf, 5, { led: this.id, meter: true }));
  }
  state(t) { return { b: this.lamp.glow.read(t) }; }
}
export class Rgb extends Device {
  constructor(sim, part) {
    super(sim, part);
    const anode = part.attrs.common === 'anode';
    this.lamps = ['R', 'G', 'B'].map(c => new Lamp(this, this.id + ':' + c,
      this.D(anode ? 'COM' : c, anode ? c : 'COM', RGB_VF[c], 5, { led: this.id, channel: c, meter: true })));
  }
  state(t) {
    const [r, g, b] = this.lamps.map(l => l.glow.read(t));
    return { r, g, b };
  }
}
export class Seg7 extends Device {
  constructor(sim, part) {
    super(sim, part);
    const anode = part.attrs.common === 'anode', { vf } = LED_COLORS[part.attrs.color] || LED_COLORS.red;
    this.lamps = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'].map(s => new Lamp(this, this.id + ':' + s,
      this.D(anode ? 'COM.1' : s, anode ? s : 'COM.1', vf, 8, { led: this.id, channel: s, meter: true })));
  }
  state(t) {
    const segs = {};
    for (const lamp of this.lamps) segs[lamp.element.channel] = lamp.glow.read(t);
    return { segs };
  }
}
export const brightness = amps => clamp(amps / LED_FULL, 0, 1);

// ---------- resistors, diodes, capacitors, transistors ----------
export class Resistor extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.R('1', '2', Number(part.attrs.ohms) || 220, { meter: true, plain: true });
  }
}
export class Diode extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.junction = this.D('A', 'K', 0.7, 0.2, { meter: true });
  }
  state() { return { on: this.sim.average(this.junction) > 1e-5 }; }
}
// A capacitor is a voltage source that remembers its voltage. While it charges or discharges the simulator
// solves the circuit in small time steps; with no current left it costs nothing.
export class Capacitor extends Device {
  static ESR = 0.3;
  constructor(sim, part) {
    super(sim, part);
    this.farads = (Number(part.attrs.uf) || 100) * 1e-6;
    this.charge = 0; // volts across it
    this.source = this.V('+', '-', 0, Capacitor.ESR, { meter: true });
    this.step = 100;
    this.waiting = false;
  }
  settled(t) {
    const amps = this.sim.average(this.source);
    if (this.volts('-') - this.volts('+') > 0.5 && Math.abs(this.charge) > 0.5) this.warn('cap-reversed', W.capReversed);
    if (Math.abs(amps) < 2e-6 || this.waiting) return;
    this.waiting = true;
    this.step = clamp(this.step, 50, 8000);
    this.sim.schedule(t + this.step, now => this.advance(now, this.step));
  }
  // One backward-Euler step: solve with the resistance dt/C in series, then take over the new voltage
  advance(now, micros) {
    const { sim, source } = this, dt = micros * 1e-6;
    this.waiting = false;
    source.g = 1 / (Capacitor.ESR + dt / this.farads);
    sim.touch(now);
    sim.refresh(true, true);
    const change = sim.average(source) * dt / this.farads;
    this.charge += change;
    source.v = this.charge;
    source.g = 1 / Capacitor.ESR;
    this.step = Math.abs(change) < 0.02 ? micros * 2 : Math.abs(change) > 0.2 ? micros / 2 : micros;
    sim.touch(now);
  }
}
export class Npn extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.q = this.add({ t: 'Q', b: this.key('B'), c: this.key('C'), e: this.key('E'), beta: 100, i: 0, meter: true });
  }
  state() {
    const on = this.sim.transistorOn(this.q);
    return { on };
  }
}
export class Battery9V extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.cell = this.V('+', '-', 9, 1.5, { meter: true, battery: true });
  }
  settled() {
    if (Math.abs(this.cell.i) > 1.5) this.warn('battery-short', W.batteryShort);
  }
}

// ---------- switches and knobs ----------
export class Button extends Device {
  static inputs() { return { down: false, ev: [] }; }
  constructor(sim, part) {
    super(sim, part);
    this.contactEl = this.R('L1', 'R1', null, { meter: true });
  }
  // A real contact bounces for a few milliseconds after every press and release
  contact(t) {
    const { ev } = this.in;
    let last = null;
    for (let i = ev.length - 1; i >= 0; i--) if (ev[i].t <= t) { last = ev[i]; break; }
    if (!last) return false;
    const dt = t - last.t;
    if (this.attrs.bounce && dt < last.dur) return hash(Math.floor(dt / 500), Math.round(last.t)) < 0.5 ? !last.down : last.down;
    return last.down;
  }
  set(key, value, t) {
    const down = !!value;
    if (key !== 'down' || this.in.down === down) return;
    this.in.down = down;
    const { ev } = this.in, dur = 2000 + hash(ev.length, this.sim.seed) * 4000;
    ev.push({ t, down, dur });
    if (ev.length > 40) ev.shift();
    this.move(t);
    if (!this.attrs.bounce) return;
    for (let at = 500; at < dur; at += 500) this.sim.schedule(t + at, now => this.move(now));
    this.sim.schedule(t + dur, now => this.move(now));
  }
  move(t) {
    if (this.setG(this.contactEl, this.contact(t) ? CONTACT : 0)) this.sim.touch(t);
  }
  state() { return { down: this.in.down }; }
}
export class SlideSwitch extends Device {
  static inputs(attrs) { return { pos: Number(attrs.pos) ? 1 : 0 }; }
  constructor(sim, part) {
    super(sim, part);
    this.first = this.R('C', '1', null);
    this.second = this.R('C', '2', null);
    this.move();
  }
  move() {
    this.first.g = this.in.pos ? 0 : CONTACT;
    this.second.g = this.in.pos ? CONTACT : 0;
  }
  set(key, value) {
    this.in.pos = Number(value) ? 1 : 0;
    this.move();
    this.sim.touch();
  }
  state() { return { pos: this.in.pos }; }
}
// A small ball closes the contact while the switch stands upright
export class Tilt extends Device {
  static inputs(attrs) { return { tilted: !!attrs.tilted }; }
  constructor(sim, part) {
    super(sim, part);
    this.ball = this.R('1', '2', this.in.tilted ? null : 0.05);
  }
  set(key, value, t) {
    const tilted = !!value;
    if (tilted === this.in.tilted) return;
    this.in.tilted = tilted;
    // the rolling ball makes and breaks the contact a few times
    const steps = [1, 0, 1, 0, 1];
    steps.forEach((flip, i) => this.sim.schedule(t + i * 1500, now => {
      if (this.setG(this.ball, (flip ? !this.in.tilted : this.in.tilted) ? CONTACT : 0)) this.sim.touch(now);
    }));
  }
  state() { return { tilted: this.in.tilted }; }
}
export class Pot extends Device {
  static inputs(attrs) { return { pos: attrs.pos ?? 0.5 }; }
  constructor(sim, part) {
    super(sim, part);
    this.ohms = Number(part.attrs.ohms) || 10000;
    this.low = this.R('GND', 'SIG', 1, { plain: true });
    this.high = this.R('SIG', 'VCC', 1, { plain: true, meter: true });
    this.turn();
  }
  turn() {
    this.low.g = 1 / Math.max(1, this.ohms * this.in.pos);
    this.high.g = 1 / Math.max(1, this.ohms * (1 - this.in.pos));
  }
  set(key, value) {
    this.in.pos = clamp(Number(value) || 0, 0, 1);
    this.turn();
    this.sim.touch();
  }
  state() { return { pos: this.in.pos }; }
}
// Two-legged light and temperature sensors: just resistors that change
export class Photoresistor extends Device {
  static inputs(attrs) { return { light: attrs.light ?? 0.5 }; }
  static ohms = light => 100000 * Math.pow(0.005, light); // 100 kΩ in the dark, 500 Ω in bright light
  constructor(sim, part) {
    super(sim, part);
    this.track = this.R('1', '2', Photoresistor.ohms(this.in.light), { plain: true, meter: true });
  }
  set(key, value) {
    this.in.light = clamp(Number(value) || 0, 0, 1);
    this.track.g = 1 / Photoresistor.ohms(this.in.light);
    this.sim.touch();
  }
  state() { return { light: this.in.light }; }
}
export class Thermistor extends Device {
  static inputs(attrs) { return { temp: attrs.temp ?? 24 }; }
  // 10 kΩ at 25 °C, B = 3950: warmer means less resistance
  static ohms = celsius => 10000 * Math.exp(3950 * (1 / (celsius + 273.15) - 1 / 298.15));
  constructor(sim, part) {
    super(sim, part);
    this.bead = this.R('1', '2', Thermistor.ohms(this.in.temp), { plain: true, meter: true });
  }
  set(key, value) {
    this.in.temp = clamp(Number(value) || 0, -40, 125);
    this.bead.g = 1 / Thermistor.ohms(this.in.temp);
    this.sim.touch();
  }
  state() { return { temp: this.in.temp }; }
}

// ---------- sound and motion on two wires ----------
export class Buzzer extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.coil = this.R('+', '-', 120, { buzzer: true, meter: true });
    this.active = part.attrs.kind === 'active'; // has its own oscillator: any steady current makes it beep
    this.f = 0;
    this.high = false;
    this.rose = -Infinity;
    this.period = 0;
  }
  settled(t) {
    const { sim } = this, amps = Math.abs(this.coil.i), high = amps > 0.005;
    // a pin with a PWM or tone signal that changes the current through this buzzer sets the pitch
    let f = sim.pitchOf(this.coil);
    if (!f && high && this.active) f = 2300;
    if (!this.active && !f) {
      // the sketch moves the membrane itself: measure the time between two rising edges
      if (high && !this.high) {
        const period = t - this.rose;
        this.rose = t;
        this.period = period > 0 && period < 33000 ? period : 0;
        if (this.period) sim.schedule(t + this.period * 3, now => { if (now - this.rose >= this.period * 2.5) { this.period = 0; this.play(0, now); } });
      }
      if (this.period) f = Math.round(1e6 / this.period);
    }
    this.high = high;
    this.play(f, t);
  }
  play(f, t) {
    if (f && this.f && Math.abs(f - this.f) / this.f < 0.02) return; // the same note
    if (f === this.f) return;
    this.f = f;
    this.sim.logBuzzer(this.id, f, t);
  }
  state() { return { f: this.sim.powered ? this.f : 0 }; }
}

// A small brushed motor. Its speed follows the average voltage with the inertia of the fan.
export class Motor extends Device {
  static OHMS = 20;       // about 250 mA at 5 V with the fan
  static START = 1.0;     // below this voltage friction wins
  constructor(sim, part) {
    super(sim, part);
    this.coil = this.R('+', '-', Motor.OHMS, { meter: true });
    this.from = this.target = 0;
    this.since = 0;
  }
  bind() {
    super.bind();
    const { sim } = this;
    const other = sim.devices.filter(d => d.type === 'diode' || d.type === 'l293d');
    const a = sim.node(this.key('-')), k = sim.node(this.key('+'));
    this.protected = other.some(d => (d.type === 'diode' ? sim.node(d.key('A')) === a && sim.node(d.key('K')) === k
      : ['1Y', '2Y', '3Y', '4Y'].some(y => [a, k].includes(sim.node(d.key(y))))));
  }
  settled(t) {
    const { sim } = this, volts = sim.average(this.coil) * Motor.OHMS;
    const pin = sim.pinSupplying(this.node['+'], this.node['-'], 0.03);
    let target = Math.abs(volts) < Motor.START ? 0 : Math.sign(volts) * clamp((Math.abs(volts) - 0.6) / 4.4, 0, 1);
    if (pin !== null) { // 40 mA cannot start a motor that needs more than 200 mA
      target = 0;
      this.warn('motor-pin', W.motorPin, { pin });
    } else if (target && !this.protected && sim.throughTransistor(this)) this.warn('flyback', W.flyback);
    if (Math.abs(target - this.target) < 0.005) return;
    this.from = this.speed(t);
    this.since = t;
    this.target = target;
  }
  speed(t) { return this.target + (this.from - this.target) * Math.exp(-(t - this.since) / 180000); }
  state(t) {
    const speed = this.speed(t);
    return { speed: Math.abs(speed) < 0.01 ? 0 : speed };
  }
}
export { SOLVE };
