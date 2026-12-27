// Simulator: runs a compiled sketch against a diagram. The UI calls advance() once per frame;
// tests call runFor() with scripted actions. All times are virtual microseconds.
//
// How a change travels: the sketch writes a pin -> if only chip inputs hang on that net, the chips get the new
// level directly (propagate) -> otherwise the circuit is solved again (refresh). The parts live in devices/,
// the libraries of the sketch in libs/. Whatever happens later by itself (an echo, a bouncing contact, the end
// of a tone) is an event: schedule(time, fn).
import { compile, Machine, CodeError, fmtValue, printf } from './arduino.mjs';
import { SerialInput } from './serial-input.mjs';
import { buildNets, pinsOf, isBreadboard } from './circuit.mjs';
import { BOARDS, boardOf } from './boards.mjs';
import { Engine } from './solver.mjs';
import { createDevice, inputsOf } from './devices/index.mjs';
import { reacts, settles, Persistence, SOLVE } from './devices/base.mjs';
import { brightness } from './devices/basic.mjs';
import { W } from './warnings.mjs';

const MODE = { 0: 'INPUT', 1: 'INPUT', 3: 'OUTPUT', 5: 'INPUT_PULLUP', 9: 'INPUT_PULLDOWN' };
const MERGE_US = 20;   // writes closer together than this are solved once, as the lamps cannot show them anyway
const MERGE_MAX = 200; // but a burst never waits longer than this
const WIRE_OHMS = 0.02;

export class Simulator {
  // opts.nvs: what the board keeps without power (Preferences, EEPROM); the lab keeps one per lesson
  constructor(diagram, code, opts = {}) {
    this.diagram = diagram;
    this.code = code;
    this.baud = 115200;
    this.nvs = opts.nvs || {};
    this.reset();
  }

  reset() {
    this.clock = 0;       // time of the statement that runs now
    this.now = 0;         // time up to which advance() was asked to run
    this.deadline = 0;    // the interpreter gives control back at this time
    this.nextT = Infinity;
    this.queue = [];      // events, soonest first
    this.pins = {};
    this.out = '';
    this.serialLog = [];
    this.ledLog = [];
    this.buzzerLog = [];
    this.relayLog = [];
    this.writes = [];
    this.events = [];
    this.warnings = [];
    this.warned = new Set();
    this.leds = {};
    this.ledI = {};
    this.logged = {};
    this.buzzers = {};
    this.relays = {};
    this.irqs = {};
    this.irqCount = 0;
    this.pendingIsr = [];
    this.interruptsEnabled = true;
    this.status = 'idle';
    this.error = null;
    this.line = 0;
    this.lineStop = null;
    this.begun = false;
    this.codeBaud = null;
    this.txDone = this.txUntil = this.rxUntil = 0;
    this.rx = new SerialInput(this);
    this.seed = 1;
    this.rand = null;
    this.adcRef = null;
    this.adcBits = this.dacBits = null;
    this.servoCount = 0;
    this.i2cPins = this.spiPins = null; // chosen by the sketch of an ESP32
    this.spiBegun = false;
    this.prefsLog = [];
    this.oledState = { begun: false, size: 1, color: 1, cx: 0, cy: 0, buf: [], screen: [], draws: 0, invert: false };
    this.wifiState = { status: 6, ssid: '', ip: '192.168.1.42', rssi: -52 };
    this.webState = { begun: false, port: 80, routes: new Map(), queue: [], uri: '/', lastCode: 0, lastType: '', lastHtml: '', requests: 0 };
    this.dirty = true;
    this.dirtyAt = this.dirtySince = this.t = 0;
    this.version = 0;     // counts solutions, so that electric() knows when its answer is old
    this.solves = 0;
    this.powered = false;
    this.builtinGlow = new Persistence();
    this.engine = null;
    this.devices = null;
    this.byId = {};
    this.inputs = {};
    for (const part of this.diagram.parts) {
      const first = inputsOf(part);
      if (first) this.inputs[part.id] = first;
    }
  }

  compile() {
    const { profile } = boardOf(this.diagram);
    try {
      this.program = compile(this.code, { board: profile?.type || 'esp32' });
      return null;
    } catch (e) {
      if (e instanceof CodeError) return e;
      throw e;
    }
  }

  start() {
    this.reset();
    const e = this.compile();
    if (e) {
      this.error = e;
      this.status = 'error';
      return e;
    }
    this.powered = true;
    this.prepare();
    const { count, part } = boardOf(this.diagram);
    if (!part) this.warn('no-board', W.noBoard);
    if (count > 1) {
      if (this.profile.type === 'esp32') this.warn('two-boards','Only the first ESP32 is simulated.');
      else this.warn('two-boards', W.twoBoards, { board: this.profile.label });
    }
    this.machine = new Machine(this.program, this);
    this.gen = this.machine.run();
    this.status = 'running';
    this.refresh(true);
    return null;
  }

  stop() {
    this.status = this.status === 'error' ? 'error' : 'stopped';
    this.gen = null;
    if (this.engine && this.powered) { // take the board's power away, then everything goes dark by itself
      this.powered = false;
      for (const source of this.sources) source.g = 0;
      for (const io of Object.values(this.io)) io.set(null, 0);
      this.pins = {};
      this.pwm = [];
      this.queue.length = 0;
      this.nextT = Infinity;
      this.touch();
      this.refresh(true);
    }
    this.leds = {};
    this.buzzers = {};
    this.relays = {};
  }

  // Run until the virtual clock reaches now+us
  advance(us) {
    if (this.status !== 'running') return;
    this.now += us;
    this.guarded(() => {
      this.run();
      if (this.clock >= this.nextT) this.runEvents();
      this.applyLoads();
      this.refresh();
    });
  }
  run() {
    while (this.clock < this.now) {
      if (this.clock >= this.nextT) this.runEvents();
      this.deadline = Math.min(this.now, this.nextT);
      if (this.gen.next().done) {
        this.status = 'stopped';
        break;
      }
    }
  }
  guarded(work) {
    try {
      work();
    } catch (e) {
      this.status = 'error';
      this.error = e instanceof CodeError ? e : new CodeError('Simulator error: ' + e.message);
      if (!(e instanceof CodeError)) console.error(e);
    }
  }

