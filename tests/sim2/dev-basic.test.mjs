// Board, lamps, resistors, switches, transistors, capacitors, buzzer and DC motor
import test from 'node:test';
import assert from 'node:assert/strict';
import { lab, sketch, keys, near, lines } from './dev-kit.mjs';

const LAMP = { r1: ['resistor', { ohms: 220 }], led1: ['led', { color: 'red' }] };
const ON = pin => sketch(`pinMode(${pin}, OUTPUT); digitalWrite(${pin}, HIGH);`);

test('an LED on pin 13 lights together with the LED of the board', () => {
  const s = lab(LAMP, ['uno:13 r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1'], ON(13), { ms: 50 });
  near(s.state('led1').b, 1, 0.01);
  assert.deepEqual(s.state('uno'), { power: true, led13: 1, tx: 0, rx: 0 });
  assert.deepEqual(keys(s), []);
});
test('an LED the wrong way round stays dark, without a resistor it gets a warning', () => {
  const wrong = lab(LAMP, ['uno:13 r1:1', 'r1:2 led1:C', 'led1:A uno:GND.1'], ON(13), { ms: 50 });
  assert.equal(wrong.state('led1').b, 0);
  const bare = lab({ led1: 'led' }, ['uno:8 led1:A', 'led1:C uno:GND.1'], ON(8), { ms: 50 });
  assert.ok(keys(bare).includes('ledled1'));
  assert.ok(keys(bare).includes('over8'));
});
test('analogWrite dims on a PWM pin; on the other pins it only switches and a warning explains why', () => {
  const code = pin => sketch(`analogWrite(${pin}, 64);`);
  const wires = pin => [`uno:${pin} r1:1`, 'r1:2 led1:A', 'led1:C uno:GND.1'];
  near(lab(LAMP, wires(9), code(9), { ms: 50 }).state('led1').b, 0.3, 0.05);
  const low = lab(LAMP, wires(8), code(8), { ms: 50 });
  assert.equal(low.state('led1').b, 0);
  assert.deepEqual(keys(low), ['nopwm8']);
  const high = lab(LAMP, wires(8), sketch('analogWrite(8, 200);'), { ms: 50 });
  near(high.state('led1').b, 1, 0.01);
});
test('a slow blink shows on and off, a very fast one looks half bright', () => {
  const blink = us => lab(LAMP, ['uno:13 r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1'],
    sketch('pinMode(13, OUTPUT);', `digitalWrite(13, HIGH); delayMicroseconds(${us}); digitalWrite(13, LOW); delayMicroseconds(${us});`));
  const slow = lab(LAMP, ['uno:13 r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1'], sketch('pinMode(13, OUTPUT);', 'digitalWrite(13, HIGH); delay(200); digitalWrite(13, LOW); delay(200);'));
  slow.runFor(100);
  near(slow.state('led1').b, 1, 0.01);
  slow.runFor(200);
  near(slow.state('led1').b, 0, 0.01);
  const fast = blink(1000).runFor(200);
  near(fast.state('led1').b, 0.5, 0.1);
});
test('an RGB LED mixes its channels, common anode works the other way round', () => {
  const wires = common => ['uno:9 r1:1', 'r1:2 rgb:R', 'uno:10 r2:1', 'r2:2 rgb:G', `rgb:COM uno:${common === 'anode' ? '5V' : 'GND.1'}`];
  const parts = common => ({ r1: 'resistor', r2: 'resistor', rgb: ['rgb', { common }] });
  const code = sketch('pinMode(9, OUTPUT); pinMode(10, OUTPUT); digitalWrite(9, HIGH); digitalWrite(10, LOW);');
  const cathode = lab(parts('cathode'), wires('cathode'), code, { ms: 50 }).state('rgb');
  assert.ok(cathode.r > 0.8 && cathode.g === 0 && cathode.b === 0);
  const anode = lab(parts('anode'), wires('anode'), code, { ms: 50 }).state('rgb');
  assert.ok(anode.r === 0 && anode.g > 0.8);
});
test('button: INPUT_PULLUP, the contact bounces, state follows the finger', () => {
  const code = sketch('Serial.begin(115200); pinMode(2, INPUT_PULLUP);', 'static int old = 1; int now = digitalRead(2); if (now != old) { old = now; Serial.println(now); }');
  const press = [{ at: 100, press: 'b1' }, { at: 300, release: 'b1' }];
  const clean = lab({ b1: ['button', {}] }, ['uno:2 b1:L1', 'b1:R1 uno:GND.1'], code, { ms: 500, actions: press });
  assert.deepEqual(lines(clean), ['0', '1']);
  const bouncing = lab({ b1: ['button', { bounce: true }] }, ['uno:2 b1:L1', 'b1:R1 uno:GND.1'], code, { ms: 500, actions: press });
  assert.ok(lines(bouncing).length > 2);
  assert.deepEqual(bouncing.state('b1'), { down: false });
  assert.equal(bouncing.setInput('b1', 'down', true), true);
  assert.deepEqual(bouncing.state('b1'), { down: true });
});
test('slide switch and tilt switch', () => {
  const code = sketch('Serial.begin(115200); pinMode(2, INPUT_PULLUP);', 'Serial.println(digitalRead(2)); delay(100);');
  const slide = lab({ sw: 'slideswitch' }, ['uno:2 sw:C', 'sw:2 uno:GND.1'], code, { ms: 350, actions: [{ at: 150, set: 'sw', key: 'pos', value: 1 }] });
  assert.deepEqual(lines(slide), ['1', '1', '0', '0']);
  assert.deepEqual(slide.state('sw'), { pos: 1 });
  const tilt = lab({ t1: 'tilt' }, ['uno:2 t1:1', 't1:2 uno:GND.1'], code, { ms: 350, actions: [{ at: 150, set: 't1', key: 'tilted', value: true }] });
  assert.deepEqual(lines(tilt), ['0', '0', '1', '1']);
});
test('a floating input is random and explained', () => {
  const s = lab({ b1: 'button' }, ['uno:2 b1:L1', 'b1:R1 uno:5V'], sketch('pinMode(2, INPUT); Serial.begin(115200);', 'Serial.print(digitalRead(2)); delay(5);'), { ms: 400 });
  assert.match(s.out, /0/);
  assert.match(s.out, /1/);
  assert.deepEqual(keys(s), ['float2']);
});
test('potentiometer, photoresistor, thermistor and TMP36 as voltages', () => {
  const code = sketch('Serial.begin(115200);', 'Serial.println(analogRead(A0)); delay(100);');
  const read = s => Number(lines(s).at(-1));
  const pot = lab({ p1: ['pot', { pos: 0.25 }] }, ['uno:5V p1:VCC', 'uno:GND.1 p1:GND', 'uno:A0 p1:SIG'], code, { ms: 50 });
  near(read(pot), 256, 3);
  pot.setInput('p1', 'pos', 1);
  pot.runFor(100);
  near(read(pot), 1023, 2);
  const divider = (type, attrs) => lab({ x1: [type, attrs], r1: ['resistor', { ohms: 10000 }] }, ['uno:5V x1:1', 'x1:2 uno:A0', 'x1:2 r1:1', 'r1:2 uno:GND.1'], code, { ms: 50 });
  assert.ok(read(divider('photores', { light: 0.05 })) < 130);
  assert.ok(read(divider('photores', { light: 0.95 })) > 900);
  near(read(divider('thermistor', { temp: 25 })), 512, 3);
  assert.ok(read(divider('thermistor', { temp: 50 })) > 740);
  const tmp = lab({ t1: ['tmp36', { temp: 25 }] }, ['uno:5V t1:VCC', 'uno:GND.1 t1:GND', 'uno:A0 t1:OUT'], code, { ms: 50 });
  near(read(tmp), 0.75 / 5 * 1023, 2);
  const turned = lab({ t1: ['tmp36', { temp: 25 }] }, ['uno:5V t1:GND', 'uno:GND.1 t1:VCC', 'uno:A0 t1:OUT'], code, { ms: 50 });
  assert.ok(keys(turned).includes('power:t1'));
});
test('a capacitor charges with the time constant R·C and holds its voltage', () => {
  // 10 kΩ and 10 µF: 63 % after 100 ms
  const parts = { r1: ['resistor', { ohms: 10000 }], c1: ['capacitor', { uf: 10 }] };
  const s = lab(parts, ['uno:7 r1:1', 'r1:2 c1:+', 'c1:- uno:GND.1', 'uno:A0 c1:+'], ON(7));
  s.runFor(100);
  near(s.volt('c1:+'), 3.16, 0.12);
  s.runFor(900);
  near(s.volt('c1:+'), 5, 0.02);
  assert.ok(s.solves < 600, 'solves: ' + s.solves);
  const reversed = lab({ c1: 'capacitor' }, ['uno:5V c1:-', 'uno:GND.1 c1:+'], sketch(''), { ms: 100 });
  assert.ok(keys(reversed).includes('cap-reversed:c1'));
});
test('a diode conducts in one direction only', () => {
  const at = (a, k) => lab({ d1: 'diode', r1: ['resistor', { ohms: 1000 }] }, [`uno:5V d1:${a}`, `d1:${k} r1:1`, 'r1:2 uno:GND.1'], sketch(''), { ms: 20 });
  const forward = at('A', 'K');
  assert.deepEqual(forward.state('d1'), { on: true });
  near(forward.volt('r1:1'), 4.3, 0.05);
  assert.deepEqual(at('K', 'A').state('d1'), { on: false });
});
test('buzzer: tone sets the pitch, an active one beeps with a plain HIGH', () => {
  const s = lab({ z1: 'buzzer' }, ['uno:8 z1:+', 'z1:- uno:GND.1'], sketch('tone(8, 440, 200);'));
  s.runFor(100);
  assert.equal(s.state('z1').f, 440);
  s.runFor(200);
  assert.equal(s.state('z1').f, 0);
  const active = lab({ z1: ['buzzer', { kind: 'active' }] }, ['uno:8 z1:+', 'z1:- uno:GND.1'], ON(8), { ms: 20 });
  assert.equal(active.state('z1').f, 2300);
  const hand = lab({ z1: 'buzzer' }, ['uno:8 z1:+', 'z1:- uno:GND.1'], sketch('pinMode(8, OUTPUT);', 'digitalWrite(8, HIGH); delayMicroseconds(500); digitalWrite(8, LOW); delayMicroseconds(500);'), { ms: 60 });
  near(hand.state('z1').f, 980, 30);
  const two = lab({ z1: 'buzzer', z2: 'buzzer' }, ['uno:8 z1:+', 'z1:- uno:GND.1', 'uno:7 z2:+', 'z2:- uno:GND.1'], sketch('tone(8, 440); tone(7, 880);'), { ms: 60 });
  assert.deepEqual([two.state('z1').f, two.state('z2').f, keys(two)], [440, 0, ['one-tone']]);
});

