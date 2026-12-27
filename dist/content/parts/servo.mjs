import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'servo',
  what: {
    en: 'A small motor that goes to an angle you choose and holds it. The SG90 covers 0 to 180 degrees.',
    tr: 'Seçtiğin açıya giden ve orada duran küçük bir motor. SG90, 0 ile 180 derece arasında döner.'
  },
  how: [
    {
      en: 'In the case work a small motor, a train of gears, a potentiometer and a control chip. The gears make the fast motor slow and strong. The potentiometer, a resistor with a sliding contact, turns together with the output shaft, so its voltage tells the chip the present angle.',
      tr: 'Kutunun içinde küçük bir motor, bir dizi dişli, bir potansiyometre ve bir kontrol çipi vardır. Dişliler hızlı motoru yavaşlatır ve güçlendirir. Potansiyometre, yani kayan kontaklı direnç, çıkış miliyle birlikte döner; üzerindeki gerilim çipe o anki açıyı bildirir.'
    },
    {
      en: 'The chip compares the present angle with the wanted one. If they differ, it lets the motor run in the right direction; if they are equal, it stops the motor. When you push the arm by hand, the angle changes and the motor pushes back. This is called closed-loop control.',
      tr: 'Çip, o anki açıyı istenen açıyla karşılaştırır. Fark varsa motoru doğru yöne çalıştırır, fark kalmayınca durdurur. Kolu elinle itersen açı değişir ve motor karşı koyar. Buna kapalı çevrim kontrol denir.'
    },
    {
      en: 'The wanted angle comes as a pulse on the signal wire, 50 times per second. Only its length counts: about 0.5 milliseconds (ms) mean 0°, 1.5 ms mean 90° and 2.4 ms mean 180°. The library `Servo` produces these pulses in the background.',
      tr: 'İstenen açı, sinyal kablosundan saniyede 50 kez gelen bir darbeyle bildirilir. Önemli olan yalnızca darbenin süresidir: yaklaşık 0,5 milisaniye (ms) 0°, 1,5 ms 90°, 2,4 ms 180° demektir. Bu darbeleri arka planda `Servo` kütüphanesi üretir.'
    }
  ],
  pins: {
    'GND': { en: 'Ground, the 0 volt point. The brown or black wire.', tr: 'Toprak, yani 0 volt noktası. Kahverengi ya da siyah kablo.' },
    'V+': { en: 'Supply, 4.8 to 6 volts (V). The red wire in the middle. Never from a digital pin.', tr: 'Besleme, 4,8–6 volt (V). Ortadaki kırmızı kablo. Asla dijital pinden besleme.' },
    'SIG': { en: 'Signal with the angle pulses. The orange, yellow or white wire. Goes to a digital pin.', tr: 'Açı darbelerinin geldiği sinyal. Turuncu, sarı ya da beyaz kablo. Dijital bir pine gider.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '4.8 to 6 V', tr: '4,8–6 V' } },
    { k: { en: 'Current', tr: 'Akım' }, v: { en: 'about 10 milliamps (mA) at rest, 100 to 250 mA while turning, up to about 650 mA when blocked', tr: 'dururken yaklaşık 10 miliamper (mA), dönerken 100–250 mA, sıkışınca yaklaşık 650 mA’e kadar' } },
    { k: { en: 'Speed', tr: 'Hız' }, v: { en: 'about 0.1 seconds for 60° without load', tr: 'yüksüzken 60° için yaklaşık 0,1 saniye' } },
    { k: { en: 'Force', tr: 'Kuvvet' }, v: { en: 'lifts about 1.8 kg at 1 cm from the shaft, or 180 g at 10 cm', tr: 'milden 1 cm uzakta yaklaşık 1,8 kg, 10 cm uzakta 180 g kaldırır' } }
  ],
  connect: {
    en: 'Red goes to 5V, brown to GND and orange to a digital pin, for example 9. One small servo without load runs from the 5V pin of the Uno. For two or more, or if it has to lift something, use a separate supply of 5 to 6 V and join its ground with GND of the Uno. A pin gives only 20 mA, so it may carry the signal but never the supply.',
    tr: 'Kırmızı 5V’a, kahverengi GND’ye, turuncu da 9 gibi bir dijital pine gider. Yük taşımayan tek bir küçük servo Uno’nun 5V pininden çalışır. İki ya da daha fazla servo varsa ya da servo bir şey kaldıracaksa 5–6 V’luk ayrı bir kaynak kullan ve onun toprağını Uno’nun GND’siyle birleştir. Bir pin yalnızca 20 mA verir; sinyali taşıyabilir ama servoyu asla besleyemez.'
  },
  mistakes: [
    {
      en: 'The Uno restarts or the servo trembles when it starts to move. The starting current pulls the 5 V down. Use a separate supply, or put a capacitor of 470 microfarads (µF) between 5 V and GND close to the servo.',
      tr: 'Servo harekete geçince Uno yeniden başlıyor ya da servo titriyor. Kalkış akımı 5 V’u düşürüyordur. Ayrı kaynak kullan ya da servonun yakınında 5 V ile GND arasına 470 mikrofaradlık (µF) bir kondansatör koy.'
    },
    {
      en: 'It hums at 0° or 180° and gets warm. It pushes against its mechanical stop. Stay between about 5° and 175°.',
      tr: '0° ya da 180°’de vızıldıyor ve ısınıyor. Mekanik sınırına dayanmıştır. Yaklaşık 5° ile 175° arasında kal.'
    },
    {
      en: '`analogWrite` on pins 9 and 10 no longer works. The `Servo` library takes over the timer of these two pins. Dim your light with pin 3, 5, 6 or 11.',
      tr: '9 ve 10 numaralı pinlerde `analogWrite` artık çalışmıyor. `Servo` kütüphanesi bu iki pinin zamanlayıcısını kullanır. Işığını 3, 5, 6 ya da 11 ile kıs.'
    },
    {
      en: 'You turn the arm by hand while it is powered, and it cracks. The gears are made of plastic. Set the angle with the sketch, then put the arm on.',
      tr: 'Servo çalışırken kolu elinle çeviriyorsun, çıtırtı geliyor. Dişliler plastiktir, kırılabilir. Önce açıyı programla ayarla, kolu sonra tak.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('servo1', 'servo', 9, 'below'),
      { id: 'pot1', type: 'pot', at: 'bb:d20' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sig', a: 'uno:9', b: 'servo1:SIG', color: 'orange' },
      { id: 'w-sv', a: 'servo1:V+', b: 'bb:bp10', color: 'red' },
      { id: 'w-sg', a: 'servo1:GND', b: 'bb:bn11', color: 'black' },
      { id: 'w-pg', a: 'bb:a20', b: 'bb:bn20', color: 'black' },
      { id: 'w-pv', a: 'bb:a22', b: 'bb:bp22', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:b21', color: 'green' }
    ]),
    code: `#include <Servo.h>

const int POT_PIN = A0;
const int SERVO_PIN = 9;

Servo arm;

void setup() {
  arm.attach(SERVO_PIN);
}

void loop() {
  int value = analogRead(POT_PIN);
  int angle = map(value, 0, 1023, 5, 175);   // not into the stops
  arm.write(angle);
  delay(15);                                 // time to follow
}
`,
    try: { en: 'Turn the knob: the arm follows it from one side to the other.', tr: 'Düğmeyi çevir: kol bir uçtan öteki uca düğmeyi izler.' },
    check: (sim, mem) => {
      const { angle } = sim.state('servo1'), { pos } = sim.state('pot1');
      if (pos < 0.1 && angle < 25) mem.low = true;
      if (mem.low && pos > 0.9 && angle > 155) mem.high = true;
      return !!mem.high;
    },
    script: { ms: 3500, actions: [{ at: 700, set: 'pot1', key: 'pos', value: 0.05 }, { at: 2000, set: 'pot1', key: 'pos', value: 0.95 }] }
  }
};
