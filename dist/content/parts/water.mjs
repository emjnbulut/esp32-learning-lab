import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'water',
  what: {
    en: 'A board with bare copper lines that notices water. It suits a leak alarm under the sink or a simple check whether a tank still has water.',
    tr: 'Suyu fark eden, üzerinde açık bakır çizgiler olan bir kart. Lavabo altında sızıntı alarmı ya da depoda su kalıp kalmadığını anlamak için uygundur.'
  },
  how: [
    {
      en: 'Ten copper lines run side by side: five are joined to the supply, five to the base of a transistor. Dry air between them does not conduct. Tap water contains dissolved salts, and their charged particles carry current from one line to the next.',
      tr: 'Yan yana on bakır çizgi vardır: beşi beslemeye, beşi bir transistörün bazına bağlıdır. Aralarındaki kuru hava akımı iletmez. Musluk suyunda çözünmüş tuzlar bulunur ve bunların yüklü parçacıkları akımı bir çizgiden ötekine taşır.'
    },
    {
      en: 'This current is tiny. The transistor turns it into one that is over a hundred times larger, and this flows through a resistor to GND (ground, 0 volts). The voltage across the resistor is the signal S. The deeper the board stands in the water, the more surface conducts and the higher the voltage.',
      tr: 'Bu akım çok küçüktür. Transistör onu yüz kattan fazla büyütür; büyüyen akım bir direnç üzerinden GND’ye (toprak, 0 volt) akar. Dirençteki gerilim S sinyalidir. Kart suya ne kadar derin girerse o kadar çok yüzey iletir ve gerilim yükselir.'
    },
    {
      en: 'The curve is not a straight line: the first few millimetres change the number a lot, the last ones hardly at all. Hard water also gives other numbers than soft water. Use it for “dry” or “wet”, not to read the level in millimetres.',
      tr: 'Bu ilişki doğrusal değildir: ilk birkaç milimetre sayıyı çok değiştirir, sonrakiler neredeyse hiç. Kireçli su ile yumuşak su da farklı sayı verir. Kartı “kuru” ya da “ıslak” demek için kullan, seviyeyi milimetre olarak okumak için değil.'
    },
    {
      en: 'Current through water dissolves the copper on the plus side. If the supply is always on, the lines are eaten away within days or weeks. So switch the board on only for the moment of measuring: about 10 milliseconds per second is enough.',
      tr: 'Sudan geçen akım, artı taraftaki bakırı çözer. Besleme sürekli açık kalırsa çizgiler günler ya da haftalar içinde aşınır. Bu yüzden karta yalnızca ölçüm anında elektrik ver: saniyede yaklaşık 10 milisaniye yeter.'
    }
  ],
  pins: {
    'S': { en: 'Signal: 0 volts when dry, rising with the water. Goes to A0 to A5.', tr: 'Sinyal: kuruyken 0 volt, su yükseldikçe artar. A0–A5 pinlerinden birine gider.' },
    '+': { en: 'Supply, 3.3 to 5 volts. It needs so little current that a digital pin can switch it.', tr: 'Besleme, 3,3–5 volt. O kadar az akım çeker ki bir dijital pin bile onu açıp kapatabilir.' },
    '-': { en: 'Ground, the 0 volt point. Goes to GND.', tr: 'Toprak, yani 0 volt noktası. GND’ye gider.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 volts, less than 20 milliamps', tr: '3,3–5 volt, 20 miliamperden az' } },
    { k: { en: 'Values at 5 volts', tr: '5 voltta değerler' }, v: { en: '0 when dry, about 300 to 650 in water, depending on the water', tr: 'kuruyken 0, suda yaklaşık 300–650; suya göre değişir' } },
    { k: { en: 'Measuring area', tr: 'Ölçüm alanı' }, v: { en: 'about 4 cm deep; the upper part with the electronics must stay dry', tr: 'yaklaşık 4 cm derinlik; elektroniğin olduğu üst kısım kuru kalmalı' } }
  ],
  connect: {
    en: 'Connect S to A0, − to GND and + to a digital pin, for example 7. The board takes less than the 20 milliamps that a pin of the Uno may deliver, so the sketch can switch it on for each measurement. Never lower it into the water above the line where the parts begin.',
    tr: 'S’yi A0’a, −’yi GND’ye, +’yı da bir dijital pine, örneğin 7’ye bağla. Kart, Uno’nun bir pininin verebileceği 20 miliamperden az çeker; böylece program onu her ölçümde kendisi açıp kapatır. Kartı, parçaların başladığı çizginin üstüne kadar suya sokma.'
  },
  mistakes: [
    {
      en: 'After some weeks the values sink and the lines look green or black. The copper has dissolved because the board was powered all the time. Replace it and supply the new one from a pin, only while measuring.',
      tr: 'Birkaç hafta sonra değerler düşüyor, çizgiler yeşil ya da siyah görünüyor. Karta sürekli elektrik verildiği için bakır çözülmüştür. Kartı değiştir; yenisini bir pinden, yalnızca ölçerken besle.'
    },
    {
      en: 'It reports water although it was taken out. A film of water still joins the lines. Wipe the board dry, or treat small values below about 100 as dry.',
      tr: 'Sudan çıkardın ama hâlâ su var diyor. Çizgileri ince bir su tabakası birleştiriyordur. Kartı silip kurut ya da yaklaşık 100’ün altındaki değerleri kuru say.'
    },
    {
      en: 'The board never reacts to distilled or very pure water. Without salts water hardly conducts. Use another method there, for example a float switch.',
      tr: 'Saf suda hiç tepki vermiyor. İçinde tuz olmayan su neredeyse hiç iletmez. Böyle bir durumda şamandıralı anahtar gibi başka bir yöntem kullan.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('wat1', 'water', 9, 'below'),
      { id: 'bz1', type: 'buzzer', at: 'bb:d20' }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-s', a: 'uno:A0', b: 'wat1:S', color: 'green' },
      { id: 'w-p', a: 'uno:7', b: 'wat1:+', color: 'red' },
      { id: 'w-m', a: 'wat1:-', b: 'bb:bn9', color: 'black' },
      { id: 'w-bz', a: 'uno:8', b: 'bb:c22', color: 'yellow' },
      { id: 'w-bg', a: 'bb:a20', b: 'bb:bn20', color: 'black' }
    ]),
    code: `const int WATER_PIN = A0;
const int POWER_PIN = 7;     // supplies the sensor
const int BUZZER_PIN = 8;
const int WET = 150;         // above this number there is water

int readWater() {
  digitalWrite(POWER_PIN, HIGH);
  delay(10);                 // the voltage needs time to settle
  int value = analogRead(WATER_PIN);
  digitalWrite(POWER_PIN, LOW);     // no current, no corrosion
  return value;
}

void setup() {
  pinMode(POWER_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {
  if (readWater() > WET) {
    tone(BUZZER_PIN, 2000, 150);
  }
  delay(500);
}
`,
    try: { en: 'Let the water rise: the alarm beeps twice a second until the board is dry again.', tr: 'Suyu yükselt: kart yeniden kuruyana kadar alarm saniyede iki kez öter.' },
    check: (sim, mem) => {
      const { level } = sim.state('wat1'), { f } = sim.state('bz1');
      if (level > 0.3 && f > 1900 && f < 2100) mem.wet = true;
      if (level === 0 && mem.wet) { mem.quiet = f ? 0 : (mem.quiet || 0) + 1; }
      return mem.quiet > 40;
    },
    script: { ms: 4500, actions: [{ at: 700, set: 'wat1', key: 'level', value: 0.6 }, { at: 2500, set: 'wat1', key: 'level', value: 0 }] }
  }
};
