// Tools for the people who write guided projects (dist/content/builds/*.mjs).
//
//   D(parts, wires)        a checked diagram: throws with a clear message if something cannot be built on a real desk
//   UNO, NANO, ESP         boards at their usual place; BB, BBL: breadboards with 30 and 63 columns
//   mat(id, type, col, row, extra)   a part that lies on the mat, above or below the breadboard
//   validateBuild(build)   list of problems of a whole project (empty = fine)
//   stripMarkers(code), chunksOf(build)   the sketch without its //@ markers, and its chunks with line numbers
//
// A typical project:
//   diagram: D(
//     [UNO, BB, {id: 'r1', type: 'resistor', at: 'bb:a12', attrs: {ohms: 220}}, {id: 'led1', type: 'led', at: 'bb:e15'}, mat('servo1', 'servo', 20, 'below')],
//     [{id: 'w1', a: 'uno:9', b: 'bb:b12', color: 'yellow'}, …])
import {CATALOG, CLASSIC, WIRE_COLORS} from '../sim/catalog.mjs';
import {PARTS, pinsOf, boxOf, partPins, resolveDiagram, rotatePt} from '../sim/circuit.mjs';
import {BOARDS} from '../sim/boards.mjs';
import {diagnose} from '../sim/doctor.mjs';
import {holeMap, holesInStrip, isBase, legHoles, listText, parseHole, splitKey} from './wording.mjs';

// ------------------------------------------------------------------------------------------------
// Layout
// ------------------------------------------------------------------------------------------------
// 10 units = one hole. The breadboard is the fixed point; the board stands at its left with 40 units (1 cm) between them.
const GAP = 40, BB_X = 160;

/** Breadboard with 30 columns, row a near the person like a real one. */
export const BB = Object.freeze({id: 'bb', type: 'breadboard', x: BB_X, y: 0, attrs: {front: 'a'}});
/** Breadboard with 63 columns. Same id, so a project can change its breadboard without touching the hole names. */
export const BBL = Object.freeze({id: 'bb', type: 'breadboard-full', x: BB_X, y: 0});
/** Uno, turned so that pins 0–13 look at the breadboard and the USB socket points away from the person. */
export const UNO = Object.freeze({id: 'uno', type: 'uno', x: 104, y: -38, rot: 90});
/** ESP32 DevKit; it is too wide for a breadboard, so it lies beside it, USB socket towards the person. */
export const ESP = Object.freeze({id: 'esp', type: 'esp32', x: 2, y: 26});
/** Nano across the gap of the breadboard, USB socket to the left: D12…TX1 in g1–g15, D13…VIN in c1–c15. */
export const NANO = Object.freeze({id: 'nano', type: 'nano', at: 'bb:g15', rot: 90});

const infoOf = type => CATALOG[type] || CLASSIC[type];
const rect = (box, x, y, rot) => {
  const [ax, ay] = rotatePt(box[0], box[1], rot), [bx, by] = rotatePt(box[2], box[3], rot);
  return [x + Math.min(ax, bx), y + Math.min(ay, by), x + Math.max(ax, bx), y + Math.max(ay, by)];
};
/** Footprint of a placed part on the bench: [x0, y0, x1, y1] */
export const footprint = part => rect(boxOf(part), part.x, part.y, part.rot);

// Displays and key fields are read by the person, so they stay upright even if their pins look away from the breadboard.
const UPRIGHT = new Set(['tm1637', 'lcd1602', 'matrix8', 'keypad', 'neopixel', 'joystick', 'encoder']);
const ROW_DEPTH = 160;

/**
 * A part on the mat. `col`: breadboard column above or below which its leftmost pin lies. `row`: 'below' (between the
 * breadboard and the person) or 'above'; 1, 2, … for further rows below, −1, −2, … above. The pins look at the breadboard
 * (except for displays and key fields, which stay upright). `extra` adds attrs or replaces rot, x and y.
 */
