// What comes with the board packages: Wire, SPI, EEPROM, Preferences, WiFi and the web server
import { W } from '../warnings.mjs';
import { i2cBegin, i2cExplain, i2cFind } from '../devices/bus.mjs';
import { bytesOf, int } from './util.mjs';

// ---------- I²C ----------
const BYTE_US = 90; // nine clock pulses at 100 kHz
export class TwoWire {
  constructor(host) {
    this.host = host;
    this.begun = false;
    this.address = 0;
    this.out = [];
    this.in = [];
    this.room = host.profile.avr ? 32 : 128; // longer messages are cut off, as in the real library
  }
  begin([sda, scl]) {
    this.begun = true;
    return i2cBegin(this.host, sda, scl);
  }
  end() { this.begun = false; }
  setClock() {}
  setPins([sda, scl]) {
    if (this.host.profile.avr) return 0;
    this.host.i2cPins = { sda: int(sda), scl: int(scl) };
    return 1;
  }
  beginTransmission([address]) {
    this.address = int(address) & 127;
    this.out = [];
  }
  write(args) {
    const bytes = bytesOf(args).slice(0, this.room - this.out.length);
    this.out.push(...bytes);
    return bytes.length;
  }
  ready() {
    if (!this.begun) this.host.warn('wire-begin', W.wireBegin);
    return this.begun;
  }
  // 0 = fine, 2 = nobody answered at this address, 4 = the bus does not work
  *endTransmission() {
    const { host, address, out } = this;
    if (!this.ready()) return 4;
    yield* host.spend((out.length + 1) * BYTE_US + 20);
    const devices = i2cFind(host, address);
    if (!devices.length && out.length) i2cExplain(host, address, null); // a scanner sends no bytes and needs no advice
    for (const device of devices) device.receive(out);
    return devices.length ? 0 : 2;
  }
  *requestFrom([address, count]) {
    const { host } = this;
    this.in = [];
    if (!this.ready()) return 0;
    const devices = i2cFind(host, int(address) & 127);
    if (devices.length) this.in = devices[0].send(Math.min(int(count), this.room));
    else i2cExplain(host, int(address) & 127, null);
    yield* host.spend((this.in.length + 1) * BYTE_US + 20);
    return this.in.length;
  }
  available() { return this.in.length; }
  read() { return this.in.length ? this.in.shift() : -1; }
  peek() { return this.in.length ? this.in[0] : -1; }
}

// ---------- SPI ----------
export class SPISettings {
  constructor(host, args) {
    this.lowFirst = args[1] !== undefined && int(args[1]) === 0;
  }
}
// The bits really travel over the pins, so a 74HC595 or a MAX7219 on SCK and MOSI understands them
export class SPIClass {
  constructor(host) {
    this.host = host;
    this.lowFirst = false;
  }
  begin([sck, miso, mosi, ss]) {
    const { host } = this;
    if (!host.profile.avr && sck !== undefined) host.spiPins = { sck: int(sck), miso: int(miso), mosi: int(mosi), ss: int(ss ?? host.profile.spi.ss) };
    const pins = host.spiPins || host.profile.spi;
    host.spiBegun = true;
    if (host.profile.avr && !host.pins[pins.ss]?.mode) host.drive(pins.ss, 1);
    host.drive(pins.sck, 0);
    host.drive(pins.mosi, 0);
    host.release(pins.miso, 'INPUT');
  }
  end() { this.host.spiBegun = false; }
  beginTransaction([settings]) { this.lowFirst = !!settings?.lowFirst; }
  endTransaction() {}
  setBitOrder([order]) { this.lowFirst = int(order) === 0; }
  setDataMode() {}
  setClockDivider() {}
  transfer([value]) { return this.move(int(value), 8); }
  transfer16([value]) { return this.move(int(value), 16); }
  move(value, bits) {
    const { host, lowFirst } = this, { sck, mosi, miso } = host.spiPins || host.profile.spi;
    if (!host.spiBegun) return 0;
    let answer = 0;
    for (let i = 0; i < bits; i++) {
      const bit = lowFirst ? i : bits - 1 - i;
      host.drive(mosi, (value >> bit) & 1);
      host.drive(sck, 1);
      if (host.levelOf(miso)) answer |= 1 << bit;
      host.drive(sck, 0);
    }
    host.clock += bits / 4;
    return answer;
  }
}

