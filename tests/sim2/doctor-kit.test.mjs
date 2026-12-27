// content/kit.mjs: the checked diagram D(), the layout helpers and validateBuild().
import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG} from '../../dist/sim/catalog.mjs';
import {partPins, pinPos} from '../../dist/sim/circuit.mjs';
import {diagnose} from '../../dist/sim/doctor.mjs';
import {D, UNO, NANO, ESP, BB, BBL, mat, footprint, stripMarkers, chunksOf, validateBuild} from '../../dist/content/kit.mjs';
import blink from '../../dist/content/builds/blink.mjs';

const wire = (id, a, b, color = 'yellow') => ({id, a, b, color});
const T = (en, tr) => ({en, tr});

// ------------------------------------------------------------------------------------------------
// D()
// ------------------------------------------------------------------------------------------------
const led = {id: 'led1', type: 'led', at: 'bb:e12'};
const BAD = [
  ['unknown breadboard hole for a part', [UNO, BB, {id: 'r', type: 'resistor', at: 'bb:k3'}], [], /no hole "k3".*a1 … j30/],
  ['gap in the rail', [UNO, BB], [wire('w', 'uno:5V', 'bb:tp7')], /no pin "tp7".*nearest holes are tp6 and tp8/],
  ['column 31 on the short breadboard', [UNO, BB], [wire('w', 'uno:9', 'bb:a31')], /no pin "a31"/],
  ['unknown pin of a board', [UNO, BB], [wire('w', 'uno:D9', 'bb:a3')], /"uno" has no pin "D9" \(it has .*\b9\b/],
  ['wire to a part that is not there', [UNO, BB], [wire('w', 'uno:9', 'servo:SIG')], /no part "servo"/],
  ['wire end without a colon', [UNO, BB], [wire('w', 'uno:9', 'a3')], /write part:pin/],
  ['same id for two parts', [UNO, BB, led, {...led, at: 'bb:e20'}], [], /"led1" is used twice/],
  ['same id for a part and a wire', [UNO, BB, led], [wire('led1', 'uno:9', 'bb:a12')], /"led1" is used twice \(part and wire\)/],
  ['part without an id', [UNO, BB, {type: 'led', at: 'bb:e12'}], [], /part of type led has no id/],
  ['wire without an id', [UNO, BB], [{a: 'uno:9', b: 'bb:a3', color: 'red'}], /the wire uno:9 → bb:a3 has no id/],
  ['two legs in one hole', [UNO, BB, led, {id: 'r1', type: 'resistor', at: 'bb:e13'}], [], /"led1" and "r1" share the hole bb:e13; free holes of the same group: bb:a13/],
  ['a leg and a wire in one hole', [UNO, BB, led], [wire('w', 'uno:9', 'bb:e12')], /share the hole bb:e12/],
  ['two wires on one GND pin', [UNO, BB], [wire('w', 'uno:GND.1', 'bb:tn3'), wire('v', 'uno:GND.1', 'bb:bn3')], /share uno:GND\.1, but one pin takes one wire; free GND pins: uno:GND\.2/],
  ['leg outside the holes', [UNO, BB, {id: 'us', type: 'hcsr04', at: 'bb:e29'}], [], /"us": ECHO and GND are not in a hole/],
  ['chip that is one row too low', [UNO, BB, {id: 'c', type: 'l293d', at: 'bb:e10'}], [], /"c": .*Place the part across the middle gap/],
  ['resistor along one column', [UNO, BB, {id: 'r', type: 'resistor', at: 'bb:d5', rot: 90}], [], /"r": Both legs .* are in column 5/],
  ['chip half outside the holes', [UNO, BB, {id: 'c', type: 'l293d', at: 'bb:b10'}], [], /"c": .* not in a hole \(it has to sit across the middle gap\)/],
  ['unknown part type', [UNO, BB, {id: 'x', type: 'flux', at: 'bb:e10'}], [], /unknown type "flux"/],
  ['no place at all', [UNO, BB, {id: 'x', type: 'servo'}], [], /needs at:"bb:…" or x and y/],
  ['breadboard that is not there', [UNO, led], [], /needs a breadboard with the id "bb"/],
  ['wire straight on the leg of a part in the breadboard', [UNO, BB, led], [wire('w', 'uno:9', 'led1:A')], /led1:A stands in the breadboard; end the wire in a hole of the same column/],
  ['colour that no wire has', [UNO, BB], [wire('w', 'uno:9', 'bb:a3', 'pink')], /color must be one of red, black/],
  ['attribute out of range', [UNO, BB, {...led, attrs: {color: 'ultraviolet'}}], [], /color "ultraviolet" is not one of/],
  ['two parts on top of each other', [UNO, BB, mat('s', 'servo', 10), mat('t', 'servo', 14)], [], /"s" and "t" lie on top of each other/]
];
for (const [name, parts, wires, message] of BAD) test('D throws: ' + name, () => assert.throws(() => D(parts, wires), e => { assert.match(e.message, message); assert.match(e.message, /^This diagram cannot be built:\n- /); return true; }));

test('D lists every problem at once', () => {
  assert.throws(() => D([UNO, BB, led, {id: 'r1', type: 'resistor', at: 'bb:e13'}, mat('s', 'servo', 10), mat('t', 'servo', 14)], []), e => e.message.split('\n- ').length === 3);
});
test('D gives a short breadboard the row order of a real one', () => {
  const d = D([UNO, {id: 'bb', type: 'breadboard', x: 160, y: 0}]), bb = d.parts[1];
  assert.equal(bb.attrs.front, 'a');
  assert.ok(pinPos(bb, 'a1')[1] > pinPos(bb, 'j1')[1], 'row a is nearer to the person');
  assert.ok(Object.isFrozen(BB) && BB.attrs.front === 'a' && UNO.rot === 90);
});

// ------------------------------------------------------------------------------------------------
// Layout
// ------------------------------------------------------------------------------------------------
test('boards stand to the left of the breadboard with a gap of 40', () => {
  for (const board of [UNO, ESP]) for (const bb of [BB, BBL]) {
    const d = D([board, bb]), [a, b] = d.parts.map(footprint);
    assert.equal(b[0] - a[2], 40, board.id);
  }
  const uno = D([UNO, BB]).parts[0], x = name => pinPos(uno, name)[0];
  assert.ok(x('9') > x('A0'), 'pins 0–13 face the breadboard');
  assert.equal(D([BBL, NANO]).parts.length, 2);
});
test('mat: every part lies beside the breadboard with a gap of 40 and its first pin at the column', () => {
  const [, top, , bottom] = footprint(D([BB]).parts[0]);
  for (const [type, info] of Object.entries(CATALOG)) {
    if (info.seat !== 'mat' || info.group === 'board' || info.group === 'base') continue;
    for (const row of ['below', 'above']) {
      const p = D([BB, mat('m', type, 8, row)]).parts[1], box = footprint(p), left = Math.min(...partPins(p).map(q => q.x));
      assert.equal(row === 'below' ? box[1] - bottom : top - box[3], 40, type + ' ' + row);
      assert.equal(left, BB.x + 70, type + ' ' + row);
    }
  }
  assert.ok(footprint({...mat('a', 'servo', 5, 2), attrs: {}})[1] > footprint({...mat('b', 'servo', 5, 1), attrs: {}})[3], 'a second row lies in front of the first');
  assert.deepEqual(mat('n', 'neopixel', 3, 'below', {attrs: {count: 8}}).attrs, {count: 8});
  assert.equal(mat('s', 'servo', 3, 'below', {rot: 0}).rot, 0);
  assert.throws(() => mat('l', 'led', 3), /stands in the breadboard/);
  assert.throws(() => mat('l', 'nothing', 3), /unknown part type/);
  assert.throws(() => mat('l', 'servo', 3, 'left'), /row must be/);
});

// ------------------------------------------------------------------------------------------------
// Sketch and chunks
// ------------------------------------------------------------------------------------------------
const CODE = '//@ pins\nconst int LED_PIN = 9;\n\n//@ setup\nvoid setup() {\n  pinMode(LED_PIN, OUTPUT);\n}\n  //@ loop\nvoid loop() {\n  digitalWrite(LED_PIN, HIGH);\n}';
test('markers disappear, chunks know their lines in the finished sketch', () => {
  const code = stripMarkers(CODE), lines = code.split('\n'), chunks = chunksOf({code: CODE});
  assert.ok(!code.includes('//@'));
  assert.deepEqual(chunks.map(c => [c.id, c.startLine, c.endLine]), [['pins', 1, 2], ['setup', 3, 5], ['loop', 6, 8]]);
  for (const c of chunks) assert.equal(lines.slice(c.startLine - 1, c.endLine).join('\n'), c.text);
  assert.equal(chunks.map(c => c.text).join('\n'), code);
});

// ------------------------------------------------------------------------------------------------
// validateBuild
// ------------------------------------------------------------------------------------------------
const sample = () => ({
  id: 'one-light', board: 'uno', level: 1, minutes: 10, title: T('One light', 'Tek ışık'), tagline: T('An LED that stays on.', 'Hep yanan bir LED.'),
  learn: [T('What a pin is', 'Pin nedir'), T('What a resistor does', 'Direnç ne işe yarar'), T('How to upload', 'Kod nasıl yüklenir')],
  diagram: D([UNO, BB, {id: 'r1', type: 'resistor', at: 'bb:c5', attrs: {ohms: 220}}, {id: 'led1', type: 'led', at: 'bb:d8'}], [wire('g', 'uno:GND.2', 'bb:tn3', 'black'), wire('s', 'uno:9', 'bb:a5'), wire('k', 'bb:a9', 'bb:tn9', 'black')]),
  steps: [
    {id: 'base', parts: ['uno', 'bb'], wires: ['g'], title: T('Board and ground', 'Kart ve toprak'), why: T('Every current needs a way back.', 'Her akımın dönüş yolu gerekir.')},
    {id: 'light', parts: ['r1', 'led1'], wires: ['s', 'k'], title: T('The light', 'Işık'), why: T('The resistor limits the current.', 'Direnç akımı sınırlar.'), tip: T('Long leg first.', 'Önce uzun bacak.')}
  ],
  code: CODE,
  chunks: [
    {id: 'pins', title: T('Names', 'Adlar'), explain: T('A name for the pin.', 'Pin için bir ad.'), gaps: [{text: '9', nth: 1, hint: T('Where does the yellow wire start?', 'Sarı kablo nereden başlıyor?'), accept: ['9']}], focus: ['s']},
    {id: 'setup', title: T('Once', 'Bir kez'), explain: T('Runs once.', 'Bir kez çalışır.'), gaps: [{text: 'OUTPUT', hint: T('Out or in?', 'Çıkış mı giriş mi?')}], focus: ['led1']},
    {id: 'loop', title: T('Again and again', 'Tekrar tekrar'), explain: T('Runs for ever.', 'Hep çalışır.'), gaps: [], focus: ['led1']}
  ],
  play: [{do: T('Look at the LED.', 'LED’e bak.'), check: () => true}], script: {ms: 500, actions: []},
  tune: [{name: 'LED_PIN', min: 2, max: 13, step: 1, unit: '', label: T('Pin', 'Pin')}],
  challenges: [{...T('Use pin 5.', '5 numaralı pini kullan.'), hint: T('One number.', 'Tek bir sayı.')}], trouble: [{q: T('It is dark?', 'Yanmıyor mu?'), a: T('Turn the LED round.', 'LED’i ters çevir.'), focus: ['led1']}]
});

test('a complete project has no problems', () => {
  assert.deepEqual(validateBuild(sample(), {warnings: true}), []);
  assert.deepEqual(validateBuild(blink, {warnings: true}), []);
  assert.deepEqual(diagnose(blink.diagram), []);
});

const FAULTS = [
  ['part in no step', b => { b.steps[1].parts.pop(); }, /"led1" is in no step/],
  ['wire in no step', b => { b.steps[0].wires = []; }, /"g" is in no step/],
  ['part in two steps', b => { b.steps[1].parts.push('bb'); }, /part "bb" was already placed in step 1/],
  ['step with an unknown part', b => { b.steps[1].parts.push('led9'); }, /no part "led9" in the diagram/],
  ['wire before the thing it ends on', b => { b.steps.reverse(); }, /"r1" needs "bb", which only comes in step 2/],
  ['empty step', b => { b.steps.push({id: 'x', parts: [], wires: [], title: T('a', 'b'), why: T('a', 'b')}); }, /step "x": places nothing/],
  ['Turkish title missing', b => { delete b.title.tr; }, /title: the Turkish text is missing/],
  ['English reason missing', b => { b.steps[0].why.en = ' '; }, /step "base" why: the English text is missing/],
  ['Turkish text forgotten to translate', b => { b.tagline.tr = b.tagline.en; }, /tagline: the Turkish text is the English one/],
  ['gap text that is not in the chunk', b => { b.chunks[0].gaps[0].text = '10'; }, /chunk "pins" gap 1: "10" is not in this chunk/],
  ['gap number that does not exist', b => { b.chunks[0].gaps[0].nth = 2; }, /"9" is there 1 times, nth 2 does not exist/],
  ['answers without the text itself', b => { b.chunks[0].gaps[0].accept = ['nine']; }, /accept must be a list that contains "9"/],
  ['chunk without a marker', b => { b.chunks[2].id = 'end'; }, /there is no \/\/@ end in the code/],
  ['marker without a chunk', b => { b.chunks.pop(); }, /"loop" is marked in the code but not described/],
  ['chunks in another order', b => { b.chunks.reverse(); }, /not in the order of the code/],
  ['code above the first marker', b => { b.code = 'int x;\n' + b.code; }, /lines above the first \/\/@ marker/],
  ['tune constant that does not exist', b => { b.tune[0].name = 'SPEED'; }, /tune SPEED: the code has no constant/],
  ['tune range that leaves the value out', b => { b.tune[0].min = 10; }, /the value in the code, 9, is outside 10–13/],
  ['tune step that misses the value', b => { b.tune[0].step = 2; }, /cannot be reached from 2 in steps of 2/],
  ['line that is too long', b => { b.code = b.code.replace('HIGH);', 'HIGH);   // ' + 'x'.repeat(50)); }, /code line 7: \d+ characters, at most 72/],
  ['focus on nothing', b => { b.chunks[1].focus = ['lamp']; }, /chunk "setup": focus "lamp" is not in the diagram/],
  ['trouble with a wrong focus', b => { b.trouble[0].focus = ['lamp']; }, /trouble 1: focus "lamp"/],
  ['a circuit that does not work', b => { b.diagram.wires = b.diagram.wires.filter(w => w.id !== 'g'); b.steps[0].wires = []; }, /diagram \(rail-no-ground\)/],
  ['the mirrored breadboard', b => { b.diagram.parts.find(p => p.id === 'bb').attrs = {}; }, /has no front:"a"/],
  ['another board than announced', b => { b.board = 'esp32'; }, /needs exactly one board of the type esp32/],
  ['level 4', b => { b.level = 4; }, /level: must be 1, 2 or 3/],
  ['two things to learn', b => { b.learn.pop(); }, /learn: needs exactly three entries/],
  ['a word that belittles', b => { b.tagline.en = 'Just one LED.'; }, /does not use the words simply, just and easy: "Just"/],
  ['an emoji', b => { b.title.tr = 'Tek ışık 💡'; }, /has no emoji/],
  ['shouting', b => { b.title.en = 'One light!!'; }, /no exclamation marks in a row/],
  ['play without a check', b => { delete b.play[0].check; }, /play 1: check must be a function/],
  ['no script', b => { delete b.script; }, /script: needs ms/],
  ['no loop()', b => { b.code = b.code.replace('loop()', 'again()'); }, /code: has no loop\(\)/]
];
for (const [name, change, message] of FAULTS) test('validateBuild finds: ' + name, () => {
  const build = sample();
  change(build);
  const problems = validateBuild(build);
  assert.ok(problems.some(p => message.test(p)), problems.join('\n') || 'no problem found');
});
test('validateBuild never throws, even on rubbish', () => {
  for (const rubbish of [null, 7, {}, {diagram: {}}, {steps: 3, diagram: {parts: [], wires: []}, code: ''}, {diagram: D([UNO, BB]), code: 'x', chunks: [{}], steps: [{}], tune: [{}], play: [{}], challenges: [{}], trouble: [{}]}]) assert.ok(validateBuild(rubbish).length > 0);
});
