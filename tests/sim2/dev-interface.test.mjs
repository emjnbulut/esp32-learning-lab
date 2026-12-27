// What the pages use: inputs and states of every part, currents and voltages, single steps, script actions,
// the 2D drawings, warning texts in two languages
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CATALOG, CLASSIC } from '../../dist/sim/catalog.mjs';
import { PARTS, isBreadboard } from '../../dist/sim/circuit.mjs';
import { partSvg, partIcon } from '../../dist/sim/parts-view.mjs';
import { W, WARNINGS_TR } from '../../dist/sim/warnings.mjs';
import { lab, sketch, keys, near, lines } from './dev-kit.mjs';

const ALL = { ...CATALOG, ...CLASSIC };
// The names on the first level of a state description such as '{segs:{A,B}, on:bool}'
function stateKeys(text) {
  let flat = text.slice(1, text.indexOf('}  ') + 1 || undefined).replace(/\}[^}]*$/, ''), before;
  do { before = flat; flat = flat.replace(/\{[^{}]*\}|\[[^[\]]*\]|\([^()]*\)/g, ''); } while (flat !== before);
  return flat.split(',').map(s => s.match(/^\s*([a-z]\w*)/i)?.[1]).filter(Boolean);
}
const VALUES = { range: c => [c.min, c.max], toggle: () => [true, false], press: () => [true, false], keys: c => [c.keys[0], null], remote: () => ['1'], cards: c => [c.cards[0].id, null], turn: () => [2, -1] };

test('every part of the catalogue: state with the promised fields, every control accepted', () => {
  assert.ok(Object.keys(ALL).length > 45);
  for (const [type, entry] of Object.entries(ALL)) {
    if (entry.group === 'base') continue;
    const board = entry.group === 'board', id = board ? (type === 'esp32' ? 'esp' : type) : 'p1';
    const s = board ? lab({}, [], sketch(''), { board: type, ms: 30 }) : lab({ p1: type }, [], sketch(''), { ms: 30 });
    const state = s.state(id);
    assert.ok(state && typeof state === 'object', type + ' has no state');
    // a part without any wire is no mistake: the learner is still building
    assert.deepEqual(keys(s), [], type + ' complains without wires');
    for (const key of stateKeys(entry.state)) assert.ok(key in state, `${type}: state has no "${key}" (${Object.keys(state)})`);
    for (const [key, control] of Object.entries(entry.controls || {})) {
      for (const value of VALUES[control.kind](control)) {
        assert.equal(s.setInput(id, key, value), true, type + '.' + key);
        s.runFor(150); // the motion sensor turns there within 0.1 s
        if (['range', 'toggle', 'press', 'keys', 'cards'].includes(control.kind) && key in s.state(id)) {
          assert.equal(Number(s.state(id)[key]) || s.state(id)[key] || 0, Number(value) || value || 0, `${type}.${key} = ${value}`);
        }
      }
    }
    assert.equal(s.error, null, type);
  }
  assert.equal(lab({}, [], sketch('')).setInput('nobody', 'down', true), false);
  assert.equal(lab({}, [], sketch('')).state('nobody'), null);
});

