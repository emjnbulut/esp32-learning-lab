import { D, UNO, BB, L, at, wires } from '../kit.mjs';

export default {
  id: 'traffic-light', board: 'uno', level: 1, minutes: 25,
  title: L('Traffic light', 'Trafik lambası'),
  tagline: L('Three LEDs that change in the same order as the lights on the street.', 'Sokaktaki ışıklarla aynı sırada değişen üç LED.'),
  learn: [
    L('How one GND wire serves several parts', 'Tek bir GND kablosunun birçok parçaya nasıl yettiği'),
    L('How to write your own function and call it with different values', 'Kendi fonksiyonunu nasıl yazıp farklı değerlerle çağıracağın'),
    L('How a program walks through states', 'Bir programın durumdan duruma nasıl geçtiği')
  ],
  diagram: D([
    UNO, BB,
    at('r-red', 'resistor', 'b5', { ohms: 220 }), at('red', 'led', 'd8', { color: 'red' }),
    at('r-yellow', 'resistor', 'b13', { ohms: 220 }), at('yellow', 'led', 'd16', { color: 'yellow' }),
    at('r-green', 'resistor', 'b21', { ohms: 220 }), at('green', 'led', 'd24', { color: 'green' })
  ], wires(
    'w-gnd uno:GND.1 bb:bn3 black',
    'w-red-gnd bb:a9 bb:bn9 black', 'w-yellow-gnd bb:a17 bb:bn17 black', 'w-green-gnd bb:a25 bb:bn26 black',
    'w-red uno:10 bb:d5 red', 'w-yellow uno:9 bb:d13 yellow', 'w-green uno:8 bb:d21 green'
  )),
  steps: [
    { id: 'base', parts: ['uno', 'bb'], wires: [], title: L('Get the desk ready', 'Masayı hazırla'),
      why: L('The Uno will switch three pins one after the other. The breadboard connects each pin with its own light.', 'Uno üç pini sırayla açıp kapatacak. Breadboard her pini kendi ışığına bağlar.') },
    { id: 'ground', parts: [], wires: ['w-gnd'], title: L('One ground for all', 'Hepsine tek toprak'),
      why: L('GND (ground) is the 0 volt (V) point of the board. All holes of the − rail are joined inside, so this one wire brings GND to every column.', 'GND (toprak), kartın 0 volt (V) noktasıdır. − rayının bütün delikleri içeride birbirine bağlıdır, bu yüzden tek kablo GND’yi her sütuna ulaştırır.') },
    { id: 'red', parts: ['r-red', 'red'], wires: ['w-red-gnd'], title: L('The red light', 'Kırmızı ışık'),
      why: L('An LED (light-emitting diode) needs a resistor. The red one takes about 2 V, the 220 ohm (Ω) resistor takes the other 3 V and lets about 14 milliamps (mA) pass. An Uno pin may deliver 20 mA all the time.', 'LED’in (ışık yayan diyot) dirence ihtiyacı vardır. Kırmızı LED yaklaşık 2 V alır, kalan 3 V 220 ohm’luk (Ω) dirençte kalır ve yaklaşık 14 miliamper (mA) akım geçer. Bir Uno pini sürekli 20 mA verebilir.'),
      tip: L('The long leg of the LED shares the column with the resistor.', 'LED’in uzun bacağı dirençle aynı sütunda durur.') },
    { id: 'yellow', parts: ['r-yellow', 'yellow'], wires: ['w-yellow-gnd'], title: L('The yellow light', 'Sarı ışık'),
      why: L('Every LED gets its own resistor. With one shared resistor the current would split, and two lights would each be darker than one alone.', 'Her LED’in kendi direnci olur. Tek direnci paylaşsalardı akım bölünür, iki ışık birlikte yandığında ikisi de daha sönük olurdu.') },
    { id: 'green', parts: ['r-green', 'green'], wires: ['w-green-gnd'], title: L('The green light', 'Yeşil ışık'),
      why: L('Same circuit a third time. A repeated layout is quick to check: every light has its resistor four columns to the left and its black wire on the right.', 'Aynı devrenin üçüncüsü. Tekrar eden bir düzeni kontrol etmek kolaydır: her ışığın solunda direnci, sağında siyah kablosu var.') },
    { id: 'signals', parts: [], wires: ['w-red', 'w-yellow', 'w-green'], title: L('Three signal wires', 'Üç sinyal kablosu'),
      why: L('Each pin can be at 5 V or 0 V on its own. So the program decides separately for every colour.', 'Her pin tek başına 5 V ya da 0 V olabilir. Böylece program her renge ayrı ayrı karar verir.') }
  ],
  code: `//@ names
const int RED_PIN = 10;
const int YELLOW_PIN = 9;
const int GREEN_PIN = 8;

const int STOP_MS = 3000;    // how long red and green stay
const int CHANGE_MS = 1000;  // how long the yellow phases last

//@ setup
void setup() {
  pinMode(RED_PIN, OUTPUT);
  pinMode(YELLOW_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
}

//@ lights
// Sets all three lights at once, so no old light stays on
void lights(bool red, bool yellow, bool green) {
  digitalWrite(RED_PIN, red);
  digitalWrite(YELLOW_PIN, yellow);
  digitalWrite(GREEN_PIN, green);
}

//@ go
void loop() {
  lights(true, false, false);   // stop
  delay(STOP_MS);
  lights(true, true, false);    // get ready
  delay(CHANGE_MS);

//@ stop
  lights(false, false, true);   // go
  delay(STOP_MS);
  lights(false, true, false);   // slow down
  delay(CHANGE_MS);
}
`,
  chunks: [
    { id: 'names', focus: ['w-red', 'w-yellow', 'w-green'], title: L('Name the pins and the times', 'Pinlere ve sürelere isim ver'),
      explain: L('Three pins, two times. When every number has a name at the top, you change the rhythm of the whole light in one place.', 'Üç pin, iki süre. Her sayının en üstte bir adı olunca bütün lambanın ritmini tek yerden değiştirirsin.'),
      gaps: [{ text: '10', nth: 1, hint: L('The pin where the red wire starts.', 'Kırmızı kablonun başladığı pin.') }, { text: '8', nth: 1, hint: L('The pin where the green wire starts.', 'Yeşil kablonun başladığı pin.') }] },
    { id: 'setup', focus: ['uno'], title: L('Three outputs', 'Üç çıkış'),
      explain: L('`setup()` runs once at the start. Each `pinMode` line turns one pin into an output that can deliver current.', '`setup()` başta bir kez çalışır. Her `pinMode` satırı bir pini akım verebilen bir çıkış yapar.'),
      gaps: [{ text: 'GREEN_PIN', nth: 1, hint: L('Red and yellow are done. Which name is missing?', 'Kırmızı ve sarı tamam. Hangi isim eksik?') }] },
    { id: 'lights', focus: ['red', 'yellow', 'green'], title: L('A function of your own', 'Kendi fonksiyonun'),
      explain: L('`lights` takes three answers, one per colour: `true` means on, `false` means off. `digitalWrite` turns `true` into 5 V and `false` into 0 V. Because the function always sets all three, two lights can never stay on by mistake.', '`lights` üç yanıt alır, her renk için bir tane: `true` yanık, `false` sönük demektir. `digitalWrite` `true` için 5 V, `false` için 0 V verir. Fonksiyon her seferinde üçünü birden ayarladığı için eski bir ışık yanlışlıkla yanık kalamaz.'),
      gaps: [{ text: 'yellow', nth: 2, hint: L('Which of the three values belongs to this pin?', 'Üç değerden hangisi bu pine ait?') }] },
    { id: 'go', focus: ['red', 'yellow'], title: L('Red, then red and yellow', 'Önce kırmızı, sonra kırmızı ve sarı'),
      explain: L('First only red is on. In many countries, Türkiye among them, red and yellow together announce the green. `delay` keeps the lights as they are for that many milliseconds.', 'Önce yalnızca kırmızı yanar. Türkiye’de ve birçok ülkede kırmızı ile sarının birlikte yanması yeşilin geleceğini haber verir. `delay` ışıkları o kadar milisaniye boyunca olduğu gibi tutar.'),
      gaps: [{ text: 'true, true, false', nth: 1, hint: L('Red on, yellow on, green off. Three words with commas.', 'Kırmızı yanık, sarı yanık, yeşil sönük. Virgülle ayrılmış üç kelime.') }] },
    { id: 'stop', focus: ['green', 'yellow'], title: L('Green, then yellow', 'Önce yeşil, sonra sarı'),
      explain: L('After the last `delay`, `loop()` starts again from the top, with red. So the order repeats without another line of code.', 'Son `delay` bitince `loop()` en baştan, kırmızıyla başlar. Sıra böylece fazladan kod yazmadan tekrar eder.'),
      gaps: [{ text: 'STOP_MS', nth: 1, hint: L('Green lasts as long as red.', 'Yeşil, kırmızı kadar sürer.') }] }
  ],
  play: [
    { do: L('Wait for red and yellow to light up together.', 'Kırmızı ile sarının birlikte yanmasını bekle.'),
      check: sim => sim.state('red').b > 0.3 && sim.state('yellow').b > 0.3 },
    { do: L('Follow one whole round until red comes back.', 'Kırmızı yeniden yanana kadar bir tam turu izle.'),
      check: (sim, mem) => { const on = id => sim.state(id).b > 0.3; if (on('green')) mem.green = true; if (mem.green && on('yellow') && !on('red')) mem.slow = true; return !!mem.slow && on('red'); } }
  ],
  script: { ms: 9000, actions: [] },
  tune: [
    { name: 'STOP_MS', min: 500, max: 8000, step: 250, unit: 'ms', label: L('Red and green', 'Kırmızı ve yeşil') },
    { name: 'CHANGE_MS', min: 200, max: 3000, step: 100, unit: 'ms', label: L('Yellow phases', 'Sarı süreleri') }
  ],
  challenges: [
    { ...L('Let green stay longer than red.', 'Yeşil, kırmızıdan uzun sürsün.'), hint: L('Add a third time, for example `GREEN_MS`, and use it after the green line.', 'Üçüncü bir süre ekle, örneğin `GREEN_MS`, ve yeşil satırından sonra onu kullan.') },
    { ...L('At night many lights only blink yellow. Write that.', 'Geceleri birçok lamba yalnızca sarı yanıp söner. Bunu yaz.'), hint: L('Two calls of `lights` and two `delay` lines in `loop()` are enough.', '`loop()` içinde iki `lights` çağrısı ve iki `delay` yeter.') },
    { ...L('Add a second light for pedestrians: green for them only while the cars have red.', 'Yayalar için ikinci bir ışık ekle: yalnızca arabalara kırmızı yanarken yeşil olsun.'), hint: L('Two more LEDs with resistors on pins 6 and 7, and two more values for the function.', '6 ve 7 numaralı pinlere dirençleriyle iki LED daha, fonksiyona da iki değer daha.') }
  ],
  trouble: [
    { q: L('One light never comes on, the others work.', 'Işıklardan biri hiç yanmıyor, diğerleri çalışıyor.'), a: L('Turn that LED around: the long leg belongs in the column of its resistor. Then check that its signal wire is in the column of the resistor’s left leg.', 'O LED’i ters çevir: uzun bacak, direncin olduğu sütuna girer. Sonra sinyal kablosunun, direncin sol bacağıyla aynı sütunda olduğuna bak.') },
    { q: L('The colours come in the wrong order.', 'Renkler yanlış sırada yanıyor.'), a: L('Two signal wires are swapped. Follow each wire: 10 to red, 9 to yellow, 8 to green.', 'İki sinyal kablosu yer değiştirmiş. Kabloları tek tek izle: 10 kırmızıya, 9 sarıya, 8 yeşile gider.') },
    { q: L('No light at all.', 'Hiçbiri yanmıyor.'), a: L('All three share one way back: the black wire from the − rail to GND. Push it in firmly at both ends.', 'Üçünün de dönüş yolu ortak: − rayından GND’ye giden siyah kablo. İki ucunu da sıkıca bastır.') }
  ]
};
