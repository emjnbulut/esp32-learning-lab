export default {
  type: 'esp32',
  what: {
    en: 'The ESP32 DevKit is a small computer board with Wi-Fi and Bluetooth (two kinds of radio link). It runs your sketch, reads sensors, switches parts and can send everything over the network.',
    tr: 'ESP32 DevKit, Wi-Fi ve Bluetooth (iki çeşit kablosuz bağlantı) içeren küçük bir bilgisayar kartıdır. Programını çalıştırır, sensörleri okur, parçaları açıp kapatır ve hepsini ağ üzerinden gönderebilir.'
  },
  how: [
    {
      en: 'Under the metal cover sits a chip with two processor cores that run at up to 240 million clock cycles per second (240 MHz, megahertz). It has 520 kilobytes (KB) of RAM (working memory). The sketch lies in a separate flash chip, usually 4 megabytes (MB), which keeps its content without power.',
      tr: 'Metal kapağın altında iki işlemci çekirdekli bir çip vardır; saniyede 240 milyon saat adımına kadar çıkar (240 MHz, megahertz). 520 kilobayt (KB) RAM’i (çalışma belleği) bulunur. Program ayrı bir flash çipte durur; genelde 4 megabayttır (MB) ve elektrik kesilince silinmez.'
    },
    {
      en: 'The chip works with 3.3 volts (V). A regulator on the board makes them from the 5 V of the USB connection (the cable to the computer). An output pin therefore gives 3.3 V for `HIGH`, and an input pin stands 3.3 V, not 5 V.',
      tr: 'Çip 3,3 voltla (V) çalışır. Karttaki regülatör bu gerilimi USB’nin (bilgisayara giden kablo) 5 V’undan üretir. Bu yüzden çıkış pini `HIGH` olunca 3,3 V verir; giriş pini de 5 V’a değil, 3,3 V’a dayanır.'
    },
    {
      en: 'For measuring there are two converters that turn a voltage into a number from 0 to 4095. The second one is shared with the Wi-Fi radio: while Wi-Fi is on, `analogRead` works only on the pins 32 to 39. Close to 0 V and close to 3.3 V the numbers are inaccurate.',
      tr: 'Ölçüm için gerilimi 0 ile 4095 arasında bir sayıya çeviren iki dönüştürücü vardır. İkincisini Wi-Fi da kullanır: Wi-Fi açıkken `analogRead` yalnızca 32–39 numaralı pinlerde çalışır. 0 V’a ve 3,3 V’a çok yakın gerilimlerde sayılar doğru çıkmaz.'
    },
    {
      en: 'The antenna is the zigzag copper track at the end of the module. When the radio sends, the chip draws up to about 240 milliamps (mA) for a few milliseconds (ms); without radio it needs 30 to 70 mA.',
      tr: 'Anten, modülün ucundaki zikzak bakır yoldur. Radyo yayın yaparken çip birkaç milisaniye (ms) boyunca yaklaşık 240 miliampere (mA) kadar akım çeker; radyo kapalıyken 30–70 mA yeter.'
    }
  ],
  pins: {
    'EN': { en: 'Enable. Joined to GND (ground, 0 V) for a moment, it restarts the board, like the EN button.', tr: 'Etkinleştirme pini. Bir an GND’ye (toprak, 0 V) değerse kart yeniden başlar; EN düğmesi de aynı işi yapar.' },
    'VP': { en: 'Pin 36. Input only, without pull-up resistor. Measures 0 to 3.3 V, also with Wi-Fi on.', tr: '36 numaralı pin. Yalnızca giriştir, içinde pull-up direnci yoktur. Wi-Fi açıkken de 0–3,3 V ölçer.' },
    'VN': { en: 'Pin 39. Input only, without pull-up resistor. Measures 0 to 3.3 V.', tr: '39 numaralı pin. Yalnızca giriştir, içinde pull-up direnci yoktur. 0–3,3 V ölçer.' },
    'D34': { en: 'Input only, without pull-up resistor. Good for analog sensors.', tr: 'Yalnızca giriş, içinde pull-up direnci yok. Analog sensörler için uygundur.' },
    'D35': { en: 'Input only, without pull-up resistor. Good for analog sensors.', tr: 'Yalnızca giriş, içinde pull-up direnci yok. Analog sensörler için uygundur.' },
    'D32': { en: 'Input and output. Measures also with Wi-Fi on.', tr: 'Giriş ve çıkış. Wi-Fi açıkken de ölçüm yapar.' },
    'D33': { en: 'Input and output. Measures also with Wi-Fi on.', tr: 'Giriş ve çıkış. Wi-Fi açıkken de ölçüm yapar.' },
    'D25': { en: 'Input and output. Can give out a real voltage between 0 and 3.3 V (`dacWrite`).', tr: 'Giriş ve çıkış. 0 ile 3,3 V arasında gerçek bir ara gerilim verebilir (`dacWrite`).' },
    'D26': { en: 'Input and output, with `dacWrite` like D25.', tr: 'Giriş ve çıkış, D25 gibi `dacWrite` ile de çalışır.' },
    'D27': { en: 'Input and output, no special duty.', tr: 'Giriş ve çıkış, özel bir görevi yok.' },
    'D14': { en: 'Input and output. Gives short pulses while the board starts.', tr: 'Giriş ve çıkış. Kart açılırken kısa darbeler verir.' },
    'D12': { en: 'Input and output, but it must not be HIGH while the board starts: otherwise the flash chip gets the wrong voltage and nothing runs.', tr: 'Giriş ve çıkış. Kart açılırken HIGH olmamalı: yoksa flash çip yanlış gerilim alır ve kart çalışmaz.' },
    'D13': { en: 'Input and output, no special duty.', tr: 'Giriş ve çıkış, özel bir görevi yok.' },
    'GND.L': { en: 'Ground, the 0 V point. Both GND pins are joined.', tr: 'Toprak, yani 0 V noktası. İki GND pini birbirine bağlıdır.' },
    'VIN': { en: 'With USB plugged in it gives almost 5 V for parts like servos. Without USB it is the input for a 5 V supply.', tr: 'USB takılıyken servo gibi parçalar için yaklaşık 5 V verir. USB yokken 5 V’luk kaynağın girişidir.' },
    'D23': { en: 'Input and output. SPI data to the part (MOSI); SPI is a fast bus for displays and card readers.', tr: 'Giriş ve çıkış. SPI’da parçaya giden veri (MOSI). SPI, ekranlar ve kart okuyucular için hızlı bir bağlantıdır.' },
    'D22': { en: 'Input and output. SCL, the clock line of I²C (a bus with two wires, data and clock).', tr: 'Giriş ve çıkış. SCL: I²C’nin saat hattı (I²C: iki kablolu bağlantı, veri ve saat).' },
    'TX0': { en: 'Pin 1. Sends data to the USB chip; leave it free.', tr: '1 numaralı pin. USB çipine veri gönderir; boş bırak.' },
    'RX0': { en: 'Pin 3. Receives data from the USB chip; leave it free.', tr: '3 numaralı pin. USB çipinden veri alır; boş bırak.' },
    'D21': { en: 'Input and output. SDA, the data line of I²C.', tr: 'Giriş ve çıkış. SDA: I²C’nin veri hattı.' },
    'D19': { en: 'Input and output. SPI data from the part (MISO).', tr: 'Giriş ve çıkış. SPI’da parçadan gelen veri (MISO).' },
    'D18': { en: 'Input and output. SPI clock (SCK).', tr: 'Giriş ve çıkış. SPI’ın saat hattı (SCK).' },
    'D5': { en: 'Input and output. SPI select line. Is HIGH for a moment while the board starts.', tr: 'Giriş ve çıkış. SPI’ın seçme hattı. Kart açılırken kısa süre HIGH olur.' },
    'TX2': { en: 'Pin 17. Input and output, or the second serial connection (sends).', tr: '17 numaralı pin. Giriş ve çıkış ya da ikinci seri bağlantının gönderen ucu.' },
    'RX2': { en: 'Pin 16. Input and output, or the second serial connection (receives).', tr: '16 numaralı pin. Giriş ve çıkış ya da ikinci seri bağlantının alan ucu.' },
    'D4': { en: 'Input and output, no special duty.', tr: 'Giriş ve çıkış, özel bir görevi yok.' },
    'D2': { en: 'Input and output. The small blue light on many boards is wired to it.', tr: 'Giriş ve çıkış. Birçok kartta küçük mavi ışık buna bağlıdır.' },
    'D15': { en: 'Input and output. Is HIGH for a moment while the board starts.', tr: 'Giriş ve çıkış. Kart açılırken kısa süre HIGH olur.' },
    'GND.R': { en: 'Ground, next to 3V3.', tr: 'Toprak, 3V3’ün yanında.' },
    '3V3': { en: 'Output with 3.3 V from the regulator, for sensors and displays.', tr: 'Regülatörden gelen 3,3 V çıkışı; sensörler ve ekranlar için.' }
  },
  facts: [
    { k: { en: 'Voltage of the pins', tr: 'Pinlerin gerilimi' }, v: { en: '3.3 V; 5 V on a pin can destroy the chip', tr: '3,3 V; pine gelen 5 V çipi bozabilir' } },
    { k: { en: 'Current per pin', tr: 'Pin başına akım' }, v: { en: 'plan with about 12 mA, never above 40 mA', tr: 'hesabını yaklaşık 12 mA’e göre yap, 40 mA’i hiç geçme' } },
    { k: { en: 'Radio', tr: 'Kablosuz' }, v: { en: 'Wi-Fi at 2.4 GHz (gigahertz) only, Bluetooth Classic and Low Energy', tr: 'yalnızca 2,4 GHz (gigahertz) Wi-Fi, klasik Bluetooth ve Bluetooth Low Energy' } },
    { k: { en: 'Range of `analogRead`', tr: '`analogRead` aralığı' }, v: { en: '0 to 4095 for 0 to about 3.3 V', tr: '0 ile yaklaşık 3,3 V için 0–4095' } },
    { k: { en: 'Memory', tr: 'Bellek' }, v: { en: '520 KB RAM, usually 4 MB flash', tr: '520 KB RAM, genelde 4 MB flash' } }
  ],
  connect: {
    en: 'The board is so wide that it covers nearly all holes of a breadboard. Lay it beside the breadboard and use wires with a socket at one end. Take 3V3 and GND to the rails. Pins without a second duty are the best choice for your parts: 13, 25, 26, 27, 32 and 33. A sensor that answers with 5 V, such as the HC-SR04, needs two resistors as a voltage divider in front of the pin.',
    tr: 'Kart o kadar geniştir ki breadboard’un neredeyse bütün deliklerini kapatır. Onu breadboard’un yanına koy ve bir ucu dişi kablolar kullan. 3V3’ü ve GND’yi raylara bağla. Parçaların için en uygun pinler ek görevi olmayanlardır: 13, 25, 26, 27, 32 ve 33. HC-SR04 gibi 5 V ile yanıt veren bir sensörün önüne gerilim bölücü olarak iki direnç koy.'
  },
  mistakes: [
    {
      en: 'The upload stops at “Connecting…”. Hold the BOOT button until writing starts, then let go. If no port appears at all, the cable only charges or the driver of the USB chip (CP2102 or CH340) is missing.',
      tr: 'Yükleme “Connecting…” yazısında kalıyor. BOOT düğmesini basılı tut, yazma başlayınca bırak. Hiç port görünmüyorsa kablo yalnızca şarj ediyordur ya da USB çipinin (CP2102 veya CH340) sürücüsü eksiktir.'
    },
    {
      en: 'The board restarts again and again and prints “Brownout detector was triggered”. The voltage drops when Wi-Fi starts or a motor pulls current. Use a short, good USB cable and give motors their own supply.',
      tr: 'Kart durmadan yeniden başlıyor ve “Brownout detector was triggered” yazıyor. Wi-Fi açılınca ya da motor akım çekince gerilim düşüyordur. Kısa ve iyi bir USB kablosu kullan, motorlara ayrı kaynak ver.'
    },
    {
      en: 'A light on pin 34, 35, VP or VN stays dark. These pins have no output driver. Move it to pin 25, 26 or 27.',
      tr: '34, 35, VP ya da VN pinine bağlanan ışık yanmıyor. Bu pinler çıkış veremez. Kabloyu 25, 26 ya da 27’ye taşı.'
    },
    {
      en: 'With a part on D12 the board no longer starts. That pin is read at the moment of power-up and has to be LOW. Take another pin for this part.',
      tr: 'D12’ye parça bağlayınca kart açılmıyor. Bu pin güç geldiği anda okunur ve LOW olmalıdır. O parça için başka bir pin seç.'
    }
  ],
  demo: null
};
