// Displays: a character LCD behind an I²C adapter, a graphic OLED, a four-digit display, an LED matrix and
// addressable LEDs. Each one keeps the memory of the real chip and shows what is in it.
import { Device } from './base.mjs';
import { I2cDevice } from './bus.mjs';

// ---------- LCD 16×2: HD44780 behind a PCF8574 ----------
// Pins of the adapter: P0 RS, P1 RW, P2 E, P3 backlight, P4-P7 data bits 4-7
export class Lcd1602 extends I2cDevice {
  static address = 0x27;
  constructor(sim, part) {
    super(sim, part, { min: 4, milliamps: 2 });
    this.reset();
  }
  reset() {
    this.ram = new Uint8Array(80).fill(0x20); // row 0 from 0, row 1 from 40
    this.glyphs = new Uint8Array(64);
    this.ready = false;   // until the sketch initialises it the first row shows dark blocks
    this.fourBit = false;
    this.nibble = null;
    this.address_ = 0;
    this.toGlyphs = false;
    this.right = true;    // the cursor moves to the right
    this.follow = false;  // the text moves instead of the cursor
    this.visible = false;
    this.cursor = false;
    this.blink = false;
    this.shift = 0;
    this.port = 0xff;     // the adapter starts with all pins HIGH: backlight on
    this.cells = new Uint8Array(32);
  }
  get backlight() { return this.on && (this.port & 8) !== 0; }
  react() {
    super.react();
    return this.setLoad(this.backlight ? 25 : 2);
  }
  // Bytes for the adapter: the display takes four data bits at every falling edge of E
  receive(bytes) {
    for (const byte of bytes) {
      const falling = this.port & 4 && !(byte & 4);
      const lamp = (this.port ^ byte) & 8;
      this.port = byte;
      if (lamp) this.sim.touch();
      if (falling && !(byte & 2)) this.takeNibble(byte >> 4, byte & 1);
    }
  }
  takeNibble(nibble, isData) {
    if (!this.fourBit) {
      if (nibble === 2) this.fourBit = true;
      return;
    }
    if (this.nibble === null) {
      this.nibble = nibble;
      return;
    }
    const value = (this.nibble << 4) | nibble;
    this.nibble = null;
    if (isData) this.data(value);
    else this.command(value);
  }
  command(c) {
    this.ready = true;
    if (c & 0x80) this.address_ = c & 127, this.toGlyphs = false;
    else if (c & 0x40) this.address_ = c & 63, this.toGlyphs = true;
    else if (c & 0x20) this.fourBit = !(c & 0x10);
    else if (c & 0x10) {
      const step = c & 4 ? 1 : -1;
      if (c & 8) this.shift = (this.shift - step + 40) % 40;
      else this.move(step);
    } else if (c & 8) {
      this.visible = !!(c & 4);
      this.cursor = !!(c & 2);
      this.blink = !!(c & 1);
    } else if (c & 4) {
      this.right = !!(c & 2);
      this.follow = !!(c & 1);
    } else if (c & 2) this.address_ = this.shift = 0, this.toGlyphs = false;
    else if (c & 1) {
      this.ram.fill(0x20);
      this.address_ = this.shift = 0;
      this.toGlyphs = false;
      this.right = true;
    }
  }
  data(value) {
    if (this.toGlyphs) {
      this.glyphs[this.address_ & 63] = value & 31;
      this.address_ = (this.address_ + 1) & 63;
      return;
    }
    const place = this.place();
    if (place >= 0) this.ram[place] = value;
    this.move(this.right ? 1 : -1);
    if (this.follow) this.shift = (this.shift + (this.right ? 1 : -1) + 40) % 40;
  }
  // memory 0..39 is row 0, 64..103 is row 1
  place() {
    const a = this.address_;
    return a < 40 ? a : a >= 64 && a < 104 ? a - 24 : -1;
  }
  move(step) {
    const next = this.address_ + step;
    this.address_ = next === 40 ? 64 : next === 104 ? 0 : next === 63 ? 39 : next < 0 ? 103 : next;
  }
  state() {
    const { cells, on } = this;
    if (!on) cells.fill(0x20);
    else if (!this.ready) cells.fill(0xff, 0, 16).fill(0x20, 16);
    else if (!this.visible) cells.fill(0x20);
    else for (let i = 0; i < 32; i++) cells[i] = this.ram[(i >> 4) * 40 + ((i & 15) + this.shift) % 40];
    const at = this.place(), col = at < 0 ? -1 : (at % 40 - this.shift + 40) % 40;
    return {
      on, backlight: this.backlight, cells,
      custom: Array.from({ length: 8 }, (_, i) => this.glyphs.subarray(i * 8, i * 8 + 8)),
      cursor: { show: on && this.visible && this.cursor, blink: on && this.visible && this.blink, col, row: at >= 40 ? 1 : 0 }
    };
  }
}

