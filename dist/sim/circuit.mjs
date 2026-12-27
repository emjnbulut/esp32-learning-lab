// Parts, geometry and nets. 10 units are one breadboard pitch (2.54 mm); every part is placed by its
// anchor (its first pin) and may be rotated in 90° steps. The equation solver lives in solver.mjs.
import { CATALOG } from './catalog.mjs';
import { BOARDS, ESP_SIDES, ESP_GPIO, GPIO_PIN, INPUT_ONLY } from './boards.mjs';
import { solve } from './solver.mjs';

export { ESP_GPIO, GPIO_PIN, INPUT_ONLY, BOARDS, solve };
export const PITCH = 10;

// ---------- breadboards ----------
// Distance of every row from the far edge. On a real board row a is the one next to the person and j is the
// far one. The first version of the lab drew it the other way round, and its missions and saved projects
// depend on that, so the 400-hole board keeps the old order unless it says attrs.front === 'a'.
const RAIL_ROWS = { tp: 0, tn: 10, bp: 160, bn: 170 };
const ROWS_V1 = { a: 30, b: 40, c: 50, d: 60, e: 70, f: 100, g: 110, h: 120, i: 130, j: 140 };
const ROWS_REAL = { a: 140, b: 130, c: 120, d: 110, e: 100, f: 70, g: 60, h: 50, i: 40, j: 30 };
// Power rails have holes in groups of five with one position left out between the groups.
const RAIL_30 = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30];
const RAIL_63 = Array.from({ length: 10 }, (_, group) => [3, 4, 5, 6, 7].map(c => c + group * 6)).flat();

function makeBoard(cols, rails, rows, front) {
  const holes = [], railSet = new Set(rails);
  for (const [row, y] of [...Object.entries({ tp: RAIL_ROWS.tp, tn: RAIL_ROWS.tn }), ...Object.entries(rows), ...Object.entries({ bp: RAIL_ROWS.bp, bn: RAIL_ROWS.bn })]) {
    const rail = row.length === 2;
    for (let c = 1; c <= cols; c++) {
      if (rail && !railSet.has(c)) continue;
      // the joints follow the letters, wherever the row is
      const net = rail ? 'rail-' + row : ('abcde'.includes(row) ? 'top' : 'bot') + c;
      holes.push({ name: row + c, x: (c - 1) * PITCH, y, net, row, col: c });
    }
  }
  return { cols, rails, rows, front, holes, byName: new Map(holes.map(h => [h.name, h])), pins: holes.map(h => [h.name, h.x, h.y]) };
}
const BOARD_V1 = makeBoard(30, RAIL_30, ROWS_V1, 'j'), BOARD_400 = makeBoard(30, RAIL_30, ROWS_REAL, 'a'), BOARD_830 = makeBoard(63, RAIL_63, ROWS_REAL, 'a');
const BREADBOARD_TYPES = new Set(['breadboard', 'breadboard-full']);
export const isBreadboard = part => BREADBOARD_TYPES.has(typeof part === 'string' ? part : part?.type);
// {cols, rails, rows:{a:y…}, front:'a'|'j', holes:[{name,x,y,net,row,col}], byName, pins} of a breadboard part
// (or of a type name: then its default). null for any other part. Always the same object, so it is cheap.
export function breadboardOf(part) {
  const type = typeof part === 'string' ? part : part?.type;
  if (type === 'breadboard-full') return BOARD_830;
  if (type === 'breadboard') return part?.attrs?.front === 'a' ? BOARD_400 : BOARD_V1;
  return null;
}
export const holesOf = part => breadboardOf(part)?.holes || [];
// {name,x,y,net,row,col} of one hole, null if this breadboard has no such hole
export const holeOf = (part, name) => breadboardOf(part)?.byName.get(name) || null;

export const LED_COLORS = {
  red: { vf: 2.0, css: '#ff4d3a' }, green: { vf: 2.1, css: '#3bd16f' }, yellow: { vf: 2.1, css: '#ffd23a' },
  blue: { vf: 2.9, css: '#3d8bff' }, white: { vf: 2.9, css: '#f4f6ff' }, orange: { vf: 2.0, css: '#ff8a2a' }
};

