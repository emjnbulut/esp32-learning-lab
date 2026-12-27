// The generated instructions: where a part goes, where a wire goes, what a hole is joined with, the lists for printing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS} from '../../dist/missions.mjs';
import {CATALOG} from '../../dist/sim/catalog.mjs';
import {PARTS, resolveDiagram, isBreadboard} from '../../dist/sim/circuit.mjs';
import {UNO, BB, BBL, ESP, NANO, mat} from '../../dist/content/kit.mjs';
import {placeText, wireText, holeInfo, partsList, wiringTable, colorName} from '../../dist/content/wording.mjs';

const wire = (id, a, b, color = 'yellow') => ({id, a, b, color});
const bench = (parts, wires = [], base = [UNO, BBL]) => resolveDiagram({parts: [...base, ...parts], wires});
const place = (part, base) => { const d = bench([{id: 'x', ...part}], [], base); return placeText(d.parts.find(p => p.id === 'x'), d); };

const PLACES = [
  [{type: 'led', at: 'bb:e12'}, 'Push the long leg (+) into e12 and the short leg (−) into e13.', 'Uzun bacağını (+) e12’ye, kısa bacağını (−) e13’e tak.'],
  [{type: 'led', at: 'bb:e13', rot: 180}, 'Push the long leg (+) into e13 and the short leg (−) into e12.', 'Uzun bacağını (+) e13’e, kısa bacağını (−) e12’ye tak.'],
  [{type: 'resistor', at: 'bb:a12', attrs: {ohms: 220}}, 'Take the 220 Ω resistor (red, red, brown, gold). Bend the legs and push them into a12 and a15. Direction does not matter.',
    '220 Ω’luk direnci al (kırmızı, kırmızı, kahverengi, altın). Bacaklarını bük; birini a12’ye, öbürünü a15’e tak. Yönü fark etmez.'],
  [{type: 'button', at: 'bb:f14'}, 'Press it across the middle gap: legs in e14, e16, f14 and f16.', 'Ortadaki boşluğun üstüne bastır: bacakları e14, e16, f14 ve f16 deliklerine girsin.'],
  [{type: 'diode', at: 'bb:c18'}, 'The end with the silver stripe (K) goes into c21, the other end (A) into c18.', 'Gümüş çizgili ucunu (K) c21’e, öbür ucunu (A) c18’e tak.'],
  [{type: 'capacitor', at: 'bb:c23'}, 'Push the long leg (+) into c23 and the short leg (−, on the side with the light stripe) into c24.', 'Uzun bacağını (+) c23’e'],
  [{type: 'hcsr04', at: 'bb:e10'}, 'VCC in e10, TRIG in e11, ECHO in e12, GND in e13. The two round sensors point towards you.', 'VCC e10’a, TRIG e11’e, ECHO e12’ye, GND e13’e.'],
  // chips in the order of a real breadboard: notch to the left, leg 1 at the lower left in row e
  [{type: 'l293d', at: 'bb:f10'}, 'Press it across the middle gap with the notch pointing to the left. Leg 1 (EN12) is at the lower left and goes into e10. The rows sit in f10 to f17 and e10 to e17.', 'Çentiği sola doğru baksın. Sol alttaki 1 numaralı bacak (EN12) e10’a gelecek şekilde'],
  [{type: 'shift595', at: 'bb:e17', rot: 180}, 'with the notch pointing to the right. Leg 1 (Q1) is at the upper right and goes into f17.', 'Sağ üstteki 1 numaralı bacak (Q1) f17’ye gelecek şekilde'],
  [{type: 'npn', at: 'bb:h20'}, 'Emitter (E) into h20, base (B) into h21, collector (C) into h22.', 'Emiter (E) h20’ye, beyz (B) h21’e, kolektör (C) h22’ye girsin.'],
  [{type: 'pot', at: 'bb:a56'}, 'The middle leg (a57) gives the signal.', 'Sinyal ortadaki bacaktan (a57) çıkar.'],
  [{type: 'rgb', at: 'bb:a51'}, 'Push the longest leg into a52.', 'En uzun bacağını a52’ye tak.'],
  [{type: 'seg7', at: 'bb:h24'}, 'The legs sit in h24 to h28 and d24 to d28.', 'Bacakları h24–h28 ve d24–d28 deliklerine girsin.'],
  [{type: 'battery9v', x: 400, y: 400}, 'Snap the clip onto it last', 'Başlığını en son']
];
for (const [part, en, tr] of PLACES) test('place: ' + part.type + (part.rot ? ' turned' : ''), () => {
  const text = place(part);
  assert.ok(text.en.includes(en), text.en);
  assert.ok(text.tr.includes(tr), text.tr);
});

