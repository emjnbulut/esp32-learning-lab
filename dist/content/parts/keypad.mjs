import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'keypad',
  what: {
    en: 'A flat field of 16 keys: the digits, the letters A to D, star and hash. It needs only eight wires for all of them.',
    tr: '16 tuşlu yassı bir tuş takımı: rakamlar, A’dan D’ye harfler, yıldız ve kare. Hepsi için yalnızca sekiz kablo yeter.'
  },
  how: [
    {
      en: 'Inside are two foils with printed conductors and a foil with holes between them. One foil carries four rows, the other four columns. Where you press, the foils touch through the hole and join one row with one column. Without pressure nothing is connected.',
      tr: 'İçinde, üstüne iletken yollar basılmış iki folyo ve aralarında delikli bir folyo vardır. Folyolardan biri dört satırı, öteki dört sütunu taşır. Bastığın yerde iki folyo delikten birbirine değer ve bir satırı bir sütuna bağlar. Basmadığında hiçbir bağlantı yoktur.'
    },
    {
      en: 'The library `Keypad` finds the key by scanning. All rows are inputs that a resistor in the Uno holds HIGH. Then it sets one column to LOW and looks at the four rows: if one of them is LOW, the key at this crossing is pressed. It goes through all four columns in well under a millisecond and repeats this about 100 times per second.',
      tr: '`Keypad` kütüphanesi tuşu tarayarak bulur. Bütün satırlar, Uno’nun içindeki bir direncin HIGH’da tuttuğu girişlerdir. Kütüphane sütunlardan birini LOW yapar ve dört satıra bakar: biri LOW ise o kesişimdeki tuş basılıdır. Dört sütunu bir milisaniyeden çok daha kısa sürede geçer ve bunu saniyede yaklaşık 100 kez yapar.'
    },
    {
      en: 'Eight wires are enough for 4 × 4 = 16 keys, but the trick has a limit. If you press three keys that form the corners of a rectangle, current finds a detour through them, and the fourth corner seems to be pressed as well.',
      tr: 'Sekiz kablo 4 × 4 = 16 tuşa yeter ama bu yöntemin bir sınırı vardır. Bir dikdörtgenin üç köşesindeki tuşlara birlikte basarsan akım onların üzerinden dolaşır ve dördüncü köşe de basılıymış gibi görünür.'
    }
  ],
  pins: {
    'R1': { en: 'Row 1: keys 1, 2, 3, A. It is the leftmost wire when the keys face you.', tr: '1. satır: 1, 2, 3, A tuşları. Tuşlar sana bakarken en soldaki kablodur.' },
    'R2': { en: 'Row 2: keys 4, 5, 6, B.', tr: '2. satır: 4, 5, 6, B tuşları.' },
    'R3': { en: 'Row 3: keys 7, 8, 9, C.', tr: '3. satır: 7, 8, 9, C tuşları.' },
    'R4': { en: 'Row 4: keys *, 0, #, D.', tr: '4. satır: *, 0, #, D tuşları.' },
    'C1': { en: 'Column 1: keys 1, 4, 7, *.', tr: '1. sütun: 1, 4, 7, * tuşları.' },
    'C2': { en: 'Column 2: keys 2, 5, 8, 0.', tr: '2. sütun: 2, 5, 8, 0 tuşları.' },
    'C3': { en: 'Column 3: keys 3, 6, 9, #.', tr: '3. sütun: 3, 6, 9, # tuşları.' },
    'C4': { en: 'Column 4: keys A, B, C, D.', tr: '4. sütun: A, B, C, D tuşları.' }
  },
  facts: [
    { k: { en: 'Keys and wires', tr: 'Tuş ve kablo' }, v: { en: '16 keys, 8 wires, no supply needed', tr: '16 tuş, 8 kablo; besleme istemez' } },
    { k: { en: 'Limits', tr: 'Sınırlar' }, v: { en: '24 volts, 30 milliamps at most; the Uno uses far less', tr: 'en çok 24 volt ve 30 miliamper; Uno bunun çok altında kalır' } },
    { k: { en: 'Size', tr: 'Boyut' }, v: { en: 'about 69 × 77 mm, self-adhesive back', tr: 'yaklaşık 69 × 77 mm, arkası yapışkanlı' } }
  ],
  connect: {
    en: 'Take eight digital pins, for example 9, 8, 7, 6 for the rows and 5, 4, 3, 2 for the columns; then the wires lie side by side without crossing. There is no pin for 5 V or GND (ground, 0 V), because the keys only join a row with a column. The pull-up resistors are inside the Uno, and the library switches them on.',
    tr: 'Sekiz dijital pin seç, örneğin satırlar için 9, 8, 7, 6, sütunlar için 5, 4, 3, 2; böylece kablolar çaprazlanmadan yan yana durur. 5 V ya da GND (toprak, 0 V) bacağı yoktur, çünkü tuşlar yalnızca bir satırı bir sütuna bağlar. Yukarı çeken dirençler Uno’nun içindedir, onları kütüphane açar.'
  },
  mistakes: [
    {
      en: 'You press 1 and get D or 4. The plug is on the wrong way round, or rows and columns are swapped. Press all keys once and compare; then turn the plug or change the order in `rowPins` and `colPins`.',
      tr: '1’e basıyorsun, D ya da 4 çıkıyor. Fiş ters takılıdır ya da satırlarla sütunlar yer değiştirmiştir. Bütün tuşlara birer kez basıp karşılaştır; sonra fişi çevir ya da `rowPins` ve `colPins` sırasını değiştir.'
    },
    {
      en: 'One whole row or column is dead. One of the eight wires has no contact. Press each wire in again and check that it sits in the right socket of the plug.',
      tr: 'Bir satır ya da sütun hiç çalışmıyor. Sekiz kablodan biri temas etmiyordur. Her kabloyu yeniden bastır ve fişin doğru yuvasında olduğunu kontrol et.'
    },
    {
      en: 'Keys get lost while the sketch runs. A `delay()` of a second in `loop()` stops the scanning. Call `getKey()` often and measure times with `millis()`.',
      tr: 'Program çalışırken bazı basışlar kayboluyor. `loop()` içindeki bir saniyelik `delay()` taramayı durdurur. `getKey()`’i sık sık çağır, süreleri `millis()` ile ölç.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('pad1', 'keypad', 8, 'above'),
      { id: 'r1', type: 'resistor', at: 'bb:g20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:i23', attrs: { color: 'yellow' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn3', color: 'black' },
      { id: 'w-r1', a: 'uno:9', b: 'pad1:R1', color: 'brown' },
      { id: 'w-r2', a: 'uno:8', b: 'pad1:R2', color: 'orange' },
      { id: 'w-r3', a: 'uno:7', b: 'pad1:R3', color: 'yellow' },
      { id: 'w-r4', a: 'uno:6', b: 'pad1:R4', color: 'green' },
      { id: 'w-c1', a: 'uno:5', b: 'pad1:C1', color: 'blue' },
      { id: 'w-c2', a: 'uno:4', b: 'pad1:C2', color: 'purple' },
      { id: 'w-c3', a: 'uno:3', b: 'pad1:C3', color: 'gray' },
      { id: 'w-c4', a: 'uno:2', b: 'pad1:C4', color: 'white' },
      { id: 'w-led', a: 'uno:10', b: 'bb:f20', color: 'orange' },
      { id: 'w-lg', a: 'bb:j24', b: 'bb:tn24', color: 'black' }
    ]),
    code: `#include <Keypad.h>

const int LED_PIN = 10;             // a pin with ~ can dim
const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};
byte rowPins[ROWS] = {9, 8, 7, 6};
byte colPins[COLS] = {5, 4, 3, 2};
Keypad pad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  char key = pad.getKey();          // 0 as long as nothing is new
  if (key >= '0' && key <= '9') {
    int level = key - '0';          // the character '7' becomes 7
    analogWrite(LED_PIN, level * 28);
  }
}
`,
    try: { en: 'Press the digits: 0 switches the light off, 9 makes it brightest, and the digits between are steps.', tr: 'Rakamlara bas: 0 ışığı söndürür, 9 en parlak hâle getirir, aradaki rakamlar birer basamaktır.' },
    check: (sim, mem) => {
      const { b } = sim.state('led1');
      if (mem.low && b > 0.8) mem.high = true;
      if (b > 0.05 && b < 0.6) mem.low = true;
      if (mem.high && b < 0.02) mem.off = true;
      return !!mem.off;
    },
    script: { ms: 4000, actions: [
      { at: 700, set: 'pad1', key: 'key', value: '2' }, { at: 900, set: 'pad1', key: 'key', value: null },
      { at: 1700, set: 'pad1', key: 'key', value: '9' }, { at: 1900, set: 'pad1', key: 'key', value: null },
      { at: 2800, set: 'pad1', key: 'key', value: '0' }, { at: 3000, set: 'pad1', key: 'key', value: null }] }
  }
};