export function mat(id, type, col, row = 'below', extra = {}) {
  if (!PARTS[type]) throw new Error('mat("' + id + '"): unknown part type "' + type + '"');
  if (infoOf(type)?.seat !== 'mat') throw new Error('mat("' + id + '"): ' + type + ' stands in the breadboard, place it with at:"bb:…"');
  const line = row === 'below' ? 1 : row === 'above' ? -1 : row, draft = {type, attrs: extra.attrs || {}}, box = boxOf(draft), pins = pinsOf(draft);
  if (!Number.isInteger(line) || line === 0) throw new Error('mat("' + id + '"): row must be "below", "above" or a whole number other than 0');
  const board = rect(PARTS.breadboard.box, BB.x, BB.y, 0);
  let rot = extra.rot;
  if (rot === undefined) {
    const pinY = pins.reduce((sum, p) => sum + p[2], 0) / pins.length, pinsAtBottom = pinY > (box[1] + box[3]) / 2;
    rot = UPRIGHT.has(type) || pinsAtBottom === line < 0 ? 0 : 180;
  }
  const at = rect(box, 0, 0, rot), left = Math.min(...pins.map(p => rotatePt(p[1], p[2], rot)[0])), further = (Math.abs(line) - 1) * ROW_DEPTH;
  const x = BB.x + (col - 1) * 10 - left, y = line > 0 ? board[3] + GAP + further - at[1] : board[1] - GAP - further - at[3];
  return {id, type, x, y, rot, ...extra};
}

// ------------------------------------------------------------------------------------------------
// D: a diagram that can really be built
// ------------------------------------------------------------------------------------------------
/** resolveDiagram plus checks. Throws one Error that lists every problem. */
export function D(parts, wires = []) {
  const problems = [], names = new Map();
  for (const item of [...parts, ...wires]) {
    const what = item.type ? 'part' : 'wire';
    if (!item.id) { problems.push(what === 'part' ? 'a part of type ' + item.type + ' has no id' : 'the wire ' + item.a + ' → ' + item.b + ' has no id'); continue; }
    if (names.has(item.id)) problems.push('the id "' + item.id + '" is used twice (' + names.get(item.id) + ' and ' + what + ')');
    names.set(item.id, what);
  }
  for (const p of parts) checkPart(p, parts, problems);
  if (problems.length) fail(problems);

  // Row a near the person: the order of a real breadboard. Only the old missions use the other one.
  const real = parts.map(p => (p.type === 'breadboard' && !p.attrs?.front ? {...p, attrs: {...p.attrs, front: 'a'}} : p));
  const diagram = resolveDiagram({parts: real, wires});
  for (const w of diagram.wires) checkWire(w, diagram, problems);
  if (problems.length) fail(problems);
  checkHoles(diagram, problems);
  checkSpace(diagram, problems);
  if (problems.length) fail(problems);
  return diagram;
}
function fail(problems) { throw new Error('This diagram cannot be built:\n- ' + problems.join('\n- ')); }

function checkPart(part, parts, problems) {
  const name = 'part "' + part.id + '"', info = infoOf(part.type);
  if (!PARTS[part.type] || !info) return problems.push(name + ': unknown type "' + part.type + '"');
  if (part.rot !== undefined && ![0, 90, 180, 270].includes(part.rot)) problems.push(name + ': rot must be 0, 90, 180 or 270');
  for (const [key, edit] of Object.entries(info.edit || {})) {
    const value = part.attrs?.[key];
    if (value === undefined) continue;
    if (edit.kind === 'choice' && !edit.options.includes(value)) problems.push(name + ': ' + key + ' "' + value + '" is not one of ' + edit.options.join(', '));
    if (edit.kind === 'number' && !(value >= edit.min && value <= edit.max)) problems.push(name + ': ' + key + ' must be between ' + edit.min + ' and ' + edit.max);
  }
  if (part.at !== undefined) {
    const [ref, hole] = String(part.at).split(':'), bb = parts.find(p => p.id === ref);
    if (!bb || !isBase(bb)) problems.push(name + ': at "' + part.at + '" needs a breadboard with the id "' + ref + '"');
    else if (!pinsOf(bb).some(p => p[0] === hole)) problems.push(name + ': there is no hole "' + hole + '" on this breadboard' + railHint(hole, bb));
  } else if (typeof part.x !== 'number' || typeof part.y !== 'number') problems.push(name + ': needs at:"bb:…" or x and y');
}

