import { D, UNO, BB, L, at, mat, wires } from '../kit.mjs';

const text = sim => String.fromCharCode(...sim.state('lcd').cells);
export default {
  id: 'thermometer', board: 'uno', level: 2, minutes: 40,
  title: L('Room thermometer', 'Oda termometresi'),
  tagline: L('Shows temperature and humidity on a display and warns you when it gets too warm.', 'Sıcaklığı ve nemi ekranda gösterir, oda fazla ısınınca uyarır.'),
  learn: [
    L('How to use a library', 'Bir kütüphanenin nasıl kullanıldığı'),
    L('How two wires are enough for a whole display', 'Koca bir ekrana iki sinyal kablosunun nasıl yettiği'),
    L('How to draw your own characters', 'Kendi karakterini nasıl çizeceğin')
  ],
  diagram: D([
    UNO, BB, mat('lcd', 'lcd1602', 4, 'above'), at('dht', 'dht11', 'd8'), at('r1', 'resistor', 'b20', { ohms: 220 }), at('warn', 'led', 'd23', { color: 'red' })
  ], wires(
    'w-5v uno:5V bb:tp2 red', 'w-gnd uno:GND.1 bb:tn3 black', 'w-5v-low bb:tp29 bb:bp29 red', 'w-gnd-low uno:GND.2 bb:bn3 black',
    'w-lcd-gnd lcd:GND bb:tn4 black', 'w-lcd-5v lcd:VCC bb:tp5 red', 'w-sda uno:SDA lcd:SDA blue', 'w-scl uno:SCL lcd:SCL yellow',
    'w-dht-5v bb:a8 bb:bp8 red', 'w-dht-gnd bb:a10 bb:bn10 black', 'w-dht uno:2 bb:b9 green',
    'w-warn-gnd bb:a24 bb:bn24 black', 'w-warn uno:9 bb:e20 orange'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('A sensor on the breadboard, a display behind it: the board carries the numbers from one to the other.', 'Breadboard’da bir sensör, arkasında bir ekran: kart, sayıları birinden diğerine taşır.') },
    { id: 'rails', parts: [], wires: ['w-5v', 'w-gnd', 'w-gnd-low', 'w-5v-low'], title: L('Power on both sides', 'İki kenara da güç ver'),
      why: L('The Uno has only one 5 V hole here, and the upper and lower rails are separate. A long red wire hands the 5 volts (V) on to the other side. For GND (ground, 0 V) there is a second hole on the board.', 'Uno’da burada tek bir 5 V deliği var, üst ve alt raylar da birbirinden ayrı. Uzun kırmızı kablo 5 voltu (V) karşı kenara geçirir. GND (toprak, 0 V) için kartta ikinci bir delik var.') },
    { id: 'display', parts: ['lcd'], wires: ['w-lcd-gnd', 'w-lcd-5v'], title: L('The display', 'Ekran'),
      why: L('An LCD (liquid crystal display) makes no light of its own. A lamp shines from behind, and every dot can let the light through or block it.', 'LCD (sıvı kristal ekran) kendisi ışık üretmez. Arkasında bir lamba yanar, her nokta bu ışığı geçirir ya da keser.') },
    { id: 'bus', parts: [], wires: ['w-sda', 'w-scl'], title: L('Two wires for everything', 'Her şey için iki kablo'),
      why: L('SDA carries the data, SCL the clock that says when the next bit is ready. This connection is called I²C, a bus: many devices can share the two wires, because each one has its own address.', 'SDA veriyi, SCL ise sıradaki bitin hazır olduğunu bildiren saat sinyalini taşır. Bu bağlantının adı I²C’dir, yani bir veri yolu: her cihazın kendi adresi olduğu için birçok cihaz aynı iki kabloyu paylaşabilir.') },
    { id: 'sensor', parts: ['dht'], wires: ['w-dht-5v', 'w-dht-gnd', 'w-dht'], title: L('The sensor', 'Sensör'),
      why: L('The DHT11 contains a temperature-dependent resistor and a layer that takes up moisture from the air. A small chip measures both and sends the finished numbers over one single wire.', 'DHT11’in içinde sıcaklığa göre değişen bir direnç ve havadaki nemi emen bir katman vardır. Küçük bir çip ikisini de ölçer, hazır sayıları tek bir kablodan gönderir.'),
      tip: L('Look at the letters on your module: some have the pins in another order.', 'Modülünün üstündeki harflere bak: bazılarında pinlerin sırası farklıdır.') },
    { id: 'warning', parts: ['r1', 'warn'], wires: ['w-warn-gnd', 'w-warn'], title: L('The warning light', 'Uyarı ışığı'),
      why: L('An LED (light-emitting diode) catches the eye from across the room, when the numbers can no longer be read. The 220 ohm (Ω) resistor sets its current.', 'Sayılar okunamayacak kadar uzaktayken bile bir LED (ışık yayan diyot) göze çarpar. Akımını 220 ohm’luk (Ω) direnç belirler.') }
  ],
  code: `//@ names
#include <LiquidCrystal_I2C.h>
#include <DHT.h>

const int DHT_PIN = 2;
const int WARN_PIN = 9;
const int WARM = 28;             // warning from this temperature on
const int MEASURE_MS = 2000;     // the DHT11 needs this break

LiquidCrystal_I2C lcd(0x27, 16, 2);
DHT dht(DHT_PIN, DHT11);
unsigned long lastTime = 0;

//@ symbols
byte thermometer[8] = {
  B00100,
  B01010,
  B01010,
  B01010,
  B01110,
  B11111,
  B11111,
  B01110
};

//@ setup
void setup() {
  pinMode(WARN_PIN, OUTPUT);
  dht.begin();
  lcd.init();
  lcd.backlight();
  lcd.createChar(1, thermometer);
  lcd.print("Measuring...");
}

//@ measure
void loop() {
  if (millis() - lastTime < MEASURE_MS) return;
  lastTime = millis();
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  if (isnan(temp) || isnan(hum)) {
    lcd.clear();
    lcd.print("Sensor?");
    return;
  }

//@ show
  lcd.clear();
  lcd.write(1);                  // the thermometer
  lcd.print(" ");
  lcd.print(temp, 1);
  lcd.print((char)223);          // the degree sign
  lcd.print("C");
  lcd.setCursor(0, 1);
  lcd.print("Humidity ");
  lcd.print(hum, 0);
  lcd.print("%");

//@ warn
  bool warm = temp >= WARM;
  digitalWrite(WARN_PIN, warm);
  if (warm) {
    lcd.setCursor(11, 0);
    lcd.print("WARM!");
  }
}
`,
  chunks: [
    { id: 'names', focus: ['lcd', 'dht'], title: L('Fetch two libraries', 'İki kütüphane çağır'),
      explain: L('A library is code that others have written for a certain part. `#include` adds it. After that `lcd` stands for the display with the address 0x27, 16 characters wide and 2 rows high, and `dht` for the sensor on pin 2.', 'Kütüphane, belirli bir parça için önceden yazılmış koddur. `#include` onu programa ekler. Sonrasında `lcd`, 0x27 adresli, 16 karakter genişliğinde 2 satırlı ekranın; `dht` ise 2 numaralı pindeki sensörün adı olur.'),
      gaps: [{ text: '16', nth: 1, hint: L('Characters per row.', 'Bir satırdaki karakter sayısı.') }] },
    { id: 'symbols', focus: ['lcd'], title: L('Draw a thermometer', 'Bir termometre çiz'),
      explain: L('Each character of the display has 5 by 8 dots. Every line here is one row of dots: 1 is dark, 0 is empty. `B` says that the number is written in twos.', 'Ekrandaki her karakter 5’e 8 noktadan oluşur. Buradaki her satır bir nokta sırasıdır: 1 dolu, 0 boş. Baştaki `B`, sayının ikilik sistemde yazıldığını söyler.'),
      gaps: [{ text: 'B11111', nth: 2, hint: L('A full row, like the one above it.', 'Üstündeki gibi dolu bir sıra.') }] },
    { id: 'setup', focus: ['lcd', 'uno'], title: L('Wake everything up', 'Hepsini uyandır'),
      explain: L('`lcd.init()` prepares the display, `backlight()` switches the lamp behind it on. `createChar` stores the drawing as character number 1.', '`lcd.init()` ekranı hazırlar, `backlight()` arkadaki lambayı yakar. `createChar` çizimi 1 numaralı karakter olarak saklar.'),
      gaps: [{ text: 'lcd.backlight()', nth: 1, hint: L('Object, dot, function: the lamp behind the display.', 'Nesne, nokta, fonksiyon: ekranın arkasındaki lamba.') }] },
    { id: 'measure', focus: ['dht'], title: L('Ask the sensor', 'Sensöre sor'),
      explain: L('The DHT11 needs a break of up to two seconds between measurements, so `loop()` turns back at once until the time has passed. `isnan` means “is not a number”: that is the answer when no data came.', 'DHT11 iki ölçüm arasında iki saniyeye kadar ara ister. Süre dolana kadar `loop()` hemen geri döner. `isnan` “sayı değil mi?” demektir: veri gelmediğinde yanıt budur.'),
      gaps: [{ text: 'readHumidity', nth: 1, hint: L('Like `readTemperature`, for humidity.', '`readTemperature` gibi, ama nem (humidity) için.') }] },
    { id: 'show', focus: ['lcd'], title: L('Write on the display', 'Ekrana yaz'),
      explain: L('`print(temp, 1)` writes one digit after the decimal point. `setCursor(0, 1)` moves to column 0 of the second row: counting starts at 0.', '`print(temp, 1)` virgülden sonra bir basamak yazar. `setCursor(0, 1)` ikinci satırın başına gider: sayma 0’dan başlar.'),
      gaps: [{ text: '0, 1', nth: 1, hint: L('Column first, then row. The first row is 0.', 'Önce sütun, sonra satır. İlk satırın numarası 0.') }] },
    { id: 'warn', focus: ['warn'], title: L('Give a warning', 'Uyar'),
      explain: L('`>=` means greater than or equal. The result is stored once and used twice: for the light and for the word on the display.', '`>=` büyük ya da eşit demektir. Sonuç bir kez saklanır, iki yerde kullanılır: ışıkta ve ekrandaki yazıda.'),
      gaps: [{ text: '>=', nth: 1, hint: L('Greater than or equal.', 'Büyük ya da eşit.') }] }
  ],
  play: [
    { idle: true, do: L('Wait for the first measurement.', 'İlk ölçümü bekle.'), check: sim => /\d%/.test(text(sim)) },
    { do: L('Heat the room to 30 °C or more: the warning appears.', 'Odayı 30 °C ya da üstüne ısıt: uyarı görünür.'), check: sim => /WARM/.test(text(sim)) && sim.state('warn').b > 0.3 },
    { do: L('Now make the air humid, above 70 %.', 'Şimdi havayı nemlendir, %70’in üstüne çıkar.'), check: sim => /Humidity (7[1-9]|[89]\d)%/.test(text(sim)) }
  ],
  script: { ms: 9500, actions: [[2700, 'temp', 26], [3100, 'temp', 29], [3500, 'temp', 31], [5600, 'hum', 62], [5900, 'hum', 74], [6200, 'hum', 82], [7200, 'temp', 25]].map(([t, key, value]) => ({ at: t, set: 'dht', key, value })) },
  tune: [
    { name: 'WARM', min: 15, max: 45, step: 1, unit: '°C', label: L('Warning from', 'Uyarı şundan başlar') },
    { name: 'MEASURE_MS', min: 2000, max: 10000, step: 500, unit: 'ms', label: L('Time between measurements', 'Ölçümler arasındaki süre') }
  ],
  challenges: [
    { ...L('Draw a drop and put it before the humidity.', 'Bir damla çiz ve nemin önüne koy.'), hint: L('A second array and `createChar(2, drop)`.', 'İkinci bir dizi ve `createChar(2, drop)`.') },
    { ...L('Show the highest temperature of the day.', 'Günün en yüksek sıcaklığını göster.'), hint: L('A variable outside of `loop()` that only ever grows.', '`loop()` dışında, yalnızca büyüyen bir değişken.') },
    { ...L('Tell people when to open the window: warm and humid at the same time.', 'Hem sıcak hem nemli olduğunda “pencereyi aç” de.'), hint: L('Join two comparisons with `&&`.', 'İki karşılaştırmayı `&&` ile birleştir.') }
  ],
  trouble: [
    { q: L('The display is lit but empty, or shows only blocks.', 'Ekran aydınlık ama boş ya da yalnızca kutular görünüyor.'), a: L('Turn the blue screw on the back slowly: it sets the contrast. If that does not help, the address may be 0x3F instead of 0x27.', 'Arkadaki mavi vidayı yavaşça çevir, kontrastı ayarlar. Yardımı olmazsa adres 0x27 yerine 0x3F olabilir.') },
    { q: L('“Sensor?” stays on the display.', 'Ekranda “Sensor?” yazısı kalıyor.'), a: L('No data arrives. Compare the letters on the module with the wires: + to 5 V, − to GND, the middle or S to pin 2.', 'Veri gelmiyor. Modüldeki harfleri kablolarla karşılaştır: + 5 V’a, − GND’ye, orta bacak ya da S ise 2 numaralı pine.') },
    { q: L('The IDE does not know `DHT.h`.', 'Arduino IDE `DHT.h` dosyasını bulamıyor.'), a: L('Open the library manager, search for “DHT sensor library” by Adafruit and “LiquidCrystal I2C”, and install both.', 'Kütüphane yöneticisini aç, Adafruit’in “DHT sensor library” ve “LiquidCrystal I2C” kütüphanelerini bulup kur.') },
    { q: L('It shows two degrees too many.', 'İki derece fazla gösteriyor.'), a: L('That is within the tolerance of the DHT11. Keep it away from the warm chips of the board and from your hand.', 'Bu, DHT11’in hata payı içindedir. Kartın ısınan çiplerinden ve elinden uzak tut.') }
  ]
};
