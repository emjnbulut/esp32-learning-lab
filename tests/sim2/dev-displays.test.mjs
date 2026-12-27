// LCD, OLED, TM1637, LED matrix and addressable LEDs: the libraries, signals written by hand, wiring mistakes
import test from 'node:test';
import assert from 'node:assert/strict';
import { lab, sketch, keys, lines } from './dev-kit.mjs';

const i2c = (id, more = []) => [`uno:5V ${id}:VCC`, `uno:GND.1 ${id}:GND`, `uno:A4 ${id}:SDA`, `uno:A5 ${id}:SCL`, ...more];
const text = state => { const s = String.fromCharCode(...state.cells); return [s.slice(0, 16), s.slice(16)]; };

const LCD_TOP = '#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);';
const lcd = (body, wires = i2c('l'), top = LCD_TOP) => lab({ l: 'lcd1602' }, wires, sketch(body, '', top), { ms: 400 });
test('LCD: text, numbers, custom character, cursor, clear', () => {
  const s = lcd(`lcd.init(); lcd.backlight(); lcd.setCursor(2, 0); lcd.print("Hello"); lcd.setCursor(0, 1); lcd.print(21.5); lcd.print(" C");
    byte bell[8] = {0, 10, 31, 31, 14, 4, 0, 0}; lcd.createChar(1, bell); lcd.setCursor(15, 1); lcd.write(1); lcd.setCursor(9, 1); lcd.blink();`);
  const state = s.state('l');
  assert.deepEqual(text(state), ['  Hello         ', '21.50 C        \x01']);
  assert.equal(state.backlight, true);
  assert.deepEqual([...state.custom[1]], [0, 10, 31, 31, 14, 4, 0, 0]);
  assert.deepEqual([state.cursor.col, state.cursor.row, !!state.cursor.blink], [9, 1, true]);
  assert.deepEqual(keys(s), []);
  assert.deepEqual(text(lcd('lcd.init(); lcd.print("gone"); lcd.clear(); lcd.print("new");').state('l')), ['new             ', ' '.repeat(16)]);
  assert.deepEqual(text(lcd('lcd.init(); lcd.print("abcdef"); lcd.scrollDisplayLeft(); lcd.scrollDisplayLeft();').state('l'))[0], 'cdef            ');
  assert.equal(lcd('lcd.init(); lcd.noBacklight(); lcd.print("x");').state('l').backlight, false);
});
test('LCD: first row full of blocks until the library has started it', () => {
  const s = lab({ l: 'lcd1602' }, i2c('l'), sketch(''), { ms: 50 });
  assert.deepEqual([...s.state('l').cells], [...new Array(16).fill(255), ...new Array(16).fill(32)]);
});
test('LCD: wrong address, swapped wires, no power', () => {
  const START = 'lcd.init(); lcd.backlight(); lcd.print("Hi");';
  const address = lcd(START, undefined, LCD_TOP.replace('0x27', '0x3F'));
  assert.equal(text(address.state('l'))[0][0], '\xff');
  assert.equal(keys(address).length, 1);
  assert.match(address.warnings[0].msg, /0x3F.*0x27|0x27.*0x3F/i);
  const swapped = lcd(START, ['uno:5V l:VCC', 'uno:GND.1 l:GND', 'uno:A5 l:SDA', 'uno:A4 l:SCL']);
  assert.equal(text(swapped.state('l'))[0][0], '\xff');
  assert.equal(keys(swapped).length, 1);
  assert.match(swapped.warnings[0].msg, /SDA/);
  const dead = lcd(START, i2c('l').slice(1));
  assert.equal(dead.state('l').on, false);
  assert.deepEqual(keys(dead), ['power:l']);
});