/** Rails have gaps between their groups of five holes: say which rail holes are near. */
function railHint(hole, bb) {
  const m = String(hole).match(/^(tp|tn|bp|bn)(\d+)$/);
  if (!m) return ' (holes are called a1 … j' + (bb.type === 'breadboard' ? 30 : 63) + ', rails tp, tn, bp, bn)';
  const near = pinsOf(bb).filter(p => p[0].startsWith(m[1])).map(p => Number(p[0].slice(2))).sort((a, b) => Math.abs(a - m[2]) - Math.abs(b - m[2])).slice(0, 2);
  return ' (the rails have gaps; the nearest holes are ' + near.map(n => m[1] + n).join(' and ') + ')';
}

function checkWire(wire, diagram, problems) {
  const name = 'wire "' + wire.id + '"';
  for (const key of [wire.a, wire.b]) {
    if (typeof key !== 'string' || !key.includes(':')) { problems.push(name + ': "' + key + '" is not a pin, write part:pin'); continue; }
    const [id, pin] = splitKey(key), part = diagram.parts.find(p => p.id === id);
    if (!part) problems.push(name + ': there is no part "' + id + '"');
    else if (!pinsOf(part).some(p => p[0] === pin)) problems.push(name + ': "' + id + '" has no pin "' + pin + '"' + (isBase(part) ? railHint(pin, part) : ' (it has ' + pinsOf(part).map(p => p[0]).join(', ') + ')'));
    else if (infoOf(part.type).seat === 'bb') problems.push(name + ': ' + key + ' stands in the breadboard; end the wire in a hole of the same column');
  }
  if (wire.a === wire.b) problems.push(name + ' starts and ends at the same pin');
  if (!WIRE_COLORS[wire.color]) problems.push(name + ': color must be one of ' + Object.keys(WIRE_COLORS).join(', '));
}

function checkHoles(diagram, problems) {
  const users = new Map(), at = holeMap(diagram), use = (key, who) => users.set(key, [...(users.get(key) || []), who]);
  for (const part of diagram.parts) {
    if (infoOf(part.type).seat !== 'bb') continue;
    const legs = legHoles(part, diagram, at), out = legs.filter(l => !l.hole).map(l => l.pin);
    if (out.length) problems.push('part "' + part.id + '": ' + listText(out, 'en') + (out.length > 1 ? ' are' : ' is') + ' not in a hole' + (part.type === 'button' || /l293d|shift595|seg7|nano/.test(part.type) ? ' (it has to sit across the middle gap)' : ''));
    for (const l of legs) if (l.hole) use(l.hole, part.id);
  }
  // A chip beside the gap or a resistor along one column fits into the holes, but its legs are joined there.
  for (const f of diagnose({parts: diagram.parts, wires: []})) if (f.code === 'part-bridged') problems.push('part "' + f.parts[0] + '": ' + f.text.en);
  for (const w of diagram.wires) { use(w.a, w.id); use(w.b, w.id); }
  const all = new Set(users.keys());
  for (const [key, who] of users) {
    if (who.length < 2) continue;
    const together = listText(who.map(w => '"' + w + '"'), 'en');
    if (parseHole(key, diagram)) {
      const free = holesInStrip(key, diagram).filter(k => !all.has(k)).slice(0, 3);
      problems.push(together + ' share the hole ' + key + (free.length ? '; free holes of the same group: ' + free.join(', ') : '; this group has no free hole left'));
    } else {
      const part = diagram.parts.find(p => p.id === splitKey(key)[0]), gnd = BOARDS[part.type]?.gnd.map(g => part.id + ':' + g).filter(g => !all.has(g)) || [];
      problems.push(together + ' share ' + key + ', but one pin takes one wire' + (/GND/.test(key) && gnd.length ? '; free GND pins: ' + gnd.join(', ') : '; bring it to a rail and start there'));
    }
  }
}

