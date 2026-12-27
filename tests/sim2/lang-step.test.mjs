// host.line, host.lineStop, interrupts and time: what the simulator and the slow-motion button need from the interpreter
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { run, start } from './lang-host.mjs';

// Goes from line to line like stepLine() of the simulator and returns the lines that were reached
function walk(source, count, options) {
  const host = start(source, options), seen = [];
  host.lineStop = line => { seen.push(line); return true; };
  host.deadline = 1e12;
  while (seen.length < count) host.gen.next();
  return { host, seen };
}

test('stops before every line: declarations, loops, functions, if and else', () => {
  const { seen } = walk(`int x = 1;
int twice(int v) {
  int r = v * 2;
  return r;
}
void setup() {
  for (int i = 0; i < 2; i++) {
    x = twice(x);
  }
  if (x > 100) {
    x = 0;
  } else {
    x++;
  }
}
void loop() {
  x--;
}`, 22);
  assert.deepEqual(seen, [1, 7, 8, 3, 4, 7, 8, 3, 4, 7, 10, 13, 17, 17, 17, 17, 17, 17, 17, 17, 17, 17]);
});

test('the statement of the line has not run yet when the machine stops', () => {
  const host = start('void setup() {\n  digitalWrite(4, HIGH);\n  digitalWrite(5, HIGH);\n}\nvoid loop() { }');
  host.lineStop = () => true;
  host.deadline = 1e9;
  host.gen.next();
  assert.deepEqual([host.line, host.levels[4]], [2, undefined]);
  host.gen.next();
  assert.deepEqual([host.line, host.levels[4], host.levels[5]], [3, 1, undefined]);
});

test('one statement per line is one step, two statements on a line as well', () => {
  const { seen } = walk('int a = 0;\nvoid setup() {\n  a = 1; a = 2;\n  a = 3;\n}\nvoid loop() {\n  a++;\n  a--;\n}', 7);
  assert.deepEqual(seen, [1, 3, 4, 7, 8, 7, 8]);
});

test('a delay stays on its line until the deadline', () => {
  const host = start('void setup() {\n  delay(100);\n  digitalWrite(4, HIGH);\n}\nvoid loop() { }');
  host.runTo(50);
  assert.equal(host.line, 2);
  host.runTo(101);
  assert.equal(host.levels[4], 1);
});

test('an error of a library gets the line that was running', () => {
  const host = start('#include <Servo.h>\nServo s;\nvoid setup() {\n  s.attach(9);\n\n  s.write(5);\n}\nvoid loop() { }', {
    objects: { Servo: () => ({ write: () => { throw new (class CodeError extends Error {})('x'); } }) }
  });
  assert.throws(() => host.runTo(10));
  assert.equal(host.line, 6);
});

const folder = new URL('./lang-fixtures/', import.meta.url);
for (const name of ['real/Flow1', 'real/Structs1', 'real/CText', 'kit/shift_register', 'kit/seven_segment', 'kit/melody']) {
  test(`${name}: slow motion and short time slices give the same result as running normally`, () => {
    const source = fs.readFileSync(new URL(`${name}/${name.split('/')[1]}.ino`, folder), 'utf8');
    const normal = run(source, 700);
    const slow = start(source);
    slow.lineStop = () => true;
    slow.runTo(700);
    assert.equal(slow.out, normal.out);
    assert.deepEqual(slow.edges, normal.edges);
    const slices = start(source);
    for (let ms = 0.013; ms < 700; ms += 0.37) slices.runTo(ms);
    slices.runTo(700);
    assert.equal(slices.out, normal.out);
    assert.deepEqual(slices.edges, normal.edges);
  });
}

test('interrupts run between statements, wait while they are switched off, and never inside each other', () => {
  const source = `volatile int hits = 0;
void hit() { hits++; }
void setup() { Serial.begin(9600); attachInterrupt(digitalPinToInterrupt(2), hit, FALLING); }
void loop() {
  noInterrupts();
  delay(20);
  Serial.println(hits);
  interrupts();
  delay(20);
  Serial.println(hits);
}`;
  assert.equal(run(source, 41, { edges: [[5, 2], [10, 2]] }).out, '0\r\n2\r\n');
});
test('digitalPinToInterrupt, attachInterrupt(0) and attachInterrupt(1) mean pins 2 and 3 of the Uno', () => {
  const host = run('void f() { }\nvoid setup() { attachInterrupt(0, f, RISING); attachInterrupt(digitalPinToInterrupt(3), f, CHANGE); }\nvoid loop() { }');
  assert.deepEqual(Object.keys(host.irqs), ['2', '3']);
});
test('delay() in an interrupt function gives a warning', () => {
  const host = run('void f() { delay(1); }\nvoid setup() { attachInterrupt(0, f, RISING); }\nvoid loop() { }', 20, { edges: [[5, 2]] });
  assert.deepEqual(host.warnings.map(w => w.key), ['isr-delay']);
});

test('pulseIn waits for the pulse and gives its length', () => {
  const host = run('void setup() { Serial.begin(9600); Serial.println(pulseIn(7, HIGH)); Serial.println(millis()); Serial.println(pulseIn(8, HIGH, 5000)); }\nvoid loop() { }',
    50, { pulse: pin => (pin === 7 ? 2900 : 0) });
  assert.deepEqual(host.out.split('\r\n').slice(0, 3), ['2900', '2', '0']);
});

test('shiftOut sets the data before each rising clock edge, in both directions', () => {
  for (const [order, bits] of [['MSBFIRST', '10110001'], ['LSBFIRST', '10001101']]) {
    let read = '';
    const host = start(`void setup() { shiftOut(4, 5, ${order}, B10110001); }\nvoid loop() { }`);
    const write = host.digitalWrite.bind(host);
    host.digitalWrite = (pin, level) => { if (pin === 5 && level) read += host.levels[4]; write(pin, level); };
    host.runTo(5);
    assert.equal(read, bits);
  }
});
test('shiftIn reads while the clock is high', () => {
  let bit = 0;
  const host = start('void setup() { Serial.begin(9600); Serial.println(shiftIn(4, 5, MSBFIRST), BIN); }\nvoid loop() { }', { digital: () => '11001010'[bit++] === '1' ? 1 : 0 });
  assert.equal(host.runTo(5).out, '11001010\r\n');
});

test('millis() of the Uno and the ESP32 wraps around like an unsigned long', () => {
  const host = start('void setup() { Serial.begin(9600); }\nvoid loop() { unsigned long a = millis(); delay(2000); Serial.println(millis() - a); }');
  host.clock = 4294966296 * 1000;
  host.deadline = host.clock + 2001000;
  while (host.clock < host.deadline) host.gen.next();
  assert.equal(host.out, '2000\r\n');
});

test('at least a million statements per second', () => {
  // the real figure is about ten times higher; this only catches a serious slowdown
  const t = performance.now();
  run('int a[8]; long sum = 0;\nvoid setup() { }\nvoid loop() { for (int i = 0; i < 8; i++) { a[i] += i; sum += a[i] & 7; } }', 5000);
  assert.ok(1e6 / ((performance.now() - t) / 1000) > 1e6 / 5, 'too slow');
});
