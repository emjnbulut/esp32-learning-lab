import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'motor',
  what: {
    en: 'A small motor for direct current (DC): connect a battery and it spins. More voltage makes it faster, and swapped wires turn it the other way.',
    tr: 'Doğru akımla (DC) çalışan küçük bir motor: pili bağla, döner. Gerilim arttıkça hızlanır, kabloları değiştirirsen ters yöne döner.'
  },
  how: [
    {
      en: 'Two curved magnets sit in the metal case. Between them turns the rotor, an iron core with coils of copper wire. Current through a coil makes it a magnet, and the fixed magnets pull and push it round.',
      tr: 'Metal kutunun içinde iki kavisli mıknatıs vardır. Aralarında rotor, yani bakır tel sarılı demir çekirdek döner. Sargıdan akım geçince o da mıknatıs olur; sabit mıknatıslar onu çekip iterek döndürür.'
    },
    {
      en: 'So that it does not stop after half a turn, the current has to change its direction at the right moment. Two brushes slide on a ring that is divided into segments, the commutator, and feed the next coil in each position. The tiny sparks there disturb sensitive circuits.',
      tr: 'Rotorun yarım turda takılmaması için akımın doğru anda yön değiştirmesi gerekir. İki fırça, dilimlere ayrılmış bir halkanın (komütatör) üstünde kayar ve her konumda sıradaki sargıyı besler. Oradaki minik kıvılcımlar hassas devreleri rahatsız eder.'
    },
    {
      en: 'A turning motor also works as a generator: it produces a voltage against the supply. That is why it takes little current when it spins freely, about 70 milliamps (mA). When it starts or is held, this voltage is missing, and only the few ohms of the wire limit the current: 500 to 800 mA, with some types over 2 amps (A).',
      tr: 'Dönen motor aynı zamanda jeneratör gibi çalışır: beslemeye karşı bir gerilim üretir. Bu yüzden boşta dönerken az akım çeker, yaklaşık 70 miliamper (mA). Kalkarken ya da sıkışınca bu gerilim yoktur; akımı yalnızca telin birkaç ohm’luk direnci sınırlar: 500–800 mA, bazı tiplerde 2 amperin (A) üstü.'
    },
    {
      en: 'An Uno pin gives 20 mA. So a driver such as the L293D stands between them: the pins only give the commands, and the current comes from a separate battery. The speed is set by switching the current on and off about 490 times per second, called PWM (pulse width modulation).',
      tr: 'Uno’nun bir pini 20 mA verir. Bu yüzden araya L293D gibi bir sürücü girer: pinler yalnızca komut verir, akım ayrı bir pilden gelir. Hız, akımı saniyede yaklaşık 490 kez açıp kapatarak ayarlanır; buna PWM (darbe genişlik modülasyonu) denir.'
    }
  ],
  pins: {
    '-': { en: 'One of the two wires. If it goes to minus, the motor turns in its usual direction.', tr: 'İki kablodan biri. Eksiye bağlanırsa motor alışılmış yönde döner.' },
    '+': { en: 'The other wire. Swap the two and the motor turns the other way; nothing breaks.', tr: 'Öteki kablo. İkisini değiştirirsen motor ters döner, bir şey bozulmaz.' }
  },
  facts: [
    { k: { en: 'Voltage', tr: 'Gerilim' }, v: { en: '3 to 6 volts (V) for the common small type', tr: 'yaygın küçük tipte 3–6 volt (V)' } },
    { k: { en: 'Current while spinning freely', tr: 'Boşta dönerken akım' }, v: { en: 'about 70 mA', tr: 'yaklaşık 70 mA' } },
    { k: { en: 'Current when blocked', tr: 'Sıkışınca akım' }, v: { en: '500 to 800 mA at 6 V, some types over 2 A', tr: '6 V’ta 500–800 mA, bazı tiplerde 2 A’in üstü' } },
    { k: { en: 'From an Uno pin', tr: 'Uno pininden' }, v: { en: 'never', tr: 'asla' } }
  ],
  connect: {
    en: 'Put the motor on the outputs 1Y and 2Y of an L293D. The supply of the motor goes to VCC2, the 5 V of the Uno to VCC1. The minus side of the battery and GND (ground, 0 V) of the Uno must be joined, otherwise the commands have no return path. The driver keeps about 2.5 V for itself, so of 9 V about 6.5 V reach the motor.',
    tr: 'Motoru bir L293D’nin 1Y ve 2Y çıkışlarına bağla. Motorun beslemesi VCC2’ye, Uno’nun 5 V’u VCC1’e gider. Pilin eksisi ile Uno’nun GND’si (toprak, 0 V) birleşmelidir, yoksa komutların dönüş yolu olmaz. Sürücü yaklaşık 2,5 V’u kendinde harcar; 9 V’un yaklaşık 6,5 V’u motora ulaşır.'
  },
  mistakes: [
    {
      en: 'The motor hangs on a pin of the Uno. It does not turn, and the pin has to carry far more than 20 mA. That can destroy the chip. Always put a driver or a transistor with a diode in between.',
      tr: 'Motor doğrudan Uno’nun pinine bağlı. Dönmez ve pin 20 mA’in çok üstünde akım taşımak zorunda kalır. Bu, çipi bozabilir. Araya her zaman bir sürücü ya da diyotlu bir transistör koy.'
    },
    {
      en: 'The motor hums but does not start. At a low PWM value the average voltage is too small to overcome friction. Start with a value of at least 80 to 100, and push the fan once to test it.',
      tr: 'Motor vızıldıyor ama dönmüyor. Düşük PWM değerinde ortalama gerilim sürtünmeyi yenmeye yetmez. En az 80–100 ile başla; denemek için pervaneyi bir kez elinle it.'
    },
    {
      en: 'The Uno restarts whenever the motor starts. Both share one supply, and the starting current pulls it down. Give the motor its own battery and solder a capacitor of 100 nanofarads (nF) across its two contacts.',
      tr: 'Motor her kalktığında Uno yeniden başlıyor. İkisi aynı beslemeyi paylaşıyordur ve kalkış akımı gerilimi düşürüyordur. Motora ayrı pil ver ve iki ucu arasına 100 nanofaradlık (nF) bir kondansatör lehimle.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'ic1', type: 'l293d', at: 'bb:f10' },
      mat('m1', 'motor', 9, 'below'),
      mat('bat1', 'battery9v', 22, 'below'),
      { id: 'pot1', type: 'pot', at: 'bb:g22' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:tn3', color: 'black' },
      { id: 'w-gnd2', a: 'uno:GND.2', b: 'bb:bn3', color: 'black' },
      { id: 'w-v1', a: 'bb:j10', b: 'bb:tp10', color: 'red' },
      { id: 'w-g3', a: 'bb:j14', b: 'bb:tn14', color: 'black' },
      { id: 'w-g1', a: 'bb:a14', b: 'bb:bn14', color: 'black' },
      { id: 'w-en', a: 'uno:5', b: 'bb:c10', color: 'yellow' },
      { id: 'w-1a', a: 'uno:7', b: 'bb:b11', color: 'green' },
      { id: 'w-2a', a: 'uno:8', b: 'bb:c16', color: 'blue' },
      { id: 'w-mp', a: 'm1:+', b: 'bb:a12', color: 'red' },
      { id: 'w-mm', a: 'm1:-', b: 'bb:a15', color: 'black' },
      { id: 'w-bp', a: 'bat1:+', b: 'bb:a17', color: 'red' },
      { id: 'w-bm', a: 'bat1:-', b: 'bb:bn20', color: 'black' },
      { id: 'w-pg', a: 'bb:j22', b: 'bb:tn22', color: 'black' },
      { id: 'w-pv', a: 'bb:j24', b: 'bb:tp24', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:h23', color: 'orange' }
    ]),
    code: `const int POT_PIN = A0;
const int SPEED_PIN = 5;       // EN12, a pin with ~
const int FORWARD_PIN = 7;     // 1A
const int BACKWARD_PIN = 8;    // 2A
const int MAX_SPEED = 200;     // of 255, spares a 6 V motor on 9 V
const int DEAD_ZONE = 50;      // too slow to turn: better stop

void setup() {
  pinMode(SPEED_PIN, OUTPUT);
  pinMode(FORWARD_PIN, OUTPUT);
  pinMode(BACKWARD_PIN, OUTPUT);
}

void loop() {
  int value = analogRead(POT_PIN);
  int speed = map(value, 0, 1023, -MAX_SPEED, MAX_SPEED);
  if (abs(speed) < DEAD_ZONE) {
    speed = 0;
  }
  digitalWrite(FORWARD_PIN, speed > 0 ? HIGH : LOW);
  digitalWrite(BACKWARD_PIN, speed < 0 ? HIGH : LOW);
  analogWrite(SPEED_PIN, abs(speed));
  delay(20);
}
`,
    try: { en: 'Turn the knob away from the middle: the fan speeds up, to the other side it turns the other way.', tr: 'Düğmeyi ortadan uzağa çevir: pervane hızlanır, öteki tarafa çevirince ters yöne döner.' },
    check: (sim, mem) => {
      const { speed } = sim.state('m1'), { pos } = sim.state('pot1');
      if (pos > 0.9 && speed > 0.3) mem.forward = true;
      if (mem.forward && pos < 0.1 && speed < -0.3) mem.backward = true;
      if (mem.backward && Math.abs(pos - 0.5) < 0.05 && Math.abs(speed) < 0.03) mem.stop = true;
      return !!mem.stop;
    },
    script: { ms: 5000, actions: [{ at: 700, set: 'pot1', key: 'pos', value: 1 }, { at: 2000, set: 'pot1', key: 'pos', value: 0 }, { at: 3300, set: 'pot1', key: 'pos', value: 0.5 }] }
  }
};
