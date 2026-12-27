import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'irobst',
  what: {
    en: 'A sensor that reports whether something is close in front of it, from 2 to about 30 centimetres. It shines with invisible infrared light and looks for the reflection.',
    tr: 'Önünde 2 ile yaklaşık 30 santimetre arasında bir şey olup olmadığını bildiren sensör. Gözle görülmeyen kızılötesi ışık yayar ve yansımasını arar.'
  },
  how: [
    {
      en: 'At the front sit two round parts that look like LEDs (light-emitting diodes). The clear one is an LED that shines all the time, with infrared light beyond the red end of what the eye can see. The dark one is a photodiode: light that falls on it lets a small current flow. Its dark case blocks visible light.',
      tr: 'Ön tarafta LED’e (ışık yayan diyot) benzeyen iki yuvarlak parça durur. Şeffaf olanı sürekli yanan bir LED’dir; ışığı, gözün görebildiği kırmızının ötesinde, kızılötesidir. Koyu olanı fotodiyottur: üstüne ışık düşünce küçük bir akım geçirir. Koyu gövdesi görünür ışığı tutar.'
    },
    {
      en: 'An object in front throws part of the infrared light back, and the current in the photodiode grows. A comparator, the chip LM393, compares the resulting voltage with a limit. The small blue screw sets this limit, and with it the distance at which the sensor responds.',
      tr: 'Önündeki cisim kızılötesi ışığın bir kısmını geri yansıtır ve fotodiyottan geçen akım artar. Karşılaştırıcı görevi yapan LM393 çipi, oluşan gerilimi bir sınırla karşılaştırır. Sınırı küçük mavi vida belirler; böylece sensörün hangi uzaklıkta tepki vereceğini ayarlamış olursun.'
    },
    {
      en: 'OUT knows only two states: LOW when something is there, HIGH when the way is free. It is no distance meter. How far it sees depends on the colour: white paper reflects a lot, matt black almost nothing. Line followers use exactly this difference.',
      tr: 'OUT yalnızca iki durum bilir: önünde bir şey varsa LOW, yol boşsa HIGH. Uzaklık ölçmez. Ne kadar uzağı gördüğü renge bağlıdır: beyaz kâğıt çok yansıtır, mat siyah neredeyse hiç. Çizgi izleyen robotlar tam da bu farkı kullanır.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 3.3 to 5 volts (V).', tr: 'Besleme, 3,3–5 volt (V).' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'OUT': { en: 'Output: LOW while something is in front, otherwise HIGH. A small light on the board shows the same.', tr: 'Çıkış: önünde bir şey varken LOW, yoksa HIGH. Karttaki küçük ışık da aynı durumu gösterir.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, about 20 to 40 milliamps (mA)', tr: '3,3–5 V, yaklaşık 20–40 miliamper (mA)' } },
    { k: { en: 'Range', tr: 'Menzil' }, v: { en: 'about 2 to 30 cm, adjustable, for light surfaces', tr: 'açık renkli yüzeylerde yaklaşık 2–30 cm, ayarlanabilir' } },
    { k: { en: 'Angle', tr: 'Görüş açısı' }, v: { en: 'about 35°', tr: 'yaklaşık 35°' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and OUT to a digital pin. The board has its own pull-up resistor, so `INPUT` is enough. To adjust it, put an object at the distance you want and turn the screw until the small light on the board only comes on there.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, OUT’u bir dijital pine bağla. Kartta yukarı çeken direnç vardır, bu yüzden `INPUT` yeter. Ayarlamak için cismi istediğin uzaklığa koy ve karttaki küçük ışık tam orada yanana kadar vidayı çevir.'
  },
  mistakes: [
    {
      en: 'It reports an obstacle although nothing is there. Sunlight contains a lot of infrared light and dazzles the photodiode. Shade the sensor, or turn the screw to a shorter range.',
      tr: 'Önü boşken engel bildiriyor. Güneş ışığında bol kızılötesi vardır ve fotodiyodu köreltir. Sensörü gölgele ya da vidayla menzili kısalt.'
    },
    {
      en: 'It overlooks black objects. Matt black swallows the infrared light. Use an ultrasonic sensor for them, or stick a strip of white tape on the object.',
      tr: 'Siyah cisimleri görmüyor. Mat siyah kızılötesi ışığı yutar. Böyle cisimler için ultrasonik sensör kullan ya da cisme beyaz bir bant yapıştır.'
    },
    {
      en: 'The sketch does the opposite of what you want. OUT is LOW when something is there, so the question has to be `digitalRead(IR_PIN) == LOW`.',
      tr: 'Program istediğinin tersini yapıyor. Cisim varken OUT LOW olur; soru `digitalRead(IR_PIN) == LOW` olmalı.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('ir1', 'irobst', 9, 'below'),
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'red' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sv', a: 'ir1:VCC', b: 'bb:bp11', color: 'red' },
      { id: 'w-sg', a: 'ir1:GND', b: 'bb:bn10', color: 'black' },
      { id: 'w-out', a: 'uno:2', b: 'ir1:OUT', color: 'green' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int IR_PIN = 2;
const int LED_PIN = 9;

void setup() {
  pinMode(IR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  bool blocked = digitalRead(IR_PIN) == LOW;   // LOW = something there
  digitalWrite(LED_PIN, blocked ? HIGH : LOW);
  delay(20);
}
`,
    try: { en: 'Switch “something in front” on: the red light warns until the way is free again.', tr: '“Önünde bir şey var” anahtarını aç: yol yeniden boşalana kadar kırmızı ışık uyarır.' },
    check: (sim, mem) => {
      const { near } = sim.state('ir1'), on = sim.state('led1').b > 0.3;
      if (!near && !on && !mem.warned) mem.free = true;
      if (near && on && mem.free) mem.warned = true;
      if (mem.warned && !near && !on) mem.again = true;
      return !!mem.again;
    },
    script: { ms: 2600, actions: [{ at: 700, set: 'ir1', key: 'near', value: true }, { at: 1700, set: 'ir1', key: 'near', value: false }] }
  }
};
