// LiquidCrystal_I2C.h, Adafruit_SSD1306.h, TM1637Display.h, LedControl.h and Adafruit_NeoPixel.h
import { W } from '../warnings.mjs';
import { i2cBegin, i2cExplain, i2cFind } from '../devices/bus.mjs';
import { Gfx } from './gfx.mjs';
import { Printing, bytesOf, clamp, int, partFor } from './util.mjs';

// ---------- LCD ----------
const LCD_BYTE_US = 1350; // six short I²C messages for one letter at 100 kHz
const LCD_ROWS = [0x00, 0x40, 0x14, 0x54];
class Lcd {
  constructor(host, args) {
    this.host = host;
    this.address = int(args[0]);
    this.rows = int(args[2]) || 2;
    this.light = 0;     // the backlight stays off until backlight() is called
    this.control = 0x04;
    this.mode = 0x06;
  }
  devices() {
    const found = i2cFind(this.host, this.address).filter(d => d.type === 'lcd1602');
    if (!found.length) i2cExplain(this.host, this.address, ['lcd1602'], 'LiquidCrystal_I2C');
    return found;
  }
  // rs = 0: a command, 1: letters. A display that was never initialised does not understand either.
  *send(bytes, rs) {
    for (const lcd of this.devices()) {
      if (!lcd.fourBit) continue;
      for (const b of bytes) if (rs) lcd.data(b); else lcd.command(b);
    }
    yield* this.host.spend(bytes.length * LCD_BYTE_US);
  }
  text(s) { return this.write([s]); }
  *write(args) {
    const bytes = typeof args[0] === 'string' ? encode(args[0]) : bytesOf(args);
    yield* this.send(bytes, 1);
    return bytes.length;
  }
  *init() {
    const { host } = this;
    i2cBegin(host);
    yield* host.spend(50000); // the chip needs this time after power-on
    for (const lcd of this.devices()) {
      lcd.receive([this.light]);
      lcd.fourBit = true;
      lcd.nibble = null;
    }
    this.control = 0x04;
    this.mode = 0x06;
    yield* this.send([0x28, 0x0c, 0x01, 0x06, 0x02], 0);
    yield* host.spend(4000);
  }
  begin() { return this.init(); }
  *clear() { yield* this.send([0x01], 0); yield* this.host.spend(2000); }
  *home() { yield* this.send([0x02], 0); yield* this.host.spend(2000); }
  setCursor([col, row]) {
    let r = int(row) & 255;
    if (r > this.rows) r = this.rows - 1;
    return this.send([0x80 | ((int(col) + (LCD_ROWS[r] ?? 0)) & 127)], 0);
  }
  *createChar([place, rows]) {
    yield* this.send([0x40 | ((int(place) & 7) << 3)], 0);
    yield* this.send(Array.from({ length: 8 }, (_, i) => int(rows?.[i])), 1);
  }
  load_custom_character(args) { return this.createChar(args); }
  printstr([s]) { return this.text(String(s)); }
  command([value]) { return this.send([int(value) & 255], 0); }
  switchControl(bit, on) {
    this.control = on ? this.control | bit : this.control & ~bit;
    return this.send([0x08 | this.control], 0);
  }
  display() { return this.switchControl(4, true); }
  noDisplay() { return this.switchControl(4, false); }
  cursor() { return this.switchControl(2, true); }
  noCursor() { return this.switchControl(2, false); }
  blink() { return this.switchControl(1, true); }
  noBlink() { return this.switchControl(1, false); }
  cursor_on() { return this.cursor(); }
  cursor_off() { return this.noCursor(); }
  blink_on() { return this.blink(); }
  blink_off() { return this.noBlink(); }
  setLight(on) {
    this.light = on ? 8 : 0;
    for (const lcd of this.devices()) lcd.receive([this.light]);
    return this.host.spend(200);
  }
  backlight() { return this.setLight(true); }
  noBacklight() { return this.setLight(false); }
  setBacklight([on]) { return this.setLight(!!on); }
  scrollDisplayLeft() { return this.send([0x18], 0); }
  scrollDisplayRight() { return this.send([0x1c], 0); }
  switchMode(bit, on) {
    this.mode = on ? this.mode | bit : this.mode & ~bit;
    return this.send([this.mode], 0);
  }
  autoscroll() { return this.switchMode(1, true); }
  noAutoscroll() { return this.switchMode(1, false); }
  leftToRight() { return this.switchMode(2, true); }
  rightToLeft() { return this.switchMode(2, false); }
}
export const LiquidCrystal_I2C = Printing(Lcd);

