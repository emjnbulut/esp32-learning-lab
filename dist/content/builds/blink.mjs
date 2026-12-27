import { D, UNO, BB } from '../kit.mjs';

export default {
  id: 'blink', board: 'uno', level: 1, minutes: 15,
  title: { en: 'First light', tr: 'İlk ışık' },
  tagline: { en: 'An LED that switches itself on and off, for as long as the board has power.', tr: 'Kartta güç olduğu sürece kendi kendine yanıp sönen bir LED.' },
  learn: [
    { en: 'How the holes of a breadboard are joined inside', tr: 'Breadboard deliklerinin içeride nasıl bağlı olduğu' },
    { en: 'Why an LED needs a resistor, and how big it has to be', tr: 'LED’in neden dirence ihtiyacı olduğu ve direncin kaç ohm olması gerektiği' },
    { en: 'What `setup()` and `loop()` do in every sketch', tr: 'Her programdaki `setup()` ve `loop()` bölümlerinin ne işe yaradığı' }
  ],
  diagram: D([
    { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
    { id: 'r1', type: 'resistor', at: 'bb:c5', attrs: { ohms: 220 } },
    { id: 'led1', type: 'led', at: 'bb:b8', attrs: { color: 'red' } }
  ], [
    { id: 'w-pin', a: 'uno:13', b: 'bb:e5', color: 'yellow' },
    { id: 'w-led', a: 'bb:a9', b: 'bb:bn9', color: 'black' },
    { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' }
  ]),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: { en: 'Put the board and the breadboard side by side', tr: 'Kartı ve breadboard’u yan yana koy' },
      why: { en: 'The Uno runs your program. The breadboard joins parts without soldering: under each short column, five holes share one metal clip.', tr: 'Uno senin programını çalıştırır. Breadboard parçaları lehimsiz birleştirir: her kısa sütunun altındaki beş delik aynı metal klipse bağlıdır.' },
      tip: { en: 'Leave the USB cable unplugged until the last wire is in.', tr: 'Son kablo takılana kadar USB kablosunu bağlama.' } },
    { id: 'resistor', parts: ['r1'], wires: [], title: { en: 'Limit the current', tr: 'Akımı sınırla' },
      why: { en: 'An LED does not limit its own current. Of the 5 volts (V) from the pin, a red LED uses about 2 V. The other 3 V drop across the 220 ohm (Ω) resistor, which lets about 14 milliamps (mA) through. A pin of the Uno should stay below 20 mA.', tr: 'LED kendi akımını sınırlamaz. Pinden gelen 5 voltun (V) yaklaşık 2 V’unu kırmızı LED kullanır. Kalan 3 V, 220 ohm’luk (Ω) direncin üzerinde kalır ve yaklaşık 14 miliamper (mA) akım geçer. Uno’nun bir pini 20 mA’in altında kalmalı.' } },
    { id: 'led', parts: ['led1'], wires: [], title: { en: 'Add the LED', tr: 'LED’i tak' },
      why: { en: 'An LED (light-emitting diode) lets current through in one direction only: in at the long leg, out at the short leg. The long leg shares column 8 with the resistor, so the two are joined.', tr: 'LED (ışık yayan diyot) akımı tek yönde geçirir: uzun bacaktan girer, kısa bacaktan çıkar. Uzun bacak dirençle aynı sütunda, 8. sütunda durur; yani ikisi birbirine bağlıdır.' },
      tip: { en: 'Legs already cut? The flat edge of the LED’s rim is on the side of the short leg.', tr: 'Bacaklar kesilmiş mi? LED’in kenarındaki düz taraf, kısa bacağın tarafıdır.' } },
    { id: 'signal', parts: [], wires: ['w-pin'], title: { en: 'Connect pin 13', tr: '13 numaralı pini bağla' },
      why: { en: 'The program will switch pin 13 between 5 V and 0 V. This wire carries that voltage to the resistor.', tr: 'Program 13 numaralı pini 5 V ile 0 V arasında değiştirecek. Bu kablo o gerilimi dirence taşır.' } },
    { id: 'ground', parts: [], wires: ['w-led', 'w-gnd'], title: { en: 'Close the circuit', tr: 'Devreyi tamamla' },
      why: { en: 'Current flows only in a closed loop. The short leg goes to the − rail, and the rail goes back to GND (ground), the 0 V point of the board. All holes of the − rail are joined, so later parts can use it too.', tr: 'Akım yalnızca kapalı bir yolda akar. Kısa bacak − rayına, − rayı da kartın 0 V noktası olan GND’ye (toprak) döner. − rayının bütün delikleri birbirine bağlıdır, sonraki parçalar da onu kullanabilir.' } }
  ],
  code: `//@ names
const int LED_PIN = 13;   // the pin the resistor is wired to
const int ON_MS = 500;    // milliseconds with light
const int OFF_MS = 500;   // milliseconds without

//@ setup
void setup() {
  pinMode(LED_PIN, OUTPUT);
}

//@ on
void loop() {
  digitalWrite(LED_PIN, HIGH);   // 5 V: the LED lights up
  delay(ON_MS);

//@ off
  digitalWrite(LED_PIN, LOW);    // 0 V: the LED goes dark
  delay(OFF_MS);
}
`,
  chunks: [
    { id: 'names', focus: ['w-pin'], title: { en: 'Give the numbers names', tr: 'Sayılara isim ver' },
      explain: { en: '`const int` stores a whole number that never changes. `LED_PIN` says more than a bare 13, and when you use another pin you change one line only.', tr: '`const int` hiç değişmeyen bir tam sayı saklar. `LED_PIN` adı, tek başına 13’ten çok daha açıktır. Başka bir pin kullanırsan yalnızca bir satırı değiştirirsin.' },
      gaps: [{ text: '13', nth: 1, hint: { en: 'The number of the pin where the yellow wire starts.', tr: 'Sarı kablonun başladığı pinin numarası.' } }, { text: '500', nth: 1, hint: { en: 'Half a second, in milliseconds. One second has 1000.', tr: 'Yarım saniyenin milisaniye karşılığı. Bir saniye 1000 milisaniyedir.' } }] },
    { id: 'setup', focus: ['uno'], title: { en: 'Prepare the pin once', tr: 'Pini bir kez hazırla' },
      explain: { en: '`setup()` runs one time, right after the board gets power or is reset. `pinMode` makes the pin an output: from now on it can deliver current.', tr: '`setup()` kart güç aldığında ya da sıfırlandığında bir kez çalışır. `pinMode` pini çıkış yapar: pin artık akım verebilir.' },
      gaps: [{ text: 'OUTPUT', nth: 1, hint: { en: 'The pin gives out voltage. The other choice would be INPUT.', tr: 'Pin dışarıya gerilim verir. Diğer seçenek INPUT olurdu.' } }] },
    { id: 'on', focus: ['led1'], title: { en: 'Light on, then wait', tr: 'Işığı yak, sonra bekle' },
      explain: { en: '`loop()` runs again and again, as long as there is power. `HIGH` puts 5 V on the pin. `delay` stops the program for the given number of milliseconds; the pin keeps its voltage meanwhile.', tr: '`loop()` güç olduğu sürece tekrar tekrar çalışır. `HIGH` pine 5 V verir. `delay` programı verilen milisaniye kadar durdurur; pin bu sırada gerilimini korur.' },
      gaps: [{ text: 'HIGH', nth: 1, hint: { en: 'The word for 5 V on a pin.', tr: 'Pinde 5 V anlamına gelen kelime.' } }] },
    { id: 'off', focus: ['led1'], title: { en: 'Light off, then wait', tr: 'Işığı söndür, sonra bekle' },
      explain: { en: 'Without the second `delay` the LED would be off for a few microseconds only, and your eye would never see it dark. After the last line, `loop()` starts from the top.', tr: 'İkinci `delay` olmasaydı LED yalnızca birkaç mikrosaniye sönük kalırdı ve gözün bunu hiç görmezdi. Son satırdan sonra `loop()` baştan başlar.' },
      gaps: [{ text: 'LOW', nth: 1, hint: { en: 'The word for 0 V.', tr: '0 V anlamına gelen kelime.' } }, { text: 'OFF_MS', nth: 1, hint: { en: 'The name you gave to the dark time.', tr: 'Karanlık süreye verdiğin isim.' } }] }
  ],
  play: [
    { do: { en: 'Watch the LED switch on and off three times. The small LED marked L on the Uno follows it, because it is wired to pin 13 as well.', tr: 'LED’in üç kez yanıp sönmesini izle. Uno’nun üstündeki L işaretli küçük LED de aynı şeyi yapar, çünkü o da 13 numaralı pine bağlıdır.' },
      check: (sim, mem) => { const on = sim.state('led1').b > 0.3; if (on && !mem.on) mem.n = (mem.n || 0) + 1; mem.on = on; return mem.n >= 3; } }
  ],
  script: { ms: 4000, actions: [] },
  tune: [
    { name: 'ON_MS', min: 50, max: 2000, step: 50, unit: 'ms', label: { en: 'Time with light', tr: 'Yanık kalma süresi' } },
    { name: 'OFF_MS', min: 50, max: 2000, step: 50, unit: 'ms', label: { en: 'Time without light', tr: 'Sönük kalma süresi' } }
  ],
  challenges: [
    { en: 'Make the LED give a short flash of 100 ms every two seconds, like a warning light on a mast.', tr: 'LED iki saniyede bir 100 ms’lik kısa bir ışık versin, direk tepesindeki uyarı lambası gibi.', hint: { en: 'Only the two time constants have to change.', tr: 'Yalnızca iki süre sabitini değiştirmen yeterli.' } },
    { en: 'Move the yellow wire to pin 8 and make it work again.', tr: 'Sarı kabloyu 8 numaralı pine taşı ve devreyi yeniden çalıştır.', hint: { en: 'One number in the sketch has to follow the wire.', tr: 'Koddaki bir sayı da kabloyla birlikte değişmeli.' } }
  ],
  trouble: [
    { q: { en: 'The LED stays dark.', tr: 'LED hiç yanmıyor.' }, a: { en: 'Turn the LED around: the long leg must share the column with the resistor. If it is still dark, push both legs in again; about 7 mm should disappear into the board.', tr: 'LED’i ters çevir: uzun bacak dirençle aynı sütunda olmalı. Hâlâ yanmıyorsa iki bacağı da yeniden bastır; yaklaşık 7 mm’si deliğin içine girmeli.' }, focus: ['led1'] },
    { q: { en: 'The small L light blinks, but the LED does not.', tr: 'Karttaki L ışığı yanıp sönüyor ama LED yanmıyor.' }, a: { en: 'The program works, so the fault is on the breadboard. Check that the yellow wire is in column 5 and that the black wire reaches the − rail.', tr: 'Program çalışıyor, demek ki sorun breadboard’da. Sarı kablonun 5. sütunda olduğunu ve siyah kablonun − rayına ulaştığını kontrol et.' }, focus: ['w-pin', 'w-led', 'w-gnd'] },
    { q: { en: 'The LED is on all the time and never blinks.', tr: 'LED sürekli yanıyor, sönmüyor.' }, a: { en: 'Then the resistor is probably connected to 5V instead of pin 13. Follow the yellow wire back to the board and count the holes from GND.', tr: 'Büyük ihtimalle direnç 13 numaralı pin yerine 5V’a bağlı. Sarı kabloyu karta kadar takip et ve delikleri GND’den itibaren say.' }, focus: ['w-pin'] }
  ]
};
