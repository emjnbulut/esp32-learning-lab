// The circuit doctor: looks at a diagram (not at a running sketch) and explains what is wrong with it.
//
//   diagnose(diagram, {target, placed})   findings, worst first:
//        {code, level:'error'|'warn'|'hint', text:{en,tr}, parts:[ids], wires:[ids or indexes], holes:[pin keys]}
//        target: the finished diagram of a guided project; placed: ids of its parts and wires that should be there by now
//   sameCircuit(a, b)                     do two diagrams make the same electrical circuit?
//   partOk(diagram, target, partId)       {ok, reason:{en,tr}|null}: does this part of the target sit in an equivalent place?
//   connectionOk(diagram, target, wireId) the same for one wire of the target
//
// Three words used below:
//   spot  one joined group of holes (or a single pin that is not in a hole)
//   net   everything joined by spots, wires and joints inside parts
//   role  what a net carries: ground, 5 V, 3.3 V, the battery, an I/O pin
import {PARTS, pinsOf} from './circuit.mjs';
import {boardOf, gpioOfPin} from './boards.mjs';
import {jumperKind, 
  colorName, findPart, holeMap, holeName, holesInStrip, inflect, isBase, isBoard, legHoles, legName, listText, ohmText, bands,
  parseHole, partName, pinName, printed, seatOf, splitKey, stripKey, stripName, upperFirst, withSuffix
} from '../content/wording.mjs';

// ------------------------------------------------------------------------------------------------
// What the parts need
// ------------------------------------------------------------------------------------------------
// v, g     supply and ground pins                volts   5 = needs 5 V, 3.3 = takes 3.3 V only (nothing = both work)
// heavy    draws more than an I/O pin can give    all/any signal pins that have to be connected (all of them / one of them)
// drive    inputs that wait for a signal          swing   outputs that rise to the supply voltage of the part
// pull     lines the module pulls up to its supply       i2c   SDA and SCL of the I²C bus
const MODULES = {
  hcsr04: {v: ['VCC'], g: ['GND'], volts: 5, all: ['TRIG', 'ECHO'], drive: ['TRIG'], swing: ['ECHO']},
  dht11: {v: ['VCC'], g: ['GND'], all: ['DATA'], swing: ['DATA']},
  oled: {v: ['VCC'], g: ['GND'], all: ['SDA', 'SCL'], drive: ['SCL'], i2c: true},
  pir: {v: ['VCC'], g: ['GND'], volts: 5, all: ['OUT']},
  relay: {v: ['VCC'], g: ['GND'], volts: 5, heavy: true, all: ['IN'], drive: ['IN']},
  ldr: {v: ['VCC'], g: ['GND'], all: ['SIG'], swing: ['SIG'], analog: ['SIG']},
  tmp36: {v: ['VCC'], g: ['GND'], all: ['OUT'], analog: ['OUT']},
  tm1637: {v: ['VCC'], g: ['GND'], all: ['CLK', 'DIO'], drive: ['CLK', 'DIO'], pull: ['CLK', 'DIO']},
  lcd1602: {v: ['VCC'], g: ['GND'], volts: 5, all: ['SDA', 'SCL'], drive: ['SCL'], pull: ['SDA', 'SCL'], i2c: true},
  matrix8: {v: ['VCC'], g: ['GND'], volts: 5, heavy: true, all: ['DIN', 'CS', 'CLK'], drive: ['DIN', 'CS', 'CLK']},
  neopixel: {v: ['5V'], g: ['GND'], volts: 5, heavy: true, all: ['DIN'], drive: ['DIN']},
  joystick: {v: ['5V'], g: ['GND'], any: ['VRX', 'VRY', 'SW'], swing: ['VRX', 'VRY'], analog: ['VRX', 'VRY']},
  encoder: {v: ['+'], g: ['GND'], all: ['CLK', 'DT'], swing: ['CLK', 'DT']},
  touch: {v: ['VCC'], g: ['GND'], all: ['SIG'], swing: ['SIG']},
  irobst: {v: ['VCC'], g: ['GND'], all: ['OUT'], swing: ['OUT']},
  sound: {v: ['VCC'], g: ['GND'], any: ['AO', 'DO'], swing: ['AO', 'DO'], analog: ['AO']},
  water: {v: ['+'], g: ['-'], all: ['S'], swing: ['S'], analog: ['S']},
  soil: {v: ['VCC'], g: ['GND'], any: ['AO', 'DO'], swing: ['AO', 'DO'], analog: ['AO']},
  flame: {v: ['VCC'], g: ['GND'], any: ['AO', 'DO'], swing: ['AO', 'DO'], analog: ['AO']},
  gas: {v: ['VCC'], g: ['GND'], volts: 5, heavy: true, any: ['AO', 'DO'], swing: ['AO', 'DO'], analog: ['AO']},
  mpu6050: {v: ['VCC'], g: ['GND'], all: ['SCL', 'SDA'], drive: ['SCL'], i2c: true},
  irrecv: {v: ['VCC'], g: ['GND'], all: ['OUT'], swing: ['OUT']},
  rfid: {v: ['3V3'], g: ['GND'], volts: 3.3, all: ['SDA', 'SCK', 'MOSI', 'MISO', 'RST'], drive: ['SDA', 'SCK', 'MOSI', 'RST']},
  rtc: {v: ['VCC'], g: ['GND'], all: ['SDA', 'SCL'], drive: ['SCL'], pull: ['SDA', 'SCL'], i2c: true},
  servo: {v: ['V+'], g: ['GND'], volts: 5, heavy: true, all: ['SIG'], drive: ['SIG']},
  stepper: {v: ['VCC'], g: ['GND'], volts: 5, heavy: true, all: ['IN1', 'IN2', 'IN3', 'IN4'], drive: ['IN1', 'IN2', 'IN3', 'IN4']},
  l293d: {v: ['VCC1'], g: ['GND.1', 'GND.2', 'GND.3', 'GND.4'], volts: 5, drive: ['EN12', '1A', '2A', 'EN34', '3A', '4A']},
  shift595: {v: ['VCC'], g: ['GND'], all: ['DS', 'SHCP', 'STCP'], drive: ['DS', 'SHCP', 'STCP', 'OE', 'MR']}
};
// Chip inputs that must not float: on which level the chip works.
const TIED = {shift595: {OE: 'low', MR: 'high'}};
const CHIP_OUTPUTS = {shift595: ['Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7'], l293d: ['1Y', '2Y', '3Y', '4Y']};
const HALVES_L293D = {EN12: ['1Y', '2Y'], EN34: ['3Y', '4Y']};

// Two-legged parts: current has to go in at one leg and out at the other.
const TWO_LEGS = {
  led: ['A', 'C'], resistor: ['1', '2'], diode: ['A', 'K'], capacitor: ['+', '-'], photores: ['1', '2'], thermistor: ['1', '2'], tilt: ['1', '2'],
  buzzer: ['+', '-'], motor: ['+', '-'], button: ['L1', 'R1']
};
// Ways to turn a part round without changing the circuit: pairs of pins that swap places.
const swap = pairs => Object.fromEntries(pairs.flatMap(([a, b]) => [[a, b], [b, a]]));
const SYMMETRY = {
  resistor: [swap([['1', '2']])], photores: [swap([['1', '2']])], thermistor: [swap([['1', '2']])], tilt: [swap([['1', '2']])],
  slideswitch: [swap([['1', '2']])],
  button: [
    swap([['L1', 'R1'], ['L2', 'R2']]), swap([['L1', 'L2'], ['R1', 'R2']]), swap([['L1', 'R2'], ['L2', 'R1']])
  ]
};
const symmetriesOf = part => [{}, ...(SYMMETRY[part.type] || (part.type === 'buzzer' && part.attrs?.kind !== 'active' ? [swap([['+', '-']])] : []))];

// Two parts are interchangeable if the type and these properties agree.
const VALUES = {
  resistor: {ohms: 220}, led: {color: 'red'}, rgb: {common: 'cathode'}, seg7: {common: 'cathode'}, buzzer: {kind: 'passive'}, capacitor: {uf: 100}, pot: {ohms: 10000}, neopixel: {count: 8}
};
const kindOf = part => part.type + JSON.stringify(Object.entries(VALUES[part.type] || {}).map(([k, standard]) => String(part.attrs?.[k] ?? standard)));

const LED_VOLTS = {red: 2, green: 2.1, yellow: 2.1, orange: 2, blue: 2.9, white: 2.9};

// ------------------------------------------------------------------------------------------------
// The circuit as spots and nets
// ------------------------------------------------------------------------------------------------
/** Pins that are joined inside a part share one name: {'GND.2':'GND.1', …}. Returns a function pin → that name. */
function insideJoints(part) {
  const links = new Map(), first = pin => { while (links.has(pin)) pin = links.get(pin); return pin; };
  for (const [a, b] of PARTS[part.type].links || []) if (first(a) !== first(b)) links.set(first(b), first(a));
  return first;
}

/**
 * A diagram as the doctor wants it: every wire has an id (its index if it has none), and wires whose part has just been
 * taken away are left out.
 */
function tidy(diagram) {
  const real = key => { const [id, pin] = splitKey(String(key)), part = findPart(diagram, id); return !!part && (isBase(part) ? !!parseHole(key, diagram) : pinsOf(part).some(p => p[0] === pin)); };
  return {parts: diagram.parts, wires: (diagram.wires || []).map((w, i) => (w.id === undefined ? {...w, id: i} : w)).filter(w => real(w.a) && real(w.b))};
}

// The same joints as buildNets() in circuit.mjs (a test compares the two), but built only from the holes that are in use:
// a comparison with a target looks at many slightly different circuits.
class Circuit {
  constructor(diagram) {
    this.diagram = {parts: diagram.parts, wires: diagram.wires || []};
    const at = holeMap(this.diagram);
    this.holes = new Map();          // leg key → hole key or null
    this.spots = new Map();          // any key that was asked for → its spot
    this.occupants = new Map();      // spot → [{key, part, pin} | {key, wire, index, end}]
    this.hole = new Map();           // hole key → the same, only what is pushed into exactly this hole
    const put = (map, spot, item) => (map.get(spot) || map.set(spot, []).get(spot)).push(item);
    for (const part of diagram.parts) {
      if (isBase(part)) continue;
      for (const {pin, hole} of legHoles(part, this.diagram, at)) {
        const key = part.id + ':' + pin, item = {key, part, pin};
        this.holes.set(key, hole);
        put(this.occupants, this.spot(key), item);
        if (hole) put(this.hole, hole, item);
      }
    }
    // nodes: spots plus the joints inside parts; nets: nodes plus wires
    const chain = () => { const up = new Map(), top = x => { while (up.has(x)) x = up.get(x); return x; }; return {top, join: (a, b) => { a = top(a); b = top(b); if (a !== b) up.set(a, b); }}; };
    this.inside = chain();
    this.outside = chain();
    for (const part of diagram.parts) for (const [a, b] of (!isBase(part) && PARTS[part.type].links) || []) this.inside.join(this.spot(part.id + ':' + a), this.spot(part.id + ':' + b));
    this.diagram.wires.forEach((wire, index) => {
      for (const end of ['a', 'b']) {
        const item = {key: wire[end], wire, index, end};
        put(this.occupants, this.spot(wire[end]), item);
        put(this.hole, wire[end], item);
      }
      this.outside.join(this.node(wire.a), this.node(wire.b));
    });
    this.pins = new Map();           // net → [{key, part, pin}]
    this.netOf = new Map();          // leg key → net
    for (const items of this.occupants.values()) {
      for (const item of items) {
        if (!item.part) continue;
        const net = this.net(item.key);
        this.netOf.set(item.key, net);
        put(this.pins, net, item);
      }
    }
  }

  /** What a key is joined with even without any wire. */
  node(key) { return this.inside.top(this.spot(key)); }
  net(key) { return this.netOf?.get(key) ?? this.outside.top(this.node(key)); }
  /** The joined group of holes a key is in; a pin that is in no hole is a spot of its own. */
  spot(key) {
    let spot = this.spots.get(key);
    if (spot === undefined) this.spots.set(key, spot = stripKey(this.holes.get(key) || key, this.diagram) || key);
    return spot;
  }
  /** What else is at this spot, apart from the leg or wire end itself? */
  others(key, not = key) { return (this.occupants.get(this.spot(key)) || []).filter(o => o.key !== not || o.wire); }
  pinsOn(net) { return this.pins.get(net) || []; }
  wireId(index) { return this.diagram.wires[index].id ?? index; }
  /** The same circuit without one part or one wire. */
  without({part, wire}) {
    return this.variant('without ' + (part ?? '#' + wire), () => ({
      parts: this.diagram.parts.filter(p => p.id !== part),
      wires: this.diagram.wires.filter((w, i) => i !== wire && splitKey(w.a)[0] !== part && splitKey(w.b)[0] !== part)
    }));
  }
  /** Only the parts, before any wire is there. */
  bare() { return this.variant('bare', () => ({parts: this.diagram.parts, wires: []})); }
  // The same questions come up for one wire after the other, so the variants are kept.
  variant(name, diagram) {
    this.variants ||= new Map();
    if (!this.variants.has(name)) this.variants.set(name, new Circuit(diagram()));
    return this.variants.get(name);
  }

  /** Shortest way along wires between two pins: indexes of the wires on it, or null. */
  route(from, to) {
    const start = this.node(from), goal = this.node(to), came = new Map([[start, null]]), queue = [start];
    for (const here of queue) {
      if (here === goal) break;
      this.diagram.wires.forEach((w, index) => {
        const a = this.node(w.a), b = this.node(w.b), next = a === here ? b : b === here ? a : null;
        if (next === null || came.has(next)) return;
        came.set(next, [here, index]);
        queue.push(next);
      });
    }
    if (!came.has(goal)) return null;
    const path = [];
    for (let step = came.get(goal); step; step = came.get(step[0])) path.unshift(step[1]);
    return path;
  }

  /** The wire on a route that most likely does not belong there. */
  culprit(route) {
    const looks = index => {
      const w = this.diagram.wires[index], color = colorName(w.color).key;
      const signs = [w.a, w.b].map(k => {
        const rail = parseHole(k, this.diagram)?.rail, pin = printed(splitKey(k)[1]);
        return rail ? (rail[1] === 'p' ? '+' : '-') : /^(GND|-)$/.test(pin) ? '-' : /^(5V|3V3|VCC|VIN|\+|V\+)$/.test(pin) ? '+' : '';
      });
      // A wire from a plus side to a minus side is wrong for sure; otherwise the colour gives it away.
      if (signs.includes('+') && signs.includes('-')) return 3;
      return (color === 'red' && signs.includes('-')) || (color === 'black' && signs.includes('+')) ? 2 : 0;
    };
    // With no better clue, blame the wire that was added last.
    return [...route].sort((a, b) => looks(b) - looks(a) || b - a)[0];
  }
}

// ------------------------------------------------------------------------------------------------
// Words for the findings
// ------------------------------------------------------------------------------------------------
const both = (en, tr) => ({en, tr});

class Words {
  constructor(circuit) { this.c = circuit; this.d = circuit.diagram; }
  part(part) { return partName(part, this.d); }
  pin(key) { return pinName(key, this.d); }
  leg(key) { const [id, pin] = splitKey(key); return legName(findPart(this.d, id), pin, this.d); }
  /** "column 12 (a–e)", "the + rail at the top", or the pin itself */
  spot(key) {
    const hole = this.c.holes.get(key) || key;
    return parseHole(hole, this.d) ? stripName(hole, this.d) : this.pin(key);
  }
  /** "the red wire from 5V on the Arduino to e12" */
  wire(index) {
    const w = this.d.wires[index];
    // The motor and the battery bring their own wires: "the red wire (+) of the 9 V battery to a57".
    if (!jumperKind(w, this.d)) {
      const swap = seatOf(findPart(this.d, splitKey(w.a)[0])) !== 'mat' || !/^(motor|battery9v)$/.test(findPart(this.d, splitKey(w.a)[0]).type), own = this.pin(swap ? w.b : w.a), far = this.pin(swap ? w.a : w.b);
      return {en: own.en + ' to ' + far.en, tr: kind => far.tr('to') + ' giden ' + own.tr(kind)};
    }
    const c = colorName(w.color), a = this.pin(w.a), b = this.pin(w.b);
    return {en: 'the ' + c.en + ' wire from ' + a.en + ' to ' + b.en, tr: kind => a.tr('from') + ' ' + b.tr('to') + ' giden ' + c.tr + ' ' + inflect('kablo', kind)};
  }
  /** Something at a spot, in a few words: the name of the part, or "the wire from pin 9 on the Arduino" */
  thing(item) {
    if (item.part) { const p = this.part(item.part); return {en: 'the ' + p.en, tr: p.tr}; }
    const far = this.pin(item.wire[item.end === 'a' ? 'b' : 'a']);
    if (!jumperKind(item.wire, this.d)) return far;
    return {en: 'the wire from ' + far.en, tr: kind => far.tr('from') + ' gelen ' + inflect('kablo', kind)};
  }
  list(parts) {
    const names = parts.slice(0, 3).map(p => this.part(p)), more = parts.length - names.length;
    return both(
      listText([...names.map(n => 'the ' + n.en), ...(more ? [more + ' more'] : [])], 'en'),
      listText([...names.map(n => n.tr()), ...(more ? [more + ' parça daha'] : [])], 'tr')
    );
  }
}
const ohmsOf = part => Number(part.attrs?.ohms) || 220;
const cap = (en, tr) => both(upperFirst(en), upperFirst(tr, 'tr'));

