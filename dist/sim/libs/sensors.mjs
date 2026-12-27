// DHT.h, Keypad.h, IRremote.hpp, MFRC522.h, RTClib.h, Adafruit_MPU6050.h and MPU6050.h
import { W } from '../warnings.mjs';
import { GRAVITY, i2cBegin, i2cExplain, i2cFind } from '../devices/bus.mjs';
import { int, partFor } from './util.mjs';

// ---------- DHT ----------
const DHT_PAUSE = 2e6; // the sensor needs two seconds; until then the library repeats the last result
export class DHT {
  constructor(host, args) {
    this.host = host;
    this.pin = int(args[0]);
    this.model = int(args[1]) || 11;
    this.started = false;
    this.readAt = -Infinity;
    this.last = null; // {temp, hum}, null = the sensor did not answer
  }
  begin() {
    if (!this.host.gpioOk(this.pin, 'DHT')) return;
    this.started = true;
    this.host.release(this.pin, 'INPUT_PULLUP');
  }
  *measure(force) {
    const { host } = this;
    if (!this.started) return null;
    if (!force && this.last && host.profile.avr && host.clock - this.readAt < DHT_PAUSE) return this.last;
    this.readAt = host.clock;
    const part = partFor(host, 'dht11', 'DHT', { DATA: this.pin });
    if (host.profile.avr) yield* host.spend(part ? 25000 : 21500);
    return (this.last = part && this.decode(part));
  }
  // The sensor sends whole numbers in bytes 0 and 2. A library set to DHT22 puts two bytes together and is wrong.
  decode(part) {
    const { temp, hum } = part.in;
    if (this.model === 11 || this.model === 12) return { temp, hum };
    part.warn('dht-type', W.dhtType);
    return { temp: (Math.trunc(temp) & 127) * 25.6, hum: Math.trunc(hum) * 25.6 };
  }
  *readTemperature([fahrenheit, force]) {
    const values = yield* this.measure(force);
    return values ? (fahrenheit ? values.temp * 1.8 + 32 : values.temp) : NaN;
  }
  *readHumidity([force]) {
    const values = yield* this.measure(force);
    return values ? values.hum : NaN;
  }
  *read([force]) { return (yield* this.measure(force)) !== null; }
  convertCtoF([c]) { return c * 1.8 + 32; }
  convertFtoC([f]) { return (f - 32) * 0.55555; }
  *computeHeatIndex(args) {
    if (args.length >= 2) return heatIndex(args[0], args[1], args[2] ?? 1);
    const fahrenheit = args[0] ?? 1, values = yield* this.measure();
    return values ? heatIndex(fahrenheit ? values.temp * 1.8 + 32 : values.temp, values.hum, fahrenheit) : NaN;
  }
}
// Formula of the US weather service, as in the library
function heatIndex(temperature, humidity, fahrenheit) {
  const t = fahrenheit ? temperature : temperature * 1.8 + 32, h = humidity;
  let hi = 0.5 * (t + 61 + (t - 68) * 1.2 + h * 0.094);
  if (hi > 79) {
    hi = -42.379 + 2.04901523 * t + 10.14333127 * h - 0.22475541 * t * h - 0.00683783 * t * t - 0.05481717 * h * h
      + 0.00122874 * t * t * h + 0.00085282 * t * h * h - 0.00000199 * t * t * h * h;
    if (h < 13 && t >= 80 && t <= 112) hi -= (13 - h) * 0.25 * Math.sqrt((17 - Math.abs(t - 95)) * 0.05882);
    else if (h > 85 && t >= 80 && t <= 87) hi += (h - 85) * 0.1 * ((87 - t) * 0.2);
  }
  return fahrenheit ? hi : (hi - 32) * 0.55555;
}

