// Motors with their own electronics: they follow the signals of the board at their own speed.
import { W } from '../warnings.mjs';
import { Device } from './base.mjs';

// SG90: the width of a pulse is the wanted angle. The motor inside needs its time to get there.
const PULSE_0 = 544, PULSE_180 = 2400;
export class Servo extends Device {
  static watch = ['SIG'];
  static edges = true;
  static DEGREES_PER_SECOND = 600;
  constructor(sim, part) {
    super(sim, part);
    this.supply('V+', 'GND', 3, 8);
    this.R('SIG', 'GND', 100000);
    this.from = this.target = 90; // where the last sketch left it
    this.since = 0;
    this.speed = 0;
    this.width = 0;     // of the present pulses in µs, 0 = none
    this.roseAt = null;
    this.moving = false;
  }
  get rail() { return this.sim.profile.avr ? '5V' : 'VIN'; }
  angle(t) {
    const way = this.target - this.from, done = Math.max(0, t - this.since) * this.speed / 1e6;
    return Math.abs(way) <= done ? this.target : this.from + Math.sign(way) * done;
  }
  react(commit) {
    const volts = this.supplyVolts(), speed = volts < this.minVolts ? 0 : Servo.DEGREES_PER_SECOND * Math.min(1, (volts - 1.5) / 3);
    if (Math.abs(speed - this.speed) > 20 || (speed === 0) !== (this.speed === 0)) this.go(this.target, speed);
    if (!commit) return 0;
    const width = this.pulseWidth();
    if (width && width !== this.width) this.go((Math.min(PULSE_180, Math.max(PULSE_0, width)) - PULSE_0) * 180 / (PULSE_180 - PULSE_0), speed);
    this.width = width;
    if (width) this.checkPower(volts);
    return 0;
  }
  // From the Servo library, from analogWrite(), or measured between two edges of a hand-made pulse
  pulseWidth() {
    const { sim } = this;
    for (const p of sim.pinsAt[this.node.SIG] || []) {
      const pin = sim.pins[p];
      if (pin?.mode !== 'OUTPUT') continue;
      if (pin.servo) return pin.servo;
      if (pin.duty === null) continue;
      this.warn('servo-pwm', W.servoAnalogWrite, { pin: sim.pinName(p) });
      return pin.duty * 1e6 / sim.pwmHz(p);
    }
    const edge = this.edge('SIG');
    if (edge === 'rise') this.roseAt = sim.t;
    if (edge === 'fall' && this.roseAt !== null) {
      const width = sim.t - this.roseAt;
      this.roseAt = null;
      if (width > 300 && width < 3000) return width;
    }
    return this.width;
  }
  checkPower(volts) {
    if (volts < this.minVolts) this.needPower();
    else if (volts < 4) this.warn('servo-weak', W.servoWeak, { have: volts.toFixed(1), rail: this.rail });
  }
  go(target, speed) {
    const t = Math.max(this.sim.t, this.since), now = this.angle(t);
    this.from = now;
    this.since = t;
    this.speed = speed;
    this.target = speed || this.width ? target : now;
    if (Math.abs(target - now) < 0.5 || !speed) return;
    this.arrival = t + Math.abs(target - now) / speed * 1e6;
    if (this.moving) return;
    this.moving = true;
    this.sim.changedLoad(this);
    this.sim.schedule(this.arrival + 50000, now => this.rest(now));
  }
  rest(t) {
    if (t < this.arrival) {
      this.sim.schedule(this.arrival + 50000, now => this.rest(now));
      return;
    }
    this.moving = false;
    this.sim.changedLoad(this);
  }
  milliamps() { return this.powered() && this.moving ? 180 : 8; }
  state(t) { return { angle: this.angle(t) }; }
}

// 28BYJ-48 behind a ULN2003 board. The four coils pull the rotor to four directions a quarter of an electrical turn
// apart; 512 electrical turns are one turn of the shaft. The field order IN1, IN2, IN3, IN4 (step(+n) with the library
// order IN1, IN3, IN2, IN4) counts as positive, and the 3D model turns clockwise seen from above for positive angles.
const RAD = 180 / Math.PI;
const MAX_SPEED = 90 / 1400;   // electrical degrees per µs: about one full step in 1.4 ms, faster and it loses steps
const SHAFT = 360 / 2048 / 90; // shaft degrees per electrical degree
export class Stepper extends Device {
  static watch = ['IN1', 'IN2', 'IN3', 'IN4'];
  static edges = true;
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 4, 5);
    this.coils = [false, false, false, false];
    this.rotor = 45;       // electrical angle, counts on over full turns
    this.pull = null;      // direction of the magnetic field, null = no field
    this.since = 0;
    this.late = this.opposed = 0;
  }
  // How far the rotor has followed the field
  position(t) {
    if (this.pull === null) return this.rotor;
    const way = this.way(), done = Math.max(0, t - this.since) * MAX_SPEED;
    return this.rotor + Math.sign(way) * Math.min(Math.abs(way), done);
  }
  // Shortest way to the field. Exactly opposite there is no direction to turn to: the rotor only trembles.
  way() {
    const way = ((this.pull - this.rotor + 180) % 360 + 360) % 360 - 180;
    return Math.abs(way) > 178 ? 0 : way;
  }
  react(commit) {
    if (!commit) return 0;
    const { coils, sim } = this, on = this.powered();
    let changed = false;
    for (let i = 0; i < 4; i++) {
      const energised = on && this.level(Stepper.watch[i]) === 1;
      if (energised !== coils[i]) changed = true;
      coils[i] = energised;
    }
    if (!changed) {
      if (!on && this.level('IN1') === 1) this.needPower();
      return 0;
    }
    const t = sim.t, held = t - this.since, next = this.position(t);
    if (held > 200) this.judge(Math.abs(this.pull === null ? 0 : this.way()) - Math.abs(next - this.rotor));
    this.rotor = next;
    this.since = t;
    const x = coils[0] - coils[2], y = coils[1] - coils[3];
    this.pull = x || y ? Math.atan2(y, x) * RAD : null;
    this.cancelled = (coils[0] && coils[2]) || (coils[1] && coils[3]);
    sim.changedLoad(this);
    return 0;
  }
  // `rest`: electrical degrees the rotor had still to go when the field moved on
  judge(rest) {
    this.late = rest > 20 ? this.late + 1 : Math.max(0, this.late - 1);
    this.opposed = this.cancelled ? this.opposed + 1 : Math.max(0, this.opposed - 0.5);
    if (this.opposed > 6) this.warn('stepper-order', W.stepperOrder);
    else if (this.late > 12) this.warn('stepper-fast', W.stepperFast);
  }
  milliamps() { return 5 + 80 * this.coils.filter(Boolean).length; }
  state(t) { return { angle: (this.position(t) - 45) * SHAFT, coils: [...this.coils] }; }
}