test('place: boards and breadboards', () => {
  const d = bench([]);
  assert.equal(placeText(d.parts[1], d).en, 'Lay the breadboard in front of you: column 1 on the left, row a on your side.');
  assert.match(placeText(d.parts[0], d).en, /to the left of the breadboard, with the USB socket pointing away from you and pins 0–13 on the side of the breadboard\. Leave the USB cable out/);
  assert.match(placeText(d.parts[0], d).tr, /breadboard’un soluna koy; USB girişi karşıya doğru baksın/);
  const e = bench([], [], [ESP, BB]);
  assert.match(placeText(e.parts[0], e).en, /ESP32 board to the left of the breadboard, with the USB socket pointing towards you/);
  const n = bench([], [], [BBL, NANO]);
  assert.match(placeText(n.parts[1], n).en, /across the middle gap with the USB socket pointing to the left: D12 in g1, D13 in c1/);
  // the mirrored board of the old missions: no word about the row that would be wrong on a real one
  const old = resolveDiagram({parts: [{id: 'bb', type: 'breadboard', x: 0, y: 0}], wires: []});
  assert.equal(placeText(old.parts[0], old).en, 'Lay the breadboard in front of you: column 1 on the left.');
});

const DESK = bench([
  {id: 'led1', type: 'led', at: 'bb:e12'}, {id: 'r1', type: 'resistor', at: 'bb:a12'}, {id: 'r2', type: 'resistor', at: 'bb:a20', attrs: {ohms: 10000}}, {id: 'r3', type: 'resistor', at: 'bb:c20', attrs: {ohms: 10000}},
  {id: 'us', type: 'hcsr04', at: 'bb:j32'}, {id: 'b1', type: 'button', at: 'bb:f14'}, mat('servo', 'servo', 20), mat('bat', 'battery9v', 40)
], [
  wire('w1', 'uno:5V', 'bb:tp3', 'red'), wire('w2', 'uno:GND.1', 'bb:tn4', 'black'), wire('w3', 'uno:9', 'bb:c12'), wire('w4', 'servo:SIG', 'uno:A0', '#ff8800'), wire('w5', 'bb:h33', 'uno:7', 'green'), wire('w6', 'bat:+', 'bb:a57', 'red')
]);
const textOf = id => wireText(DESK.wires.find(w => w.id === id), DESK);

test('wires', () => {
  assert.equal(textOf('w1').en, 'Red wire: from 5V on the Arduino to the + rail at the top (column 3).');
  assert.equal(textOf('w1').tr, 'Kırmızı kablo: Arduino’daki 5V’tan üstteki + rayına (3. sütun hizası).');
  assert.equal(textOf('w1').note, null);
  assert.equal(textOf('w2').en, 'Black wire: from GND on the Arduino (next to pin 13) to the − rail at the top (column 4).');
  assert.equal(textOf('w3').en, 'Yellow wire: from pin 9 on the Arduino to c12.');
  assert.equal(textOf('w3').tr, 'Sarı kablo: Arduino’daki 9 numaralı pinden c12’ye.');
  assert.equal(textOf('w3').note.en, 'c12 is in the same column as the long leg (+) of the red LED and the leg in a12 of the 220 Ω resistor.');
  assert.equal(textOf('w3').note.tr, 'c12, kırmızı LED’in uzun bacağı (+) ve 220 Ω’luk direncin a12’deki bacağı ile aynı sütundadır.');
  assert.equal(textOf('w4').en, 'Orange wire: from the SIG socket (orange) of the servo to A0 on the Arduino.');
  assert.equal(textOf('w4').tr, 'Turuncu kablo: servonun SIG yuvasından (turuncu) Arduino’daki A0’a.');
  assert.match(textOf('w5').note.en, /TRIG pin of the ultrasonic sensor/);
  // the battery has wires of its own
  assert.equal(textOf('w6').en, 'The red wire (+) of the 9 V battery goes to a57.');
  assert.equal(textOf('w6').tr, '9 V pilin kırmızı kablosunu (+) a57’ye tak.');
});

test('what a hole is joined with', () => {
  const hole = holeInfo('bb:e12', DESK);
  assert.deepEqual([...hole.holes].sort(), ['bb:a12', 'bb:b12', 'bb:c12', 'bb:d12', 'bb:e12']);
  assert.deepEqual([...hole.users].sort(), ['bb:c12', 'led1:A', 'r1:1']);
  assert.match(hole.en, /^e12 is joined with a12, b12, c12 and d12 inside the breadboard\./);
  assert.match(hole.tr, /^e12, breadboard’un içinde a12, b12, c12 ve d12 ile bağlıdır\./);
  assert.match(holeInfo('bb:tp4', DESK).en, /every other hole of the \+ rail at the top/);
  assert.match(holeInfo('bb:tp4', DESK).tr, /üstteki \+ rayının bütün delikleriyle bağlıdır/);
  assert.match(holeInfo('uno:SDA', DESK).en, /joined with A4 inside the board/);
  assert.match(holeInfo('b1:L1', DESK).en, /always joined with the leg opposite it \(e14\)/);
  assert.match(holeInfo('b1:L1', DESK).tr, /karşısındaki bacakla \(e14\) her zaman bağlıdır/);
});