// ---------- memory that survives without power ----------
// Bytes of a value as the chip stores them, and back
function encode(v, t) {
  if (typeof v === 'string') return [...Array.from(v, c => c.charCodeAt(0) & 255), 0];
  if (t.kind === 'array') return Array.from(v).flatMap(x => encode(x, t.elem));
  if (t.kind === 'struct') return t.fields.flatMap(field => encode(v[field.name], field.type));
  const view = new DataView(new ArrayBuffer(8)), size = sizeOf(t);
  if (t.kind === 'float') size === 4 ? view.setFloat32(0, v, true) : view.setFloat64(0, v, true);
  else view.setBigInt64(0, BigInt(Math.trunc(Number(v))), true);
  return Array.from(new Uint8Array(view.buffer, 0, size));
}
function decode(read, t) {
  if (t.kind === 'string' || t.kind === 'cstr') {
    let text = '';
    for (let b = read(); b && b !== 255 && text.length < 200; b = read()) text += String.fromCharCode(b);
    return text;
  }
  if (t.kind === 'array') return Array.from({ length: t.n }, () => decode(read, t.elem));
  if (t.kind === 'struct') return Object.fromEntries(t.fields.map(field => [field.name, decode(read, field.type)]));
  const view = new DataView(new ArrayBuffer(8)), size = sizeOf(t);
  for (let i = 0; i < size; i++) view.setUint8(i, read());
  if (t.kind === 'float') return size === 4 ? view.getFloat32(0, true) : view.getFloat64(0, true);
  const bits = BigInt.asUintN(size * 8, view.getBigInt64(0, true));
  return Number(t.signed ? BigInt.asIntN(size * 8, bits) : bits);
}
const sizeOf = t => (t.kind === 'float' ? t.bytes || t.bits / 8 : t.kind === 'bool' ? 1 : t.bits / 8);

export class EEPROMClass {
  constructor(host) {
    this.host = host;
    this.avr = !!host.profile.avr;
    this.size = this.avr ? 1024 : 0;
    // The ESP32 works on a copy in its memory; only commit() saves it
    this.cells = this.avr ? (host.nvs.eeprom ||= {}) : { ...host.nvs.eeprom };
  }
  begin([size]) {
    if (!this.avr) this.size = int(size);
    return 1;
  }
  end() { this.commit(); }
  commit() {
    if (!this.avr) this.host.nvs.eeprom = { ...this.cells };
    return 1;
  }
  length() { return this.size; }
  get_(address) { return address >= 0 && address < this.size ? this.cells[address] ?? 255 : 255; }
  put_(address, value) {
    if (address < 0 || address >= this.size || this.get_(address) === (value & 255)) return;
    this.cells[address] = value & 255;
    if (this.avr) this.host.clock += 3300; // burning one byte takes this long
  }
  read([address]) { return this.get_(int(address)); }
  write([address, value]) { this.put_(int(address), int(value)); }
  update(args) { this.write(args); }
  put([address, value], { types }) { encode(value, types[1]).forEach((b, i) => this.put_(int(address) + i, b)); }
  get([address], { types, set }) {
    let at = int(address);
    set(1, decode(() => this.get_(at++), types[1]));
  }
}

