// Every sentence that says where something goes is generated here from the diagram, in English and Turkish,
// so the text, the 3D bench and the simulator can never disagree. Nobody types "push it into e12" by hand.
//
//   placeText(part, diagram)   where a part goes
//   wireText(wire, diagram)    where a wire goes
//   holeInfo(pinKey, diagram)  what a hole or pin is joined with
//   partsList(diagram)         the "you need" box
//   wiringTable(diagram)       rows for printing
//
// The lower half has the building blocks (names of parts, legs and holes in the right Turkish case);
// sim/doctor.mjs uses the same ones for its explanations.
import {CATALOG, CLASSIC, WIRE_COLORS} from '../sim/catalog.mjs';
import {pinsOf, partPins, buildNets, rotatePt} from '../sim/circuit.mjs';

// ------------------------------------------------------------------------------------------------
// Turkish endings
// ------------------------------------------------------------------------------------------------
// Turkish endings follow the sound of the word they are glued to. A pin name has no spelling that shows its
// sound, so the first step is always "how is this read aloud?": GND = ge-en-de, 5V = beş volt, e12 = e on iki.

const APOSTROPHE = '’';
const DIGITS = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
const LETTERS = {
  a: 'a', b: 'be', c: 'ce', ç: 'çe', d: 'de', e: 'e', f: 'fe', g: 'ge', h: 'he', ı: 'ı', i: 'i', j: 'je', k: 'ka',
  l: 'le', m: 'me', n: 'ne', o: 'o', ö: 'ö', p: 'pe', q: 'kü', r: 're', s: 'se', ş: 'şe', t: 'te', u: 'u', ü: 'ü',
  v: 've', w: 've', x: 'iks', y: 'ye', z: 'ze'
};
// Names that people read as a word instead of letter by letter, and foreign words with their Turkish sound.
const READ_AS_WORD = {
  TRIG: 'trig', ECHO: 'eko', DATA: 'data', OUT: 'aut', SIG: 'sig', IN: 'in', COM: 'kom', DIN: 'din', VIN: 'vin', DIO: 'dio',
  MOSI: 'mosi', MISO: 'miso', RESET: 'reset', AREF: 'aref', IOREF: 'ioref', INT: 'int', LED: 'led', OLED: 'oled', PIR: 'pir',
  VOLT: 'volt', BUZZER: 'bazır', JOYSTICK: 'coystik', BREADBOARD: 'bredbord'
};
const UNITS = {V: 'volt', Ω: 'ohm', 'µF': 'farad', F: 'farad', A: 'amper', mA: 'amper', Hz: 'hertz', cm: 'santim', '°C': 'derece'};

function numberTail(n) {
  if (n % 10) return DIGITS[n % 10];
  if (n === 0) return DIGITS[0];
  if (n % 100) return TENS[(n % 100) / 10];
  if (n % 1000) return 'yüz';
  return n % 1000000 ? 'bin' : 'milyon';
}

/** How the end of a name sounds in Turkish. Only the end matters for the endings. */
export function spoken(name) {
  const text = String(name).trim().replace(/−/g, '-');
  if (text.endsWith('+')) return 'artı';
  if (text.endsWith('-')) return 'eksi';
  const unit = text.match(/\d\s*[kM]?(V|Ω|µF|F|A|mA|Hz|cm|°C)$/);
  if (unit) return UNITS[unit[1]];
  const word = text.split(/[\s\-/]+/).pop();
  const upper = word.toUpperCase();
  if (READ_AS_WORD[upper]) return READ_AS_WORD[upper];
  const digits = word.match(/(\d+)$/);
  if (digits) return numberTail(Number(digits[1]));
  // "SDA", "Q7S", "a": read letter by letter. "Uno", "ekran": a normal word.
  const spelled = word.length === 1 || word === upper || /\d/.test(word);
  if (!spelled) return word.toLocaleLowerCase('tr');
  return LETTERS[word.slice(-1).toLowerCase()] || word.toLocaleLowerCase('tr');
}

const BACK = 'aıou', VOWELS = 'aıoueiöü';
const highVowel = v => ('aı'.includes(v) ? 'ı' : 'ou'.includes(v) ? 'u' : 'öü'.includes(v) ? 'ü' : 'i');

/**
 * The bare ending for something that sounds like `sound`.
 * kind: 'to' (-e), 'from' (-den), 'at' (-de), 'atki' (-deki), 'of' (-in), 'obj' (-i), 'with' (-le), 'size' (-lik)
 */
function ending(sound, kind, possessive = false) {
  const last = [...sound].filter(c => VOWELS.includes(c)).pop() || 'e';
  const open = VOWELS.includes(sound.slice(-1));
  const low = BACK.includes(last) ? 'a' : 'e', high = highVowel(last);
  const d = 'fstkçşhp'.includes(sound.slice(-1)) ? 't' : 'd';
  // "sensörü" (its sensor) takes an n before the case ending: sensörüne, sensöründen
  const n = possessive ? 'n' : '';
  switch (kind) {
    case 'to': return (n || (open ? 'y' : '')) + low;
    case 'obj': return (n || (open ? 'y' : '')) + high;
    case 'of': return (open ? 'n' : '') + high + 'n';
    case 'at': return n + d + low;
    case 'atki': return n + d + low + 'ki';
    case 'from': return n + d + low + 'n';
    case 'with': return (open ? 'y' : '') + 'l' + low;
    case 'size': return 'l' + high + 'k';
    default: throw new Error('Unknown Turkish ending: ' + kind);
  }
}

/** 'GND','to' → 'ye' ; '5V','from' → 'tan' ; 'e13','to' → 'e' */
export const suffix = (name, kind) => ending(spoken(name), kind);

/** 'GND','to' → 'GND’ye'. Without a kind the name comes back unchanged. */
export const withSuffix = (name, kind) => (kind ? name + APOSTROPHE + suffix(name, kind) : String(name));

/**
 * The same for ordinary Turkish words, which take no apostrophe: 'direnç','to' → 'dirence'.
 * `possessive` marks words that already end in their own ending: 'gaz sensörü','of' → 'gaz sensörünün'.
 */
export function inflect(word, kind, possessive = false) {
  if (!kind) return word;
  const last = word.split(' ').pop();
  const end = ending(last.toLocaleLowerCase('tr'), kind, possessive);
  let stem = word;
  if (!possessive && VOWELS.includes(end[0])) {
    // ç → c and, in words of two or more syllables, k → ğ before a vowel: direnci, bacağa
    const syllables = [...last].filter(c => VOWELS.includes(c)).length;
    if (word.endsWith('ç')) stem = word.slice(0, -1) + 'c';
    else if (word.endsWith('k') && syllables > 1) stem = word.slice(0, -1) + 'ğ';
  }
  return stem + end;
}

// ------------------------------------------------------------------------------------------------
// Resistor colour bands
// ------------------------------------------------------------------------------------------------
const BAND_COLORS = [
  ['black', 'siyah'], ['brown', 'kahverengi'], ['red', 'kırmızı'], ['orange', 'turuncu'], ['yellow', 'sarı'],
  ['green', 'yeşil'], ['blue', 'mavi'], ['violet', 'mor'], ['gray', 'gri'], ['white', 'beyaz']
];
const GOLD = ['gold', 'altın'], SILVER = ['silver', 'gümüş'];

/**
 * Colour bands of a resistor: {en:[…], tr:[…]}. The default is the 4-band code (last band gold, ±5 %).
 * `{count:5}` gives the 5-band code of the blue metal-film resistors (last band brown, ±1 %).
 */
export function bands(ohms, {count = 4} = {}) {
  const digits = count === 5 ? 3 : 2;
  let power = Math.floor(Math.log10(ohms)) - (digits - 1);
  let value = Math.round(ohms / 10 ** power);
  if (value >= 10 ** digits) { value = Math.round(value / 10); power++; }
  const list = [...String(value)].map(d => BAND_COLORS[Number(d)]);
  list.push(power === -1 ? GOLD : power === -2 ? SILVER : BAND_COLORS[power], count === 5 ? BAND_COLORS[1] : GOLD);
  return {en: list.map(b => b[0]), tr: list.map(b => b[1])};
}