// ------------------------------------------------------------------------------------------------
// Rules that need no target
// ------------------------------------------------------------------------------------------------
class Examination {
  constructor(diagram) {
    this.c = new Circuit(diagram);
    this.d = this.c.diagram;
    this.w = new Words(this.c);
    this.findings = [];
    const {part, profile} = boardOf(this.d);
    this.board = part;
    this.profile = profile;
    this.batteries = this.d.parts.filter(p => p.type === 'battery9v');
    this.excused = new Set();        // nets on which one fault has already explained the next
    this.answered = new Set();       // legs that a finding about a wire has already named
    this.roles = this.findRoles();
    this.edges = this.findEdges();
  }

  add(code, level, text, {parts = [], wires = [], holes = []} = {}) {
    this.findings.push({
      code, level, text,
      parts: [...new Set(parts.map(p => p.id))], wires: [...new Set(wires)].map(i => this.c.wireId(i)), holes: [...new Set(holes)]
    });
  }

  net(key) { return this.c.net(key); }
  key(part, pin) { return part.id + ':' + pin; }
  role(net) { return this.roles.get(net) || {io: []}; }
  roleOf(key) { return this.role(this.net(key)); }
  ofType(...types) { return this.d.parts.filter(p => types.includes(p.type)); }

  // ---------- what a net carries ----------
  findRoles() {
    const roles = new Map(), at = key => { const n = this.net(key); return roles.get(n) || roles.set(n, {io: []}).get(n); };
    if (this.board) {
      const id = this.board.id;
      for (const pin of this.profile.gnd) at(id + ':' + pin).low = id + ':' + pin;
      for (const {pin, v} of this.profile.rails) at(id + ':' + pin)[v === 5 ? 'v5' : 'v33'] = id + ':' + pin;
      for (const [pin] of pinsOf(this.board)) {
        const gpio = gpioOfPin(this.board.type, pin);
        if (gpio === null) continue;
        const io = at(id + ':' + pin).io;
        if (!io.some(x => x.gpio === gpio)) io.push({key: id + ':' + pin, gpio, drives: !this.profile.inputOnly.has(gpio)});
      }
    }
    for (const b of this.batteries) { at(b.id + ':+').v9 = b.id + ':+'; at(b.id + ':-').lowBattery = b.id + ':-'; }
    // The outputs of a chip feed LEDs and motors just like an I/O pin does.
    for (const part of this.d.parts) for (const pin of CHIP_OUTPUTS[part.type] || []) at(part.id + ':' + pin).io.push({key: part.id + ':' + pin, chip: true, drives: true});
    return roles;
  }
  isHigh(r) { return !!(r.v5 || r.v33 || r.v9); }
  isLow(r) { return !!(r.low || r.lowBattery); }
  clash(r) { return this.isHigh(r) && this.isLow(r); }
  volts(r) { return r.v9 ? 9 : r.v5 ? 5 : r.v33 ? 3.3 : r.io.length ? this.profile?.vcc ?? 5 : 0; }
  boardIo(r) { return r.io.filter(x => !x.chip); }

  /** Name of the supply pin a part should be wired to: 5V, 3V3 or, on the ESP32, VIN. */
  supply(volts) {
    if (!this.board) return both('5V', '5V’a');
    const pin = this.profile.rails.find(r => (volts ? r.v === volts : r.v === this.profile.vcc))?.pin || '5V';
    const name = pinName(this.board.id + ':' + pin, this.d), extra = pin === 'VIN' ? ' (5 V)' : '';
    return both(name.en + extra, name.tr('to') + extra);
  }
  ground() {
    if (!this.board) return both('GND', 'GND’ye');
    const name = pinName(this.board.id + ':' + this.profile.gnd[0], this.d);
    return both(name.en, name.tr('to'));
  }

  // ---------- how current can pass through parts ----------
  // r: resistance used for the current; min: the smallest it can become; one: current flows from a to b only
  findEdges() {
    const edges = [], add = (part, a, b, more = {}) => edges.push({part, a: this.net(this.key(part, a)), b: this.net(this.key(part, b)), r: 0, min: more.r || 0, ...more});
    for (const part of this.d.parts) {
      switch (part.type) {
        case 'resistor': add(part, '1', '2', {r: ohmsOf(part)}); break;
        case 'photores': add(part, '1', '2', {r: 5000, min: 500, varies: true}); break;
        case 'thermistor': add(part, '1', '2', {r: 10000, min: 1000, varies: true}); break;
        case 'pot': add(part, 'GND', 'SIG', {r: 5000, min: 0, varies: true}); add(part, 'SIG', 'VCC', {r: 5000, min: 0, varies: true}); break;
        case 'button': add(part, 'L1', 'R1', {contact: true}); break;
        case 'tilt': add(part, '1', '2', {contact: true}); break;
        case 'slideswitch': add(part, '1', 'C', {contact: true}); add(part, 'C', '2', {contact: true}); break;
        case 'npn': add(part, 'C', 'E', {one: true}); break;
        case 'diode': add(part, 'A', 'K', {one: true, drop: 0.7}); break;
        case 'buzzer': add(part, '+', '-', {r: 80, load: true}); break;
        case 'motor': add(part, '+', '-', {r: 30, load: true}); break;
        default: for (const lamp of this.lamps(part)) edges.push({part, a: this.net(lamp.a), b: this.net(lamp.k), r: 0, min: 0, one: true, drop: lamp.volts, lamp: true});
      }
    }
    return edges;
  }
  /** Every light-emitting diode inside a part. */
  lamps(part) {
    if (part.type === 'led') return [{part, a: this.key(part, 'A'), k: this.key(part, 'C'), name: '', volts: LED_VOLTS[part.attrs?.color] || 2}];
    const colours = part.type === 'rgb' ? {R: 1.9, G: 2.4, B: 2.6} : part.type === 'seg7' ? {A: 2, B: 2, C: 2, D: 2, E: 2, F: 2, G: 2, DP: 2} : {};
    const anode = part.attrs?.common === 'anode', com = this.key(part, part.type === 'rgb' ? 'COM' : 'COM.1');
    return Object.entries(colours).map(([pin, volts]) => ({part, name: pin, volts, a: anode ? com : this.key(part, pin), k: anode ? this.key(part, pin) : com}));
  }

  /**
   * Follows the current from a net towards plus (up) or minus (down) until it meets a supply, ground or a pin.
   * Returns the ends it can reach: {net, role, r, min, drop, varies, parts}, the way with the least resistance first.
   */
  follow(net, up, skip, {contactsOnly = false} = {}) {
    const found = [], best = new Map(), queue = [{net, r: 0, min: 0, drop: 0, varies: false, parts: []}];
    while (queue.length) {
      queue.sort((x, y) => x.min - y.min || x.r - y.r);
      const at = queue.shift();
      if (best.has(at.net)) continue;
      best.set(at.net, at);
      const role = this.role(at.net);
      if (this.isHigh(role) || this.isLow(role) || role.io.length) { found.push({...at, role}); continue; }
      for (const e of this.edges) {
        if (e.part === skip || (contactsOnly && !e.contact)) continue;
        // one-way parts: upwards we walk against the arrow, from the cathode to the anode
        const next = e.a === at.net && !(e.one && up) ? e.b : e.b === at.net && !(e.one && !up) ? e.a : null;
        if (next === null || best.has(next)) continue;
        queue.push({net: next, r: at.r + e.r, min: at.min + e.min, drop: at.drop + (e.drop || 0), varies: at.varies || !!e.varies, parts: [...at.parts, e.part]});
      }
    }
    return found;
  }

  attached(key) { return this.c.others(key).length > 0; }
  isConnected(part) { return pinsOf(part).some(([pin]) => this.c.others(this.key(part, pin)).some(o => o.wire || o.part !== part)); }

  run() {
    this.shorts();
    this.battery();
    this.holes();
    const live = this.d.parts.filter(p => !isBase(p) && !isBoard(p) && this.placement(p));
    this.rails(live);
    this.wires();
    for (const part of live) {
      this.legs(part);
      if (MODULES[part.type]) this.module(part);
      if (part.type === 'button') this.button(part);
    }
    this.lights(live);
    this.boardPins();
    this.loads();
    this.transistors();
    this.chips();
    return this.findings;
  }

  // ---------- supplies joined with each other ----------
  shorts() {
    const seen = new Set();
    const report = (code, a, b, tell) => {
      if (this.net(a) !== this.net(b)) return;
      const route = this.c.route(a, b) || [];
      if (!route.length) return;
      const index = this.c.culprit(route), wire = this.w.wire(index);
      // One wrong wire can join three supplies; one explanation per wire is enough.
      if (seen.has(index)) return;
      seen.add(index);
      const [en, tr] = tell(wire);
      this.add(code, 'error', cap(en, tr), {wires: [index, ...route], holes: [a, b, ...route.flatMap(i => [this.d.wires[i].a, this.d.wires[i].b])]});
    };
    if (this.board) {
      const id = this.board.id, gnd = id + ':' + this.profile.gnd[0], rails = this.profile.rails;
      for (const {pin, v} of rails) {
        report(v === 5 ? 'short-5v-gnd' : 'short-3v3-gnd', id + ':' + pin, gnd, wire => [
          wire.en + ' joins ' + pin + ' with GND. That is a short circuit: the board switches off or gets hot. Take this wire out before you plug in the USB cable.',
          wire.tr() + ', ' + withSuffix(pin, 'obj') + ' GND ile birleştiriyor. Bu kısa devredir: kart kapanır ya da ısınır. USB’yi takmadan önce bu kabloyu çıkar.'
        ]);
      }
      const [five, three] = [5, 3.3].map(v => rails.find(r => r.v === v).pin);
      report('short-5v-3v3', id + ':' + five, id + ':' + three, wire => [
        wire.en + ' joins ' + five + ' with ' + three + '. 5 V then flows into the 3.3 V output and can destroy it. Take this wire out.',
        wire.tr() + ', ' + withSuffix(five, 'obj') + ' ' + three + ' ile birleştiriyor. 3,3 V çıkışına 5 V girer ve onu bozabilir. Bu kabloyu çıkar.'
      ]);
    }
    for (const b of this.batteries) {
      const plus = b.id + ':+', minus = b.id + ':-';
      report('short-battery', plus, minus, wire => [
        wire.en + ' joins the + and the − of the battery. The battery gets hot and is empty within minutes. Take this wire out.',
        wire.tr() + ', pilin + ve − ucunu birleştiriyor. Pil ısınır ve dakikalar içinde biter. Bu kabloyu çıkar.'
      ]);
      if (!this.board) continue;
      for (const {pin} of this.profile.rails) {
        report(pin === '3V3' ? 'battery-on-3v3' : 'battery-on-5v', plus, this.board.id + ':' + pin, wire => [
          wire.en + ' brings the 9 V of the battery to ' + pin + '. That destroys the board and every part on this line. Battery + may only go to ' + (this.profile.vin ? 'VIN or to a motor supply.' : 'a motor supply.'),
          wire.tr() + ', pilin 9 V’unu ' + pin + ' hattına veriyor. Bu, kartı ve o hattaki bütün parçaları bozar. Pilin + ucu yalnızca ' + (this.profile.vin ? 'VIN’e ya da motor beslemesine gider.' : 'motor beslemesine gider.')
        ]);
      }
    }
  }

  // ---------- battery ----------
  battery() {
    for (const b of this.batteries) {
      const plus = this.key(b, '+'), minus = this.key(b, '-');
      if (!this.attached(plus) && !this.attached(minus)) continue;
      const role = this.roleOf(plus);
      for (const io of this.boardIo(role)) {
        if (role.v5 || role.v33) break;
        const name = this.w.pin(io.key), max = this.profile.vcc;
        this.add('battery-on-pin', 'error', cap(
          name.en + ' gets 9 V from the battery, but an I/O pin takes ' + max + ' V at most. The chip on the board would be destroyed. Take the battery off this line.',
          name.tr() + ' pilden 9 V alıyor, oysa bir giriş/çıkış pini en çok ' + String(max).replace('.', ',') + ' V kaldırır. Karttaki çip bozulur. Pili bu hattan ayır.'
        ), {parts: [b], holes: [plus, io.key]});
      }
      if (!this.board || this.isLow(this.roleOf(minus)) && this.roleOf(minus).low) continue;
      if (this.clash(role)) continue;
      if (!this.sharesPartsWithBoard(b)) continue;
      const gnd = this.ground();
      this.add('no-common-ground', 'error', both(
        'The black wire (−) of the battery is not joined with GND of the board. Without a common ground the signals from the board have no return path and the driver does not react. Join battery − with ' + gnd.en + '.',
        'Pilin siyah kablosu (−) kartın GND’siyle birleşik değil. Ortak toprak olmayınca karttan gelen sinyalin dönüş yolu yoktur, sürücü tepki vermez. Pilin − ucunu ' + gnd.tr + ' bağla.'
      ), {parts: [b, this.board], holes: [minus]});
    }
  }
  /** Is there any chain of parts between the battery and the board? Two separate circuits need no common ground. */
  sharesPartsWithBoard(battery) {
    const seen = new Set(), queue = [battery];
    for (const part of queue) {
      for (const [pin] of pinsOf(part)) {
        const net = this.net(this.key(part, pin));
        if (seen.has(net)) continue;
        seen.add(net);
        for (const other of this.c.pinsOn(net)) {
          if (other.part === this.board) return true;
          if (!queue.includes(other.part)) queue.push(other.part);
        }
      }
    }
    return false;
  }

  // ---------- holes, wires, rails ----------
  /** A free hole in the same joined group, as near as possible. */
  freeHole(key) {
    const here = parseHole(key, this.d), order = 'abcdefghij';
    const free = holesInStrip(key, this.d).filter(k => !this.c.hole.has(k));
    const far = k => { const h = parseHole(k, this.d); return here.rail ? Math.abs(h.col - here.col) : Math.abs(order.indexOf(h.row) - order.indexOf(here.row)); };
    return free.sort((a, b) => far(a) - far(b))[0] || null;
  }
  holes() {
    for (const [key, items] of this.c.hole) {
      const isHole = !!parseHole(key, this.d);
      if (isHole && items.length > 1) {
        const legs = items.filter(i => i.part), free = this.freeHole(key), hole = holeName(key, this.d), other = free && holeName(free, this.d);
        const things = items.map(i => this.w.thing(i));
        this.add(legs.length > 1 ? 'hole-shared' : 'hole-busy', legs.length > 1 ? 'error' : 'warn', both(
          upperFirst(listText(things.map(t => t.en), 'en')) + ' use the same hole, ' + hole.en + '. One hole takes one leg.' + (other ? ' Move one of them to ' + other.en + ', which is joined with it.' : ''),
          upperFirst(listText(things.map(t => t.tr()), 'tr'), 'tr') + ' aynı deliği kullanıyor: ' + hole.tr() + '. Bir deliğe tek bacak girer.' + (other ? ' Birini ' + other.tr('to') + ' al; ikisi birbirine bağlı.' : '')
        ), {parts: legs.map(l => l.part), wires: items.filter(i => i.wire).map(i => i.index), holes: free ? [key, free] : [key]});
      } else if (!isHole) {
        // One header pin takes one jumper wire.
        const ends = items.filter(i => i.wire), part = findPart(this.d, splitKey(key)[0]);
        if (ends.length < 2 || (!isBoard(part) && seatOf(part) !== 'mat')) continue;
        const name = this.w.pin(key), gnd = printed(splitKey(key)[1]) === 'GND', power = this.isHigh(this.roleOf(key));
        const rail = gnd ? both('a − rail', 'bir − rayına') : power ? both('a + rail', 'bir + rayına') : both('a free column', 'boş bir sütuna');
        this.add('pin-busy', 'warn', cap(
          name.en + ' holds ' + ends.length + ' wires, but one pin takes one wire. Bring one wire to ' + rail.en + ' and start the ' + (ends.length > 2 ? 'others' : 'other') + ' there.',
          name.tr('at') + ' ' + ends.length + ' kablo var, oysa bir pine tek kablo takılır. Bir kabloyu ' + rail.tr + ' götür, ' + (ends.length > 2 ? 'öbürlerini' : 'öbürünü') + ' oradan başlat.'
        ), {parts: [part], wires: ends.map(e => e.index), holes: [key]});
      }
    }
  }

