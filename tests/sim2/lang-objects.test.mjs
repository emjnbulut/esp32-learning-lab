// Library objects: any class of libs.mjs with any variable name, in every form the kit sketches use
import test from 'node:test';
import assert from 'node:assert/strict';
import { compile, Machine } from '../../dist/sim/arduino.mjs';
import { problem, run } from './lang-host.mjs';

const sketch = (includes, top, setup, loop = '') => `${includes.map(h => `#include <${h}>`).join('\n')}\n${top}\nvoid setup() {\nSerial.begin(9600);\n${setup}\n}\nvoid loop() {\n${loop}\ndelay(10);\n}`;
const go = (includes, top, setup, options = {}) => run(sketch(includes, top, setup, options.loop), options.ms || 30, options);
const made = host => host.calls.filter(c => c[1].startsWith('new ')).map(([name, cls, ...args]) => [cls.slice(4), name, ...args]);
const printed = host => host.out.split('\r\n').slice(0, -1);

test('Servo s; an array of servos, a local one and a static one', () => {
  const host = go(['Servo.h'], 'Servo arm; Servo doors[2];', 'arm.attach(3); doors[1].attach(6, 500, 2500);',
    { loop: 'Servo local; static Servo once; local.write(7);', ms: 25 });
  assert.deepEqual(made(host).slice(0, 3), [['Servo', 'arm'], ['Servo', 'doors[0]'], ['Servo', 'doors[1]']]);
  assert.deepEqual(host.calls.filter(c => c[1] === 'attach'), [['arm', 'attach', 3], ['doors[1]', 'attach', 6, 500, 2500]]);
  assert.equal(made(host).filter(c => c[1] === 'local').length, 3, 'a local object is new in every loop()');
  assert.equal(made(host).filter(c => c[1] === 'once').length, 1, 'a static one is made once');
});
test('constructor values: DHT dht(4, DHT11), LiquidCrystal_I2C lcd(0x27,16,2), LedControl m = LedControl(…)', () => {
  const host = go(['DHT.h', 'LiquidCrystal_I2C.h', 'LedControl.h', 'Adafruit_NeoPixel.h', 'Wire.h', 'Adafruit_SSD1306.h'],
    `#define PIN 4
DHT weather(PIN, DHT11); LiquidCrystal_I2C screen(0x27, 16, 2); LedControl m = LedControl(12, 11, 10, 1);
Adafruit_NeoPixel strip(8, 6, NEO_GRB + NEO_KHZ800); Adafruit_SSD1306 display(128, 64, &Wire, -1);`, '');
  const list = made(host);
  assert.deepEqual(list.slice(0, 1), [['TwoWire', 'Wire']]);
  assert.deepEqual(list.slice(1, 5), [['DHT', 'weather', 4, 11], ['LiquidCrystal_I2C', 'screen', 39, 16, 2], ['LedControl', 'm', 12, 11, 10, 1], ['Adafruit_NeoPixel', 'strip', 8, 6, 82]]);
  assert.deepEqual(list[5].slice(0, 4), ['Adafruit_SSD1306', 'display', 128, 64]);
  assert.equal(typeof list[5][4].begin, 'function', '&Wire arrives as the Wire object');
  assert.equal(list[5][5], -1);
});
test('Keypad gets its key table and pin arrays, getKey() gives a char', () => {
  const host = go(['Keypad.h'], `const byte ROWS = 2, COLS = 2;
char keys[ROWS][COLS] = { {'1', 'A'}, {'*', '#'} }; byte rowPins[ROWS] = {9, 8}; byte colPins[COLS] = {5, 4};
Keypad pad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);
void onKey(KeypadEvent k) { Serial.println(k); }`.replace('KeypadEvent', 'char'),
  'char k = pad.getKey(); if (k != NO_KEY) Serial.println(k); if (k == \'5\') Serial.println("five"); pad.addEventListener(onKey);', {
    objects: { Keypad: h => ({ getKey: () => 53, addEventListener: ([fn]) => h.pendingIsr.push(fn) }) }
  });
  assert.deepEqual(made(host)[0], ['Keypad', 'pad', [[49, 65], [42, 35]], [9, 8], [5, 4], 2, 2]);
  assert.deepEqual(printed(host).slice(0, 2), ['5', 'five']);
});
test('DateTime now = rtc.now(); and DateTime(F(__DATE__), F(__TIME__))', () => {
  const host = go(['RTClib.h'], 'RTC_DS3231 rtc;',
    `rtc.adjust(DateTime(F(__DATE__), F(__TIME__))); rtc.adjust(DateTime(2026, 12, 26, 9, 5, 0));
DateTime now = rtc.now(); Serial.println(now.hour()); if (now.minute() < 10) Serial.print('0'); Serial.println(now.minute()); Serial.println(rtc.now().hour() + 1);`, {
      objects: { RTC_DS3231: () => ({ now: () => ({ hour: () => 9, minute: () => 5 }) }) }
    });
  const [first, second] = made(host).filter(c => c[0] === 'DateTime');
  assert.match(first[2], /^[A-Z][a-z]{2} [ \d]\d \d{4}$/);
  assert.match(first[3], /^\d\d:\d\d:\d\d$/);
  assert.deepEqual(second.slice(2), [2026, 12, 26, 9, 5, 0]);
  assert.deepEqual(printed(host), ['9', '05', '10']);
});
test('a method that fills variables: getEvent(&a, &g, &t) and getMotion6(&ax, …)', () => {
  const event = () => ({ acceleration: { x: 0, y: 0, z: 0 }, gyro: { x: 0, y: 0, z: 0 }, temperature: 0 });
  const host = go(['Adafruit_MPU6050.h', 'MPU6050.h'], 'Adafruit_MPU6050 mpu; MPU6050 raw; int16_t ax, ay, az; int gyro[3];',
    `sensors_event_t a, g, temp; mpu.getEvent(&a, &g, &temp); Serial.println(a.acceleration.z); Serial.println(temp.temperature, 1); a.acceleration.x += 1.5; Serial.println(a.acceleration.x);
raw.getMotion6(&ax, &ay, &az, &gyro[0], &gyro[1], &gyro[2]); Serial.println(ax); Serial.println(ay); Serial.println(gyro[2]);`, {
      objects: {
        sensors_event_t: event,
        Adafruit_MPU6050: () => ({ getEvent: ([a, , t]) => { a.acceleration.z = 9.81; t.temperature = 21.25; return true; } }),
        MPU6050: () => ({ getMotion6: (args, ctx) => [16384, 40000, -5, 1, 2, 3].forEach((v, i) => ctx.set(i, v)) })
      }
    });
  // 40000 does not fit into the 16 bits of the variable
  assert.deepEqual(printed(host), ['9.81', '21.2', '1.50', '16384', '-25536', '3']);
});
test('fields: IrReceiver.decodedIRData.command and rfid.uid.uidByte[i]', () => {
  const host = go(['IRremote.h', 'SPI.h', 'MFRC522.h'], 'MFRC522 rfid(10, 9);',
    `IrReceiver.begin(11, ENABLE_LED_FEEDBACK); if (IrReceiver.decode()) { Serial.println(IrReceiver.decodedIRData.command, HEX); IrReceiver.resume(); }
String id = ""; for (byte i = 0; i < rfid.uid.size; i++) { if (rfid.uid.uidByte[i] < 0x10) id += "0"; id += String(rfid.uid.uidByte[i], HEX); } id.toUpperCase(); Serial.println(id);`, {
      objects: {
        IRrecv: () => ({ decodedIRData: { command: 0x45 } }),
        MFRC522: () => ({ uid: { size: 3, uidByte: [0xDE, 0x0A, 7, 0, 0, 0, 0, 0, 0, 0] } })
      }
    });
  assert.deepEqual(printed(host), ['45', 'DE0A07']);
});
test('EEPROM[i] reads and writes one byte', () => {
  const memory = new Uint8Array(1024);
  const host = go(['EEPROM.h'], '', 'EEPROM[3] = 300; EEPROM[4] += 5; EEPROM[4]++; Serial.println(EEPROM[3]); Serial.println(EEPROM[4]);', {
    objects: { EEPROMClass: () => ({ read: ([i]) => memory[i], write: ([i, v]) => { memory[i] = v; } }) }
  });
  assert.deepEqual(printed(host), ['44', '6']);
});
test('a method that takes time is a generator: the clock goes on and its result arrives', () => {
  const host = go(['Keypad.h'], `char keys[1][1] = {{'1'}}; byte r[1] = {2}; byte c[1] = {3}; Keypad pad(makeKeymap(keys), r, c, 1, 1);`,
    'char k = pad.waitForKey(); Serial.print(k); Serial.println(millis());', {
      objects: { Keypad: h => ({ *waitForKey() { const until = h.clock + 12000; while (h.clock < until) { h.clock = Math.min(until, h.deadline); if (h.clock >= h.deadline) yield; } return 55; } }) },
      ms: 40
    });
  assert.deepEqual(printed(host), ['712']);
});
test('an object as a parameter: void open(Servo &door)', () => {
  const host = go(['Servo.h'], 'Servo left, right; void open(Servo &door, int angle) { door.write(angle); }', 'open(left, 90); open(right, 45);');
  assert.deepEqual(host.calls.filter(c => c[1] === 'write'), [['left', 'write', 90], ['right', 'write', 45]]);
});
test('print() of a library gets text as text, numbers with their type', () => {
  let types;
  const host = go(['LiquidCrystal_I2C.h'], 'LiquidCrystal_I2C lcd(0x27, 16, 2); char line[17]; byte heart[8] = {B01010, B11111};',
    'sprintf(line, "%02d:%02d", 7, 5); lcd.print(line); lcd.print(F("flash")); lcd.print("v" + String(2)); lcd.print(3.14159, 3); lcd.createChar(0, heart);', {
      objects: { LiquidCrystal_I2C: () => ({ print: (args, ctx) => { types = ctx.types.map(t => t.name); return 1; } }) }
    });
  assert.deepEqual(host.calls.filter(c => c[1] === 'print').map(c => c.slice(2)), [['07:05'], ['flash'], ['v2'], [3.14159, 3]]
    .map(c => (typeof c[0] === 'number' ? [Math.fround(c[0]), 3] : c)));
  assert.equal(types.length, 2);
  assert.deepEqual(host.calls.at(-1), ['lcd', 'createChar', 0, [10, 31, 0, 0, 0, 0, 0, 0]]);
});