  // actions: {at:ms, set:partId, key, value} and the older {at, press|release|pot|ldr|dht|pir|http|serial}
  runFor(ms, actions = []) {
    const end = this.now + ms * 1000;
    const todo = [...actions].sort((a, b) => a.at - b.at);
    while (this.now < end && this.status === 'running') {
      const next = todo.length ? Math.min(todo[0].at * 1000, end) : end;
      const step = Math.min(next - this.now, 10000);
      if (step > 0) this.advance(step);
      while (todo.length && todo[0].at * 1000 <= this.now) this.act(todo.shift());
    }
    return this;
  }
  act(a) {
    if (a.set !== undefined) this.setInput(a.set, a.key, a.value);
    if (a.press !== undefined) this.press(a.press, true);
    if (a.release !== undefined) this.press(a.release, false);
    if (a.pot !== undefined) this.setPot(a.pot, a.pos);
    if (a.ldr !== undefined) this.setLight(a.ldr, a.light);
    if (a.dht !== undefined) this.setDht(a.dht, a);
    if (a.pir !== undefined) this.setPir(a.pir, a.motion);
    if (a.http !== undefined) this.requestHttp(a.http);
    if (a.serial !== undefined) this.receiveSerial(a.serial);
  }

  // Slow motion: run until the next source line starts. The interpreter keeps `line` up to date and calls
  // lineStop(line) when it changes; if that returns true it gives control back before running the line.
  // Returns the line, or 0 if the sketch stayed on the same line for `limitMs` (a waiting loop) or ended.
  stepLine(limitMs = 60000) {
    if (this.status !== 'running') return 0;
    const from = this.clock, limit = from + limitMs * 1000;
    let hit = 0;
    this.lineStop = line => { hit = line; return true; };
    this.guarded(() => {
      for (let i = 0; i < 200000 && !hit && this.clock < limit; i++) {
        if (this.clock >= this.nextT) this.runEvents();
        this.deadline = Math.min(limit, this.nextT);
        if (this.gen.next().done) {
          this.status = 'stopped';
          break;
        }
      }
      this.now = Math.max(this.now, this.clock);
      this.refresh();
    });
    this.lineStop = null;
    return hit;
  }

  // ---------- events ----------
  schedule(t, fn) {
    const { queue } = this;
    let i = queue.length;
    while (i > 0 && queue[i - 1].t > t) i--;
    queue.splice(i, 0, { t, fn });
    this.nextT = queue[0].t;
    if (this.nextT < this.deadline) this.deadline = this.nextT; // the interpreter must stop there
  }
  runEvents() {
    while (this.queue.length && this.queue[0].t <= this.clock) {
      const { t, fn } = this.queue.shift();
      this.nextT = this.queue.length ? this.queue[0].t : Infinity;
      if (this.dirty && this.dirtyAt < t) this.refresh(true); // first what happened before
      fn(t);
      if (this.dirty) this.refresh(true);
    }
  }

  // Warnings keep an English template so that the UI can translate them; msg is the filled-in English text
  warn(key, tpl, vars = {}) {
    if (this.warned.has(key)) return;
    this.warned.add(key);
    let msg = tpl;
    for (const k in vars) msg = msg.split('{' + k + '}').join(vars[k]);
    this.warnings.push({ key, tpl, vars, msg, t: this.clock / 1000 });
  }
  random() { return this.rand ? this.rand() : Math.random(); }
  randomSeed(s) {
    let x = (Number(s) >>> 0) || 1;
    this.rand = () => {
      x ^= x << 13;
      x >>>= 0;
      x ^= x >>> 17;
      x ^= x << 5;
      x >>>= 0;
      return x / 4294967296;
    };
  }

  // ---------- inputs ----------
  // keys and values as in the catalogue: setInput('btn1', 'down', true), setInput('pad', 'key', '5' or null)
  setInput(id, key, value) {
    const device = this.device_(id);
    if (!device) return false;
    const t = Math.max(this.clock, this.now);
    device.set(key, value, t);
    this.events.push({ t: t / 1000, id, [key]: this.inputs[id]?.[key] ?? value });
    if (this.events.length > 5000) this.events.splice(0, 1000);
    if (this.dirty) this.refresh(true);
    return true;
  }
  device_(id) {
    if (!this.devices) this.prepare();
    return this.byId[id];
  }
  press(id, down) {
    const s = this.inputs[id];
    if (!s || s.down === down) return;
    this.setInput(id, 'down', down);
  }
  setPot(id, pos) { if (this.inputs[id]) this.setInput(id, 'pos', pos); }
  setLight(id, light) { if (this.inputs[id]) this.setInput(id, 'light', light); }
  setDht(id, { temp, hum }) {
    if (!this.inputs[id]) return;
    if (temp !== undefined) this.setInput(id, 'temp', temp);
    if (hum !== undefined) this.setInput(id, 'hum', hum);
  }
  setPir(id, motion) { if (this.inputs[id] && this.inputs[id].motion !== !!motion) this.setInput(id, 'motion', !!motion); }
  requestHttp(uri) {
    if (this.status !== 'running' || !this.webState.begun) return false;
    this.webState.queue.push({ uri: String(uri || '/') });
    this.events.push({ t: this.now / 1000, http: String(uri || '/') });
    return true;
  }
  receiveSerial(text) {
    if (this.status !== 'running' || !this.begun) return false;
    if (!this.rx.enqueue(text)) return false;
    this.rxUntil = this.now + 30000 + String(text).length * 87;
    return true;
  }

  // The state of one part for the 3D bench, in the shape the catalogue documents. Works before start(), too.
  state(id) {
    const device = this.device_(id);
    return device ? device.state(Math.max(this.now, this.clock)) : null;
  }