// ---------- OLED 128×64: SSD1306 ----------
const LONG_COMMANDS = { 0x20: 1, 0x21: 2, 0x22: 2, 0x26: 6, 0x27: 6, 0x29: 5, 0x2a: 5, 0x81: 1, 0x8d: 1, 0xa3: 2, 0xa8: 1, 0xd3: 1, 0xd5: 1, 0xd9: 1, 0xda: 1, 0xdb: 1 };
const FRAMES = [5, 64, 128, 256, 3, 4, 25, 2]; // display frames between two steps of the scroll
export class Oled extends I2cDevice {
  static address = 0x3c;
  constructor(sim, part) {
    super(sim, part, { min: 2.7, milliamps: 3 });
    this.fb = new Uint8Array(1024);
    this.shown = new Uint8Array(1024);
    this.reset();
  }
  reset() {
    this.fb.fill(0);
    this.lit = this.invert = this.allOn = this.pump = false;
    this.contrast = 0x7f;
    this.mode = 2;
    this.col = this.page = 0;
    this.window = { col0: 0, col1: 127, page0: 0, page1: 7 };
    this.startLine = 0;
    this.scroll = null;
    this.args = [];
  }
  react() {
    super.react();
    return this.setLoad(this.on && this.lit ? 18 : 1);
  }
  receive(bytes) {
    if (!bytes.length) return;
    if (bytes[0] & 0x40) for (let i = 1; i < bytes.length; i++) this.data(bytes[i]);
    else for (let i = 1; i < bytes.length; i++) this.command(bytes[i]);
  }
  command(c) {
    const { args } = this;
    args.push(c);
    if (args.length <= (LONG_COMMANDS[args[0]] || 0)) return;
    const [op, a, b] = args, w = this.window;
    if (op === 0xae || op === 0xaf) this.lit = op === 0xaf, this.sim.touch();
    else if (op === 0xa6 || op === 0xa7) this.invert = op === 0xa7;
    else if (op === 0xa4 || op === 0xa5) this.allOn = op === 0xa5;
    else if (op === 0x81) this.contrast = a;
    else if (op === 0x20) this.mode = a & 3;
    else if (op === 0x21) this.col = w.col0 = a & 127, w.col1 = b & 127;
    else if (op === 0x22) this.page = w.page0 = a & 7, w.page1 = b & 7;
    else if (op >= 0xb0 && op <= 0xb7) this.page = op & 7;
    else if (op <= 0x0f) this.col = (this.col & 0x70) | op;
    else if (op <= 0x1f) this.col = (this.col & 0x0f) | ((op & 7) << 4);
    else if (op >= 0x40 && op <= 0x7f) this.startLine = op & 63;
    else if (op === 0x26 || op === 0x27) this.nextScroll = { left: op === 0x27, page0: a_(args, 2), frames: FRAMES[a_(args, 3)], page1: a_(args, 4) };
    else if (op === 0x29 || op === 0x2a) this.nextScroll = { left: op === 0x2a, page0: a_(args, 2), frames: FRAMES[a_(args, 3)], page1: a_(args, 4), up: a_(args, 5) };
    else if (op === 0x2f) this.scroll = this.nextScroll ? { ...this.nextScroll, since: this.sim.clock } : null;
    else if (op === 0x2e) this.stopScroll();
    args.length = 0;
  }
  data(byte) {
    const w = this.window;
    this.fb[this.page * 128 + this.col] = byte;
    if (this.mode === 2) { this.col = (this.col + 1) & 127; return; }
    if (this.mode === 1) {
      if (++this.page > w.page1 || this.page > 7) { this.page = w.page0; if (++this.col > w.col1) this.col = w.col0; }
      return;
    }
    if (++this.col > w.col1) { this.col = w.col0; if (++this.page > w.page1 || this.page > 7) this.page = w.page0; }
  }
  // the library sends the whole picture at once
  show(buffer, height = 64) { this.fb.set(height === 32 ? buffer.subarray(0, 512) : buffer); }
  // The chip turns its own memory while it scrolls. Here the shift is worked out when somebody looks.
  scrolled(t) {
    const s = this.scroll;
    if (!s) return this.fb;
    const steps = Math.floor((t - s.since) / (s.frames * 9500)), shift = ((s.left ? steps : -steps) % 128 + 128) % 128;
    this.shown.set(this.fb);
    for (let page = s.page0; page <= s.page1; page++) {
      for (let x = 0; x < 128; x++) this.shown[page * 128 + x] = this.fb[page * 128 + (x + shift) % 128];
    }
    return this.shown;
  }
  stopScroll() {
    if (this.scroll) this.fb.set(this.scrolled(this.sim.clock));
    this.scroll = null;
  }
  state(t) { return { on: this.on && this.lit, fb: this.scrolled(t), invert: this.invert, contrast: this.contrast }; }
}
const a_ = (args, i) => (args[i] || 0) & 7;

