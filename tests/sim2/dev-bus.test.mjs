// I2C devices (motion sensor, clock), infrared, RFID, keypad: libraries and signals without a library
import test from 'node:test';
import assert from 'node:assert/strict';
import { lab, sketch, keys, near, lines } from './dev-kit.mjs';

const i2c = (id, more = []) => [`uno:5V ${id}:VCC`, `uno:GND.1 ${id}:GND`, `uno:A4 ${id}:SDA`, `uno:A5 ${id}:SCL`, ...more];
const SCANNER = sketch('Serial.begin(115200); Wire.begin(); for (byte a = 1; a < 127; a++) { Wire.beginTransmission(a); if (Wire.endTransmission() == 0) Serial.println(a, HEX); }', '', '#include <Wire.h>');
test('I2C scanner finds every device on the bus', () => {
  const s = lab({ l: 'lcd1602', o: 'oled', c: 'rtc', m: 'mpu6050' }, [...i2c('l'), ...i2c('o'), ...i2c('c'), ...i2c('m', ['uno:5V m:AD0'])], SCANNER, { ms: 500 });
  assert.deepEqual(lines(s), ['27', '3C', '68', '69']);
  assert.deepEqual(keys(s), []);
});
test('I2C: two devices with the same address are explained', () => {
  const s = lab({ c: 'rtc', m: 'mpu6050' }, [...i2c('c'), ...i2c('m')], SCANNER, { ms: 500 });
  assert.equal(keys(s).length, 1);
  assert.match(s.warnings[0].msg, /0x68/);
});

const MPU = '#include <Adafruit_MPU6050.h>\n#include <Adafruit_Sensor.h>\nAdafruit_MPU6050 mpu;';
test('MPU-6050: Adafruit library, tilting changes the axes', () => {
  const code = sketch('Serial.begin(115200); if (!mpu.begin()) Serial.println("none"); mpu.setAccelerometerRange(MPU6050_RANGE_8_G);',
    'sensors_event_t a, g, t; mpu.getEvent(&a, &g, &t); Serial.print(a.acceleration.x); Serial.print(" "); Serial.print(a.acceleration.y); Serial.print(" "); Serial.println(a.acceleration.z); delay(200);', MPU);
  const at = attrs => lines(lab({ m: ['mpu6050', attrs] }, i2c('m'), code, { ms: 500 })).pop().split(' ').map(Number);
  const flat = at({});
  near(flat[2], 9.81, 0.3);
  near(Math.hypot(flat[0], flat[1]), 0, 0.3);
  for (const tilt of [{ roll: 90 }, { pitch: 90 }]) {
    const [x, y, z] = at(tilt);
    near(z, 0, 0.4);
    near(Math.hypot(x, y), 9.81, 0.4);
  }
  assert.equal(lines(lab({ m: 'mpu6050' }, i2c('m').slice(1), code, { ms: 100 }))[0], 'none');
});
test('MPU-6050: registers read with Wire', () => {
  const s = lab({ m: 'mpu6050' }, i2c('m'), sketch(`Serial.begin(115200); Wire.begin();
    Wire.beginTransmission(0x68); Wire.write(0x75); Wire.endTransmission(false); Wire.requestFrom(0x68, 1); Serial.println(Wire.read(), HEX);
    Wire.beginTransmission(0x68); Wire.write(0x6B); Wire.write(0); Serial.println(Wire.endTransmission());
    Wire.beginTransmission(0x68); Wire.write(0x3B); Wire.endTransmission(false); Serial.println(Wire.requestFrom(0x68, 6, true));
    int x = Wire.read() << 8 | Wire.read(); int y = Wire.read() << 8 | Wire.read(); int z = Wire.read() << 8 | Wire.read(); Serial.println(z); Serial.println(Wire.available());`, '', '#include <Wire.h>'), { ms: 200 });
  const [who, result, count, z, rest] = lines(s);
  assert.deepEqual([who, result, count, rest], ['68', '0', '6', '0']);
  near(Number(z), 16384, 400);
});

