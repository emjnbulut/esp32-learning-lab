// Servo.h, ESP32Servo.h and Stepper.h
import { clamp, int, partFor } from './util.mjs';

const FIRST = 544, LAST = 2400;
export class Servo {
  constructor(host) {
    this.host = host;
    this.pin = null;
    this.min = FIRST;
    this.max = LAST;
    this.us = 1500; // the library starts in the middle
  }
  attach([pin, min, max]) {
    const { host } = this;
    if (!host.gpioOk(pin, 'attach')) return 0;
    if (this.pin === null) host.servoCount++;
    else if (this.pin !== int(pin)) host.servoPulse(this.pin, 0);
    this.pin = int(pin);
    this.min = min === undefined ? FIRST : int(min);
    this.max = max === undefined ? LAST : int(max);
    this.us = clamp(this.us, this.min, this.max);
    host.servoPulse(this.pin, this.us);
    partFor(host, 'servo', 'Servo', { SIG: this.pin });
    return 1;
  }
  detach() {
    if (this.pin === null) return;
    this.host.servoCount--;
    this.host.servoPulse(this.pin, 0);
    this.pin = null;
  }
  attached() { return this.pin !== null; }
  // up to 543 it is an angle, from 544 on a pulse width
  write([value]) {
    const v = Number(value);
    this.writeMicroseconds([v < FIRST ? this.min + Math.trunc((this.max - this.min) * clamp(int(v), 0, 180) / 180) : v]);
  }
  writeMicroseconds([us]) {
    this.us = clamp(int(us), this.min, this.max);
    if (this.pin !== null) this.host.servoPulse(this.pin, this.us);
  }
  readMicroseconds() { return this.pin === null ? 0 : this.us; }
  read() { return Math.trunc((this.us + 1 - this.min) * 180 / (this.max - this.min)); }
  setPeriodHertz() {}
}

// The library blocks while the motor turns. Its patterns belong to the pin order IN1, IN3, IN2, IN4.
const STEPS = { 2: [[0, 1], [1, 1], [1, 0], [0, 0]], 4: [[1, 0, 1, 0], [0, 1, 1, 0], [0, 1, 0, 1], [1, 0, 0, 1]] };
export class Stepper {
  constructor(host, args) {
    this.host = host;
    [this.perTurn, ...this.pins] = args.map(int);
    this.pattern = STEPS[this.pins.length] || STEPS[4];
    this.pause = 0;
    this.last = 0;
    this.number = 0;
    this.checked = false;
    for (const p of this.pins) if (host.gpioOk(p, 'Stepper')) host.drive(p, 0);
  }
  setSpeed([rpm]) { this.pause = 60e6 / this.perTurn / Math.max(1e-3, Number(rpm)); }
  *step([count]) {
    const { host } = this, forward = count > 0;
    this.check();
    for (let left = Math.abs(int(count)); left > 0; left--) {
      const wait = this.last + this.pause - host.clock;
      if (wait > 0) yield* host.spend(wait);
      this.last = host.clock;
      this.number += forward ? 1 : -1;
      const levels = this.pattern[((this.number % 4) + 4) % 4];
      this.pins.forEach((p, i) => {
        if (host.profile.gpioPin[p] !== undefined) host.drive(p, levels[i]);
        host.clock += 4;
      });
    }
  }
  // Is there a motor on these pins? The order does not matter here: the motor shows a wrong one itself.
  check() {
    if (this.checked || this.pins.length < 4) return;
    this.checked = true;
    const { host, pins } = this, nodes = pins.map(p => host.io[p]?.node);
    const right = host.devices.some(d => d.type === 'stepper' && [1, 2, 3, 4].every(i => nodes.includes(d.node['IN' + i])) && d.powered());
    if (!right) partFor(host, 'stepper', 'Stepper', { IN1: pins[0], IN3: pins[1], IN2: pins[2], IN4: pins[3] });
  }
  version() { return 5; }
}
