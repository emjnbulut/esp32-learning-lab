import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'button',
  what: {
    en: 'A push button closes a contact for as long as you hold it down. The board reads this contact, and your sketch decides what a press means.',
    tr: 'Buton, basılı tuttuğun sürece bir kontağı kapatır. Kart bu kontağı okur; basmanın ne anlama geldiğine programın karar verir.'
  },
  how: [
    {
      en: 'Under the cap lies a thin, slightly domed metal disc. When you press, it gives way with a click and joins the contacts below it. When you let go, it springs back and the contact opens.',
      tr: 'Kapağın altında hafif bombeli, ince bir metal pul vardır. Bastığında pul tık sesiyle çöker ve altındaki kontakları birleştirir. Bırakınca geri fırlar ve kontak açılır.'
    },
    {
      en: 'The button has four legs but only two contacts. Two legs that face each other across the button are always joined. Pressed across the middle gap of a breadboard, the left pair stands in one column and the right pair two columns further; only a press joins left and right.',
      tr: 'Butonun dört bacağı vardır ama kontağı ikidir. Butonun iki yanında karşılıklı duran bacaklar hep birbirine bağlıdır. Breadboard’un orta boşluğuna takınca soldaki çift bir sütunda, sağdaki çift iki sütun ötede durur; sol ile sağ ancak basınca birleşir.'
    },
    {
      en: 'While the button is open, its pin would be joined to nothing and would pick up electrical noise from its surroundings. `INPUT_PULLUP` prevents this: it switches on a resistor of 20 to 50 kilohms (kΩ) inside the chip, between the pin and 5 volts (V). Released, the pin reads `HIGH`. Pressed, the button joins it to GND (ground, 0 V) and it reads `LOW`.',
      tr: 'Buton açıkken pin hiçbir yere bağlı kalmaz ve çevredeki elektriksel gürültüyü toplar. `INPUT_PULLUP` bunu önler: çipin içinde, pin ile 5 volt (V) arasındaki 20–50 kiloohm’luk (kΩ) bir direnci devreye alır. Buton bırakılmışken pin `HIGH` okunur. Basınca buton pini GND’ye (toprak, 0 V) bağlar ve `LOW` okunur.'
    },
    {
      en: 'The metal does not close cleanly. It bounces and makes and breaks the contact several times, usually for 1 to 6 milliseconds (ms). The board reads the pin thousands of times per second and sees each of these as a press of its own. A sketch that counts presses therefore ignores further changes for about 25 ms; this is called debouncing.',
      tr: 'Metal temiz kapanmaz. Seker ve kontağı birkaç kez açıp kapatır; bu genelde 1–6 milisaniye (ms) sürer. Kart pini saniyede binlerce kez okuduğu için bunların her birini ayrı bir basış sanır. Bu yüzden basışları sayan bir program, ilk değişimden sonraki yaklaşık 25 ms boyunca yeni değişimleri dikkate almaz.'
    }
  ],
  pins: {
    'L1': { en: 'Left side. Always joined with the other left leg.', tr: 'Sol taraf. Diğer sol bacakla hep bağlıdır.' },
    'R1': { en: 'Right side. Joined with the left side only while you press.', tr: 'Sağ taraf. Sol tarafla yalnızca basarken birleşir.' },
    'L2': { en: 'Left side, the same contact as L1.', tr: 'Sol taraf, L1 ile aynı kontak.' },
    'R2': { en: 'Right side, the same contact as R1.', tr: 'Sağ taraf, R1 ile aynı kontak.' }
  },
  facts: [
    { k: { en: 'Current it can switch', tr: 'Taşıyabileceği akım' }, v: { en: 'about 50 milliamps (mA)', tr: 'yaklaşık 50 miliamper (mA)' } },
    { k: { en: 'Current with `INPUT_PULLUP`', tr: '`INPUT_PULLUP` ile akan akım' }, v: { en: '0.1 to 0.25 mA while pressed', tr: 'basılıyken 0,1–0,25 mA' } },
    { k: { en: 'Bounce time', tr: 'Sekme süresi' }, v: { en: 'usually 1 to 6 ms; wait about 25 ms to be safe', tr: 'genelde 1–6 ms; güvenli olması için yaklaşık 25 ms bekle' } },
    { k: { en: 'Direction', tr: 'Yön' }, v: { en: 'none, but the two pairs of legs matter', tr: 'yönü yok, ama hangi bacakların çift olduğu önemli' } }
  ],
  connect: {
    en: 'One side goes to a pin (any of 2 to 13 or A0 to A5), the other side to GND. With `pinMode(pin, INPUT_PULLUP)` no extra resistor is needed. The sketch then reads the opposite of what you may expect: `LOW` means pressed. If you connect the button to 5 V instead, you have to add a 10 kΩ resistor from the pin to GND.',
    tr: 'Bir taraf bir pine (2–13 ya da A0–A5’ten herhangi biri), diğer taraf GND’ye gider. `pinMode(pin, INPUT_PULLUP)` yazarsan ayrıca direnç gerekmez. Bu durumda mantık ters işler: `LOW`, basılı demektir. Butonu GND yerine 5 V’a bağlarsan pin ile GND arasına 10 kΩ direnç eklemen gerekir.'
  },
  mistakes: [
    {
      en: 'The sketch behaves as if the button were always pressed. The two wires sit on legs that are always joined. Turn the button by 90 degrees or use two legs that stand diagonally: they never belong to the same side.',
      tr: 'Program, buton hep basılıymış gibi davranıyor. İki kablo da hep bağlı olan bacaklara takılmış. Butonu 90 derece çevir ya da çapraz duran iki bacağı kullan: çapraz bacaklar hiçbir zaman aynı tarafa ait değildir.'
    },
    {
      en: 'The input jumps around although nobody touches the button. `pinMode` says `INPUT`, so the open pin floats. Write `INPUT_PULLUP`.',
      tr: 'Kimse dokunmadığı hâlde giriş kendi kendine değişiyor. `pinMode` satırında `INPUT` yazıyordur, açık kalan pin boşta durur. `INPUT_PULLUP` yaz.'
    },
    {
      en: 'One press counts as two or three. That is the bounce of the contact. Ignore changes that come less than about 25 ms after the last one, as the sketch on this page does.',
      tr: 'Bir basış iki ya da üç sayılıyor. Bu, kontağın sekmesidir. Bu sayfadaki programın yaptığı gibi, son değişimden sonraki yaklaşık 25 ms içinde gelen değişimleri yok say.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'btn1', type: 'button', at: 'bb:f4' },
      { id: 'r1', type: 'resistor', at: 'bb:b12', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d15', attrs: { color: 'green' } }
    ], [
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:a4', color: 'blue' },
      { id: 'w-btn-gnd', a: 'bb:a6', b: 'bb:bn6', color: 'black' },
      { id: 'w-pin', a: 'uno:8', b: 'bb:a12', color: 'yellow' },
      { id: 'w-led', a: 'bb:a16', b: 'bb:bn16', color: 'black' }
    ]),
    code: `const int BUTTON_PIN = 2;
const int LED_PIN = 8;
const unsigned long BOUNCE_MS = 25;   // the contact settles in 6 ms

bool ledOn = false;
int lastLevel = HIGH;                 // HIGH = not pressed
unsigned long changedAt = 0;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  int level = digitalRead(BUTTON_PIN);
  bool settled = millis() - changedAt > BOUNCE_MS;
  if (level != lastLevel && settled) {
    lastLevel = level;
    changedAt = millis();
    if (level == LOW) ledOn = !ledOn;   // only a press counts
    digitalWrite(LED_PIN, ledOn);
  }
}
`,
    try: {
      en: 'Press once: the light goes on and stays on. Press again: it goes off. Hold the button for a while and nothing more happens, because only the press itself counts.',
      tr: 'Bir kez bas: ışık yanar ve yanık kalır. Bir daha bas: söner. Butonu uzun süre basılı tutsan da başka bir şey olmaz, çünkü yalnızca basma anı sayılır.'
    },
    check: (sim, mem) => {
      const on = sim.state('led1').b > 0.5, down = sim.state('btn1').down;
      if (on && !down) mem.stays = true;   // still on after letting go
      return !!mem.stays && !on;
    },
    script: {
      ms: 3500,
      actions: [{ at: 600, set: 'btn1', key: 'down', value: true }, { at: 800, set: 'btn1', key: 'down', value: false },
        { at: 2000, set: 'btn1', key: 'down', value: true }, { at: 2600, set: 'btn1', key: 'down', value: false }]
    }
  }
};
