// Servo, stepper, and the chips 74HC595 and L293D
import test from 'node:test';
import assert from 'node:assert/strict';
import { lab, sketch, keys, near, lines } from './dev-kit.mjs';

const SERVO = ['uno:5V s1:V+', 'uno:GND.1 s1:GND', 'uno:9 s1:SIG'];
const servoSketch = body => sketch(`s.attach(9); ${body}`, '', '#include <Servo.h>\nServo s;');
test('servo: 600 degrees per second, only with power', () => {
  const s = lab({ s1: 'servo' }, SERVO, servoSketch('s.write(0); delay(600); s.write(180);'));
  s.runFor(500);
  near(s.state('s1').angle, 0, 0.5);
  s.runFor(250);
  near(s.state('s1').angle, 90, 4);
  s.runFor(250);
  near(s.state('s1').angle, 180, 0.5);
  assert.deepEqual(keys(s), []);
  const dead = lab({ s1: 'servo' }, SERVO.slice(1), servoSketch('s.write(0);'), { ms: 500 });
  assert.equal(dead.state('s1').angle, 90);
  assert.deepEqual(keys(dead), ['power:s1']);
  const wrong = lab({ s1: 'servo' }, [...SERVO.slice(0, 2), 'uno:6 s1:SIG'], servoSketch('s.write(0);'), { ms: 500 });
  assert.equal(wrong.state('s1').angle, 90);
  assert.deepEqual(keys(wrong), ['leg:s1']);
  const weak = lab({ s1: 'servo' }, ['uno:3V3 s1:V+', ...SERVO.slice(1)], servoSketch('s.write(180);'), { ms: 100 });
  assert.ok(weak.state('s1').angle < 140);
  assert.deepEqual(keys(weak), ['servo-weak:s1']);
});
test('servo: microseconds, read(), detach, own pulse limits, pulses made by hand', () => {
  const s = lab({ s1: 'servo' }, SERVO, servoSketch('Serial.begin(115200); s.writeMicroseconds(1000); Serial.println(s.read()); s.write(45); Serial.println(s.read()); Serial.println(s.attached()); delay(500); s.detach(); s.write(180); Serial.println(s.attached());'), { ms: 900 });
  assert.deepEqual(lines(s), ['44', '45', '1', '0']);
  near(s.state('s1').angle, 45, 0.6);
  const hand = lab({ s1: 'servo' }, SERVO, sketch('pinMode(9, OUTPUT);', 'digitalWrite(9, HIGH); delayMicroseconds(2000); digitalWrite(9, LOW); delay(18);'), { ms: 500 });
  near(hand.state('s1').angle, (2000 - 544) * 180 / 1856, 2);
  const pwm = lab({ s1: 'servo' }, SERVO, sketch('analogWrite(9, 90);'), { ms: 500 });
  assert.deepEqual(keys(pwm), ['servo-pwm:s1']);
});
test('the Servo library takes the PWM away from pins 9 and 10', () => {
  const s = lab({ s1: 'servo', r1: 'resistor', led1: 'led' }, [...SERVO, 'uno:10 r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1'], servoSketch('analogWrite(10, 60);'), { ms: 60 });
  assert.equal(s.state('led1').b, 0);
  assert.deepEqual(keys(s), ['servo-pwm']);
});
test('servo on an ESP32 with ESP32Servo', () => {
  const s = lab({ s1: 'servo' }, ['esp:VIN s1:V+', 'esp:GND.L s1:GND', 'esp:D13 s1:SIG'], sketch('s.setPeriodHertz(50); s.attach(13, 500, 2400); s.write(120);', '', '#include <ESP32Servo.h>\nServo s;'), { board: 'esp32', ms: 400 });
  near(s.state('s1').angle, 118.6, 2);
});

