import { D, UNO, BB } from '../kit.mjs';

// Q1 to Q7 sit on one side of the chip. The nearest output feeds the nearest light, so the wires do not cross.
const LIGHTS = [['q7', 'd7', 'd', 10, 'white'], ['q6', 'c6', 'c', 13, 'blue'], ['q5', 'b5', 'b', 16, 'green'], ['q4', 'a4', 'b', 19, 'yellow'],
  ['q3', 'a3', 'b', 22, 'orange'], ['q2', 'a2', 'b', 25, 'purple'], ['q1', 'a1', 'b', 28, 'gray']];

export default {
  type: 'shift595',
  what: {
    en: 'The 74HC595 gives your board eight more outputs and needs only three pins for them. It takes the eight values one after the other and then shows them all at once.',
    tr: '74HC595, kartına sekiz çıkış daha kazandırır ve bunun için yalnızca üç pin ister. Sekiz değeri arka arkaya alır, sonra hepsini aynı anda gösterir.'
  },
  how: [
    {
      en: 'Inside lie eight storage places in a row; each keeps one bit, a 0 or a 1. When the clock pin SHCP goes from `LOW` to `HIGH`, every bit moves one place further, and the first place takes over the value that is on DS at this moment. After eight clock pulses a whole byte (eight bits) is inside.',
      tr: 'İçinde yan yana sekiz saklama yeri vardır; her biri bir bit, yani 0 ya da 1 tutar. Saat pini SHCP `LOW`’dan `HIGH`’a geçince her bit bir yer ilerler, ilk yer de o anda DS’de bulunan değeri alır. Sekiz saat darbesinden sonra bir bayt (sekiz bit) içeride olur.'
    },
    {
      en: 'During the shifting the outputs stay as they were. Only when the pin STCP goes to `HIGH` does the chip copy all eight places to the outputs Q0 to Q7. Without this second row of storage you would see the values running through.',
      tr: 'Kaydırma sırasında çıkışlar değişmez. Çip sekiz yeri ancak STCP pini `HIGH` olunca Q0–Q7 çıkışlarına kopyalar. Bu ikinci saklama sırası olmasaydı değerlerin çıkışlardan akıp geçtiğini görürdün.'
    },
    {
      en: '`shiftOut` does the eight pulses for you. It takes about 0.1 milliseconds (ms) on the Uno. The bit that falls out at the end appears at Q7S. Connect it to DS of a second chip and the same three pins control 16 outputs.',
      tr: 'Sekiz darbeyi senin yerine `shiftOut` yapar; Uno’da yaklaşık 0,1 milisaniye (ms) sürer. Sondan taşan bit Q7S’de görünür. Q7S’yi ikinci bir çipin DS’sine bağlarsan aynı üç pin 16 çıkışı yönetir.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply, 2 to 6 volts (V); 5 V on the Uno. The first leg on the side of DS, next to the notch.', tr: 'Besleme, 2–6 volt (V); Uno’da 5 V. DS’nin olduğu sıranın çentik yanındaki ilk bacağı.' },
    'Q0': { en: 'Output 0. It is the only one on this side.', tr: 'Çıkış 0. Bu sıradaki tek çıkış budur.' },
    'DS': { en: 'Data: the next bit waits here.', tr: 'Veri: sıradaki bit burada bekler.' },
    'OE': { en: 'Switches the outputs off when it is `HIGH`. Goes to GND (ground, 0 V).', tr: '`HIGH` olunca çıkışları kapatır. GND’ye (toprak, 0 V) bağlanır.' },
    'STCP': { en: 'Storage clock (latch): `LOW` → `HIGH` copies the eight bits to the outputs.', tr: 'Saklama saati (latch): `LOW` → `HIGH` geçişinde sekiz biti çıkışlara kopyalar.' },
    'SHCP': { en: 'Shift clock: `LOW` → `HIGH` moves all bits one place further.', tr: 'Kaydırma saati: `LOW` → `HIGH` geçişinde bütün bitleri bir yer ilerletir.' },
    'MR': { en: 'Clears the storage when it is `LOW`. Goes to 5 V.', tr: '`LOW` olunca saklananları siler. 5 V’a bağlanır.' },
    'Q7S': { en: 'Serial output for DS of the next chip. May stay free.', tr: 'Sonraki çipin DS’sine giden seri çıkış. Boş kalabilir.' },
    'Q1': { en: 'Output 1, the leg next to the notch.', tr: 'Çıkış 1, çentiğin yanındaki bacak.' },
    'Q2': { en: 'Output 2.', tr: 'Çıkış 2.' },
    'Q3': { en: 'Output 3.', tr: 'Çıkış 3.' },
    'Q4': { en: 'Output 4.', tr: 'Çıkış 4.' },
    'Q5': { en: 'Output 5.', tr: 'Çıkış 5.' },
    'Q6': { en: 'Output 6.', tr: 'Çıkış 6.' },
    'Q7': { en: 'Output 7.', tr: 'Çıkış 7.' },
    'GND': { en: 'Ground (0 V).', tr: 'Toprak (0 V).' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '2 to 6 V', tr: '2–6 V' } },
    { k: { en: 'Current of all outputs together', tr: 'Bütün çıkışların toplam akımı' }, v: { en: 'at most 70 milliamps (mA)', tr: 'en fazla 70 miliamper (mA)' } },
    { k: { en: 'Per output', tr: 'Çıkış başına' }, v: { en: 'plan with 6 to 8 mA; the absolute limit is 35 mA', tr: '6–8 mA ile hesapla; mutlak sınır 35 mA’dir' } },
    { k: { en: 'Pins of the board', tr: 'Karttan aldığı pin' }, v: { en: '3, also for several chips in a row', tr: '3; arka arkaya bağlı birkaç çip için de aynı' } }
  ],
  connect: {
    en: 'VCC and MR → 5 V, GND and OE → GND, DS, STCP and SHCP → any three pins. Each LED (light-emitting diode) at an output gets its own resistor of 470 ohms (Ω): then about 6 mA flow, and all eight together stay below 70 mA. The chip cannot drive motors. A capacitor of 0.1 microfarads (µF) between VCC and GND, close to the chip, prevents wrong bits.',
    tr: 'VCC ve MR → 5 V, GND ve OE → GND, DS, STCP ve SHCP → herhangi üç pin. Çıkışlara bağlanan her LED (ışık yayan diyot) kendi 470 ohm’luk (Ω) direncini alır: böylece yaklaşık 6 mA akar ve sekizi birlikte 70 mA’in altında kalır. Bu çip motor süremez. VCC ile GND arasına, çipin yakınına konan 0,1 mikrofaradlık (µF) bir kondansatör hatalı bitleri önler.'
  },
  mistakes: [
    {
      en: 'All lights stay dark or flicker when you touch the chip. OE or MR is not connected and floats. OE has to go to GND, MR to 5 V.',
      tr: 'Hiçbir ışık yanmıyor ya da çipe dokununca titriyor. OE ya da MR bağlı değildir ve boşta kalmıştır. OE GND’ye, MR 5 V’a bağlanmalı.'
    },
    {
      en: 'The lights come on in the reverse order. `shiftOut` sends the byte from the other end. Exchange `MSBFIRST` (most significant bit first) and `LSBFIRST` (least significant bit first).',
      tr: 'Işıklar ters sırayla yanıyor. `shiftOut` baytı öbür ucundan gönderiyordur. `MSBFIRST` (önce en büyük bit) ile `LSBFIRST` (önce en küçük bit) sözcüklerini değiştir.'
    },
    {
      en: 'The chip is turned around and gets hot. 5 V and GND are then swapped. Unplug at once. The notch, seen as in the picture, points to the left.',
      tr: 'Çip ters takılmış ve ısınıyor. O zaman 5 V ile GND yer değiştirmiş olur. Beslemeyi hemen kes. Resimdeki gibi bakınca çentik sola gelir.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'ic1', type: 'shift595', at: 'bb:f1' },
      { id: 'sw1', type: 'slideswitch', at: 'bb:h20' },
      ...LIGHTS.flatMap(([q, , , col]) => [
        { id: 'led-' + q, type: 'led', at: 'bb:e' + col, attrs: { color: 'red' } },
        { id: 'r-' + q, type: 'resistor', at: 'bb:a' + (col + 1), rot: 90, attrs: { ohms: 470 } }
      ])
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn2', color: 'black' },
      { id: 'w-gnd-top', a: 'uno:GND.2', b: 'bb:tn2', color: 'black' },
      { id: 'w-5v', a: 'uno:5V', b: 'bb:tp3', color: 'red' },
      { id: 'w-vcc', a: 'bb:j1', b: 'bb:tp2', color: 'red' },
      { id: 'w-oe', a: 'bb:j4', b: 'bb:tn4', color: 'black' },
      { id: 'w-mr', a: 'bb:j7', b: 'bb:tp8', color: 'red' },
      { id: 'w-chip-gnd', a: 'bb:a8', b: 'bb:bn8', color: 'black' },
      { id: 'w-data', a: 'uno:8', b: 'bb:g3', color: 'green' },
      { id: 'w-latch', a: 'uno:9', b: 'bb:g5', color: 'yellow' },
      { id: 'w-clock', a: 'uno:10', b: 'bb:g6', color: 'orange' },
      { id: 'w-sw', a: 'uno:2', b: 'bb:f21', color: 'blue' },
      { id: 'w-sw-gnd', a: 'bb:j20', b: 'bb:tn20', color: 'black' },
      ...LIGHTS.map(([q, from, row, col, color]) => ({ id: 'w-' + q, a: 'bb:' + from, b: 'bb:' + row + col, color }))
    ]),
    code: `const int SWITCH_PIN = 2;
const int DATA_PIN = 8;     // DS
const int LATCH_PIN = 9;    // STCP
const int CLOCK_PIN = 10;   // SHCP
const int STEP_MS = 120;
int lit = 1;                // the output that is on, Q1 to Q7

void setup() {
  pinMode(SWITCH_PIN, INPUT_PULLUP);
  pinMode(DATA_PIN, OUTPUT);
  pinMode(LATCH_PIN, OUTPUT);
  pinMode(CLOCK_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(SWITCH_PIN) == LOW) lit = lit + 1;
  else lit = lit - 1;
  if (lit > 7) lit = 1;     // after the last light the first
  if (lit < 1) lit = 7;
  digitalWrite(LATCH_PIN, LOW);
  // 1 << lit is a byte with a single 1 at place number lit
  shiftOut(DATA_PIN, CLOCK_PIN, MSBFIRST, 1 << lit);
  digitalWrite(LATCH_PIN, HIGH);       // now the outputs change
  delay(STEP_MS);
}
`,
    try: {
      en: 'Watch the light run through the row, then push the slide switch: it runs the other way. Three pins control all seven lights, and output Q0 is still free.',
      tr: 'Işığın sıra boyunca ilerlemesini izle, sonra sürgülü anahtarı it: ters yöne gider. Yedi ışığın hepsini üç pin yönetir, Q0 çıkışı hâlâ boştur.'
    },
    check: (sim, mem) => {
      const now = [1, 2, 3, 4, 5, 6, 7].filter(i => sim.state('led-q' + i).b > 0.3);
      if (now.length !== 1 || now[0] === mem.last) return !!mem.done;
      const step = mem.last === undefined ? 0 : (now[0] - mem.last + 7) % 7;
      mem.last = now[0];
      if (step === 1) mem.on = (mem.on || 0) + 1;
      if (step === 6 && mem.on >= 3) mem.back = (mem.back || 0) + 1;
      return mem.done = mem.back >= 4;
    },
    script: { ms: 3600, actions: [{ at: 1500, set: 'sw1', key: 'pos', value: 1 }, { at: 3300, set: 'sw1', key: 'pos', value: 0 }] }
  }
};