const RTC = '#include <RTClib.h>\nRTC_DS3231 rtc;';
test('DS3231: runs on, can be set, shows the time in its state', () => {
  const s = lab({ c: 'rtc' }, i2c('c'), sketch(`Serial.begin(115200); Serial.println(rtc.begin()); rtc.adjust(DateTime(2026, 2, 28, 23, 59, 58)); delay(3100);
    DateTime n = rtc.now(); Serial.print(n.year()); Serial.print("-"); Serial.print(n.month()); Serial.print("-"); Serial.print(n.day()); Serial.print(" "); Serial.print(n.hour()); Serial.print(":"); Serial.print(n.minute()); Serial.print(":"); Serial.println(n.second()); Serial.println(n.dayOfTheWeek());`, '', RTC), { ms: 3500 });
  assert.deepEqual(lines(s), ['1', '2026-3-1 0:0:1', '0']);
  assert.deepEqual([s.state('c').h, s.state('c').m, s.state('c').s], [0, 0, 1]);
  const dead = lab({ c: 'rtc' }, i2c('c').slice(1), sketch('Serial.begin(115200); Serial.println(rtc.begin());', '', RTC), { ms: 50 });
  assert.deepEqual(keys(dead), ['power:c']);
});

const IR = ['uno:5V i:VCC', 'uno:GND.1 i:GND', 'uno:11 i:OUT'];
const press = (id, key, list) => list.map(([at, value]) => ({ at, set: id, key, value }));
test('IR receiver: new and old library, raw signal, no power', () => {
  const actions = press('i', 'ir', [[100, '1'], [300, 'POWER'], [600, 5]]);
  const code = sketch('Serial.begin(115200); IrReceiver.begin(11, ENABLE_LED_FEEDBACK);', 'if (IrReceiver.decode()) { Serial.println(IrReceiver.decodedIRData.command, HEX); IrReceiver.resume(); }', '#include <IRremote.hpp>');
  const s = lab({ i: 'irrecv' }, IR, code, { ms: 900, actions });
  assert.deepEqual(lines(s), ['C', '45', '1C']);
  assert.deepEqual(s.state('i').last, { name: '5', code: 0x1c });
  const old = lab({ i: 'irrecv' }, IR, sketch('Serial.begin(115200); r.enableIRIn();', 'if (r.decode(&res)) { Serial.println(res.value, HEX); r.resume(); }', '#include <IRremote.h>\nIRrecv r(11);\ndecode_results res;'), { ms: 900, actions });
  assert.deepEqual(lines(old), ['FF30CF', 'FFA25D', 'FF38C7']);
  const dead = lab({ i: 'irrecv' }, IR.slice(1), code, { ms: 900, actions });
  assert.equal(dead.out, '');
  assert.deepEqual(keys(dead), ['power:i']);
  // the 9 ms mark at the start of a NEC frame, measured without a library
  const raw = lab({ i: 'irrecv' }, IR, sketch('Serial.begin(115200); pinMode(11, INPUT);', 'long t = pulseIn(11, LOW, 200000); if (t > 5000) Serial.println(t / 100);'), { ms: 400, actions: actions.slice(0, 1) });
  assert.deepEqual(lines(raw), ['90']);
});

const RFID = ['uno:3V3 r:3V3', 'uno:GND.1 r:GND', 'uno:9 r:RST', 'uno:10 r:SDA', 'uno:11 r:MOSI', 'uno:12 r:MISO', 'uno:13 r:SCK'];
const RFID_CODE = sketch('Serial.begin(115200); SPI.begin(); m.PCD_Init();', `if (!m.PICC_IsNewCardPresent()) return; if (!m.PICC_ReadCardSerial()) return;
  for (byte i = 0; i < m.uid.size; i++) { Serial.print(m.uid.uidByte[i], HEX); Serial.print(" "); } Serial.println(); m.PICC_HaltA(); m.PCD_StopCrypto1();`, '#include <SPI.h>\n#include <MFRC522.h>\nMFRC522 m(10, 9);');