// ---------- four digits: TM1637 ----------
// Two lines like I²C, but without an address. Commands: 0x40 data, 0xC0 + position, 0x80 + 8 (on) + brightness.
export class Tm1637 extends Device {
  static watch = ['CLK', 'DIO'];
  static edges = true;
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 3, 5);
    this.R('VCC', 'CLK', 10000);
    this.R('VCC', 'DIO', 10000);
    this.on = false;
    this.reset();
  }
  reset() {
    this.digits = [0, 0, 0, 0];
    this.lit = false;
    this.bright = 0;
    this.fixed = false;
    this.position = 0;
    this.listening = false;
    this.bits = 0;
    this.shift = 0;
    this.bytes = 0;
  }
  react(commit) {
    const on = this.powered();
    if (on !== this.on) {
      this.on = on;
      if (on) this.reset();
    }
    if (commit && on) this.follow();
    return this.setLoad(on && this.lit ? 10 + 8 * this.bright : 5);
  }
  // Hand-written protocol: start = DIO falls while CLK is HIGH, stop = DIO rises while CLK is HIGH
  follow() {
    const dio = this.edge('DIO'), clk = this.edge('CLK'), high = this.level('CLK');
    if (dio && !clk && high) {
      this.listening = dio === 'fall';
      this.bits = this.shift = this.bytes = 0;
      return;
    }
    if (!this.listening || clk !== 'rise') return;
    if (this.bits === 8) { // the ninth clock is the answer of the chip
      this.take(this.shift, this.bytes++ === 0);
      this.bits = this.shift = 0;
      return;
    }
    this.shift |= (this.level('DIO') ? 1 : 0) << this.bits++;
  }
  take(byte, first) {
    if (first && (byte & 0xc0) === 0x40) this.fixed = !!(byte & 4);
    else if (first && (byte & 0xc0) === 0x80) {
      this.lit = !!(byte & 8);
      this.bright = byte & 7;
      this.sim.touch();
    } else if (first && (byte & 0xc0) === 0xc0) this.position = byte & 7;
    else if (!first) {
      if (this.position < 4) this.digits[this.position] = byte;
      if (!this.fixed) this.position++;
    }
  }
  state() {
    const on = this.on && this.lit;
    return { digits: on ? [...this.digits] : [0, 0, 0, 0], bright: this.bright, on };
  }
}