  wires() {
    this.d.wires.forEach((wire, index) => {
      const name = this.w.wire(index), where = {wires: [index], holes: [wire.a, wire.b]};
      if (this.c.spot(wire.a) === this.c.spot(wire.b)) {
        this.add('wire-same-strip', 'hint', cap(
          name.en + ' starts and ends in ' + this.w.spot(wire.a).en + '. These holes are joined anyway, so it changes nothing. Move one end to where it is needed, or take the wire out.',
          name.tr('of') + ' iki ucu da ' + this.w.spot(wire.a).tr('at') + '. Bu delikler zaten birbirine bağlı, kablo bir şey değiştirmiyor. Bir ucunu gereken yere al ya da kabloyu çıkar.'
        ), where);
        return;
      }
      const loose = [wire.a, wire.b].filter(end => {
        if (!parseHole(end, this.d)) return false;
        return !(this.c.occupants.get(this.c.spot(end)) || []).some(o => o.index !== index || o.part);
      });
      if (!loose.length) return;
      if (loose.every(k => parseHole(k, this.d).rail)) {
        if (this.deadNets.has(this.net(loose[0]))) return;      // rails() has already said what is missing
        const rail = this.w.spot(loose[0]), only = this.w.thing({wire, index, end: loose[0] === wire.a ? 'a' : 'b'});
        this.add('rail-unused', 'hint', cap(
          'nothing uses ' + rail.en + ' yet: only ' + only.en + ' goes there.',
          rail.tr('obj') + ' henüz kullanan yok: oraya yalnızca ' + only.tr() + ' gidiyor.'
        ), where);
        return;
      }
      const near = loose.length === 1 && this.waitingLeg(loose[0]);
      if (near) {
        const leg = this.w.leg(near.key), owner = this.w.part(near.part), spot = this.w.spot(near.key), far = Math.abs(near.off), columns = far === 1 ? both('one column', 'bir sütun') : both('two columns', 'iki sütun');
        this.answered.add(near.key);
        this.add('wire-loose', 'warn', cap(
          name.en + ' ends ' + columns.en + ' too far to the ' + (near.off < 0 ? 'right' : 'left') + ': nothing else is in ' + this.w.spot(loose[0]).en + '. Move it to ' + spot.en + ', where the ' + leg.en + ' of the ' + owner.en + ' is waiting.',
          name.tr('of') + ' ucu ' + columns.tr + ' fazla ' + (near.off < 0 ? 'sağda' : 'solda') + ': ' + this.w.spot(loose[0]).tr('at') + ' başka bir şey yok. Onu ' + spot.tr('to') + ' al; ' + owner.tr('of') + ' ' + leg.tr() + ' orada bekliyor.'
        ), {wires: [index], holes: [loose[0], this.c.holes.get(near.key)], parts: [near.part]});
        return;
      }
      const spots = loose.map(k => this.w.spot(k));
      this.add('wire-loose', 'warn', cap(
        name.en + ' hangs on nothing at ' + (loose.length > 1 ? 'both ends' : 'one end') + ': no leg is in ' + listText(spots.map(s => s.en), 'en').replace(' and ', ' or ') + '. Move that end into the column of the leg it should reach.',
        (loose.length > 1 ? name.tr('of') + ' iki ucu da boşta: ' : name.tr('of') + ' bir ucu boşta: ') + listText(spots.map(s => s.tr('at')), 'tr') + ' başka hiçbir bacak yok. O ucu, ulaşması gereken bacağın sütununa al.'
      ), where);
    });
  }

  /** The leg without a connection that a wire most likely missed: one or two columns beside its end. */
  waitingLeg(end) {
    const h = parseHole(end, this.d), half = row => 'abcde'.includes(row);
    if (h.rail) return null;
    const legs = [...this.c.holes].map(([key, hole]) => ({key, at: hole && parseHole(hole, this.d)}))
      .filter(l => l.at && !l.at.rail && l.at.bb === h.bb && half(l.at.row) === half(h.row) && Math.abs(l.at.col - h.col) <= 2 && !this.attached(l.key))
      .map(l => ({key: l.key, part: findPart(this.d, splitKey(l.key)[0]), off: l.at.col - h.col}));
    const next = legs.filter(l => Math.abs(l.off) === 1), best = next.length ? next : legs;
    return best.length === 1 ? best[0] : null;
  }

  rails(parts) {
    const done = new Set();
    this.deadNets = new Set();
    for (const spot of this.c.occupants.keys()) {
      const plus = /#[tb]p$/.test(spot), minus = /#[tb]n$/.test(spot);
      if (!plus && !minus) continue;
      const items = this.c.occupants.get(spot), key = items[0].part ? this.c.holes.get(items[0].key) : items[0].key, net = this.net(key), role = this.role(net);
      if (done.has(net + plus)) continue;
      done.add(net + plus);
      if (this.clash(role)) continue;
      const rail = stripName(key, this.d);
      if (plus && role.low || minus && this.isHigh(role)) {
        this.add('rail-colours', 'hint', both(
          upperFirst(rail.en) + ' carries ' + (plus ? 'GND' : 'the supply') + '. That works, but it is easy to mix up: keep plus on the red line and GND on the blue line.',
          upperFirst(rail.tr('at'), 'tr') + ' ' + (plus ? 'GND' : 'besleme') + ' var. Çalışır ama karıştırması çok kolaydır: artıyı kırmızı çizgide, GND’yi mavi çizgide tut.'
        ), {holes: [key]});
        continue;
      }
      if (plus ? this.isHigh(role) || role.io.length : this.isLow(role) || role.io.length) continue;
      const users = [...new Set(this.c.pinsOn(net).map(p => p.part))].filter(p => parts.includes(p));
      if (!users.length) continue;
      this.deadNets.add(net);
      const names = this.w.list(users), one = users.length === 1, needs = users.map(p => MODULES[p.type]?.volts).find(Boolean), to = plus ? this.supply(needs) : this.ground();
      this.add(plus ? 'rail-no-power' : 'rail-no-ground', 'error', plus ? both(
        upperFirst(names.en) + (one ? ' gets' : ' get') + ' no power: no wire brings a supply to ' + rail.en + '. Join this rail with ' + to.en + '.',
        upperFirst(names.tr, 'tr') + ' güç almıyor: ' + rail.tr('to') + ' besleme getiren kablo yok. Bu rayı ' + to.tr + ' bağla.'
      ) : both(
        upperFirst(names.en) + (one ? ' has' : ' have') + ' no way back to ground: ' + rail.en + ' is not joined with GND. Join this rail with ' + to.en + '.',
        upperFirst(names.tr, 'tr') + ' için dönüş yolu yok: ' + rail.tr() + ' GND’ye bağlı değil. Bu rayı ' + to.tr + ' bağla.'
      ), {parts: users, holes: [key]});
    }
  }

  // ---------- legs ----------
  /** Findings about where a part stands. false = nothing else to say about this part. */
  placement(part) {
    const legs = pinsOf(part).map(([pin]) => ({pin, key: this.key(part, pin), hole: this.c.holes.get(this.key(part, pin))}));
    const name = this.w.part(part), seated = legs.filter(l => l.hole);
    if (!this.isConnected(part)) {
      this.add('not-connected', 'hint', both(
        'The ' + name.en + ' is not connected to anything yet.', upperFirst(name.tr(), 'tr') + ' henüz hiçbir şeye bağlı değil.'
      ), {parts: [part]});
      if (!seated.length) return false;
    }
    if (seatOf(part) === 'bb' && seated.length) {
      const air = legs.filter(l => !l.hole && !this.attached(l.key));
      if (air.length) {
        const one = air.length === 1, plain = !TWO_LEGS[part.type] || /^(resistor|photores|thermistor|tilt|button)$/.test(part.type), leg = this.w.leg(air[0].key);
        this.add('leg-in-air', 'error', one && !plain ? both(
          'The ' + leg.en + ' of the ' + name.en + ' is not in a hole, so it has no contact. Move the part until every leg sits in a hole.',
          upperFirst(name.tr('of'), 'tr') + ' ' + leg.tr() + ' bir deliğe girmiyor, yani teması yok. Parçayı bütün bacakları deliklere girecek şekilde kaydır.'
        ) : both(
          (one ? 'One leg' : air.length + ' legs') + ' of the ' + name.en + (one ? ' is not in a hole, so it has' : ' are not in holes, so they have') + ' no contact. Move the part until every leg sits in a hole.',
          upperFirst(name.tr('of'), 'tr') + ' ' + (one ? 'bir' : air.length) + ' bacağı deliğe girmiyor, yani teması yok. Parçayı bütün bacakları deliklere girecek şekilde kaydır.'
        ), {parts: [part], holes: air.map(l => l.key)});
      }
    }
    return !this.bridged(part, legs, name) && this.isConnected(part);
  }

  /** Legs of one part that share a joined group although they should be separate. */
  bridged(part, legs, name) {
    const inside = insideJoints(part), groups = new Map();
    for (const l of legs) if (l.hole) { const s = this.c.spot(l.key); groups.set(s, [...(groups.get(s) || []), l]); }
    for (const group of groups.values()) {
      if (new Set(group.map(l => inside(l.pin))).size < 2) continue;
      const spot = stripName(group[0].hole, this.d), where = {parts: [part], holes: group.map(l => l.hole)};
      let text;
      if (part.type === 'button') text = both(
        'The button is turned the wrong way: legs that should be separate share ' + spot.en + ', so it acts as if it were always pressed. Turn it a quarter turn.',
        'Buton yanlış yöne dönük: ayrı kalması gereken bacaklar aynı yerde, ' + spot.tr('at') + '. Bu yüzden hep basılıymış gibi davranır. Çeyrek tur çevir.'
      );
      else if (TWO_LEGS[part.type]) text = both(
        'Both legs of the ' + name.en + ' are in ' + spot.en + ', and these holes are joined. The current goes around the part. Move one leg to another column.',
        upperFirst(name.tr('of'), 'tr') + ' iki bacağı da ' + spot.tr('at') + ' ve bu delikler birbirine bağlı. Akım parçanın içinden geçmez. Bir bacağını başka bir sütuna al.'
      );
      else {
        const chip = part.type === 'l293d' || part.type === 'shift595' || part.type === 'seg7' || part.type === 'nano', pins = group.map(l => printed(l.pin));
        text = both(
          listText(pins, 'en') + ' of the ' + name.en + ' are joined with each other in ' + spot.en + '. ' + (chip ? 'Place the part across the middle gap.' : 'Turn the part so that every pin gets its own column.'),
          upperFirst(name.tr('of'), 'tr') + ' ' + listText(pins, 'tr') + ' bacakları ' + spot.tr('at') + ' birbirine değiyor. ' + (chip ? 'Parçayı ortadaki boşluğun üstüne yerleştir.' : 'Parçayı her pini ayrı sütuna gelecek şekilde çevir.')
        );
      }
      this.add('part-bridged', 'error', text, where);
      this.excused.add(this.net(group[0].key));
      return true;
    }
    return false;
  }

  legs(part) {
    const ends = TWO_LEGS[part.type] || (part.type === 'npn' ? ['E', 'B', 'C'] : null), name = this.w.part(part);
    if (!ends || part.type === 'button') return;
    const keys = ends.map(p => this.key(part, p));
    // both legs on one net although they stand in different columns: a wire leads around the part
    if (ends.length === 2 && this.net(keys[0]) === this.net(keys[1]) && !this.clash(this.roleOf(keys[0]))) {
      const route = this.c.route(keys[0], keys[1]) || [], wire = route.length ? this.w.wire(this.c.culprit(route)) : null;
      if (wire) this.add('part-shorted', 'error', both(
        'Both legs of the ' + name.en + ' are joined by ' + wire.en + '. The current takes the wire and not the part. Take this wire out or move it.',
        upperFirst(name.tr('of'), 'tr') + ' iki bacağını ' + wire.tr() + ' birleştiriyor. Akım parçadan değil kablodan geçer. Bu kabloyu çıkar ya da yerini değiştir.'
      ), {parts: [part], wires: route, holes: keys});
      this.excused.add(this.net(keys[0]));
      return;
    }
    for (const key of keys) {
      if (this.answered.has(key) || this.attached(key) || (seatOf(part) === 'bb' && !this.c.holes.get(key))) continue;
      const hole = this.c.holes.get(key), leg = this.w.leg(key), spot = this.w.spot(key);
      this.add('loose-leg', 'warn', hole ? both(
        'The ' + leg.en + ' of the ' + name.en + ' is alone in ' + spot.en + ', so no current can flow. Bring a wire or the next leg into this column.',
        upperFirst(name.tr('of'), 'tr') + ' ' + leg.tr() + ' ' + spot.tr('at') + ' tek başına, bu yüzden akım geçemez. Bu sütuna bir kablo ya da sıradaki bacağı getir.'
      ) : both(
        'The ' + leg.en + ' of the ' + name.en + ' is not connected, so no current can flow.',
        upperFirst(name.tr('of'), 'tr') + ' ' + leg.tr() + ' boşta, bu yüzden akım geçemez.'
      ), {parts: [part], holes: [hole || key]});
    }
    if (part.type === 'capacitor' || (part.type === 'buzzer' && part.attrs?.kind === 'active')) {
      const [plus, minus] = keys.map(k => this.roleOf(k));
      if (this.isLow(plus) && !this.isLow(minus) && (this.isHigh(minus) || minus.io.length)) {
        const cap2 = part.type === 'capacitor';
        this.add(cap2 ? 'capacitor-backwards' : 'buzzer-backwards', cap2 ? 'error' : 'warn', both(
          'The ' + name.en + ' is the wrong way round: its + leg is on GND. ' + (cap2 ? 'This kind can heat up and burst. ' : 'It stays silent like this. ') + 'Turn it round.',
          upperFirst(name.tr(), 'tr') + ' ters takılı: + bacağı GND’de. ' + (cap2 ? 'Bu tür kondansatör ısınıp patlayabilir. ' : 'Böyle ses çıkarmaz. ') + 'Ters çevir.'
        ), {parts: [part], holes: keys});
      }
    }
    if (part.type === 'diode') {
      const [a, k] = keys.map(x => this.roleOf(x));
      if (this.isHigh(a) && !this.clash(a) && this.isLow(k)) this.add('diode-short', 'error', both(
        'The diode joins plus straight with GND in the direction in which it conducts. That is a short circuit. Turn it round: the stripe points to plus.',
        'Diyot, artıyı GND’ye akımın geçtiği yönde doğrudan bağlıyor. Bu kısa devredir. Ters çevir: çizgili ucu artıya baksın.'
      ), {parts: [part], holes: keys});
    }
  }