const STEPPER = ['uno:5V m1:VCC', 'uno:GND.1 m1:GND', 'uno:8 m1:IN1', 'uno:9 m1:IN2', 'uno:10 m1:IN3', 'uno:11 m1:IN4'];
const stepperSketch = (body, order = '8, 10, 9, 11') => sketch(body, '', `#include <Stepper.h>\nStepper m(2048, ${order});`);
test('stepper: 2048 steps are one turn, positive and negative', () => {
  const s = lab({ m1: 'stepper' }, STEPPER, stepperSketch('m.setSpeed(15); m.step(2048); m.step(-512);'));
  s.runFor(3990);
  near(s.state('m1').angle, 360, 6);
  s.runFor(1200);
  near(s.state('m1').angle, 270, 0.3);
  assert.equal(s.state('m1').coils.filter(Boolean).length, 2);
  assert.deepEqual(keys(s), []);
});
test('stepper: wrong pin order trembles, too fast stands still, no power does nothing', () => {
  const order = lab({ m1: 'stepper' }, STEPPER, stepperSketch('m.setSpeed(10); m.step(512);', '8, 9, 10, 11'), { ms: 1800 });
  assert.ok(Math.abs(order.state('m1').angle) < 1);
  assert.deepEqual(keys(order), ['stepper-order:m1']);
  const fast = lab({ m1: 'stepper' }, STEPPER, stepperSketch('m.setSpeed(60); m.step(2048);'), { ms: 1500 });
  assert.ok(Math.abs(fast.state('m1').angle) < 20);
  assert.deepEqual(keys(fast), ['stepper-fast:m1']);
  const dead = lab({ m1: 'stepper' }, STEPPER.slice(1), stepperSketch('m.setSpeed(10); m.step(512);'), { ms: 1800 });
  assert.equal(dead.state('m1').angle, 0);
  assert.deepEqual(keys(dead), ['power:m1']);
});
test('stepper moved by a hand-written half-step sequence', () => {
  const s = lab({ m1: 'stepper' }, STEPPER, sketch(`for (int i = 0; i < 4; i++) pinMode(8 + i, OUTPUT);
    for (int n = 0; n < 1024; n++) { byte p = seq[n % 8]; for (int i = 0; i < 4; i++) digitalWrite(8 + i, bitRead(p, i)); delay(2); }`, '',
    'byte seq[8] = {B0001, B0011, B0010, B0110, B0100, B1100, B1000, B1001};'), { ms: 2300 });
  near(s.state('m1').angle, 90, 0.5); // 4096 half steps are one turn
});

const SHIFT = ['uno:5V c1:VCC', 'uno:GND.1 c1:GND', 'uno:5V c1:MR', 'uno:GND.1 c1:OE', 'uno:2 c1:DS', 'uno:3 c1:STCP', 'uno:4 c1:SHCP'];
const SEND = (value, more = '') => sketch(`pinMode(2, OUTPUT); pinMode(3, OUTPUT); pinMode(4, OUTPUT); digitalWrite(3, LOW); shiftOut(2, 4, MSBFIRST, ${value}); digitalWrite(3, HIGH); ${more}`);
test('74HC595: outputs drive LEDs, OE and MR decide', () => {
  const lamp = { r1: 'resistor', led1: 'led', r2: 'resistor', led2: 'led' };
  const lampWires = ['c1:Q0 r1:1', 'r1:2 led1:A', 'led1:C uno:GND.1', 'c1:Q7 r2:1', 'r2:2 led2:A', 'led2:C uno:GND.1'];
  const s = lab({ c1: 'shift595', ...lamp }, [...SHIFT, ...lampWires], SEND('0x81'), { ms: 50 });
  assert.deepEqual(s.state('c1'), { out: 0x81 });
  assert.ok(s.state('led1').b > 0.8 && s.state('led2').b > 0.8);
  const one = lab({ c1: 'shift595', ...lamp }, [...SHIFT, ...lampWires], SEND('0x01'), { ms: 50 });
  assert.ok(one.state('led1').b > 0.8 && one.state('led2').b === 0);
  const without = missing => lab({ c1: 'shift595' }, SHIFT.filter(w => !w.includes('c1:' + missing)), SEND('0xFF'), { ms: 50 });
  for (const [pin, key] of [['MR', 'mr:c1'], ['OE', 'oe:c1'], ['VCC', 'power:c1']]) {
    const broken = without(pin);
    assert.deepEqual([broken.state('c1').out, keys(broken)], [0, [key]], pin);
  }
  const swapped = lab({ c1: 'shift595' }, SHIFT.map(w => w.replace('uno:3 ', 'uno:X ').replace('uno:4 ', 'uno:3 ').replace('uno:X ', 'uno:4 ')), SEND('0xA5'), { ms: 50 });
  assert.notEqual(swapped.state('c1').out, 0xa5);
});
test('74HC595: two chips in a row, and SPI.transfer()', () => {
  const second = ['uno:5V c2:VCC', 'uno:GND.1 c2:GND', 'uno:5V c2:MR', 'uno:GND.1 c2:OE', 'c1:Q7S c2:DS', 'uno:3 c2:STCP', 'uno:4 c2:SHCP'];
  const s = lab({ c1: 'shift595', c2: 'shift595' }, [...SHIFT, ...second], SEND('0x12', 'digitalWrite(3, LOW); shiftOut(2, 4, MSBFIRST, 0x12); shiftOut(2, 4, MSBFIRST, 0x34); digitalWrite(3, HIGH);'), { ms: 50 });
  assert.deepEqual([s.state('c2').out, s.state('c1').out], [0x12, 0x34]);
  const spi = lab({ c1: 'shift595' }, SHIFT.map(w => w.replace('uno:2 ', 'uno:11 ').replace('uno:4 ', 'uno:13 ').replace('uno:3 ', 'uno:10 ')),
    sketch('SPI.begin(); pinMode(10, OUTPUT); digitalWrite(10, LOW); SPI.transfer(0x5A); digitalWrite(10, HIGH);', '', '#include <SPI.h>'), { ms: 20 });
  assert.equal(spi.state('c1').out, 0x5a);
});

