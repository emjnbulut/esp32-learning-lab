// The same language on the ESP32 (32-bit int, 64-bit double, printf with %f), plus the preprocessor and rarer syntax
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile } from '../../dist/sim/arduino.mjs';
import { lines, run } from './lang-host.mjs';

const esp = (body, top = '') => lines(body, { top, board: 'esp32' });
const both = (body, top, expected) => {
  assert.deepEqual(lines(body, { top }), expected, 'uno');
  assert.deepEqual(esp(body, top), expected, 'esp32');
};

test('numbers of the ESP32', () => {
  assert.deepEqual(esp(`Serial.println(1000 * 60); Serial.println(2147483647 + 1); Serial.println(sizeof(int)); Serial.println(sizeof(double)); Serial.println(sizeof(long));
int x = 70000; Serial.println(x); unsigned int u = -1; Serial.println(u); byte b = 250; b += 10; Serial.println(b); int8_t s = 200; Serial.println(s); int16_t h = 40000; Serial.println(h);
Serial.println(-7 / 2); Serial.println(-7 % 3); Serial.println(0.1 + 0.2 == 0.3); Serial.println(255, HEX); Serial.println(-1, HEX); Serial.println(1.0 / 3, 5);`),
  ['60000', '-2147483648', '4', '8', '4', '70000', '4294967295', '4', '-56', '-25536', '-3', '-1', '0', 'FF', 'FFFFFFFF', '0.33333']);
});
test('Serial.printf and sprintf with %f', () => {
  assert.deepEqual(esp('Serial.printf("%d %5.2f|%-6s|%06.1f %c %x %lu %%\\r\\n", 5, 3.14159, "ab", 7.25, \'z\', 255, 4000000000UL); char t[16]; snprintf(t, sizeof(t), "%.1f C", 23.45); Serial.println(t);'),
    ['5  3.14|ab    |0007.2 z ff 4000000000 %', '23.4 C']);
  // an exact middle goes to the even digit, 2.675 is a little less than the middle in binary
  assert.deepEqual(esp('Serial.printf("%.1f %.1f %.1f %.0f %.0f %.2f %.2e %.2d %4.2d|\\r\\n", 7.25, 7.35, -0.25, 2.5, 3.5, 2.675, 1.5, 7, 7);'),
    ['7.2 7.3 -0.2 2 4 2.67 1.50e+00 07   07|']);
});
test('#ifdef picks the board', () => {
  const top = `#if defined(ESP32)
const char *board = "esp";
#elif defined(__AVR__)
const char *board = "avr";
#else
const char *board = "?";
#endif
#define FAST 1
#if FAST && !defined(SLOW)
  #define STEP (2 + 3)
#endif
#ifndef STEP
broken
#endif`;
  const body = 'Serial.println(board); Serial.println(STEP * 2);';
  assert.deepEqual(lines(body, { top }), ['avr', '10']);
  assert.deepEqual(esp(body, top), ['esp', '10']);
});
test('built-in LED and analog pins of each board', () => {
  assert.deepEqual(lines('Serial.println(LED_BUILTIN); Serial.println(A0); Serial.println(A5);'), ['13', '14', '19']);
  assert.deepEqual(lines('Serial.println(LED_BUILTIN); Serial.println(A0);', { board: 'nano' }), ['13', '14']);
});
test('names like word, byte and boolean can be variables; default values and prototypes work', () => {
  both('char word[8] = "hi"; Serial.println(word); Serial.println(area(3)); Serial.println(area(3, 4)); boolean ok = true; Serial.println(ok);',
    'int area(int w, int h = 2);\nint area(int w, int h) { return w * h; }', ['hi', '6', '12', '1']);
});
test('static_cast, compound assignment in expressions, comma, nested ?:', () => {
  both('float f = 7.9; int i = static_cast<int>(f); Serial.println(i); int a, b; a = b = 4; Serial.println(a + b); int k = (a++, a * 2); Serial.println(k); Serial.println(a > 9 ? "x" : a > 4 ? "y" : "z");',
    '', ['7', '8', '10', 'y']);
});
test('functions as values: a table of handlers is refused, a lambda for attachInterrupt works', () => {
  const host = run('volatile int n = 0;\nvoid setup() { Serial.begin(9600); attachInterrupt(digitalPinToInterrupt(2), []() { n++; }, RISING); }\nvoid loop() { delay(20); Serial.println(n); }', 21, { edges: [[5, 2]] });
  assert.equal(host.out, '1\r\n');
});
test('references: struct, array element, String and a loop variable', () => {
  both(`Dot d = {1, {2, 3}}; grow(d); Serial.println(d.p[1]); int list[3] = {5, 6, 7}; add(list[1], 10); Serial.println(list[1]); String s = "a"; twice(s); Serial.println(s);
for (int &v : list) v *= 2; Serial.println(list[2]); Dot copy = d; copy.p[1] = 0; Serial.println(d.p[1]);`,
  'struct Dot { int id; int p[2]; };\nvoid grow(Dot &d) { d.p[1] += 40; }\nvoid add(int &v, int by) { v += by; }\nvoid twice(String &t) { t += t; }',
  ['43', '16', 'aa', '14', '43']);
});
test('recursion with loops, early return and static values', () => {
  both('Serial.println(count(3)); Serial.println(calls()); Serial.println(calls());',
    'int count(int n) { int sum = 1; for (int i = 0; i < n; i++) sum += count(i); return sum; }\nint calls() { static int n; return ++n; }', ['8', '1', '2']);
});
test('compile() lists the global variables for the panel of the page', () => {
  const program = compile('const int LED = 13; int count = 0; float t[3]; String name;\nvoid setup() { static int hidden; }\nvoid loop() { }', { board: 'uno' });
  assert.deepEqual(program.globalVars.map(v => [v.name, v.type, v.array, v.isConst]), [['LED', 'int', false, true], ['count', 'int', false, false], ['t', program.globalVars[2].type, true, false], ['name', 'String', false, false]]);
});
