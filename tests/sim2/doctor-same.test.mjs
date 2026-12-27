// sameCircuit(): what counts as the same circuit, and what does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveDiagram} from '../../dist/sim/circuit.mjs';
import {UNO, BB, BBL, ESP, NANO, mat} from '../../dist/content/kit.mjs';
import {sameCircuit, diagnose, partOk, connectionOk} from '../../dist/sim/doctor.mjs';

const wire = (id, a, b, color = 'yellow') => ({id, a, b, color}), part = (id, type, at, more = {}) => ({id, type, at, ...more});
const uno = (parts, wires) => resolveDiagram({parts: [UNO, BB, ...parts], wires});
const R = (id, at, ohms = 220, more = {}) => part(id, 'resistor', at, {attrs: {ohms}, ...more}), LED = (id, at, color = 'red', more = {}) => part(id, 'led', at, {attrs: {color}, ...more});
const VCC = wire('v', 'uno:5V', 'bb:tp3', 'red'), GND = wire('g', 'uno:GND.2', 'bb:tn3', 'black');

const blink = uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [GND, wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9')]);
const button = uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', 'bb:j14'), wire('k', 'bb:a16', 'bb:tn16')]);
const sensor = uno([part('u', 'hcsr04', 'bb:e10')], [VCC, GND, wire('p', 'bb:a10', 'bb:tp10'), wire('q', 'bb:a13', 'bb:tn14'), wire('t', 'uno:7', 'bb:a11'), wire('e', 'uno:8', 'bb:a12')]);
const two = uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8'), R('r2', 'bb:c15'), LED('led2', 'bb:d18', 'green')], [GND, wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9'), wire('s2', 'uno:10', 'bb:a15'), wire('k2', 'bb:a19', 'bb:tn20')]);