const MOTOR = { m1: 'motor', q1: 'npn', r1: ['resistor', { ohms: 220 }], d1: 'diode' };
const DRIVE = ['uno:9 r1:1', 'r1:2 q1:B', 'q1:E uno:GND.1', 'q1:C m1:-', 'm1:+ uno:5V', 'd1:A m1:-', 'd1:K m1:+'];
test('motor behind a transistor: turns, follows PWM, needs a diode', () => {
  const full = lab(MOTOR, DRIVE, ON(9), { ms: 1500 });
  assert.ok(full.state('m1').speed > 0.75, 'speed ' + full.state('m1').speed);
  assert.equal(full.state('q1').on, 1);
  assert.deepEqual(keys(full), []);
  const half = lab(MOTOR, DRIVE, sketch('analogWrite(9, 128);'), { ms: 1500 });
  assert.ok(half.state('m1').speed > 0.2 && half.state('m1').speed < 0.6, 'speed ' + half.state('m1').speed);
  const noDiode = lab({ ...MOTOR, d1: 'led' }, DRIVE.slice(0, 5), ON(9), { ms: 200 });
  assert.deepEqual(keys(noDiode), ['flyback:m1']);
});
test('a motor directly on a pin does not turn', () => {
  const s = lab({ m1: 'motor' }, ['uno:9 m1:+', 'm1:- uno:GND.1'], ON(9), { ms: 500 });
  assert.equal(s.state('m1').speed, 0);
  assert.deepEqual(keys(s), ['motor-pin:m1']);
});
test('a motor on a battery turns, the other way round it turns backwards', () => {
  const at = (plus, minus) => lab({ m1: 'motor', b1: 'battery9v' }, [`b1:+ m1:${plus}`, `b1:- m1:${minus}`], sketch(''), { ms: 1500 }).state('m1').speed;
  near(at('+', '-'), 1, 0.01);
  near(at('-', '+'), -1, 0.01);
});