// Preferences of the ESP32: names and values in the flash memory
const TYPES = {
  Int: [4, v => Math.trunc(v) | 0], UInt: [4, v => v >>> 0], Long: [4, v => Math.trunc(v) | 0], ULong: [4, v => v >>> 0],
  Short: [2, v => (v << 16) >> 16], UShort: [2, v => v & 65535], Char: [1, v => (v << 24) >> 24], UChar: [1, v => v & 255],
  Bool: [1, v => (v ? 1 : 0)], Float: [4, Math.fround], Double: [8, v => v]
};
export class Preferences {
  constructor(host) {
    this.host = host;
    this.space = '';
    this.open = false;
    this.readOnly = false;
  }
  key(name) { return this.space + '/' + String(name ?? ''); }
  usable() {
    if (!this.open) this.host.warn('prefs-closed', 'Call prefs.begin("name") before reading or saving values.');
    return this.open;
  }
  begin([name, readOnly]) {
    this.space = String(name ?? '');
    this.open = true;
    this.readOnly = !!readOnly;
    return 1;
  }
  end() { this.open = false; }
  clear() {
    if (!this.usable() || this.readOnly) return 0;
    const { nvs } = this.host;
    for (const k of Object.keys(nvs)) if (k.startsWith(this.space + '/')) delete nvs[k];
    return 1;
  }
  remove([name]) {
    if (!this.usable() || this.readOnly || !(this.key(name) in this.host.nvs)) return 0;
    delete this.host.nvs[this.key(name)];
    return 1;
  }
  isKey([name]) { return this.usable() && this.key(name) in this.host.nvs ? 1 : 0; }
  load([name, fallback]) { return this.usable() && this.key(name) in this.host.nvs ? this.host.nvs[this.key(name)] : fallback; }
  save(name, value, size) {
    if (!this.usable() || this.readOnly) return 0;
    const { host } = this;
    host.nvs[this.key(name)] = value;
    host.prefsLog.push({ t: host.clock / 1000, key: String(name), v: value });
    if (host.prefsLog.length > 500) host.prefsLog.splice(0, 100);
    return size;
  }
  getString([name, fallback = '']) { return String(this.load([name, fallback])); }
  putString([name, value]) { return this.save(name, String(value), String(value).length); }
}
for (const [type, [size, fit]] of Object.entries(TYPES)) {
  Preferences.prototype['get' + type] = function (args) { return Number(this.load(args) ?? 0); };
  Preferences.prototype['put' + type] = function ([name, value]) { return this.save(name, fit(Number(value)), size); };
}

// ---------- WiFi and web server of the ESP32 ----------
const CONNECT_US = 1200000, CONNECTED = 3, DISCONNECTED = 6;
export class WiFiClass {
  constructor(host) {
    this.host = host;
    this.net = host.wifiState;
    if (host.profile.avr) host.warn('no-wifi', W.noWifi, { board: host.profile.label });
  }
  get online() { return this.net.status === CONNECTED && this.host.clock - (this.net.beginAt || 0) >= CONNECT_US; }
  mode() { return 1; }
  begin([name]) {
    if (this.host.profile.avr) return DISCONNECTED;
    this.net.ssid = String(name || 'Workshop_WiFi');
    this.net.status = CONNECTED;
    this.net.beginAt = this.host.clock;
    return CONNECTED;
  }
  status() { return this.net.status === CONNECTED && !this.online ? 0 : this.net.status; }
  isConnected() { return this.online ? 1 : 0; }
  localIP() { return this.online ? this.net.ip : '0.0.0.0'; }
  RSSI() { return this.net.rssi; }
  macAddress() { return 'A0:B7:65:4C:1D:20'; }
  scanNetworks() { return 2; }
  SSID([i]) { return Number(i) === 1 ? 'Neighbor_Net' : this.net.ssid || 'Workshop_WiFi'; }
  disconnect() { this.net.status = DISCONNECTED; return 1; }
}
export class WebServer {
  constructor(host, args) {
    this.host = host;
    this.web = host.webState;
    if (args[0] !== undefined) this.web.port = int(args[0]);
    this.notFound = null;
    this.query = new Map();
  }
  on([path, fn]) { this.web.routes.set(String(path || '/'), fn); }
  onNotFound([fn]) { this.notFound = fn; }
  // the browser of the lab opens the first page by itself
  begin() {
    const { web } = this;
    web.begun = true;
    if (!web.queue.length && web.routes.has('/')) web.queue.push({ uri: '/' });
  }
  stop() { this.web.begun = false; }
  close() { this.stop(); }
  handleClient(args, { machine }) {
    const { web } = this;
    if (!web.begun || !web.queue.length) return undefined;
    const [path, query = ''] = web.queue.shift().uri.split('?');
    this.query = new Map(new URLSearchParams(query));
    web.uri = path;
    const handler = web.routes.get(path) || this.notFound;
    if (handler) return machine.callFn(handler);
    Object.assign(web, { lastCode: 404, lastType: 'text/plain', lastHtml: 'Not found: ' + path });
    return undefined;
  }
  send([code, type, body]) { Object.assign(this.web, { lastCode: Number(code) || 200, lastType: String(type || 'text/html'), lastHtml: String(body || ''), requests: this.web.requests + 1 }); }
  sendHeader() {}
  uri() { return this.web.uri; }
  arg([name]) { return this.query.get(String(name)) ?? ''; }
  hasArg([name]) { return this.query.has(String(name)) ? 1 : 0; }
  args() { return this.query.size; }
}