const OLED_TOP = '#include <Wire.h>\n#include <Adafruit_GFX.h>\n#include <Adafruit_SSD1306.h>\nAdafruit_SSD1306 d(128, 64, &Wire, -1);';
const oled = (body, wires = i2c('o'), begin = 'd.begin(SSD1306_SWITCHCAPVCC, 0x3C); d.clearDisplay();') => lab({ o: 'oled' }, wires, sketch('Serial.begin(115200);' + begin + body + 'd.display();', '', OLED_TOP), { ms: 400 });
const lit = state => { const pixels = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) if (state.fb[x + (y >> 3) * 128] >> (y & 7) & 1) pixels.push(x + ',' + y); return pixels; };
test('OLED: pixels, lines, shapes and letters', () => {
  assert.deepEqual(lit(oled('d.drawPixel(5, 9, WHITE); d.drawPixel(127, 63, WHITE); d.drawPixel(128, 64, WHITE);').state('o')), ['5,9', '127,63']);
  assert.equal(lit(oled('d.drawFastHLine(0, 0, 128, WHITE); d.drawLine(0, 10, 9, 19, WHITE);').state('o')).length, 138);
  assert.equal(lit(oled('d.drawRect(0, 0, 10, 5, WHITE); d.fillRect(20, 20, 4, 4, WHITE);').state('o')).length, 26 + 16);
  assert.equal(lit(oled('d.fillRect(0, 0, 10, 10, WHITE); d.fillRect(0, 0, 10, 10, INVERSE);').state('o')).length, 0);
  // the letter L of the built-in 5x7 font
  assert.deepEqual(lit(oled('d.setTextColor(WHITE); d.setCursor(0, 0); d.print("L");').state('o')).sort(),
    ['0,0', '0,1', '0,2', '0,3', '0,4', '0,5', '0,6', '1,6', '2,6', '3,6', '4,6'].sort());
  const big = lit(oled('d.setTextSize(2); d.setTextColor(WHITE); d.setCursor(0, 0); d.print("L");').state('o'));
  assert.equal(big.length, 44);
});
test('OLED: only display() shows the drawing; invert; text cursor', () => {
  const s = lab({ o: 'oled' }, i2c('o'), sketch('Serial.begin(115200); d.begin(SSD1306_SWITCHCAPVCC, 0x3C); d.clearDisplay(); d.display(); d.drawPixel(1, 1, WHITE); d.invertDisplay(true); d.setTextSize(2); d.setCursor(4, 0); d.print("ab"); Serial.println(d.getCursorX()); Serial.println(d.width());', '', OLED_TOP), { ms: 300 });
  assert.equal(lit(s.state('o')).length, 0);
  assert.equal(!!s.state('o').invert, true);
  assert.deepEqual(lines(s), ['28', '128']);
});
test('OLED: begin() fails with a wrong address or without power', () => {
  const START = 'if (!d.begin(SSD1306_SWITCHCAPVCC, 0x3D)) Serial.println("failed");';
  const wrong = oled('', undefined, START);
  assert.equal(wrong.state('o').on, false);
  assert.match(wrong.warnings[0].msg, /0x3C/i);
  const dead = oled('', i2c('o').slice(1), START.replace('0x3D', '0x3C'));
  assert.equal(dead.state('o').on, false);
  assert.deepEqual(keys(dead), ['power:o']);
});

const TM = ['uno:5V t:VCC', 'uno:GND.1 t:GND', 'uno:2 t:CLK', 'uno:3 t:DIO'];
const TM_TOP = '#include <TM1637Display.h>\nTM1637Display d(2, 3);';
const DIGITS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
test('TM1637: numbers, colon, leading zeros, minus, clear', () => {
  const show = body => lab({ t: 'tm1637' }, TM, sketch('d.setBrightness(5);' + body, '', TM_TOP), { ms: 100 }).state('t');
  assert.deepEqual(show('d.showNumberDec(1234);').digits, [1, 2, 3, 4].map(n => DIGITS[n]));
  assert.deepEqual(show('d.showNumberDec(42);').digits, [0, 0, DIGITS[4], DIGITS[2]]);
  assert.deepEqual(show('d.showNumberDec(42, true);').digits, [0, 0, 4, 2].map(n => DIGITS[n]));
  assert.deepEqual(show('d.showNumberDecEx(1234, 0x40, true);').digits, [DIGITS[1], DIGITS[2] | 128, DIGITS[3], DIGITS[4]]);
  assert.deepEqual(show('d.showNumberDec(-7);').digits, [0, 0, 0x40, DIGITS[7]]);
  assert.deepEqual(show('d.showNumberDec(1234); d.clear();').digits, [0, 0, 0, 0]);
  assert.equal(show('d.showNumberDec(1);').bright, 5);
});
test('TM1637: forgotten brightness, swapped wires, no power', () => {
  const run = (wires, body) => lab({ t: 'tm1637' }, wires, sketch(body, '', TM_TOP), { ms: 100 });
  const dark = run(TM, 'd.showNumberDec(1234);');
  assert.deepEqual(dark.state('t').on, false);
  assert.equal(keys(dark).length, 1);
  assert.match(dark.warnings[0].msg, /setBrightness/);
  const swapped = run([TM[0], TM[1], 'uno:3 t:CLK', 'uno:2 t:DIO'], 'd.setBrightness(5); d.showNumberDec(1234);');
  assert.deepEqual(swapped.state('t').digits, [0, 0, 0, 0]);
  assert.equal(keys(swapped).length, 1);
  const dead = run(TM.slice(1), 'd.setBrightness(5); d.showNumberDec(1234);');
  assert.equal(dead.state('t').on, false);
  assert.deepEqual(keys(dead), ['power:t']);
});