// Letters above 255 reach the display as two or three bytes: it shows other signs for them, as in reality
function encode(text) {
  const bytes = [];
  for (const letter of text) {
    const code = letter.codePointAt(0);
    if (code < 256) bytes.push(code);
    else bytes.push(...new TextEncoder().encode(letter));
  }
  return bytes;
}

// ---------- OLED ----------
const num = v => Math.trunc(Number(v)) || 0;
const MAX_OPS = 1500;
class Ssd1306 {
  constructor(host, args) {
    this.host = host;
    this.gfx = new Gfx(num(args[0]) || 128, num(args[1]) || 64);
    this.address = 0x3c;
    this.started = false;
    this.colorSet = false;
    this.old = host.oledState; // the 2D lab draws from this list of shapes
  }
  devices() {
    const found = i2cFind(this.host, this.address).filter(d => d.type === 'oled');
    if (!found.length) i2cExplain(this.host, this.address, ['oled'], 'Adafruit_SSD1306');
    return found;
  }
  // Real begin() only reports whether there was enough memory: it says true even without a display
  begin([, address]) {
    this.address = num(address) || (this.gfx.H === 32 ? 0x3c : 0x3d);
    this.started = this.old.begun = true;
    this.gfx.pixels.fill(0);
    i2cBegin(this.host);
    this.commands([0xae, 0x20, 0x00, 0xa4, 0xa6, 0x2e, 0x81, 0xcf, 0xaf]);
    return 1;
  }
  commands(list) { for (const oled of this.devices()) oled.receive([0x00, ...list]); }
  *display() {
    if (!this.started) return;
    const { host, old, gfx } = this;
    for (const oled of this.devices()) {
      oled.show(gfx.pixels, gfx.H);
      old.screen = old.buf.map(x => ({ ...x }));
      old.draws++;
    }
    yield* host.spend(host.profile.avr ? 33000 : 23000); // 1024 bytes at 400 kHz
  }
  note(op) {
    const { buf } = this.old;
    buf.push(op);
    if (buf.length > MAX_OPS) buf.splice(0, MAX_OPS / 2);
  }
  clearDisplay() {
    this.gfx.pixels.fill(0);
    this.old.buf = [];
  }
  text(s) {
    const { gfx, old } = this;
    if (!this.colorSet) this.host.warn('oled-color', W.oledColor);
    String(s).split(/\r?\n/).forEach((line, i, lines) => {
      if (line) this.note({ t: 'text', x: gfx.x, y: gfx.y, size: gfx.sizeX, color: old.color, s: line });
      for (const letter of line) gfx.write(letter.charCodeAt(0) & 255);
      if (i < lines.length - 1) gfx.write(10);
    });
    return String(s).length;
  }
  write(args) {
    for (const b of bytesOf(args)) this.text(String.fromCharCode(b));
    return 1;
  }
  setTextSize([x, y]) {
    this.gfx.sizeX = Math.max(1, num(x));
    this.gfx.sizeY = Math.max(1, num(y ?? x));
  }
  setTextColor([color, background]) {
    this.colorSet = true;
    this.old.color = num(color);
    this.gfx.color = num(color);
    this.gfx.background = num(background ?? color);
  }
  setTextWrap([on]) { this.gfx.wrap = !!on; }
  setCursor([x, y]) { this.gfx.x = num(x); this.gfx.y = num(y); }
  getCursorX() { return this.gfx.x; }
  getCursorY() { return this.gfx.y; }
  cp437([on]) { this.gfx.cp437 = on === undefined || !!on; }
  setFont() {}
  setRotation([r]) { this.gfx.turn = num(r) & 3; }
  getRotation() { return this.gfx.turn; }
  width() { return this.gfx.w; }
  height() { return this.gfx.h; }
  getPixel([x, y]) { return this.gfx.get(num(x), num(y)); }
  drawPixel(args) {
    const [x, y, color] = args.map(num);
    this.gfx.pixel(x, y, color);
    this.note({ t: 'pixel', x, y, color });
  }
  drawLine(args) {
    const [x0, y0, x1, y1, color] = args.map(num);
    this.gfx.line(x0, y0, x1, y1, color);
    this.note({ t: 'line', x0, y0, x1, y1, color });
  }
  drawFastHLine(args) {
    const [x, y, w, color] = args.map(num);
    this.gfx.hline(x, y, w, color);
    this.note({ t: 'line', x0: x, y0: y, x1: x + w - 1, y1: y, color });
  }
  drawFastVLine(args) {
    const [x, y, h, color] = args.map(num);
    this.gfx.vline(x, y, h, color);
    this.note({ t: 'line', x0: x, y0: y, x1: x, y1: y + h - 1, color });
  }
  rectangle(args, fill) {
    const [x, y, w, h, color] = args.map(num);
    if (fill) this.gfx.fill(x, y, w, h, color);
    else this.gfx.rect(x, y, w, h, color);
    this.note({ t: 'rect', x, y, w, h, color, fill });
  }
  drawRect(args) { this.rectangle(args, false); }
  fillRect(args) { this.rectangle(args, true); }
  fillScreen([color]) { this.rectangle([0, 0, this.gfx.w, this.gfx.h, color], true); }
  drawCircle(args) { this.gfx.circle(...args.map(num)); }
  fillCircle(args) { this.gfx.disc(...args.map(num)); }
  drawTriangle(args) { this.gfx.triangle(...args.map(num)); }
  fillTriangle(args) { this.gfx.fillTriangle(...args.map(num)); }
  drawRoundRect(args) { this.gfx.roundRect(...args.map(num)); }
  fillRoundRect(args) { this.gfx.fillRoundRect(...args.map(num)); }
  drawBitmap([x, y, bytes, w, h, color, background]) {
    this.gfx.bitmap(num(x), num(y), bytes, num(w), num(h), num(color), background === undefined ? undefined : num(background), false);
  }
  drawXBitmap([x, y, bytes, w, h, color]) { this.gfx.bitmap(num(x), num(y), bytes, num(w), num(h), num(color), undefined, true); }
  drawChar(args) {
    const [x, y, code, color, background, sizeX, sizeY] = args.map(num);
    this.gfx.char(x, y, code & 255, color, background, Math.max(1, sizeX), Math.max(1, sizeY || sizeX));
  }
  getTextBounds([text, x, y], { set }) {
    const box = this.gfx.bounds(String(text), num(x), num(y));
    [box.x, box.y, box.w, box.h].forEach((v, i) => set(3 + i, v));
  }
  invertDisplay([on]) {
    this.old.invert = !!on;
    this.commands([on ? 0xa7 : 0xa6]);
  }
  dim([on]) { this.commands([0x81, on ? 0 : 0xcf]); }
  ssd1306_command([c]) { this.commands([num(c) & 255]); }
  startscrollright([from, to]) { this.commands([0x26, 0, num(from), 0, num(to), 0, 0xff, 0x2f]); }
  startscrollleft([from, to]) { this.commands([0x27, 0, num(from), 0, num(to), 0, 0xff, 0x2f]); }
  startscrolldiagright([from, to]) { this.commands([0xa3, 0, this.gfx.H, 0x29, 0, num(from), 0, num(to), 1, 0x2f]); }
  startscrolldiagleft([from, to]) { this.commands([0xa3, 0, this.gfx.H, 0x2a, 0, num(from), 0, num(to), 1, 0x2f]); }
  stopscroll() { this.commands([0x2e]); }
}
export const Adafruit_SSD1306 = Printing(Ssd1306);