  // ---------- pins, called by the interpreter ----------
  pin(p) { return this.pins[p] || (this.pins[p] = { mode: null, out: 0, duty: null, tone: null, servo: 0, hz: 0, bits: 8, toneEvent: false }); }
  // What the board prints next to a pin: '9', 'A0' on an Uno; the GPIO number on an ESP32
  pinName(p) { return this.profile.avr ? this.profile.gpioPin[p] : p; }
  gpioOk(pin, fn) {
    pin = Number(pin);
    const { profile } = this;
    if (!(pin in profile.gpioPin)) {
      if (profile.type === 'esp32') this.warn('pin' + pin,'GPIO {pin} is not on this ESP32 DevKit board ({fn}). Check the pin number.',{ pin, fn });
      else this.warn('pin' + pin, W.noPin, { pin, fn, board: profile.label });
      return false;
    }
    if (profile.uart.has(pin)) {
      if (!profile.avr) this.warn('uart' + pin,'GPIO {pin} is used by the USB serial connection. Pick another pin.',{ pin });
      else if (this.begun) this.warn('uart' + pin, W.uart, { pin });
    }
    if (profile.analogOnly?.has(pin) && fn !== 'analogRead') {
      this.warn('analog-only' + pin, W.analogOnly, { pin: profile.gpioPin[pin] });
      return false;
    }
    return true;
  }
  pinMode(p, m) {
    if (!this.gpioOk(p, 'pinMode')) return;
    p = Number(p);
    this.flushBurst();
    const s = this.pin(p), { profile } = this;
    s.mode = MODE[m] || 'INPUT';
    if (profile.avr) { // the pull-up is the output bit of an input pin
      if (s.mode === 'INPUT_PULLUP') s.out = 1;
      else if (s.mode === 'INPUT') s.out = 0;
      s.duty = null;
    }
    if (s.mode === 'OUTPUT' && profile.inputOnly.has(p)) this.warn('io' + p,'GPIO {pin} is input-only: it cannot drive an LED. Use a pin such as 23 or 25.',{ pin: p });
    this.pinChanged(p, s);
  }
  logWrite(w) {
    this.writes.push(w);
    if (this.writes.length > 6000) this.writes.splice(0, 2000);
  }
  digitalWrite(p, v) {
    if (!this.gpioOk(p, 'digitalWrite')) return;
    p = Number(p);
    const s = this.pin(p), out = v ? 1 : 0;
    // Writing the value a pin already has changes nothing in the circuit (sketches often rewrite every loop)
    const same = s.mode === 'OUTPUT' && s.duty === null && !s.tone && !s.servo && s.out === out;
    if (!same) this.flushBurst();
    if (s.mode !== 'OUTPUT') {
      if (this.profile.avr && !s.mode) this.forgotOutput(p, s, v);
      else if (s.mode && s.mode.startsWith('INPUT')) s.mode = v ? 'INPUT_PULLUP' : 'INPUT';
      else this.warnNoMode(p);
    }
    s.out = out;
    s.duty = null;
    s.servo = 0;
    this.logWrite({ t: this.clock / 1000, pin: p, v: out });
    if (!same) this.pinChanged(p, s);
  }
  warnNoMode(p) {
    this.warn('nomode' + p,'digitalWrite({pin}) before pinMode({pin}, OUTPUT): the pin is not driven.',{ pin: p });
  }
  // On an Uno every pin starts as an input, and HIGH only switches its pull-up on: an LED glows very weakly.
  // Writing first and calling pinMode() a moment later is good style for relays, so wait before complaining.
  forgotOutput(p, s, v) {
    s.mode = v ? 'INPUT_PULLUP' : 'INPUT';
    if (!v) return;
    this.schedule(this.clock + 200000, () => { if (s.mode === 'INPUT_PULLUP') this.warnNoMode(p); });
  }
  // A library moves a pin itself: like pinMode + digitalWrite, but not in the log of the sketch
  drive(p, v) {
    const s = this.pin(p);
    if (s.mode === 'OUTPUT' && s.duty === null && s.out === v) return;
    this.flushBurst();
    s.mode = 'OUTPUT';
    s.out = v;
    s.duty = null;
    this.pinChanged(p, s);
  }
  // A library lets go of a pin and listens to it: mode 'INPUT' or 'INPUT_PULLUP'
  release(p, mode) {
    const s = this.pin(p);
    if (s.mode === mode && s.duty === null && !s.servo) return;
    this.flushBurst();
    s.mode = mode;
    s.out = mode === 'INPUT_PULLUP' && this.profile.avr ? 1 : 0;
    s.duty = null;
    s.servo = 0;
    this.pinChanged(p, s);
  }
  analogWrite(p, v) {
    if (!this.gpioOk(p, 'analogWrite')) return;
    p = Number(p);
    const max = this.dacBits ? 2 ** this.dacBits - 1 : 255, { profile } = this;
    let level = Math.min(max, Math.max(0, Math.round(v))) / max;
    if (!profile.pwm.has(p) && profile.avr) {
      // the core of the Uno falls back to digitalWrite there: half or more is HIGH
      this.warn('nopwm' + p, W.noPwm, { pin: profile.gpioPin[p], board: profile.label });
      level = level >= 128 / 255 ? 1 : 0;
    } else if (this.servoCount && profile.avr && (p === 9 || p === 10)) {
      this.warn('servo-pwm', W.servoPwm, { pin: p });
      level = level >= 0.5 ? 1 : 0;
    }
    this.setDuty(p, level, Math.round(level * 255));
  }
  setDuty(p, level, logged) {
    const s = this.pin(p), was = s.mode === 'OUTPUT' && !s.tone && !s.servo ? s.out + ',' + s.duty : null;
    const duty = level > 0 && level < 1 ? level : null, out = level >= 1 ? 1 : 0;
    const changed = was !== out + ',' + duty;
    if (changed) this.flushBurst();
    s.mode = 'OUTPUT';
    s.servo = 0;
    s.duty = duty;
    s.out = out;
    this.logWrite({ t: this.clock / 1000, pin: p, v: logged, pwm: true });
    if (changed) this.pinChanged(p, s);
  }
  // ESP32: ledcAttach(pin, frequency, bits) and ledcWrite(pin, value)
  ledcAttach(p, hz, bits) {
    if (!this.gpioOk(p, 'ledcAttach')) return 0;
    const s = this.pin(p);
    s.mode = 'OUTPUT';
    s.hz = Number(hz) || 5000;
    s.bits = Number(bits) || 8;
    return 1;
  }
  ledcWrite(p, v) {
    if (!this.gpioOk(p, 'ledcWrite')) return 0;
    const s = this.pin(p), max = 2 ** s.bits - 1, level = Math.min(max, Math.max(0, Math.round(v))) / max;
    this.setDuty(Number(p), level, Math.round(level * 255));
    return 1;
  }
  analogWriteResolution(a, b) { this.dacBits = Number(b ?? a) || 8; }
  analogReadResolution(bits) { this.adcBits = Number(bits) || null; }
  // AVR: the converter compares with the supply (DEFAULT) or with 1.1 V inside the chip (INTERNAL)
  analogReference(mode) { this.adcRef = this.profile.avr && Number(mode) === 3 ? 1.1 : null; }
  pwmHz(p) { return this.pin(p).hz || this.profile.pwmHz[p] || 1000; }

