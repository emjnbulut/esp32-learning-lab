export default {
  type: 'nano',
  what: {
    en: 'The Arduino Nano is an Uno in a small format: the same chip and the same sketches on a board of 18 × 45 mm that plugs into a breadboard.',
    tr: 'Arduino Nano, Uno’nun küçük boyutlu hâlidir: 18 × 45 mm’lik kartta aynı çip vardır, aynı programlar çalışır. Doğrudan breadboard’a takılır.'
  },
  how: [
    {
      en: 'The chip is the ATmega328P of the Uno, a microcontroller with processor, memory and pins in one housing. It makes 16 million clock cycles per second (16 MHz, megahertz) and has 32 kilobytes (KB) of flash memory for the sketch and 2 KB of RAM (working memory) for variables.',
      tr: 'Çip, Uno’daki ATmega328P’dir: işlemci, bellek ve pinler aynı kılıfta duran bir mikrodenetleyici. Saniyede 16 milyon saat adımı atar (16 MHz, megahertz). Program için 32 kilobayt (KB) flash belleği, değişkenler için 2 KB RAM’i (çalışma belleği) vardır.'
    },
    {
      en: 'An output pin is joined to 5 volts (V) by one transistor inside the chip or to GND (ground, 0 V) by another. An input pin only looks at the voltage: above about 3 V it reads `HIGH`, below about 1.5 V `LOW`. A0 to A7 can also measure and return a number from 0 to 1023 for 0 to 5 V.',
      tr: 'Çıkış pinini çipin içindeki bir transistör 5 volta (V), bir başkası GND’ye (toprak, 0 V) bağlar. Giriş pini yalnızca gerilime bakar: yaklaşık 3 V’un üstünü `HIGH`, 1,5 V’un altını `LOW` okur. A0–A7 pinleri ölçüm de yapar; 0–5 V için 0 ile 1023 arasında bir sayı verir.'
    },
    {
      en: 'The housing of the chip is the one with 32 legs, not 28 as on most Uno boards. The extra legs give two more measuring inputs, A6 and A7. They lead only to the converter, so `digitalRead` and `pinMode` do nothing there.',
      tr: 'Nano’daki çip 28 değil 32 bacaklı kılıftadır. Fazladan gelen bacaklar iki ölçüm girişi daha verir: A6 ve A7. Bu ikisi yalnızca dönüştürücüye gider; `digitalRead` ve `pinMode` onlarda işe yaramaz.'
    }
  ],
  pins: {
    '1': { en: 'Printed TX1. Sends data to the USB chip; leave it free.', tr: 'Kartta TX1 yazar. USB çipine veri gönderir; boş bırak.' },
    '0': { en: 'Printed RX0. Receives data from the USB chip; leave it free.', tr: 'Kartta RX0 yazar. USB çipinden veri alır; boş bırak.' },
    'RESET.1': { en: 'Joined to GND for a moment, it restarts the sketch.', tr: 'Bir an GND’ye değerse program baştan başlar.' },
    'GND.1': { en: 'Ground, the 0 V point. Both GND pins are joined.', tr: 'Toprak, yani 0 V noktası. İki GND pini birbirine bağlıdır.' },
    '2': { en: 'Printed D2. Digital pin that can interrupt the sketch when its level changes.', tr: 'Kartta D2 yazar. Seviyesi değişince programa kesme gönderebilen dijital pin.' },
    '3': { en: 'Digital pin with PWM (pulse width modulation: fast switching that dims a lamp or slows a motor). Can interrupt the sketch.', tr: 'PWM’li dijital pin (PWM, darbe genişlik modülasyonu: ışığı kısan ya da motoru yavaşlatan hızlı açıp kapama). Kesme üretebilir.' },
    '4': { en: 'Digital pin without PWM.', tr: 'PWM’siz dijital pin.' },
    '5': { en: 'Digital pin with PWM.', tr: 'PWM’li dijital pin.' },
    '6': { en: 'Digital pin with PWM.', tr: 'PWM’li dijital pin.' },
    '7': { en: 'Digital pin without PWM.', tr: 'PWM’siz dijital pin.' },
    '8': { en: 'Digital pin without PWM.', tr: 'PWM’siz dijital pin.' },
    '9': { en: 'Digital pin with PWM.', tr: 'PWM’li dijital pin.' },
    '10': { en: 'Digital pin with PWM. Often selects an SPI part (SS); SPI is a fast bus for displays and card readers.', tr: 'PWM’li dijital pin. Çoğu zaman bir SPI parçasını seçer (SS). SPI, ekranlar ve kart okuyucular için hızlı bir bağlantıdır.' },
    '11': { en: 'Digital pin with PWM. SPI data to the part (MOSI).', tr: 'PWM’li dijital pin. SPI’da parçaya giden veri (MOSI).' },
    '12': { en: 'Digital pin. SPI data from the part (MISO).', tr: 'Dijital pin. SPI’da parçadan gelen veri (MISO).' },
    'VIN': { en: 'Input for a supply of 7 to 12 V, when the board does not run from USB.', tr: 'Kart USB’den beslenmiyorsa 7–12 V’luk kaynağın girişi.' },
    'GND.2': { en: 'Ground, next to VIN.', tr: 'Toprak, VIN’in yanında.' },
    'RESET.2': { en: 'The same reset line as on the other side.', tr: 'Diğer taraftaki sıfırlama hattının aynısı.' },
    '5V': { en: 'Output with 5 V for your circuit.', tr: 'Devren için 5 V çıkışı.' },
    'A7': { en: 'Only for `analogRead`. Has no digital part.', tr: 'Yalnızca `analogRead` için. Dijital kısmı yoktur.' },
    'A6': { en: 'Only for `analogRead`. Has no digital part.', tr: 'Yalnızca `analogRead` için. Dijital kısmı yoktur.' },
    'A5': { en: 'Measuring pin. Also SCL, the clock line of I²C (a bus with two wires, data and clock).', tr: 'Ölçüm pini. Aynı zamanda SCL: I²C’nin saat hattı (I²C: iki kablolu bağlantı, veri ve saat).' },
    'A4': { en: 'Measuring pin. Also SDA, the data line of I²C.', tr: 'Ölçüm pini. Aynı zamanda SDA: I²C’nin veri hattı.' },
    'A3': { en: 'Measuring pin, also works as a digital pin.', tr: 'Ölçüm pini, dijital pin olarak da çalışır.' },
    'A2': { en: 'Measuring pin, also works as a digital pin.', tr: 'Ölçüm pini, dijital pin olarak da çalışır.' },
    'A1': { en: 'Measuring pin, also works as a digital pin.', tr: 'Ölçüm pini, dijital pin olarak da çalışır.' },
    'A0': { en: 'Measures a voltage from 0 to 5 V, also works as a digital pin.', tr: '0 ile 5 V arasındaki gerilimi ölçer, dijital pin olarak da çalışır.' },
    'AREF': { en: 'Reference voltage for `analogRead`. Leave it empty.', tr: '`analogRead` için referans gerilimi. Boş bırak.' },
    '3V3': { en: 'Output with 3.3 V, made by the USB chip. Only for small parts: at most about 50 milliamps (mA), on some copies less.', tr: '3,3 V çıkışı. Bu gerilimi USB çipi üretir. Yalnızca küçük parçalar için: en fazla 50 miliamper (mA) civarı, bazı kopyalarda daha az.' },
    '13': { en: 'Printed D13. Digital pin with the small light marked L on the board. Clock line of SPI (SCK).', tr: 'Kartta D13 yazar. L işaretli küçük ışığın bağlı olduğu dijital pin. SPI’ın saat hattı (SCK).' }
  },
  facts: [
    { k: { en: 'Voltage of the pins', tr: 'Pinlerin gerilimi' }, v: { en: '5 V', tr: '5 V' } },
    { k: { en: 'Current per pin', tr: 'Pin başına akım' }, v: { en: 'plan with 20 mA; 40 mA is the limit where damage starts', tr: 'hesabını 20 mA’e göre yap; 40 mA hasarın başladığı sınırdır' } },
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: 'USB (5 V) or 7 to 12 V at VIN', tr: 'USB (5 V) ya da VIN’den 7–12 V' } },
    { k: { en: 'Pins', tr: 'Pinler' }, v: { en: '14 digital (PWM on 3, 5, 6, 9, 10, 11) and 8 analog', tr: '14 dijital (PWM: 3, 5, 6, 9, 10, 11) ve 8 analog' } },
    { k: { en: 'Distance between the two rows', tr: 'İki sıra arasındaki uzaklık' }, v: { en: '15.24 mm, 6 hole steps', tr: '15,24 mm, 6 delik adımı' } }
  ],
  connect: {
    en: 'Press the Nano across the middle gap of the breadboard, one row of pins in row c, the other in row g. Then every pin still has free holes in its column: a and b on one side, h, i and j on the other. Take 5 V and GND from the board to the rails, as with the Uno. In the Arduino IDE (the program you write sketches in) choose “Arduino Nano”.',
    tr: 'Nano’yu breadboard’un orta boşluğunun üzerine bastır; bir pin sırası c’ye, diğeri g’ye gelsin. Böylece her pinin sütununda boş delik kalır: bir tarafta a ve b, diğer tarafta h, i ve j. 5 V’u ve GND’yi Uno’daki gibi raylara taşı. Arduino IDE’de (kod yazdığın program) kart olarak “Arduino Nano” seç.'
  },
  mistakes: [
    {
      en: 'The upload ends with “not in sync”. Many Nano copies carry an older bootloader, the short program that receives the sketch at a slower speed. Choose Tools > Processor > “ATmega328P (Old Bootloader)” and upload again.',
      tr: 'Yükleme “not in sync” hatasıyla bitiyor. Birçok Nano kopyasında eski bootloader vardır; yani kodu alan küçük program daha yavaş konuşur. Araçlar > İşlemci menüsünden “ATmega328P (Old Bootloader)” seçip yeniden yükle.'
    },
    {
      en: 'The computer shows no port. Most copies use a CH340 chip for USB; install its driver, and make sure that the cable has data wires and does not only charge.',
      tr: 'Bilgisayarda port görünmüyor. Kopyaların çoğunda USB için CH340 çipi vardır; sürücüsünü kur ve kablonun yalnızca şarj kablosu olmadığından emin ol.'
    },
    {
      en: 'A button on A6 or A7 never reacts. These two pins cannot be read with `digitalRead`. Move the button to D2 to D12, or to A0 to A5.',
      tr: 'A6 ya da A7’ye bağlanan buton hiç tepki vermiyor. Bu iki pin `digitalRead` ile okunamaz. Butonu D2–D12 ya da A0–A5 pinlerinden birine taşı.'
    },
    {
      en: 'Both rows of pins sit in the same half of the breadboard. Then pins that face each other are joined and 5V can meet a signal pin. The Nano always has to stand across the gap.',
      tr: 'İki pin sırası da breadboard’un aynı yarısına takılmış. O zaman karşılıklı pinler birbirine bağlanır, 5V bir sinyal pinine değebilir. Nano her zaman orta boşluğun üzerinde durmalı.'
    }
  ],
  demo: null
};