/** 220 → '220 Ω', 4700 → '4.7 kΩ' (Turkish: '4,7 kΩ') */
export function ohmText(ohms, lang = 'en') {
  const n = Number(ohms), big = n >= 1e6 ? [n / 1e6, 'MΩ'] : n >= 1000 ? [n / 1000, 'kΩ'] : [n, 'Ω'];
  const number = String(Math.round(big[0] * 100) / 100);
  return (lang === 'tr' ? number.replace('.', ',') : number) + ' ' + big[1];
}

// ------------------------------------------------------------------------------------------------
// Colours
// ------------------------------------------------------------------------------------------------
const COLOR_NAMES = {
  red: ['red', 'kırmızı'], black: ['black', 'siyah'], yellow: ['yellow', 'sarı'], green: ['green', 'yeşil'], blue: ['blue', 'mavi'],
  orange: ['orange', 'turuncu'], white: ['white', 'beyaz'], purple: ['purple', 'mor'], brown: ['brown', 'kahverengi'], gray: ['gray', 'gri']
};
const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** The name of a wire colour; old diagrams store a hex value, which gets the name of the nearest wire colour. */
export function colorName(color) {
  let key = String(color || 'black').toLowerCase();
  if (!COLOR_NAMES[key] && /^#[0-9a-f]{6}$/.test(key)) {
    const c = rgbOf(key), distance = k => rgbOf(WIRE_COLORS[k]).reduce((s, v, i) => s + (v - c[i]) ** 2, 0);
    key = Object.keys(WIRE_COLORS).sort((a, b) => distance(a) - distance(b))[0];
  }
  const [en, tr] = COLOR_NAMES[key] || COLOR_NAMES.black;
  return {key: COLOR_NAMES[key] ? key : 'black', en, tr};
}

// ------------------------------------------------------------------------------------------------
// Names of parts
// ------------------------------------------------------------------------------------------------
// en, tr, how the Turkish name takes endings:
//   'word'  ordinary noun             direnç → dirence
//   'own'   noun with its own ending  ses sensörü → ses sensörüne
//   'name'  proper name or acronym    LED → LED’e
const PART_NAMES = {
  uno: ['Arduino', 'Arduino', 'name'], nano: ['Arduino Nano', 'Arduino Nano', 'name'], esp32: ['ESP32', 'ESP32', 'name'],
  breadboard: ['breadboard', 'breadboard', 'name'], 'breadboard-full': ['breadboard', 'breadboard', 'name'],
  led: ['LED', 'LED', 'name'], rgb: ['RGB LED', 'RGB LED', 'name'], resistor: ['resistor', 'direnç', 'word'],
  button: ['button', 'buton', 'word'], pot: ['potentiometer', 'potansiyometre', 'word'], buzzer: ['buzzer', 'buzzer', 'name'],
  ldr: ['light sensor module', 'ışık sensörü modülü', 'own'], dht11: ['DHT11 sensor', 'DHT11 sensörü', 'own'],
  oled: ['OLED display', 'OLED ekran', 'word'], pir: ['PIR motion sensor', 'PIR hareket sensörü', 'own'], relay: ['relay module', 'röle modülü', 'own'],
  photores: ['photoresistor', 'foto direnç', 'word'], thermistor: ['thermistor', 'termistör', 'word'],
  tmp36: ['TMP36 temperature sensor', 'TMP36 sıcaklık sensörü', 'own'], diode: ['diode', 'diyot', 'word'],
  capacitor: ['capacitor', 'kondansatör', 'word'], npn: ['transistor', 'transistör', 'word'],
  slideswitch: ['slide switch', 'sürgülü anahtar', 'word'], tilt: ['tilt switch', 'eğim anahtarı', 'own'],
  seg7: ['7-segment digit', '7 parçalı gösterge', 'word'], tm1637: ['4-digit display', '4 haneli gösterge', 'word'],
  lcd1602: ['LCD display', 'LCD ekran', 'word'], matrix8: ['LED matrix', 'LED matris', 'word'], neopixel: ['LED strip', 'LED şeridi', 'own'],
  hcsr04: ['ultrasonic sensor', 'ultrasonik sensör', 'word'], joystick: ['joystick', 'joystick', 'name'],
  keypad: ['keypad', 'tuş takımı', 'own'], encoder: ['rotary encoder', 'döner enkoder', 'word'], touch: ['touch sensor', 'dokunma sensörü', 'own'],
  irobst: ['obstacle sensor', 'engel sensörü', 'own'], sound: ['sound sensor', 'ses sensörü', 'own'],
  water: ['water level sensor', 'su seviye sensörü', 'own'], soil: ['soil moisture sensor', 'toprak nem sensörü', 'own'],
  flame: ['flame sensor', 'alev sensörü', 'own'], gas: ['gas sensor', 'gaz sensörü', 'own'],
  mpu6050: ['MPU-6050 motion sensor', 'MPU-6050 hareket sensörü', 'own'], irrecv: ['infrared receiver', 'kızılötesi alıcı', 'word'],
  rfid: ['RFID reader', 'RFID okuyucu', 'word'], rtc: ['clock module', 'saat modülü', 'own'], servo: ['servo', 'servo', 'word'],
  motor: ['motor', 'motor', 'word'], stepper: ['stepper driver board', 'step motor sürücü kartı', 'own'],
  l293d: ['L293D chip', 'L293D çipi', 'own'], shift595: ['74HC595 chip', '74HC595 çipi', 'own'], battery9v: ['9 V battery', '9 V pil', 'word']
};

export const isBase = part => part.type.startsWith('breadboard');
export const isBoard = part => (CATALOG[part.type] || CLASSIC[part.type])?.group === 'board';
export const seatOf = part => (CATALOG[part.type] || CLASSIC[part.type])?.seat;

/** Name with the property people use to tell parts of one kind apart: "red LED", "220 Ω resistor". */
function kindName(part) {
  const [en, tr, style] = PART_NAMES[part.type] || [part.type, part.type, 'name'];
  const a = part.attrs || {};
  if (part.type === 'led') { const c = colorName(a.color || 'red'); return {en: c.en + ' LED', tr: c.tr + ' LED', style}; }
  if (part.type === 'resistor') {
    const ohms = a.ohms ?? 220;
    return {en: ohmText(ohms) + ' resistor', tr: withSuffix(ohmText(ohms, 'tr'), 'size') + ' direnç', style};
  }
  if (part.type === 'capacitor') return {en: (a.uf ?? 100) + ' µF capacitor', tr: withSuffix((a.uf ?? 100) + ' µF', 'size') + ' kondansatör', style};
  if (part.type === 'neopixel' && a.shape === 'ring') return {en: 'LED ring', tr: 'LED halkası', style};
  return {en, tr, style};
}

const inStyle = (name, kind) => (name.style === 'name' ? withSuffix(name.tr, kind) : inflect(name.tr, kind, name.style === 'own'));

/**
 * What to call a part in a sentence: {en, tr(kind)}. `kind` is a Turkish ending ('to', 'from', …) or nothing.
 * If the diagram has several parts with the same name, the hole of the first leg is added.
 */
export function partName(part, diagram) {
  const name = kindName(part);
  const twins = (diagram?.parts || []).filter(p => p.id !== part.id && kindName(p).en === name.en);
  if (twins.length) {
    const hole = legHoles(part, diagram)[0]?.hole;
    if (hole) {
      const h = holeName(hole, diagram);
      return {en: name.en + ' in ' + h.en, tr: kind => h.tr('atki') + ' ' + inStyle(name, kind)};
    }
    const right = twins.length === 1 && part.x !== twins[0].x ? part.x > twins[0].x : null;
    if (right !== null) return {en: (right ? 'right ' : 'left ') + name.en, tr: kind => (right ? 'sağdaki ' : 'soldaki ') + inStyle(name, kind)};
    return {en: name.en + ' “' + part.id + '”', tr: kind => '“' + part.id + '” adlı ' + inStyle(name, kind)};
  }
  return {en: name.en, tr: kind => inStyle(name, kind)};
}

