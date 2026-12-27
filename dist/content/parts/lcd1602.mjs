import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'lcd1602',
  what: {
    en: 'A display for two rows of 16 characters. LCD means liquid crystal display. The small black board on its back, called an I²C adapter, cuts the wires to the Uno down to four.',
    tr: 'İki satırda 16’şar karakter gösteren bir ekran. LCD, sıvı kristal ekran demektir. Arkasındaki küçük siyah kart, yani I²C adaptörü, Uno’ya giden kabloları dörde indirir.'
  },
  how: [
    {
      en: 'The glass contains a liquid whose long molecules turn the direction in which light vibrates. In front of it and behind it are filters that let only one direction through. A voltage on a dot straightens the molecules; the light then passes differently, and the dot stands out from the background. The liquid makes no light itself: that comes from an LED (light-emitting diode) at the side.',
      tr: 'Camın içinde, uzun molekülleri ışığın titreşim yönünü döndüren bir sıvı vardır. Camın önünde ve arkasında yalnızca tek yöndeki ışığı geçiren filtreler bulunur. Bir noktaya gerilim uygulanınca moleküller hizalanır, ışığın geçişi değişir ve nokta zeminden ayrılır. Sıvı kendisi ışık üretmez; ışık yandaki bir LED’den (ışık yayan diyot) gelir.'
    },
    {
      en: 'The controller chip stores the character codes and draws each character with 5 × 8 dots from its built-in table. The table holds English letters, digits and signs, but no ş, ğ or ı. You can define up to eight characters of your own with `createChar`.',
      tr: 'Denetleyici çip karakterlerin kodlarını saklar ve her karakteri kendi içindeki tablodan 5 × 8 noktayla çizer. Tabloda İngilizce harfler, rakamlar ve işaretler vardır; ş, ğ ve ı yoktur. `createChar` ile en çok sekiz karakteri kendin tanımlayabilirsin.'
    },
    {
      en: 'Without the adapter the display needs at least six signal wires. The adapter receives bytes over I²C, a bus with two wires (SDA for data, SCL for the clock), and sets eight lines at once: four data lines, three control lines and the backlight. One character takes about 1 millisecond.',
      tr: 'Adaptör olmasa ekran en az altı sinyal kablosu isterdi. Adaptör baytları iki kablolu bir veri yolu olan I²C’den alır (SDA veri, SCL saat hattı) ve sekiz hattı birden ayarlar: dört veri hattı, üç kontrol hattı ve arka ışık. Bir karakter yaklaşık 1 milisaniye sürer.'
    }
  ],
  pins: {
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'VCC': { en: 'Supply, 5 volts (V). At 3.3 V the characters are too pale to read.', tr: 'Besleme, 5 volt (V). 3,3 V’ta karakterler okunamayacak kadar soluk kalır.' },
    'SDA': { en: 'Data line of I²C. On the Uno: A4 or the pin marked SDA.', tr: 'I²C’nin veri hattı. Uno’da A4’e ya da SDA yazan pine gider.' },
    'SCL': { en: 'Clock line of I²C. On the Uno: A5 or the pin marked SCL.', tr: 'I²C’nin saat hattı. Uno’da A5’e ya da SCL yazan pine gider.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '5 V, about 25 milliamps (mA) with the backlight on', tr: '5 V, arka ışık açıkken yaklaşık 25 miliamper (mA)' } },
    { k: { en: 'I²C address', tr: 'I²C adresi' }, v: { en: '0x27 (chip PCF8574) or 0x3F (chip PCF8574A)', tr: '0x27 (PCF8574 çipi) ya da 0x3F (PCF8574A çipi)' } },
    { k: { en: 'Characters', tr: 'Karakter' }, v: { en: '2 rows of 16, each 5 × 8 dots, 8 of them can be your own', tr: '2 satır × 16 karakter, her biri 5 × 8 nokta, 8 tanesini kendin çizebilirsin' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND, SDA to A4 and SCL to A5. These two pins are fixed on the Uno, but other I²C parts can share them. After the first start turn the small blue screw on the back with a screwdriver until the characters stand out clearly: it sets the contrast.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, SDA’yı A4’e, SCL’yi A5’e bağla. Uno’da bu iki pin değiştirilemez, ama başka I²C parçaları da aynı pinleri paylaşabilir. İlk çalıştırmadan sonra arkadaki küçük mavi vidayı tornavidayla çevir, karakterler netleşince dur: bu vida kontrastı ayarlar.'
  },
  mistakes: [
    {
      en: 'The backlight is on, but the display is empty, or the first row shows solid blocks. Often only the contrast is wrong: turn the blue screw on the back slowly from one end to the other.',
      tr: 'Arka ışık yanıyor ama ekran boş ya da ilk satırda dolu kareler var. Çoğu zaman yalnızca kontrast yanlıştır: arkadaki mavi vidayı yavaşça bir uçtan öteki uca çevir.'
    },
    {
      en: 'The contrast is fine and still no text appears. The address is wrong: change 0x27 to 0x3F in the sketch. An “I²C scanner” sketch prints the address of your adapter.',
      tr: 'Kontrast iyi, yazı yine çıkmıyor. Adres yanlıştır: kodda 0x27’yi 0x3F yap. “I²C scanner” adlı hazır program adaptörünün adresini yazdırır.'
    },
    {
      en: 'Old characters remain at the end of the row: 99 printed over 100 reads as 990. The display only overwrites the places you print to. Print a few spaces after the number.',
      tr: 'Satırın sonunda eski karakterler kalıyor: 100’ün üstüne 99 yazınca 990 görünüyor. Ekran yalnızca yazdığın yerleri değiştirir. Sayının arkasına birkaç boşluk yaz.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('lcd1', 'lcd1602', 4, 'above'),
      { id: 'pot1', type: 'pot', at: 'bb:f20' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn3', color: 'black' },
      { id: 'w-lg', a: 'lcd1:GND', b: 'bb:tn4', color: 'black' },
      { id: 'w-lv', a: 'lcd1:VCC', b: 'bb:tp5', color: 'red' },
      { id: 'w-sda', a: 'uno:SDA', b: 'lcd1:SDA', color: 'green' },
      { id: 'w-scl', a: 'uno:SCL', b: 'lcd1:SCL', color: 'yellow' },
      { id: 'w-pg', a: 'bb:j20', b: 'bb:tn20', color: 'black' },
      { id: 'w-pv', a: 'bb:j22', b: 'bb:tp22', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:g21', color: 'blue' }
    ]),
    code: `#include <LiquidCrystal_I2C.h>

const int POT_PIN = A0;
const int LCD_ADDRESS = 0x27;   // 0x3F on some adapters
const byte BLOCK = 255;         // code of a fully lit character

LiquidCrystal_I2C lcd(LCD_ADDRESS, 16, 2);

void setup() {
  lcd.init();
  lcd.backlight();
  lcd.print("Knob:");
}

void loop() {
  int value = analogRead(POT_PIN);
  lcd.setCursor(6, 0);          // column 6, first row
  lcd.print(value);
  lcd.print("   ");             // clears old digits
  int bar = map(value, 0, 1023, 0, 16);
  lcd.setCursor(0, 1);
  for (int i = 0; i < 16; i++) {
    lcd.write(i < bar ? BLOCK : ' ');
  }
  delay(100);
}
`,
    try: { en: 'Turn the knob: the number in the first row changes and the bar in the second row grows with it.', tr: 'Düğmeyi çevir: ilk satırdaki sayı değişir, ikinci satırdaki çubuk da onunla uzar.' },
    check: (sim, mem) => {
      const s = sim.state('lcd1'), pos = sim.state('pot1').pos;
      if (!s.on || !s.backlight || String.fromCharCode(...s.cells.slice(0, 5)) !== 'Knob:') return false;
      const bar = s.cells.slice(16).filter(c => c === 255).length;
      if (pos < 0.1 && bar <= 1) mem.low = true;
      if (pos > 0.9 && bar >= 14) mem.high = true;
      return !!(mem.low && mem.high);
    },
    script: { ms: 3500, actions: [{ at: 900, set: 'pot1', key: 'pos', value: 0.02 }, { at: 2000, set: 'pot1', key: 'pos', value: 0.98 }] }
  }
};