test('7-segment digit: resistors, common anode, and four values by multiplexing look steady', () => {
  const pins = { A: 2, B: 3, C: 4, D: 5, E: 6, F: 7, G: 8 };
  const parts = { d: 'seg7' }, wires = ['d:COM.1 uno:GND.1'];
  for (const [seg, pin] of Object.entries(pins)) {
    parts['r' + seg] = 'resistor';
    wires.push(`uno:${pin} r${seg}:1`, `r${seg}:2 d:${seg}`);
  }
  const s = lab(parts, wires, sketch('for (int i = 2; i <= 8; i++) pinMode(i, OUTPUT); digitalWrite(3, HIGH); digitalWrite(4, HIGH);'), { ms: 30 });
  const { segs } = s.state('d');
  assert.ok(segs.B > 0.8 && segs.C > 0.8);
  assert.deepEqual([segs.A, segs.D, segs.E, segs.F, segs.G, segs.DP], [0, 0, 0, 0, 0, 0]);
  const flicker = lab(parts, wires, sketch('for (int i = 2; i <= 8; i++) pinMode(i, OUTPUT);', 'digitalWrite(2, HIGH); delay(2); digitalWrite(2, LOW); delay(6);'), { ms: 300 });
  near(flicker.state('d').segs.A, 0.25, 0.08);
});
test('no board, two boards, wrong pin numbers', () => {
  const alone = lab(LAMP, [], ON(13), { board: null, ms: 20 });
  assert.deepEqual(keys(alone), ['no-board']);
  const two = lab({ ...LAMP, second: 'uno' }, [], ON(13), { ms: 20 });
  assert.deepEqual(keys(two), ['two-boards']);
  assert.equal(two.state('second').power, false);
  assert.deepEqual(keys(lab({}, [], ON(22), { ms: 20 })), ['pin22']);
  assert.deepEqual(keys(lab({}, [], sketch('analogRead(9);'), { ms: 20 })), ['adc9']);
  const nano = lab({ p1: 'pot' }, ['nano:5V p1:VCC', 'nano:GND.1 p1:GND', 'nano:A6 p1:SIG'], sketch('Serial.begin(9600); Serial.println(analogRead(A6)); pinMode(A6, OUTPUT);'), { board: 'nano', ms: 50 });
  near(Number(lines(nano)[0]), 512, 3);
  assert.deepEqual(keys(nano), ['analog-only20']);
});
test('stop() switches everything off, reset starts again', () => {
  const s = lab(LAMP, ['uno:13 r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1'], ON(13), { ms: 50 });
  s.stop();
  assert.equal(s.state('led1').b, 0);
  assert.equal(s.state('uno').power, false);
  assert.equal(s.start(), null);
  s.runFor(50);
  near(s.state('led1').b, 1, 0.01);
});