// ------------------------------------------------------------------------------------------------
// Names of holes and pins
// ------------------------------------------------------------------------------------------------
export function splitKey(key) {
  const i = key.lastIndexOf(':');
  return [key.slice(0, i), key.slice(i + 1)];
}
export const findPart = (diagram, id) => diagram.parts.find(p => p.id === id);
// Turkish names the rails “+ rayı” and “− rayı”, so they take the endings of a word with its own ending: + rayına.
const RAILS = {
  tp: {en: '+ rail at the top', tr: 'üstteki + rayı'}, tn: {en: '− rail at the top', tr: 'üstteki − rayı'},
  bp: {en: '+ rail at the bottom', tr: 'alttaki + rayı'}, bn: {en: '− rail at the bottom', tr: 'alttaki − rayı'}
};

/** 'bb:e12' → {bb:'bb', row:'e', col:12, rail:null}; 'bb:tp3' → {row:null, rail:'tp', col:3}; null for other pins */
export function parseHole(key, diagram) {
  const [id, name] = splitKey(key), part = findPart(diagram, id);
  if (!part || !isBase(part)) return null;
  if (!holeParts.has(name)) {
    const m = name.match(/^(tp|tn|bp|bn|[a-j])(\d+)$/), rail = m && !!RAILS[m[1]];
    holeParts.set(name, m && {rail: rail ? m[1] : null, row: rail ? null : m[1], col: Number(m[2]), strip: rail ? m[1] : ('abcde'.includes(m[1]) ? 'a-e' : 'f-j') + m[2]});
  }
  const h = holeParts.get(name);
  return h && {bb: id, name, rail: h.rail, row: h.row, col: h.col, strip: h.strip};
}
const holeParts = new Map();      // 'e12' → its row, column and joined group; there are only a few hundred names

// With two breadboards on the bench a hole name alone is not enough.
function whichBoard(id, diagram) {
  const boards = diagram.parts.filter(isBase);
  if (boards.length < 2) return {en: '', tr: ''};
  const me = findPart(diagram, id), other = boards.find(p => p.id !== id);
  if (boards.length > 2) return {en: ' on breadboard “' + id + '”', tr: '“' + id + '” breadboard’undaki '};
  const sideways = Math.abs(me.x - other.x) > Math.abs(me.y - other.y);
  const first = sideways ? me.x < other.x : me.y < other.y;
  if (sideways) return first ? {en: ' on the left breadboard', tr: 'soldaki breadboard’daki '} : {en: ' on the right breadboard', tr: 'sağdaki breadboard’daki '};
  return first ? {en: ' on the far breadboard', tr: 'arkadaki breadboard’daki '} : {en: ' on the near breadboard', tr: 'öndeki breadboard’daki '};
}

/** A breadboard hole in words: e12, or "the + rail at the top (column 3)" (rail holes have no printed name). */
export function holeName(key, diagram) {
  const h = parseHole(key, diagram), board = whichBoard(h.bb, diagram);
  if (h.rail) {
    const r = RAILS[h.rail];
    return {
      en: 'the ' + r.en + board.en + ' (column ' + h.col + ')',
      tr: kind => board.tr + inflect(r.tr, kind, true) + ' (' + h.col + '. sütun hizası)'
    };
  }
  return {en: h.name + board.en, tr: kind => board.tr + withSuffix(h.name, kind)};
}

/** The joined group a hole belongs to: "column 12 (a–e)" or "the + rail at the top". */
export function stripName(key, diagram) {
  const h = parseHole(key, diagram), board = whichBoard(h.bb, diagram);
  if (h.rail) return {en: 'the ' + RAILS[h.rail].en + board.en, tr: kind => board.tr + inflect(RAILS[h.rail].tr, kind, true)};
  const half = 'abcde'.includes(h.row) ? 'a–e' : 'f–j';
  return {en: 'column ' + h.col + ' (' + half + ')' + board.en, tr: kind => board.tr + h.col + '. ' + inflect('sütun', kind) + ' (' + half + ')'};
}

// Legs that people recognise by their look. [English, Turkish with its own ending, extra sign, Turkish sign if it differs]
const LEGS = {
  led: {A: ['long leg', 'uzun bacağı', '+'], C: ['short leg', 'kısa bacağı', '−']},
  capacitor: {'+': ['long leg', 'uzun bacağı', '+'], '-': ['short leg', 'kısa bacağı', '−']},
  buzzer: {'+': ['+ leg', '+ bacağı'], '-': ['− leg', '− bacağı']},
  diode: {A: ['end without the stripe', 'çizgisiz ucu', 'A'], K: ['striped end', 'çizgili ucu', 'K']},
  rgb: {R: ['red leg', 'kırmızı bacağı', 'R'], COM: ['longest leg', 'en uzun bacağı'], G: ['green leg', 'yeşil bacağı', 'G'], B: ['blue leg', 'mavi bacağı', 'B']},
  npn: {E: ['emitter', 'emiter bacağı', 'E'], B: ['base', 'beyz bacağı', 'B'], C: ['collector', 'kolektör bacağı', 'C']},
  pot: {SIG: ['middle leg', 'ortadaki bacağı']},
  slideswitch: {C: ['middle leg', 'ortadaki bacağı']},
  motor: {'+': ['red wire', 'kırmızı kablosu', '+'], '-': ['black wire', 'siyah kablosu', '−']},
  battery9v: {'+': ['red wire', 'kırmızı kablosu', '+'], '-': ['black wire', 'siyah kablosu', '−']},
  // the cable of a servo ends in a plug with three holes
  servo: {GND: ['GND socket', 'GND yuvası', 'brown', 'kahverengi'], 'V+': ['V+ socket', 'V+ yuvası', 'red', 'kırmızı'], SIG: ['SIG socket', 'SIG yuvası', 'orange', 'turuncu']}
};
const PLAIN_LEGS = new Set(['resistor', 'photores', 'thermistor', 'tilt', 'button', 'pot', 'slideswitch']);
const CHIPS = new Set(['l293d', 'shift595']);
// Bare components: they have legs, not the pins of a module.
const BARE = new Set(['tmp36', 'seg7', 'irrecv']);

/** Name printed on the part: GND.1 → GND, GND.L → GND */
export const printed = pin => pin.replace(/\.(\d+|L|R)$/, '');

/** Number of a chip leg, counted anticlockwise from the notch (seen from above). */
export function chipPin(part, pin) {
  const names = pinsOf(part).map(p => p[0]), i = names.indexOf(pin), half = names.length / 2;
  return i < 0 ? null : i >= half ? i - half + 1 : names.length - i;
}

/** One pin of a board: "pin 9", "GND". Numbers need the word "pin", names do not. */
function boardPin(part, pin) {
  const name = printed(pin);
  // The Nano prints D9, TX1 and RX0 where the Uno prints 9, 1 and 0.
  const label = part.type === 'nano' && /^\d+$/.test(name) ? ({0: 'RX0', 1: 'TX1'}[name] || 'D' + name) : name;
  if (/^\d+$/.test(label)) return {en: 'pin ' + label, tr: kind => label + ' numaralı ' + inflect('pin', kind)};
  return {en: label, tr: kind => withSuffix(label, kind)};
}

