// Sensor and input modules: working, without power, wired wrongly
import test from 'node:test';
import assert from 'node:assert/strict';
import { lab, sketch, keys, near, lines } from './dev-kit.mjs';

const ANALOG = sketch('Serial.begin(115200);', 'Serial.println(analogRead(A0)); delay(100);');
const DIGITAL = sketch('Serial.begin(115200); pinMode(2, INPUT);', 'Serial.println(digitalRead(2)); delay(100);');
const last = s => Number(lines(s).at(-1));

test('analog modules: value at rest, value when triggered, no power', () => {
  // [type, plus, minus, output, input key, low value -> reading, high value -> reading]
  const table = [
    ['water', '+', '-', 'S', 'level', [0, 5, 8], [1, 634, 12]],
    ['soil', 'VCC', 'GND', 'AO', 'moist', [0, 1018, 8], [1, 256, 12]],
    ['flame', 'VCC', 'GND', 'AO', 'flame', [0, 1000, 15], [1, 51, 12]],
    ['gas', 'VCC', 'GND', 'AO', 'ppm', [0, 82, 12], [1, 849, 15]],
    ['ldr', 'VCC', 'GND', 'SIG', 'light', [0, 170, 6], [1, 852, 8]]
  ];
  for (const [type, plus, minus, out, key, low, high] of table) {
    const wires = [`uno:5V x1:${plus}`, `uno:GND.1 x1:${minus}`, `uno:A0 x1:${out}`];
    for (const [value, reading, tolerance] of [low, high]) {
      const s = lab({ x1: type }, wires, ANALOG, { ms: 250, actions: [{ at: 20, set: 'x1', key, value }] });
      near(last(s), reading, tolerance, type);
      assert.equal(s.state('x1')[key], value);
      assert.deepEqual(keys(s), [], type);
    }
    const dead = lab({ x1: [type, { [key]: 1 }] }, wires.slice(1), ANALOG, { ms: 250 });
    assert.ok(last(dead) <= 2 || keys(dead).length > 0, type + ' without power reads ' + last(dead));
  }
});
test('digital outputs of the comparator modules go LOW when they see something', () => {
  for (const [type, key] of [['soil', 'moist'], ['flame', 'flame'], ['gas', 'ppm']]) {
    const s = lab({ x1: type }, ['uno:5V x1:VCC', 'uno:GND.1 x1:GND', 'uno:2 x1:DO'], DIGITAL,
      { ms: 380, actions: [{ at: 0, set: 'x1', key, value: 0 }, { at: 150, set: 'x1', key, value: 1 }] });
    assert.deepEqual(lines(s).slice(1), ['1', '0', '0'], type);
  }
});
test('sound sensor: louder means wider swings, a clap pulses DO', () => {
  const swing = level => {
    const s = lab({ m: ['sound', { level }] }, ['uno:5V m:VCC', 'uno:GND.1 m:GND', 'uno:A0 m:AO'],
      sketch('Serial.begin(115200); int lo = 1023, hi = 0; for (int i = 0; i < 200; i++) { int v = analogRead(A0); lo = min(lo, v); hi = max(hi, v); delay(1); } Serial.println(hi - lo);'), { ms: 400 });
    return last(s);
  };
  assert.ok(swing(0.05) < 80, 'quiet ' + swing(0.05));
  assert.ok(swing(0.9) > 500, 'loud ' + swing(0.9));
  const clap = lab({ m: 'sound' }, ['uno:5V m:VCC', 'uno:GND.1 m:GND', 'uno:2 m:DO'],
    sketch('Serial.begin(115200); pinMode(2, INPUT);', 'if (digitalRead(2)) { Serial.println("clap"); delay(200); }'), { ms: 800, actions: [{ at: 300, set: 'm', key: 'clap', value: true }] });
  assert.deepEqual(lines(clap), ['clap']);
});
test('touch, infrared obstacle and PIR sensors', () => {
  const run = (type, out, key) => lab({ x1: type }, ['uno:5V x1:VCC', 'uno:GND.1 x1:GND', `uno:2 x1:${out}`], DIGITAL,
    { ms: 350, actions: [{ at: 150, set: 'x1', key, value: true }] });
  assert.deepEqual(lines(run('touch', 'SIG', 'down')), ['0', '0', '1', '1']);
  assert.deepEqual(lines(run('irobst', 'OUT', 'near')), ['1', '1', '0', '0']);
  assert.deepEqual(lines(run('pir', 'OUT', 'motion')), ['0', '0', '1', '1']);
  const dead = lab({ x1: 'touch' }, ['uno:GND.1 x1:GND', 'uno:2 x1:SIG'], sketch('pinMode(2, INPUT);', 'digitalRead(2); delay(5);'), { ms: 300 });
  assert.deepEqual(keys(dead), ['power:x1']);
});
test('a touch sensor wakes an interrupt', () => {
  const s = lab({ x1: 'touch' }, ['uno:5V x1:VCC', 'uno:GND.1 x1:GND', 'uno:2 x1:SIG'],
    sketch('Serial.begin(115200); attachInterrupt(digitalPinToInterrupt(2), hit, RISING);', 'if (n != old) { old = n; Serial.println(n); }', 'volatile int n = 0; int old = 0; void hit() { n++; }'),
    { ms: 400, actions: [100, 200, 300].flatMap(at => [{ at, set: 'x1', key: 'down', value: true }, { at: at + 50, set: 'x1', key: 'down', value: false }]) });
  assert.deepEqual(lines(s), ['1', '2', '3']);
});

