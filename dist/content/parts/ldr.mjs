import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'ldr',
  what: {
    en: 'A small board with a light-dependent resistor (LDR) and a fixed resistor. Its SIG pin gives a voltage that follows the brightness around it.',
    tr: 'Üzerinde ışığa bağlı bir direnç (LDR) ve bir sabit direnç bulunan küçük bir kart. SIG bacağındaki gerilim, ortamın aydınlığına göre değişir.'
  },
  how: [
    {
      en: 'The LDR is the round disc with the wavy line. The line is cadmium sulfide, a semiconductor. Light that falls on it sets electrons free, and these electrons carry current: the more light, the lower the resistance. A typical disc has about 1 megaohm (MΩ, one million ohms) in the dark, 10 to 20 kiloohms (kΩ) in a dim room and less than 1 kΩ in sunlight.',
      tr: 'LDR, üzerinde kıvrımlı çizgi olan yuvarlak disktir. Çizginin malzemesi kadmiyum sülfür adlı bir yarı iletkendir. Üstüne düşen ışık elektronları serbest bırakır, akımı da bu elektronlar taşır: ışık arttıkça direnç düşer. Tipik bir diskin direnci karanlıkta 1 megaohm (MΩ, bir milyon ohm) civarındadır, loş odada 10–20 kiloohm (kΩ) olur, güneş altında 1 kΩ’un altına iner.'
    },
    {
      en: 'A pin of the Uno cannot measure resistance, only voltage. That is why the board carries a second resistor of 10 kΩ. The two resistors sit in a row between the supply and GND (ground, 0 volts) and share the 5 volts (V) in proportion to their resistance. SIG is the point between them. With 10 kΩ on both sides it carries 2.5 V, and `analogRead` returns about 512.',
      tr: 'Uno’nun pinleri direnç ölçemez, yalnızca gerilim ölçer. Bu yüzden kartta 10 kΩ’luk ikinci bir direnç daha vardır. İki direnç, besleme ile GND (toprak, 0 volt) arasında art arda durur ve 5 voltu (V) dirençleri oranında paylaşır. SIG ikisinin tam arasındaki noktadır. İki tarafta da 10 kΩ varsa SIG’de 2,5 V olur ve `analogRead` yaklaşık 512 verir.'
    },
    {
      en: 'On this board the disc is on the supply side, so the voltage on SIG rises with the light. Many boards marked KY-018 are built the other way round: there the number falls when it gets brighter. Cover the disc with a finger and watch the number, then you know which one you have.',
      tr: 'Bu kartta disk besleme tarafındadır, yani ışık arttıkça SIG’deki gerilim yükselir. Üzerinde KY-018 yazan birçok kartta ise sıra terstir: ortam aydınlandıkça sayı düşer. Diski parmağınla kapatıp sayıya bak, elindekinin hangisi olduğunu hemen anlarsın.'
    }
  ],
  pins: {
    'GND': { en: 'Ground, the 0 V point. Goes to GND of the Uno. Some boards mark it with −.', tr: 'Toprak, yani 0 V noktası. Uno’nun GND’sine gider. Bazı kartlarda − ile işaretlidir.' },
    'SIG': { en: 'The measured voltage, between 0 V and the supply voltage. Often marked S.', tr: 'Ölçülen gerilim; 0 V ile besleme gerilimi arasındadır. Çoğu kartta S yazar.' },
    'VCC': { en: 'Supply, 3.3 to 5 V. The order of the three pins differs between boards, so read the print on yours.', tr: 'Besleme, 3,3–5 V. Üç bacağın sırası karttan karta değişir, kendi kartının üstündeki yazıya bak.' }
  },
  facts: [
    { k: { en: 'Supply', tr: 'Besleme' }, v: { en: '3.3 to 5 V', tr: '3,3–5 V' } },
    { k: { en: 'Resistance in the dark', tr: 'Karanlıkta direnç' }, v: { en: 'about 1 MΩ', tr: 'yaklaşık 1 MΩ' } },
    { k: { en: 'Resistance in dim light (10 lux)', tr: 'Loş ışıkta direnç (10 lüks)' }, v: { en: 'about 10 to 20 kΩ', tr: 'yaklaşık 10–20 kΩ' } },
    { k: { en: 'Reaction time', tr: 'Tepki süresi' }, v: { en: 'about 20 to 30 milliseconds; the last bit towards full darkness takes seconds', tr: 'yaklaşık 20–30 milisaniye; tam karanlık değerine inmesi saniyeler sürer' } },
    { k: { en: 'Most sensitive to', tr: 'En duyarlı olduğu renk' }, v: { en: 'green light, much like the eye', tr: 'yeşil ışık, göz gibi' } }
  ],
  connect: {
    en: 'Connect VCC to 5V, GND to GND and SIG to one of the pins A0 to A5. Only these pins can tell a voltage of 2 V from one of 3 V. The second resistor is already on the board, so you need no extra part. With a 3.3 V board such as the ESP32, take the supply from 3.3 V, because SIG can rise as high as the supply.',
    tr: 'VCC’yi 5V’a, GND’yi GND’ye, SIG’i de A0–A5 pinlerinden birine bağla. 2 V ile 3 V’u birbirinden yalnızca bu pinler ayırabilir. İkinci direnç zaten kartın üstünde olduğu için ek parça gerekmez. ESP32 gibi 3,3 V’luk bir kartta beslemeyi 3,3 V’tan al, çünkü SIG besleme gerilimine kadar çıkabilir.'
  },
  mistakes: [
    {
      en: 'The number stays at 0 or 1023, whatever you do with the light. SIG and one of the supply pins are swapped. Compare the print on the board with your wires, pin by pin.',
      tr: 'Işığı ne kadar değiştirirsen değiştir sayı 0’da ya da 1023’te kalıyor. SIG ile besleme bacaklarından biri yer değiştirmiştir. Karttaki yazıları kablolarınla tek tek karşılaştır.'
    },
    {
      en: 'The lamp works the wrong way round: on in daylight, off at night. Your board has the disc on the ground side. Turn the comparison in the sketch around, from `<` to `>`.',
      tr: 'Lamba ters çalışıyor: gündüz yanıyor, gece sönüyor. Senin kartında disk toprak tarafındadır. Koddaki karşılaştırmayı `<` yerine `>` yap.'
    },
    {
      en: 'The lamp flickers at dusk. It shines on its own sensor, or the value sits exactly at the limit. Turn the lamp away from the disc and use two limits: on below 400, off above 450.',
      tr: 'Hava kararırken lamba titriyor. Ya kendi sensörünü aydınlatıyordur ya da değer tam sınırda geziniyordur. Lambayı diskten uzağa çevir ve iki ayrı sınır kullan: 400’ün altında yansın, 450’nin üstünde sönsün.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'ldr1', type: 'ldr', at: 'bb:d8' },
      { id: 'r1', type: 'resistor', at: 'bb:b20', attrs: { ohms: 220 } },
      { id: 'led1', type: 'led', at: 'bb:d23', attrs: { color: 'yellow' } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-sg', a: 'bb:a8', b: 'bb:bn8', color: 'black' },
      { id: 'w-sv', a: 'bb:a10', b: 'bb:bp10', color: 'red' },
      { id: 'w-sig', a: 'uno:A0', b: 'bb:b9', color: 'green' },
      { id: 'w-led', a: 'uno:9', b: 'bb:e20', color: 'yellow' },
      { id: 'w-lg', a: 'bb:a24', b: 'bb:bn24', color: 'black' }
    ]),
    code: `const int LIGHT_PIN = A0;
const int LED_PIN = 9;
const int DARK = 400;    // below this number it counts as dark

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(LIGHT_PIN);   // 0 = dark, 1023 = bright
  Serial.println(light);               // helps to choose DARK
  digitalWrite(LED_PIN, light < DARK ? HIGH : LOW);
  delay(100);
}
`,
    try: { en: 'Pull the light down below about 30 %: the lamp on the breadboard switches on, and off again when it gets bright.', tr: 'Işığı yaklaşık %30’un altına indir: breadboard’daki lamba yanar, ortam aydınlanınca yeniden söner.' },
    check: (sim, mem) => {
      const dark = sim.state('ldr1').light < 0.2, on = sim.state('led1').b > 0.3;
      if (dark && on) mem.night = true;
      if (!dark && !on && mem.night) mem.day = true;
      return !!mem.day;
    },
    script: { ms: 3000, actions: [{ at: 800, set: 'ldr1', key: 'light', value: 0.1 }, { at: 2000, set: 'ldr1', key: 'light', value: 0.8 }] }
  }
};