  tone(p, f, ms) {
    if (!this.gpioOk(p, 'tone')) return;
    p = Number(p);
    const { profile } = this;
    if (profile.avr) {
      if (this.toneProblem(p)) return;
      for (const other of [3, 11]) if (this.pins[other]?.duty != null && !this.pins[other].tone && other !== p) this.warn('tone-pwm', W.tonePwm, { pin: other });
    }
    this.flushBurst();
    const s = this.pin(p), until = ms ? this.clock + ms * 1000 : Infinity;
    const same = s.tone?.f === Number(f);
    s.mode = 'OUTPUT';
    s.servo = 0;
    s.tone = { f: Number(f), until };
    s.duty = 0.5;
    if (ms && !s.toneEvent) {
      s.toneEvent = true;
      this.schedule(until, t => this.toneEnds(p, t));
    }
    if (!same) this.pinChanged(p, s);
  }
  // The Uno has one tone generator: a second tone() on another pin does nothing while the first one plays
  toneProblem(p) {
    for (const [other, s] of Object.entries(this.pins)) {
      if (Number(other) === p || !s.tone) continue;
      this.warn('one-tone', W.oneTone, { pin: other, other: p });
      return true;
    }
    return false;
  }
  toneEnds(p, t) {
    const s = this.pins[p];
    if (!s) return;
    s.toneEvent = false;
    if (!s.tone || s.tone.until === Infinity) return;
    if (s.tone.until > t) { // tone() was called again meanwhile
      s.toneEvent = true;
      this.schedule(s.tone.until, later => this.toneEnds(p, later));
      return;
    }
    s.tone = null;
    s.duty = null;
    this.pinChanged(p, s, t);
  }
  noTone(p) {
    if (!this.gpioOk(p, 'noTone')) return;
    const s = this.pin(Number(p));
    if (!s.tone && this.profile.avr) {
      if (s.mode === 'OUTPUT') this.digitalWrite(p, 0);
      return;
    }
    this.flushBurst();
    s.tone = null;
    s.duty = null;
    s.out = 0;
    this.pinChanged(Number(p), s);
  }
  // A servo pulse of `us` microseconds 50 times a second; 0 = no more pulses
  servoPulse(p, us) {
    const s = this.pin(p);
    if (s.servo === us) return;
    this.flushBurst();
    s.mode = 'OUTPUT';
    s.duty = null;
    s.tone = null;
    s.out = 0;
    s.servo = us;
    this.pinChanged(p, s);
  }

  attachInterrupt(p, fn, mode) {
    p = Number(p);
    if (!this.gpioOk(p, 'attachInterrupt')) return;
    this.irqs[p] = { fn, mode: Number(mode) || 3, last: this.digitalRead(p), node: this.io[p].node };
    this.irqCount = Object.keys(this.irqs).length;
  }
  detachInterrupt(p) {
    delete this.irqs[Number(p)];
    this.irqCount = Object.keys(this.irqs).length;
  }
  checkIrqs() {
    const { V, driven } = this.engine;
    for (const p in this.irqs) {
      const irq = this.irqs[p], now = driven[irq.node] ? (V[irq.node] > this.threshold ? 1 : 0) : irq.last;
      if (now === irq.last) continue;
      irq.last = now;
      const wanted = irq.mode === 1 ? now === 1 : irq.mode === 2 ? now === 0 : irq.mode === 3;
      if (wanted && this.interruptsEnabled && this.pendingIsr.length < 32) this.pendingIsr.push(irq.fn);
    }
  }

  digitalRead(p) {
    if (!this.gpioOk(p, 'digitalRead')) return 0;
    p = Number(p);
    const s = this.pin(p);
    if (s.mode === 'OUTPUT') return s.duty !== null ? (s.duty >= 0.5 ? 1 : 0) : s.out;
    if (!s.mode && !this.profile.avr) this.warn('nomodeR' + p,'digitalRead({pin}) before pinMode({pin}, INPUT…).',{ pin: p });
    const level = this.levelOf(p);
    if (level !== null) return level;
    this.floats(p);
    return this.random() < 0.5 ? 0 : 1;
  }
  // The sketch reads a pin that nothing drives. Once is normal (randomSeed(analogRead(A0))), always is a mistake.
  floats(p, analog) {
    const io = this.io[p];
    io.floatReads = (io.floatReads || 0) + 1;
    if (io.floatReads !== 20) return;
    const module = this.devices.find(d => d.load && !d.powered() && Object.values(d.node).includes(io.node) && io.node !== this.floating);
    if (module) return module.needPower();
    if (!io.signal) this.warn('float' + p, analog ? W.floatAnalog : W.floatDigital, { pin: this.pinName(p) });
    else this.warn('float' + p, W.nothingOnPin, { pin: this.pinName(p) });
  }
  // 1, 0 or null while nothing drives the pin
  levelOf(p) {
    this.ensure();
    const { node } = this.io[p];
    if (!this.engine.driven[node]) return null;
    return this.voltageNow(node) > this.threshold ? 1 : 0;
  }
  analogRead(p) {
    p = Number(p);
    const { profile } = this;
    if (profile.avr && p < 8 && p >= 0) p += 14; // analogRead(0) means A0
    if (!this.gpioOk(p, 'analogRead')) return 0;
    if (!profile.analog.has(p)) {
      if (profile.avr) {
        this.warn('adc' + p, W.noAnalog, { pin: profile.gpioPin[p] });
        return 0;
      }
      this.warn('adc' + p,'GPIO {pin} cannot read analog values.',{ pin: p });
    }
    this.ensure();
    const { node } = this.io[p], max = profile.adcMax;
    const samplers = this.samplers[node];
    if (samplers) {
      for (const device of samplers) device.sample(this.clock);
      if (this.dirty) this.refresh(true);
    }
    if (!this.engine.driven[node]) {
      this.floats(p, true);
      return this.scaleAdc(Math.floor(this.random() * (max + 1)));
    }
    const volts = this.voltageNow(node);
    const noise = profile.avr ? this.random() * 1.2 - 0.6 : this.random() * 4 - 2;
    const raw = Math.round(volts / (this.adcRef || this.vcc) * max + noise);
    return this.scaleAdc(Math.max(0, Math.min(max, raw)));
  }
  scaleAdc(raw) { return this.adcBits && !this.profile.avr ? Math.floor(raw * 2 ** this.adcBits / (this.profile.adcMax + 1)) : raw; }

  // Waits for a pulse like the function of the Arduino core: first for the end of a running one, then for the
  // start, then measures. A pin that nothing drives counts as LOW, so the answer is 0 after the timeout.
  *pulseIn(p, state, timeout = 1000000) {
    if (!this.gpioOk(p, 'pulseIn')) return 0;
    p = Number(p);
    const wanted = state ? 1 : 0, end = this.clock + Number(timeout);
    const active = () => (this.pin(p).mode === 'OUTPUT' ? this.pin(p).out : this.levelOf(p) ?? 0) === wanted;
    while (active()) if (!(yield* this.waitForChange(end))) return this.noPulse(p);
    while (!active()) if (!(yield* this.waitForChange(end))) return this.noPulse(p);
    const start = this.clock;
    while (active()) if (!(yield* this.waitForChange(end))) return this.noPulse(p);
    return Math.max(1, Math.round(this.clock - start));
  }
  noPulse(p) {
    for (const device of this.devices) device.explainSilence?.(p);
    return 0;
  }
  // Moves the clock to the next moment at which a level can change; false when that is after `end`
  *waitForChange(end) {
    let next = Math.min(end, this.nextT);
    for (const k of this.pwm) next = Math.min(next, this.nextPwmEdge(k.p));
    next = Math.max(next, this.clock + 1);
    while (this.clock < next) {
      this.clock = Math.min(next, Math.max(this.deadline, this.clock + 0.5));
      if (this.clock >= this.deadline) {
        yield;
        break; // somebody may have moved a control just now: look at the pin again
      }
      next = Math.min(next, Math.max(this.nextT, this.clock));
    }
    return this.clock < end;
  }
  // Takes `us` microseconds of the sketch's time, for library functions that work for a while
  *spend(us) {
    const until = this.clock + us;
    while (this.clock < until) {
      this.clock = Math.min(until, Math.max(this.deadline, this.clock + 0.5));
      if (this.clock >= this.deadline) yield;
      if (this.pendingIsr.length) yield* this.runInterrupts();
    }
  }
  // The interpreter does this between statements; a library that takes its time has to do it as well
  *runInterrupts() {
    const { machine } = this;
    if (machine.inIsr || !this.interruptsEnabled) return;
    machine.inIsr = true;
    try {
      while (this.pendingIsr.length) yield* machine.callFn(this.pendingIsr.shift());
    } finally {
      machine.inIsr = false;
    }
  }