const PING = sketch('Serial.begin(115200); pinMode(7, OUTPUT); pinMode(8, INPUT);',
  'digitalWrite(7, LOW); delayMicroseconds(2); digitalWrite(7, HIGH); delayMicroseconds(10); digitalWrite(7, LOW); long d = pulseIn(8, HIGH, 30000); Serial.println(d); delay(60);');
const SONAR = ['uno:5V h1:VCC', 'uno:GND.1 h1:GND', 'uno:7 h1:TRIG', 'uno:8 h1:ECHO'];
test('HC-SR04: 58 µs per centimetre, nothing without power, warnings for swapped wires', () => {
  const s = lab({ h1: ['hcsr04', { cm: 60 }] }, SONAR, PING, { ms: 150 });
  near(last(s), 3480, 8);
  s.setInput('h1', 'cm', 12);
  s.runFor(200);
  near(last(s), 696, 8);
  assert.ok(s.state('h1').pings >= 4);
  assert.deepEqual(keys(s), []);
  const dead = lab({ h1: 'hcsr04' }, SONAR.slice(1), PING, { ms: 150 });
  assert.equal(last(dead), 0);
  assert.deepEqual(keys(dead), ['power:h1']);
  const swapped = lab({ h1: 'hcsr04' }, ['uno:5V h1:VCC', 'uno:GND.1 h1:GND', 'uno:8 h1:TRIG', 'uno:7 h1:ECHO'], PING, { ms: 150 });
  assert.equal(last(swapped), 0);
  assert.deepEqual(keys(swapped), ['swapped:h1']);
  const noTrigger = lab({ h1: 'hcsr04' }, SONAR, sketch('', 'pulseIn(8, HIGH, 10000);'), { ms: 100 });
  assert.deepEqual(keys(noTrigger), ['no-trig:h1']);
});
test('HC-SR04 read by hand with micros() gives the same time', () => {
  const s = lab({ h1: ['hcsr04', { cm: 100 }] }, SONAR, sketch('Serial.begin(115200); pinMode(7, OUTPUT); pinMode(8, INPUT);',
    'digitalWrite(7, HIGH); delayMicroseconds(10); digitalWrite(7, LOW); while (digitalRead(8) == LOW) {} unsigned long t = micros(); while (digitalRead(8) == HIGH) {} Serial.println(micros() - t); delay(60);'), { ms: 100 });
  near(last(s), 5800, 30);
});