// ---------- keypad ----------
const IDLE = 0, PRESSED = 1, HOLD = 2, RELEASED = 3;
const SLOTS = 10; // so many keys can be down at once
export class Keypad {
  constructor(host, args) {
    this.host = host;
    const [map, rowPins, colPins, rows, cols] = args;
    this.map = typeof map === 'string' ? Array.from(map, c => c.charCodeAt(0)) : (map || []).flat();
    this.rows = Array.from({ length: int(rows) }, (_, i) => int(rowPins?.[i]));
    this.cols = Array.from({ length: int(cols) }, (_, i) => int(colPins?.[i]));
    this.usable = [...this.rows, ...this.cols].every(p => host.gpioOk(p, 'Keypad'));
    this.key = Array.from({ length: SLOTS }, () => ({ kchar: 0, kcode: -1, kstate: IDLE, stateChanged: false }));
    this.debounce = 10;
    this.holdTime = 500;
    this.scannedAt = this.pressedAt = 0;
    this.listener = null;
    this.single = false;
    this.checked = false;
  }
  setDebounceTime([ms]) { this.debounce = Math.max(1, int(ms)); }
  setHoldTime([ms]) { this.holdTime = int(ms); }
  addEventListener([fn]) { this.listener = fn; }
  getState() { return this.key[0].kstate; }
  keyStateChanged() { return this.key[0].stateChanged; }
  isPressed([letter]) { return this.key.some(k => k.kchar === int(letter) && k.kstate === PRESSED && k.stateChanged); }

  getKey(args, ctx) {
    this.single = true;
    const events = [], active = this.look(events), first = this.key[0];
    const letter = active && first.stateChanged && first.kstate === PRESSED ? first.kchar : 0;
    if (!letter) this.single = false;
    return this.tell(events, ctx, letter);
  }
  getKeys(args, ctx) {
    const events = [], active = this.look(events);
    return this.tell(events, ctx, active);
  }
  *waitForKey(args, ctx) {
    for (;;) {
      let letter = this.getKey(args, ctx);
      if (typeof letter === 'object') letter = yield* letter;
      if (letter) return letter;
      yield* this.host.spend(500);
    }
  }
  // The listener of the sketch hears about every change before the answer comes back
  tell(events, ctx, result) {
    if (!this.listener || !events.length) return result;
    const { listener } = this;
    return (function* () {
      for (const letter of events) yield* ctx.machine.callFn(listener, [letter]);
      return result;
    })();
  }
  look(events) {
    const now = Math.floor(this.host.clock / 1000);
    if (now - this.scannedAt <= this.debounce) return false;
    const down = this.scan();
    this.scannedAt = now;
    return this.update(down, now, events);
  }
  // One column after the other goes LOW; a pressed key pulls its row down with it
  scan() {
    const { host, rows, cols } = this, down = new Set();
    if (!this.usable) return down;
    if (!this.checked) this.check();
    host.clock += 300;
    for (const row of rows) host.release(row, 'INPUT_PULLUP');
    if (this.nothingPressed()) return down;
    cols.forEach((col, c) => {
      host.drive(col, 0);
      rows.forEach((row, r) => { if (host.levelOf(row) === 0) down.add(r * cols.length + c); });
      host.release(col, 'INPUT');
    });
    return down;
  }
  // Saves the work of a real scan for a keypad that nobody touches
  nothingPressed() {
    const pads = this.host.devices.filter(d => d.type === 'keypad');
    return pads.length > 0 && pads.every(d => d.in.key === null) && !this.host.devices.some(d => d.type === 'button');
  }
  check() {
    this.checked = true;
    const { host, rows, cols } = this, legs = {};
    if (host.devices.some(d => d.type === 'button') && !host.devices.some(d => d.type === 'keypad')) return; // a home-made matrix
    rows.forEach((pin, i) => { if (i < 4) legs['R' + (i + 1)] = pin; });
    cols.forEach((pin, i) => { if (i < 4) legs['C' + (i + 1)] = pin; });
    partFor(host, 'keypad', 'Keypad', legs);
  }
  // The list of keys and their states, step by step as in the library
  update(down, now, events) {
    const { key } = this;
    for (const k of key) if (k.kstate === IDLE) k.kchar = 0, k.kcode = -1, k.stateChanged = false;
    const total = this.rows.length * this.cols.length;
    for (let code = 0; code < total; code++) {
      const known = key.findIndex(k => k.kcode === code);
      if (known >= 0) this.next(known, down.has(code), now, events);
      else if (down.has(code)) {
        const free = key.findIndex(k => k.kchar === 0);
        if (free < 0) continue;
        Object.assign(key[free], { kchar: this.map[code] ?? 0, kcode: code, kstate: IDLE });
        this.next(free, true, now, events);
      }
    }
    return key.some(k => k.stateChanged);
  }
  next(i, closed, now, events) {
    const k = this.key[i], go = state => {
      k.kstate = state;
      k.stateChanged = true;
      if (!this.single || i === 0) events.push(k.kchar);
    };
    k.stateChanged = false;
    if (k.kstate === IDLE) {
      if (closed) go(PRESSED), this.pressedAt = now;
    } else if (k.kstate === PRESSED) {
      if (now - this.pressedAt > this.holdTime) go(HOLD);
      else if (!closed) go(RELEASED);
    } else if (k.kstate === HOLD) {
      if (!closed) go(RELEASED);
    } else go(IDLE);
  }
}