  // ---------- serial ----------
  serial(m, args, types, machine, port = 'Serial') {
    if (port === 'Serial2') throw new CodeError('Serial2 is not connected to the USB Serial Monitor. Use Serial instead.');
    switch (m) {
      case 'begin':
        this.begun = true;
        this.codeBaud = Number(args[0]);
        return;
      case 'print': case 'println': case 'printf': case 'write': {
        let s = m === 'printf' ? printf(String(args[0]), args.slice(1).map((v, i) => ({ v, t: types[i + 1] })))
          : m === 'write' ? this.rawBytes(args) : args.length ? fmtValue(args[0], types[0], args[1]) : '';
        if (m === 'println') s += '\r\n';
        return this.print(s);
      }
      case 'available': return this.rx.available;
      case 'availableForWrite': return Math.max(0, 63 - Math.ceil(Math.max(0, this.txDone - this.clock) * (this.codeBaud || 9600) / 1e7));
      case 'read': return this.rx.read();
      case 'peek': return this.rx.peek();
      case 'readString': return this.rx.readString();
      case 'readStringUntil': return this.rx.readString(Number(args[0]) & 255);
      case 'parseInt': return this.rx.parseNumber();
      case 'parseFloat': return this.rx.parseNumber(true);
      case 'setTimeout': this.rx.timeout = Math.max(0, Number(args[0]) >>> 0); return;
      case 'end': this.begun = false; this.rx.clear(); return;
      case 'flush': if (this.profile.avr) this.clock = Math.max(this.clock, this.txDone); return;
    }
  }
  rawBytes(args) {
    const [v, count] = args;
    if (Array.isArray(v)) return String.fromCharCode(...v.slice(0, count ?? v.length).map(c => c & 255));
    return typeof v === 'string' ? v : String.fromCharCode(v & 255);
  }
  print(s) {
    if (!this.begun) {
      this.warn('nobegin','Serial.begin(115200) is missing in setup(): nothing is printed.');
      return 0;
    }
    this.out += s;
    if (this.out.length > 20000) this.out = this.out.slice(-15000);
    this.serialLog.push({ t: this.clock / 1000, s });
    if (this.serialLog.length > 4000) this.serialLog.splice(0, 1000);
    if (this.profile.avr) {
      // print() fills a buffer of 64 bytes and only waits when that is full
      const perChar = 1e7 / (this.codeBaud || 9600);
      this.clock += s.length * 6;
      this.txDone = Math.max(this.txDone, this.clock) + s.length * perChar;
      this.txUntil = this.txDone + 40000;
      this.clock = Math.max(this.clock, this.txDone - 64 * perChar);
    } else {
      this.clock += s.length * 87;
      this.txDone = this.clock;
    }
    this.txUntil = this.txDone + 40000;
    return s.length;
  }

  // ---------- the circuit ----------
  // Creates the parts, their elements and the numbers of the nets
  prepare() {
    const { diagram } = this, found = boardOf(diagram);
    this.board = found.part;
    this.profile = found.profile || BOARDS.esp32;
    this.vcc = this.profile.vcc;
    this.threshold = this.vcc / 2;
    this.nets = buildNets(diagram);
    // Without a board a battery alone can still light a lamp: then its minus pole is the reference
    const battery = diagram.parts.find(p => p.type === 'battery9v');
    this.gndKey = this.board ? this.board.id + ':' + this.profile.gnd[0] : battery ? battery.id + ':-' : 'nothing:GND';
    this.gnd = this.nets.find(this.gndKey);

    this.elements = [];
    this.outputs = [];
    this.lamps = [];
    this.pending = [];
    this.pwm = [];
    this.lazy = new Set(); // parts whose consumption is worked out only when somebody looks
    this.devices = [];
    this.byId = {};
    for (const part of diagram.parts) {
      const device = createDevice(this, part);
      if (!device) continue;
      this.devices.push(device);
      this.byId[part.id] = device;
    }
    this.sources = this.elements.filter(e => e.src);
    if (!this.powered) for (const e of this.sources) e.g = 0;
    this.io = {};
    for (const [gpio, pin] of Object.entries(this.profile.gpioPin)) this.io[gpio] = new BoardPin(this, Number(gpio), pin);
    this.buildEngine();
    for (const device of this.devices) device.bind();
    this.watchers();
    this.sol = {
      v: name => this.engine.V[this.indexByName(name)],
      driven: name => this.engine.driven[this.indexByName(name)] === 1
    };
    this.touch();
    if (!this.powered) this.refresh(true);
  }
  buildEngine() {
    // Which nets have nothing but one digital output on them? They need no solving.
    const users = new Map();
    const use = (key, who) => {
      const name = this.node(key);
      if (name === 'GND') return;
      if (!users.has(name)) users.set(name, new Set());
      users.get(name).add(who);
    };
    for (const e of this.elements) {
      const who = e.driver || e;
      for (const key of e.t === 'Q' ? [e.b, e.c, e.e] : [e.a, e.t === 'D' ? e.k : e.b]) use(key, who);
    }
    for (const io of Object.values(this.io)) use(io.key, io);
    const drivers = [...this.outputs, ...Object.values(this.io)];
    this.slots = new Map(); // nets outside the solver
    for (const driver of drivers) {
      const name = this.node(driver.key);
      driver.signal = name !== 'GND' && users.get(name).size === 1;
      if (driver.signal) this.slots.set(name, this.slots.size);
    }
    const solved = [...this.elements, ...Object.values(this.io).map(io => io.element)].filter(e => !e.driver?.signal);
    this.engine = new Engine(solved, key => this.node(key), this.slots.size + 1);
    this.floating = this.engine.size; // one place for all nets that nothing touches
    solved.forEach((e, i) => { e.index = i; });
    for (const driver of drivers) driver.node = this.nodeIndex(driver.key);
    for (const o of this.outputs) {
      o.vccNode = this.nodeIndex(o.vccKey);
      o.gndNode = this.nodeIndex(o.gndKey);
    }
    this.avgI = new Float64Array(solved.length);
    this.pwmStore = [];
    this.solvedPins = Object.values(this.io).filter(io => !io.signal);
    this.wired = null;
    this.pictureVersion = -1;
  }
  nodeOf(gpio) {
    if (!this.board) return null;
    const label = this.profile.gpioPin[gpio];
    return label ? this.node(this.board.id + ':' + label) : null;
  }
  node(key) {
    const name = this.nets.find(key);
    return name === this.gnd ? 'GND' : name;
  }
  indexByName(name) {
    const i = this.engine.indexOf(name);
    if (i >= 0) return i;
    return this.slots.has(name) ? this.engine.size + 1 + this.slots.get(name) : this.floating;
  }
  nodeIndex(key) { return this.indexByName(this.node(key)); }