/** A leg or pin without the name of its part: "long leg (+)", "TRIG", "leg in e14". */
export function legName(part, pin, diagram) {
  if (isBoard(part)) return boardPin(part, pin);
  const leg = LEGS[part.type]?.[pin];
  if (leg) {
    const [en, tr, sign, signTr = sign] = leg, inBrackets = text => (text ? ' (' + text + ')' : '');
    return {en: en + inBrackets(sign), tr: kind => inflect(tr, kind, true) + inBrackets(signTr)};
  }
  if (PLAIN_LEGS.has(part.type)) {
    const hole = legHoles(part, diagram).find(p => p.pin === pin)?.hole;
    if (hole) {
      const h = holeName(hole, diagram);
      return {en: 'leg in ' + h.en, tr: kind => h.tr('atki') + ' ' + inflect('bacağı', kind, true)};
    }
    return {en: 'loose leg', tr: kind => 'boştaki ' + inflect('bacağı', kind, true)};
  }
  const name = printed(pin).replace(/-$/, '−');
  if (CHIPS.has(part.type)) {
    const n = chipPin(part, pin);
    return {en: name + ' leg (' + n + ')', tr: kind => name + ' ' + inflect('bacağı', kind, true) + ' (' + n + ')'};
  }
  const [en, tr] = BARE.has(part.type) ? ['leg', 'bacağı'] : part.type === 'keypad' ? ['socket', 'yuvası'] : ['pin', 'pini'];
  return {en: name + ' ' + en, tr: kind => name + ' ' + inflect(tr, kind, true)};
}

/** A pin together with its part: "the TRIG pin of the ultrasonic sensor", "pin 9 on the Arduino", or a hole. */
export function pinName(key, diagram) {
  if (parseHole(key, diagram)) return holeName(key, diagram);
  const [id, pin] = splitKey(key), part = findPart(diagram, id), owner = partName(part, diagram), leg = legName(part, pin, diagram);
  if (isBoard(part)) return {en: leg.en + ' on the ' + owner.en, tr: kind => owner.tr('atki') + ' ' + leg.tr(kind)};
  return {en: 'the ' + leg.en + ' of the ' + owner.en, tr: kind => owner.tr('of') + ' ' + leg.tr(kind)};
}

// Boards have several GND pins, all joined inside. Saying which one is meant saves a search on the real board.
const GND_NEXT_TO = {
  uno: {'GND.1': '13', 'GND.2': '5V', 'GND.3': 'VIN'},
  esp32: {'GND.L': 'VIN', 'GND.R': '3V3'},
  nano: {'GND.1': 'D2', 'GND.2': 'VIN'}
};

/** The end of a wire: like pinName, plus the place of a GND pin. */
function wireEnd(key, diagram) {
  const name = pinName(key, diagram), [id, pin] = splitKey(key), part = findPart(diagram, id), near = GND_NEXT_TO[part.type]?.[pin];
  if (!near) return name;
  const text = /^\d+$/.test(near) ? {en: 'pin ' + near, tr: near + ' numaralı pinin'} : {en: near, tr: withSuffix(near, 'of')};
  return {en: name.en + ' (next to ' + text.en + ')', tr: kind => name.tr(kind) + ' (' + text.tr + ' yanında)'};
}

const spot = (x, y) => Math.round(x) + ',' + Math.round(y);

/** Where every hole of every breadboard is: Map 'x,y' → pin key */
export function holeMap(diagram) {
  // Asked for again and again while a part is dragged, and the breadboards hardly ever move: remember the last few.
  const boards = diagram.parts.filter(isBase), id = boards.map(b => [b.id, b.type, b.attrs?.front, b.x, b.y, b.rot].join()).join('|');
  if (!holeMaps.has(id)) {
    if (holeMaps.size > 12) holeMaps.clear();
    holeMaps.set(id, new Map(boards.flatMap(bb => partPins(bb).map(h => [spot(h.x, h.y), bb.id + ':' + h.name]))));
  }
  return holeMaps.get(id);
}
const holeMaps = new Map();

/** [{pin, hole}] for the legs of a part, in catalogue order; hole is null when a leg is not in a hole. */
export function legHoles(part, diagram, at = null) {
  if (!diagram || isBase(part)) return [];
  const map = at || holeMap(diagram), place = [part.x, part.y, part.rot, part.attrs?.span].join(), known = legCache.get(part);
  if (known && known.place === place && known.map === map) return known.legs;
  const legs = partPins(part).map(p => ({pin: p.name, hole: map.get(spot(p.x, p.y)) || null}));
  legCache.set(part, {place, map, legs});
  return legs;
}
const legCache = new WeakMap();   // part → where its legs were when somebody last asked

// ------------------------------------------------------------------------------------------------
// Small sentence tools
// ------------------------------------------------------------------------------------------------
export function listText(items, lang) {
  if (items.length < 2) return items.join('');
  return items.slice(0, -1).join(', ') + (lang === 'tr' ? ' ve ' : ' and ') + items[items.length - 1];
}
export const upperFirst = (s, lang = 'en') => s.charAt(0).toLocaleUpperCase(lang) + s.slice(1);
const pair = (en, tr) => ({en, tr});

// Which way something looks. The vector is given for rot 0; screen axes: x right, y towards the person.
const DIRECTIONS = {
  '0,1': pair('towards you', 'sana doğru'), '0,-1': pair('away from you', 'karşıya doğru'),
  '-1,0': pair('to the left', 'sola doğru'), '1,0': pair('to the right', 'sağa doğru')
};
function direction(vector, rot) {
  const [x, y] = rotatePt(vector[0], vector[1], rot);
  return DIRECTIONS[(Math.sign(x) || 0) + ',' + (Math.sign(y) || 0)];
}

const byRowThenColumn = (a, b) => (a.row || a.rail).localeCompare(b.row || b.rail) || a.col - b.col;

/** Holes of one row as "e10 to e17" when they follow each other, otherwise as a list. */
function rowOfHoles(keys, diagram) {
  const holes = keys.map(k => parseHole(k, diagram)).sort(byRowThenColumn), board = whichBoard(holes[0].bb, diagram);
  const run = holes.length > 2 && holes.every((h, i) => !h.rail && h.row === holes[0].row && h.bb === holes[0].bb && h.col === holes[0].col + i);
  const names = holes.map(h => h.name), first = names[0], last = names[names.length - 1];
  const tr = run ? first + '–' + last : listText(names, 'tr');
  return {en: (run ? first + ' to ' + last : listText(names, 'en')) + board.en, tr: kind => board.tr + tr + (kind === 'to' ? ' deliklerine' : ' deliklerinde'), short: tr};
}

/** The two rows of legs of a part that sits across the gap. */
function twoRows(legs, diagram) {
  const [far, near] = [legs.slice(0, legs.length / 2), legs.slice(legs.length / 2)].map(row => rowOfHoles(row.map(l => l.hole), diagram));
  return {en: far.en + ' and ' + near.en, tr: kind => far.short + ' ve ' + near.short + (kind === 'to' ? ' deliklerine' : ' deliklerinde')};
}

// ------------------------------------------------------------------------------------------------
// Where a part goes
// ------------------------------------------------------------------------------------------------
// One-row modules whose pin order differs between makers.
const ORDER_VARIES = new Set(['dht11', 'oled', 'ldr', 'pir', 'relay', 'touch']);
// The side that faces the person at rot 0, for parts whose pin order depends on it.
const FACE = {
  hcsr04: pair('The two round sensors point', 'İki yuvarlak algılayıcısı'), tmp36: pair('The flat side points', 'Düz yüzü'),
  npn: pair('The flat side points', 'Düz yüzü'), irrecv: pair('The round bump points', 'Yuvarlak çıkıntısı'),
  dht11: pair('The side with the grid points', 'Izgaralı yüzü')
};
function faceText(part) {
  const f = FACE[part.type];
  if (!f) return pair('', '');
  const d = direction([0, 1], part.rot);
  return pair(' ' + f.en + ' ' + d.en + '.', ' ' + f.tr + ' ' + d.tr + ' baksın.');
}