// ---------- four digits ----------
const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x7c, 0x39, 0x5e, 0x79, 0x71];
const MINUS = 0x40;
export class TM1637Display {
  constructor(host, args) {
    this.host = host;
    [this.clk, this.dio] = args.map(int);
    this.bitDelay = args[2] === undefined ? 100 : int(args[2]);
    this.control = 0; // the display stays dark until setBrightness() is called
  }
  setBrightness([level, on = 1]) { this.control = (int(level) & 7) | (on ? 8 : 0); }
  *setSegments([segments, length = 4, position = 0]) {
    const { host } = this, bytes = Array.from({ length: clamp(int(length), 0, 4) }, (_, i) => int(segments?.[i]) & 255);
    if (!this.control) host.warn('tm1637-bright', W.tmBrightness);
    const display = partFor(host, 'tm1637', 'TM1637Display', { CLK: this.clk, DIO: this.dio });
    if (display) {
      display.take(0x40, true);
      display.take(0xc0 + (int(position) & 3), true);
      for (const b of bytes) display.take(b, false);
      display.take(0x80 + this.control, true);
    }
    yield* host.spend(this.bitDelay * (96 + 28 * bytes.length));
  }
  clear() { return this.setSegments([[0, 0, 0, 0]]); }
  encodeDigit([digit]) { return DIGITS[int(digit) & 15]; }
  showNumberDec([value, zeros, length, position]) { return this.showNumberDecEx([value, 0, zeros, length, position]); }
  showNumberDecEx([value, ...rest]) { return this.show(10, Math.abs(int(value)), value < 0, ...rest); }
  showNumberHexEx([value, ...rest]) { return this.show(16, int(value) & 0xffff, false, ...rest); }
  show(base, value, negative, dots = 0, zeros = 0, length = 4, position = 0) {
    const digits = new Array(4).fill(0);
    let rest = value;
    for (let i = int(length) - 1; i >= 0; i--) {
      const digit = rest % base, blank = digit === 0 && rest === 0;
      // the last digit of a plain 0 is always shown
      digits[i] = blank && !zeros && !(value === 0 && i === int(length) - 1) ? 0 : DIGITS[digit];
      if (blank && negative) digits[i] = MINUS, negative = false;
      rest = Math.floor(rest / base);
    }
    for (let i = 0; i < 4; i++) digits[i] |= (int(dots) << i) & 0x80;
    return this.setSegments([digits, length, position]);
  }
}

