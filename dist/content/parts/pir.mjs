import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'pir',
  what: {
    en: 'A motion sensor for people and animals. Its output goes HIGH when something warm moves in front of the white dome. PIR stands for passive infrared: the sensor sends nothing out, it only receives heat radiation.',
    tr: 'İnsan ve hayvanlar için hareket sensörü. Beyaz kubbenin önünde sıcak bir şey hareket edince çıkışı HIGH olur. PIR, pasif kızılötesi demektir: sensör dışarı hiçbir şey göndermez, yalnızca ısı ışınımını algılar.'
  },
  how: [
    {
      en: 'Every warm body sends out infrared light, which the eye cannot see. For skin it is strongest at a wavelength of about 10 micrometres. Under the dome sits a crystal that produces a small voltage when its own temperature changes. It has two halves that are wired against each other.',
      tr: 'Her sıcak cisim, gözün göremediği kızılötesi ışık yayar. İnsan teninde bu ışık en çok 10 mikrometre civarındaki dalga boyunda çıkar. Kubbenin altında, sıcaklığı değişince küçük bir gerilim üreten bir kristal vardır. Bu kristalin birbirine ters bağlı iki yarısı bulunur.'
    },
    {
      en: 'If the whole room gets warmer, both halves change by the same amount and the two voltages cancel out. If a person walks past, the warm image reaches one half first and the other half a moment later. That gives a swing up and then a swing down, and this pattern is what the board looks for.',
      tr: 'Bütün oda ısınırsa iki yarı da aynı kadar değişir ve gerilimler birbirini götürür. Önünden biri geçerse sıcak görüntü önce bir yarıya, biraz sonra ötekine düşer. Gerilim önce yükselir, sonra alçalır; kart işte bu izi arar.'
    },
    {
      en: 'The dome is made of many small lenses. Each one watches its own narrow zone, with gaps in between. Crossing the zones gives a strong signal; walking straight towards the sensor gives a weak one. A person who stands still disappears for the sensor.',
      tr: 'Kubbe birçok küçük mercekten oluşur. Her mercek kendi dar bölgesine bakar, bölgelerin arasında boşluklar vardır. Bölgeleri enine geçen biri güçlü, sensöre doğru dümdüz yürüyen biri zayıf sinyal verir. Kıpırdamadan duran kişiyi sensör görmez.'
    },
    {
      en: 'After a hit, OUT stays HIGH for a time you set with one of the two orange screws, about 3 seconds to 5 minutes. When it falls, the sensor is blind for about 2.5 seconds. The other screw sets the range.',
      tr: 'Hareket algılanınca OUT, iki turuncu vidadan biriyle ayarladığın süre kadar HIGH kalır: yaklaşık 3 saniye ile 5 dakika arası. Çıkış düştükten sonra sensör yaklaşık 2,5 saniye hiçbir şey görmez. Öteki vida menzili ayarlar.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 5 volts (V). The board accepts about 5 to 20 V and makes 3.3 V from it. Below 4.5 V it is unreliable.', tr: 'Besleme, 5 volt (V). Kart yaklaşık 5–20 V kabul eder ve bundan 3,3 V üretir. 4,5 V’un altında güvenilir çalışmaz.' },
    'OUT': { en: 'Output: 3.3 V while movement is reported, otherwise 0 V. The Uno reads 3.3 V as HIGH.', tr: 'Çıkış: hareket bildirirken 3,3 V, yoksa 0 V. Uno 3,3 V’u HIGH olarak okur.' },
    'GND': { en: 'Ground, the 0 V point. On some boards VCC and GND are swapped; the names are printed under the dome.', tr: 'Toprak, yani 0 V noktası. Bazı kartlarda VCC ile GND yer değiştirir; adlar kubbenin altında yazar.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '5 to 20 V, less than 0.1 milliamps (mA)', tr: '5–20 V, 0,1 miliamperden (mA) az' } },
    { k: { en: 'Range', tr: 'Menzil' }, v: { en: 'about 3 to 7 metres, adjustable', tr: 'yaklaşık 3–7 metre, ayarlanabilir' } },
    { k: { en: 'Angle', tr: 'Görüş açısı' }, v: { en: 'about 110 to 120°', tr: 'yaklaşık 110–120°' } },
    { k: { en: 'Time after power-on', tr: 'Açılıştan sonra bekleme' }, v: { en: 'about 1 minute until the signal is reliable', tr: 'sinyalin güvenilir olması için yaklaşık 1 dakika' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and OUT to any digital pin, for example 2. The pin is a plain input; no resistor is needed, because the board always drives OUT either to 3.3 V or to 0 V.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, OUT’u da herhangi bir dijital pine, örneğin 2’ye bağla. Pini normal giriş yapman yeterli; dirence gerek yok, çünkü kart OUT’u her zaman ya 3,3 V’a ya da 0 V’a çeker.'
  },
  mistakes: [
    {
      en: 'In the first minute it reports movement although nobody is there. The crystal is still adjusting to the room. Wait 60 seconds after power-on, or let the sketch ignore this time.',
      tr: 'İlk dakikada kimse yokken hareket bildiriyor. Kristal henüz odaya alışıyordur. Açtıktan sonra 60 saniye bekle ya da programında bu süreyi görmezden gel.'
    },
    {
      en: 'The light stays on for minutes. The time screw is turned up. Turn it fully to the left (counter-clockwise) for the shortest time.',
      tr: 'Işık dakikalarca yanık kalıyor. Süre vidası sonuna doğru açılmıştır. En kısa süre için sonuna kadar sola (saat yönünün tersine) çevir.'
    },
    {
      en: 'It triggers without a person. Moving warm air from a heater, sunlight on the dome or a pet are enough. Point it away from windows and radiators.',
      tr: 'Kimse geçmeden tetikleniyor. Isıtıcıdan gelen sıcak hava, kubbeye vuran güneş ya da evdeki kedi yeter. Sensörü pencere ve kaloriferden başka yöne çevir.'
    },
    {
      en: 'It sees nothing through a window. Glass blocks heat radiation of this wavelength, so the sensor has to be on the same side as the person.',
      tr: 'Camın arkasını görmüyor. Cam bu dalga boyundaki ısı ışınımını geçirmez; sensör kişiyle aynı tarafta olmalı.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'pir1', type: 'pir', at: 'bb:d9' },
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'white' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sv', a: 'bb:a9', b: 'bb:bp9', color: 'red' },
      { id: 'w-sg', a: 'bb:a11', b: 'bb:bn11', color: 'black' },
      { id: 'w-out', a: 'uno:2', b: 'bb:b10', color: 'green' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int PIR_PIN = 2;
const int LED_PIN = 9;
const unsigned long LIGHT_MS = 2000;   // light after the last movement

unsigned long lastMove = 0;
bool lightOn = false;

void setup() {
  pinMode(PIR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(PIR_PIN) == HIGH) {
    lastMove = millis();
    lightOn = true;
  }
  if (millis() - lastMove > LIGHT_MS) {
    lightOn = false;
  }
  digitalWrite(LED_PIN, lightOn ? HIGH : LOW);
}
`,
    try: { en: 'Switch the movement on and off again: the light comes on at once and goes out two seconds after the last movement.', tr: 'Hareketi aç, sonra kapat: ışık hemen yanar ve son hareketten iki saniye sonra söner.' },
    check: (sim, mem) => {
      const moving = sim.state('pir1').motion, on = sim.state('led1').b > 0.3;
      if (moving && on) mem.lit = true;
      if (mem.lit && !moving && on) mem.stays = true;
      if (mem.stays && !moving && !on) mem.out = true;
      return !!mem.out;
    },
    script: { ms: 4500, actions: [{ at: 700, set: 'pir1', key: 'motion', value: true }, { at: 1500, set: 'pir1', key: 'motion', value: false }] }
  }
};