// ---------- 8×8 matrix: MAX7219 ----------
export class Matrix8 extends Device {
  static watch = ['DIN', 'CLK', 'CS'];
  static edges = true;
  constructor(sim, part) {
    super(sim, part);
    this.supply('VCC', 'GND', 4, 8);
    this.on = false;
    this.reset();
  }
  reset() {
    this.rows = new Uint8Array(8);
    this.shift = 0;
    this.running = false; // wakes up in shutdown mode
    this.test = false;
    this.intensity = 0;
    this.limit = 0;
    this.decode = 0;
  }
  react(commit) {
    const on = this.powered();
    if (on !== this.on) {
      this.on = on;
      if (on) this.reset();
    }
    if (commit && on) {
      const clk = this.edge('CLK'), cs = this.edge('CS');
      if (clk === 'rise' && this.level('CS') === 0) this.shift = ((this.shift << 1) | (this.level('DIN') ? 1 : 0)) & 0xffff;
      if (cs === 'rise') this.write((this.shift >> 8) & 15, this.shift & 255);
    }
    return 0;
  }
  write(register, value) {
    if (register >= 1 && register <= 8) this.rows[register - 1] = value;
    else if (register === 9) this.decode = value;
    else if (register === 10) this.intensity = value & 15;
    else if (register === 11) this.limit = value & 7;
    else if (register === 12) this.running = !!(value & 1);
    else if (register === 15) this.test = !!(value & 1);
    if (register) this.sim.changedLoad(this);
  }
  // worked out when somebody looks, not after every byte of an animation
  milliamps() {
    if (!this.on || !(this.running || this.test)) return 1;
    let lit = 0;
    for (const row of this.visible()) for (let b = row; b; b &= b - 1) lit++;
    return 8 + lit * 5 * (this.intensity * 2 + 1) / 32;
  }
  visible() {
    if (this.test) return new Array(8).fill(255);
    if (!this.running) return new Array(8).fill(0);
    return Array.from(this.rows, (row, i) => (i <= this.limit ? row : 0));
  }
  state() {
    const on = this.on && (this.running || this.test);
    return { rows: on ? this.visible() : new Array(8).fill(0), bright: this.test ? 15 : this.intensity, on };
  }
}

// ---------- WS2812B strip ----------
export class NeoPixels extends Device {
  constructor(sim, part) {
    super(sim, part);
    this.supply('5V', 'GND', 3, 8);
    this.count = Number(part.attrs.count) || 8;
    this.px = Array.from({ length: this.count }, () => [0, 0, 0]);
    this.on = false;
  }
  react() {
    const on = this.powered();
    if (on === this.on) return 0;
    this.on = on;
    for (const p of this.px) p.fill(0); // without power the chips forget their colour
    this.sim.changedLoad(this);
    return 0;
  }
  milliamps() {
    let sum = 0;
    for (const [r, g, b] of this.px) sum += r + g + b;
    return this.on ? this.count + sum * 12 / 255 : this.count;
  }
  // Raw bytes on the data line, three per LED in the order green, red, blue. LEDs that get nothing keep their colour.
  receive(bytes) {
    if (!this.on) return;
    for (let i = 0; i < this.count && i * 3 + 2 < bytes.length; i++) {
      const p = this.px[i];
      p[0] = bytes[i * 3 + 1];
      p[1] = bytes[i * 3];
      p[2] = bytes[i * 3 + 2];
    }
    this.sim.changedLoad(this);
  }
  state() { return { px: this.px }; }
}
