import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'resistor',
  what: {
    en: 'A resistor limits how much current flows. Its value is given in ohms (Ω): the more ohms, the less current at the same voltage.',
    tr: 'Direnç, geçen akımı sınırlar. Değeri ohm (Ω) ile verilir: gerilim aynı kaldıkça ohm büyür, akım küçülür.'
  },
  how: [
    {
      en: 'Around a small ceramic rod lies a very thin film of carbon or metal, cut into a spiral. The current has to go along this long, narrow track. On the way the electrons keep colliding with the atoms of the film and pass energy on to them, so part of the voltage drops across the resistor and it gets warm.',
      tr: 'Küçük bir seramik çubuğun üzerinde karbondan ya da metalden çok ince bir film vardır; film spiral biçiminde kesilmiştir. Akım bu uzun ve dar yolu izlemek zorundadır. Elektronlar yol boyunca filmin atomlarına çarpar ve onlara enerji aktarır. Bu yüzden gerilimin bir kısmı direncin üzerinde kalır ve direnç ısınır.'
    },
    {
      en: 'Voltage, resistance and current are tied together by Ohm’s law: current = voltage / resistance. With 5 volts (V) across 220 Ω, 5 / 220 = 0.023 amperes flow, which is 23 milliamps (mA). With 10,000 Ω, written 10 kΩ (kiloohm), it is only 0.5 mA.',
      tr: 'Gerilim, direnç ve akım Ohm yasasıyla birbirine bağlıdır: akım = gerilim / direnç. 220 Ω’un uçlarında 5 volt (V) varsa 5 / 220 = 0,023 amper, yani 23 miliamper (mA) akar. 10.000 Ω’da, yani 10 kΩ’da (kiloohm), yalnızca 0,5 mA akar.'
    },
    {
      en: 'The colour rings tell the value. With four rings the first two are digits, the third is the number of zeros and the fourth the accuracy. Red, red, brown, gold means 2, 2, one zero: 220 Ω with 5 % accuracy. Brown, black, orange is 1, 0, three zeros: 10 kΩ. Resistors with five rings have three digits before the zeros.',
      tr: 'Değeri renkli halkalardan okunur. Dört halkalı dirençte ilk iki halka rakam, üçüncüsü sıfır sayısı, dördüncüsü doğruluktur. Kırmızı, kırmızı, kahverengi, altın: 2, 2 ve bir sıfır, yani %5 doğrulukla 220 Ω. Kahverengi, siyah, turuncu: 1, 0 ve üç sıfır, yani 10 kΩ. Beş halkalı dirençlerde sıfırlardan önce üç rakam vardır.'
    }
  ],
  pins: {
    '1': { en: 'One end. A resistor has no direction, so either way round is right.', tr: 'Bir ucu. Direncin yönü yoktur, iki türlü de takılabilir.' },
    '2': { en: 'The other end. The same current that enters at one end leaves here.', tr: 'Diğer ucu. Bir uçtan giren akımın aynısı buradan çıkar.' }
  },
  facts: [
    { k: { en: 'For a light-emitting diode (LED) at 5 V', tr: '5 V’ta LED (ışık yayan diyot) için' }, v: { en: '220 Ω (red, red, brown)', tr: '220 Ω (kırmızı, kırmızı, kahverengi)' } },
    { k: { en: 'For buttons and sensors', tr: 'Buton ve sensör için' }, v: { en: '10 kΩ (brown, black, orange)', tr: '10 kΩ (kahverengi, siyah, turuncu)' } },
    { k: { en: 'Power it can stand', tr: 'Dayandığı güç' }, v: { en: 'usually 0.25 watts (W); power = voltage × current', tr: 'genelde 0,25 vat (W); güç = gerilim × akım' } },
    { k: { en: 'Accuracy', tr: 'Doğruluk' }, v: { en: 'gold ring ±5 %, brown ring ±1 %', tr: 'altın halka ±%5, kahverengi halka ±%1' } }
  ],
  connect: {
    en: 'The resistor sits in the path of the current it has to limit: pin → resistor → LED → GND (ground, 0 V). Bend the legs and push them into two different columns. Whether it comes before or after the LED makes no difference, because the same current flows through every part of the loop.',
    tr: 'Direnç, sınırlayacağı akımın yolu üzerinde durur: pin → direnç → LED → GND (toprak, 0 V). Bacaklarını bük ve iki ayrı sütuna tak. LED’den önce ya da sonra olması fark etmez, çünkü yolun her yerinden aynı akım geçer.'
  },
  mistakes: [
    {
      en: 'The value is a hundred times too large, for example 22 kΩ (red, red, orange) instead of 220 Ω. The LED glows so weakly that it looks dead. Look at the third ring in daylight or measure with a multimeter.',
      tr: 'Değer yüz kat büyük; örneğin 220 Ω yerine 22 kΩ (kırmızı, kırmızı, turuncu) takılmış. LED o kadar zayıf yanar ki bozuk sanırsın. Üçüncü halkaya gün ışığında bak ya da multimetreyle ölç.'
    },
    {
      en: 'Both legs are in the same column. The breadboard joins them, the current goes around the resistor and the LED gets far too much. Leave at least three columns between the legs.',
      tr: 'İki bacak da aynı sütunda. Breadboard onları birleştirir, akım direncin içinden geçmez ve LED’e çok fazla akım gider. İki bacağı en az üç sütun arayla tak.'
    },
    {
      en: 'The resistor becomes too hot to touch. It has to turn more than 0.25 W into heat, usually because a small value lies directly between 5 V and GND. Unplug USB (the cable to the computer) and look for the wrong wire.',
      tr: 'Direnç dokunulamayacak kadar ısınıyor. 0,25 W’tan fazlasını ısıya çeviriyordur; çoğu zaman küçük değerli bir direnç 5 V ile GND arasına doğrudan takılmıştır. USB’yi (bilgisayara giden kablo) çıkar ve yanlış kabloyu bul.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'btn1', type: 'button', at: 'bb:f4' },
      { id: 'r-small', type: 'resistor', at: 'bb:b12', attrs: { ohms: 220 } },
      { id: 'led-bright', type: 'led', at: 'bb:d15', attrs: { color: 'red' } },
      { id: 'r-large', type: 'resistor', at: 'bb:b20', attrs: { ohms: 2200 } },
      { id: 'led-dim', type: 'led', at: 'bb:d23', attrs: { color: 'red' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a4', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:a6', b: 'bb:bn6', color: 'black' },
      { id: 'w-small', a: 'uno:9', b: 'bb:a12', color: 'yellow' },
      { id: 'w-large', a: 'uno:10', b: 'bb:a20', color: 'green' },
      { id: 'w-bright-gnd', a: 'bb:a16', b: 'bb:bn16', color: 'black' },
      { id: 'w-dim-gnd', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int BUTTON_PIN = 2;
const int SMALL_PIN = 9;    // through 220 ohm: about 14 mA
const int LARGE_PIN = 10;   // through 2200 ohm: about 1.4 mA

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed reads LOW
  pinMode(SMALL_PIN, OUTPUT);
  pinMode(LARGE_PIN, OUTPUT);
}

void loop() {
  bool pressed = digitalRead(BUTTON_PIN) == LOW;
  digitalWrite(SMALL_PIN, pressed);    // the same 5 V
  digitalWrite(LARGE_PIN, pressed);    // for both LEDs
}
`,
    try: {
      en: 'Hold the button: both lights get the same 5 volts, but behind ten times the resistance only a tenth of the current flows, so the right one is much weaker.',
      tr: 'Butonu basılı tut: iki ışık da aynı 5 voltu alır, ama on kat büyük dirençten akımın yalnızca onda biri geçer; sağdaki çok daha zayıf yanar.'
    },
    check: sim => {
      const strong = sim.state('led-bright').b, weak = sim.state('led-dim').b;
      return strong > 0.9 && weak > 0.05 && weak < 0.3;
    },
    script: { ms: 3000, actions: [{ at: 700, set: 'btn1', key: 'down', value: true }, { at: 2300, set: 'btn1', key: 'down', value: false }] }
  }
};