// ---------- parts ----------
// pins: [name, x, y]; box: [x0, y0, x1, y1] for hit testing and layout; links: pins joined inside the part.
// The first group is what the first version of the lab had. Everything else comes from the catalogue.
export const PARTS = {
  esp32: {
    label: 'ESP32 DevKit', box: [-14, -58, 104, 176], links: [['GND.L', 'GND.R']],
    pins: [...ESP_SIDES.left.map((n, i) => [n, 0, i * PITCH]), ...ESP_SIDES.right.map((n, i) => [n, 90, i * PITCH])]
  },
  breadboard: { label: 'Breadboard', pins: BOARD_V1.pins, box: [-14, -12, 304, 182] },
  led: { label: 'LED', pins: [['A', 0, 0], ['C', 10, 0]], box: [-6, -38, 16, 4], attrs: { color: 'red' } },
  resistor: { label: 'Resistor', pins: [['1', 0, 0], ['2', 30, 0]], box: [-3, -6, 33, 6], attrs: { ohms: 220 }, span: 3 },
  button: {
    label: 'Push button', box: [-5, -3, 25, 33], attrs: { bounce: true }, links: [['L1', 'L2'], ['R1', 'R2']],
    pins: [['L1', 0, 0], ['R1', 20, 0], ['L2', 0, 30], ['R2', 20, 30]]
  },
  pot: { label: 'Potentiometer', pins: [['GND', 0, 0], ['SIG', 10, 0], ['VCC', 20, 0]], box: [-12, -42, 32, 4], attrs: { ohms: 10000, pos: 0.5 } },
  rgb: { label: 'RGB LED', pins: [['R', 0, 0], ['COM', 10, 0], ['G', 20, 0], ['B', 30, 0]], box: [-4, -40, 34, 4], attrs: { common: 'cathode' } },
  buzzer: { label: 'Buzzer', pins: [['-', 0, 0], ['+', 20, 0]], box: [-12, -34, 32, 4], attrs: {} },
  ldr: { label: 'LDR light sensor', pins: [['GND', 0, 0], ['SIG', 10, 0], ['VCC', 20, 0]], box: [-10, -42, 30, 4], attrs: { light: 0.5 } },
  dht11: { label: 'DHT11 sensor', pins: [['VCC', 0, 0], ['DATA', 10, 0], ['GND', 20, 0]], box: [-8, -44, 28, 4], attrs: { temp: 24, hum: 50 } },
  oled: { label: 'OLED display', pins: [['GND', 0, 0], ['VCC', 10, 0], ['SCL', 20, 0], ['SDA', 30, 0]], box: [-16, -54, 46, 4], attrs: {} },
  pir: { label: 'PIR motion sensor', pins: [['VCC', 0, 0], ['OUT', 10, 0], ['GND', 20, 0]], box: [-10, -44, 30, 4], attrs: { motion: false } },
  relay: { label: 'Relay module', pins: [['VCC', 0, 0], ['GND', 10, 0], ['IN', 20, 0]], box: [-10, -46, 30, 4], attrs: { activeLow: true } }
};
for (const [type, entry] of Object.entries(CATALOG)) {
  PARTS[type] = {
    label: entry.label.en, box: entry.box, seat: entry.seat, group: entry.group,
    pins: isBreadboard(type) ? breadboardOf(type).pins : entry.pins,
    ...(entry.attrs ? { attrs: entry.attrs } : {}), ...(entry.links ? { links: entry.links } : {}),
    ...(entry.pinsFor ? { pinsFor: entry.pinsFor, span: entry.attrs?.span || 3 } : {})
  };
}

// Length of a bendable part (resistor, diode) in holes; null for everything else.
export function spanOf(part) {
  const def = PARTS[part.type];
  if (!def?.span) return null;
  return Math.max(1, Math.min(12, Math.round(Number(part.attrs?.span)) || def.span));
}
const spanPins = new Map(); // 'resistor:5' -> pins, so that asking again costs nothing
// The pins of this very part (always the same array for the same shape). Use it instead of PARTS[type].pins
// wherever a resistor, a diode or a breadboard can appear.
export function pinsOf(part) {
  const board = breadboardOf(part);
  if (board) return board.pins;
  const def = PARTS[part.type];
  const span = spanOf(part);
  if (span === null || span === def.span) return def.pins;
  const key = part.type + ':' + span;
  if (!spanPins.has(key)) spanPins.set(key, [def.pins[0], [def.pins[1][0], span * PITCH, 0]]);
  return spanPins.get(key);
}
// Footprint of this very part before rotation
export function boxOf(part) {
  const def = PARTS[part.type];
  const span = spanOf(part);
  if (span === null || span === def.span) return def.box;
  const [x0, y0, x1, y1] = def.box;
  return [x0, y0, x1 + (span - def.span) * PITCH, y1];
}

