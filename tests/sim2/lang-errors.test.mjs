// What a beginner sees after a typical mistake: the place (line:column) and a sentence that says what to do
import test from 'node:test';
import assert from 'node:assert/strict';
import { problem, problemIn, warningsOf } from './lang-host.mjs';

const EMPTY = 'void setup() { }\nvoid loop() { }';
// the statement stands on line 3 of the sketch
const cases = (title, list, options) => test(title, () => {
  for (const [code, message] of list) assert.equal(problemIn(code, '', options), message, code);
});

cases('forgotten characters', [
  ['int x = 5', '3:10 Expected ";" at the end of this line'],
  ['digitalWrite(13, HIGH)', '3:23 Expected ";" at the end of this line'],
  ['int x = 0; while (x < 3) x++', '3:29 Expected ";" at the end of this line'],
  ['int x = 0; if (x == 5 { }', '3:23 Expected ")" before "{"'],
  ['delay(100', '4:1 Expected ")" before "}"'],
  ['int x = 0; if (x == 5) {', '5:6 "loop()" starts inside another function. Is a "}" missing above it?'],
  ['pinMode(13, OUTPUT); }', '4:1 There is one "}" too many: the function above is already closed'],
  ['Serial.println("abc);', '3:16 Text is not closed with "'],
  ['Serial.println(\u201cabc\u201d);', '3:16 Curly quotes from a web page do not work in code: type the straight quotes " or \' yourself'],
  ['else { }', '3:1 "else" without a matching "if" (check the braces before it)']
]);
cases('misspelled names get a suggestion', [
  ['digitalwrite(13, HIGH);', '3:1 "digitalwrite" was not declared. Did you mean "digitalWrite"?'],
  ['int ledPin = 5; digitalWrite(ledpin, HIGH);', '3:30 "ledpin" was not declared. Did you mean "ledPin"?'],
  ['serial.println(1);', '3:1 "serial" was not declared. Did you mean "Serial"?'],
  ['Serial.printn("x");', '3:8 Serial.printn() does not exist. Did you mean Serial.println()?'],
  ['Int x = 5;', '3:1 "Int" is not a type. Did you mean "int"?'],
  ['bool b = tru;', '3:10 "tru" was not declared. Did you mean "true"?'],
  ['String s = "a"; s.lenght();', '3:19 String has no function "lenght". Did you mean "length"?'],
  ['myFunction(3);', '3:1 "myFunction" was not declared. Check the spelling, or write the function first.'],
  ['qqq = 3;', '3:1 "qqq" was not declared. Check the spelling (upper/lower case matters) or declare it first.']
]);
cases('wrong arguments and types', [
  ['digitalWrite(13);', '3:1 digitalWrite() takes 2 arguments, not 1'],
  ['tone(8);', '3:1 tone() takes 2–3 arguments, not 1'],
  ['int x = "5";', '3:9 Text cannot be stored in the number variable "x"'],
  ['char c = "a";', "3:10 Use single quotes for one character: 'a'"],
  ["char c = 'ab';", '3:10 A char literal holds one character: use double quotes for text'],
  ['String s = 5;', '3:12 A number does not become text by itself: write String(…) around it'],
  ['String s = "a" + "b";', '3:16 Text in quotes cannot be joined with "+" here. Print the parts one after another, or start with String("…") + value.'],
  ['float f = 5.5; int r = f % 2;', '3:26 "%" needs whole numbers, not float'],
  ['int x = millis;', '3:9 "millis" is a function: call it with ( )'],
  ['attachInterrupt(0, blink, CHANGE);', '3:20 Pass the name of one of your functions here'],
  ['const int P = 3; P = 4;', '3:20 "P" is const and cannot be changed'],
  ['int x; int x;', '3:12 "x" is declared twice in the same place'],
  ['int y = 2; switch (y) { case 1: break; case 1: break; }', '3:40 Two "case" lines have the same value (see line 3)'],
  ['return 5;', '3:1 setup() is void and cannot return a value'],
  ['break;', '3:1 "break" can only be used inside a loop or switch'],
  ['int x = 08;', '3:9 A number that starts with 0 is read in base 8: write 8, not 08']
]);
cases('arrays and text buffers', [
  ['int a[3]; a[3] = 1;', '3:12 Index 3 is outside the array "a" (valid: 0 to 2)'],
  ['int a[2] = {1, 2, 3};', '3:12 Too many values for "a[2]"'],
  ['int a[3]; a = 5;', '3:13 A whole array cannot be assigned; assign one element: name[i] = …'],
  ['int a[2][3]; Serial.print(a[1]);', '3:28 A whole array cannot be printed: print its elements one by one in a for loop'],
  ['int a[];', '3:5 The array "a" needs a size or a {…} list'],
  ['char b[3] = "abc";', '3:6 The text needs 4 places (with the closing zero), but "b" has 3'],
  ['char b[4]; sprintf(b, "%d", 12345);', '3:12 The text needs 6 places (with the closing zero), but "b" has 4']
]);
cases('what the simulator does not know, and what only the other board has', [
  ['int *p = new int[5];', '3:5 Pointers are not supported in this simulator'],
  ['goto end;', '3:1 "goto" is not supported in this simulator; use a loop or a function'],
  ['ledcAttach(5, 5000, 8);', '3:1 "ledcAttach" exists only on the ESP32, not on the Arduino Uno R3'],
  ['WiFi.begin("a", "b");', '3:1 "WiFi" exists only on the ESP32, not on the Arduino Uno R3'],
  ['Serial.printf("%d", 5);', '3:8 Serial.printf() does not exist on the Arduino Uno R3. Print the parts one after another with Serial.print().']
]);