// ---------- infrared ----------
const NEC = 8, GAP = 5000; // the library waits for 5 ms of silence before a message is complete
const reversed = byte => { let r = 0; for (let i = 0; i < 8; i++) if ((byte >> i) & 1) r |= 128 >> i; return r; };
export class IRrecv {
  constructor(host, args) {
    this.host = host;
    this.pin = args[0] === undefined ? null : int(args[0]);
    this.on = false;
    this.current = null;    // the message that waits until resume()
    this.heard = null;      // the last one that was dealt with
    this.listenFrom = 0;
    this.decodedIRData = { protocol: 0, address: 0, command: 0, extra: 0, numberOfBits: 0, flags: 0, decodedRawData: 0 };
  }
  begin([pin]) {
    this.pin = int(pin);
    this.enableIRIn();
  }
  enableIRIn() {
    if (this.pin === null || !this.host.gpioOk(this.pin, 'IrReceiver')) return;
    this.host.release(this.pin, 'INPUT');
    this.on = true;
    this.resume();
    this.part();
  }
  start() { this.enableIRIn(); }
  disableIRIn() { this.on = false; }
  stop() { this.on = false; }
  restartAfterSend() { this.enableIRIn(); }
  part() { return partFor(this.host, 'irrecv', 'IrReceiver', { OUT: this.pin }); }
  available() { return this.receive() !== null; }
  isIdle() { return !this.host.devices.some(d => d.type === 'irrecv' && this.host.clock < d.busyUntil); }
  receive() {
    if (!this.on || this.current) return this.current;
    const message = this.part()?.message;
    if (!message || message === this.heard || message.start < this.listenFrom || this.host.clock < message.end + GAP) return null;
    return (this.current = message);
  }
  // decode() is for new sketches, decode(&results) fills the variable of old ones
  decode([results]) {
    const message = this.receive();
    if (!message) return 0;
    const { code } = message, raw = (((255 - code) << 24) | (code << 16) | 0xff00) >>> 0;
    Object.assign(this.decodedIRData, { protocol: NEC, address: 0, command: code, extra: 0, numberOfBits: 32, flags: 0, decodedRawData: raw });
    if (results && typeof results === 'object') {
      const first = reversed(code); // old versions counted the first bit as the highest one
      Object.assign(results, { value: (0xff0000 | (first << 8) | (255 - first)) >>> 0, bits: 32, decode_type: NEC, address: 0, command: code, isRepeat: 0 });
    }
    return 1;
  }
  resume() {
    this.heard = this.host.devices.find(d => d.type === 'irrecv' && d.message)?.message ?? this.heard;
    this.current = null;
    this.listenFrom = this.host.clock;
  }
  printIRResultShort() {
    const d = this.decodedIRData, hex = v => '0x' + v.toString(16).toUpperCase();
    if (d.protocol) this.host.print(`Protocol=NEC Address=${hex(d.address)}, Command=${hex(d.command)}, Raw-Data=${hex(d.decodedRawData)}, 32 bits, LSB first\r\n`);
  }
  printIRSendUsage() {
    const d = this.decodedIRData;
    if (d.protocol) this.host.print(`Send with: IrSender.sendNEC(0x0, 0x${d.command.toString(16).toUpperCase()}, <numberOfRepeats>);\r\n`);
  }
  getProtocolString() { return this.decodedIRData.protocol ? 'NEC' : 'UNKNOWN'; }
  blink13() {}
}
export class DecodeResults {
  constructor() { Object.assign(this, { value: 0, bits: 0, decode_type: 0, address: 0, command: 0, isRepeat: 0 }); }
}

