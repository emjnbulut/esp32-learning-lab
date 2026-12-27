import { D, UNO, BB } from '../kit.mjs';

export default {
  type: 'seg7',
  what: {
    en: 'This display shows one digit. It consists of seven light bars and a dot, and each of them is a separate LED (light-emitting diode) that you switch on or off.',
    tr: 'Bu gösterge tek bir rakam gösterir. Yedi ışıklı çubuktan ve bir noktadan oluşur; her biri ayrı ayrı açıp kapattığın bir LED’dir (ışık yayan diyot).'
  },
  how: [
    {
      en: 'The bars are called segments and have the letters A to G: A on top, then clockwise B, C, D, E, F, and G in the middle. The dot is called DP (decimal point). For the digit 1 you light B and C, for 8 all seven.',
      tr: 'Çubuklara segment denir, adları A’dan G’ye kadardır: üstte A, sonra saat yönünde B, C, D, E, F, ortada G. Noktanın adı DP’dir (ondalık noktası). 1 rakamı için B ile C’yi, 8 için yedisini birden yakarsın.'
    },
    {
      en: 'Eight LEDs would have 16 legs. To save legs, all eight share one side inside the housing. With a common cathode this is the minus side: the middle legs (COM) go to GND (ground, 0 V), and a pin at 5 volts (V) lights its segment. With a common anode the plus side is shared: COM goes to 5 V, and a pin at 0 V lights the segment.',
      tr: 'Sekiz LED’in normalde 16 bacağı olurdu. Bacak sayısını azaltmak için kılıfın içinde hepsinin bir ucu birleştirilmiştir. Ortak katotta bu, eksi uçtur: ortadaki bacaklar (COM) GND’ye (toprak, 0 V) bağlanır, 5 volt (V) veren pin kendi segmentini yakar. Ortak anotta artı uç birleşiktir: COM 5 V’a bağlanır, 0 V veren pin segmentini yakar.'
    },
    {
      en: 'In the sketch each digit is a pattern of seven bits (zeros and ones), one bit per segment. `0b0000110` lights the second and third segment, B and C: a 1. A list of ten patterns covers 0 to 9.',
      tr: 'Programda her rakam yedi bitlik (sıfır ve bir) bir desendir, her bit bir segmenti temsil eder. `0b0000110` ikinci ve üçüncü segmenti, yani B ile C’yi yakar: 1 rakamı. On desenlik bir liste 0’dan 9’a kadar yeter.'
    }
  ],
  pins: {
    'G': { en: 'Segment G, the middle bar. Seen from the front, the first leg on top.', tr: 'G segmenti, ortadaki çubuk. Önden bakınca üst sıranın ilk bacağı.' },
    'F': { en: 'Segment F, upper left.', tr: 'F segmenti, sol üst.' },
    'COM.1': { en: 'Common side of all segments. Joined inside with the other COM; one of the two is enough.', tr: 'Bütün segmentlerin ortak ucu. İçeride diğer COM ile birleşiktir; ikisinden birini bağlamak yeter.' },
    'A': { en: 'Segment A, the bar on top.', tr: 'A segmenti, en üstteki çubuk.' },
    'B': { en: 'Segment B, upper right.', tr: 'B segmenti, sağ üst.' },
    'E': { en: 'Segment E, lower left. The first leg of the lower row.', tr: 'E segmenti, sol alt. Alt sıranın ilk bacağı.' },
    'D': { en: 'Segment D, the bar at the bottom.', tr: 'D segmenti, en alttaki çubuk.' },
    'COM.2': { en: 'The same common side as COM.1.', tr: 'COM.1 ile aynı ortak uç.' },
    'C': { en: 'Segment C, lower right.', tr: 'C segmenti, sağ alt.' },
    'DP': { en: 'The dot. May stay free.', tr: 'Nokta. Boş kalabilir.' }
  },
  facts: [
    { k: { en: 'Current per segment', tr: 'Segment başına akım' }, v: { en: 'at most 20 milliamps (mA); about 9 mA with 330 ohms (Ω) at 5 V', tr: 'en fazla 20 miliamper (mA); 5 V’ta 330 ohm (Ω) ile yaklaşık 9 mA' } },
    { k: { en: 'Voltage of a red segment', tr: 'Kırmızı segmentin gerilimi' }, v: { en: 'about 2 V', tr: 'yaklaşık 2 V' } },
    { k: { en: 'Pins of the board', tr: 'Karttan aldığı pin' }, v: { en: '7, or 8 with the dot', tr: '7, noktayla birlikte 8' } },
    { k: { en: 'Kinds', tr: 'Türler' }, v: { en: 'common cathode or common anode; they look the same', tr: 'ortak katot ya da ortak anot; dıştan aynı görünürler' } }
  ],
  connect: {
    en: 'Each segment needs its own resistor of 220 to 330 Ω between pin and leg. One shared resistor at COM would make a 1 bright and an 8 dark, because the same current would be divided among more segments. COM goes to GND with a common cathode. All seven segments with 330 Ω need about 62 mA together; that is fine for the Uno. The display stands across the middle gap of the breadboard.',
    tr: 'Her segmentin, pin ile bacak arasında kendi 220–330 Ω direnci olmalı. COM’a tek bir ortak direnç koyarsan 1 parlak, 8 sönük görünür; çünkü aynı akım daha çok segmente bölünür. Ortak katotta COM GND’ye gider. 330 Ω ile yedi segment birlikte yaklaşık 62 mA çeker, Uno bunu verebilir. Gösterge, breadboard’un orta boşluğunun üstüne oturur.'
  },
  mistakes: [
    {
      en: 'Every digit appears inverted: what should be dark is lit. You have a display with a common anode. Put COM on 5 V and write `!bitRead(…)` in the sketch.',
      tr: 'Bütün rakamlar tersine görünüyor: sönük olması gereken yerler yanıyor. Elindeki ortak anotlu göstergedir. COM’u 5 V’a bağla ve programda `!bitRead(…)` yaz.'
    },
    {
      en: 'Wrong bars light up. Two wires are swapped. Light the segments one after the other from A to G and compare with the drawing.',
      tr: 'Yanlış çubuklar yanıyor. İki kablo yer değiştirmiştir. Segmentleri A’dan G’ye sırayla yak ve çizimle karşılaştır.'
    },
    {
      en: 'Nothing lights up at all. COM is not connected, or it sits in the wrong column. It is the middle one of the five legs.',
      tr: 'Hiçbir şey yanmıyor. COM bağlı değildir ya da yanlış sütundadır. Beş bacağın ortadaki olanıdır.'
    }
  ],
  demo: {
    diagram: D([
      { id: 'uno', type: 'uno', ...UNO }, { id: 'bb', type: 'breadboard', ...BB },
      { id: 'pot1', type: 'pot', at: 'bb:e4' },
      { id: 'digit1', type: 'seg7', at: 'bb:g15', attrs: { common: 'cathode', color: 'red' } },
      { id: 'r-g', type: 'resistor', at: 'bb:i12', attrs: { ohms: 330 } },
      { id: 'r-f', type: 'resistor', at: 'bb:j13', attrs: { ohms: 330 } },
      { id: 'r-a', type: 'resistor', at: 'bb:j18', attrs: { ohms: 330 } },
      { id: 'r-b', type: 'resistor', at: 'bb:i19', attrs: { ohms: 330 } },
      { id: 'r-e', type: 'resistor', at: 'bb:a12', attrs: { ohms: 330 } },
      { id: 'r-d', type: 'resistor', at: 'bb:b10', attrs: { ohms: 330, span: 6 } },
      { id: 'r-c', type: 'resistor', at: 'bb:a18', attrs: { ohms: 330 } }
    ], [
      { id: 'w-5v', a: 'uno:5V', b: 'bb:bp2', color: 'red' },
      { id: 'w-gnd', a: 'uno:GND.1', b: 'bb:bn2', color: 'black' },
      { id: 'w-pot-gnd', a: 'bb:a4', b: 'bb:bn4', color: 'black' },
      { id: 'w-pot-5v', a: 'bb:a6', b: 'bb:bp6', color: 'red' },
      { id: 'w-pot', a: 'uno:A0', b: 'bb:a5', color: 'white' },
      { id: 'w-com', a: 'bb:a17', b: 'bb:bn17', color: 'black' },
      { id: 'w-a', a: 'uno:2', b: 'bb:g21', color: 'orange' },
      { id: 'w-b', a: 'uno:3', b: 'bb:g22', color: 'yellow' },
      { id: 'w-c', a: 'uno:4', b: 'bb:b21', color: 'green' },
      { id: 'w-d', a: 'uno:5', b: 'bb:a10', color: 'blue' },
      { id: 'w-e', a: 'uno:6', b: 'bb:d12', color: 'purple' },
      { id: 'w-f', a: 'uno:7', b: 'bb:g13', color: 'gray' },
      { id: 'w-g', a: 'uno:8', b: 'bb:g12', color: 'brown' }
    ]),
    code: `const int KNOB_PIN = A0;
const int SEGMENTS = 7;
const int SEGMENT_PINS[] = {2, 3, 4, 5, 6, 7, 8};   // A to G
// one bit per segment, G on the left and A on the right
const byte DIGITS[] = {
  0b0111111, 0b0000110, 0b1011011, 0b1001111, 0b1100110,
  0b1101101, 0b1111101, 0b0000111, 0b1111111, 0b1101111
};

void setup() {
  for (int i = 0; i < SEGMENTS; i++) {
    pinMode(SEGMENT_PINS[i], OUTPUT);
  }
}

void loop() {
  // ten equal parts of the turn become the digits 0 to 9
  int digit = map(analogRead(KNOB_PIN), 0, 1024, 0, 10);
  for (int i = 0; i < SEGMENTS; i++) {
    digitalWrite(SEGMENT_PINS[i], bitRead(DIGITS[digit], i));
  }
}
`,
    try: {
      en: 'Turn the knob: the display counts from 0 to 9. Watch which bars change from one digit to the next.',
      tr: 'Düğmeyi çevir: gösterge 0’dan 9’a kadar sayar. Bir rakamdan diğerine geçerken hangi çubukların değiştiğine bak.'
    },
    check: (sim, mem) => {
      const { segs } = sim.state('digit1'), lit = [...'ABCDEFG'].filter(s => segs[s] > 0.3).join('');
      const shown = ['ABCDEF', 'BC', 'ABDEG', 'ABCDG', 'BCFG', 'ACDFG', 'ACDEFG', 'ABC', 'ABCDEFG', 'ABCDFG'].indexOf(lit);
      mem.seen ??= new Set();
      if (shown === Math.floor(sim.state('pot1').pos * 9.99)) mem.seen.add(shown);
      return mem.seen.size === 10;
    },
    script: { ms: 4200, actions: [0.03, 0.13, 0.23, 0.33, 0.43, 0.53, 0.63, 0.73, 0.83, 0.97].map((value, i) => ({ at: 500 + i * 330, set: 'pot1', key: 'pos', value })) }
  }
};
