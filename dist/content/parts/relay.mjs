import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'relay',
  what: {
    en: 'A relay is a switch that is moved by a magnet. A small current from the Uno closes a contact that belongs to a completely separate circuit.',
    tr: 'Röle, mıknatısla hareket eden bir anahtardır. Uno’dan gelen küçük bir akım, tamamen ayrı bir devreye ait olan kontağı kapatır.'
  },
  how: [
    {
      en: 'In the blue box is a coil of thin wire around an iron core. When current flows through the coil, the core becomes magnetic and pulls a small iron plate towards it. The plate presses a metal spring onto the other contact. That is the click you hear. Without current a spring pulls the plate back.',
      tr: 'Mavi kutunun içinde, demir bir çekirdeğe sarılmış ince telden bir bobin vardır. Bobinden akım geçince çekirdek mıknatıslanır ve küçük bir demir plakayı kendine çeker. Plaka da metal bir yayı öteki kontağa bastırır. Duyduğun tık sesi budur. Akım kesilince yay plakayı geri çeker.'
    },
    {
      en: 'The coil has about 70 ohms (Ω). At 5 volts (V) that means about 71 milliamps (mA), far more than the 20 mA a pin should deliver. So the board has a transistor that switches the coil current, and the pin only controls the transistor with a few milliamps.',
      tr: 'Bobinin direnci yaklaşık 70 ohm’dur (Ω). 5 voltta (V) bu, yaklaşık 71 miliamper (mA) demektir; bir pinin vermesi gereken 20 mA’in çok üstünde. Bu yüzden kartta bobin akımını açıp kapatan bir transistör bulunur. Pin yalnızca birkaç miliamperle bu transistörü yönetir.'
    },
    {
      en: 'When the coil is switched off, its magnetic field collapses and produces a voltage peak that would destroy the transistor. A diode across the coil lets this current run in a circle until it is used up.',
      tr: 'Bobin kapatıldığında manyetik alanı çöker ve transistörü bozabilecek bir gerilim sıçraması üretir. Bobinin uçlarındaki diyot, bu akımın sönene kadar bir halka içinde dönmesini sağlar.'
    },
    {
      en: 'The three screws are the switch itself. COM is the moving contact. It touches NC (normally closed) while the relay is off and NO (normally open) while it is on. These contacts have no connection to the Uno at all.',
      tr: 'Üç vidalı uç anahtarın kendisidir. COM hareketli kontaktır. Röle kapalıyken NC’ye (normalde kapalı), röle çekiliyken NO’ya (normalde açık) değer. Bu kontakların Uno ile hiçbir elektriksel bağlantısı yoktur.'
    }
  ],
  pins: {
    'VCC': { en: 'Supply for the coil, 5 V. It takes about 70 mA while the relay is on.', tr: 'Bobinin beslemesi, 5 V. Röle çekiliyken yaklaşık 70 mA akım geçer.' },
    'GND': { en: 'Ground, the 0 V point of the Uno.', tr: 'Toprak, yani Uno’nun 0 V noktası.' },
    'IN': { en: 'Control input. On this board LOW (0 V) switches the relay on. Some boards work the other way round or have a jumper to choose.', tr: 'Kontrol girişi. Bu kartta LOW (0 V) röleyi çeker. Bazı kartlar tersine çalışır ya da bunu seçmek için üstünde küçük bir köprü (jumper) bulunur.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '5 V, about 70 mA while on', tr: '5 V, röle çekiliyken yaklaşık 70 mA' } },
    { k: { en: 'Switching time', tr: 'Anahtarlama süresi' }, v: { en: 'up to 10 milliseconds on, 5 milliseconds off', tr: 'çekme en çok 10, bırakma en çok 5 milisaniye' } },
    { k: { en: 'For the lessons', tr: 'Derslerde' }, v: { en: 'only low voltage at the contacts: batteries and supplies up to 12 V', tr: 'kontaklarda yalnızca düşük gerilim: pil ve en çok 12 V’luk kaynaklar' } },
    { k: { en: 'Life of the contacts', tr: 'Kontak ömrü' }, v: { en: 'about 100,000 switchings under load', tr: 'yük altında yaklaşık 100.000 anahtarlama' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and IN to a digital pin. The circuit you want to switch goes to COM and NO, for example a 9 V battery and a small motor. **Never connect mains voltage (230 V) here.** The label on the blue box mentions 250 V, but the open screws and the narrow gaps on this board are not safe to touch, and a mistake can kill.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, IN’i bir dijital pine bağla. Açıp kapatmak istediğin devre COM ve NO uçlarına gelir, örneğin 9 V pil ve küçük bir motor. **Buraya asla şebeke gerilimi (230 V) bağlama.** Mavi kutunun üstünde 250 V yazar, ama bu karttaki açık vidalar ve dar aralıklar dokunmaya karşı güvenli değildir; bir hata ölümle sonuçlanabilir.'
  },
  mistakes: [
    {
      en: 'The relay is on when it should be off. Your board reacts to LOW, as most of them do. Swap `HIGH` and `LOW` in the sketch, best with two named constants.',
      tr: 'Röle, kapalı olması gerekirken çekili. Senin kartın da çoğu kart gibi LOW ile çalışır. Kodda `HIGH` ile `LOW`’u değiştir; en iyisi ikisine birer isim vermek.'
    },
    {
      en: 'It clicks once every time the Uno starts. After `pinMode(…, OUTPUT)` a pin is LOW, and LOW means on. Write `digitalWrite(RELAY_PIN, HIGH)` before the `pinMode` line.',
      tr: 'Uno her açıldığında bir kez tıklıyor. `pinMode(…, OUTPUT)` satırından sonra pin LOW olur, LOW da “çek” demektir. `digitalWrite(RELAY_PIN, HIGH)` satırını `pinMode`’dan önce yaz.'
    },
    {
      en: 'The light on the board comes on, but nothing clicks. The coil gets too little voltage, often because VCC is on 3.3 V or many parts share the same supply. Give VCC a full 5 V.',
      tr: 'Karttaki ışık yanıyor ama tık sesi gelmiyor. Bobine yeterli gerilim gitmiyordur; VCC çoğu zaman 3,3 V’a bağlıdır ya da aynı beslemeyi çok parça paylaşıyordur. VCC’ye tam 5 V ver.'
    },
    {
      en: 'You want to dim something with `analogWrite`. A relay needs milliseconds to move and wears out with every click. Use a transistor for fast switching.',
      tr: '`analogWrite` ile bir şeyi kısmaya çalışıyorsun. Rölenin hareketi milisaniyeler sürer ve her tıkta biraz daha yıpranır. Hızlı açıp kapamak için transistör kullan.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'relay1', type: 'relay', at: 'bb:d9' },
      { id: 'btn1', type: 'button', at: 'bb:f20' }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-rv', a: 'bb:a9', b: 'bb:bp9', color: 'red' },
      { id: 'w-rg', a: 'bb:a10', b: 'bb:bn10', color: 'black' },
      { id: 'w-in', a: 'uno:7', b: 'bb:b11', color: 'yellow' },
      { id: 'w-btn', a: 'uno:2', b: 'bb:b20', color: 'green' },
      { id: 'w-bg', a: 'bb:a22', b: 'bb:bn22', color: 'black' }
    ]),
    code: `const int RELAY_PIN = 7;
const int BUTTON_PIN = 2;
const int RELAY_ON = LOW;     // this board switches on with LOW
const int RELAY_OFF = HIGH;

void setup() {
  digitalWrite(RELAY_PIN, RELAY_OFF);   // first the level, then the
  pinMode(RELAY_PIN, OUTPUT);           // mode: no click at the start
  pinMode(BUTTON_PIN, INPUT_PULLUP);    // pressed = LOW
}

void loop() {
  bool pressed = digitalRead(BUTTON_PIN) == LOW;
  digitalWrite(RELAY_PIN, pressed ? RELAY_ON : RELAY_OFF);
  delay(20);                  // the button bounces for a few ms
}
`,
    try: { en: 'Hold the button: the relay pulls in and its small light comes on, until you let go.', tr: 'Butonu basılı tut: röle çeker ve üstündeki küçük ışık yanar, bırakınca söner.' },
    check: (sim, mem) => {
      const down = sim.state('btn1').down, on = sim.state('relay1').on;
      if (!down && !on && !mem.on) mem.off = true;
      if (down && on && mem.off) mem.on = true;
      if (!down && !on && mem.on) mem.back = true;
      return !!mem.back;
    },
    script: { ms: 2500, actions: [{ at: 700, set: 'btn1', key: 'down', value: true }, { at: 1500, set: 'btn1', key: 'down', value: false }] }
  }
};