test('mistakes in the whole sketch', () => {
  for (const [source, message] of [
    ['', '1:1 Every sketch needs a "void setup() { }" function'],
    ['void setup() { }', '1:1 Every sketch needs a "void loop() { }" function'],
    ['void setup() { }\nvoid Loop() { }', '2:6 Write "loop" in small letters, not "Loop"'],
    ['void setup { }\nvoid loop() { }', '1:6 The ( ) is missing: write void setup() {'],
    ['int setup() { }\nvoid loop() { }', '1:5 Write "void setup() {": setup() takes nothing and returns nothing'],
    ['Void setup() { }\nvoid loop() { }', '1:1 "Void" is not a type. Did you mean "void"?'],
    ['digitalWrite(13, HIGH);\n' + EMPTY, '1:1 "digitalWrite(…)" stands outside every function: move it into setup() or loop()'],
    ['x = 5;\n' + EMPTY, '1:1 "x" stands outside every function: move it into setup() or loop(), and check the braces above it'],
    ['void setup() { }\nvoid loop() { foo(); }\nvoid foo(int a) { }', '2:15 foo() takes 1 argument, not 0'],
    ['void f(int &a) { }\nvoid setup() { f(5); }\nvoid loop() { }', '2:18 "a" is a reference (&): pass a variable, not a value'],
    ['int f(int n) { return f(n + 1); }\nvoid setup() { f(1); }\nvoid loop() { }', '1:5 Too many nested calls of f() (endless recursion?)'],
    ['struct P { int x; };\nvoid setup() { P p; p.z = 1; }\nvoid loop() { }', '2:23 P has no field "z"'],
    ['enum E { A, B };\nvoid setup() { E e = 1; }\nvoid loop() { }', '2:22 "e" can only be one of the E names, for example A'],
    ['class Foo { public: int x; };\n' + EMPTY, '1:1 Your own classes are not supported in this simulator; use a struct and functions'],
    ['template <typename T> T f(T a) { return a; }\n' + EMPTY, '1:1 Templates are not supported in this simulator; write the function for one type'],
    ['#define SQ(x) ((x)*(x))\n' + EMPTY, '1:1 Macros with parameters are not supported; use a function instead'],
    ['#define LED 13;\nvoid setup() { pinMode(LED, OUTPUT); }\nvoid loop() { }', '1:1 Remove the ";" at the end of #define LED: it is copied into every place where the name is used'],
    ['#define LED = 13\nvoid setup() { pinMode(LED, OUTPUT); }\nvoid loop() { }', '1:1 Remove the "=" from #define LED: write only the name and the value'],
    ['#include Servo.h\n' + EMPTY, '1:1 Write the library between < and >, for example #include <Servo.h>'],
    ['/* open\n' + EMPTY, '1:1 Comment /* is never closed with */']
  ]) assert.equal(problem(source), message, source);
});