// ---------- LED matrix ----------
// Letters for seven-segment displays with the same chip, as in the table of the library
const LETTERS = { ' ': 0, '-': 1, _: 8, '.': 128, ',': 128, a: 0x77, b: 0x1f, c: 0x0d, d: 0x3d, e: 0x4f, f: 0x47, h: 0x37, l: 0x0e, n: 0x15, o: 0x1d, p: 0x67 };
const NUMBERS = [0x7e, 0x30, 0x6d, 0x79, 0x33, 0x5b, 0x5f, 0x70, 0x7f, 0x7b, 0x77, 0x1f, 0x0d, 0x3d, 0x4f, 0x47];
export class LedControl {
  constructor(host, args) {
    this.host = host;
    [this.din, this.clk, this.cs] = args.map(int);
    const count = args[3] === undefined ? 1 : int(args[3]);
    this.count = count <= 0 || count > 8 ? 8 : count;
    this.rows = Array.from({ length: this.count }, () => new Array(8).fill(0));
    this.usable = ['din', 'clk', 'cs'].every(k => host.gpioOk(this[k], 'LedControl'));
    this.checked = false;
    if (this.usable) host.drive(this.cs, 1);
    for (let i = 0; i < this.count; i++) {
      this.send(i, 15, 0);
      this.send(i, 11, 7);
      this.send(i, 9, 0);
      this.clear(i);
      this.send(i, 12, 0); // asleep until shutdown(0, false)
    }
  }
  // Sixteen bits for every chip in the row, moved through the pins one by one
  send(address, register, value) {
    const { host, din, clk, cs } = this;
    if (!this.usable) return;
    host.drive(cs, 0);
    for (let chip = this.count - 1; chip >= 0; chip--) {
      const word = chip === address ? (register << 8) | value : 0;
      for (let bit = 15; bit >= 0; bit--) {
        host.drive(din, (word >> bit) & 1);
        host.drive(clk, 1);
        host.drive(clk, 0);
      }
      host.clock += 200;
    }
    host.drive(cs, 1);
  }
  ok(address) {
    if (!this.checked) {
      this.checked = true;
      partFor(this.host, 'matrix8', 'LedControl', { DIN: this.din, CLK: this.clk, CS: this.cs });
    }
    return address >= 0 && address < this.count;
  }
  clear(address) {
    for (let row = 0; row < 8; row++) {
      this.rows[address][row] = 0;
      this.send(address, row + 1, 0);
    }
  }
  getDeviceCount() { return this.count; }
  shutdown([address, off]) { if (this.ok(address)) this.send(address, 12, off ? 0 : 1); }
  setScanLimit([address, limit]) { if (this.ok(address) && limit >= 0 && limit < 8) this.send(address, 11, int(limit)); }
  setIntensity([address, level]) { if (this.ok(address) && level >= 0 && level < 16) this.send(address, 10, int(level)); }
  clearDisplay([address]) { if (this.ok(address)) this.clear(address); }
  show(address, row, value) {
    if (!this.ok(address) || row < 0 || row > 7) return;
    this.rows[address][row] = value & 255;
    this.send(address, int(row) + 1, value & 255);
  }
  setRow([address, row, value]) { this.show(address, row, int(value)); }
  setLed([address, row, col, on]) {
    if (!this.ok(address) || row < 0 || row > 7 || col < 0 || col > 7) return;
    const bit = 128 >> col, old = this.rows[address][row];
    this.show(address, row, on ? old | bit : old & ~bit);
  }
  setColumn([address, col, value]) { for (let row = 0; row < 8; row++) this.setLed([address, row, col, (value >> (7 - row)) & 1]); }
  setDigit([address, digit, value, dot]) { if (value >= 0 && value <= 15) this.show(address, digit, NUMBERS[value] | (dot ? 128 : 0)); }
  setChar([address, digit, letter, dot]) {
    const code = typeof letter === 'string' ? letter.charCodeAt(0) : int(letter), sign = String.fromCharCode(code).toLowerCase();
    const shape = code < 16 ? NUMBERS[code] : code >= 48 && code < 58 ? NUMBERS[code - 48] : LETTERS[sign] ?? 0;
    this.show(address, digit, shape | (dot ? 128 : 0));
  }
}

