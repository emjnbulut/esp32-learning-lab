import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'npn',
  what: {
    en: 'A transistor is a switch without moving parts: a small current into its middle leg lets a much larger current pass between the other two. With it a pin of the Uno can switch a motor.',
    tr: 'Transistör, hareketli parçası olmayan bir anahtardır: ortadaki bacağına giren küçük bir akım, diğer iki bacağı arasından çok daha büyük bir akımın geçmesini sağlar. Uno’nun bir pini onunla motor açıp kapatabilir.'
  },
  how: [
    {
      en: 'The crystal has three layers. NPN names their order: N layers have electrons to spare, and in the P layer between them electrons are missing. The outer ones are called emitter and collector, the middle one is the base, and it is thinner than a thousandth of a millimetre.',
      tr: 'Kristal üç katmanlıdır. NPN bu katmanların sırasıdır: N katmanlarında fazladan elektron vardır, aralarındaki P katmanında elektron eksiktir. Dıştakilere emiter ve kolektör, ortadakine beyz denir. Beyz, milimetrenin binde birinden daha incedir.'
    },
    {
      en: 'Without a voltage at the base nothing passes. From about 0.7 volts (V) between base and emitter on, electrons stream from the emitter into the base. The base is so thin that nearly all of them fly on into the collector; only about one in 100 to 300 leaves through the base leg. So a base current of a few milliamps (mA) is enough for several hundred.',
      tr: 'Beyze gerilim gelmedikçe hiçbir şey geçmez. Beyz ile emiter arasında yaklaşık 0,7 volta (V) ulaşılınca elektronlar emiterden beyze akmaya başlar. Beyz o kadar incedir ki neredeyse hepsi kolektöre geçer; yalnızca 100–300 elektrondan biri beyz bacağından çıkar. Bu yüzden birkaç miliamperlik (mA) beyz akımı, birkaç yüz miliamper için yeterlidir.'
    },
    {
      en: 'To switch fully on, the base gets clearly more than that share. With 470 ohms (Ω) at 5 V it is (5 V − 0.7 V) / 470 Ω, about 9 mA. Then only 0.1 to 0.4 V remain between collector and emitter, and the transistor stays cool.',
      tr: 'Tam açılması için beyze bu orandan epey fazlası verilir. 5 V’ta 470 ohm (Ω) ile akım (5 V − 0,7 V) / 470 Ω, yani yaklaşık 9 mA olur. O zaman kolektör ile emiter arasında yalnızca 0,1–0,4 V kalır ve transistör ısınmaz.'
    }
  ],
  pins: {
    'E': { en: 'Emitter, goes to GND (ground, 0 V). On the PN2222 and the S8050 the left leg when the flat side faces you.', tr: 'Emiter, GND’ye (toprak, 0 V) bağlanır. PN2222 ve S8050’de düz yüzü sana bakarken soldaki bacak.' },
    'B': { en: 'Base, the middle leg. Goes to the pin through a resistor.', tr: 'Beyz, ortadaki bacak. Direnç üzerinden pine bağlanır.' },
    'C': { en: 'Collector, the right leg. Goes to the minus side of the motor or lamp.', tr: 'Kolektör, sağdaki bacak. Motorun ya da lambanın eksi tarafına bağlanır.' }
  },
  facts: [
    { k: { en: 'Largest current', tr: 'En büyük akım' }, v: { en: 'PN2222 600 mA, S8050 500 mA', tr: 'PN2222 600 mA, S8050 500 mA' } },
    { k: { en: 'Voltage at the base', tr: 'Beyz gerilimi' }, v: { en: 'about 0.7 V when switched on', tr: 'açıkken yaklaşık 0,7 V' } },
    { k: { en: 'Base resistor at 5 V', tr: '5 V’ta beyz direnci' }, v: { en: '470 Ω for motors, 1000 Ω for loads below 100 mA', tr: 'motor için 470 Ω, 100 mA’in altındaki yükler için 1000 Ω' } },
    { k: { en: 'Highest voltage', tr: 'En yüksek gerilim' }, v: { en: 'PN2222 30 to 40 V, S8050 25 V', tr: 'PN2222 30–40 V, S8050 25 V' } }
  ],
  connect: {
    en: 'Pin → resistor → base, emitter → GND, collector → minus of the motor, plus of the motor → its own supply. The motor must never hang on a pin. The minus of the battery and GND of the Uno have to be joined, otherwise the base current finds no way back. Across the motor belongs a 1N4007 diode with its stripe towards plus: it takes the voltage peak that appears when the current is switched off.',
    tr: 'Pin → direnç → beyz, emiter → GND, kolektör → motorun eksisi, motorun artısı → kendi kaynağı. Motor asla doğrudan pine bağlanmaz. Pilin eksisi ile Uno’nun GND’si birleştirilmeli, yoksa beyz akımı geri dönecek yol bulamaz. Motorun uçlarına, çizgisi artıya bakan bir 1N4007 diyot gerekir: akım kesilince oluşan gerilim darbesini o karşılar.'
  },
  mistakes: [
    {
      en: 'The motor runs all the time or never. Emitter and collector are swapped, because not all types have the same order: on the BC547 and the P2N2222A it is collector, base, emitter. Read the writing and turn the transistor around.',
      tr: 'Motor ya hep dönüyor ya hiç dönmüyor. Emiter ile kolektör yer değiştirmiştir, çünkü her modelin sırası aynı değildir: BC547 ve P2N2222A’da sıra kolektör, beyz, emiterdir. Üzerindeki yazıyı oku ve transistörü çevir.'
    },
    {
      en: 'There is no base resistor. The pin is joined to GND through only 0.7 V, gives far more than 20 mA, and pin or transistor breaks. Put 470 Ω to 1000 Ω in between.',
      tr: 'Beyz direnci yok. Pin ile GND arasında yalnızca 0,7 V kalır; pin 20 mA’in çok üstünde akım verir, pin ya da transistör bozulur. Araya 470–1000 Ω koy.'
    },
    {
      en: 'The motor hums and the transistor gets hot. The base current is too small, so the transistor is only half open. Take 470 Ω instead of 10,000 Ω.',
      tr: 'Motor uğulduyor, transistör ısınıyor. Beyz akımı azdır, transistör yarı açık kalır. 10.000 Ω yerine 470 Ω kullan.'
    },
    {
      en: 'With the battery in the circuit nothing reacts any more. The minus of the battery is not joined to GND of the Uno. One wire to the − rail is enough.',
      tr: 'Pil devreye girince hiçbir şey tepki vermiyor. Pilin eksisi Uno’nun GND’sine bağlı değildir. − rayına bir kablo yeter.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'btn1', type: 'button', at: 'bb:f4' },
      { id: 'q1', type: 'npn', at: 'bb:e20' },
      { id: 'r-base', type: 'resistor', at: 'bb:c18', attrs: { ohms: 470 } },
      { id: 'd1', type: 'diode', at: 'bb:d22', attrs: { span: 4 } },
      mat('motor1', 'motor', 24, 'below', { y: 300 }),
      mat('bat1', 'battery9v', 8, 'below')
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a4', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:a6', b: 'bb:bn6', color: 'black' },
      { id: 'w-base', a: 'uno:9', b: 'bb:a18', color: 'yellow' },
      { id: 'w-emitter', a: 'bb:a20', b: 'bb:bn20', color: 'black' },
      { id: 'w-stripe', a: 'bb:a26', b: 'bb:bp26', color: 'orange' },
      { id: 'w-motor-plus', a: 'motor1:+', b: 'bb:bp24', color: 'orange' },
      { id: 'w-motor-minus', a: 'motor1:-', b: 'bb:a22', color: 'green' },
      { id: 'w-bat-plus', a: 'bat1:+', b: 'bb:bp8', color: 'orange' },
      { id: 'w-bat-minus', a: 'bat1:-', b: 'bb:bn9', color: 'black' }
    ]),
    code: `const int BUTTON_PIN = 2;
const int BASE_PIN = 9;    // a pin with ~ can set the speed
// 140 of 255: the 9 V are on for 55 % of the time,
// so the small motor gets about 5 V on average
const int SPEED = 140;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed reads LOW
  pinMode(BASE_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(BUTTON_PIN) == LOW) {
    analogWrite(BASE_PIN, SPEED);
  } else {
    analogWrite(BASE_PIN, 0);
  }
}
`,
    try: {
      en: 'Hold the button: the fan starts, although the pin itself gives only 9 milliamps. The orange wires carry the 9 volts of the battery.',
      tr: 'Butonu basılı tut: pin yalnızca 9 miliamper verdiği hâlde pervane döner. Turuncu kablolar pilin 9 voltunu taşır.'
    },
    check: (sim, mem) => {
      const speed = Math.abs(sim.state('motor1').speed);
      if (speed > 0.5) mem.ran = true;
      return !!mem.ran && speed < 0.05;
    },
    script: { ms: 5000, actions: [{ at: 600, set: 'btn1', key: 'down', value: true }, { at: 2800, set: 'btn1', key: 'down', value: false }] }
  }
};
