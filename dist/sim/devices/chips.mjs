// Chips on the breadboard: the 74HC595 shift register and the L293D motor driver.
import { W } from '../warnings.mjs';
import { Device, Output } from './base.mjs';

// 74HC595: eight bits go in one after another at DS, a rising edge at STCP shows them all at once
export class Shift595 extends Device {
  static watch = ['DS', 'SHCP', 'STCP', 'OE', 'MR'];
  static edges = true;
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 2, 0.1);
    this.q = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new Output(this, 'Q' + i, { high: 45, low: 45 }));
    this.serial = new Output(this, 'Q7S', { high: 45, low: 45 });
    this.on = false;
    this.shift = 0;    // the bits that are being pushed in
    this.latch = 0;    // the bits at the outputs
    this.shown = -2;   // what the outputs carry now, -1 = switched off
  }
  react(commit) {
    const on = this.powered();
    if (on !== this.on) {
      this.on = on;
      this.shift = this.latch = 0;
    }
    if (commit) {
      const clock = this.edge('SHCP'), store = this.edge('STCP'), before = this.shift;
      if (this.level('MR') !== 1) this.shift = 0;
      else if (clock === 'rise') this.shift = ((this.shift << 1) | (this.level('DS') === 1 ? 1 : 0)) & 255;
      if (store === 'rise') {
        this.latch = before; // tied to the same clock, the outputs lag one bit behind
        this.checkPins(on);
      }
    }
    const show = on && this.level('OE') === 0 ? this.latch : -1;
    let result = this.serial.set(on ? this.shift >> 7 : null);
    if (show !== this.shown) {
      this.shown = show;
      for (let i = 0; i < 8; i++) result |= this.q[i].set(show < 0 ? null : (show >> i) & 1);
    }
    return result;
  }
  // An input that hangs in the air picks up noise: the real chip then flickers or stays dark
  checkPins(on) {
    if (!on) this.needPower();
    else if (this.level('MR') === null) this.warn('mr', W.shiftMr);
    else if (this.level('OE') === null) this.warn('oe', W.shiftOe);
  }
  state() { return { out: this.shown < 0 ? 0 : this.shown }; }
}

// L293D: four half bridges. An input decides which rail its output is joined to, EN switches a pair on.
const BRIDGES = [['1A', '1Y', 'EN12'], ['2A', '2Y', 'EN12'], ['3A', '3Y', 'EN34'], ['4A', '4Y', 'EN34']];
export class L293d extends Device {
  static watch = ['1A', '2A', '3A', '4A', 'EN12', 'EN34'];
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC1', 'GND.1', 4.3, 20);
    // the transistors inside keep more than a volt on each side for themselves
    this.bridges = BRIDGES.map(([input, output, enable]) => ({
      input, enable, output: new Output(this, output, { vcc: 'VCC2', gnd: 'GND.1', high: 1, low: 1, drop: 1.3, rise: 1 })
    }));
  }
  react() {
    const on = this.powered(), motorSupply = this.connected('VCC2') && this.volts('VCC2') - this.volts('GND.1') > 3;
    let result = 0;
    for (const { input, enable, output } of this.bridges) {
      result |= output.set(on && motorSupply && this.level(enable) === 1 ? (this.level(input) === 1 ? 1 : 0) : null);
    }
    return result;
  }
  settled() {
    // the sketch switches an input on: does the chip have everything it needs?
    for (const { input, enable } of this.bridges) {
      if (this.level(input) !== 1) continue;
      if (!this.powered()) this.needPower();
      else if (!this.connected('VCC2') || this.volts('VCC2') - this.volts('GND.1') < 3) this.warn('vcc2', W.bridgeSupply);
      else if (this.level(enable) === null) this.warn('enable-' + enable, W.bridgeEnable, { pin: enable });
    }
  }
}