// ---------- RFID ----------
const MIFARE_1K = 4;
export class MFRC522 {
  constructor(host, args) {
    this.host = host;
    this.pins(args);
    this.uid = { size: 0, uidByte: new Array(10).fill(0), sak: 0 };
  }
  pins([select, reset]) {
    if (select !== undefined) this.select = int(select);
    if (reset !== undefined) this.reset = int(reset);
  }
  // Every call goes through the SPI pins of the board, the select pin and the reset pin
  part(quiet) {
    const { host } = this, { sck, miso, mosi, ss } = host.spiPins || host.profile.spi;
    const legs = { SDA: this.select ?? ss, SCK: sck, MOSI: mosi, MISO: miso };
    if (this.reset !== undefined && this.reset < 100) legs.RST = this.reset;
    const part = partFor(host, 'rfid', 'MFRC522', legs, { quiet });
    if (part && !host.spiBegun) {
      part.warn('spi-begin', W.spiBegin);
      return null;
    }
    return part;
  }
  *PCD_Init(args) {
    this.pins(args);
    const { host } = this;
    for (const pin of [this.select, this.reset]) if (pin !== undefined && host.gpioOk(pin, 'MFRC522')) host.drive(pin, 1);
    yield* host.spend(50000);
    const part = this.part();
    if (part) part.ready = true, part.card = 'idle';
  }
  PCD_Reset() { const part = this.part(true); if (part) part.ready = false; }
  *PICC_IsNewCardPresent() {
    const answer = this.part(true)?.request() || false;
    yield* this.host.spend(answer ? 2000 : 25000); // without a card the reader waits until its timer runs out
    return answer;
  }
  *PICC_ReadCardSerial() {
    const bytes = this.part(true)?.select();
    yield* this.host.spend(bytes ? 4000 : 25000);
    if (!bytes) return 0;
    this.uid.size = bytes.length;
    this.uid.sak = 0x08;
    bytes.forEach((b, i) => { this.uid.uidByte[i] = b; });
    return 1;
  }
  PICC_HaltA() { this.part(true)?.halt(); return 0; }
  PCD_StopCrypto1() {}
  PICC_GetType([sak]) { return (int(sak) & 127) === 8 ? MIFARE_1K : 0; }
  PICC_GetTypeName([type]) { return int(type) === MIFARE_1K ? 'MIFARE 1KB' : 'Unknown type'; }
  PICC_DumpDetailsToSerial() {
    const uid = this.uid.uidByte.slice(0, this.uid.size).map(b => ' ' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
    this.host.print(`Card UID:${uid}\r\nCard SAK: 08\r\nPICC type: MIFARE 1KB\r\n`);
  }
  PICC_DumpToSerial() {
    this.PICC_DumpDetailsToSerial();
    this.PICC_HaltA();
  }
  PCD_DumpVersionToSerial() {
    if (this.part()) this.host.print('Firmware Version: 0x92 = v2.0\r\n');
    else this.host.print('Firmware Version: 0x0 = (unknown)\r\nWARNING: Communication failure, is the MFRC522 properly connected?\r\n');
  }
  PCD_PerformSelfTest() { return this.part() !== null; }
  PCD_SetAntennaGain() {}
  PCD_GetAntennaGain() { return 0x40; }
  PCD_AntennaOn() {}
  PCD_AntennaOff() {}
}

// ---------- date and time ----------
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = n => String(n).padStart(2, '0');
export class DateTime {
  // nothing, seconds since 1970, another DateTime, year/month/day/hour/minute/second, or the texts __DATE__, __TIME__
  constructor(host, args = []) {
    const [a, b] = args;
    if (a instanceof DateTime) this.fields = [...a.fields];
    else if (typeof a === 'string') this.fields = b === undefined ? (a.match(/\d+/g) || []).map(Number) : fromCompiler(a, String(b));
    else if (args.length === 1) this.fields = fromSeconds(Number(a));
    else this.fields = args.length ? args.map(int) : [2000, 1, 1];
    while (this.fields.length < 6) this.fields.push(0);
    if (this.fields[0] < 100) this.fields[0] += 2000;
  }
  static raw(fields) { return Object.assign(new DateTime(), { fields }); }
  get seconds() {
    const [y, mo, d, h, m, s] = this.fields;
    return Date.UTC(y, mo - 1, d, h, m, s) / 1000;
  }
  year() { return this.fields[0]; }
  month() { return this.fields[1]; }
  day() { return this.fields[2]; }
  hour() { return this.fields[3]; }
  minute() { return this.fields[4]; }
  second() { return this.fields[5]; }
  twelveHour() { return this.fields[3] % 12 || 12; }
  isPM() { return this.fields[3] >= 12; }
  dayOfTheWeek() { return new Date(this.seconds * 1000).getUTCDay(); }
  unixtime() { return this.seconds; }
  secondstime() { return this.seconds - 946684800; }
  isValid() { return this.fields[0] < 2100 && fromSeconds(this.seconds).every((v, i) => v === this.fields[i]); }
  timestamp([kind = 0]) {
    const [y, mo, d, h, m, s] = this.fields, date = `${y}-${two(mo)}-${two(d)}`, time = `${two(h)}:${two(m)}:${two(s)}`;
    return kind === 1 ? time : kind === 2 ? date : date + 'T' + time;
  }
}
function fromSeconds(seconds) {
  const d = new Date(seconds * 1000);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()];
}
function fromCompiler(date, time) {
  const [month, day, year] = date.trim().split(/\s+/);
  return [int(year), MONTHS.indexOf(month) + 1, int(day), ...time.split(':').map(int)];
}
export class TimeSpan {
  constructor(host, args) {
    const [a = 0, h, m = 0, s = 0] = args.map(int);
    this.seconds_ = args.length > 1 ? ((a * 24 + h) * 60 + m) * 60 + s : a;
  }
  days() { return Math.trunc(this.seconds_ / 86400); }
  hours() { return Math.trunc(this.seconds_ / 3600) % 24; }
  minutes() { return Math.trunc(this.seconds_ / 60) % 60; }
  seconds() { return this.seconds_ % 60; }
  totalseconds() { return this.seconds_; }
}
export class RTC {
  constructor(host, args, ctx) {
    this.host = host;
    this.what = ctx.cls;
  }
  clock() {
    const clock = i2cFind(this.host, 0x68).find(d => d.type === 'rtc');
    if (!clock) i2cExplain(this.host, 0x68, ['rtc'], this.what);
    return clock;
  }
  begin() {
    i2cBegin(this.host);
    return this.clock() ? 1 : 0;
  }
  adjust([time]) { this.clock()?.adjust(time instanceof DateTime ? time.seconds : Number(time) || 0, this.host.clock); }
  now() {
    const clock = this.clock();
    this.host.clock += 1200;
    // with nothing on the bus every byte reads as 0xFF, and that gives this strange date
    return clock ? new DateTime(this.host, [clock.seconds(this.host.clock)]) : DateTime.raw([2165, 165, 165, 165, 165, 85]);
  }
  lostPower() { return this.clock() ? 0 : 1; }
  isrunning() { return this.clock() ? 1 : 0; }
  getTemperature() { return this.clock() ? 24.25 : 0; }
  disable32K() {}
  enable32K() {}
  clearAlarm() {}
  disableAlarm() {}
  writeSqwPinMode() {}
}