/** Where a part goes, as one to three short sentences. */
export function placeText(part, diagram) {
  if (isBase(part)) return placeBreadboard(part);
  if (part.type === 'uno' || part.type === 'esp32') return placeBoard(part, diagram);
  const name = partName(part, null);
  if (seatOf(part) === 'mat') return placeOnMat(part, diagram, name);
  const legs = legHoles(part, diagram), seated = legs.filter(l => l.hole);
  if (!seated.length) return pair('Lay the ' + name.en + ' on the mat for now.', upperFirst(name.tr('obj'), 'tr') + ' şimdilik masaya koy.');
  if (seated.length < legs.length) {
    // Not a finished placement (D() refuses it in guided projects), but free building must get an answer too.
    const holes = seated.map(l => holeName(l.hole, diagram));
    return pair('Push the ' + name.en + ' into ' + listText(holes.map(h => h.en), 'en') + '.', upperFirst(name.tr('obj'), 'tr') + ' ' + listText(holes.map(h => h.tr('to')), 'tr') + ' tak.');
  }
  const hole = Object.fromEntries(legs.map(l => [l.pin, holeName(l.hole, diagram)]));
  return (PLACE[part.type] || placeModule)(hole, part, diagram, legs);
}

const NO_DIRECTION = pair('Direction does not matter.', 'Yönü fark etmez.');
const ACROSS = pair('Press it across the middle gap', 'Ortadaki boşluğun üstüne bastır');
const twoLegs = (a, b) => pair(
  'Push the two legs into ' + a.en + ' and ' + b.en + '. ' + NO_DIRECTION.en,
  'Bacaklarından birini ' + a.tr('to') + ', öbürünü ' + b.tr('to') + ' tak. ' + NO_DIRECTION.tr
);

function crossesGap(legs, diagram) {
  const rows = legs.map(l => parseHole(l.hole, diagram).row).filter(Boolean);
  return rows.some(r => 'abcde'.includes(r)) && rows.some(r => 'fghij'.includes(r));
}

function placeChip(hole, part, diagram, legs) {
  const rows = twoRows(legs, diagram);
  const one = legs.find(l => chipPin(part, l.pin) === 1), first = holeName(one.hole, diagram), notch = direction([-1, 0], part.rot);
  // Leg 1 sits next to the notch; say in which corner, because the notch alone leaves two legs to choose from.
  const pins = partPins(part), at = pins.find(p => p.name === one.pin), mean = k => pins.reduce((s, p) => s + p[k], 0) / pins.length;
  const low = at.y > mean('y'), left = at.x < mean('x');
  return pair(
    ACROSS.en + ' with the notch pointing ' + notch.en + '. Leg 1 (' + printed(one.pin) + ') is at the ' + (low ? 'lower ' : 'upper ') + (left ? 'left' : 'right') +
      ' and goes into ' + first.en + '. The rows sit in ' + rows.en + '. Check that no leg is bent under the chip.',
    'Çentiği ' + notch.tr + ' baksın. ' + (left ? 'Sol ' : 'Sağ ') + (low ? 'alttaki' : 'üstteki') + ' 1 numaralı bacak (' + printed(one.pin) + ') ' + first.tr('to') +
      ' gelecek şekilde ' + ACROSS.tr.toLocaleLowerCase('tr') + '. Bacaklar ' + rows.tr('at') + ' durur. Altında kıvrılan bacak kalmadığına bak.'
  );
}

const PLACE = {
  led: h => pair(
    'Push the long leg (+) into ' + h.A.en + ' and the short leg (−) into ' + h.C.en + '.',
    'Uzun bacağını (+) ' + h.A.tr('to') + ', kısa bacağını (−) ' + h.C.tr('to') + ' tak.'
  ),
  resistor: (h, part) => {
    const ohms = part.attrs?.ohms ?? 220, b = bands(ohms);
    return pair(
      'Take the ' + ohmText(ohms) + ' resistor (' + b.en.join(', ') + '). Bend the legs and push them into ' + h['1'].en + ' and ' + h['2'].en + '. ' + NO_DIRECTION.en,
      withSuffix(ohmText(ohms, 'tr'), 'size') + ' direnci al (' + b.tr.join(', ') + '). Bacaklarını bük; birini ' + h['1'].tr('to') + ', öbürünü ' + h['2'].tr('to') + ' tak. ' + NO_DIRECTION.tr
    );
  },
  button: (h, part, diagram, legs) => {
    const names = legs.map(l => l.hole).sort((a, b) => byRowThenColumn(parseHole(a, diagram), parseHole(b, diagram))).map(k => holeName(k, diagram).en);
    const across = crossesGap(legs, diagram);
    return pair(
      (across ? ACROSS.en : 'Press it in') + ': legs in ' + listText(names, 'en') + '.',
      (across ? ACROSS.tr : 'Yerine bastır') + ': bacakları ' + listText(names, 'tr') + ' deliklerine girsin.'
    );
  },
  diode: h => pair(
    'Bend the legs. The end with the silver stripe (K) goes into ' + h.K.en + ', the other end (A) into ' + h.A.en + '.',
    'Bacaklarını bük. Gümüş çizgili ucunu (K) ' + h.K.tr('to') + ', öbür ucunu (A) ' + h.A.tr('to') + ' tak.'
  ),
  capacitor: h => pair(
    'Push the long leg (+) into ' + h['+'].en + ' and the short leg (−, on the side with the light stripe) into ' + h['-'].en + '.',
    'Uzun bacağını (+) ' + h['+'].tr('to') + ', kısa bacağını (−, açık renkli çizginin olduğu taraf) ' + h['-'].tr('to') + ' tak.'
  ),
  photores: h => twoLegs(h['1'], h['2']),
  thermistor: h => twoLegs(h['1'], h['2']),
  tilt: h => {
    const text = twoLegs(h['1'], h['2']);
    return pair(text.en + ' Let it stand upright.', text.tr + ' Dik dursun.');
  },
  buzzer: h => pair(
    'Push the leg under the + sign (the longer one) into ' + h['+'].en + ' and the other leg into ' + h['-'].en + '.',
    '+ işaretinin altındaki bacağını (daha uzun olan) ' + h['+'].tr('to') + ', öbür bacağını ' + h['-'].tr('to') + ' tak.'
  ),
  rgb: h => pair(
    'Push the longest leg into ' + h.COM.en + '. The single leg on one side of it is red: ' + h.R.en + '. On the other side come green (' + h.G.en + ') and blue (' + h.B.en + ').',
    'En uzun bacağını ' + h.COM.tr('to') + ' tak. Onun bir yanında tek duran bacak kırmızıdır: ' + h.R.tr() + '. Öbür yanda yeşil (' + h.G.tr() + ') ve mavi (' + h.B.tr() + ') gelir.'
  ),
  pot: (h, part, diagram, legs) => {
    const holes = rowOfHoles(legs.map(l => l.hole), diagram);
    return pair(
      'Push the three legs into ' + holes.en + '. The middle leg (' + h.SIG.en + ') gives the signal.',
      'Üç bacağını ' + holes.tr('to') + ' tak. Sinyal ortadaki bacaktan (' + h.SIG.tr() + ') çıkar.'
    );
  },
  slideswitch: (h, part, diagram, legs) => {
    const holes = rowOfHoles(legs.map(l => l.hole), diagram);
    return pair('Push the three legs into ' + holes.en + '. ' + NO_DIRECTION.en, 'Üç bacağını ' + holes.tr('to') + ' tak. ' + NO_DIRECTION.tr);
  },
  npn: (h, part) => {
    const face = faceText(part);
    return pair(
      'Spread the legs a little.' + face.en + ' Emitter (E) into ' + h.E.en + ', base (B) into ' + h.B.en + ', collector (C) into ' + h.C.en +
        '. This order is for the PN2222 and the S8050; read the name on the flat side.',
      'Bacaklarını biraz aç.' + face.tr + ' Emiter (E) ' + h.E.tr('to') + ', beyz (B) ' + h.B.tr('to') + ', kolektör (C) ' + h.C.tr('to') +
        ' girsin. Bu sıra PN2222 ve S8050 içindir; düz yüzündeki yazıya bak.'
    );
  },
  seg7: (h, part, diagram, legs) => {
    const rows = twoRows(legs, diagram), up = direction([0, -1], part.rot);
    return pair(
      ACROSS.en + ', with the top of the digit pointing ' + up.en + ' (the decimal point is at the bottom right of the digit). The legs sit in ' + rows.en + '.',
      ACROSS.tr + '; rakamın üstü ' + up.tr + ' baksın (nokta, rakamın sağ altındadır). Bacakları ' + rows.tr('to') + ' girsin.'
    );
  },
  l293d: placeChip,
  shift595: placeChip,
  nano: (h, part, diagram, legs) => {
    const usb = direction([0, 1], part.rot), rows = twoRows(legs, diagram);
    return pair(
      ACROSS.en + ' with the USB socket pointing ' + usb.en + ': D12 in ' + h['12'].en + ', D13 in ' + h['13'].en + '. The rows sit in ' + rows.en +
        '. Leave the USB cable out until the wiring is finished.',
      'USB girişi ' + usb.tr + ' baksın. D12 ' + h['12'].tr('to') + ', D13 ' + h['13'].tr('to') + ' gelecek şekilde ' + ACROSS.tr.toLocaleLowerCase('tr') + '. Pinler ' + rows.tr('at') + ' durur. Kablolama bitene kadar USB kablosunu takma.'
    );
  }
};