test('RC522: reads each card once, explains missing SPI.begin(), 5 V and swapped wires', () => {
  const actions = press('r', 'card', [[200, 'blue'], [800, null], [900, 'white']]);
  const run = (wires, code = RFID_CODE) => lab({ r: 'rfid' }, wires, code, { ms: 1300, actions });
  const s = run(RFID);
  assert.deepEqual(lines(s).map(l => l.trim()), ['DE AD BE EF', '12 34 56 78']);
  assert.deepEqual(keys(s), []);
  assert.deepEqual(s.state('r'), { card: 'white' });
  for (const broken of [
    run(RFID, RFID_CODE.replace('SPI.begin(); ', '')),
    run(RFID.map(w => w.replace('uno:11 r:MOSI', 'uno:12 r:MOSI').replace('uno:12 r:MISO', 'uno:11 r:MISO'))),
    run(RFID.slice(1))
  ]) assert.deepEqual([broken.out, keys(broken).length], ['', 1]);
  const high = run(['uno:5V r:3V3', ...RFID.slice(1)]);
  assert.ok(keys(high).includes('supply:r') || keys(high).some(k => k.endsWith(':r')), String(keys(high)));
});

const KEYPAD = ['uno:9 k:R1', 'uno:8 k:R2', 'uno:7 k:R3', 'uno:6 k:R4', 'uno:5 k:C1', 'uno:4 k:C2', 'uno:3 k:C3', 'uno:2 k:C4'];
const KEYS = `#include <Keypad.h>
char keys[4][4] = {{'1','2','3','A'},{'4','5','6','B'},{'7','8','9','C'},{'*','0','#','D'}};
byte r[4] = {9, 8, 7, 6}; byte c[4] = {5, 4, 3, 2};
Keypad k = Keypad(makeKeymap(keys), r, c, 4, 4);`;
const tap = list => list.flatMap((key, i) => press('k', 'key', [[100 + i * 200, key], [200 + i * 200, null]]));
test('keypad: every key, waitForKey, a missing wire, scanned by hand', () => {
  const all = [...'123A456B789C*0#D'];
  const code = sketch('Serial.begin(115200);', 'char c = k.getKey(); if (c) Serial.print(c);', KEYS);
  const s = lab({ k: 'keypad' }, KEYPAD, code, { ms: 3400, actions: tap(all) });
  assert.equal(s.out, all.join(''));
  assert.deepEqual(keys(s), []);
  const missing = lab({ k: 'keypad' }, KEYPAD.slice(1), code, { ms: 3400, actions: tap(all) });
  assert.equal(missing.out, '456B789C*0#D');
  assert.equal(keys(missing).length, 1);
  const wait = lab({ k: 'keypad' }, KEYPAD, sketch('Serial.begin(115200); Serial.println("?"); char c = k.waitForKey(); Serial.println(c);', '', KEYS), { ms: 400, actions: tap(['8']) });
  assert.deepEqual(lines(wait), ['?', '8']);
  const hand = lab({ k: 'keypad' }, KEYPAD, sketch('Serial.begin(115200); for (int i = 2; i < 6; i++) pinMode(i, INPUT_PULLUP); pinMode(8, OUTPUT); digitalWrite(8, LOW); delay(150); for (int i = 5; i > 1; i--) Serial.print(digitalRead(i));'), { ms: 180, actions: tap(['6']) });
  assert.equal(hand.out, '1101');
});
test('keypad: listener with PRESSED, HOLD and RELEASED', () => {
  const s = lab({ k: 'keypad' }, KEYPAD, sketch('Serial.begin(115200); k.addEventListener(changed); k.setHoldTime(300);', 'k.getKey();',
    KEYS + '\nvoid changed(char key) { if (k.getState() == PRESSED) Serial.print("P"); if (k.getState() == HOLD) Serial.print("H"); if (k.getState() == RELEASED) Serial.print("R"); if (k.getState() != IDLE) Serial.println(key); }'),
  { ms: 900, actions: press('k', 'key', [[100, '5'], [600, null]]) });
  assert.deepEqual(lines(s), ['P5', 'H5', 'R5']);
});