const SAME = {
  'other holes of the same columns': [blink, uno([R('r1', 'bb:b5'), LED('led1', 'bb:e8')], [GND, wire('s', 'uno:9', 'bb:d5'), wire('k', 'bb:b9', 'bb:tn24')])],
  'a whole circuit further to the right and in the other half': [blink, uno([R('r1', 'bb:g15'), LED('led1', 'bb:h18')], [GND, wire('s', 'uno:9', 'bb:j15'), wire('k', 'bb:j19', 'bb:tn20')])],
  'another GND pin of the board': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [wire('g', 'uno:GND.1', 'bb:tn3'), wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9')])],
  'straight to GND without the rail': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'uno:GND.3')])],
  'the rail at the bottom instead of the one at the top': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [wire('g', 'uno:GND.2', 'bb:bn3'), wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:bn9')])],
  'resistor turned round': [blink, uno([R('r1', 'bb:c8', 220, {rot: 180}), LED('led1', 'bb:d8')], [GND, wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9')])],
  'other ids, other order, wires drawn the other way': [blink, resolveDiagram({parts: [BB, LED('x', 'bb:d8'), R('y', 'bb:c5'), {...UNO, id: 'board'}], wires: [wire('3', 'bb:tn9', 'bb:a9'), wire('2', 'bb:a5', 'board:9'), wire('1', 'bb:tn3', 'board:GND.2')]})],
  'a long breadboard': [blink, resolveDiagram({parts: [UNO, BBL, R('r1', 'bb:c5'), LED('led1', 'bb:d8')], wires: blink.wires})],
  'button: the leg opposite': [button, uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', 'bb:a14'), wire('k', 'bb:j16', 'bb:tn16')])],
  'button: the two sides changed': [button, uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', 'bb:j16'), wire('k', 'bb:a14', 'bb:tn14')])],
  'button turned by half a turn': [button, uno([part('b', 'button', 'bb:e16', {rot: 180})], [GND, wire('s', 'uno:2', 'bb:j14'), wire('k', 'bb:a16', 'bb:tn16')])],
  'two equal resistors changed places': [two, uno([R('r2', 'bb:c5'), LED('led1', 'bb:d8'), R('r1', 'bb:c15'), LED('led2', 'bb:d18', 'green')], two.wires)],
  'an extra wire between two GND points': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [...blink.wires, wire('x', 'uno:GND.1', 'bb:tn12')])],
  'an extra wire inside one column': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [...blink.wires, wire('x', 'bb:a8', 'bb:b8')])],
  'a wire that is still hanging loose': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [...blink.wires, wire('x', 'uno:4', 'bb:a25')])],
  'the SDA socket instead of A4': [
    uno([mat('l', 'lcd1602', 5)], [wire('a', 'l:SDA', 'uno:A4'), wire('b', 'l:SCL', 'uno:A5')]), uno([mat('l', 'lcd1602', 5)], [wire('a', 'l:SDA', 'uno:SDA'), wire('b', 'l:SCL', 'uno:SCL')])
  ],
  'a passive buzzer turned round': [uno([part('z', 'buzzer', 'bb:d10')], [GND, wire('a', 'uno:8', 'bb:a10'), wire('b', 'bb:a12', 'bb:tn12')]), uno([part('z', 'buzzer', 'bb:d10')], [GND, wire('a', 'uno:8', 'bb:a12'), wire('b', 'bb:a10', 'bb:tn10')])],
  'other holes along the rails': [sensor, uno([part('u', 'hcsr04', 'bb:e10')], [VCC, GND, wire('p', 'bb:b10', 'bb:tp22'), wire('q', 'bb:b13', 'bb:tn28'), wire('t', 'uno:7', 'bb:b11'), wire('e', 'uno:8', 'bb:b12')])]
};
const DIFFERENT = {
  'LED the wrong way round': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d9', 'red', {rot: 180})], blink.wires)],
  'another pin': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [GND, wire('s', 'uno:10', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9')])],
  'another resistor': [blink, uno([R('r1', 'bb:c5', 10000), LED('led1', 'bb:d8')], blink.wires)],
  'another colour of LED': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8', 'green')], blink.wires)],
  'one wire less': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], blink.wires.slice(0, 2))],
  'one part less': [blink, uno([LED('led1', 'bb:d8')], blink.wires)],
  'one column off': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d9')], blink.wires)],
  'the other half of the column': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:g8')], blink.wires)],
  'a wire that shorts the resistor': [blink, uno([R('r1', 'bb:c5'), LED('led1', 'bb:d8')], [...blink.wires, wire('x', 'bb:a8', 'bb:b5')])],
  'button with both wires on one side': [button, uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', 'bb:j14'), wire('k', 'bb:a14', 'bb:tn14')])],
  'TRIG and ECHO changed': [sensor, uno([part('u', 'hcsr04', 'bb:e10')], [VCC, GND, wire('p', 'bb:a10', 'bb:tp10'), wire('q', 'bb:a13', 'bb:tn14'), wire('t', 'uno:7', 'bb:a12'), wire('e', 'uno:8', 'bb:a11')])],
  'red and green LED changed places': [two, uno([R('r1', 'bb:c5'), LED('led2', 'bb:d8', 'green'), R('r2', 'bb:c15'), LED('led1', 'bb:d18')], two.wires)],
  'another board': [resolveDiagram({parts: [ESP, BB], wires: []}), resolveDiagram({parts: [NANO, BBL], wires: []})],
  'an empty bench': [blink, uno([], [])]
};

for (const [name, [target, mine]] of Object.entries(SAME)) test('same: ' + name, () => {
  assert.ok(sameCircuit(mine, target));
  assert.ok(sameCircuit(target, mine), 'the other way round');
  assert.deepEqual(diagnose(mine, {target}).filter(f => f.code.startsWith('target')), []);
  for (const p of target.parts) assert.deepEqual(partOk(mine, target, p.id), {ok: true, reason: null}, p.id);
});
for (const [name, [target, mine]] of Object.entries(DIFFERENT)) test('different: ' + name, () => {
  assert.ok(!sameCircuit(mine, target));
  assert.ok(!sameCircuit(target, mine), 'the other way round');
  assert.ok(diagnose(mine, {target}).length > 0, 'nothing to say about it');
});

test('same circuit: every wire of the target is there, also as a detour', () => {
  for (const name of ['other holes of the same columns', 'another GND pin of the board', 'straight to GND without the rail', 'button: the leg opposite', 'button: the two sides changed', 'two equal resistors changed places', 'a whole circuit further to the right and in the other half']) {
    const [target, mine] = SAME[name];
    for (const w of target.wires) {
      if (name.startsWith('straight') && w.id === 'g') continue;      // the rail itself is not used there
      assert.deepEqual(connectionOk(mine, target, w.id), {ok: true, reason: null}, name + ': ' + w.id);
    }
  }
});