  // Who has to know when the level of a net changes?
  watchers() {
    this.watch = [];
    this.samplers = [];
    this.mergeable = true;
    this.reactive = this.devices.filter(reacts);
    this.settling = this.devices.filter(settles);
    for (const device of this.devices) {
      for (const pin of device.constructor.watch) {
        const node = device.node[pin];
        const list = this.watch[node] ||= [];
        if (!list.includes(device)) list.push(device);
        // a chip that counts edges on a net that must be solved: then no write may be skipped
        if (device.constructor.edges && node < this.engine.size && node !== this.engine.n) this.mergeable = false;
      }
      if (device.sample) (this.samplers[device.node[device.samplePin]] ||= []).push(device);
    }
    this.pinsAt = [];
    for (const io of Object.values(this.io)) (this.pinsAt[io.node] ||= []).push(io.gpio);
  }

  // Something electrical changed at time t; the next refresh() solves it
  touch(t = Math.max(this.clock, this.t)) {
    if (!this.dirty) this.dirtySince = t;
    this.dirty = true;
    this.dirtyAt = t;
  }
  // Before a pin changes again: solve what happened before, unless it was only a moment ago
  flushBurst() {
    if (this.dirty && (this.clock - this.dirtyAt > MERGE_US || this.clock - this.dirtySince > MERGE_MAX)) this.refresh(true);
  }
  pinChanged(p, s, t = this.clock) {
    const io = this.io[p];
    const level = s.mode === 'OUTPUT' ? (s.duty !== null ? 0 : s.out) : s.mode === 'INPUT_PULLUP' ? 1 : s.mode === 'INPUT_PULLDOWN' ? 0 : null;
    io.set(level, s.mode === 'OUTPUT' ? this.profile.rOut : this.profile.rPull);
    if (p === this.profile.ledBuiltin) this.builtinGlow.set(s.mode === 'OUTPUT' ? s.duty ?? s.out : s.mode === 'INPUT_PULLUP' && this.profile.avr ? 1 : 0, t);
    const pulsed = s.duty !== null && s.mode === 'OUTPUT', wasPulsed = io.pulsed, heard = this.watch[io.node];
    if (pulsed !== wasPulsed) {
      io.pulsed = pulsed;
      this.pwm = Object.values(this.io).filter(x => x.pulsed).map((x, k) => this.pwmSlot(k, x));
    }
    if (io.signal && !heard) { // nothing but this pin on the net
      this.version++;
      if (this.irqCount) this.checkIrqs();
      return;
    }
    if (io.signal && !pulsed && !wasPulsed) {
      this.propagate(io.node);
      if (this.irqCount) this.checkIrqs();
      return;
    }
    this.touch(t);
    if (!this.mergeable || this.irqCount) this.refresh(true);
  }
  // A signal net changed: tell the chips on it, then the chips behind their outputs
  propagate(node, t = this.clock) {
    const { pending, watch } = this;
    this.t = t;
    this.version++;
    let result = 0;
    const nodes = [node];
    for (let i = 0; i < nodes.length && i < 100; i++) {
      const chips = watch[nodes[i]];
      if (!chips) continue;
      for (let c = 0; c < chips.length; c++) result |= chips[c].react(true);
      // outputs change only after every chip has seen the old levels, as on a real shared clock line
      for (const output of pending) {
        output.apply();
        nodes.push(output.node);
      }
      pending.length = 0;
    }
    if (!(result & SOLVE)) {
      // refresh() tells every device; here only the ones on these nets have something to look at
      if (this.settling.length) {
        for (const n of nodes) if (watch[n]) for (const chip of watch[n]) if (this.settling.includes(chip)) chip.settled(t);
      }
      return;
    }
    this.touch(t);
    if (!this.mergeable || this.irqCount) this.refresh(true);
  }
  // A module switched one of its outputs by itself at time t (an echo ends, a finger touches a sensor)
  // result: what Output.set() answered
  outputsChanged(result, t) {
    if (result & SOLVE) this.touch(t);
    if (!this.pending.length) return;
    const list = this.pending.splice(0);
    for (const output of list) output.apply();
    for (const output of list) this.propagate(output.node, t);
    if (this.irqCount) this.checkIrqs();
  }
  // Consumption that changes all the time (an animation, a turning motor) is brought into the circuit once per frame
  changedLoad(device) {
    this.lazy.add(device);
    this.version++;
  }
  applyLoads() {
    if (!this.lazy.size) return;
    let result = 0;
    for (const device of this.lazy) result |= device.setLoad(device.milliamps());
    this.lazy.clear();
    if (result) this.touch();
  }
  // Solve, let the chips react, solve again until nothing changes
  settle(commit) {
    const { reactive, pending } = this;
    this.solve();
    for (let round = 0; round < 30; round++) {
      let result = 0;
      for (let i = 0; i < reactive.length; i++) result |= reactive[i].react(commit);
      for (let i = 0; i < pending.length; i++) pending[i].apply();
      pending.length = 0;
      if (!result) return;
      if (result & SOLVE) this.solve();
    }
  }
  solve() {
    this.engine.solve();
    this.solves++;
    // outputs outside the solver follow the supply of their chip
    for (const output of this.outputs) if (output.signal && output.level !== null) output.apply();
  }
  pwmSlot(k, io) {
    const store = this.pwmStore[k] ||= { V: new Float64Array(this.engine.V.length), I: new Float64Array(this.engine.I.length) };
    store.io = io;
    store.p = io.gpio;
    return store;
  }

