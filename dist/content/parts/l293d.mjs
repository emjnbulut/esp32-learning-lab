import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'l293d',
  what: {
    en: 'The L293D drives two small motors, forwards and backwards. The board only gives commands; the current for the motors comes from a supply of its own.',
    tr: 'L293D iki küçük motoru ileri ve geri sürer. Kart yalnızca komut verir; motorların akımı ayrı bir kaynaktan gelir.'
  },
  how: [
    {
      en: 'Each output contains two transistor switches: the upper one joins it with the motor supply, the lower one with GND (ground, 0 volts). Input 1A at `HIGH` closes the upper switch of output 1Y, at `LOW` the lower one. The chip makes sure that both are never closed at once.',
      tr: 'Her çıkışta iki transistör anahtar vardır: üstteki çıkışı motor beslemesine, alttaki GND’ye (toprak, 0 volt) bağlar. 1A girişi `HIGH` olunca 1Y çıkışının üst anahtarı, `LOW` olunca alt anahtarı kapanır. Çip, ikisinin aynı anda kapanmasını engeller.'
    },
    {
      en: 'The motor sits between two outputs, 1Y and 2Y. If 1A is `HIGH` and 2A `LOW`, the current flows from 1Y through the motor to 2Y. If you exchange the two, it flows the other way and the motor turns the other way. Four switches around a motor like this are called an H-bridge.',
      tr: 'Motor iki çıkışın, 1Y ile 2Y’nin arasına bağlanır. 1A `HIGH`, 2A `LOW` ise akım 1Y’den motorun içinden geçip 2Y’ye akar. İkisini değiştirirsen akım ters yönde akar ve motor ters döner. Bir motorun çevresindeki bu dört anahtara H köprüsü denir.'
    },
    {
      en: 'EN12 switches both outputs on and off. With PWM (pulse-width modulation: `analogWrite` switches the pin 490 times per second) the motor gets current for only part of the time and turns more slowly. Built-in diodes catch the voltage peaks that the coils of the motor make when they are switched off.',
      tr: 'EN12 iki çıkışı birden açıp kapatır. PWM (darbe genişliği modülasyonu: `analogWrite` pini saniyede 490 kez açıp kapatır) ile motor zamanın yalnızca bir bölümünde akım alır ve daha yavaş döner. Motor bobinlerinin akım kesilince ürettiği gerilim darbelerini çipin içindeki diyotlar karşılar.'
    },
    {
      en: 'The transistors in this older design keep a lot for themselves: together about 2.6 volts (V) at 0.6 amperes (A). From a 9 V battery roughly 6.5 V reach the motor, and the rest turns into heat in the chip.',
      tr: 'Bu eski tasarımdaki transistörlerin üzerinde epey gerilim kalır: 0,6 amperde (A) ikisinde toplam yaklaşık 2,6 volt (V). 9 V pilden motora yaklaşık 6,5 V ulaşır, gerisi çipte ısıya dönüşür.'
    }
  ],
  pins: {
    'EN12': { en: 'Switches outputs 1Y and 2Y on. To a pin with ~ for the speed, or to 5 V.', tr: '1Y ve 2Y çıkışlarını açar. Hız için ~ işaretli bir pine, yoksa 5 V’a bağlanır.' },
    '1A': { en: 'Command for output 1Y.', tr: '1Y çıkışının komutu.' },
    '1Y': { en: 'Output 1: one wire of the first motor.', tr: 'Çıkış 1: birinci motorun bir ucu.' },
    'GND.1': { en: 'Ground. All four GND legs also carry the heat out of the chip.', tr: 'Toprak. Dört GND bacağı aynı zamanda çipin ısısını dışarı taşır.' },
    'GND.2': { en: 'Ground, joined inside with the other GND legs.', tr: 'Toprak, içeride diğer GND bacaklarıyla birleşik.' },
    '2Y': { en: 'Output 2: the other wire of the first motor.', tr: 'Çıkış 2: birinci motorun diğer ucu.' },
    '2A': { en: 'Command for output 2Y.', tr: '2Y çıkışının komutu.' },
    'VCC2': { en: 'Supply of the motors, 4.5 to 36 V. The plus of the battery goes here.', tr: 'Motorların beslemesi, 4,5–36 V. Pilin artısı buraya bağlanır.' },
    'EN34': { en: 'Switches outputs 3Y and 4Y on. For the second motor.', tr: '3Y ve 4Y çıkışlarını açar. İkinci motor için.' },
    '3A': { en: 'Command for output 3Y.', tr: '3Y çıkışının komutu.' },
    '3Y': { en: 'Output 3: one wire of the second motor.', tr: 'Çıkış 3: ikinci motorun bir ucu.' },
    'GND.3': { en: 'Ground.', tr: 'Toprak.' },
    'GND.4': { en: 'Ground.', tr: 'Toprak.' },
    '4Y': { en: 'Output 4: the other wire of the second motor.', tr: 'Çıkış 4: ikinci motorun diğer ucu.' },
    '4A': { en: 'Command for output 4Y.', tr: '4Y çıkışının komutu.' },
    'VCC1': { en: 'Supply of the logic, always 5 V from the board.', tr: 'Mantık bölümünün beslemesi, her zaman karttan 5 V.' }
  },
  facts: [
    { k: { en: 'Current per motor', tr: 'Motor başına akım' }, v: { en: '0.6 A, for a moment 1.2 A', tr: '0,6 A, kısa süre için 1,2 A' } },
    { k: { en: 'Motor supply', tr: 'Motor beslemesi' }, v: { en: '4.5 to 36 V', tr: '4,5–36 V' } },
    { k: { en: 'Voltage lost in the chip', tr: 'Çipte kaybolan gerilim' }, v: { en: 'about 2.6 V at 0.6 A', tr: '0,6 A’de yaklaşık 2,6 V' } },
    { k: { en: 'Motors', tr: 'Motor sayısı' }, v: { en: 'two in both directions', tr: 'iki yönde dönen iki motor' } }
  ],
  connect: {
    en: 'VCC1 → 5 V of the Uno, VCC2 → plus of the battery, minus of the battery and all GND legs → GND of the Uno. EN12 → a pin with ~, 1A and 2A → any two pins, 1Y and 2Y → the motor. The 9 V go only to VCC2: at VCC1 or on the 5 V rail they would destroy the chip and the board. The legs of the second motor may stay free.',
    tr: 'VCC1 → Uno’nun 5 V’u, VCC2 → pilin artısı, pilin eksisi ve bütün GND bacakları → Uno’nun GND’si. EN12 → ~ işaretli bir pin, 1A ve 2A → herhangi iki pin, 1Y ve 2Y → motor. 9 V yalnızca VCC2’ye gider: VCC1’e ya da 5 V taşıyan + rayına bağlanırsa çip ve kart bozulur. İkinci motorun bacakları boş kalabilir.'
  },
  mistakes: [
    {
      en: 'The motor does not move, although the sketch is right. EN12 is not connected or `LOW`. Without it both outputs stay off.',
      tr: 'Program doğru olduğu hâlde motor dönmüyor. EN12 bağlı değildir ya da `LOW`’dur. O olmadan iki çıkış da kapalı kalır.'
    },
    {
      en: 'The motor hums or stops at once. A 9 V block battery delivers only a few hundred milliamps and gets weak quickly. Take four AA cells with 6 V in total for motors that run longer.',
      tr: 'Motor uğulduyor ya da hemen duruyor. 9 V’luk blok pil yalnızca birkaç yüz miliamper verir ve çabuk zayıflar. Uzun süre çalışacak motorlar için toplam 6 V eden dört kalem pil kullan.'
    },
    {
      en: 'The board restarts when the motor starts. The motor takes its current from the 5V pin. Give VCC2 its own supply and join only the grounds.',
      tr: 'Motor kalkınca kart yeniden başlıyor. Motor akımını 5V pininden alıyordur. VCC2’ye ayrı bir kaynak bağla, yalnızca toprakları birleştir.'
    },
    {
      en: 'The chip gets too hot to touch. The motor needs more than 0.6 A, or it is blocked. Use a stronger driver for bigger motors.',
      tr: 'Çip dokunulamayacak kadar ısınıyor. Motor 0,6 A’den fazla çekiyordur ya da sıkışmıştır. Daha büyük motorlar için daha güçlü bir sürücü kullan.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'pot1', type: 'pot', at: 'bb:e4' },
      { id: 'ic1', type: 'l293d', at: 'bb:f14' },
      mat('motor1', 'motor', 13, 'below', { y: 300 }),
      mat('bat1', 'battery9v', 27, 'below')
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn2', color: 'black' },
      { id: 'w-pot-gnd', a: 'bb:a4', b: 'bb:bn4', color: 'black' },
      { id: 'w-pot-5v', a: 'bb:a6', b: 'bb:bp6', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:a5', color: 'white' },
      { id: 'w-logic', a: 'bb:bp10', b: 'bb:j14', color: 'red' },
      { id: 'w-enable', a: 'uno:9', b: 'bb:b14', color: 'yellow' },
      { id: 'w-1a', a: 'uno:8', b: 'bb:b15', color: 'green' },
      { id: 'w-2a', a: 'uno:7', b: 'bb:b20', color: 'blue' },
      { id: 'w-chip-gnd', a: 'bb:a17', b: 'bb:bn17', color: 'black' },
      { id: 'w-chip-gnd2', a: 'bb:a18', b: 'bb:bn18', color: 'black' },
      { id: 'w-motor-plus', a: 'motor1:+', b: 'bb:a16', color: 'purple' },
      { id: 'w-motor-minus', a: 'motor1:-', b: 'bb:a19', color: 'gray' },
      { id: 'w-bat-plus', a: 'bat1:+', b: 'bb:a21', color: 'orange' },
      { id: 'w-bat-minus', a: 'bat1:-', b: 'bb:bn26', color: 'black' }
    ]),
    code: `const int KNOB_PIN = A0;
const int SPEED_PIN = 9;     // EN12, a pin with ~
const int FORWARD_PIN = 8;   // 1A
const int BACK_PIN = 7;      // 2A
const int REST = 100;        // around the middle the motor stops
const int MAX_SPEED = 200;   // of 255: about 5 V for the motor

void setup() {
  pinMode(SPEED_PIN, OUTPUT);
  pinMode(FORWARD_PIN, OUTPUT);
  pinMode(BACK_PIN, OUTPUT);
}

void loop() {
  int offset = analogRead(KNOB_PIN) - 512;   // the middle is 0
  int speed = map(abs(offset), 0, 512, 0, MAX_SPEED);
  if (abs(offset) < REST) speed = 0;
  digitalWrite(FORWARD_PIN, offset > 0);
  digitalWrite(BACK_PIN, offset < 0);
  analogWrite(SPEED_PIN, speed);
}
`,
    try: {
      en: 'Turn the knob to the right: the fan speeds up. Back in the middle it stops, and to the left it turns the other way.',
      tr: 'Düğmeyi sağa çevir: pervane hızlanır. Ortaya getirince durur, sola çevirince ters yönde döner.'
    },
    check: (sim, mem) => {
      const { speed } = sim.state('motor1'), { pos } = sim.state('pot1');
      if (pos > 0.9 && speed > 0.4) mem.right = true;
      if (mem.right && Math.abs(pos - 0.5) < 0.05 && Math.abs(speed) < 0.03) mem.stopped = true;
      return !!mem.stopped && pos < 0.1 && speed < -0.4;
    },
    script: { ms: 6000, actions: [[500, 0.7], [900, 0.95], [2400, 0.7], [2600, 0.5], [4000, 0.3], [4300, 0.05]].map(([at, value]) => ({ at, set: 'pot1', key: 'pos', value })) }
  }
};
