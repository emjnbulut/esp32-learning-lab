import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'rgb',
  what: {
    en: 'An RGB LED holds three LEDs (light-emitting diodes) in one housing: red, green and blue. By mixing their brightness you get nearly every colour.',
    tr: 'RGB LED’in tek kılıfının içinde üç LED (ışık yayan diyot) vardır: kırmızı, yeşil ve mavi. RGB, bu renklerin İngilizce baş harfleridir. Parlaklıklarını karıştırarak neredeyse her rengi elde edersin.'
  },
  how: [
    {
      en: 'The three light crystals sit less than a millimetre (mm) apart, so from some distance the eye sees a single point. The eye has three kinds of colour cells, mainly for red, green and blue. Red and green light together excite them in the same way as yellow light does, so you see yellow, although no yellow light is there.',
      tr: 'Üç ışık kristali birbirine bir milimetreden (mm) yakın durur; biraz uzaktan bakınca göz tek bir nokta görür. Gözde üç çeşit renk hücresi vardır: en çok kırmızıya, yeşile ve maviye duyarlı olanlar. Kırmızı ile yeşil ışık bir arada bu hücreleri sarı ışıkla aynı biçimde uyarır. Bu yüzden ortada sarı ışık olmadığı hâlde sarı görürsün.'
    },
    {
      en: 'Each colour has its own leg, and the fourth and longest leg is shared. In the common kind it is the minus side of all three, called common cathode: it goes to GND (ground, 0 V) and a colour lights up when its pin is `HIGH`. With common anode the shared leg goes to 5 volts (V) and a colour lights up when its pin is `LOW`.',
      tr: 'Her rengin kendi bacağı vardır; en uzun olan dördüncü bacak ortaktır. Yaygın türde bu bacak üç LED’in de eksi tarafıdır, buna “ortak katot” denir: GND’ye (toprak, 0 V) bağlanır, pini `HIGH` olan renk yanar. “Ortak anot” türünde ise ortak bacak 5 volta (V) bağlanır ve pini `LOW` olan renk yanar.'
    },
    {
      en: 'The brightness of each colour is set by PWM (pulse width modulation): the pin switches on and off about 490 times per second, and `analogWrite` chooses the share of the time it is on in 256 steps. Three colours with 256 steps each give 16.7 million mixtures.',
      tr: 'Her rengin parlaklığını PWM (darbe genişlik modülasyonu) ayarlar: pin saniyede yaklaşık 490 kez açılıp kapanır, `analogWrite` ise açık kalma payını 256 basamakta seçer. 256’şar basamaklı üç renk 16,7 milyon karışım verir.'
    }
  ],
  pins: {
    'R': { en: 'Red, the outer leg next to the longest one.', tr: 'Kırmızı; en uzun bacağın yanındaki, dışta kalan bacak.' },
    'COM': { en: 'The longest leg, shared by all three colours: GND with common cathode, 5 V with common anode.', tr: 'En uzun bacak, üç rengin ortak ucu: ortak katotta GND, ortak anotta 5 V.' },
    'G': { en: 'Green. On some makes green and blue are swapped.', tr: 'Yeşil. Bazı üreticilerde yeşil ile mavinin yeri değişiktir.' },
    'B': { en: 'Blue, the outer leg on the other side.', tr: 'Mavi, diğer dış bacak.' }
  },
  facts: [
    { k: { en: 'Voltage per colour', tr: 'Renk başına gerilim' }, v: { en: 'red about 2 V, green and blue about 3 V', tr: 'kırmızı yaklaşık 2 V, yeşil ve mavi yaklaşık 3 V' } },
    { k: { en: 'Current per colour', tr: 'Renk başına akım' }, v: { en: '20 milliamps (mA) at most', tr: 'en fazla 20 miliamper (mA)' } },
    { k: { en: 'Resistors', tr: 'Dirençler' }, v: { en: 'three, one per colour, 220 ohms (Ω) at 5 V', tr: 'her renk için bir tane, toplam üç; 5 V’ta 220 ohm (Ω)' } },
    { k: { en: 'Pins on the Uno', tr: 'Uno’daki pinler' }, v: { en: 'three with PWM: 3, 5, 6, 9, 10 or 11', tr: 'PWM’li üç pin: 3, 5, 6, 9, 10 ya da 11' } }
  ],
  connect: {
    en: 'Every colour gets its own 220 Ω resistor between its pin and its leg; the longest leg goes to GND. One shared resistor in the GND wire does not work: red needs only 2 V and would hold the voltage so low that green and blue, which need 3 V, go dark. Red takes about 14 mA, green and blue about 9 mA each, so every pin stays below 20 mA.',
    tr: 'Her rengin pini ile bacağı arasına ayrı bir 220 Ω direnç konur; en uzun bacak GND’ye gider. GND kablosuna tek bir ortak direnç koymak işe yaramaz: kırmızıya 2 V yeter ve gerilimi o kadar düşük tutar ki 3 V isteyen yeşil ile mavi yanmaz. Kırmızı yaklaşık 14 mA, yeşil ve mavi 9’ar mA çeker; yani her pin 20 mA’in altında kalır.'
  },
  mistakes: [
    {
      en: 'The colours are reversed: `analogWrite(pin, 255)` switches a colour off. You have the common-anode kind. Connect the longest leg to 5 V and write `255 - value`.',
      tr: 'Renkler ters çalışıyor: `analogWrite(pin, 255)` rengi söndürüyor. Elindeki, ortak anotlu türdür. En uzun bacağı 5 V’a bağla ve `255 - deger` yaz.'
    },
    {
      en: 'One colour is only fully on or off and cannot be dimmed. Its pin has no PWM (2, 4, 7, 8, 12 and 13). Take a pin marked ~.',
      tr: 'Bir renk ya tam yanıyor ya hiç yanmıyor, kısılmıyor. Pininde PWM yoktur (2, 4, 7, 8, 12 ve 13). ~ işaretli bir pin seç.'
    },
    {
      en: 'Blue appears where green is expected. The legs of this make are in a different order. Exchange the two pin numbers in the sketch.',
      tr: 'Yeşil beklerken mavi yanıyor. Bu üreticinin bacak sırası farklıdır. Koddaki iki pin numarasını birbiriyle değiştir.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'pot1', type: 'pot', at: 'bb:e5' },
      { id: 'rgb1', type: 'rgb', at: 'bb:e18' },
      { id: 'r-red', type: 'resistor', at: 'bb:c15', attrs: { ohms: 220 } },
      { id: 'r-green', type: 'resistor', at: 'bb:c20', attrs: { ohms: 220 } },
      { id: 'r-blue', type: 'resistor', at: 'bb:a21', attrs: { ohms: 220 } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp3', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn3', color: 'black' },
      { id: 'w-pot-gnd', a: 'bb:a5', b: 'bb:bn5', color: 'black' },
      { id: 'w-pot-5v', a: 'bb:a7', b: 'bb:bp8', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:a6', color: 'white' },
      { id: 'w-com', a: 'bb:a19', b: 'bb:bn18', color: 'black' },
      { id: 'w-red', a: 'uno:9', b: 'bb:a15', color: 'orange' },
      { id: 'w-green', a: 'uno:10', b: 'bb:d23', color: 'green' },
      { id: 'w-blue', a: 'uno:11', b: 'bb:c24', color: 'blue' }
    ]),
    code: `const int KNOB_PIN = A0;
const int RED_PIN = 9;      // three pins with ~ for dimming
const int GREEN_PIN = 10;
const int BLUE_PIN = 11;

void show(int red, int green, int blue) {
  analogWrite(RED_PIN, red);
  analogWrite(GREEN_PIN, green);
  analogWrite(BLUE_PIN, blue);
}

void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  pinMode(BLUE_PIN, OUTPUT);
}

void loop() {
  int hue = map(analogRead(KNOB_PIN), 0, 1023, 0, 767);
  int up = hue % 256;        // this colour gets brighter
  int down = 255 - up;       // the one before gets darker
  if (hue < 256) show(down, up, 0);        // red to green
  else if (hue < 512) show(0, down, up);   // green to blue
  else show(up, 0, down);                  // blue to red
  delay(20);
}
`,
    try: {
      en: 'Turn the knob slowly from one end to the other: the light runs from red through yellow, green, blue and purple back to red.',
      tr: 'Düğmeyi bir uçtan diğerine yavaşça çevir: ışık kırmızıdan sarıya, yeşile, maviye ve mora geçer, sonra yine kırmızıya döner.'
    },
    check: (sim, mem) => {
      const { r, g, b } = sim.state('rgb1');
      if (r > 0.5 && g < 0.2 && b < 0.2) mem.red = true;
      if (g > 0.5 && r < 0.2 && b < 0.2) mem.green = true;
      if (b > 0.5 && r < 0.2 && g < 0.2) mem.blue = true;
      return !!(mem.red && mem.green && mem.blue);
    },
    script: {
      ms: 4500,
      actions: [0, 0.08, 0.17, 0.25, 0.33, 0.42, 0.5, 0.58, 0.67, 0.75, 0.83, 0.92, 1].map((value, i) => ({ at: 400 + i * 300, set: 'pot1', key: 'pos', value }))
    }
  }
};