test('the list of things to get', () => {
  const list = partsList(DESK), row = (type, test = () => true) => list.find(r => r.type === type && test(r));
  assert.equal(row('resistor', r => r.attrs.ohms === 10000).count, 2);
  assert.equal(row('resistor', r => r.attrs.ohms === 10000).detail.en, 'brown, black, orange, gold');
  assert.equal(row('resistor', r => r.attrs.ohms === 220).name.tr, '220 Ω’luk direnç');
  assert.equal(list.filter(r => r.type === 'jumper').reduce((n, r) => n + r.count, 0), 5, 'the wire of the battery is no jumper wire');
  assert.equal(list.filter(r => r.type !== 'jumper').reduce((n, r) => n + r.count, 0), DESK.parts.length);
});

test('jumper wires by the kind of their ends', () => {
  const d = resolveDiagram({parts: [UNO, BB, ESP, mat('s', 'servo', 20), mat('l', 'lcd1602', 4, 'above')], wires: [
    wire('a', 'uno:5V', 'bb:tp3'), wire('b', 's:SIG', 'uno:9'), wire('c', 'l:VCC', 'bb:tp5'), wire('d', 'esp:D21', 'bb:a5'), wire('e', 'esp:D22', 'l:SCL')]});
  assert.deepEqual(partsList(d).filter(r => r.type === 'jumper').map(r => [r.attrs.kind, r.count]), [['male-male', 2], ['male-female', 2], ['female-female', 1]]);
});

test('the table for printing', () => {
  const rows = wiringTable(DESK);
  assert.equal(rows.length, DESK.wires.length);
  assert.deepEqual([rows[2].from.en, rows[2].to.en, rows[2].color], ['Pin 9 on the Arduino', 'c12', 'yellow']);
  assert.equal(rows[0].to.tr, 'Üstteki + rayı (3. sütun hizası)');
});

test('two equal parts and two breadboards can be told apart', () => {
  const d = resolveDiagram({parts: [UNO, BB, {...BB, id: 'b2', x: 560}, {id: 'l1', type: 'led', at: 'bb:e5'}, {id: 'l2', type: 'led', at: 'b2:e5'}], wires: [wire('a', 'bb:a5', 'b2:a5')]});
  assert.equal(wireText(d.wires[0], d).en, 'Yellow wire: from a5 on the left breadboard to a5 on the right breadboard.');
  assert.match(wireText(d.wires[0], d).tr, /soldaki breadboard’daki a5’ten sağdaki breadboard’daki a5’e/);
  const twins = bench([{id: 'l1', type: 'led', at: 'bb:e5'}, {id: 'l2', type: 'led', at: 'bb:e9'}], [wire('a', 'uno:4', 'bb:a9')]);
  assert.match(wireText(twins.wires[0], twins).note.en, /the red LED in e9/);
});

test('old colours get a name', () => {
  assert.equal(colorName('#2b2b2b').en, 'black');
  assert.equal(colorName('#2f9a3c').en, 'green');
  assert.equal(colorName('red').tr, 'kırmızı');
});

test('every part and every mission has complete sentences in both languages', () => {
  const check = (text, where) => { for (const lang of ['en', 'tr']) { assert.match(text[lang], /^\S.*[.]$/, where + ': ' + text[lang]); assert.doesNotMatch(text[lang], /undefined|null|NaN|\[object|  |'|!/, where + ': ' + text[lang]); } };
  for (const type of Object.keys(PARTS)) {
    if (isBreadboard(type) || ['uno', 'esp32', 'nano'].includes(type)) continue;
    const seat = CATALOG[type]?.seat, chip = ['l293d', 'shift595', 'button'].includes(type);
    check(place(seat === 'mat' ? {type, x: 300, y: 300} : {type, at: chip ? 'bb:f20' : type === 'seg7' ? 'bb:h20' : 'bb:c20'}), type);
  }
  for (const [id, mission] of Object.entries(MISSIONS)) {
    const d = mission.solution?.diagram;
    if (!d) continue;
    for (const p of d.parts) check(placeText(p, d), id);
    for (const w of d.wires) { const t = wireText(w, d); check(t, id); if (t.note) check(t.note, id); }
    for (const r of [...partsList(d).map(r => r.name), ...wiringTable(d).flatMap(r => [r.from, r.to])]) assert.ok(r.en && r.tr, id);
  }
});