  // ---------- modules ----------
  module(part) {
    const need = MODULES[part.type], name = this.w.part(part), v = need.v.map(p => this.key(part, p)), g = need.g.map(p => this.key(part, p));
    const plus = this.roleOf(v[0]), minus = this.roleOf(g[0]), vName = printed(need.v[0]).replace(/^-$/, '−'), gName = printed(need.g[0]).replace(/^-$/, '−'), to = this.supply(need.volts), gnd = this.ground();
    if (this.clash(plus) || this.clash(minus)) return;
    const powered = this.isHigh(plus) || plus.io.length > 0, grounded = this.isLow(minus) || (minus.io.length > 0 && !need.heavy);
    const own = upperFirst(name.tr('of'), 'tr'), where = {parts: [part], holes: [...v, g[0]]};
    if (this.isLow(plus) && this.isHigh(minus)) {
      this.add('power-swapped', 'error', both(
        vName + ' and ' + gName + ' of the ' + name.en + ' are swapped: plus is on ' + gName + '. This can destroy the part at once. Swap the two wires before you plug in the USB cable.',
        own + ' ' + vName + ' ve ' + gName + ' pinleri yer değiştirmiş: artı ' + withSuffix(gName, 'at') + '. Parça anında bozulabilir. USB’yi takmadan önce iki kablonun yerini değiştir.'
      ), where);
      return;
    }
    const noV = !powered && !this.deadNets.has(this.net(v[0])), noG = !grounded && !this.deadNets.has(this.net(g[0]));
    if (noV && noG && !this.attached(v[0]) && !g.some(k => this.attached(k))) {
      this.add('no-power', 'error', both(
        'The ' + name.en + ' has no power: ' + vName + ' and ' + gName + ' are not connected. Join ' + vName + ' with ' + to.en + ' and ' + gName + ' with ' + gnd.en + '.',
        upperFirst(name.tr(), 'tr') + ' güç almıyor: ' + vName + ' ve ' + gName + ' boşta. ' + withSuffix(vName, 'obj') + ' ' + to.tr + ', ' + withSuffix(gName, 'obj') + ' ' + gnd.tr + ' bağla.'
      ), where);
    } else {
      if (noV) this.add('no-power', 'error', both(
        'The ' + name.en + ' gets no power: ' + vName + (this.isLow(plus) ? ' is joined with GND' : this.attached(v[0]) ? ' does not reach a supply' : ' is not connected') + '. Join it with ' + to.en + '.',
        upperFirst(name.tr(), 'tr') + ' güç almıyor: ' + vName + (this.isLow(plus) ? ' GND’ye bağlı' : this.attached(v[0]) ? ' beslemeye ulaşmıyor' : ' boşta') + '. ' + withSuffix(vName, 'obj') + ' ' + to.tr + ' bağla.'
      ), {parts: [part], holes: v});
      if (noG) this.add('no-ground', 'error', both(
        'The ' + name.en + ' has no ground: ' + gName + (this.isHigh(minus) ? ' is joined with a supply' : this.attached(g[0]) ? ' does not reach GND' : ' is not connected') + ', so the current has no way back. Join it with ' + gnd.en + '.',
        own + ' ' + gName + ' pini ' + (this.isHigh(minus) ? 'beslemeye bağlı' : this.attached(g[0]) ? 'GND’ye ulaşmıyor' : 'boşta') + ', akımın dönüş yolu yok. Onu ' + gnd.tr + ' bağla.'
      ), {parts: [part], holes: g});
    }
    if (this.isHigh(plus) && !plus.v5 && plus.v9) this.add('too-much-voltage', 'error', both(
      'The ' + name.en + ' gets 9 V from the battery, but it is made for ' + (need.volts || 5) + ' V. It would be destroyed. Join ' + vName + ' with ' + to.en + ' instead.',
      upperFirst(name.tr(), 'tr') + ' pilden 9 V alıyor, oysa ' + withSuffix(String(need.volts || 5).replace('.', ',') + ' V', 'size') + ' bir parça. Bozulur. ' + withSuffix(vName, 'obj') + ' ' + to.tr + ' bağla.'
    ), {parts: [part], holes: v});
    else if (need.volts === 3.3 && plus.v5) this.add('needs-3v3', 'error', both(
      'The ' + name.en + ' takes 3.3 V only, but ' + vName + ' is on 5 V. The chip can be destroyed. Join it with ' + to.en + '.',
      upperFirst(name.tr(), 'tr') + ' yalnızca 3,3 V ile çalışır, oysa ' + vName + ' 5 V’a bağlı. Çip bozulabilir. Onu ' + to.tr + ' bağla.'
    ), {parts: [part], holes: v});
    else if (need.volts === 5 && plus.v33 && !plus.v5) this.add('needs-5v', 'warn', both(
      'The ' + name.en + ' needs 5 V, but ' + vName + ' is on 3.3 V. It may stay off or give wrong values. Join ' + vName + ' with ' + to.en + '.',
      upperFirst(name.tr(), 'tr') + ' 5 V ister, oysa ' + vName + ' 3,3 V’a bağlı. Çalışmayabilir ya da yanlış değer verebilir. ' + withSuffix(vName, 'obj') + ' ' + to.tr + ' bağla.'
    ), {parts: [part], holes: v});
    if (need.heavy && !this.isHigh(plus) && plus.io.length) {
      const pin = this.w.pin(plus.io[0].key);
      this.add('load-on-pin', 'error', both(
        'The ' + name.en + ' takes its power from ' + pin.en + '. It needs far more current than the ' + (this.profile?.maxPinMa || 40) + ' mA a pin can give, and the pin can be destroyed. Join ' + vName + ' with ' + to.en + '; only the signal comes from a pin.',
        upperFirst(name.tr(), 'tr') + ' gücünü ' + pin.tr('from') + ' alıyor. Bir pinin verebileceği ' + (this.profile?.maxPinMa || 40) + ' mA’den çok daha fazla akım çeker, pin bozulabilir. ' + withSuffix(vName, 'obj') + ' ' + to.tr + ' bağla; pinden yalnızca sinyal gelir.'
      ), {parts: [part], holes: [v[0], plus.io[0].key]});
    }
    this.signals(part, need, name, plus);
  }

  signals(part, need, name, plus) {
    const open = (need.all || []).filter(p => !this.attached(this.key(part, p)));
    const none = need.any && need.any.every(p => !this.attached(this.key(part, p)));
    if (open.length || none) {
      const pins = none ? need.any : open;
      this.add('signal-open', 'warn', both(
        (none ? 'No signal pin' : listText(pins, 'en')) + ' of the ' + name.en + (none ? ' is connected (' + listText(pins, 'en').replace(' and ', ' or ') + ')' : pins.length > 1 ? ' are not connected' : ' is not connected') + ', so the board and the part cannot talk to each other.',
        upperFirst(name.tr('of'), 'tr') + (none ? ' hiçbir sinyal pini (' + listText(pins, 'tr').replace(' ve ', ' ya da ') + ') bağlı değil' : ' ' + listText(pins, 'tr') + (pins.length > 1 ? ' pinleri boşta' : ' pini boşta')) + '; kartla parça haberleşemez.'
      ), {parts: [part], holes: pins.map(p => this.key(part, p))});
    }
    if (!this.board) return;
    if (need.i2c) this.bus(part, name);
    if (part.type === 'rfid' && this.profile.avr) this.spi(part, name);
    // Analog outputs need a pin with an analog input.
    for (const pin of need.analog || []) this.analogPin(this.key(part, pin), [part]);
    // Modules that run on 5 V send 5 V; the pins of the ESP32 take 3.3 V.
    if (this.profile.vcc < 5 && plus.v5) {
      for (const [pins, level] of [[need.swing, 'error'], [need.pull, 'warn']]) {
        const hit = (pins || []).map(p => ({key: this.key(part, p), io: this.boardIo(this.roleOf(this.key(part, p)))[0], pin: p})).filter(x => x.io);
        if (!hit.length) continue;
        const to = listText(hit.map(h => this.w.leg(h.io.key).en), 'en'), toTr = listText(hit.map(h => this.w.leg(h.io.key).tr()), 'tr'), names = hit.map(h => h.pin);
        this.add('5v-signal', level, both(
          listText(names, 'en') + ' of the ' + name.en + (names.length > 1 ? ' send' : ' sends') + ' 5 V into ' + to + ', but the pins of the ' + partName(this.board, this.d).en + ' take 3.3 V at most. ' +
            (need.volts === 5 && level === 'error' ? 'Put a voltage divider between them: 1 kΩ in the line and 2 kΩ from the pin to GND.' : need.volts === 5 ? 'Use a level shifter in these lines.' : 'Run the part on 3V3 instead.'),
          upperFirst(name.tr('of'), 'tr') + ' ' + listText(names, 'tr') + (names.length > 1 ? ' pinleri ' : ' pini ') + toTr + (names.length > 1 ? ' pinlerine' : ' pinine') + ' 5 V gönderiyor, oysa ' + partName(this.board, this.d).tr() + ' pinleri en çok 3,3 V kaldırır. ' +
            (need.volts === 5 && level === 'error' ? 'Araya gerilim bölücü koy: hatta 1 kΩ, pinden GND’ye 2 kΩ.' : need.volts === 5 ? 'Bu hatlara seviye dönüştürücü koy.' : 'Parçayı 3V3 ile besle.')
        ), {parts: [part, this.board], holes: hit.flatMap(h => [h.key, h.io.key])});
      }
    }
  }

  bus(part, name) {
    const {sda, scl} = this.profile.i2c, on = pin => this.boardIo(this.roleOf(this.key(part, pin))).map(x => x.gpio), a = on('SDA'), b = on('SCL');
    const label = gpio => this.w.leg(this.board.id + ':' + this.profile.gpioPin[gpio]), where = {parts: [part], holes: [this.key(part, 'SDA'), this.key(part, 'SCL')]};
    const own = upperFirst(name.tr('of'), 'tr');
    if (a.includes(scl) || b.includes(sda)) this.add('i2c-swapped', 'error', both(
      'SDA and SCL of the ' + name.en + ' are swapped, so the board does not find it. SDA goes to ' + label(sda).en + ', SCL to ' + label(scl).en + '.',
      own + ' SDA ve SCL hatları yer değiştirmiş, kart onu bulamaz. SDA ' + label(sda).tr('to') + ', SCL ' + label(scl).tr('to') + ' gider.'
    ), where);
    // The ESP32 can move the bus to other pins with Wire.begin(sda, scl); the ATmega cannot.
    else if (this.profile.avr && ((a.length && !a.includes(sda)) || (b.length && !b.includes(scl)))) this.add('i2c-wrong-pin', 'error', both(
      'The ' + name.en + ' talks over I²C (two shared lines, SDA and SCL), and on this board they are fixed: SDA is ' + label(sda).en + ', SCL is ' + label(scl).en + '. Move the wires there.',
      upperFirst(name.tr(), 'tr') + ' I²C ile haberleşir (iki ortak hat: SDA ve SCL) ve bu kartta yerleri sabittir: SDA ' + label(sda).tr() + ', SCL ' + label(scl).tr() + '. Kabloları oraya al.'
    ), where);
  }

  spi(part, name) {
    const {sck, miso, mosi} = this.profile.spi, wrong = [['SCK', sck], ['MISO', miso], ['MOSI', mosi]].filter(([pin, gpio]) => {
      const on = this.boardIo(this.roleOf(this.key(part, pin))).map(x => x.gpio);
      return on.length && !on.includes(gpio);
    });
    if (!wrong.length) return;
    this.add('spi-wrong-pin', 'error', both(
      listText(wrong.map(x => x[0]), 'en') + ' of the ' + name.en + (wrong.length > 1 ? ' are' : ' is') + ' on the wrong pin. On this board these lines (SPI, a fast data link) are fixed: SCK 13, MISO 12, MOSI 11.',
      upperFirst(name.tr('of'), 'tr') + ' ' + listText(wrong.map(x => x[0]), 'tr') + (wrong.length > 1 ? ' hatları' : ' hattı') + ' yanlış pinde. Bu kartta bu hatların (SPI, hızlı veri bağlantısı) yeri sabittir: SCK 13, MISO 12, MOSI 11.'
    ), {parts: [part], holes: wrong.map(x => this.key(part, x[0]))});
  }

  analogPin(key, parts) {
    const bad = this.boardIo(this.roleOf(key)).filter(x => !this.profile.analog.has(x.gpio));
    if (!bad.length) return;
    const pin = this.w.pin(bad[0].key), from = this.w.pin(key), example = this.profile.avr ? both('A0 to A5', 'A0–A5') : both('32 to 36 and 39', '32–36 ve 39');
    this.add('analog-pin', 'error', cap(
      from.en + ' gives a voltage that changes step by step, but ' + pin.en + ' can only tell HIGH from LOW. Use one of the analog pins, ' + example.en + '.',
      from.tr() + ' kademe kademe değişen bir gerilim verir, oysa ' + pin.tr() + ' yalnızca HIGH ile LOW’u ayırt eder. Analog pinlerden birini kullan: ' + example.tr + '.'
    ), {parts, holes: [key, bad[0].key]});
  }

  // ---------- buttons ----------
  button(part) {
    const sides = [['L1', 'L2'], ['R1', 'R2']].map(pins => pins.map(p => this.key(part, p))), used = sides.map(keys => keys.flatMap(k => this.c.others(k)).filter(o => o.part !== part));
    const [left, right] = sides.map(keys => this.roleOf(keys[0])), name = this.w.part(part), all = {parts: [part], holes: sides.flat()};
    if (this.net(sides[0][0]) === this.net(sides[1][0])) {
      if (this.clash(left)) return;
      const route = this.c.route(sides[0][0], sides[1][0]) || [], wire = route.length ? this.w.wire(this.c.culprit(route)) : null;
      if (wire) this.add('part-shorted', 'error', both(
        'Both sides of the ' + name.en + ' are joined by ' + wire.en + ', so it acts as if it were always pressed. Take this wire out or move it.',
        upperFirst(name.tr('of'), 'tr') + ' iki yanını ' + wire.tr() + ' birleştiriyor; hep basılıymış gibi davranır. Bu kabloyu çıkar ya da yerini değiştir.'
      ), {...all, wires: route});
      this.excused.add(this.net(sides[0][0]));
      return;
    }
    const idle = used.findIndex(u => !u.length);
    if (idle >= 0) {
      const busy = used[1 - idle], hole = this.c.holes.get(sides[idle][0]), free = hole && holeName(this.freeHole(hole) || hole, this.d);
      const legs = sides[1 - idle].map(k => this.c.holes.get(k)).filter(Boolean).map(h => holeName(h, this.d));
      this.excused.add(this.net(sides[1 - idle][0]));
      if (new Set(busy.map(o => (o.wire ? 'w' + o.index : o.key))).size > 1) this.add('button-same-side', 'error', both(
        'Everything is on the same side of the ' + name.en + ': its legs in ' + listText(legs.map(l => l.en), 'en') + ' are always joined, pressed or not. Move one connection to the other pair' + (free ? ', for example to ' + free.en : '') + '.',
        'Bütün bağlantılar ' + name.tr('of') + ' aynı yanında: ' + listText(legs.map(l => l.tr('atki')), 'tr') + ' bacaklar, basılsa da basılmasa da birbirine bağlıdır. Bir bağlantıyı öbür çifte al' + (free ? ', örneğin ' + free.tr('to') : '') + '.'
      ), all);
      else if (busy.length) this.add('button-open', 'warn', both(
        'Only one side of the ' + name.en + ' is connected. Pressing it does nothing until the other pair is connected too' + (free ? ', for example at ' + free.en : '') + '.',
        upperFirst(name.tr('of'), 'tr') + ' yalnızca bir yanı bağlı. Öbür çift de bağlanana kadar basmak bir şey yapmaz' + (free ? '; örneğin ' + free.tr('from') + ' bağla' : '') + '.'
      ), all);
      return;
    }
    if (this.isHigh(left) && this.isLow(right) || this.isLow(left) && this.isHigh(right)) this.add('button-shorts', 'error', both(
      'Pressing the ' + name.en + ' joins plus straight with GND. That is a short circuit. Put a 10 kΩ resistor between the pin and GND, and let the button join the pin with plus.',
      upperFirst(name.tr('to'), 'tr') + ' basınca artı doğrudan GND ile birleşir. Bu kısa devredir. Pin ile GND arasına 10 kΩ’luk direnç koy; buton pini artıyla birleştirsin.'
    ), all);
  }

