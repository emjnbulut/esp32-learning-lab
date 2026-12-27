import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'pot',
  what: {
    en: 'A potentiometer is a resistor with a knob. It gives the board a voltage that depends on how far you turn it, so a sketch can read a volume, a speed or a brightness from it.',
    tr: 'Potansiyometre, düğmesi olan bir dirençtir. Karta, düğmeyi ne kadar çevirdiğine bağlı bir gerilim verir; program buradan ses, hız ya da parlaklık gibi bir ayar okuyabilir.'
  },
  how: [
    {
      en: 'Inside lies a track of carbon in the shape of an open ring, with a resistance of 10 kilohms (kΩ) from end to end. The two outer legs are joined to its ends. A springy metal finger, the wiper, slides along the track when you turn the knob, and the middle leg is joined to it.',
      tr: 'İçinde, ucu açık halka biçiminde bir karbon yol vardır; bir ucundan diğerine direnci 10 kiloohm’dur (kΩ). Dıştaki iki bacak bu yolun uçlarına bağlıdır. Düğmeyi çevirince yaylı bir metal parmak yol üzerinde kayar; ortadaki bacak da bu parmağa bağlıdır.'
    },
    {
      en: 'With 5 volts (V) on one outer leg and GND (ground, 0 V) on the other, the voltage falls evenly along the track. The wiper picks up the voltage of the place where it touches: in the middle 2.5 V, at a quarter of the way 1.25 V. Two resistances in a row that share a voltage like this are called a voltage divider.',
      tr: 'Dış bacaklardan birine 5 volt (V), diğerine GND (toprak, 0 V) bağlanınca gerilim yol boyunca eşit biçimde düşer. Parmak, değdiği yerdeki gerilimi alır: tam ortada 2,5 V, yolun dörtte birinde 1,25 V. Arka arkaya durup gerilimi böyle paylaşan iki dirence gerilim bölücü denir.'
    },
    {
      en: '`analogRead` turns 0 to 5 V into a number from 0 to 1023, so the middle gives about 512. The pin draws almost no current for this. Only the track itself needs some: 5 V / 10 kΩ = 0.5 milliamps (mA).',
      tr: '`analogRead`, 0–5 V arasını 0–1023 arasında bir sayıya çevirir; orta konum yaklaşık 512 verir. Pin bunun için neredeyse hiç akım çekmez. Akımı çeken yalnızca yolun kendisidir: 5 V / 10 kΩ = 0,5 miliamper (mA).'
    }
  ],
  pins: {
    'GND': { en: 'One end of the track, joined to GND. Turned fully to this side, the pin reads 0.', tr: 'Karbon yolun bir ucu, GND’ye bağlanır. Düğme sonuna kadar bu yana çevrilince 0 okunur.' },
    'SIG': { en: 'The middle leg, joined to the wiper. Goes to an analog pin.', tr: 'Ortadaki bacak, kayan parmağa bağlıdır. Analog pine gider.' },
    'VCC': { en: 'The other end of the track, joined to 5 V. The two outer legs may be swapped; then the knob works in the other direction.', tr: 'Yolun diğer ucu, 5 V’a bağlanır. Dıştaki iki bacak yer değiştirebilir; o zaman düğme ters yönde çalışır.' }
  },
  facts: [
    { k: { en: 'Resistance', tr: 'Direnç' }, v: { en: '10 kΩ, often marked B10K', tr: '10 kΩ, üzerinde çoğu zaman B10K yazar' } },
    { k: { en: 'Turning range', tr: 'Dönme aralığı' }, v: { en: 'about 270 to 300 degrees, with a stop at both ends', tr: 'yaklaşık 270–300 derece, iki uçta da durur' } },
    { k: { en: 'Reading on the Uno', tr: 'Uno’da okunan değer' }, v: { en: '0 to 1023 for 0 to 5 V', tr: '0–5 V için 0–1023' } },
    { k: { en: 'Current', tr: 'Akım' }, v: { en: '0.5 mA at 5 V', tr: '5 V’ta 0,5 mA' } }
  ],
  connect: {
    en: 'Outer legs to 5 V and GND, middle leg to one of the pins A0 to A5; only these can measure a voltage. No extra resistor is needed, because the track limits the current. On an ESP32 connect the outer leg to 3V3 instead of 5 V: its pins stand only 3.3 V.',
    tr: 'Dış bacaklar 5 V’a ve GND’ye, ortadaki bacak A0–A5 pinlerinden birine gider; gerilimi yalnızca bu pinler ölçebilir. Akımı karbon yol sınırladığı için ek direnç gerekmez. ESP32’de dış bacağı 5 V yerine 3V3’e bağla: pinleri en fazla 3,3 V’a dayanır.'
  },
  mistakes: [
    {
      en: 'The middle leg is on 5 V or GND and an outer leg on the pin. At one end of the turn 5 V and GND are joined through almost no resistance: the potentiometer gets hot and the board switches off. Unplug at once and put the middle leg on the analog pin.',
      tr: 'Ortadaki bacak 5 V’a ya da GND’ye, dıştakilerden biri pine bağlanmış. Düğme bir uca gelince 5 V ile GND arasında neredeyse hiç direnç kalmaz: potansiyometre ısınır, kart kapanır. USB kablosunu hemen çıkar ve ortadaki bacağı analog pine bağla.'
    },
    {
      en: 'The number jumps around and does not follow the knob. One of the outer legs has no contact. Small potentiometers have short legs: press them in firmly.',
      tr: 'Sayı zıplıyor, düğmeyi izlemiyor. Dıştaki bacaklardan biri temas etmiyordur. Küçük potansiyometrelerin bacakları kısadır: iyice bastır.'
    },
    {
      en: 'The value never reaches 0 or 1023 exactly, or it wavers by 1 or 2 at rest. That is normal. Treat everything below 5 as 0 and react only to changes of more than 3 or 4.',
      tr: 'Değer tam 0’a ya da 1023’e ulaşmıyor veya dururken 1–2 oynuyor. Bu normaldir. 5’in altını 0 say ve yalnızca 3–4’ten büyük değişimlere tepki ver.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'pot1', type: 'pot', at: 'bb:e5' },
      { id: 'r1', type: 'resistor', at: 'bb:b14', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d17', attrs: { color: 'yellow' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp3', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-pot-gnd', a: 'bb:a5', b: 'bb:bn5', color: 'black' },
      { id: 'w-pot-5v', a: 'bb:a7', b: 'bb:bp8', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:a6', color: 'white' },
      { id: 'w-pin', a: 'uno:9', b: 'bb:a14', color: 'yellow' },
      { id: 'w-led', a: 'bb:a18', b: 'bb:bn18', color: 'black' }
    ]),
    code: `const int KNOB_PIN = A0;
const int LED_PIN = 9;     // a pin with ~ can dim

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int position = analogRead(KNOB_PIN);   // 0 to 1023
  // analogWrite only knows 0 to 255
  int brightness = map(position, 0, 1023, 0, 255);
  analogWrite(LED_PIN, brightness);
  Serial.println(position);
  delay(50);
}
`,
    try: {
      en: 'Turn the knob: the light follows it from dark to full brightness.',
      tr: 'Düğmeyi çevir: ışık onu izler, karanlıktan tam parlaklığa kadar değişir.'
    },
    check: (sim, mem) => {
      const { b } = sim.state('led1'), { pos } = sim.state('pot1');
      if (pos < 0.1 && b < 0.2) mem.dark = true;
      return !!mem.dark && pos > 0.8 && b > 0.8;
    },
    script: {
      ms: 3500,
      actions: [0.35, 0.2, 0.05, 0.05, 0.2, 0.4, 0.6, 0.8, 0.95].map((value, i) => ({ at: 500 + i * 300, set: 'pot1', key: 'pos', value }))
    }
  }
};
