import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'oled',
  what: {
    en: 'A tiny screen of 0.96 inch with 128 × 64 dots. OLED means organic light-emitting diode: every dot makes its own light, so there is no lamp behind the glass.',
    tr: '128 × 64 noktalı, 0,96 inçlik minik bir ekran. OLED, organik ışık yayan diyot demektir: her nokta kendi ışığını üretir, camın arkasında ayrıca bir lamba yoktur.'
  },
  how: [
    {
      en: 'Each dot is a thin film of organic material between two electrodes. Current through the film makes it glow, and a dot without current stays black. That is why the picture has strong contrast, and why a dark picture needs less current than a bright one.',
      tr: 'Her nokta, iki elektrot arasında duran ince bir organik katmandır. İçinden akım geçince parlar, akım geçmeyen nokta siyah kalır. Bu yüzden kontrast çok yüksektir ve karanlık bir görüntü aydınlık olandan daha az akım çeker.'
    },
    {
      en: 'Under the glass sits a controller chip, the SSD1306. It has a memory of 1024 bytes with one bit for every dot (128 × 64 = 8192 bits). It switches on one row after the other, more than 60 times per second, so that the eye sees a steady picture. It also makes the 7 to 8 volts (V) that the dots need from the 3.3 V supply.',
      tr: 'Camın altında SSD1306 adlı bir denetleyici çip vardır. Belleği 1024 bayttır, her noktaya bir bit düşer (128 × 64 = 8192 bit). Satırları sırayla yakar ve bunu saniyede 60 defadan fazla yapar; göz durgun bir görüntü görür. Noktaların istediği 7–8 voltu (V) da 3,3 V’luk beslemeden kendisi üretir.'
    },
    {
      en: 'The picture travels over I²C, a bus with two wires: SDA carries the data, SCL the clock. Your sketch first draws into a copy of the picture inside the Uno. `display.display()` then sends all 1024 bytes, which takes about 25 to 30 milliseconds (ms). Before this line nothing changes on the screen.',
      tr: 'Görüntü, iki kablolu bir veri yolu olan I²C üzerinden gider: SDA veriyi, SCL saat sinyalini taşır. Programın önce Uno’nun içindeki bir kopyaya çizer. `display.display()` sonra 1024 baytın hepsini gönderir; bu 25–30 milisaniye (ms) sürer. Bu satırdan önce ekranda hiçbir şey değişmez.'
    }
  ],
  pins: {
    'GND': { en: 'Ground, the 0 V point. Some boards have VCC first and GND second, so read the print before you connect.', tr: 'Toprak, yani 0 V noktası. Bazı kartlarda önce VCC, sonra GND gelir; bağlamadan önce yazıyı oku.' },
    'VCC': { en: 'Supply, 3.3 to 5 V. A regulator on the board makes the 3.3 V for the chip.', tr: 'Besleme, 3,3–5 V. Çipin istediği 3,3 V’u karttaki regülatör üretir.' },
    'SCL': { en: 'Clock line of I²C. On the Uno: A5, or the pin marked SCL, which is the same one.', tr: 'I²C’nin saat hattı. Uno’da A5’e ya da SCL yazan pine gider; ikisi aynı pindir.' },
    'SDA': { en: 'Data line of I²C. On the Uno: A4, or the pin marked SDA.', tr: 'I²C’nin veri hattı. Uno’da A4’e ya da SDA yazan pine gider.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, about 10 to 20 milliamps (mA), depending on the number of lit dots', tr: '3,3–5 V; yanan nokta sayısına göre yaklaşık 10–20 miliamper (mA)' } },
    { k: { en: 'I²C address', tr: 'I²C adresi' }, v: { en: '0x3C, on some boards 0x3D', tr: '0x3C, bazı kartlarda 0x3D' } },
    { k: { en: 'Dots', tr: 'Nokta sayısı' }, v: { en: '128 × 64, one colour (white, blue, or with a yellow strip)', tr: '128 × 64, tek renk (beyaz, mavi ya da üstte sarı şeritli)' } },
    { k: { en: 'Memory in the Uno', tr: 'Uno’da kapladığı yer' }, v: { en: '1024 of the 2048 bytes', tr: '2048 baytın 1024’ü' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND, SDA to A4 and SCL to A5. The two signal wires cannot go to other pins, because the I²C part of the Uno is wired to these two. Other I²C parts share the same two wires as long as each one has its own address.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, SDA’yı A4’e, SCL’yi A5’e bağla. Bu iki sinyal kablosu başka pine gidemez, çünkü Uno’nun I²C birimi bu iki pine bağlıdır. Başka I²C parçaları da aynı iki kabloyu paylaşabilir; yeter ki her birinin adresi farklı olsun.'
  },
  mistakes: [
    {
      en: 'The screen stays black although the sketch runs. The address in `begin()` is wrong. Try 0x3C first, then 0x3D. The board may print 0x78: that is the same address 0x3C, written one bit further to the left.',
      tr: 'Program çalışıyor ama ekran siyah. `begin()` içindeki adres yanlıştır. Önce 0x3C’yi, sonra 0x3D’yi dene. Kartın arkasında 0x78 yazabilir: bu, 0x3C adresinin bir bit sola kaydırılmış yazılışıdır.'
    },
    {
      en: 'You draw something and see nothing. `display.display()` is missing after the drawing, or the text colour was never set with `setTextColor`.',
      tr: 'Çizim yapıyorsun ama hiçbir şey görünmüyor. Çizimden sonra `display.display()` eksiktir ya da yazı rengi `setTextColor` ile hiç ayarlanmamıştır.'
    },
    {
      en: 'The sketch compiles, but the Uno restarts or behaves strangely. The picture takes half of its working memory. Keep texts in the program memory with `F("text")` and avoid large arrays.',
      tr: 'Program derleniyor ama Uno yeniden başlıyor ya da garip davranıyor. Görüntü, çalışma belleğinin yarısını kaplar. Yazıları `F("metin")` ile program belleğinde tut ve büyük dizilerden kaçın.'
    },
    {
      en: 'After months an old picture shines through. Dots that are always on age faster. Move the content now and then, or switch the screen off with `ssd1306_command(SSD1306_DISPLAYOFF)`.',
      tr: 'Aylar sonra eski görüntünün izi kalıyor. Sürekli yanan noktalar daha çabuk yaşlanır. İçeriğin yerini ara sıra değiştir ya da ekranı `ssd1306_command(SSD1306_DISPLAYOFF)` ile kapat.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'oled1', type: 'oled', at: 'bb:d9' },
      { id: 'pot1', type: 'pot', at: 'bb:d20' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-og', a: 'bb:a9', b: 'bb:bn9', color: 'black' },
      { id: 'w-ov', a: 'bb:a10', b: 'bb:bp10', color: 'red' },
      { id: 'w-scl', a: 'uno:SCL', b: 'bb:b11', color: 'yellow' },
      { id: 'w-sda', a: 'uno:SDA', b: 'bb:b12', color: 'green' },
      { id: 'w-pg', a: 'bb:a20', b: 'bb:bn20', color: 'black' },
      { id: 'w-pv', a: 'bb:a22', b: 'bb:bp22', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:b21', color: 'blue' }
    ]),
    code: `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int POT_PIN = A0;
const int OLED_ADDRESS = 0x3C;

Adafruit_SSD1306 display(128, 64, &Wire, -1);

void setup() {
  display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDRESS);
}

void loop() {
  int radius = map(analogRead(POT_PIN), 0, 1023, 2, 31);
  display.clearDisplay();
  display.fillCircle(96, 32, radius, SSD1306_WHITE);
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(2);
  display.setCursor(4, 24);
  display.print(radius);
  display.display();        // only now the screen changes
  delay(50);
}
`,
    try: { en: 'Turn the knob: the circle on the screen grows and shrinks, and the number beside it is its radius in dots.', tr: 'Düğmeyi çevir: ekrandaki daire büyüyüp küçülür, yanındaki sayı da dairenin nokta cinsinden yarıçapıdır.' },
    check: (sim, mem) => {
      const s = sim.state('oled1');
      if (!s.on) return false;
      let lit = 0;
      for (const byte of s.fb) for (let b = byte; b; b &= b - 1) lit++;
      const pos = sim.state('pot1').pos;
      if (pos < 0.1 && lit > 5 && lit < 400) mem.small = true;
      if (pos > 0.9 && lit > 2000) mem.big = true;
      return !!(mem.small && mem.big);
    },
    script: { ms: 3000, actions: [{ at: 800, set: 'pot1', key: 'pos', value: 0.02 }, { at: 1800, set: 'pot1', key: 'pos', value: 0.98 }] }
  }
};
