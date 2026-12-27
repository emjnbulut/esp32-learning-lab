import { D, UNO, BB, mat } from '../kit.mjs';

export default {
  type: 'sound',
  what: {
    en: 'A microphone board that reports how loud it is. It notices a clap or a bang, but it does not understand words and does not record.',
    tr: 'Ortamın ne kadar gürültülü olduğunu bildiren mikrofonlu kart. El çırpmayı ya da gürültüyü fark eder; sözleri anlamaz, kayıt da yapmaz.'
  },
  how: [
    {
      en: 'Sound is a fast change of air pressure. In the silver can sits a thin foil in front of a metal plate. The foil carries a fixed electric charge. When the pressure moves the foil, the distance to the plate changes and with it the voltage, by a few thousandths of a volt (V).',
      tr: 'Ses, hava basıncının hızlı değişimidir. Gümüş renkli kutunun içinde, metal bir plakanın önünde ince bir zar durur. Zar kalıcı bir elektrik yükü taşır. Basınç zarı oynatınca plakayla arasındaki uzaklık değişir, bununla birlikte gerilim de voltun (V) binde birkaçı kadar değişir.'
    },
    {
      en: 'The board gives this signal out in two ways. AO is the voltage itself. It swings up and down hundreds of times per second, so a single `analogRead` catches a random point of the swing. To find the loudness, read for about 50 milliseconds (ms) and take the largest value minus the smallest.',
      tr: 'Kart bu sinyali iki biçimde verir. AO gerilimin kendisidir. Saniyede yüzlerce kez inip çıkar; bu yüzden tek bir `analogRead` salınımın rastgele bir noktasına denk gelir. Ses şiddetini bulmak için yaklaşık 50 milisaniye (ms) boyunca oku ve en büyük değerden en küçüğü çıkar.'
    },
    {
      en: 'DO is a yes-or-no answer. A comparator, the chip LM393, compares the signal with a limit that you set with the blue screw. If the sound is louder, DO changes for a moment. During one clap it can switch many times within 50 to 100 ms, once for every strong vibration.',
      tr: 'DO ise evet-hayır cevabıdır. Karşılaştırıcı görevi yapan LM393 çipi, sinyali mavi vidayla ayarladığın bir sınırla karşılaştırır. Ses daha yüksekse DO kısa bir an değişir. Tek bir el çırpma sırasında 50–100 ms içinde defalarca değişebilir, her güçlü titreşimde bir kez.'
    }
  ],
  pins: {
    'AO': { en: 'Analog output: the sound signal as a voltage. Goes to A0 to A5.', tr: 'Analog çıkış: gerilim olarak ses sinyali. A0–A5 pinlerinden birine gider.' },
    'GND': { en: 'Ground, the 0 V point.', tr: 'Toprak, yani 0 V noktası.' },
    'VCC': { en: 'Supply, 3.3 to 5 V. Marked + on many boards.', tr: 'Besleme, 3,3–5 V. Birçok kartta + ile işaretlidir.' },
    'DO': { en: 'Digital output: on this board HIGH while it is louder than the limit. Some boards give LOW instead.', tr: 'Dijital çıkış: bu kartta ses sınırdan yüksekken HIGH. Bazı kartlar bunun yerine LOW verir.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V, a few milliamps', tr: '3,3–5 V, birkaç miliamper' } },
    { k: { en: 'Length of a clap', tr: 'El çırpmanın süresi' }, v: { en: 'about 50 to 100 ms', tr: 'yaklaşık 50–100 ms' } },
    { k: { en: 'Outputs', tr: 'Çıkışlar' }, v: { en: '1 analog, 1 digital with adjustable limit', tr: '1 analog, 1 dijital (sınırı ayarlanabilir)' } }
  ],
  connect: {
    en: 'Connect VCC to 5V and GND to GND. To react to a clap, connect DO to a digital pin. To measure loudness, connect AO to A0. Then set the limit: turn the blue screw until the small light on the board goes out in silence.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye bağla. El çırpmaya tepki vermek için DO’yu bir dijital pine, ses şiddetini ölçmek için AO’yu A0’a bağla. Sonra sınırı ayarla: mavi vidayı, karttaki küçük ışık sessizlikte tam sönene kadar çevir.'
  },
  mistakes: [
    {
      en: 'The light on the board is always on, or never. The limit is far off. Turn the blue screw slowly; it has many turns, and the right spot is narrow.',
      tr: 'Karttaki ışık hep yanıyor ya da hiç yanmıyor. Sınır çok yanlış yerdedir. Mavi vidayı yavaşça çevir; vida çok turludur ve doğru nokta dardır.'
    },
    {
      en: 'One clap switches the lamp on and off again. DO changes many times during a clap. After the first change ignore the pin for about 300 ms.',
      tr: 'Tek çırpma lambayı hem yakıyor hem söndürüyor. DO bir çırpma sırasında birçok kez değişir. İlk değişimden sonra pini yaklaşık 300 ms görmezden gel.'
    },
    {
      en: 'AO hardly moves although you speak. Simple boards have no amplifier behind the microphone. Go very close, or use a board with an amplifier such as the MAX4466.',
      tr: 'Konuşuyorsun ama AO neredeyse hiç değişmiyor. Basit kartlarda mikrofonun arkasında yükselteç yoktur. Çok yakından konuş ya da MAX4466 gibi yükselteçli bir kart kullan.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      mat('mic1', 'sound', 9, 'below'),
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'yellow' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sv', a: 'mic1:VCC', b: 'bb:bp10', color: 'red' },
      { id: 'w-sg', a: 'mic1:GND', b: 'bb:bn11', color: 'black' },
      { id: 'w-do', a: 'uno:2', b: 'mic1:DO', color: 'green' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int SOUND_PIN = 2;
const int LED_PIN = 9;
const int QUIET_MS = 300;    // one clap switches the pin many times

bool lightOn = false;

void setup() {
  pinMode(SOUND_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  if (digitalRead(SOUND_PIN) == HIGH) {     // louder than the limit
    lightOn = !lightOn;
    digitalWrite(LED_PIN, lightOn ? HIGH : LOW);
    delay(QUIET_MS);                        // ignore the rest of it
  }
}
`,
    try: { en: 'Clap once: the light goes on. Clap again: it goes off.', tr: 'Bir kez el çırp: ışık yanar. Bir daha çırp: söner.' },
    check: (sim, mem) => {
      const on = sim.state('led1').b > 0.3;
      if (!on && !mem.on) mem.dark = true;
      if (on && mem.dark) mem.on = (mem.on || 0) + 1;
      if (mem.on > 20 && !on) mem.off = true;       // stayed on for a while, then off
      return !!mem.off;
    },
    script: { ms: 3500, actions: [{ at: 700, set: 'mic1', key: 'clap', value: true }, { at: 2000, set: 'mic1', key: 'clap', value: true }] }
  }
};