const plain = 'void setup() { }\nvoid loop() { }';
test('friendly errors: a forgotten or misspelled #include', () => {
  assert.equal(problem('Servo s;\n' + plain), '1:7 Write #include <Servo.h> at the top of the sketch: it brings "Servo"');
  assert.equal(problem('Servo s;\n' + plain, { board: 'esp32' }), '1:7 Write #include <ESP32Servo.h> at the top of the sketch: it brings "Servo"');
  assert.equal(problem('#include <Srvo.h>\n' + plain), '1:1 There is no library <Srvo.h>. Did you mean <Servo.h>?');
  assert.equal(problem('#include <Foo.h>\nFoo f;\n' + plain), '2:1 "Foo" is not known here: the simulator does not have the library <Foo.h>');
  assert.equal(problem('#include <WiFi.h>\n' + plain), '1:1 <WiFi.h> works only on the ESP32, not on the Arduino Uno R3');
  assert.deepEqual(run('#include <Foo.h>\n' + plain, 10).warnings.map(w => w.key), ['no-lib1']);
});
test('friendly errors: methods, arguments and members', () => {
  const at = (body, top = 'Servo s;') => problem(`#include <Servo.h>\n#include <DHT.h>\n${top}\nvoid setup() { ${body} }\nvoid loop() { }`);
  assert.equal(at('s.wrte(5);'), '4:18 s.wrte() does not exist. Did you mean s.write()?');
  assert.equal(at('s.write();'), '4:18 s.write() takes 1 argument, not 0');
  assert.equal(at('srv.write(5);'), '4:16 "srv" was not declared. Check the spelling (upper/lower case matters) or declare it first.');
  assert.equal(at('', 'DHT d;'), '3:5 DHT() takes 2–3 arguments, not 0');
  assert.equal(at('int x = s;'), '4:24 "x" is a number, it cannot hold Servo');
  assert.equal(at('s.angle = 5;'), '4:18 Servo has nothing named "angle"');
});
test('the real library tables name only types and headers the language knows', async () => {
  const LIBS = await import('../../dist/sim/libs.mjs');
  const known = new Set(['void', 'bool', 'char', 'byte', 'int8', 'int', 'uint', 'long', 'ulong', 'float', 'double', 'String', 'cstr', ...Object.keys(LIBS.LIB_CLASSES)]);
  for (const [cls, spec] of Object.entries(LIBS.LIB_CLASSES)) {
    assert.ok(spec.headers.length, cls);
    for (const [method, { r, n }] of Object.entries(spec.methods)) assert.ok(known.has(r) && n[0] <= n[1], `${cls}.${method}: ${r}`);
  }
  for (const cls of Object.values(LIBS.LIB_GLOBALS)) assert.ok(LIBS.LIB_CLASSES[cls], cls);
  assert.ok(compile(plain, { board: 'uno' }) && Machine);
});