  // ---------- LEDs ----------
  lights(parts) {
    for (const part of parts) {
      const lamps = this.lamps(part).filter(l => this.attached(l.a) && this.attached(l.k));
      if (!lamps.length) continue;
      const results = lamps.map(lamp => ({lamp, ...this.lamp(lamp)})), by = kind => results.filter(r => r.kind === kind);
      const name = this.w.part(part), own = upperFirst(name.tr('of'), 'tr');
      const where = list => ({parts: [part], holes: list.flatMap(r => [r.lamp.a, r.lamp.k])});
      // Parts with several lights: name the ones that are concerned, unless it is all of them.
      const some = list => (list[0].lamp.name && list.length < results.length ? both(' (' + listText(list.map(r => r.lamp.name), 'en') + ')', ' ' + listText(list.map(r => r.lamp.name), 'tr') + (list.length > 1 ? ' bacaklarından' : ' bacağından')) : both('', ''));
      // A resistor that a wire or a joined column takes out of the circuit has been reported already.
      const bare = by('bare').filter(r => !this.excused.has(this.net(r.lamp.a)) && !this.excused.has(this.net(r.lamp.k))), back = by('backwards'), open = by('open'), bright = by('bright'), dim = by('dim');
      if (bare.length) {
        const which = some(bare), many = !!bare[0].lamp.name;
        this.add('led-no-resistor', 'error', both(
          'No resistor limits the current of the ' + name.en + which.en + '. The LED and the pin can burn out. Put a 220 Ω resistor in series with ' + (many ? 'each of these legs.' : 'it.'),
          own + (which.tr ? which.tr + ' geçen akımı' : ' akımını') + ' sınırlayan direnç yok. LED de pin de yanabilir. ' + (many ? 'Bu bacakların her birine' : 'Araya') + ' seri 220 Ω’luk direnç koy.'
        ), where(bare));
      }
      if (back.length) {
        if (part.type === 'led') this.add('led-backwards', 'error', both(
          'The ' + name.en + ' is the wrong way round: its long leg (+) is on the GND side. An LED lets current through in one direction only, so it stays dark. Turn it round.',
          upperFirst(name.tr(), 'tr') + ' ters takılı: uzun bacağı (+) GND tarafında. LED akımı tek yönde geçirir, bu yüzden yanmaz. Ters çevir.'
        ), where(back));
        else {
          const anode = part.attrs?.common === 'anode', leg = part.type === 'rgb' ? both('the longest leg', 'en uzun bacağı') : both('COM', 'COM bacağı');
          this.add('common-wrong', 'error', both(
            'The ' + name.en + ' has a common ' + (anode ? 'plus (anode): ' + leg.en + ' goes to plus, not to GND.' : 'minus (cathode): ' + leg.en + ' goes to GND, not to plus.') + ' It stays dark like this.',
            upperFirst(name.tr(), 'tr') + ' ortak ' + (anode ? 'artılıdır (anot): ' + leg.tr + ' GND’ye değil, artıya bağlanır.' : 'eksilidir (katot): ' + leg.tr + ' artıya değil, GND’ye bağlanır.') + ' Böyle yanmaz.'
          ), where(back));
        }
      }
      if (open.length && !bare.length && !back.length) {
        const r = open[0], up = r.missing === 'up', key = up ? r.lamp.a : r.lamp.k, leg = this.w.leg(key), which = up ? both('a supply or a pin', 'beslemeye ya da bir pine') : both('GND', 'GND’ye');
        this.add('led-open', 'warn', both(
          'The ' + leg.en + ' of the ' + name.en + ' has no path to ' + which.en + ', so the circuit is open and it stays dark. Follow the wires from this leg and close the gap.',
          own + ' ' + leg.tr('from') + ' ' + which.tr + ' giden bir yol yok; devre açık, bu yüzden yanmaz. Bu bacaktan kabloları izle ve boşluğu kapat.'
        ), {parts: [part], holes: [key]});
      }
      if (bright.length) {
        const r = bright[0], value = [220, 330, 470, 1000].find(o => (r.volts / o) * 1000 <= 20) || 1000, which = some(bright);
        this.add('led-too-bright', 'warn', both(
          'About ' + r.mA + ' mA flows through the ' + name.en + which.en + '. More than 20 mA shortens its life. Use a resistor of ' + ohmText(value) + '.',
          own + (which.tr || ' içinden') + ' yaklaşık ' + r.mA + ' mA geçer. 20 mA’den fazlası ömrünü kısaltır. ' + withSuffix(ohmText(value, 'tr'), 'size') + ' direnç kullan.'
        ), where(bright));
      }
      if (dim.length && dim.length === results.length) {
        const big = dim[0].parts.filter(p => p.type === 'resistor').sort((a, b) => ohmsOf(b) - ohmsOf(a))[0], mA = String(dim[0].mA);
        const [is, want] = [ohmsOf(big), 220].map(o => ({en: bands(o).en.join(', '), tr: bands(o).tr.join(', ')}));
        this.add('led-dim', 'hint', both(
          'Only about ' + mA + ' mA flows through the ' + name.en + ', so it is hardly visible. The resistor is ' + ohmText(ohmsOf(big)) + ' (' + is.en + '); 220 Ω is ' + want.en + '.',
          own + ' içinden yalnızca ' + mA.replace('.', ',') + ' mA kadar geçer, ışığı zor görülür. Takılı direnç ' + ohmText(ohmsOf(big), 'tr') + ' (' + is.tr + '); 220 Ω ise ' + want.tr + ' olur.'
        ), {parts: [part, big], holes: []});
      }
    }
  }

  /** How one light is connected: 'ok', 'bare', 'backwards', 'open', 'bright', 'dim' or 'unknown' */
  lamp({part, a, k, volts}) {
    const up = this.follow(this.net(a), true, part), down = this.follow(this.net(k), false, part);
    if ([...up, ...down].some(e => this.clash(e.role))) return {kind: 'unknown'};
    const gives = e => this.isHigh(e.role) || e.role.io.some(x => x.drives), takes = e => this.isLow(e.role) || e.role.io.some(x => x.drives);
    const pairs = up.filter(gives).flatMap(u => down.filter(takes).filter(d => d.net !== u.net).map(d => ({u, d, min: u.min + d.min, r: u.r + d.r})));
    // two I/O pins can light it as well, but a real supply or ground tells more about what was meant
    const sure = p => (this.isHigh(p.u.role) ? 1 : 0) + (this.isLow(p.d.role) ? 1 : 0);
    pairs.sort((x, y) => x.min - y.min || sure(y) - sure(x));
    const best = pairs[0];
    if (!best) {
      const upBack = this.follow(this.net(k), true, part), downBack = this.follow(this.net(a), false, part);
      if (upBack.some(gives) && downBack.some(takes)) return {kind: 'backwards'};
      const anyInputOnly = [...up, ...down].some(e => e.role.io.length && !e.role.io.some(x => x.drives));
      if (anyInputOnly) return {kind: 'unknown'};
      const missing = up.some(gives) ? 'down' : 'up', ends = missing === 'up' ? up : down;
      // a rail without supply is reported once for the rail
      if (this.reachesDeadRail(missing === 'up' ? a : k, missing === 'up', part)) return {kind: 'unknown'};
      return {kind: ends.length > 5 ? 'unknown' : 'open', missing};
    }
    const over = this.volts(best.u.role) - volts - best.u.drop - best.d.drop;
    if (over <= 0.2) return {kind: 'ok'};
    if (best.min < 30) return {kind: 'bare', parts: [...best.u.parts, ...best.d.parts]};
    const mA = (over / best.min) * 1000, parts = [...best.u.parts, ...best.d.parts], varies = best.u.varies || best.d.varies;
    if (mA > 25) return {kind: 'bright', mA: Math.round(mA), volts: over, parts};
    const real = (over / best.r) * 1000;
    if (!varies && real < 0.5 && parts.some(p => p.type === 'resistor')) return {kind: 'dim', mA: Math.round(real * 10) / 10 || 0.1, parts};
    return {kind: 'ok', parts};
  }
  reachesDeadRail(key, up, skip) {
    const seen = new Set(), queue = [this.net(key)];
    for (const net of queue) {
      if (seen.has(net)) continue;
      seen.add(net);
      if (this.deadNets.has(net)) return true;
      for (const e of this.edges) if (e.part !== skip) { if (e.a === net) queue.push(e.b); if (e.b === net) queue.push(e.a); }
    }
    return false;
  }

  // ---------- pins of the board ----------
  boardPins() {
    if (!this.board) return;
    const seen = new Set();
    for (const [net, role] of this.roles) {
      const io = this.boardIo(role), others = this.c.pinsOn(net).filter(p => p.part !== this.board);
      if (!io.length || seen.has(net)) continue;
      seen.add(net);
      const name = this.w.pin(io[0].key), clash = this.clash(role);
      if (io.length > 1) this.add('pins-joined', 'warn', both(
        listText(io.map(x => this.w.leg(x.key).en), 'en').replace(/^p/, 'P') + ' are joined. If the sketch sets one HIGH and the other LOW, they short each other. Give each pin its own column.',
        upperFirst(listText(io.map(x => this.w.leg(x.key).tr()), 'tr'), 'tr') + ' birleşik. Kod birini HIGH, öbürünü LOW yaparsa birbirlerine kısa devre olurlar. Her pine ayrı sütun ver.'
      ), {parts: [this.board], holes: io.map(x => x.key)});
      const five = role.v5 && this.profile.vcc < 5;
      if (!clash && !role.v9 && (this.isHigh(role) || role.low) && (five || !this.excused.has(net))) {
        const to = role.v5 || role.v33 || role.low, side = this.w.leg(to);
        this.add(five ? '5v-on-pin' : 'pin-on-rail', five ? 'error' : 'warn', cap(
          five ? name.en + ' is joined straight with ' + side.en + ' (5 V), but it takes 3.3 V at most. The chip can be destroyed. Take this connection out.'
            : name.en + ' is joined straight with ' + side.en + '. If the sketch sets the pin ' + (role.low ? 'HIGH' : 'LOW') + ', far too much current flows through it. Put a part or a resistor between them.',
          five ? name.tr() + ' doğrudan ' + side.tr('to') + ' (5 V) bağlı, oysa en çok 3,3 V kaldırır. Çip bozulabilir. Bu bağlantıyı çıkar.'
            : name.tr() + ' doğrudan ' + side.tr('to') + ' bağlı. Kod bu pini ' + (role.low ? 'HIGH' : 'LOW') + ' yaparsa içinden çok fazla akım geçer. Araya bir parça ya da direnç koy.'
        ), {parts: [this.board], holes: [io[0].key, to]});
      }
      // 5 V through a button or switch is still 5 V.
      if (this.profile.vcc < 5 && !role.v5 && !clash) {
        const hit = this.contactsFrom(net).find(e => e.role.v5 && !this.clash(e.role));
        if (hit) this.add('5v-on-pin', 'error', cap(
          name.en + ' gets 5 V through the ' + this.w.part(hit.parts[0]).en + ', but it takes 3.3 V at most. Use 3V3 for this ' + (hit.parts[0].type === 'button' ? 'button.' : 'switch.'),
          name.tr() + ', ' + this.w.part(hit.parts[0]).tr() + ' üzerinden 5 V alıyor, oysa en çok 3,3 V kaldırır. ' + (hit.parts[0].type === 'button' ? 'Bu buton' : 'Bu anahtar') + ' için 3V3 kullan.'
        ), {parts: [this.board, ...hit.parts], holes: [io[0].key]});
      }
      const uart = io.find(x => this.profile.uart.has(x.gpio));
      if (uart && others.length) this.add('uart-pin', 'warn', cap(
        this.w.pin(uart.key).en + ' also carries the USB connection. With a part on it, uploading can fail and the Serial Monitor shows garbage. Use another pin' + (this.profile.avr ? ', 2 to 13.' : ', for example D23.'),
        this.w.pin(uart.key).tr() + ' aynı zamanda USB bağlantısını taşır. Üzerinde parça varken kod yükleme başarısız olabilir, Serial Monitor bozuk yazı gösterir. Başka bir pin kullan' + (this.profile.avr ? ': 2–13.' : ', örneğin D23.')
      ), {parts: [this.board, ...others.map(o => o.part)], holes: [uart.key]});
      this.inputOnly(net, io, others);
    }
    this.dividers();
    for (const pot of this.ofType('pot')) this.pot(pot);
  }
  contactsFrom(net) {
    const found = [], seen = new Set([net]), queue = [{net, parts: []}];
    for (const at of queue) for (const e of this.edges) {
      if (!e.contact) continue;
      const next = e.a === at.net ? e.b : e.b === at.net ? e.a : null;
      if (next === null || seen.has(next)) continue;
      seen.add(next);
      const role = this.role(next), item = {net: next, role, parts: [...at.parts, e.part]};
      found.push(item);
      if (!this.isHigh(role) && !this.isLow(role) && !role.io.length) queue.push(item);
    }
    return found;
  }

  inputOnly(net, io, others) {
    const pin = io.find(x => !x.drives);
    if (!pin || io.some(x => x.drives)) return;
    const name = this.w.pin(pin.key), other = this.profile.avr ? both('A0', 'A0') : both('D23 or D25', 'D23 ya da D25');
    // Does something on this line wait for a signal? Follow resistors, too.
    const waits = others.filter(o => (MODULES[o.part.type]?.drive || []).includes(o.pin)).map(o => o.part), reached = new Set([net]);
    for (let grown = true; grown;) {
      grown = false;
      for (const e of this.edges) {
        const next = reached.has(e.a) ? e.b : reached.has(e.b) ? e.a : null;
        if (next === null || reached.has(next)) continue;
        const role = this.role(next);
        if (e.lamp || e.load) { if (!this.poweredElsewhere(e, net)) waits.push(e.part); continue; }
        if (e.part.type !== 'resistor' || this.isHigh(role) || this.isLow(role) || role.io.length) continue;
        reached.add(next);
        grown = true;
        waits.push(...this.c.pinsOn(next).filter(o => o.part.type === 'npn' && o.pin === 'B').map(o => o.part));
      }
    }
    if (waits.length) this.add('input-only', 'error', cap(
      name.en + ' is an input only: it can measure, but it cannot switch the ' + this.w.part(waits[0]).en + '. Use an output pin such as ' + other.en + '.',
      name.tr() + ' yalnızca giriştir: ölçebilir ama ' + this.w.part(waits[0]).tr('obj') + ' süremez. ' + other.tr + ' gibi bir çıkış pini kullan.'
    ), {parts: [this.board, ...waits], holes: [pin.key]});
    else if (!this.profile.avr) {
      // A button to GND relies on the pull-up inside the chip; these four pins have none.
      const button = this.contactsFrom(net).find(e => this.isLow(e.role)), pulled = this.follow(net, true, null).length > 1 || this.edges.some(e => e.part.type === 'resistor' && (e.a === net || e.b === net));
      if (button && !pulled) this.add('no-pullup', 'warn', cap(
        name.en + ' has no pull-up resistor inside (one that holds the pin at 3V3), so it floats while the ' + this.w.part(button.parts[0]).en + ' is open and reads random values. Add 10 kΩ from the pin to 3V3, or use a pin such as D23.',
        name.tr('of') + ' içinde pull-up direnci (pini 3V3’e çeken direnç) yoktur; ' + this.w.part(button.parts[0]).tr() + ' açıkken boşta kalır ve rastgele değer okur. Pinden 3V3’e 10 kΩ koy ya da D23 gibi bir pin kullan.'
      ), {parts: [this.board, button.parts[0]], holes: [pin.key]});
    }
  }
  /** Can the light or load get its current without the net in question? */
  poweredElsewhere(edge, net) {
    const from = edge.a === net ? null : this.follow(edge.a, true, edge.part), to = edge.b === net ? null : this.follow(edge.b, false, edge.part);
    return !!from && !!to && from.some(e => this.isHigh(e.role) || e.role.io.some(x => x.drives)) && to.some(e => this.isLow(e.role) || e.role.io.some(x => x.drives));
  }

  /** A photoresistor or thermistor alone changes its resistance, not a voltage. */
  dividers() {
    for (const part of this.ofType('photores', 'thermistor')) {
      if (!this.isConnected(part)) continue;
      for (const pin of ['1', '2']) {
        const key = this.key(part, pin), net = this.net(key), io = this.boardIo(this.role(net)), other = this.roleOf(this.key(part, pin === '1' ? '2' : '1'));
        if (!io.length || !(this.isHigh(other) || this.isLow(other))) continue;
        this.analogPin(key, [part]);
        if (this.edges.some(e => e.part !== part && (e.a === net || e.b === net) && (e.r || e.varies))) continue;
        const name = this.w.part(part), at = this.w.pin(io[0].key), to = this.isHigh(other) ? 'GND' : this.profile.avr ? '5V' : '3V3';
        this.add('no-divider', 'error', both(
          'The ' + name.en + ' changes its resistance, but ' + at.en + ' measures voltage. Add a 10 kΩ resistor from this pin to ' + to + ': the two then share the voltage, and the pin can read it.',
          upperFirst(name.tr('of'), 'tr') + ' direnci değişir, oysa ' + at.tr() + ' gerilim ölçer. Bu pinden ' + withSuffix(to, 'to') + ' 10 kΩ’luk bir direnç ekle: ikisi gerilimi paylaşır, pin de bunu okur.'
        ), {parts: [part], holes: [key, io[0].key]});
      }
    }
  }

  pot(part) {
    const sig = this.key(part, 'SIG'), ends = ['GND', 'VCC'].map(p => this.key(part, p)), io = this.boardIo(this.roleOf(sig));
    if (!io.length) return;
    this.analogPin(sig, [part]);
    const roles = ends.map(k => this.roleOf(k)), bad = roles.findIndex(r => !this.isHigh(r) && !this.isLow(r) && !r.io.length);
    if (bad >= 0 && !this.deadNets.has(this.net(ends[bad]))) {
      const leg = this.w.leg(ends[bad]), other = roles[1 - bad], to = this.isHigh(other) ? this.ground() : this.supply();
      this.add('pot-open', 'warn', both(
        'The outer ' + leg.en + ' of the potentiometer reaches neither plus nor GND, so the voltage at the middle leg does not follow the knob. One outer leg goes to plus, the other to GND: join this one with ' + to.en + '.',
        'Potansiyometrenin ' + leg.tr() + ' ne artıya ne GND’ye ulaşıyor; ortadaki bacağın gerilimi düğmeyi izlemez. Dıştaki bacaklardan biri artıya, öbürü GND’ye gider: bunu ' + to.tr + ' bağla.'
      ), {parts: [part], holes: [ends[bad]]});
    }
    if (this.isHigh(roles[0]) && this.isHigh(roles[1]) || this.isLow(roles[0]) && this.isLow(roles[1])) this.add('pot-open', 'warn', both(
      'Both outer legs of the potentiometer are on the same side, so turning the knob changes nothing. One goes to plus, the other to GND.',
      'Potansiyometrenin dıştaki iki bacağı da aynı tarafta; düğmeyi çevirmek bir şey değiştirmez. Biri artıya, öbürü GND’ye gider.'
    ), {parts: [part], holes: ends});
    if (this.profile.vcc < 5 && roles.some(r => r.v5 && !this.clash(r))) this.add('5v-signal', 'error', both(
      'The potentiometer is on 5 V, so ' + this.w.pin(io[0].key).en + ' can get up to 5 V. It takes 3.3 V at most. Join the outer leg with 3V3 instead.',
      'Potansiyometre 5 V’ta, bu yüzden ' + this.w.pin(io[0].key).tr() + ' 5 V’a kadar alabilir. En çok 3,3 V kaldırır. Dıştaki bacağı 3V3’e bağla.'
    ), {parts: [part, this.board], holes: [sig, io[0].key]});
  }