const LOOP = ['uno:5V r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1'];
test('electric(): 13 mA in every wire of the loop, signed, with voltages', () => {
  const s = lab({ r1: ['resistor', { ohms: 220 }], led1: 'led' }, [...LOOP, 'uno:A0 r1:2'], sketch(''), { ms: 20 });
  const e = s.electric();
  for (const id of ['w0', 'w1', 'w2']) near(e.amps[id] * 1000, 13, 1, id);
  near(e.amps.w0, e.amps.w2, 1e-6);
  near(e.amps.w3, 0, 1e-5);
  near(e.volts['uno:5V'], 5, 0.05);
  near(e.volts['led1:A'], 2.05, 0.15);
  near(e.volts['led1:C'], 0, 0.01);
  near(e.parts.led1, e.amps.w0, 1e-5);
  near(e.parts.r1, e.amps.w0, 1e-5);
  // turned round, the wire says so
  const turned = lab({ r1: ['resistor', { ohms: 220 }], led1: 'led' }, ['r1:1 uno:5V', 'led1:A r1:2', 'uno:GND.1 led1:C'], sketch(''), { ms: 20 }).electric();
  near(turned.amps.w0, -e.amps.w0, 1e-6);
});
test('electric(): parallel wires share the current, an open wire carries none, PWM counts with its share', () => {
  const s = lab({ r1: ['resistor', { ohms: 220 }], led1: 'led', r2: 'resistor' }, [...LOOP, 'uno:5V r1:1', 'uno:5V r2:1'], sketch(''), { ms: 20 });
  const { amps, volts } = s.electric();
  near(amps.w0, amps.w3, 1e-6);
  near((amps.w0 + amps.w3) * 1000, 13, 1);
  assert.equal(amps.w4, 0);
  near(volts['r2:2'], 5, 0.05); // no current, no drop
  const full = lab({ r1: ['resistor', { ohms: 220 }], led1: 'led' }, ['uno:9 r1:1', ...LOOP.slice(1)], sketch('pinMode(9, OUTPUT); digitalWrite(9, HIGH);'), { ms: 20 }).electric();
  const half = lab({ r1: ['resistor', { ohms: 220 }], led1: 'led' }, ['uno:9 r1:1', ...LOOP.slice(1)], sketch('analogWrite(9, 128);'), { ms: 20 }).electric();
  near(half.amps.w0 / full.amps.w0, 0.5, 0.02);
});
test('electric(): the same answer object until something changes', () => {
  const s = lab({ r1: ['resistor', { ohms: 220 }], led1: 'led', b1: 'button' }, ['uno:5V b1:L1', 'b1:R1 r1:1', ...LOOP.slice(1)], sketch(''), { ms: 20 });
  const first = s.electric(), solves = s.solves;
  assert.equal(first.amps.w0, 0);
  s.runFor(50);
  assert.equal(s.electric(), first);
  assert.equal(s.solves, solves); // nothing happened, nothing was calculated
  s.press('b1', true);
  s.runFor(20);
  assert.notEqual(s.electric(), first);
  near(s.electric().amps.w0 * 1000, 13, 1);
});
test('nothing is solved again while the loop only reads the time', () => {
  const s = lab({ r1: 'resistor', led1: 'led' }, LOOP, sketch('pinMode(4, INPUT_PULLUP);', 'static unsigned long t; if (millis() - t > 50) { t = millis(); } digitalRead(4);'), { ms: 100 });
  const { solves } = s;
  s.runFor(1000);
  assert.equal(s.solves, solves);
});

test('stepLine(): one source line at a time, delay() takes its time, waiting loops come back', () => {
  const code = 'int n = 0;\nint twice(int x) {\n  return 2 * x + 1;\n}\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n  digitalWrite(13, LOW);\n  n = twice(n);\n}\n';
  const s = lab({}, [], code), seen = [];
  for (let i = 0; i < 8; i++) seen.push(s.stepLine());
  assert.deepEqual(seen, [1, 6, 9, 10, 11, 12, 3, 9]);
  assert.equal(s.line, 9);
  s.stepLine();
  const t = s.now;
  s.stepLine();
  near((s.now - t) / 1000, 500, 1);
  assert.ok(s.state('uno').led13 > 0.5);
  // while (true); stays on its line: the call returns after the limit instead of hanging
  const stuck = lab({}, [], 'void setup() {\n  while (true);\n}\nvoid loop() {}\n');
  stuck.stepLine(50);
  const from = stuck.now;
  stuck.stepLine(50);
  assert.ok(stuck.now - from <= 51000);
});
test('normal running and stepLine() can be mixed', () => {
  const s = lab({}, [], sketch('Serial.begin(115200);', 'Serial.println("a");\ndelay(10);'));
  s.runFor(100);
  const before = lines(s).length;
  for (let i = 0; i < 6; i++) s.stepLine();
  const between = lines(s).length;
  assert.ok(between > before);
  s.runFor(100);
  assert.ok(lines(s).length >= between + 9);
});

