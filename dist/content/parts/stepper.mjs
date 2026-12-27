import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'stepper',
  what: {
    en: 'A motor that turns in fixed steps, 2048 for one turn of the shaft. By counting the steps, a sketch knows how far it has turned. The green board with the chip ULN2003 supplies the current.',
    tr: 'Belli adımlarla dönen bir motor; milin tam turu 2048 adımdır. Program adımları sayarak ne kadar döndüğünü bilir. Akımı ULN2003 çipli yeşil kart sağlar.'
  },
  how: [
    {
      en: 'Around a rotor with many magnetic poles lie four coils. Current through one or two of them pulls the rotor to a certain position. When the next coil takes over, the rotor moves on by one small step. If the order stays the same, it turns; in the reverse order it turns back.',
      tr: 'Çok sayıda manyetik kutbu olan bir rotorun çevresinde dört sargı vardır. Bir ya da iki sargıdan akım geçince rotor belli bir konuma çekilir. Sıra sonraki sargıya geçince rotor küçük bir adım ilerler. Sıra hep aynı gidince motor döner, ters sırada geri döner.'
    },
    {
      en: 'Inside, the rotor makes 32 steps per turn. Gears slow it down by about 64 to 1, so the shaft needs 32 × 64 = 2048 steps for one turn. One step is about 0.18°. Counted exactly, the gear ratio is 63.68, which makes 2038 steps; over many turns you notice this difference.',
      tr: 'İçerideki rotor bir turu 32 adımda yapar. Dişliler hızı yaklaşık 64’te bire düşürür; mil bir tur için 32 × 64 = 2048 adım ister. Bir adım yaklaşık 0,18°’dir. Tam hesapla dişli oranı 63,68’dir, bu da 2038 adım eder; fark ancak çok turda belli olur.'
    },
    {
      en: 'Each coil takes about 80 to 100 milliamps (mA), far more than the 20 mA of an Uno pin. The chip ULN2003 contains seven strong transistor switches. A pin only tells a switch “on” or “off”, and the current flows from the 5 volts (V) through the coil and the switch to GND (ground, 0 V). The four small lights show which coils are on.',
      tr: 'Her sargı yaklaşık 80–100 miliamper (mA) çeker, Uno pininin 20 mA’inin çok üstünde. ULN2003 çipinde yedi güçlü transistör anahtar vardır. Pin bir anahtara yalnızca “aç” ya da “kapat” der; akım 5 volttan (V) sargı ve anahtar üzerinden GND’ye (toprak, 0 V) akar. Dört küçük ışık hangi sargıların çalıştığını gösterir.'
    }
  ],
  pins: {
    'IN1': { en: 'Command for coil 1: HIGH switches it on.', tr: '1. sargının komutu: HIGH olunca akım geçer.' },
    'IN2': { en: 'Command for coil 2.', tr: '2. sargının komutu.' },
    'IN3': { en: 'Command for coil 3.', tr: '3. sargının komutu.' },
    'IN4': { en: 'Command for coil 4.', tr: '4. sargının komutu.' },
    'GND': { en: 'Ground, joined with GND of the Uno and of the motor supply. Marked −.', tr: 'Toprak; Uno’nun GND’siyle ve motor kaynağının toprağıyla birleşir. − ile işaretlidir.' },
    'VCC': { en: 'Supply of the motor, 5 V. Marked +.', tr: 'Motorun beslemesi, 5 V. + ile işaretlidir.' }
  },
  facts: [
    { k: { en: 'Steps per turn', tr: 'Bir turdaki adım' }, v: { en: '2048 (exactly about 2038)', tr: '2048 (tam hesapla yaklaşık 2038)' } },
    { k: { en: 'Highest speed', tr: 'En yüksek hız' }, v: { en: 'about 10 to 15 turns per minute', tr: 'dakikada yaklaşık 10–15 tur' } },
    { k: { en: 'Current', tr: 'Akım' }, v: { en: 'about 160 to 200 mA with two coils on, also at standstill', tr: 'iki sargı çalışırken yaklaşık 160–200 mA, dururken de' } },
    { k: { en: 'Force', tr: 'Kuvvet' }, v: { en: 'about 34 millinewton metres, enough to lift some 300 g at 1 cm from the shaft', tr: 'yaklaşık 34 milinewton metre; milden 1 cm uzakta 300 g kadar kaldırır' } }
  ],
  connect: {
    en: 'IN1 to IN4 go to four digital pins, for example 8, 9, 10 and 11. For a short experiment the 5V pin of the Uno can supply one motor. For anything longer use a separate 5 V supply and join its ground with GND of the Uno. In the sketch the order of the pins is 1, 3, 2, 4, because the library `Stepper` expects the coils that lie opposite each other as a pair.',
    tr: 'IN1–IN4, 8, 9, 10 ve 11 gibi dört dijital pine gider. Kısa bir deneyde tek motoru Uno’nun 5V pini besleyebilir. Daha uzun kullanımda ayrı bir 5 V kaynağı bağla ve onun toprağını Uno’nun GND’siyle birleştir. Programda pin sırası 1, 3, 2, 4’tür, çünkü `Stepper` kütüphanesi karşılıklı duran sargıları çift olarak ister.'
  },
  mistakes: [
    {
      en: 'The motor only trembles and hums. The order of the pins in the sketch is 1, 2, 3, 4. Write `Stepper motor(2048, 8, 10, 9, 11)` with the two middle ones swapped.',
      tr: 'Motor yalnızca titriyor ve vızıldıyor. Programdaki pin sırası 1, 2, 3, 4’tür. Ortadaki ikisini değiştirip `Stepper motor(2048, 8, 10, 9, 11)` yaz.'
    },
    {
      en: 'It does not turn at a high speed setting. The rotor needs time for each step. Stay at `setSpeed(10)`, at most about 15.',
      tr: 'Yüksek hız ayarında dönmüyor. Rotor her adım için zaman ister. `setSpeed(10)` kullan, en fazla 15’e çık.'
    },
    {
      en: 'The motor gets hot although it stands still. The last two coils stay on. Set all four pins to LOW after the movement; the gears then hold the shaft for light loads.',
      tr: 'Motor durduğu hâlde ısınıyor. Son iki sargı açık kalmıştır. Hareketten sonra dört pini de LOW yap; hafif yüklerde mili dişliler tutar.'
    },
    {
      en: 'The button does not react while the motor turns. `step()` returns only when all steps are done. Call it with a few steps at a time inside `loop()`.',
      tr: 'Motor dönerken buton tepki vermiyor. `step()`, bütün adımlar bitmeden geri dönmez. `loop()` içinde her seferinde birkaç adım attır.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('step1', 'stepper', 8, 'below'),
      { id: 'btn1', type: 'button', at: 'bb:e22' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sv', a: 'step1:VCC', b: 'bb:bp8', color: 'red' },
      { id: 'w-sg', a: 'step1:GND', b: 'bb:bn9', color: 'black' },
      { id: 'w-in4', a: 'uno:11', b: 'step1:IN4', color: 'yellow' },
      { id: 'w-in3', a: 'uno:10', b: 'step1:IN3', color: 'green' },
      { id: 'w-in2', a: 'uno:9', b: 'step1:IN2', color: 'blue' },
      { id: 'w-in1', a: 'uno:8', b: 'step1:IN1', color: 'purple' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a22', color: 'orange' },
      { id: 'w-bg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `#include <Stepper.h>

const int BUTTON_PIN = 2;
const int STEPS_PER_TURN = 2048;
const int IN1 = 8;
const int IN2 = 9;
const int IN3 = 10;
const int IN4 = 11;

// the library wants the coils in the order 1, 3, 2, 4
Stepper motor(STEPS_PER_TURN, IN1, IN3, IN2, IN4);

void coilsOff() {                    // otherwise the motor gets hot
  for (int pin = IN1; pin <= IN4; pin++) {
    digitalWrite(pin, LOW);
  }
}

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  motor.setSpeed(10);                // turns per minute
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    motor.step(STEPS_PER_TURN / 4);  // a quarter turn
    coilsOff();
  }
}
`,
    try: { en: 'Press the button: the shaft makes a quarter turn in 1.5 seconds and stops.', tr: 'Butona bas: mil 1,5 saniyede çeyrek tur atar ve durur.' },
    check: (sim, mem) => {
      const { angle, coils } = sim.state('step1');
      if (mem.start === undefined) mem.start = angle;
      const turned = Math.abs(angle - mem.start);
      if (turned > 20 && turned < 70 && coils.some(Boolean)) mem.moving = true;
      if (mem.moving && Math.abs(turned - 90) < 2 && !coils.some(Boolean)) mem.done = true;
      return !!mem.done;
    },
    script: { ms: 3500, actions: [{ at: 700, set: 'btn1', key: 'down', value: true }, { at: 1000, set: 'btn1', key: 'down', value: false }] }
  }
};
