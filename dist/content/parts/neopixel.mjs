import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'neopixel',
  what: {
    en: 'On this strip every LED (light-emitting diode) can show its own colour, and one single pin of the board controls them all. Each LED contains its own small chip, the WS2812B.',
    tr: 'Bu şeritte her LED (ışık yayan diyot) kendi rengini gösterebilir ve hepsini kartın tek bir pini yönetir. Her LED’in içinde küçük bir çip vardır: WS2812B.'
  },
  how: [
    {
      en: 'In every white square sit a red, a green and a blue LED and a chip that switches them on and off so quickly that you see only the average brightness. For each colour it knows 256 steps, together about 16.8 million mixtures.',
      tr: 'Her beyaz karenin içinde kırmızı, yeşil ve mavi birer LED ile onları çok hızlı açıp kapatan bir çip vardır; gözün yalnızca ortalama parlaklığı görür. Çip her renk için 256 basamak bilir, bu da toplam yaklaşık 16,8 milyon karışım eder.'
    },
    {
      en: 'The board sends 24 bits (zeros and ones) for each LED over the data wire: 8 for green, 8 for red, 8 for blue. The first chip keeps the first 24 bits and passes on the rest, the second keeps the next 24, and so on. That is why the order of the LEDs is their address.',
      tr: 'Kart, veri hattından her LED için 24 bit (sıfır ve bir) gönderir: 8’i yeşil, 8’i kırmızı, 8’i mavi için. İlk çip ilk 24 biti kendine ayırır, kalanını ileri verir; ikincisi sonraki 24 biti alır ve böyle sürer. Bu yüzden LED’in sırası, onun adresidir.'
    },
    {
      en: 'A zero and a one differ only in length: the wire is at 5 volts (V) for 0.4 microseconds (µs, millionths of a second) for a zero and for 0.8 µs for a one. If the wire then stays at 0 V for more than about 0.3 milliseconds (ms), all chips show their new colour at the same time. A library takes care of this timing.',
      tr: 'Sıfır ile bir arasındaki tek fark süredir: hat, sıfır için 0,4 mikrosaniye (µs, saniyenin milyonda biri), bir için 0,8 µs boyunca 5 volt (V) olur. Hat ardından yaklaşık 0,3 milisaniyeden (ms) uzun süre 0 V’ta kalınca bütün çipler yeni renklerini aynı anda gösterir. Bu zamanlamayı bir kütüphane üstlenir.'
    }
  ],
  pins: {
    'GND': { en: 'Ground (0 V). Has to be joined with GND of the board, even if the strip has its own supply.', tr: 'Toprak (0 V). Şeridin kendi beslemesi olsa bile kartın GND’sine bağlanmalı.' },
    'DIN': { en: 'Data in. Comes from the pin of the board. The arrows on the strip point away from this end.', tr: 'Veri girişi. Kartın pininden gelir. Şeritteki oklar bu uçtan uzağa doğru bakar.' },
    '5V': { en: 'Supply. From the 5V pin of the board only for a few LEDs.', tr: 'Besleme. Kartın 5V pininden yalnızca birkaç LED beslenir.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.5 to 5.3 V', tr: '3,5–5,3 V' } },
    { k: { en: 'Current per LED', tr: 'LED başına akım' }, v: { en: 'up to 60 milliamps (mA) in full white, about 20 mA for one colour', tr: 'tam beyazda 60 miliampere (mA) kadar, tek renkte yaklaşık 20 mA' } },
    { k: { en: 'Data', tr: 'Veri' }, v: { en: '800,000 bits per second, 24 per LED', tr: 'saniyede 800.000 bit, LED başına 24' } },
    { k: { en: 'Memory on the Uno', tr: 'Uno’da bellek' }, v: { en: '3 bytes per LED, of 2048 altogether', tr: 'LED başına 3 bayt, toplam 2048 bayttan' } }
  ],
  connect: {
    en: 'GND → GND, 5V → 5 V, pin 6 → DIN. With a short data wire, as on this page, that is enough. For a longer one put a resistor of 330 ohms (Ω) between pin and DIN: it softens the steep edges of the signal and protects the first chip. For the sketch, install the library Adafruit NeoPixel from the library manager. Count the current before you connect: eight LEDs in full white need 480 mA, almost everything a USB socket (the computer connection) gives. For more LEDs use a separate 5 V supply, with a capacitor of 1000 microfarads (µF) between plus and minus. On an ESP32 the pin gives 3.3 V; that is less than the chip officially asks for, but with a short wire it usually works.',
    tr: 'GND → GND, 5V → 5 V, 6 numaralı pin → DIN. Veri kablosu bu sayfadaki gibi kısaysa bu yeter. Kablo uzunsa pin ile DIN arasına 330 ohm’luk (Ω) bir direnç koy: sinyalin dik kenarlarını yumuşatır ve ilk çipi korur. Program için kütüphane yöneticisinden Adafruit NeoPixel kütüphanesini kur. Bağlamadan önce akımı hesapla: sekiz LED tam beyazda 480 mA çeker, bu da USB’nin (bilgisayar bağlantısı) verdiğinin neredeyse tamamıdır. Daha çok LED için ayrı bir 5 V kaynak kullan ve artı ile eksi arasına 1000 mikrofaradlık (µF) bir kondansatör koy. ESP32’nin pini 3,3 V verir; bu, çipin resmî olarak istediğinden azdır ama kablo kısaysa çoğunlukla çalışır.'
  },
  mistakes: [
    {
      en: 'Nothing lights up. The data wire sits at the end marked DO (data out). Follow the arrows: they lead away from the board.',
      tr: 'Hiçbir LED yanmıyor. Veri kablosu DO (veri çıkışı) yazan uca bağlanmıştır. Oklara bak: karttan uzağa doğru gitmeliler.'
    },
    {
      en: 'The colours flicker at random. GND of the strip and GND of the board are not joined, or the data wire is long. Join both GND and keep the wire below about 30 cm.',
      tr: 'Renkler rastgele titriyor. Şeridin GND’si kartın GND’sine bağlı değildir ya da veri kablosu uzundur. İki GND’yi birleştir, kabloyu yaklaşık 30 cm’nin altında tut.'
    },
    {
      en: 'Red and green are swapped. Some strips expect the colours in another order. Write `NEO_RGB` instead of `NEO_GRB`.',
      tr: 'Kırmızı ile yeşil yer değiştirmiş. Bazı şeritler renkleri başka sırayla bekler. `NEO_GRB` yerine `NEO_RGB` yaz.'
    },
    {
      en: 'The board restarts as soon as the strip gets bright. The supply cannot deliver the current. Lower `setBrightness` or feed the strip separately.',
      tr: 'Şerit parlayınca kart yeniden başlıyor. Besleme bu akımı veremiyordur. `setBrightness` değerini düşür ya da şeridi ayrı besle.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('np1', 'neopixel', 2, 'above', { attrs: { count: 8, shape: 'strip' } }),
      { id: 'btn1', type: 'button', at: 'bb:f14' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp6', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn5', color: 'black' },
      { id: 'w-np-gnd', a: 'np1:GND', b: 'bb:tn2', color: 'black' },
      { id: 'w-np-5v', a: 'np1:5V', b: 'bb:tp4', color: 'red' },
      { id: 'w-np-data', a: 'np1:DIN', b: 'bb:j3', color: 'green' },
      { id: 'w-data', a: 'uno:6', b: 'bb:f3', color: 'green' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a14', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:j16', b: 'bb:tn16', color: 'black' }
    ]),
    code: `#include <Adafruit_NeoPixel.h>
const int BUTTON_PIN = 2;
const int DATA_PIN = 6;
const int LEDS = 8;
const unsigned long COLOURS[] = {0xFF0000, 0x00FF00, 0x0000FF};

Adafruit_NeoPixel strip(LEDS, DATA_PIN, NEO_GRB + NEO_KHZ800);
int chosen = 0;

void wipe(unsigned long colour) {
  for (int i = 0; i < LEDS; i++) {
    strip.setPixelColor(i, colour);
    strip.show();              // sends the colours of all LEDs
    delay(60);
  }
}

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed reads LOW
  strip.begin();
  strip.setBrightness(40);     // of 255, about 25 mA in total
  wipe(COLOURS[chosen]);
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    chosen = (chosen + 1) % 3;
    wipe(COLOURS[chosen]);
  }
}
`,
    try: {
      en: 'Press the button: the next colour, red, green or blue, runs along the strip LED by LED.',
      tr: 'Butona bas: sıradaki renk (kırmızı, yeşil ya da mavi) şerit boyunca LED LED ilerler.'
    },
    check: (sim, mem) => {
      const { px } = sim.state('np1'), strongest = ([r, g, b]) => r + g + b < 5 ? '-' : r > g && r > b ? 'r' : g > b ? 'g' : 'b';
      const seen = px.map(strongest).join('');
      if (/^g+r+$/.test(seen)) mem.running = true;   // the new colour is on its way
      return !!mem.running && /^g{8}$/.test(seen);
    },
    script: { ms: 2600, actions: [{ at: 1000, set: 'btn1', key: 'down', value: true }, { at: 1200, set: 'btn1', key: 'down', value: false }] }
  }
};