const MATRIX = ['uno:5V m1:VCC', 'uno:GND.1 m1:GND', 'uno:12 m1:DIN', 'uno:11 m1:CLK', 'uno:10 m1:CS'];
const MATRIX_TOP = '#include <LedControl.h>\nLedControl m(12, 11, 10, 1);';
test('MAX7219 matrix: rows, single LEDs, columns, shutdown', () => {
  const run = (body, wires = MATRIX) => lab({ m1: 'matrix8' }, wires, sketch(body, '', MATRIX_TOP), { ms: 100 });
  const s = run('m.shutdown(0, false); m.setIntensity(0, 8); m.setRow(0, 0, B10000001); m.setLed(0, 7, 3, true);');
  assert.deepEqual([...s.state('m1').rows], [0x81, 0, 0, 0, 0, 0, 0, 0x10]);
  assert.deepEqual([s.state('m1').bright, s.state('m1').on], [8, true]);
  assert.deepEqual([...run('m.shutdown(0, false); m.setColumn(0, 0, 0xFF);').state('m1').rows], new Array(8).fill(0x80));
  assert.deepEqual([...run('m.shutdown(0, false); m.setRow(0, 2, 255); m.clearDisplay(0);').state('m1').rows], new Array(8).fill(0));
  assert.equal(run('m.setRow(0, 0, 255);').state('m1').on, false); // the chip sleeps until shutdown(0, false)
  const wrong = run('m.shutdown(0, false); m.setRow(0, 0, 255);', MATRIX.map(w => w.replace('uno:11', 'uno:9')));
  assert.equal(wrong.state('m1').on, false);
  assert.equal(keys(wrong).length, 1);
  assert.deepEqual(keys(run('m.shutdown(0, false);', MATRIX.slice(1))), ['power:m1']);
});
test('MAX7219 driven by shiftOut() without a library', () => {
  const s = lab({ m1: 'matrix8' }, MATRIX, sketch('pinMode(12, OUTPUT); pinMode(11, OUTPUT); pinMode(10, OUTPUT); put(9, 0); put(11, 7); put(12, 1); put(1, 0x3C); put(8, 0x18);', '',
    'void put(byte a, byte v) { digitalWrite(10, LOW); shiftOut(12, 11, MSBFIRST, a); shiftOut(12, 11, MSBFIRST, v); digitalWrite(10, HIGH); }'), { ms: 100 });
  assert.deepEqual([...s.state('m1').rows], [0x3c, 0, 0, 0, 0, 0, 0, 0x18]);
});

const STRIP = ['uno:5V p1:5V', 'uno:GND.1 p1:GND', 'uno:6 p1:DIN'];
const STRIP_TOP = '#include <Adafruit_NeoPixel.h>\nAdafruit_NeoPixel p(8, 6, NEO_GRB + NEO_KHZ800);';
test('WS2812B: colours appear with show(), brightness, more LEDs than exist, wiring mistakes', () => {
  const run = (body, wires = STRIP, top = STRIP_TOP, attrs = {}) => lab({ p1: ['neopixel', attrs] }, wires, sketch(body, '', top), { ms: 60 });
  const px = s => s.state('p1').px.map(c => [...c]);
  const s = run('p.begin(); p.setPixelColor(0, p.Color(255, 0, 0)); p.setPixelColor(7, 0, 20, 30); p.show(); p.setPixelColor(1, 255, 255, 255);');
  assert.equal(px(s).length, 8);
  assert.deepEqual([px(s)[0], px(s)[1], px(s)[7]], [[255, 0, 0], [0, 0, 0], [0, 20, 30]]);
  assert.deepEqual(px(run('p.begin(); p.setBrightness(127); p.fill(p.Color(200, 100, 0)); p.show();'))[3], [100, 50, 0]);
  assert.deepEqual(px(run('p.begin(); p.fill(p.Color(9, 9, 9), 2, 2); p.show();')).map(c => c[0]), [0, 0, 9, 9, 0, 0, 0, 0]);
  assert.equal(px(run('p.begin(); p.show();', STRIP, STRIP_TOP, { count: 16 })).length, 16);
  const pin = run('p.begin(); p.fill(p.Color(9, 9, 9)); p.show();', [STRIP[0], STRIP[1], 'uno:5 p1:DIN']);
  assert.deepEqual([px(pin)[0], keys(pin).length], [[0, 0, 0], 1]);
  const dead = run('p.begin(); p.fill(p.Color(9, 9, 9)); p.show();', STRIP.slice(1));
  assert.deepEqual([px(dead)[0], keys(dead)], [[0, 0, 0], ['power:p1']]);
  // the wrong colour order swaps red and green, as in real life
  assert.deepEqual(px(run('p.begin(); p.setPixelColor(0, 255, 0, 0); p.show();', STRIP, STRIP_TOP.replace('NEO_GRB', 'NEO_RGB')))[0], [0, 255, 0]);
});
