import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'tmp36',
  what: {
    en: 'The TMP36 measures temperature and gives it out as a voltage: 10 millivolts (mV) more for every degree Celsius. Reading it takes one line of arithmetic.',
    tr: 'TMP36 sıcaklığı ölçer ve gerilim olarak verir: her santigrat derece için 10 milivolt (mV) daha fazla. Okumak için tek satırlık bir hesap yeter.'
  },
  how: [
    {
      en: 'Inside sits a chip with a pair of transistors that carry different currents. The voltage between them grows evenly with the temperature, because heat makes the electrons in the crystal move faster. The chip amplifies this small voltage to 10 mV per degree.',
      tr: 'İçindeki çipte, üzerinden farklı akımlar geçen bir çift transistör vardır. Aralarındaki gerilim sıcaklıkla düzgün biçimde artar, çünkü ısı kristaldeki elektronları hızlandırır. Çip bu küçük gerilimi derece başına 10 mV olacak şekilde yükseltir.'
    },
    {
      en: 'It also adds 500 mV, so that temperatures below zero still give a positive voltage. At 0 °C you measure 500 mV, at 25 °C 750 mV, at −10 °C 400 mV. Turned around: temperature = (millivolts − 500) / 10.',
      tr: 'Çip buna 500 mV daha ekler; böylece sıfırın altındaki sıcaklıklar da artı gerilim verir. 0 °C’de 500 mV, 25 °C’de 750 mV, −10 °C’de 400 mV ölçersin. Tersten hesap: sıcaklık = (milivolt − 500) / 10.'
    },
    {
      en: 'The Uno divides 5 volts (V) into 1023 steps of about 4.9 mV. One step is therefore half a degree, and the value jumps by about 0.5 °C from one reading to the next. An average of ten readings is calmer.',
      tr: 'Uno 5 voltu (V) yaklaşık 4,9 mV’luk 1023 basamağa böler. Bir basamak yarım derece eder; bu yüzden değer okumadan okumaya yaklaşık 0,5 °C oynar. On okumanın ortalaması daha sakin bir değer verir.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 2.7 to 5.5 V. The left leg when the flat side with the writing faces you.', tr: 'Besleme, 2,7–5,5 V. Yazılı düz yüzü sana bakarken soldaki bacak.' },
    'OUT': { en: 'The middle leg: the voltage that stands for the temperature. Goes to an analog pin.', tr: 'Ortadaki bacak: sıcaklığı gösteren gerilim. Analog pine gider.' },
    'GND': { en: 'Ground (0 V). The right leg when the flat side faces you.', tr: 'Toprak (0 V). Düz yüzü sana bakarken sağdaki bacak.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '2.7 to 5.5 V, less than 0.05 milliamps (mA)', tr: '2,7–5,5 V, 0,05 miliamperden (mA) az' } },
    { k: { en: 'Range', tr: 'Ölçüm aralığı' }, v: { en: '−40 to 125 °C', tr: '−40 ile 125 °C arası' } },
    { k: { en: 'Accuracy', tr: 'Doğruluk' }, v: { en: 'typically ±1 °C at 25 °C, ±2 °C over the whole range', tr: '25 °C’de tipik olarak ±1 °C, bütün aralıkta ±2 °C' } },
    { k: { en: 'Output', tr: 'Çıkış' }, v: { en: '10 mV per °C, 750 mV at 25 °C', tr: '°C başına 10 mV, 25 °C’de 750 mV' } }
  ],
  connect: {
    en: 'With the flat side towards you: left leg to 5 V, middle leg to A0, right leg to GND. No resistor is needed, because the chip gives out a finished voltage. Only A0 to A5 can measure it. If the reading is restless, a capacitor of 0.1 microfarads (µF) between VCC and GND helps. On an ESP32 connect VCC to 3V3; the formula stays the same, only the steps are smaller.',
    tr: 'Düz yüzü sana bakarken: sol bacak 5 V’a, orta bacak A0’a, sağ bacak GND’ye. Çip hazır bir gerilim verdiği için direnç gerekmez. Bu gerilimi yalnızca A0–A5 pinleri ölçebilir. Değer çok oynuyorsa VCC ile GND arasına 0,1 mikrofaradlık (µF) bir kondansatör koymak işe yarar. ESP32’de VCC’yi 3V3’e bağla; formül aynı kalır, yalnızca basamaklar küçülür.'
  },
  mistakes: [
    {
      en: 'The sensor gets very hot within seconds and shows nonsense. It is turned around: 5 V and GND are swapped. Pull it out at once, let it cool down and look at the flat side again. Many survive this once.',
      tr: 'Sensör birkaç saniyede çok ısınıyor ve saçma değerler gösteriyor. Ters takılmıştır: 5 V ile GND yer değiştirmiş. Hemen çıkar, soğumasını bekle ve düz yüzüne yeniden bak. Çoğu sensör bunu bir kez atlatır.'
    },
    {
      en: 'Around 450 °C or −50 °C appears. The middle leg has no contact, or something else sits there: transistors have the same black housing. Read the writing: it has to say TMP36.',
      tr: '450 °C ya da −50 °C civarında bir değer çıkıyor. Ortadaki bacak temas etmiyordur ya da takılan parça başka bir şeydir: transistörlerin kılıfı da aynı biçimde ve siyahtır. Üzerindeki yazıya bak: TMP36 yazmalı.'
    },
    {
      en: 'The value climbs by several degrees as soon as other parts run, although the room stays the same. The formula expects exactly 5 V, but USB (the cable to the computer) sometimes gives only 4.7 V. Measure the 5V pin with a multimeter and write the real value into the sketch.',
      tr: 'Oda aynı kaldığı hâlde başka parçalar çalışınca değer birkaç derece yükseliyor. Formül tam 5 V bekler, oysa USB (bilgisayara giden kablo) bazen yalnızca 4,7 V verir. 5V pinini multimetreyle ölç ve gerçek değeri programa yaz.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'tmp1', type: 'tmp36', at: 'bb:e5' },
      { id: 'r-cold', type: 'resistor', at: 'bb:b12', attrs: { ohms: 220 } },
      { id: 'led-cold', type: 'led', at: 'bb:d15', attrs: { color: 'blue' } },
      { id: 'r-warm', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led-warm', type: 'led', at: 'bb:d23', attrs: { color: 'red' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp3', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-tmp-5v', a: 'bb:a5', b: 'bb:bp5', color: 'red' },
      { id: 'w-tmp', a: 'uno:A0', b: 'bb:a6', color: 'white' },
      { id: 'w-tmp-gnd', a: 'bb:a7', b: 'bb:bn8', color: 'black' },
      { id: 'w-cold', a: 'uno:9', b: 'bb:a12', color: 'blue' },
      { id: 'w-warm', a: 'uno:10', b: 'bb:a20', color: 'orange' },
      { id: 'w-cold-gnd', a: 'bb:a16', b: 'bb:bn16', color: 'black' },
      { id: 'w-warm-gnd', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int SENSOR_PIN = A0;
const int COLD_PIN = 9;      // blue light
const int WARM_PIN = 10;     // red light
const float COLD = 18.0;     // degrees Celsius
const float WARM = 28.0;

void setup() {
  pinMode(COLD_PIN, OUTPUT);
  pinMode(WARM_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float millivolts = analogRead(SENSOR_PIN) * 5000.0 / 1023;
  float celsius = (millivolts - 500) / 10;   // 500 mV = 0 degrees
  digitalWrite(COLD_PIN, celsius < COLD);
  digitalWrite(WARM_PIN, celsius > WARM);
  Serial.println(celsius);
  delay(200);
}
`,
    try: {
      en: 'Change the temperature: below 18 °C the blue light comes on, above 28 °C the red one, and in between both stay dark.',
      tr: 'Sıcaklığı değiştir: 18 °C’nin altında mavi ışık, 28 °C’nin üstünde kırmızı ışık yanar; arada ikisi de söner.'
    },
    check: (sim, mem) => {
      const cold = sim.state('led-cold').b > 0.4, warm = sim.state('led-warm').b > 0.4, { temp } = sim.state('tmp1');
      if (cold && !warm && temp < 18) mem.cold = true;
      if (warm && !cold && temp > 28) mem.warm = true;
      return !!(mem.cold && mem.warm);
    },
    script: { ms: 4500, actions: [22, 19, 16, 13, 18, 23, 28, 32].map((value, i) => ({ at: 500 + i * 450, set: 'tmp1', key: 'temp', value })) }
  }
};
