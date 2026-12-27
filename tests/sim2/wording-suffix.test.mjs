// Turkish endings of pin, hole and value names. Expected forms written by hand from how the names are read aloud.
import test from 'node:test';
import assert from 'node:assert/strict';
import {withSuffix, suffix, inflect, bands, ohmText, spoken} from '../../dist/content/wording.mjs';

const CASES = {
  // -e / -a
  to: ['e12’ye', 'e13’e', 'a1’e', 'a4’e', 'a5’e', 'a6’ya', 'a7’ye', 'a8’e', 'a9’a', 'a10’a', 'j30’a', 'b20’ye', 'c40’a', 'd50’ye', 'e60’a', '13’e', '0’a', 'GND’ye', '5V’a', '3V3’e', 'VCC’ye', 'VIN’e', 'V+’ya',
    'A0’a', 'A3’e', 'A4’e', 'A5’e', 'D21’e', 'D22’ye', 'D23’e', 'TRIG’e', 'ECHO’ya', 'SDA’ya', 'SCL’ye', 'SIG’e', 'OUT’a', 'CLK’ya', 'DIO’ya', 'DT’ye', 'SW’ye', 'IN1’e', 'IN4’e', 'COM’a', 'RST’ye', 'MOSI’ye', 'MISO’ya', 'SCK’ya', 'LED’e', 'ESP32’ye', 'Arduino’ya', 'L293D’ye', 'BC547’ye'],
  // -den / -dan / -ten / -tan
  from: ['a7’den', 'e12’den', 'a3’ten', 'a4’ten', 'a5’ten', 'a6’dan', 'a9’dan', 'a10’dan', 'a40’tan', 'a60’tan', '5V’tan', '3V3’ten', '9 V’tan', 'GND’den', 'A0’dan', 'TRIG’den', 'ECHO’dan', 'SCL’den', 'OUT’tan', 'D34’ten'],
  at: ['a3’te', 'a4’te', 'a6’da', 'a10’da', 'D18’de', 'D22’de', '5V’ta', 'GND’de', 'ESP32’de', 'Arduino’da'],
  atki: ['a3’teki', 'a9’daki', 'GND’deki', '5V’taki', 'ESP32’deki', 'Arduino’daki'],
  of: ['ESP32’nin', 'Arduino’nun', 'LED’in', 'L293D’nin', '74HC595’in', 'GND’nin', '5V’un', 'A0’ın', 'D34’ün', 'a6’nın', 'a10’un'],
  obj: ['GND’yi', '5V’u', 'VCC’yi', 'SDA’yı', 'ECHO’yu', '3V3’ü', 'a4’ü', 'a9’u', 'a10’u', 'a6’yı', 'LED’i', 'V+’yı'],
  with: ['GND’yle', '5V’la', 'SDA’yla', 'LED’le', 'a4’le'],
  size: ['220 Ω’luk', '10 kΩ’luk', '4,7 kΩ’luk', '9 V’luk', '100 µF’lık', '5 V’luk']
};

test('endings follow the sound of the name', async t => {
  let count = 0;
  for (const [kind, forms] of Object.entries(CASES)) for (const form of forms) {
    const [name, end] = form.split('’');
    assert.equal(withSuffix(name, kind), form);
    assert.equal(suffix(name, kind), end);
    count++;
  }
  assert.ok(count >= 60, count + ' cases');
  t.diagnostic(count + ' suffix cases');
});

test('lower and upper case names sound the same where people read them the same', () => {
  assert.equal(withSuffix('sig', 'to'), 'sig’e');
  assert.equal(withSuffix('Echo', 'to'), 'Echo’ya');
  assert.equal(spoken('5 V'), 'volt');
  assert.equal(withSuffix('GND', null), 'GND');
  assert.throws(() => suffix('GND', 'nonsense'), /Unknown Turkish ending/);
});

test('ordinary words take no apostrophe and soften their last letter', () => {
  const cases = [
    ['direnç', 'to', 'dirence'], ['direnç', 'of', 'direncin'], ['direnç', 'from', 'dirençten'], ['buton', 'to', 'butona'], ['kablo', 'obj', 'kabloyu'], ['kablo', 'of', 'kablonun'],
    ['ekran', 'of', 'ekranın'], ['röle', 'to', 'röleye'], ['potansiyometre', 'from', 'potansiyometreden'], ['bacak', 'obj', 'bacağı'], ['ray', 'to', 'raya'], ['sütun', 'at', 'sütunda']
  ];
  for (const [word, kind, form] of cases) assert.equal(inflect(word, kind), form);
  // words that already carry their own ending take an n
  for (const [word, kind, form] of [['ses sensörü', 'to', 'ses sensörüne'], ['ses sensörü', 'of', 'ses sensörünün'], ['kısa bacağı', 'from', 'kısa bacağından'], ['röle modülü', 'obj', 'röle modülünü'], ['VCC pini', 'at', 'VCC pininde']]) assert.equal(inflect(word, kind, true), form);
});

test('colour bands of the resistors in a kit', () => {
  const cases = {
    1: 'brown black gold gold', 10: 'brown black black gold', 47: 'yellow violet black gold', 100: 'brown black brown gold', 220: 'red red brown gold', 330: 'orange orange brown gold', 470: 'yellow violet brown gold',
    1000: 'brown black red gold', 2000: 'red black red gold', 2200: 'red red red gold', 4700: 'yellow violet red gold', 5100: 'green brown red gold', 10000: 'brown black orange gold', 47000: 'yellow violet orange gold',
    100000: 'brown black yellow gold', 1000000: 'brown black green gold', 2.2: 'red red gold gold', 0.47: 'yellow violet silver gold', 999: 'brown black red gold'
  };
  for (const [ohms, colours] of Object.entries(cases)) assert.equal(bands(Number(ohms)).en.join(' '), colours, ohms + ' Ω');
  assert.deepEqual(bands(220).tr, ['kırmızı', 'kırmızı', 'kahverengi', 'altın']);
  assert.deepEqual(bands(220, {count: 5}).en, ['red', 'red', 'black', 'black', 'brown']);
  assert.deepEqual(bands(10000, {count: 5}).en, ['brown', 'black', 'black', 'red', 'brown']);
});

test('values with the decimal comma in Turkish', () => {
  assert.equal(ohmText(220), '220 Ω');
  assert.equal(ohmText(4700), '4.7 kΩ');
  assert.equal(ohmText(4700, 'tr'), '4,7 kΩ');
  assert.equal(ohmText(1000000), '1 MΩ');
});