  // Runs events that are due and solves if something changed: before every reading
  ensure() {
    if (this.clock >= this.nextT) this.runEvents();
    if (this.dirty) this.refresh(true);
  }
  // quiet: only the numbers, no logs and no reactions of the parts (inner steps of a capacitor)
  refresh(force, quiet) {
    if (!this.engine || (!force && !this.dirty)) return;
    this.dirty = false;
    this.version++;
    const t = this.t = this.dirtyAt, { engine, pwm } = this;
    // A PWM pin is solved twice: once HIGH, once LOW. Currents are then weighted with the duty cycle.
    for (const k of pwm) {
      k.duty = this.pins[k.p].duty;
      k.io.level(1);
      this.settle(false);
      k.V.set(engine.V);
      k.I.set(engine.I);
      k.io.level(0);
    }
    this.settle(true);
    const { avgI } = this, { I } = engine;
    avgI.set(I);
    for (const k of pwm) for (let i = 0; i < I.length; i++) avgI[i] += (k.I[i] - I[i]) * k.duty;
    if (quiet) return;
    this.updateLamps(t);
    for (const device of this.settling) device.settled(t);
    this.checkCurrents();
    if (this.irqCount) this.checkIrqs();
  }
  // Average current of an element, PWM included
  average(e) { return e.index === undefined ? 0 : this.avgI[e.index]; }
  transistorOn(q) {
    const amps = this.average(q), ib = this.engine.Ib[q.index];
    let full = ib > 0 && this.engine.state[q.index] === 2 ? 1 : ib > 0 ? 0.5 : 0;
    for (const k of this.pwm) if (k.I[q.index] > 1e-6 && !full) full = Math.max(full, Math.min(1, amps / k.I[q.index]));
    return full;
  }
  // Pitch of the PWM or tone signal that moves the current through this element, 0 for a steady current
  pitchOf(e) {
    for (const k of this.pwm) {
      if (Math.abs(k.I[e.index] - this.engine.I[e.index]) < 0.002) continue;
      return this.pins[k.p].tone ? this.pins[k.p].tone.f : this.pwmHz(k.p);
    }
    return 0;
  }
  phaseHigh(p) {
    const s = this.pins[p], hz = s.tone ? s.tone.f : this.pwmHz(p);
    return hz > 0 && (this.clock * hz / 1e6) % 1 < s.duty;
  }
  nextPwmEdge(p) {
    const s = this.pins[p], period = 1e6 / (s.tone ? s.tone.f : this.pwmHz(p)), phase = this.clock % period;
    return this.clock - phase + (phase < s.duty * period - 1e-6 ? s.duty * period : period);
  }
  // Voltage at this very moment: a PWM signal is either HIGH or LOW
  voltageNow(node) {
    const { V } = this.engine;
    let volts = V[node];
    for (const k of this.pwm) if (k.V[node] !== V[node] && this.phaseHigh(k.p)) volts += k.V[node] - V[node];
    return volts;
  }
  voltageAverage(node) {
    const { V } = this.engine;
    let volts = V[node];
    for (const k of this.pwm) volts += (k.V[node] - V[node]) * k.duty;
    return volts;
  }

  updateLamps(t) {
    for (const lamp of this.lamps) {
      const amps = this.average(lamp.element), b = brightness(amps), { key } = lamp;
      lamp.glow.set(b, t);
      this.ledI[key] = amps;
      this.leds[key] = b;
      const before = this.logged[key];
      if (before === undefined || Math.abs(before - b) > 0.02 || (b === 0) !== (before === 0)) {
        this.logged[key] = b;
        this.ledLog.push({ t: t / 1000, id: key, b });
        if (this.ledLog.length > 6000) this.ledLog.splice(0, 2000);
      }
      if (lamp.element.i > 0.03) this.warn('led' + key,'{part} gets about {mA} mA. A real LED burns out without a resistor: add 220 Ω in series.',{ part: lamp.element.led, mA: Math.round(lamp.element.i * 1000) });
    }
  }
  logBuzzer(id, f, t) {
    this.buzzers[id] = f;
    this.buzzerLog.push({ t: t / 1000, id, f });
    if (this.buzzerLog.length > 2000) this.buzzerLog.splice(0, 500);
  }
  logRelay(id, on, t) {
    this.relays[id] = on;
    this.relayLog.push({ t: t / 1000, id, on });
    if (this.relayLog.length > 1000) this.relayLog.splice(0, 300);
  }

  // Largest current of an element in this state of the circuit
  peak(e) {
    let amps = Math.abs(this.engine.I[e.index]);
    for (const k of this.pwm) amps = Math.max(amps, Math.abs(k.I[e.index]));
    return amps;
  }
  checkCurrents() {
    const { profile, engine } = this;
    let total = 0;
    for (const io of this.solvedPins) {
      const s = this.pins[io.gpio];
      if (!s) continue;
      if (s.mode !== 'OUTPUT') {
        if (s.mode !== 'INPUT_PULLUP' || !io.bus) this.checkVoltage(io, engine);
        continue;
      }
      const amps = this.peak(io.element);
      total += amps;
      if (amps > profile.maxPinMa / 1000 && !this.warned.has('motor-pin' + io.gpio)) {
        if (profile.avr) this.warn('over' + io.gpio, W.overPin, { pin: profile.gpioPin[io.gpio], mA: Math.round(amps * 1000) });
        else this.warn('over' + io.gpio,'GPIO {pin} is supplying {mA} mA: that is a short circuit or a missing resistor. A real pin can be damaged.',{ pin: io.gpio, mA: Math.round(amps * 1000) });
      }
    }
    if (profile.maxTotalMa && total > profile.maxTotalMa / 1000) this.warn('total', W.overTotal, { mA: Math.round(total * 1000) });
    for (const e of this.sources) {
      if (-e.i > 2) this.warn('short' + e.src,'Short circuit: {src} is connected straight to GND. Remove that wire.',{ src: e.src });
      else if (-e.i > 0.55) this.warn('budget' + e.src, W.budget, { src: e.src, mA: Math.round(-e.i * 1000) });
      else if (e.i > 0.5) this.warn('backfeed' + e.src, W.backfeed, { src: e.src });
    }
  }
  // More volts on an input than the chip can stand
  checkVoltage(io, engine) {
    if (engine.driven[io.node] && engine.V[io.node] > this.vcc + 0.7) {
      this.warn('volt' + io.gpio, W.overVolt, { pin: this.profile.gpioPin[io.gpio], v: engine.V[io.node].toFixed(1), max: this.vcc });
    }
  }
  // The board pin that feeds a part directly with more than `amps`, null if none does
  pinSupplying(nodeA, nodeB, amps) {
    for (const node of [nodeA, nodeB]) {
      for (const p of this.pinsAt[node] || []) {
        if (this.pins[p]?.mode !== 'OUTPUT' || this.peak(this.io[p].element) < amps) continue;
        this.warned.add('motor-pin' + p); // the special warning replaces the general one
        return this.pinName(p);
      }
    }
    return null;
  }
  throughTransistor(device) {
    return this.devices.some(d => d.type === 'npn' && Object.values(device.node).includes(d.node.C));
  }

  // Brightness of the LED on the board
  builtinLed(t) { return this.builtinGlow.read(t); }