  // ---------- motors, transistors, chips ----------
  loads() {
    for (const motor of this.ofType('motor')) {
      for (const pin of ['+', '-']) {
        const key = this.key(motor, pin), direct = this.roleOf(key).io.find(x => !x.chip) || this.contactsFrom(this.net(key)).flatMap(e => e.role.io).find(x => !x.chip);
        if (!direct || this.isHigh(this.roleOf(key)) || this.isLow(this.roleOf(key))) continue;
        const at = this.w.pin(direct.key);
        this.add('load-on-pin', 'error', both(
          'The motor hangs directly on ' + at.en + '. It draws several hundred mA when it starts, a pin gives ' + this.profile.maxPinMa + ' mA at most and can be destroyed. Switch it with a transistor or the L293D.',
          'Motor doğrudan ' + at.tr('to') + ' bağlı. Kalkışta birkaç yüz mA çeker; bir pin en çok ' + this.profile.maxPinMa + ' mA verir ve bozulabilir. Motoru transistörle ya da L293D ile sür.'
        ), {parts: [motor, this.board], holes: [key, direct.key]});
        break;
      }
    }
  }

  transistors() {
    for (const part of this.ofType('npn')) {
      if (!this.isConnected(part)) continue;
      const [e, b, c] = ['E', 'B', 'C'].map(p => this.key(part, p)), base = this.roleOf(b), where = {parts: [part], holes: [b]};
      if ((base.io.length || this.isHigh(base)) && !this.isLow(base)) this.add('npn-no-base-resistor', 'error', both(
        'The base (B) of the transistor is joined straight with ' + this.w.pin((base.io[0] || {}).key || base.v5 || base.v33 || base.v9).en + '. Nothing limits the current into it, and pin and transistor can be damaged. Put a 1 kΩ resistor in between.',
        'Transistörün beyz bacağı (B) doğrudan ' + this.w.pin((base.io[0] || {}).key || base.v5 || base.v33 || base.v9).tr('to') + ' bağlı. İçine giren akımı sınırlayan bir şey yok; pin de transistör de zarar görebilir. Araya 1 kΩ’luk direnç koy.'
      ), where);
      if (this.isLow(this.roleOf(c)) && !this.isLow(this.roleOf(e)) && this.attached(e)) this.add('npn-backwards', 'error', both(
        'The transistor is turned round: its collector (C) is on GND. The emitter (E) goes to GND and the collector to the motor or lamp. Turn it by half a turn.',
        'Transistör ters duruyor: kolektör bacağı (C) GND’de. Emiter (E) GND’ye, kolektör motora ya da lambaya gider. Yarım tur çevir.'
      ), {parts: [part], holes: [e, c]});
      // The coil of a motor pushes a high voltage into the transistor when it is switched off.
      const nets = [this.net(c), this.net(e)], motor = this.ofType('motor').find(m => ['+', '-'].some(p => nets.includes(this.net(this.key(m, p))) && !this.isLow(this.roleOf(this.key(m, p)))));
      if (!motor) continue;
      const [plus, minus] = ['+', '-'].map(p => this.net(this.key(motor, p))), high = this.isHigh(this.role(plus)) ? plus : this.isHigh(this.role(minus)) ? minus : null;
      const across = this.ofType('diode').find(d => { const n = [this.net(this.key(d, 'A')), this.net(this.key(d, 'K'))]; return n.includes(plus) && n.includes(minus) && plus !== minus; });
      if (!across) this.add('motor-no-diode', 'warn', both(
        'No diode protects the transistor. When the motor is switched off, its coil makes a voltage of many times the supply. Put a diode across the motor, stripe to plus.',
        'Transistörü koruyan diyot yok. Motor kapanınca bobini, beslemenin kat kat üstünde bir gerilim üretir. Motorun iki ucu arasına bir diyot koy; çizgisi artıya baksın.'
      ), {parts: [part, motor], holes: []});
      else if (high && this.net(this.key(across, 'A')) === high) this.add('diode-backwards', 'error', both(
        'The diode across the motor is the wrong way round. It conducts all the time and shorts the supply when the transistor switches on. Turn it: the stripe points to plus.',
        'Motorun uçlarındaki diyot ters. Transistör açılınca akımı kendi üstünden geçirir ve beslemeyi kısa devre eder. Ters çevir: çizgisi artıya baksın.'
      ), {parts: [across, motor], holes: []});
    }
  }

