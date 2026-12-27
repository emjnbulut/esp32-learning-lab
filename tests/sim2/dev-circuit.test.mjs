import test from 'node:test';
import assert from 'node:assert/strict';
import { PARTS, pinsOf, partPins, pinPos, holePos, holeOf, boxOf, buildNets, resolveDiagram, breadboardOf } from '../../dist/sim/circuit.mjs';
import { CATALOG } from '../../dist/sim/catalog.mjs';

const V1 = { a: 30, b: 40, c: 50, d: 60, e: 70, f: 100, g: 110, h: 120, i: 130, j: 140 };
const REAL = { a: 140, b: 130, c: 120, d: 110, e: 100, f: 70, g: 60, h: 50, i: 40, j: 30 };
const RAILS = { tp: 0, tn: 10, bp: 160, bn: 170 };
const bb = (type, attrs = {}) => ({ id: 'bb', type, x: 100, y: 50, rot: 0, attrs });

test('the 400-hole board keeps its v1 rows; front:a and the 830-hole board have row a near the person', () => {
  for (const [part, rows] of [[bb('breadboard'), V1], [bb('breadboard', { front: 'j' }), V1], [bb('breadboard', { front: 'a' }), REAL], [bb('breadboard-full'), REAL]]) {
    for (const [row, y] of Object.entries({ ...rows, ...RAILS })) {
      assert.deepEqual(holePos(part, row + '4'), [130, 50 + y], `${part.type} ${row}4`);
      assert.deepEqual(pinPos(part, row + '4'), [130, 50 + y]);
      assert.deepEqual(pinsOf(part).find(p => p[0] === row + '4'), [row + '4', 30, y]);
      const at = partPins(part).find(p => p.name === row + '4');
      assert.deepEqual([at.x, at.y], [130, 50 + y]);
    }
    assert.equal(pinsOf(part), pinsOf({ ...part }), 'pinsOf returns the same array every time');
  }
  assert.equal(PARTS.breadboard.pins.length, 400);
  assert.equal(PARTS['breadboard-full'].pins.length, 830);
  assert.equal(breadboardOf('breadboard-full').cols, 63);
  assert.equal(breadboardOf({ type: 'led' }), null);
});

test('rails of the 830-hole board have ten groups of five holes', () => {
  const cols = breadboardOf('breadboard-full').holes.filter(h => h.row === 'tp').map(h => h.col);
  assert.deepEqual(cols.slice(0, 11), [3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 15]);
  assert.equal(cols.length, 50);
  assert.equal(cols.at(-1), 61);
  assert.equal(holeOf(bb('breadboard-full'), 'tp8'), null);
  assert.throws(() => holePos(bb('breadboard-full'), 'tp8'), /No breadboard hole tp8/);
});

test('strips follow the letters in both orders', () => {
  for (const part of [bb('breadboard'), bb('breadboard', { front: 'a' }), bb('breadboard-full')]) {
    const nets = buildNets({ parts: [part], wires: [] });
    const same = (a, b) => nets.find('bb:' + a) === nets.find('bb:' + b);
    assert.ok(same('a5', 'e5') && same('f5', 'j5') && same('tp3', 'tp30'));
    assert.ok(!same('e5', 'f5') && !same('a5', 'a6') && !same('tp3', 'tn3') && !same('tp3', 'bp3'));
  }
});

test('an L293D across the gap of a real board has pin 1 in row e and pin 16 in row f', () => {
  for (const type of ['breadboard-full', 'breadboard']) {
    const d = resolveDiagram({ parts: [{ id: 'bb', type, x: 0, y: 0, attrs: { front: 'a' } }, { id: 'u1', type: 'l293d', at: 'bb:f10' }], wires: [] });
    const { onHole, find } = buildNets(d);
    assert.equal(onHole['u1:EN12'], 'bb:e10'); // pin 1
    assert.equal(onHole['u1:VCC2'], 'bb:e17'); // pin 8
    assert.equal(onHole['u1:VCC1'], 'bb:f10'); // pin 16
    assert.equal(onHole['u1:EN34'], 'bb:f17'); // pin 9
    assert.equal(find('u1:GND.1'), find('bb:j13')); // the four ground pins are one piece of metal
    assert.equal(find('u1:1A'), find('bb:a11'));
    assert.notEqual(find('u1:1A'), find('bb:j11'));
  }
});

