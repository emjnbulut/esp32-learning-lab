import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'touch',
  what: {
    en: 'A button without a moving part. The chip TTP223 notices when a finger comes close to the copper area, even through thin plastic, paper or glass.',
    tr: 'Hareketli parçası olmayan bir buton. TTP223 çipi, parmağın bakır alana yaklaştığını fark eder; ince plastik, kâğıt ya da cam arkasından bile.'
  },
  how: [
    {
      en: 'The copper area under the paint can store electric charge, a very small amount. How much it stores for a given voltage is called its capacitance. Your body conducts, so a finger near the area adds to it: a few picofarads (pF), millionths of a millionth of a farad.',
      tr: 'Boyanın altındaki bakır alan çok az miktarda elektrik yükü depolayabilir. Belli bir gerilimde ne kadar yük depoladığına sığa denir. Vücudun iletken olduğu için alana yaklaşan parmak bu sığayı artırır: birkaç pikofarad (pF), yani faradın trilyonda birkaçı kadar.'
    },
    {
      en: 'The chip charges and discharges the area all the time and compares the result with the usual value. If the capacitance jumps up, it sets SIG to HIGH, at the latest after 60 to 220 milliseconds (ms). Slow changes, for example from moisture, it counts as the new normal.',
      tr: 'Çip alanı sürekli doldurup boşaltır ve sonucu alıştığı değerle karşılaştırır. Sığa birden artarsa SIG’i HIGH yapar; bu en geç 60–220 milisaniye (ms) sürer. Nem gibi yavaş değişimleri ise yeni normal sayar.'
    },
    {
      en: 'Two pairs of solder points on the board change its behaviour. With A closed the output is reversed: LOW while touched. With B closed every touch switches the output over, like a light switch.',
      tr: 'Karttaki iki çift lehim noktası davranışı değiştirir. A birleştirilirse çıkış tersine döner: dokunurken LOW olur. B birleştirilirse her dokunuş çıkışı açık ya da kapalı konuma geçirir, lamba anahtarı gibi.'
    }
  ],
  pins: {
    'SIG': { en: 'Output: HIGH while touched, otherwise LOW. Some boards print OUT or I/O.', tr: 'Çıkış: dokunurken HIGH, yoksa LOW. Bazı kartlarda OUT ya da I/O yazar.' },
    'VCC': { en: 'Supply, 2 to 5.5 volts (V).', tr: 'Besleme, 2–5,5 volt (V).' },
    'GND': { en: 'Ground, the 0 V point. The pin order differs between boards, so follow the print.', tr: 'Toprak, yani 0 V noktası. Bacak sırası karttan karta değişir, karttaki yazıya uy.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '2 to 5.5 V, only a few microamps', tr: '2–5,5 V, yalnızca birkaç mikroamper' } },
    { k: { en: 'Reaction time', tr: 'Tepki süresi' }, v: { en: 'up to 220 ms for the first touch, then up to 60 ms', tr: 'ilk dokunuşta en çok 220 ms, sonrakilerde en çok 60 ms' } },
    { k: { en: 'Time after power-on', tr: 'Açılıştan sonra bekleme' }, v: { en: 'do not touch for 0.5 seconds', tr: '0,5 saniye dokunma' } },
    { k: { en: 'Works through', tr: 'Arkasından çalıştığı malzeme' }, v: { en: 'a few millimetres of plastic, wood, paper or glass, never metal', tr: 'birkaç milimetre plastik, ahşap, kâğıt ya da cam; metal olmaz' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and SIG to any digital pin. The output is always driven to HIGH or LOW, so a plain `INPUT` is enough and no resistor is needed. Unlike a metal button it does not bounce.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, SIG’i herhangi bir dijital pine bağla. Çıkış her zaman ya HIGH ya da LOW’dur; bu yüzden `INPUT` yeter, direnç gerekmez. Metal kontaklı butonun aksine sinyali sekmez.'
  },
  mistakes: [
    {
      en: 'It reacts to nothing, or all the time. Your finger was on the area while the board got power, and the chip took that as normal. Take the finger away and unplug and plug in again.',
      tr: 'Hiçbir şeye tepki vermiyor ya da sürekli HIGH veriyor. Karta elektrik geldiği sırada parmağın alanın üstündeydi ve çip bunu normal saydı. Parmağını çek, beslemeyi kesip yeniden ver.'
    },
    {
      en: 'It triggers when you only touch the wires or the back. The back of the board and the wires near it are sensitive too. Fix the board with tape and touch only the marked area.',
      tr: 'Kablolara ya da arkasına dokununca da tetikleniyor. Kartın arkası ve yakınındaki kablolar da duyarlıdır. Kartı bantla sabitle ve yalnızca işaretli alana dokun.'
    },
    {
      en: 'The light flickers through many states during one touch. The sketch switches over in every pass of `loop()` while SIG is HIGH. React only to the change from LOW to HIGH, as in the sketch on this page.',
      tr: 'Tek dokunuşta ışık defalarca yanıp sönüyor. Program, SIG HIGH olduğu sürece `loop()`’un her turunda durumu değiştiriyordur. Bu sayfadaki programda olduğu gibi yalnızca LOW’dan HIGH’a geçişe tepki ver.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'touch1', type: 'touch', at: 'bb:d8' },
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'green' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sig', a: 'uno:2', b: 'bb:b8', color: 'green' },
      { id: 'w-sv', a: 'bb:a9', b: 'bb:bp9', color: 'red' },
      { id: 'w-sg', a: 'bb:a10', b: 'bb:bn10', color: 'black' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int TOUCH_PIN = 2;
const int LED_PIN = 9;

bool lightOn = false;
bool wasTouched = false;

void setup() {
  pinMode(TOUCH_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  bool touched = digitalRead(TOUCH_PIN) == HIGH;
  if (touched && !wasTouched) {     // only the moment of touching
    lightOn = !lightOn;             // on becomes off, off becomes on
    digitalWrite(LED_PIN, lightOn ? HIGH : LOW);
  }
  wasTouched = touched;
  delay(10);
}
`,
    try: { en: 'Touch the sensor: the light comes on and stays on. Touch it again and it goes out.', tr: 'Sensöre dokun: ışık yanar ve yanık kalır. Bir daha dokununca söner.' },
    check: (sim, mem) => {
      const { down } = sim.state('touch1'), on = sim.state('led1').b > 0.3;
      if (down && on) mem.touched = true;
      if (mem.touched && !down && on) mem.stays = true;
      if (mem.stays && !down && !on) mem.off = true;
      return !!mem.off;
    },
    script: { ms: 3000, actions: [{ at: 700, set: 'touch1', key: 'down', value: true }, { at: 950, set: 'touch1', key: 'down', value: false }, { at: 1800, set: 'touch1', key: 'down', value: true }, { at: 2050, set: 'touch1', key: 'down', value: false }] }
  }
};
