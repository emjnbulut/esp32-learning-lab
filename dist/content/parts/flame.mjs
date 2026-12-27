import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'flame',
  what: {
    en: 'A sensor for the infrared light of a flame. It sees a candle or a lighter at a short distance. It is an experiment, not a fire alarm.',
    tr: 'Alevin kızılötesi ışığını gören bir sensör. Yakındaki bir mumu ya da çakmağı fark eder. Deney içindir, yangın alarmı değildir.'
  },
  how: [
    {
      en: 'The black part at the front looks like an LED (light-emitting diode) but works the other way round: it is a photodiode, or on some boards a phototransistor. Light that falls on it sets electrons free, and a small current flows. The black case lets only infrared light through, with wavelengths of about 760 to 1100 nanometres (nm).',
      tr: 'Öndeki siyah parça LED’e (ışık yayan diyot) benzer ama tersine çalışır: fotodiyottur, bazı kartlarda ise fototransistördür. Üstüne düşen ışık elektronları serbest bırakır ve küçük bir akım geçer. Siyah gövde yalnızca kızılötesi ışığı geçirir; dalga boyu yaklaşık 760–1100 nanometre (nm) arasıdır.'
    },
    {
      en: 'A flame gives off most of its energy as infrared light, much more than as visible light. The more of it arrives, the more current flows through a resistor on the board and the lower the voltage at AO: near 5 volts (V) in the dark, near 0 V in front of a flame.',
      tr: 'Alev, enerjisinin çoğunu görünür ışık olarak değil kızılötesi ışık olarak yayar. Sensöre ne kadar çok gelirse karttaki dirençten o kadar çok akım geçer ve AO’daki gerilim o kadar düşer: karanlıkta 5 volta (V), alevin önünde 0 V’a yakındır.'
    },
    {
      en: 'The chip LM393 compares this voltage with a limit that you set with the blue screw. If the light is stronger than the limit, DO goes LOW and the second small light on the board comes on.',
      tr: 'LM393 çipi bu gerilimi mavi vidayla ayarladığın sınırla karşılaştırır. Işık sınırdan güçlüyse DO LOW olur ve karttaki ikinci küçük ışık yanar.'
    },
    {
      en: 'The sensor cannot tell a flame from another strong source of infrared light. The sun, a halogen lamp or a remote control at close range trigger it too.',
      tr: 'Sensör, alevi başka bir güçlü kızılötesi kaynaktan ayıramaz. Güneş, halojen lamba ya da çok yakından tutulan bir kumanda da onu tetikler.'
    }
  ],
  pins: {
    'AO': { en: 'Analog output: the voltage falls when more infrared light arrives. On some boards it rises.', tr: 'Analog çıkış: kızılötesi ışık arttıkça gerilim düşer. Bazı kartlarda ise yükselir.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'VCC': { en: 'Supply, 3.3 to 5 V. Marked + on many boards.', tr: 'Besleme, 3,3–5 V. Birçok kartta + ile işaretlidir.' },
    'DO': { en: 'Digital output: LOW when a flame is seen. Some makers build it the other way round, so test yours with a lighter first.', tr: 'Dijital çıkış: alev görünce LOW. Bazı üreticiler tersini yapar; önce bir çakmakla kendi kartını dene.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, about 15 milliamps', tr: '3,3–5 V, yaklaşık 15 miliamper' } },
    { k: { en: 'Light it sees', tr: 'Gördüğü ışık' }, v: { en: 'infrared, about 760 to 1100 nm', tr: 'kızılötesi, yaklaşık 760–1100 nm' } },
    { k: { en: 'Angle', tr: 'Görüş açısı' }, v: { en: 'about 60°', tr: 'yaklaşık 60°' } },
    { k: { en: 'Distance', tr: 'Uzaklık' }, v: { en: 'a candle from some 20 to 80 cm, depending on the setting', tr: 'ayara göre bir mumu yaklaşık 20–80 cm’den görür' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and DO to a digital pin. If you want to see how strong the light is, connect AO to A0 as well. Keep at least 20 cm between flame and sensor, because the plastic case melts. Children should light a candle only together with an adult.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, DO’yu bir dijital pine bağla. Işığın ne kadar güçlü olduğunu da görmek istersen AO’yu A0’a bağla. Alevle sensör arasında en az 20 cm bırak, çünkü plastik gövde erir. Çocuklar mumu yalnızca bir yetişkinle birlikte yakmalı.'
  },
  mistakes: [
    {
      en: 'It reports fire in daylight. The sun sends a lot of infrared light. Turn the sensor away from the window and set the blue screw so that the second light is off without a flame.',
      tr: 'Gün ışığında yangın bildiriyor. Güneş bol kızılötesi ışık gönderir. Sensörü pencereden başka yöne çevir ve mavi vidayı, alev yokken ikinci ışık sönük kalacak şekilde ayarla.'
    },
    {
      en: 'The alarm sounds all the time except when there is a flame. Your board gives HIGH for a flame. Change `== LOW` to `== HIGH`.',
      tr: 'Alarm, alev varken susuyor, yokken ötüyor. Senin kartın alevi HIGH ile bildiriyordur. `== LOW` yerine `== HIGH` yaz.'
    },
    {
      en: 'You rely on it as a smoke or fire alarm at home. It sees only a small angle, no smoke and no glowing fire behind an object. Use certified smoke detectors for that.',
      tr: 'Evde yangın alarmı olarak buna güveniyorsun. Bu sensör yalnızca dar bir açıyı görür; dumanı ve bir cismin arkasındaki ateşi görmez. Bunun için belgeli duman dedektörü kullan.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('fl1', 'flame', 9, 'below'),
      { id: 'bz1', type: 'buzzer', at: 'bb:d20' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sv', a: 'fl1:VCC', b: 'bb:bp10', color: 'red' },
      { id: 'w-sg', a: 'fl1:GND', b: 'bb:bn11', color: 'black' },
      { id: 'w-do', a: 'uno:2', b: 'fl1:DO', color: 'green' },
      { id: 'w-bz', a: 'uno:8', b: 'bb:c22', color: 'yellow' },
      { id: 'w-bg', a: 'bb:a20', b: 'bb:bn20', color: 'black' }
    ]),
    code: `const int FLAME_PIN = 2;
const int BUZZER_PIN = 8;

void setup() {
  pinMode(FLAME_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(FLAME_PIN) == LOW) {    // LOW = flame seen
    tone(BUZZER_PIN, 1200);
    delay(200);
    tone(BUZZER_PIN, 1800);
    delay(200);
  } else {
    noTone(BUZZER_PIN);
  }
}
`,
    try: { en: 'Bring the flame closer: the alarm switches between two tones until the flame is gone.', tr: 'Alevi yaklaştır: alev uzaklaşana kadar alarm iki ses arasında gidip gelir.' },
    check: (sim, mem) => {
      const { flame } = sim.state('fl1'), { f } = sim.state('bz1');
      if (flame > 0.5 && f > 1100 && f < 1300) mem.low = true;
      if (flame > 0.5 && f > 1700 && f < 1900) mem.high = true;
      if (mem.low && mem.high && flame === 0 && !f) mem.quiet = true;
      return !!mem.quiet;
    },
    script: { ms: 3000, actions: [{ at: 700, set: 'fl1', key: 'flame', value: 0.8 }, { at: 1900, set: 'fl1', key: 'flame', value: 0 }] }
  }
};