test('joystick: two dividers and a button to ground', () => {
  const s = lab({ j: 'joystick' }, ['uno:5V j:5V', 'uno:GND.1 j:GND', 'uno:A0 j:VRX', 'uno:A1 j:VRY', 'uno:2 j:SW'],
    sketch('Serial.begin(115200); pinMode(2, INPUT_PULLUP);', 'Serial.print(analogRead(A0)); Serial.print(" "); Serial.print(analogRead(A1)); Serial.print(" "); Serial.println(digitalRead(2)); delay(100);'),
    { ms: 250, actions: [{ at: 120, set: 'j', key: 'x', value: 1 }, { at: 120, set: 'j', key: 'y', value: 0.25 }, { at: 120, set: 'j', key: 'down', value: true }] });
  const [first, , third] = lines(s).map(l => l.split(' ').map(Number));
  near(first[0], 512, 3);
  assert.equal(first[2], 1);
  near(third[0], 1022, 2);
  near(third[1], 256, 4);
  assert.equal(third[2], 0);
  assert.deepEqual(s.state('j'), { x: 1, y: 0.25, down: true });
});
test('rotary encoder: quadrature on CLK and DT, both directions, the button', () => {
  const count = sketch('Serial.begin(115200); pinMode(2, INPUT); pinMode(3, INPUT); pinMode(4, INPUT_PULLUP); old = digitalRead(2);',
    'int clk = digitalRead(2); if (clk != old && clk == LOW) { if (digitalRead(3) == HIGH) n++; else n--; Serial.println(n); } old = clk; if (digitalRead(4) == LOW) { Serial.println("SW"); delay(500); }', 'int n = 0, old;');
  const s = lab({ e: 'encoder' }, ['uno:5V e:+', 'uno:GND.1 e:GND', 'uno:2 e:CLK', 'uno:3 e:DT', 'uno:4 e:SW'], count,
    { ms: 600, actions: [{ at: 50, set: 'e', key: 'steps', value: 3 }, { at: 200, set: 'e', key: 'steps', value: -2 }, { at: 300, set: 'e', key: 'down', value: true }, { at: 400, set: 'e', key: 'down', value: false }] });
  assert.deepEqual(lines(s), ['1', '2', '3', '2', '1', 'SW']);
  assert.deepEqual(s.state('e'), { steps: 1, down: false });
});
test('keypad scanned by hand', () => {
  const code = sketch('Serial.begin(115200); for (int i = 0; i < 4; i++) { pinMode(rows[i], INPUT_PULLUP); pinMode(cols[i], INPUT); }',
    `for (int c = 0; c < 4; c++) {
      pinMode(cols[c], OUTPUT); digitalWrite(cols[c], LOW);
      for (int r = 0; r < 4; r++) if (digitalRead(rows[r]) == LOW) { Serial.println(names[r][c]); while (digitalRead(rows[r]) == LOW) {} delay(20); }
      pinMode(cols[c], INPUT);
    }`, "int rows[4] = {9, 8, 7, 6}; int cols[4] = {5, 4, 3, 2}; char names[4][4] = {{'1','2','3','A'},{'4','5','6','B'},{'7','8','9','C'},{'*','0','#','D'}};");
  const wires = [9, 8, 7, 6].map((p, i) => `uno:${p} k:R${i + 1}`).concat([5, 4, 3, 2].map((p, i) => `uno:${p} k:C${i + 1}`));
  const actions = ['7', 'B', '0'].flatMap((key, i) => [{ at: 50 + i * 150, set: 'k', key: 'key', value: key }, { at: 120 + i * 150, set: 'k', key: 'key', value: null }]);
  assert.deepEqual(lines(lab({ k: 'keypad' }, wires, code, { ms: 600, actions })), ['7', 'B', '0']);
});
test('relay: switches with the pin, draws the coil current, not without power', () => {
  const wires = ['uno:5V k1:VCC', 'uno:GND.1 k1:GND', 'uno:7 k1:IN'];
  const on = lab({ k1: 'relay' }, wires, sketch('pinMode(7, OUTPUT); digitalWrite(7, LOW);'), { ms: 20 });
  assert.deepEqual(on.state('k1'), { on: true });
  near(on.electric().parts.k1, 0.072, 0.01);
  assert.deepEqual(lab({ k1: 'relay' }, wires, sketch('pinMode(7, OUTPUT); digitalWrite(7, HIGH);'), { ms: 20 }).state('k1'), { on: false });
  assert.deepEqual(lab({ k1: 'relay' }, wires.slice(1), sketch('pinMode(7, OUTPUT); digitalWrite(7, LOW);'), { ms: 20 }).state('k1'), { on: false });
});
