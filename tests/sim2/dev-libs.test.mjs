// Every class and every method of the tables in libs.mjs exists, and the libraries without a part of their own work
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIB_CLASSES, LIB_GLOBALS, LIB_TYPES, createObject } from '../../dist/sim/libs.mjs';
import { lab, sketch, keys, lines } from './dev-kit.mjs';

const ARGS = {
  Stepper: [2048, 8, 10, 9, 11], LiquidCrystal_I2C: [0x27, 16, 2], TM1637Display: [2, 3], LedControl: [12, 11, 10, 1], DHT: [2, 11],
  Keypad: [[[49, 50], [51, 52]], [9, 8], [7, 6], 2, 2], WebServer: [80]
};
test('every method and field that the language allows exists on the object', () => {
  const sim = lab({}, [], sketch(''), { ms: 1 });
  for (const [cls, spec] of Object.entries(LIB_CLASSES)) {
    const args = ARGS[cls] || [];
    assert.ok(args.length >= spec.ctor[0], cls + ' needs arguments');
    const o = createObject(sim, cls, 'thing', args, {});
    assert.ok(o, cls);
    for (const method of Object.keys(spec.methods)) assert.equal(typeof o[method], 'function', `${cls}.${method}()`);
    for (const field of Object.keys(spec.fields)) assert.ok(field in o, `${cls}.${field}`);
    assert.ok(Array.isArray(spec.headers) && Array.isArray(spec.ctor), cls);
  }
  for (const cls of [...Object.values(LIB_GLOBALS)]) assert.ok(cls in LIB_CLASSES, cls);
  assert.equal(LIB_TYPES.KeypadEvent, 'char');
  assert.equal(createObject(sim, 'NoSuchLibrary', 'x', []), null);
});
const PINS = ['uno:5V p:VCC', 'uno:GND.1 p:GND'];
test('an object finds its part by the pins, not by its name; without a part it says what is missing', () => {
  const code = '#include <DHT.h>\nDHT outside(7, DHT11);\nDHT inside(2, DHT11);\n' + sketch('Serial.begin(115200); outside.begin(); inside.begin(); Serial.println(inside.readTemperature()); Serial.println(outside.readTemperature());');
  const s = lab({ p: ['dht11', { temp: 18 }], q: ['dht11', { temp: 7 }] }, [...PINS, 'uno:2 p:DATA', 'uno:5V q:VCC', 'uno:GND.1 q:GND', 'uno:7 q:DATA'], code, { ms: 600 });
  assert.deepEqual(lines(s), ['18.00', '7.00']);
  const none = lab({}, [], code, { ms: 600 });
  assert.deepEqual(lines(none), ['nan', 'nan']);
  assert.ok(keys(none).length >= 1);
});

const EE = body => '#include <EEPROM.h>\nstruct Score { int points; float time; };\n' + sketch('Serial.begin(115200);' + body);
test('EEPROM: single bytes, values, structs, still there after a restart', () => {
  const nvs = {};
  const s = lab({}, [], EE(`EEPROM.write(0, 42); EEPROM.update(1, 300); EEPROM.put(10, 3.25); long l = -123456; EEPROM.put(20, l); Score a = {5, 1.5}; EEPROM.put(40, a);
    float f; EEPROM.get(10, f); long m; EEPROM.get(20, m); Score b; EEPROM.get(40, b);
    Serial.println(EEPROM.read(0)); Serial.println(EEPROM.read(1)); Serial.println(f); Serial.println(m); Serial.println(b.points); Serial.println(b.time); Serial.println(EEPROM.read(500)); Serial.println(EEPROM.length());`), { ms: 200, nvs });
  assert.deepEqual(lines(s), ['42', '44', '3.25', '-123456', '5', '1.50', '255', '1024']);
  const again = lab({}, [], EE('long m; EEPROM.get(20, m); Serial.println(m); Serial.println(EEPROM[0]);'), { ms: 100, nvs });
  assert.deepEqual(lines(again), ['-123456', '42']);
});
test('EEPROM: EEPROM[5] = 7 works too', () => {
  assert.deepEqual(lines(lab({}, [], EE('EEPROM[5] = 7; EEPROM[5] += 1; Serial.println(EEPROM[5]);'), { ms: 50 })), ['8']);
});
test('ESP32: Preferences keep numbers and texts over a restart', () => {
  const nvs = {}, run = body => lab({}, [], '#include <Preferences.h>\nPreferences p;\n' + sketch('Serial.begin(115200);' + body), { board: 'esp32', ms: 100, nvs });
  assert.deepEqual(lines(run('p.begin("game", false); Serial.println(p.getInt("best", -1)); p.putInt("best", 77); p.putString("who", "Ada"); p.end();')), ['-1']);
  assert.deepEqual(lines(run('p.begin("game", true); Serial.println(p.getInt("best", -1)); Serial.println(p.getString("who", "?")); p.end();')), ['77', 'Ada']);
});
test('ESP32: WiFi connects, the web server answers requests with pins and values', () => {
  const s = lab({ r1: 'resistor', led1: 'led' }, ['esp:D4 r1:1', 'r1:2 led1:A', 'led1:C esp:GND.L'], `#include <WiFi.h>
#include <WebServer.h>
WebServer server(80);
void on() { digitalWrite(4, HIGH); server.send(200, "text/plain", "on " + server.arg("n")); }
void setup() { Serial.begin(115200); pinMode(4, OUTPUT); WiFi.begin("home", "secret"); while (WiFi.status() != WL_CONNECTED) delay(100); Serial.println("connected"); server.on("/on", on); server.begin(); }
void loop() { server.handleClient(); delay(2); }
`, { board: 'esp32', ms: 3000, actions: [{ at: 2500, http: '/on?n=3' }] });
  assert.match(s.out, /connected/);
  assert.ok(s.state('led1').b > 0.5);
  assert.deepEqual(keys(s), []);
});
test('Wire with a wrong address and SPI without a chip do not hang the sketch', () => {
  const s = lab({}, [], sketch('Serial.begin(115200); Wire.begin(); Wire.beginTransmission(0x20); Wire.write(1); Serial.println(Wire.endTransmission()); Serial.println(Wire.requestFrom(0x20, 2)); SPI.begin(); Serial.println(SPI.transfer(0x55)); Serial.println("end");', '', '#include <Wire.h>\n#include <SPI.h>'), { ms: 100 });
  assert.deepEqual([lines(s)[0], lines(s)[1], lines(s)[3]], ['2', '0', 'end']);
});