test('the v1 board is untouched: the old LED circuit lands on the same holes', () => {
  const d = resolveDiagram({ parts: [{ id: 'bb', type: 'breadboard', x: 200, y: 0 }, { id: 'r1', type: 'resistor', at: 'bb:a4' }, { id: 'led1', type: 'led', at: 'bb:e7' }, { id: 'b', type: 'button', at: 'bb:e12' }], wires: [] });
  assert.deepEqual([d.parts[1].x, d.parts[1].y], [230, 30]);
  assert.deepEqual([d.parts[2].x, d.parts[2].y], [260, 70]);
  const { onHole } = buildNets(d);
  assert.deepEqual(onHole, { 'r1:1': 'bb:a4', 'r1:2': 'bb:a7', 'led1:A': 'bb:e7', 'led1:C': 'bb:e8', 'b:L1': 'bb:e12', 'b:R1': 'bb:e14', 'b:L2': 'bb:f12', 'b:R2': 'bb:f14' });
});

test('resistors and diodes stretch, and their pins, box and nets follow', () => {
  const r = { id: 'r', type: 'resistor', x: 0, y: 0, rot: 0, attrs: { ohms: 220 } };
  assert.deepEqual(pinsOf(r), [['1', 0, 0], ['2', 30, 0]]);
  assert.deepEqual(pinsOf({ ...r, attrs: { span: 7 } }), [['1', 0, 0], ['2', 70, 0]]);
  assert.equal(pinsOf({ ...r, attrs: { span: 7 } }), pinsOf({ ...r, attrs: { span: '7' } }));
  assert.deepEqual(pinPos({ ...r, rot: 90, attrs: { span: 5 } }, '2'), [0, 50]);
  assert.deepEqual(boxOf({ ...r, attrs: { span: 5 } }), [-3, -6, 53, 6]);
  assert.deepEqual(pinsOf({ id: 'd', type: 'diode', attrs: { span: 4 } }), [['A', 0, 0], ['K', 40, 0]]);
  const d = resolveDiagram({ parts: [{ id: 'bb', type: 'breadboard-full', x: 0, y: 0 }, { id: 'r', type: 'resistor', at: 'bb:c40', attrs: { span: 6 } }], wires: [] });
  assert.equal(buildNets(d).onHole['r:2'], 'bb:c46');
});

test('two breadboards, a rotated one, and pins joined inside a board', () => {
  const d = resolveDiagram({ parts: [{ id: 'uno', type: 'uno', x: -400, y: 0 }, { id: 'b1', type: 'breadboard-full', x: 0, y: 0 }, { id: 'b2', type: 'breadboard', x: 0, y: 700, rot: 90, attrs: { front: 'a' } }, { id: 'led', type: 'led', at: 'b2:c5', rot: 90 }], wires: [{ id: 'w', a: 'b1:a1', b: 'b2:a5' }] });
  const { find, onHole } = buildNets(d);
  assert.deepEqual([onHole['led:A'], onHole['led:C']], ['b2:c5', 'b2:c6']);
  assert.equal(find('b1:e1'), find('led:A'));
  assert.equal(find('uno:SDA'), find('uno:A4'));
  assert.equal(find('uno:GND.1'), find('uno:GND.3'));
  assert.notEqual(find('uno:5V'), find('uno:3V3'));
});

test('every catalogue part is in PARTS with an English label, pins and a box', () => {
  for (const [type, entry] of Object.entries(CATALOG)) {
    const part = PARTS[type];
    assert.equal(part.label, entry.label.en);
    assert.ok(part.pins.length >= 2 && part.box.length === 4, type);
    assert.equal(new Set(part.pins.map(p => p[0])).size, part.pins.length, type);
  }
});