// ---------- motion sensor ----------
const vector = () => ({ x: 0, y: 0, z: 0 });
export class SensorEvent {
  constructor() { Object.assign(this, { acceleration: vector(), gyro: vector(), magnetic: vector(), temperature: 0, timestamp: 0, type: 0 }); }
}
class Mpu {
  constructor(host, args) {
    this.host = host;
    this.address = int(args[0]) || 0x68;
  }
  sensor(quiet) {
    const found = i2cFind(this.host, this.address).find(d => d.type === 'mpu6050');
    if (!found && !quiet) i2cExplain(this.host, this.address, ['mpu6050'], 'MPU6050');
    return found;
  }
  register(address, value) { this.sensor(true)?.receive([address, value]); }
  read(address) { return this.sensor(true)?.registers[address] ?? 0; }
}
const RAW_G = 16384, RAW_DEG = 131;
export class Adafruit_MPU6050 extends Mpu {
  constructor(host) { super(host, []); }
  *begin([address]) {
    if (address !== undefined) this.address = int(address);
    i2cBegin(this.host);
    if (!this.sensor()) return 0;
    this.register(0x6b, 0x01);
    this.register(0x1c, 0);
    this.register(0x1b, 1 << 3);
    this.register(0x1a, 0);
    yield* this.host.spend(100000);
    return 1;
  }
  // a sensor that does not answer leaves the old numbers in the variables
  getEvent([accel, gyro, temp]) {
    const sensor = this.sensor();
    this.host.clock += 600;
    if (!sensor) return 0;
    const [ax, ay, az, t, gx, gy, gz] = sensor.sample(), g = GRAVITY / (RAW_G >> this.getAccelerometerRange());
    const rad = Math.PI / 180 / (RAW_DEG / 2 ** this.getGyroRange()), timestamp = Math.floor(this.host.clock / 1000);
    if (accel) Object.assign(accel, { acceleration: { x: ax * g, y: ay * g, z: az * g }, type: 1, timestamp });
    if (gyro) Object.assign(gyro, { gyro: { x: gx * rad, y: gy * rad, z: gz * rad }, type: 4, timestamp });
    if (temp) Object.assign(temp, { temperature: t / 340 + 36.53, type: 13, timestamp });
    return 1;
  }
  setAccelerometerRange([range]) { this.register(0x1c, (int(range) & 3) << 3); }
  getAccelerometerRange() { return (this.read(0x1c) >> 3) & 3; }
  setGyroRange([range]) { this.register(0x1b, (int(range) & 3) << 3); }
  getGyroRange() { return (this.read(0x1b) >> 3) & 3; }
  setFilterBandwidth([band]) { this.register(0x1a, int(band) & 7); }
  getFilterBandwidth() { return this.read(0x1a) & 7; }
  setSampleRateDivisor([divisor]) { this.register(0x19, int(divisor) & 255); }
  enableSleep([on]) { this.register(0x6b, on ? 0x41 : 0x01); return 1; }
}
// The older library gives the raw 16-bit numbers
export class MPU6050 extends Mpu {
  initialize() {
    this.sensor();
    this.register(0x6b, 0x01);
    this.register(0x1b, 0);
    this.register(0x1c, 0);
  }
  testConnection() { return this.sensor() ? 1 : 0; }
  words() {
    this.host.clock += 600;
    return this.sensor()?.sample() || new Array(7).fill(0);
  }
  getMotion6(args, { set }) {
    const [ax, ay, az, , gx, gy, gz] = this.words();
    [ax, ay, az, gx, gy, gz].forEach((v, i) => set(i, v));
  }
  getAcceleration(args, { set }) { this.words().slice(0, 3).forEach((v, i) => set(i, v)); }
  getRotation(args, { set }) { this.words().slice(4).forEach((v, i) => set(i, v)); }
  getAccelerationX() { return this.words()[0]; }
  getAccelerationY() { return this.words()[1]; }
  getAccelerationZ() { return this.words()[2]; }
  getTemperature() { return this.words()[3]; }
  getRotationX() { return this.words()[4]; }
  getRotationY() { return this.words()[5]; }
  getRotationZ() { return this.words()[6]; }
  setFullScaleAccelRange([range]) { this.register(0x1c, (int(range) & 3) << 3); }
  setFullScaleGyroRange([range]) { this.register(0x1b, (int(range) & 3) << 3); }
}
