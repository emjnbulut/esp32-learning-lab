import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'thermistor',
  what: {
    en: 'A thermistor is a small resistor that reacts strongly to temperature. The kind in most kits has 10 kilohms (kΩ) at 25 °C and less when it gets warmer.',
    tr: 'Termistör, sıcaklığa güçlü tepki veren küçük bir dirençtir. Setlerdeki yaygın türün direnci 25 °C’de 10 kiloohm’dur (kΩ), ısındıkça azalır.'
  },
  how: [
    {
      en: 'The small bead is made of pressed and fired metal oxides. Heat makes the atoms vibrate more strongly and sets more electrons free, and each free electron can carry current. More heat therefore means less resistance. This is called NTC (negative temperature coefficient).',
      tr: 'Küçük boncuk, preslenip fırınlanmış metal oksitlerden yapılır. Isı atomları daha güçlü titreştirir ve daha çok elektronu serbest bırakır; her serbest elektron akım taşıyabilir. Yani sıcaklık arttıkça direnç düşer. Buna NTC (negatif sıcaklık katsayısı) denir.'
    },
    {
      en: 'The change is large, about 4 % per degree, but not even: roughly 33 kΩ at 0 °C, 10 kΩ at 25 °C and 3.6 kΩ at 50 °C. The curve follows a logarithm. Its steepness is given by the B value, for this kind 3950 kelvin (K, degrees counted from −273.15 °C).',
      tr: 'Değişim büyüktür, derece başına yaklaşık %4; ama düzgün değildir: 0 °C’de yaklaşık 33 kΩ, 25 °C’de 10 kΩ, 50 °C’de 3,6 kΩ. Eğri bir logaritmayı izler. Dikliğini B değeri belirtir; bu türde 3950 kelvindir (K, −273,15 °C’den başlayan derece).'
    },
    {
      en: 'The board can only measure voltage. So the thermistor sits in a row with a fixed resistor of 10 kΩ between 5 volts (V) and GND (ground, 0 V), and both share the 5 V. From the voltage between them the sketch first works out the resistance and then, with `log`, the temperature.',
      tr: 'Kart yalnızca gerilimi ölçebilir. Bu yüzden termistör, 10 kΩ’luk sabit bir dirençle arka arkaya, 5 volt (V) ile GND (toprak, 0 V) arasına bağlanır ve ikisi 5 V’u paylaşır. Program aradaki noktanın geriliminden önce direnci, sonra `log` ile sıcaklığı hesaplar.'
    }
  ],
  pins: {
    '1': { en: 'One leg. A thermistor has no direction.', tr: 'Bir bacağı. Termistörün yönü yoktur.' },
    '2': { en: 'The other leg. One goes to 5 V, the other to the analog pin and the 10 kΩ resistor.', tr: 'Diğer bacağı. Biri 5 V’a, öbürü analog pine ve 10 kΩ dirence bağlanır.' }
  },
  facts: [
    { k: { en: 'Resistance at 25 °C', tr: '25 °C’deki direnç' }, v: { en: '10 kΩ', tr: '10 kΩ' } },
    { k: { en: 'B value', tr: 'B değeri' }, v: { en: 'usually 3950 K; some makes have 3435 K', tr: 'genelde 3950 K; bazı üreticilerde 3435 K' } },
    { k: { en: 'Range', tr: 'Ölçüm aralığı' }, v: { en: 'about −40 to 125 °C', tr: 'yaklaşık −40 ile 125 °C arası' } },
    { k: { en: 'Accuracy', tr: 'Doğruluk' }, v: { en: 'about ±1 °C with ordinary resistors', tr: 'sıradan dirençlerle yaklaşık ±1 °C' } },
    { k: { en: 'Reaction in still air', tr: 'Durgun havada tepki süresi' }, v: { en: 'about 10 seconds', tr: 'yaklaşık 10 saniye' } }
  ],
  connect: {
    en: '5 V → thermistor → A0 → 10 kΩ → GND. Warmer then gives a higher number. The fixed resistor should be as large as the thermistor at room temperature, because then the voltage changes most per degree. The current of 0.25 milliamps (mA) warms the bead by about 0.3 °C, which hardly matters. On an ESP32 use 3V3 instead of 5 V.',
    tr: '5 V → termistör → A0 → 10 kΩ → GND. Böylece sıcaklık arttıkça sayı büyür. Sabit direnç, termistörün oda sıcaklığındaki direnci kadar olmalı; gerilim derece başına en çok o zaman değişir. Geçen 0,25 miliamper (mA) akım boncuğu yaklaşık 0,3 °C ısıtır, bu pek önemli değildir. ESP32’de 5 V yerine 3V3 kullan.'
  },
  mistakes: [
    {
      en: 'The temperature falls when you warm the bead. The thermistor and the fixed resistor have changed places. Swap them, or turn the formula around: `R = 10000.0 * x / (1023 - x)`.',
      tr: 'Boncuğu ısıtınca okunan sıcaklık düşüyor. Termistör ile sabit direnç yer değiştirmiş. Yerlerini değiştir ya da formülü çevir: `R = 10000.0 * x / (1023 - x)`.'
    },
    {
      en: 'The sketch shows −273.15 °C. A leg or the resistor has no contact: the reading is then 0 or 1023, and the formula ends at the lowest temperature there is. Check the column with the wire to A0.',
      tr: 'Program −273,15 °C gösteriyor. Bacaklardan biri ya da sabit direnç temas etmiyordur: okuma 0 ya da 1023 olur, formül de mümkün olan en düşük sıcaklığı verir. A0 kablosunun sütununu kontrol et.'
    },
    {
      en: 'The value is a few degrees too high. The bead sits next to a warm chip or touches your fingers. Give it some distance from the board and wait half a minute.',
      tr: 'Değer birkaç derece yüksek. Boncuk sıcak bir çipin yanındadır ya da parmağına değiyordur. Karttan biraz uzaklaştır ve yarım dakika bekle.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'th1', type: 'thermistor', at: 'bb:e5' },
      { id: 'r-fixed', type: 'resistor', at: 'bb:c6', attrs: { ohms: 10000 } },
      { id: 'r1', type: 'resistor', at: 'bb:b14', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d17', attrs: { color: 'red' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp3', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-th-5v', a: 'bb:a5', b: 'bb:bp5', color: 'red' },
      { id: 'w-th', a: 'uno:A0', b: 'bb:a6', color: 'white' },
      { id: 'w-fixed-gnd', a: 'bb:a9', b: 'bb:bn9', color: 'black' },
      { id: 'w-pin', a: 'uno:9', b: 'bb:a14', color: 'yellow' },
      { id: 'w-led', a: 'bb:a18', b: 'bb:bn18', color: 'black' }
    ]),
    code: `const int SENSOR_PIN = A0;
const int LED_PIN = 9;
const float R_FIXED = 10000.0;   // the resistor to GND, in ohms
const float R_25 = 10000.0;      // the thermistor at 25 degrees
const float B_VALUE = 3950.0;
const float WARM = 30.0;         // degrees Celsius

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int reading = analogRead(SENSOR_PIN);
  float ohms = R_FIXED * (1023.0 / reading - 1.0);
  // degrees counted from absolute zero, minus 273.15
  float kelvin = 1 / (1 / 298.15 + log(ohms / R_25) / B_VALUE);
  float celsius = kelvin - 273.15;
  digitalWrite(LED_PIN, celsius > WARM);
  Serial.println(celsius);
  delay(200);
}
`,
    try: {
      en: 'Raise the temperature: above 30 °C the red light comes on. On a real desk, warm the bead between two fingers.',
      tr: 'Sıcaklığı yükselt: 30 °C’nin üstünde kırmızı ışık yanar. Gerçek devrede boncuğu iki parmağının arasında ısıt.'
    },
    check: (sim, mem) => {
      const { b } = sim.state('led1'), { temp } = sim.state('th1');
      if (temp <= 29 && b < 0.1) mem.cool = true;
      // what the sketch works out has to match what the person set
      const shown = Number(sim.out.trim().split(/\s+/).pop());
      return !!mem.cool && temp >= 31 && b > 0.5 && Math.abs(shown - temp) < 0.5;
    },
    script: { ms: 3500, actions: [26, 28, 30, 32, 34, 36].map((value, i) => ({ at: 500 + i * 400, set: 'th1', key: 'temp', value })) }
  }
};
