import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'capacitor',
  what: {
    en: 'A capacitor stores a small electric charge and gives it back when the voltage around it drops. The round electrolytic kind has a plus and a minus leg.',
    tr: 'Kondansatör küçük bir elektrik yükü depolar ve çevresindeki gerilim düşünce onu geri verir. Yuvarlak olan elektrolitik türün artı ve eksi bacağı vardır.'
  },
  how: [
    {
      en: 'Two long aluminium foils are rolled up in the can. Between them lie an extremely thin layer of oxide, which does not conduct, and paper soaked with a conducting liquid. When you apply a voltage, electrons gather on one foil and leave the other. Across the thin layer the two charges attract and hold each other, even after the supply is gone.',
      tr: 'Silindirin içinde rulo hâline getirilmiş iki uzun alüminyum folyo vardır. Aralarında elektriği iletmeyen, son derece ince bir oksit tabakası ve iletken sıvı emdirilmiş kâğıt bulunur. Gerilim verince elektronlar bir folyoda toplanır, diğerinden ayrılır. İnce tabakanın iki yanındaki yükler birbirini çeker ve besleme kesilse bile yerinde kalır.'
    },
    {
      en: 'How much charge fits is called capacitance, measured in microfarads (µF). A capacitor of 100 µF charged to 5 volts (V) can deliver 1 milliamp (mA) for half a second until it is empty.',
      tr: 'Ne kadar yük sığdığını sığa belirtir; birimi mikrofaraddır (µF). 5 volta (V) kadar dolmuş 100 µF’lık bir kondansatör, boşalana kadar yarım saniye boyunca 1 miliamper (mA) verebilir.'
    },
    {
      en: 'Its voltage cannot jump, because charge has to flow first. The time follows from resistance × capacitance: with 10 kilohms (kΩ) and 100 µF it is 1 second until 63 % of the voltage is reached, and after five times as long it is practically full. Next to a motor this evens out short dips of the supply.',
      tr: 'Gerilimi aniden sıçrayamaz, çünkü önce yükün akması gerekir. Süreyi direnç × sığa verir: 10 kiloohm (kΩ) ve 100 µF ile gerilimin %63’üne 1 saniyede ulaşır, bunun beş katı sürede neredeyse tamamen dolar. Motorun yanında bu özellik, beslemedeki kısa düşüşleri dengeler.'
    }
  ],
  pins: {
    '+': { en: 'The long leg, towards plus.', tr: 'Uzun bacak, artı tarafa.' },
    '-': { en: 'The short leg on the side with the light stripe, towards GND (ground, 0 V).', tr: 'Açık renkli çizginin olduğu taraftaki kısa bacak, GND’ye (toprak, 0 V).' }
  },
  facts: [
    { k: { en: 'Printed on the can', tr: 'Üzerinde yazan' }, v: { en: 'capacitance and highest voltage, for example 100 µF 16 V', tr: 'sığa ve en yüksek gerilim, örneğin 100 µF 16 V' } },
    { k: { en: 'Choose the voltage', tr: 'Gerilim seçimi' }, v: { en: 'well above the supply: 10 V or more at 5 V, 16 V or more at 9 V', tr: 'beslemenin epey üstünde: 5 V’ta en az 10 V, 9 V’ta en az 16 V' } },
    { k: { en: 'Accuracy', tr: 'Doğruluk' }, v: { en: 'usually ±20 %', tr: 'genelde ±%20' } },
    { k: { en: 'Direction', tr: 'Yön' }, v: { en: 'matters: the stripe is minus', tr: 'önemli: çizgili taraf eksidir' } }
  ],
  connect: {
    en: 'Against dips of the supply it goes straight between the + and the − rail, as close as possible to the motor or servo, 100 to 470 µF. If a pin of the Uno charges it, put at least 220 ohms (Ω) in between: an empty capacitor takes as much current as it can get, and a pin should give no more than 20 mA.',
    tr: 'Beslemedeki düşüşlere karşı doğrudan + rayı ile − rayı arasına, motora ya da servoya olabildiğince yakın takılır; 100–470 µF uygundur. Onu Uno’nun bir pini dolduruyorsa araya en az 220 ohm (Ω) koy: boş kondansatör alabildiği kadar akım çeker, bir pin ise 20 mA’den fazla vermemelidir.'
  },
  mistakes: [
    {
      en: 'The capacitor is turned around. The oxide layer dissolves, a large current flows, the can gets warm, swells and can burst. Check the stripe before you switch on, and throw away one that has become warm.',
      tr: 'Kondansatör ters takılmış. Oksit tabakası çözülür, büyük bir akım geçer, silindir ısınır, şişer ve patlayabilir. Gücü vermeden önce çizgiye bak; ısınmış olanı bir daha kullanma.'
    },
    {
      en: 'The voltage on the can is lower than that of the supply, for example 6.3 V on 9 V. It works for a while and then fails like one that is turned around. Take a higher value; more volts never hurt.',
      tr: 'Üzerinde yazan gerilim beslemeden düşük; örneğin 9 V’a 6,3 V’luk takılmış. Bir süre çalışır, sonra ters takılmış gibi bozulur. Daha yüksek gerilimlisini al; fazlasının zararı yoktur.'
    },
    {
      en: 'A part keeps running for a moment after you unplugged the supply. That is the stored charge and no fault. Wait a few seconds before you change wires.',
      tr: 'Beslemeyi çıkardığın hâlde bir parça kısa süre daha çalışıyor. Bu depolanan yüktür, arıza değildir. Kabloları değiştirmeden önce birkaç saniye bekle.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'btn1', type: 'button', at: 'bb:f4' },
      { id: 'r-charge', type: 'resistor', at: 'bb:b10', attrs: { ohms: 330 } },
      { id: 'c1', type: 'capacitor', at: 'bb:e13', attrs: { uf: 470 } },
      { id: 'r-led', type: 'resistor', at: 'bb:c13', attrs: { ohms: 1000 } },
      { id: 'led1', type: 'led', at: 'bb:e16', attrs: { color: 'red' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a4', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:a6', b: 'bb:bn6', color: 'black' },
      { id: 'w-feed', a: 'uno:8', b: 'bb:a10', color: 'yellow' },
      { id: 'w-cap-gnd', a: 'bb:a14', b: 'bb:bn14', color: 'black' },
      { id: 'w-led-gnd', a: 'bb:a17', b: 'bb:bn17', color: 'black' }
    ]),
    code: `const int BUTTON_PIN = 2;
const int FEED_PIN = 8;    // charges the capacitor

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);   // pressed reads LOW
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  bool pressed = digitalRead(BUTTON_PIN) == LOW;
  digitalWrite(LED_BUILTIN, pressed);  // the L lamp on the Uno
  if (pressed) {
    pinMode(FEED_PIN, OUTPUT);
    digitalWrite(FEED_PIN, HIGH);      // 5 V: charge
  } else {
    pinMode(FEED_PIN, INPUT);          // the pin lets go
  }
}
`,
    try: {
      en: 'Hold the button for a second and let go: the small lamp L on the Uno goes out at once, but the red light fades slowly, because now the capacitor feeds it.',
      tr: 'Butonu bir saniye basılı tutup bırak: Uno’daki küçük L ışığı hemen söner, kırmızı ışık ise yavaş yavaş solar; çünkü onu artık kondansatör besler.'
    },
    check: (sim, mem) => {
      const { b } = sim.state('led1'), lamp = sim.state('uno').led13;
      if (lamp > 0.9 && b > 0.15) mem.charged = true;
      if (mem.charged && lamp < 0.05) {
        mem.after = (mem.after || 0) + 1;
        if (mem.after === 10 && b > 0.03) mem.glows = true;   // a moment after letting go
      }
      return !!mem.glows && b < 0.01;
    },
    script: { ms: 5500, actions: [{ at: 600, set: 'btn1', key: 'down', value: true }, { at: 1900, set: 'btn1', key: 'down', value: false }] }
  }
};
