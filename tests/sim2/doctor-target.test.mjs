// Comparing with a target: partOk(), connectionOk() and diagnose(…, {target, placed}) name the first thing that is off,
// with the hole or column where it is and where it should be.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS} from '../../dist/missions.mjs';
import {resolveDiagram} from '../../dist/sim/circuit.mjs';
import {UNO, BB, mat} from '../../dist/content/kit.mjs';
import {isBase} from '../../dist/content/wording.mjs';
import {diagnose, partOk, connectionOk} from '../../dist/sim/doctor.mjs';

const wire = (id, a, b, color = 'yellow') => ({id, a, b, color}), part = (id, type, at, more = {}) => ({id, type, at, ...more});
const uno = (parts, wires) => resolveDiagram({parts: [UNO, BB, ...parts], wires});
const R = (id, at, ohms = 220, more = {}) => part(id, 'resistor', at, {attrs: {ohms}, ...more}), LED = (id, at, color = 'red', more = {}) => part(id, 'led', at, {attrs: {color}, ...more});
const VCC = wire('v', 'uno:5V', 'bb:tp3', 'red'), GND = wire('g', 'uno:GND.2', 'bb:tn3', 'black');
const [r1, led1, s, k] = [R('r1', 'bb:c5'), LED('led1', 'bb:d8'), wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9', 'black')];
const blink = uno([r1, led1], [GND, s, k]);
const sensorWires = [VCC, GND, wire('p', 'bb:a10', 'bb:tp10', 'red'), wire('q', 'bb:a13', 'bb:tn14', 'black'), wire('t', 'uno:7', 'bb:a11'), wire('e', 'uno:8', 'bb:a12')];
const sensor = uno([part('u', 'hcsr04', 'bb:e10')], sensorWires);
const button = uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', 'bb:j14'), wire('k', 'bb:a16', 'bb:tn16')]);

// [name, target, diagram, what is wrong: part or wire id, English, Turkish]
const OFF = [
  ['LED one column too far right', blink, uno([r1, LED('led1', 'bb:d9')], [GND, s, k]), 'led1',
    'You are one column too far right: the long leg (+) is in column 9, it has to share column 8 with the 220 Ω resistor.',
    'Bir sütun fazla sağdasın: uzun bacağı (+) 9. sütunda, oysa 220 Ω’luk direnç ile aynı yerde, 8. sütunda olmalı.'],
  ['LED two columns too far left', blink, uno([r1, LED('led1', 'bb:d6')], [GND, s, k]), 'led1', 'You are two columns too far left:', 'İki sütun fazla soldasın:'],
  ['LED on the other side of the gap', blink, uno([r1, LED('led1', 'bb:g8')], [GND, s, k]), 'led1', 'on the wrong side of the middle gap', 'ortadaki boşluğun yanlış yanında'],
  ['LED turned round', blink, uno([r1, LED('led1', 'bb:d9', 'red', {rot: 180})], [GND, s, k]), 'led1', 'The red LED is the wrong way round', 'Kırmızı LED ters duruyor'],
  ['resistor one column too far left', blink, uno([R('r1', 'bb:c4'), led1], [GND, s, k]), 'r1', 'You are one column too far left', 'Bir sütun fazla soldasın'],
  ['another resistor', blink, uno([R('r1', 'bb:c5', 10000), led1], [GND, s, k]), 'r1',
    'This is the 10 kΩ resistor (brown, black, orange, gold). The circuit needs the 220 Ω resistor (red, red, brown, gold).',
    'Bu 10 kΩ’luk direnç (kahverengi, siyah, turuncu, altın). Devrenin istediği 220 Ω’luk direnç (kırmızı, kırmızı, kahverengi, altın).'],
  ['LED still on the mat', blink, resolveDiagram({parts: [UNO, BB, r1, {id: 'led1', type: 'led', x: 300, y: 300}], wires: [GND, s, k]}), 'led1', 'The red LED is not in its place yet. Its legs belong in d8 and d9.', 'Bacaklarının yeri: d8 ve d9.'],
  ['LED still in the drawer', blink, uno([r1], [GND, s]), 'led1', 'The red LED is not on the bench yet.', 'Kırmızı LED henüz masada değil.'],
  ['sensor one column off, wires already in place', sensor, uno([part('u', 'hcsr04', 'bb:e11')], sensorWires), 'u', 'You are one column too far right: the VCC pin is in column 11', 'VCC pini 11. sütunda'],
  ['wire on another pin', blink, uno([r1, led1], [GND, wire('s', 'uno:10', 'bb:a5'), k]), 's',
    'The wire from a5 ends in pin 10 on the Arduino. It has to go to pin 9 on the Arduino.', 'A5’ten gelen kablo Arduino’daki 10 numaralı pinde bitiyor. Gitmesi gereken yer Arduino’daki 9 numaralı pin.'],
  ['wire one column off at the resistor', blink, uno([r1, led1], [GND, wire('s', 'uno:9', 'bb:a6'), k]), 's', 'ends in column 6 (a–e). It has to go to a5', '6. sütunda (a–e) bitiyor. Gitmesi gereken yer a5'],
  ['wire one column off at the LED', blink, uno([r1, led1], [GND, s, wire('k', 'bb:a10', 'bb:tn9')]), 'k', 'It has to go to a9, to the short leg (−) of the red LED.', 'kırmızı LED’in kısa bacağının (−) yanı.'],
  ['wire on the other rail', blink, uno([r1, led1], [GND, s, wire('k', 'bb:a9', 'bb:tp9')]), 'k', 'ends in the + rail at the top. It has to go to the − rail at the top', 'üstteki + rayında bitiyor. Gitmesi gereken yer üstteki − rayı'],
  ['wire missing', blink, uno([r1, led1], [GND, s]), 'k', 'A wire is missing: from a9 to the − rail at the top (column 9).', 'Bir kablo eksik: a9’dan üstteki − rayına (9. sütun hizası).'],
  ['TRIG and ECHO changed', sensor, uno([part('u', 'hcsr04', 'bb:e10')], [...sensorWires.slice(0, 4), wire('t', 'uno:7', 'bb:a12'), wire('e', 'uno:8', 'bb:a11')]), 't', 'It has to go to a11, to the TRIG pin of the ultrasonic sensor.', 'ultrasonik sensörün TRIG pininin yanı.'],
  ['servo on another pin', uno([mat('m', 'servo', 20)], [wire('c', 'm:SIG', 'uno:9')]), uno([mat('m', 'servo', 20)], [wire('c', 'm:SIG', 'uno:10')]), 'c', 'It has to go to pin 9 on the Arduino.', 'Gitmesi gereken yer Arduino’daki 9 numaralı pin.']
];

for (const [name, target, mine, id, en, tr] of OFF) test(name, () => {
  const isPart = target.parts.some(p => p.id === id), {ok, reason} = isPart ? partOk(mine, target, id) : connectionOk(mine, target, id);
  assert.equal(ok, false);
  assert.ok(reason.en.includes(en), reason.en);
  assert.ok(reason.tr.includes(tr), reason.tr);
  // Only the culprit is blamed, not the parts and wires around it.
  for (const p of target.parts) if (p.id !== id) assert.deepEqual(partOk(mine, target, p.id), {ok: true, reason: null}, 'part ' + p.id + ' is blamed as well');
  if (isPart && mine.parts.some(p => p.id === id)) for (const w of target.wires) assert.deepEqual(connectionOk(mine, target, w.id), {ok: true, reason: null}, 'wire ' + w.id + ' is blamed as well');
  // diagnose() comes to the same conclusion, in one finding.
  const found = diagnose(mine, {target}), first = found.find(f => f.target !== undefined);
  if (first) assert.equal(first.target, id);
  else assert.ok(found[0].parts.includes(id) && found[0].level === 'error', 'nobody names ' + id);
  assert.ok(found.length <= 2, found.map(f => f.code).join());
});

test('the finding points at the holes of the target', () => {
  const [found] = diagnose(uno([r1, led1], [GND, s]), {target: blink});
  assert.equal(found.code, 'target-wire');
  assert.equal(found.level, 'hint');
  assert.equal(found.missing, true);
  assert.deepEqual(found.holes, ['bb:a9', 'bb:tn9']);
  const [part2] = diagnose(uno([r1, LED('led1', 'bb:d9')], [GND, s, k]), {target: blink});
  assert.deepEqual([part2.code, part2.level, part2.parts, part2.holes], ['target-part', 'error', ['led1'], ['bb:d8', 'bb:d9']]);
});

test('an extra wire that joins what has to stay apart', () => {
  const mine = uno([r1, led1], [GND, s, k, wire('x', 'uno:3', 'bb:b9')]), [found] = diagnose(mine, {target: blink});
  assert.equal(found.code, 'target-extra');
  assert.deepEqual(found.wires, ['x']);
  const {ok, reason} = connectionOk(mine, blink, 'x');
  assert.equal(ok, false);
  assert.match(reason.en, /joins pin 3 on the Arduino with GND/);
  assert.match(reason.tr, /ayrı durmaları gerekir/);
});

test('parts and wires with ids of their own', () => {
  // Somebody builds freely from the drawer, so the ids are not those of the target.
  const mine = uno([R('p1', 'bb:c5'), LED('p2', 'bb:d8'), LED('p3', 'bb:d20', 'blue')], [wire('w1', 'uno:GND.1', 'bb:tn3'), wire('w2', 'uno:10', 'bb:a5'), wire('w3', 'bb:a9', 'bb:tn9'), wire('w4', 'uno:3', 'bb:a25')]);
  assert.ok(partOk(mine, blink, 'p1').ok && partOk(mine, blink, 'p2').ok && partOk(mine, blink, 'led1').ok);
  assert.match(partOk(mine, blink, 'p3').reason.en, /blue LED .*does not belong to this circuit/);
  assert.ok(connectionOk(mine, blink, 'w1').ok && connectionOk(mine, blink, 'w3').ok && connectionOk(mine, blink, 'k').ok);
  assert.match(connectionOk(mine, blink, 'w2').reason.en, /It has to go to pin 9 on the Arduino/);
  assert.match(connectionOk(mine, blink, 'w4').reason.en, /no job in this circuit/);
  assert.throws(() => partOk(mine, blink, 'nobody'), /No part "nobody"/);
  assert.throws(() => connectionOk(mine, blink, 'nobody'), /No wire "nobody"/);
});

test('a part that is dragged on is judged anew', () => {
  const mine = uno([r1, LED('led1', 'bb:d9')], []), led = mine.parts.find(p => p.id === 'led1');
  assert.equal(partOk(mine, blink, 'led1').ok, false);
  led.x -= 10;
  assert.equal(partOk(mine, blink, 'led1').ok, true);
  mine.wires.push(wire('s', 'uno:9', 'bb:a6'));
  assert.equal(connectionOk(mine, blink, 's').ok, false);
  mine.wires[0].b = 'bb:b5';
  assert.equal(connectionOk(mine, blink, 's').ok, true);
});

test('button: any leg of the right pair', () => {
  for (const [a, b] of [['bb:j14', 'bb:a16'], ['bb:a14', 'bb:j16'], ['bb:a16', 'bb:j14'], ['bb:g16', 'bb:b14']]) {
    const mine = uno([part('b', 'button', 'bb:f14')], [GND, wire('s', 'uno:2', a), wire('k', b, 'bb:tn' + (b.endsWith('16') ? 16 : 14))]);
    for (const id of ['s', 'k']) assert.ok(connectionOk(mine, button, id).ok, a + ' ' + b + ' ' + id);
  }
});

test('step by step: what comes later is not a fault yet', () => {
  const targets = [blink, sensor, button, ...Object.values(MISSIONS).map(m => m.solution?.diagram).filter(d => d?.wires.length)];
  let steps = 0;
  for (const target of targets) {
    const ids = [...target.parts.map(p => p.id), ...target.wires.map((w, i) => w.id ?? i)], mine = {parts: target.parts.filter(isBase), wires: []}, placed = [];
    for (const id of ids) {
      const p = target.parts.find(x => x.id === id), w = target.wires[target.wires.findIndex((x, i) => (x.id ?? i) === id)];
      placed.push(id);
      if (p ? !isBase(p) : true) (p ? mine.parts : mine.wires).push(structuredClone(p || {...w, id}));
      assert.deepEqual(diagnose(mine, {target, placed}).map(f => f.code + ': ' + f.text.en), [], 'after ' + placed.join());
      steps++;
    }
    // the last thing taken out again: exactly this is named
    const gone = placed[placed.length - 1];
    mine.wires.pop();
    const found = diagnose(mine, {target, placed});
    assert.equal(found.filter(f => f.target !== undefined).length, 1);
    assert.equal(found.find(f => f.target !== undefined).target, gone);
  }
  assert.ok(steps > 500, steps + ' steps');
});

test('a dangerous fault stays visible while a target is given', () => {
  const mine = uno([r1, led1], [GND, s, k, wire('x', 'uno:5V', 'bb:tn5', 'red')]), found = diagnose(mine, {target: blink, placed: ['uno', 'bb', 'r1', 'led1', 'g', 's', 'k']});
  assert.equal(found[0].code, 'short-5v-gnd');
  assert.equal(found[0].wires[0], 'x', 'the wire to take out comes first');
});