// ---------- addressable LEDs ----------
const gamma = v => Math.floor((v / 255) ** 2.6 * 255 + 0.5);
export class Adafruit_NeoPixel {
  constructor(host, args) {
    this.host = host;
    this.count = int(args[0]);
    this.pin = args[1] === undefined ? -1 : int(args[1]);
    this.updateType([args[2] ?? 0x52]);
    this.brightness = 0; // the library stores it plus one, 0 = never set
    this.started = false;
    this.pixels = new Uint8Array(this.count * 3);
  }
  // The type says at which place red, green and blue travel: NEO_GRB is right for these LEDs
  updateType([type]) { this.order = [(type >> 4) & 3, (type >> 2) & 3, type & 3].map(place => Math.min(2, place)); }
  updateLength([count]) {
    this.count = int(count);
    this.pixels = new Uint8Array(this.count * 3);
  }
  setPin([pin]) { this.pin = int(pin); }
  begin() {
    this.started = this.host.gpioOk(this.pin, 'Adafruit_NeoPixel');
    if (this.started) this.host.drive(this.pin, 0);
  }
  *show() {
    if (!this.started) return;
    const strip = partFor(this.host, 'neopixel', 'Adafruit_NeoPixel', { DIN: this.pin });
    strip?.receive(this.pixels);
    yield* this.host.spend(this.count * 30 + 300);
  }
  canShow() { return 1; }
  clear() { this.pixels.fill(0); }
  put(i, r, g, b) {
    if (i < 0 || i >= this.count) return;
    [r, g, b].forEach((v, k) => {
      const value = int(v) & 255;
      this.pixels[i * 3 + this.order[k]] = this.brightness ? (value * this.brightness) >> 8 : value;
    });
  }
  setPixelColor([i, r, g, b]) {
    if (g === undefined) this.put(int(i), r >>> 16, r >>> 8, r);
    else this.put(int(i), r, g, b);
  }
  getPixelColor([i]) {
    if (i < 0 || i >= this.count) return 0;
    const [r, g, b] = this.order.map(k => this.pixels[int(i) * 3 + k]).map(v => (this.brightness ? Math.min(255, Math.floor((v << 8) / this.brightness)) : v));
    return ((r << 16) | (g << 8) | b) >>> 0;
  }
  fill([color = 0, first = 0, count = 0]) {
    const end = int(count) ? Math.min(this.count, int(first) + int(count)) : this.count;
    for (let i = int(first); i < end; i++) this.setPixelColor([i, color]);
  }
  // Changes the stored colours, too: that is why very low values lose detail for ever
  setBrightness([level]) {
    const next = (int(level) + 1) & 255, old = (this.brightness - 1) & 255;
    if (next === this.brightness) return;
    const scale = old === 0 ? 0 : int(level) === 255 ? 65535 / old : (((next << 8) >>> 0) - 1) / old;
    for (let i = 0; i < this.pixels.length; i++) this.pixels[i] = (this.pixels[i] * Math.trunc(scale)) >> 8;
    this.brightness = next;
  }
  getBrightness() { return (this.brightness - 1) & 255; }
  numPixels() { return this.count; }
  Color([r, g, b, w = 0]) { return (((int(w) & 255) << 24) | ((int(r) & 255) << 16) | ((int(g) & 255) << 8) | (int(b) & 255)) >>> 0; }
  ColorHSV([hue, sat = 255, val = 255]) {
    const h = Math.floor(((int(hue) & 65535) * 1530 + 32768) / 65536);
    let r = 255, g = 0, b = 0;
    if (h < 510) [r, g] = h < 255 ? [255, h] : [510 - h, 255];
    else if (h < 1020) [r, g, b] = h < 765 ? [0, 255, h - 510] : [0, 1020 - h, 255];
    else if (h < 1530) [r, b] = h < 1275 ? [h - 1020, 255] : [255, 1530 - h];
    const mix = c => ((((c * (1 + int(sat))) >> 8) + 255 - int(sat)) * (1 + int(val))) >> 8;
    return this.Color([mix(r), mix(g), mix(b)]);
  }
  gamma8([v]) { return gamma(int(v) & 255); }
  gamma32([color]) { return this.Color([gamma((color >>> 16) & 255), gamma((color >>> 8) & 255), gamma(color & 255), gamma(color >>> 24)]); }
  sine8([v]) { return Math.floor((Math.sin((int(v) & 255) / 128 * Math.PI) + 1) * 127.5 + 0.5); }
  rainbow([first = 0, turns = 1, sat = 255, val = 255, corrected = 1]) {
    for (let i = 0; i < this.count; i++) {
      const color = this.ColorHSV([int(first) + Math.trunc(i * int(turns) * 65536 / this.count), sat, val]);
      this.setPixelColor([i, corrected ? this.gamma32([color]) : color]);
    }
  }
}
