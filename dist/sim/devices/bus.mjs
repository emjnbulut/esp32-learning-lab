// Parts on the I²C bus. They answer only at their address, and only while power, SDA and SCL are right.
import { W } from '../warnings.mjs';
import { Device } from './base.mjs';

export class I2cDevice extends Device {
  static address = 0;
  constructor(sim, part, { min = 2.7, milliamps = 5 } = {}) {
    super(sim, part);
    this.supply('VCC', 'GND', min, milliamps);
    // the small resistors on every module that keep both lines HIGH
    this.R('VCC', 'SDA', 10000);
    this.R('VCC', 'SCL', 10000);
    this.on = false;
  }
  get address() { return this.constructor.address; }
  react() {
    const on = this.powered();
    if (on !== this.on) {
      this.on = on;
      if (on) this.reset();
    }
    return 0;
  }
  // Power came back: everything is as after switching on
  reset() {}
  // Bytes that follow the address. Return false to refuse them (NACK).
  receive() {}
  // `count` bytes for the board
  send(count) { return new Array(count).fill(0xff); }
}

// The pins the bus uses now: fixed on an Uno, free to choose on an ESP32
export const busPins = sim => sim.i2cPins || sim.profile.i2c;

// Every device that hears this address
export function i2cFind(sim, address) {
  sim.ensure();
  const { sda, scl } = busPins(sim), found = [];
  for (const device of sim.devices) {
    if (!(device instanceof I2cDevice) || device.address !== address || !device.powered()) continue;
    if (device.node.SDA === sim.io[sda].node && device.node.SCL === sim.io[scl].node) found.push(device);
  }
  // a line that something holds LOW stops the whole bus
  if (found.length && (!sim.levelOf(sda) || !sim.levelOf(scl))) return [];
  if (found.length > 1) sim.warn('i2c-same:' + address, W.i2cSame, { a: found[0].id, b: found[1].id, address: hex(address) });
  return found;
}
export const hex = n => '0x' + n.toString(16).toUpperCase().padStart(2, '0');

// Nothing answered: explain what is wrong with the parts that could have been meant.
// types: part types the library is made for, null = whatever has this address
export function i2cExplain(sim, address, types, what) {
  const { sda, scl } = busPins(sim), names = { sda: sim.pinName(sda), scl: sim.pinName(scl) };
  const devices = sim.devices.filter(d => d instanceof I2cDevice && (types ? types.includes(d.type) : d.address === address));
  if (!devices.length) {
    if (types && what) sim.warn('missing:' + types[0], W.noSuchPart, { what });
    return;
  }
  for (const device of devices) {
    if (!device.needPower()) continue;
    const at = pin => (device.node[pin] === sim.io[sda].node ? 'sda' : device.node[pin] === sim.io[scl].node ? 'scl' : '');
    if (at('SDA') === 'scl' && at('SCL') === 'sda') device.warn('i2c-swapped', W.i2cSwapped, names);
    else if (at('SDA') !== 'sda' || at('SCL') !== 'scl') device.warn('i2c-wires', W.i2cWires, names);
    else if (device.address !== address) device.warn('i2c-address', W.i2cAddress, { want: hex(address), have: hex(device.address) });
  }
}

// The bus of a library: takes the two pins with their pull-ups, as Wire.begin() does
export function i2cBegin(sim, sda, scl) {
  if (sda !== undefined && scl !== undefined && !sim.profile.avr && Number(sda) >= 0) sim.i2cPins = { sda: Number(sda), scl: Number(scl) };
  const pins = busPins(sim);
  for (const p of [pins.sda, pins.scl]) {
    if (!sim.io[p]) return false;
    sim.pin(p).mode = 'INPUT_PULLUP';
    sim.io[p].bus = true;
    sim.pinChanged(p, sim.pin(p));
  }
  return true;
}

