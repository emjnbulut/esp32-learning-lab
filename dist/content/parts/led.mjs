import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'led',
  what: {
    en: 'An LED (light-emitting diode) turns electric current directly into light. Current passes in one direction only: in at the long leg, out at the short leg.',
    tr: 'LED (ışık yayan diyot) elektrik akımını doğrudan ışığa çevirir. Akım yalnızca tek yönde geçer: uzun bacaktan girer, kısa bacaktan çıkar.'
  },
  how: [
    {
      en: 'The light comes from a crystal smaller than half a millimetre (mm), made of two layers. One layer has electrons to spare, in the other electrons are missing at many places. When current flows, electrons cross the border and drop into the empty places. Each one gives off the energy it loses as a tiny portion of light.',
      tr: 'Işık, yarım milimetreden (mm) küçük, iki katmanlı bir kristalden çıkar. Katmanlardan birinde fazladan elektron vardır, diğerinde birçok yerde elektron eksiktir. Akım geçince elektronlar sınırı aşar ve boş yerlere düşer. Her elektron bu sırada kaybettiği enerjiyi küçük bir ışık parçacığı olarak verir.'
    },
    {
      en: 'How much energy that is depends on the material, and it decides two things at once: the colour and the voltage. Red, orange and yellow LEDs need about 2 volts (V), blue and white ones about 3 V.',
      tr: 'Bu enerjinin miktarı malzemeye bağlıdır ve iki şeyi birden belirler: rengi ve gerilimi. Kırmızı, turuncu ve sarı LED’ler yaklaşık 2 volt (V), mavi ve beyaz olanlar yaklaşık 3 V ister.'
    },
    {
      en: 'Below this voltage almost nothing flows. Above it the current climbs steeply: one or two tenths of a volt more can double it. An LED therefore cannot protect itself, and a resistor has to set the current. With 5 V, a red LED and 220 ohms (Ω) this gives (5 V − 2 V) / 220 Ω, about 14 milliamps (mA).',
      tr: 'Bu gerilimin altında neredeyse hiç akım geçmez. Üstüne çıkınca akım çok hızlı artar: voltun onda biri ya da ikisi kadar fazlası akımı iki katına çıkarabilir. Yani LED kendini koruyamaz, akımı bir direnç belirlemelidir. 5 V, kırmızı LED ve 220 ohm (Ω) ile hesap şöyle: (5 V − 2 V) / 220 Ω, yaklaşık 14 miliamper (mA).'
    },
    {
      en: 'To dim an LED, the board switches it on and off about 490 times per second and changes the share of the time it is on. This is called PWM (pulse width modulation). The eye cannot follow and sees an average brightness.',
      tr: 'LED’i kısmak için kart onu saniyede yaklaşık 490 kez açıp kapatır ve açık kaldığı sürenin payını değiştirir. Buna PWM (darbe genişlik modülasyonu) denir. Göz bu hıza yetişemez, ortalama bir parlaklık görür.'
    }
  ],
  pins: {
    'A': { en: 'Anode (+), the long leg. It goes towards the plus side: the pin or the resistor.', tr: 'Anot (+), uzun bacak. Artı tarafa, yani pine ya da dirence bağlanır.' },
    'C': { en: 'Cathode (−), the short leg. The flat edge of the rim is on this side. It goes towards GND (ground, 0 V).', tr: 'Katot (−), kısa bacak. Kenardaki düz taraf bu bacağın yanındadır. GND’ye (toprak, 0 V) bağlanır.' }
  },
  facts: [
    { k: { en: 'Voltage across the LED', tr: 'LED üzerindeki gerilim' }, v: { en: 'red, orange, yellow about 2 V; green 2 to 3 V; blue, white about 3 V', tr: 'kırmızı, turuncu, sarı yaklaşık 2 V; yeşil 2–3 V; mavi, beyaz yaklaşık 3 V' } },
    { k: { en: 'Current', tr: 'Akım' }, v: { en: '20 mA at most; 5 mA already gives a clear light', tr: 'en fazla 20 mA; 5 mA bile belirgin ışık verir' } },
    { k: { en: 'Resistor at 5 V', tr: '5 V’ta direnç' }, v: { en: '220 Ω up to 1000 Ω', tr: '220 Ω ile 1000 Ω arası' } },
    { k: { en: 'Highest reverse voltage', tr: 'En yüksek ters gerilim' }, v: { en: 'about 5 V', tr: 'yaklaşık 5 V' } }
  ],
  connect: {
    en: 'Pin → resistor → long leg, short leg → GND. The resistor may also sit on the other side of the LED: the same current flows through both, wherever they are in the loop. One pin of the Uno should give no more than 20 mA, so every LED gets its own pin and its own resistor. For dimming take a pin marked ~ (3, 5, 6, 9, 10 or 11).',
    tr: 'Pin → direnç → uzun bacak, kısa bacak → GND. Direnç LED’in öbür tarafında da durabilir: ikisinden de aynı akım geçer, sıraları önemli değildir. Uno’nun bir pini 20 mA’den fazla vermemeli; bu yüzden her LED’e ayrı pin ve ayrı direnç gerekir. Işığı kısmak istiyorsan ~ işaretli bir pin seç (3, 5, 6, 9, 10 veya 11).'
  },
  mistakes: [
    {
      en: 'The LED stays dark because it is turned around. Nothing is broken; pull it out and swap the legs.',
      tr: 'LED ters takılmış, hiç yanmıyor. Bozulmamıştır; çıkar ve bacaklarının yerini değiştir.'
    },
    {
      en: 'There is no resistor. The LED shines very brightly, gets warm and fades or dies after a while, and the pin has to deliver far more than 20 mA. Put 220 Ω in the path.',
      tr: 'Direnç yok. LED çok parlak yanar, ısınır, bir süre sonra soluklaşır ya da bozulur; pin de 20 mA’in çok üstünde akım vermek zorunda kalır. Araya 220 Ω koy.'
    },
    {
      en: 'Two LEDs of different colours share one resistor. The red one takes nearly all the current at 2 V, and the blue one stays dark because it needs 3 V. Give each LED its own resistor.',
      tr: 'Farklı renkte iki LED aynı direnci paylaşıyor. Kırmızı olan 2 V’ta akımın neredeyse tamamını çeker; 3 V isteyen mavi LED yanmaz. Her LED’e kendi direncini ver.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'btn1', type: 'button', at: 'bb:f4' },
      { id: 'r1', type: 'resistor', at: 'bb:b12', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d15', attrs: { color: 'red' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a4', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:a6', b: 'bb:bn6', color: 'black' },
      { id: 'w-pin', a: 'uno:9', b: 'bb:a12', color: 'yellow' },
      { id: 'w-led', a: 'bb:a16', b: 'bb:bn16', color: 'black' }
    ]),
    code: `const int BUTTON_PIN = 2;
const int LED_PIN = 9;    // a pin with ~ can dim
const int STEP_MS = 8;    // 255 steps take about 2 seconds

int level = 0;            // 0 = dark, 255 = full light

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed reads LOW
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    if (level < 255) level++;
  } else {
    if (level > 0) level--;
  }
  analogWrite(LED_PIN, level);
  delay(STEP_MS);
}
`,
    try: {
      en: 'Hold the button down: the LED takes about two seconds to reach full light, and as long to go dark when you let go.',
      tr: 'Butonu basılı tut: LED yaklaşık iki saniyede tam parlaklığa çıkar, bırakınca aynı sürede söner.'
    },
    check: (sim, mem) => {
      const b = sim.state('led1').b;
      if (b > 0.9) mem.bright = true;
      return !!mem.bright && b < 0.1;
    },
    script: { ms: 6500, actions: [{ at: 500, set: 'btn1', key: 'down', value: true }, { at: 3300, set: 'btn1', key: 'down', value: false }] }
  }
};
