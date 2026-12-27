export default {
  type: 'uno',
  what: {
    en: 'The Arduino Uno R3 is a small computer board built around one chip. It stores your program, reads voltages on its pins and switches other pins on and off.',
    tr: 'Arduino Uno R3, tek bir çipin etrafına kurulmuş küçük bir bilgisayar kartıdır. Programını saklar, pinlerindeki gerilimi okur ve başka pinleri açıp kapatır.'
  },
  how: [
    {
      en: 'The chip is an ATmega328P, a microcontroller: processor, memory and pins in one housing. It runs at 16 million clock cycles per second (16 MHz, megahertz), and most of its instructions take one or two cycles. Your sketch sits in 32 kilobytes (KB) of flash memory, which keeps its content without power. Variables live in 2 KB of RAM (working memory) and are lost at every reset.',
      tr: 'Çipin adı ATmega328P. Bu bir mikrodenetleyicidir: işlemci, bellek ve pinler aynı kılıfın içindedir. Saniyede 16 milyon saat adımı atar (16 MHz, megahertz) ve komutlarının çoğu bir ya da iki adım sürer. Programın 32 kilobaytlık (KB) flash bellekte durur; bu bellek elektrik kesilince silinmez. Değişkenler 2 KB’lık RAM’de (çalışma belleği) tutulur ve her sıfırlamada kaybolur.'
    },
    {
      en: 'Behind every output pin sit two transistors. `HIGH` switches on the one that joins the pin to 5 volts (V), `LOW` the one that joins it to GND (ground, 0 V). As an input the pin is joined to neither and only measures: above about 3 V it reads `HIGH`, below about 1.5 V it reads `LOW`. In between the result is not defined.',
      tr: 'Her çıkış pininin arkasında iki transistör vardır. `HIGH`, pini 5 volta (V) bağlayan transistörü açar; `LOW` ise GND’ye (toprak, 0 V) bağlayanı. Giriş yapılan pin ikisine de bağlı değildir, yalnızca gerilime bakar: yaklaşık 3 V’un üstünü `HIGH`, 1,5 V’un altını `LOW` okur. İkisinin arasında sonuç belli değildir.'
    },
    {
      en: 'The pins A0 to A5 can also measure how high a voltage is. A converter inside the chip compares it with 5 V and returns a number from 0 to 1023, so one step is about 4.9 millivolts (mV). One `analogRead` takes about 0.1 milliseconds (ms).',
      tr: 'A0 ile A5 arasındaki pinler gerilimin ne kadar yüksek olduğunu da ölçebilir. Çipin içindeki dönüştürücü gerilimi 5 V ile karşılaştırır ve 0 ile 1023 arasında bir sayı verir; bir basamak yaklaşık 4,9 milivolttur (mV). Bir `analogRead` yaklaşık 0,1 milisaniye (ms) sürer.'
    },
    {
      en: 'A second, smaller chip looks after USB, the connection to the computer. When you upload, it resets the main chip. A short program called the bootloader then receives your sketch, writes it into the flash memory and starts it.',
      tr: 'USB’yi, yani bilgisayarla bağlantıyı, ikinci ve daha küçük bir çip yönetir. Program yüklerken bu çip ana çipi sıfırlar. Ardından “bootloader” denen kısa bir program devreye girer: gönderdiğin kodu alır, flash belleğe yazar ve çalıştırır.'
    }
  ],
  pins: {
    'SCL': { en: 'Clock line of I²C (a bus with two wires, data and clock, for sensors and displays). Joined to A5 on the board.', tr: 'I²C’nin saat hattı (I²C: sensörler ve ekranlar için iki kablolu bağlantı, veri ve saat). Kartın içinde A5’e bağlıdır.' },
    'SDA': { en: 'Data line of I²C. Joined to A4 on the board.', tr: 'I²C’nin veri hattı. Kartın içinde A4’e bağlıdır.' },
    'AREF': { en: 'Reference voltage for `analogRead`. Leave it empty: a voltage here can damage the chip unless the sketch calls `analogReference(EXTERNAL)` first.', tr: '`analogRead` için referans gerilimi. Boş bırak: kod önce `analogReference(EXTERNAL)` çağırmadıysa buraya verilen gerilim çipi bozabilir.' },
    'GND.1': { en: 'Ground, the 0 V point. All three GND pins of the board are joined.', tr: 'Toprak, yani 0 V noktası. Karttaki üç GND pini birbirine bağlıdır.' },
    '13': { en: 'Digital pin. The small LED (light-emitting diode) marked L on the board is wired to it. Clock line (SCK) of SPI, a fast bus for displays and card readers.', tr: 'Dijital pin. Karttaki L işaretli küçük LED (ışık yayan diyot) buna bağlıdır. Ekranlar ve kart okuyucular için hızlı bir bağlantı olan SPI’ın saat hattı (SCK).' },
    '12': { en: 'Digital pin. SPI data from the part to the Uno (MISO).', tr: 'Dijital pin. SPI’da parçadan Uno’ya gelen veri (MISO).' },
    '11': { en: 'Digital pin with PWM (pulse width modulation: fast switching that dims an LED or slows a motor). SPI data from the Uno to the part (MOSI).', tr: 'PWM’li dijital pin (PWM, darbe genişlik modülasyonu: LED’i kısan ya da motoru yavaşlatan hızlı açıp kapama). SPI’da Uno’dan parçaya giden veri (MOSI).' },
    '10': { en: 'Digital pin with PWM. Often the select line (SS) of an SPI part.', tr: 'PWM’li dijital pin. Çoğu zaman bir SPI parçasını seçen hattır (SS).' },
    '9': { en: 'Digital pin with PWM.', tr: 'PWM’li dijital pin.' },
    '8': { en: 'Digital pin without PWM.', tr: 'PWM’siz dijital pin.' },
    '7': { en: 'Digital pin without PWM.', tr: 'PWM’siz dijital pin.' },
    '6': { en: 'Digital pin with PWM.', tr: 'PWM’li dijital pin.' },
    '5': { en: 'Digital pin with PWM.', tr: 'PWM’li dijital pin.' },
    '4': { en: 'Digital pin without PWM.', tr: 'PWM’siz dijital pin.' },
    '3': { en: 'Digital pin with PWM. Can interrupt the sketch when its level changes (`attachInterrupt`).', tr: 'PWM’li dijital pin. Seviyesi değişince çalışan programı bölüp bir fonksiyon çağırabilir (kesme, `attachInterrupt`).' },
    '2': { en: 'Digital pin without PWM. Can interrupt the sketch when its level changes.', tr: 'PWM’siz dijital pin. Seviyesi değişince o da kesme üretebilir.' },
    '1': { en: 'TX: sends data to the USB chip. Leave it free.', tr: 'TX: USB çipine veri gönderir. Boş bırak.' },
    '0': { en: 'RX: receives data from the USB chip. Leave it free, otherwise the upload can fail.', tr: 'RX: USB çipinden veri alır. Boş bırak, yoksa program yüklenmeyebilir.' },
    'IOREF': { en: 'Tells plug-on boards which voltage the pins work with: 5 V.', tr: 'Üste takılan ek kartlara pinlerin hangi gerilimle çalıştığını bildirir: 5 V.' },
    'RESET': { en: 'Joined to GND for a moment, it restarts the sketch, like the button on the board.', tr: 'Bir an GND’ye değerse program baştan başlar. Karttaki düğme de aynı işi yapar.' },
    '3V3': { en: 'Output with 3.3 V for parts that do not stand 5 V. At most 50 milliamps (mA).', tr: '5 V’a dayanmayan parçalar için 3,3 V çıkışı. En fazla 50 miliamper (mA).' },
    '5V': { en: 'Output with 5 V for your circuit. It has no protection of its own against a wrong voltage from outside.', tr: 'Devren için 5 V çıkışı. Dışarıdan yanlış gerilim gelirse onu durduracak bir koruması yoktur.' },
    'GND.2': { en: 'Ground, next to 5V: handy for the − rail of the breadboard.', tr: 'Toprak. 5V’un hemen yanındadır, breadboard’un − rayı için kullanışlıdır.' },
    'GND.3': { en: 'Ground.', tr: 'Toprak.' },
    'VIN': { en: 'Input for a supply of 7 to 12 V, when the board does not run from USB. A regulator makes 5 V from it.', tr: 'Kart USB’den beslenmiyorsa 7–12 V’luk kaynağın girişi. Karttaki regülatör bundan 5 V üretir.' },
    'A0': { en: 'Measures a voltage from 0 to 5 V. Also works as a digital pin.', tr: '0 ile 5 V arasındaki gerilimi ölçer. Dijital pin olarak da çalışır.' },
    'A1': { en: 'Measuring pin like A0.', tr: 'A0 gibi ölçüm pini.' },
    'A2': { en: 'Measuring pin like A0.', tr: 'A0 gibi ölçüm pini.' },
    'A3': { en: 'Measuring pin like A0.', tr: 'A0 gibi ölçüm pini.' },
    'A4': { en: 'Measuring pin. Is the same pin as SDA: with an I²C part on the board it is taken.', tr: 'Ölçüm pini. SDA ile aynı pindir: devrede I²C parçası varsa bu pin doludur.' },
    'A5': { en: 'Measuring pin. Is the same pin as SCL: with an I²C part on the board it is taken.', tr: 'Ölçüm pini. SCL ile aynı pindir: devrede I²C parçası varsa bu pin doludur.' }
  },
  facts: [
    { k: { en: 'Voltage of the pins', tr: 'Pinlerin gerilimi' }, v: { en: '5 V', tr: '5 V' } },
    { k: { en: 'Current per pin', tr: 'Pin başına akım' }, v: { en: 'plan with 20 mA; 40 mA is the limit where damage starts; 200 mA for all pins together', tr: 'hesabını 20 mA’e göre yap; 40 mA hasarın başladığı sınırdır; bütün pinler toplam 200 mA' } },
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: 'USB (5 V, about 500 mA) or 7 to 12 V at the round socket or VIN', tr: 'USB (5 V, yaklaşık 500 mA) ya da yuvarlak soketten veya VIN’den 7–12 V' } },
    { k: { en: 'Memory', tr: 'Bellek' }, v: { en: '32 KB flash for the sketch, 2 KB RAM, 1 KB EEPROM (keeps values without power)', tr: 'program için 32 KB flash, 2 KB RAM, 1 KB EEPROM (değerleri elektriksiz saklar)' } },
    { k: { en: 'Pins', tr: 'Pinler' }, v: { en: '14 digital (6 of them with PWM: 3, 5, 6, 9, 10, 11) and 6 analog', tr: '14 dijital (6’sı PWM’li: 3, 5, 6, 9, 10, 11) ve 6 analog' } }
  ],
  connect: {
    en: 'Join 5V to the + rail and GND to the − rail of the breadboard; every part then takes its power from the rails. Signals go to pins 2 to 13 or A0 to A5. Keep 0 and 1 free, because USB uses them. Every part of a circuit needs a path back to GND, also one that has its own battery. Unplug USB while you change wires.',
    tr: '5V’u breadboard’un + rayına, GND’yi − rayına bağla; parçalar gücünü bu raylardan alır. Sinyal kabloları 2–13 ya da A0–A5 pinlerine gider. 0 ve 1’i boş bırak, çünkü onları USB kullanır. Devredeki her parçanın GND’ye dönen bir yolu olmalı, kendi pili olan parçaların da. Kabloları değiştirirken USB’yi çıkar.'
  },
  mistakes: [
    {
      en: 'A motor or a servo hangs directly on a pin. It hardly moves, the board restarts, and the pin can break: a small motor needs 200 mA and more. Feed it from its own supply and switch it with a transistor or a driver chip.',
      tr: 'Motor ya da servo doğrudan pinden besleniyor. Motor neredeyse hiç kımıldamaz, kart yeniden başlar, pin bozulabilir: küçük bir motor bile 200 mA ve fazlasını ister. Onu ayrı kaynaktan besle, transistörle ya da sürücü çipiyle aç kapat.'
    },
    {
      en: 'Something is wired to pin 0 or 1. The upload stops with “programmer is not responding” or the serial monitor shows garbage. Move that wire to pin 2 or higher.',
      tr: '0 ya da 1 numaralı pine bir şey bağlı. Yükleme “programmer is not responding” hatasıyla durur ya da seri monitörde anlamsız karakterler çıkar. O kabloyu 2 ya da daha büyük numaralı bir pine taşı.'
    },
    {
      en: 'The computer does not find the board. Many USB cables only charge and have no data wires. Try the cable of a printer or a phone that also transfers files. Some boards with a CH340 USB chip also need its driver.',
      tr: 'Bilgisayar kartı görmüyor. Birçok USB kablosu yalnızca şarj eder, içinde veri teli yoktur. Dosya aktarabildiğini bildiğin bir kablo dene. USB çipi CH340 olan kartlarda bu çipin sürücüsünü de kurmak gerekebilir.'
    },
    {
      en: '5V touches GND somewhere in the circuit. The power light goes out or the computer reports a USB fault, because a fuse on the board limits the current. Unplug, find the wire, wait a minute and plug in again.',
      tr: 'Devrenin bir yerinde 5V ile GND birbirine değiyor. Güç ışığı söner ya da bilgisayar USB hatası verir, çünkü karttaki sigorta akımı keser. USB’yi çıkar, o kabloyu bul, bir dakika bekleyip yeniden tak.'
    }
  ],
  demo: null
};