// ---------- MPU-6050 ----------
const GRAVITY = 9.80665;
const TURN_US = 100000; // a new tilt is reached within a tenth of a second
export class Mpu6050 extends I2cDevice {
  static inputs(attrs) { return { roll: attrs.roll ?? 0, pitch: attrs.pitch ?? 0 }; }
  constructor(sim, part) {
    super(sim, part, { min: 2.5, milliamps: 4 });
    this.R('AD0', 'GND', 4700);
    this.from = { ...this.in };
    this.movedAt = -Infinity;
    this.reset();
  }
  // AD0 HIGH moves the sensor to the second address
  get address() { return this.level('AD0') === 1 ? 0x69 : 0x68; }
  reset() {
    this.registers = new Uint8Array(128);
    this.registers[0x6b] = 0x40; // asleep after power-on
    this.registers[0x75] = 0x68; // WHO_AM_I
    this.pointer = 0;
  }
  set(key, value, t) {
    if (key !== 'roll' && key !== 'pitch') return;
    const now = this.pose(t);
    this.from = { roll: now.roll, pitch: now.pitch };
    this.movedAt = t;
    this.in[key] = Math.max(-180, Math.min(180, Number(value) || 0));
  }
  // Present angles in degrees and turning speed in degrees per second
  pose(t) {
    const share = Math.min(1, Math.max(0, (t - this.movedAt) / TURN_US)), moving = share < 1;
    const between = key => this.from[key] + (this.in[key] - this.from[key]) * share;
    const speed = key => (moving ? (this.in[key] - this.from[key]) / (TURN_US / 1e6) : 0);
    return { roll: between('roll'), pitch: between('pitch'), rollSpeed: speed('roll'), pitchSpeed: speed('pitch') };
  }
  // {accel:[x,y,z] in g, gyro:[x,y,z] in °/s, celsius}, with the small noise of the real chip
  measure(t = this.sim.clock) {
    if (this.registers[0x6b] & 0x40) return { accel: [0, 0, 0], gyro: [0, 0, 0], celsius: 36.53 };
    const { roll, pitch, rollSpeed, pitchSpeed } = this.pose(t), rad = Math.PI / 180;
    const noise = size => (this.sim.random() - 0.5) * size;
    return {
      accel: [
        -Math.sin(pitch * rad) + noise(0.006),
        Math.cos(pitch * rad) * Math.sin(roll * rad) + noise(0.006),
        Math.cos(pitch * rad) * Math.cos(roll * rad) + noise(0.006)
      ],
      gyro: [rollSpeed + noise(0.2), pitchSpeed + noise(0.2), noise(0.2)],
      celsius: 27 + noise(0.1)
    };
  }
  // The 14 data registers from 0x3B on, scaled for the chosen ranges
  sample() {
    const { accel, gyro, celsius } = this.measure();
    const perG = 16384 >> ((this.registers[0x1c] >> 3) & 3), perDegree = 131 / 2 ** ((this.registers[0x1b] >> 3) & 3);
    const words = [...accel.map(g => g * perG), (celsius - 36.53) * 340, ...gyro.map(d => d * perDegree)]
      .map(v => Math.max(-32768, Math.min(32767, Math.round(v))));
    words.forEach((w, i) => {
      this.registers[0x3b + i * 2] = (w >> 8) & 255;
      this.registers[0x3c + i * 2] = w & 255;
    });
    return words;
  }
  receive(bytes) {
    if (!bytes.length) return;
    this.pointer = bytes[0] & 127;
    for (let i = 1; i < bytes.length; i++) {
      if (this.pointer !== 0x75) this.registers[this.pointer] = bytes[i];
      this.pointer = (this.pointer + 1) & 127;
    }
  }
  send(count) {
    this.sample();
    return Array.from({ length: count }, () => {
      const value = this.registers[this.pointer];
      this.pointer = (this.pointer + 1) & 127;
      return value;
    });
  }
  state(t) {
    const { roll, pitch } = this.pose(t);
    return { roll, pitch };
  }
}
export { GRAVITY };

// ---------- DS3231 ----------
const bcd = n => ((Math.floor(n / 10) << 4) | (n % 10));
const fromBcd = b => (b >> 4) * 10 + (b & 15);
export class Ds3231 extends I2cDevice {
  static address = 0x68;
  static START = Date.UTC(2027, 0, 15, 10, 8, 30) / 1000; // the clock always starts here, so that runs can be repeated
  constructor(sim, part) {
    super(sim, part, { min: 2.3, milliamps: 1 });
    this.base = Ds3231.START; // seconds since 1970 at the time `at`
    this.at = 0;
    this.pointer = 0;
  }
  // the coin cell keeps the time running without the 5 V
  seconds(t = this.sim.clock) { return this.base + Math.floor((t - this.at) / 1e6); }
  adjust(seconds, t = this.sim.clock) {
    this.base = seconds;
    this.at = t;
  }
  receive(bytes) {
    if (!bytes.length) return;
    this.pointer = bytes[0];
    if (bytes.length < 2) return;
    const registers = this.registers();
    for (let i = 1; i < bytes.length; i++) registers[(this.pointer + i - 1) % 19] = bytes[i];
    if (this.pointer > 6) return;
    const [s, m, h, , d, month, y] = registers.map(fromBcd);
    this.adjust(Date.UTC(2000 + y, (registers[5] & 31 ? fromBcd(registers[5] & 31) : month) - 1, d, h, m, s) / 1000);
  }
  registers() {
    const now = new Date(this.seconds() * 1000), r = new Array(19).fill(0);
    r[0] = bcd(now.getUTCSeconds());
    r[1] = bcd(now.getUTCMinutes());
    r[2] = bcd(now.getUTCHours());
    r[3] = now.getUTCDay() + 1;
    r[4] = bcd(now.getUTCDate());
    r[5] = bcd(now.getUTCMonth() + 1);
    r[6] = bcd(now.getUTCFullYear() - 2000);
    r[17] = 24;   // temperature: 24.25 °C
    r[18] = 0x40;
    return r;
  }
  send(count) {
    const registers = this.registers();
    return Array.from({ length: count }, () => registers[this.pointer++ % 19]);
  }
  state(t) {
    const now = new Date(this.seconds(t) * 1000);
    return { h: now.getUTCHours(), m: now.getUTCMinutes(), s: now.getUTCSeconds() };
  }
}