// Modules with one row of pins: say which pin goes into which hole, by the names printed on the module.
function placeModule(hole, part, diagram, legs) {
  const holes = rowOfHoles(legs.map(l => l.hole), diagram), face = faceText(part), varies = ORDER_VARIES.has(part.type), bare = BARE.has(part.type);
  return pair(
    'Push the ' + (bare ? 'legs' : 'pins') + ' into ' + holes.en + ': ' + legs.map(l => printed(l.pin) + ' in ' + parseHole(l.hole, diagram).name).join(', ') + '.' + face.en +
      (varies ? ' Go by the names printed on your module: some makers use another order.' : ''),
    (bare ? 'Bacaklarını ' : 'Pinlerini ') + holes.tr('to') + ' tak: ' + legs.map(l => printed(l.pin) + ' ' + withSuffix(parseHole(l.hole, diagram).name, 'to')).join(', ') + '.' + face.tr +
      (varies ? ' Kendi modülünde yazan adlara bak: bazı üreticiler başka sıra kullanır.' : '')
  );
}

function placeOnMat(part, diagram, name) {
  const base = diagram.parts.some(isBase);
  const en = 'Lay the ' + name.en + (base ? ' next to the breadboard.' : ' on the mat.');
  const tr = upperFirst(name.tr('obj'), 'tr') + (base ? ' breadboard’un yanına koy.' : ' masaya koy.');
  if (part.type === 'stepper') return pair(
    'Lay the stepper motor and its driver board next to the breadboard. Push the white plug of the motor into the socket on the board; it fits one way only.',
    'Step motoru ve sürücü kartını breadboard’un yanına koy. Motorun beyaz fişini karttaki yuvaya tak; tek yönde oturur.'
  );
  if (part.type === 'battery9v') return pair(
    en + ' Snap the clip onto it last, after you have checked every wire.',
    tr + ' Başlığını en son, bütün kabloları kontrol ettikten sonra tak.'
  );
  if (part.type === 'servo') return pair(en + ' Push one of the white arms onto its shaft.', tr + ' Beyaz kollardan birini miline tak.');
  return pair(en, tr);
}

const SIDES = {
  left: pair('to the left of', 'soluna'), right: pair('to the right of', 'sağına'),
  behind: pair('behind', 'arkasına'), front: pair('in front of', 'önüne')
};
// Middle of the pins, for "to the left of the breadboard".
function centre(part) {
  const pins = partPins(part), mid = k => (Math.min(...pins.map(p => p[k])) + Math.max(...pins.map(p => p[k]))) / 2;
  return [mid('x'), mid('y')];
}

function placeBoard(part, diagram) {
  const base = diagram.parts.find(isBase), full = part.type === 'uno' ? pair('Arduino Uno', 'Arduino Uno’yu') : pair('ESP32 board', 'ESP32 kartını');
  const usb = direction(part.type === 'uno' ? [-1, 0] : [0, 1], part.rot);
  const later = pair('Leave the USB cable out until the wiring is finished.', 'Kablolama bitene kadar USB kablosunu takma.');
  if (!base) return pair('Put the ' + full.en + ' in front of you. ' + later.en, full.tr + ' önüne koy. ' + later.tr);
  const [cx, cy] = centre(part), [bx, by] = centre(base), dx = bx - cx, dy = by - cy, sideways = Math.abs(dx) > Math.abs(dy);
  const side = SIDES[sideways ? (dx > 0 ? 'left' : 'right') : dy > 0 ? 'behind' : 'front'];
  let en = 'Put the ' + full.en + ' ' + side.en + ' the breadboard, with the USB socket pointing ' + usb.en;
  let tr = full.tr + ' breadboard’un ' + side.tr + ' koy; USB girişi ' + usb.tr + ' baksın';
  if (part.type === 'uno') {
    // Pins 0–13 look away from the person at rot 0. Do they look at the breadboard here?
    const [vx, vy] = rotatePt(0, -1, part.rot);
    if (sideways ? vx * dx > 0 : vy * dy > 0) {
      en += ' and pins 0–13 on the side of the breadboard';
      tr += ', 0–13 numaralı pinler breadboard tarafında kalsın';
    }
  }
  return pair(en + '. ' + later.en, tr + '. ' + later.tr);
}

function placeBreadboard(part) {
  if ((part.rot || 0) % 360) return pair('Lay the breadboard in front of you.', 'Breadboard’u önüne koy.');
  // The old missions draw the letters mirrored (row a far away), which no real breadboard can do: leave the row out there.
  const pins = partPins(part), y = name => pins.find(p => p.name === name).y, real = y('a1') > y('j1');
  return pair(
    'Lay the breadboard in front of you: column 1 on the left' + (real ? ', row a on your side.' : '.'),
    'Breadboard’u önüne koy: 1. sütun solda' + (real ? ', a sırası sana yakın olsun.' : ' kalsın.')
  );
}

// ------------------------------------------------------------------------------------------------
// Wires
// ------------------------------------------------------------------------------------------------
/**
 * "Red wire: from 5V on the Arduino to the + rail at the top (column 3)."
 * `note` says which legs wait in the column at a breadboard end ("a6 is in the same column as TRIG …"), or null.
 */
export function wireText(wire, diagram) {
  if (!jumperKind(wire, diagram)) return ownWireText(wire, diagram);
  const color = colorName(wire.color), a = wireEnd(wire.a, diagram), b = wireEnd(wire.b, diagram);
  return {
    en: upperFirst(color.en) + ' wire: from ' + a.en + ' to ' + b.en + '.',
    tr: upperFirst(color.tr, 'tr') + ' kablo: ' + a.tr('from') + ' ' + b.tr('to') + '.',
    note: wireNote(wire, diagram)
  };
}

// The motor and the battery clip bring their own wires: "The red wire (+) of the 9 V battery goes to a57."
function ownWireText(wire, diagram) {
  const own = key => jumperEnd(key, diagram) === 'own', [from, to] = own(wire.a) ? [wire.a, wire.b] : [wire.b, wire.a];
  const a = pinName(from, diagram), b = wireEnd(to, diagram);
  return {
    en: upperFirst(a.en) + ' goes to ' + b.en + '.',
    tr: upperFirst(a.tr('obj'), 'tr') + ' ' + b.tr('to') + (own(to) ? ' bağla.' : ' tak.'),
    note: wireNote(wire, diagram)
  };
}