const BRIDGE = ['uno:5V u1:VCC1', 'uno:5V u1:VCC2', 'uno:GND.1 u1:GND.1', 'uno:9 u1:EN12', 'uno:7 u1:1A', 'uno:8 u1:2A', 'u1:1Y m1:+', 'u1:2Y m1:-'];
const RUN = (a, b, en = 'digitalWrite(9, HIGH)') => sketch(`pinMode(7, OUTPUT); pinMode(8, OUTPUT); pinMode(9, OUTPUT); digitalWrite(7, ${a}); digitalWrite(8, ${b}); ${en};`);
test('L293D: both directions, brake, PWM on EN, missing wires', () => {
  const speed = (code, wires = BRIDGE) => { const s = lab({ u1: 'l293d', m1: 'motor' }, wires, code, { ms: 1500 }); return [s.state('m1').speed, keys(s)]; };
  const [forward, none] = speed(RUN('HIGH', 'LOW'));
  assert.ok(forward > 0.3, 'forward ' + forward);
  assert.deepEqual(none, []);
  near(speed(RUN('LOW', 'HIGH'))[0], -forward, 0.01);
  assert.equal(speed(RUN('HIGH', 'HIGH'))[0], 0);
  assert.equal(speed(RUN('HIGH', 'LOW', 'digitalWrite(9, LOW)'))[0], 0);
  const [slow] = speed(RUN('HIGH', 'LOW', 'analogWrite(9, 170)'));
  assert.ok(slow > 0.02 && slow < forward, 'slow ' + slow);
  assert.deepEqual(speed(RUN('HIGH', 'LOW'), BRIDGE.filter(w => !w.includes('EN12'))), [0, ['enable-EN12:u1']]);
  assert.deepEqual(speed(RUN('HIGH', 'LOW'), BRIDGE.filter(w => !w.includes('VCC2'))), [0, ['vcc2:u1']]);
  assert.deepEqual(speed(RUN('HIGH', 'LOW'), BRIDGE.filter(w => !w.includes('VCC1'))), [0, ['power:u1']]);
  // a 9 V battery for the motor makes it faster
  const battery = lab({ u1: 'l293d', m1: 'motor', b1: 'battery9v' }, [...BRIDGE.filter(w => !w.includes('VCC2')), 'b1:+ u1:VCC2', 'b1:- uno:GND.2'], RUN('HIGH', 'LOW'), { ms: 1500 });
  assert.ok(battery.state('m1').speed > 0.9);
});