test('warnings: the sketch runs, but probably not as meant', () => {
  const warnings = (body, options) => warningsOf(`void setup() {\n${body}\n}\nvoid loop() { }`, options);
  for (const [body, message] of [
    ['int x = 0; if (x = 5) { }', 'Line 2: "=" inside the condition stores a value, it does not compare. Write == to compare.'],
    ['int x = 3; if (x == 3); { x = 4; }', 'Line 2: the ";" right after if (…) ends it: the lines below always run. Remove that ";".'],
    ['for (int i = 0; i < 3; i++); { }', 'Line 2: the ";" right after for (…) ends the loop: the lines below run only once. Remove that ";".'],
    ['int x = 5; x == 6;', 'Line 2: this line only compares and changes nothing. To store a value write one =.'],
    ['delay(1000 * 60);', 'Line 2: the result 60000 does not fit into an int. An int of the Uno holds only -32768 to 32767, so it becomes -5536. Use long, or write L after one of the numbers (1000L * 60).'],
    ['unsigned long t = 100000; int s = t;', 'Line 2: 100000 does not fit into an int. An int of the Uno holds only -32768 to 32767, so -31072 is stored. Declare the variable as long or unsigned long.'],
    ['byte b = 300;', 'Line 2: 300 does not fit into a byte. A byte holds 0 to 255, so 44 is stored.'],
    ['int z = 0; int x = 5 / z;', 'Line 2: division by zero. The Uno does not stop here, it goes on with a useless number.'],
    ['char b[12]; sprintf(b, "%f", 1.5);', 'sprintf() on the Uno cannot print float: %f gives only "?". Use dtostrf(value, width, decimals, buffer) or Serial.print(value, decimals).']
  ]) assert.deepEqual(warnings(body), [message], body);
  assert.deepEqual(warnings('delay(1000 * 60); int x = 70000;', { board: 'esp32' }), [], 'an int of the ESP32 is large enough');
  assert.match(warningsOf('int a[1500];\n' + EMPTY)[0], /^The variables need 3000 bytes, but the Arduino Uno R3 has only 2048 bytes of RAM/);
});
test('correct sketches give no warning', () => {
  for (const body of ['unsigned long t = millis(); if (millis() - t >= 500) t += 500;', 'while (Serial.available()) { }', 'int x = 5; x++; x -= 3; x = x * 2;', 'byte b = 255; b++;',
    'long s = 60L * 1000; int v = analogRead(A0) * 5;', 'for (int i = 0; i < 3; i++) { }', 'bool on = false; on = !on; if ((on = digitalRead(2))) { }']) {
    assert.deepEqual(warningsOf(`void setup() {\n${body}\n}\nvoid loop() { }`), [], body);
  }
});
test('division by zero stops the ESP32', () => {
  assert.equal(problemIn('int z = 0; int x = 5 / z;', '', { board: 'esp32' }), '3:22 Division by zero: the ESP32 would crash here');
  assert.equal(problemIn('int z = 0; int x = 5 % z;', '', { board: 'esp32' }), '3:22 Division by zero (% 0): the ESP32 would crash here');
});