  // ---------- measuring ----------
  // Average voltage of any pin or hole against ground, null if nothing drives it
  volt(key) {
    if (!this.engine) this.prepare();
    this.ensure();
    const node = this.nodeIndex(key);
    return this.engine.driven[node] ? this.voltageAverage(node) : null;
  }
  measure(pinA, pinB) {
    if (!this.engine) this.prepare();
    this.ensure();
    const a = this.nodeIndex(pinA), b = this.nodeIndex(pinB), na = this.node(pinA), nb = this.node(pinB);
    let duty = null;
    for (const k of this.pwm) if (k.io.node === a) duty = Math.round(k.duty * 100);
    let g = 0;
    for (const e of this.elements) {
      if (e.t !== 'R' || e.load) continue;
      const x = this.node(e.a), y = this.node(e.b);
      if ((x === na && y === nb) || (x === nb && y === na)) g += e.g;
    }
    const ohms = na === nb ? 0 : g > 0 ? Math.round(1 / g) : null;
    return {
      v: Number((this.voltageAverage(a) - this.voltageAverage(b)).toFixed(2)), duty, ohms,
      continuity: na === nb || (ohms !== null && ohms <= 50)
    };
  }

  // The electrical picture for the bench: {volts:{pinKey: V|null}, amps:{wireId: A, positive from a to b},
  // parts:{partId: A}}. Every wire counts as a resistor of 0.02 Ω, so that its current can be calculated.
  // PWM signals appear with their average. The answer is kept until something electrical changes.
  electric() {
    if (!this.engine) this.prepare();
    this.applyLoads();
    this.ensure();
    if (this.picture && this.pictureVersion === this.version) return this.picture;
    this.pictureVersion = this.version;
    this.wired ||= this.buildWired();
    const { wired, pwm } = this, { engine: bench, wires, keys } = wired;
    const sum = wired.sum.fill(0);
    const collect = share => {
      bench.solve();
      for (let i = 0; i < sum.length; i++) sum[i] += bench.I[i] * share;
    };
    // the shares of the PWM pins are treated one by one, as in refresh()
    let rest = 1;
    for (const k of pwm) {
      k.io.level(1);
      this.settle(false);
      collect(k.duty);
      rest -= k.duty;
      k.io.level(0);
    }
    if (pwm.length) this.settle(true);
    collect(rest);
    const volts = {}, amps = {}, parts = {};
    for (const key of keys) {
      const node = this.nodeIndex(key);
      volts[key] = this.engine.driven[node] ? this.voltageAverage(node) : null;
    }
    // the solver keeps open ends in place with a leak of some nanoamperes: that is no current
    wires.forEach(({ id }, i) => { const a = sum[wired.first + i]; amps[id] = Math.abs(a) < 1e-7 ? 0 : a; });
    for (const device of this.devices) parts[device.id] = 0;
    this.elements.forEach(e => { if (e.meter) parts[e.part] += Math.abs(sum[e.wiredIndex]); });
    if (this.board) parts[this.board.id] = this.sources.reduce((a, e) => a + Math.max(0, -sum[e.wiredIndex]), 0) + this.pinsTotal(sum);
    this.picture = { volts, amps, parts };
    return this.picture;
  }
  pinsTotal(sum) {
    let amps = 0;
    for (const io of Object.values(this.io)) amps += Math.max(0, -sum[io.element.wiredIndex]);
    return amps;
  }
  buildWired() {
    const nets = buildNets(this.diagram, { wires: false });
    const gnd = nets.find(this.gndKey);
    const name = key => { const n = nets.find(key); return n === gnd ? 'GND' : n; };
    const wires = this.diagram.wires.map((w, i) => ({ id: w.id ?? i, element: { t: 'R', a: w.a, b: w.b, g: 1 / WIRE_OHMS } }));
    const list = [...this.elements, ...Object.values(this.io).map(io => io.element)];
    list.forEach((e, i) => { e.wiredIndex = i; });
    const engine = new Engine([...list, ...wires.map(w => w.element)], name);
    engine.publish = false; // the elements keep the currents of the main solver
    const keys = new Set();
    for (const part of this.diagram.parts) if (!isBreadboard(part)) for (const [pin] of pinsOf(part)) keys.add(part.id + ':' + pin);
    for (const w of this.diagram.wires) keys.add(w.a).add(w.b);
    for (const hole of Object.values(this.nets.onHole)) keys.add(hole);
    return { engine, wires, first: list.length, keys, sum: new Float64Array(engine.elements.length) };
  }

  globalsView() {
    if (!this.program?.globalVars || !this.machine) return [];
    return this.program.globalVars.map(v => {
      const raw = this.machine.g[v.slot];
      return { name: v.name, type: v.type, value: Array.isArray(raw) ? '[' + raw.slice(0, 6).join(', ') + (raw.length > 6 ? '…' : '') + ']' : raw };
    });
  }
  // ---------- view for the 2D lab ----------
  view() {
    const pick = (key, read = s => s[key]) => Object.fromEntries(Object.entries(this.inputs).filter(([, s]) => key in s).map(([id, s]) => [id, read(s)]));
    const led = this.pins[this.profile?.ledBuiltin ?? 2];
    return {
      leds: this.leds, buzzers: this.buzzers, relays: this.relays, oled: this.oledState, web: this.webState, wifi: this.wifiState,
      pressed: pick('down'), pots: pick('pos'), ldrs: pick('light'), dhts: pick('temp', s => ({ temp: s.temp, hum: s.hum })), pirs: pick('motion'),
      builtin: led?.mode === 'OUTPUT' ? (led.duty ?? led.out) : 0, time: this.now / 1000
    };
  }
}

// One pin of the board: a voltage source behind the resistance of its driver or of the pull-up
class BoardPin {
  constructor(sim, gpio, name) {
    this.sim = sim;
    this.gpio = gpio;
    this.key = sim.board ? sim.board.id + ':' + name : 'nothing:' + name;
    this.element = { t: 'V', a: this.key, b: sim.gndKey, v: 0, g: 0, i: 0, gpio, driver: this };
    this.node = -1;
    this.signal = false;
    this.pulsed = false;
    this.bus = false; // used by I²C: the pull-ups of a 5 V module are normal there
  }
  // level 1, 0 or null (released), ohms = resistance in series
  set(level, ohms) {
    this.element.g = level === null || !this.sim.powered ? 0 : 1 / ohms;
    this.element.v = level ? this.sim.vcc : 0;
    if (this.signal) this.apply();
  }
  level(level) {
    this.element.v = level ? this.sim.vcc : 0;
    if (this.signal) this.apply();
  }
  apply() {
    const { V, driven } = this.sim.engine, { g, v } = this.element;
    V[this.node] = g ? v : 0;
    driven[this.node] = g ? 1 : 0;
  }
}