  chips() {
    for (const part of this.ofType('shift595')) {
      if (!this.isConnected(part)) continue;
      for (const [pin, level] of Object.entries(TIED.shift595)) {
        const key = this.key(part, pin), role = this.roleOf(key), good = level === 'low' ? this.isLow(role) : this.isHigh(role);
        if (good || role.io.length || this.deadNets.has(this.net(key))) continue;
        const wrong = level === 'low' ? this.isHigh(role) : this.isLow(role), to = level === 'low' ? this.ground() : this.supply(), leg = this.w.leg(key);
        this.add('chip-pin', wrong ? 'error' : 'warn', pin === 'OE' ? both(
          'The ' + leg.en + ' of the 74HC595 ' + (wrong ? 'is on plus, which switches all outputs off' : 'is open, so the outputs may switch off at random') + '. Join it with ' + to.en + '.',
          '74HC595’in ' + leg.tr() + ' ' + (wrong ? 'artıda; bu, bütün çıkışları kapatır' : 'boşta; çıkışlar rastgele kapanabilir') + '. Onu ' + to.tr + ' bağla.'
        ) : both(
          'The ' + leg.en + ' of the 74HC595 ' + (wrong ? 'is on GND, which keeps the chip cleared' : 'is open, so the chip may clear itself at random') + '. Join it with ' + to.en + '.',
          '74HC595’in ' + leg.tr() + ' ' + (wrong ? 'GND’de; bu, çipi hep sıfırda tutar' : 'boşta; çip rastgele sıfırlanabilir') + '. Onu ' + to.tr + ' bağla.'
        ), {parts: [part], holes: [key]});
      }
    }
    for (const part of this.ofType('l293d')) {
      for (const [enable, outputs] of Object.entries(HALVES_L293D)) {
        const used = outputs.filter(o => this.attached(this.key(part, o))), key = this.key(part, enable), role = this.roleOf(key), leg = this.w.leg(key);
        if (!used.length || this.isHigh(role) || role.io.length || this.deadNets.has(this.net(key))) continue;
        this.add('chip-pin', 'warn', both(
          'The ' + leg.en + ' of the L293D switches ' + listText(used, 'en') + ' on, but it is ' + (this.isLow(role) ? 'on GND' : 'open') + '. Join it with 5V, or with a ' + (this.profile?.avr ? 'pin marked ~ (PWM, fast switching)' : 'PWM pin (fast switching)') + ' to set the speed.',
          'L293D’nin ' + leg.tr() + ' ' + listText(used, 'tr') + (used.length > 1 ? ' çıkışlarını' : ' çıkışını') + ' açar ama ' + (this.isLow(role) ? 'GND’de' : 'boşta') + '. Onu 5V’a ya da hızı ayarlamak için ' + (this.profile?.avr ? '~ işaretli bir pine (PWM, hızlı açıp kapama)' : 'bir PWM pinine (hızlı açıp kapama)') + ' bağla.'
        ), {parts: [part], holes: [key]});
      }
      const out = CHIP_OUTPUTS.l293d.some(o => this.attached(this.key(part, o))), vcc2 = this.key(part, 'VCC2'), role = this.roleOf(vcc2);
      if (out && !this.isHigh(role) && !this.deadNets.has(this.net(vcc2))) {
        const pin = role.io.find(x => !x.chip);
        this.add(pin ? 'load-on-pin' : 'chip-pin', 'error', both(
          'VCC2 (leg 8) of the L293D feeds the motor, but ' + (pin ? 'it hangs on ' + this.w.pin(pin.key).en + ', which gives far too little current.' : 'it gets no supply.') + ' Join it with the + of the battery or with 5V.',
          'L293D’nin VCC2 bacağı (8) motoru besler ama ' + (pin ? this.w.pin(pin.key).tr('to') + ' bağlı; o pin bu akımı veremez.' : 'besleme almıyor.') + ' Onu pilin + ucuna ya da 5V’a bağla.'
        ), {parts: [part], holes: [vcc2]});
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------
// Comparing with a target
// ------------------------------------------------------------------------------------------------
/**
 * Finds out which part of the diagram plays the role of which part of the target, although it may sit elsewhere, be turned
 * round or have been swapped with a twin. Everything after that talks about the same thing on both sides.
 */
class Match {
  constructor(diagram, target, placed = null) {
    this.d = diagram instanceof Circuit ? diagram : new Circuit(diagram);
    this.t = new Circuit(placed ? restrict(target, placed) : target);
    this.full = placed ? new Circuit(target) : this.t;
    this.pairs = new Map();          // target id → {part, turn, wrongValue}
    this.pair();
  }

  pair() {
    const mine = this.d.diagram.parts.filter(p => !isBase(p)), theirs = this.full.diagram.parts.filter(p => !isBase(p)), taken = new Set();
    const set = (t, part, wrongValue = false) => { this.pairs.set(t.id, {part, turn: {}, wrongValue}); taken.add(part.id); };
    const free = test => mine.find(p => !taken.has(p.id) && test(p));
    const passes = [(t, p) => p.id === t.id && kindOf(p) === kindOf(t), (t, p) => kindOf(p) === kindOf(t), (t, p) => p.id === t.id && p.type === t.type, (t, p) => p.type === t.type];
    passes.forEach((same, i) => {
      for (const t of theirs) {
        if (this.pairs.has(t.id)) continue;
        // a part of another value only takes the place if it is really used in the circuit
        const part = free(p => same(t, p) && (i < 2 || p.id === t.id || pinsOf(p).some(([pin]) => this.d.others(p.id + ':' + pin).length)));
        if (part) set(t, part, i >= 2);
      }
    });
    // Twins (two 220 Ω resistors) may have changed places, and parts without polarity may be turned round.
    // Try such changes and keep what brings more neighbours together, but only where a neighbour is missing.
    this.prepareScore();
    let score = this.score();
    if (theirs.every(t => this.content(t.id))) return;
    const better = change => { const undo = change(), now = this.score(); if (now > score) { score = now; return true; } undo(); return false; };
    for (let round = 0, again = true; again && round < 4; round++) {
      again = false;
      for (const t of theirs) {
        const own = this.pairs.get(t.id);
        if (own && !this.content(t.id)) for (const turn of symmetriesOf(t)) again = better(() => { const old = own.turn; own.turn = turn; return () => { own.turn = old; }; }) || again;
        for (const u of theirs) {
          if (u.id <= t.id || kindOf(u) !== kindOf(t) || (!this.pairs.get(t.id) && !this.pairs.get(u.id)) || this.content(t.id) || this.content(u.id)) continue;
          for (const turn of symmetriesOf(t)) again = better(() => {
            const a = this.pairs.get(t.id), b = this.pairs.get(u.id);
            this.assign(t.id, b && {...b, turn}); this.assign(u.id, a && {...a});
            return () => { this.assign(t.id, a); this.assign(u.id, b); };
          }) || again;
        }
      }
    }
  }
  assign(id, pair) { if (pair) this.pairs.set(id, pair); else this.pairs.delete(id); }

  /** The same pairing, looking at another state of the diagram. */
  on(diagram) {
    const match = Object.create(Match.prototype), d = diagram instanceof Circuit ? diagram : new Circuit(diagram);
    diagram = d.diagram;
    const there = new Set(diagram.parts.map(p => p.id)), pairs = new Map([...this.pairs].filter(([, pair]) => there.has(pair.part.id)));
    return Object.assign(match, this, {d, pairs});
  }

  /** Where a pin of the target is in the diagram. */
  toMine(key) {
    const [id, pin] = splitKey(key), pair = this.pairs.get(id);
    return pair ? pair.part.id + ':' + (pair.turn[pin] || pin) : null;
  }
  toTheirs(key) {
    const [id, pin] = splitKey(key);
    for (const [tid, pair] of this.pairs) if (pair.part.id === id) return tid + ':' + (Object.keys(pair.turn).find(p => pair.turn[p] === pin) || pin);
    return null;
  }

  /** Who is together in the target, as lists of [part, pin]: in one hole group, and on one net. */
  prepareScore() {
    const lists = groups => [...groups.values()].map(items => items.filter(o => o.part).map(o => [o.part.id, o.pin]));
    this.spotGroups = lists(this.full.occupants).filter(g => g.length > 1);
    this.netGroups = lists(this.full.pins);
    this.groupsOf = new Map();
    for (const group of [...this.spotGroups, ...this.netGroups.filter(g => g.length > 1)]) for (const [id] of group) this.groupsOf.set(id, [...(this.groupsOf.get(id) || []), group]);
    this.myNets = new Map(this.d.diagram.parts.filter(p => !isBase(p)).map(p => [p.id, Object.fromEntries(pinsOf(p).map(([pin]) => [pin, this.d.net(p.id + ':' + pin)]))]));
  }
  /** The net of the diagram on which a pin of the target is, or undefined while its part has no partner. */
  netFor(id, pin) { const pair = this.pairs.get(id); return pair && this.myNets.get(pair.part.id)[pair.turn[pin] || pin]; }
  /** Does the partner of this part meet everybody the target wants it to meet? */
  content(id) {
    return this.pairs.has(id) && (this.groupsOf.get(id) || []).every(group => { const net = this.netFor(...group[0]); return net !== undefined && group.every(([other, pin]) => this.netFor(other, pin) === net); });
  }
  /** How well the pairing explains the diagram: neighbours that are joined on both sides, minus wrong company. */
  score() {
    let score = 0;
    const company = new Map();
    const together = group => {
      const nets = new Map();
      for (const [id, pin] of group) { const net = this.netFor(id, pin); if (net !== undefined) nets.set(net, (nets.get(net) || 0) + 1); }
      if (nets.size) score += Math.max(...nets.values()) - 1;
      return nets;
    };
    this.spotGroups.forEach(together);
    for (const group of this.netGroups) for (const net of together(group).keys()) company.set(net, (company.get(net) || 0) + 1);
    for (const count of company.values()) score -= count - 1;
    return score;
  }

  /**
   * Where a spot of the target is in the diagram `d`: {net, key} or null while nothing there tells.
   * `skip` is a target part that does not count (the one that is being judged).
   */
  locate(spot, d = this.d, skip = null, depth = 0) {
    const items = this.full.occupants.get(spot) || [], legs = items.filter(o => o.part && o.part.id !== skip && this.pairs.has(o.part.id)).map(o => this.toMine(o.key)).filter(k => d.holes.has(k));
    if (legs.length) {
      const byNet = new Map();
      for (const k of legs) byNet.set(d.net(k), [...(byNet.get(d.net(k)) || []), k]);
      const [net, keys] = [...byNet].sort((a, b) => b[1].length - a[1].length)[0];
      return {net, key: keys[0]};
    }
    if (depth) return null;
    // No leg there yet (a rail, or a column that waits for its part): see where the wires of the diagram end.
    const ends = items.filter(o => o.wire), around = ends.map(o => this.locate(this.full.spot(o.wire[o.end === 'a' ? 'b' : 'a']), d, skip, 1)).filter(Boolean);
    const empty = s => { const list = d.occupants.get(s) || []; return list.some(o => o.wire) && !list.some(o => o.part); };
    if (spot.includes('#') && empty(spot)) { const key = d.occupants.get(spot)[0].key; return {net: d.net(key), key}; }
    const nets = around.map(a => a.net), joint = around.find(a => nets.filter(n => n === a.net).length > 1);
    if (joint) return joint;
    const other = [...d.occupants.keys()].filter(s => s.includes('#') && s !== spot && sameSort(s, spot) && empty(s)).map(s => ({s, key: d.occupants.get(s)[0].key}))
      .filter(({s, key}) => nets.includes(d.net(key)) && (!this.full.occupants.has(s) || this.netOfSpot(s) === this.netOfSpot(spot)));
    return other.length ? {net: d.net(other[0].key), key: other[0].key} : null;
  }
  netOfSpot(spot) { const o = this.full.occupants.get(spot)[0]; return this.full.net(o.key); }

  /** Legs already on a net of the diagram that the target keeps apart from `key`. */
  strangers(d, net, targetNet, skip) {
    return d.pinsOn(net).filter(p => p.part.id !== skip).filter(p => { const t = this.toTheirs(p.key); return !t || this.full.net(t) !== targetNet; });
  }
}

const sameSort = (a, b) => { const kind = s => { const m = s.match(/#([tb][pn])$/); return m ? m[1][1] : 'column'; }; return kind(a) === kind(b); };

/** The part of a target that should be there by now: breadboards and boards stay if something listed stands on them. */
function restrict(target, placed) {
  const ids = new Set(placed), parts = target.parts.filter(p => ids.has(p.id) || isBase(p));
  return {parts, wires: (target.wires || []).filter((w, i) => ids.has(w.id ?? i) && [w.a, w.b].every(k => parts.some(p => p.id === splitKey(k)[0])))};
}

const yes = {ok: true, reason: null}, no = (en, tr, more = {}) => ({ok: false, reason: cap(en, tr), ...more});
const amount = n => both(['', 'one column', 'two columns', 'three columns'][n] || n + ' columns', ['', 'Bir', 'İki', 'Üç'][n] || String(n));

/** Does a part of the diagram stand exactly where the target draws it? */
function atHome(match, id) {
  const pair = match.pairs.get(id), part = findPart(match.full.diagram, id);
  if (!pair) return false;
  return symmetriesOf(part).some(turn => pinsOf(part).every(([pin]) => {
    const hole = match.full.holes.get(id + ':' + pin), mine = match.d.holes.get(pair.part.id + ':' + (turn[pin] || pin));
    return !hole || (mine && stripKey(mine, match.d.diagram) === match.full.spot(id + ':' + pin));
  }));
}
/** If something at one of these spots of the target is out of place, everything around it seems wrong as well. */
function troublemaker(match, spots, not) {
  const ids = new Set(spots.flatMap(s => match.full.occupants.get(s) || []).filter(o => o.part && o.part.id !== not).map(o => o.part.id));
  return [...ids].find(id => match.pairs.has(id) && !atHome(match, id) && !strictPart(match, id).ok) ?? null;
}

/** Two parts that miss each other: the one that left the place in the drawing is wrong, not the other one. */
function judgePart(match, id) {
  const result = strictPart(match, id);
  if (result.ok || result.missing || result.value || !atHome(match, id)) return result;
  if (result.byWire) return yes;     // its wire ends in the wrong hole, and connectionOk() says so
  return troublemaker(match, pinsOf(findPart(match.full.diagram, id)).map(([pin]) => match.full.spot(id + ':' + pin)), id) === null ? result : yes;
}

function strictPart(match, id) {
  const target = match.full.diagram, part = findPart(target, id);
  if (!part) throw new Error('No part "' + id + '" in the target diagram');
  if (isBase(part)) return match.d.diagram.parts.some(isBase) ? yes : no('the breadboard is not on the bench yet.', 'Breadboard henüz masada değil.', {missing: true});
  const pair = match.pairs.get(id), wanted = partName(part, null);
  if (!pair) return no('the ' + wanted.en + ' is not on the bench yet.', wanted.tr() + ' henüz masada değil.', {missing: true});
  if (pair.wrongValue) return wrongValue(pair.part, part);
  const spots = pinsOf(part).map(([pin]) => ({pin, key: id + ':' + pin, hole: match.full.holes.get(id + ':' + pin)})).filter(s => s.hole);
  if (!spots.length) return yes;     // lies on the mat: only its wires matter
  const d = match.d.without({part: pair.part.id}), all = turn => spots.map(s => judgeLeg(match, d, part, pair.part, s, turn)).filter(Boolean);
  let worst = null;
  for (const turn of [pair.turn, ...symmetriesOf(part)]) {
    const wrong = all(turn);
    if (!wrong.length) { pair.turn = turn; return yes; }
    if (!worst || wrong.length < worst.length) worst = wrong;
  }
  return {...explainPart(match, part, pair.part, spots, worst, all), byWire: worst.every(w => w.there && !match.d.holes.has(w.there.key))};
}

function wrongValue(mine, wanted) {
  const have = partName(mine, null), want = partName(wanted, null);
  const code = part => (part.type === 'resistor' ? {en: ' (' + bands(part.attrs?.ohms ?? 220).en.join(', ') + ')', tr: ' (' + bands(part.attrs?.ohms ?? 220).tr.join(', ') + ')'} : both('', ''));
  if (have.en === want.en) return no('this is another kind of ' + have.en + ' than the one the circuit needs.', 'Bu ' + have.tr() + ' devrenin istediği türden değil.', {value: true});
  return no(
    'this is the ' + have.en + code(mine).en + '. The circuit needs the ' + want.en + code(wanted).en + '.',
    'Bu ' + have.tr() + code(mine).tr + '. Devrenin istediği ' + want.tr() + code(wanted).tr + '.', {value: true}
  );
}

/** One leg: null if it is fine, otherwise {kind, …} */
function judgeLeg(match, d, part, mine, {pin, key, hole}, turn) {
  const myKey = mine.id + ':' + (turn[pin] || pin), myHole = match.d.holes.get(myKey), spot = match.full.spot(key), base = {pin, key, hole, myKey, myHole};
  if (!myHole) return match.d.others(myKey).some(o => o.wire) && sameNetByWire(match, d, spot, myKey, part.id) ? null : {...base, kind: 'air'};
  const there = match.locate(spot, d, part.id), net = d.net(myHole);
  // Compared with the part in place: the joined legs of a button may be the only link between the two.
  if (there) return match.d.net(there.key) === match.d.net(myHole) ? null : {...base, kind: 'apart', there};
  const mySpot = stripKey(myHole, match.d.diagram);
  if (!sameSort(mySpot, spot)) return {...base, kind: 'sort'};
  const wrong = match.strangers(d, net, match.full.net(key), mine.id);
  return wrong.length ? {...base, kind: 'taken', by: wrong[0]} : null;
}
function sameNetByWire(match, d, spot, myKey, skip) {
  const there = match.locate(spot, d, skip);
  return !there || match.d.net(myKey) === match.d.net(there.key);
}

function explainPart(match, part, mine, spots, wrong, all) {
  const words = new Words(match.d), name = words.part(mine), first = wrong[0], at = k => parseHole(k, match.d.diagram), hole = first.myHole && at(first.myHole);
  // The legs of a resistor look alike: "one leg", because naming its hole twice in a sentence is confusing.
  const alike = SYMMETRY[part.type] && part.type !== 'slideswitch', leg = alike ? both('one leg', kind => inflect('bir bacağı', kind, true)) : words.leg(first.myKey);
  const the = alike ? leg.en : 'the ' + leg.en, own = name.tr('of') + ' ' + leg.tr();
  if (first.kind === 'air' && spots.every(s => !match.d.holes.get(mine.id + ':' + s.pin))) return no(
    'the ' + name.en + ' is not in its place yet. Its legs belong in ' + listText(spots.map(s => holeName(s.hole, match.full.diagram).en), 'en') + '.',
    name.tr() + ' henüz yerinde değil. Bacaklarının yeri: ' + listText(spots.map(s => holeName(s.hole, match.full.diagram).tr()), 'tr') + '.', {missing: true}
  );
  if (first.kind === 'air') return no(
    'one leg of the ' + name.en + ' is not in a hole. The legs belong in ' + listText(spots.map(s => holeName(s.hole, match.full.diagram).en), 'en') + '.',
    name.tr('of') + ' bir bacağı deliğe girmiyor. Bacakların yeri: ' + listText(spots.map(s => holeName(s.hole, match.full.diagram).tr()), 'tr') + '.'
  );
  // Would it fit the other way round? Then say only that.
  const names = pinsOf(part).map(p => p[0]), reversed = Object.fromEntries(names.map((n, i) => [n, names[names.length - 1 - i]]));
  if (names.length < 5 && !all(reversed).length) {
    const goal = targetSpot(match, first), who = first.there && neighbour(match, first, mine.id);
    return no(
      'the ' + name.en + ' is the wrong way round: the ' + leg.en + ' belongs in ' + goal.en + (who ? ', together with ' + who.en : '') + '. Turn it round.',
      name.tr() + ' ters duruyor: ' + leg.tr('of') + ' yeri ' + goal.tr() + (who ? ', ' + who.tr() + ' ile aynı yer' : '') + '. Ters çevir.'
    );
  }
  if (first.kind === 'sort') {
    const goal = stripName(first.hole, match.full.diagram);
    return no(the + ' of the ' + name.en + ' is in ' + words.spot(first.myKey).en + ', it belongs in ' + goal.en + '.', own + ' ' + words.spot(first.myKey).tr('at') + ', oysa yeri ' + goal.tr() + '.');
  }
  if (first.kind === 'taken') {
    const who = words.thing(first.by), goal = match.full.diagram && holeName(first.hole, match.full.diagram), free = !match.d.occupants.get(match.full.spot(first.key))?.length;
    return no(
      the + ' of the ' + name.en + ' is in ' + words.spot(first.myKey).en + ', which is already joined with ' + who.en + '. These two must stay apart' + (free ? ': use ' + goal.en + '.' : '.'),
      own + ' ' + words.spot(first.myKey).tr('at') + '; orası ' + who.tr() + ' ile bağlı. Bu ikisi ayrı kalmalı' + (free ? ': ' + goal.tr('obj') + ' kullan.' : '.')
    );
  }
  // 'apart': it should share a column with something that is already there
  const who = neighbour(match, first, mine.id), goalKey = match.d.holes.get(first.there.key) || first.there.key, goal = at(goalKey);
  const shifts = spots.map(s => { const a = match.d.holes.get(mine.id + ':' + s.pin), x = a && at(a), y = parseHole(s.hole, match.full.diagram); return x && !x.rail && !y.rail ? x.col - y.col : null; });
  const target = parseHole(first.hole, match.full.diagram), sameColumns = goal && !goal.rail && goal.col === target.col;
  if (goal && !goal.rail && !hole.rail && hole.col === goal.col) return no(
    the + ' of the ' + name.en + ' is on the wrong side of the middle gap: rows a–e and f–j are not joined. Move it into ' + stripName(goalKey, match.d.diagram).en + ', to ' + who.en + '.',
    own + ' ortadaki boşluğun yanlış yanında: a–e ile f–j sıraları birbirine bağlı değildir. Onu ' + stripName(goalKey, match.d.diagram).tr('to') + ', ' + who.tr('of') + ' yanına al.'
  );
  const step = shifts[0], shifted = sameColumns && step && shifts.every(s => s === step), n = amount(Math.abs(step || 0));
  const spotNow = words.spot(first.myKey), columnOnly = key => { const h = at(key); return h && !h.rail ? both('column ' + h.col, h.col + '. ') : null; };
  const nowColumn = columnOnly(first.myHole), goalColumn = columnOnly(goalKey), goalName = goal ? stripName(goalKey, match.d.diagram) : words.pin(goalKey);
  const lead = shifted ? both('you are ' + n.en + ' too far ' + (step > 0 ? 'right' : 'left') + ': ', n.tr + ' sütun fazla ' + (step > 0 ? 'sağdasın: ' : 'soldasın: ')) : both('', '');
  return no(
    lead.en + the + (shifted ? '' : ' of the ' + name.en) + ' is in ' + (nowColumn?.en || spotNow.en) + ', it has to share ' + (goalColumn?.en || goalName.en) + ' with ' + who.en + '.',
    lead.tr + (shifted ? leg.tr() : own) + ' ' + (nowColumn ? nowColumn.tr + 'sütunda' : spotNow.tr('at')) + ', oysa ' + who.tr() + ' ile aynı yerde, ' + (goalColumn ? goalColumn.tr + 'sütunda' : goalName.tr('at')) + ' olmalı.'
  );
}
/** The thing the leg should meet: a part if there is one, otherwise the wire that ends there. */
function neighbour(match, fault, not) {
  const words = new Words(match.d), here = match.d.occupants.get(match.d.spot(fault.there.key)) || [];
  return words.thing(here.find(o => o.part && o.part.id !== not) || here.find(o => o.wire) || {part: findPart(match.d.diagram, splitKey(fault.there.key)[0])});
}
function targetSpot(match, fault) {
  if (!fault.there) return stripName(fault.hole, match.full.diagram);
  const key = match.d.holes.get(fault.there.key) || fault.there.key;
  return parseHole(key, match.d.diagram) ? stripName(key, match.d.diagram) : pinName(key, match.d.diagram);
}

const wireIndex = (diagram, id) => diagram.wires.findIndex((w, i) => (w.id ?? i) === id);

function judgeWire(match, id) {
  const target = match.full.diagram, wire = target.wires[wireIndex(target, id)], result = strictWire(match, id), key = (c, k) => c.spot(k);
  if (result.ok) return result;
  // The wire is where the drawing has it, but the part it should meet is not: then the part has to move.
  const spots = [wire.a, wire.b].map(k => key(match.full, k)), home = match.d.diagram.wires.some(w => [w.a, w.b].map(k => key(match.d, k)).sort().join() === [...spots].sort().join());
  return home && troublemaker(match, spots) !== null ? yes : result;
}

function strictWire(match, id) {
  const target = match.full.diagram, index = wireIndex(target, id), wire = target.wires[index], spots = [wire.a, wire.b].map(k => match.full.spot(k)), at = spots.map(s => match.locate(s));
  if (at[0] && at[1] && at[0].net === at[1].net) return yes;
  const words = new Words(match.d), used = userWire(match, wire, spots, at);
  // Where the wire should go on this bench: next to the legs that are already there, even if they moved.
  const goal = [0, 1].map(i => {
    const key = [wire.a, wire.b][i], there = at[i], moved = there && match.d.holes.get(there.key);
    if (!moved || stripKey(moved, match.d.diagram) === spots[i]) return parseHole(key, target) || !there ? pinName(key, target) : words.pin(match.toMine(key) || there.key);
    return stripName(moved, match.d.diagram);
  });
  if (!used) return no(
    'a wire is missing: from ' + goal[0].en + ' to ' + goal[1].en + '.',
    'Bir kablo eksik: ' + goal[0].tr('from') + ' ' + goal[1].tr('to') + '.', {missing: true}
  );
  const {index: mine, right} = used, w = match.d.diagram.wires[mine], ends = [w.a, w.b];
  if (right) {
    const [myEnd, goalEnd] = right, now = words.spot(ends[1 - myEnd]), to = goal[1 - goalEnd], there = at[1 - goalEnd];
    const who = there && match.d.holes.get(there.key) ? words.pin(there.key) : null;
    return no(
      'the wire from ' + words.pin(ends[myEnd]).en + ' ends in ' + now.en + '. It has to go to ' + to.en + (who ? ', to ' + who.en : '') + '.',
      words.pin(ends[myEnd]).tr('from') + ' gelen kablo ' + now.tr('at') + ' bitiyor. Gitmesi gereken yer ' + to.tr() + (who ? ', ' + who.tr('of') + ' yanı' : '') + '.', {wire: mine}
    );
  }
  return no(
    'this wire goes from ' + words.pin(ends[0]).en + ' to ' + words.pin(ends[1]).en + '. It belongs between ' + goal[0].en + ' and ' + goal[1].en + '.',
    'Bu kablo ' + words.pin(ends[0]).tr('from') + ' ' + words.pin(ends[1]).tr('to') + ' gidiyor. Yeri ' + goal[0].tr() + ' ile ' + goal[1].tr() + ' arası.', {wire: mine}
  );
}

/** The connections of the target that exist: for each one the two keys of the diagram that it joins. */
function doneJobs(match) {
  return match.full.diagram.wires.map(w => [w.a, w.b].map(k => match.locate(match.full.spot(k)))).filter(([a, b]) => a && b && a.net === b.net).map(ends => ends.map(e => e.key));
}
/** Would one of these connections break without this wire? Then it is where it belongs. */
function worksFor(match, index, jobs) {
  const without = match.d.without({wire: index});
  return jobs.some(([a, b]) => without.net(a) !== without.net(b));
}

/** The wire of the diagram that was probably meant to be this one: {index, right:[its good end, the matching end of the target]|null} */
function userWire(match, wire, spots, at) {
  const wires = match.d.diagram.wires, options = [], jobs = doneJobs(match), own = match.d.bare();
  wires.forEach((w, index) => {
    if (worksFor(match, index, jobs)) return;
    const d = match.d.without({wire: index}), ends = [w.a, w.b];
    // A wire that joins two things the target joins as well is doing another job.
    const side = ends.map(k => d.pinsOn(d.net(k)).map(p => match.toTheirs(p.key)).filter(Boolean).map(k2 => match.full.net(k2)));
    if (side[0].length && side[1].length && side[0].some(n => side[1].includes(n))) return;
    const fits = (end, i) => (at[i] ? d.net(ends[end]) === d.net(at[i].key) || own.net(ends[end]) === own.net(at[i].key) : match.d.spot(ends[end]) === spots[i]);
    const right = [[0, 0], [1, 1], [0, 1], [1, 0]].find(([end, i]) => fits(end, i)) || null, sameId = w.id !== undefined && w.id === wire.id;
    if (right || sameId) options.push({index, right, weight: (right ? 2 : 0) + (sameId ? 1 : 0)});
  });
  return options.sort((a, b) => b.weight - a.weight)[0] || null;
}

/** The comparison of two diagrams. The bench asks about every part and wire in turn, so the last answer is kept. */
function matchFor(diagram, target) {
  const sign = d => JSON.stringify([d.parts.map(p => [p.id, p.type, p.x, p.y, p.rot, p.attrs]), (d.wires || []).map(w => [w.id, w.a, w.b, w.color])]), key = sign(diagram) + sign(target);
  // (copies, because somebody may go on moving the parts of the original)
  if (lastMatch.key !== key) lastMatch = {key, match: new Match(structuredClone(tidy(diagram)), structuredClone(tidy(target)))};
  return lastMatch.match;
}
let lastMatch = {key: null, match: null};

/**
 * Is this part of the target present, in an electrically equivalent place? {ok, reason:{en,tr}|null}
 * An id that only the diagram knows (a part that somebody took from the drawer) works as well.
 */
export function partOk(diagram, target, partId) {
  const first = matchFor(diagram, target);
  diagram = first.d.diagram; target = first.t.diagram;
  if (!findPart(target, partId)) {
    const own = findPart(diagram, partId);
    if (!own) throw new Error('No part "' + partId + '" in the diagram or in its target');
    if (isBase(own)) return yes;
    const role = [...first.pairs].find(([, pair]) => pair.part === own);
    if (role) return partOk(diagram, target, role[0]);
    const name = partName(own, diagram);
    return no('the ' + name.en + ' does not belong to this circuit. Take it out.', name.tr() + ' bu devrenin parçası değil. Çıkar.');
  }
  const result = judgePart(first, partId);
  if (result.ok) return yes;
  // The pairing may have given the part to a twin's place; the person who just placed it wants to hear about this one.
  const own = findPart(diagram, partId), part = findPart(target, partId);
  if (result.missing && own && kindOf(own) === kindOf(part)) {
    const match = new Match(diagram, target);
    for (const [id, pair] of match.pairs) if (pair.part.id === partId) match.pairs.delete(id);
    match.pairs.set(partId, {part: own, turn: {}, wrongValue: false});
    const again = judgePart(match, partId);
    return {ok: again.ok, reason: again.reason};
  }
  return {ok: false, reason: result.reason};
}

/**
 * Is this wire of the target present, by whatever holes and pins of the same group? {ok, reason:{en,tr}|null}
 * An id that only the diagram knows (a wire that somebody has just drawn) works as well: does it do a job here?
 */
export function connectionOk(diagram, target, wireId) {
  const match = matchFor(diagram, target);
  target = match.t.diagram;
  if (wireIndex(target, wireId) >= 0) {
    const {ok, reason} = judgeWire(match, wireId);
    return {ok, reason};
  }
  const index = wireIndex(match.d.diagram, wireId);
  if (index < 0) throw new Error('No wire "' + wireId + '" in the diagram or in its target');
  if (worksFor(match, index, doneJobs(match))) return yes;
  for (const wire of target.wires) {
    const result = judgeWire(match, wire.id ?? target.wires.indexOf(wire));
    if (result.wire === index) return {ok: false, reason: result.reason};
  }
  const wire = match.d.diagram.wires[index], words = new Words(match.d), without = match.d.without({wire: index});
  const [a, b] = [wire.a, wire.b].map(k => without.pinsOn(without.net(k)).filter(p => match.toTheirs(p.key)));
  const nets = list => new Set(list.map(p => match.full.net(match.toTheirs(p.key)))), theirs = nets(b);
  if (a.length && b.length && [...nets(a)].some(n => theirs.has(n))) return yes;      // joins what is joined anyway
  const [from, to] = [a, b].map(list => list[0] && words.pin(list[0].key));
  return from && to
    ? no('this wire joins ' + from.en + ' with ' + to.en + '. In this circuit they stay apart: take it out.', 'Bu kablo ' + from.tr('obj') + ' ' + to.tr() + ' ile birleştiriyor. Bu devrede ayrı durmaları gerekir: kabloyu çıkar.')
    : no('this wire has no job in this circuit. Take it out.', 'Bu kablonun bu devrede bir işi yok. Çıkar.');
}

// ------------------------------------------------------------------------------------------------
// Same circuit?
// ------------------------------------------------------------------------------------------------
/** The circuit without geometry: parts that are connected, and which of their pins share a net. */
function skeleton(diagram) {
  const c = new Circuit(diagram), devices = [];
  for (const part of diagram.parts) {
    if (isBase(part)) continue;
    const first = insideJoints(part), pins = pinsOf(part).map(p => p[0]).filter(pin => first(pin) === pin);     // one name per group of joined pins
    devices.push({part, kind: kindOf(part), pins, name: first, nets: Object.fromEntries(pins.map(pin => [pin, c.net(part.id + ':' + pin)]))});
  }
  const size = new Map();
  for (const d of devices) for (const pin of d.pins) size.set(d.nets[pin], (size.get(d.nets[pin]) || 0) + 1);
  // A net with one pin on it is no connection.
  for (const d of devices) for (const pin of d.pins) if (size.get(d.nets[pin]) < 2) d.nets[pin] = null;
  return devices.filter(d => isBoard(d.part) || d.pins.some(p => d.nets[p] !== null));
}

/** Do both diagrams make the same circuit? Holes, ids, turned resistors and extra harmless wires do not matter. */
export function sameCircuit(a, b) {
  const x = skeleton(tidy(a)), y = skeleton(tidy(b));
  if (x.length !== y.length) return false;
  const paint = devices => {
    // Colour refinement: a part is described by its kind and the nets on its pins, a net by the parts on it.
    let nets = new Map(), colors = devices.map(d => d.kind);
    for (let round = 0; round < 6; round++) {
      const next = new Map();
      devices.forEach((d, i) => d.pins.forEach(pin => {
        if (d.nets[pin] === null) return;
        const twins = symmetriesOf(d.part).map(turn => d.name(turn[pin] || pin)).sort()[0];
        next.set(d.nets[pin], [...(next.get(d.nets[pin]) || []), colors[i] + '.' + twins]);
      }));
      nets = new Map([...next].map(([net, list]) => [net, hash(list.sort().join('|'))]));
      colors = devices.map((d, i) => hash(d.kind + symmetriesOf(d.part).map(turn => d.pins.map(pin => pin + '=' + (nets.get(d.nets[d.name(turn[pin] || pin)]) ?? '-')).join()).sort()[0] + (round ? colors[i] : '')));
    }
    return colors;
  };
  const cx = paint(x), cy = paint(y);
  if ([...cx].sort().join() !== [...cy].sort().join()) return false;
  // Equal colours are a strong hint; the proof is a pairing of parts under which every net maps to one net.
  const size = new Map();
  for (const c of cx) size.set(c, (size.get(c) || 0) + 1);
  const order = x.map((d, i) => i).sort((i, j) => size.get(cx[i]) - size.get(cx[j])), used = new Set(), there = new Map(), back = new Map();
  let steps = 0;
  const place = n => {
    if (n === order.length) return true;
    if (++steps > 20000) return true;      // identical twins everywhere: the colours already agree
    const i = order[n], d = x[i];
    for (let j = 0; j < y.length; j++) {
      if (used.has(j) || cy[j] !== cx[i]) continue;
      for (const turn of symmetriesOf(d.part)) {
        const added = [];
        const fits = d.pins.every(pin => {
          const from = d.nets[pin], to = y[j].nets[y[j].name(turn[pin] || pin)];
          if (from === null || to === null) return from === to;
          if (there.has(from) || back.has(to)) return there.get(from) === to && back.get(to) === from;
          there.set(from, to); back.set(to, from); added.push([from, to]);
          return true;
        });
        if (fits) {
          used.add(j);
          if (place(n + 1)) return true;
          used.delete(j);
        }
        for (const [from, to] of added) { there.delete(from); back.delete(to); }
      }
    }
    return false;
  };
  return place(0);
}
function hash(text) {
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < text.length; i++) { h1 = Math.imul(h1, 33) ^ text.charCodeAt(i); h2 = Math.imul(h2, 33) + text.charCodeAt(i) | 0; }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}

// ------------------------------------------------------------------------------------------------
// diagnose
// ------------------------------------------------------------------------------------------------
// Worst first: what can destroy something, then what keeps the circuit from working, then advice.
const ORDER = [
  'short-battery', 'battery-on-5v', 'battery-on-3v3', 'battery-on-pin', 'short-5v-gnd', 'short-3v3-gnd', 'short-5v-3v3', 'power-swapped', 'too-much-voltage', 'needs-3v3', '5v-on-pin', '5v-signal',
  'diode-short', 'diode-backwards', 'capacitor-backwards', 'load-on-pin', 'button-shorts', 'led-no-resistor', 'npn-no-base-resistor',
  'part-bridged', 'leg-in-air', 'hole-shared', 'part-shorted', 'button-same-side', 'led-backwards', 'common-wrong', 'npn-backwards', 'rail-no-power', 'rail-no-ground', 'no-power', 'no-ground', 'no-common-ground',
  'i2c-swapped', 'i2c-wrong-pin', 'spi-wrong-pin', 'input-only', 'analog-pin', 'no-divider', 'chip-pin', 'target-value', 'target-part', 'target-wire', 'target-extra'
];
// Something is not connected yet
const OPEN_ENDS = new Set([
  'loose-leg', 'wire-loose', 'not-connected', 'led-open', 'button-open', 'pot-open', 'signal-open', 'rail-unused', 'rail-no-power', 'rail-no-ground', 'no-power', 'no-ground', 'no-common-ground', 'no-divider', 'motor-no-diode', 'chip-pin'
]);
// Faults of a part that 'target-part' and 'target-wire' would only repeat without the reason
const SAME_FAULT = new Set(['led-backwards', 'common-wrong', 'capacitor-backwards', 'npn-backwards', 'diode-backwards', 'diode-short', 'part-bridged', 'leg-in-air', 'hole-shared', 'button-same-side']);
const SAID_BY_TARGET = {'target-extra': ['pin-on-rail', 'pins-joined'], 'target-value': ['led-dim', 'led-too-bright']};
const LEVELS = ['error', 'warn', 'hint'], rank = f => LEVELS.indexOf(f.level) * 100 + (ORDER.includes(f.code) ? ORDER.indexOf(f.code) : 99);

/** What is wrong with this circuit? Findings, worst first. See the top of the file for the options. */
export function diagnose(diagram, {target = null, placed = null} = {}) {
  diagram = tidy(diagram);
  target = target && tidy(target);
  const exam = new Examination(diagram);
  let findings = exam.run();
  if (target) {
    // While a project is being built, things that the target itself still leaves open at this step are not faults.
    const goal = placed ? restrict(target, placed) : target, open = new Map();
    const sort = (f, d) => f.code + '|' + f.parts.map(id => findPart(d, id)?.type).sort().join();
    for (const f of new Examination(goal).run()) open.set(sort(f, goal), (open.get(sort(f, goal)) || 0) + 1);
    findings = findings.filter(f => { const key = sort(f, exam.d), left = open.get(key) || 0; if (left) open.set(key, left - 1); return !left; });
    const wrong = compare(diagram, target, placed), said = f => f.level === 'error' && SAME_FAULT.has(f.code) && f.parts.some(id => wrong.parts.includes(id));
    if (wrong) {
      // The comparison knows which connection comes next; guesses about open ends would only contradict it.
      findings = findings.filter(f => !OPEN_ENDS.has(f.code) && !SAID_BY_TARGET[wrong.code]?.includes(f.code));
      if (!/^target-(part|wire)$/.test(wrong.code) || !findings.some(said)) findings.push(wrong);
    }
  }
  return findings.map((f, i) => [f, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
}

/** The first part or wire of the target that is missing or wrong, or null. */
function compare(diagram, target, placed) {
  const goal = placed ? restrict(target, placed) : target, mine = new Circuit(diagram), match = new Match(mine, target);
  const finding = (code, result, parts, wires, holes) => ({
    code, level: result.missing ? 'hint' : 'error', text: result.reason, parts, wires: wires.map(i => mine.wireId(i)), holes: [...new Set(holes)], ...(result.missing ? {missing: true} : {})
  });
  // Judge every part only against the ones before it, as if the circuit were built up one by one, and the wires after
  // that: the first fault is then the real one and not a neighbour that suffers from it.
  const blame = (part, result) => {
    const own = match.pairs.get(part.id)?.part, holes = isBase(part) ? [] : pinsOf(part).map(p => match.full.holes.get(part.id + ':' + p[0])).filter(Boolean);
    return {...finding(result.value ? 'target-value' : 'target-part', result, own ? [own.id] : [], [], holes), target: part.id};
  };
  const sofar = diagram.parts.filter(isBase), together = match.on(mine.bare()), fine = goal.parts.every(part => strictPart(together, part.id).ok);
  if (!fine) for (let part of goal.parts) {
    const pair = match.pairs.get(part.id);
    if (pair) sofar.push(pair.part);
    const now = match.on({parts: sofar, wires: []});
    let result = strictPart(now, part.id);
    if (result.ok) continue;
    const mover = result.missing || result.value || !atHome(now, part.id) ? null : troublemaker(now, pinsOf(part).map(([pin]) => match.full.spot(part.id + ':' + pin)), part.id);
    if (mover !== null) { result = strictPart(now, mover); part = findPart(target, mover); }
    return blame(part, result);
  }
  for (const wire of goal.wires || []) {
    const id = wire.id ?? target.wires.indexOf(wire), result = strictWire(match, id);
    if (result.ok) continue;
    const spots = [wire.a, wire.b].map(k => match.full.spot(k)), mover = judgeWire(match, id).ok ? troublemaker(match, spots) : null;
    if (mover !== null) return blame(findPart(target, mover), strictPart(match, mover));
    const meets = spots.flatMap(s => match.full.occupants.get(s) || []).filter(o => o.part && !isBoard(o.part)).map(o => match.pairs.get(o.part.id)?.part.id).filter(Boolean);
    return {...finding('target-wire', result, [...new Set(meets)], result.wire === undefined ? [] : [result.wire], [wire.a, wire.b]), target: id};
  }
  // Everything is there. Is something joined that has to stay apart?
  const words = new Words(mine);
  for (const pins of mine.pins.values()) {
    const known = pins.map(p => ({key: p.key, net: match.toTheirs(p.key) && match.full.net(match.toTheirs(p.key))})).filter(p => p.net), other = known.find(p => p.net !== known[0].net);
    if (!other) continue;
    const route = mine.route(known[0].key, other.key) || [], a = words.pin(known[0].key), b = words.pin(other.key), guilty = route.filter(i => {
      const d = mine.without({wire: i}); return d.net(known[0].key) !== d.net(other.key);
    }), index = guilty.length ? extraWire(mine, match, guilty) : null, wire = index !== null ? words.wire(index) : null;
    return finding('target-extra', no(
      a.en + ' and ' + b.en + ' are joined' + (wire ? ' by ' + wire.en : '') + '. In this circuit they stay apart' + (wire ? ': take this wire out.' : '.'),
      a.tr() + ' ile ' + (wire ? b.tr('obj') + ' ' + wire.tr() + ' birleştiriyor' : b.tr() + ' birleşik') + '. Bu devrede ayrı durmaları gerekir' + (wire ? ': bu kabloyu çıkar.' : '.')
    ), [], index === null ? [] : [index], [known[0].key, other.key]);
  }
  const spare = diagram.parts.find(p => !isBase(p) && ![...match.pairs.values()].some(x => x.part === p) && pinsOf(p).some(([pin]) => mine.others(p.id + ':' + pin).length));
  if (spare) {
    const name = words.part(spare);
    return {...finding('target-extra', no('the ' + name.en + ' does not belong to this circuit. Take it out.', name.tr() + ' bu devrenin parçası değil. Çıkar.'), [spare.id], [], []), level: 'warn'};
  }
  return null;
}
/** Of the wires that join two things wrongly, the one whose removal leaves both sides in order. */
function extraWire(mine, match, guilty) {
  const clean = index => {
    const d = mine.without({wire: index}), w = mine.diagram.wires[index];
    return [w.a, w.b].every(k => new Set(d.pinsOn(d.net(k)).map(p => match.toTheirs(p.key)).filter(Boolean).map(k2 => match.full.net(k2))).size < 2);
  };
  return guilty.find(clean) ?? mine.culprit(guilty);
}