/** Things that lie on the mat must not lie on each other. */
function checkSpace(diagram, problems) {
  const lying = diagram.parts.filter(p => infoOf(p.type).seat === 'mat').map(part => ({part, box: footprint(part)}));
  lying.forEach((a, i) => lying.slice(i + 1).forEach(b => {
    const wide = Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]), deep = Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]);
    if (wide > 0 && deep > 0) problems.push('"' + a.part.id + '" and "' + b.part.id + '" lie on top of each other (move one by ' + Math.ceil(Math.min(wide, deep)) + ' units or use another column or row)');
  }));
}

// ------------------------------------------------------------------------------------------------
// Sketch and chunks
// ------------------------------------------------------------------------------------------------
const MARKER = /^\s*\/\/@\s*(\S*)\s*$/;

/** The sketch as the person sees it: without the lines that only mark where a chunk starts. */
export const stripMarkers = code => String(code).split('\n').filter(line => !/^\s*\/\/@/.test(line)).join('\n');

/**
 * The chunks of the finished sketch, in order: [{id, text, startLine, endLine}], lines counted from 1 in stripMarkers(code).
 * Lines above the first marker belong to no chunk.
 */
export function chunksOf(build) {
  const chunks = [];
  let line = 0;
  for (const raw of String(build.code).split('\n')) {
    const marker = raw.match(MARKER);
    if (marker) { chunks.push({id: marker[1], text: [], startLine: line + 1, endLine: line}); continue; }
    line++;
    const chunk = chunks[chunks.length - 1];
    if (!chunk) continue;
    chunk.text.push(raw);
    chunk.endLine = line;
  }
  return chunks.map(c => ({...c, text: c.text.join('\n')}));
}

// ------------------------------------------------------------------------------------------------
// validateBuild
// ------------------------------------------------------------------------------------------------
const MAX_LINE = 72;
const NO_GO = [
  [/\b(simply|just|easy|easily)\b/i, 'does not use the words simply, just and easy'], [/!\s*!/, 'has no exclamation marks in a row'],
  [/\p{Extended_Pictographic}/u, 'has no emoji']
];

