import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'photores',
  what: {
    en: 'A photoresistor changes its resistance with the light that falls on it: the brighter, the less resistance. It is also called LDR (light-dependent resistor).',
    tr: 'Foto direncin direnci, üzerine düşen ışıkla değişir: ortam ne kadar aydınlıksa direnç o kadar küçüktür. LDR (ışığa bağlı direnç) adıyla da satılır.'
  },
  how: [
    {
      en: 'The wavy line on top is a thin layer of cadmium sulphide, a material in which nearly all electrons are bound to their atoms. In the dark hardly any of them can move, and hardly any current flows. Light carries energy: each portion of light that is absorbed sets an electron free, and free electrons carry current.',
      tr: 'Üstteki kıvrımlı çizgi, ince bir kadmiyum sülfür tabakasıdır. Bu malzemede elektronların neredeyse hepsi atomlarına bağlıdır. Karanlıkta çok azı hareket edebilir, bu yüzden neredeyse hiç akım geçmez. Işık enerji taşır: malzemenin yuttuğu her ışık parçacığı bir elektronu serbest bırakır, akımı da serbest elektronlar taşır.'
    },
    {
      en: 'Typical values: about 1 megaohm (MΩ, a million ohms) in the dark, 10 to 20 kilohms (kΩ) in a dim room, a few hundred ohms (Ω) in sunlight. The reaction takes 20 to 30 milliseconds (ms) when it gets brighter; in the dark it takes seconds until the highest value is reached. Copies of the same type differ a lot, so it is good for “bright or dark”, not for exact measuring.',
      tr: 'Tipik değerler: karanlıkta yaklaşık 1 megaohm (MΩ, bir milyon ohm), loş odada 10–20 kiloohm (kΩ), güneşte birkaç yüz ohm (Ω). Ortam aydınlanınca tepkisi 20–30 milisaniye (ms) sürer; karanlıkta en yüksek değere çıkması saniyeler alır. Aynı modelin iki örneği bile birbirinden epey farklıdır. Bu yüzden “aydınlık mı, karanlık mı” sorusuna uygundur, kesin ölçüme değil.'
    },
    {
      en: 'The board measures voltage, not resistance. That is why a fixed resistor of 10 kΩ joins in: both sit in a row between 5 volts (V) and GND (ground, 0 V) and share the 5 V according to their resistance. In the light the photoresistor takes the smaller share and the point between them rises towards 5 V; in the dark it sinks towards 0 V.',
      tr: 'Kart direnci değil gerilimi ölçer. Bu yüzden devreye 10 kΩ’luk sabit bir direnç de girer: ikisi 5 volt (V) ile GND (toprak, 0 V) arasında arka arkaya durur ve 5 V’u dirençleri oranında paylaşır. Aydınlıkta foto dirence düşen pay küçülür, aradaki noktanın gerilimi 5 V’a yaklaşır; karanlıkta 0 V’a iner.'
    }
  ],
  pins: {
    '1': { en: 'One leg. A photoresistor has no direction.', tr: 'Bir bacağı. Foto direncin yönü yoktur.' },
    '2': { en: 'The other leg. One of the two goes to 5 V, the other to the analog pin and the 10 kΩ resistor.', tr: 'Diğer bacağı. İkisinden biri 5 V’a, öbürü analog pine ve 10 kΩ dirence bağlanır.' }
  },
  facts: [
    { k: { en: 'Resistance', tr: 'Direnç' }, v: { en: 'about 1 MΩ dark, 10 to 20 kΩ in dim light, a few hundred Ω in sunlight', tr: 'karanlıkta yaklaşık 1 MΩ, loş ışıkta 10–20 kΩ, güneşte birkaç yüz Ω' } },
    { k: { en: 'Partner resistor', tr: 'Yanındaki direnç' }, v: { en: '10 kΩ', tr: '10 kΩ' } },
    { k: { en: 'Most sensitive to', tr: 'En duyarlı olduğu ışık' }, v: { en: 'green light, about 540 nanometres (nm), close to the human eye', tr: 'yeşil ışık, yaklaşık 540 nanometre (nm); insan gözüne yakın' } },
    { k: { en: 'Disposal', tr: 'Atık' }, v: { en: 'contains cadmium: electronic waste, not household waste', tr: 'kadmiyum içerir: evsel çöpe değil, elektronik atığa at' } }
  ],
  connect: {
    en: '5 V → photoresistor → A0 → 10 kΩ → GND. Only the pins A0 to A5 can measure a voltage. If you exchange the photoresistor and the resistor, it also works, but the numbers run the other way: dark gives the high ones. On an ESP32 take 3V3 instead of 5 V.',
    tr: '5 V → foto direnç → A0 → 10 kΩ → GND. Gerilimi yalnızca A0–A5 pinleri ölçebilir. Foto direnç ile sabit direncin yerini değiştirirsen devre yine çalışır, ama sayılar ters döner: karanlık büyük sayı verir. ESP32’de 5 V yerine 3V3 kullan.'
  },
  mistakes: [
    {
      en: 'The value stays near 1023 or 0, whatever you do. The 10 kΩ resistor is missing or stands in the wrong column. Photoresistor, resistor and the wire to A0 have to share one column.',
      tr: 'Ne yaparsan yap değer 1023’te ya da 0’da kalıyor. 10 kΩ direnç eksiktir ya da yanlış sütundadır. Foto direncin bir bacağı, direncin bir bacağı ve A0 kablosu aynı sütunda buluşmalı.'
    },
    {
      en: 'The lamp flickers when it gets dark. Its own light falls on the photoresistor and switches it off again. Turn the lamp away, or use two limits: on below 300, off only above 400.',
      tr: 'Hava kararınca lamba titriyor. Lambanın kendi ışığı foto dirence düşüyor ve onu yeniden söndürüyor. Lambayı başka yöne çevir ya da iki sınır kullan: 300’ün altında yansın, ancak 400’ün üstünde sönsün.'
    },
    {
      en: 'The limit 300 does not fit your room. Print the readings with `Serial.println`, cover the sensor with your hand, and choose a number between the two values.',
      tr: '300 sınırı odana uymuyor. Okunan değerleri `Serial.println` ile yazdır, sensörün üstünü elinle kapat ve iki değerin arasında bir sayı seç.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'ldr1', type: 'photores', at: 'bb:e5' },
      { id: 'r-fixed', type: 'resistor', at: 'bb:c6', attrs: { ohms: 10000 } },
      { id: 'r1', type: 'resistor', at: 'bb:b14', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d17', attrs: { color: 'white' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp3', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-ldr-5v', a: 'bb:a5', b: 'bb:bp5', color: 'red' },
      { id: 'w-ldr', a: 'uno:A0', b: 'bb:a6', color: 'white' },
      { id: 'w-fixed-gnd', a: 'bb:a9', b: 'bb:bn9', color: 'black' },
      { id: 'w-pin', a: 'uno:9', b: 'bb:a14', color: 'yellow' },
      { id: 'w-led', a: 'bb:a18', b: 'bb:bn18', color: 'black' }
    ]),
    code: `const int LIGHT_PIN = A0;
const int LAMP_PIN = 9;
const int DARK = 300;      // below this number the lamp goes on
const int BRIGHT = 400;    // above this number it goes off

void setup() {
  pinMode(LAMP_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(LIGHT_PIN);   // 0 dark, 1023 very bright
  if (light < DARK) digitalWrite(LAMP_PIN, HIGH);
  if (light > BRIGHT) digitalWrite(LAMP_PIN, LOW);
  Serial.println(light);
  delay(100);
}
`,
    try: {
      en: 'Make it darker with the light slider: below about 25 % the lamp comes on. Then make it bright again.',
      tr: 'Işık ayarını kıs: yaklaşık %25’in altında lamba yanar. Sonra ortamı yeniden aydınlat.'
    },
    check: (sim, mem) => {
      const { b } = sim.state('led1'), { light } = sim.state('ldr1');
      if (light < 0.2 && b > 0.5) mem.night = true;
      return !!mem.night && light > 0.5 && b < 0.1;
    },
    script: {
      ms: 4200,
      actions: [0.4, 0.3, 0.2, 0.1].map((value, i) => ({ at: 500 + i * 200, set: 'ldr1', key: 'light', value }))
        .concat([0.2, 0.4, 0.6, 0.8].map((value, i) => ({ at: 2600 + i * 200, set: 'ldr1', key: 'light', value })))
    }
  }
};