export function rotatePt(x, y, rot) {
  switch (((rot || 0) % 360 + 360) % 360) {
    case 90: return [-y, x];
    case 180: return [-x, -y];
    case 270: return [y, -x];
    default: return [x, y];
  }
}
export function pinPos(part, name) {
  const pin = isBreadboard(part) ? holeOf(part, name) : pinsOf(part).find(p => p[0] === name);
  if (!pin) return null;
  const [x, y] = isBreadboard(part) ? rotatePt(pin.x, pin.y, part.rot) : rotatePt(pin[1], pin[2], part.rot);
  return [part.x + x, part.y + y];
}
export function partPins(part) {
  return pinsOf(part).map(([name, x, y]) => {
    const [rx, ry] = rotatePt(x, y, part.rot);
    return { name, x: part.x + rx, y: part.y + ry };
  });
}
// "bb:e10" style anchors used by lesson authors
export function holePos(bb, name) {
  const hole = holeOf(bb, name);
  if (!hole) throw new Error('No breadboard hole ' + name);
  const [x, y] = rotatePt(hole.x, hole.y, bb.rot);
  return [bb.x + x, bb.y + y];
}
export function resolveDiagram(diagram) {
  const parts = diagram.parts.map(p => ({ rot: 0, attrs: {}, ...p, attrs: { ...(PARTS[p.type].attrs || {}), ...(p.attrs || {}) } }));
  for (const part of parts) {
    if (!part.at) continue;
    const [ref, hole] = part.at.split(':');
    [part.x, part.y] = holePos(parts.find(q => q.id === ref), hole);
    delete part.at;
  }
  return { parts, wires: (diagram.wires || []).map(w => ({ ...w })) };
}

// ---------- nets ----------
class DisjointSets {
  constructor() { this.parent = new Map(); }
  find(x) {
    let root = x;
    while (this.parent.has(root) && this.parent.get(root) !== root) root = this.parent.get(root);
    if (!this.parent.has(root)) this.parent.set(root, root);
    for (let c = x; c !== root;) {
      const next = this.parent.get(c);
      this.parent.set(c, root);
      c = next;
    }
    return root;
  }
  union(a, b) {
    const ra = this.find(a), rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}
const place = (x, y) => Math.round(x) + ',' + Math.round(y);
// find(pinKey) names the net a pin belongs to; onHole tells which breadboard hole a part leg stands in.
// With {wires:false} the wires are left out: only strips, legs in holes and joints inside the parts count.
export function buildNets(diagram, { wires = true } = {}) {
  const sets = new DisjointSets();
  const key = (id, pin) => id + ':' + pin;
  const holeAt = new Map();
  for (const bb of diagram.parts) {
    if (!isBreadboard(bb)) continue;
    for (const h of holesOf(bb)) {
      sets.union(key(bb.id, h.name), bb.id + '#' + h.net);
      const [x, y] = rotatePt(h.x, h.y, bb.rot);
      holeAt.set(place(bb.x + x, bb.y + y), key(bb.id, h.name));
    }
  }
  const onHole = {};
  for (const part of diagram.parts) {
    if (isBreadboard(part)) continue;
    for (const pin of partPins(part)) {
      const hole = holeAt.get(place(pin.x, pin.y));
      if (!hole) continue;
      sets.union(key(part.id, pin.name), hole);
      onHole[key(part.id, pin.name)] = hole;
    }
    for (const [a, b] of PARTS[part.type].links || []) sets.union(key(part.id, a), key(part.id, b));
  }
  if (wires) for (const w of diagram.wires) sets.union(w.a, w.b);
  return { find: k => sets.find(k), onHole };
}