/** Checks a guided project against docs/V2_SPEC.md. Returns a list of sentences; an empty list means everything is fine. */
export function validateBuild(build, {warnings = false} = {}) {
  const problems = [], say = text => problems.push(text);
  if (!build || typeof build !== 'object') return ['the project is not an object'];
  const list = key => (Array.isArray(build[key]) ? build[key] : (build[key] === undefined || say(key + ' must be a list'), []));

  const text = (where, value) => {
    for (const lang of ['en', 'tr']) {
      const t = value?.[lang];
      if (typeof t !== 'string' || !t.trim()) { say(where + ': the ' + (lang === 'en' ? 'English' : 'Turkish') + ' text is missing'); continue; }
      for (const [bad, rule] of NO_GO) if (bad.test(t)) say(where + ' (' + lang + '): the site ' + rule + ': "' + t.match(bad)[0].trim() + '"');
    }
    if (value?.en && value.en === value.tr && value.en.split(' ').length > 3) say(where + ': the Turkish text is the English one');
  };

  // ---------- head ----------
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(build.id || '')) say('id: use small letters, digits and hyphens');
  if (!BOARDS[build.board]) say('board: must be one of ' + Object.keys(BOARDS).join(', '));
  if (![1, 2, 3].includes(build.level)) say('level: must be 1, 2 or 3');
  if (!(build.minutes > 0)) say('minutes: is missing');
  text('title', build.title);
  text('tagline', build.tagline);
  if (list('learn').length !== 3) say('learn: needs exactly three entries');
  list('learn').forEach((t, i) => text('learn ' + (i + 1), t));

  // ---------- diagram and steps ----------
  const diagram = build.diagram;
  if (!Array.isArray(diagram?.parts) || !Array.isArray(diagram?.wires)) return [...problems, 'diagram: is missing (use D([parts], [wires]))'];
  const boards = diagram.parts.filter(p => BOARDS[p.type]), ids = new Set([...diagram.parts, ...diagram.wires].map(x => x.id));
  if (boards.length !== 1 || boards[0].type !== build.board) say('diagram: needs exactly one board of the type ' + build.board);
  for (const p of diagram.parts) if (p.type === 'breadboard' && p.attrs?.front !== 'a') say('diagram: breadboard "' + p.id + '" has no front:"a" (its rows are mirrored); build the diagram with D()');
  checkSteps(build, diagram, list('steps'), text, say);
  for (const f of diagnose(diagram)) if (f.level === 'error' || (warnings && f.level === 'warn')) say('diagram (' + f.code + '): ' + f.text.en);
  const focus = (where, value) => {
    if (value === undefined) return;
    if (!Array.isArray(value)) return say(where + ': focus must be a list of ids');
    for (const id of value) if (!ids.has(id)) say(where + ': focus "' + id + '" is not in the diagram');
  };

  // ---------- code ----------
  if (typeof build.code !== 'string' || !build.code.trim()) return [...problems, 'code: is missing'];
  const code = stripMarkers(build.code), lines = code.split('\n'), chunks = chunksOf(build), first = build.code.split('\n').findIndex(l => MARKER.test(l));
  lines.forEach((l, i) => {
    if (l.length > MAX_LINE) say('code line ' + (i + 1) + ': ' + l.length + ' characters, at most ' + MAX_LINE + ' fit: ' + l.trim().slice(0, 40) + '…');
    if (l.includes('\t')) say('code line ' + (i + 1) + ': has a tab, indent with two spaces');
  });
  for (const fn of ['setup', 'loop']) if (!new RegExp('\\bvoid\\s+' + fn + '\\s*\\(').test(code)) say('code: has no ' + fn + '()');
  checkChunks(list('chunks'), chunks, first < 0 ? [] : build.code.split('\n').slice(0, first), {text, say, focus});
  list('tune').forEach((t, i) => checkTune(t, 'tune ' + (t.name || i + 1), code, {text, say}));

  // ---------- after the build ----------
  if (!list('play').length) say('play: needs at least one thing to try');
  list('play').forEach((p, i) => {
    text('play ' + (i + 1), p.do);
    if (typeof p.check !== 'function') say('play ' + (i + 1) + ': check must be a function');
  });
  if (!(build.script?.ms > 0)) say('script: needs ms, the length of the automatic test');
  list('challenges').forEach((c, i) => { text('challenge ' + (i + 1), c); if (c.hint) text('challenge ' + (i + 1) + ' hint', c.hint); });
  list('trouble').forEach((t, i) => { text('trouble ' + (i + 1) + ' question', t.q); text('trouble ' + (i + 1) + ' answer', t.a); focus('trouble ' + (i + 1), t.focus); });
  return problems;
}

function checkSteps(build, diagram, steps, text, say) {
  if (!steps.length) return say('steps: are missing');
  const seen = new Map(), stepIds = new Set(), partIds = new Set(diagram.parts.map(p => p.id)), wireIds = new Set(diagram.wires.map(w => w.id));
  steps.forEach((step, index) => {
    const where = 'step "' + (step.id || index + 1) + '"';
    if (!step.id) say(where + ': has no id');
    if (stepIds.has(step.id)) say(where + ': this id is used twice');
    stepIds.add(step.id);
    text(where + ' title', step.title);
    text(where + ' why', step.why);
    if (step.tip) text(where + ' tip', step.tip);
    if (!step.parts?.length && !step.wires?.length) say(where + ': places nothing');
    for (const [ids, known, what] of [[step.parts, partIds, 'part'], [step.wires, wireIds, 'wire']]) {
      for (const id of ids || []) {
        if (!known.has(id)) say(where + ': there is no ' + what + ' "' + id + '" in the diagram');
        else if (seen.has(id)) say(where + ': ' + what + ' "' + id + '" was already placed in step ' + (seen.get(id) + 1));
        else seen.set(id, index);
      }
    }
  });
  for (const id of [...partIds, ...wireIds]) if (!seen.has(id)) say('steps: "' + id + '" is in no step');
  // Nobody can plug something into a thing that is not there yet.
  const at = holeMap(diagram);
  const after = (id, needs, what) => { if (seen.has(id) && seen.has(needs) && seen.get(needs) > seen.get(id)) say('step ' + (seen.get(id) + 1) + ': ' + what + ' "' + id + '" needs "' + needs + '", which only comes in step ' + (seen.get(needs) + 1)); };
  for (const p of diagram.parts) for (const bb of new Set(legHoles(p, diagram, at).filter(l => l.hole).map(l => splitKey(l.hole)[0]))) after(p.id, bb, 'part');
  for (const w of diagram.wires) for (const id of new Set([w.a, w.b].map(k => splitKey(k)[0]))) after(w.id, id, 'wire');
}