test('script actions: the new form and the old ones', () => {
  const s = lab({ b1: 'button', p1: 'pot' }, ['uno:2 b1:L1', 'b1:R1 uno:GND.1', 'uno:5V p1:VCC', 'uno:GND.1 p1:GND', 'uno:A0 p1:SIG'],
    sketch('Serial.begin(115200); pinMode(2, INPUT_PULLUP);', 'Serial.print(digitalRead(2)); Serial.print(" "); Serial.println((analogRead(A0) + 50) / 100); delay(100);'),
    { ms: 750, actions: [{ at: 50, set: 'b1', key: 'down', value: true }, { at: 150, set: 'p1', key: 'pos', value: 1 }, { at: 350, release: 'b1' }, { at: 450, pot: 'p1', pos: 0 }, { at: 550, press: 'b1' }] });
  assert.deepEqual(lines(s), ['1 5', '0 5', '0 10', '0 10', '1 10', '1 0', '0 0', '0 0']);
});
test('boards: power, the built-in LED and the serial lights', () => {
  const s = lab({}, [], sketch('pinMode(LED_BUILTIN, OUTPUT); digitalWrite(LED_BUILTIN, HIGH); Serial.begin(9600); Serial.print("a long line of text that keeps the light on");'), { ms: 30 });
  const { power, led13, tx, rx } = s.state('uno');
  assert.deepEqual([power, led13 > 0.9, tx > 0, rx > 0], [true, true, true, false]);
  assert.ok(lab({}, [], sketch('pinMode(2, OUTPUT); digitalWrite(2, HIGH);'), { board: 'esp32', ms: 60 }).state('esp').led2 > 0.9);
});

test('the 2D drawings exist for every part, bent legs and both breadboards', () => {
  for (const type of Object.keys(PARTS)) {
    const attrs = PARTS[type].attrs || {}, svg = partSvg({ id: 'x<1', type, x: 10, y: 20, rot: 90, attrs }, { selected: true });
    assert.match(svg, /^<g class="part part-[\w-]+ selected" data-part="x&lt;1" transform="translate\(10 20\) rotate\(90\)">.*<\/g>$/s, type);
    assert.ok(!/NaN|undefined|Infinity/.test(svg), type + ' has a number missing');
    assert.match(partIcon(type), /^<svg viewBox="[-\d. ]+"/);
    if (!isBreadboard(type) && type in CATALOG) for (const [pin] of PARTS[type].pins) assert.ok(type === 'diode' || svg.includes('>' + pin.replace(/\.\w+$/, '') + '<'), type + ' ' + pin);
  }
  assert.match(partSvg({ id: 'r', type: 'resistor', x: 0, y: 0, attrs: { ohms: 220, span: 6 } }), /M0 0H60/);
  assert.notEqual(partSvg({ id: 'b', type: 'breadboard', x: 0, y: 0, attrs: { front: 'a' } }), partSvg({ id: 'b', type: 'breadboard', x: 0, y: 0, attrs: {} }));
});

test('warnings: every text has a Turkish one with the same placeholders, and every text is used', () => {
  const holes = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join();
  const source = ['runtime.mjs', ...fs.readdirSync('dist/sim/devices').map(f => 'devices/' + f), ...fs.readdirSync('dist/sim/libs').map(f => 'libs/' + f)].map(f => fs.readFileSync('dist/sim/' + f, 'utf8')).join('\n');
  assert.ok(Object.keys(W).length >= 45);
  for (const [key, en] of Object.entries(W)) {
    const tr = WARNINGS_TR[en];
    assert.ok(tr && tr !== en, key + ' has no Turkish text');
    assert.equal(holes(tr), holes(en), key);
    assert.ok(new RegExp('\\bW\\.' + key + '\\b').test(source), key + ' is never shown');
  }
});