function wireNote(wire, diagram) {
  const legsAt = legsByStrip(diagram), en = [], tr = [];
  for (const key of [wire.a, wire.b]) {
    const h = parseHole(key, diagram), legs = (h && !h.rail && legsAt.get(stripKey(key, diagram))) || [];
    if (!legs.length || legs.length > 3) continue;
    const names = legs.map(l => pinName(l.key, diagram));
    en.push(h.name + ' is in the same column as ' + listText(names.map(n => n.en), 'en') + '.');
    tr.push(h.name + ', ' + listText(names.map(n => n.tr()), 'tr') + ' ile aynı sütundadır.');
  }
  return en.length ? pair(en.join(' '), tr.join(' ')) : null;
}

/** Map strip → legs that rest in it: [{key, part, pin, hole}]. A strip is a joined group of holes. */
export function legsByStrip(diagram) {
  const at = holeMap(diagram), legs = new Map();
  for (const part of diagram.parts) {
    for (const {pin, hole} of legHoles(part, diagram, at)) {
      if (!hole) continue;
      const strip = stripKey(hole, diagram);
      if (!legs.has(strip)) legs.set(strip, []);
      legs.get(strip).push({key: part.id + ':' + pin, part, pin, hole});
    }
  }
  return legs;
}

/** 'bb:c12' → 'bb#a-e12': one name for every hole of a joined group; null for other pins. */
export function stripKey(key, diagram) {
  const h = parseHole(key, diagram);
  return h && h.bb + '#' + h.strip;
}

/** Every hole of the group a hole belongs to, in reading order. */
export function holesInStrip(key, diagram) {
  const h = parseHole(key, diagram), strip = stripKey(key, diagram);
  return pinsOf(findPart(diagram, h.bb)).map(p => h.bb + ':' + p[0]).filter(k => stripKey(k, diagram) === strip)
    .sort((a, b) => byRowThenColumn(parseHole(a, diagram), parseHole(b, diagram)));
}

// ------------------------------------------------------------------------------------------------
// What a hole is joined with
// ------------------------------------------------------------------------------------------------
/** {en, tr, holes:[keys joined inside the breadboard or part], users:[leg and wire-end keys in that group]} */
export function holeInfo(key, diagram) {
  const h = parseHole(key, diagram);
  if (!h) return pinInfo(key, diagram);
  const strip = stripKey(key, diagram), holes = holesInStrip(key, diagram), legs = legsByStrip(diagram).get(strip) || [];
  const wires = (diagram.wires || []).filter(w => [w.a, w.b].some(k => stripKey(k, diagram) === strip));
  let en, tr;
  if (h.rail) {
    const name = stripName(key, diagram);
    en = 'This hole is joined with every other hole of ' + name.en + '.';
    tr = 'Bu delik ' + name.tr('of') + ' bütün delikleriyle bağlıdır.';
  } else {
    const others = holes.filter(k => k !== key).map(k => parseHole(k, diagram).name);
    en = h.name + ' is joined with ' + listText(others, 'en') + ' inside the breadboard.';
    tr = h.name + ', breadboard’un içinde ' + listText(others, 'tr') + ' ile bağlıdır.';
  }
  // For a wire the far end is the interesting one.
  const far = wires.map(w => {
    const here = [w.a, w.b].map(k => stripKey(k, diagram) === strip);
    return here[0] && here[1] ? null : pinName(here[0] ? w.b : w.a, diagram);
  }).filter(Boolean);
  const inside = legs.map(l => pinName(l.key, diagram)), count = inside.length + far.length;
  if (count && count <= 6) {
    en += ' In this group now: ' + listText([...inside.map(n => n.en), ...far.map(n => 'a wire to ' + n.en)], 'en') + '.';
    tr += ' Bu grupta şimdi şunlar var: ' + listText([...inside.map(n => n.tr()), ...far.map(n => n.tr('to') + ' giden kablo')], 'tr') + '.';
  }
  const ends = wires.flatMap(w => [w.a, w.b]).filter(k => stripKey(k, diagram) === strip);
  return {en, tr, holes, users: [...legs.map(l => l.key), ...ends]};
}

function pinInfo(key, diagram) {
  const [id, pin] = splitKey(key), part = findPart(diagram, id), name = pinName(key, diagram), legs = legHoles(part, diagram);
  const alone = buildNets({parts: [part], wires: []}), root = alone.find(key), board = isBoard(part);
  const same = pinsOf(part).map(p => p[0]).filter(n => n !== pin && alone.find(id + ':' + n) === root);
  const hole = legs.find(l => l.pin === pin)?.hole;
  let en, tr;
  if (part.type === 'button') {
    const facing = legs.find(l => l.pin === same[0])?.hole, there = facing && holeName(facing, diagram);
    en = 'This leg is always joined with the leg opposite it' + (there ? ' (' + there.en + ')' : '') + '. Pressing the button joins this pair with the other pair.';
    tr = 'Bu bacak karşısındaki bacakla' + (there ? ' (' + there.tr() + ')' : '') + ' her zaman bağlıdır. Butona basınca bu çift öbür çiftle birleşir.';
  } else if (same.length) {
    const names = [...new Set(same.map(printed))], twins = names.length === 1 && names[0] === printed(pin), many = same.length > 1;
    en = upperFirst(name.en) + ' is joined with ' + (twins ? 'the other ' + names[0] + (many ? ' pins' : ' pin') : listText(names, 'en')) + ' inside the ' + (board ? 'board' : 'part') + '.';
    tr = upperFirst(name.tr(), 'tr') + ', ' + (board ? 'kartın' : 'parçanın') + ' içinde ' + (twins ? 'öbür ' + names[0] + (many ? ' pinleriyle' : ' piniyle') : listText(names, 'tr') + ' ile') + ' bağlıdır.';
  } else {
    en = upperFirst(name.en) + ' is not joined with any other pin inside the ' + (board ? 'board' : 'part') + '.';
    tr = upperFirst(name.tr(), 'tr') + ', ' + (board ? 'kartın' : 'parçanın') + ' içinde başka bir pine bağlı değildir.';
  }
  if (hole) {
    const h = holeName(hole, diagram);
    en += ' It sits in ' + h.en + '.';
    tr += ' Şu an ' + h.tr('at') + ' duruyor.';
  }
  return {en, tr, holes: [key, ...same.map(n => id + ':' + n)], users: hole ? holeInfo(hole, diagram).users : []};
}