function checkChunks(chunks, inCode, above, {text, say, focus}) {
  if (above.some(l => l.trim())) say('code: there are lines above the first //@ marker, they belong to no chunk');
  if (!inCode.length) say('code: has no //@ markers');
  const byId = new Map(inCode.map(c => [c.id, c])), ids = chunks.map(c => c.id);
  if (byId.size < inCode.length) say('code: a //@ marker is used twice');
  for (const c of inCode) {
    if (!c.id) say('code: a //@ marker has no name');
    else if (!ids.includes(c.id)) say('chunks: "' + c.id + '" is marked in the code but not described');
    if (!c.text.trim()) say('chunks: "' + c.id + '" is empty');
  }
  if (new Set(ids).size < ids.length) say('chunks: an id is used twice');
  for (const chunk of chunks) {
    const where = 'chunk "' + chunk.id + '"', code = byId.get(chunk.id);
    text(where + ' title', chunk.title);
    text(where + ' explain', chunk.explain);
    focus(where, chunk.focus);
    if (!code) { say(where + ': there is no //@ ' + chunk.id + ' in the code'); continue; }
    (chunk.gaps || []).forEach((gap, i) => {
      const at = where + ' gap ' + (i + 1), nth = gap.nth ?? 1, found = gap.text ? code.text.split(gap.text).length - 1 : 0;
      if (!gap.text) say(at + ': has no text');
      else if (!found) say(at + ': "' + gap.text + '" is not in this chunk');
      else if (!(nth >= 1 && nth <= found)) say(at + ': "' + gap.text + '" is there ' + found + ' times, nth ' + nth + ' does not exist');
      text(at + ' hint', gap.hint);
      if (gap.accept && !(Array.isArray(gap.accept) && gap.accept.includes(gap.text))) say(at + ': accept must be a list that contains "' + gap.text + '"');
    });
  }
  const order = ids.filter(id => byId.has(id));
  if (order.join() !== inCode.map(c => c.id).filter(id => ids.includes(id)).join()) say('chunks: are not in the order of the code');
}

function checkTune(tune, where, code, {text, say}) {
  text(where + ' label', tune.label);
  const name = String(tune.name).replace(/[^\w]/g, ''), m = code.match(new RegExp('(?:\\bconst\\s+[\\w ]+\\s' + name + '\\s*=|^\\s*#define\\s+' + name + '\\s)\\s*(-?[\\d.]+)', 'm'));
  if (!m) return say(where + ': the code has no constant with this name and a plain number');
  const value = Number(m[1]), {min, max, step} = tune;
  if (!(min < max) || !(step > 0)) return say(where + ': needs min < max and a step above 0');
  if (value < min || value > max) say(where + ': the value in the code, ' + value + ', is outside ' + min + '–' + max);
  const steps = (value - min) / step;
  if (Math.abs(steps - Math.round(steps)) > 1e-6) say(where + ': the value in the code, ' + value + ', cannot be reached from ' + min + ' in steps of ' + step);
}

// ------------------------------------------------------------------------------------------------
// Short forms for project files
// ------------------------------------------------------------------------------------------------
/** L('Next', 'İleri'): one text in both languages. */
export const L = (en, tr) => ({en, tr});
/** wires('w-5v uno:5V bb:bp2 red', …): the wire list of a diagram. */
export const wires = (...lines) => lines.map(line => { const [id, a, b, color] = line.trim().split(/\s+/); return {id, a, b, color}; });
/** at('led1', 'led', 'd15', {color: 'red'}): a part that stands in the breadboard. */
export const at = (id, type, hole, attrs, extra) => ({id, type, at: 'bb:' + hole, ...(attrs ? {attrs} : {}), ...extra});