// ------------------------------------------------------------------------------------------------
// The "you need" list and the wiring table
// ------------------------------------------------------------------------------------------------
// How to recognise a part in the box. Resistors, LEDs and jumper wires get their own text below.
const DETAILS = {
  uno: ['with its USB cable', 'USB kablosuyla birlikte'], nano: ['with its USB cable', 'USB kablosuyla birlikte'],
  esp32: ['with a USB cable that carries data', 'veri de taşıyan bir USB kablosuyla'],
  breadboard: ['400 holes, 30 columns', '400 delik, 30 sütun'], 'breadboard-full': ['830 holes, 63 columns', '830 delik, 63 sütun'],
  button: ['four legs', 'dört bacaklı'], rgb: ['four legs, the longest is the common one', 'dört bacaklı, en uzunu ortak bacak'],
  pot: ['10 kΩ, three legs and a knob', '10 kΩ, üç bacaklı, çevirmeli'], ldr: ['module with the pins GND, SIG, VCC', 'GND, SIG, VCC pinli modül'],
  dht11: ['blue plastic grid', 'mavi plastik ızgaralı'], oled: ['0.96 inch, I²C, four pins', '0,96 inç, I²C, dört pinli'],
  pir: ['white dome', 'beyaz kubbeli'], relay: ['blue box on a module', 'modül üstünde mavi kutu'],
  photores: ['LDR, small disc with a wavy line', 'LDR, üstünde kıvrımlı çizgi olan küçük disk'], thermistor: ['NTC 10 kΩ, small bead or disc', 'NTC 10 kΩ, küçük boncuk ya da disk'],
  tmp36: ['black, three legs, “TMP36” on the flat side', 'siyah, üç bacaklı, düz yüzünde “TMP36” yazar'], diode: ['1N4007, black with a silver stripe', '1N4007, siyah, gümüş çizgili'],
  npn: ['PN2222 or S8050, black, three legs', 'PN2222 ya da S8050, siyah, üç bacaklı'], slideswitch: ['three legs', 'üç bacaklı'],
  tilt: ['small can with a ball inside', 'içinde bilye olan küçük silindir'], tm1637: ['TM1637 module, four pins', 'TM1637 modülü, dört pinli'],
  lcd1602: ['16×2 characters, with the I²C board on its back', '16×2 karakter, arkasında I²C kartı var'], matrix8: ['MAX7219 module, five pins', 'MAX7219 modülü, beş pinli'],
  hcsr04: ['HC-SR04, two round silver sensors', 'HC-SR04, iki yuvarlak gümüş algılayıcılı'], joystick: ['module, five pins', 'modül, beş pinli'],
  keypad: ['16 keys, eight-hole plug', '16 tuş, sekiz delikli fiş'], encoder: ['KY-040 module, five pins', 'KY-040 modülü, beş pinli'],
  touch: ['TTP223 module, three pins', 'TTP223 modülü, üç pinli'], irobst: ['module with two small round heads', 'iki küçük yuvarlak başlı modül'],
  sound: ['module with a round microphone', 'yuvarlak mikrofonlu modül'], water: ['board with long metal lines', 'uzun metal çizgili kart'],
  soil: ['fork-shaped probe with its small board', 'çatal biçimli uç ve küçük kartı'], flame: ['module with a dark, LED-shaped head', 'koyu renkli, LED biçimli başı olan modül'],
  gas: ['MQ-2, round metal cap; it gets warm', 'MQ-2, yuvarlak metal başlıklı; çalışırken ısınır'], mpu6050: ['GY-521 module, eight pins', 'GY-521 modülü, sekiz pinli'],
  irrecv: ['VS1838B, with the remote control', 'VS1838B, uzaktan kumandasıyla'], rfid: ['RC522 module, with a card and a tag', 'RC522 modülü, kart ve anahtarlıkla'],
  rtc: ['DS3231 module, with its coin cell', 'DS3231 modülü, düğme piliyle'], servo: ['SG90, three-wire plug', 'SG90, üç kablolu fişli'], motor: ['3–6 V, two wires', '3–6 V, iki kablolu'],
  stepper: ['28BYJ-48 motor and ULN2003 board', '28BYJ-48 motor ve ULN2003 kartı'], l293d: ['16 legs, “L293D” on top', '16 bacaklı, üstünde “L293D” yazar'],
  shift595: ['16 legs, “74HC595” on top', '16 bacaklı, üstünde “74HC595” yazar'], battery9v: ['with its clip', 'başlığıyla birlikte']
};
function detailOf(part) {
  const a = part.attrs || {};
  if (part.type === 'resistor') { const b = bands(a.ohms ?? 220); return pair(b.en.join(', '), b.tr.join(', ')); }
  if (part.type === 'led') return pair('5 mm, long leg = +', '5 mm, uzun bacak = +');
  if (part.type === 'capacitor') return pair('16 V or more, light stripe = −', '16 V ya da üstü, açık renkli çizgi = −');
  if (part.type === 'buzzer') return a.kind === 'active' ? pair('active: beeps by itself on 5 V', 'aktif: 5 V verince kendi öter') : pair('passive: needs tone()', 'pasif: tone() ile öter');
  if (part.type === 'seg7') return a.common === 'anode' ? pair('common anode, ten legs', 'ortak anot, on bacaklı') : pair('common cathode, ten legs', 'ortak katot, on bacaklı');
  if (part.type === 'neopixel') return pair('WS2812B, ' + (a.count ?? 8) + ' LEDs', 'WS2812B, ' + (a.count ?? 8) + ' LED’li');
  const d = DETAILS[part.type] || ['', ''];
  return pair(d[0], d[1]);
}

// What kind of end a wire needs: holes take a pin (male), pins take a socket (female).
// The motor and the battery clip come with their own wires, so no jumper wire is needed there.
const JUMPER_END = {uno: 'male', servo: 'male', keypad: 'male', motor: 'own', battery9v: 'own', esp32: 'female'};
function jumperEnd(key, diagram) {
  const part = findPart(diagram, splitKey(key)[0]);
  return JUMPER_END[part.type] || (seatOf(part) === 'mat' && !isBase(part) ? 'female' : 'male');
}
const JUMPERS = {
  'male-male': {name: pair('jumper wire, male to male', 'jumper kablo, erkek-erkek'), detail: pair('a metal pin at both ends', 'iki ucu da iğneli')},
  'male-female': {name: pair('jumper wire, male to female', 'jumper kablo, erkek-dişi'), detail: pair('a metal pin at one end, a socket at the other', 'bir ucu iğneli, öbür ucu yuvalı')},
  'female-female': {name: pair('jumper wire, female to female', 'jumper kablo, dişi-dişi'), detail: pair('a socket at both ends', 'iki ucu da yuvalı')}
};
/** 'male-male', 'male-female', 'female-female', or null when the part brings its own wire. */
export function jumperKind(wire, diagram) {
  const ends = [jumperEnd(wire.a, diagram), jumperEnd(wire.b, diagram)];
  return ends.includes('own') ? null : ends.sort().reverse().join('-');
}

const GROUP_ORDER = ['board', 'base', 'chip', 'display', 'sensor', 'input', 'motion', 'sound', 'light', 'wireless', 'power', 'passive'];
// Only these properties change what a person has to take out of the box.
const SHOPPING_ATTRS = {led: ['color'], resistor: ['ohms'], capacitor: ['uf'], buzzer: ['kind'], rgb: ['common'], seg7: ['common'], neopixel: ['count', 'shape']};

/** Grouped list: [{type, attrs, count, name:{en,tr}, detail:{en,tr}, ids:[…]}], jumper wires last (type 'jumper'). */
export function partsList(diagram) {
  const rows = new Map();
  for (const part of diagram.parts) {
    const attrs = Object.fromEntries((SHOPPING_ATTRS[part.type] || []).map(k => [k, part.attrs?.[k]]).filter(e => e[1] !== undefined));
    const key = part.type + JSON.stringify(attrs);
    if (!rows.has(key)) {
      const label = (CATALOG[part.type] || CLASSIC[part.type])?.label, short = kindName(part);
      const name = isBoard(part) ? label : part.type === 'stepper' ? pair('stepper motor and driver board', 'step motor ve sürücü kartı') : short;
      rows.set(key, {type: part.type, attrs, count: 0, name: pair(name.en, name.tr), detail: detailOf(part), ids: []});
    }
    const row = rows.get(key);
    row.count++;
    row.ids.push(part.id);
  }
  const order = r => GROUP_ORDER.indexOf((CATALOG[r.type] || CLASSIC[r.type])?.group);
  const list = [...rows.values()].sort((a, b) => order(a) - order(b));
  for (const kind of Object.keys(JUMPERS)) {
    const wires = (diagram.wires || []).filter(w => jumperKind(w, diagram) === kind);
    if (wires.length) list.push({type: 'jumper', attrs: {kind}, count: wires.length, ...JUMPERS[kind], ids: wires.map(w => w.id)});
  }
  return list;
}

/** Rows for a printed wiring table: {id, from:{en,tr}, to:{en,tr}, color, colorName:{en,tr}} */
export function wiringTable(diagram) {
  const cell = key => {
    const name = wireEnd(key, diagram);
    // Hole names stay small: e12, not E12.
    return parseHole(key, diagram)?.row ? pair(name.en, name.tr()) : pair(upperFirst(name.en), upperFirst(name.tr(), 'tr'));
  };
  return (diagram.wires || []).map(w => {
    const c = colorName(w.color);
    return {id: w.id, from: cell(w.a), to: cell(w.b), color: w.color, colorName: pair(c.en, c.tr)};
  });
}
